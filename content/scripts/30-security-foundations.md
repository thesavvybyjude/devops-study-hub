---
module: security-foundations
title: "We Have a Firewall" Is Not a Security Plan
length: 96
hook_style: myth vs fact
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Myth: "We have a firewall, so we are safe." | MYTH | The word SAFE draws on in white, then a hard teal strike-through slashes it | drawing | 5 |
| 2 | Fact: one lock is one point of failure, and every lock eventually fails. | FACT | Versus split: left, a single padlock cracks open; right, five nested padlocks, one cracks and four light up | versus split | 6 |
| 3 | You ship a shop app with one firewall and one shared admin login. | ONE LOCK | Five laptops, all joined by one admin key to the server | drawing | 6 |
| 4 | Then a secret key slips into Git, and nobody notices for weeks. | LEAKED KEY | A key icon drops into a commit; a calendar flips fast | terminal punch-in: `git push` with a .env file | 6 |
| 5 | Where should that key have been stopped? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 6 | So build layers. First, least privilege: every account gets only the access its job needs. | LEAST PRIVILEGE | Five keys shrink to five narrow keys, each tied to one door | checklist with first tick | 7 |
| 7 | Then default deny. The firewall blocks everything except the ports you actually serve. | DEFAULT DENY | Terminal types the commands, then 22, 80 and 443 light teal, all other ports stay dim | terminal: `sudo ufw default deny incoming` then `sudo ufw status verbose` | 6 |
| 8 | Next, shift left. A hook scans every commit for secrets before it lands in history. | SHIFT LEFT | A commit slides toward Git, a gate drops in front of it and stamps FAILED | terminal: `pre-commit run --all-files` | 7 |
| 9 | The pipeline scans each image. A high severity finding fails the build. | FAIL THE BUILD | CI pipeline boxes in a row, the scan box flashes, the line turns red then stops | terminal: `trivy image --severity HIGH,CRITICAL --exit-code 1 python:3.12-slim` | 6 |
| 10 | Cloud keys become short-lived. The job proves who it is, and gets a token that expires. | SHORT-LIVED KEYS | A badge goes in, a token with a countdown comes out, empties and fades | diagram: CI job, OIDC, cloud role | 7 |
| 11 | Logs flow into one place. A spike in failed logins raises an alert. | DETECT FAST | Log lines stream into one box; a bar chart spikes and a bell pulses | diagram: host, SIEM, alert | 6 |
| 12 | Backups follow three, two, one. And you test the restore, because untested backups are hope. | 3-2-1 + RESTORE | Digits 3, 2, 1 stamp in; a stopwatch runs during the restore | terminal: `restic -r /mnt/backupdisk/repo restore latest --target /tmp/restore-test` | 7 |
| 13 | Months later, one control fails, as controls do. | ONE FAILS | A single padlock in the layered stack cracks and goes dark | drawing | 4 |
| 14 | The next layer catches it, the alert fires, and the damage stays small. | LAYER HOLDS | The three remaining padlocks light up; a small red blast stays inside one tiny box | diagram: segmented network, one box isolated | 6 |
| 15 | Prevent. Detect. Recover. Always assume something will fail. | 3 JOBS | Three words stack down the screen with a tick each, the last tick lands on beat | checklist | 4 |
| 16 | Security Plus gives you the words. Your pipeline gives you the practice. | SECURITY+ TO PIPELINE | Exam-style card slides into a pipeline of boxes and locks into place | big number: "5 DOMAINS, 1 PIPELINE" | 6 |

**Held question:** What happens when the lock fails?
**What the viewer keeps:**
1. Assume every control fails one day, so use layers.
2. Give the least access, and deny by default.
3. Prevent, detect, recover, and test the recovery.

**Who shares it:** Send this to someone who says "we have a firewall".
**Comment question:** If your best lock failed tonight, what would catch it?

**Payoff line:** LAYERS BEAT LOCKS / Prevent, detect, recover, and test the restore.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** One firewall is not a security plan. Here is the layered way, from least privilege to tested backups, in 80 seconds. #devops #security #securityplus
**On-screen terms:** firewall, defence in depth, least privilege, default deny, ufw, shift left, pre-commit, gitleaks, Trivy, OIDC, short-lived credentials, SIEM, 3-2-1 backups, restic, RTO, Security+ SY0-801
