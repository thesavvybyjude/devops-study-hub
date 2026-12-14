---
module: cicd
title: Green pipeline, 23 vulnerabilities
length: 78
hook_style: caught mistake (struck-through wrong thing)
character: Tunde
---

**Topic tag:** DEVOPS 09 / CI-CD

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Tunde's pipeline is green. ~~Safe to ship.~~ | SAFE TO SHIP? | Stick figure Tunde smiles at a glowing green check; the words "Safe to ship" draw on, then a line strikes through them | world scene | 4 |
| 2 | Wrong. His image has twenty-three known vulnerabilities. | 23 CVES | Big number 23 slams in, emerald turns red for one beat | big number | 4 |
| 3 | The scanner ran. It only reported. | REPORT ONLY | Trivy output scrolls inside a thin glowing device frame | terminal: `trivy image --severity CRITICAL,HIGH demo:v1` | 4 |
| 4 | The step used exit code zero. Zero means carry on. | EXIT CODE 0 | The line `exit-code: '0'` highlights; a token slides past a gate without stopping | terminal punch-in on workflow YAML | 5 |
| 5 | A tool that reports is a dashboard. A tool that fails the job is a gate. | DASHBOARD VS GATE | Split screen: left a monitor with numbers, right a barrier that drops | versus split | 6 |
| 6 | So Tunde changes one line. Exit code one. | EXIT CODE 1 | Zero morphs into one on the YAML; emerald underline draws | terminal punch-in: `exit-code: '1'` and `severity: 'CRITICAL,HIGH'` | 5 |
| 7 | Now the pipeline stages are in order. Lint, secrets, build, scan. | PIPELINE ORDER | Four pill boxes connect left to right with line art drawing on | diagram: lint, gitleaks, build, trivy, push | 5 |
| 8 | He pushes. Trivy finds the old base image. The job turns red. | JOB FAILS | Run graph appears; the Trivy node pulses red, the rest stays grey | UI shot: GitHub Actions run graph | 5 |
| 9 | Push and deploy both need the scan, so deploy is skipped. | DEPLOY SKIPPED | Arrow from scan to deploy snaps; deploy node fades with a "skipped" pill | diagram with needs arrows | 4 |
| 10 | Tunde upgrades the base to Python three point twelve slim. | NEW BASE IMAGE | Dockerfile line `FROM python:3.8` is struck, `FROM python:3.12-slim` types in | terminal: Dockerfile in editor | 5 |
| 11 | Rebuild. Rescan. Push. Green, and this time it means something. | GREEN FOR REAL | Three quick terminal commands, then the check turns emerald | terminal: `trivy image --severity CRITICAL,HIGH --exit-code 1 demo:v2` | 6 |
| 12 | Add Gitleaks, so a leaked key stops the build too. | SECRETS GATE | Key icon drops into a funnel and a red bar appears | terminal: `gitleaks detect --source . --exit-code 1` | 4 |
| 13 | Add branch protection, so nobody can skip the checks. | NO SKIPPING | Checklist ticks: pull request, required check, one reviewer | checklist: branch rule settings | 5 |
| 14 | Every push meets the same robot, on a clean machine. | SAME ROBOT | Many small stick figures push commits into one waiting robot silhouette | world scene | 5 |
| 15 | Now Tunde knows the rule. | THE RULE | Tunde taps the gate; it holds | world scene | 4 |
| 16 | A scanner only protects you when it can fail the build. | GATE, NOT DASHBOARD | Final claim draws on in large letters | big number / text | 7 |

**Payoff line:** A SCANNER MUST FAIL THE BUILD / Exit code one turns a report into a gate.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Green pipeline, 23 vulnerabilities. One line turned Tunde's scanner from a dashboard into a gate. Exit code one. #DevOps #CICD #GitHubActions
**On-screen terms:** CI/CD, GitHub Actions, Trivy, exit-code, severity, CRITICAL,HIGH, needs, Gitleaks, branch protection, quality gate, CVE
**Motion notes:**
- Beat 1 is the hook: the strike-through must land on the word "Safe" within the first second, with a soft click sound.
- Beat 2 is the first impact moment: the number 23 slams in with a screen shake and a one-frame red flash.
- Beat 5 is the act break: the split screen divides the world into "before" and "after", and everything after it is emerald-lit.
- Beat 6 punches in on the zero morphing into one; hold the frame for half a second.
- Beat 8 and 9 use the same run-graph layout so the eye sees the deploy node fade without re-reading the screen.
