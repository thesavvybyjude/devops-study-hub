---
module: gitlab
title: Ngozi and the Forgotten Step
length: 83
hook_style: mistake + metaphor
character: Ngozi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Ngozi deploys by hand. Copy, paste, restart. She forgets one step. | HAND DEPLOY | Stick figure Ngozi drags files to a server box; the last step line is struck through | world scene | 4 |
| 2 | One missed step. The whole team is blocked. | 1 MISSED STEP | Giant "1" slams in; five stick figures freeze behind it | big number: 1 | 4 |
| 3 | A deploy should not be a memory test. It should be an assembly line. | ASSEMBLY LINE | Conveyor belt line-art draws on; a laptop shell rides along it | world scene | 5 |
| 4 | Copy, paste, restart. Which step would you forget on a Friday? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 5 | In GitLab, the line is one file at the repo root: dot gitlab dash c i dot yml. | ONE FILE | Terminal punches in, file name types out in emerald | terminal: `ls -a` showing `.gitlab-ci.yml` | 6 |
| 6 | Jobs sit inside stages. Jobs in one stage run side by side. | STAGES AND JOBS | Three stage columns draw on; two job boxes in column two light together | diagram: build, test, deploy | 5 |
| 7 | A failing command returns exit code one. The line stops, and nothing ships. | EXIT CODE 1 | Split screen: left green exit 0 and a train moving, right exit 1 in white and the belt halting | versus split: exit 0 / exit 1 | 5 |
| 8 | A runner picks up each job and starts a fresh container. | RUNNER | Runner figure grabs a job card, a container box pops open | terminal: `sudo gitlab-runner status` | 4 |
| 9 | Fresh means empty. Artifacts carry the build to the next job. | ARTIFACTS | A box labelled dist rides an arrow from job one to job two | diagram: artifacts: paths: [build] | 5 |
| 10 | Add needs, and a job starts the moment its parents finish. | NEEDS | Arrow skips past a slow job; the skipped job box keeps ticking | big number: needs: | 4 |
| 11 | One include line adds secret detection, so a leaked key fails the build. | SECRET DETECTION | YAML line types in; a key icon is caught by a shield and the job frame glows | terminal: `include: - template: Jobs/Secret-Detection.gitlab-ci.yml` | 5 |
| 12 | Rules deploy only from main. Production waits for one human click. | WHEN: MANUAL | Checklist ticks: main only, staging auto, production click; a play button pulses | checklist | 6 |
| 13 | Masked, protected variables keep production secrets out of feature branches. | PROTECTED SECRETS | Key icon stays behind a lock; a feature-branch figure reaches and finds an empty hand | world scene | 5 |
| 14 | Jenkins, Azure Pipelines and GitHub Actions use the same ideas, with different keywords. | SAME IDEAS | Four device frames side by side, file names slide in, matching boxes link across | versus split: Jenkinsfile / azure-pipelines.yml / workflow | 5 |
| 15 | Build. Test. Scan. Package. Deploy. On every single push. | EVERY PUSH | Five ticks appear one per word | checklist | 5 |
| 16 | Now Ngozi pushes, and goes to lunch. The pipeline remembers every step. | PIPELINE REMEMBERS | Ngozi pushes a button, walks off, belt keeps moving behind her | world scene | 5 |
| 17 | Main stays green. Friday stays quiet. | GREEN MAIN | Huge emerald tick fills the grid | big number: green tick | 3 |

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
**Motion notes:**
- Beat 2 is the first impact: the "1" slams in with a screen shake and a short hit sound, then everything goes quiet.
- Act break at beat 3: the world scene turns from chaos into the clean conveyor line, and the emerald accent appears for the first time.
- Beat 7 punches hardest: exit code 1 stops the belt dead, with a silent hold for half a second.
- Beats 11 and 12 punch in on real YAML, with each key word landing on its caption word.
- Beat 17 is the release: the green tick fills the screen as the music resolves, then the payoff line and CTA card.
