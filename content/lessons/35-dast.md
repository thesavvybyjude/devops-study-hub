---
id: dast
title: DAST & API Security
group: DevSecOps Track
order: 35
level: intermediate
time: 8h
summary: Scan your own running web app and API with OWASP ZAP, read and triage the findings, fix the real ones, and make the scan a gate in CI.
clear: true
---
## Overview
DAST means Dynamic Application Security Testing. A DAST tool talks to your application while it is running, from the outside, the way a stranger on the internet would. It has no access to your source code. It crawls pages, sends requests, watches responses, and reports weak spots such as missing security headers, risky cookies, loose CORS rules and error pages that leak details. The free and open-source tool for this is OWASP ZAP (Zed Attack Proxy), and it runs happily in Docker on a 16 GB Ubuntu laptop.

In the pipeline, DAST sits after the build and the deploy to a test environment. SAST reads code, SCA reads dependencies, container scanners read images, and DAST is the only one that sees the running system: the real headers, the real cookies, the real routes behind the proxy. That is why it catches mistakes the other tools cannot, like a reverse proxy that strips your headers or a staging server with debug mode on.

After this lesson you will be able to run ZAP baseline, full and API scans in Docker against an app you own (OWASP Juice Shop is the practice target), scan an API from its OpenAPI file, scan behind a login, read a report, separate false positives from real findings, fix header, cookie, CORS and authentication problems, and wire the scan into GitHub Actions so a bad build fails. The OWASP Top 10 and the API Security Top 10 are treated as lists of things to defend against. Everything here is defensive: you scan only systems you own or have written permission to test, and there are no attack walkthroughs.

**You will be able to:**
- Explain DAST and where it fits beside SAST and SCA.
- Scan only systems you own and run ZAP baseline, full and API scans.
- Read, triage and fix findings, including OWASP Top 10 themes.
- Run authenticated scans and use DAST as a CI gate.

