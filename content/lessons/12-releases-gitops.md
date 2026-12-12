---
id: releases-gitops
title: Release Strategies & GitOps
group: CI/CD
order: 12
level: intermediate → advanced
time: 9h
summary: Ship new versions to users safely with rolling, blue-green and canary releases, and let Git plus a controller like Argo CD keep the cluster exactly matching what you committed.
---
## Overview
A release strategy is the plan for how a new version of your software reaches real users. The simplest plan is "stop the old version, start the new one", which causes downtime and makes a bad release hurt everyone at once. Better plans replace the old version gradually (rolling update), run two full copies and flip traffic between them (blue-green), send a small slice of users to the new version first (canary), or hide unfinished features behind switches (feature flags). Each plan trades speed, cost, safety and complexity differently, and a good engineer can pick one and justify it.

GitOps is the second half of this lesson. It is a way of doing continuous delivery where a Git repository describes the desired state of your environments, and a controller running inside the cluster continuously pulls that repository and makes reality match it. You do not run `kubectl apply` from a laptop or from a CI server. You open a pull request, someone reviews it, it merges, and the controller applies it. A rollback is a `git revert`. The two most used controllers are Argo CD and Flux, both CNCF graduated projects.

In the pipeline, this lesson sits after CI: CI has built, tested and scanned an artifact (usually a container image) and pushed it to a registry. Release strategies decide how that image replaces the running version. GitOps decides who is allowed to make that change and how it is recorded. After this lesson you will be able to: tag and version a release; run rolling, blue-green and canary releases on Kubernetes using only core objects; roll back in under a minute; explain feature flags and expand/contract database changes; install Argo CD on a local kind cluster; wire a GitHub Actions pipeline so a merged commit becomes a running pod with no manual step; and recover from a bad release with `git revert`.

Everything here runs free on Ubuntu with Docker and kind (Kubernetes in Docker). With 16 GB RAM one kind cluster plus Argo CD is comfortable. No cloud account is required.

## Why it matters
**Before:** a release is an event. Someone logs into a server over SSH, pulls code, restarts a service, and hopes. Releases are batched into big, rare, scary drops, usually at night. Nobody can say exactly what is running in production, because people also "just fixed one thing" by hand. When it breaks, the rollback is a panicked search for the last working files, and the database may already have changed under it.

**After:** a release is a non-event. Every change is small, built once, versioned and promoted through environments as the same immutable image. Traffic shifts gradually, metrics watch the new version, and a bad one is stopped or reverted automatically or with one command. Git holds the record of what should be running, who approved it and when; the controller reverts hand edits to the live cluster.

**Real-world example:** in 2012 Knight Capital deployed new trading code to only 7 of 8 servers and reused an old feature flag that woke up dead code on the missed server. It lost roughly 440 million US dollars in about 45 minutes. The lessons map directly onto this lesson: deploy the same way everywhere and verify the version on every host, remove old flags, and always have a fast, rehearsed rollback. A GitOps controller makes "all servers run the same declared version" a checked, continuous fact instead of a hope.

## Diagram
```mermaid
flowchart LR
  Dev[Developer] -->|pull request| App[App repo]
  App -->|merge triggers| CI[CI pipeline]
  CI -->|push image| Reg[Registry]
  CI -->|bump tag commit| Cfg[Config repo]
  subgraph Cluster
    Argo[Argo CD] -->|apply| K8s[Kubernetes]
    K8s -->|pull image| Reg
  end
  Argo -->|pulls and compares| Cfg
  Ops[Rollback] -->|git revert| Cfg
```
Read it left to right. CI never touches the cluster. It only pushes an image and writes a new tag into the config repo. Argo CD, which lives inside the cluster, pulls the config repo, notices the live state differs, and applies the change. Rolling back is just another commit to the config repo.

## Core concepts
### Deploy versus release
Deploying means putting a new version of the code onto production infrastructure. Releasing means exposing it to users. They are separate decisions. You can deploy a version that nobody can reach (a second environment, a 0% canary, a feature behind a flag) and release it later with a switch. Separating the two is the main idea behind every strategy below: deploying becomes routine and low risk, and the risky moment, the release, becomes small, observable and reversible.

Analogy: a restaurant can cook a new dish in the back kitchen all day (deploy) and only add it to the menu at 7 pm (release).

### Build once, promote and version the same artifact
Build the container image one time, then move that exact image through dev, staging and production. Do not rebuild per environment: a rebuild can pull different dependency versions, so what you tested is not what you ship. Environment differences (replica counts, URLs, secrets) belong in configuration, not in the image. Promotion means changing which environment points at an existing image, not producing a new one. Tag images by version and commit SHA, and for production pin by digest (`image@sha256:...`) so the tag can never silently change underneath you. Never deploy `latest`: you cannot tell what runs, and rollback has no target.

Versioning: use Semantic Versioning, `MAJOR.MINOR.PATCH`. Patch is a bug fix, minor is a backward-compatible feature, major is a breaking change. A release is a Git tag (`v1.4.2`) on a specific commit, and CI builds the image from that tag. Annotated tags (`git tag -a`) store who tagged and why. Treat release tags as immutable: never move or reuse a tag. Keep a changelog so humans can see what changed. In a small team, tagging every merge to `main` with a build number or short SHA is also valid; the rule is that every running version maps to exactly one commit.

### Environments, gates and the two meanings of CD
A typical path is dev, staging (production-like), then production. Continuous delivery means every change is proven deployable and a human presses a button (or approves) to go to production. Continuous deployment means there is no human step: every green commit ships. Delivery is the common starting point; deployment needs strong automated tests, monitoring and fast rollback first. Gates are the checks between stages: automated tests, security scans, a manual approval, or a change window. Keep gates automated where you can, because manual approvals slow flow and rarely catch what tests would.

### Recreate and rolling updates
**Recreate** stops all old instances, then starts new ones. It is simple and needs no spare capacity, but there is downtime. Use it for batch jobs or when two versions truly cannot run together.

**Rolling update** replaces instances a few at a time, so some old and some new serve traffic during the rollout. Kubernetes Deployments do this by default. Two knobs matter: `maxSurge` (how many extra pods may exist above the desired count) and `maxUnavailable` (how many may be missing). Setting `maxUnavailable: 0` with `maxSurge: 1` means capacity never drops. A rolling update only protects you if readiness probes are correct: a pod joins the Service only when its probe passes, and if new pods never become ready the rollout stalls and the old pods keep serving. Requirement: old and new versions must be able to run side by side, including against the same database.

