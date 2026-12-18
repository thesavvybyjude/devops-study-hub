---
id: linux
title: Linux for DevOps
group: Foundations
order: 03
level: beginner → intermediate
time: 12h
summary: The Linux commands, permissions, services, networking and troubleshooting habits that every server, container and CI runner you will ever operate depends on.
clear: true
---
## Overview
Linux is the operating system underneath almost everything in DevOps. Cloud servers run it, Docker containers are Linux processes with fences around them, Kubernetes nodes run it, and CI runners (GitHub Actions, Jenkins agents) are Linux boxes that execute your commands. If you cannot move around a Linux shell, read its logs and explain why a service is down, every tool later in this course will feel like magic you cannot debug.

In the pipeline, Linux sits at the very bottom of the stack: Git holds the code, CI builds it on a Linux runner, Docker packages it using Linux kernel features, Terraform and Ansible create and configure Linux machines, and monitoring tools read Linux's own counters (CPU, memory, disk, network). Whatever you automate later, you first learn to do by hand here.

This lesson goes from your first commands to production habits: files and permissions, users and sudo, processes and signals, systemd services, networking, shell scripting, logs, cron, disk and memory triage, and a basic server hardening routine. You will work on your own Ubuntu machine (a VM or a spare partition is ideal for the risky labs; the loop-device labs are safe on the main system).

After this lesson you should be able to: log into a server over SSH with keys, create a safe non-root user, run an app as a systemd service that restarts itself, find why a disk is full or a box is slow, write a safe bash script, and lock down a fresh server with a firewall and key-only login.

**You will be able to:**
- Move around a server, find files and read logs without a graphical tool.
- Read a permission string such as `-rwxr-x---` and choose the least access that works.
- Run an app as a systemd service under its own user, and find out why it failed.
- Say whether a slow or full machine is short of disk, memory, CPU or network, and lock a fresh server down with key-only SSH and a firewall.