**Before you start:** You know the scanner families ([DevSecOps](#devsecops)), HTTP basics ([Networking](#networking)) and containers ([Docker](#docker)).

## Why it matters
**Before:** the team ships on Friday. Unit tests pass, SAST is clean, the image has no critical CVEs. On Monday someone notices the staging proxy adds `Access-Control-Allow-Origin: *` together with credentials, cookies have no `Secure` flag, and an `/admin` route answers without login. None of the earlier tools could see any of this, because the problem lived in how the pieces behaved together at runtime.

**After:** every pull request deploys to a throwaway test environment, a ZAP baseline scan runs for about two minutes, and the build fails when a rule you have marked as must-fix fires. A weekly full scan goes deeper. The report lands as a pipeline artifact. Findings are triaged once, with reasons recorded, and the same mistake cannot return unnoticed.

**Real-world example:** the OWASP Juice Shop project exists because teams need a safe, legal target to learn on. Security trainers and DevSecOps courses point ZAP at a local Juice Shop container, read the report, and practise the loop of scan, triage, fix, re-scan. You do exactly the same, then repeat it on your own app.

## Diagram
```mermaid
flowchart LR
    A[Push code] --> B[Build image]
    B --> C[Deploy to test env]
    C --> D[ZAP spider]
    D --> E[Passive checks]
    E --> F[Active scan]
    F --> G[HTML and JSON report]
    G --> H{Gate rules}
    H -->|Must-fix found| I[Fail build]
    H -->|Clean| J[Promote release]
    I --> K[Triage then fix]
    K --> A
```

## Core concepts
### What DAST is and where it fits
Think of a building inspector who walks around the outside of a finished house, tries the doors and windows, and writes down what he sees. He never reads the architect's plans. That is DAST: black-box testing of a running app. SAST is the opposite, a reviewer reading the plans (white-box).

DAST finds problems that only exist at runtime: missing headers, insecure cookies, exposed server versions, open directory listings, misconfigured CORS, error pages with stack traces. It works for any language because it only sees HTTP. Its limits are real too: it can only test what it can reach, it cannot point to the line of code, it struggles with logic that needs a specific story to trigger, and a full scan is slow. Use it together with SAST, SCA, code review and manual testing, never instead of them. In the secure SDLC, SAST sits near "code" and DAST near "test".

<!-- simple: DAST is an inspector who tests a finished house from outside. -->
<!-- deep: Dynamic testing of a running application without source access. -->

### Scan only what you own
Golden rule: you scan only your own systems, or systems where you hold written permission that names the target and the time window. Scanning other people's sites is illegal in most countries (Nigeria's Cybercrimes Act is one example) and can get your IP blocked or worse. This lesson uses a Juice Shop container on your own laptop and a small API you write yourself.

Active scans send many unusual requests. They can create junk records, trigger emails, fill logs, slow the server and sometimes delete data. So you run them against a disposable copy with fake data, never production, and you keep a way to reset it (a container you can recreate). Bind practice apps to `127.0.0.1` so nobody else on your Wi-Fi can reach them. Write down the scope before you start: which URLs, which accounts, which hours.

<!-- simple: Only scan what you own or have written permission to test. -->
<!-- deep: Unauthorised scanning is illegal and can break systems; scan a copy in a lab. -->

### How ZAP works
ZAP is an intercepting proxy with automation on top. A **spider** follows links to map pages and parameters. The **AJAX spider** drives a real headless browser so it also finds links that JavaScript builds, which matters for single-page apps. **Passive scanning** reads every response that passes through and flags problems without sending anything extra (headers, cookies, comments). **Active scanning** sends crafted requests to test for weaknesses, so it is slower and more intrusive.

A **context** groups the URLs that belong to your app so ZAP stays in scope. A **scan policy** decides which test categories run and how sensitive they are. Each category has a threshold (how little evidence triggers an alert; lower gives more findings and more noise) and a strength (how many variations are tried). Turn off categories that cannot apply, for example database tests on an app with no database.

<!-- simple: ZAP sits between you and the app, follows links and tries attacks. -->
<!-- deep: An intercepting proxy with spider, passive scan and active scan. -->

### Baseline, full and API scans
ZAP's Docker image ships three ready-made scripts. Pick by speed and depth.

| Script | What it does | When to use it |
|---|---|---|
| `zap-baseline.py` | Spiders for about a minute, passive checks only | Every pull request |
| `zap-full-scan.py` | Spider plus active scan | Nightly or weekly, or before a release |
| `zap-api-scan.py` | Imports an OpenAPI, SOAP or GraphQL definition and scans it | Any API |

Baseline is safe and fast because it sends nothing attack-like. Full is thorough and slow and needs a test environment. API scan reads the definition file, because an API cannot be crawled: endpoints do not link to each other and parameters are not visible without a spec. Older guides use the image `owasp/zap2docker-stable`; that name is deprecated. In 2026 use `ghcr.io/zaproxy/zaproxy:stable`.

<!-- simple: Pick a baseline, full or API scan by how deep and how long you need. -->
<!-- deep: Baseline is passive and fast, full is active and slow, API imports a spec. -->

### Reading a ZAP report
Every alert has a **risk** (High, Medium, Low, Informational) and a **confidence** (High, Medium, Low, User Confirmed, False Positive). Risk says how bad it would be if true. Confidence says how sure the tool is. A High-risk, Low-confidence alert is a lead to investigate, not a verdict.

Each alert lists the rule ID (for example 10038 for "Content Security Policy Header Not Set"), the URLs affected, the evidence (the part of the response that triggered it), and a solution hint. Always read the evidence. The command-line scripts also print a summary like `FAIL-NEW: 0 WARN-NEW: 8 PASS: 58`, which is what your gate reads. Reports come as HTML for people, JSON for scripts, and Markdown for pull-request comments.

<!-- simple: Each alert has a risk and a confidence. Read both. -->
<!-- deep: Risk (High to Info) and confidence tell you what to look at first. -->

### The OWASP Top 10 as a defence checklist
The OWASP Top 10 is a consensus list of the most common web application risks. Treat it as a list of things to defend against, not a to-do list for attackers. The widely referenced 2021 list is: Broken Access Control, Cryptographic Failures, Injection, Insecure Design, Security Misconfiguration, Vulnerable and Outdated Components, Identification and Authentication Failures, Software and Data Integrity Failures, Logging and Monitoring Failures, and Server-Side Request Forgery. The current edition is **2025**, in this order: Broken Access Control (which now includes request forgery), Security Misconfiguration, Software Supply Chain Failures, Cryptographic Failures, Injection, Insecure Design, Authentication Failures, Software or Data Integrity Failures, Security Logging and Alerting Failures, and Mishandling of Exceptional Conditions. The two to notice are supply chain, which grew out of outdated components, and exceptional conditions: what your app does when something goes wrong.

DAST maps best to Security Misconfiguration (headers, CORS, verbose errors, default pages), parts of Authentication Failures (cookie flags, session handling) and some Injection classes. It maps poorly to Broken Access Control and Insecure Design, which need human tests and good architecture. Knowing this tells you what the green report does not prove.

<!-- simple: The OWASP Top 10 is a checklist of the most common web risks. -->
<!-- deep: Use it to map findings to categories and fixes. -->

### API Security Top 10 and spec-driven scanning
APIs have their own OWASP list (2023): Broken Object Level Authorization, Broken Authentication, Broken Object Property Level Authorization, Unrestricted Resource Consumption, Broken Function Level Authorization, Unrestricted Access to Sensitive Business Flows, Server-Side Request Forgery, Security Misconfiguration, Improper Inventory Management, and Unsafe Consumption of APIs.

Defences you can build: check ownership on every object lookup (the most common API flaw is user A reading user B's record by changing an ID), check the user's role on every function, return only the fields a client needs, rate-limit, keep an inventory of every version and endpoint including old ones, and validate data from third-party APIs. Scanners are weak at ownership flaws because they hold one identity and cannot know whose object it is. So you add your own authorization tests (see the examples) and feed ZAP your OpenAPI file so every documented endpoint is covered. Production APIs often hide their spec; ask the developers for it.

<!-- simple: APIs have their own top ten, and a spec makes scanning better. -->
<!-- deep: Broken object level authorisation and others; import OpenAPI to cover every endpoint. -->

### Authenticated scans
By default the scanner is a stranger with no password, so it never sees anything behind login. An authenticated scan teaches ZAP how to log in, then keeps it logged in. You define a context, an authentication method (form, JSON login, browser-based, script, or a fixed header carrying a token), at least one scan user with a dedicated test account, and indicators.

**Logged-in and logged-out indicators** are patterns in responses (a "Log out" link means logged in; a "Sign in" form means logged out) that let ZAP notice when its session died and log in again. Exclude the logout URL from the context, or the scanner will click it and end its own session. Define at least one user, or ZAP silently skips authentication. Use a low-privilege test account and a second one for a different role, never a real admin or real customer account, and keep the password in a CI secret.

<!-- simple: A scanner without a login only sees the front door. -->
<!-- deep: Authenticated scans need a test account, session handling and a safe environment. -->

### Triage and false positives
Triage is the human step between scan and fix. For each alert ask four questions: is it real (reproduce it with curl and read the evidence), is it reachable by an actual user, how much damage would follow, and what is the cheapest correct fix. Then choose one of four outcomes: fix, accept with a written reason and an expiry date, mark as false positive, or defer with a ticket.

Typical false positives: a "path traversal" alert where the server returned HTTP 200 with an empty body, a timestamp alert on a number that is not a time, a cookie alert on a cookie that is not a session. Never suppress by severity alone, and never delete a rule silently. Record the rule ID, the URL pattern and the reason in your config file so the next engineer understands. Triage once, store the decision, and the scan stays quiet for the right reasons.

<!-- simple: Triage is a human step: is it real, how bad, who fixes it. -->
<!-- deep: Reproduce, rate, assign and record false positives with reasons. -->

### Fixing headers, cookies, CORS and authentication
Most baseline findings have small, reliable fixes. **Security headers**: `Content-Security-Policy` limits where scripts and frames may load from, `X-Content-Type-Options: nosniff` stops MIME guessing, `frame-ancestors` (or `X-Frame-Options`) blocks clickjacking, `Strict-Transport-Security` forces HTTPS, `Referrer-Policy` limits leaked URLs. **Cookies**: set `HttpOnly`, `Secure` and `SameSite`. **CORS**: allow a named list of origins; never combine a wildcard origin with credentials; do not reflect whatever `Origin` arrives. **Server banners**: hide `Server` and `X-Powered-By` versions. **Auth**: tokens expire, passwords are hashed, login is rate-limited, every route checks who the caller is.

Fix in one place (reverse proxy or framework middleware) so every route benefits, then re-scan to prove it. CSP is the hardest header: start in `Content-Security-Policy-Report-Only` mode, read the violations, then enforce.

<!-- simple: Most findings have small, reliable fixes. -->
<!-- deep: Security headers, cookie flags, CORS rules and proper authentication. -->

### DAST in CI as a gate
A gate is a check whose failure stops the pipeline. ZAP scripts return exit code 0 (nothing to report), 1 (at least one FAIL rule), 2 (at least one WARN), or 3 (the scan itself broke). By default rules WARN. A **rules config file** (tab-separated: rule ID, IGNORE/WARN/FAIL, name) turns chosen rules into FAIL so the build breaks only for things you decided are must-fix. Adding `-I` stops WARN alone from failing the job.

Design the trigger by cost: baseline on every pull request, full scan on a schedule, API scan whenever the spec changes. Always start the app, wait until it answers a health check, then scan; scanning a half-started app produces a clean-looking, useless report. Upload the report as an artifact even when the scan fails (`if: always()`).

<!-- simple: In CI, a gate is a check whose failure stops the pipeline. -->
<!-- deep: ZAP exit codes and thresholds fail builds on selected risk levels. -->

### AI-native DAST: triage and remediation with a human in the loop
An AI-native DevSecOps engineer uses AI where it saves time and keeps a human where judgement matters. Good uses: grouping a 200-line report into root causes ("these 40 alerts are one missing header in one proxy"), drafting a proposed fix and the test that proves it, explaining an unfamiliar rule, and writing the triage note. Bad uses: letting an agent merge fixes or edit suppression files by itself, or pasting reports containing tokens, cookies or customer data into an external service.

Safe pattern: export the JSON report, strip secrets (cookies, Authorization values, personal data), ask the model to classify each alert as likely real, likely false positive or needs a human, and to propose a patch as a pull request. A person reviews every patch, and the re-scan decides whether it worked. Treat the model's answer as a suggestion that must be proven by evidence. Also remember the reverse side: LLM apps and agents have their own endpoints, and DAST on them covers only the HTTP surface; prompt-level risks need separate tests.

<!-- simple: AI can help sort findings, but a person decides. -->
<!-- deep: Use AI to summarise and draft fixes, then verify before merging. -->

### What an outsider can see of your site: reconnaissance, content discovery and exposure
Before anyone attacks a site they look at it: which hosts and ports answer, which software and versions announce themselves, and which paths respond. This is reconnaissance, and as a defender you do it first, to your own systems, so you see what they would see. Tools in this family include port scanners such as Nmap, content-discovery tools that try lists of likely paths, and intercepting proxies such as Burp Suite that let you inspect and replay your own traffic. The findings that matter are rarely clever: a `.env` file or a `.git` folder left in the web root, a backup archive, an admin page with no login, a directory listing, a banner that names the exact version of old software.

Defence follows from what you find. Remove files that should never be served, deny whole classes of paths at the web server, keep secrets out of the web root and out of Git, turn off directory listing, give admin areas real authentication rather than an unlisted URL, and trim banners (it does not fix a flaw, but it saves attackers a lookup). Run such scans only against systems you own or have written permission to test, within an agreed scope; scanning someone else's server without permission can be illegal. The runnable example below checks a throwaway local server, so it cannot touch anything else.

- **Recon:** hosts, ports, versions and paths that answer.
- **Content discovery:** try likely paths; defenders check their own list.
- **Common finds:** `.env`, `.git`, backups, open admin pages, listings.
- **Rule:** only test what you own or have written permission to test.

<!-- simple: See your site the way a stranger would, then close the gaps. -->
<!-- deep: Find exposed files and banners on systems you own, remove or deny them, and respect scope and permission. -->

## Commands and examples
### Start a practice target on localhost
Run OWASP Juice Shop, an intentionally vulnerable app built for safe practice, bound to your own machine only.
```bash
# -p 127.0.0.1:3000:3000 publishes the port on loopback only, not on your Wi-Fi
docker run -d --name juice --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop
# wait until it answers (-q prints nothing; the loop ends on a 200)
until curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000 | grep -q 200; do sleep 2; done
echo "target ready"
```

**Predict first.** Can someone on your Wi-Fi open this vulnerable app?

<details><summary>Check your prediction</summary>No. <code>127.0.0.1:3000:3000</code> publishes the port to your machine only. Plain <code>-p 3000:3000</code> would open it to the network. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--rm</code> deletes the container when it stops.
2. <code>until ... grep -q 200</code> checks every two seconds until the app answers.
3. <code>target ready</code> prints only after that, so later scans do not hit a half-started app.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run -d --name ___ --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop
```
<details><summary>Check the blanks</summary><code>juice</code></details>

### Run a ZAP baseline scan
The fast passive scan: spider for about a minute, report what the responses reveal.
```bash
mkdir -p zap-out && chmod 777 zap-out        # the container user must be able to write here
docker run --rm --network host \
  -v "$PWD/zap-out:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://127.0.0.1:3000 \
  -r report.html -J report.json -w report.md   # html, json and markdown reports in zap-out/
echo "exit code: $?"                            # 0 clean, 1 FAIL, 2 WARN, 3 scan error
xdg-open zap-out/report.html                    # open the report in your browser
```

**Predict first.** The scan ends with exit code 2. Did it fail to run?

<details><summary>Check your prediction</summary>No. 2 means it ran and found warnings but no failures. 3 would mean the scan itself had a problem. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The folder must be writable, because ZAP runs as another user in the container.
2. <code>--network host</code> lets the container reach <code>127.0.0.1:3000</code>.
3. <code>-r</code>, <code>-J</code> and <code>-w</code> write the same results as HTML, JSON and Markdown.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mkdir -p zap-out && ___ 777 zap-out        # the container user must be able to write here
```
<details><summary>Check the blanks</summary><code>chmod</code></details>

### Add the AJAX spider and a longer crawl
Single-page apps build links in JavaScript; the AJAX spider finds them.
```bash
docker run --rm --network host -v "$PWD/zap-out:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://127.0.0.1:3000 \
  -j -m 3 -r report-ajax.html
# -j adds the AJAX spider (headless browser); -m 3 spiders up to 3 minutes instead of 1
```

**Predict first.** Juice Shop builds its pages with JavaScript. What would the ordinary spider miss?

<details><summary>Check your prediction</summary>Most of the app. It reads links in the HTML and does not run scripts. The AJAX spider uses a real browser. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>-j</code> adds that browser-based spider.
2. <code>-m 3</code> allows three minutes instead of one.
3. The longer crawl gives a bigger report and a slower scan, so many teams run it nightly.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm --network ___ -v "$PWD/zap-out:/zap/wrk:rw"
```
<details><summary>Check the blanks</summary><code>host</code></details>

### Run a time-limited full scan
Spider plus active scan against a disposable copy. Slow: plan for 20 minutes or more.
```bash
docker run --rm --network host -v "$PWD/zap-out:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-full-scan.py -t http://127.0.0.1:3000 \
  -m 5 -T 30 -r full.html -J full.json
# -m 5 caps the spider at 5 minutes; -T 30 stops the whole scan after 30 minutes
# active scans send many odd requests: only on your own throwaway copy
```

**Predict first.** How is this different from the baseline scan, and where may you run it?

<details><summary>Check your prediction</summary>It sends attack-like requests and may change or break data. Run it only against a throwaway copy you own. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>zap-full-scan.py</code> crawls first and then attacks what it found.
2. <code>-m 5</code> limits the crawl and <code>-T 30</code> limits the whole run.
3. The JSON report lets a script compare this run with the last.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm --network ___ -v "$PWD/zap-out:/zap/wrk:rw"
```
<details><summary>Check the blanks</summary><code>host</code></details>

### Scan an API from its OpenAPI definition
APIs are scanned from the spec, not by crawling.
```bash
docker run --rm --network host -v "$PWD/zap-out:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-api-scan.py -t http://127.0.0.1:8000/openapi.json \
  -f openapi -S -r api.html -J api.json
# -f sets the format (openapi, soap or graphql); -S is safe mode, skipping active attack rules
# drop -S only against a disposable test copy
```

**Predict first.** Why give ZAP the OpenAPI file and not just the address?

<details><summary>Check your prediction</summary>An API has no links to follow. The file lists every path and parameter, so ZAP knows what to test. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>-t</code> points to the definition and <code>-f openapi</code> gives its format.
2. <code>-S</code> is safe mode, which skips the active attacks.
3. If a path is missing from the file, it is not tested.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm --network ___ -v "$PWD/zap-out:/zap/wrk:rw"
```
<details><summary>Check the blanks</summary><code>host</code></details>

### A small API you own to practise on
A FastAPI app with login, per-user orders, an ownership check, a CORS allowlist and API headers. It serves its own `/openapi.json`.
```python
# api.py   run: pip install fastapi uvicorn ; uvicorn api:app --host 127.0.0.1 --port 8000
import os, secrets
from fastapi import FastAPI, Depends, HTTPException, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Orders API", version="1.0")
app.add_middleware(CORSMiddleware,
    allow_origins=["http://localhost:5173"],          # named origins only, never "*" with credentials
    allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"])

@app.middleware("http")
async def api_headers(request: Request, call_next):
    resp = await call_next(request)
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["Cache-Control"] = "no-store"
    resp.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    return resp

USERS = {"alice": os.environ.get("ALICE_PW", "change-me-a"), "bob": os.environ.get("BOB_PW", "change-me-b")}
TOKENS: dict = {}     # token -> username (in memory, demo only)
ORDERS: dict = {}     # id -> {"owner": ..., "item": ...}

class Login(BaseModel):
    username: str
    password: str

class Order(BaseModel):
    item: str

def current_user(authorization: str = Header(default="")) -> str:
    user = TOKENS.get(authorization.removeprefix("Bearer ").strip())
    if not user:
        raise HTTPException(401, "invalid token")
    return user

@app.post("/login")
def login(body: Login):
    expected = USERS.get(body.username, "")
    if not secrets.compare_digest(expected, body.password):   # constant-time compare
        raise HTTPException(401, "bad credentials")
    token = secrets.token_urlsafe(24)
    TOKENS[token] = body.username
    return {"token": token}

@app.post("/orders")
def create(order: Order, user: str = Depends(current_user)):
    oid = len(ORDERS) + 1
    ORDERS[oid] = {"owner": user, "item": order.item}
    return {"id": oid, "item": order.item}

@app.get("/orders/{oid}")
def read(oid: int, user: str = Depends(current_user)):
    o = ORDERS.get(oid)
    if not o or o["owner"] != user:        # ownership check: the BOLA defence
        raise HTTPException(404, "not found")
    return {"id": oid, "item": o["item"]}
```

**Predict first.** Bob asks for Alice's order. Why does he get 404 and not 403?

<details><summary>Check your prediction</summary>404 does not reveal that the order exists. A 403 would confirm that he guessed a real number. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. CORS allows one named origin and no wildcard.
2. The middleware adds safe headers to every response.
3. <code>current&#95;user</code> turns the token into a user before any order is read.
4. <code>o&#91;&quot;owner&quot;&#93; != user</code> is the ownership check, the defence against the most common API flaw.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import os, ___
```
<details><summary>Check the blanks</summary><code>secrets</code></details>

### Generate and edit a rules config file
Decide which rules fail the build, which warn and which are ignored, with a reason in the file.
```bash
# -g writes a template listing every rule at its default level
docker run --rm -v "$PWD/zap-out:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://127.0.0.1:3000 -g gen.conf
# edit into zap-rules.conf: columns are  ID <TAB> ACTION <TAB> name   (IGNORE, WARN or FAIL)
printf '%s\t%s\t%s\n' \
  10038 FAIL "Content Security Policy Header Not Set" \
  10020 FAIL "Anti-clickjacking Header" \
  10021 FAIL "X-Content-Type-Options Header Missing" \
  10096 IGNORE "Timestamp Disclosure (reviewed: build ids, not times)" > zap-out/zap-rules.conf
# use it with:  zap-baseline.py -t URL -c zap-rules.conf
```

**Predict first.** Which of the four rules would stop a pipeline, and which will never be shown?

<details><summary>Check your prediction</summary>The three marked FAIL stop it. 10096 is IGNORE, so it is hidden, and the reason is written beside it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>-g gen.conf</code> writes a list of every rule at its default level.
2. <code>printf &#x27;%s\t%s\t%s\n&#x27;</code> repeats for each group of three values, putting real tabs between them.
3. ZAP needs tabs, because spaces would break the file.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm -v "$PWD/zap-out:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:___
```
<details><summary>Check the blanks</summary><code>stable</code></details>

### Turn the exit code into a gate in a shell script
The same logic a CI job uses, runnable locally.
```bash
#!/usr/bin/env bash
set -uo pipefail
docker run --rm --network host -v "$PWD/zap-out:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t "${TARGET:-http://127.0.0.1:3000}" -c zap-rules.conf -I -r report.html -J report.json
code=$?                       # -I makes WARN alone exit 0, FAIL rules still exit 1
case $code in
  0) echo "gate passed" ;;
  1) echo "gate FAILED: a must-fix rule fired, see zap-out/report.html"; exit 1 ;;
  *) echo "scan error (code $code): do not trust this result"; exit 1 ;;
esac
```

**Predict first.** ZAP crashes with code 3. What does the script do, and why not pass?

<details><summary>Check your prediction</summary>It prints "scan error" and exits 1. A scan that did not run says nothing about safety. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>-e</code> is left out of <code>set</code>, so the script can read the exit code itself.
2. <code>code=$?</code> is saved straight away.
3. <code>-I</code> lets warnings pass while FAIL rules still return 1.
4. <code>case</code> handles passed, failed and unknown separately.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm --network ___ -v "$PWD/zap-out:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable
```
<details><summary>Check the blanks</summary><code>host</code></details>

### Summarise findings from the JSON report
Count alerts by risk and list rule IDs so you can triage quickly.
```bash
# riskdesc looks like "Medium (High)": risk then confidence in brackets
jq -r '.site[].alerts[] | [.riskdesc, .pluginid, .name, (.instances|length)] | @tsv' zap-out/report.json | sort
# totals per risk level
jq -r '.site[].alerts[].riskdesc' zap-out/report.json | sed 's/ (.*//' | sort | uniq -c
```

**Predict first.** What does the second command print for a report with 3 medium and 5 low alerts?

<details><summary>Check your prediction</summary>Two lines, <code>5 Low</code> and <code>3 Medium</code>. <code>sed</code> removes the confidence in brackets, and <code>uniq -c</code> counts. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first <code>jq</code> prints one row per alert: risk, rule, name and number of places.
2. <code>@tsv</code> puts tabs between the values, ready for a spreadsheet.
3. <code>sort</code> groups equal lines, which <code>uniq</code> needs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
jq -r '.site[].alerts[].riskdesc' zap-out/report.json | sed 's/ (.*//' | sort | ___ -c
```
<details><summary>Check the blanks</summary><code>uniq</code></details>

### Run a scan plan with the Automation Framework
A YAML plan describes the whole scan so it can live in Git and be reviewed.
```yaml
# plan.yaml   run: docker run --rm --network host -v "$PWD:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable zap.sh -cmd -autorun /zap/wrk/plan.yaml
env:
  contexts:
    - name: juice
      urls: ["http://127.0.0.1:3000"]
      includePaths: ["http://127.0.0.1:3000.*"]      # stay inside your own app
  parameters:
    failOnError: true
    progressToStdout: true
jobs:
  - type: spider
    parameters: { context: juice, maxDuration: 2 }   # minutes
  - type: passiveScan-wait
    parameters: { maxDuration: 5 }
  - type: report
    parameters: { template: traditional-html, reportDir: /zap/wrk, reportFile: plan-report.html }
```

**Predict first.** What stops the spider following a link to another website?

<details><summary>Check your prediction</summary><code>includePaths</code>. Only addresses that match the pattern belong to the context. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>env</code> sets the target and says to stop on errors.
2. Jobs run in order: crawl, wait for the passive checks, then report.
3. <code>passiveScan-wait</code> matters, because without it the report could be written too early.
4. The plan is a file in Git, so everyone runs the same scan.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
includePaths: ["http://127.0.0.1:3000.*"]      # stay ___ your own app
```
<details><summary>Check the blanks</summary><code>inside</code></details>

### Authenticated scan with a bearer token header
The simplest way to scan an API behind login: obtain a token from your own test account and have ZAP send it on every request.
```bash
# get a token for the test user (password comes from the environment, never typed into the repo)
TOKEN=$(curl -s -X POST http://127.0.0.1:8000/login -H 'Content-Type: application/json' \
  -d "{\"username\":\"alice\",\"password\":\"$ALICE_PW\"}" | jq -r .token)
docker run --rm --network host -v "$PWD/zap-out:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap-api-scan.py -t http://127.0.0.1:8000/openapi.json -f openapi -S -r api-auth.html \
  -z "-config replacer.full_list(0).description=auth \
      -config replacer.full_list(0).enabled=true \
      -config replacer.full_list(0).matchtype=REQ_HEADER \
      -config replacer.full_list(0).matchstr=Authorization \
      -config replacer.full_list(0).regex=false \
      -config replacer.full_list(0).replacement='Bearer $TOKEN'"   # replaces the header on every request
```

**Predict first.** Without the token, what would the scan of <code>/orders</code> mostly find?

<details><summary>Check your prediction</summary>401 responses. The scanner would test the login wall and never reach the code behind it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>curl | jq -r .token</code> logs in as a test user and keeps the token.
2. The <code>replacer</code> settings add an <code>Authorization</code> header to every request.
3. The password comes from the environment. Use a test account with little access.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm --network ___ -v "$PWD/zap-out:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable
```
<details><summary>Check the blanks</summary><code>host</code></details>

### Authenticated scan with a context, user and indicators
For a web app with a login form: define the login, the user, what logged-in looks like, and what to leave alone. Field names follow the Automation Framework docs; check them for your ZAP version.
```yaml
env:
  contexts:
    - name: shop
      urls: ["http://127.0.0.1:8080"]
      includePaths: ["http://127.0.0.1:8080.*"]
      excludePaths: ["http://127.0.0.1:8080/logout.*"]   # never let the scanner log itself out
      authentication:
        method: json
        parameters:
          loginRequestUrl: "http://127.0.0.1:8080/api/login"
          loginRequestBody: '{"username":"{%username%}","password":"{%password%}"}'
        verification:
          method: response
          loggedInRegex: "\\QLog out\\E"                 # text only a signed-in page shows
          loggedOutRegex: "\\QSign in\\E"
      users:
        - name: scan-user
          credentials:
            username: "scan-user"
            password: "${SCAN_PASSWORD}"                  # injected from a CI secret
jobs:
  - type: spider
    parameters: { context: shop, user: scan-user, maxDuration: 3 }
  - type: passiveScan-wait
  - type: report
    parameters: { template: traditional-html, reportDir: /zap/wrk, reportFile: auth-report.html }
```

**Predict first.** Why is <code>/logout</code> excluded?

<details><summary>Check your prediction</summary>The spider clicks every link. If it logged itself out, the rest of the scan would test only public pages. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>authentication</code> tells ZAP where and how to log in.
2. <code>loggedInRegex</code> and <code>loggedOutRegex</code> let ZAP see whether it is still signed in, and log in again if not.
3. <code>${SCAN&#95;PASSWORD}</code> is filled from the environment.
4. The spider runs as <code>scan-user</code>, so it sees what that user sees.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
excludePaths: ["http://127.0.0.1:8080/logout.*"]   # never let the ___ log itself out
```
<details><summary>Check the blanks</summary><code>scanner</code></details>

### Add security headers and hide the banner in nginx
One reverse-proxy change fixes the header findings for every route behind it.
```nginx
# /etc/nginx/conf.d/default.conf   proxy in front of the app on 127.0.0.1:3000
server {
    listen 8080;
    server_tokens off;                                           # hide the nginx version
    proxy_hide_header X-Powered-By;                              # drop framework banner from upstream
    add_header X-Content-Type-Options "nosniff" always;          # "always" also covers error responses
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Content-Security-Policy "default-src 'self'; img-src 'self' data:; frame-ancestors 'self'" always;
    # add HSTS only when the site is really served over HTTPS:
    # add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
    }
}
```

**Predict first.** The app returns a 500 page. Does it still carry the security headers?

<details><summary>Check your prediction</summary>Yes, because of <code>always</code>. Without that word, Nginx adds headers only to successful and redirect responses. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>server&#95;tokens off</code> hides the version, and <code>proxy&#95;hide&#95;header</code> removes the app's own banner.
2. Each <code>add&#95;header</code> sets one protection.
3. The HSTS line stays commented until HTTPS really works.
4. An <code>add&#95;header</code> inside a <code>location</code> would replace all of these, so keep them together.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
server_tokens off;                                           # ___ the nginx version
```
<details><summary>Check the blanks</summary><code>hide</code></details>

### Add helmet, a CORS allowlist and safe cookies in Express
The same fixes at framework level for a Node app.
```javascript
// npm install express helmet cors
const express = require('express'), helmet = require('helmet'), cors = require('cors');
const app = express();
app.disable('x-powered-by');                       // no framework banner
app.use(helmet());                                 // sensible default security headers
const allowed = ['https://app.example.com'];       // named origins only
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || allowed.includes(origin)),  // never reflect any origin
  credentials: true,                               // only safe because origin is an allowlist
}));
app.get('/login-demo', (req, res) => {
  res.cookie('sid', 'demo', { httpOnly: true, secure: true, sameSite: 'lax' }); // the three cookie flags
  res.json({ ok: true });
});
app.listen(3001, '127.0.0.1');
```

**Predict first.** A request comes from <code>https://evil.example</code>. What does the CORS setting do?

<details><summary>Check your prediction</summary>It leaves out the permission header, so that site's scripts cannot read the reply. The request still reaches the server, so CORS is not a login check. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>helmet()</code> sets a group of safe headers in one line.
2. The origin function allows only names in the list, and requests with no origin.
3. <code>httpOnly</code> hides the cookie from scripts, <code>secure</code> limits it to HTTPS, and <code>sameSite</code> limits cross-site use.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
const ___ = require('express'), helmet = require('helmet'), cors = require('cors');
```
<details><summary>Check the blanks</summary><code>express</code></details>

