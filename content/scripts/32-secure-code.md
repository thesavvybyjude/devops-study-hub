---
module: secure-code
title: The query that built itself
length: 76
hook_style: caught mistake (struck-through wrong thing)
character: Emeka
---

**Topic tag:** DEVSECOPS 29 / SECURE CODE

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Emeka writes one line of a login API. He runs it. It works. | WORKS | A code line types in emerald; a green tick pops, then a red strike-through slashes the words "It works" | terminal: `"SELECT * FROM users WHERE id = " + uid` | 4 |
| 2 | But working is not the same as safe. Anyone can send that line anything. | NOT SAFE | The struck-through tick shrinks away; a stick figure Emeka stands before a glowing code line | world scene | 4 |
| 3 | A scanner reads his code and never runs it. That is SAST. | SAST | Three pills draw on one by one: SAST, SCA, DAST, with SAST glowing | diagram: three scanners | 6 |
| 4 | SonarLint underlines the line while he types, and explains why it is risky. | IN THE EDITOR | A yellow squiggle draws under the line, a small explanation card slides out | UI: VS Code with SonarLint underline | 5 |
| 5 | Semgrep checks the pull request in seconds. Finding found. Exit code one. | SEMGREP | Command types in, the exit number flips to a huge 1 | terminal: `semgrep scan --config p/ci --error .` | 5 |
| 6 | Snyk and pip-audit check his libraries. One has a known CVE, three levels down. | HIDDEN CVE | Three stacked boxes, the lowest one flashes a red pill CVE | diagram: dependency tree with a CVE | 6 |
| 7 | SonarQube rates the whole project. Security rating: E. The quality gate fails. | RATING E | A big letter E stamps onto a card, then the card shakes | big number: rating E | 4 |
| 8 | Emeka fixes it. A placeholder. The value travels separately. | PARAMETERIZE | Left the bad line, right the new line with a question mark glowing emerald | versus split: concatenated SQL vs placeholder | 6 |
| 9 | One flaw. One commit. One test that fails, then passes. | RED THEN GREEN | A red test pill flips to green on each commit; commits stack up | terminal: `pytest -q` showing passed | 5 |
| 10 | But the scan was green and the deploy still shipped. | NO GATE | A pipeline row of pills; Scan is green, an arrow runs straight past it into Deploy | UI: pipeline with no gate check | 5 |
| 11 | Because nobody checked the gate. So now the scan job waits for the result, and fails on error. | THE GATE | The gate box between Scan and Deploy lights up emerald and stops the token | terminal: `-Dsonar.qualitygate.wait=true` | 6 |
| 12 | Deploy is skipped. The merge button stays locked until the code is fixed. | BLOCKED | Deploy greys out with a slash; a lock icon snaps shut on the merge button | UI: GitHub pull request with required check failing | 5 |
| 13 | AI helps too. It explains the findings, ranks them, and drafts a patch. | AI HELPS | A small robot icon draws a patch card and hands it across | diagram: scanner, AI, patch | 5 |
| 14 | But Emeka reads the diff, reruns the tests, and approves. | HUMAN APPROVES | The robot stands still; Emeka stamps an emerald seal on the card | checklist: rescan, tests, review, approve | 6 |
| 15 | Same line. Now it is safe. | SAFE | The first terminal returns, the struck-through line is replaced by the placeholder query | world scene | 4 |

**Payoff line:** WORKS IS NOT SAFE / a gate that can say no is
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** One string-built SQL line, caught by SAST, fixed with a placeholder, and blocked by a quality gate. Scanners report, gates decide, humans approve.
**On-screen terms:** SAST, SCA, DAST, SonarLint, Snyk, Semgrep, SonarQube, quality gate, CVE, parameterized query, pip-audit, pytest
**Motion notes:**
- Beat 1 is the hook: the struck-through "It works" lands on the first second with a hard cut sound.
- Act break at beat 7: the big rating E ends the "find" act and the next beat starts the "fix" act.
- Beat 8 and beat 15 are the visual rhyme: the same query line before and after, so keep the framing identical.
- Beat 11 punches in hardest: the emerald gate box stops the travelling token with a sharp flash.
- Beat 14 closes the AI beat calmly; no flashy motion, the seal stamp is the last accent.
