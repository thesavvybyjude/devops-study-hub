---
id: devsecops-capstone
title: "Capstone: Secure Pipeline to Kubernetes"
group: DevSecOps Track
order: 39
level: advanced
time: 14h
summary: Build one small app and wrap it in a secure pipeline with a threat model, secret and code scanning, an SBOM, image signing, DAST on your own container, policy as code and an AI review step, then write it up for your portfolio.
clear: true
---
## Overview
This is the capstone of the DevSecOps track. Instead of learning one more tool, you take one small app from an empty folder to a signed container that a local Kubernetes cluster will accept, and every stage of the way a control can say no. You have met each piece in earlier lessons: threat modeling, secure coding, secrets, supply chain, DAST, policy as code and AI-assisted review. Here you wire them together and prove they work together.

The app is deliberately tiny, a notes API in Flask with three routes. That is on purpose. A small app lets you see the whole pipeline in your head, and the pipeline is the thing you are learning. The security work is the same one a real team does: decide what could go wrong (threat model), stop mistakes early (secret scan, SAST, dependency scan), build once and describe what you built (SBOM), check the image (vulnerability gate), prove who built it (signature), test the running app from outside (DAST), refuse bad configuration (policy as code), and ask an AI assistant to review the evidence while a human keeps the final decision.

Everything here is defensive and local. You scan only the app you wrote, running on your own laptop or in your own CI runner, and every secret in the examples is fake or randomly generated on the spot. By the end you can run the pipeline locally and in GitHub Actions, make each gate fail on purpose and then pass again, deploy to a local kind cluster with a hardened pod spec, and finish with a portfolio write-up that shows evidence instead of claims.

**You will be able to:**
- Scope a small capstone app and threat model it.
- Gate commits and builds with secret, SAST and SCA scans.
- Build once, create an SBOM, scan, sign and verify by digest.
- Run DAST and policy gates, add AI review with a human decision, and produce evidence.