### Verify the fixes with curl
Before you re-run the scanner, prove the headers and CORS behaviour by hand.
```bash
# response headers only: look for the ones you added
curl -sI http://127.0.0.1:8080 | grep -i -E 'content-security|x-content-type|x-frame|referrer|server|x-powered'
# CORS check: an unlisted origin must NOT be echoed back
curl -sI http://127.0.0.1:8000/orders/1 -H 'Origin: https://not-allowed.example' | grep -i access-control || echo "no CORS header: good"
# cookie flags: look for HttpOnly; Secure; SameSite
curl -sI http://127.0.0.1:3001/login-demo | grep -i set-cookie
```

**Predict first.** The second command prints "no CORS header: good". Why is nothing the right answer?

<details><summary>Check your prediction</summary>The origin was not on the list, so the server should not mention it. If it echoed the origin back, any website could read the replies. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>curl -sI</code> fetches headers only.
2. <code>grep -i -E</code> keeps the ones you added, plus the banners that should be gone.
3. The last command checks the three cookie flags.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -sI http://127.0.0.1:8080 | ___ -i -E 'content-security|x-content-type|x-frame|referrer|server|x-powered'
```
<details><summary>Check the blanks</summary><code>grep</code></details>

### Test authorization yourself with pytest
Scanners cannot know whose object is whose, so write the ownership test once and run it on every build.
```python
# test_authz.py   run: ALICE_PW=... BOB_PW=... pytest -q   (needs: pip install pytest requests)
import os, requests
BASE = os.getenv("BASE", "http://127.0.0.1:8000")

