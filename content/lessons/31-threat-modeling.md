---
id: threat-modeling
title: Threat Modeling & Security Requirements
group: DevSecOps Track
order: 31
level: intermediate
time: 8h
summary: How to draw a system, list what could go wrong, rank it, and turn the result into security requirements, tickets and tests, with AI as a fast but untrusted assistant.
clear: true
---
## Overview
Threat modeling is the habit of asking "what can go wrong with this design?" before the code exists, and writing the answer down in a form the whole team can act on. You draw the system (who talks to what, and where data is stored), mark the places where trust changes, and walk through the picture with a checklist such as STRIDE. The output is a short list of threats, each with a decision: remove it, reduce it, hand it to someone else, or accept it on purpose.

In the DevOps loop this sits at **Plan**, the leftmost point of shift left. A threat model is cheaper than any scanner because it finds design flaws (a missing login check, a database reachable from the internet, an admin endpoint with no audit log) that SAST, SCA and DAST cannot see in code that "works". The later pipeline gates (Gitleaks, Semgrep, Trivy, Checkov, ZAP, Kyverno, Falco) then become the *proof* that the controls you chose are really there.

This lesson is defensive only. You will learn the four-question method, data flow diagrams and trust boundaries, STRIDE, risk ranking, security requirements that can be tested, how to keep the model alive in Git, Jira or GitHub Issues and CI, and how to use AI in two directions: as a **drafting assistant** for threat models (helpful, but never trusted without review) and as the **subject** of a threat model (LLM apps, agents and MCP tools). This is the "AI-native DevSecOps engineer" skill set: secure the lifecycle, use AI inside it, and secure the AI systems themselves.

After this lesson you will be able to draw a data flow diagram with trust boundaries, run STRIDE over it, rank threats by likelihood and impact, write testable security requirements, track them as tickets, enforce "model updated" in a pull request, and review an AI-drafted threat list without being fooled by it.

**You will be able to:**
- Run a threat model with the four questions.
- Draw a data flow diagram with trust boundaries.
- Apply STRIDE, rank and respond to threats, and write security requirements.
- Keep models in the repo and handle AI systems with care.

