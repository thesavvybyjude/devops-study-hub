---
module: containers-scratch
title: A container is a lie your computer tells one program
length: 82
hook_style: myth vs fact
character: Emeka
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | There is no such thing as a container. | NO SUCH THING | A shipping box appears, then dissolves into dust | world scene | 4 |
| 2 | Ask Linux. It will show you only an ordinary program. | JUST A PROGRAM | A process list; one line is circled | terminal: ps aux | 5 |
| 3 | So what are you running when you type docker run? | THEN WHAT? | The question mark stays in the corner of the frame | diagram: question mark | 5 |
| 4 | Emeka builds one by hand to find out. | BY HAND | Emeka rolls up his sleeves in front of an empty terminal | world scene | 4 |
| 5 | Trick one. The kernel gives his program its own view. It thinks it is alone. | 1. OWN VIEW | Walls slide in around one figure in a crowded room | terminal: unshare --pid --fork --mount-proc bash | 7 |
| 6 | He lists the processes. There are only two. The other three hundred are hidden. | ONLY 2 | A long list collapses to two lines | terminal: ps | 6 |
| 7 | Trick two. He gives it a different folder as its whole disk. | 2. OWN FILES | A small folder tree swaps in under the figure | terminal: chroot rootfs /bin/sh | 5 |
| 8 | Trick three. A limit. Take too much memory, and the kernel ends it. | 3. A LIMIT | A gauge fills, hits a red line, and the program stops | diagram: cgroup gauge at 100% | 6 |
| 9 | That is exit code one three seven. Now you know what it means. | EXIT 137 | The number stamps on in red | big number: 137 | 6 |
| 10 | Trick four. A virtual cable, so it can reach the network. | 4. A CABLE | A cable plugs through the wall | diagram: veth pair | 5 |
| 11 | Own view. Own files. A limit. A cable. That is the whole trick. | THE WHOLE TRICK | Four icons join into one box shape | diagram: four parts become a box | 6 |
| 12 | Docker does those four things for you, very fast. | DOCKER = 4 STEPS | The docker run command types on and the four icons fire at once | terminal: docker run | 4 |
| 13 | But the kernel is still shared. So a container is a wall, not a separate house. | ONE KERNEL | Several rooms stand on one floor; the floor glows | diagram: rooms on a shared kernel | 7 |
| 14 | That is why you never run as root inside one. | NOT ROOT | A crown falls off the figure | checklist: --user 10001 | 5 |
| 15 | There is no box. There is a program that has been told a very good story. | A GOOD STORY | The box returns, transparent; the program inside waves | world scene | 7 |

**Held question:** If there is no box, what is a container?
**What the viewer keeps:**
1. Namespaces hide the rest of the machine; cgroups limit what it can use.
2. Exit 137 usually means it went over its memory limit.
3. All containers share one kernel, so do not run as root.

**Who shares it:** Send this to anyone who thinks a container is a small virtual machine.
**Comment question:** What did you think a container was before this?

**Payoff line:** THERE IS NO BOX / Own view, own files, a limit and a cable.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Containers do not exist. Linux tells one program four lies. Build one by hand and Docker stops being magic.
**Lessons that teach the rest:** A process in a box, Namespaces, chroot and pivot_root, cgroups, Capabilities, seccomp, users, Images and layers, Networking by hand, The runtime chain, Reading a failure
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 3 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
