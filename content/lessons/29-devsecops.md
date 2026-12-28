---
id: devsecops
title: DevSecOps Pipeline
group: DevSecOps Track
order: 29
level: intermediate
time: 12h
summary: How to build security checks into every stage of a delivery pipeline, from the first commit to production, so problems are caught early and automatically.
clear: true
---
## Overview
DevSecOps is DevOps with security treated as everyone's job and built into every activity: Git, scripts, Terraform, containers, Kubernetes and CI/CD. It is not a separate team and it is not "two scanner stages bolted onto Jenkins". The core idea is **shift left**: find a problem when it is cheap to fix (while the developer is still typing, or at the pull request) instead of after it is live. Shift left does not replace the right side; you still harden, monitor and respond in production.

In the pipeline, DevSecOps is a set of automated gates that sit between the stages you already know. Plan gets a threat model. Code gets secret scanning, branch protection and dependency checks. Build gets image scanning, SBOMs and non-root minimal images. Deploy gets Infrastructure-as-Code scanning, short-lived credentials and policy checks. Run gets least-privilege RBAC, network policies and logging. After deploy, a dynamic scan attacks a running copy of your own app in a test environment.

After this lesson you will be able to: explain SAST, SCA, DAST, secret scanning and IaC scanning and say where each belongs; wire Gitleaks, Semgrep, Trivy, Checkov and OWASP ZAP into GitHub Actions with gates that really fail the build; replace long-lived cloud keys with OIDC; harden a Kubernetes workload with RBAC, securityContext and policy; and run a small threat model with STRIDE. Everything here is defensive and uses free tools that run on Ubuntu with 16 GB RAM.

**You will be able to:**
- Explain shift left and the DevSecOps loop.
- Name the scanner families (SAST, SCA, secrets, IaC, container, DAST) and make them enforce.
- Protect secrets, supply chain and the CI system itself.
- Apply Kubernetes security controls and plan detection.

