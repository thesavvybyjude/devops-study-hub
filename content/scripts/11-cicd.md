---
module: cicd
title: Green pipeline, 23 vulnerabilities
length: 88
hook_style: caught mistake (struck-through wrong thing)
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Your pipeline is green. The code you just shipped has twenty-three known holes. | GREEN | A big green tick; 23 small red dots appear behind it, one after another | drawing | 6 |
| 2 | The scanner found every one of them. So why did it say yes? | 23 CVES | Big number 23 slams in, teal turns red for one beat | big number | 6 |
| 3 | The scanner ran. It only reported. | REPORT ONLY | Trivy output scrolls inside a thin device frame | terminal: `trivy image --severity CRITICAL,HIGH demo:v1` | 3 |
| 4 | The step used exit code zero. Zero means carry on. | EXIT CODE 0 | The line `exit-code: '0'` highlights; a token slides past a gate without stopping | terminal punch-in on workflow YAML | 5 |
| 5 | One character in one file decides this. Which one? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 6 | A tool that reports is a dashboard. A tool that fails the job is a gate. | DASHBOARD VS GATE | Split screen: left a monitor with numbers, right a barrier that drops | versus split | 7 |
| 7 | So change one line. Exit code one. | EXIT CODE 1 | Zero morphs into one on the YAML; teal underline draws | terminal punch-in: `exit-code: '1'` and `severity: 'CRITICAL,HIGH'` | 4 |
| 8 | Now the pipeline stages are in order. Lint, secrets, build, scan. | PIPELINE ORDER | Four pill boxes connect left to right with line art drawing on | diagram: lint, gitleaks, build, trivy, push | 5 |
| 9 | Push again. Trivy finds the old base image. The job turns red. | JOB FAILS | Run graph appears; the Trivy node pulses red, the rest stays grey | UI shot: GitHub Actions run graph | 6 |
| 10 | Push and deploy both need the scan, so deploy is skipped. | DEPLOY SKIPPED | Arrow from scan to deploy snaps; deploy node fades with a "skipped" pill | diagram with needs arrows | 5 |
| 11 | Upgrade the base to Python three point twelve slim. | NEW BASE IMAGE | Dockerfile line `FROM python:3.8` is struck, `FROM python:3.12-slim` types in | terminal: Dockerfile in editor | 5 |
| 12 | Rebuild. Rescan. Push. Green, and this time it means something. | GREEN FOR REAL | Three quick terminal commands, then the check turns teal | terminal: `trivy image --severity CRITICAL,HIGH --exit-code 1 demo:v2` | 5 |
| 13 | Add Gitleaks, so a leaked key stops the build too. | SECRETS GATE | Key icon drops into a funnel and a red bar appears | terminal: `gitleaks detect --source . --exit-code 1` | 5 |
| 14 | Add branch protection, so nobody can skip the checks. | NO SKIPPING | Checklist ticks: pull request, required check, one reviewer | checklist: branch rule settings | 5 |
| 15 | Every push meets the same robot, on a clean machine. | SAME ROBOT | Many small commit arrows run into one waiting machine | drawing | 5 |
| 16 | Now you know the rule. | THE RULE | A hand-drawn gate gets pushed, and it holds | drawing | 3 |
| 17 | A scanner only protects you when it can fail the build. | GATE, NOT DASHBOARD | Final claim draws on in large letters | big number / text | 5 |

**Held question:** Why did the scanner say yes?
**What the viewer keeps:**
1. Exit code 0 means carry on; anything else stops the job.
2. A tool that only reports is a dashboard, not a gate.
3. Deploy must depend on the scan, and nobody may skip it.

**Who shares it:** Send this to someone proud of a green tick.
**Comment question:** Open your pipeline. Is your scanner allowed to say no?

**Payoff line:** A SCANNER MUST FAIL THE BUILD / Exit code one turns a report into a gate.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Green pipeline, 23 vulnerabilities. One line turns a scanner from a dashboard into a gate. Exit code one. #DevOps #CICD #GitHubActions
**On-screen terms:** CI/CD, GitHub Actions, Trivy, exit-code, severity, CRITICAL,HIGH, needs, Gitleaks, branch protection, quality gate, CVE
