---
id: sre
title: SRE, Incidents & Troubleshooting
group: Operate
order: 24
level: intermediate → advanced
time: 9h
summary: How to keep a running service reliable, respond calmly when it breaks, find the cause with a repeatable method, and learn from it without blame.
clear: true
---
## Overview
Site Reliability Engineering (SRE) is the practice of running production systems with engineering methods instead of heroics. You pick a reliability target (an SLO), measure it with real signals (SLIs), spend the allowed unreliability (the error budget) on shipping features, and treat every outage as a chance to remove a class of failure for good. Troubleshooting is the daily skill underneath: a repeatable method for going from "it is broken" to "this is the cause and this is the fix".

In the DevOps pipeline this lesson sits at the right-hand end: after code is built, tested, shipped and monitored, something eventually fails. This lesson covers what happens next: alert, triage, mitigate, diagnose, fix, verify, write the postmortem, and feed the lessons back into the pipeline (new tests, new alerts, new runbooks). It builds directly on Linux, networking, Docker, Kubernetes and monitoring.

After this lesson you will be able to: read a Linux box quickly (CPU, RAM, disk, network), triage Docker and Kubernetes failures with the right commands, define an SLO and compute an error budget, write burn-rate alerts, run a calm incident with roles and a timeline, write a blameless postmortem, and write runbooks in the causes / diagnose / resolve / prevent format. You will also see how security controls tend to break during outages, and how to keep them intact.

**You will be able to:**
- Set an SLI, SLO and error budget and do the arithmetic.
- Run an incident with roles, severity and clear communication.
- Troubleshoot Linux, network, container and Kubernetes problems in a fixed order.
- Write blameless postmortems and reduce toil and risky change.

