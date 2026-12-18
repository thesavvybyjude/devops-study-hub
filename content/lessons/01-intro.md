---
id: intro
title: DevOps Introduction & Culture
group: Start here
order: 01
level: beginner
time: 6h
summary: DevOps is a way for developers and operations people to share ownership and automate the road from code to production so software ships faster and breaks less.
clear: true
---
## Overview
DevOps is the combination of culture, habits and automation that joins the people who write software (Dev) with the people who run it (Ops). Instead of developers throwing finished code over a wall and operators struggling to run it, one team shares the goal: small, safe changes reaching real users quickly, with fast feedback when something goes wrong. Tools matter, but they come second. A team with the best pipeline and no trust still ships slowly.

DevOps sits across the whole software lifecycle, drawn as an infinite loop: plan, code, build, test, release, deploy, operate, monitor, and back to plan. The left half (plan to build and test) is where Continuous Integration lives. The right half (release to monitor) is where Continuous Delivery, infrastructure automation and observability live. Security is woven through every step, which is the idea behind DevSecOps. Every later lesson on this site (Linux, Git, Docker, CI/CD, Kubernetes, Terraform, monitoring, security) zooms in on one part of this loop.

The word also names a job. A DevOps engineer usually does not write the product features. They build and maintain the pipeline and the infrastructure that let developers ship reliably, and they respond when production misbehaves. The honest title is often "the person who removes the manual steps".

After this lesson you will be able to explain DevOps to a non-technical person, name the stages of the lifecycle and what runs in each, describe the key culture ideas (shared ownership, blameless reviews, small batches, flow, feedback), read the four delivery metrics, tell Continuous Integration, Continuous Delivery and Continuous Deployment apart, and build a tiny app with tests, a container and an automated pipeline on your Ubuntu machine using free tools.

**You will be able to:**
- Explain the wall of confusion and how DevOps culture, practice and automation address it.
- Walk the lifecycle loop from plan to monitor and say where CI, IaC and shift-left security fit.
- Run the commit loop, a feature branch and a first CI workflow, and keep secrets out of Git.
- Name the four DORA metrics and measure two of them from Git data.

**Before you start:** Nothing. You only need a computer you can type commands on. This is the first module of the hub.

## Why it matters
**Before DevOps:** a developer commits code to a central repo. Weeks later a sysadmin builds a server by hand, a release engineer copies files onto it, a tester finds that it only worked on the developer's laptop, and operations is blamed when production breaks at night. Each handoff adds waiting time, each team is judged on a different goal (developers on new features, operations on uptime), and releases grow big and rare because every release hurts. Big releases are riskier, so people add more approvals, which makes releases rarer still.

**After DevOps:** the same change is committed, built, tested and deployed by an automated pipeline in minutes. Developers see test failures within minutes of pushing. Environments are created from code, so "works on my machine" stops being an excuse. Releases are small and frequent, so each one is easy to understand, easy to roll back and low in drama. Operations and security knowledge is built into the pipeline instead of arriving as a late-stage veto.

**Real-world example:** at the Velocity conference in 2009, two engineers from Flickr gave the talk "10+ Deploys Per Day: Dev and Ops Cooperation at Flickr". Flickr's developers and operators shared tools, trusted each other and used feature flags and automation to ship many times a day, which was shocking at the time. The Belgian consultant Patrick Debois, who was frustrated by the same divide, organised the first DevOpsDays in Ghent that year. A lesson from that story: the number "10 deploys a day" was only the headline. Copying a metric without the trust and automation behind it misses the point.

## Diagram
```mermaid
flowchart LR
    P[Plan] --> C[Code]
    C --> B[Build]
    B --> T[Test]
    T --> R[Release]
    R --> D[Deploy]
    D --> O[Operate]
    O --> M[Monitor]
    M -->|feedback| P
    G[Git repo] -.-> B
    B -.-> A[Artifact]
    A -.-> D
    S[Security checks] -.-> T
```

## Core concepts
### The wall of confusion
Dev is rewarded for change (new features). Ops is rewarded for stability (no outages). Since every change risks stability, the two sides naturally fight. The gap between them is called the wall of confusion. Typical symptoms: "it works on my laptop", missing config files, firewall ports nobody mentioned, tickets that sit for days. DevOps removes the wall by giving both sides one shared goal and shared tools. Analogy: two drivers in a convoy who agree up front on the destination, the speed and what to do if they get separated.

<!-- simple: Developers are paid to change things and operators are paid to keep things steady. Every change risks a breakage, so the two sides pull in opposite directions, with a wall between them. Code is thrown over the wall and problems are thrown back. DevOps is the plan to take the wall down. -->
<!-- deep: The wall is a mismatch of incentives (change versus stability) plus a mismatch of environments and information. Symptoms include 'works on my laptop', late-night deployments, and blame after outages. Because the cause is structural, fixing it needs shared ownership, shared tooling and fast feedback, not only a new tool. -->

### What DevOps is, and is not
DevOps is a culture plus a set of practices plus automation. It is not a single tool, not a job title you can hire to "do DevOps for us", and not the same as having a Jenkins server. A separate "DevOps team" that sits between Dev and Ops is a common anti-pattern because it just adds a third silo. A healthier setup puts the skills inside each product team, with platform engineers building shared tooling those teams can self-serve. Another myth: DevOps means developers get root on production. It means shared responsibility with guardrails, not no rules.

<!-- simple: DevOps is a way of working, not a person or a product. You cannot buy it. Think of it as a team habit: build it, run it and fix it together, with machines doing the boring repeatable parts. -->
<!-- deep: DevOps combines culture (shared responsibility), practices (small changes, reviews, frequent releases, monitoring) and automation (pipelines, infrastructure as code). Having Jenkins is not DevOps, and a separate team standing between Dev and Ops usually recreates the wall. Roles such as platform engineer exist to build paved roads for others, not to own everyone's deployments. -->

### The lifecycle loop
The seven or eight stages: Plan (requirements, backlog), Code (write, review, commit to Git), Build (compile or package into an artifact, usually in CI), Test (unit, integration, security, performance), Release (a versioned artifact approved for use), Deploy (put it on an environment), Operate (run it, scale it, patch it), Monitor (metrics, logs, alerts, user feedback that feed the next Plan). It is a loop, not a line: what you learn in production changes what you plan next. Example: an alert about slow checkouts becomes a ticket in the next sprint.

<!-- simple: The lifecycle is a loop, like a wheel that keeps turning: plan the work, write it, build it, test it, release it, deploy it, run it and watch it. What you learn from watching feeds the next plan. The goal is a wheel that turns quickly and safely. -->
<!-- deep: Each stage produces something the next consumes: a backlog item, a commit, an artifact, test results, a versioned release, a running deployment, and metrics and logs. Automation links the stages so that the loop time shrinks. Monitoring is part of the loop, not the end of it, because production data decides what to plan next. -->