**Before you start:** Only a terminal and curiosity. It helps to have read [Introduction to DevOps](#intro) so you know why servers, pipelines and automation matter, but nothing else is assumed.

## Why it matters
**Before:** a developer ships an app by SSH-ing in as root, running it in a terminal tab with `node app.js`, opening port 22 and the app port to the whole internet, and fixing problems by rebooting. When the tab closes the app dies, nobody knows what changed, and a leaked password or a full disk takes the site down at 2 a.m.

**After:** the app runs under a dedicated low-privilege user as a systemd unit that restarts on failure and starts on boot. SSH accepts only keys, the firewall allows only 22, 80 and 443, secrets sit in a file only the service can read, logs rotate, and a short checklist (`uptime`, `df -h`, `ss -tlnp`, `journalctl`) finds most problems in minutes.

**Real-world example:** a small team's VPS suddenly returned errors. `df -h` showed 100% on `/`, and `du` showed the culprit: an unrotated container log of tens of gigabytes. The fix was `truncate` on that file, then log rotation settings so it could not recur. Without basic Linux disk triage, the team would have rebuilt the server and lost an afternoon (and the evidence).

## Diagram
```mermaid
flowchart LR
    U["You or a script"] --> SH["Shell bash"]
    SH --> CMD["Command: ls ps curl"]
    CMD --> SYS["System calls"]
    SYS --> K["Kernel"]
    K --> HW["CPU RAM Disk Network"]
    SD["systemd PID 1"] --> SVC["Services: sshd nginx app"]
    SVC --> SYS
    SVC --> JD["journald logs"]
    K --> PROC["/proc and /sys counters"]
    PROC --> TOOLS["top df ss free"]
    TOOLS --> U
    JD --> U
```

## Core concepts
### Kernel, shell and the filesystem tree
The kernel is the core of the OS. It manages processes, memory, devices and system calls (the doorway programs use to ask the kernel for things). The shell (bash) is just a program that reads your typed commands and starts other programs. Servers usually have no GUI, which keeps them light, so the shell is your only interface.

Everything hangs off a single tree starting at `/`. Learn the main branches: `/etc` (configuration), `/var/log` (logs), `/home` (user files), `/tmp` (scratch, cleared on reboot), `/usr/bin` (installed programs), `/opt` (third-party apps), `/proc` and `/sys` (live kernel information shown as files), `/dev` (devices), `/root` (root's home). Analogy: the tree is a building with fixed room names, so any engineer can walk into any server and find the boiler room.

<!-- simple: The kernel is the engine room that talks to the hardware. The shell is the window you type into to give the engine room orders. Everything on the machine hangs off one tree that starts at a single root, written /, like one big family tree with no separate drive letters. -->
<!-- deep: The kernel manages processes, memory, devices and file systems and exposes them through system calls. The shell (bash on Ubuntu) is an ordinary program that reads a line, finds the program you named by searching the directories in PATH, and starts it as a child process. There is one directory hierarchy: other disks are mounted at points inside it. /etc holds configuration, /var holds changing data such as logs, /home holds user files, and /proc and /sys are windows onto the kernel itself, not files on disk. -->

### Everything is a file, and paths
Devices, sockets and kernel counters appear as files, so the same tools (`cat`, `grep`) work on all of them. Example: `cat /proc/loadavg` shows load, `cat /proc/meminfo` shows memory.

Absolute paths start with `/` (`/etc/ssh/sshd_config`); relative paths start from where you are (`../logs`). `~` is your home. `.` is the current directory, `..` is the parent. Hidden files start with a dot (`.env`, `.ssh`), and `ls -a` shows them.

<!-- simple: In Linux, even a keyboard, a running process or a network socket can be read like a file. So a handful of tools (read, write, search, copy) work on almost everything. A path is the address of a file: an absolute path starts from / and always means the same place; a relative path starts from where you are standing. -->
<!-- deep: The file abstraction means programs read and write through file descriptors whether the target is a regular file, a pipe, a device node or a socket. Standard input, output and error are descriptors 0, 1 and 2, which is what makes redirection and pipes possible. Paths are resolved component by component; . is the current directory, .. its parent, and ~ is expanded by the shell, not the kernel. Hidden files are simply names that start with a dot. A symbolic link is a small file holding another path, whereas a hard link is a second name for the same data. -->

### Permissions and ownership
Every file has an owner, a group, and three permission sets: owner, group, others. Each set is a sum of read (4), write (2) and execute (1). So `7 = rwx`, `6 = rw-`, `5 = r-x`, `4 = r--`, `0 = ---`. `chmod 750 script.sh` means owner full, group read and execute, others nothing. For directories, `x` means "may enter", and `r` means "may list".

Linux refuses to run a new script until it has the execute bit; that is a security feature, not a bug. Use the minimum that works: `600` for secrets and private keys, `644` for normal files, `755` for programs and directories, `750` when only a group should use it. `chmod 777` is a demo shortcut, never a fix. Special bits to recognise: setuid (runs as the file's owner, a risk if misused), setgid on a directory (new files inherit the group, handy for shared project folders), and the sticky bit (`/tmp`: only the owner can delete their files).

<!-- simple: Each file has an owner, a group, and everyone else, and for each of those three there are three switches: read, write and execute. It is like a door with three keys held by different people. The skill is to give each person the smallest set of keys that lets the job get done. -->
<!-- deep: A mode is stored as nine permission bits plus special bits, shown as rwx triples for user, group and other, or as an octal number where r=4, w=2 and x=1, so 750 means rwx for the owner, r-x for the group and nothing for others. For directories, x means you may enter and traverse, and w lets you create or delete entries inside. The kernel checks the process's effective user and group IDs against the file's owner and group on every access. The umask removes bits from the default mode of new files, and setuid, setgid and sticky bits change who a program runs as, who owns new files in a directory, and who may delete files there. -->

### Users, groups and sudo
Root (UID 0) can do anything, so you avoid logging in as root. A normal user borrows root rights for one command with `sudo`. `sudo` runs a single command elevated and logs it; `su` switches to another user entirely. "Permission denied" while editing system files usually means "you forgot sudo".

Service accounts are users with no login shell that exist only to run one program, so a hacked app cannot touch anything else. Group membership grants access: adding a user to the `docker` group is effectively giving them root (Docker can mount the host filesystem), so do it knowingly. Always edit sudoers with `visudo`, which checks syntax before saving; a broken sudoers file can lock you out of root.

<!-- simple: Every program runs as some user, and that user decides what it may touch. Root is the all-powerful user. Instead of logging in as root, you borrow its power for a single command with sudo, and the machine writes down that you did. Service accounts are users with no password and no shell that exist only to run one program safely. -->
<!-- deep: Users are rows in /etc/passwd with a numeric UID; password hashes live in /etc/shadow, readable only by root. Group membership is read when a session starts, so after adding yourself to a group you must log in again. sudo checks /etc/sudoers and the files in /etc/sudoers.d, which you should edit only with visudo because a syntax error can lock out everyone. A rule can allow one exact command for one user, which is the least-privilege way to let a deploy account restart a single service. A system user with the nologin shell cannot start an interactive session. -->

### Processes, signals and jobs
A process is a running program with a PID. `ps aux` lists them, `top` or `htop` shows them live, `kill PID` sends signal 15 (SIGTERM, "please stop cleanly"), and `kill -9` sends SIGKILL (the kernel ends it instantly, no cleanup). Try SIGTERM first; SIGKILL can leave lock files and half-written data. Ctrl+C sends SIGINT.

A pipe `|` connects the output of one command to the input of the next: `ps aux | grep nginx | wc -l`. Redirection: `>` overwrite, `>>` append, `2>` errors only, `2>&1` errors into the same place as output, `/dev/null` is the bin. Foreground vs background: `command &` runs in the background, but it dies when your session ends unless it is a proper service. That is why we use systemd instead of a terminal tab.

<!-- simple: A process is a running program, and each one has a number called a PID. A signal is a short message sent to a process: SIGTERM means 'please finish and stop', SIGKILL means 'you are stopped now, no goodbyes'. Always try the polite one first so the program can save its work. -->
<!-- deep: A process is created by fork and exec, has a parent, and ends with an exit status that its parent can read. Signals are asynchronous notifications; SIGTERM (15) can be caught so the program can clean up, SIGKILL (9) and SIGSTOP cannot be caught. Exit codes above 128 mean death by signal, with the code minus 128 being the signal number. A shell job is a process group; Ctrl+C sends SIGINT to the foreground group, & runs a job in the background, and nohup or a service manager keeps a process alive after you log out. -->

### Text tools you use every day
`grep` filters lines, `awk '{print $2}'` picks a column, `sed 's/old/new/g'` substitutes text, `sort | uniq -c | sort -rn` counts and ranks, `cut`, `wc -l`, `head`, `tail -f` (follow a growing log), `find` (locate files by name, size, age), `xargs`. Chained, these answer real questions: "which IP hit my server most?" is `awk '{print $1}' access.log | sort | uniq -c | sort -rn | head`. Remember pipes only work with commands that read their input (grep, awk, wc), not ones that ignore it (`echo`).

<!-- simple: Linux tools are small and each does one thing: grep finds lines, sort puts them in order, uniq counts repeats, awk picks out columns. The pipe symbol connects them like a conveyor belt, so the output of one becomes the input of the next. Chain three or four and you can answer a real question from a huge log in seconds. -->
<!-- deep: Each tool reads standard input line by line and writes standard output, which is what makes the pipe | work: the kernel connects the write end of one process to the read end of the next, and both run at the same time. uniq only collapses adjacent duplicates, so you almost always sort first. grep uses basic regular expressions unless you add -E; awk splits each line into fields (default separator is whitespace) and can test conditions on them; sed -i edits in place, so -i.bak keeps a backup. Quote patterns so the shell does not expand them first. -->

### Package management and the Ubuntu way
On Ubuntu and Debian you use `apt`. `apt update` refreshes the package list, `apt install`, `apt remove`, `apt list --upgradable`. `dpkg -l` lists installed packages. (The RHEL family uses `dnf` or the older `yum`; the ideas match.) Keep servers patched: security updates are one of the cheapest defences, and `unattended-upgrades` can apply them automatically. Install from the distro repository or the vendor's signed repository, and be wary of `curl ... | sudo bash`: read what you are about to run first.

<!-- simple: A package manager is an app store for the command line. It knows where software comes from, checks that it is genuine, installs it with everything it needs, and can remove or update it cleanly. On Ubuntu that tool is apt. -->
<!-- deep: apt works from a local index of package lists downloaded from the repositories in /etc/apt, so apt update refreshes the index and apt upgrade installs newer versions of what you have. Packages are .deb files tracked by dpkg, with declared dependencies that apt resolves automatically. Repository metadata is signed and apt verifies the signature, which is why adding a third-party repository means trusting its key. Running a downloaded script straight into a root shell skips all of these checks, so read it first. -->

### systemd: services, units and boot
systemd is PID 1, the first process the kernel starts, and it starts everything else. A service is described by a unit file in `/etc/systemd/system/` with three sections: `[Unit]` (description and ordering), `[Service]` (how to run it, as which user, restart policy) and `[Install]` (when to start at boot). You control it with `systemctl start|stop|restart|status|enable|disable` and must run `systemctl daemon-reload` after editing a unit. `enable` means "start at boot"; `start` means "start now"; they are independent.

Why it beats a terminal tab: `Restart=on-failure` brings a crashed app back, boot ordering is declared, and all output goes to the journal. (Older notes mention SysV `init` scripts, runlevels and Upstart; they are history. Today on Ubuntu you use systemd, `systemctl` and `journalctl`.)

<!-- simple: systemd is the manager that starts your programs when the machine boots and keeps them running. You give it a short description file called a unit that says what to run, as which user, and what to do if it crashes. After that you control the service with systemctl, and you do not have to babysit it. -->
<!-- deep: systemd is PID 1. A unit file declares ExecStart, the user, ordering (After, Wants) and restart policy; WantedBy in the Install section decides which boot target pulls the service in when you run enable. After editing a unit you must run daemon-reload so systemd rereads it. Each service runs in its own cgroup, so systemd can stop every process it spawned. Sandboxing options such as NoNewPrivileges, ProtectSystem and PrivateTmp restrict what the service can do without any container. -->

### Logs: journald, /var/log and logrotate
Most services log to the journal: `journalctl -u nginx -f` follows one service, `--since "1 hour ago"` limits time, `-p err` shows errors only, `-b` is since boot. Classic text logs live in `/var/log` (`auth.log` for logins and sudo, `syslog`, `nginx/access.log`, `nginx/error.log`). The kernel ring buffer is `dmesg`, where you find OOM-killer messages and disk errors.

Logs grow forever unless rotated. `logrotate` (config in `/etc/logrotate.d/`) renames, compresses and deletes old logs; the journal has its own cap (`journalctl --vacuum-size=200M`). A full disk is very often an unrotated log. Containers have the same trap: Docker's default json-file driver has no size cap unless you set `max-size` and `max-file`.

<!-- simple: Logs are the black-box recorder of a server: a running diary of what happened and when. Some arrive in the journal that systemd keeps, others are plain text files in /var/log. Because a diary grows forever, log rotation closes old pages, compresses them and throws away the oldest so the disk never fills up. -->
<!-- deep: journald stores structured, indexed log entries from services and the kernel and is queried with journalctl, filtered by unit (-u), time (--since) or priority (-p). Traditional text logs under /var/log are written by the program itself or by rsyslog. logrotate runs from a timer, renames the current file, optionally compresses it and deletes old ones by count. copytruncate copies and empties the live file for programs that keep it open, at the cost of possibly losing lines written in between. -->

### Networking essentials
Know the ladder: link up, IP address, default gateway, DNS, route, remote port. Modern tools: `ip addr` and `ip route` (not `ifconfig` or `route`), `ss -tlnp` (not `netstat`), `ping`, `traceroute`, `dig` or `resolvectl` for DNS, `curl -v` for HTTP. An IP has up to 65,535 ports; a server listens on an `IP:port`.

Listen addresses matter for security: `127.0.0.1` means only this machine, a specific IP means one interface, and `0.0.0.0` means every interface (exposed). Name lookup order comes from `/etc/nsswitch.conf`: `/etc/hosts` first, then DNS. Linux does not forward packets between interfaces unless you enable IP forwarding. When something is unreachable, a `nmap`-style result helps: closed means nothing is listening; filtered means a firewall is silently dropping packets. A refused connection is fast; a timeout usually means a firewall or routing problem.

<!-- simple: When something cannot connect, work from the bottom up like checking a chain: is the cable or Wi-Fi link up, do I have an address, is there a route out, can I reach the internet by number, can I look up a name, does the service answer? The first broken link is the problem. -->
<!-- deep: The ladder follows the layers: link state (ip link), address (ip addr), routing (ip route and the default gateway), reachability by IP (ping 1.1.1.1), name resolution (resolvectl or dig), then the transport and application (nc for a TCP port, curl for HTTP and TLS). Testing by IP separates a routing problem from a DNS problem. ss lists listening sockets and the processes behind them. A service bound to 127.0.0.1 is reachable only from the same machine, which is a very common reason a port looks closed from outside. -->

### SSH: keys, config and tunnels
SSH is how you operate remote Linux safely. Key pairs replace passwords: the private key stays on your laptop (permission 600, passphrase set), the public key goes into `~/.ssh/authorized_keys` on the server. Prefer ed25519 keys. `~/.ssh/config` lets you name hosts and set users and keys. Use one key per person and never share team keys, so you can revoke one person cleanly.

Tunnels let you reach private services without opening ports: `ssh -L 5432:localhost:5432 user@server` forwards your local port to the server's loopback. Use `ProxyJump` (`ssh -J bastion target`) to hop through a bastion host instead of forwarding your agent. On first connect, SSH records the server's fingerprint in `known_hosts`; if it later warns "remote host identification has changed", the server was rebuilt or something is wrong, so verify before running `ssh-keygen -R host`.

<!-- simple: SSH is a locked, encrypted tunnel to another machine. A key pair is a padlock and its key: you put the padlock (public key) on the server and keep the key (private key) secret, so no password ever travels across the network. A tunnel lets you reach a private port on a server as if it were on your own laptop. -->
<!-- deep: An SSH key pair uses public-key cryptography: the server stores your public key in authorized_keys and challenges you to prove you hold the private one, which never leaves your machine. The first connection records the server's host key in known_hosts so a later change can be detected, and a changed key is a warning, not an annoyance to silence. ~/.ssh/config lets you name hosts and set user and key once. -L forwards a local port through the connection, and -J hops through a bastion host. Private keys must be mode 600 or ssh refuses them. -->

### Shell scripting you can trust
A script is a text file of commands. Start with `#!/usr/bin/env bash` (or `#!/bin/bash`) because `/bin/sh` on Ubuntu points to dash, and bash-only syntax can fail under it. Make it executable and run it. Variables are assigned with no spaces (`name="Jude"`), used as `"$name"` (always quote). Tests need spaces inside brackets: `[ "$n" -gt 5 ]`.

For safety add three lines: `set -e` (stop at the first failing command), `set -u` (error on unset variables), `set -o pipefail` (a pipeline fails if any stage fails; `set -e` alone only sees the last stage). Use `trap` to clean up temporary files on exit, but delete only specific files, never `rm -rf *`. Use `shellcheck` (free) to catch quoting and syntax mistakes. When a script grows past about 100 lines or needs real data structures, move it to Python.

<!-- simple: A script is a recipe of commands you saved so you can run it again. A trustworthy script stops at the first mistake instead of ploughing on, cleans up after itself, and tells whoever ran it clearly whether it worked. The line set -euo pipefail is its safety belt. -->
<!-- deep: set -e exits on a failing command, -u treats an unset variable as an error, and pipefail makes a pipeline fail if any stage fails, not just the last. trap EXIT runs cleanup whatever way the script ends. Variables should be quoted so spaces in values do not split into extra arguments. Inside [ ] the spaces are required because [ is a command and its arguments are separate words. The script's exit status (0 for success) is what cron, CI and other scripts read to decide what happened. -->

### Disk, memory and CPU: reading the machine
Load average is the number of processes running or waiting (including in uninterruptible I/O wait) averaged over 1, 5 and 15 minutes. Compare it with your core count (`nproc`): load 4 on 4 cores is fully busy, on 1 core it is a queue. Read the trend: `17, 0.1, 0.0` is a brand new spike; `2, 20, 15` is a spike that is ending.

In `top`, check `wa` (I/O wait) first. High `wa` means look at disk (or swapping); low `wa` with low `id` and high `us` means a CPU-hungry process. Memory: "free" being small is normal because Linux uses spare RAM as file cache. You have a problem only if "available" is low and swap is heavily used; then the OOM killer may start killing processes (`dmesg | grep -i "killed process"`). Disk: space (`df -h`) and inodes (`df -i`) are separate limits; millions of tiny files can exhaust inodes while space looks free. ext filesystems reserve about 5% for root, so a "100%" disk can still let root clean up.

<!-- simple: When a server is slow, ask which resource is the bottleneck: disk, memory, processor or the network. Think of a kitchen: too little counter space, too few cooks, or too slow a stove. Measure first, then fix the one that is actually short. -->
<!-- deep: df reports space per filesystem and df -i reports inodes, the file-count budget, which can run out while space remains. du walks directories to find what is big. In free, 'available' is the figure that matters because the kernel uses idle memory as cache and gives it back on demand. Load average counts runnable and waiting tasks, so compare it with the CPU count. In vmstat, nonzero si and so mean swapping, and a high wa means CPUs are waiting on I/O. dmesg shows when the out-of-memory killer ended a process. -->

### Hardening and least privilege
A fresh public server is scanned within minutes. The baseline: a non-root admin user with sudo, SSH keys only (`PasswordAuthentication no`, `PermitRootLogin no`), a default-deny firewall (`ufw`), `fail2ban` against brute force, automatic security updates, secrets in files with `600` permissions owned by the service user, services bound to localhost unless they must be public, and log rotation. Each control shrinks the blast radius if one thing fails. Order matters: put your key on the server and test a second login before you disable passwords, or you lock yourself out.

<!-- simple: Hardening means closing every door you do not need. Least privilege is the rule behind it: every person and program gets only the access it needs and nothing more. On a fresh server that means key-only login, no direct root login, a firewall that blocks everything except what you chose, and automatic security updates. -->
<!-- deep: Each measure removes a specific attack path: disabling password authentication ends brute-force guessing, PermitRootLogin no forces an audit trail through a named account, a default-deny firewall shrinks the set of reachable services, fail2ban bans addresses with repeated failures, and unattended-upgrades closes known holes quickly. Order matters: allow SSH in the firewall before enabling it and keep an existing session open while testing sshd changes, or a single mistake locks you out. Test the config with sshd -t before reloading. -->

## Commands and examples
### Orient yourself on a new box
First commands on an unknown server.
```bash
whoami; hostname; uname -a        # who am I, which machine, kernel and arch
cat /etc/os-release               # distro and version
uptime                            # load average 1/5/15 min
nproc; free -h; df -h             # CPU count, memory, disk usage
ip -br addr                       # interfaces and IPs, brief
ss -tlnp                          # listening TCP ports and their processes (needs sudo for names)
```

**Predict first.** You run `nproc; free -h; df -h` on a fresh server. In what order do the three outputs appear, and does the second command wait for the first to succeed? <details><summary>Check your prediction</summary>They appear in the order written, CPU count first, then memory, then disk. A semicolon runs each command in turn regardless of whether the previous one succeeded. With <code>&amp;&amp;</code> the next would run only after success.</details>

**Trace it.**
1. <code>whoami</code>, <code>hostname</code> and <code>uname -a</code> say who you are, which machine this is, and the kernel version.
2. <code>/etc/os-release</code> names the distribution and version.
3. <code>uptime</code> shows how long it has been up and the load average.
4. <code>nproc</code>, <code>free</code> and <code>df</code> give CPUs, memory and disk; <code>ip</code> and <code>ss</code> show addresses and listening ports.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
whoami; ___; uname -a
cat /etc/___
ss -___lnp
```
<details><summary>Check the blanks</summary><code>hostname</code>, <code>os-release</code>, <code>t</code></details>

### Navigate, copy and find files
Daily file handling.
```bash
pwd                               # where am I
ls -lah                           # long, human sizes, include hidden
mkdir -p ~/lab/app/logs           # create nested dirs in one go
cp -r ~/lab/app ~/lab/app.bak     # copy a directory recursively
mv old.txt new.txt                # rename (mv is also rename)
find /var/log -name "*.log" -size +50M   # big logs
find . -type f -mtime -1          # files modified in the last day
```

**Predict first.** You run `find . -type f -mtime -1` in a project folder. Which files does it list? <details><summary>Check your prediction</summary>Regular files (not directories) under the current folder whose content was modified within the last 24 hours. <code>-mtime -1</code> means less than one day ago.</details>

**Trace it.**
1. <code>pwd</code> prints where you are.
2. <code>mkdir -p</code> creates every missing folder in the path in one go.
3. <code>cp -r</code> copies a directory and everything inside it; <code>mv</code> renames or moves.
4. <code>find</code> walks the tree and tests each entry against the conditions you give it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mkdir ___ ~/lab/app/logs
cp ___ ~/lab/app ~/lab/app.bak
find /var/log -name "*.log" -size ___50M
```
<details><summary>Check the blanks</summary><code>-p</code>, <code>-r</code>, <code>+</code></details>

### Read and search text
Logs and configs are text, so these are your microscope.
```bash
less /var/log/syslog              # scroll a file; / searches, q quits
tail -n 100 /var/log/auth.log     # last 100 lines
tail -f /var/log/nginx/access.log # follow new lines live (Ctrl+C to stop)
grep -i "error" app.log           # case-insensitive match
grep -rn "PasswordAuth" /etc/ssh  # search recursively, show line numbers
grep -v "^#" /etc/ssh/sshd_config | grep -v "^$"   # config without comments or blanks
```

**Predict first.** What does `grep -v "^#" sshd_config | grep -v "^$"` show? <details><summary>Check your prediction</summary>The config file without comment lines (those starting with <code>#</code>) and without empty lines, so you see only the active settings.</details>

**Trace it.**
1. The first <code>grep -v "^#"</code> drops every line that begins with #.
2. Its output flows through the pipe into the second <code>grep</code>.
3. <code>"^$"</code> matches an empty line, and <code>-v</code> removes those.
4. What is left is the real configuration.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
grep ___ "^#" sshd_config | grep -v "___"
```
<details><summary>Check the blanks</summary><code>-v</code> and <code>^$</code></details>

### Count and rank with pipes
Answer questions from a log in one line.
```bash
# Top 5 client IPs in an nginx access log (first column is the IP)
awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -5
# Count HTTP 5xx responses (status is field 9 in the combined format)
awk '$9 ~ /^5/' /var/log/nginx/access.log | wc -l
# Replace text in place, keeping a backup copy first
sed -i.bak 's/localhost/db.internal/g' app.conf
```

**Predict first.** In `awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -5`, what goes wrong if you remove the first `sort`? <details><summary>Check your prediction</summary>Duplicates are no longer next to each other, and <code>uniq -c</code> only counts adjacent identical lines, so the counts would be wrong and mostly 1.</details>

**Trace it.**
1. <code>awk</code> prints the first column of each line (the client IP).
2. The first <code>sort</code> puts equal IPs next to each other.
3. <code>uniq -c</code> collapses neighbours and prefixes a count.
4. <code>sort -rn | head -5</code> ranks counts high to low and keeps the top five.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
awk '{print $___}' access.log | sort | ___ -c | sort -rn | head -5
```
<details><summary>Check the blanks</summary><code>1</code> and <code>uniq</code></details>

### Permissions, ownership and umask
Lock down files to the minimum.
```bash
ls -l script.sh                   # -rw-r--r-- owner group ... name
chmod u+x script.sh               # add execute for the owner only
chmod 750 script.sh               # rwx owner, r-x group, nothing for others
chmod 600 ~/.ssh/id_ed25519 .env  # private files: owner read/write only
sudo chown -R appuser:appgroup /opt/app   # change owner and group recursively
sudo chmod g+s /srv/shared        # setgid dir: new files inherit the group
umask                             # default mask (0022 typical) subtracted from new files
```

**Predict first.** After `chmod 750 script.sh`, who can run the script, and who cannot even read it? <details><summary>Check your prediction</summary>The owner can read, write and run it; the group can read and run it; everyone else has no access at all (neither read nor run). 7 = rwx, 5 = r-x, 0 = no access.</details>

**Trace it.**
1. <code>ls -l</code> shows the nine permission characters, then owner and group.
2. <code>chmod u+x</code> adds execute for the owner only.
3. <code>chmod 750</code> sets rwx for owner, r-x for group, nothing for others; <code>600</code> keeps private files owner-only.
4. <code>chown</code> changes owner and group; <code>umask</code> shows the default bits taken away from new files.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
chmod ___ ~/.ssh/id_ed25519
chmod 750 script.sh   # owner ___, group r-x, others none
```
<details><summary>Check the blanks</summary><code>600</code> and <code>rwx</code></details>

### Users, groups and sudo
Create people and service accounts safely.
```bash
sudo adduser deploy                              # interactive: creates user and home
sudo usermod -aG sudo deploy                     # -a means append; without it groups are replaced
sudo useradd --system --no-create-home --shell /usr/sbin/nologin myapp   # service account
id deploy                                        # UID, GID and groups
sudo visudo -f /etc/sudoers.d/deploy-restart     # edit safely with syntax check
# example line to put in that file: allow one command only
#   deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart myapp
sudo -l -U deploy                                # what may this user run?
```

**Predict first.** What does the `-a` in `usermod -aG sudo deploy` protect you from? <details><summary>Check your prediction</summary>Without <code>-a</code> (append), <code>-G</code> replaces the user's whole list of supplementary groups with just <code>sudo</code>, silently dropping their other group memberships.</details>

**Trace it.**
1. <code>adduser</code> creates a login user with a home folder.
2. <code>usermod -aG</code> appends the user to a group.
3. <code>useradd --system ... --shell /usr/sbin/nologin</code> makes a service account that cannot log in.
4. A sudoers rule can allow exactly one command; <code>sudo -l -U</code> lists what a user may run.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo usermod ___ sudo deploy
sudo useradd --___ --no-create-home --shell /usr/sbin/nologin myapp
id deploy
```
<details><summary>Check the blanks</summary><code>-aG</code> and <code>system</code></details>

### Processes and signals
Find, inspect and stop processes.
```bash
ps aux --sort=-%cpu | head        # top CPU users
ps -ef | grep [n]ginx             # [n] trick stops grep matching itself
pgrep -a nginx                    # PIDs and command lines by name
top -b -n 1 | head -15            # one non-interactive snapshot, good for logs
kill PID                          # SIGTERM: ask nicely
kill -9 PID                       # SIGKILL: last resort
sudo lsof -i :8080                # which process owns port 8080
sudo lsof +L1                     # deleted files still held open (disk full mystery)
```

**Predict first.** You run `kill 4321` and the process does not stop. What do you try next, and why not `kill -9` straight away? <details><summary>Check your prediction</summary>First check it is still running and wait a moment (it may be cleaning up). If it ignores the polite SIGTERM, escalate to <code>kill -9</code>. <code>-9</code> gives the process no chance to save data or release locks, so it is the last resort.</details>

**Trace it.**
1. <code>ps aux --sort=-%cpu</code> lists processes with the heaviest CPU users first.
2. <code>pgrep -a</code> finds PIDs by name; the <code>[n]ginx</code> trick stops grep from matching itself.
3. <code>kill PID</code> sends SIGTERM (15), the polite request; <code>kill -9</code> sends SIGKILL.
4. <code>lsof -i :8080</code> shows which process owns a port.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ps ___ --sort=-%cpu | head
kill ___ 4321    # SIGKILL, last resort
sudo lsof -i :___
```
<details><summary>Check the blanks</summary><code>aux</code>, <code>-9</code>, a port number such as <code>8080</code></details>

### A systemd service for your app
Run a program as a managed, auto-restarting service under its own user.
```ini
# /etc/systemd/system/myapp.service
[Unit]
Description=My demo app
After=network-online.target           # start after networking is up
Wants=network-online.target

[Service]
User=myapp                            # never run as root
WorkingDirectory=/opt/myapp
EnvironmentFile=/etc/myapp.env        # secrets here, chmod 600, not in the unit
ExecStart=/usr/bin/python3 -m http.server 8080 --bind 127.0.0.1
Restart=on-failure                    # restart if it crashes
RestartSec=3
NoNewPrivileges=true                  # hardening: cannot gain privileges
ProtectSystem=strict                  # filesystem read-only except allowed paths
PrivateTmp=true                       # private /tmp

[Install]
WantedBy=multi-user.target            # start at boot
```

**Predict first.** In the unit file, what happens if the app crashes with `Restart=on-failure` and `RestartSec=3`? <details><summary>Check your prediction</summary>systemd waits three seconds and starts it again. If the app exits cleanly with status 0, <code>on-failure</code> does not restart it.</details>

**Trace it.**
1. <code>User=myapp</code> makes the service run as a non-root account.
2. <code>ExecStart</code> is the exact command to run.
3. <code>Restart=on-failure</code> and <code>RestartSec=3</code> add the self-healing behaviour.
4. <code>WantedBy=multi-user.target</code> makes <code>enable</code> start it at boot.

**Rebuild it.** Fill in the blanks (`___`), then check.
```ini
[Service]
User=___
ExecStart=/usr/bin/python3 -m http.server 8080 --bind 127.0.0.1
Restart=___

[Install]
WantedBy=___.target
```
<details><summary>Check the blanks</summary><code>myapp</code>, <code>on-failure</code>, <code>multi-user</code></details>

### Control and debug services
The everyday systemctl and journalctl loop.
```bash
sudo systemctl daemon-reload          # required after editing a unit file
sudo systemctl enable --now myapp     # start now and at every boot
systemctl status myapp --no-pager     # state, PID, last log lines
sudo systemctl restart myapp
journalctl -u myapp -f                # follow this service's logs
journalctl -u myapp --since "30 min ago" -p warning   # recent warnings and worse
systemctl list-units --failed         # anything broken on this box
systemd-analyze blame | head          # what slowed boot
```

**Predict first.** You edit `/etc/systemd/system/myapp.service` and run `systemctl restart myapp`. Why might your change not take effect? <details><summary>Check your prediction</summary>systemd keeps the old unit in memory until you run <code>sudo systemctl daemon-reload</code>. Reload first, then restart.</details>

**Trace it.**
1. <code>daemon-reload</code> makes systemd re-read unit files.
2. <code>enable --now</code> starts the service immediately and at every boot.
3. <code>status</code> shows state and the last log lines; <code>journalctl -u myapp -f</code> follows its logs.
4. <code>list-units --failed</code> lists everything that is broken.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo systemctl ___
sudo systemctl ___ --now myapp
journalctl -u myapp ___
```
<details><summary>Check the blanks</summary><code>daemon-reload</code>, <code>enable</code>, <code>-f</code></details>

### Disk triage
Find what fills a disk, and the inode and deleted-file traps.
```bash
df -h                                 # which filesystem is full
df -i                                 # inodes: full here with free space = too many tiny files
sudo du -xh / --max-depth=1 2>/dev/null | sort -rh | head   # -x stays on one filesystem
sudo du -sh /var/* | sort -rh | head  # drill into the big one
sudo journalctl --vacuum-size=200M    # shrink the journal
sudo truncate -s 0 /var/log/big.log   # empty a log in place, keeps the file open for the writer
docker system df                      # Docker's share (if installed)
```

**Predict first.** `df -h` shows 40% free, yet you cannot create a file. Which command do you run next and why? <details><summary>Check your prediction</summary><code>df -i</code>. The filesystem may have run out of inodes (the number of files it can hold) because of millions of tiny files, even though there is plenty of space.</details>

**Trace it.**
1. <code>df -h</code> shows which filesystem is full; <code>df -i</code> shows inode use.
2. <code>du -xh / --max-depth=1</code> lists the big top-level directories on one filesystem.
3. <code>du -sh /var/*</code> drills into the largest one.
4. <code>journalctl --vacuum-size</code> and <code>truncate -s 0</code> free space safely from logs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
df ___
sudo du -xh / --max-depth=1 2>/dev/null | sort ___ | head
sudo journalctl --vacuum-size=___
```
<details><summary>Check the blanks</summary><code>-i</code>, <code>-rh</code>, a size such as <code>200M</code></details>

### Memory and CPU triage
Decide if the box is CPU, memory or I/O bound.
```bash
uptime                                # compare load with nproc
free -h                               # read the "available" column, not "free"
vmstat 2 5                            # si/so = swapping; wa = I/O wait; r = run queue
sudo dmesg -T | grep -i "killed process"   # OOM killer evidence
ps aux --sort=-%mem | head            # biggest memory users
sudo apt install -y sysstat iotop     # history (sar) and per-process disk I/O
```

**Predict first.** `free -h` shows only 200 MB in the "free" column but 6 GB in "available". Is the machine in trouble? <details><summary>Check your prediction</summary>No. Linux uses idle memory as cache and gives it back when programs need it. The <code>available</code> column is the number that counts.</details>

**Trace it.**
1. <code>uptime</code> shows load; compare it with <code>nproc</code>.
2. <code>free -h</code>: read "available", not "free".
3. <code>vmstat 2 5</code> samples every two seconds; si/so means swapping and wa means waiting on disk.
4. <code>dmesg | grep -i "killed process"</code> proves the out-of-memory killer acted.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
free -h   # read the ___ column
vmstat ___ 5
sudo dmesg -T | grep -i "___ process"
```
<details><summary>Check the blanks</summary><code>available</code>, <code>2</code>, <code>killed</code></details>

### Network diagnosis ladder
Work from the bottom up, one layer at a time.
```bash
ip -br link                           # is the link UP
ip -br addr                           # do I have an IP
ip route                              # is there a default route via a gateway
ping -c 3 192.168.1.1                 # reach the gateway (use your gateway IP)
ping -c 3 1.1.1.1                     # internet by IP, no DNS involved
resolvectl query example.com          # DNS works?  (or: dig +short example.com)
curl -sv -o /dev/null https://example.com   # TLS and HTTP details
nc -zv server 5432                    # is a remote TCP port open?
```

**Predict first.** `ping 1.1.1.1` works but `curl https://example.com` says it cannot resolve the host. Which rung is broken? <details><summary>Check your prediction</summary>Name resolution (DNS). Routing and the internet connection are fine because the ping by IP worked, so check the resolver settings with <code>resolvectl</code> or <code>dig</code>.</details>

**Trace it.**
1. <code>ip link</code> and <code>ip addr</code> check the link and your address.
2. <code>ip route</code> checks there is a default gateway.
3. <code>ping</code> by IP tests reachability without DNS.
4. <code>resolvectl query</code>, then <code>curl</code> and <code>nc</code> test names, HTTP and a specific TCP port.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ip ___
ping -c 3 ___
resolvectl query example.com
nc -zv server ___
```
<details><summary>Check the blanks</summary><code>route</code>, <code>1.1.1.1</code>, a port such as <code>5432</code></details>

### SSH keys, config and tunnels
Passwordless, auditable access and safe reach to private ports.
```bash
ssh-keygen -t ed25519 -C "jude-laptop"          # set a passphrase when asked
ssh-copy-id -i ~/.ssh/id_ed25519.pub deploy@203.0.113.10   # install your public key
cat >> ~/.ssh/config <<'CFG'
Host prod
    HostName 203.0.113.10
    User deploy
    IdentityFile ~/.ssh/id_ed25519
CFG
ssh prod                                         # now just this
ssh -L 5432:localhost:5432 prod                  # tunnel: local 5432 -> server's localhost:5432
ssh -J bastion deploy@10.0.1.20                  # hop via a bastion (ProxyJump)
ssh-keygen -R 203.0.113.10                       # forget a changed host key (verify first!)
```

**Predict first.** After `ssh -L 5432:localhost:5432 prod`, you run `psql -h localhost -p 5432` on your laptop. Whose database do you reach? <details><summary>Check your prediction</summary>The one on the <code>prod</code> server. The tunnel carries your local port 5432 across SSH to port 5432 on the server's own localhost, so the database never has to be exposed publicly.</details>

**Trace it.**
1. <code>ssh-keygen -t ed25519</code> makes the key pair; <code>ssh-copy-id</code> installs the public half on the server.
2. A <code>Host prod</code> block in <code>~/.ssh/config</code> stores the address, user and key under one name.
3. <code>-L local:host:remote</code> forwards a local port through the connection.
4. <code>-J</code> hops through a bastion server.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ssh-keygen -t ___ -C "jude-laptop"
ssh -L ___:localhost:5432 prod
ssh -___ bastion deploy@10.0.1.20
```
<details><summary>Check the blanks</summary><code>ed25519</code>, <code>5432</code>, <code>J</code></details>

### Harden SSH
Key-only, no root login. Keep a second session open while testing.
```bash
# /etc/ssh/sshd_config.d/99-hardening.conf  (Ubuntu reads this directory)
sudo tee /etc/ssh/sshd_config.d/99-hardening.conf >/dev/null <<'CFG'
PasswordAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
MaxAuthTries 3
CFG
sudo sshd -t                          # syntax check: prints nothing if OK
sudo systemctl reload ssh             # service is "ssh" on Ubuntu ("sshd" on RHEL family)
# From ANOTHER terminal: ssh prod  -> must still work before you close the first one
```

**Predict first.** You set `PasswordAuthentication no` and reload SSH, then close your only terminal. What can go wrong? <details><summary>Check your prediction</summary>If your key was not working you can no longer log in at all. That is why you keep the first session open and test a second login from another terminal before closing anything.</details>

**Trace it.**
1. The drop-in file turns off password login and root login.
2. <code>sshd -t</code> checks the syntax and prints nothing if it is fine.
3. <code>systemctl reload ssh</code> applies the change without dropping existing sessions.
4. You test <code>ssh prod</code> from another terminal before closing the first.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
PasswordAuthentication ___
PermitRootLogin ___
sudo sshd ___
```
<details><summary>Check the blanks</summary><code>no</code>, <code>no</code>, <code>-t</code></details>

### Firewall and automatic updates
Default-deny inbound, patch automatically.
```bash
sudo ufw default deny incoming        # block everything inbound by default
sudo ufw default allow outgoing
sudo ufw allow OpenSSH                # allow SSH FIRST, or you will cut yourself off
sudo ufw allow 80/tcp && sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
sudo apt install -y fail2ban unattended-upgrades   # brute-force bans, security patches
sudo systemctl enable --now fail2ban
```

**Predict first.** Why does the example allow OpenSSH before running `ufw enable`? <details><summary>Check your prediction</summary>Once enabled with a default-deny rule, any port not allowed is blocked, including port 22. Without the SSH rule first, your own session would be cut off and you could not get back in.</details>

**Trace it.**
1. <code>default deny incoming</code> blocks all inbound traffic; <code>default allow outgoing</code> lets the server call out.
2. <code>allow OpenSSH</code> keeps your login path open.
3. <code>allow 80/tcp</code> and <code>443/tcp</code> open the web ports.
4. <code>enable</code> turns the rules on; fail2ban and unattended-upgrades add bans and patches.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ufw default ___ incoming
sudo ufw allow ___
sudo ufw enable
```
<details><summary>Check the blanks</summary><code>deny</code> and <code>OpenSSH</code></details>

### A safe bash script template
Strict mode, a header, cleanup on exit, and a real task (a health report).
```bash
#!/usr/bin/env bash
# Purpose: print a node health report
# Version: v1
set -euo pipefail                     # stop on error, unset var, or failed pipe stage
tmp="$(mktemp)"                       # temp file for scratch output
trap 'rm -f "$tmp"' EXIT              # always delete only our own temp file

echo "== Disk =="; df -h / | tee -a "$tmp"
echo "== Memory =="; free -h | tee -a "$tmp"
echo "== CPUs: $(nproc) | Load: $(cut -d' ' -f1-3 /proc/loadavg) =="
usage=$(df --output=pcent / | tail -1 | tr -dc '0-9')   # root disk usage as a number
if [ "$usage" -gt 80 ]; then          # spaces inside [ ] are mandatory
  echo "WARNING: root disk at ${usage}%" >&2
  exit 1                              # non-zero exit lets cron or CI notice
fi
```

**Predict first.** In the template, what does `trap 'rm -f "$tmp"' EXIT` do if the script stops half way because a command failed? <details><summary>Check your prediction</summary>It still runs. An <code>EXIT</code> trap fires however the script ends, so the temporary file is removed even after an error.</details>

**Trace it.**
1. <code>set -euo pipefail</code> makes errors stop the script.
2. <code>mktemp</code> makes a scratch file and <code>trap ... EXIT</code> promises to delete it.
3. The three <code>echo</code> lines print disk, memory and load; <code>usage</code> holds root disk use as a number.
4. If usage is above 80, the script prints a warning on stderr and exits with 1.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
#!/usr/bin/env bash
set -___ pipefail
tmp="$(mktemp)"
trap 'rm -f "$tmp"' ___
```
<details><summary>Check the blanks</summary><code>euo</code> and <code>EXIT</code></details>

### Loops, functions and arguments
Repeat work across hosts or files.
```bash
#!/usr/bin/env bash
set -euo pipefail
check_port() {                        # function: $1 = host, $2 = port
  nc -z -w 2 "$1" "$2" && echo "$1:$2 open" || echo "$1:$2 CLOSED"
}
for host in "$@"; do                  # loop over all script arguments
  check_port "$host" 22
done
# usage: ./check.sh server1 server2
```

**Predict first.** You run `./check.sh server1 server2`. What does `"$@"` contain, and how many times does the loop run? <details><summary>Check your prediction</summary><code>"$@"</code> expands to each argument as a separate word, so the loop runs twice, once for <code>server1</code> and once for <code>server2</code>.</details>

**Trace it.**
1. <code>check_port</code> is a function; <code>$1</code> and <code>$2</code> are its arguments.
2. <code>nc -z -w 2</code> tests the port with a 2-second timeout without sending data.
3. <code>&amp;&amp; ... || ...</code> prints "open" on success and "CLOSED" on failure.
4. The <code>for</code> loop calls it once per host given on the command line.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
for host in "___"; do
  check_port "$host" ___
done
```
<details><summary>Check the blanks</summary><code>$@</code> and <code>22</code></details>

### Scheduling with cron and systemd timers
Run a job every night; log its output.
```bash
crontab -e                            # edit your user's crontab
# m h dom mon dow  command   (this runs 02:30 every day)
# 30 2 * * * /home/deploy/backup.sh >> /home/deploy/backup.log 2>&1
crontab -l                            # list it
systemctl list-timers                 # systemd's modern alternative, with logs in the journal
```

**Predict first.** What time does `30 2 * * *` run, and which of the five fields is the minute? <details><summary>Check your prediction</summary>At 02:30 every day. The five fields are minute, hour, day of month, month and day of week, so the first field (30) is the minute.</details>

**Trace it.**
1. <code>crontab -e</code> edits your own schedule; <code>crontab -l</code> lists it.
2. The five time fields come first, then the command.
3. <code>&gt;&gt; file 2&gt;&amp;1</code> appends both normal output and errors to a log file.
4. <code>systemctl list-timers</code> shows the systemd alternative with logs in the journal.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
# every day at 02:30
___ ___ * * * /home/deploy/backup.sh >> /home/deploy/backup.log 2>&1
```
<details><summary>Check the blanks</summary><code>30</code> and <code>2</code></details>

### Log rotation for your own app
Stop your logs from filling the disk.
```bash
# /etc/logrotate.d/myapp
sudo tee /etc/logrotate.d/myapp >/dev/null <<'CFG'
/var/log/myapp/*.log {
    daily                 # rotate once a day
    rotate 14             # keep 14 old files
    compress              # gzip old ones
    missingok             # no error if the log is absent
    notifempty            # skip empty logs
    copytruncate          # for apps that keep the file open
}
CFG
sudo logrotate -d /etc/logrotate.d/myapp   # -d = dry run, prints what it would do
```

**Predict first.** What does `sudo logrotate -d` do, and why run it before trusting the config? <details><summary>Check your prediction</summary>It does a dry run: it prints what it would rotate and delete without changing any files, so you can catch a wrong path or option safely.</details>

**Trace it.**
1. The config file lists which logs to manage under <code>/etc/logrotate.d/</code>.
2. <code>daily</code> and <code>rotate 14</code> keep two weeks of history.
3. <code>compress</code> gzips old files; <code>copytruncate</code> suits apps that keep the file open.
4. <code>-d</code> previews the result.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
/var/log/myapp/*.log {
    ___
    rotate ___
    compress
}
sudo logrotate ___ /etc/logrotate.d/myapp
```
<details><summary>Check the blanks</summary><code>daily</code>, <code>14</code>, <code>-d</code></details>

### Archive, transfer and verify
Back up and copy files safely.
```bash
tar -czf app-$(date +%F).tar.gz /opt/myapp      # create compressed archive
tar -tzf app-2026-12-05.tar.gz | head           # list contents without extracting
rsync -avz --exclude node_modules ./app/ prod:/opt/app/   # sync, skipping heavy dirs
sha256sum app-*.tar.gz > SHA256SUMS             # checksum
sha256sum -c SHA256SUMS                         # verify it later
```

**Predict first.** You create a tarball, copy it to another server, and `sha256sum -c SHA256SUMS` prints `FAILED`. What does that tell you? <details><summary>Check your prediction</summary>The file on this machine is not byte-for-byte the same as when the checksum was made: it was corrupted in transfer, changed, or is not the same file.</details>

**Trace it.**
1. <code>tar -czf</code> creates a compressed archive; <code>-tzf</code> lists it without extracting.
2. <code>rsync -avz --exclude</code> copies only what changed and skips heavy folders.
3. <code>sha256sum</code> writes a fingerprint of each file.
4. <code>sha256sum -c</code> recomputes and compares, printing OK or FAILED.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
tar -___ app.tar.gz /opt/myapp
sha256sum app-*.tar.gz > SHA256SUMS
sha256sum ___ SHA256SUMS
```
<details><summary>Check the blanks</summary><code>czf</code> and <code>-c</code></details>

## Try it
### Lab 1: Navigate, search and set permissions
Goal: practise the core commands and the 4-2-1 permission math in a safe sandbox folder.
1. `mkdir -p ~/lab1/{app,logs,secrets} && cd ~/lab1`
2. Create a script: `printf '#!/usr/bin/env bash\necho "hello from $(whoami)"\n' > app/hello.sh`
3. Run `./app/hello.sh` and read the error. Then run `chmod 750 app/hello.sh` and run it again.
4. Create a fake secret: `echo "TOKEN=abc123" > secrets/.env && chmod 600 secrets/.env`
5. Make a log with 200 lines and search it: `seq 1 200 | sed 's/^/line /' > logs/app.log; grep -n "line 1[0-2]$" logs/app.log`
6. Find files you changed in the last 10 minutes: `find ~/lab1 -type f -mmin -10`
7. Rank the most common first character of the lines: `cut -c6 logs/app.log | sort | uniq -c | sort -rn | head -3`

**Verify:** `ls -l app/hello.sh secrets/.env` prints `-rwxr-x---` for the script and `-rw-------` for the secret, and `./app/hello.sh` prints `hello from <your username>`. Before step 3's `chmod`, the first run printed `Permission denied`.

### Lab 2: Write a safe health-check script with cron
Goal: build a strict-mode bash script that exits non-zero on trouble, then schedule it.
1. Copy the "safe bash script template" above into `~/health.sh`.
2. `chmod 750 ~/health.sh && ~/health.sh; echo "exit code: $?"`
3. Prove strict mode works: add a line `false | true` after `set -euo pipefail`, run it (it must stop with exit code 1 because of `pipefail`), then remove the line.
4. Lower the threshold to `-gt 1` temporarily and run it again to see the warning path and the exit code.
5. Restore the threshold to 80. Run `shellcheck ~/health.sh` (install with `sudo apt install -y shellcheck`) and fix anything it reports.
6. Schedule it: `crontab -e`, add `*/5 * * * * $HOME/health.sh >> $HOME/health.log 2>&1`.

**Verify:** `echo $?` right after a healthy run prints `0`; after the `-gt 1` test it prints `1` along with a `WARNING` line on screen. After about 5 minutes, `tail -n 5 ~/health.log` shows report lines, and `crontab -l` shows your entry.

### Lab 3: Disk-full and inode-full drills with loop devices
Goal: reproduce two classic outages safely on a disk image file and diagnose each one. Needs `sudo`; nothing touches your real disk.
1. Make a small disk: `fallocate -l 100M ~/d.img && mkfs.ext4 -F ~/d.img && sudo mkdir -p /mnt/t && sudo mount -o loop ~/d.img /mnt/t`
2. Fill the space: `sudo dd if=/dev/zero of=/mnt/t/big bs=1M count=200 status=none; df -h /mnt/t` (dd will report "No space left on device").
3. Find the culprit like you would in production: `sudo du -ah /mnt/t | sort -rh | head -3`. Then free it: `sudo rm /mnt/t/big`.
4. Unmount and rebuild with very few inodes: `sudo umount /mnt/t && mkfs.ext4 -F -N 100 ~/d.img && sudo mount -o loop ~/d.img /mnt/t`
5. Create tiny files until it breaks: `sudo bash -c 'for i in $(seq 1 300); do : > /mnt/t/f$i || break; done'` (you will see "No space left on device").
6. Compare the two views: `df -h /mnt/t` and `df -i /mnt/t`.
7. Clean up: `sudo umount /mnt/t && rm ~/d.img`.

**Verify:** after step 5, `df -h /mnt/t` shows plenty of free space (about 90 MB free) while `df -i /mnt/t` shows `IUse%` at `100%`. In step 2, `df -h` showed `Use%` near `100%` while `df -i` was low. You can now say which limit was hit from the symptoms.

### Lab 4: Take one app through the whole server pipeline
Goal: run a tiny web app as a hardened systemd service under its own user, behind a firewall, with logs and a health check; this is the same app you will containerise, build in CI and deploy in later lessons. Use an Ubuntu VM if you can.
1. Create the service account and app folder: `sudo useradd --system --no-create-home --shell /usr/sbin/nologin myapp && sudo mkdir -p /opt/myapp && echo '<h1>Hello DevOps Hub</h1>' | sudo tee /opt/myapp/index.html && sudo chown -R myapp:myapp /opt/myapp`
2. Create a secrets file only the service can read: `echo 'APP_ENV=lab' | sudo tee /etc/myapp.env && sudo chown root:myapp /etc/myapp.env && sudo chmod 640 /etc/myapp.env`
3. Create `/etc/systemd/system/myapp.service` using the unit from the "systemd service" example above (it serves `/opt/myapp` on `127.0.0.1:8080`).
4. `sudo systemctl daemon-reload && sudo systemctl enable --now myapp`
5. Prove the restart policy: `sudo systemctl kill -s SIGKILL myapp; sleep 5; systemctl is-active myapp`
6. Prove it runs as the low-privilege user: `ps -o user= -p $(systemctl show -p MainPID --value myapp)`
7. Set the firewall (allow SSH first): `sudo ufw allow OpenSSH && sudo ufw allow 80/tcp && sudo ufw enable`. Notice port 8080 is not opened because the app listens only on loopback.
8. Add your `health.sh` check from Lab 2 to cron, and append `curl -fsS http://127.0.0.1:8080/ >/dev/null || echo "app down" >&2` to it.
9. Reboot the VM with `sudo reboot` and check the app returned without you doing anything.

**Verify:** `curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8080/` prints `200`; `systemctl is-active myapp` prints `active` both after the SIGKILL test (about 5 seconds later) and after the reboot; the `ps` command prints `myapp`; `ss -tlnp | grep 8080` shows `127.0.0.1:8080`, not `0.0.0.0:8080`; `sudo ufw status` lists 22, 80 and 443 allowed (or just OpenSSH and 80) and no 8080 rule.

## Common mistakes
- **`Permission denied` when running `./script.sh`** — no execute bit → `chmod u+x script.sh` (or `bash script.sh`), and give the least permission that works, not 777.
- **Bash `if` throws `[: missing ]` or a syntax error** — missing spaces inside the brackets → write `[ "$n" -gt 5 ]`, with spaces and quotes, and run `shellcheck`.
- **Script works for you but breaks on a colleague's box or in CI** — shebang says `#!/bin/sh`, which is dash on Ubuntu, and the script uses bash-only syntax → use `#!/usr/bin/env bash`.
- **Script keeps going after an error, or a failure inside a pipe is ignored** — no strict mode, or `set -e` alone only checks the last stage of a pipeline → add `set -euo pipefail`.
- **A cleanup `trap` deleted far more than intended** — `rm -rf *` in a trap ran in the wrong directory → remove only specific files you created (`mktemp`), with full paths.
- **Locked out of the server after hardening SSH** — password login was disabled before your key was installed, or the firewall was enabled before allowing SSH → copy the key and test a second session first; run `ufw allow OpenSSH` before `ufw enable`; keep the provider's console as a fallback.
- **`remote host identification has changed` warning** — the server was rebuilt (or something is intercepting you) → confirm it is expected, then `ssh-keygen -R <host>`; never switch off host key checking permanently.
- **Disk shows 100% but `du` totals do not add up** — a deleted file is still held open by a running process, or a mount hides files beneath it → `sudo lsof +L1`, then restart that service; check `docker system df` and the journal size too.
- **"No space left on device" yet `df -h` shows free space** — inodes are exhausted by millions of tiny files → `df -i`, find the directory with the most files, and clean it.
- **Disk fills again a week after you cleaned it** — logs are not rotated (system, app or Docker json-file logs) → add `logrotate` rules, `--vacuum-size` for the journal, and `max-size`/`max-file` for Docker.
- **New service unit is ignored, or an edited one behaves as before** — forgot `systemctl daemon-reload` → reload, then restart and read `systemctl status` and `journalctl -u`.
- **Service works when you run it by hand but fails under systemd** — different user, working directory or environment (no PATH, no shell profile) → set `User=`, `WorkingDirectory=`, `EnvironmentFile=` and absolute paths in `ExecStart`.
- **`free -h` shows almost no free memory and you panic** — Linux uses spare RAM as file cache → read the `available` column; worry only when it is low and swap activity (`si`/`so` in `vmstat`) is high.
- **Rebooting "fixes" a problem that returns** — the reboot destroyed the evidence (logs in memory, process state, open files) → capture `top`, `dmesg`, `journalctl` and `ss` output first, and reboot as a last resort.
- **Sorted by `%CPU` in `top` shows several processes above 100%** — %CPU is per core, so a 4-core box can reach 400% → compare with `nproc` before judging.

## Security notes
- Do not work as root. Use a personal account with `sudo`, which leaves an audit trail in `/var/log/auth.log`. Disable direct root SSH login (`PermitRootLogin no`).
- Give each service its own system user with `nologin` as the shell, so a compromised app cannot read other apps' files. Use systemd sandboxing options (`NoNewPrivileges`, `ProtectSystem`, `PrivateTmp`) to cut its reach further.
- Keep secrets out of code, unit files and Git. Store them in a file such as `/etc/myapp.env` owned by root and readable only by the service group (`chmod 640`, or `600` if the service user owns it). Add `.env` to `.gitignore`, keep a blank `.env.example` in Git, and rotate anything that has leaked.
- Use SSH keys, ideally ed25519 with a passphrase, one key per person. Set `PasswordAuthentication no`, `MaxAuthTries 3`, and check config with `sshd -t` before reloading. Keep `ForwardAgent` off by default and use `ProxyJump` through a bastion instead; a root user on a jump host can abuse a forwarded agent.
- Make the firewall default-deny inbound (`ufw`). Open only 22 (ideally from your IP only), 80 and 443. Never expose databases, Redis or monitoring dashboards publicly; reach them through an SSH tunnel or a private network. Bind internal services to `127.0.0.1`.
- Patch regularly. Turn on `unattended-upgrades` for security updates and keep a baseline such as "critical patches applied within 30 days". Remove packages and services you do not use.
- Add `fail2ban` to ban repeated failed SSH logins, and read `auth.log` or `journalctl -u ssh` for unusual logins. For higher assurance, add auditd rules that watch changes to `/etc/passwd`, `/etc/shadow`, sudoers and SSH config.
- Treat `chmod 777`, world-writable scripts and `curl ... | sudo bash` as red flags. Membership of the `docker` group equals root on that host, so grant it sparingly.
- Edit `sudoers` only with `visudo`, and prefer narrow rules (one command for one user) in `/etc/sudoers.d/` over `ALL` and `NOPASSWD:ALL`.
- Protect against loss as well as intrusion: nightly backups with a retention period, an off-host copy, and a restore test. A backup you have never restored is a hope, not a backup.
- Do a "what changed" habit on shared servers: use version control for configs (or Ansible later) rather than editing live files by hand, so changes are reviewed and reversible.

## Interview questions
**Q:** What does the Linux kernel do?
**A:** It is the core of the OS and handles process management, memory management, device management and system calls. Programs and the shell talk to hardware only through the kernel.

**Q:** Explain `chmod 750 file`.
**A:** Each digit is read 4 + write 2 + execute 1. So the owner gets rwx (7), the group gets r-x (5), and others get nothing (0). It is a typical least-privilege setting for a script shared with one group.

**Q:** Hard link versus symbolic link?
**A:** A hard link is another name for the same inode, so the data survives if the original name is deleted and it cannot cross filesystems. A symlink is a small file holding a path, so it breaks if the target is removed.

**Q:** `sudo` versus `su`?
**A:** `sudo` runs a single command with elevated rights and logs it, based on rules in sudoers. `su` switches to another user's shell, which requires that user's password and is less auditable.

**Q:** Why should a script start with `#!/bin/bash` rather than `#!/bin/sh`?
**A:** On Ubuntu and Debian `/bin/sh` is dash, a smaller shell. Bash-only features such as arrays can fail there, so you name the interpreter explicitly.

**Q:** What do `set -e`, `set -u` and `set -o pipefail` do?
**A:** `-e` exits on the first failing command, `-u` errors on unset variables, and `pipefail` makes a pipeline fail if any stage fails. Without pipefail, `set -e` only looks at the last command in a pipe.

**Q:** SIGTERM versus SIGKILL?
**A:** SIGTERM (15) asks a process to stop and lets it clean up; it can be handled. SIGKILL (9) cannot be caught, so the kernel ends the process immediately, risking corrupt or half-written data. Try SIGTERM first.

**Q:** What is load average, and how do you interpret it?
**A:** It is the average number of processes running, waiting for CPU, or in uninterruptible I/O wait, over 1, 5 and 15 minutes. Compare it with the core count from `nproc` and look at the trend across the three numbers to see if a spike is starting or ending.

**Q:** The server is slow. Where do you start?
**A:** Check `uptime` and `top`, looking at `wa` first. High `wa` points to disk or swapping, so use `iostat`, `vmstat` and `free`; high `us` with low idle means find the heavy process with `ps aux --sort=-%cpu`. Check `dmesg` for OOM kills, and capture output before restarting anything.

**Q:** `df -h` shows 100% on `/`. How do you find and fix the cause?
**A:** Use `du -xh / --max-depth=1 | sort -rh` and drill down to the biggest directory (often `/var/log` or Docker data). If `du` does not add up, a deleted-but-open file is likely, so check `lsof +L1` and restart that service; then add rotation so it does not return.

**Q:** Disk shows free space but you get "No space left on device". Why?
**A:** The filesystem ran out of inodes, usually from huge numbers of tiny files. `df -i` confirms it, and the fix is to delete or consolidate the files (and for new filesystems, create more inodes at `mkfs` time).

**Q:** How do you make an application survive crashes and reboots?
**A:** Run it as a systemd service with `Restart=on-failure`, `WantedBy=multi-user.target`, and `systemctl enable`. A terminal tab or `nohup` gives neither supervision nor boot start.

**Q:** What is the difference between `systemctl start` and `systemctl enable`?
**A:** `start` runs the service now; `enable` makes it start at boot. They are independent, so `enable --now` does both.

**Q:** A website is unreachable from your laptop. How do you debug the network?
**A:** Go layer by layer: is the service listening (`ss -tlnp` on the server), then firewall rules (`ufw status`, cloud security group), then routing and DNS (`ip route`, `dig`), then test from outside with `curl -v` or `nc -zv`. A fast "connection refused" means nothing is listening; a timeout suggests a firewall or routing issue.

**Q:** What does `0.0.0.0` versus `127.0.0.1` mean as a listen address?
**A:** `127.0.0.1` is loopback, reachable only from the same machine. `0.0.0.0` means all network interfaces, so the service is reachable from outside (subject to the firewall). Binding databases to loopback is a safe default.

**Q:** You can SSH to a server but a colleague who joined later cannot. What do you check?
**A:** Their public key in `~/.ssh/authorized_keys` of the target user, permissions (`~/.ssh` 700, the file 600, home not group-writable), the `AllowUsers` setting, `journalctl -u ssh` for the exact refusal reason, and whether the firewall or security group allows their IP.

**Q:** How would you harden a brand new Ubuntu VPS?
**A:** Create a non-root sudo user and install your key, then disable password and root SSH login (testing in a second session). Enable `ufw` default-deny with 22/80/443, install `fail2ban` and `unattended-upgrades`, set up log rotation and backups, and run services under dedicated users.

**Q:** Why not just reboot when something strange happens?
**A:** A reboot destroys evidence such as process state, open files and in-memory logs, and the fault will likely return. Capture `top`, `dmesg`, `journalctl` and `ss` first, and reboot only as a last resort.

## Quiz
### What permissions does `chmod 640 file` give?
- [ ] Owner read only, group read and write, others execute
- [x] Owner read and write, group read only, others nothing
- [ ] Owner read, write and execute, group read, others nothing
- [ ] Everyone can read and write
> 6 is read plus write for the owner, 4 is read for the group, and 0 is no access for others.

### You edited `/etc/systemd/system/myapp.service` but the service behaves as before. What is the most likely missing step?
- [ ] `systemctl enable myapp`
- [ ] Rebooting the server
- [x] `systemctl daemon-reload` followed by a restart
- [ ] `chmod 777` on the unit file
> systemd caches unit files, so it must be told to re-read them with `daemon-reload` before a restart picks up changes.

### Which line makes a bash pipeline such as `bad_cmd | sort` fail the script when `bad_cmd` fails?
- [ ] `set -e`
- [ ] `set -x`
- [x] `set -o pipefail` (together with `set -e`)
- [ ] `trap "exit" ERR` only
> Without pipefail a pipeline's status is that of its last command, so a failure earlier in the pipe goes unnoticed.

### `df -h` shows 40% used, yet creating a file fails with "No space left on device". What do you check?
- [ ] `free -h`
- [x] `df -i`
- [ ] `uptime`
- [ ] `ss -tlnp`
> The filesystem can run out of inodes (file entries) even when plenty of block space remains.

### In `top`, the CPU line shows low idle and a high `wa`. What does that suggest?
- [ ] A CPU-bound process is the only cause
- [ ] The network is down
- [x] The system is waiting on disk I/O, possibly from swapping
- [ ] The kernel has crashed
> `wa` is the share of time the CPU waits for I/O to finish, so a high value points at disk (or memory pressure causing swap).

### A service's listening address is `0.0.0.0:5432`. What does that mean for security?
- [ ] Only local users can reach it
- [ ] It is encrypted automatically
- [x] It listens on every interface, so the firewall is the only barrier unless you rebind it to 127.0.0.1
- [ ] It is disabled
> `0.0.0.0` means all interfaces, so a database bound there is reachable from the network if the firewall allows it.

### What is the safest order when hardening SSH on a remote server?
- [ ] Disable password login, then copy your key
- [ ] Enable the firewall, then allow SSH
- [x] Install your key and allow SSH in the firewall, test a second login, then disable password login
- [ ] Disable root login and reboot at once
> Doing it out of order locks you out, so you always verify key login in a second session before closing the working one.

### Which command gives a clean, non-interactive way to see which process is listening on port 8080?
- [ ] `ps aux | grep 8080`
- [x] `sudo ss -tlnp | grep :8080`
- [ ] `ls /proc/8080`
- [ ] `df -h :8080`
> `ss -tlnp` lists listening TCP sockets with their owning processes, and it replaces the older `netstat`.

### Why is `kill -9` a last resort?
- [ ] It only works on root processes
- [ ] It is slower than `kill`
- [x] The process cannot clean up, so it may leave lock files or corrupt data
- [ ] It restarts the process
> SIGKILL cannot be caught or handled, whereas SIGTERM lets the program shut down cleanly.

### What is the right way to give a deploy user permission to restart just one service?
- [ ] Add them to the root group
- [ ] Set `NOPASSWD:ALL` in `/etc/sudoers`
- [x] A narrow rule in `/etc/sudoers.d/` created with `visudo -f`
- [ ] `chmod 777 /usr/bin/systemctl`
> A command-specific sudoers entry, syntax-checked by visudo, follows least privilege and keeps an audit trail.

### `free -h` shows only 200 MB "free" on a server with 16 GB, and swap is almost unused. What is the right conclusion?
- [ ] The server is out of memory and about to crash
- [ ] You must reboot to clear memory
- [x] Probably normal, since Linux uses spare RAM as cache; check the "available" column
- [ ] A memory leak has certainly occurred
> The page cache fills unused RAM and is released when applications need it, so low "free" alone is not a problem.

### Recall (Intro): what does "shift left" mean in DevSecOps?
- [x] Find and fix security problems earlier in the lifecycle, while code is being written
- [ ] Move servers to a different data centre
- [ ] Run security tests only after release
- [ ] Hand security to a separate team at the end
> The lifecycle runs left to right from plan to monitor. Shifting left means catching problems near plan and code, where they are cheapest to fix.

### Recall (Intro): which is one of the four key delivery metrics?
- [x] Deployment frequency
- [ ] Number of lines of code written
- [ ] Number of meetings held
- [ ] Size of the server rack
> The four are deployment frequency, lead time for changes, change failure rate and time to restore service.

### Recall (Intro): why is a blameless post-incident review used?
- [x] People can share what really happened, so the system gets fixed instead of someone hiding mistakes
- [ ] To avoid writing anything down
- [ ] To decide who to fire
- [ ] Because incidents are never caused by processes
> Blame makes people hide details. Looking at the system and the process finds causes that can actually be changed.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `pwd`, `ls -lah`, `cd -` | Where you are, list with hidden files and sizes, jump back |
| `cp -r`, `mv`, `rm -r`, `mkdir -p` | Copy, move or rename, delete directories, create nested dirs |
| `find / -name x -size +50M` | Locate files by name, size or age |
| `grep -rn "text" dir` | Search recursively with line numbers |
| `awk '{print $1}'` | Print a column from each line |
| `sed -i.bak 's/a/b/g' f` | Replace text in place and keep a backup |
| `sort \| uniq -c \| sort -rn` | Count and rank repeated lines |
| `tail -f file` | Follow a growing log |
| `chmod 750 f` | Set permissions (4 read, 2 write, 1 execute) |
| `chown user:group f` | Change owner and group |
| `sudo`, `visudo` | Run one command as root, edit sudoers with a syntax check |
| `adduser`, `usermod -aG` | Create a user, append to a group |
| `ps aux`, `pgrep -a`, `top`, `htop` | List and watch processes |
| `kill PID`, `kill -9 PID` | SIGTERM (clean) and SIGKILL (forced) |
| `systemctl status\|start\|stop\|restart\|enable` | Manage services |
| `systemctl daemon-reload` | Re-read unit files after edits |
| `journalctl -u svc -f` | Follow a service's logs |
| `dmesg -T` | Kernel messages, OOM kills, disk errors |
| `uptime`, `nproc` | Load average over 1/5/15 min, CPU count |
| `free -h`, `vmstat 2` | Memory ("available" column) and swap/I/O activity |
| `df -h`, `df -i` | Disk space and inodes |
| `du -xh / --max-depth=1 \| sort -rh` | Find what fills a filesystem |
| `lsof +L1` | Deleted files still held open |
| `ip -br addr`, `ip route` | Interfaces and routing table |
| `ss -tlnp` | Listening TCP ports and owners |
| `ping`, `traceroute`, `dig`, `curl -v` | Reachability, path, DNS, HTTP details |
| `ssh-keygen -t ed25519` | Create an SSH key pair |
| `ssh -L`, `ssh -J` | Tunnel to a private port, jump through a bastion |
| `ufw allow/enable/status` | Simple host firewall |
| `crontab -e`, `systemctl list-timers` | Schedule jobs |
| `set -euo pipefail`, `trap`, `shellcheck` | Safe scripts: strict mode, cleanup, linting |
| `tar -czf`, `rsync -avz`, `sha256sum` | Archive, sync and verify files |

## Go deeper
- DevOps Troubleshooting: Linux Server Best Practices (Kyle Rankin) — the symptom-to-cause method, load, disk, inode, network and DNS drills (use `ip`, `ss` and `systemd` in place of its older `ifconfig`, `netstat` and init scripts).
- DevOps Command Reference, Incident Playbook and Interview Prep (preview) — the causes, diagnose, resolve, prevent runbook template and a handy command list.
- DevOps Prerequisites course (Linux, networking and VirtualBox part) — sudo and users, systemd unit anatomy, VirtualBox NAT, host-only and bridged modes, listen addresses and ports.
- DevOps Zero to Hero: Linux and shell scripting videos (Days 6 and the Shell Scripting Zero2Hero parts 1 and 2) — first scripts, the shebang, permissions math, `set -e`, `pipefail` and `trap`.
- Securing DevOps (Julien Vehent) — SSH key practice, bastions and ProxyJump, agent-forwarding risks, auditd ideas.
- AXEL DevOps runbook (Jude's project) — a real fresh-VPS hardening routine: non-root user, ufw, fail2ban, unattended upgrades, swap, `chmod 600` env files, SSH tunnels.
- Ubuntu Server documentation — https://documentation.ubuntu.com/server/
- systemd manual pages — https://www.freedesktop.org/software/systemd/man/
- GNU Bash reference manual — https://www.gnu.org/software/bash/manual/
- OpenSSH manual pages — https://www.openssh.com/manual.html
- Linux man pages online — https://man7.org/linux/man-pages/
