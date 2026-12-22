---
id: oncall-final
title: "On-Call Shift and Final Practical"
group: Operate
order: 26
level: advanced
time: 8h
summary: Run a simulated on-call shift on a cluster you built. Take the handover, review the system map, handle three overlapping incidents, communicate clearly, hand over and write the postmortem. Ends with a build, repair and defend practical you can score yourself.
clear: true
---
## Overview
Everything in this course comes together on a shift. Being on call means that for a set period you are the first person who answers when something breaks. The skill is not knowing every command. It is staying calm, working in a fixed order, telling people what is happening and leaving the system better than you found it.

This module is a **simulated shift**. You use a small system that you built in earlier modules (a cluster or a Compose stack with a web app, a database, monitoring and a pipeline) and a partner, or a script, breaks it while you work. You practise four things: taking over and mapping the system, handling several incidents at once, communicating while you work and closing the shift with a handover and a postmortem. The module ends with a **final practical** with three parts: build, repair and defend. It comes with a rubric so you can mark your own work or have a friend mark it.

You need the lab from [A Cluster with Terraform and Ansible](#iac-cluster) or [Monitoring Deep Dive](#monitoring-deep), or any stack you can break safely. Break only your own systems.

**You will be able to:**
- Take over a shift with a proper handover and a system map.
- Triage, mitigate first, then find the cause.
- Communicate, escalate and write a blameless postmortem.
- Look after yourself so you can respond well.

**Before you start:** You know incidents and SLOs ([SRE](#sre)), monitoring ([Monitoring Deep Dive](#monitoring-deep)) and basic troubleshooting ([Linux](#linux)).

## Why it matters
**Before:** an engineer gets paged, opens a terminal and starts typing commands. Twenty minutes later nobody knows what they changed, the manager is asking for an update and a second alert has arrived from the same cause.

**After:** the engineer acknowledges the page, writes a first status line within five minutes, checks the last change, picks the safest fix, announces it and records each step. The postmortem takes an hour because the notes already exist.

**Real-world example:** many large outages were prolonged not by hard technical problems but by confusion about who was doing what. A clear incident lead and a written timeline shorten almost every incident.

## Diagram
```mermaid
flowchart LR
    H[Take handover] --> M[Read the system map]
    M --> P[Page arrives]
    P --> A[Acknowledge and assess]
    A --> C[Mitigate first]
    C --> U[Update stakeholders]
    U --> R[Resolve and verify]
    R --> O[Hand over]
    O --> PM[Blameless postmortem]
```
Mitigate first (stop the harm), find the root cause second, and always keep people informed while you do both.

## Core concepts
### What on-call really means
You carry a phone and a laptop for a fixed period and respond within an agreed time (often five to fifteen minutes). You are not expected to solve everything alone. You are expected to triage, stabilise, ask for help early and leave good notes. A healthy rota has a primary and a backup, fair rotation, time to rest after a hard night and a shared view that pages are a cost to be reduced.

<!-- simple: On-call means being reachable and able to act for a set time, with a plan. -->
<!-- deep: A rota, an expected response time, access to tools and the authority to mitigate. -->

### The handover
At the start of a shift, read the previous engineer's notes. They should list open incidents, recent changes, known flaky alerts, planned work and anything unusual. Ask questions while they are still available. At the end of your shift write the same for the next person. A handover that says "all quiet" without evidence is a risk, so list what you checked.

<!-- simple: A handover is a short note that tells the next person what is going on. -->
<!-- deep: Open incidents, recent changes, known risks and who to contact. -->

### The system map
Before anything breaks, know the system. Draw or read a map with the user entry point, the load balancer, the services, the data stores, the queues, the third parties and the pipeline. For each part know where its dashboard, logs, runbook and owner are. Note the **dependencies**: what each service needs to work. During an incident the map tells you what else is likely affected.

<!-- simple: Know the map before it breaks: where traffic enters and what each piece depends on. -->
<!-- deep: Entry point, load balancer, app, database, queue and third parties, with owners. -->

### Triage and severity
When a page arrives, answer three questions quickly: what is broken, who is affected and how badly. Use a simple severity scale. For example: SEV1 is a full outage or data loss, SEV2 is a major feature broken for many users, SEV3 is a minor or partial problem with a workaround. Severity decides who you wake up, how often you update and whether you start a formal incident. When unsure, start higher and lower it later.

<!-- simple: Ask what is broken, who is hurt and how badly. -->
<!-- deep: Severity from impact and scope sets who is woken and how often you update. -->

### Mitigate first, then find the cause
The first goal is to reduce the harm, not to understand it. Common mitigations: roll back the last deploy, turn off a feature flag, scale up, restart a stuck process, fail over to a replica or block abusive traffic. They buy time. Once users are safe, investigate the root cause calmly. Resist the urge to debug live while users are still failing.

<!-- simple: Stop the harm first, understand later. -->
<!-- deep: Rollback, restart, scale, failover or disable a feature, then investigate. -->

### The first questions to ask
What changed? Most incidents follow a change: a deploy, a config edit, a certificate expiry, a traffic spike or a dependency update. Check the deploy log, the infrastructure changes and the calendar of known events. Then ask what the metrics show (rate, errors, duration), what the logs say at the time it began and whether it is one component or many.

<!-- simple: The first question is always what changed. -->
<!-- deep: Deploys, config edits, certificate expiry, traffic spikes and dependency changes. -->

### Handling overlapping incidents
Real shifts rarely bring one problem at a time. Keep a written list ordered by user impact. Work on the highest, hand off or park the others with a note, and tell stakeholders that you are doing so. Do not abandon a half-finished safe fix to chase a new alert unless the new one is worse. If you are overloaded, ask for the backup. Asking for help is part of the job.

<!-- simple: When two problems arrive at once, rank them by user harm. -->
<!-- deep: Keep a written list, handle highest harm first, ask for help early. -->

### Communication during an incident
Post an update every fifteen to thirty minutes even if the news is "still investigating". A good update has four parts: what users see, what you know, what you are doing and when the next update comes. Keep it factual and short. Use one channel for the incident so people can follow it. Never guess the cause in public. Write timestamps for each action in the incident log; they become the timeline.

<!-- simple: Tell people what you know, what you do not and when you will speak again. -->
<!-- deep: Regular updates even when there is no news, in a fixed channel. -->

### Roles in a bigger incident
For larger incidents split the work. The **incident lead** decides and coordinates but does not type commands. The **operator** runs the commands. The **communicator** updates stakeholders and users. A **scribe** keeps the timeline. In a small team one person may hold several roles, but know which hat you are wearing, so that nothing is dropped.

<!-- simple: Large incidents need separate people for deciding, fixing and talking. -->
<!-- deep: Incident lead, operations lead, communications lead, scribe. -->

### Safe changes under pressure
Pressure leads to risky changes. Keep rules: change one thing at a time, say what you are about to do before you do it, prefer reversible actions, take a snapshot or backup before touching data and have a second person check any destructive command. Use `--dry-run`, `--check` and `kubectl diff` when they exist. Write down how you would undo a change before you make it.

<!-- simple: Pressure makes people take risks, so keep rules. -->
<!-- deep: One change at a time, say it aloud, have a way back, and verify. -->

### Runbooks
A runbook is a short checklist for one known alert: what it means, how to confirm, the first safe actions, how to escalate and who owns it. Good runbooks are written by the people who have just handled the incident. After each incident, update or create the runbook. If a runbook is never used or is always wrong, fix or delete it.

<!-- simple: A runbook is a short checklist for one alert. -->
<!-- deep: What it means, how to confirm, first safe action, when to escalate. -->

### Escalation
Escalate when you reach the limit of your knowledge, when the severity is higher than expected, when the time to resolve is longer than the agreed limit or when you suspect a security breach. Escalation is not failure. Say clearly what you know, what you tried and what you need. For a suspected security incident follow the security procedure and preserve evidence rather than cleaning up.

<!-- simple: Escalate early when you reach your limit or severity rises. -->
<!-- deep: Do it without shame; a quick call beats an hour of guessing. -->

### The blameless postmortem
After the incident write a short document: a summary, the impact (who, how long, how much), a timeline with times, the root cause and the contributing factors, what went well, what went badly and where you were lucky, and **action items** with owners and dates. "Blameless" means you look for how the system allowed the error, not who made it. If the only action is "be more careful", the analysis is not finished. Good actions change tools, tests, alerts or process.

<!-- simple: After the incident, write down what happened and what will change, without blame. -->
<!-- deep: Summary, impact, timeline, causes, actions with owners. -->

### Looking after yourself
Sleep, eat and take a break after a long incident. Tired people make mistakes. Share the load, and tell your team when a rota is unfair or the pager is too noisy. Reducing pages (by fixing causes and deleting bad alerts) is a core part of the work.

<!-- simple: Tired people make mistakes, so rest and share the load. -->
<!-- deep: Sleep, food, handover after long incidents and fair rotas. -->

## Commands and examples
These examples assume [Monitoring Deep Dive](#monitoring-deep) monitoring lab or a Kubernetes cluster. Adapt names to your own stack.

### A handover note template
Copy this to a file and fill it in at the start and end of every shift.

```bash
cat > handover.md <<'EOF'
# Handover: <date> <from> -> <to>
## Open incidents
- none / <id>: <status, next step, who knows more>
## Changes in the last 24h
- deploys: <service version time>
- infra / config: <what changed>
## Alerts to watch
- <alert>: <why it is flaky or important>
## Planned work
- <maintenance window, migrations, expiring certificates>
## What I checked
- dashboards: <names> at <time>
- backups last ran: <time>, last restore test: <date>
- certificates expiring within 30 days: <list>
## Questions for the next person
- <anything unclear>
EOF
```

**Predict first.** What belongs at the top of a handover note? <details><summary>Check your prediction</summary>Open incidents and anything that might page you. Not run here: this is a document template.</details>

**Trace it.**
1. Copy the template.
2. Fill open items.
3. Add recent changes.
4. Send to the next person.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
## Open incidents
___
```
<details><summary>Check the blanks</summary><code>list each incident with status and owner</code></details>

### A first five minutes checklist
Run the same read-only commands every time you are paged, and write the results in the incident log.

```bash
date -u
kubectl get nodes
kubectl get pods -A --field-selector=status.phase!=Running,status.phase!=Succeeded
kubectl get events -A --sort-by=.lastTimestamp | tail -20
kubectl rollout history deployment/web -n prod | tail -5
kubectl top nodes 2>/dev/null
curl -s -o /dev/null -w 'site status %{http_code} in %{time_total}s\n' https://example.com/
```

**Predict first.** Which command answers "did we change something?", and why run it so early?

<details><summary>Check your prediction</summary><code>kubectl rollout history deployment/web -n prod</code>. Many incidents follow a recent change, and a rollback is often the fastest mitigation. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>date -u</code> gives the time for your log in UTC, so it matches server logs.
2. The <code>--field-selector</code> hides Running and Succeeded pods, leaving only the unhealthy ones.
3. Sorting events by <code>.lastTimestamp</code> puts the newest at the bottom, where <code>tail</code> shows them.
4. <code>curl -w</code> checks the site from outside and prints only the status code and the time taken.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl get ___
```
<details><summary>Check the blanks</summary><code>nodes</code></details>

### Keep a timestamped incident log
A tiny function that appends a timestamped line, so the postmortem timeline writes itself.

```bash
note() { printf '%s  %s\n' "$(date -u +%H:%M:%SZ)" "$*" | tee -a incident.log; }
note "paged: HighErrorRatio on web, 12% 5xx"
note "checked deploy history: web v42 deployed 14:02"
note "decision: roll back web to v41"
note "ran: kubectl rollout undo deployment/web -n prod"
note "verified: error ratio back below 1%"
cat incident.log
```

**Predict first.** Why does <code>note</code> use <code>tee -a</code> instead of <code>&gt;</code>?

<details><summary>Check your prediction</summary><code>tee -a</code> shows the line on screen and appends it to the file. A single <code>&gt;</code> would overwrite the log on every call and leave only the last note. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>note()</code> defines a shell function, and <code>$&#42;</code> joins all the words you pass into one message.
2. <code>date -u +%H:%M:%SZ</code> stamps each line, so the timeline writes itself.
3. The notes record what was seen, decided, run and verified, in that order.
4. <code>cat incident.log</code> prints the timeline you will paste into the postmortem.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
cat ___.log
```
<details><summary>Check the blanks</summary><code>incident</code></details>

### Mitigate: roll back, scale, restart
Choose the least risky action that stops the harm. Announce it before you run it.

```bash
kubectl rollout undo deployment/web -n prod
kubectl rollout status deployment/web -n prod --timeout=120s
kubectl scale deployment/web -n prod --replicas=6
kubectl rollout restart deployment/web -n prod
kubectl get pods -n prod -l app=web -o wide
```

**Predict first.** The error started right after a deploy. Which of these commands do you run first, and why not scale to 6 replicas?

<details><summary>Check your prediction</summary><code>kubectl rollout undo</code>. Scaling a broken version only gives you more broken pods; scaling helps when the version is healthy but overloaded. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>rollout undo</code> returns to the previous revision.
2. <code>rollout status --timeout=120s</code> waits for it and fails if the rollback itself is stuck.
3. <code>scale</code> and <code>rollout restart</code> are other mitigations, for overload and for a stuck process. Use one at a time.
4. <code>get pods -o wide</code> confirms the pods are ready and shows which nodes they run on.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ undo deployment/web -n prod
```
<details><summary>Check the blanks</summary><code>rollout</code></details>

### Find a failing dependency
Walk from the symptom to the broken part.

```bash
kubectl logs deployment/web -n prod --since=15m | grep -iE 'error|timeout|refused' | tail -20
kubectl describe pod -n prod -l app=web | grep -A5 -iE 'events|last state|reason'
kubectl exec -n prod deploy/web -- sh -c 'nc -vz db 5432; nc -vz cache 6379' 2>&1 | tail -5
kubectl get endpoints -n prod
```

**Predict first.** <code>nc -vz db 5432</code> says "connection refused". Is DNS the problem?

<details><summary>Check your prediction</summary>No. "Refused" means the name resolved and a host answered, but nothing is listening on that port. A DNS problem would say the name cannot be resolved. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>logs --since=15m | grep -iE</code> narrows the log to recent lines that mention errors, timeouts or refusals.
2. <code>describe</code> shows the last state and reason, such as <code>OOMKilled</code>, which application logs often miss.
3. <code>exec</code> runs the port test from inside the pod, so it uses the same network path as the app. It needs <code>nc</code> in the image.
4. <code>get endpoints</code> shows whether a Service has any healthy pods behind it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ deployment/web -n prod --since=15m | grep -iE 'error|timeout|refused' | tail -20
```
<details><summary>Check the blanks</summary><code>logs</code></details>

### Three overlapping incidents (a practice scenario)
A partner (or this script) breaks three things in a Compose or cluster lab. You prioritise by user impact. The script only prints the scenario; you decide the order and fix them.

```python
# scenario.py - prints a shift script for you to work through
import random, textwrap

incidents = [
    ("web returns 502 for all users", "SEV1", "app container crashed after a bad config"),
    ("checkout is slow, p95 at 4s", "SEV2", "database connection pool exhausted"),
    ("disk 85% full on the logging node", "SEV3", "log rotation stopped after an upgrade"),
]
random.shuffle(incidents)
print("SHIFT SCENARIO (hidden causes shown only after you finish)\n")
for i, (symptom, sev, _) in enumerate(incidents, 1):
    print(f"{i}. {symptom}   [reported severity: {sev}]")
print(textwrap.dedent("""
    Task: decide the order, write a status update, mitigate each, and log every step.
    Rules: one change at a time, announce before acting, note how to undo.
"""))
input("press Enter to reveal the causes ")
for symptom, sev, cause in incidents:
    print(f"- {symptom}: {cause}")
```

**Predict first.** The list prints in random order. Which incident should you take first, whatever the order?

<details><summary>Check your prediction</summary>The 502 for all users. It is SEV1 and stops everyone, while slow checkout is SEV2 and the disk warning is SEV3 and still has 15% free. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. Each tuple holds a symptom, a severity and a hidden cause.
2. <code>random.shuffle</code> changes the order, so you must rank by impact and not by position.
3. The loop prints symptoms only, using <code>&#95;</code> to ignore the cause.
4. <code>input</code> pauses until you press Enter, then the causes appear so you can compare them with your diagnosis.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, textwrap
```
<details><summary>Check the blanks</summary><code>random</code></details>

### A status update template
Short, factual and regular.

```bash
cat > status-update.txt <<'EOF'
[<time> UTC] <SEV> <service> - <investigating | mitigated | resolved>
Impact: <what users see, how many, since when>
What we know: <facts only>
What we are doing: <current action>
Next update: <time>
EOF
cat status-update.txt
```

**Predict first.** Which line of the template stops people messaging you every five minutes for news?

<details><summary>Check your prediction</summary><code>Next update: &lt;time&gt;</code>. When readers know when to expect news, they wait for it. Keep the promise even if nothing has changed. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first line gives time, severity, service and state, so it can be read alone.
2. Impact describes what users see, not what the servers are doing.
3. "Facts only" keeps guesses out of a message that will be quoted later.
4. <code>&lt;&lt;&#x27;EOF&#x27;</code> is quoted, so the shell writes the text exactly as typed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Impact: <what users see, how ___, since when>
```
<details><summary>Check the blanks</summary><code>many</code></details>

### A postmortem skeleton
Fill it in within two working days, while memory is fresh.

```bash
cat > postmortem.md <<'EOF'
# Postmortem: <title> (<date>)
## Summary
<two sentences: what happened and how it ended>
## Impact
<users affected, duration, data lost or not>
## Timeline (UTC)
- 14:02 deploy web v42
- 14:09 alert HighErrorRatio fires
- 14:12 paged, acknowledged
- 14:20 rollback started
- 14:24 error ratio normal
## Root cause and contributing factors
<what failed, and what let it reach users>
## What went well
-
## What went badly
-
## Where we were lucky
-
## Action items
| Action | Owner | Due |
|---|---|---|
| Add a canary stage to the pipeline | | |
| Alert on error ratio at 1% for 3 min | | |
EOF
```

**Predict first.** The alert fired at 14:09 and errors were normal at 14:24. How long did detection and recovery take after the 14:02 deploy?

<details><summary>Check your prediction</summary>Detection took 7 minutes and full recovery took 22. The action item about alerting at 1% for 3 minutes targets the first number. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The summary and impact come first because most readers stop there.
2. The timeline uses UTC and one event per line, copied from the incident log.
3. "What let it reach users" asks about the system, which keeps the review blameless.
4. Every action item has an owner and a due date, or it will not happen.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
<two sentences: what ___ and how it ended>
```
<details><summary>Check the blanks</summary><code>happened</code></details>

### Back up before a risky change
Never touch data without a copy, and test that the copy can be restored.

```bash
kubectl get deploy,svc,cm -n prod -o yaml > prod-before-$(date +%Y%m%d-%H%M).yaml
docker exec db pg_dump -U app appdb > appdb-before-$(date +%Y%m%d-%H%M).sql
ls -lh prod-before-* appdb-before-*
```

**Predict first.** The backup files exist. Is that enough to go ahead with the risky change?

<details><summary>Check your prediction</summary>Not quite. <code>ls -lh</code> shows they are not empty, but only a test restore proves they work. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>kubectl get deploy,svc,cm -o yaml</code> saves the current objects to a file you can re-apply. It does not include Secrets or volumes.
2. <code>pg&#95;dump</code> writes the database as SQL, taken from inside the <code>db</code> container.
3. The <code>date</code> in each name keeps every backup instead of overwriting the last one.
4. <code>ls -lh</code> checks the sizes, because a zero-byte file means the dump failed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ls -lh prod-___-* appdb-before-*
```
<details><summary>Check the blanks</summary><code>before</code></details>

## Try it
### Lab 1: Build the system map
Goal: know the system before it breaks.
1. Draw your stack: entry point, services, data stores, monitoring and pipeline.
2. For each part write where its logs, dashboard and runbook are.
3. Mark each dependency with an arrow.

**Verify:** a friend can point to a service and you can tell them what breaks if it goes down.

### Lab 2: A handover and a quiet check
Goal: take over a system properly.
1. Write a handover note for your lab using the template.
2. Run the first-five-minutes checklist and log the results.
3. List three things that look unusual even if nothing is paged.

**Verify:** the note contains evidence (times, versions, results), not just "all quiet".

### Lab 3: One incident, start to finish
Goal: practise the full loop on a single fault.
1. Have a partner break one thing (a bad config, a crashed container, a full disk).
2. Acknowledge, assess severity, write the first update and mitigate.
3. Find the root cause and write the log.

**Verify:** the log has timestamps for page, mitigation, resolution and verification, and the metric shows recovery.

### Lab 4: Three at once
Goal: prioritise under pressure.
1. Run the scenario script or have a partner break three things.
2. Write your order and the reason before you act.
3. Work the highest first, park the others with a note and send updates.

**Verify:** your first fix addressed the highest user impact and your updates arrived at least every thirty minutes.

### Lab 5: The postmortem
Goal: turn an incident into improvements.
1. Write a postmortem from your Lab 4 log.
2. Include at least three action items that change a tool, test, alert or process.
3. Read it for blame and remove it.

**Verify:** no action item is "be more careful", and each has an owner and a date.

### Lab 6: The final practical
Goal: show that you can build, repair and defend a system. Do this over a day or two, in this order.

**Part A, Build (about 3 hours).** Create a small service with a pipeline, a container image, a deployment (Compose or Kubernetes), monitoring with at least two alerts and a backup job. Keep all of it in Git.

**Part B, Repair (about 2 hours).** A partner breaks three things you do not know about. Find and fix them, keeping a timestamped log and sending status updates.

**Part C, Defend (about 1 hour).** Explain your design to a reviewer or a friend. Say why you chose each part, what the weakest point is, how you would scale it, how you would secure it and what you would do with another week.

**Verify:** score yourself with the rubric below; aim for at least 70 of 100.

| Area | Points | Full marks when |
|---|---|---|
| Build: works and is in Git | 15 | One command or pipeline run brings it up from the repository |
| Build: secure by default | 10 | No secrets in Git, non-root containers, pinned versions, scans run |
| Build: observable | 10 | Metrics, logs, two meaningful alerts with runbook links |
| Build: recoverable | 5 | A backup exists and you restored from it once |
| Repair: method | 20 | Layers or RED/USE used in order, no random changes |
| Repair: speed and safety | 10 | Mitigated early, changes reversible and announced |
| Repair: communication | 10 | Updates on time, factual, with timeline |
| Defend: reasoning | 10 | Clear trade-offs and honest weaknesses |
| Defend: next steps | 5 | Realistic plan with priorities |
| Postmortem | 5 | Blameless, with real action items |

## Common mistakes
- **Debugging before mitigating** — users keep failing while you investigate → stop the harm first (rollback, scale, flag off).
- **Changing several things at once** — you cannot tell what worked → one change, then measure.
- **Silence** — stakeholders panic and interrupt you → post a short update on a schedule.
- **No log** — the timeline is lost and the postmortem is guesswork → write timestamped notes as you go.
- **Heroics** — staying alone on a problem for hours → escalate when you reach a limit or a time you set.
- **Blame in the postmortem** — people hide mistakes → ask how the system allowed it.
- **Action items without owners** — nothing changes → give each an owner and a date.
- **Skipping the handover** — the next person repeats your work → write what you saw, did and left open.
- **Cleaning up evidence in a suspected breach** — you destroy what investigators need → isolate, preserve and escalate.

## Security notes
- **Treat odd behaviour as possibly hostile** — a surprise spike, new accounts or unexpected outbound traffic can be an attack, so involve security early.
- **Preserve evidence** — snapshot disks, keep logs and write down times before rebuilding anything.
- **Use least privilege during incidents** — "just give me admin" is how mistakes spread; use break-glass access that is logged and reviewed afterwards.
- **Rotate secrets after exposure** — if a token appeared in a log or a channel, revoke and replace it.
- **Do not paste secrets or personal data into incident channels** — they are widely read and stored for a long time.
- **Test restores** — a backup you have never restored is a hope, not a control.

## Interview questions
**Q:** What do you do in the first five minutes of a page?
**A:** Acknowledge, check what is affected and how badly, look at what changed recently, send a first status line and pick the safest mitigation.

**Q:** Why mitigate before finding the root cause?
**A:** Because users are being harmed now. Rolling back or scaling stops the harm and gives you time to investigate without pressure.

**Q:** How do you handle two incidents at once?
**A:** Order them by user impact, work on the highest, park the other with a note, tell stakeholders and ask for backup if overloaded.

**Q:** What goes in a good incident update?
**A:** What users see, what is known, what is being done and when the next update comes, in short factual lines.

**Q:** What is a blameless postmortem?
**A:** A review that looks at how systems and processes allowed the failure, with a timeline, root causes and action items, and without pointing at one person.

**Q:** When do you escalate?
**A:** When the severity is higher than expected, the fix is beyond your knowledge, the time limit passes or a security breach is suspected.

**Q:** What makes a good runbook?
**A:** It is short and tied to one alert: what it means, how to confirm, safe first actions, escalation and owner. It is updated after each use.

**Q:** How do you reduce alert fatigue?
**A:** Alert on user-facing symptoms, add `for` durations, delete alerts nobody acts on, group related alerts and fix recurring causes.

**Q:** How do you make a risky change safely under pressure?
**A:** One change at a time, announce it, prefer reversible actions, back up first, use dry-run or check modes and have a second person review destructive commands.

**Q:** What would you say in a final defence of your project?
**A:** The design choices and their trade-offs, the weakest point, how it scales and how it is secured, and what I would improve next.

**Q:** What is the first thing you do when paged?
**A:** Acknowledge the page, check the scope and impact, and decide the severity. I then stabilise first, for example by rolling back or failing over, and investigate the root cause after users are safe.

**Q:** When do you escalate an incident?
**A:** When it is beyond my knowledge or access, when impact is growing, when I have not made progress within an agreed time or when severity is high. Escalating early is a sign of good judgement, not weakness.

**Q:** How do you communicate during an incident?
**A:** One person leads, one updates stakeholders on a regular cadence with what is known, what is being done and when the next update comes, and notes are kept in a single timeline for the review.

**Q:** What goes in a blameless post-incident review?
**A:** A timeline, the impact, contributing factors across people, process and technology, what went well, and concrete follow-up actions with owners. It looks for system weaknesses, not someone to blame.

## Quiz
### What is the first goal when a serious incident starts?
- [ ] Find the root cause
- [x] Reduce the harm to users, for example by rolling back
- [ ] Write the postmortem
- [ ] Rebuild the cluster
> Mitigation first. The investigation can continue calmly once users are safe.

### What is the most useful first question during an incident?
- [ ] Who wrote the code?
- [x] What changed recently?
- [ ] Is it a weekend?
- [ ] Can we restart everything?
> Most incidents follow a deploy, a config change, an expiry or a traffic change.

### What is a good reason to escalate?
- [ ] You want someone else to take the blame
- [x] The severity is higher than expected or you have reached the limit of what you know
- [ ] The incident is boring
- [ ] The dashboard is slow
> Escalation shares knowledge and authority early, and it is part of the job.

### How often should you send incident updates?
- [ ] Only when it is fixed
- [x] On a regular schedule, such as every 15 to 30 minutes, even if the news is that you are still investigating
- [ ] Never during the incident
- [ ] Once at the start
> Regular updates build trust and stop people interrupting you.

### Which postmortem action item is best?
- [ ] Engineers will be more careful
- [x] Add a canary stage to the pipeline and alert on error ratio above 1%, owned by the platform team by next Friday
- [ ] Fire the person who deployed
- [ ] Do nothing
> Good actions change tools, tests, alerts or process and have an owner and a date.

### What does "blameless" mean?
- [ ] Nobody made a mistake
- [x] You look at how the system and process allowed the mistake instead of blaming a person
- [ ] You skip the timeline
- [ ] You hide the root cause
> People share information honestly when they are not afraid of punishment.

### Which risky-change habit is correct?
- [ ] Change several settings at once to save time
- [x] Change one thing, announce it, and know how to undo it
- [ ] Skip the backup
- [ ] Run destructive commands without review
> Reversible, announced, single changes keep the picture clear.

### What belongs in a handover note?
- [ ] Only "all quiet"
- [x] Open incidents, recent changes, flaky alerts, planned work and what you checked, with evidence
- [ ] Personal opinions about colleagues
- [ ] Passwords
> The next person should be able to continue without asking you.

### In a suspected security incident, what should you avoid?
- [ ] Escalating to the security team
- [x] Wiping and rebuilding machines before preserving logs and evidence
- [ ] Taking notes with timestamps
- [ ] Revoking exposed credentials
> Evidence is needed to understand and contain the breach.

### In the final practical, what is Part C?
- [ ] Build
- [ ] Repair
- [x] Defend: explain your design, its weak points and your next steps
- [ ] Deploy
> The three parts are Build, Repair and Defend.

### Recall (SRE): what comes first in an incident?
- [ ] Find root cause
- [x] Reduce harm
- [ ] Write the postmortem
- [ ] Refactor
> Mitigate first.

### Recall (Monitoring Deep Dive): what is a good alert based on?
- [ ] Every metric
- [ ] CPU only
- [ ] Disk names
- [x] User-facing symptoms
> Symptoms reduce noise.

### Recall (Linux): why capture evidence before rebooting?
- [x] A reboot erases it
- [ ] Reboots are slow
- [ ] It saves power
- [ ] It is polite
> Evidence disappears on reboot.

## Cheat sheet
| Step | What to do |
|---|---|
| Acknowledge | Confirm you are on it within the agreed time |
| Assess | What is broken, who is affected, how badly (SEV) |
| Check changes | Deploys, config, expiry, traffic |
| Mitigate | Roll back, scale, flag off, fail over, restart |
| Communicate | Update every 15 to 30 minutes with facts |
| Log | Timestamped notes of every action |
| Resolve | Verify with metrics, not just with hope |
| Handover | Open items, changes, alerts, evidence |
| Postmortem | Timeline, causes, lucky, actions with owners |
| Escalate | When over your limit, too severe, too long or a breach |

## Go deeper
- Google, Site Reliability Engineering book: chapters on being on call, managing incidents and postmortem culture. Free at https://sre.google/books/
- Google SRE Workbook: incident response and on-call chapters.
- Atlassian incident handbook: https://www.atlassian.com/incident-management
- PagerDuty incident response documentation: https://response.pagerduty.com/
- [SRE & Incidents](#sre) and [Monitoring Deep Dive](#monitoring-deep) in this course.
