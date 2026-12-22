---
id: real-world-projects
title: "Real-World AI Projects: Scope, Build, Evaluate, Ship and Show Your Work"
group: AI Engineering
order: 66
level: advanced
time: 30h
summary: Turn the stages into shipped, evidence-backed projects. Scoping and scoring ideas, a repo anatomy with spec, evaluation and CI, six blueprints (document Q&A, support triage, a tool-using agent, a forecasting service, voice notes to tasks, a private assistant), planning with a critical path, cost estimates, demo and review rubrics, and writing the case study that shows your work.
clear: true
---
## Overview
The earlier stages teach pieces: data, models, retrieval, agents, services, operations, infrastructure and security. Employers, clients and your own confidence come from **finished systems that work, are measured and are honestly described**. This module is the bridge. It does not teach new algorithms; it shows how to **choose and scope a project, structure its repository, build against a spec, evaluate it, deploy it, secure it and tell the story**, and it gives six **blueprints** that combine the stage modules into portfolio-grade projects.

Three habits separate strong projects from tutorials. **A real user and a real problem** (even one user). **An evaluation you can rerun** (a golden set and a metric), so improvement is evidence, not opinion. **Honest limits** (what it cannot do, what you did not test). LLM & AI Application Security, AI Backend and APIs, MLOps and LLMOps and 65 checklists apply to every blueprint, and the pet projects in the earlier project module cover DevOps-style builds; these blueprints are the AI-engineering counterparts.

Sources behind this module: the practices taught across stages 1 to 17, the NIST AI RMF habit of mapping and measuring risk, model-card and data-sheet documentation traditions, and standard project-planning methods (critical path). Text, code and exercises are written for this course. The runnable examples use scikit-learn and the standard library with synthetic data and stub components so the planning, evaluation and documentation logic can be tested; deployment snippets were written from documentation and not run here. Prices and throughput are placeholders; use your own measurements.

