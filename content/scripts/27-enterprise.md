---
module: enterprise
title: The Friday Change Form
length: 90
hook_style: POV
character: Ngozi
---

**Topic tag:** DEVOPS 23 / ENTERPRISE

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You are Ngozi, an engineer at a bank. Your fix is ready today. | YOU ARE NGOZI | Stick figure at a desk, glowing emerald laptop; dots ripple outward | world scene | 5 |
| 2 | But the approval board meets in three days. | WAITING | Calendar days flip one by one; the number counts down | big number: 3 DAYS | 4 |
| 3 | Your change form sits in an inbox. Nobody can say who approved last month's outage. | NO EVIDENCE | Paper forms stack up beside a question mark over a stick figure | world scene | 6 |
| 4 | So you let the pipeline carry the proof. Every pull request needs a ticket ID. | TICKET REQUIRED | A PR title line draws on; the check turns red, then green after the ID is added | terminal: ticket-check.yml, grep -Eq '(#[0-9]+\|[A-Z]+-[0-9]+)' | 6 |
| 5 | CODEOWNERS sends risky files to named reviewers. | NAMED REVIEWERS | Folder tree; /src/auth/ glows emerald and a security pill snaps on | UI: GitHub review request panel | 5 |
| 6 | Tests and scans run alone. Any failure stops the line. | STOP THE LINE | Boxes connect left to right; one turns red and the belt halts | diagram: PR to tests to scan to gate | 5 |
| 7 | Now sort the change. A certificate renewal is standard. Pre-approved, no meeting. | STANDARD CHANGE | Screen splits into three lanes; the cert token slides down the fast lane | versus split: standard / normal / emergency | 6 |
| 8 | A database migration is normal. A named person approves the production gate. | NORMAL CHANGE | Pipeline pauses at a padlock; an approve button is pressed and the lock opens | UI: GitHub environment "production" waiting for review | 6 |
| 9 | A live outage is an emergency. Fast path now, paperwork after. | EMERGENCY | Red pulse on the world grid; a figure sprints through a short corridor | world scene | 5 |
| 10 | After each deploy, a script asks every server for its version. One old server turns the pipeline red. | VERSION CHECK | Three server icons; one shows the old hash and blinks red | terminal: ./verify_version.sh a1b2c3 web1 web2 web3 | 7 |
| 11 | Knight Capital missed one server in 2012. It cost about 440 million dollars. | ONE SERVER | The number counts up and the lone server glows | big number: $440M | 5 |
| 12 | Then you count. Deployments per week, straight from the GitHub CLI. | COUNT DEPLOYS | Command types on; weekly counts print one line at a time | terminal: gh run list --workflow deploy.yml --status success | 6 |
| 13 | Add lead time, failure rate and recovery time. Four numbers, no opinions. | FOUR NUMBERS | Four checklist items tick on; each metric pill lands on a dashboard frame | checklist: DORA metrics | 6 |
| 14 | Your value stream shows five days of work in forty-five. That is eleven percent. | 11% EFFICIENT | A long bar with tiny emerald work blocks and big grey waiting gaps | big number: 5 / 45 | 6 |
| 15 | The delay was never the code. It was the queue for approval. | FIND THE QUEUE | The longest grey gap pulses; an arrow points at it | diagram: value stream map | 5 |
| 16 | Control and speed stop fighting when the pipeline writes the evidence. | PIPELINE WRITES PROOF | Wide shot: all the earlier pieces assemble into one glowing emerald line to production | world scene | 7 |

**Payoff line:** THE PIPELINE IS THE PROOF / Control and speed stop fighting.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Your change board meets once a week. Your pipeline can prove every change, every day. Ngozi's POV on enterprise DevOps.
**On-screen terms:** CAB, RFC, ticket ID, CODEOWNERS, standard change, normal change, emergency change, environment: production, verify_version.sh, gh run list, DORA, lead time, change failure rate, value stream map
**Motion notes:**
- Beat 2 and beat 14 punch in hard: the big numbers slam on with a short screen shake and an emerald flash.
- Act break after beat 3 (problem) and after beat 9 (the three change types); switch the dot-grid brightness down for one second each time.
- Beat 6 stops mid-motion when the red box appears, then restarts on the next beat for a clear beat of silence.
- Beat 10 and 11 cut together: the blinking red server becomes the 440 million number.
- The final beat re-uses shapes from beats 4 to 13 so the viewer sees the whole pipeline at once.
