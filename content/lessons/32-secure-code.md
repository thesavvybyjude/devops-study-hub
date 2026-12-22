---
id: secure-code
title: Secure Coding, SAST & SCA
group: DevSecOps Track
order: 32
level: intermediate
time: 9h
summary: Find and fix security bugs in your own code and your dependencies, from the editor to the pipeline gate, and use AI to speed up triage while a human approves every fix.
clear: true
---
## Overview
Secure coding means writing code so that bad input, a stolen token or a careless teammate cannot turn a small bug into a breach. Most real breaches are not clever. They are a hardcoded key, a string glued into an SQL query, a debug flag left on, or a library with a known flaw that nobody upgraded. Static tools can find most of these before the code ever runs.

This lesson covers the tools that read your code and your dependency list. **SAST** (static application security testing) reads your source. **SCA** (software composition analysis) checks the libraries you pull in against public vulnerability databases. **DAST** attacks a running app from outside, and we place it next to the other two so you know which question each answers. You will meet SonarLint and the Snyk plugin in the editor, Semgrep as a fast rule engine, and SonarQube as the server that turns findings into a pass or fail **quality gate**.

In the pipeline, this sits at the "code" and "build" stages: the editor catches bugs while you type, the pull request runs Semgrep and a dependency scan, and the main branch is protected by a quality gate. You will take a deliberately vulnerable Flask API, scan it, and fix it one issue at a time, with a test for each fix. You will also see where AI genuinely helps (explaining findings, ranking them, drafting a patch) and where it must not be trusted without review. Everything here is defensive: you fix code you own.

After this lesson you can run SAST, SCA and secret checks locally and in CI, read a finding and decide if it is real, make a quality gate block a bad merge, and review an AI-suggested fix like a careful engineer.

**You will be able to:**
- Treat all input as untrusted and fix the classic flaws.
- Tell SAST, DAST and SCA apart and read their findings.
- Write Semgrep rules and set quality gates that can fail the build.
- Spot dependency-name traps and use AI as an assistant, not a judge.