**Before you start:** You have done the DevSecOps modules: [Secure Code](#secure-code), [Secrets Management](#secrets-mgmt), [Supply Chain](#supply-chain), [DAST](#dast) and [Policy as Code](#policy-as-code).

## Why it matters
**Before:** a developer finishes a small API, builds a Docker image on their laptop, pushes it to a registry and deploys. Nobody wrote down what could go wrong. A test token sits in an old commit. The image runs as root on an old base image, nothing records which libraries are inside, and nobody can prove the running image is the one the pipeline built. Security shows up at the end, as a review that finds fifty things at once.

**After:** the threat model exists before the first route is written, so each control has a reason. A secret in a commit is blocked on the laptop and again in CI. The pull request runs SAST and a dependency audit. The image is built once, listed in an SBOM, scanned, and signed by digest. The running container is probed by ZAP before merge. A policy file refuses a Dockerfile with no `USER` line. The AI step produces a review note, and a human approves or rejects it. Each decision leaves evidence you can show.

**Real-world example:** in the 2020 SolarWinds incident, attackers tampered with a build process, so the signed product shipped with a backdoor. Nothing about the source repository looked wrong. Teams now care about build integrity, provenance, SBOMs and signed artifacts for exactly this reason. Your capstone is a small, honest version of the same defence: a trusted build, a record of what is inside, and a signature that can be checked later.

## Diagram
```mermaid
flowchart LR
    TM[Threat model] --> DEV[Code and commit]
    DEV --> SEC[Secret scan]
    SEC --> SAST[SAST and pip audit]
    SAST --> BLD[Build image]
    BLD --> SBOM[SBOM and vuln gate]
    SBOM --> POL[Policy as code]
    POL --> DAST[DAST on own app]
    DAST --> SIGN[Sign by digest]
    SIGN --> K8S[Deploy to kind]
    SBOM -.-> AI[AI review notes]
    DAST -.-> AI
    AI -.-> HUM[Human approves]
    HUM -.-> K8S
```

## Core concepts
### Scope the capstone app
Think of building a model house before building a real one. You want walls, a door and a roof, but not plumbing for fifty rooms. Your capstone app should be small enough to understand fully: a Flask API called `notes-api` with `GET /health`, `POST /notes` and `GET /notes`, an SQLite file, an API key read from an environment variable, and nothing else.

Decide the finish line before you start. A good definition of done is a list of checks that must all be green: tests pass, no leaked secrets, no high SAST findings, no known high-severity CVEs in the image, an SBOM and a signature exist, ZAP reports no failures, the policies pass, and the pod runs as non-root in kind. Write the list in a `README.md`. A project without a finish line never ends, and one with a vague line ends too early.

Keep the repository layout boring and predictable: `app/` for code, `tests/`, `policy/` for Rego files, `k8s/` for manifests, `tools/` for helper scripts, `.github/workflows/` for the pipeline and `docs/` for the threat model and write-up.

<!-- simple: Build a small model house first: just enough to test your pipeline. -->
<!-- deep: A tiny app with one login, one data store and one deployment target. -->

### Threat model first
A threat model is a short, honest answer to four questions: what are we building, what can go wrong, what are we doing about it, and did we do a good enough job. Think of a house plan with the doors and windows marked, where you walk around asking "who could get in here?" Do it before you code, because it tells every later tool why it exists.

For the capstone, draw one data flow: client, API container, SQLite file, and the CI pipeline with its registry. Walk the **STRIDE** letters (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege) over each arrow and box and write one row per threat. Each row names a control and the stage that checks it. For example, "tampered image in the registry" maps to image signing plus a signature check at deploy. Rows with no control are your honest backlog.

Keep it to one page. A table in `docs/THREAT_MODEL.md` that you keep updating beats a beautiful diagram nobody reopens. An AI assistant can suggest extra threats from your table, but you decide which ones are real.

<!-- simple: A threat model answers four questions in a short page. -->
<!-- deep: What we build, what can go wrong, what we do about it and how we check. -->

### Secrets gate on commit
A **secret** is anything that grants access: an API key, a token, a private key, a database password. The rule is simple: secrets never enter Git, because Git remembers everything, including a file you delete in the next commit. The capstone uses **Gitleaks** twice. A pre-commit hook blocks a bad commit on your laptop, and a CI job scans the whole history so nothing slips past someone who skipped the hook.

Your app still needs a key to run. It reads `NOTES_API_KEY` from the environment and refuses to start if it is missing, so no default key can ever be committed by accident. For local runs you generate a random key in your shell. In Kubernetes the same name comes from a Secret that is created outside Git.

Two habits matter more than the tool. Keep a `.gitignore` that lists `.env` and key files, and rehearse what you will do after a leak: revoke first, rotate, then clean history.

<!-- simple: A secret is anything that grants access. Stop it before it enters Git. -->
<!-- deep: Pre-commit and CI secret scans with failing exit codes. -->

### SAST and SCA gates
Two scanners read your project without running it. **SAST** (static application security testing) reads your own code for dangerous patterns, such as SQL built from strings. **SCA** (software composition analysis) reads your dependency list and compares versions with public vulnerability data. In this capstone, Semgrep is the SAST tool and `pip-audit` is the SCA tool, because both are free, run in seconds and need no server.

Each tool is only a gate when its exit code can fail the job. `semgrep scan --error` exits non-zero when there is a finding, and `pip-audit` exits non-zero when a vulnerable package is found. A finding is a question, not a verdict: read it, decide if it is real, fix it, or record a reasoned exception with an owner and an expiry date.

Run them locally before you push, and again in CI. Local runs give fast feedback. CI runs are the version nobody can skip.

<!-- simple: SAST reads your code and SCA reads your libraries, both without running anything. -->
<!-- deep: Semgrep or similar for code, Grype or Trivy for dependencies, with thresholds. -->

### Build once, then SBOM and scan
Build the image one time and use that exact artifact for every later step. If scanning builds one image and deploying builds another, the scan told you nothing about what shipped. Reference the image by its **digest** (`sha256:...`), which is a fingerprint of its content, not by a tag like `latest` that can be moved.

An **SBOM** (software bill of materials) is the ingredient list of that image: every OS package and Python library with its version. Syft writes one, in CycloneDX or SPDX format. Grype reads the SBOM or the image and lists known vulnerabilities. With `--fail-on high`, Grype exits non-zero when it finds something at high severity or above, which turns the scan into a gate.

A hardened Dockerfile removes many findings before a scanner ever runs: a slim pinned base, a multi-stage build, a non-root user and no build tools in the final image.

<!-- simple: Build the image once and use that exact one for everything after. -->
<!-- deep: One build, an SBOM from it, scanned and promoted by digest. -->

### Sign and verify by digest
A signature answers a question a scan cannot: did this image come from my pipeline, and has it changed since? **Cosign** signs the image digest. In CI, **keyless** signing uses the short-lived identity GitHub gives the workflow, so there is no long-lived private key to steal. On your laptop, a local key pair is enough to learn the flow.

Signing alone protects nothing. The value comes from **verification**: a person, a script or the cluster checks the signature, and checks who signed, before running the image. In the capstone you verify with `cosign verify` in the pipeline and see the same idea at the cluster door through a policy.

Always sign the digest the build produced, never a tag you typed by hand. Tags move, digests do not.

<!-- simple: A signature answers whether the image came from your pipeline. -->
<!-- deep: Cosign signing and verification against a named identity. -->

### DAST on your own running app
**DAST** (dynamic application security testing) tests a running app from outside, the way a visitor would. **OWASP ZAP** has a baseline mode that crawls a target and applies passive checks only, which means it does not send attack payloads. It catches things such as missing security headers, risky cookies and information leaks in responses.

The golden rule: scan only what you own. In the capstone the target is your own container on `localhost`, started by the pipeline for a few minutes and then thrown away. Never point ZAP at a site you do not control, and never at a shared environment without written permission.

ZAP returns exit code 0 for clean, 1 for failures and 2 for warnings. Decide which of those fail your build and write the rule down. Keep a rules file for findings you reviewed and accepted, with a reason beside each.

<!-- simple: DAST tests your running app from outside, but only your own. -->
<!-- deep: ZAP baseline against a local copy with a pass or fail gate. -->

### Policy as code gates
Policy as code writes your rules as files that a machine checks, for example "every Dockerfile must set a non-root `USER`" or "no Deployment may run as root". **Conftest** runs **Rego** policies, the language of Open Policy Agent, against any structured file: a Dockerfile, a Kubernetes manifest, a Terraform plan.

The advantage is repeatability. A reviewer can forget a rule on a Friday afternoon; a policy never does. A policy also teaches the team: the failure message states the rule and how to fix it.

Test your policies like code: one input that must pass and one that must fail. In a cluster, the same idea runs at admission time with Kyverno or Gatekeeper, so a bad Deployment is refused before it ever starts.

<!-- simple: Policy as code writes your rules as files a machine checks. -->
<!-- deep: Conftest or Kyverno rules for IaC and manifests. -->

### AI-assisted review with a human decision
AI is useful at the end of a scan pipeline, where there is a pile of text to read: findings, SBOM diffs, policy results. A model can summarise, group duplicates, suggest which finding to fix first, and draft a patch. It can also be wrong, invent a package name, or calm a scanner without removing the risk.

So the capstone treats the AI step as **advisory**. A script collects the scan results, removes anything that looks like a secret, and writes a prompt. A model, ideally a local one so the code never leaves your machine, answers with a review note. The note is saved as a build artifact. It never approves a merge. A person reads it, re-runs the scanners and the tests, and decides.

The working rule: the model proposes, the scanners re-check, the tests prove behaviour, a human approves.

<!-- simple: AI can summarise scan results, but you decide. -->
<!-- deep: Use AI for triage drafts; record your decision and reasoning. -->

### Evidence and the portfolio write-up
A hiring manager cannot see inside your head, only inside your repository. Evidence turns "I know DevSecOps" into "here is the failing run and here is the passing one". For each gate, keep one screenshot or log of it failing on purpose and one of it passing after the fix.

Collect the artifacts the pipeline already makes: SBOM file, Grype report, ZAP report, signature verification output, policy results and the AI review note. A small script can gather them into one `evidence/` folder.

Then write the story in about two pages. State the goal, show the architecture diagram, list the controls mapped to your threat model, show one failure and its fix, say what you would improve next, and be honest about limits. "I only ran passive DAST" is a strength when stated plainly.

<!-- simple: A hiring manager reads your repo, not your mind. -->
<!-- deep: Evidence: passing and failing runs, reports, decisions and a clear write-up. -->

## Commands and examples
### Create the project skeleton
Start with an empty repository and the folder layout the rest of the lesson uses.
```bash
# Create the project and the standard folders
mkdir -p ~/notes-secure && cd ~/notes-secure
git init -b main
mkdir -p app tests policy k8s tools docs evidence .github/workflows
# Never commit local env files, keys or databases
printf '%s\n' '.env' '*.key' 'cosign.key' '*.db' '__pycache__/' '.venv/' 'evidence/' > .gitignore
# A virtual environment keeps the project isolated from system Python
python3 -m venv .venv && . .venv/bin/activate
printf 'Flask==3.1.2\ngunicorn==23.0.0\n' > requirements.txt   # pin to current releases, check pip index
printf 'pytest\n' > requirements-dev.txt
pip install -r requirements.txt -r requirements-dev.txt
```

**Predict first.** Why is <code>.gitignore</code> written before any code?

<details><summary>Check your prediction</summary>A file is ignored only if Git has not started tracking it. Adding the rule after a secret is committed is too late. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>mkdir -p</code> makes all the folders, one for each part of the project.
2. The ignore list covers env files, keys, databases and the evidence folder.
3. The virtual environment keeps packages local.
4. Two requirement files keep test tools out of the final image.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git init -b ___
```
<details><summary>Check the blanks</summary><code>main</code></details>

### A small Flask notes API
This is the app. It validates input, uses a parameterized query, reads its key from the environment and sets security headers.
```python
# app/main.py - the capstone app, kept deliberately small
import hmac, os, sqlite3
from flask import Flask, jsonify, request, abort

app = Flask(__name__)
DB = os.environ.get("NOTES_DB", "/tmp/notes.db")      # writable path, works with a read-only root fs
API_KEY = os.environ.get("NOTES_API_KEY")
if not API_KEY:                                       # fail closed: no key, no start
    raise RuntimeError("NOTES_API_KEY must be set")

def db():
    con = sqlite3.connect(DB)
    con.execute("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, text TEXT NOT NULL)")
    return con

def need_key():
    sent = request.headers.get("X-API-Key", "")
    if not hmac.compare_digest(sent, API_KEY):        # constant-time compare
        abort(401)

@app.after_request
def headers(resp):                                    # basic hardening headers
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    resp.headers["Cache-Control"] = "no-store"
    return resp

@app.get("/health")
def health():
    return jsonify(status="ok")

@app.post("/notes")
def add_note():
    need_key()
    data = request.get_json(silent=True) or {}
    text = data.get("text")
    if not isinstance(text, str) or not 1 <= len(text) <= 280:   # validate type and length
        abort(400)
    with db() as con:
        cur = con.execute("INSERT INTO notes (text) VALUES (?)", (text,))  # placeholder, never string concat
    return jsonify(id=cur.lastrowid), 201

@app.get("/notes")
def list_notes():
    need_key()
    with db() as con:
        rows = con.execute("SELECT id, text FROM notes ORDER BY id DESC LIMIT 50").fetchall()
    return jsonify([{"id": r[0], "text": r[1]} for r in rows])
```
```python
# tests/test_app.py - three tests that prove the basics
import os, importlib
os.environ["NOTES_API_KEY"] = "test-key-not-real"
os.environ["NOTES_DB"] = ":memory:"
import app.main as m

def client():
    return m.app.test_client()

def test_health():
    assert client().get("/health").json["status"] == "ok"

def test_needs_key():
    assert client().get("/notes").status_code == 401

def test_rejects_bad_input():
    r = client().post("/notes", json={"text": 5}, headers={"X-API-Key": "test-key-not-real"})
    assert r.status_code == 400
```

**Predict first.** You start the app without <code>NOTES&#95;API&#95;KEY</code>. What happens?

<details><summary>Check your prediction</summary>It stops with <code>RuntimeError: NOTES&#95;API&#95;KEY must be set</code>. No key, no start: that is failing closed. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. The database path is in <code>/tmp</code>, because the container's disk will be read-only.
2. <code>need&#95;key</code> compares keys in constant time and returns 401.
3. <code>after&#95;request</code> adds safe headers to every response.
4. The tests check health, a missing key and bad input.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, os, sqlite3
```
<details><summary>Check the blanks</summary><code>hmac</code></details>

### Write a STRIDE threat model file
Keep the threat model as a table in the repo so it changes with the code.
```markdown
<!-- docs/THREAT_MODEL.md -->
# Threat model: notes-api
Assets: note text, API key, the signed image, the CI identity.
Data flow: client -> API container -> SQLite file. Pipeline -> registry -> cluster.

| ID | STRIDE | Threat | Control | Checked by |
|----|--------|--------|---------|------------|
| T1 | Spoofing | Caller without a key reads notes | API key, constant-time compare | pytest, ZAP |
| T2 | Tampering | Image in registry replaced | Cosign signature on digest | cosign verify |
| T3 | Repudiation | No record of who built an image | Keyless signature plus CI logs | cosign verify identity |
| T4 | Info disclosure | Key committed to Git | Gitleaks hook and CI scan | gitleaks |
| T5 | Info disclosure | Stack traces and missing headers | Generic errors, header set | ZAP baseline |
| T6 | Denial of service | Huge request bodies, no limits | Length check, pod resource limits | policy, tests |
| T7 | Elevation | Container runs as root | USER 10001, securityContext | conftest |
| T8 | Tampering | Vulnerable library shipped | pip-audit, Grype gate, SBOM | CI |
| T9 | Elevation | Untrusted AI patch merged | AI is advisory, human approves | review rule |
```

**Predict first.** Which column turns this from a list of worries into something you can test?

<details><summary>Check your prediction</summary>"Checked by". Each threat names the tool or test that would catch it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Assets come first: what is worth protecting.
2. The data flow is one line, enough for a small app.
3. The nine rows cover all six STRIDE types at least once.
4. T9 treats an AI's patch as untrusted, so a person must approve it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Assets: note ___, API key, the signed image, the CI identity.
```
<details><summary>Check the blanks</summary><code>text</code></details>

### Block secrets with a Gitleaks pre-commit hook
The hook stops a leaked token before it becomes a commit. Check the Gitleaks docs for the current tag.
```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.24.0            # check the docs for the latest release tag
    hooks:
      - id: gitleaks
```
```bash
pipx install pre-commit            # or: pip install pre-commit
pre-commit install                 # writes .git/hooks/pre-commit
# Prove it works with a made-up token shaped like a GitHub token (not a real one)
echo 'GITHUB_TOKEN=ghp_R4ndomFakeLabTokenZ9x8c7v6b5n4m3q2w1' > leak.txt
git add leak.txt && git commit -m "test" ; echo "exit: $?"   # expect the hook to fail the commit
git rm -f --cached leak.txt; rm leak.txt                       # clean up
```

**Predict first.** What should <code>exit:</code> print after the commit attempt?

<details><summary>Check your prediction</summary>A number other than 0, because the hook stopped the commit. If it prints 0, the hook is not installed. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The YAML pins the gitleaks version.
2. <code>pre-commit install</code> connects it to Git.
3. The test token has the shape of a GitHub token but is made up.
4. The last line removes the file from the staging area and from disk.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rev: v8.24.0            # check the ___ for the latest release tag
```
<details><summary>Check the blanks</summary><code>docs</code></details>

### Run Semgrep and pip-audit locally
Run both before you push; each exits non-zero on findings, so you can chain them in scripts.
```bash
pipx install semgrep pip-audit      # isolated installs, no clash with project packages
# SAST with the curated CI rule pack; --error makes findings fail the command
semgrep scan --config p/ci --config p/python --error app/
echo "semgrep exit: $?"
# SCA: check pinned dependencies against the Python advisory data
pip-audit -r requirements.txt
echo "pip-audit exit: $?"
```

**Predict first.** Semgrep finds nothing and pip-audit finds one package. Is your code vulnerable?

<details><summary>Check your prediction</summary>Your own code looks clean, but the app still ships a vulnerable library. The two tools look at different things. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>pipx</code> installs each tool separately from the project.
2. Two rule packs are used together, and <code>--error</code> makes findings fail.
3. <code>pip-audit -r</code> checks the pinned versions.
4. The two <code>echo</code> lines show the exit codes a pipeline would see.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
pipx ___ semgrep pip-audit      # isolated installs, no clash with project packages
```
<details><summary>Check the blanks</summary><code>install</code></details>

### A hardened multi-stage Dockerfile
Small, pinned, non-root. Fewer packages means fewer findings and a smaller attack surface.
```dockerfile
# Dockerfile
FROM python:3.12-slim AS build
WORKDIR /src
COPY requirements.txt .
# Install into a separate prefix so only the result is copied forward
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

FROM python:3.12-slim
# Fixed numeric UID so Kubernetes runAsNonRoot can verify it
RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin appuser
WORKDIR /app
COPY --from=build /install /usr/local
COPY app/ ./app/
USER 10001
EXPOSE 8000
# gunicorn is a production server; the Flask dev server is not
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--workers", "2", "app.main:app"]
```

**Predict first.** Why a numeric <code>USER 10001</code> and not <code>USER appuser</code>?

<details><summary>Check your prediction</summary>Kubernetes can check <code>runAsNonRoot</code> from a number. With a name it cannot tell, and it refuses to start the pod. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first stage installs packages into <code>/install</code>.
2. The second stage copies only that folder and the app.
3. <code>USER</code> comes after the copies, so everything after it runs without root.
4. <code>gunicorn</code> replaces Flask's development server.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
FROM python:3.12-slim AS ___
```
<details><summary>Check the blanks</summary><code>build</code></details>

### Build, make an SBOM and gate on vulnerabilities
Build once, describe it, then fail on high findings. Install steps for Syft and Grype are in the supply chain lesson.
```bash
docker build -t notes-api:ci .
# One SBOM in CycloneDX format; keep it as evidence
syft notes-api:ci -o cyclonedx-json=evidence/sbom.cdx.json
# Scan the SBOM; non-zero exit when anything is high or critical
grype sbom:evidence/sbom.cdx.json --fail-on high -o table
echo "grype exit: $?"
# See only the findings that have a fix available
grype sbom:evidence/sbom.cdx.json --only-fixed -o table
# Optional second opinion from Trivy, same idea
trivy image --severity HIGH,CRITICAL --exit-code 1 notes-api:ci
```

**Predict first.** Grype exits with 1, but <code>--only-fixed</code> shows an empty table. What does that mean?

<details><summary>Check your prediction</summary>There are serious findings with no fix yet. You can change the base image, wait, or record an exception with a date. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The image is built first, then listed, then scanned.
2. Scanning the SBOM checks exactly the list you will keep as evidence.
3. <code>--fail-on high</code> counts high and critical.
4. Trivy gives a second opinion, and small differences between tools are normal.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ -t notes-api:ci .
```
<details><summary>Check the blanks</summary><code>build</code></details>

### Sign and verify with a local key pair
Learn the flow offline. Real pipelines use keyless signing (see the workflow example). Flags differ between Cosign versions: this pair was tested with 3.1.7, and on version 2 you leave out `--use-signing-config=false`.
```bash
# A throwaway local registry so there is a digest to sign
docker run -d --name reg -p 5000:5000 registry:2
docker tag notes-api:ci localhost:5000/notes-api:ci
docker push localhost:5000/notes-api:ci
# Resolve the digest the registry holds, then sign that, not the tag
DIGEST=$(docker inspect --format '{{index .RepoDigests 0}}' localhost:5000/notes-api:ci)
cosign generate-key-pair             # writes cosign.key (keep secret, ignored by git) and cosign.pub
cosign sign --yes --key cosign.key --use-signing-config=false --tlog-upload=false "$DIGEST"      # Cosign 3 needs both flags to stay offline
cosign verify --key cosign.pub --insecure-ignore-tlog=true "$DIGEST"  # prints JSON and exits 0
```

**Predict first.** Why start a registry just to sign an image?

<details><summary>Check your prediction</summary>Cosign stores the signature in a registry beside the image, and the digest it signs exists only after a push. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The image is tagged for the local registry and pushed.
2. <code>RepoDigests</code> gives the digest.
3. The private key signs and the public key verifies.
4. <code>verify</code> prints JSON and exits 0. Flags change between versions, so check the help.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ localhost:5000/notes-api:ci
```
<details><summary>Check the blanks</summary><code>push</code></details>

### Run a ZAP baseline against your own container
Start your own app on localhost, scan it passively, then stop it. Only scan targets you own.
```bash
export NOTES_API_KEY="$(openssl rand -hex 16)"       # random, local, never committed
docker run -d --name notes -p 8000:8000 -e NOTES_API_KEY notes-api:ci
sleep 3 && curl -s localhost:8000/health              # {"status":"ok"}
mkdir -p evidence && chmod 777 evidence               # the ZAP container user must be able to write reports
# Baseline = spider plus passive rules only; -I means warnings do not fail the run
docker run --rm --network host -v "$PWD/evidence:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://localhost:8000 -r zap.html -I
echo "zap exit: $?"                                   # 0 clean, 1 failures, 2 warnings
docker rm -f notes
```

**Predict first.** ZAP finds two warnings. What does <code>zap exit:</code> print, given <code>-I</code>?

<details><summary>Check your prediction</summary>0. <code>-I</code> ignores warnings for the exit code; the report still lists them. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The API key is random and lives only in your shell.
2. The health check proves the app is up before the scan.
3. The evidence folder must be writable by ZAP's user.
4. The last line removes the container.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run -d --name ___ -p 8000:8000 -e NOTES_API_KEY notes-api:ci
```
<details><summary>Check the blanks</summary><code>notes</code></details>

### Write Rego policies for the Dockerfile and manifest
Two small policy files, one per input type. Messages say what is wrong and how to fix it. Check the Conftest docs for the Rego syntax your version expects.
```rego
# policy/dockerfile.rego
package main

import rego.v1

# Rule 1: the image must not run as root, so a USER instruction must exist
deny contains msg if {
    not has_user
    msg := "Dockerfile has no USER instruction; add a non-root USER"
}
has_user if {
    some i
    input[i].Cmd == "user"
}

# Rule 2: no floating latest tag in FROM
deny contains msg if {
    some i
    input[i].Cmd == "from"
    endswith(input[i].Value[0], ":latest")
    msg := "FROM uses the latest tag; pin a version"
}
```
```rego
# policy/k8s.rego
package main

import rego.v1

is_deployment if input.kind == "Deployment"

deny contains msg if {
    is_deployment
    c := input.spec.template.spec.containers[_]
    not c.securityContext.runAsNonRoot
    msg := sprintf("container %s must set runAsNonRoot: true", [c.name])
}

deny contains msg if {
    is_deployment
    c := input.spec.template.spec.containers[_]
    not c.resources.limits.memory
    msg := sprintf("container %s must set a memory limit", [c.name])
}

deny contains msg if {
    is_deployment
    c := input.spec.template.spec.containers[_]
    endswith(c.image, ":latest")
    msg := sprintf("container %s uses the latest tag", [c.name])
}
```

**Predict first.** A Dockerfile says <code>FROM python</code> with no tag. Does rule 2 catch it?

<details><summary>Check your prediction</summary>No. It looks for text ending in <code>:latest</code>, and here there is no tag, although Docker uses latest. It is worth adding a rule. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Conftest turns the Dockerfile into a list of instructions.
2. <code>has&#95;user</code> is true if any instruction is <code>USER</code>, and <code>not has&#95;user</code> triggers the message.
3. In the Kubernetes file, <code>containers&#91;&#95;&#93;</code> checks every container.
4. Each message names the container and says what to do.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
package ___
```
<details><summary>Check the blanks</summary><code>main</code></details>

### A Kubernetes manifest that passes the policies
Hardened pod settings from the Secure GitOps material: non-root, no escalation, dropped capabilities, read-only root and resource limits.
```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: notes-api
spec:
  replicas: 1
  selector:
    matchLabels: {app: notes-api}
  template:
    metadata:
      labels: {app: notes-api}
    spec:
      automountServiceAccountToken: false     # the app never calls the Kubernetes API
      containers:
        - name: notes-api
          image: notes-api:ci                 # in CI, replace with registry/notes-api@sha256:DIGEST
          ports: [{containerPort: 8000}]
          env:
            - name: NOTES_API_KEY
              valueFrom:
                secretKeyRef: {name: notes-key, key: api-key}   # created outside Git
          securityContext:
            runAsNonRoot: true
            runAsUser: 10001
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: {drop: ["ALL"]}
            seccompProfile: {type: RuntimeDefault}
          resources:
            requests: {cpu: 50m, memory: 64Mi}
            limits: {cpu: 250m, memory: 128Mi}
          volumeMounts:
            - {name: tmp, mountPath: /tmp}    # SQLite file lives here
      volumes:
        - name: tmp
          emptyDir: {}
```

**Predict first.** The root filesystem is read-only. Where can the app write its database?

<details><summary>Check your prediction</summary>To <code>/tmp</code>, where an <code>emptyDir</code> is mounted. It is deleted with the pod, so this is fine for a demo and not for real data. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The key comes from a Secret that is not in Git.
2. The <code>securityContext</code> settings match what the policies ask for.
3. Requests tell the scheduler what to reserve; limits cap what the app can use.
4. No service account token is mounted, because the app does not need one.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
automountServiceAccountToken: false     # the app ___ calls the Kubernetes API
```
<details><summary>Check the blanks</summary><code>never</code></details>

### Test the policies with Conftest
Run Conftest from a container so there is nothing to install. Always check that a bad input fails.
```bash
# Good inputs must pass
docker run --rm -v "$PWD:/project" openpolicyagent/conftest test --parser dockerfile --policy policy Dockerfile
docker run --rm -v "$PWD:/project" openpolicyagent/conftest test --policy policy k8s/deployment.yaml
# Make a bad copy on purpose: remove the USER line
grep -v '^USER' Dockerfile > Dockerfile.bad
docker run --rm -v "$PWD:/project" openpolicyagent/conftest test --parser dockerfile --policy policy Dockerfile.bad
echo "exit: $?"          # expect 1 and the message about USER
rm Dockerfile.bad
```

**Predict first.** Why make a bad copy of the Dockerfile?

<details><summary>Check your prediction</summary>To prove the policy can fail. A policy that passes everything looks the same as a good one until you test it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Conftest runs from a container, so there is nothing to install.
2. <code>--parser dockerfile</code> is needed because a Dockerfile is not YAML.
3. <code>grep -v &#x27;^USER&#x27;</code> removes the line starting with USER.
4. The last scan should exit 1 with the USER message.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm -v "$PWD:/project" openpolicyagent/conf___ test --parser dockerfile --policy policy Dockerfile
```
<details><summary>Check the blanks</summary><code>test</code></details>

### An AI review helper that stays advisory
This script gathers scanner output, hides anything secret-shaped, and writes a prompt. Sending it to a local model is optional. Model name and API details: check the Ollama docs.
```python
# tools/ai_review.py - builds a review prompt from scan results; the output is advice, never a gate
import json, re, sys, pathlib, urllib.request

SECRET_SHAPES = re.compile(r"(ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|[A-Fa-f0-9]{32,})")

def scrub(text: str) -> str:
    return SECRET_SHAPES.sub("[REDACTED]", text)

def grype_summary(path):
    data = json.load(open(path))
    rows = []
    for m in data.get("matches", [])[:40]:                  # cap the size of the prompt
        v, a = m["vulnerability"], m["artifact"]
        rows.append(f'{v["id"]} {v["severity"]} {a["name"]} {a["version"]} fix={v.get("fix", {}).get("versions")}')
    return "\n".join(rows) or "no matches"

def main(grype_json, zap_txt, out="evidence/ai-review-prompt.md"):
    body = (
        "You are reviewing security scan output for a small Flask API I own.\n"
        "Group duplicates, rank by real risk, and suggest the smallest fix for each. "
        "Say when something is probably a false positive. Do not invent package names.\n\n"
        "## Grype findings\n" + scrub(grype_summary(grype_json)) +
        "\n\n## ZAP baseline notes\n" + scrub(pathlib.Path(zap_txt).read_text()[:4000])
    )
    pathlib.Path(out).write_text(body)
    print("wrote", out)
    if "--local-model" in sys.argv:                          # optional: local Ollama, nothing leaves your laptop
        req = urllib.request.Request(
            "http://localhost:11434/api/generate",
            data=json.dumps({"model": "llama3.1", "prompt": body, "stream": False}).encode(),
            headers={"Content-Type": "application/json"},
        )
        answer = json.load(urllib.request.urlopen(req, timeout=300))["response"]
        pathlib.Path("evidence/ai-review.md").write_text("ADVISORY ONLY. A human must verify.\n\n" + answer)

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
```

**Predict first.** The AI says all findings are harmless. Does the pipeline pass?

<details><summary>Check your prediction</summary>The AI has no effect on it. Its text is saved as advice; the scanners' exit codes decide. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. <code>scrub</code> hides anything shaped like a key before it leaves your machine.
2. Only the first 40 findings are used, which limits the prompt's size.
3. The prompt asks for grouping, ranking and the smallest fix.
4. The answer is saved under the heading "ADVISORY ONLY".

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, re, sys, pathlib, urllib.request
```
<details><summary>Check the blanks</summary><code>json</code></details>

### The full GitHub Actions pipeline
One workflow, several jobs, each a gate. Action major versions move on, so check the docs for the newest tags before you copy this.
```yaml
# .github/workflows/secure-pipeline.yml
name: secure-pipeline
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read                         # default to least privilege

jobs:
  secrets:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: {fetch-depth: 0}           # full history, so old commits are scanned too
      - name: Gitleaks
        run: docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:latest git /repo --no-banner   # check the docs for your version's flags

  code:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with: {python-version: "3.12"}
      - run: pip install -r requirements.txt -r requirements-dev.txt semgrep pip-audit
      - run: pytest -q
      - run: semgrep scan --config p/ci --config p/python --error app/
      - run: pip-audit -r requirements.txt

  policy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: docker run --rm -v "$PWD:/project" openpolicyagent/conftest test --parser dockerfile --policy policy Dockerfile
      - run: docker run --rm -v "$PWD:/project" openpolicyagent/conftest test --policy policy k8s/deployment.yaml

  image:
    needs: [secrets, code, policy]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: docker build -t notes-api:ci .
      - name: SBOM and vulnerability gate
        run: |
          mkdir -p evidence && chmod 777 evidence
          curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
          curl -sSfL https://raw.githubusercontent.com/anchore/grype/main/install.sh | sh -s -- -b /usr/local/bin
          syft notes-api:ci -o cyclonedx-json=evidence/sbom.cdx.json
          grype sbom:evidence/sbom.cdx.json --fail-on high
      - name: DAST baseline on the container I just built
        run: |
          export NOTES_API_KEY="$(openssl rand -hex 16)"
          docker run -d --name notes -p 8000:8000 -e NOTES_API_KEY notes-api:ci
          sleep 5
          docker run --rm --network host -v "$PWD/evidence:/zap/wrk:rw" \
            ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://localhost:8000 -r zap.html -I
      - uses: actions/upload-artifact@v7
        if: always()
        with: {name: evidence, path: evidence/}

  sign:
    if: github.ref == 'refs/heads/main'
    needs: [image]
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
      id-token: write                    # lets the job request a keyless signing identity
    steps:
      - uses: actions/checkout@v7
      - uses: docker/login-action@v4
        with: {registry: ghcr.io, username: "${{ github.actor }}", password: "${{ secrets.GITHUB_TOKEN }}"}
      - uses: docker/build-push-action@v7
        id: build
        with: {context: ., push: true, tags: "ghcr.io/${{ github.repository }}:${{ github.sha }}"}
      - uses: sigstore/cosign-installer@v4
      - run: cosign sign --yes "ghcr.io/${{ github.repository }}@${{ steps.build.outputs.digest }}"
```

**Predict first.** A pull request passes all checks. Is an image signed and published?

<details><summary>Check your prediction</summary>Not yet. Publishing and signing belong to pushes on main, after the merge. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Each kind of check is its own job, so they run at the same time and fail separately.
2. The secret scan needs the full history.
3. The default permission is read only, and only the publishing job gets more.
4. Cosign signs the digest that the build step reported.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
contents: read                         # ___ to least privilege
```
<details><summary>Check the blanks</summary><code>default</code></details>

### Deploy to a local kind cluster and verify hardening
Use kind for a free local cluster. The Secret is created from a random value in your shell, not from a file in Git.
```bash
kind create cluster --name capstone
kind load docker-image notes-api:ci --name capstone          # no registry needed for local practice
kubectl create secret generic notes-key --from-literal=api-key="$(openssl rand -hex 16)"
kubectl apply -f k8s/deployment.yaml
kubectl rollout status deploy/notes-api --timeout=90s
# Prove the hardening took effect
kubectl get pod -l app=notes-api -o jsonpath='{.items[0].spec.containers[0].securityContext}{"\n"}'
kubectl exec deploy/notes-api -- id                           # expect uid=10001
kubectl exec deploy/notes-api -- sh -c 'touch /app/x' ; echo "exit: $?"   # read-only root fs, expect an error
```

**Predict first.** What should <code>touch /app/x</code> print?

<details><summary>Check your prediction</summary>An error, <code>Read-only file system</code>, and an exit code that is not 0. Here a failure is the proof. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>kind load</code> copies the image into the cluster, so no registry is needed.
2. The Secret is created with a random key.
3. <code>rollout status</code> waits up to 90 seconds.
4. <code>id</code> should show uid 10001, the user from the Dockerfile.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kind ___ cluster --name capstone
```
<details><summary>Check the blanks</summary><code>create</code></details>

### Require the checks with branch protection
A pipeline that can be bypassed is a suggestion. Make the jobs required status checks. Works on public repos on the free plan; private repos may need a paid plan. Check the GitHub docs for current fields.
```bash
cat > protection.json <<'EOF'
{
  "required_status_checks": {"strict": true, "contexts": ["secrets", "code", "policy", "image"]},
  "enforce_admins": true,
  "required_pull_request_reviews": {"required_approving_review_count": 1},
  "restrictions": null
}
EOF
gh api -X PUT repos/OWNER/notes-secure/branches/main/protection --input protection.json
rm protection.json
```

**Predict first.** The <code>image</code> job is renamed to <code>build-image</code>. What happens to new pull requests?

<details><summary>Check your prediction</summary>They wait forever for a check called <code>image</code>. The names here must match the job names. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>strict</code> needs the branch to be up to date before merging.
2. <code>enforce&#95;admins</code> applies the rules to you too.
3. One approval is required, so a solo project needs a second person or a lower number.
4. <code>gh api -X PUT</code> replaces the whole setting, so include everything you want to keep.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gh api -X PUT repos/OWNER/notes-secure/branches/main/protection --input protection.___
```
<details><summary>Check the blanks</summary><code>json</code></details>

### Collect evidence into one folder
Gather what the gates produced so the write-up can point at real files.
```bash
mkdir -p evidence
cosign verify --key cosign.pub --insecure-ignore-tlog=true "$DIGEST" > evidence/cosign-verify.json
docker run --rm -v "$PWD:/project" openpolicyagent/conftest test --parser dockerfile --policy policy Dockerfile > evidence/policy-dockerfile.txt
docker run --rm -v "$PWD:/project" openpolicyagent/conftest test --policy policy k8s/deployment.yaml > evidence/policy-k8s.txt
grype sbom:evidence/sbom.cdx.json -o json > evidence/grype.json
sha256sum evidence/* > evidence/SHA256SUMS       # fingerprints so the files can be checked later
ls -l evidence
```

**Predict first.** Why keep a log of a passing check?

<details><summary>Check your prediction</summary>Because "it passed" is a claim, and the file is the proof. Someone else can read it months later. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Each command sends its result to a named file.
2. <code>DIGEST</code> must still be set from the signing step.
3. The hashes let you show that files were not edited later.
4. The hash file is being written while it is read, so its own line in the list will not verify.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mkdir -p ___
```
<details><summary>Check the blanks</summary><code>evidence</code></details>

### Portfolio write-up template
Two pages, evidence first. Fill each heading with a short paragraph, a diagram or a log excerpt.
```markdown
# notes-secure: a secure pipeline for a small API
## Goal
One sentence: what you built and why it is a good test bed.
## Architecture
The mermaid or image diagram of the pipeline, one line per stage.
## Threat model to controls
Copy 4-5 rows from THREAT_MODEL.md and link each to a gate.
## A gate failing on purpose
Screenshot or log of the red run, the line that caused it, the fix commit.
## Supply chain evidence
SBOM size, Grype result, signature verification output (digest shown).
## DAST on my own app
What ZAP found, what you fixed, what you accepted and why.
## Where AI helped, and where a human decided
One example of a good suggestion and one you rejected.
## Limits and next steps
Honest list: passive DAST only, one app, one cluster. Next: admission policy, SLSA provenance.
```

**Predict first.** Why show a gate failing?

<details><summary>Check your prediction</summary>A green pipeline could be checking nothing. A red run, its cause and the fix prove the gate works. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Start with one sentence on what you built and why.
2. Link threats to the gates that catch them.
3. Show the digest and the verification output as evidence.
4. End with honest limits, which earn more trust than claiming it is finished.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Write the first line of "Portfolio write-up template": ___
```
<details><summary>Check the blanks</summary><code>key</code></details>

## Try it
### Lab 1: Skeleton, app and threat model
Goal: create the repo, a tested app and a threat model with at least six rows.
1. Run the skeleton example, then save `app/main.py`, `tests/test_app.py` and add an empty `app/__init__.py`.
2. Run `pytest -q` from the project folder.
3. Write `docs/THREAT_MODEL.md` from the example, then add one threat of your own.
4. Commit: `git add . && git commit -m "app and threat model"`.

**Verify:** `pytest -q` ends with `3 passed`, and `grep -c '^| T' docs/THREAT_MODEL.md` prints `10` or more.

### Lab 2: Secrets and code gates
Goal: watch the secret hook and Semgrep each fail on purpose, then pass.
1. Install pre-commit and the hook from the example, and run `pre-commit install`.
2. Create `leak.txt` with the fake token from the example and try to commit it.
3. Remove the file. Next, on a branch, change the insert in `add_note` to build SQL with an f-string, then run `semgrep scan --config p/ci --config p/python --error app/`.
4. Revert the change with `git checkout -- app/main.py` and run Semgrep and `pip-audit -r requirements.txt` again.

**Verify:** step 2 prints a Gitleaks finding naming `leak.txt` and the commit does not appear in `git log`; step 3 prints `exit` code 1 (`echo $?`); step 4 ends with exit code `0` for both tools.

### Lab 3: Build, SBOM, vulnerability gate and signature
Goal: produce a scanned, described and signed image you can verify.
1. Save the Dockerfile and build with `docker build -t notes-api:ci .`.
2. Create the SBOM with Syft and run Grype with `--fail-on high`. If it fails, update the base image tag or pinned package, rebuild, and rerun.
3. Start the local registry, push, and sign the digest with a local Cosign key pair.
4. Generate a second key pair in another folder and try to verify the same digest with the wrong `cosign.pub`.

**Verify:** `ls evidence/sbom.cdx.json` exists, `grype sbom:evidence/sbom.cdx.json --fail-on high; echo $?` prints `0`, `cosign verify` with the right key prints JSON and exits 0, and the wrong key fails with a message containing `no matching signatures`.

### Lab 4: DAST and policy as code
Goal: scan your own running container and make policies refuse a bad Dockerfile.
1. Start the container with a random `NOTES_API_KEY` and run the ZAP baseline from the example.
2. Open `evidence/zap.html`, list each warning and decide: fix, accept with a reason, or false positive. Fix at least one if any appear.
3. Save both Rego files, run Conftest on the real Dockerfile and manifest, then on a copy with the `USER` line removed.
4. Restore good files and rerun until both pass.

**Verify:** `zap-baseline.py` ends with a summary line such as `FAIL-NEW: 0` and exit code 0 or 2; Conftest on the bad Dockerfile exits `1` and prints `no USER instruction`; the good files print `0 failures`.

### Lab 5: Project, the whole pipeline, then the write-up
Goal: run everything in GitHub Actions, break it on purpose, protect the branch and publish your write-up.
1. Create a public GitHub repository, add the workflow, push `main`, and open the Actions tab to see all jobs.
2. On a branch, add a fake token to a file, push, open a pull request and watch the `secrets` job fail. Remove it and push again.
3. Protect `main` with the required checks example and confirm you cannot merge the red pull request.
4. Deploy to kind with the manifest, run the hardening checks, then run `tools/ai_review.py` on your Grype and ZAP output and read the note critically. Fix one thing it suggested, and reject one thing with a written reason.
5. Fill the portfolio template with screenshots, logs and the `evidence/` list.

**Verify:** the failing pull request shows the `secrets` check in red and the merge button is blocked; on `main` the `sign` job is green and `cosign verify ghcr.io/OWNER/notes-secure@sha256:DIGEST --certificate-identity-regexp 'https://github.com/OWNER/notes-secure/.*' --certificate-oidc-issuer https://token.actions.githubusercontent.com` prints JSON; `kubectl exec deploy/notes-api -- id` prints `uid=10001`.

## Common mistakes
- **Pipeline is green but vulnerable images still ship** — the scanner exit code is ignored or `|| true` is added → remove the bypass, use `--fail-on high`, and make later jobs depend on the scan job with `needs`.
- **Scan and deploy use different images** — the build ran twice, or deploy pulls `:latest` → build once, reference the digest, and sign that digest.
- **`cosign verify` says no signature found** — you signed a tag in a different repository, or the digest changed after a rebuild → resolve the digest from the registry and sign and verify the same value.
- **Signing works but nothing checks it** — verification was never added → add `cosign verify` to the pipeline and an admission policy in the cluster.
- **ZAP cannot reach the app** — container not ready or wrong network mode → wait with a health check loop, and use `--network host` on Linux or a shared Docker network.
- **ZAP cannot write the report** — the mounted folder is not writable by the ZAP container user → create a dedicated reports folder and allow write access (`chmod 777 evidence`), or check the ZAP docs for the current user setup.
- **Gitleaks passes in CI but a secret was in history** — shallow checkout hides old commits → use `fetch-depth: 0`.
- **Pod stays `CreateContainerConfigError`** — `runAsNonRoot` is set but the image user is a name, not a number, or the Secret is missing → set a numeric `USER 10001` and create `notes-key` first.
- **Pod crashes with a read-only filesystem error** — the app writes to a path under the root filesystem → mount an `emptyDir` at the writable path such as `/tmp`.
- **Conftest passes a Dockerfile that has no `USER`** — the parser was not applied or the policy package name does not match → pass `--parser dockerfile` and keep `package main`, then test with a failing input.
- **Rego policy errors on syntax** — the policy uses older `deny[msg]` style with a newer Conftest, or the other way round → follow the docs for your version and keep a failing test input.
- **Branch protection API returns 403 or 404** — private repo on a free plan, or the check names do not match job names → use a public repo or a suitable plan, and copy the job names exactly.
- **AI review says everything is fine** — the prompt held too little context, or the model hallucinated → cap the input, ask for reasons, rerun the scanners, and never treat the note as approval.
- **Findings argued over again every week** — exceptions are verbal → record each in a file with owner, reason and expiry date.

## Security notes
- Scan only what you own. DAST here targets your own container on localhost or a throwaway CI runner, never a third-party or shared host.
- No live secrets anywhere: the tests use fake keys, local keys are generated with `openssl rand`, and `cosign.key` is in `.gitignore`. If a real credential ever lands in Git, revoke and rotate it first, then clean history.
- Least privilege in CI: set `permissions: contents: read` at the top, and grant `packages: write` and `id-token: write` only to the signing job.
- Pin and review third-party actions. Prefer a full commit SHA for high-trust workflows, and let Dependabot propose updates to action versions.
- Do not let the pipeline's evidence leak data: reports and the AI prompt can contain paths, hostnames and code. Scrub, and keep private code off unapproved external AI services; prefer a local model.
- Treat AI output as untrusted input. It can invent dependency names and propose changes that quiet a scanner without fixing the cause. Re-scan, run tests, and have a human approve.
- Signatures prove origin, not safety. A signed image can still contain a vulnerable library, so the vulnerability gate and the signature check both stay.
- Harden the runtime: non-root numeric user, `allowPrivilegeEscalation: false`, dropped capabilities, seccomp `RuntimeDefault`, read-only root filesystem, resource limits, and no mounted service account token you do not need.
- Exceptions need an owner and an expiry date. A permanent "temporary" exception is a hole.
- Keep admission-time enforcement on your roadmap. A CI policy can be skipped by someone who deploys by hand; a cluster policy cannot.

## Interview questions
**Q:** Walk me through a secure pipeline for a small containerised app.
**A:** Threat model first, then secret scan and SAST and dependency scan on every pull request, build once, SBOM and vulnerability gate, DAST against the running container, policy checks, signing by digest, and verified deploy. Each stage has a clear failing condition.

**Q:** What is the difference between SAST, SCA and DAST?
**A:** SAST reads your source for dangerous patterns, SCA checks your dependencies against known vulnerabilities, and DAST tests a running app from outside. They find different problems, so you use all three.

**Q:** Why build the image only once?
**A:** The scan, SBOM, signature and deployment must describe the same artifact. Referencing the digest guarantees that what you tested is what runs.

**Q:** What is an SBOM and what do you do with it?
**A:** It is a machine-readable list of the packages in an image. You scan it for vulnerabilities and use it to answer "are we affected?" quickly when a new CVE appears.

**Q:** Why does signing an image not make it safe?
**A:** A signature proves who built it and that it has not changed, not that it is free of flaws. You still need scanning, and you still need a check that verifies the signature before running.

**Q:** What does keyless signing with Cosign mean?
**A:** The CI job gets a short-lived identity token from the platform and receives a short-lived certificate tied to that identity. There is no long-lived private key to steal, and verification checks the identity and issuer.

**Q:** A teammate sets `continue-on-error: true` on the scanner step because it is annoying. What do you say?
**A:** That turns a gate into a report and hides real failures. Fix or triage the findings, and if an exception is needed, record it with an owner and an expiry date.

**Q:** Why is ZAP baseline safe to run in CI?
**A:** It crawls and applies passive rules only, so it observes responses without sending attack payloads. Even so, it should only target an app you own.

**Q:** How does policy as code differ from a code review checklist?
**A:** A policy is enforced by a machine every time, with a message that explains the fix. A checklist depends on a person remembering it.

**Q:** How would you use AI in this pipeline safely?
**A:** As an advisor that summarises and ranks findings and drafts patches. Secrets are scrubbed, ideally a local model is used, and a human re-runs scanners and tests before approving.

**Q:** Your Grype gate fails on a CVE that has no fix yet. What now?
**A:** Check reachability and exposure, consider a different base image or package, and if you must proceed, add a documented exception with an expiry. Track it, do not hide it.

**Q:** The pod fails with `CreateContainerConfigError` after you set `runAsNonRoot: true`. Why?
**A:** Kubernetes cannot verify the image user is non-root, often because the Dockerfile uses a username instead of a numeric UID. Set `USER 10001` and `runAsUser: 10001`.

**Q:** How do you stop developers skipping the pipeline?
**A:** Mark the jobs as required status checks on a protected branch, require reviews, apply the rules to admins, and enforce policy again at cluster admission.

**Q:** What would you show a hiring manager from this project?
**A:** A failing run and a fixed run for each gate, the threat model table mapped to controls, the signature verification output with the digest, and an honest list of limits and next steps.

## Quiz
### Which command makes Grype fail the pipeline when it finds a high-severity vulnerability?
- [ ] `grype notes-api:ci -o json`
- [x] `grype sbom:evidence/sbom.cdx.json --fail-on high`
- [ ] `grype db update`
- [ ] `grype notes-api:ci --quiet`
> `--fail-on high` makes Grype exit non-zero at that severity, which is what turns a report into a gate.

### Why should you sign the image digest instead of a tag?
- [ ] Tags are not allowed by Cosign
- [ ] Digests are shorter to type
- [x] A tag can be moved to other content, but a digest identifies exact content
- [ ] Signing a tag deletes the old image
> A digest is a fingerprint of the content, so a signature on it cannot silently apply to a different image.

### What does a ZAP baseline scan do?
- [ ] Sends exploit payloads to find injection bugs
- [x] Spiders the target and runs passive checks only
- [ ] Reads your source code for dangerous patterns
- [ ] Lists the packages in your container image
> Baseline mode crawls and applies passive rules, so it observes responses without attacking, and it is for apps you own.

### Which Gitleaks setup best protects against a leaked token?
- [ ] A pre-commit hook only
- [ ] A CI scan of only the latest commit
- [x] A pre-commit hook plus a CI scan with full history
- [ ] A comment in the README asking people not to commit secrets
> The hook gives fast local feedback and CI is the check nobody can skip, and full history catches old commits.

### In the capstone, what is the role of the AI review step?
- [ ] It approves merges when scanners are green
- [x] It advises by summarising and ranking findings, and a human decides
- [ ] It replaces Semgrep and Grype
- [ ] It signs the image
> AI output is untrusted advice; the scanners re-check, tests prove behaviour and a human approves.

### Why does the Dockerfile use `USER 10001` rather than a username?
- [ ] Usernames are not supported in Docker
- [ ] Numeric users run faster
- [x] Kubernetes can verify a numeric UID is non-root when `runAsNonRoot` is set
- [ ] It removes the need for a securityContext
> `runAsNonRoot` is checked against a numeric UID, so a name the kubelet cannot resolve may block the pod.

### What exit code does a ZAP baseline run return when it finds warnings only?
- [ ] 0
- [ ] 1
- [x] 2
- [ ] 137
> ZAP uses 0 for clean, 1 for failures and 2 for warnings, so you decide which of them should fail your build.

### What does `fetch-depth: 0` do in the checkout step before Gitleaks?
- [ ] Skips checking out any files
- [x] Fetches the full Git history so older commits can be scanned
- [ ] Fetches only the latest commit
- [ ] Disables the cache
> A shallow checkout hides old commits, and a secret committed earlier would never be scanned.

### Which statement about a signed image is correct?
- [ ] A signed image is guaranteed free of vulnerabilities
- [ ] Signing replaces the SBOM
- [x] A signature shows origin and integrity but not absence of flaws, so scanning still matters
- [ ] A signature is only useful if the image is large
> Provenance and vulnerability status are separate questions, and the pipeline needs both answers.

### What makes a policy file a useful gate in CI?
- [ ] It is written in a long document
- [ ] It runs only on the developer laptop
- [x] It is checked by a machine on every change and fails with a clear message
- [ ] It is reviewed once per year
> Policy as code is repeatable and explains the rule and fix at the moment of failure.

### Where should the API key for the Kubernetes pod come from?
- [ ] A default value inside `main.py`
- [ ] A value committed in `deployment.yaml`
- [x] A Secret created outside Git and referenced with `secretKeyRef`
- [ ] The Docker image label
> The key must never be in Git or the image; the manifest only references a Secret that is created separately.

### Recall (Supply Chain): what does an SBOM list?
- [x] Components in the software
- [ ] Employees
- [ ] Servers
- [ ] Costs
> It lists components.

### Recall (DAST): which systems may you scan?
- [ ] Any public site
- [ ] Any competitor
- [x] Only those you own or have permission for
- [ ] Any school
> Always have permission.

### Recall (Policy as Code): what is audit-first mode?
- [ ] Delete policies
- [ ] Disable scans
- [ ] Skip tests
- [x] Report violations before blocking
> Audit then enforce.

## Cheat sheet
| Command / term | What it does |
|---|---|
| STRIDE | Six threat categories used to walk each part of a data flow |
| `pre-commit install` | Activates Git hooks, including the Gitleaks hook |
| `gitleaks git -v .` | Scans Git history for secrets |
| `semgrep scan --config p/ci --error .` | SAST scan that exits non-zero on findings |
| `pip-audit -r requirements.txt` | SCA check of Python dependencies |
| `docker build -t notes-api:ci .` | Builds the single image used by every later step |
| `syft IMG -o cyclonedx-json=f.json` | Writes an SBOM |
| `grype sbom:f.json --fail-on high` | Vulnerability gate at high severity |
| `grype ... --only-fixed` | Shows only findings that have a fix |
| `trivy image --exit-code 1 IMG` | Alternative image scan that fails the build |
| `cosign generate-key-pair` | Creates a local key pair for practice signing |
| `cosign sign --yes --key cosign.key DIGEST` | Signs the image digest with a local key |
| `cosign verify --key cosign.pub DIGEST` | Checks the signature before trusting the image |
| Keyless signing | CI identity token instead of a stored private key |
| `zap-baseline.py -t URL -r zap.html` | Passive ZAP scan of a target you own |
| ZAP exit codes | 0 clean, 1 failures, 2 warnings |
| `conftest test --policy policy FILE` | Checks a file against Rego policies |
| `--parser dockerfile` | Lets Conftest read a Dockerfile as data |
| `deny contains msg if { ... }` | Rego rule that fails with a message |
| `runAsNonRoot: true` | Pod refuses to run as root |
| `allowPrivilegeEscalation: false` | Blocks gaining more privileges in the container |
| `capabilities: drop: ["ALL"]` | Removes Linux capabilities from the container |
| `readOnlyRootFilesystem: true` | Makes the container filesystem read-only |
| `kind create cluster --name capstone` | Starts a free local Kubernetes cluster |
| `kubectl exec deploy/X -- id` | Confirms the running user inside the pod |
| Required status check | Branch rule that blocks merge when a job fails |
| Evidence folder | SBOM, scan reports, signature output and AI note kept for the write-up |
| AI review step | Advisory summary of findings; a human approves |

## Go deeper
- DevSecOps Zero to Hero (P04, 9-hour video course) — SAST, DAST and SCA in a full pipeline, and the shift-left idea.
- Full-stack AI, Docker, Kubernetes and CI/CD video course — end-to-end pipeline structure and deployment flow.
- DevSecOps 5 security incident labs (video) — how weak gates and ignored scans cause real incidents.
- Vulnerable Docker image passed CI/CD (video, DevSecOps series) — why `exit-code` decides whether a scanner is a gate.
- Secure GitOps tasks 1-5 (TryHackMe walkthrough video) — securityContext hardening and GitOps challenges.
- DevSecOps Masterclass 2026 playlist titles — the topic list this capstone follows: threat modeling, SBOM, DAST, policy as code, Cosign and AI in security.
- OWASP ZAP docs — https://www.zaproxy.org/docs/
- Sigstore Cosign docs — https://docs.sigstore.dev/
- Open Policy Agent and Conftest docs — https://www.openpolicyagent.org/docs/ and https://www.conftest.dev/
- Kubernetes security context docs — https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
- GitHub Actions docs — https://docs.github.com/actions