### SDLC, Agile and where DevOps fits
The Software Development Life Cycle (SDLC) is the set of phases every team goes through: requirements, design, build, test, deploy, maintain. Waterfall runs the phases once in order, which made sense when shipping meant pressing CDs. Agile runs them in short cycles (Scrum sprints of two to four weeks, or Kanban flow). Agile speeds up development but often stops at "done in dev". If a test server still takes three weeks to get, your two-week sprint is really a five-week sprint. This is called water-Scrum-fall. DevOps extends agile all the way to production and operation.

Knowing the cast helps you understand where your tasks come from. A business analyst gathers customer needs. A product manager decides priority and timeline. A product owner turns that into epics and stories with acceptance criteria. An architect designs the system (high-level design for scale and availability, low-level design for modules). Developers code, QA tests, a DBA runs databases, and the DevOps engineer provides pipelines and infrastructure. After go-live, a Site Reliability Engineer (SRE) owns reliability: dashboards, alerts and error budgets. A DevOps engineer rarely meets the customer, so requirements reach you as tickets, often "we need a cluster" or "we need a pipeline for this service". Part of the craft is spotting gaps in the delivery path and removing them.

<!-- simple: Waterfall is cooking a banquet in one go and tasting only at the end. Agile is cooking and tasting in small batches so you can adjust. DevOps extends the tasting to the part after cooking: getting the food to the table and keeping it warm. -->
<!-- deep: The SDLC phases are the same under any method. Waterfall runs them once in order, which delays feedback. Agile runs them in short iterations. DevOps adds release and operations to the iteration so that software that is finished is also live and observed. They complement each other and are not alternatives. -->

### Environments and promotion
Code moves through environments of increasing safety: dev (can be unstable, fake data), test or QA (automated and manual testing), staging or pre-prod (a production-like rehearsal, with security equal to production), and prod (real users). Some companies add a DR (disaster recovery) environment. Five clusters are expensive, so many teams run two: a lower cluster for everything non-production and a prod cluster. A rule of thumb: build the artifact once and promote the same artifact through every environment, changing only configuration. That way what you tested is what you ship. Secrets and settings live outside the code (environment variables, a secret store).

<!-- simple: Environments are rooms of rising seriousness. Dev is a messy workshop. Test is a lab. Staging is a full dress rehearsal. Prod is the live show. The same program is promoted from room to room and is never rebuilt on the way. -->
<!-- deep: Promotion means the same artifact moves forward with only configuration changing, so what you tested is what you ship. Staging should mirror production in shape and security, while using safe data. Differences between environments are a common source of bugs, so keep them small and written down. -->

### Continuous Integration
CI means developers merge small changes into the shared mainline many times a day, and every merge automatically triggers a build and a self-testing suite. Goals: find integration problems while they are small, and always have a working version. Martin Fowler's practices include a single source repository, an automated and fast build, a self-testing build, daily commits to mainline, and keeping the build visible to everyone. When the build breaks, fixing it is the team's top priority, ideally within ten minutes. A CI run with no tests only proves the code compiles. Example: a developer opens a pull request, CI runs lint and unit tests, and the result appears on the pull request page before any human reviews it.

Continuous Delivery means every change that passes the pipeline is proven deployable at any time, and a human decides when to press the button. Continuous Deployment goes one step further: every passing change goes to production automatically. Cheat phrase: delivery means you can deploy, deployment means you will deploy. Delivery is the minimum; deployment is optional. Regulated organisations (banks, trading systems) often stay on delivery because of segregation of duties, audit trails and stateful sessions. Stateless web apps are good candidates for full continuous deployment. Safe automation needs fast rollback, small batches, feature flags and canary releases.

<!-- simple: Continuous integration is everyone adding their pages to the same book several times a day and having a robot check that the book still reads well each time. Small additions are easy to fix. A giant merge after weeks is a nightmare. -->
<!-- deep: CI merges small changes to the mainline frequently and runs an automated build and tests on each merge. The suite must be fast and trustworthy, and a broken mainline is fixed first. The benefit is early detection: integration problems found within minutes cost far less than ones found at release time. -->

### Infrastructure as Code and configuration management
Treating servers like pets that you hand-configure creates snowflakes that nobody can recreate. Infrastructure as Code (IaC) describes servers, networks and clusters in text files kept in Git, reviewed like application code, and applied by a tool (Terraform, Ansible, CloudFormation). Config management keeps the state of existing machines consistent. Immutable infrastructure goes further: instead of patching a server in place, you build a new image or container, replace the old one, and throw it away. Benefits: repeatability, easy rollback, and a built-in audit trail. Later lessons cover Terraform and Ansible in depth.

<!-- simple: Instead of clicking through settings on a server and hoping to remember, you write the setup as a recipe in a file. Anyone can cook the same dish again from the recipe. Servers become something you can throw away and rebuild, not pets you nurse. -->
<!-- deep: Infrastructure as code describes infrastructure in text kept in Git and applied by a tool. Declarative tools (Terraform) state the desired result and compute the difference. Configuration management (Ansible) sets software and files on machines. Benefits: review, repeatability, drift detection and fast recovery. Secrets must stay out of the files. -->

### Shift left and DevSecOps
Shifting left means moving quality and security tasks earlier in the lifecycle, where problems are cheaper to fix. Bug fixes cost far more in production than in requirements, although the famous "1x, 10x, 100x" numbers are illustrations, not measurements. DevSecOps is DevOps with security as a shared responsibility rather than a final gate. In practice: pre-commit hooks that block committed secrets, static analysis (SAST) on code, dependency and container scans after the build, dynamic testing (DAST) against a running test copy, and threat modelling at design time. A common misconception: DevSecOps is just adding two or three scanner stages. The real work is culture, early design decisions and fast, clear feedback to developers.

<!-- simple: Shifting left means checking for problems at the start of the road instead of at the end. A typo caught while writing costs seconds; the same typo found by customers costs a lot more. Security works the same way: look early and keep looking. -->
<!-- deep: Moving checks (tests, scanning, threat modelling, review) earlier cuts the cost of fixing. DevSecOps puts security into the pipeline: secret scanning, dependency scanning, static analysis, image scanning and policy checks, with fast feedback to developers. The '1x, 10x, 100x' figures are an illustration, not a measurement. -->

### The Three Ways, flow and feedback
From the novel The Phoenix Project and the book that followed it. First Way: fast flow of work from Dev to Ops to the customer (make work visible, limit work in progress, find the bottleneck). Second Way: short, amplified feedback loops, fixing quality at the source. Third Way: a culture of experimentation and learning from failure. The novel's lessons are practical. Work is invisible until you put it on a board. Too much work in progress slows everything. Improving anywhere except the bottleneck is an illusion. One hero engineer who is in every task (the novel's "Brent") is a single point of failure, so spread the knowledge. Unplanned work (firefighting) is the most destructive kind because it displaces planned work.

