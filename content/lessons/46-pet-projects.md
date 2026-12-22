---
id: pet-projects
title: "Ten Pet Projects on Real Machines"
group: Practice
order: 46
level: intermediate → advanced
time: 30h
summary: Ten small projects that you run on real machines or virtual machines and keep in Git. Each has a goal, a build plan, a way to check it, a stretch goal and an honest note. They turn the course into proof you can show.
clear: true
---
## Overview
A pet project is a small system you build for yourself, end to end, to learn something and to prove it. Reading about Kubernetes is not the same as having a cluster that you built, broke and repaired. This module gives you ten projects that cover the course: a site with TLS, a pipeline, monitoring, a container service, a single-node cluster, a machine built from code, backups, a network lab, your own Git server and a practice incident review.

Each project has the same shape: a **goal**, a **plan** in small steps, a **check** that tells you it works, a **stretch** for when you want more, and an **honest note**, because there is more than one good way to do each. Do them in order, or pick the ones that match the jobs you want. Use two or three cheap virtual machines, a spare laptop or a few Multipass or Vagrant machines. Keep everything in Git with a README. Most of the commands below are templates that you adapt; they are not run for you.

**Where this fits:** ten small projects to run on real machines and keep in Git. [Projects & Capstones](#projects) is the larger capstone, [Real-World AI Projects](#real-world-projects) holds the AI project blueprints, and [Career](#career) shows how to present them.

**You will be able to:**
- Run a pet project with a one-sentence goal and small steps.
- Build ten projects: site, pipeline, monitoring, containers, Kubernetes, IaC, backups, network lab, Git server, incident practice.
- Keep proof and be honest about what each teaches.
- Turn the set into a portfolio.

**Before you start:** You know Linux ([Linux](#linux)), Docker ([Docker](#docker)), Git ([Git](#git)) and CI/CD ([CI/CD](#cicd)).

## Why it matters
**Before:** a learner has a long list of courses and nothing to show.

**After:** the learner has ten repositories with READMEs, diagrams and screenshots, each solving a real problem, and can talk about a decision and a failure in every one.

**Real-world example:** a small team's first DevOps hire is often someone who can say "I run my own Git server, my own monitoring and my own backups, and I have restored from them", because it shows ownership.

## Diagram
```mermaid
flowchart TD
    P1[1 Site and TLS] --> P2[2 Pipeline]
    P2 --> P4[4 Container service]
    P4 --> P5[5 Single-node cluster]
    P1 --> P3[3 Monitoring]
    P5 --> P3
    P6[6 Machine from code] --> P5
    P3 --> P7[7 Backups]
    P8[8 Network lab] --> P9[9 Own Git server]
    P7 --> P10[10 Incident review]
    P9 --> P2
```
The numbers are not a strict order. The arrows show which projects help the next one.

## Core concepts
### How to run a pet project
Write the goal in one sentence before you start. Work in small steps and commit after each one. Write the README as you go, not at the end. When something breaks, save the error and the fix in a "what went wrong" section, because that section is the most valuable part for readers and interviewers. Finish a smaller version before you add the stretch goal.

<!-- simple: Write the goal in one sentence and work in small steps. -->
<!-- deep: Goal, plan, steps, proof. -->

### Where to run them
Real machines teach things that laptops hide: SSH keys, firewalls, DNS, certificates and costs. A small virtual private server from a cloud provider costs a few dollars a month. A spare laptop or a Raspberry Pi works too. Locally, Multipass, Vagrant or KVM give you virtual machines for free. Always set a budget alert and delete what you do not use. Never use production credentials in a lab.

<!-- simple: Real machines teach what laptops hide. -->
<!-- deep: SSH keys, firewalls and real DNS on a cheap VPS or a home server. -->

### Keep the proof
For each project keep: the repository, a diagram, a screenshot or short recording, the exact commands or code to rebuild it, a "what went wrong" list and a "what I would change" list. Link them from your CV and profile. Remove secrets, public IP details you do not want to share and private data before you push.

<!-- simple: For each project keep evidence. -->
<!-- deep: Repo, diagram, screenshot and notes. -->

### The honest note
Every project here is one reasonable way to learn the skill. In real companies the tools differ (another CI system, another cloud, a managed database instead of one you run). The aim is to understand the ideas, so that you can switch tools without starting again. Some commands depend on versions and providers; check the current documentation before you run them.

<!-- simple: Each project is one reasonable way to learn. -->
<!-- deep: Honest framing: there are other ways. -->

### Project 1: A personal site with TLS
**Goal:** serve a static site on your own domain over HTTPS with a certificate that renews itself.
**Plan:** rent a small server, point a domain at it, install Nginx or Caddy, get a certificate from Let's Encrypt, redirect HTTP to HTTPS, add security headers and set up a firewall that allows only SSH, HTTP and HTTPS.
**Check:** the site loads over HTTPS, `openssl s_client` shows a valid chain, an online TLS test gives a good grade and the renewal dry run passes.
**Stretch:** serve the site through a CDN, add HTTP/3 and automate the deployment with a script.
**Honest note:** Caddy gets certificates automatically, which is easy but hides the steps. Doing it once with Certbot and Nginx teaches more.

<!-- simple: Serve a static site on your own domain over HTTPS. -->
<!-- deep: DNS, a web server and certificates. -->

### Project 2: A pipeline for a tiny app
**Goal:** every push to Git tests, scans, builds and deploys a small web app.
**Plan:** write a small app with two tests, a Dockerfile and a pipeline (GitHub Actions or a self-hosted runner) with these jobs: lint and test, secret scan, dependency and image scan, build and push the image, deploy to your server.
**Check:** a failing test stops the deploy, a pushed fake secret is caught, and a good commit reaches the server in a few minutes.
**Stretch:** add a staging step, a manual approval for production and a rollback job.
**Honest note:** tools change often; the stages (test, scan, build, deploy, verify) stay the same.

<!-- simple: Every push tests, scans, builds and deploys a tiny app. -->
<!-- deep: CI/CD with gates and a deploy step. -->

### Project 3: Monitoring for something that you run
**Goal:** know your service is broken before a user tells you.
**Plan:** run Prometheus, Grafana and Alertmanager (or a managed alternative) next to Project 1 or 2, add node and app metrics, make one dashboard with rate, errors and duration, and write two alerts with runbook links that send you a message.
**Check:** stop the service and receive a message within the expected time, then start it and see the alert resolve.
**Stretch:** add logs with Loki, traces with OpenTelemetry and an uptime check from outside your network.
**Honest note:** the self-hosted stack uses memory; a small machine needs light settings and a short retention time.

<!-- simple: Know it is broken before a user does. -->
<!-- deep: Metrics, a dashboard and alerts. -->

### Project 4: A container service with a database
**Goal:** a multi-container app that survives restarts and keeps its data.
**Plan:** write a Compose file with an app, a database, a reverse proxy and a volume. Use a non-root user, a health check and environment variables from a file that is not in Git. Add a backup job in Project 7.
**Check:** `docker compose down` and `up` keeps the data, a killed container restarts and the health check goes red when the database is down.
**Stretch:** pin image digests, add resource limits and scan the images in the pipeline.
**Honest note:** Compose is great for one machine. It is not a replacement for an orchestrator across many.

<!-- simple: A multi-container app that survives restarts. -->
<!-- deep: Compose, volumes and healthchecks. -->

### Project 5: A single-node Kubernetes cluster
**Goal:** run your Project 4 app on a real Kubernetes cluster that you installed.
**Plan:** use a lightweight distribution such as k3s, or kubeadm if you did [Kubernetes by Hand](#k8s-by-hand). Write manifests for a Deployment, Service, Ingress or Gateway, a ConfigMap and a Secret, add resource requests and limits, a liveness and readiness probe and a NetworkPolicy.
**Check:** delete a pod and watch it return, roll out a new version without downtime and roll it back, and show that the NetworkPolicy blocks a pod you did not allow.
**Stretch:** manage the manifests with Argo CD from a Git repository and add a second node.
**Honest note:** one node has no real high availability. It teaches the objects and the workflow, not the resilience.

<!-- simple: Run your app on real Kubernetes. -->
<!-- deep: A single-node cluster with Deployment, Service and Ingress. -->

### Project 6: A machine built from code
**Goal:** turn a hand-built server into one that you can recreate in minutes.
**Plan:** write Terraform (or a provider's CLI script) to create the server, a firewall and a DNS record, and Ansible to install packages, harden SSH and deploy the app. Keep secrets in environment variables or an encrypted file.
**Check:** destroy the machine and rebuild it with two commands, and run the playbook twice to see that the second run changes nothing.
**Stretch:** add a dynamic inventory and a CI job that runs `terraform plan` on every pull request.
**Honest note:** keep the state file safe and out of Git. Costs are real, so destroy what you do not use.

<!-- simple: Turn a hand-built server into one you can recreate. -->
<!-- deep: Terraform or Ansible with a rebuild test. -->

### Project 7: Backups that you have restored
**Goal:** prove that you can recover your data.
**Plan:** back up the database and the files with a tool such as restic or borg to a second location, encrypt the backup, schedule it with a timer or cron and send a message on failure. Write the restore steps.
**Check:** delete a table or a folder on purpose, restore it from the backup to a fresh machine and compare it with the original.
**Stretch:** add retention rules, a monthly automatic restore test and an alert when a backup is older than 26 hours.
**Honest note:** a backup you never restored is a hope. Keep one copy off the machine and off the same account.

<!-- simple: Prove you can recover your data. -->
<!-- deep: Backup, restore test and documented times. -->

### Project 8: A small network lab
**Goal:** understand routing, NAT, DNS and firewalls by building them.
**Plan:** create three virtual machines on two virtual networks with one acting as a router. Set addresses, routes and forwarding, add NAT with nftables, run a DNS server such as dnsmasq and add a firewall policy that allows only what you choose. Use Linux network namespaces if you have only one machine.
**Check:** a machine on the inside reaches the outside through NAT, a blocked port times out, `traceroute` shows the router hop and you can explain each packet capture.
**Stretch:** add a WireGuard tunnel between two sites and an HTTP load balancer with health checks.
**Honest note:** this is a small model. Real networks have VLANs, dynamic routing and hardware, which you will meet on the job.

<!-- simple: Understand routing, NAT, DNS and firewalls by building. -->
<!-- deep: Virtual machines or namespaces forming a small network. -->

### Project 9: Your own Git server
**Goal:** host your code and your pipeline yourself, and understand what a Git platform does.
**Plan:** install a lightweight Git service such as Gitea or Forgejo behind HTTPS with a database, SSH access for pushes, user accounts, branch protection and a runner for pipelines. Move one project in.
**Check:** push over SSH and HTTPS, open a merge request, see the pipeline run on your runner and restore the server from a backup.
**Stretch:** add webhooks, a container registry and single sign-on.
**Honest note:** most teams use a hosted platform; running your own shows you what is behind it and what you would have to patch and back up.

<!-- simple: Host your code and pipeline yourself. -->
<!-- deep: Gitea or GitLab with a runner. -->

### Project 10: A practice incident and review
**Goal:** practise the on-call loop on your own stack and write it up.
**Plan:** with a friend (or on a timer), break something in Projects 1 to 9 without telling yourself what. Find it using logs, metrics and the layered method, keep a timestamped log, mitigate, fix and write a blameless postmortem with action items.
**Check:** your log shows a timeline, the postmortem has real action items with owners and dates, and at least one action is done within a week (for example a new alert).
**Stretch:** run a game day with three overlapping faults and a status page.
**Honest note:** this is the project that most resembles the job. Do it more than once.

<!-- simple: Practise the on-call loop on your own stack. -->
<!-- deep: A game day with a postmortem. -->

### Making the set into a portfolio
Pick the three that match the role you want and polish them: a clear README, a diagram, a short demo clip, a list of failures and lessons. Put a single "projects" page or a profile README on top that links them. Tell the story in one sentence each: "I built X so that Y, and measured Z". Treat the rest as practice that you can mention when asked.

<!-- simple: Pick the three that match your target role. -->
<!-- deep: Polish, document and present them. -->

## Commands and examples
These are building blocks for the projects. They are templates: replace names, domains and addresses with your own, and read the current documentation first.

### Project 1: Nginx with a certificate and a dry run
Replace `example.com` with your domain. The domain must already point at the server.

```bash
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx ufw
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw --force enable
sudo certbot --nginx -d example.com -d www.example.com --redirect -m you@example.com --agree-tos -n
sudo certbot renew --dry-run
curl -sI https://example.com | head -5
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null | openssl x509 -noout -dates
```

**Predict first.** What is the goal of this example: Project 1: Nginx with a certificate and a dry run? <details><summary>Check your prediction</summary>Replace `example.com` with your domain. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>sudo apt update &amp;&amp; sudo apt install -y nginx certbot python3-certbo...</code>
2. Read: <code>sudo ufw allow OpenSSH &amp;&amp; sudo ufw allow &#x27;Nginx Full&#x27; &amp;&amp; sudo ufw -...</code>
3. Read: <code>sudo certbot --nginx -d example.com -d www.example.com --redirect -...</code>
4. Read: <code>sudo certbot renew --dry-run</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt ___ && sudo apt install -y nginx certbot python3-certbot-nginx ufw
```
<details><summary>Check the blanks</summary><code>update</code></details>

### Project 1: Security headers in Nginx
Add these inside the `server` block, then test and reload.

```bash
sudo tee /etc/nginx/conf.d/security-headers.conf > /dev/null <<'EOF'
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
EOF
sudo nginx -t && sudo systemctl reload nginx
curl -sI https://example.com | grep -iE 'x-content|x-frame|strict|referrer'
```

**Predict first.** What is the goal of this example: Project 1: Security headers in Nginx? <details><summary>Check your prediction</summary>Add these inside the `server` block, then test and reload. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>sudo tee /etc/nginx/conf.d/security-headers.conf &gt; /dev/null &lt;&lt;&#x27;EOF&#x27;</code>
2. Read: <code>add_header X-Content-Type-Options &quot;nosniff&quot; always;</code>
3. Read: <code>add_header X-Frame-Options &quot;DENY&quot; always;</code>
4. Read: <code>add_header Referrer-Policy &quot;strict-origin-when-cross-origin&quot; always;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
add_header X-Content-Type-Options "nosniff" ___;
```
<details><summary>Check the blanks</summary><code>always</code></details>

### Project 2: A pipeline file
A minimal GitHub Actions workflow with tests, a secret scan and an image build. Replace the deploy step with your own.

```yaml
# .github/workflows/ci.yml
name: ci
on:
  push:
    branches: [main]
  pull_request:
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install -r requirements.txt pytest
      - run: pytest -q
  secrets:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
  build:
    needs: [test, secrets]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t my-app:${{ github.sha }} .
      - run: docker run --rm my-app:${{ github.sha }} python -c "print('image runs')"
```

**Predict first.** What is the goal of this example: Project 2: A pipeline file? <details><summary>Check your prediction</summary>A minimal GitHub Actions workflow with tests, a secret scan and an image build. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>branches: &#91;main&#93;</code>
2. Read: <code>contents: read</code>
3. Read: <code>runs-on: ubuntu-latest</code>
4. Read: <code>- uses: actions/checkout@v4</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- run: pip install -r requirements.txt ___
```
<details><summary>Check the blanks</summary><code>pytest</code></details>

### Project 4: Compose with a database, health checks and a volume
Secrets come from a `.env` file that stays out of Git.

```yaml
# docker-compose.yml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: app
    volumes:
      - dbdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 5
    restart: unless-stopped
  app:
    build: .
    environment:
      DATABASE_URL: postgresql://postgres:${DB_PASSWORD}@db:5432/app
    depends_on:
      db:
        condition: service_healthy
    user: "10001:10001"
    read_only: true
    restart: unless-stopped
  proxy:
    image: caddy:2
    ports: ["80:80", "443:443"]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddydata:/data
    depends_on: [app]
volumes:
  dbdata:
  caddydata:
```

```bash
echo "DB_PASSWORD=$(openssl rand -hex 16)" > .env
echo ".env" >> .gitignore
docker compose up -d
docker compose ps
docker compose down && docker compose up -d   # data should survive
```

**Predict first.** What is the goal of this example: Project 4: Compose with a database, health checks and a volume? <details><summary>Check your prediction</summary>Secrets come from a `.env` file that stays out of Git. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>image: postgres:16</code>
2. Read: <code>POSTGRES_PASSWORD: ${DB_PASSWORD}</code>
3. Read: <code>POSTGRES_DB: app</code>
4. Read: <code>- dbdata:/var/lib/postgresql/data</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
image: ___:16
```
<details><summary>Check the blanks</summary><code>postgres</code></details>

### Project 5: A minimal Deployment, Service and NetworkPolicy
A starting point for your own app. Check each field against the current Kubernetes documentation.

```yaml
# app.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 2
  selector:
    matchLabels: {app: web}
  template:
    metadata:
      labels: {app: web}
    spec:
      containers:
        - name: web
          image: nginx:1.27
          ports: [{containerPort: 80}]
          resources:
            requests: {cpu: 50m, memory: 64Mi}
            limits: {memory: 128Mi}
          readinessProbe:
            httpGet: {path: /, port: 80}
          securityContext:
            allowPrivilegeEscalation: false
---
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector: {app: web}
  ports: [{port: 80, targetPort: 80}]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: web-allow-from-ingress
spec:
  podSelector:
    matchLabels: {app: web}
  policyTypes: [Ingress]
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: ingress
```

```bash
kubectl apply -f app.yaml
kubectl rollout status deployment/web
kubectl delete pod -l app=web --wait=false
kubectl get pods -l app=web -w
```

**Predict first.** What is the goal of this example: Project 5: A minimal Deployment, Service and NetworkPolicy? <details><summary>Check your prediction</summary>A starting point for your own app. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>apiVersion: apps/v1</code>
2. Read: <code>kind: Deployment</code>
3. Read: <code>name: web</code>
4. Read: <code>replicas: 2</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
apiVersion: ___/v1
```
<details><summary>Check the blanks</summary><code>apps</code></details>

### Project 6: A tiny Terraform and Ansible pair
Terraform creates the machine and Ansible configures it. Use your own provider and variables, and keep tokens in the environment.

```bash
export TF_VAR_token="<your provider token>"
terraform init
terraform plan -out=plan.out
terraform apply plan.out
ansible-playbook -i inventory.ini site.yml --check --diff
ansible-playbook -i inventory.ini site.yml
ansible-playbook -i inventory.ini site.yml   # the second run should report changed=0
terraform destroy
```

**Predict first.** What is the goal of this example: Project 6: A tiny Terraform and Ansible pair? <details><summary>Check your prediction</summary>Terraform creates the machine and Ansible configures it. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>export TF_VAR_token=&quot;&lt;your provider token&gt;&quot;</code>
2. Read: <code>terraform init</code>
3. Read: <code>terraform plan -out=plan.out</code>
4. Read: <code>terraform apply plan.out</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
terraform ___
```
<details><summary>Check the blanks</summary><code>init</code></details>

### Project 7: Encrypted backups with restic and a restore test
Replace the repository with a location on another machine or a bucket. Keep the password safe, outside the same machine.

```bash
export RESTIC_REPOSITORY=/mnt/backup/restic-repo
export RESTIC_PASSWORD_FILE=$HOME/.restic-pass
restic init
docker exec db pg_dump -U postgres app > /tmp/app.sql
restic backup /tmp/app.sql /srv/site
restic snapshots
restic forget --keep-daily 7 --keep-weekly 4 --prune
mkdir -p /tmp/restore && restic restore latest --target /tmp/restore
diff /tmp/app.sql /tmp/restore/tmp/app.sql && echo "restore matches"
```

**Predict first.** What is the goal of this example: Project 7: Encrypted backups with restic and a restore test? <details><summary>Check your prediction</summary>Replace the repository with a location on another machine or a bucket. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>export RESTIC_REPOSITORY=/mnt/backup/restic-repo</code>
2. Read: <code>export RESTIC_PASSWORD_FILE=$HOME/.restic-pass</code>
3. Read: <code>restic init</code>
4. Read: <code>docker exec db pg_dump -U postgres app &gt; /tmp/app.sql</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
restic ___
```
<details><summary>Check the blanks</summary><code>init</code></details>

### Project 8: A router with network namespaces and NAT
Build two small networks on one Linux machine. This changes network settings, so use a disposable VM and run as root.

```bash
sudo ip netns add inside
sudo ip netns add outside
sudo ip link add veth-in type veth peer name veth-in-r
sudo ip link add veth-out type veth peer name veth-out-r
sudo ip link set veth-in netns inside
sudo ip link set veth-out netns outside
sudo ip addr add 10.0.1.1/24 dev veth-in-r && sudo ip link set veth-in-r up
sudo ip addr add 10.0.2.1/24 dev veth-out-r && sudo ip link set veth-out-r up
sudo ip netns exec inside ip addr add 10.0.1.2/24 dev veth-in
sudo ip netns exec inside ip link set veth-in up
sudo ip netns exec inside ip route add default via 10.0.1.1
sudo ip netns exec outside ip addr add 10.0.2.2/24 dev veth-out
sudo ip netns exec outside ip link set veth-out up
sudo sysctl -w net.ipv4.ip_forward=1
sudo ip netns exec inside ping -c 2 10.0.2.2
sudo ip netns exec inside traceroute -n 10.0.2.2 2>/dev/null || true
# cleanup
sudo ip netns del inside; sudo ip netns del outside
sudo ip link del veth-in-r 2>/dev/null; sudo ip link del veth-out-r 2>/dev/null
```

**Predict first.** What is the goal of this example: Project 8: A router with network namespaces and NAT? <details><summary>Check your prediction</summary>Build two small networks on one Linux machine. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>sudo ip netns add inside</code>
2. Read: <code>sudo ip netns add outside</code>
3. Read: <code>sudo ip link add veth-in type veth peer name veth-in-r</code>
4. Read: <code>sudo ip link add veth-out type veth peer name veth-out-r</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ip ___ add inside
```
<details><summary>Check the blanks</summary><code>netns</code></details>

### Project 9: Gitea with Compose
A small, self-hosted Git service. Put it behind HTTPS before real use, and change every password.

```yaml
# gitea-compose.yml
services:
  gitea:
    image: gitea/gitea:1.22
    environment:
      USER_UID: "1000"
      USER_GID: "1000"
      GITEA__database__DB_TYPE: sqlite3
    volumes:
      - gitea-data:/data
    ports:
      - "3000:3000"
      - "2222:22"
    restart: unless-stopped
volumes:
  gitea-data:
```

```bash
docker compose -f gitea-compose.yml up -d
docker compose -f gitea-compose.yml ps
echo "open http://localhost:3000 and finish the install page"
git remote add selfhosted ssh://git@localhost:2222/you/project.git
```

**Predict first.** What is the goal of this example: Project 9: Gitea with Compose? <details><summary>Check your prediction</summary>A small, self-hosted Git service. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>image: gitea/gitea:1.22</code>
2. Read: <code>USER_UID: &quot;1000&quot;</code>
3. Read: <code>USER_GID: &quot;1000&quot;</code>
4. Read: <code>GITEA__database__DB_TYPE: sqlite3</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
image: ___/gitea:1.22
```
<details><summary>Check the blanks</summary><code>gitea</code></details>

### Project 10: A game day script
This script chooses a random fault for you to find. The break commands are for your own lab only.

```bash
#!/usr/bin/env bash
# gameday.sh - run on a lab machine with the Project 4 stack
set -euo pipefail
faults=(
  "docker compose stop app"
  "docker compose exec -T db psql -U postgres -c 'ALTER SYSTEM SET max_connections = 5' && docker compose restart db"
  "docker network disconnect \$(docker network ls -q --filter name=default | head -1) \$(docker compose ps -q proxy)"
)
pick=$((RANDOM % ${#faults[@]}))
echo "A fault was injected at $(date -u +%H:%M:%SZ). Find it. Keep a log."
eval "${faults[$pick]}" > /dev/null 2>&1 || true
echo "$pick" > .gameday-answer
echo "Answer saved in .gameday-answer (do not read it until you have fixed the problem)."
```

**Predict first.** What is the goal of this example: Project 10: A game day script? <details><summary>Check your prediction</summary>This script chooses a random fault for you to find. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>set -euo pipefail</code>
2. Read: <code>&quot;docker compose stop app&quot;</code>
3. Read: <code>&quot;docker compose exec -T db psql -U postgres -c &#x27;ALTER SYSTEM SET ma...</code>
4. Read: <code>&quot;docker network disconnect \$(docker network ls -q --filter name=de...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
set -euo ___
```
<details><summary>Check the blanks</summary><code>pipefail</code></details>

## Try it
### Lab 1: Choose and plan
Goal: pick the first three projects.
1. Read all ten and pick three that match the role you want.
2. For each write the goal and the check in your own words.
3. Create one Git repository per project with an empty README.

**Verify:** each README starts with a one-sentence goal and a check you can run.

### Lab 2: Finish Project 1 or 2
Goal: complete one project end to end.
1. Follow the plan and commit after every step.
2. Write the "what went wrong" list as you go.
3. Run the check and take a screenshot.

**Verify:** a stranger can follow your README and get the same result.

### Lab 3: Break and repair
Goal: practise what you built.
1. Break your project on purpose in three ways.
2. Fix each one using logs, metrics and a written log.
3. Add one alert or test that would have caught each.

**Verify:** each break has a log, a fix and a prevention in the repository.

### Lab 4: Rebuild from nothing
Goal: prove that it is reproducible.
1. Destroy the machine or the stack.
2. Rebuild it using only the repository and your notes.
3. Time it and write down every manual step that was needed.

**Verify:** the rebuild works, and the list of manual steps is shorter than last time.

### Lab 5: Restore a backup
Goal: prove that you can recover.
1. Create data, back it up and delete the original.
2. Restore to a fresh place and compare.
3. Time it and record the steps.

**Verify:** the restored data is identical and the steps are in a runbook.

### Lab 6: Publish the portfolio
Goal: present three projects well.
1. Add a diagram, a screenshot and a lessons section to each.
2. Scan each repository for secrets.
3. Link them from your CV and profile.

**Verify:** a reader can understand each project in two minutes and no secrets are present.

## Common mistakes
- **Starting ten and finishing none** — the portfolio shows nothing → finish three well.
- **Copying a tutorial exactly** — you cannot explain it → change something and explain why.
- **No README** — nobody can tell what it does → write it as you go.
- **Secrets in Git** — instant credibility loss and a real risk → use environment files, scan and rotate.
- **Leaving cloud machines running** — a surprise bill → set a budget alert and destroy what you do not use.
- **Never testing restore** — backups fail when needed → restore on a schedule.
- **Skipping the failure notes** — you lose the best learning and the best interview stories → record what broke.
- **Exposing admin interfaces** — databases and dashboards are scanned within hours → bind to localhost or use a VPN.

## Security notes
- **Secure every real machine** — key-only SSH, no root login, a firewall, automatic security updates and a non-default account.
- **Keep secrets out of repositories** — use `.env` files in `.gitignore`, secret managers or encrypted files, and scan with a tool before every push.
- **Do not expose databases, dashboards or Docker sockets to the internet** — they are common attack targets.
- **Use unique credentials per project** — one leak must not open everything.
- **Only test networks and systems that you own** — scans against others can be illegal.
- **Keep backups encrypted and the password separate** — a stolen backup is a data leak.

## Interview questions
**Q:** Tell me about a project you built and what went wrong.
**A:** Name the goal, the design, a real failure (for example a certificate that did not renew), how I found it with logs and what I changed so it cannot repeat.

**Q:** How did you make your server reproducible?
**A:** The machine is created by Terraform and configured by Ansible from Git. I destroyed and rebuilt it, and the second playbook run reports no changes.

**Q:** How do you know your backups work?
**A:** I restore them on a schedule to a clean machine and compare. I also alert when the newest backup is too old.

**Q:** How do you secure a small server?
**A:** Key-only SSH, a firewall allowing only needed ports, automatic updates, least privilege, TLS, no secrets in Git and monitoring for failed logins.

**Q:** Why did you self-host something?
**A:** To learn what the managed version hides: installation, upgrades, backups and security. In a company I would weigh that against paying a provider.

**Q:** What would you change about your pipeline?
**A:** Add a staging step, a manual approval for production and a rollback job, and sign the images.

**Q:** How do you test a network design?
**A:** I build it in namespaces or VMs, test each path with ping, traceroute and curl, and read packet captures to confirm my model.

**Q:** What did Kubernetes give you over Compose in your project?
**A:** Self-healing, rolling updates, declarative state and policies. It also cost more complexity, so for one machine Compose is often enough.

**Q:** How do you keep costs under control?
**A:** Small machines, budget alerts, tags, a destroy script and a monthly check for forgotten resources.

**Q:** How did you practise incident response?
**A:** I injected faults into my own stack, kept a timestamped log, wrote blameless postmortems and turned the actions into alerts and tests.

**Q:** Why run projects on real machines instead of only on a laptop?
**A:** Real machines bring real problems: networking, DNS, certificates, disks, permissions and updates. Solving them is what teaches operations and what interviewers ask about.

**Q:** How do you make a home-lab service safe to expose?
**A:** I put it behind TLS, use strong authentication, keep it patched, limit open ports with a firewall, and back it up with a tested restore.

**Q:** What do you document for each project?
**A:** A diagram, how to rebuild it, how to back up and restore it, how it is monitored and the failures I met. That documentation is also the proof of the work.

**Q:** How do you decide which project to build first?
**A:** I pick the one that teaches the next skill I need for the job I want and that I can finish in a short time, then add monitoring and a backup before moving on.

## Quiz
### What makes a pet project useful as proof?
- [ ] Using many tools
- [x] A README, a diagram, a working check and notes about what went wrong
- [ ] Being large
- [ ] Being private
> Evidence that others can read and rebuild matters more than size.

### Why practise destroying and rebuilding a machine?
- [ ] To waste money
- [x] To prove it is reproducible from code and to find hidden manual steps
- [ ] To avoid Git
- [ ] To delete logs
> If you cannot rebuild it, you do not own it.

### What is the best way to check a backup?
- [ ] Look at the file size
- [x] Restore it to a clean place and compare with the original
- [ ] Rename it
- [ ] Back it up twice
> A restore test is the only real proof.

### Which is the safest place for a database password in a project?
- [ ] In the README
- [ ] In the Dockerfile
- [x] In an environment file or secret store that is not committed to Git
- [ ] In the image name
> Secrets in Git are leaked secrets.

### Why use a firewall that allows only SSH, HTTP and HTTPS on a web server?
- [ ] To slow the site
- [x] To reduce the attack surface to the ports you actually need
- [ ] To hide the server from DNS
- [ ] To avoid certificates
> Every open port is something that can be attacked.

### What does running an Ansible playbook twice and seeing `changed=0` show?
- [ ] The playbook is broken
- [x] The tasks are idempotent: the second run found nothing to change
- [ ] The server is offline
- [ ] The inventory is empty
> Idempotence is a key property of good configuration management.

### Why does a single-node Kubernetes cluster have limits as a learning tool?
- [ ] It cannot run Pods
- [x] It teaches the objects and workflow but not real high availability or node failure
- [ ] It does not support Services
- [ ] It cannot use YAML
> You need more than one node to see scheduling and failure across machines.

### What should you do before pushing a project to a public repository?
- [ ] Nothing
- [x] Scan it for secrets and remove private data
- [ ] Add more files
- [ ] Rename the branch
> Public history is permanent and scanned by bots.

### What is the main value of Project 10?
- [ ] It builds a new service
- [x] It practises finding and fixing faults and turns them into prevention
- [ ] It replaces monitoring
- [ ] It removes the need for backups
> It is the closest practice to real on-call work.

### How many projects should you polish for a portfolio?
- [ ] All ten at once
- [x] About three that match the role you want
- [ ] None
- [ ] Only the largest
> Depth on a few beats shallow coverage of many.

### Recall (Linux): which command copies files securely over SSH?
- [ ] ls
- [ ] cd
- [ ] echo
- [x] scp
> scp copies over SSH.

### Recall (Docker): what keeps data after a container is removed?
- [ ] The image
- [x] A volume
- [ ] The tag
- [ ] The log
> Volumes persist data.

### Recall (Observability): what should an alert be about?
- [x] User-facing symptoms
- [ ] Every metric
- [ ] Disk names
- [ ] Colours
> Alert on symptoms.

## Cheat sheet
| Project | Skill shown | Proof to keep |
|---|---|---|
| 1 Site and TLS | Linux, DNS, certificates, Nginx | HTTPS screenshot, renewal dry run |
| 2 Pipeline | CI/CD, scanning | Pipeline run, failing-test demo |
| 3 Monitoring | Metrics, alerts | Dashboard, alert message |
| 4 Container service | Docker, Compose, volumes | Restart and data survival |
| 5 Single-node cluster | Kubernetes objects | Rollout and rollback, NetworkPolicy |
| 6 Machine from code | Terraform, Ansible | Destroy and rebuild time |
| 7 Backups | Recovery | Restore comparison |
| 8 Network lab | Routing, NAT, firewalls | Diagram, captures |
| 9 Own Git server | Platform operations | Pipeline on your own runner |
| 10 Incident review | On-call practice | Log and postmortem |

## Go deeper
- [A Cluster with Terraform and Ansible](#iac-cluster), [Monitoring Deep Dive](#monitoring-deep) and [On-Call Shift and Final Practical](#oncall-final) in this course.
- Let's Encrypt documentation: https://letsencrypt.org/docs/
- restic documentation: https://restic.readthedocs.io/
- Gitea documentation: https://docs.gitea.com/
- k3s documentation: https://docs.k3s.io/
- Multipass: https://multipass.run/
