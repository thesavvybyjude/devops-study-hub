---
module: jenkins
title: One push, nine checks, zero clicks
length: 91
hook_style: result-first big number
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | One push. Nine checks. Nobody clicks anything. | ZERO CLICKS | Giant teal "9" counts up as nine tiny check marks tick on in a row | big number | 4 |
| 2 | Every release, you repeat the same checklist by hand, from your own laptop. | BY HAND | A long paper checklist unrolls beside a laptop | drawing | 6 |
| 3 | Build. Test. Scan. Push. One day you skip a step, and a bad build ships. | SKIPPED STEP | Checklist items tick off, one line is struck through, a red crate slides onto a shelf | checklist | 7 |
| 4 | Jenkins is the teammate who repeats it perfectly, every time. | ENTER JENKINS | A stamp comes down on the checklist, line by line, on the beat | drawing | 5 |
| 5 | Put the checklist in a file called Jenkinsfile, right beside your code. | PIPELINE AS CODE | Laptop frame, Jenkinsfile opens with pipeline, agent, stages drawing on line by line | terminal punch-in: Jenkinsfile in editor | 6 |
| 6 | Stages run in order. Build, test, scan, push. | STAGES IN ORDER | Four boxes draw left to right, a token travels through them | diagram: stages | 4 |
| 7 | Each stage runs in a throwaway Docker container. Pin the tag, so builds stay repeatable. | THROWAWAY AGENT | Container pops up, runs, vanishes in a puff of dots | terminal punch-in: agent { docker { image 'node:22-alpine' } } then docker ps -a empty | 7 |
| 8 | Secrets live in the credentials store. The log only shows stars. | SECRETS STAY HIDDEN | Key flies into a vault, console line shows a masked value | terminal punch-in: console with ****, withCredentials block | 5 |
| 9 | Gitleaks hunts for secrets. Trivy hunts for vulnerable packages. Fail, and the line stops. | SECURITY GATES | Left side green tick and pushed image, right side red cross and a barrier drops | versus split: pass vs fail | 7 |
| 10 | A secret is in the code. At which check does it stop? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 9 |
| 11 | A webhook starts it all, the second you push. | WEBHOOK TRIGGER | Git icon rings a bell, token races to Jenkins, build starts | diagram: Git to Jenkins | 5 |
| 12 | Jenkins then commits the new image tag to Git, and Argo CD does the deploy. | GITOPS HAND-OFF | Token goes from Jenkins to a manifest repo, Argo CD pulls it and updates the cluster | diagram: Jenkins, repo, Argo CD, cluster | 7 |
| 13 | So Jenkins never holds cluster keys. | 0 CLUSTER KEYS | Big teal "0" with a key icon crossed out | big number | 3 |
| 14 | Lock the server down. No anonymous access. Zero executors on the controller. | LOCKED DOWN | Checklist of three hardening items ticks on: no anonymous read, no sign-up, 0 executors | checklist | 6 |
| 15 | Now every push becomes a pipeline, not a prayer. | NOT A PRAYER | One push arrow, every stage turns green, and a cup of tea steams beside it | drawing | 5 |
| 16 | Same checklist. Every commit. Never skipped. That is Jenkins. | NEVER SKIPPED | Terminal prints Finished: SUCCESS, the nine checks light up together | terminal punch-in: Finished: SUCCESS | 5 |

**Held question:** How does one push do nine jobs?
**What the viewer keeps:**
1. The Jenkinsfile keeps the checklist next to the code.
2. Each stage runs in a clean, pinned container.
3. Secrets stay in the credentials store; nothing runs on the controller.

**Who shares it:** Send this to someone who still releases from their laptop.
**Comment question:** How many steps in your release are still done by hand?

**Payoff line:** WRITE THE CHECKLIST ONCE / Let Jenkins run it on every push
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** One push, nine checks, zero clicks. Put your release checklist into a Jenkinsfile and stop skipping steps.
**On-screen terms:** Jenkins, Jenkinsfile, pipeline, stages, Docker agent, credentials store, withCredentials, Gitleaks, Trivy, webhook, Argo CD, GitOps, executors
