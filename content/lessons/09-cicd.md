---
id: cicd
title: CI/CD & GitHub Actions
group: CI/CD
order: 09
level: beginner → intermediate
time: 12h
summary: Automate build, test, scan and deploy with GitHub Actions (plus Jenkins and GitOps), so every push is checked by a robot and only safe code reaches production.
---
## Overview
Continuous Integration (CI) means every developer merges small changes into a shared branch often, and a server builds and tests each change automatically. Continuous Delivery or Deployment (CD) means the artifact that passed CI is released to an environment with no hand-typed steps. CI ends at a deployable artifact (a Docker image or jar); CD starts from that artifact and ends with a verified running release. A pipeline is the ordered, automated list of steps between a `git push` and a live service.

In the DevOps loop this sits right after Git and right before the infrastructure: code is pushed to Git, the pipeline lints, tests, scans and packages it, pushes an image to a registry, then deploys to a server or a Kubernetes cluster that Terraform created. Monitoring closes the loop and feeds problems back to the next commit. The pipeline is also where DevSecOps becomes real: secret scanning, dependency scanning, static analysis and image scanning run on every change, and a failing check blocks the release.

This lesson teaches GitHub Actions first (free, YAML, lives next to your code), then Jenkins (still common in companies, so you must read a Jenkinsfile), and finally the GitOps pull model with Argo CD. After it you can write a multi-job workflow with caching, matrices and secrets; gate merges with branch protection; build and push an image; deploy over SSH; run Trivy, Gitleaks and SonarQube as real gates; harden runners; and explain a full CI/CD architecture in an interview.

## Why it matters
**Before:** a developer builds on their laptop, copies files to the server by hand, and forgets a `.env` file. Bugs are found days later, merges collide, one person's change breaks another's, the release takes an afternoon, and quality depends on human discipline. Different Python or Node versions on dev and prod cause "works on my machine" outages.

**After:** every push triggers the same scripted checks on a clean machine. Broken code is rejected within minutes, main is always deployable, deployments are one merge away, and every release is traceable to a commit, a reviewer and a pipeline run.

**Real-world example:** in a well-known teaching demo, a Flask app on an old `python:3.8` base image built and ran fine, yet a Trivy scan showed about 23 known vulnerabilities (10 high). The security workflow existed but ran Trivy with `exit-code: 0`, so the pipeline stayed green and the deploy step still ran. Changing it to fail on CRITICAL and HIGH findings stopped the deploy until the base image was upgraded. The lesson: a scanner only protects you when its result can fail the build. A tool that reports is a dashboard; a tool that fails the job is a gate.

## Diagram
```mermaid
flowchart LR
    DEV[Developer] -->|push or PR| GIT[GitHub repo]
    GIT -->|event| CI[Workflow runner]
    subgraph CI_STAGES[CI stages]
        L[Lint and test] --> S[Scan: secrets, deps, SAST]
        S --> B[Build image]
        B --> IS[Image scan]
    end
    CI --> L
    IS -->|push image| REG[Registry GHCR]
    REG --> CD{Deploy method}
    CD -->|push: SSH or kubectl| SRV[Server or cluster]
    CD -->|pull: Argo CD watches Git| K8S[Kubernetes]
    SRV --> MON[Monitoring]
    K8S --> MON
    MON -.->|feedback| DEV
```

## Core concepts
### Continuous Integration, Delivery and Deployment
CI is the habit of merging small changes often and verifying each with automated build, lint and tests. Continuous Delivery means every passing change is releasable and a human presses the final button. Continuous Deployment removes that button: a green pipeline goes straight to production. Analogy: CI is the factory's quality inspector at every station; CD is the truck that ships what passed inspection. Tiny example: a team that merges to `dev`, runs CI on the pull request, and auto-deploys `main` after a release PR is doing CI plus continuous deployment.

### Branch flow and quality gates
A common flow is `main` (production), `dev` (integration) and short-lived `feature/*` branches. A developer branches from `dev`, opens a pull request, CI runs, and merge is allowed only when checks are green and someone else approved. At release time a PR from `dev` to `main` runs CI again, then deploys. A **gate** is any checkpoint that must pass before code moves forward: quality (tests, coverage), security (scans), release (versioning, approvals) and environment validation. Gates must be technically enforced (branch protection, required checks), because a written policy alone does not stop a mistake or an attacker.

### GitHub Actions anatomy
A **workflow** is one YAML file in `.github/workflows/` (the folder name must be exact, or nothing runs). It starts on an **event** (`push`, `pull_request`, `schedule`, `workflow_dispatch`). It contains **jobs**, which run in parallel by default; `needs:` orders them. Each job runs on a **runner** and contains **steps**, run in order. A step is either `uses:` (a prebuilt action, inputs under `with:`) or `run:` (shell commands). Tiny example: `on: push` plus one job with `steps: [uses: actions/checkout@v4, run: npm test]` is a complete CI.

### Runners: hosted vs self-hosted
A GitHub-hosted runner (`ubuntu-latest`) is a fresh virtual machine created for the job and destroyed afterwards, so nothing persists. It already has Docker and Git, but not every language runtime, so you add `setup-node`, `setup-java` and similar. A self-hosted runner is your own VM, server or container registered to the repo; it makes outbound HTTPS calls to GitHub to fetch jobs, so it needs no inbound ports. Use self-hosted for private networks (reaching an internal SonarQube), more RAM, or special tools. Never attach a self-hosted runner to a public repository unless it is ephemeral, because a pull request from a fork can run code on your machine. Jenkins calls the same idea an agent or node.

