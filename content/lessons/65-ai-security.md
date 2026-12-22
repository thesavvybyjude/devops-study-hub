---
id: ai-security
title: "AI Security: Threat Models, Adversarial ML, Privacy, Supply Chain, Red Teaming and Governance"
group: AI Engineering
order: 65
level: advanced
time: 22h
summary: Defending whole AI systems. Threat modelling for data, models and pipelines, the adversarial machine learning taxonomy (evasion, poisoning, privacy attacks, model theft), measuring robustness and leakage on your own models, differential privacy, extraction monitoring, an AI bill of materials with artifact integrity, red-team programmes, incident response and governance (NIST AI RMF, NDPA).
clear: true
---
## Overview
LLM & AI Application Security and AI-Native DevSecOps taught how to defend an **LLM application**: prompt injection, tool permissions, output handling, secrets and the OWASP LLM Top 10. Large Language Models to AI Backend and APIs repeated the relevant rules where they appear (RAG injection, agent permissions, API limits). This module takes the **wider view** that an AI security engineer needs: the whole system, including **training data, models, pipelines and the people and rules around them**. It adds what the earlier modules do not cover: threat modelling an AI system end to end, the **adversarial machine learning** taxonomy (evasion, poisoning, privacy attacks, model extraction), how to **measure** your own models' robustness and leakage, privacy engineering with **differential privacy**, supply-chain integrity with an **AI bill of materials**, **red-team programmes**, **incident response** and **governance**.

Everything here is **defensive**. The experiments run only against **toy models you train yourself** to teach how to measure and reduce risk. They are not recipes for attacking real systems, and you must test only systems you own or are explicitly authorised to test. Where a real attack technique is named it is described at the level needed to choose defences.

Sources behind this module: NIST AI 100-2 (Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations), the MITRE ATLAS knowledge base of tactics, techniques and case studies, the NIST AI Risk Management Framework (Govern, Map, Measure, Manage), the OWASP Top 10 for LLM Applications (2025), and the differential privacy literature (Dwork and Roth). Text, code and exercises are written for this course. All runnable examples use NumPy, scikit-learn and the standard library; the scanner and signing commands at the end were written from documentation and were not run here.

**You will be able to:**
- Threat-model the AI attack surface and use the adversarial ML taxonomy.
- Measure evasion, poisoning and privacy risks.
- Control extraction, abuse and the AI supply chain.
- Defend in depth, red team and govern.

