---
module: secrets-mgmt
title: Your app was not hacked, your key was
length: 97
hook_style: result-first big number
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You leak a key. How long can a stranger use it? For a few teams, five minutes. For most people, years. | 5 MINUTES OR YEARS? | Two keys fall; one crumbles after a 5:00 counter, the other lies there while years pass | versus split: 5 minutes vs years | 9 |
| 2 | It starts small. You push one commit before lunch. | ONE COMMIT | A commit line draws from a laptop to a repo box | drawing | 5 |
| 3 | Inside it, one forgotten API key. | LEAKED KEY | A red-struck key icon pops out of the commit and lights up | drawing | 3 |
| 4 | Git never forgets. Deleting the file does not delete the key. | GIT NEVER FORGETS | The commit stack grows; the old commit with the key stays lit | diagram | 5 |
| 5 | You delete the file. Is the key safe now? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 6 | So install Gitleaks as a pre-commit hook. | GITLEAKS HOOK | Terminal card draws on typing pre-commit install | terminal: pre-commit install | 4 |
| 7 | Next time, the commit is blocked and the rule is named. | BLOCKED | Terminal shows a failed commit naming a github-pat rule and the file | terminal: git commit fails with Gitleaks finding | 5 |
| 8 | The hook can be skipped, so CI runs the same scan and cannot be bypassed. | REQUIRED CHECK | Pull request with a red failing secrets-scan check | UI: GitHub pull request checks | 7 |
| 9 | Better still, keep the secret in Vault. | VAULT | Teal vault door draws on, a key slides inside | drawing | 4 |
| 10 | Vault hands out a database login that dies in five minutes. | DYNAMIC SECRET | Terminal card draws on with the command and a fresh username | terminal: vault read database/creds/app | 5 |
| 11 | Old way versus new way. A key that lives for years, or one that lives for minutes. | YEARS VS MINUTES | Split screen, left grey calendar of years, right teal clock | versus split | 8 |
| 12 | In Kubernetes, External Secrets pulls values in. Git only holds a reference. | EXTERNAL SECRETS | Flow from Vault to a K8s Secret, Git box shows only a reference card | diagram | 6 |
| 13 | In CI, OIDC replaces stored cloud keys with a token that expires. | OIDC KEYLESS | Job box swaps a key icon for a ticket that fades | diagram | 6 |
| 14 | Pin the trust rule to one repo and one branch. | NARROW TRUST | YAML punch-in highlighting the sub claim | terminal: trust policy JSON | 5 |
| 15 | If a key leaks anyway, disable first, replace second, investigate third. | ROTATE FAST | Three numbered steps tick off one by one | checklist | 5 |
| 16 | AI agents follow the same rule. Give each one a narrow key that expires. | AGENT KEYS | A small AI box holds a key tagged read only, one hour | drawing | 7 |
| 17 | Now you sleep well. No key lives long enough to hurt. | SLEEPS WELL | A key fades out by itself, and a small moon draws on | drawing | 5 |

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