### Contexts, expressions, variables and secrets
Inside YAML, `${{ ... }}` evaluates an expression. Common contexts: `github.sha`, `github.ref_name`, `github.event_name`, `secrets.NAME`, `vars.NAME`, `env.NAME`, `matrix.x`, `needs.job.outputs.x`. **Secrets** (Settings, Secrets and variables, Actions) are encrypted, masked in logs and cannot be read back after saving; names use letters, digits and underscores only. **Variables** (`vars`) hold non-sensitive config. Secrets can be scoped to a repository, an organization or an **environment**; environment secrets are only released to jobs that target that environment (and pass its protection rules). Tiny example: `password: ${{ secrets.DOCKERHUB_TOKEN }}`. A forgotten `$` makes it plain text and breaks the step.

### Dependencies between jobs, and conditions
`needs: [build]` makes a job wait for another and skip itself if that one fails. `if:` adds conditions, for example `if: github.event_name == 'push' && github.ref == 'refs/heads/main'` so deploys never run for pull requests. Jobs do not share a filesystem; pass files with artifacts and small values with job `outputs`. Beware `continue-on-error: true`: fine in a demo that wants to show every job, but in production it silently turns failures into green ticks.

### Caching, matrices and artifacts
Caching skips repeated downloads: `actions/setup-node@v4` with `cache: npm` caches by lock file. A **matrix** runs the same job over combinations (Node 20 and 22, or Python 3.11 and 3.12) in parallel, so you test what you support. **Artifacts** (`actions/upload-artifact@v4`, `download-artifact@v4`) keep outputs such as a built bundle or a test report after the runner disappears. Docker layer caching works because you copy the dependency file first, install, then copy source, so unchanged dependencies reuse the cached layer.

### Reusable workflows, composite actions and triggers
A reusable workflow (`on: workflow_call`) is a pipeline other repos or workflows call with `uses: org/repo/.github/workflows/x.yml@v1`, which is how a platform team standardizes CI. A composite action bundles several steps into one reusable `uses:` step. Trigger filters (`branches`, `paths`, `tags`) save minutes, but a wrong filter is a classic reason a workflow "did not run". Add `workflow_dispatch` so you can start it by hand while debugging.

### Build once, tag by commit, push to a registry
A registry is to images what GitHub is to code: build once, pull anywhere. Docker Hub, GitHub Container Registry (GHCR) and Amazon ECR are common. Tag images with the commit SHA (and optionally a release version) so every running container maps to exactly one commit; avoid relying on `latest`, which cannot be traced or rolled back. Authenticate CI with a scoped access token or the built-in `GITHUB_TOKEN` (for GHCR), never your account password.

### Deployment strategies: push, pull and GitOps
Push-based CD means the pipeline reaches out (SSH, `kubectl`, Ansible) and changes the server. It is simple but couples build to deploy and requires cluster credentials inside CI. Pull-based CD (GitOps) means a controller inside the cluster, such as Argo CD or Flux, watches a Git repo of manifests and makes the cluster match it. CI's last step only updates the image tag in the manifest repo. Benefits: Git is the single source of truth, config changes are reviewed and auditable, rollback is `git revert`, and hand edits to the cluster are reverted (drift correction). Release patterns: rolling update (default in Kubernetes), blue-green (two environments, switch traffic) and canary (a small percentage first).

### Jenkins essentials
Jenkins is a self-hosted automation server. Vocabulary: **job** (unit of work: freestyle or pipeline), **build** (one run, numbered), **pipeline** (stages in code, in a `Jenkinsfile`), **controller** and **agent** (node that executes), **executor** (a slot for one build), **plugin**, **workspace** and **credentials**. Declarative pipelines (`pipeline { agent ... stages { ... } }`) are structured and the default choice; scripted pipelines are raw Groovy for special cases. Trigger with a webhook (instant, no wasted polling) rather than Poll SCM (a build can wait for the next poll, hours in a bad schedule). Plugin-installed tools (NodeJS, Sonar scanner) must be declared with `tools {}`; tools installed on the host (Trivy, Gitleaks) can be called straight from `sh`.

### Pipeline security: scanning types and what each catches
SCA (software composition analysis) checks dependencies for known CVEs: `npm audit`, `pip-audit`, `trivy fs`, Dependabot. SAST reads source code for flaws: SonarQube, CodeQL. Secret scanning finds committed credentials: Gitleaks. Image scanning checks OS and library packages in the built image: Trivy. IaC scanning checks Terraform and Kubernetes YAML: Checkov. DAST attacks a running app by URL: OWASP ZAP. Ordering matters: cheap and fast first (lint, secrets, deps), image scan after the build, DAST after a deploy to a test environment. SonarQube is code analysis only; it does not scan container images.

### Securing the pipeline itself
The build system is a high-value target: whoever controls it can ship code to every environment. Core controls: least-privilege `GITHUB_TOKEN` permissions, protected branches with required reviews, CODEOWNERS on workflow files, separate runners per trust level (dev vs prod), short-lived cloud credentials through OIDC instead of stored keys, pinned third-party actions, and no secrets in logs. Treat `.github/workflows/*.yml` as code with deploy rights, because it is.

## Commands and examples
### Smallest useful workflow
Use this to prove Actions works on a repo: it runs on every push and pull request.
```yaml
# .github/workflows/hello.yml
name: Hello
on: [push, pull_request]          # events that start the workflow
jobs:
  hello:
    runs-on: ubuntu-latest        # fresh GitHub-hosted VM, destroyed after the job
    steps:
      - uses: actions/checkout@v4 # copy the repo onto the runner
      - run: echo "Commit ${{ github.sha }} on ${{ github.ref_name }}"
```

### Node CI with cache, lint and test
Run this on every pull request to a Node project. `npm ci` installs exactly what the lock file says.
```yaml
name: CI
on:
  push:
    branches: [main, dev]
  pull_request:
    branches: [main, dev]
permissions:
  contents: read                  # least privilege for GITHUB_TOKEN
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true        # newer push cancels the older run on the same branch
jobs:
  build-and-test:
    runs-on: ubuntu-latest
    timeout-minutes: 15           # never let a stuck job burn minutes
    defaults:
      run:
        working-directory: server # monorepo folder for run steps
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: server/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npm test --if-present
```

