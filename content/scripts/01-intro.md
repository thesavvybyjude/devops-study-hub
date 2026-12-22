---
module: intro
title: The wall that DevOps knocks down
length: 92
hook_style: mistake + metaphor
character: Tunde
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Tunde throws his code over a wall. | THE MISTAKE | Faceless white stick figure Tunde hurls a glowing code block over a tall dot-grid wall | world scene | 3 |
| 2 | Ops catches it. The server is different. It breaks at night, and Ops gets the blame. | WORKS ON MY LAPTOP | Split screen: laptop shows a green tick, server shows a red cross; a struck-through "works on my machine" caption | versus split: laptop vs server | 6 |
| 3 | That wall has a name. The wall of confusion. How do you knock it down? | WALL OF CONFUSION | Wall line-art draws on, Dev and Ops pill labels sit on either side | diagram: Dev, wall, Ops | 7 |
| 4 | DevOps removes it. One team. One goal. Small, safe changes. | ONE TEAM | The wall crumbles into dots; both stick figures hold the same emerald flag | world scene | 4 |
| 5 | Now the work is a loop. Plan, code, build, test, release, deploy, operate, monitor. | THE LOOP | Eight nodes draw on in a ring, an emerald token laps the loop, Monitor arrow feeds back to Plan | diagram: lifecycle loop | 6 |
| 6 | Tunde commits a small change, with a clear message. | SMALL COMMIT | Terminal punches in, text types out, glowing frame | terminal: `git commit -m "feat: add /health"` | 4 |
| 7 | He pushes. A machine builds and tests it in minutes, not weeks. | AUTO TESTS | Terminal line, then a push arrow flies to a cloud robot that checks items off | terminal: `git push origin main` | 5 |
| 8 | A failing test turns the check red before any human even looks. | RED CHECK | Green tick flips to a red cross, the pipeline gate glows emerald as it blocks the merge | UI: GitHub Actions run, unit tests failing | 5 |
| 9 | Quick question. Which is safer: one big release a month, or ten tiny ones a day? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 9 |
| 10 | Next, he packages the app as a container image. | CONTAINER | Terminal punch-in, the app drops into a box with a thin emerald outline | terminal: `docker build -t hello-api:0.1 .` | 4 |
| 11 | The same image runs on his laptop, on staging, on prod. | BUILD ONCE | One box is copied along three environment pills, version badge v0.1 stays the same | diagram: artifact promoted dev, staging, prod | 5 |
| 12 | He runs it, calls health, and it answers ok. | IT ANSWERS | Typed commands, response line pulses emerald | terminal: `docker run -d --name hello -p 8080:8080 hello-api:0.1` then `curl -s localhost:8080/health` prints ok | 5 |
| 13 | Works on my machine becomes works on every machine. | EVERY MACHINE | Struck-through "my machine" is replaced by a row of identical laptops and servers | versus split: before and after | 5 |
| 14 | Four numbers tell him whether it is working. | FOUR NUMBERS | A giant glowing 4 scales in and splits into four pills | big number: 4 | 3 |
| 15 | Deployment frequency. Lead time. Change failure rate. Time to restore. | DORA METRICS | Four items tick onto a checklist, first two tagged speed, last two tagged stability | checklist | 6 |
| 16 | Elite teams are faster and more stable. Speed and safety are not a trade-off. | FAST AND STABLE | Two emerald lines rise together on a dot-grid chart | diagram: two rising lines | 5 |
| 17 | When something breaks, the review asks one thing: how did our system let this happen? Not who. | BLAMELESS | Team stick figures sit round a table; a "who?" pill fades out, "how?" glows | world scene | 6 |
| 18 | DevOps is culture first. Tools come second. | CULTURE FIRST | Tunde and Ops walk side by side along the loop line | world scene | 4 |

**Held question:** How do you knock the wall down?
**What the viewer keeps:**
1. DevOps means one team owns the change from idea to production.
2. Small changes are easier to check and easier to undo.
3. Four numbers show progress: how often, how fast, how many fail, how quickly you recover.

**Who shares it:** Send this to a developer and an operations person who do not talk.
**Comment question:** Where is the wall in your team?

**Payoff line:** NO MORE WALL / Culture first, tools second.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Tunde stopped throwing code over the wall. Here is the whole DevOps idea in under 90 seconds: a shared goal, a loop, a pipeline and four numbers that matter.
**On-screen terms:** DevOps, wall of confusion, lifecycle loop, git commit, git push, CI, container image, docker build, docker run, curl, deployment frequency, lead time, change failure rate, time to restore service, blameless review
**Motion notes:**
- Beat 1 is the punch: the code block hits the wall with a hard thud and a single emerald flash.
- Act break at beat 4: the wall crumbles into dots, and the music opens up from sparse to steady.
- Beats 6 and 7 punch in terminal text word by word, in time with the VO.
- Beat 8 flips green to red in one frame, then the emerald glow on the gate settles.
- Beat 14 big number lands hard, then beats 15 and 16 stay calm so the claim can be read.