def token(user, pw_env):
    r = requests.post(f"{BASE}/login", json={"username": user, "password": os.environ[pw_env]}, timeout=5)
    r.raise_for_status()
    return {"Authorization": "Bearer " + r.json()["token"]}

def test_bob_cannot_read_alices_order():
    alice, bob = token("alice", "ALICE_PW"), token("bob", "BOB_PW")
    oid = requests.post(f"{BASE}/orders", json={"item": "book"}, headers=alice, timeout=5).json()["id"]
    assert requests.get(f"{BASE}/orders/{oid}", headers=alice, timeout=5).status_code == 200
    assert requests.get(f"{BASE}/orders/{oid}", headers=bob, timeout=5).status_code in (403, 404)

def test_no_token_is_rejected():
    assert requests.get(f"{BASE}/orders/1", timeout=5).status_code == 401
```

**Predict first.** Would a scanner find that Bob can read Alice's order?

<details><summary>Check your prediction</summary>Usually not. It cannot know whose order is whose. That rule belongs to your app, so you test it yourself. Output checked by running it.</details>

**Trace it.**

1. <code>token()</code> logs in and returns the header for one user.
2. Alice creates an order and reads it, which proves the normal case works.
3. Bob asks for the same order and must get 403 or 404.
4. The second test checks that no token gives 401.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import os, ___
```
<details><summary>Check the blanks</summary><code>requests</code></details>