**Before you start:** You know Git and CI ([CI/CD](#cicd)), basic Python or web APIs ([Scripting](#scripting)) and the scanner families ([DevSecOps](#devsecops)).

## Why it matters
**Before:** a developer ships a login endpoint that builds SQL with string concatenation, keeps the signing key in the source, and runs Flask with `debug=True`. Security finds out from a penetration test two months later. Fixing it now means reopening a feature everyone thought was finished, and the key has been in Git history the whole time.

**After:** the editor underlines the SQL line the moment it is typed. If it is missed, the pull request fails a Semgrep check, a dependency scan flags an old library, and the SonarQube gate refuses the merge until security rating A is restored. The fix costs five minutes, and the key never reaches Git.

**Real-world example:** the 2021 Log4Shell flaw sat in a logging library buried several layers down in thousands of Java products. Teams with SCA and an SBOM could answer "are we affected?" within hours by searching their dependency data. Teams without them spent days reading build files by hand.

## Diagram
```mermaid
flowchart LR
    DEV[Developer] --> IDE[SonarLint in editor]
    IDE --> PR[Pull request]
    PR --> SEM[Semgrep SAST]
    PR --> SCA[SCA scan]
    PR --> SEC[Secret scan]
    SEM --> SQ[SonarQube analysis]
    SCA --> SQ
    SEC --> SQ
    SQ --> GATE{Quality gate}
    GATE -->|pass| MERGE[Merge and deploy]
    GATE -->|fail| FIX[Fix with human review]
    FIX --> PR
    SQ -.-> AI[AI triage helper]
    AI -.-> FIX
```

## Core concepts
### Secure coding starts with untrusted input
Think of a restaurant kitchen: the chef checks every delivery before it goes into the pot, because one bad ingredient spoils the dish. In code, anything that comes from outside your process is a delivery: query strings, JSON bodies, headers, cookies, uploaded files, even data from your own database that a user once typed.

Four habits cover most of the ground. **Validate** input against what you expect (type, length, allowed values). **Parameterize** when you hand data to an interpreter such as SQL, a shell or a template, so data can never be read as commands. **Encode** output for where it lands (HTML, URLs). **Fail closed** with a generic error instead of a stack trace.

Tiny example: `WHERE id = ?` with the value passed separately is safe; `"... WHERE id = " + user_value` is not. The rest of this lesson is tooling that spots places where you forgot these four habits.

<!-- simple: Treat every delivery to the kitchen as unchecked until you check it. Input is the same. -->
<!-- deep: Validate, encode and parameterise; never build commands or queries from raw input. -->

### SAST vs DAST vs SCA
Three scanners, three different questions. **SAST** reads source code without running it and asks "does this code contain a dangerous pattern?" **SCA** reads your dependency manifests and lock files and asks "does any library I use have a known CVE?" **DAST** sends requests to a running app and asks "does it misbehave when poked from outside?"

An analogy: SAST is a proofreader reading your manuscript, SCA is checking every quoted source against a recall list, and DAST is a test reader trying the finished book and seeing what breaks.

| Scanner | Needs | Finds | Misses |
|---|---|---|---|
| SAST | Source code | Injection patterns, hardcoded secrets, weak crypto | Issues that only exist at runtime or in config |
| SCA | Manifest or lock file | Known CVEs in direct and transitive libraries | Bugs in your own code |
| DAST | A running app | Missing headers, exposed endpoints, runtime behaviour | Exact line of code, hidden paths |

No single scanner is enough. Use all three at different stages.

<!-- simple: SAST reads code, DAST pokes the running app, SCA checks libraries. -->
<!-- deep: Each answers a different question at a different time. -->

### Feedback in the editor with SonarLint and Snyk
The cheapest bug is the one fixed before the commit. **SonarLint** is a free plugin for VS Code and JetBrains IDEs that analyses the file you are editing and underlines issues with an explanation and a fix hint. It works offline for many languages. In connected mode it pulls the same rules and quality profile as your team's SonarQube server, so the editor and the pipeline agree.

The **Snyk** extension does a similar job for dependencies and code: it flags a vulnerable package in `package.json` or `requirements.txt` and can suggest a safe version. The free tier covers individuals and small teams, with monthly test limits.

Editor tools are advice, not enforcement, because a developer can ignore them. They shorten the loop; the pipeline is still the gate.

<!-- simple: Editor plugins find mistakes before you commit. -->
<!-- deep: SonarLint and Snyk give instant feedback in the IDE. -->

### Reading a finding: bug, vulnerability, hotspot, smell
Scanners speak a few words that sound alike. In SonarQube a **bug** is code likely to behave wrongly. A **vulnerability** is code an attacker can likely abuse. A **security hotspot** is security-sensitive code that needs a human to look, because it may or may not be a problem. A **code smell** hurts maintainability.

Hotspots are the interesting one. Using `random.random()` to make a session token is a hotspot: fine for shuffling a playlist, wrong for a secret. A reviewer opens it, decides, and marks it **Safe** or fixes it.

Every finding has a rule id, a severity, a file and line, and a "why is this a problem" page. Always read the explanation. A false positive is a finding that is not real in your context; mark it with a reason so nobody argues about it twice.

<!-- simple: Scanner words sound alike but mean different things. -->
<!-- deep: Bug, vulnerability, security hotspot and smell differ in severity and action. -->

### Semgrep: rules that look like your code
Semgrep matches code patterns instead of text. A rule is a short YAML file whose pattern looks like the code it hunts, with `$X` as a wildcard. It needs no server, scans in seconds, and ships with large community rule packs (`p/ci`, `p/owasp-top-ten`, language packs).

Analogy: grep that understands syntax. Searching for `execute("..." + x)` with grep misses a line break or a renamed variable; Semgrep still sees the same structure.

Typical use: run a curated pack in CI with `--error` so any finding fails the job, then add your own rule when you find a mistake your team keeps making, such as calling a banned helper function. Treat custom rules as code: review them and add test cases.

<!-- simple: Semgrep rules look like the code they find. -->
<!-- deep: Pattern YAML with metavariables and messages, run locally or in CI. -->

### SCA, CVEs and transitive dependencies
Your app is mostly other people's code. A direct dependency is one you list; a **transitive** one is pulled in by those. A flaw can live three levels down in something you never chose.

SCA tools build the full dependency tree and match each name and version against vulnerability databases. A **CVE** is the public id of a flaw; **CVSS** scores its severity from 0 to 10; **NVD** is the US database with details. OSV and the GitHub Advisory Database cover open-source ecosystems.

Not every high score matters equally: ask whether the vulnerable function is reachable in your code, whether a fixed version exists, and whether the app is internet facing. Keep lock files committed so scans and builds see the same versions, and let Dependabot or Renovate open upgrade PRs.

<!-- simple: Most of your code is libraries, including libraries of libraries. -->
<!-- deep: Direct versus transitive dependencies, CVEs and lockfiles. -->

### SonarQube and quality gates
**SonarQube** is a server that stores analysis history for each project and rates it: security, reliability and maintainability from A (best) to E, plus coverage and duplication. Community Build is free and self-hosted, a good fit for a 16 GB laptop in Docker.

A **quality gate** is a set of pass or fail conditions evaluated after each analysis, for example "security rating on new code is A" and "all new hotspots reviewed". The default "Sonar way" gate judges **new code** only, so old problems do not block today's work but nothing new gets worse. That is the "clean as you code" idea.

The gate is a decision, not a dashboard. It only protects you when something downstream reads the result.

<!-- simple: A quality gate is the pass or fail rule for a project. -->
<!-- deep: Conditions on new code: no new vulnerabilities, coverage, duplication. -->

### Enforcement: the gate must be able to say no
A scanner that reports and a pipeline that ignores the report is theatre. A classic failure: SonarQube finds a hardcoded secret and an unsafe shell call, but the deploy job runs anyway because no step checked the gate.

Enforcement has three parts. The CI job waits for the gate result and fails on **failed**. The branch ruleset marks that job as a **required status check**, so a failed gate blocks the merge button. And there is a clear way out: a documented exception with an owner and an expiry date, not a quiet `continue-on-error: true`.

Tune thresholds to be strict on new code and realistic on old code, or the team will learn to ignore a gate that is always red.

<!-- simple: A scanner is only useful if the pipeline obeys it. -->
<!-- deep: Fail the build on threshold, protect the branch, forbid ignoring results. -->

### Fixing a vulnerable API step by step
Learning to fix beats learning to find. Take a small Flask API with these classic flaws: SQL built from strings, a shell command from user input, a secret key in the source, plain-text passwords, debug mode on, and an endpoint that returns any user's record to any caller.

Fix one flaw per commit, in this order: (1) parameterize the query, (2) replace the shell call with a library call or a strict allow-list, (3) move the secret to the environment, (4) hash passwords with a slow, salted algorithm, (5) turn debug off and return generic errors, (6) check that the caller owns the record. Each commit gets a small test that fails before the fix and passes after, then rescan.

Small commits make review easy and make it obvious which change cleared which finding.

<!-- simple: Fixing teaches more than finding. -->
<!-- deep: Parameterised queries, input validation, safe defaults and tests for each flaw. -->

### Supply chain traps in dependency names
Attackers do not always break your code; sometimes they get yours to install theirs. **Typosquatting** registers a package with a name one letter off a popular one. **Dependency confusion** happens when a build can see both a private and a public package index and a public package with the same name and a higher version wins.

Defences are cheap. Use a single trusted registry or proxy for installs and avoid `--extra-index-url` for private names. Reserve your internal package names on public registries. Pin versions and hashes (`pip install --require-hashes`, lock files, `npm ci`). Disable install scripts where you can (`npm ci --ignore-scripts`). Review any new dependency like new code: who maintains it, how old is it, does it do more than its name says?

<!-- simple: Attackers sometimes get you to install their code by name. -->
<!-- deep: Typosquatting, dependency confusion; verify names and pin versions. -->

### Where AI helps, and where it needs a human
AI is a strong assistant in this workflow and a poor judge. Good uses: **explain** a finding in plain language, **triage** a pile of results by exploitability and context, **draft** a patch and a regression test, and **write** a custom Semgrep rule from an example. Vendors ship this built in: SonarQube AI CodeFix, Snyk's AI fix suggestions, GitHub Copilot Autofix and Semgrep Assistant all propose a patch that a person approves.

Limits matter. AI-written code often copies insecure snippets from public repos or suggests outdated libraries, so the code AI produces needs the same scanning as any other. A suggested fix can silence the scanner without removing the risk. It may also invent a package name that does not exist, an opening for typosquatters.

The rule of the AI-native engineer: the model proposes, the scanner re-checks, the test proves behaviour, and a human approves. Never paste secrets or private source into a tool your organisation has not approved.

<!-- simple: AI is a good assistant for explaining findings and a poor judge of them. -->
<!-- deep: Use it to explain and draft fixes; review and test every change yourself. -->

### Validate at the boundary: schemas for input and checks for uploads
Every value that crosses into your program from outside is untrusted: form fields, JSON bodies, query strings, headers and files. Check it once, at the edge, against a **schema** that says which fields exist, what type each has and what range is allowed, and reject anything else before it reaches business logic or a query. Libraries do this for you (Zod in TypeScript, Pydantic in Python), but the idea is small: define the shape, parse, and return clear errors. Two details matter. Reject **unknown fields**, because accepting whatever the client sends is how a user sets `is_admin` on their own account (mass assignment). And treat validation as one layer: it limits damage, while parameterised queries and output encoding still stop injection and cross-site scripting.

Uploads need their own checks because a file is code-shaped input. Allow only the types you expect, by extension and by the file's real first bytes (its "magic bytes"), because a name is easy to fake. Cap the size, store the file under a random name you generate (never the client's name or path), keep it outside the web root, and serve it with a safe content type. Scan it where you can. None of this replaces the others; each layer catches what the previous one missed.

- **Schema:** fields, types and ranges, checked at the edge.
- **Unknown fields:** reject them to stop mass assignment.
- **Uploads:** allow-list type, check content and size, store under a random name.
- **Layers:** validation does not replace parameterised queries or output encoding.

<!-- simple: Check every outside value against a strict shape. -->
<!-- deep: Schemas reject unknown fields; uploads need type, content, size and storage checks; layers still apply. -->

## Commands and examples
### Run SonarQube locally in Docker
Start the free Community Build on your machine; it needs a kernel setting and about 2 to 4 GB of RAM.
```bash
# SonarQube embeds a search engine that needs a larger mmap limit
sudo sysctl -w vm.max_map_count=524288
# Named volumes keep your projects and rules between restarts
docker run -d --name sonarqube -p 9000:9000 \
  -v sonar_data:/opt/sonarqube/data \
  -v sonar_logs:/opt/sonarqube/logs \
  sonarqube:community
# Wait 1-2 minutes, then check it is ready
curl -s http://localhost:9000/api/system/status   # {"status":"UP",...}
# Open http://localhost:9000  login admin / admin, then change the password
```

**Predict first.** The container starts, but the page does not load for a minute. Is it broken?

<details><summary>Check your prediction</summary>Probably not. SonarQube starts a search engine and a database first. Wait until the status call returns <code>&quot;status&quot;:&quot;UP&quot;</code>. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>sysctl -w vm.max&#95;map&#95;count</code> raises a kernel limit the search engine needs. It resets at reboot.
2. Two named volumes keep projects and logs when the container is replaced.
3. Change the default <code>admin</code> password at first login.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ___ -w vm.max_map_count=524288
```
<details><summary>Check the blanks</summary><code>sysctl</code></details>

### A deliberately vulnerable Flask API
This is the training target for the lab. Run it only on your own machine, never expose it. Every flaw here is one a scanner should flag.
```python
# app_bad.py - DO NOT DEPLOY. Training code with known flaws.
import sqlite3, subprocess
from flask import Flask, request, jsonify

app = Flask(__name__)
app.config["SECRET_KEY"] = "super-secret-123"        # flaw 1: secret in source

def db():
    return sqlite3.connect("users.db")

@app.route("/user")
def get_user():
    uid = request.args.get("id")
    # flaw 2: SQL built from a string
    row = db().execute("SELECT id, name, email FROM users WHERE id = " + uid).fetchone()
    return jsonify(row)

@app.route("/ping")
def ping():
    host = request.args.get("host")
    # flaw 3: user input goes to a shell
    out = subprocess.run("ping -c 1 " + host, shell=True, capture_output=True, text=True)
    return out.stdout

@app.route("/register", methods=["POST"])
def register():
    d = request.get_json()
    # flaw 4: password stored in plain text
    db().execute("INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
                 (d["name"], d["email"], d["password"]))
    return "ok"

if __name__ == "__main__":
    app.run(host="0.0.0.0", debug=True)              # flaw 5: debug on, open to the network
```

**Predict first.** Which flaw lets someone read every user, and which lets them run commands on the server?

<details><summary>Check your prediction</summary>Flaw 2, SQL built by joining strings, exposes the data. Flaw 3, user input passed to a shell, runs commands. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. <code>&quot;... WHERE id = &quot; + uid</code> puts whatever the visitor typed into the SQL.
2. <code>shell=True</code> means the shell interprets characters such as <code>;</code> in the host value.
3. The register route uses placeholders correctly but saves the password as plain text.
4. <code>debug=True</code> on <code>0.0.0.0</code> shows error details to anyone on the network. Keep this file on your own machine.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, subprocess
```
<details><summary>Check the blanks</summary><code>sqlite3</code></details>

### Scan a project with SonarQube
Create a project and a token in the UI (My Account, Security), keep the token in an env var, then scan with the official scanner image.
```ini
# sonar-project.properties  (exact filename, in the project root)
sonar.projectKey=vuln-api
sonar.projectName=Vulnerable API
sonar.sources=.
sonar.exclusions=.venv/**,tests/**
sonar.python.version=3.12
```
```bash
export SONAR_TOKEN=paste-your-token-here        # never commit this
# --network host lets the container reach localhost:9000 on Linux
docker run --rm --network host \
  -e SONAR_HOST_URL=http://localhost:9000 \
  -e SONAR_TOKEN \
  -v "$PWD:/usr/src" \
  sonarsource/sonar-scanner-cli
# Results appear at http://localhost:9000/dashboard?id=vuln-api
```

**Predict first.** Why is it <code>-e SONAR&#95;TOKEN</code> with no value after it?

<details><summary>Check your prediction</summary>Docker copies the value from your shell, so the token does not appear in the command. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>sonar.projectKey</code> is the project's ID on the server, and the file must have exactly this name.
2. <code>sonar.exclusions</code> skips the virtual environment and the tests, so findings are about your code.
3. <code>--network host</code> lets the scanner reach <code>localhost:9000</code> on Linux.
4. The current folder is mounted at <code>/usr/src</code>, where the scanner looks.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
sonar.projectKey=___-api
```
<details><summary>Check the blanks</summary><code>vuln</code></details>

### Install SonarLint and Snyk in VS Code
Get feedback while typing. Both are free for individual use.
```bash
# Install from the command line (or search the Extensions panel)
code --install-extension SonarSource.sonarlint-vscode
code --install-extension snyk-security.snyk-vulnerability-scanner
# Open app_bad.py: the SQL and shell lines are underlined with a rule explanation.
# Optional: SonarLint connected mode - Command Palette, "SonarLint: Add SonarQube Connection",
# paste the server URL and a user token so the editor uses your team's rules.
```

**Predict first.** When does an editor plugin warn you, compared with a pipeline?

<details><summary>Check your prediction</summary>While you type, minutes or hours earlier. The pipeline is still needed, because not everyone has the plugin. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>code --install-extension</code> installs from the terminal.
2. Open the vulnerable file and the SQL and shell lines should be underlined.
3. Connected mode makes the editor use the same rules as the server, so the two do not disagree.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
code --install-extension SonarSource.sonarlint-___
```
<details><summary>Check the blanks</summary><code>vscode</code></details>

### Scan code with Semgrep
Semgrep installs with pip and runs without a server.
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install semgrep
# Curated CI pack; --error makes the exit code 1 when anything is found
semgrep scan --config p/ci --error .
# Python and Flask specific rules, JSON output for later triage
semgrep scan --config p/python --config p/flask --json -o semgrep.json .
# Count findings per rule id
python3 -c "import json,collections;d=json.load(open('semgrep.json'));print(collections.Counter(r['check_id'] for r in d['results']))"
```

**Predict first.** Why does the first scan have <code>--error</code> and the second does not?

<details><summary>Check your prediction</summary>The first is a gate, so findings must fail it. The second only collects results in a file for triage. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>p/ci</code> is a small, low-noise rule set.
2. <code>p/python</code> and <code>p/flask</code> add rules for this stack.
3. The last line counts findings per rule, which shows the pattern to fix first.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
python3 -m ___ .venv && source .venv/bin/activate
```
<details><summary>Check the blanks</summary><code>venv</code></details>

### Write a custom Semgrep rule
When your team repeats a mistake, encode it once. This rule flags SQL built with string concatenation inside `execute`.
```yaml
# rules/no-sql-concat.yml
rules:
  - id: team.no-sql-concat
    languages: [python]
    severity: ERROR
    message: Build SQL with placeholders (?), never by joining strings.
    patterns:
      - pattern: $DB.execute($Q + ...)
```
```bash
semgrep scan --config rules/no-sql-concat.yml app_bad.py   # flags the vulnerable query
semgrep scan --config rules/no-sql-concat.yml app_good.py  # after the fix: 0 findings
```

**Predict first.** <code>app&#95;good.py</code> still calls <code>execute</code>. Why is it not flagged?

<details><summary>Check your prediction</summary>The rule matches only <code>execute</code> with a joined string inside. The fixed code passes a plain string and a separate value. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>id</code>, <code>severity</code> and <code>message</code> are what the developer sees, so the message says what to do.
2. <code>$DB</code> and <code>$Q</code> are wildcards, and <code>...</code> matches anything.
3. Testing on a bad file and a good file proves the rule catches the problem and stays quiet otherwise.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
message: Build SQL ___ placeholders (?), never by joining strings.
```
<details><summary>Check the blanks</summary><code>with</code></details>

### Check dependencies with Snyk, pip-audit and OSV
Run at least one SCA tool before every push. Snyk's free account needs a one-time login.
```bash
# Snyk CLI (Node needed once; free tier has monthly test limits)
npm install -g snyk
snyk auth                     # opens a browser to link your account
snyk test                     # dependency vulnerabilities (SCA)
snyk code test                # Snyk's own SAST on your source
# Python, no account needed
pip install pip-audit
pip-audit -r requirements.txt           # CVE ids and fixed versions
# Google OSV scanner reads lock files across ecosystems
osv-scanner scan --lockfile requirements.txt   # install from github.com/google/osv-scanner
```

**Predict first.** Your own code is perfect. Can these tools still find problems?

<details><summary>Check your prediction</summary>Yes. <code>snyk test</code>, <code>pip-audit</code> and <code>osv-scanner</code> check the libraries you depend on, not your code. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>snyk auth</code> links an account, and the free tier has monthly limits.
2. <code>snyk code test</code> is the exception: it checks your own source.
3. <code>pip-audit</code> needs no account and prints the version that fixes each problem.
4. <code>osv-scanner</code> reads lock files from many languages.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
npm install -g ___
```
<details><summary>Check the blanks</summary><code>snyk</code></details>

### Fix 1 and 2: parameterize SQL and drop the shell
The two most important code fixes: let the database library handle values, and never hand user text to a shell.
```python
# app_good.py (part 1)
import ipaddress, subprocess, sqlite3
from flask import Flask, request, jsonify, abort

@app.route("/user")
def get_user():
    uid = request.args.get("id", "")
    if not uid.isdigit():                     # validate: ids are digits only
        abort(400)
    # placeholder: the value is sent separately, so it can never become SQL
    row = db().execute("SELECT id, name, email FROM users WHERE id = ?", (int(uid),)).fetchone()
    if row is None:
        abort(404)
    return jsonify(row)

@app.route("/ping")
def ping():
    try:
        host = str(ipaddress.ip_address(request.args.get("host", "")))  # only a valid IP passes
    except ValueError:
        abort(400)
    # list form, no shell=True: arguments are never parsed by a shell
    out = subprocess.run(["ping", "-c", "1", host], capture_output=True, text=True, timeout=5)
    return out.stdout
```

**Predict first.** A visitor sends <code>id=1 OR 1=1</code>. What status comes back, and does the database see the text?

<details><summary>Check your prediction</summary>400. <code>isdigit()</code> fails on the spaces and letters, so the request stops before any query. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. Input is checked first, and only digits pass.
2. The <code>?</code> placeholder is a second defence: the value could never become SQL.
3. <code>ipaddress.ip&#95;address</code> accepts only a real address.
4. Passing a list to <code>subprocess.run</code> without <code>shell=True</code> means nothing is interpreted, and <code>timeout=5</code> stops a hang.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, subprocess, sqlite3
```
<details><summary>Check the blanks</summary><code>ipaddress</code></details>

### Fix 3 and 4: secrets from the environment, passwords hashed
Move keys out of source and store only salted, slow hashes of passwords.
```python
# app_good.py (part 2)
import os
from werkzeug.security import generate_password_hash, check_password_hash

# Fail loudly at startup if the secret is missing instead of using a default
app.config["SECRET_KEY"] = os.environ["APP_SECRET_KEY"]

@app.route("/register", methods=["POST"])
def register():
    d = request.get_json(silent=True) or {}
    if not all(k in d for k in ("name", "email", "password")) or len(d["password"]) < 12:
        abort(400)
    pw_hash = generate_password_hash(d["password"])      # salted scrypt hash by default
    db().execute("INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
                 (d["name"], d["email"], pw_hash))
    return "ok", 201

def verify(stored_hash, supplied):
    return check_password_hash(stored_hash, supplied)    # constant-time comparison inside
```
```bash
# Generate a random key for local use, keep it out of Git
export APP_SECRET_KEY="$(python3 -c 'import secrets;print(secrets.token_urlsafe(32))')"
echo ".env" >> .gitignore
```

**Predict first.** You forget to set <code>APP&#95;SECRET&#95;KEY</code>. When do you find out?

<details><summary>Check your prediction</summary>At startup, with a <code>KeyError</code>. That is deliberate: a default value would let the app run with a key everyone can guess. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. <code>os.environ&#91;...&#93;</code> fails if the variable is missing, while <code>.get()</code> would hide the problem.
2. Requests with missing fields or a password under 12 characters get a 400.
3. <code>generate&#95;password&#95;hash</code> adds a salt and uses a slow hash.
4. The key is made with <code>secrets</code>, and <code>.env</code> stays out of Git.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from werkzeug.security ___ generate_password_hash, check_password_hash
```
<details><summary>Check the blanks</summary><code>import</code></details>

### Fix 5 and 6: safe defaults and an ownership check
Turn debug off, bind to localhost in development, and make sure callers can only read their own data.
```python
# app_good.py (part 3)
from flask import g
from werkzeug.exceptions import HTTPException

@app.errorhandler(Exception)
def generic_error(e):
    if isinstance(e, HTTPException):                # abort(400), abort(403), 404: keep the real status
        return jsonify(error=e.name), e.code
    app.logger.exception("request failed")          # details go to logs only
    return jsonify(error="internal error"), 500     # the client sees nothing sensitive

@app.route("/user/<int:uid>")
def get_own_user(uid):
    # g.current_user_id is set by your authentication layer (session or token check)
    if uid != g.current_user_id:                    # authorization: you may only read yourself
        abort(403)
    row = db().execute("SELECT id, name, email FROM users WHERE id = ?", (uid,)).fetchone()
    return jsonify(row) if row else abort(404)

if __name__ == "__main__":
    # debug is off; production runs behind gunicorn, not the dev server
    app.run(host="127.0.0.1", port=5000, debug=False)
```

**Predict first.** User 7 is logged in and asks for <code>/user/8</code>. What happens, and why is a login not enough?

<details><summary>Check your prediction</summary>A 403. A login proves who you are; the comparison checks whether this record is yours. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. Expected errors such as 400 and 404 pass through the handler with their own status.
2. Anything unexpected is written to the log, and the client sees only "internal error".
3. <code>if uid != g.current&#95;user&#95;id</code> is the ownership check.
4. Debug is off, and the app listens on <code>127.0.0.1</code> only.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import g
```
<details><summary>Check the blanks</summary><code>flask</code></details>

### Prove each fix with tests
A test that failed before the fix is your proof the fix works, and it stops the bug returning.
```python
# tests/test_security.py  (run: pip install pytest && pytest -q)
import pytest
from app_good import app

@pytest.fixture
def client():
    app.config["TESTING"] = True
    return app.test_client()

def test_non_numeric_id_rejected(client):
    assert client.get("/user?id=abc").status_code == 400     # input validation

def test_ping_rejects_hostnames(client):
    assert client.get("/ping?host=not-an-ip").status_code == 400

def test_no_stack_trace_in_errors(client):
    r = client.get("/does-not-exist")
    assert b"Traceback" not in r.data                        # generic errors only
```

**Predict first.** Someone removes the <code>isdigit()</code> check next month. Which test fails?

<details><summary>Check your prediction</summary><code>test&#95;non&#95;numeric&#95;id&#95;rejected</code>. Without the check, <code>int(&quot;abc&quot;)</code> raises an error and the reply is a 500, not a 400. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. The fixture makes a fake client, so no server has to run.
2. Each test sends a bad request and checks the safe answer.
3. The last test looks for the word <code>Traceback</code>, which would mean internals are leaking.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>pytest</code></details>

### Gate the pipeline: SonarQube and Semgrep in GitHub Actions
Two required checks on every pull request. `sonar.qualitygate.wait=true` makes the scan fail when the gate fails.
```yaml
# .github/workflows/code-security.yml
name: code-security
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  semgrep:
    runs-on: ubuntu-latest
    container: semgrep/semgrep            # official image
    steps:
      - uses: actions/checkout@v4
      - run: semgrep scan --config p/ci --error
  sonarqube:
    runs-on: self-hosted                  # a runner that can reach your SonarQube server
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0                  # full history gives accurate new-code detection
      - uses: SonarSource/sonarqube-scan-action@v4   # check the repo for the newest major
        env:
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
          SONAR_HOST_URL: ${{ vars.SONAR_HOST_URL }}
        with:
          args: -Dsonar.qualitygate.wait=true      # fail this job if the gate fails
```

**Predict first.** The SonarQube gate fails but the scan itself worked. Does the job go red?

<details><summary>Check your prediction</summary>Yes, because of <code>sonar.qualitygate.wait=true</code>. Without it the job uploads results and passes. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The two scanners run as separate jobs, so one failing does not hide the other.
2. <code>self-hosted</code> is used because GitHub's machines cannot reach a server on your network.
3. <code>fetch-depth: 0</code> helps SonarQube tell new code from old.
4. The token is a secret; the address is an ordinary variable.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
container: semgrep/semgrep            # official ___
```
<details><summary>Check the blanks</summary><code>image</code></details>

### Read the quality gate result from the API
Use this to see why a gate failed, or to script your own check.
```bash
# Returns status OK or ERROR plus each failing condition
curl -s -u "$SONAR_TOKEN:" \
  "http://localhost:9000/api/qualitygates/project_status?projectKey=vuln-api" \
  | python3 -m json.tool
# Exit non-zero in a script when the gate is not OK
curl -s -u "$SONAR_TOKEN:" \
  "http://localhost:9000/api/qualitygates/project_status?projectKey=vuln-api" \
  | python3 -c "import sys,json;s=json.load(sys.stdin)['projectStatus']['status'];print(s);sys.exit(s!='OK')"
```

**Predict first.** The gate status is <code>ERROR</code>. What does the last command print and return?

<details><summary>Check your prediction</summary>It prints <code>ERROR</code> and exits with code 1, because <code>s!=&#x27;OK&#x27;</code> is true. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>-u &quot;$SONAR&#95;TOKEN:&quot;</code> sends the token as the user name with an empty password.
2. The first call prints the whole answer, including which conditions failed.
3. The second picks out one field and turns it into an exit code a script can use.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
echo "{}" | python3 -m json.___
```
<details><summary>Check the blanks</summary><code>tool</code></details>

### Block bad code before the commit
A local pre-commit hook gives the fastest feedback and costs nothing.
```yaml
# .pre-commit-config.yaml   (pip install pre-commit; pre-commit install)
repos:
  - repo: https://github.com/semgrep/pre-commit
    rev: v1.100.0                  # pin a real release tag; check the repo for the latest
    hooks:
      - id: semgrep
        args: ["--config", "p/ci", "--error", "--skip-unknown-certs"]
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.21.2                   # pin a real release tag; check the repo for the latest
    hooks:
      - id: gitleaks
```

**Predict first.** A teammate commits with <code>--no-verify</code>. Do these hooks still protect the repository?

<details><summary>Check your prediction</summary>No, that flag skips them. Hooks give fast feedback; the same scans in CI are the real gate. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>rev</code> pins each tool to a release.
2. <code>args</code> passes options to Semgrep, and <code>--error</code> is what blocks the commit.
3. Gitleaks runs second and looks for secrets.
4. Each developer must run <code>pre-commit install</code> once per clone.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rev: v1.100.0                  # pin a real ___ tag; check the repo for the latest
```
<details><summary>Check the blanks</summary><code>release</code></details>

### Keep dependency installs safe
Cheap habits that close the typosquatting and confusion gaps.
```bash
# Python: exact pins with hashes, only from your one trusted index
pip install pip-tools
pip-compile --generate-hashes -o requirements.txt requirements.in
pip install --require-hashes -r requirements.txt
# Never use --extra-index-url for private package names
# Node: exact lockfile install, no install hooks
npm ci --ignore-scripts
# Before adding any new package, look at its age, maintainers and downloads
pip index versions requests         # shows available versions
npm view express time.modified maintainers
```

**Predict first.** A package on the index is replaced by a changed file with the same version. Does the install succeed?

<details><summary>Check your prediction</summary>No. With <code>--require-hashes</code> the new file's hash does not match, so pip refuses it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>pip-compile</code> turns your short list into a full one with exact versions and hashes.
2. <code>--extra-index-url</code> is avoided because pip may take a public package with the same name as your private one.
3. <code>npm ci --ignore-scripts</code> follows the lockfile and runs no install scripts.
4. The last lines check a package's versions and maintainers before you trust it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
pip index ___ requests         # shows available versions
```
<details><summary>Check the blanks</summary><code>versions</code></details>

### AI-assisted triage with a human decision
Export findings, hand an approved assistant only the findings and code snippets (no secrets), and ask for a ranked, explained list. A person decides.
```bash
# 1. Build a compact findings list from Semgrep JSON
python3 - <<'PY' > triage_input.txt
import json
for r in json.load(open("semgrep.json"))["results"]:
    print(f"{r['check_id']} {r['path']}:{r['start']['line']} {r['extra']['message']}")
PY
# 2. A reusable prompt file you paste with the list (and the relevant snippets)
cat > triage_prompt.md <<'EOF'
You are helping triage static analysis findings for code I own.
For each finding give: is it likely real or a false positive and why,
a severity for an internet-facing service, and the smallest safe fix.
Do not invent file names or library versions. Mark anything you are unsure about.
EOF
# 3. Review the answer yourself, apply the fix in a branch, then re-run:
semgrep scan --config p/ci --error . && pytest -q   # scanner AND tests must pass
```

**Predict first.** The AI says a finding is a false positive. Can you close it?

<details><summary>Check your prediction</summary>Not on its word. Read the code, decide, and rerun the scanner and the tests. The AI sorts the list; you own the decision. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The script shortens the JSON to one line per finding: rule, place and message.
2. The prompt asks for a reason and the smallest safe fix, and tells the model to mark what it is unsure of.
3. <code>semgrep ... &amp;&amp; pytest</code> needs both to pass, so a fix that breaks the app does not count.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
import ___
```
<details><summary>Check the blanks</summary><code>json</code></details>

### A tiny schema validator and an upload checker
Validate a JSON payload against a schema that rejects unknown fields, then accept or refuse uploads. Save it as `validate_boundary.py`.
```python
"""Validate untrusted input at the boundary: a tiny schema (the idea behind Zod and Pydantic) and upload checks."""
import os, re, secrets

SCHEMA = {"name": (str, 1, 40), "age": (int, 13, 120), "email": (str, 5, 120)}   # type, min, max (length for text, value for numbers)

def validate(payload):
    errors = []
    for extra in sorted(set(payload) - set(SCHEMA)):          # reject fields we did not ask for (blocks mass assignment)
        errors.append(f"{extra}: not allowed")
    for field, (kind, lo, hi) in SCHEMA.items():
        v = payload.get(field)
        if not isinstance(v, kind) or isinstance(v, bool):
            errors.append(f"{field}: must be {kind.__name__}"); continue
        size = len(v) if kind is str else v
        if not lo <= size <= hi: errors.append(f"{field}: out of range")
    if isinstance(payload.get("email"), str) and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[a-z]{2,}", payload["email"]):
        errors.append("email: not an address")
    return errors

assert validate({"name": "Ada", "age": 30, "email": "ada@x.io"}) == []
bad = validate({"name": "", "age": "30", "email": "nope", "is_admin": True})
print(bad)
assert bad == ["is_admin: not allowed", "name: out of range", "age: must be int", "email: out of range", "email: not an address"]

ALLOWED = {".png": b"\x89PNG\r\n\x1a\n", ".jpg": b"\xff\xd8\xff"}     # extension -> the first bytes a real file of that type has
MAX_BYTES = 2_000_000

def accept_upload(filename, data):
    ext = os.path.splitext(filename.lower())[1]
    if ext not in ALLOWED: return None, "type not allowed"
    if len(data) > MAX_BYTES: return None, "too large"
    if not data.startswith(ALLOWED[ext]): return None, "content does not match the extension"
    return secrets.token_hex(8) + ext, "stored under a random name"     # never trust the client's filename or path

print(accept_upload("cat.png", b"\x89PNG\r\n\x1a\n...")[1])
print(accept_upload("shell.php", b"<?php ?>")[1])
print(accept_upload("cat.png", b"<?php ?>")[1])
print(accept_upload("../../etc/x.png", b"\x89PNG\r\n\x1a\n")[0].endswith(".png"))
assert accept_upload("shell.php", b"x")[0] is None and accept_upload("cat.png", b"<?php ?>")[0] is None
```

**Predict first.** For the bad payload, which errors come back, and what happens to a file named `shell.php`? <details><summary>Check your prediction</summary>Five errors: `is_admin` is not allowed, the name is out of range (empty), the age is not an int (it is the text "30"), and the email is both out of range (4 characters) and not an address. `shell.php` is refused with "type not allowed". Run it to confirm.</details>

**Trace it.**
1. The first loop reports any field not in `SCHEMA`, so `is_admin` is rejected.
2. The second loop checks type, then length or value against the limits; a bool is not accepted as an int.
3. `accept_upload` checks extension, size, then whether the first bytes match the extension.
4. A good file is stored under a random hex name, so the client path never reaches the disk.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if not data.___(ALLOWED[ext]): return None
```
<details><summary>Check the blanks</summary><code>startswith</code></details>

## Try it
### Lab 1: Scan the vulnerable API with Semgrep
Goal: see static analysis catch real flaws in under a minute.
1. Create a folder `vuln-api` and save the vulnerable app as `app_bad.py`.
2. Create a virtual environment and `pip install semgrep flask`.
3. Run `semgrep scan --config p/python --config p/flask app_bad.py`.
4. For each finding read the rule message and match it to a numbered flaw in the code comments.
5. Run `semgrep scan --config p/ci --error app_bad.py; echo "exit=$?"`.

**Verify:** `echo "exit=$?"` prints `exit=1` and the output lists at least findings for the SQL string and `shell=True`.

### Lab 2: Run SonarQube and read a quality gate
Goal: get the server running, scan the vulnerable app and see why the gate fails.
1. Set `vm.max_map_count` and start SonarQube with the Docker command from this lesson. Wait until `curl -s localhost:9000/api/system/status` shows `UP`.
2. Log in, change the admin password, create a project with key `vuln-api`, and generate a token. Export it as `SONAR_TOKEN`.
3. Add `sonar-project.properties` and run the scanner container.
4. Open the project dashboard. Find the security rating, the vulnerabilities and the security hotspots.
5. Open one hotspot, read its "Where is the risk" tab, and mark one as Safe with a comment.
6. Open the quality gate panel and note which condition failed.

**Verify:** `curl -s -u "$SONAR_TOKEN:" "http://localhost:9000/api/qualitygates/project_status?projectKey=vuln-api" | python3 -m json.tool | grep status` shows `"status": "ERROR"` for the first scan of the bad code.

### Lab 3: Fix the API one flaw at a time with tests
Goal: clear every finding with small commits, each proved by a test.
1. `git init`, commit `app_bad.py` as the baseline. Create a branch `fixes`.
2. Write the three tests from this lesson in `tests/test_security.py` against `app_good.py` (start by copying `app_bad.py` to `app_good.py`). Run `pytest -q` and watch them fail.
3. Apply Fix 1 and 2 (parameterized SQL, no shell). Commit. Rerun tests and Semgrep.
4. Apply Fix 3 and 4 (secret from environment, password hashing). Commit.
5. Apply Fix 5 and 6 (debug off, generic errors, ownership check). Commit.
6. Rescan with Semgrep and with the SonarQube scanner, and run `pip-audit -r requirements.txt` on a pinned `requirements.txt`.

**Verify:** `pytest -q` ends with `passed`, `semgrep scan --config p/ci --error app_good.py` exits 0 with `0 findings`, and the SonarQube gate status turns `OK` after a rescan.

### Lab 4: Make the gate block a merge, and add AI triage
Goal: prove that a bad change cannot reach `main`, then use AI to help review a finding.
1. Push the project to a GitHub repo. Add the `code-security.yml` workflow. Store `SONAR_TOKEN` as a repository secret and `SONAR_HOST_URL` as a variable. Use a self-hosted runner on your laptop so the job can reach your local SonarQube.
2. In Settings, Rules, Rulesets, protect `main` and require both `semgrep` and `sonarqube` checks.
3. On a branch, add one line with a fake hardcoded token such as `API_KEY = "abc123-not-real"` and open a pull request.
4. Watch which job fails and read the log to see why. Remove the line and push; the checks should turn green.
5. Take the Semgrep JSON from an earlier run, build `triage_input.txt`, and ask an approved AI assistant to rank and explain the findings. Compare its answer to the scanner rule text and write down one point where it was wrong or vague.

**Verify:** the pull request shows a red `semgrep` or `sonarqube` check and the merge button is blocked with "Required statuses must pass"; after the fix both are green. Your note records at least one AI claim you checked yourself.

### Lab 5: One app through the whole code-security pipeline (capstone)
Goal: connect this lesson to your running project: take one small API from editor to a gated, deployed container.
1. Use the API from Lab 3 (or your own small app) with a `/health` endpoint and a Dockerfile that runs as a non-root user.
2. Install SonarLint in your editor in connected mode against your local SonarQube so it uses the same rules as the server.
3. Add a `pre-commit` config with Semgrep and Gitleaks. Commit a fake secret and confirm the hook blocks it.
4. Extend the workflow with an SCA job (`pip-audit -r requirements.txt` or `npm audit --audit-level=high`) and make `build` depend on `semgrep`, `sonarqube` and `sca` with `needs:`.
5. Add a custom Semgrep rule for one mistake that matters in your app and a test file that proves it fires.
6. Open a PR that adds an old, vulnerable pinned dependency. Confirm the SCA job fails, then upgrade to the fixed version suggested in the report.
7. Merge, then write a half-page note listing each control, the stage where it runs, and the flaw it stops. Mark one place where AI helped you and one where you overrode it.

**Verify:** `gh run list --limit 3` shows the last run `completed success`, `gh pr checks <pr-number>` lists `semgrep`, `sonarqube` and `sca` as `pass`, and `git log --oneline` shows the fixes as separate commits with their tests.

## Common mistakes
- **Pipeline deploys even though SonarQube found issues** — the job never checks the gate, so it is only a dashboard → add `-Dsonar.qualitygate.wait=true` (or a gate-check step) and make the job a required check.
- **Default gate passes despite obvious flaws** — "Sonar way" only judges new code, and old code was never gated → create a stricter custom gate (security rating A, hotspots reviewed 100%) and assign it to the project.
- **"Not authorized to analyze this project or it does not exist"** — the project key in `sonar-project.properties` differs in case from the server key, or the token lacks rights → copy the key from the project page and regenerate the token.
- **SonarQube container exits after start** — `vm.max_map_count` is too low on the host → run `sudo sysctl -w vm.max_map_count=524288` and start again.
- **Scanner cannot reach `localhost:9000` from Docker** — `localhost` inside a container is the container itself → add `--network host` on Linux or use the host's IP address.
- **Properties file is ignored** — the file is named `sonar-projects.properties` or sits in the wrong folder → name it exactly `sonar-project.properties` in the project root.
- **Scan finds nothing in a tiny project** — Community Build has fewer rules than paid editions, and `sonar.sources` may be wrong → check the scanner log for "files indexed" and add Semgrep for wider rule coverage.
- **Findings marked Safe with no reason** — reviewers click through to clear the gate → require a comment on every Safe decision and review them monthly.
- **Fixing the scanner message instead of the bug** — suppressing with `# nosec` or `// NOSONAR` hides the finding but keeps the flaw → fix the code; allow suppressions only with a written reason and review.
- **SCA reports hundreds of CVEs and the team gives up** — no triage by reachability or exposure → fix criticals with a fixed version first, track the rest with owners and dates, and let Dependabot automate upgrades.
- **A secret fixed in code but still in Git history** — deleting the line does not remove old commits → rotate the secret immediately, then clean history if needed.
- **AI patch accepted without review** — the model suggested a change that silenced the rule but kept the risk, or invented a package → rerun the scanner, run the tests and read the diff before merging.
- **Semgrep passes locally but fails in CI** — different rule pack versions or a different working directory → pin the same `--config` in both places and run from the repo root.
- **`pip install` picks an unexpected package** — private and public indexes are both searched and the higher version wins → use a single index, hash pinning and reserved internal names.

## Security notes
- Treat all external input as untrusted: validate, parameterize SQL and commands, encode output, and return generic error messages.
- Keep secrets out of source, images and logs. Use environment variables or a secrets manager, rotate anything that leaked, and add a pre-commit secret scan plus a required CI secret scan.
- Give scanner tokens least privilege: a project analysis token for CI, a separate read token for dashboards. Store them as CI secrets, never in the repo.
- Never expose SonarQube, Semgrep results or SCA reports publicly; they list your weaknesses. Put the server behind a login and HTTPS, and change the default admin password at once.
- Run the vulnerable training app only on localhost or an isolated VM, never on a public network or cloud instance.
- Pin dependency versions and hashes, commit lock files, use one trusted registry, and add dependencies deliberately; review each new package's maintainer and history.
- Make gates enforceable: required status checks, protected branches, and a documented exception process with owner and expiry date.
- Require human approval for every AI-proposed change, and rescan and test it like any other code. Share code with AI tools only if your organisation permits it, and never send secrets or customer data.
- Use scanners only on code and systems you own or have written permission to test. This lesson stays defensive: find, understand and fix.
- Keep tools current. Rule packs, vulnerability databases and the scanners themselves change often; update on a schedule.

## Interview questions
**Q:** What is the difference between SAST, SCA and DAST?
**A:** SAST reads your source code for dangerous patterns, SCA matches your dependencies against known CVEs, and DAST tests a running application from outside. They find different problems, so mature pipelines use all three.

**Q:** What is a quality gate?
**A:** A set of pass or fail conditions evaluated after each analysis, such as security rating A on new code and all hotspots reviewed. When the gate fails, the pipeline should block the merge or the deploy.

**Q:** Why can a SonarQube scan pass in CI but the code still ship with flaws?
**A:** Because scanning only reports. If the pipeline does not wait for the gate result and fail on it, or the check is not required on the branch, nothing enforces the decision.

**Q:** What is a security hotspot and how does it differ from a vulnerability?
**A:** A vulnerability is code likely to be exploitable. A hotspot is security-sensitive code that needs a human to review whether it is safe in context, and they mark it Safe or fix it.

**Q:** Why does SonarQube focus on "new code"?
**A:** It lets teams stop new problems immediately without being blocked by years of old issues. Old debt is tracked and paid down separately, which keeps the gate meaningful instead of always red.

**Q:** How does Semgrep differ from grep?
**A:** Semgrep matches code structure, not text, so renamed variables and line breaks do not hide a pattern. It also supports YAML rules you can write yourself and run without a server.

**Q:** What is a transitive dependency and why does it matter?
**A:** It is a library pulled in by one of your direct dependencies. A vulnerability there is easy to miss, so SCA tools must resolve the full dependency tree.

**Q:** A scanner reports 300 CVEs. How do you decide where to start?
**A:** Prioritise by severity, whether a fix exists, whether the vulnerable code is reachable, and whether the service is internet facing. Fix the critical, reachable, fixable ones first and automate the rest with Dependabot or Renovate.

**Q:** How do you fix SQL injection in code?
**A:** Use parameterized queries so the database receives data separately from the SQL text, plus input validation and least-privilege database accounts. Escaping by hand is fragile and not the primary fix.

**Q:** What is dependency confusion and how do you prevent it?
**A:** A build sees a private and a public package of the same name and takes the public one because its version is higher. Prevent it with a single trusted index, scoped or reserved names, and pinned hashes.

**Q:** Where does SonarLint fit compared with SonarQube?
**A:** SonarLint runs in the editor and gives instant feedback on the file you edit. SonarQube runs on the server, tracks history and enforces the gate. Connected mode keeps their rules aligned.

**Q:** How would you use AI in a secure code review workflow?
**A:** Use it to explain findings, rank them, and draft a patch and test, then re-run the scanner and tests and have a person approve the change. AI is an assistant to the pipeline, not a replacement for the gate.

**Q:** What are the risks of AI-generated code?
**A:** It can reproduce insecure patterns from public code, use outdated libraries, or invent package names. So AI-written code must pass the same SAST, SCA and review as human-written code.

**Q:** A developer adds `# nosec` to clear a Semgrep error. What do you do?
**A:** Ask for the reason in the review. A suppression is acceptable only when the finding is a documented false positive; otherwise fix the code, and keep suppressions visible and reviewed.

**Q:** Your gate is red on every PR and the team wants to disable it. What now?
**A:** Check whether it judges old code; switch to new-code conditions, fix or baseline legacy findings with owners and dates, and keep the gate strict where it counts. Disabling it removes the control.

## Quiz
### Which scanner reads source code without running the application?
- [ ] DAST
- [x] SAST
- [ ] SCA
- [ ] A load tester
> SAST analyses source code statically, while DAST needs a running app and SCA looks at dependencies.

### Which fix actually removes SQL injection from a query?
- [ ] Replace single quotes in the input with spaces
- [ ] Hide the error message from users
- [x] Use a parameterized query with placeholders
- [ ] Run the app with debug mode on
> Placeholders send data separately from the SQL text, so input can never be read as a command.

### What does a SonarQube quality gate do?
- [ ] Encrypts the source code
- [x] Evaluates pass or fail conditions on analysis results
- [ ] Deploys the container to Kubernetes
- [ ] Rotates the database passwords
> A gate is a set of conditions on metrics like ratings and reviewed hotspots, and a pipeline can act on its status.

### The scan job is green and the deploy still ships a hardcoded secret. What is the most likely cause?
- [ ] SonarQube cannot detect secrets at all
- [x] No step waits for the gate result or fails the job on it
- [ ] The scanner token expired
- [ ] The repo has too many branches
> Reporting is not enforcement; the pipeline has to read the gate status and fail on it.

### In SonarQube, what is a security hotspot?
- [ ] A confirmed exploit running in production
- [ ] A file that is too large
- [x] Security-sensitive code a human must review in context
- [ ] A dependency with a CVE
> Hotspots may be safe or unsafe, so a reviewer decides and marks them Safe or fixes them.

### Why does SCA need the full dependency tree?
- [ ] To speed up the build
- [x] Because a vulnerable library may be pulled in indirectly
- [ ] Because lock files cannot be read otherwise
- [ ] To rewrite the code automatically
> Transitive dependencies can carry CVEs even when you never listed them directly.

### Which Semgrep command makes a CI job fail when it finds issues?
- [ ] semgrep scan --quiet .
- [ ] semgrep scan --json .
- [x] semgrep scan --config p/ci --error .
- [ ] semgrep login
> The `--error` flag turns findings into a non-zero exit code, which fails the job.

### Which setup best prevents dependency confusion?
- [ ] Use `--extra-index-url` for private packages
- [x] A single trusted index with pinned versions and hashes
- [ ] Always install the highest available version
- [ ] Disable lock files
> One trusted source plus hash pinning stops a higher-versioned public copy from replacing your internal package.

### An AI assistant proposes a patch that makes the scanner warning disappear. What should you do?
- [ ] Merge it, since the warning is gone
- [ ] Ignore AI suggestions entirely
- [x] Read the diff, run the tests and rescan before a human approves it
- [ ] Ask the assistant to approve its own patch
> A patch can hide a warning without removing the risk, so review, tests and rescanning are required.

### What is the main job of SonarLint?
- [ ] Store analysis history for the whole company
- [x] Give instant feedback in the editor on the code you are writing
- [ ] Scan running containers
- [ ] Manage Kubernetes secrets
> SonarLint is the editor plugin; SonarQube is the server that keeps history and enforces gates.

### You deleted a leaked API key from the code and pushed. What is still required?
- [ ] Nothing, the key is gone
- [ ] Rename the variable
- [x] Rotate the key, because it remains in Git history
- [ ] Add a comment explaining the change
> Old commits keep the secret, so the only safe response is to revoke and replace it.

### Recall (DevSecOps): what makes a scan a gate?
- [x] It can fail the build
- [ ] It prints colours
- [ ] It runs weekly
- [ ] It emails the team
> Gates stop bad changes.

### Recall (CI/CD): where should checks run to be enforced?
- [ ] Only on laptops
- [ ] Never
- [x] In CI as a required check
- [ ] In chat
> CI is enforceable.

### Recall (Git): what is a transitive dependency?
- [ ] A deleted file
- [x] A dependency of a dependency
- [ ] A branch
- [ ] A tag
> It arrives through another package.

### Why reject unknown fields in a JSON body?
- [ ] It saves bandwidth
- [x] It stops a user setting fields like is_admin that you never meant them to set
- [ ] It encrypts the data
- [ ] It speeds up the database
> That attack is called mass assignment.

### Why check an upload's first bytes as well as its extension?
- [x] Names are easy to fake
- [ ] Bytes are shorter
- [ ] Extensions are encrypted
- [ ] It is required by HTTP
> A script can be named like an image.

## Cheat sheet
| Command / term | What it does |
|---|---|
| SAST | Reads source code for dangerous patterns without running it |
| SCA | Matches dependencies against known vulnerabilities |
| DAST | Tests a running app from outside, like OWASP ZAP |
| CVE / CVSS | Public vulnerability id / its 0 to 10 severity score |
| SonarLint | Editor plugin giving instant feedback and connected-mode rules |
| SonarQube | Server that stores analysis and evaluates quality gates |
| Quality gate | Pass or fail conditions on ratings, coverage and hotspots |
| Clean as you code | Judge new code strictly so old debt stops growing |
| Security hotspot | Sensitive code needing human review, marked Safe or fixed |
| `docker run -d -p 9000:9000 sonarqube:community` | Starts a local SonarQube Community Build |
| `sudo sysctl -w vm.max_map_count=524288` | Host setting SonarQube's search engine needs |
| `sonar-project.properties` | Scanner config: project key, sources, exclusions |
| `sonarsource/sonar-scanner-cli` | Official scanner container image |
| `-Dsonar.qualitygate.wait=true` | Makes the scan fail when the gate fails |
| `/api/qualitygates/project_status` | API call returning the gate result and failed conditions |
| `semgrep scan --config p/ci --error .` | Fast SAST that fails the job on findings |
| Custom Semgrep rule | YAML pattern that encodes a repeated team mistake |
| `snyk test` | SCA scan of dependencies with the Snyk CLI |
| `snyk code test` | Snyk's SAST scan of your source |
| `pip-audit -r requirements.txt` | Python CVE check with fixed versions |
| `osv-scanner scan --lockfile` | Multi-ecosystem lock file vulnerability scan |
| `npm audit --audit-level=high` | Fails on high or critical npm vulnerabilities |
| Parameterized query | Passes data separately from SQL so it cannot become code |
| `subprocess.run([...])` without `shell=True` | Avoids shell parsing of user input |
| `generate_password_hash` | Salted, slow password hashing in Werkzeug |
| `pip install --require-hashes` | Installs only hash-pinned packages |
| Dependency confusion | Public package of the same name wins by higher version |
| Typosquatting | Package named one typo away from a popular one |
| AI autofix | AI-proposed patch that a person must review and re-scan |
| Required status check | Branch rule that blocks merge until a job passes |

## Go deeper
- DevSecOps Masterclass 2026 playlist (video titles: SonarLint + Snyk, vulnerable API fixed live, SonarQube Quality Gates) — the syllabus this lesson follows.
- DevSecOps Zero to Hero (Abhishek Veeramalla) — SAST, SCA and DAST explained with SonarQube, pip-audit and OWASP ZAP.
- SonarQube quality gate enforcement episode (DevSecOps Disaster series) — why a scan without an enforced gate still deploys.
- TryHackMe DevSecOps path, Source Code Security and Dependency Management rooms — credential hygiene, transitive risk and supply chain basics.
- https://docs.sonarsource.com/sonarqube/ — SonarQube setup, scanners and quality gates.
- https://semgrep.dev/docs/ — Semgrep rules, packs and CI usage.
- https://docs.snyk.io/ — Snyk CLI, IDE plugins and fix guidance.
- https://owasp.org/www-project-top-ten/ — the OWASP Top 10 risk categories.
- https://docs.github.com/en/code-security — GitHub code scanning, Dependabot and branch protection.
