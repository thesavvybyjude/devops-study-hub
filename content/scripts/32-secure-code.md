---
module: secure-code
title: The query that built itself
length: 88
hook_style: caught mistake (struck-through wrong thing)
character: Emeka
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | This line of code works perfectly. It also lets a stranger in. | WORKS | A code line types in; a green tick pops; behind the tick, a door swings open | terminal: "SELECT * FROM users WHERE id = " + uid | 5 |
| 2 | Emeka wrote it in ten seconds, and it passed every check he had. Can you see the problem? | CAN YOU SEE IT? | Emeka looks at the line; the viewer gets one second to look too | terminal: the same line, larger | 8 |
| 3 | A scanner reads his code and never runs it. That is SAST. | SAST | Three pills draw on one by one: SAST, SCA, DAST, with SAST glowing | diagram: three scanners | 6 |
| 4 | SonarLint underlines the line while he types, and explains why it is risky. | IN THE EDITOR | A yellow squiggle draws under the line, a small explanation card slides out | UI: VS Code with SonarLint underline | 5 |
| 5 | Semgrep checks the pull request in seconds. Finding found. Exit code one. | SEMGREP | Command types in, the exit number flips to a huge 1 | terminal: `semgrep scan --config p/ci --error .` | 5 |
| 6 | Snyk and pip-audit check his libraries. One has a known CVE, three levels down. | HIDDEN CVE | Three stacked boxes, the lowest one flashes a red pill CVE | diagram: dependency tree with a CVE | 6 |
| 7 | SonarQube rates the whole project. Security rating: E. The quality gate fails. | RATING E | A big letter E stamps onto a card, then the card shakes | big number: rating E | 4 |
| 8 | Emeka fixes it. A placeholder. The value travels separately. | PARAMETERIZE | Left the bad line, right the new line with a question mark glowing emerald | versus split: concatenated SQL vs placeholder | 6 |
| 9 | One flaw. One commit. One test that fails, then passes. | RED THEN GREEN | A red test pill flips to green on each commit; commits stack up | terminal: `pytest -q` showing passed | 5 |
| 10 | Every scan is green now. Is it safe to ship? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 11 | But the scan was green and the deploy still shipped. | NO GATE | A pipeline row of pills; Scan is green, an arrow runs straight past it into Deploy | UI: pipeline with no gate check | 5 |
| 12 | Because nobody checked the gate. So now the scan job waits for the result, and fails on error. | THE GATE | The gate box between Scan and Deploy lights up emerald and stops the token | terminal: `-Dsonar.qualitygate.wait=true` | 6 |
| 13 | Deploy is skipped. The merge button stays locked until the code is fixed. | BLOCKED | Deploy greys out with a slash; a lock icon snaps shut on the merge button | UI: GitHub pull request with required check failing | 5 |
| 14 | AI helps too. It explains the findings, ranks them, and drafts a patch. | AI HELPS | A small robot icon draws a patch card and hands it across | diagram: scanner, AI, patch | 5 |
| 15 | But Emeka reads the diff, reruns the tests, and approves. | HUMAN APPROVES | The robot stands still; Emeka stamps an emerald seal on the card | checklist: rescan, tests, review, approve | 6 |
| 16 | Same line. Now it is safe. | SAFE | The first terminal returns, the struck-through line is replaced by the placeholder query | world scene | 4 |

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
**Motion notes:**
- Beat 1 is the hook: the door opens on the words "lets a stranger in". Beat 2 holds the code still for one full second so the viewer can look for the hole.
- Act break at beat 7: the big rating E ends the "find" act and the next beat starts the "fix" act.
- Beat 8 and beat 16 are the visual rhyme: the same query line before and after, so keep the framing identical.
- Beat 12 punches in hardest: the emerald gate box stops the travelling token with a sharp flash.
- Beat 15 closes the AI beat calmly; no flashy motion, the seal stamp is the last accent.