### Run app and scan together with Docker Compose
One command starts the app, waits for health, then runs the scan; the scan container reaches the app by service name.
```yaml
# compose.yaml   run: docker compose up --abort-on-container-exit --exit-code-from zap
services:
  app:
    image: bkimminich/juice-shop
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:3000').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 5s
      retries: 20
  zap:
    image: ghcr.io/zaproxy/zaproxy:stable
    depends_on:
      app: { condition: service_healthy }     # do not scan a half-started app
    user: root                                 # lets the demo write the mounted report folder
    volumes: ["./zap-out:/zap/wrk:rw"]
    command: zap-baseline.py -t http://app:3000 -I -r report.html -J report.json
```

**Predict first.** Why can ZAP use <code>http://app:3000</code> here and not <code>localhost</code>?

<details><summary>Check your prediction</summary>Both containers share a Compose network, where the service name is the address. <code>localhost</code> inside the ZAP container is ZAP itself. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The health check runs a small Node script, because the image may not have curl.
2. <code>condition: service&#95;healthy</code> holds the scan back until the app answers.
3. <code>--exit-code-from zap</code> makes the whole command return ZAP's result.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
user: root                                 # ___ the demo write the mounted report folder
```
<details><summary>Check the blanks</summary><code>lets</code></details>

### GitHub Actions workflow with a DAST gate
Baseline scan on every pull request, deeper scan on a schedule, report always uploaded.
```yaml
# .github/workflows/dast.yml
name: dast
on:
  pull_request:
  schedule: [{ cron: "0 2 * * 1" }]            # weekly, Monday 02:00 UTC
permissions:
  contents: read                                # least privilege for the token
jobs:
  zap:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Start the app under test
        run: |
          docker compose up -d --build app
          for i in $(seq 1 30); do curl -sf http://127.0.0.1:3000/health && break; sleep 2; done
      - name: ZAP scan
        run: |
          mkdir -p zap-out && chmod 777 zap-out
          MODE=zap-baseline.py; [ "${{ github.event_name }}" = "schedule" ] && MODE=zap-full-scan.py
          docker run --rm --network host -v "$PWD/zap-out:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
            $MODE -t http://127.0.0.1:3000 -c zap-rules.conf -I -r report.html -J report.json
      - uses: actions/upload-artifact@v4
        if: always()                            # keep the report even when the gate fails
        with: { name: zap-report, path: zap-out/ }
