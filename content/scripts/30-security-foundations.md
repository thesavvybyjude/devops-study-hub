---
module: security-foundations
title: "We Have a Firewall" Is Not a Security Plan
length: 85
hook_style: myth vs fact
character: Chidi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Myth: "We have a firewall, so we are safe." | MYTH | The word SAFE draws on in white, then a hard emerald strike-through slashes it | world scene | 4 |
| 2 | Fact: one lock is one point of failure, and every lock eventually fails. | FACT | Versus split: left, a single padlock cracks open; right, five nested padlocks, one cracks and four glow | versus split | 5 |
| 3 | Meet Chidi. He ships a shop app with one firewall and one shared admin login. | ONE LOCK | Chidi at a laptop; five faceless figures all share one admin key line drawn to the server | world scene | 6 |
| 4 | Then a secret key slips into Git, and nobody notices for weeks. | LEAKED KEY | A key icon drops into a commit; a calendar flips fast | terminal punch-in: `git push` with a .env file | 5 |
| 5 | Where should that key have been stopped? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 5 |
| 6 | So he builds layers. First, least privilege: every account gets only the access its job needs. | LEAST PRIVILEGE | Five keys shrink to five narrow keys, each tied to one door | checklist with first tick | 6 |
| 7 | Then default deny. The firewall blocks everything except the ports he actually serves. | DEFAULT DENY | Terminal types the commands, then 22, 80 and 443 light emerald, all other ports stay dim | terminal: `sudo ufw default deny incoming` then `sudo ufw status verbose` | 5 |
| 8 | Next, shift left. A hook scans every commit for secrets before it lands in history. | SHIFT LEFT | A commit slides toward Git, a gate drops in front of it and stamps FAILED | terminal: `pre-commit run --all-files` | 6 |
| 9 | The pipeline scans each image. A high severity finding fails the build. | FAIL THE BUILD | CI pipeline boxes in a row, the scan box flashes, the line turns red then stops | terminal: `trivy image --severity HIGH,CRITICAL --exit-code 1 python:3.12-slim` | 5 |
| 10 | Cloud keys become short-lived. The job proves who it is, and gets a token that expires. | SHORT-LIVED KEYS | A robot figure hands over a badge, receives a token with a countdown that empties and fades | diagram: CI job, OIDC, cloud role | 6 |
| 11 | Logs flow into one place. A spike in failed logins raises an alert. | DETECT FAST | Log lines stream into one glowing box; a bar chart spikes and a bell pulses | diagram: host, SIEM, alert | 5 |
| 12 | Backups follow three, two, one. And Chidi tests the restore, because untested backups are hope. | 3-2-1 + RESTORE | Digits 3, 2, 1 stamp in; a stopwatch runs during the restore | terminal: `restic -r /mnt/backupdisk/repo restore latest --target /tmp/restore-test` | 6 |
| 13 | Months later, one control fails, as controls do. | ONE FAILS | A single padlock in the layered stack cracks and goes dark | world scene | 4 |
| 14 | The next layer catches it, the alert fires, and the damage stays small. | LAYER HOLDS | The three remaining padlocks glow; a small red blast stays inside one tiny box | diagram: segmented network, one box isolated | 6 |
| 15 | Prevent. Detect. Recover. Always assume something will fail. | 3 JOBS | Three words stack down the screen with a tick each, the last tick lands on beat | checklist | 5 |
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
**Motion notes:**
- Beat 1 to 2 is the hook: the strike-through slash lands on the word "Fact", then the split screen punches in on the beat.
- Act break after beat 3 ("one lock"): music drops, then rebuilds as the first layer is added in beat 6.
- Terminal beats 7, 8 and 9 punch in with a thin emerald device frame, and the output line that matters glows (Default: deny, FAILED, exit code 1).
- Beat 13 is the quiet beat: cut audio for a second as the padlock cracks, then the layers answer in beat 14.
- Beat 16 holds on the payoff line with captions finishing word by word, then the CTA card draws on.
