---
id: container-security
title: Container Security
group: Containers
order: 09
level: intermediate → advanced
time: 8h
summary: How to build, scan, sign, run and orchestrate containers so that a bug in one app does not become a breach of the whole host or cluster.
clear: true
---
## Overview
A container is just a Linux process with a restricted view of the system (namespaces), a resource budget (cgroups) and a trimmed set of powers (capabilities, seccomp, AppArmor). It is not a virtual machine: every container shares the host kernel. That makes containers fast and light, and it also means the safety of your host depends on how you configure each container. Container security is the habit of removing everything an attacker could use, at every stage from the Dockerfile to the running pod.

In the DevOps pipeline this topic sits on top of the Docker and Kubernetes lessons and touches every stage: **Build** (small, pinned, non-root images, no secrets in layers), **CI** (lint the Dockerfile, scan the image, fail the build, produce an SBOM, sign the image), **Deploy** (admission rules that only allow signed or compliant workloads), and **Run** (read-only filesystems, dropped capabilities, resource limits, network policies, least-privilege RBAC). The DevSecOps idea is "shift left": a problem found in the Dockerfile costs minutes, the same problem found in production costs an incident.

After this lesson you will be able to: explain why root in a container is dangerous and which settings turn a container into a host-level risk; write a hardened multi-stage Dockerfile; run containers with least-privilege flags in Docker and Compose; scan images with Trivy and Grype and make a scanner block a pipeline; keep secrets out of images; apply `securityContext`, Pod Security Admission, NetworkPolicy and RBAC in Kubernetes (on a local kind cluster); and describe image signing and SBOMs. Everything runs free on Ubuntu with Docker, kind and open-source tools.

**You will be able to:**
- Explain why containers share the host kernel and what namespaces, cgroups and capabilities each limit.
- Build a small, non-root, multi-stage image that holds no secrets in its layers.
- Scan, pin, sign and inventory (SBOM) an image and gate a pipeline on the result.
- Apply the same hardening in Docker flags, Compose and Kubernetes securityContext, NetworkPolicy and RBAC.