<!-- simple: The Three Ways are three habits. First, make work flow smoothly from idea to customer. Second, make feedback fast so mistakes show up quickly. Third, keep learning and practising so the team improves. Think of a good kitchen: orders move, problems are called out at once, and the team reviews every night. -->
<!-- deep: First Way: flow (visualise work, limit work in progress, find the bottleneck). Second Way: amplify feedback (fast tests, monitoring, alerts that reach the right people). Third Way: continual learning and experimentation (blameless reviews, practice, safe failure). They come from the Phoenix Project and the DevOps Handbook. -->

### Blameless culture and post-incident reviews
Complex systems fail through chains of small events, not through one person's mistake. A blameless review asks "how did our system let this happen?" instead of "who did it?". Write down the timeline, the contributing factors, what worked and the follow-up actions with owners. Include near-misses. Avoid two traps: stopping at "we rebooted and it went away" and blame-driven reviews where people hide facts. Wait until the crisis is over before holding the review. Blameless does not mean consequence-free for repeat carelessness; it means the first question is about the system. Developers sharing the on-call roster ("you build it, you run it") makes the learning loop real.

<!-- simple: When something breaks, a good team asks 'how did our system let this happen?' rather than 'who did this?'. People then tell the truth quickly, and the real causes get fixed. It is the difference between a fire investigation and a witch hunt. -->
<!-- deep: A blameless review records the timeline, contributing factors, what helped, and follow-up actions with owners. Complex failures come from chains of small events, so a single named person is rarely the root cause. Blameless does not mean accountability-free: actions are tracked and checked. -->

### Measuring DevOps: the four key metrics
The DORA research program popularised four delivery metrics: deployment frequency (how often you ship), lead time for changes (commit to running in production), change failure rate (share of deployments that cause a problem), and time to restore service (how fast you recover; newer DORA reports call this failed deployment recovery time). The first two measure speed, the last two measure stability. The research finding that matters: elite teams are both faster and more stable, so speed and safety are not a trade-off. Also track MTTD (mean time to detect). Beware of turning metrics into targets: when a metric becomes a goal, people game it.

Before automating, find where the waste is. A value stream map lists each step of your delivery process, the working time inside it and the waiting time between steps. Efficiency equals value-adding time divided by total lead time, and in many organisations it is shockingly low (a few percent), because most of the time is waiting for approvals, environments and handoffs. Run the mapping workshop without blame: no naming and shaming, facts over opinions. Then fix the biggest wait first. This stops you from automating a step that was never the bottleneck.

<!-- simple: Four numbers tell you how a team delivers. How often do you ship? How long from finished code to live? How often does a release break something? How fast do you recover? Fast and stable go together in the best teams. -->
<!-- deep: The DORA metrics are deployment frequency, lead time for changes, change failure rate and time to restore service. Speed and stability are not a trade-off for high performers: the same practices improve both. Use the numbers to find constraints, not to rank people, because a measure used as a target gets gamed. -->

### Adopting DevOps in an organisation
Successful DevOps usually grows like a ripple: one team gets real wins, others copy it. Top-down "DevOps initiatives" without team-level success usually fail. Start where Dev and Ops collide most, which is application deployment, then move earlier (testing, security). Simplify and standardise before you automate: one standard OS, one deployment entry point, one reusable pipeline parameterised by app name. Automation tends to create capacity rather than remove jobs: admins who provisioned servers by hand moved on to cloud and security work. Find the enthusiast in each team and give them credit. Keep the paperwork that matters (ITIL change records, audit trails) but automate it; ITIL and DevOps can coexist when change approval for low-risk changes is automated.

SRE applies software engineering to operations, with service level objectives (SLOs) and error budgets. Platform engineering builds an internal developer platform, self-service paths ("golden paths") that make the right way the easy way. DevSecOps adds security. MLOps adds data versioning, experiment tracking and drift detection for machine learning models. LLMOps adds token cost control, prompt versioning, guardrails and retrieval for language models. AIOps uses AI over logs and alerts to summarise, correlate and suggest root causes, with a human verifying before any action. They all rest on the same DevOps foundation: version control, CI/CD, IaC and monitoring.

<!-- simple: Start with a small win where the pain is highest, then let others copy it. A top-down order to 'do DevOps' fails because nobody has seen it work. A single team that ships calmly becomes the example. -->
<!-- deep: Pick a pain point (often deployments), automate it with one team, publish the result and share the tooling and lessons. Then expand earlier into testing and security. Measure before and after, and treat culture change as the hard part: leaders must reward collaboration and learning rather than heroics. -->

## Commands and examples
### Check your Ubuntu toolbox
Run these first to see what is already installed. Each prints a version or an error.
```bash
git --version                 # Git for version control
docker --version              # Docker engine and CLI
docker compose version        # Compose v2 is a plugin: "docker compose", not "docker-compose"
python3 --version             # used for the lab app
lsb_release -ds               # your Ubuntu release
free -h                       # RAM (16 GB is plenty for this site)
```

**Predict first.** You run <code>free -h</code>. Does it change anything on the machine? <details><summary>Check your prediction</summary>No. All six commands only read and print: versions, the Ubuntu release and memory. Missing tools print an error but nothing is installed or changed.</details>

**Trace it.**
1. Each command prints a version or a status.
2. A missing tool gives 'command not found'.
3. Nothing is modified.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git ___                # prints the Git version
docker compose ___     # prints the Compose plugin version
free ___               # human-readable memory
```
<details><summary>Check the blanks</summary><code>--version</code>, <code>version</code>, <code>-h</code></details>

### Install the basics on Ubuntu
Use when setting up a fresh machine. Docker's own repository is preferred for current versions, see https://docs.docker.com/engine/install/ubuntu/.
```bash
sudo apt update                                  # refresh package lists
sudo apt install -y git curl make python3 python3-venv   # core tools
# Docker from Ubuntu's repo is fine for learning (docker.io package)
sudo apt install -y docker.io docker-compose-v2  # engine + compose v2 plugin
sudo usermod -aG docker "$USER"                  # run docker without sudo (log out and in after)
```

**Predict first.** What does <code>usermod -aG docker "$USER"</code> do, and does it take effect in the shell you are using? <details><summary>Check your prediction</summary>It adds your user to the docker group so you can run Docker without sudo. It does not apply to the current shell: you must log out and back in (or start a new login session).</details>

**Trace it.**
1. <code>apt update</code> refreshes the package lists.
2. <code>apt install</code> installs the tools and the Docker packages.
3. <code>usermod -aG</code> appends your user to a group.
4. A new login makes the group membership active.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt ___
sudo apt install -y git curl
sudo usermod -___ docker "$USER"
```
<details><summary>Check the blanks</summary><code>update</code>, <code>aG</code></details>

### Configure Git identity
Do this once, because every commit records who made it.
```bash
git config --global user.name "Your Name"           # shown on commits
git config --global user.email "you@example.com"    # use your GitHub noreply address to stay private
git config --global init.defaultBranch main         # new repos start on main
git config --global --list                          # confirm
```