### Matrix build across versions
Use a matrix to prove the code works on every version you claim to support.
```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false            # let all combinations finish even if one fails
      matrix:
        python-version: ["3.11", "3.12"]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: ${{ matrix.python-version }}
          cache: pip
      - run: pip install -r requirements.txt
      - run: pytest -q
```

### ESLint and Prettier setup
Linters catch style and bug patterns before a human reviews. Run these locally first so CI never surprises you.
```bash
npm i -D eslint prettier
# package.json scripts to add:
#   "lint": "eslint .", "lint:fix": "eslint . --fix", "format": "prettier --write ."
npm run lint                       # exits non-zero on errors, which fails the CI step
```
```js
// eslint.config.js (flat config, current ESLint format)
export default [
  { files: ["**/*.js"], rules: { semi: ["error", "always"], "no-unused-vars": "warn" } },
];
```

### Job dependencies, outputs and conditions
Use `needs` to order jobs and `outputs` to pass a small value between them.
```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    outputs:
      tag: ${{ steps.meta.outputs.tag }}   # expose a step output as a job output
    steps:
      - uses: actions/checkout@v4
      - id: meta
        run: echo "tag=${GITHUB_SHA::7}" >> "$GITHUB_OUTPUT"   # short commit id
  deploy:
    needs: build                           # waits, and is skipped if build fails
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deploying tag ${{ needs.build.outputs.tag }}"
```

### Pass files between jobs with artifacts
Jobs run on different machines, so upload what the next job needs.
```yaml
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: mkdir out && date > out/report.txt
      - uses: actions/upload-artifact@v4
        with:
          name: report
          path: out/
          retention-days: 7          # keep storage small
  use:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: report
      - run: cat report.txt
```

### Build and push an image to GHCR
GHCR needs no extra account: the built-in `GITHUB_TOKEN` can push if the job has `packages: write`.
```yaml
name: Image
on:
  push:
    branches: [main]
permissions:
  contents: read
  packages: write                  # allow pushing to ghcr.io for this job only
jobs:
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}   # no stored secret needed
      - uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          tags: |
            ghcr.io/${{ github.repository }}:${{ github.sha }}
            ghcr.io/${{ github.repository }}:latest
          cache-from: type=gha         # reuse layers between runs
          cache-to: type=gha,mode=max
```
Note: older tutorials push to Docker Hub with `DOCKERHUB_USERNAME` and a Docker Hub access token. That works the same way; the image name must be `username/image:tag` or the push is rejected.

### Gitleaks secret scan as a gate
Run it early and on full history so an old leaked key is also found. A finding fails the job.
```yaml
  secrets-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0           # full history, otherwise old commits are not scanned
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```
Locally, the same check before you commit:
```bash
gitleaks detect --source . --exit-code 1   # non-zero exit if a secret is found
```

### Trivy image scan that really blocks
`exit-code: '1'` is what turns a report into a gate. No space after the comma in `severity`.
```yaml
      - uses: aquasecurity/trivy-action@0.28.0   # pin a released version, check the repo for the latest
        with:
          image-ref: ghcr.io/${{ github.repository }}:${{ github.sha }}
          format: table
          exit-code: '1'            # fail the job on findings
          severity: 'CRITICAL,HIGH' # only these severities fail it
          ignore-unfixed: true      # skip CVEs that have no patch yet
```
Locally on Ubuntu, scan before you push:
```bash
trivy image --severity CRITICAL,HIGH --exit-code 1 myapp:dev
trivy fs --severity CRITICAL,HIGH .   # scan dependencies in the source folder (SCA)
```

### Dependency audit and Dependabot
Audit dependencies in CI and let Dependabot open update PRs.
```yaml
      - run: npm audit --audit-level=high   # fails on high or critical advisories
```
```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: "/"
    schedule: { interval: weekly }
  - package-ecosystem: github-actions    # keeps action versions current too
    directory: "/"
    schedule: { interval: weekly }
```

### SonarQube SAST with a quality gate check
Scanning alone only reports. The gate-check step is what stops a deploy. SonarQube Community runs locally in Docker (needs a self-hosted runner if the runner cannot reach it).
```bash
# run a local SonarQube (1-2 minutes to start; login admin/admin, you are forced to change it)
docker run -d --name sonarqube -p 9000:9000 sonarqube:community
```
```ini
# sonar-project.properties  (exact file name; "sonar-projects" is a common typo)
sonar.projectKey=my-app
sonar.projectName=my-app
sonar.sources=src
```
```yaml
      - uses: SonarSource/sonarqube-scan-action@v5   # check the marketplace for the current major
        env:
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
          SONAR_HOST_URL: ${{ vars.SONAR_HOST_URL }}
      - uses: SonarSource/sonarqube-quality-gate-action@v1
        timeout-minutes: 5          # fails the job when the gate is red
        env:
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
```
A sensible custom gate: security, reliability and maintainability ratings A, coverage at least 80 percent, security hotspots 100 percent reviewed. The default "Sonar way" on new code can pass despite real issues, so tighten it.

### Deploy over SSH (simple push CD)
Good for a single VM. The key is a deploy-only key, and the host key is pinned rather than blindly accepted.
```yaml
  deploy:
    needs: [build-and-test]
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production        # can require reviewers and holds environment secrets
    steps:
      - name: Prepare SSH
        run: |
          mkdir -p ~/.ssh
          echo "${{ secrets.DEPLOY_KEY }}" > ~/.ssh/key && chmod 600 ~/.ssh/key
          echo "${{ secrets.DEPLOY_KNOWN_HOSTS }}" > ~/.ssh/known_hosts   # output of: ssh-keyscan -H <host>
      - name: Deploy
        run: |
          ssh -i ~/.ssh/key ${{ secrets.DEPLOY_USER }}@${{ secrets.DEPLOY_HOST }} \
            "cd /opt/app && git fetch origin && git reset --hard origin/main && docker compose up -d --build"
```
Older tutorials run `ssh-keyscan` inside the pipeline to skip the "continue connecting?" prompt; that is convenient but trusts whatever answers, so pin the host key once as above. Alternatively use `appleboy/ssh-action@v1` with `host`, `username`, `key` and a `script:` that does `docker stop app || true; docker rm app || true; docker pull ...; docker run -d --name app ...`. The `|| true` keeps the first deploy from failing, and `--name` lets the next deploy find the old container.

