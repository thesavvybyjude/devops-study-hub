---
id: interview
title: Interview Prep
group: Practice
order: 44
level: intermediate
time: 12h
summary: Turn everything you have learned into interview performance: a strategy for each round, a repeatable method for troubleshooting and system design scenarios, behavioural answers in STAR form, and a mixed question bank to drill.
clear: true
---
## Overview
Knowing DevOps and passing a DevOps interview are two different skills. Interviewers rarely want a list of definitions. They want to hear how you think when something is broken, how you design when the requirements are vague, and how you behave when a deploy goes wrong at 3 a.m. This lesson is the "performance" layer on top of the other 25 lessons. It does not re-teach Docker or Kubernetes. It teaches you how to turn that knowledge into short, structured, evidence-backed answers.

A typical loop for an early-career DevOps, SRE or DevSecOps role has five parts: a recruiter or HR screen, a technical screen (fundamentals and a live command-line or scripting task), a scenario or troubleshooting round ("production is down, go"), a design round (usually small: "deploy this app so it is reliable and secure"), and a behavioural or culture round with a hiring manager. Some companies add a take-home task or a pair-programming style lab. Each part rewards a different habit, and you will learn one habit per part.

After this lesson you will be able to: narrate a pipeline you built in two minutes, run a calm troubleshooting method out loud, sketch and defend a small architecture in 30 minutes, tell five STAR stories from your own projects, handle "I do not know" without panic, and use a drill routine that keeps hundreds of facts fresh without cramming. Where the other lessons already contain interview questions on a tool, this lesson links to the idea instead of repeating it, and adds the strategy and scenario layer.

