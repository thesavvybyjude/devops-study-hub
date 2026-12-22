---
module: sre
title: The 43-Minute Promise
length: 100
hook_style: result-first big number
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Forty-three minutes. That is the most downtime a 99.9 percent promise allows in a month. | 99.9% = 43 MIN | Giant "43" in teal counts up from 0 on the board, then a clock ring draws around it | big number | 7 |
| 2 | You run an API. At two a.m., your phone buzzes. | 2 A.M. ALERT | A phone in the dark, and one alert label popping out of it | drawing | 5 |
| 3 | The old habit is to reboot. The problem vanishes, and so does the evidence. | REBOOT = EVIDENCE GONE | Screen splits: left a power button pressed, a doc icon fades out; right is empty | versus split | 7 |
| 4 | Tonight you use a method. First, capture. Ten read-only commands, sixty seconds. | CAPTURE FIRST | Terminal slides into a thin frame, lines type fast: uptime, free -h, df -h, sudo dmesg -T and more | terminal punch-in: `uptime` / `free -h` / `df -h` | 6 |
| 5 | Load is fine. But the disk says one hundred percent. | DISK 100% | Punch in on the Use% column, the 100% cell turns teal and pulses | terminal punch-in: `df -h` | 5 |
| 6 | A deleted log is still held open. One command finds it. | LSOF +L1 | Command types, one line highlights with a "(deleted)" tag, a drawn file icon with a lock appears beside it | terminal punch-in: `sudo lsof +L1` | 5 |
| 7 | Users are hurting, so ask one question. What changed? | WHAT CHANGED? | A line-art timeline draws left to right, one tick near the end flashes teal labelled "deploy" | diagram: change timeline | 5 |
| 8 | Do you look for the bug, or do something else first? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 9 | A release went out ten minutes ago. Roll back first, investigate second. | ROLL BACK FIRST | Command types in the frame, the output line "rolled back" ticks in | terminal punch-in: `kubectl rollout undo deployment/web -n prod` | 6 |
| 10 | Errors drop. Check the same measurement that showed the failure. | SAME METRIC | A line graph draws a white spike falling back to flat, teal dot rides the line down | diagram: error-ratio graph | 5 |
| 11 | What woke you was a burn-rate alert. It watches a symptom users feel. | SYMPTOM ALERT | YAML card draws on inside a device frame, the line "severity: page" lights up teal | UI: Prometheus alert rule `APIErrorBudgetFastBurn` | 6 |
| 12 | Burning budget fourteen times too fast, on a long and a short window, means page a human. | 14.4X BURN RATE | Giant "14.4x" slams in, two window bars (1h and 5m) draw under it, a bell icon rings | big number | 8 |
| 13 | Twenty-five minutes of outage used fifty-eight percent of the month's budget. | 58% BUDGET USED | A thin budget bar of 43 ticks fills 25 ticks in teal, counter lands on 58% | big number | 5 |
| 14 | In the morning, a blameless postmortem. Timeline, causes, action items. | BLAMELESS REVIEW | Checklist draws on: Timeline, Causes, Action items, each box ticks teal in turn | checklist | 5 |
| 15 | Every action gets an owner and a date. No names. No blame. | OWNER + DATE | Two checklist rows gain a small user icon and a calendar tick; the word "blame" is struck through | checklist | 6 |
| 16 | Next time, that failure cannot happen, or an alert catches it early. | FAILURE LOOP CLOSED | A shield over the API box, and a loop arrow closing back into the pipeline | drawing | 6 |
| 17 | Reliability is a number, a method, and a habit. | NUMBER METHOD HABIT | Three labels land one by one, then fade to leave a single dot | drawing | 5 |

**Held question:** What do you do with your 43 minutes?
**What the viewer keeps:**
1. 99.9% allows about 43 minutes of downtime a month.
2. Save the evidence, then undo the last change, then investigate.
3. Write the postmortem about the system, not the person.

**Who shares it:** Send this to someone who reboots first.
**Comment question:** What target does your service promise? Does anyone know?

**Payoff line:** RELIABILITY IS A NUMBER / measure it, spend it, learn from every outage
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** 43 minutes. That is all the downtime a 99.9% SLO allows per month. Here is how to spend it: capture first, roll back, then write it up without blame.
**On-screen terms:** SLO, error budget, 99.9%, 43 minutes, burn rate, 14.4x, reboot, evidence, df -h, lsof +L1, kubectl rollout undo, rollback, postmortem, blameless, action items