**Before you start:** You know the monitoring basics ([Observability](#observability)), Linux resource tools ([Linux](#linux)) and Docker and Kubernetes basics ([Docker](#docker), [Kubernetes](#kubernetes)).

## Why it matters
**Before:** an alert fires at 2 a.m. Three people guess in parallel, someone reboots the server (destroying the evidence), someone pastes a debug log with a token into a public ticket, the service comes back and nobody knows why. It happens again next month. The team starts to fear releases, so releases get bigger and riskier.

**After:** the alert is tied to a user-visible symptom and links to a runbook. One person leads, one investigates, one communicates. The team asks "what changed?", mitigates first (roll back, fail over), diagnoses second, and writes a short blameless postmortem with owned action items. The same failure either cannot recur or is caught by a test or alert. Shipping stays fast because the error budget says how much risk is affordable.

**Real-world example:** a story told in the Phoenix Project novel shows the opposite pattern. During a Sev 1, an engineer quietly changed and reverted a setting on the live call. Service returned, but the root cause was lost. Another team assumed a firmware upgrade was the culprit and rolled it back mid-incident, which bricked the storage array and added six hours. The fix in both cases: build a timeline of changes from the change system, announce every action before taking it, and establish cause and effect before acting.

## Diagram
```mermaid
flowchart LR
    A[Users] --> B[Service]
    B --> C[SLIs measured]
    C --> D{SLO met?}
    D -- yes --> E[Ship features]
    D -- no --> F[Alert page]
    F --> G[Triage and mitigate]
    G --> H[Diagnose root cause]
    H --> I[Fix and verify]
    I --> J[Blameless postmortem]
    J --> K[Action items]
    K --> E
    E --> B
```

## Core concepts
### Reliability is a feature with a number
Nobody needs 100 percent. Every extra nine multiplies cost, and users cannot tell 99.99 from 99.999 when their own phone network is worse. SRE starts by choosing how reliable is reliable enough, then engineering exactly that much. Analogy: a hospital emergency room needs far more nines than a student cafeteria, and pays accordingly.

<!-- simple: No one needs 100 percent uptime. Each extra nine costs far more, so pick the reliability users actually need. -->
<!-- deep: Reliability is a measurable product feature with a target and a cost. Over-reliability slows delivery. -->

### SLI, SLO, SLA
- **SLI** (indicator): a measured ratio of good events to total events. Example: requests answered with status below 500 in under 300 ms, divided by all requests.
- **SLO** (objective): the internal target for an SLI over a window. Example: 99.9 percent over 30 days.
- **SLA** (agreement): a contract with customers with consequences (refunds). Set the SLA looser than the SLO so you notice trouble before you owe money.
- **OLA**: the same idea between internal teams, for example the platform team promising CI availability to developers. Toolchain and test environments deserve targets too.

<!-- simple: An SLI is the measurement, an SLO is your internal target, an SLA is a promise to a customer with consequences. -->
<!-- deep: SLI as good over total, SLO as target over a window, SLA as a contract that is usually looser than the SLO. -->

### Error budget
The error budget is 100 percent minus the SLO. For 99.9 percent over 30 days that is 0.1 percent of 43,200 minutes, about 43 minutes of total unavailability. While budget remains, ship freely. When it is spent, slow down: freeze risky releases and spend effort on reliability. This turns the Dev-wants-change versus Ops-wants-stability fight into arithmetic both sides agreed on.

<!-- simple: The error budget is the amount of failure you are allowed. Spend it on shipping; stop shipping when it is gone. -->
<!-- deep: Budget = 100 percent minus SLO. For 99.9 percent over 30 days that is about 43 minutes. Burn rate says how fast you consume it. -->

### Golden signals and what to alert on
Four signals describe almost any service: **latency** (separate successes from errors), **traffic**, **errors**, and **saturation** (how full the most constrained resource is: CPU, memory, disk, connection pool). Alert on symptoms users feel, not on causes. Page a human only when the alert is urgent and actionable. Everything else becomes a ticket or an email. Do not page for one dead instance behind a load balancer. Too many alerts cause alert fatigue, which is how the real one gets ignored.

<!-- simple: Watch four things: how slow, how busy, how often it fails and how full it is. -->
<!-- deep: Latency, traffic, errors, saturation. Alert on symptoms users feel, and use causes for diagnosis. -->

### Monitoring versus event management
Monitoring watches state. Event management decides what a notification means. A useful classification: **informational** (no action), **warning** (a ticket, such as disk at 75 percent), **exception** (page now, such as the API returning 5xx for 5 minutes). Every alert should be reviewed afterwards and tuned.

<!-- simple: Monitoring shows state. Event management decides which events matter and who must act. -->
<!-- deep: Deduplicate, group, route and suppress. One page per problem, not one per symptom. -->

### Incident, problem, and the severity ladder
An **incident** is an unplanned interruption or degradation; the goal is to restore service fast, and a workaround counts. A **problem** is the underlying cause of one or more incidents; the goal is prevention. A **known error** is a problem whose cause and workaround are known but whose permanent fix is not yet done. Severity is usually impact times urgency: Sev 1 means major user-facing outage, Sev 3 means minor degradation with a workaround. Even a broken CI server or test environment is an incident for your internal customers.

<!-- simple: An incident is an unplanned problem right now. A problem is the root cause behind repeated incidents. -->
<!-- deep: Severity levels set response and communication. Incident management restores service; problem management removes causes. -->

### Incident roles and communication
In a serious incident separate three jobs: the **incident commander** (decides, keeps the timeline, does not type commands), the **investigators** (run diagnostics), and the **communicator** (updates stakeholders on a schedule). Use a chat room, not a conference call: chat is parallel, logged for the postmortem, and easy to paste commands into. Host it somewhere you control, because incident chat contains sensitive data, and keep a backup channel in case chat is the thing that is down. The commander opens with a timeline of recent changes.

<!-- simple: In a big incident split three jobs: someone decides, someone fixes, someone talks. -->
<!-- deep: Incident commander, operations lead and communications lead. One person should not do all three. -->

### The troubleshooting method
1. Define the symptom precisely (what, since when, who is affected, what does "fixed" look like).
2. Ask what changed: deploys, config, certificates, traffic, dependencies, the calendar. On a stable system the latest change is the first suspect.
3. Divide the problem space like a binary search: pick tests that rule out half the possibilities at once (does it fail for everyone or only one region? from another client? on another host?).
4. Prefer quick, cheap tests first; start slow tests early if they can run unattended.
5. Form a hypothesis, test it, record the result, announce what you ruled out.
6. Change one thing at a time and be able to undo it.
7. Mitigate before root-causing when users are hurting (roll back, fail over, scale out), but capture evidence first.
8. Verify recovery with the same measurement that showed the failure.

<!-- simple: Troubleshoot in a loop: define the symptom, make a guess, test it, change one thing, check. -->
<!-- deep: Define, gather evidence, hypothesise, test, fix, verify, record. Change one variable at a time. -->

### Resist the reboot
A reboot that makes the problem vanish destroys the evidence and guarantees recurrence. Capture first: `top`, `ps`, `dmesg`, logs, `ss`, `docker logs`, `kubectl describe`. Reboot only as a last resort or when mitigation matters more than learning, and then note that you chose that.

<!-- simple: Rebooting makes the evidence vanish and the problem comes back. Capture first. -->
<!-- deep: Save logs, process lists and metrics before restarting. A reboot is a mitigation, not a diagnosis. -->

### Reading Linux resource pressure
- **Load average** counts processes that are running, waiting for CPU, or stuck in uninterruptible I/O wait, averaged over 1, 5 and 15 minutes. It is not divided by core count: load 4 on 4 cores is full, on 1 core it means three of four processes are waiting. Compare the three numbers to read the trend (1 minute much higher than 15 means a new spike).
- **top decision order:** look at `wa` first. High wa means I/O (also check swap). Low wa with high idle means the CPU is not the problem; look at network or slow queries. Low wa and low idle with high `us` means find the top CPU process. `st` is time stolen by the hypervisor on a VM.
- **Memory:** low "free" is normal because Linux uses spare RAM as file cache. Look at `available` in `free -h`. A real shortage is low available memory plus heavy swap activity. When RAM runs out the kernel OOM killer kills processes, sometimes the wrong ones.
- **Disk:** `df -h` full is not the only way to run out. Inodes (`df -i`), deleted files still held open by a process (`lsof +L1`), reserved blocks (ext4 keeps about 5 percent for root), a mount hiding files underneath, and container data (`docker system df`) all produce "No space left on device" or a mismatch with `du`.

<!-- simple: Read load, memory and disk pressure to decide if the box is short of CPU, memory or I/O. -->
<!-- deep: Load average counts runnable and uninterruptible tasks, <code>vmstat</code> shows swapping and waits, <code>iostat</code> shows disk saturation. -->

### The network isolation ladder
When A cannot reach B, go layer by layer and stop when a step fails: test from another client (client problem or server problem?), link up, interface address, gateway, DNS, route, remote port, then on the remote host check that the service is listening on the right address and that no firewall rule blocks it. `nmap` or `nc` says **closed** (host replied with a reset, nothing listening) versus **filtered** (no reply, a firewall is dropping). Service bound to 127.0.0.1 works locally and fails remotely. Use `-n` on network tools so a broken DNS does not stall your diagnostics.

<!-- simple: When A cannot reach B, check layer by layer and stop at the first failure. -->
<!-- deep: Link, IP, route, DNS, port, TLS, application. Test from another host to see which side is broken. -->

### Containers and Kubernetes failure signatures
- **Running is not Ready.** A pod can be Running but receive no traffic if the readiness probe fails; then the Service endpoints are empty and the Ingress returns 503.
- **CrashLoopBackOff:** the container keeps exiting. The live container has no useful log; the previous one does: `kubectl logs --previous`. Causes: bad config or missing env var, a too-aggressive liveness probe, a bad image.
- **OOMKilled:** the memory limit was hit. `kubectl describe pod` shows `Last State: Terminated, Reason: OOMKilled`, exit code 137.
- **ImagePullBackOff:** wrong image name or tag, missing registry credentials, or a local image that the cluster cannot see (minikube needs `minikube image load`).
- **Pending:** the scheduler cannot place the pod: not enough CPU or memory requested, taints, or an unbound volume. The Events section of `describe` says which.
Always read Events first, then logs.

<!-- simple: Running does not mean Ready, and Ready does not mean healthy for users. -->
<!-- deep: CrashLoopBackOff, ImagePullBackOff, Pending and readiness failures each point to a different layer; read <code>describe</code> and events first. -->

### High availability: no single point of failure
A shop with one cashier closes when the cashier is ill. With two cashiers it stays open. **High availability** (HA) is that second cashier, decided in advance, for every part whose loss would stop the business.

Find the **single points of failure** first. Draw one request from the user to the data and ask at every box: if this dies now, what happens?

| Layer | One of it | Highly available |
|---|---|---|
| App | one pod | three replicas spread over zones |
| Servers | one zone | nodes in at least two zones |
| Database | one server | a standby in another zone, with automatic failover |
| Entrance | one proxy | a managed load balancer, or two proxies sharing an address |
| People | one person knows how | a runbook two people have tested |

The numbers explain why. Parts in a **chain multiply**: two services at 99.9% that both have to work give about 99.8%. Copies **side by side** help enormously: two independent copies at 99% give about 99.99%, if they really are independent.

That "if" is where most plans fail. Three replicas on the same node are one failure, not three. Tell Kubernetes to spread them:

```yaml
# inside the Deployment's pod template spec
topologySpreadConstraints:
  - maxSkew: 1
    topologyKey: topology.kubernetes.io/zone
    whenUnsatisfiable: DoNotSchedule
    labelSelector:
      matchLabels: { app: web }
```

Two more things. **Leave room:** if three zones each run at 80%, losing one overloads the other two. And **test it**, because a failover nobody has tried is only a hope. Kill a pod, then a node, then practise losing a zone.

HA is not a backup. If someone deletes a table, every copy deletes it too. That is the next page.

<!-- simple: Two cashiers, not one. If one is ill, the shop stays open. But they should not travel in the same car. -->
<!-- deep: Availability of a chain is the product of its parts; for n independent copies it is 1 - (1 - a)^n. Shared causes such as the same config push, certificate or DNS break independence. Systems that vote, such as etcd, need an odd number of members, and three members survive the loss of one. -->

### Disaster recovery: RTO, RPO and restore drills
High availability is the spare tyre in the boot. **Disaster recovery** (DR) is what you do when the car is stolen. Somebody deletes the production database, ransomware locks everything, or a whole region goes dark. Copies running side by side do not save you there.

Two questions decide the plan, and the business answers them, not the engineers:

- **RPO, recovery point objective:** how much data can we lose? "The last 15 minutes of orders" means a copy at least every 15 minutes.
- **RTO, recovery time objective:** how long can we be down? "Two hours" means the whole restore, tested, fits inside two hours.

Then pick the cheapest strategy that meets both:

| Strategy | What is waiting | Speed | Cost |
|---|---|---|---|
| Backup and restore | only the backups | hours | lowest |
| Pilot light | the data is live, the apps are off | tens of minutes | low |
| Warm standby | a small working copy | minutes | medium |
| Active in two places | everything, taking traffic | close to zero | highest |

Whichever you choose, you still need backups. Live replication copies a mistake just as quickly as it copies good data.

A backup is worth something only when it passes these:

1. **Three copies, two kinds of storage, one far away** (the 3-2-1 rule), and one that nobody can change or delete.
2. **Kept under a different account**, so a stolen admin login cannot erase it.
3. **Restored on a schedule.** A backup you never restored is a guess.

Run a **restore drill** every quarter: a new empty environment, a stopwatch, one person who did not write the runbook. Write down the real RTO. It is nearly always longer than the plan says, and the reasons are always small: a missing password, a DNS record, a key kept inside the system that was lost.

<!-- simple: RPO is how much of your diary you can bear to lose. RTO is how long you can live without the diary. -->
<!-- deep: Point-in-time recovery combines a full backup with the transaction log, so you can stop just before the mistake. Order matters in a restore: network and identity, secrets, data, apps, then DNS. Lower the DNS time to live before a planned move, and keep the infrastructure code and its state somewhere that survives the disaster. -->

### Scaling strategies: up, out and less work
A food stall gets popular. The owner can buy a bigger pot, open a second stall, or cook the rice before the rush. In systems those are **scale up**, **scale out** and **do less work per request**. Most people jump to the second. The third is often the cheapest.

Take them in this order:

1. **Measure.** Find the one thing that is full: CPU, memory, disk, connections, or a lock. Adding anything else changes nothing.
2. **Do less.** Cache what repeats, add the missing database index, move slow work to a queue, serve images from a CDN.
3. **Scale up.** A bigger machine needs no code changes. It has a ceiling, and often needs a restart.
4. **Scale out.** More copies behind a load balancer. The app must be **stateless**: no sessions or files kept on one server.
5. **Scale the data.** Read replicas first, then splitting the data (**sharding**) only when nothing else is left.

| Signal that you need more | Good for |
|---|---|
| CPU | web servers doing calculations |
| Requests per pod, or latency | APIs that wait on other things |
| Queue length | background workers |
| Clock | a rush you know about, such as salary day |

Autoscaling is not instant. A new pod may take 30 seconds, a new server a few minutes. So **scale early** (at 60 to 70%, not 95%), schedule for the rushes you can predict, and have a plan for the minutes in between: **shed load** politely, with a "please wait" page, and never let everything fall over together.

Watch the thing behind you too. Fifty happy app pods with ten connections each want five hundred database connections. Scaling the front can break the back.

<!-- simple: Bigger pot, second stall, or cook the rice before the rush. Try the last one first, it is the cheapest. -->
<!-- deep: Little's law helps you size it: requests in progress = arrival rate x time per request. Past about 70 to 80 percent use, waiting time climbs steeply, which is why targets stay below that. Scale down slowly to avoid flapping, and use a connection pooler in front of the database. -->

### Restart layers and graceful recovery
A single-host Compose stack needs two layers of restart. The Docker restart policy brings back a crashed container. A systemd unit brings the whole stack back after a VM reboot. Healthchecks plus `depends_on: condition: service_healthy` stop the startup race where the API starts before the database accepts connections. A safety component such as a watchdog or kill-switch should start with `restart: always` and no dependency on the things it monitors, because its job is to notice when they are down. Prove all of it with the reboot test: reboot, touch nothing, check everything comes back.

<!-- simple: Restart policy handles crashes and systemd handles reboots, so you need both layers. -->
<!-- deep: Docker <code>restart: unless-stopped</code> plus healthchecks and a systemd unit that brings the stack up at boot. -->

### Postmortems and problem management
A **blameless postmortem** records what happened, the timeline, impact, root cause and contributing factors, what went well, what went badly, and action items with owners and dates. Blameless means you ask how the system allowed the mistake, not who made it. Hold it after people have cooled down, not mid-crisis. Anti-patterns: stopping at "rebooted and it went away", and postmortems where people hide facts. Root-cause techniques: **5 Whys** (simple, but stalls when nobody knows the answer) and **fishbone** diagrams (group causes by people, process, tools, environment, measurement). Real systems usually have several contributing causes, not one.

<!-- simple: A blameless postmortem asks what in the system allowed this, not who messed up. -->
<!-- deep: Summary, impact, timeline, causes, what went well, actions with owners and dates. -->

### Reducing toil and unplanned work
Toil is manual, repetitive work that scales with the service and has no lasting value. Unplanned work (firefighting) displaces planned work and is the most destructive kind of work in IT; the Phoenix Project calls it "anti-work". Make work visible, limit work in progress, and find the bottleneck: improvement anywhere else does not raise throughput. Reserve a share of capacity (about 20 percent is a classic rule of thumb) for reliability and technical debt. Beware hero culture: when one person fixes things nobody else can reproduce, the system gets more fragile. Document the fix, make it a runbook, then automate it.

<!-- simple: Toil is boring manual work that grows with the service. Automate it. -->
<!-- deep: Manual, repetitive, automatable, no lasting value. Cap it and reduce it systematically. -->

### Chaos engineering and game days
Prove resilience before an outage does it for you. Start small: on a non-critical service, kill a container on a schedule, watch alerting and recovery, time it, and write the runbook. Run mock incident drills so the process is practised when nobody is stressed. Always have a defined way to stop the experiment.

<!-- simple: Break things on purpose, in a safe place, so real outages are not the first test. -->
<!-- deep: Start small in non-critical systems with a hypothesis, a rollback and observers. Game days rehearse people as well as systems. -->

### Change, release and rollback discipline
Most incidents are caused by change. Keep changes small and frequent, label and version every release artifact, deploy by tag from a registry (never build on the production server), and keep a one-command rollback. Roll back first, fix forward second. Use a risk-tiered change process: standard changes that are routine and pre-approved, medium changes that need review by affected teams, and high-risk changes touching fragile systems that need explicit approval and experts on standby. Level the change calendar so risky changes do not collide.

<!-- simple: Most outages follow a change, so make changes small and reversible. -->
<!-- deep: Small frequent releases, canaries, feature flags, rollback plans and change freezes for risky periods. -->

### Chaos engineering: hypothesis, blast radius and abort conditions
Chaos engineering is not breaking things at random; it is a small experiment. First state the **steady state** in numbers (for example "99% of requests succeed") and a **hypothesis** ("the service keeps that with one of three replicas down"). Choose a small **blast radius**: one replica, one zone, five percent of traffic, in a safe environment first. Define the **abort condition** before you start, such as "stop and restore if success falls below 90%", and make sure the abort works (a tested button, not a plan to hurry). Then inject the fault, compare the numbers with the hypothesis, and write down what you learned.

The outcome is information either way. If the hypothesis holds, you have evidence for a claim you used to guess at. If it fails, you found a weakness in a controlled setting instead of at 3 a.m. Fix it and run the experiment again. Tools such as Chaos Mesh or Litmus on Kubernetes, or a simple script that stops a process, automate the injection, but the discipline is in the written hypothesis and the abort rule. Have an owner, tell the on-call person, and never run an experiment you cannot stop.

- **Steady state:** a measurable "normal".
- **Hypothesis:** what you expect to survive.
- **Blast radius:** start small, grow with confidence.
- **Abort condition:** set and tested before injecting.

<!-- flow: Define steady state:chart|Write hypothesis:doc|Limit blast radius:lock|Inject fault:fire|Compare, abort or learn:check -->
<!-- say: A chaos experiment starts with a hypothesis in numbers. | Keep the blast radius small. | Define and test the abort rule first. | Either result is learning. -->
<!-- ex: 21 -->
<!-- q: A condition that stops the experiment and restores service is the ___ condition | ___ condition | abort | Set it before you start. -->

<!-- simple: Break one small thing on purpose, with a stop button, to test a claim. -->
<!-- deep: Steady state, hypothesis, bounded blast radius and a tested abort rule turn fault injection into evidence. -->

### Feedback loops: stocks, flows and why retries cause storms
Reliability problems are often loops, not single faults. A **stock** is an amount that accumulates (a request backlog, a queue, a pool of connections); **flows** fill it (arrivals) and drain it (work completed). A **balancing loop** pushes back toward a target: an autoscaler adds workers when the backlog grows, so the backlog shrinks. A **reinforcing loop** feeds itself: clients that time out retry, retries add load, more requests time out, and the backlog snowballs. That is a **retry storm**, and a short spike can become a long outage.

Read a system by asking what the stocks are, what fills and drains each, and which loops exist. Cures target the loops: add a balancing loop (autoscaling, load shedding, circuit breakers), weaken the reinforcing one (retry with backoff and jitter, a retry budget, deadlines), and keep spare capacity so a spike drains. Beware delays in a balancing loop: an autoscaler that reacts a minute late can overshoot. Simulating a loop with a few lines of code, as in the example, is a quick way to see it before production does.

- **Stock and flow:** backlog, arrivals, completed work.
- **Balancing loop:** corrects toward a target (autoscaler).
- **Reinforcing loop:** amplifies (retries on timeouts).
- **Cures:** backoff, budgets, load shedding, spare capacity.

<!-- flow: Spike arrives:fire|Backlog grows:chart|Clients retry:users|Load rises:server|Autoscaler adds workers:check -->
<!-- say: A stock fills and drains through flows. | Balancing loops correct; reinforcing loops amplify. | Retries on timeouts create storms. | Add a balancing loop and weaken the reinforcing one. -->
<!-- ex: 22 -->
<!-- q: Clients that resend when they time out can start a retry ___ | retry ___ | storm | A reinforcing loop. -->

<!-- simple: Look for loops: some push back, some feed themselves. -->
<!-- deep: Backlogs are stocks; autoscaling balances and naive retries reinforce, so use backoff, budgets and load shedding. -->

## Commands and examples
### First 60 seconds on an unknown Linux box
Run these before touching anything; they cost nothing and capture evidence.
```bash
uname -a                          # kernel, hostname, architecture
uptime                            # load average: 1, 5 and 15 minutes
nproc                             # core count, to compare against load
free -h                           # read the "available" column, not "free"
df -h                             # filesystem space
df -i                             # inode usage (full inodes also say "no space left")
ps aux --sort=-%cpu | head -10    # top CPU consumers
ps aux --sort=-%mem | head -10    # top memory consumers
sudo dmesg -T | tail -30          # kernel messages: OOM kills, disk errors, link flaps
systemctl --failed                # units that are in a failed state
```

**Predict first.** What do you want from the first 60 seconds? <details><summary>Check your prediction</summary>Who and what is running, load, memory, disk and recent errors, without changing anything. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Who is on.
2. Uptime and load.
3. Recent logs.
4. Disk and memory.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
___ && free -h && df -h
```
<details><summary>Check the blanks</summary><code>uptime</code></details>

### CPU, memory and I/O triage with top, vmstat, iostat
Use when the server is slow and you need to decide CPU-bound, RAM-bound or I/O-bound.
```bash
top -b -n 1 | head -15            # batch mode snapshot, easy to save: | tee top.txt
vmstat 2 5                        # r=runnable, si/so=swap in/out, wa=io wait, every 2s x5
sudo apt install -y sysstat iotop # one-time install of iostat, sar, iotop
iostat -xz 2 3                    # per-disk utilisation and await (latency)
sudo iotop -oPa                   # which process is doing the I/O (only active ones)
# Reading it: high wa -> I/O or swap. High us, low wa -> CPU. si/so non-zero and
# low "available" memory -> RAM shortage.
```

**Predict first.** Which tool shows I/O wait? <details><summary>Check your prediction</summary><code>iostat -x</code> or <code>vmstat</code>. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Run top.
2. Run vmstat 1.
3. Run iostat.
4. Decide.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
___ 1 5
```
<details><summary>Check the blanks</summary><code>vmstat</code></details>

### Look back in time with sar
Use when someone says "it was slow at 20:00 yesterday" and you were not watching.
```bash
sudo sed -i 's/ENABLED="false"/ENABLED="true"/' /etc/default/sysstat  # enable collection on Ubuntu
sudo systemctl enable --now sysstat
sar -u                            # CPU history for today
sar -r                            # memory history
sar -b                            # disk I/O history
sar -u -s 20:00:00 -e 20:30:00    # a specific time window today
sar -u -f /var/log/sysstat/sa05   # a previous day, file saDD where DD is the day number
```

**Predict first.** Why use sar? <details><summary>Check your prediction</summary>It stores history, so you can look at yesterday. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Enable sysstat.
2. Wait for data.
3. Query a time window.
4. Compare.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sar -u -s 20:00:00 -___ 21:00:00
```
<details><summary>Check the blanks</summary><code>e</code></details>

### Disk full: find the culprit
Use when df shows 100 percent, or when du does not add up to df.
```bash
df -h                                                # which filesystem is full
sudo du -xh / --max-depth=2 2>/dev/null | sort -rh | head -15   # biggest dirs, -x stays on one filesystem
df -i                                                # inodes exhausted?
sudo lsof +L1                                        # deleted files still held open by a process
# Free space from a runaway log WITHOUT deleting the open file:
sudo truncate -s 0 /var/log/myapp/app.log
sudo journalctl --vacuum-size=200M                   # shrink the systemd journal
docker system df                                     # container images, volumes, build cache
docker image prune -f                                # remove dangling images
# After fixing, restart the process that held a deleted file, then re-check df -h.
```

**Predict first.** Why can du and df disagree? <details><summary>Check your prediction</summary>A deleted file still held open by a process uses space. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. df.
2. du by dir.
3. Find big files.
4. Check lsof.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo du -xh / | sort -___ | head
```
<details><summary>Check the blanks</summary><code>h</code> (human-sort; -rh for reverse)</details>

### Prove an OOM kill
Use when a process vanished and nobody knows why.
```bash
sudo dmesg -T | grep -i -E 'out of memory|killed process'   # kernel OOM killer evidence
sudo journalctl -k --since "2 hours ago" | grep -i oom       # same via the journal
free -h; swapon --show                                       # current memory and swap
# Containers: a limit-triggered kill shows exit code 137
docker inspect --format '{{.State.OOMKilled}} {{.State.ExitCode}}' myapp
```

**Predict first.** Where is an OOM kill recorded? <details><summary>Check your prediction</summary>Kernel log via dmesg or journalctl -k. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Search dmesg.
2. Find victim.
3. Check memory.
4. Fix limits.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo dmesg | grep -i ___
```
<details><summary>Check the blanks</summary><code>oom</code></details>

### Network ladder: A cannot reach B
Work top to bottom and stop at the first failing step.
```bash
ip -br addr                        # interface up and has an address?
ip route                           # default route present?
ping -c 3 -n "$(ip route | awk '/default/ {print $3}')"   # gateway reachable (-n: no DNS)
resolvectl status | head -20       # which DNS servers are in use
dig +short example.com             # does name resolution work?
dig @1.1.1.1 +short example.com    # bypass the local resolver to isolate DNS
traceroute -n example.com          # where do packets stop?
nc -vz -w 3 example.com 443        # is the TCP port open? refused = closed, timeout = filtered
ss -tlnp                           # on the TARGET host: is it listening, and on 0.0.0.0 or 127.0.0.1?
sudo ufw status verbose            # local firewall rules (Ubuntu)
```

**Predict first.** Where do you stop? <details><summary>Check your prediction</summary>At the first failing step. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. IP up.
2. Route.
3. DNS.
4. Port.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ip -br ___
```
<details><summary>Check the blanks</summary><code>addr</code> (or <code>a</code>)</details>

### Timed HTTP probe with curl
Use to measure where time is spent and to confirm what status users really get.
```bash
curl -s -o /dev/null -w "code=%{http_code} dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n" https://example.com/
# Bypass DNS and test one backend directly (set the Host header):
curl -sv --resolve app.example.com:443:203.0.113.10 https://app.example.com/health -o /dev/null
# Careful: -v prints request headers including Authorization. Never paste that output.
```

**Predict first.** What does <code>-w</code> in curl print? <details><summary>Check your prediction</summary>A custom format with timing fields. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Time DNS.
2. Connect.
3. TLS.
4. Total.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -s -o /dev/null -w '%{time____}' https://example.com
```
<details><summary>Check the blanks</summary><code>total</code></details>

### Services and logs with systemd
Use on any Ubuntu server for a failing service.
```bash
systemctl status nginx --no-pager          # state, last log lines, exit code
journalctl -u nginx --since "30 min ago" --no-pager   # logs for one unit
journalctl -u nginx -f                     # follow live
journalctl -p err -b                       # all errors since this boot
sudo nginx -t                              # validate config BEFORE reload
sudo systemctl reload nginx                # apply config without dropping connections
systemctl cat myapp.service                # see the unit file actually in use
```

**Predict first.** Which command shows a failing unit's state? <details><summary>Check your prediction</summary><code>systemctl status NAME</code>. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Status.
2. Journal.
3. Restart.
4. Enable.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
systemctl ___ nginx
```
<details><summary>Check the blanks</summary><code>status</code></details>

### Docker triage
Use for a container that restarts, hangs or misbehaves.
```bash
docker ps -a --filter status=exited       # confirm the dead container exists
docker logs --tail 200 -f myapp           # recent logs, follow
docker inspect --format '{{.State.ExitCode}} {{.State.Error}}' myapp
docker exec -it myapp sh -c 'env | sort'  # use sh, minimal images often lack bash
docker stats --no-stream                  # CPU and memory per container
docker compose ps                         # health column shows healthy or unhealthy
docker compose logs --tail 100 api        # logs of one service in a stack
docker history myimage:tag                # which layer made an image huge
```

**Predict first.** What does <code>docker inspect</code> add? <details><summary>Check your prediction</summary>Full config and state including exit code. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. ps.
2. logs.
3. inspect.
4. stats.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ api
```
<details><summary>Check the blanks</summary><code>inspect</code></details>

### Kubernetes triage in the right order
Use when a pod is not Ready, restarting, or the app returns 503.
```bash
kubectl get pods -o wide -n prod                      # status, restarts, which node
kubectl describe pod mypod -n prod                    # read the Events section FIRST
kubectl logs mypod -n prod --tail 100                 # current container
kubectl logs mypod -n prod --previous                 # the crashed instance (CrashLoopBackOff)
kubectl get events -n prod --sort-by=.lastTimestamp   # cluster events, newest last
kubectl get svc,endpointslices -n prod                # empty endpoints = selector or readiness problem
kubectl describe ingress myingress -n prod            # backend and rules
kubectl top pods -n prod --sort-by=memory             # needs metrics-server (minikube addons enable metrics-server)
kubectl exec -it mypod -n prod -- sh                  # look from inside
kubectl debug -it mypod -n prod --image=busybox:1.36 --target=app   # ephemeral debug container
```

**Predict first.** What order do you check a pod? <details><summary>Check your prediction</summary>get, describe, logs, then deeper. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. get pods.
2. describe.
3. logs.
4. exec.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ pod web-1
```
<details><summary>Check the blanks</summary><code>describe</code></details>

### Mitigate fast: roll back and scale
Use when a recent release is the suspect and users are hurting. Roll back first, investigate second.
```bash
kubectl rollout history deployment/web -n prod        # list revisions
kubectl rollout undo deployment/web -n prod           # back to the previous revision
kubectl rollout status deployment/web -n prod         # wait until it is healthy
kubectl scale deployment/web -n prod --replicas=5     # buy time if it is a load problem
kubectl rollout restart deployment/web -n prod        # rolling restart, one pod at a time
# Compose: deploy a known-good tag instead of rebuilding on the server
IMAGE_TAG=1.4.2 docker compose up -d
```

**Predict first.** Why roll back before debugging? <details><summary>Check your prediction</summary>It restores service first. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. See rollout.
2. Undo.
3. Verify.
4. Then investigate.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl rollout ___ deployment/web
```
<details><summary>Check the blanks</summary><code>undo</code></details>

### Reproduce three classic incidents on minikube
Practise for real before it is real. Use `minikube start --driver=docker`.
```yaml
# oom.yaml: memory limit lower than what the process allocates -> OOMKilled
apiVersion: v1
kind: Pod
metadata: { name: oom-demo }
spec:
  containers:
  - name: stress
    image: polinux/stress
    command: ["stress"]
    args: ["--vm", "1", "--vm-bytes", "100M", "--vm-hang", "1"]
    resources:
      limits: { memory: "50Mi" }
---
# crash.yaml: exits with an error immediately -> CrashLoopBackOff
apiVersion: v1
kind: Pod
metadata: { name: crash-demo }
spec:
  containers:
  - name: app
    image: busybox:1.36
    command: ["sh", "-c", "echo 'missing DB_URL' >&2; exit 1"]
```
```bash
kubectl apply -f oom.yaml -f crash.yaml
kubectl get pods -w                                   # watch statuses change
kubectl describe pod oom-demo | grep -A3 'Last State' # Reason: OOMKilled, exit 137
kubectl logs crash-demo --previous                    # shows the "missing DB_URL" message
```

**Predict first.** Why practise on minikube? <details><summary>Check your prediction</summary>You learn failure signatures safely. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Start.
2. Break.
3. Observe.
4. Fix.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
minikube ___
```
<details><summary>Check the blanks</summary><code>start</code></details>

### Define an SLI and SLO in PromQL
Use when you have a counter of requests labelled by status code (Prometheus client libraries expose one).
```promql
# SLI: fraction of good requests over 5 minutes (non-5xx)
sum(rate(http_requests_total{job="api", code!~"5.."}[5m]))
  /
sum(rate(http_requests_total{job="api"}[5m]))

# Error ratio (bad over total) - easier to alert on
sum(rate(http_requests_total{job="api", code=~"5.."}[5m]))
  /
sum(rate(http_requests_total{job="api"}[5m]))

# p99 latency from a histogram
histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket{job="api"}[5m])))

# Is a target even up? 1 = yes, 0 = no
up{job="api"}
```

**Predict first.** What does the SLI ratio compute? <details><summary>Check your prediction</summary>Good requests over total requests. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Count good.
2. Count total.
3. Divide.
4. Compare to target.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
sum(rate(http_requests_total{code!~"5.."}[5m])) / sum(rate(http_requests_total[5m]))
```
<details><summary>Check the blanks</summary><code>rate</code></details>

### Alert rules: symptom, burn rate, saturation
Use in a Prometheus rules file. A burn rate of 14.4 consumes 2 percent of a 30-day budget in one hour; this is the standard "page now" threshold for a 99.9 percent SLO.
```yaml
groups:
- name: api-slo
  rules:
  - alert: APIErrorBudgetFastBurn
    # error ratio above 14.4x the allowed 0.1% on BOTH a long and a short window
    expr: |
      (sum(rate(http_requests_total{job="api",code=~"5.."}[1h])) / sum(rate(http_requests_total{job="api"}[1h])) > (14.4 * 0.001))
      and
      (sum(rate(http_requests_total{job="api",code=~"5.."}[5m])) / sum(rate(http_requests_total{job="api"}[5m])) > (14.4 * 0.001))
    for: 2m
    labels: { severity: page }
    annotations:
      summary: "API is burning its error budget fast"
      runbook_url: "https://wiki.example.com/runbooks/api-5xx"   # every page links to a runbook
  - alert: DiskSpaceLow
    expr: (node_filesystem_avail_bytes{fstype!~"tmpfs|overlay"} / node_filesystem_size_bytes) < 0.10
    for: 10m
    labels: { severity: ticket }
    annotations: { summary: "Less than 10% disk free on {{ $labels.instance }}" }
  - alert: TargetDown
    expr: up == 0
    for: 3m
    labels: { severity: page }
    annotations: { summary: "{{ $labels.job }} on {{ $labels.instance }} is down" }
```

**Predict first.** What does burn rate 14.4 mean? <details><summary>Check your prediction</summary>The budget runs out about 14 times faster than allowed, using 2 percent of a 30-day budget in one hour. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Compute rate.
2. Compare to factor.
3. Add for.
4. Page.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
expr: error_ratio > 14.4 * ___
```
<details><summary>Check the blanks</summary><code>0.001</code> (the allowed error ratio for 99.9 percent)</details>

### Alertmanager routing: page versus ticket
Use to send urgent alerts to a human and the rest to a quieter channel, repeating critical ones until acknowledged.
```yaml
route:
  receiver: team-chat                 # default: low urgency
  group_by: [alertname, instance]     # one notification for many similar alerts
  routes:
  - matchers: [ severity="page" ]
    receiver: oncall-pager
    repeat_interval: 15m              # keep nagging until acknowledged
  - matchers: [ severity="ticket" ]
    receiver: team-chat
    repeat_interval: 4h
receivers:
- name: oncall-pager
  webhook_configs: [ { url: "http://pager.internal/hook" } ]   # keep the URL secret in real use
- name: team-chat
  webhook_configs: [ { url: "http://chat.internal/hook" } ]
```

**Predict first.** What goes to a ticket, not a page? <details><summary>Check your prediction</summary>Non-urgent alerts. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Route by severity.
2. Page critical.
3. Ticket warning.
4. Group.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
match:
  severity: ___
```
<details><summary>Check the blanks</summary><code>critical</code> (to the pager receiver)</details>

### Docker Compose that recovers by itself
Use for a single-VM production stack: health-gated startup, restart policy, limits and log caps.
```yaml
x-logging: &logging
  driver: json-file
  options: { max-size: "20m", max-file: "5" }   # default json-file has NO size cap
services:
  db:
    image: postgres:16
    restart: unless-stopped
    environment: { POSTGRES_PASSWORD_FILE: /run/secrets/pg_pw }
    secrets: [pg_pw]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 10
    logging: *logging
  api:
    image: registry.example.com/api:1.4.2       # pinned tag, not :latest
    restart: unless-stopped
    depends_on:
      db: { condition: service_healthy }        # wait for healthy, not just started
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 10s
    deploy: { resources: { limits: { cpus: "1.0", memory: 1g } } }   # one OOM kill, not a dead host
    logging: *logging
secrets:
  pg_pw: { file: ./secrets/pg_pw.txt }          # chmod 600, in .gitignore
```

**Predict first.** What two layers make recovery work? <details><summary>Check your prediction</summary>A restart policy and health-gated start order. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Healthcheck.
2. depends_on healthy.
3. restart.
4. Test.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
restart: ___
```
<details><summary>Check the blanks</summary><code>unless-stopped</code></details>

### systemd unit to bring the stack back after reboot
Use together with restart policies. Verify with an actual reboot.
```ini
# /etc/systemd/system/myapp.service
[Unit]
Description=myapp compose stack
Requires=docker.service
After=docker.service network-online.target

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/myapp
ExecStart=/usr/bin/docker compose up -d
ExecStop=/usr/bin/docker compose down

[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl daemon-reload && sudo systemctl enable --now myapp.service
sudo reboot            # then, without touching anything:
docker compose ps      # everything should be back and healthy
```

**Predict first.** Why verify with a real reboot? <details><summary>Check your prediction</summary>Only a reboot proves the stack returns. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Write unit.
2. Enable.
3. Reboot.
4. Check.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo systemctl ___ stack.service
```
<details><summary>Check the blanks</summary><code>enable</code></details>

### Capture packets safely
Use when logs cannot explain network behaviour. Captures may hold credentials, so limit and protect them.
```bash
sudo tcpdump -n -i any port 53 -c 20                  # watch 20 DNS packets, no name lookups
sudo tcpdump -n -i eth0 host 203.0.113.10 and port 443 -w /tmp/cap.pcap -C 10 -W 5  # ring buffer: 5 files of 10 MB
tcpdump -n -r /tmp/cap.pcap | head                    # replay a saved capture
chmod 600 /tmp/cap.pcap && shred -u /tmp/cap.pcap     # treat as sensitive; delete when done
```

**Predict first.** Why must captures be handled carefully? <details><summary>Check your prediction</summary>They may contain passwords and personal data. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Pick interface.
2. Filter.
3. Limit size.
4. Store safely.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo tcpdump -i eth0 -c 100 port ___
```
<details><summary>Check the blanks</summary><code>443</code> (or the port you investigate)</details>

### Error budget arithmetic
Use to translate an SLO into minutes and to see how much of the budget an incident burned.
```python
# budget.py - run: python3 budget.py
def budget_minutes(slo: float, days: int = 30) -> float:
    return (1 - slo) * days * 24 * 60

for slo in (0.99, 0.999, 0.9995, 0.9999):
    print(f"SLO {slo*100:.2f}% over 30d -> {budget_minutes(slo):7.1f} min allowed down")

incident_min = 25                      # outage length
used = incident_min / budget_minutes(0.999)
print(f"A {incident_min} min outage used {used*100:.0f}% of a 99.9% monthly budget")
```

**Predict first.** How many minutes in a 99.9 percent 30-day budget? <details><summary>Check your prediction</summary>About 43. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Minutes in 30 days.
2. Times 0.001.
3. Subtract downtime.
4. Remaining.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
30*24*60*___
```
<details><summary>Check the blanks</summary><code>0.001</code> (43.2 minutes)</details>

### Postmortem template
Use after every Sev 1 or 2, within a few days, once people have cooled down.
```markdown
# Postmortem: <short title> (<date>)
**Status:** draft | reviewed | actions tracked   **Severity:** Sev 2   **Owner:** <name>
**Impact**
Who was affected, for how long, how many failed requests, budget burned.
**Timeline (UTC, from logs and chat, not memory)**
- 09:02 Deploy 1.4.3 started  - 09:07 5xx alert fired  - 09:12 rollback  - 09:15 recovered
**Root cause and contributing factors**
Plain description. Several factors are normal. No names, no blame.
**Detection and response**
How did we find out? What slowed us down? What helped?
**What went well / badly / where we got lucky**
**Action items (each with an owner, a due date, and a ticket)**
- [ ] Add readiness probe to /health  - owner: ...  - due: ...
- [ ] Add alert on queue depth        - owner: ...  - due: ...
```

**Predict first.** Who writes a postmortem and when? <details><summary>Check your prediction</summary>The team, within days, once people have rested. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Summary.
2. Timeline.
3. Causes.
4. Actions.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Action | Owner | ___
```
<details><summary>Check the blanks</summary><code>Due date</code></details>

### Debug a failing pipeline without leaking secrets
Use when a CI deploy fails with little output. Do not "just add curl -v and upload the log".
```yaml
# .github/workflows/deploy.yml (safe debugging)
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: prod                  # secrets scoped to this environment
    steps:
      - uses: actions/checkout@v4
      - name: Deploy
        env:
          API_TOKEN: ${{ secrets.API_TOKEN }}
        run: |
          set -euo pipefail
          # --silent hides progress, --fail turns HTTP errors into a non-zero exit,
          # --show-error prints a short error message. No -v: it prints Authorization headers.
          curl --silent --show-error --fail -H "Authorization: Bearer $API_TOKEN" \
            -X POST https://api.example.com/deploy
      # Do NOT upload raw debug logs as artifacts: artifacts persist and are readable by
      # anyone with repo access, and secret masking does not clean files.
```

**Predict first.** Why not just add a debug curl? <details><summary>Check your prediction</summary>It could print secrets into logs. Not run here: needs a live host or cluster.</details>

**Trace it.**
1. Read logs.
2. Reproduce locally.
3. Mask secrets.
4. Fix.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
echo "::add-___::$SECRET"
```
<details><summary>Check the blanks</summary><code>mask</code></details>

### A chaos experiment with an abort rule
Kill replicas one at a time against a service that needs 100 units of capacity, and abort below 90% success. Save it as `chaos_experiment.py`.
```python
"""A chaos experiment: hypothesis, small blast radius, and an abort condition."""
def success_rate(replicas_up, total=3, per_replica_capacity=60, load=100):
    capacity = replicas_up * per_replica_capacity
    return min(1.0, capacity / load)


def experiment(kill, abort_below=0.9, hypothesis=0.99):
    steady = success_rate(3)
    up = 3 - kill
    observed = success_rate(up)
    if observed < abort_below:
        return f"ABORT: success {observed:.0%} fell below {abort_below:.0%}, restore replicas", steady
    verdict = "hypothesis held" if observed >= hypothesis else "hypothesis failed (degraded)"
    return f"{verdict}: success {observed:.0%} with {kill} replica(s) down", steady


for kill in (0, 1, 2):
    print(f"kill {kill}:", experiment(kill)[0])

assert experiment(0)[1] == 1.0
assert experiment(1)[0].startswith("hypothesis held")
assert experiment(2)[0].startswith("ABORT")
```

**Predict first.** What happens with 0, 1 and 2 replicas killed? <details><summary>Check your prediction</summary>With 0 or 1 down the hypothesis holds (100% success, because two replicas still give 120 capacity for a load of 100). With 2 down success drops to 60%, below the 90% abort line, so the experiment aborts and replicas are restored. Run it to confirm.</details>

**Trace it.**
1. `success_rate` is capacity divided by load, capped at 1.
2. Three replicas give 100%, which is the steady state.
3. One replica down leaves 120 capacity, still 100%, so the hypothesis holds.
4. Two down leaves 60 capacity, so the abort rule triggers.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if observed < ___: return "ABORT"
```
<details><summary>Check the blanks</summary><code>abort_below</code></details>

### A backlog with and without a retry loop
A short spike hits a queue. Compare no retries, naive retries, and retries with an autoscaler. Save it as `feedback_loops.py`.
```python
"""Stock and flow: a request backlog with a retry loop (reinforcing) and a backoff plus autoscaler (balancing)."""
def simulate(retries, autoscale, ticks=10):
    backlog, workers, history = 0, 5, []
    for t in range(ticks):
        arrivals = 100 + (60 if t == 2 else 0)  # a short spike at tick 2
        served = workers * 22
        failed_waiting = max(0, backlog + arrivals - served)
        retry_flow = int(failed_waiting * 0.5) if retries else 0  # clients re-send half of what they wait on
        backlog = failed_waiting + retry_flow
        if autoscale and backlog > 100:
            workers += 2
        history.append(backlog)
    return history


storm = simulate(retries=True, autoscale=False)
calm = simulate(retries=False, autoscale=False)
healed = simulate(retries=True, autoscale=True)
print("naive retries, no scaling:", storm)
print("no retries:               ", calm)
print("retries + autoscaler:     ", healed)

assert calm[-1] == 0 and storm[-1] > storm[4] > 0
assert healed[-1] == 0 and max(healed) < max(storm)
```

**Predict first.** Does the backlog recover in the naive-retry case? What changes when an autoscaler is added? <details><summary>Check your prediction</summary>With naive retries the backlog keeps growing (ending at 787), while without retries it drains back to 0 in a few ticks. With the autoscaler the same retries still cause a larger bump (peaking at 130) but the backlog falls back to 0. Run it to confirm.</details>

**Trace it.**
1. Arrivals are 100 per tick, with a spike of 160 at tick 2; each worker serves 22.
2. Without retries, the spike leaves 50 waiting and it drains 10 per tick.
3. With retries, half of the waiting requests are sent again, so the backlog multiplies by about 1.5 each tick and diverges.
4. The autoscaler adds two workers when the backlog passes 100, which makes the drain faster than the growth.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if autoscale and backlog > ___: workers += 2
```
<details><summary>Check the blanks</summary><code>100</code></details>

## Try it
### Lab 1: Read a sick Linux box
Goal: tell CPU-bound, RAM-bound and I/O-bound apart from top and vmstat alone.
1. Install tools: `sudo apt install -y stress-ng sysstat iotop`.
2. CPU case: run `stress-ng --cpu 4 --timeout 120s &` then `uptime` and `top -b -n 1 | head -5`. Note `us` and the load average versus `nproc`.
3. I/O case: `dd if=/dev/zero of=/tmp/big bs=1M count=3000 oflag=direct` in one terminal, `vmstat 2 5` and `iostat -xz 2 3` in another. Note `wa`.
4. Memory case: `stress-ng --vm 1 --vm-bytes 80% --timeout 60s`, then `free -h` and `sudo dmesg -T | tail`.
5. Delete `/tmp/big` when done.
**Verify:** during step 2 `vmstat 2 3` shows `us` high and `wa` near 0; during step 3 it shows `wa` clearly above 0 and `iostat` shows the disk busy; you can state which category each case was without being told.

### Lab 2: Disk-full and inode drills on a loop device
Goal: reproduce "No space left on device" three different ways without risking your real disk.
1. `fallocate -l 100M /tmp/d.img && mkfs.ext4 -q /tmp/d.img && sudo mkdir -p /mnt/t && sudo mount -o loop /tmp/d.img /mnt/t`.
2. Fill space: `sudo dd if=/dev/zero of=/mnt/t/fill bs=1M count=200` (it stops with an error). Run `df -h /mnt/t` and find the file with `sudo du -xh /mnt/t | sort -rh | head`.
3. Deleted-but-open: `sudo rm /mnt/t/fill`, then start `sudo sh -c 'exec 3>/mnt/t/hold; dd if=/dev/zero bs=1M count=50 >&3; sleep 300' &`, `sudo rm /mnt/t/hold`, and compare `df -h /mnt/t` with `du -sh /mnt/t`. Find it with `sudo lsof +L1`, then kill that process.
4. Inodes: unmount, recreate with `mkfs.ext4 -q -N 200 -F /tmp/d.img`, mount, and run `for i in $(seq 1 300); do sudo touch /mnt/t/f$i || break; done`. Compare `df -h` and `df -i`.
5. Clean up: `sudo umount /mnt/t && rm /tmp/d.img`.
**Verify:** in step 3 `df` shows space used while `du` shows almost none and `lsof +L1` lists the deleted file; in step 4 `df -i /mnt/t` shows 100% IUse% while `df -h` still shows free blocks.

### Lab 3: Kubernetes incident runbook on minikube
Goal: reproduce OOMKilled, CrashLoopBackOff and a 503 caused by an empty Service, then write a one-page runbook for each.
1. `minikube start --driver=docker` and `kubectl get nodes`.
2. Apply the `oom.yaml` and `crash.yaml` from the examples. Diagnose with `describe`, `logs --previous` and `get events --sort-by=.lastTimestamp`. Fix by raising the memory limit to 200Mi and by giving the crash pod a working command.
3. Create a 503: `kubectl create deployment web --image=nginx:1.27` and `kubectl expose deployment web --port=80 --selector=app=wrong`. Run `kubectl get endpointslices` and see no endpoints. Fix with `kubectl patch svc web -p '{"spec":{"selector":{"app":"web"}}}'`.
4. Roll out a bad release on purpose: `kubectl set image deployment/web nginx=nginx:does-not-exist`, watch `kubectl rollout status deployment/web --timeout=60s`, then `kubectl rollout undo deployment/web`.
5. For each of the four, write a page: likely causes, diagnostic commands, resolution, prevention.
**Verify:** `kubectl get pods` shows all pods Running; `kubectl get endpointslices -l kubernetes.io/service-name=web` lists an address; `kubectl rollout history deployment/web` shows the revision you rolled back to; you have four runbook pages.

### Lab 4: SLO, burn-rate alert and a fire drill
Goal: measure an SLI, alert on budget burn, and run a timed incident with a postmortem.
1. Run a tiny service and Prometheus with Docker: use any app exposing `http_requests_total` (the Prometheus client library for Python gives you this) and a `prometheus.yml` scraping it every 5 seconds. Start Prometheus with `docker run -d -p 9090:9090 -v $PWD/prometheus.yml:/etc/prometheus/prometheus.yml -v $PWD/rules.yml:/etc/prometheus/rules.yml prom/prometheus`.
2. Add the burn-rate rule from the examples to `rules.yml` and reference it under `rule_files:` in `prometheus.yml`.
3. Generate good traffic with `while true; do curl -s localhost:8000/ >/dev/null; sleep 0.2; done`, then make the app return 500 for a minute (an environment variable or a debug endpoint you add).
4. Run the drill with a timer: one person (or you, wearing three hats) acts as commander, writes the timeline, mitigates by restoring the app, and verifies in the Prometheus graph that the error ratio returns to normal.
5. Fill in the postmortem template and compute the budget burned with `budget.py`.
**Verify:** `http://localhost:9090/alerts` shows `APIErrorBudgetFastBurn` going Pending then Firing during the fault and returning to Inactive after recovery; your postmortem has a timeline, a root cause, and at least two owned action items.

### Lab 5: Take one app through the whole pipeline, then break it
Goal: connect SRE to the running project (one app through build, ship, monitor, recover).
1. Take your project app (for example the bakery or contributions app, or any small API with a `/health` endpoint). Containerise it with a multi-stage Dockerfile and a `.dockerignore`.
2. Write a Compose file like the example: pinned tag, healthchecks, `service_healthy`, resource limits, log caps, secrets from a file. Put the systemd unit in place.
3. Add Prometheus and Grafana as a separate overlay file, with the three alerts (target down, fast burn, disk low) and a runbook note linked in each alert annotation.
4. Add a CI job that builds, scans with `trivy image`, and pushes a tagged image. Deploy by tag only.
5. Break it on purpose, one at a time: stop the database, fill the disk on a loop mount, deploy a bad tag, kill the container. For each, follow the method, write the timeline and a short postmortem.
6. Do the reboot test and restore a backup into a throwaway database.
**Verify:** `sudo reboot` followed by `docker compose ps` shows all services healthy without manual action; stopping the database makes `TargetDown` fire within the alert delay and `docker compose start db` clears it; `trivy image` runs in CI; you have at least four postmortems saved in the repo.

## Common mistakes
- **Problem returns a week after "fixing" it** — someone rebooted and the evidence was lost → capture `top`, `dmesg`, logs and `describe` output first, then find and fix the cause.
- **Pod is Running but the app returns 503** — Running is not Ready; the readiness probe fails or the Service selector or `targetPort` is wrong → `kubectl get endpointslices`, `describe ingress`, `logs`, and trace Ingress to Service to Pod.
- **`kubectl logs` of a CrashLoopBackOff pod shows nothing useful** — you are reading the new container, not the one that crashed → add `--previous`, then read `describe` Events.
- **`df` says 100 percent but `du -sh /*` adds up to much less** — a deleted file is still held open, or reserved blocks, or a mount hides files → `sudo lsof +L1` and restart that process; check `tune2fs -l`, `docker system df`, and the journal size.
- **"No space left on device" while `df -h` shows free space** — inodes are exhausted by millions of small files → `df -i`, find the directory with the most files, clean up, and alert on inode usage.
- **Deleting a huge log that a process still writes** — the space is not freed because the process holds the file → truncate with `truncate -s 0` or restart the service, and configure logrotate with compression.
- **Docker host fills with logs after weeks** — the default json-file driver has no size cap, and file logs (for example Caddy) bypass it → set `max-size` and `max-file` in the logging config or `/etc/docker/daemon.json`, and add host logrotate for file logs.
- **Server looks out of memory because "free" is tiny** — Linux uses idle RAM as file cache → read `available` in `free -h`; worry only when available is low and swap is busy.
- **Network tools hang or take 30 seconds per line** — they are doing reverse DNS lookups on a broken resolver → use `-n` on ping, traceroute, ss, tcpdump, and test DNS separately with `dig`.
- **Service works on the host but not from another machine** — it is bound to 127.0.0.1, or a firewall policy is DROP → check `ss -tlnp` for the bind address and `sudo ufw status` or the iptables chain policy.
- **Ping fails but the service is fine** — ICMP is blocked, so ping is a bad test → test the actual TCP port with `nc -vz host port` or `curl`.
- **Config edit followed by an outage at the next restart** — the config was never validated → run `nginx -t` (or the tool's check command) before every reload.
- **Alert storm and everyone mutes the channel** — alerts fire on causes (one pod restarted) instead of symptoms, with no tuning → alert on SLO burn and saturation, route by severity, review each alert after it fires.
- **Two engineers "fix" at the same time and make it worse** — no commander, no announcements → one commander, announce every action before taking it, one change at a time, record a timeline.
- **Rollback mid-incident bricks something else** — the team assumed the cause without evidence → build a timeline of changes from the change system, state a hypothesis with facts, then act.
- **Startup race: "connection refused" on a fresh deploy** — plain `depends_on` only waits for the container to start → add a healthcheck and `depends_on` with `condition: service_healthy`.
- **Postmortem becomes a blame session, then facts are hidden** — people fear punishment → keep it blameless, focus on how the system allowed the error, and give action items owners and dates.
- **Backups exist but restore fails** — a backup never restored is not a backup, or it lives on the same host that died → run monthly restore drills into a test database and ship copies off-site.

## Security notes
- Security controls most often fail during outages, not in calm periods. Rushed "temporary" shortcuts (open ports, verbose logs, shared admin accounts) become permanent unless tracked and reverted. Add "revert emergency changes" to the incident checklist.
- Never paste tokens, passwords, or `curl -v` output (it prints the Authorization header) into chat, tickets, CI logs, or artifacts. CI artifacts persist and are readable by anyone with repo access; masking hides only exact secret strings in logs, not file contents.
- If a secret leaks: revoke and rotate immediately, delete the artifact or message, review usage logs for misuse, issue a narrower replacement, then record it in the postmortem.
- Prefer short-lived credentials (OIDC from CI to the cloud) and environment-scoped secrets over long-lived tokens. Give each service only the credentials it needs; keep per-service env files so they do not get merged "for convenience".
- Break-glass access: have a documented, logged, time-limited emergency path (for example a separate admin account with audit logging) instead of sharing root. Record terminal sessions or use audit logs when experts touch production.
- Keep temporary fixes reviewable: a quick-fix Kubernetes RBAC binding or cluster-admin grant left in place after an incident is a standing hole. Audit bindings regularly and give emergency grants an expiry.
- Host the incident chat on a system you control; incidents involve sensitive data, and the chat is your backup evidence. Keep an out-of-band backup channel.
- Packet captures and core dumps can contain credentials. Limit capture size and duration, store them with `chmod 600`, and delete them when finished.
- Restrict diagnostic endpoints (`/server-status`, `/nginx_status`, Prometheus on 9090, Grafana on 3000) to localhost, VPN, or an SSH tunnel. Never publish database ports "just to debug"; use `ssh -L` or `docker compose exec`.
- Do not mount the Docker socket into CI agents for convenience; it is equivalent to root on the host. Use dedicated agents, rootless Docker, or a daemonless builder.
- Harden the host once, before containers: non-root deploy user, default-deny firewall allowing only SSH, 80 and 443, key-only SSH (install your key before disabling passwords), fail2ban, unattended security upgrades, log rotation.
- Incident response phases to know: preparation, identification, containment, eradication, recovery, lessons learned. In a suspected compromise preserve evidence (logs, disk or memory snapshots) before wiping, and contain by isolating the host or network rather than deleting.
- Do not block all ICMP: it adds little security and breaks diagnostics. Allow the needed types.
- Test restores and treat backups as sensitive data: encrypt off-site copies (for example restic or rclone crypt).

## Interview questions
**Q:** What is the difference between an SLI, an SLO and an SLA?
**A:** The SLI is the measured signal (good requests over total). The SLO is the internal target for it over a window, such as 99.9 percent over 30 days. The SLA is the customer contract with penalties, usually looser than the SLO.

**Q:** What is an error budget and how is it used?
**A:** It is 100 percent minus the SLO, the amount of unreliability you may spend. If budget remains you ship features; if it is exhausted you pause risky changes and invest in reliability.

**Q:** What are the four golden signals?
**A:** Latency, traffic, errors and saturation. Between them they describe the health of almost any user-facing service.

**Q:** What is the difference between an incident and a problem?
**A:** An incident is an interruption you must restore quickly, even with a workaround. A problem is the underlying cause of one or more incidents, handled to prevent recurrence.

**Q:** An alert fires at 3 a.m. Walk me through your first ten minutes.
**A:** Acknowledge, check impact and severity, and ask what changed recently. Mitigate first (roll back, scale, fail over) if users are hurt, while capturing evidence and keeping a timeline in the incident chat. Then diagnose, verify recovery with the same metric, and schedule a postmortem.

**Q:** Why is rebooting a bad first move?
**A:** It destroys the evidence such as memory state, processes and logs in memory, so you never learn the cause and the problem returns. Capture data first and reboot only as a last resort.

**Q:** What does load average mean and is a load of 4 high?
**A:** It is the average count of processes running, waiting for CPU, or in uninterruptible I/O wait over 1, 5 and 15 minutes. It is not normalised by cores: 4 is fully busy on 4 cores but heavy queueing on 1 core.

**Q:** How do you tell CPU-bound from I/O-bound from memory-bound?
**A:** In top or vmstat, high `wa` points to I/O or swap; low `wa` and low idle with high `us` is CPU; low available memory with heavy swap in and out is RAM. Confirm with iostat, iotop and the OOM messages in dmesg.

**Q:** `free` shows almost no free memory. Is the server out of RAM?
**A:** Usually not, because Linux uses spare RAM for the file cache. Look at the `available` column and swap activity.

**Q:** `df` shows 100 percent but `du` does not add up. Why?
**A:** A deleted file may still be held open by a process (`lsof +L1`), or reserved blocks, or a mount hides files, or container data and journals are elsewhere. Restart the holder or truncate in place.

**Q:** You get "No space left on device" but `df -h` shows free space.
**A:** You probably ran out of inodes. Confirm with `df -i`, find the directory with huge numbers of small files, and clean up.

**Q:** A pod is Running but users get 503. What do you check?
**A:** Running is not Ready. Check readiness probe results, `kubectl get endpointslices` (empty means a selector or readiness problem), the Service `targetPort`, the Ingress rules, and the pod logs, tracing Ingress to Service to Pod.

**Q:** A pod is in CrashLoopBackOff. What do you do?
**A:** Read `kubectl describe pod` Events and `kubectl logs --previous` to see why the last instance died. Fix config or the probe, or roll back with `kubectl rollout undo`.

**Q:** How do you confirm a container was OOM killed?
**A:** `kubectl describe pod` shows `Reason: OOMKilled` with exit code 137, and `dmesg` shows "Killed process". Raise the limit if the use is legitimate, or profile for a leak if memory climbs steadily.

**Q:** Server A cannot reach server B. How do you troubleshoot?
**A:** Test from another client, then work up the ladder: link, IP, gateway, DNS, route, remote port, and on the remote host listening address and firewall. Closed means nothing is listening; filtered means a firewall drops packets.

**Q:** Why use burn-rate alerts instead of "error rate above 1 percent"?
**A:** A burn rate says how fast you are spending the budget relative to the SLO, so it pages for fast burns and tickets for slow ones. Using a long and a short window together reduces noise and resets quickly after recovery.

**Q:** What makes a good postmortem?
**A:** It is blameless, based on a timeline from logs, identifies root and contributing causes, and ends with action items that have owners and dates. It is held after people have calmed down and is shared so others learn.

**Q:** Why have both a Docker restart policy and a systemd unit?
**A:** The restart policy recovers a crashed container but does not by itself guarantee the stack returns in order after a host reboot. The systemd unit brings the whole stack up after a reboot, and using only systemd would restart everything for a single crash.

**Q:** What is toil and how do SRE teams handle it?
**A:** Toil is manual, repetitive, automatable work that grows with the service. SRE caps it, automates the most frequent items, and turns one-off fixes into runbooks and then scripts.

**Q:** Why can a debugging step in CI become a security incident?
**A:** A verbose command such as `curl -v` prints Authorization headers, and uploading the log as an artifact makes the token readable to anyone with repo access. Use quiet fail-fast flags, avoid uploading raw logs, and rotate any exposed token.

## Quiz
### A service has a 99.9 percent SLO over 30 days. Roughly how much downtime does the error budget allow?
- [ ] About 7 hours
- [x] About 43 minutes
- [ ] About 4 minutes
- [ ] About 5 hours
> 0.1 percent of 43,200 minutes in 30 days is about 43 minutes.

### Which signal set are the four golden signals?
- [ ] CPU, memory, disk, network
- [ ] Uptime, downtime, MTTR, MTBF
- [x] Latency, traffic, errors, saturation
- [ ] Logs, metrics, traces, events
> The four golden signals describe user-facing service health: latency, traffic, errors and saturation.

### `df -h` shows 100 percent used, but `du` totals are far smaller. What is the most likely cause to check first?
- [ ] The CPU is overloaded
- [ ] DNS is broken
- [ ] The swap file is too small
- [x] A deleted file is still held open by a running process
> `sudo lsof +L1` lists deleted files still held open, which consume space that `du` cannot see.

### A pod shows CrashLoopBackOff and `kubectl logs` is empty. What is the right next command?
- [ ] `kubectl delete pod` and hope it is fixed
- [ ] `kubectl scale --replicas=0`
- [ ] `kubectl top nodes`
- [x] `kubectl logs --previous`
> The current container has just started; the previous crashed instance holds the useful log lines.

### What should you do first when a new release is clearly causing user-facing errors?
- [x] Mitigate by rolling back, while keeping evidence and a timeline
- [ ] Spend an hour finding the root cause before touching anything
- [ ] Reboot every server
- [ ] Disable all alerts so the noise stops
> Restoring service comes first, and rollback is the fastest safe mitigation, with root cause analysis afterwards.

### Linux shows a load average of 4.0 on a machine with 1 CPU core. What does this mean?
- [ ] Nothing, load average of 4 is always normal
- [ ] The machine has 4 idle cores
- [x] On average about three processes are waiting while one runs
- [ ] Memory usage is 400 percent
> Load average is not divided by core count, so 4 on one core means a queue of waiting work.

### Which statement best describes a blameless postmortem?
- [ ] It names the person who caused the outage so they can be coached
- [ ] It is held during the incident to save time
- [x] It asks how the system allowed the failure and ends with owned action items
- [ ] It stops at "rebooted and it went away"
> Blameless reviews focus on system causes and follow-up actions, which encourages people to share facts.

### Why does a burn-rate alert often use both a 1-hour and a 5-minute window?
- [ ] Prometheus only supports two windows
- [ ] To double the number of pages
- [ ] Because SLOs are always measured in hours
- [x] The long window confirms it is significant, and the short window makes the alert clear quickly after recovery
> Combining windows reduces false pages and avoids alerts staying active long after the problem ended.

### A service port scan shows the port as "filtered". What does that indicate?
- [ ] The service is listening but crashed
- [ ] The port is open and healthy
- [x] A firewall is silently dropping the packets
- [ ] The DNS record is missing
> Filtered means no reply came back, typically a firewall drop, while closed means a reset came back and nothing is listening.

### Why should you avoid `curl -v` with an Authorization header in CI and then upload the log as an artifact?
- [ ] It makes the pipeline too slow
- [ ] Artifacts are always deleted instantly
- [x] Verbose output prints the token and artifacts persist and are readable by many people
- [ ] curl cannot send headers in GitHub Actions
> The leaked token would be stored in the artifact, and masking does not sanitise uploaded files.

### In Docker Compose, what does `depends_on` with `condition: service_healthy` add compared with plain `depends_on`?
- [ ] It restarts the dependency automatically
- [x] It waits until the dependency's healthcheck passes, not just until the container has started
- [ ] It scales the dependency to three replicas
- [ ] It encrypts traffic between services
> Plain depends_on only orders container start, which causes connection-refused races at boot.

### Recall (Observability): what is an error budget?
- [ ] The cost of servers
- [ ] Number of alerts
- [ ] Disk free
- [x] 100 percent minus the SLO
> It is how much unreliability you may spend.

### Recall (Linux): which tool shows historical CPU use after the fact?
- [ ] ls
- [x] sar
- [ ] mkdir
- [ ] ping
> sysstat records history.

### Recall (Kubernetes): what is the first kubectl step for a failing pod?
- [ ] delete the node
- [x] describe and read events
- [ ] rebuild the image
- [ ] scale to zero
> Events usually name the failure.

### What should be decided before injecting a fault?
- [x] The abort condition and the blast radius
- [ ] Which team to blame
- [ ] The next release date
- [ ] The cloud bill
> You must be able to stop it.

### Why can retries make an outage worse?
- [x] They add load that causes more timeouts, which cause more retries
- [ ] They reduce traffic
- [ ] They fix bugs
- [ ] They lower latency
> It is a reinforcing loop.

### Which is a balancing loop?
- [ ] Clients retrying on timeout
- [x] An autoscaler adding workers when the backlog grows
- [ ] A cache stampede
- [ ] A memory leak
> It pushes back toward the target.

## Cheat sheet
| Command / term | What it does |
|---|---|
| SLI | Measured ratio of good events to total events |
| SLO | Internal reliability target for an SLI over a window |
| SLA | Customer contract with consequences, looser than the SLO |
| Error budget | 100% minus the SLO; the unreliability you may spend |
| Burn rate | How many times faster than allowed you are spending the budget |
| Golden signals | Latency, traffic, errors, saturation |
| `uptime` | Load average over 1, 5, 15 minutes |
| `free -h` | Memory; read the `available` column |
| `vmstat 2 5` | Runnable, swap, I/O wait, CPU split every 2 s |
| `iostat -xz 2` | Per-disk utilisation and latency |
| `sar -u -f /var/log/sysstat/saDD` | Past CPU history (also `-r`, `-b`) |
| `df -h` / `df -i` | Disk space / inode usage |
| `sudo lsof +L1` | Deleted files still held open |
| `dmesg -T \| grep -i oom` | Evidence of the kernel OOM killer |
| `ss -tlnp` | Listening ports and which process owns them |
| `ip -br addr` / `ip route` | Interface addresses / routing table |
| `dig @server name` | Query a specific DNS server |
| `nc -vz host port` | Test a TCP port: refused vs timeout |
| `tcpdump -n -w f.pcap -C 10 -W 5` | Capture packets into a size-limited ring |
| `journalctl -u svc -f` | Follow logs for a systemd unit |
| `nginx -t` | Validate nginx config before reload |
| `docker logs --tail 200 -f c` | Recent container logs, follow |
| `docker stats --no-stream` | CPU and memory per container |
| `kubectl describe pod p` | Read Events: probes, OOMKilled, scheduling |
| `kubectl logs p --previous` | Logs of the crashed container instance |
| `kubectl get endpointslices` | Empty means selector or readiness problem |
| `kubectl rollout undo deploy/x` | Roll back to the previous revision |
| `kubectl get events --sort-by=.lastTimestamp` | Cluster events, newest last |
| Exit code 137 / OOMKilled | Container killed for exceeding its memory limit |
| MTTD / MTTR | Mean time to detect / to recover |
| Postmortem | Blameless write-up with timeline and owned actions |

## Go deeper
- Kyle Rankin, DevOps Troubleshooting: Linux Server Best Practices (Pearson, 2012) — the troubleshooting method, load average, disk, network and DNS decision trees (use `ss`, `ip` and `resolvectl` instead of the older tools it shows).
- Axel DevOps Runbook (Jude's own project runbook, Sep 2026) — a real single-VPS operations runbook: restart layers, healthchecks, alert set, backups and restore drills.
- Gene Kim, Kevin Behr, George Spafford, The Phoenix Project (IT Revolution, 2013) — unplanned work, change control, Sev 1 discipline and the bottleneck idea, told as a story.
- Abhinav Krishna Kaiser, Reinventing ITIL in the Age of DevOps (Apress, 2018) — incident, problem and event management in a DevOps team, and root-cause techniques.
- Julien Vehent, Securing DevOps (Manning, 2018) — incident response phases and cloud incident handling.
- Video: P07 Production Outage Triggered a Security Incident — how an emergency debug step leaked a token through a CI artifact.
- Official docs: https://sre.google/books/ (Google SRE books, free online), https://prometheus.io/docs/, https://kubernetes.io/docs/tasks/debug/, https://docs.docker.com/
