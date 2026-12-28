---
id: projects
title: Projects & Capstones
group: Practice
order: 43
level: intermediate → advanced
time: 40h
summary: Turn everything in the course into one proven, documented, secured and monitored application, built in ten staged projects with a "proof it works" check for each, ending in a capstone you can demo in an interview.
clear: true
---
## Overview
Courses teach tools one at a time. Employers hire people who can connect them. This lesson is the bridge: one small application, the **Statusboard** (a web page, an API and a Postgres database that shows whether your services are up), carried through ten projects. Each project adds one layer of the DevOps pipeline: containers, CI, CD, infrastructure as code, Kubernetes, monitoring, security, and finally a production runbook. By the end, the same repository contains a pipeline that goes from a `git push` to a monitored, HTTPS, load-tested deployment.

Think of it as building a house in stages. Lessons 03 to 25 gave you the bricks, wiring and plumbing. Here you build the house, and you keep a photo and a test report for every room. The "test report" is the key idea: a project only counts when a command can prove it works. That is why every project below ends with a **proof** line such as `curl -I https://<domain>` returning `200`, or a fake secret failing the build.

After this lesson you will be able to plan a project with a clear definition of done, build it in small tagged steps, document it so a stranger can reproduce it, control cloud cost, and explain what broke and how you fixed it. That last skill is what interviewers actually probe. Free tools are used throughout (Docker, minikube or kind, Jenkins, Prometheus, Grafana, Uptime Kuma, k6, Terraform's Docker provider). Cloud steps are marked with a cost warning and have a free or local alternative.

**Where this fits:** this is the capstone-sized build for the whole DevOps and DevSecOps course. For smaller builds on real machines use [Ten Pet Projects](#pet-projects), for AI-flavoured projects use [Real-World AI Projects](#real-world-projects), and for interview and CV work use [Interview Prep](#interview) and [Career](#career).

**You will be able to:**
- Follow a staged ladder of projects built on one running app.
- Write a definition of done and a proof line before each project.
- Keep proof: tags, README, ADRs, cost and teardown discipline.
- Build security gates, break things on purpose and tell the story.

**Before you start:** You know Git ([Git](#git)), CI/CD ([CI/CD](#cicd)) and basic cloud ([AWS](#aws)).

## Why it matters
**Before:** you finish a course and hold ten half-remembered tutorials. Your GitHub shows forked repos, your CV says "familiar with Docker, Jenkins, Kubernetes", and in an interview you cannot say what you built or what went wrong. Skills decay because nothing ties them together.

**After:** you have one repository with a history. Each tag (`project-03-ci`, `project-07-hardened`) marks a working state, each has a README section with a diagram, a screenshot and a proof command, and you can describe two or three real failures you debugged. You can walk a reviewer from `git push` to a live HTTPS URL in five minutes.

**Real-world example:** the course material includes a hands-on DevSecOps series that runs one three-tier app through manual run, Terraform, multi-stage non-root Dockerfiles, Compose, Kubernetes manifests with NetworkPolicies, and a pipeline of roughly a dozen jobs (lint, dependency scan, build, image scan, IaC scan, deploy). The instructor's own advice is to run the app by hand first, because you learn its ports and build steps before automating them. Our own team runbook for a single-VPS API takes the opposite lesson for scale: one well-run box with TLS, connection pooling, monitoring, backups and a restore drill beat an early move to Kubernetes. Both are valid projects. Knowing which one fits is the skill.

## Diagram
```mermaid
flowchart LR
    DEV[Developer push] --> PR[Pull request]
    PR --> CI[CI: lint test scan]
    CI -->|all green| IMG[Image in registry]
    IMG --> CD[CD: deploy]
    CD --> PROD[Live app on HTTPS]
    PROD --> MON[Monitoring and alerts]
    MON -->|feedback| DEV
    IAC[Terraform and Ansible] --> PROD
    SEC[Security gates] -.-> CI
    SEC -.-> CD
    LOAD[k6 load test] --> PROD
```

## Core concepts
### The running project: Statusboard
One app, reused for every project, so you learn the pipeline instead of a new codebase each time. Statusboard has three tiers: a static web page served by Nginx, a small API (Node and Express, but Python or Go is fine), and Postgres or Mongo for storage. The API exposes `GET /api/health` (returns 200 and checks the database) and `GET/POST /api/services`. Keep the app tiny on purpose. A 200-line app lets you spend your time on the pipeline. The lessons in this course already use Statusboard (Terraform, Ansible) or a task-board variant (Kubernetes security); treat them as the same idea.

<!-- simple: One app is reused across every project so you learn the pipeline, not new code. -->
<!-- deep: A small Statusboard app carried through the whole ladder. -->

### Definition of done and the proof line
Every project gets two things written before you start: a **goal** in one sentence and a **proof** that is a command with an expected output. "Dockerize the app" is vague. "`docker compose up --build` brings up all three containers, and `curl localhost:8080/api/health` returns `{"status":"ok"}`" is testable. If you cannot write the proof, you do not yet understand the goal.

<!-- simple: Write what done means before you start. -->
<!-- deep: Definition of done plus a one-line proof you can show. -->

### The staged ladder
Build in this order, because each stage assumes the previous one works: **1) run it by hand**, **2) containerize**, **3) CI**, **4) CD to a server**, **5) infrastructure as code**, **6) orchestration**, **7) observability**, **8) security hardening**, **9) operations (backups, runbook, incident drill)**, **10) capstone that joins everything**. Skipping ahead is the most common beginner error. Kubernetes on top of an app that does not even run cleanly in Docker Compose just gives you the same bug in a harder place.

<!-- simple: Build in order, because each stage assumes the last. -->
<!-- deep: A ladder from a repo to containers, pipeline, cloud and Kubernetes. -->

### Tag every working state
After each project passes its proof, run `git tag project-NN-name` and push the tag. Tags are free save points: if project 7 breaks the app, `git switch --detach project-06-k8s` returns you to a known good state. They also give an interviewer a clickable timeline. Lesson 06 covers tags and branch protection.

<!-- simple: Tag each working state so you can return to it. -->
<!-- deep: Git tags per project proof. -->

### The README is the deliverable
Code that nobody can run is not a portfolio piece. A good README has: a one-paragraph purpose, an architecture diagram (Mermaid renders on GitHub), prerequisites, exact run commands, the proof commands, a "what broke" section, the cost and teardown steps, and a list of known gaps. Write the "what broke" section while the failure is fresh. It becomes your interview stories.

<!-- simple: Code nobody can run is not a portfolio piece. -->
<!-- deep: The README is the deliverable: what, how to run, how to verify. -->

### Decision records instead of memory
Short Architecture Decision Records (ADRs) capture why you picked something: "Compose, not Kubernetes, for production on one VPS, because 12 requests per second does not need it." Two or three lines each, stored in `docs/adr/`. They show judgment, and judgment is the senior skill. The AXEL runbook is a good model: its main thesis is to scale correctly on one machine before scaling out, and it states what the operator owns and does not own.

<!-- simple: Short records explain why you chose something. -->
<!-- deep: ADRs capture decisions and alternatives. -->

