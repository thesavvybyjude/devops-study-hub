---
id: containers-scratch
title: "Containers from Scratch: Namespaces, cgroups and Layers"
group: Containers
order: 10
level: intermediate
time: 12h
summary: Build a container by hand from kernel features, see what an image layer really is, wire a network by hand, and learn which programs start your container after docker run.
clear: true
---
## Overview
A container is not a small virtual machine. It is an ordinary Linux process that the kernel has put in a box: it sees its own process list, its own hostname, its own network and its own root folder, and it is allowed only a fixed amount of CPU, memory and process slots. Docker, containerd and Kubernetes are friendly tools that set that box up for you.

In this module you set the box up yourself with five kernel features: namespaces (what the process can see), `chroot` or `pivot_root` (which folder is its root), cgroups (how much it may use), `veth` pairs (its network cable) and overlayfs (how image layers stack). Then you look at the chain of programs that runs after `docker run`: the Docker daemon, containerd and runc.

Once you have built one by hand, every container failure becomes readable. An exit code 137 means the kernel killed the process for using too much memory. A container that cannot reach the internet has a broken veth or a missing NAT rule. A "permission denied" on a volume is a user ID mismatch. You will recognise the cause from the box instead of guessing.

Everything here runs on a Linux machine where you have `sudo`: a virtual machine, a WSL 2 Ubuntu, or a spare laptop. Use a throwaway machine for the network and cgroup labs, because you change kernel settings.

**You will be able to:**
- Explain a container as an ordinary process fenced by namespaces, cgroups, capabilities and a root filesystem.
- Build a tiny box by hand with unshare, chroot, cgroup files and a veth pair.
- Describe image layers and overlayfs, and the runtime chain from docker to runc.
- Map a container failure such as exit code 137 to the part of the box that caused it.

