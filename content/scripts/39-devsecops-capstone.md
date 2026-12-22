---
module: devsecops-capstone
title: Every gate can say no
length: 97
hook_style: myth vs fact
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Everyone shows the green run. You show the red one first. | THE RED RUN | Many pages with green ticks; one turns round, and it is red | drawing | 5 |
| 2 | You built a small API, and every check had to prove that it can say no. | CAN IT SAY NO? | A row of gates draws across the grid; each one closes for a moment | diagram: pipeline row of gates | 7 |
| 3 | First, a threat model. Nine threats, each with a control. | THREAT MODEL | A table of rows T1 to T9 types in, each row gets a teal dot | UI: THREAT_MODEL.md table | 5 |
| 4 | Commit a fake token. The hook says no. | SECRET BLOCKED | The commit line shakes, a red pill flashes the word blocked | terminal: `git commit -m "test"` hook fails | 4 |
| 5 | Semgrep reads your code. One finding. Exit code one. | SAST | The exit number flips to a huge 1 | terminal: `semgrep scan --config p/ci --error app/` | 5 |
| 6 | The image is built once. Syft lists every package inside it. | SBOM | A box splits open into a stack of small package cards | terminal: `syft notes-api:ci -o cyclonedx-json=evidence/sbom.cdx.json` | 5 |
| 7 | Grype fails on a high severity library. You upgrade the base, and it passes. | VULN GATE | Red FAIL badge flips to teal PASS | versus split: before and after scan | 7 |
| 8 | Which gate would stop you first? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 9 | Next, ZAP scans your own container on localhost. Passive checks only. | DAST OWN APP | A small container lights up inside a thin device frame, a scanner pill orbits it | terminal: `zap-baseline.py -t http://localhost:8000 -r zap.html -I` | 5 |
| 10 | A policy file refuses a Dockerfile with no user. | POLICY | The USER line is struck out, a red failure card slides in | terminal: `conftest test --parser dockerfile --policy policy Dockerfile` | 5 |
| 11 | You add one line. Zero failures. | ZERO FAILURES | A single teal line types in, the failure card turns into a tick | big number: 0 failures | 3 |
| 12 | Cosign signs the digest, not a tag. | SIGN DIGEST | A fingerprint string draws on and a teal seal stamps it | terminal: `cosign sign --yes --key cosign.key "$DIGEST"` | 4 |
| 13 | Anyone can verify who built it, before it runs. | VERIFY | A magnifier slides over the seal and a tick appears | terminal: `cosign verify --key cosign.pub "$DIGEST"` | 5 |
| 14 | An AI helper reads the reports and ranks the findings. | AI ADVISES | A small AI box passes a ranked list card across the grid | diagram: reports, scrub, model, note | 5 |
| 15 | But you read the diff, rerun the scans, and decide. | HUMAN DECIDES | The AI's card waits; a seal stamps onto it | checklist: rescan, tests, review, approve | 5 |
| 16 | The pod runs as user ten thousand and one. Not root. | NOT ROOT | A pod icon lights up with the number 10001 | terminal: `kubectl exec deploy/notes-api -- id` | 5 |
| 17 | Branch protection locks the merge button until every check is green. | REQUIRED CHECKS | A lock icon snaps shut on a merge button, then opens when four ticks line up | UI: GitHub pull request with required checks | 5 |
| 18 | And your portfolio shows the red run, the fix, and the green run. | EVIDENCE | Three cards fan out in a row: red, commit, green | UI: portfolio write-up page | 6 |
| 19 | Green means nothing until every gate can say no. | THE POINT | The pipeline row returns, each pill lights teal one after another | drawing | 5 |

**Held question:** Why show the failure?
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
