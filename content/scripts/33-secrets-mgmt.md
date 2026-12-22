---
module: secrets-mgmt
title: Your app was not hacked, your key was
length: 90
hook_style: result-first big number
character: Bitrus
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You leak a key. How long can a stranger use it? For Bitrus, five minutes. For most people, years. | 5 MINUTES OR YEARS? | Two keys fall; one crumbles after a 5:00 counter, the other lies there while years pass | versus split: 5 minutes vs years | 8 |
| 2 | Meet Bitrus. He pushes one commit before lunch. | BITRUS | Stick figure Bitrus at a laptop, a commit line draws on to a repo box | world scene | 4 |
| 3 | Inside it, one forgotten API key. | LEAKED KEY | A red-struck key icon pops out of the commit and glows | world scene | 3 |
| 4 | Git never forgets. Deleting the file does not delete the key. | GIT NEVER FORGETS | The commit stack grows; the old commit with the key stays lit | diagram | 5 |
| 5 | He deletes the file. Is the key safe now? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 6 | So Bitrus installs Gitleaks as a pre-commit hook. | GITLEAKS HOOK | Terminal punch-in typing pre-commit install | terminal: pre-commit install | 4 |
| 7 | Next time, the commit is blocked and the rule is named. | BLOCKED | Terminal shows a failed commit naming a github-pat rule and the file | terminal: git commit fails with Gitleaks finding | 5 |
| 8 | The hook can be skipped, so CI runs the same scan and cannot be bypassed. | REQUIRED CHECK | Pull request with a red failing secrets-scan check | UI: GitHub pull request checks | 5 |
| 9 | Better still, keep the secret in Vault. | VAULT | Emerald vault door draws on, a key slides inside | world scene | 4 |
| 10 | Vault hands out a database login that dies in five minutes. | DYNAMIC SECRET | Terminal punch-in with the command and a fresh username | terminal: vault read database/creds/app | 6 |
| 11 | Old way versus new way. A key that lives for years, or one that lives for minutes. | YEARS VS MINUTES | Split screen, left grey calendar of years, right emerald clock | versus split | 6 |
| 12 | In Kubernetes, External Secrets pulls values in. Git only holds a reference. | EXTERNAL SECRETS | Flow from Vault to a K8s Secret, Git box shows only a reference card | diagram | 6 |
| 13 | In CI, OIDC replaces stored cloud keys with a token that expires. | OIDC KEYLESS | Job box swaps a key icon for a ticket that fades | diagram | 5 |
| 14 | Pin the trust rule to one repo and one branch. | NARROW TRUST | YAML punch-in highlighting the sub claim | terminal: trust policy JSON | 5 |
| 15 | If a key leaks anyway, disable first, replace second, investigate third. | ROTATE FAST | Three numbered steps tick off one by one | checklist | 6 |
| 16 | AI agents follow the same rule. Give each one a narrow key that expires. | AGENT KEYS | Robot icon holds a small key tagged read only, one hour | world scene | 6 |
| 17 | Bitrus now sleeps well. No key lives long enough to hurt. | SLEEPS WELL | Bitrus leans back, dot grid dims, emerald glow | world scene | 6 |

**Held question:** How do you make a leaked key worthless?
**What the viewer keeps:**
1. Stop secrets before the commit, and again in CI.
2. Use logins that expire in minutes.
3. After a leak: disable, replace, then investigate.

**Who shares it:** Send this to someone with one password that never changed.
**Comment question:** How long would your leaked key stay alive?

**Payoff line:** SHORT-LIVED KEYS / A leak that expires is not a breach
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Deleting the commit does not delete the key. Block it with Gitleaks, hand out short-lived credentials, and let leaks expire on their own.
**On-screen terms:** secrets, zero trust, Gitleaks, pre-commit, Vault, OpenBao, dynamic secrets, TTL, External Secrets Operator, OIDC, rotation, API key
**Motion notes:**
- Beat 1 is the hook: both keys fall together; the first crumbles on the word "minutes".
- Act break at beat 4: the stack of commits keeps the old key lit, then the scene wipes to the terminal.
- Beats 7 and 8 are the proof moments: the block message and the red check land on the beat.
- Beat 11 versus split slams in with a hard cut, then the emerald side grows.
- Beat 17 slows down, music fades, payoff line types in word by word.