### Environments with required reviewers
Protect production with a manual approval and environment-scoped secrets. Configure in Settings, Environments, then reference by name.
```yaml
  deploy-prod:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment:
      name: production              # job pauses until a required reviewer approves
      url: https://app.example.com
    steps:
      - run: echo "Approved, deploying"
```

### Cloud login with OIDC instead of stored keys
The job gets a short-lived token from GitHub that AWS trusts, so no long-lived access key sits in secrets. Create the IAM role and trust policy first (see the Terraform lesson).
```yaml
permissions:
  id-token: write                   # lets the job request an OIDC token
  contents: read
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/gha-deploy   # example account id
          aws-region: us-east-1
      - run: aws sts get-caller-identity   # prints the assumed role, proving it worked
```

### Reusable workflow
Define once, call from many repos or jobs.
```yaml
# .github/workflows/ci-reusable.yml
on:
  workflow_call:
    inputs:
      node-version:
        type: string
        default: "20"
jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "${{ inputs.node-version }}" }
      - run: npm ci && npm test
```
```yaml
# caller workflow
jobs:
  call-ci:
    uses: ./.github/workflows/ci-reusable.yml
    with:
      node-version: "22"
```

### Self-hosted runner on an Ubuntu VM
Use when a job must reach a private service or needs more RAM. Get the exact commands and token from Settings, Actions, Runners, New self-hosted runner (the token is sensitive, treat it like a password).
```bash
mkdir actions-runner && cd actions-runner
# download and extract the tarball shown on the GitHub page, verify its sha256, then:
./config.sh --url https://github.com/OWNER/REPO --token <TOKEN> --labels self-hosted,lab
./run.sh                       # prints "Listening for jobs"
sudo ./svc.sh install && sudo ./svc.sh start   # optional: run as a systemd service
```
```yaml
    runs-on: [self-hosted, lab]    # label mismatch or runner offline leaves the job queued forever
```
The runner only needs outbound 443 to GitHub; do not open inbound ports for it.

### Jenkins in Docker, and its first pipeline
Jenkins is useful to know even if you prefer Actions. This runs it locally; mounting the Docker socket gives containers root-level power over the host, so use it only on a lab machine.
```bash
docker run -d --name jenkins -p 8080:8080 -p 50000:50000 \
  -v jenkins_home:/var/jenkins_home \
  jenkins/jenkins:lts                      # use LTS, not weekly builds
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword   # first unlock password
```
```groovy
// Jenkinsfile (declarative) in the repo root
pipeline {
  agent any
  options { timeout(time: 20, unit: 'MINUTES'); disableConcurrentBuilds(); buildDiscarder(logRotator(numToKeepStr: '10')) }
  environment { IMAGE = "myapp:${env.BUILD_NUMBER}" }
  stages {
    stage('Build')   { steps { sh 'docker build -t $IMAGE .' } }
    stage('Test')    { steps { sh 'docker run --rm $IMAGE npm test' } }
    stage('Scan')    { steps { sh 'trivy image --exit-code 1 --severity CRITICAL,HIGH $IMAGE' } }
  }
  post { failure { echo 'Build failed, notify the team' } }   // add mail or Slack here
}
```

### Jenkins quality gate and secrets
Plugin-installed tools need `tools {}`. The Sonar server must send a webhook back to `http://<jenkins>:8080/sonarqube-webhook/` (no extra trailing slash) or the gate step hangs.
```groovy
pipeline {
  agent any
  tools { nodejs 'NodeJS20' }                       // name set in Manage Jenkins, Tools
  stages {
    stage('Secrets') { steps { sh 'gitleaks detect --source . --exit-code 1' } }
    stage('Sonar')   { steps { withSonarQubeEnv('sonar') { sh 'sonar-scanner -Dsonar.projectKey=my-app' } } }
    stage('Gate')    { steps { timeout(time: 5, unit: 'MINUTES') { waitForQualityGate abortPipeline: true } } }
    stage('Push')    {
      steps {
        withCredentials([usernamePassword(credentialsId: 'dockerhub', usernameVariable: 'U', passwordVariable: 'P')]) {
          sh 'echo "$P" | docker login -u "$U" --password-stdin'   // secret never appears in the command line
        }
      }
    }
  }
}
```

### GitOps hand-off: update the image tag in a manifest
CI's last job edits the manifest repo; Argo CD (running in the cluster) notices and syncs.
```bash
# in CI, after the image was pushed with the commit SHA as tag
git clone https://x-access-token:${MANIFEST_PAT}@github.com/OWNER/app-manifests.git
cd app-manifests
sed -i "s|image: ghcr.io/OWNER/app:.*|image: ghcr.io/OWNER/app:${GITHUB_SHA}|" k8s/deployment.yaml
git config user.name "ci-bot" && git config user.email "ci-bot@example.com"
git commit -am "deploy app ${GITHUB_SHA::7}" && git push
```
```yaml
# Argo CD Application: watch the manifest repo and self-heal drift
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata: { name: app, namespace: argocd }
spec:
  project: default
  source: { repoURL: https://github.com/OWNER/app-manifests.git, targetRevision: main, path: k8s }
  destination: { server: https://kubernetes.default.svc, namespace: default }
  syncPolicy: { automated: { prune: true, selfHeal: true } }   # revert manual edits
```

