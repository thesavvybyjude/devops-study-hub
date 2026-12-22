---
id: spec-driven-dev
title: "Spec-Driven Development with AI Agents"
group: Bonus Engineering
order: 48
level: intermediate
time: 16h
summary: Write the spec before the code, so people, tests and AI coding agents all build the same thing, with testable requirements, design docs, decision records, API contracts, a traceability check and a review routine for agent-written code.
clear: true
---
## Overview
Spec-driven development (SDD) means writing a short, structured description of what you are building before you write the code, and treating that description as the thing the code is checked against. The spec is not a long document that nobody reads. It is a handful of small files: testable requirements, a design note, decision records, an API contract and a task list.

It matters more now because AI coding agents write much of the code. An agent given a vague prompt guesses, and the guesses compound into "vibe coding": code that runs but nobody can explain or trust. An agent given a clear spec builds against something you can check. You stop reading code for vibes and start reviewing it against requirements.

In this module you learn each artifact, the sentence patterns (EARS) that make requirements testable, how to link every requirement to a test with a small script, how to describe an API in OpenAPI and check responses against it, how the GitHub Spec Kit workflow structures an agent session, and how to review agent output and handle change without letting the spec rot. The running example is the Savvy Links service from the System Design module, so the two modules fit together.

**You will be able to:**
- Explain spec-driven development and its artifacts.
- Write requirements in EARS and trace them to tests.
- Write design docs, ADRs and OpenAPI contracts.
- Use Spec Kit, review AI-written code against the spec and manage drift.