### Blue-green
Keep two identical production environments. Blue serves users now. Deploy the new version to green, test it privately with real infrastructure, then switch traffic from blue to green in one step (a load balancer rule, a DNS change, or in Kubernetes a Service selector change). The old blue stays running as an instant rollback: switch back. Strengths: near-zero downtime, full pre-release testing, fastest rollback. Costs: roughly double the capacity during the switch, and the database is shared, so schema changes must work for both versions. Long-lived sessions and in-flight transactions need care at the moment of switch. Note that both stacks are production-grade copies, not "development" environments.

### Canary
Send a small percentage of real traffic to the new version, watch error rate and latency, then increase (for example 5%, 25%, 50%, 100%) or abort. The name comes from the canary in the coal mine. It limits the blast radius of a bad release to a small slice of users. With plain Kubernetes you can approximate a canary by running a second Deployment with the same label the Service selects: traffic splits in proportion to pod counts, so 1 canary pod beside 9 stable pods is about 10%. That is coarse, because one canary among three pods exposes about 33% of users. For precise percentages (1%) you need weighted routing from an ingress controller, a service mesh, or Argo Rollouts. A canary is only as good as the metrics you watch; without alerts you are just doing a slow rollout.

### Feature flags and dark launches
A feature flag is a runtime switch in the code: `if flags.enabled("new_checkout", user)`. It lets you merge unfinished work to `main` (supporting trunk-based development), deploy it turned off (a dark launch), turn it on for staff, then 5% of users, then everyone, and turn it off instantly without redeploying. The flag value can come from an environment variable, a config file, a database row or a flag service (open-source options include Unleash and Flagsmith, or OpenFeature as a vendor-neutral API). Flags are technical debt: every flag doubles the paths to test. Give each flag an owner and an expiry, remove it after full rollout, and never reuse an old flag name for a new meaning, which is exactly how the Knight Capital incident happened.

### Rollback, roll forward and the database
Rollback means returning to the previous version. In Kubernetes `kubectl rollout undo` re-points the Deployment at the previous ReplicaSet in seconds. Roll forward means shipping a fix as a new release instead. Rollback is fast but only safe if the old code still works with current data. The database is the usual trap: a migration that drops a column cannot be undone by redeploying old code. Use **expand/contract** (parallel change): first expand (add the new column or table, keep the old one; both code versions work), then migrate data and switch code, and only in a later release contract (drop the old column). Every release must be rollback-compatible with the one before it. Rehearse rollback in staging; an untested rollback is a hope.

### GitOps principles and pull versus push delivery
GitOps rests on four ideas: the desired state is **declarative** (YAML, Helm, Kustomize), **versioned and immutable** in Git, **pulled automatically** by an agent, and **continuously reconciled** (the agent corrects drift). Compare delivery models. In push delivery, CI holds cluster credentials and runs `kubectl apply` or a deploy script. That makes your CI server a high-value target with admin keys to production, and nothing notices if someone changes the cluster by hand afterwards. In pull delivery, an agent inside the cluster reads Git and applies it, so the cluster opens no inbound access and CI needs no cluster credentials. Git becomes the audit trail (who, what, when, who approved) and a rollback is `git revert`. The catch: guarantees only hold if people cannot bypass Git, so restrict direct `kubectl` write access and protect the config branch.

### Two repositories: app code and config
Keep application source and deployment configuration in separate repositories (or at least separate folders and review rules). The app repo holds code, Dockerfile and CI. The config repo holds Kubernetes manifests, a Helm chart or Kustomize overlays, one folder or branch per environment. CI's last job writes the new image tag into the config repo. Why separate: a config change (scale to 5 replicas, roll back) should not need a code build; the config history reads as a clean deployment log; permissions differ (developers merge code, a smaller group approves production config); and CI pushing tag commits does not trigger itself in an endless loop.

### Argo CD and Flux
**Argo CD** is a Kubernetes controller with a web UI. You describe an `Application`: which Git repo, path and revision, and which cluster and namespace to deploy to. Argo CD compares the Git-rendered manifests (the desired state) with the live cluster and reports **Synced** or **OutOfSync**, plus health (**Healthy**, **Progressing**, **Degraded**, **Missing**). With automated sync it applies changes itself. **Prune** deletes cluster resources that were removed from Git. **Self-heal** reverts manual changes made to the live cluster. By default it checks Git about every 3 minutes; a webhook makes it immediate.

**Flux** is the other main tool, more command-line and Git-native, built from small controllers (source, kustomize, helm, notification, image automation). It is installed with `flux bootstrap`, which commits its own components into Git. Choose Argo CD when you want a UI, a clear app view and easy multi-team RBAC. Choose Flux when you prefer a lean controller set, native SOPS secret decryption and everything-as-CRDs. Both do the same core job. Spinnaker and Octopus are older or heavier alternatives.

### Progressive delivery with Argo Rollouts
Plain Deployments cannot hold at 10% and wait for a metric. **Argo Rollouts** adds a `Rollout` resource, a drop-in replacement for a Deployment, with declarative canary and blue-green steps: `setWeight: 20`, `pause`, `setWeight: 50`. With a supported traffic router (NGINX Ingress, Istio, Gateway API plugin and others) the weights are exact; without one it approximates using replica counts. An `AnalysisTemplate` queries metrics (for example Prometheus error rate) and automatically aborts and rolls back if they cross a threshold. This is called progressive delivery: release gradually, measure, decide automatically. It pairs with GitOps: Argo CD syncs the Rollout, and Argo Rollouts executes the careful traffic shift.

## Commands and examples
### Tag a release
Use when a commit on `main` is ready to ship. Tags make the release a permanent, named point in history.
```bash
git switch main && git pull --ff-only          # start from the latest main
git tag -a v1.4.0 -m "Release 1.4.0: add search"  # annotated tag with a message
git push origin v1.4.0                          # pushing the tag triggers the release workflow
git tag -l "v1.*"                               # list release tags
git show v1.4.0 --stat                          # see what the tag points at
# never move a published tag; fix forward with v1.4.1 instead
```

### Build and push an image from a tag (GitHub Actions)
Use to build once on tag push and publish to GitHub Container Registry, free for public images.
```yaml
# .github/workflows/release.yml
name: release
on:
  push:
    tags: ["v*"]                     # only run for version tags
permissions:
  contents: read
  packages: write                    # lets GITHUB_TOKEN push to ghcr.io
jobs:
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}   # no stored password needed
      - uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          # image names must be lowercase; the tag name becomes the image tag
          tags: ghcr.io/${{ github.repository_owner }}/hello:${{ github.ref_name }}
```

