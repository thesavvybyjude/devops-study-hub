---
id: jenkins
title: Jenkins
group: CI/CD
order: 12
level: intermediate
time: 8h
summary: Run your own free automation server that builds, tests, scans and ships your code on every push, with the whole pipeline written as code in a Jenkinsfile.
clear: true
---
## Overview
Jenkins is an open-source automation server written in Java. It has existed since 2004 (it started life as Hudson), you host it yourself, and it has well over a thousand plugins. You tell it "when this repository changes, run these steps", and it checks out the code, builds it, runs tests and scanners, packages a container image, and reports a green or red result with a full log. Think of it as a tireless junior engineer who repeats the same release checklist on every commit and never skips a step.

In the DevOps pipeline Jenkins sits in the middle: Git is on its left (the trigger and the source of truth) and a container registry, a Kubernetes cluster or a GitOps tool such as Argo CD is on its right (where the output goes). Jenkins is a **CI server first**. It can also do delivery, but the modern pattern is for Jenkins to build and publish an artifact and then hand off to a pull-based deploy tool, so the build system never holds cluster-admin credentials.

The vocabulary is small. A **controller** (older name: master) stores configuration, credentials and history, and schedules work. **Agents** (older name: slaves) are the machines or containers that actually run the steps. A **job** is a unit of work, a **build** is one numbered run of it, and a **pipeline** is a job defined by a `Jenkinsfile` kept in your repository. A **plugin** adds features. A **workspace** is the temporary folder a build runs in. An **executor** is a slot that runs one build at a time.

After this lesson you will be able to install Jenkins on Ubuntu or in Docker, write declarative pipelines with stages, parameters, parallel steps, approvals and notifications, use ephemeral Docker agents, keep secrets in the credentials store, add Gitleaks, SonarQube and Trivy security gates, harden the server, and explain when GitHub Actions or GitLab CI is the better choice.

**You will be able to:**
- Explain controller, agents and executors, and why builds should not run on the controller.
- Write a declarative Jenkinsfile with agent, options, stages, parameters, parallel stages and post actions.
- Use credentials safely, run builds in Docker agents and trigger by webhook.
- Harden and operate Jenkins: HTTPS, JCasC, backups and the GitOps hand-off.