### Cost and teardown discipline
Cloud projects teach the most and bill the most. Set a billing alarm before you create anything. Tag every resource with `project=statusboard`. Write the teardown command in the README **before** you apply, and run it the same day. The usual surprises: a NAT gateway billed hourly, an Application Load Balancer, an RDS instance, EBS volumes left after the instance is deleted, and Kubernetes clusters (EKS control planes cost money even idle). When money is the blocker, use Oracle Cloud Always Free or a cheap VPS, DuckDNS for a free domain name, and run everything else locally.

<!-- simple: Cloud projects teach the most and cost the most. -->
<!-- deep: Billing alerts and a teardown checklist. -->

### Security is built in, not added at the end
Each project has a security task attached (listed in the table below), so that by project 8 you are mostly reviewing, not retrofitting. The pattern from the course's incident labs is worth memorising: a pipeline can be green, pods Running and monitoring healthy while a hidden flaw sits there (SSH open to the world, a scanner that exits 0, a cluster-admin service account). "It works" and "it is secure" are separate claims, and each needs its own proof.

<!-- simple: Each project has a security task. -->
<!-- deep: Security built in, not added at the end. -->

### Gates that block, not reports that nobody reads
A scanner that always exits 0 is a report, not a control. Every security step in your pipeline must fail the build at a threshold you chose (for example, HIGH and CRITICAL image vulnerabilities, any detected secret, a failed quality gate). Prove it once by feeding it something bad on purpose. Commit a fake key, add a vulnerable base image, and watch the build go red. Then fix it.

<!-- simple: A scanner that always passes is a report, not a control. -->
<!-- deep: Gates that return a non-zero exit code and block. -->

### Break it on purpose
A system you have never seen fail is a system you do not understand. At the end of each project, add one controlled failure: stop the backend, delete a pod, fill a disk, push a bad release. Watch the monitoring, then recover. This is also how you collect the incident stories for interviews, and it connects to the SRE lesson (20).

<!-- simple: A system you have never seen fail is one you do not understand. -->
<!-- deep: Break it on purpose and write what you saw. -->

### Telling the story
A project is a story with a shape: the problem, the design with its trade-offs, one thing that broke, the fix, the result in numbers, and what you would do next. Numbers beat adjectives: "image shrank from 1.1 GB to 140 MB", "deploy went from 20 minutes by hand to 4 minutes unattended", "thresholds held at 15 virtual users with p95 under 300 ms". Prepare a two-minute version and a ten-minute version.

<!-- simple: A project is a story: problem, design, result. -->
<!-- deep: Short case studies with evidence. -->

## Commands and examples
### Scaffold the repository
One monorepo keeps the whole story together. Folder names should tell a stranger what lives where.
```bash
mkdir -p statusboard/{app/{server,web},ops/{compose,k8s,terraform,ansible,monitoring,scripts},docs/adr,.github/workflows}
cd statusboard
git init -b main                       # modern default branch name
printf 'node_modules/\n.env\n*.tfstate*\n.terraform/\n*.pem\n' > .gitignore
printf 'PORT=5000\nDB_URL=postgres://user:CHANGE_ME@db:5432/status\n' > .env.example   # template, no real secrets
git add . && git commit -m "chore: scaffold repo"
git tag project-00-scaffold            # first save point
```

**Predict first.** Why commit <code>.env.example</code> and not <code>.env</code>?

<details><summary>Check your prediction</summary>The example shows which settings are needed, with false values. The real file holds passwords and stays out of Git. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The braces create the whole folder tree in one command.
2. <code>.gitignore</code> is written before the first commit.
3. The first commit holds only the structure.
4. The tag marks a point you can return to.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git init -b ___                       # modern default branch name
```
<details><summary>Check the blanks</summary><code>main</code></details>

### README skeleton with a proof section
Fill this in as you go, not at the end. Mermaid code blocks render natively on GitHub.
```markdown
# Statusboard
One-line purpose. Live demo: https://status.example.duckdns.org

## Architecture
(mermaid diagram here)

## Run it
    docker compose up --build
## Proof it works
    curl -fsS localhost:8080/api/health   # expect {"status":"ok"}
## What broke and how I fixed it
- Symptom, cause, fix.
## Cost and teardown
- Local: free. Cloud: `terraform destroy` (about $X/day if left on).
## Known gaps
- Honest list.
```

**Predict first.** Which section would make a reviewer trust the project most?

<details><summary>Check your prediction</summary>"Proof it works". They can run one command and see the result. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. One line says what it is for, with a link.
2. "Run it" is one command.
3. "What broke" shows how you solve problems.
4. Costs and gaps are stated openly.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
(mermaid ___ here)
```
<details><summary>Check the blanks</summary><code>diagram</code></details>

### Project 1: Compose stack with healthchecks
Start order matters: the API must wait until the database is healthy, not just started.
```yaml
# ops/compose/compose.yml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_pw   # secret from a file, not plain env
      POSTGRES_DB: status
    secrets: [db_pw]
    volumes: [dbdata:/var/lib/postgresql/data]      # named volume, survives rm
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d status"]
      interval: 5s
      retries: 10
  api:
    build: ../../app/server
    environment:
      DB_HOST: db                                   # service name is the DNS name
    depends_on:
      db: { condition: service_healthy }            # wait for the check, not just start
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:5000/api/health"]
      interval: 10s
    restart: unless-stopped
  web:
    image: nginx:1.30-alpine
    ports: ["8080:80"]                              # only the proxy is published
    volumes: [./nginx.conf:/etc/nginx/conf.d/default.conf:ro]
    depends_on: [api]
secrets:
  db_pw:
    file: ./db_pw.txt                               # git-ignored
volumes:
  dbdata:
```

**Predict first.** Can you connect to Postgres from your laptop on port 5432?

<details><summary>Check your prediction</summary>No. Only <code>web</code> publishes a port. The database is reachable only from the other containers. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The password comes from a file, not from plain text.
2. The API waits for the database's health check.
3. <code>DB&#95;HOST: db</code> uses the service name as the address.
4. The named volume keeps the data when containers are replaced.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
POSTGRES_PASSWORD_FILE: /run/secrets/db_pw   # secret ___ a file, not plain env
```
<details><summary>Check the blanks</summary><code>from</code></details>

### Multi-stage, non-root Dockerfile
Build tools stay in the first stage; only the artifact and a non-root user ship. See lessons 07 and 08.
```dockerfile
FROM node:24-alpine AS build
WORKDIR /app
# copy manifests first so the dependency layer is cached
COPY package*.json ./
RUN npm ci                         # exact versions from the lockfile
COPY . .
RUN npm run build --if-present

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app ./
RUN npm prune --omit=dev           # drop dev dependencies from the final image
# never run as root
USER node
EXPOSE 5000
CMD ["node", "server.js"]
```

**Predict first.** You change one line of code and rebuild. Does <code>npm ci</code> run again?

<details><summary>Check your prediction</summary>No. The package files are copied first and have not changed, so Docker reuses that layer. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first stage installs and builds.
2. The second stage copies the result, owned by the user <code>node</code>.
3. <code>npm prune</code> removes development packages.
4. <code>USER node</code> makes the app run without root.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
FROM node:24-alpine AS ___
```
<details><summary>Check the blanks</summary><code>build</code></details>