**Predict first.** You run the four config commands in a fresh account. Which command shows you what was saved? <details><summary>Check your prediction</summary><code>git config --global --list</code> prints the saved name, email and default branch. The other three write values to <code>~/.gitconfig</code>.</details>

**Trace it.**
1. <code>user.name</code> and <code>user.email</code> are written to the global config.
2. <code>init.defaultBranch</code> sets the name of the first branch.
3. <code>--list</code> prints everything in that file.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git config --global user.___ "Your Name"
git config --global init.defaultBranch ___
git config --global --___
```
<details><summary>Check the blanks</summary><code>name</code>, <code>main</code>, <code>list</code></details>

### The commit loop
The daily rhythm of version control: change, stage, commit, push.
```bash
git init demo && cd demo               # new repository
echo "# demo" > README.md
git status                             # shows untracked README.md
git add README.md                      # stage: snapshot ready
git commit -m "docs: add README"       # store the snapshot with a message saying what changed
git log --oneline                      # history, one line per commit
```

**Predict first.** After <code>echo "# demo" &gt; README.md</code> and <code>git status</code>, is README.md tracked yet? <details><summary>Check your prediction</summary>No. It is listed as untracked. <code>git add</code> stages it, and <code>git commit</code> stores the snapshot. Only then does <code>git log --oneline</code> show a commit.</details>

**Trace it.**
1. <code>git init</code> creates the repository.
2. A new file is untracked until you add it.
3. <code>git add</code> puts it in the staging area.
4. <code>git commit -m</code> records the snapshot with a message.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git ___ demo
git add README.md
git ___ -m "docs: add README"
git log --___
```
<details><summary>Check the blanks</summary><code>init</code>, <code>commit</code>, <code>oneline</code></details>

### Work on a feature branch
Never push features straight to main. Branch, commit, then merge through a pull request.
```bash
git switch -c feature/greeting         # create and move to a new branch
echo "hello" > greeting.txt
git add greeting.txt && git commit -m "feat: add greeting"
git switch main
git merge --no-ff feature/greeting     # local merge; on GitHub a PR is the better practice
git branch -d feature/greeting         # delete the merged branch
```

**Predict first.** Which flag on <code>git merge</code> keeps a merge commit even when a fast-forward is possible, and why does the branch delete use <code>-d</code>? <details><summary>Check your prediction</summary><code>--no-ff</code> forces a merge commit so the branch history is visible. <code>-d</code> deletes a branch only if it has been merged, so unmerged work is protected.</details>

**Trace it.**
1. <code>switch -c</code> creates and enters the branch.
2. The commit lands only on the feature branch.
3. <code>switch main</code> returns to main.
4. The merge brings the commit in; the branch can then be deleted.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git switch -c ___
git switch main
git merge --___ feature/greeting
git branch -d feature/greeting
```
<details><summary>Check the blanks</summary><code>feature/greeting</code>, <code>no-ff</code></details>

### Keep secrets out of Git
Use `.env` for local secrets, commit only a template, and ignore the real file.
```bash
printf 'PORT=8080\nDB_PASSWORD=change-me\n' > .env      # local only
printf 'PORT=8080\nDB_PASSWORD=\n' > .env.example      # keys only, safe to commit
echo ".env" >> .gitignore                              # never track the real one
git add .gitignore .env.example && git commit -m "chore: env template"
git check-ignore -v .env                               # proves .env is ignored
```

**Predict first.** After these commands, which file is committed: <code>.env</code> or <code>.env.example</code>? <details><summary>Check your prediction</summary><code>.env.example</code>, which has keys but no secret values. <code>.env</code> is listed in <code>.gitignore</code>, and <code>git check-ignore -v .env</code> shows the rule that ignores it.</details>

**Trace it.**
1. <code>.env</code> holds the real values and stays local.
2. <code>.env.example</code> holds only the keys.
3. <code>.gitignore</code> tells Git to skip <code>.env</code>.
4. <code>check-ignore -v</code> proves the rule works.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
echo ".___" >> .gitignore
git add .gitignore .env.___
git check-___ -v .env
```
<details><summary>Check the blanks</summary><code>env</code>, <code>example</code>, <code>ignore</code></details>

### A tiny shell script that automates a chore
Scripts are the first step from manual work to automation. This one checks that tools exist.
```bash
#!/usr/bin/env bash
# save as check-tools.sh, then: chmod +x check-tools.sh && ./check-tools.sh
set -euo pipefail                      # stop on errors, unset variables and failed pipes
for tool in git docker python3; do
  if command -v "$tool" >/dev/null 2>&1; then   # is the command on PATH?
    echo "OK   $tool"
  else
    echo "MISSING $tool" >&2           # errors go to stderr
    exit 1
  fi
done
```

**Predict first.** If <code>docker</code> is not installed, what does the script print and what exit code does it return? <details><summary>Check your prediction</summary>It prints <code>MISSING docker</code> to stderr and exits with code 1, which stops the loop. Tools before it print OK.</details>

**Trace it.**
1. <code>set -euo pipefail</code> makes errors stop the script.
2. The loop tests each tool with <code>command -v</code>.
3. A found tool prints OK.
4. A missing tool prints to stderr and exits 1.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
set -___ pipefail
for tool in git docker python3; do
  if command -v "$tool" >/dev/null 2>&1; then echo "OK $tool"
  else echo "MISSING $tool" >&___; exit 1; fi
done
```
<details><summary>Check the blanks</summary><code>euo</code>, <code>2</code></details>

### Everyday Linux navigation for DevOps
Cloud servers and CI runners are almost always Linux, so these are daily tools.
```bash
pwd                                    # where am I
ls -la                                 # list with hidden files and permissions
find ~ -name "*.yml" -maxdepth 3       # find files by name
grep -rn "TODO" .                      # search inside files, with line numbers
tail -f /var/log/syslog                # follow a log file live (Ctrl+C to stop)
df -h                                  # disk usage
ps aux | head                          # running processes
```

**Predict first.** What does <code>grep -rn "TODO" .</code> print for each match? <details><summary>Check your prediction</summary>The file name, the line number and the matching line, searching recursively under the current folder. The <code>-r</code> flag recurses and <code>-n</code> adds line numbers.</details>

**Trace it.**
1. <code>pwd</code> prints where you are.
2. <code>ls -la</code> lists everything with details.
3. <code>find</code> searches by name; <code>grep</code> searches inside files.
4. <code>tail -f</code> follows a growing log until you press Ctrl+C.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
pwd
ls -___
grep -___ "TODO" .
tail -___ /var/log/syslog
```
<details><summary>Check the blanks</summary><code>la</code>, <code>rn</code>, <code>f</code></details>