**Before you start:** You know CI/CD ([CI/CD](#cicd)), container security ([Container Security](#container-security)) and Kubernetes ([Kubernetes](#kubernetes)).

## Why it matters
**Before:** security is a review at the end. A pentester finds a hardcoded key, an old base image with dozens of CVEs and an SSH port open to the world one week before launch. Fixing means rework, the release slips, and developers start to see security as the police.

**After:** the same issues are rejected automatically within minutes of the commit, with the file and rule named. Developers fix them while the change is fresh, nobody argues about it, and the evidence (scan reports, signed images, audit logs) is produced as a by-product of the pipeline.

**Real-world example:** in a well-known class of incident, an engineer under outage pressure adds a debug step that runs `curl -v` with a bearer token and uploads the log as a CI artifact. The pipeline goes green and the outage ends, but anyone with repo access can now download the production token. No exploit was needed, only a chain of small shortcuts. A pipeline with secret masking, short-lived credentials, restricted artifacts and a rule that logs are never uploaded raw would have turned a breach into a non-event. The lesson of the series it comes from: healthy systems can still be insecure systems, and tools do not secure systems, decisions do.

A modern extra reason: AI assistants now write a large share of code in many teams. They happily suggest outdated packages and copy buggy snippets, and reviewers usually check "does it work", not "is it safe". Automated SCA, SAST and image scanning are the counterweight.

## Diagram
```mermaid
flowchart LR
    A[Plan: threat model] --> B[Code: hooks and review]
    B --> C[CI: SAST and SCA]
    C --> D[Build: image scan and SBOM]
    D --> E[IaC scan: Checkov]
    E --> F[Deploy to stage]
    F --> G[DAST: ZAP baseline]
    G --> H{All gates pass}
    H -->|yes| I[Prod via approval]
    H -->|no| J[Fail build and notify]
    I --> K[Run: RBAC and policy]
    K --> L[Monitor and respond]
    L --> A
```

## Core concepts
### Shift left and the DevSecOps loop
The DevOps loop is plan, code, build, test, release, deploy, operate, monitor, then back to plan. Shift left means moving security checks toward the start of that loop. Analogy: a spell checker that underlines a typo as you type is cheaper than an editor returning a printed book. Example: a secret caught by a pre-commit hook costs ten seconds; the same secret found in production costs a rotation, an incident review and possibly a breach notice. Shift left is about where you add checks first, not about removing later ones.

<!-- simple: Shift left means finding security problems early, while they are cheap to fix. -->
<!-- deep: Security checks at every stage of the DevOps loop, not only at the end. -->

### Culture: shared responsibility, not a gatekeeper
The usual blockers are cultural. Security silos (one team that says "no" at the end), lack of visibility (nobody knows which risk matters most, so there is blame), and over-strict processes developers cannot follow. The fixes are also cultural: automate checks so they are "just another test", embed security engineers in teams, show a dashboard of findings per service and severity, write short playbooks, and tune tools to what each team actually considers risky so alerts are not noise. A noisy scanner that everyone ignores is worse than no scanner.

<!-- simple: Security is everyone's job, not one team that says no. -->
<!-- deep: Shared responsibility, guardrails instead of gatekeeping, and blameless learning. -->

### Threat modeling and STRIDE
A threat model is a diagram of your system plus a structured list of what could go wrong, made before you write code or scan anything. Draw four element types (actor, process, data store, data flow) and mark **trust boundaries** where data crosses from less trusted to more trusted zones. Then ask STRIDE per element: **S**poofing (pretending to be someone), **T**ampering (changing data), **R**epudiation (denying an action with no log to prove it), **I**nformation disclosure, **D**enial of service, **E**levation of privilege. OWASP Threat Dragon is a free desktop tool that generates STRIDE threats from your diagram and exports a PDF report. Its output is architecture-derived: a listed threat may already be mitigated in code, so mark it mitigated instead of treating it as a proven bug.

<!-- simple: Threat modelling asks what could go wrong before you build. -->
<!-- deep: Diagram the system and walk STRIDE categories across trust boundaries. -->

### Vulnerability, exploit, threat, risk
A **vulnerability** is a weakness (an unpatched library). An **exploit** is the technique that abuses it. A **threat** is the event of someone doing so. **Risk** is likelihood times impact. Prioritise what is likely to be exploited on assets that matter, not every finding. **CVE** is the identifier for a known flaw, **NVD** holds the details, and **CVSS** scores severity: 0.1-3.9 low, 4.0-6.9 medium, 7.0-8.9 high, 9.0-10 critical. Use OWASP Top 10 (web app risks; broken access control ranks first) and CWE Top 25 as shared vocabularies for what to look for.

<!-- simple: A vulnerability is a weakness, an exploit uses it, a threat is who might, and risk is how bad and how likely. -->
<!-- deep: Risk combines likelihood and impact for a given asset. -->

### The scanner families: SAST, SCA, secrets, IaC, container, DAST
Each family looks at a different thing; none replaces another.
- **SAST** reads your source without running it (white box): Semgrep, CodeQL, SonarQube. Finds injection patterns, unsafe functions, hardcoded keys.
- **SCA** checks third-party dependencies, direct and transitive, against known CVEs: `npm audit`, `pip-audit`, OSV-Scanner, Dependabot, `trivy fs`.
- **Secret scanning** finds credentials in files and history: Gitleaks, TruffleHog, GitHub push protection.
- **IaC scanning** checks Terraform, Kubernetes YAML and Dockerfiles for insecure settings that are syntactically valid: Checkov, Trivy config, hadolint.
- **Container scanning** checks OS packages and libraries inside the built image: Trivy, Grype.
- **DAST** attacks a running app from outside (black box): OWASP ZAP. It finds runtime-only issues such as missing security headers or misconfigured servers, and has few false positives for what it detects, but it cannot point at a line of code.
Rule of thumb for order: cheap and fast first (secrets, lint, deps), image scan after the build, DAST after a deploy to a test environment. SonarQube is code analysis, not container scanning.

<!-- simple: Each scanner looks at something different. None replaces the others. -->
<!-- deep: SAST reads code, SCA checks dependencies, secret scanners hunt credentials, IaC and container scanners check config and images, DAST tests a running app. -->

### Scanning is not enforcement
A scanner that exits 0 on findings is a report, not a gate. A gate means a non-zero exit code on a chosen severity, wired into branch protection as a required check so a merge or deploy cannot proceed. Typical causes of "security theater": `exit-code: 0`, severity set to informational, a deploy job with no `needs:` on the scan job, or `continue-on-error: true` left over from a demo. Exceptions (ignored CVEs) must carry an owner and an expiry date or they quietly become permanent. Scan locally too, so feedback is fast and responsibility is shared.

<!-- simple: A scanner that only prints a report is not a gate. A gate fails the build. -->
<!-- deep: Non-zero exit codes on severity thresholds, plus required checks on protected branches. -->

### Secrets: layers of defence
Git never forgets. A secret that was ever committed is compromised, because clones and forks may exist; deleting it in a later commit or rewriting history is cleanup, not a fix. The only real fix is to revoke and rotate. So layer controls from weakest to strongest: `.gitignore` (known file names like `.env`, `*.pem`, `*.tfstate`), a pre-commit hook (patterns inside any file, local only, can be skipped), push protection on the server, and a CI scan that cannot be skipped. Then reduce the value of a leak: scope secrets to environments, and prefer short-lived credentials.

**Short-lived credentials and OIDC.** A long-lived cloud key in a CI secret is visible to many people, rarely rotated and cannot be traced to a person. With **OIDC federation**, the CI provider issues a signed identity token for each job; the cloud (or HashiCorp Vault) checks which repo, branch and environment the token claims and hands back credentials that live for minutes. Nothing durable is stored in the repo settings. In GitHub Actions the job needs `permissions: id-token: write`. Vault's real value is not storage but dynamic secrets: credentials generated on demand with a TTL.

<!-- simple: A secret that touched Git is burned. Use layers: prevent, detect, rotate. -->
<!-- deep: Pre-commit hooks, CI scans, secret stores and short-lived credentials. -->

### Supply chain: dependencies, registries, SBOM
Your app is mostly other people's code. Attacks include typosquatting (a package named almost like a popular one), malicious pull requests, taken-over maintainer accounts, and **dependency confusion**: a public package with the same name as your internal one and a higher version gets installed by a build tool that checks both. Controls: one private proxy registry as the only index (use `--index-url`, not `--extra-index-url`, for private names), scoped packages (`@org/name`), exact pinned versions with lock files and hashes, `npm ci` instead of `npm install`, reserving your internal names publicly, and Dependabot PRs. An **SBOM** (software bill of materials, from Syft or Trivy) lists every component in an image so you can answer "are we affected?" when the next big CVE lands.

<!-- simple: Your app is mostly other people's code. Watch what you pull in. -->
<!-- deep: Typosquatting, lockfiles, SBOMs and pinned, verified dependencies. -->

### Hardening the CI/CD system itself
The build server holds credentials and deploys to production, so it is a prime target. Remove default accounts (never `jenkins:jenkins`), use SSO and MFA, keep controller and plugins patched, keep the UI off the public internet, and run builds on agents rather than the controller. Use separate runners per trust level: a runner shared by dev and prod lets anyone with dev access reach production. Prefer ephemeral runners destroyed after each job, protected branches and environments with required reviewers, and restrict who may edit the workflow file. Never mount the Docker socket into a CI container; it equals root on the host. Restrict who can read artifacts and never upload raw logs.

<!-- simple: The build server can deploy to production, so protect it like production. -->
<!-- deep: Least-privilege tokens, OIDC instead of stored keys, isolated runners, pinned actions. -->

### Kubernetes security controls
Healthy is not secure: pods can be Running while a CI service account holds cluster-admin and a password sits in a manifest. The main controls: **RBAC** (ServiceAccount plus Role plus RoleBinding, namespaced, least privilege, verified with `kubectl auth can-i`), **securityContext** (non-root, no privilege escalation, drop all capabilities, seccomp RuntimeDefault), **NetworkPolicy** (all pods can talk to all pods by default; policies restrict by label and need a CNI that enforces them, such as Calico or Cilium), **Secrets** (only base64, not encrypted unless etcd encryption is on; use External Secrets or Sealed Secrets so Git holds references), **admission policy** (Kyverno or Pod Security Admission rejects bad objects before they run), and resource quotas per namespace.

**GitOps as a security model.** With GitOps, Git is the source of truth and a controller such as Argo CD or Flux reconciles the cluster to it. Security benefits: every change is a reviewed commit, there is an audit trail, rollback is a revert, and CI no longer needs cluster credentials (the controller pulls). The caveat: it only holds if nobody can change things outside Git, so restrict `kubectl` write access, manage Argo CD RBAC, and keep secrets out of the repo.

<!-- simple: A running pod is not a safe pod. Add limits on who and what. -->
<!-- deep: RBAC, securityContext, network policy and admission control. -->

### Detect and respond: close the loop
Prevention fails sometimes, so plan for detection. Ship logs to a central place, alert on authentication failures, new admin users, script-console use and 5xx spikes, and keep an incident runbook with the standard steps: preparation, detection, analysis, containment, eradication, recovery, lessons learned. Define break-glass access in advance, because security controls most often break during outages. Keep tested, off-site backups; they are the real answer to ransomware. Continuous security can also be run like test-driven development: write the security test first (for example "no SSH root login"), watch it fail, add the control until it passes, and keep running it on every change.

<!-- simple: Prevention fails sometimes, so keep logs and alerts to catch it. -->
<!-- deep: Central logs, alerting on high-signal events and a rehearsed response. -->

### Shift right: watch production, and measure if security works
Shift left finds problems before release. **Shift right** accepts that some will get through, and watches for them in production. You need both. A scanner cannot see a stolen password being used, and an alert cannot stop a bug that was never released.

Three habits make the pair work:

- **Assume breach.** Design as if one part is already in the wrong hands. Ask what that part can reach, and how you would notice.
- **Secure by default.** Make the safe way the easy way: a pipeline template with the scans already in it, a base image that already runs as an ordinary user, a Terraform module with encryption already on. People take the easiest road, so build it in the right place.
- **Security champions.** One engineer in each team gets extra training and answers the first questions. A small central team cannot read every change, but ten champions can.

Then measure, or you are guessing. **Mean time to remediate (MTTR)** is the average time from finding a problem to closing it. Measure it separately for critical findings, because an average over everything hides them. Also count how many secrets were caught before they reached `main` and how many after, and what share of services use the secure template. Look at the trend, not one number, and never use the numbers to blame a person: people who fear blame hide problems.

<!-- simple: Shift left locks the doors before you go out. Shift right is the alarm, for the day somebody gets in anyway. -->
<!-- deep: An average is pulled by one very old ticket, so report the median and the 90th percentile next to MTTR, and also the age of what is still open. If you only count closed findings, a team can improve its MTTR by never closing the old ones. -->

## Commands and examples
### Install the free toolbox on Ubuntu
Use this once to get the scanners used in the rest of the lesson. Check each project's install page for the current method.
```bash
sudo apt update && sudo apt install -y git curl wget unzip python3-venv pipx
pipx ensurepath                      # makes pipx tools available on PATH
pipx install pre-commit              # runs hooks at commit time
pipx install checkov                 # IaC scanner
pipx install semgrep                 # SAST
pipx install pip-audit               # Python dependency audit
# Trivy: add the Aqua apt repo as described at https://trivy.dev/ then:
sudo apt install -y trivy
# Gitleaks: download the Linux release tarball from the gitleaks GitHub releases page
gitleaks version && trivy --version && checkov --version
```

**Predict first.** Three of these tools are installed with `pipx` and one with `apt`. Which tools come from `pipx`, and why not `pip install`? <details><summary>Check your prediction</summary>`pre-commit`, `checkov`, `semgrep` and `pip-audit`. `pipx` gives each Python tool its own isolated environment, so their dependencies cannot clash with each other or with system Python. `trivy` comes from `apt` and gitleaks is a downloaded binary. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>apt install</code> brings the base tools, including <code>pipx</code>.
2. <code>pipx ensurepath</code> adds the tools to your PATH; open a new shell for it to take effect.
3. Each <code>pipx install</code> puts one tool in its own environment, so their dependencies cannot clash.
4. The last line proves three tools respond, and <code>&amp;&amp;</code> stops at the first that is missing.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt ___ && sudo apt install -y git curl wget unzip python3-venv pipx
```
<details><summary>Check the blanks</summary><code>update</code></details>

### Block secrets before they are committed
A hook inspects each commit for credential patterns. The framework version is shared through a config file in the repo, unlike a hand-written `.git/hooks` script.
```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.24.0          # pin a real tag; refresh with: pre-commit autoupdate
    hooks:
      - id: gitleaks
```
```bash
pre-commit install                    # writes .git/hooks/pre-commit
printf 'aws_access_key_id = AKIA%s\n' "$(LC_ALL=C tr -dc 'A-Z2-7' </dev/urandom | head -c 16)" > secrets.env   # a random fake key; scanners skip AWS's ...EXAMPLE keys
git add secrets.env && git commit -m "test"   # blocked: the rule and file are named
gitleaks git -v                    # scan the whole history, not just staged changes
```

**Predict first.** You run `git commit` with a file holding a fake AWS key after `pre-commit install`. Does the commit succeed, and which command also catches secrets that were committed last month? <details><summary>Check your prediction</summary>The commit is blocked and the hook names the rule and file. `gitleaks git -v` scans the whole history, so it also finds older commits that a staged-only hook never sees. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The YAML names the hook's repository and pins <code>rev</code>, so everyone runs the same version.
2. <code>pre-commit install</code> writes the Git hook. Without it the YAML does nothing.
3. The test file holds a made-up key, and the commit should stop with the rule and file name.
4. <code>gitleaks git</code> checks the whole history, because the hook sees only new commits.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rev: v8.24.0          # pin a real tag; ___ with: pre-commit autoupdate
```
<details><summary>Check the blanks</summary><code>refresh</code></details>

### Secret scan as a required CI check
Local hooks can be skipped, so enforce it in CI. `fetch-depth: 0` lets the scanner see history.
```yaml
# .github/workflows/secrets.yml   (must live in .github/workflows/)
name: secrets-scan
on: [pull_request, push, workflow_dispatch]
permissions:
  contents: read
jobs:
  gitleaks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0            # full history
      - uses: gitleaks/gitleaks-action@v3
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}   # built in, nothing to create
```

**Predict first.** A developer runs `git commit --no-verify` to skip the local hook. What stops the secret from reaching `main`, and why does the workflow set `fetch-depth: 0`? <details><summary>Check your prediction</summary>The required CI check, because local hooks can be skipped. `fetch-depth: 0` checks out the full history, so the scan sees old commits and not only the latest one. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The workflow runs on pushes, on pull requests and by hand.
2. <code>contents: read</code> limits the token to reading code.
3. <code>fetch-depth: 0</code> downloads the full history; the default single commit would hide old leaks.
4. The job blocks a merge only after a branch rule makes it required.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
on: [pull_request, ___, workflow_dispatch]
```
<details><summary>Check the blanks</summary><code>push</code></details>

### Protect main with a ruleset and code owners
Branch protection stops direct pushes and makes scans mandatory. Configure it under Settings, Rules, then add a CODEOWNERS file.
```bash
# Settings > Rules > Rulesets > New branch ruleset (target: main, enforcement: Active)
#   [x] Require a pull request before merging   (approvals: 1 or 2)
#   [x] Require review from Code Owners
#   [x] Require status checks to pass: secrets-scan, sast, deps-scan, build-scan
#   [x] Block force pushes
mkdir -p .github
cat > .github/CODEOWNERS <<'EOT'
# Anything touching the pipeline or infra needs a security-aware reviewer
/.github/workflows/  @your-user
/terraform/          @your-user
EOT
```

**Predict first.** Someone edits a file under `/.github/workflows/` and opens a pull request. Which two rules decide who must approve and what must pass first? <details><summary>Check your prediction</summary>The code-owner rule requires a review from the owners listed in CODEOWNERS for that path, and the status-check rule requires `secrets-scan`, `sast`, `deps-scan` and `build-scan` to pass. Force pushes are blocked as well. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The comments list the settings: pull requests, code owner review, required checks and no force pushes.
2. The check names must match the job names in your workflows.
3. <code>CODEOWNERS</code> maps the pipeline and Terraform folders to a reviewer.
4. <code>&lt;&lt;&#x27;EOT&#x27;</code> writes the file exactly as shown.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mkdir -p .___
```
<details><summary>Check the blanks</summary><code>github</code></details>

### Dependabot for dependencies and actions
Dependabot opens a pull request when a dependency has a known CVE or a new version.
```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm            # also: pip, docker, gomod, maven, terraform
    directory: "/"
    schedule: { interval: daily }
    open-pull-requests-limit: 10
  - package-ecosystem: docker
    directory: "/"
    schedule: { interval: weekly }
  - package-ecosystem: github-actions # keeps action versions current
    directory: "/"
    schedule: { interval: weekly }
```

**Predict first.** Why does the config list `github-actions` as an ecosystem next to `npm` and `docker`, and what happens on the schedule? <details><summary>Check your prediction</summary>Workflow actions are dependencies too and can be compromised or go out of date. Dependabot opens pull requests on its schedule (daily for npm, weekly for docker) with updated versions, and the open-PR limit stops it flooding the repo. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Each block names an ecosystem, a directory and a schedule.
2. <code>open-pull-requests-limit: 10</code> stops updates flooding the review queue.
3. The <code>github-actions</code> block keeps the pipeline's own dependencies patched, which is easy to forget.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- package-ecosystem: npm            # also: pip, docker, ___, maven, terraform
```
<details><summary>Check the blanks</summary><code>gomod</code></details>

### Dependency scanning (SCA) locally
Run these before you push. They list CVEs including transitive dependencies.
```bash
npm audit --audit-level=high          # exits non-zero on high or critical
npm ci --ignore-scripts               # exact lockfile install, no install hooks
python3 -m venv .venv && source .venv/bin/activate
pip install pip-audit
pip-audit -r requirements.txt         # CVE ids to look up in NVD
pip install --require-hashes -r requirements.txt   # only hash-pinned packages install
trivy fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 .   # any language
```

**Predict first.** `npm audit --audit-level=high` finds only a medium issue. What exit code do you get, and what does `npm ci --ignore-scripts` add? <details><summary>Check your prediction</summary>Exit code 0, because only high and critical findings make it fail. `npm ci --ignore-scripts` installs exactly the lockfile versions and skips install hooks, which blocks a common route for malicious packages. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>npm audit --audit-level=high</code> fails only for high or critical findings.
2. <code>npm ci --ignore-scripts</code> installs exactly what the lockfile says and blocks install scripts, a common malware route.
3. <code>pip-audit</code> checks Python packages against known vulnerabilities.
4. <code>--require-hashes</code> refuses any package whose hash is not listed.
5. <code>trivy fs --exit-code 1</code> covers other languages with one command.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
npm audit --audit-level=high          # ___ non-zero on high or critical
```
<details><summary>Check the blanks</summary><code>exits</code></details>

### Static analysis (SAST) with Semgrep
Semgrep needs no server and runs in seconds, a good first SAST gate.
```bash
semgrep scan --config p/ci --error .          # --error: exit 1 when findings exist
semgrep scan --config p/owasp-top-ten --sarif -o semgrep.sarif .   # report for code scanning
```
```yaml
# job fragment for GitHub Actions
  sast:
    runs-on: ubuntu-latest
    container: semgrep/semgrep           # official image
    steps:
      - uses: actions/checkout@v7
      - run: semgrep scan --config p/ci --error
```

**Predict first.** What does the `--error` flag change, and why does the second command write a `.sarif` file? <details><summary>Check your prediction</summary>`--error` makes semgrep exit with 1 when it finds anything, so the CI job fails. SARIF is a standard report format that code-scanning dashboards can read, so findings show up in the pull request. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--config p/ci</code> picks a rule set tuned for pipelines.
2. <code>--error</code> turns findings into exit code 1. Without it the scan reports and passes.
3. <code>--sarif -o</code> writes a report GitHub can show beside the code.
4. The job runs inside the official image, so nothing needs installing.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
semgrep ___ --config p/ci --error .          # --error: exit 1 when findings exist
```
<details><summary>Check the blanks</summary><code>scan</code></details>

### Scan an image and make it a real gate
`exit-code 1` on HIGH and CRITICAL turns Trivy from a report into a blocker. No space after the comma in the severity list.
```bash
docker build -t myapp:test .
trivy image --severity HIGH,CRITICAL --exit-code 1 --ignore-unfixed myapp:test
echo $?                                       # 1 means the gate would block the pipeline
trivy image --format json -o trivy.json myapp:test   # report to keep as an artifact
```
```yaml
      - name: Build image
        run: docker build -t myapp:${{ github.sha }} .
      - name: Trivy gate
        uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25   # v0.36.0, pinned by commit
        with:
          image-ref: myapp:${{ github.sha }}
          severity: 'CRITICAL,HIGH'              # no space after the comma
          exit-code: '1'                         # 0 would make this a report only
          ignore-unfixed: true
```

**Predict first.** After `trivy image ... --exit-code 1` finds a fixable critical CVE, what does `echo $?` print? What would `exit-code: '0'` turn the step into? <details><summary>Check your prediction</summary>It prints 1, which means the gate would block the pipeline. With `0` the step still reports but never fails, so it is a report and not a gate. `--ignore-unfixed` hides findings that have no patch yet. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The image is built first, because the scan reads the finished result, base layers included.
2. <code>--exit-code 1</code> with a severity filter is what makes it a gate.
3. <code>--ignore-unfixed</code> hides problems that have no patch yet, so the gate asks only for what you can do.
4. The JSON report is saved separately as evidence.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ -t myapp:test .
```
<details><summary>Check the blanks</summary><code>build</code></details>

### Generate an SBOM and scan it
An SBOM records what is inside an image so you can re-check it when a new CVE appears, without rebuilding.
```bash
trivy image --format cyclonedx -o sbom.cdx.json myapp:test   # CycloneDX SBOM
trivy sbom --severity HIGH,CRITICAL sbom.cdx.json            # scan the SBOM later
# alternative: syft myapp:test -o spdx-json > sbom.spdx.json
```

**Predict first.** Why produce `sbom.cdx.json` first and scan it afterwards, instead of scanning the image once? <details><summary>Check your prediction</summary>The SBOM is a saved inventory of every component in the image. You can rescan it later against a newer vulnerability database without rebuilding or pulling the image, and hand it to customers or auditors. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first command lists every package in the image in CycloneDX format.
2. The second scans that list, not the image, so you can check an old release against new vulnerabilities in seconds.
3. Syft is another tool for the same job, here writing the SPDX format.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
trivy ___ --format cyclonedx -o sbom.cdx.json myapp:test   # CycloneDX SBOM
```
<details><summary>Check the blanks</summary><code>image</code></details>

### Scan Terraform and Kubernetes YAML (IaC)
`terraform plan` checks syntax and the dependency graph, not security. A scanner catches valid-but-dangerous settings such as SSH open to the world. Note: tfsec has been merged into Trivy; both `trivy config` and Checkov work today.
```bash
checkov -d terraform/ --quiet --compact          # exit code 1 if checks fail
trivy config --severity HIGH,CRITICAL --exit-code 1 .   # Terraform, K8s, Dockerfile
checkov -d k8s/ --framework kubernetes
```
```hcl
# BAD: SSH open to the internet. Scanners flag this as critical.
resource "aws_security_group_rule" "ssh_bad" {
  type              = "ingress"
  from_port         = 22
  to_port           = 22
  protocol          = "tcp"
  cidr_blocks       = ["0.0.0.0/0"]
  security_group_id = aws_security_group.app.id
}
# BETTER: only your office or bastion address (a /32 is one IP)
#   cidr_blocks = ["203.0.113.10/32"]   # documentation range, replace with yours
```

**Predict first.** The Terraform rule opens port 22 to `0.0.0.0/0`. How do the scanners react, and what is the fix? <details><summary>Check your prediction</summary>They flag it as critical and exit non-zero. The fix is to restrict `cidr_blocks` to a known admin range or use a bastion or session manager instead of exposing SSH to the internet. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>checkov -d</code> reads every file in the folder and exits 1 when a check fails.
2. <code>trivy config</code> covers Terraform, Kubernetes files and Dockerfiles in one run.
3. In the bad rule, <code>0.0.0.0/0</code> on port 22 means SSH from anywhere.
4. The fix is one line: replace it with a <code>/32</code>, a single address.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
checkov -d terraform/ --quiet --compact          # ___ code 1 if checks fail
```
<details><summary>Check the blanks</summary><code>exit</code></details>

### Passwordless cloud access from CI with OIDC
The job exchanges GitHub's signed token for temporary AWS credentials, so there is no stored access key. Create the IAM role first with a trust policy limited to your repo and branch.
```yaml
permissions:
  id-token: write        # allows the job to request the OIDC token
  contents: read
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: aws-actions/configure-aws-credentials@v6
        with:
          role-to-assume: arn:aws:iam::123456789012:role/gha-deploy   # example account id
          aws-region: us-east-1
      - run: aws sts get-caller-identity     # shows the assumed role, valid for about an hour
```

**Predict first.** There is no access key in this workflow. What does `id-token: write` allow, and what does AWS check before giving credentials? <details><summary>Check your prediction</summary>It lets the job request a short-lived OIDC token from GitHub. AWS checks the token against the trust policy of the role named in `role-to-assume` and, if it matches, issues temporary credentials. Nothing long-lived is stored. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>id-token: write</code> lets the job ask GitHub for a signed identity token.
2. The action trades that token for temporary AWS credentials.
3. <code>role-to-assume</code> names the role. Its trust policy must name your repository and branch.
4. <code>get-caller-identity</code> shows who you are now, and no key was stored anywhere.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
id-token: write        # ___ the job to request the OIDC token
```
<details><summary>Check the blanks</summary><code>allows</code></details>

### Dynamic scan with OWASP ZAP in Docker
Run a baseline scan (passive, about a minute of spidering) against a copy of your app in a test environment, never against production or someone else's site. The official image now lives on GHCR; check the ZAP docs if the name changes.
```bash
docker run -d --name juice -p 3000:3000 bkimminich/juice-shop   # intentionally vulnerable practice app
mkdir -p zap-out && chmod 777 zap-out
docker run --rm --network host -v "$PWD/zap-out:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://localhost:3000 -r report.html   # -j adds the AJAX spider
# full scan (active, slow, periodic): zap-full-scan.py   API: zap-api-scan.py -f openapi
xdg-open zap-out/report.html
```

**Predict first.** Why scan Juice Shop and not a site you do not own, and what is the difference between `zap-baseline.py` and `zap-full-scan.py`? <details><summary>Check your prediction</summary>Juice Shop is built to be vulnerable and is safe to attack in practice. Scanning systems without permission is not allowed. The baseline scan is passive and fast, so it suits every pipeline run. The full scan is active and slow, so it runs periodically. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Juice Shop is a deliberately broken app, so scanning it is allowed.
2. The writable folder is where the report will land.
3. <code>--network host</code> lets the ZAP container reach <code>localhost:3000</code>.
4. The baseline scan is passive. The full scan attacks, so keep it for your own test systems.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run -d --name ___ -p 3000:3000 bkimminich/juice-shop   # intentionally vulnerable practice app
```
<details><summary>Check the blanks</summary><code>juice</code></details>

### Non-root, read-only container
Dropping root and capabilities limits what a compromised process can do. Multi-stage keeps compilers out of the final image.
```dockerfile
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci                                  # exact versions from the lock file
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app   # unprivileged user
COPY --from=build --chown=app:app /app/dist ./dist
COPY --from=build --chown=app:app /app/node_modules ./node_modules
# never run as root
USER app
EXPOSE 3000
CMD ["node", "dist/index.js"]
```
```bash
docker run -d --read-only --tmpfs /tmp --cap-drop ALL \
  --security-opt no-new-privileges --pids-limit 100 --memory 256m \
  -p 3000:3000 myapp:test                   # immutable FS, no extra powers, bounded resources
```

**Predict first.** Which line makes the final image run without root, and what does the multi-stage build keep out of the final image? <details><summary>Check your prediction</summary>`adduser -S app -G app` creates the unprivileged user (a later `USER app` switches to it). The build stage's compilers and dev files stay behind, because only `dist` and `node_modules` are copied into the final stage. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first stage installs and builds with all the tools.
2. The second stage starts clean and copies in only the output, so build tools do not ship.
3. <code>USER app</code> comes after the copies, so the process never runs as root.
4. At run time, <code>--read-only</code>, <code>--cap-drop ALL</code> and the limits shrink what an attacker could do.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
FROM node:24-alpine AS ___
```
<details><summary>Check the blanks</summary><code>build</code></details>

### Least-privilege RBAC for a CI deployer
A CI identity should do one job in one namespace, not hold cluster-admin.
```yaml
apiVersion: v1
kind: ServiceAccount
metadata: { name: cicd-deployer, namespace: app }
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: { name: deployment-manager, namespace: app }
rules:
  - apiGroups: ["apps"]
    resources: ["deployments"]
    verbs: ["get", "list", "watch", "create", "update", "patch"]   # no delete, no secrets
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata: { name: deployer-binding, namespace: app }
subjects: [{ kind: ServiceAccount, name: cicd-deployer, namespace: app }]
roleRef: { kind: Role, name: deployment-manager, apiGroup: rbac.authorization.k8s.io }
```
```bash
kubectl auth can-i patch deployments -n app --as=system:serviceaccount:app:cicd-deployer   # yes
kubectl auth can-i get secrets      -n app --as=system:serviceaccount:app:cicd-deployer   # no
```

**Predict first.** The deployer role lists `get, list, watch, create, update, patch` on deployments. Can the pipeline delete a deployment or read a secret? <details><summary>Check your prediction</summary>No to both. `delete` is missing from the verbs and secrets are not in the resources, so the pipeline can roll out new versions but cannot remove workloads or read credentials. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The ServiceAccount is the pipeline's identity in one namespace.
2. The Role lists allowed verbs on Deployments. Delete and Secrets are missing on purpose.
3. The RoleBinding connects the two.
4. <code>auth can-i --as</code> tests it: yes for patching Deployments, no for reading Secrets.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
verbs: ["get", "list", "watch", "create", "update", "patch"]   # no delete, no ___
```
<details><summary>Check the blanks</summary><code>secrets</code></details>

### Pod securityContext, secrets and network policy
These three together are the minimum for a workload. The securityContext matches the "restricted" Pod Security Standard.
```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: api, namespace: app }
spec:
  replicas: 1
  selector: { matchLabels: { app: api } }
  template:
    metadata: { labels: { app: api } }
    spec:
      automountServiceAccountToken: false      # the app does not call the K8s API
      containers:
        - name: api
          image: ghcr.io/you/api:abc1234       # SHA tag, never latest
          securityContext:
            runAsNonRoot: true
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: { drop: ["ALL"] }
            seccompProfile: { type: RuntimeDefault }
          env:
            - name: DB_PASSWORD
              valueFrom: { secretKeyRef: { name: db-secret, key: password } }  # not a literal
          resources:
            requests: { cpu: 50m, memory: 64Mi }
            limits: { cpu: 250m, memory: 128Mi }
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: db-only-from-api, namespace: app }
spec:
  podSelector: { matchLabels: { app: db } }    # protect the database pods
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: api } } }]   # only the API may connect
```

**Predict first.** `automountServiceAccountToken: false` is set. What does that stop, and why is it safe for this app? <details><summary>Check your prediction</summary>It stops Kubernetes mounting an API token into the pod, so a compromised container cannot call the cluster API with it. It is safe here because the app does not talk to the Kubernetes API. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>automountServiceAccountToken: false</code> keeps cluster credentials out of a pod that does not need them.
2. The <code>securityContext</code> block refuses root, extra privileges, a writable disk and all Linux capabilities.
3. The password is read from a Secret by reference, so it is not in this file.
4. The NetworkPolicy lets only <code>api</code> pods reach the database.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
automountServiceAccountToken: false      # the app ___ not call the K8s API
```
<details><summary>Check the blanks</summary><code>does</code></details>

### Admission policy with Kyverno
Kubernetes accepts a plaintext secret or a `latest` tag without complaint. Admission policy rejects them before they run.
```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata: { name: disallow-latest-tag }
spec:
  validationFailureAction: Enforce            # Audit first to see what would break
  rules:
    - name: no-latest
      match: { any: [{ resources: { kinds: ["Pod"] } }] }
      validate:
        message: "Image tag latest is not allowed."
        pattern:
          spec:
            containers:
              - image: "!*:latest"
```
```bash
kubectl run bad --image=nginx:latest   # rejected with the message above
kubectl run ok  --image=nginx:1.30     # accepted
```

**Predict first.** A pod is submitted with `image: nginx:latest`. What happens under `Enforce`, and what would `Audit` have done? <details><summary>Check your prediction</summary>Under `Enforce` the API server rejects the pod with the policy message. `Audit` would let it run and only record a violation, which is how you preview what would break before enforcing. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>kinds: &#91;&quot;Pod&quot;&#93;</code> applies the rule to pods. Kyverno also creates matching rules for Deployments.
2. The pattern <code>!&#42;:latest</code> means any image whose tag is not <code>latest</code>.
3. <code>Enforce</code> rejects and <code>Audit</code> only reports.
4. The two <code>kubectl run</code> commands test it: one refused, one accepted. An image with no tag also means <code>latest</code>, so add a rule for that.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
validationFailureAction: Enforce            # ___ first to see what would break
```
<details><summary>Check the blanks</summary><code>Audit</code></details>

### Safer debugging in CI
Debug output must never contain credentials, and artifacts are readable by everyone with repo access.
```yaml
      - name: Call API (safe)
        env:
          API_TOKEN: ${{ secrets.API_TOKEN }}     # scoped to the "prod" environment
        run: |
          echo "::add-mask::$API_TOKEN"           # mask even derived values
          curl --silent --show-error --fail -H "Authorization: Bearer $API_TOKEN" "$URL" -o /dev/null
      # Do NOT run curl -v here and do NOT upload raw debug logs with actions/upload-artifact
```

**Predict first.** Why is `curl -v` banned here, and what does `::add-mask::` do for a derived value? <details><summary>Check your prediction</summary>Verbose output prints the Authorization header, which would leak the token into logs and artifacts. `::add-mask::` tells the runner to replace that value, even when derived, with asterisks in the log. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The token arrives through <code>env</code>, not pasted into the script text.
2. <code>add-mask</code> tells GitHub to hide that value in every later log line.
3. <code>--silent --show-error --fail</code> prints only errors and fails on HTTP 4xx or 5xx.
4. <code>curl -v</code> is banned here because it prints the Authorization header.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- name: Call API (___)
```
<details><summary>Check the blanks</summary><code>safe</code></details>

### Lock down a Jenkins controller
Quick checks on the build server, if you run Jenkins (see the Jenkins lesson).
```bash
# 1. Built-in node executors = 0 (Manage Jenkins > Nodes > Built-In Node), builds run on agents
# 2. Security: SSO or local users, matrix/role authorization, no anonymous read, CSRF on
# 3. Credentials only via the Credentials store, scoped to folders
curl -sI http://localhost:8080/script | head -1   # expect 403 for anonymous users
sudo ss -tlnp | grep 8080                         # bound to localhost or a private IP, not 0.0.0.0
```

**Predict first.** The first command is `curl -sI http://localhost:8080/script | head -1`. What status do you expect as an anonymous user, and what should `ss -tlnp` show about the listening address? <details><summary>Check your prediction</summary>403 Forbidden, because the script console must not be reachable without login. The listener should be bound to localhost or a private IP, not `0.0.0.0`. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. With no executors on the controller, build scripts cannot read Jenkins' own files.
2. Access rules remove anonymous reading, and credentials live in folders so teams see only their own.
3. The <code>curl</code> test should return 403 for the script console, which can run any code.
4. <code>ss -tlnp</code> shows which address Jenkins listens on.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -sI http://localhost:8080/script | ___ -1   # expect 403 for anonymous users
```
<details><summary>Check the blanks</summary><code>head</code></details>

### How long do critical findings stay open?
```python
from datetime import date
from statistics import mean, median
today = date(2026, 12, 24)
findings = [                       # severity, found, fixed (None = still open)
    ("critical", date(2026, 12, 1), date(2026, 12, 3)),
    ("critical", date(2026, 12, 5), date(2026, 12, 9)),
    ("critical", date(2026, 10, 1), None),
    ("low",      date(2026, 11, 1), date(2026, 11, 2)),
]
crit = [f for f in findings if f[0] == "critical"]
closed = [(fixed - found).days for _, found, fixed in crit if fixed]
still_open = [(today - found).days for _, found, fixed in crit if not fixed]
print("MTTR, critical, closed only:", mean(closed), "days")
print("median:", median(closed), "days")
print("oldest still open:", max(still_open), "days")
```
Output from a real run:
```text
MTTR, critical, closed only: 3 days
median: 3.0 days
oldest still open: 84 days
```

**Predict first.** The MTTR for critical findings looks good. What does it leave out? <details><summary>Check your prediction</summary>The one that has been open for 84 days. MTTR only counts findings that were closed.</details>

**Trace it.**
1. Keep only the critical findings, so low ones cannot improve the average.
2. Days to fix are counted for closed findings only.
3. Open findings get their own number, measured up to today.
4. Show both, and the hidden old one appears.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
closed = [(fixed - found).___ for _, found, fixed in crit if ___]
```
<details><summary>Check the blanks</summary><code>days</code>, <code>fixed</code></details>

## Try it
### Lab 1: Threat model a two-tier app
Goal: produce a STRIDE threat list for a small web app before writing any pipeline.
1. Install OWASP Threat Dragon (desktop AppImage or the web version from the OWASP site) and create a model named "Two tier web app".
2. Draw an Actor (user), a Process (web app), a Data store (database, "stores credentials: yes, encrypted: no") and data flows user to app to database.
3. Add a trust boundary between the internet and your internal network.
4. Select each element and use "New threat by context" to generate STRIDE threats. Set a severity on each, and mark one as Mitigated with a written reason.
5. Open the report view and export the PDF.

**Verify:** the PDF lists several threats per component (the database has the most), shows at least one as Mitigated, and the diagram shows open threats in red and the mitigated component in green.

### Lab 2: Make secrets impossible to commit
Goal: three layers (hook, history scan, CI) that block a fake key, plus a protected `main`.
1. Create a new repo with a `.gitignore` containing `.env`, `*.pem`, `*.tfstate*`, `.terraform/`, `id_rsa`.
2. Add the `.pre-commit-config.yaml` from the commands section and run `pre-commit install`.
3. Create `secrets.env` with a random fake key: `printf 'aws_access_key_id = AKIA%s\n' "$(LC_ALL=C tr -dc 'A-Z2-7' </dev/urandom | head -c 16)" > secrets.env`. Scanners skip AWS's own `...EXAMPLE` keys on purpose, so make a random fake one. Then try to commit it.
4. Add the Gitleaks workflow on a branch, bypass the local hook once with `git commit --no-verify`, push and open a pull request.
5. Add a ruleset on `main` that requires a pull request and the `gitleaks` status check, then try `git push origin main` directly.
6. Remove the file, then explain in your notes why the key must still be treated as leaked.

**Verify:** step 3 prints a gitleaks finding and no commit is created (`git log --oneline` unchanged); the PR shows a red check named `gitleaks` with "leaks detected"; the direct push prints `remote: error: GH013` or "protected branch" and is rejected.

### Lab 3: Turn a vulnerable image into a failing gate, then fix it
Goal: see a green pipeline hide 20+ CVEs, then make it block, then repair it.
1. Make a tiny Flask app with `requirements.txt` containing `flask==2.2.0` and a Dockerfile starting `FROM python:3.8`. Build it: `docker build -t vuln-demo:v1 .`.
2. Run `trivy image vuln-demo:v1` and note the number of HIGH and CRITICAL findings.
3. Add a workflow that builds the image and runs Trivy with `exit-code: '0'`, followed by a fake `echo deploying` step. Push and see it pass.
4. Change to `exit-code: '1'` and `severity: 'CRITICAL,HIGH'`. Push again; the deploy step must be skipped.
5. Upgrade the base to a current `python:3.12-slim`, upgrade Flask to a current 3.x release, add `USER` for a non-root user, rebuild and rescan.

**Verify:** `trivy image --severity HIGH,CRITICAL --exit-code 1 vuln-demo:v2; echo $?` prints `0` (or far fewer findings than v1) while `vuln-demo:v1` returns `1`; the Actions run graph shows the deploy job as skipped in step 4 and green at the end.

### Lab 4: Catch bad infrastructure and over-privileged CI
Goal: find an insecure Terraform rule with a scanner and prove a Kubernetes service account is least-privilege.
1. Write `main.tf` with the `aws_security_group_rule` that opens port 22 to `0.0.0.0/0` (do not apply it, `terraform init` and `plan` are enough, or skip Terraform entirely and just scan the file).
2. Run `checkov -d .` and note the failed check ids. Change the CIDR to a documentation address such as `203.0.113.10/32` and rescan.
3. Start a local cluster: `kind create cluster --name sec`. Apply the ServiceAccount, Role and RoleBinding from the commands section into namespace `app` (`kubectl create ns app` first).
4. Check what the account can do with `kubectl auth can-i` for `patch deployments` and `get secrets`.
5. Apply the Kyverno policy (install Kyverno from its docs first) and try to run an image tagged `latest`.

**Verify:** Checkov reports failed checks before the fix and fewer or none after; `kubectl auth can-i get secrets ... --as=system:serviceaccount:app:cicd-deployer` prints `no` and `patch deployments` prints `yes`; `kubectl run bad --image=nginx:latest` is denied with "Image tag latest is not allowed."

### Lab 5: One app through the whole DevSecOps pipeline (capstone)
Goal: take a small web app from push to a running local deployment with every security gate, then prove each gate blocks.
1. Use a small Node or Python API with a `/health` endpoint, a test, and a multi-stage non-root Dockerfile. Push it to a GitHub repo with Dependabot, CODEOWNERS and a ruleset on `main`.
2. Write one workflow with these jobs: `lint-test`, then in parallel `secrets-scan` (Gitleaks), `sast` (Semgrep) and `deps-scan` (`npm audit` or `pip-audit`). Then `build-scan` which `needs` all of those, builds the image tagged with the commit SHA, runs Trivy as a gate, pushes to GHCR and writes an SBOM artifact.
3. Add `iac-scan` running `checkov -d k8s/` on your Kubernetes manifests (securityContext, NetworkPolicy, Secret by reference).
4. Add `deploy-stage` that deploys the image to kind or minikube on your laptop (a self-hosted runner, or run the deploy commands by hand), then a `dast` job that runs the ZAP baseline against the staging URL and uploads `report.html`.
5. Add `deploy-prod` with `environment: production` and yourself as required reviewer, running only on pushes to `main` and `needs` every earlier job. Remove any `continue-on-error`.
6. Merge a small change, approve the deployment and watch it roll out.
7. Break it four ways, one at a time on a branch: a fake hardcoded token, an old vulnerable dependency, a `FROM` line with an old base image, and `image: app:latest` in the manifest. Note which job blocks each.
8. Write a half-page note: which stage each control belongs to and which STRIDE threat it reduces.

**Verify:** `curl -s http://localhost:<port>/health` returns your new message after the merge, and `kubectl get deploy app -o jsonpath='{.spec.template.spec.containers[0].image}'` ends with the output of `git rev-parse HEAD`. In each break test the matching job is red and `deploy-prod` shows `skipped` in the run graph. `zap-out/report.html` is attached to the run.

## Common mistakes
- **Pipeline is green but the image has dozens of CVEs** — Trivy runs with `exit-code: 0` or only informational severity → set `exit-code: '1'` with `severity: 'CRITICAL,HIGH'` and make the job a required check.
- **Trivy action errors on the severity input** — a space after the comma in `CRITICAL, HIGH` → write `CRITICAL,HIGH`.
- **Deploy runs even though a scan failed** — no `needs:` link, or `continue-on-error: true` left in from a demo → add `needs:` on every scan job and delete `continue-on-error` in real pipelines.
- **A secret was committed and then deleted, and the team thinks it is fine** — Git history, clones and forks still hold it → revoke and rotate the credential first, then purge history only as cleanup.
- **Pre-commit hook never fires for a teammate** — hooks live in `.git/hooks`, which is not copied by `git clone`, and `--no-verify` skips them → commit `.pre-commit-config.yaml`, document `pre-commit install`, and enforce the same scan in CI.
- **Gitleaks workflow does nothing** — file saved outside `.github/workflows/`, or a shallow checkout misses history → fix the path and use `fetch-depth: 0`.
- **Terraform plan is clean but the cloud resource is wide open** — plan checks syntax and the graph, not policy → add Checkov or `trivy config` as a PR check and review the report.
- **SSH rule fixed with a huge range such as 10.0.0.0/16** — "private" still means every host in the network → scope to a bastion or a single `/32`.
- **CI service account is cluster-admin "to make deploys work"** — temporary fix never reverted → use a namespaced Role with named verbs and audit with `kubectl auth can-i --as=system:serviceaccount:ns:name`.
- **Kubernetes Secret is "secure" yet the password leaks** — Secrets are only base64 and the app prints its environment → do not echo env vars, enable etcd encryption, and use External Secrets or Vault.
- **Token appears in a downloadable CI artifact** — an emergency step ran `curl -v` and uploaded the log → use quiet fail-fast flags, never upload raw logs, mask values, restrict artifact access and rotate the token.
- **SonarQube says "not authorized to analyze this project"** — `sonar.projectKey` differs in case from the server, or the file is named `sonar-projects.properties` → copy the key exactly and name the file `sonar-project.properties`.
- **SonarQube scan passes but the pipeline still deploys** — the scan step reports but no quality gate check runs before deploy → add the quality gate step and require it.
- **Authenticated ZAP scan finds nothing new** — no user defined in the context, or the logout URL is not excluded so the scanner logs itself out → define a user, exclude logout and verify with logged-in indicators.
- **Alerts are ignored by everyone** — default policies, no tuning, every finding treated as confirmed → tune rules to your stack, verify evidence before acting, and track exceptions with an owner and expiry.
- **Dev and prod builds share one runner** — a compromised dev pipeline can reach production → use separate tagged runners, protected environments and ephemeral runners.

## Security notes
- Least privilege everywhere: GitHub permissions `contents: read` by default at the top of each workflow, admin only for DevOps, write for developers, read for QA; namespaced Roles in Kubernetes; scoped IAM roles for OIDC.
- Prefer short-lived credentials: OIDC from CI to the cloud, Vault dynamic secrets, job-scoped tokens. Delete any long-lived access keys once OIDC works.
- Never commit secrets; layer `.gitignore`, pre-commit Gitleaks, push protection and a CI scan. Rotate on any exposure.
- Store runtime secrets in an external manager (Vault, AWS Secrets Manager, Azure Key Vault) and sync with External Secrets; if you must keep encrypted secrets in Git use Sealed Secrets or SOPS. Enable etcd encryption at rest.
- Pin everything: base image tags (ideally digests), package versions, lock files with hashes, and GitHub Actions to a version tag or a full commit SHA for third-party actions.
- Use one private registry or proxy as the only package index and reserve your internal package names publicly to block dependency confusion. Install with `npm ci --ignore-scripts` where the project allows.
- Make every scanner a gate: non-zero exit on defined severity, required status checks, no `continue-on-error`, exceptions with expiry. Rebuild images regularly because new CVEs appear against old images.
- Run scanners that use dynamic testing (ZAP) only against environments you own and are allowed to test, ideally an isolated staging copy with no customer data, never production.
- Harden the build system: no default admin accounts, SSO plus MFA, patched controller and plugins, UI not on the public internet, builds on agents (controller has zero executors), ephemeral separate runners per environment, no Docker socket mounts, restricted workflow edit rights.
- Keep logs and artifacts clean: mask secrets, avoid verbose HTTP flags with auth headers, set short artifact retention and limited access.
- Containers and pods: non-root, `allowPrivilegeEscalation: false`, drop all capabilities, seccomp `RuntimeDefault`, read-only root filesystem, resource limits, default-deny NetworkPolicy plus explicit allows, dedicated ServiceAccounts with token automount off when unused.
- Environment segregation: dev, stage and prod are not equal. Separate accounts or namespaces, separate credentials, protected environments with required reviewers, and alerts when a dev pipeline touches prod hosts.
- GitOps only protects you if out-of-band changes are blocked: limit `kubectl` write access, manage Argo CD RBAC, and alert on drift.
- Detect and respond: central logs, alerts on auth failures, new admins, script-console use and unusual outbound connections from build hosts; a written incident runbook; tested off-site backups with a written RTO and RPO.
- Treat AI-suggested dependencies and snippets as untrusted input: check versions against a vulnerability database or approved list before accepting them.

## Interview questions
**Q:** What is DevSecOps and how does it differ from DevOps?
**A:** It is DevOps with security considered in every activity (Git, IaC, containers, Kubernetes, CI/CD), owned by the same team rather than a separate gatekeeper. Tools automate the checks so security is just another test.

**Q:** What does "shift left" mean, and does it mean we skip production security?
**A:** It means doing security work earlier, at design and commit time, where fixes are cheapest. No: you still harden, monitor and respond on the right side of the pipeline.

**Q:** Compare SAST, SCA and DAST.
**A:** SAST reads your source code without running it, SCA checks third-party dependencies for known CVEs, and DAST attacks a running app from outside. They find different problems and complement each other, plus manual pen testing.

**Q:** Why is a scanner that exits 0 on findings a problem?
**A:** It only produces a report, so insecure builds still deploy. A gate needs a non-zero exit on a chosen severity wired into a required check.

**Q:** A developer pushed a secret to GitHub. What do you do?
**A:** Revoke and rotate it immediately, because clones and forks may exist and history cleanup is too late. Then review access logs, remove it from history as cleanup, and add prevention: pre-commit, push protection and a CI scan.

**Q:** `.gitignore` versus a pre-commit hook for secrets?
**A:** `.gitignore` skips known file names such as `.env`. A hook inspects content for patterns in any file, but only on the developer's machine, so CI scanning must back it up.

**Q:** Why use OIDC instead of storing cloud keys in CI secrets?
**A:** Static keys live for months, are visible to many people and cannot be tied to one run. With OIDC the job gets credentials that last minutes, tied to the repo, branch and environment claims.

**Q:** Terraform plan succeeded. Why might the infrastructure still be insecure?
**A:** Plan checks syntax and the diff, not security policy, so a public bucket or an SSH rule open to the world is valid. Run Checkov or Trivy config in the pull request and review the result.

**Q:** Why not run containers as root?
**A:** Root in a container makes escapes and host-mount damage far worse, and it lets a compromised process install tools or starve the host. Use `USER`, drop capabilities and set `no-new-privileges`.

**Q:** Why do multi-stage and distroless images help security?
**A:** Fewer packages mean a smaller attack surface and fewer CVEs; only the runtime artifact ships. Distroless also removes the shell and package manager, though its tags can lag the newest runtime versions.

**Q:** Are Kubernetes Secrets secure?
**A:** By default they are only base64 encoded and readable by anyone with `get secret` or access to etcd. Add RBAC, etcd encryption and an external store such as Vault via External Secrets, and never let apps print them.

**Q:** Scenario: CI needs to deploy to one namespace. How do you give it access?
**A:** Create a dedicated ServiceAccount, a Role with only the verbs and resources needed, and a RoleBinding. Verify with `kubectl auth can-i --as=system:serviceaccount:ns:name`, and never bind cluster-admin.

**Q:** What is dependency confusion and how do you prevent it?
**A:** A build tool that checks both a private and a public index installs a public package with the same name and a higher version. Use one internal proxy index only, scoped names, pinned versions with hashes, lock files, and reserve your internal names publicly.

**Q:** Baseline versus full ZAP scan, and when to run each?
**A:** Baseline spiders briefly and only passively scans, so it suits every commit or pull request. Full scan does an unlimited spider plus active attacks, so run it on a schedule or before release against staging.

**Q:** How do you make an introduction of DevSecOps to a legacy team with old pipelines?
**A:** Start with a threat model and a PDF report to create shared understanding, then add the cheap controls first: secret scanning, branch protection, dependency checks. Tune alerts to avoid noise and show findings on a dashboard.

**Q:** Why is the build server a high-value target?
**A:** It holds credentials and deploys to every environment, so compromising it controls the pipeline. Harden it with no defaults, MFA, patching, private network, agent isolation and monitoring.

**Q:** What is an SBOM and why keep one?
**A:** A software bill of materials lists every component in an artifact. When a new CVE is announced you can search SBOMs to see which images are affected without rebuilding anything.

**Q:** Why do security controls tend to fail during outages, and what is the fix?
**A:** Pressure leads to shortcuts like verbose logging with tokens or temporary admin rights that never get reverted. Prepare a break-glass procedure, masking, short-lived credentials and review of temporary changes.

## Quiz
### Which statement best describes shift left?
- [ ] Moving all security testing to a single stage after production deploy
- [x] Adding security checks earlier in the lifecycle where fixes are cheaper
- [ ] Removing security checks from the right side of the pipeline
- [ ] Giving the security team control of every merge
> Shift left means doing security work early (design, commit, pull request) while still keeping later controls.

### A Trivy step reports 23 CVEs but the job is green. What is the most likely cause?
- [ ] Trivy cannot fail a job
- [ ] The image is signed
- [x] The step uses exit-code 0 or an informational severity setting
- [ ] Docker caches the scan result
> With exit-code 0 the scanner only reports, so findings never fail the pipeline.

### Which tool category analyses a running application from the outside without seeing source code?
- [ ] SAST
- [ ] SCA
- [x] DAST
- [ ] Secret scanning
> DAST is black-box testing of a running app, for example OWASP ZAP.

### A secret was pushed to a public repo and removed in the next commit. What is the correct response?
- [ ] Nothing, the new commit hides it
- [ ] Only rewrite history with a cleaner tool
- [x] Revoke and rotate the secret, then clean up history and add prevention
- [ ] Make the repository private and keep the key
> Copies and forks may exist, so only rotation actually removes the risk.

### Why can `terraform plan` succeed for a Terraform file that opens SSH to 0.0.0.0/0?
- [ ] Terraform always allows SSH
- [x] Plan validates syntax and the resource graph, not security policy
- [ ] Plan automatically fixes insecure rules
- [ ] AWS blocks it at apply time
> A policy scanner such as Checkov or Trivy config is needed to flag valid but insecure settings.

### What is the main advantage of OIDC federation from CI to a cloud provider?
- [ ] It makes the pipeline faster
- [ ] It encrypts the Docker image
- [x] Jobs get short-lived credentials, so no long-lived key is stored
- [ ] It removes the need for IAM roles
> The cloud trusts the CI provider's signed token and issues temporary credentials tied to repo and branch claims.

### Which Kubernetes combination gives a CI deployer least privilege in one namespace?
- [ ] ServiceAccount plus ClusterRoleBinding to cluster-admin
- [x] ServiceAccount plus a namespaced Role limited to needed verbs plus a RoleBinding
- [ ] The default ServiceAccount with no Role
- [ ] A Secret containing the admin kubeconfig
> A Role and RoleBinding scope permissions to one namespace and specific verbs.

### Which package-manager setting reduces the risk of dependency confusion?
- [ ] Always use `--extra-index-url` for private packages
- [ ] Use the latest version of every package
- [x] Use a single private index with pinned versions, lock files and scoped names
- [ ] Disable lock files for flexibility
> Fixing the source and the exact versions stops a higher-version public package from winning.

### Which ZAP scan is suited to run on every pull request?
- [x] Baseline scan
- [ ] Full active scan
- [ ] Scan of the production site
- [ ] Manual penetration test
> Baseline is short and passive, so it does not slow delivery; full scans run periodically on staging.

### Why is mounting the Docker socket into a CI container dangerous?
- [ ] It makes the socket file larger
- [ ] It disables image caching
- [x] It gives that container effectively root control of the host
- [ ] It only affects Windows hosts
> Anyone who can talk to the Docker daemon can start privileged containers and mount the host filesystem.

### What does an SBOM help you do?
- [ ] Speed up image builds
- [x] Find which artifacts contain a vulnerable component without rebuilding
- [ ] Encrypt dependencies
- [ ] Replace dependency scanning entirely
> An SBOM is an inventory of components you can search and scan when a new CVE appears.

### Recall (CI/CD): what makes a pipeline stage a gate?
- [ ] It is slow
- [ ] It is pretty
- [ ] It has a name
- [x] It fails the pipeline on a bad result
> A gate can say no.

### Recall (Container Security): which user should containers avoid?
- [ ] Nobody
- [x] Root
- [ ] App user
- [ ] Read-only user
> Run as non-root.

### Recall (Git): why is a committed secret compromised?
- [ ] Git encrypts it
- [ ] Branches hide it
- [x] History and clones keep it
- [ ] It expires
> Git keeps history forever.

### A team reports an excellent MTTR for critical findings. What should you ask next?
- [x] How old are the ones that are still open?
- [ ] How many tools do you use?
- [ ] Who caused them?
- [ ] Can we drop the low ones?
> MTTR counts closed findings only, so old open ones are invisible in it.

## Cheat sheet
| Command / term | What it does |
|---|---|
| Shift left | Move security checks earlier in the lifecycle |
| STRIDE | Spoofing, Tampering, Repudiation, Information disclosure, DoS, Elevation of privilege |
| Threat Dragon | Free OWASP tool to draw a system and generate STRIDE threats |
| SAST | Static source analysis (Semgrep, CodeQL, SonarQube) |
| SCA | Dependency CVE checks (npm audit, pip-audit, Dependabot, OSV-Scanner) |
| DAST | Attack a running app from outside (OWASP ZAP) |
| `pre-commit install` | Installs the Git hook defined in `.pre-commit-config.yaml` |
| `gitleaks git -v` | Scans repo history for secrets |
| `npm audit --audit-level=high` | Fails on high or critical npm vulnerabilities |
| `npm ci --ignore-scripts` | Exact lockfile install without install hooks |
| `pip-audit -r requirements.txt` | Lists CVEs in Python dependencies |
| `semgrep scan --config p/ci --error` | SAST scan that exits 1 on findings |
| `trivy image --severity HIGH,CRITICAL --exit-code 1 IMG` | Image scan used as a gate |
| `trivy fs .` | Scans project files and lock files for CVEs |
| `trivy config .` | Scans Terraform, Kubernetes and Dockerfile settings |
| `checkov -d dir/` | IaC policy scan for Terraform and Kubernetes |
| `trivy image --format cyclonedx -o sbom.json IMG` | Creates an SBOM |
| `exit-code: '1'` | Makes an action step fail the job on findings |
| `permissions: id-token: write` | Lets a GitHub job request an OIDC token |
| OIDC | Short-lived credentials from a signed CI identity token |
| Vault dynamic secret | Credential generated on demand with a TTL |
| `zap-baseline.py -t URL` | Fast passive ZAP scan for CI |
| `zap-full-scan.py` / `zap-api-scan.py` | Slow active scan / scan from an OpenAPI definition |
| `kubectl auth can-i VERB RES --as=system:serviceaccount:ns:sa` | Test what an identity may do |
| `runAsNonRoot`, `capabilities.drop: ALL` | Pod securityContext hardening fields |
| NetworkPolicy | Restricts pod traffic by label; needs an enforcing CNI |
| Kyverno ClusterPolicy | Admission policy that blocks bad Kubernetes objects |
| CODEOWNERS | Names required reviewers per path |
| Dependency confusion | Public package with higher version beats an internal one |

## Go deeper
- Abhishek Veeramalla, "DevOps to DevSecOps in 9 Hours" and the Day 1 to 7 series — threat modeling, Git and Terraform security, Vault with OIDC, container hardening, Kubernetes controls, and the end-to-end capstone.
- TryHackMe DevSecOps room walkthroughs (Introduction, CI/CD and Build Security, Dependency Management, Secure GitOps, DAST) — culture, build server and runner hardening, supply chain, Argo CD hardening, ZAP in a pipeline.
- "DevSecOps from Zero to Production: 5 Real Security Incident Labs" and its episodes — failures behind green pipelines: open SSH, non-blocking scans, cluster-admin CI, leaked artifacts, ungated SonarQube.
- freeCodeCamp "Web App Vulnerabilities, DevSecOps Course for Beginners" — vulnerability vocabulary, SAST/SCA/container scanning on a deliberately vulnerable app.
- "Securing DevOps: Security in the Cloud" (book) — test-driven security, secret handling, logging and detection, risk management.
- CompTIA Security+ SY0-701 course notes — NIST CSF, zero trust, vulnerability management, incident response, governance.
- OWASP DevSecOps Guideline and Threat Dragon: https://owasp.org/
- OWASP ZAP documentation: https://www.zaproxy.org/docs/
- Trivy documentation: https://trivy.dev/latest/docs/
- GitHub Actions security hardening: https://docs.github.com/en/actions/security-for-github-actions
- Kubernetes security docs: https://kubernetes.io/docs/concepts/security/