### Project 2: A CI workflow that gates the merge
Runs on every pull request. Pin actions to a major version at least (a commit SHA is stricter).
```yaml
# .github/workflows/ci.yml
name: ci
on:
  pull_request:
  push: { branches: [main] }
permissions:
  contents: read                  # least privilege for the default token
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }  # full history so the secret scanner sees all commits
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: npm, cache-dependency-path: app/server/package-lock.json }
      - run: npm ci && npm run lint && npm test
        working-directory: app/server
      - run: npm audit --audit-level=high      # fails on high or critical dependency issues
        working-directory: app/server
  secrets:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }
      - uses: gitleaks/gitleaks-action@v3       # fails the job if a secret pattern is found
        env: { GITHUB_TOKEN: "${{ secrets.GITHUB_TOKEN }}" }
```
Then make `test` and `secrets` required checks under **Settings > Branches > Branch protection** so a red PR shows "Merging is blocked".

**Predict first.** The tests fail. Can the pull request still be merged?

<details><summary>Check your prediction</summary>Yes, unless branch protection makes this check required. The workflow reports; the rule blocks. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. It runs on pull requests and on main.
2. Lint and tests share a line with <code>&amp;&amp;</code>, so the first failure stops it.
3. <code>npm audit</code> fails on high or critical problems.
4. The secret scan is its own job with the full history.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
contents: read                  # ___ privilege for the default token
```
<details><summary>Check the blanks</summary><code>least</code></details>

### Project 3: Build, scan and push an image with a real gate
`exit-code: "1"` is what turns the scanner from a report into a control.
```yaml
# .github/workflows/image.yml
name: image
on: { push: { branches: [main] } }
permissions: { contents: read, packages: write }   # packages:write only for this job's push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: docker/setup-buildx-action@v4
      - uses: docker/build-push-action@v7
        with:
          context: app/server
          load: true                              # keep the image local so we can scan it first
          tags: ghcr.io/${{ github.repository }}/api:${{ github.sha }}
      - uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25   # v0.36.0, pinned by commit
        with:
          image-ref: ghcr.io/${{ github.repository }}/api:${{ github.sha }}
          severity: CRITICAL,HIGH
          exit-code: "1"                          # non-zero exit blocks the push below
          ignore-unfixed: true
      - uses: docker/login-action@v4
        with: { registry: ghcr.io, username: "${{ github.actor }}", password: "${{ secrets.GITHUB_TOKEN }}" }
      - run: docker push ghcr.io/${{ github.repository }}/api:${{ github.sha }}   # tag with the commit, never only latest
```

**Predict first.** Trivy finds a critical problem with a fix. Is the image in the registry?

<details><summary>Check your prediction</summary>No. It was only loaded locally. The scan fails, so the push step never runs. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>load: true</code> keeps the built image on the runner.
2. The tag is the commit's SHA, so every image can be traced.
3. <code>exit-code: &quot;1&quot;</code> makes the scan a gate.
4. Login and push come last on purpose.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
load: true                              # ___ the image local so we can scan it first
```
<details><summary>Check the blanks</summary><code>keep</code></details>

### Project 4: Deploy over SSH with a restricted key
A first CD step before GitOps. The key lives in GitHub secrets and is allowed to do only this one job.
```yaml
# .github/workflows/deploy.yml (second job, runs after the image job succeeds)
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: production                       # lets you require a manual approval
    steps:
      - name: Prepare key
        run: |
          install -m 700 -d ~/.ssh
          echo "${{ secrets.DEPLOY_KEY }}" > ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          ssh-keyscan -H "${{ secrets.HOST }}" >> ~/.ssh/known_hosts   # pin the host key
      - name: Roll out
        run: |
          ssh deploy@"${{ secrets.HOST }}" \
            "cd /opt/statusboard && TAG=${{ github.sha }} docker compose pull && TAG=${{ github.sha }} docker compose up -d"
```

**Predict first.** <code>ssh-keyscan</code> runs at deploy time. Does it really pin the server's key?

<details><summary>Check your prediction</summary>Not fully. It trusts whichever server answers at that moment. For real pinning, save the key once in a secret and write that. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>needs: build</code> waits for the image job.
2. <code>environment: production</code> can pause for approval.
3. The key file is set to mode 600, or SSH refuses it.
4. <code>TAG</code> tells Compose which image to run, so a rollback is the same command with an older SHA.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
environment: production                       # ___ you require a manual approval
```
<details><summary>Check the blanks</summary><code>lets</code></details>

### Project 4b: A Jenkinsfile with the same stages
Do this once to see the same ideas in a second tool (lesson 10). Run Jenkins in Docker, not on your laptop's host.
```groovy
pipeline {
  agent any
  options { buildDiscarder(logRotator(numToKeepStr: '5')) }   // keep disk usage small
  stages {
    stage('Checkout') { steps { checkout scm } }
    stage('Test')     { steps { dir('app/server') { sh 'npm ci && npm test' } } }
    stage('Secrets')  { steps { sh 'gitleaks git . --exit-code 1' } }
    stage('Image')    { steps { sh 'docker build -t statusboard-api:${BUILD_NUMBER} app/server' } }
    stage('Scan')     { steps { sh 'trivy image --exit-code 1 --severity HIGH,CRITICAL statusboard-api:${BUILD_NUMBER}' } }
  }
  post { failure { echo 'Notify the team here (email or chat webhook)' } }
}
```

**Predict first.** The secret scan fails. Does the image get built?

<details><summary>Check your prediction</summary>No. Stages run in order and a failure stops the rest. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>buildDiscarder</code> keeps five builds, which saves disk space.
2. <code>dir(&#x27;app/server&#x27;)</code> runs the step in that folder.
3. <code>sh</code> fails the stage when the command's exit code is not 0.
4. <code>post { failure }</code> runs only when something went wrong.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
___ any
```
<details><summary>Check the blanks</summary><code>agent</code></details>

### Project 5: Terraform with the Docker provider (free) or a VPS
Practise the workflow locally before paying for a cloud (lesson 15).
```hcl
# ops/terraform/main.tf
terraform {
  required_providers {
    docker = { source = "kreuzwerker/docker", version = "~> 4.0" }
  }
}
provider "docker" {}

variable "api_tag" {
  type    = string
  default = "dev"
}

resource "docker_network" "app" { name = "statusboard" }

resource "docker_image" "api" {
  name         = "statusboard-api:${var.api_tag}"
  build {
    context = "${path.module}/../../app/server"
  }
}

output "network" { value = docker_network.app.name }   # proof: terraform output network
```
```bash
terraform init && terraform fmt -check && terraform validate
terraform plan -out=tfplan           # read the plan; this is the review step
terraform apply tfplan
terraform destroy                    # teardown, always
```

**Predict first.** What will this Terraform cost to run?

