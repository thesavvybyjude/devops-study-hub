---
id: docker
title: Docker & Compose
group: Containers
order: 08
level: beginner → intermediate
time: 10h
summary: Package an app and everything it needs into an image that runs the same on every machine, then wire several containers together with Compose, safely.
clear: true
---
## Overview
Docker is a tool for packaging software into **images** and running those images as **containers**. An image holds your code, the language runtime, libraries and start command. A container is a running, isolated process created from that image. Because the image carries its own dependencies, the app behaves the same on your Ubuntu laptop, a teammate's machine, a CI runner and a cloud server.

In the DevOps pipeline Docker sits in the middle: developers commit code, CI **builds an image**, a scanner checks it, a registry stores it, and a server (or Kubernetes) pulls and runs the exact same image. Compose is the single-host layer on top: one YAML file describes a whole app (API, database, cache, proxy) and one command starts it. Almost every later topic (CI/CD, Kubernetes, Terraform-provisioned servers, monitoring) assumes you can read and write a Dockerfile.

After this lesson you will be able to: explain how images, layers, containers, volumes and networks work; write a small, cached, non-root, multi-stage Dockerfile; run a multi-service app with `docker compose`; persist data safely; put an Nginx reverse proxy in front; push to a registry; scan an image with Trivy; and harden a container with a handful of `docker run` flags.

Everything here runs free on Ubuntu with Docker Engine (no Docker Desktop licence needed). A 16 GB laptop is more than enough for every lab.

**You will be able to:**
- Explain, in your own words, how an image, a layer and a container relate.
- Write a small Dockerfile that caches well, runs as a non-root user and ships a slim final image.
- Start a multi-service app with Compose and say what `depends_on` does and does not promise.
- Keep data in a volume, keep secrets out of the image, and apply a handful of hardening flags.