**Before you start:** You know security basics ([Security Foundations](#security-foundations)) and LLM security ([LLM Security](#llm-security)).

## Why it matters
**Before:** a bank deploys a fraud model. Fraudsters learn which small changes slip transactions through, a contractor's dataset upload quietly contains mislabelled rows, the model memorises customer records that a researcher later extracts, and nobody knows which model file is in production or who changed it.

**After:** there is a written threat model, data and artifacts have provenance and hashes, robustness and leakage are measured before release, the API detects systematic probing, and incidents follow a rehearsed plan with named owners.

**Real-world example:** a Lagos health-tech startup trains a symptom-triage model on clinic records. Before launch they measure membership-inference leakage on a held-out set, discover the model is overfit and leaks which patients were in training, reduce it with regularisation and noise, add rate limits and probing alerts, record the model in a bill of materials and run a tabletop incident drill. Their data-protection officer signs off because the evidence exists.

## Diagram
```mermaid
flowchart LR
    D[Data<br/>collection, labels] --> T[Training<br/>pipeline]
    T --> M[(Model<br/>artifact)]
    M --> S[Serving<br/>API and agents]
    S --> U[Users and<br/>attackers]
    D -. poisoning .-> T
    T -. backdoor, supply chain .-> M
    M -. extraction, theft .-> U
    U -. evasion, injection .-> S
    S -. leakage, inference .-> U
    G[Governance, monitoring,<br/>red team, incident response] --- D
    G --- T
    G --- M
    G --- S
```
Each stage has its own attacks and controls, and governance runs across all of them.

## Core concepts
### The AI attack surface and threat modelling
Classic threat modelling asks four questions: **what are we building, what can go wrong, what are we going to do about it, did we do a good job**. For AI systems extend the "what are we building" diagram with the assets that are new: **training data and labels, feature pipelines, the model weights, prompts and system instructions, vector stores, tool permissions, evaluation sets and the people who label and review**. Draw **trust boundaries**: where untrusted text, images, files or API calls enter; where third-party models, datasets and packages are pulled in; where a model's output drives an action.

For each component list threats using a structured method: **STRIDE** (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege) works well on the system around the model; **MITRE ATLAS** supplies AI-specific tactics and techniques seen in real incidents; the **OWASP Top 10 for LLM Applications** covers the application layer. Rate each threat by **impact and likelihood**, decide the control (prevent, detect, respond, accept) and an **owner**, and record residual risk. A useful check is **coverage**: every high-impact threat has at least one preventive and one detective control. Revisit the model when the architecture, the data source, the model or the permissions change, because AI systems change often.

- **New assets:** data, labels, weights, prompts, vector stores, tool permissions, eval sets.
- **Trust boundaries:** untrusted inputs, third-party artifacts, model-driven actions.
- **Methods:** STRIDE, MITRE ATLAS, OWASP LLM Top 10.
- **Coverage check:** every serious threat has prevention and detection.
- **Revisit on change.**

<!-- flow: Draw the system:doc|Mark trust boundaries:lock|List threats:bug|Assign controls and owners:check -->
<!-- say: Draw the whole system including data and models. | Mark where untrusted input and third-party artifacts enter. | List threats, assign controls and owners, then check coverage. -->
<!-- ex: 0 -->
<!-- q: Which framework gives AI-specific tactics and techniques from real incidents? | framework = 'MITRE ___' | ATLAS | Use it with STRIDE and OWASP. -->

<!-- simple: Threat modelling asks four questions, and AI adds new answers. -->
<!-- deep: Data, training, model, serving and tools as attack surface. -->

### The adversarial machine learning taxonomy
NIST's adversarial machine learning report organises attacks by **what the attacker wants to break** and **when they act**. **Availability** attacks degrade a system for everyone (poisoning that ruins accuracy, resource exhaustion). **Integrity** attacks make the system produce attacker-chosen outputs: **evasion** at inference time (inputs crafted to be misclassified), **poisoning** at training time (corrupt data or labels), **backdoors** (a hidden trigger causes a chosen output) and, for generative models, **prompt injection and jailbreaks**. **Privacy** attacks extract information: **membership inference** (was this record in the training data), **inversion and reconstruction** (recover features or examples), **memorisation extraction** (a generative model reproduces training text) and **model extraction** (copy a model's behaviour through queries). Knowledge matters too: **white-box** attackers know the model, **black-box** attackers only query it, and transfer attacks work across models.

Defences also have a taxonomy: **robust training** (adversarial training, data augmentation), **data governance** (provenance, validation, sanitisation), **privacy-preserving training** (differential privacy, regularisation, deduplication), **access controls and rate limits**, **monitoring and detection**, **output filtering** and **secure supply chains**. No single defence is complete and robustness has theoretical limits, so use **layers** and **measure** results on your own models. Treat published attack success rates as indicators of what to test, not as guarantees about your system.

- **Integrity:** evasion, poisoning, backdoors, injection.
- **Availability:** degrade accuracy or resources for everyone.
- **Privacy:** membership inference, inversion, memorisation, extraction.
- **White-box versus black-box** attackers.
- **Layered defences, measured on your models.**

<!-- flow: Integrity attacks:bug|Availability attacks:fire|Privacy attacks:eye|Layered defences:shield -->
<!-- say: Integrity attacks make the model produce chosen outputs. | Availability and privacy attacks target service quality and secrets. | Defend in layers and measure the result. -->
<!-- ex: 1 -->
<!-- q: Which attack asks whether a record was in the training data? | attack = '___ inference' | membership | A privacy attack. -->

<!-- simple: NIST groups attacks on machine learning into families. -->
<!-- deep: Evasion, poisoning, privacy and abuse. -->

### Evasion and robustness: measuring how fragile your model is
An **evasion** attack changes an input slightly at inference time so the model decides differently, while a human would see no meaningful change. For images this is a tiny pixel perturbation; for fraud and malware models it is changing features the attacker controls (amounts, timing, file attributes); for text it is rewording, spacing or encoding tricks. Whether this is a problem depends on the **threat model**: which features can the attacker change, how much, at what cost, and what do they gain. Constraints matter: an attacker usually cannot change a real transaction's amount or a patient's lab value arbitrarily.

Measure robustness instead of assuming it. Pick a **perturbation budget** reflecting a realistic attacker (for example, a limit on how far each feature can move), generate perturbed test inputs using the model's own gradient direction and random noise, and plot **accuracy against budget**. A big gap between random noise and gradient-guided perturbation shows the model is brittle in specific directions. Defences: **adversarial training** (add perturbed examples to training), **input validation and bounds** (reject impossible values), **feature design** (prefer features the attacker cannot control cheaply), **ensembles and randomisation** (raise cost, not a cure), **detecting out-of-distribution inputs**, and **monitoring** for clusters of near-threshold queries. For LLMs the same idea appears as red-team test suites ([LLM & AI Application Security](#llm-security)).

- **Evasion is input manipulation at inference time.**
- **Threat model first:** what can the attacker change, at what cost.
- **Measure accuracy against perturbation budget,** guided versus random.
- **Defences:** adversarial training, validation, better features, monitoring.
- **Layered, not absolute.**

<!-- flow: Choose a realistic budget:gear|Perturb test inputs:bug|Plot accuracy versus budget:chart|Harden and retest:check -->
<!-- say: Pick a realistic perturbation budget. | Perturb test inputs in guided and random ways. | Compare accuracy, harden the model and test again. -->
<!-- ex: 1 -->
<!-- q: What do you plot to summarise robustness? | plot(accuracy, vs=perturbation____) | budget | Larger budgets lower accuracy. -->

<!-- simple: An evasion attack tweaks input so the model gets it wrong. -->
<!-- deep: Test how fragile your model is. -->

### Data poisoning, backdoors and data integrity
**Poisoning** corrupts what the model learns by tampering with training data or labels. Indiscriminate poisoning lowers overall quality; **targeted** poisoning changes behaviour for chosen inputs; a **backdoor** adds a hidden trigger so inputs containing it get an attacker-chosen output while everything else looks normal. Sources of poison include scraped web data anyone can edit, crowd-sourced labels, user feedback that flows back into training, third-party datasets and pre-trained models, and a compromised labelling or ingestion pipeline. Retrieval stores and agent memory ([RAG Systems](#rag-systems) and [AI Agents](#ai-agents)) can be poisoned too, without retraining, by planting content that gets retrieved.

Defences are mostly **data engineering and process**: **provenance** (record where every dataset came from and its hash), **access control and review** on data and labelling pipelines, **validation** (schema, range and distribution checks from [Data Engineering for AI](#ai-data-engineering)), **deduplication and outlier detection**, a **small trusted, audited reference set** to compare against, **inspection of high-loss examples**, **limits on how much any single source contributes**, **delayed and reviewed use of user feedback** and **canary tests** that check for known trigger behaviour before release. Monitor label and feature distributions over time ([MLOps and LLMOps](#mlops-llmops)) and keep dataset versions so you can retrain without a suspect source. Accept that detecting well-hidden backdoors is hard, so reduce exposure by controlling sources and prefer reputable, verified base models.

- **Poisoning, targeted poisoning, backdoors.**
- **Sources:** scraped data, crowd labels, feedback loops, third-party artifacts, stores.
- **Provenance and hashes, access control, validation.**
- **Trusted reference set,** high-loss inspection, per-source limits.
- **Reviewed feedback and canary tests.**

<!-- flow: Untrusted data in:disk|Provenance and validation:shield|Compare with trusted set:chart|Train on the clean set:check -->
<!-- say: Record where data came from and validate it. | Compare with a small trusted reference set to find suspect rows. | Train only on data that passes the checks. -->
<!-- ex: 2 -->
<!-- q: What small audited dataset helps you detect poisoned rows? | reference = load_trusted_____() | set | A trusted reference set. -->

<!-- simple: Poisoning corrupts what the model learns. -->
<!-- deep: Backdoors, data integrity and provenance. -->

### Privacy attacks, memorisation and differential privacy
Models can **leak their training data**. **Membership inference** tests whether a record was in training, typically because the model is more confident or has lower loss on training examples than on unseen ones; it matters when membership itself is sensitive (a patient's presence in a clinic dataset). **Inversion and reconstruction** recover typical inputs or features. Large generative models can **memorise and regurgitate** rare training text such as names, keys or phone numbers, especially text that was duplicated. The root cause is usually **overfitting and memorisation**, so the first defences are **good generalisation**: regularisation, early stopping, more data, **deduplicating training data**, removing sensitive fields before training and limiting output detail (return labels or coarse scores rather than full probability vectors when full detail is not needed).

**Differential privacy (DP)** gives a mathematical guarantee: adding or removing one person's data changes the output distribution only slightly, controlled by a **privacy budget epsilon** (smaller is stronger privacy, with more noise and lower utility). The **Laplace mechanism** adds noise scaled to `sensitivity / epsilon` to numeric answers; **DP-SGD** clips each example's gradient and adds noise during training. Every query or training run **spends budget** and budgets **compose**, so you need an accountant that tracks total spend. DP has real costs (accuracy and engineering effort) and a chosen epsilon is a policy decision, not a technical one; document it. Other controls: **data minimisation and consent**, access controls on model and logs, **privacy testing before release** (measure membership-inference advantage on held-out data) and compliance with the Nigeria Data Protection Act and other applicable law.

- **Membership inference, inversion, memorisation.**
- **Root cause: overfitting and memorisation;** regularise, deduplicate, minimise.
- **Limit output detail** when you can.
- **Differential privacy:** epsilon budget, Laplace mechanism, DP-SGD, composition.
- **Test leakage before release; document choices.**

<!-- flow: Train model:robot|Measure leakage on held-out data:eye|Reduce overfit and add noise:gear|Re-measure and document:check -->
<!-- say: Measure how well an attacker can tell members from non-members. | Reduce overfitting and add calibrated noise where needed. | Re-measure and record the privacy budget you chose. -->
<!-- ex: 3 -->
<!-- q: In differential privacy, which parameter is the privacy budget? | noise = sensitivity / ___ | epsilon | Smaller epsilon means stronger privacy and more noise. -->

<!-- simple: Models can leak what they were trained on. -->
<!-- deep: Memorisation, membership inference and differential privacy. -->

### Model extraction, abuse detection and rate limiting
**Model extraction** (model stealing) copies a model's behaviour by sending many queries and training a substitute on the answers. It threatens intellectual property, enables cheaper offline attacks against the copy, and can reveal training-data properties. Valuable models served through an API are the typical target. Defences are **economic and operational**: **authentication and per-key quotas** ([AI Backend and APIs](#ai-backend-apis)), **rate limits and cost caps**, returning **less detail** (labels or rounded scores instead of full logits), **terms of service** and legal controls, **watermarking or fingerprinting** outputs where feasible, and **detection** of extraction-like behaviour.

Detection works on **client behaviour over time**, not single requests: very high query volume, queries that **systematically cover the input space** (grids, sweeps, near-duplicates with small changes), unusually uniform or synthetic inputs, many accounts sharing infrastructure and probing near decision boundaries. Build a monitor that computes per-client features (rate, distinct-input ratio, coverage of the input space, boundary proximity), compares them with the population and raises alerts that feed throttling, step-up verification or blocking. Tune thresholds against false positives, because legitimate batch users and testers also send many queries. The same monitoring helps with **abuse generally**: scraping, prompt-injection probing and bulk misuse.

- **Extraction copies behaviour through queries.**
- **Controls:** authentication, quotas, reduced output detail, legal terms, watermarks.
- **Detect behaviour over time:** rate, coverage, near-duplicates, boundary probing.
- **Graduated response:** throttle, verify, block.
- **Watch false positives from legitimate batch users.**

<!-- flow: Per-client features:chart|Compare with population:eye|Alert and throttle:fire|Review and tune:check -->
<!-- say: Compute behaviour features for every client. | Compare them with normal usage. | Throttle suspicious clients and review false positives. -->
<!-- ex: 5 -->
<!-- q: Extraction monitors look at client behaviour over what? | features = per_client(window='___') | time | Not single requests. -->

<!-- simple: Attackers can copy a model by asking many questions. -->
<!-- deep: Extraction, abuse detection and rate limits. -->

### The AI supply chain: AI bill of materials and artifact integrity
An AI system depends on **models, datasets, packages, container images, prompts, tools and third-party APIs**, each a possible entry point. [LLM & AI Application Security](#llm-security) covered safe model formats and scanning; here the goal is **traceability**. An **AI bill of materials (AI-BOM)** lists every component with its **source, version, licence, hash and owner**, plus the training data lineage, evaluation results and approvals, in a machine-readable format (SPDX and CycloneDX both support AI and ML components). With it you can answer within minutes "are we affected" when a model, dataset or library is found compromised, and you can verify at deploy time that the artifact running is the artifact you approved.

Controls: **pin versions and hashes**, download only from trusted sources, **verify checksums and signatures** (for example with Sigstore) before use, prefer **safetensors** to pickle-based formats, scan artifacts, never enable `trust_remote_code` on unreviewed repositories, mirror approved models into your own registry, review **licences** (many models restrict commercial use or require attribution) and keep **model cards**. Pickle files can execute code on load, so an inspector that lists the imports a pickle would perform, and rejects anything outside an allowlist, is a cheap first gate; it complements, not replaces, a trusted source and a safe format. Tie it to CI so unverified artifacts cannot reach production ([DevSecOps Pipeline](#devsecops), [Software Supply Chain Security](#supply-chain), [LLM & AI Application Security](#llm-security) and [MLOps and LLMOps](#mlops-llmops)).

- **AI-BOM:** models, datasets, packages, images, prompts, tools with hashes and owners.
- **Verify before use:** checksums, signatures, trusted sources.
- **Safe formats and scanning;** no unreviewed remote code.
- **Licences and model cards.**
- **CI gate: unverified artifacts do not ship.**

<!-- flow: List every component:doc|Hash and sign:lock|Verify at deploy:shield|Answer are we affected:check -->
<!-- say: List every model, dataset and package with a hash. | Verify the hashes and signatures before deployment. | Use the list to answer quickly when something is compromised. -->
<!-- ex: 6 -->
<!-- q: What does an AI-BOM record for each artifact so you can verify it? | component['___'] = sha256(file_bytes) | hash | Plus source, version, licence and owner. -->

<!-- simple: An AI system depends on models, data and code from outside. -->
<!-- deep: AIBOM and artifact integrity. -->

### Defence in depth for the whole system, mapped to the OWASP LLM Top 10
Put the controls together as layers so a single failure does not become an incident. **Data layer:** provenance, minimisation, access control, validation. **Model layer:** trusted base models, signed artifacts, robustness and leakage testing, safe formats. **Application layer:** treat instructions and data separately, validate and escape output, least-privilege tools with human approval for risky actions, per-tenant isolation ([LLM & AI Application Security](#llm-security), [AI Agents](#ai-agents) and [AI Backend and APIs](#ai-backend-apis)). **Platform layer:** authentication, quotas, network segmentation, secrets management, patched infrastructure and GPU nodes ([AI Infrastructure](#ai-infrastructure)). **Detection layer:** logging, anomaly and abuse detection, canary prompts, alerts. **Response layer:** playbooks, kill switches, rollback, communication and recovery.

Map your controls to the OWASP LLM Top 10 (2025) so you can show coverage: **LLM01** prompt injection (separation, validation, approval), **LLM02** sensitive information disclosure (minimisation, redaction, access control, leakage tests), **LLM03** supply chain (AI-BOM, verification), **LLM04** data and model poisoning (provenance, validation, canaries), **LLM05** improper output handling (schema validation, escaping), **LLM06** excessive agency (least privilege, approval), **LLM07** system prompt leakage (no secrets in prompts), **LLM08** vector and embedding weaknesses (tenant isolation, ingestion review), **LLM09** misinformation (grounding, evaluation, human review) and **LLM10** unbounded consumption (limits, budgets). Use the list as a checklist for design reviews, not as a substitute for a threat model.

- **Layers:** data, model, application, platform, detection, response.
- **Assume each layer can fail.**
- **Map controls to LLM01 to LLM10** to show coverage.
- **Checklist, not a replacement for a threat model.**

<!-- flow: Protect data:disk|Harden model and app:shield|Detect abuse:eye|Respond and recover:fire -->
<!-- say: Protect the data and the model artifacts. | Harden the application and platform. | Detect abuse and respond with a rehearsed plan. -->
<!-- ex: 0 -->
<!-- q: Which OWASP LLM item is prompt injection? | risk = 'LLM___' | 01 | LLM01 is prompt injection. -->

<!-- simple: Put controls at every layer and map them to the OWASP LLM Top 10. -->
<!-- deep: Defence in depth across input, model, tools and output. -->

### Red teaming, incident response and governance
**Red teaming** is authorised, structured adversarial testing. Define scope and **rules of engagement** (what systems, what data, what is off limits, who is told), assemble a mix of security engineers, domain experts and people who think differently about misuse, test across the stack (data, model, application, platform and human processes) and record findings with severity, evidence and a fix owner. Combine **manual creativity** with **automated test suites** that you keep and rerun as regression tests ([MLOps and LLMOps](#mlops-llmops)). Start with cheap, high-value tests: injection through every input channel, permission and tenant boundary checks, leakage tests, abuse and rate-limit tests. Only test systems you own or have written authorisation to test.

**Incident response** for AI adds scenarios: a model starts producing harmful or false output, a prompt-injection campaign exfiltrates data, a poisoned dataset is discovered, a model or key is leaked, an upstream provider changes behaviour. Prepare **playbooks** (detect, triage, contain, eradicate, recover, learn), **kill switches** (disable a tool, a feature or the model, roll back to the previous version), **evidence preservation** (traces, prompts, model and data versions, with privacy care), **communication plans** and regulatory notification duties; rehearse with **tabletop exercises**. **Governance** makes it sustainable: an inventory of AI systems and owners, **risk classification**, documented intended use and limits, approval gates for high-risk changes, **monitoring and review cadence**, training and clear accountability. The **NIST AI Risk Management Framework** organises this as **Govern** (policies, roles, culture), **Map** (context and risks), **Measure** (tests and metrics) and **Manage** (prioritise, respond, monitor). Regulations such as the Nigeria Data Protection Act and the EU AI Act (which classifies systems by risk) may apply depending on where your users are; involve legal and data-protection advisers, and treat this module as engineering guidance, not legal advice.

- **Red team: scope, rules of engagement, mixed skills, regression tests.**
- **AI incidents:** harmful output, injection campaign, poisoning, leaked model or key.
- **Playbooks, kill switches, evidence, communication, drills.**
- **Governance:** inventory, owners, risk class, approvals, review cadence.
- **NIST AI RMF:** Govern, Map, Measure, Manage.

<!-- flow: Scope and authorise:lock|Test the whole stack:bug|Fix and add regression tests:gear|Drill the response:fire -->
<!-- say: Agree scope and authorisation before testing. | Test data, model, application and process. | Fix findings, keep the tests and rehearse the incident response. -->
<!-- ex: 7 -->
<!-- q: Which NIST AI RMF function covers policies, roles and culture? | rmf_function = '___' | Govern | Govern, Map, Measure, Manage. -->

<!-- simple: Red teaming is authorised testing that finds what you missed. -->
<!-- deep: Plan, scope, report, respond and govern. -->

## Commands and examples
### A threat model as data, with a coverage check
```python
# component -> list of (threat, impact 1-5, preventive controls, detective controls)
MODEL = {
    "training data pipeline": [
        ("poisoned or mislabelled rows", 4, ["provenance + hashes", "validation checks"], ["distribution drift alerts"]),
        ("personal data in training set", 5, ["minimise and deduplicate"], []),
    ],
    "model artifact": [
        ("tampered or unsafe model file", 5, ["safetensors", "hash and signature check"], ["artifact scan in CI"]),
        ("model theft", 3, ["auth and quotas"], []),
    ],
    "inference API": [
        ("evasion near decision boundary", 3, ["input bounds"], []),
        ("systematic probing and extraction", 3, ["rate limits"], ["client behaviour monitor"]),
        ("prompt injection through documents", 5, ["instruction/data separation", "tool allow-list"], ["canary prompts"]),
    ],
    "agent tools": [
        ("excessive agency", 5, ["least privilege", "human approval"], ["audit log"]),
    ],
}

gaps, total = [], 0
for component, threats in MODEL.items():
    for name, impact, prevent, detect in threats:
        total += 1
        missing = [k for k, v in (("preventive", prevent), ("detective", detect)) if not v]
        if impact >= 4 and missing:
            gaps.append((impact, component, name, missing))
        elif missing:
            gaps.append((impact, component, name, missing))

print(f"{total} threats modelled; {len(gaps)} with a missing control type")
for impact, component, name, missing in sorted(gaps, reverse=True):
    flag = "FIX FIRST" if impact >= 4 else "plan"
    print(f"  [{flag:9s}] impact {impact} | {component}: {name} -> add {' and '.join(missing)} control")
coverage = 100 * (total - len(gaps)) / total
print(f"fully covered threats: {coverage:.0f}%")
```

**Predict first.** What is the goal of this example: A threat model as data, with a coverage check? <details><summary>Check your prediction</summary>A threat model as data, with a coverage check Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>(&quot;poisoned or mislabelled rows&quot;, 4, &#91;&quot;provenance + hashes&quot;, &quot;valida...</code>
2. Read: <code>(&quot;personal data in training set&quot;, 5, &#91;&quot;minimise and deduplicate&quot;&#93;, ...</code>
3. Read: <code>(&quot;tampered or unsafe model file&quot;, 5, &#91;&quot;safetensors&quot;, &quot;hash and sign...</code>
4. Read: <code>(&quot;model theft&quot;, 3, &#91;&quot;auth and quotas&quot;&#93;, &#91;&#93;),</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
gaps, ___ = [], 0
```
<details><summary>Check the blanks</summary><code>total</code></details>

### Measure evasion robustness on your own model, then harden it
A toy linear classifier on synthetic data: the point is the measurement method, not an attack on any real system.
```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

X, y = make_classification(n_samples=4000, n_features=20, n_informative=10, class_sep=1.2, random_state=0)
Xtr, Xte, ytr, yte = train_test_split(StandardScaler().fit_transform(X), y, test_size=0.3, random_state=0)
rng = np.random.default_rng(0)

def worst_case(w, X, y, eps):                                   # each feature may move by at most eps, in the direction that hurts most
    direction = np.sign(w)[None, :] * np.where(y == 1, -1, 1)[:, None]
    return X + eps * direction

def random_noise(X, eps): return X + eps * rng.choice([-1, 1], size=X.shape)

def acc(w, b, X, y): return float(((X @ w + b > 0).astype(int) == y).mean())

def robust_logreg(X, y, eps, steps=1500, lr=0.2):               # adversarial training for a linear model: the worst case shifts each margin by eps * ||w||_1
    w, b, s = np.zeros(X.shape[1]), 0.0, 2 * y - 1
    for _ in range(steps):
        z = s * (X @ w + b) - eps * np.abs(w).sum()
        g = -1 / (1 + np.exp(np.clip(z, -30, 30)))               # derivative of log(1 + exp(-z)) with respect to z
        w -= lr * ((g * s) @ X / len(X) - eps * g.mean() * np.sign(w)); b -= lr * (g * s).mean()
    return w, b

base = LogisticRegression(max_iter=500).fit(Xtr, ytr)
w0, b0 = base.coef_[0], base.intercept_[0]
print(f"{'eps':>5s} {'random noise':>13s} {'worst case':>11s}")
for eps in (0, 0.05, 0.1, 0.2, 0.4):
    print(f"{eps:5.2f} {acc(w0, b0, random_noise(Xte, eps), yte):13.3f} {acc(w0, b0, worst_case(w0, Xte, yte, eps), yte):11.3f}")

w1, b1 = robust_logreg(Xtr, ytr, eps=0.2)
print(f"\nat eps 0.20: baseline worst-case accuracy {acc(w0, b0, worst_case(w0, Xte, yte, 0.2), yte):.3f}, "
      f"adversarially trained {acc(w1, b1, worst_case(w1, Xte, yte, 0.2), yte):.3f}")
print(f"clean accuracy: baseline {acc(w0, b0, Xte, yte):.3f}, hardened {acc(w1, b1, Xte, yte):.3f}  (robustness usually costs some clean accuracy)")
```

**Predict first.** What is the goal of this example: Measure evasion robustness on your own model, then harden it? <details><summary>Check your prediction</summary>A toy linear classifier on synthetic data: the point is the measurement method, not an attack on any real system. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from sklearn.datasets import make_classification</code>
3. Read: <code>from sklearn.linear_model import LogisticRegression</code>
4. Read: <code>from sklearn.model_selection import train_test_split</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Label-poisoning damage and a trusted-reference filter
```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

X, y = make_classification(n_samples=6000, n_features=15, n_informative=8, class_sep=1.5, random_state=1)
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=1)
trusted_X, trusted_y = Xtr[:300], ytr[:300]                       # a small audited reference set
Xu, yu = Xtr[300:], ytr[300:]                                     # the large, less-trusted pool
rng = np.random.default_rng(1)

def accuracy(Xa, ya): return LogisticRegression(max_iter=500).fit(Xa, ya).score(Xte, yte)

def targeted_flip(y, X, frac):                                    # an attacker flips labels only on one side of a feature
    y = y.copy(); idx = np.where((X[:, 0] > 0) & (y == 1))[0]
    pick = rng.choice(idx, size=int(frac * len(idx)), replace=False); y[pick] = 0
    return y

def filter_with_reference(Xp, yp):                                # drop rows the trusted model finds very unlikely under their label
    ref = LogisticRegression(max_iter=500).fit(trusted_X, trusted_y)
    p_label = ref.predict_proba(Xp)[np.arange(len(yp)), yp]
    keep = p_label > 0.1
    return Xp[keep], yp[keep], int((~keep).sum())

print(f"clean pool accuracy: {accuracy(Xu, yu):.3f}")
print(f"{'flip fraction':>14s} {'poisoned':>9s} {'after filter':>13s} {'rows dropped':>13s}")
for frac in (0.0, 0.3, 0.6, 0.9):
    yp = targeted_flip(yu, Xu, frac)
    Xf, yf, dropped = filter_with_reference(Xu, yp)
    print(f"{frac:14.1f} {accuracy(Xu, yp):9.3f} {accuracy(Xf, yf):13.3f} {dropped:13d}")
print("a small trusted set cannot fix everything, but it exposes rows whose labels disagree with it; also keep provenance so a bad source can be removed")
```

**Predict first.** What is the goal of this example: Label-poisoning damage and a trusted-reference filter? <details><summary>Check your prediction</summary>Label-poisoning damage and a trusted-reference filter Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from sklearn.datasets import make_classification</code>
3. Read: <code>from sklearn.linear_model import LogisticRegression</code>
4. Read: <code>from sklearn.model_selection import train_test_split</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Measure membership-inference leakage on your own model
```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split

X, y = make_classification(n_samples=1200, n_features=20, n_informative=6, flip_y=0.15, random_state=0)   # noisy labels invite memorisation
Xm, Xn, ym, yn = train_test_split(X, y, test_size=0.5, random_state=0)                                  # members (trained on) and non-members

def leakage(model):
    model.fit(Xm, ym)
    conf = lambda Xa, ya: model.predict_proba(Xa)[np.arange(len(ya)), ya]                               # confidence in the true label
    scores = np.concatenate([conf(Xm, ym), conf(Xn, yn)])
    truth = np.concatenate([np.ones(len(ym)), np.zeros(len(yn))])
    return model.score(Xm, ym), model.score(Xn, yn), roc_auc_score(truth, scores)

print(f"{'model':32s} {'train acc':>10s} {'test acc':>9s} {'attack AUC':>11s}")
for name, m in (("deep trees (overfit)", RandomForestClassifier(n_estimators=100, random_state=0)),
                ("regularised (min leaf 25)", RandomForestClassifier(n_estimators=100, min_samples_leaf=25, random_state=0)),
                ("shallow (max depth 3)", RandomForestClassifier(n_estimators=100, max_depth=3, random_state=0))):
    tr, te, auc = leakage(m)
    print(f"{name:32s} {tr:10.3f} {te:9.3f} {auc:11.3f}")
print("attack AUC 0.5 means an attacker can do no better than guessing; higher means members are distinguishable")
print("a large train/test gap is the warning sign; run this audit on held-out data before releasing a model trained on sensitive records")
```

**Predict first.** What is the goal of this example: Measure membership-inference leakage on your own model? <details><summary>Check your prediction</summary>Measure membership-inference leakage on your own model Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from sklearn.datasets import make_classification</code>
3. Read: <code>from sklearn.ensemble import RandomForestClassifier</code>
4. Read: <code>from sklearn.metrics import roc_auc_score</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Differential privacy: the Laplace mechanism and a budget accountant
```python
import numpy as np

rng = np.random.default_rng(0)
ages = rng.integers(18, 80, size=5000)
true_count = int((ages >= 60).sum())                              # a counting query has sensitivity 1: one person changes it by at most 1

def laplace_count(true, eps): return true + rng.laplace(0, 1 / eps)

print(f"true count of people aged 60 or over: {true_count}")
print(f"{'epsilon':>8s} {'typical absolute error':>23s}")
for eps in (0.01, 0.1, 1.0, 10.0):
    errs = [abs(laplace_count(true_count, eps) - true_count) for _ in range(2000)]
    print(f"{eps:8.2f} {np.mean(errs):23.1f}")

class Accountant:                                                 # sequential composition: spent budgets add up
    def __init__(self, total): self.total, self.spent = total, 0.0
    def query(self, true, eps):
        if self.spent + eps > self.total + 1e-9: raise RuntimeError(f"privacy budget exhausted ({self.spent:.2f} of {self.total} spent)")
        self.spent += eps
        return laplace_count(true, eps)

acc = Accountant(total=1.0)
for i in range(4):
    print(f"query {i + 1}: {acc.query(true_count, 0.25):.1f}  (spent {acc.spent:.2f})")
try: acc.query(true_count, 0.25)
except RuntimeError as e: print("blocked:", e)
print("repeating the same query many times and averaging would cancel the noise, which is why the budget must be enforced, not advisory")
```

**Predict first.** What is the goal of this example: Differential privacy: the Laplace mechanism and a budget accountant? <details><summary>Check your prediction</summary>Differential privacy: the Laplace mechanism and a budget accountant Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(0)</code>
3. Read: <code>ages = rng.integers(18, 80, size=5000)</code>
4. Read: <code>true_count = int((ages &gt;= 60).sum())                              #...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Detect extraction-like behaviour from client features
```python
import numpy as np

rng = np.random.default_rng(0)
GRID = 10                                                         # the input space is binned into a 10 x 10 grid for the coverage feature

def client(kind, n):
    if kind == "normal":     return rng.normal([0.3, 0.6], 0.08, size=(n, 2))                 # users cluster around realistic inputs
    if kind == "batch":      return rng.normal([0.5, 0.5], 0.15, size=(n, 2))                 # a legitimate batch job: many queries, still clustered
    return np.stack(np.meshgrid(np.linspace(0, 1, 30), np.linspace(0, 1, 30)), -1).reshape(-1, 2)[:n]   # a systematic sweep of the space

def features(q, hours):
    cells = {(min(int(a * GRID), GRID - 1), min(int(b * GRID), GRID - 1)) for a, b in q.clip(0, 0.999)}
    return {"rate": len(q) / hours, "coverage": len(cells) / GRID ** 2}

clients = ([(f"user{i}", "normal", int(rng.integers(20, 80))) for i in range(30)]
           + [(f"batch{i}", "batch", int(rng.integers(400, 700))) for i in range(3)] + [("suspect1", "sweep", 900), ("suspect2", "sweep", 600)])
flagged = []
print(f"{'client':10s} {'queries/hour':>13s} {'space coverage':>15s}  verdict")
for name, kind, n in clients:
    f = features(client(kind, n), hours=24)
    alert = f["rate"] > 20 and f["coverage"] > 0.65               # both high: heavy use AND wide systematic coverage
    throttle = f["rate"] > 20 and not alert
    verdict = "ALERT: probing the input space" if alert else "high volume, clustered: review" if throttle else "ok"
    if alert or throttle or name.startswith("user0"): print(f"{name:10s} {f['rate']:13.1f} {f['coverage']:15.2f}  {verdict}")
    if alert: flagged.append(name)
print("flagged for step-up verification or blocking:", flagged)
print("legitimate batch users are high volume but clustered, which is why two features beat a single rate limit")
```

**Predict first.** What is the goal of this example: Detect extraction-like behaviour from client features? <details><summary>Check your prediction</summary>Detect extraction-like behaviour from client features Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(0)</code>
3. Read: <code>GRID = 10                                                         #...</code>
4. Read: <code>return np.stack(np.meshgrid(np.linspace(0, 1, 30), np.linspace(0, 1...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### An AI bill of materials with hash verification and a pickle import inspector
```python
import hashlib, json, os, pickle, pickletools, tempfile
from collections import OrderedDict

work = tempfile.mkdtemp()
def write(name, data): 
    p = os.path.join(work, name); open(p, "wb").write(data); return p
def sha256(p): return hashlib.sha256(open(p, "rb").read()).hexdigest()

files = {"model.safetensors": write("model.safetensors", b"weights-v1"), "train.csv": write("train.csv", b"id,label\n1,0\n2,1\n"), "prompt.txt": write("prompt.txt", b"You are a support assistant.")}
aibom = {"system": "support-assistant", "components": [
    {"name": n, "type": t, "source": s, "licence": l, "owner": "ml-platform", "sha256": sha256(files[n])}
    for n, t, s, l in (("model.safetensors", "model", "internal registry", "apache-2.0"), ("train.csv", "dataset", "clinic export 2026-11", "internal"), ("prompt.txt", "prompt", "git:prompts/support", "internal"))]}
print(json.dumps(aibom["components"][0], indent=1))

def verify(bom, directory):
    problems = []
    for c in bom["components"]:
        p = os.path.join(directory, c["name"])
        if not os.path.exists(p): problems.append(f"{c['name']}: missing")
        elif sha256(p) != c["sha256"]: problems.append(f"{c['name']}: HASH MISMATCH")
    return problems

print("\nverify deployed artifacts:", verify(aibom, work) or "all components match the approved BOM")
open(files["model.safetensors"], "wb").write(b"weights-v1-tampered")                      # simulate a changed artifact
print("after a silent change:", verify(aibom, work))
print("are we affected by dataset 'clinic export 2026-11'?", [c["name"] for c in aibom["components"] if c["source"].startswith("clinic export")])

ALLOWED = {("builtins", "dict"), ("builtins", "list")}
def pickle_imports(data):                                                                # list what a pickle would import, without running it
    found, stack = [], []
    for op, arg, _ in pickletools.genops(data):
        if op.name in ("GLOBAL", "INST"): found.append(tuple(str(arg).split(" ", 1)))
        elif op.name == "STACK_GLOBAL" and len(stack) >= 2: found.append((stack[-2], stack[-1]))
        if op.name in ("SHORT_BINUNICODE", "BINUNICODE", "UNICODE", "SHORT_BINSTRING", "BINSTRING"): stack.append(str(arg))
    return found

benign = pickle.dumps({"weights": [1, 2, 3], "meta": OrderedDict(a=1)})
imports = pickle_imports(benign)
print("\nimports requested by this pickle:", imports)
print("outside the allow-list:", [i for i in imports if i not in ALLOWED] or "none", "-> reject or review before loading; prefer safetensors")
```

**Predict first.** What is the goal of this example: An AI bill of materials with hash verification and a pickle import inspector? <details><summary>Check your prediction</summary>An AI bill of materials with hash verification and a pickle import inspector Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import hashlib, json, os, pickle, pickletools, tempfile</code>
2. Read: <code>from collections import OrderedDict</code>
3. Read: <code>work = tempfile.mkdtemp()</code>
4. Read: <code>p = os.path.join(work, name); open(p, &quot;wb&quot;).write(data); return p</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, json, os, pickle, pickletools, tempfile
```
<details><summary>Check the blanks</summary><code>hashlib</code></details>

### Scanning and signing artifacts in CI (not run here)
Written from the tools' documentation; install names, flags and workflow syntax change, so check current docs. Commit hashes and model paths are placeholders.
```bash
# Convert a trusted checkpoint to safetensors and scan third-party artifacts before use
pip install safetensors modelscan
modelscan -p ./downloaded-model/                       # reports unsafe serialisation in model files

# Record and verify hashes, then sign the release artifact with Sigstore
sha256sum model.safetensors > model.safetensors.sha256
sha256sum -c model.safetensors.sha256
cosign sign-blob --yes model.safetensors --bundle model.sigstore.json
cosign verify-blob model.safetensors --bundle model.sigstore.json \
  --certificate-identity "<your-ci-identity>" --certificate-oidc-issuer "<your-issuer>"
```
```yaml
# .github/workflows/ai-supply-chain.yml : block unverified or unsafe artifacts
name: ai-supply-chain
on: { pull_request: { paths: ["models/**", "data/**", "prompts/**", "aibom.json"] } }
permissions: { contents: read }
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<pinned-commit-sha>
      - run: pip install modelscan
      - run: modelscan -p models/
      - run: python tools/verify_aibom.py aibom.json        # recompute hashes and fail on any mismatch
```

**Predict first.** What is the goal of this example: Scanning and signing artifacts in CI (not run here)? <details><summary>Check your prediction</summary>Written from the tools&#x27; documentation; install names, flags and workflow syntax change, so check current docs. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>pip install safetensors modelscan</code>
2. Read: <code>modelscan -p ./downloaded-model/                       # reports un...</code>
3. Read: <code>sha256sum model.safetensors &gt; model.safetensors.sha256</code>
4. Read: <code>sha256sum -c model.safetensors.sha256</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
pip install ___ modelscan
```
<details><summary>Check the blanks</summary><code>safetensors</code></details>

## Try it
### Lab 1: Threat model a real system
Goal: write one you can defend.
1. Draw the data flow of an AI feature you built, marking trust boundaries.
2. List at least 12 threats with impact, controls and owners.

**Verify:** every impact 4 or 5 threat has a preventive and a detective control.

### Lab 2: Robustness curve
Goal: measure fragility.
1. Choose a perturbation budget a realistic attacker could use against your model.
2. Plot accuracy against budget for random and worst-case perturbations, then harden and replot.

**Verify:** you can state the accuracy at your budget before and after hardening and the clean-accuracy cost.

### Lab 3: Poison and defend
Goal: understand data integrity.
1. Flip labels in a controlled way on a toy dataset you own and measure the damage.
2. Add provenance fields and a reference-set filter.

**Verify:** you can show which rows the filter removed and what accuracy it recovered.

### Lab 4: Privacy audit
Goal: quantify leakage.
1. Train an overfit and a regularised model on the same data and compute membership-inference AUC on held-out data.
2. Add output rounding or noise and re-measure.

**Verify:** a short report with AUC before and after and your chosen release threshold.

### Lab 5: Probing monitor
Goal: detect misuse of a model API.
1. Log per-client query features for your lab API.
2. Write an alert for high-rate, high-coverage clients and test it against a simulated sweep and a legitimate batch job.

**Verify:** the sweep alerts and the batch job does not.

### Lab 6: Tabletop exercise
Goal: rehearse a response.
1. Write a one-page playbook for "our model is leaking customer data in answers".
2. Run it with two teammates in 45 minutes, noting delays and unclear owners.

**Verify:** you have a list of fixes to the playbook, a kill switch you tested and a named owner for each step.

## Common mistakes
- **Threat modelling only the prompt** — the data, model and pipeline go unprotected → model the whole system.
- **Assuming a model is robust because it scores well** — accuracy on clean data says nothing about perturbations → measure against a realistic budget.
- **Trusting any data source** — poison enters through feedback and scraped data → provenance, validation and reviewed feedback.
- **Releasing an overfit model trained on sensitive records** — membership leakage → audit and regularise first.
- **Treating epsilon as a technical detail** — it is a policy choice with cost → document and approve it.
- **Rate-limiting only by request count** — extraction hides in normal volume → watch behaviour over time.
- **No inventory of AI components** — you cannot answer "are we affected" → keep an AI-BOM.
- **Red-teaming without authorisation** — legal and operational risk → written scope and rules of engagement.

## Security notes
- **Authorisation first** — test only systems and data you own or have written permission to test; the experiments here use toy models you train yourself.
- **Test data hygiene** — never use real customer or patient data in demos or shared notebooks; synthesise or anonymise it.
- **Artifact trust** — verify hashes and signatures, prefer safe formats, never run untrusted model code, and inspect pickles with an import allow-list before they are ever loaded.
- **Logs are sensitive** — traces and probing alerts contain prompts and personal data; restrict access, redact and limit retention.
- **Defensive disclosure** — report vulnerabilities in third-party models or tools to their maintainers privately and give them time to fix.
- **Kill switches** — keep a tested way to disable a model, tool or feature quickly; an untested one fails when needed.

## Interview questions
**Q:** How would you threat-model an AI system?
**A:** I draw the whole flow including data, labels, pipelines, model artifacts, prompts, vector stores and tools, mark trust boundaries, list threats with STRIDE, MITRE ATLAS and the OWASP LLM Top 10, rate impact and likelihood, assign preventive and detective controls and owners, and revisit it when anything changes.

**Q:** Explain evasion, poisoning and model extraction.
**A:** Evasion manipulates inputs at inference time to change the output; poisoning corrupts training data or labels, sometimes with a hidden backdoor trigger; extraction copies a model's behaviour through many queries. Each has different controls: robustness testing and input validation, data provenance and validation, and quotas and behaviour monitoring.

**Q:** How do you test whether a model leaks training data?
**A:** I run a membership-inference audit on held-out data, comparing the model's confidence on members and non-members and reporting the attack AUC, and test generative models for memorised strings. I reduce overfitting, deduplicate, minimise sensitive fields, limit output detail and consider differential privacy.

**Q:** What is differential privacy and what does epsilon mean?
**A:** It guarantees that one person's presence changes the output distribution only slightly. Epsilon is the privacy budget: smaller means stronger privacy and more noise. Budgets compose across queries, so an accountant must enforce a total, and the chosen epsilon is a documented policy decision.

**Q:** How do you protect an AI supply chain?
**A:** Keep an AI bill of materials with sources, versions, licences and hashes, pin and verify artifacts and signatures, prefer safetensors, scan files, avoid unreviewed remote code and gate deployment in CI so unverified artifacts cannot ship.

**Q:** How would you detect model extraction?
**A:** Authenticate and meter every client, then monitor per-client features over time: query rate, coverage of the input space, near-duplicate sweeps and boundary probing, compare with the population, and respond with throttling or verification while tuning for legitimate batch users.

**Q:** What belongs in an AI incident response plan?
**A:** Scenarios such as harmful output, injection data theft, poisoned data and leaked keys; roles and escalation; kill switches and rollback; evidence preservation with privacy care; communication and regulatory notification; and tabletop drills that update the plan.

**Q:** What is the NIST AI RMF?
**A:** A voluntary framework organised into Govern, Map, Measure and Manage: set policies and accountability, understand context and risks, test and measure, then prioritise, respond and monitor. I use it to structure governance and evidence.

**Q:** What is prompt injection and why can it not be filtered away?
**A:** Untrusted text is read by the model as if it were instructions. Because instructions and data share the same channel, I limit what the model can access and do, and treat outputs as untrusted too.

**Q:** What is data poisoning?
**A:** An attacker corrupts training or retrieval data so the model learns or repeats wrong behaviour. I control data sources, validate and monitor changes.

**Q:** Why are model files a supply-chain risk?
**A:** Some formats, such as Python pickle, can run code when loaded. I prefer safe formats, verify sources and hashes and load unknown files in isolation.

**Q:** How can a model leak private data?
**A:** By memorising training records, which can be exposed through extraction or membership inference. Mitigations include removing sensitive data, regularisation, differential privacy and output controls.

## Quiz
### What does a membership-inference attack try to determine?
- [ ] The model's file size
- [x] Whether a given record was in the training data
- [ ] The GPU model
- [ ] The tokenizer version
> It exploits differences in confidence between members and non-members.

### Which is an inference-time integrity attack?
- [ ] Model extraction
- [x] Evasion
- [ ] Dataset licensing
- [ ] GPU overheating
> Evasion perturbs inputs at inference time.

### What is a backdoor in an ML model?
- [ ] A secret admin page
- [x] A hidden trigger that causes a chosen output
- [ ] A slow code path
- [ ] A backup copy
> Backdoors are usually planted by poisoning.

### What is the most common root cause of membership leakage?
- [ ] Too much regularisation
- [x] Overfitting and memorisation
- [ ] Short prompts
- [ ] Small batch sizes
> Regularisation, deduplication and minimisation help.

### What does a smaller epsilon mean in differential privacy?
- [ ] Weaker privacy and less noise
- [x] Stronger privacy and more noise
- [ ] No privacy
- [ ] Faster training
> It is a budget that composes across queries.

### Why watch client behaviour over time to catch extraction?
- [ ] Single queries are always malicious
- [x] Extraction shows up as high-volume systematic coverage, not as one odd request
- [ ] Time stamps are encrypted
- [ ] It replaces authentication
> Combine rate and coverage features.

### What does an AI-BOM help you do?
- [ ] Speed up inference
- [x] Trace every model, dataset, package and prompt so you can verify and answer "are we affected"
- [ ] Generate training data
- [ ] Remove the need for testing
> Include hashes, sources, licences and owners.

### Why are pickle-based model files risky?
- [ ] They are too small
- [x] Opening them can execute code
- [ ] They cannot hold weights
- [ ] They are always encrypted
> Prefer safetensors and inspect imports.

### Which NIST AI RMF function covers policies, roles and culture?
- [ ] Map
- [x] Govern
- [ ] Measure
- [ ] Manage
> Map, Measure and Manage follow.

### What must a red-team engagement have before testing starts?
- [ ] A public announcement
- [x] Written authorisation, scope and rules of engagement
- [ ] A new model
- [ ] A GPU
> Test only what you own or are authorised to test.

### Recall (Security Foundations): what is defence in depth?
- [x] Layered independent controls
- [ ] One strong control
- [ ] No controls
- [ ] Only logging
> Layers cover each other.

### Recall (LLM Security): what is prompt injection?
- [x] Hidden instructions in text
- [ ] A GPU bug
- [ ] A DNS error
- [ ] A disk fault
> It tricks the model.

### Recall (Supply Chain): what does an SBOM list?
- [x] Components
- [ ] People
- [ ] Costs
- [ ] Servers
> It lists components.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Threat model | Whole system: data, labels, pipelines, model, prompts, stores, tools; coverage check |
| Attack families | Integrity (evasion, poisoning, backdoor, injection), availability, privacy (inference, inversion, extraction) |
| Evasion | Define attacker budget; measure accuracy versus budget; harden and retest |
| Poisoning | Provenance, validation, trusted reference set, reviewed feedback, canaries |
| Privacy | Fix overfitting, dedupe, minimise, limit output detail, audit AUC, consider DP |
| Extraction | Auth, quotas, less output detail, behaviour monitoring, graduated response |
| Supply chain | AI-BOM, hashes, signatures, safe formats, scan, CI gate |
| Mapping | OWASP LLM01 to LLM10 as a design-review checklist |
| Red team | Scope, authorisation, mixed skills, regression tests |
| Governance | Inventory, owners, risk class, approvals, NIST AI RMF, legal review |

## Go deeper
- [DevSecOps Pipeline](#devsecops), [Software Supply Chain Security](#supply-chain), [LLM & AI Application Security](#llm-security) and [AI-Native DevSecOps](#ai-native-devsecops) (pipeline and LLM security), [Data Engineering for AI](#ai-data-engineering), [RAG Systems](#rag-systems) and [AI Agents](#ai-agents) (RAG and agent risks), [AI Backend and APIs](#ai-backend-apis), [MLOps and LLMOps](#mlops-llmops), [AI Infrastructure](#ai-infrastructure).
- NIST AI 100-2, Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations: https://csrc.nist.gov/pubs/ai/100/2/e2025/final
- MITRE ATLAS (tactics, techniques and case studies): https://atlas.mitre.org
- NIST AI Risk Management Framework (AI RMF 1.0): https://www.nist.gov/itl/ai-risk-management-framework
- OWASP Top 10 for LLM Applications (2025): https://genai.owasp.org
- Dwork and Roth, The Algorithmic Foundations of Differential Privacy; Shokri et al., Membership Inference Attacks Against Machine Learning Models.
- Sigstore, SPDX and CycloneDX documentation for signing and bills of materials; Nigeria Data Protection Act 2023.
