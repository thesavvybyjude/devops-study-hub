---
id: incident-compliance
title: Incident Response & Compliance as Code
group: DevSecOps Track
order: 38
level: advanced
time: 10h
summary: How to handle a security incident calmly like a real SOC, then turn audit and privacy duties into automated checks and evidence that your pipeline produces by itself.
clear: true
---
## Overview
Sooner or later something goes wrong: a token leaks, a bucket is opened to the world, a pod starts doing things nobody asked for. **Incident response (IR)** is the practised routine for that moment: confirm what happened, stop the damage, keep the evidence, repair the system and learn from it. This lesson follows the NIST incident lifecycle and shows how a SOC (security operations centre) runs it with roles, severity levels, runbooks and a written timeline.

The second half covers **compliance as code**. Auditors for SOC 2 and ISO 27001 ask the same question over and over: "show me proof that the control worked on this date". Collecting screenshots by hand once a year is slow and easy to fake by accident. If the pipeline already scans, reviews, approves and logs every change, it can also save that proof automatically, map it to control IDs and fail the build when a policy is broken. You will also learn the basics of two privacy laws that shape incident work: Nigeria's NDPA 2023 and the EU's GDPR, including the 72-hour breach clock.

In the DevSecOps pipeline this topic sits on the **Run and Learn** side of the loop: detection and logging feed the response, the postmortem feeds new gates back to Plan, Code and Build, and compliance evidence is a by-product of every stage. After this lesson you can run a leaked-token tabletop, build an evidence folder and timeline, contain a problem in AWS and Kubernetes without destroying clues, write a blameless postmortem, write a control map, add a policy check to CI and explain what the NDPA and GDPR ask of you. Everything is defensive and uses free tools on Ubuntu (a local kind cluster, Gitleaks, Trivy, Conftest, GitHub Actions free tier). Cloud commands are shown for reading; run them only in an account you own, and mind the costs.

**You will be able to:**
- Tell events from incidents and follow the NIST lifecycle.
- Run an incident with roles, evidence and a timeline, and contain it in cloud and Kubernetes.
- Eradicate, recover and write a blameless postmortem.
- Explain SOC 2, ISO 27001, NDPA and GDPR basics and the breach clock.

