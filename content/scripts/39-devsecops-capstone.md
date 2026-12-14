---
module: devsecops-capstone
title: Every gate can say no
length: 88
hook_style: myth vs fact
character: Zainab
---

**Topic tag:** DEVSECOPS 38 / CAPSTONE

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Myth. A green pipeline means a safe app. | MYTH | A big green tick draws on, then a red strike-through slashes the word safe | world scene | 4 |
| 2 | Fact. Zainab built a small API, and every stage had to earn its tick. | FACT | A stick figure Zainab stands at the start of a dotted pipeline line that draws across the grid | diagram: pipeline row of pills | 5 |
| 3 | First, a threat model. Nine threats, each with a control. | THREAT MODEL | A table of rows T1 to T9 types in, each row gets an emerald dot | UI: THREAT_MODEL.md table | 5 |
| 4 | She commits a fake token. The hook says no. | SECRET BLOCKED | The commit line shakes, a red pill flashes the word blocked | terminal: `git commit -m "test"` hook fails | 5 |
| 5 | Semgrep reads her code. One finding. Exit code one. | SAST | The exit number flips to a huge 1 | terminal: `semgrep scan --config p/ci --error app/` | 5 |
| 6 | The image is built once. Syft lists every package inside it. | SBOM | A box splits open into a stack of small package cards | terminal: `syft notes-api:ci -o cyclonedx-json=evidence/sbom.cdx.json` | 5 |
| 7 | Grype fails on a high severity library. She upgrades the base, and it passes. | VULN GATE | Red FAIL badge flips to emerald PASS | versus split: before and after scan | 6 |
| 8 | Next, ZAP scans her own container on localhost. Passive checks only. | DAST OWN APP | A small container glows inside a thin device frame, a scanner pill orbits it | terminal: `zap-baseline.py -t http://localhost:8000 -r zap.html -I` | 5 |
| 9 | A policy file refuses a Dockerfile with no user. | POLICY | The USER line is struck out, a red failure card slides in | terminal: `conftest test --parser dockerfile --policy policy Dockerfile` | 5 |
| 10 | She adds one line. Zero failures. | ZERO FAILURES | A single emerald line types in, the failure card turns into a tick | big number: 0 failures | 4 |
| 11 | Cosign signs the digest, not a tag. | SIGN DIGEST | A fingerprint string draws on and an emerald seal stamps it | terminal: `cosign sign --yes --key cosign.key "$DIGEST"` | 5 |
| 12 | Anyone can verify who built it, before it runs. | VERIFY | A magnifier slides over the seal and a tick appears | terminal: `cosign verify --key cosign.pub "$DIGEST"` | 5 |
| 13 | An AI helper reads the reports and ranks the findings. | AI ADVISES | A robot icon hands a ranked list card across the grid | diagram: reports, scrub, model, note | 5 |
| 14 | But Zainab reads the diff, reruns the scans, and decides. | HUMAN DECIDES | The robot stands still; Zainab stamps an emerald seal on the card | checklist: rescan, tests, review, approve | 6 |
| 15 | The pod runs as user ten thousand and one. Not root. | NOT ROOT | A pod icon lights up with the number 10001 | terminal: `kubectl exec deploy/notes-api -- id` | 5 |
| 16 | Branch protection locks the merge button until every check is green. | REQUIRED CHECKS | A lock icon snaps shut on a merge button, then opens when four ticks line up | UI: GitHub pull request with required checks | 6 |
| 17 | And her portfolio shows the red run, the fix, and the green run. | EVIDENCE | Three cards fan out in a row: red, commit, green | UI: portfolio write-up page | 5 |
| 18 | Green means nothing until every gate can say no. | THE POINT | The pipeline row returns, each pill lights emerald one after another | world scene | 3 |

**Payoff line:** A GREEN TICK IS EARNED / every gate can say no
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** One small API, nine gates: threat model, secrets, SAST, SBOM, signing, DAST on my own app, policy as code and a human-approved AI review. Build it, break it, write it up.
**On-screen terms:** threat model, STRIDE, Gitleaks, Semgrep, SBOM, Syft, Grype, Cosign, ZAP baseline, Conftest, Rego, kind, securityContext, required status check
**Motion notes:**
- Beat 1 is the hook: the strike-through on the word safe lands in the first second with a hard cut sound.
- Act break at beat 8: the move from code and image checks to the running app starts a new act, so reset the framing there.
- Beats 9 and 10 are a visual rhyme: the same Dockerfile before and after, with identical framing.
- Beat 12 punches in hardest: the emerald seal and the tick land together with a sharp flash.
- Beat 14 closes the AI beat calmly with no flashy motion, and beat 18 echoes the pipeline row from beat 2.
