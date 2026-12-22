---
module: projects
title: Ten tutorials. Zero proof.
length: 88
hook_style: self-interview question
character: Ngozi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Ten tutorials finished. Then the interviewer asks: what did you build? | WHAT DID YOU BUILD? | Ten finished badges in a row; one chair, one question mark | world scene | 5 |
| 2 | Ngozi goes silent. She knows ten tools, and she has nothing to show. | NOTHING CONNECTED | Ten loose white squares drift apart around her, then freeze. | diagram of ten scattered boxes | 6 |
| 3 | So she builds one app. Statusboard: a page, an API, a database. | ONE APP | Three boxes snap into a row, joined by drawing arrows. | diagram: web, API, Postgres | 5 |
| 4 | Every project gets a proof line before she writes any code. | PROOF LINE | A big emerald checkmark stamps over the boxes. | big number "1 command" | 4 |
| 5 | One command. One expected answer. | EXPECTED OUTPUT | Terminal punch-in types the command; JSON appears. | terminal: curl -fsS localhost:8080/api/health shows {"status":"ok"} | 5 |
| 6 | She climbs in order. Run it, containerize, CI, deploy, cluster, monitor. | THE LADDER | Stick figure climbs a ladder, each rung lighting emerald in turn. | diagram: staged ladder | 6 |
| 7 | After each proof passes, she tags it. | SAVE POINT | A tag label snaps onto a commit dot on a timeline. | terminal: git tag project-03-ci | 4 |
| 8 | Then the pipeline gets a gate. She commits a fake key on purpose. | FAKE KEY | Split screen: a green scanner that reports versus a red one that blocks. | versus split: exit-code 0 vs exit-code 1 | 6 |
| 9 | The build goes red. That is the gate working. | BUILD BLOCKED | Red cross pulses on the pull request; the merge button greys out. | UI shot: GitHub "Merging is blocked" in a thin frame | 5 |
| 10 | She is happy that the build failed. Why? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 11 | Next, she breaks it on purpose. She stops the API. | BREAK IT | Her figure pulls a plug; the API box fades out. | terminal: docker compose stop api | 5 |
| 12 | Monitoring turns red. She starts it again, and it recovers. | ALERT, RECOVER | The status dot flips red, then back to emerald. | diagram: Prometheus alert bell ringing | 5 |
| 13 | Then she restores a backup into a throwaway container. | RESTORE DRILL | A database cylinder copies itself into a small box; a row count counts up. | terminal: pg_dump and psql row count | 5 |
| 14 | Now she checks the list. Proof, tag, gate, alert, and a tested restore. | FIVE CHECKS | Five lines tick off with emerald checks, one every second. | checklist | 6 |
| 15 | Her README has a diagram, the proof commands, and what broke. | THE README | A document draws on, headings first, with a Mermaid diagram inside. | UI shot: GitHub README in a thin frame | 5 |
| 16 | The image shrank from 1.1 gigabytes to 140 megabytes. | REAL NUMBERS | The two numbers slam in, the first struck through. | big number: 1.1 GB to 140 MB | 5 |
| 17 | Next interview, Ngozi answers in two minutes. | TWO MINUTES | Ngozi faces the interviewer figure; a timer ring completes in emerald. | world scene | 5 |

**Held question:** What will she show next time?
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
**Motion notes:**
- Beat 1 and beat 17 mirror each other: same stage, but the question mark at the start turns into the emerald timer ring at the end.
- Beat 5 punches in hard on the terminal output; the JSON snaps in with a small screen shake.
- Beat 8 is the act break: the split screen wipes from grey to emerald-versus-red to mark the shift from building to testing.
- Beat 16 uses a word-by-word caption smash on "1.1 GB" struck through, then "140 MB" glowing.
- Cut a tick sound on every checklist line in beat 14, one per second.