**Before you start:** You have read the CI/CD module ([CI/CD](#cicd)) and can run containers ([Docker](#docker)). You can read a short Groovy-style block.

## Why it matters
**Before:** a developer finishes a feature, runs tests on their laptop (or forgets to), builds an image by hand, pushes it with a personal password, and tells a colleague on WhatsApp to redeploy. Bugs reach the main branch for days, nobody knows which commit is running, and the release only works on one person's machine.

**After:** every push triggers the same scripted path: checkout, compile, test, secret scan, code-quality gate, image build, vulnerability scan, push to a registry, and a Slack message. A failing step stops the line and the main branch stays deployable. The steps are written in a `Jenkinsfile` that is reviewed in pull requests like any other code, so the process itself is versioned and repeatable.

**Real-world example:** a three-tier web app (React front end, Node API, MySQL) with a Jenkins pipeline that runs `Gitleaks` for committed secrets, `SonarQube` for code issues with a quality gate (for example zero new vulnerabilities and at least 80 percent coverage), `Trivy` for vulnerable dependencies and images, and only then pushes images to a registry. That is a very common portfolio and job-interview project because it shows security shifted left into CI.

## Diagram
```mermaid
flowchart LR
    DEV["Developer pushes code"] --> GIT["Git repo with Jenkinsfile"]
    GIT -->|webhook| CTRL["Jenkins controller"]
    CTRL -->|schedules stage| AGT["Ephemeral Docker agent"]
    AGT --> BUILD["Build and test"]
    BUILD --> SCAN["Gitleaks Sonar Trivy"]
    SCAN --> IMG["Docker build and tag"]
    IMG --> REG["Container registry"]
    REG --> MAN["Update manifest tag in Git"]
    MAN --> ARGO["Argo CD syncs cluster"]
    CTRL -.->|post actions| SLACK["Slack or email alert"]
    CRED["Credentials store"] -.-> CTRL
```

## Core concepts
### Controller, agents and executors
The controller is the brain: it holds the UI, job configuration, credentials, plugins and build history (all under `JENKINS_HOME`, `/var/lib/jenkins` on Ubuntu packages). Agents are the hands: they run the steps. Keep the controller light and set the built-in node to **0 executors** so nothing builds on the machine that holds your secrets. Reasons to use separate agents: tools with conflicting versions (Java 11 and Java 21, Python 2 and 3), load spreading, and security isolation. An executor is one build slot, so a node with 2 executors runs 2 builds in parallel. Labels (for example `linux` or `docker`) route a job to a capable node with `agent { label 'docker' }`.

<!-- simple: The controller is the manager's office: it plans, stores secrets and history. Agents are the workers who actually do the builds. Executors are how many jobs one worker handles at once. -->
<!-- deep: The controller holds UI, configuration, credentials, plugins and history under JENKINS_HOME. Agents run the build steps, and executors are parallel build slots on a node. Set the controller's own executors to 0 so untrusted build code never runs next to your secrets. -->

### Jobs: Freestyle versus Pipeline
A **Freestyle** job is configured by clicking in the UI. It is fine for a 5-minute experiment, but it is not code, it cannot be reviewed in a pull request, and auditing 100 of them is painful. A **Pipeline** job is defined by a Jenkinsfile in Git, so it is versioned, diffable and reviewable. Other job types you will see: Multibranch Pipeline (one pipeline per branch and per pull request, discovered automatically), Organization Folder (scans a whole GitHub or GitLab org), and Multi-configuration. Rule of thumb: start with Pipeline, use Multibranch once you have more than one branch.

<!-- simple: A Freestyle job is built by clicking, like a note on a sticky pad. A Pipeline job is a recipe written in a file, which can be reviewed, versioned and reused. -->
<!-- deep: Freestyle jobs live only in the controller's configuration. A Pipeline is code (a Jenkinsfile), stored in Git, reviewable and rollable-back. Prefer Pipeline for anything real. -->

### Declarative pipeline skeleton
Declarative syntax is a fixed, validated structure: `pipeline` contains `agent`, optional `environment`, `options`, `triggers`, `parameters`, `stages` and `post`. Each `stage` has `steps`. The skeleton is identical whether you have one stage or ten.
```groovy
pipeline {
  agent any
  stages {
    stage('Hello') { steps { echo 'hello' } }
  }
}
```
**Scripted** pipelines (start with `node { ... }`) are plain Groovy with more freedom and less structure. Default to declarative. Drop into scripted only inside a `script { }` block for a loop or condition that declarative cannot express.

<!-- simple: A declarative pipeline has a fixed shape, like a form: where to run, what to set, then stages with steps. -->
<!-- deep: <code>pipeline</code> contains <code>agent</code>, optional <code>environment</code>, <code>options</code>, <code>triggers</code>, <code>parameters</code>, <code>stages</code> and <code>post</code>. The structure is validated before running, which gives clear errors. -->

### Jenkinsfile, "Pipeline script from SCM" and Script Path
Keep the `Jenkinsfile` in the repository root so the pipeline changes together with the code and can be rolled back with Git. In the job, choose **Pipeline script from SCM**, set the Git URL, credentials (private repos only), the branch (a `main` versus `master` mismatch is a classic failure), and the **Script Path**. The file can have any name and live in any folder, which is handy in a monorepo (`services/api/Jenkinsfile`). Because Jenkins already cloned the repo to read the file, an explicit checkout stage is usually redundant (declarative does an implicit `checkout scm`); it is only needed when the script is pasted into the UI.

<!-- simple: Keep the recipe card in the same box as the code, so they change together and you can roll back both. -->
<!-- deep: Put the Jenkinsfile in the repo root, choose 'Pipeline script from SCM' and set the Script Path (default Jenkinsfile). A wrong path or branch is a common reason a job cannot find the file. -->

### Triggers: webhook versus polling
Jenkins needs to learn that code changed. **Poll SCM** (`H/5 * * * *`) asks Git every few minutes, which wastes API calls and delays builds. A **webhook** makes Git call Jenkins the moment a push or pull request happens, which is faster and cheaper. The `H` in a cron spec means "hash": Jenkins picks a stable minute so 50 jobs do not all fire at :00. Use webhooks in real setups. Polling is acceptable on a laptop lab that has no public URL. Your Jenkins must be reachable from the Git host for a webhook (a reverse proxy, a VPN, or a tunnel such as `cloudflared` for a lab).

<!-- simple: Polling is calling the shop every five minutes to ask if there is news. A webhook is the shop calling you when something changes. -->
<!-- deep: Poll SCM (<code>H/5 * * * *</code>) wastes API calls and delays builds. A webhook (<code>githubPush()</code>) triggers instantly and needs Jenkins reachable from GitHub. A cron trigger covers scheduled builds. -->

### Environment, parameters and built-in variables
`environment { }` sets variables for all steps. `parameters { }` adds a "Build with Parameters" form. Jenkins injects variables such as `BUILD_NUMBER`, `JOB_NAME`, `BUILD_URL`, `WORKSPACE`, `GIT_COMMIT` and `BRANCH_NAME` (multibranch). A very common tag scheme is `myapp:${BUILD_NUMBER}` or the short Git SHA. In a `sh` step, double-quoted Groovy strings interpolate `${VAR}` before the shell runs, while single-quoted strings pass `$VAR` to the shell untouched. That difference matters for secrets (see Security notes).

<!-- simple: Variables are the build's name tags. Parameters are questions it asks you before it starts. -->
<!-- deep: <code>environment { }</code> sets variables, <code>parameters { }</code> adds a Build with Parameters form, and Jenkins injects <code>BUILD_NUMBER</code>, <code>GIT_COMMIT</code> and <code>BRANCH_NAME</code>. Credentials can be bound to environment variables safely. -->

### Docker agents (ephemeral build environments)
With the **Docker Pipeline** plugin, a stage can run inside a throwaway container: `agent { docker { image 'node:22-alpine' } }`. Jenkins starts the container, runs the steps, and deletes it. There is nothing to patch, no idle VM, and upgrading Node is a one-word tag change. Use `agent none` at the top and give each stage its own agent when stages need different toolchains (Maven for the API, Node for the UI). Pin tags (`maven:3.9-eclipse-temurin-21`), never `:latest`, or builds stop being reproducible. Docker is not ideal for heavy stateful workloads such as a production database.

<!-- simple: A Docker agent is a disposable workbench: each stage gets a fresh container with exactly the tools it needs, then it is thrown away. -->
<!-- deep: With the Docker Pipeline plugin, <code>agent { docker { image 'node:22-alpine' } }</code> runs a stage in a throwaway container. Use <code>agent none</code> at the top and choose per stage. -->

### Credentials store
Jenkins stores secrets encrypted, shows them as masked values in logs, and gives each one an **ID** you reference in the Jenkinsfile. Common kinds: Username with password (Docker Hub, Git over HTTPS), Secret text (Sonar token, webhook URL, API token), SSH username with private key, Secret file (kubeconfig), Certificate. Scope them to a folder or a job where possible instead of Global. The ID in the Jenkinsfile must match the ID in Jenkins exactly or the step silently fails to find the credential. Use `withCredentials([...])` so a secret exists only inside the block.

<!-- simple: The credentials store is a safe: Jenkins keeps secrets encrypted, hides them in logs and lets the pipeline use them by ID. -->
<!-- deep: Kinds: username with password, secret text, SSH key, file. Reference them with <code>credentials('id')</code> or <code>withCredentials</code>. Never put secrets in the Jenkinsfile or pass them on a command line, where they show in process lists. -->

### Plugins and their cost
Plugins add Git, Docker Pipeline, SonarQube Scanner, Slack, Kubernetes agents, and more. They are Jenkins' strength and its main maintenance burden: they are separate projects, some are abandoned, and each is attack surface. Install the minimum (Git, Pipeline, Credentials Binding, Docker Pipeline, plus what a feature needs). After installing, restart Jenkins if asked (a plugin that is installed but inactive usually needs a restart, for example `http://host:8080/safeRestart`). Pin and test plugin upgrades on a copy first. **Blue Ocean** is in maintenance mode: it appears in older tutorials, but write the Jenkinsfile by hand and use the classic Stage View or Pipeline Graph View.

<!-- simple: Plugins add abilities and also add things to maintain. Each one is code that can have security fixes. -->
<!-- deep: Install only what you need, keep plugins updated, remove unused ones and read the security advisories. Plugin sprawl is the main maintenance burden of Jenkins. -->

### Post actions, quality gates and approvals
`post { always | success | failure | unstable | aborted | changed | cleanup }` runs after the stages and is where notifications, test report publishing and workspace cleanup belong. A **quality gate** is a pass/fail check, such as SonarQube's verdict, that aborts the pipeline. The SonarQube verdict reaches Jenkins through a webhook from the Sonar server back to `http://<jenkins>:8080/sonarqube-webhook/`, so without it the `waitForQualityGate` step hangs. An `input` step adds a manual approval, which is how **continuous delivery** (human approves release) differs from **continuous deployment** (fully automatic).

<!-- simple: Post actions are the clean-up crew after the show: always, on success, on failure. A quality gate or an approval is a turnstile that holds the pipeline until someone or something says yes. -->
<!-- deep: <code>post { always | success | failure | unstable | cleanup }</code> runs after the stages for notifications and test reports. <code>input</code> pauses for a human. A quality gate stops the pipeline on a bad analysis. -->

### Push versus pull delivery (GitOps hand-off)
In the old model Jenkins ran Ansible or `kubectl apply` to push changes to servers, which means Jenkins holds production credentials and cannot see drift. In the GitOps model Jenkins finishes CI by pushing an image and committing the new tag into a manifest repository. A controller inside the cluster (Argo CD or Flux) pulls from Git and makes the cluster match, even reverting hand edits. Result: no cluster credentials in Jenkins, an audit trail of every deploy in Git history, and clean rollbacks with `git revert`. Typical layout: repo A holds app code, Dockerfile and Jenkinsfile; repo B holds Kubernetes manifests or a Helm chart.

<!-- simple: In the old way Jenkins went out and changed servers itself. In the GitOps way it only updates a note in Git, and a separate agent in the cluster makes the change. -->
<!-- deep: Push delivery means Jenkins holds production credentials. In pull delivery Jenkins commits a new image tag to a manifest repo and Argo CD syncs the cluster, which reduces credential exposure and adds an audit trail. -->

### Shared libraries, JCasC and scaling
When ten repos copy the same 80 lines, move them into a **shared library** (a Git repo with a `vars/` folder, loaded with `@Library('name') _`). **Jenkins Configuration as Code** (JCasC) describes the controller itself (security realm, credentials, tools) in a `jenkins.yaml`, and `jenkins-plugin-cli` installs a pinned list of plugins, so a rebuilt server is identical. At scale you replace static agents with on-demand agents: Docker, or pods through the Kubernetes plugin. Back up `JENKINS_HOME` (jobs, credentials, secrets) and monitor disk, queue length and executor use.

<!-- simple: When ten projects copy the same eighty lines, put them in one shared place. Describe the whole Jenkins setup in a file so a rebuilt server comes up the same. -->
<!-- deep: Shared libraries (a repo with <code>vars/</code>, loaded with <code>@Library('name') _</code>) remove duplication. JCasC describes the controller in YAML. Scale with agents on demand, for example Kubernetes pod agents. -->

## Commands and examples
### Install Jenkins LTS on Ubuntu
Use this on a VM or a spare machine when you want Jenkins as a normal system service. It needs Java 17 or 21; check the Jenkins docs if the repository key has been rotated.
```bash
sudo apt update
sudo apt install -y fontconfig openjdk-21-jre   # Jenkins needs a JRE; 17 and 21 are supported
java -version                                    # confirm Java is found

# add the official stable (LTS) repository, key stored in a keyring file
sudo wget -O /usr/share/keyrings/jenkins-keyring.asc \
  https://pkg.jenkins.io/debian-stable/jenkins.io-2023.key
echo "deb [signed-by=/usr/share/keyrings/jenkins-keyring.asc] https://pkg.jenkins.io/debian-stable binary/" \
  | sudo tee /etc/apt/sources.list.d/jenkins.list > /dev/null

sudo apt update && sudo apt install -y jenkins
sudo systemctl enable --now jenkins              # start now and on every boot
systemctl status jenkins --no-pager              # should say active (running)
sudo cat /var/lib/jenkins/secrets/initialAdminPassword   # first unlock password
```

**Predict first.** Which Java versions does the Jenkins service need? <details><summary>Check your prediction</summary>Java 17 or 21; check the current Jenkins documentation. Not run here: it needs root, apt and network access.</details>

**Trace it.**
1. Install Java.
2. Add the Jenkins repository.
3. Install and start the service.
4. Read the initial admin password.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt install -y ___-jre
```
<details><summary>Check the blanks</summary><code>openjdk-21</code> (or 17)</details>

### Run Jenkins in Docker (the easiest local lab)
Best for a 16 GB laptop: isolated, one command, and the data survives in a named volume.
```bash
docker run -d --name jenkins --restart unless-stopped \
  -p 8080:8080 -p 50000:50000 \
  -v jenkins_home:/var/jenkins_home \
  jenkins/jenkins:lts-jdk21                      # LTS image, JDK 21
# port 8080 = web UI, 50000 = inbound agents
docker logs jenkins 2>&1 | grep -A2 "initialAdminPassword"   # password is printed in the log
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```
Open http://localhost:8080, choose "Install suggested plugins", then create your own admin user (do not stay on the temporary password).

**Predict first.** Why does the Docker run command use a named volume? <details><summary>Check your prediction</summary>So Jenkins data (JENKINS_HOME) survives container removal. Not run here: no Docker.</details>

**Trace it.**
1. Run the container.
2. Mount a volume at /var/jenkins_home.
3. Publish port 8080.
4. Read the admin password from logs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run -d --name jenkins -v jenkins_home:/var/___ -p 8080:8080 jenkins/jenkins:lts
```
<details><summary>Check the blanks</summary><code>jenkins_home</code></details>

### Jenkins image that can run Docker commands
To build images from pipelines you need a Docker CLI inside Jenkins and access to the host's Docker daemon. Mounting the socket is convenient for a lab, but it gives the container root-equivalent power over the host (see Security notes).
```dockerfile
# Dockerfile.jenkins
FROM jenkins/jenkins:lts-jdk21
USER root
# docker.io is the Ubuntu/Debian Docker package; we only use its CLI inside this image
RUN apt-get update && apt-get install -y --no-install-recommends docker.io \
    && rm -rf /var/lib/apt/lists/*
USER jenkins
# install a pinned plugin list at build time
COPY plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt
```
```bash
cat > plugins.txt <<'EOF'
git
workflow-aggregator
docker-workflow
credentials-binding
configuration-as-code
timestamper
EOF
docker build -f Dockerfile.jenkins -t my-jenkins:lts .
docker run -d --name jenkins -p 8080:8080 -p 50000:50000 \
  -v jenkins_home:/var/jenkins_home \
  -v /var/run/docker.sock:/var/run/docker.sock \
  --group-add "$(stat -c '%g' /var/run/docker.sock)" \
  my-jenkins:lts          # --group-add gives the jenkins user the socket's group
```

**Predict first.** What does mounting the Docker socket give pipelines, and what does it cost? <details><summary>Check your prediction</summary>The ability to build images with the host daemon, at the cost of root-level power over the host. Not run here: no Docker.</details>

**Trace it.**
1. Add a Docker CLI to the image.
2. Mount the socket.
3. Build from a pipeline.
4. Accept the risk in a lab only.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
-v /var/run/___.sock:/var/run/docker.sock
```
<details><summary>Check the blanks</summary><code>docker</code></details>

### Give a package-installed Jenkins access to Docker
If you installed Jenkins with apt and a job fails with "permission denied ... docker daemon socket", the jenkins user is not in the docker group.
```bash
sudo apt install -y docker.io
sudo usermod -aG docker jenkins       # add the service user to the docker group
sudo systemctl restart docker
sudo systemctl restart jenkins        # group membership is read at process start
sudo -u jenkins docker run --rm hello-world   # proves it works as the jenkins user
```
Membership of the `docker` group is effectively root on that host, so only do this on a dedicated build machine.

**Predict first.** Which command fixes 'permission denied' on the Docker socket for a package install? <details><summary>Check your prediction</summary>Adding the <code>jenkins</code> user to the <code>docker</code> group and restarting Jenkins. This also grants root-equivalent power. Not run here: needs root.</details>

**Trace it.**
1. Add the user to the group.
2. Restart the service.
3. Re-run the build.
4. Weigh the risk.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo usermod -aG docker ___
```
<details><summary>Check the blanks</summary><code>jenkins</code></details>

### Minimal declarative pipeline with options and post
Your "hello world" for an interview whiteboard, with the options you should always set.
```groovy
pipeline {
  agent any
  options {
    buildDiscarder(logRotator(numToKeepStr: '10'))   // keep only the last 10 builds
    disableConcurrentBuilds()                         // no two runs fighting over ports
    timeout(time: 20, unit: 'MINUTES')                // kill hung builds
    timestamps()                                      // time-stamp every log line
  }
  environment {
    APP = 'myapp'
  }
  stages {
    stage('Build') {
      steps {
        sh 'echo "building $APP build number $BUILD_NUMBER"'
      }
    }
    stage('Test') {
      steps {
        sh 'echo "running tests"'
      }
    }
  }
  post {
    success { echo 'green' }
    failure { echo 'red' }
    always  { cleanWs() }       // needs the Workspace Cleanup plugin
  }
}
```

**Predict first.** Which option stops old builds filling the disk? <details><summary>Check your prediction</summary><code>buildDiscarder</code> in options, which keeps only the last few builds. Not run here: it needs Jenkins.</details>

**Trace it.**
1. Choose an agent.
2. Set options.
3. Add stages.
4. Add a post block.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
options { ___(logRotator(numToKeepStr: '10')) }
```
<details><summary>Check the blanks</summary><code>buildDiscarder</code></details>

### Docker agent per stage (agent none)
Run each stage in the right toolchain image, with nothing installed on the node itself.
```groovy
pipeline {
  agent none                                   // no global agent, each stage picks its own
  stages {
    stage('API build') {
      agent { docker { image 'maven:3.9-eclipse-temurin-21' } }   // pinned tag
      steps { sh 'mvn -B -q clean package' }                      // -B = batch mode, quieter logs
    }
    stage('UI build') {
      agent { docker { image 'node:22-alpine' } }
      steps {
        sh 'npm ci'                                               // exact versions from the lock file
        sh 'npm run build'
      }
    }
  }
}
```
Verify the containers disappear afterwards with `docker ps -a`.

**Predict first.** Why use <code>agent none</code> at the top level? <details><summary>Check your prediction</summary>So no node is reserved before a stage picks its own Docker image. Not run here: it needs Jenkins and Docker.</details>

**Trace it.**
1. Set agent none.
2. Give each stage its own agent.
3. Run builds in throwaway containers.
4. Nothing installed on the node.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
pipeline {
  agent ___
```
<details><summary>Check the blanks</summary><code>none</code></details>

### Parameters and a manual approval gate
Use parameters for "which environment" and `input` for a human sign-off before production (continuous delivery).
```groovy
pipeline {
  agent any
  parameters {
    choice(name: 'ENV', choices: ['dev', 'staging', 'prod'], description: 'Target')
    booleanParam(name: 'RUN_SCANS', defaultValue: true, description: 'Run security stages')
  }
  stages {
    stage('Scan') {
      when { expression { params.RUN_SCANS } }          // skip stage when unticked
      steps { echo 'scanning' }
    }
    stage('Approve prod') {
      when { expression { params.ENV == 'prod' } }
      steps {
        timeout(time: 30, unit: 'MINUTES') {            // do not wait forever
          input message: 'Deploy to production?', ok: 'Deploy', submitter: 'admins'
        }
      }
    }
    stage('Deploy') {
      steps { echo "deploying to ${params.ENV}" }        // double quotes: Groovy interpolates
    }
  }
}
```

**Predict first.** What does the <code>input</code> step do? <details><summary>Check your prediction</summary>Pauses the pipeline until a person approves, adding a manual gate before production. Not run here: needs Jenkins.</details>

**Trace it.**
1. Ask for the environment.
2. Pause for approval.
3. Continue on approve.
4. Abort on reject.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
input message: 'Deploy to ___?'
```
<details><summary>Check the blanks</summary><code>production</code></details>

### Parallel stages and test reports
Run independent checks side by side to shorten the pipeline, and publish JUnit results so Jenkins shows trends.
```groovy
stage('Checks') {
  parallel {
    stage('Unit tests') {
      steps { sh 'npm test -- --reporters=default --reporters=jest-junit' }
      post { always { junit 'junit.xml' } }             // publish test results
    }
    stage('Lint') {
      steps { sh 'npm run lint' }
    }
  }
}
```
If any parallel branch fails the stage fails; `failFast true` inside the stage stops the others early.

**Predict first.** Why run checks in parallel? <details><summary>Check your prediction</summary>Independent checks side by side shorten the pipeline, and publishing JUnit results gives Jenkins test trends. Not run here: needs Jenkins.</details>

**Trace it.**
1. Define a parallel block.
2. Run lint and tests.
3. Publish JUnit results.
4. Fail if any fails.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
stage('Checks') {
  ___ {
```
<details><summary>Check the blanks</summary><code>parallel</code></details>

### Secrets with withCredentials and docker login
Never put passwords in the Jenkinsfile, and never pass them on a command line with `-p`.
```groovy
stage('Push image') {
  steps {
    withCredentials([usernamePassword(credentialsId: 'dockerhub',      // ID must match exactly
                                      usernameVariable: 'REG_USER',
                                      passwordVariable: 'REG_PASS')]) {
      // SINGLE quotes: the shell reads $REG_PASS, Groovy never interpolates the secret
      sh '''
        echo "$REG_PASS" | docker login -u "$REG_USER" --password-stdin
        docker push "$REG_USER/myapp:${BUILD_NUMBER}"
        docker logout
      '''
    }
  }
}
```

**Predict first.** Why use <code>--password-stdin</code> with docker login? <details><summary>Check your prediction</summary>A password on the command line shows in the process list. Piping it via stdin keeps it out of there. Not run here: needs Docker and a registry.</details>

**Trace it.**
1. Bind the credentials.
2. Log in via stdin.
3. Push the image.
4. Check the log is masked.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
echo "$PASS" | docker login -u "$USER" --___-stdin
```
<details><summary>Check the blanks</summary><code>password</code></details>

### Build, scan and push an image with a local registry
Free and offline: a local `registry:2` container replaces Docker Hub. The pipeline's Docker CLI talks to the host daemon, so `localhost:5000` resolves on the host.
```groovy
pipeline {
  agent any
  environment {
    IMAGE = "localhost:5000/myapp:${env.BUILD_NUMBER}"   // immutable tag per build
  }
  stages {
    stage('Build image') {
      steps { sh 'docker build -t "$IMAGE" .' }
    }
    stage('Trivy scan') {
      steps {
        // fail the build on HIGH or CRITICAL findings; pin a version tag in real use
        sh '''
          docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
            aquasec/trivy:latest image --exit-code 1 --severity HIGH,CRITICAL "$IMAGE"
        '''
      }
    }
    stage('Push') {
      steps { sh 'docker push "$IMAGE"' }
    }
  }
}
```
Start the registry once with `docker run -d --name registry -p 5000:5000 --restart unless-stopped registry:2`.

**Predict first.** Why does localhost:5000 work as a registry name? <details><summary>Check your prediction</summary>The pipeline's Docker CLI talks to the host daemon, so localhost resolves on the host where the registry container runs. Not run here: needs Docker.</details>

**Trace it.**
1. Start registry:2.
2. Build and tag for localhost:5000.
3. Push.
4. Pull to verify.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run -d -p ___:5000 --name registry registry:2
```
<details><summary>Check the blanks</summary><code>5000</code></details>

### Secret scanning and SonarQube quality gate
Gitleaks looks for committed secrets, Sonar finds bugs and vulnerabilities in code, and the gate stops the pipeline on a bad verdict.
```groovy
stage('Gitleaks') {
  steps {
    // exit code 1 on any finding fails the stage (v8 syntax; newer versions also offer "gitleaks git")
    sh 'gitleaks detect --source . --exit-code 1 --redact'
  }
}
stage('SonarQube analysis') {
  environment { SCANNER_HOME = tool 'sonar-scanner' }       // tool name from Manage Jenkins > Tools
  steps {
    withSonarQubeEnv('sonar') {                              // server name from Manage Jenkins > System
      sh '''$SCANNER_HOME/bin/sonar-scanner \
            -Dsonar.projectKey=myapp -Dsonar.projectName=myapp -Dsonar.sources=.'''
    }
  }
}
stage('Quality gate') {
  steps {
    timeout(time: 10, unit: 'MINUTES') {
      waitForQualityGate abortPipeline: true                 // needs the Sonar webhook to Jenkins
    }
  }
}
```
Run Sonar for free locally with `docker run -d --name sonar -p 9000:9000 sonarqube:lts-community` (default login admin/admin, you must change it; give Docker at least 4 GB RAM).

**Predict first.** What stops the pipeline after the Sonar analysis? <details><summary>Check your prediction</summary>The quality gate step waiting for the result and aborting on failure. Gitleaks fails the build on leaked secrets. Not run here: needs the tools.</details>

**Trace it.**
1. Scan for secrets.
2. Run the analysis.
3. Wait for the gate.
4. Abort if it fails.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
waitForQualityGate abortPipeline: ___
```
<details><summary>Check the blanks</summary><code>true</code></details>

### GitOps hand-off: bump the image tag in a manifest repo
CI ends by committing the new tag; Argo CD does the deploy. Use a fine-grained token limited to the manifest repo.
```groovy
stage('Update manifest') {
  steps {
    withCredentials([usernamePassword(credentialsId: 'github-manifests',
                                      usernameVariable: 'GIT_USER',
                                      passwordVariable: 'GIT_TOKEN')]) {
      sh '''
        rm -rf manifests && git clone "https://github.com/<org>/<manifest-repo>.git" manifests
        cd manifests
        git config user.email "ci@example.com" && git config user.name "jenkins-ci"
        sed -i "s|image: .*myapp:.*|image: localhost:5000/myapp:${BUILD_NUMBER}|" k8s/deployment.yaml
        git add -A && git commit -m "ci: myapp ${BUILD_NUMBER}"
        git push "https://${GIT_USER}:${GIT_TOKEN}@github.com/<org>/<manifest-repo>.git" HEAD:main
      '''
    }
  }
}
```

**Predict first.** Why a fine-grained token limited to the manifest repo? <details><summary>Check your prediction</summary>If it leaks it can only change that one repo. CI commits the new tag and Argo CD deploys. Not run here: needs Git and a cluster.</details>

**Trace it.**
1. Clone the manifest repo.
2. Change the tag.
3. Commit and push.
4. Argo CD syncs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
sh 'git commit -am "bump to $___"'
```
<details><summary>Check the blanks</summary><code>GIT_COMMIT</code></details>

### Notifications with post and a Slack webhook
The webhook URL is a secret (anyone holding it can post to your channel), so keep it in Secret text credentials.
```groovy
post {
  success {
    withCredentials([string(credentialsId: 'slack-webhook', variable: 'HOOK')]) {
      sh '''curl -s -X POST -H "Content-type: application/json" \
            --data "{\\"text\\":\\"OK ${JOB_NAME} #${BUILD_NUMBER} ${BUILD_URL}\\"}" "$HOOK"'''
    }
  }
  failure {
    withCredentials([string(credentialsId: 'slack-webhook', variable: 'HOOK')]) {
      sh '''curl -s -X POST -H "Content-type: application/json" \
            --data "{\\"text\\":\\"FAILED ${JOB_NAME} #${BUILD_NUMBER} ${BUILD_URL}console\\"}" "$HOOK"'''
    }
  }
}
```
With the Slack plugin installed you can instead write `slackSend(channel: '#ci', color: 'danger', message: "FAILED ${env.JOB_NAME} #${env.BUILD_NUMBER}")`.

**Predict first.** Why store the Slack webhook as secret text? <details><summary>Check your prediction</summary>Anyone holding the URL can post to your channel. Not run here: needs Jenkins and Slack.</details>

**Trace it.**
1. Store the webhook.
2. Bind it in post.
3. Send on success.
4. Send on failure.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
withCredentials([string(credentialsId: 'slack-webhook', variable: '___')])
```
<details><summary>Check the blanks</summary><code>HOOK</code> (any variable name)</details>

### Triggers: webhook, polling and schedule
Declare triggers in the Jenkinsfile so they are versioned too.
```groovy
pipeline {
  agent any
  triggers {
    githubPush()                  // webhook trigger (needs the GitHub plugin and a webhook in the repo)
    // pollSCM('H/5 * * * *')     // fallback: poll every ~5 minutes
    // cron('H 2 * * 1-5')        // nightly slow job on weekdays around 02:00
  }
  stages { stage('Build') { steps { echo 'triggered' } } }
}
```
The GitHub webhook payload URL for the GitHub plugin is `http://<jenkins>:8080/github-webhook/` (content type `application/json`, event: push). Check GitHub's "Recent deliveries" for a green tick.

**Predict first.** Which trigger starts a build the instant GitHub receives a push? <details><summary>Check your prediction</summary><code>githubPush()</code>, a webhook trigger; polling and cron are alternatives. Not run here: needs Jenkins.</details>

**Trace it.**
1. Declare triggers in the file.
2. Use the webhook.
3. Add a nightly cron.
4. Keep polling as fallback only.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
triggers { ___() }
```
<details><summary>Check the blanks</summary><code>githubPush</code></details>

### Add an agent and route jobs by label
Do this to stop building on the controller. Set the built-in node's executors to 0 under Manage Jenkins > Nodes.
```bash
# on the agent machine (an SSH agent only needs Java and a user with SSH access)
sudo apt install -y openjdk-21-jre git
sudo adduser --disabled-password --gecos "" jenkins-agent
sudo -u jenkins-agent mkdir -p /home/jenkins-agent/work

# on the controller UI: Manage Jenkins > Nodes > New Node
#   name: agent1, type Permanent Agent, remote root /home/jenkins-agent/work,
#   labels: linux docker, launch method: SSH (credential = SSH key)
# or run an inbound agent container using the secret shown on the node page:
docker run -d --name agent1 --init jenkins/inbound-agent \
  -url http://<controller-ip>:8080 -secret <node-secret> -name agent1 -workDir /home/jenkins/agent
```
In a pipeline use `agent { label 'docker' }` to land on it.

**Predict first.** Why set the built-in node's executors to 0? <details><summary>Check your prediction</summary>So builds run on agents, not next to the controller's secrets. Not run here: needs a second machine.</details>

**Trace it.**
1. Install Java on the agent.
2. Connect it with a secret.
3. Label it.
4. Route jobs by label.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
agent { label '___' }
```
<details><summary>Check the blanks</summary><code>docker</code> (any label you set)</details>

### Drive Jenkins from the command line and lint a Jenkinsfile
Use an API token (user menu > Security > Add new Token), not your password. Token-authenticated calls do not need a CSRF crumb.
```bash
J=http://localhost:8080
# trigger a parameterized build
curl -s -X POST -u admin:API_TOKEN "$J/job/myapp/buildWithParameters" --data-urlencode "ENV=dev"
# status of the last build as JSON
curl -s -u admin:API_TOKEN "$J/job/myapp/lastBuild/api/json?tree=number,result,building"
# validate a declarative Jenkinsfile without running it
curl -s -X POST -u admin:API_TOKEN -F "jenkinsfile=<Jenkinsfile" "$J/pipeline-model-converter/validate"
```
A valid file answers `Jenkinsfile successfully validated.`

**Predict first.** Why use an API token and not your password? <details><summary>Check your prediction</summary>A token can be revoked and scoped, and token-authenticated calls need no CSRF crumb. Not run here: needs a running Jenkins.</details>

**Trace it.**
1. Create a token.
2. Call the API.
3. Lint a Jenkinsfile.
4. Revoke if leaked.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -u user:$TOKEN -X POST "$J/pipeline-model-converter/___" -F "jenkinsfile=<Jenkinsfile"
```
<details><summary>Check the blanks</summary><code>validate</code></details>

### Put Jenkins behind HTTPS with Caddy
Never expose raw port 8080 to the internet. Caddy gets and renews a certificate automatically (needs a real domain pointing at the server).
```nginx
# /etc/caddy/Caddyfile
jenkins.example.com {
    reverse_proxy localhost:8080     # Caddy terminates TLS and forwards to Jenkins
}
```
Then set Manage Jenkins > System > Jenkins URL to `https://jenkins.example.com/`, and bind Jenkins to localhost with `JENKINS_ARGS="--httpListenAddress=127.0.0.1"` (or firewall port 8080 with `sudo ufw allow from <your-ip> to any port 22` and `sudo ufw deny 8080`).

**Predict first.** Why never expose raw port 8080? <details><summary>Check your prediction</summary>It carries logins and sessions in clear text. A reverse proxy such as Caddy gives HTTPS with automatic certificates. Not run here: needs a real domain.</details>

**Trace it.**
1. Point a domain at the server.
2. Configure the proxy.
3. Proxy to 8080.
4. Close 8080 to the internet.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
jenkins.example.com {
  reverse_proxy localhost:___
}
```
<details><summary>Check the blanks</summary><code>8080</code></details>

### Configuration as Code (JCasC) starter
Describe the controller in a file so a rebuilt Jenkins comes up already hardened. Set `CASC_JENKINS_CONFIG=/var/jenkins_home/casc/jenkins.yaml` and pass the secrets as environment variables.
```yaml
# jenkins.yaml
jenkins:
  systemMessage: "Managed by JCasC - do not click-edit"
  numExecutors: 0                       # nothing builds on the controller
  securityRealm:
    local:
      allowsSignup: false               # no self-registration
      users:
        - id: "admin"
          password: "${ADMIN_PASSWORD}" # comes from an environment variable or secret file
  authorizationStrategy:
    loggedInUsersCanDoAnything:
      allowAnonymousRead: false         # anonymous users see nothing
```

**Predict first.** What does JCasC give you after a rebuild? <details><summary>Check your prediction</summary>A controller that comes up already configured and hardened from a YAML file. Not run here: needs Jenkins and the plugin.</details>

**Trace it.**
1. Install the plugin.
2. Write the YAML.
3. Set CASC_JENKINS_CONFIG.
4. Restart and check.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
jenkins:
  systemMessage: "Configured by ___"
```
<details><summary>Check the blanks</summary><code>JCasC</code></details>

### Back up and troubleshoot a Jenkins server
Most failures are visible in the service log or the build's Console Output.
```bash
journalctl -u jenkins -f                          # live service log (package install)
sudo tar czf jenkins-backup-$(date +%F).tgz -C /var/lib/jenkins \
  jobs config.xml credentials.xml secrets users plugins   # core state to back up
df -h /var/lib/jenkins                            # full disk is a classic cause of strange failures
du -sh /var/lib/jenkins/jobs/* | sort -h | tail   # which jobs hoard build history
```
Restart safely from the browser with `/safeRestart` (waits for running builds) rather than `/restart`.

**Predict first.** Where do you look first when a build fails? <details><summary>Check your prediction</summary>The build's Console Output, then the service log with journalctl. Back up JENKINS_HOME. Not run here: needs a Jenkins server.</details>

**Trace it.**
1. Read Console Output.
2. Read the service log.
3. Check disk and memory.
4. Restore from backup if needed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
journalctl -u jenkins -___
```
<details><summary>Check the blanks</summary><code>f</code></details>

## Try it
### Lab 1: Jenkins up and a first pipeline
Goal: run Jenkins locally and see a pipeline succeed.
1. Run `docker run -d --name jenkins -p 8080:8080 -p 50000:50000 -v jenkins_home:/var/jenkins_home jenkins/jenkins:lts-jdk21`.
2. Read the unlock password with `docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword`, open http://localhost:8080 and paste it.
3. Choose "Install suggested plugins", then create your own admin user.
4. New Item > name `hello` > Pipeline > in the Pipeline script box paste: `pipeline { agent any; stages { stage('Hi') { steps { sh 'echo Hello from build $BUILD_NUMBER; date' } } } }`.
5. Save, click Build Now, then open the build number > Console Output.

**Verify:** `docker exec jenkins ls /var/jenkins_home/jobs/hello/builds` lists `1`, and the console ends with `Finished: SUCCESS` after printing `Hello from build 1`.

### Lab 2: Jenkinsfile from Git with a Docker agent
Goal: keep the pipeline in a Git repo and run it in a throwaway container.
1. Build the Docker-capable Jenkins image from "Jenkins image that can run Docker commands" above (Dockerfile.jenkins plus plugins.txt) and run it with the socket mounted. Use the new volume name `jenkins_home2` or remove the old container and volume first.
2. Create a GitHub repo `jenkins-lab` with a `Jenkinsfile` containing a pipeline whose agent is `docker { image 'node:22-alpine' }` and whose stage runs `sh 'node --version && echo $BUILD_NUMBER'`, plus a `post { always { echo 'done' } }`.
3. In Jenkins create a Pipeline job: Pipeline script from SCM > Git > your repo URL > branch `*/main` > Script Path `Jenkinsfile`. Under Build Triggers tick Poll SCM with `H/2 * * * *` (a lab stand-in for a webhook).
4. Build Now, then edit the Jenkinsfile on GitHub and wait for the poll to start build 2 by itself.
5. After the run, list containers.

**Verify:** the console shows `docker pull`/`Pulling` for `node:22-alpine` and a line like `v22.x.x`; `docker ps -a --filter ancestor=node:22-alpine` prints no containers (the agent was destroyed); build 2 appears without you clicking anything.

### Lab 3: Credentials, a local registry and a Trivy gate
Goal: build an image, fail on a known-bad base image, then pass and push.
1. Start the registry: `docker run -d --name registry -p 5000:5000 --restart unless-stopped registry:2`.
2. In a repo add `app.js` (a tiny `http.createServer` answering `ok` on port 3000) and this Dockerfile: `FROM node:22-alpine`, `WORKDIR /app`, `COPY app.js .`, `USER node`, `CMD ["node","app.js"]`.
3. Add the build, Trivy and push stages from "Build, scan and push an image with a local registry". Create a Secret text credential `demo-token` (any value) under Manage Jenkins > Credentials and add a stage that uses `withCredentials([string(credentialsId: 'demo-token', variable: 'T')]) { sh 'echo "token length ${#T}"' }`.
4. Run it once with `FROM node:14-alpine` (an end-of-life image) and watch the Trivy stage fail the build. Then switch back to `node:22-alpine` and run again.
5. Check what the registry holds.

**Verify:** `curl -s http://localhost:5000/v2/myapp/tags/list` prints `{"name":"myapp","tags":["<n>"]}` for the passing build, the failed run shows `Finished: FAILURE` at the Trivy stage with HIGH/CRITICAL findings, and the console shows `token length` with the secret value itself printed as `****`, never in clear text.

### Lab 4: Security gates, a hardened server and a Slack-style alert
Goal: add secret scanning and a quality gate, then lock the server down.
1. Run SonarQube: `docker run -d --name sonar -p 9000:9000 sonarqube:lts-community`. Log in at http://localhost:9000 (admin/admin, change it), generate a token, and store it in Jenkins as Secret text `sonar-token`.
2. Install the SonarQube Scanner plugin, then configure the server `sonar` (Manage Jenkins > System, use `http://<host-ip>:9000`, not `localhost`, because Jenkins runs in a container) and the tool `sonar-scanner` (Manage Jenkins > Tools). Add a Sonar webhook to `http://<host-ip>:8080/sonarqube-webhook/`.
3. Add the Gitleaks, Sonar analysis and Quality gate stages from the examples. Test Gitleaks by committing a random fake key (`printf 'aws_access_key_id = AKIA%s\n' "$(LC_ALL=C tr -dc 'A-Z2-7' </dev/urandom | head -c 16)" > fake.env`) in a scratch branch and confirm the pipeline stops; delete the branch afterwards.
4. Hardening: set the built-in node to 0 executors, disable "Allow anonymous read access", and disable sign-up.
5. Add the `post` Slack webhook block using a free Slack workspace (or any webhook receiver such as a Discord webhook with a matching JSON body).

**Verify:** the Sonar project dashboard shows a Quality Gate result and `Console Output` shows `Quality Gate` status; the Gitleaks run ends with a non-zero exit and `Finished: FAILURE`; opening http://localhost:8080 in a private window redirects to the login page instead of showing jobs; the Slack channel shows an `OK` or `FAILED` message with the build URL.

### Lab 5: Capstone, one app through the whole pipeline
Goal: take the running project idea (a small web app) from `git push` to a deployed container with no manual step.
1. Use the Node app from Lab 3 in repo A (`app.js`, `Dockerfile`, `Jenkinsfile`). Create repo B `myapp-manifests` with `k8s/deployment.yaml` (image `localhost:5000/myapp:0`) and `k8s/service.yaml`.
2. Write one Jenkinsfile with stages: Checkout (implicit), Install and Test (`node:22-alpine` Docker agent, `npm ci && npm test` or a simple `node --check app.js`), Gitleaks, Sonar plus Quality gate, Docker build, Trivy, Push to `localhost:5000`, Update manifest (commit the new tag to repo B), and Slack `post`.
3. Make it a Multibranch Pipeline on repo A; add a GitHub webhook (use `cloudflared tunnel --url http://localhost:8080` for a temporary public URL, or keep polling). Set `disableConcurrentBuilds()` and keep 10 builds.
4. Start a local cluster with `minikube start --memory=4096` (or `kind create cluster`), install Argo CD, and create an Application pointing at repo B `k8s/` with automatic sync. For a lighter alternative skip Argo CD and instead have a final stage run `docker rm -f myapp; docker run -d --name myapp -p 3000:3000 "$IMAGE"` on the lab host (a test deployment only).
5. Change the response text in `app.js`, commit and push. Then break something on purpose (add a hard-coded key) to see the line stop.

**Verify:** after the push, Jenkins starts a build on its own and all stages go green; `curl -s localhost:5000/v2/myapp/tags/list` shows the new build number; repo B has a new commit `ci: myapp <n>`; `kubectl get deploy myapp -o jsonpath='{.spec.template.spec.containers[0].image}'` prints `localhost:5000/myapp:<n>` (or `curl -s localhost:3000` returns the new text in the Docker-only variant). Delete the cluster afterwards (`minikube delete`) to free RAM.

## Common mistakes
- **`permission denied ... /var/run/docker.sock` in a build** — the jenkins user is not in the docker group, or Docker or Jenkins was not restarted afterwards → `sudo usermod -aG docker jenkins`, restart Docker and Jenkins. In a container image use `--group-add` with the socket's group id.
- **`docker: command not found` or `docker-compose: command not found` in a stage** — the agent does not have the tool installed → install Docker on the agent (or build a Jenkins image that includes the CLI) and use `docker compose` v2, not the old standalone binary.
- **Pipeline cannot find the Jenkinsfile** — wrong branch (`main` versus `master`) or wrong Script Path in a monorepo → match the real branch and set the Script Path exactly.
- **Plugin installed but its step is missing (for example `withSonarQubeEnv`)** — Jenkins was not restarted → use `/safeRestart` after plugin installs.
- **`waitForQualityGate` hangs forever** — the Sonar server cannot call Jenkins back, or the webhook URL has no or an extra trailing slash → add the Sonar webhook to `http://<jenkins>:8080/sonarqube-webhook/` and always wrap the step in `timeout`.
- **`docker push` says the image does not exist** — it was not tagged with the registry or user name at build time → build with `-t registry/user/name:tag` and push the same string.
- **Credential step fails silently or "could not find credentials"** — the ID in the Jenkinsfile differs from the ID in Jenkins, or the credential is scoped to another folder → make the IDs match exactly and check the scope.
- **Secret appears in the log or in `ps`** — a double-quoted `sh "... $SECRET"` interpolated it in Groovy, or a command used `-p password` → use single-quoted shell strings with `withCredentials` and `--password-stdin`.
- **Builds fail with `npm: not found` or `git: command not found`** — the tool is missing on the node → use a Docker agent whose image has the tool, or install it on the agent.
- **Ports or workspace clash between runs** — concurrent builds of the same job → `disableConcurrentBuilds()` and clean the workspace in `post`.
- **Docker agent double-allocates or behaves strangely** — `agent any` at the top plus a per-stage Docker agent → use `agent none` at the top when stages choose their own agents.
- **Builds are not reproducible** — `:latest` tags on agent and base images → pin versions and tag your own images with the build number or Git SHA.
- **Jenkins is slow, then stops accepting jobs** — disk full from unlimited build history and docker layers → set `buildDiscarder`, prune with `docker system prune`, and monitor `df -h`.
- **Jenkins runs two builds per commit** — both a branch push and an open pull request trigger it → expected behaviour in multibranch setups; filter branches or accept the duplicate.
- **First-run lockout or "setup wizard" shown again** — lost `JENKINS_HOME` (container removed without a volume) → always mount a named volume and back it up.

## Security notes
- The build server is a high-value target: whoever controls it can influence every environment it deploys to. Treat it like production. Patch Jenkins core and plugins regularly, and follow the LTS line, not weekly releases.
- Remove defaults: no `jenkins:jenkins` or shared admin account, no sign-up, no anonymous read. Use a real security realm (SSO or LDAP with MFA when available) and Matrix or role-based authorization so people get only the permissions they need.
- The script console runs arbitrary Groovy as the Jenkins user. Restrict it to a very small admin group, audit its use, and never leave admin access on shared accounts.
- Never expose port 8080 to the internet. Put Jenkins behind HTTPS (Caddy or Nginx) plus a VPN or IP allow-list, and restrict the cloud security group source to your own address instead of `0.0.0.0/0` (open-to-all is acceptable only for a throwaway lab, deleted the same day).
- Run builds on agents, not the controller (built-in node with 0 executors). Use separate agents for different trust levels, for example one for pull requests from forks and one for release builds.
- Secrets belong in the credentials store, referenced by ID, scoped to the smallest folder, used inside `withCredentials`, and written with single-quoted `sh` blocks. Jenkins masks values in logs, but masking is not a substitute for not printing them, and derived values (base64, substrings) are not masked.
- Mounting `/var/run/docker.sock` or adding `jenkins` to the `docker` group is equivalent to giving root on the host. Prefer rootless Docker, an isolated build VM, or ephemeral agents on a separate machine, and never build untrusted pull requests on such a host.
- Use fine-grained, short-lived tokens: a GitHub fine-grained PAT limited to one repo, a Docker Hub access token instead of your password, and a Slack bot with only the scopes it needs. Treat Slack webhook URLs as secrets and rotate them if leaked.
- Keep SSH keys for production off the build server. Give Jenkins its own deploy key rather than a person's key, so builds do not break (or silently persist) when a person leaves.
- Put scanners in the pipeline before artifacts are published: Gitleaks for secrets (fail on findings), SonarQube for code issues (static analysis, not image scanning), Trivy for dependency and image vulnerabilities, and optionally an OWASP ZAP baseline scan against a deployed test instance using the `ghcr.io/zaproxy/zaproxy:stable` image (older tutorials use the retired `zap2docker-stable` name). SonarQube does not scan container images, Trivy does.
- Prefer pull-based GitOps delivery so the CI server holds no cluster credentials, and every deployment is a reviewed commit. Remember Kubernetes Secrets are only base64-encoded, not encrypted, unless you enable encryption at rest or use a secrets manager.
- Back up `JENKINS_HOME` including `secrets/` to an encrypted location, and test the restore. Enable the audit trail and alert on new admin users, script console use and unusual outbound connections from build hosts.

## Interview questions
**Q:** What is Jenkins and why use it?
**A:** It is an open-source, self-hosted automation server for CI/CD. You use it to automatically build, test, scan and deliver code on every change, with a huge plugin ecosystem and full control over the environment.

**Q:** Controller versus agent?
**A:** The controller holds configuration, credentials, plugins and schedules work. Agents execute the build steps. In production the controller should run no builds (0 executors), for isolation, security and scale.

**Q:** Freestyle job versus Pipeline job?
**A:** Freestyle is UI-configured and hard to review or audit. A Pipeline is defined in a Jenkinsfile in Git, so it is versioned, peer-reviewed and reproducible. Start with Pipeline.

**Q:** Declarative versus scripted pipeline?
**A:** Declarative has a fixed, validated structure (`pipeline`, `stages`, `post`) and is the default. Scripted is free-form Groovy for cases needing more flexibility. You can embed `script { }` blocks in declarative when needed.

**Q:** Poll SCM versus webhook, and which is better?
**A:** Polling asks Git on a schedule and wastes calls and time. A webhook has Git notify Jenkins instantly on push or pull request. Webhooks are preferred when Jenkins is reachable from the Git host.

**Q:** Why use Docker containers as Jenkins agents?
**A:** Each stage gets a fresh environment from a pinned image, with no tools to install or patch on nodes and no idle VMs. Upgrading a toolchain is a tag change, and nothing is left to keep healthy.

**Q:** How do you handle credentials in a pipeline?
**A:** Store them in the Jenkins credentials store, reference them by ID with `withCredentials`, use single-quoted shell strings so Groovy does not interpolate them, and scope them narrowly. Never hard-code them in the Jenkinsfile.

**Q:** What does the `post` section do?
**A:** It runs after the stages according to the result: `always`, `success`, `failure`, `unstable`, `aborted`, `changed`, `cleanup`. It is where notifications, report publishing and cleanup go.

**Q:** A build fails with "permission denied" on the Docker socket. What do you check?
**A:** Whether the jenkins user is in the `docker` group and whether Docker and Jenkins were restarted after that change. Then run `sudo -u jenkins docker ps` to confirm. Remember this group is effectively root on the host.

**Q:** Why does a SonarQube quality gate stage hang?
**A:** Jenkins gets the verdict through a webhook from Sonar to `/sonarqube-webhook/` on Jenkins. If that webhook is missing or the URL is wrong, `waitForQualityGate` waits forever, so always add a `timeout` too.

**Q:** Continuous delivery versus continuous deployment?
**A:** In delivery every change is releasable but a human approves the production release (an `input` step). In deployment every change that passes the pipeline goes to production automatically.

**Q:** Why separate CI and CD, and how does Jenkins hand off to Argo CD?
**A:** Jenkins builds, tests, scans and pushes the image, then commits the new tag to a manifest repo. Argo CD pulls from Git and syncs the cluster, so Jenkins holds no cluster credentials and every deploy is auditable and revertible.

**Q:** Jenkins versus GitHub Actions, how do you choose?
**A:** Actions has no server to run, a simple YAML model and free minutes for public repos, but ties you to GitHub. Jenkins gives control, self-hosting and a huge plugin set, but you own patching and security. Pick Actions for GitHub-centric teams and Jenkins for complex or self-hosted needs.

**Q:** How would you scale Jenkins when the queue grows?
**A:** Add agents, or use on-demand Docker or Kubernetes agents so capacity appears when needed. Add executors and labels, set build retention, and move shared logic into a shared library.

**Q:** How do you harden a Jenkins server?
**A:** Patch regularly, remove default accounts, enable real authentication with role-based permissions, restrict the script console, put it behind HTTPS and a VPN or firewall, run builds on agents, and keep secrets only in the credentials store.

**Q:** Why does a job fail after a plugin install although it looked successful?
**A:** The plugin may be installed but not active until Jenkins restarts. Do a safe restart and check Manage Jenkins > Plugins for pending restarts.

**Q:** What are the Jenkinsfile and the Script Path?
**A:** The Jenkinsfile is the pipeline as code stored in the repo. The Script Path tells a job where inside the repo to find it, so it can be in a sub-folder or have another name.

## Quiz
### Which statement best describes the role of the Jenkins controller?
- [ ] It must run every build step so results stay consistent
- [x] It stores configuration, credentials and history, and schedules work for agents
- [ ] It is only used to host Docker images
- [ ] It replaces Git as the source of truth
> The controller coordinates and stores state, while agents execute the steps.

### Why is a webhook usually better than Poll SCM?
- [ ] Webhooks do not need network access to Jenkins
- [ ] Polling cannot be used with Git
- [x] Git notifies Jenkins only when something changes, so builds start sooner with fewer wasted requests
- [ ] Webhooks run builds on the controller automatically
> A webhook is event-driven; polling repeatedly asks even when nothing changed.

### What does `agent none` at the top of a declarative pipeline allow?
- [ ] It disables the pipeline completely
- [ ] It forces every stage to run on the controller
- [x] Each stage can declare its own agent, such as a different Docker image
- [ ] It skips the post section
> With no global agent, individual stages choose their own build environment.

### Which `sh` step avoids leaking a Docker password through Groovy string interpolation?
- [ ] `sh "docker login -u $U -p $P"`
- [ ] `sh "echo ${P} | docker login -u ${U} --password-stdin"`
- [x] `sh 'echo "$P" | docker login -u "$U" --password-stdin'` inside `withCredentials`
- [ ] `echo "Password is ${P}"` before login
> Single quotes make the shell expand the variable, so Groovy never interpolates the secret, and stdin keeps it off the command line.

### A Docker build in Jenkins fails with a permission error on `/var/run/docker.sock`. The most likely fix is:
- [ ] Open port 8080 in the firewall
- [x] Add the jenkins user to the docker group, then restart Docker and Jenkins
- [ ] Reinstall Java
- [ ] Switch the job from Pipeline to Freestyle
> The socket is owned by root and the docker group, and group changes only apply after a restart of the process.

### Why should the built-in node usually have 0 executors?
- [ ] Jenkins cannot run builds on the built-in node
- [ ] It makes plugins install faster
- [x] The controller holds secrets and configuration, so untrusted build code should not run on it
- [ ] Executors are only needed for Freestyle jobs
> Running builds on the controller exposes credentials and degrades stability; use agents instead.

### In a GitOps hand-off, what does Jenkins do after pushing the image?
- [ ] It runs `kubectl apply` using cluster-admin credentials
- [x] It commits the new image tag to the manifest repo, and Argo CD syncs the cluster from Git
- [ ] It deletes the old image from the registry
- [ ] It restarts every pod directly
> Pull-based delivery keeps cluster credentials out of Jenkins and gives a Git audit trail.

### `waitForQualityGate` never finishes. What should you check first?
- [ ] That the Dockerfile uses alpine
- [x] That the SonarQube webhook points to `http://<jenkins>:8080/sonarqube-webhook/`
- [ ] That the job is a Freestyle job
- [ ] That Jenkins uses Java 8
> Jenkins receives the gate verdict through a callback from the Sonar server, so a missing webhook makes the step wait forever.

### Which tool in a pipeline scans a container image for known vulnerable packages?
- [ ] SonarQube
- [ ] Gitleaks
- [x] Trivy
- [ ] Poll SCM
> SonarQube does static analysis of source code and Gitleaks finds committed secrets, whereas Trivy scans dependencies and images.

### What is the main reason to avoid `:latest` tags for agent images and base images?
- [ ] They cannot be pulled from Docker Hub
- [ ] They are always larger
- [x] The content changes over time, so builds stop being reproducible
- [ ] Jenkins refuses to run them
> A pinned tag means the same pipeline run today and next month uses the same toolchain.

### Which setup most reduces the risk of a compromised Jenkins server?
- [ ] Keep the default admin account and rely on a long Jenkinsfile
- [ ] Expose port 8080 publicly so webhooks always work
- [x] Use role-based access, HTTPS behind a proxy or VPN, patched plugins, and builds on separate agents
- [ ] Store all secrets in the Jenkinsfile so they are versioned
> Hardening combines authentication, network restriction, patching, isolation and proper secret handling.

### Recall (CI/CD): what does 'build once, deploy many' mean?
- [ ] Build in production only
- [ ] Rebuild per environment
- [x] The same image goes through every environment
- [ ] Never tag images
> Building once avoids drift between environments.

### Recall (Docker): why is a Docker socket mount dangerous?
- [ ] It slows builds
- [ ] It deletes volumes
- [ ] It exposes DNS
- [x] It gives root-level control of the host
> The daemon runs as root.

### Recall (CI/CD): which scanner type finds leaked passwords in Git history?
- [ ] DAST
- [x] Secret scanning (Gitleaks)
- [ ] Load testing
- [ ] Linting
> Gitleaks scans commits for secrets.

## Cheat sheet
| Command / term | What it does |
|---|---|
| Controller | Main Jenkins server: config, credentials, plugins, scheduling |
| Agent / node | Machine or container that runs build steps |
| Executor | One build slot on a node |
| Job / build | Unit of work / one numbered run of it |
| Jenkinsfile | Pipeline as code in the repo root |
| `pipeline { }` | Declarative pipeline wrapper |
| `agent any` / `agent none` | Run anywhere / let each stage pick its own agent |
| `agent { docker { image 'x' } }` | Run the stage inside a throwaway container |
| `agent { label 'docker' }` | Run on a node with that label |
| `stages` / `stage` / `steps` | Structure of the pipeline |
| `environment { }` | Variables for all steps |
| `parameters { }` | "Build with Parameters" inputs, read as `params.NAME` |
| `options { }` | Retention, timeout, timestamps, no concurrent builds |
| `triggers { }` | githubPush, pollSCM, cron |
| `when { }` | Run a stage only if a condition is true |
| `input` | Manual approval step |
| `parallel { }` | Run stages side by side |
| `post { }` | always / success / failure / unstable / cleanup actions |
| `withCredentials([...])` | Expose a stored secret inside a block only |
| `junit 'file.xml'` | Publish test results |
| `waitForQualityGate` | Wait for the SonarQube verdict (needs the Sonar webhook) |
| `BUILD_NUMBER`, `BUILD_URL`, `JOB_NAME` | Built-in variables for tags and messages |
| `H/5 * * * *` | Cron spec with hashed minute, about every 5 minutes |
| `/var/lib/jenkins/secrets/initialAdminPassword` | First-unlock password (package install) |
| `/safeRestart` | Restart Jenkins after running builds finish |
| `JENKINS_HOME` | Directory holding all jobs, credentials and config to back up |
| JCasC | Jenkins Configuration as Code, controller config in `jenkins.yaml` |
| Shared library | Reusable pipeline code loaded with `@Library('name') _` |
| Multibranch pipeline | One pipeline per branch and pull request |
| Argo CD | Pull-based CD that syncs the cluster from a Git manifest repo |

## Go deeper
- Jenkins ZERO to HERO (DevOps video course, Day 19) — Docker agents, multi-agent pipelines, Pipeline from SCM, Jenkins plus Argo CD.
- Jenkins end-to-end CI/CD project video (Java, Maven, SonarQube, Argo CD) — a resume-ready pipeline and the manifest-bump pattern.
- Ultimate CI/CD pipeline architecture video — how to explain a real-world pipeline, webhooks versus polling, two-repo GitOps.
- DevSecOps Mega Project, Days 3 and 4 (3-tier Jenkins CI) — Gitleaks, SonarQube quality gate, Trivy, and image build stages.
- DevSecOps Mega Project, Days 5, 6 and 8 — Kubernetes deploy stages, approval gate, and Slack notifications.
- Jenkins Tutorial, deploy a test server with Docker and Linux (freeCodeCamp) — first end-to-end walkthrough and its pitfalls (Blue Ocean is now in maintenance mode).
- GitHub Actions versus Jenkins and self-hosted runners videos — how to choose between the two tools.
- TryHackMe DevSecOps CI/CD and build security, and DAST rooms — build-server hardening and adding a ZAP scan stage.
- DevOps with OpenShift, Practical DevOps, DevOps Automation Cookbook, Effective DevOps with AWS — older but useful on agents, executors, credentials and backups.
- https://www.jenkins.io/doc/ — official Jenkins documentation (installing, Pipeline syntax, security).
- https://www.jenkins.io/doc/book/pipeline/syntax/ — complete declarative pipeline reference.
- https://www.jenkins.io/doc/book/installing/linux/ — current Ubuntu and Debian install steps.
- https://docs.docker.com/ — Docker and Docker Compose documentation.
- https://argo-cd.readthedocs.io/ — Argo CD documentation for the GitOps hand-off.
