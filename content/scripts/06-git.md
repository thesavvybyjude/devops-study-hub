---
module: git
title: "I deleted the password. Is it gone?"
length: 83
hook_style: self-interview question
character: Halima
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You committed a password. You deleted it. Is it gone? | IS IT GONE? | Halima deletes a line on screen; the word "password" fades, then its shadow stays | terminal: git commit -m "remove password" | 5 |
| 2 | Halima pushes her project to GitHub at midnight. | MIDNIGHT PUSH | A clock line-art spins to 12. A white arrow flies from her laptop to a cloud. | world scene | 4 |
| 3 | One file inside it holds a live cloud access key, copied from her notes. | LIVE KEY | A single file icon in the cloud turns emerald, a key badge pops on it. | diagram: laptop, GitHub cloud, file with key | 5 |
| 4 | She deletes the file in the next commit. Problem solved? | DELETED... | Terminal punch-in: the commands type on. The key file line is struck through, a hopeful tick appears. | terminal: git rm secrets.env, git commit -m "remove key", git push | 5 |
| 5 | What do you think? Gone, or not? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 5 |
| 6 | No. Git never forgets. History keeps every version of every file. | GIT NEVER FORGETS | The tick turns into a cross. A stack of commit circles draws on, the key still glows inside the older ones. | diagram: commit chain with key in commit 2 | 4 |
| 7 | Every clone and every fork can still hold that key. | EVERY CLONE | One laptop splits into five copies, each carrying a tiny glowing key. | big number: 5 copies | 5 |
| 8 | So the first move is always rotate the key at the provider. | ROTATE FIRST | The key icon snaps in half, a fresh emerald key slides in. | checklist: 1 rotate the key (ticked) | 4 |
| 9 | Then she cleans history with git filter-repo, and asks the team to re-clone. | CLEAN HISTORY | Terminal punch-in as the command types. The key vanishes from every commit circle. | terminal: git filter-repo --path secrets.env --invert-paths | 5 |
| 10 | Now Halima builds layers, so it never happens again. | FOUR LAYERS | Four empty frames draw on, left to right, between her laptop and a lock labelled main. | diagram: four empty gates | 4 |
| 11 | Layer one. A gitignore file keeps known names like dot env out. | LAYER 1 GITIGNORE | The first gate fills in. A file named .env bounces off it. | terminal: .gitignore with .env and *.pem, git check-ignore -v .env | 5 |
| 12 | Layer two. A pre-commit hook reads what is inside every file. | LAYER 2 PRE-COMMIT | A magnifier line-art slides over a file and the second gate glows. | UI: .pre-commit-config.yaml with gitleaks hook, pre-commit install | 5 |
| 13 | She tries to commit a fake key. Gitleaks spots it, and the commit is blocked. | COMMIT BLOCKED | Terminal punch-in. A red-free emerald stop frame flashes around the line that reports the leak. | terminal: git commit -m "test" with Gitleaks finding, exit 1 | 5 |
| 14 | But a hook can be skipped with no-verify. | SKIPPABLE | Split screen: left shows her skipping with the flag, right shows an empty frame where the guard was. | versus split: hook on / hook skipped | 4 |
| 15 | Layer three. Gitleaks runs in CI on every pull request. | LAYER 3 CI SCAN | A pull request card slides in, a shield spins and a check turns red, then the leak is fixed. | UI: GitHub pull request with failed gitleaks check | 5 |
| 16 | Nobody can skip that check. | NO BYPASS | The word NO bypass draws on over the shield, one word at a time. | big number: 0 ways around it | 3 |
| 17 | Layer four. Branch protection makes that check required before anything reaches main. | LAYER 4 PROTECTED | The lock on main closes. A direct push arrow bounces off with a thud. | UI: GitHub ruleset page with required status check gitleaks | 5 |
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
**Motion notes:**
- Beat 6 is the first punch: the tick flips to a cross on the word "never", with a short low thud.
- Act break after beat 9: the world scene resets to a clean grid and the four gate frames draw on (beat 10).
- Beat 13 punches in hard on the terminal line and holds for one second on the exit code 1.
- Beats 14 and 16 are the quick contrast: skippable, then no bypass. Keep both under four seconds.
- The final beat lights the four gates one per second, then cuts to the payoff line.
