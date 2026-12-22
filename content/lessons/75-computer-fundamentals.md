---
id: computer-fundamentals
title: "Computer Fundamentals: How the Machine Works"
group: Start here
order: 75
level: beginner
time: 10h
summary: What happens inside the box: processor, memory, disks, starting up, the operating system, text files, virtual machines and data centres, explained from zero with small programs you can run
clear: true
---

## Overview
Every tool in this hub runs on a computer somewhere. When that computer is slow, full or will not start, the people who understand the machine fix it, and everybody else restarts it and hopes.

This module starts from zero. You will open the box and meet the processor, memory and disks. You will follow a machine from the power button to the login screen, see what an operating system really does, and find out why an invisible character can break a perfect script. It ends with virtual machines and data centres, which is what "the cloud" is made of.

No maths beyond powers of two, and no hardware to buy. Each idea comes with a short program or a safe command.

**You will be able to:**
- Say which part of a computer is short when something is slow.
- Read CPU, memory and disk numbers without being fooled by them.
- Name the step where a machine stopped while starting.
- Tell a virtual machine from a container, and say what a cloud zone really is.

**Before you start:** Nothing is required. If you have not seen the big picture yet, look at the [Roadmap](#roadmap) first. Everything here makes [Linux for DevOps](#linux) easier.

## Why it matters
**Before:** a server is slow. Someone doubles its size. It is still slow, because the disk was the problem, and the bill is twice as high.

**After:** you look at four numbers, see that memory is fine and the disk is at its limit, and change one setting. The bill stays the same.

**Real-world example:** a team builds an image on new laptops with arm64 chips and pushes it to x86 servers. Every container dies with `exec format error`. Somebody who knows what a processor architecture is reads that line and fixes it in five minutes with one build option. Somebody who does not can lose a day.

## Diagram
```mermaid
flowchart LR
    A[Hardware<br/>CPU, memory, disk, network] --> B[Firmware<br/>wakes the machine]
    B --> C[Operating system<br/>shares and protects]
    C --> D[Virtual machine or container<br/>many computers in one]
    D --> E[Your app]
```
Each layer hides the one below it. When something breaks, you walk back down until you find the layer that stopped telling the truth.

## Core concepts
### What a computer actually does
Every computer, from a phone to a cloud server, does the same four jobs. It takes **input**, keeps what it is working on in **memory**, does the work in the **processor (CPU)**, and sends out a result. Anything that must survive a power cut goes to **storage**.

The CPU works in a tiny loop that never stops: **fetch** the next instruction from memory, **decode** what it means, **execute** it, and move on. One instruction is very small, such as "add these two numbers" or "copy this value". A normal CPU core runs billions of them each second, which is why small steps add up to a video call.

- **CPU:** does the work, one small instruction after another
- **Memory (RAM):** the desk, fast and wiped when the power goes
- **Storage (disk):** the cupboard, slower and permanent
- **Input and output:** keyboard, screen, network card

This matters in DevOps because every slow server is short of one of these four things. Finding out which one is the first step of every performance problem.

<!-- simple: A computer is a cook who can only do one tiny thing at a time but does it billions of times a second. Memory is the counter in front of the cook, storage is the cupboard, and the network is the kitchen door. -->
<!-- deep: The CPU repeats fetch, decode, execute. The program counter holds the address of the next instruction, and registers inside the core hold the values being worked on. Programs and data share the same memory, which is known as the von Neumann design. When an instruction needs a value that is only on disk, the program waits, and the CPU runs something else meanwhile. -->

### Bits, bytes and binary
A **bit** is one tiny switch: on or off, 1 or 0. Eight bits make a **byte**. One byte has 2 to the power of 8 combinations, so it can count from 0 to 255. That is why you keep meeting 255 in IP addresses and file permissions stop at 7 (three bits).

Long rows of ones and zeros are hard to read, so people write them in **hexadecimal**: base 16, using 0 to 9 and then a to f. One hex digit is exactly four bits, so a byte is always two hex digits. You see hex in colours, MAC addresses, Git commit IDs and container digests.

- **Bit:** one switch. **Byte:** eight bits
- **Hex:** a short way to write bits, `ff` is 255
- **KB, MB, GB:** powers of 1000, used by disk makers and network speeds
- **KiB, MiB, GiB:** powers of 1024, used by memory and by many tools

That last pair causes real confusion. A "500 GB" disk shows as about 465 GiB. Nobody stole anything: the two units are different sizes. Kubernetes cares too, since `512M` and `512Mi` are not the same memory limit.

<!-- simple: A bit is a light switch. Eight switches in a row can be set in 256 different ways, so eight switches can stand for any number from 0 to 255. Everything on a computer is rows of switches plus an agreement about what they mean. -->
<!-- deep: A group of n bits has 2^n states. Unsigned bytes run from 0 to 255. Signed numbers use two's complement, so a signed byte runs from -128 to 127. Hex maps one digit to four bits. 1 GB is 10^9 bytes and 1 GiB is 2^30 bytes, a difference of about 7.4 percent that grows with each step up. -->

### Cores, threads and CPU architecture
A **core** is one complete worker inside the processor. A chip with eight cores can truly do eight things at the same moment. Many chips also offer **hardware threads** (Intel calls it Hyper-Threading): one core keeps two tasks ready and switches between them when one is waiting. It helps, but two threads on one core are not as fast as two cores.

Cloud providers sell **vCPUs**. On most machine types one vCPU is one hardware thread, not one full core, so check before you compare prices.

The **architecture** is the language the CPU understands. Two matter to you: **x86-64** (also written amd64), used by most Intel and AMD machines, and **arm64** (also aarch64), used by phones, Apple silicon Macs and cloud chips such as AWS Graviton. A program compiled for one will not run on the other. That is the cause of the famous `exec format error` when an image built on a Mac lands on an x86 server.

- **More cores** help when work can be split up
- **Faster cores** help one single long task
- **Load average** is roughly the number of tasks running or waiting; compare it with your core count

<!-- simple: A core is one worker. Hyper-threading gives a worker a second in-tray, so there is less standing around, but it is still one worker. Architecture is the language the workers speak: orders written in one language are useless in the other. -->
<!-- deep: Simultaneous multithreading shares one core's execution units between two hardware threads, usually gaining far less than double. The kernel scheduler gives each task a slice of time on a core. Images can be multi-architecture: a manifest list points to one image per platform, and the container runtime pulls the one that matches the node. -->

### Memory: RAM, cache and swap
**RAM** is where running programs live. It is fast, limited, and empty again after a restart. Between RAM and the CPU sit small, very fast **caches** (L1, L2, L3) that keep recently used data close. Reading from cache takes around a nanosecond, RAM about a hundred, an SSD about a hundred thousand, and a network trip to another continent more than a hundred million.

When RAM runs low, Linux first gives back the memory it was using to cache files. That memory was never really gone, which is why `free -h` shows a small "free" number on a healthy server. Read **available** instead.

If that is not enough, the kernel can move quiet pages to **swap** space on disk. Swap keeps the machine alive but is very slow. If there is nothing left at all, the **OOM killer** ends a process to save the rest. In a container the same thing happens at the container's own limit, and you see exit code **137**.

<!-- simple: RAM is your desk. A bigger desk lets you have more open at once. Swap is putting papers on the floor: you still have them, but every time you need one you have to bend down. -->
<!-- deep: Memory is handed out in pages, usually 4 KiB. Each process has its own virtual address space, and the MMU maps it to physical pages, so one process cannot read another's. Touching a page that is not in RAM causes a page fault, and the kernel loads it. Exit code 137 is 128 plus 9, the number of SIGKILL. -->

### Disks, partitions and filesystems
A **hard disk (HDD)** has spinning plates and a moving arm. It is cheap and large, and slow when data is scattered, because the arm has to travel. An **SSD** has no moving parts and finds any piece almost at once. **NVMe** is an SSD connected straight to the fast PCIe lanes, which makes it faster again.

A new disk is empty space with no shelves. First you cut it into **partitions**. Then you put a **filesystem** on each one (ext4 or XFS on Linux, NTFS on Windows): that is the system of shelves and labels that turns blocks into files with names. Last, on Linux, you **mount** it on a folder.

Two different limits matter in the cloud. **Throughput** is how many megabytes per second you can move, which matters for big files. **IOPS** is how many separate reads and writes per second, which matters for databases. A disk can also run out of **inodes**, the labels, while plenty of space is left: millions of tiny files will do it.

- `lsblk` shows disks and partitions
- `df -h` shows space, `df -i` shows inodes
- `du -xh` finds what is using it

<!-- simple: An HDD is a library with one librarian who walks. An SSD is a wall of drawers you can open straight away. The filesystem is the catalogue, and without it the drawers are just full of paper. -->
<!-- deep: SSDs write in pages and erase in larger blocks, so they use wear levelling and TRIM. Writes pass through the page cache, and `fsync` asks for them to reach the disk. Journaling filesystems log a change before making it, so a power cut does not corrupt the structure. RAID joins disks for speed or safety; it is not a backup. -->

### From the power button to the login screen
Starting a computer is a relay race. Each runner knows just enough to find the next one.

1. **Firmware** (UEFI on modern machines, BIOS on old ones) wakes up from a chip on the board, checks the hardware and picks a boot device.
2. The **bootloader** (GRUB on most Linux servers, Windows Boot Manager on Windows) loads the kernel.
3. The **kernel** takes control of memory, CPU and devices, then mounts the main disk. On Linux a small temporary system called the **initramfs** brings the drivers needed to do that.
4. The kernel starts the first process, **PID 1**. On most Linux systems that is **systemd**, which starts everything else and finally offers a login.

Knowing the order tells you where to look. No picture at all is hardware or firmware. A GRUB prompt means the bootloader cannot find its kernel. A kernel panic about the root filesystem points at the disk or the initramfs. A login screen with a missing app is a service problem.

**Secure Boot** adds a signature check to each hand-over, so a changed bootloader is refused.

<!-- simple: It is like opening a shop. The guard unlocks the door, the guard calls the manager, the manager switches on the power, and only then do the staff come in. If nobody is serving, ask which of them did not arrive. -->
<!-- deep: UEFI reads a bootloader file from the EFI System Partition, a small FAT partition. The initramfs is unpacked into memory and holds the storage and filesystem drivers needed to mount the real root. Cloud machines go through the same steps, and then cloud-init reads your user data. `systemd-analyze blame` shows what slowed the start. -->

### What an operating system does
An **operating system** sits between programs and hardware. Without one, every program would need to know how to drive your exact disk, screen and network card, and two programs could write over each other's memory.

It has four main jobs. It **shares the CPU** between programs, giving each a slice of time so short that they all seem to run at once. It **protects memory**, so one crashed program cannot damage another. It offers simple **files and network connections** instead of raw hardware. And it **checks permissions** before any of that.

Programs ask for these things with **system calls**. The CPU helps: programs run in **user mode**, where dangerous instructions are refused, and the kernel runs in **kernel mode**.

- **Linux** runs most servers, containers and cloud machines
- **Windows Server** runs many company networks, logins and .NET apps
- **macOS** is common on developers' desks

A **driver** is the part that knows one exact device. A bad driver runs inside the kernel, so it can take the whole machine down.

<!-- simple: The operating system is the landlord. Tenants cannot touch the wiring or walk into each other's flats. They ask the landlord, who does it for them or says no. -->
<!-- deep: The kernel sets a timer that interrupts the running program so the scheduler can choose who goes next. A system call switches to kernel mode, does the checked work and returns. Containers all share the host's kernel, which is why a container starts in milliseconds and why it cannot run a different kernel. -->

### Text files, encodings and line endings
A text file is bytes plus an agreement about what they mean. That agreement is the **encoding**. **ASCII** covers 128 characters: English letters, digits and signs. **UTF-8** covers every script and emoji, uses one to four bytes per character, and keeps ASCII unchanged. Use UTF-8 everywhere. When you see `Ã©` where `é` should be, the file is fine: someone read it with the wrong encoding.

The other trap is the end of a line. Linux and macOS end a line with one invisible character, **LF** (`\n`). Windows uses two, **CRLF** (`\r\n`). A shell script saved on Windows and run on Linux can fail with `bad interpreter: /bin/bash^M`, because that extra character became part of the name.

Fix it in the file with `sed -i 's/\r$//' script.sh` or `dos2unix`, and stop it coming back with a `.gitattributes` line: `*.sh text eol=lf`.

- `file script.sh` tells you the encoding and the line endings
- YAML files break on **tabs**: use spaces
- A file should end with a newline, or some tools skip the last line

<!-- simple: Two people can read the same marks in different languages. The marks are the bytes and the language is the encoding. Line endings are like one person writing a full stop and the other writing a full stop and a dash. -->
<!-- deep: UTF-8 marks the length of each character in the first byte, so a decoder can find its place again after damage. Some Windows tools add a byte order mark (EF BB BF) at the start, which breaks a shebang because `#!` is no longer first. The caret-M you see is how terminals show byte 0x0D. -->

### Virtual machines and hypervisors
A **virtual machine** is a whole computer made of software: its own virtual disk, memory, network card and operating system. The program that creates it and shares out the real hardware is the **hypervisor**.

A **type 1** hypervisor runs directly on the hardware. VMware ESXi, Microsoft Hyper-V and the KVM part of Linux are the ones you will meet, and every cloud server you rent is a VM on something like them. A **type 2** hypervisor runs as an app on your normal system, such as VirtualBox on a laptop.

One big server can then do the work of many. If one VM crashes, or is broken into, the others carry on. You can take a **snapshot** before a risky change, and move a VM to another host.

A **container** is different. It shares the host's kernel and packs only the app and its files, so it starts in under a second and weighs megabytes. A VM brings a full operating system, takes longer to start, and gives a stronger wall. In practice you use both: containers running inside VMs.

<!-- simple: VMs are separate houses, each with its own water and power. Containers are flats in one building that share the pipes. Houses cost more and keep people further apart. -->
<!-- deep: CPU extensions (Intel VT-x, AMD-V) let guest code run directly on the processor, and trap only the sensitive operations. Paravirtual drivers such as virtio skip the emulation of real devices. Overcommitting means promising more virtual CPU or memory than exists, which works until everybody asks at once. A snapshot sits on the same storage, so it is not a backup. -->

### Servers and data centres
A **server** is an ordinary computer built to be left alone. It is flat so it can slide into a **rack**, it has two power supplies, disks you can swap while it runs, and memory that corrects its own small errors (**ECC**). It usually has no screen. A small separate computer inside it, the **BMC** (iDRAC on Dell, iLO on HPE), lets you switch it on and see its console over the network, even when the main system is dead.

A **data centre** is a building that keeps thousands of them alive. It needs power with batteries and generators behind it, cooling, network links from more than one provider, fire protection and strict doors. The rule for all of it is **redundancy**: never depend on one of anything. Engineers write it as **N+1**, what you need plus one spare.

The cloud is the same thing, rented. A **region** is a place, and an **availability zone** is one or more separate data centres inside it, with their own power. That is why "run in two zones" is the first advice you get about uptime.

- **On-premises:** your building, your hardware, your 3 a.m.
- **Colocation:** your hardware in somebody else's building
- **Cloud:** their hardware, by the hour

<!-- simple: A data centre is a hotel for computers. The guests need power, cool air, a good connection and a locked door, and the hotel keeps a spare of everything. -->
<!-- deep: Rack space is measured in units (U) of 44.45 mm. RAID survives a disk failure and does nothing against deletion. PUE compares the total power of the building with the power that reaches the computers; 1.0 would be perfect. Two servers in one rack share a switch and a power strip, so spreading replicas across racks or zones is what buys safety. -->

## Commands and examples
### A tiny processor in 20 lines
A pretend CPU with one register, a small memory and four instructions. Watch it fetch, decode and execute.
```python
memory = [("LOAD", 7), ("ADD", 5), ("STORE", 9), ("HALT", 0), 0, 0, 0, 0, 0, 0]
pc, acc = 0, 0                       # pc: which instruction is next, acc: the one register
while True:
    op, arg = memory[pc]             # fetch
    print(f"step {pc}: {op} {arg}  register={acc}")
    pc += 1
    if op == "LOAD": acc = arg       # decode and execute
    elif op == "ADD": acc += arg
    elif op == "STORE": memory[arg] = acc
    elif op == "HALT": break
print("memory slot 9 now holds", memory[9])
```
Output from a real run:
```text
step 0: LOAD 7  register=0
step 1: ADD 5  register=7
step 2: STORE 9  register=12
step 3: HALT 0  register=12
memory slot 9 now holds 12
```

**Predict first.** What number ends up in memory slot 9? <details><summary>Check your prediction</summary>12. LOAD puts 7 in the register, ADD makes it 12, and STORE copies it to slot 9.</details>

**Trace it.**
1. The loop fetches the instruction that pc points at.
2. pc moves on before the work happens, so the next turn gets the next instruction.
3. STORE is the only step that changes memory.
4. HALT ends the loop, otherwise it would run off the end.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
op, arg = memory[___]
pc += ___
```
<details><summary>Check the blanks</summary><code>pc</code>, <code>1</code></details>

### Look at the same number in three ways
```python
for n in (0, 7, 10, 255):
    print(f"{n:>3}  binary {n:08b}  hex {n:02x}")
gb = 500 * 10**9
print("500 GB is", round(gb / 2**30, 1), "GiB")
print("512M is", 512 * 10**6, "bytes and 512Mi is", 512 * 2**20)
```
Output from a real run:
```text
  0  binary 00000000  hex 00
  7  binary 00000111  hex 07
 10  binary 00001010  hex 0a
255  binary 11111111  hex ff
500 GB is 465.7 GiB
512M is 512000000 bytes and 512Mi is 536870912
```

**Predict first.** Will 255 in binary have any zeros in it? <details><summary>Check your prediction</summary>No. 255 is the largest number eight bits can hold, so all eight switches are on: 11111111.</details>

**Trace it.**
1. 08b prints the number as eight binary digits, with leading zeros.
2. 02x prints the same number as two hex digits.
3. Dividing by 2 to the power of 30 turns bytes into GiB.
4. The last line shows why a Kubernetes limit of 512M is a little smaller than 512Mi.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
print(f"{n:08___}")   # binary
gib = size_in_bytes / 2**___
```
<details><summary>Check the blanks</summary><code>b</code>, <code>30</code></details>

### Split work across cores and see when it helps
```python
import time
from concurrent.futures import ProcessPoolExecutor
def work(n):
    return sum(i * i for i in range(n))
if __name__ == "__main__":
    jobs = [2_000_000] * 4
    t = time.time(); a = [work(n) for n in jobs]; one = time.time() - t
    t = time.time()
    with ProcessPoolExecutor(2) as pool: b = list(pool.map(work, jobs))
    two = time.time() - t
    print("same answers:", a == b)
    print("two workers were faster:", two < one)
```
Output from a real run:
```text
same answers: True
two workers were faster: True
```

Your exact times will differ, so the program prints only what should stay true.

**Predict first.** With two workers, will this be exactly twice as fast? <details><summary>Check your prediction</summary>Not exactly. It gets close to twice on two free cores, but starting the workers and passing data costs a little time.</details>

**Trace it.**
1. Four equal jobs are done one after another first.
2. The pool then hands the same jobs to two separate processes.
3. Comparing a and b proves that going parallel did not change the answer.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
with ProcessPoolExecutor(___) as pool:
    results = list(pool.___(work, jobs))
```
<details><summary>Check the blanks</summary><code>2</code>, <code>map</code></details>

### Read memory the right way
```bash
free -h | head -2
grep -E 'MemTotal|MemAvailable|^Cached' /proc/meminfo
```
Output from a real run:
```text
               total        used        free      shared  buff/cache   available
Mem:           7.8Gi       1.5Gi       5.2Gi        16Mi       1.3Gi       6.3Gi
MemTotal:        8216104 kB
MemAvailable:    6598420 kB
Cached:          1315020 kB
```

**Predict first.** Which is normally larger on a server that has been up for days, free or available? <details><summary>Check your prediction</summary>Available. It adds the file cache that can be reclaimed. The figures come from the machine I ran it on, so yours will differ.</details>

**Trace it.**
1. free -h prints totals in readable units.
2. /proc/meminfo is where free gets its numbers.
3. Comparing MemAvailable with MemTotal tells you the real pressure.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
free -h    # read the column called ___
exit code 137 = 128 + ___
```
<details><summary>Check the blanks</summary><code>available</code>, <code>9</code></details>

### Make a filesystem inside a file, safely
You do not need a spare disk to practise. An ordinary file can act as one.
```bash
cd "$(mktemp -d)"
truncate -s 64M disk.img            # an empty 64 MiB "disk"
mkfs.ext4 -q -N 32 disk.img         # add a filesystem with very few labels
file disk.img | cut -c1-60
dumpe2fs -h disk.img 2>/dev/null | grep -E '^(Inode count|Block count|Free blocks)'
```
Output from a real run:
```text
disk.img: Linux rev 1.0 ext4 filesystem data, UUID=7bc50ea3-
Inode count:              32
Block count:              16384
Free blocks:              15341
```

**Predict first.** This filesystem gets only a few inodes. What happens when you keep creating empty files on it? <details><summary>Check your prediction</summary>You hit "No space left on device" while almost all of the blocks are still free, because each file needs one inode.</details>

**Trace it.**
1. truncate makes a file of the right size without writing data.
2. mkfs.ext4 writes the filesystem structure into it.
3. -N asks for a small number of inodes, and ext4 rounds it to what its layout allows.
4. dumpe2fs reads the numbers back.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
mkfs.___ disk.img      # add the filesystem
sudo ___ disk.img /mnt   # attach it to a folder
```
<details><summary>Check the blanks</summary><code>ext4</code>, <code>mount</code></details>

### Read how this machine started
```bash
echo "kernel:  $(uname -r | cut -d- -f1)"
echo "PID 1:   $(ps -p 1 -o comm=)"
echo "started with: $(cut -c1-60 /proc/cmdline)"
[ -d /sys/firmware/efi ] && echo "firmware: UEFI" || echo "firmware: BIOS, or hidden from this environment"
```
Output from a real run:
```text
kernel:  6.18.44
PID 1:   process_api
started with: mitigations=auto,no_guest_host,no_guest_guest console=ttyS0 
firmware: BIOS, or hidden from this environment
```

**Predict first.** On your own Ubuntu server, what will PID 1 be? <details><summary>Check your prediction</summary>systemd. The run shown is from a cloud workspace, where PID 1 is that platform's own program instead.</details>

**Trace it.**
1. uname -r prints the kernel that the bootloader picked.
2. PID 1 is the first process the kernel started.
3. /proc/cmdline holds the options the bootloader passed to the kernel.
4. The efi folder exists only when the machine started through UEFI.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
firmware -> ___ -> kernel -> PID ___
```
<details><summary>Check the blanks</summary><code>bootloader</code>, <code>1</code></details>

### Watch programs take turns
A simple scheduler: each program gets a short slice, then goes to the back of the queue.
```python
from collections import deque
queue = deque([("editor", 3), ("music", 2), ("backup", 4)])   # name, slices of work left
order = []
while queue:
    name, left = queue.popleft()
    order.append(name)
    if left > 1: queue.append((name, left - 1))               # not finished: back of the queue
print(" ".join(order))
print("backup finished last:", order[-1] == "backup")
```
Output from a real run:
```text
editor music backup editor music backup editor backup backup
backup finished last: True
```

**Predict first.** Which program finishes first? <details><summary>Check your prediction</summary>music. It has the least work, so it leaves the queue after its second turn.</details>

**Trace it.**
1. popleft takes the program at the front.
2. It does one slice of work.
3. If work is left it joins the back, so nobody waits for ever.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
name, left = queue.___()
if left > 1: queue.___((name, left - 1))
```
<details><summary>Check the blanks</summary><code>popleft</code>, <code>append</code></details>

### Break a script with line endings, then fix it
```bash
cd "$(mktemp -d)"
printf '#!/bin/bash\r\necho hello\r\n' > hi.sh && chmod +x hi.sh
./hi.sh 2>/dev/null || echo "failed, exit code $?"
file hi.sh | grep -o 'with CRLF line terminators'
sed -i 's/\r$//' hi.sh
./hi.sh
```
Output from a real run:
```text
failed, exit code 127
with CRLF line terminators
hello
```

**Predict first.** Will the first run print hello? <details><summary>Check your prediction</summary>No. The kernel looks for an interpreter whose name ends in a carriage return and does not find it.</details>

**Trace it.**
1. printf writes the two characters that Windows would add.
2. The first run fails before any line of the script executes.
3. file names the problem for you.
4. sed removes the character at the end of each line, and the same script now works.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
printf 'a\___\n' > w.txt      # a Windows line ending
sed -i 's/\r___//' w.txt       # remove it at the end of each line
```
<details><summary>Check the blanks</summary><code>r</code>, <code>$</code></details>

### Is this machine real or virtual?
```bash
grep -m1 -oE 'hypervisor' /proc/cpuinfo || echo "no hypervisor flag visible"
nproc | sed 's/$/ CPUs visible/'
systemd-detect-virt 2>/dev/null || echo "(systemd-detect-virt not available here)"
```
Output from a real run:
```text
hypervisor
2 CPUs visible
docker
```

**Predict first.** What would you expect on a rented cloud server? <details><summary>Check your prediction</summary>The hypervisor flag is present, because the CPU tells the guest that it is virtual. My run is from a cloud workspace.</details>

**Trace it.**
1. The hypervisor flag is set by the CPU for guests.
2. nproc shows the virtual CPUs you were given, not what the real host has.
3. systemd-detect-virt prints a name such as kvm or microsoft when it can tell.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
type ___ runs on the hardware, type ___ runs as an app
```
<details><summary>Check the blanks</summary><code>1</code>, <code>2</code></details>

### What does a second copy buy you?
If one copy is up 99 percent of the time and failures are independent, the maths is simple. Then see what a shared switch does to it.
```python
one = 0.99
two = 1 - (1 - one) ** 2                 # both must fail together
shared = two * 0.99                      # but both hang on one switch that is up 99%
year = 365 * 24
for name, up in (("one copy", one), ("two copies", two), ("two copies, one switch", shared)):
    print(f"{name:<24}{up:.4%} up, about {(1 - up) * year:.1f} hours down a year")
```
Output from a real run:
```text
one copy                99.0000% up, about 87.6 hours down a year
two copies              99.9900% up, about 0.9 hours down a year
two copies, one switch  98.9901% up, about 88.5 hours down a year
```

**Predict first.** Do two copies behind one shared switch do better than one copy? <details><summary>Check your prediction</summary>Hardly. The shared switch pulls the result back to about 99 percent, almost the same as a single copy.</details>

**Trace it.**
1. Two independent copies are only down when both fail, so the failure chances multiply.
2. The switch is needed by both, so its uptime multiplies the result.
3. The hours column makes the difference easy to feel.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
two = 1 - (1 - one) ** ___
shared = two * ___   # uptime of the shared part
```
<details><summary>Check the blanks</summary><code>2</code>, <code>0.99</code></details>

## Try it
Use any Linux machine, a VM, or WSL. Nothing here changes your system for good.

### Lab 1: Describe your own machine
1. Run `nproc`, `uname -m`, `free -h`, `lsblk` and `df -h`.
2. Write one sentence for each: how many cores, which architecture, how much memory is available, which disk holds `/`.
3. Compare it with a cloud machine type you would rent.

**Check:** a friend could buy a similar machine from your five sentences.

### Lab 2: Find the bottleneck
1. Open a second terminal and run `vmstat 1`.
2. In the first, run `yes > /dev/null &` twice. Watch the `us` column. Stop them with `kill %1 %2`.
3. Run `dd if=/dev/zero of=test.bin bs=1M count=2000 oflag=direct`. Watch the `wa` and `bo` columns. Delete `test.bin`.

**Check:** you can say, from the columns alone, which run was short of CPU and which was waiting for the disk.

### Lab 3: Fill a filesystem two ways
1. Create a small image with `truncate -s 64M small.img && mkfs.ext4 -N 64 small.img`.
2. Mount it with `sudo mount -o loop small.img /mnt`.
3. Create empty files in a loop until it fails. Run `df -h /mnt` and `df -i /mnt`.
4. Unmount it with `sudo umount /mnt` and delete the image.

**Check:** you got "No space left on device" while `df -h` still showed plenty of space, and you can say why.

### Lab 4: A VM and a container, side by side
1. Start an Ubuntu VM with Multipass or VirtualBox and time it.
2. Run `docker run --rm ubuntu uname -r` and compare it with `uname -r` on the host. Then run `uname -r` in the VM.

**Check:** the container shows the host's kernel, and the VM shows its own.

## Common mistakes
- **Adding CPU to everything.** Measure first. Most slow servers are waiting for a disk or the network.
- **Reading "free" memory as "left" memory.** Read `available`.
- **Mixing GB and GiB**, or `M` and `Mi` in Kubernetes.
- **Building images for the wrong architecture.** Set the platform, or build for both.
- **Treating a snapshot or RAID as a backup.** Both disappear with the storage, and neither survives a wrong delete.
- **Two copies in one rack or one zone.** Ask what they share.

## Security notes
- Keep firmware up to date. It runs before the operating system, so nothing above it can check it.
- Leave Secure Boot on unless you have a written reason to turn it off.
- Put management controllers (iDRAC, iLO) on a separate network with strong passwords. They can switch the machine off.
- Encrypt laptop and server disks. A stolen disk needs no password to read otherwise.
- A container shares the host's kernel. Use a VM when you must run code you do not trust.

## Interview questions
**Q:** A server is slow. What are the first things you look at?
**A:** The four resources: CPU, memory, disk and network. I check load against the number of cores, available memory rather than free, disk wait and IOPS, and then the network. Only then do I decide what to change.

**Q:** What is the difference between a core, a thread and a vCPU?
**A:** A core is a full worker. A hardware thread is a second queue on the same core, which helps a little. A vCPU is what the cloud sells, usually one hardware thread, so two vCPUs are often one real core.

**Q:** Explain what happens from pressing the power button to the login prompt.
**A:** Firmware checks the hardware and finds a boot device, the bootloader loads the kernel, the kernel mounts the root disk with help from the initramfs, and then it starts PID 1, usually systemd, which starts the services and the login.

**Q:** When would you choose a VM over a container?
**A:** When I need a different kernel or operating system, or a stronger wall between tenants. Containers are better for packing and shipping apps quickly. Often I run containers inside VMs.

**Q:** Why might `df -h` show free space while writes fail?
**A:** The filesystem may be out of inodes, which `df -i` shows. Other causes are a quota, or a mount that turned read-only after an error.

**Q:** What is an availability zone, physically?
**A:** One or more separate data centres in a region, with their own power and network. Running in two zones means a building can fail and the service stays up.

## Quiz
### Which part of the computer loses its contents when the power goes?
- [x] RAM
- [ ] The SSD
- [ ] The firmware chip
- [ ] The filesystem
> RAM needs power to hold data. Storage and firmware keep theirs.

### How many different values can one byte hold?
- [ ] 8
- [ ] 128
- [x] 256
- [ ] 1024
> Eight bits give two to the power of eight combinations, from 0 to 255.

### A container prints `exec format error` on a server but works on your laptop. What is the likely cause?
- [x] The image was built for a different CPU architecture
- [ ] The server has too little memory
- [ ] The port is already in use
- [ ] Docker is not running
> The program was compiled for another processor type, so the server cannot read its instructions.

### Which column of `free -h` shows how much memory programs can still use?
- [ ] used
- [ ] free
- [x] available
- [ ] shared
> Available counts file cache that Linux can give back, so it is the honest number.

### Which step comes straight after the firmware when a machine starts?
- [ ] systemd
- [x] The bootloader
- [ ] The login screen
- [ ] The web server
> Firmware hands over to the bootloader, which loads the kernel.

### What do containers on one host share that virtual machines do not?
- [x] The host's kernel
- [ ] The same IP address
- [ ] The same files
- [ ] The same user password
> Containers are separated processes on one kernel. Each VM boots its own.

### `df -h` shows 40 percent used, but new files cannot be created. What should you check?
- [ ] The CPU load
- [x] The inodes, with `df -i`
- [ ] The network cable
- [ ] The bootloader
> Every file needs an inode. Many tiny files can use them all while space is left.

### Two app servers share one power strip. What is that power strip?
- [ ] A load balancer
- [ ] A hypervisor
- [x] A single point of failure
- [ ] An availability zone
> If the one shared part fails, both copies go down together.

### Recall (Roadmap): why learn how one machine works before learning Kubernetes?
- [x] Each layer stands on the one below, so problems above are often caused below
- [ ] Kubernetes only runs on one machine
- [ ] Certificates ask for it first
- [ ] Kubernetes replaces the operating system
> Kubernetes schedules work onto ordinary machines. When a node is short of memory or disk, you debug the machine.

### Recall (DevOps introduction): why is "it works on my machine" a warning sign?
- [ ] It means the code has no tests
- [x] The laptop and the server differ, for example in architecture, versions or settings
- [ ] It means the server is too small
- [ ] It means Git was not used
> The environments are different. Packing the app with what it needs, for the right platform, removes the difference.

### Recall (Roadmap): what counts as proof that you learned this module?
- [ ] Finishing the videos
- [x] Something you made and can show, such as your written report on a real machine
- [ ] A high quiz score
- [ ] Owning a powerful laptop
> The roadmap counts evidence somebody else can open, not hours watched.

## Cheat sheet
| Question | Linux command |
|---|---|
| How many cores? | `nproc` |
| Which architecture? | `uname -m` |
| Is it busy? | `uptime`, `top` |
| How much memory is really left? | `free -h`, read available |
| Which disks and partitions? | `lsblk` |
| Space and labels | `df -h`, `df -i` |
| Why was the start slow? | `systemd-analyze blame` |
| Virtual or real? | `systemd-detect-virt` |
| Hidden characters in a file | `cat -A file`, `file file` |

## Go deeper
- [Linux for DevOps](#linux): the same ideas, now with the commands you use every day
- [Docker and Compose](#docker) and [Containers from Scratch](#containers-scratch): how one kernel is divided
- [AWS for DevOps](#aws): renting slices of these machines
- `man free`, `man proc` and `man boot` on any Linux system