### A first CI workflow with GitHub Actions
Put this at `.github/workflows/ci.yml`. It runs the tests on every push and pull request. GitHub Actions is free for public repositories and has a monthly free allowance for private ones.
```yaml
name: ci
on:
  push:
    branches: [main]
  pull_request:                         # also run on every pull request
permissions:
  contents: read                        # least privilege for the built-in token
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4       # fetch the repository
      - uses: actions/setup-python@v5   # install Python
        with:
          python-version: "3.12"
      - name: Run unit tests
        run: python -m unittest discover -v   # fails the job if any test fails
```

**Predict first.** When does this workflow run, and what permission does its token get? <details><summary>Check your prediction</summary>On pushes to main and on every pull request. The token has read-only access to repository contents, which is least privilege.</details>

**Trace it.**
1. <code>on:</code> lists the triggers.
2. <code>permissions</code> limits the built-in token.
3. The job checks out the code and installs Python.
4. The last step runs the unit tests.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
on:
  push:
    branches: [___]
  ___:
permissions:
  contents: ___
```
<details><summary>Check the blanks</summary><code>main</code>, <code>pull_request</code>, <code>read</code></details>

### A minimal Dockerfile
Containers make the artifact identical on every machine, which removes "works on my machine".
```dockerfile
# Dockerfile for a stdlib-only Python web app
# Small official base image
FROM python:3.12-slim
# Working directory inside the image
WORKDIR /app
# Copy only what the app needs
COPY app.py .
# Run as a non-root user
USER 10001
# Documentation of the port
EXPOSE 8080
# Default command
CMD ["python", "app.py"]
```

**Predict first.** Why does the Dockerfile set <code>USER 10001</code>, and does <code>EXPOSE</code> publish the port? <details><summary>Check your prediction</summary>Running as a non-root user limits the damage if the app is compromised. <code>EXPOSE</code> only documents the port. Publishing happens with <code>-p</code> at run time.</details>

**Trace it.**
1. <code>FROM</code> picks a small base image.
2. <code>WORKDIR</code> and <code>COPY</code> put the app in the image.
3. <code>USER</code> drops root.
4. <code>CMD</code> is the default process.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
___ python:3.12-slim
WORKDIR /app
COPY app.py .
___ 10001
CMD ["python", "app.py"]
```
<details><summary>Check the blanks</summary><code>FROM</code>, <code>USER</code></details>

### Build and run a container locally
Build once, run anywhere. Port mapping makes the container reachable from the host.
```bash
docker build -t hello-api:0.1 .                    # build an image and tag it
docker run -d --name hello -p 8080:8080 hello-api:0.1   # run in background, map port
curl -s localhost:8080/health                      # call the app
docker logs hello                                  # app output (write logs to stdout)
docker rm -f hello                                 # stop and delete the container
```

**Predict first.** Which command stops and deletes the container in one step, and where should the app write its logs so <code>docker logs</code> shows them? <details><summary>Check your prediction</summary><code>docker rm -f hello</code>. The app should write to standard output so Docker captures it. Not run here: Docker is not available in this workspace.</details>

**Trace it.**
1. <code>docker build -t</code> builds and tags the image.
2. <code>docker run -d -p</code> starts it in the background and maps the port.
3. <code>curl</code> calls the health endpoint.
4. <code>docker logs</code> reads stdout, then <code>rm -f</code> removes the container.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker build -t hello-api:0.1 .
docker run -d --name hello -p ___:8080 hello-api:0.1
docker ___ hello
docker rm -f hello
```
<details><summary>Check the blanks</summary><code>8080</code>, <code>logs</code></details>

### Compose for a multi-container setup
Use Compose v2 to describe containers in a file you can commit.
```yaml
# compose.yaml
services:
  api:
    build: .                             # build from the local Dockerfile
    ports:
      - "8080:8080"
    environment:
      APP_ENV: dev                       # config differs per environment, the image does not
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request as u; u.urlopen('http://localhost:8080/health')"]
      interval: 10s
      timeout: 3s
      retries: 3
```

**Predict first.** Does the <code>environment</code> key change the image, or only the running container? <details><summary>Check your prediction</summary>Only the running container. The image stays the same in every environment and configuration is supplied at run time. The healthcheck lets Compose report whether the service is healthy.</details>

**Trace it.**
1. <code>build: .</code> builds from the local Dockerfile.
2. <code>ports</code> maps host to container.
3. <code>environment</code> sets variables at run time.
4. <code>healthcheck</code> runs a test command at an interval.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
services:
  api:
    build: ___
    ports:
      - "8080:___"
    environment:
      APP_ENV: ___
```
<details><summary>Check the blanks</summary><code>.</code>, <code>8080</code>, <code>dev</code></details>

### Measure your own delivery speed
A free way to start tracking lead time and deployment frequency from Git tags.
```bash
git tag -a v0.1.0 -m "first release"               # mark a release
git log --since="30 days ago" --oneline | wc -l    # commits in the last 30 days
git tag --sort=creatordate --format='%(creatordate:short) %(refname:short)'   # release dates
# Lead time for one change: time between its commit and its release tag
git log -1 --format=%cI <commit-sha>               # commit time in ISO format
git for-each-ref --format='%(creatordate:iso8601) %(refname:short)' refs/tags/v0.1.0
```

**Predict first.** Which command gives you the number of commits in the last 30 days, and what does lead time need besides that? <details><summary>Check your prediction</summary><code>git log --since="30 days ago" --oneline | wc -l</code>. Lead time needs both a commit time and the time the change reached production, such as a release tag date.</details>

**Trace it.**
1. Tags mark releases.
2. <code>git log --since</code> lists recent commits and <code>wc -l</code> counts them.
3. Tag dates give release times.
4. Subtracting commit time from release time gives lead time.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git tag -a v0.1.0 -m "first release"
git log --since="___ days ago" --oneline | wc -___
```
<details><summary>Check the blanks</summary><code>30</code>, <code>l</code></details>

### Simple health check for a rollback decision
A script a pipeline can call after deploying. A non-zero exit means "roll back".
```bash
#!/usr/bin/env bash
# smoke.sh URL : fail if the service is not healthy within about 30 seconds
url="${1:?usage: smoke.sh URL}"                    # require an argument
for i in $(seq 1 10); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$url" || true)   # just the status code
  [ "$code" = "200" ] && { echo "healthy"; exit 0; }
  sleep 3
done
echo "unhealthy, roll back" >&2
exit 1
```

**Predict first.** The service answers 500 for all ten attempts. What does the script do? <details><summary>Check your prediction</summary>It tries ten times with a 3-second pause, then prints 'unhealthy, roll back' to stderr and exits 1. A pipeline can read that non-zero exit as a failure and roll back.</details>

**Trace it.**
1. <code>${1:?}</code> requires the URL argument.
2. <code>curl -w '%{http_code}'</code> prints only the status.
3. A 200 prints healthy and exits 0.
4. After the loop the script exits 1.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
code=$(curl -s -o /dev/null -w '%{http_code}' "$url" || ___)
[ "$code" = "___" ] && { echo healthy; exit 0; }
```
<details><summary>Check the blanks</summary><code>true</code>, <code>200</code></details>

