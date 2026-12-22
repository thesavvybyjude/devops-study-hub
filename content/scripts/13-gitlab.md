---
module: gitlab
title: The forgotten step
length: 95
hook_style: mistake + metaphor
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You deploy by hand. Copy, paste, restart. You forget one step. | HAND DEPLOY | Files dragged one by one to a server box; the last step on the list is struck through | drawing | 5 |
| 2 | One missed step. The whole team is blocked. | 1 MISSED STEP | A giant 1 slams in; five boxes behind it stop | big number: 1 | 4 |
| 3 | A deploy should not be a memory test. It should be an assembly line. | ASSEMBLY LINE | Conveyor belt line-art draws on; a laptop shell rides along it | drawing | 7 |
| 4 | Copy, paste, restart. Which step would you forget on a Friday? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 5 | In GitLab, the line is one file at the repo root: dot gitlab dash c i dot yml. | ONE FILE | Terminal punches in, file name types out in teal | terminal: `ls -a` showing `.gitlab-ci.yml` | 8 |
| 6 | Jobs sit inside stages. Jobs in one stage run side by side. | STAGES AND JOBS | Three stage columns draw on; two job boxes in column two light together | diagram: build, test, deploy | 6 |
| 7 | A failing command returns exit code one. The line stops, and nothing ships. | EXIT CODE 1 | Split screen: left green exit 0 and a train moving, right exit 1 in white and the belt halting | versus split: exit 0 / exit 1 | 6 |
| 8 | A runner picks up each job and starts a fresh container. | RUNNER | A runner picks a job card off a pile, and a container box opens | terminal: `sudo gitlab-runner status` | 5 |
| 9 | Fresh means empty. Artifacts carry the build to the next job. | ARTIFACTS | A box labelled dist rides an arrow from job one to job two | diagram: artifacts: paths: [build] | 5 |
| 10 | Add needs, and a job starts the moment its parents finish. | NEEDS | Arrow skips past a slow job; the skipped job box keeps ticking | big number: needs: | 5 |
| 11 | One include line adds secret detection, so a leaked key fails the build. | SECRET DETECTION | YAML line types in; a key icon is caught by a shield and the job frame lights up | terminal: `include: - template: Jobs/Secret-Detection.gitlab-ci.yml` | 6 |
| 12 | Rules deploy only from main. Production waits for one human click. | WHEN: MANUAL | Checklist ticks: main only, staging auto, production click; a play button pulses | checklist | 5 |
| 13 | Masked, protected variables keep production secrets out of feature branches. | PROTECTED SECRETS | A key stays behind a lock; an arrow from a feature branch reaches it and finds nothing | drawing | 5 |
| 14 | Jenkins, Azure Pipelines and GitHub Actions use the same ideas, with different keywords. | SAME IDEAS | Four device frames side by side, file names slide in, matching boxes link across | versus split: Jenkinsfile / azure-pipelines.yml / workflow | 6 |
| 15 | Build. Test. Scan. Package. Deploy. On every single push. | EVERY PUSH | Five ticks appear one per word | checklist | 5 |
| 16 | Now you push, and go to lunch. The pipeline remembers every step. | PIPELINE REMEMBERS | A plate and fork, and the belt still moving behind them | drawing | 6 |
| 17 | Main stays green. Friday stays quiet. | GREEN MAIN | Huge teal tick fills the grid | big number: green tick | 3 |

**Held question:** How do you stop depending on memory?
**What the viewer keeps:**
1. One file describes the pipeline: stages, and jobs inside them.
2. Each job starts clean, so artifacts carry the build along.
3. Protected variables and one approval guard production.

**Who shares it:** Send this to the person who does your deploys from memory.
**Comment question:** What was the last step you forgot?

**Payoff line:** THE LINE REMEMBERS / so you do not have to
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Stop deploying from memory. Put the whole path in one file and let GitLab CI run it on every push.
**On-screen terms:** .gitlab-ci.yml, pipeline, stages, jobs, exit code, runner, artifacts, needs, include, Secret Detection, when: manual, protected variables, Jenkinsfile, azure-pipelines.yml, GitHub Actions