**Before you start:** You are comfortable at a Linux shell and know what a process, a file path and a port are: [Linux](#linux) and [Networking Essentials](#networking). Git helps but is not required.

## Why it matters
**Before Docker:** "it works on my machine." The developer has Node 20, the server has Node 14, a library is missing, an environment variable is different. Setup instructions live in a wiki that is always out of date. Two apps on one server fight over Python 2.7 versus 3.9. Moving to a new server means a day of manual installs.

**After Docker:** the setup instructions are an executable file (the Dockerfile) stored in Git next to the code. QA only needs `docker build` and `docker run`. Dependency conflicts stay inside each image. Rollback means running the previous image tag. A new server needs only Docker installed.

**Real-world example:** a three-tier shop app (React front end, Express API, MySQL) used to need a developer to hand-install everything on each tester's machine. Dockerised, the team gives testers one `compose.yaml`; `docker compose up -d` brings up all three pieces in the right network with a persistent database volume. The same images are built once in CI, scanned, pushed to a registry, and pulled unchanged on the staging server, so what was tested is exactly what ships.

## Diagram
```mermaid
flowchart LR
    DF[Dockerfile] -->|docker build| IMG[Image layers]
    IMG -->|docker push| REG[Registry]
    REG -->|docker pull| IMG2[Image on server]
    IMG -->|docker run| CTR[Container]
    IMG2 -->|docker run| CTR2[Container]
    CTR --- NET[Network]
    CTR --- VOL[Volume]
    CLI[docker CLI] -->|REST API| D[dockerd daemon]
    D --> CD[containerd]
    CD --> RUNC[runc]
    RUNC --> CTR
```

## Core concepts
### Containers, images and the Docker architecture
A VM runs a full guest operating system (its own kernel) on a hypervisor, so it is gigabytes in size and takes a minute to boot. A container is just a Linux process (or a few) that the kernel isolates, sharing the host's kernel, so it is megabytes and starts in about a second. Analogy: VMs are separate houses, each with its own plumbing; containers are flats in one building sharing the plumbing. The trade-off is weaker isolation, because the kernel is shared. In interviews say "a container carries only minimal system libraries and the app," never "a container has no OS." On Windows and macOS, Docker Desktop quietly runs a small Linux VM, because Linux containers need a Linux kernel.

An **image** is a read-only template (like an ISO file). A **container** is a running (or stopped) instance of it; one image can start many containers. A **registry** (Docker Hub, GitHub Container Registry, Amazon ECR, or one you self-host) stores and distributes images. Image names follow `[registry/][account/]repository[:tag]`; a bare `nginx` really means `docker.io/library/nginx:latest`. A container lives only as long as its main process: `docker run ubuntu` exits instantly because bash has nothing to do. Containers are for tasks and services, not for "hosting an OS".

The `docker` CLI is only a client. It sends REST calls to the daemon `dockerd`, which builds images and manages containers, networks and volumes. The daemon delegates lifecycle work to `containerd`, which uses `runc` to actually create the isolated process. Kubernetes skips Docker and talks to containerd or CRI-O directly, but images are the same OCI format. Real-world weak spots of this design: a single daemon is a single point of failure, it runs as root (so whoever controls it controls the host), and containers have no CPU or memory limits unless you set them. Podman and rootless mode address the first two.

A tag such as `1.0.0` or `latest` is a movable label; a **digest** (`image@sha256:...`) identifies exact content. `latest` is just the default tag, not "newest", so pinning `FROM node:latest` makes builds unrepeatable. Use specific versions (`node:22-alpine`), tag your own images with a Git SHA or semantic version, and never rebuild and overwrite a released tag. `docker tag` only adds an alias to the same image ID; it copies nothing.

<!-- simple: Think of an image as a frozen recipe card plus all the ingredients, and a container as one meal cooked from it. You can cook many meals from one card, and throwing a meal away never changes the card. The analogy breaks in one place: a container is not a tiny computer. It is just an ordinary program that Linux has fenced in so it only sees its own files, processes and network. -->
<!-- deep: A container is a normal Linux process started with namespaces (private views of process IDs, mounts, network and hostname) and cgroups (limits on CPU and memory). There is no guest kernel, which is why containers start in milliseconds and also why a kernel bug affects every container on the host. The Docker CLI talks over a socket to the dockerd daemon, which asks containerd and runc to create the process. An image is a stack of read-only layers described by a manifest and identified by content digests; a running container adds one thin writable layer on top that disappears with it. -->

### Layers, the build cache and the build context
Every Dockerfile instruction (`RUN`, `COPY`, `ADD`) creates a read-only **layer** holding only the file changes. Layers are cached and shared between images, so a second build or a push of a similar image reuses them ("Layer already exists"). When one layer changes, every layer after it is rebuilt. That is why you copy `package.json` first, install dependencies, and only then copy the source: editing code invalidates only the last layer. A running container adds one thin **writable layer** on top; it vanishes with the container. Editing a file from the image uses copy-on-write. Check layer sizes with `docker history IMAGE`.

The `.` in `docker build -t app .` is the **build context**: the folder sent to the daemon. `COPY` can only see files inside it. A `.dockerignore` file (same idea as `.gitignore`) keeps `node_modules`, `.git`, `.env`, `dist` and Dockerfiles out of the context: builds are faster, images smaller, and secrets do not leak into layers. Forgetting it is the most common reason `COPY . .` bloats an image or ships a `.env` file.

<!-- simple: Each Dockerfile line that changes files adds one layer, like a sheet of tracing paper laid over the last one. Docker remembers each sheet, so if nothing about a line or the files it uses has changed it reuses the old sheet instead of redrawing. Put the things that change rarely at the top and the things that change often at the bottom, and most rebuilds take seconds. -->
<!-- deep: The cache key for a layer is the instruction text plus, for COPY and ADD, a checksum of the files copied. When one layer misses the cache, every layer after it is rebuilt, which is why order matters. The build context is the directory tarball sent to the builder before any line runs, so a large or secret-laden context is slow and risky even if the Dockerfile never copies it; .dockerignore trims it. Deleting a file in a later layer hides it but does not shrink the image, because the earlier layer still holds the bytes. -->

### Dockerfile instructions, CMD and ENTRYPOINT
`FROM` picks the base image (always first). `WORKDIR` sets the folder inside the image. `COPY` brings files from the build context. `RUN` executes at **build time** (installs, compiles). `CMD` and `ENTRYPOINT` define what runs at **container start**. `ENV` sets a variable that persists at runtime; `ARG` exists only during the build. `EXPOSE` is documentation only: it does not publish a port. `USER` drops privileges. `HEALTHCHECK` tells Docker how to test the app. Prefer `COPY` over `ADD`; `ADD` also fetches URLs and auto-extracts tar files, which surprises people. For remote files use `curl` in a `RUN` step and verify a checksum.

`ENTRYPOINT` is the fixed program; `CMD` is its default arguments. Anything you type after the image name in `docker run` **replaces CMD** but is **appended to ENTRYPOINT**. Example: `ENTRYPOINT ["sleep"]` plus `CMD ["5"]` makes `docker run img` sleep 5 and `docker run img 10` sleep 10. You can still override the entrypoint with `--entrypoint`. Always use the JSON (exec) form `["a","b"]` so signals like SIGTERM reach your process (PID 1) directly instead of a wrapping shell.

<!-- simple: A Dockerfile is a numbered shopping-and-cooking list: start from this base, copy these files in, run these setup commands, and when the container starts, run this one thing. RUN happens once while building. CMD and ENTRYPOINT describe what happens every time you start the container. Think of ENTRYPOINT as the program and CMD as its default arguments. -->
<!-- deep: RUN executes at build time and bakes its result into a layer. ENTRYPOINT and CMD set the process for run time; with both present, CMD is appended to ENTRYPOINT as default arguments, and arguments after the image name in docker run replace CMD only. Exec form (a JSON array) starts your program as PID 1 directly, so SIGTERM from docker stop reaches it. Shell form wraps it in /bin/sh -c, and the shell often swallows the signal, so the container waits ten seconds and is then killed. ARG exists only during the build; ENV persists into the running container. -->

### Volumes and bind mounts
Container data dies with the container, which is fine for stateless apps and fatal for databases. A **named volume** is storage managed by Docker (under `/var/lib/docker/volumes`) that is mounted into the container; delete the container and the volume survives, ready to mount into a new one. A **bind mount** maps any host folder in (`-v $(pwd):/app`), ideal in development for live code reload, but the container can write to your source. Use volumes for databases in production; bind mounts for dev. Add `:ro` to mount read-only. The long form `--mount type=volume,source=data,target=/data` is clearer than `-v`.

<!-- simple: A container's own filesystem is a whiteboard that gets wiped when the container is removed. A volume is a separate filing cabinet that you plug into the container: unplug the container and the cabinet stays. A bind mount is different again: it is a window straight onto a folder on your machine, so edits show up on both sides at once. -->
<!-- deep: A named volume is storage managed by Docker (under /var/lib/docker/volumes on Linux), created empty or copied from the image's content at first mount, and independent of any container's lifetime. A bind mount maps a specific host path into the container and inherits that path's ownership and permissions, which is the usual cause of permission errors in development. Mounts shadow whatever the image had at that path. tmpfs mounts live in memory only. Anything not on a mount sits in the writable layer and is lost on docker rm. -->

### Networking, DNS and published ports
A container has its own network namespace: it can reach the internet, but nothing outside can reach in until you **publish** a port with `-p HOST:CONTAINER` (left is the host, right is the container). Each host port can be mapped once. Inside the container the app must listen on `0.0.0.0`, not `127.0.0.1`, or the published port will not work. Configuration goes in through environment variables (`-e KEY=value` or `--env-file`), not baked into the image. On a cloud VM you also need the provider's firewall (for example an AWS security group) to allow the port.

Docker ships with `bridge` (the default), `host` (shares the host's network stack, no isolation, no port mapping), `none`, plus `overlay` (multi-host, Swarm) and `macvlan` (container looks like a physical device on the LAN). The **default** bridge `docker0` (172.17.0.0/16) has **no name-based DNS**. A **user-defined bridge** (and every Compose project network) gives built-in DNS, so containers reach each other by name, for example `http://api:3000`. Inside a container `localhost` means that container itself, so a front end calling `localhost:5000` fails; use the service name. Containers on different user-defined networks cannot talk to each other, which is how you isolate a database so only the API can reach it.

<!-- simple: Containers on the same user-made network are like people on the same office floor with a name directory: you can reach 'db' by name. Publishing a port with -p is like opening a door from the street to one room. Without it, nothing outside the host can knock. The two ideas are separate: names work between containers, published ports work from outside. -->
<!-- deep: A user-defined bridge network gets an embedded DNS server at 127.0.0.11 inside each container, which resolves container and Compose service names; the default bridge has no such DNS. -p host:container installs NAT (iptables or nftables) rules from the host port to the container's IP and port, and Docker adds those rules itself, bypassing typical ufw rules, so a bare -p 5432:5432 can expose a database to the network. Binding to 127.0.0.1 limits it to the machine. EXPOSE only records intent in the image metadata. -->

### Multi-stage builds and slim or distroless images
A single-stage image ships compilers, package managers and source you only needed to build. A **multi-stage** Dockerfile has several `FROM` lines; earlier stages build, and the last stage copies only the output with `COPY --from=build`. Only the final stage becomes the image. Typical results: Node app 400 MB to about 80 MB, Go binary 860 MB to about 2 MB on `scratch`. Smaller means faster pulls and fewer CVEs. **Distroless** images (gcr.io/distroless) hold only the runtime: no shell, no package manager. Trade-off: debugging is harder (use a `:debug` tag or `docker debug`), and versions can lag. Go on `scratch` needs `CGO_ENABLED=0` for a static binary. Multi-stage is pointless if the final stage copies the whole previous stage.

<!-- simple: A multi-stage build is a kitchen and a serving tray. You cook in the messy kitchen with every tool, then carry only the finished dish to the tray you serve. The customer never receives your knives or pots. In image terms, the build tools stay in the first stage and only the app goes into the final small image. -->
<!-- deep: Each FROM starts a new stage with its own layers; COPY --from=name copies chosen files out of an earlier stage and everything else is discarded, so the final image contains only what the last stage added. Smaller images pull faster and carry fewer packages, which means fewer CVEs for a scanner to find and fewer tools for an attacker to reuse. scratch is a truly empty base, usable only with static binaries. Distroless images keep the language runtime and CA certificates but have no shell or package manager, so you debug with ephemeral debug containers or a separate debug image. -->

### Docker Compose, startup order and where it stops
Compose describes a multi-container app in one YAML file (`compose.yaml`): services, networks, volumes. It does **not** replace Dockerfiles: `build:` points at a Dockerfile, `image:` names a prebuilt image. Compose creates a project network automatically, so services find each other by service name. It is a single-host tool, not an orchestrator: no multi-node scheduling, self-healing across machines or rolling updates (that is Swarm or Kubernetes). Current practice (Compose v2): the command is `docker compose` (a space, not `docker-compose`), the file is `compose.yaml`, and the old top-level `version:` key is obsolete and ignored. Older notes and videos use `docker-compose` and `version: "3"`; the ideas are identical.

`depends_on` by itself only orders container **start**, not readiness: a database container can be "started" while still initialising, and the API crashes. Fix it two ways: add a `healthcheck` to the database and use `depends_on: { db: { condition: service_healthy } }`, and make the app retry its connection. Never assume order equals readiness.

Once you need several hosts, self-healing, autoscaling or rolling updates, you move to an orchestrator. Docker Swarm is the simple built-in option; Kubernetes is the industry standard and the next lesson group. Everything you learn here (images, registries, env vars, volumes, networks) carries over directly.

<!-- simple: Compose is a stage manager reading one script: bring on the database, the cache and the API, put them on the same network, and keep their data safe. It is perfect for one machine. It is not a scheduler across many machines, and it cannot read your mind about readiness: 'started' does not mean 'ready to serve'. -->
<!-- deep: Compose reads the YAML, creates a project-scoped network and named volumes, then creates containers in dependency order. depends_on with no condition only waits for the other container to start, not for the process inside to accept connections; condition: service_healthy waits for a passing healthcheck. Service names become DNS names on the project network. down removes containers and networks but keeps named volumes, while down -v deletes them. Compose manages one Docker host; spreading across hosts, rolling updates and self-healing belong to an orchestrator such as Kubernetes. -->

### Resource limits and runtime isolation
Under the hood Docker uses Linux **namespaces** (what a process can see: PIDs, network, mounts) and **cgroups** (how much CPU and memory it may use). There are no limits by default, so one runaway container can starve the host. Set `--memory`, `--cpus` and `--pids-limit`. A container killed for exceeding memory exits with code 137. Beyond that, **capabilities** split root power into small pieces, **seccomp** filters which system calls are allowed, and **AppArmor** restricts which files and resources a program may touch; Docker applies default profiles for both. `--privileged` switches most of this off and should essentially never be used outside special cases.

<!-- simple: By default a container may use as much of the machine as it likes, like a guest with no house rules. Limits are the rules: this much memory, this many processes, no extra powers. If it breaks a limit, the kernel stops it rather than letting it harm its neighbours. -->
<!-- deep: Memory and CPU limits become cgroup settings. Exceeding the memory limit makes the kernel's OOM killer send SIGKILL, which shows as exit code 137 (128 + 9). --cap-drop=ALL removes Linux capabilities (fine-grained pieces of root power), --read-only makes the root filesystem immutable, no-new-privileges blocks setuid escalation, and --pids-limit stops fork bombs. --privileged switches most of this protection off and gives the container nearly the host's device and kernel access, so treat it as running as root on the host. -->

## Commands and examples
### Install Docker Engine on Ubuntu (official apt repo)
Use this once per machine. It gives you the current Engine, Buildx and the Compose v2 plugin, all free.
```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
# add the Docker apt repository for your Ubuntu release
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" \
 | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker       # start now and on every boot
sudo usermod -aG docker "$USER"          # run docker without sudo (log out and in after)
docker run hello-world                   # smoke test: client -> daemon -> pull -> run
```
Note: membership of the `docker` group is effectively root on that machine. Only add yourself, not shared accounts.

**Predict first.** Before you run it: the last line is `docker run hello-world`. Which three places does Docker talk to or pull from to make that print its greeting? <details><summary>Check your prediction</summary>The CLI sends the request to the local daemon, the daemon sees there is no <code>hello-world</code> image locally and pulls it from the registry (Docker Hub), then it creates and runs a container that prints the message and exits. Not run here: Docker is not available in this workspace.</details>

**Trace it.**
1. <code>apt-get update</code> and the key and repo lines let apt trust and see Docker's own package source.
2. The <code>apt-get install</code> line adds the daemon (<code>docker-ce</code>), the CLI, containerd, Buildx and the Compose plugin.
3. <code>systemctl enable --now docker</code> starts the daemon now and at every boot.
4. <code>usermod -aG docker</code> lets your user reach the daemon socket without sudo (after you log out and in).
5. <code>hello-world</code> proves the whole path: client, daemon, pull, run.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo systemctl ___ --now docker
sudo usermod -aG ___ "$USER"
docker run ___
```
<details><summary>Check the blanks</summary><code>enable</code>, <code>docker</code>, <code>hello-world</code></details>

### Run, inspect and clean up containers
The everyday lifecycle commands.
```bash
docker run -d --name web -p 8080:80 nginx:1.27   # -d detached; host 8080 -> container 80
docker ps                                        # running containers
docker ps -a                                     # include stopped ones
docker logs -f web                               # follow logs (Ctrl+C to leave)
docker exec -it web sh                           # shell in a running container; exit does not stop it
docker inspect web --format '{{.NetworkSettings.IPAddress}}'  # pull one field from the JSON
docker stop web                                  # SIGTERM, then SIGKILL after 10s
docker rm web                                    # remove (add -f to kill and remove)
docker run --rm -it ubuntu:24.04 bash            # --rm deletes the container on exit
docker container prune                           # remove all stopped containers
```

**Predict first.** You run `docker run -d --name web -p 8080:80 nginx:1.27` and then `docker exec -it web sh`, and type `exit`. Is the web container still running? <details><summary>Check your prediction</summary>Yes. <code>exit</code> ends only the extra shell that <code>exec</code> started. The main process (nginx) is still PID 1, so <code>docker ps</code> still lists it. <code>docker stop web</code> is what ends it. Not run here.</details>

**Trace it.**
1. <code>run -d</code> starts nginx in the background and maps host port 8080 to container port 80.
2. <code>ps</code> lists running containers, <code>ps -a</code> includes stopped ones.
3. <code>exec</code> starts a second process inside the same container; leaving it does not touch the first.
4. <code>stop</code> sends SIGTERM, then SIGKILL after 10 seconds; <code>rm</code> deletes the stopped container.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run ___ --name web -p 8080:80 nginx:1.27
docker ___ web
docker rm web
```
<details><summary>Check the blanks</summary><code>-d</code> and <code>stop</code></details>

### Pull, list and remove images
Images accumulate quickly; learn to see and trim them.
```bash
docker pull ubuntu:24.04          # explicit tag, never rely on latest
docker images                     # local images with sizes
docker history node:22-alpine     # which layer added how many MB
docker rmi ubuntu:24.04           # remove (fails if a container uses it)
docker image prune                # remove dangling images
docker system df                  # how much disk Docker uses
docker system prune -a            # CAREFUL: removes ALL unused images, networks, stopped containers
```

**Predict first.** Predict: you run `docker rmi ubuntu:24.04` while a stopped container still uses that image. Does it succeed? <details><summary>Check your prediction</summary>It fails with an error that the image is in use by a container, even a stopped one. Remove the container first, or force it with <code>-f</code>. Not run here.</details>

**Trace it.**
1. <code>pull</code> downloads the layers of one tag; always pin a tag rather than relying on <code>latest</code>.
2. <code>images</code> and <code>history</code> show sizes, and which layer added how much.
3. <code>rmi</code> and <code>image prune</code> remove images; an image used by any container is protected.
4. <code>system df</code> shows disk used; <code>system prune -a</code> removes everything unused, so read the warning first.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ ubuntu:24.04
docker ___ node:22-alpine
docker system ___
```
<details><summary>Check the blanks</summary><code>pull</code>, <code>history</code>, <code>df</code></details>

### A Dockerfile for a Node API (cached, non-root)
When you containerise an app: copy manifests first for caching, install, copy source, drop privileges.
```dockerfile
FROM node:22-alpine
WORKDIR /app
# manifests first: this layer is cached until deps change
COPY package*.json ./
RUN npm ci --omit=dev            # exact versions from the lockfile, no devDependencies
# source last: code edits only rebuild from here
COPY . .
ENV PORT=3000
# documentation only; publish with -p at run time
EXPOSE 3000
# the node image ships a non-root user named node
USER node
# exec form so SIGTERM reaches node
CMD ["node", "server.js"]
```
```bash
docker build -t myapi:1.0.0 .    # the final "." is the build context
docker run -d --name api -p 3000:3000 myapi:1.0.0
```

**Predict first.** You edit one line in <code>server.js</code> and rebuild. Which instruction is the first to run again instead of using the cache: `RUN npm ci`, or `COPY . .`? <details><summary>Check your prediction</summary><code>COPY . .</code>. The manifests (<code>package*.json</code>) did not change, so <code>COPY package*.json</code> and <code>RUN npm ci</code> come from the cache. The source copy sees a changed file, misses the cache, and everything after it reruns. Not run here.</details>

**Trace it.**
1. <code>FROM</code> picks the base image; <code>WORKDIR</code> sets where later lines run.
2. The manifest copy plus <code>npm ci</code> make a layer that only changes when dependencies change.
3. <code>COPY . .</code> comes last among the heavy steps so code edits do not trigger a reinstall.
4. <code>USER node</code> drops root before the app starts; <code>CMD</code> in exec form starts node as PID 1.

**Rebuild it.** Fill in the blanks (`___`), then check.
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY ___ ./
RUN npm ci --omit=dev
COPY . .
___ node
CMD ["node", "server.js"]
```
<details><summary>Check the blanks</summary><code>package*.json</code> and <code>USER</code></details>

### .dockerignore
Always add one beside the Dockerfile so secrets and junk never enter the build context.
```text
node_modules
.git
.gitignore
.env
*.log
dist
Dockerfile
docker-compose*
compose*.yaml
```

**Predict first.** You have a `.env` file with a database password and no `.dockerignore`. Your Dockerfile contains `COPY . .`. Where does the password end up? <details><summary>Check your prediction</summary>Inside the image, in the layer made by <code>COPY . .</code>. Anyone who can pull the image can read it. Listing <code>.env</code> in <code>.dockerignore</code> keeps it out of the build context altogether. Not run here.</details>

**Trace it.**
1. Docker reads <code>.dockerignore</code> before sending the context to the builder.
2. Each listed name or pattern is left out, so <code>COPY . .</code> cannot copy it.
3. Excluding <code>node_modules</code> and <code>.git</code> also makes the context small and the build faster.
4. Excluding <code>.env</code> and <code>*.log</code> keeps secrets and noise out of every layer.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
node_modules
.git
___
*.log
```
<details><summary>Check the blanks</summary><code>.env</code></details>

### Multi-stage build for a React/Vite front end served by Nginx
Build with Node, ship only static files on Nginx.
```dockerfile
# named stage
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# build-time value baked into the JS bundle
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build                        # outputs to /app/dist

# fresh, tiny final image
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
# nginx image already starts nginx in the foreground, so no CMD is needed
```
```bash
docker build --build-arg VITE_API_URL=/api -t shop-ui:1.0.0 .
docker images shop-ui          # compare size with a single-stage node build
```

**Predict first.** After this build, does the final image contain `node`, `npm` and your source code? <details><summary>Check your prediction</summary>No. The final stage starts from <code>nginx:1.27-alpine</code> and only receives <code>/app/dist</code> through <code>COPY --from=build</code>. The Node stage and its tools are discarded. Not run here.</details>

**Trace it.**
1. The first <code>FROM ... AS build</code> stage installs dependencies and runs <code>npm run build</code>, producing <code>/app/dist</code>.
2. <code>ARG</code> and <code>ENV</code> bake the API URL into the bundle at build time.
3. The second <code>FROM</code> starts a fresh image: nothing from stage one is in it yet.
4. <code>COPY --from=build</code> pulls just the built files into the Nginx web root.

**Rebuild it.** Fill in the blanks (`___`), then check.
```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY . .
RUN npm ci && npm run build

FROM nginx:1.27-alpine
COPY --from=___ /app/dist /usr/share/nginx/html
```
<details><summary>Check the blanks</summary><code>build</code></details>

### Multi-stage Go on scratch (smallest possible)
For static binaries the final image can be almost empty.
```dockerfile
FROM golang:1.23 AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /app .     # static binary, needed for scratch

# empty image: no shell, no package manager
FROM scratch
COPY --from=build /app /app
# numeric nobody user, scratch has no /etc/passwd
USER 65534:65534
ENTRYPOINT ["/app"]
```

**Predict first.** Why must this Go binary be built with `CGO_ENABLED=0` before it can run on `scratch`? <details><summary>Check your prediction</summary>A normal Go build can link against the system C library, which does not exist in an empty image. With <code>CGO_ENABLED=0</code> the binary is fully static and needs nothing else, so it starts. Not run here.</details>

**Trace it.**
1. The <code>golang</code> stage compiles the program into one static file, <code>/app</code>.
2. <code>FROM scratch</code> starts with nothing: no shell, no libc, no package manager.
3. <code>COPY --from=build</code> puts the single binary in.
4. <code>USER 65534:65534</code> uses a numeric ID because there is no <code>/etc/passwd</code> to look names up in.

**Rebuild it.** Fill in the blanks (`___`), then check.
```dockerfile
FROM golang:1.23 AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=___ go build -o /app .

FROM ___
COPY --from=build /app /app
ENTRYPOINT ["/app"]
```
<details><summary>Check the blanks</summary><code>0</code> and <code>scratch</code></details>

### Distroless runtime stage
Keep a language runtime but drop the shell and package manager.
```dockerfile
FROM node:22-slim AS build
WORKDIR /build
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .

# check the distroless README for current tags
FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
COPY --from=build /build /app
# entrypoint of this image is already node
CMD ["server.js"]
```
```bash
docker run --rm -it --entrypoint sh myapi-distroless   # fails by design: no shell
```

**Predict first.** The last command tries to open a shell with `docker run --rm -it --entrypoint sh myapi-distroless`. What do you expect, and is that a bug? <details><summary>Check your prediction</summary>It fails because there is no <code>sh</code> in the image. That is by design: no shell means an attacker who gets in has far fewer tools. Not run here.</details>

**Trace it.**
1. The build stage uses <code>node:22-slim</code> and installs production dependencies.
2. The final stage is the distroless Node image, which ships a Node runtime but no shell or package manager.
3. <code>COPY --from=build</code> brings the app in; the image's entrypoint is already <code>node</code>.
4. <code>CMD ["server.js"]</code> is just the script name handed to that entrypoint.

**Rebuild it.** Fill in the blanks (`___`), then check.
```dockerfile
FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
COPY --from=___ /build /app
CMD ["___"]
```
<details><summary>Check the blanks</summary><code>build</code> and <code>server.js</code></details>

### Volumes: prove data survives a container
Use a named volume for anything that must persist.
```bash
docker volume create demo-data
docker run -d --name db1 -v demo-data:/var/lib/postgresql/data \
  -e POSTGRES_PASSWORD=devonly postgres:16-alpine
docker rm -f db1                                   # container gone...
docker run -d --name db2 -v demo-data:/var/lib/postgresql/data \
  -e POSTGRES_PASSWORD=devonly postgres:16-alpine  # ...data still attached
docker volume inspect demo-data                    # shows the real path on the host
docker volume ls                                   # Compose prefixes names with the project
docker run --rm -v demo-data:/d -v "$PWD":/backup alpine \
  tar czf /backup/demo-data.tgz -C /d .            # simple backup of a volume
```

**Predict first.** You remove `db1` with `docker rm -f db1`, then start `db2` on the same named volume. Is the database data still there? <details><summary>Check your prediction</summary>Yes. The data lives in the volume <code>demo-data</code>, not in the container's writable layer, so removing the container leaves it intact and <code>db2</code> finds it. Not run here.</details>

**Trace it.**
1. <code>volume create</code> makes a named volume managed by Docker.
2. <code>-v demo-data:/var/lib/postgresql/data</code> plugs it into Postgres' data directory.
3. <code>rm -f db1</code> deletes the container but not the volume.
4. <code>db2</code> mounts the same volume, so the old data is attached again; <code>volume inspect</code> shows where it lives on the host.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker volume ___ demo-data
docker run -d --name db1 -v ___:/var/lib/postgresql/data -e POSTGRES_PASSWORD=devonly postgres:16-alpine
```
<details><summary>Check the blanks</summary><code>create</code> and <code>demo-data</code></details>

### Bind mount for live development
Edit on the host, see changes in the container, but keep the container's own node_modules.
```bash
# first -v: host folder over /app (two-way sync)
# second -v: a more specific anonymous volume wins, so the container keeps its own node_modules
docker run -d --name devapi -p 3000:3000 \
  -v "$(pwd)":/app \
  -v /app/node_modules \
  myapi:dev
docker run --rm -v "$(pwd)":/app:ro alpine ls /app   # :ro = read-only mount
```

**Predict first.** The second `-v /app/node_modules` line looks odd. What goes wrong if you leave it out and your host folder has no `node_modules`? <details><summary>Check your prediction</summary>The host folder is mounted over <code>/app</code> and hides the <code>node_modules</code> that the image installed, so the app cannot find its dependencies. The anonymous volume keeps the container's own copy visible. Not run here.</details>

**Trace it.**
1. <code>-v "$(pwd)":/app</code> maps your project folder over <code>/app</code>, so edits show in the container at once.
2. That mount also hides everything the image had at <code>/app</code>.
3. <code>-v /app/node_modules</code> is a more specific mount that wins for that path.
4. The last line shows <code>:ro</code>, a read-only mount, which the container cannot write through.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run -d --name devapi -p 3000:3000 \
  -v "$(pwd)":/app \
  -v /app/___ \
  myapi:dev
```
<details><summary>Check the blanks</summary><code>node_modules</code></details>

### Networks: DNS by name and isolation
Prefer user-defined bridges; they give name resolution and isolate groups of containers.
```bash
docker network create appnet                         # user-defined bridge
docker run -d --name cache --network appnet redis:7-alpine
docker run --rm --network appnet redis:7-alpine redis-cli -h cache ping   # name "cache" resolves -> PONG
docker network create isolated
docker run -d --name secret --network isolated nginx:1.27-alpine
docker run --rm --network appnet alpine ping -c1 -W1 secret                # fails: different network
docker network inspect appnet                        # subnet and attached containers
docker network ls
```

**Predict first.** Container `cache` is on network `appnet`. A new container on `appnet` runs `redis-cli -h cache ping`. A container on `isolated` runs `ping secret`. Predict each result. <details><summary>Check your prediction</summary>The first prints <code>PONG</code>: both containers are on the same user-defined network, so the name <code>cache</code> resolves. The second cannot reach <code>secret</code> on a different network and fails. Not run here.</details>

**Trace it.**
1. <code>network create appnet</code> makes a user-defined bridge with built-in DNS.
2. <code>--network appnet</code> attaches the Redis container, named <code>cache</code>.
3. The client resolves <code>cache</code> to Redis' IP through Docker's DNS and gets PONG.
4. A container on another network has no route and no name entry, so it fails by design.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker network ___ appnet
docker run -d --name cache --___ appnet redis:7-alpine
docker run --rm --network appnet redis:7-alpine redis-cli -h ___ ping
```
<details><summary>Check the blanks</summary><code>create</code>, <code>network</code>, <code>cache</code></details>

### Compose file: API + Postgres + Redis with healthchecks
One file, one network, one persistent volume. Save as `compose.yaml`.
```yaml
services:
  api:
    build: ./api                      # uses ./api/Dockerfile
    image: myapi:dev
    restart: unless-stopped
    environment:
      DATABASE_URL: postgres://app:${DB_PASSWORD}@db:5432/app   # host is the service name "db"
      REDIS_URL: redis://cache:6379
    depends_on:
      db:
        condition: service_healthy    # wait for the healthcheck, not just start
      cache:
        condition: service_started
    ports:
      - "127.0.0.1:3000:3000"         # bind to localhost only, not the whole LAN
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${DB_PASSWORD}   # read from .env or your shell, never commit it
      POSTGRES_DB: app
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 5s
      timeout: 3s
      retries: 10
    # no ports: published => only the api can reach the database
  cache:
    image: redis:7-alpine
    restart: unless-stopped
volumes:
  pgdata:
```
```bash
echo 'DB_PASSWORD=change-me-locally' > .env && echo '.env' >> .gitignore
docker compose config            # validate and print the merged file with variables filled in
```

**Predict first.** The API says `condition: service_healthy` for `db` and `service_started` for `cache`. If Postgres takes 20 seconds to be ready, what does the API do? <details><summary>Check your prediction</summary>Compose waits until the database's healthcheck (<code>pg_isready</code>) passes before starting the API. It does not wait for Redis to be ready, only to have started. Not run here.</details>

**Trace it.**
1. Each service block defines an image or build, its environment and its dependencies.
2. Host names in the connection strings (<code>db</code>, <code>cache</code>) are the service names, resolved by the project network.
3. <code>healthcheck</code> on <code>db</code> runs <code>pg_isready</code> every 5 seconds until it passes.
4. Only the API publishes a port, bound to <code>127.0.0.1</code>; the database has no <code>ports</code>, so only containers on the network can reach it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```yaml
services:
  api:
    depends_on:
      db:
        condition: ___
    ports:
      - "___:3000:3000"
```
<details><summary>Check the blanks</summary><code>service_healthy</code> and <code>127.0.0.1</code></details>

### Compose daily commands
```bash
docker compose up -d --build      # build changed images and start everything detached
docker compose ps                 # state and health of each service
docker compose logs -f api        # follow one service's logs
docker compose exec db psql -U app -d app -c '\dt'   # run a command in a running service
docker compose up -d --scale api=3   # three replicas (remove the fixed host port first)
docker compose stop api && docker compose rm -f api && docker compose up -d api   # recreate one service
docker compose down               # stop and remove containers and the network, KEEP volumes
docker compose down -v            # also deletes volumes: this destroys your database data
```

**Predict first.** Which is more dangerous, `docker compose down` or `docker compose down -v`, and what do you lose with the second? <details><summary>Check your prediction</summary><code>down -v</code>. Both remove containers and the network, but <code>-v</code> also deletes the named volumes, so a database's data is gone. Not run here.</details>

**Trace it.**
1. <code>up -d --build</code> rebuilds changed images and starts all services in the background.
2. <code>ps</code> and <code>logs -f</code> show status and follow a service's output.
3. <code>exec</code> runs a command inside a running service.
4. <code>down</code> keeps your volumes; <code>down -v</code> destroys them.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker compose up ___ --build
docker compose logs -f ___
docker compose down
```
<details><summary>Check the blanks</summary><code>-d</code> and a service name such as <code>api</code></details>

### Dev and prod overrides with multiple files
One base file plus small override files; later files win.
```yaml
# compose.override.yaml  (read automatically by "docker compose up" in development)
services:
  api:
    build:
      context: ./api
      target: dev                    # a dev stage of a multi-stage Dockerfile
    command: npm run dev
    volumes:
      - ./api:/app                   # live reload
      - /app/node_modules
    ports:
      - "127.0.0.1:3000:3000"
```
```bash
docker compose up -d                                          # base + override.yaml (dev)
docker compose -f compose.yaml -f compose.prod.yaml up -d     # explicit prod: only these two files
```

**Predict first.** You run plain `docker compose up -d` in a folder with `compose.yaml` and `compose.override.yaml`. Which files are used? <details><summary>Check your prediction</summary>Both. Compose reads <code>compose.override.yaml</code> automatically and merges it over the base file, so development settings apply. Not run here.</details>

**Trace it.**
1. The base <code>compose.yaml</code> holds what is the same everywhere.
2. <code>compose.override.yaml</code> adds dev-only settings: a dev build target, live reload and a bind mount.
3. Plain <code>up</code> merges the two with the override winning.
4. For production you name the files yourself with <code>-f</code>, so the dev override is not loaded.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker compose up -d
docker compose ___ compose.yaml -f ___ up -d
```
<details><summary>Check the blanks</summary><code>-f</code> and <code>compose.prod.yaml</code></details>

### Nginx reverse proxy in front of the app
One public entry point; services stay private on the Compose network.
```nginx
# nginx/default.conf
server {
  listen 80;
  location / {
    proxy_pass http://frontend:80;                # service name, resolved by Docker DNS
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;      # without this the app only sees Nginx's IP
    proxy_set_header X-Forwarded-Proto $scheme;
  }
  location /api/ {
    proxy_pass http://api:3000/;                  # trailing slash strips the /api prefix
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_read_timeout 60s;
  }
}
```
```yaml
# add to compose.yaml; remove "ports:" from api and frontend
  proxy:
    image: nginx:1.27-alpine
    ports:
      - "80:80"
    volumes:
      - ./nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on: [api, frontend]
```

**Predict first.** A browser requests `/api/users`. Nginx has `location /api/ { proxy_pass http://api:3000/; }`. What path does the API receive? <details><summary>Check your prediction</summary><code>/users</code>. The trailing slash on <code>proxy_pass</code> replaces the matched <code>/api/</code> prefix. Without the slash the API would receive <code>/api/users</code>. Not run here.</details>

**Trace it.**
1. The proxy is the only service with a published port (80).
2. <code>location /</code> forwards to the front end by service name; <code>location /api/</code> forwards to the API.
3. Docker DNS turns <code>api</code> and <code>frontend</code> into container IPs.
4. <code>X-Real-IP</code> and related headers pass the client's address through, otherwise the app sees only Nginx.

**Rebuild it.** Fill in the blanks (`___`), then check.
```nginx
location /api/ {
  proxy_pass http://___:3000/;
  proxy_set_header ___ $remote_addr;
}
```
<details><summary>Check the blanks</summary><code>api</code> and <code>X-Real-IP</code></details>

### Registry: tag, push and pull
Same image plus same tag means identical layers everywhere. A self-hosted registry is free for practice.
```bash
docker tag myapi:1.0.0 youruser/myapi:1.0.0   # Docker Hub needs user/repo:tag
docker login                                   # prompts; prefer an access token over your password
docker push youruser/myapi:1.0.0
docker pull youruser/myapi:1.0.0
# fully local alternative: a private registry running as a container
docker run -d -p 5000:5000 --name registry registry:2
docker tag myapi:1.0.0 localhost:5000/myapi:1.0.0
docker push localhost:5000/myapi:1.0.0
curl -s http://localhost:5000/v2/_catalog      # {"repositories":["myapi"]}
```

**Predict first.** You run `docker push myapi:1.0.0` without tagging it first. What happens? <details><summary>Check your prediction</summary>It fails or tries to push to Docker Hub's default namespace without permission, because the image name has no registry or user prefix. A registry needs a name like <code>youruser/myapi:1.0.0</code> or <code>localhost:5000/myapi:1.0.0</code>. Not run here.</details>

**Trace it.**
1. <code>tag</code> gives the same image a second, registry-qualified name; no data is copied.
2. <code>login</code> authenticates; an access token is safer than a password.
3. <code>push</code> uploads only the layers the registry does not already have.
4. The local <code>registry:2</code> container lets you rehearse the whole flow without an account.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ myapi:1.0.0 localhost:5000/myapi:1.0.0
docker ___ localhost:5000/myapi:1.0.0
```
<details><summary>Check the blanks</summary><code>tag</code> and <code>push</code></details>

### Scan an image for vulnerabilities
Scanning is a gate only when a non-zero exit code fails the build.
```bash
# Trivy via its container: no install needed
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
  aquasec/trivy:latest image --severity HIGH,CRITICAL --exit-code 1 myapi:1.0.0
echo $?                      # 1 = blocking findings, 0 = clean
docker scout quickview myapi:1.0.0       # Docker Scout (docker scan is deprecated)
docker run --rm -v "$PWD":/w -w /w aquasec/trivy:latest config .   # also lint Dockerfile/Compose misconfigurations
```
Mounting the Docker socket into a container is itself risky (see Security notes); do it only for trusted tools on a dev box. In CI, install Trivy on the runner or use its official action instead.

**Predict first.** The Trivy command uses `--severity HIGH,CRITICAL --exit-code 1`. What does your CI pipeline see if the image has one CRITICAL finding? <details><summary>Check your prediction</summary>A non-zero exit code (1), so the step fails and the pipeline stops. Without <code>--exit-code 1</code> the scan would print the findings and still exit 0, so nothing would be blocked. Not run here.</details>

**Trace it.**
1. Trivy inspects the image's packages and reports known CVEs.
2. <code>--severity</code> keeps only HIGH and CRITICAL findings.
3. <code>--exit-code 1</code> makes any such finding return 1.
4. <code>echo $?</code> shows that code, which a CI job reads to pass or fail.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm aquasec/trivy:latest image --severity HIGH,CRITICAL --exit-code ___ myapi:1.0.0
echo ___
```
<details><summary>Check the blanks</summary><code>1</code> and <code>$?</code></details>

### Hardened docker run
Even if an attacker gets inside, these flags limit what they can do.
```bash
# --user: non-root even if the image forgot USER
# --read-only + --tmpfs: immutable root filesystem, scratch space in RAM
# --cap-drop=ALL: drop every Linux capability
# no-new-privileges: block setuid privilege gains
# pids/memory/cpus: stop fork bombs and memory hogs
docker run -d --name hardened -p 3000:3000 \
  --user 10001:10001 \
  --read-only --tmpfs /tmp \
  --cap-drop=ALL \
  --security-opt=no-new-privileges \
  --pids-limit=100 --memory=256m --cpus=0.5 \
  myapi:1.0.0
docker inspect hardened --format 'mem={{.HostConfig.Memory}} pids={{.HostConfig.PidsLimit}}'
docker run --rm --memory=20m alpine sh -c 'tail /dev/zero'; echo "exit=$?"   # OOM-killed: exit=137
```

**Predict first.** In the final line `--memory=20m` runs `tail /dev/zero`, which keeps allocating memory. What exit code do you expect? <details><summary>Check your prediction</summary><code>137</code>. The kernel kills the process when it passes the limit with SIGKILL (signal 9), and 128 + 9 is 137. Not run here.</details>

**Trace it.**
1. <code>--user</code> runs as a non-root numeric user.
2. <code>--read-only</code> with <code>--tmpfs /tmp</code> makes the filesystem immutable except for a RAM scratch area.
3. <code>--cap-drop=ALL</code> and <code>no-new-privileges</code> remove special powers.
4. <code>--pids-limit</code>, <code>--memory</code> and <code>--cpus</code> cap what a runaway process can consume.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run -d --name hardened \
  --read-only --tmpfs /tmp \
  --cap-drop=___ \
  --security-opt=no-new-privileges \
  --memory=___ \
  myapi:1.0.0
```
<details><summary>Check the blanks</summary><code>ALL</code> and a size such as <code>256m</code></details>

### Healthcheck in a Dockerfile and a build with BuildKit cache
Let Docker know whether the app is actually serving, and speed up repeat builds.
```dockerfile
# syntax=docker/dockerfile:1
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev   # reuse npm cache between builds
COPY . .
USER node
HEALTHCHECK --interval=15s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "server.js"]
```
```bash
docker build -t myapi:1.0.1 .          # BuildKit is the default builder in current Docker
docker ps --format 'table {{.Names}}\t{{.Status}}'   # shows (healthy) after the first passing check
```

**Predict first.** A container's main process is running but the `/health` URL returns an error. What does `docker ps` show in the status column? <details><summary>Check your prediction</summary>After the configured retries fail, the status changes to <code>(unhealthy)</code> even though the container is still running. Before the first check passes it shows <code>(health: starting)</code>. Not run here.</details>

**Trace it.**
1. <code>HEALTHCHECK</code> runs the given command on a timer inside the container.
2. Exit code 0 means healthy; non-zero counts as a failure.
3. After <code>--retries</code> failures in a row, Docker marks the container unhealthy.
4. <code>--mount=type=cache</code> keeps the npm download cache between builds, making repeat installs quicker.

**Rebuild it.** Fill in the blanks (`___`), then check.
```dockerfile
HEALTHCHECK --interval=15s --timeout=3s --___=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit ___
```
<details><summary>Check the blanks</summary><code>retries</code> and <code>1</code></details>

### Pass a secret at build time without leaving it in the image
Never `COPY .env` or `ARG TOKEN`: both stay in image history. Use a BuildKit secret mount instead.
```dockerfile
# syntax=docker/dockerfile:1
FROM alpine:3.20
RUN --mount=type=secret,id=npm_token \
    TOKEN=$(cat /run/secrets/npm_token) && echo "used token only during this step"
```
```bash
echo "s3cr3t" > npm_token.txt
docker build --secret id=npm_token,src=npm_token.txt -t secret-demo .
docker history secret-demo --no-trunc | grep -c s3cr3t   # 0 = the secret is not in any layer
```

**Predict first.** The last command counts how many times `s3cr3t` appears in the image history. What number do you expect, and what would it be with `ARG TOKEN=s3cr3t`? <details><summary>Check your prediction</summary><code>0</code> with a secret mount, because the file exists only during that one step and is not stored in a layer. With <code>ARG</code> the value is recorded in the build history, so the count would be above zero. Not run here.</details>

**Trace it.**
1. The secret file stays on your machine, outside the build context.
2. <code>docker build --secret id=npm_token,src=...</code> offers it to the build under an ID.
3. <code>RUN --mount=type=secret,id=npm_token</code> mounts it at <code>/run/secrets/npm_token</code> for that step only.
4. When the step ends, the mount is gone; <code>docker history</code> finds nothing to match.

**Rebuild it.** Fill in the blanks (`___`), then check.
```dockerfile
RUN --mount=type=___,id=npm_token \
    TOKEN=$(cat /run/secrets/___)
```
<details><summary>Check the blanks</summary><code>secret</code> and <code>npm_token</code></details>

## Try it
### Lab 1: First containers and port publishing
Goal: run, reach, inspect and delete a container, and see why a published port matters.
1. Run `docker run -d --name web nginx:1.27-alpine` (no `-p`).
2. Find its IP with `docker inspect web --format '{{.NetworkSettings.IPAddress}}'` and `curl` that IP. It works from the host because the host can reach the bridge, but nobody else on your LAN can.
3. Remove it with `docker rm -f web`, then run `docker run -d --name web -p 8080:80 nginx:1.27-alpine`.
4. Request `curl -s localhost:8080 | head -n 4`, then `docker logs web` to see your request logged.
5. Open a shell with `docker exec -it web sh`, run `ps` and `cat /etc/os-release`, then `exit`. The container keeps running.
6. Clean up with `docker rm -f web`.

**Verify:** `curl -s -o /dev/null -w '%{http_code}\n' localhost:8080` prints `200` while the container runs, and after cleanup `docker ps -a --filter name=web -q` prints nothing.

### Lab 2: Data that survives, and names that resolve
Goal: prove a named volume outlives a container and that a user-defined network gives DNS.
1. `docker network create labnet` and `docker volume create labdata`.
2. Start Redis with persistence: `docker run -d --name r1 --network labnet -v labdata:/data redis:7-alpine redis-server --appendonly yes`.
3. Write a key: `docker exec r1 redis-cli set colour blue`.
4. Delete the container: `docker rm -f r1`.
5. Start a new one on the same volume: `docker run -d --name r2 --network labnet -v labdata:/data redis:7-alpine redis-server --appendonly yes`.
6. From a third container, resolve by name: `docker run --rm --network labnet redis:7-alpine redis-cli -h r2 get colour`.
7. Repeat step 6 on the **default** bridge (drop `--network`) and note that the name `r2` does not resolve.

**Verify:** step 6 prints `blue`; step 7 prints an error such as `Could not connect to Redis at r2:6379: Name or service not known`. Clean up: `docker rm -f r2; docker network rm labnet; docker volume rm labdata`.

### Lab 3: Shrink an image with a multi-stage build
Goal: measure how much smaller and safer a multi-stage, non-root image is.
1. Make a folder with a tiny `main.go` (`package main`, a `main()` that prints `hello from go`).
2. Write `Dockerfile.single`: `FROM golang:1.23`, `WORKDIR /src`, `COPY . .`, `RUN CGO_ENABLED=0 go build -o /app .`, `ENTRYPOINT ["/app"]`. Add a `go.mod` with `go mod init hello` first.
3. Write `Dockerfile.multi` using the Go-on-scratch example from this lesson.
4. Build both: `docker build -f Dockerfile.single -t hello:single .` and `docker build -f Dockerfile.multi -t hello:multi .`.
5. Compare with `docker images hello`.
6. Run both with `docker run --rm hello:single` and `docker run --rm hello:multi`.
7. Try a shell in the small one: `docker run --rm -it --entrypoint sh hello:multi`.

**Verify:** `docker images hello --format '{{.Tag}} {{.Size}}'` shows `single` around 800 MB or more and `multi` only a few MB; both runs print `hello from go`; step 7 fails with an "executable file not found" error because scratch has no shell.

### Lab 4: One app through the whole pipeline (build, compose, proxy, scan, push)
Goal: take a small Node API with a Redis visit counter from source to a scanned image in a registry, run behind Nginx. This is your reusable skeleton for the running project (a bakery, shop or task app): swap in your own code later.
1. Create the project and install dependencies with Docker, so Node on the host is not needed:
   ```bash
   mkdir -p ~/labs/pipeline/api ~/labs/pipeline/nginx && cd ~/labs/pipeline/api
   echo '{"name":"visits","version":"1.0.0","main":"server.js"}' > package.json
   docker run --rm -v "$PWD":/app -w /app node:22-alpine npm install express redis
   ```
2. Create `api/server.js`:
   ```js
   const express = require('express');
   const { createClient } = require('redis');
   const app = express();
   const redis = createClient({ url: process.env.REDIS_URL || 'redis://cache:6379' });
   redis.on('error', e => console.error('redis:', e.message));
   app.get('/health', (_req, res) => res.send('ok'));
   app.get('/', async (_req, res) => {
     const hits = await redis.incr('hits');
     res.json({ host: require('os').hostname(), uid: process.getuid(), hits });
   });
   redis.connect().then(() => app.listen(3000, '0.0.0.0', () => console.log('up')));
   ```
3. Create `api/.dockerignore` (`node_modules`, `.git`, `.env`) and `api/Dockerfile`:
   ```dockerfile
   FROM node:22-alpine AS deps
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci --omit=dev

   FROM node:22-alpine
   WORKDIR /app
   COPY --from=deps /app/node_modules ./node_modules
   COPY server.js ./
   USER node
   HEALTHCHECK --interval=10s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:3000/health || exit 1
   CMD ["node", "server.js"]
   ```
4. Create `nginx/default.conf` with a `server` block that listens on 80 and does `proxy_pass http://api:3000;` plus the `Host` and `X-Real-IP` headers (see the proxy example).
5. In `~/labs/pipeline` create `compose.yaml` with three services: `cache` (`redis:7-alpine`), `api` (`build: ./api`, `image: pipeline-api:1.0.0`, `depends_on` cache, **no published port**) and `proxy` (`nginx:1.27-alpine`, ports `8080:80`, the conf mounted read-only, `depends_on: [api]`).
6. Start it: `docker compose up -d --build`, then `curl -s localhost:8080` three times.
7. Prove the API is private: `curl -s -m 2 localhost:3000` should fail, and `docker compose ps` should show `api` as `healthy`.
8. Scan the image: `docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest image --severity HIGH,CRITICAL --exit-code 1 pipeline-api:1.0.0`. If it reports findings, update the base tag or dependencies, rebuild and rescan.
9. Push to a local registry: `docker run -d -p 5000:5000 --name registry registry:2`, `docker tag pipeline-api:1.0.0 localhost:5000/pipeline-api:1.0.0`, `docker push localhost:5000/pipeline-api:1.0.0`.
10. Restart only the API with `docker compose restart api`, then `curl -s localhost:8080` again: the counter continues because Redis kept running.

**Verify:** the three `curl` calls print JSON whose `hits` goes `1`, `2`, `3` with `"uid":1000` (non-root); `curl -s -m 2 localhost:3000` fails; `curl -s http://localhost:5000/v2/_catalog` prints `{"repositories":["pipeline-api"]}`. Clean up with `docker compose down -v && docker rm -f registry`. Next lessons: have a CI job run steps 6, 8 and 9 on every commit, then deploy the pushed image with Kubernetes.

## Common mistakes
- **Container exits immediately after `docker run`** — the main process finished (for example plain `ubuntu` with no terminal) → run something long-lived or use `-it`; check `docker logs` and `docker ps -a`.
- **Browser cannot reach the app although the container is running** — port not published, app bound to `127.0.0.1`, or the cloud firewall closed → use `-p HOST:CONTAINER`, listen on `0.0.0.0`, and open the security group to your IP only.
- **Frontend gets "connection refused" calling the backend on `localhost`** — `localhost` inside a container is that container → call the service name (`http://api:3000`) on a shared user-defined network, or go through the Nginx proxy with `/api`.
- **Service name does not resolve between containers** — they are on the default bridge, which has no DNS → use a user-defined network (`docker network create`) or Compose, which creates one per project.
- **Every code change reinstalls all dependencies** — `COPY . .` came before the install step → copy `package*.json` first, install, then copy the source.
- **API crashes at start with "database not ready" even with `depends_on`** — `depends_on` only waits for container start → add a database `healthcheck` with `condition: service_healthy` and let the app retry connections.
- **Database data vanished after `docker compose down -v` or `docker rm -v`** — `-v` deletes volumes → use plain `docker compose down` day to day; back up volumes before removing them; never run `docker volume prune` blindly.
- **Image is huge (1 GB+) or contains `.env` and `.git`** — no `.dockerignore`, a full base image, single-stage build → add `.dockerignore`, use `-alpine` or `-slim`, and a multi-stage build.
- **Compose does not pick up code changes** — it reuses the existing image → run `docker compose up -d --build` (or `docker compose build api`).
- **`docker: permission denied` on `/var/run/docker.sock`** — your user is not in the `docker` group → `sudo usermod -aG docker $USER`, then log out and in. In Jenkins, add the `jenkins` user to the group and restart Jenkins.
- **`failed to compute checksum ... not found` during build** — the file is outside the build context, or the Dockerfile moved without its files → run `docker build` from the right folder or pass the correct context path.
- **Go binary "not found" on `scratch`** — dynamically linked against libc → build with `CGO_ENABLED=0`. Using `scratch` for Python or Java also fails; use a language distroless image.
- **Multi-stage build gives no benefit** — the last stage copies the whole previous stage → copy only the build output (`dist`, the jar, the binary).
- **Flags ignored by the app** — `--network` or `-e` placed after the image name were passed to the app → all `docker run` options go before the image name.
- **Pipeline stays green though the image has CVEs** — scanner ran with `exit-code: 0` or no severity threshold → fail on HIGH and CRITICAL (`--exit-code 1`), set an expiry on any exception.

## Security notes
- **Run as non-root.** Containers run as root by default. Add `USER` (numeric ID on minimal images) or `--user`. Use the base image's own commands for creating users: `groupadd`/`useradd` on Debian-style images, `addgroup`/`adduser` on Alpine.
- **Never use `--privileged` in production.** It gives all capabilities and bypasses isolation. Prefer `--cap-drop=ALL` and add back only what is needed (for example `NET_BIND_SERVICE`).
- **Protect the Docker daemon and its socket.** Anyone who can use `/var/run/docker.sock` or the `docker` group effectively has root on the host. Do not mount the socket into application containers. Never expose the daemon on plain TCP port 2375; for remote access use SSH contexts (`docker context create`) or mutual TLS on 2376.
- **Keep secrets out of images.** Do not `COPY .env`, `ARG` or `ENV` passwords: they remain in layers and `docker history`. Use runtime environment variables from an untracked `.env`, Docker or Compose secrets, a secrets manager, or BuildKit `--mount=type=secret` at build time. Never commit `.env`.
- **Scan images, and make the scan a gate.** Use Trivy, Grype or Docker Scout locally and in CI with a non-zero exit on HIGH and CRITICAL. Scanning finds known OS and library CVEs only; it does not replace code review, SAST or dependency checks. Rebuild regularly so base-image fixes arrive.
- **Shrink the attack surface.** Prefer slim, alpine, distroless or hardened images; multi-stage builds so compilers, package managers and source never ship; production-only dependencies; a `.dockerignore`.
- **Limit resources.** Set `--memory`, `--cpus` and `--pids-limit` (or `deploy.resources.limits` / `mem_limit` in Compose). There are no limits by default, and a limit of `0` in `docker inspect` means unlimited.
- **Use a read-only root filesystem** (`--read-only` with `--tmpfs /tmp`) and `no-new-privileges`. Keep Docker's default seccomp and AppArmor profiles enabled; check with `sudo aa-status`.
- **Segment networks.** Put databases on a private user-defined network and publish no ports for them. Bind published ports to `127.0.0.1` when only the host needs them. Avoid `--network host` outside special cases. Only publish what a proxy must expose.
- **Treat public images as untrusted code.** Malicious images with cryptominers have been pulled millions of times from public registries. Prefer official or verified publishers, read the Dockerfile and layers (`docker history`, the `dive` tool), pin versions or digests, and scan before use.
- **Pin and sign.** Pin base images by version (or digest for critical images), avoid `latest` in production, use registry access tokens with least privilege, and consider signing images (Cosign) and keeping a private registry for release images.
- **Do not build images on production servers.** Build in CI, scan, push, then only pull on the server; building steals CPU and RAM and puts build tools on the host.
- **Docker publishes ports through iptables and can bypass `ufw` rules.** A port published with `-p 5432:5432` may be reachable from outside even when `ufw` seems to deny it. Publish to `127.0.0.1` or use the `DOCKER-USER` chain.
- **Benchmark your setup.** Compare against the CIS Docker Benchmark and NIST SP 800-190 using tools like OpenSCAP or docker-bench-security; fix findings by severity.

## Interview questions
**Q:** What is Docker and what problem does it solve?
**A:** Docker is a containerisation platform for building images and running them as isolated containers. It removes "works on my machine" by packaging the app with its runtime and dependencies so it behaves the same in development, CI and production.

**Q:** How do containers differ from virtual machines?
**A:** A VM includes a full guest OS and kernel on a hypervisor, so it is large and slow to boot. A container shares the host kernel and carries only the app and minimal libraries, so it starts in seconds but is less strongly isolated.

**Q:** What is the difference between an image and a container?
**A:** An image is a read-only template built from a Dockerfile. A container is a running instance of that image with a thin writable layer on top; one image can start many containers.

**Q:** Explain the Docker architecture.
**A:** The CLI talks over a REST API to the `dockerd` daemon, which manages images, containers, networks and volumes. The daemon uses containerd and runc to create containers, and pulls or pushes images through a registry.

**Q:** What is the difference between CMD and ENTRYPOINT?
**A:** ENTRYPOINT is the fixed executable; CMD supplies default arguments. Arguments to `docker run` replace CMD but are appended to ENTRYPOINT, though `--entrypoint` can override it. Use both in exec form for flexible but predictable startup.

**Q:** COPY versus ADD?
**A:** Both copy files into the image, but ADD can also fetch URLs and auto-extract local tar archives. Best practice is COPY for clarity and `curl` with a checksum in a RUN step for remote files.

**Q:** Why copy `package.json` before the rest of the source?
**A:** Docker caches each layer and rebuilds from the first changed layer downward. Installing dependencies before copying code means a code edit does not repeat the slow install.

**Q:** What is a multi-stage build and why use it?
**A:** It uses several `FROM` stages: early ones build, and the last copies only the output into a small runtime image. The result is smaller, faster to pull, and has fewer packages and CVEs.

**Q:** What is a distroless image and what is its downside?
**A:** It contains only the application runtime and libraries, with no shell or package manager, so there is little for an attacker to use. The downside is harder debugging and runtimes that can lag behind the newest versions.

**Q:** Volume versus bind mount?
**A:** A volume is managed by Docker, portable and good for production data such as databases. A bind mount maps a specific host path, great for live-reload in development but it ties the container to host layout and lets it write to your source.

**Q:** Which network drivers does Docker have, and which is the default?
**A:** `bridge` is the default; others are `host`, `none`, `overlay` for multi-host clusters, and `macvlan`. User-defined bridges add DNS by container name and are recommended for multi-container apps.

**Q:** Two containers on one host must not talk to each other. How do you do that?
**A:** Put them on separate user-defined bridge networks; containers on different networks cannot reach each other. Attach a container to multiple networks only where traffic is truly needed.

**Q:** Do you still need a Dockerfile if you use Compose?
**A:** Yes. A Dockerfile defines how to build an image; Compose only describes how to run one or more containers, and its `build:` key calls the Dockerfile. Services using ready-made images need no Dockerfile.

**Q:** What does `depends_on` do, and what does it not do?
**A:** It controls start order only. To wait until a service is ready add a `healthcheck` and use `condition: service_healthy`, and make the app retry connections.

**Q:** Docker Compose versus Kubernetes?
**A:** Compose runs a multi-container app on one host and is great for local dev and CI tests. Kubernetes orchestrates across a cluster with self-healing, scaling and rolling updates; Docker's own counterpart is Swarm.

**Q:** What are real-world challenges of Docker, and how do you mitigate them?
**A:** The daemon is a single point of failure and runs as root, and containers have no resource limits by default. Mitigate with monitoring or orchestration, rootless mode or Podman, and `--memory`/`--cpus` limits plus non-root users.

**Q:** Scenario: a container works locally but is unreachable on a cloud VM. What do you check?
**A:** First that the port is published with `-p`, then that the app listens on `0.0.0.0` and not `127.0.0.1`. Then check the cloud security group or firewall allows that port, and use `docker logs` and `docker ps` to confirm it is running.

**Q:** Scenario: a container keeps getting killed with exit code 137. What is happening?
**A:** It was killed with SIGKILL, most often by the out-of-memory killer when it exceeded `--memory`. Check `docker inspect` for `OOMKilled`, raise the limit or fix the leak.

**Q:** How would you secure a container?
**A:** Run as non-root, use a minimal multi-stage image, scan it in CI and fail on HIGH or CRITICAL, drop capabilities, use a read-only root filesystem, set resource limits, keep secrets out of the image, and segment networks.

**Q:** Why is mounting `/var/run/docker.sock` into a container dangerous?
**A:** Access to the socket lets the container control the host's Docker daemon, including starting a privileged container that mounts the host filesystem. That effectively hands over the host, so avoid it or use a dedicated, isolated build tool.

## Quiz
### What does `docker run -p 8080:80 nginx` do?
- [ ] Maps container port 8080 to host port 80
- [x] Maps host port 8080 to container port 80
- [ ] Runs nginx on both ports inside the container
- [ ] Limits nginx to 80 connections on host 8080
> The left number is the host port and the right number is the container port.

### Two containers on the default bridge cannot reach each other by name. What is the best fix?
- [ ] Use `--network host` for both
- [ ] Run both with `--privileged`
- [x] Put them on a user-defined bridge network (or use Compose)
- [ ] Publish a port for each and use the host IP in the code
> User-defined bridges provide built-in DNS so containers resolve each other by name, which the default bridge does not.

### Which Dockerfile order gives the best build-cache reuse for a Node app?
- [ ] `COPY . .` then `RUN npm ci`
- [x] `COPY package*.json ./`, `RUN npm ci`, then `COPY . .`
- [ ] `RUN npm ci` then `COPY package*.json ./`
- [ ] `CMD ["npm","ci"]` then `COPY . .`
> Dependencies change rarely, so installing them in a layer before the frequently edited source keeps that layer cached.

### What does `depends_on` guarantee in Compose by default?
- [ ] The dependency is healthy before the service starts
- [ ] The dependency has finished initialising its data
- [x] The dependency container is started first
- [ ] The service restarts whenever the dependency restarts
> It only orders container start; readiness needs a healthcheck with `condition: service_healthy`.

### You run `docker compose down -v` on a stack with a database volume. What happens?
- [ ] Only the containers are stopped
- [ ] Only unused images are removed
- [ ] Nothing, because `-v` means verbose
- [x] Containers, the network and the named volumes are deleted, so data is lost
> `-v` removes volumes declared in the Compose file, destroying persisted data.

### Why use a multi-stage build?
- [ ] It makes `docker build` run on several machines
- [x] The final image contains only what is needed to run, so it is smaller with fewer CVEs
- [ ] It lets one container run several processes
- [ ] It is required to push to a registry
> Earlier stages hold compilers and sources; only the last stage becomes the shipped image.

### Which instruction actually publishes a port to the host?
- [ ] `EXPOSE 3000` in the Dockerfile
- [ ] `ENV PORT=3000`
- [x] `-p 3000:3000` at `docker run` or `ports:` in Compose
- [ ] `WORKDIR /3000`
> `EXPOSE` is only documentation; publishing requires `-p` or `ports:`.

### A container exits with code 137 shortly after start under load. Most likely cause?
- [ ] The image tag is wrong
- [ ] The Dockerfile has no `USER`
- [x] It exceeded its memory limit and was OOM-killed
- [ ] The registry is unreachable
> Exit code 137 means SIGKILL (128 + 9), commonly from the kernel killing a process that exceeded its memory cgroup.

### What is the best way to give a build step a private token without leaving it in the image?
- [ ] `ARG TOKEN` and pass it with `--build-arg`
- [ ] `ENV TOKEN=...` in the Dockerfile
- [x] A BuildKit secret mount: `RUN --mount=type=secret,id=...` with `docker build --secret`
- [ ] `COPY .env /app/.env` then delete it in a later `RUN rm`
> Secret mounts are available only during that step and are not stored in any layer, whereas ARG, ENV and COPY persist in history even if deleted later.

### Which is true of a `scratch` final stage for a Go program?
- [ ] It includes a shell for debugging
- [x] It needs a statically linked binary, for example built with `CGO_ENABLED=0`
- [ ] It can run any Python script
- [ ] It automatically drops all capabilities
> `scratch` is empty, so a dynamically linked binary has no libc to load and fails with "not found".

### Why is `--privileged` considered dangerous?
- [ ] It makes the container slower
- [ ] It forces the container onto the host network only
- [x] It grants all capabilities and weakens isolation, risking host takeover
- [ ] It disables logging
> A privileged container can access host devices and bypass most isolation features, so compromise can lead to host compromise.

### Recall (Linux): a container is started by `docker run`. At the operating-system level, what is it?
- [ ] A full virtual machine with its own kernel
- [ ] A zip file of the application
- [x] An ordinary Linux process isolated with namespaces and limited with cgroups
- [ ] A special kind of disk partition
> Containers share the host kernel. Namespaces control what the process can see; cgroups control what it can use. This is why they start so fast.

### Recall (Networking): which pair is a correct way to describe a port mapping `-p 8080:80`?
- [x] Host port 8080 forwards to container port 80
- [ ] Container port 8080 forwards to host port 80
- [ ] Both containers use port 8080
- [ ] It opens port 80 on the internet
> The left number is the host side and the right number is the container side. Remember it as "outside:inside".

### Recall (Linux): a process ends with exit code 137. Which signal killed it?
- [ ] SIGTERM (15), a polite stop
- [ ] SIGINT (2), Ctrl+C
- [ ] SIGHUP (1), a closed terminal
- [x] SIGKILL (9), commonly from the out-of-memory killer
> Exit codes above 128 mean "killed by signal (code minus 128)". 137 is 128 + 9, which is SIGKILL.

### Recall (Linux): why does `docker stop` work best when your app is the container's PID 1 started in exec form?
- [ ] It makes the image smaller
- [ ] It lets the container use more CPU
- [ ] It stops Docker from writing logs
- [x] SIGTERM goes straight to your app so it can shut down cleanly
> Signals are delivered to PID 1. A shell wrapper may not pass them on, so the container waits and is force-killed after the timeout.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `docker run -d --name n -p H:C img` | Start a detached named container, publishing host port H to container port C |
| `docker ps -a` | List running and stopped containers |
| `docker logs -f n` | Follow a container's logs |
| `docker exec -it n sh` | Open a shell in a running container |
| `docker stop n` / `docker rm -f n` | Stop gracefully / force-remove a container |
| `docker build -t name:tag .` | Build an image from the Dockerfile in the current folder (the context) |
| `docker images` / `docker history img` | List images / show layer sizes |
| `docker tag src dst` | Add another name (alias) to the same image |
| `docker push` / `docker pull` | Upload to / download from a registry |
| `docker login` | Authenticate to a registry (use access tokens) |
| `docker inspect x` | Full JSON details (mounts, network, limits, state) |
| `docker system df` / `prune` | Show disk usage / remove unused data (careful with `-a`) |
| `docker volume create/ls/inspect/rm` | Manage named volumes |
| `docker network create/ls/inspect/rm` | Manage networks; user-defined ones give DNS |
| `-v name:/path` | Mount a named volume |
| `-v $(pwd):/path:ro` | Bind-mount a host folder, read-only |
| `-e K=V` / `--env-file f` | Pass environment variables |
| `--memory --cpus --pids-limit` | Resource limits (cgroups) |
| `--user --read-only --cap-drop=ALL` | Core hardening flags |
| `FROM / RUN / COPY / CMD / ENTRYPOINT` | Base image / build-time command / copy files / default args / fixed program |
| `USER` / `HEALTHCHECK` / `ARG` / `ENV` | Drop privileges / health probe / build-time var / runtime var |
| `COPY --from=stage` | Take files from an earlier build stage |
| `.dockerignore` | Exclude files from the build context |
| `docker compose up -d --build` | Build and start all services detached |
| `docker compose down` / `down -v` | Remove containers and network / also volumes (data loss) |
| `docker compose ps / logs / exec` | Status / logs / run a command in a service |
| `docker compose config` | Validate and print the resolved Compose file |
| `depends_on: condition: service_healthy` | Wait for a service healthcheck before starting |
| `trivy image --exit-code 1 --severity HIGH,CRITICAL img` | Scan an image and fail on serious CVEs |
| `docker scout quickview img` | Docker Scout vulnerability summary |
| Exit code 137 | Process killed with SIGKILL, often out-of-memory |

## Go deeper
- Docker Tutorial for Beginners (full DevOps course video) — containers vs VMs, layers, CMD/ENTRYPOINT, networking and a first Compose stack.
- Learn Docker with Node.js and Express (video course) — bind mounts, anonymous volumes, dev and prod Compose overrides, reverse proxy and Swarm basics.
- Docker full DevOps course (video, Ubuntu install and architecture) — daemon, containerd, runc, image naming, volumes, bridge internals.
- DevOps Zero to Hero series by Abhishek Veeramalla (Docker days 24 to 29: Django, multi-stage and distroless, networking, interview questions) — Dockerfile patterns, CMD vs ENTRYPOINT, network isolation, interview framing.
- DevSecOps Zero to Hero, Day 4 Securing Containers — non-root, multi-stage, distroless and `docker run` hardening flags.
- DevSecOps Mega Project, Day 4 Multi-stage Dockerfile — React on Nginx, Compose with MySQL, Trivy and a Jenkins Docker stage.
- TryHackMe container hardening and container vulnerabilities rooms (notes) — daemon exposure, cgroups, capabilities, seccomp, AppArmor, image review, Grype and Docker Scout.
- Docker official docs: https://docs.docker.com/
- Dockerfile reference: https://docs.docker.com/reference/dockerfile/
- Compose file reference: https://docs.docker.com/compose/
- Engine install for Ubuntu: https://docs.docker.com/engine/install/ubuntu/
- Trivy documentation: https://trivy.dev/