### Debug a failing run from the terminal
The GitHub CLI shows runs and logs without opening the browser, and `act` runs workflows locally in Docker.
```bash
gh run list --limit 5                      # recent runs and status
gh run view --log-failed                   # only the logs of failed steps
gh workflow run ci.yml --ref dev           # needs workflow_dispatch in the file
gh secret set DEPLOY_HOST --body "203.0.113.10"   # example IP, set a secret from the CLI
# optional local runner for quick feedback (installs separately from GitHub):
act -j build-and-test
```

## Try it
### Lab 1: Your first workflow
Goal: make a push trigger a workflow and see a green check.
1. Create a new GitHub repo (public is fine) and clone it: `git clone <url> cicd-lab && cd cicd-lab`.
2. Create `.github/workflows/hello.yml` with the smallest workflow from the examples.
3. Commit and push: `git add . && git commit -m "add hello workflow" && git push`.
4. Open the repo Actions tab and click the run; expand each step.
5. Break it on purpose: add `- run: exit 1`, push, and observe the red cross and the email or notification.

**Verify:** `gh run list --limit 2` shows the newest run as `failure` and the previous one as `success`. Remove the `exit 1` line, push, and the newest run shows `success`.

### Lab 2: Node CI with branch protection
Goal: make a failing lint block a pull request from merging.
1. Make a tiny Node project: `npm init -y && npm i -D eslint` and add `"lint": "eslint ."` to `scripts`. Add the flat `eslint.config.js` from the examples.
2. Add the Node CI workflow (job name `build-and-test`) and push to `main`. Create a `dev` branch.
3. In Settings, Branches (or Rulesets), add a rule for the exact branch name `main`: require a pull request, and require the status check `build-and-test`. A wrong branch name pattern leaves merging unblocked.
4. Create `feature/bad-lint`, add `const unused = 1` plus a missing semicolon, push, and open a PR to `main`.
5. Observe the check fail and the merge button blocked; fix the code, push, and watch it turn green.

**Verify:** `gh pr checks` on the PR prints `build-and-test fail` before the fix and `build-and-test pass` after. The PR page says merging is blocked until checks pass.

### Lab 3: Build, scan and push an image, with a real gate
Goal: prove a vulnerable base image fails the pipeline and a fixed one passes.
1. Add `Dockerfile` using an old base: `FROM python:3.8` with `COPY . /app`, `WORKDIR /app`, a one-line `app.py` and `CMD ["python","app.py"]`.
2. Scan locally first: `docker build -t demo:v1 . && trivy image --severity CRITICAL,HIGH demo:v1` and note the count.
3. Add the GHCR build workflow and a Trivy step with `exit-code: '1'` placed before the push step. Make the push step `needs` the scan.
4. Push; confirm the scan step fails and no image is pushed.
5. Change the base to `python:3.12-slim`, rebuild locally, rescan, push again.

**Verify:** the first run ends `failure` at the Trivy step with CVE rows in the log; after the fix `gh run list --limit 1` shows `success`, and `docker pull ghcr.io/<you>/<repo>:<sha>` works.

