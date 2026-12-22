---
module: cicd
title: Green pipeline, 23 vulnerabilities
length: 88
hook_style: caught mistake (struck-through wrong thing)
character: Tunde
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Tunde's pipeline is green. The code he just shipped has twenty-three known holes. | GREEN | Tunde smiles at a glowing green check; 23 small red dots appear behind it, one after another | world scene | 6 |
| 2 | The scanner found every one of them. So why did it say yes? | 23 CVES | Big number 23 slams in, emerald turns red for one beat | big number | 6 |
| 3 | The scanner ran. It only reported. | REPORT ONLY | Trivy output scrolls inside a thin glowing device frame | terminal: `trivy image --severity CRITICAL,HIGH demo:v1` | 4 |
| 4 | The step used exit code zero. Zero means carry on. | EXIT CODE 0 | The line `exit-code: '0'` highlights; a token slides past a gate without stopping | terminal punch-in on workflow YAML | 5 |
| 5 | One character in one file decides this. Which one? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 6 | A tool that reports is a dashboard. A tool that fails the job is a gate. | DASHBOARD VS GATE | Split screen: left a monitor with numbers, right a barrier that drops | versus split | 6 |
| 7 | So Tunde changes one line. Exit code one. | EXIT CODE 1 | Zero morphs into one on the YAML; emerald underline draws | terminal punch-in: `exit-code: '1'` and `severity: 'CRITICAL,HIGH'` | 5 |
| 8 | Now the pipeline stages are in order. Lint, secrets, build, scan. | PIPELINE ORDER | Four pill boxes connect left to right with line art drawing on | diagram: lint, gitleaks, build, trivy, push | 5 |
| 9 | He pushes. Trivy finds the old base image. The job turns red. | JOB FAILS | Run graph appears; the Trivy node pulses red, the rest stays grey | UI shot: GitHub Actions run graph | 5 |
| 10 | Push and deploy both need the scan, so deploy is skipped. | DEPLOY SKIPPED | Arrow from scan to deploy snaps; deploy node fades with a "skipped" pill | diagram with needs arrows | 4 |
| 11 | Tunde upgrades the base to Python three point twelve slim. | NEW BASE IMAGE | Dockerfile line `FROM python:3.8` is struck, `FROM python:3.12-slim` types in | terminal: Dockerfile in editor | 5 |
| 12 | Rebuild. Rescan. Push. Green, and this time it means something. | GREEN FOR REAL | Three quick terminal commands, then the check turns emerald | terminal: `trivy image --severity CRITICAL,HIGH --exit-code 1 demo:v2` | 6 |
| 13 | Add Gitleaks, so a leaked key stops the build too. | SECRETS GATE | Key icon drops into a funnel and a red bar appears | terminal: `gitleaks detect --source . --exit-code 1` | 4 |
| 14 | Add branch protection, so nobody can skip the checks. | NO SKIPPING | Checklist ticks: pull request, required check, one reviewer | checklist: branch rule settings | 5 |
| 15 | Every push meets the same robot, on a clean machine. | SAME ROBOT | Many small stick figures push commits into one waiting robot silhouette | world scene | 5 |
| 16 | Now Tunde knows the rule. | THE RULE | Tunde taps the gate; it holds | world scene | 4 |
| 17 | A scanner only protects you when it can fail the build. | GATE, NOT DASHBOARD | Final claim draws on in large letters | big number / text | 7 |

**Held question:** Why did the scanner say yes?
**What the viewer keeps:**
1. Exit code 0 means carry on; anything else stops the job.
2. A tool that only reports is a dashboard, not a gate.
3. Deploy must depend on the scan, and nobody may skip it.

**Who shares it:** Send this to someone proud of a green tick.
**Comment question:** Open your pipeline. Is your scanner allowed to say no?

**Payoff line:** A SCANNER MUST FAIL THE BUILD / Exit code one turns a report into a gate.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Green pipeline, 23 vulnerabilities. One line turned Tunde's scanner from a dashboard into a gate. Exit code one. #DevOps #CICD #GitHubActions
**On-screen terms:** CI/CD, GitHub Actions, Trivy, exit-code, severity, CRITICAL,HIGH, needs, Gitleaks, branch protection, quality gate, CVE
**Motion notes:**
- Beat 1 is the hook: the red dots start to appear on the words "twenty-three", behind a check mark that stays green.
- Beat 2 is the first impact moment: the number 23 slams in with a screen shake and a one-frame red flash.
- Beat 6 is the act break: the split screen divides the world into "before" and "after", and everything after it is emerald-lit.
- Beat 7 punches in on the zero morphing into one; hold the frame for half a second.
- Beat 9 and 10 use the same run-graph layout so the eye sees the deploy node fade without re-reading the screen.
