---
module: sre
title: The 43-Minute Promise
length: 88
hook_style: result-first big number
character: Tunde
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Forty-three minutes. That is the most downtime a 99.9 percent promise allows in a month. | 99.9% = 43 MIN | Giant "43" in emerald counts up from 0 on the dot grid, then a clock ring draws around it | big number | 6 |
| 2 | Tunde runs an API. At two a.m., his phone buzzes. | 2 A.M. ALERT | White stick figure Tunde sits up in bed, a pill-shaped alert pops out of a drawn phone and glows emerald | world scene | 5 |
| 3 | The old habit is to reboot. The problem vanishes, and so does the evidence. | REBOOT = EVIDENCE GONE | Screen splits: left a power button pressed, a doc icon fades out; right is empty | versus split | 5 |
| 4 | Tonight Tunde uses a method. First, capture. Ten read-only commands, sixty seconds. | CAPTURE FIRST | Terminal slides into a thin glowing frame, lines type fast: uptime, free -h, df -h, sudo dmesg -T and more | terminal punch-in: `uptime` / `free -h` / `df -h` | 5 |
| 5 | Load is fine. But the disk says one hundred percent. | DISK 100% | Punch in on the Use% column, the 100% cell turns emerald and pulses | terminal punch-in: `df -h` | 4 |
| 6 | A deleted log is still held open. One command finds it. | LSOF +L1 | Command types, one line highlights with a "(deleted)" tag, a drawn file icon with a lock appears beside it | terminal punch-in: `sudo lsof +L1` | 5 |
| 7 | Users are hurting, so he asks one question. What changed? | WHAT CHANGED? | A line-art timeline draws left to right, one tick near the end flashes emerald labelled "deploy" | diagram: change timeline | 4 |
| 8 | Do you look for the bug, or do something else first? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 9 | A release went out ten minutes ago. Roll back first, investigate second. | ROLL BACK FIRST | Command types in the glowing frame, the output line "rolled back" ticks in | terminal punch-in: `kubectl rollout undo deployment/web -n prod` | 5 |
| 10 | Errors drop. He checks the same measurement that showed the failure. | SAME METRIC | A line graph draws a white spike falling back to flat, emerald dot rides the line down | diagram: error-ratio graph | 5 |
| 11 | What woke him was a burn-rate alert. It watches a symptom users feel. | SYMPTOM ALERT | YAML card draws on inside a device frame, the line "severity: page" glows emerald | UI: Prometheus alert rule `APIErrorBudgetFastBurn` | 5 |
| 12 | Burning budget fourteen times too fast, on a long and a short window, means page a human. | 14.4X BURN RATE | Giant "14.4x" slams in, two window bars (1h and 5m) draw under it, a bell icon rings | big number | 7 |
| 13 | Twenty-five minutes of outage used fifty-eight percent of the month's budget. | 58% BUDGET USED | A thin budget bar of 43 ticks fills 25 ticks in emerald, counter lands on 58% | big number | 5 |
| 14 | In the morning, a blameless postmortem. Timeline, causes, action items. | BLAMELESS REVIEW | Checklist draws on: Timeline, Causes, Action items, each box ticks emerald in turn | checklist | 6 |
| 15 | Every action gets an owner and a date. No names. No blame. | OWNER + DATE | Two checklist rows gain a small user icon and a calendar tick; the word "blame" is struck through | checklist | 4 |
| 16 | Next time, that failure cannot happen, or an alert catches it early. | FAILURE LOOP CLOSED | Tunde sleeps; a drawn shield glows over the API box and a loop arrow closes back into the pipeline | world scene | 5 |
| 17 | Reliability is a number, a method, and a habit. | NUMBER METHOD HABIT | Three pill labels pop in one by one around Tunde's calm figure, then dim to leave the emerald dot | world scene | 5 |

**Held question:** What do you do with your 43 minutes?
**What the viewer keeps:**
1. 99.9% allows about 43 minutes of downtime a month.
2. Save the evidence, then undo the last change, then investigate.
3. Write the postmortem about the system, not the person.

**Who shares it:** Send this to someone who reboots first.
**Comment question:** What target does your service promise? Does anyone know?

**Payoff line:** RELIABILITY IS A NUMBER / measure it, spend it, learn from every outage
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** 43 minutes. That is all the downtime a 99.9% SLO allows per month. Here is how Tunde spends it: capture first, roll back, then write it up without blame.
**On-screen terms:** SLO, error budget, 99.9%, 43 minutes, burn rate, 14.4x, reboot, evidence, df -h, lsof +L1, kubectl rollout undo, rollback, postmortem, blameless, action items
**Motion notes:**
- Beat 1 is the impact moment: the "43" counts up fast and lands with a hard stop and a soft bass hit.
- Act break at beat 4: the world scene ends and the first terminal frame snaps in, the dot grid dims behind it.
- Beats 5, 6 and 9 punch in on one highlighted cell or line each, with the emerald accent on the key word only.
- Beats 12 and 13 are the second act of numbers: 14.4x slams in, then the budget bar fills to 58%, one visual change per second.
- The struck-through "blame" in beat 15 is the last kinetic caption; the final world scene stays calm and quiet before the CTA.