**Where this fits:** this is the AI path capstone, covering scoping, evaluation and shipping. [Ten Pet Projects](#pet-projects) has the infrastructure-flavoured pet projects and [Projects & Capstones](#projects) the DevOps capstone.

**You will be able to:**
- Choose and scope a project you can finish.
- Structure a repo with spec, evaluation and CI.
- Pick from three blueprint families and plan milestones.
- Evaluate, demo and write an honest case study.

**Before you start:** You have worked through the earlier AI modules, especially [RAG Systems](#rag-systems), [AI Backend and APIs](#ai-backend-apis) and [Agents](#ai-agents).

## Why it matters
**Before:** a portfolio of notebooks and screenshots. Nobody can tell if the work functions, how good it is or what it cost, and a hiring manager cannot run any of it.

**After:** each project has a one-line problem statement, a live demo or a recorded walkthrough, a repository that runs from a clean clone, an evaluation report with numbers, a cost and risk note and a short write-up of what went wrong and how it was fixed.

**Real-world example:** a Jos graduate builds a "campus handbook assistant" for a department: answers from the real handbook with page citations, refuses when the handbook is silent, scores 87 percent on a 60-question golden set, costs a few dollars a month, and has a limits section that names what it cannot answer. Three lecturers use it for a month; their feedback became the second version and the case study that got interviews.

## Diagram
```mermaid
flowchart LR
    I[Idea<br/>real user] --> S[Score and scope<br/>one-page spec]
    S --> B[Build thin slice<br/>end to end]
    B --> E[Evaluate<br/>golden set, metrics]
    E --> H[Harden<br/>security, cost, limits]
    H --> D[Deploy<br/>demo and monitoring]
    D --> F[Feedback<br/>real users]
    F --> E
    D --> W[Case study<br/>README, numbers, lessons]
```
Build a thin slice first, measure, then improve; do not polish components before the whole path works.

## Core concepts
### Choosing and scoping a project worth finishing
Good ideas have a **named user**, a **painful, frequent task**, **data you can legally use**, a **measurable success definition** and a **scope you can finish in a few weeks**. Score candidates on a simple rubric before you start: user value, data availability, feasibility with your skills and hardware, risk (privacy, safety, harm if wrong), learning value for your target role, and time to a working slice. Prefer ideas where **being slightly wrong is cheap** (search, drafting, triage with human review) over ones where errors are costly (medical, legal and financial decisions) until you have strong evaluation and oversight.

Write a **one-page spec** before coding: the problem in one sentence, the user, inputs and outputs, what "good" means (the metric and a target), what is **out of scope**, data sources and their licences or consent, the main risks and the first thin slice. Cut scope aggressively: one document set, one channel, one language, one workflow. A narrow project that works and is measured beats a broad one that demos well once. Keep a list of "later" ideas so you are not tempted to add them now.

- **Named user, frequent pain, usable data, measurable goal, finishable scope.**
- **Score ideas** on value, data, feasibility, risk, learning and time.
- **Prefer cheap-to-be-wrong tasks** at first.
- **One-page spec** with out-of-scope list.
- **Cut scope; keep a "later" list.**

<!-- flow: List ideas:doc|Score them:chart|Write the spec:code|Pick one thin slice:check -->
<!-- say: List a few ideas with real users. | Score them on value, data, feasibility and risk. | Write a one-page spec and choose the thinnest useful slice. -->
<!-- ex: 0 -->
<!-- q: What document do you write before coding a project? | write_one_page_____() | spec | Problem, user, metric, out of scope, risks. -->

<!-- simple: A good project has a named user, a clear problem and a small first version. -->
<!-- deep: Scope to something finishable in weeks. -->

### Project anatomy: repository, spec, evaluation and CI
Structure projects so a stranger can run and judge them. A good layout has: `README.md` (problem, demo, architecture diagram, how to run, evaluation results, limitations, security notes), `docs/` (spec, decisions, model card or data sheet), `src/` (application code with the API and pipeline separated), `data/` (small sample or generated data plus a script to fetch or create the rest; **never commit private data or secrets**), `evals/` (golden set, graders, report script), `tests/`, `infra/` or a container file and compose file, a `Makefile` or task runner with `make test`, `make eval` and `make run`, a pinned dependency lock file, a `.env.example` with variable names only, a `LICENSE` and a CI workflow that runs tests, evaluation and scans ([CI/CD & GitHub Actions](#cicd), [DevSecOps Pipeline](#devsecops), [Software Supply Chain Security](#supply-chain), [LLM & AI Application Security](#llm-security) and [MLOps and LLMOps](#mlops-llmops)).

Work in **thin vertical slices**: first an end-to-end path with stubs (input to output, even if the "model" is a lookup), then replace each stub with the real component while the evaluation keeps running. Commit often with meaningful messages, keep the main branch runnable and record decisions in short notes (why this embedding model, why this chunk size). Automate what you do twice. A repository that passes a linter for the basics (a README with the key sections, a test folder, an eval folder, ignored secrets, no keys in code) already beats most portfolios.

- **README, docs, src, data sample, evals, tests, infra, Makefile, lock file, `.env.example`, LICENSE, CI.**
- **Thin vertical slices with stubs first.**
- **Never commit private data or secrets.**
- **Decision notes** for key choices.
- **Lint the basics automatically.**

<!-- flow: Skeleton with stubs:box|Replace stubs with real parts:gear|Evals and tests in CI:check|Document and publish:doc -->
<!-- say: Start with a skeleton that runs end to end using stubs. | Replace the stubs one at a time while the evaluation runs. | Put tests and evaluation in CI and write the README. -->
<!-- ex: 1 -->
<!-- q: Which file lists variable names but never real secrets? | cp .env.___ .env | example | Commit the example, never the real file. -->

<!-- simple: A stranger should be able to run and judge it. -->
<!-- deep: Repo layout, spec, evaluation and CI. -->

### Blueprint family A: knowledge assistants (document Q&A and search)
**Project A1: Handbook or policy assistant.** Users ask questions about a fixed document set (a student handbook, a company policy pack, a clinic's protocols). Stack: ingestion and chunking with metadata ([RAG Systems](#rag-systems)), hybrid search with a reranker, a grounded prompt with citations and refusal ([Large Language Models](#large-language-models) and [RAG Systems](#rag-systems)), an API with streaming and limits ([AI Backend and APIs](#ai-backend-apis)) and a small web front end. **Acceptance criteria:** at least 50 golden questions including 10 unanswerable ones; hit rate at k=5 above a target you set from a baseline; refusal on unanswerable questions; every answer cites a source passage; a median latency target; an injection test document that does not change behaviour ([LLM & AI Application Security](#llm-security)). **Extensions:** per-user access control so people only retrieve documents they may see, multilingual questions (English and Pidgin or Hausa where your users need them), and feedback buttons that feed the golden set.

**Project A2: Meeting and sermon notes search.** Transcribe audio ([Generative AI](#generative-ai) speech), segment and summarise, build searchable notes with timestamps and speaker labels, and measure word error rate and answer quality on a small hand-corrected set. This also fits church-media or lecture-capture work. Be careful with consent and storage of recordings.

For both, the **evaluation is the project**: report retrieval and answer metrics separately, show failure examples, and explain what you changed to improve them. Compare at least two designs (for example, vector-only versus hybrid) on the same golden set and keep the table.

- **A1:** grounded handbook assistant with citations and refusals.
- **A2:** transcribed, searchable notes with timestamps.
- **Golden set with unanswerable questions;** separate retrieval and answer metrics.
- **Compare designs on the same data.**
- **Access control and consent** are part of the build.

<!-- flow: Ingest documents:doc|Hybrid retrieval and rerank:net|Grounded answer with citations:robot|Evaluate on a golden set:check -->
<!-- say: Ingest and chunk the documents with metadata. | Retrieve with hybrid search, rerank and answer with citations. | Evaluate retrieval and answers on a golden set including unanswerable questions. -->
<!-- ex: 2 -->
<!-- q: What should an assistant do when the documents do not contain the answer? | if top_score < threshold: return '___' | refuse | Refusal is part of the acceptance criteria. -->

<!-- simple: Knowledge assistants answer questions over documents. -->
<!-- deep: Handbook assistant, search and document Q&A blueprints. -->

### Blueprint family B: automation and agents (triage, workflows and tools)
**Project B1: Support ticket triage.** Classify incoming messages (billing, delivery, technical, complaint), set priority, extract key fields and route to a team. Build a **cheap classical baseline first** (TF-IDF and logistic regression, [Machine Learning](#machine-learning)), then add an LLM only for low-confidence cases (**confidence-based routing**) and report the cost and accuracy trade-off. Add human review for sensitive categories and log corrections as new training data. This pattern fits shops, schools and small businesses.

**Project B2: Workflow assistant with tools.** An agent ([AI Agents](#ai-agents)) that performs a small real workflow: read an inbox export, create calendar events or draft replies, update a spreadsheet or issue tracker. Start with read-only tools, add write tools behind **human approval**, enforce an allow-list and budget, log every action and write a trajectory test suite. **Acceptance criteria:** task success rate on 30 scripted scenarios, zero unapproved side effects across your adversarial cases, a step limit that always terminates and an audit log you can replay.

**Project B3 (stretch): evaluation dashboard.** Build the tracing and evaluation view from [MLOps and LLMOps](#mlops-llmops) for one of your apps: prompt versions, golden-set scores with confidence intervals, cost per request and failures by tag. Showing that you can measure and compare is itself a strong portfolio piece.

- **B1:** classical baseline, LLM fallback on low confidence, human review.
- **B2:** read-only tools first, approvals for writes, trajectory tests, audit log.
- **B3:** evaluation and tracing dashboard.
- **Always report cost versus accuracy.**
- **Zero unapproved side effects is a hard criterion.**

<!-- flow: Cheap baseline:chart|Route low confidence to LLM:robot|Human review sensitive cases:users|Log and learn:check -->
<!-- say: Start with a cheap classifier. | Send only low-confidence cases to the language model. | Keep humans on sensitive cases and log corrections. -->
<!-- ex: 5 -->
<!-- q: Which cases do you send to the expensive LLM in a triage pipeline? | if confidence < ___: use_llm(ticket) | threshold | Only the low-confidence ones. -->

<!-- simple: Automation and agents handle tasks with tools. -->
<!-- deep: Triage, workflows and tool-using agents. -->

### Blueprint family C: prediction services and private deployments
**Project C1: Forecasting service.** Predict a value people care about (a commodity price, shop demand, power outages, exchange-rate movement as an educational exercise, not trading advice). Use real public or self-collected data with a versioned dataset, a proper **time-based train and test split** ([Machine Learning](#machine-learning)), baselines that are hard to beat (last value, seasonal naive), a tracked experiment log, a model registry stage with gates, a drift monitor and a small API that returns a forecast with an **uncertainty range**. **Acceptance criteria:** beats the seasonal-naive baseline on a held-out future window, documented failure periods, a retraining trigger and a model card. State clearly that forecasts are uncertain.

**Project C2: Private assistant on your own hardware.** Serve a small open model quantized to fit your GPU or CPU ([AI Infrastructure](#ai-infrastructure)) behind your own gateway ([AI Backend and APIs](#ai-backend-apis)) with authentication, per-user limits, logging with redaction and a golden-set evaluation ([MLOps and LLMOps](#mlops-llmops)), then run the security checklist ([AI Security](#ai-security): threat model, artifact verification, AI-BOM, red-team tests). **Acceptance criteria:** measured tokens per second at several concurrencies, a cost per million tokens estimate against an API alternative, no raw engine exposed and all secrets outside the repository. This suits organisations with privacy constraints and shows end-to-end ownership.

- **C1:** forecast with baselines, time-based split, uncertainty, monitoring, model card.
- **C2:** private quantized model with gateway, limits, evaluation and security review.
- **Measure throughput and cost; compare with an API.**
- **State limits of any forecast clearly.**
- **Registry gates and retraining trigger** in C1.

<!-- flow: Versioned data:disk|Baseline and model:chart|Registry and monitoring:eye|Serve with uncertainty:server -->
<!-- say: Version the data and beat a strong baseline on a future window. | Register the model with gates and watch for drift. | Serve forecasts with an uncertainty range and a model card. -->
<!-- ex: 6 -->
<!-- q: How should a forecasting model be split into train and test data? | split = ___-based split | time | Never shuffle across time. -->

<!-- simple: Prediction services and private deployments serve models. -->
<!-- deep: Forecasting, classification and local deployments. -->

### Planning: milestones, the critical path and cost
Turn the spec into **milestones with deliverables** you can demonstrate: week 1 thin slice running with stubs; week 2 real data ingested and baseline measured; week 3 main model or retrieval working with the golden set; week 4 hardening (security, limits, monitoring) and deployment; week 5 feedback and write-up. List tasks with durations and **dependencies**, then find the **critical path**: the longest chain that sets the finish date. Tasks off the path have **slack** and can slip a little; tasks on it cannot. This shows where to spend focus (usually data access and evaluation, not model tweaking) and where parallel work is possible. Time-box research and set a rule for when to cut a feature.

Estimate **running cost** before you launch: requests per month times tokens per request times price, plus embeddings, vector storage, hosting, monitoring and your time. Model the effect of **caching, a cheaper model for easy requests and a request limit**, and set a monthly budget with alerts ([AI Backend and APIs](#ai-backend-apis)). For student and personal projects use free tiers, small open models and local development where possible, and shut down anything idle. Record the estimate and the actual in the write-up; the gap teaches more than the number.

- **Weekly milestones with demonstrable deliverables.**
- **Critical path:** the chain that decides the finish date; slack elsewhere.
- **Time-box and cut rules.**
- **Cost estimate before launch;** caching, routing and limits as levers.
- **Compare estimate with actual.**

<!-- flow: List tasks and dependencies:doc|Find the critical path:chart|Estimate monthly cost:server|Set milestones and a budget:check -->
<!-- say: List tasks with durations and dependencies. | Find the critical path and the slack. | Estimate monthly cost and set a budget before launch. -->
<!-- ex: 3 -->
<!-- q: Which tasks decide the project's finish date? | focus_on(the ___ path) | critical | Tasks with no slack. -->

<!-- simple: Turn the spec into milestones and watch the critical path. -->
<!-- deep: Plan, cost and risk. -->

### Evaluation, demos and peer review
A project is **credible** when someone else can verify it. Keep the **golden set** in the repository (without private data), a script that produces a **results table** (metric, baseline, current, date, version) and a short **failure analysis** with real examples of wrong answers and what you tried. For a demo, prepare **a fixed script** of five scenarios: a success, an edge case, a refusal, a failure you openly show and a security case (an injection attempt that is blocked). Record a two to three minute video or host a demo behind a simple login with limits, and never expose a service with a live key and no budget cap.

Invite a **peer review** using a rubric: *Problem* (clear user and need), *Correctness* (metric, baseline, reproducibility), *Engineering* (structure, tests, CI, run from clean clone), *Security and privacy* (threat model, secrets, data handling), *Operations* (monitoring, cost, rollback) and *Communication* (README, honest limits). Score each from 0 to 3 with a one-line reason. The review is more valuable than the score: write down the top three fixes and do them. If you can, get **one real user** to try it and record what they did and where they got stuck.

- **Golden set, results table, failure analysis in the repo.**
- **Demo script:** success, edge case, refusal, honest failure, security case.
- **Never expose an uncapped live key.**
- **Peer review rubric:** problem, correctness, engineering, security, operations, communication.
- **One real user is worth more than ten opinions.**

<!-- flow: Run the eval script:gear|Write failure analysis:bug|Peer review with rubric:users|Fix the top three:check -->
<!-- say: Run the evaluation script and record the table. | Analyse real failures. | Review against a rubric and fix the top three issues. -->
<!-- ex: 2 -->
<!-- q: What file in your repo lets anyone reproduce your reported scores? | python evals/run.py --dataset evals/___.jsonl | golden | The golden set. -->

<!-- simple: A project is credible when someone else can verify it. -->
<!-- deep: Evaluation results, demos and peer review. -->

### The case study and portfolio: showing your work honestly
A strong write-up is short, specific and honest. Use this structure: **the problem and user** (two sentences); **what I built** (an architecture diagram and the stack); **how I measured it** (golden set, metric, baseline, results table); **what went wrong and what I changed** (two or three real stories, such as a retrieval failure fixed with hybrid search, a prompt change that regressed an edge case, or a cost surprise); **security and privacy decisions**; **cost and performance numbers**; **limits and what I would do next**; and **links** (repository, demo, video). Put numbers and decisions on the page and keep adjectives off it.

Match the posting rules you already use: write about **problems and how they were solved**, avoid hype and empty filler words, never publish secrets, private data or screenshots that reveal them, and say plainly when something is a prototype. On a CV list each project in one line with the outcome and a number ("answers handbook questions with 87 percent correct on a 60-question test set; cost about 3 dollars a month"). Pin three to six repositories in your profile, make sure each runs from a clean clone, keep dependencies updated and respond to issues. Quality and clarity beat quantity.

- **Structure:** problem, build, measurement, failures and fixes, security, cost, limits, links.
- **Numbers and decisions, not adjectives.**
- **Never publish secrets or private data.**
- **One-line CV entries with an outcome and a number.**
- **Pin a few projects that run from a clean clone.**

<!-- flow: State the problem:doc|Show the numbers:chart|Tell the failures and fixes:bug|Link repo and demo:check -->
<!-- say: State the problem and who it is for. | Show the measurements. | Describe what failed, what you changed and what the limits are. -->
<!-- ex: 1 -->
<!-- q: In a case study, what replaces adjectives? | include(metrics, decisions, ___) | numbers | Evidence over hype. -->

<!-- simple: A strong write-up is short and honest. -->
<!-- deep: Case study with problem, approach, results and limits. -->

## Commands and examples
### Score project ideas before you start
```python
WEIGHTS = {"user_value": 3, "data_available": 3, "feasibility": 2, "learning_value": 2, "speed_to_slice": 2, "risk_if_wrong": -3}   # risk subtracts

IDEAS = {
    "Campus handbook assistant":        {"user_value": 4, "data_available": 5, "feasibility": 4, "learning_value": 5, "speed_to_slice": 4, "risk_if_wrong": 1},
    "Loan approval predictor":          {"user_value": 4, "data_available": 2, "feasibility": 3, "learning_value": 4, "speed_to_slice": 2, "risk_if_wrong": 5},
    "Support ticket triage for a shop": {"user_value": 4, "data_available": 3, "feasibility": 5, "learning_value": 4, "speed_to_slice": 5, "risk_if_wrong": 2},
    "Maize price forecast service":     {"user_value": 3, "data_available": 3, "feasibility": 3, "learning_value": 5, "speed_to_slice": 3, "risk_if_wrong": 2},
    "General purpose personal AI":      {"user_value": 3, "data_available": 2, "feasibility": 1, "learning_value": 3, "speed_to_slice": 1, "risk_if_wrong": 3},
}

def score(r): return sum(WEIGHTS[k] * r[k] for k in WEIGHTS)

ranked = sorted(IDEAS.items(), key=lambda kv: -score(kv[1]))
best = max(score(r) for _, r in ranked)
print(f"{'idea':36s} {'score':>6s}  note")
for name, r in ranked:
    notes = []
    if r["risk_if_wrong"] >= 4: notes.append("high risk: needs strong evaluation and human review")
    if r["data_available"] <= 2: notes.append("data is the blocker")
    if r["feasibility"] <= 1: notes.append("too broad: narrow the scope")
    print(f"{name:36s} {score(r):6d}  {'; '.join(notes) or 'ok'}")
print(f"\nstart with: {ranked[0][0]} (score {best})")
print("the numbers are your own judgement, so write one line per score explaining it, and rescore after talking to a user")
```

**Predict first.** What is the goal of this example: Score project ideas before you start? <details><summary>Check your prediction</summary>Score project ideas before you start Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>WEIGHTS = {&quot;user_value&quot;: 3, &quot;data_available&quot;: 3, &quot;feasibility&quot;: 2, ...</code>
2. Read: <code>&quot;Campus handbook assistant&quot;:        {&quot;user_value&quot;: 4, &quot;data_availab...</code>
3. Read: <code>&quot;Loan approval predictor&quot;:          {&quot;user_value&quot;: 4, &quot;data_availab...</code>
4. Read: <code>&quot;Support ticket triage for a shop&quot;: {&quot;user_value&quot;: 4, &quot;data_availab...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
def score(r): ___ sum(WEIGHTS[k] * r[k] for k in WEIGHTS)
```
<details><summary>Check the blanks</summary><code>return</code></details>

### A repository linter: README sections, tests, evals, secrets and ignored files
```python
import os, re, tempfile

def make_repo(good):
    root = tempfile.mkdtemp()
    def put(path, text=""):
        full = os.path.join(root, path); os.makedirs(os.path.dirname(full), exist_ok=True); open(full, "w").write(text)
    sections = "## Problem\n## Architecture\n## How to run\n## Evaluation\n## Limitations\n" + ("## Security\n" if good else "")
    put("README.md", "# Handbook assistant\n" + sections)
    put("src/app.py", "import os\nKEY = os.environ.get('LLM_API_KEY')\n" if good else "API_KEY = 'sk_live_abcdef1234567890abcd'\n")
    put("tests/test_app.py", "def test_ok(): assert True\n")
    if good:
        put("evals/golden.jsonl", '{"q": "When is tuition due?", "a": "within 14 days"}\n'); put("LICENSE", "MIT"); put(".env.example", "LLM_API_KEY=\n")
        put(".gitignore", ".env\n__pycache__/\n"); put("Makefile", "test:\n\tpytest\n")
    return root

REQUIRED_SECTIONS = ["Problem", "Architecture", "How to run", "Evaluation", "Limitations", "Security"]
SECRET = re.compile(r"(api[_-]?key|secret|token)\s*=\s*['\"][A-Za-z0-9_\-]{16,}['\"]", re.I)

def lint(root):
    issues = []
    exists = lambda p: os.path.exists(os.path.join(root, p))
    readme = open(os.path.join(root, "README.md")).read() if exists("README.md") else ""
    for s in REQUIRED_SECTIONS:
        if f"## {s}" not in readme: issues.append(f"README is missing a '{s}' section")
    for p, why in (("tests", "no tests folder"), ("evals", "no evaluation folder or golden set"), ("LICENSE", "no licence"), (".env.example", "no .env.example"), ("Makefile", "no make targets")):
        if not exists(p): issues.append(why)
    if not (exists(".gitignore") and ".env" in open(os.path.join(root, ".gitignore")).read()): issues.append(".env is not git-ignored")
    for dirpath, _, names in os.walk(root):
        for n in names:
            if n.endswith((".py", ".md", ".txt", ".yml", ".json")) and SECRET.search(open(os.path.join(dirpath, n), errors="ignore").read()):
                issues.append(f"possible hard-coded secret in {os.path.relpath(os.path.join(dirpath, n), root)}")
    return issues

for label, good in (("rushed repo", False), ("tidy repo", True)):
    issues = lint(make_repo(good))
    print(f"{label}: {len(issues)} issue(s)")
    for i in issues: print("   -", i)
```

**Predict first.** What is the goal of this example: A repository linter: README sections, tests, evals, secrets and ignored files? <details><summary>Check your prediction</summary>A repository linter: README sections, tests, evals, secrets and ignored files Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import os, re, tempfile</code>
2. Read: <code>root = tempfile.mkdtemp()</code>
3. Read: <code>full = os.path.join(root, path); os.makedirs(os.path.dirname(full),...</code>
4. Read: <code>sections = &quot;## Problem\n## Architecture\n## How to run\n## Evaluati...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import os, re, ___
```
<details><summary>Check the blanks</summary><code>tempfile</code></details>

### An evaluation harness for a document Q&A assistant, with refusal
```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

DOCS = {
    "fees-1": "Tuition fees are due within 14 days of the start of term. Late payment attracts a fee of 5 percent.",
    "fees-2": "Refunds of tuition are available within 21 days of registration, minus an administrative charge.",
    "hostel-1": "Hostel allocation is done by lottery in the second week of term. Students apply through the portal.",
    "exam-1": "Examination timetables are published three weeks before exams. Students must carry their ID cards.",
    "attend-1": "Students must attend at least 75 percent of lectures to be eligible to sit the examination.",
    "lib-1": "The library is open from 8am to 10pm on weekdays and from 10am to 4pm on Saturdays.",
}
GOLDEN = [  # (question, expected document id or None when the handbook is silent)
    ("when is tuition due", "fees-1"), ("what is the penalty for paying late", "fees-1"), ("can I get a refund of my tuition", "fees-2"),
    ("how is hostel space allocated", "hostel-1"), ("when are exam timetables published", "exam-1"), ("how many lectures must I attend", "attend-1"),
    ("what time does the library close on weekdays", "lib-1"), ("is the library open on saturday", "lib-1"),
    ("who is the vice chancellor", None), ("what is the bus schedule to the airport", None), ("does the school offer a scholarship for chess", None),
]
ids = list(DOCS)
vec = TfidfVectorizer(stop_words="english").fit(list(DOCS.values()))
M = vec.transform(DOCS.values())

def answer(question, threshold):
    sims = cosine_similarity(vec.transform([question]), M)[0]
    i = int(sims.argmax())
    return (ids[i], float(sims[i])) if sims[i] >= threshold else (None, float(sims[i]))

print(f"{'threshold':>9s} {'hit rate (answerable)':>22s} {'refusal rate (silent)':>22s} {'false refusals':>15s}")
for th in (0.0, 0.1, 0.2, 0.3, 0.4):
    answerable = [(q, d) for q, d in GOLDEN if d]; silent = [(q, d) for q, d in GOLDEN if not d]
    hit = sum(answer(q, th)[0] == d for q, d in answerable) / len(answerable)
    refuse = sum(answer(q, th)[0] is None for q, _ in silent) / len(silent)
    false_ref = sum(answer(q, th)[0] is None for q, _ in answerable) / len(answerable)
    print(f"{th:9.1f} {hit:22.2f} {refuse:22.2f} {false_ref:15.2f}")
print("\nfailures at threshold 0.2:")
for q, d in GOLDEN:
    got, s = answer(q, 0.2)
    if got != d: print(f"  {q!r}: expected {d}, got {got} (score {s:.2f})")
print("report hit rate and refusal rate together: raising the threshold trades answers for safety, so choose it from the table, not by feel")
```

**Predict first.** What is the goal of this example: An evaluation harness for a document Q&A assistant, with refusal? <details><summary>Check your prediction</summary>An evaluation harness for a document Q&amp;A assistant, with refusal Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>from sklearn.feature_extraction.text import TfidfVectorizer</code>
2. Read: <code>from sklearn.metrics.pairwise import cosine_similarity</code>
3. Read: <code>&quot;fees-1&quot;: &quot;Tuition fees are due within 14 days of the start of term...</code>
4. Read: <code>&quot;fees-2&quot;: &quot;Refunds of tuition are available within 21 days of regis...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from sklearn.feature_extraction.text ___ TfidfVectorizer
```
<details><summary>Check the blanks</summary><code>import</code></details>

### Plan the critical path and find the slack
```python
TASKS = {  # name: (days, [dependencies])
    "spec": (1, []), "get data and consent": (4, ["spec"]), "skeleton with stubs": (2, ["spec"]), "golden set": (3, ["get data and consent"]),
    "ingestion": (3, ["get data and consent", "skeleton with stubs"]), "retrieval and rerank": (4, ["ingestion"]), "answering with citations": (3, ["retrieval and rerank"]),
    "evaluation script": (2, ["golden set", "skeleton with stubs"]), "tune against golden set": (4, ["answering with citations", "evaluation script"]),
    "API and limits": (3, ["skeleton with stubs"]), "security review": (2, ["API and limits", "tune against golden set"]),
    "deploy and monitor": (2, ["security review"]), "case study and demo": (3, ["tune against golden set"]),
}

earliest = {}
def finish(t):
    if t not in earliest:
        days, deps = TASKS[t]
        earliest[t] = max([finish(d) for d in deps], default=0) + days
    return earliest[t]

end = max(finish(t) for t in TASKS)
latest = {t: end for t in TASKS}
for t in sorted(TASKS, key=finish, reverse=True):                            # backward pass
    for d in TASKS[t][1]:
        latest[d] = min(latest[d], latest[t] - TASKS[t][0])
print(f"project length: {end} working days")
print(f"{'task':28s} {'days':>4s} {'earliest finish':>16s} {'slack':>6s}")
for t in sorted(TASKS, key=finish):
    slack = latest[t] - earliest[t]
    print(f"{t:28s} {TASKS[t][0]:4d} {earliest[t]:16d} {slack:6d} {'  <- critical' if slack == 0 else ''}")
print("critical tasks cannot slip without moving the finish date; slack tasks (docs, API work) can run in parallel or wait")
```

**Predict first.** What is the goal of this example: Plan the critical path and find the slack? <details><summary>Check your prediction</summary>Plan the critical path and find the slack Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>TASKS = {  # name: (days, &#91;dependencies&#93;)</code>
2. Read: <code>&quot;spec&quot;: (1, &#91;&#93;), &quot;get data and consent&quot;: (4, &#91;&quot;spec&quot;&#93;), &quot;skeleton w...</code>
3. Read: <code>&quot;ingestion&quot;: (3, &#91;&quot;get data and consent&quot;, &quot;skeleton with stubs&quot;&#93;), ...</code>
4. Read: <code>&quot;evaluation script&quot;: (2, &#91;&quot;golden set&quot;, &quot;skeleton with stubs&quot;&#93;), &quot;t...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
days, ___ = TASKS[t]
```
<details><summary>Check the blanks</summary><code>deps</code></details>

### Estimate monthly running cost, with caching and routing
Prices are placeholders; read your provider's price page and use measured token counts.
```python
def monthly_cost(requests, in_tok, out_tok, in_price, out_price, cache_hit=0.0, cheap_share=0.0, cheap_factor=0.1, fixed=0.0, embed_docs=0):
    effective = requests * (1 - cache_hit)                                     # cached answers cost nothing at the model
    full = effective * (1 - cheap_share) * (in_tok * in_price + out_tok * out_price) / 1e6
    cheap = effective * cheap_share * cheap_factor * (in_tok * in_price + out_tok * out_price) / 1e6
    embed = embed_docs * 500 * 0.02 / 1e6                                      # 500 tokens per chunk at a placeholder embedding price
    return full + cheap + embed + fixed

BASE = dict(requests=30_000, in_tok=1800, out_tok=250, in_price=0.50, out_price=1.50, fixed=12.0, embed_docs=4000)   # fixed: small VM and storage
print(f"{'scenario':42s} {'monthly cost':>13s}")
for name, kw in (("baseline: every request to the main model", {}), ("exact cache hits 25 percent", {"cache_hit": 0.25}),
                 ("route 60 percent of easy requests to a cheap model", {"cheap_share": 0.6}), ("cache and routing together", {"cache_hit": 0.25, "cheap_share": 0.6})):
    print(f"{name:42s} ${monthly_cost(**{**BASE, **kw}):12.2f}")
per_request = (monthly_cost(**BASE) - BASE["fixed"]) / BASE["requests"]
print(f"\nmodel cost per request about ${per_request:.5f}; a budget alert at 80 percent of your monthly cap catches a runaway script early")
print("write the estimate in the README, then compare it with the real bill after a month")
```

**Predict first.** What is the goal of this example: Estimate monthly running cost, with caching and routing? <details><summary>Check your prediction</summary>Prices are placeholders; read your provider&#x27;s price page and use measured token counts. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>effective = requests * (1 - cache_hit)                             ...</code>
2. Read: <code>full = effective * (1 - cheap_share) * (in_tok * in_price + out_tok...</code>
3. Read: <code>cheap = effective * cheap_share * cheap_factor * (in_tok * in_price...</code>
4. Read: <code>embed = embed_docs * 500 * 0.02 / 1e6                              ...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
effective = ___ * (1 - cache_hit)                                     # cached answers cost nothing at the model
```
<details><summary>Check the blanks</summary><code>requests</code></details>

### Triage with a cheap classifier and an LLM for low-confidence cases
The LLM is a stub: the experiment is the routing trade-off between coverage, accuracy and cost.
```python
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(0)
VOCAB = {"billing": ["charged", "refund", "invoice", "payment", "double"], "delivery": ["package", "late", "courier", "tracking", "address"],
         "technical": ["error", "crash", "login", "password", "app"], "complaint": ["angry", "terrible", "worst", "manager", "unacceptable"]}
COMMON = ["please", "help", "my", "order", "account", "today", "thanks", "again", "still", "not", "working", "need"]
labels = list(VOCAB)

def ticket(label):
    own = list(rng.choice(VOCAB[label], size=int(rng.integers(1, 3))))
    other = list(rng.choice(VOCAB[str(rng.choice([l for l in labels if l != label]))], size=int(rng.integers(0, 3))))   # confusing words from another category
    words = own + other + list(rng.choice(COMMON, size=int(rng.integers(3, 7))))
    rng.shuffle(words); return " ".join(words)

y = rng.choice(labels, size=3000); X = [ticket(l) for l in y]
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.4, random_state=0)
vec = TfidfVectorizer().fit(Xtr); clf = LogisticRegression(max_iter=1000).fit(vec.transform(Xtr), ytr)
proba = clf.predict_proba(vec.transform(Xte)); pred = clf.classes_[proba.argmax(1)]; conf = proba.max(1)
LLM_ACC, LLM_COST, CHEAP_COST = 0.93, 0.004, 0.00001                      # the stub LLM and placeholder per-ticket costs in dollars

print(f"baseline classifier accuracy on all tickets: {(pred == yte).mean():.3f}")
print(f"{'threshold':>9s} {'auto-handled':>13s} {'accuracy of auto':>17s} {'overall accuracy':>17s} {'cost per 1000':>14s}")
for th in (0.0, 0.5, 0.6, 0.7, 0.8):
    auto = conf >= th
    overall = (auto * (pred == yte) + (~auto) * LLM_ACC).mean()            # low-confidence tickets go to the stub LLM at its assumed accuracy
    cost = 1000 * (CHEAP_COST + (~auto).mean() * LLM_COST)
    acc_auto = (pred[auto] == yte[auto]).mean() if auto.any() else float("nan")
    print(f"{th:9.1f} {auto.mean():13.2f} {acc_auto:17.3f} {overall:17.3f} {cost:14.2f}")
print("choose the threshold from the table: more tickets to the LLM raises accuracy and cost; sensitive categories should always get human review")
```

**Predict first.** What is the goal of this example: Triage with a cheap classifier and an LLM for low-confidence cases? <details><summary>Check your prediction</summary>The LLM is a stub: the experiment is the routing trade-off between coverage, accuracy and cost. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from sklearn.feature_extraction.text import TfidfVectorizer</code>
3. Read: <code>from sklearn.linear_model import LogisticRegression</code>
4. Read: <code>from sklearn.model_selection import train_test_split</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Compose and Makefile for a RAG project, with CI hooks (not run here)
Written from the Docker Compose and GNU Make documentation; image names, ports and commands are placeholders.
```yaml
# docker-compose.yml : API, vector store and database on a private network
services:
  api:
    build: .
    env_file: .env                       # real values stay out of Git; .env.example lists the names
    ports: ["127.0.0.1:8000:8000"]
    depends_on: [vectordb]
    user: "10001:10001"
    read_only: true
  vectordb:
    image: qdrant/qdrant@sha256:<pinned-digest>
    volumes: [vectors:/qdrant/storage]
    expose: ["6333"]                     # reachable by the API only, not published to the host
volumes: { vectors: {} }
```
```make
# Makefile : the three commands every reviewer should be able to run
test:
	pytest -q
eval:
	python evals/run.py --dataset evals/golden.jsonl --out evals/report.json
run:
	docker compose up --build
```

**Predict first.** What is the goal of this example: Compose and Makefile for a RAG project, with CI hooks (not run here)? <details><summary>Check your prediction</summary>Written from the Docker Compose and GNU Make documentation; image names, ports and commands are placeholders. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>env_file: .env                       # real values stay out of Git;...</code>
2. Read: <code>ports: &#91;&quot;127.0.0.1:8000:8000&quot;&#93;</code>
3. Read: <code>depends_on: &#91;vectordb&#93;</code>
4. Read: <code>user: &quot;10001:10001&quot;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
env_file: .env                       # real ___ stay out of Git; .env.example lists the names
```
<details><summary>Check the blanks</summary><code>values</code></details>

## Try it
### Lab 1: Pick and spec
Goal: choose one project and define done.
1. Score at least five ideas with the rubric and talk to one possible user.
2. Write a one-page spec with a metric, a target and an out-of-scope list.

**Verify:** a stranger can read the spec and tell you what "finished" means.

### Lab 2: Thin slice in two days
Goal: get an end-to-end path early.
1. Build the skeleton with stubs for every component and a Makefile with test, eval and run.
2. Add a first golden set of ten cases.

**Verify:** `make test` and `make eval` work from a clean clone.

### Lab 3: Baseline and improve
Goal: make evidence-based progress.
1. Record a simple baseline score.
2. Try two improvements and record each result in a table.

**Verify:** your results table shows what helped, what did not and by how much.

### Lab 4: Harden
Goal: make it safe to share.
1. Run [AI Security](#ai-security) threat model and [AI Backend and APIs](#ai-backend-apis) limits checklist on your project.
2. Add a budget cap, redact logs and run a secret scan.

**Verify:** no secrets in history, an injection test passes and the daily spend is capped.

### Lab 5: Ship and watch
Goal: put it in front of a real user.
1. Deploy a demo with authentication and limits, and collect feedback for one week.
2. Add the failures to your golden set.

**Verify:** you have at least five real interactions and one change driven by them.

### Lab 6: Write the case study
Goal: tell the story honestly.
1. Write the case study using the structure above, with a results table, two failure stories and a limits section.
2. Ask a peer to review it with the rubric.

**Verify:** the review scores are recorded, the top three fixes are done and the repository runs from a clean clone.

## Common mistakes
- **Starting with the model** — projects need a user, a metric and data first → write the spec.
- **Building every component before the path works** — late integration surprises → thin vertical slice with stubs.
- **No baseline** — improvement cannot be shown → measure a simple baseline first.
- **Evaluating only on happy-path questions** — hidden failures → include unanswerable and adversarial cases.
- **Committing secrets or private data** — permanent leaks → ignore files, secret scans and synthetic data.
- **Skipping the cost estimate** — surprise bills → estimate, cap and alert.
- **A portfolio of unrunnable repositories** — nobody can verify → run from a clean clone before publishing.
- **Hype in the write-up** — readers distrust it → numbers, failures and limits.

## Security notes
- **Data you may not use** — check consent, licence and privacy law before using records, recordings or scraped content; use synthetic or anonymised data in public demos.
- **Public demos cost money and invite abuse** — require login, rate limit and set provider spend caps before sharing a link ([AI Backend and APIs](#ai-backend-apis)).
- **Secrets in history** — rotate any key that was ever committed, and add pre-commit and CI secret scanning ([LLM & AI Application Security](#llm-security)).
- **Prompt injection and tool safety** — keep the injection tests and approval gates from [LLM & AI Application Security](#llm-security) and [AI Agents](#ai-agents) in your regression suite.
- **Honest claims** — do not present a prototype as production-ready or a forecast as advice; state limits and uncertainty.
- **Responsible disclosure** — if you find a flaw in someone else's system while learning, report it privately and do not exploit it.

## Interview questions
**Q:** How do you choose which AI project to build?
**A:** I score ideas on user value, data availability, feasibility, learning value, time to a working slice and risk if wrong, talk to a real user, and pick something where errors are cheap and a thin slice can ship in days. I then write a one-page spec with a metric and an out-of-scope list.

**Q:** Walk me through a project you shipped.
**A:** I state the problem and user, show the architecture, then the golden set, baseline and results table, two failures and what I changed, the security and cost decisions, and the limits. I make sure the repository runs from a clean clone.

**Q:** How did you evaluate it?
**A:** A versioned golden set including unanswerable and adversarial cases, separate retrieval and answer metrics, a comparison of at least two designs, confidence intervals where the set is small and a failure analysis with real examples.

**Q:** How did you control cost?
**A:** I estimated monthly cost from measured token counts, added exact caching, routed easy requests to a cheaper model, capped output length, set a budget alert and compared the estimate with the real bill.

**Q:** What would you do with more time?
**A:** I name the highest-value next steps from the failure analysis: more data from real users, better handling of a known failure category, stronger access control and a monitoring dashboard, and I say what I deliberately left out.

**Q:** How did you handle security and privacy?
**A:** A short threat model, authentication and limits on the API, secrets in the environment with scanning in CI, redacted logs, synthetic data in the public demo, an injection regression test and an AI bill of materials for the artifacts.

**Q:** Why a cheap classifier before an LLM?
**A:** It handles the easy majority at almost no cost, and confidence-based routing sends only the uncertain cases to the LLM, so I can show the accuracy and cost trade-off with numbers.

**Q:** What makes a portfolio project credible?
**A:** It runs from a clean clone, it has a rerunnable evaluation with a baseline, it shows failures honestly, it has a real or realistic user and it states its limits.

**Q:** How do you scope a portfolio AI project?
**A:** One user, one clear problem, a measurable goal, a small end-to-end version first and a demo. I add scope only after the base works and is evaluated.

**Q:** What should the README of an AI project include?
**A:** The problem, data sources and licences, how to run it, the evaluation method and results against a baseline, known limits and risks, and cost notes.

**Q:** How do you show your project is trustworthy?
**A:** I show the evaluation set and results, failure cases, safeguards for privacy and abuse, and monitoring and rollback plans.

**Q:** How do you estimate the cost of an AI feature?
**A:** Cost per request times expected volume, including model tokens, retrieval, storage and infrastructure, then test caching and smaller models to see the saving.

## Quiz
### What should come before writing code for a project?
- [ ] A logo
- [x] A one-page spec with the user, metric and out-of-scope list
- [ ] A GPU purchase
- [ ] A domain name
> Scope and definition of done first.

### What is a thin vertical slice?
- [ ] A small model
- [x] A working end-to-end path, often with stubs, built first
- [ ] A mobile app only
- [ ] A smaller dataset
> Replace stubs one at a time while evaluation runs.

### Why include unanswerable questions in a golden set?
- [ ] To make the score look higher
- [x] To test that the assistant refuses instead of inventing answers
- [ ] To slow the tests
- [ ] They are required by Git
> Report hit rate and refusal rate together.

### Why start a triage project with a simple classifier?
- [ ] LLMs cannot classify
- [x] It sets a cheap baseline and lets you route only uncertain cases to the LLM
- [ ] It removes the need for evaluation
- [ ] It is always more accurate
> Confidence-based routing shows the cost and accuracy trade-off.

### How should a forecasting project split data?
- [ ] Randomly across all dates
- [x] By time, training on the past and testing on a later window
- [ ] By alphabetical order
- [ ] It does not need a split
> Shuffling leaks the future.

### What does the critical path show?
- [ ] The cheapest tasks
- [x] The chain of tasks that determines the finish date
- [ ] The tasks you like most
- [ ] The oldest tasks
> Tasks off the path have slack.

### Which belongs in a public repository?
- [ ] Real API keys
- [x] A .env.example listing variable names only
- [ ] Private customer records
- [ ] Personal passwords
> Real values stay in the environment.

### What makes a case study credible?
- [ ] Many adjectives
- [x] Numbers, failures and fixes, decisions and honest limits
- [ ] A long list of tools
- [ ] No mention of problems
> Evidence over hype.

### Before sharing a public demo link, what should you set up?
- [ ] Nothing
- [x] Authentication, rate limits and a provider spend cap
- [ ] A bigger model
- [ ] More documents
> Public demos invite abuse and cost money.

### Why use a peer-review rubric?
- [ ] To collect scores for their own sake
- [x] To find the top fixes across problem, correctness, engineering, security, operations and communication
- [ ] To replace testing
- [ ] To avoid feedback
> Do the top three fixes.

### Recall (RAG Systems): what should you evaluate first?
- [ ] Colours
- [ ] Logos
- [ ] Fonts
- [x] Retrieval
> Evaluate retrieval before answers.

### Recall (AI Backend and APIs): why use an idempotency key?
- [ ] Faster CPU
- [ ] Prettier logs
- [ ] Smaller files
- [x] Safe retries
> Retries do not duplicate work.

### Recall (CI/CD): why run tests in CI?
- [ ] Slow merges
- [ ] Hide bugs
- [ ] Save paper
- [x] Catch problems on every change
> CI tests every change.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Choosing | Named user, frequent pain, usable data, measurable goal, finishable scope |
| Spec | Problem, user, inputs and outputs, metric and target, out of scope, risks |
| Repo | README, docs, src, evals, tests, Makefile, lock file, `.env.example`, LICENSE, CI |
| Build order | Thin slice with stubs, then replace each stub, evaluation always running |
| Evaluation | Golden set with unanswerable and adversarial cases, baseline, results table, failure analysis |
| Planning | Weekly milestones, critical path, time-boxes, cost estimate and budget |
| Blueprints | A: Q&A and notes; B: triage and tool agents; C: forecasting and private assistant |
| Security | Threat model, secrets out of Git, limits, redacted logs, injection tests |
| Demo | Success, edge case, refusal, honest failure, security case |
| Case study | Problem, build, measurement, failures and fixes, security, cost, limits, links |

## Go deeper
- Every earlier AI Engineering module, from [Math Foundations for AI](#ai-math) to [AI Security](#ai-security); the [AI Engineering Roadmap](#ai-engineering-path) lists them in order.
- [Ten Pet Projects](#pet-projects) for infrastructure-flavoured builds, and [AI Engineering Roadmap](#ai-engineering-path) for the stage map.
- Model Cards for Model Reporting (Mitchell et al., 2019) and Datasheets for Datasets (Gebru et al.) for documentation structure.
- NIST AI Risk Management Framework for mapping and measuring project risk: https://www.nist.gov/itl/ai-risk-management-framework
- Standard project-planning references on critical path and milestone planning.
- Nigeria Data Protection Act 2023 for any project that handles personal data.