<details><summary>Check your prediction</summary>Nothing. It manages Docker on your own machine, so you can practise plan, apply and destroy for free. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The version <code>~&gt; 3.0</code> allows updates within version 3.
2. The variable chooses the image tag.
3. <code>plan -out</code> saves the plan, and <code>apply tfplan</code> does exactly that.
4. The output is a value you can show as proof.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
type    = ___
```
<details><summary>Check the blanks</summary><code>string</code></details>

### Project 5b: Ansible bootstrap that is safe to re-run
The second run must show zero changes. That is the idempotency proof (lesson 16).
```yaml
# ops/ansible/bootstrap.yml
- hosts: prod
  become: true
  tasks:
    - name: Create deploy user
      ansible.builtin.user: { name: deploy, shell: /bin/bash, groups: docker, append: true }
    - name: Key-only SSH, no root login
      ansible.builtin.lineinfile:
        path: /etc/ssh/sshd_config
        regexp: "^#?{{ item.k }}"
        line: "{{ item.k }} {{ item.v }}"
        validate: "sshd -t -f %s"        # refuse to write a broken config
      loop: [{k: PasswordAuthentication, v: "no"}, {k: PermitRootLogin, v: "no"}]
      notify: restart ssh
    - name: Firewall default deny, allow 22 80 443
      community.general.ufw: { rule: allow, port: "{{ item }}", proto: tcp }
      loop: ["22", "80", "443"]
  handlers:
    - name: restart ssh
      ansible.builtin.service: { name: ssh, state: restarted }
```
Copy your public key to the `deploy` user **before** disabling password login, or you lock yourself out.

**Predict first.** You run the playbook twice. What should the second run report?

<details><summary>Check your prediction</summary><code>changed=0</code>. Each task checks first and acts only when something differs. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The deploy user is created and added to the docker group, which is almost as powerful as root.
2. <code>validate</code> tests the SSH file before saving it.
3. <code>notify</code> restarts SSH only if the file changed.
4. The firewall task adds allow rules only; turning the firewall on with a default deny needs one more task.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- name: Create ___ user
```
<details><summary>Check the blanks</summary><code>deploy</code></details>

### Project 6: Kubernetes with config split out and a default-deny policy
Run on minikube or kind (lessons 17 and 18). Start with deny-all, then allow only what the app needs.
```yaml
# ops/k8s/netpol.yml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: default-deny, namespace: statusboard }
spec:
  podSelector: {}                        # every pod in the namespace
  policyTypes: [Ingress, Egress]         # nothing in or out until allowed
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: api-to-db, namespace: statusboard }
spec:
  podSelector: { matchLabels: { app: db } }
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: api } } }]
      ports: [{ port: 5432 }]
```
```bash
minikube start --cni=calico            # policies need a CNI that enforces them
kubectl create ns statusboard
kubectl apply -f ops/k8s/
kubectl -n statusboard get pods,svc
```

**Predict first.** After both policies are applied, can the API reach the database?

