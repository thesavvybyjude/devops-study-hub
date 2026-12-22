---
module: devsecops
title: The Green Pipeline That Lied
length: 98
hook_style: mistake + metaphor
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Your pipeline is green. Every single run. You feel safe. | ALL GREEN | Five pipeline dots draw on and turn green one by one | drawing | 5 |
| 2 | But the image you ship holds twenty-three known vulnerabilities. | 23 CVES | Terminal punches in. A Trivy table scrolls fast and the HIGH and CRITICAL rows flash teal. | terminal: `trivy image myapp:test` output | 5 |
| 3 | The mistake is a smoke detector with no battery. It hangs there, looking official. | NO BATTERY | Line art of a smoke detector draws on. A battery slides out and the word "official" is struck through. | diagram: smoke detector line art | 7 |
| 4 | Your scanner reports findings. It never blocks a deploy. | REPORT, NOT GATE | Screen splits. Left: a scan with a red list and a green check. Right: a deploy arrow sailing through. | versus split: `exit-code: '0'` vs deploy job | 5 |
| 5 | Five fixes are coming. What do you think the first one is? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 9 |
| 6 | Fix one. Set the exit code to one, on high and critical. | FIX 1: EXIT CODE | Terminal card draws on. The number 0 is overwritten by 1 as the command types out, word by word. | terminal: `trivy image --severity HIGH,CRITICAL --exit-code 1 myapp:test` | 6 |
| 7 | Now a failing scan stops the pipeline before anything deploys. | GATE CLOSED | Pipeline diagram. The Trivy node turns red and a wall drops in front of the Deploy node, which fades out. | diagram: build, scan, gate, deploy | 5 |
| 8 | Fix two. Catch secrets before they are even committed. | FIX 2: SECRETS | Terminal card draws on. A commit attempt hits a shield and bounces back with a Gitleaks message naming the file. | terminal: `pre-commit install`, `git commit` blocked | 5 |
| 9 | A hook checks every file. But hooks can be skipped. | HOOKS CAN SKIP | A hook snaps in half, and a small flag reading --no-verify floats by | drawing | 5 |
| 10 | So the same scan runs in CI, as a required check nobody can skip. | REQUIRED CHECK | Checklist card ticks off one line at a time: pull request, status check gitleaks, block force pushes. | checklist: ruleset on main | 7 |
| 11 | Fix three. Read the code, then check the libraries. | FIX 3: SCAN | Two scanner beams sweep a code file and a stack of package boxes, one after the other. | diagram: source code and dependencies | 5 |
| 12 | Semgrep reads your source. Trivy checks your dependencies. | SAST AND SCA | Terminal card draws on. Two commands type out, each ending with a short teal result line. | terminal: `semgrep scan --config p/ci --error .` then `trivy fs .` | 4 |
| 13 | Fix four. Give each job a signed identity, not a stored cloud key. | FIX 4: OIDC | A key icon is crossed out in the repo settings. A signed token flows from CI to a cloud box. | diagram: CI job, OIDC token, cloud IAM | 6 |
| 14 | The credentials expire in about an hour. | 1 HOUR | Giant teal "1 hour" fills the frame. A clock hand sweeps and the credential icon dissolves. | big number | 4 |
| 15 | Fix five. Run pods as non-root with every capability dropped. | FIX 5: LEAST PRIVILEGE | Terminal card draws on on a YAML file. Lines highlight teal one by one as the words are spoken. | terminal: `runAsNonRoot: true`, `capabilities: { drop: ["ALL"] }` | 5 |
| 16 | And an admission policy rejects the latest tag before it runs. | LATEST DENIED | Terminal card draws on. A kubectl command types out and the denied message pops up in a thin teal frame. | terminal: `kubectl run bad --image=nginx:latest` denied | 5 |
| 17 | That is shift left. Catch mistakes where they are cheap. | SHIFT LEFT | A timeline draws left to right. A price tag grows as a dot moves right, then shrinks as it jumps back left. | drawing | 5 |
| 18 | You push again. Red. Blocked. Fixed. Now the green means something. | GREEN MEANS SOMETHING | The run shows red, the fix lands, then every dot turns green | drawing | 5 |

**Held question:** How do you make green mean something?
**What the viewer keeps:**
1. A scanner must be able to fail the build.
2. Run the secret scan twice: before the commit and in CI.
3. Use a signed identity instead of stored keys.

**Who shares it:** Send this to someone who trusts a green tick.
**Comment question:** When did your pipeline last say no?

**Payoff line:** GREEN MEANS SOMETHING / A scanner only protects you when it can say no.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** A green pipeline, and an image with 23 known CVEs. Five small fixes turn a report into a real gate.
**On-screen terms:** shift left, exit-code, Trivy, Gitleaks, pre-commit, required check, Semgrep, SCA, SAST, OIDC, non-root, admission policy, Kyverno