**Where this fits:** this module drills the questions and methods asked in interviews. [Career](#career) covers the CV, portfolio and job search around them, and [Projects & Capstones](#projects) and [Ten Pet Projects](#pet-projects) supply the projects you will talk about.

**You will be able to:**
- Know what each interview round tests.
- Shape answers as claim, example and trade-off.
- Tell your pipeline story and troubleshoot step by step.
- Use STAR, handle gaps honestly and prepare without cramming.

**Before you start:** You know the technical topics in this hub, especially [CI/CD](#cicd), [Linux](#linux) and [SRE](#sre).

## Why it matters
**Before:** you read widely, but in the interview you freeze on "tell me about yourself", answer "what is Docker?" with a rambling paragraph, guess at the first fix when given a broken-server scenario, and have no story for "tell me about a failure". The interviewer cannot see your skill, so they score you as "junior, unclear".

**After:** you answer in a shape (claim, example, trade-off), you narrate a method (symptoms, narrow, root cause, fix, verify), you show real artifacts (a repo, a diagram, a runbook, a postmortem), and you ask good questions at the end. The same knowledge now reads as experience.

**Real-world example:** two candidates get the question "a pod is Running but users get 503". Candidate A says "I would restart the pod". Candidate B says "Running is not the same as ready, so I trace the request path: Ingress, Service, endpoints, pod. If the endpoints list is empty I check the readiness probe and the Service selector." Both may know the same commands. B gets the offer because the method shows they have debugged for real. For a graduate without a job history this matters even more: your project repo and your method are your work experience.

## Diagram
```mermaid
flowchart LR
    A[Recruiter screen] --> B[Technical screen]
    B --> C[Scenario round]
    C --> D[Design round]
    D --> E[Behavioural round]
    E --> F[Offer or feedback]
    P1[Project repo and README] -.feeds.-> B
    P2[Troubleshooting method] -.feeds.-> C
    P3[Design worksheet] -.feeds.-> D
    P4[STAR story bank] -.feeds.-> E
    F --> G[Debrief and add to drill bank]
    G --> B
```

## Core concepts
### The interview loop and what each round tests
Every round tests something different, so prepare differently. The **recruiter screen** tests communication, salary range, location and visa or time-zone fit; it is a 20-minute filter. The **technical screen** tests breadth: can you explain Linux, Git, Docker, CI/CD and cloud basics in plain words. The **scenario round** tests process under pressure. The **design round** tests trade-off thinking. The **behavioural round** tests ownership, collaboration and learning from failure.

Analogy: it is a driving test with separate parts. Knowing the highway code (technical screen) does not help with parallel parking (scenario) or with staying calm when the examiner speaks (behavioural). Tiny example: for a remote role from Nigeria, prepare a one-line answer about time-zone overlap and your internet and power backup (mobile data, power bank) before the recruiter asks. It removes a doubt they will otherwise silently hold.

<!-- simple: Every round tests something different, so prepare differently. -->
<!-- deep: Screening, technical, scenario, design and behavioural rounds. -->

### The answer shape: claim, example, trade-off
A good spoken answer has three beats and lasts 45 to 90 seconds. **Claim:** one sentence that answers the question. **Example:** one concrete thing you did or saw. **Trade-off or next step:** when it does not apply, or what you would improve. Stop there. If they want more, they will ask.

Question: "What is a multi-stage build?" Weak: a five-minute tour of Docker. Strong: "It uses several FROM stages so build tools stay in the first stage and only the output is copied into a small final image. In my status-board project it took the image from about 1 GB to about 150 MB and removed the compiler from production. The trade-off is that a distroless final image has no shell, so debugging needs an ephemeral debug container." The strong version is short, personal and shows depth.

<!-- simple: A good spoken answer has three beats in under ninety seconds. -->
<!-- deep: Claim, example, trade-off. -->

### Telling the pipeline story (the question you will always get)
"Walk me through a CI/CD pipeline you built" appears in almost every loop. Prepare a two-minute version with fixed stages and one number or fact per stage: trigger (push or pull request), build, unit test, lint, secret scan, dependency scan, image build and scan, push to a registry tagged with the commit SHA, deploy (Compose, Argo CD or `kubectl`), smoke test, monitor. Say what fails the pipeline and what it blocks. If you only built it locally on minikube, say so; "I ran it on a local cluster with kind, not on a paid cloud" is honest and still impressive.

Analogy: a tour guide who always walks the same route and knows one story per stop. Tiny example: "On every pull request GitHub Actions runs tests and a Trivy scan that fails on HIGH or CRITICAL. Merging to main builds an image tagged with the commit SHA and updates the manifest in Git, and Argo CD syncs it to the cluster."

<!-- simple: You will be asked to walk through a pipeline you built. -->
<!-- deep: Source, build, test, scan, deploy, observe. -->

### The troubleshooting method (symptoms to verified fix)
Scenario rounds are graded on method more than on the final answer. Use the same ladder every time and say it out loud:

1. **Clarify and scope:** what is broken, for whom, since when, and what changed? Recent changes are the first suspect.
2. **Stabilise or roll back** if users are hurt and a safe rollback exists. Do not debug live users into a longer outage.
3. **Gather evidence before touching anything:** logs, metrics, events, `describe`, `status`. A reboot destroys evidence.
4. **Divide the problem:** pick tests that rule out a whole class of causes at once, like a binary search. Is it the client, the network, the proxy, the service or the database?
5. **Form one hypothesis, test it, change one thing at a time.**
6. **Fix and verify** with the same check that showed the symptom.
7. **Write it down:** a short blameless postmortem and a prevention action.

Analogy: a doctor who asks questions and runs tests before prescribing. Tiny example for "site slow": check the golden signals (latency, traffic, errors, saturation), then CPU, memory, disk and network on the host, then the dependencies.

<!-- simple: Scenario rounds grade method more than the final fix. -->
<!-- deep: Symptoms, hypotheses, checks and verified fix. -->

### Scenario round: a small catalogue of shapes
Most scenarios are variations of a few shapes, and each has a short ordered path. Memorise the path, not a script.

- **Pod Running but 503:** Ingress, Service, EndpointSlices (empty means selector or readiness), pod logs, `targetPort`, app listening on `0.0.0.0`, NetworkPolicy.
- **Pod CrashLoopBackOff:** `kubectl describe` for exit code and events, `kubectl logs --previous`, config and secret mounts, probes, memory limit (exit 137 means OOM kill or SIGKILL).
- **SSH stopped working:** security group port 22 from your IP, network ACL, route table and internet gateway, public IP changed after stop/start, `sshd` status and journal, disk or memory full; fallback is a session manager or serial console.
- **Disk 100% but `du` does not add up:** deleted files held open (`lsof +L1`), reserved blocks, mounts hiding data, Docker data, journald.
- **Pipeline works locally, fails on the agent:** environment drift (tool versions, env vars, permissions, network); fix by running builds in a container so the environment is identical.
- **Image grew from 200 MB to 2 GB:** `docker history`, build tools in the final stage, missing `.dockerignore`, caches not cleaned in the same layer.
- **Certificate expired overnight:** nothing renewed it; use automatic renewal (Caddy, cert-manager) plus an expiry alert.

The deeper versions of these live in the Linux, Kubernetes, SRE and CI/CD lessons; here you practise saying them out loud.

<!-- simple: Most scenarios are variations of a few shapes. -->
<!-- deep: Down, slow, broken after deploy, full disk, access denied. -->

### Incident-flavoured scenarios and security under pressure
Interviewers like scenarios where speed tempts you to cut a security corner. Classic example: a production deploy fails with little output, so an engineer adds a verbose debug step that prints the bearer token and uploads the log as a pipeline artifact. The pipeline goes green, but anyone with repo access can now download a production token. A strong answer says: revoke and rotate the token immediately, delete the artifact, review the audit logs for use of that token, replace the debug step with quiet fail-fast output, restrict artifact access, and move to short-lived credentials. The takeaway you state: controls tend to break during outages, so rehearse a safe break-glass path before you need it.

A second family is the leaked secret or over-privileged service account: contain (revoke), investigate (what did it touch), eradicate (rotate and remove from history), recover, then add a preventive control (pre-commit secret scan, narrower RBAC, OIDC instead of stored keys).

<!-- simple: Interviewers like scenarios where speed tempts a shortcut. -->
<!-- deep: Mitigate safely and keep evidence. -->

### The system design round (small, DevOps flavour)
For DevOps roles, "design" rarely means a global chat app. It means "deploy this web app and make it reliable, secure and observable" or "design the CI/CD for a team of ten". Use a fixed worksheet and spend your time in this order:

1. **Requirements and constraints** (5 min): users, traffic, availability target, data sensitivity, budget, team size, compliance. Ask questions; state assumptions aloud.
2. **Back-of-envelope sizing** (3 min): requests per second, storage per month, number of replicas. Round aggressively and show the arithmetic.
3. **Core architecture** (10 min): draw clients, edge (DNS, TLS, proxy), compute, data, queue, and the pipeline that ships it.
4. **Failure modes** (5 min): what breaks first, what is the single point of failure, how do you recover, what are the RTO and RPO.
5. **Security** (3 min): identity and least privilege, secrets, network segmentation, supply chain scanning.
6. **Observability and operations** (3 min): SLIs and SLOs, alerts, logs, runbook, rollback.
7. **Cost and evolution** (2 min): what you would not build yet and when you would add it.

The key mark of seniority is restraint. One real project runbook makes this point: scale correctly on one VPS before scaling out, because every extra component adds failure modes and pages. At 1 million requests per day you average about 11.6 requests per second (1,000,000 divided by 86,400), which one well-tuned box handles. Saying "I would start with one box, Compose, Caddy and backups, and add Kubernetes when we have a second team or real autoscaling needs" scores better than drawing twelve services.

<!-- simple: Design in DevOps interviews is small and practical. -->
<!-- deep: Small systems with CI, rollout and monitoring. -->

### Behavioural answers with STAR (and what to do without a job history)
STAR stands for **Situation, Task, Action, Result**. Spend about 10 percent on situation and task, 60 percent on action (what *you* did, using "I"), and 30 percent on the result with a number and a lesson. Add one more beat, **Reflection**: what you would change. Behavioural questions test ownership, so avoid "we" for the actions that were yours and avoid blaming people.

You do not need a job to have stories. Use university projects, a team project where you were the DevOps person, a volunteer or church media or tech role, a side business, or a homelab. Example: a team project where you owned deployment is a legitimate "ownership" story. Prepare five stories that can be bent to many questions: a **failure** you owned, a **conflict** with a teammate, a **time you learned something fast**, a **time you improved a process** (automated a manual step), and a **time you handled pressure or an outage**.

<!-- simple: STAR is Situation, Task, Action, Result. -->
<!-- deep: Short context, long action, honest result. -->

### Blameless postmortems as interview material
A postmortem story is gold because it shows maturity. The structure to tell: impact (who and how long), timeline, root cause (a system cause, not a person), what went well, what went badly, and action items with owners. Say the phrase "we fixed the system, not the person". Two anti-patterns to avoid in your story: stopping at "rebooted and it went away", and blaming individuals. Run one real postmortem of your own fire-drill in the capstone lab so you have a true story.

<!-- simple: A postmortem story shows maturity. -->
<!-- deep: Blameless structure and lessons. -->

### Honesty, gaps and "I do not know"
Interviewers detect bluffing quickly, and one bluff poisons your other answers. The recoverable pattern is: state what you know, mark the boundary, and describe how you would find out. For example: "I have not run Istio in production. I understand it adds a sidecar for mutual TLS and traffic policy, and I tested strict mTLS on minikube. For a real rollout I would read the upgrade notes and start in one namespace." This turns a gap into evidence of learning ability. Never claim a tool you have not touched; interviewers love to ask "what was the hardest bug you hit with it".

<!-- simple: Bluffing is detected quickly. -->
<!-- deep: Say what you know, what you would check and how you would learn. -->

### Evidence over claims: your portfolio as work experience
For an early-career candidate the strongest asset is a small number of public, working projects. One app taken through the whole pipeline (containerised, CI with scans, deployed, monitored, with a runbook and a postmortem) beats ten half-finished tutorial repos. Each repo needs: a README with an architecture diagram, a one-command run (`docker compose up`), a "what I would do next" list, and no secrets in the history. Keep a "decisions" note (why Caddy, why Compose and not Kubernetes) because the interviewer will ask "why".

<!-- simple: A small portfolio is your work experience. -->
<!-- deep: Link repos, demos and write-ups. -->

### Questions you ask and negotiation basics
The last five minutes are scored too. Good questions are about the work, not the perks: how are incidents handled and is there on-call, what does a deploy look like today, what is the biggest reliability problem right now, how do juniors get mentored, how is success measured in the first 90 days. Avoid asking something the careers page answers. On offers: ask for the full range, compare on total compensation and growth, and be polite and specific. Do not accept or decline on the call; thank them and ask for a day.

<!-- simple: The last five minutes are scored too. -->
<!-- deep: Ask about the team, on-call and growth. -->

### Preparing without burning out: drill, do not cram
Memory is built by retrieval, not rereading. Turn the question banks into flashcards, answer them out loud with a timer, and review failed cards on a spaced schedule (1 day, 3 days, 7 days, 21 days). Mix topics instead of blocking one tool at a time, because interviews are mixed. Two weeks of 45 minutes a day beats one all-night session. Practise out loud: answers that feel perfect in your head often fall apart when spoken.

<!-- simple: Memory is built by retrieval, not rereading. -->
<!-- deep: Drill with questions, spaced over days. -->

### Running a mock interview that helps
Nobody learns to swim by reading about water. A **mock interview** is the shallow end: real questions, a real clock, a real person, and nothing to lose. Three good ones will teach you more than another week of notes.

**Set it up like the real thing.** One hour, camera on, no notes, a partner who asks and does not help. If you have no partner, an AI assistant can play the interviewer. Tell it to ask one question at a time, to push back once on every answer, and to score you only at the end.

| Minutes | Round | Example |
|---|---|---|
| 5 | Introduction | "Tell me about a pipeline you built" |
| 15 | Troubleshooting | "The site returns 502 since the last deploy. Go." |
| 20 | Design | "Take this app from one server to ten thousand users" |
| 10 | Behaviour | "Tell me about a mistake you made" |
| 10 | Feedback | with the score card below |

**Score what an interviewer scores**, from 1 to 4:

1. Did you **ask** before answering?
2. Did you **think aloud**, so they could follow you?
3. Was your **method** in order: symptoms, scope, recent changes, one test at a time?
4. Was it **correct**, and did you name the trade-off?
5. Did you say "**I do not know, here is how I would find out**" when it was true?

Record it and watch it once. It is uncomfortable, and it is where you hear yourself say "basically" nineteen times.

Then fix **one** thing before the next one. Not five. If your method was messy, do ten troubleshooting questions with the order written on a card. If you froze, practise the first sentence only: "Let me make sure I understand. Who is affected, and since when?"

Be honest in every round. Say what you did in a lab and what you did at work. Interviewers check, and "I built this in my own lab, and here is the repository" is a strong answer.

<!-- simple: You do not learn to swim from a book. Get in at the shallow end, with a friend who will tell you the truth. -->
<!-- deep: Practice under conditions like the real test transfers better, and quick, specific feedback on one skill improves it faster than general remarks. Keep your score cards. A pattern over three interviews tells you more than any single score. -->

### Rapid-fire bank: one-line prompts by area
Use this as a cross-topic warm-up. Each prompt is a cue to answer in one sentence; the full answers sit in the lessons named in brackets. Treat any prompt you hesitate on as a flashcard.

- Linux and scripting: why not `chmod 777`, what `set -euo pipefail` does, how you find what holds a port (`ss -ltnp`), what a zombie process is. [Linux, Scripting]
- Networking: what happens when you type a URL, `/27` size, refused versus timed out, security group versus network ACL. [Networking]
- Git: merge versus rebase, recover a lost commit with `reflog`, what branch protection enforces. [Git]
- Docker: image versus container, CMD versus ENTRYPOINT, why not run as root, why `latest` is risky. [Docker, Container security]
- CI/CD: CI versus delivery versus deployment, why tag with the commit SHA, where secret scans run. [CI/CD, Jenkins, GitLab]
- Kubernetes: Deployment versus StatefulSet, requests versus limits, liveness versus readiness, why Secrets are not encryption. [Kubernetes, K8s security]
- IaC: Terraform state risk, `plan` versus `apply`, idempotency in Ansible. [Terraform, Ansible]
- Cloud: IAM role versus user, public versus private subnet, how you avoid stored cloud keys in CI. [AWS, Other clouds]
- Observability and SRE: SLI versus SLO, burn-rate alerts, the three pillars, golden signals. [Observability, SRE]
- Security: CIA triad, hashing versus encryption, SAST versus DAST, zero trust, least privilege in a pipeline. [Security foundations, DevSecOps]
- Process: DORA metrics, incident versus problem, why a "DevOps team" can be an anti-pattern, what shift left means. [Intro, Enterprise]
- Architecture and AI: reverse proxy versus API gateway, when not to use microservices, what a safe first AI-for-ops project is. [Architecture, AI DevOps]

<!-- simple: Rapid-fire prompts warm you up across areas. -->
<!-- deep: One-line cues for quick recall. -->

## Commands and examples
### First five minutes on a sick Linux server
Run this read-only triage when the scenario says "the server is slow or down". It captures evidence before you change anything. Narrate what each line rules out.

```bash
#!/usr/bin/env bash
# triage.sh - read-only snapshot; safe to run on a live box
set -u                                  # fail on unset variables
uptime                                  # load average: three numbers show the trend (1/5/15 min)
free -h                                 # real usage = used minus cache; swap use matters too
df -h                                   # disk space per filesystem (reserved blocks can show 100%)
df -i                                   # inodes; millions of small files can exhaust them
ss -ltnp                                # which process listens on which port
systemctl --failed                      # units that failed since boot
journalctl -p err -b --no-pager | tail -n 30   # recent errors from this boot
dmesg -T | grep -i -E 'out of memory|killed process' | tail -n 5   # OOM killer evidence
ps -eo pid,ppid,cmd,%cpu,%mem --sort=-%cpu | head -n 8   # top CPU consumers
```

**Predict first.** <code>df -h</code> shows 60% used, but programs say "No space left on device". Which command explains it?

<details><summary>Check your prediction</summary><code>df -i</code>. The disk may be out of inodes, which happens with millions of tiny files. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The script only reads, so it is safe on a live server.
2. Three load numbers show the trend: rising if the first is highest.
3. <code>ss -ltnp</code> lists what is listening, and <code>systemctl --failed</code> lists broken services.
4. The <code>dmesg</code> line looks for programs killed for using too much memory.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
set -u                                  # fail on ___ variables
```
<details><summary>Check the blanks</summary><code>unset</code></details>

### Trace a 503 through Kubernetes
Use this when a pod is Running but users see errors. It follows the request path in order.

```bash
kubectl get pods,svc,ingress -n demo                     # is everything present, and is the pod READY (1/1)?
kubectl get endpointslices -n demo -l kubernetes.io/service-name=api   # empty = selector or readiness problem
kubectl describe svc api -n demo                         # check selector and targetPort against pod labels and port
kubectl get pod -n demo -l app=api --show-labels         # do the labels match the Service selector?
kubectl logs deploy/api -n demo --tail=50                # does the app log errors or listen on the wrong port?
kubectl describe ingress web -n demo                     # host, path and backend service name correct?
kubectl exec -n demo deploy/api -- wget -qO- localhost:8080/health   # test from inside the pod (if the image has wget)
kubectl get networkpolicy -n demo                        # a policy may be blocking ingress traffic to the pod
```

**Predict first.** The pod is Running but <code>0/1</code> ready. What do the EndpointSlices show?

<details><summary>Check your prediction</summary>No ready address, so the Service has nowhere to send traffic, and the visitor gets a 503. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Start wide: do the pod, Service and Ingress exist?
2. Then compare the Service's selector and port with the pod's.
3. Logs and a test from inside the pod show whether the app itself works.
4. Policies come last, because they block silently.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl get ___,svc,ingress -n demo                     # is everything present, and is the pod READY (1/1)?
```
<details><summary>Check the blanks</summary><code>pods</code></details>

### Debug CrashLoopBackOff and exit code 137
Exit code 137 means the process received SIGKILL, commonly from the out-of-memory killer. Prove it before you raise limits.

```bash
kubectl describe pod api-7d9f -n demo | grep -A6 'Last State'   # reason (OOMKilled?) and exit code
kubectl logs api-7d9f -n demo --previous                        # logs from the crashed container, not the new one
kubectl get pod api-7d9f -n demo -o jsonpath='{.spec.containers[0].resources}'  # requests and limits
kubectl top pod -n demo                                         # needs metrics-server; shows actual usage
docker inspect --format '{{.State.OOMKilled}} {{.State.ExitCode}}' myapp   # same check for a plain Docker container
```

**Predict first.** The reason is <code>OOMKilled</code> with code 137. Is it a bug in the code?

<details><summary>Check your prediction</summary>Maybe, but first compare the limit with real use. The container used more memory than allowed: the limit is too low or the app leaks. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>Last State</code> shows how the previous container ended.
2. <code>--previous</code> reads the crashed container's log, not the new one's.
3. 137 is 128 plus 9, meaning the process was killed.
4. <code>kubectl top</code> shows current use, if metrics-server is installed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ pod api-7d9f -n demo | grep -A6 'Last State'   # reason (OOMKilled?) and exit code
```
<details><summary>Check the blanks</summary><code>describe</code></details>

### Find what is eating the disk (including deleted-but-open files)
When `du` and `df` disagree, a process is usually holding a deleted file open.

```bash
sudo du -xh --max-depth=1 / 2>/dev/null | sort -h | tail -n 8   # biggest top-level dirs on this filesystem only (-x)
sudo lsof +L1 | head                    # files with link count 0: deleted but still open
docker system df                        # space used by images, containers, volumes
sudo journalctl --vacuum-size=200M      # cap the journal size
# fix a held-open log without a restart: truncate through the file descriptor
# sudo truncate -s 0 /proc/<pid>/fd/<fd>
```

**Predict first.** You deleted a 20 GB log, but the disk is still full. Why?

<details><summary>Check your prediction</summary>A program still has the file open. The space is freed only when it closes the file or restarts. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>du -x</code> stays on one filesystem and shows the biggest folders.
2. <code>lsof +L1</code> lists files that are deleted but open.
3. Docker and the journal are two other common causes.
4. Truncating through <code>/proc/&lt;pid&gt;/fd/&lt;fd&gt;</code> empties the file without a restart.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo du -xh --max-depth=1 / 2>/dev/null | ___ -h | tail -n 8   # biggest top-level dirs on this filesystem only (-x)
```
<details><summary>Check the blanks</summary><code>sort</code></details>

### Recover from a Git mistake out loud
Interviewers ask "you ran `git reset --hard`, can you get the work back?" Show you know the reflog.

```bash
git reflog                              # list where HEAD has been, even after a reset
git branch rescue HEAD@{2}              # create a branch at the lost commit (pick the right entry)
git switch rescue                       # inspect it
git revert <bad-sha>                    # for a shared branch, add an undo commit instead of rewriting history
```

**Predict first.** You ran <code>git reset --hard</code> and lost two commits. Are they gone?

<details><summary>Check your prediction</summary>No. The reflog remembers where HEAD was, and a branch on that entry brings them back. Work you never committed is gone. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>git reflog</code> lists recent positions.
2. <code>git branch rescue HEAD@{2}</code> marks the lost commit; choose the number from your own list.
3. <code>git revert</code> adds an opposite commit, which is safe on a shared branch.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git reflog                              # ___ where HEAD has been, even after a reset
```
<details><summary>Check the blanks</summary><code>list</code></details>

### A two-minute pipeline you can defend (GitHub Actions)
Keep one small workflow in your portfolio that matches your spoken story. Pin actions to a major version and keep permissions minimal.

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read                          # least privilege for the default token
jobs:
  test-and-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm                      # speeds up repeat runs
      - run: npm ci                       # reproducible install from the lockfile
      - run: npm test
      - name: Build image
        run: docker build -t status-board:${{ github.sha }} .   # tag by commit SHA, never latest
      - name: Scan image
        uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25   # v0.36.0, pinned by commit
        with:
          image-ref: status-board:${{ github.sha }}
          severity: HIGH,CRITICAL
          exit-code: "1"                  # fail the pipeline on findings
```

**Predict first.** An interviewer asks what happens after the scan passes. What is the honest answer?

<details><summary>Check your prediction</summary>Nothing yet. This pipeline tests, builds and scans. Pushing and deploying would be the next steps. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The token can only read.
2. <code>npm ci</code> installs exactly what the lockfile says.
3. The image is tagged with the commit.
4. <code>exit-code: &quot;1&quot;</code> makes serious findings fail the job.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
contents: read                          # ___ privilege for the default token
```
<details><summary>Check the blanks</summary><code>least</code></details>

### Check certificate expiry (a classic "overnight outage" prevention)
Use this to show you monitor expiry instead of trusting renewal blindly.

```bash
# days until the certificate expires
end=$(echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null \
  | openssl x509 -noout -enddate | cut -d= -f2)      # e.g. "Mar  1 12:00:00 2027 GMT"
echo $(( ( $(date -d "$end" +%s) - $(date +%s) ) / 86400 )) days left
```

**Predict first.** The script prints <code>-3 days left</code>. What does that mean?

<details><summary>Check your prediction</summary>The certificate expired three days ago. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>echo |</code> closes the connection so the command ends.
2. <code>x509 -enddate</code> prints the last valid date, and <code>cut</code> keeps the part after <code>=</code>.
3. <code>date +%s</code> turns both dates into seconds, and 86400 seconds make a day.
4. Run it daily and warn at 30 days.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Write the first line of "Check certificate expiry (a classic "overnight outage" prevention)": ___
```
<details><summary>Check the blanks</summary><code>key</code></details>

### Back-of-envelope sizing in Python
Do the arithmetic aloud in a design round. This tiny script keeps your numbers consistent while practising.

```python
# sizing.py - usage: python3 sizing.py 1000000 2
import sys

requests_per_day = int(sys.argv[1])          # e.g. 1,000,000
kb_per_response = float(sys.argv[2])         # average payload in KB

avg_rps = requests_per_day / 86_400          # seconds per day
peak_rps = avg_rps * 10                      # rule of thumb: peak is 5-10x average
egress_gb_month = requests_per_day * 30 * kb_per_response / 1_048_576

print(f"average {avg_rps:.1f} req/s, plan for peak {peak_rps:.0f} req/s")
print(f"egress about {egress_gb_month:.0f} GB/month")
# one API replica often handles 100-300 req/s for simple endpoints (measure with k6)
print("replicas for peak at 150 req/s each:", max(2, round(peak_rps / 150 + 0.5)))
```

**Predict first.** One million requests a day at 2 KB each. Guess the average rate, the peak and the number of replicas.

<details><summary>Check your prediction</summary>About 11.6 a second on average, 116 at peak, roughly 57 GB a month, and 2 replicas. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. A day has 86,400 seconds.
2. Peak is taken as ten times the average, a rule of thumb to say aloud.
3. 1,048,576 KB make one GB.
4. <code>max(2, ...)</code> keeps two copies even when one would do, so one can fail.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
kb_per_response = ___(sys.argv[2])         # average payload in KB
```
<details><summary>Check the blanks</summary><code>float</code></details>

### Design-round worksheet (copy into your notes)
Paste this at the start of any design practice so you never forget a step.

```markdown
# Design: <system name>
## 1 Requirements
- Users / traffic:        - Availability target (SLO):
- Data sensitivity:       - Budget / team size:
- Assumptions (say them aloud):
## 2 Sizing
- req/s avg and peak:     - storage per month:     - replicas:
## 3 Architecture (draw: client > edge > compute > data, plus pipeline)
## 4 Failure modes
- SPOF:   - recovery steps:   - RTO / RPO:
## 5 Security
- identity and least privilege:   - secrets:   - network:   - supply chain:
## 6 Observability and ops
- SLIs/SLOs:   - alerts:   - runbook:   - rollback:
## 7 Not building yet (and when I would)
```

**Predict first.** You have 45 minutes. Why fill in section 1 before drawing?

<details><summary>Check your prediction</summary>The design depends on the numbers. Without users, target and budget you may design for the wrong problem. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Say assumptions aloud so the interviewer can correct them.
2. Sizing turns traffic into servers and storage.
3. Failure and security come after the drawing.
4. Section 7 shows judgement: what you leave out, and when you would add it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Write the first line of "Design-round worksheet (copy into your notes)": ___
```
<details><summary>Check the blanks</summary><code>key</code></details>

### A small architecture to sketch in Mermaid
Rehearse drawing this in under five minutes; it is the baseline "one app, done right" answer.

```mermaid
flowchart TD
    U[Users] --> C[Caddy TLS 80 and 443]
    C --> W[web]
    C --> A[api x2]
    A --> D[(Postgres)]
    A --> R[(Redis)]
    G[GitHub Actions] --> REG[Registry]
    REG --> VPS[Deploy by tag]
    M[Prometheus and Grafana] -.scrape.-> A
    D --> B[Nightly backup off site]
```

**Predict first.** What is the single point of failure in this sketch?

<details><summary>Check your prediction</summary>The one server, and Postgres on it. Two API copies help with crashes but not if the machine dies. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Visitors reach only Caddy.
2. The API reads from Postgres and Redis.
3. Deployment goes from GitHub Actions to a registry to the server.
4. Backups go off site, which is what saves the data.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
U[Users] --> C[___ TLS 80 and 443]
```
<details><summary>Check the blanks</summary><code>Caddy</code></details>

### STAR story template
Fill in five of these and keep each under two minutes when spoken.

```markdown
## Story: <theme, e.g. failure I owned>
- **Situation (1 sentence):** Team project, our deploy was a manual SSH copy.
- **Task (1 sentence):** I was the DevOps owner and had to make releases repeatable.
- **Action (3-4 bullets, "I"):** wrote a Dockerfile; built a GitHub Actions pipeline; added a rollback by image tag; documented it.
- **Result (number):** release time 40 min to 6 min; zero failed releases in 8 weeks.
- **Reflection:** I should have added a smoke test earlier; the first bad release was caught by users.
- **Can bend to:** ownership, process improvement, learning fast, pressure.
```

**Predict first.** Which part should take most of your time?

<details><summary>Check your prediction</summary>Action, told with "I". The interviewer is hiring you and wants to know what you did yourself. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Situation and task are one sentence each.
2. The result has numbers: 40 minutes to 6.
3. The reflection admits a mistake and what you learned.
4. "Can bend to" lists other questions the same story answers.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- **Situation (1 ___):** Team project, our deploy was a manual SSH copy.
```
<details><summary>Check the blanks</summary><code>sentence</code></details>

### Flashcard drill runner with spaced review
Turn any lesson's Interview questions into a local drill. Cards live in a JSON file; wrong answers come back sooner.

```python
# drill.py - usage: python3 drill.py cards.json
import json, sys, random, time, pathlib

path = pathlib.Path(sys.argv[1])
cards = json.loads(path.read_text())        # [{"q": "...", "a": "...", "box": 0, "due": 0}]
gaps = [1, 3, 7, 21]                        # days between reviews per box

now = time.time()
due = [c for c in cards if c.get("due", 0) <= now]
random.shuffle(due)                         # mix topics: interleaving beats blocked practice
for c in due[:15]:                          # 15 cards per session keeps it sustainable
    print("\nQ:", c["q"])
    input("Answer out loud, then press Enter ")
    print("A:", c["a"])
    ok = input("Did you get it? (y/n) ").strip().lower() == "y"
    box = min(c.get("box", 0) + 1, len(gaps) - 1) if ok else 0
    c["box"], c["due"] = box, now + gaps[box] * 86400

path.write_text(json.dumps(cards, indent=2))
print("\nDone. Cards left due now:", len([c for c in cards if c["due"] <= time.time()]))
```

**Predict first.** A card in box 2 is answered wrongly. When do you see it again?

<details><summary>Check your prediction</summary>Tomorrow. A wrong answer sends it to box 0, and that gap is 1 day. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. <code>due</code> keeps only cards whose time has come.
2. Shuffling mixes the topics, and 15 cards keep it short.
3. A right answer moves the card up: 3, 7, then 21 days.
4. The file is saved at the end, so finish the session to keep progress.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, sys, random, time, pathlib
```
<details><summary>Check the blanks</summary><code>json</code></details>

### Extract Q and A pairs from the lessons into cards
Build the card file from the lesson markdown so your bank grows when the lessons do.

```bash
python3 - <<'PY'
# builds cards.json from every "**Q:** ... **A:** ..." pair under /home/claude/lessons (adjust the path)
import re, json, glob
cards = []
for f in sorted(glob.glob("lessons/*.md")):
    text = open(f, encoding="utf-8").read()
    for q, a in re.findall(r"\*\*Q:\*\*\s*(.+?)\s*\n\*\*A:\*\*\s*(.+?)(?=\n\*\*Q:\*\*|\n## |\Z)", text, re.S):
        cards.append({"q": q.strip(), "a": a.strip(), "box": 0, "due": 0})
json.dump(cards, open("cards.json", "w"), indent=2)
print(len(cards), "cards")
PY
```

**Predict first.** A lesson writes <code>&#42;&#42;Question:&#42;&#42;</code> where the pattern expects <code>&#42;&#42;Q:&#42;&#42;</code>. Are its cards included?

<details><summary>Check your prediction</summary>No. The pattern looks for exactly <code>&#42;&#42;Q:&#42;&#42;</code> and <code>&#42;&#42;A:&#42;&#42;</code>. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>glob</code> finds the lesson files.
2. <code>re.S</code> lets an answer run over several lines.
3. The last part of the pattern stops at the next question or heading.
4. Each card starts in box 0, due now.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
import re, ___, glob
```
<details><summary>Check the blanks</summary><code>json</code></details>

### Schedule a daily 20-minute drill and a mock-interview timer
A reminder you cannot ignore beats good intentions. The timer enforces the 90-second answer limit.

```bash
# remind yourself every weekday at 19:00 (edit with: crontab -e)
# 0 19 * * 1-5 notify-send "Interview drill" "20 minutes: python3 ~/prep/drill.py ~/prep/cards.json"

# 90-second answer timer; speak while it runs, stop when it beeps
timer() { s=${1:-90}; for ((i=s;i>0;i--)); do printf "\r%3ds " "$i"; sleep 1; done; printf "\a\nTime\n"; }
timer 90
```

**Predict first.** The cron line runs but no message appears. Why might that be?

<details><summary>Check your prediction</summary>Cron jobs have no link to your desktop, so <code>notify-send</code> may not know where to show it. A phone reminder is simpler. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>0 19 &#42; &#42; 1-5</code> means 19:00 on weekdays.
2. The function takes a number of seconds, with 90 as the default.
3. <code>\r</code> rewrites the same line and <code>\a</code> beeps.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Write the first line of "Schedule a daily 20-minute drill and a mock-interview timer": ___
```
<details><summary>Check the blanks</summary><code>key</code></details>

### Portfolio README skeleton
Recruiters read the first screen only. Put the proof there.

```markdown
# Status Board - one app through a full DevOps pipeline
![architecture](docs/architecture.png)

**Run it:** `docker compose up -d` then open http://localhost:8080
**What it shows:** multi-stage Docker builds, GitHub Actions CI with Trivy, Caddy TLS,
Prometheus and Grafana, a runbook, and a blameless postmortem of a fire drill.

## Decisions
- Compose, not Kubernetes: one box is enough at this scale (see docs/decisions.md).
- Image tags = commit SHA; no `latest` anywhere.

## Reliability
- SLO: 99.5% of /api/health requests succeed over 30 days.
- Runbook: docs/runbook.md. Postmortem: docs/postmortem-001.md.

## What I would do next
- Move to Argo CD, add OIDC to the cloud, add tracing.
```

**Predict first.** Why list what you decided not to use?

<details><summary>Check your prediction</summary>It shows judgement. "One box is enough at this scale" tells more than a list of tools. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The picture and one command come first.
2. "What it shows" names skills a recruiter searches for.
3. The reliability target is a number you can check.
4. The next steps show you know its limits.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
**What it shows:** multi-stage ___ builds, GitHub Actions CI with Trivy, Caddy TLS,
```
<details><summary>Check the blanks</summary><code>Docker</code></details>

### Scan your repo history for secrets before an interviewer does
Run this before making any repo public; it shows you treat leaks seriously.

```bash
docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:latest detect --source /repo --verbose   # scans full git history
git log --all --oneline -- .env 2>/dev/null | head      # was an .env file ever committed?
# if anything is found: rotate the secret first, then clean history (git filter-repo) if needed
```

**Predict first.** The second command prints one commit. What do you do?

<details><summary>Check your prediction</summary>An <code>.env</code> file was once committed. Treat every value in it as leaked: change them first, then clean the history. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The container reads your repository with nothing to install.
2. <code>git log --all -- .env</code> finds commits on any branch that touched the file.
3. Cleaning changes every later commit, so it comes last.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:___ detect --source /repo --verbose   # scans full git history
```
<details><summary>Check the blanks</summary><code>latest</code></details>

## Try it
### Lab 1: Build your question bank and run a first drill
Goal: turn the lessons into a flashcard bank and survive a 15-card drill.
1. Create a folder `~/prep` and copy the lessons folder or point the extraction script at it.
2. Run the "extract Q and A pairs" snippet to create `cards.json`.
3. Save `drill.py` from this lesson and run `python3 drill.py cards.json`.
4. Answer 15 cards out loud, honestly marking `n` when you hesitated.
5. Run it again the next day and confirm only due cards appear.

**Verify:** `python3 -c "import json;c=json.load(open('cards.json'));print(len(c), sum(1 for x in c if x['box']==0))"` prints the card count (well over 200) and a count of cards still in box 0; after your drill, some cards show a later `due` time.

### Lab 2: A broken box and a spoken diagnosis
Goal: practise the troubleshooting method on a safe, local, deliberately broken service.
1. Start a container that will fail the usual way: `docker run -d --name sick --memory 20m --restart no python:3.12-slim python -c "a=bytearray(200_000_000)"`.
2. Without looking at hints, say aloud the method: scope, evidence, divide, hypothesis, fix, verify.
3. Collect evidence: `docker ps -a`, `docker logs sick`, `docker inspect --format '{{.State.OOMKilled}} {{.State.ExitCode}}' sick`.
4. Form the hypothesis (memory limit too low versus a leak), then test it by re-running with `--memory 512m`.
5. Write a three-line incident note: impact, root cause, prevention.

**Verify:** the first run shows `true 137` from the `inspect` command, and after re-running with `--memory 512m` the container exits with code `0`.

### Lab 3: A 30-minute design round with a timer
Goal: complete the design worksheet for "host a small API for 50,000 users per day, safely".
1. Copy the design-round worksheet into `design-1.md` and start a 30-minute timer.
2. Run `python3 sizing.py 50000 3` and write the sizing line in section 2.
3. Draw the architecture with Mermaid (reuse the example and change what you need).
4. Fill in failure modes (what happens when the database host dies) and an RTO and RPO you can justify.
5. Add one security control per layer and one thing you will not build yet.
6. Record yourself explaining it in five minutes and listen back.

**Verify:** `grep -c '^## ' design-1.md` prints `7` (all seven sections present), your sizing output shows an average well under 5 req/s, and your recording stays under five minutes.

### Lab 4: Five STAR stories and one mock behavioural round
Goal: create a story bank you can bend to any behavioural question.
1. Write five stories using the STAR template: a failure, a conflict, fast learning, a process improvement, and pressure.
2. For each, add a number in the Result and one honest Reflection.
3. Cut each to two minutes when spoken; use the timer function at 120 seconds.
4. Ask a friend (or record yourself) to throw these questions in random order: "tell me about a failure", "a time you disagreed", "something you automated", "a deadline you nearly missed".
5. For each question pick the best story and bend the first and last sentences to fit.

**Verify:** `grep -c 'Result' stories.md` prints `5`, every story contains a number (for example `grep -E '[0-9]' stories.md | wc -l` is at least 5), and no recording runs over two minutes.

### Lab 5: Capstone, interview pack for the status-board project
Goal: take the running project app (a small status board: web, API, database) through the pipeline once more, then package it as interview evidence.
1. Make sure the app runs with `docker compose up -d` behind Caddy and that `curl -i localhost:8080/api/health` returns `200`.
2. Add the CI workflow from this lesson and push it to a GitHub repo; open a pull request and confirm the workflow runs the tests and the image scan.
3. Run the secrets scan from this lesson on the full history and fix any finding.
4. Run a fire drill: `docker compose stop api`, observe the 502 and your alert, restore it, then write `docs/postmortem-001.md` with impact, timeline, root cause, what went well and badly, and two action items.
5. Write `docs/runbook.md` (symptom, check, fix) and `docs/decisions.md` (why Compose, why Caddy, why SHA tags).
6. Add the README skeleton, an architecture diagram, and a two-minute spoken pipeline script.
7. Do a full 20-minute mock: two-minute pipeline story, one scenario from the catalogue, the 30-minute design on this same app (compressed), and one STAR story drawn from the fire drill.

**Verify:** `curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/api/health` prints `200`; the GitHub Actions run shows a green check; `ls docs/` lists `runbook.md`, `decisions.md` and `postmortem-001.md`; the gitleaks scan prints `no leaks found`.

## Common mistakes
- **You ramble for five minutes on a definition** — no answer shape → use claim, example, trade-off and stop at 90 seconds; let them ask for more.
- **You jump to a fix in the scenario round** — you skipped scoping and evidence → say the method aloud first, ask what changed, and name what you would check before touching anything.
- **You answer "reboot it" or "restart the pod"** — a reboot destroys evidence and hides the cause → capture logs, metrics and state first; reboot only as a last resort and say so.
- **You bluff on a tool you have not used** — fear of looking junior → state what you know, mark the boundary, and describe how you would learn it; follow-ups expose bluffs.
- **Every behavioural answer uses "we"** — the interviewer cannot see your contribution → use "I" for your actions and "we" only for team results.
- **Your story has no result or number** — you stopped at the action → add a measurable outcome (time saved, errors reduced) and one honest reflection.
- **You draw twelve services for a small app** — you equated complexity with skill → start with the simplest design that meets the requirement and say when you would add more.
- **You skip requirements in the design round** — nerves → spend the first five minutes asking about users, availability, data sensitivity and budget, and state assumptions.
- **You forget security and cost in design** — you stopped at "it works" → keep the worksheet and tick every section: security, observability, cost, failure modes.
- **A portfolio repo exposes a key in its history** — the secret was committed once and "deleted" later → scan the full history with gitleaks, rotate the secret, and clean history before going public.
- **You studied one topic at a time and fail mixed questions** — blocked practice feels easy but does not transfer → shuffle your cards and mix Linux, Git, Kubernetes and security in one session.
- **You cram the night before** — rereading feels productive but fades quickly → drill daily with spaced review and practise answers out loud.
- **You blame a teammate or a past employer in the failure story** — it signals low ownership → describe the system and process cause, what you did, and what you changed.
- **You finish with "no questions"** — you treat the interview as one-way → prepare five questions about on-call, deploys, reliability pain and mentoring.

## Security notes
- Treat your practice labs the same as production: never paste real tokens, cloud keys or customer data into flashcards, notes, screenshots or demo videos.
- Scan your portfolio repositories and full git history for secrets before making them public; rotate anything found, because deleting a file does not remove it from history.
- Do not claim certifications, employers or production experience you do not have; background checks and technical follow-ups verify claims, and honesty protects your reputation.
- Use least privilege in demo infrastructure: a deploy user instead of root, short-lived or OIDC credentials, no `0.0.0.0/0` on SSH, and non-root containers. Interviewers look for these defaults.
- In incident scenarios, describe containment before investigation for credential leaks: revoke and rotate first, then review audit logs for misuse.
- Be careful with debug output in pipelines: verbose HTTP clients print authorization headers and uploaded artifacts persist, so a debugging step can become a leak.
- Keep your demos and take-home solutions free of employer or client confidential material; build on public sample data only.
- When a take-home asks you to run an unknown script or Docker image, read it first and run it in a disposable VM or container, not on your main laptop.
- Give your own accounts (GitHub, cloud, email) MFA before applying for jobs; a compromised account during a job search is costly.
- Free cloud tiers can bill you after a mistake; set budget alerts and destroy demo resources the same day.

## Interview questions
**Q:** How do you structure a spoken answer to a technical question?
**A:** In three beats: a one-sentence claim, one concrete example from something I built, and a trade-off or limitation. I stop at about 90 seconds and let the interviewer pull for more detail.

**Q:** Walk me through your approach to any production incident you have never seen before.
**A:** I scope the impact and ask what changed, stabilise or roll back if users are hurt, gather evidence before touching anything, divide the problem to rule out whole classes of causes, test one hypothesis at a time, verify the fix with the same check that showed the symptom, then write a blameless postmortem.

**Q:** Why do many interviewers dislike "I would reboot it" as a first answer?
**A:** A reboot destroys the evidence (memory state, process list, logs in tmpfs) and often hides a problem that will come back. I capture data first and reboot only as a last resort, and I say why.

**Q:** Design a deployment for a small web app serving 50,000 users a day. What do you do first?
**A:** I ask requirements: availability target, data sensitivity, budget, team size. Then I size it (about 0.6 requests per second average, maybe 6 at peak), which a single well-run host can serve, so I start with Docker Compose behind a TLS reverse proxy, backups, monitoring and a CI pipeline, and name when I would move to Kubernetes.

**Q:** When would you not draw a Kubernetes cluster in a design round?
**A:** When the load, team size and availability needs are small. Extra components add failure modes and on-call pages. I would explain the trigger for adding it: multiple teams, real autoscaling needs, or high availability across machines.

**Q:** How do you size a system on the back of an envelope?
**A:** Convert daily requests to requests per second by dividing by 86,400, assume peak is 5 to 10 times the average, divide by what one replica handles (measured with a load test), and add redundancy so one node can fail. I show the arithmetic aloud and round generously.

**Q:** Tell me about a time something you built failed.
**A:** I pick a real failure I owned, state the situation briefly, explain what I did to contain and fix it, give the result with a number, and finish with the lasting change (a test, a check, a runbook). I avoid blaming people and avoid a story where nothing was learned.

**Q:** You have no work experience. Why should we believe you can run production systems?
**A:** I can show evidence: a repo that takes one app through CI, scans, deployment, monitoring, a runbook and a postmortem of a fire drill I ran on purpose. I am explicit about what was local and what I have not done yet, and I show how I learn quickly.

**Q:** What do you do when you do not know the answer?
**A:** I say what I do know, mark the boundary honestly, and describe how I would find out and what I would test first. That shows learning ability, whereas a bluff gets exposed by the next follow-up question.

**Q:** Describe a conflict with a teammate and how you resolved it.
**A:** I describe the disagreement about a technical decision, how I listened and tested each option with data, what we chose, and what I learned. I keep it about the problem, not the person, and I show I can disagree and still commit.

**Q:** A deploy broke production ten minutes after release. What do you do, in order?
**A:** Stop the bleeding first: roll back to the previous image tag or revert the commit, then confirm recovery on the same health check. After that I investigate with logs and the diff, write a blameless postmortem, and add a guard (test, canary or smoke test) so the same release cannot reach everyone again.

**Q:** An engineer added a debug step to the pipeline that printed a token and uploaded the log as an artifact. What now?
**A:** Revoke and rotate the token immediately, delete the artifact, review the provider audit log for any use of that token, then replace the step with quiet output and restrict artifact access. Longer term I move to short-lived credentials and rehearse a safe break-glass path.

**Q:** Which is more important in a small team: more tools or better process?
**A:** Process and visibility first. Make work visible, limit work in progress and find the real bottleneck before buying tools; a tool added to a broken process automates the confusion. I add tools when a measured pain, such as slow feedback or manual releases, justifies them.

**Q:** How would you introduce CI/CD to a team that deploys by hand?
**A:** Start with the most painful, repeatable step, usually build and test on every pull request, show the time saved, then add branch protection, artifact versioning and an automated deploy to a test environment. Small visible wins build trust faster than a big-bang rewrite.

**Q:** How do you decide what to alert on and what to ignore?
**A:** I page on user-visible symptoms tied to an SLO (error rate, latency) and send causes (CPU, disk trends) to tickets or dashboards. An alert nobody acts on is deleted or tuned, because noise trains people to ignore the real one.

**Q:** Tell me about something you automated. What was the measurable result?
**A:** I describe the manual task, the script or pipeline I wrote, and the saving in minutes or errors, such as a release that went from about 40 minutes of copying to a 6-minute pipeline. I mention how I tested it and what I would harden next.

**Q:** What would you do in your first 90 days in this role?
**A:** Listen and map the system: read runbooks, shadow on-call, list the top three reliability or delivery pains with data. Then deliver one small improvement (a flaky test fixed, a runbook written, a manual step automated) and share what I learned.

**Q:** What questions do you ask the interviewer at the end?
**A:** About the work: how incidents and on-call are handled, what a deploy looks like today, the biggest reliability problem right now, how juniors are mentored, and how success is measured in the first quarter. These questions show I think like an owner.

**Q:** Rank a candidate who knows many tools but cannot explain why they chose them against one who knows fewer but explains trade-offs. Who do you hire?
**A:** The second. Tools change every few years; judgement transfers. In my own projects I keep a decisions note with why I chose each tool and what I traded away.

## Quiz
### In a scenario round you are told "the website is down". What is the best first step?
- [ ] Reboot the server to clear any bad state
- [x] Scope the impact, ask what changed recently, and gather evidence before changing anything
- [ ] Immediately increase the instance size
- [ ] Delete the last deployment and redeploy from scratch
> A method that scopes first and collects evidence avoids destroying clues and shows structured thinking.

### Which answer shape best fits a 90-second technical answer?
- [ ] Full definition, history of the tool, every option, then the example
- [ ] Only a one-word answer so the interviewer must ask follow-ups
- [x] Claim, one concrete example, then a trade-off
- [ ] A list of commands without explanation
> Claim, example and trade-off is short, personal and shows depth without rambling.

### In STAR, which part should take the most time?
- [ ] Situation
- [ ] Task
- [x] Action (what you personally did)
- [ ] The interviewer's feedback
> Interviewers score your personal actions most, so Action gets about 60 percent of the story.

### A design question describes 1,000,000 requests per day. Roughly what is the average request rate?
- [ ] About 1 request per second
- [x] About 12 requests per second
- [ ] About 120 requests per second
- [ ] About 1,200 requests per second
> 1,000,000 divided by 86,400 seconds is about 11.6 requests per second.

### Why does a strong candidate sometimes choose a single host with Compose over Kubernetes in a design round?
- [ ] Kubernetes cannot run web applications
- [ ] Compose is always more secure
- [x] Extra components add failure modes, so complexity should match real needs
- [ ] Interviewers only accept Compose answers
> Restraint shows judgement: start simple and name the trigger for adding more.

### A pipeline debug step prints a bearer token and uploads the log as an artifact. What is the first response?
- [ ] Wait to see whether anyone downloads the artifact
- [ ] Rename the artifact
- [x] Revoke and rotate the token, delete the artifact, and review audit logs
- [ ] Turn off the pipeline permanently
> A leaked credential must be invalidated immediately; investigation and prevention follow.

### You are asked about a tool you have never used. Which reply is best?
- [ ] Claim experience and hope there are no follow-ups
- [ ] Say "no" and stay silent
- [x] State what you know, mark the boundary, and explain how you would learn and test it
- [ ] Change the subject to a tool you know
> Honest boundaries with a learning plan are credible; bluffs are exposed by follow-up questions.

### Which study method gives the best long-term retention for an interview in three weeks?
- [ ] Rereading all lessons the night before
- [ ] Highlighting every question and answer
- [x] Daily short retrieval practice, mixed topics, with spaced review of missed cards
- [ ] Studying one tool per week and never revisiting it
> Retrieval plus spacing and mixing beats rereading for durable memory and transfer.

### What makes a postmortem story strong in an interview?
- [ ] Naming the person who made the mistake
- [ ] Stopping at "restarted and it worked"
- [x] Impact, timeline, system root cause, and action items with owners
- [ ] Avoiding numbers so nothing can be challenged
> A blameless, system-focused postmortem with concrete actions shows maturity.

### For a graduate without job history, which asset is usually the strongest evidence?
- [ ] A long list of tools in the skills section
- [x] One working, documented project taken through CI, deploy, monitoring, a runbook and a postmortem
- [ ] Ten unfinished tutorial repositories
- [ ] A certification with no practical work
> A complete, documented project shows applied skill that a skills list cannot.

### Recall (SRE): what comes first in an incident?
- [ ] Find root cause
- [x] Reduce harm
- [ ] Write a postmortem
- [ ] Refactor
> Mitigate first.

### Recall (CI/CD): what are typical pipeline stages?
- [ ] Sleep, eat, run
- [x] Build, test, scan, deploy
- [ ] Draw, paint
- [ ] Open, close
> Standard stages.

### Recall (Linux): which command lists processes?
- [ ] cd
- [ ] mv
- [ ] touch
- [x] ps
> ps lists processes.

## Cheat sheet
| Command / term | What it does |
|---|---|
| Claim, example, trade-off | The three-beat shape for a 90-second technical answer |
| STAR plus Reflection | Situation, Task, Action, Result, then what you would change |
| Method ladder | Scope, stabilise, evidence, divide, one hypothesis, fix, verify, postmortem |
| Divide the problem | Pick tests that rule out a whole class of causes, like a binary search |
| "What changed?" | First question in any incident; recent changes are the first suspect |
| Design worksheet | Requirements, sizing, architecture, failure modes, security, observability, cost |
| Requests per second | Daily requests divided by 86,400; peak is about 5-10 times average |
| `uptime` | Load averages for 1, 5 and 15 minutes show the trend |
| `free -h` | Memory; real usage is used minus cache |
| `df -h` and `df -i` | Disk space and inode usage |
| `lsof +L1` | Deleted files still held open by a process |
| `ss -ltnp` | Listening ports and the processes that own them |
| `journalctl -p err -b` | Error-level logs from the current boot |
| `kubectl describe pod` | Events, exit codes and last state for a pod |
| `kubectl logs --previous` | Logs from the crashed container instance |
| `kubectl get endpointslices` | Empty list means selector or readiness problem behind a Service |
| Exit code 137 | SIGKILL, commonly from the out-of-memory killer |
| `docker inspect --format` | Read OOMKilled and ExitCode for a container |
| `git reflog` | Find lost commits after a reset |
| `git revert` | Undo a commit with a new commit; safe on shared branches |
| Image tag = commit SHA | Immutable, traceable releases; avoid `latest` |
| gitleaks | Scan a repo and its history for committed secrets |
| Blameless postmortem | Impact, timeline, system cause, what went well and badly, actions |
| Spaced review | Revisit missed cards at 1, 3, 7 and 21 days |
| Interleaving | Mix topics in one session to improve recall and transfer |
| Restraint | Prefer the simplest design that meets requirements; name when you would scale |
| Evidence portfolio | Working repo, diagram, runbook, postmortem, no secrets in history |

## Go deeper
- [Career](#career) covers the CV, portfolio and job search around these questions.
- The Phoenix Project (Gene Kim, Kevin Behr, George Spafford) — the story behind DevOps culture, work in progress, bottlenecks and unplanned work; interviews often assume you know it.
- DevOps Troubleshooting: Linux Server Best Practices — the divide-the-problem method, "what changed", resisting reboots, load average, disks, DNS and postmortem habits.
- Axel DevOps Runbook — a real runbook showing scope split, scale-correctly-on-one-box thinking, two restart layers and what to do at 3 AM.
- Effective DevOps (Davis and Daniels) — collaboration, hiring and team culture ideas for behavioural and culture rounds.
- Reinventing ITIL in the Age of DevOps (Abhinav Krishna Kaiser) — incident, problem and change vocabulary for enterprise interviews.
- P07 Production Outage Triggered a Security Incident (video) — how an outage shortcut leaked a token through a pipeline artifact.
- P01 Day-21 CI/CD Interview Questions, Day-29 Docker Interview Questions, Day-36 Kubernetes Interview Questions Part 1, Day-11 Git Interview Q&A, Shell Scripting and Linux Interview Questions (videos) — model answers to drill.
- P01 JIRA Workflow in Real Time for DevOps Projects (video) — Scrum and Jira vocabulary a junior is expected to know.
- Security+ SY0-701 course notes — security terminology for DevSecOps interviews.
- Google SRE books (free online): https://sre.google/books/
- Kubernetes documentation, debugging section: https://kubernetes.io/docs/tasks/debug/
- Docker documentation: https://docs.docker.com/
- GitHub Actions documentation: https://docs.github.com/en/actions