**Before you start:** You have used Docker ([Docker](#docker)) and the Linux shell ([Linux for DevOps](#linux)). You can start a container and read its logs.

## Why it matters
**Before:** a team runs a container with no memory limit. A memory leak grows until the whole node runs out of memory, and the kernel kills a random process, sometimes the database on the same machine. Nobody knows why because "the container looked fine".

**After:** the engineer knows a container's memory is a cgroup file. They set `--memory=512m`, the leaking container alone is killed with exit code 137 and a clear `OOMKilled` flag, and the node and the database stay up.

**Real-world example:** many "container escape" security reports are about the box having a gap, such as a shared kernel bug, a mounted Docker socket or too many capabilities. You can only reason about those if you know what the box is made of.

## Diagram
```mermaid
flowchart TD
    CLI[docker run] --> D[dockerd]
    D --> C[containerd]
    C --> S[containerd-shim]
    S --> R[runc]
    R --> NS[Namespaces: pid mnt net uts ipc user]
    R --> CG[cgroups: cpu memory pids]
    R --> FS[Root filesystem from image layers]
    NS --> P[Your process]
    CG --> P
    FS --> P
```
`runc` is the program that finally asks the kernel for the box. Everything above it is bookkeeping: pulling images, keeping state and talking to you.

## Core concepts
### A container is a process in a box
Run `sleep 300` in a container and look at the host with `ps`: you will see it as a normal process with a normal host PID. The "container" is the set of restrictions the kernel applies to it. There is no second kernel, which is why containers start in milliseconds and also why a kernel bug can affect every container on the host.

Three questions describe any box: what can the process see (namespaces), what may it use (cgroups) and what is its filesystem (the root folder). The rest of this module answers them one by one.

<!-- simple: A container is not a tiny computer. It is an ordinary process with blinders on and a fence around it. From the host it shows up in <code>ps</code> like any other program. -->
<!-- deep: A container is a normal host process with a restricted view (namespaces), restricted resources (cgroups), restricted powers (capabilities and seccomp) and its own root directory. There is no separate kernel and no 'container' object in Linux itself. -->

### Namespaces: what the process can see
A **namespace** gives a process its own private view of one kind of system resource. Linux has several: `pid` (process IDs), `mnt` (mounts), `net` (network devices and routes), `uts` (hostname), `ipc` (shared memory), `user` (user IDs) and `cgroup`. A process in a new `pid` namespace sees itself as PID 1 and cannot see the host's processes at all.

You create namespaces with the `unshare` command or the `clone` system call. See what a process belongs to with `ls -l /proc/<pid>/ns`: each entry is a namespace, and two processes sharing the same number share that view.

<!-- simple: A namespace gives a process its own private view of one thing, like a hotel guest who sees only their own room numbers. Inside, the process thinks it is PID 1 and sees only its own network cards. -->
<!-- deep: Namespaces exist for pid, mnt, net, uts (hostname), ipc, user and cgroup. <code>unshare</code> starts a command in new ones and <code>/proc/PID/ns</code> shows which a process belongs to. Two processes sharing a namespace id share that view. -->

### Root folder: chroot and pivot_root
`chroot` changes the folder a process treats as `/`. If you point it at a folder that holds a small Linux filesystem, the process cannot name any file outside it. That is the second half of the box: a private filesystem.

`chroot` alone is weak, because a root process inside can sometimes climb out. Real runtimes combine a new mount namespace with `pivot_root`, which swaps the root and drops the old one, so there is nothing left to climb back to. For learning, `chroot` is enough.

<!-- simple: chroot tells a process that a chosen folder is the whole world. It can only name files inside that folder. It is a start, but it is easy to escape without the other fences. -->
<!-- deep: <code>chroot</code> changes the root directory for a process. Real runtimes use <code>pivot_root</code> inside a new mount namespace so the old root is detached. chroot alone does not limit processes, networking or resources. -->

### cgroups: what the process may use
**Control groups** (cgroups) limit and count resources. The version 2 hierarchy lives in `/sys/fs/cgroup`. You make a folder, write limits into files such as `memory.max`, `cpu.max` and `pids.max`, and move a process in by writing its PID to `cgroup.procs`. The kernel enforces the limits: a process over `memory.max` is killed by the out-of-memory killer, and a process over its `cpu.max` is slowed down, not killed.

Docker flags are just these files: `--memory=256m` writes `memory.max`, `--cpus=0.5` writes `cpu.max` and `--pids-limit=100` writes `pids.max`. Kubernetes resource limits end up in the same place.

<!-- simple: cgroups are the meter and the fuse box. You write a limit into a file and the kernel enforces it, killing the process if it goes over its memory. -->
<!-- deep: cgroup v2 lives under <code>/sys/fs/cgroup</code>. You create a folder, write values to files such as <code>memory.max</code> and <code>cpu.max</code>, and add a PID to <code>cgroup.procs</code>. Exceeding memory.max triggers the OOM killer. -->

### Capabilities, seccomp and users
Root inside a container is not all-powerful on purpose. **Capabilities** split root's power into about forty pieces, and container runtimes drop most of them by default. **seccomp** is a filter that blocks dangerous system calls. A **user namespace** can map root inside to a harmless user outside, so a breakout lands as a nobody.

For a safe default, run as a non-root user, drop all capabilities and add back only what you need, and keep the default seccomp profile on. Never run `--privileged` outside a throwaway lab.

<!-- simple: Root in a container is root with most of its keys taken away. Capabilities are the keys, seccomp is the list of forbidden requests and a non-root user is the best default. -->
<!-- deep: Runtimes drop most of about forty capabilities and apply a seccomp syscall filter. User namespaces can map container root to an unprivileged host user. Running as a non-root user is stronger still. -->

### Images and layers: overlayfs
An image is a stack of read-only layers, each one a tarball of file changes, plus a small JSON file that lists them and the default command. When a container starts, the runtime mounts the layers with **overlayfs**: lower read-only layers and an upper writable layer on top. Reading a file finds it in the topmost layer that has it. Writing copies the file up into the writable layer first (copy-on-write). Deleting a file hides it with a marker called a whiteout.

This is why layers are shared between images, why deleting a big file in a later `RUN` does not shrink the image and why a container's own writes disappear when it is removed.

<!-- simple: An image is a stack of transparent sheets. The container gets a thin writable sheet on top, and writing a file only touches that sheet. -->
<!-- deep: An image is read-only layers (tarballs of changes) plus a JSON config. overlayfs merges lowerdirs and an upperdir into one merged view. Writing copies the file up to the upper layer (copy-on-write). Deleting adds a whiteout marker. -->

### Container networking by hand
A container's network is a **network namespace** plus a virtual cable. A `veth` pair is two linked virtual network cards: whatever goes into one comes out of the other. Put one end inside the container's namespace, plug the other into a **bridge** on the host (Docker's `docker0` is exactly that) and give each side an IP. The container reaches the internet through **NAT**: the host rewrites the source address with a masquerade rule, and sends replies back.

Port publishing (`-p 8080:80`) is one more NAT rule, a DNAT that sends traffic for host port 8080 to the container's IP and port 80.

<!-- simple: A veth pair is a virtual cable with a plug at each end. Put one plug in the container's network room and the other in the host's bridge, and they can talk. -->
<!-- deep: A container's network is a network namespace plus a veth pair, with one end moved into the namespace. Docker connects the host ends to a bridge, and NAT (masquerade) gives internet access. IP forwarding must be enabled. -->

### The runtime chain: dockerd, containerd and runc
After `docker run`, the CLI asks `dockerd`. The daemon asks `containerd` to manage the container. `containerd` starts a small `containerd-shim` process for it, and the shim calls `runc`. `runc` reads an **OCI bundle**, which is a folder with a `rootfs/` and a `config.json` describing namespaces, mounts, cgroup limits and the command, creates the box and starts your process. Then `runc` exits, and the shim stays as the parent so the container survives a daemon restart.

Kubernetes talks to `containerd` (or CRI-O) directly through the CRI, with no Docker daemon in between. That is why `docker ps` shows nothing on a modern Kubernetes node and you use `crictl ps` instead.

<!-- simple: docker run is a chain of delegations: the CLI asks the daemon, the daemon asks containerd, containerd uses a shim, and runc finally sets up the box and starts the process. -->
<!-- deep: The CLI talks to dockerd, which calls containerd, which starts a containerd-shim and runs runc. runc reads an OCI config, creates the namespaces and cgroups, starts the process and exits. The shim keeps the container's stdio and exit status. -->

### Reading a failure from the box
Most container failures map to one part of the box. Exit code 137 is SIGKILL, often the OOM killer, so check `docker inspect` for `OOMKilled` and the cgroup memory limit. Exit code 143 is SIGTERM, a clean stop. A process that cannot bind a port may be in a different network namespace than you think. "No space left on device" can be the overlay's disk or an inode shortage. A process that ignores `docker stop` is probably PID 1 without a signal handler, so use `--init`.

When you do not know which part, check them in order: namespaces (`ls -l /proc/<pid>/ns`), cgroup limits (`cat /sys/fs/cgroup/.../memory.max`), mounts (`findmnt`) and network (`nsenter -t <pid> -n ip a`).

<!-- simple: Most container failures point at one part of the box. A sudden exit 137 usually means memory, a network error points at the namespace or NAT, and a permission error at the user or capabilities. -->
<!-- deep: Exit 137 is SIGKILL, often the OOM killer (check <code>docker inspect</code> for OOMKilled). Exit 139 is a segmentation fault. A no-route error suggests missing forwarding or NAT. 'Operation not permitted' often means a dropped capability or seccomp rule. -->

## Commands and examples
Run these as a normal user with `sudo` on a disposable Linux machine. Where a step needs root, the command shows `sudo`.

### Make a new process tree and hostname
`unshare` runs a command in new namespaces. This gives you a shell that thinks it is PID 1 and has its own hostname.

```bash
sudo unshare --fork --pid --mount-proc --uts sh -c '
  hostname boxed
  echo "my hostname: $(hostname)"
  echo "my pid: $$"
  ps -e
'
hostname   # your real hostname is unchanged
```

**Predict first.** What PID does the shell report for itself after <code>unshare --pid</code>? <details><summary>Check your prediction</summary>PID 1 inside the new namespace, because it is the first process in a fresh PID namespace. Not run here: it needs root and kernel namespace support.</details>

**Trace it.**
1. Create new PID, mount and UTS namespaces.
2. Mount a fresh /proc.
3. Set a hostname.
4. Look at ps.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo unshare --fork --___ --mount-proc --uts bash
```
<details><summary>Check the blanks</summary><code>pid</code></details>

### Build a tiny root filesystem from an image
Docker can hand you a ready-made filesystem. `docker export` writes a container's files as a tar.

```bash
mkdir -p ~/box/rootfs && cd ~/box
docker create --name rootfs-src busybox:1.36
docker export rootfs-src | tar -x -C rootfs
docker rm rootfs-src
ls rootfs
```

**Predict first.** Why use <code>docker export</code> to build a root folder? <details><summary>Check your prediction</summary>It writes a container's files as a tar, which gives you a ready root filesystem to extract and use with chroot. Not run here: no Docker.</details>

**Trace it.**
1. Create a container without starting it.
2. Export its files.
3. Extract to rootfs.
4. Remove the container.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker create --name rootfs-src busybox:1.36
docker ___ rootfs-src | tar -C rootfs -xf -
```
<details><summary>Check the blanks</summary><code>export</code></details>

### Enter it with chroot and then a real box
First the weak version, then the combined box with its own PID, mount and hostname namespaces.

```bash
cd ~/box
sudo chroot rootfs /bin/sh -c 'ls /; cat /etc/os-release 2>/dev/null | head -1'

sudo unshare --fork --pid --mount --uts --ipc --net \
  chroot rootfs /bin/sh -c 'mount -t proc proc /proc; hostname boxed; ps; ip link 2>/dev/null || echo "no network, as expected"'
```

**Predict first.** What can a plain chroot shell still see that a full box hides? <details><summary>Check your prediction</summary>The host's processes, network and hostname, because chroot changes only the root folder. Adding PID, mount and UTS namespaces hides them. Not run here: it needs root.</details>

**Trace it.**
1. chroot into the folder.
2. List its files.
3. Add namespaces.
4. Compare ps output.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo chroot rootfs /bin/___
```
<details><summary>Check the blanks</summary><code>sh</code></details>

### Inspect the namespaces of a running container
Start a container and compare its namespace numbers with your shell's.

```bash
docker run -d --rm --name ns-demo busybox:1.36 sleep 300
PID=$(docker inspect -f '{{.State.Pid}}' ns-demo)
echo "host PID of the container: $PID"
sudo ls -l /proc/$PID/ns
ls -l /proc/$$/ns/pid        # a different number: different PID namespace
sudo nsenter -t "$PID" -n ip addr
docker stop ns-demo
```

**Predict first.** If your shell and the container share a namespace id, what does that mean? <details><summary>Check your prediction</summary>They share that view of the system. The container's pid, mnt and net namespace numbers should differ from your shell's. Not run here: no Docker.</details>

**Trace it.**
1. Start a container.
2. Find its host PID.
3. List /proc/PID/ns.
4. Compare with your shell.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ls -l /proc/$PID/___
```
<details><summary>Check the blanks</summary><code>ns</code></details>

### Limit memory and see the OOM kill
The kernel enforces the limit. This container asks for more memory than it is allowed and dies with 137.

```bash
docker run --rm --memory=64m --memory-swap=64m python:3.12-slim \
  python -c "x = bytearray(200 * 1024 * 1024); print('allocated')"
echo "exit code: $?"
```

**Predict first.** Which exit code do you expect and why? <details><summary>Check your prediction</summary>137, because the kernel kills a process that exceeds its memory limit (SIGKILL is 9, and 128 + 9 is 137). Not run here: no Docker.</details>

**Trace it.**
1. Set a 64 MB limit with no extra swap.
2. Allocate more than that.
3. The kernel kills it.
4. Check the exit code and OOMKilled.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run --rm --memory=64m --memory-swap=___ python:3 ...
```
<details><summary>Check the blanks</summary><code>64m</code></details>

### Write cgroup limits by hand (cgroup v2)
Check that you have cgroup v2 with `stat -fc %T /sys/fs/cgroup` (it prints `cgroup2fs`). Then make a group and limit a process.

```bash
stat -fc %T /sys/fs/cgroup
sudo sh -c '
  echo "+cpu +memory +pids" > /sys/fs/cgroup/cgroup.subtree_control
  mkdir -p /sys/fs/cgroup/lab
  echo 50000 100000 > /sys/fs/cgroup/lab/cpu.max      # 50% of one CPU
  echo 100M          > /sys/fs/cgroup/lab/memory.max
  echo 20            > /sys/fs/cgroup/lab/pids.max
  echo $$            > /sys/fs/cgroup/lab/cgroup.procs  # move this shell in
  cat /sys/fs/cgroup/lab/cgroup.procs
  timeout 5 sh -c "while :; do :; done" ; echo "busy loop was throttled to about half a CPU"
'
sudo rmdir /sys/fs/cgroup/lab 2>/dev/null || true
```

**Predict first.** Which file do you write to set the memory limit, and which to add a process? <details><summary>Check your prediction</summary><code>memory.max</code> sets the limit and <code>cgroup.procs</code> takes the PID. Not run here: it needs root and cgroup v2.</details>

**Trace it.**
1. Check for cgroup2fs.
2. Make a folder.
3. Write the limit.
4. Add the PID.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
stat -fc %T /sys/fs/cgroup
echo 50M | sudo tee /sys/fs/cgroup/demo/___
```
<details><summary>Check the blanks</summary><code>memory.max</code></details>

### Connect a namespace to the host with a veth pair
This is what Docker does for every container. The names are yours to pick.

```bash
sudo ip netns add box1
sudo ip link add veth-host type veth peer name veth-box
sudo ip link set veth-box netns box1
sudo ip addr add 10.200.0.1/24 dev veth-host
sudo ip link set veth-host up
sudo ip netns exec box1 ip addr add 10.200.0.2/24 dev veth-box
sudo ip netns exec box1 ip link set veth-box up
sudo ip netns exec box1 ip link set lo up
sudo ip netns exec box1 ping -c 2 10.200.0.1
```

**Predict first.** What does the veth pair connect? <details><summary>Check your prediction</summary>The host side and the namespace side, like two ends of a cable. Addresses on the same subnet let them ping. Not run here: it needs root.</details>

**Trace it.**
1. Create a namespace.
2. Create the veth pair.
3. Move one end into the namespace.
4. Assign addresses and bring both up.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ip link set veth-box netns ___
```
<details><summary>Check the blanks</summary><code>box1</code></details>

### Give it internet with NAT, then clean up
Turn on forwarding, add a default route inside the namespace and a masquerade rule on the host. Replace `eth0` with your real outgoing interface name (see `ip route get 1.1.1.1`).

```bash
sudo sysctl -w net.ipv4.ip_forward=1
sudo ip netns exec box1 ip route add default via 10.200.0.1
sudo iptables -t nat -A POSTROUTING -s 10.200.0.0/24 -o eth0 -j MASQUERADE
sudo ip netns exec box1 ping -c 2 1.1.1.1

sudo iptables -t nat -D POSTROUTING -s 10.200.0.0/24 -o eth0 -j MASQUERADE
sudo ip netns del box1
sudo ip link del veth-host 2>/dev/null || true
```

**Predict first.** Which two settings give the namespace internet access? <details><summary>Check your prediction</summary>IP forwarding on the host and a masquerade (NAT) rule, plus a default route inside the namespace. Not run here: it needs root and changes firewall rules.</details>

**Trace it.**
1. Enable forwarding.
2. Add a default route in the namespace.
3. Add a masquerade rule.
4. Test, then clean up.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo sysctl -w net.ipv4.___=1
```
<details><summary>Check the blanks</summary><code>ip_forward</code></details>

### Stack layers with overlayfs
Two read-only layers and one writable layer become one view. Writing a file only touches the upper layer.

```bash
mkdir -p ~/ovl/{lower1,lower2,upper,work,merged}
echo "from layer 1" > ~/ovl/lower1/a.txt
echo "from layer 2" > ~/ovl/lower2/b.txt
sudo mount -t overlay overlay \
  -o lowerdir=$HOME/ovl/lower2:$HOME/ovl/lower1,upperdir=$HOME/ovl/upper,workdir=$HOME/ovl/work \
  $HOME/ovl/merged
ls ~/ovl/merged
echo "changed" | sudo tee ~/ovl/merged/a.txt > /dev/null
cat ~/ovl/lower1/a.txt      # unchanged: the lower layer is read-only
cat ~/ovl/upper/a.txt       # the copy-up lives here
sudo rm ~/ovl/merged/b.txt
ls -l ~/ovl/upper           # a whiteout marker hides b.txt
sudo umount ~/ovl/merged
```

**Predict first.** Where does a file written in the merged view really go? <details><summary>Check your prediction</summary>Into the upper directory only; the lower layers stay unchanged. Not run here: mounting needs root.</details>

**Trace it.**
1. Create lower, upper, work and merged folders.
2. Mount overlay.
3. Write a file in merged.
4. Look at upper.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo mount -t overlay overlay -o lowerdir=lower2:lower1,upperdir=upper,workdir=work ___
```
<details><summary>Check the blanks</summary><code>merged</code></details>

### Look inside an image
An image is a tar of tars. `docker save` shows the layer list and the config.

```bash
docker pull busybox:1.36
docker save busybox:1.36 -o busybox.tar
mkdir -p busybox-img && tar -xf busybox.tar -C busybox-img
cat busybox-img/manifest.json
docker history busybox:1.36
docker inspect busybox:1.36 --format '{{json .RootFS.Layers}}'
```

**Predict first.** What is inside a saved image archive? <details><summary>Check your prediction</summary>A manifest, a config JSON and one tarball per layer. Not run here: no Docker.</details>

**Trace it.**
1. Pull the image.
2. Save it as a tar.
3. Extract.
4. Read the manifest.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ busybox:1.36 -o busybox.tar
```
<details><summary>Check the blanks</summary><code>save</code></details>

### Run a container with runc directly
This skips Docker completely. You need the `runc` binary and the `rootfs` folder from earlier.

```bash
cd ~/box
runc spec                                  # writes a default config.json
sed -i 's/"terminal": true/"terminal": false/; s#\["sh"\]#["sh","-c","echo hello from runc; hostname; ps"]#' config.json
sudo runc run demo1
```

**Predict first.** What does runc need to start a container? <details><summary>Check your prediction</summary>A root filesystem folder and a <code>config.json</code> that describes the process, namespaces and limits. <code>runc spec</code> writes a default one. Not run here: needs runc and root.</details>

**Trace it.**
1. Write a default spec.
2. Edit the command.
3. Run with a container name.
4. List containers.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
runc ___
sudo runc run demo
```
<details><summary>Check the blanks</summary><code>spec</code></details>

### See which program started your container
On a host running Docker, follow the parent chain from the container's process up to `containerd-shim`.

```bash
docker run -d --rm --name chain-demo busybox:1.36 sleep 300
PID=$(docker inspect -f '{{.State.Pid}}' chain-demo)
ps -o pid,ppid,cmd -p "$PID"
PPID_SHIM=$(ps -o ppid= -p "$PID" | tr -d ' ')
ps -o pid,ppid,cmd -p "$PPID_SHIM"
docker stop chain-demo
```

**Predict first.** Which program is the parent of the container's process? <details><summary>Check your prediction</summary><code>containerd-shim</code>, which was started by containerd. Not run here: it needs a Docker host.</details>

**Trace it.**
1. Start a container.
2. Find the host PID.
3. Walk up with ps.
4. Name the shim.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ps -o pid,ppid,cmd -p $(docker inspect -f '{{.State.___}}' chain-demo)
```
<details><summary>Check the blanks</summary><code>Pid</code></details>

## Try it
### Lab 1: Your own box
Goal: a shell that sees a separate process tree, hostname and filesystem.
1. Export a busybox filesystem as in the examples.
2. Start it with `unshare --fork --pid --mount --uts --ipc --net` and `chroot`.
3. Mount `/proc` inside, set a hostname and run `ps`.

**Verify:** `ps` inside shows only your shell and `ps` itself, `hostname` shows your new name inside while the host's is unchanged, and `ls /` shows the busybox folders, not your host's.

### Lab 2: A memory limit that bites
Goal: prove the kernel, not Docker, enforces the limit.
1. Run the Python allocation example with `--memory=64m`.
2. Run `docker inspect` on a stopped copy without `--rm` and read the `OOMKilled` field.
3. Run it again with `--memory=512m`.

**Verify:** the first run exits with 137 and `OOMKilled` is `true`; the second prints `allocated` and exits 0.

### Lab 3: Wire a network by hand
Goal: a namespace that can ping the host and reach the internet.
1. Create the namespace, the veth pair and the addresses.
2. Ping the host side from inside.
3. Add forwarding, the default route and the masquerade rule, then ping `1.1.1.1`.
4. Remove the rule and the namespace.

**Verify:** the internal ping works, the external ping works only while the masquerade rule exists, and `ip netns list` is empty at the end.

### Lab 4: Layers on purpose
Goal: show that a deleted file still costs space.
1. Build an image with `RUN dd if=/dev/zero of=/big bs=1M count=50` and a later `RUN rm /big`.
2. Run `docker history` on it and read the layer sizes.
3. Rewrite it so the file is created and removed in the same `RUN`.

**Verify:** the first image carries a 50 MB layer even though `/big` is gone, and the second does not.

## Common mistakes
- **Believing a container is a virtual machine** — you expect a separate kernel and miss that all containers share the host's → treat the kernel as shared and patch it like any server.
- **No memory or CPU limits** — one runaway container starves the node → set memory and CPU limits on every container you run in shared hosts.
- **Running as root with `--privileged`** — it removes most of the box → run as a non-root user, drop capabilities and avoid `--privileged`.
- **Mounting `/var/run/docker.sock` into a container** — whoever controls it controls the host → never mount it, or use a socket proxy with limited rights.
- **Deleting a file in a later layer to save space** — the earlier layer still holds it → create and remove it in the same `RUN`, or use a multi-stage build.
- **Forgetting `--init` or a signal handler** — the container ignores `docker stop` and is killed after ten seconds → run with `--init` or use an exec-form `CMD` that handles SIGTERM.
- **Assuming `chroot` is a security boundary** — a root process can break out of a plain chroot → use mount and user namespaces, and never put untrusted root code in a chroot.
- **Editing cgroup files on a production node** — you can freeze or kill other workloads → do the cgroup labs on a throwaway machine.

## Security notes
- **A container shares the host kernel** — a kernel exploit reaches every container, so keep the host kernel patched and consider gVisor or Kata Containers for untrusted code.
- **Drop capabilities and keep seccomp on** — `--cap-drop=ALL` plus only what you need removes most of the dangerous actions.
- **Use user namespaces or a non-root user** — so a breakout is not root on the host.
- **Make the root filesystem read-only** — `--read-only` with a `tmpfs` for temporary files stops attackers writing tools into the container.
- **Never expose the Docker socket or the Docker daemon on TCP without TLS** — either gives the caller root on the machine.

## Interview questions
**Q:** What is a container, technically?
**A:** A normal Linux process isolated by namespaces for what it sees, limited by cgroups for what it uses and given a private root filesystem, usually built from image layers.

**Q:** Which namespaces does a container use?
**A:** Typically `pid`, `mnt`, `net`, `uts` and `ipc`, and optionally `user` and `cgroup`. Each one gives a private view of one resource.

**Q:** What is the difference between a namespace and a cgroup?
**A:** A namespace controls what a process can see. A cgroup controls how much of a resource it can use, and also counts that use.

**Q:** What does exit code 137 mean?
**A:** The process got SIGKILL (128 plus 9). In a container it is often the OOM killer after the memory limit, which you confirm with `OOMKilled` in `docker inspect`.

**Q:** How do image layers work?
**A:** Each layer is a read-only set of file changes. The runtime stacks them with overlayfs and adds a writable layer on top, using copy-on-write for changes and whiteouts for deletions.

**Q:** Why is the image still big after you `rm` a large file in a later step?
**A:** The earlier layer still contains the file. A later layer only hides it. Create and delete in the same layer, or use a multi-stage build.

**Q:** What is the relationship between Docker, containerd and runc?
**A:** Docker's daemon handles the user-facing API and images, containerd manages container lifecycle and storage, and runc is the low-level runtime that creates the namespaces and cgroups and starts the process.

**Q:** How does a container reach the internet?
**A:** Through a veth pair to a bridge on the host and a NAT masquerade rule that rewrites the source address. Published ports use a DNAT rule in the other direction.

**Q:** Why is a container less isolated than a VM?
**A:** It shares the host kernel, so a kernel vulnerability or a mis-set capability can cross the boundary. A VM has its own kernel behind a hypervisor.

**Q:** How would you debug a container that cannot reach another service?
**A:** Enter its network namespace (`nsenter -t PID -n`) and check the address, the route, DNS and the firewall, then test each hop with `ping`, `ss` and `curl`.

**Q:** How would you debug a container that exits immediately with no logs?
**A:** Check the exit code and `docker inspect` for the command and entrypoint, then run the image with a shell entrypoint to try the command by hand. Most often the process is missing a file, lacks a permission or ends because it was never meant to run in the foreground.

**Q:** Why can a container's memory limit kill it even when the host has free memory?
**A:** The cgroup limit is enforced per container, so when the container's own usage crosses its limit the kernel's out-of-memory killer ends a process inside that cgroup. The host's free memory does not matter.

**Q:** What does an overlay filesystem give a container?
**A:** It stacks read-only image layers with one writable layer on top, so layers are shared between containers and changes go to the top layer. Deleting a file only hides it in the upper layer, which is why secrets copied into earlier layers stay in the image.

**Q:** Why is running a container as root risky even with namespaces?
**A:** Root inside a container is still uid 0 on the shared kernel unless user namespaces map it to an unprivileged user. A kernel or runtime bug, or an extra capability or mount, can turn that into host access, so I drop capabilities and run as a non-root user.

## Quiz
### What does a PID namespace change for a process?
- [ ] How much memory it can use
- [x] Which processes it can see, with its own PID numbering starting at 1
- [ ] Which files it can read
- [ ] Which network ports it can open
> A PID namespace gives a private view of the process table. Memory is a cgroup matter and files belong to the mount namespace.

### Which kernel feature limits how much memory a container may use?
- [ ] A user namespace
- [ ] seccomp
- [x] A cgroup
- [ ] chroot
> cgroups set and enforce limits such as `memory.max`. The other features control identity, system calls and the visible filesystem.

### A container exits with code 137 right after it grows its memory. What is the most likely cause?
- [ ] A clean shutdown with SIGTERM
- [x] The kernel killed it with SIGKILL for going over its memory limit
- [ ] A missing image layer
- [ ] A DNS failure
> 137 is 128 plus signal 9. With a memory limit and growing memory, the OOM killer is the usual cause.

### What is a veth pair used for in container networking?
- [ ] Encrypting traffic
- [x] A virtual cable with one end in the container's namespace and the other on the host or a bridge
- [ ] Limiting bandwidth
- [ ] Assigning user IDs
> Packets entering one end come out of the other, which connects the container namespace to the host network.

### Why can a deleted file still make an image large?
- [ ] Docker never deletes files
- [x] The layer that created the file is still part of the image, and a later layer only hides it
- [ ] The file is kept in the Docker cache only
- [ ] Compression is turned off
> Layers are append-only. Creating and deleting in the same `RUN` leaves nothing behind.

### What does runc do?
- [ ] It pulls images from a registry
- [ ] It schedules containers across machines
- [x] It reads an OCI bundle and creates the namespaces and cgroups for the container process
- [ ] It builds Dockerfiles
> runc is the low-level runtime. Pulling, scheduling and building are done by other tools.

### Which command shows which namespaces a process belongs to?
- [ ] `ps aux`
- [x] `ls -l /proc/<pid>/ns`
- [ ] `docker images`
- [ ] `df -h`
> Each entry in `/proc/<pid>/ns` is a link to a namespace, and a matching number means a shared view.

### Why is `--privileged` dangerous?
- [ ] It slows the container down
- [x] It gives nearly all capabilities and device access, removing most of the isolation
- [ ] It deletes the image
- [ ] It disables logging
> A privileged container can often act on the host almost as root, so it is only for throwaway labs.

### On a modern Kubernetes node, which tool replaces `docker ps` for listing containers?
- [ ] `ps -ef` only
- [x] `crictl ps`
- [ ] `kubectl exec`
- [ ] `systemctl list-units`
> Kubernetes talks to containerd through the CRI, so the node has no Docker daemon, and `crictl` is the CRI client.

### What does a port publish like `-p 8080:80` add to the host's network rules?
- [ ] A new veth pair
- [x] A DNAT rule that forwards traffic for host port 8080 to the container's IP on port 80
- [ ] A cgroup limit
- [ ] A user namespace
> Publishing a port is a NAT rule in the nat table, which is why it still works while the container's IP changes between runs only if the runtime updates the rule.

### Recall (Docker): what does a Dockerfile describe?
- [ ] How to run a cluster
- [x] How to build an image
- [ ] Network rules
- [ ] User accounts
> A Dockerfile lists the steps that build an image.

### Recall (Container Security): which feature limits how much memory a container may use?
- [x] cgroups
- [ ] namespaces
- [ ] seccomp
- [ ] AppArmor
> Cgroups meter resources; namespaces change what is visible.

### Recall (Linux for DevOps): which exit code convention means success?
- [ ] 1
- [ ] 137
- [x] 0
- [ ] 255
> Zero means success and 137 means the process was killed with SIGKILL.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `unshare --fork --pid --mount-proc` | Start a command in new PID and mount namespaces |
| `ls -l /proc/<pid>/ns` | Show the namespaces of a process |
| `nsenter -t <pid> -n ip a` | Run a command in another process's network namespace |
| `chroot DIR CMD` | Run a command with DIR as its root |
| `/sys/fs/cgroup/<group>/memory.max` | Memory limit file in cgroup v2 |
| `cpu.max` | CPU quota in the form `quota period` |
| `ip netns add NAME` | Create a network namespace |
| `ip link add A type veth peer name B` | Create a virtual cable |
| `iptables -t nat -L -n` | Show NAT rules, including published ports |
| `mount -t overlay overlay -o lowerdir=...` | Mount stacked layers |
| `docker inspect -f '{{.State.OOMKilled}}'` | Was the container killed for memory? |
| `runc spec` / `runc run NAME` | Make and run an OCI bundle |
| `crictl ps` | List containers on a Kubernetes node |

## Go deeper
- The Linux man pages: `man 7 namespaces`, `man 7 cgroups`, `man 2 unshare`, `man 8 ip-netns`.
- Linux kernel documentation on cgroup v2: https://docs.kernel.org/admin-guide/cgroup-v2.html — the full list of control files.
- Open Container Initiative runtime and image specifications: https://opencontainers.org/ — what a bundle and an image are.
- runc project: https://github.com/opencontainers/runc — its README shows a minimal bundle.
- Docker documentation, storage drivers: https://docs.docker.com/engine/storage/drivers/ — overlay2 in detail.
- [Docker & Compose](#docker) and [Container Security](#container-security) in this course.
