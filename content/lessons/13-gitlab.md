---
id: gitlab
title: GitLab CI & Other Pipelines
group: CI/CD
order: 13
level: intermediate
time: 10h
summary: Write a .gitlab-ci.yml that builds, tests, scans and deploys your app on every push, then see how the same ideas look in Jenkins, Azure Pipelines and GitHub Actions.
clear: true
---
## Overview
GitLab CI/CD is the pipeline engine built into GitLab. You describe your pipeline in one YAML file named `.gitlab-ci.yml` at the root of the repository. The GitLab server reads it, splits it into jobs, and hands each job to a worker called a runner. The runner starts a fresh container, checks out your code, runs your shell commands, reports the result, and throws the container away. Because the pipeline definition lives next to the code, it is versioned, reviewed in merge requests and rebuilt from scratch anywhere.

In the DevOps pipeline this sits between version control and deployment. A push or merge request triggers the pipeline: build the app, run lint and tests, scan for security problems, package a Docker image, push it to a registry, and deploy to staging and production. GitLab bundles the repository, merge requests, container registry, environments, security scanners and secret storage in one product, which is why it is called an all-in-one DevOps platform. Other tools split these jobs apart: Jenkins is a self-hosted automation server, Azure Pipelines is part of Azure DevOps, and GitHub Actions is GitHub's built-in equivalent.

After this lesson you will be able to write a multi-stage pipeline from scratch, pass files between jobs with artifacts, speed it up with caching and `needs`, deploy with manual approval to staging and production environments, build and push Docker images, add free security scanning, register your own runner on Ubuntu, and translate a pipeline between GitLab CI, Jenkins, Azure Pipelines and GitHub Actions.

Study note: the course videos behind this lesson use older versions (Node 16, Docker 20.10, registration tokens for runners). This lesson uses current practice: newer image tags, `rules:` instead of `only/except`, and runner authentication tokens.

**You will be able to:**
- Read and write a .gitlab-ci.yml with stages, jobs, artifacts, cache, variables and rules.
- Explain runners and executors, and build and push an image to the GitLab registry.
- Add security scanning to a pipeline and protect runners and secrets.
- Map GitLab CI ideas to Jenkins, Azure Pipelines and GitHub Actions.

