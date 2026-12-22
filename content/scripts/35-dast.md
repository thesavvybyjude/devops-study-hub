---
module: dast
title: "My scan says clean. Is my app safe?"
length: 97
hook_style: myth vs fact
character: Halima
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Myth: if the code scan is clean, the app is safe. | MYTH | Halima stick figure ticks a green box, a big "SAFE" word draws on | world scene | 5 |
| 2 | Fact: code scanners never see your running app. | FACT | "SAFE" gets struck through, the word "RUNNING" glows emerald | big number: 0 runtime checks | 5 |
| 3 | Halima ships an API on Friday. All checks green. | ALL GREEN | Pipeline pills light up one by one | diagram: pipeline stages | 5 |
| 4 | Monday, the proxy is sending no security headers at all. | NO HEADERS | A browser frame shows a bare response, red dots appear | terminal: curl -sI http://127.0.0.1:8080 | 6 |
| 5 | The code did not change. So what did the scan miss? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 6 | The fix is DAST. It tests the running app from outside. | DAST | A figure outside a house, rattling a door | versus split: SAST reads plans, DAST tests the door | 6 |
| 7 | She starts a practice app on her own laptop. Only localhost. | OWN TARGET | Docker whale box appears, a padlock closes on 127.0.0.1 | terminal: docker run -d -p 127.0.0.1:3000:3000 bkimminich/juice-shop | 6 |
| 8 | Then one command runs a ZAP baseline scan. | BASELINE | Command types in, a spider line draws across pages | terminal: zap-baseline.py -t http://127.0.0.1:3000 -r report.html | 6 |
| 9 | Eight warnings. Rule ten thirty-eight: no content security policy. | RULE 10038 | Report rows slide in, one row glows | UI: ZAP HTML report | 6 |
| 10 | She reads the evidence first, because not every alert is real. Fix it, accept it, or mark it false. | TRIAGE | Four outcome pills fan out: fix, accept, false positive, defer | checklist | 7 |
| 11 | One nginx change adds the headers for every route. | ONE FIX | Shield slides in front of two server boxes | terminal: add_header Content-Security-Policy ... always; | 6 |
| 12 | She proves it with curl, then scans again. | PROVE IT | Warning count ticks down | big number: 8 to 3 warnings | 5 |
| 13 | Logins matter too. A test account lets ZAP scan behind sign-in. | LOGIN SCAN | A badge is handed to the scanner, door opens | diagram: ZAP, login, protected pages | 6 |
| 14 | Scanners miss one thing. A user reading another user's order. | BOLA | Two figures, one blocked at a shield | versus split: user A order, user B blocked | 6 |
| 15 | So she writes a pytest that proves the owner check. | OWNER TEST | Test lines turn green | terminal: pytest -q, 2 passed | 5 |
| 16 | In CI, a must-fix rule exits with code one and the build fails. | CI GATE | Pipeline turns red, a gate slams shut | terminal: exit code 1 | 5 |
| 17 | Only scan what you own, or what you have written permission to test. Always. | OWN IT ONLY | World scene, one house glows, others dim | world scene | 5 |

**Held question:** Is a clean scan a safe app?
**What the viewer keeps:**
1. Code scans read the code; DAST tests the running app.
2. Read the evidence before you fix an alert.
3. Scan only what you own or have written permission to test.

**Who shares it:** Send this to someone who shipped on a clean scan.
**Comment question:** Which security headers does your site send? Look.

**Payoff line:** CLEAN CODE SCAN, UNTESTED APP / small subline: scan the running thing, on your own machine first
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** A clean code scan does not mean a safe app. Run ZAP on your own app, fix the headers, gate it in CI. Free, on Ubuntu.
**On-screen terms:** DAST, OWASP ZAP, baseline scan, security headers, CSP, authenticated scan, BOLA, false positive, CI gate, exit code
**Motion notes:**
- Beat 2 punches in: the struck-through "SAFE" is the myth-versus-fact moment.
- Beat 4 is the problem shot: a red-dotted curl response, held for a full second.
- Beat 8 to 9: the spider line draws, then the report slides in as the first reveal.
- Beat 12 punches in with the warning count ticking down, the emotional high point.
- Beat 16 is the second act break: pipeline red, then the payoff line with the emerald glow.