### Write a blameless review template
Keep it in the repo so it is easy to fill in after every incident.
```bash
mkdir -p docs/postmortems
cat > docs/postmortems/TEMPLATE.md <<'TPL'
# Incident: <title>   (date, severity)
## Impact          who and what was affected, for how long
## Timeline        UTC times: detected, mitigated, resolved
## Contributing factors   system and process causes, not people
## What went well
## Action items    owner, due date, ticket link
TPL
```

**Predict first.** Why keep the template in the repository? <details><summary>Check your prediction</summary>Because it is easy to find and fill in right after an incident, versioned with the code, and reviewed like any other file.</details>

**Trace it.**
1. <code>mkdir -p</code> creates the folder.
2. <code>cat &gt; file &lt;&lt;'TPL'</code> writes a here-document to the file.
3. The quoted TPL stops the shell expanding variables.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mkdir -___ docs/postmortems
cat > docs/postmortems/TEMPLATE.md <<'___'
# Incident: title
TPL
```
<details><summary>Check the blanks</summary><code>p</code>, <code>TPL</code></details>

## Try it
### Lab 1: Map the lifecycle on your own life
Goal: prove you can name each lifecycle stage and what produces its output, using a real task.
1. Pick a small change you would make to any project (for example, "add a /health endpoint").
2. In a text file `lifecycle.md`, write one line per stage (Plan, Code, Build, Test, Release, Deploy, Operate, Monitor) saying what you would do and who or what does it.
3. Mark each line "manual" or "automated". Count the manual lines.
4. For the three slowest manual lines, write what would automate them.

**Verify:** `grep -c "manual" lifecycle.md` prints a number you can name, and `wc -l lifecycle.md` prints at least `8`. Every stage has an owner or tool written next to it.

### Lab 2: Your first commit, branch and ignored secret
Goal: practise the Git loop and prove a secret never reaches the repository.
1. `mkdir -p ~/devops-hub/hello-api && cd ~/devops-hub/hello-api && git init`
2. Create `README.md`, commit it with a message that says what changed.
3. Create `.env` with `DB_PASSWORD=super-secret`, create `.env.example` with the key but no value, and add `.env` to `.gitignore`.
4. Commit `.gitignore` and `.env.example`.
5. Create a branch `feature/health`, add a file, commit, switch back to `main` and merge.

**Verify:** run `git ls-files` and expect `.env.example`, `.gitignore`, `README.md` and your new file, but not `.env`. Run `git log --oneline` and expect at least three commits. Run `git grep -n super-secret $(git rev-list --all) || echo clean` and expect `clean`.

### Lab 3: A tiny app with tests that fail on purpose
Goal: experience test-first work and see a failing test act as a gate.
1. Inside `hello-api`, create `app.py` with a function `greet(name)` that returns `"Hello, " + name`, plus a small HTTP server (code below).
2. Create `test_app.py` with a test for `greet("Jude")` and a test for `/health` logic.
3. Run the tests and see them pass. Now break `greet` on purpose and run again.
4. Fix it, run again, and commit.

```python
# app.py: standard library only, so there is nothing to install
from http.server import BaseHTTPRequestHandler, HTTPServer

def greet(name: str) -> str:
    return "Hello, " + name

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/health":                  # used by smoke checks and orchestrators
            self.send_response(200); self.end_headers(); self.wfile.write(b"ok")
        else:
            self.send_response(200); self.end_headers()
            self.wfile.write(greet("world").encode())

if __name__ == "__main__":
    HTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
```
```python
# test_app.py
import unittest
from app import greet

class TestGreet(unittest.TestCase):
    def test_greet(self):
        self.assertEqual(greet("Jude"), "Hello, Jude")

if __name__ == "__main__":
    unittest.main()
```

**Verify:** `python3 -m unittest discover -v` prints `OK` when correct. With `greet` broken it prints `FAILED (failures=1)` and exits non-zero: check with `echo $?` which prints `1`.

### Lab 4: Container plus pipeline on a free GitHub repo
Goal: let a machine build and test your change on every push, then run the same app as a container.
1. Add the Dockerfile from the examples, build the image and run it. Call `/health`.
2. Add `.github/workflows/ci.yml` from the examples.
3. Create an empty public repo on GitHub, add it as `origin` and push `main`.
4. Open the Actions tab and watch the run. Then push a branch with a failing test and open a pull request to see the red check.
5. In the repository settings, add a branch protection rule on `main` that requires the `test` check to pass before merging.

**Verify:** `docker build -t hello-api:0.1 . && docker run -d --name hello -p 8080:8080 hello-api:0.1 && sleep 2 && curl -s localhost:8080/health` prints `ok`. `gh run list --limit 3` (GitHub CLI, optional) shows the latest run as `success`, and the failing pull request shows a red cross.

### Lab 5: One app through the whole loop, and measure it (project idea)
Goal: connect this lesson to the running project: take hello-api from idea to monitored release, and calculate your delivery metrics.
1. Write three small issues for hello-api (Plan): "add /version endpoint", "log requests to stdout", "return JSON from /health".
2. For each, use a feature branch, a pull request and the CI check from Lab 4 (Code, Build, Test).
3. After merging, tag a release: `git tag -a v0.2.0 -m "release" && git push origin v0.2.0` (Release).
4. Run the container locally from the tag and run `smoke.sh` from the examples against it (Deploy, Monitor).
5. Write a short postmortem from the template about one thing that went wrong, even a small one.
6. Calculate: deployments this week, and lead time (commit time to tag time) for each issue.

**Verify:** `git tag` lists `v0.2.0`, `bash smoke.sh http://localhost:8080/health` prints `healthy` and exits `0` (check `echo $?`), `docs/postmortems/` contains at least one filled-in file, and you can state your lead time in minutes or hours.

## Common mistakes
- **"We have DevOps, we hired a DevOps engineer"** — treating it as a job title that absorbs all operations pain → spread skills across product teams and use platform engineers for shared tooling, not a new silo.
- **Automating a broken process** — nobody mapped where time is lost → do value stream mapping first and automate the biggest wait, not the easiest step.
- **Tool-first adoption** — buying Jenkins, Kubernetes or a dashboard before agreeing on goals → agree on the outcome (for example, deploy any time in under an hour), then pick the simplest tool that gets there.
- **Cargo cult agile** — stand-ups and sprints held without feedback or change → use retrospectives, and act on their output, especially problems caused by other departments.
- **Only measuring speed** — celebrating deploy count while failures rise → track all four metrics together; speed and stability are meant to rise together.
- **"Works on my machine"** — different library versions, config and data between laptop and server → package the app as a container image, build once and promote the same artifact with environment-specific config only.
- **Secrets pushed to Git** — a `.env` or database URI committed by accident, and GitHub emails you → add `.env` to `.gitignore` from the first commit, rotate the leaked secret immediately (deleting the commit is not enough) and add secret scanning.
- **Vague commit messages** — "fix", "update", "stuff" make history useless → write what changed and why ("feat: add /health endpoint").
- **Big-bang releases** — batching weeks of changes because releases hurt → release smaller and more often; if it hurts, do it more often so the pain gets automated away.
- **Red build ignored** — the team lives with a failing pipeline → treat a red main branch as stop-the-line and fix or revert within minutes.
- **Reboot to fix it** — a restart hides the evidence, and the problem returns → capture logs, metrics and state first, reboot as a last resort.
- **Blame-driven postmortems** — people hide facts, so the same failure repeats → ask how the system allowed it, record contributing factors and assign action items.
- **Hero dependency** — one person knows how to deploy → write the runbook, automate the steps and rotate who does releases.
- **Staging unlike production** — bugs only appear in prod because staging has smaller data and looser security → keep staging production-like, built from the same code and images.
- **Docker command mismatch** — `docker-compose: command not found` on a new Ubuntu → use Compose v2 with a space: `docker compose up`. The old hyphenated v1 tool is retired.