```

**Predict first.** A developer opens a pull request on a Tuesday. Which scan runs?

<details><summary>Check your prediction</summary>The baseline. The full scan runs only on the schedule, Mondays at 02:00 UTC. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The app is started, and the loop waits up to a minute for it.
2. <code>MODE</code> picks the script from the event name.
3. <code>-c zap-rules.conf</code> applies your rules. The file must be in <code>zap-out</code>, the folder mounted into ZAP.
4. <code>if: always()</code> saves the report even when the gate fails, which is when you need it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
contents: read                                # ___ privilege for the token
```
<details><summary>Check the blanks</summary><code>least</code></details>

### Prepare a report for AI triage without leaking secrets
Strip risky fields, then hand only the alert summaries to a model. A person still reviews every suggestion.
```bash
# keep rule, risk, name, URLs and solution; drop evidence, request and response bodies, cookies
jq '[.site[].alerts[] | {pluginid, name, riskdesc, solution, urls: [.instances[].uri] | unique}]' \
  zap-out/report.json > zap-out/for-triage.json
# check nothing sensitive slipped in before sharing anywhere
grep -i -E 'authorization|bearer|set-cookie|password|token' zap-out/for-triage.json && echo "REVIEW BEFORE SHARING" || echo "looks clean"
# prompt idea: "Group these alerts by root cause. Mark each likely real, likely false positive, or needs human.
# Propose the smallest fix as a diff and the test that proves it. Do not suggest anything outside our own app."
```

**Predict first.** Why remove the evidence and the request bodies before asking an AI?

<details><summary>Check your prediction</summary>They can hold tokens, cookies or personal data. The rule, the risk and the address are enough to group findings. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>jq</code> builds a new list with only the named fields.
2. <code>unique</code> removes repeated addresses.
3. <code>grep</code> then looks for words that suggest a secret and prints a warning if it finds one.
4. Read the file yourself too, because addresses can also contain tokens.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
grep -i -E 'authorization|bearer|set-cookie|password|token' zap-out/for-triage.json && ___ "REVIEW BEFORE SHARING" || echo "looks clean"
```
<details><summary>Check the blanks</summary><code>echo</code></details>

### Audit your own web root for files that must not be public
Start a throwaway local server with some bad files, list what is exposed, fix it and re-check. It only talks to 127.0.0.1. Save it as `exposure_audit.py`.
```python
"""Audit YOUR OWN web server for files that should never be public. Runs against a throwaway local server only."""
import http.server, os, tempfile, threading, urllib.request, urllib.error, functools

root = tempfile.mkdtemp()
for rel, text in {"index.html": "hello", ".env": "DB_PASSWORD=not-a-real-secret", ".git/HEAD": "ref: refs/heads/main",
                  "backup.zip": "PK", "admin/index.html": "admin"}.items():
    os.makedirs(os.path.dirname(os.path.join(root, rel)) or root, exist_ok=True)
    open(os.path.join(root, rel), "w").write(text)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=root))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}"

SENSITIVE = [".env", ".git/HEAD", "backup.zip", "config.yml", "id_rsa", "admin/"]   # paths a defender checks on their own site

def audit(base):
    findings = []
    for path in SENSITIVE:
        try:
            code = urllib.request.urlopen(f"{base}/{path}").status
        except urllib.error.HTTPError as e:
            code = e.code
        if code == 200: findings.append(path)
    return findings

found = audit(base)
print("exposed:", found)
assert found == [".env", ".git/HEAD", "backup.zip", "admin/"]

for rel in (".env", ".git/HEAD", "backup.zip"):            # the fix: remove them from the web root (deny them at the server in real life)
    os.remove(os.path.join(root, rel))
print("after fix:", audit(base))
assert audit(base) == ["admin/"]                           # admin/ is still public: the report says it needs authentication, not just removal
server.shutdown()
```

**Predict first.** Which paths does the first audit report, and which one is still exposed after the fix? <details><summary>Check your prediction</summary>It reports `.env`, `.git/HEAD`, `backup.zip` and `admin/`. After the three files are removed only `admin/` remains, because deleting files does not add a login to an admin page. Run it to confirm.</details>

**Trace it.**
1. A temporary folder is filled with a normal page and four risky items.
2. A local server on a random port serves that folder, on 127.0.0.1 only.
3. `audit` requests each sensitive path and records those that answer 200.
4. The fix removes three files; the re-check still lists `admin/`, which needs authentication.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
code = urllib.request.urlopen(f"{base}/{path}").___
```
<details><summary>Check the blanks</summary><code>status</code></details>

## Try it
### Lab 1: Baseline scan of Juice Shop
Goal: run your first ZAP baseline scan against a target on your own laptop and read the report.
1. Start Juice Shop on loopback with the first example (`docker run ... 127.0.0.1:3000:3000`).
2. Create `zap-out` with `chmod 777` and run the baseline scan with `-r report.html -J report.json`.
3. Open `zap-out/report.html`. Find the alert for rule 10038 and read its evidence and solution text.
4. Run the `jq` summary command to count alerts per risk level.
5. Stop the target with `docker stop juice`.

**Verify:** the scan output ends with a line like `FAIL-NEW: 0 FAIL-INPROG: 0 WARN-NEW: 8 WARN-INPROG: 0 INFO: 0 IGNORE: 0 PASS: 58` (the numbers vary by version), `echo $?` printed `2`, and `ls zap-out` shows `report.html` and `report.json`.

### Lab 2: Fix headers, then prove it with a re-scan
Goal: put your own nginx in front of the target, add security headers, and watch the warnings fall.
1. Restart Juice Shop on `127.0.0.1:3000` and save your Lab 1 `report.json` as `before.json`.
2. Save the nginx config from the examples as `default.conf` (listen 8080, proxy to port 3000).
3. Run `docker run -d --name proxy --rm --network host -v "$PWD/default.conf:/etc/nginx/conf.d/default.conf:ro" nginx:stable`.
4. Check by hand: `curl -sI http://127.0.0.1:8080 | grep -i content-security`.
5. Scan the proxy: same baseline command with `-t http://127.0.0.1:8080` and `-J after.json`.
6. Compare: `jq '[.site[].alerts[].pluginid]|length' before.json after.json`.

**Verify:** the `curl` command prints your `Content-Security-Policy` line, the alert for 10038 no longer appears in `after.json` (`jq -r '.site[].alerts[].pluginid' after.json | grep -c 10038` prints `0`), and the total alert count is lower than before. Clean up with `docker stop proxy juice`.

### Lab 3: Scan and test your own API, including authentication
Goal: scan an API from its OpenAPI file, scan again with a token, and add an authorization test.
1. Create a virtualenv, `pip install fastapi uvicorn pytest requests`, save `api.py` from the examples, and run `ALICE_PW=a-long-test-pw-1 BOB_PW=b-long-test-pw-2 uvicorn api:app --host 127.0.0.1 --port 8000`.
2. Open `http://127.0.0.1:8000/openapi.json` to confirm the spec is served.
3. Run the API scan with `-S` and read `api.html`.
4. Get a token for alice and run the authenticated version with the `replacer` header.
5. Save `test_authz.py` and run `pytest -q` with the same two environment variables.
6. Break it on purpose: delete the `o["owner"] != user` check, rerun pytest, watch the test fail, then restore the check.

**Verify:** `curl -s http://127.0.0.1:8000/openapi.json | jq -r .info.title` prints `Orders API`; the scan prints a `FAIL-NEW`/`WARN-NEW` summary and exit code `0` or `2`; `pytest -q` prints `2 passed` with the check in place and `1 failed, 1 passed` after you remove it.

