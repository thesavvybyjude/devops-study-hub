---
module: containers-scratch
title: Containers from Scratch: Namespaces, cgroups and Layers
length: 55
hook_style: problem-first
character: Halima
---

**Topic tag:** MODULE 10 / CONTAINERS-SCRATCH

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You start a program and the kernel makes a process. | A PROCESS IN A BOX | The Program node lights up | diagram: A process in a box | 5 |
| 2 | unshare asks the kernel for a new namespace. | NAMESPACES | The Host view node lights up | diagram: Namespaces | 5 |
| 3 | You unpack a small root filesystem into a folder. | CHROOT AND PIVOT_ROOT | The Host root node lights up | diagram: chroot and pivot_root | 5 |
| 4 | The process is placed in a cgroup with a memory limit. | CGROUPS | The Process node lights up | diagram: cgroups | 5 |
| 5 | Root inside a container is not full host root. | CAPABILITIES, SECCOMP, | The Root in box node lights up | diagram: Capabilities, seccomp, users | 5 |
| 6 | Image layers are read-only and stacked. | IMAGES AND LAYERS | The Base layer node lights up | diagram: Images and layers | 5 |
| 7 | A veth pair is a virtual cable with one end in the namespace. | NETWORKING BY HAND | The Container ns node lights up | diagram: Networking by hand | 5 |
| 8 | dockerd asks containerd to run a container. | THE RUNTIME CHAIN | The dockerd node lights up | diagram: The runtime chain | 5 |
| 9 | Start from the symptom such as exit 137 or a missing network. | READING A FAILURE | The Symptom node lights up | diagram: Reading a failure | 5 |

**Payoff line:** YOU CAN EXPLAIN IT, THEN YOU CAN FIX IT
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Containers from Scratch of the Study Hub: Containers from Scratch: Namespaces, cgroups and Layers.
**On-screen terms:** a process in a box, namespaces, chroot and pivot_root, cgroups, capabilities, seccomp, users, images and layers
**Motion notes:**
- Each beat reuses the matching motion diagram from the module.
