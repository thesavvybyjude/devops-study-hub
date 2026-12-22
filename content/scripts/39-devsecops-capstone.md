---
module: devsecops-capstone
title: Every gate can say no
length: 97
hook_style: myth vs fact
character: Zainab
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Everyone shows the green run. Zainab shows the red one first. | THE RED RUN | Many portfolio pages with green ticks; Zainab turns hers round and it is red | world scene | 5 |
| 2 | She built a small API, and every check had to prove that it can say no. | CAN IT SAY NO? | A row of gates draws across the grid; each one closes for a moment | diagram: pipeline row of gates | 7 |
| 3 | First, a threat model. Nine threats, each with a control. | THREAT MODEL | A table of rows T1 to T9 types in, each row gets an emerald dot | UI: THREAT_MODEL.md table | 5 |
| 4 | She commits a fake token. The hook says no. | SECRET BLOCKED | The commit line shakes, a red pill flashes the word blocked | terminal: `git commit -m "test"` hook fails | 5 |
| 5 | Semgrep reads her code. One finding. Exit code one. | SAST | The exit number flips to a huge 1 | terminal: `semgrep scan --config p/ci --error app/` | 5 |
| 6 | The image is built once. Syft lists every package inside it. | SBOM | A box splits open into a stack of small package cards | terminal: `syft notes-api:ci -o cyclonedx-json=evidence/sbom.cdx.json` | 5 |
| 7 | Grype fails on a high severity library. She upgrades the base, and it passes. | VULN GATE | Red FAIL badge flips to emerald PASS | versus split: before and after scan | 6 |
| 8 | Which gate would stop you first? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 5 |
| 9 | Next, ZAP scans her own container on localhost. Passive checks only. | DAST OWN APP | A small container glows inside a thin device frame, a scanner pill orbits it | terminal: `zap-baseline.py -t http://localhost:8000 -r zap.html -I` | 5 |
| 10 | A policy file refuses a Dockerfile with no user. | POLICY | The USER line is struck out, a red failure card slides in | terminal: `conftest test --parser dockerfile --policy policy Dockerfile` | 5 |
| 11 | She adds one line. Zero failures. | ZERO FAILURES | A single emerald line types in, the failure card turns into a tick | big number: 0 failures | 4 |
| 12 | Cosign signs the digest, not a tag. | SIGN DIGEST | A fingerprint string draws on and an emerald seal stamps it | terminal: `cosign sign --yes --key cosign.key "$DIGEST"` | 5 |
| 13 | Anyone can verify who built it, before it runs. | VERIFY | A magnifier slides over the seal and a tick appears | terminal: `cosign verify --key cosign.pub "$DIGEST"` | 5 |
| 14 | An AI helper reads the reports and ranks the findings. | AI ADVISES | A robot icon hands a ranked list card across the grid | diagram: reports, scrub, model, note | 5 |
| 15 | But Zainab reads the diff, reruns the scans, and decides. | HUMAN DECIDES | The robot stands still; Zainab stamps an emerald seal on the card | checklist: rescan, tests, review, approve | 6 |
| 16 | The pod runs as user ten thousand and one. Not root. | NOT ROOT | A pod icon lights up with the number 10001 | terminal: `kubectl exec deploy/notes-api -- id` | 5 |
| 17 | Branch protection locks the merge button until every check is green. | REQUIRED CHECKS | A lock icon snaps shut on a merge button, then opens when four ticks line up | UI: GitHub pull request with required checks | 6 |
| 18 | And her portfolio shows the red run, the fix, and the green run. | EVIDENCE | Three cards fan out in a row: red, commit, green | UI: portfolio write-up page | 5 |
| 19 | Green means nothing until every gate can say no. | THE POINT | The pipeline row returns, each pill lights emerald one after another | world scene | 3 |

**Held question:** Why does she show the failure?
**What the viewer keeps:**
1. Plant one fault for every gate and watch it stop.
2. Build once, sign it, and check the signature before it runs.
3. Show the red run, the fix and the green run in your portfolio.

**Who shares it:** Send this to someone building a portfolio.
**Comment question:** Do you have a screenshot of your pipeline saying no?

**Payoff line:** A GREEN TICK IS EARNED / every gate can say no
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** One small API, nine gates: threat model, secrets, SAST, SBOM, signing, DAST on my own app, policy as code and a human-approved AI review. Build it, break it, write it up.
**On-screen terms:** threat model, STRIDE, Gitleaks, Semgrep, SBOM, Syft, Grype, Cosign, ZAP baseline, Conftest, Rego, kind, securityContext, required status check
**Motion notes:**
- Beat 1 is the hook: one red page among many green ones, revealed on the word "red".
- Act break at beat 9: the move from code and image checks to the running app starts a new act, so reset the framing there.
- Beats 10 and 11 are a visual rhyme: the same Dockerfile before and after, with identical framing.
- Beat 13 punches in hardest: the emerald seal and the tick land together with a sharp flash.
- Beat 15 closes the AI beat calmly with no flashy motion, and beat 19 echoes the pipeline row from beat 2.
