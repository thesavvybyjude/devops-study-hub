---
module: spec-driven-dev
title: The spec the agent cannot argue with
length: 95
hook_style: result-first big number
character: Halima
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | The AI wrote the feature in one minute. It made three decisions nobody asked for. | 3 HIDDEN CHOICES | Code pours onto the screen; three lines glow red | big number: 1 minute, 3 guesses | 7 |
| 2 | Halima gave it one sentence: add a rate limiter. | ONE SENTENCE | Halima types one line; the agent icon starts to spin | terminal: "add a rate limiter" | 4 |
| 3 | The agent guesses a limit, a status code, and what happens when Redis is down. | GUESSES | Three question marks pop above the agent | diagram: agent with three guesses | 5 |
| 4 | So she writes a spec first. One sentence per rule. | SPEC FIRST | A page draws on, line by line | UI: requirements.md | 5 |
| 5 | If a client creates more than ten links a minute, then the system shall answer 429. | EARS | The if-then words light up emerald in the sentence | UI: requirements.md, line R3.1 | 6 |
| 6 | Every rule gets an ID. Every test carries that ID in its name. | R3.1 = TEST | A line draws between R3.1 and test underscore R3 underscore 1 | split: spec line and test name | 5 |
| 7 | A ten line script compares the two lists. | TRACE | Two lists slide together and one row stays unmatched | terminal: `python3 tools/trace.py` | 5 |
| 8 | Not covered: R3.2. Exit code one. The build is red. | NOT COVERED | A red badge flashes and the exit number flips to 1 | terminal: `NOT COVERED: R3.2` | 5 |
| 9 | She writes the missing test, and the agent builds against it. | AGENT BUILDS | The robot icon works through a short task list, ticks appearing | UI: tasks.md | 5 |
| 10 | She does not trust its summary. She runs the tests herself. | RUN IT YOURSELF | The robot says all passed, Halima's hand pushes it aside | terminal: `python3 -m pytest -q tests` | 5 |
| 11 | It says: done, all tests pass. Do you believe it? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 12 | The agent added a library nobody asked for. That needs a decision record, or it goes. | NO SILENT CHOICES | A package card appears and is struck out | diff: requirements.txt gains a line | 6 |
| 13 | The API has a contract. Rename one field, and the contract test fails. | CONTRACT | A field name flips and a red failure card slides in | terminal: `jsonschema.exceptions.ValidationError` | 6 |
| 14 | Specs rot when code changes alone. So the spec commit comes first. | SPEC FIRST, CODE SECOND | Two commit dots on a line, the spec dot left of the code dot | terminal: `git log --reverse` | 5 |
| 15 | Decisions get an ADR. Never edited. Superseded by a newer one. | ADR | A document card is stamped superseded and a new one slides in | UI: docs/adr folder | 5 |
| 16 | CI checks the contract, the coverage and the tests on every pull request. | CI GATE | Three ticks line up in a row under a merge button | UI: GitHub pull request checks | 6 |
| 17 | Now the count reads seven of seven. | 7 OF 7 | The 6 flips to 7, the red dot turns emerald | big number: 7 / 7 | 4 |
| 18 | The agent is fast. The spec is what makes fast safe. | THE POINT | The robot icon runs along a track the spec has drawn | world scene | 4 |

**Held question:** How do you stop it from guessing?
**What the viewer keeps:**
1. Write one sentence per rule, and give each rule a number.
2. Every rule has a test with the same number.
3. Run the tests yourself, and question anything extra.

**Who shares it:** Send this to someone who lets an agent write their code.
**Comment question:** What did an AI decide for you without asking?

**Payoff line:** THE SPEC IS THE BRAKE AND THE MAP / fast only helps when it is checkable
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** From the Digital Study Hub: spec-driven development with real code you can run.
**On-screen terms:** requirements, EARS, traceability, ADR, OpenAPI, contract test, Spec Kit, constitution, spec drift, tasks
**Motion notes:**
- Beat 1 is the hook: the code arrives very fast, then freezes as the three red lines light up.
- Beat 17 is the rhyme of beat 1: the same layout, with 7 / 7 and an emerald dot, so the payoff lands without a word of explanation.
- Act break at beat 9: the move from writing the spec to using an agent resets the framing.
- Beat 13 punches in hardest: the field rename and the red card arrive together.
