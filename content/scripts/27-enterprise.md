---
module: enterprise
title: The Friday Change Form
length: 101
hook_style: POV
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You are an engineer at a bank. Your fix is ready today. | READY TODAY | A laptop with a tick on its screen; ripples spread out from it | drawing | 6 |
| 2 | But the approval board meets in three days. | WAITING | Calendar days flip one by one; the number counts down | big number: 3 DAYS | 4 |
| 3 | Your change form sits in an inbox. Nobody can say who approved last month's outage. | NO EVIDENCE | Paper forms stack up beside a question mark | drawing | 7 |
| 4 | So you let the pipeline carry the proof. Every pull request needs a ticket ID. | TICKET REQUIRED | A PR title line draws on; the check turns red, then green after the ID is added | terminal: ticket-check.yml, grep -Eq '(#[0-9]+\|[A-Z]+-[0-9]+)' | 7 |
| 5 | CODEOWNERS sends risky files to named reviewers. | NAMED REVIEWERS | Folder tree; /src/auth/ lights up teal and a security pill snaps on | UI: GitHub review request panel | 4 |
| 6 | Tests and scans run alone. Any failure stops the line. | STOP THE LINE | Boxes connect left to right; one turns red and the belt halts | diagram: PR to tests to scan to gate | 5 |
| 7 | Three changes are waiting. Which one really needs a meeting? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 8 | Now sort the change. A certificate renewal is standard. Pre-approved, no meeting. | STANDARD CHANGE | Screen splits into three lanes; the cert token slides down the fast lane | versus split: standard / normal / emergency | 6 |
| 9 | A database migration is normal. A named person approves the production gate. | NORMAL CHANGE | Pipeline pauses at a padlock; an approve button is pressed and the lock opens | UI: GitHub environment "production" waiting for review | 6 |
| 10 | A live outage is an emergency. Fast path now, paperwork after. | EMERGENCY | A red pulse, and an arrow racing down a short corridor | drawing | 5 |
| 11 | After each deploy, a script asks every server for its version. One old server turns the pipeline red. | VERSION CHECK | Three server icons; one shows the old hash and blinks red | terminal: ./verify_version.sh a1b2c3 web1 web2 web3 | 8 |
| 12 | Knight Capital missed one server in 2012. It cost about 440 million dollars. | ONE SERVER | The number counts up and the lone server lights up | big number: $440M | 6 |
| 13 | Then you count. Deployments per week, straight from the GitHub CLI. | COUNT DEPLOYS | Command types on; weekly counts print one line at a time | terminal: gh run list --workflow deploy.yml --status success | 5 |
| 14 | Add lead time, failure rate and recovery time. Four numbers, no opinions. | FOUR NUMBERS | Four checklist items tick on; each metric pill lands on a dashboard frame | checklist: DORA metrics | 6 |
| 15 | Your value stream shows five days of work in forty-five. That is eleven percent. | 11% EFFICIENT | A long bar with tiny teal work blocks and big grey waiting gaps | big number: 5 / 45 | 7 |
| 16 | The delay was never the code. It was the queue for approval. | FIND THE QUEUE | The longest grey gap pulses; an arrow points at it | diagram: value stream map | 6 |
| 17 | Control and speed stop fighting when the pipeline writes the evidence. | PIPELINE WRITES PROOF | Wide shot: all the earlier pieces assemble into one teal line to production | drawing | 5 |

**Held question:** How can control and speed both win?
**What the viewer keeps:**
1. Sort changes: standard, normal, emergency.
2. Let the pipeline collect the approvals and the proof.
3. Measure the waiting time; it is usually longer than the work.

**Who shares it:** Send this to someone waiting for an approval.
**Comment question:** How long does your simplest change take, from ready to live?

**Payoff line:** THE PIPELINE IS THE PROOF / Control and speed stop fighting.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Your change board meets once a week. Your pipeline can prove every change, every day. Enterprise DevOps from the inside.
**On-screen terms:** CAB, RFC, ticket ID, CODEOWNERS, standard change, normal change, emergency change, environment: production, verify_version.sh, gh run list, DORA, lead time, change failure rate, value stream map
