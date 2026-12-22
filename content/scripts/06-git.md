---
module: git
title: "I deleted the password. Is it gone?"
length: 95
hook_style: self-interview question
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You committed a password. You deleted it. Is it gone? | IS IT GONE? | A line on screen is rubbed out; the word "password" fades, but its shadow stays | terminal: git commit -m "remove password" | 5 |
| 2 | You push your project to GitHub at midnight. | MIDNIGHT PUSH | A clock at twelve, and an arrow flying from a laptop to a cloud | drawing | 4 |
| 3 | One file inside it holds a live cloud access key, copied from your notes. | LIVE KEY | A single file icon in the cloud turns teal, a key badge pops on it. | diagram: laptop, GitHub cloud, file with key | 7 |
| 4 | You delete the file in the next commit. Problem solved? | DELETED... | Terminal card draws on: the commands type on. The key file line is struck through, a hopeful tick appears. | terminal: git rm secrets.env, git commit -m "remove key", git push | 5 |
| 5 | What do you think? Gone, or not? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 6 | No. Git never forgets. History keeps every version of every file. | GIT NEVER FORGETS | The tick turns into a cross. A stack of commit circles draws on, the key still lights up inside the older ones. | diagram: commit chain with key in commit 2 | 5 |
| 7 | Every clone and every fork can still hold that key. | EVERY CLONE | One laptop splits into five copies, each carrying a tiny key. | big number: 5 copies | 5 |
| 8 | So the first move is always rotate the key at the provider. | ROTATE FIRST | The key icon snaps in half, a fresh teal key slides in. | checklist: 1 rotate the key (ticked) | 6 |
| 9 | Then clean the history with git filter-repo, and ask the team to re-clone. | CLEAN HISTORY | Terminal card draws on as the command types. The key vanishes from every commit circle. | terminal: git filter-repo --path secrets.env --invert-paths | 6 |
| 10 | Now build layers, so it never happens again. | FOUR LAYERS | Four empty frames draw on between the laptop and a lock labelled main | diagram: four empty gates | 4 |
| 11 | Layer one. A gitignore file keeps known names like dot env out. | LAYER 1 GITIGNORE | The first gate fills in. A file named .env bounces off it. | terminal: .gitignore with .env and *.pem, git check-ignore -v .env | 6 |
| 12 | Layer two. A pre-commit hook reads what is inside every file. | LAYER 2 PRE-COMMIT | A magnifier line-art slides over a file and the second gate lights up. | UI: .pre-commit-config.yaml with gitleaks hook, pre-commit install | 5 |
| 13 | Try to commit a fake key. Gitleaks spots it, and the commit is blocked. | COMMIT BLOCKED | Terminal card draws on. A red-free teal stop frame flashes around the line that reports the leak. | terminal: git commit -m "test" with Gitleaks finding, exit 1 | 7 |
| 14 | But a hook can be skipped with no-verify. | SKIPPABLE | Two halves: on the left a hook with the skip flag, on the right an empty frame where the guard was | versus split: hook on / hook skipped | 4 |
| 15 | Layer three. Gitleaks runs in CI on every pull request. | LAYER 3 CI SCAN | A pull request card slides in, a shield spins and a check turns red, then the leak is fixed. | UI: GitHub pull request with failed gitleaks check | 5 |
| 16 | Nobody can skip that check. | NO BYPASS | The word NO bypass draws on over the shield, one word at a time. | big number: 0 ways around it | 3 |
| 17 | Layer four. Branch protection makes that check required before anything reaches main. | LAYER 4 PROTECTED | The lock on main closes. A direct push arrow bounces off with a thud. | UI: GitHub ruleset page with required status check gitleaks | 6 |
| 18 | Four layers. One leaked key, stopped before it ever ships. | STOPPED | The four gates light up in order, left to right, and a clean arrow reaches main. | checklist: gitignore, pre-commit, CI scan, protected main (all ticked) | 5 |

**Held question:** Is the password gone?
**What the viewer keeps:**
1. Git keeps every version, so change the key first.
2. Use layers: gitignore, a hook, a check in CI, branch protection.
3. A hook can be skipped; a required check cannot.

**Who shares it:** Send this to someone who has a .env file.
**Comment question:** Did you guess right?

**Payoff line:** GIT NEVER FORGETS / so build four layers and rotate first
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** You deleted the password, but Git still has it. Here are the four layers that stop a leaked key, and the one step you must always do first.
**On-screen terms:** git commit, git push, git filter-repo, .gitignore, git check-ignore, pre-commit, Gitleaks, --no-verify, pull request, CI, branch protection, ruleset, rotate