**Before you start:** You can build and run containers: [Docker](#docker). You can read a Dockerfile and use a Linux shell ([Linux for DevOps](#linux)).

## Why it matters
**Before:** you copy a Dockerfile from a tutorial. It uses `FROM node:latest`, runs as root, ships compilers and `curl`, bakes an `.env` into a layer, and the CI step "scans" the image but always exits 0. A vulnerable library in the base image is exploited, the attacker lands as root inside the container, finds the mounted Docker socket (added "to make CI work"), and now controls every container on the machine.

**After:** the same app builds from a pinned slim or distroless base, runs as UID 10001 with a read-only filesystem and no capabilities, has no shell for the attacker to use, and the pipeline refuses to publish any image with a fixable HIGH or CRITICAL CVE. If the app is still compromised, the attacker is stuck in a tiny, powerless box with no secrets and nowhere to go.

**Real-world example:** in 2020 researchers found Docker Hub images that secretly mined cryptocurrency and had been pulled about two million times. Teams that pulled "a handy image" without checking its Dockerfile, layers or scan results ran someone else's miner on their own servers. A scan-and-allow-list policy would have flagged it.

## Diagram
```mermaid
flowchart LR
    A[Dockerfile] --> B[Lint with hadolint]
    B --> C[Build multi-stage non-root]
    C --> D[Scan with Trivy]
    D -->|HIGH or CRITICAL| X[Fail build]
    D -->|clean| E[SBOM and sign]
    E --> F[Push to registry]
    F --> G[Admission check]
    G -->|policy fail| Y[Pod rejected]
    G -->|pass| H[Run hardened]
    H --> I[Limits caps seccomp netpol]
    H --> J[Runtime monitoring]
```

## Core concepts
### Containers share the host kernel
A VM has its own kernel; a container does not. Isolation comes from three Linux features: **namespaces** (what a process can see: PIDs, mounts, network, hostname), **cgroups** (how much CPU, memory and process count it may use) and **security modules** (capabilities, seccomp, AppArmor/SELinux). Analogy: containers are rooms in one office building; namespaces are the walls, cgroups are the electricity meter per room, and the other controls are the door locks. A kernel bug or a badly configured room can let someone walk through the walls, so we harden each layer. For extra isolation (untrusted code, multi-tenant clusters) look at sandboxed runtimes such as gVisor or Kata Containers.

<!-- simple: A virtual machine is a separate house. A container is a locked room inside a shared house: the walls (namespaces and cgroups) hide and limit what is inside, but the foundations (the kernel) are shared. -->
<!-- deep: Containers share the host kernel. Namespaces limit what a process can see (PIDs, mounts, network, hostname), cgroups limit how much it can use (CPU, memory, process count), and capabilities and seccomp limit what it can ask the kernel to do. A kernel bug can therefore affect every container. -->

### The threat model: what an attacker wants
Typical goals are: run code inside your container (via a vulnerable library or app bug), steal secrets (env vars, mounted files, cloud metadata credentials), **escape to the host**, move sideways to other containers or hosts, and use your CPU (cryptominers). Almost every container breakout in practice is not a clever kernel exploit but a **configuration choice**: privileged mode, a mounted Docker socket, shared host namespaces, extra capabilities, or an exposed Docker API. Hardening means removing those choices and shrinking the blast radius.

<!-- simple: Before defending, think like the burglar: get a foothold, steal keys, break into the host, move room to room, or just burn your electricity. -->
<!-- deep: Typical goals: run code through a vulnerable library, steal secrets from env vars, mounted files or cloud metadata, escape to the host, move sideways, or abuse resources (crypto mining). Each defence in this module blocks one of these steps. -->

### Why root in a container is dangerous
By default the process inside a container runs as UID 0. That UID 0 is the same root number as on the host, only fenced in. With any extra weakness (a writable host bind mount, a granted capability, a kernel bug) container root can become host root. Root also lets an attacker install tools, change files and spawn processes to starve the host. The fix is cheap: run as a non-root numeric user (`USER 10001`). Even better, use **rootless Docker** or **user namespace remapping** so that "root in the container" maps to an unprivileged UID on the host.

<!-- simple: Root inside a container is a master key to a room, but with the right extra weakness the same key opens the house, because UID 0 is the same number on the host. -->
<!-- deep: The container process runs as UID 0 by default, the same UID as host root. With a writable host bind mount, an extra capability or a kernel bug, that can become host root. Run as a non-root user and drop what you do not need. -->

### Minimal images shrink the attack surface
Every package in an image is code that can have a CVE and a tool an attacker can use. The ladder from fat to tiny is: full OS image (about 1 GB) → `-slim` or Alpine (tens of MB) → **distroless** (just the language runtime, no shell, no package manager) → `scratch` (empty, for static Go or Rust binaries). In one demo from the course material a naive Node image of 401 MB became 79.5 MB with multi-stage plus slim, and 52 MB with distroless. Trade-offs: distroless has no shell so debugging needs a `:debug` tag or `kubectl debug`, and its runtime versions can lag the newest release. Alpine uses musl instead of glibc, which occasionally breaks native modules. Note: some source notes use odd-numbered Node (25) or Node 20; prefer a current **LTS** (even-numbered) version, and check that your runtime has not reached end of life.

<!-- simple: Everything in an image is something that can have a vulnerability or be used by an attacker. Pack only what the app needs. -->
<!-- deep: From full OS image to slim or Alpine to distroless (runtime only, no shell) to scratch (nothing). Fewer packages means fewer CVEs and fewer tools for an attacker. The trade-off is harder debugging, solved with ephemeral debug containers. -->

### Multi-stage builds
A Dockerfile can have several `FROM` lines. Early stages hold compilers, dev dependencies and source; only the last stage becomes the image, and you copy just the artifact across with `COPY --from=builder`. Result: smaller image, no build tools in production. It is pointless if the last stage copies the whole previous stage anyway. Order instructions for layer caching: copy `package*.json` first, install, then copy source, so a code change does not redo `npm ci`.

<!-- simple: A multi-stage build is a workshop and a shop window. You build in the workshop with all the tools, then move only the finished product into the shop window. -->
<!-- deep: Several <code>FROM</code> lines. Only the last stage becomes the image, and <code>COPY --from=builder</code> carries the artifact across. Compilers, dev dependencies and source stay behind. -->

### Image layers remember everything
Each Dockerfile instruction is an immutable layer. If you `COPY .env .` and then `RUN rm .env`, the file is only hidden in the top layer; anyone who pulls the image can read it from the earlier layer. The same goes for tokens passed with `ARG` (visible in `docker history`). Rules: never copy secrets in, use BuildKit secret mounts for build-time secrets, use a `.dockerignore` to keep `.git`, `.env` and `node_modules` out of the build context, and inject runtime secrets at run time from a secret manager or orchestrator.

<!-- simple: Image layers are like a stack of transparent sheets. Draw a secret on one sheet, and a later sheet that wipes it still sits on top of the old one, which anyone can lift off. -->
<!-- deep: Each instruction creates an immutable layer. A file added in one layer and deleted in the next is still in the earlier layer, and ARG and ENV values show in <code>docker history</code>. Use BuildKit secrets and keep secrets out of the build context. -->

### Pin and verify what you pull
`latest` moves, so builds are not reproducible and a new CVE (or a malicious update) can arrive silently. Pin to a specific version tag, and for high-trust builds pin to the **digest** (`image@sha256:...`), which cannot change. Prefer official or verified-publisher images, read the Dockerfile of anything unfamiliar, check layers with `dive` or `docker history`, and scan before you trust. Keep a small set of approved base images and rebuild them on a schedule, because new CVEs appear against old images even when you change nothing.

<!-- simple: 'latest' is a moving target. A version tag is a name that can still be re-pointed. A digest is the fingerprint of the exact contents, which cannot change. -->
<!-- deep: Pin to a version tag for readability and to the digest (<code>image@sha256:...</code>) for high-trust builds. Update pins deliberately with a bot so updates are reviewed. -->

### Image scanning and the gate
A scanner (Trivy, Grype, Docker Scout) compares the packages in an image to vulnerability databases (CVE records scored with CVSS: 0.1-3.9 low, 4-6.9 medium, 7-8.9 high, 9-10 critical). Scanning is not enforcement: a scanner that exits 0 is just a report. A **gate** means a non-zero exit code on a chosen severity (`--exit-code 1 --severity HIGH,CRITICAL`) in a step that runs **before** the push and deploy steps. Use `--ignore-unfixed` so you are not blocked by CVEs that have no fix yet, keep an exceptions file for accepted risks, and give every exception an expiry date, because "temporary" exceptions become permanent. The cheapest way to cut findings is to update or slim the base image and rebuild. Scan the whole image (all layers) and also scan Dockerfiles, Compose files and Kubernetes manifests for misconfiguration (`trivy config`).

<!-- simple: A scanner checks the packages in your image against a database of known problems. It only advises; a gate in the pipeline makes the build fail when the result is too bad. -->
<!-- deep: Scanners such as Trivy, Grype and Docker Scout match packages to CVEs with CVSS severity (critical 9 to 10). Enforcement means a non-zero exit code on a threshold. Different databases catch different things and unfixed vulnerabilities need a documented decision, not silence. -->

### Capabilities, seccomp and AppArmor
**Capabilities** split root's power into about forty small pieces, for example `NET_BIND_SERVICE` (bind ports below 1024) or `SYS_ADMIN` (mount, many admin calls, very broad). Docker gives containers a default subset. Best practice: drop all, add back only what you need (`--cap-drop=ALL --cap-add=NET_BIND_SERVICE`). **Seccomp** filters which system calls a process may make (a guard at the door); Docker and Kubernetes (`RuntimeDefault`) have a sensible default profile, so never disable it with `seccomp=unconfined`. **AppArmor** (Ubuntu) is mandatory access control on files, network and capabilities per program. Seccomp answers "which calls", AppArmor answers "which resources"; use both layers. `--privileged` switches all of this off and gives the container nearly full host access, so avoid it outside special tooling (and treat that tooling as host-level trusted).

<!-- simple: Root's power is a ring of forty keys. Capabilities let a container carry only the few keys it needs. Seccomp and AppArmor are the rulebook of what it may ask the kernel to do. -->
<!-- deep: Drop all capabilities and add back only what is needed, such as NET_BIND_SERVICE. SYS_ADMIN is very broad and nearly equal to root. Docker's default seccomp profile blocks dozens of risky syscalls and AppArmor confines file and network access. Keep them on. -->

### Resource limits (cgroups)
Docker sets **no limits by default**; a value of 0 in `docker inspect` means unlimited. One runaway or malicious container can eat all RAM or fork until the host dies. Set `--memory`, `--cpus` and `--pids-limit` (fork-bomb protection) for every container, and in Kubernetes set `requests` and `limits` plus a `ResourceQuota` and `LimitRange` per namespace. Limits turn "the whole server died" into "one container was OOM-killed and restarted".

<!-- simple: Without limits, one noisy tenant can use all the electricity. Cgroups set the cap on memory, CPU and number of processes. -->
<!-- deep: Docker sets no limits by default. Use <code>--memory</code>, <code>--cpus</code> and <code>--pids-limit</code> (stops fork bombs). In Kubernetes use requests and limits and ResourceQuotas. -->

### The Docker daemon and socket are root
The Docker client talks to the daemon through `/var/run/docker.sock` (a Unix socket) or a TCP port. Anyone who can use that socket can start a container with the host filesystem mounted, which equals root on the host. This is why **adding a user to the `docker` group is equivalent to giving them root**, why **mounting the socket into a container is almost never acceptable** (a classic CI shortcut), and why the plain-text API port **2375 must never be exposed**. If remote access is needed use an SSH context (`docker context create ... host=ssh://user@host`) or TLS with client certificates on **2376**, plus a firewall. For CI, prefer daemonless or rootless builders (Kaniko, Buildah, rootless BuildKit) over a shared privileged daemon.

<!-- simple: The Docker socket is the master control panel. Whoever can press its buttons can start a container with the host's disk mounted, which means they are root on the host. -->
<!-- deep: Access to <code>/var/run/docker.sock</code> equals root. Never mount it into containers, never expose the daemon on TCP without TLS, limit the docker group, and consider rootless mode. -->

### Runtime hardening checklist
For each container: non-root user; `--read-only` root filesystem with `--tmpfs /tmp` for scratch space; `--cap-drop=ALL`; `--security-opt no-new-privileges` (blocks setuid privilege gain); default seccomp and AppArmor kept on; memory, CPU and PID limits; no `--privileged`, no `--pid=host`, no `--network=host`, no socket mount; publish only the ports that must be public and bind internal ones to `127.0.0.1`; secrets as files or from a manager, not baked in; a health check; and logs sent somewhere central with size limits. Immutable containers (never patch a running one, rebuild instead) fit this model.

<!-- simple: A hardening checklist turns the ideas into flags: run as a normal user, make the disk read-only, drop all capabilities, block privilege gain, set limits, publish only locally. -->
<!-- deep: Non-root user, <code>--read-only</code> with <code>--tmpfs /tmp</code>, <code>--cap-drop=ALL</code>, <code>no-new-privileges</code>, limits, localhost-only ports, default seccomp and AppArmor. Test that the app still works after each change. -->

### Kubernetes workload hardening
The same ideas appear in a pod's `securityContext`: `runAsNonRoot: true`, `runAsUser`, `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, `capabilities.drop: [ALL]` and `seccompProfile.type: RuntimeDefault`. **Pod Security Standards** define three levels (privileged, baseline, restricted) and the built-in **Pod Security Admission** controller enforces them per namespace using labels; try `restricted` first and fall back to `baseline` only with a reason. (PodSecurityPolicy was removed in Kubernetes 1.25; ignore old blog posts about it.) Also set `automountServiceAccountToken: false` for pods that never call the API.

<!-- simple: Kubernetes has the same locks, set in the pod's securityContext instead of docker flags. -->
<!-- deep: <code>runAsNonRoot</code>, <code>allowPrivilegeEscalation: false</code>, <code>readOnlyRootFilesystem</code>, <code>capabilities.drop: [ALL]</code> and <code>seccompProfile: RuntimeDefault</code>. Pod Security Admission can enforce the restricted standard per namespace. -->

### Kubernetes network and identity controls
By default every pod can talk to every pod. A **NetworkPolicy** selects pods by label and allows only listed traffic; start with a **default-deny** policy per namespace, then allow frontend → backend → database explicitly and allow DNS egress. Policies only work if the CNI plugin enforces them (Calico or Cilium do; check your cluster). **RBAC** is ServiceAccount (identity) + Role (allowed verbs on resources, namespaced) + RoleBinding (the link). Never give CI `cluster-admin` "to make it work": its blast radius is the cluster. Test with `kubectl auth can-i ... --as system:serviceaccount:<ns>:<sa>`. Kubernetes Secrets are only base64, not encryption, so enable encryption at rest and prefer an external store (External Secrets Operator, Vault, cloud secret managers, or SOPS for Git).

<!-- simple: By default every pod can talk to every pod, like an office with no internal doors. A default-deny NetworkPolicy closes all doors, and then you open only the ones needed. -->
<!-- deep: NetworkPolicies select pods by label and allow listed traffic. Start with default-deny in each namespace, then allow frontend to backend to database. They need a CNI plugin that enforces them. RBAC and ServiceAccounts give each workload only the API access it needs. -->

### Supply chain: SBOM, signing and admission
An **SBOM** (software bill of materials, from Syft or Trivy in SPDX or CycloneDX format) lists every package in an image, so when a new CVE drops you can search what you run. **Signing** (Sigstore **cosign**) proves an image came from your pipeline and was not changed; keyless signing uses your CI's OIDC identity instead of a long-lived key. **Admission control** closes the loop: a policy engine (Kyverno, OPA Gatekeeper, or Pod Security Admission) rejects pods that run as root, use `:latest`, pull from the wrong registry, or have no valid signature. Follow benchmarks to measure yourself: the **CIS Docker Benchmark** (checked by Docker Bench for Security or OpenSCAP) and **NIST SP 800-190** (application container security guide) are the standard references.

<!-- simple: An SBOM is the ingredients list on the packet. Signing is the tamper seal. Admission control is the shop assistant who refuses packets without a seal. -->
<!-- deep: SBOMs (SPDX or CycloneDX, from Syft or Trivy) let you search what you run when a new CVE appears. cosign signs images and verifies them by digest. An admission policy (Kyverno, Gatekeeper) rejects unsigned or latest-tag images in the cluster. -->

### Runtime detection and incident response
Prevention fails sometimes. Falco (eBPF-based) watches syscalls and alerts on odd behaviour such as a shell spawning in a web container or a write under `/etc`. Ship container logs and Kubernetes audit logs to a central place, alert on crash loops and unusual egress, and keep a runbook: isolate (network policy or scale to zero, do not delete evidence yet), capture logs and the image digest, rotate any secret the pod could read, rebuild from a clean image, and write down the lesson. Rebuild-and-redeploy beats patching a live container.

<!-- simple: Prevention sometimes fails, so you also need a smoke alarm. Runtime detection watches for odd behaviour such as a shell starting inside a web container. -->
<!-- deep: Falco watches syscalls through eBPF and alerts on events such as a shell in a container or a write under /etc. Ship container and Kubernetes audit logs to central storage. Have a plan: isolate, preserve evidence, rotate secrets, rebuild from a clean image. -->

## Commands and examples
### Check who you are and what a container can do
Run this to see the default (weak) posture of any container before you harden it.
```bash
docker run --rm alpine id                      # uid=0(root): default is root
docker run --rm alpine sh -c 'grep Cap /proc/self/status'   # CapEff shows the default capability set
docker run --rm --cap-drop=ALL alpine sh -c 'grep CapEff /proc/self/status'   # CapEff 0000000000000000 means no capabilities
docker inspect --format 'Mem={{.HostConfig.Memory}} CPU={{.HostConfig.NanoCpus}} PIDs={{.HostConfig.PidsLimit}}' <container>
# 0 or <nil> means unlimited: Docker sets no limits by default
```

**Predict first.** Which user will <code>id</code> report in a default Alpine container? <details><summary>Check your prediction</summary><code>uid=0(root)</code>: the default is root, and the capability line shows the default capability set. Not run here: Docker is not available in this workspace.</details>

**Trace it.**
1. Run id in a fresh container.
2. Read the capability bits in /proc.
3. Compare after hardening.
4. Note the root default.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm alpine ___
docker run --rm alpine sh -c 'grep ___ /proc/self/status'
```
<details><summary>Check the blanks</summary><code>id</code>, <code>Cap</code></details>

### Hardened multi-stage Dockerfile (Node, slim runtime)
Use when you want a small image with a non-root user and reproducible install.
```dockerfile
# syntax=docker/dockerfile:1
# --- build stage: big, thrown away ---
FROM node:24-slim AS builder
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci                      # exact versions from the lockfile, deterministic
COPY . .
RUN npm run build --if-present && npm prune --omit=dev   # drop dev dependencies

# --- runtime stage: only what must run ---
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
# numeric UID/GID so Kubernetes runAsNonRoot can verify it
RUN groupadd --system --gid 10001 app && useradd --system --uid 10001 --gid app --no-create-home app
COPY --from=builder --chown=10001:10001 /build/node_modules ./node_modules
COPY --from=builder --chown=10001:10001 /build/src ./src
# switch BEFORE CMD; nothing after runs as root
USER 10001:10001
# >1024 so no root or capability is needed to bind
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://127.0.0.1:8080/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/index.js"]
```
Debian-based images use `groupadd`/`useradd`; Alpine uses `addgroup -S` / `adduser -S`. Match the command to the base image.

**Predict first.** Which stage ends up in the final image, and which user runs the app? <details><summary>Check your prediction</summary>Only the last (runtime) stage, with a non-root user; the builder with compilers is discarded. Not run here: no Docker.</details>

**Trace it.**
1. Build in a fat stage.
2. Install only production dependencies.
3. Copy artifacts across.
4. Switch to a non-root user.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
FROM node:24-slim AS builder
...
FROM node:24-slim
COPY --___=builder /build /app
USER ___
```
<details><summary>Check the blanks</summary><code>from</code>, <code>node</code> (or a numeric non-root UID)</details>

### Distroless runtime stage
Use when the app needs only a runtime and you want no shell at all.
```dockerfile
FROM node:24-slim AS builder
WORKDIR /build
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src

# :nonroot tag already runs as UID 65532; entrypoint is already node
FROM gcr.io/distroless/nodejs24-debian13:nonroot
WORKDIR /app
COPY --from=builder /build/node_modules ./node_modules
COPY --from=builder /build/src ./src
# no shell, no apt, no curl inside
CMD ["src/index.js"]
# debugging: use the :debug-nonroot tag once, or kubectl debug (see below)
```
Check the distroless README for the exact current tags before you copy the name.

**Predict first.** Why can an attacker not open a shell in the distroless image? <details><summary>Check your prediction</summary>There is no shell binary in the image, so there is nothing to run. The nonroot tag already uses UID 65532. Not run here: no Docker.</details>

**Trace it.**
1. Build in the builder stage.
2. Copy into a distroless base.
3. Use the nonroot tag.
4. Debug with an ephemeral container.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
FROM gcr.io/distroless/nodejs24-debian13:___
```
<details><summary>Check the blanks</summary><code>nonroot</code></details>

### Static Go binary on scratch
The smallest possible image, for compiled languages.
```dockerfile
FROM golang:1.27 AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /app .   # static binary, needs no libc

# empty image: no shell, no OS packages
FROM scratch
# keep TLS roots
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=build /app /app
USER 10001:10001
ENTRYPOINT ["/app"]
```

**Predict first.** What does <code>CGO_ENABLED=0</code> do for the scratch image? <details><summary>Check your prediction</summary>It makes a static binary with no libc dependency, which is why it can run on an empty image. Not run here: no Go toolchain or Docker.</details>

**Trace it.**
1. Compile statically.
2. Strip debug info.
3. Copy the binary to scratch.
4. Set a non-root user.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
FROM scratch
COPY --from=build /app /app
USER ___
ENTRYPOINT ["/app"]
```
<details><summary>Check the blanks</summary><code>10001</code> (any non-root UID)</details>

### .dockerignore
Keep secrets and junk out of the build context so `COPY . .` cannot leak them.
```bash
cat > .dockerignore <<'EOF'
.git
.env
.env.*
node_modules
Dockerfile
docker-compose*.yml
*.pem
*.key
coverage
EOF
```

**Predict first.** Why list <code>.env</code> and <code>*.pem</code> in .dockerignore? <details><summary>Check your prediction</summary>So <code>COPY . .</code> cannot put them into the build context and then a layer. I did not build an image here; this only writes a text file.</details>

**Trace it.**
1. Create the file at the project root.
2. List secrets and keys.
3. List junk like node_modules.
4. Build and check.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
cat > .dockerignore <<'EOF'
.git
___
*.pem
EOF
```
<details><summary>Check the blanks</summary><code>.env</code></details>

### Pin a base image by digest
Use for production builds so the base cannot change under you.
```bash
docker pull node:24-slim
docker inspect --format '{{index .RepoDigests 0}}' node:24-slim   # prints node@sha256:...
# then in the Dockerfile:  FROM node:24-slim@sha256:<digest>
# let Dependabot or Renovate open PRs to bump it when a new digest ships
docker buildx imagetools inspect node:24-slim                      # shows digests per platform
```

**Predict first.** What does pinning by digest guarantee? <details><summary>Check your prediction</summary>That the base image content cannot change under you, unlike a tag. Not run here: it needs Docker and a registry.</details>

**Trace it.**
1. Pull the image.
2. Read its repo digest.
3. Put it after the tag in FROM.
4. Update with a bot.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker inspect --format '{{index .___ 0}}' node:24-slim
```
<details><summary>Check the blanks</summary><code>RepoDigests</code></details>

### Run a container with least privilege
The runtime checklist as one command.
```bash
# flags: read-only root fs + in-memory /tmp, no capabilities, no setuid gain,
# cgroup limits, non-root user, published on localhost only
docker run -d --name api \
  --read-only --tmpfs /tmp \
  --cap-drop=ALL \
  --security-opt no-new-privileges \
  --pids-limit 100 --memory 256m --cpus 0.5 \
  --user 10001:10001 \
  -p 127.0.0.1:8080:8080 \
  myorg/api:1.0.0
docker exec api id          # uid=10001: not root
docker exec api sh -c 'echo x > /etc/test'   # fails: read-only file system
```
Add back only what is needed, for example `--cap-add=NET_BIND_SERVICE` to bind port 80 without root.

**Predict first.** Which flag makes the root filesystem read-only, and which gives scratch space? <details><summary>Check your prediction</summary><code>--read-only</code> and <code>--tmpfs /tmp</code>. With <code>--cap-drop=ALL</code>, no-new-privileges, cgroup limits and a non-root user the container has far less power. Not run here: no Docker.</details>

**Trace it.**
1. Make root read-only.
2. Provide an in-memory /tmp.
3. Drop capabilities.
4. Limit memory, CPU and pids.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run -d --name api --read-only --tmpfs /tmp --cap-drop=___ --security-opt no-new-privileges myorg/api:1.0.0
```
<details><summary>Check the blanks</summary><code>ALL</code></details>

### Hardened Docker Compose service
Same controls in Compose v2 (`docker compose`). The top-level `version:` key is obsolete; omit it.
```yaml
services:
  api:
    image: ghcr.io/myorg/api:1.0.0          # pinned tag, built and scanned in CI
    user: "10001:10001"
    read_only: true
    tmpfs: [/tmp]
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    pids_limit: 100
    mem_limit: 256m
    cpus: 0.5
    ports: ["127.0.0.1:8080:8080"]          # not exposed to the network
    networks: [backend]
    secrets: [db_password]                  # mounted at /run/secrets/db_password
    environment:
      DB_PASSWORD_FILE: /run/secrets/db_password
  db:
    image: postgres:16-alpine
    networks: [backend]                     # no ports: published; only api can reach it
    secrets: [db_password]
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    volumes: [pgdata:/var/lib/postgresql/data]
networks:
  backend: { internal: true }               # no outbound internet for this network
volumes:
  pgdata:
secrets:
  db_password:
    file: ./secrets/db_password.txt         # chmod 600, in .gitignore, never committed
```

**Predict first.** What does the obsolete <code>version:</code> key tell you about Compose files? <details><summary>Check your prediction</summary>Compose v2 ignores it, so omit it. The service keeps the same hardening as the docker run flags. Not run here: no Docker.</details>

**Trace it.**
1. Pin the image tag.
2. Set a numeric user.
3. Make the filesystem read-only.
4. Drop capabilities and set limits.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
services:
  api:
    read_only: ___
    cap_drop: [ALL]
```
<details><summary>Check the blanks</summary><code>true</code></details>

### Build with a BuildKit secret (never ARG or ENV)
Use when a build needs a private registry token; the secret never lands in a layer.
```dockerfile
# syntax=docker/dockerfile:1
FROM node:24-slim AS builder
WORKDIR /build
COPY package*.json ./
# the file exists only for this RUN and is not saved in the image
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci
```
```bash
docker build --secret id=npmrc,src=$HOME/.npmrc -t myorg/api:1.0.0 .
docker history --no-trunc myorg/api:1.0.0 | grep -i npmrc || echo "no secret in history"
```

**Predict first.** Why does a BuildKit secret never land in an image layer? <details><summary>Check your prediction</summary>It is mounted only for the one RUN step and is not written to a layer, unlike ARG or ENV. Not run here: no Docker.</details>

**Trace it.**
1. Pass the secret at build time.
2. Mount it for one RUN.
3. Use it.
4. Check that docker history shows no value.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
RUN --mount=type=___,id=npmrc,target=/root/.npmrc npm ci
```
<details><summary>Check the blanks</summary><code>secret</code></details>

### Lint the Dockerfile with hadolint
Catches unpinned versions, `latest`, root user and bad apt usage before the build.
```bash
docker run --rm -i hadolint/hadolint < Dockerfile              # prints rule ids like DL3006 or DL3008
docker run --rm -i hadolint/hadolint hadolint --failure-threshold warning - < Dockerfile
# exit code is non-zero on findings, so it works as a CI gate
```

**Predict first.** What do rule IDs like DL3006 flag? <details><summary>Check your prediction</summary>A Dockerfile lint finding, for example an unpinned or latest base image. hadolint runs before the build. Not run here: no Docker.</details>

**Trace it.**
1. Pipe the Dockerfile in.
2. Read the rule IDs.
3. Fix the issues.
4. Fail CI on warnings.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm -i hadolint/hadolint < ___
```
<details><summary>Check the blanks</summary><code>Dockerfile</code></details>

### Scan an image with Trivy
Install Trivy from its apt repository (see the Trivy docs for the current key and repo lines), then scan.
```bash
trivy --version
trivy image node:24-slim                                       # table of CVEs by severity
trivy image --severity HIGH,CRITICAL --ignore-unfixed myorg/api:1.0.0
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 myorg/api:1.0.0
echo $?                                                        # 1 means the gate would fail the build
trivy image --format json -o report.json myorg/api:1.0.0       # machine-readable output
```

**Predict first.** Which Trivy option makes the command return failure for serious findings? <details><summary>Check your prediction</summary><code>--exit-code 1</code> together with a severity filter turns the scan into a gate. Not run here: it needs Trivy and a vulnerability database download.</details>

**Trace it.**
1. Scan the image.
2. Filter by severity.
3. Set the exit code.
4. Use the result in CI.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
trivy image --severity HIGH,CRITICAL --exit-code ___ node:24-slim
```
<details><summary>Check the blanks</summary><code>1</code></details>

### Scan Dockerfiles, Compose and Kubernetes manifests, and Git for secrets
Misconfiguration scanning and secret scanning, no image needed.
```bash
trivy config .                                  # flags root user, latest tag, privileged, missing limits in IaC and manifests
trivy fs --scanners vuln,secret,misconfig .     # one pass over the project folder
# secrets in Git history (also run as a pre-commit hook and in CI)
docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:latest detect --source /repo
```

**Predict first.** What does <code>trivy config .</code> check that image scanning does not? <details><summary>Check your prediction</summary>Misconfiguration in Dockerfiles, Compose files and Kubernetes manifests, such as root user, latest tags and privileged mode, with no image needed. Not run here: no Trivy.</details>

**Trace it.**
1. Scan configuration.
2. Scan the filesystem for vulnerabilities.
3. Scan for secrets.
4. Fix findings.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
trivy ___ .
trivy fs --scanners vuln,secret .
```
<details><summary>Check the blanks</summary><code>config</code></details>

### Scan with Grype and Docker Scout
A second opinion; different databases catch different things.
```bash
grype myorg/api:1.0.0 --scope all-layers --fail-on high   # non-zero exit on high or above
docker save myorg/api:1.0.0 -o api.tar && grype api.tar   # scan an exported image tarball
docker scout quickview myorg/api:1.0.0                    # needs Docker login; summary of CVEs and base-image advice
docker scout cves local://myorg/api:1.0.0
```

**Predict first.** Why use a second scanner? <details><summary>Check your prediction</summary>Different databases catch different things. Grype's <code>--fail-on high</code> gives a non-zero exit at high or above. Not run here: no Grype.</details>

**Trace it.**
1. Scan with Grype.
2. Fail on high.
3. Scan an exported tarball.
4. Compare findings.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
grype myorg/api:1.0.0 --fail-on ___
```
<details><summary>Check the blanks</summary><code>high</code></details>

### Inspect layers and audit a third-party image
Use before you trust an unfamiliar image.
```bash
docker history --no-trunc nginx:1.30 | head -20        # every Dockerfile step, including ARG and ENV values
dive nginx:1.30                                        # interactive layer explorer (install the binary from its releases page)
# red flags: useradd + sudoers, curl|sh, unknown binaries, ports you did not expect, unpinned base
```
Prefer the installed `dive` binary over running dive as a container: the container version needs the Docker socket mounted, which this lesson tells you to avoid.

**Predict first.** Where do ARG and ENV values appear for a third-party image? <details><summary>Check your prediction</summary>In the output of <code>docker history --no-trunc</code>, so check them before trusting an image. Not run here: no Docker.</details>

**Trace it.**
1. Read the history.
2. Browse layers with dive.
3. Look for secrets.
4. Decide whether to trust it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker history --no-___ nginx:1.30 | head -20
```
<details><summary>Check the blanks</summary><code>trunc</code></details>

### SBOM with Syft
Produce an inventory you can store and search later.
```bash
syft myorg/api:1.0.0 -o spdx-json=sbom.spdx.json       # list every package and version
grype sbom:sbom.spdx.json                              # scan the SBOM instead of the image
trivy image --format cyclonedx -o sbom.cdx.json myorg/api:1.0.0   # Trivy can emit one too
```

**Predict first.** Why produce an SBOM when you already scan? <details><summary>Check your prediction</summary>It is a stored inventory, so when a new CVE appears you can search what you run without rescanning every image. Not run here: no Syft.</details>

**Trace it.**
1. Generate the SBOM.
2. Store it.
3. Scan the SBOM.
4. Search it when a CVE drops.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
syft myorg/api:1.0.0 -o spdx-json=___
```
<details><summary>Check the blanks</summary><code>sbom.spdx.json</code></details>

### Sign and verify an image with cosign
Use after the scan passes, before the image is trusted anywhere.
```bash
cosign generate-key-pair                                # cosign.key (keep secret) and cosign.pub; local lab option
docker push ghcr.io/myorg/api:1.0.0
DIGEST=$(docker inspect --format '{{index .RepoDigests 0}}' ghcr.io/myorg/api:1.0.0)
cosign sign --key cosign.key "$DIGEST"                  # always sign the digest, not a moving tag
cosign verify --key cosign.pub "$DIGEST"                # prints the signature payload if valid
# keyless in CI (GitHub OIDC) needs no key file:
#   cosign sign "$DIGEST"
#   cosign verify "$DIGEST" --certificate-identity-regexp 'https://github.com/myorg/.*' --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

**Predict first.** What does cosign sign, the tag or the digest? <details><summary>Check your prediction</summary>The digest, since a tag can be moved. The private key stays secret and the public key verifies. Not run here: it needs a registry and keys.</details>

**Trace it.**
1. Generate a key pair.
2. Push the image.
3. Sign by digest.
4. Verify with the public key.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
cosign sign --key cosign.key ghcr.io/myorg/api@___
```
<details><summary>Check the blanks</summary><code>sha256:...</code> digest</details>

### GitHub Actions: build, scan gate, push
A minimal secure pipeline. Pin third-party actions to a release tag or, better, a commit SHA.
```yaml
name: image
on: { push: { branches: [main] }, pull_request: {} }
permissions: { contents: read }           # least privilege for GITHUB_TOKEN
jobs:
  build-scan-push:
    runs-on: ubuntu-latest
    permissions: { contents: read, packages: write, id-token: write }
    steps:
      - uses: actions/checkout@v7
      - name: Lint Dockerfile
        run: docker run --rm -i hadolint/hadolint < Dockerfile
      - name: Build (not pushed yet)
        run: docker build -t ghcr.io/${{ github.repository }}:${{ github.sha }} .
      - name: Trivy scan gate
        uses: aquasecurity/trivy-action@<pinned-release-or-sha>   # check the repo for the current release
        with:
          image-ref: ghcr.io/${{ github.repository }}:${{ github.sha }}
          severity: CRITICAL,HIGH          # no spaces in this list
          ignore-unfixed: true
          exit-code: '1'                   # 0 would make this a report, not a gate
      - name: Log in and push (only after the gate passed)
        if: github.ref == 'refs/heads/main'
        run: |
          echo "${{ secrets.GITHUB_TOKEN }}" | docker login ghcr.io -u ${{ github.actor }} --password-stdin
          docker push ghcr.io/${{ github.repository }}:${{ github.sha }}
```

**Predict first.** Why set <code>permissions: contents: read</code> in the workflow? <details><summary>Check your prediction</summary>Least privilege: a compromised step then cannot write to the repository. Pipeline order is build, scan gate, push. Not run here: it needs GitHub Actions.</details>

**Trace it.**
1. Check out the code.
2. Build the image.
3. Scan and fail on high.
4. Push only if the gate passes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
permissions: { contents: ___ }
```
<details><summary>Check the blanks</summary><code>read</code></details>

### Docker daemon hardening on Ubuntu
Host-level settings; always keep the daemon off the network.
```bash
sudo mkdir -p /etc/docker
sudo tee /etc/docker/daemon.json >/dev/null <<'EOF'
{
  "no-new-privileges": true,
  "live-restore": true,
  "log-driver": "json-file",
  "log-opts": { "max-size": "20m", "max-file": "5" }
}
EOF
sudo systemctl restart docker
ss -tlnp | grep -E ':2375|:2376' || echo "daemon not listening on TCP: good"
# remote use: SSH context, never a bare TCP port
docker context create prod --docker "host=ssh://deploy@203.0.113.10"
docker --context prod ps
# ufw does not control published Docker ports by default; bind to 127.0.0.1 or put a reverse proxy in front
```

**Predict first.** Why keep the daemon off the network? <details><summary>Check your prediction</summary>A reachable Docker API is remote root. daemon.json can also set no-new-privileges and log options. Not run here: it edits system files and needs root.</details>

**Trace it.**
1. Create /etc/docker.
2. Write daemon.json.
3. Restart the daemon.
4. Check docker info.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo mkdir -p /etc/docker
sudo tee /etc/docker/___ >/dev/null <<'EOF'
```
<details><summary>Check the blanks</summary><code>daemon.json</code></details>

### Rootless Docker (optional, strongest local isolation)
Daemon and containers run as your normal user, so container root is not host root.
```bash
sudo apt install -y uidmap docker-ce-rootless-extras   # needs Docker's apt repo
dockerd-rootless-setuptool.sh install                  # run as your normal user, not with sudo
export DOCKER_HOST=unix:///run/user/$(id -u)/docker.sock
docker info --format '{{.SecurityOptions}}'            # should include rootless
# limits: ports below 1024 and some network features need extra config
```

**Predict first.** In rootless Docker, what is container root on the host? <details><summary>Check your prediction</summary>An unprivileged user, so a container escape gives much less. Not run here: it needs uidmap and the Docker apt repo.</details>

**Trace it.**
1. Install uidmap and extras.
2. Run the setup tool.
3. Point DOCKER_HOST at the user socket.
4. Test a container.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
dockerd-rootless-setuptool.sh ___
```
<details><summary>Check the blanks</summary><code>install</code></details>

### Docker Bench for Security (CIS check of a host)
Benchmark your own machine against CIS recommendations.
```bash
git clone https://github.com/docker/docker-bench-security.git
cd docker-bench-security && sudo sh docker-bench-security.sh   # PASS, WARN, INFO lines per CIS item
# read WARN lines first; fix, rerun, and keep the result as evidence
```

**Predict first.** What do PASS, WARN and INFO lines in Docker Bench mean? <details><summary>Check your prediction</summary>Each CIS item is checked: PASS is met, WARN needs attention, INFO is informational. Not run here: it needs Docker on a host and network access to clone.</details>

**Trace it.**
1. Clone the benchmark.
2. Run it as root.
3. Read WARN lines.
4. Fix and rerun.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git clone https://github.com/docker/___.git
```
<details><summary>Check the blanks</summary><code>docker-bench-security</code></details>

### Check and tighten seccomp and AppArmor
Use when a profile must be tightened for a specific app.
```bash
docker info --format '{{.SecurityOptions}}'                    # shows seccomp and apparmor in use
sudo aa-status | head                                          # AppArmor loaded, number of profiles
# custom seccomp profile (JSON allow-list); test thoroughly, a missing syscall crashes the app
docker run --rm --security-opt seccomp=./profile.json alpine true
# load and use a custom AppArmor profile
sudo apparmor_parser -r -W ./my-profile
docker run --rm --security-opt apparmor=my-profile alpine true
# never in production: --security-opt seccomp=unconfined, apparmor=unconfined, --privileged
```

**Predict first.** Where do you see which seccomp and AppArmor profiles are in use? <details><summary>Check your prediction</summary><code>docker info</code> lists the security options, and <code>aa-status</code> lists loaded AppArmor profiles. Not run here: no Docker.</details>

**Trace it.**
1. Check docker info.
2. Check AppArmor status.
3. Identify the profile.
4. Tighten it for the app.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker info --format '{{.___}}'
```
<details><summary>Check the blanks</summary><code>SecurityOptions</code></details>

### Kubernetes: hardened pod securityContext
Add to every Deployment; this passes the `restricted` Pod Security level.
```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: api, namespace: shop }
spec:
  replicas: 2
  selector: { matchLabels: { app: api } }
  template:
    metadata: { labels: { app: api } }
    spec:
      automountServiceAccountToken: false   # app never calls the Kubernetes API
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        seccompProfile: { type: RuntimeDefault }
      containers:
        - name: api
          image: ghcr.io/myorg/api:1.0.0    # pinned tag; digest is better
          ports: [{ containerPort: 8080 }]
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: { drop: [ALL] }
          resources:
            requests: { cpu: 100m, memory: 128Mi }
            limits: { cpu: 500m, memory: 256Mi }
          volumeMounts: [{ name: tmp, mountPath: /tmp }]
      volumes:
        - name: tmp
          emptyDir: {}                      # the only writable path
```

**Predict first.** Which setting blocks a container from gaining more privileges than its parent? <details><summary>Check your prediction</summary><code>allowPrivilegeEscalation: false</code>. With runAsNonRoot, a read-only root filesystem, dropped capabilities and RuntimeDefault seccomp it meets the restricted level. Not run here: no cluster.</details>

**Trace it.**
1. Require non-root.
2. Block privilege escalation.
3. Read-only root filesystem.
4. Drop all capabilities.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
securityContext:
  runAsNonRoot: true
  allowPrivilegeEscalation: ___
```
<details><summary>Check the blanks</summary><code>false</code></details>

### Kubernetes: Pod Security Admission labels
Enforce a standard for a whole namespace with labels, no extra software.
```bash
kubectl create namespace shop
kubectl label namespace shop \
  pod-security.kubernetes.io/enforce=restricted \
  pod-security.kubernetes.io/warn=restricted \
  pod-security.kubernetes.io/audit=restricted
# test: a root pod must be rejected
kubectl -n shop run bad --image=nginx:1.30 --restart=Never    # Error: violates PodSecurity "restricted"
```

**Predict first.** What is the difference between enforce and warn labels? <details><summary>Check your prediction</summary>Enforce rejects violating pods, warn only shows a warning to the user. Not run here: no cluster.</details>

**Trace it.**
1. Create the namespace.
2. Label with enforce=restricted.
3. Label with warn=restricted.
4. Try a bad pod.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl label namespace shop pod-security.kubernetes.io/enforce=___
```
<details><summary>Check the blanks</summary><code>restricted</code></details>

### Kubernetes: default-deny NetworkPolicy and an allow rule
Zero trust for pod traffic: deny everything, then allow what is needed.
```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: default-deny-all, namespace: shop }
spec:
  podSelector: {}                 # all pods in the namespace
  policyTypes: [Ingress, Egress]  # no rules listed = nothing allowed
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: allow-frontend-to-api, namespace: shop }
spec:
  podSelector: { matchLabels: { app: api } }
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: frontend } } }]
      ports: [{ protocol: TCP, port: 8080 }]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: allow-dns-egress, namespace: shop }
spec:
  podSelector: {}
  policyTypes: [Egress]
  egress:
    - to: [{ namespaceSelector: {}, podSelector: { matchLabels: { k8s-app: kube-dns } } }]
      ports: [{ protocol: UDP, port: 53 }, { protocol: TCP, port: 53 }]
```

**Predict first.** What does an empty <code>podSelector: {}</code> select? <details><summary>Check your prediction</summary>Every pod in the namespace, so the default-deny policy blocks all traffic until an allow rule is added. Not run here: it needs a cluster with a CNI that enforces policies.</details>

**Trace it.**
1. Select all pods.
2. Deny all ingress and egress.
3. Add an allow rule for the frontend.
4. Test connectivity.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
spec:
  podSelector: {}
  policyTypes: [Ingress, ___]
```
<details><summary>Check the blanks</summary><code>Egress</code></details>

### Kubernetes: least-privilege RBAC for CI, verified
A deployer that can only manage Deployments in one namespace.
```bash
kubectl -n shop create serviceaccount ci-deployer
kubectl -n shop create role deployer --verb=get,list,watch,create,update,patch --resource=deployments
kubectl -n shop create rolebinding ci-deployer --role=deployer --serviceaccount=shop:ci-deployer
kubectl auth can-i patch deployments -n shop --as system:serviceaccount:shop:ci-deployer   # yes
kubectl auth can-i get secrets      -n shop --as system:serviceaccount:shop:ci-deployer   # no
kubectl auth can-i delete deployments -n shop --as system:serviceaccount:shop:ci-deployer  # no
kubectl auth can-i '*' '*' --as system:serviceaccount:shop:ci-deployer                     # no: never cluster-admin
```

**Predict first.** How do you prove the deployer account cannot do more than intended? <details><summary>Check your prediction</summary>With <code>kubectl auth can-i</code> using the service account, which should say no for things like deleting secrets. Not run here: no cluster.</details>

**Trace it.**
1. Create a service account.
2. Create a narrow role.
3. Bind them.
4. Check with auth can-i.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl -n shop auth ___ delete secrets --as=system:serviceaccount:shop:ci-deployer
```
<details><summary>Check the blanks</summary><code>can-i</code></details>

### Kubernetes: secrets, and a Kyverno policy against latest
Create a secret without a YAML file in Git, and block bad images at admission.
```bash
kubectl -n shop create secret generic db-secret --from-literal=password="$(openssl rand -base64 24)"
kubectl -n shop get secret db-secret -o jsonpath='{.data.password}' | base64 -d   # base64 is encoding, not encryption
# in the pod: env valueFrom secretKeyRef, or mount as a file (preferred)
# Kyverno: install per its docs, then
cat <<'EOF' | kubectl apply -f -
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata: { name: disallow-latest-tag }
spec:
  validationFailureAction: Enforce
  rules:
    - name: no-latest
      match: { any: [{ resources: { kinds: [Pod] } }] }
      validate:
        message: "The latest tag is not allowed; pin a version."
        pattern:
          spec:
            containers:
              - image: "!*:latest"
EOF
kubectl run bad --image=nginx:latest --restart=Never   # denied by the policy
```

**Predict first.** Why create the secret from a command instead of a YAML file? <details><summary>Check your prediction</summary>So the secret value never sits in a file that could be committed to Git. Kyverno then blocks images using the latest tag. Not run here: no cluster.</details>

**Trace it.**
1. Generate a random value.
2. Create the secret.
3. Apply a policy against latest.
4. Test with a latest image.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl -n shop create secret generic db-secret --from-literal=password="$(openssl rand -base64 ___)"
```
<details><summary>Check the blanks</summary><code>24</code></details>

### Debug a distroless pod without adding a shell to the image
Attach a temporary debug container instead of baking tools in.
```bash
kubectl -n shop debug -it pod/<api-pod> --image=busybox:1.36 --target=api   # ephemeral container shares the process namespace
kubectl -n shop get pod <api-pod> -o jsonpath='{.spec.containers[0].securityContext}'
# in plain Docker: run the :debug distroless tag once, locally, never in production
```

**Predict first.** Why attach a debug container instead of adding a shell to the image? <details><summary>Check your prediction</summary>The image stays minimal, and the temporary container shares the process namespace for the investigation only. Not run here: no cluster.</details>

**Trace it.**
1. Start an ephemeral container.
2. Target the app container.
3. Investigate.
4. Exit; the pod keeps its minimal image.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl -n shop debug -it pod/<api-pod> --image=busybox:1.36 --___=api
```
<details><summary>Check the blanks</summary><code>target</code></details>

## Try it
### Lab 1: Shrink and harden a Node container
Goal: go from a root, 1 GB-class image to a small non-root image and prove it.
1. Make a tiny app: `mkdir hello && cd hello`, then create `package.json` (`{"name":"hello","version":"1.0.0","scripts":{"start":"node src/index.js"}}`), `src/index.js` that starts an HTTP server on 8080 and replies with `process.getuid()`, and run `npm install` to create `package-lock.json`.
2. Write a naive `Dockerfile` (`FROM node:24`, `COPY . .`, `RUN npm install`, `CMD ["npm","start"]`) and build it as `hello:naive`.
3. Run it on 8081 and `curl localhost:8081`; note that the UID is 0.
4. Replace the Dockerfile with the hardened multi-stage version from the examples, add `.dockerignore`, and build `hello:hardened`.
5. Compare sizes with `docker images | grep hello`, then switch the runtime stage to distroless and build `hello:distroless`.

**Verify:** `docker run --rm -d -p 8082:8080 --name h hello:hardened && curl -s localhost:8082` prints a non-zero UID (10001); `docker exec h id` shows `uid=10001`; `docker images hello` shows the hardened and distroless images much smaller than `hello:naive`; `docker exec <distroless-container> sh` fails with "executable file not found".

### Lab 2: Make a scanner block the pipeline
Goal: see a scan "pass" while the image is vulnerable, then turn it into a real gate.
1. Install Trivy (apt repository from its docs). Build an intentionally old image, for example a `Dockerfile` with `FROM python:3.8` and a trivial Flask app, tagged `vuln:v1`.
2. Run `trivy image vuln:v1` and note the count of HIGH and CRITICAL findings.
3. Run `trivy image --severity HIGH,CRITICAL --ignore-unfixed vuln:v1; echo "exit=$?"` and see exit 0 (report only).
4. Re-run with `--exit-code 1` and see a non-zero exit. Put this in a GitHub Actions workflow (see the example) on a throwaway repo, with a dummy deploy step after it, and watch the deploy get skipped when the job is red.
5. Update the base image (`FROM python:3.12-slim`), pin new dependency versions, rebuild as `vuln:v2`, rescan.

**Verify:** `trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 vuln:v1; echo $?` prints `1`; the same command on `vuln:v2` prints a much shorter table (ideally none) and `0`. In Actions, the deploy step shows "skipped" on the failing run.

### Lab 3: Runtime hardening, and proof that it works
Goal: run a container with least privilege and confirm each control by trying (safely) to break it.
1. Start the lab image from Lab 1 with the full hardened `docker run` command (read-only, tmpfs, cap-drop ALL, no-new-privileges, limits, user 10001).
2. Check the limits: `docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.PidsLimit}}' api`.
3. Try to write: `docker exec api sh -c 'touch /app/x'` and `touch /tmp/x` (the first should fail, the second should work). Use an image with a shell for this step, such as the `hardened` slim image.
4. Compare capabilities: `docker run --rm alpine sh -c 'grep CapEff /proc/self/status'` versus the same with `--cap-drop=ALL`.
5. Run `sudo sh docker-bench-security.sh` from a clone of Docker Bench and read the WARN list for your host; fix one item (for example the `daemon.json` log limits).

**Verify:** `docker exec api sh -c 'echo test > /app/x'` prints `Read-only file system`; `grep CapEff` prints `0000000000000000` for the dropped container; `docker stats --no-stream api` shows the memory limit (256MiB) in the MEM USAGE / LIMIT column.

### Lab 4: Harden a workload on a local Kubernetes cluster
Goal: apply securityContext, Pod Security Admission, default-deny networking and RBAC, and test each.
1. Install kind and kubectl; create a cluster: `kind create cluster --name sec`. For NetworkPolicy to be enforced, create it with a policy-capable CNI (for example disable the default CNI and install Calico per its docs), or check the kind documentation for your version; always test the policy rather than assuming.
2. Create namespace `shop` and label it `pod-security.kubernetes.io/enforce=restricted`.
3. Try `kubectl -n shop run bad --image=nginx:1.30`; it must be rejected. Load your image into kind (`kind load docker-image hello:hardened --name sec`) and apply the hardened Deployment from the examples with `image: hello:hardened` and `imagePullPolicy: IfNotPresent`.
4. Apply the default-deny policy, then start a `busybox` test pod and show it cannot reach the API. Add the allow rule for the frontend label and show the labeled pod can.
5. Create the `ci-deployer` ServiceAccount, Role and RoleBinding and test with `kubectl auth can-i`.

**Verify:** `kubectl -n shop get pods` shows the hardened pods `Running`; the bad pod creation prints `violates PodSecurity "restricted"`; `kubectl -n shop exec test -- wget -qO- -T 2 api:8080` times out before the allow rule and returns the app response (from a pod labeled `app=frontend`) after it; `kubectl auth can-i get secrets ... --as system:serviceaccount:shop:ci-deployer` prints `no`.

### Lab 5: Capstone, take one app through a secure pipeline
Goal: connect the running project idea (a small three-tier app: web UI, Node API, Postgres) to every control in this lesson.
1. Put the API and web folders in a Git repo. Add a pre-commit hook or the `pre-commit` framework with gitleaks, and commit a fake key to prove it blocks.
2. Give each service a hardened multi-stage Dockerfile, a `.dockerignore` and a hadolint pass. Write a Compose file with non-root users, read-only filesystems, dropped capabilities, limits, Docker secrets for the DB password, and a private `internal` network; only the web port is published, bound to localhost.
3. Add a GitHub Actions workflow: checkout, hadolint, build, Trivy gate (exit code 1 on HIGH,CRITICAL, ignore-unfixed), Syft SBOM uploaded as an artifact, push to GHCR on `main`, then cosign sign of the digest (keyless).
4. Deploy to your kind cluster in a `restricted` namespace with default-deny NetworkPolicies, an allow chain web → API → DB, a scoped ServiceAccount, and the Kyverno latest-tag policy. Pull the image by digest after `cosign verify`.
5. Break it on purpose: add `FROM python:3.8`-style old base, `USER root`, or a `:latest` tag, and confirm that something in the chain stops each change. Write one paragraph on what stopped it and where.

**Verify:** `docker compose ps` shows all services healthy and `ss -tlnp | grep -E '5432|8080'` shows nothing public except the web port on 127.0.0.1; the Actions run is green on the clean commit and red at the Trivy step on the vulnerable commit; `cosign verify --certificate-identity-regexp ... --certificate-oidc-issuer https://token.actions.githubusercontent.com <image@digest>` prints a verified signature; `kubectl -n shop get pods` is Running and `kubectl -n shop run x --image=nginx:latest` is denied. Destroy the cluster afterwards with `kind delete cluster --name sec`.

## Common mistakes
- **Pipeline stays green though the image has dozens of CVEs** — the scanner runs with `exit-code: 0` or no severity threshold, so it only reports → set `--exit-code 1` with `HIGH,CRITICAL`, run it before push/deploy, and make it a required check.
- **Trivy action fails with a strange severity error** — a space in `severity: CRITICAL, HIGH` → write `CRITICAL,HIGH` with no space.
- **Scan finds almost nothing but production is vulnerable** — only the top layer or a stale scan was checked, or the vulnerability DB is old → scan the final image (all layers) in CI on every build and also on a schedule, because new CVEs appear against unchanged images.
- **Secret still in the image after `rm`** — deleting a file in a later layer only hides it, and `ARG` values show in `docker history` → use BuildKit `--mount=type=secret`, a `.dockerignore`, and rotate anything that was ever baked in.
- **Container still runs as root** — no `USER`, or `USER` placed after `CMD`, or the user was created but `COPY` files are owned by root → create a numeric user, `COPY --chown`, and put `USER` before `CMD`; verify with `docker exec c id`.
- **`useradd: command not found` or `adduser` flag errors** — Debian (`groupadd`/`useradd`) and Alpine (`addgroup -S`/`adduser -S`) differ → use the commands that match the base image.
- **Non-root app crashes: permission denied or EACCES** — it tries to write to a root-owned folder or bind port 80 → give it a writable `tmpfs` or `emptyDir` for that path, listen on 8080, or add only `NET_BIND_SERVICE`.
- **Read-only filesystem breaks the app** — it needs temp files, caches or PID files → mount `--tmpfs /tmp` (or `emptyDir`) for just those paths instead of dropping `--read-only`.
- **`failed to compute checksum ... not found` during multi-stage build** — the file is outside the build context or filtered by `.dockerignore` → move the Dockerfile, fix the context path, or adjust `.dockerignore`.
- **`scratch` image dies with "no such file or directory"** — a dynamically linked binary needs libc, or the app needs a runtime (Python, Java) → build static (`CGO_ENABLED=0`) or use a language-specific distroless image.
- **Cannot debug a distroless container** — no shell by design → use `kubectl debug` with an ephemeral container, or the `:debug` image tag in a local test; do not add a shell to production.
- **Docker socket mounted "just for CI"** — it grants root on the host to anything in that container → use rootless or daemonless builders (rootless BuildKit, Buildah; Kaniko is archived), a dedicated disposable runner, or a restricted socket proxy.
- **`--privileged` added to make something work** — nobody found the one capability that was missing → remove it, then add specific `--cap-add` flags and, if needed, `--device`; check the app's real needs with testing.
- **NetworkPolicy has no effect** — the CNI does not enforce policies, or labels do not match → use a CNI such as Calico or Cilium, then test with a real denied connection; remember DNS egress when you deny egress.
- **Pod stuck `CreateContainerConfigError` with `runAsNonRoot`** — the image's user is a name, not a number, so Kubernetes cannot verify it → set a numeric `USER` or `runAsUser`.
- **Pod rejected by Pod Security Admission** — missing `seccompProfile`, `allowPrivilegeEscalation: false`, or capability drop → add the full restricted `securityContext`; use `warn` mode first on an existing namespace.
- **Ports are open to the internet even though `ufw` denies them** — Docker publishes ports through iptables rules that bypass ufw's normal chains → bind to `127.0.0.1`, publish only through a reverse proxy, and test from another machine.
- **Image grows from 200 MB to 2 GB** — build tools or caches landed in the final stage, or no `.dockerignore` → multi-stage, slim base, cleanup in the same `RUN`, inspect with `docker history` or `dive`.
- **Pods `ErrImagePull` in kind or minikube** — the image only exists on your host → `kind load docker-image` (or `minikube image load`), or push to a registry.

## Security notes
- **Least privilege everywhere:** non-root numeric user, `--cap-drop=ALL`, `no-new-privileges`, read-only root filesystem, default seccomp and AppArmor, no `--privileged`, `--pid=host`, `--network=host` or host path mounts unless a reviewed exception exists.
- **Treat the Docker daemon as root:** never expose 2375; use SSH contexts or mutual TLS on 2376 with a firewall; membership of the `docker` group equals root; never mount `/var/run/docker.sock` into app containers; prefer rootless Docker or user namespace remapping.
- **Secrets:** none in images, `ENV`, `ARG`, Compose files or Git. Use BuildKit secrets at build, file-based secrets or a manager (Vault, cloud secret store, External Secrets, SOPS) at run time, short-lived credentials, and rotate immediately if a secret is committed (Git history is not a fix).
- **Image provenance:** official or verified bases, pinned tags and digests, an internal mirror for production, rebuild base images on a schedule, SBOM per build, cosign signatures, and admission rules that reject unsigned, `:latest` or off-registry images.
- **Scan early and block:** hadolint, gitleaks pre-commit, Trivy or Grype in CI with an enforced exit code, `trivy config` for IaC and manifests, a registry scan on a schedule, and expiring exceptions in version control.
- **Isolation and blast radius:** per-container limits for memory, CPU and PIDs; internal Docker networks for databases; Kubernetes default-deny NetworkPolicy, namespaces, ResourceQuota, Pod Security `restricted`, and `automountServiceAccountToken: false` where the API is not needed.
- **Identity:** dedicated ServiceAccounts, namespaced Roles, no `cluster-admin` for CI, verify with `kubectl auth can-i`; protect the API server and etcd, and enable secret encryption at rest.
- **Detect and respond:** central logs with size limits, Kubernetes audit logging, runtime detection (Falco), alerts on crash loops, shells in app containers and unexpected egress; keep an incident runbook and rebuild rather than patching live containers.
- **Benchmarks and compliance:** measure with the CIS Docker Benchmark (Docker Bench, OpenSCAP) and follow NIST SP 800-190; record results as evidence.
- **Never trust "it works":** healthy pods and green dashboards say nothing about security; tools do not secure systems, decisions do.
- **Lab safety:** practice only on your own machine, VM or kind cluster; do not scan or test systems you do not own.

## Interview questions
**Q:** Why is running a container as root a problem?
**A:** Root inside a container is still UID 0 against a shared kernel, so one more weakness (a capability, a writable host mount, a kernel bug) can turn it into host root. Running as a non-root user and using rootless or user-namespaced Docker limits the blast radius.

**Q:** How is a container different from a VM, from a security point of view?
**A:** A VM has its own kernel behind a hypervisor; containers share the host kernel and are isolated by namespaces, cgroups and security modules. That makes configuration and kernel patching more important, and is why untrusted multi-tenant code may need gVisor, Kata or VMs.

**Q:** What is a multi-stage build and what does it do for security?
**A:** A Dockerfile with several `FROM` stages where only the last one ships. Compilers, dev dependencies and source stay in earlier stages, so the final image is smaller and has fewer packages to attack or to carry CVEs.

**Q:** What is a distroless image, and what are its downsides?
**A:** An image with only the app runtime and its libraries, with no shell, package manager or common tools. It cuts attack surface, but you cannot `exec` into it to debug (use ephemeral debug containers) and runtime versions can lag the newest releases.

**Q:** Docker `latest` versus a pinned tag versus a digest?
**A:** `latest` is a moving label, so builds are not reproducible and can pick up changes silently. A version tag is better but can still be re-pushed; a digest (`@sha256:`) is immutable and the strongest pin.

**Q:** Name `docker run` flags that harden a container.
**A:** `--read-only` with `--tmpfs /tmp`, `--cap-drop=ALL` (add back only what is needed), `--security-opt no-new-privileges`, `--pids-limit`, `--memory`, `--cpus`, `--user`, and no `--privileged`.

**Q:** Do containers have resource limits by default?
**A:** No. Docker sets none unless you do (a value of 0 in `docker inspect` means unlimited). Set memory, CPU and PID limits, or in Kubernetes requests, limits and quotas, so one container cannot starve the host.

**Q:** What are Linux capabilities and why do they matter?
**A:** They split root's power into small pieces such as `NET_BIND_SERVICE` or `SYS_ADMIN`. Dropping all and adding only what the app needs enforces least privilege; `--privileged` grants nearly all of them and bypasses most isolation.

**Q:** Seccomp versus AppArmor?
**A:** Seccomp filters which system calls a process may make; AppArmor is mandatory access control on which files, network and capabilities it can use. They are complementary layers, and Docker applies default profiles for both.

**Q:** Why is mounting `/var/run/docker.sock` into a container dangerous?
**A:** The socket is the daemon's root-level API, so whoever controls that container can start new containers with host mounts and effectively own the host. Use rootless or daemonless builders, or a tightly filtered proxy, instead.

**Q:** What is the difference between ports 2375 and 2376 on the Docker daemon?
**A:** 2375 is the unauthenticated plain HTTP API and must never be exposed; 2376 is the TLS port that accepts only clients with certificates from your CA. SSH contexts are an even simpler safe option.

**Q:** Trivy shows 20 CVEs but the pipeline is green. Why, and how do you fix it?
**A:** The scan step probably exits 0 (report only) or has no severity threshold. Set `--exit-code 1 --severity HIGH,CRITICAL` (often with `--ignore-unfixed`) before the push/deploy steps and make it a required check.

**Q:** You delete a secret file in a later Dockerfile step. Is it gone?
**A:** No. Layers are immutable, so the file remains in the earlier layer and in `docker history` for `ARG` values. Use BuildKit secret mounts, never copy secrets in, and rotate the leaked one.

**Q:** What is an SBOM and why produce one?
**A:** A software bill of materials lists every package and version in an image (SPDX or CycloneDX). When a new CVE is announced you can search your stored SBOMs to see which images are affected, without rescanning everything.

**Q:** What does cosign do and where is the check enforced?
**A:** It signs an image digest (with a key or keyless via CI OIDC) so consumers can verify it came from your pipeline unchanged. Enforcement happens at admission, for example a Kyverno or policy-controller rule that rejects unsigned images.

**Q:** What is Pod Security Admission?
**A:** A built-in Kubernetes controller that enforces the Pod Security Standards (privileged, baseline, restricted) per namespace through labels, in enforce, warn or audit mode. It replaced PodSecurityPolicy, which was removed in 1.25.

**Q:** By default, can any pod in a cluster talk to any other pod? How do you change that?
**A:** Yes. Add a default-deny NetworkPolicy per namespace, then allow specific flows (frontend to API to database) and DNS egress. The CNI plugin must enforce policies, so test it.

**Q:** A CI service account has `cluster-admin` so deployments work. What is wrong and what do you do?
**A:** Any compromise of CI becomes a compromise of the whole cluster. Create a namespaced Role limited to the needed verbs and resources, bind it to a dedicated ServiceAccount, and verify with `kubectl auth can-i`.

**Q:** Are Kubernetes Secrets secure?
**A:** They are only base64-encoded by default, so anyone with `get secret` or etcd access can read them. Combine RBAC, encryption at rest and an external secrets manager, and keep only references in Git.

**Q:** An attacker gets a shell in your web container. What limits the damage?
**A:** Non-root user, read-only filesystem, no capabilities, no shell tools (distroless), resource limits, default-deny network policy, no mounted secrets or socket, and a scoped ServiceAccount token (or none). Runtime detection such as Falco should alert on the shell.

**Q:** Compliance versus benchmarking for containers?
**A:** Compliance means meeting a standard or regulation (NIST SP 800-190, ISO 27001); benchmarking measures how well you follow best practice, for example with the CIS Docker Benchmark using Docker Bench or OpenSCAP.

## Quiz
### Which Dockerfile change most directly reduces the damage if an attacker gets code execution in the container?
- [ ] Add `EXPOSE 8080`
- [x] Add a numeric non-root `USER` before `CMD`
- [ ] Copy `package.json` before the source
- [ ] Tag the image `latest`
> A non-root user removes root's powers inside the container, which limits what an attacker can do and how far an escape could go.

### What does a multi-stage build ship in the final image?
- [ ] Every stage, merged together
- [ ] Only the first stage
- [x] Only the last stage plus whatever you copy into it with `COPY --from`
- [ ] Only the files listed in `.dockerignore`
> Earlier stages are discarded, so compilers and dev dependencies do not reach the shipped image.

### A pipeline runs Trivy but the build always passes. What is the most likely cause?
- [ ] Trivy cannot scan Docker images
- [x] The step uses `exit-code: 0` or has no failing severity threshold
- [ ] The image is too small to scan
- [ ] Trivy only scans after the image is pushed
> A scanner only blocks a pipeline when it returns a non-zero exit code, for example `--exit-code 1` with `HIGH,CRITICAL`.

### You `COPY .env .` and then `RUN rm .env` in a later step. What is true?
- [ ] The secret is gone from the image
- [ ] The secret is only visible to root
- [x] The secret is still readable from the earlier layer
- [ ] Docker blocks the build
> Layers are immutable; a later delete only hides the file in the top layer.

### Which flag set gives a container no Linux capabilities except binding low ports?
- [ ] `--privileged --cap-add=NET_BIND_SERVICE`
- [ ] `--cap-add=ALL --cap-drop=NET_BIND_SERVICE`
- [x] `--cap-drop=ALL --cap-add=NET_BIND_SERVICE`
- [ ] `--security-opt seccomp=unconfined`
> Dropping everything and adding back only `NET_BIND_SERVICE` follows least privilege.

### Why is adding a user to the `docker` group a security decision?
- [ ] It slows down builds
- [ ] It exposes the user's password
- [x] It lets that user start containers with host mounts, which equals root on the host
- [ ] It disables seccomp for their containers
> The Docker daemon runs as root, and anyone who can talk to it can mount the host filesystem into a container.

### What is the right way to give CI a build-time private registry token without leaking it into the image?
- [ ] `ARG TOKEN=...` in the Dockerfile
- [ ] `ENV TOKEN=...` in the Dockerfile
- [x] `RUN --mount=type=secret,...` with `docker build --secret`
- [ ] Copy a `.npmrc` and delete it afterwards
> A BuildKit secret mount exists only for that one `RUN` and is not stored in any layer.

### Which Kubernetes setting enforces Pod Security Standards for a namespace without extra software?
- [ ] A PodSecurityPolicy object
- [x] `pod-security.kubernetes.io/enforce` labels on the namespace
- [ ] A ResourceQuota
- [ ] `automountServiceAccountToken: true`
> Pod Security Admission is built in and driven by namespace labels; PodSecurityPolicy was removed in 1.25.

### A default-deny NetworkPolicy is applied but pods can no longer resolve service names. What did you forget?
- [ ] An Ingress controller
- [ ] A ResourceQuota
- [x] An egress rule allowing DNS (port 53) to the cluster DNS pods
- [ ] The `latest` tag
> Denying all egress also blocks DNS lookups, so DNS must be explicitly allowed.

### Which statement about Kubernetes Secrets is correct?
- [ ] They are encrypted with AES by default
- [ ] They cannot be read by pods
- [x] They are only base64-encoded by default, so protect them with RBAC, encryption at rest and ideally an external manager
- [ ] They are safe to commit to Git if the YAML is base64
> Base64 is a reversible encoding, not encryption, so anyone with read access can decode the values.

### What does pinning an image by digest (`image@sha256:...`) give you that a version tag does not?
- [ ] A smaller image
- [ ] Automatic vulnerability fixes
- [x] An immutable reference that cannot be re-pushed to different content
- [ ] A root-free runtime
> Tags can be moved to new content; a digest identifies exact content.

### Which tool produces an inventory of packages in an image that you can search later when a new CVE appears?
- [ ] hadolint
- [ ] dive
- [x] Syft (an SBOM generator)
- [ ] Docker Bench
> An SBOM from Syft or Trivy lists every package and version, so you can query what is affected by a new vulnerability.

### Recall (Docker): what is the difference between an image and a container?
- [ ] They are the same
- [x] An image is the template, a container is a running instance
- [ ] A container is the file, an image is the process
- [ ] An image runs only on Linux
> Images are read-only templates and containers are running instances of them.

### Recall (Docker): why is a mounted /var/run/docker.sock dangerous?
- [x] It gives control of the Docker daemon, which is root on the host
- [ ] It slows the host
- [ ] It deletes images
- [ ] It exposes DNS
> Anyone who can talk to the daemon can start a privileged container.

### Recall (Linux for DevOps): which Linux feature limits how much memory a process may use?
- [ ] namespaces
- [ ] chmod
- [x] cgroups
- [ ] cron
> Cgroups limit resources; namespaces limit visibility.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `USER 10001:10001` | Run the container process as a non-root numeric user |
| `FROM ... AS builder` / `COPY --from=builder` | Multi-stage build: ship only the artifact |
| `.dockerignore` | Keep `.git`, `.env`, keys and `node_modules` out of the build context |
| `distroless` / `scratch` | Minimal runtime images with no shell or package manager |
| `image@sha256:...` | Pin an image to an immutable digest |
| `--mount=type=secret` | BuildKit build secret that never lands in a layer |
| `docker history --no-trunc IMG` | Show every layer's command, including `ARG` and `ENV` values |
| `--read-only --tmpfs /tmp` | Immutable root filesystem with in-memory scratch space |
| `--cap-drop=ALL --cap-add=X` | Drop every capability, add back only X |
| `--security-opt no-new-privileges` | Stop setuid or similar privilege gain inside the container |
| `--pids-limit N` / `--memory` / `--cpus` | cgroup limits against fork bombs and resource exhaustion |
| `--privileged` | Disables most isolation; avoid in production |
| `/var/run/docker.sock` | Root-level Docker API; never mount into app containers |
| Port 2375 / 2376 | Unauthenticated HTTP API (never expose) / TLS API |
| `docker context create ... host=ssh://` | Safe remote Docker access over SSH |
| `hadolint Dockerfile` | Lint a Dockerfile for bad practices |
| `trivy image --severity HIGH,CRITICAL --exit-code 1` | Scan an image and fail on serious CVEs |
| `trivy config .` | Scan Dockerfiles, Compose and manifests for misconfiguration |
| `grype IMG --scope all-layers` | Second scanner, checks all layers |
| `syft IMG -o spdx-json` | Generate an SBOM |
| `cosign sign` / `cosign verify` | Sign and verify an image digest (Sigstore) |
| `gitleaks git` | Find secrets in Git history and files |
| Docker Bench for Security | Check a host against the CIS Docker Benchmark |
| `securityContext` | Pod and container security settings in Kubernetes |
| `runAsNonRoot`, `allowPrivilegeEscalation: false` | Block root and privilege gain in a pod |
| `readOnlyRootFilesystem: true` | Read-only container filesystem in Kubernetes |
| `seccompProfile: RuntimeDefault` | Apply the runtime's default syscall filter |
| Pod Security Standards / Admission | privileged, baseline, restricted levels enforced by namespace labels |
| NetworkPolicy default-deny | Block all pod traffic, then allow listed flows |
| `kubectl auth can-i --as system:serviceaccount:NS:SA` | Test an identity's permissions |
| Kyverno / OPA Gatekeeper | Admission policies: no `latest`, no root, signed images only |
| Falco | Runtime detection of suspicious container behaviour |
| CIS Docker Benchmark / NIST SP 800-190 | Reference standards for container hardening |

## Go deeper
- DevSecOps Zero to Hero series (Abhishek Veeramalla) — "Securing Containers" episode for non-root, multi-stage, distroless and hardened `docker run`; the end-to-end project for Dockerfile, Trivy and Kubernetes policies in one pipeline.
- DevSecOps Mega Project series (Day 3 and Day 4) — Jenkins pipeline with multi-stage Dockerfiles, Compose and a Trivy image scan stage.
- TryHackMe Container Hardening and Container Vulnerabilities rooms (walkthroughs) — daemon TLS and SSH, cgroups, capabilities, seccomp and AppArmor, image review, CIS and NIST; use the vulnerabilities room to understand why each setting matters.
- DevSecOps incident-lab series (vulnerable image passing CI, Kubernetes secrets and RBAC, SonarQube gates) — why scanners that never fail the build are "security theater".
- Securing DevOps (book by Julien Vehent) — least privilege, secrets distribution, signing and investigating containers.
- DevOps with Kubernetes, Intro to Kubernetes (TryHackMe) and the KCNA course — RBAC, admission control, Pod Security Standards and layered cluster security.
- Docker security: https://docs.docker.com/engine/security/
- Docker build secrets: https://docs.docker.com/build/building/secrets/
- Kubernetes security: https://kubernetes.io/docs/concepts/security/
- Pod Security Standards: https://kubernetes.io/docs/concepts/security/pod-security-standards/
- Trivy: https://trivy.dev/docs/
