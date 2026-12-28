---
id: roadmap
title: Roadmap & Career Path
group: Start here
order: 02
level: beginner
time: 4h
summary: A map of the whole DevOps Hub in the order to study it, with a 6-month minimum path, certification advice, project and portfolio steps, and how to turn the skills into a DevOps, SRE, platform or DevSecOps job.
clear: true
---
## Overview
This lesson is the map for the whole hub. Every other lesson teaches one tool or idea. This one tells you what to study first, what can wait, how long each stage really takes, which projects to build along the way, and how to turn the result into a job or a client. You will not type many commands here. You will build a plan and a project skeleton that every later lesson plugs into.

DevOps is not one skill. It is a stack: Linux and networking at the bottom, then Git, containers, pipelines, cloud and infrastructure as code, Kubernetes, observability, security, and finally scale and AI on top. Each layer assumes the one below it. People who jump straight to Kubernetes without Linux and networking spend months confused by errors that are really "DNS is wrong" or "permission denied". The roadmap below puts the layers in an order where each new lesson reuses what the last one taught.

The same roadmap appears in many forms online (the "DevOps roadmap 2027" posts, 6-month plans, AI-infused DevOps plans). They all agree on three things: learn fundamentals before tools, automate everything you can, and let a working GitHub project prove each skill. Collecting certificates and tool names does not.

After this lesson you will be able to: place each of the 25 core modules in a phase and say why it comes there; choose between the 6-month minimum path and the full path; set up a skills tracker, a project board and a weekly study rhythm; start the one running project (a small status-board app) that you will take through every phase; decide which certificates are worth doing and when; and describe your skills in a CV bullet and a two-minute interview introduction without exaggerating.

**You will be able to:**
- Use the phase map to choose a starting point and an order of study, and say why the order is a dependency order.
- Set up a study workspace, a skills tracker with evidence and a running project repository.
- Pick the roles, certifications and portfolio pieces that match the skills you have actually built.
- Measure your own delivery with the four metrics and review with spaced practice.

