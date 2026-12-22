---
module: secure-code
title: The query that built itself
length: 95
hook_style: caught mistake (struck-through wrong thing)
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | This line of code works perfectly. It also lets a stranger in. | WORKS | A code line types in; a green tick pops; behind the tick, a door swings open | terminal: "SELECT * FROM users WHERE id = " + uid | 6 |
| 2 | You wrote it in ten seconds, and it passed every check you had. Can you see the problem? | CAN YOU SEE IT? | The line of code alone on the board; hold for a second | terminal: the same line, larger | 8 |
| 3 | A scanner reads your code and never runs it. That is SAST. | SAST | Three pills draw on one by one: SAST, SCA, DAST, with SAST  | diagram: three scanners | 6 |
| 4 | SonarLint underlines the line while you type, and explains why it is risky. | IN THE EDITOR | A yellow squiggle draws under the line, a small explanation card slides out | UI: VS Code with SonarLint underline | 6 |
| 5 | Semgrep checks the pull request in seconds. Finding found. Exit code one. | SEMGREP | Command types in, the exit number flips to a huge 1 | terminal: `semgrep scan --config p/ci --error .` | 6 |
| 6 | Snyk and pip-audit check your libraries. One has a known CVE, three levels down. | HIDDEN CVE | Three stacked boxes, the lowest one flashes a red pill CVE | diagram: dependency tree with a CVE | 7 |
| 7 | SonarQube rates the whole project. Security rating: E. The quality gate fails. | RATING E | A big letter E stamps onto a card, then the card shakes | big number: rating E | 6 |
| 8 | Fix it. A placeholder. The value travels separately. | PARAMETERIZE | Left the bad line, right the new line with a question mark teal | versus split: concatenated SQL vs placeholder | 4 |
| 9 | One flaw. One commit. One test that fails, then passes. | RED THEN GREEN | A red test pill flips to green on each commit; commits stack up | terminal: `pytest -q` showing passed | 5 |
| 10 | Every scan is green now. Is it safe to ship? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 11 | But the scan was green and the deploy still shipped. | NO GATE | A pipeline row of pills; Scan is green, an arrow runs straight past it into Deploy | UI: pipeline with no gate check | 5 |
| 12 | Because nobody checked the gate. So now the scan job waits for the result, and fails on error. | THE GATE | The gate box between Scan and Deploy lights up teal and stops the token | terminal: `-Dsonar.qualitygate.wait=true` | 8 |
| 13 | Deploy is skipped. The merge button stays locked until the code is fixed. | BLOCKED | Deploy greys out with a slash; a lock icon snaps shut on the merge button | UI: GitHub pull request with required check failing | 6 |
| 14 | AI helps too. It explains the findings, ranks them, and drafts a patch. | AI HELPS | A small AI box draws a patch card and passes it across | diagram: scanner, AI, patch | 6 |
| 15 | But you read the diff, rerun the tests, and approve. | HUMAN APPROVES | The AI's card waits; a seal stamps onto it | checklist: rescan, tests, review, approve | 5 |
| 16 | Same line. Now it is safe. | SAFE | The first terminal returns, the struck-through line is replaced by the placeholder query | drawing | 3 |

**Held question:** Where is the hole?
**What the viewer keeps:**
1. Never build a query from user text; send the value separately.
2. Scan your code and your libraries.
3. The deploy must wait for the scan and stop when it fails.

**Who shares it:** Send this to someone who says "but it works".
**Comment question:** Did you see the hole before the fix?

**Payoff line:** WORKS IS NOT SAFE / a gate that can say no is
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** One string-built SQL line, caught by SAST, fixed with a placeholder, and blocked by a quality gate. Scanners report, gates decide, humans approve.
**On-screen terms:** SAST, SCA, DAST, SonarLint, Snyk, Semgrep, SonarQube, quality gate, CVE, parameterized query, pip-audit, pytest
