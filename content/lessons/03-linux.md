---
id: linux
title: Linux for DevOps
group: Foundations
order: 03
level: beginner → intermediate
time: 12h
summary: The Linux commands, permissions, services, networking and troubleshooting habits that every server, container and CI runner you will ever operate depends on.
---
## Overview
Linux is the operating system underneath almost everything in DevOps. Cloud servers run it, Docker containers are Linux processes with fences around them, Kubernetes nodes run it, and CI runners (GitHub Actions, Jenkins agents) are Linux boxes that execute your commands. If you cannot move around a Linux shell, read its logs and explain why a service is down, every tool later in this course will feel like magic you cannot debug.

In the pipeline, Linux sits at the very bottom of the stack: Git holds the code, CI builds it on a Linux runner, Docker packages it using Linux kernel features, Terraform and Ansible create and configure Linux machines, and monitoring tools read Linux's own counters (CPU, memory, disk, network). Whatever you automate later, you first learn to do by hand here.

This lesson goes from your first commands to production habits: files and permissions, users and sudo, processes and signals, systemd services, networking, shell scripting, logs, cron, disk and memory triage, and a basic server hardening routine. You will work on your own Ubuntu machine (a VM or a spare partition is ideal for the risky labs; the loop-device labs are safe on the main system).

After this lesson you should be able to: log into a server over SSH with keys, create a safe non-root user, run an app as a systemd service that restarts itself, find why a disk is full or a box is slow, write a safe bash script, and lock down a fresh server with a firewall and key-only login.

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

### Everything is a file, and paths
Devices, sockets and kernel counters appear as files, so the same tools (`cat`, `grep`) work on all of them. Example: `cat /proc/loadavg` shows load, `cat /proc/meminfo` shows memory.

Absolute paths start with `/` (`/etc/ssh/sshd_config`); relative paths start from where you are (`../logs`). `~` is your home. `.` is the current directory, `..` is the parent. Hidden files start with a dot (`.env`, `.ssh`), and `ls -a` shows them.

### Permissions and ownership
Every file has an owner, a group, and three permission sets: owner, group, others. Each set is a sum of read (4), write (2) and execute (1). So `7 = rwx`, `6 = rw-`, `5 = r-x`, `4 = r--`, `0 = ---`. `chmod 750 script.sh` means owner full, group read and execute, others nothing. For directories, `x` means "may enter", and `r` means "may list".

