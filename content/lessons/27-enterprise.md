---
id: enterprise
title: Enterprise DevOps, ITIL & Metrics
group: Scale
order: 27
level: intermediate
time: 8h
summary: How DevOps works inside big, regulated organisations: change control and ITIL without the bureaucracy, audit trails from the pipeline, and the metrics that tell you whether delivery is really improving.
clear: true
---
## Overview
Enterprise DevOps is what happens when the ideas from the rest of this course (Git, CI/CD, containers, IaC, monitoring) meet a bank, a telco, a hospital or a government agency. Those places have auditors, regulators, change boards, service desks, vendor contracts, mainframes next to microservices, and thousands of people. You cannot just say "deploy ten times a day" there. You have to show that every change is reviewed, tested, approved by the right person, traceable to a ticket and reversible. The skill is making the pipeline itself produce that evidence so that control and speed stop fighting each other.

ITIL (Information Technology Infrastructure Library) is the best-known vocabulary for running IT as a service: incidents, problems, changes, releases, service catalogues, CMDBs, SLAs. Many job descriptions in Nigerian banks, fintechs and telcos still ask for it. ITIL v3 (2011) was process heavy and clashed with DevOps. ITIL 4 (2019) is lighter: it talks about a service value system, "practices" instead of rigid processes, and explicitly nods to Agile, Lean and DevOps. In this lesson you learn the ITIL ideas that matter to a DevOps engineer and how to automate them instead of filling forms.

Metrics close the loop. The four (now five) DORA metrics, value stream mapping and a simple maturity model let you answer "are we getting better, and what should we fix next?" with numbers instead of opinions. This lesson sits at the top of the pipeline: it wraps everything you built in lessons 06 to 21 in governance, roles and measurement.

After this lesson you will be able to explain CALMS, DORA and the ITIL core practices; design a change flow with standard, normal and emergency changes; build a pipeline with approval gates and an audit trail; compute the DORA metrics from GitHub data; assess an organisation's maturity and pick the next two improvements; and talk about all of it confidently in interviews.

**You will be able to:**
- Explain CALMS, the three ways and the four types of work.
- Run delivery and change processes that auditors accept: approvals, separation of duties, traceability.
- Measure delivery with DORA metrics and value stream maps.
- Use ITIL vocabulary (incident, problem, change, CMDB) alongside DevOps practice.

