---
module: projects
title: Ten tutorials. Zero proof.
length: 83
hook_style: self-interview question
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Ten tutorials finished. Then the interviewer asks: what did you build? | WHAT DID YOU BUILD? | Ten finished badges in a row; one chair, one question mark | drawing | 5 |
| 2 | You go silent. You know ten tools, and you have nothing to show. | NOTHING CONNECTED | Ten loose squares drift apart, then stop | diagram of ten scattered boxes | 6 |
| 3 | So build one app. Statusboard: a page, an API, a database. | ONE APP | Three boxes snap into a row, joined by drawing arrows. | diagram: web, API, Postgres | 5 |
| 4 | Every project gets a proof line before you write any code. | PROOF LINE | A big teal checkmark stamps over the boxes. | big number "1 command" | 5 |
| 5 | One command. One expected answer. | EXPECTED OUTPUT | Terminal card draws on types the command; JSON appears. | terminal: curl -fsS localhost:8080/api/health shows {"status":"ok"} | 3 |
| 6 | Climb in order. Run it, containerize, CI, deploy, cluster, monitor. | THE LADDER | A ladder; each rung lights in turn | diagram: staged ladder | 5 |
| 7 | After each proof passes, tag it. | SAVE POINT | A tag label snaps onto a commit dot on a timeline. | terminal: git tag project-03-ci | 3 |
| 8 | Then the pipeline gets a gate. Commit a fake key on purpose. | FAKE KEY | Split screen: a green scanner that reports versus a red one that blocks. | versus split: exit-code 0 vs exit-code 1 | 6 |
| 9 | The build goes red. That is the gate working. | BUILD BLOCKED | Red cross pulses on the pull request; the merge button greys out. | UI shot: GitHub "Merging is blocked" in a thin frame | 5 |
| 10 | You are happy that the build failed. Why? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 11 | Next, break it on purpose. Stop the API. | BREAK IT | A plug pulls out, and the API box fades | terminal: docker compose stop api | 4 |
| 12 | Monitoring turns red. Start it again, and it recovers. | ALERT, RECOVER | The status dot flips red, then back to teal. | diagram: Prometheus alert bell ringing | 5 |
| 13 | Then restore a backup into a throwaway container. | RESTORE DRILL | A database cylinder copies itself into a small box; a row count counts up. | terminal: pg_dump and psql row count | 4 |
| 14 | Now check the list. Proof, tag, gate, alert, and a tested restore. | FIVE CHECKS | Five lines tick off with teal checks, one every second. | checklist | 6 |
| 15 | Your README has a diagram, the proof commands, and what broke. | THE README | A document draws on, headings first, with a Mermaid diagram inside. | UI shot: GitHub README in a thin frame | 5 |
| 16 | The image shrank from 1.1 gigabytes to 140 megabytes. | REAL NUMBERS | The two numbers slam in, the first struck through. | big number: 1.1 GB to 140 MB | 5 |
| 17 | Next interview, you answer in two minutes. | TWO MINUTES | A two-minute ring completes, with a tick inside | drawing | 4 |

**Held question:** What will you show next time?
**What the viewer keeps:**
1. Write the proof before the code: one command, one expected answer.
2. Break it on purpose, and restore it.
3. A README shows a diagram, the proof and what went wrong.

**Who shares it:** Send this to someone on tutorial number eleven.
**Comment question:** What is one command that proves your project works?

**Payoff line:** PROVE IT / Every project ends with a command that says it works.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Ten tutorials won't get you hired. One project with proof, gates and a restore drill will.
**On-screen terms:** Statusboard, proof line, git tag, Trivy, exit-code 1, gitleaks, branch protection, docker compose, Prometheus, pg_dump, RPO, RTO, README, ADR