**Before you start:** You know security vocabulary ([Security Foundations](#security-foundations)) and basic architecture ([Architecture](#architecture)).

## Why it matters
**Before:** a team builds a wallet feature, passes every scan, and ships. Later a customer finds that changing the account number in the URL shows someone else's transactions, and there is no log to prove who looked. Every scanner was green because each line of code was valid; the *design* never asked "who is allowed to see this record, and how do we know?"

**After:** an hour of whiteboard time before the sprint produces a one-page model. It names "read another user's transactions" as a top threat, the requirement "every record read checks ownership server-side and writes an audit entry" lands in the backlog with a test, and the pull request cannot merge until that test exists. The fix cost one test and a few lines; the late fix costs an incident, a regulator conversation and customer trust.

**Real-world example:** fintech is the classic case. A payments or wallet app moves money, stores identity data and sits behind mobile clients you do not control. Threat modeling its transfer flow typically surfaces the same few design questions: can a request be replayed to move money twice (needs idempotency keys), can a user dispute a transfer they made (needs tamper-evident audit logs), what happens when the SMS provider is down (availability and fallback), and who can change payout bank details (privilege and approval). Regulators and auditors, including under Nigeria's data protection law, also expect you to show you thought about these things; a model in the repository is that evidence.

## Diagram
```mermaid
flowchart LR
    A[Plan: draw the DFD] --> B[Find threats with STRIDE]
    B --> C[AI drafts extra ideas]
    C --> D[Human reviews and ranks]
    D --> E[Choose a response]
    E --> F[Write security requirements]
    F --> G[Tickets and tests in Git]
    G --> H{PR gate: model current}
    H -->|yes| I[Build and deploy]
    H -->|no| J[Block and ask for update]
    I --> K[Monitor and learn from incidents]
    K --> A
```

## Core concepts
### The four questions
Shostack's method, used by most teams, fits on a sticky note: **What are we working on? What can go wrong? What are we going to do about it? Did we do a good job?** Think of a pre-flight checklist: the pilot does not wait for an engine fire to ask what happens next. Question 1 is the diagram. Question 2 is STRIDE and brainstorming. Question 3 is the response (mitigate, remove, transfer, accept) and the requirements. Question 4 is validation: tests, scans and a review after incidents. The 2020 Threat Modeling Manifesto adds the attitude: the best threat model is the one that is done, shared and kept up to date, not a perfect one nobody reads. Example: for a login page, "what are we working on" is a diagram of browser, API and user database; "what can go wrong" includes guessable passwords and missing lockout; "what will we do" is rate limiting and MFA; "did we do well" is a test that proves the sixth failed attempt is blocked.

<!-- simple: Ask four things: what are we building, what can go wrong, what will we do, did we do enough? -->
<!-- deep: Shostack's four-question frame fits any size of system. -->

### Assets, threats, vulnerabilities, risk
Use five words precisely. An **asset** is something of value (customer data, uptime, a signing key). A **threat** is something that could harm an asset (an attacker, a flood, an honest mistake). A **vulnerability** is a weakness (an unauthenticated endpoint, an unpatched library). An **exploit** is the technique that abuses a weakness. **Risk** is roughly likelihood times impact and exists only where a threat meets a vulnerability on something that matters. Analogy: a house is the asset, a burglar is the threat, an unlocked back door is the vulnerability. You cannot stop burglars existing, so you spend effort on doors. Threat modeling starts from assets and design, not from a list of attackers' tricks, which is why it stays defensive.

<!-- simple: Assets are what you protect, threats are what could happen, vulnerabilities are weaknesses, risk is how bad. -->
<!-- deep: Use these five words exactly so teams agree. -->

### Data flow diagrams and trust boundaries
A **data flow diagram (DFD)** uses four element types: **external entity** or actor (a user, a partner API), **process** (code that does work), **data store** (database, queue, bucket, file) and **data flow** (an arrow showing data moving, with its protocol). Draw **trust boundaries** as dashed frames where the level of trust changes: internet to your edge, app to database, your cluster to a third-party SaaS, your code to an LLM provider. Most threats live on arrows that cross a boundary, so look there first. Analogy: a building plan with the security desks marked. Keep it small: one diagram per feature or per service, five to fifteen elements. A diagram you cannot explain in two minutes is too big; split it. Label each flow with what travels and how (HTTPS, gRPC, SQL over TLS).

<!-- simple: Draw boxes and arrows, then draw lines where trust changes. -->
<!-- deep: DFD elements: external entity, process, data store, data flow; trust boundaries mark where threats concentrate. -->

### STRIDE
STRIDE is a memory aid from Microsoft (Kohnfelder and Garg) with six threat categories, each breaking a property you want: **S**poofing breaks authenticity (pretending to be a user or service), **T**ampering breaks integrity (changing data or code), **R**epudiation breaks non-repudiation (denying an action when there is no trustworthy log), **I**nformation disclosure breaks confidentiality, **D**enial of service breaks availability, **E**levation of privilege breaks authorization (doing more than allowed). Apply it **per element and per flow**, not to the system as a whole: a data store is mostly exposed to T, R, I and D; an external entity only to S and R; a process to all six. Analogy: six questions you ask at every door. Example: flow "mobile app to API" asks S (is the token genuine?), T (is the body signed or validated?), I (is it encrypted?), D (is there rate limiting?).

<!-- simple: STRIDE is six kinds of threat to check at each boundary. -->
<!-- deep: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege. -->

### Ranking risk
You will find more threats than you can fix, so rank them. The simple, honest method is **likelihood x impact** on a 1-5 scale each, giving 1-25, then sort. Add one line of reasoning per score so a reviewer can disagree with the reason, not just the number. DREAD (a five-factor score once used at Microsoft) is retired because teams scored it inconsistently; **CVSS** scores a known *vulnerability* in a product, not a design threat, so use it for scanner findings and likelihood x impact for design threats. Rank by exposure and the data at stake: an unauthenticated flow to the money table beats a missing header on a status page. Record who ranked, because risk is a business decision, not only an engineering one.

<!-- simple: You cannot fix everything, so rank by likelihood times impact. -->
<!-- deep: A 1 to 5 scale for each, with a simple score to order the list. -->

### Responding to a threat
Every threat needs a decision, written next to it. **Eliminate** it by removing the feature or data (the best option: do not store card numbers, and they cannot leak). **Mitigate** it by adding a control (authorization check, encryption, rate limit, logging). **Transfer** it by shifting it to a party better placed to handle it (use a payment processor, buy insurance, rely on a managed identity provider), remembering you still own the integration. **Accept** it knowingly, with an owner, a reason and a review date. "We will be careful" is not a response. Example: threat "admin changes payout bank details silently" is mitigated by a second-person approval and an alert; threat "SMS provider outage blocks login" is accepted for now with an email fallback planned for next quarter.

<!-- simple: Every threat gets a decision: remove it, reduce it, move it or accept it. -->
<!-- deep: Eliminate, mitigate, transfer or accept, written next to each threat. -->

### Security requirements
A threat becomes useful when it turns into a **security requirement**: a sentence that states a required behaviour and can be tested. Bad: "The app must be secure." Good: "SR-12: after five failed logins in ten minutes, further attempts for that account are rejected for fifteen minutes and an audit event is written." Good requirements name the actor, the condition, the behaviour and the evidence. Use a catalogue instead of inventing everything: **OWASP ASVS** (Application Security Verification Standard, version 5 as of 2025) lists verifiable requirements by area and level, and NIST SSDF and your regulator's rules add more. Link each requirement back to the threat ID it reduces, and forward to the test or scanner rule that proves it. That chain (threat to requirement to ticket to test) is what auditors call traceability.

<!-- simple: A threat becomes useful when it turns into a testable requirement. -->
<!-- deep: Phrase as a required behaviour with a test, such as 'tokens expire after 15 minutes'. -->

### Other methods and when to use them
STRIDE is the default, not the only tool. **Attack trees** put a goal at the root ("move money without the owner's consent") and break it into the conditions that must hold; use them to find the cheapest condition to defend. **PASTA** is a seven-stage, risk- and business-centred process for larger programmes. **LINDDUN** is STRIDE's privacy cousin (linkability, identifiability, non-repudiation, detectability, disclosure, unawareness, non-compliance); use it when personal data is the main concern, for example under the Nigeria Data Protection Act. **MITRE ATT&CK** and **ATLAS** are catalogues of real adversary behaviour against systems and against AI systems; use them to check your detections, not to plan attacks. For a small team, STRIDE on a DFD plus ASVS requirements covers most of the value.

<!-- simple: STRIDE is the default, but other methods exist. -->
<!-- deep: Attack trees, PASTA, LINDDUN for privacy, and misuse cases. -->

### Threat modeling as code in the pipeline
A model in a slide deck dies in a month. Keep it **in the repository** next to the code it describes: a Mermaid or Threat Dragon diagram, a threat table, and requirements with IDs. Review it in pull requests like code, give the folder a `CODEOWNERS` entry so a security reviewer is asked automatically, and add a **PR gate** that fails when risky paths change without the model being touched or explicitly waived. Turn each accepted mitigation into a **ticket** (Jira or GitHub Issues) carrying the threat ID, STRIDE letter and severity, and into a **test**. Tools like **pytm** let you describe the DFD in Python and regenerate the diagram and threat list on every commit, so the picture cannot drift from the truth. Revisit the model on triggers: new data type, new external integration, new trust boundary, or an incident.

<!-- simple: Keep the model in the repository so it stays alive. -->
<!-- deep: Threat model as code beside the system, reviewed on change. -->

### AI-assisted threat modeling: where it helps and where it must not be trusted
An LLM is a fast junior colleague who has read every STRIDE article and has never seen your system. It **helps** with breadth (a first pass of threats per element), with wording (turning a threat into a requirement and acceptance criteria), with checklists (OWASP and ASVS mapping), with summarising a long design document into a DFD description, and with asking "what did we forget?" questions. It **must not be trusted** to know your real architecture (it invents components and controls), to rank risk (it sounds equally confident about trivial and critical items), to say a threat is mitigated (it cannot see your code or cloud), or to decide acceptance. Rules that work: give it your DFD as text, demand structured output that names real element IDs, validate that output with a script, treat every item as **ai-draft** until a human confirms it against the system, never paste secrets or customer data, and prefer a local model (for example through Ollama) for sensitive designs. A human owns the risk ranking and every "accept" decision. If an AI tool can open tickets or change policy on its own, that is itself a threat to model.

<!-- simple: AI can draft threats fast but cannot judge them. -->
<!-- deep: Use LLMs to brainstorm, then verify with people; never trust it as the only reviewer. -->

### Threat modeling AI systems: LLM apps, agents and MCP tools
When your product contains a model, the DFD gains new elements and new trust boundaries. Draw the **model** as a process whose inputs are partly untrusted (user text, web pages, documents, tool output), and draw the **tools** it can call, the **vector store** it reads, and the **system prompt**. The key insight: for an LLM, instructions and data share one channel, so any text it reads may try to steer it (prompt injection, including *indirect* injection hidden in retrieved content). Defence is architectural: treat model output as untrusted input to the next step, give the model and each tool the **least privilege** needed, keep secrets out of prompts, require **human approval** for side effects (sending, paying, deleting, deploying), limit egress, log every tool call, and test with an evaluation set. Map your list to the **OWASP Top 10 for LLM Applications** (2025: prompt injection, sensitive information disclosure, supply chain, data and model poisoning, improper output handling, excessive agency, system prompt leakage, vector and embedding weaknesses, misinformation, unbounded consumption). For agents, ask per tool: what is the worst thing this tool can do if the model is fooled? An MCP server is a third-party process with your agent's authority, so pin versions, review what it exposes, and run it with a narrow token.

<!-- simple: Models add new parts: prompts, tools and memory, each with new boundaries. -->
<!-- deep: Prompt injection, tool abuse and data leakage in LLM apps, agents and MCP tools. -->

### Worked case: a fintech wallet with Jira
Take "PayWallet", a small wallet app: mobile app, API, Postgres, an SMS provider and a bank-transfer partner. The DFD has two boundaries (internet to API, API to partner). STRIDE on the flow "mobile to API: transfer request" yields: S, stolen or replayed token; T, amount changed in transit or by the client; R, user denies a transfer; I, transaction history leaked through weak authorization; D, flood of requests; E, a normal user calling an admin endpoint. Ranking puts "transfer replay" and "broken authorization on history" on top. Responses: idempotency keys, ownership check on every read, signed audit log, per-user rate limits, role checks tested in CI. In Jira, create an epic "Threat model: transfer flow", one ticket per accepted mitigation with fields threat ID, STRIDE letter, severity and linked test, and a **security gate** in the workflow: a ticket cannot move to Done without a linked passing test or a signed-off risk acceptance. The sprint board then shows security work next to features, not in a separate spreadsheet.

<!-- simple: A wallet app shows the whole method on a small system. -->
<!-- deep: Walk through assets, flows, STRIDE, ranking, responses and Jira tickets. -->

## Commands and examples
### Create the threat-model folder
Start every model as plain files in the repo, so it is versioned and reviewed like code.
```bash
mkdir -p threat-model                       # one folder per service or per repo
touch threat-model/dfd.mmd threat-model/threats.csv threat-model/README.md
# CODEOWNERS makes GitHub request a security reviewer when the folder changes
mkdir -p .github
echo "/threat-model/ @your-org/security-reviewers" >> .github/CODEOWNERS
git add threat-model .github/CODEOWNERS
git commit -m "docs: start threat model"    # the model now has history and reviewers
```

**Predict first.** Why keep the threat model in the same repository as the code?

<details><summary>Check your prediction</summary>It then changes in the same pull request, has history, and gets the right reviewer. A document elsewhere goes stale. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>mkdir -p</code> makes the folder and does not fail if it exists.
2. <code>touch</code> creates three empty files: the diagram, the threat table and the notes.
3. <code>&gt;&gt;</code> adds a line to <code>CODEOWNERS</code> without erasing it, and the team named there is asked to review.
4. The commit starts the history.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mkdir -p threat-model                       # one ___ per service or per repo
```
<details><summary>Check the blanks</summary><code>folder</code></details>

### Draw a DFD in Mermaid
Mermaid renders on GitHub and in most Markdown viewers, so the diagram lives in the repo. Subgraphs act as trust boundaries.
```text
flowchart LR
    user[User mobile app]
    subgraph Internet_edge [Trust boundary: public internet to edge]
        api[API process]
    end
    subgraph Private [Trust boundary: private network]
        db[Postgres store]
        queue[Job queue store]
    end
    sms[SMS provider]
    user -->|HTTPS token| api
    api -->|SQL over TLS| db
    api -->|enqueue transfer| queue
    api -->|HTTPS API key| sms
```
Save that text (without the outer fence) as `threat-model/dfd.mmd`. Label every arrow with what travels and how.

**Predict first.** Which arrow crosses from the public internet into your system, and why look there first?

<details><summary>Check your prediction</summary>The one from the user's app to the API. Data crossing a trust boundary comes from someone you do not control. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Square boxes are processes, stores and outside parties.
2. Each <code>subgraph</code> is a trust boundary.
3. Arrow labels say what flows and how it is protected, such as <code>SQL over TLS</code>.
4. The SMS provider sits outside both boundaries, so its answers are untrusted too.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
user[___ mobile app]
```
<details><summary>Check the blanks</summary><code>User</code></details>

### Render the diagram to an image
Use the Mermaid CLI when you need a PNG for a document or a pull request.
```bash
sudo apt update && sudo apt install -y nodejs npm   # skip if Node is already installed
npx --yes @mermaid-js/mermaid-cli -i threat-model/dfd.mmd -o threat-model/dfd.png
# mmdc downloads a headless browser the first time; this can take a minute
```

**Predict first.** Why does a command that draws a picture download a browser?

<details><summary>Check your prediction</summary>Mermaid draws with web technology, so the command-line tool opens a hidden browser and takes a picture of the result. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Node.js and npm are needed first.
2. <code>npx --yes</code> runs the tool without installing it for good.
3. <code>-i</code> is the diagram source and <code>-o</code> is the image. The file ending picks the format, so <code>.svg</code> works too.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt ___ && sudo apt install -y nodejs npm   # skip if Node is already installed
```
<details><summary>Check the blanks</summary><code>update</code></details>

### Run STRIDE per element with a table
A plain CSV is enough to start. One row per threat, with an ID you can reference everywhere.
```bash
cat > threat-model/threats.csv <<'EOF'
id,element,stride,threat,likelihood,impact,response,control
T-01,flow user->api,S,Stolen or replayed token used to call transfer,4,5,mitigate,Short-lived tokens plus idempotency keys
T-02,flow user->api,T,Amount altered by the client before it is processed,3,5,mitigate,Server recomputes and validates amount
T-03,api process,R,User denies making a transfer and no trustworthy log exists,3,4,mitigate,Append-only audit log with request ID
T-04,db store,I,Another user's transactions returned by a history endpoint,4,5,mitigate,Ownership check on every read plus test
T-05,api process,D,Request flood exhausts the API,3,3,mitigate,Per-user and per-IP rate limits
T-06,api process,E,Normal user calls an admin endpoint,2,5,mitigate,Role check middleware plus deny-by-default
T-07,sms provider,D,SMS outage blocks login codes,3,3,accept,Owner Tunde; email fallback reviewed next quarter
EOF
column -s, -t threat-model/threats.csv | head -3    # quick look at the first rows
```

**Predict first.** Six threats are "mitigate" and one is "accept". What does the accepted one have that the others do not need?

<details><summary>Check your prediction</summary>A named owner, Tunde, and a review date. Accepting a risk is a decision, so someone must own it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The header gives every threat an ID, a STRIDE letter, two scores, a response and a control.
2. Between them the rows cover all six STRIDE letters: S, T, R, I, D and E.
3. <code>column -s, -t</code> lines the columns up. <code>head -3</code> shows the header and two rows.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
id,element,___,threat,likelihood,impact,response,control
```
<details><summary>Check the blanks</summary><code>stride</code></details>

### Rank threats with likelihood times impact
Sorting by score gives the order of work. Keep the script tiny so anyone can audit it.
```python
# rank.py - run: python3 rank.py threat-model/threats.csv
import csv, sys

rows = list(csv.DictReader(open(sys.argv[1])))
for r in rows:
    r["score"] = int(r["likelihood"]) * int(r["impact"])   # 1-25

for r in sorted(rows, key=lambda r: r["score"], reverse=True):
    flag = "FIX" if r["score"] >= 12 and r["response"] != "accept" else "   "
    print(f'{flag} {r["id"]} score={r["score"]:>2} {r["stride"]} {r["threat"]}')

# accepted threats must name an owner in the control column
bad = [r["id"] for r in rows if r["response"] == "accept" and "owner" not in r["control"].lower()]
if bad:
    sys.exit(f"accepted without an owner: {bad}")      # non-zero exit fails CI
```

**Predict first.** T-07 scores 9 and is accepted. If its control did not name an owner, what would the script do?

<details><summary>Check your prediction</summary>Print the ranking, then exit with <code>accepted without an owner: &#91;&#x27;T-07&#x27;&#93;</code> and a non-zero code, which fails CI. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. <code>csv.DictReader</code> turns each row into a dictionary keyed by the header.
2. The score is likelihood times impact, from 1 to 25, and <code>reverse=True</code> puts the highest first.
3. <code>FIX</code> marks scores of 12 or more that are not accepted.
4. <code>sys.exit</code> with a message prints it and returns exit code 1.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rows = ___(csv.DictReader(open(sys.argv[1])))
```
<details><summary>Check the blanks</summary><code>list</code></details>

### Model with pytm and generate the diagram
pytm lets you describe the system in Python and regenerate the diagram on each commit. Check the project README for attribute names in your installed version.
```bash
sudo apt install -y graphviz                      # provides the dot command
python3 -m venv .venv && source .venv/bin/activate
pip install pytm                                  # OWASP pytm
cat > tm.py <<'EOF'
from pytm import TM, Actor, Boundary, Server, Datastore, Dataflow

tm = TM("PayWallet transfer flow")
tm.description = "Mobile app to API to database"
internet = Boundary("Internet")
private = Boundary("Private network")

user = Actor("Customer")
user.inBoundary = internet
api = Server("API")
api.inBoundary = private
db = Datastore("Postgres")
db.inBoundary = private

Dataflow(user, api, "Transfer request over HTTPS")
Dataflow(api, db, "Write transfer over TLS")
tm.process()                                      # builds the model and handles CLI flags
EOF
python3 tm.py --dfd | dot -Tpng -o threat-model/dfd-pytm.png   # diagram from code
python3 tm.py --list                              # list the threat rules pytm knows
```

**Predict first.** What do you gain by writing the model in Python and not drawing it?

<details><summary>Check your prediction</summary>The model can be reviewed line by line, compared between versions and rebuilt by a pipeline, and pytm can suggest threats from it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Graphviz supplies <code>dot</code>, which draws the picture.
2. Boundaries, actors, servers and stores are objects, and <code>Dataflow</code> joins them.
3. <code>--dfd</code> prints the graph as text, which <code>dot -Tpng</code> turns into an image.
4. <code>--list</code> shows the threat rules pytm can apply.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt ___ -y graphviz                      # provides the dot command
```
<details><summary>Check the blanks</summary><code>install</code></details>

### Use OWASP Threat Dragon
Threat Dragon is the free desktop or web tool that draws the DFD and suggests STRIDE threats per element.
```bash
# Download the AppImage from the OWASP Threat Dragon releases page on GitHub, then:
chmod +x ThreatDragon-*.AppImage              # make it executable
./ThreatDragon-*.AppImage --no-sandbox &      # only add --no-sandbox if the app fails to start
# In the app: Create model > add Actor, Process, Store, Flow, Trust boundary
# Select an element > add a threat by context > set severity and mitigation
# Save the .json model into threat-model/ and export the PDF report
git add threat-model/*.json
```

**Predict first.** Which file belongs in Git: the PDF report or the <code>.json</code> model?

<details><summary>Check your prediction</summary>The <code>.json</code>. It is the source, so changes can be reviewed and the PDF exported again. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>chmod +x</code> makes the downloaded AppImage runnable.
2. <code>--no-sandbox</code> turns off a protection, so add it only if the app will not start.
3. Draw the elements first, then select each one and add its threats.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
chmod +x ThreatDragon-*.AppImage              # ___ it executable
```
<details><summary>Check the blanks</summary><code>make</code></details>

### Require the model to change with risky code
A pull request check that fails when auth, payment or infrastructure paths change without a model update or a reviewed waiver label.
```yaml
# .github/workflows/threat-model-gate.yml
name: threat-model-gate
on:
  pull_request:
permissions:
  contents: read                              # least privilege token
jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0                      # need history to diff against the base branch
      - name: Fail if risky paths changed without the model
        env:
          BASE_REF: ${{ github.base_ref }}
          LABELS: ${{ join(github.event.pull_request.labels.*.name, ',') }}
        run: |
          changed=$(git diff --name-only "origin/${BASE_REF}...HEAD")
          risky=$(echo "$changed" | grep -E '^(src/auth|src/payments|infra/)' || true)
          model=$(echo "$changed" | grep -E '^threat-model/' || true)
          if [ -n "$risky" ] && [ -z "$model" ] && ! echo "$LABELS" | grep -q 'threat-model-reviewed'; then
            echo "Risky paths changed but threat-model/ was not updated:"
            echo "$risky"
            echo "Update the model or ask a security reviewer to add the threat-model-reviewed label."
            exit 1
          fi
```

**Predict first.** A pull request changes <code>src/payments/pay.py</code> and nothing else. What are the two ways to get it through?

<details><summary>Check your prediction</summary>Update a file in <code>threat-model/</code> in the same pull request, or have a reviewer add the <code>threat-model-reviewed</code> label. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>fetch-depth: 0</code> is needed so Git can compare with the base branch.
2. The three-dot <code>git diff</code> lists files changed on this branch only.
3. <code>|| true</code> keeps the script alive when <code>grep</code> finds nothing.
4. The <code>if</code> fails only when risky files changed, the model did not, and the label is missing. Add <code>labeled</code> to the trigger types if the label should rerun the check.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
contents: read                              # ___ privilege token
```
<details><summary>Check the blanks</summary><code>least</code></details>

### Add a threat-model checklist to every pull request
A template makes the four questions a habit instead of a meeting.
```bash
cat > .github/pull_request_template.md <<'EOF'
## Security check
- [ ] Does this change add or alter a data flow, store, role or external service? If yes, threat-model/ is updated
- [ ] New threats have IDs in threats.csv and a response (mitigate, eliminate, transfer, accept)
- [ ] Each mitigation has a requirement ID and a test
- [ ] No secrets, tokens or customer data in code, logs or screenshots
EOF
git add .github/pull_request_template.md
```

**Predict first.** A checkbox can be ticked without thinking. What makes this list still worth having?

<details><summary>Check your prediction</summary>It asks the question at the right moment, and the reviewer can see a claim to check. The automated gate backs it up. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. GitHub fills every new pull request with this file.
2. The first box asks about data flows, stores, roles and services, the changes that create new threats.
3. The third box links each fix to a requirement and a test.
4. The template works once it is on the default branch.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
- [ ] Does ___ change add or alter a data flow, store, role or external service? If yes, threat-model/ is updated
```
<details><summary>Check the blanks</summary><code>this</code></details>

### Write a security requirement as a test
A requirement is only real when something fails if it breaks. This pytest proves the lockout rule from requirement SR-12.
```python
# test_login_guard.py - run: pip install pytest && pytest -q
import time

class LoginGuard:
    """Reject attempts after max_failures inside the window (SR-12)."""
    def __init__(self, max_failures=5, window=600, now=time.time):
        self.max, self.window, self.now = max_failures, window, now
        self.failures = {}                       # account -> list of timestamps

    def allowed(self, account):
        t = self.now()
        recent = [x for x in self.failures.get(account, []) if t - x < self.window]
        self.failures[account] = recent
        return len(recent) < self.max

    def record_failure(self, account):
        self.failures.setdefault(account, []).append(self.now())

def test_sr12_lockout_after_five_failures():
    clock = [1000.0]
    g = LoginGuard(now=lambda: clock[0])
    for _ in range(5):
        assert g.allowed("amina")
        g.record_failure("amina")
    assert not g.allowed("amina")                # sixth attempt is blocked
    assert g.allowed("tunde")                    # other accounts unaffected
    clock[0] += 601                              # window passes
    assert g.allowed("amina")
```

**Predict first.** Amina fails five times. Is her sixth attempt allowed, and is Tunde affected?

<details><summary>Check your prediction</summary>Hers is blocked and his is allowed, because failures are counted per account. After 601 seconds she may try again. Output checked by running it.</details>

**Trace it.**

1. <code>allowed</code> keeps only failures inside the 600-second window, then checks there are fewer than five.
2. The test passes in a fake clock, so it can jump ahead without waiting ten minutes.
3. The name <code>test&#95;sr12&#95;...</code> ties the test to requirement SR-12.
4. Running the file with Python prints nothing; <code>pytest</code> is what calls the test.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>time</code></details>

### Track threats as GitHub issues
Free option for small teams. One issue per accepted mitigation, labelled with the STRIDE letter.
```bash
gh auth login                                          # one-time login for the gh CLI
gh label create stride-S --color D93F0B --description "Spoofing" 2>/dev/null || true
gh label create stride-I --color B60205 --description "Information disclosure" 2>/dev/null || true
gh label create threat-model --color 0E8A16 2>/dev/null || true
gh issue create \
  --title "T-04: ownership check on transaction history" \
  --label threat-model --label stride-I \
  --body "Threat T-04 (Information disclosure, score 20). Requirement SR-21: every read checks the record belongs to the caller and writes an audit event. Done when test_history_ownership passes in CI."
gh issue list --label threat-model                     # the security backlog
```

**Predict first.** Why put "Done when test_history_ownership passes in CI" in the issue?

<details><summary>Check your prediction</summary>It gives a clear finish line. Without it, someone can close the issue because the work feels complete. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>|| true</code> lets the script continue when a label already exists.
2. Labels must exist before <code>issue create</code> uses them.
3. The title carries the threat ID, which links the issue to the table.
4. The final list, filtered by label, is your security backlog.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gh auth ___                                          # one-time login for the gh CLI
```
<details><summary>Check the blanks</summary><code>login</code></details>

### Create the same ticket in Jira
Jira Cloud's REST API takes a plain string description on version 2. Keep the token in an environment variable, never in the script.
```bash
export JIRA_BASE="https://yourteam.atlassian.net"      # your site
export JIRA_EMAIL="you@example.com"
export JIRA_TOKEN="$(cat ~/.jira_token)"               # API token stored with chmod 600
curl -sS -u "$JIRA_EMAIL:$JIRA_TOKEN" \
  -H "Content-Type: application/json" \
  -X POST "$JIRA_BASE/rest/api/2/issue" \
  -d '{"fields":{
        "project":{"key":"PAY"},
        "issuetype":{"name":"Task"},
        "summary":"T-04 Ownership check on transaction history",
        "description":"STRIDE: I. Score 20. Requirement SR-21. Done when linked test passes.",
        "labels":["threat-model","stride-I"]}}'
# Expected: JSON containing the new issue key such as PAY-123
```

**Predict first.** Why read the token with <code>cat ~/.jira&#95;token</code> and not type it in the command?

<details><summary>Check your prediction</summary>A typed token is saved in your shell history. A file with mode 600 can be read only by you. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>-u email:token</code> logs in to the Jira API.
2. The JSON names the project, the issue type, the summary and the labels.
3. A reply containing a key such as <code>PAY-123</code> means it worked.
4. <code>-sS</code> hides the progress bar but still shows errors.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
export JIRA_BASE="https://___team.atlassian.net"      # your site
```
<details><summary>Check the blanks</summary><code>your</code></details>

### Ask a local model for a first-pass threat list
A local model keeps the design private and costs nothing. This is a drafting aid, never an authority.
```bash
curl -fsSL https://ollama.com/install.sh | sh          # install Ollama (review the script first if you prefer)
ollama pull llama3.1:8b                                # about 5 GB, fine on 16 GB RAM
cat > prompt.txt <<'EOF'
You are helping with a defensive threat model. Use ONLY the elements listed below.
Elements: user (actor), api (process), db (store), sms (external).
Flows: user->api HTTPS, api->db SQL over TLS, api->sms HTTPS.
For each element and flow return STRIDE threats as JSON lines with keys:
element, stride (one letter), threat, suggested_control.
Do not invent components. Do not include attack steps or payloads.
EOF
ollama run llama3.1:8b < prompt.txt > ai-draft.txt     # review every line before using it
```

**Predict first.** The model returns a threat about a "payment gateway". Your diagram has none. What do you do?

<details><summary>Check your prediction</summary>Reject it. The prompt told the model to use only the listed elements, so this one is invented. Models do this confidently, which is why every line is reviewed. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The model runs on your own machine, so the design does not leave it.
2. The prompt lists every element and flow, which limits what the model can talk about.
3. Asking for JSON lines makes the answer easy to check with a script.
4. The output is named <code>ai-draft.txt</code> as a reminder that nothing in it is confirmed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -fsSL https://ollama.com/___.sh | sh          # install Ollama (review the script first if you prefer)
```
<details><summary>Check the blanks</summary><code>install</code></details>

### Validate AI output with a script
Never paste model output straight into the model. Check it against the real diagram, and keep it labelled as a draft.
```python
# check_ai.py - run: python3 check_ai.py ai-draft.txt
import json, sys

ELEMENTS = {"user", "api", "db", "sms", "user->api", "api->db", "api->sms"}  # from the real DFD
STRIDE = set("STRIDE")
good, bad = [], []
for line in open(sys.argv[1]):
    line = line.strip()
    if not line.startswith("{"):
        continue                                   # skip chatter around the JSON
    try:
        t = json.loads(line)
    except json.JSONDecodeError:
        bad.append(("not json", line)); continue
    if t.get("element") not in ELEMENTS:
        bad.append(("unknown element, likely invented", t))
    elif t.get("stride") not in STRIDE:
        bad.append(("bad STRIDE letter", t))
    else:
        t["status"] = "ai-draft"                   # a human must confirm before it counts
        good.append(t)
print(f"{len(good)} usable drafts, {len(bad)} rejected")
for why, item in bad:
    print("REJECT:", why, item)
json.dump(good, open("ai-checked.json", "w"), indent=2)
```

**Predict first.** A line has the element <code>redis</code>, which is not in the diagram. Which list does it land in, and what status do the good lines get?

<details><summary>Check your prediction</summary>It lands in <code>bad</code>, with the reason "unknown element, likely invented". Good lines are marked <code>ai-draft</code>, because passing a format check does not make a threat true. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. <code>ELEMENTS</code> is copied from your real diagram, so the script knows what exists.
2. Lines that do not start with <code>{</code> are skipped as chatter.
3. Three checks run in order: valid JSON, known element, valid STRIDE letter.
4. Good drafts are saved to a new file for a person to confirm.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, sys
```
<details><summary>Check the blanks</summary><code>json</code></details>

### Write a safe prompt for threat-model assistance
A reusable template that forces structure, grounding and honesty. Paste it into any assistant after removing secrets.
```text
Role: defensive security reviewer. Task: STRIDE review of the diagram below.
Rules:
1. Use only the elements and flows I list. If something is missing, ask; do not invent it.
2. For each threat give: element, STRIDE letter, one-sentence threat, a defensive control, and the evidence you would look for to confirm the control exists.
3. Do not give attack steps, payloads or exploit code.
4. Do not rate likelihood or say anything is "mitigated". I decide that.
5. End with five questions about the design you could not answer from the text.
Diagram (text): <paste elements, flows and trust boundaries>
```

**Predict first.** Why is the model told not to say anything is "mitigated"?

<details><summary>Check your prediction</summary>It cannot see your running system. Only you can confirm that a control exists and works, so that judgement stays with you. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The role and task say what kind of help is wanted.
2. Rule 1 stops invention, and asking for evidence in rule 2 makes each control something you can check.
3. Rule 3 keeps the output defensive.
4. The five closing questions often show what the diagram left out.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Role: defensive ___ reviewer. Task: STRIDE review of the diagram below.
```
<details><summary>Check the blanks</summary><code>security</code></details>

### Gate an agent's tools by risk
For any LLM agent, decide in code what it may do alone and what needs a person. This is the core defence for excessive agency.
```python
# tool_gate.py - least privilege plus human approval for side effects
READ_ONLY = {"search_docs", "read_ticket"}          # safe to run automatically
NEEDS_APPROVAL = {"send_email", "create_refund"}    # side effects: a human must say yes
# anything else is denied by default

def run_tool(name, args, tools, audit):
    if name in READ_ONLY:
        pass
    elif name in NEEDS_APPROVAL:
        ok = input(f"Approve {name} {args}? [y/N] ").strip().lower() == "y"
        if not ok:
            audit.append(("denied", name, args))
            return "denied by reviewer"
    else:
        audit.append(("blocked", name, args))       # unknown tool: refuse and log it
        return "tool not allowed"
    audit.append(("ran", name, args))               # log every call for later review
    return tools[name](**args)
```

**Predict first.** The agent calls a tool named <code>delete&#95;user</code>, which is in neither set. What happens?

<details><summary>Check your prediction</summary>It is refused with "tool not allowed" and logged as <code>blocked</code>. Unknown tools are denied by default. Output checked by running it.</details>

**Trace it.**

1. Read-only tools run at once.
2. Tools with side effects wait for a person, and anything other than <code>y</code> means no.
3. Every path adds to <code>audit</code>, so refusals are recorded as well as actions.
4. <code>tools&#91;name&#93;(&#42;&#42;args)</code> runs only after one of the two checks has passed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
audit.append(("denied", name, ___))
```
<details><summary>Check the blanks</summary><code>args</code></details>

### Threat-model checklist for an LLM or MCP feature
Keep it in the repo and answer it for every new tool or data source the model can reach.
```yaml
# threat-model/llm-checklist.yml
feature: support-assistant
untrusted_inputs: [user_message, retrieved_documents, tool_output]   # anything the model reads
tools:
  - name: read_ticket
    worst_case_if_model_is_fooled: reads another customer's ticket
    controls: [scoped_token_per_user, audit_log]
  - name: create_refund
    worst_case_if_model_is_fooled: money leaves the account
    controls: [human_approval, amount_limit, idempotency_key]
secrets_in_prompt: false              # secrets never go into prompts or context
output_handling: treat_as_untrusted   # validate before it reaches a shell, SQL or HTML
egress: allow_list_only
mcp_servers:
  - name: ticketing
    pinned_version: true
    token_scope: read_tickets_only
    reviewed_by: security
evals: threat-model/evals/            # regression prompts that must keep failing safely
```

**Predict first.** Why does the file ask for the "worst case if the model is fooled" and not for its likelihood?

<details><summary>Check your prediction</summary>Assume the model can be fooled by text it reads. The useful question is how much damage follows, because that is what your controls can limit. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>untrusted&#95;inputs</code> lists everything the model reads, including tool output.
2. Each tool has its worst case beside the controls that limit it. Refunds need a person, a limit and an idempotency key.
3. <code>treat&#95;as&#95;untrusted</code> means model output is checked before it reaches a shell, SQL or a page.
4. <code>evals</code> points to tests that keep these protections working.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
untrusted_inputs: [user_message, ___, tool_output]   # anything the model reads
```
<details><summary>Check the blanks</summary><code>retrieved_documents</code></details>

### Trace threat to requirement to test
A tiny traceability file lets CI prove that every mitigated threat has a requirement and a test.
```bash
cat > threat-model/trace.csv <<'EOF'
threat,requirement,test
T-01,SR-10 idempotency key required on transfers,tests/test_idempotency.py
T-03,SR-14 audit event for every transfer,tests/test_audit.py
T-04,SR-21 ownership check on history,tests/test_history_ownership.py
T-05,SR-12 lockout and rate limits,tests/test_login_guard.py
EOF
# fail if a mitigated threat has no trace row
for id in $(awk -F, '$7=="mitigate"{print $1}' threat-model/threats.csv); do
  grep -q "^$id," threat-model/trace.csv || echo "MISSING trace for $id"
done
# also fail if a listed test file does not exist
awk -F, 'NR>1{print $3}' threat-model/trace.csv | while read -r f; do [ -f "$f" ] || echo "MISSING file $f"; done
```

**Predict first.** The threat table has mitigated threats T-01 to T-06, but the trace lists only T-01, T-03, T-04 and T-05. What does the loop print?

<details><summary>Check your prediction</summary><code>MISSING trace for T-02</code> and <code>MISSING trace for T-06</code>. T-07 is accepted, so it is not checked. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Each trace row links a threat to a requirement and to a test file.
2. <code>awk</code> picks the IDs whose seventh column is <code>mitigate</code>.
3. <code>grep -q &quot;^$id,&quot;</code> looks for that ID at the start of a line.
4. The last line checks that each listed test file really exists. Both checks only print, so add an <code>exit 1</code> to use them as a gate.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
threat,___,test
```
<details><summary>Check the blanks</summary><code>requirement</code></details>

## Try it
### Lab 1: Draw a DFD with trust boundaries
Goal: a one-page diagram of a small wallet app that you can explain in two minutes.
1. Create `threat-model/dfd.mmd` with the Mermaid example from this lesson, then change it to match a real app you know (or the Statusboard app from the projects module).
2. List every actor, process, data store and flow. Label each flow with protocol and data (for example "HTTPS, session token").
3. Draw at least two trust boundaries as subgraphs.
4. Render it with the Mermaid CLI, or open the file in a Markdown preview that supports Mermaid.
5. Explain it aloud in two minutes, or write the explanation in `threat-model/README.md`.

**Verify:** `ls threat-model/` shows `dfd.mmd` and `dfd.png`, the PNG opens, and you can point to the arrow that crosses each boundary.

### Lab 2: STRIDE and rank
Goal: a ranked threat table with a response for every row.
1. Copy the CSV example into `threat-model/threats.csv`.
2. Walk every element and flow from Lab 1 and ask all six STRIDE questions where they apply (remember: external entities only S and R). Add at least eight rows with IDs.
3. Score likelihood and impact from 1 to 5 and write one sentence of reasoning in a notes file for the top three.
4. Give each row a response: eliminate, mitigate, transfer or accept. Accepted rows must name an owner.
5. Run `python3 rank.py threat-model/threats.csv`.

**Verify:** the command prints rows sorted by score with `FIX` on the high-scoring unaccepted ones and exits with code 0 (`echo $?` prints `0`). Remove an owner from an accepted row and it exits non-zero with `accepted without an owner`.

### Lab 3: Model as code with pytm
Goal: regenerate the diagram from Python so it cannot drift.
1. Install Graphviz and create a virtual environment, then `pip install pytm`.
2. Write `tm.py` describing your actors, boundaries, server, datastore and flows (start from the example).
3. Generate the diagram with `python3 tm.py --dfd | dot -Tpng -o threat-model/dfd-pytm.png`.
4. Run `python3 tm.py --list` and compare the threat rules with your own STRIDE table. Note two threats pytm suggests that you missed and one that does not apply.
5. Commit `tm.py` and the PNG.

**Verify:** `file threat-model/dfd-pytm.png` reports a PNG image, and your notes list at least one threat the tool found that your table lacked and one it flagged that you judged not applicable, with a reason.

### Lab 4: From threats to requirements, tickets and tests
Goal: prove the chain threat to requirement to ticket to test for your top two threats.
1. For the two highest-scoring threats write one requirement each with an ID, an actor, a condition, a behaviour and evidence (for example `SR-21`).
2. Create one GitHub issue per requirement with `gh issue create`, labelled `threat-model` and the STRIDE letter. If you use Jira, post the ticket with the REST example.
3. Write one pytest per requirement (use the lockout test as a pattern) and run `pytest -q`.
4. Fill `threat-model/trace.csv` and run the trace-check loop from this lesson.
5. Add the `threat-model-gate` workflow and the pull request template, push a branch, and open a pull request that edits a file under `src/auth/` without touching `threat-model/`.

**Verify:** `pytest -q` prints `2 passed`, the trace-check loop prints nothing, `gh issue list --label threat-model` shows both issues, and the pull request check named `gate` is red with the message "Risky paths changed but threat-model/ was not updated". Add a change under `threat-model/` and it turns green.

### Lab 5: Capstone: an AI-assisted threat model of Statusboard
Goal: take the running project from the projects module through a full, reviewed threat model, using AI as a drafter you check.
1. In the Statusboard repo, draw its DFD (browser, web app, API, database, any alerting webhook) with trust boundaries and add a feature that touches an LLM, for example "summarise this incident with a model".
2. Do your own STRIDE pass first and save it as `threats.csv`. Do not look at the AI output yet.
3. Ask a local model (Ollama) for a draft using the safe prompt, then run `check_ai.py` and read the rejected lines: count how many elements or controls it invented.
4. Compare: for each AI-draft threat decide confirmed, duplicate, not applicable or invented, and write the decision in a `review.md`. Add confirmed new threats to your CSV with `ai-assisted` in the notes.
5. Add the LLM checklist YAML for the summary feature, and apply the tool gate idea: the model may read incident text but may not post, delete or deploy anything.
6. Create requirements, issues and tests for the top three threats, wire in the PR gate, and open a pull request that adds all of it.

**Verify:** `python3 check_ai.py ai-draft.txt` prints a count of usable and rejected drafts, `review.md` records a decision for every AI item, `pytest -q` passes, and the pull request shows green checks. You can answer the question "which threats came from the AI, and which did a human verify?" from the files alone.

## Common mistakes
- **The model is a PDF nobody opens** — it lived outside the repo and never changed → keep it in Git, add `CODEOWNERS`, the PR checklist and the gate, and review it on triggers (new data, new integration, incident).
- **A diagram with 60 boxes** — one giant picture that cannot be reasoned about → one diagram per feature or service, five to fifteen elements, and a separate top-level context diagram.
- **No trust boundaries** — everything looks equally safe → mark every place where trust changes (internet, partner, cluster, LLM provider) and start STRIDE on the arrows crossing them.
- **STRIDE applied to the whole system** — vague answers like "spoofing is possible" → apply it per element and per flow, and use the element-type table (stores mostly T, R, I, D).
- **Threats listed but not decided** — a long list with no response column → every row gets eliminate, mitigate, transfer or accept, with an owner and review date on accepts.
- **Scores with no reasoning** — numbers copied from a template or from the AI → write one sentence per top score, have two people rank, and let the business owner sign off on risk.
- **Treating the tool's report as truth** — Threat Dragon or pytm lists threats from the diagram, and some are already mitigated or irrelevant → mark them mitigated with a reason or not applicable, not "proven bug".
- **Requirements nobody can test** — "the system shall be secure" → rewrite as actor, condition, behaviour and evidence, link to a test ID, and fail CI if the link is missing.
- **Trusting AI output as the model** — the assistant invents components, controls and "already mitigated" claims → give it only your DFD as text, require structured output, validate element names with a script, mark everything ai-draft until a human confirms.
- **Pasting secrets or customer data into an assistant** — convenience leaks the very assets you protect → sanitize first, use a local model for sensitive designs, and follow your company policy on external AI tools.
- **Forgetting the AI parts of the system** — the feature uses a model but the DFD has no model, tools or vector store → draw them, mark their inputs untrusted, and answer the LLM checklist for every tool.
- **A threat-model workshop with only security people** — developers and product owners are missing, so the diagram is wrong → include the people who built it and the person who owns the business risk; keep it to 60 minutes.
- **Doing it once** — the system moved on after the first release → treat the model as living: update on design changes, after incidents, and at least quarterly for critical services.

## Security notes
- Keep threat models in a private repository or restricted folder: a ranked list of weaknesses is sensitive until they are fixed. Do not post them in public tickets.
- Apply least privilege to the model's own tooling: `CODEOWNERS` for `threat-model/`, protected `main`, and a CI token with read-only `contents` permission as in the gate workflow.
- Never put secrets, real customer data, production hostnames or credentials into diagrams, issue text or AI prompts. Use placeholders.
- Treat AI output as **untrusted input**: validate structure, check every referenced element against the real DFD, label drafts, and require a human to approve risk ranking and every acceptance.
- Prefer a local model for sensitive designs. If you use a hosted assistant, check data retention and training terms, and follow company policy.
- For LLM features, put controls in architecture, not only in the prompt: least-privilege tools, scoped tokens, human approval for side effects, egress allow-lists, output validation, audit logs and an evaluation set that runs in CI.
- Prompt injection (including indirect injection through retrieved documents or tool output) cannot be fully prevented by wording. Assume the model can be steered and limit what a steered model can do.
- Vet MCP servers and agent plugins like any third-party code: pin versions, read what tools they expose, run them with narrow credentials, and monitor their calls.
- Record every accepted risk with owner, reason and review date, and re-check the date in CI or in a quarterly review. Unowned acceptance is hidden risk.
- Connect the model to detection: for each high-ranked threat, name the log or alert that would show it happening (audit event, WAF rule, Falco rule), then test that alert fires.
- Regulatory duties are real: personal data in a wallet or health app has legal requirements (for example Nigeria's NDPA and card-data standards). Treat the model as supporting evidence and ask legal or compliance to confirm obligations.
- Do not turn the exercise into an attack guide: describe threats as abstract conditions and controls, and keep exploit details out of tickets and models.

## Interview questions
**Q:** What is threat modeling and when do you do it?
**A:** It is a structured way to find and decide on what could go wrong in a design, ideally at the planning stage and again when the design, data or integrations change. The output is a diagram, a ranked threat list and decisions that become requirements and tests.

**Q:** What are the four questions of threat modeling?
**A:** What are we working on, what can go wrong, what are we going to do about it, and did we do a good job. They map to the diagram, STRIDE, the response and requirements, and validation.

**Q:** Name the six STRIDE categories and the property each breaks.
**A:** Spoofing (authenticity), Tampering (integrity), Repudiation (non-repudiation), Information disclosure (confidentiality), Denial of service (availability), Elevation of privilege (authorization).

**Q:** What is a trust boundary and why does it matter?
**A:** It is a line where data crosses between zones of different trust, such as internet to API or app to third party. Most design flaws sit on flows that cross one, so you inspect those first.

**Q:** Which STRIDE categories usually apply to a data store?
**A:** Mostly Tampering, Repudiation, Information disclosure and Denial of service. Spoofing and elevation of privilege are usually about the processes and identities in front of the store.

**Q:** Threat versus vulnerability versus risk?
**A:** A threat is something that could cause harm, a vulnerability is a weakness it could use, and risk is the likelihood and impact when both exist on something valuable. You manage risk mostly by fixing vulnerabilities and adding controls.

**Q:** How do you rank threats, and why not use CVSS?
**A:** Use likelihood times impact with a written reason for each score. CVSS rates a specific known vulnerability in a product, so it fits scanner findings, not design-level threats.

**Q:** What are the four responses to a threat?
**A:** Eliminate it, mitigate it with a control, transfer it to a better-placed party, or accept it with an owner and review date. Ignoring it is not one of the options.

**Q:** What makes a good security requirement?
**A:** It states actor, condition, behaviour and evidence, so it can be tested, and it is linked to the threat it reduces. "Lock the account for 15 minutes after five failures and log it" is testable; "be secure" is not.

**Q:** How do you keep a threat model from going stale?
**A:** Store it in the repo, review it in pull requests, add CODEOWNERS and a PR gate for risky paths, and revisit on triggers such as new data, new integrations or incidents.

**Q:** Scenario: the team says the model is a waste of time because the scanners are green. What do you say?
**A:** Scanners find code and dependency flaws; they cannot see missing design controls like absent ownership checks or no audit trail. Show one design threat a scanner would never flag and the cheap fix it led to.

**Q:** Where does AI help in threat modeling, and where must you not trust it?
**A:** It helps with breadth, wording requirements and summarising designs. It must not decide risk ranking, claim a control exists, or define your architecture, because it cannot see your system and invents confident detail.

**Q:** How would you review an AI-generated threat list?
**A:** Check every threat against the real DFD (a script that rejects unknown elements helps), mark drafts as ai-draft, confirm or discard each with a reason, and have a human own scoring and acceptance.

**Q:** How do you threat-model an LLM agent with tools?
**A:** Draw the model, tools, data sources and system prompt with untrusted inputs marked, then ask per tool what the worst outcome is if the model is fooled. Apply least privilege, human approval for side effects, output validation, logging and evals.

**Q:** What is indirect prompt injection and how do you defend against it?
**A:** It is untrusted content the model reads (a web page, document or tool result) that tries to steer its behaviour. Defence is architectural: limit tool power, separate and mark untrusted data, require approval for side effects, restrict egress and monitor calls.

**Q:** Scenario: a fintech asks how threat modeling helps with an audit. What do you show?
**A:** The versioned model, the trace from threat to requirement to ticket to test, the pipeline gate that enforces updates, and the accepted-risk register with owners. It is evidence that risk decisions were made deliberately.

## Quiz
### In STRIDE, what does the letter R stand for?
- [ ] Rate limiting
- [x] Repudiation
- [ ] Recovery
- [ ] Redundancy
> R is Repudiation: a user or system denies an action because no trustworthy record exists.

### Where should you look first for design-level threats on a DFD?
- [ ] At the longest arrow
- [ ] At the data stores only
- [x] At data flows that cross a trust boundary
- [ ] At the external entities only
> Trust changes at boundaries, so flows crossing them carry the most risk.

### Which is the best threat response when you can simply stop storing card numbers?
- [x] Eliminate the threat by removing the data
- [ ] Accept it and add a note
- [ ] Transfer it to the user
- [ ] Mitigate it with a longer password policy
> Data you do not hold cannot leak, so removing it beats adding controls around it.

### Which statement is a testable security requirement?
- [ ] The app must be secure
- [ ] Developers should be careful with passwords
- [x] After five failed logins in ten minutes, the account is locked for fifteen minutes and an audit event is written
- [ ] The login page should use good practice
> It names the condition, the behaviour and the evidence, so a test can fail if it breaks.

### Why is CVSS a poor fit for ranking design threats?
- [ ] CVSS only works on Windows
- [x] CVSS scores a specific known product vulnerability, not a design-level threat in your system
- [ ] CVSS cannot produce numbers
- [ ] CVSS is only for hardware
> Use likelihood times impact with reasons for design threats and CVSS for scanner findings.

### An AI assistant lists a threat naming a "Redis cache" your diagram does not contain. What do you do?
- [ ] Add Redis to the diagram
- [ ] Ship the list unchanged
- [x] Reject or question it as invented, and keep only threats that match real elements
- [ ] Ask the AI to rank it higher
> Models invent components; every item must be checked against the real system.

### Who should decide the risk ranking and accepted risks?
- [ ] The AI assistant
- [ ] The scanner
- [x] Humans who own the system and the business risk
- [ ] Whoever commits last
> Risk acceptance is a business decision with an owner, never an automatic output.

### What is the strongest defence against a prompt-injected agent sending money?
- [ ] A longer system prompt saying "never send money"
- [ ] Hiding the system prompt
- [x] Least-privilege tools with human approval and limits on payment actions
- [ ] Using a bigger model
> Wording cannot guarantee behaviour; architecture limits what a fooled model can do.

### Which pipeline control keeps a threat model from going stale?
- [ ] A yearly reminder email
- [x] A PR check that fails when risky paths change without a model update or reviewed waiver
- [ ] A larger diagram
- [ ] A PDF export
> Enforcing the update in the pull request ties the model to every risky change.

### Which tool lets you describe a DFD in Python and regenerate the diagram on each commit?
- [ ] Trivy
- [ ] Gitleaks
- [x] pytm
- [ ] Kyverno
> pytm is an OWASP threat modeling tool where the model is code.

### What does LINDDUN focus on?
- [ ] Network performance
- [x] Privacy threats
- [ ] Container image size
- [ ] Build speed
> LINDDUN is a privacy threat modeling method, a cousin of STRIDE.

### Recall (Security Foundations): what does the CIA triad contain?
- [ ] Cost, impact, audit
- [ ] Code, input, access
- [ ] Cache, index, archive
- [x] Confidentiality, integrity, availability
> CIA is the three goals.

### Recall (Architecture): what is a trust boundary?
- [x] Where trust level changes
- [ ] A firewall brand
- [ ] A database
- [ ] A server rack
> Boundaries separate trust levels.

### Recall (DevSecOps): why model threats early?
- [ ] It is required by Git
- [ ] It speeds CPUs
- [ ] It removes bugs
- [x] Fixes are cheaper
> Early fixes cost less.

## Cheat sheet
| Command / term | What it does |
|---|---|
| Four questions | What are we working on, what can go wrong, what will we do, did we do well |
| DFD | Diagram of actors, processes, stores and flows |
| Trust boundary | Line where trust level changes between zones |
| Asset | Something of value to protect |
| Threat | Event or actor that could harm an asset |
| Vulnerability | Weakness a threat could use |
| Risk | Likelihood x impact on something valuable |
| STRIDE | Spoofing, Tampering, Repudiation, Information disclosure, DoS, Elevation of privilege |
| Per-element STRIDE | Ask the six questions at each element and flow |
| Likelihood x impact | 1-5 by 1-5 score used to sort design threats |
| CVSS | Severity score for a known vulnerability, not for design threats |
| Eliminate / mitigate / transfer / accept | The four responses to a threat |
| Security requirement | Testable sentence: actor, condition, behaviour, evidence |
| OWASP ASVS | Catalogue of verifiable application security requirements |
| Attack tree | Goal at the root broken into conditions to find cheap defences |
| PASTA | Seven-stage risk-centric threat modeling process |
| LINDDUN | Privacy-focused threat modeling method |
| Threat Dragon | Free OWASP tool to draw DFDs and suggest STRIDE threats |
| pytm | Python library to model a system as code and generate DFDs |
| `python3 tm.py --dfd \| dot -Tpng -o dfd.png` | Render a pytm model as an image |
| `npx @mermaid-js/mermaid-cli -i a.mmd -o a.png` | Render Mermaid diagram to PNG |
| CODEOWNERS | Auto-requests reviewers for the threat-model folder |
| PR gate | CI check that fails if risky code changed without the model |
| Traceability | Threat to requirement to ticket to test chain |
| `gh issue create --label threat-model` | Track a mitigation as a GitHub issue |
| ai-draft | Status for unverified AI-generated threats |
| Prompt injection | Untrusted text steering an LLM; limit with architecture |
| Excessive agency | LLM tool power beyond what the task needs |
| OWASP Top 10 for LLM Applications | Shared vocabulary for LLM risks |
| MITRE ATT&CK / ATLAS | Catalogues of adversary behaviour for systems and AI systems |

## Go deeper
- Abhishek Veeramalla, "DevOps to DevSecOps in 9 Hours" (Day 1) — shift left and a hands-on OWASP Threat Dragon STRIDE model with a PDF report.
- TryHackMe DevSecOps learning path and "DevSecOps: Introduction" walkthroughs — shift-left culture, security silos, gates and the SDLC models.
- Jim Bird, "DevOps for Finance" (O'Reilly) — security as code, threat modeling in regulated, high-stakes systems and audit trails.
- CompTIA Security+ SY0-701 course notes — vocabulary of assets, threats, vulnerabilities, risk and zero trust.
- DevSecOps Masterclass 2026 playlist titles (STRIDE with AI, fintech threat modeling with Jira, LLM security) — topic list only; no captions were available, so nothing here is quoted from those videos.
- OWASP Threat Modeling Cheat Sheet and Threat Dragon: https://owasp.org/
- OWASP ASVS and Top 10 for LLM Applications: https://genai.owasp.org/ and https://owasp.org/www-project-application-security-verification-standard/
- MITRE ATLAS: https://atlas.mitre.org/
- GitHub Actions documentation: https://docs.github.com/en/actions
- Jira Cloud REST API: https://developer.atlassian.com/cloud/jira/platform/rest/v2/

