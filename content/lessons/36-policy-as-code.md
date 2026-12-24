---
id: policy-as-code
title: IaC Security & Policy as Code
group: DevSecOps Track
order: 36
level: intermediate → advanced
time: 9h
summary: Write your security rules as code and let machines enforce them on Terraform, on the plan, at the Kubernetes door and across a live cloud account.
clear: true
---
## Overview
Policy as code means your security and compliance rules live in files, in Git, next to the infrastructure they protect. Instead of a checklist that says "no SSH from the whole internet" and a tired reviewer who might notice, a tool reads the rule, reads your Terraform or Kubernetes YAML, and answers pass or fail in seconds. The rule is versioned, reviewed, tested and reused, exactly like application code.

This lesson covers four enforcement points, from earliest to latest. First, static scanners (Checkov and Trivy config) read Terraform before anything exists. Second, a policy engine (Open Policy Agent with Rego, run through Conftest) judges the Terraform plan, which holds the real resolved values. Third, an admission controller (Kyverno) blocks insecure Pods at the Kubernetes API, so a bad manifest never runs. Fourth, auditors (Cloud Custodian and drift detection) look at what actually exists in the cloud and tell you when reality moved away from the code. Around all four sits a discipline for policy exceptions: every exception has an owner, a reason and an expiry date.

In the pipeline this sits at Deploy and Run: the PR gate before merge, the admission gate at deploy time, and scheduled audits afterwards. After this lesson you will be able to: scan Terraform with Checkov and `trivy config`; write and unit-test a Rego rule that fails a plan; write a Kyverno policy, prove it blocks a privileged Pod in a local kind cluster, and roll it out in audit mode first; write a Cloud Custodian policy that audits S3 buckets; detect drift on a schedule; and manage exceptions that expire on their own. Everything is defensive, free, and runs on Ubuntu with 16 GB RAM. Nothing here needs a paid cloud account except the optional S3 audit.

**You will be able to:**
- Say why valid does not mean safe.
- Scan IaC and plans with Checkov, Trivy and Conftest, and write Rego rules.
- Enforce policy at admission with Kyverno, audit first then enforce.
- Handle exceptions with expiry and detect drift.

