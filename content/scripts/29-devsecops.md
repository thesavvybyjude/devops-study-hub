---
module: devsecops
title: The Green Pipeline That Lied
length: 86
hook_style: mistake + metaphor
character: Zainab
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Zainab's pipeline is green. Every single run. She feels safe. | ALL GREEN | White stick figure Zainab sits at a desk on the dot grid. Five pipeline dots draw on and turn emerald one by one. | world scene | 5 |
| 2 | But the image she ships holds twenty-three known vulnerabilities. | 23 CVES | Terminal punches in. A Trivy table scrolls fast and the HIGH and CRITICAL rows flash emerald. | terminal: `trivy image myapp:test` output | 4 |
| 3 | Her mistake is a smoke detector with no battery. It hangs there, looking official. | NO BATTERY | Line art of a smoke detector draws on. A battery slides out and the word "official" is struck through. | diagram: smoke detector line art | 6 |
| 4 | Her scanner reports findings. It never blocks a deploy. | REPORT, NOT GATE | Screen splits. Left: a scan with a red list and a green check. Right: a deploy arrow sailing through. | versus split: `exit-code: '0'` vs deploy job | 4 |
| 5 | Five fixes are coming. What do you think the first one is? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 6 | Fix one. Set the exit code to one, on high and critical. | FIX 1: EXIT CODE | Terminal punch-in. The number 0 is overwritten by 1 as the command types out, word by word. | terminal: `trivy image --severity HIGH,CRITICAL --exit-code 1 myapp:test` | 6 |
| 7 | Now a failing scan stops the pipeline before anything deploys. | GATE CLOSED | Pipeline diagram. The Trivy node turns red and a wall drops in front of the Deploy node, which fades out. | diagram: build, scan, gate, deploy | 4 |
| 8 | Fix two. Catch secrets before they are even committed. | FIX 2: SECRETS | Terminal punch-in. A commit attempt hits a shield and bounces back with a Gitleaks message naming the file. | terminal: `pre-commit install`, `git commit` blocked | 4 |
| 9 | A hook checks every file. But hooks can be skipped. | HOOKS CAN SKIP | Zainab waves a hand and a hook icon snaps in half. A tiny flag reading --no-verify floats by. | world scene | 4 |
| 10 | So the same scan runs in CI, as a required check nobody can skip. | REQUIRED CHECK | Checklist card ticks off one line at a time: pull request, status check gitleaks, block force pushes. | checklist: ruleset on main | 5 |
| 11 | Fix three. Read the code, then check the libraries. | FIX 3: SCAN | Two scanner beams sweep a code file and a stack of package boxes, one after the other. | diagram: source code and dependencies | 4 |
| 12 | Semgrep reads your source. Trivy checks your dependencies. | SAST AND SCA | Terminal punch-in. Two commands type out, each ending with a short emerald result line. | terminal: `semgrep scan --config p/ci --error .` then `trivy fs .` | 4 |
| 13 | Fix four. Give each job a signed identity, not a stored cloud key. | FIX 4: OIDC | A key icon is crossed out in the repo settings. A signed token flows from CI to a cloud box. | diagram: CI job, OIDC token, cloud IAM | 6 |
| 14 | The credentials expire in about an hour. | 1 HOUR | Giant emerald "1 hour" fills the frame. A clock hand sweeps and the credential icon dissolves. | big number | 3 |
| 15 | Fix five. Run pods as non-root with every capability dropped. | FIX 5: LEAST PRIVILEGE | Terminal punch-in on a YAML file. Lines highlight emerald one by one as the words are spoken. | terminal: `runAsNonRoot: true`, `capabilities: { drop: ["ALL"] }` | 5 |
| 16 | And an admission policy rejects the latest tag before it runs. | LATEST DENIED | Terminal punch-in. A kubectl command types out and the denied message pops up in a thin emerald frame. | terminal: `kubectl run bad --image=nginx:latest` denied | 5 |
| 17 | That is shift left. Catch mistakes where they are cheap. | SHIFT LEFT | A timeline draws left to right. A price tag grows as a dot moves right, then shrinks as it jumps back left. | world scene: timeline with price tag | 4 |
| 18 | Zainab pushes again. Red. Blocked. Fixed. Now the green means something. | GREEN MEANS SOMETHING | Zainab presses a key. The run shows red, then the fix lands, then every dot turns emerald and she smiles. | world scene | 6 |

**Held question:** How do you make green mean something?
**What the viewer keeps:**
1. A scanner must be able to fail the build.
2. Run the secret scan twice: before the commit and in CI.
3. Use a signed identity instead of stored keys.

**Who shares it:** Send this to someone who trusts a green tick.
**Comment question:** When did your pipeline last say no?

**Payoff line:** GREEN MEANS SOMETHING / A scanner only protects you when it can say no.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Her pipeline was green and her image had 23 known CVEs. Five small fixes turned a report into a real gate.
**On-screen terms:** shift left, exit-code, Trivy, Gitleaks, pre-commit, required check, Semgrep, SCA, SAST, OIDC, non-root, admission policy, Kyverno
**Motion notes:**
- Beat 2 is the first impact moment: the 23 CVEs slam in right after the calm green opening.
- Beat 3 is the act break from problem to cause. The struck-through "official" lands on the word "official" in the voiceover.
- Beat 6 punches in hard when the 0 turns into a 1. Hold one extra frame on the change.
- Beats 7, 14 and 16 each end on a sharp "denied" or "expire" hit with a short sound sting.
- Beat 18 mirrors beat 1: same desk and same five dots, but now the dots turn emerald only after a red failure.