## Security notes
- Shift security left: pre-commit secret scanning, static analysis, dependency scanning and container image scanning belong in the pipeline, not after release. Tools such as Gitleaks, Semgrep and Trivy are free.
- Keep secrets out of source code, images and logs. Use environment variables or a secret manager, commit only `.env.example`, and rotate anything that ever touched a public repository.
- Apply least privilege everywhere: CI tokens with read-only permissions by default (`permissions: contents: read`), containers running as a non-root user, developers with minimal, audited production access.
- Treat the pipeline as a high-value target. Whoever can change the pipeline can ship code, so protect `main` with required reviews and required checks, and review changes to workflow files like any code.
- Separation of duties still applies in regulated environments (finance, health). Meet it with automated controls and audit trails: who approved what, which commit became which release.
- Make environments equal in security: a staging environment with weak settings cannot reproduce production bugs and hides misconfigurations.
- Use threat modelling early with STRIDE (Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege) to find design flaws before any scanner can.
- Be careful with AI-generated code and dependencies: it may pull outdated packages or copy vulnerable patterns, and reviewers usually check "does it work" rather than "is it safe". Scanners in the pipeline are the safety net.
- Monitor for security events, not only performance: failed logins, unexpected config changes and outbound traffic. Plan incident response before you need it.
- Never paste real tokens, production JWTs or customer data into third-party websites, even tools that claim to run locally.

## Interview questions
**Q:** What is DevOps?
**A:** A culture and set of practices that unite development and operations around shared ownership and automation, so software moves from commit to production quickly, safely and repeatably. Tools support it, but culture comes first.

**Q:** What problem does DevOps solve?
**A:** The wall between Dev (rewarded for change) and Ops (rewarded for stability), which causes slow handoffs, "works on my machine" bugs and big risky releases. Automation and shared goals replace the handoffs.

**Q:** Explain the DevOps lifecycle.
**A:** Plan, code, build, test, release, deploy, operate and monitor, as a loop. Monitoring data and user feedback flow back into planning, so the process keeps improving.

**Q:** What is the difference between Continuous Delivery and Continuous Deployment?
**A:** In delivery every change is proven deployable and a human decides when to release. In deployment every passing change goes to production automatically. Delivery is the minimum, deployment is optional.

**Q:** What is CI and why does it matter?
**A:** Developers merge small changes into mainline many times a day and each merge triggers an automated build and tests. It finds integration bugs early and keeps a releasable version available.

**Q:** Is a DevOps team a good idea?
**A:** A separate team between Dev and Ops usually becomes another silo. Better to embed the skills in product teams and have a platform team build self-service tooling, though enterprises sometimes use a bridge team for compliance.

**Q:** What are the four key delivery metrics?
**A:** Deployment frequency, lead time for changes, change failure rate and time to restore service. The first two measure speed and the last two measure stability, and high-performing teams do well on all four.

**Q:** What does "shift left" mean?
**A:** Moving testing, security and operations concerns earlier in the lifecycle, where defects are cheaper to fix. Examples are unit tests on every commit, secret scanning in pre-commit hooks and production-like test environments.

**Q:** How does DevSecOps differ from DevOps?
**A:** DevSecOps makes security a shared, automated responsibility across the whole lifecycle, instead of a late gate run by a separate team. It adds SAST, dependency and image scanning, DAST and threat modelling to the pipeline.

**Q:** Compare Agile and DevOps.
**A:** Agile speeds up development in short cycles but often ends at "done in dev". DevOps extends the same feedback culture through deployment and operation, so a finished story actually reaches users.

**Q:** Your sprints are two weeks, but getting a test environment takes three. What do you do?
**A:** The real constraint is environment provisioning, so speeding up coding will not help. Map the value stream, then automate environment creation with infrastructure as code so test environments are on demand.

**Q:** A production incident happened. How do you run the review?
**A:** Blameless: build a timeline, find contributing factors in the system and process, record what went well, and assign owned action items. Hold it after the crisis, and include near-misses.

**Q:** What is the difference between a pet and cattle in infrastructure?
**A:** Pets are hand-configured, uniquely named servers you nurse back to health. Cattle are identical, disposable instances created from code and replaced when faulty. DevOps favours cattle and immutable infrastructure.

**Q:** Why build an artifact once and promote it?
**A:** What you tested must be exactly what you ship. Rebuilding per environment can produce a different binary, so only configuration should change between environments.

**Q:** How do you start DevOps in a company that has never done it?
**A:** Pick one team and one painful, visible problem, usually deployment. Map the value stream, automate the biggest wait, show the measured improvement, and let other teams copy it.

**Q:** What are ITIL and its relation to DevOps?
**A:** ITIL is a service management framework with processes like change, incident and problem management. They can coexist: keep the control goals (traceability, risk assessment) but automate them, for example with standard pre-approved changes.

**Q:** What is the difference between DevOps and SRE?
**A:** DevOps is a culture and set of practices. SRE is a concrete engineering discipline from Google that uses SLOs, error budgets and automation to run reliable services. Many see SRE as one way to implement DevOps.

## Quiz
### What is the main goal of DevOps?
- [ ] Replace the operations team with developers
- [x] Deliver software faster and more reliably through shared ownership and automation
- [ ] Buy the best CI tool on the market
- [ ] Remove all manual testing and security reviews

> DevOps aims at fast, safe delivery by sharing responsibility and automating the path to production, not at removing people or choosing one tool.

### Which stage of the DevOps loop feeds information back into Plan?
- [ ] Build
- [ ] Release
- [x] Monitor
- [ ] Code

> Monitoring and user feedback from running systems become new work items, which is what makes the lifecycle a loop.

### What separates Continuous Delivery from Continuous Deployment?
- [ ] Delivery has no automated tests
- [x] Delivery needs a human decision to release, while deployment releases every passing change automatically
- [ ] Deployment only happens in staging
- [ ] They are the same thing with different names

