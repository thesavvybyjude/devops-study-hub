---
module: secrets
title: Your app was not hacked, your key was
length: 80
hook_style: result-first big number
character: Bitrus
---

**Topic tag:** DEVSECOPS 30 / SECRETS

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Five minutes. That is how long a leaked key can stay alive. | 5 MIN | A giant emerald 5:00 counter ticks down over the dot grid | big number | 5 |
| 2 | Meet Bitrus. He pushes one commit before lunch. | BITRUS | Stick figure Bitrus at a laptop, a commit line draws on to a repo box | world scene | 4 |
| 3 | Inside it, one forgotten API key. | LEAKED KEY | A red-struck key icon pops out of the commit and glows | world scene | 3 |
| 4 | Git never forgets. Deleting the file does not delete the key. | GIT NEVER FORGETS | The commit stack grows; the old commit with the key stays lit | diagram | 5 |
| 5 | So Bitrus installs Gitleaks as a pre-commit hook. | GITLEAKS HOOK | Terminal punch-in typing pre-commit install | terminal: pre-commit install | 4 |
| 6 | Next time, the commit is blocked and the rule is named. | BLOCKED | Terminal shows a failed commit naming a github-pat rule and the file | terminal: git commit fails with Gitleaks finding | 5 |
| 7 | The hook can be skipped, so CI runs the same scan and cannot be bypassed. | REQUIRED CHECK | Pull request with a red failing secrets-scan check | UI: GitHub pull request checks | 5 |
| 8 | Better still, keep the secret in Vault. | VAULT | Emerald vault door draws on, a key slides inside | world scene | 4 |
| 9 | Vault hands out a database login that dies in five minutes. | DYNAMIC SECRET | Terminal punch-in with the command and a fresh username | terminal: vault read database/creds/app | 6 |
| 10 | Old way versus new way. A key that lives for years, or one that lives for minutes. | YEARS VS MINUTES | Split screen, left grey calendar of years, right emerald clock | versus split | 5 |
| 11 | In Kubernetes, External Secrets pulls values in. Git only holds a reference. | EXTERNAL SECRETS | Flow from Vault to a K8s Secret, Git box shows only a reference card | diagram | 6 |
| 12 | In CI, OIDC replaces stored cloud keys with a token that expires. | OIDC KEYLESS | Job box swaps a key icon for a ticket that fades | diagram | 5 |
| 13 | Pin the trust rule to one repo and one branch. | NARROW TRUST | YAML punch-in highlighting the sub claim | terminal: trust policy JSON | 5 |
| 14 | If a key leaks anyway, disable first, replace second, investigate third. | ROTATE FAST | Three numbered steps tick off one by one | checklist | 6 |
| 15 | AI agents follow the same rule. Give each one a narrow key that expires. | AGENT KEYS | Robot icon holds a small key tagged read only, one hour | world scene | 6 |
| 16 | Bitrus now sleeps well. No key lives long enough to hurt. | SLEEPS WELL | Bitrus leans back, dot grid dims, emerald glow | world scene | 6 |

**Payoff line:** SHORT-LIVED KEYS / A leak that expires is not a breach
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Deleting the commit does not delete the key. Block it with Gitleaks, hand out short-lived credentials, and let leaks expire on their own.
**On-screen terms:** secrets, zero trust, Gitleaks, pre-commit, Vault, OpenBao, dynamic secrets, TTL, External Secrets Operator, OIDC, rotation, API key
**Motion notes:**
- Beat 1 punches in on the big 5:00 counter and a low hit when it reaches zero.
- Act break at beat 4: the stack of commits keeps the old key lit, then the scene wipes to the terminal.
- Beats 6 and 7 are the proof moments: the block message and the red check land on the beat.
- Beat 10 versus split slams in with a hard cut, then the emerald side grows.
- Beat 16 slows down, music fades, payoff line types in word by word.