### Lab 4: Take your app through the pipeline with a DAST gate
Goal: connect DAST to the running project idea, one app taken through build, scan, gate and fix.
1. Put your Orders API (or any small app you own) in a Git repo with a `Dockerfile` and a `compose.yaml` that starts it and exposes `/health`.
2. Add `zap-rules.conf` from the examples with 10038, 10020 and 10021 set to FAIL.
3. Add `.github/workflows/dast.yml` from the examples, pointing at your app's port. Store test passwords as repository secrets, not in the file.
4. Open a pull request and watch the job. If your headers are missing, the gate should turn red.
5. Fix the headers in code or proxy, push again, and confirm the job turns green.
6. Download the `zap-report` artifact and write a three-line triage note: one fixed, one accepted with reason, one false positive with evidence.

**Verify:** in the Actions run, the first attempt shows a failed `ZAP scan` step with `FAIL-NEW: 3` (or your count), the second attempt shows `FAIL-NEW: 0`, and the run page lists an artifact named `zap-report` containing `report.html`.

## Common mistakes
- **Report says "0 alerts" yet the app is clearly broken** — the scan hit a startup error page or the wrong URL → wait for a health check before scanning and open the report's site list to confirm real pages were visited.
- **`Permission denied` writing the report** — the ZAP container user cannot write the mounted folder → `chmod 777 zap-out` for the lab, or `chown` it to the container user; keep the mount at `/zap/wrk`.
- **Scan cannot reach the app (`Failed to connect`)** — `localhost` inside the container means the container itself → use `--network host` on Linux, a shared Docker network with the service name, or the host's address.
- **Pulling `owasp/zap2docker-stable` fails or is outdated** — the old image name is deprecated → use `ghcr.io/zaproxy/zaproxy:stable`.
- **Authenticated scan finds nothing new** — no user defined in the context, or the session expired → define at least one user and set logged-in and logged-out indicators.
- **Scan keeps getting logged out partway** — the crawler followed the logout link → add the logout URL to the context's excluded paths.
- **Only the home page is found on a React or Vue app** — the normal spider cannot run JavaScript → add `-j` for the AJAX spider.
- **Full scan runs on every commit and slows the team down** — wrong depth for the trigger → baseline per pull request, full scan on a schedule.
- **API scan reports almost nothing** — no spec imported, so ZAP only saw the root URL → pass the OpenAPI file with `-f openapi` and confirm endpoints appear in the log.
- **Every alert treated as a real vulnerability** — scanner confidence was ignored → reproduce with curl, read the evidence, and mark confirmed false positives in the config with a reason.
- **Suppressed a whole rule because one URL was noisy** — the IGNORE line has no scope or reason → keep the rule on, handle the exception narrowly, and document why.
- **Fix added but alert remains** — the header is set in the app but stripped or duplicated by a proxy, or only on 200 responses → test with `curl -sI` against the exact URL ZAP scanned and use `add_header ... always` in nginx.
- **Gate never fails** — rules stay at WARN and `-I` is on → set must-fix rules to FAIL in the config file.
- **Opening the HTML report inside a CI viewer looks broken** — styles are blocked by the viewer → download the artifact and open it locally.
- **CORS "fixed" with a wildcard** — `*` plus credentials is rejected by browsers and unsafe when reflected → allow a named list of origins.

## Security notes
- Scan only systems you own or hold written permission to test, with scope and time window agreed. Unauthorised scanning is illegal in most countries.
- Run active and full scans only against disposable test copies with fake data; production gets baseline-level checks at most, and only with the owner's approval.
- Bind practice targets to `127.0.0.1`. An intentionally vulnerable app on `0.0.0.0` is a free foothold for anyone on the same network.
- Use dedicated low-privilege test accounts for authenticated scans. Never use real admin or customer credentials. Store passwords and tokens in CI secrets and rotate them.
- Scan reports contain cookies, tokens, internal URLs and sometimes personal data. Treat them as sensitive: restrict artifact access, set a retention period, and strip them before sharing with an AI service.
- Give the CI job the least privilege it needs (`permissions: contents: read`), pin action versions, and prefer short-lived credentials over stored keys.
- Fix in layers: security headers and CORS allowlist at the proxy or framework, secure cookie flags, short-lived tokens, hashed passwords, rate limiting on login, an ownership check on every object lookup.
- Keep an API inventory. Old versions, test endpoints and undocumented routes are risks you cannot scan if you do not know they exist.
- DAST does not prove the absence of flaws. Broken access control, business-logic abuse and design flaws need authorization tests, code review and threat modelling.
- With AI helpers, keep a human approving every fix and every suppression, send only redacted data, and let the re-scan and your tests, not the model, decide whether a fix worked.
- Route confirmed findings into a tracker (DefectDojo or a ticket system) with an owner and a due date, so triage decisions are auditable.

## Interview questions
**Q:** What is DAST and how does it differ from SAST?
**A:** DAST tests a running application from outside with no source access (black-box); SAST analyses source code without running it (white-box). DAST finds runtime and configuration issues, SAST points to exact lines, and they complement each other.

**Q:** Name two kinds of problems DAST finds that SAST usually cannot.
**A:** Missing or wrong security headers, insecure cookies, and misconfigured CORS or servers are visible only in real responses. Issues introduced by the proxy, load balancer or deployment config are also invisible to source analysis.

**Q:** What are the two core stages of a DAST scan?
**A:** First crawling (spidering) to discover pages and parameters, then testing those targets, passively by reading responses and actively by sending crafted requests.

**Q:** Why use the AJAX spider?
**A:** The regular spider only follows links present in the raw HTML. The AJAX spider runs a real or headless browser, so it finds links and routes that JavaScript creates in single-page apps.

**Q:** Baseline scan versus full scan?
**A:** Baseline spiders briefly and only checks passively, so it is fast and safe enough for every pull request. Full scan adds a long spider and an active scan, so it is slow and intrusive and belongs on a test environment on a schedule or before release.

**Q:** Why can't you spider an API like a website?
**A:** API endpoints do not link to each other and their parameters are not visible. The scanner needs a definition (OpenAPI, SOAP WSDL or GraphQL schema) to know the endpoints, methods and parameters.

**Q:** How do you make ZAP scan behind a login?
**A:** Define a context, an authentication method, and a test user, then add logged-in and logged-out indicators so ZAP can detect session loss. Exclude the logout URL and use a low-privilege test account. For APIs, sending a bearer token header is often enough.

**Q:** Why must at least one user be defined, and the logout URL excluded?
**A:** Without a user object ZAP skips authentication entirely. If the logout URL is in scope the crawler visits it and ends its own session mid-scan.

**Q:** A scan reports a High-risk alert. What do you do first?
**A:** Read the evidence and reproduce it by hand rather than trust the label. Check confidence, reachability and impact, then decide to fix, accept with reason, mark false positive, or defer with a ticket.

**Q:** Give an example of a false positive and how you record it.
**A:** A path-traversal alert where the server returned HTTP 200 with an empty body is a common one. Record the rule ID, URL pattern and reason in the rules config or an alert filter so the decision is reviewable.

**Q:** How do you make a ZAP scan fail a CI build?
**A:** Use the rules config file to set chosen rule IDs to FAIL; the script then exits with code 1. Use `-I` so warnings alone do not fail, and treat exit code 3 as a broken scan.

**Q:** Which OWASP Top 10 areas does DAST cover well, and which poorly?
**A:** Well: Security Misconfiguration, cookie and session handling, some injection classes. Poorly: Broken Access Control, Insecure Design and business-logic flaws, which need authorization tests and design review.

**Q:** What is BOLA and how do you defend against it?
**A:** Broken Object Level Authorization means a user can access another user's object by changing an identifier. Defend by checking ownership on every lookup on the server side, and prove it with an automated two-user test.

**Q:** Scenario: the team wants a full active scan on every commit. What do you advise?
**A:** It slows delivery and is intrusive. Run baseline on every pull request, the API scan when the spec changes, and a full scan nightly or weekly on a disposable environment with reports kept as artifacts.

**Q:** Scenario: a scan against the staging site shows no findings, but a developer says staging was broken that day. Why?
**A:** The app may have been down or returned an error page, so the scanner tested nothing useful. Add a health-check wait before the scan and verify the report lists real URLs.

