---
module: oncall-final
title: Three alarms at 2 a.m. You may fix only one.
length: 80
hook_style: you decide
character: Halima
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Three alarms ring at two in the morning. You can fix one. Which one? | PICK ONE | Three red bells on a dark screen, each with a label | world scene | 6 |
| 2 | A: a disk is eighty percent full. B: checkout fails for half of customers. C: a test server is down. | A, B OR C | Three cards flip over | diagram: three cards | 9 |
| 3 | Choose now. You will see the answer in a minute. | CHOOSE NOW | A three-second ring counts down | big number: 3 2 1 | 7 |
| 4 | Halima is on call. She wants to start with the first one that rang. | FIRST ONE? | Her hand moves to card A | world scene | 6 |
| 5 | Stop. Time of arrival tells you nothing. | STOP | A red line crosses the clock | world scene | 3 |
| 6 | Ask one question. Who is hurting right now? | WHO IS HURTING? | The three cards sort by number of people | diagram: people per card | 4 |
| 7 | B. Real customers, right now. So B is first. | B FIRST | Card B jumps to the top | diagram: ranked cards | 4 |
| 8 | Next surprise. She does not look for the cause. | NOT THE CAUSE | A detective puts down a magnifying glass | world scene | 4 |
| 9 | She stops the pain. A release went out at one fifty. She rolls it back. | STOP THE PAIN | A tape rewinds; errors fall | terminal: kubectl rollout undo deploy/checkout | 7 |
| 10 | Then she tells people. What they see, what we know, when we speak again. | TELL PEOPLE | A short message types on in three lines | diagram: status update, 3 lines | 6 |
| 11 | Stuck for fifteen minutes? She calls for help. That is not weakness. It is the job. | CALL | A second figure sits down beside her | world scene | 7 |
| 12 | Only now does she look for the cause, with everybody safe. | NOW THE CAUSE | The magnifying glass returns, in daylight | diagram: timeline | 5 |
| 13 | In the morning, they write what happened. No blame. One fix, one owner, one date. | NO BLAME | A page with three boxes | checklist: fix, owner, date | 7 |
| 14 | Did you pick B? Then you already think like on-call. | DID YOU? | Card B gets a tick | world scene | 5 |

**Held question:** Which alarm comes first?
**What the viewer keeps:**
1. Order problems by who is hurt, not by which rang first.
2. Stop the pain first, usually by rolling back; look for the cause later.
3. Update people in three lines: what you see, what we know, when we speak next.

**Who shares it:** Send this to someone with their first on-call shift this week.
**Comment question:** A, B or C? What did you pick, honestly?

**Payoff line:** WHO IS HURTING? / Rank by people, not by time.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Three alarms, one pair of hands. Here is how on-call engineers decide in ten seconds.
**Lessons that teach the rest:** What on-call means, The handover, The system map, Triage and severity, Mitigate first, First questions, Overlapping incidents, Communication, Roles, Safe changes and more
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 1 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