**Before you start:** You know Terraform ([Terraform](#terraform)), Kubernetes security ([Kubernetes Security](#k8s-security)) and DevSecOps scanning ([DevSecOps](#devsecops)).

## Why it matters
**Before:** a Terraform file with an SSH rule open to `0.0.0.0/0` passes `terraform validate`, passes `terraform plan`, passes code review ("it works"), and goes live. Scanners on the internet find open SSH within minutes. Rules exist only in a wiki. Each team interprets them differently, exceptions live in chat messages, and nobody remembers who allowed the open port or whether it was meant to be temporary.

**After:** the same pull request is rejected in about a minute with the rule id and the file line. The Kubernetes cluster refuses a privileged container even if someone applies it by hand. A nightly job reports any bucket that lost its public-access block. The one team that genuinely needs an open port has an exception file with an owner, a ticket and an expiry date, and the pipeline starts failing again the day it expires.

**Real-world example:** an incident-style walkthrough used a tiny Azure Terraform config: six resources, `plan` showed "6 to add", and one network rule allowed TCP 22 from `*`. Nothing in Terraform complained and a human reviewer missed it. A scanner flagged two critical findings straight away, and narrowing the source address cleared them. The lesson: Terraform checks syntax, policy checks posture. The same series showed a Kubernetes cluster where every pod was Running while a CI account held cluster-admin and a password sat in a manifest. The API server accepted all of it, because accepting objects is not the same as judging them.

## Diagram
```mermaid
flowchart LR
    DEV[Developer commit] --> PR[Pull request]
    PR --> SCAN[Checkov and Trivy config]
    PR --> PLAN[terraform plan JSON]
    PLAN --> REGO[Conftest and Rego]
    SCAN --> GATE{All pass}
    REGO --> GATE
    GATE -->|no| BLOCK[PR blocked]
    GATE -->|yes| APPLY[Merge and apply]
    APPLY --> CLOUD[Cloud account]
    APPLY --> K8S[Kubernetes admission]
    K8S --> KYV[Kyverno policy]
    CLOUD --> CUST[Custodian audit and drift job]
    CUST -->|finding| PR
```

## Core concepts
### Valid is not safe
Terraform answers "can I build this?" and never "should I?". `terraform validate` checks syntax, and `terraform plan` checks the dependency graph and shows the diff. A security group open to the world is perfectly valid. Think of a spell checker: it will happily accept a well-spelled sentence that says the wrong thing. A policy tool is the editor who reads for meaning.

Tiny example: `cidr_blocks = ["0.0.0.0/0"]` on port 22 produces a clean plan. Only a scanner or a policy rule turns it red. Note the order of the normal workflow too: write, `init`, `plan`, `apply`; the scan belongs between plan and apply (and earlier, on the source).

<!-- simple: Terraform can build something unsafe and still be valid. Syntax is not safety. -->
<!-- deep: <code>terraform validate</code> checks syntax; policy checks whether you should build it. -->

### Layers of policy enforcement
Policy runs at several moments, and each moment catches something different. Early checks are fast and cheap but see only text. Late checks see reality but fire after the damage may exist.

| Layer | Tool example | Sees | Catches |
|---|---|---|---|
| Editor / pre-commit | Checkov, Trivy | Source files | Obvious bad settings |
| Pull request | Checkov, Trivy, Conftest | Source and plan | Resolved values, org rules |
| Admission | Kyverno, Gatekeeper | Live API requests | Anything applied, even by hand |
| Runtime audit | Cloud Custodian, AWS Config | Real cloud state | Click-ops, drift, old resources |

Use all of them, because each one is the safety net for the one before it.

<!-- simple: Policy checks happen at several moments, each catching different things. -->
<!-- deep: Editor, commit, CI, plan, admission and runtime layers. -->

### Static IaC scanning with Checkov and Trivy
Checkov reads Terraform, CloudFormation, Kubernetes manifests, Dockerfiles and more, and compares them against hundreds of built-in checks with ids such as `CKV_AWS_24` (SSH open to the world). It needs no cloud credentials, because it never talks to a provider. It exits with code 1 when checks fail, which is how a pipeline stops.

Tiny example: `checkov -d terraform/ --quiet --compact` prints only failures, with the resource name and the line range. You can narrow it with `--check` (run only these ids) or `--skip-check` (run everything except these).

**Trivy config.** The same Trivy you use for container images also scans configuration: `trivy config .` covers Terraform, Kubernetes YAML, Dockerfiles and CloudFormation. Its rules carry ids like `AVD-AWS-0107`. Correction worth knowing: the older standalone tool tfsec has been merged into Trivy, so new work should use `trivy config`.

Why run two scanners? Their rule sets overlap but are not identical, so each finds things the other misses. For a small team, pick one as the required gate and the other as an extra report.

<!-- simple: Checkov and Trivy read your IaC and flag risky settings. -->
<!-- deep: Static scanning of Terraform, Kubernetes, Dockerfiles and more against rule sets. -->

### Scanning the plan, not just the source
Source files contain variables, modules and expressions. The plan contains the final resolved values: the real CIDR list, the real bucket name, the real count after `for_each`. `terraform show -json tfplan` writes the plan as JSON, and both Checkov (`--framework terraform_plan`) and Conftest can judge it.

Analogy: reading a recipe versus inspecting the dish. If a module builds its ingress rules from a variable, only the plan shows what the rule finally says. Never commit the plan file or its JSON, because plans can contain secret values.

<!-- simple: Scan the plan too, because it shows the real values. -->
<!-- deep: Source holds variables; the plan JSON holds resolved values. -->

### Rego and Conftest
Open Policy Agent (OPA) is a general policy engine, and Rego is its language. A Rego rule says "this is a violation if all of these statements are true". Conftest is a small command-line wrapper that runs Rego over any structured file: Terraform plan JSON, Kubernetes YAML, Dockerfiles, CI configs. By default it looks for rules named `deny` (fail), `warn` (message only) and `violation`, in the package `main`.

Tiny example: `deny contains msg if { ... }` builds a set of messages. If the set is empty, the file passes. Since OPA 1.0, the newer syntax with `if` and `contains` is the standard, and `import rego.v1` makes it work on older versions too.

<!-- simple: Rego is a language for writing rules that say yes or no. Conftest runs them on files. -->
<!-- deep: OPA policies with <code>deny</code> rules evaluated against JSON or YAML. -->

### Testing your policies
A policy is code, and untested code is a guess. Rego has built-in unit tests: any rule named `test_something` in a `*_test.rego` file runs with `opa test` or `conftest verify`. Write at least one test that must fail (a bad input is denied) and one that must pass (a good input is clean). Kyverno has the same idea with `kyverno test`.

Why it matters: a policy that never fails is as dangerous as no policy, and a policy that always fails gets switched off by an annoyed team.

<!-- simple: Test your policies, because untested rules are guesses. -->
<!-- deep: Rego unit tests with test_ rule names and sample inputs. -->

### Admission control and Kyverno
Kubernetes accepts a Pod with `privileged: true` or an image tagged `latest` without complaint, because the API server checks that an object is well formed, not that it is wise. An admission controller sits in front of the API server: every create or update is sent to it, and it can allow, change or reject the request. Kyverno is a Kubernetes-native one: policies are Kubernetes YAML (`ClusterPolicy`), with no new language to learn.

Analogy: the security desk at a building entrance. It does not care how you got to the door; it checks you at the door. That is why admission control also stops manual `kubectl apply` that skipped the pipeline. Alternatives you will meet: OPA Gatekeeper (Rego), the built-in ValidatingAdmissionPolicy (CEL expressions, stable since Kubernetes 1.30), and Pod Security Admission (namespace labels for the baseline and restricted standards). Newer Kyverno releases also add CEL-based policy kinds; `ClusterPolicy` remains widely used, so check the Kyverno docs for the current recommended kind.

<!-- simple: Kyverno is a bouncer for Kubernetes. It checks or changes requests before they are stored. -->
<!-- deep: Validate, mutate and generate policies as Kubernetes YAML. -->

### Audit first, then enforce
A new policy switched straight to blocking can break production deploys on day one. Kyverno has two modes: `Audit` lets everything through but records violations in policy reports, and `Enforce` rejects. Roll out in this order: write the policy in Audit, read the reports, fix or except the legitimate cases, then flip to Enforce. Conftest has the same idea with `warn` rules before `deny` rules, and scanners have `--soft-fail`.

Rule of thumb: audit mode is a measurement, not a control. Put a date in the calendar to switch it, or it quietly stays in audit forever.

<!-- simple: Start by watching, then block, so you do not break deployments on day one. -->
<!-- deep: Audit mode first, review violations, then enforce. -->

### Auditing a live cloud with Cloud Custodian
Scanners judge code, but real accounts also contain things made by hand, by old scripts, or by other teams. Cloud Custodian is an open-source rules engine that queries a live account and filters resources. A policy names a `resource` (such as `aws.s3`), `filters` to select the bad ones, and optional `actions`. Start with filters only: a read-only audit that writes the list of offenders to a file.

Remediation actions (tag, notify, close a public bucket) come later and only with a human approval path, because a wrong auto-fix on production data is its own incident. Custodian can run pull-style from a laptop or CI, on a schedule, or event-driven from CloudTrail.

<!-- simple: Scanners judge code, but real accounts also hold hand-made things. -->
<!-- deep: Cloud Custodian audits live cloud resources against policy. -->

### Drift detection
Drift is the gap between what your code says and what exists. Someone opens a port in the console during an outage, and Git still says it is closed. Terraform can find drift: `terraform plan -refresh-only -detailed-exitcode` refreshes the state from the real cloud and exits with code 2 if something changed outside Terraform (0 means none, 1 means error).

Run it on a nightly schedule with a read-only role, and open a ticket when the exit code is 2. For Kubernetes, GitOps tools such as Argo CD show the same thing as `OutOfSync`. Note: the standalone driftctl tool is archived, so do not build new work on it.

<!-- simple: Drift is the gap between what code says and what exists. -->
<!-- deep: Detect with plans and scheduled checks; fix by reapplying or updating code. -->

### Policy exceptions with expiry
Real systems need exceptions: a legacy server that must keep SSH for six weeks, a public bucket that serves a website. An exception without an expiry becomes permanent, and a permanent exception is a hole nobody remembers. Every exception should record the rule id, the exact resource, the reason, the owner, the approver, a ticket and an end date, and the pipeline must fail again after that date.

Several tools support this directly: Trivy accepts `exp:` dates in ignore entries, Rego can compare a date to `time.now_ns()`, and Kyverno resources can carry a time-to-live label that auto-deletes them. Checkov skip comments have no date field, so you add a small checker. Exceptions should be narrow (one resource, not a whole rule), reviewed through a pull request, and counted on a dashboard.

<!-- simple: Real systems need exceptions, but they must end. -->
<!-- deep: Documented exceptions with owner, reason and expiry date. -->

### AI-assisted policy work and guardrails for agents
AI is useful here in three defensive ways. It drafts first versions of Rego or Kyverno policies, it explains an unfamiliar scanner finding in plain words, and it groups hundreds of findings by cause and proposes fix pull requests. The rule that keeps this safe: AI output is a draft. A drafted policy still needs tests and a human review, and a drafted fix still passes the same gates as human code.

The other direction matters too: AI coding agents now write Terraform, and they often produce permissive defaults. Treat the policy gate as the guardrail around the agent. The agent may propose a change and run `plan`, but the plan JSON must pass Conftest, and applying stays behind human approval with a narrow, short-lived role. Also treat scanner output, resource descriptions and comments as untrusted data when you feed them to a model, because text inside a repository can contain instructions aimed at the model.

<!-- simple: AI can draft policies, but they must be tested and reviewed. -->
<!-- deep: Use AI for first drafts and guardrails for agents; verify with tests. -->

### Cloud posture: find your own open doors first
Most cloud incidents do not need clever hacking. A storage bucket is public, a firewall rule is open to the world, or a role may do everything. Scanning Terraform catches these **before** deployment. But people also click in the console, and settings drift. So the live account needs checking too, every day.

That is **cloud security posture management (CSPM)**: read the settings of the live account, compare them with a list of rules such as the **CIS Benchmarks**, and report what does not match.

- **Built in:** AWS Security Hub and AWS Config, Microsoft Defender for Cloud, Google Security Command Center.
- **Open source:** Prowler and ScoutSuite. Run them with a **read-only** role. They need to look, never to change.
- **Threats, not settings:** Amazon GuardDuty is different. It watches activity logs for behaviour that looks like an attack, such as a key suddenly used from another country.

A finding tells you about today. A **guardrail** stops it tomorrow. In AWS, a **service control policy (SCP)** is a limit set on the whole organization. Even an administrator inside an account cannot go past it. Good first ones: nobody may switch off CloudTrail, and nobody may create anything outside your approved regions. An SCP gives nobody permission; it only sets the outer limit.

<!-- simple: Posture tools walk round your own house every evening and try every door and window. A guardrail is a door that cannot be left open. -->
<!-- deep: The final permission is the overlap: an action needs an allow in IAM and must not be blocked by an SCP, a permissions boundary or a resource policy. SCPs do not limit the management account, so keep workloads out of it. Test an SCP on a small organizational unit first, because a wrong deny can stop every team at once. -->

## Commands and examples
### Install the toolbox on Ubuntu
Install the scanners and engines once; every later example uses them. All are free.
```bash
sudo apt update && sudo apt install -y curl jq git pipx unzip   # base tools
pipx ensurepath                                                 # put pipx apps on PATH (reopen the shell)
pipx install checkov                                            # IaC scanner
pipx install c7n                                                # Cloud Custodian (provides the custodian command)
# Trivy: follow the apt repository steps on the Trivy docs page, then:
trivy --version
# Terraform: install from the HashiCorp apt repository (see developer.hashicorp.com/terraform)
terraform version
# Conftest and the Kyverno CLI are single binaries: download the Linux release from each project's GitHub releases page
conftest --version
kyverno version
# Local Kubernetes for the admission lab (Docker must be running): kind from its releases page, kubectl from kubernetes.io
kind version && kubectl version --client
```

**Predict first.** Why install Checkov with <code>pipx</code> and not <code>pip</code>?

<details><summary>Check your prediction</summary><code>pipx</code> gives each tool its own environment, so its libraries cannot break another tool or the system Python. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>apt</code> installs the base tools.
2. <code>ensurepath</code> takes effect in a new shell.
3. Each <code>version</code> command is the check: an error means that tool is missing.
4. <code>kind</code> needs Docker to be running.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt ___ && sudo apt install -y curl jq git pipx unzip   # base tools
```
<details><summary>Check the blanks</summary><code>update</code></details>

### A deliberately risky Terraform file
Work in a scratch folder. This file is valid and plans cleanly, but it breaks two good rules. It never deploys: we only scan and plan with fake credentials.
```hcl
# ~/policy-lab/main.tf  (RISKY on purpose)
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = ">= 5.0" }
  }
}