**Before you start:** You know CI/CD basics ([CI/CD](#cicd)), YAML and Git branches ([Git](#git)).

## Why it matters
**Before:** a developer builds on their laptop, copies files to the server by hand, and forgets one step. Tests run "when someone remembers". A broken change lands on main and the whole team is blocked. Nobody knows which version is live, and the deploy credentials sit in somebody's shell history.

**After:** every change runs the same automated path. A merge request only becomes mergeable when the pipeline is green. The image that was tested is the image that is deployed, tagged with the pipeline number. Production needs one deliberate click. Secrets live in masked, scoped CI/CD variables, and every deploy is recorded on the Environments page.

Real-world example: a small team deploys a React storefront to an S3 bucket. Their pipeline builds the site, runs lint and unit tests in parallel, serves the build in a job and checks the page with `curl`, deploys to staging automatically, then waits for a manual click before production. After the deploy it fetches `/version.html` and checks the number matches the pipeline number. A bad merge is caught in four minutes instead of by a customer.

## Diagram
```mermaid
flowchart LR
    DEV[Developer push] --> GL[GitLab server]
    GL -->|reads .gitlab-ci.yml| PL[Pipeline]
    PL --> B[Stage build]
    B --> T[Stage test]
    T --> S[Stage scan]
    S --> D[Stage deploy]
    GL -->|job queue| RU[Runner]
    RU -->|fresh container per job| J[Job script]
    J -->|logs and artifacts| GL
    D --> ST[Staging]
    ST -->|manual click| PR[Production]
    D --> REG[Container registry]
```

## Core concepts
### Pipeline, stages and jobs
A pipeline is the whole run triggered by an event such as a push. It is made of jobs, and jobs are grouped into stages. Stages run one after another; jobs inside the same stage run in parallel. If any job fails, later stages do not start. Think of a laptop factory: case, mainboard and keyboard are fitted at the same time (one stage), then quality assurance, then boxing, then shipping. A job with no `stage:` key lands in the `test` stage by default, which can surprise you.
```yaml
stages: [build, test, deploy]
build app:
  stage: build
  script: [echo "building"]
```

<!-- simple: A pipeline is an assembly line. Stages are the stations in order, and jobs are the tasks at each station. Tasks at the same station run side by side. -->
<!-- deep: A pipeline is the whole run triggered by an event. Jobs belong to stages, stages run one after another and jobs in a stage run in parallel. If a job fails, later stages normally do not run. -->

### The `.gitlab-ci.yml` file and YAML basics
The file must be named exactly `.gitlab-ci.yml` and sit at the repository root, or no pipeline is created. YAML uses indentation for structure, `key: value` for mappings and `- ` (dash then a space) for list items. Job names are free text; keys like `stage`, `script`, `image` and `rules` are reserved and cannot be renamed. YAML is a superset of JSON, so `[a, b]` is a valid list. Use the CI Lint tool (CI/CD > Editor > Validate) before committing.

<!-- simple: The pipeline file has an exact name and place, and YAML cares about indentation like Python does. -->
<!-- deep: <code>.gitlab-ci.yml</code> at the repository root, or no pipeline is created. YAML uses spaces (never tabs), colons for keys and dashes for lists. A lint tool catches mistakes before you push. -->

### Jobs are shell commands and exit codes
A job is a list of shell commands in `script:`. Each command returns an exit code: 0 means success, 1-255 means failure. The first failing command stops the job and marks it red. This is why `test -f build/app.txt` or `grep "text" file` make real tests: they fail the job when the check fails. A test that can never fail is useless, so break it on purpose once to see it go red. When debugging, read the log top-down and find the last command that ran.

<!-- simple: A job is a list of commands. The first command that fails stops the job and marks it red. -->
<!-- deep: Each command in <code>script:</code> returns an exit code: 0 passes and 1 to 255 fails. The job fails on the first non-zero code. Background servers must be started carefully so the job does not hang. -->

### Runners and executors
GitLab the server only orchestrates; runners execute. gitlab.com provides shared runners (free minutes, limited per month on the free plan, and new accounts may need identity verification because free minutes were abused for crypto mining). You can also install your own runner, called a specific or project/group/instance runner. The executor decides how a job runs: `docker` (a fresh container per job, the usual choice), `shell` (directly on the host, risky), `kubernetes`, or `docker-autoscaler`. Each job starts a clean container from `image:`, so files from earlier jobs disappear unless you declare artifacts.

<!-- simple: GitLab the website plans the work. A runner is the worker that does it, and the executor is the way it works (shell or Docker). -->
<!-- deep: gitlab.com offers shared runners with limited free minutes. Your own runner uses an executor such as docker or shell. Runners register with an authentication token (registration tokens are deprecated). -->

### Images, services and pinned versions
`image:` names the container your script runs in, for example `node:22-alpine`. `services:` starts sidecar containers on the same network, reachable by hostname; `alias:` gives the hostname. Always pin a version tag and avoid `latest`, because unannounced upstream changes break pipelines. Prefer `-alpine` or `-slim` variants: `node` full images are hundreds of MB while alpine variants are far smaller, so jobs start faster. If a command is "not found" (for example `yarn` on a bare alpine image), you picked an image that lacks the tool.

<!-- simple: The image is the toolbox the job opens. Services are neighbours on the same table, like a database. -->
<!-- deep: <code>image:</code> names the container the script runs in, <code>services:</code> starts sidecar containers on the same network. Pin versions, as <code>latest</code> changes silently. -->

### Artifacts and cache
Artifacts are job outputs that GitLab stores and passes to later-stage jobs; you can also download them from the job page. Use them for build results (`dist/`, `build/`) and reports. Cache is different: it keeps downloaded dependencies (like `node_modules` or the npm cache) between pipelines to save time, and is best-effort, not guaranteed. Rule of thumb: artifact = "result I need later in this pipeline", cache = "speed-up I would like next pipeline".
```yaml
artifacts: { paths: [dist], expire_in: 1 week }
cache: { key: { files: [package-lock.json] }, paths: [.npm] }
```

<!-- simple: Artifacts are the finished parts passed down the line. Cache is a shelf of tools kept to save time, which may not always be there. -->
<!-- deep: Artifacts are stored job outputs that later stages download. Cache stores dependencies between runs and is best effort. Key the cache by the lock file. -->

### Variables: predefined, custom, masked, protected, scoped
Variables avoid hard-coded values. Predefined ones are free: `CI_COMMIT_REF_NAME`, `CI_DEFAULT_BRANCH`, `CI_PIPELINE_IID` (a per-project pipeline counter, handy as an app version), `CI_COMMIT_SHORT_SHA`, `CI_REGISTRY`, `CI_REGISTRY_IMAGE`, `CI_REGISTRY_USER`, `CI_JOB_TOKEN`, `CI_ENVIRONMENT_URL`. Define your own in the YAML `variables:` block or in Settings > CI/CD > Variables. Secrets belong in the settings UI with three switches: Masked (hidden in logs), Protected (only exposed on protected branches and tags) and an environment scope (only exposed to jobs for that environment). An empty variable such as `s3:///` usually means a protected variable was used on an unprotected branch.

<!-- simple: Variables are labels on a clipboard so you do not write values in the recipe. Masked ones are hidden in logs, protected ones only appear on protected branches. -->
<!-- deep: Predefined variables include <code>CI_COMMIT_REF_NAME</code> and <code>CI_DEFAULT_BRANCH</code>. Custom ones are set in Settings. Mask secrets, protect production ones and scope per environment. -->

### `rules`, `when` and `workflow`
`rules:` decides whether a job is created and how. `if:` compares variables, `changes:` checks which files changed, and `when: manual` turns the job into a button (continuous delivery). `workflow:rules` does the same for the whole pipeline, which is how you stop duplicate branch and merge-request pipelines. The old `only/except` keywords still work but are legacy; use `rules`.
```yaml
rules:
  - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
    when: manual
```

<!-- simple: Rules are the 'should this job even run?' question. A workflow rule asks it for the whole pipeline. -->
<!-- deep: <code>rules: if:</code> compares variables, <code>changes:</code> checks files, and <code>when: manual</code> adds a click. <code>workflow: rules</code> decides if the pipeline is created, replacing <code>only/except</code>. -->

### `needs`, DAG pipelines and fail-fast
By default a job waits for the whole previous stage. `needs: [job]` lets a job start as soon as the named jobs finish, giving a directed acyclic graph (DAG) that skips idle waiting. Combine with the fail-fast principle: put quick, commonly failing jobs (lint, unit tests) early, and keep parallel jobs of similar duration so stages are not held up by one slow job. A broken main branch halts the team, so main must stay green.

<!-- simple: By default a job waits for the whole station before it. 'needs' lets it start as soon as the specific jobs it depends on finish. -->
<!-- deep: <code>needs: [job]</code> builds a DAG so jobs start when their dependencies are done, shortening pipelines. Put cheap checks first so failures come fast. -->

### Templates, `extends`, `include` and hidden jobs
A job whose name starts with a dot (`.deploy`) is hidden: never run, but usable as a template via `extends: .deploy`. `include:` pulls YAML from other files, other projects or GitLab's maintained templates (for example security scanning). YAML anchors (`&name`, `*name`) also work inside one file. This keeps staging and production deploy jobs short and identical except for their differences.

<!-- simple: Templates are cookie cutters. A hidden job starting with a dot is never run, only copied by others. -->
<!-- deep: Hidden jobs (<code>.deploy</code>) are used via <code>extends</code>. <code>include</code> pulls in shared files or maintained GitLab templates. -->

### Environments, deployments and approvals
`environment:` ties a job to a named target such as `staging` or `production`, with a URL. GitLab then records every deployment on Deploy > Environments, lets you roll back to an earlier deployment, and lets you scope variables and approvals per environment. Continuous delivery means every merge auto-deploys to staging and production needs a manual click. Continuous deployment means every green merge reaches production automatically.

<!-- simple: An environment is a named place like staging or production. GitLab keeps a record of every deployment and can ask for approval first. -->
<!-- deep: <code>environment:</code> ties a job to a target with a URL, GitLab records deployments and can roll back. Combine with <code>when: manual</code> and protected environments for approvals. -->

### Merge requests and protected branches
The feature-branch workflow is: branch, push (pipeline runs on the branch), open a merge request, review, merge when green, pipeline runs again on main. In Settings > Merge requests enable "Pipelines must succeed", fast-forward or squash merges, and in Settings > Repository protect main with "No one" allowed to push and Maintainers allowed to merge. Require approvals from someone other than the author (the two-person rule). A written policy that no tool enforces is not a control.

**Reviewing a merge request well.** A merge request (MR) is a conversation about a change, so keep it small: one idea, a short description of why, and a link to the issue. Open it as a Draft while you are still working, so nobody reviews half-finished code. As a reviewer, read the description first, then the tests, then the code. Ask questions instead of giving orders, comment on the code and not the person, and mark each thread as resolved only when it is answered. Tell the difference between must-fix, should-fix and nit. A `CODEOWNERS` file asks the right people to review the files they own. Squash the commits on merge if the history is noisy, and delete the branch afterwards. The pipeline is the first reviewer: a red pipeline means the human review has not started yet.

<!-- simple: Merge requests are the place where change is discussed. Protected branches stop anyone pushing straight to main. -->
<!-- deep: Feature-branch workflow: branch, push (pipeline runs), merge request, review, merge when green. Protected branches and required approvals enforce it. -->

### Docker builds, registry and Docker-in-Docker
GitLab includes a private container registry per project, authenticated inside jobs by `CI_REGISTRY_USER` and `CI_REGISTRY_PASSWORD`. To build an image inside a job running in a container, the usual pattern is a `docker` client image plus a `docker:dind` service that acts as the daemon. Tag images with a version (`$CI_PIPELINE_IID` or `$CI_COMMIT_SHORT_SHA`), not just `latest`. Daemonless builders such as Buildah are an alternative that avoids privileged mode.

<!-- simple: Building an image in a pipeline needs a Docker daemon. Docker-in-Docker gives the job its own, and the project's built-in registry stores the result. -->
<!-- deep: Authenticate with <code>CI_REGISTRY_USER</code> and <code>CI_REGISTRY_PASSWORD</code>, build with a docker client container plus a dind service, and tag with the commit SHA. dind typically needs a privileged runner, which has risks. -->

### Runner security and DevSecOps in the pipeline
A pipeline runs code with deploy rights, so the runner is a high-value target (the SolarWinds build-chain compromise of 2020 is the standard example). Use separate runners per environment selected by tags, ephemeral runners, protected environments for production, and short-lived credentials via OIDC (`id_tokens`) instead of stored cloud keys. Add scanners (secret detection, SAST, dependency, container scanning) as gates that fail the pipeline, and treat `.gitlab-ci.yml` changes as high-risk code that needs review (CODEOWNERS).

<!-- simple: The pipeline has deploy rights, so the runner is a prime target. Give runners little, keep them clean, and scan in the pipeline. -->
<!-- deep: Use ephemeral runners, avoid privileged mode where possible, protect variables, pin includes and add SAST, secret detection and dependency and image scanning. The 2020 SolarWinds build compromise shows the stakes. -->

### Other pipeline tools: Jenkins, Azure Pipelines, GitHub Actions
All CI tools share the same ideas: trigger, agent, steps, artifacts, stages, secrets, approvals. Jenkins is a self-hosted server with a huge plugin ecosystem; its pipeline-as-code file is a `Jenkinsfile` (Groovy), and its builds run on agents. Azure Pipelines uses `azure-pipelines.yml` with stages, jobs and steps, runs on Microsoft-hosted or self-hosted agents, and uses service connections for cloud credentials. GitHub Actions uses workflow files in `.github/workflows/` with events, jobs and reusable actions. A tool that is configured only by clicking in a UI is hard to rebuild; prefer tools that keep configuration in files.

<!-- simple: All CI tools share the same ideas under different names: a trigger, a worker, steps, artifacts, stages, secrets and approvals. -->
<!-- deep: Jenkins uses a Jenkinsfile, Azure Pipelines uses <code>azure-pipelines.yml</code> and GitHub Actions uses workflows. Learn the shared concepts and you can switch tools. -->

### CircleCI, Travis CI, Buildkite and Tekton
Once you know one pipeline tool you can read them all. Each has a file in the repository, a **trigger**, **jobs**, **steps**, a place to run, secrets and stored results. Only the words change.

| Tool | File | Where jobs run | You meet it when |
|---|---|---|---|
| **CircleCI** | `.circleci/config.yml` | Their cloud, or your runners | Product teams that want speed with little setup |
| **Travis CI** | `.travis.yml` | Their cloud | Older open-source projects, often being moved away |
| **Buildkite** | `.buildkite/pipeline.yml` | **Your** machines; they host only the control screen | Large teams with heavy builds or strict data rules |
| **Tekton** | Kubernetes objects | Pods in your cluster | Platform teams building their own delivery system |

CircleCI's shared pieces are called **orbs**, like actions on GitHub. Tekton has no single file: a **Task** has steps, a **Pipeline** orders the tasks, and a **PipelineRun** is one execution. Each task runs as a pod.

To read a strange pipeline, ask five questions. What starts it? Where does it run? What are the jobs? Where are the secrets? What can stop it?

<!-- simple: Every kitchen has a stove, a knife and a bin, but in different drawers. When you walk into a new one you do not learn to cook again. You open the drawers. -->
<!-- deep: The real differences are who owns the compute, how secrets reach a job, and how jobs share data: workspaces and caches in CircleCI, artifacts in Buildkite, volumes in Tekton. Third-party orbs, actions and plugins all run with your secrets, so pin them to an exact version. Tekton's core resources are stable at tekton.dev/v1. -->

### Artifact repositories: Nexus and Artifactory
A pipeline builds something: a package, a JAR, an image. An **artifact repository** is the warehouse where it is kept, with a name, a version and a checksum. **Sonatype Nexus Repository** and **JFrog Artifactory** are the two you meet most. GitHub Packages, GitLab's registry and cloud registries such as Amazon ECR do part of the same job.

They do three things.

1. **Hosted:** store what you build. Release versions cannot be changed, so 1.4.2 today is 1.4.2 next year.
2. **Proxy:** fetch a public package once, keep a copy, and serve it from inside. Builds become faster and keep working when the public registry is down.
3. **Group:** give all of them one address, so every laptop and pipeline has a single setting.

The second one is also a security tool. All packages enter through one door, so you can scan and block there. For your own package names, never let the public registry answer. That mistake is called **dependency confusion**.

Build once, store it here, and promote the **same file** from test to production. Set a clean-up rule early, because the disk fills quietly.

Nexus has a free Community Edition with usage limits, and Artifactory is mainly a paid product. Check the current terms before you plan around either.

<!-- simple: It is the company's storeroom. You do not run to the market for every onion, and you do not cook from food with no label. One door, everything labelled, and somebody checks what comes in. -->
<!-- deep: Repositories understand formats: Maven, npm, PyPI, NuGet, Docker, Helm and raw files. Clients verify checksums, and signatures and attestations can be stored next to the artifact. Snapshot versions may be overwritten, releases may not. Route internal scopes only to the hosted repository, so a public package with the same name can never win. -->

## Commands and examples
### Minimal first pipeline (assembly line)
Use this to learn jobs, stages and artifacts without any real app. Commit it as `.gitlab-ci.yml`.
```yaml
stages: [build, test]

variables:
  BUILD_FILE_NAME: laptop.txt        # global variable, ALL_CAPS by convention

build laptop:
  stage: build
  image: alpine:3.20                 # small pinned image
  script:
    - mkdir build
    - echo "Mainboard" >> build/$BUILD_FILE_NAME   # >> appends
    - cat build/$BUILD_FILE_NAME
  artifacts:
    paths:
      - build                        # keep this folder for later jobs

test laptop:
  stage: test
  image: alpine:3.20
  script:
    - test -f build/$BUILD_FILE_NAME           # fails if the file is missing
    - grep "Mainboard" build/$BUILD_FILE_NAME  # exit 1 if text not found
```

**Predict first.** In which order do the jobs run? <details><summary>Check your prediction</summary>Stages run in the order listed and jobs in the same stage run in parallel. Not run here: it needs a GitLab project and runner.</details>

**Trace it.**
1. Define stages.
2. Add a build job that makes an artifact.
3. Add a test job.
4. Check the pipeline view.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
stages: [build, ___]
```
<details><summary>Check the blanks</summary><code>test</code></details>

### Parallel jobs, the default stage and `needs`
Two jobs in one stage run together; `needs` skips waiting for the whole stage.
```yaml
stages: [build, test, deploy]

build:
  stage: build
  script: [echo "build", mkdir -p out, echo ok > out/app.txt]
  artifacts: { paths: [out] }

unit tests:
  stage: test
  script: [echo "fast test"]

slow tests:
  stage: test
  script: [echo "slow test", sleep 20]

package:
  stage: deploy
  needs: [build, unit tests]      # starts without waiting for slow tests
  script: [cat out/app.txt]       # artifact from build is available via needs
```

**Predict first.** What does <code>needs</code> change? <details><summary>Check your prediction</summary>A job starts as soon as the named jobs finish instead of waiting for the whole stage. Not run here: needs GitLab.</details>

**Trace it.**
1. Two jobs share a stage.
2. Add needs.
3. Deploy waits only for what it needs.
4. The pipeline finishes sooner.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
deploy:
  needs: [___]
```
<details><summary>Check the blanks</summary><code>build</code></details>

### Node.js build, lint and test with cache
A typical front-end CI. Node 16 in older tutorials is end-of-life; use a current LTS tag.
```yaml
default:
  image: node:22-alpine           # applies to every job
  cache:
    key:
      files: [package-lock.json]  # new cache only when lockfile changes
    paths: [.npm/]

variables:
  npm_config_cache: "$CI_PROJECT_DIR/.npm"   # keep npm cache inside the project

stages: [build, test]

build website:
  stage: build
  script:
    - npm ci                       # clean, lockfile-exact install
    - npm run build
  artifacts:
    paths: [build]
    expire_in: 1 week

lint:
  stage: test
  script:
    - npm ci
    - npm run lint

unit tests:
  stage: test
  script:
    - npm ci
    - npm test -- --ci
  artifacts:
    when: always
    reports:
      junit: junit.xml              # shows test results in the merge request
```

**Predict first.** Why use a current LTS Node tag rather than Node 16? <details><summary>Check your prediction</summary>Node 16 is end-of-life and no longer gets security fixes. Cache is keyed by the lock file. Not run here: needs GitLab.</details>

**Trace it.**
1. Set the default image.
2. Cache node_modules by lock file.
3. Install, lint, test.
4. Pin the version.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
default:
  image: node:___-alpine
```
<details><summary>Check the blanks</summary><code>22</code></details>

### Smoke test a built site with a background server
Never run a server in the foreground: the job hangs until the 1 hour timeout.
```yaml
test website:
  stage: test
  image: node:22-alpine
  needs: [build website]
  script:
    - npm install --global serve
    - serve -s build -l 3000 &           # & puts the server in the background
    - sleep 5
    - apk add --no-cache curl
    - curl -sf http://localhost:3000 | grep "<title>My App</title>"   # static text, not JS-rendered text
```

**Predict first.** Why must the server run in the background? <details><summary>Check your prediction</summary>A foreground server never exits, so the job hangs until the one hour timeout. Not run here: needs GitLab.</details>

**Trace it.**
1. Start the server with &.
2. Wait a moment.
3. Request the page.
4. Stop the server.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- npx serve -s dist ___
```
<details><summary>Check the blanks</summary><code>&amp;</code></details>

### Run jobs only on certain branches (rules)
Replace the old `only/except`. Merge-request pipelines test; the default branch deploys.
```yaml
workflow:
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH && $CI_OPEN_MERGE_REQUESTS
      when: never                        # avoid duplicate pipelines
    - if: $CI_COMMIT_BRANCH

deploy:
  stage: deploy
  script: [./deploy.sh]
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH   # main only
    - changes: [docs/**/*]
      when: never                                    # skip when only docs changed
```

**Predict first.** Which pipelines test and which deploy? <details><summary>Check your prediction</summary>Merge-request pipelines test, and the default branch deploys. Not run here: needs GitLab.</details>

**Trace it.**
1. Set workflow rules.
2. Run tests on merge requests.
3. Deploy on the default branch.
4. Skip otherwise.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rules:
  - if: $CI_COMMIT_BRANCH == $___
```
<details><summary>Check the blanks</summary><code>CI_DEFAULT_BRANCH</code></details>

### Staging and production with a hidden template job
Same deploy logic twice; production needs a manual click. Variable `AWS_S3_BUCKET` is defined twice in Settings > CI/CD > Variables with different environment scopes.
```yaml
.deploy:                                  # leading dot = hidden template
  stage: deploy
  image:
    name: amazon/aws-cli:2.17.0           # pin a version
    entrypoint: [""]                      # image's default entrypoint is aws; clear it
  script:
    - aws --version
    - aws s3 sync build "s3://$AWS_S3_BUCKET" --delete   # upload build, remove stale files
    - echo "Deployed pipeline $CI_PIPELINE_IID to $CI_ENVIRONMENT_NAME"   # verify with a separate curl job

deploy staging:
  extends: .deploy
  environment:
    name: staging
    url: http://my-site-staging.s3-website-us-east-1.amazonaws.com
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH

deploy production:
  extends: .deploy
  environment:
    name: production                       # needed so the production-scoped variable is exposed
    url: http://my-site-prod.s3-website-us-east-1.amazonaws.com
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
      when: manual                         # continuous delivery: click to ship
```

**Predict first.** How does production differ from staging? <details><summary>Check your prediction</summary>Production needs a manual click, and each environment uses its own variable value. Both share a hidden template. Not run here: needs GitLab and a bucket.</details>

**Trace it.**
1. Write a hidden .deploy job.
2. Extend it twice.
3. Add when: manual for production.
4. Scope variables per environment.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
.deploy:
  script: ...

production:
  extends: ___
  when: manual
```
<details><summary>Check the blanks</summary><code>.deploy</code></details>

### Stamp a version file and verify it after deploy
Proves the deployed site is the build you just made.
```yaml
build website:
  stage: build
  script:
    - npm ci && npm run build
    - echo "$CI_PIPELINE_IID" > build/version.html   # pipeline number as app version
  artifacts: { paths: [build] }
```
```bash
# the check, run inside the deploy job after upload
curl -sf "$CI_ENVIRONMENT_URL/version.html" | grep "$CI_PIPELINE_IID"
```

**Predict first.** What proves the deployed site is the build you made? <details><summary>Check your prediction</summary>A version file stamped at build time with the commit SHA and checked after deploy. Not run here: needs GitLab.</details>

**Trace it.**
1. Write the SHA into a file.
2. Deploy.
3. Fetch the file.
4. Compare.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- echo "$___" > dist/version.txt
```
<details><summary>Check the blanks</summary><code>CI_COMMIT_SHA</code></details>

### Build and push a Docker image to the GitLab registry
Docker client container plus a dind daemon service.
```yaml
build image:
  stage: package
  image: docker:27                      # pin the major version you tested
  services:
    - docker:27-dind
  variables:
    DOCKER_TLS_CERTDIR: "/certs"        # enables TLS between client and daemon
  before_script:
    - echo "$CI_REGISTRY_PASSWORD" | docker login -u "$CI_REGISTRY_USER" --password-stdin "$CI_REGISTRY"   # stdin keeps it out of ps
  script:
    - docker build -t "$CI_REGISTRY_IMAGE:$CI_PIPELINE_IID" -t "$CI_REGISTRY_IMAGE:latest" .   # final dot is the build context
    - docker push --all-tags "$CI_REGISTRY_IMAGE"
```
```dockerfile
FROM nginx:1.27-alpine
COPY build /usr/share/nginx/html
```

**Predict first.** Why does the job need a docker client and a dind service? <details><summary>Check your prediction</summary>The client sends commands, and the dind service is the daemon that does the build. Not run here: needs a runner with Docker.</details>

**Trace it.**
1. Log in to the registry.
2. Build.
3. Tag by commit.
4. Push.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
services:
  - docker:27-___
```
<details><summary>Check the blanks</summary><code>dind</code></details>

### Test the image you just built as a service
Starts the new image next to a curl container and checks it answers.
```yaml
test image:
  stage: package
  needs: [build image]
  image: curlimages/curl:8.9.1
  services:
    - name: $CI_REGISTRY_IMAGE:$CI_PIPELINE_IID
      alias: website                    # reachable as http://website
  script:
    - sleep 3
    - curl -sf http://website/version.html | grep "$CI_PIPELINE_IID"
```

**Predict first.** What does this job check? <details><summary>Check your prediction</summary>That the freshly built image starts and answers a request from a curl container. Not run here: needs GitLab.</details>

**Trace it.**
1. Start the image as a service.
2. Wait.
3. Call it with curl.
4. Fail if no answer.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
needs: [___]
```
<details><summary>Check the blanks</summary><code>build image</code></details>

### Include GitLab's free security scanners
Maintained templates add jobs with one line each. Which scanners work depends on your plan; secret detection and basic SAST are available on free.
```yaml
include:
  - template: Jobs/Secret-Detection.gitlab-ci.yml   # finds committed keys and tokens
  - template: Jobs/SAST.gitlab-ci.yml               # static code analysis
  - template: Jobs/Dependency-Scanning.gitlab-ci.yml  # vulnerable libraries (some tiers differ)

stages: [build, test, scan, deploy]   # scanners default to the test stage

variables:
  SECRET_DETECTION_HISTORIC_SCAN: "false"   # set "true" once to scan full history
```

**Predict first.** Which scanners are available depends on what? <details><summary>Check your prediction</summary>On your GitLab plan: secret detection and basic SAST are typically available broadly. Not run here: needs GitLab.</details>

**Trace it.**
1. Include the template.
2. A scan job appears.
3. Read the report.
4. Fix findings.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
include:
  - template: Security/___.gitlab-ci.yml
```
<details><summary>Check the blanks</summary><code>SAST</code></details>

### Open-source scanners as plain jobs (works on any plan)
Use Trivy for images and Gitleaks for secrets when a template is not available.
```yaml
trivy image scan:
  stage: scan
  image:
    name: aquasec/trivy:0.55.0
    entrypoint: [""]
  script:
    - trivy image --exit-code 1 --severity HIGH,CRITICAL --no-progress "$CI_REGISTRY_IMAGE:$CI_PIPELINE_IID"   # fail on high or critical
  allow_failure: false
  variables:
    TRIVY_USERNAME: $CI_REGISTRY_USER
    TRIVY_PASSWORD: $CI_REGISTRY_PASSWORD

gitleaks:
  stage: scan
  image:
    name: zricethezav/gitleaks:latest   # pin a tag in real use
    entrypoint: [""]
  script:
    - gitleaks detect --source . --redact --verbose   # exit 1 when a secret is found
```

**Predict first.** Why use Trivy and Gitleaks as plain jobs? <details><summary>Check your prediction</summary>They work on any plan, with no template needed. Not run here: needs GitLab.</details>

**Trace it.**
1. Run Trivy on the image.
2. Run Gitleaks on history.
3. Fail on findings.
4. Review.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
script:
  - trivy image --exit-code ___ $IMAGE
```
<details><summary>Check the blanks</summary><code>1</code></details>

### Install and register your own runner on Ubuntu (authentication token)
Create the runner in the UI first (Settings > CI/CD > Runners > New project runner), copy the `glrt-` token. Registration tokens are deprecated and disabled in current GitLab versions.
```bash
# add GitLab's official apt repo and install the runner
curl -L "https://packages.gitlab.com/install/repositories/runner/gitlab-runner/script.deb.sh" | sudo bash
sudo apt-get install -y gitlab-runner docker.io

# register: token comes from the UI, executor docker keeps jobs isolated
sudo gitlab-runner register \
  --non-interactive \
  --url "https://gitlab.com" \
  --token "glrt-REPLACE_ME" \
  --executor "docker" \
  --docker-image "alpine:3.20" \
  --description "ubuntu-laptop-runner"

sudo gitlab-runner status           # service running?
sudo cat /etc/gitlab-runner/config.toml   # config; contains the token, keep it private
```

**Predict first.** Which kind of token does a new runner use? <details><summary>Check your prediction</summary>An authentication token starting with <code>glrt-</code> created in the UI. Registration tokens are deprecated. Not run here: needs root and GitLab.</details>

**Trace it.**
1. Create the runner in the UI.
2. Install gitlab-runner.
3. Register with the token.
4. Start the service.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo gitlab-runner register --token ___
```
<details><summary>Check the blanks</summary><code>glrt-...</code></details>

### The same pipeline in Jenkins (Jenkinsfile)
Declarative pipeline; the agent label picks which node runs it.
```groovy
pipeline {
  agent { docker { image 'node:22-alpine' } }     // build inside a container
  stages {
    stage('Build') { steps { sh 'npm ci && npm run build' } }
    stage('Test')  { steps { sh 'npm test' } }
    stage('Deploy') {
      when { branch 'main' }                      // like rules: if default branch
      input { message 'Deploy to production?' }   // like when: manual
      steps { sh './deploy.sh' }
    }
  }
  post { always { archiveArtifacts artifacts: 'build/**', allowEmptyArchive: true } }
}
```

**Predict first.** Which Jenkins field chooses the machine? <details><summary>Check your prediction</summary>The agent (label or Docker image). Same pipeline, different syntax. Not run here: needs Jenkins.</details>

**Trace it.**
1. Pick the agent.
2. Define stages.
3. Run steps.
4. Add post.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
agent { ___ { image 'node:22-alpine' } }
```
<details><summary>Check the blanks</summary><code>docker</code></details>

### The same pipeline in Azure Pipelines and GitHub Actions
Same ideas, different keywords. Azure first, then Actions.
```yaml
# azure-pipelines.yml
trigger: [main]
pool:
  vmImage: ubuntu-latest              # Microsoft-hosted agent
stages:
  - stage: Build
    jobs:
      - job: build
        steps:
          - script: npm ci && npm run build
            displayName: Build
          - publish: build            # artifact for later stages
            artifact: site
  - stage: Deploy
    dependsOn: Build
    jobs:
      - deployment: prod
        environment: production       # approvals are configured on the environment
        strategy:
          runOnce:
            deploy:
              steps: [script: echo deploying]
```
```yaml
# .github/workflows/ci.yml
name: ci
on: { push: { branches: [main] }, pull_request: {} }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci && npm run build && npm test
      - uses: actions/upload-artifact@v4
        with: { name: site, path: build }
```

**Predict first.** What are Azure's trigger and pool equivalents in Actions? <details><summary>Check your prediction</summary><code>on:</code> and <code>runs-on:</code>. Not run here: needs the services.</details>

**Trace it.**
1. Match trigger to on.
2. Match pool to runs-on.
3. Match steps.
4. Compare artifacts.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
runs-on: ubuntu-___
```
<details><summary>Check the blanks</summary><code>latest</code></details>

### Validate and debug a pipeline locally
Catch YAML mistakes before pushing.
```bash
# lint through the API (project id and token from your GitLab; the token needs api scope)
curl --silent --header "PRIVATE-TOKEN: $GITLAB_TOKEN" \
  --header "Content-Type: application/json" \
  --data "$(jq -n --rawfile c .gitlab-ci.yml '{content:$c}')" \
  "https://gitlab.com/api/v4/projects/$PROJECT_ID/ci/lint" | jq '.valid, .errors'

yamllint .gitlab-ci.yml             # pip install yamllint; finds indentation and syntax problems
git diff --check                    # catches stray whitespace in the YAML
```

**Predict first.** Why lint the file before you push? <details><summary>Check your prediction</summary>A YAML or keyword mistake costs a full failed pipeline. The API lint call or the editor's validator catches it. Not run here: needs a GitLab token.</details>

**Trace it.**
1. Post the file to the lint API.
2. Read the errors.
3. Fix.
4. Push.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl --header "PRIVATE-TOKEN: $TOKEN" "https://gitlab.com/api/v4/projects/$ID/ci/___"
```
<details><summary>Check the blanks</summary><code>lint</code></details>

### The same job in two dialects
```yaml
# .circleci/config.yml
version: 2.1
jobs:
  test:
    docker:
      - image: cimg/python:3.12
    steps:
      - checkout
      - run: pip install -r requirements.txt
      - run: pytest
workflows:
  main:
    jobs: [test]
```
```yaml
# a Tekton Task: the same work, as a Kubernetes object
apiVersion: tekton.dev/v1
kind: Task
metadata:
  name: test
spec:
  workspaces:
    - name: source
  steps:
    - name: pytest
      image: python:3.12-slim
      workingDir: $(workspaces.source.path)
      script: |
        pip install -r requirements.txt
        pytest
```
Not run here: the first needs a CircleCI project and the second a cluster with Tekton installed. Both files were checked as valid YAML.

**Predict first.** Where does the test job run in each version? <details><summary>Check your prediction</summary>In a container on CircleCI's machine in the first, and as a pod in your own cluster in the second.</details>

**Trace it.**
1. Both name an image, because each job starts in a clean container.
2. CircleCI has a built-in checkout step.
3. Tekton gets the code through a workspace, a shared volume filled by an earlier task.
4. Both turn red when pytest returns an exit code that is not zero.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
kind: ___
spec:
  ___:
    - name: pytest
```
<details><summary>Check the blanks</summary><code>Task</code>, <code>steps</code></details>

### See why one checksum beats a version number
```python
import hashlib
def digest(data): return hashlib.sha256(data).hexdigest()[:12]
store = {}
def publish(name, version, data):
    if (name, version) in store: return "refused: this version already exists"
    store[(name, version)] = data; return "stored " + digest(data)
print(publish("shop", "1.4.2", b"good build"))
print(publish("shop", "1.4.2", b"sneaky second build"))
tested = digest(store[("shop", "1.4.2")])
print("production gets what was tested:", digest(store[("shop", "1.4.2")]) == tested)
```
Output from a real run:
```text
stored eed81220ec31
refused: this version already exists
production gets what was tested: True
```

**Predict first.** What does the second publish print? <details><summary>Check your prediction</summary>refused: this version already exists. If it were allowed, test and production could run different files under one name.</details>

**Trace it.**
1. The checksum is worked out from the content, so any change gives another value.
2. publish looks for the name and version first.
3. The last line compares what was tested with what production would fetch.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if (name, version) in store: return "___"
store[(name, version)] = ___
```
<details><summary>Check the blanks</summary><code>refused</code>, <code>data</code></details>

## Try it
### Lab 1: Assembly-line pipeline
Goal: see stages, jobs, artifacts and exit codes work on gitlab.com.
1. Create a blank project on gitlab.com (private is fine) and complete account verification if asked.
2. Create `.gitlab-ci.yml` with the first example above and commit to main.
3. Open Build > Pipelines and click the running pipeline. Open each job log.
4. Download the artifact from the build job page.
5. Edit the file so the test greps for the word `Keyboard`, commit, and watch it fail. Read the log and find the command that returned exit code 1.
6. Fix it by adding `echo "Keyboard" >> build/$BUILD_FILE_NAME` to the build job.

**Verify:** the pipeline page shows two green stages (`build`, `test`); the failing run before step 6 showed `ERROR: Job failed: exit code 1` on `test laptop`.

### Lab 2: CI for a front-end app with merge-request gating
Goal: build, lint and test an app, and make main impossible to break.
1. Create a new Vite or Create React App project locally (`npm create vite@latest site -- --template react`), push it to a new GitLab project.
2. Add the Node build, lint, unit tests and `test website` jobs from the examples; add `lint` and `test` scripts to `package.json` if missing.
3. In Settings > Merge requests, enable "Pipelines must succeed". In Settings > Repository > Protected branches, set main to Allowed to push: No one.
4. Create a branch `feature/title`, change the page title, push, open a merge request, and wait for green.
5. Try `git push origin main` directly from your laptop.

**Verify:** the direct push prints `remote: GitLab: You are not allowed to push code to protected branches`, the MR shows the pipeline passed, and after merge a new pipeline runs on main (`git push origin main` rejected, `Merged` badge on the MR).

### Lab 3: Your own Ubuntu runner and a Docker image in the registry
Goal: run jobs on your machine, then build and push an image.
1. Install Docker (`sudo apt-get install -y docker.io`) and the runner using the Ubuntu example, creating a project runner in the UI and registering it with the `glrt-` token.
2. Add a tag `ubuntu` to the runner in the UI (Edit runner) and set `tags: [ubuntu]` on a test job in your pipeline.
3. Add the `Dockerfile` and `build image` job from the examples. Enable the registry under Deploy > Container Registry if hidden.
4. Push, then open Deploy > Container Registry.

**Verify:** `sudo gitlab-runner status` prints `gitlab-runner: Service is running`, the job log shows `Running on ... ubuntu-laptop-runner`, and the registry lists your image with a tag equal to the pipeline number.

### Lab 4: Staging, production and security gates (project lab)
Goal: take one app (your portfolio site or the bakery demo) through the whole pipeline: build, test, scan, package, deploy with approval, and verify.
1. Start from the Lab 2 repo. Add `version.html` stamping to the build job.
2. Add the Dockerfile and `build image`, `test image` jobs.
3. Include `Jobs/Secret-Detection.gitlab-ci.yml` and `Jobs/SAST.gitlab-ci.yml`, plus the Trivy job on the image.
4. Free, local deploy target: add a `deploy staging` job on your tagged Ubuntu runner that pulls the image and runs `docker run -d --name site-staging -p 8081:80 $CI_REGISTRY_IMAGE:$CI_PIPELINE_IID` after removing the old container (`docker rm -f site-staging || true`). Create a `staging` environment with url `http://localhost:8081`.
5. Add `deploy production` with `when: manual` on port 8082 and `environment: production`.
6. In Settings > CI/CD > Variables add a masked variable `FAKE_API_KEY` scoped to `production` only; in the staging job, print `echo "key length: ${#FAKE_API_KEY}"` and confirm it is empty there.
7. Deliberately commit a random fake key on a branch (`printf 'aws_access_key_id = AKIA%s\n' "$(LC_ALL=C tr -dc 'A-Z2-7' </dev/urandom | head -c 16)" > fake.env`) and confirm secret detection flags it, then remove it and rotate (treat it as leaked).
8. If you use a real cloud target, use free tiers only and delete everything at the end to avoid a bill.

**Verify:** `curl -s http://localhost:8081/version.html` prints the current pipeline number (for example `7`), Deploy > Environments lists `staging` and `production`, production waited for a click, and the secret-detection job failed or reported a finding on the branch with the fake key.

## Common mistakes
- **No pipeline appears after pushing** — the file is not exactly `.gitlab-ci.yml` at the repo root, or all jobs were filtered out by `rules` → fix the name and run CI Lint.
- **Pipeline stays "blocked" or "stuck" on gitlab.com** — account not verified for shared runners, or no runner matches your job tags → verify the account, or register a runner and match tags.
- **`yaml invalid` or job runs a command `-echo`** — missing space after `-`, missing colon after the job name, or bad indentation → use an editor that shows whitespace and run CI Lint.
- **`yarn: not found`, `npm: not found`, `curl: not found`** — the image does not contain the tool → use the official language image (`node:22-alpine`) or install it (`apk add --no-cache curl`).
- **File made in one job is missing in the next** — each job runs in a fresh container → declare `artifacts: paths:` and make the later job come from a later stage or use `needs`.
- **Test and build run at the same time and the test fails** — they sit in the same stage so they run in parallel → define `stages` and put the test job in a later stage.
- **Job hangs for an hour** — a server was started in the foreground → run it with `&` plus `sleep`, or use `services:`.
- **`curl | grep` cannot find text you see in the browser** — the page is rendered by JavaScript and curl only gets raw HTML → assert on static content like the title, or use a browser test tool.
- **Variable is empty (`s3:///`, `Invalid bucket name`)** — variable is Protected and the branch is not, or its environment scope does not match because the job has no `environment:` → protect the branch, or add the right `environment:` name.
- **`Unable to locate credentials`** — AWS variables missing or misspelled; names must be exactly `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION` → fix the names in Settings > CI/CD > Variables.
- **`aws` image job errors with strange usage text** — the image entrypoint is `aws` itself → set `entrypoint: [""]`.
- **`docker build` fails with "requires exactly 1 argument"** — missing the final `.` → add the build context dot.
- **Cannot connect to the Docker daemon** — dind service missing, wrong version pairing, or runner not privileged → add `services: docker:27-dind` and set `privileged = true` for the docker executor, or use Buildah.
- **curl right after a deploy fails** — the platform has not finished updating → use the provider's wait command (for example `aws elasticbeanstalk wait environment-updated`) instead of `sleep`.
- **Pipeline slows down over time** — big images and no cache → switch to alpine/slim images and cache dependencies by lockfile.
- **Surprise cloud bill** — resources like Elastic Beanstalk or EC2 left running after the lab → terminate everything and set a budget alert.

## Security notes
- Store secrets only in CI/CD variables or an external secret manager, never in `.gitlab-ci.yml` or the repo. Turn on Masked and Protected for every secret, and scope production secrets to the `production` environment.
- Masking only hides values in logs; a script that can be edited can still send the value elsewhere. Combine masking with protected branches, protected environments and tight control of who can edit the pipeline file.
- Never `echo` secrets or run `set -x` in jobs that handle them. Secrets committed once stay in git history, so rotate the secret first, then clean history.
- Give the pipeline its own identity with least privilege: a dedicated IAM user or, better, short-lived credentials through OIDC (`id_tokens`) so no long-lived cloud key is stored. Enable MFA on the root account; admin policies used in tutorials are for learning only.
- Use deploy tokens (read_registry, read_repository) for pulling images, never personal passwords. Log in with `docker login --password-stdin`.
- Protect main: no direct pushes, required merge requests, "Pipelines must succeed", and approvals from someone other than the author (prevent author approval). Use CODEOWNERS for `.gitlab-ci.yml` and deploy scripts.
- Separate runners per environment and select them with tags; production runners should only take jobs from protected branches. One runner serving both dev and prod lets a compromised dev pipeline reach production.
- Prefer ephemeral docker runners. Avoid the `shell` executor on shared machines: jobs run as the runner user on the host. Do not leave reusable SSH keys, shell history with secrets or broad network access on runner hosts.
- Running Docker-in-Docker needs privileged mode, which weakens isolation; run it only on dedicated runners or use a daemonless builder.
- Add scanners as gates: secret detection, SAST, dependency scanning, container scanning (Trivy), and fail on high and critical findings. Scan the image you will ship, then deploy that exact tag.
- Pin images and actions by version or digest, use official or verified images, and log tool versions for reproducibility. Watch for supply-chain compromise of dependencies and pipeline templates.
- Public cloud buckets need an explicit public-access override; keep credentials and config in non-public buckets. Use group-level permissions and review access when people change role. Change default credentials such as `admin/admin` or `jenkins:jenkins` before anything is exposed. For Jenkins, disable or restrict the script console, keep plugins patched, run builds on agents not the controller, and never expose port 8080 publicly.
- Detect: alert on pipeline-file changes to protected branches, self-approved merges, unexpected outbound connections from runners and dev pipelines touching production.

## Interview questions
**Q:** What is the difference between a stage and a job in GitLab CI?
**A:** A job is a set of commands; a stage is a group of jobs. Stages run in order, jobs inside one stage run in parallel, and a failed job stops later stages.

**Q:** What is a runner and what is an executor?
**A:** A runner is the agent that picks up jobs from GitLab and runs them. The executor is how it runs them, such as docker (fresh container per job), shell or kubernetes.

**Q:** Why do artifacts exist, and how do they differ from cache?
**A:** Each job starts in a fresh container, so artifacts carry results to later jobs and make them downloadable. Cache stores dependencies between pipelines to save time and is best-effort.

**Q:** Continuous delivery versus continuous deployment?
**A:** Delivery means every change is deployable and goes to staging automatically, but production needs a manual approval. Deployment pushes every green change to production with no click.

**Q:** What happens when a command in `script:` returns a non-zero exit code?
**A:** The job stops at that command and fails, remaining commands are skipped and later stages do not run unless you set `allow_failure`.

**Q:** How do you stop a pipeline from deploying from feature branches?
**A:** Use `rules: - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH` on the deploy job, and protect production variables and environments so unprotected branches cannot read them.

**Q:** What does `needs:` do?
**A:** It lets a job start as soon as the jobs it names finish, instead of waiting for the whole previous stage, forming a DAG and shortening the pipeline.

**Q:** Why use `extends` with a hidden job?
**A:** It removes duplication. A dot-prefixed template holds shared config, and staging and production jobs extend it and only add what differs.

**Q:** Why not use the `latest` tag for images in CI?
**A:** It changes without notice and can break a pipeline overnight or pull in a vulnerable version. Pinned tags or digests make runs reproducible.

**Q:** What is Docker-in-Docker and why is it used in CI?
**A:** A job runs in a container that has only a Docker client; a `docker:dind` service provides the daemon so the job can build and push images. It requires privileged mode, so use dedicated runners.

**Q:** What do Masked and Protected mean on a CI/CD variable?
**A:** Masked hides the value in job logs. Protected exposes it only to pipelines on protected branches or tags. Neither stops a malicious script from using the value, so access control still matters.

**Q:** Scenario: your pipeline passes but production shows the old site. What do you check?
**A:** Check the deploy job log and the environment page for the deployed version, then compare the live `/version.html` with the pipeline number. A common cause is deploying to the wrong scoped bucket or skipping the wait for the platform to finish.

**Q:** Scenario: a developer wants to add a deploy step that calls an unknown external URL. How do you control this?
**A:** Pipeline-file changes need review by CODEOWNERS, production runs on protected runners with limited egress, and a merge needs approval from someone other than the author.

**Q:** Why is one runner shared between dev and prod dangerous?
**A:** Whoever can run code in the dev pipeline runs it on the same machine that holds production access. Use separate tagged runners per environment and protected environments.

**Q:** Compare GitLab CI, Jenkins, Azure Pipelines and GitHub Actions.
**A:** GitLab CI is built into GitLab with YAML, runners and a registry. Jenkins is self-hosted, plugin-driven and uses a Jenkinsfile. Azure Pipelines uses YAML with service connections and environments approvals, and GitHub Actions uses event-driven workflows and reusable actions from a marketplace.

**Q:** How did GitLab runner registration change recently?
**A:** The old registration token flow is deprecated and removed in current versions. You create the runner in the UI, get an authentication token starting with `glrt-`, and pass it to `gitlab-runner register --token`.

## Quiz
### Which file defines a GitLab pipeline?
- [ ] pipeline.yml in /ci
- [x] .gitlab-ci.yml at the repository root
- [ ] gitlab.json in the home directory
- [ ] Jenkinsfile in the repository root
> GitLab only creates a pipeline from a file named exactly `.gitlab-ci.yml` in the root.

### Job A and Job B are in the same stage and Job C is in the next stage. What runs when?
- [ ] A, then B, then C
- [ ] C runs first
- [x] A and B in parallel, then C after both succeed
- [ ] All three in parallel
> Jobs within a stage run in parallel and the next stage starts only after the previous stage succeeds.

### A job creates `build/app.js` but the next job cannot see it. What is the usual fix?
- [ ] Use `latest` image tag
- [ ] Increase the job timeout
- [x] Declare `artifacts: paths: [build]` on the first job
- [ ] Rename the job to start with a dot
> Each job runs in a fresh container, so files must be passed with artifacts.

### Which setting makes a deploy job a click-to-run button?
- [ ] `allow_failure: true`
- [x] `rules: - when: manual`
- [ ] `needs: []`
- [ ] `cache: manual`
> `when: manual` pauses the job until a person starts it, which is the approval step in continuous delivery.

### A protected variable is empty in a feature-branch pipeline. Why?
- [ ] Variables expire after one day
- [ ] The variable name is lower case
- [x] Protected variables are only exposed to protected branches and tags
- [ ] Masking removes values from jobs
> Protected variables are withheld from unprotected refs, which is how production secrets stay out of feature branches.

### What does `entrypoint: [""]` do for the `amazon/aws-cli` image?
- [ ] Installs the AWS CLI
- [x] Clears the image's default entrypoint so GitLab can run your script
- [ ] Gives the job admin rights
- [ ] Caches the image
> The image's entrypoint is the `aws` command, which would swallow your shell commands unless you clear it.

### Which control best enforces the two-person rule on production changes?
- [ ] A policy document saying reviews are expected
- [ ] Masking the deploy variable
- [x] Protected main branch with required approvals that prevent author self-approval
- [ ] Using a bigger runner
> Policy only counts when a technical control enforces it, such as protected branches plus mandatory approvals.

### Why scope CI/CD variables per environment even if runners are separated?
- [ ] To make jobs run faster
- [ ] Because variables cannot be masked otherwise
- [x] So a dev pipeline cannot read production secrets
- [ ] To avoid writing `stages`
> Isolated runners do not help if a dev pipeline can still read a production-scoped secret, so scope both.

### What is the best reason to prefer `node:22-alpine` over a full `node` image in CI?
- [ ] Alpine images are always more secure
- [x] Smaller image, faster pulls and quicker jobs
- [ ] It includes Docker
- [ ] It removes the need for artifacts
> Smaller images download faster, though you must still check that needed tools exist.

### Which statement about masking a variable is correct?
- [ ] A masked variable can never be leaked
- [x] Masking hides the value in logs but does not stop a script from sending it elsewhere
- [ ] Masking encrypts the variable on the runner disk
- [ ] Masked variables are only for public projects
> Masking is log redaction only; use access control and protected branches as well.

### How do you register a runner today?
- [ ] Use the registration token printed in the project README
- [x] Create the runner in the GitLab UI and register it with the `glrt-` authentication token
- [ ] Copy `config.toml` from another machine
- [ ] Runners cannot be self-hosted
> Registration tokens are deprecated; runners are created in the UI and registered with an authentication token.

### Recall (CI/CD): what does a quality gate do?
- [ ] Speeds up builds
- [ ] Stores secrets
- [ ] Starts runners
- [x] Stops a change that fails checks
> Gates keep failing changes out of later stages.

### Recall (Jenkins): what runs the build steps in Jenkins?
- [ ] The plugin list
- [ ] The webhook
- [ ] The credentials store
- [x] An agent
> Agents (nodes) execute builds; the controller coordinates.

### Recall (Git): which branches should be protected?
- [x] The main branch
- [ ] Every feature branch
- [ ] No branch
- [ ] Only tags
> Protection on main stops direct pushes and enforces review.

### Where do the build jobs of a Buildkite pipeline run?
- [ ] Always in Buildkite's cloud
- [x] On agents that you own and run
- [ ] In the browser
- [ ] On GitHub's servers
> Buildkite hosts the control screen. Your own agents fetch the code and do the work.

### Why should a release version in an artifact repository never be overwritten?
- [x] The file you tested must be the file you deploy
- [ ] It saves disk space
- [ ] Version numbers would run out
- [ ] It makes downloads faster
> If 1.4.2 can change, nobody can say what is running. A new build gets a new version.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `.gitlab-ci.yml` | Pipeline definition at the repo root |
| `stages:` | Declares stage order; jobs in a stage run in parallel |
| `script:` | Shell commands of a job; first non-zero exit fails it |
| `image:` | Container the job runs in; pin the tag |
| `services:` | Sidecar containers (databases, dind, test images) with `alias:` hostname |
| `artifacts:` | Files kept and passed to later jobs; `expire_in`, `reports:` |
| `cache:` | Reuse dependencies between pipelines, keyed by lockfile |
| `rules:` | Conditions for a job (`if`, `changes`, `when`) |
| `when: manual` | Job waits for a click (continuous delivery) |
| `workflow:rules` | Decide whether the whole pipeline runs |
| `needs:` | Start a job as soon as named jobs finish (DAG) |
| `extends:` | Reuse config from a template job |
| `.hidden-job` | Dot-prefixed job that never runs; use as a template |
| `include:` | Pull YAML from files, projects or GitLab templates |
| `environment:` | Name and URL of a deployment target; tracked on Environments page |
| `variables:` | Define variables per pipeline or job |
| `CI_COMMIT_REF_NAME` | Branch or tag name of the pipeline |
| `CI_DEFAULT_BRANCH` | Name of the default branch |
| `CI_PIPELINE_IID` | Project-level pipeline number, handy as version |
| `CI_REGISTRY_IMAGE` | Path of the project's container registry |
| `CI_JOB_TOKEN` | Short-lived token to call GitLab APIs from a job |
| Masked / Protected / Scoped | Hide in logs / only protected refs / only one environment |
| `id_tokens:` | Request an OIDC token for short-lived cloud credentials |
| `allow_failure:` | Let a job fail without failing the pipeline |
| `tags:` | Choose which runners may take the job |
| `gitlab-runner register` | Register a runner with a `glrt-` authentication token |
| `docker:dind` | Docker daemon service for building images in jobs |
| Jenkinsfile / `azure-pipelines.yml` / `.github/workflows/*.yml` | Pipeline files of Jenkins, Azure Pipelines and GitHub Actions |
| `Jobs/SAST.gitlab-ci.yml` | GitLab template that adds static analysis |

## Go deeper
- DevOps with GitLab CI Course - Build Pipelines and Deploy to AWS (freeCodeCamp, Valentin Despa) — step-by-step build of a pipeline from toy example to Docker and AWS deploy.
- DevSecOps: CICD And Build Security (TryHackMe room walkthroughs) — runner setup, access gates, environment segregation and secret handling defences.
- DevSecOps: Source Code Security (TryHackMe walkthrough 6.1) — platform background and credential hygiene.
- Practical DevOps (Joakim Verona, Packt, 2016) — wide map of the pipeline and tool comparison; commands are dated.
- Agile Project Management with Azure DevOps (Joachim Rossberg, Apress) — planning-side vocabulary around Azure DevOps and CI team rules.
- https://docs.gitlab.com/ee/ci/ — official GitLab CI/CD documentation and keyword reference.
- https://docs.gitlab.com/runner/ — installing and configuring GitLab Runner.
- https://www.jenkins.io/doc/ — Jenkins and Jenkinsfile documentation.
- https://learn.microsoft.com/azure/devops/pipelines/ — Azure Pipelines YAML reference.
- https://docs.github.com/actions — GitHub Actions documentation.