**Before you start:** You know CI/CD ([CI/CD](#cicd)), releases ([Releases and GitOps](#releases-gitops)) and the SRE basics ([SRE](#sre)).

## Why it matters
**Before:** Releases are rare, big and scary. A change request is a Word form emailed to a weekly Change Advisory Board (CAB). Developers throw a zip file over the wall to operations. Nobody can say who approved last month's outage, tests are run by hand, and auditors ask for screenshots. Work piles up behind one hero engineer, and unplanned firefighting eats the plan.

**After:** Every change is a small pull request linked to a ticket, reviewed by a named person, tested and scanned automatically, and promoted through environments by one pipeline. Low-risk changes are pre-approved ("standard changes"), risky ones get a human gate, and the pipeline logs who approved what and when. Incidents flow into the backlog with a known path to a hotfix, and post-incident reviews feed back into the pipeline. Four numbers on a dashboard show whether it is working.

**Real-world example:** Knight Capital (2012) lost about 440 million US dollars in roughly 45 minutes. A manual deployment missed one of eight servers, which kept an old feature flag meaning something different, and nobody could stop it fast enough. An automated deployment with a version check on every server, a kill switch and rehearsed incident response would each have limited the damage. That story is why regulated companies prefer Continuous Delivery (always releasable, human decides when) with strong audit trails, and why this lesson exists.

## Diagram
```mermaid
flowchart LR
    A[Ticket and PR] --> B[Review and CODEOWNERS]
    B --> C[CI tests and scans]
    C --> D[Artifact repo]
    D --> E{Change type}
    E -->|Standard| F[Auto deploy]
    E -->|Normal| G[Approval gate]
    E -->|Emergency| H[Fast path and review after]
    F --> I[Production]
    G --> I
    H --> I
    I --> J[Monitor and metrics]
    J -->|incident| K[Hotfix and post-mortem]
    K --> A
```

## Core concepts
### CALMS, the three ways and the wall of confusion
CALMS is a checklist for whether an organisation really does DevOps: Culture (shared ownership, blameless), Automation (pipeline, IaC), Lean (small batches, limit work in progress), Measurement (data, not feelings), Sharing (knowledge and tools reused across teams). An older form is CAMS, without Lean. The Phoenix Project novel gives the same idea as the Three Ways: (1) fast flow from dev to customer, (2) fast feedback and fixing quality at the source, (3) a culture of experimenting and learning from failure. Analogy: a factory line. If you speed up one station but not the bottleneck, the pile just grows in front of the bottleneck. Example: sprints of two weeks mean nothing if a test environment takes three weeks to get ("water-Scrum-fall").

**The wall of confusion.** Developers are rewarded for change, operations for stability, so each side blocks the other. DevOps puts both in one team around one product with shared goals ("you build it, you run it"). A common anti-pattern is creating a separate "DevOps team" of tool people, which just adds a third silo. In large enterprises a small platform or enablement team is fine if it builds self-service tools for product teams, but the DevOps skills must live inside every product team. Example: a platform team provides a reusable deploy workflow; product teams own their own pipelines and their own pager.

<!-- simple: CALMS asks five questions: culture, automation, lean, measurement, sharing. It tells you whether a company really does DevOps or just owns the tools. -->
<!-- deep: CALMS is a checklist; the three ways are flow, feedback and learning. The wall of confusion is the handoff gap between Dev and Ops. -->

### Four types of work and the constraint
The Phoenix Project says IT work is of four kinds: business projects, internal IT projects, changes, and unplanned work (firefighting). Unplanned work is the most destructive because it displaces everything else. Rules from Lean and the Theory of Constraints: make work visible (a board), limit work in progress (WIP), find the bottleneck (often one hero person or one slow approval) and improve that first. Hero culture is a smell: every time the hero fixes something nobody can repeat, the system gets dumber. Example: if only one person knows how to deploy, write that down as a script and a runbook.

<!-- simple: IT work is business projects, internal projects, changes and unplanned work. Unplanned work eats the rest, so find the constraint. -->
<!-- deep: Per The Phoenix Project: protect the bottleneck, limit work in progress and cut unplanned work. -->

### Adoption path and multi-speed IT
Puppet's State of DevOps 2018 describes a staged path. Start where Dev and Ops collide, which is application deployment; reuse deployment patterns; standardise (one OS, one monitoring interface, version control for all); then let people work without outside manual approval; then automate infrastructure; finally offer self-service. Simplify before you automate, otherwise you automate chaos. Success in one team ripples outward, while top-down "DevOps initiatives" without team wins usually fail. Executives usually see adoption more rosily than teams, so use measured data. Example: give every repo the same `deploy.sh <env>` entry point before buying any platform.

**Multi-speed IT.** Large companies run a stable core (core banking, ERP, mainframe) next to a fast edge (mobile apps, APIs). Classify applications by business risk and intent, not by fashion, and let each run at the speed it safely can. Slow cores that expose APIs slow the edge too, so optimise both. Every transformation also causes a productivity dip before gains: plan for it, take baseline numbers first, and keep executive cover for pilots. Example: a bank keeps core ledger changes on Continuous Delivery with CAB-approved windows, while the mobile app deploys daily.

<!-- simple: Start where Dev and Ops collide, prove value, then spread. Different systems can move at different speeds. -->
<!-- deep: Staged adoption: begin with one team and pain point, then standardise. Multi-speed IT lets fast and slow systems coexist with clear interfaces. -->

### Continuous Delivery versus Continuous Deployment in regulated settings
Delivery means every change is built, tested and ready, and a human or business rule decides when it goes live. Deployment means every change that passes the gates goes live automatically. Regulated finance often chooses delivery for core systems (stateful sessions, regulator sign-off, change windows) and deployment for stateless web or API services. Mixed is normal. The cheat phrase: delivery means you CAN deploy, deployment means you WILL deploy. Example: a product owner approves the production gate on Friday morning; the same pipeline deploys an internal dashboard on every merge.

<!-- simple: Delivery means every change is ready to release. Deployment means every change goes live automatically. Regulated firms often stop at delivery plus an approval. -->
<!-- deep: Continuous Delivery keeps releasable software with a manual release decision; Continuous Deployment removes it. Regulation may require the approval step. -->

### Environments and branching to match
The classic five environments are DEV, QA, pre-production (same configuration as prod), PROD and DR (disaster recovery, same configuration as prod). Five clusters is expensive, so small teams use two: a lower cluster for dev and test and a prod cluster, with release candidates (RC1, RC2) cut from dev. Gitflow maps branches to environments (develop to dev, release to staging, main to prod, hotfix from main) and fits explicitly versioned software. For continuously delivered web apps, trunk-based development with short-lived branches and feature flags is now generally preferred; the Gitflow author himself says so. Hotfixes branch from the production tag, never from develop, and are merged back to develop afterwards.

<!-- simple: Environments are rehearsal stages before production, and branching should match them. -->
<!-- deep: DEV, QA, pre-production and production, with branch strategy and promotion rules mirroring them. -->

### ITIL in one page: service, value, lifecycle and ITIL 4
A service delivers value to a customer without the customer owning the specific costs and risks. Value has utility (fit for purpose, what it does) and warranty (fit for use: performance, availability, security). ITIL v3 organised work in a lifecycle: Strategy, Design, Transition, Operation, with Continual Service Improvement around it. ITIL 4 replaces this with a Service Value System, four dimensions (organisations and people, information and technology, partners and suppliers, value streams and processes), the Guiding Principles (start where you are, progress iteratively with feedback, collaborate, think and work holistically, keep it simple, optimise and automate) and 34 practices. Terms you meet in interviews map across versions: v3 "change management" is v4 "change enablement". Analogy: building and running a shopping mall, where ITIL is the mall management.

<!-- simple: ITIL is a vocabulary for running services: a service gives value without the customer owning the cost and risk. -->
<!-- deep: Service value system, lifecycle and ITIL 4 practices. Use its terms to speak to operations and auditors. -->

### Incident, problem, request and service levels
An incident is an unplanned interruption or degradation: restore service fast, a workaround is fine. A problem is the underlying cause of one or more incidents: find and prevent. A known error is a problem with a known cause and a workaround but no permanent fix yet, kept in a Known Error Database (KEDB). A service request is a standard ask (access, a laptop), not a failure. Priority is impact times urgency. Support levels are L1 service desk (scripted), L2 shared specialists (configuration), L3 the product team (code fixes). Keep L2 outside the product team or developers drown in config tickets. Root-cause tools: 5 Whys, Ishikawa (fishbone), Kepner-Tregoe, Pareto. Blameless post-incident reviews look for contributing factors, not one culprit.

**Service levels.** An SLA is an agreement with a customer, an OLA is an agreement between internal teams, an underpinning contract (UC) is with a supplier. SRE vocabulary adds SLI (what you measure), SLO (the target) and error budget. Each extra nine of availability multiplies cost, so do not over-promise: 99.9 percent allows about 43 minutes of downtime per month, 99.99 percent about 4 minutes. Put availability targets on your toolchain (CI server, artifact repo) and test environments too, because when they are down nobody can ship.

<!-- simple: An incident is a break to fix fast. A problem is the cause to remove. A request is a routine ask. SLAs are the promises. -->
<!-- deep: Incident, problem, service request and service level management are separate processes with different goals. -->

### Change enablement: standard, normal and emergency
A change is adding, removing or modifying anything that could affect a service. Standard changes are pre-approved, low-risk and repeatable (OS patch, certificate renewal, log rotation); you follow a documented procedure and no meeting is needed. Normal changes need assessment and approval by a change authority. Emergency changes fix a live crisis; approval is quick and paperwork follows. An RFC (request for change) records trigger, description, affected items, justification, risk, test plan, back-out plan and window. The old CAB is a weekly meeting; research in Accelerate found that external approval boards do not improve stability and slow delivery, so ITIL 4 recommends a change authority matched to risk, with peer review and the pipeline doing most of the work. A useful pattern for continuous deployment: the board approves the pipeline and its quality gates once, then pre-authorises deployments for a period, withdrawing it if the change failure rate rises.

<!-- simple: A change is anything that could affect a service. Standard changes are pre-approved, normal ones need review, emergency ones are fast with review afterwards. -->
<!-- deep: Change enablement matches approval effort to risk, with templates for standard changes and an RFC for risky ones. -->

### Configuration management: CMDB versus source repo
In ITIL, configuration management means knowing your assets: a CMDB stores configuration items (servers, apps, databases, documents) and their relationships ("runs on", "depends on"). A CMS is all CMDBs plus incident, problem and change records. In developer language, "configuration management" means source control and tools like Ansible. These two meanings clash in meetings. Comprehensive configuration management joins three: the CMDB, the source repo (human-readable: code, scripts, config) and the artifact repo (binaries, with a snapshot partition for every build and a release partition for promoted builds). Rollback is redeploying the previous release binary. Drift (live differs from recorded) is found by comparing live state to the record automatically.

<!-- simple: A CMDB is a list of assets and how they relate. In a DevOps team your repo and IaC often hold the same truth. -->
<!-- deep: Compare a separate CMDB with desired state in source control, and detect drift between them. -->

### DORA metrics, value stream mapping and maturity
DORA (DevOps Research and Assessment, now part of Google Cloud) studies thousands of teams. Throughput metrics: deployment frequency and change lead time (commit to production). Stability metrics: change failure rate and failed deployment recovery time (formerly MTTR). Since 2024 DORA also tracks rework rate. The key finding is that speed and stability go together; they are not a trade-off. A value stream map lists each step from idea to customer with working time and waiting time; efficiency is value-adding time divided by total lead time (for example 10.5 days of work in 52.5 days is 20 percent). Most delay is waiting in queues for approvals and environments. Metrics measure systems, not people: never use commit counts to reward or punish, and beware Goodhart's law (a measure that becomes a target stops being a good measure).

**Maturity models.** A maturity model scores practices (source control, branching, CI, tests, infrastructure, deployment, logging, monitoring, alerting) from none to advanced and turns the lowest scores into a roadmap. The Booz Allen questionnaire scores each indicator 0, 1, 3, 5 or 7 and maps totals to Base, Beginner, Intermediate, Advanced and Extreme. Use any simple version: score yourself, choose the two lowest practices for the next sprint, re-score monthly. Pair it with a business case, baseline KPIs, a coach, and a pilot team with permission to fail. Scale with a Center of Competency (a volunteer MVP first), reusable templates, and shared standards. Measure culture too, for example with a short survey.

<!-- simple: DORA metrics measure delivery: how often, how fast, how often it fails and how quickly you recover. A value stream map shows where work waits. -->
<!-- deep: Deployment frequency, lead time, change failure rate and time to restore. Maturity models guide improvement; do not use metrics to rank people. -->

### Compliance as code and separation of duties
Auditors want proof of separation of duties (the person who writes code is not the only one who approves it into production), traceability and least privilege. DevOps satisfies this with pipeline controls: tickets linked to every commit, mandatory review, CODEOWNERS for risky paths, automated tests and scans, an approval gate on the production environment, read-only and audited developer access to production, and pipeline logs kept as records. From one release you should be able to answer who asked, who changed, who reviewed, what tests ran and when it was deployed. This is compliance as code. Feature flags are technical debt: remove them after rollout.

<!-- simple: Auditors want proof that the person who writes code is not the only one who approves it. Compliance as code produces that proof automatically. -->
<!-- deep: Separation of duties through branch protection, CODEOWNERS, required reviewers and recorded approvals. -->

### Platform engineering: golden paths and internal developer platforms
When every team builds its own pipeline, monitoring and security setup, they all reinvent the same things, and the unsafe shortcuts multiply. **Platform engineering** answers this by treating the common parts as a product with developers as its customers. An **internal developer platform (IDP)** gives teams self-service access to environments, pipelines, databases and dashboards without waiting for a ticket. Its centrepiece is the **golden path** (or paved road): a template that creates a new service with the good defaults already in place, such as an owner, a health endpoint, a tested CI pipeline, a runbook stub, standard alerts and the right security checks. Teams can leave the path, but the easy route is also the safe route, so most do not.

A **developer portal** (Backstage is a common one) is the front door: a catalogue of services and owners, the templates, and the docs in one place. Measure it like a product: time to the first deploy, how many services follow the path, and developer satisfaction, not how many tools you installed. Keep it thin and opinionated, with platform APIs underneath so teams can automate it. Two traps: building a platform nobody asked for, and making the path mandatory so tightly that teams route around it. Pair the path with a **conformance check** that reports which services drift from it, as a nudge before it is a rule.

- **IDP:** self-service infrastructure as a product.
- **Golden path:** a template with owner, health check, CI and alerts built in.
- **Portal:** catalogue, templates and docs in one place.
- **Conformance:** report drift from the path early.

<!-- flow: Developer picks a template:laptop|Service created with defaults:gear|CI and alerts wired:check|Catalogue lists owner:doc|Conformance reports drift:eye -->
<!-- say: Platform engineering treats the shared parts as a product. | A golden path makes the safe way the easy way. | A portal is the front door. | Check conformance and nudge before enforcing. -->
<!-- ex: 19 -->
<!-- q: A template that creates a service with good defaults is called a ___ path | ___ path | golden | Also called a paved road. -->

<!-- simple: Make the safe way the easy way, and let teams serve themselves. -->
<!-- deep: An IDP offers self-service golden paths, a portal and conformance checks; judge it by adoption and time to first deploy. -->

### A service catalogue with Backstage
At ten services everyone knows who owns what. At two hundred, nobody does, and the first twenty minutes of every incident go on finding out. A **developer portal** answers it on one page.

**Backstage** is an open-source portal that Spotify made and gave to the CNCF. It has four parts:

- **Software catalogue:** every service, its owner, its links and what it depends on
- **Software templates:** a form that creates a new service with the pipeline, alerts and docs already in place
- **TechDocs:** documentation written as Markdown next to the code
- **Plugins:** pipelines, Kubernetes, costs and on-call shown on the service's page

The catalogue is fed by a small file in each repository, `catalog-info.yaml`. The team that owns the code owns the file, so the list stays true.

Be honest about the cost. Backstage is a framework, not a finished product. Somebody has to build it, host it and keep it up to date. For a small company, a table with service, owner, repository and runbook gives most of the value on the first afternoon. Start there, and move when the table hurts.

<!-- simple: It is the board at the entrance of a big office block: who is on which floor, what they do, and how to call them. A small house does not need one. -->
<!-- deep: Entities have a kind (Component, API, System, Resource, Group, User) and relations such as ownedBy and dependsOn. Backstage discovers catalog-info.yaml files through its integrations. Measure the portal by use: time to create a service, the share of services with an owner, and how often people look someone up during an incident. -->

### FinOps: making cost an engineering number
In a house where one person pays the power bill and everyone else owns a switch, the lights stay on all night. Cloud bills work like that. Finance sees a number at the end of the month, and engineers create it every day. **FinOps** puts the number next to the switch.

The FinOps Foundation describes three phases that you go round again and again:

1. **Inform.** See who spends what. Without this, the rest is guessing.
2. **Optimize.** Remove waste, then pay a better rate for what is left.
3. **Operate.** Make it a habit: budgets, alerts, a short review each month.

**Start with tags.** Every resource gets an owner, an environment and a service. Enforce them in Terraform, because nobody goes back to add them later.

Then look for waste in this order. It runs from easiest to hardest:

| Waste | Fix |
|---|---|
| Things nobody uses: loose disks, old snapshots, idle load balancers | delete them |
| Test systems running all night | switch them off outside working hours |
| Servers and pods much larger than needed | **right-size** from two weeks of real use |
| Logs and metrics nobody reads | shorter storage time, fewer labels |
| Steady work at the full price | a one or three year commitment |
| Work that can be interrupted | spot machines |

In Kubernetes the bill hides inside shared nodes. You pay for what pods **request**, not for what they use. A tool such as **OpenCost** splits the cost by namespace and team.

The best number is not the total. It is the **unit cost**: money per order, per customer, per thousand requests. A bill that doubles while orders triple is good news.

Two warnings. Never cut what keeps you safe, such as backups, the second zone or audit logs, without asking whoever owns that risk. And buy commitments **last**, or you will be locked into paying for waste.

<!-- simple: Put the electricity meter beside the light switch. When people can see what a thing costs, they turn it off themselves. -->
<!-- deep: Allocation needs a rule for shared costs such as the control plane, idle capacity and data transfer. Showback shows each team its cost, chargeback bills it. Put a cost estimate in the pull request, for example with Infracost, so the discussion happens before the money is spent. Data leaving a zone or a region is the line people miss most often. -->

## Commands and examples
### Count deployments per week with the GitHub CLI
Use this for deployment frequency when your deploy workflow is named `deploy.yml`. Needs `gh auth login` and `jq` (`sudo apt install jq`).
```bash
# list successful runs of the deploy workflow on main, last 200 runs
gh run list --workflow deploy.yml --branch main --status success \
  --limit 200 --json createdAt,databaseId > runs.json

# group by ISO week and count: this is deployment frequency
jq -r '.[] | .createdAt[0:10]' runs.json \
  | xargs -I{} date -d {} +%G-W%V \
  | sort | uniq -c
```

**Predict first.** The output has a line <code>6 2026-W50</code>. What does it mean?

<details><summary>Check your prediction</summary>Six successful deploy runs on main in ISO week 50, so deployment frequency was six that week. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>gh run list</code> filters to successful runs of one workflow on one branch and saves them as JSON.
2. <code>.createdAt&#91;0:10&#93;</code> keeps only the date part of the timestamp.
3. <code>date -d {} +%G-W%V</code> turns each date into its ISO year and week.
4. <code>sort | uniq -c</code> counts equal lines. <code>sort</code> is needed because <code>uniq</code> compares only neighbours.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gh run list --workflow deploy.yml --branch ___ --status success
```
<details><summary>Check the blanks</summary><code>main</code></details>

### Compute change lead time from Git
Lead time for changes = time from commit to production. This approximates it using the commit time versus the release tag time.
```bash
#!/usr/bin/env bash
# lead_time.sh: for each release tag, show hours between each commit and the tag
set -euo pipefail
prev=""
for tag in $(git tag --sort=creatordate); do
  tag_ts=$(git log -1 --format=%ct "$tag")           # tag commit time (epoch seconds)
  range=${prev:+$prev..}$tag                         # commits new in this release
  for c in $(git rev-list "$range"); do
    c_ts=$(git log -1 --format=%ct "$c")
    echo "$tag $c $(( (tag_ts - c_ts) / 3600 ))h"    # hours from commit to release
  done
  prev=$tag
done
```

**Predict first.** The first tag has no tag before it. What range does the script use for it?

<details><summary>Check your prediction</summary>Just the tag, so every commit up to it is counted. <code>${prev:+$prev..}</code> expands to nothing while <code>prev</code> is empty. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>git tag --sort=creatordate</code> walks releases from oldest to newest.
2. <code>git rev-list &quot;$range&quot;</code> lists the commits that are new in that release.
3. <code>%ct</code> gives the commit time in seconds, and dividing the difference by 3600 gives hours.
4. <code>prev=$tag</code> moves the window forward. This measures commit to tag, so add the deploy delay if tagging is not deploying.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
set -euo ___
```
<details><summary>Check the blanks</summary><code>pipefail</code></details>

### Change failure rate and recovery time from labelled issues
Label every failed release or hotfix issue `change-failure` and every outage `incident`. Then count.
```bash
# change failure rate = failed changes / total deployments in the same period
fail=$(gh issue list --label change-failure --state all --limit 500 --json createdAt \
  --jq '[.[] | select(.createdAt > "2026-11-01")] | length')
deploys=$(gh run list --workflow deploy.yml --status success --limit 500 --json createdAt \
  --jq '[.[] | select(.createdAt > "2026-11-01")] | length')
echo "failures=$fail deploys=$deploys"
python3 -c "print(f'CFR = {$fail/$deploys:.0%}')"   # needs deploys > 0

# recovery time: hours between an incident issue opening and closing
gh issue list --label incident --state closed --limit 100 --json createdAt,closedAt \
  --jq '.[] | ((.closedAt|fromdate) - (.createdAt|fromdate)) / 3600'
```

**Predict first.** <code>failures=3 deploys=60</code>. What does the script print for CFR, and what breaks if there were no deployments?

<details><summary>Check your prediction</summary><code>CFR = 5%</code>. With zero deployments the Python line divides by zero and fails, which is why the comment says it needs deploys above 0. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first query counts issues labelled <code>change-failure</code> since the start date.
2. The second counts successful deploys over the same period; mixing periods would make the ratio meaningless.
3. The last query subtracts opening time from closing time for each incident and divides by 3600 to get hours.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gh issue ___ --label incident --state closed --limit 100 --json createdAt,closedAt
```
<details><summary>Check the blanks</summary><code>list</code></details>

### Production approval gate (delivery approval)
GitHub Environments with required reviewers act as the "delivery approval" step. Create the environment `production` under Settings, Environments, and add reviewers. The job pauses until a reviewer approves, and the approval is logged.
```yaml
# .github/workflows/release.yml
name: release
on:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  build-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: make test              # unit tests: any failure stops the line
  deploy-staging:
    needs: build-test
    runs-on: ubuntu-latest
    environment: staging            # no reviewers: automatic
    steps:
      - uses: actions/checkout@v7
      - run: ./deploy.sh staging
  deploy-prod:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment: production         # required reviewers: pauses here for approval
    steps:
      - uses: actions/checkout@v7
      - run: ./deploy.sh production
```
Note: required reviewers on environments for private repositories need a paid plan (Team or Enterprise); on the free plan they work for public repositories.

**Predict first.** Unit tests fail. Does <code>deploy-staging</code> run, and does anyone get asked to approve production?

<details><summary>Check your prediction</summary>Neither. <code>needs: build-test</code> stops staging, and <code>deploy-prod</code> needs staging, so the approval step is never reached. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The workflow starts on a push to main with a read-only token.
2. <code>needs</code> chains the three jobs, so each waits for the one before to succeed.
3. <code>environment: production</code> is what pauses the job. The required reviewers are set in the repository settings, not in this file.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- run: make ___              # unit tests: any failure stops the line
```
<details><summary>Check the blanks</summary><code>test</code></details>

### Require a ticket ID in every pull request
Traceability: every change must point to a ticket (here an issue number such as `#42` or a Jira key such as `OPS-123`).
```yaml
# .github/workflows/ticket-check.yml
name: ticket-check
on:
  pull_request:
    types: [opened, edited, synchronize]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - name: PR title must contain a ticket
        env:
          TITLE: ${{ github.event.pull_request.title }}   # via env, never inline in the script
        run: |
          if ! echo "$TITLE" | grep -Eq '(#[0-9]+|[A-Z]+-[0-9]+)'; then
            echo "Add a ticket ID like #42 or OPS-123 to the PR title"
            exit 1
          fi
```

**Predict first.** A pull request is titled "Fix login bug". Does the check pass? What about "OPS-123 fix login bug"?

<details><summary>Check your prediction</summary>The first fails and prints the hint. The second passes, because <code>&#91;A-Z&#93;+-&#91;0-9&#93;+</code> matches OPS-123. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>types</code> includes <code>edited</code>, so fixing the title runs the check again.
2. The title is passed through <code>env</code>, so a title containing shell code is treated as text and not executed.
3. <code>grep -Eq</code> is silent and only sets the exit code; <code>!</code> flips it, so no match leads to <code>exit 1</code>.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
types: [opened, ___, synchronize]
```
<details><summary>Check the blanks</summary><code>edited</code></details>

### CODEOWNERS for high-risk paths
A named reviewer must approve changes to sensitive files. This is the "separation of duties" control. Pair it with a branch rule that requires code owner review.
```text
# .github/CODEOWNERS  (last matching pattern wins)
*                       @my-org/developers
/infra/                 @my-org/platform-team
/.github/workflows/     @my-org/platform-team @my-org/security
/src/auth/              @my-org/security
/db/migrations/         @my-org/dba
```

**Predict first.** A change touches <code>/.github/workflows/deploy.yml</code>. Which owners are asked: developers, platform, security, or all three?

<details><summary>Check your prediction</summary>Platform and security. The last matching pattern wins, so the later line replaces the <code>&#42;</code> line instead of adding to it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>&#42;</code> gives every file a default owner.
2. The more specific paths come after it so they can override it.
3. The file only requests reviews. A branch rule must require code owner review for it to block a merge.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
*                       @my-org/___
```
<details><summary>Check the blanks</summary><code>developers</code></details>

### Protect main with the GitHub API
Branch protection forces reviews and passing checks. Rulesets are the newer mechanism; this classic API call is short and scriptable. Replace owner and repo.
```bash
gh api -X PUT repos/OWNER/REPO/branches/main/protection --input - <<'JSON'
{
  "required_status_checks": {"strict": true, "contexts": ["build-test", "check"]},
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "required_approving_review_count": 1,
    "require_code_owner_reviews": true,
    "dismiss_stale_reviews": true
  },
  "restrictions": null
}
JSON
# note: on private repos this needs GitHub Team or Enterprise
```

**Predict first.** You are an admin and in a hurry. Can you push past a failing <code>build-test</code> check?

<details><summary>Check your prediction</summary>No. <code>enforce&#95;admins: true</code> applies the same rules to admins. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>strict: true</code> means the branch must be up to date with main before merging.
2. <code>contexts</code> must match the check names exactly, or the pull request waits for a check that never reports.
3. <code>dismiss&#95;stale&#95;reviews</code> cancels an approval when new commits arrive, so nobody approves one thing and merges another.
4. <code>--input -</code> reads the JSON from the heredoc.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Write the first line of "Protect main with the GitHub API": ___
```
<details><summary>Check the blanks</summary><code>key</code></details>

### Standard change as an issue template
A standard change is pre-approved, so the template makes the trigger, window and steps explicit. This is how a runbook-backed standard change looks in GitHub.
```yaml
# .github/ISSUE_TEMPLATE/standard-change-cert-renewal.yml
name: Standard change - TLS certificate renewal
description: Pre-approved, low risk. Use only when the certificate expires within 30 days.
labels: [standard-change]
body:
  - type: input
    id: host
    attributes: {label: Host or service, placeholder: app.example.com}
    validations: {required: true}
  - type: dropdown
    id: window
    attributes:
      label: Window
      options: ["00:00-04:00 UTC", "Business hours with on-call present"]
    validations: {required: true}
  - type: textarea
    id: steps
    attributes:
      label: Procedure followed
      value: |
        1. Renew with certbot renew
        2. Run nginx -t, then systemctl reload nginx
        3. Check expiry with openssl s_client
        4. Close this issue (closing is mandatory)
```

**Predict first.** Why does this change need no approval meeting?

<details><summary>Check your prediction</summary>It is a standard change: low risk, done the same way each time and approved in advance. The form records that the agreed steps were followed. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>labels</code> tags every issue, so standard changes can be counted later.
2. <code>required: true</code> stops the form being submitted without a host, a window and the steps.
3. The procedure is pre-filled, including <code>nginx -t</code> before the reload, so the check is not forgotten.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
name: Standard ___ - TLS certificate renewal
```
<details><summary>Check the blanks</summary><code>change</code></details>

### Normal change request (RFC) template
For risky changes the RFC captures what an approver needs. Link it from the pull request.
```yaml
# .github/ISSUE_TEMPLATE/rfc.yml
name: RFC - normal change
description: Needs approval from the change authority before production.
labels: [rfc]
body:
  - type: textarea
    id: what
    attributes: {label: What and why, description: Trigger, description of the change, and impact of not doing it}
    validations: {required: true}
  - type: input
    id: ci
    attributes: {label: Affected services or configuration items}
  - type: dropdown
    id: risk
    attributes: {label: Risk, options: [Low, Medium, High]}
  - type: textarea
    id: test
    attributes: {label: Test plan}
  - type: textarea
    id: backout
    attributes: {label: Back-out plan, description: How to undo within the window}
    validations: {required: true}
  - type: input
    id: window
    attributes: {label: Proposed window (date and time with timezone)}
```

**Predict first.** Which fields must be filled before the form can be submitted, and why those?

<details><summary>Check your prediction</summary>"What and why" and "Back-out plan". Without the first nobody can judge the change; without the second nobody can undo it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The <code>rfc</code> label separates normal changes from standard ones.
2. Affected services and risk help the approver decide how much review is needed.
3. The window field asks for a timezone, which avoids a common mistake between teams.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
name: RFC - normal ___
```
<details><summary>Check the blanks</summary><code>change</code></details>

### Incident to hotfix flow
Incidents that need a code fix branch from the production tag, not from develop, then merge back everywhere.
```bash
# a P1 incident issue (#57) was raised from an alert
git fetch --tags
git switch -c hotfix/1.3.1 v1.3.0              # branch from the production tag
# ...fix and test...
git commit -am "Fix null pointer in checkout (#57)"
git push -u origin hotfix/1.3.1
gh pr create --base main --title "Hotfix 1.3.1 (#57)" --body "Fixes #57"
# after the pipeline deploys and smoke tests pass:
git tag -a v1.3.1 -m "Hotfix for #57" && git push --tags
git switch develop && git merge main            # carry the fix back so it is not lost
```

**Predict first.** Why branch from the tag <code>v1.3.0</code> and not from the latest main?

<details><summary>Check your prediction</summary>Main may hold unreleased work. Starting from the tag means the hotfix ships only the fix on top of what production runs. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>git switch -c hotfix/1.3.1 v1.3.0</code> creates the branch at the released commit.
2. <code>(#57)</code> links the commit to the incident, and <code>Fixes #57</code> closes the issue when the pull request merges.
3. The new tag marks what was released, so the next hotfix has a starting point.
4. Merging main back into develop stops the bug returning in the next release.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git switch -c hotfix/1.3.1 v1.3.0              # ___ from the production tag
```
<details><summary>Check the blanks</summary><code>branch</code></details>

### Snapshot and release artifact promotion
Every build goes to a snapshot repository; only approved builds are promoted to release. Rollback means redeploying the previous release tag. This example uses GitHub Container Registry images.
```bash
SHA=$(git rev-parse --short HEAD)
docker build -t ghcr.io/OWNER/app:snapshot-$SHA .   # every CI build
docker push ghcr.io/OWNER/app:snapshot-$SHA

# promotion after approval: retag the SAME image, do not rebuild
docker pull ghcr.io/OWNER/app:snapshot-$SHA
docker tag  ghcr.io/OWNER/app:snapshot-$SHA ghcr.io/OWNER/app:release-1.4.0
docker push ghcr.io/OWNER/app:release-1.4.0

# rollback: redeploy the previous release tag
docker compose pull && APP_TAG=release-1.3.0 docker compose up -d
```

**Predict first.** Why is the approved image retagged and not rebuilt from the same commit?

<details><summary>Check your prediction</summary>A rebuild can pull newer base layers or packages, so you would ship something nobody tested. Retagging points a new name at the same bytes. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Every CI build is tagged <code>snapshot-&lt;commit&gt;</code>, so an image can be traced to its source.
2. <code>docker tag</code> adds the release name without changing the content, so the digest stays the same.
3. Rollback deploys the previous release tag, which works only if old tags are kept. This assumes <code>compose.yaml</code> reads <code>APP&#95;TAG</code>.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ -t ghcr.io/OWNER/app:snapshot-$SHA .   # every CI build
```
<details><summary>Check the blanks</summary><code>build</code></details>

### Post-deploy version check (the Knight Capital lesson)
After every deployment, verify that every instance runs the expected version, and fail the pipeline if any does not.
```bash
#!/usr/bin/env bash
# verify_version.sh <expected-sha> <host>...
set -u
expected=$1; shift
bad=0
for host in "$@"; do
  got=$(curl -fsS "http://$host/__version__" | jq -r .commit)   # app exposes its commit
  if [ "$got" != "$expected" ]; then
    echo "MISMATCH on $host: got $got expected $expected"
    bad=1
  fi
done
exit $bad     # non-zero turns the pipeline red
```

**Predict first.** Seven of eight hosts report the new commit. What does the script print and return?

<details><summary>Check your prediction</summary>One MISMATCH line for the old host, and exit code 1, so the pipeline turns red. One forgotten server is exactly the failure this catches. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>shift</code> removes the expected SHA, leaving only the hosts in <code>$@</code>.
2. <code>curl -fsS</code> fails on an HTTP error, so a broken host gives an empty version and counts as a mismatch.
3. <code>bad=1</code> is remembered while the loop goes on, so you see every wrong host in one run.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
exit $bad     # non-zero ___ the pipeline red
```
<details><summary>Check the blanks</summary><code>turns</code></details>

### Drift detection against a recorded desired state
A mini CMDB check with Ansible: the playbook declares the desired state, and check mode reports drift without changing anything.
```yaml
# drift.yml - desired state for a web host
- hosts: web
  become: true
  tasks:
    - name: nginx installed at the recorded state
      ansible.builtin.apt:
        name: nginx
        state: present
    - name: SSH root login disabled
      ansible.builtin.lineinfile:
        path: /etc/ssh/sshd_config
        regexp: '^#?PermitRootLogin'
        line: 'PermitRootLogin no'
```
```bash
# report drift only (changed=N means the host differs); run from cron or a scheduled workflow
ansible-playbook -i inventory.ini drift.yml --check --diff
# remediate when approved
ansible-playbook -i inventory.ini drift.yml
```

**Predict first.** Someone turned root login back on by hand. What does the <code>--check --diff</code> run change on the server?

<details><summary>Check your prediction</summary>Nothing. It reports <code>changed=1</code> and shows the line that would change. Only the run without <code>--check</code> fixes it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The playbook is the recorded desired state: Nginx installed and <code>PermitRootLogin no</code>.
2. The regular expression <code>^#?PermitRootLogin</code> matches the line whether or not it is commented out.
3. <code>--check</code> previews and <code>--diff</code> shows the exact difference, so it is safe to run on a schedule.
4. A real change to <code>sshd&#95;config</code> also needs an SSH reload, which this short playbook leaves out.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- name: nginx ___ at the recorded state
```
<details><summary>Check the blanks</summary><code>installed</code></details>

### Canary with Nginx weights
Send about 10 percent of traffic to the new version first and watch errors. Blue/green is the alternative: two full stacks and a switch.
```nginx
# /etc/nginx/conf.d/app.conf
upstream app {
    server app_v1:8080 weight=9;   # stable version, 90% of requests
    server app_v2:8080 weight=1;   # canary, 10% of requests
}
server {
    listen 80;
    location / { proxy_pass http://app; }
}
```
```bash
sudo nginx -t && sudo systemctl reload nginx              # validate, then reload with no downtime
for i in $(seq 1 50); do curl -s -o /dev/null -w "%{http_code}\n" localhost; done | sort | uniq -c
```

**Predict first.** You send 50 requests and the canary returns 500 for everything. Roughly what counts do you see?

<details><summary>Check your prediction</summary>About 45 lines of 200 and 5 of 500, because weights 9 and 1 split traffic 90 to 10. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>upstream app</code> lists both versions with their weights.
2. <code>nginx -t</code> checks the file before the reload, so a typo does not take the site down.
3. The loop prints only status codes, and <code>sort | uniq -c</code> counts them.
4. To roll back, remove the v2 line or mark it <code>down</code>, then reload.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
server app_v1:8080 weight=9;   # ___ version, 90% of requests
```
<details><summary>Check the blanks</summary><code>stable</code></details>

### Maturity self-assessment script
Score each practice 0 to 5, print the total and the two weakest practices to put in the next sprint.
```python
#!/usr/bin/env python3
# maturity.py - a simple scorecard
scores = {
    "source control for app and infra": 4,
    "branching and review": 3,
    "CI with unit tests": 4,
    "infrastructure as code": 2,
    "automated deployment": 3,
    "central logs and alerts": 1,
    "security scans in pipeline": 2,
}
total, maximum = sum(scores.values()), 5 * len(scores)
print(f"Score: {total}/{maximum} ({total/maximum:.0%})")
for name, s in sorted(scores.items(), key=lambda kv: kv[1])[:2]:
    print("Improve next:", name, s)
```

**Predict first.** The scores add up to 19 of 35. Which two areas does the script tell you to improve next?

<details><summary>Check your prediction</summary>Central logs and alerts (1), then infrastructure as code (2). Security scans also scores 2, but Python's sort keeps the original order for ties. It prints <code>Score: 19/35 (54%)</code>. Output checked by running it.</details>

**Trace it.**

1. <code>scores</code> holds one mark out of 5 for each practice.
2. <code>maximum</code> is 5 times the number of practices.
3. <code>sorted(..., key=lambda kv: kv&#91;1&#93;)&#91;:2&#93;</code> orders by score and keeps the two lowest.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
total, ___ = sum(scores.values()), 5 * len(scores)
```
<details><summary>Check the blanks</summary><code>maximum</code></details>

### Value stream map arithmetic
Record working time and waiting time per step, then compute efficiency and find the biggest queue.
```python
# vsm.py - times in hours: (step, work, wait_after)
steps = [("code", 16, 8), ("review", 2, 24), ("test", 8, 72),
         ("approval", 1, 120), ("deploy", 2, 0)]
work = sum(w for _, w, _ in steps)
total = sum(w + q for _, w, q in steps)
print(f"lead time {total}h, working {work}h, efficiency {work/total:.0%}")
print("biggest wait after:", max(steps, key=lambda s: s[2])[0])
```

**Predict first.** The work itself takes 29 hours. Guess the total lead time, and which wait is the longest.

<details><summary>Check your prediction</summary>253 hours, so only 11% of the time is work. The longest wait, 120 hours, comes after approval. Coding faster would barely help. Output checked by running it.</details>

**Trace it.**

1. Each tuple is a step, its working hours and the wait after it.
2. <code>work</code> adds the working hours; <code>total</code> adds work and waiting.
3. <code>max(steps, key=lambda s: s&#91;2&#93;)</code> finds the step with the longest wait.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
work = sum(w for _, w, _ in ___)
```
<details><summary>Check the blanks</summary><code>steps</code></details>

### Availability and error budget with PromQL
SLO-style monitoring for a service exposing `http_requests_total` with a `code` label (assumed metric names; match your own).
```promql
# availability over 30 days: share of non-5xx responses
sum(rate(http_requests_total{code!~"5.."}[30d])) / sum(rate(http_requests_total[30d]))

# error budget burn: how many times faster than allowed are we failing, for a 99.9% SLO
(sum(rate(http_requests_total{code=~"5.."}[1h])) / sum(rate(http_requests_total[1h]))) / 0.001
```

**Predict first.** The second query returns 10. Is that good or bad?

<details><summary>Check your prediction</summary>Bad. You are failing ten times faster than a 99.9% target allows, so a 30-day error budget would be gone in about three days. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>code!~&quot;5..&quot;</code> keeps responses that are not server errors, and dividing by all responses gives availability.
2. The second query uses a 1-hour window, so it shows what is happening now.
3. Dividing by 0.001 compares the error ratio with the allowed 0.1%. A result of 1 means exactly on budget.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Write the first line of "Availability and error budget with PromQL": ___
```
<details><summary>Check the blanks</summary><code>key</code></details>

### Reusable deployment workflow
One standard deploy pipeline for all repos: only the parameters change. This reflects "reuse deployment patterns".
```yaml
# in repo platform-workflows: .github/workflows/deploy.yml
on:
  workflow_call:
    inputs:
      app: {required: true, type: string}
      environment: {required: true, type: string}
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: ${{ inputs.environment }}
    steps:
      - uses: actions/checkout@v7
      - run: ./deploy.sh "${{ inputs.environment }}"
# in an app repo:
#   jobs:
#     prod:
#       uses: my-org/platform-workflows/.github/workflows/deploy.yml@v1
#       with: {app: shop, environment: production}
```

**Predict first.** Fifty apps use this workflow at <code>@v1</code>. You fix a bug in it. How do the apps get the fix?

<details><summary>Check your prediction</summary>Move the <code>v1</code> tag to the fixed commit, and every app uses it on its next run. That is convenient, and also why changes to a shared workflow need review. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>on: workflow&#95;call</code> makes the file callable from other repositories.
2. <code>inputs</code> are typed and required, so a caller that forgets one fails at once.
3. The job uses the <code>environment</code> input, so approval rules still apply.
4. The caller needs only <code>uses:</code> and <code>with:</code>, a few lines instead of a full pipeline.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
runs-on: ubuntu-___
```
<details><summary>Check the blanks</summary><code>latest</code></details>

### RACI table for a change
Exactly one Accountable per activity.
```text
Activity               Dev   Reviewer  PO    Ops   Security
Write the change        A/R   I         I     I     I
Review code             C     A/R       I     I     C
Approve for prod        I     C         A/R   C     C
Deploy                  C     I         I     A/R   I
Post-deploy checks      R     I         I     A     I
```

**Predict first.** How many people should be Accountable (A) for one activity, and who is it for "Approve for prod"?

<details><summary>Check your prediction</summary>Exactly one. For production approval it is the product owner (PO). Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. R does the work, A answers for the result, C is asked first, and I is told afterwards.
2. The person who writes the change is only I for reviewing it, so nobody approves their own work.
3. In post-deploy checks the developer and Ops do the work, but Ops alone is accountable.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Activity               Dev   ___  PO    Ops   Security
```
<details><summary>Check the blanks</summary><code>Reviewer</code></details>

### A golden-path template and a conformance check
Scaffold a service from the template, then check it and a hand-made service against the same list. Save it as `golden_path.py`.
```python
"""A golden-path template makes the safe way the easy way; a check proves a service follows it."""
REQUIRED = ["owner", "health_endpoint", "ci_pipeline", "readme", "alerts"]


def scaffold(name, owner):
    return {"name": name, "owner": owner, "health_endpoint": "/healthz", "ci_pipeline": "build-test-scan-deploy",
            "readme": f"# {name}\nOwner: {owner}", "alerts": ["error_rate", "latency_p99"]}


def conformance(service):
    return [k for k in REQUIRED if not service.get(k)]


paved = scaffold("billing-api", "team-payments")
hand_made = {"name": "legacy-job", "owner": "", "ci_pipeline": "deploy-from-laptop"}
print("paved road missing:", conformance(paved))
print("hand-made missing:", conformance(hand_made))

assert conformance(paved) == []
assert conformance(hand_made) == ["owner", "health_endpoint", "readme", "alerts"]
```

**Predict first.** What does `conformance` report for the paved service and for the hand-made one? <details><summary>Check your prediction</summary>The paved service reports nothing missing. The hand-made one is missing `owner` (empty), `health_endpoint`, `readme` and `alerts`; its CI pipeline exists, so that is not listed. Run it to confirm.</details>

**Trace it.**
1. `scaffold` fills every required field with a default.
2. `conformance` lists each required key that is absent or empty.
3. The hand-made service has a pipeline but no health endpoint, README or alerts, and an empty owner.
4. Reports like this show drift without blocking the team.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
return [k for k in REQUIRED if not service.___(k)]
```
<details><summary>Check the blanks</summary><code>get</code></details>

### The smallest useful catalogue file
```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: falcon
  description: Takes card payments for the shop
  links:
    - url: https://wiki.example.com/runbooks/falcon
      title: Runbook
spec:
  type: service
  lifecycle: production
  owner: team-payments
  dependsOn:
    - resource:payments-db
```
Not run here: it needs a running Backstage. The file was checked as valid YAML.

**Predict first.** Which two lines help most at three in the morning? <details><summary>Check your prediction</summary>The owner and the runbook link. One tells you who to call, and the other what to try first.</details>

**Trace it.**
1. kind says what sort of thing this is.
2. metadata holds the name people will search for.
3. owner points at a team, because people change jobs.
4. dependsOn lets the portal draw what else may break.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
kind: ___
spec:
  type: service
  ___: team-payments
```
<details><summary>Check the blanks</summary><code>Component</code>, <code>owner</code></details>

## Try it
### Lab 1: Map a value stream and score maturity
Goal: find the biggest delay in how you deliver one change today.
1. Pick one recent change in a personal or team project (a feature or a fix).
2. List every step from request to live, with working time and the waiting time before the next step.
3. Put the numbers into `vsm.py` from the examples and run it.
4. Run `maturity.py` with honest scores for your project.
5. Write down the largest wait and the two weakest practices as your first two backlog items.

**Verify:** `python3 vsm.py` prints a lead time, an efficiency percentage and the step with the biggest wait; `python3 maturity.py` prints two "Improve next" lines.

### Lab 2: Compute your four metrics
Goal: get real numbers from a repo with at least a few releases.
1. Create a test repo with a `deploy.yml` workflow that echoes a message (a fake deploy) and run it a few times via push to main.
2. Tag releases with `git tag -a v0.1.0 -m "r1"` and push tags.
3. Run the deployment frequency command and `lead_time.sh`.
4. Create two issues labelled `change-failure` and `incident`, close the incident, and run the CFR and recovery commands.

**Verify:** `gh run list --workflow deploy.yml --status success --json databaseId --jq length` prints the number of runs you made; the weekly count output shows at least one line like `3 2026-W49`; the recovery command prints a number of hours for the closed incident.

### Lab 3: Build the audit trail pipeline
Goal: from one production release you can answer who asked, who changed, who reviewed, what tests ran and when it deployed.
1. In a new repo, add `CODEOWNERS`, the ticket-check workflow and the release workflow with a `production` environment (public repo or paid plan for required reviewers).
2. Turn on branch protection requiring a PR, one approval, code owner review and the `check` and `build-test` status checks.
3. Open a PR with a title lacking a ticket ID and confirm it is blocked, then fix the title.
4. Merge, approve the production job when it pauses, and let it finish.
5. Download the workflow logs and note the PR, approver and timestamps.

**Verify:** `gh pr view 1 --json title,reviews,mergedAt` shows a title with a ticket ID, an approval and a merge time; `gh run list --workflow release.yml --limit 1` shows `completed success`.

### Lab 4: Incident, hotfix and rollback drill
Goal: practise the incident path, including promotion of a previous release for rollback.
1. Run an app container behind Nginx with images tagged `release-1.0.0` and `release-1.1.0` (any small web app with a `/__version__` endpoint).
2. Deploy 1.1.0 with a deliberate bug, run `verify_version.sh` and a health check, and open an incident issue.
3. Roll back by redeploying `release-1.0.0`.
4. Create `hotfix/1.1.1` from the tag, fix, tag `v1.1.1`, merge back to develop.
5. Write a short blameless post-mortem (timeline, contributing factors, one action) in `docs/postmortem-1.md`.

**Verify:** `curl -s localhost/__version__ | jq -r .version` prints `1.0.0` after rollback and `1.1.1` after the hotfix; `git branch --contains v1.1.1` lists `develop`.

### Lab 5: One app through the whole pipeline (project connection)
Goal: take your running project idea (a small web app, for example the bakery storefront or an AXEL service) through branching, tests, scans, change types, approval, canary and metrics.
1. Use branches `main`, `develop`, short-lived `feature/*` and `hotfix/*`, with protection on `main`.
2. Pipeline on pull request: lint, unit tests, a dependency or secret scan (for example gitleaks), a ticket check.
3. On merge to `develop`: build the image as `snapshot-<sha>` and deploy to a staging Compose stack automatically.
4. On a release tag: promote the same image to `release-x.y.z` and deploy to production after environment approval, then run `verify_version.sh`.
5. Add two standard-change issue templates (cert renewal, dependency patch) and one RFC template; classify your next three changes as standard, normal or emergency.
6. Deploy a canary at weight 1 of 10, then complete the rollout.
7. Put your four metrics and maturity score in a `docs/metrics.md` and commit it monthly.

**Verify:** `gh run list --limit 5` shows the PR, staging and production runs succeeded; `curl -s localhost/__version__ | jq -r .commit` equals `git rev-parse --short HEAD` of the tag; `docs/metrics.md` contains four metric values and the two chosen improvements.

## Common mistakes
- **Tools bought before process** — teams install a platform with no agreed process → define the flow and standards first, then automate it; process drives tools.
- **A separate "DevOps team" of tool specialists** — it becomes a new silo → embed DevOps skills in each product team and make any central platform team build self-service.
- **Every change goes to the full CAB** — approvals queue for a week → classify changes, pre-approve standard changes (often most of the repetitive volume), and put risk-based review in the pipeline.
- **Unauthorized changes** — someone edits production by hand, so the CMDB or IaC no longer matches → run drift detection, require a ticket for any change and revert or codify manual edits.
- **Hotfix made on develop** — unreleased features ship with the fix → branch from the production tag and merge back to develop afterwards.
- **L2 support placed inside the product team** — developers drown in configuration tickets → keep L2 in shared teams and send only code defects to the product team.
- **Wrong incident category** — the ticket reaches the wrong resolver group and the outage lasts longer → fixed categories, trained loggers, and event tools that classify automatically.
- **Ignoring failed or flaky tests** — trunk stays red and people stop trusting it → stop the line, fix or revert within about ten minutes, quarantine flaky tests with an owner.
- **Monitoring added after go-live** — no baselines and no alerts for new features → put monitoring in the Definition of Done from the first sprint.
- **Alert fatigue** — unreviewed false alarms get ignored → record the outcome of every alert and tune thresholds as planned work. Note: an alert that fires with no problem is a false positive; a missed real problem is a false negative and needs a new rule.
- **Metrics used to judge people** — numbers get gamed (junk comments, tiny commits) → measure systems and teams, discuss trends, let the team set thresholds.
- **Dashboards before automation** — early dashboards stay empty or wrong → automate collection from the pipeline first so metrics are objective.
- **Pockets of success never spread** — one good team, no sharing → publish reusable templates, let teams contribute to each other's tooling, start a volunteer Center of Competency.
- **Over-engineered availability targets** — 99.9999 percent promised and unaffordable → set SLOs from business need, and give the toolchain and test environments targets too.
- **Feature flags never removed** — an old flag gets reused with new meaning (the Knight Capital failure) → delete flags after rollout and prefer runtime switches operators control.

## Security notes
- Enforce separation of duties in the pipeline: protected branches, mandatory review, CODEOWNERS for authentication, cryptography, network and workflow files, and an approval gate on the production environment. Administrators should not bypass the rules (`enforce_admins`).
- Give developers read-only, audited access to production (dashboards and logs, not shells). Fixes reach production only through the pipeline.
- Use least privilege everywhere: team roles by repository (write for developers, triage for reviewers, admin for a small group), a base permission of read, no shared accounts, one key per person.
- Keep secrets out of code and Compose files: use CI secrets or a vault, short-lived credentials (OIDC), and remember that CI platforms withhold secrets from pull requests that come from forks. Pass untrusted PR text through environment variables, not inline in scripts.
- Pin third-party actions to a full commit SHA for sensitive workflows and set `permissions:` explicitly to the minimum.
- Treat the pipeline as production: it holds deploy keys and decides what ships. Limit who can edit workflows (CODEOWNERS) and keep pipeline logs as audit records with a sensible retention period.
- Shift security left: secret scanning, dependency scanning (software composition analysis), static analysis on every pull request, and a dynamic scan against staging. SAST gives faster, clearer pass or fail than DAST in a pipeline.
- Encode hardening as tests: SSH root login off, patches within an agreed window, only expected ports open, TLS configuration checked, CIS benchmarks via configuration management or InSpec.
- Use compliance as code and keep evidence automatically (ticket links, approvals, test results, scan reports). Maintain a software bill of materials for releases where regulators or customers ask for it.
- Practise incident response: runbooks, an incident commander with authority, notification rules (regulators, customers, legal), and blameless reviews that include near misses. In finance, an outage is often handled like a data breach.
- Risk register: rank risks as threat times vulnerability times impact, record the owner's decision (accept in writing, mitigate or transfer), and review at least yearly. Use four levels, not three or five, so people cannot choose the middle.
- Do not rely on a WAF as the main control; fix the application. Do not run chaos experiments on regulated production without approval; use rehearsals outside business hours first.
- Be careful with the dated advice in older books: Netflix Security Monkey is archived (use AWS Config, Prowler or ScoutSuite), and Simian Army is retired.

## Interview questions
**Q:** What is DevOps in one sentence?
**A:** A culture and set of practices that automate and join the flow from code to production so teams deliver quickly, safely and with feedback. Tools support it but do not define it.

**Q:** What does CALMS stand for?
**A:** Culture, Automation, Lean, Measurement, Sharing. It is a way to check whether an organisation does DevOps beyond tool installation.

**Q:** Continuous delivery versus continuous deployment?
**A:** Delivery keeps every change releasable and leaves the production release to a person or business rule. Deployment releases automatically whenever the gates pass. Regulated systems often use delivery for core services and deployment for stateless ones.

**Q:** What are the DORA metrics?
**A:** Deployment frequency, change lead time, change failure rate and failed deployment recovery time (formerly MTTR); newer DORA work adds rework rate. They show speed and stability moving together.

**Q:** What is the difference between an incident, a problem and a service request?
**A:** An incident is an unplanned outage or degradation to restore quickly. A problem is the underlying cause that must be found and prevented. A service request is a standard ask such as access or equipment.

**Q:** What is a known error?
**A:** A problem whose root cause and workaround are known but whose permanent fix is not yet applied. It lives in the Known Error Database so support can apply the workaround fast.

**Q:** Name the three ITIL change types with examples.
**A:** Standard (pre-approved, such as certificate renewal), normal (assessed and approved, such as a database migration), emergency (urgent fix to a live outage, approved fast with paperwork afterward).

**Q:** How can continuous deployment coexist with a CAB?
**A:** The CAB reviews and approves the pipeline and its quality gates once and pre-authorises deployments for a period, instead of approving each deployment. It withdraws approval if the failure rate rises.

**Q:** Why do heavyweight approval boards often hurt?
**A:** Research (Accelerate and State of DevOps) found external approval gives no stability gain and slows delivery. Peer review plus automated checks and risk-based approval work better.

**Q:** How do you reconcile DevOps with separation of duties?
**A:** Make the pipeline the only path to production, require independent review, use CODEOWNERS for risky areas, keep approvals and logs as evidence, and give developers read-only audited production access.

**Q:** CMDB versus CMS versus source repository?
**A:** A CMDB holds configuration items and their relationships; the CMS is all CMDBs plus ITSM records; the source repository holds human-readable code and configuration. The two meanings of "configuration management" confuse people, so say which one you mean.

**Q:** What is the difference between an SLA, an OLA and an SLO?
**A:** An SLA is an agreement with a customer, an OLA is between internal teams and an underpinning contract is with a supplier. An SLO is an internal reliability target measured by SLIs.

**Q:** Where should a DevOps transformation start?
**A:** Where the pain is highest, usually application deployment between Dev and Ops, then move earlier into testing and security. Start with one team, show results, and let it spread.

**Q:** Scenario: a hotfix is needed for production while develop holds unreleased features. What do you do?
**A:** Branch from the production tag, fix, run the pipeline, deploy, tag, then merge back into develop. Branching from develop would ship unfinished features with the fix.

**Q:** Scenario: your pipeline passes but one of ten servers runs the old version. How do you prevent it?
**A:** Automate the deploy and add a post-deploy version check across all instances that fails the pipeline on mismatch. Add a kill switch and a rollback path. This is the Knight Capital lesson.

**Q:** Scenario: a manager wants to rank developers by commits. What do you say?
**A:** Commit counts are easy to game and measure activity, not value. Use team-level outcome metrics such as lead time and failure rate, and discuss trends with the team.

**Q:** Why is a standalone "DevOps team" an anti-pattern?
**A:** It recreates a silo between development and operations. DevOps skills and ownership belong inside each product team, with any central team providing self-service tooling.

**Q:** What is a value stream map and why use it?
**A:** A diagram of every step from idea to customer with working time and waiting time. It shows that most lead time is queues, so you improve the biggest wait.

## Quiz
### Which statement best describes continuous delivery?
- [ ] Every commit is deployed to production with no gates.
- [x] Every change is built, tested and ready, and the production release is a deliberate decision.
- [ ] Releases happen only at the end of a project.
- [ ] Operations deploys manually after developers email a zip file.
> Delivery means you can release at any time; deployment means you will release automatically.

### Which are two throughput metrics in DORA?
- [ ] Change failure rate and rework rate
- [x] Deployment frequency and change lead time
- [ ] CPU utilisation and memory use
- [ ] Number of commits and lines of code
> Throughput is how often and how fast changes reach production; the others measure stability or are not DORA metrics.

### An engineer renews a TLS certificate using a documented, pre-approved procedure. Which ITIL change type is this?
- [ ] Emergency change
- [ ] Normal change
- [x] Standard change
- [ ] Unauthorized change
> Standard changes are low-risk, repeatable and pre-approved, so no per-change approval meeting is needed.

### What is a known error?
- [ ] An incident that has just been logged
- [ ] A bug fixed in the next sprint
- [x] A problem with a known root cause and workaround but no permanent fix yet
- [ ] A false positive alert
> Known errors are recorded in the KEDB so the workaround can be applied quickly.

### Where should a production hotfix branch start?
- [ ] From develop
- [ ] From the oldest feature branch
- [x] From the production release tag
- [ ] From a new empty repository
> Branching from production avoids shipping unreleased features, then the fix is merged back to develop.

### What is the best use of a CODEOWNERS file in this context?
- [ ] To list the people who wrote the original code
- [x] To require named reviewers for sensitive paths such as authentication or workflows
- [ ] To speed up the build
- [ ] To store secrets
> It enforces independent review on risky files, supporting separation of duties.

### Which is the most reliable first target in an adoption path?
- [ ] Automating all infrastructure before standardising anything
- [ ] A company-wide mandate with no pilot team
- [x] Application deployment, where Dev and Ops collide, in one team that then shares its patterns
- [ ] Buying a platform
> Starting at deployment shows value and the success spreads; automating chaos before standardising does not.

### A value stream shows 5 days of work and 45 days of total lead time. What is the efficiency?
- [ ] 5 percent
- [x] About 11 percent
- [ ] 50 percent
- [ ] 90 percent
> Efficiency is working time divided by total lead time: 5 divided by 45 is about 0.11.

### What does an alert that fires when nothing is wrong represent?
- [ ] A false negative
- [x] A false positive
- [ ] A true positive
- [ ] A known error
> A false positive is a spurious alert; a false negative is a real problem that did not alert.

### Why is a 99.99 percent availability target costlier than 99.9 percent?
- [ ] It is not, the cost is the same
- [ ] Because monitoring is more expensive only at 99.99
- [x] Each extra nine multiplies the engineering and infrastructure effort while allowing far less downtime
- [ ] Because ITIL forbids lower targets
> 99.9 percent allows about 43 minutes of downtime a month, 99.99 percent only about 4 minutes.

### Which control best gives auditors evidence of who approved a production release?
- [ ] A screenshot sent by email
- [x] An environment protection rule with required reviewers and retained pipeline logs
- [ ] A shared admin account
- [ ] Asking developers to remember
> The pipeline records the approver and timestamp automatically, producing reliable evidence.

### Recall (CI/CD): what does a pipeline gate do?
- [ ] Speeds up builds
- [x] Stops a change until a check passes
- [ ] Deletes old runs
- [ ] Hides logs
> A gate blocks progress until its condition is met.

### Recall (Releases and GitOps): what is a rollback?
- [ ] Writing new features
- [ ] Renaming a branch
- [x] Returning to a previous known-good version
- [ ] Deleting the repo
> Rollback restores a good version.

### Recall (SRE): what is an error budget?
- [x] 100 percent minus the SLO
- [ ] The number of servers
- [ ] The cost of a pager
- [ ] A log limit
> It limits how much unreliability you may spend.

### What is a golden path?
- [ ] A paid support plan
- [x] A template that creates a service with safe defaults already in place
- [ ] A faster network route
- [ ] A release calendar
> The easy route is the safe route.

### How should an internal platform be judged?
- [ ] By the number of tools installed
- [x] By adoption and time to first deploy
- [ ] By lines of code
- [ ] By server count
> It is a product with customers.

### Where does Backstage normally get the owner of a service from?
- [x] A small file in the service's own repository
- [ ] A phone call
- [ ] The cloud bill
- [ ] The container image size
> Each repository carries catalog-info.yaml, so the team that owns the code keeps it true.

## Cheat sheet
| Command / term | What it does |
|---|---|
| CALMS | Culture, Automation, Lean, Measurement, Sharing checklist |
| Three ways | Flow, feedback, continual learning |
| Deployment frequency | How often you release to production |
| Change lead time | Time from commit to production |
| Change failure rate | Share of deployments that cause failure or need a fix |
| Failed deployment recovery time | Time to restore after a bad deployment (formerly MTTR) |
| Rework rate | DORA 2024 measure of unplanned fix work |
| Value stream map | Steps with working and waiting time; efficiency equals work over total |
| Incident | Unplanned interruption; restore service fast |
| Problem | Underlying cause of incidents; prevent recurrence |
| Known error / KEDB | Known cause plus workaround recorded for support |
| Service request | Standard ask such as access |
| Standard change | Pre-approved, low-risk, repeatable change |
| Normal change | Assessed and approved before implementation |
| Emergency change | Fast approval to fix a live crisis, paperwork after |
| RFC | Request for change record with plan, risk and back-out |
| CAB / change authority | Body that approves changes, ideally risk-based |
| CMDB | Configuration items and their relationships |
| SLA / OLA / UC | Customer, internal and supplier agreements |
| SLI / SLO / error budget | Measured indicator, target and allowed failure |
| RACI | Responsible, Accountable, Consulted, Informed; one A per activity |
| `gh run list --workflow deploy.yml` | List deployment runs for metrics |
| `environment: production` | GitHub gate with required reviewers |
| CODEOWNERS | Required reviewers by path |
| `git switch -c hotfix/x tag` | Start hotfix from production tag |
| `ansible-playbook --check --diff` | Report drift without changing hosts |
| Snapshot / release repo | Every build versus promoted builds only |
| Canary / blue-green | Small traffic slice first / two full stacks and a switch |
| Compliance as code | Controls and evidence produced by the pipeline |

## Go deeper
- Enterprise DevOps Playbook (Booz Allen Hamilton, O'Reilly 2016) — seven practices, per-environment test matrix, maturity questionnaire and metrics.
- Reinventing ITIL in the Age of DevOps (Abhinav Krishna Kaiser, Apress 2018) — incident, problem, change and release workflows, standard-change programme, CMDB with source and artifact repos.
- DevOps for Finance (Jim Bird, O'Reilly 2015) — continuous delivery as an audit and control framework, Knight Capital, separation of duties.
- Securing DevOps (Julien Vehent) — test-driven security, least privilege, logging pipeline and risk assessment.
- The DevOps Adoption Playbook (Sanjeev Sharma, Wiley/IBM Press 2017) — value stream mapping, multi-speed IT, centers of competency.
- Puppet State of DevOps Report 2018 — the staged evolution model and how to sequence adoption.
- The Phoenix Project (Gene Kim, Kevin Behr, George Spafford) — four types of work, constraints and the three ways as a story.
- CD and DevOps Quickstart Guide — running an adoption with pilots, metrics and change tactics.
- DevSecOps mega project video series (environments and branching) — five environments, release candidates, GitHub teams and branch rules.
- Jira workflow and Agile Scrum interview video — backlog, sprints, velocity and ceremonies for a DevOps request team.
- DORA research: https://dora.dev/
- GitHub Actions environments: https://docs.github.com/en/actions/deployment/targeting-different-environments
- GitHub CODEOWNERS: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners
- Google SRE books: https://sre.google/books/
- AXELOS ITIL 4 (PeopleCert): https://www.axelos.com/certifications/itil-service-management