# Lab-only provider settings so plan works offline with fake keys. Never do this in real code.
provider "aws" {
  region                      = "eu-west-1"
  access_key                  = "mock"
  secret_key                  = "mock"
  skip_credentials_validation = true
  skip_requesting_account_id  = true
  skip_metadata_api_check     = true
}

resource "aws_security_group" "web" {
  name        = "web-sg"
  description = "web server"
  ingress {
    description = "ssh from anywhere"   # the problem: whole internet
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_s3_bucket" "uploads" {
  bucket = "todo-uploads-demo-12345"    # bucket names are global; change the digits
}

resource "aws_s3_bucket_public_access_block" "uploads" {
  bucket                  = aws_s3_bucket.uploads.id
  block_public_acls       = false       # the problem: protections switched off
  block_public_policy     = false
  ignore_public_acls      = false
  restrict_public_buckets = false
}
```

**Predict first.** <code>terraform validate</code> passes on this file. Is it safe to apply?

<details><summary>Check your prediction</summary>No. It is correct Terraform that opens SSH to the internet and switches off all four bucket protections. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The provider uses fake keys and skips checks, so you can plan with no account.
2. <code>0.0.0.0/0</code> on port 22 means any address may try to log in.
3. The four <code>false</code> settings allow the bucket to be made public.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
skip_credentials_validation = ___
```
<details><summary>Check the blanks</summary><code>true</code></details>

### Scan Terraform with Checkov
Run it on a folder. A non-zero exit code is the signal a pipeline uses to stop.
```bash
cd ~/policy-lab
checkov -d . --framework terraform --quiet --compact   # show only failures, short form
echo "exit code: $?"                                   # 1 when any check failed

checkov -d . --check CKV_AWS_24,CKV2_AWS_6 --compact   # only: SSH open to world, S3 public access block
checkov -d . --skip-check CKV_AWS_144                  # run all except one (cross-region replication)
checkov -d . -o sarif --output-file-path results/      # SARIF for GitHub code scanning
checkov -d . --soft-fail                               # report but always exit 0 (use for a trial period only)
```

**Predict first.** The first scan exits with 1. What does the last one, with <code>--soft-fail</code>, exit with?

<details><summary>Check your prediction</summary>0, with the same findings. It is useful while a team clears old problems, and dangerous if it stays forever. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--quiet --compact</code> shows only failures, in short form.
2. <code>--check</code> runs just the named checks and <code>--skip-check</code> runs all but one.
3. <code>-o sarif</code> writes a file GitHub can show on the pull request.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
checkov -d . --framework ___ --quiet --compact   # show only failures, short form
```
<details><summary>Check the blanks</summary><code>terraform</code></details>

### Scan Terraform with Trivy config
Trivy reads the same folder with its own rules. Use `--exit-code 1` so findings fail the job.
```bash
cd ~/policy-lab
trivy config --severity HIGH,CRITICAL .                # table of findings with AVD ids
trivy config --severity HIGH,CRITICAL --exit-code 1 .  # same, but exit 1 on any finding
trivy config --format json --output trivy.json .       # machine readable, for dashboards or AI triage
trivy config --format sarif --output trivy.sarif .     # SARIF for GitHub code scanning
```

**Predict first.** Two of these commands print the same table. What is the difference?

<details><summary>Check your prediction</summary>The second has <code>--exit-code 1</code>, so it fails when something is found. The first always passes. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--severity HIGH,CRITICAL</code> hides the smaller findings.
2. JSON suits scripts and SARIF suits code scanning, and both are written to a file.
3. Running Trivy and Checkov together finds more, with some overlap.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
trivy ___ --severity HIGH,CRITICAL .                # table of findings with AVD ids
```
<details><summary>Check the blanks</summary><code>config</code></details>

### The fixed Terraform
Fix the root cause, not the symptom: narrow the source and turn every public-access block on. `203.0.113.10/32` is a documentation address standing in for your office or bastion.
```hcl
resource "aws_security_group" "web" {
  name        = "web-sg"
  description = "web server"
  ingress {
    description = "ssh from the admin host only"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["203.0.113.10/32"]   # one address, not the internet
  }
  # No egress block: Terraform removes the default allow-all egress rule.
}

resource "aws_s3_bucket" "uploads" {
  bucket = "todo-uploads-demo-12345"
  tags   = { owner = "jude" }           # used by the Rego rule later
}

resource "aws_s3_bucket_public_access_block" "uploads" {
  bucket                  = aws_s3_bucket.uploads.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
```

**Predict first.** How many addresses can reach port 22 now?

<details><summary>Check your prediction</summary>One. A <code>/32</code> is a single address, 203.0.113.10. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>cidr&#95;blocks</code> changed from the whole internet to the admin host.
2. With no egress block, Terraform removes the default rule that allows all outgoing traffic, so add one if the server needs to download anything.
3. All four bucket protections are now <code>true</code>.
4. The <code>owner</code> tag is there for the policy in a later example.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
cidr_blocks = ["203.0.113.10/32"]   # one ___, not the internet
```
<details><summary>Check the blanks</summary><code>address</code></details>

### Produce a plan JSON without a cloud account
Policies on the plan see resolved values. Fake credentials are enough because nothing is applied.
```bash
cd ~/policy-lab
terraform init -input=false                       # downloads the AWS provider plugin
terraform plan -input=false -out=tfplan           # writes the binary plan (never commit it)
terraform show -json tfplan > plan.json           # JSON form that Checkov and Conftest read
jq '.resource_changes[] | {address, type, actions: .change.actions}' plan.json   # peek at what is planned
checkov -f plan.json --framework terraform_plan --quiet --compact               # scan the plan itself
echo "tfplan" >> .gitignore; echo "plan.json" >> .gitignore                     # plans can hold secrets
```

**Predict first.** Why scan the plan as well as the <code>.tf</code> files?

<details><summary>Check your prediction</summary>The plan has the final values, after variables and modules are worked out. A file scan may only see <code>var.cidr</code>. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>init</code> downloads the provider and <code>plan -out</code> saves the plan in binary form.
2. <code>show -json</code> turns it into text that tools can read.
3. <code>jq</code> lists each resource and what will happen to it.
4. Both files go in <code>.gitignore</code>, because plans can hold secrets.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
terraform ___ -input=false                       # downloads the AWS provider plugin
```
<details><summary>Check the blanks</summary><code>init</code></details>

### A Rego policy for Conftest
Rules return messages; no messages means pass. This one denies SSH open to the world and S3 buckets without an owner tag, and it supports a dated exception.
```rego
# policy/terraform.rego
package main

import rego.v1

# Exception register: resource address -> last day the exception is valid.
# Each entry needs a ticket and an owner in the PR that adds it.
exceptions := {"aws_security_group.bastion_test": "2027-03-01"}

excepted(addr) if {
    expiry := exceptions[addr]
    time.now_ns() < time.parse_ns("2006-01-02", expiry)   # still before the expiry date
}

# 1. SSH must not be open to the internet.
deny contains msg if {
    some rc in input.resource_changes
    rc.type == "aws_security_group"
    some rule in rc.change.after.ingress
    "0.0.0.0/0" in rule.cidr_blocks
    rule.from_port <= 22
    rule.to_port >= 22
    not excepted(rc.address)
    msg := sprintf("%s opens SSH to the world", [rc.address])
}

# 2. Every bucket needs an owner tag.
deny contains msg if {
    some rc in input.resource_changes
    rc.type == "aws_s3_bucket"
    not rc.change.after.tags.owner
    msg := sprintf("%s has no owner tag", [rc.address])
}

# 3. Public access block settings must all be true.
deny contains msg if {
    some rc in input.resource_changes
    rc.type == "aws_s3_bucket_public_access_block"
    some key in ["block_public_acls", "block_public_policy", "ignore_public_acls", "restrict_public_buckets"]
    rc.change.after[key] == false
    msg := sprintf("%s has %s set to false", [rc.address, key])
}

# 4. An expired exception is itself a failure.
deny contains msg if {
    some addr, expiry in exceptions
    time.now_ns() >= time.parse_ns("2006-01-02", expiry)
    msg := sprintf("exception for %s expired on %s: fix it or renew it with approval", [addr, expiry])
}
```

**Predict first.** The bastion exception says <code>2027-03-01</code>. What happens on 2 March 2027?

<details><summary>Check your prediction</summary>Two failures: the open SSH rule is denied again, and rule 4 reports that the exception has expired. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>exceptions</code> maps a resource to its last date, so an exception cannot last forever.
2. The first rule fires only when every line in it is true: right type, open address, and a range that covers port 22.
3. <code>not rc.change.after.tags.owner</code> is true when the tag is missing.
4. <code>msg</code> is the text the developer reads, so it names the resource.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
package ___
```
<details><summary>Check the blanks</summary><code>main</code></details>

### Run Conftest and unit-test the policy
`conftest test` judges a file; `conftest verify` runs the policy's own tests. Use the tests so a rule change cannot silently break the gate.
```bash
cd ~/policy-lab
conftest test --policy policy plan.json                # exit 1 if any deny fires
conftest test --policy policy plan.json --output json  # structured output for a PR comment bot
conftest verify --policy policy                        # runs test_* rules from *_test.rego files
```
```rego
# policy/terraform_test.rego
package main

import rego.v1

bad_sg := {"resource_changes": [{
    "address": "aws_security_group.x", "type": "aws_security_group",
    "change": {"after": {"ingress": [{"from_port": 22, "to_port": 22, "cidr_blocks": ["0.0.0.0/0"]}]}}
}]}

good_sg := {"resource_changes": [{
    "address": "aws_security_group.x", "type": "aws_security_group",
    "change": {"after": {"ingress": [{"from_port": 22, "to_port": 22, "cidr_blocks": ["203.0.113.10/32"]}]}}
}]}

# Filter on message text so the test does not depend on today's date.
ssh_msgs(msgs) := {m | some m in msgs; contains(m, "opens SSH")}

test_open_ssh_is_denied if {
    msgs := deny with input as bad_sg
    count(ssh_msgs(msgs)) == 1
}

test_narrow_ssh_is_allowed if {
    msgs := deny with input as good_sg
    count(ssh_msgs(msgs)) == 0
}
```

**Predict first.** The policy has a typo and never denies anything. Which command would tell you?

<details><summary>Check your prediction</summary><code>conftest verify</code>. The test that expects one denial for the bad group would fail. <code>conftest test</code> would simply pass. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>conftest test</code> runs the policy against your plan.
2. <code>bad&#95;sg</code> and <code>good&#95;sg</code> are small made-up plans.
3. <code>with input as</code> feeds one to the policy, and <code>count</code> checks how many messages come back.
4. Testing both cases proves the rule fires when it should and stays quiet when it should.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
conf___ test --policy policy plan.json                # exit 1 if any deny fires
```
<details><summary>Check the blanks</summary><code>test</code></details>

### Create a kind cluster and install Kyverno
kind runs Kubernetes inside Docker, so it costs nothing and runs fine on 16 GB. Kyverno installs with Helm; use the Kyverno docs for the current chart options.
```bash
kind create cluster --name policy-lab                  # one-node cluster in Docker
kubectl cluster-info --context kind-policy-lab         # confirm it answers

# Helm: install from helm.sh docs if you do not have it, then:
helm repo add kyverno https://kyverno.github.io/kyverno/
helm repo update
helm install kyverno kyverno/kyverno -n kyverno --create-namespace   # standalone mode is fine for a lab
kubectl -n kyverno get pods                            # wait until all pods are Running
```

**Predict first.** The Helm install finishes. Can you apply a policy straight away?

<details><summary>Check your prediction</summary>Wait until the Kyverno pods are Running. Before that, the policy types or the webhook may not be ready. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>kind create cluster</code> runs Kubernetes inside a Docker container.
2. <code>--context</code> makes sure you are talking to the lab cluster and not another one.
3. <code>helm repo add</code> and <code>update</code> fetch the chart list, and <code>--create-namespace</code> makes a home for Kyverno.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kind ___ cluster --name policy-lab                  # one-node cluster in Docker
```
<details><summary>Check the blanks</summary><code>create</code></details>

### A Kyverno policy that blocks insecure Pods
Three rules: no privileged containers, no `latest` or missing tag, and containers must run as non-root. Per-rule `failureAction` is the current form in Kyverno 1.13 and later; older releases used `spec.validationFailureAction`.
```yaml
# pod-baseline.yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: pod-baseline
spec:
  background: true                    # also report on resources that already exist
  rules:
    - name: no-privileged
      match: { any: [{ resources: { kinds: ["Pod"] } }] }
      validate:
        failureAction: Audit          # start in Audit; flip to Enforce after reading reports
        message: "Privileged containers are not allowed."
        pattern:
          spec:
            containers:
              - =(securityContext):   # =() means: if present, it must match
                  =(privileged): "false"
    - name: pinned-image-tag
      match: { any: [{ resources: { kinds: ["Pod"] } }] }
      validate:
        failureAction: Audit
        message: "Images need an explicit tag, and latest is not allowed."
        pattern:
          spec:
            containers:
              - image: "*:* & !*:latest"   # has a tag AND is not latest
    - name: run-as-non-root
      match: { any: [{ resources: { kinds: ["Pod"] } }] }
      validate:
        failureAction: Audit
        message: "Set securityContext.runAsNonRoot to true."
        pattern:
          spec:
            containers:
              - securityContext:
                  runAsNonRoot: true
```

**Predict first.** A pod has no <code>securityContext</code> at all. Which of the three rules does it break?

<details><summary>Check your prediction</summary>Only <code>run-as-non-root</code>. In the first rule <code>=()</code> means "check this only if it is present"; the third requires the setting. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>background: true</code> also checks what is already running.
2. <code>&#42;:&#42; &amp; !&#42;:latest</code> needs a tag, and the tag must not be <code>latest</code>.
3. Every rule starts in <code>Audit</code>, so nothing breaks on the first day.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
background: true                    # ___ report on resources that already exist
```
<details><summary>Check the blanks</summary><code>also</code></details>

### Prove the policy works: audit, then enforce
Apply a bad Pod while in Audit (it is admitted but reported), then switch to Enforce (it is rejected).
```bash
kubectl apply -f pod-baseline.yaml
cat > bad-pod.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata: { name: bad }
spec:
  containers:
    - name: app
      image: nginx:latest
      securityContext: { privileged: true }
EOF
kubectl apply -f bad-pod.yaml                          # admitted in Audit mode
kubectl get policyreport -A                            # violations are recorded here
kubectl get policyreport -A -o json | jq '.items[].summary'   # counts of pass and fail

kubectl delete pod bad
# Flip every rule to Enforce (edit the file and re-apply, or patch it)
sed -i 's/failureAction: Audit/failureAction: Enforce/' pod-baseline.yaml
kubectl apply -f pod-baseline.yaml
kubectl apply -f bad-pod.yaml                          # now rejected; the error names the policy and rule

cat > good-pod.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata: { name: good }
spec:
  containers:
    - name: app
      image: nginxinc/nginx-unprivileged:1.27   # runs as a non-root user, listens on 8080
      securityContext: { runAsNonRoot: true, allowPrivilegeEscalation: false }
EOF
kubectl apply -f good-pod.yaml                         # accepted
```

**Predict first.** The same <code>bad-pod.yaml</code> is applied twice. What happens each time?

<details><summary>Check your prediction</summary>The first time it runs and is recorded in a report. After the switch to <code>Enforce</code>, it is rejected and the error names the rules. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The pod breaks all three rules: <code>latest</code>, privileged, and no non-root setting.
2. <code>policyreport</code> holds the results, and reports can take a few seconds to appear.
3. <code>sed</code> changes every rule to <code>Enforce</code>.
4. The good pod uses an image built to run without root, so it passes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ -f pod-baseline.yaml
```
<details><summary>Check the blanks</summary><code>apply</code></details>

### Test Kyverno policies in CI without a cluster
The Kyverno CLI evaluates policies against files, so the pipeline can prove a policy blocks the bad Pod before it ever reaches a cluster. Check the Kyverno docs for the current test file schema, since it has changed between releases.
```bash
kyverno apply pod-baseline.yaml --resource bad-pod.yaml --resource good-pod.yaml   # pass and fail counts per resource
```
```yaml
# kyverno-test.yaml (run with: kyverno test .)
apiVersion: cli.kyverno.io/v1alpha1
kind: Test
metadata: { name: pod-baseline }
policies: [pod-baseline.yaml]
resources: [bad-pod.yaml, good-pod.yaml]
results:
  - policy: pod-baseline
    rule: no-privileged
    kind: Pod
    resources: [bad]
    result: fail
  - policy: pod-baseline
    rule: no-privileged
    kind: Pod
    resources: [good]
    result: pass
```

**Predict first.** In the test file, the result for the pod <code>bad</code> is <code>fail</code>. If the policy rejects it, does the test pass?

<details><summary>Check your prediction</summary>Yes. <code>fail</code> is the expected result, so a rejection is a pass for the test. If someone weakens the policy, the test breaks. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>kyverno apply</code> checks files against the policy with no cluster.
2. The test file names the policies, the resources and the result you expect for each.
3. Having one bad and one good pod proves the rule works both ways.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kyverno ___ pod-baseline.yaml --resource bad-pod.yaml --resource good-pod.yaml   # pass and fail counts per resource
```
<details><summary>Check the blanks</summary><code>apply</code></details>

### Audit S3 buckets with Cloud Custodian
Filters only, so this is a read-only audit. Validation works offline; running needs read-only AWS credentials (the AWS-managed `SecurityAudit` policy is enough). S3 list and read calls cost essentially nothing, but use a sandbox or a read-only role.
```yaml
# s3-audit.yml
policies:
  - name: s3-missing-public-block
    resource: aws.s3
    description: Buckets that do not have all four public access blocks on.
    filters:
      - type: check-public-block          # with no keys it returns buckets missing any block
  - name: s3-no-default-encryption
    resource: aws.s3
    filters:
      - type: bucket-encryption
        state: false                      # buckets without default encryption
  - name: s3-no-owner-tag
    resource: aws.s3
    filters:
      - "tag:owner": absent
```
```bash
custodian validate s3-audit.yml                          # schema check, works offline
custodian schema aws.s3                                  # list available filters and actions
export AWS_PROFILE=audit-readonly                        # a profile that only has SecurityAudit
custodian run --dryrun -s out s3-audit.yml               # writes results under ./out/<policy-name>/
jq length out/s3-missing-public-block/resources.json     # how many offenders
jq -r '.[].Name' out/s3-missing-public-block/resources.json   # their names
```

**Predict first.** Does running this audit change any bucket?

<details><summary>Check your prediction</summary>No. The policies have filters and no actions, <code>--dryrun</code> adds safety, and the profile is read-only. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first policy finds buckets missing any of the four public access blocks.
2. <code>state: false</code> finds buckets without default encryption, and <code>&quot;tag:owner&quot;: absent</code> finds untagged ones.
3. <code>custodian validate</code> checks the file offline first.
4. Results are saved per policy, and <code>jq length</code> counts the offenders.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
description: Buckets ___ do not have all four public access blocks on.
```
<details><summary>Check the blanks</summary><code>that</code></details>

### Detect drift on a schedule
`-refresh-only` compares real cloud state with the saved state. Exit code 2 means drift. Use a read-only role through OIDC, not a stored access key.
```yaml
# .github/workflows/drift.yml
name: drift-check
on:
  schedule: [{ cron: "17 5 * * *" }]     # every day at 05:17 UTC
  workflow_dispatch: {}
permissions:
  id-token: write                        # for OIDC to the cloud
  contents: read
  issues: write                          # to open an issue when drift is found
jobs:
  drift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
        with: { terraform_wrapper: false }   # the wrapper hides the real exit code
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/terraform-readonly   # your read-only role
          aws-region: eu-west-1
      - run: terraform init -input=false
      - name: Detect drift
        run: |
          set +e
          terraform plan -refresh-only -detailed-exitcode -lock=false -input=false
          code=$?
          echo "exit code $code"
          if [ "$code" -eq 2 ]; then
            gh issue create --title "Infrastructure drift detected" \
              --body "Run $GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID shows state differs from the cloud."
          fi
          [ "$code" -ne 1 ]               # fail only on a real error
        env:
          GH_TOKEN: ${{ github.token }}
```

**Predict first.** <code>terraform plan</code> returns exit code 2. Does the job fail?

<details><summary>Check your prediction</summary>No. With <code>-detailed-exitcode</code>, 2 means differences were found. The job opens an issue and passes. Only 1, a real error, fails it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The schedule runs daily, and <code>workflow&#95;dispatch</code> lets you start it by hand.
2. <code>terraform&#95;wrapper: false</code> matters because the wrapper hides the real exit code.
3. <code>set +e</code> stops the shell quitting on code 2 before it can be read.
4. <code>-refresh-only</code> compares the state with the cloud and changes nothing. The role is read-only too.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
id-token: write                        # for ___ to the cloud
```
<details><summary>Check the blanks</summary><code>OIDC</code></details>

### Exceptions with expiry in Trivy and Checkov
Trivy understands `exp:` dates. Checkov does not, so put the date in the skip reason and let a small script enforce it.
```bash
# Trivy: inline ignore on the one resource, with an expiry date, placed on the line above the resource block
#   #trivy:ignore:AVD-AWS-0107:exp:2027-03-01
# or a file-level list, in .trivyignore (applies to every resource, so use sparingly):
echo "AVD-AWS-0107 exp:2027-03-01" >> .trivyignore

# Checkov: skip with the date and ticket in the reason
#   #checkov:skip=CKV_AWS_24:EXP-2027-03-01 INC-142 owner=jude legacy bastion
```
```bash
#!/usr/bin/env bash
# check-skips.sh: fail if any checkov skip has expired or has no EXP date
today=$(date +%F); bad=0
while IFS= read -r line; do
  exp=$(grep -oE 'EXP-[0-9]{4}-[0-9]{2}-[0-9]{2}' <<<"$line" | head -1 | cut -c5-)
  if [ -z "$exp" ]; then echo "NO EXPIRY: $line"; bad=1
  elif [[ "$exp" < "$today" ]]; then echo "EXPIRED $exp: $line"; bad=1; fi
done < <(grep -rn 'checkov:skip' --include='*.tf' . || true)
exit $bad
```

**Predict first.** A <code>checkov:skip</code> comment has no date. What does the script do?

<details><summary>Check your prediction</summary>It prints <code>NO EXPIRY</code> and returns 1, so the check fails. An exception without an end becomes permanent. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Trivy understands <code>exp:</code> itself and stops ignoring after that date.
2. Checkov has no expiry, so the date is written in the reason and the script reads it.
3. <code>grep -oE</code> pulls out the date, and dates in this format compare correctly as text.
4. <code>bad=1</code> lets the loop finish, so you see every problem at once.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Write the first line of "Exceptions with expiry in Trivy and Checkov": ___
```
<details><summary>Check the blanks</summary><code>key</code></details>

### An exception in Kubernetes that deletes itself
A Kyverno PolicyException exempts one workload from one rule. A time-to-live label asks Kyverno's cleanup controller to delete it on a date. Exceptions must be enabled in your Kyverno install (see the Helm values for policy exceptions), and the cleanup controller needs permission to delete the kind; confirm both in a lab before you rely on it.
```yaml
apiVersion: kyverno.io/v2
kind: PolicyException
metadata:
  name: legacy-batch-root
  namespace: batch
  labels:
    cleanup.kyverno.io/ttl: "2027-03-01T00:00:00Z"   # deleted automatically after this moment
  annotations:
    owner: "jude"
    ticket: "INC-142"
    reason: "Legacy image needs root until the rebuild lands"
spec:
  exceptions:
    - policyName: pod-baseline
      ruleNames: [run-as-non-root]                   # only this rule, not the whole policy
  match:
    any:
      - resources:
          kinds: ["Pod"]
          namespaces: ["batch"]
          names: ["legacy-batch-*"]                  # only these Pods
```

**Predict first.** On 1 March 2027 nobody remembers this exception. What happens?

<details><summary>Check your prediction</summary>Kyverno's cleanup controller deletes it, and the rule applies to new pods again. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The <code>ttl</code> label holds the moment of deletion.
2. The annotations record the owner, the ticket and the reason.
3. <code>ruleNames</code> excuses one rule, not the whole policy.
4. <code>match</code> limits it to pods with one name pattern in one namespace. Kyverno must be set up to allow exceptions.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
cleanup.kyverno.io/ttl: "2027-03-01T00:00:00Z"   # deleted ___ after this moment
```
<details><summary>Check the blanks</summary><code>automatically</code></details>

### A pull-request gate that runs everything
One workflow runs the scanners and the plan policy. Pin tool versions in real use so a new rule release cannot break every pipeline on the same morning.
```yaml
# .github/workflows/iac-policy.yml
name: iac-policy
on: { pull_request: { paths: ["terraform/**", "k8s/**", "policy/**"] } }
permissions: { contents: read }
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Checkov on Terraform and Kubernetes
        run: pipx run checkov -d . --quiet --compact          # exit 1 on failure
      - name: Trivy config
        run: docker run --rm -v "$PWD":/work aquasec/trivy:latest config --severity HIGH,CRITICAL --exit-code 1 /work   # pin the tag or digest in real use
      - name: Expiry check for skips
        run: bash scripts/check-skips.sh
      - uses: hashicorp/setup-terraform@v3
      - name: Plan with offline credentials and check it with Rego
        working-directory: terraform
        run: |
          terraform init -input=false
          terraform plan -input=false -out=tfplan
          terraform show -json tfplan > plan.json
          docker run --rm -v "$PWD/..":/project openpolicyagent/conftest test --policy policy terraform/plan.json
      - name: Policy tests
        run: docker run --rm -v "$PWD":/project openpolicyagent/conftest verify --policy policy
```

**Predict first.** A pull request changes only <code>README.md</code>. Does this workflow run?

<details><summary>Check your prediction</summary>No, because <code>paths</code> lists only the Terraform, Kubernetes and policy folders. If the check is required, a skipped workflow can leave the pull request waiting. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Checkov and Trivy scan the files first, since they are quick.
2. The script checks that no exception has expired.
3. Terraform makes a plan with fake credentials and Conftest checks the real values in it.
4. The last step tests the policies themselves.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- name: Checkov on ___ and Kubernetes
```
<details><summary>Check the blanks</summary><code>Terraform</code></details>

### A tiny posture check over an exported account
```python
import json
account = json.loads("""{
 "buckets": [{"name": "site-assets", "public": true,  "tags": {"public-ok": "yes"}},
             {"name": "invoices",    "public": true,  "tags": {}}],
 "rules":   [{"name": "web", "port": 443, "from": "0.0.0.0/0"},
             {"name": "ssh", "port": 22,  "from": "0.0.0.0/0"}],
 "trail_on": true }""")
found = []
for b in account["buckets"]:
    if b["public"] and b["tags"].get("public-ok") != "yes":
        found.append(("HIGH", f"bucket {b['name']} is public"))
for r in account["rules"]:
    if r["from"] == "0.0.0.0/0" and r["port"] not in (80, 443):
        found.append(("HIGH", f"port {r['port']} ({r['name']}) is open to the world"))
if not account["trail_on"]:
    found.append(("CRITICAL", "audit trail is off"))
for sev, text in found: print(sev, text)
print("exit code would be", 1 if found else 0)
```
Output from a real run:
```text
HIGH bucket invoices is public
HIGH port 22 (ssh) is open to the world
exit code would be 1
```

**Predict first.** Two buckets are public. How many are reported? <details><summary>Check your prediction</summary>One. site-assets carries a tag that says somebody made it public on purpose.</details>

**Trace it.**
1. The account is read as plain data, so the check never changes anything.
2. A public bucket is fine only when somebody marked it as public on purpose.
3. Ports 80 and 443 may face the world. Port 22 may not.
4. A finding makes the job fail, so somebody has to look.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if r["from"] == "___" and r["port"] not in (80, ___):
```
<details><summary>Check the blanks</summary><code>0.0.0.0/0</code>, <code>443</code></details>

## Try it
### Lab 1: Scan, read and fix Terraform
Goal: see a valid-but-unsafe file fail two scanners, then fix it properly.
1. Create `~/policy-lab/` and save the risky `main.tf` from the examples. Run `terraform init` and `terraform plan`. Note that it succeeds.
2. Run `checkov -d . --framework terraform --quiet --compact`. Write down the failed check ids that mention security group SSH and the S3 public access block.
3. Run `trivy config --severity HIGH,CRITICAL .` and compare: which findings appear in both tools, and which in only one?
4. Replace the resources with the fixed version, then rerun both scanners.
5. Decide for each remaining finding whether to fix it, or to except it with a reason and an expiry (do not silence it silently).

**Verify:** `checkov -d . --check CKV_AWS_24,CKV2_AWS_6 --compact --quiet; echo $?` prints `0` after the fix and `1` before it. `trivy config --severity HIGH,CRITICAL --exit-code 1 . ; echo $?` shows no SSH-from-anywhere finding.

### Lab 2: Write and test a Rego rule on the plan
Goal: make the plan itself fail a custom rule, with a unit test behind it.
1. In the same folder, revert to the risky file, then run `terraform plan -out=tfplan` and `terraform show -json tfplan > plan.json`.
2. Create `policy/terraform.rego` and `policy/terraform_test.rego` from the examples.
3. Run `conftest test --policy policy plan.json` and read each message.
4. Fix the Terraform (narrow SSH, add the owner tag, turn the blocks on), re-plan, re-export the JSON and test again.
5. Add an exception for `aws_security_group.bastion_test` with an expiry in the past (such as `2025-01-01`) and see the "expired" message appear. Then remove it.

**Verify:** `conftest test --policy policy plan.json` prints failures before the fix and `1 test, 1 passed` style success lines after it (the exact count depends on how many rules apply). `conftest verify --policy policy` reports 2 passed tests.

### Lab 3: Block an insecure Pod with Kyverno
Goal: prove the cluster refuses what the policy forbids, and learn the Audit to Enforce rollout.
1. Create the kind cluster and install Kyverno as shown. Wait for the Kyverno pods to be Running.
2. Apply `pod-baseline.yaml` with every rule in `Audit`. Apply `bad-pod.yaml`. It is admitted.
3. Run `kubectl get policyreport -A` and find the failures for your Pod. Delete the Pod.
4. Switch all rules to `Enforce` and re-apply the policy. Apply `bad-pod.yaml` again.
5. Apply `good-pod.yaml` and confirm it runs. Run `kyverno test .` or `kyverno apply` to repeat the check with no cluster.
6. Clean up: `kind delete cluster --name policy-lab`.

**Verify:** `kubectl apply -f bad-pod.yaml` fails with an error that names `pod-baseline` and a rule such as `no-privileged`, and `kubectl get pod good` shows `Running`.

### Lab 4: Policy gate for the running project (todo app)
Goal: take the todo app's infrastructure (Terraform for the cloud pieces, Kubernetes manifests for the app) through the whole policy pipeline, using the app from your earlier DevOps labs.
1. Put the Terraform in `terraform/`, the manifests in `k8s/`, the Rego files in `policy/`, and the Kyverno policy in `k8s-policy/`.
2. Add the `iac-policy.yml` workflow. Open a pull request that deliberately opens SSH to the world and watch the check fail with a message naming the resource.
3. Fix it in a second commit and watch the check turn green. Add branch protection that requires the check.
4. Add a deliberate exception for one resource with `EXP-` a month ahead, the ticket and the owner. Show that `check-skips.sh` passes today. Change the date to yesterday and show that it fails.
5. Add the nightly drift workflow. In a sandbox, change a tag by hand and run the workflow manually to see the issue open.
6. Optional: run the Cloud Custodian audit against a sandbox account with a read-only profile and attach the offender list to the PR.
7. Ask an AI assistant to review your Rego for gaps. Accept nothing until a new failing test proves the gap is real.

**Verify:** the pull request shows a failed check on the bad commit and a passed check on the fix; `bash scripts/check-skips.sh; echo $?` prints `0` with a future date and `1` with a past date; the drift run opens one issue after the manual change.

## Common mistakes
- **Terraform plan is clean but the cloud resource is wide open** — plan checks syntax and the graph, not posture → add Checkov or `trivy config` as a required PR check.
- **The scanner reports findings but deploys still go out** — the job exits 0, or the check is not required → use `--exit-code 1` (or no `--soft-fail`) and mark the check required in branch protection.
- **Policy passes in CI but production still has the open port** — nothing checks what is already running or what was changed by hand → add admission control, a runtime audit and scheduled drift detection.
- **A new Kyverno policy breaks every deployment on day one** — it was created in Enforce with no measurement → start in Audit, read the policy reports, fix or except legitimate cases, then switch.
- **`kubectl apply` of a Deployment is blocked but a bare Pod was not** — the policy matched only one kind → Kyverno auto-generates controller rules for Pod policies by default; check that it is not disabled, and test with real Deployments too.
- **The Rego rule never fires** — a wrong path in the plan JSON, or a missing `import rego.v1` in an old engine → print the data with `jq`, start with a tiny input, and write a failing unit test first.
- **Rego test fails only after a certain date** — the rule compares the current time and the test did not control it → filter on message text, or inject the date through test data.
- **Plan JSON committed to Git** — plans can contain secret values in plain text → add `tfplan` and `plan.json` to `.gitignore` and pass the file only as a CI artifact with a short retention.
- **Exceptions that nobody remembers** — an inline skip with no owner or date → require a ticket and an `EXP-` date, and fail CI when it passes.
- **The whole rule is switched off for one resource** — a global skip such as `--skip-check` or a `.trivyignore` line → scope the exception to one resource and one rule.
- **Drift job fails on every run** — it uses a write-capable role, holds the state lock, or the wrapper hides the exit code → use a read-only role, `-lock=false`, and `terraform_wrapper: false`.
- **Cloud Custodian auto-remediation hit production data** — actions were added before the audit was trusted → run filters only first, review the list, and keep destructive actions behind human approval.
- **AI-written policy that blocks nothing** — the model produced plausible Rego with the wrong field names → require a test with a bad input that must fail before merging.
- **Same finding reported by two tools drowns the team** — duplicate noise → choose one gate, send the other to a report, and deduplicate by resource and rule.

## Security notes
- Policy repositories are security-critical. Protect the `policy/` and exception files with CODEOWNERS and required review, because whoever edits the rules edits the gate.
- Never run the scanners with write-capable cloud credentials. Static scans need none, plan checks need none (offline plan in a lab), and audits and drift jobs need read-only roles through short-lived OIDC, not stored keys.
- Plans, state files and scanner reports can contain secrets and resource details. Keep them out of Git, use an encrypted remote backend for state with restricted access, and give CI artifacts short retention.
- Fail closed on the important rules. A policy engine that is down, skipped or in soft-fail mode is not a control; track how many pipelines run with soft-fail and for how long.
- Make exceptions narrow, owned, justified and temporary: one resource, one rule, a ticket, an approver and an expiry date that the pipeline itself enforces. Review the exception list every month.
- Admission controllers are on the critical path of the cluster. Run Kyverno with several replicas in production, exclude the system namespaces carefully, and decide deliberately whether a policy failure should block or allow when the controller is unreachable.
- Pin versions (and ideally digests) of scanners, policy bundles and CI actions. An unpinned rule update can break every pipeline at once, and an unpinned third-party action is a supply-chain risk.
- Treat remediation automation with the same care as production code: start with report-only, require human approval for changes, and give automation a narrow role that cannot widen its own permissions.
- When you give scanner output, resource descriptions or file comments to an AI model, treat them as untrusted data, because text in a repository can contain instructions aimed at the model. Keep the model's tools read-only unless a human approves.
- Policies encode compliance evidence. Keep the scan reports, Kyverno policy reports and exception history as audit records, because they show a control ran and who approved each exception.

## Interview questions
**Q:** What is policy as code?
**A:** It is writing security and compliance rules as versioned, testable files that a tool enforces automatically. The rules get code review, tests and history just like application code.

**Q:** Terraform plan succeeded. Is the change safe?
**A:** Not necessarily. Plan checks syntax and shows the diff, but an open SSH rule or a public bucket is valid. You need a scanner or policy check, and you should run it before apply.

**Q:** Checkov versus Trivy config: how do you choose?
**A:** Both scan Terraform, Kubernetes and Dockerfiles with built-in rules and no cloud access. Their rule sets differ, so many teams require one as the gate and use the other as a second opinion. Trivy has the advantage of also scanning images and dependencies.

**Q:** What happened to tfsec?
**A:** It was merged into Trivy, so `trivy config` is the maintained path. Existing tfsec rules live on there.

**Q:** Why scan the plan JSON as well as the source?
**A:** The source has variables, modules and expressions. The plan has the resolved final values, so a rule sees what will actually be created, which catches problems hidden behind modules.

**Q:** What is Rego, and how is Conftest related?
**A:** Rego is the declarative policy language of Open Policy Agent. Conftest is a CLI that runs Rego rules against structured files such as Terraform plan JSON or Kubernetes YAML, and it fails when `deny` rules produce messages.

**Q:** How do you test a Rego policy?
**A:** Write `test_` rules in a `*_test.rego` file, using `with input as ...` to feed a bad and a good example, and run `opa test` or `conftest verify`. A good suite has at least one case that must be denied.

**Q:** What does an admission controller do, and why is it different from a pipeline scan?
**A:** It intercepts every create and update at the Kubernetes API and can reject it. A pipeline scan only covers changes that go through the pipeline, while admission also stops manual applies and anything created outside Git.

**Q:** Kyverno or Gatekeeper?
**A:** Kyverno policies are plain Kubernetes YAML and can also mutate and generate resources, so the learning curve is gentle. Gatekeeper uses Rego with templates and suits teams already invested in OPA. Both do validating admission well.

**Q:** A new policy would block many existing workloads. How do you roll it out?
**A:** Start in Audit mode, read the policy reports to see what would fail, fix or except legitimate cases, announce a date, then switch to Enforce. Keep the exceptions narrow and expiring.

**Q:** How would you audit S3 buckets across an AWS account automatically?
**A:** Use Cloud Custodian or AWS Config rules with a read-only role. A policy filters for buckets without public-access blocks, encryption or an owner tag, runs on a schedule, and reports the list. Remediation comes later and with approval.

**Q:** What is infrastructure drift and how do you detect it?
**A:** Drift is when the real cloud differs from the code and state, for example after a console change. `terraform plan -refresh-only -detailed-exitcode` returns 2 when state differs, so a scheduled job can open a ticket. In Kubernetes, GitOps tools report `OutOfSync`.

**Q:** An engineer needs a policy exception for six weeks. What do you require?
**A:** A pull request that names the rule and the exact resource, with owner, reason, approver, ticket and an expiry date. The pipeline enforces the date, so the check fails again when it passes.

**Q:** Your team starts using AI agents to write Terraform. How do you keep it safe?
**A:** The agent can propose changes and run plan, but the plan JSON must pass the same policy gate, tests are required for any policy change, and apply stays behind human approval with a narrow short-lived role. Output the agent reads, such as scan results, is treated as untrusted data.

**Q:** Why can a policy that always passes be worse than no policy?
**A:** It gives false confidence, so people stop looking. That is why every policy needs tests with a bad input that must fail, and why soft-fail modes need an end date.

## Quiz
### Why can `terraform plan` succeed on a security group open to the whole internet?
- [ ] Plan secretly disables security checks
- [x] Plan checks syntax and the dependency graph, not security posture
- [ ] Open security groups are always valid only in test accounts
- [ ] Plan only runs after a scanner has approved the file
> Posture needs a scanner or policy engine, because the setting is perfectly valid Terraform.

### What does a non-zero exit code from `checkov -d .` let a pipeline do?
- [ ] Automatically fix the Terraform
- [ ] Deploy faster
- [x] Fail the job so the change is blocked
- [ ] Delete the failing resources
> Pipelines treat a non-zero exit code as failure, which is what makes the scanner a gate.

### Which tool has absorbed the old tfsec scanner?
- [ ] Conftest
- [ ] Kyverno
- [x] Trivy
- [ ] Cloud Custodian
> tfsec was merged into Trivy, so `trivy config` is the maintained way to scan Terraform.

### Why check the plan JSON in addition to the source files?
- [ ] The plan JSON is smaller and so faster to scan
- [ ] Source files cannot be read by scanners
- [x] The plan contains the resolved final values after variables and modules
- [ ] Plan JSON removes the need for admission control
> Rules should judge what will actually be created, and only the plan holds those final values.

### In Conftest, what happens if the `deny` set contains a message?
- [ ] The message is only logged
- [x] The test fails and the command exits non-zero
- [ ] The policy is deleted
- [ ] Terraform applies the plan anyway
> A `deny` result means a violation, and Conftest reports failure through its exit code.

### What is the safest way to introduce a new Kubernetes admission policy?
- [ ] Enforce it immediately in production
- [x] Run it in Audit, read the reports, fix or except cases, then Enforce
- [ ] Apply it only to the kube-system namespace
- [ ] Keep it in Audit permanently
> Audit measures the impact first, and a dated switch to Enforce turns the measurement into a control.

### Why does admission control still matter if the pipeline already scans manifests?
- [ ] Pipelines cannot read YAML
- [ ] Kubernetes cannot be scanned in a pipeline
- [x] It also blocks changes applied by hand or from outside Git
- [ ] It makes images smaller
> Admission sits at the API server, so every request passes it regardless of how it was made.

### A first Cloud Custodian policy should be written how?
- [ ] With destructive actions so problems vanish quickly
- [x] With filters only, as a read-only audit
- [ ] With the account root credentials
- [ ] Without any schema validation
> Reviewing the list of offenders first builds trust before any automatic remediation is allowed.

### Which command detects drift by comparing real cloud state with Terraform state?
- [ ] `terraform fmt -check`
- [ ] `terraform validate`
- [x] `terraform plan -refresh-only -detailed-exitcode`
- [ ] `terraform output`
> The refresh-only plan reads real resources and exits with code 2 when they differ from state.

### What makes a policy exception safe enough to allow?
- [ ] A global skip so it never causes trouble again
- [ ] A chat message from a manager
- [x] A narrow scope, an owner, a ticket and an expiry date the pipeline enforces
- [ ] Removing the policy from the repository
> An exception without an enforced end date turns into a permanent hole.

### An AI assistant drafts a Rego rule. What must happen before it is merged?
- [ ] Nothing, because the AI checks its own work
- [x] A human review and a test with a bad input that must be denied
- [ ] Deleting all other policies
- [ ] Switching the gate to soft-fail
> A plausible policy can still use wrong field names and block nothing, and only a failing test proves it works.

### Recall (Terraform): what does terraform plan show?
- [ ] Billing
- [ ] Logs
- [x] Proposed changes
- [ ] Users
> Plan previews changes.

### Recall (Kubernetes Security): what is admission control?
- [ ] A node upgrade
- [ ] A log viewer
- [x] Checks requests before they are stored
- [ ] A DNS server
> Admission gates API requests.

### Recall (Supply Chain): why enforce signatures at admission?
- [x] So unsigned images cannot run
- [ ] So pods start faster
- [ ] So logs shrink
- [ ] So DNS works
> Enforcement closes the loop.

### What does a service control policy do?
- [ ] Gives administrators more permissions
- [x] Sets the outer limit for whole accounts, without granting anything
- [ ] Scans Terraform before a merge
- [ ] Encrypts every bucket
> An SCP only limits. The action still needs an allow in IAM.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `checkov -d dir/` | Scan a folder of IaC with built-in checks |
| `checkov -f plan.json --framework terraform_plan` | Scan a Terraform plan in JSON form |
| `checkov --check CKV_AWS_24` | Run only the listed check ids |
| `checkov --skip-check CKV_...` | Run everything except the listed ids |
| `#checkov:skip=ID:reason` | Inline exception for one resource (no date field) |
| `checkov --soft-fail` | Report findings but exit 0 (trial use only) |
| `trivy config .` | Scan Terraform, Kubernetes and Dockerfile settings |
| `trivy config --exit-code 1 --severity HIGH,CRITICAL .` | Fail the job on high and critical findings |
| `.trivyignore` with `ID exp:YYYY-MM-DD` | Ignore a finding until a date |
| `terraform show -json tfplan` | Export the plan as JSON for policies |
| OPA / Rego | Policy engine and its declarative language |
| `conftest test --policy policy file` | Run Rego `deny` rules against a file |
| `conftest verify --policy policy` | Run the policy's own unit tests |
| `deny contains msg if { ... }` | Rego rule form that builds failure messages |
| `with input as X` | Feed test data to a rule inside a Rego test |
| Admission controller | Component that allows or rejects API requests |
| Kyverno `ClusterPolicy` | Cluster-wide Kubernetes policy written in YAML |
| `failureAction: Audit / Enforce` | Report only, or block, per Kyverno rule |
| `kubectl get policyreport -A` | List Kyverno audit results |
| `kyverno apply` / `kyverno test` | Evaluate policies against files without a cluster |
| `PolicyException` | Exempt named resources from named Kyverno rules |
| `cleanup.kyverno.io/ttl` | Label that makes Kyverno delete a resource later |
| `custodian validate / run --dryrun` | Check or run Cloud Custodian policies without actions |
| `check-public-block` filter | Custodian filter for S3 buckets missing public blocks |
| Drift | Real infrastructure differing from code and state |
| `terraform plan -refresh-only -detailed-exitcode` | Detect drift; exit 2 means differences |
| Exception record | Rule, resource, reason, owner, ticket, expiry |
| Audit then Enforce | Safe rollout order for any new blocking policy |

## Go deeper
- DevSecOps Masterclass 2026 playlist (video titles only, no captions available) — the syllabus for IaC security, Checkov on Terraform, Kyverno policy-as-code and Cloud Custodian auditing S3.
- TryHackMe Cloud-based IaC walkthrough — Terraform core, state and providers, and IaC security practices such as encrypted state and secrets handling.
- TryHackMe On-prem IaC walkthrough — IaC pipeline risks: default credentials, hardcoded secrets and base images as dependencies.
- Terraform Deployed Successfully... But Production Was Exposed — a clean plan with open SSH caught only by a scanner.
- Kubernetes RBAC Misconfiguration Exposed the Cluster — why a healthy cluster is not a secure one, and why admission policy is needed.
- TryHackMe Secure GitOps walkthrough — Git as source of truth, Argo CD sync and drift, and securityContext hardening.
- Checkov documentation — https://www.checkov.io/
- Open Policy Agent documentation (Rego, testing) — https://www.openpolicyagent.org/docs/
- Kyverno documentation (policies, exceptions, CLI) — https://kyverno.io/docs/
- Cloud Custodian documentation — https://cloudcustodian.io/docs/
- Terraform documentation — https://developer.hashicorp.com/terraform
