---
module: roadmap
title: Four certificates, an empty GitHub, and the map that fixed it
length: 98
hook_style: myth vs fact
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Myth: collect enough certificates and the job offers will follow. | MYTH | Four certificate cards stack up on a desk; the word MYTH stamps in above them | drawing | 5 |
| 2 | You have four certificates, and an empty GitHub. | EMPTY REPO | The stack of cards rises on the left; on the right a thin-framed repo page draws on with zero commits and a flat grey graph | drawing | 4 |
| 3 | In the interview they ask: walk me through your pipeline. You freeze. | THE FREEZE | An empty chair under a spotlight; a question mark draws on above it | drawing | 6 |
| 4 | Fact: a certificate is a receipt. A project is the proof. | RECEIPT VS PROOF | Screen splits: a paper receipt on the left, a green-ringed repo with a pipeline tick on the right; the right side lights up teal | versus split | 5 |
| 5 | Be honest. If someone asked you today, what could you show? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 6 | So follow a map instead. Eight phases, and each one stands on the one below. | EIGHT PHASES | Eight pill boxes draw on in a ladder, one stacked on the next, Foundations at the bottom; a line climbs through them | diagram | 7 |
| 7 | Linux and networking come first, because they explain the errors every later tool throws. | ERRORS EXPLAINED | Terminal in a thin frame; the command is typed and the real error appears, then the word NETWORKING pulses beside it | terminal punch-in: `curl -sS localhost:8080/health` then `curl: (7) Failed to connect ... Connection refused` | 7 |
| 8 | Then Git, Docker, pipelines, cloud, Kubernetes, monitoring, security. | THE STACK | Seven checklist rows tick on one by one in time with the words, each with a small line icon | checklist | 4 |
| 9 | Build one tiny status board app, and take it through every phase. | ONE APP | Terminal frame; `make test` runs and the line OK lights teal; a small statusboard box draws on beside it | terminal punch-in: `make test` ending in `OK` | 6 |
| 10 | Each lesson ends with a lab that adds one layer to the same repository. | SAME REPO | Folder tabs for Docker, Kubernetes and monitoring snap onto one growing repo tree | drawing | 7 |
| 11 | A tracker marks a module built only when evidence exists, such as a repo link. | EVIDENCE RULE | Terminal frame showing a YAML file; the status todo is struck through and replaced by built only after an evidence line fills in | terminal punch-in: `skills.yaml` with `status: built` and a filled `evidence:` field | 7 |
| 12 | Before the repo goes public, gitleaks scans the whole Git history for keys. | SCAN HISTORY | Terminal frame; the scan command types, a progress line sweeps, then the exit code 0 appears in teal | terminal punch-in: `gitleaks detect --source .` then `echo $?` printing `0` | 6 |
| 13 | The minimum path is about one hundred and forty hours. Enough to start applying. | 140 HOURS | The number 140 counts up large in the centre of the board, then shrinks into a pill reading HOURS | big number | 7 |
| 14 | Months later, the same interviewer asks the same question. | SAME QUESTION | The same chair and the same question mark; this time an open laptop sits in front of it | drawing | 5 |
| 15 | Now you open your repository. Here is the code, here is the pipeline run, here is the dashboard. | HERE IS PROOF | Three cards draw on: repo, green pipeline run, line chart; each gets a tick as she names it | checklist | 8 |
| 16 | You do not list tools. You tell the story of one app. | ONE STORY | One line joins laptop, pipeline and cluster in a single stroke | drawing | 6 |

**Held question:** What will you say when they ask again?
**What the viewer keeps:**
1. Follow the order; each phase explains the next.
2. Take one small app through every phase.
3. A lesson counts as done when you can show it.

**Who shares it:** Send this to a friend who collects certificates.
**Comment question:** What is the one project you would show today?

**Payoff line:** ONE PROJECT BEATS FOUR CERTIFICATES / Build it in order. Prove it with a repo.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Four certificates and an empty GitHub is not a plan. Follow the map, build one app through every phase, and let the repo do the talking.
**On-screen terms:** roadmap, eight phases, Linux, networking, Git, Docker, CI/CD pipeline, Kubernetes, skills tracker, evidence, gitleaks, status board, 140 hours
