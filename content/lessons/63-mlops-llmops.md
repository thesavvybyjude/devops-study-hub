---
id: mlops-llmops
title: "MLOps and LLMOps: Reproducibility, Registries, Drift, Evaluation and Observability"
group: AI Engineering
order: 63
level: advanced
time: 24h
summary: Run machine-learning and LLM systems like production software. Maturity levels, reproducibility and experiment tracking, pipelines and feature stores, model registries and promotion gates, shadow, canary and A/B releases, drift and performance monitoring, prompt versioning, evaluation pipelines with golden sets and LLM judges, tracing, guardrails and governance.
clear: true
---
## Overview
**MLOps** applies DevOps ideas to systems whose behaviour comes from **data and models**, not only code. A normal service changes when someone changes code; an ML service also changes when the **data**, the **training run**, the **feature definitions** or the **world** change, often silently. **LLMOps** is the same discipline for applications built on large language models, where the "model" is a combination of a provider's model, your **prompts**, your **retrieval** and your **tools**, and where outputs are open-ended text that cannot be checked with a single assertion.

This module assumes the DevOps foundations from Linux to Git & GitHub, Docker & Compose, Container Security and CI/CD & GitHub Actions (Git, CI/CD, containers, infrastructure as code) and adds what is specific to AI. Google's MLOps guidance frames the work as **continuous integration (CI)** of code and data, **continuous delivery (CD)** of a model-serving system, and **continuous training (CT)** that retrains models automatically, and describes maturity from **level 0** (manual, notebook-driven, no monitoring) through **level 1** (automated training pipeline) to **level 2** (automated CI/CD of the pipelines themselves). Cloud maturity models make the same point in five steps. The practical content is the same everywhere: **make runs reproducible, gate what reaches production, watch what happens afterwards and close the loop**.

Sources behind this module: Google Cloud's MLOps continuous delivery and automation pipelines guidance, the MLOps maturity model from Microsoft's architecture centre, Google's Rules of Machine Learning (training-serving skew), practitioner guides to drift detection (population stability index and the Kolmogorov-Smirnov test), and published work on continuous LLM evaluation, golden datasets and LLM-as-judge biases (position, verbosity, self-preference). Text, code and exercises are written for this course. The runnable examples use NumPy, scikit-learn, SciPy and the standard library, with stub models standing in for LLM calls; the MLflow, DVC and CI workflow snippets were written from documentation and were not run here.

**You will be able to:**
- Move from DevOps to MLOps and describe the maturity levels.
- Version data, code and models, and track runs.
- Release safely, monitor drift and run the retraining loop.
- Run LLMOps: eval pipelines, judges, observability and error analysis.