### Rolling update strategy in a Deployment
Use to control how fast pods are replaced and to keep capacity constant.
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 4
  revisionHistoryLimit: 10           # how many old ReplicaSets to keep for rollback
  selector:
    matchLabels: {app: web}
  strategy:
    type: RollingUpdate              # Recreate would cause downtime
    rollingUpdate:
      maxSurge: 1                    # at most 1 extra pod during the update
      maxUnavailable: 0              # never drop below 4 ready pods
  minReadySeconds: 5                 # a pod must stay ready 5s before it counts as available
  template:
    metadata:
      labels: {app: web}
    spec:
      containers:
        - name: web
          image: nginx:1.26
          ports: [{containerPort: 80}]
          readinessProbe:            # traffic only reaches pods that pass this
            httpGet: {path: /, port: 80}
            periodSeconds: 3
```

### Update, watch, inspect history and roll back
Use these five commands for every manual rollout and for rehearsing rollback.
```bash
kubectl set image deployment/web web=nginx:1.27          # trigger a rolling update
kubectl rollout status deployment/web --timeout=120s     # waits; exits non-zero if it stalls
kubectl annotate deployment/web kubernetes.io/change-cause="upgrade nginx to 1.27" --overwrite
kubectl rollout history deployment/web                   # list revisions
kubectl rollout undo deployment/web                      # back to the previous revision
kubectl rollout undo deployment/web --to-revision=1      # or a specific revision
# --record is deprecated; use the change-cause annotation above instead
```

Pausing mid-rollout works as a poor man's canary: stop, test the mixed state, then continue or undo.
```bash
kubectl set image deployment/web web=nginx:1.27 && kubectl rollout pause deployment/web
kubectl get pods -l app=web -o wide       # some pods old, some new
kubectl rollout resume deployment/web     # continue the rollout
# or: kubectl rollout undo deployment/web  (resume first if you undo while paused)
```

### Blue-green with a Service selector
Use to switch all traffic at once and keep the old version ready. Two Deployments, one Service.
```yaml
# blue-green.yaml: two Deployments distinguished by a "version" label
apiVersion: apps/v1
kind: Deployment
metadata: {name: web-blue}
spec:
  replicas: 2
  selector: {matchLabels: {app: web, version: blue}}
  template:
    metadata: {labels: {app: web, version: blue}}
    spec:
      containers:
        - {name: web, image: "hashicorp/http-echo:1.0", args: ["-text=BLUE v1"], ports: [{containerPort: 5678}]}
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: web-green}
spec:
  replicas: 2
  selector: {matchLabels: {app: web, version: green}}
  template:
    metadata: {labels: {app: web, version: green}}
    spec:
      containers:
        - {name: web, image: "hashicorp/http-echo:1.0", args: ["-text=GREEN v2"], ports: [{containerPort: 5678}]}
---
apiVersion: v1
kind: Service
metadata: {name: web}
spec:
  selector: {app: web, version: blue}      # the switch: change blue to green
  ports: [{port: 80, targetPort: 5678}]
```
```bash
kubectl apply -f blue-green.yaml
# cut over to green in one step (and back again to roll back)
kubectl patch service web -p '{"spec":{"selector":{"app":"web","version":"green"}}}'
```

### Canary with two Deployments and one label
Use to send roughly a fraction of traffic to a new version with core Kubernetes only.
```yaml
# The Service selects only app=web, so it spreads over stable AND canary pods.
apiVersion: v1
kind: Service
metadata: {name: web}
spec:
  selector: {app: web}
  ports: [{port: 80, targetPort: 5678}]
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: web-stable}
spec:
  replicas: 9                               # 9 stable + 1 canary = about 10% canary
  selector: {matchLabels: {app: web, track: stable}}
  template:
    metadata: {labels: {app: web, track: stable}}
    spec:
      containers:
        - {name: web, image: "hashicorp/http-echo:1.0", args: ["-text=stable v1"], ports: [{containerPort: 5678}]}
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: web-canary}
spec:
  replicas: 1                               # scale this up, scale stable down, to promote
  selector: {matchLabels: {app: web, track: canary}}
  template:
    metadata: {labels: {app: web, track: canary}}
    spec:
      containers:
        - {name: web, image: "hashicorp/http-echo:1.0", args: ["-text=canary v2"], ports: [{containerPort: 5678}]}