<details><summary>Check your prediction</summary>Not yet. The second policy lets the database receive, but the first blocks the API from sending. It also needs an egress rule, plus DNS. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The empty selector covers every pod in the namespace.
2. Listing both types with no rules denies both directions.
3. The database accepts traffic only from pods labelled <code>api</code> on 5432.
4. <code>--cni=calico</code> matters, because without it policies are ignored.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
policyTypes: [Ingress, ___]         # nothing in or out until allowed
```
<details><summary>Check the blanks</summary><code>Egress</code></details>

### Project 6b: Argo CD application (GitOps pull model)
Git holds the desired state and a controller in the cluster pulls it. If someone edits the cluster by hand, Argo reverts it (lesson 12).
```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata: { name: statusboard, namespace: argocd }
spec:
  project: default
  source:
    repoURL: https://github.com/<you>/statusboard-manifests.git   # a separate manifests repo is cleaner
    targetRevision: main
    path: k8s
  destination: { server: https://kubernetes.default.svc, namespace: statusboard }
  syncPolicy:
    automated: { prune: true, selfHeal: true }    # remove deleted objects, undo manual drift
```

**Predict first.** You delete a Deployment by hand. What does Argo CD do?

<details><summary>Check your prediction</summary>It creates it again, because <code>selfHeal</code> is on and Git still says it should exist. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>repoURL</code> and <code>path</code> say where the desired state is.
2. <code>destination</code> says which cluster and namespace.
3. <code>prune: true</code> removes objects that were deleted from Git.
4. To change something, change Git.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
repoURL: https://github.com/<you>/statusboard-___.git   # a separate manifests repo is cleaner
```
<details><summary>Check the blanks</summary><code>manifests</code></details>

### Project 7: Prometheus alert and a k6 load test
Know it is down before a user tells you, and know how much load it takes (lesson 19).
```yaml
# ops/monitoring/alerts.yml
groups:
  - name: statusboard
    rules:
      - alert: ApiDown
        expr: probe_success{job="blackbox-api"} == 0
        for: 2m                              # avoid paging on a single blip
        labels: { severity: critical }
        annotations: { summary: "Statusboard API unreachable for 2 minutes" }
```
```javascript
// ops/scripts/load.js  run with: k6 run ops/scripts/load.js
import http from 'k6/http';
import { check, sleep } from 'k6';
export const options = {
  stages: [{ duration: '30s', target: 5 }, { duration: '1m', target: 15 }, { duration: '30s', target: 0 }],
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<500'] },  // test fails if breached
};
export default function () {
  const r = http.get(`${__ENV.BASE || 'http://localhost:8080'}/api/health`);
  check(r, { 'status 200': (x) => x.status === 200 });
  sleep(1);
}
```

**Predict first.** The site is down for 90 seconds. Do you get paged?

<details><summary>Check your prediction</summary>No. The alert waits for two full minutes, so short blips do not wake anyone. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>probe&#95;success == 0</code> means the outside check failed.
2. The severity label decides who is told.
3. The load test rises to 15 users and back down.
4. The thresholds make k6 fail if errors reach 1 percent or p95 reaches 500 ms.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
for: 2m                              # avoid ___ on a single blip
```
<details><summary>Check the blanks</summary><code>paging</code></details>

### Project 8: Backup and a real restore test
A backup you have never restored is a hope, not a backup. Write down your RPO (how much data you can lose) and RTO (how long recovery may take).
```bash
#!/usr/bin/env bash
set -euo pipefail                                    # stop on error, unset var, pipe failure
STAMP=$(date +%F-%H%M)
docker compose exec -T db pg_dump -U postgres status | gzip > "/backups/status-$STAMP.sql.gz"
find /backups -name 'status-*.sql.gz' -mtime +14 -delete       # keep 14 days
# restore drill into a throwaway container, then check a row count
docker run -d --name restore-test -e POSTGRES_PASSWORD=x postgres:16-alpine && sleep 8
gunzip -c "/backups/status-$STAMP.sql.gz" | docker exec -i restore-test psql -U postgres -c 'create database status' >/dev/null || true
gunzip -c "/backups/status-$STAMP.sql.gz" | docker exec -i restore-test psql -U postgres -d status -q
docker exec restore-test psql -U postgres -d status -tc 'select count(*) from services'
docker rm -f restore-test
```
Copy backups off the server too (another machine or object storage). A backup on the same disk dies with the disk.

**Predict first.** Which line proves the backup is good?

<details><summary>Check your prediction</summary>The <code>count(&#42;)</code> from the restored copy. A sensible number means the data came back. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>set -euo pipefail</code> makes the script stop if <code>pg&#95;dump</code> fails, even inside a pipe.
2. The file name has the date and time, and files older than 14 days are deleted.
3. A temporary Postgres container is the test target, so real data is safe.
4. The container is removed at the end.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
set -euo pipefail                                    # ___ on error, unset var, pipe failure
```
<details><summary>Check the blanks</summary><code>stop</code></details>

### A single verify script for every proof line
One command that runs all the proofs. Run it after every change, and in CI against a staging copy.
```bash
#!/usr/bin/env bash
# ops/scripts/verify.sh  usage: BASE=https://status.example.org ./verify.sh
set -u
BASE="${BASE:-http://localhost:8080}"; fail=0
HOST=$(echo "$BASE" | sed -E 's#^https?://##; s#[:/].*##')   # the name only: no scheme, port or path
check() { if eval "$2" >/dev/null 2>&1; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
check "health endpoint returns ok"   "curl -fsS $BASE/api/health | grep -q ok"
check "web page loads"               "curl -fsS $BASE/ | grep -qi '<html'"
check "API port is not public"       "! curl -fsS --max-time 3 http://$HOST:5000/api/health"
check "security headers present"     "curl -sI $BASE/ | grep -qi 'x-content-type-options'"
check "no env file tracked in git"   "[ -z \"\$(git ls-files | grep -E '(^|/)\\.env$')\" ]"
exit $fail
```

**Predict first.** Three checks pass and two fail. What does the script return?

<details><summary>Check your prediction</summary>1. It runs all five, prints each result, and then exits with <code>fail</code>. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>BASE</code> has a default, so the same script tests local and live sites.
2. <code>check</code> takes a name and a command, and looks only at the exit code.
3. The <code>!</code> turns "cannot connect" into a pass for the port that must be closed.
4. The last check makes sure no <code>.env</code> file is in Git.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
exit $___
```
<details><summary>Check the blanks</summary><code>fail</code></details>

### Cost control and teardown on AWS
Run before you create resources, and again after you destroy them.
```bash
aws budgets describe-budgets --account-id "$(aws sts get-caller-identity --query Account --output text)"   # is an alarm set?
terraform destroy -auto-approve                     # tear down what Terraform created
# find leftovers by tag; empty output means clean
aws resourcegroupstaggingapi get-resources --tag-filters Key=project,Values=statusboard \
  --query 'ResourceTagMappingList[].ResourceARN'
aws ec2 describe-volumes --filters Name=status,Values=available --query 'Volumes[].VolumeId'   # orphaned disks that still bill
```

**Predict first.** <code>terraform destroy</code> succeeded. Why look for leftovers?

<details><summary>Check your prediction</summary>Things made by hand or by other services are not in Terraform's state, and they keep costing money. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first command shows whether a budget alarm exists.
2. The tag search lists what still carries the project's tag. It can show recently deleted items for a while.
3. <code>available</code> volumes are disks attached to nothing.
4. <code>-auto-approve</code> skips the question, so check which account you are in first.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
terraform ___ -auto-approve                     # tear down what Terraform created
```
<details><summary>Check the blanks</summary><code>destroy</code></details>

### An ADR in five lines
Keep decisions short and dated so you can defend them later.
```markdown
# ADR-003: Docker Compose on one VPS for production
Date: 2026-12-05. Status: accepted.
Context: about 12 requests per second, one operator, a small budget.
Decision: Compose plus Caddy plus systemd, not Kubernetes.
Consequences: simple to run; no autoscaling; revisit if traffic grows 10 times.
```

**Predict first.** When should this decision be looked at again?

<details><summary>Check your prediction</summary>When traffic grows ten times. The ADR says so, which makes it easy to know when it no longer fits. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The context gives numbers: 12 requests a second, one operator.
2. The decision names what was chosen and what was not.
3. The consequences admit the loss, no autoscaling.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Context: about 12 ___ per second, one operator, a small budget.
```
<details><summary>Check the blanks</summary><code>requests</code></details>

### Tag, push, and view the timeline
Tags make your history demo-able.
```bash
git tag -a project-03-ci -m "CI green, secret scan blocks, branch protection on"
git push origin project-03-ci
git log --oneline --decorate --graph -15      # shows the tags along the history
git switch --detach project-02-docker         # time travel to a known good state
git switch main                               # and back
```

**Predict first.** After <code>git switch --detach</code>, you make a commit and switch back. Where is it?

<details><summary>Check your prediction</summary>On no branch. Git warns you, and it can be lost. Make a branch first if you want to keep work. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>-a -m</code> creates a tag with a message, a date and an author.
2. Tags are not sent by a normal push, so it is pushed by name.
3. <code>--decorate --graph</code> shows tags along the history.
4. <code>git switch main</code> brings you back.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git push ___ project-03-ci
```
<details><summary>Check the blanks</summary><code>origin</code></details>

## Try it
### Lab 1: Containerize Statusboard and prove it
Goal: run the three tiers with Compose, and prove data survives a restart.
1. Create the repo with the scaffold command above. Write the small API (`/api/health`, `/api/services`) and a one-page web UI, or fork any tiny client, API and database app.
2. Add the multi-stage non-root Dockerfile and a `.dockerignore` (`node_modules`, `.git`, `.env`).
3. Write `compose.yml` with the db healthcheck and `depends_on: condition: service_healthy`. Publish only the Nginx port.
4. Run `docker compose up --build -d`, add a service in the UI, then run `docker compose down` and `docker compose up -d`.
5. Tag it: `git tag project-01-compose`.

**Verify:** `curl -fsS localhost:8080/api/health` prints `{"status":"ok"}`; `docker compose exec api whoami` prints `node` (not root); after the down and up, `curl -s localhost:8080/api/services` still lists the service you added; `curl --max-time 3 localhost:5000` fails because the API port is not published.

### Lab 2: CI that blocks bad changes
Goal: a pull request cannot merge if tests fail, a secret is committed, or the image has HIGH vulnerabilities.
1. Push the repo to GitHub. Add `ci.yml` and `image.yml` from the examples above.
2. Turn on branch protection for `main` and mark `test` and `secrets` as required checks.
3. Open a PR that adds a made-up key: `printf 'aws_access_key_id = AKIA%s\n' "$(LC_ALL=C tr -dc 'A-Z2-7' </dev/urandom | head -c 16)" > leak.txt`. Scanners skip AWS's own `...EXAMPLE` keys on purpose, so make a random fake one. Watch the secrets job fail. Remove it and force-push the fix.
4. Open another PR that adds an unused variable plus a failing test. Watch `test` fail.
5. Change the base image to `node:14` (old and vulnerable) and watch the Trivy step fail. Revert it.
6. Remember a committed secret stays in history: for real keys, rotate them, do not just delete the line.

**Verify:** `gh pr checks <number>` shows a failing check for each of the three bad PRs, and the GitHub merge button says "Merging is blocked". After the fixes the same command shows all checks passing.

### Lab 3: Deploy, then monitor, then break it
Goal: a push reaches a server by itself, and you see an outage in monitoring.
1. Get a server: Oracle Always Free, a cheap VPS, or a local VM (VirtualBox with a bridged network). Run the Ansible `bootstrap.yml` to create the `deploy` user and enable the firewall.
2. Add the `deploy.yml` job with a dedicated SSH key that only the deploy user has.
3. Add Uptime Kuma (`docker run -d -p 3001:3001 -v kuma:/app/data louislam/uptime-kuma:1`) with two monitors: the web page and `/api/health`.
4. Change visible UI text, push to `main`, and time how long until the page changes with no manual SSH.
5. Run `docker compose stop api` on the server, wait for the monitor to go red, then `start` it and watch it recover.
6. Tag: `project-04-cd`.

**Verify:** `ansible prod -m ping` prints `pong`; running the bootstrap playbook a second time reports `changed=0`; `ssh root@<ip>` is refused; after the push, `curl -s http://<ip>/ | grep "<your new text>"` matches; Kuma shows the outage and the recovery with timestamps.

### Lab 4: Kubernetes, GitOps and a bad release
Goal: run Statusboard on a local cluster, deploy by Git only, ship a bad version, and roll back through Git.
1. `minikube start --cni=calico` (or `kind create cluster`). Write manifests for the namespace, db with a PVC, api and web, plus ConfigMap and Secret. Load images with `minikube image load` or push to GHCR.
2. Add the default-deny and `api-to-db` NetworkPolicies, and a ServiceAccount for the app with no extra permissions.
3. Install Argo CD, create the `Application` above pointing at your manifests folder with `selfHeal: true`.
4. Edit the image tag in Git to a version that fails its readiness probe (for example a bad `CMD`). Watch the rollout stall while the old pods keep serving.
5. Run `git revert` on that commit, push, and watch Argo restore the good state.
6. Run `kubectl -n statusboard scale deploy/web --replicas=5` by hand and watch Argo undo it.

**Verify:** `kubectl -n statusboard get pods` shows all Running; `kubectl -n statusboard run t --rm -it --image=busybox --restart=Never -- nc -zv -w 3 db 5432` fails (blocked, test pod has no allowed label); `kubectl -n statusboard get deploy/web -o jsonpath='{.spec.replicas}'` returns the Git value again after Argo corrects your manual scale; `kubectl auth can-i get secrets -n statusboard --as=system:serviceaccount:statusboard:app` prints `no`.

### Lab 5: Capstone, one push to a monitored, secured, load-tested HTTPS service
Goal: assemble projects 1 to 9 into one pipeline and document it as if for a hiring manager.
1. Choose the production target: Compose plus Caddy on a VPS (simpler, mirrors the single-box runbook approach) or the Kubernetes cluster. Write an ADR saying why.
2. Get a free DuckDNS name pointing at the server **before** starting Caddy, otherwise certificate issuance loops. Put a Caddyfile in front: HTTPS, HSTS (start with a short max-age), `X-Content-Type-Options`, and proxy `/api` to the app.
3. Harden the server (Ansible): key-only SSH, root login off, ufw with only 22, 80 and 443, fail2ban, automatic security updates. Do not expose database or Grafana ports; reach Grafana over an SSH tunnel.
4. Add Prometheus with the blackbox exporter, node exporter and a Grafana dashboard with up status, latency and CPU, plus the `ApiDown` alert.
5. Schedule the backup script and run the restore test. Write the RPO and RTO in the README.
6. Run the k6 script and watch CPU rise on the dashboard. Fix one finding from the run (for example raise a connection pool limit) and re-run.
7. Run a 20-minute incident drill: leak a fake key into a commit, rotate it, review logs, and write a lessons-learned note (prepare, detect, analyse, contain, eradicate, recover, learn).
8. Write the README with the architecture diagram, all proof commands, three "what broke" stories, cost and teardown, and known gaps. Tag `project-10-capstone`, then record a 5-minute screen demo.

**Verify:** `curl -sI https://<yourname>.duckdns.org | head -1` prints `HTTP/2 200` and shows `strict-transport-security`; `nmap -p- <ip>` shows exactly ports 22, 80 and 443 open; `./ops/scripts/verify.sh` prints only PASS lines; Prometheus **Targets** page shows all targets UP; `k6 run ops/scripts/load.js` ends with thresholds passed; the restore test prints the expected row count.

## Common mistakes
- **The app works locally but not in the container** — it binds to `127.0.0.1` or uses `localhost` for the database → bind to `0.0.0.0` and use the Compose service name (`db`) as the host.
- **API crashes at startup with a connection error** — Compose started it before the database was ready → add a healthcheck on the database and `depends_on` with `condition: service_healthy`.
- **Pods show `ImagePullBackOff`** — the image exists only on your laptop → push to a registry (or `minikube image load`) and use the exact name and tag in the manifest.
- **"Secure" pipeline is always green** — the scanner exits 0 on findings (`exit-code: 0`, or `continue-on-error: true` left in from a demo) → set a non-zero exit at a threshold and prove it with a deliberately bad commit.
- **Deleted secret still leaks** — it remains in Git history and in forks → rotate the credential immediately, then clean up; prevention is `.gitignore`, a pre-commit hook and a CI scan.
- **Locked out of the server** — password login or root login was disabled before your key was installed → test a second SSH session with the key first, and keep console access to the provider.
- **First HTTPS deploy hangs** — DNS did not point at the server when Caddy started, or port 80 is blocked (the challenge needs it) → fix DNS and `ufw status`, then check `docker compose logs caddy`.
- **Surprise cloud bill** — NAT gateway, load balancer, RDS, EKS control plane or orphaned EBS volumes left running → set a budget alarm first, tag resources, run `terraform destroy`, then check for available volumes.
- **"Just for debugging" port mappings stay forever** — Postgres or Redis published on the host → use an SSH tunnel or `docker exec` instead, and revert the mapping straight away.
- **502 from the proxy** — the API replicas are failing health checks or crash-looping → run `compose ps`, then `logs api --tail 100`; check the database or pooler first because it often appears as an API fault.
- **Redis or cache evicts critical keys** — an eviction policy removes data you needed for correctness such as idempotency keys → give correctness-critical data its own instance with `noeviction`.
- **Terraform plan shows surprise destroys** — state drift or a renamed resource → read the plan, use `moved` blocks or `terraform import`, never apply a plan you have not read.
- **Pipeline cannot deploy after a "harmless" cleanup** — permissions of the workflow token were reduced, or a secret was renamed → check `permissions:` and secret names, and give each job only what it needs.
- **Project is impressive but nobody can run it** — no README proof, undocumented env vars → add `.env.example`, exact run commands and a verify script; test them on a clean machine or fresh clone.
- **Everything stalls on tool polish** — rebuilding the same lab to look nicer → freeze scope, tag the working state, and move to the next project; depth comes from the failures, not the screenshots.

## Security notes
- **Least privilege everywhere:** workflow `permissions:` set to `contents: read` by default; a deploy key that can only reach one server and one folder; a database role that is not the admin; a Kubernetes ServiceAccount with only the verbs it needs; a non-root `deploy` user on the host.
- **No secrets in Git:** `.env` and `*.pem` in `.gitignore`, a committed `.env.example` with blanks, gitleaks as a pre-commit hook and in CI (CI is the backstop because local hooks can be skipped). Use GitHub environment secrets, Docker secrets or a secret manager. Treat any leaked key as compromised and rotate it.
- **Long-lived credentials are the real risk:** prefer short-lived tokens and OIDC federation to a cloud over static access keys in CI (lesson 13).
- **Gates that block:** dependency audit, image scan, IaC scan (Checkov or tfsec), SAST and a baseline DAST scan against staging only, each with a defined failing threshold. Review and expire any "temporary" exception.
- **Hardened images and hosts:** pinned slim or distroless bases, multi-stage builds, `USER` non-root, read-only filesystems where possible, ufw default-deny, key-only SSH, fail2ban, unattended security upgrades.
- **Reduce the blast radius:** keep databases and caches on an internal network only, NetworkPolicy default-deny in Kubernetes, never run workloads as `cluster-admin`, never expose Grafana or admin panels publicly (tunnel or basic auth plus MFA).
- **Kubernetes Secrets are only base64:** protect them with RBAC and an external secret manager so Git holds references, not values.
- **Be careful with debug output:** verbose logging of request headers in CI can print tokens into artifacts. Use quiet flags, mask secrets and limit artifact access.
- **Logs and recovery:** keep logs long enough to investigate older compromises, ship them off the host, keep backups off-site and **test restores**. Document service restart order so recovery is not guesswork.
- **TLS and headers:** HTTPS everywhere, HSTS introduced with a small max-age first (a long one with subdomains cannot be easily undone), plus content-type and frame protections.
- **Practise only on systems you own:** run scans and drills against your own lab and staging. Never aim DAST or load tests at systems you do not own or have permission to test.
- **Do not publish sensitive material:** screenshots and READMEs should hide IP addresses you want private, account IDs and tokens. Use example domains where possible.

## Interview questions
**Q:** Walk me through a project you built end to end.
**A:** Use the story shape: the problem, the architecture and why, one real failure with its cause and fix, a number showing the result, and what you would improve. Keep to two minutes unless asked to go deeper.

**Q:** What is the difference between continuous delivery and continuous deployment?
**A:** Delivery keeps every change releasable and deploys on a human decision. Deployment ships every passing change automatically. Both need strong tests and fast rollback.

**Q:** Why run the app manually before automating it?
**A:** You learn its ports, dependencies, config and build steps. Automating something you do not understand just hides the failure inside a pipeline.

**Q:** How do you prove a security scan in your pipeline actually works?
**A:** Feed it a known-bad input on purpose, such as a fake key or an old vulnerable base image, and confirm the build fails. A scanner that exits 0 on findings is only a report.

**Q:** Push versus pull deployment: what is the difference?
**A:** In push, the CI server runs commands against the target. In pull (GitOps), a controller in the cluster such as Argo CD watches Git and applies it, and it also reverts manual drift. Pull gives an audit trail and a smaller credential surface.

**Q:** Docker Compose on one server or Kubernetes: how do you choose?
**A:** Pick the simplest thing that meets the need. Moderate traffic, one operator and one box suit Compose with a proxy and good monitoring. Kubernetes pays off with many services, multiple teams, autoscaling or multi-node resilience.

**Q:** A deploy passed CI but the site is down. What do you do first?
**A:** Check what changed and roll back to the last good tag to restore service, then investigate. Look at the proxy, container status and logs in that order, and check the database first because it often shows up as an API fault.

**Q:** How do you keep cloud costs under control in a learning project?
**A:** Set a budget alarm before creating anything, tag resources, use free tiers or local tools, write the teardown command first and run it the same day. Check for leftovers such as orphaned volumes and idle load balancers.

**Q:** What is idempotency, and how did you verify it in your Ansible or Terraform work?
**A:** Running the same code repeatedly produces the same state without extra changes. For Ansible the second run should report no changes; for Terraform a second `plan` should show nothing to do.

**Q:** What are RPO and RTO, and what did you set for your project?
**A:** RPO is how much data loss is acceptable, RTO is how long recovery may take. For a nightly backup the RPO is about 24 hours, and the RTO is the measured time of your restore drill.

**Q:** A secret was committed by mistake. What is the right response?
**A:** Treat it as compromised: rotate the credential first, then remove it from history and review access logs for misuse. Deleting the line is not enough because others may have cloned or forked.

**Q:** Why tag container images with the commit SHA instead of only `latest`?
**A:** A unique tag makes every deploy traceable and rollback precise. `latest` is just a moving label and does not tell you what is running.

**Q:** What would you monitor first for a small web app?
**A:** Availability of the user-facing page and the health endpoint, request latency and error rate, plus host CPU, memory and disk. Alert on user impact with a short delay to avoid noise from single blips.

**Q:** Your pipeline takes 25 minutes. How do you speed it up without weakening it?
**A:** Cache dependencies and image layers, run independent jobs in parallel (tests, scans), run fast checks first and heavy ones later, and limit expensive scans to the right triggers. Do not remove the gates.

**Q:** How do you decide what goes in the README of a DevOps project?
**A:** Purpose, architecture diagram, run commands, proof commands, what broke and how you fixed it, cost and teardown, and known gaps. A stranger should reproduce it without asking you.

**Q:** Why do health signals like Running pods and a green pipeline not prove security?
**A:** They measure function, not exposure. An open security group, an over-privileged service account or a non-blocking scanner can all exist alongside perfect health, so security needs its own checks and proofs.

## Quiz
### What makes a project step "done" in this course?
- [ ] The code is merged to main
- [x] A command with an expected output proves it works
- [ ] A screenshot is saved in the README
- [ ] The pipeline shows a green badge

> A testable proof line removes ambiguity; a green badge or merge alone can hide a broken or insecure result.

### Which order of stages is the sensible build order for the ladder?
- [ ] Kubernetes, then Docker, then manual run, then CI
- [ ] CI, then Terraform, then run it manually
- [x] Run by hand, containerize, CI, CD, IaC, orchestration, observability, security hardening
- [ ] Monitoring first, then everything else

> Each stage assumes the previous one works, so skipping ahead just moves a basic bug into a harder environment.

### A Trivy step in your workflow runs with `exit-code: "0"`. What is the effect?
- [ ] The scan is skipped
- [ ] The build fails on any finding
- [x] The scan reports findings but never blocks the build
- [ ] It scans only the Dockerfile

> Exit code 0 means success to CI regardless of findings, so it is a report, not a gate.

### Why does the `api` service use `depends_on` with `condition: service_healthy`?
- [ ] To make the images build faster
- [x] So it starts only after the database passes its healthcheck
- [ ] To publish the database port to the host
- [ ] To restart the database when the API crashes

> Plain `depends_on` waits only for the container to start; the healthcheck condition waits until the database accepts connections.

### You disabled SSH password login but cannot connect. The most likely cause?
- [ ] The firewall allows port 22
- [ ] The key is too short
- [x] Your public key was not installed on the server before password login was turned off
- [ ] fail2ban is disabled

> The usual lockout is turning off passwords before verifying that key-based login works in a second session.

### First HTTPS deploy with Caddy keeps retrying certificate issuance. What do you check first?
- [ ] The Docker image size
- [ ] The Grafana dashboard JSON
- [x] That DNS points at the server and port 80 is reachable
- [ ] The Terraform version

> The ACME HTTP challenge needs the domain to resolve to the server and port 80 open, even though traffic later uses 443.

### What does `selfHeal: true` do in an Argo CD Application?
- [ ] It rewrites your Git history
- [x] It reverts manual changes in the cluster back to what Git declares
- [ ] It restarts the Argo CD pods nightly
- [ ] It scans images for vulnerabilities

> Self-heal compares live state to Git and corrects drift, which is a core GitOps benefit.

### Which backup practice makes the backup trustworthy?
- [ ] Storing it on the same disk for speed
- [ ] Running it once at project start
- [x] Copying it off the server and regularly restoring it into a test container
- [ ] Compressing it with a stronger algorithm

> Only a tested restore proves the backup works, and an off-server copy survives the loss of the machine.

### A key was committed and pushed. What is the correct first action?
- [ ] Delete the line and commit again
- [ ] Make the repository private
- [x] Rotate the credential, then clean up history and review access logs
- [ ] Wait to see if anyone uses it

> Git history, clones and forks keep the secret, so only rotation makes it harmless.

### Which statement about NetworkPolicy in a local cluster is correct?
- [ ] It works on any cluster without extra setup
- [ ] It encrypts traffic between pods
- [x] It needs a network plugin that enforces it, and a default-deny plus explicit allows is a common pattern
- [ ] It replaces RBAC

> Policies are only enforced if the CNI supports them (for example Calico); default-deny then selective allow limits lateral movement.

### Which is the best way to avoid surprise cloud costs in a learning project?
- [ ] Remember to delete resources at the end of the month
- [x] Set a budget alarm, tag resources, write teardown first, and check for orphaned volumes after destroy
- [ ] Use the largest instance so work finishes faster
- [ ] Keep one environment running for future demos

> Cost control is a habit set before creating resources; leftovers such as unattached volumes and idle load balancers keep billing.

### Recall (Git): what does a tag mark?
- [ ] A server
- [ ] A password
- [ ] A branch merge
- [x] A specific commit
> Tags name commits.

### Recall (CI/CD): what makes a gate a gate?
- [ ] It is pretty
- [ ] It is slow
- [x] It can fail the build
- [ ] It is optional
> Gates block.

### Recall (DevSecOps): what is shift left?
- [ ] Deleting tests
- [x] Checking security earlier
- [ ] Moving servers
- [ ] Logging less
> Earlier is cheaper.

## Cheat sheet
| Command / term | What it does |
|---|---|
| Statusboard | The running three-tier app reused across all projects |
| Proof line | A command plus expected output that shows a step works |
| `git tag project-NN-name` | Saves a working state you can return to |
| `git switch --detach <tag>` | Time travel to a tagged state without moving a branch |
| `docker compose up --build -d` | Build and start the whole stack in the background |
| `depends_on: condition: service_healthy` | Start a service only after its dependency passes its healthcheck |
| `docker compose logs <svc> --tail 100` | First look at why a service is failing |
| `USER node` / non-root user | Stops the container process running as root |
| Multi-stage build | Keeps build tools out of the final image |
| `npm ci` | Install exact lockfile versions for reproducible builds |
| `npm audit --audit-level=high` | Fail on high or critical dependency issues |
| gitleaks | Detects secrets in code and history, in hook and in CI |
| Trivy `exit-code: "1"` | Makes the image scan block the pipeline |
| Branch protection | Required checks stop a red PR from merging |
| `permissions: contents: read` | Least-privilege default for the workflow token |
| `terraform plan -out=tfplan` | Preview and save changes so apply runs exactly what you reviewed |
| `terraform destroy` | Tear down everything Terraform created |
| Idempotent | Re-running makes no further changes (Ansible `changed=0`) |
| `ansible prod -m ping` | Checks inventory, keys and connectivity |
| NetworkPolicy default-deny | Blocks all pod traffic until you allow specific flows |
| Argo CD `selfHeal` | Reverts manual cluster edits to match Git |
| `kubectl auth can-i` | Tests what an identity may do (least-privilege proof) |
| `probe_success` | Prometheus blackbox metric for up or down checks |
| k6 thresholds | Make a load test pass or fail on error rate and p95 latency |
| RPO / RTO | Acceptable data loss and acceptable recovery time |
| `pg_dump` plus restore drill | Backup you have actually proven can be restored |
| HSTS | Tells browsers to use HTTPS only; start with a small max-age |
| ufw 22/80/443 | Default-deny firewall with only the needed ports open |
| ADR | Short written record of why you chose an approach |
| `verify.sh` | One script running every proof after each change |

## Go deeper
- [Ten Pet Projects](#pet-projects) gives smaller builds on real machines, and [Real-World AI Projects](#real-world-projects) gives the AI-flavoured equivalents; use this module for the capstone-sized pipelines.
- Securing DevOps: Security in the Cloud (Julien Vehent) — practical pipeline, logging, detection and incident case studies, and why a missed control becomes a breach.
- DevOps for Finance: Reducing Risk Through Continuous Delivery — how continuous delivery and audit trails reduce risk in regulated settings.
- Effective DevOps with AWS (Nathaniel Felsen) — building an AWS delivery pipeline, infrastructure as code and monitoring step by step.
- DevOps with Kubernetes (Saito, Lee and Wu) — running, scaling and monitoring applications on Kubernetes.
- AXEL DevOps Runbook (team project) — single-VPS operations: TLS, pooling, monitoring, backups, restore drills and the on-call decision tree.
- DevSecOps Mega Project and End to End DevSecOps series (video courses) — a three-tier app taken from manual run to Terraform, containers, Kubernetes manifests and a secured pipeline.
- DevSecOps incident labs and TryHackMe DevSecOps walkthroughs (video) — why green pipelines hide flaws, plus DAST, dependency and secure GitOps practice.
- Jenkins end-to-end CI/CD with Argo CD (video) — webhooks, Docker agents, image tags and pull-based delivery for the interview narrative.
- Full Stack AI DevOps course, DevOps Engineering Course for Beginners, and Learn Docker with Node.js (videos) — beginner-friendly Docker, Kubernetes and CI walkthroughs for the early projects.
- https://docs.docker.com/ — Dockerfile, Compose and security references.
- https://kubernetes.io/docs/ — manifests, NetworkPolicy, RBAC and tutorials.
- https://docs.github.com/en/actions — workflow syntax, permissions and environments.
- https://developer.hashicorp.com/terraform/docs — Terraform language and providers.
- https://argo-cd.readthedocs.io/ — Argo CD applications and sync policies.