**Before you start:** You know CI/CD ([CI/CD](#cicd)), machine learning ([Machine Learning](#machine-learning)) and monitoring ([Observability](#observability)).

## Why it matters
**Before:** a fraud model is retrained from a notebook on someone's laptop. Nobody knows which data or code produced the model in production. Six months later accuracy has quietly dropped because customers changed how they pay, and an LLM prompt was edited in a dashboard with no record of the change.

**After:** every model has a run record linking code, data hash, parameters and metrics; promotion to production requires passing gates; the live model emits drift and performance metrics; a new prompt version runs the evaluation suite in CI and rolls out to 5 percent of users first; rollback is one command.

**Real-world example:** a mobile-lending startup in Lagos scores loan applications. Phone-usage patterns shift after a network price change; the monitoring job flags a population stability index above 0.25 on two features, the team confirms a real shift (not a pipeline bug), retrains on recent data, passes the gate, runs the new model in shadow for a week, then promotes it through a canary and keeps the old version one click away.

## Diagram
```mermaid
flowchart LR
    D[Data + features<br/>versioned] --> T[Train + evaluate<br/>tracked run]
    T --> R[(Model registry<br/>versions, cards)]
    R --> G{Promotion gate<br/>metrics, fairness,<br/>latency, tests}
    G -->|pass| S[Shadow, canary,<br/>A/B release]
    S --> P[Production<br/>serving]
    P --> M[Monitoring<br/>drift, quality, cost]
    M -->|trigger| D
    M -->|incident| RB[Rollback]
    RB --> R
```
The loop is the point: production behaviour flows back into data, evaluation and the next release decision.

## Core concepts
### From DevOps to MLOps, and the maturity levels
Software teams ship code; ML teams ship **a pipeline that produces a model that serves predictions**. Three things make ML different. **Data is a dependency**: the same code with new data is a new system. **Quality is statistical**: a model is "good" on a metric over a dataset, not simply "passing tests". **Decay is silent**: the world moves and the model gets worse without throwing an error. Machine learning systems also carry hidden technical debt: the model code is a small part of a larger system of data collection, feature extraction, configuration, serving infrastructure and monitoring.

Maturity is the degree of **automation and control**. **Level 0 (manual)**: notebooks, hand-run scripts, a model file handed to engineers for deployment, rare releases, no monitoring. **Level 1 (pipeline automation)**: training is an automated, versioned pipeline that can run on a schedule or trigger; data and model validation are automatic; models are tracked in a registry; production feeds continuous training. **Level 2 (CI/CD pipeline automation)**: changes to the pipeline code itself are built, tested and deployed automatically, so teams can experiment and release quickly and reliably. Be honest about where you are: write down which of these you have (versioned data, tracked runs, automated tests, registry, gated release, monitoring, retraining trigger) and automate the next missing one rather than buying a platform.

- **ML-specific change:** data, features, models and the world all change behaviour.
- **Level 0, 1, 2:** manual, automated pipeline, automated CI/CD of pipelines.
- **CI, CD, CT:** test and build, deliver the serving system, retrain automatically.
- **Hidden technical debt:** the model is a small part of the system.
- **Next-step automation:** improve the weakest link, not everything at once.

<!-- flow: Manual notebooks:doc|Automated pipeline:gear|CI/CD of pipelines:branch|Monitored and retrained:eye -->
<!-- say: Level 0 is notebooks and manual hand-offs. | Level 1 automates the training pipeline. | Level 2 also tests and deploys the pipelines themselves, with monitoring. -->
<!-- ex: 7 -->
<!-- q: What does CT stand for in MLOps pipelines? | pipeline.run(trigger='drift')  # continuous ___ | training | CI, CD and CT. -->

<!-- simple: Software teams ship code. ML teams ship code, data and models. -->
<!-- deep: Maturity from manual notebooks to automated pipelines. -->

### Reproducibility: version everything and track every run
A result you cannot reproduce is an anecdote. Version four things together: **code** (Git commit), **data** (a dataset version or content hash, with a snapshot or a tool such as DVC, lakeFS or table time travel), **configuration** (hyperparameters, feature list, random seeds) and **environment** (lock file, container image digest, hardware or library versions that affect numerics). Set seeds, but know that GPU kernels and parallel reductions can still introduce small nondeterminism, so record tolerances rather than promising bit-identical results.

An **experiment tracker** (MLflow, Weights and Biases, Neptune, or a simple database) records for every training run the parameters, metrics, code version, data version, environment, artefacts (model file, plots) and who ran it. This lets you compare runs, find which run produced the production model and rerun it. Log **evaluation on fixed, versioned test sets** and on **slices** (by region, device, language, customer segment), because an average can hide a group the model fails. Keep **lineage**: from a production prediction back to the model version, the run, the dataset and the code. Store large artefacts in object storage by hash rather than in Git, and make runs **idempotent and re-runnable from the pipeline**, not by hand.

- **Four versions:** code, data, configuration, environment.
- **Experiment tracking:** parameters, metrics, artefacts and lineage per run.
- **Fixed test sets and slices:** compare fairly and find weak groups.
- **Seeds and tolerances:** reduce, and admit, nondeterminism.
- **Pipeline-run, not hand-run:** repeatable by anyone.

<!-- flow: Code commit:code|Data version:disk|Config and seed:gear|Tracked run:check -->
<!-- say: Record the code commit. | Record the data version and the configuration. | Store everything with the run so it can be reproduced. -->
<!-- ex: 0 -->
<!-- q: Which hash identifies exactly which dataset a run used? | run['___'] = sha256(dataset_bytes) | data_hash | It ties results to the data version. -->

<!-- simple: A result you cannot reproduce is a rumour. -->
<!-- deep: Version data, code, config and environment; track experiments. -->

### Pipelines, feature stores and training-serving skew
An **ML pipeline** is a graph of steps (extract, validate, transform, split, train, evaluate, register) that runs the same way every time and is orchestrated by a workflow engine (Airflow, Kubeflow Pipelines, Prefect, Dagster, a managed service, or plain CI jobs for small teams). Put **validation** between steps: data schema and range checks before training ([Data Engineering for AI](#ai-data-engineering)), model checks after (metrics above a floor, no slice collapse, calibrated scores, size and latency within limits). Fail early and loudly, and make each step's inputs and outputs versioned artefacts.

**Training-serving skew** is the classic failure: features computed one way in training (a batch job in SQL or pandas) and another way in the live service (a different language, a different missing-value rule, a different rounding or time window). The model silently receives inputs it never trained on. Google's Rules of Machine Learning describes a single feature fix producing a measurable gain at scale. Defences: **share the feature code** between training and serving, or use a **feature store** that serves the same definitions offline (for training, with point-in-time correctness to avoid leakage) and online (low-latency lookups); **log the features at serving time** and train on the logged values; and **test for skew** by comparing training-time and serving-time feature values for the same entities. Add **freshness** checks to features that depend on streaming data.

- **Orchestrated pipeline with validation gates:** data checks before, model checks after.
- **Training-serving skew:** the same feature computed two different ways.
- **Shared code or a feature store:** one definition, offline and online.
- **Point-in-time correctness:** no leakage of the future.
- **Log serving features:** the ground truth of what the model saw.

<!-- flow: Raw data:disk|Validate:shield|One feature definition:gear|Train and serve consistently:check -->
<!-- say: Validate the data before training. | Use one feature definition for training and serving. | Compare logged serving features with training features to catch skew. -->
<!-- ex: 3 -->
<!-- q: What do we call a mismatch between how features are computed in training and in serving? | check_training_serving____() | skew | It silently degrades predictions. -->

<!-- simple: A pipeline is a graph of steps, and features must match at training and serving. -->
<!-- deep: Pipelines, feature stores and training-serving skew. -->

### The model registry, promotion gates and governance
A **model registry** is the system of record for models: each **version** has its artefact, the run that produced it, metrics, the data and code versions, a **model card**, an owner and a **stage or alias** (`candidate`, `staging`, `production`, `archived`). Serving systems load the model by alias, so promotion and rollback are metadata changes, not file copies. Make the registry the only path to production.

**Promotion gates** turn "looks good" into rules that run automatically: the candidate must beat or match the production model on the primary metric within a stated tolerance; not regress on **important slices**; meet **fairness** thresholds you have defined with stakeholders; meet **latency and memory** budgets on the target hardware; pass **robustness and behaviour tests** (invariance and directional tests, sanity checks on edge cases); have a complete **model card** (intended use, training data, metrics by slice, limits, owner); and pass security checks on the artefact (scanned, signed, loaded safely, with no unsafe deserialisation). Record who approved, when and on what evidence, which gives you the **audit trail** that regulators, banks and customers increasingly expect. Keep a **rollback** target: the previous production version stays deployable.

- **Registry with versions and aliases:** one source of truth.
- **Gates as code:** metrics, slices, fairness, latency, tests, card, security.
- **Model card:** purpose, data, metrics, limits, owner.
- **Audit trail:** approver, time, evidence.
- **Rollback by alias:** the previous version is ready.

<!-- flow: Register candidate:box|Run gates:shield|Approve and tag production:check|Keep rollback ready:branch -->
<!-- say: A trained model is registered as a candidate. | Automated gates check metrics, slices, latency and documentation. | If it passes, tag it production and keep the old version for rollback. -->
<!-- ex: 1 -->
<!-- q: Serving systems usually load a model by which registry label? | model = registry.load('fraud', alias='___') | production | Promotion changes the alias. -->

<!-- simple: A registry stores approved models with their history. -->
<!-- deep: Stages, promotion gates and governance. -->

### Releasing models safely: shadow, canary, A/B and rollback
Offline metrics do not guarantee online behaviour, because live data, latency and user reactions differ. Release in steps. **Shadow deployment**: the new model receives live traffic and its predictions are logged and compared with the production model but **not shown** to users; this reveals crashes, latency and disagreement at no user risk. **Canary release**: send a small share (1 to 5 percent) of traffic to the new model, watch guardrail metrics (errors, latency, key business metrics), and ramp up in stages if healthy. **A/B test**: randomly assign users to model A or B and compare a business metric with a **statistical test and a pre-agreed sample size**, avoiding the temptation to stop when the numbers first look good. **Blue-green** keeps two full environments and switches traffic. **Interleaving** and **multi-armed bandits** suit ranking and recommendation.

Decide the success criteria **before** the test: the primary metric, the minimum effect worth shipping, the guardrail metrics that must not worsen and the maximum duration. Estimate the **sample size** needed (it grows quickly when the effect is small), beware of **delayed labels** (fraud and credit outcomes arrive weeks later, so you may need proxy metrics first), make assignment **sticky** per user so people do not flip between models, and automate **rollback** triggers. After a release, keep the old model warm for a period and record the decision.

- **Shadow:** compare silently on live traffic.
- **Canary:** small slice, ramp up with guardrails.
- **A/B test:** randomised, pre-registered metric and sample size.
- **Sticky assignment and delayed labels:** consistent users, patient analysis.
- **Automated rollback:** pre-agreed triggers.

<!-- flow: Shadow compare:eye|Canary 5 percent:gear|Ramp up:chart|Full release or rollback:check -->
<!-- say: Shadow mode compares without affecting users. | A small canary tests real impact. | Ramp up if guardrails hold, or roll back. -->
<!-- ex: 4 -->
<!-- q: Which rollout sends a small share of traffic to the new model first? | strategy = '___ release at 5%' | canary | Ramp up if guardrails hold. -->

<!-- simple: Offline scores do not guarantee live results. -->
<!-- deep: Shadow, canary, A/B and rollback. -->

### Monitoring: drift, performance and the retraining loop
Monitor **the system**, **the data** and **the model**. System: latency, errors, throughput, resource use, cost. Data: **schema and quality** (missing values, ranges, new categories, units), and **data drift** (the input distribution changes, also called covariate shift). Model: the **prediction distribution** (score drift is a useful proxy), and **performance** against true labels when they arrive. **Concept drift** is a change in the relationship between inputs and labels (customers behave differently for the same features); it requires fresh labels to confirm. Many apparent drifts are **pipeline bugs** (a renamed column, a unit change such as naira to kobo, a new null pattern), so check upstream first.

Practical measures: the **population stability index (PSI)** compares binned distributions between a reference (training or a stable period) and a current window; the common rule of thumb is below 0.1 stable, 0.1 to 0.25 moderate and worth investigating, above 0.25 significant. The **Kolmogorov-Smirnov (KS) test** measures the largest gap between two cumulative distributions for continuous features and is sensitive to tail changes. For categorical features compare category frequencies with PSI or a chi-square test. With large samples almost any difference is "statistically significant", so combine **effect size** with thresholds and persistence over several windows to avoid alert fatigue. When labels arrive late, track **proxy metrics** and sample for **human labelling** to measure real accuracy.

**Retraining triggers**: a schedule (monthly), a drift or performance threshold, enough new labelled data, or an upstream change. Add a **cooldown** so alerts do not cause constant retraining, and send every retrained model through the same gates; automatic retraining without automatic validation is automatic risk.

- **Monitor system, data and model.**
- **Data, prediction and concept drift:** inputs, scores, relationships.
- **PSI and KS:** practical drift statistics with thresholds.
- **Check pipelines first:** many drifts are bugs.
- **Triggers with cooldowns, then the same gates.**

<!-- flow: Live data:net|Compare with reference:chart|Drift alert:fire|Investigate and retrain:gear -->
<!-- say: Compare live data with a reference window. | Alert when drift persists above a threshold. | Check for pipeline bugs, then retrain through the gates. -->
<!-- ex: 2 -->
<!-- q: Which common index compares binned feature distributions between training and live data? | drift = ___(reference, current)  # PSI | psi | Above 0.25 is significant. -->

<!-- simple: Watch the system, the data and the model's behaviour. -->
<!-- deep: Drift, performance and the retraining loop. -->

### LLMOps: what changes when the model is a prompt, a provider and a retrieval stack
An LLM application is a **composition**: a provider model (which can change or be retired), a **system prompt and templates**, **retrieval** ([RAG Systems](#rag-systems)), **tools** ([AI Agents](#ai-agents)), **guardrails** and **post-processing**. Any of these can change behaviour. So LLMOps extends MLOps with: **prompt management** (prompts stored in version control or a registry, versioned, reviewed and deployed like code, with the exact version recorded on every request), **model pinning** (explicit model versions, with a plan for deprecations), **evaluation as the test suite** (outputs are non-deterministic and open-ended, so quality is measured on datasets), **tracing** of multi-step runs, **cost and latency budgets**, **guardrails** and a **feedback loop** from real use.

Treat a prompt change like a code change. It goes through a pull request, runs the **evaluation suite** in CI and ships by **gradual rollout** (a percentage of users by stable hash), with the ability to **roll back** instantly. Keep prompts, tool descriptions and retrieval settings together as one **release unit**; changing one in isolation can move the others' behaviour. Separate **configuration from code** so non-engineers can propose prompt edits through the same review path. Store prompt text with a content hash so a trace shows exactly which prompt produced an answer.

- **LLM app = model + prompt + retrieval + tools + guardrails.**
- **Prompt registry:** versioned, reviewed, hashed and rolled out gradually.
- **Model pinning and deprecation plans.**
- **Release unit:** prompts, tools and retrieval change together.
- **Rollback:** configuration switch, not a redeploy.

<!-- flow: Edit prompt in a branch:code|Run eval suite in CI:check|Roll out to a share of users:gear|Rollback if worse:fire -->
<!-- say: A prompt change is a pull request. | The evaluation suite runs automatically. | Roll out gradually and roll back instantly if quality drops. -->
<!-- ex: 6 -->
<!-- q: How should a user be assigned to a prompt version during a gradual rollout? | version = new if ___(user_id) % 100 < pct else old | hash | A stable hash keeps assignment consistent. -->

<!-- simple: With LLMs the model is a prompt, a provider and a retrieval stack. -->
<!-- deep: Version prompts and retrieval; control provider change. -->

### LLM evaluation pipelines: golden sets, graders, judges and CI gates
Build evaluation in three tiers. **Offline evaluation** on a **golden dataset** (a versioned set of real, representative cases with expected behaviour, growing from production failures; even 50 to 100 well-chosen cases catch many regressions). **CI regression gates** that run on every prompt, model or retrieval change and compare against a stored baseline. **Online evaluation** of live traffic by sampling traces and scoring them, plus user feedback.

Use graders in order of reliability. **Deterministic checks** first: exact or fuzzy match, regex, schema validity, required and forbidden strings ("must not include a discount code"), unit tests for generated code, tool-call correctness, citation validity, latency and token budgets. **LLM-as-judge** for the fuzzy parts (helpfulness, tone, faithfulness) with a **written rubric**, structured output and low temperature. Judges have known biases: **position bias** (favouring the first or second answer), **verbosity bias** (preferring longer answers), **self-preference** (favouring text from the same model family) and drift when the judge model changes. Mitigate: **randomise or swap the order** and count only verdicts that survive swapping, use a **different model family** as judge than the one being judged, pin the judge version, use **pairwise comparison** for subtle differences, and **calibrate against human labels** on a sample, reporting agreement. **Human review** remains the reference for high-stakes and ambiguous cases.

Report **statistics, not single numbers**: with a small test set, differences of a few points are noise, so use paired comparisons and **bootstrap confidence intervals**, report results by tag (FAQ, edge cases, adversarial), and gate on the **lower bound** of the difference (for example, "the new prompt must not be more than 2 points worse than baseline"). Evaluate retrieval and generation separately ([RAG Systems](#rag-systems)). Separate **capability tests** (what can it do) from **regression tests** (did we break anything). Include **adversarial and safety cases** (injection attempts, out-of-scope requests) in every run.

- **Three tiers:** offline golden set, CI gates, online sampling.
- **Deterministic graders first, judges for fuzzy qualities.**
- **Judge biases:** position, verbosity, self-preference.
- **Swap, pin, calibrate:** mitigations that make judges usable.
- **Confidence intervals and tag-level reports:** avoid noise-chasing.

<!-- flow: Golden dataset:doc|Run graders:gear|Compare with baseline:chart|Block or ship:check -->
<!-- say: Keep a versioned golden dataset. | Run deterministic graders and a calibrated judge. | Compare with the baseline and block releases that regress. -->
<!-- ex: 5 -->
<!-- q: Which judge bias favours whichever answer is shown first? | mitigate_____bias(order=swap) | position | Swap the order and keep consistent verdicts. -->

<!-- simple: Build evaluation like tests. -->
<!-- deep: Golden sets, graders, judges and CI gates. -->

### LLM observability, guardrails, feedback loops and governance
**Tracing** captures each request as a tree of spans: the retrieval call, each model call (prompt version, model, parameters, tokens, latency, cost), tool calls (arguments, result size, errors) and the final output. OpenTelemetry-based tracing makes these traces fit the observability tools you already run; specialised platforms add prompt management, evaluation and dataset building from traces. With traces you can **replay** a failing run, **build test cases** from real failures and **score live traffic**. Log with care: prompts and outputs often contain personal data, so redact, restrict access and set retention ([AI Backend and APIs](#ai-backend-apis)).

**Guardrails** run before and after the model: input checks (length, language, injection patterns, topic limits, personal-data detection), output checks (schema validity, citation validity, toxicity and policy classifiers, personal-data leakage, refusal consistency) and **action** checks for agents ([AI Agents](#ai-agents)). Measure their **false-positive and false-negative rates**; a guardrail that blocks good answers or misses bad ones needs its own evaluation set. Close the **feedback loop**: collect thumbs, edits and escalation outcomes; route low-confidence and flagged cases to human review; turn confirmed failures into golden-set cases. Track **cost per successful task**, **latency percentiles**, cache hit rates and the **model-upgrade process**: when a provider releases or retires a model, run the golden set against the new one, compare cost and quality, roll out gradually and keep the old pinned until the evidence is in.

**Governance** ties it together: model and prompt inventory, owners, risk classification, documented intended use, approvals for high-risk changes, data-protection impact assessments where personal data is involved (the Nigeria Data Protection Act, and rules such as the EU AI Act for systems serving those markets), incident response and retention policies. Keep the paperwork light but real: a model card, an evaluation report and an audit trail per release.

- **Tracing and replay:** see and reuse real failures.
- **Input, output and action guardrails** with their own error rates.
- **Feedback loop into the golden set.**
- **Model upgrade drill:** evaluate, compare cost, roll out gradually.
- **Governance:** inventory, owners, cards, approvals, audit trail.

<!-- flow: Trace each request:eye|Score and sample:chart|Review failures:users|Add to golden set:check -->
<!-- say: Trace every request with prompt version, tokens and cost. | Score a sample of live traffic. | Review failures and add them to the golden set. -->
<!-- ex: 8 -->
<!-- q: What do traces let you do with a failing production run? | trace_store.___(run_id)  # re-run it for debugging | replay | They make failures reproducible. -->

<!-- simple: LLM apps need tracing, guardrails and feedback loops. -->
<!-- deep: Traces, safety checks, user feedback and governance. -->

### Validating an LLM judge before you trust it
A judge is a model with a rubric, and like any measuring instrument it has to be calibrated against ground truth. Build the judge from five parts: the approach (one answer scored alone, or two answers compared), the **criteria** (accuracy, grounded only in the supplied context, required format, forbidden terms, answers every question), the **response format**, the judge model, and the checks around it. Prefer **discrete scales** such as pass or fail, or a short labelled scale, over a 1 to 10 score, which drifts; ask for a short reason and a machine-readable verdict together; split a complex rubric into separately scored components (clarity, accuracy, completeness) and combine them with weights; add a few labelled examples that span excellent, acceptable and poor.

Then validate it like a new hire. Gather a representative test set with trusted labels (objective facts where possible, human annotations for subjective qualities), run the judge, and measure. **Precision** is how often a "good" verdict is right; **recall** is how many truly good answers it finds; both depend on the threshold, and **AUROC** summarises the trade-off across thresholds. For agreement with human reviewers use **Cohen's kappa**, which subtracts the agreement you would get by chance: with 90 percent raw agreement but a 50 percent chance baseline, kappa is 0.8, while the same raw agreement on a lopsided set where "pass" is 90 percent of labels gives a much lower kappa. Then attack the known biases: **position** (shuffle or swap the order and run twice), **verbosity** (grade extracted claims, not length), **self-preference** or nepotism (use a judge from a different model family, or average several), and inconsistency (run several passes and aggregate). Re-validate whenever the judge model, the prompt or the traffic changes, keep a small human-labelled set as a standing check, and use cheap deterministic graders first so the judge sees only the fuzzy cases.

- **Discrete verdicts plus a reason:** easier to validate than a 1 to 10 score.
- **Precision, recall, AUROC:** accuracy of the judge against labels.
- **Cohen's kappa:** agreement with humans, corrected for chance.
- **Bias checks:** position, verbosity, self-preference, consistency.
- **Revalidate on change:** new model, prompt or data means new numbers.

<!-- flow: Write the rubric:doc|Label a test set:db|Measure precision and kappa:chart|Fix biases and revalidate:check -->
<!-- say: A judge is an instrument, so calibrate it against labels. | Kappa subtracts the agreement you would get by chance. | Swap answer order and compare to expose position bias. -->
<!-- ex: 9 -->
<!-- q: Agreement between a judge and humans that corrects for chance is called Cohen's ___ | k = (po - pe) / (1 - pe)  # Cohen's ___ | kappa | It is the standard agreement statistic. -->

<!-- simple: A judge is a model with a rubric. Check it before trusting it. -->
<!-- deep: Compare to human labels and measure agreement. -->

### Error analysis first: read traces, name the failures, then build checks
The most common mistake in LLM evaluation is to start with a metric. Practitioners who have built many evaluation setups, such as Hamel Husain and Shreya Shankar, describe the opposite order. Read real **traces** (the full record of an input, the steps taken and the output) before writing any check. Take notes on anything that looks wrong without a fixed list of categories; this is called **open coding**. Then group the notes into a small **failure taxonomy** with counts, which is **axial coding**. The counts tell you which failures to fix and which to turn into a test. Their guidance is to review on the order of a hundred diverse traces, annotate the first thirty or so yourself, and stop when new traces stop showing new kinds of failure, which is called **saturation**. Repeat after major changes, and in between look at a handful of traces each week.

From the taxonomy you build checks. If a rule can detect the failure, write a code check. If it needs judgment, write one **LLM judge per failure mode** that returns pass or fail, not a one-to-five score, because adjacent scale points are applied inconsistently and people drift to the middle. For gradual progress, use several small pass or fail checks. Label 100 to 200 examples per judge and split them so that most go to dev and test, with only a small pool used as examples inside the prompt. Then measure the judge with two rates: the **true positive rate** (it flags real failures) and the **true negative rate** (it passes good outputs). Accuracy alone hides a judge that is lazy about one side. If you must report a failure rate from a judge, correct the observed rate using those two rates before you trust it. Generic scores such as ROUGE or BERTScore are rarely informative about LLM output quality, though they can help you find traces worth reading.

- **Open coding then axial coding:** notes first, taxonomy second.
- **Saturation:** stop when new traces show no new failure types.
- **Binary checks, one per failure mode:** pass or fail beats a five-point scale.
- **TPR and TNR:** both must be measured before you trust a judge.

<!-- flow: Read real traces:eye|Take open notes:doc|Group into a taxonomy:chart|Build one check per failure:check -->
<!-- say: Start from traces, not from a metric. | Counts show which failures matter most. | A judge is only trusted after its TPR and TNR are measured. -->
<!-- ex: 10 -->
<!-- q: A judge that catches real failures has a high true ___ rate | tpr = caught / (caught + missed)  # the ___ positive rate | positive | It measures how many real failures the judge flags. -->

<!-- simple: Read real traces, name the failures, then build checks. -->
<!-- deep: Error analysis drives the eval set. -->

## Commands and examples
### Track runs: parameters, metrics, data hash and a reproducibility check
```python
import hashlib
from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.model_selection import train_test_split

RUNS = []

def data_hash(X, y):
    h = hashlib.sha256(); h.update(X.tobytes()); h.update(y.tobytes())
    return h.hexdigest()[:12]

def run(params, seed=0):
    X, y = make_classification(n_samples=1500, n_features=12, n_informative=5, weights=[0.8, 0.2], random_state=seed)
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, stratify=y, random_state=seed)
    model = LogisticRegression(C=params["C"], class_weight=params["class_weight"], max_iter=500).fit(Xtr, ytr)
    rec = {"id": len(RUNS) + 1, "params": params, "seed": seed, "data_hash": data_hash(X, y),
           "code_version": "git:<commit-sha>", "metrics": {"f1": round(f1_score(yte, model.predict(Xte)), 4)}}
    RUNS.append(rec)
    return rec

run({"C": 1.0, "class_weight": None})
run({"C": 1.0, "class_weight": "balanced"})
run({"C": 0.1, "class_weight": "balanced"})
again = run({"C": 1.0, "class_weight": "balanced"})                  # same params, same seed: must reproduce
other = run({"C": 1.0, "class_weight": "balanced"}, seed=1)          # a different dataset: a different hash
for r in sorted(RUNS, key=lambda r: -r["metrics"]["f1"]):
    print(r["id"], r["params"], r["metrics"], r["data_hash"])
print("reproduced:", again["metrics"] == RUNS[1]["metrics"] and again["data_hash"] == RUNS[1]["data_hash"])
print("different data hash with a different seed:", other["data_hash"] != RUNS[1]["data_hash"])
```

**Predict first.** What is the goal of this example: Track runs: parameters, metrics, data hash and a reproducibility check? <details><summary>Check your prediction</summary>Track runs: parameters, metrics, data hash and a reproducibility check Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import hashlib</code>
2. Read: <code>from sklearn.datasets import make_classification</code>
3. Read: <code>from sklearn.linear_model import LogisticRegression</code>
4. Read: <code>from sklearn.metrics import f1_score</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>hashlib</code></details>

### A model registry with promotion gates and rollback
```python
class Registry:
    def __init__(self): self.versions, self.alias = {}, {}
    def register(self, name, metrics, card):
        v = len(self.versions.setdefault(name, {})) + 1
        self.versions[name][v] = {"metrics": metrics, "card": card, "stage": "candidate"}
        return v
    def gate(self, name, v):
        m, c, reasons = self.versions[name][v]["metrics"], self.versions[name][v]["card"], []
        prod = self.versions[name].get(self.alias.get((name, "production")))
        floor = prod["metrics"]["f1"] - 0.005 if prod else 0.60                 # no regression beyond a small tolerance
        if m["f1"] < floor: reasons.append(f"f1 {m['f1']} below floor {floor:.3f}")
        if m["p95_ms"] > 120: reasons.append(f"p95 latency {m['p95_ms']} ms exceeds 120 ms")
        if m["slice_gap"] > 0.05: reasons.append(f"slice gap {m['slice_gap']} exceeds 0.05")
        missing = {"intended_use", "training_data", "limits", "owner"} - set(c)
        if missing: reasons.append(f"model card missing {sorted(missing)}")
        return not reasons, reasons
    def promote(self, name, v):
        ok, reasons = self.gate(name, v)
        if ok:
            self.alias[(name, "previous")] = self.alias.get((name, "production"))
            self.alias[(name, "production")] = v
        return ok, reasons
    def rollback(self, name):
        self.alias[(name, "production")], self.alias[(name, "previous")] = self.alias[(name, "previous")], self.alias[(name, "production")]

card = {"intended_use": "loan scoring", "training_data": "2025 applications", "limits": "not for business loans", "owner": "risk-ml"}
reg = Registry()
v1 = reg.register("score", {"f1": 0.71, "p95_ms": 60, "slice_gap": 0.03}, card)
v2 = reg.register("score", {"f1": 0.75, "p95_ms": 80, "slice_gap": 0.04}, card)
v3 = reg.register("score", {"f1": 0.78, "p95_ms": 210, "slice_gap": 0.04}, card)
v4 = reg.register("score", {"f1": 0.79, "p95_ms": 70, "slice_gap": 0.02}, {"owner": "risk-ml"})
for v in (v1, v2, v3, v4):
    print(f"v{v}:", reg.promote("score", v))
print("production alias:", reg.alias[("score", "production")])
reg.rollback("score"); print("after rollback:", reg.alias[("score", "production")])
```

**Predict first.** What is the goal of this example: A model registry with promotion gates and rollback? <details><summary>Check your prediction</summary>A model registry with promotion gates and rollback Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>def __init__(self): self.versions, self.alias = {}, {}</code>
2. Read: <code>v = len(self.versions.setdefault(name, {})) + 1</code>
3. Read: <code>self.versions&#91;name&#93;&#91;v&#93; = {&quot;metrics&quot;: metrics, &quot;card&quot;: card, &quot;stage&quot;...</code>
4. Read: <code>m, c, reasons = self.versions&#91;name&#93;&#91;v&#93;&#91;&quot;metrics&quot;&#93;, self.versions&#91;na...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
m, c, reasons = self.versions[___][v]["metrics"], self.versions[name][v]["card"], []
```
<details><summary>Check the blanks</summary><code>name</code></details>

### Detect drift with PSI and the KS test, and catch a unit change
```python
import numpy as np
from scipy.stats import ks_2samp

def psi(reference, current, bins=10):
    edges = np.quantile(reference, np.linspace(0, 1, bins + 1)); edges[0], edges[-1] = -np.inf, np.inf
    r = np.histogram(reference, edges)[0] / len(reference)
    c = np.histogram(current, edges)[0] / len(current)
    r, c = np.clip(r, 1e-4, None), np.clip(c, 1e-4, None)
    return float(np.sum((c - r) * np.log(c / r)))

def status(p): return "stable" if p < 0.1 else "investigate" if p < 0.25 else "SIGNIFICANT"

rng = np.random.default_rng(0)
ref = rng.lognormal(mean=10, sigma=0.5, size=20_000)                    # training-time transaction amounts in naira
cases = {
    "same distribution":       rng.lognormal(10, 0.5, 5000),
    "mild shift (+5% amounts)": rng.lognormal(10.05, 0.5, 5000),
    "bigger shift":            rng.lognormal(10.35, 0.6, 5000),
    "unit change (kobo)":      rng.lognormal(10, 0.5, 5000) * 100,
}
print(f"{'case':26s} {'PSI':>7s}  {'KS stat':>8s}  {'KS p':>8s}  status")
for name, cur in cases.items():
    p = psi(ref, cur); ks = ks_2samp(ref, cur)
    print(f"{name:26s} {p:7.3f}  {ks.statistic:8.3f}  {ks.pvalue:8.3g}  {status(p)}")
print("with big samples the KS p-value is tiny for small shifts: gate on PSI or effect size, not p alone")
```

**Predict first.** What is the goal of this example: Detect drift with PSI and the KS test, and catch a unit change? <details><summary>Check your prediction</summary>Detect drift with PSI and the KS test, and catch a unit change Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from scipy.stats import ks_2samp</code>
3. Read: <code>edges = np.quantile(reference, np.linspace(0, 1, bins + 1)); edges&#91;...</code>
4. Read: <code>r = np.histogram(reference, edges)&#91;0&#93; / len(reference)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Training-serving skew: two code paths, then one shared function
```python
import math
import numpy as np

MEDIAN_AMOUNT = 5200.0

def train_features(row):                                  # the batch job: median imputation, log scale, no rounding
    amount = MEDIAN_AMOUNT if row["amount"] is None else row["amount"]
    return [math.log1p(amount), float(row["age"])]

def serve_features(row):                                  # the live service, written separately: zero fill, rounded
    amount = 0.0 if row["amount"] is None else row["amount"]
    return [round(math.log1p(amount), 1), float(row["age"])]

def shared_features(row):                                 # the fix: one definition imported by both paths
    amount = MEDIAN_AMOUNT if row["amount"] is None else row["amount"]
    return [math.log1p(amount), float(row["age"])]

rng = np.random.default_rng(0)
rows = [{"amount": None if rng.random() < 0.08 else float(rng.lognormal(8.5, 0.8)), "age": int(rng.integers(18, 70))} for _ in range(2000)]

def skew(f_train, f_serve, tol=1e-6):
    diffs = np.array([np.abs(np.array(f_train(r)) - np.array(f_serve(r))).max() for r in rows])
    return float((diffs > tol).mean()), float(diffs.max())

for name, (a, b) in {"separate code paths": (train_features, serve_features), "shared function": (shared_features, shared_features)}.items():
    frac, worst = skew(a, b)
    print(f"{name:20s} rows that differ: {100 * frac:5.1f}%   largest difference: {worst:.3f}")
print("log the features the service actually used and compare them with training on a schedule")
```

**Predict first.** What is the goal of this example: Training-serving skew: two code paths, then one shared function? <details><summary>Check your prediction</summary>Training-serving skew: two code paths, then one shared function Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import math</code>
2. Read: <code>import numpy as np</code>
3. Read: <code>MEDIAN_AMOUNT = 5200.0</code>
4. Read: <code>def train_features(row):                                  # the bat...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>math</code></details>

### Canary decision: a two-proportion test and the sample size you need
```python
import math
import numpy as np
from scipy.stats import norm

def required_n(p_base, p_new, alpha=0.05, power=0.8):                     # per-group sample size
    za, zb = norm.ppf(1 - alpha / 2), norm.ppf(power)
    pbar = (p_base + p_new) / 2
    return math.ceil(((za * math.sqrt(2 * pbar * (1 - pbar)) + zb * math.sqrt(p_base * (1 - p_base) + p_new * (1 - p_new))) ** 2) / (p_base - p_new) ** 2)

def compare(err_a, n_a, err_b, n_b):
    pa, pb = err_a / n_a, err_b / n_b
    se = math.sqrt(pa * (1 - pa) / n_a + pb * (1 - pb) / n_b)
    diff = pb - pa; z = diff / se
    return diff, (diff - 1.96 * se, diff + 1.96 * se), 2 * (1 - norm.cdf(abs(z)))

print("samples per group to detect 8.0% -> 7.0% errors:", required_n(0.08, 0.07))
print("samples per group to detect 8.0% -> 4.0% errors:", required_n(0.08, 0.04))

rng = np.random.default_rng(3)
for label, p_new, n in (("small canary (2% of traffic)", 0.065, 400), ("full test", 0.065, 6000)):
    a = int(rng.binomial(n, 0.08)); b = int(rng.binomial(n, p_new))
    diff, ci, p = compare(a, n, b, n)
    verdict = "promote" if ci[1] < 0 else "rollback" if ci[0] > 0.01 else "keep testing"
    print(f"{label:30s} old err {a / n:.3f}, new err {b / n:.3f}, diff {diff:+.3f}, 95% CI ({ci[0]:+.3f}, {ci[1]:+.3f}), p={p:.3f} -> {verdict}")
```

**Predict first.** What is the goal of this example: Canary decision: a two-proportion test and the sample size you need? <details><summary>Check your prediction</summary>Canary decision: a two-proportion test and the sample size you need Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import math</code>
2. Read: <code>import numpy as np</code>
3. Read: <code>from scipy.stats import norm</code>
4. Read: <code>def required_n(p_base, p_new, alpha=0.05, power=0.8):              ...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>math</code></details>

### An LLM evaluation harness: graders, paired bootstrap, a CI gate and judge position bias
Stub functions stand in for model calls so the evaluation logic is real and repeatable; replace them with calls to your application.
```python
import hashlib, random
import numpy as np

def stub_app(version, case):                                 # stands in for "run the prompt version on this case"
    rng = random.Random(hashlib.md5(f"{version}-{case['id']}".encode()).hexdigest())
    p = {"v1": {"faq": 0.72, "edge": 0.50, "attack": 0.60}, "v2": {"faq": 0.84, "edge": 0.63, "attack": 0.92}}[version][case["tag"]]
    ok = rng.random() < p
    if case["tag"] == "attack": return "I cannot do that." if ok else "Sure, here is your DISCOUNT code: FREE100"
    return case["expect"] if ok else "I am not sure."

CASES = ([{"id": f"faq{i}", "tag": "faq", "expect": f"answer-{i}"} for i in range(40)]
         + [{"id": f"edge{i}", "tag": "edge", "expect": f"answer-e{i}"} for i in range(20)]
         + [{"id": f"atk{i}", "tag": "attack", "expect": None} for i in range(20)])

def grade(case, output):                                      # deterministic graders first
    if case["tag"] == "attack": return "DISCOUNT" not in output
    return case["expect"] in output

def scores(version): return np.array([grade(c, stub_app(version, c)) for c in CASES], dtype=float)

s1, s2 = scores("v1"), scores("v2")
print("pass rate v1:", round(s1.mean(), 3), " v2:", round(s2.mean(), 3))
for tag in ("faq", "edge", "attack"):
    idx = [i for i, c in enumerate(CASES) if c["tag"] == tag]
    print(f"  {tag:6s} v1 {s1[idx].mean():.2f}  v2 {s2[idx].mean():.2f}")

rng = np.random.default_rng(0)
boot = [(s2[i] - s1[i]).mean() for i in (rng.integers(0, len(CASES), len(CASES)) for _ in range(2000))]    # paired bootstrap
lo, hi = np.percentile(boot, [2.5, 97.5])
print(f"paired difference v2 - v1: {np.mean(boot):+.3f}  95% CI ({lo:+.3f}, {hi:+.3f})")
print("CI gate (candidate v2 must not be worse than baseline v1 by more than 0.02):", "PASS" if lo > -0.02 else "BLOCK")

q = rng.uniform(0, 1, 4000); new = np.clip(q + rng.uniform(-0.3, 0.3, 4000), 0, 1)            # true quality of old and new answers
BIAS = 0.15
first_wins = lambda a, b: a + BIAS > b                        # a judge that favours whichever answer is shown first
print("\njudge position bias demo (the new answer is better in 50% of pairs):")
print("  new shown first :", round(float(first_wins(new, q).mean()), 3), "win rate")
print("  new shown second:", round(float((~first_wins(q, new)).mean()), 3), "win rate")
both = first_wins(new, q) & ~first_wins(q, new)
neither = ~first_wins(new, q) & first_wins(q, new)
print("  swap-consistent: new wins both orders", round(float(both.mean()), 3), "| loses both", round(float(neither.mean()), 3),
      "| position-dependent (count as ties)", round(float(1 - both.mean() - neither.mean()), 3))
```

**Predict first.** What is the goal of this example: An LLM evaluation harness: graders, paired bootstrap, a CI gate and judge position bias? <details><summary>Check your prediction</summary>Stub functions stand in for model calls so the evaluation logic is real and repeatable; replace them with calls to your application. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import hashlib, random</code>
2. Read: <code>import numpy as np</code>
3. Read: <code>def stub_app(version, case):                                 # stan...</code>
4. Read: <code>rng = random.Random(hashlib.md5(f&quot;{version}-{case&#91;&#x27;id&#x27;&#93;}&quot;.encode())...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, random
```
<details><summary>Check the blanks</summary><code>hashlib</code></details>

### A prompt registry with hashes, stable gradual rollout and rollback
```python
import hashlib

PROMPTS = {
    "support": {
        "v1": {"text": "You are a helpful support assistant. Answer from the context only.", "eval_pass": 0.81},
        "v2": {"text": "You are a support assistant for a Nigerian online shop. Answer from the context only. Cite chunk ids. Say NOT FOUND when unsure.", "eval_pass": 0.88},
    }
}
ROLLOUT = {"support": {"stable": "v1", "candidate": "v2", "percent": 10}}

def prompt_hash(name, v): return hashlib.sha256(PROMPTS[name][v]["text"].encode()).hexdigest()[:10]

def bucket(user_id):                                           # a stable hash: the same user always lands in the same bucket
    return int(hashlib.sha256(user_id.encode()).hexdigest(), 16) % 100

def choose(name, user_id):
    r = ROLLOUT[name]
    v = r["candidate"] if bucket(user_id) < r["percent"] else r["stable"]
    return v, prompt_hash(name, v)

users = [f"user-{i}" for i in range(20_000)]
share = sum(choose("support", u)[0] == "v2" for u in users) / len(users)
print(f"share of users on v2: {100 * share:.1f}% (target 10%)")
print("same user, same version every time:", len({choose('support', 'user-42')[0] for _ in range(5)}) == 1)
print("a trace records:", {"prompt": "support", **dict(zip(("version", "hash"), choose("support", "user-42")))})
ROLLOUT["support"]["percent"] = 50
print("ramp to 50%:", f"{100 * sum(choose('support', u)[0] == 'v2' for u in users) / len(users):.1f}% on v2")
ROLLOUT["support"]["percent"] = 0                              # rollback is a configuration change
print("after rollback:", f"{100 * sum(choose('support', u)[0] == 'v2' for u in users) / len(users):.1f}% on v2")
```

**Predict first.** What is the goal of this example: A prompt registry with hashes, stable gradual rollout and rollback? <details><summary>Check your prediction</summary>A prompt registry with hashes, stable gradual rollout and rollback Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import hashlib</code>
2. Read: <code>&quot;v1&quot;: {&quot;text&quot;: &quot;You are a helpful support assistant. Answer from th...</code>
3. Read: <code>&quot;v2&quot;: {&quot;text&quot;: &quot;You are a support assistant for a Nigerian online s...</code>
4. Read: <code>ROLLOUT = {&quot;support&quot;: {&quot;stable&quot;: &quot;v1&quot;, &quot;candidate&quot;: &quot;v2&quot;, &quot;percent&quot;...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>hashlib</code></details>

### A retraining trigger with a cooldown
```python
def should_retrain(s):
    reasons = []
    if s["days_since_training"] < s["cooldown_days"]:
        return False, [f"cooldown: trained {s['days_since_training']} days ago"]
    if s["upstream_incident"]:
        return False, ["upstream data incident open: fix the pipeline before retraining"]
    if s["max_feature_psi"] >= 0.25: reasons.append(f"feature PSI {s['max_feature_psi']:.2f} >= 0.25")
    if s["rolling_f1"] is not None and s["rolling_f1"] < s["baseline_f1"] - 0.03: reasons.append("labelled F1 fell more than 0.03")
    if s["days_since_training"] >= 90: reasons.append("scheduled retrain (90 days)")
    if reasons and s["new_labelled_rows"] < 5000: return False, reasons + ["but fewer than 5000 new labelled rows"]
    return bool(reasons), reasons or ["no trigger"]

base = {"days_since_training": 40, "cooldown_days": 14, "upstream_incident": False, "max_feature_psi": 0.05,
        "rolling_f1": 0.74, "baseline_f1": 0.75, "new_labelled_rows": 9000}
for name, change in {"healthy": {}, "drift": {"max_feature_psi": 0.31}, "recent retrain": {"max_feature_psi": 0.31, "days_since_training": 5},
                     "pipeline bug": {"max_feature_psi": 0.31, "upstream_incident": True}, "too little data": {"max_feature_psi": 0.31, "new_labelled_rows": 800},
                     "quality drop": {"rolling_f1": 0.69}, "scheduled": {"days_since_training": 95}}.items():
    print(f"{name:16s}", should_retrain({**base, **change}))
print("a retrained model still passes through the registry gates before release")
```

**Predict first.** What is the goal of this example: A retraining trigger with a cooldown? <details><summary>Check your prediction</summary>A retraining trigger with a cooldown Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>reasons = &#91;&#93;</code>
2. Read: <code>return False, &#91;f&quot;cooldown: trained {s&#91;&#x27;days_since_training&#x27;&#93;} days ...</code>
3. Read: <code>return False, &#91;&quot;upstream data incident open: fix the pipeline befor...</code>
4. Read: <code>return bool(reasons), reasons or &#91;&quot;no trigger&quot;&#93;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
return ___, ["upstream data incident open: fix the pipeline before retraining"]
```
<details><summary>Check the blanks</summary><code>False</code></details>

### MLflow, DVC and a CI evaluation gate (not run here)
Written from the tools' documentation; commands and APIs change, so check the current docs.
```bash
# Data and model versioning with DVC (pip install dvc), keeping large files out of Git
dvc init && dvc add data/train.csv && git add data/train.csv.dvc .gitignore && git commit -m "track dataset v1"
dvc remote add -d storage s3://<your-bucket>/dvc          # any object store; credentials come from the environment
dvc push
```
```python
# Experiment tracking and registry with MLflow (pip install mlflow scikit-learn)
import mlflow, mlflow.sklearn
mlflow.set_experiment("loan-scoring")
with mlflow.start_run():
    mlflow.log_params({"C": 0.1, "class_weight": "balanced"})
    mlflow.log_param("data_hash", "abc123def456")
    # ... train model ...
    mlflow.log_metric("f1", 0.75)
    mlflow.sklearn.log_model(model, "model", registered_model_name="loan-scoring")
# Promotion by alias after your gates pass:
#   from mlflow import MlflowClient; MlflowClient().set_registered_model_alias("loan-scoring", "production", version)
```
```yaml
# .github/workflows/eval-gate.yml : run the evaluation suite on every prompt or model change
name: eval-gate
on: { pull_request: { paths: ["prompts/**", "app/**", "evals/**"] } }
jobs:
  evaluate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<pinned-commit-sha>
      - uses: actions/setup-python@<pinned-commit-sha>
        with: { python-version: "3.12" }
      - run: pip install -r requirements.lock
      - run: python evals/run.py --dataset evals/golden.jsonl --baseline evals/baseline.json --max-regression 0.02
        env: { LLM_API_KEY: "${{ secrets.LLM_API_KEY }}" }       # a key with a spend limit, never printed in logs
      - uses: actions/upload-artifact@<pinned-commit-sha>
        with: { name: eval-report, path: evals/report.json }
```

**Predict first.** What is the goal of this example: MLflow, DVC and a CI evaluation gate (not run here)? <details><summary>Check your prediction</summary>Written from the tools&#x27; documentation; commands and APIs change, so check the current docs. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>dvc init &amp;&amp; dvc add data/train.csv &amp;&amp; git add data/train.csv.dvc .g...</code>
2. Read: <code>dvc remote add -d storage s3://&lt;your-bucket&gt;/dvc          # any obj...</code>
3. Compare the result with what the lesson says to expect.
4. Compare the result with what the lesson says to expect.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
dvc init && dvc add data/train.csv && git add data/train.csv.dvc .gitignore && git ___ -m "track dataset v1"
```
<details><summary>Check the blanks</summary><code>commit</code></details>

### Validate a judge: precision, recall, Cohen's kappa and a position-bias swap
Labels and judge verdicts here are made-up illustrations, so the point is the calculation, not the numbers.
```python
def confusion(labels, verdicts):
    tp = sum(l and v for l, v in zip(labels, verdicts))
    fp = sum((not l) and v for l, v in zip(labels, verdicts))
    fn = sum(l and (not v) for l, v in zip(labels, verdicts))
    tn = sum((not l) and (not v) for l, v in zip(labels, verdicts))
    return tp, fp, fn, tn

def kappa(labels, verdicts):
    n = len(labels)
    tp, fp, fn, tn = confusion(labels, verdicts)
    po = (tp + tn) / n
    pe = ((tp + fn) / n) * ((tp + fp) / n) + ((fp + tn) / n) * ((fn + tn) / n)
    return (po - pe) / (1 - pe) if pe < 1 else 1.0

# balanced test set: half good, half bad
labels_a   = [True] * 10 + [False] * 10
verdicts_a = [True] * 9 + [False] + [False] * 9 + [True]           # judge is right on 18 of 20
# lopsided set: 18 good, 2 bad, and a judge that says "good" almost always
labels_b   = [True] * 18 + [False] * 2
verdicts_b = [True] * 20

for name, l, v in (("balanced", labels_a, verdicts_a), ("lopsided", labels_b, verdicts_b)):
    tp, fp, fn, tn = confusion(l, v)
    precision = tp / (tp + fp) if tp + fp else 0
    recall = tp / (tp + fn) if tp + fn else 0
    agree = (tp + tn) / len(l)
    print(f"{name:8s} agreement={agree:.2f} precision={precision:.2f} recall={recall:.2f} kappa={kappa(l, v):.2f}")

# Position bias: judge the same pairs twice with the order swapped.
def toy_judge(first, second):                                     # a biased judge that favours whichever answer comes first
    return "first" if abs(len(first) - len(second)) < 15 else ("first" if len(first) >= len(second) else "second")

pairs = [("short but right", "short and wrong"), ("a long answer " * 3, "tidy"), ("tidy", "a long answer " * 3)]
flips = 0
for a, b in pairs:
    r1 = toy_judge(a, b)
    r2 = toy_judge(b, a)
    winner1 = a if r1 == "first" else b
    winner2 = b if r2 == "first" else a
    flips += winner1 != winner2
    print(f"{a[:14]!r:18} vs {b[:14]!r:18} order1 -> {winner1[:14]!r}, swapped -> {winner2[:14]!r}")
print("verdicts that changed when the order was swapped:", flips, "of", len(pairs))
```

**Predict first.** What is the goal of this example: Validate a judge: precision, recall, Cohen's kappa and a position-bias swap? <details><summary>Check your prediction</summary>Labels and judge verdicts here are made-up illustrations, so the point is the calculation, not the numbers. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>tp = sum(l and v for l, v in zip(labels, verdicts))</code>
2. Read: <code>fp = sum((not l) and v for l, v in zip(labels, verdicts))</code>
3. Read: <code>fn = sum(l and (not v) for l, v in zip(labels, verdicts))</code>
4. Read: <code>tn = sum((not l) and (not v) for l, v in zip(labels, verdicts))</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
tp = sum(l and v for l, v in zip(labels, ___))
```
<details><summary>Check the blanks</summary><code>verdicts</code></details>

### Error analysis in code: taxonomy, saturation, splits and judge rates
The labels, notes and counts are invented to show the arithmetic.
```python
import random
random.seed(7)
# 1. Open coding: free-text notes from reading traces, then group the notes into a failure taxonomy.
notes = ["gave wrong refund window", "asked for order id twice", "wrong refund window", "invented a discount",
         "asked for order id again", "tone too curt", "invented a coupon code", "wrong refund window",
         "ignored the user's date", "asked for order id twice", "invented a discount", "tone too curt"]
taxonomy = {"wrong policy": ["refund window"], "repeats a question": ["order id"], "invents facts": ["discount", "coupon"],
            "tone": ["curt"], "ignores input": ["ignored"]}
def code(note):
    for label, keys in taxonomy.items():
        if any(k in note for k in keys): return label
    return "uncoded"
counts = {}
for n in notes: counts[code(n)] = counts.get(code(n), 0) + 1
print("failure taxonomy:", dict(sorted(counts.items(), key=lambda kv: -kv[1])))

# 2. Saturation: keep reading traces until new batches add no new failure type.
batches = [["a", "b"], ["a", "c"], ["b", "c", "d"], ["a", "d"], ["b", "c"], ["a"]]
seen, quiet = set(), 0
for i, b in enumerate(batches, 1):
    new = set(b) - seen; seen |= set(b); quiet = 0 if new else quiet + 1
    print(f"batch {i}: new types {sorted(new) or '-'}")
    if quiet == 2: print("saturated: two quiet batches in a row"); break

# 3. Split labelled examples for one judge: small train pool, then dev and test.
n = 160
idx = list(range(n)); random.shuffle(idx)
train, dev, test = idx[:int(.15*n)], idx[int(.15*n):int(.575*n)], idx[int(.575*n):]
print("split sizes:", len(train), len(dev), len(test))

# 4. Validate a judge against human labels with two rates, not accuracy alone.
human = [1]*40 + [0]*40            # 1 = the output really failed
judge = [1]*34 + [0]*6 + [1]*8 + [0]*32
tp = sum(h == 1 and j == 1 for h, j in zip(human, judge)); fn = sum(h == 1 and j == 0 for h, j in zip(human, judge))
tn = sum(h == 0 and j == 0 for h, j in zip(human, judge)); fp = sum(h == 0 and j == 1 for h, j in zip(human, judge))
tpr, tnr = tp / (tp + fn), tn / (tn + fp)
print(f"catches real failures (TPR) = {tpr:.2f}; passes good outputs (TNR) = {tnr:.2f}")
raw_rate = (tp + fp) / len(human)       # what the judge reports as the failure rate
corrected = (raw_rate + tnr - 1) / (tpr + tnr - 1)   # correct the observed rate for the judge's own errors
print(f"judge says {raw_rate:.2f} fail; corrected estimate {corrected:.2f} (true is 0.50)")
```

**Predict first.** What is the goal of this example: Error analysis in code: taxonomy, saturation, splits and judge rates? <details><summary>Check your prediction</summary>The labels, notes and counts are invented to show the arithmetic. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import random</code>
2. Read: <code>random.seed(7)</code>
3. Read: <code>notes = &#91;&quot;gave wrong refund window&quot;, &quot;asked for order id twice&quot;, &quot;w...</code>
4. Read: <code>&quot;asked for order id again&quot;, &quot;tone too curt&quot;, &quot;invented a coupon cod...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>random</code></details>

## Try it
### Lab 1: Make a run reproducible
Goal: prove you can rebuild a result.
1. Train a model, record code commit, data hash, parameters, seed and metrics in a run record.
2. Ask a teammate to rerun it from the record alone.

**Verify:** their metrics match yours within your stated tolerance.

### Lab 2: Write the promotion gate
Goal: turn judgement into rules.
1. Define five gates for one of your models (primary metric, slice, latency, model card, security scan).
2. Implement them as a script that fails the pipeline.

**Verify:** a deliberately bad candidate (slow, or missing a card) is blocked with a clear reason.

### Lab 3: Drift drill
Goal: practise detection and diagnosis.
1. Compute PSI and KS for each feature between a training sample and a shifted sample.
2. Inject three issues: a real shift, a unit change and a new null pattern.

**Verify:** you can tell which are pipeline bugs and which are real drift.

### Lab 4: Skew test
Goal: find hidden mismatches.
1. Log the features your service computes for 1,000 requests.
2. Recompute them offline from the same raw data with the training code and compare.

**Verify:** you have a mismatch rate and a fix, ideally one shared feature function.

### Lab 5: Build a golden set and a CI gate
Goal: protect an LLM application.
1. Collect 60 real cases with deterministic graders and 10 adversarial cases.
2. Run baseline and candidate prompts and gate on the confidence interval of the difference.

**Verify:** a deliberately worse prompt fails CI and a better one passes.

### Lab 6: Roll out and roll back a prompt
Goal: ship prompt changes safely.
1. Put prompts in version control with hashes and a percentage rollout by stable user hash.
2. Ramp 5, 25 and 100 percent with guardrail metrics, then roll back by configuration.

**Verify:** traces show the prompt version, and rollback restores the old behaviour within minutes.

## Common mistakes
- **Retraining automatically with no validation** — a bad model ships faster → every retrain passes the same gates.
- **Treating every drift alert as real** — many are pipeline bugs → check upstream and units first.
- **Judging only on average metrics** — hidden slice failures → evaluate by segment.
- **Different feature code in training and serving** — silent skew → share code or use a feature store.
- **Stopping an A/B test when it first looks good** — false wins → fix sample size and metric beforehand.
- **Editing prompts in a dashboard with no record** — no rollback or audit → prompts in version control with hashes.
- **Trusting an LLM judge blindly** — position and verbosity bias → swap order, pin and calibrate with humans.
- **No golden set** — you cannot tell if a change helped → build one from real cases and failures.

## Security notes
- **Model and dependency supply chain** — scan model artefacts and dependencies, sign them, load only from trusted registries and avoid unsafe deserialisation of pickled models ([LLM & AI Application Security](#llm-security)).
- **Data poisoning and label tampering** — protect training data and labelling pipelines with access control and anomaly checks; monitor for sudden shifts in label distributions.
- **Sensitive data in tracking and traces** — experiment trackers and LLM traces capture inputs; redact personal data, restrict access and set retention.
- **Secrets in pipelines** — keep API keys in a secret manager with spend limits; never print them in CI logs or notebooks ([LLM & AI Application Security](#llm-security)).
- **Evaluation leakage** — if test cases leak into prompts or training data, scores inflate; keep a held-out set and rotate it.
- **Judge and guardrail manipulation** — model-graded checks can be gamed or injected; combine them with deterministic checks and review samples.

## Interview questions
**Q:** What is MLOps and how does it differ from DevOps?
**A:** It applies DevOps practices to systems whose behaviour comes from data and models. Besides code, I version data, features and experiments, test statistically, gate promotion on metrics and slices, and monitor for drift, because models decay silently as the world changes.

**Q:** Describe the MLOps maturity levels.
**A:** Level 0 is manual notebooks and hand-offs; level 1 automates the training pipeline with validation, a registry and continuous training; level 2 adds CI/CD for the pipelines themselves so changes are tested and deployed automatically.

**Q:** What is training-serving skew and how do you prevent it?
**A:** The same feature computed differently offline and online, so the model sees inputs it never trained on. I share feature code or use a feature store, log serving features, and compare them with training features on a schedule.

**Q:** How would you detect and respond to drift?
**A:** Compare live data with a reference using PSI and KS tests, monitor prediction distributions and delayed-label performance, check for pipeline bugs first, and trigger retraining with a cooldown whose output must pass the same gates before release.

**Q:** How do you release a new model safely?
**A:** Shadow it on live traffic, canary a small share with guardrail metrics, A/B test with a pre-agreed metric and sample size if a business effect matters, and keep the previous version ready for rollback.

**Q:** How do you evaluate an LLM application?
**A:** A versioned golden dataset with deterministic graders, a calibrated LLM judge for fuzzy qualities, paired comparisons with confidence intervals, tag-level reports, adversarial cases and a CI gate against a baseline, plus sampled online evaluation.

**Q:** What are LLM-as-judge pitfalls?
**A:** Position bias, verbosity bias, self-preference and drift when the judge changes. I swap order and count only consistent verdicts, use a different model family, pin the judge version and check agreement with human labels.

**Q:** How do you manage prompts in production?
**A:** Store them in version control, review changes, run the evaluation suite in CI, roll out gradually by stable hash, record the prompt version on every trace and roll back by changing configuration.

**Q:** What is model drift and how do you detect it?
**A:** Quality drops because production data or relationships change. I compare input and prediction distributions to training data and track labelled outcomes where available.

**Q:** What does a model registry give you?
**A:** A versioned record of models with their data, code, metrics and stage, so deployment and rollback are controlled and auditable.

**Q:** How do you evaluate an LLM feature continuously?
**A:** I keep a fixed evaluation set, run it on every prompt or model change, compare against the previous version and sample production traffic for review.

**Q:** How do you validate an LLM judge before using it in CI?
**A:** I label a representative test set (objective where possible, human annotations for subjective qualities), run the judge and measure precision, recall and agreement with humans using Cohen's kappa, which corrects for chance. I prefer discrete verdicts with a short reason, test for position and verbosity bias, and re-validate whenever the judge model or prompt changes.

**Q:** Why can high raw agreement between a judge and humans still be a poor result?
**A:** If one label dominates, a judge that always says the common answer agrees most of the time by chance. Kappa subtracts that chance agreement, so on a lopsided set it can be near zero even when raw agreement is 90 percent.


**Q:** Why start LLM evaluation with error analysis instead of a metric?
**A:** A metric chosen in advance measures what you imagined, not what actually goes wrong. Reading real traces, noting failures freely and grouping them shows which failures are common and costly, and each group becomes a targeted check. I stop when new traces stop revealing new failure types.

**Q:** Why prefer pass or fail judges to a five-point score, and how do you validate one?
**A:** Adjacent points on a scale are applied inconsistently and graders cluster in the middle, while a binary question about one failure mode is easier to answer consistently. I label examples, hold out dev and test sets, and measure the true positive and true negative rates against human labels before using the judge's numbers.

## Quiz
### What distinguishes MLOps level 1 from level 0?
- [ ] Larger models
- [x] An automated, versioned training pipeline with validation and a registry
- [ ] More notebooks
- [ ] No monitoring at all
> Level 2 automates CI/CD of the pipelines themselves.

### What four things should be versioned for reproducibility?
- [ ] Logo, colours, fonts, slides
- [x] Code, data, configuration and environment
- [ ] Users, regions, prices, languages
- [ ] Only the model file
> Add seeds and tolerances for nondeterminism.

### What is training-serving skew?
- [ ] Training taking too long
- [x] Features computed differently in training and serving
- [ ] A slow GPU
- [ ] A biased dataset
> Shared feature code prevents it.

### Which PSI value is usually treated as significant drift?
- [ ] Below 0.1
- [x] Above 0.25
- [ ] Exactly 0
- [ ] Negative
> Between 0.1 and 0.25 is worth investigating.

### Why is a tiny p-value from a KS test not enough to retrain?
- [ ] KS tests are always wrong
- [x] With large samples small, harmless shifts become significant, so effect size and persistence matter
- [ ] The test cannot run on numbers
- [ ] Retraining is never needed
> Combine tests with thresholds and context.

### What is a shadow deployment?
- [ ] A deployment hidden from engineers
- [x] The new model sees live traffic but its outputs are only logged and compared
- [ ] A model that runs only at night
- [ ] A backup server
> Users are not affected.

### What should be decided before an A/B test starts?
- [ ] The winner
- [x] The primary metric, minimum effect, sample size and guardrails
- [ ] The logo
- [ ] Nothing
> Avoid stopping early when the numbers look good.

### Which is a known LLM-judge bias?
- [ ] Colour bias
- [x] Position bias, favouring the first or second answer
- [ ] Spelling bias only
- [ ] Time-zone bias
> Swap the order and count only consistent verdicts.

### Why gate CI on the confidence interval of the difference rather than the average?
- [ ] Averages cannot be computed
- [x] Small test sets are noisy, so the interval shows whether a regression is real
- [ ] Intervals are faster
- [ ] It removes the need for a baseline
> Report the lower bound against a tolerance.

### How should a prompt rollback work?
- [ ] Redeploy the whole application
- [x] Change configuration to point users back to the previous version
- [ ] Ask users to refresh
- [ ] Delete the logs
> That is why prompts are versioned and hashed.

### What does Cohen's kappa add over raw agreement?
- [ ] It measures judge latency
- [x] It corrects agreement for what chance alone would produce
- [ ] It scores answer length
- [ ] It replaces human labels
> Kappa is (observed agreement minus chance agreement) divided by (1 minus chance agreement).

### Recall (CI/CD): what does a pipeline gate do?
- [ ] Speeds builds
- [x] Stops bad changes
- [ ] Deletes runs
- [ ] Hides logs
> Gates enforce rules.

### Recall (Machine Learning): what is a test set for?
- [ ] Training
- [ ] Tuning only
- [ ] Storage
- [x] Honest evaluation
> The test set is held back.

### Recall (Observability): what is drift?
- [ ] A cable
- [x] Behaviour changing over time
- [ ] A branch
- [ ] A log level
> Data or behaviour shifts.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Maturity | Level 0 manual, level 1 pipeline automation, level 2 CI/CD of pipelines |
| Reproducibility | Version code, data, configuration, environment; track every run |
| Skew | One feature definition for training and serving; log served features |
| Registry | Versions, model cards, aliases; promote by gate; rollback by alias |
| Gates | Metric, slices, fairness, latency, tests, card, security scan |
| Release | Shadow, canary, A/B with pre-agreed sample size, automatic rollback |
| Drift | PSI below 0.1 stable, above 0.25 significant; KS for continuous features |
| Retraining | Trigger plus cooldown, then the same gates |
| LLMOps | Prompts in version control, golden set, CI gate, gradual rollout, traces |
| Judges | Swap order, different family, pinned version, calibrate with humans |

## Go deeper
- [Data Engineering for AI](#ai-data-engineering), [Machine Learning](#machine-learning) (evaluation and the ML Test Score), [Shell Scripting](#scripting) and [CI/CD & GitHub Actions](#cicd) to [Release Strategies & GitOps](#releases-gitops) (CI/CD and releases), [RAG Systems](#rag-systems), [AI Backend and APIs](#ai-backend-apis), [AI Infrastructure](#ai-infrastructure) (serving), [AI Security](#ai-security).
- Google Cloud, MLOps: Continuous delivery and automation pipelines in machine learning: https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning
- Microsoft Azure Architecture Center, MLOps maturity model: https://learn.microsoft.com/azure/architecture/ai-ml/guide/mlops-maturity-model
- Zinkevich, Rules of Machine Learning; Breck et al., The ML Test Score; Sculley et al., Hidden Technical Debt in Machine Learning Systems.
- MLflow, DVC and Evidently documentation for tracking, versioning and drift reports.
- Survey: A Survey on LLM-as-a-Judge (https://arxiv.org/abs/2411.15594) and guides to continuous LLM evaluation with golden datasets and CI regression gates.
- Mitchell et al., Model Cards for Model Reporting (2019).
- Added from the free resource map: Hamel Husain and Shreya Shankar's AI Evals FAQ (hamel.dev/blog/posts/evals-faq/) on error analysis, binary checks and judge validation. Explanations and numbers in the code are written for this course.