Linux refuses to run a new script until it has the execute bit; that is a security feature, not a bug. Use the minimum that works: `600` for secrets and private keys, `644` for normal files, `755` for programs and directories, `750` when only a group should use it. `chmod 777` is a demo shortcut, never a fix. Special bits to recognise: setuid (runs as the file's owner, a risk if misused), setgid on a directory (new files inherit the group, handy for shared project folders), and the sticky bit (`/tmp`: only the owner can delete their files).

### Users, groups and sudo
Root (UID 0) can do anything, so you avoid logging in as root. A normal user borrows root rights for one command with `sudo`. `sudo` runs a single command elevated and logs it; `su` switches to another user entirely. "Permission denied" while editing system files usually means "you forgot sudo".

Service accounts are users with no login shell that exist only to run one program, so a hacked app cannot touch anything else. Group membership grants access: adding a user to the `docker` group is effectively giving them root (Docker can mount the host filesystem), so do it knowingly. Always edit sudoers with `visudo`, which checks syntax before saving; a broken sudoers file can lock you out of root.

### Processes, signals and jobs
A process is a running program with a PID. `ps aux` lists them, `top` or `htop` shows them live, `kill PID` sends signal 15 (SIGTERM, "please stop cleanly"), and `kill -9` sends SIGKILL (the kernel ends it instantly, no cleanup). Try SIGTERM first; SIGKILL can leave lock files and half-written data. Ctrl+C sends SIGINT.

A pipe `|` connects the output of one command to the input of the next: `ps aux | grep nginx | wc -l`. Redirection: `>` overwrite, `>>` append, `2>` errors only, `2>&1` errors into the same place as output, `/dev/null` is the bin. Foreground vs background: `command &` runs in the background, but it dies when your session ends unless it is a proper service. That is why we use systemd instead of a terminal tab.

### Text tools you use every day
`grep` filters lines, `awk '{print $2}'` picks a column, `sed 's/old/new/g'` substitutes text, `sort | uniq -c | sort -rn` counts and ranks, `cut`, `wc -l`, `head`, `tail -f` (follow a growing log), `find` (locate files by name, size, age), `xargs`. Chained, these answer real questions: "which IP hit my server most?" is `awk '{print $1}' access.log | sort | uniq -c | sort -rn | head`. Remember pipes only work with commands that read their input (grep, awk, wc), not ones that ignore it (`echo`).

### Package management and the Ubuntu way
On Ubuntu and Debian you use `apt`. `apt update` refreshes the package list, `apt install`, `apt remove`, `apt list --upgradable`. `dpkg -l` lists installed packages. (The RHEL family uses `dnf` or the older `yum`; the ideas match.) Keep servers patched: security updates are one of the cheapest defences, and `unattended-upgrades` can apply them automatically. Install from the distro repository or the vendor's signed repository, and be wary of `curl ... | sudo bash`: read what you are about to run first.

### systemd: services, units and boot
systemd is PID 1, the first process the kernel starts, and it starts everything else. A service is described by a unit file in `/etc/systemd/system/` with three sections: `[Unit]` (description and ordering), `[Service]` (how to run it, as which user, restart policy) and `[Install]` (when to start at boot). You control it with `systemctl start|stop|restart|status|enable|disable` and must run `systemctl daemon-reload` after editing a unit. `enable` means "start at boot"; `start` means "start now"; they are independent.

Why it beats a terminal tab: `Restart=on-failure` brings a crashed app back, boot ordering is declared, and all output goes to the journal. (Older notes mention SysV `init` scripts, runlevels and Upstart; they are history. Today on Ubuntu you use systemd, `systemctl` and `journalctl`.)

### Logs: journald, /var/log and logrotate
Most services log to the journal: `journalctl -u nginx -f` follows one service, `--since "1 hour ago"` limits time, `-p err` shows errors only, `-b` is since boot. Classic text logs live in `/var/log` (`auth.log` for logins and sudo, `syslog`, `nginx/access.log`, `nginx/error.log`). The kernel ring buffer is `dmesg`, where you find OOM-killer messages and disk errors.

Logs grow forever unless rotated. `logrotate` (config in `/etc/logrotate.d/`) renames, compresses and deletes old logs; the journal has its own cap (`journalctl --vacuum-size=200M`). A full disk is very often an unrotated log. Containers have the same trap: Docker's default json-file driver has no size cap unless you set `max-size` and `max-file`.

### Networking essentials
Know the ladder: link up, IP address, default gateway, DNS, route, remote port. Modern tools: `ip addr` and `ip route` (not `ifconfig` or `route`), `ss -tlnp` (not `netstat`), `ping`, `traceroute`, `dig` or `resolvectl` for DNS, `curl -v` for HTTP. An IP has up to 65,535 ports; a server listens on an `IP:port`.

Listen addresses matter for security: `127.0.0.1` means only this machine, a specific IP means one interface, and `0.0.0.0` means every interface (exposed). Name lookup order comes from `/etc/nsswitch.conf`: `/etc/hosts` first, then DNS. Linux does not forward packets between interfaces unless you enable IP forwarding. When something is unreachable, a `nmap`-style result helps: closed means nothing is listening; filtered means a firewall is silently dropping packets. A refused connection is fast; a timeout usually means a firewall or routing problem.

### SSH: keys, config and tunnels
SSH is how you operate remote Linux safely. Key pairs replace passwords: the private key stays on your laptop (permission 600, passphrase set), the public key goes into `~/.ssh/authorized_keys` on the server. Prefer ed25519 keys. `~/.ssh/config` lets you name hosts and set users and keys. Use one key per person and never share team keys, so you can revoke one person cleanly.

Tunnels let you reach private services without opening ports: `ssh -L 5432:localhost:5432 user@server` forwards your local port to the server's loopback. Use `ProxyJump` (`ssh -J bastion target`) to hop through a bastion host instead of forwarding your agent. On first connect, SSH records the server's fingerprint in `known_hosts`; if it later warns "remote host identification has changed", the server was rebuilt or something is wrong, so verify before running `ssh-keygen -R host`.

### Shell scripting you can trust
A script is a text file of commands. Start with `#!/usr/bin/env bash` (or `#!/bin/bash`) because `/bin/sh` on Ubuntu points to dash, and bash-only syntax can fail under it. Make it executable and run it. Variables are assigned with no spaces (`name="Jude"`), used as `"$name"` (always quote). Tests need spaces inside brackets: `[ "$n" -gt 5 ]`.

For safety add three lines: `set -e` (stop at the first failing command), `set -u` (error on unset variables), `set -o pipefail` (a pipeline fails if any stage fails; `set -e` alone only sees the last stage). Use `trap` to clean up temporary files on exit, but delete only specific files, never `rm -rf *`. Use `shellcheck` (free) to catch quoting and syntax mistakes. When a script grows past about 100 lines or needs real data structures, move it to Python.

### Disk, memory and CPU: reading the machine
Load average is the number of processes running or waiting (including in uninterruptible I/O wait) averaged over 1, 5 and 15 minutes. Compare it with your core count (`nproc`): load 4 on 4 cores is fully busy, on 1 core it is a queue. Read the trend: `17, 0.1, 0.0` is a brand new spike; `2, 20, 15` is a spike that is ending.

In `top`, check `wa` (I/O wait) first. High `wa` means look at disk (or swapping); low `wa` with low `id` and high `us` means a CPU-hungry process. Memory: "free" being small is normal because Linux uses spare RAM as file cache. You have a problem only if "available" is low and swap is heavily used; then the OOM killer may start killing processes (`dmesg | grep -i "killed process"`). Disk: space (`df -h`) and inodes (`df -i`) are separate limits; millions of tiny files can exhaust inodes while space looks free. ext filesystems reserve about 5% for root, so a "100%" disk can still let root clean up.

### Hardening and least privilege
A fresh public server is scanned within minutes. The baseline: a non-root admin user with sudo, SSH keys only (`PasswordAuthentication no`, `PermitRootLogin no`), a default-deny firewall (`ufw`), `fail2ban` against brute force, automatic security updates, secrets in files with `600` permissions owned by the service user, services bound to localhost unless they must be public, and log rotation. Each control shrinks the blast radius if one thing fails. Order matters: put your key on the server and test a second login before you disable passwords, or you lock yourself out.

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

### Scheduling with cron and systemd timers
Run a job every night; log its output.
```bash
crontab -e                            # edit your user's crontab
# m h dom mon dow  command   (this runs 02:30 every day)
# 30 2 * * * /home/deploy/backup.sh >> /home/deploy/backup.log 2>&1
crontab -l                            # list it
systemctl list-timers                 # systemd's modern alternative, with logs in the journal
```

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

### Archive, transfer and verify
Back up and copy files safely.
```bash
tar -czf app-$(date +%F).tar.gz /opt/myapp      # create compressed archive
tar -tzf app-2026-12-05.tar.gz | head           # list contents without extracting
rsync -avz --exclude node_modules ./app/ prod:/opt/app/   # sync, skipping heavy dirs
sha256sum app-*.tar.gz > SHA256SUMS             # checksum
sha256sum -c SHA256SUMS                         # verify it later
```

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