> Delivery keeps changes always deployable with a manual release trigger, whereas deployment automates the final step too.

### Which set lists the four key delivery metrics?
- [ ] CPU, memory, disk and network usage
- [ ] Sprint velocity, story points, bug count and uptime
- [x] Deployment frequency, lead time for changes, change failure rate and time to restore service
- [ ] Number of servers, pipelines, tools and engineers

> These four DORA metrics balance speed (the first two) with stability (the last two).

### Why is a standalone "DevOps team" between Dev and Ops considered an anti-pattern?
- [ ] It costs too much to hire
- [ ] It cannot use Git
- [x] It tends to become a third silo instead of sharing responsibility
- [ ] It is forbidden by ITIL

> DevOps is about removing handoffs, and a separate team that owns the pipeline recreates the same handoffs.

### What does "shift left" mean?
- [ ] Move servers to another region
- [x] Do testing and security checks earlier in the lifecycle
- [ ] Merge code only on the left branch
- [ ] Deploy to production on the first day of the sprint

> Defects found earlier are cheaper to fix, so quality and security tasks move toward planning and coding.

### A teammate pushed a database password to a public repo and then deleted the file in a new commit. What is the right response?
- [ ] Nothing, the file is gone now
- [ ] Rename the repository
- [x] Treat the secret as leaked, rotate it, and add scanning and a .gitignore entry
- [ ] Force the team to use a longer commit message

> Git history still contains the old commit and public repos are scraped quickly, so rotation is the only safe fix.

### Which Compose command is correct on a current Ubuntu with Docker?
- [ ] docker-compose up
- [x] docker compose up
- [ ] compose docker up
- [ ] docker run compose

> Compose v2 is a Docker CLI plugin invoked with a space, and the old hyphenated v1 binary is retired.

### What is the best way to treat environments when promoting a release?
- [ ] Rebuild the code separately for each environment
- [x] Build one artifact and promote it, changing only configuration
- [ ] Keep staging much weaker than production to save money
- [ ] Skip staging for small changes

> The same tested artifact in every environment prevents surprises, while staging should stay production-like.

### In a blameless postmortem, which question comes first?
- [ ] Who made the mistake
- [ ] Who should be disciplined
- [x] How did our system and process allow this to happen
- [ ] Why was the on-call engineer slow

> Blameless reviews look for contributing factors in the system so people share facts and the failure is not repeated.

### Recall (earlier in this module): what is the main cause of the wall of confusion?
- [ ] Developers and operators use different keyboards
- [ ] Servers are too fast
- [ ] Git cannot store binaries
- [x] Developers are rewarded for change while operators are rewarded for stability
> The incentives pull in opposite directions, so each side protects its own goal. Shared ownership and automation remove the conflict.

### Recall (earlier in this module): why is continuous integration done with small, frequent merges?
- [ ] It makes the test suite unnecessary
- [ ] It lets developers skip code review
- [ ] It removes the need for a mainline
- [x] Problems are found while they are small and cheap to fix
> Frequent merges plus an automatic build and tests give fast feedback, while giant merges hide problems until they are expensive.

### Recall (earlier in this module): what does infrastructure as code give you that clicking through a console does not?
- [ ] Faster hardware
- [x] A reviewed, repeatable description that can rebuild the same environment
- [ ] A guarantee of no bugs
- [ ] Free cloud accounts
> Text files in Git can be reviewed, versioned and re-applied, which makes environments reproducible and drift visible.

## Cheat sheet
| Command / term | What it does |
|---|---|
| DevOps | Culture, practices and automation joining Dev and Ops around fast, safe delivery |
| Lifecycle loop | Plan, code, build, test, release, deploy, operate, monitor, then back to plan |
| CI | Merge small changes often; each merge triggers an automated build and tests |
| Continuous Delivery | Every change is always deployable; a human triggers the release |
| Continuous Deployment | Every passing change goes to production automatically |
| IaC | Servers and networks defined in version-controlled text files |
| Immutable infrastructure | Replace servers or containers instead of patching in place |
| Shift left | Move testing and security earlier in the lifecycle |
| DevSecOps | DevOps with security as a shared, automated responsibility |
| Blameless review | Post-incident review focused on system causes and actions |
| Value stream map | Diagram of steps, working time and waiting time in delivery |
| Lead time | Time from commit (or idea) to running in production |
| DORA metrics | Deployment frequency, lead time, change failure rate, time to restore |
| MTTD / MTTR | Mean time to detect / to restore |
| SLO and error budget | Reliability target and the allowed amount of failure (SRE) |
| Feature flag | Runtime switch to ship code turned off; remove it when done |
| Canary release | Send a small share of traffic to the new version first |
| Blue-green | Two identical environments; switch traffic between them |
| `git add` / `git commit` | Stage changes / store a snapshot with a message |
| `git switch -c name` | Create and move to a new branch |
| `git push -u origin main` | Publish a branch and set its upstream |
| `.gitignore` / `.env.example` | Keep secrets out of Git; commit only the key template |
| `docker build -t name:tag .` | Build an image from a Dockerfile |
| `docker run -d -p 8080:8080 img` | Run a container in the background with a port mapped |
| `docker compose up -d` | Start the services in compose.yaml (Compose v2) |
| `actions/checkout@v4` | GitHub Actions step that fetches your repo |
| `chmod +x script.sh` | Make a script executable |
| `set -euo pipefail` | Make bash scripts stop on errors |
| `curl -s -o /dev/null -w '%{http_code}'` | Print only the HTTP status code |
| `journalctl` / `tail -f` | Read system logs / follow a log file live |

## Go deeper
- The Phoenix Project (Gene Kim, Kevin Behr, George Spafford) — a novel for the Three Ways, work in progress limits, bottlenecks and unplanned work
- The DevOps Adoption Playbook (Sanjeev Sharma) — history, value stream mapping and rollout plans for large organisations
- Enterprise DevOps Playbook (Booz Allen Hamilton) — practical practices checklist, roles and Gitflow-to-environment mapping
- Securing DevOps (Julien Vehent) — test-driven security and hardening a pipeline step by step
- DevOps for Finance (Jim Bird) — regulated delivery, separation of duties and incident response
- Effective DevOps with AWS — source-control everything, automate everything, measure everything
- Practical DevOps (Joakim Verona) — anatomy of a delivery pipeline and agile cadences
- Puppet State of DevOps Report 2018 — the staged path of DevOps adoption and the ripple effect
- DevOps troubleshooting book notes (Kyle Rankin) — how to diagnose problems methodically and run blameless reviews
- Video course notes: DevOps vs DevSecOps vs MLOps vs LLMOps vs AIOps, DevSecOps introduction, SDLC and the absolute prerequisites for DevOps, LayerCI DevOps engineering course for beginners
- Docker documentation — https://docs.docker.com/
- GitHub Actions documentation — https://docs.github.com/en/actions
- Git documentation (Pro Git book) — https://git-scm.com/doc
- DORA research — https://dora.dev/
