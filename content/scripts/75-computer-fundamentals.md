---
module: computer-fundamentals
title: You doubled the server. It is still slow.
length: 76
hook_style: wrong fix
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You doubled the size of the server. It is still slow. | TWICE AS BIG | Draw server, then server (“twice as big”), then hourglass (“still slow”) | big number: 2x | 5 |
| 2 | And the bill doubled too. | TWICE THE BILL | Draw receipt, then money (“2x”) | drawing | 3 |
| 3 | So what was it really waiting for? | WAITING FOR? | Draw chip (“?”), then ram (“?”), then disk (“?”), then globe (“?”) | diagram: four parts | 4 |
| 4 | A computer only does four things. It thinks, it remembers, it stores, and it talks. | FOUR JOBS | Draw chip (“thinks”), then ram (“remembers”), then disk (“stores”), then globe (“talks”) | diagram: four parts | 7 |
| 5 | The thinking part does tiny steps, billions of them every second. | TINY STEPS | Draw chip (“CPU”), then big (“billions”) | big number | 5 |
| 6 | Memory is the desk. It is fast, and it is empty again when the power goes. | THE DESK | Draw desk (“memory”), then plug (“power off”) | drawing | 7 |
| 7 | The disk is the cupboard. It is slower, but it keeps everything. | THE CUPBOARD | Draw disk (“slower”), then lock (“keeps it”) | drawing | 6 |
| 8 | Be honest. Which of the four did you check before you paid? | BE HONEST | Draw count, then bubble (“which one?”) | pause ring: 3 2 1 | 9 |
| 9 | Four commands, one minute. | ONE MINUTE | Draw term (“nproc, free -h, df -h, vmstat 1”), then stopwatch (“1 min”) | terminal: nproc, free -h, df -h, vmstat 1 | 3 |
| 10 | The processor is bored. Memory is fine. | BORED | Draw chip (“bored”), then ram (“fine”) | terminal: vmstat 1 | 4 |
| 11 | And the disk is at its limit. Everything else is waiting in a queue. | THE QUEUE | Draw disk (“at its limit”), then hourglass (“all waiting”) | big number: 100% | 7 |
| 12 | One setting on the disk. One minute. | ONE SETTING | Draw dials (“disk speed”), then gauge (“fast”) | drawing | 4 |
| 13 | The page is quick, and you give the big server back. | GIVE IT BACK | Draw globe (“quick”), then server (“back to small”) | drawing | 5 |
| 14 | You do not need to build computers. You need to know which part is waiting. | WHICH ONE WAITS | Draw chip, then ram, then disk (“this one”), then globe | diagram: four parts | 7 |

**Held question:** What was the server really waiting for?
**What the viewer keeps:**
1. A computer has four resources: processor, memory, disk and network.
2. Slow nearly always means that one of them is waiting.
3. Measure all four before you buy anything.

**Who shares it:** Send this to the friend who always says "just get a bigger server".
**Comment question:** Which of the four is short on your machine right now?

**Payoff line:** FIND THE ONE THAT WAITS / Then fix only that.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Twice the server, twice the bill, same slow page. Four commands show which part is really waiting.
**Lessons that teach the rest:** What a computer actually does, Bits, bytes and binary, Cores, threads and CPU architecture, Memory: RAM, cache and swap, Disks, partitions and filesystems, From the power button to the login screen, What an operating system does, Text files, encodings and line endings, Virtual machines and hypervisors, Servers and data centres