**Q:** How can AI help with DAST results, and what are the guardrails?
**A:** It can group alerts by root cause, explain rules, and draft a fix and test. Redact secrets before sharing, never let it merge changes or edit suppressions alone, and require human review plus a re-scan.

**Q:** Why is `Access-Control-Allow-Origin: *` with credentials a problem?
**A:** Browsers reject that combination, and the workaround of reflecting any Origin lets any website read authenticated responses. Use an allowlist of named origins.

## Quiz
### Which statement best describes DAST?
- [ ] It reads your source code to find insecure patterns
- [x] It tests a running application from the outside without seeing source code
- [ ] It scans container images for known CVEs
- [ ] It checks Terraform files for misconfigurations
> DAST is black-box testing of a live app; reading code is SAST, image CVEs are container scanning, and Terraform checks are IaC scanning.

### Which ZAP Docker script is the right choice for every pull request?
- [x] zap-baseline.py
- [ ] zap-full-scan.py
- [ ] zap-api-scan.py with no spec
- [ ] zap.sh with an unlimited active scan
> The baseline script spiders briefly and only checks passively, so it is fast and non-intrusive enough for every PR.

### Why does ZAP need an OpenAPI file to scan an API well?
- [ ] OpenAPI files make scans faster by skipping authentication
- [ ] ZAP can only read JSON
- [x] Endpoints and parameters of an API cannot be discovered by following links
- [ ] It is required to make the HTML report
> APIs do not link their endpoints together, so the definition tells the scanner what exists.

### What happens if the logout URL is left in scope during an authenticated scan?
- [ ] ZAP skips it automatically
- [x] The crawler may visit it and end its own session
- [ ] The report becomes encrypted
- [ ] Passive scanning stops
> Visiting logout destroys the session, so the rest of the scan runs unauthenticated; exclude that URL.

### A High-risk alert has Low confidence and the response body is empty. What is the best next step?
- [ ] Fail the release immediately
- [ ] Delete the rule from the scanner
- [x] Reproduce it by hand, read the evidence, and record the verdict with a reason
- [ ] Ignore every alert from that scan
> Risk is not proof; verifying the evidence separates real issues from false positives and leaves an audit trail.

### Which defence best prevents Broken Object Level Authorization?
- [ ] Adding a Content-Security-Policy header
- [ ] Enabling the AJAX spider
- [x] Checking on the server that the caller owns the requested object
- [ ] Using HTTPS only
> BOLA is an authorization flaw; only a server-side ownership check on every lookup stops it, and headers or TLS do not.

### What is a safe CORS setup for an API used by one front end with cookies or tokens?
- [ ] Allow all origins with a wildcard
- [ ] Echo back whatever Origin header arrives
- [x] Allow a named list of trusted origins
- [ ] Disable the same-origin policy in the browser
> An allowlist of known origins is the only safe approach; a wildcard or reflection exposes responses to any site.

### Which exit code from a ZAP script means the scan itself failed?
- [ ] 0
- [ ] 1
- [ ] 2
- [x] 3
> 0 is clean, 1 means a FAIL rule fired, 2 means warnings, and 3 means another failure such as a scan error.

### Where is the right place to run an active full scan?
- [ ] Against a competitor's site to compare
- [ ] Against production during peak hours
- [x] Against a disposable test copy of your own app, with permission
- [ ] Against any public site that looks outdated
> Active scans are intrusive and legal only against systems you own or are authorised to test, ideally disposable copies.

### Which Docker image name should you use for ZAP in 2026?
- [ ] owasp/zap2docker-stable
- [ ] zap/latest
- [x] ghcr.io/zaproxy/zaproxy:stable
- [ ] zaproxy/baseline-only
> The older zap2docker image names are deprecated; the project publishes on GHCR.

### Recall (DevSecOps): what does DAST test?
- [ ] Source code only
- [x] A running application
- [ ] Dependencies only
- [ ] Commit messages
> DAST tests a live app.

### Recall (Docker): how can ZAP be run without installation?
- [ ] By email
- [x] As a container image
- [ ] On paper
- [ ] Only on Windows
> ZAP ships a Docker image.

### Recall (Secure Code): which scanner reads source without running it?
- [x] SAST
- [ ] DAST
- [ ] Ping
- [ ] DNS
> SAST reads code.

### You find `.env` served from your web root. What is the best fix?
- [ ] Rename it
- [x] Remove it from the web root, deny such paths and rotate any secrets it held
- [ ] Ignore it because the URL is unlisted
- [ ] Add a banner
> Assume it was read: rotate the secrets.

### When may you run a port or content scan against a server?
- [ ] Any server on the internet
- [x] Only systems you own or have written permission to test
- [ ] Only at night
- [ ] Only with Burp Suite
> Scope and permission come first.

## Cheat sheet
| Command / term | What it does |
|---|---|
| DAST | Tests a running app from outside, black-box |
| SAST / SCA | Reads source code / checks dependencies for known CVEs |
| ZAP | OWASP Zed Attack Proxy, free DAST tool |
| `ghcr.io/zaproxy/zaproxy:stable` | Official ZAP Docker image in 2026 |
| `zap-baseline.py -t URL` | Fast passive scan, spider about 1 minute |
| `zap-full-scan.py -t URL` | Spider plus active scan, slow, test env only |
| `zap-api-scan.py -t SPEC -f openapi` | Scan an API from its definition |
| `-r` / `-J` / `-w` | Write HTML / JSON / Markdown report into `/zap/wrk` |
| `-j` | Add the AJAX spider (JavaScript-built links) |
| `-m N` / `-T N` | Spider limit in minutes / whole-scan limit in minutes |
| `-S` | API scan safe mode, skip active attack rules |
| `-c file` / `-g file` | Use rules config / generate a template config |
| `-I` | Do not fail the job on warnings only |
| Exit codes 0 1 2 3 | Clean / FAIL rule / WARN / scan error |
| `-v "$PWD/zap-out:/zap/wrk:rw"` | Mount where reports are written |
| `--network host` | Lets the container reach `127.0.0.1` on Linux |
| `zap.sh -cmd -autorun plan.yaml` | Run an Automation Framework plan |
| Context | The set of URLs ZAP treats as your app |
| Scan policy | Which test categories run, with threshold and strength |
| Passive vs active | Read responses only / send crafted requests |
| Risk and confidence | Impact if true / how sure the tool is |
| Logged-in indicator | Pattern proving the session is valid |
| Rule 10038 | CSP header not set |
| Rule 10020 / 10021 | Anti-clickjacking / nosniff header missing |
| `Content-Security-Policy` | Limits where scripts, frames and images load from |
| `HttpOnly; Secure; SameSite` | The three cookie hardening flags |
| CORS allowlist | Named trusted origins, never `*` with credentials |
| OWASP Top 10 | Common web app risks to defend against |
| API Security Top 10 (2023) | Same idea for APIs, starts with BOLA |
| BOLA | Reading another user's object by changing an ID |
| False positive | Alert that is not a real flaw, record with reason |

## Go deeper
- P05 TryHackMe DevSecOps path, DAST room walkthrough (Tasks 1-8) — spider versus AJAX spider, scan policy tuning, authenticated scans with contexts and indicators, OpenAPI import and a baseline stage in a Jenkins pipeline.
- DevSecOps Zero to Hero (Abhishek Veeramalla), SAST, SCA and DAST part — how DAST sits beside SonarQube and dependency scanning, and a ZAP run against Juice Shop in Docker.
- DevSecOps Masterclass 2026 syllabus, "DAST: OWASP ZAP Explained + Full DAST Practical" — the topic list this lesson is built around, extended with current 2026 practice.
- ZAP documentation — https://www.zaproxy.org/docs/ (Docker scans, Automation Framework, authentication)
- ZAP Docker guide — https://www.zaproxy.org/docs/docker/
- OWASP Top 10 — https://owasp.org/www-project-top-ten/
- OWASP API Security Project — https://owasp.org/API-Security/
- OWASP Juice Shop — https://owasp.org/www-project-juice-shop/