### Lab 4: Secrets scanning and a self-hosted runner
Goal: block a leaked key, then run a job on your own Ubuntu machine.
1. Add the Gitleaks job. On a branch, commit a file `config.txt` containing the fake key `AKIAIOSFODNN7EXAMPLE` (AWS's documentation example, not a real key) and open a PR; the job should fail.
2. Remove the file in a new commit. Note that the key is still in history; read why in the Security notes (a real key would have to be rotated).
3. In a private test repo, register a self-hosted runner on your laptop VM using Settings, Actions, Runners, and start `./run.sh`.
4. Change `runs-on` to `self-hosted` and push; watch the job run in your terminal.
5. Stop the runner with Ctrl+C and delete it in the repo settings when done.

**Verify:** the PR check `secrets-scan` shows failed with a rule name in the log; the runner terminal prints `Running job: ...` then `Job ... completed with result: Succeeded`.

### Lab 5: One app through the whole pipeline (capstone)
Goal: take a small web app from push to a running deployment with scans and approval, the project you can show in interviews.
1. Use a small Node or Python API with a Dockerfile (multi-stage, non-root user) and a test. Put it in a repo with `main` protected.
2. Write one workflow with jobs: `lint-test` then `secrets-scan` and `deps-scan` (parallel), then `build-scan-push` (needs both; Trivy gate, push to GHCR tagged with the SHA), then `deploy`.
3. Make `deploy` use `environment: production` with yourself as required reviewer, and `if:` it only on pushes to `main`.
4. Deploy to a free target: either a local VM or a laptop using minikube or kind. Option A: SSH deploy that runs `docker compose pull && docker compose up -d`. Option B: update the image tag in a second manifest repo and install Argo CD in kind with `kubectl create namespace argocd` and the install manifest from the Argo CD docs, then apply your Application.
5. Open a PR with a small change, merge it, approve the deployment, and watch the new tag roll out.
6. Break it: add a vulnerable dependency or a hardcoded fake token, push, and confirm the right job blocks the deploy.

**Verify:** `curl -s http://localhost:<port>/health` returns your new message after the merge; `docker ps --format '{{.Image}}'` (or `kubectl get deploy app -o jsonpath='{.spec.template.spec.containers[0].image}'`) shows the tag equal to `git rev-parse HEAD`. In the break test, the deploy job shows `skipped` in the run graph.

## Common mistakes
- **Workflow never runs** — file saved in `.github/` instead of `.github/workflows/`, or a `branches`/`paths` filter does not match (editing the workflow file itself is outside an app `paths:` filter) → move it to the exact folder, widen the filter, and add `workflow_dispatch` for manual runs.
- **Scanner is green but the image is full of CVEs** — Trivy or another tool runs with `exit-code: 0`, or severity is informational only → set `exit-code: '1'` with `severity: 'CRITICAL,HIGH'` so the job fails.
- **`severity: CRITICAL, HIGH` makes the Trivy step error** — a space after the comma → write `CRITICAL,HIGH` with no space.
- **Second job runs in parallel with the first, or deploy runs even though tests failed** — missing `needs:` (or `continue-on-error: true` left in from a demo) → add `needs:` and remove `continue-on-error` in real pipelines.
- **Deploy runs on pull requests** — no condition on the event → add `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`.
- **Docker login or build fails with an empty or invalid tag** — secret name differs between the workflow and Settings (`DOCKER_USERNAME` vs `DOCKERHUB_USERNAME`), the name has a space, or the `$` is missing from `${{ secrets.X }}` → use identical names (letters, digits, underscores) and copy the syntax exactly.
- **Push to Docker Hub is rejected** — image not named `username/repo:tag`, or not logged in → retag and log in with an access token.
- **`permission denied` on `./mvnw` or a script on the runner** — the executable bit was lost (commonly from Windows) → `git update-index --chmod=+x mvnw` or `chmod +x mvnw` in a step.
- **Branch protection does not block merges** — the rule's branch name pattern is wrong, the required check name does not match the job name, or admins can bypass → fix the pattern, pick the check from the list after it has run once, and enable "include administrators".
- **Job sits "queued" forever** — self-hosted runner offline or `runs-on` labels do not match → start `./run.sh` or the service and match labels exactly.
- **Quality gate step hangs in Jenkins** — SonarQube has no webhook back to Jenkins, or the URL has an extra trailing slash → add `http://<jenkins>:8080/sonarqube-webhook/` in Sonar settings, and wrap the step in `timeout`.
- **SonarQube says "Not authorized to analyze this project or it does not exist"** — projectKey case differs from the server's key, or the file is named `sonar-projects.properties` → copy the key from the server and name the file `sonar-project.properties`.
- **Deploy to a server succeeds but the site times out** — the cloud firewall (security group) does not allow the app port → open only the needed port, ideally behind a reverse proxy on 80 and 443.
- **"Port is already allocated" during deploy** — an older container without a fixed name still holds the port → always `--name app` and `docker stop app || true; docker rm app || true` before `docker run`.
- **Surprise cloud bill after a demo** — EC2, EBS volumes, load balancers or an EKS cluster left running → delete everything (volumes and load balancers too) and prefer local kind or minikube for practice.

## Security notes
- Set `permissions:` at the top of every workflow to the minimum (`contents: read`), and raise it per job only when needed (`packages: write`, `id-token: write`). The default token can be broader than a job needs.
- Never hardcode credentials in workflows, Dockerfiles, or manifests. Use encrypted secrets, scope them to environments, and remember secrets cannot be read back, so keep the source in a password manager or vault.
- Prefer OIDC and short-lived cloud credentials over long-lived access keys in secrets. A shared long-lived key stays valid for months and cannot be attributed to a person.
- A committed secret is compromised forever: Git history keeps it, and forks and clones may have it. Rotate it first, then clean history if you want. Prevent with `.gitignore`, a local pre-commit hook, and Gitleaks in CI as the backstop (local hooks can be skipped).
- Pin third-party actions to a full commit SHA for high-risk repos (tags can be moved), or at least to a major version, and let Dependabot update them. Prefer well-known publishers such as `actions/*`, `docker/*` and the tool's own organization.
- Treat pull-request data as untrusted input. Never interpolate `${{ github.event.pull_request.title }}` or branch names straight into a `run:` script; pass them through an environment variable instead. Be careful with `pull_request_target` and `workflow_run` because they run with secrets in the base repo context.
- Self-hosted runners: use them for private repos only, run them ephemeral (one job, then destroyed), give them no reusable SSH keys, put them in a private network with restricted egress, and keep dev and prod on different runners and labels.
- Protect branches: require pull requests, required status checks, at least one approval from someone other than the author, dismiss stale approvals, and CODEOWNERS on `.github/workflows/` so workflow changes get a separate review. This is the two-person rule enforced by a control, not a policy.
- Use environment protection (required reviewers, restricted branches) so only protected branches can reach production secrets and deploy targets.
- Scan in layers: Gitleaks (secrets), `npm audit` or Trivy fs (dependencies), SonarQube or CodeQL (SAST), Trivy (image), Checkov (IaC), and later ZAP (DAST). Fail closed. Time-box any scan exception with an expiry, because "temporary" exceptions become permanent.
- Harden Jenkins: no default admin account, SSO plus MFA, role-based authorization, restricted script console, run builds on agents (0 executors on the controller), keep Jenkins and plugins patched, never expose port 8080 publicly, store secrets only in the Credentials store and mask them in logs.
- Avoid mounting `/var/run/docker.sock` into build containers on shared systems; the socket is effectively root on the host. Docker group membership has the same effect.
- Build images as non-root, multi-stage, from slim or distroless bases, pinned to versions. Image size is a security metric: fewer packages mean a smaller attack surface.
- Keep an audit trail: alert on edits to workflow files, self-approved merges, new runners being registered, and unexpected outbound connections from runners.
- Never print secrets (`echo $SECRET`, `set -x`, debug logging). Registration tokens and PATs shown in a screen recording must be revoked afterwards. Prefer fine-grained tokens limited to one repo over classic broad PATs.

## Interview questions
**Q:** What is the difference between CI, continuous delivery and continuous deployment?
**A:** CI builds and tests every change automatically after it is merged often. Continuous delivery keeps every passing build releasable with a manual approval to ship, and continuous deployment ships every passing build to production automatically.

**Q:** Walk me through a CI/CD pipeline you built.
**A:** Push or PR triggers the workflow, which lints, tests, scans secrets and dependencies, builds an image tagged with the commit SHA, scans it, pushes it to a registry, and deploys either by SSH or by updating a manifest that Argo CD syncs. Failed stages stop the pipeline and notify the team.

**Q:** What are the main parts of a GitHub Actions workflow?
**A:** An event that triggers it, one or more jobs (parallel unless `needs` orders them), a runner for each job, and steps that either `run` shell commands or `uses` a prebuilt action.

**Q:** What is the difference between `uses` and `run`?
**A:** `uses` calls a reusable action with inputs under `with`; `run` executes shell commands on the runner's operating system.

**Q:** GitHub-hosted versus self-hosted runners: when do you pick each?
**A:** Hosted runners are zero-maintenance, ephemeral and free for public repos, so they are the default. Self-hosted fits private networks, large resources or special software, but you must secure and maintain them, and avoid them on public repos.

**Q:** How do you handle secrets in a pipeline?
**A:** Store them as encrypted repository, organization or environment secrets and reference them via the secrets context; for cloud access prefer OIDC short-lived credentials. Never commit them, echo them, or bake them into images.

**Q:** A scanner finds issues but the pipeline still deploys. Why, and how do you fix it?
**A:** The scanner step does not fail the job, usually because of `exit-code: 0` or because no one checks the quality gate. Make the tool return non-zero on chosen severities, or add a gate-check step, and make deploy `needs` it.

**Q:** How do you stop broken code from reaching main?
**A:** Branch protection or rulesets: require a pull request, required status checks, at least one reviewer who is not the author, and no direct pushes. CI results become a technical gate rather than a suggestion.

**Q:** Jenkins versus GitHub Actions?
**A:** Actions is hosted with the repo, needs no server, and triggers natively, which suits GitHub-centred teams and open source. Jenkins is self-hosted with a huge plugin ecosystem and fine control, which suits complex or on-premises setups but needs maintenance and hardening.

**Q:** Why prefer a webhook over Poll SCM in Jenkins?
**A:** A webhook pushes an event when something happens, so builds start immediately with no wasted requests. Polling wastes fetches on the Git server and adds lag up to the poll interval.

**Q:** Declarative versus scripted Jenkins pipelines?
**A:** Declarative has a fixed, readable structure (`pipeline`, `stages`, `steps`) and is the default. Scripted is free-form Groovy for cases that need flexibility.

**Q:** What is GitOps, and how does it differ from push-based deployment?
**A:** In GitOps a controller inside the cluster (Argo CD or Flux) pulls desired state from Git and reconciles the cluster to it. Push deployment has CI run `kubectl` or SSH and needs credentials in CI; GitOps gives audit, easy rollback by `git revert`, and drift correction.

**Q:** Why keep Kubernetes manifests in a separate repo from application code?
**A:** Deployment changes get their own review, history and rollback independent of code changes, and CI never needs direct cluster access, only write access to the manifest repo.

**Q:** Which scan runs where: SAST, SCA, DAST, image scan, secret scan?
**A:** Secret scan and SCA run early on source (Gitleaks, npm audit or Trivy fs); SAST reads source (SonarQube, CodeQL); the image scan runs after the build (Trivy); DAST attacks a deployed test environment (ZAP).

**Q:** Scenario: a developer pushed an AWS key to a public repo. What do you do?
**A:** Revoke and rotate the key immediately, check cloud logs for use, then remove it from history and add a secret scanner and a pre-commit hook. Deleting the file in a later commit does nothing, because the key stays in history.

**Q:** Scenario: the deploy job works on your fork but the pipeline stays queued on the company repo. Causes?
**A:** The `runs-on` label may point at a self-hosted runner that is offline or labelled differently, or a required environment approval is pending. Check the runner status and the run's waiting reason.

**Q:** Why tag images with the commit SHA instead of `latest`?
**A:** A SHA tag identifies exactly which code is running and makes rollback and audit possible. `latest` moves, so you cannot tell what is deployed or reproduce it.

**Q:** How do you speed up a slow pipeline?
**A:** Cache dependencies and Docker layers, run independent jobs in parallel, cancel superseded runs with `concurrency`, use path filters in monorepos, and run fast checks first so failures appear early.

**Q:** Why should a pipeline file be protected like production code?
**A:** It executes with deploy rights and secrets, so whoever can change it can ship or steal anything. Require review and CODEOWNERS approval for workflow changes and restrict who can run prod-scoped jobs.

## Quiz
### Which key in a GitHub Actions workflow makes one job wait for another?
- [ ] `after:`
- [x] `needs:`
- [ ] `depends:`
- [ ] `requires:`
> `needs` declares job dependencies, and the dependent job is skipped if the one it needs fails.

### Where must workflow files live for GitHub to run them?
- [ ] `.github/actions/`
- [ ] `.github/`
- [x] `.github/workflows/`
- [ ] `ci/workflows/`
> GitHub only discovers workflows in the exact `.github/workflows/` directory.

### A Trivy step prints many CVEs but the pipeline is green. What is the most likely cause?
- [ ] Trivy cannot fail a pipeline
- [x] The step uses `exit-code: 0` or severity is not set to fail
- [ ] The runner is self-hosted
- [ ] The image is too small
> Trivy fails the job only when it exits non-zero, which `exit-code: '1'` with a severity list makes it do.

### What does a GitHub-hosted runner do after your job finishes?
- [ ] It keeps your files for the next run
- [ ] It stays running for caching
- [x] It is destroyed, so nothing persists
- [ ] It is returned to your account as a VM
> Hosted runners are fresh, temporary VMs, which is why caches and artifacts must be saved explicitly.

### Why is attaching a self-hosted runner to a public repository risky?
- [ ] Runners cannot reach GitHub from public networks
- [x] A fork's pull request can run arbitrary code on your machine
- [ ] Public repos cannot use secrets
- [ ] Self-hosted runners only work with Jenkins
> Untrusted pull request code executes on the runner host, so use self-hosted runners for private repos or make them ephemeral.

### What turns SonarQube from a dashboard into a real gate in CI?
- [ ] Running the scanner more often
- [ ] Using a bigger server
- [x] A step that checks the quality gate result and fails the job when it is red
- [ ] Storing the token as a variable
> Scanning only reports; the gate-check step (or `waitForQualityGate abortPipeline: true`) makes the build fail.

### Which statement about GitOps is correct?
- [ ] CI must hold cluster admin credentials to deploy
- [x] A controller in the cluster pulls desired state from Git and reverts manual drift
- [ ] It forbids using Docker images
- [ ] It replaces Git with a database
> Argo CD and Flux reconcile the cluster to what Git says, giving auditability and self-healing.

### Why is a webhook better than Poll SCM for triggering Jenkins?
- [ ] Webhooks are the only way to build Java
- [ ] Polling cannot see new commits
- [x] The event fires immediately and avoids wasted fetches
- [ ] Webhooks need no network access
> A push notification starts the build at once, while polling adds lag and load on the Git server.

### A secret was committed and then deleted in the next commit. What must you do?
- [ ] Nothing, it is gone from the repo
- [ ] Rename the file
- [x] Rotate the secret, because it is still in history and may have been copied
- [ ] Make the repo private and continue
> Git history preserves it, so only rotating the credential makes the leak harmless.

### Which tag strategy is best for traceable deployments?
- [ ] Always `latest`
- [x] The commit SHA, optionally plus a release version
- [ ] The date only
- [ ] A random name each time
> A SHA ties a running container to exactly one commit, enabling audit and rollback.

### Which permission lets a job request an OIDC token to assume a cloud role?
- [ ] `contents: write`
- [ ] `packages: write`
- [x] `id-token: write`
- [ ] `actions: read`
> `id-token: write` allows the job to obtain the short-lived OIDC token that cloud providers can trust.

### What does `cancel-in-progress: true` under `concurrency` do?
- [ ] Stops the workflow forever
- [ ] Cancels all failed jobs
- [x] Cancels an older run in the same group when a newer one starts
- [ ] Prevents pull requests from running
> It saves minutes by dropping outdated runs for the same branch or group.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `on: push / pull_request` | Event triggers that start a workflow |
| `workflow_dispatch` | Adds a manual Run workflow button and `gh workflow run` support |
| `runs-on: ubuntu-latest` | Picks a fresh GitHub-hosted Linux runner |
| `runs-on: [self-hosted, label]` | Sends the job to your own registered runner |
| `uses: actions/checkout@v4` | Copies the repo onto the runner (`fetch-depth: 0` for full history) |
| `actions/setup-node@v4` | Installs Node and can cache npm with `cache: npm` |
| `run:` | Runs shell commands on the runner |
| `needs: [job]` | Orders jobs and skips on upstream failure |
| `if:` | Runs a job or step only when the expression is true |
| `strategy.matrix` | Runs a job across combinations of versions or OSes |
| `concurrency` | Groups runs and can cancel superseded ones |
| `permissions:` | Limits what the `GITHUB_TOKEN` can do |
| `${{ secrets.NAME }}` | Reads an encrypted secret (masked in logs) |
| `${{ vars.NAME }}` | Reads a non-sensitive configuration variable |
| `environment:` | Applies environment secrets and protection rules such as reviewers |
| `upload-artifact@v4` / `download-artifact@v4` | Saves and shares files between jobs or after the run |
| `docker/build-push-action@v6` | Builds and pushes an image with layer caching |
| `trivy image --exit-code 1 --severity CRITICAL,HIGH` | Fails when serious CVEs are found in an image |
| `trivy fs .` | Scans dependencies in source (SCA) |
| `gitleaks detect --exit-code 1` | Finds committed secrets and fails the build |
| `npm audit --audit-level=high` | Fails on high or critical dependency advisories |
| `waitForQualityGate abortPipeline: true` | Jenkins step that fails on a red SonarQube gate |
| `Jenkinsfile` | Pipeline as code in the repo (stages, steps, agent) |
| `withCredentials` | Injects Jenkins secrets into a block without printing them |
| `gh run list / gh run view --log-failed` | Inspects workflow runs and failure logs in the terminal |
| `gh secret set NAME` | Sets a repo secret from the CLI |
| GitOps | Cluster pulls desired state from Git (Argo CD, Flux) |
| `kubectl get deploy -o wide` | Confirms the running image tag after a deploy |
| `OIDC (id-token: write)` | Short-lived cloud credentials with no stored keys |
| Quality gate | A pass/fail threshold (ratings, coverage) that blocks merge or deploy |

## Go deeper
- DevSecOps Mega Project Day 3: 3-Tier Project Jenkins CI Pipeline (video) — Jenkins stages with Gitleaks, SonarQube, quality gate and Trivy.
- Vulnerable Docker Image Passed CI/CD Pipeline (video) — why exit codes decide whether a scanner is a gate.
- SonarQube Found the Security Issue... But CI/CD Still Deployed (video) — enforcing quality gates and self-hosted runners.
- DevSecOps: CI/CD and Build Security, TryHackMe walkthroughs (videos) — build server hardening, access gates, runner segregation (defensive takeaways only).
- GitHub Actions Self Hosted Runners (video) — hosted vs self-hosted decisions and setup.
- Java Spring Boot AWS Deployment & CI/CD Tutorial (video) — manual deploy turned into an Actions pipeline.
- Ultimate CI/CD Pipeline: Jenkins End to End Project and Day 21 CI/CD Interview Questions (videos) — GitOps architecture and interview answers.
- Day 7 End-to-End DevSecOps Project and DevSecOps Zero to Hero series (videos) — full pipeline with gating, GHCR, Checkov and Argo CD.
- Securing DevOps: Security in the Cloud (book) — security controls across the delivery pipeline.
- GitHub Actions docs — https://docs.github.com/en/actions
- Jenkins docs — https://www.jenkins.io/doc/
- Docker docs (build and CI) — https://docs.docker.com/build/ci/
- Argo CD docs — https://argo-cd.readthedocs.io/
- Trivy docs — https://trivy.dev/docs/