**Before you start:** You know incident basics ([SRE](#sre)), runtime detection ([Runtime Security and SOC](#runtime-soc)) and secrets rotation ([Secrets Management](#secrets-mgmt)).

## Why it matters
**Before:** a secret leaks and nobody knows who is in charge. Five people change things at once, logs get overwritten, the compromised server is rebooted (the memory evidence vanishes), nobody writes down what happened when, and the customer hears about it from Twitter. Months later an auditor asks for proof of access reviews and the team spends three weeks taking screenshots. The same incident then happens again because "we fixed it" was never written down.

**After:** an alert opens a ticket from a template, one person is incident commander, the first action (revoke the credential) happens in minutes, evidence is hashed and stored read-only, a UTC timeline writes itself from logs, and a blameless review adds a pipeline gate so the same shortcut cannot return. Audit evidence is saved on every pipeline run, so the audit becomes an export, not a project.

**Real-world example:** in a well-known class of incident, an engineer under outage pressure adds a debug step that runs `curl -v` with a bearer token and uploads the log as a CI artifact. The pipeline goes green and the outage ends, but anyone with repo access can now download the production token. A team with a rehearsed runbook revokes the token first, deletes the artifact, reads the API audit log for use of that token, rotates, writes the timeline and adds a rule that raw logs are never uploaded. The lesson of that series: healthy systems can still be insecure systems, and incidents wear down security controls because people are under pressure. The same chain of events, in a regulated fintech, also starts a legal clock for notifying a regulator.

## Diagram
```mermaid
flowchart LR
    A[Prepare: runbooks and drills] --> B[Detect: alert or report]
    B --> C[Triage: severity and commander]
    C --> D[Contain: stop the spread]
    D --> E[Eradicate: remove root cause]
    E --> F[Recover: restore and watch]
    F --> G[Postmortem: blameless review]
    G --> A
    C --> H[Evidence and UTC timeline]
    D --> H
    H --> G
    C --> I{Personal data at risk}
    I -->|yes| J[Notify regulator within 72h]
    G --> K[Compliance evidence and new gates]
```

## Core concepts
### Events, severity and the NIST lifecycle
An **event** is anything that happens (a login, a deploy). An **alert** is an event a tool thinks is interesting. An **incident** is an event, or chain of events, that harms or threatens confidentiality, integrity or availability. Most alerts are false positives; confirming that an alert is a real incident is the first job of triage.

Analogy: a smoke detector beeping is an alert; a fire in the kitchen is an incident. You do not call the fire brigade for burnt toast, but you do check.

Give every incident a **severity** so people know how loud to be. A simple scale: SEV1 customer data or production is actively at risk (all hands, page the commander, think about legal), SEV2 serious but contained or limited (same day), SEV3 minor or a near miss (next working day). Write the scale down before you need it, because nobody argues well at 3 a.m.

The reference model is NIST SP 800-61. The long-standing version has four phases: **Preparation**; **Detection and analysis**; **Containment, eradication and recovery**; **Post-incident activity**. Many SOCs and the Security+ exam use the seven-step version: preparation, identification, containment, eradication, recovery, lessons learned (with analysis between identification and containment). The 2025 revision of 800-61 maps the same ideas onto the CSF 2.0 functions (Govern, Identify, Protect, Detect, Respond, Recover), so response is treated as one part of a continuous risk programme, not a separate emergency department.

Two rules that save careers: phases overlap and loop (you often learn something during recovery that sends you back to containment), and **preparation is the phase you control**. Roles, contact lists, access, logging and drills are all decided before the incident.

<!-- simple: An event is anything that happens. An incident is an event that causes harm or threatens it. -->
<!-- deep: Severity levels and the NIST phases: prepare, detect and analyse, contain, eradicate and recover, learn. -->

### Running it like a real SOC
A SOC works by roles, not heroes. The **incident commander (IC)** decides and keeps order; the **ops lead** does hands-on containment; the **scribe** writes the timeline in real time; the **comms lead** talks to management, customers and regulators; legal or a data protection officer joins when personal data is involved. In a small team one person wears several hats, but the roles are still named out loud ("I am IC, you are scribe").

Practical habits: one ticket and one chat channel per incident, a **runbook** per common alert (what to check, what to do, who approves), a **war-room rule** that only the IC gives orders, handovers every few hours so people sleep, and a "freeze" on unrelated deploys. Metrics a SOC watches: **MTTD** (time to detect) and **MTTR** (time to recover).

<!-- simple: A SOC works by roles, not heroes. -->
<!-- deep: Incident commander, communications, technical lead and scribe share the work. -->

### Evidence and the timeline
Evidence is anything that shows what happened: logs, cloud audit events, a disk or memory image, a CI run, a copy of a malicious file. Collect in order of **volatility**, most fragile first: memory and running processes, then temp files and swap, then disk, then remote logs and monitoring data, then backups. Do not reboot a suspect machine just to "clean it"; you lose memory evidence.

Protect integrity: copy, never work on the original, record a **SHA-256 hash** of each item (MD5 and SHA-1 have known collisions), store copies read-only, and keep a **chain of custody** note of who collected what, when, and where it went. Then build one **timeline in UTC** with the source of every line. A good timeline separates facts ("14:02 token used from a new IP, source: CloudTrail") from guesses ("probably the intern", which does not belong there).

<!-- simple: Evidence is whatever shows what happened. Build a timeline from it. -->
<!-- deep: Logs, audit events and snapshots, with timestamps in UTC and preserved copies. -->

### The leaked-token tabletop
A **tabletop exercise** is a discussion drill: the facilitator reads a scenario in stages and the team says what it would do, without touching production. The classic first scenario is a leaked token: a CI log or artifact contains a production API token. The questions at each stage are the real work.

Stage 1: who confirms it is real and how? Stage 2: what is the **first** action? (Answer: make the token useless: revoke or rotate it. Investigation can happen after, because the token stays dangerous every minute it is valid.) Stage 3: how do you learn whether it was used? (The API's own audit log filtered by that token or key ID.) Stage 4: what else can the token reach? (Blast radius: cloud roles, Kubernetes, other repos.) Stage 5: who must be told, and by when? Stage 6: what control would have prevented it? Writing the answers down turns a drill into a runbook.

<!-- simple: A tabletop is a talk-through drill with a made-up scenario. -->
<!-- deep: A leaked-token scenario tests decisions, roles and gaps without touching systems. -->

### Containment in the cloud
Containment has two goals: stop the damage and **keep the evidence**. Isolate; do not delete. In AWS the usual moves are: deactivate or rotate the exposed access key; block old sessions of a role with a deny policy based on token issue time; replace the security groups of a suspect instance with a "quarantine" group that allows nothing; take a snapshot of its disk; and protect logs (CloudTrail log file validation, a separate logging account with write-once storage). Prefer short-lived credentials so a leaked one expires on its own.

Short-term containment (hours) buys time; long-term containment (days) is the temporary fix while you rebuild properly. Keep a list of every change you made during containment so you can undo or formalise it afterwards.

<!-- simple: Containment stops the damage and keeps the evidence. -->
<!-- deep: Isolate instead of deleting; disable keys, restrict network and snapshot disks. -->

### Containment in Kubernetes
Pods are meant to be disposable, which is exactly why you must be careful: deleting a suspect pod destroys its filesystem and memory. The safer pattern is: **remove it from traffic without killing it**. Change the pod's labels so the Service and ReplicaSet no longer select it (the ReplicaSet starts a clean replacement); apply a **NetworkPolicy** that denies all traffic for the quarantine label; **cordon** the node so nothing new lands on it; save `kubectl logs` (add `--previous` if a container restarted) and events; then investigate or snapshot. If the credential came from a ServiceAccount, remove or rotate it and check its RBAC with `kubectl auth can-i`.

Remember a NetworkPolicy only works if your cluster network plugin enforces it. Check this before the incident, not during it.

<!-- simple: Pods are disposable, but deleting one destroys evidence. -->
<!-- deep: Cordon and isolate with network policy, label for quarantine and capture before removal. -->

### Eradication and recovery
**Eradication** removes the root cause, not just the symptom: rotate every credential the attacker could have seen, patch or remove the vulnerable component, delete persistence, and rebuild from a trusted image or from code, not from the compromised machine. **Recovery** brings services back in a controlled way: restore from known-good backups, redeploy through the pipeline, then watch closely (extra alerts, a heightened monitoring window) for repeat activity. Recovery is finished when you can prove the system is clean and the original hole is closed, not when the dashboard turns green.

<!-- simple: Eradication removes the cause, not the symptom. Recovery brings service back safely. -->
<!-- deep: Rotate every credential, rebuild from known-good images and monitor closely. -->

### Blameless postmortem
A blameless postmortem asks "how did our system make this easy?" instead of "who did it?". People who fear punishment hide mistakes, and hidden mistakes cannot be fixed. Complex failures are usually a **chain of small shortcuts**, so look for contributing factors, not one root cause.

A good document has: a summary in plain words, impact (who, how long, what data), the UTC timeline, what went well, what went badly, where luck helped, and **action items with an owner and a date**. Include near-misses too. An action item such as "be more careful" is useless; "add a pipeline check that fails on `upload-artifact` of `*.log` files, owner Amina, due Friday" is real.

<!-- simple: A blameless postmortem asks how the system made this easy. -->
<!-- deep: Timeline, impact, causes, what worked and owned actions. -->

### Compliance as code and policy checks
Compliance means proving that you follow rules: a customer contract, a standard such as SOC 2 or ISO 27001, or a law. **Compliance as code** means expressing the controls and the proof as files and automation instead of documents and screenshots. Four ideas: **controls as policy** (a rule in code that blocks bad changes), **evidence by pipeline** (each run saves reports, approvals and logs), **control mapping** (one table linking each technical check to the control IDs it supports), and **audit trails** (tamper-evident logs of who changed what).

Remember: compliance is not security. A company can pass an audit and still be breached. The goal is to do the security work properly and let the evidence fall out of it. Automation also does not remove the human controls (training, risk assessment, vendor reviews); it covers the repeatable technical ones.

A **policy check** is a small program that reads a config (Terraform plan, Kubernetes YAML, a repo setting) and says allow or deny. Tools: **Conftest** with Rego rules for any YAML or JSON, **Checkov** for Terraform and Kubernetes, **Kyverno** inside the cluster. Run them in CI (shift left) and in the cluster (the last gate), and start new policies in **audit mode** so you see what would break before enforcing.

A **control map** is a plain YAML or CSV file: control ID, what it requires, the technical check, where the evidence is stored. When an auditor asks about CC8.1 you point to one row and a folder of dated files. For an **audit trail**, use cloud audit logs (CloudTrail with log file validation), Git history with required reviews and signed commits, and protected pipeline logs. Store evidence where the people who produce it cannot edit it (a separate account or bucket with object lock), and remember the **separation of duties**: the person who writes a change should not be the only one who approves it.

<!-- simple: Compliance means proving you follow the rules. -->
<!-- deep: Policy and checks as code that produce evidence automatically. -->

### SOC 2 and ISO 27001 in plain words
**SOC 2** is an attestation report by an independent auditor (CPA firm) against the AICPA Trust Services Criteria. Security is required; Availability, Processing Integrity, Confidentiality and Privacy are optional. **Type 1** says controls were designed properly on one date; **Type 2** says they worked over a period (often 3 to 12 months), so it needs continuous evidence. Useful areas for engineers: CC6 (logical access), CC7 (system operations, monitoring and incident response) and CC8 (change management).

**ISO/IEC 27001** is a certifiable standard for an **ISMS** (information security management system). You scope the system, assess risks, pick controls from Annex A (the 2022 edition lists 93 in four themes: organizational, people, physical, technological), record choices in a **Statement of Applicability**, and are audited by a certification body, with yearly surveillance audits. Examples: A.5.24 to A.5.28 incident management and evidence, A.8.15 logging, A.8.32 change management.

<!-- simple: SOC 2 and ISO 27001 are ways to prove your security practice to others. -->
<!-- deep: SOC 2 is an auditor's attestation report; ISO 27001 certifies an information security management system. -->

### NDPA, GDPR and the breach clock
Both laws protect personal data and both need you to be able to detect and report breaches. **Nigeria's Data Protection Act 2023 (NDPA)** is enforced by the Nigeria Data Protection Commission (NDPC). **GDPR** applies to anyone handling data of people in the EU, wherever the company sits. Shared ideas: a **controller** decides why and how data is used, a **processor** handles it on the controller's behalf; you need a lawful basis, data minimisation, security measures, and records; people have rights (access, correction, deletion in certain cases); and risky processing needs an impact assessment (DPIA).

The clock matters for engineers: under both, a controller must tell the regulator about a breach that risks people's rights **within 72 hours of becoming aware**, and tell the affected people without undue delay when the risk is high. A processor must tell the controller promptly. GDPR fines can reach EUR 20 million or 4 percent of worldwide turnover; the NDPA sets its own penalties by company size. Treat this lesson as engineering context, not legal advice: confirm details with the current text and a lawyer or your data protection officer. Practical build habit: know where personal data lives, log access to it, and make "was personal data involved?" the second question in every incident.

<!-- simple: Data protection laws require protecting personal data and reporting breaches quickly. -->
<!-- deep: NDPA and GDPR have notification duties; check the exact deadlines with a lawyer. -->

### AI-native incident response
AI is useful in IR as an assistant, never as the decision maker. Good uses: summarising a long log, drafting the timeline from tagged notes, explaining an alert, suggesting queries, writing the first draft of a postmortem. Rules: **redact secrets and personal data** before pasting anything into a model, keep a human approval step for any action that changes systems (revoke, isolate, delete), log what the AI suggested and what the human chose, and treat model output as a hypothesis to verify against the logs.

You will also meet incidents **in** AI systems: a leaked LLM API key, an agent with too many permissions, or a prompt injection that made a tool call it should not have. The response is the same lifecycle: revoke the key, restrict the tool permissions, keep the conversation and tool-call logs as evidence, and add a guard. Defence means least privilege for agents, human approval for risky tool calls, and monitoring of unusual usage.

<!-- simple: AI can help with summaries and searches during an incident, but a person decides. -->
<!-- deep: Draft timelines and queries with AI; verify, and never paste secrets or personal data into tools. -->

### Build the timeline, and never open the strange file
After an incident, everybody asks the same thing: what happened, in what order? The answer is a **timeline**: one list, in one time zone, with the source of every line. **Digital forensics** is the careful work of building it so that others can check it.

- **Collect the short-lived things first:** memory and network connections, then disk, then logs that are stored elsewhere. This is the order of volatility.
- **Work on a copy.** Take a hash of the original and of the copy. The same hash means the same bytes.
- **Put everything in UTC.** Servers, laptops and cloud services often disagree about the time. Write down each clock's error instead of quietly correcting it.
- **Mark what you know and what you think.** "Login from 203.0.113.7 at 02:14" is a fact. "The attacker was in a hurry" is a story.

You will also find strange files. The rule is short: **do not open them**, not even to look. Take the file's hash and search for the **hash** on VirusTotal. That tells you if others have seen it, and it shares nothing. Do not upload the file itself unless your team agrees: everyone with an account there could download it, and it may contain your company's data. If it must be studied, that is **malware analysis**, done by trained people in an isolated machine with no network, never on your laptop.

<!-- simple: Put the photos in order before you tell the story. And if you find a parcel that ticks, read the label; do not open it. -->
<!-- deep: Attackers can change file times, so compare several sources: a file's own time, the log of the program that made it, and the central log server. Tools such as Plaso and Timesketch merge many sources into one timeline, and Volatility reads memory images. A gap in a log is itself an event: ask what stopped it. -->

## Commands and examples
### Incident ticket template
Create the same ticket every time, so nobody forgets a field while stressed.
```markdown
# INC-2026-001: <short title>
- Severity: SEV2           <!-- see the severity scale in the runbook -->
- Status: investigating    <!-- investigating, contained, recovering, closed -->
- Detected (UTC): 2026-12-05T14:02Z
- Commander: Amina     Scribe: Tunde     Comms: Chidi
- Personal data involved? unknown   <!-- starts the 72-hour clock if yes -->
- Systems and accounts affected:
- Actions taken (UTC, who, what):
- Evidence location and hashes:
- Next update due (UTC):
```

**Predict first.** Why does the ticket ask about personal data before you know the answer?

<details><summary>Check your prediction</summary>If the answer is yes, a legal clock starts, often 72 hours. Writing <code>unknown</code> reminds someone to find out quickly. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Severity and status come first, so a newcomer understands at once.
2. Commander, scribe and comms are three people, so the person fixing is not also writing updates.
3. Times are in UTC to match the logs.
4. The evidence line points to where the files and hashes are.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- Severity: SEV2           <!-- see the ___ scale in the runbook -->
```
<details><summary>Check the blanks</summary><code>severity</code></details>

### Create an evidence folder with hashes
Copy, never alter the original, and hash everything the moment you collect it.
```bash
INC=INC-2026-001
mkdir -p ~/ir/$INC/evidence && cd ~/ir/$INC/evidence    # one folder per incident
cp ~/Downloads/debug-logs.zip .                         # work on a copy of the suspect file
sha256sum * > ../hashes.sha256                          # record the hash of every item
chmod a-w * ../hashes.sha256                            # make the copies read-only
sha256sum -c ../hashes.sha256                           # later: prints OK for each file if unchanged
printf '%s collected debug-logs.zip from GitHub UI by Amina\n' "$(date -u +%FT%TZ)" >> ../custody.txt
```

**Predict first.** Next week someone asks whether the log was changed. Which command answers?

<details><summary>Check your prediction</summary><code>sha256sum -c ../hashes.sha256</code>. <code>OK</code> means the file is the same as on the day it was collected. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. One folder per incident keeps evidence apart.
2. <code>cp</code> works on a copy, and <code>sha256sum &#42;</code> records its fingerprint.
3. <code>chmod a-w</code> prevents accidental edits.
4. <code>custody.txt</code> records who collected what, from where and when.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mkdir -p ~/ir/$INC/evidence && cd ~/ir/$INC/evidence    # one ___ per incident
```
<details><summary>Check the blanks</summary><code>folder</code></details>

### Scan git history for a leaked secret
Find out whether and where a secret was committed, without printing the secret itself.
```bash
# Scan every commit, not just the current files
gitleaks detect --source . --redact --report-format json --report-path /tmp/leaks.json
echo "exit code: $?"                                   # 1 means leaks were found
# List only the facts for the timeline: rule, file, commit, date
jq -r '.[] | [.RuleID, .File, .Commit[0:8], .Date] | @tsv' /tmp/leaks.json
```

**Predict first.** The report shows a commit from March. The file was deleted in April. Is the secret safe now?

<details><summary>Check your prediction</summary>No. It is still in the history for anyone with a clone. Revoke it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>detect</code> reads every commit, and exit code 1 means something was found.
2. <code>--redact</code> hides the value, so the report can be shared.
3. <code>jq</code> pulls out the rule, file, commit and date for the timeline.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gitleaks ___ --source . --redact --report-format json --report-path /tmp/leaks.json
```
<details><summary>Check the blanks</summary><code>detect</code></details>

### Find and remove a leaked CI artifact
Containment for the debug-log leak: list artifacts, save the evidence, then delete.
```bash
gh api repos/OWNER/REPO/actions/artifacts --jq '.artifacts[] | [.id, .name, .created_at, .expired] | @tsv'
gh run download RUN_ID -n debug-logs -D ./evidence   # keep a copy first, as evidence
gh api -X DELETE repos/OWNER/REPO/actions/artifacts/ARTIFACT_ID   # remove public access to it
gh api -X DELETE repos/OWNER/REPO/actions/runs/RUN_ID/logs        # also delete the run logs if they hold the secret
# Remember: deleting is not enough. The token must still be revoked and rotated.
```

**Predict first.** Why download the artifact before deleting it?

<details><summary>Check your prediction</summary>It is evidence. You need it to know exactly what was exposed, and it cannot be recovered afterwards. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first call lists artifacts with their IDs and dates.
2. <code>gh run download</code> saves a copy to the evidence folder.
3. The two <code>DELETE</code> calls remove the artifact and the logs.
4. Someone may already have a copy, so the token must still be revoked.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gh run download ___ -n debug-logs -D ./evidence   # keep a copy first, as evidence
```
<details><summary>Check the blanks</summary><code>RUN_ID</code></details>

### Build a timeline from workflow runs
Collect UTC facts from the CI system into a sortable file.
```bash
gh api "repos/OWNER/REPO/actions/runs?per_page=50" \
  --jq '.workflow_runs[] | [.created_at, "ci-run", .id, .actor.login, .conclusion, .head_sha[0:8]] | @tsv' \
  | sort > timeline-ci.tsv          # ISO timestamps are in UTC, so sorting as text works
column -t -s$'\t' timeline-ci.tsv | head   # quick look; merge with other sources into timeline.md
```

**Predict first.** Why does plain <code>sort</code> put these lines in time order?

<details><summary>Check your prediction</summary>Each line starts with a UTC time written year first, so alphabetical order is also time order. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>gh api</code> asks for the last 50 runs.
2. <code>--jq</code> keeps six fields and joins them with tabs.
3. <code>.head&#95;sha&#91;0:8&#93;</code> shortens the commit so the table stays readable.
4. Add lines from other sources in the same format, then sort again.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
column -t -s$'\t' timeline-ci.tsv | ___   # quick look; merge with other sources into timeline.md
```
<details><summary>Check the blanks</summary><code>head</code></details>

### Check where a leaked AWS key was used
Read-only lookup in the cloud audit log (CloudTrail keeps 90 days of management events).
```bash
KEY=AKIAEXAMPLEEXAMPLE1                    # the key ID (not the secret) from the alert
aws cloudtrail lookup-events \
  --lookup-attributes AttributeKey=AccessKeyId,AttributeValue=$KEY \
  --max-results 50 \
  --query 'Events[].[EventTime,EventName,Username]' --output table
# Look for: unfamiliar source IPs, regions you never use, IAM or CloudTrail changes
```

**Predict first.** The table is empty. Does that prove the key was not used?

<details><summary>Check your prediction</summary>No. This lookup covers management events for the last 90 days in one region. Reads of objects in S3 are not included by default. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The search uses the key's ID, which is not secret.
2. <code>--query</code> keeps the time, the action and the user name.
3. Look for places and actions you do not recognise, above all changes to users or to logging.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
KEY=AKIAEXAMPLEEXAMPLE1                    # the key ID (not the secret) ___ the alert
```
<details><summary>Check the blanks</summary><code>from</code></details>

### Disable keys and revoke role sessions
Stop the leaked credential first; keep it (inactive) for the investigation, delete it later.
```bash
USER=ci-deployer
aws iam update-access-key --user-name $USER --access-key-id $KEY --status Inactive   # instantly useless
aws iam create-access-key --user-name $USER        # new key; store it in the secret manager, not in chat
aws iam list-access-keys --user-name $USER         # confirm one Inactive, one Active
# After the review is finished:
aws iam delete-access-key --user-name $USER --access-key-id $KEY
```

Temporary credentials from an assumed role keep working after you rotate keys, so cut them off by issue time.
```bash
NOW=$(date -u +%Y-%m-%dT%H:%M:%SZ)
cat > /tmp/revoke.json <<EOF
{"Version":"2012-10-17","Statement":[{
  "Effect":"Deny","Action":"*","Resource":"*",
  "Condition":{"DateLessThan":{"aws:TokenIssueTime":"$NOW"}}}]}
EOF
# Every session issued before now is denied; new legitimate sessions still work
aws iam put-role-policy --role-name ci-deploy-role --policy-name RevokeOlderSessions \
  --policy-document file:///tmp/revoke.json
```

**Predict first.** You disable the key. An attacker already has a temporary role session. Is it stopped?

<details><summary>Check your prediction</summary>Not by that. The deny policy does it: it blocks every session issued before now. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--status Inactive</code> stops the old key at once and can be undone.
2. The list should show one inactive key and one active.
3. <code>aws:TokenIssueTime</code> with <code>DateLessThan</code> matches older sessions, so new ones still work.
4. The heredoc is not quoted, so <code>$NOW</code> is replaced by the time.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws iam update-access-key --user-name $USER --access-key-id $KEY --status Inactive   # ___ useless
```
<details><summary>Check the blanks</summary><code>instantly</code></details>

### Quarantine a cloud instance and snapshot it
Isolate a suspect EC2 instance without powering it off, and keep a copy of its disk.
```bash
IID=i-0123456789abcdef0
# A pre-built security group with NO inbound and NO outbound rules (create it before incidents)
aws ec2 modify-instance-attribute --instance-id $IID --groups sg-0quarantine00000000
VOL=$(aws ec2 describe-instances --instance-ids $IID \
  --query 'Reservations[0].Instances[0].BlockDeviceMappings[0].Ebs.VolumeId' --output text)
aws ec2 create-snapshot --volume-id $VOL --description "INC-2026-001 evidence"  # disk copy for analysis
aws ec2 create-tags --resources $IID --tags Key=status,Value=quarantined Key=incident,Value=INC-2026-001
```

**Predict first.** Why change the security group and not shut the server down?

<details><summary>Check your prediction</summary>Shutting down loses what is in memory. An empty security group cuts new network traffic and keeps the machine running for study. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The quarantine group has no rules. Create it before you need it.
2. <code>describe-instances</code> finds the first disk, and <code>create-snapshot</code> copies it. Repeat for any other disks.
3. Connections already open may continue for a while, so check.
4. Tags stop a colleague from "fixing" the machine.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws ec2 create-snapshot --volume-id $VOL --description "INC-2026-001 evidence"  # disk ___ for analysis
```
<details><summary>Check the blanks</summary><code>copy</code></details>

### Local Kubernetes drill cluster
Practise containment safely on your own laptop with kind (Docker required).
```bash
kind create cluster --name ir-drill                # a one-node cluster, about 1 GB of RAM
kubectl create deployment web --image=nginx:1.27 --replicas=2
kubectl expose deployment web --port=80            # a Service that selects pods with app=web
kubectl get pods -l app=web -o wide                # note the two pod names
kubectl get endpoints web                          # two pod IPs are behind the Service
```

**Predict first.** How many addresses should <code>kubectl get endpoints web</code> show?

<details><summary>Check your prediction</summary>Two, one for each pod, once both are ready. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>kind create cluster</code> gives you a cluster that is safe to break.
2. The Deployment runs two pods with the label <code>app=web</code>.
3. <code>expose</code> creates a Service that finds pods by that label.
4. Write down the pod names, because the next example removes one from service.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kind ___ cluster --name ir-drill                # a one-node cluster, about 1 GB of RAM
```
<details><summary>Check the blanks</summary><code>create</code></details>

### Isolate a suspect pod
Take one pod out of traffic without deleting it, and let the ReplicaSet start a clean one.
```bash
POD=$(kubectl get pods -l app=web -o name | head -1)
kubectl label $POD app- quarantine=INC-2026-001 --overwrite   # app- removes the label the Service selects
kubectl get endpoints web                                     # the suspect pod IP is gone from the Service
kubectl get pods -L app,quarantine                            # a replacement pod appears; the suspect stays running
mkdir -p evidence && kubectl logs $POD --all-containers > evidence/pod.log   # add --previous only if a container restarted
kubectl get events --sort-by=.lastTimestamp > evidence/events.txt
```

**Predict first.** After the label is removed, how many <code>web</code> pods are running?

<details><summary>Check your prediction</summary>Three. The Deployment sees only one matching pod and starts another, while the suspect keeps running outside the Service. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>app-</code> with a minus removes the label.
2. The endpoints list loses the suspect's address, so users no longer reach it.
3. <code>-L app,quarantine</code> shows both labels as columns.
4. Logs and events are saved to files before anything else is done to the pod.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ $POD app- quarantine=INC-2026-001 --overwrite   # app- removes the label the Service selects
```
<details><summary>Check the blanks</summary><code>label</code></details>

### NetworkPolicy to quarantine by label
Cut all traffic in and out of any pod carrying the quarantine label (needs a CNI that enforces policies).
```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: quarantine-deny-all
spec:
  podSelector:
    matchLabels:
      quarantine: INC-2026-001     # applies only to pods you labelled
  policyTypes: [Ingress, Egress]   # listing both types with no rules means: deny everything
```

**Predict first.** This policy is applied, and no pod has the label. What is blocked?

<details><summary>Check your prediction</summary>Nothing. It waits. Adding the label to a pod isolates it straight away. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>matchLabels</code> ties the policy to one incident number.
2. Listing both types with no rules means nothing in and nothing out.
3. DNS is blocked too, since it is outgoing traffic.
4. It needs a network plugin that enforces policies.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
quarantine: INC-2026-001     # applies ___ to pods you labelled
```
<details><summary>Check the blanks</summary><code>only</code></details>

### Check what a ServiceAccount can do
Measure the blast radius of a leaked Kubernetes credential, then cut it down.
```bash
SA=system:serviceaccount:default:cicd-deployer
kubectl auth can-i --list --as=$SA                  # everything this identity is allowed to do
kubectl auth can-i get secrets --as=$SA -n default  # the question that matters most: yes or no
kubectl get rolebindings,clusterrolebindings -A -o wide | grep cicd-deployer  # who grants the power
kubectl delete clusterrolebinding cicd-deployer-admin   # remove cluster-wide power; re-add a namespaced Role later
```

**Predict first.** <code>can-i get secrets</code> answers yes for the deployer. What does that mean after a leak?

<details><summary>Check your prediction</summary>Every secret it could read may have been read. Plan to rotate them all, not just the leaked token. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--list --as</code> shows everything this account can do.
2. The bindings list shows where the power comes from.
3. Deleting the cluster-wide binding removes it at once. The deployer stops working until you give it a smaller role.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ can-i get secrets --as=$SA -n default  # the question that matters most: yes or no
```
<details><summary>Check the blanks</summary><code>auth</code></details>

### Postmortem template
Write it within a few days while memory is fresh; share it widely.
```markdown
# Postmortem: INC-2026-001, leaked token in CI artifact
**Status:** draft   **Authors:** Amina, Tunde   **Review date:** 2026-12-09
## Summary          (3 plain sentences: what, how long, what impact)
## Impact           (users, data, money, duration; was personal data involved?)
## Timeline (UTC)   (time, event, source of evidence)
## What went well   (detection speed, runbook, teamwork)
## What went badly  (what slowed us or widened the damage)
## Where we got lucky
## Contributing factors  (system and process, never a person's name)
## Action items
| # | Action | Owner | Due | Type |
|---|--------|-------|-----|------|
| 1 | Fail CI on upload-artifact of *.log | Amina | 2026-12-12 | prevent |
```

**Predict first.** Where in this template would "Chidi pushed the wrong file" go?

<details><summary>Check your prediction</summary>Nowhere in that form. Write what allowed it, for example "nothing stopped log files being uploaded". The template asks for causes in the system. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The summary is three sentences, for people who read nothing else.
2. Every timeline line names its source.
3. "Where we got lucky" finds problems that did no harm this time.
4. The action has an owner, a date and a type, and it changes the system.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
**Status:** draft   **Authors:** ___, Tunde   **Review date:** 2026-12-09
```
<details><summary>Check the blanks</summary><code>Amina</code></details>

### Control map as code
Link each real technical check to the control IDs it supports, in a file you keep in Git.
```yaml
# controls.yaml, reviewed like code; IDs checked against your own scoping
- id: CHG-01
  title: Production changes are reviewed before merge
  soc2: [CC8.1]
  iso27001: [A.8.32]
  check: "gh api repos/OWNER/REPO/branches/main/protection"   # required reviews enabled
  evidence: evidence/branch-protection.json
  frequency: every pipeline run
- id: VUL-01
  title: Images are scanned and critical findings block release
  soc2: [CC7.1]
  iso27001: [A.8.8]
  check: "trivy image --exit-code 1 --severity CRITICAL"
  evidence: evidence/trivy.json
  frequency: every build
- id: LOG-01
  title: Audit logging is on and tamper-evident
  soc2: [CC7.2]
  iso27001: [A.8.15]
  check: "aws cloudtrail validate-logs"
  evidence: evidence/cloudtrail-validation.txt
  frequency: weekly
```

**Predict first.** An auditor asks how you know production changes are reviewed. What do you show?

<details><summary>Check your prediction</summary>The <code>CHG-01</code> entry: the command that checks it, the evidence file it makes and how often it runs. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Each control has your own ID and maps to SOC 2 and ISO 27001 numbers.
2. One control can answer several standards.
3. <code>check</code> is a command and not a promise.
4. Confirm the mapped numbers against your own audit scope.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
title: Production ___ are reviewed before merge
```
<details><summary>Check the blanks</summary><code>changes</code></details>

### Collect compliance evidence in a pipeline
A scheduled workflow that saves dated proof, with a hash manifest, as a by-product.
```yaml
name: compliance-evidence
on:
  schedule: [{cron: "0 5 * * 1"}]     # every Monday 05:00 UTC
  workflow_dispatch: {}
permissions:
  contents: read                      # least privilege for the default token
jobs:
  collect:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Branch protection snapshot
        env:
          GH_TOKEN: ${{ secrets.AUDIT_READ_TOKEN }}   # fine-grained, read-only; the default token cannot read this
        run: |
          mkdir evidence
          gh api repos/${{ github.repository }}/branches/main/protection > evidence/branch-protection.json
      - name: Dependency and config scan reports
        uses: aquasecurity/trivy-action@0.28.0   # pin to a release you have reviewed
        with:
          scan-type: fs
          format: json
          output: evidence/trivy-fs.json
          severity: CRITICAL,HIGH
      - name: Hash manifest
        run: |
          date -u +%FT%TZ > evidence/collected-at.txt
          sha256sum evidence/* > evidence/MANIFEST.sha256
      - uses: actions/upload-artifact@v4
        with:
          name: evidence-${{ github.run_id }}
          path: evidence/
          retention-days: 90          # also copy to write-once storage for long audit periods
```

**Predict first.** Why hash the files at the end?

<details><summary>Check your prediction</summary>The list of hashes lets anyone check later that the evidence was not changed after it was collected. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The job runs every Monday, so there is evidence for the whole period and not only for audit week.
2. A separate read-only token is used, because the default one cannot read branch protection.
3. The collection time is written to a file.
4. Artifacts are kept for 90 days, so copy them somewhere permanent for longer audits.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
contents: read                      # ___ privilege for the default token
```
<details><summary>Check the blanks</summary><code>least</code></details>

### Policy checks with Conftest and Checkov
Fail CI when a Kubernetes Deployment breaks a rule your control map promises.
```bash
mkdir -p policy && cat > policy/k8s.rego <<'EOF'
package main
import rego.v1

# Control CHG-02: every workload names an owner (audit and incident contact)
deny contains msg if {
  input.kind == "Deployment"
  not input.metadata.labels.owner
  msg := sprintf("Deployment %s has no owner label", [input.metadata.name])
}

# Control HRD-01: no privileged containers
deny contains msg if {
  input.kind == "Deployment"
  some c in input.spec.template.spec.containers
  c.securityContext.privileged == true
  msg := sprintf("container %s is privileged", [c.name])
}
EOF
conftest test deployment.yaml -p policy/     # exit code 1 and a message on violation; use in CI
```

Checkov prints control IDs, so its report doubles as evidence for storage and logging controls.
```bash
pip install --user checkov                       # free, runs locally
checkov -d infra/ --framework terraform \
  --check CKV_AWS_18,CKV_AWS_21,CKV_AWS_145 \
  --output json --output-file-path evidence/    # checks: S3 access logging, versioning, KMS encryption
echo "exit: $?"                                  # non-zero fails the pipeline step
```

**Predict first.** A Deployment has no <code>owner</code> label and is not privileged. How many messages appear?

<details><summary>Check your prediction</summary>One, <code>Deployment &lt;name&gt; has no owner label</code>, and the exit code is 1. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Each <code>deny</code> rule fires only when all its lines are true.
2. <code>not input.metadata.labels.owner</code> is true when the label is missing.
3. <code>some c in</code> checks every container.
4. Checkov then checks three settings on Terraform buckets: logging, versioning and encryption.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
package ___
```
<details><summary>Check the blanks</summary><code>main</code></details>

### Kyverno policy in audit mode
Watch what would be blocked in the cluster before you turn enforcement on.
```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-owner-label
spec:
  rules:
    - name: check-owner
      match:
        any:
          - resources:
              kinds: [Deployment]
      validate:
        failureAction: Audit            # report only; change to Enforce when the report is clean (Kyverno 1.13+)
        message: "Deployments must have an owner label."
        pattern:
          metadata:
            labels:
              owner: "?*"               # any non-empty value
# Review results with: kubectl get policyreport -A
```

**Predict first.** A Deployment has the label <code>owner: &quot;&quot;</code>. Does it pass?

<details><summary>Check your prediction</summary>No. <code>?&#42;</code> needs at least one character, so an empty value is a violation. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>match</code> picks Deployments only.
2. <code>Audit</code> records the problem and lets the Deployment through.
3. <code>policyreport</code> lists what would be blocked, so you can fix those before changing to <code>Enforce</code>.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
failureAction: Audit            # ___ only; change to Enforce when the report is clean (Kyverno 1.13+)
```
<details><summary>Check the blanks</summary><code>report</code></details>

### Tamper-evident audit trail with CloudTrail
Create a multi-region trail with log file validation, then prove the logs were not edited.
```bash
aws cloudtrail create-trail --name org-trail --s3-bucket-name my-audit-logs-bucket \
  --is-multi-region-trail --enable-log-file-validation   # digest files signed by AWS
aws cloudtrail start-logging --name org-trail
# Later, for the auditor: checks the signed digests against the stored logs
aws cloudtrail validate-logs --trail-arn arn:aws:cloudtrail:us-east-1:111122223333:trail/org-trail \
  --start-time 2026-11-01T00:00:00Z
# Keep the bucket in a separate account, with versioning and S3 Object Lock, and no delete permission for engineers
```

**Predict first.** An attacker with bucket access edits an old log file. How would you find out?

<details><summary>Check your prediction</summary><code>validate-logs</code> compares the files with signed digests and reports the one that does not match. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--is-multi-region-trail</code> covers every region, including ones you never use.
2. <code>--enable-log-file-validation</code> makes AWS write signed digests.
3. The trail records nothing until <code>start-logging</code>.
4. Validation shows tampering but does not prevent it, so keep the bucket in another account with Object Lock.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws cloudtrail create-trail --name org-trail --s3-___-name my-audit-logs-bucket
```
<details><summary>Check the blanks</summary><code>bucket</code></details>

### 72-hour breach clock
A tiny script so the deadline is calculated, not guessed.
```python
#!/usr/bin/env python3
"""Print the regulator-notification deadline (72h after becoming aware)."""
import sys
from datetime import datetime, timedelta, timezone

# Usage: breach_clock.py 2026-12-05T14:02Z   (time you became aware, in UTC)
aware = datetime.strptime(sys.argv[1], "%Y-%m-%dT%H:%MZ").replace(tzinfo=timezone.utc)
deadline = aware + timedelta(hours=72)            # NDPA and GDPR both use 72 hours
left = deadline - datetime.now(timezone.utc)
print("Became aware:", aware.isoformat())
print("Notify regulator by:", deadline.isoformat())
print("Time left:", "OVERDUE" if left.total_seconds() < 0 else str(left))
```

**Predict first.** You became aware on 5 December 2026 at 14:02 UTC. What is the deadline?

<details><summary>Check your prediction</summary>8 December at 14:02 UTC, exactly 72 hours later. Weekends count. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. <code>strptime</code> reads the time and <code>replace(tzinfo=...)</code> marks it as UTC.
2. <code>timedelta(hours=72)</code> adds three days.
3. If the time left is negative it prints <code>OVERDUE</code>.
4. The clock starts when you become aware, not when the breach happened. Ask a lawyer how the rules apply to you.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import datetime, timedelta, timezone
```
<details><summary>Check the blanks</summary><code>datetime</code></details>

### Redact before asking an AI
Strip obvious secrets from a log before it goes into any model, then let a human decide.
```python
import re, sys

# Patterns for common secrets; extend with your own token formats
PATTERNS = [
    (re.compile(r"AKIA[0-9A-Z]{16}"), "[AWS_KEY_ID]"),
    (re.compile(r"(?i)(authorization:\s*bearer\s+)\S+"), r"\1[TOKEN]"),
    (re.compile(r"gh[pousr]_[A-Za-z0-9]{30,}"), "[GITHUB_TOKEN]"),
    (re.compile(r"\b\d{1,3}(\.\d{1,3}){3}\b"), "[IP]"),
]

text = sys.stdin.read()
for rx, repl in PATTERNS:
    text = rx.sub(repl, text)
print(text)   # review the output yourself; regex redaction is a safety net, not a guarantee
# Use: python3 redact.py < debug.log > safe.log   then paste safe.log, and approve any action by hand
```

**Predict first.** The log says <code>password=hunter2</code>. Does this script hide it?

<details><summary>Check your prediction</summary>No. The patterns cover AWS key IDs, bearer tokens, GitHub tokens and IP addresses. Add a pattern for passwords and read the result yourself. Output checked by running it.</details>

**Trace it.**

1. Each pair is a pattern and its replacement.
2. <code>\1</code> keeps the header name and replaces only the token.
3. The loop applies every pattern to the whole text.
4. It reads from standard input, so it fits in a pipe. With no input it prints an empty line.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
text = rx.sub(___, text)
```
<details><summary>Check the blanks</summary><code>repl</code></details>

### Three clocks, one timeline
```python
from datetime import datetime, timedelta, timezone
import hashlib
sources = {  # name: (hours ahead of UTC, seconds the clock is fast, events)
    "laptop (Lagos)": (1, 0,   [("2026-12-20 03:20:00", "strange file saved")]),
    "web server":     (0, 90,  [("2026-12-20 02:16:30", "login from 203.0.113.7")]),
    "cloud log":      (0, 0,   [("2026-12-20 02:31:00", "new admin user created"), ("2026-12-20 02:12:00", "20 failed logins")]),
}
line = []
for name, (ahead, fast, events) in sources.items():
    for t, what in events:
        utc = datetime.fromisoformat(t).replace(tzinfo=timezone(timedelta(hours=ahead))).astimezone(timezone.utc) - timedelta(seconds=fast)
        line.append((utc, name, what))
for utc, name, what in sorted(line): print(utc.strftime("%H:%M:%S UTC"), "|", name, "|", what)
copy = original = b"the strange file, never opened"
print("same bytes:", hashlib.sha256(copy).hexdigest() == hashlib.sha256(original).hexdigest())
```
Output from a real run:
```text
02:12:00 UTC | cloud log | 20 failed logins
02:15:00 UTC | web server | login from 203.0.113.7
02:20:00 UTC | laptop (Lagos) | strange file saved
02:31:00 UTC | cloud log | new admin user created
same bytes: True
```

**Predict first.** The laptop says 03:20 and the admin user was created at 02:31. Which came first? <details><summary>Check your prediction</summary>The laptop. Its clock is on Lagos time, so 03:20 is 02:20 UTC.</details>

**Trace it.**
1. Each source says how far it is from UTC, and how wrong its clock is.
2. Every time is turned into UTC before anything is compared.
3. Sorting now shows the real order.
4. A hash proves the copy without opening the file.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
for utc, name, what in ___(line): print(utc.strftime("%H:%M:%S UTC"), ...)
```
<details><summary>Check the blanks</summary><code>sorted</code></details>

## Try it
### Lab 1: Run the leaked-token tabletop
Goal: practise the lifecycle on paper and produce a runbook, with no tools and no risk.
1. Create the folder `~/ir/INC-DRILL-1` and copy the incident ticket template into `ticket.md`.
2. Read the scenario aloud (or to yourself): "A deploy failed. At 14:02 UTC an engineer added a debug step that ran `curl -v` with the production API token and uploaded `debug.log` as a CI artifact. At 14:40 you notice the artifact."
3. Assign roles (commander, scribe, comms). Alone, write the three names anyway.
4. Answer six questions in `ticket.md`: who confirms it, what is the first action, how do you learn whether it was used, what else could the token reach, who must be told and by when, what control would have prevented it.
5. Write a six-line UTC timeline with invented but consistent times, then run `sha256sum ticket.md > ticket.sha256`.

**Verify:** `sha256sum -c ticket.sha256` prints `ticket.md: OK`, and `grep -c "^- " ticket.md` shows the filled fields; the first action you wrote must say revoke or rotate the token, not "investigate".

### Lab 2: Evidence and a timeline from a planted fake secret
Goal: find a leaked secret in git history and record it as evidence, using a throwaway repo.
1. Make a test repo: `mkdir /tmp/leaklab && cd /tmp/leaklab && git init -q`.
2. Commit a file holding a **fake** token in the usual format, made at random so the scanner treats it as real: `printf 'API_TOKEN=ghp_%s\n' "$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 36)" > deploy.env`, then `git add . && git commit -qm "add deploy config"`.
3. Remove the file in a second commit: `git rm -q deploy.env && git commit -qm "remove token"`.
4. Run `gitleaks detect --source . --redact --report-format json --report-path /tmp/leaks.json; echo $?` (install Gitleaks first if needed).
5. Make an evidence folder, copy `/tmp/leaks.json` into it, hash it, and write a two-line timeline: the commit time that added the token and the commit time that removed it (`git log --format='%aI %h %s'`).
6. Write down why removing the file was not enough.

**Verify:** the Gitleaks command prints `1` as the exit code and `jq length /tmp/leaks.json` prints `1` or more; `sha256sum -c` on your hash file prints `OK`; your notes say the secret still lives in history and must be revoked.

### Lab 3: Contain a suspect pod in kind
Goal: take one pod out of traffic without deleting it, and save its evidence.
1. Create the drill cluster and app with the "Local Kubernetes drill cluster" commands (two nginx replicas and a Service).
2. Run `kubectl get endpoints web` and note the two pod IPs.
3. Isolate one pod with the "Isolate a suspect pod" commands.
4. Apply the `quarantine-deny-all` NetworkPolicy. (Recent kind versions enforce NetworkPolicy; if yours does not, install Calico or just note this limitation in your report.)
5. Confirm the suspect pod is still running, that a replacement exists, and that your `evidence/` folder holds `pod.log` and `events.txt`.
6. Clean up with `kind delete cluster --name ir-drill`.

**Verify:** `kubectl get endpoints web` shows two IPs again but the suspect pod's IP is **not** among them (compare with step 2), and `kubectl get pods -L app,quarantine` lists three pods, one with `quarantine=INC-2026-001` and no `app` value.

### Lab 4: Compliance as code, one app through the whole pipeline
Goal: take one small app from commit to audit-ready, adding detection, a policy gate, evidence, a control map and a postmortem. This is the capstone for the running project.
1. Use your demo app repo (any Dockerfile and a `deployment.yaml`). Add `policy/k8s.rego` from the Conftest example and run `conftest test deployment.yaml -p policy/`. It should fail because the Deployment has no `owner` label.
2. Fix the Deployment by adding `labels: {owner: you}` and run Conftest again until it passes.
3. Add `controls.yaml` with at least three rows (change review, image scanning, secret scanning), each with SOC 2 and ISO 27001 IDs.
4. Add the evidence workflow, plus a CI job that runs `gitleaks detect` and `trivy image --exit-code 1 --severity CRITICAL`. Push, and download the evidence artifact from the run.
5. Run `sha256sum -c MANIFEST.sha256` inside the downloaded folder.
6. Do a short drill: pretend the Trivy step was set to `exit-code: 0` and a critical CVE shipped. Fill the postmortem template with one gate-based action item.

**Verify:** `conftest test deployment.yaml -p policy/` ends with `1 test, 1 passed` (the first run showed a failure message); the downloaded folder contains `branch-protection.json` or your chosen reports plus `MANIFEST.sha256`; `sha256sum -c MANIFEST.sha256` prints `OK` for every line.

## Common mistakes
- **Team starts investigating while the token is still valid** — curiosity before containment → revoke or rotate first, then investigate with the old credential kept inactive for evidence.
- **Suspect server rebooted or deleted "to clean it"** — memory and temp files are lost, and the attacker's persistence may survive → isolate with a quarantine group or NetworkPolicy, snapshot, and rebuild from trusted code later.
- **Pod deleted to stop it** — filesystem and process evidence disappears with it → relabel the pod out of the Service, save its logs, then investigate.
- **Secret removed from the repo and the matter closed** — it still lives in git history, forks and caches → treat any pushed secret as compromised; revoke and rotate, history rewriting is optional cleanup.
- **Deleting the artifact counts as the fix** — someone may already have downloaded it → deletion only limits future exposure; rotate the credential and check audit logs for use.
- **No timeline, or local-time timestamps** — facts get mixed up and logs from different systems cannot be compared → one scribe, UTC only, each line with its evidence source.
- **Evidence modified or unhashed** — it loses credibility for an audit, insurer or court → work on copies, hash with SHA-256, make read-only, keep a custody note.
- **Postmortem names a person as root cause** — people hide mistakes next time → describe the conditions that allowed the mistake and assign system-level actions.
- **Action items with no owner or date** — they quietly disappear → every item gets one owner, a due date and a ticket.
- **Policy gate switched on straight to Enforce** — it blocks teams on day one and gets disabled → run in audit mode, fix the findings, then enforce, with a documented exception process.
- **Evidence collected only once, just before the audit** — it proves nothing for a SOC 2 Type 2 period → collect on a schedule and on every pipeline run, with dates and hashes.
- **Evidence stored where engineers can edit it** — the auditor cannot trust it → write-once storage in a separate account, with versioning and no delete rights.
- **Compliance treated as security** — passing the audit gives false comfort → use the controls to drive real fixes, and keep testing detection and response with drills.
- **72-hour clock forgotten** — nobody asked whether personal data was involved → add "personal data involved?" to the ticket and start the clock when you become aware, not when the investigation ends.
- **Pasting raw logs into an AI chat** — secrets and personal data leave your control, and that is a new incident → redact first, use approved tools, keep a human approving every action.

## Security notes
- **Least privilege for responders:** use a break-glass role with time limits, MFA and full logging, not shared admin accounts. Review its use after every incident.
- **Secrets:** prefer short-lived credentials (OIDC from CI to cloud) so a leak expires on its own; scan for secrets before commit and in CI; never upload raw debug logs as artifacts; masking hides only exact known strings.
- **Protect the logs first:** attackers try to disable or clear logging. Use a separate logging account, log file validation, object lock, and alerts on changes to logging settings.
- **Preserve evidence:** isolate instead of delete, hash everything, record chain of custody, work on copies.
- **Blast radius:** CI service accounts and tokens should have the smallest possible scope; avoid cluster-admin for pipelines. During an incident, check what a leaked identity could reach.
- **Pin and review automation:** pin third-party actions to reviewed versions or commit hashes, and restrict who can edit evidence and incident workflows.
- **Privacy:** minimise personal data in logs and tickets; restrict who can read incident evidence; encrypt evidence stores; know who your data protection officer or NDPC/GDPR contact is before you need them.
- **Policy exceptions are risks:** record each exception with an owner and an expiry date; unreviewed exceptions become permanent holes.
- **AI use in IR:** redact inputs, keep a human approval step for every change to a system, and log AI suggestions and decisions. Give agents the minimum tool permissions and guard against prompt injection in log content, which is untrusted data.
- **Defensive scope:** run drills only in accounts and clusters you own; this lesson contains no attack steps by design.

## Interview questions
**Q:** What are the phases of the NIST incident response lifecycle?
**A:** Preparation; detection and analysis; containment, eradication and recovery; post-incident activity. Many teams split it into seven steps (preparation, identification, containment, eradication, recovery, lessons learned), and the phases loop back on each other.

**Q:** An engineer reports that a production token appeared in a CI artifact. What do you do first?
**A:** Make the token useless by revoking or rotating it, then delete the artifact after saving a copy as evidence. After that, check the audit log for use of the token, assess its blast radius, decide whether personal data was involved, and write the timeline.

**Q:** Why contain before eradicating?
**A:** Containment stops the damage quickly and keeps evidence. Eradication needs a full understanding of the root cause and persistence, which takes longer, so you first limit the harm while you learn.

**Q:** Why not just delete or reboot a compromised server or pod?
**A:** You destroy volatile evidence (memory, processes, temp files) and may miss persistence. Isolate it, snapshot or save logs, and replace it from a trusted image or from code.

**Q:** What is the order of volatility?
**A:** Collect the most fragile first: CPU and memory, then swap and temp files, then disk, then remote logs and monitoring data, then backups and archives. Fragile data disappears the soonest.

**Q:** Why hash evidence, and with which algorithm?
**A:** A hash proves the copy was not changed since collection. Use SHA-256 or stronger, because MD5 and SHA-1 have known collisions.

**Q:** What is chain of custody?
**A:** A written record of who collected and handled each piece of evidence, when, and where it was stored. Without it, the evidence may not be trusted by auditors, insurers or courts.

**Q:** What roles are in a small incident team?
**A:** Incident commander (decides), ops lead (hands-on containment), scribe (timeline), comms lead (stakeholders and regulators), plus legal or a data protection officer when personal data is involved. One person can hold several roles, but each should be named.

**Q:** What is a blameless postmortem and why use one?
**A:** A written review that looks at how the system and process allowed the failure, not who is at fault. It encourages honest reporting and produces fixes that actually prevent a repeat.

**Q:** What is the difference between MTTD and MTTR?
**A:** MTTD is mean time to detect, how long a problem exists before you notice. MTTR is mean time to recover (or respond), how long until service is restored. IR practice and good logging aim to reduce both.

**Q:** What is compliance as code?
**A:** Expressing controls and their proof as code and automation: policy checks that block violations, pipelines that save dated evidence, a control map, and tamper-evident logs. It replaces manual screenshots with repeatable evidence.

**Q:** SOC 2 Type 1 versus Type 2?
**A:** Type 1 reports that controls are properly designed at one point in time. Type 2 reports that they operated effectively over a period, so it needs continuous evidence.

**Q:** SOC 2 versus ISO 27001?
**A:** SOC 2 is an auditor's attestation report against the Trust Services Criteria, popular with US customers. ISO 27001 is a certification of your ISMS against a standard, with a Statement of Applicability, popular worldwide. Many controls overlap, so one control map can serve both.

**Q:** Why can a company pass an audit and still be breached?
**A:** An audit samples controls at points in time and checks they exist. It does not prove every system is secure every day, so compliance is a floor and not a guarantee.

**Q:** How do you collect audit evidence automatically?
**A:** Have scheduled and per-run pipeline jobs export reports (scans, branch protection settings, approvals, SBOMs), add a hash manifest, and store them in write-once storage mapped to control IDs.

**Q:** What does the 72-hour rule mean under the NDPA and GDPR?
**A:** A controller must notify the regulator of a breach that risks people's rights within 72 hours of becoming aware, and affected people without undue delay if the risk is high. Engineers help by knowing where personal data lives and by detecting breaches fast.

**Q:** Controller versus processor?
**A:** The controller decides why and how personal data is processed; the processor handles it on the controller's behalf under a contract. A processor that suffers a breach must tell the controller promptly.

**Q:** How would you use AI safely during an incident?
**A:** As an assistant for summarising logs and drafting the timeline, after redacting secrets and personal data. A human approves every action that changes a system, and AI output is verified against the logs.

## Quiz
### A leaked production token is found in a CI artifact. What is the best first action?
- [ ] Reboot the CI runner
- [x] Revoke or rotate the token
- [ ] Write the postmortem
- [ ] Wait for audit logs before acting
> A valid token stays dangerous every minute, so making it useless comes before deeper investigation.

### Which item is the MOST volatile and should be collected first?
- [ ] Backups
- [ ] Disk image
- [x] Memory and running processes
- [ ] Remote log server
> Memory is lost on reboot or crash, so it is collected before disk, logs and backups.

### Why do you hash a collected evidence file?
- [ ] To compress it
- [ ] To encrypt it
- [x] To prove it has not changed since collection
- [ ] To remove secrets from it
> A matching SHA-256 hash later shows the file is identical to the one collected.

### In Kubernetes, what is the safest way to stop a suspect pod from serving traffic while keeping evidence?
- [ ] kubectl delete pod immediately
- [ ] Restart the node
- [x] Change its labels so the Service no longer selects it, then save logs
- [ ] Scale the Deployment to zero
> Relabelling removes it from traffic without destroying its filesystem and memory, and the ReplicaSet starts a clean replacement.

### Which statement describes a blameless postmortem?
- [ ] It names the engineer who caused the incident
- [ ] It is only written for SEV1 incidents
- [x] It examines how the system and process allowed the failure and ends with owned action items
- [ ] It is kept secret from other teams
> The focus is on conditions and fixes, which keeps people honest and produces real prevention.

### What does a SOC 2 Type 2 report add compared with Type 1?
- [ ] It covers more countries
- [ ] It replaces ISO 27001
- [x] It shows controls operated effectively over a period of time
- [ ] It is a public marketing summary
> Type 1 is a point-in-time design check; Type 2 tests operation over a period, which needs continuous evidence.

### Why start a new Kyverno or Conftest policy in audit mode?
- [ ] Audit mode is faster
- [x] You can see what would be blocked before you break teams' deployments
- [ ] Enforce mode is not supported in clusters
- [ ] Audit mode encrypts the results
> Audit mode reports violations without blocking, so you can fix findings and then enforce safely.

### A breach exposing customers' personal data is confirmed. By when must the regulator usually be told under both GDPR and the NDPA?
- [ ] 7 days
- [ ] 30 days
- [x] Within 72 hours of becoming aware
- [ ] At the end of the audit year
> Both laws set a 72-hour window from the moment the controller becomes aware of the breach.

### Which best describes the purpose of a control map?
- [ ] A network diagram of the cluster
- [x] A table linking each technical check to the control IDs and evidence it supports
- [ ] A list of all vulnerabilities found
- [ ] A backup schedule
> It lets an auditor go from a control ID to the exact check and dated evidence files.

### Why can deleting a leaked CI artifact not be treated as the full fix?
- [ ] Deleted artifacts reappear after 24 hours
- [x] Someone may already have copied the token, so it must be revoked and checked in audit logs
- [ ] GitHub forbids deleting artifacts
- [ ] Artifacts do not contain secrets
> Deletion only stops future downloads; the exposed credential must still be made useless.

### Which is the right way to use AI assistance in incident response?
- [ ] Paste full raw logs into any chatbot for speed
- [ ] Let an agent revoke and delete resources automatically with no review
- [x] Redact secrets first, use the output as a hypothesis, and require human approval for changes
- [ ] Avoid logging what the AI suggested
> AI speeds analysis, but sensitive data stays protected and a human owns every system-changing decision.

### Recall (SRE): what is the first goal in an incident?
- [x] Reduce harm
- [ ] Find root cause
- [ ] Refactor
- [ ] Write docs
> Mitigate first.

### Recall (Runtime Security and SOC): what does MTTR measure?
- [ ] Memory used
- [x] Mean time to recover
- [ ] Mail transfer rate
- [ ] Module tests
> MTTR is mean time to recover.

### Recall (Secrets Management): what is the first step after a secret leaks?
- [ ] Rewrite history
- [ ] Wait
- [x] Revoke or disable it
- [ ] Rename it
> Stop it working first.

### You find an unknown program on a server. What is the safest first step?
- [ ] Run it to see what it does
- [ ] Email it to a colleague
- [x] Take its hash and look the hash up
- [ ] Delete it at once
> A hash shares nothing and runs nothing, and deleting it would destroy evidence.

## Cheat sheet
| Command / term | What it does |
|---|---|
| Event, alert, incident | An occurrence, a tool-flagged event, a confirmed harm or threat to CIA |
| SEV1 / SEV2 / SEV3 | Severity levels that decide urgency and who is paged |
| NIST SP 800-61 | Reference incident handling guide: prepare, detect and analyse, contain/eradicate/recover, learn |
| Incident commander | Person who decides and keeps order during the incident |
| Scribe | Person who writes the live UTC timeline |
| Runbook | Step-by-step response for a known alert type |
| MTTD / MTTR | Mean time to detect / to recover |
| Order of volatility | Collect memory first, then swap/temp, disk, remote logs, backups |
| `sha256sum file > hashes.sha256` | Record the integrity hash of evidence |
| `sha256sum -c hashes.sha256` | Verify files still match their hashes |
| Chain of custody | Written record of who handled evidence and when |
| `gitleaks detect --redact` | Scan git history for secrets without printing them |
| `gh api -X DELETE repos/O/R/actions/artifacts/ID` | Delete a CI artifact (after saving evidence) |
| `aws iam update-access-key --status Inactive` | Disable a leaked AWS access key immediately |
| `aws cloudtrail lookup-events` | Read management events, for example by access key ID |
| `aws:TokenIssueTime` deny policy | Revoke role sessions issued before a given time |
| Quarantine security group | AWS group with no rules, used to isolate an instance |
| `kubectl label pod X app-` | Remove a label so the Service stops selecting the pod |
| `kubectl logs --previous` | Save logs of the last container run before it is lost |
| `kubectl cordon NODE` | Stop new pods landing on a node |
| NetworkPolicy deny-all | Block ingress and egress for pods with a label (needs enforcing CNI) |
| `kubectl auth can-i --list --as=SA` | Show what an identity can do (blast radius) |
| Blameless postmortem | Review of system causes with owned, dated action items |
| Compliance as code | Controls and evidence expressed as policy and pipeline automation |
| SOC 2 Type 1 / Type 2 | Controls designed at a date / operating over a period |
| ISO 27001 ISMS | Certifiable management system; Annex A 2022 has 93 controls |
| Statement of Applicability | List of Annex A controls chosen, with reasons |
| Control map | Table linking checks to SOC 2 and ISO control IDs and evidence |
| `conftest test file -p policy/` | Run Rego policies on YAML or JSON in CI |
| `checkov -d infra/` | Scan Terraform and Kubernetes config, output includes check IDs |
| Kyverno `failureAction: Audit` | Report policy violations without blocking |
| `aws cloudtrail validate-logs` | Prove CloudTrail logs were not altered |
| NDPA 2023 / NDPC | Nigeria's data protection law and its regulator |
| GDPR Articles 33 and 34 | Notify the regulator within 72 hours, people if high risk |
| Controller / processor | Decides purposes and means / processes on its behalf |
| DPIA | Impact assessment for high-risk personal data processing |

## Go deeper
- NIST SP 800-61 Computer Security Incident Handling Guide — the lifecycle and incident team structure; read the current revision's mapping to CSF 2.0.
- DevSecOps from Zero to Production: 5 Real Security Incident Labs (video series) — the pattern "green and healthy but insecure", scanners that report but do not enforce, and the leaked-token-in-artifact story.
- Production Outage Triggered a Security Incident (video) — how emergency debugging erodes controls and what to do after a CI artifact leak.
- DevOps for Finance, Jim Bird (O'Reilly) — audit trails, separation of duties, compliance as code and blameless postmortems in regulated systems.
- Security+ SY0-701 course (parts 2 and 3) — IR lifecycle, order of volatility, chain of custody, risk treatment, GDPR and SOC report vocabulary.
- DevSecOps Masterclass 2026 playlist titles (Compliance Automation for SOC 2 and ISO 27001; Incident Response like a real SOC) — used as the topic list only, not quoted.
- NIST incident response guidance: https://csrc.nist.gov/pubs/sp/800/61/r3/final
- AWS CloudTrail documentation: https://docs.aws.amazon.com/awscloudtrail/
- Kubernetes network policies: https://kubernetes.io/docs/concepts/services-networking/network-policies/
- Open Policy Agent and Conftest: https://www.openpolicyagent.org/docs/ and https://www.conftest.dev/
- GDPR text: https://gdpr-info.eu/ (for the NDPA, read the current Act and guidance on the NDPC website)