**Before you start:** You know Git ([Git](#git)), APIs ([Architecture](#architecture)) and testing basics ([Secure Code](#secure-code)).

## Why it matters
**Before:** you ask an agent to "add a rate limiter". It picks a library, invents a limit of 100 per minute, returns the wrong status code and breaks two older tests. Nobody wrote down what the limit should be, what happens when Redis is down or which responses clients expect. You find the gaps in production.

**After:** a half-page requirement says "if a client creates more than 10 links in a minute, the system shall answer 429 with a Retry-After header" and "while the rate-limit store is unavailable, the system shall allow link creation". A test is named after each requirement, a script proves every requirement has one, and the agent's diff is reviewed against the list. The gaps appear in a 10-minute review, not in an incident.

**Real-world example:** Amazon's Kiro and GitHub's Spec Kit both structure agent work around written requirements, a design and a task list. The bet behind them is that the quality of agent output follows the quality of the written intent. The idea is old (requirements and design documents are classic engineering), and the new part is that an agent can act on a precise spec quickly, so a mistake in the spec is also built quickly.

## Diagram
```mermaid
flowchart LR
    REQ[Requirements EARS] --> DES[Design doc and ADRs]
    DES --> API[API contract]
    API --> TASK[Small tasks]
    TASK --> CODE[Code and tests by you or an agent]
    CODE --> VER[Verify against the spec]
    VER -.->|learned something| REQ
```
The loop at the end matters most. When implementation teaches you something, you update the spec first and the code second, so the spec stays true.

## Core concepts
### What spec-driven development is
Think of a tailor. You do not hand over cloth and say "make something nice". You agree measurements, style and delivery date, and both of you can check the finished suit against that agreement. A spec is that agreement for software, written before the cutting starts.

Precisely, SDD means writing a structured specification first and using it as the source of truth for humans, tests and AI agents. Writers on the subject describe three levels of rigor. **Spec-first**: write the spec, build from it, and it may go stale afterwards. **Spec-anchored**: keep the spec up to date alongside the code as the feature evolves, which is the sensible default. **Spec-as-source**: the spec is the only thing a human edits and the code is generated from it, which is still experimental.

A common myth is that SDD equals waterfall. It does not. A good spec is short, written per feature, and changed whenever you learn something. You write a page, build a slice, learn, and update the page.

<!-- simple: A tailor takes measurements before cutting cloth. A spec comes before code. -->
<!-- deep: The spec is the source of truth; code implements it. -->

### The artifacts and how they connect
Each artifact answers one question, and keeping them separate stops any single document from turning into a swamp.

| Artifact | Answers | Size |
|---|---|---|
| `requirements.md` | What must happen, and how will we know? | 1 page, testable sentences |
| `design.md` | How will we build it, and what did we reject? | 1 to 3 pages, one diagram |
| ADRs (`docs/adr/`) | Why did we choose option A over B? | Half a page each |
| `openapi.yaml` | Exactly what goes in and out of the API? | Every endpoint, request, response and error |
| `tasks.md` | In what order do we build it? | 30 to 90 minute tasks, each with a check |

They connect through IDs. A requirement has an ID such as R3.1, a test carries that ID in its name, a task lists the requirement IDs it satisfies and an ADR names the requirement that forced the decision. That chain, called **traceability**, is what lets you answer "is everything covered?" with a command instead of a feeling.

<!-- simple: Each artifact answers one question. -->
<!-- deep: Requirements, design, tasks, tests and decisions kept separate. -->

### Requirements in EARS
Vague requirements make vague software. **EARS** (Easy Approach to Requirements Syntax) gives every requirement one of a few sentence shapes, and each shape turns straight into a test.

| Pattern | Shape | Example |
|---|---|---|
| Ubiquitous | The system shall … | The system shall return a code of at most 7 characters. |
| Event-driven | When …, the system shall … | When a client requests an unknown code, the system shall answer 404. |
| State-driven | While …, the system shall … | While Redis is unavailable, the system shall allow link creation. |
| Unwanted behaviour | If …, then the system shall … | If a client exceeds 10 creations a minute, then the system shall answer 429. |
| Optional feature | Where …, the system shall … | Where a custom alias is supplied, the system shall reject it if taken. |

Write each requirement as one sentence with one measurable outcome. Give it an ID. If a sentence needs the word "and" to join two behaviours, split it into two requirements so each can be tested alone. Convert "fast" into a number and "secure" into a specific rule.

<!-- simple: Vague requirements make vague software. -->
<!-- deep: EARS templates: when, while, if/then. -->

### Traceability from requirement to test
A requirement without a test is a wish. A test without a requirement is a mystery. Traceability links them both ways, and the simplest working version needs no tool: put the requirement ID in the test name.

For example, `test_R3_1_eleventh_request_in_a_minute_is_429` proves requirement R3.1. A ten-line script then reads the requirements file and the test files and reports which requirements have no test and which tests name a requirement that does not exist. Run it in CI, and a missing test fails the build.

Write the test name before the code. It forces you to know what "done" means, and when an agent builds the feature, the test is the pass or fail line it cannot argue with. Keep tests small: one behaviour per test, so a failure points at one requirement.

<!-- simple: A requirement without a test is a wish. -->
<!-- deep: Traceability from requirement ID to test. -->

### Design docs
The requirements say what. The **design doc** says how, and, more importantly, what you decided not to do. Engineers at large companies write them for any change that is hard to reverse, because a page of thinking is cheaper than a week of rework.

A useful design doc is one to three pages with these parts: context (the problem in a paragraph), goals, **non-goals** (explicitly what this will not do, which prevents scope creep), the proposed design with one diagram, **alternatives considered** with why each lost, and risks or open questions.

The alternatives section is the part people skip and the part reviewers value. Writing "we considered a hash of the URL, but truncated hashes collide" shows the decision was made, not stumbled into. For AI agents it is also context: a rejected option written down is one the agent will not helpfully reintroduce.

<!-- simple: Requirements say what; the design says how. -->
<!-- deep: Design docs with alternatives and risks. -->

### Architecture decision records
A design doc records the shape of the system once. An **ADR** (architecture decision record) records one decision, so that six months later someone can find out why. Think of a ship's log: not the whole map, just the turns and the reasons for them.

The classic format by Michael Nygard has a title, a status (proposed, accepted, superseded), the context, the decision and the consequences. The MADR template adds decision drivers and the options considered with pros and cons. Pick one and keep it to half a page, stored as numbered files such as `docs/adr/0001-short-code-generation.md`.

Write an ADR when a choice is expensive to reverse or someone will ask "why?" later: the database, the code generation scheme, fail open versus fail closed. Never edit an accepted ADR to change history. Write a new one that supersedes it, so the trail stays readable.

<!-- simple: An ADR records one decision and why. -->
<!-- deep: Context, decision and consequences. -->

### API contracts with OpenAPI
When two programs talk, the contract between them should be a file both can read. **OpenAPI** is the standard format: a YAML or JSON description of every endpoint, its parameters, request body, responses and error codes. Think of it as the menu and the order form of the API combined.

Writing the contract first has three payoffs. Front end, back end and agents can work in parallel against one agreed shape. Tools can validate the file and generate documentation and client code. And tests can check real responses against the schemas, so the code cannot drift from the contract without a test failing.

Start small: two paths, their status codes and the schemas for the bodies. Describe errors too, because a contract that only lists the happy path hides most of the behaviour. Lint the file with a validator in CI, and treat a change to it like a change to code.

<!-- simple: A contract lets two programs agree. -->
<!-- deep: OpenAPI, examples and validation. -->

### Tasks and small steps
A plan that says "build the rate limiter" is too large to review. Break the work into **tasks** of 30 to 90 minutes, each with its own check. Smaller tasks give an agent less room to wander and give you diffs you can read in five minutes.

A good task has a title, the requirement IDs it covers, the files it should touch, and a "done when" line that is a runnable check. Order the tasks so each one leaves the project working: tests first, then the smallest code that passes, then the next slice. Mark tasks that can run in parallel, and keep risky or unclear ones early so surprises arrive while change is cheap.

Treat the task list as a living file. When a task reveals a missing requirement, stop, add the requirement, then continue. Tasks also give you honest progress: three of eight done, not "mostly there".

<!-- simple: Break work into small steps. -->
<!-- deep: Tasks with clear done criteria. -->

### The Spec Kit workflow
**GitHub Spec Kit** is an open-source toolkit that structures an agent session as phases: write the project principles, specify the feature, plan the technical approach, break it into tasks, implement, then check the result (a converge step that repeats until the work matches the spec). A command line tool, `specify`, sets up the project, and you run the phase commands inside your coding agent.

The phases map to the artifacts above. The **constitution** holds the non-negotiables for the project, such as "every endpoint has a test" and "no secrets in code". **Specify** captures what and why without choosing a tech stack. **Plan** adds the stack and architecture, which is where your design doc and ADRs go. **Tasks** is the ordered list. **Implement** has the agent build it, and **you review every diff against the spec**.

Spec Kit changes quickly, and command names and flags differ between versions and agents (for example a dot or a hyphen in the slash command). Always read the current README before you start, and run `specify --help` rather than trusting an old tutorial.

<!-- simple: Spec Kit gives the workflow a structure. -->
<!-- deep: Constitution, specify, plan, tasks, implement. -->

### Reviewing AI-written code against the spec
An agent is a fast, confident junior who never gets tired and sometimes makes things up. Your job is not to admire the output but to check it. Review against the spec, not against your mood.

Ask four questions in order. Does every requirement have a test, and do the tests pass when you run them yourself? Did the agent build anything the spec did not ask for (extra endpoints, new dependencies, a "helpful" cache)? Did it make a decision on its own that should be an ADR, or be reverted? And does the code match the API contract?

Read the tests before the code. If the tests are weak, passing means nothing. Run the linters and the traceability script yourself instead of trusting the agent's summary. A good habit is to reject at least one thing in each agent change and write down why, because that is where your judgement stays sharp.

<!-- simple: An agent is a fast, confident junior. -->
<!-- deep: Review the code against the spec and tests. -->

### Change and spec drift
Specs rot when code changes and the spec does not. **Drift** is the gap between what the spec says and what the system does. It starts small (a status code changes from 302 to 301) and ends with a spec nobody trusts.

The rule that prevents it: **spec first, code second**. A change starts as a spec diff (a new or edited requirement, an updated OpenAPI file, perhaps a new ADR), then the tests change, then the code. In git history the spec commit comes before the code commit, and a reviewer can see the intent separately from the implementation.

Back it with automation. CI runs the contract tests, the traceability script and the OpenAPI lint, so a code change that breaks the contract fails the build. When code and spec disagree, decide which one is wrong. Sometimes the spec was incomplete, and you fix the spec. Sometimes the code is wrong, and you fix the code. Never leave the disagreement standing.

<!-- simple: Specs rot when code changes alone. -->
<!-- deep: Detect drift and update both together. -->

### When a spec is overkill, and the learning ladder
A full spec is not free, so spend it where mistakes are costly. A payment flow, an authentication change or a public API deserves one. Renaming a button or fixing a typo does not. For small work, a two-line requirement and one test is a proper spec.

Learn SDD as a ladder, one rung at a time, each adding an artifact and keeping the earlier ones. **L1** EARS requirements. **L2** decision records. **L3** the full Spec Kit flow with an agent. **L4** API contracts. **L5** events and state machines for async work. **L6** reviewing other people's designs and a capstone spec.

Practise on real projects. Spec Savvy Links by hand, build the rate limiter with an agent, add a change drill (custom aliases), spec an existing payment feature in FWC Contributions by reading its code first, audit your Kolab spec for undocumented decisions, and finish by writing a capstone design doc that you defend out loud in ten minutes.

<!-- simple: A full spec is not free. -->
<!-- deep: Use it where mistakes are costly, and climb a learning ladder. -->

## Commands and examples
### Write requirements in EARS
One file, one ID per requirement, one measurable outcome per sentence. This is the whole spec for the first slice of Savvy Links.
```markdown
# Savvy Links: requirements

## R1 Creating links
- R1.1 The system shall return a short code of at most 7 characters for every valid long URL.
- R1.2 If the long URL does not start with http:// or https://, then the system shall reject it with 400.
- R1.3 Where a custom alias is supplied, the system shall reject it with 409 if it is already taken.

## R2 Following links
- R2.1 When a client requests a known code, the system shall answer 302 with a Location header.
- R2.2 When a client requests an unknown code, the system shall answer 404.

## R3 Abuse protection
- R3.1 If a client creates more than 10 links in a minute, then the system shall answer 429 with a Retry-After header.
- R3.2 While the rate-limit store is unavailable, the system shall allow link creation.
```

**Predict first.** Which word tells you that R3.2 describes a state and not an event?

<details><summary>Check your prediction</summary>"While". EARS uses When for events, While for states, If for problems and Where for optional features. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Every requirement has a number, so tests can point to it.
2. Each has one "shall" and something you can measure, such as 7 characters or status 409.
3. R1.2 and R3.1 use "If ... then" for things that go wrong.
4. R3.2 decides what happens in an outage before anyone writes code.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- R1.1 The system ___ return a short code of at most 7 characters for every valid long URL.
```
<details><summary>Check the blanks</summary><code>shall</code></details>

### Name tests after requirements
The requirement ID in the test name is the traceability link. Each test checks one behaviour. Six requirements are covered here, and R3.2 is left for you in Lab 2.
```python
# tests/test_links.py
import pytest

from app import create_app


@pytest.fixture
def client():
    return create_app(limit=10).test_client()


def make(client, url="https://example.com/a", **extra):
    return client.post("/api/links", json={"long_url": url, **extra})


def test_R1_1_code_is_at_most_seven_characters(client):
    body = make(client).get_json()
    assert 1 <= len(body["code"]) <= 7


def test_R1_2_rejects_non_http_urls(client):
    assert make(client, "ftp://example.com").status_code == 400
    assert make(client, "javascript:alert(1)").status_code == 400


def test_R1_3_alias_taken_returns_409(client):
    assert make(client, alias="xmas").status_code == 201
    assert make(client, alias="xmas").status_code == 409


def test_R2_1_known_code_redirects_with_location(client):
    code = make(client).get_json()["code"]
    resp = client.get(f"/{code}")
    assert resp.status_code == 302
    assert resp.headers["Location"] == "https://example.com/a"


def test_R2_2_unknown_code_is_404(client):
    assert client.get("/nope").status_code == 404


def test_R3_1_eleventh_request_in_a_minute_is_429(client):
    codes = [make(client).status_code for _ in range(11)]
    assert codes[:10] == [201] * 10
    assert codes[10] == 429
    assert "Retry-After" in make(client).headers
```

**Predict first.** <code>test&#95;R3&#95;1</code> fails. Which line of the spec is broken?

<details><summary>Check your prediction</summary>R3.1, the limit of 10 links a minute. The test's name carries the number. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. The fixture builds a new app for each test, so tests do not affect each other.
2. <code>make</code> is a helper that posts a link.
3. The rate test makes 11 requests: ten must give 201 and the eleventh 429.
4. It could fail if a new minute starts halfway, which is a reason to pass in a fake clock.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>pytest</code></details>

### A small Flask app that meets the spec
Just enough code to pass the tests. The rate-limit store is passed in, so a test can swap in a broken one to check the fail-open rule.
```python
# app.py: a small in-memory implementation of specs/requirements.md
import time

from flask import Flask, jsonify, redirect, request

ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"


def encode(n: int) -> str:
    out = []
    while True:
        n, rem = divmod(n, 62)
        out.append(ALPHABET[rem])
        if n == 0:
            return "".join(reversed(out))


class MemoryStore:
    """Counts requests per client per minute. Swap in Redis later; the app only calls hit()."""

    def __init__(self):
        self.counts = {}

    def hit(self, client: str, window: int) -> int:
        key = (client, window)
        self.counts[key] = self.counts.get(key, 0) + 1
        return self.counts[key]


def create_app(limit=10, store=None):
    app = Flask(__name__)
    store = store or MemoryStore()
    links, counter = {}, [1000]

    @app.post("/api/links")
    def create():
        body = request.get_json(silent=True) or {}
        url = body.get("long_url", "")
        if not url.startswith(("http://", "https://")):
            return jsonify(error="invalid url"), 400            # R1.2

        window = int(time.time() // 60)
        try:
            count = store.hit(request.remote_addr, window)
        except Exception:                                        # R3.2: fail open
            count = 0
        if count > limit:                                        # R3.1
            resp = jsonify(error="slow down")
            resp.status_code = 429
            resp.headers["Retry-After"] = str(60 - int(time.time()) % 60)
            return resp

        code = body.get("alias")
        if code:
            if code in links:
                return jsonify(error="alias taken"), 409         # R1.3
        else:
            counter[0] += 1
            code = encode(counter[0])                            # R1.1
        links[code] = url
        return jsonify(code=code, short_url=f"http://localhost/{code}"), 201

    @app.get("/<code>")
    def follow(code):
        if code not in links:
            return jsonify(error="not found"), 404              # R2.2
        return redirect(links[code], code=302)                  # R2.1

    return app
```

**Predict first.** Why does the app call <code>store.hit()</code> and not count requests itself?

<details><summary>Check your prediction</summary>So the store can be replaced. Tests use memory, production uses Redis, and the app does not change. Output checked by running it.</details>

**Trace it.**

1. <code>encode</code> writes a number in base 62, which keeps codes short.
2. The count's key is the client and the minute.
3. <code>create&#95;app</code> is a function, so each test gets a fresh app.
4. Comments such as <code># R2.1</code> link code to the spec.
5. Running the file prints nothing; the tests use it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>time</code></details>

### Check that every requirement has a test
A short script turns "did we cover everything?" into an exit code. Run it in CI.
```python
# tools/trace.py: fail if a requirement has no test, or a test names an unknown requirement
import pathlib
import re
import sys

spec = pathlib.Path("specs/requirements.md").read_text()
required = set(re.findall(r"^- (R\d+\.\d+)\b", spec, re.M))
covered = set()
for path in pathlib.Path("tests").glob("test_*.py"):
    for found in re.findall(r"def test_(R\d+_\d+)_", path.read_text()):
        covered.add(found.replace("_", "."))   # R3_1 in a test name means requirement R3.1

missing = sorted(required - covered)
unknown = sorted(covered - required)
print(f"{len(required)} requirements, {len(covered & required)} covered")
for r in missing:
    print(f"NOT COVERED: {r}")
for r in unknown:
    print(f"UNKNOWN REQUIREMENT IN TESTS: {r}")
sys.exit(1 if missing or unknown else 0)
```

**Predict first.** You add R4.1 to the spec and no test. What does the script do?

<details><summary>Check your prediction</summary>It prints <code>NOT COVERED: R4.1</code> and exits 1. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. One pattern finds requirement numbers in the spec.
2. Another finds them in test names and turns <code>&#95;</code> into a dot.
3. Set subtraction gives the missing and the unknown ones.
4. It proves a test exists, not that the test is good.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>pathlib</code></details>

### A design doc skeleton
Copy this for any change that is hard to reverse. Keep it to one to three pages.
```markdown
# Design: Savvy Links rate limiter

## Context
Anyone can create links. One abusive client could fill the database and run up costs.

## Goals
- Limit link creation to 10 per client per minute across all app servers (R3.1).
- Add under 5 ms to a request.

## Non-goals
- Defending against a distributed attack; that is handled upstream by the CDN.
- Per-plan limits (a later feature).

## Design
Middleware calls one atomic Redis script (token bucket) keyed by API key, falling back to IP.
Diagram: request, middleware, Redis, app.

## Alternatives considered
- Per-server counters: wrong, five servers allow five times the limit.
- Fixed window with INCR: simpler, but allows a double burst at the window edge.

## Risks and open questions
- Redis becomes critical; see ADR-0003 for fail open versus fail closed.
```

**Predict first.** Why write down non-goals?

<details><summary>Check your prediction</summary>They stop the work growing and show a reviewer what you left out on purpose, such as distributed attacks. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The context is two sentences on why this matters.
2. Goals have numbers: 10 a minute, under 5 ms.
3. Alternatives explain why simpler ideas were refused.
4. The open question points to an ADR where it is decided.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Anyone can ___ links. One abusive client could fill the database and run up costs.
```
<details><summary>Check the blanks</summary><code>create</code></details>

### An ADR in MADR style
One decision, its options and its consequences. Number the files and never rewrite an accepted one.
```markdown
# ADR-0003: Fail open when the rate-limit store is down

Status: accepted
Date: 2026-12-12

## Context and problem statement
The limiter depends on Redis. If Redis is unreachable we must either block link creation or allow it.
Relates to requirement R3.2.

## Considered options
1. Fail closed: reject creations while Redis is down.
2. Fail open: allow creations and log a warning.

## Decision outcome
Chosen: fail open, because link creation is low risk and an outage should not stop people using the product.

## Consequences
- Good: the product stays available during a Redis outage.
- Bad: abuse is possible during the outage, so we alert on limiter errors.
- Login and payment endpoints use fail closed instead (see ADR-0004).
```

**Predict first.** Redis is down. Can people still create links? Can they log in?

<details><summary>Check your prediction</summary>They can create links, since that fails open. Login fails closed, because letting attackers guess passwords is worse than a short outage. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The context states the problem and links to R3.2.
2. Both options are written fairly before one is chosen.
3. The reason is in the decision: low risk, and the product stays usable.
4. The bad consequence has an answer: alert on limiter errors.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
The limiter ___ on Redis. If Redis is unreachable we must either block link creation or allow it.
```
<details><summary>Check the blanks</summary><code>depends</code></details>

### Write the OpenAPI contract
The contract lists every endpoint, request and response, including the errors. Write it before the code.
```yaml
openapi: 3.0.3
info:
  title: Savvy Links
  version: 0.1.0
paths:
  /api/links:
    post:
      summary: Create a short link
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/NewLink'
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Link'
        '400':
          description: Invalid URL
        '409':
          description: Alias already taken
        '429':
          description: Too many requests
          headers:
            Retry-After:
              schema:
                type: integer
  /{code}:
    get:
      summary: Follow a short link
      parameters:
        - name: code
          in: path
          required: true
          schema:
            type: string
            maxLength: 10
      responses:
        '302':
          description: Redirect to the long URL
          headers:
            Location:
              schema:
                type: string
        '404':
          description: Unknown code
components:
  schemas:
    NewLink:
      type: object
      required: [long_url]
      properties:
        long_url:
          type: string
        alias:
          type: string
          maxLength: 10
    Link:
      type: object
      required: [code, short_url]
      properties:
        code:
          type: string
          maxLength: 7
        short_url:
          type: string
```

**Predict first.** A client developer asks what happens when the alias is taken. Where do they look?

<details><summary>Check your prediction</summary>In the responses for <code>POST /api/links</code>: 409, "Alias already taken". They need not read your code. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Paths list each address with its methods.
2. <code>$ref</code> reuses a schema, so the shape is described once.
3. Every status the spec mentions is listed, with the headers for 429 and 302.
4. <code>maxLength: 7</code> for the code matches R1.1.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
title: Savvy ___
```
<details><summary>Check the blanks</summary><code>Links</code></details>

### Lint the contract
A validator catches malformed contracts before anyone builds against them. Put it in CI.
```bash
# Install in a virtual environment, then validate the file
python3 -m venv .venv && . .venv/bin/activate
pip install openapi-spec-validator
openapi-spec-validator openapi.yaml
# Expect: openapi.yaml: OK
```

**Predict first.** The validator says OK. Does the app follow the contract?

<details><summary>Check your prediction</summary>Unknown. It checked only that the file is valid OpenAPI. The next example tests the app against it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The tool goes in a virtual environment.
2. It checks the structure and the references.
3. An error names the place in the file that is wrong.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
python3 -m ___ .venv && . .venv/bin/activate
```
<details><summary>Check the blanks</summary><code>venv</code></details>

### Test responses against the contract
Load the schema from the same file the spec lives in, so the code cannot drift from it without a test failing.
```python
# tests/test_contract.py
import pathlib

import jsonschema
import yaml

from app import create_app

SPEC = yaml.safe_load(pathlib.Path("openapi.yaml").read_text())


def test_contract_created_response_matches_openapi():
    client = create_app().test_client()
    body = client.post("/api/links", json={"long_url": "https://example.com/a"}).get_json()
    schema = SPEC["components"]["schemas"]["Link"]
    jsonschema.validate(body, schema)       # raises ValidationError if the shape drifted
```

**Predict first.** Someone renames <code>short&#95;url</code> to <code>url</code> in the code. What happens?

<details><summary>Check your prediction</summary>The test fails, because the schema requires <code>short&#95;url</code>. The change is caught before a client breaks. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. The contract is read from the same file you publish.
2. The app makes a real response.
3. <code>jsonschema.validate</code> compares it with the <code>Link</code> schema.
4. Extra fields are allowed unless the schema forbids them.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>pathlib</code></details>

### A tasks file
Small, ordered, each with the requirements it covers and a runnable check.
```markdown
# Tasks: rate limiter

- [ ] T1 Write failing test `test_R3_1_eleventh_request_in_a_minute_is_429` (covers R3.1)
      Done when: `pytest -k R3_1` fails for the right reason.
- [ ] T2 Add the in-memory limiter so T1 passes (covers R3.1)
      Done when: `pytest -k R3_1` passes and no other test breaks.
- [ ] T3 Return the Retry-After header (covers R3.1, contract 429)
      Done when: the contract test for 429 passes.
- [ ] T4 Move the counter into Redis with a Lua script (covers R3.1; ADR-0002)
      Done when: two app containers share one limit.
- [ ] T5 Fail open when Redis is down (covers R3.2; ADR-0003)
      Done when: `test_R3_2_...` passes with Redis stopped.
```

**Predict first.** Why does T1 say the test must fail "for the right reason"?

<details><summary>Check your prediction</summary>A test can fail because of a typo or a missing import. You want it to fail because the feature is missing. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Each task is small enough for one sitting.
2. Each names its requirement.
3. "Done when" is a check anyone can run.
4. The order goes from a failing test, to the simplest fix, to Redis, to the outage case.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- [ ] T2 Add the in-memory limiter so T1 ___ (covers R3.1)
```
<details><summary>Check the blanks</summary><code>passes</code></details>

### Install and start Spec Kit
Spec Kit changes fast, so confirm these steps against the current README before you run them.
```bash
# Install the CLI with uv (see the Spec Kit README for the current command)
uv tool install specify-cli

# Read the current options before you run anything; flags and agent names change between versions
specify --help
specify init --help
```

**Predict first.** Why run <code>--help</code> before <code>init</code>?

<details><summary>Check your prediction</summary>The tool changes quickly. The help on your machine is right for your version; an article may not be. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>uv tool install</code> puts the program in its own environment.
2. <code>specify --help</code> lists the commands.
3. <code>specify init --help</code> shows the options before anything is written to your project.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
uv tool ___ specify-cli
```
<details><summary>Check the blanks</summary><code>install</code></details>

### A constitution for your project
The constitution lists the rules every agent session must follow. Keep it short and checkable.
```markdown
# Project constitution

1. Every requirement has an ID, and every requirement has at least one test named after it.
2. Write the failing test first, then the smallest code that makes it pass.
3. No secrets in code, config files or logs. Read them from environment variables.
4. Do not add a dependency without an ADR.
5. The OpenAPI file is the contract. Change it before changing behaviour.
6. A task is done only when its "done when" check passes.
```

**Predict first.** An agent adds a new library to solve a task. Which rule did it break?

<details><summary>Check your prediction</summary>Rule 4, unless it also wrote an ADR. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Rule 1 can be checked by the trace script.
2. Rule 5 puts the contract before the code.
3. Rule 6 defines finished.
4. Six short rules are more likely to be followed than fifty.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
1. Every ___ has an ID, and every requirement has at least one test named after it.
```
<details><summary>Check the blanks</summary><code>requirement</code></details>

### A review checklist for agent diffs
Use the same list every time, so reviewing is a routine and not a mood.
```markdown
## Review an agent change against the spec

- [ ] I ran the tests myself and they pass.
- [ ] `python3 tools/trace.py` exits 0 (every requirement has a test).
- [ ] The tests would fail if the feature were removed (not weak or empty).
- [ ] Nothing was built that no requirement asked for.
- [ ] No new dependency or decision without an ADR.
- [ ] `openapi-spec-validator openapi.yaml` passes and responses match it.
- [ ] No secrets, tokens or debug output in the diff.
- [ ] I rejected or changed at least one thing, and wrote down why.
```

**Predict first.** Why ask whether the tests would fail if the feature were removed?

<details><summary>Check your prediction</summary>An agent can write a test that always passes. Removing the feature is a quick way to find out. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. You run the tests yourself and do not trust the summary.
2. The trace script and the validator do the mechanical checks.
3. One item looks for extra work nobody asked for.
4. The last item makes sure you really reviewed it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- [ ] I ran the tests ___ and they pass.
```
<details><summary>Check the blanks</summary><code>myself</code></details>

### Show that the spec changed before the code
In git history, the spec commit should come first on a change branch. These commands show the order.
```bash
# Commits on this branch that touch the spec or contract, oldest first
git log --reverse --format='%h %ad %s' --date=short -- specs/ openapi.yaml docs/adr/

# Commits that touch application code, oldest first
git log --reverse --format='%h %ad %s' --date=short -- app.py

# The first line of the first list should come before the first line of the second
```

**Predict first.** The first code commit is older than the first spec commit. What does that say?

<details><summary>Check your prediction</summary>The code came first, so the spec was written to match it. Fine for an old project, but not spec-driven. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--reverse</code> puts the oldest first.
2. <code>--</code> separates options from file paths.
3. The first command follows the spec, contract and ADRs; the second follows the code.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Write the first line of "Show that the spec changed before the code": ___
```
<details><summary>Check the blanks</summary><code>key</code></details>

### Fail CI when the spec and code drift
Run the contract lint, the traceability check and the tests on every pull request.
```yaml
name: spec-check
on:
  pull_request:
  push:
    branches: [main]
jobs:
  spec:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install flask pytest pyyaml jsonschema openapi-spec-validator
      - run: openapi-spec-validator openapi.yaml    # the contract is valid
      - run: python3 tools/trace.py                 # every requirement has a test
      - run: python3 -m pytest -q tests             # tests and contract checks pass
```

**Predict first.** Which of the three checks catches a requirement with no test?

<details><summary>Check your prediction</summary><code>tools/trace.py</code>. The validator checks the contract, and pytest runs only tests that exist. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. It runs on pull requests and on main.
2. The token can only read.
3. The checks go from quick to slow, and the first failure stops the job.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- run: pip install ___ pytest pyyaml jsonschema openapi-spec-validator
```
<details><summary>Check the blanks</summary><code>flask</code></details>

## Try it
### Lab 1: Write the spec before the code
Goal: a one-page EARS spec for a small feature.
1. Pick the feature: custom aliases for Savvy Links.
2. Write at least five requirements in EARS form with IDs, covering success, an invalid input, a conflict and one unwanted behaviour.
3. Rewrite three vague wishes as EARS: "links should be fast", "stop spammers" and "old links go away".

**Verify:** every requirement has an ID, one measurable outcome and no "and" joining two behaviours. A friend can name a test for each one without asking you a question.

### Lab 2: Tests and the traceability check
Goal: prove coverage with a command.
1. In a new folder create `specs/requirements.md`, `app.py`, `tests/test_links.py` and `tools/trace.py` from the examples above, then a virtual environment with `pip install flask pytest pyyaml jsonschema`.
2. Run `python3 -m pytest -q tests` and then `python3 tools/trace.py`.
3. The script reports that requirement R3.2 has no test. Write `test_R3_2_...` for the fail-open behaviour and make it pass. Hint: pass `create_app` a store whose `hit` method raises `ConnectionError`.

**Verify:** `python3 tools/trace.py` prints `7 requirements, 7 covered` and exits with code 0 (`echo $?` prints 0).

### Lab 3: A contract and a drift catch
Goal: a contract that fails when the code drifts.
1. Save `openapi.yaml` and run `openapi-spec-validator openapi.yaml` (install it with `pip install openapi-spec-validator`).
2. Add the contract test as `tests/test_contract.py`. Run it and see it pass.
3. Break the code on purpose: rename the `code` field in the create response to `id`. Run the test again.

**Verify:** the validator prints `OK`, and after the deliberate break the contract test fails with a message about a missing required property `code`. Restore the code and see it pass again.

### Lab 4: Decisions on paper
Goal: write the reasoning down.
1. Write ADR-0001 for how short codes are generated: hash, random or counter plus base62, with the consequences of each.
2. Write the design doc skeleton for the rate limiter, including non-goals and alternatives.

**Verify:** each ADR has context, options, a chosen outcome and consequences, and the design doc names at least two rejected alternatives with a reason for each.

### Lab 5: Build a feature with an agent, spec first
Goal: use a coding agent without losing control.
1. Install Spec Kit following the current README and set up a project for your coding agent.
2. Write the constitution, then specify the custom alias feature without naming a tech stack, then plan, then ask for tasks.
3. Let the agent implement one task at a time. After each task run the tests and the traceability script, then review the diff with the checklist. Reject at least one change and note why.
4. Make a change drill: add alias expiry. Edit the spec and contract first, commit them, then the tests, then the code.

**Verify:** `python3 tools/trace.py` exits 0, the contract lints clean, and `git log` shows the spec commit for the expiry change before its code commit. Your notes list at least one agent change you rejected, with the reason.

## Common mistakes
- **A requirement full of adjectives** ("fast", "secure", "user friendly") — nobody can test it → replace it with a number or a specific behaviour.
- **Two behaviours in one requirement** — one test cannot prove both → split at every "and".
- **Prescribing the tech stack in the requirements** — the "what" gets tangled with the "how" → keep requirements about behaviour and put technology choices in the design doc and ADRs.
- **A spec nobody updates** — it drifts until nobody trusts it → change the spec first, and let CI fail on contract and coverage drift.
- **Giant tasks for an agent** — big diffs are impossible to review and the agent wanders → split into 30 to 90 minute tasks with a runnable check.
- **Trusting the agent's summary** — it says "all tests pass" without running them → run the tests, the linter and the traceability script yourself.
- **Weak tests that always pass** — green means nothing → make sure a test fails when the feature is removed, and read the tests before the code.
- **Letting the agent make silent decisions** — a new library or a changed status code slips in → every decision either gets an ADR or gets reverted.
- **Editing an accepted ADR** — the history becomes a lie → write a new ADR that supersedes the old one.
- **No non-goals** — the design grows without limit → write what you will not do and review it.
- **Skipping error responses in the contract** — the contract hides most of the behaviour → list 400, 404, 409 and 429 cases like the happy path.
- **Over-specifying small changes** — process drowns the work → use a two-line requirement and one test for small tasks, and save full specs for risky or irreversible work.
- **Outdated tool tutorials** — Spec Kit commands and flags change between versions → read the current README and `--help` before you follow a blog post.

## Security notes
- **Put security requirements in the spec** — write them in EARS like any other, for example "If a login fails five times in ten minutes, then the system shall lock the account for 15 minutes", and then test them.
- **Treat prompts, specs and agent output as untrusted input** — an agent can be steered by text in a web page, an issue or a file it reads, so review its actions and never give it standing permission to deploy or delete.
- **Never put secrets in specs, prompts or constitutions** — these files are committed and shared; use placeholders and environment variables.
- **Use least privilege for agents** — work in a branch, with read access to the repository and no production credentials.
- **Require an ADR for new dependencies** — an agent may add a package that is unmaintained or typo-squatted, and an ADR forces a human to look at it.
- **Check generated code with your normal gates** — SAST, secret scanning and dependency audits apply to agent code exactly as to human code.
- **Contract tests catch silent API changes** — an unnoticed change to an auth header or an error shape is also a security change.
- **Keep an audit trail** — the spec, ADRs and commit history show who decided what and why, which also helps during a security review or incident.
- **Defensive use only** — this module is about building and reviewing your own software; do not point agents at systems you do not own.

## Interview questions
**Q:** What is spec-driven development in one sentence?
**A:** Writing a structured, testable specification before the code and using it as the source of truth that people, tests and AI agents are all checked against.

**Q:** How is it different from waterfall?
**A:** The spec is short, written per feature and updated whenever you learn something, so you iterate in small slices. Waterfall locks a large document before building starts.

**Q:** What are the three levels of spec rigor?
**A:** Spec-first (write it, may go stale), spec-anchored (keep it updated with the code) and spec-as-source (code is generated from the spec, still experimental).

**Q:** What is EARS and why use it?
**A:** A set of sentence patterns for requirements (ubiquitous, event-driven, state-driven, unwanted behaviour, optional). Each pattern maps directly to a test.

**Q:** Rewrite "the system should be secure against brute force" as a requirement.
**A:** "If a client fails login five times in ten minutes, then the system shall reject further attempts for that account for 15 minutes." It has a trigger, a number and a testable outcome.

**Q:** What is traceability and how do you do it cheaply?
**A:** Linking each requirement to the tests that prove it. Put the requirement ID in the test name and run a script that reports uncovered requirements and unknown IDs.

**Q:** What goes in a design doc that does not go in requirements?
**A:** The proposed design, non-goals, alternatives considered with reasons for rejection, and risks. Requirements say what, the design doc says how.

**Q:** What is an ADR and when do you write one?
**A:** A short record of one architectural decision with context, options and consequences. Write one when a choice is costly to reverse or someone will later ask why.

**Q:** Why not edit an accepted ADR?
**A:** It rewrites history. Write a new ADR that supersedes the old one, so the reasoning trail stays readable.

**Q:** Why write the OpenAPI contract before the code?
**A:** Teams and agents can build in parallel against one agreed shape, tools can validate and document it, and tests can catch code that drifts from it.

**Q:** Name three things to check when reviewing agent-written code.
**A:** Every requirement has a passing test that would fail without the feature, nothing was built that the spec did not ask for, and any decision the agent made is recorded in an ADR or reverted.

**Q:** What is spec drift and how do you prevent it?
**A:** The gap between the spec and the running system. Change the spec first, then the tests, then the code, and run contract, coverage and lint checks in CI.

**Q:** An agent changed a 302 redirect to a 301 on its own. What do you do?
**A:** Check the spec. It says 302 for tracking reasons, so the code is wrong and gets reverted. If the change was actually wanted, update the requirement and write an ADR first.

**Q:** How big should a task for an agent be?
**A:** About 30 to 90 minutes of work with one runnable "done when" check, so the diff is reviewable in a few minutes.

**Q:** What does a project constitution do in Spec Kit?
**A:** It records the project's non-negotiable rules, such as testing and security principles, so every agent session follows them.

**Q:** When is a full spec overkill?
**A:** For tiny, low-risk changes such as copy edits. A two-line requirement and one test is enough, and full specs belong on payments, authentication and public APIs.

**Q:** How do you stop an agent introducing a risky dependency?
**A:** Require an ADR for every new dependency and run dependency and secret scanning in CI, so a human looks at it before it merges.

**Q:** How do you keep specs from leaking secrets?
**A:** Use placeholders and environment variables in all spec and prompt files, and run a secret scanner on commits.

**Q:** What does "spec first, code second" mean in git history?
**A:** For any change the spec or contract commit comes before the code commit, so reviewers see the intent separately from the implementation.

## Quiz
### Which EARS pattern fits "If a client exceeds 10 creations a minute, then the system shall answer 429"?
- [ ] Ubiquitous
- [ ] Event-driven
- [ ] State-driven
- [x] Unwanted behaviour
> The "If …, then …" shape is the EARS pattern for unwanted behaviour and error conditions.

### What is the simplest way to link a requirement to a test?
- [ ] A spreadsheet that someone updates by hand
- [x] Put the requirement ID in the test name and check it with a script
- [ ] Write the requirement inside a code comment only
- [ ] Ask the agent to remember it
> An ID in the test name is machine-checkable, so CI can fail when a requirement is uncovered.

### What are non-goals in a design doc for?
- [ ] Listing bugs to fix later
- [x] Stating what the design deliberately will not do, which prevents scope creep
- [ ] Naming people who are not responsible
- [ ] Describing performance numbers
> Explicit non-goals keep the scope small and make reviews sharper.

### You need to change a decision recorded in an accepted ADR. What do you do?
- [ ] Edit the old ADR quietly
- [ ] Delete it
- [x] Write a new ADR that supersedes it
- [ ] Put the change in the README
> History stays readable when decisions are superseded rather than rewritten.

### Why write the OpenAPI contract before the implementation?
- [ ] It makes the server faster
- [x] People, agents and tests can all work against one agreed shape, and drift is detectable
- [ ] OpenAPI replaces unit tests
- [ ] It removes the need for error codes
> A shared machine-readable contract enables parallel work and contract tests.

### An agent says "all tests pass" after a change. What should you do?
- [ ] Merge, since it said so
- [x] Run the tests, the linters and the traceability script yourself
- [ ] Ask it to say it again
- [ ] Delete the tests
> Review is about evidence you produce, not the agent's summary.

### What does the traceability script in this module report as a failure?
- [ ] A test that runs slowly
- [x] A requirement with no test, or a test naming a requirement that does not exist
- [ ] A function with no comment
- [ ] A commit message that is too long
> It compares the requirement IDs in the spec with the IDs in test names, in both directions.

### What is the rule that prevents spec drift?
- [ ] Code first, spec when there is time
- [ ] Never change the spec
- [x] Spec first, then tests, then code
- [ ] Let the agent decide
> Changing the spec first keeps it true and makes the intent visible in review.

### Which statement about the three spec levels is correct?
- [ ] Spec-as-source is the mature default for every team
- [x] Spec-anchored means the spec is kept up to date alongside the code
- [ ] Spec-first means the spec is regenerated from code
- [ ] All three mean the same thing
> Spec-anchored is the practical default. Spec-as-source, where code is generated from the spec, is still experimental.

### Why should tasks for an agent be small?
- [ ] Agents cannot read long files
- [x] Small diffs are reviewable and each task has its own runnable check
- [ ] Small tasks cost less per token only
- [ ] Larger tasks are not allowed by Git
> Reviewability is the point: a diff you can read in minutes is a diff you can check against the spec.

### Where should a prompt or spec file keep an API key?
- [ ] In the constitution file
- [ ] In a code comment
- [x] Nowhere: use a placeholder and an environment variable
- [ ] In the ADR
> These files are committed and shared, so they must never hold secrets.

### Recall (Architecture): what is an API contract?
- [ ] A password
- [ ] A server
- [ ] A log
- [x] An agreed shape of requests and responses
> Contracts define the interface.

### Recall (Secure Code): why write tests first or alongside?
- [ ] They slow code
- [x] They catch regressions
- [ ] They hide bugs
- [ ] They save disk
> Tests prove behaviour.

### Recall (Git): what does a pull request enable?
- [x] Review before merge
- [ ] Faster CPUs
- [ ] Deleting history
- [ ] Server restart
> PRs enable review.

## Cheat sheet
| Command / term | What it does |
|---|---|
| SDD | Write a testable spec first, and check code against it |
| Spec-first | Write the spec, build from it, it may go stale |
| Spec-anchored | Keep the spec updated with the code (a sensible default) |
| Spec-as-source | Code generated from the spec; experimental |
| EARS | Sentence patterns that make requirements testable |
| Ubiquitous | "The system shall …" |
| Event-driven | "When …, the system shall …" |
| State-driven | "While …, the system shall …" |
| Unwanted behaviour | "If …, then the system shall …" |
| Optional feature | "Where …, the system shall …" |
| Requirement ID | A label such as R3.1 that tests and tasks refer to |
| Traceability | Every requirement maps to a test, and every test to a requirement |
| `tools/trace.py` | The script that exits 1 if coverage has gaps |
| Design doc | How and why: goals, non-goals, design, alternatives, risks |
| Non-goal | Something the design deliberately will not do |
| ADR | A numbered record of one decision and its consequences |
| MADR / Nygard | Two common ADR templates |
| Superseded | The status of an ADR replaced by a newer one |
| OpenAPI | A YAML or JSON description of an HTTP API |
| `openapi-spec-validator` | Lints an OpenAPI file |
| Contract test | A test that checks real responses against the schema |
| Task | A 30 to 90 minute unit of work with a runnable "done when" |
| Constitution | The project's non-negotiable rules for agents |
| `specify` | The Spec Kit command line tool |
| Specify / plan / tasks / implement | Spec Kit phases: what, how, steps, build |
| Converge | The check phase that repeats until the work matches the spec |
| Spec drift | The gap between the spec and the running system |
| Spec first, code second | Change the spec before the tests and the code |
| Agent review checklist | Tests, coverage, extras, decisions, contract, secrets |
| L1 to L6 | The learning ladder from EARS to a capstone spec |

## Go deeper
- Your own system design study document (31 days, spec-driven section and project ladder): the daily "spec it" step and the S1 to S6 projects.
- Understanding Spec-Driven-Development: Kiro, spec-kit and Tessl (Birgitta Böckeler, martinfowler.com) — a critical comparison of the tools and the three levels of rigor.
- Design Docs at Google (Malte Ubl, industrialempathy.com) — the anatomy of a good design doc, including non-goals.
- Architecture Decision Record (Martin Fowler's bliki) — what makes an ADR useful, with links to templates.
- ADR GitHub organization: https://adr.github.io/ — the MADR template and examples.
- OpenAPI Specification: https://spec.openapis.org/oas/latest — the official standard.
- GitHub Spec Kit: https://github.com/github/spec-kit — the current install steps and phase names.
- Kiro specs documentation: https://kiro.dev/docs/specs/concepts — requirements, design and tasks in practice.
- Easy Approach to Requirements Syntax (Alistair Mavin and others) — the original paper on EARS.