**Before you start:** You have read [DevOps Introduction](#intro): the lifecycle loop, CI and the four delivery metrics. You can use a terminal.

## Why it matters
**Before a roadmap:** you watch a tutorial on Docker, then one on Terraform, then one on Kubernetes, then a "top 50 tools" video. You finish courses and still cannot build anything alone. You collect four certificates and half a dozen tool logos, but your GitHub is empty, you cannot explain how a code change reaches production, and in an interview you freeze at "walk me through your pipeline". Every new tool feels like starting from zero because nothing connects.

**After a roadmap:** you follow a fixed order, each phase ends with something you built, and all the pieces belong to the same project. Your portfolio shows one app that went from a laptop to a container, through an automated pipeline, into a Kubernetes cluster built by Terraform, with monitoring and security scans. Asked to describe a pipeline, you describe your own. You know your gaps and are closing them on purpose.

**Real-world example:** the DevSecOps mega-project style of learning (a Node.js and MySQL three-tier app taken from a local run to EKS with Jenkins, security scans, Prometheus, Grafana and ELK logging) exists because hiring managers ask "tell me about an end-to-end project". The learner who can talk through the real flow, including what broke, beats the learner who lists twenty tools. A second lesson comes from the novel *The Phoenix Project*: a team that cannot see its work, and relies on one hero engineer, stays slow no matter how many tools it buys. Your learning plan needs the same two habits: make the work visible (a board) and avoid single points of failure (write things down, automate them).

## Diagram
```mermaid
flowchart LR
    P0["Phase 0 Orient"] --> P1["Phase 1 Foundations"]
    P1 --> P2["Phase 2 Containers"]
    P2 --> P3["Phase 3 Pipelines"]
    P3 --> P4["Phase 4 Cloud and IaC"]
    P4 --> P5["Phase 5 Kubernetes"]
    P5 --> P6["Phase 6 Operate"]
    P6 --> P7["Phase 7 Security"]
    P7 --> P8["Phase 8 Scale and AI"]
    P8 --> JOB["Portfolio then interviews then job"]
    APP["Running project: status-board app"] -.-> P2
    APP -.-> P5
    APP -.-> P8
    JOB -.->|"feedback and new gaps"| P1
```

## Core concepts
### The big picture: eight phases and the module map
Think of the hub as a ladder of eight phases. The table lists the 25 core modules in order. The hub has 76 modules in all; the rest (networking in depth, more security, AI engineering, system design and backend) branch off this core.

| Phase | Modules | Hours (about) | You can do this afterwards |
|---|---|---|---|
| 0 Orient | DevOps Introduction & Culture, this lesson, Computer Fundamentals if you are new to computers | 10 | explain DevOps, the lifecycle and the four delivery metrics |
| 1 Foundations | Linux for DevOps, Networking Essentials, Shell Scripting & Automation, Git & GitHub | 38 | run a server from the shell, debug DNS and ports, script a chore, work through pull requests |
| 2 Containers | Docker & Compose, Container Security | 18 | package an app, run several containers, scan and sign an image |
| 3 Pipelines | CI/CD & GitHub Actions, Jenkins, GitLab CI & Other Pipelines, Release Strategies & GitOps | 39 | build, test, scan and ship on every push; roll out with blue-green or canary; use Argo CD |
| 4 Cloud and IaC | AWS for DevOps, Azure, GCP & Serverless, Terraform & Infrastructure as Code, Ansible & Configuration Management | 40 | build cloud networks and servers from code and configure them repeatably |
| 5 Kubernetes | Kubernetes, Kubernetes Security | 23 | run and harden an app on a cluster |
| 6 Operate | Monitoring, Logging & Observability, SRE, Incidents & Troubleshooting | 21 | see what production is doing, define SLOs, handle an incident |
| 7 Security | DevSecOps Pipeline, Security Foundations (Security+) | 26 | put security checks in every pipeline stage; pass Security+ vocabulary |
| 8 Scale and AI | Enterprise DevOps, ITIL & Metrics, Microservices, APIs & Edge, AI, MLOps & AIOps | 32 | work inside a large organisation, split services safely, use AI with human approval |

The hours are the study estimates written in each lesson. Add roughly 50 percent for labs that go wrong, because they will. The total is close to 250 hours, which is about 25 weeks at 10 hours a week.

<!-- simple: Picture the hub as a ladder with eight rungs. Each rung is a phase and each phase is a few modules. The table is a map: it tells you which lesson number to open and what you will be able to do when you climb past it. -->
<!-- deep: The map groups the modules into phases with approximate hours and an outcome statement per phase, so a learner can plan a calendar and check progress against concrete abilities. Hours are estimates for a focused learner, not promises. -->

### Why this order: each layer is the debugging tool for the next
A good roadmap order is a dependency order. Linux is the platform containers and Kubernetes run on. Networking explains every "connection refused" in Docker, Kubernetes and cloud VPCs. Shell scripting is how you glue steps together before you have a pipeline. Git holds everything else, including infrastructure code. Docker becomes the unit that pipelines build and Kubernetes runs. Terraform needs cloud basics. Observability needs something running to watch. Skipping a layer does not save time, it moves the confusion to a later and more expensive place.

Analogy: building a house. Nobody installs the roof truss before the foundation, however much the roof video on YouTube looks like fun.

<!-- simple: You learn to walk before you run. Linux comes first because everything else runs on it. Networking explains the errors you will see later. Scripting glues steps together. Each earlier layer is the tool you use to debug the next one. -->
<!-- deep: The order is a dependency order. Containers use Linux namespaces and cgroups, so a weak Linux base makes Docker confusing. Kubernetes and cloud networks are networking at larger scale. If you skip a layer you can still follow the steps, but you cannot diagnose failures, which is the real skill. -->

### Two paths: the 6-month minimum and the full path
The 6-month plan that most roadmaps agree on is: Linux, networking, Git, Docker, CI/CD, one cloud done properly (compute, storage, identity, network), Terraform and Ansible, Kubernetes with Helm, monitoring, then one full app shipped by a pipeline onto Kubernetes. In this hub that is DevOps Introduction, Linux, Networking Essentials, Shell Scripting, Git, Docker, CI/CD, AWS, Terraform, Ansible, Kubernetes and Observability, plus the basics of Container Security and the DevSecOps Pipeline as you go. That is about 140 hours.

The full path adds the other pipeline tools, release strategies and GitOps, the second and third clouds, Kubernetes hardening, SRE practice, the Security+ foundations, enterprise process, architecture and AI. Take the minimum path first, get a first role or paid project, then fill the rest. Do not wait to finish everything before you apply. Many people are hired after the minimum path plus one strong project.

<!-- simple: There are two journeys. The six-month minimum gets you job-ready for a common DevOps role. The full path goes deeper into security, design and AI. Pick the short one first and come back for the rest. -->
<!-- deep: The six-month plan covers Linux, networking, Git, Docker, CI/CD, one cloud done properly, Terraform and Ansible, Kubernetes with Helm, monitoring, then one app shipped through a pipeline. The full path adds DevSecOps, system design and the AI modules. Depth in a few tools beats a thin tour of many. -->

### Project-based learning: one app, every phase
Every lesson in this hub ends with a lab that takes one app through that lesson's part of the pipeline. Use the same app all the way. Start small: a status board API that shows whether a few services are up. By the end it will be: version-controlled, containerised, scanned and signed, built and tested by a pipeline, released safely, deployed to cloud infrastructure created by Terraform, running on Kubernetes, hardened, monitored with SLOs, security-gated and optionally given an AI runbook helper. Nothing is more convincing in an interview than "here is the repository, here is the pipeline run, here is the dashboard."

<!-- simple: Use one app all the way through, like building one house room by room instead of starting ten houses. Each lesson adds a new part: version control, a container, a pipeline, cloud, monitoring. At the end you have a finished thing that you can show. -->
<!-- deep: A single running project makes every lab cumulative. A small status-board API is enough, because the interesting work is the delivery around it. The project becomes the portfolio evidence and the test bed for every later tool. -->

### Free sandboxes: practise on real machines without a cloud bill
You learn to drive in a car, not from the manual. The simulators on this site are the car park: safe, small, always there. Sooner or later you need the road, a **real Linux machine that you may break**. These give you one in the browser, for nothing.

| Sandbox | What you get | Before you start |
|---|---|---|
| [Killercoda](https://killercoda.com/playgrounds) | Ubuntu and Kubernetes machines, plus guided scenarios | about an hour per session; a free account may ask for a card once to check that you are a real person |
| [SadServers](https://sadservers.com/scenarios) | a broken Linux server that you must repair, with a timer | many are free, some need only an email address, some are paid |
| [iximiuz Labs](https://labs.iximiuz.com/playgrounds) | Docker and Kubernetes playgrounds | free account with limits |
| [OverTheWire Bandit](https://overthewire.org/wargames/bandit/) | a Linux game played over SSH, level by level | you need a terminal: `ssh bandit0@bandit.labs.overthewire.org -p 2220` |
| [AWS Cloud Quest](https://aws.amazon.com/training/digital/aws-cloud-quest/) | a game where you solve tasks with real AWS services | a free AWS Skill Builder account; some roles need a subscription |

Many lists still recommend **Play with Docker**. Its makers closed it on 1 March 2026. Use iximiuz Labs or Killercoda in its place.

**An order that works.** Start with Bandit, ten minutes a day, until commands feel natural. Then one SadServers problem after each Linux or Docker lesson. Then Killercoda while you study Kubernetes. Cloud Quest goes with the AWS module. Open a module's **Labs** page here and you will find the exact scenarios that match it.

Four rules on somebody else's machine:

1. **Never paste a real password, key or token.** You do not own that machine.
2. **Everything disappears** when the session ends. Keep your commands in a notes file on your own computer.
3. **Try for fifteen minutes before you look at a hint.** The struggle is the lesson.
4. **Do not publish answers.** Write about how you thought, not the password for level 12.

<!-- simple: The simulator is the car park and these are the road. Go and scratch a car that is not yours to repair. -->
<!-- deep: Playgrounds hand you a short-lived virtual machine or micro-VM, so root access is safe for them to give. Limits on time and outgoing network traffic are there to stop abuse. For work that must last longer than a session, use Multipass, kind or k3s on your own machine. Free plans change, so check the site's own page. -->

### The skills tracker: study the gaps, not the whole list
A skills tracker is a plain file listing each module with a status (not started, learning, built, can teach) and the evidence (a repo link or a lab result). It stops two problems: forgetting what you already know and mistaking watching for knowing. The rule is that a topic only moves to "built" when evidence exists. A repeated review (one hour weekly) is more effective than long weekend binges.

<!-- simple: A skills tracker is a scoreboard you keep honest. For each module you write 'not started', 'learning', 'built' or 'can teach', and you attach proof. Studying only what is red on the board saves you from re-reading what you already know. -->
<!-- deep: The tracker is a plain file with a status and an evidence link per module and a review date. It prevents two mistakes: forgetting what you know, and confusing watching with knowing. Rule of thumb: a skill is 'built' only when you have an artifact someone else could run. -->

### Status of the popular 2027 roadmap items in this hub
The merged DevOps roadmap lists sixteen areas. This hub covers most of them, and it is honest about the rest.
- Covered by lessons: Linux, networking, Git, CI/CD with Jenkins, GitHub Actions and GitLab, Docker, Kubernetes including Helm, Kustomize, Gateway API and autoscaling, Terraform with remote state, Ansible, GitOps with Argo CD or Flux, Prometheus, Loki and OpenTelemetry, SLOs and incident response, DevSecOps, service mesh and API gateways, FinOps and chaos engineering (basics in the AWS, SRE and Enterprise modules), and AI agents with MCP and RAG.
- Added in December 2026: [Python for operations scripts](#scripting/python-for-ops-scripts), KEDA and Karpenter, EKS, AKS and GKE compared, high availability and disaster recovery, FinOps, [models and GPUs on Kubernetes](#ai-devops/running-llms-on-kubernetes), and AI coding tools.
- Lighter coverage: GCP ([Azure, GCP & Serverless](#cloud-other) gives the map, not a deep dive), and platform engineering, which has two pages in [Enterprise DevOps](#enterprise). Running Backstage in production and deep multi-cluster operations have no lesson yet, so treat them as topics for after your first job.

<!-- simple: The famous roadmaps list many topics. This hub tells you plainly which ones have lessons and which do not yet, so you do not waste time looking for something that is not here. -->
<!-- deep: The status list separates areas covered by lessons from areas covered only by pointers. Being explicit about gaps lets a learner supplement from official documentation. Tool lists change quickly, so check current versions before relying on a name. -->

### Careers: the roles behind the word DevOps
The same skills lead to several different jobs. Titles vary by company, so read the job description, not the title.
- **DevOps engineer:** builds and maintains pipelines, infrastructure code and deployment automation. Most modules apply.
- **Cloud engineer:** focuses on one cloud, networks, identity and cost.
- **SRE (site reliability engineer):** owns reliability using SLOs, error budgets, on-call and incident review. Strong Linux and coding skills help.
- **Platform engineer:** builds the internal tools and paved roads that other developers use.
- **DevSecOps or security engineer:** puts scanning, policy and secrets management into the pipeline and the cluster.
- **AI infrastructure or MLOps engineer:** runs model serving and AI-assisted operations on top of the same base.
A realistic first job for a recent graduate is usually junior DevOps, cloud support, build and release, or an internship or contract. A role that shows you the whole lifecycle is worth more than a famous employer that gives you a single ticket queue.

<!-- simple: The word DevOps covers several jobs. A cloud engineer builds the cloud setup. An SRE keeps services reliable. A platform engineer builds tools for other developers. The same skills lead to all of them, so read the job description, not the title. -->
<!-- deep: Titles vary between companies. Common roles are DevOps engineer (pipelines and automation), cloud engineer, SRE (reliability, SLOs, incident response), platform engineer (internal developer platform) and DevSecOps engineer (security in the pipeline). Choose by the work you enjoy: building, operating or securing. -->

### What a DevOps engineer does day to day
Requirements reach you through a chain: customer, business analyst, product manager, product owner, architect, then the developers, who decide what infrastructure they need. That arrives as tickets (for example "create a database", "give the team a Kubernetes namespace"). Beyond tickets, the best engineers look for delay in the delivery path (a manual test, a slow build, a missing scan) and remove it. Learn the vocabulary teams use: epic, story, backlog, sprint, retrospective, definition of done. Teams commonly run sprints of two to three weeks and track work in a tool such as Jira, GitHub Projects or GitLab boards. Keep ticket status and blockers up to date, because a silently blocked cluster blocks the whole chain of work behind it.

<!-- simple: A DevOps engineer sits in the middle of a conversation. Requests arrive as tickets: make a database, give the team a cluster. The work is to turn each request into automation that anyone can reuse, then watch it run. -->
<!-- deep: Requirements travel through business, product and architecture before they reach you as tickets. Day to day you automate infrastructure, maintain pipelines, watch monitoring, respond to incidents and write documentation. The skill that separates senior from junior is turning repeated tickets into self-service. -->

### Certifications: useful, but after the skill
A certificate is a receipt, not a skill. Use it to get past a filter, to give your study a deadline, or because an employer asks for it. Order them by the skills you have just built.
- **AWS Cloud Practitioner (foundational):** breadth of cloud vocabulary. The older code CLF-C01 is retired, check the current code on the AWS certification page before booking.
- **CompTIA Security+ (SY0-801, or SY0-701 until June 2027):** security vocabulary used across IT and a common requirement for security-flavoured roles. A newer version, SY0-801, launched in November 2026, and the English SY0-701 exam retires on 11 June 2027, so check which one fits your exam date. See [Security Foundations](#security-foundations).
- **KCNA (Kubernetes and Cloud Native Associate):** a multiple-choice entry exam from CNCF (about 60 questions in 90 minutes when the notes were written), good after [Kubernetes](#kubernetes).
- **CKA, CKAD, CKS:** hands-on Kubernetes exams (admin, developer, security). They are practical, cost more, and respected because you must solve real tasks on a terminal.
- **Terraform Associate (HashiCorp):** matches [Terraform](#terraform).
- **AWS Solutions Architect Associate, Azure AZ-204 or other associate exams:** pick the one your target employers use.
Prices, versions and exam codes change. Always confirm on the official exam page. Never use "exam dumps"; they invalidate the credential and teach nothing.

<!-- simple: A certificate is a receipt that says you studied. It can get your CV past a filter and give your study a deadline. It is not a replacement for building something. Take a certificate after the skill, not before. -->
<!-- deep: Order certificates by skills you have just built: a foundational cloud certificate for vocabulary, an associate-level one for hands-on breadth, then Kubernetes and Terraform. Hiring managers value evidence of practice more. Hub certificates are self-assessed completion records and are not accredited. -->

### Portfolio and evidence: how to prove skills
Hiring managers read your repositories before they read your CV. A strong portfolio has one or two projects, each with: a README that opens with a diagram and what problem it solves; a one-command way to run it (a Makefile or script); a pipeline with visible green runs; infrastructure as code; a short ADR (architecture decision record) explaining a trade-off; and a "what I would do next" section. Quality beats quantity: one end-to-end project is worth more than ten copied tutorials. Keep the repository history honest. Never put secrets, account numbers or real customer data in a public repository.

<!-- simple: A hiring manager reads your repositories before your CV. Make each repository easy to understand in ten seconds: a diagram, what problem it solves, one command to run it and a pipeline that shows green checks. -->
<!-- deep: A good portfolio has one or two finished projects with a README that opens with a diagram, a one-command run (Makefile or script), a pipeline, tests, and notes on trade-offs. Include what went wrong and what you would change, because honest reflection signals real experience. -->

### Turning learning into work: CVs, introductions and outreach
Write CV bullets in the shape action, tool, result, number: "Cut build time from 9 to 4 minutes by caching dependencies in GitHub Actions". Numbers can come from your own project, as long as you say it is a personal project. In interviews, a short introduction has four parts: your background, the skills you have built, one project you are proud of, and what you want next. Be honest about experience. Claiming years you do not have is quickly exposed by follow-up questions, while "I am a graduate who has built X end to end" is credible. Beyond job boards, contribute small fixes to open source, write short build notes (what broke and how you fixed it), and look for real small clients, such as a church, a community hub or a local shop that needs a deployed site or backup automation. Real users teach what labs cannot.

<!-- simple: A CV bullet tells a tiny story: what you did, with which tool, and what changed, with a number. 'Cut build time from 9 to 4 minutes by caching dependencies' beats 'worked on CI'. Numbers from your own project are fine if you say it is a personal project. -->
<!-- deep: Use the shape action, tool, result, number. In interviews, a short introduction covers who you are, one project and what you want next. Outreach works best when it is specific and short, and references something real about the team. -->

### Measure yourself with the delivery metrics
The four delivery metrics from [DevOps Introduction](#intro) apply to your own project too: deployment frequency, lead time for changes, change failure rate and time to restore service. Track them from the first pipeline. They give you honest, countable evidence of improvement (for example "lead time fell from 40 to 8 minutes"), and they teach you what managers and the DORA research care about. They are the same numbers [Enterprise DevOps](#enterprise) uses for whole organisations.

<!-- simple: You can measure yourself the way teams do. How often do you ship your own project? How long from commit to live? How often does a release break? How fast do you fix it? Seeing the numbers improve is real evidence. -->
<!-- deep: Track deployment frequency, lead time, change failure rate and time to restore from your first pipeline. Git tags and workflow runs are enough to get rough values. They are proxies, not official figures, and are useful because they are countable and honest. -->

### AI in the roadmap: where it helps and where it does not
Most newer roadmaps add an AI track: coding assistants, retrieval over runbooks (RAG), agents with tool calling (MCP), AIOps for incident analysis, and LLMOps. Use AI where reasoning adds value, such as summarising logs or drafting a runbook, and keep deterministic automation for things that must be exact, such as deployments and permissions. Do not let AI skip your fundamentals: if you cannot read the Terraform plan or the YAML the assistant wrote, you cannot judge it. Any agent that can change systems needs least privilege, an audit trail and a human approving each fix. [AI, MLOps & AIOps](#ai-devops) covers this in depth.

<!-- simple: AI is a helpful assistant for summarising logs or drafting a runbook, but it should not be what decides whether production is safe. Use AI where reasoning adds value and use plain code where you need the same answer every time. -->
<!-- deep: AI tracks include coding assistants, retrieval over runbooks (RAG), agents with tool calling (MCP), AIOps for incident analysis and LLMOps. Keep deterministic checks (tests, policy, gates) in code, and review AI output as you would a junior colleague's work. -->

### Spaced practice: how to make it stick
Short, regular practice beats marathons. Use a weekly rhythm: three focused study blocks, one build block, one review block. Close each study block by rebuilding the lab without notes. Explain what you built out loud, as if teaching a friend. If you cannot explain a step, you have found the gap. Revisit older modules with a flashcard or a re-run of the lab every two to three weeks, so Linux and Git do not fade while you learn Kubernetes.

<!-- simple: Learning sticks when you practise little and often, and when you test yourself. Do short focused sessions, build something, and close each session by rebuilding the lab without notes. If you cannot explain it out loud, you have not got it yet. -->
<!-- deep: A weekly rhythm of three study blocks, one build block and one review block uses spaced repetition and retrieval practice, both well supported by research. Rebuilding without notes and teaching aloud expose the gaps that re-reading hides. -->

### Specialist roles, and how to grow into them
"DevOps engineer" is often the first job. These are the ones people move into. The skills overlap, so read the tasks in the advert and not the title.

| Role | Main question | Add this to your DevOps base |
|---|---|---|
| **Cloud Security Engineer** | Who can reach what, and would we notice? | IAM, network policy, detection, a cloud security certificate |
| **Kubernetes Engineer** | Can teams run safely on the shared cluster? | Cluster internals, networking, upgrades, operators |
| **Infrastructure Engineer** | Is the ground solid? | Servers, storage, networks, Terraform, sometimes real hardware |
| **Automation Engineer** | Why is a person still doing this? | Python, Ansible, APIs, testing |
| **Cloud Architect** | Which design fits the need and the budget? | Several years of building, cost, trade-offs, writing and explaining |

An **architect** is rarely a first job. The work is choosing between good options and defending the choice, and that comes from having lived with a few bad ones.

A simple plan: do the DevOps path first, notice which tickets you enjoy, then take one path deeper for six months and publish one project in it.

<!-- simple: DevOps is general medicine. After some years you may choose hearts or children. You still use the general training every day, and you choose by what you like doing, not by the name on the door. -->
<!-- deep: Many companies use the titles freely, and a small company folds all five into one person. Pay follows scope: how many teams or how much money your decisions affect. The T shape is the usual advice: broad knowledge of everything, deep knowledge of one thing you can prove. -->

## Commands and examples
### Check the toolchain on your Ubuntu laptop
Run this once before Phase 2 to see what is installed. It only reads versions.
```bash
# Print each tool's version, or MISSING if it is not installed
for t in git curl jq docker kubectl kind terraform ansible aws gh python3; do
  if command -v "$t" >/dev/null 2>&1; then          # is the command on PATH?
    printf '%-10s ' "$t"
    case "$t" in
      docker)  docker --version ;;
      kubectl) kubectl version --client ;;           # --client avoids needing a cluster
      kind)    kind version ;;
      terraform) terraform version | head -1 ;;
      ansible) ansible --version | head -1 ;;
      aws)     aws --version ;;
      gh)      gh --version | head -1 ;;
      python3) python3 --version ;;
      *)       "$t" --version | head -1 ;;
    esac
  else
    printf '%-10s MISSING\n' "$t"
  fi
done
free -h | head -2       # check RAM: 16 GB is enough for kind plus a few containers
df -h / | tail -1       # check free disk: images and clusters need 30 GB or more
```

**Predict first.** If <code>kind</code> is not installed, does the loop stop? <details><summary>Check your prediction</summary>No. A missing tool prints MISSING for that tool and the loop continues, because the check only reads. It never installs anything.</details>

**Trace it.**
1. The loop visits each tool name.
2. <code>command -v</code> checks whether it is on PATH.
3. A found tool prints its version in the right format for that tool.
4. A missing one prints MISSING and the loop moves on.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
for t in git curl docker; do
  if command -v "$___" >/dev/null 2>&1; then
    echo "OK $t"
  else
    echo "___ $t"
  fi
done
```
<details><summary>Check the blanks</summary><code>t</code>, <code>MISSING</code></details>

### Create the study workspace and a weekly log
One folder and one log file keep the plan in one place. Everything stays under Git.
```bash
mkdir -p ~/devops-hub/{notes,labs,projects}     # notes, lab work and the main project
cd ~/devops-hub
git init -b main                                # a new repository with main as the default branch
cat > log.sh <<'EOF'
#!/usr/bin/env bash
# usage: ./log.sh "module 08 - built multi-stage image, 180MB to 45MB"
set -euo pipefail
echo "$(date +%F) | $*" >> "$(dirname "$0")/notes/learning-log.md"
tail -n 3 "$(dirname "$0")/notes/learning-log.md"   # show the last entries as feedback
EOF
chmod +x log.sh                                 # make it runnable
./log.sh "module 02 - roadmap read, workspace created"
```

**Predict first.** What do the braces in <code>mkdir -p ~/devops-hub/{notes,labs,projects}</code> do? <details><summary>Check your prediction</summary>The shell expands them into three paths, so one command creates all three folders. <code>-p</code> also creates parents and does not complain if they exist.</details>

**Trace it.**
1. Brace expansion makes three directories.
2. <code>git init -b main</code> makes a repository with main as the first branch.
3. A small script appends a dated line to the log.
4. Git tracks the notes and the log.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mkdir -p ~/devops-hub/{___,labs,projects}
cd ~/devops-hub
git init -b ___
```
<details><summary>Check the blanks</summary><code>notes</code>, <code>main</code></details>

### Track skills in a simple YAML file
A skills tracker with evidence. Edit the status as you progress: todo, learning, built, can-teach.
```yaml
# ~/devops-hub/skills.yaml
- module: "03"
  name: Linux for DevOps
  status: learning
  evidence: ""            # a link to a repo, script or lab output once built
  review_on: 2027-01-15   # when to rebuild the lab without notes
- module: "07"
  name: Docker & Compose
  status: todo
  evidence: ""
  review_on: ""
- module: "17"
  name: Kubernetes
  status: todo
  evidence: ""
  review_on: ""
```

**Predict first.** What do the four statuses tell you, and when should <code>evidence</code> stop being empty? <details><summary>Check your prediction</summary>They are todo, learning, built and can-teach. Evidence stays empty until you have something to link, such as a repository or lab output. Without evidence a module is not 'built'.</details>

**Trace it.**
1. Each module is a list entry with a name and a status.
2. <code>evidence</code> holds a link to proof.
3. <code>review_on</code> schedules a rebuild without notes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- module: "03"
  name: Linux for DevOps
  status: ___
  evidence: ""
  review_on: ___
```
<details><summary>Check the blanks</summary><code>learning</code>, a date such as <code>2027-01-15</code></details>

### Lay out the running project repository
This layout grows as you go through the modules. Create the folders now, fill them later.
```bash
mkdir -p ~/devops-hub/projects/statusboard && cd ~/devops-hub/projects/statusboard
mkdir -p app docker .github/workflows infra/terraform k8s monitoring docs/adr scripts
touch README.md Makefile .gitignore
printf '.env\n*.tfstate\n*.tfstate.*\n.terraform/\n__pycache__/\n' > .gitignore   # never commit secrets or state
find . -maxdepth 2 -type d | sort            # preview the tree
```
Which folder is for which module: `app` (Git), `docker` (Docker, Container Security), `.github/workflows` (CI/CD), `infra/terraform` (AWS, Terraform), `k8s` (Kubernetes), `monitoring` (Observability, SRE), `docs/adr` (Enterprise DevOps).

**Predict first.** Which patterns in <code>.gitignore</code> protect secrets and state? <details><summary>Check your prediction</summary><code>.env</code> keeps local secrets out of Git, and <code>*.tfstate</code> plus <code>.terraform/</code> keep Terraform state and plugins out, because state can contain secret values.</details>

**Trace it.**
1. The first <code>mkdir -p</code> creates the project folder and enters it.
2. The second creates the sub-folders for app, docker, infra, k8s, monitoring, docs and scripts.
3. <code>touch</code> creates empty README, Makefile and .gitignore.
4. <code>printf</code> writes the ignore patterns.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
printf '.___\n*.tfstate\n.terraform/\n' > .gitignore
```
<details><summary>Check the blanks</summary><code>env</code></details>

### One-command workflow with a Makefile
A Makefile is a tiny, honest interface to the project. Later labs add `scan`, `deploy` and others.
```makefile
# ~/devops-hub/projects/statusboard/Makefile
.PHONY: run test lint

run:                         # start the app on port 8080
	python3 app/main.py

test:                        # run the unit tests with the standard library only
	python3 -m unittest discover -s app -v

lint:                        # basic syntax check of every Python file
	python3 -m compileall -q app
```

**Predict first.** Why does a Makefile need a literal tab before each recipe line? <details><summary>Check your prediction</summary>Because <code>make</code> treats a line that starts with a tab as part of a recipe. Spaces break it. The targets <code>run</code>, <code>test</code> and <code>lint</code> then give one short command each.</details>

**Trace it.**
1. <code>.PHONY</code> says the targets are not files.
2. <code>make run</code> starts the app.
3. <code>make test</code> runs the standard-library tests.
4. <code>make lint</code> runs basic checks.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
.___: run test lint

run:
	python3 app/main.py

test:
	python3 -m ___ discover -s app -v
```
<details><summary>Check the blanks</summary><code>PHONY</code>, <code>unittest</code></details>

### Create the GitHub repo and one issue per phase
The GitHub CLI turns the roadmap into trackable issues. Authenticate first with `gh auth login`.
```bash
cd ~/devops-hub/projects/statusboard
git add -A && git commit -m "chore: project skeleton"          # first commit
gh repo create statusboard --public --source=. --remote=origin --push   # create and push in one go
# Create one label and one issue per phase so the board shows the whole path
gh label create roadmap --color 0E8A16 --description "Roadmap phase" 2>/dev/null || true
for p in "Phase 1 Foundations (03-06)" "Phase 2 Containers (07-08)" "Phase 3 Pipelines (09-12)" \
         "Phase 4 Cloud and IaC (13-16)" "Phase 5 Kubernetes (17-18)" "Phase 6 Operate (19-20)" \
         "Phase 7 Security (21-22)" "Phase 8 Scale and AI (23-25)"; do
  gh issue create --title "$p" --body "Evidence: link the repo folder and a green run here." --label roadmap
done
gh issue list --label roadmap       # confirm the eight issues exist
```

**Predict first.** What does <code>gh repo create ... --push</code> add to what <code>git commit</code> already did? <details><summary>Check your prediction</summary>It creates the repository on GitHub, sets the remote and pushes your existing commit in one go. The commit itself was only local. Not run here: it needs a GitHub login.</details>

**Trace it.**
1. Commit the skeleton locally.
2. Create the GitHub repository from the current folder.
3. Create a label and one issue per phase.
4. The board now shows the whole path.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git add -A && git commit -m "chore: project skeleton"
gh repo ___ statusboard --public --source=. --remote=origin --___
```
<details><summary>Check the blanks</summary><code>create</code>, <code>push</code></details>

### Add a project board and put issues on it
GitHub Projects gives you a free Kanban board. You need the `project` scope once.
```bash
gh auth refresh -s project                                   # grant the CLI access to Projects
gh project create --owner "@me" --title "DevOps Hub roadmap"  # prints the project number
gh project list --owner "@me"                                 # find the number (for example 1)
# add each issue URL to the board (replace 1 with your project number)
gh issue list --label roadmap --json url --jq '.[].url' | while read -r u; do
  gh project item-add 1 --owner "@me" --url "$u"
done
```

**Predict first.** Why run <code>gh auth refresh -s project</code> before creating a project board? <details><summary>Check your prediction</summary>The CLI token needs the project scope to manage GitHub Projects, and the scope is granted once. Not run here: it needs a GitHub login.</details>

**Trace it.**
1. Refresh the login with the extra scope.
2. Create the project and note its number.
3. List projects to find the number.
4. Add each issue URL to the board.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gh auth ___ -s project
gh project create --owner "@me" --title "DevOps Hub roadmap"
gh project ___ --owner "@me"
```
<details><summary>Check the blanks</summary><code>refresh</code>, <code>list</code></details>

### Put a cost guard on your cloud account
Do this before any cloud lab. It emails you when spending passes a small limit. Use a normal user with limited rights, never the root user.
```bash
cat > budget.json <<'EOF'
{"BudgetName":"lab-5usd","BudgetLimit":{"Amount":"5","Unit":"USD"},
 "TimeUnit":"MONTHLY","BudgetType":"COST"}
EOF
cat > notify.json <<'EOF'
[{"Notification":{"NotificationType":"ACTUAL","ComparisonOperator":"GREATER_THAN",
  "Threshold":80,"ThresholdType":"PERCENTAGE"},
  "Subscribers":[{"SubscriptionType":"EMAIL","Address":"you@example.com"}]}]
EOF
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)   # your account id
aws budgets create-budget --account-id "$ACCOUNT" \
  --budget file://budget.json --notifications-with-subscribers file://notify.json
```
Budgets alert you, they do not stop spending. Delete lab resources the same day (`terraform destroy`, terminate instances, delete clusters).

**Predict first.** Why use a normal user instead of the root user for this guard, and what does a budget alert do? <details><summary>Check your prediction</summary>A limited user can do less harm if its keys leak. A budget alert emails you when actual spend passes a threshold, but it does not stop spending by itself. Not run here: it needs an AWS account.</details>

**Trace it.**
1. The first JSON file defines a monthly 5 USD budget.
2. The second defines when to notify.
3. The CLI call attaches both to the account.
4. You get an email when the limit is passed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
cat > budget.json <<'EOF'
{"BudgetName":"lab-5usd","BudgetLimit":{"Amount":"___","Unit":"USD"},
 "TimeUnit":"___","BudgetType":"COST"}
EOF
```
<details><summary>Check the blanks</summary><code>5</code>, <code>MONTHLY</code></details>

### Practise cheaply and offline with kind
Run a real Kubernetes cluster inside Docker, free and local. It is the default lab target from the Kubernetes module onward.
```bash
kind create cluster --name roadmap-lab          # one control-plane node in a Docker container
kubectl cluster-info --context kind-roadmap-lab # confirm the API server answers
kubectl get nodes                               # expect STATUS Ready
docker pull nginx:1.30 && kind load docker-image nginx:1.30 --name roadmap-lab  # pre-load an image for offline work
kind delete cluster --name roadmap-lab          # free the RAM when finished
```
If data is expensive or the power is unreliable, pull images and download docs while on a good connection, then work offline from the local cache.

**Predict first.** What do <code>kind create cluster</code> and <code>kubectl get nodes</code> show on success? <details><summary>Check your prediction</summary>The cluster is created as a container and the node list shows STATUS Ready. Not run here: Docker and kind are not available in this workspace.</details>

**Trace it.**
1. kind runs a control-plane node as a Docker container.
2. <code>cluster-info</code> checks that the API server answers.
3. <code>get nodes</code> expects Ready.
4. Images are loaded into the cluster with <code>kind load</code>.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kind create cluster --name ___
kubectl cluster-info --context kind-roadmap-lab
kubectl get ___
```
<details><summary>Check the blanks</summary><code>roadmap-lab</code>, <code>nodes</code></details>

### Measure delivery metrics from your own repo
Rough numbers from Git tags and GitHub Actions runs. Tag every release with `git tag v0.1.0`.
```bash
# Deployment frequency: list release tags with their dates
git tag --sort=creatordate --format='%(creatordate:short) %(refname:short)'

# Lead time proxy and failure rate: recent workflow runs as JSON (needs gh)
gh run list --workflow ci.yml --limit 20 --json createdAt,updatedAt,conclusion > runs.json
# average run duration in seconds
jq '[.[] | ((.updatedAt|fromdate) - (.createdAt|fromdate))] | add/length' runs.json
# change failure proxy: percent of runs that did not succeed
jq '[.[] | select(.conclusion != "success")] | length * 100 / length' runs.json
```

**Predict first.** Which of the four metrics can you read straight from release tags? <details><summary>Check your prediction</summary>Deployment frequency, from how many tags exist and how far apart their dates are. Lead time and failure rate need run or incident data too, so they are proxies from workflow runs.</details>

**Trace it.**
1. List tags sorted by date for frequency.
2. Export recent workflow runs as JSON.
3. Compare run times and conclusions.
4. Read the numbers as rough, honest proxies.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git tag --sort=creatordate --format='%(creatordate:short) %(refname:short)'
gh run list --workflow ci.yml --limit ___ --json createdAt,updatedAt,___
```
<details><summary>Check the blanks</summary><code>20</code>, <code>conclusion</code></details>

### README template that gets read
A hiring manager skims for ten seconds. Put the answer at the top.
```markdown
# statusboard

A tiny API that reports whether services are up. Built to practise the full DevOps path.

![architecture](docs/architecture.png)

## What it demonstrates
- Container image under 60 MB, scanned and signed in CI
- GitHub Actions pipeline: test, build, scan, push, deploy
- Terraform-built VPC and a Kubernetes deployment with HPA
- Prometheus metrics, one dashboard, two alerts, one SLO

## Run it
    make test && make run        # then: curl localhost:8080/health

## Decisions
See docs/adr/ for why I chose X over Y.

## What I would do next
Blue-green releases, Argo CD, and an AI runbook helper.
```

**Predict first.** What goes at the very top of the README and why? <details><summary>Check your prediction</summary>The answer: what the project is and does. A reader skims for ten seconds, so the headline and a picture of the architecture come before details.</details>

**Trace it.**
1. Title and one-line purpose first.
2. A diagram next.
3. How to run it in one command.
4. Details and trade-offs last.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
# statusboard

A tiny API that reports whether services are ___.

![architecture](docs/___.png)
```
<details><summary>Check the blanks</summary><code>up</code>, <code>architecture</code></details>

### Record a decision with an ADR
An architecture decision record is a half-page note that shows you can weigh trade-offs.
```markdown
# ADR 001: Use kind locally and EKS only for the final demo

## Status
Accepted, 2027-01-10

## Context
Cloud clusters cost money by the hour. Most labs only need a working API server.

## Decision
Develop and test on kind. Create a cloud cluster with Terraform only for the demo, then destroy it.

## Consequences
Cheap and fast iteration. Cloud-only features (load balancers, IAM roles for service accounts) are tested late, so keep the demo checklist short.
```

**Predict first.** What does the project give up by choosing kind for daily work, and which section of the ADR says so?

<details><summary>Check your prediction</summary>Cloud-only features such as load balancers and IAM roles for service accounts get tested late. The Consequences section says so, because a good ADR records the cost of a choice as well as the benefit. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>Status</code> shows the decision is accepted and when, so a later ADR can replace it.
2. <code>Context</code> gives the forces: cloud clusters cost money by the hour, and most labs need only an API server.
3. <code>Decision</code> states one choice in the active voice, kind for development and EKS for the demo.
4. <code>Consequences</code> lists what gets easier and what gets harder.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Cloud ___ cost money by the hour. Most labs only need a working API server.
```
<details><summary>Check the blanks</summary><code>clusters</code></details>

### Write CV bullets that carry evidence
Use the action, tool, result pattern. Always mark personal projects as personal.
```markdown
- Built a GitHub Actions pipeline (test, build, Trivy scan, push) for a personal Python API, cutting manual release steps from 7 to 0.
- Reduced the container image from 410 MB to 48 MB with a multi-stage Docker build and a non-root user.
- Provisioned a VPC, subnets and an EC2 host with Terraform and remote state, and destroyed it after each demo to keep spend under 3 USD.
- Defined an availability SLO of 99.5 percent and two Prometheus alerts for a Kubernetes-hosted API on kind.
- Added a gitleaks pre-commit hook and a required status check, blocking 3 test secrets from reaching main.
```

**Predict first.** What do all five bullets contain that "responsible for DevOps tasks" does not?

<details><summary>Check your prediction</summary>A named tool and a result you can check: 410 MB to 48 MB, 7 manual steps to 0, under 3 USD, 99.5 percent, 3 secrets blocked. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Each bullet opens with an action verb: built, reduced, provisioned, defined, added.
2. The middle names the tools, so a recruiter's keyword search finds them.
3. The end gives the evidence. If you have no number, name the artefact instead, and never invent one.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- Built a ___ Actions pipeline (test, build, Trivy scan, push) for a personal Python API, cutting manual release steps from 7 to 0.
```
<details><summary>Check the blanks</summary><code>GitHub</code></details>

### Prepare a two-minute introduction
Write it once, say it aloud, then trim it to about 250 words.
```markdown
1. Background: "I am a computer science graduate in Nigeria focusing on DevOps and AI engineering."
2. Skills: "I work with Linux, Git, Docker, GitHub Actions, Terraform and Kubernetes."
3. Project: "My main project is a small API I took from a laptop to a monitored Kubernetes deployment: 
   containerised, scanned in CI, deployed by a pipeline, with alerts and a 99.5 percent SLO."
4. Story: "The hardest bug was a failing health check caused by a wrong port, which I found by reading pod events."
5. Next: "I want a junior DevOps or SRE role where I can own a pipeline and learn on-call."
```

**Predict first.** Which of the five parts would an interviewer most likely ask about next, and why?

<details><summary>Check your prediction</summary>The story about the failing health check. It shows how you think, so prepare the details: what you saw, what you tried and what fixed it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Background and skills take two sentences and set the scene.
2. The project line follows one app from laptop to monitored cluster, which shows range.
3. The story gives a problem, a cause and a method.
4. The last line says what role you want, so the interviewer knows how to place you.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
containerised, ___ in CI, deployed by a pipeline, with alerts and a 99.5 percent SLO."
```
<details><summary>Check the blanks</summary><code>scanned</code></details>

### Scan your portfolio before making it public
A leaked key in Git history is the most common portfolio mistake. Scan the full history, not just the latest files.
```bash
# install gitleaks from its GitHub releases page or a package manager, then:
cd ~/devops-hub/projects/statusboard
gitleaks git . --verbose          # scans commit history (older versions: gitleaks detect --source .)
# Newer releases prefer: gitleaks git .   (history)  and  gitleaks dir .   (current files)
echo $?                                       # 0 means no findings, 1 means leaks were found
# If it finds a real key: revoke it at the provider first, then clean the history.
```

**Predict first.** <code>echo $?</code> prints 1 after the scan. What does that mean, and what do you do first?

<details><summary>Check your prediction</summary>Gitleaks found at least one secret. Revoke the key at the provider first, because deleting it from Git does not stop anyone who already copied it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>gitleaks git .</code> reads the commit history as well as the current files.
2. <code>--verbose</code> prints each finding with its file and commit.
3. <code>$?</code> holds the exit code, 0 for clean and 1 for leaks, which is how a pipeline can use the same command as a gate.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gitleaks ___ --source . --verbose          # scans commit history (older versions: gitleaks detect --source .)
```
<details><summary>Check the blanks</summary><code>detect</code></details>

### Debug without pasting secrets into websites
Online helpers are handy for fake data, but real tokens must never leave your machine. These local equivalents do the same jobs.
```bash
# Decode the payload of a JWT locally (base64url needs padding; this handles it)
jwt=$(cat token.txt)
payload=$(echo "$jwt" | cut -d. -f2 | tr '_-' '/+')
printf '%s' "$payload$(printf '=%.0s' $(seq 1 $(( (4 - ${#payload} % 4) % 4 ))))" | base64 -d | jq .
echo -n "hello" | base64                      # encode
echo "aGVsbG8=" | base64 -d                   # decode
echo -n "hello" | sha256sum                   # hash
uuidgen                                       # random id
diff -u old.yaml new.yaml                     # compare two files
exiftool photo.jpg                            # inspect image metadata before sharing
```

**Predict first.** The JWT payload decodes with no key at all. What does that tell you about putting secrets in a JWT?

<details><summary>Check your prediction</summary>Never do it. The payload is only base64url encoded, so anyone holding the token can read it. The signature stops changes, not reading. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>cut -d. -f2</code> takes the middle of the three dot-separated parts, the payload.
2. <code>tr &#x27;&#95;-&#x27; &#x27;/+&#x27;</code> converts the URL-safe alphabet back to normal base64.
3. The <code>printf &#x27;=%.0s&#x27;</code> part adds the missing padding so <code>base64 -d</code> accepts it.
4. The other commands encode, hash, compare and inspect files without sending anything to a website.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
echo -n "hello" | ___                      # encode
```
<details><summary>Check the blanks</summary><code>base64</code></details>

### A repeatable weekly rhythm
Plan the week on Sunday and review it on Saturday. Adjust the hours to your real timetable.
```yaml
# weekly-rhythm.yaml (about 10 hours a week)
monday:    { block: "study",  minutes: 90, goal: "read lesson sections and run the examples" }
tuesday:   { block: "study",  minutes: 90, goal: "do Lab 1 and Lab 2 without notes" }
wednesday: { block: "rest",   minutes: 0 }
thursday:  { block: "build",  minutes: 120, goal: "apply the module to the statusboard project" }
friday:    { block: "study",  minutes: 90, goal: "finish remaining labs, answer the quiz" }
saturday:  { block: "review", minutes: 60, goal: "update skills.yaml, log.sh entries, teach one idea aloud" }
sunday:    { block: "plan",   minutes: 30, goal: "choose next week's module and one deliverable" }
```

**Predict first.** Which day is for applying the lesson to your own project, and why does Saturday have no new material?

<details><summary>Check your prediction</summary>Thursday is the build block. Saturday is review: updating the tracker and teaching one idea aloud makes earlier study stick. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Monday and Tuesday are study and labs, so new ideas are practised within a day.
2. Wednesday has 0 minutes on purpose, because a planned rest is easier to keep than a skipped session.
3. Sunday's 30 minutes choose next week's module and one deliverable, so Monday starts without deciding.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Write the first line of "A repeatable weekly rhythm": ___
```
<details><summary>Check the blanks</summary><code>key</code></details>

### Which role fits the tasks you enjoy?
```python
roles = {
    "Cloud Security": {"iam", "alerts", "policy"},
    "Kubernetes":     {"clusters", "networking", "upgrades"},
    "Infrastructure": {"servers", "storage", "networking"},
    "Automation":     {"python", "apis", "testing"},
}
you_enjoy = {"python", "apis", "alerts"}
for role, tasks in sorted(roles.items(), key=lambda r: -len(r[1] & you_enjoy)):
    print(f"{role:<15}{len(tasks & you_enjoy)} of {len(tasks)}")
```
Output from a real run:
```text
Automation     2 of 3
Cloud Security 1 of 3
Kubernetes     0 of 3
Infrastructure 0 of 3
```

**Predict first.** Which role comes out on top for this list? <details><summary>Check your prediction</summary>Automation, with two of three. Change you_enjoy to your own list and run it again.</details>

**Trace it.**
1. Each role is a set of tasks.
2. The & sign keeps the tasks that appear in both sets.
3. Sorting by the size of the overlap puts the best fit first.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
overlap = tasks ___ you_enjoy
```
<details><summary>Check the blanks</summary><code>&amp;</code></details>

## Try it
### Lab 1: Make your personal roadmap
Goal: create a skills tracker covering all 25 modules and pick your path.
1. Create `~/devops-hub` and run `git init -b main` as in the examples.
2. Generate the tracker with a loop, then open it and set the status of the modules you already know (01 to 25 follow the order of the table above; for example 01 and 03) to `built` only if you can show evidence:
   ```bash
   cd ~/devops-hub
   : > skills.yaml
   for m in 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25; do
     printf -- '- module: "%s"\n  status: todo\n  evidence: ""\n' "$m" >> skills.yaml
   done
   ```
3. Decide: minimum path (about 140 hours) or full path (about 250 hours). Write the choice and your weekly hours at the top of `notes/plan.md`.
4. Compute your finish date: hours divided by weekly hours, plus 25 percent buffer. Write the date in the plan.
5. Commit: `git add -A && git commit -m "docs: roadmap and tracker"`.

**Verify:** `grep -c '^- module:' ~/devops-hub/skills.yaml` prints `25`, and `git -C ~/devops-hub log --oneline | head -1` shows your commit message.

### Lab 2: Get the machine and accounts ready
Goal: confirm your laptop can run the whole course and your accounts are safe.
1. Run the toolchain check from the examples and install what is missing as you reach each module (Docker, then Terraform, then kubectl and kind). Install only what you need now: Git, curl, jq and Docker.
2. Create a GitHub account if you have none and turn on two-factor authentication. Run `gh auth login`.
3. Create an SSH key if you have none: `ssh-keygen -t ed25519 -C "your-email"`, add the public key to GitHub, then test `ssh -T git@github.com`.
4. Create a kind cluster, list its nodes, and delete it to prove the laptop can handle it.
5. Optional, only when you reach the AWS module: create a separate AWS IAM user for labs (never use the root user for daily work), enable MFA, and add the budget guard.

**Verify:** `kind create cluster --name roadmap-lab && kubectl get nodes` shows one node with STATUS `Ready`; `ssh -T git@github.com` replies "Hi <username>! You've successfully authenticated"; then clean up with `kind delete cluster --name roadmap-lab`.

### Lab 3: Build the project board and the weekly habit
Goal: make your work visible with a board and a log, the same way a real team does.
1. Create the `statusboard` repo with the layout from the examples and push it with `gh repo create`.
2. Create the eight roadmap issues, then the project board, and add all issues to it.
3. On the board, move "Phase 1 Foundations" to In Progress and add a comment with this week's goal.
4. Set up `log.sh`, add today's entry, and schedule a recurring 30-minute calendar block named "weekly review".
5. Add a limit: at most two items In Progress. This is the work-in-progress limit idea from lean teams; it forces finishing before starting.

**Verify:** `gh issue list --label roadmap | wc -l` prints `8`, `gh project item-list 1 --owner "@me" | head` shows the issues, and `tail -n 2 ~/devops-hub/notes/learning-log.md` shows dated entries.

### Lab 4: Start the running project (the app every phase will use)
Goal: create the tiny status-board app with a test, a Makefile, a README and an ADR, so every later lab has somewhere to land.
1. In `~/devops-hub/projects/statusboard`, create `app/main.py` using only the standard library:
   ```bash
   cat > app/main.py <<'EOF'
   import json
   from http.server import BaseHTTPRequestHandler, HTTPServer

   def status():
       return {"service": "statusboard", "status": "ok"}

   class Handler(BaseHTTPRequestHandler):
       def do_GET(self):
           if self.path == "/health":
               body, code = b"ok", 200
           elif self.path == "/status":
               body, code = json.dumps(status()).encode(), 200
           else:
               body, code = b"not found", 404
           self.send_response(code)
           self.end_headers()
           self.wfile.write(body)

   if __name__ == "__main__":
       HTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
   EOF
   ```
2. Add a test `app/test_main.py` that imports `status` and asserts `status()["status"] == "ok"`.
3. Add the Makefile and README from the examples. Add `docs/adr/001-local-first.md`.
4. Add a "Roadmap" checklist to the README that lists what each future module will add: Dockerfile, image scan and signing, GitHub Actions, release strategy, Terraform, Kubernetes manifests, alerts and SLO.
5. Run `make test`, start the app with `make run` in a second terminal, commit and push. Run `gitleaks git .` before the push.

**Verify:** `make test` ends with `OK`; `curl -s localhost:8080/health` prints `ok`; `curl -s localhost:8080/status` prints `{"service": "statusboard", "status": "ok"}`; and the repository page on GitHub shows the README with the checklist.

## Common mistakes
- **You have watched 40 hours and cannot build anything alone** — tutorial hell: passive watching feels like progress → after each lesson close the video and rebuild the lab from a blank folder.
- **You know the names of 30 tools but cannot explain one flow** — tools-first learning → learn the flow (commit to production) first, then slot each tool into it. Tools expose a weak process, they do not fix it.
- **Kubernetes errors make no sense** — you skipped Linux and networking → go back to [Linux](#linux) and [Networking Essentials](#networking) and learn processes, permissions, DNS, ports and routing.
- **Four certificates and an empty GitHub** — collecting receipts instead of skills → build one end-to-end project and take exams only when they match a skill you can already show.
- **Unexpected cloud bill** — resources left running, or no budget guard → set a budget before labs, tag everything, run `terraform destroy`, and prefer kind and local Docker for practice.
- **Treating "10 deploys a day" as the goal** — copying a metric without the culture and automation behind it → aim at small, safe, reversible changes and improve your own lead time and failure rate.
- **Interview freezes on "describe your pipeline"** — your projects were copied and you cannot explain the choices → keep ADRs and a log of what broke, and practise the two-minute story aloud.
- **Claiming years of experience you do not have** — trying to look senior → state your real background and projects honestly; follow-up questions expose exaggeration quickly.
- **Textbook branching and environment diagrams do not match the team** — companies adapt the flow → learn the standard model, then ask what this team actually uses before changing any pipeline.
- **A hero engineer is the only one who knows how things work** — knowledge is not written down (the "Brent" problem in the novel) → document, script and automate, so any teammate can repeat your work.
- **A key is found in your public repo** — secrets committed to Git history → revoke the key first, then rewrite history, and add a gitleaks pre-commit hook and `.gitignore` before the next push.
- **You trust AI output you cannot read** — the assistant wrote Terraform or YAML and you applied it blindly → read every plan and diff, run it in a throwaway environment, and keep humans approving production changes.
- **A syllabus you saved is outdated** — older courses used versions that are now retired (for example the old Cloud Practitioner code or old Kubernetes APIs) → check the current docs and exam pages before relying on a note.

## Security notes
- Turn on two-factor authentication for GitHub, your cloud account and your email before you start. Use passkeys or an authenticator app instead of SMS where possible.
- Never use the cloud root user for daily work. Create a named user or role with the least privilege each lab needs, and never create long-lived root access keys.
- Never commit secrets, state files, `.env` files, kubeconfigs or private keys. Add a `.gitignore` on day one and scan history with gitleaks before making a repository public.
- Do not paste real tokens, production JWTs, customer data or private logs into online tools, even ones that claim to run in the browser. Use local equivalents (`jq`, `base64 -d`, `sha256sum`, `diff`).
- Practise security labs only on systems you own or on purpose-built practice platforms. Never test against other people's systems without written permission.
- Treat downloaded scripts, templates and "skills" from videos as untrusted. Read them before running, and run unfamiliar code in a VM or container, not on your main machine.
- In public portfolios, remove account IDs, internal hostnames and real email addresses from screenshots, state files and diagrams.
- Put a budget alert and a destroy habit on every cloud account, because a leaked key or a forgotten cluster often shows up first as a bill.
- Give any AI agent in your lab read-only access first, log its actions, and keep a human approving changes (see [AI, MLOps & AIOps](#ai-devops)).
- Verify certificate and course sources: buy exams only from the official vendor, and avoid "dumps", which are both a policy violation and a security risk.

## Interview questions
**Q:** How would you introduce yourself as a DevOps engineer with little experience?
**A:** State your background, the skills you have built, and one project you can explain end to end, then say what role you want. Be honest about experience level; a clear project story is more convincing than a long tool list.

**Q:** What is the difference between DevOps, SRE and platform engineering?
**A:** DevOps is a culture and set of practices for shipping and running software together. SRE applies engineering to reliability with SLOs, error budgets and on-call. Platform engineering builds internal tools and paved roads so product teams can deploy themselves.

**Q:** Why do you learn Linux and networking before Kubernetes?
**A:** Kubernetes runs on Linux and moves packets between nodes, so most failures are Linux, DNS, port or permission problems underneath. Knowing those makes the errors readable.

**Q:** Walk me through how a code change reaches production in a project you built.
**A:** A commit or pull request triggers a pipeline that builds, tests and scans the code, produces a versioned image, pushes it to a registry, and deploys it to a cluster by a manifest or GitOps controller. Monitoring then confirms health and an alert or rollback handles failures.

**Q:** Which certifications would you take and in what order?
**A:** Pick them to match skills you can already show: a cloud foundational exam, Security+ for security vocabulary, then KCNA and a hands-on Kubernetes exam such as CKA. A certificate is a receipt for skill, not a replacement for projects.

**Q:** Where do a DevOps engineer's tasks usually come from?
**A:** Requirements flow from the customer through business analysts, product management, product owners and architects to developers, who decide what infrastructure they need, which arrive as tickets. Good engineers also find delays in the delivery path and remove them.

**Q:** What is the difference between an epic and a story, and what is a sprint?
**A:** An epic is a large feature with acceptance criteria, and stories are the smaller tasks under it. A sprint is a fixed iteration, commonly two to three weeks, with planning at the start and a retrospective at the end.

**Q:** What are the four key delivery metrics?
**A:** Deployment frequency, lead time for changes, change failure rate and time to restore service. They measure speed and stability together.

**Q:** Why is "we deploy ten times a day" a poor goal?
**A:** The number is a result of automation, trust and small changes, not a cause. Chasing it without the supporting practices creates stress and failures.

**Q:** Your pipeline is slow. How do you decide what to fix first?
**A:** Measure first: find the longest stage and the biggest wait, using lead time and run duration data. Fix the constraint (for example add caching or run tests in parallel), because improving anything else will not shorten the total.

**Q:** How do you keep cloud costs under control while learning?
**A:** Use a separate account or user, set a budget alert, tag resources, prefer local tools such as kind and Docker, and destroy cloud resources the same day with `terraform destroy`.

**Q:** How would you prove a skill without work experience?
**A:** Build and publish an end-to-end project with a README, pipeline runs, infrastructure code, an ADR and metrics. Link it from your CV and be ready to walk through every decision.

**Q:** Where does AI fit into a DevOps career today?
**A:** It helps with drafting code, summarising logs and searching runbooks, but deterministic automation should do deployments and permission changes. Any AI agent that can act needs least privilege, logging and human approval.

**Q:** You are given a failing deployment and have no idea where to start. What do you do?
**A:** Check the layers in order: is the change deployed (pipeline), is the workload running (pod or process status and events), can it reach its dependencies (DNS, ports), and what do the logs and metrics say. A repeatable method beats guessing.

**Q:** When would you choose the 6-month minimum path over the full path?
**A:** When the goal is a first role or paid project soon. Cover Linux, networking, Git, Docker, CI/CD, one cloud, Terraform, Kubernetes and monitoring with one strong project, then learn the rest on the job.

## Quiz
### Why does the roadmap teach Linux and networking before Kubernetes?
- [ ] Kubernetes has no commands of its own
- [x] Most Kubernetes failures are really Linux, DNS, port or permission problems underneath
- [ ] Linux is required to pass every Kubernetes exam
- [ ] Networking is only needed for cloud providers

> Kubernetes is built on Linux and networking, so those skills make its errors readable.

### Which set of modules makes up the core of the 6-month minimum path?
- [ ] Only the security and enterprise modules
- [ ] Jenkins, GitLab, a second cloud and microservices
- [x] Linux, networking, Git, Docker, CI/CD, one cloud, Terraform and Ansible, Kubernetes, monitoring
- [ ] Security+ and AI only

> The minimum path ends with one full app on Kubernetes, built on the foundations in order.

### What turns a topic from "learning" to "built" in a skills tracker?
- [ ] Finishing a video
- [ ] Reading the cheat sheet once
- [x] Having evidence, such as a repo or a lab result
- [ ] Passing an unrelated quiz

> Evidence stops you from mistaking watching for knowing.

### What is the best use of a certification?
- [ ] Replacing a portfolio
- [ ] Proving you studied exam dumps
- [x] Confirming a skill you have already built and passing hiring filters
- [ ] Learning a tool from nothing in one night

> A certificate is a receipt for skills, so build first and certify second.

### Which role focuses mainly on SLOs, error budgets and on-call?
- [ ] Platform engineer
- [ ] Build and release engineer
- [x] Site reliability engineer
- [ ] Business analyst

> SRE applies engineering to reliability, with SLOs and error budgets as its tools.

### What should you do first if a real API key is found in your public repository?
- [ ] Delete the file and push again
- [ ] Make the repository private and keep using the key
- [x] Revoke the key at the provider, then clean the history and add scanning
- [ ] Rename the branch

> A key in Git history stays exposed until it is revoked, no matter what you delete later.

### Which is a safe way to inspect a production JWT?
- [ ] Paste it into a free website that says it works locally
- [ ] Post it in a chat to ask for help
- [x] Decode the middle part locally with base64 and jq
- [ ] Commit it to a private repo for later

> Real tokens must not leave your machine, and local tools do the same job.

### Which set best describes the four delivery metrics?
- [ ] CPU, memory, disk, network
- [x] Deployment frequency, lead time for changes, change failure rate, time to restore service
- [ ] Commits, pull requests, issues, stars
- [ ] Uptime, latency, errors, cost

> These four measure both the speed and the stability of delivery.

### Why use the same running project throughout the hub?
- [ ] It saves disk space
- [x] Each phase builds on the last, and the result is one end-to-end story you can explain
- [ ] Employers only accept one project
- [ ] Different projects cannot use Docker

> A connected project proves the whole path from commit to monitored production.

### Recall (DevOps Introduction): which pair of metrics describes how fast you deliver and how often you break things?
- [ ] CPU and memory
- [ ] Lines of code and number of tickets
- [ ] Uptime and number of servers
- [x] Deployment frequency and change failure rate
> Frequency and lead time describe speed, and change failure rate and time to restore describe stability. Together they are the four DORA metrics.

### Recall (DevOps Introduction): what is infrastructure as code?
- [x] Describing infrastructure in versioned text files applied by a tool
- [ ] Writing a script that only runs once
- [ ] Buying servers with a credit card
- [ ] Putting passwords in a repository
> IaC makes infrastructure reviewable and repeatable like application code.

### Recall (DevOps Introduction): why use a feature branch instead of pushing to main?
- [ ] Branches make commits faster
- [ ] Main cannot store files
- [x] Changes can be reviewed and tested before they reach the shared mainline
- [ ] It removes the need for tests
> A branch isolates work until review and CI have checked it.

### Which role mainly decides between several good designs and defends the choice?
- [ ] Automation engineer
- [ ] Kubernetes engineer
- [x] Cloud architect
- [ ] Junior DevOps engineer
> Architects weigh needs, cost and risk. That judgement grows from building and running systems first.

## Cheat sheet
| Command / term | What it does |
|---|---|
| Phase 0 Orient | DevOps culture, lifecycle, this map |
| Phase 1 Foundations | Linux, networking, shell scripting, Git and GitHub |
| Phase 2 Containers | Docker, Compose, container security |
| Phase 3 Pipelines | GitHub Actions, Jenkins, GitLab CI, releases and GitOps |
| Phase 4 Cloud and IaC | AWS, Azure and GCP, Terraform, Ansible |
| Phase 5 Kubernetes | Run and secure workloads on a cluster |
| Phase 6 Operate | Monitoring, logs, traces, SRE and incidents |
| Phase 7 Security | DevSecOps pipeline, Security+ foundations |
| Phase 8 Scale and AI | Enterprise process and metrics, microservices, AI and MLOps |
| 6-month path | Linux to Docker, CI/CD, AWS, Terraform, Ansible, Kubernetes, Observability, plus security basics |
| Skills tracker | File listing modules, status and evidence |
| Running project | One app (statusboard) taken through every phase |
| ADR | Short record of a decision and its trade-offs |
| Deployment frequency | How often you ship to production |
| Lead time for changes | Time from commit to running in production |
| Change failure rate | Share of deployments that cause a failure |
| Time to restore | How fast service recovers after a failure |
| `gh repo create NAME --public --source=. --push` | Create and push a GitHub repo from a folder |
| `gh issue create --title T --label L` | Create an issue from the terminal |
| `gh project create --owner "@me" --title T` | Create a GitHub Projects board |
| `kind create cluster --name N` | Free local Kubernetes cluster in Docker |
| `kind delete cluster --name N` | Remove it and free RAM |
| `aws budgets create-budget` | Set a spending alert on an AWS account |
| `gitleaks git .` | Scan the repo history for secrets |
| `git tag --sort=creatordate` | List releases to count deployment frequency |
| `jq` and `base64 -d` | Local replacements for online decoders |
| `make test` | One-command test run for the project |
| KCNA / CKA / CKAD / CKS | Kubernetes entry, admin, developer, security exams |
| Security+ | Vendor-neutral security exam; SY0-801 is current, and SY0-701 in English ends on 11 June 2027 |
| STAR / action-tool-result | Shapes for interview stories and CV bullets |

## Go deeper
- DevOps Adoption Playbook (book) — building an adoption roadmap, value stream mapping and cycle time.
- Effective DevOps (book) — culture, collaboration, tool choice and common anti-patterns.
- Reinventing ITIL in the Age of DevOps (book) — how process and change control fit with DevOps in large organisations.
- Continuous Delivery and DevOps: A Quickstart Guide (book) — running a DevOps change project, inspection workshops and metrics.
- The Phoenix Project (novel) — the four types of work, the Three Ways, constraints and hero culture, told as a story.
- DevSecOps Mega Project series, Day 0 (video) — what an end-to-end interview project looks like.
- DevOps to DevSecOps in 9 Hours (video) — a hands-on DevSecOps path with a capstone project.
- Absolute Prerequisite for Learning DevOps and the Free DevOps Course Day 1 and Day 2 (videos) — where DevOps tasks come from, SDLC, Scrum and Jira.
- DevOps Prerequisites Course (video, KodeKloud) — Linux, networking and a VirtualBox lab for beginners.
- KCNA and AWS Cloud Practitioner exam courses (videos, ExamPro) — certification structure and cloud and cloud-native vocabulary.
- https://docs.github.com/ — GitHub CLI, Projects and Actions reference.
- https://kubernetes.io/docs/ — official Kubernetes documentation and exam curriculum links.
- https://developer.hashicorp.com/terraform/docs — Terraform reference and certification information.
- https://dora.dev/ — the research behind the four delivery metrics.
- https://sre.google/books/ — free Google SRE books for the reliability career path.