```

### Weighted canary with Nginx (no Kubernetes)
Use on a single VM or Docker Compose setup, where the proxy splits traffic by weight.
```nginx
# /etc/nginx/conf.d/app.conf
upstream app {
    server app_v1:8080 weight=9;   # 90% of requests
    server app_v2:8080 weight=1;   # 10% of requests: the canary
}
server {
    listen 80;
    location / { proxy_pass http://app; }
}
# promote: change to weight=5 / weight=5, then remove v1; abort: remove v2 and run nginx -s reload
```

### A simple feature flag
Use to ship code dark and turn it on gradually without redeploying. This version needs no service at all.
```python
import hashlib, os

# Flags come from config (env var here); a flag service replaces this in bigger systems.
ROLLOUT_PERCENT = int(os.getenv("NEW_CHECKOUT_PERCENT", "0"))   # 0 = dark launch

def enabled(flag_percent: int, user_id: str) -> bool:
    # Hash the user id so the same user always gets the same answer (sticky rollout).
    bucket = int(hashlib.sha256(user_id.encode()).hexdigest(), 16) % 100
    return bucket < flag_percent

def checkout(user_id):
    if enabled(ROLLOUT_PERCENT, user_id):
        return "new checkout"
    return "old checkout"       # kill switch: set NEW_CHECKOUT_PERCENT=0 and restart or reload
```

### Expand/contract database change
Use so a release can always be rolled back. Each step ships separately.
```sql
-- Release N (expand): add the new column, keep the old one. Old and new code both work.
ALTER TABLE users ADD COLUMN full_name text;
-- Backfill in batches, not one huge lock:
UPDATE users SET full_name = first_name || ' ' || last_name WHERE full_name IS NULL AND id BETWEEN 1 AND 10000;

-- Release N+1: code writes both columns, reads the new one.
-- Release N+2 (contract), only after N+1 is stable and rollback to N is no longer needed:
ALTER TABLE users DROP COLUMN first_name, DROP COLUMN last_name;
```

### Create a local cluster with kind
Use as the free practice cluster for every lab here.
```bash
# install kind and kubectl once (Ubuntu, amd64)
curl -Lo kind https://kind.sigs.k8s.io/dl/latest/kind-linux-amd64 && chmod +x kind && sudo mv kind /usr/local/bin/
sudo snap install kubectl --classic
kind create cluster --name gitops                 # one node, about 1 GB RAM
kubectl cluster-info --context kind-gitops        # confirm it answers
kubectl get nodes                                 # expect one Ready control-plane node
kind delete cluster --name gitops                 # clean up when finished
```

### Install Argo CD and log in
Use to get the controller and UI running on your kind cluster.
```bash
kubectl create namespace argocd
# --server-side avoids an annotation-size error on the large CRDs
kubectl apply -n argocd --server-side --force-conflicts \
  -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
kubectl -n argocd rollout status deploy/argocd-server --timeout=300s
# the first admin password lives in a Secret; change it and delete the Secret later
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d; echo
kubectl -n argocd port-forward svc/argocd-server 8080:443    # UI at https://localhost:8080 (user: admin)
```
For production, pin a release version in the URL instead of `stable`, and use SSO instead of the admin user.

### Declare an Argo CD Application
Use to tell Argo CD which Git path to keep in sync with which namespace.
```yaml
# apps/hello.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: hello
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/YOUR_USER/hello-config.git
    targetRevision: main                 # branch, tag or commit to follow
    path: overlays/dev                   # a folder with manifests or a kustomization.yaml, not a single file
  destination:
    server: https://kubernetes.default.svc   # the cluster Argo CD itself runs in
    namespace: hello
  syncPolicy:
    automated:
      prune: true                        # delete what was removed from Git
      selfHeal: true                     # undo manual edits to the live cluster
    syncOptions:
      - CreateNamespace=true
```
```bash
kubectl apply -f apps/hello.yaml           # the Application itself can also live in Git
```

### Use the argocd CLI
Use for scripting and for inspecting diffs without the UI.
```bash
# download the CLI from the Argo CD releases page, then:
argocd login localhost:8080 --username admin --password "$ARGO_PW" --insecure   # --insecure only for local self-signed TLS
argocd app list                        # sync and health status of every app
argocd app diff hello                  # what differs between Git and the cluster
argocd app sync hello                  # manual sync (if automated sync is off)
argocd app history hello               # deployed revisions
argocd app get hello --refresh         # force a fresh Git check
# note: "argocd app rollback" is refused while automated sync is on; revert in Git instead
```

### Kustomize overlays for environments
Use so one base serves dev, staging and production with small per-environment patches.
```bash
# hello-config/
#   base/deployment.yaml  base/service.yaml  base/kustomization.yaml
#   overlays/dev/kustomization.yaml   overlays/prod/kustomization.yaml
cat > overlays/dev/kustomization.yaml <<'YAML'
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: hello
resources:
  - ../../base
images:
  - name: ghcr.io/YOUR_USER/hello
    newTag: "1.0.0"          # CI rewrites only this line to release
replicas:
  - name: hello
    count: 1                 # prod overlay would say 3
YAML
kubectl kustomize overlays/dev | head -40     # render locally to preview what Argo CD will apply
kubectl apply -k overlays/dev                 # or apply without GitOps while experimenting
```

### CI bumps the image tag in the config repo
Use as the bridge between CI and GitOps: the pipeline commits the new tag, and Argo CD does the rest.
```yaml
# .github/workflows/ci.yml (app repo), second job
  bump-config:
    needs: image                             # runs only if build and push succeeded
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          repository: ${{ github.repository_owner }}/hello-config
          token: ${{ secrets.CONFIG_REPO_TOKEN }}   # fine-grained token: contents write on the config repo ONLY
          path: config
      - name: Write the new tag
        env:
          TAG: ${{ github.sha }}
        run: |
          cd config/overlays/dev
          sed -i "s|newTag: .*|newTag: \"${TAG}\"|" kustomization.yaml
          git config user.name  "ci-bot"
          git config user.email "ci-bot@users.noreply.github.com"
          git commit -am "hello: deploy ${TAG}"      # the commit message is your deploy log
          git push
```

### Gate production with an environment and serialise deploys
Use to require a human approval for production and to stop two deploys racing.
```yaml
  deploy-prod:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment: production          # Settings > Environments: add required reviewers and a wait timer
    concurrency:
      group: deploy-production       # only one production deploy at a time
      cancel-in-progress: false      # queue, never cancel a running deploy
    steps:
      - run: echo "Reviewer approved; promoting the same image to prod"
```
Required reviewers on private repositories need a paid GitHub plan; public repositories can use them on the free plan.

### Roll back in GitOps
Use for any bad release when Argo CD or Flux manages the app. The rollback is itself a reviewed, recorded commit.
```bash
cd hello-config
git log --oneline -5                  # find the bad commit that bumped the tag
git revert --no-edit <bad-commit>     # creates a new commit undoing it; history stays honest
git push                              # Argo CD syncs the old tag within about 3 minutes (or at once with a webhook)
argocd app get hello --refresh        # to skip the wait
kubectl -n hello rollout status deploy/hello
```

### Install Flux and bootstrap from Git
Use if you prefer Flux. It installs itself and commits its own manifests to your repo.
```bash
curl -s https://fluxcd.io/install.sh | sudo bash        # installs the flux CLI
export GITHUB_TOKEN=<fine-grained token with contents write on the repo>
flux check --pre                                         # verify the cluster is compatible
flux bootstrap github --owner=YOUR_USER --repository=fleet-infra \
  --branch=main --path=clusters/dev --personal           # creates the repo if needed
flux get kustomizations                                  # sync status
flux reconcile kustomization flux-system --with-source   # force an immediate sync
```

### Canary with Argo Rollouts
Use for stepwise, pausable canaries with automatic abort. Replaces a Deployment.
```yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata: {name: hello}
spec:
  replicas: 5
  selector: {matchLabels: {app: hello}}
  template:
    metadata: {labels: {app: hello}}
    spec:
      containers:
        - {name: hello, image: "nginx:1.26", ports: [{containerPort: 80}]}
  strategy:
    canary:
      steps:
        - setWeight: 20            # 20 percent (1 of 5 pods without a traffic router)
        - pause: {duration: 30s}   # watch metrics here
        - setWeight: 60
        - pause: {}                # wait indefinitely for a human to promote
```
```bash
kubectl create namespace argo-rollouts
kubectl apply -n argo-rollouts -f https://github.com/argoproj/argo-rollouts/releases/latest/download/install.yaml
# install the kubectl plugin (Linux amd64)
curl -LO https://github.com/argoproj/argo-rollouts/releases/latest/download/kubectl-argo-rollouts-linux-amd64
chmod +x kubectl-argo-rollouts-linux-amd64 && sudo mv kubectl-argo-rollouts-linux-amd64 /usr/local/bin/kubectl-argo-rollouts
kubectl apply -f rollout.yaml
kubectl argo rollouts set image hello hello=nginx:1.27   # changing the pod template starts a new rollout
kubectl argo rollouts get rollout hello --watch      # live tree of steps and pods
kubectl argo rollouts promote hello                  # skip the pause and continue
kubectl argo rollouts abort hello                    # send traffic back to stable
```

### Keep secrets out of Git (SOPS with age)
Use to commit encrypted secrets that only the cluster or you can decrypt.
```bash
sudo apt install -y age                              # age: small modern encryption tool
# download the sops linux amd64 binary from https://github.com/getsops/sops/releases, then:
chmod +x sops-*.linux.amd64 && sudo mv sops-*.linux.amd64 /usr/local/bin/sops
age-keygen -o age.key                                # prints the public key; keep age.key OUT of Git
kubectl create secret generic db --from-literal=password=s3cret --dry-run=client -o yaml > secret.yaml
# encrypt only the data fields, so diffs and keys stay readable
sops --encrypt --age "$(grep -o 'age1.*' age.key)" --encrypted-regex '^(data|stringData)$' secret.yaml > secret.enc.yaml
rm secret.yaml                                       # never commit the plaintext
git add secret.enc.yaml                              # safe to commit
# Flux decrypts SOPS natively; Argo CD needs a plugin such as KSOPS, or use Sealed Secrets / External Secrets instead
```

## Try it
### Lab 1: Rolling update, a bad release and rollback
Goal: watch Kubernetes keep the old version serving when a new version is broken, then roll back with one command.
1. Create the cluster: `kind create cluster --name gitops`.
2. Save the Deployment from the "Rolling update strategy" example as `web.yaml` and run `kubectl apply -f web.yaml`. Wait with `kubectl rollout status deployment/web`.
3. Open a second terminal and run `kubectl get pods -l app=web -w` so you can watch pods change.
4. Do a good upgrade: `kubectl set image deployment/web web=nginx:1.27`, then `kubectl rollout status deployment/web`. Notice that pods are replaced one at a time and the count never drops below 4 ready.
5. Do a bad upgrade with an image tag that does not exist: `kubectl set image deployment/web web=nginx:9.99.99`. In the watch window one new pod appears in `ErrImagePull` / `ImagePullBackOff`, and the old pods stay `Running`.
6. Confirm the rollout is stuck: `kubectl rollout status deployment/web --timeout=30s` prints "Waiting for deployment ... rollout to finish" and then times out with a non-zero exit code.
7. Roll back: `kubectl rollout undo deployment/web`, then `kubectl rollout history deployment/web`.

**Verify:** run `kubectl get deploy web -o jsonpath='{.spec.template.spec.containers[0].image}'; echo` and expect `nginx:1.27`. Run `kubectl get deploy web` and expect `READY 4/4`. The stuck pod from step 5 should be gone.

### Lab 2: Blue-green switch and a counted canary
Goal: perform an instant blue-green cutover and measure a canary split with a request loop.
1. Apply the blue-green manifest from the examples: `kubectl apply -f blue-green.yaml`.
2. Make a request helper: `kubectl run probe --image=curlimages/curl --restart=Never --command -- sleep 3600`. Wait until it is Running.
3. Send 10 requests: `kubectl exec probe -- sh -c 'for i in $(seq 10); do curl -s web; done'`. Every line says `BLUE v1`.
4. Cut over: `kubectl patch service web -p '{"spec":{"selector":{"app":"web","version":"green"}}}'` and repeat step 3. Every line now says `GREEN v2`. Roll back by patching the selector to `blue`.
5. Delete the blue-green objects (`kubectl delete -f blue-green.yaml`) and apply the canary manifest (9 stable pods, 1 canary pod). Wait for 10 ready pods.
6. Send 50 requests and count them: `kubectl exec probe -- sh -c 'for i in $(seq 50); do curl -s web; done' | sort | uniq -c`.
7. Scale the canary up to 3 and stable down to 7 (`kubectl scale deploy/web-canary --replicas=3` and `kubectl scale deploy/web-stable --replicas=7`) and count again.

**Verify:** in step 3 the output is 10 lines of `BLUE v1` and in step 4 it is 10 lines of `GREEN v2`. In step 6 expect roughly 5 `canary v2` against 45 `stable v1`; kube-proxy balancing is random, so counts vary a little but the canary share should be well under 25%. After step 7 the canary share rises to roughly 30%.

### Lab 3: Argo CD, self-heal and drift
Goal: install Argo CD, deploy from Git, then prove it undoes a manual change.
1. Create a public GitHub repository `hello-config` with a folder `base/` containing a Deployment named `hello` (2 replicas, image `nginx:1.27`, label `app: hello`) and a Service named `hello` on port 80. Commit and push.
2. Install Argo CD with the commands in the examples and reach the UI on `https://localhost:8080` with the admin password.
3. Edit `apps/hello.yaml` (the Application example): set `repoURL` to your repo and `path: base`. Apply it with `kubectl apply -f apps/hello.yaml`.
4. Watch the UI or run `kubectl -n argocd get application hello` until it shows `Synced` and `Healthy`. Check `kubectl -n hello get deploy hello` shows 2/2.
5. Cause drift on purpose: `kubectl -n hello scale deploy/hello --replicas=5`. Within seconds `kubectl -n hello get deploy hello -w` shows the count return to 2 because self-heal is on.
6. Change Git instead: edit `replicas: 3` in the repo, commit and push. Argo CD picks it up within about 3 minutes. Speed it up with `kubectl -n argocd annotate application hello argocd.argoproj.io/refresh=normal --overwrite`.
7. Turn self-heal off in the Application (`selfHeal: false`), repeat step 5 and observe the Application become `OutOfSync` while the cluster keeps 5 replicas. Turn it back on and watch it heal.

**Verify:** after step 5, `kubectl -n hello get deploy hello -o jsonpath='{.spec.replicas}'` prints `2` again. After step 6 it prints `3`, and `kubectl -n argocd get application hello -o jsonpath='{.status.sync.status}{" "}{.status.health.status}'` prints `Synced Healthy`.

### Lab 4 (project): One app through the whole pipeline, with a bad release and a git revert
Goal: take a small web app from `git push` to a running pod via CI, GitHub Container Registry and Argo CD, then survive a broken release by reverting in Git. This is the running project: the same flow can be reused for the bakery app, the church contributions app or AXEL.
1. Create two public GitHub repos: `hello-app` and `hello-config`. Keep your kind cluster and Argo CD from Lab 3.
2. In `hello-app` add `index.html` containing `<h1>Hello v1</h1>` and a `Dockerfile`:
   ```dockerfile
   FROM nginx:1.27-alpine
   COPY index.html /usr/share/nginx/html/index.html
   ```
3. In `hello-config` create `base/` (a Deployment `hello` with `maxUnavailable: 0`, `maxSurge: 1`, a readiness probe on `/`, image `ghcr.io/YOUR_USER/hello`, and a Service on port 80) plus `overlays/dev/kustomization.yaml` from the Kustomize example, with `namespace: hello`. Use lowercase for the username in image names.
4. Create a fine-grained personal access token limited to the `hello-config` repo with Contents: read and write. Store it in `hello-app` as the Actions secret `CONFIG_REPO_TOKEN`.
5. In `hello-app` add `.github/workflows/ci.yml` triggered on push to `main` with two jobs: `image` (build and push `ghcr.io/YOUR_USER/hello:${{ github.sha }}` using the build-push example, with the tag changed to the SHA) and `bump-config` (the CI-bumps-the-tag example). Push to `main`.
6. After the first run, open the package in GitHub (Packages, Package settings) and set visibility to public so kind can pull without credentials.
7. Point Argo CD at the config repo: reuse the Application example with `repoURL: .../hello-config.git`, `path: overlays/dev`. Apply it and wait for `Synced`/`Healthy`.
8. Release v2: change `index.html` to `Hello v2`, commit, push. Watch the Actions run, the new commit in `hello-config` ("hello: deploy <sha>") and the pod roll.
9. Ship a broken release: add `RUN echo "invalid;" > /etc/nginx/conf.d/default.conf` to the Dockerfile and push. The pipeline succeeds (CI cannot know) but nginx crashes at start. In a second terminal keep running `curl -s localhost:8081` against `kubectl -n hello port-forward svc/hello 8081:80`.
10. Observe: the new pod goes into `CrashLoopBackOff`, Argo CD shows the app `Degraded`, but the old v2 pod keeps serving because the readiness probe never passed.
11. Recover: in `hello-config` run `git revert --no-edit HEAD` and push. Argo CD syncs the previous tag. Then fix the Dockerfile in `hello-app` and ship v3 properly.

**Verify:** after step 8, `curl -s localhost:8081` prints `<h1>Hello v2</h1>` (restart the port-forward after a rollout), and `kubectl -n hello get deploy hello -o jsonpath='{.spec.template.spec.containers[0].image}'` shows your `ghcr.io/.../hello:<40-char sha>`. During step 10 the curl keeps returning `Hello v2` with no failed requests. After step 11, the image tag equals the one from step 8 and `kubectl -n argocd get application hello` shows `Synced Healthy`. `git log --oneline` in `hello-config` shows both the bad deploy commit and the revert, which is your audit trail.

## Common mistakes
- **Rollout never finishes and pods sit in `ImagePullBackOff`** — wrong image tag, a private registry without `imagePullSecrets`, or a GHCR package that is still private → check `kubectl describe pod`, fix the tag or make the package public, then `kubectl rollout undo` if you need service back first.
- **Rolling update causes brief errors even though pods are "Running"** — no readiness probe, so traffic reaches pods before the app is ready → add a readiness probe and use `maxUnavailable: 0` plus `minReadySeconds`.
- **Rollback fails or breaks the app** — the new release ran an irreversible database migration (dropped or renamed a column) → use expand/contract so every release works with the previous schema, and test rollback in staging.
- **`latest` tag in production** — you cannot tell what runs and rollback has no target, and nodes may cache a stale `latest` → tag by version and commit SHA, pin production by digest.
- **Canary exposes a third of users** — one canary pod among three, so traffic share equals pod share → canary only with many replicas, or use weighted routing (ingress, mesh, Argo Rollouts) for exact percentages.
- **Blue-green switch "worked" but users got errors** — green was never tested with real traffic, or it shares a database that old and new schemas cannot both use → smoke-test green privately first, keep the schema backward compatible, keep blue running until green is proven.
- **Argo CD shows `OutOfSync` forever or keeps fighting a field** — another controller (an HPA changing `replicas`, an operator injecting fields) edits a field Git also sets → remove `replicas` from the manifest when an HPA owns it, or add `ignoreDifferences` for that field.
- **Argo CD app has no resources or shows `Missing`** — the `path` points at a file instead of a folder, the destination namespace is empty, or the app was never synced → set `path` to the directory, set a namespace (or `CreateNamespace=true`), click Sync.
- **CI pipeline triggers itself in a loop** — the bump job commits to the same repo and branch that triggers the workflow → use a separate config repo, or add a path filter or `[skip ci]` and ignore bot commits.
- **Changes in Git do not appear for minutes** — Argo CD polls Git about every 3 minutes by default → add a GitHub webhook to Argo CD, or refresh manually while learning.
- **Someone fixed production with `kubectl edit` and the fix vanished** — self-heal restored what Git says → make the fix in Git. Treat this as a feature; if a hotfix truly cannot wait, pause auto-sync deliberately and commit the same change to Git straight after.
- **Plaintext secrets committed to the config repo** — Kubernetes Secrets are only base64, not encrypted → rotate the leaked values now (deleting the commit is not enough), then use Sealed Secrets, SOPS or External Secrets Operator.
- **`argocd app rollback` refuses to run** — rollback is blocked while automated sync is enabled, because sync would immediately undo it → `git revert` the config commit instead.
- **Old feature flags pile up and cause strange behaviour** — flags were never removed after rollout, or an old name was reused → give every flag an owner and expiry, delete it after 100% rollout, never recycle names.
- **Two deploys run at once and overwrite each other** — no serialisation in CI → add a `concurrency` group to the deploy job, or rely on the GitOps controller as the single writer.

## Security notes
- Prefer pull-based delivery. With GitOps, CI needs no cluster credentials and the cluster needs no inbound path for deployers, which removes the "CI server holds production admin keys" risk.
- Protect the config repo like production: branch protection on `main`, required reviews, status checks, CODEOWNERS for production paths, signed commits where feasible. Whoever can merge to it can deploy.
- Give the CI token the least privilege possible: a fine-grained token scoped to the one config repo with only contents write, stored as a secret, rotated regularly. Use `GITHUB_TOKEN` with `permissions:` set per job rather than a broad personal token.
- Never store secrets in plaintext in Git. Use Sealed Secrets, SOPS with age or KMS, or External Secrets Operator pulling from a vault. Remember that a leaked secret in history must be rotated, not merely deleted.
- Lock the cluster down so Git really is the only path: restrict `kubectl` write access to a break-glass role, use Kubernetes RBAC, and audit who can exec into pods. GitOps guarantees only hold if people cannot bypass Git.
- Use Argo CD AppProjects to restrict which repos, clusters and namespaces each team's applications may use, and RBAC for who may sync or delete. Disable or rotate the built-in `admin` account and prefer SSO. Do not expose the Argo CD UI to the internet without TLS and authentication.
- Scan before you promote: scan images (for example with Trivy) and manifests (kubeconform, Kyverno or policy checks) in CI, and fail the pipeline on high severity findings. Sign images (cosign) and verify signatures at admission for production.
- Pin versions: image digests, Argo CD and Rollouts installs by release rather than `stable` or `latest`, and GitHub Actions pinned by version tag (or commit SHA for third-party actions).
- Harden what you deploy: set `securityContext` with `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]` and `seccompProfile: RuntimeDefault`. Enforce it with Pod Security Standards or policy so a bad manifest cannot merge unnoticed.
- Keep an audit trail and a kill switch: release approvals recorded in pull requests or GitHub Environments, deploy events logged, and a feature flag or config switch operators can flip without a deploy. Verify after each deploy that every instance runs the expected version.
- Controllers run with broad permissions. Review the RBAC and the manifests of any controller (Argo CD, Flux, Rollouts, operators) you install, and keep them updated.

## Interview questions
**Q:** What is the difference between deploying and releasing?
**A:** Deploying puts new code on production infrastructure; releasing exposes it to users. Feature flags, canaries and blue-green let you deploy first and release later in a controlled, reversible way.

**Q:** What is GitOps?
**A:** An operating model where Git holds the declarative desired state and an agent in the cluster continuously pulls it and reconciles reality to match. Changes go through pull requests, Git is the audit log, and rollback is a revert.

**Q:** Push versus pull deployment: which do you prefer and why?
**A:** Pull. The cluster fetches its own config, so CI does not need production credentials, drift is detected and corrected continuously, and everything is auditable in Git. Push is simpler but makes CI a powerful credential holder and never notices manual changes.

**Q:** Compare rolling, blue-green and canary releases.
**A:** Rolling replaces instances gradually with no extra environment but mixed versions run together. Blue-green runs two full environments and flips traffic, giving instant rollback at double the cost. Canary sends a small share of real traffic to the new version first, limiting blast radius but needing good metrics.

**Q:** What do `maxSurge` and `maxUnavailable` control?
**A:** `maxSurge` is how many extra pods may exist above the desired count during a rolling update, and `maxUnavailable` is how many may be unavailable. `maxUnavailable: 0` with `maxSurge: 1` keeps full capacity throughout.

**Q:** A deployment rollout is stuck at 1 new pod. What do you do?
**A:** Check `kubectl rollout status`, `describe` the new pod and read its logs for image pull errors, failing readiness probes or crashes. The old pods are still serving, so there is no outage; fix forward or run `kubectl rollout undo`.

**Q:** How does a blue-green switch work in Kubernetes?
**A:** Run two Deployments with different version labels and point one Service at one of them via its selector. Changing the selector (or an ingress rule) moves all traffic at once, and changing it back is the rollback.

**Q:** How do you do a canary with plain Kubernetes, and what is its limit?
**A:** Run a second small Deployment with the same label the Service selects, so traffic splits by pod count. The percentage is coarse and tied to replicas, so for exact weights you need an ingress, service mesh or Argo Rollouts.

**Q:** What is a feature flag, and what risks does it add?
**A:** A runtime switch that turns code paths on or off per user or percentage without redeploying. The risks are extra test combinations, stale flags that become debt, and reused flag names that wake old code.

**Q:** Why can a rollback fail, and how do you prevent that?
**A:** Because database or API changes are not reversible by redeploying old code, for example a dropped column. Use expand/contract migrations and backward-compatible changes so each release works with the previous one, and rehearse rollback in the pipeline.

**Q:** What does Argo CD do when someone edits a live resource by hand?
**A:** It shows the app as OutOfSync, and with self-heal enabled it reverts the change to match Git. This is why Git must be the only path for changes.

**Q:** Why keep application code and deployment config in separate repos?
**A:** Config changes and rollbacks do not need a code build, the config history becomes a clean deployment log, permissions can differ (who approves production), and CI committing a tag does not retrigger itself.

**Q:** How do you handle secrets in a GitOps workflow?
**A:** Never commit plaintext. Encrypt them with Sealed Secrets or SOPS so only ciphertext is in Git, or keep them in a vault and sync them with External Secrets Operator. Rotate anything that was ever committed in the clear.

**Q:** Argo CD versus Flux?
**A:** Both are CNCF graduated GitOps controllers. Argo CD has a rich UI and app-centric model with AppProjects; Flux is a set of lean controllers driven by CRDs and the CLI, with native SOPS support. The choice is mostly team preference.

**Q:** What is progressive delivery and where does Argo Rollouts fit?
**A:** Releasing gradually while measuring and deciding automatically. Argo Rollouts replaces Deployments with a Rollout that has canary or blue-green steps and metric analysis that aborts a bad release on its own.

**Q:** Scenario: a bad release reached production through your GitOps pipeline. Walk through your response.
**A:** Stop the damage first by reverting the config commit (or flipping a flag), let Argo CD sync the previous version, and confirm health and metrics. Then investigate with the commit history, add the missing test or analysis step, and ship the fix as a new release.

**Q:** What is the difference between continuous delivery and continuous deployment?
**A:** Delivery keeps every change deployable and usually needs a human approval for production. Deployment removes that step and ships every change that passes the pipeline.

## Quiz
### Which strategy keeps a complete copy of the old version running so you can switch back instantly?
- [ ] Recreate
- [ ] Rolling update
- [x] Blue-green
- [ ] Canary

> Blue-green leaves the old environment untouched after the traffic switch, so rollback is just switching back.

### In pull-based GitOps, what does CI typically do at the end of a successful build?
- [ ] Run `kubectl apply` against the production cluster
- [x] Push the image and commit the new tag to the config repo
- [ ] SSH into the node and restart the container
- [ ] Delete the previous image from the registry

> CI only publishes the artifact and records the desired version in Git; the in-cluster controller applies it.

### What does `maxUnavailable: 0` with `maxSurge: 1` guarantee during a rolling update?
- [ ] Zero pods are ever created
- [ ] The update finishes in one second
- [x] Ready capacity never drops below the desired replica count
- [ ] Old and new versions never run together

> It adds one new pod before removing an old one, so available pods never fall below the desired number, although both versions run side by side briefly.

### One canary pod runs next to two stable pods behind the same Service. About what share of requests hits the canary?
- [ ] About 1 percent
- [ ] About 10 percent
- [x] About 33 percent
- [ ] About 50 percent

> Traffic splits by pod count, so 1 of 3 pods receives roughly a third of requests.

### Why is `argocd app rollback` refused when automated sync is enabled?
- [ ] Rollback is only available in the paid edition
- [ ] The cluster has no previous revisions
- [x] Auto-sync would immediately re-apply Git and undo the rollback
- [ ] The CLI cannot talk to the API server

> Git is the source of truth, so the supported rollback is a `git revert` that auto-sync then applies.

### What does Argo CD self-heal do?
- [ ] Restarts any crashed pod
- [ ] Rebuilds container images when a CVE is found
- [x] Reverts manual changes to the live cluster back to what Git declares
- [ ] Deletes the Git repository history on error

> Self-heal reconciles live resources to the Git state, undoing out-of-band edits.

### Which approach makes a database change safe to roll back?
- [ ] Drop the old column in the same release that adds the new one
- [x] Expand first, switch code, and contract in a later release
- [ ] Run the migration manually on production at night
- [ ] Take the application offline for the migration

> Expand/contract keeps the old schema working until the previous version is no longer needed.

### Why should you avoid the `latest` image tag in production?
- [ ] Docker blocks it on Kubernetes
- [ ] It is slower to download
- [x] You cannot tell which version runs, and rollback has no exact target
- [ ] It disables readiness probes

> `latest` is a moving label, so it breaks reproducibility, auditing and rollback.

### What is a dark launch?
- [ ] Deploying only at night
- [ ] Running the app without logs
- [x] Deploying code to production with the feature switched off for users
- [ ] Releasing to a private network only

> The code is deployed but hidden behind a flag, so it can be enabled later for chosen users.

### What does Argo Rollouts add that a plain Deployment lacks?
- [ ] Container image building
- [ ] Cluster autoscaling of nodes
- [x] Stepwise canary or blue-green with pauses and metric-based automatic abort
- [ ] Secret encryption at rest

> A Rollout resource defines weighted steps and analysis, enabling progressive delivery with automatic rollback.

### Why are secrets in a Kubernetes Secret manifest unsafe to commit as they are?
- [ ] YAML cannot hold passwords
- [x] The values are only base64 encoded, not encrypted
- [ ] Git refuses files over 1 KB
- [ ] Argo CD deletes Secrets on sync

> Base64 is an encoding anyone can reverse, so secrets need real encryption such as SOPS or Sealed Secrets before going into Git.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `git tag -a v1.2.0 -m "msg"` | Create an annotated release tag on the current commit |
| `git push origin v1.2.0` | Publish the tag (often triggers the release workflow) |
| SemVer `MAJOR.MINOR.PATCH` | Breaking change, compatible feature, bug fix |
| Image digest `image@sha256:...` | Immutable reference to exact image content |
| Recreate | Stop all old, start new; simple but has downtime |
| Rolling update | Replace instances gradually; Deployment default |
| Blue-green | Two full environments; flip traffic, instant rollback |
| Canary | Small share of traffic to new version first |
| Feature flag | Runtime switch to enable code without redeploying |
| Dark launch | Deploy with the feature off, enable later |
| Expand/contract | Add new schema, migrate, remove old in a later release |
| `maxSurge` / `maxUnavailable` | Extra and missing pods allowed during rolling update |
| `kubectl set image deploy/x c=img:tag` | Start a rolling update |
| `kubectl rollout status deploy/x` | Wait for rollout; non-zero exit if stuck |
| `kubectl rollout history deploy/x` | List revisions |
| `kubectl rollout undo deploy/x` | Roll back to previous revision |
| `kubectl rollout pause / resume deploy/x` | Hold or continue a rollout |
| `kubectl patch svc x -p ...` | Change a Service selector (blue-green cutover) |
| GitOps | Git as desired state, agent pulls and reconciles |
| Drift | Live state differs from declared state |
| Argo CD Application | CRD linking a Git path to a cluster namespace |
| Synced / OutOfSync | Live state matches / differs from Git |
| Healthy / Progressing / Degraded | Argo CD health of the resources |
| `prune` / `selfHeal` | Delete removed resources / revert manual edits |
| `argocd app diff / sync / get` | Inspect, apply and show an app |
| `kubectl kustomize dir` | Render Kustomize output locally |
| `flux bootstrap github` | Install Flux and commit its config to Git |
| Argo Rollouts `Rollout` | Deployment replacement with canary and blue-green steps |
| `kubectl argo rollouts promote / abort` | Continue or cancel a progressive rollout |
| SOPS / Sealed Secrets | Encrypt secrets so ciphertext can live in Git |
| `git revert <commit>` | GitOps rollback: new commit that undoes a change |

## Go deeper
- DevOps with Kubernetes (Saito, Lee, Wu, Packt 2017) — rolling update settings, rollout history, StatefulSet partitions and Helm (the book's Helm 2 and `--record` details are outdated; see the corrections in this lesson).
- Implementing Modern DevOps (David Gonzalez, Packt 2017) — blue-green and canary on Kubernetes with plain labels, and why tiny canaries expose too many users.
- Enterprise DevOps Playbook (Ott, Pham, Saker, O'Reilly 2016) — continuous delivery gates, feature toggles, canary versus blue-green.
- Effective DevOps with AWS (Nathaniel Felsen, Packt 2017) — delivery versus deployment and removing approvals with canaries and flags.
- DevOps with OpenShift (Picozzi, Hepburn, O'Connor, O'Reilly 2017) — promoting immutable images and deployment strategies with route weights.
- Securing DevOps (Julien Vehent, Manning 2018) — secrets handling with SOPS and KMS.
- DevOps for Finance (Jim Bird, O'Reilly 2015) — Knight Capital lessons, flags as debt, rollback drills.
- Secure GitOps (TryHackMe room, video walkthrough) — Argo CD sync, drift and `securityContext` hardening.
- ULTIMATE CI/CD Pipeline: Jenkins end to end project (Abhishek Veeramalla, YouTube 2023) — two-repo pattern and Argo CD with image tag updates.
- Argo CD documentation — https://argo-cd.readthedocs.io/
- Flux documentation — https://fluxcd.io/docs/
- Argo Rollouts documentation — https://argo-rollouts.readthedocs.io/
- Kubernetes Deployments — https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- Kustomize — https://kubectl.docs.kubernetes.io/references/kustomize/
