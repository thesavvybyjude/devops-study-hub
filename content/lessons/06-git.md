---
id: git
title: Git & GitHub
group: Foundations
order: 06
level: beginner → intermediate
time: 9h
summary: Track every change to your code with Git, collaborate through GitHub pull requests, and lock the repository down so secrets and bad merges never reach production.
clear: true
---
## Overview
Git is a distributed version control system. It stores the full history of a project as a chain of snapshots called commits, and every developer holds a complete copy of that history on their own machine. GitHub is a website that hosts Git repositories and adds the team features around them: pull requests, code review, issues, access control, security scanning and automation (GitHub Actions). Git is the tool, GitHub is one hosting service built on top of it. GitLab, Bitbucket, Gitea and Forgejo are alternatives, and the Git commands are identical on all of them.

In the DevOps pipeline, Git is the very first stage and the single source of truth. A commit or a merged pull request is the event that starts everything else: CI builds and tests the code, a scanner checks it, an image is built, and CD deploys it. The same idea extends past application code: Dockerfiles, Kubernetes manifests, Terraform files and pipeline definitions all live in Git, so infrastructure changes get the same history, review and rollback as code (this is the root of "GitOps"). Because so much depends on the repository, protecting it matters as much as using it.

After this lesson you will be able to: create and clone repositories; stage, commit, branch, merge and rebase confidently; recover from most mistakes using `reflog`, `restore` and `revert`; work through a feature-branch and pull-request flow; set up SSH authentication; choose a branching strategy and explain it in an interview; and harden a repository with `.gitignore`, pre-commit secret scanning, Gitleaks in CI, branch protection, CODEOWNERS and Dependabot.

Notes in this lesson use `main` as the default branch name and `git switch` / `git restore` (available since Git 2.23) instead of the older overloaded `git checkout`. Some older course videos use `master` and `checkout`; both still work, the new commands are simply clearer.

**You will be able to:**
- Explain the three areas and the commit graph, and use add, commit, branch, merge and rebase correctly.
- Work with remotes: clone, fork, fetch, pull and push, including a pull request flow.
- Undo changes at the right level and resolve a merge conflict step by step.
- Keep secrets out of a repository with ignore files, hooks, CI scans and branch protection.

**Before you start:** You are comfortable at a Linux shell: [Linux for DevOps](#linux) and [Shell Scripting](#scripting). You have a GitHub account or can make one.

## Why it matters
**Before Git:** code is shared by zip files and shared folders. Two people edit the same file and one overwrites the other. Nobody knows who changed a line or why. A bad release cannot be rolled back because the "last good version" is a folder called `final_v3_REAL`. Older centralised systems (SVN, CVS) fixed some of this but had one server: if it was down, nobody could commit or share code.

**After Git:** every change is a named, attributed, timestamped snapshot. Anyone can branch to experiment without touching working code, then merge back after review. Going back to the last known good state takes one command. Because every clone holds the full history, there is no single point of failure and most work happens offline and fast. GitHub adds the review and automation layer so that nothing reaches `main` without passing checks and a second pair of eyes.

**Real-world example:** the Kubernetes project has thousands of contributors across the world. Contributors fork the repository, work on feature branches, and open pull requests. A release branch such as `release-1.27` is cut from the main line, only fixes are accepted on it while it is tested, and a new minor version ships roughly every few months. No one shares a folder; the whole process is branches, reviews and automation. You can browse its branches and tags on GitHub to see the model working at scale.

**The security angle:** Git never forgets. A password or API key committed once lives in history, in every clone and in every fork. That is why a large part of this lesson is about prevention, and why the only real fix after a leak is rotating the secret.

## Diagram
```mermaid
flowchart LR
    WD["Working directory"] -->|git add| ST["Staging area"]
    ST -->|git commit| LR["Local repo"]
    LR -->|git push| FB["Feature branch on GitHub"]
    FB -->|open PR| PR{"Pull request"}
    PR -->|checks and review pass| MN["main branch"]
    MN -->|webhook| CI["CI pipeline"]
    CI --> CD["Deploy"]
    RM["Remote main"] -->|git pull or fetch| LR
    PR -.->|blocked by| BP["Branch protection and Gitleaks"]
```

## Core concepts
### Repository and the .git folder
A repository is a project folder plus a hidden `.git` directory. `git init` creates that directory. Inside it Git keeps `objects` (every file version, compressed and addressed by hash), `refs` (branch and tag pointers), `HEAD` (which branch you are on), `config` and `hooks`. Delete `.git` and you still have your files, but all history and tracking are gone. Analogy: the folder is your desk, `.git` is the filing cabinet that remembers every version of every paper that ever lay on it.

```bash
git init demo && cd demo && ls -a   # shows .git
```

<!-- simple: A Git repository is your project folder plus a hidden notebook called .git. The notebook holds every version of every file ever saved, plus labels such as branch names. Delete the notebook and the folder is just files again. -->
<!-- deep: <code>git init</code> creates <code>.git</code> with <code>objects</code> (compressed file versions addressed by hash), <code>refs</code> (branch and tag pointers), <code>HEAD</code> (the current branch) and config. Git is a content-addressed store with a history layer on top. The remote copy is another full repository, not just a backup. -->

### The three areas: working directory, staging, repository
A file moves through three places. The working directory holds your edits. The staging area (index) holds exactly what will go into the next commit. The repository holds committed snapshots. `git add` copies changes into staging, `git commit` stores the staged snapshot. Staging lets you build a clean, focused commit from a messy day of work: add only the related files or even only some hunks (`git add -p`). A file Git has never been told about is "untracked"; `git status` always names the state of each file and suggests the next command.

<!-- simple: Your files pass through three rooms. Edits happen in the workshop (working directory). You pick what goes in the next photo and put it on the table (staging). The commit takes the photo and files it away. add moves things onto the table, commit takes the photo. -->
<!-- deep: The working directory holds your edits, the index (staging area) holds what the next commit will contain, and the repository holds committed snapshots. <code>git add</code> copies changes into the index, <code>git commit</code> stores the index as a snapshot. Staging lets you split unrelated changes into separate, tidy commits. -->

### Commits, hashes and HEAD
A commit is a snapshot plus an author, a timestamp, a message and a pointer to its parent commit. Each is identified by a SHA hash (for example `a1b2c3d`), computed from its content, so history cannot be silently altered: change anything and the hash changes. `HEAD` is a pointer to the commit you are currently on (normally via a branch name). Write messages that say what changed and why ("add PayPal payment retry"); vague messages like "fix stuff" break the value of history for everyone, including future you.

<!-- simple: A commit is a labelled snapshot that remembers its parent, like a page in a book that says which page came before. The label is a long code made from the content, so nobody can quietly edit history: change anything and the code changes. -->
<!-- deep: A commit holds a tree snapshot, author, timestamp, message and parent hashes. Its SHA is computed from that content, so rewriting history produces new hashes. <code>HEAD</code> points at the commit you are on, usually via a branch name. Short hashes are fine if they are unique. -->

### Branches
A branch is just a movable label pointing at a commit, which is why creating one is instant and free. Use branches to isolate risky or long-running work from the stable line. `git switch -c feature/login` creates and switches. Short-lived branches (hours to a few days) are healthy; long-lived ones drift away from `main` and produce painful merges, so sync them often.

<!-- simple: A branch is just a sticky note on a commit, saying 'I am here'. Making a branch is instant because it only adds a note. Use branches to try things without disturbing the stable line. -->
<!-- deep: A branch is a movable pointer in <code>refs/heads</code> to a commit. Committing moves the current branch pointer forward. <code>git switch -c name</code> creates and switches. Short-lived branches (hours to a few days) merge more easily than long ones, which drift away from main. -->

### Remotes: origin, clone, fork, upstream
A remote is another copy of the repository, usually on GitHub. `origin` is the conventional name for the one you cloned from. A repository made with `git init` has no remote, so `git push` fails until you run `git remote add origin <url>`. Clone downloads a repository to your machine and sets up `origin`. A fork is a server-side copy under your own GitHub account; it is how you contribute to repositories you cannot write to, and it does not update itself, so you add the original as a second remote called `upstream` and pull from it.

<!-- simple: A remote is another copy of the repository somewhere else, usually GitHub. 'origin' is the nickname of the copy you cloned from. A repository you started yourself has no remote until you add one, so a push fails until then. -->
<!-- deep: <code>git remote add origin &lt;url&gt;</code> records a name and a URL. Clone copies the history and sets origin. A fork is a server-side copy under your account; add the original as <code>upstream</code> to follow it. Remotes are named bookmarks to URLs, nothing more. -->

### fetch, pull and push
`git fetch` downloads new commits from the remote but does not touch your files. `git pull` is fetch followed by a merge (or a rebase with `--rebase`). `git push` uploads your commits. The first push of a new branch uses `-u` (`--set-upstream`) so later you can just type `git push` and `git pull`. A good habit is `git pull --rebase` before starting work or before pushing, so your branch sits on top of the latest `main`.

<!-- simple: Fetch is looking at the mail without opening it: new commits are downloaded but your files stay as they are. Pull is fetch plus merging it into your work. Push is sending your commits to the remote. -->
<!-- deep: <code>git fetch</code> updates remote-tracking branches only. <code>git pull</code> is fetch followed by merge (or rebase with <code>--rebase</code>). <code>git push -u origin branch</code> uploads and records the upstream so later pushes need no arguments. A push is rejected if the remote has commits you have not integrated. -->

### Merge, fast-forward and merge conflicts
`git merge feature` brings another branch into the current one. If `main` has not moved, Git simply slides the pointer forward (a fast-forward). If both lines moved, Git creates a merge commit with two parents and keeps true history. A conflict happens when both sides changed the same lines; Git cannot choose, so it stops and writes markers (`<<<<<<<`, `=======`, `>>>>>>>`) into the file. You edit the file to the correct final content, remove the markers, `git add` it and finish with `git commit`. Resolve conflicts with the people who wrote the code when the intent is unclear.

<!-- simple: Merging joins two lines of work. If only one line moved, Git just slides the label forward. If both moved, Git makes a merge commit that joins them. A conflict happens when both lines changed the same spot and Git cannot choose, so a person decides. -->
<!-- deep: A fast-forward moves the pointer when the target is an ancestor. Otherwise Git creates a merge commit with two parents. A conflict is reported when both sides changed the same lines; Git writes <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt;</code>, <code>=======</code> and <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt;</code> markers. Resolve by editing the file, staging it and committing (or continuing the rebase). -->

### Rebase, squash and cherry-pick
Rebase replays your branch's commits on top of another branch, producing a straight line of history with new hashes. Merge preserves what happened; rebase rewrites it to look tidy. Golden rule: never rebase commits that others have already pulled (shared branches such as `main`). Cherry-pick copies a single commit onto the current branch, typical for backporting a hotfix to a release branch; for many commits use merge or rebase. Interactive rebase (`git rebase -i`) lets you squash, reorder and reword your own local commits before review. Note: interactive flags need a terminal editor; they are fine on your Ubuntu machine.

<!-- simple: Rebase picks up your commits and puts them down again on top of the latest main, giving a straight line. Merge keeps the real history with its branches. Never rebase commits other people already have, because it rewrites them. Cherry-pick copies one commit to another branch. -->
<!-- deep: Rebase replays commits onto a new base, creating new hashes. It gives linear history, but rewriting shared commits forces collaborators to reconcile. Squash combines several commits into one. Cherry-pick applies the change of a single commit elsewhere, handy for hotfix backports. -->

### Undoing things safely
Pick the tool by how far the change has travelled. Uncommitted edit: `git restore file`. Staged by mistake: `git restore --staged file`. Last commit message wrong and not yet pushed: `git commit --amend`. Bad commit already shared: `git revert <hash>`, which adds a new commit that cancels it and is safe for shared branches. `git reset --hard <hash>` moves your branch back and discards work; it is destructive, so avoid it on shared branches. If you do lose commits, `git reflog` lists every place HEAD has been, and you can reset or cherry-pick back to one. Correction to some older videos that present `reset --hard` as the normal way to go back: prefer `revert` when others may have the commits.

<!-- simple: Undoing depends on how far the mistake has travelled. If it is only in your files, restore them. If you staged it, unstage it. If you committed but have not pushed, amend. If it is already shared, add a new commit that reverses it. -->
<!-- deep: <code>git restore file</code> discards unstaged edits, <code>git restore --staged file</code> unstages, <code>git commit --amend</code> rewrites the last unpushed commit, <code>git revert &lt;hash&gt;</code> adds a new commit that undoes an earlier one and is safe for shared history. <code>git reset --hard</code> destroys uncommitted work and needs care. The reflog can often recover lost commits. -->

### Tags and releases
A tag is a permanent label on a commit, used for versions (`v1.0.0`). Annotated tags (`git tag -a`) carry a message and author and are the right choice for releases. Tags do not move, so a build "from v1.0.0" is reproducible. Pipelines often trigger on tag pushes, and a hotfix is branched from the production tag. On GitHub, a Release is a tag plus notes and downloadable files.

<!-- simple: A tag is a permanent label on one commit, like a bookmark that never moves. Releases use tags such as v1.0.0, so 'the version from v1.0.0' always means the same code. -->
<!-- deep: Annotated tags (<code>git tag -a</code>) store a message, author and date and suit releases. Tags are not pushed by default; use <code>git push origin tag</code>. Pipelines often trigger a release on a tag push, which makes builds reproducible. -->

### Branching strategies
A strategy is the team's written agreement on which branches exist and how work moves between them. Common models: trunk-based (very short branches merged to `main` many times a day, protected by CI and feature flags); GitHub flow (one `main`, short feature branches, pull request, merge, deploy); Gitflow (`main`, `develop`, `feature/*`, `release/*`, `hotfix/*`). The classic interview answer has four branch types: main (always the latest integration line), feature (new or breaking work), release (cut when a version's features are done; only testing and fixes, builds shipped from here), and hotfix (very short urgent production fix). The rule that ties it together: every change, wherever it was made, must flow back to `main`, so a hotfix is merged into the release branch and `main`. Textbook flows with one branch per environment (dev, qa, ppd, main) exist, but cost many clusters; budget-conscious teams use `dev` plus `main` with release candidates (RC1, RC2...). Real companies differ, so learn the one your team uses.

<!-- simple: A branching strategy is the team's agreement about which branches exist and how work travels. Trunk-based means everyone merges to main many times a day. GitHub flow means short feature branches and pull requests. Gitflow keeps long-lived release branches for slow-release products. -->
<!-- deep: Trunk-based development relies on small changes, CI and feature flags. GitHub flow uses one main with short branches reviewed by pull request. Gitflow adds develop and release branches, which suits scheduled releases but adds merge overhead. Choose the lightest model that matches your release cadence. -->

### Pull requests, code review and branch protection
A pull request (PR) is a request to merge one branch into another, with a discussion and a review. It is where tests run, reviewers comment and approvals are recorded. Branch protection (GitHub "rulesets" or classic branch protection rules) enforces the process: no direct pushes to `main`, a PR with a minimum number of approvals, required status checks, resolved conversations, no force pushes or deletions. CODEOWNERS names who must review which paths. Together these make `main` always deployable and give you an audit trail.

<!-- simple: A pull request is a polite request: please merge my branch. It is where tests run, people comment and approvals are recorded. Branch protection turns the polite habits into rules the system enforces. -->
<!-- deep: A PR hosts the discussion, status checks and review approvals. Branch protection or rulesets can require passing checks, approving reviews, up-to-date branches and block force pushes. Rules in code are stronger than team promises, and admins can be included in them. -->

### Hooks and Git hygiene automation
Hooks are scripts in `.git/hooks` that Git runs at certain moments, such as `pre-commit` before a commit is created. A non-zero exit blocks the action. Hooks are not copied when someone clones, so each developer has to install them. The `pre-commit` framework solves this by describing hooks in a committed `.pre-commit-config.yaml` that everyone installs with one command. Because local hooks can be skipped (`--no-verify`), they are a convenience layer; the real enforcement is CI plus branch protection, which no developer can bypass.

<!-- simple: A hook is a tiny script that Git runs at a chosen moment, such as before each commit. If the script fails, the commit is blocked. Hooks are not copied when someone clones, so the team shares them through a tool and a committed config. -->
<!-- deep: Hooks live in <code>.git/hooks</code> and are local, so they cannot be enforced centrally. The pre-commit framework reads a committed config and installs the hooks for each developer. Because hooks can be bypassed, CI must repeat the important checks. -->

### Repository security layers
Defence in depth for secrets, weakest to strongest: `.gitignore` (known filenames like `.env`), pre-commit hooks (patterns inside any file, local), history scans (periodic, covers old commits), and CI scanning on every pull request (cannot be skipped). On top of that sit access control (least privilege roles), branch protection, CODEOWNERS and automated dependency updates (Dependabot). No single layer is enough; the combination is.

<!-- simple: Protecting secrets works in layers, from weakest to strongest: ignore files, local hooks, history scans and CI scans. If a secret is ever committed, treat it as leaked: rotate it first, clean history second. -->
<!-- deep: <code>.gitignore</code> only protects known file names. A pre-commit hook scans content locally but can be skipped. A history scan finds old leaks. CI scanning on every pull request cannot be bypassed by a developer. Add branch protection and least-privilege access for the rest, and remember clones and forks may already hold a leaked value. -->

### Other Git hosts: Bitbucket, GitLab and your own
Git is the tool. GitHub is one company's website around it. The same repository can live on **GitHub**, **GitLab**, **Bitbucket** or a small server you run yourself, such as **Gitea** or **Forgejo**. Your commits, branches and tags do not change.

What does change is everything around Git: the name of the review page, the pipeline file, and how permissions work.

| Idea | GitHub | GitLab | Bitbucket |
|---|---|---|---|
| Review | Pull request | Merge request | Pull request |
| Pipeline file | `.github/workflows/*.yml` | `.gitlab-ci.yml` | `bitbucket-pipelines.yml` |
| Protect main | Branch ruleset | Protected branch | Branch restrictions |
| Often chosen because | Open source and the largest community | Everything in one tool, or self-hosted | The team already lives in Jira |

Bitbucket belongs to Atlassian, so put a Jira key such as `SHOP-42` in a branch name or commit and the ticket shows the work.

To move a repository with its full history, use a mirror clone and a mirror push. Issues, reviews and pipelines are not inside Git, so they need their own import.

<!-- simple: Git is the letter, and the hosts are different post offices. The letter is the same in all of them. Only the counter, the forms and the opening hours change. -->
<!-- deep: A remote is only a URL, and one repository can have several. `git clone --mirror` copies every ref, not only the branches you can see. Pull requests are kept under host-specific refs or in the host's database, so they do not travel cleanly. Large files in LFS have to be moved separately. -->

## Commands and examples
### First-time setup
Do this once per machine; Git stamps every commit with this identity.
```bash
sudo apt update && sudo apt install -y git      # Ubuntu package (git --version to check)
git config --global user.name  "Your Name"      # shown on every commit
git config --global user.email "you@example.com" # use your GitHub noreply address if you want privacy
git config --global init.defaultBranch main     # new repos start on main, not master
git config --global pull.rebase true            # make git pull rebase instead of creating merge commits
git config --global core.editor nano            # editor used for commit messages
git config --list --show-origin                 # see every setting and the file it came from
```

**Predict first.** Which two commands record who you are, and what happens if you skip them? <details><summary>Check your prediction</summary><code>git config --global user.name</code> and <code>user.email</code>. Without them Git guesses or refuses to commit with a warning, and commits would carry a wrong identity.</details>

**Trace it.**
1. Install Git with apt.
2. Set the name.
3. Set the email.
4. Check the saved values.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git config --global user.___ "Your Name"
git config --global user.___ "you@example.com"
```
<details><summary>Check the blanks</summary><code>name</code>, <code>email</code></details>

### Create a repository and make commits
The local lifecycle: edit, stage, commit.
```bash
mkdir calculator && cd calculator
git init                                  # creates .git
echo 'echo $((1+2))' > calc.sh            # a tiny project file
git status                                # calc.sh is untracked
git add calc.sh                           # stage it (git add . stages everything)
git commit -m "feat: add addition"        # store the snapshot
echo 'echo $((5-2))' >> calc.sh           # change the file
git diff                                  # unstaged changes
git add -p                                # stage interactively, hunk by hunk
git commit -m "feat: add subtraction"
git log --oneline --graph --decorate --all  # compact history with branch labels
git show HEAD                             # details of the latest commit
```

**Predict first.** After <code>git status</code> shows calc.sh as untracked, which command makes Git start tracking it? <details><summary>Check your prediction</summary><code>git add calc.sh</code> stages it, and then <code>git commit</code> records it. Until the commit, history does not contain the file.</details>

**Trace it.**
1. Create the folder and repository.
2. Make a file; status shows it untracked.
3. Stage it.
4. Commit it with a message.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git ___
git add calc.sh
git ___ -m "feat: add calc"
```
<details><summary>Check the blanks</summary><code>init</code>, <code>commit</code></details>

### Inspect history and find who changed what
Use when debugging: when did this line change, and which commit broke things?
```bash
git log -p -- calc.sh                 # history of one file with diffs
git log --author="Jude" --since="2 weeks ago" --oneline
git blame calc.sh                     # who last touched each line
git diff main..feature/login          # difference between two branches
git bisect start                      # binary search for the commit that introduced a bug
git bisect bad                        # current commit is broken
git bisect good v1.0.0                # this old tag was fine; Git checks out the middle commit
# test, then mark each step: git bisect good  OR  git bisect bad ; finish with:
git bisect reset
```

**Predict first.** Which command shows who last changed each line of a file? <details><summary>Check your prediction</summary><code>git blame calc.sh</code>. <code>git log -p -- file</code> shows the history of one file with diffs, and <code>git diff main..feature</code> compares branches.</details>

**Trace it.**
1. <code>log -p</code> follows one file.
2. <code>--author</code> and <code>--since</code> narrow the log.
3. <code>blame</code> shows the last author per line.
4. <code>diff</code> compares two refs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git log -p -- ___
git ___ calc.sh
```
<details><summary>Check the blanks</summary><code>calc.sh</code>, <code>blame</code></details>

### Ignore files with .gitignore
Keep secrets, dependencies and build output out of the repository. The file must be named exactly `.gitignore`, sit at the repo root and be committed.
```bash
cat > .gitignore <<'EOT'
# secrets and keys: never commit these
.env
.env.*
!.env.example        # but do keep the template with empty values
*.pem
id_rsa
*.tfstate
*.tfstate.*
# dependencies and build output are rebuilt from manifests
node_modules/
dist/
__pycache__/
.terraform/
EOT
git add .gitignore && git commit -m "chore: add gitignore"
git add .env          # prints "paths are ignored" if the rule works
git check-ignore -v .env   # shows which rule matched
# A file that was already tracked stays tracked; untrack it without deleting it:
git rm --cached .env && git commit -m "chore: stop tracking .env"
```

**Predict first.** What does the line <code>!.env.example</code> do? <details><summary>Check your prediction</summary>It re-includes the template: <code>.env.*</code> would ignore it, and the leading <code>!</code> negates that rule so the template can be committed with empty values.</details>

**Trace it.**
1. Ignore real secrets and keys.
2. Ignore state files.
3. Keep the example file with a negation.
4. Commit the ignore file itself.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
.env
.env.*
___.env.example
*.pem
```
<details><summary>Check the blanks</summary><code>!</code></details>

### Connect to GitHub with SSH
SSH keys avoid passwords entirely. GitHub no longer accepts account passwords over HTTPS, so choose SSH or a token.
```bash
ssh-keygen -t ed25519 -C "you@example.com"   # accept the default path; SET A PASSPHRASE
eval "$(ssh-agent -s)" && ssh-add ~/.ssh/id_ed25519   # cache the unlocked key
cat ~/.ssh/id_ed25519.pub                    # copy this PUBLIC key into GitHub > Settings > SSH and GPG keys
ssh -T git@github.com                        # expect: "Hi <user>! You've successfully authenticated"
# Never share or paste the file without .pub; that is your private key.
```

**Predict first.** Which file do you copy to GitHub, the private key or the one ending in <code>.pub</code>? <details><summary>Check your prediction</summary>The <code>.pub</code> public key. The private key never leaves your machine. Not run here: it needs a GitHub account.</details>

**Trace it.**
1. Create an ed25519 key and set a passphrase.
2. Load it into the agent.
3. Copy the public key.
4. Add it in GitHub settings and test with ssh -T.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ssh-keygen -t ___ -C "you@example.com"
cat ~/.ssh/id_ed25519.___
```
<details><summary>Check the blanks</summary><code>ed25519</code>, <code>pub</code></details>

### Push a local project to a new GitHub repo
Create an empty repository on GitHub (or with the `gh` CLI), then connect and push.
```bash
git branch -M main                                   # make sure the branch is called main
git remote add origin git@github.com:YOU/calculator.git   # attach the remote
git remote -v                                        # confirm fetch and push URLs
git push -u origin main                              # -u remembers the upstream
# Same thing with the free GitHub CLI (gh auth login first):
gh repo create calculator --private --source=. --remote=origin --push
```

**Predict first.** What does <code>git push -u</code> remember, and why is <code>git remote -v</code> useful? <details><summary>Check your prediction</summary><code>-u</code> remembers the upstream so later <code>git push</code> and <code>git pull</code> need no arguments. <code>git remote -v</code> lists the fetch and push URLs. Not run here: it needs a GitHub repository.</details>

**Trace it.**
1. Name the branch main.
2. Add the remote called origin.
3. Confirm the URL.
4. Push and set the upstream.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git branch -M ___
git remote add ___ git@github.com:YOU/calculator.git
git push -u origin main
```
<details><summary>Check the blanks</summary><code>main</code>, <code>origin</code></details>

### Clone, fork and keep a fork in sync
Contribute to a project you do not own.
```bash
git clone git@github.com:YOU/some-project.git        # your fork
cd some-project
git remote add upstream https://github.com/ORIGINAL/some-project.git
git fetch upstream                                   # download the original's new commits
git switch main
git merge upstream/main                              # or: git rebase upstream/main
git push origin main                                 # update your fork on GitHub
# Or fork and clone in one step with: gh repo fork ORIGINAL/some-project --clone
```

**Predict first.** Why is the original project added as <code>upstream</code> rather than <code>origin</code>? <details><summary>Check your prediction</summary><code>origin</code> is your fork, which you can push to. <code>upstream</code> is the original, which you only fetch from, then merge into your main. Not run here: it needs real remotes.</details>

**Trace it.**
1. Clone your fork.
2. Add the original as upstream.
3. Fetch its new commits.
4. Merge upstream/main into your main.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git remote add ___ https://github.com/ORIGINAL/some-project.git
git fetch upstream
git merge ___/main
```
<details><summary>Check the blanks</summary><code>upstream</code>, <code>upstream</code></details>

### Feature-branch and pull-request flow
The daily loop on most teams.
```bash
git switch main && git pull --rebase                 # start from the latest main
git switch -c feature/percentage                     # one branch per task
# ...edit files...
git add -A && git commit -m "feat: add percentage function"
git push -u origin feature/percentage                # publish the branch
gh pr create --fill --base main                      # open the pull request from the terminal
gh pr checks --watch                                 # wait for CI to finish
gh pr merge --squash --delete-branch                 # after approval; keeps main history clean
git switch main && git pull --rebase                 # sync your local main
git branch -d feature/percentage                     # delete the local branch
```

**Predict first.** Why start with <code>git pull --rebase</code> on main before making a feature branch? <details><summary>Check your prediction</summary>So the branch starts from the latest main and avoids needless merge commits. The branch is then pushed with <code>-u</code> and a pull request opened. Not run here: it needs a remote.</details>

**Trace it.**
1. Update main.
2. Create a branch for one task.
3. Commit and push the branch.
4. Open a pull request.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git switch main && git pull ___
git switch -c feature/percentage
git push -___ origin feature/percentage
```
<details><summary>Check the blanks</summary><code>--rebase</code>, <code>u</code></details>

### Merge versus rebase side by side
See the difference in history shape yourself.
```bash
git switch -c merge-example main
echo 'echo merge' >> calc.sh && git commit -am "feat: merge example"
git switch -c rebase-example main
echo 'echo rebase' >> calc.sh && git commit -am "feat: rebase example"
git switch main && echo '# note' >> README.md && git add . && git commit -m "docs: note"
git merge merge-example                  # creates a merge commit, true history kept
git switch rebase-example
git rebase main                          # replays the commit on top of main; fix conflicts if asked
git add calc.sh && git rebase --continue # after resolving a conflict
git log --oneline --graph --all          # one line is linear, the other has a merge bubble
```

**Predict first.** After both branches change <code>calc.sh</code> and main moves, which approach keeps a straight history, merge or rebase? <details><summary>Check your prediction</summary>Rebase, because it replays the branch commits on top of main. Merge keeps the branching shape and adds a merge commit.</details>

**Trace it.**
1. Two branches each add a line.
2. Main also moves.
3. Merging joins them with a merge commit.
4. Rebasing replays them on top of main.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git switch merge-example && git ___ main
git switch rebase-example && git ___ main
```
<details><summary>Check the blanks</summary><code>merge</code>, <code>rebase</code></details>

### Resolve a merge conflict
When Git stops with "CONFLICT", fix it step by step.
```bash
git merge feature/login          # prints CONFLICT (content): Merge conflict in app.js
git status                       # lists "both modified" files
# Open app.js: keep the right code, delete the <<<<<<< ======= >>>>>>> marker lines
git add app.js                   # mark it resolved
git commit                       # completes the merge (use git rebase --continue when rebasing)
git merge --abort                # or: give up and return to the state before the merge
```

**Predict first.** Which lines must you delete from the conflicted file before staging it? <details><summary>Check your prediction</summary>The marker lines made of seven angle brackets and equals signs. Keep the correct code, then <code>git add</code> the file and commit to finish the merge.</details>

**Trace it.**
1. Git stops and reports CONFLICT.
2. <code>git status</code> lists both-modified files.
3. Edit the file and remove markers.
4. Stage and commit.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git merge feature/login
git ___
git add app.js
git ___
```
<details><summary>Check the blanks</summary><code>status</code>, <code>commit</code></details>

### Stash work in progress
Switch tasks without committing half-finished work.
```bash
git stash push -m "wip login form"   # saves tracked changes, cleans the working tree
git switch main                      # do something urgent
git switch feature/login
git stash list                       # see saved stashes
git stash pop                        # re-apply the newest stash and drop it
```

**Predict first.** Does <code>git stash push</code> save untracked files by default? <details><summary>Check your prediction</summary>No, only tracked changes. Use <code>-u</code> to include untracked files. <code>stash pop</code> reapplies the saved work and removes the stash.</details>

**Trace it.**
1. Save the work with a message.
2. Do something else.
3. List the stashes.
4. Pop the stash to restore.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git stash ___ -m "wip login form"
git stash ___
```
<details><summary>Check the blanks</summary><code>push</code>, <code>pop</code></details>

### Undo mistakes safely
Pick the least destructive command that fits.
```bash
git restore calc.sh                  # discard unstaged edits to a file
git restore --staged calc.sh         # unstage but keep the edits
git commit --amend -m "better message"   # fix the last commit (only if not pushed)
git revert 3f2a1bc                   # new commit that undoes 3f2a1bc, safe on shared branches
git reflog                           # every position HEAD has held, even "lost" commits
git reset --hard HEAD@{2}            # jump back to a reflog entry (destructive to uncommitted work)
git push --force-with-lease          # only if you must rewrite YOUR OWN pushed branch; never on main
```

**Predict first.** Which undo command is safe for a commit that is already on GitHub? <details><summary>Check your prediction</summary><code>git revert &lt;hash&gt;</code>, which adds a new commit reversing the old one without rewriting shared history. <code>--amend</code> and <code>reset</code> rewrite history.</details>

**Trace it.**
1. <code>restore</code> discards unstaged edits.
2. <code>restore --staged</code> unstages.
3. <code>--amend</code> rewrites the last unpushed commit.
4. <code>revert</code> adds an undo commit.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git restore ___ calc.sh
git ___ 3f2a1bc
```
<details><summary>Check the blanks</summary><code>--staged</code>, <code>revert</code></details>

### Cherry-pick a hotfix and tag a release
Backport one fix to a release branch and mark a version.
```bash
git switch -c release/v1 main
git tag -a v1.0.0 -m "release 1.0.0"              # annotated tag with message
git push origin release/v1 v1.0.0                 # publish branch and tag
git switch -c hotfix/fix-login release/v1         # urgent fix branches from the release
echo 'echo fixed' >> calc.sh && git commit -am "fix: login crash"
git switch release/v1 && git merge --no-ff hotfix/fix-login
git switch main && git cherry-pick $(git rev-parse hotfix/fix-login)   # the fix must also reach main
git tag -a v1.0.1 -m "hotfix 1.0.1" release/v1 && git push origin v1.0.1
git log --graph --oneline --all                   # confirm the fix is on both lines
```

**Predict first.** Why create an annotated tag and push it explicitly? <details><summary>Check your prediction</summary>An annotated tag carries a message and author, and tags are not pushed by default. <code>git push origin release/v1 v1.0.0</code> publishes both the branch and the tag. A hotfix then branches from the release and its commit can be cherry-picked back.</details>

**Trace it.**
1. Branch for the release.
2. Tag the release.
3. Push branch and tag.
4. Fix on a hotfix branch and cherry-pick.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
git tag -___ v1.0.0 -m "release 1.0.0"
git push origin release/v1 ___
```
<details><summary>Check the blanks</summary><code>a</code>, <code>v1.0.0</code></details>

### Block secrets locally with pre-commit and Gitleaks
Automatic secret scanning before every commit, shared with the team through a committed config.
```bash
sudo apt install -y pipx && pipx install pre-commit   # or: pip install --user pre-commit
cat > .pre-commit-config.yaml <<'EOT'
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.24.0          # pin a real release tag; run "pre-commit autoupdate" to refresh
    hooks:
      - id: gitleaks      # scans staged changes for keys and tokens
EOT
pre-commit install                 # writes .git/hooks/pre-commit (first run is slow: it builds an environment)
printf 'aws_access_key_id = AKIA%s\n' "$(LC_ALL=C tr -dc 'A-Z2-7' </dev/urandom | head -c 16)" > secrets.env   # a random fake key; scanners skip AWS's ...EXAMPLE keys
git add secrets.env && git commit -m "test"   # expect: gitleaks reports a leak and the commit is blocked
rm secrets.env                     # remove the test file
```

**Predict first.** What stops a commit that contains a secret, and can a developer skip it? <details><summary>Check your prediction</summary>The pre-commit hook running Gitleaks blocks it locally. A developer can skip it with <code>--no-verify</code>, which is why CI repeats the scan. Not run here: it needs pipx and network access.</details>

**Trace it.**
1. Install pre-commit.
2. Commit a config naming Gitleaks.
3. Install the hook for each clone.
4. Commits are scanned automatically.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
pipx install ___
pre-commit ___
```
<details><summary>Check the blanks</summary><code>pre-commit</code>, <code>install</code></details>

### Scan the whole history and wire Gitleaks into CI
History scans catch old leaks; the CI job is the last line of defence because developers cannot skip it.
```bash
gitleaks detect -v                 # scan every commit in the repo (gitleaks must be installed)
gitleaks detect --source . --exit-code 1   # non-zero exit when leaks are found, for pipelines
```
```yaml
# .github/workflows/gitleaks.yml  (the folder path must be exactly this or the workflow never runs)
name: gitleaks
on:
  pull_request:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0               # full history so old commits are scanned too
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}   # default token, nothing to create
          # GitHub organisations may also need a GITLEAKS_LICENSE secret; personal repos do not
```

**Predict first.** Which command makes Gitleaks return a failing exit code for a pipeline? <details><summary>Check your prediction</summary><code>gitleaks detect --source . --exit-code 1</code> returns non-zero when leaks are found. The CI job is the last line of defence because developers cannot skip it.</details>

**Trace it.**
1. Scan every commit.
2. Fail the job on a finding.
3. Run it on each pull request.
4. Block merging when it fails.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gitleaks ___ -v
gitleaks detect --source . --exit-code ___
```
<details><summary>Check the blanks</summary><code>detect</code>, <code>1</code></details>

### CODEOWNERS and Dependabot
Require the right reviewers and get automatic pull requests for vulnerable dependencies.
```bash
mkdir -p .github
cat > .github/CODEOWNERS <<'EOT'
# last matching rule wins; users or teams can be listed
*                 @your-username
/infra/           @your-username @devops-team
/.github/         @your-username
EOT
```
```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"            # also: pip, docker, gomod, maven, github-actions
    directory: "/"
    schedule:
      interval: "daily"
    open-pull-requests-limit: 10
  - package-ecosystem: "github-actions" # keeps actions/checkout and friends up to date
    directory: "/"
    schedule:
      interval: "weekly"
```

**Predict first.** In CODEOWNERS, which rule wins when two patterns match? <details><summary>Check your prediction</summary>The last matching rule. Dependabot opens pull requests for vulnerable dependencies. Not run here: both need GitHub.</details>

**Trace it.**
1. Create the folder.
2. List patterns and owners.
3. The last match wins.
4. The owner is requested for review.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mkdir -p ___
cat > .github/CODEOWNERS <<'EOT'
/infra/ @your-username @devops-team
EOT
```
<details><summary>Check the blanks</summary><code>.github</code></details>

### Protect main from the command line
Branch protection can also be scripted with the GitHub CLI and API (you need admin rights on the repo; on private repos the Free plan may not enforce rules, public repos always can).
```bash
gh api -X PUT repos/YOU/calculator/branches/main/protection \
  -H "Accept: application/vnd.github+json" \
  --input - <<'EOT'
{
  "required_status_checks": { "strict": true, "contexts": ["scan"] },
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 1, "require_code_owner_reviews": true },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
EOT
git push origin main   # direct push should now be rejected (if you are not bypassing as admin)
```

**Predict first.** What do you need before this command can succeed? <details><summary>Check your prediction</summary>Admin rights on the repository (and a plan that enforces rules on private repos). Not run here: it needs a GitHub token and a real repository.</details>

**Trace it.**
1. Call the branch protection API.
2. Send a JSON body of rules.
3. Require reviews and checks.
4. Block force pushes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gh api -X ___ repos/YOU/calculator/branches/main/protection \
  -H "Accept: application/vnd.github+json" \
  --input - <<'EOT'
{}
EOT
```
<details><summary>Check the blanks</summary><code>PUT</code></details>

### Audit repository access with the GitHub API
A small script for access reviews and offboarding: list who has read access. Keep the token in an environment variable, never in the script.
```bash
#!/bin/bash
# usage: ./list-users.sh OWNER REPO   (needs: sudo apt install -y jq curl)
set -euo pipefail
[ "$#" -ne 2 ] && { echo "usage: $0 owner repo"; exit 1; }   # helper: check the argument count
: "${GITHUB_TOKEN:?export GITHUB_TOKEN first}"                # fail early if the token is missing
curl -s -H "Authorization: Bearer ${GITHUB_TOKEN}" \
  "https://api.github.com/repos/$1/$2/collaborators" |        # note: api.github.com, not github.com
  jq -r '.[] | select(.permissions.pull == true) | .login'    # keep only users with read access
```

**Predict first.** Where does the token come from and why is it never written in the script? <details><summary>Check your prediction</summary>From an environment variable. A token in a script ends up in version control and history. The script lists who has access for access reviews and offboarding. Not run here: it needs a token.</details>

**Trace it.**
1. Check two arguments.
2. Read the token from the environment.
3. Call the API for collaborators.
4. Print one line per user.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
[ "$#" -ne ___ ] && { echo "usage: $0 owner repo"; exit 1; }
: "${GITHUB_TOKEN:?export GITHUB_TOKEN first}"
```
<details><summary>Check the blanks</summary><code>2</code></details>

### Remove a leaked secret (after rotating it)
Step zero is always rotate the credential at the provider. Cleaning history is secondary because clones and forks may already exist.
```bash
# 1. ROTATE the leaked key at its provider first (AWS, database, API vendor...)
pipx install git-filter-repo                      # the maintained replacement for filter-branch
git filter-repo --path secrets.env --invert-paths # rewrite history without that file
git remote add origin git@github.com:YOU/calculator.git   # filter-repo removes the remote on purpose
git push --force-with-lease --all                 # then ask collaborators to re-clone
```

**Predict first.** What is step zero when a secret is leaked, and why? <details><summary>Check your prediction</summary>Rotate the credential at its provider, because clones and forks may already have the old value. Cleaning history is secondary. Not run here: it rewrites history of a real repository.</details>

**Trace it.**
1. Rotate the credential first.
2. Use git-filter-repo to remove the file from history.
3. Force-push and tell collaborators to re-clone.
4. Add scanning so it cannot happen again.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
# 1. ___ the leaked key at its provider first
pipx install git-filter-repo
```
<details><summary>Check the blanks</summary><code>ROTATE</code></details>

### One repository, two hosts
Two folders play the part of two hosts, so you can try it with no account.
```bash
cd "$(mktemp -d)" && export GIT_AUTHOR_NAME=you GIT_AUTHOR_EMAIL=you@example.com GIT_COMMITTER_NAME=you GIT_COMMITTER_EMAIL=you@example.com
git init -q --bare old-host.git && git init -q --bare new-host.git
git init -q -b main app && cd app
echo hi > a.txt && git add . && git commit -qm "first" && git tag v1
git remote add origin ../old-host.git && git push -q origin main --tags && cd ..
git clone -q --mirror old-host.git moving.git 2>/dev/null
git -C moving.git push -q --mirror ../new-host.git
git -C new-host.git for-each-ref --format='%(refname)'
```
Output from a real run:
```text
refs/heads/main
refs/tags/v1
```

**Predict first.** Which names will the new host have at the end? <details><summary>Check your prediction</summary>refs/heads/main and refs/tags/v1. The mirror carried both the branch and the tag.</details>

**Trace it.**
1. Two bare repositories stand in for two Git hosts.
2. The app is pushed to the old one, with its tag.
3. A mirror clone copies every ref.
4. A mirror push writes them all to the new host.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
git clone --mirror OLD_URL moving.git
git -C moving.git push --___ NEW_URL
```
<details><summary>Check the blanks</summary><code>mirror</code></details>

## Try it
### Lab 1: Local history and time travel
Goal: create commits, inspect them, and undo a change safely.
1. `mkdir git-lab && cd git-lab && git init`
2. Create `calc.sh` containing `echo $((1+2))`, then `git add calc.sh && git commit -m "feat: add"`.
3. Append `echo $((5-2))` to the file, run `git diff`, then add and commit it as "feat: subtract".
4. Run `git log --oneline` and note both hashes.
5. Undo the second commit without losing history: `git revert HEAD --no-edit`.
6. Run `git log --oneline` again, then deliberately run `git reset --hard HEAD~2`, and recover with `git reflog` and `git reset --hard HEAD@{1}`.

**Verify:** `git log --oneline` shows three commits (add, subtract, Revert "feat: subtract") and `cat calc.sh` prints only the addition line; after the reflog recovery the same three commits are back.

### Lab 2: Branches, merge, rebase and a conflict
Goal: see the shape difference between merge and rebase and resolve a real conflict.
1. In a repo with one commit on `main`, create `merge-example` and `rebase-example` branches. In each, append a different line to the same last line of `calc.sh` and commit.
2. On `main`, add a commit touching a different file.
3. Run `git merge merge-example` and read the history with `git log --oneline --graph --all`.
4. Switch to `rebase-example` and run `git rebase main`. When the conflict appears, open the file, keep both lines, delete the markers, run `git add calc.sh` and `git rebase --continue`.
5. Fast-forward `main` onto the rebased branch with `git switch main && git merge rebase-example`.

**Verify:** `git log --oneline --graph --all` shows one merge commit (from step 3) and a straight, merge-free stretch for the rebased commit; `git status` reports "nothing to commit, working tree clean" and `grep -c '<<<<' calc.sh` prints `0`.

### Lab 3: Layered secret protection
Goal: stop a fake secret at every layer, from `.gitignore` to CI.
1. Add the `.gitignore` from the examples (it must include `.env` and `secrets.env`) and commit it. Run `git add .env` and read the "paths are ignored" message.
2. Create `config.txt` with a random fake key: `printf 'aws_access_key_id = AKIA%s\n' "$(LC_ALL=C tr -dc 'A-Z2-7' </dev/urandom | head -c 16)" > config.txt`. Scanners skip AWS's own `...EXAMPLE` keys on purpose, so make a random fake one. This file is not ignored.
3. Install `pre-commit`, add the Gitleaks config and run `pre-commit install`. Try to commit `config.txt` and watch it fail.
4. Bypass locally on purpose with `git commit --no-verify` on a branch called `leak-test` to prove local hooks can be skipped, then push the branch to a GitHub repo that contains the Gitleaks workflow and open a pull request.
5. Observe the failed check, then delete the file, run `gitleaks detect -v` to see the commit still sits in history, and rewrite or recreate the branch.

**Verify:** step 3 prints a Gitleaks finding naming the file and rule and returns a non-zero code (`echo $?` prints `1`); the pull request shows a red "gitleaks" check ("leaks detected"); after cleanup a fresh PR shows the check green.

### Lab 4: Protect main and practise the PR flow
Goal: make direct pushes to `main` impossible and ship a change only by review.
1. Create a public repository (rulesets are enforced on public repos on the Free plan; private repos may need a paid plan) and push the project from Lab 1.
2. In Settings, Rules, Rulesets, create a branch ruleset targeting the default branch with: require a pull request, 1 approval, resolve conversations, block force pushes and deletions, and require your Gitleaks status check.
3. Add `.github/CODEOWNERS` and `.github/dependabot.yml` through a feature branch and a pull request, not a direct push.
4. Try `git push origin main` with a new local commit and read the rejection.
5. Merge the PR with squash and delete the branch.

**Verify:** `git push origin main` ends with a message containing "protected branch" (or "rule violations"); `gh pr view --json state -q .state` prints `MERGED`; `git log --oneline -1` on an updated `main` shows the squashed commit.

### Lab 5: Take the running project through the Git half of the pipeline
Goal: build the Git foundation that every later lesson (CI, Docker, Kubernetes, Terraform) will plug into, using one small Node.js app.
1. Create `devops-demo` with a minimal Express (or plain Node `http`) app that reads `PORT` from `process.env.PORT || 5000`, plus `package.json`, `.env.example` (keys only), a strong `.gitignore` and a README. Commit to `main` and push to a new GitHub repo.
2. Use the dual-branch layout: create `dev` from `main`. All work now happens on `feature/*` branches merged into `dev` by pull request; `main` receives only reviewed merges from `dev`.
3. Add `.pre-commit-config.yaml` (Gitleaks), `.github/workflows/gitleaks.yml`, `CODEOWNERS` and `dependabot.yml` on a feature branch and merge by PR.
4. Add a branch ruleset for `main` and `dev` requiring PRs and the Gitleaks check.
5. Release v1: open a PR from `dev` to `main`, merge it, then tag `v1.0.0` on `main` and publish a GitHub Release with `gh release create v1.0.0 --generate-notes`.
6. Simulate a production bug: branch `hotfix/typo` from the `v1.0.0` tag, fix, PR to `main`, tag `v1.0.1`, then merge or cherry-pick the fix back into `dev`.

**Verify:** `git log --oneline --graph --all` shows the fix reachable from both `main` and `dev`; `git tag` lists `v1.0.0` and `v1.0.1`; `gh release list` shows the release; `git ls-files | grep -c '^.env$'` prints `0`.

## Common mistakes
- **`git push` does nothing useful or says "no configured push destination"** — the repo was made with `git init` and has no remote → `git remote add origin <url>`, then `git push -u origin main`.
- **A pushed secret is "deleted" by a new commit but is still exposed** — Git history keeps every version, and clones and forks may already hold it → rotate the secret first, then optionally rewrite history with `git filter-repo`.
- **`.gitignore` added but the file still shows as changed** — the file was already tracked and ignore rules only affect untracked files → `git rm --cached <file>` and commit.
- **The pre-commit hook never fires** — the script in `.git/hooks/pre-commit` is not executable, or the framework was never installed on this clone → `chmod +x .git/hooks/pre-commit`, or run `pre-commit install` after every fresh clone.
- **The GitHub Actions workflow never runs** — the YAML file is at the repo root or in a misspelled folder → it must be under `.github/workflows/`; push again or reopen the pull request to trigger it.
- **Branch ruleset exists but direct pushes still work** — rules are not enforced on private repos of a Free plan, or the pusher is on the bypass list or an admin without "enforce for admins" → use a public repo, upgrade the plan, or restrict the bypass list to a minimum.
- **Hotfix reappears in the next release** — the fix was merged only into the release branch → always merge or cherry-pick hotfixes back to `main` (and `dev`) as well.
- **New commits keep landing on a release branch under test** — unstable release candidates → treat release branches as fixes-only and cut a new RC for each fix.
- **"Merge head exists" or "You have unmerged paths"** — uncommitted work or an unfinished merge blocks the next command → commit or stash first, finish with `git add` and `git commit`, or `git merge --abort`.
- **Giant painful merge at the end of a long-lived feature branch** — the branch drifted from `main` for weeks → rebase or merge `main` into the branch often and keep branches small.
- **Lost work after `git reset --hard`** — the command discards uncommitted changes and moves the branch pointer → recover committed work with `git reflog`; uncommitted work cannot be recovered, so prefer `git revert`, `git restore` and `git stash`.
- **Force-push overwrote a teammate's commits** — plain `git push --force` ignores what is on the remote → use `--force-with-lease` and only on your own branches, never on `main`.
- **HTTPS push asks for a password that is rejected** — GitHub no longer accepts account passwords for Git operations → use SSH keys, or a personal access token (fine-grained, least scopes) as the password.
- **Rebase conflict repeats on every commit** — the same lines changed across many commits of your branch → squash first with `git rebase -i`, or abort with `git rebase --abort` and use merge instead.
- **Wrong author on commits** — `user.name` and `user.email` were never set, so Git guessed → set them with `git config --global`; fix recent unpushed commits with `git commit --amend --reset-author`.
- **`jq: cannot index string with string` in an API script** — the API returned an error object instead of a list (wrong repo name or no permission) → print the raw response and check the repo name and token scopes.

## Security notes
- **Never commit secrets.** Treat any committed credential as compromised, even if removed in a later commit; the only real remediation is revoking and rotating it. Prevention beats cleanup.
- **Layer your defences:** `.gitignore` for known files, a `pre-commit` hook with Gitleaks for patterns, periodic `gitleaks detect` over full history (every few months, or on a schedule across all repos), and Gitleaks in CI on every pull request. Local controls rely on each developer; CI enforcement does not.
- **Turn on GitHub secret scanning and push protection** where available (free for public repos, part of GitHub Advanced Security for private ones). Push protection blocks known token formats before they land.
- **Commit `.env.example`, never `.env`.** The example holds keys with empty or fake values. Real values come from a secret manager or CI secrets. Remember that Vite `VITE_` variables are baked into the browser bundle and are public, not secret.
- **Protect important branches:** require pull requests, at least one approval (two for sensitive code), resolved conversations, approval of the most recent push so new commits cannot sneak in after review, required status checks, no force pushes, no deletions. Keep the bypass list limited to admins, and think about whether admins should be exempt at all.
- **Least privilege access:** read for QA and auditors, triage for reviewers, write for developers, maintain for team leads, admin only for DevOps. Set the organisation base permission to read, disable member repo creation, and attach teams per repo rather than org-wide. Review access when roles change or people leave. Private repositories by default; public only deliberately.
- **Use CODEOWNERS** with "require review from code owners" so changes to sensitive paths (infrastructure, workflows, auth code) need the right people.
- **Personal access tokens:** prefer fine-grained tokens with a short expiry and one repository; avoid `delete_repo` and admin scopes; keep them in environment variables or a credential helper, never in scripts or screenshots. Prefer SSH keys with a passphrase and one key per person; never share a team key. Automation (Jenkins, CI) gets its own deploy key or app, not a person's key.
- **Sign commits** with an SSH or GPG key (`git config gpg.format ssh`, `commit.gpgsign true`) and enable "require signed commits" if your team needs proof of authorship.
- **Lock down GitHub Actions:** set `permissions: contents: read` by default, pin third-party actions to a release tag or commit SHA, and do not expose secrets to pull requests from forks (GitHub already withholds them). Dependabot with the `github-actions` ecosystem keeps pins fresh.
- **Dependency hygiene:** enable Dependabot alerts and version updates so vulnerable libraries in `package.json`, `requirements.txt`, Dockerfiles and `go.mod` become reviewable pull requests.
- **Internal does not mean safe.** Open registration or company-wide "internal" visibility lets many people read all source and any historical secrets. Scope visibility, use SSO and two-factor authentication, and monitor audit logs for unusual bulk cloning.
- **Hooks are not shared by cloning,** so never depend on them alone; and `--no-verify` skips them. Keep the CI scan as the authority.
- **Do not paste real keys into issues, PR comments or CI logs.** Mask secrets in pipelines and disable debug echo of environment variables.

## Interview questions
**Q:** What is Git and how is it different from GitHub?
**A:** Git is an open-source distributed version control tool that runs locally and tracks changes. GitHub is a hosting platform built on Git that adds pull requests, issues, access control and automation like Actions.

**Q:** Centralised versus distributed version control?
**A:** In centralised systems such as SVN one server holds the history, so if it is down nobody can share code. In distributed systems such as Git every developer has the full repository, so work is fast, offline-capable and has no single point of failure.

**Q:** What is the difference between the working directory, staging area and repository?
**A:** The working directory is your editable files; staging holds what goes into the next commit; the repository stores committed snapshots. `git add` moves changes to staging and `git commit` stores them.

**Q:** What is in the `.git` folder?
**A:** All the repository data: `objects` (content and commits), `refs` (branches and tags), `HEAD`, `config` and `hooks`. Deleting it removes history and tracking but leaves your files.

**Q:** Clone versus fork?
**A:** Clone downloads a repository to your machine. Fork creates your own server-side copy under your account, used to contribute to repositories you cannot write to; a fork does not auto-update from the original.

**Q:** `git fetch` versus `git pull`?
**A:** Fetch downloads remote changes without changing your files. Pull is fetch plus merge (or rebase), so it updates your working branch.

**Q:** Merge versus rebase versus cherry-pick?
**A:** Merge joins two histories with a merge commit and preserves what happened. Rebase replays your commits on top of another branch for linear history, rewriting them. Cherry-pick copies one chosen commit, typical for backporting a fix. Never rebase shared branches.

**Q:** How do you resolve a merge conflict?
**A:** Open the files Git marked, decide the correct final content (talking to the authors if needed), remove the conflict markers, `git add` the files, then `git commit` or `git rebase --continue`.

**Q:** Explain your branching strategy.
**A:** `main` is the always-current integration branch. Feature branches hold new work and merge back by pull request. A release branch is cut when a version is feature-complete and only takes fixes while it is tested. A hotfix branch is a short-lived production fix that must be merged into both the release branch and `main`.

**Q:** Why not release directly from `main`?
**A:** `main` keeps receiving new development, so it is a moving target. A release branch is frozen for testing, giving a stable, reproducible version to ship.

**Q:** A developer pushed an AWS key to GitHub. What do you do?
**A:** Rotate or revoke the key immediately, because clones and forks may exist. Then check cloud logs for misuse, remove the key from history if needed with `git filter-repo`, and add prevention: `.gitignore`, pre-commit Gitleaks, and a CI scan.

**Q:** What is the difference between `.gitignore` and a pre-commit hook for secrets?
**A:** `.gitignore` only skips named files and patterns that are untracked. A hook inspects the content of what is being committed, so it can catch a key hard-coded inside any file.

**Q:** How do you enforce that secret scanning cannot be skipped?
**A:** Run Gitleaks as a required status check in CI on every pull request and combine it with branch protection, because local hooks can be bypassed with `--no-verify`.

**Q:** What does branch protection do?
**A:** It stops direct pushes to important branches, forces pull requests, can require approvals, code-owner review and passing checks, and blocks force pushes and deletions. It keeps `main` deployable and auditable.

**Q:** What is CODEOWNERS?
**A:** A file mapping paths to the users or teams who must review changes there. With the "require code owner review" rule, they are automatically requested and must approve.

**Q:** You ran `git reset --hard` and lost a commit. Can you get it back?
**A:** Yes if it was committed: `git reflog` shows where HEAD used to be, and `git reset --hard <hash>` or `git cherry-pick <hash>` restores it. Uncommitted changes are not recoverable.

**Q:** When would you use `git revert` instead of `git reset`?
**A:** On shared branches. Revert adds a new commit that cancels an old one and keeps history intact; reset rewrites history and would break everyone who already pulled.

**Q:** Why does `git push` seem to do nothing on a new repo?
**A:** A repository created with `git init` has no remote configured. Add one with `git remote add origin <url>` and push with `-u`.

**Q:** What is Dependabot?
**A:** A GitHub bot that watches dependency manifests (npm, pip, Docker, Maven, Actions and more), compares versions with vulnerability data, and opens pull requests to update them.

## Quiz
### What does `git add` do?
- [ ] Uploads your changes to GitHub
- [x] Copies changes from the working directory into the staging area
- [ ] Creates a new branch
- [ ] Permanently stores a snapshot in history
> `git add` stages changes; only `git commit` stores a snapshot and only `git push` uploads it.

### A teammate already pulled your `main` branch commits. Which is the safest way to undo one bad commit?
- [ ] `git reset --hard HEAD~1` and force-push
- [ ] `git rebase -i` and delete the commit, then force-push
- [x] `git revert <hash>` and push the new commit
- [ ] Delete the `.git` folder and re-clone
> Revert adds a cancelling commit without rewriting shared history, so nobody's clone breaks.

### Which statement about `git fetch` is correct?
- [x] It downloads remote commits without changing your working files
- [ ] It merges the remote branch into your current branch
- [ ] It pushes local commits to the remote
- [ ] It deletes branches that no longer exist locally
> Fetch only updates remote-tracking references; `git pull` is fetch plus merge or rebase.

### You committed a database password and pushed it to a public repo, then deleted it in the next commit. What is the correct response?
- [ ] Nothing, the password is gone now
- [ ] Make the repo private and continue
- [x] Rotate the password immediately, then clean history if desired
- [ ] Add the filename to `.gitignore`
> Anyone could already have cloned or copied it, and history still contains it, so only rotating makes it harmless.

### Which tool best catches a hard-coded API key inside a `.py` file before the commit is created?
- [ ] `.gitignore`
- [ ] `git log`
- [x] A pre-commit hook running Gitleaks
- [ ] `git blame`
> `.gitignore` only skips named files; a pre-commit scanner reads the staged content and matches secret patterns.

### Why is a CI-based Gitleaks scan considered the strongest layer?
- [ ] It runs faster than local hooks
- [x] Developers cannot skip it with `--no-verify`
- [ ] It removes secrets from history automatically
- [ ] It works without any configuration file
> Local hooks depend on each developer, while a required CI check on every pull request cannot be bypassed locally.

### Where must a GitHub Actions workflow file live to run?
- [ ] In the repository root
- [ ] In `.git/hooks/`
- [x] In `.github/workflows/`
- [ ] In a folder named `actions/`
> GitHub only discovers workflow YAML files in the `.github/workflows/` directory.

### In the four-branch model, where must a hotfix for a production bug be merged?
- [ ] Only into the release branch
- [ ] Only into `main`
- [x] Into the supported release branch and into `main`
- [ ] Into a new feature branch only
> If the fix does not also reach `main`, the bug returns in the next release.

### What does rebasing a branch do?
- [ ] Deletes the branch from the remote
- [x] Replays its commits on top of another branch, creating new commits
- [ ] Keeps history exactly as it happened by adding a merge commit
- [ ] Copies one single commit onto the current branch
> Rebase rewrites the branch's commits onto a new base, so hashes change; that is why shared branches must not be rebased.

### What is CODEOWNERS used for?
- [ ] Granting admin rights to repository owners
- [ ] Blocking forks of the repository
- [x] Defining who must review changes to which paths
- [ ] Encrypting files in the repository
> With code-owner review required, changes to matching paths need approval from the listed users or teams.

### You ran `git reset --hard` and your last committed work disappeared from `git log`. What helps?
- [ ] `git stash pop`
- [x] `git reflog`, then reset to the earlier entry
- [ ] `git fetch --all`
- [ ] Nothing can recover committed work
> The reflog records previous positions of HEAD, so committed work remains reachable for a while.

### Recall (Shell Scripting): what does the exit code 0 mean?
- [ ] Failure
- [ ] A syntax error
- [ ] A signal
- [x] Success
> Zero means success and every other value signals failure. Git hooks use this to allow or block an action.

### Recall (Shell Scripting): why should you quote a shell variable such as "$file"?
- [ ] Quotes make commands faster
- [ ] It encrypts the value
- [ ] It is required for comments
- [x] A value with spaces would otherwise split into several words
> Unquoted expansions are split on whitespace and may be glob-expanded, which breaks file names with spaces.

### Recall (Networking Essentials): which port does SSH use by default?
- [ ] 80
- [ ] 443
- [x] 22
- [ ] 3306
> SSH listens on TCP 22. Git over SSH uses the same port to GitHub.

### A team moves from GitLab to GitHub with a mirror push. What must be rebuilt by hand or imported separately?
- [x] Merge request discussions and the pipeline definition
- [ ] The commit history
- [ ] Branches
- [ ] Tags
> Git carries commits, branches and tags. Reviews and pipelines belong to the host.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `git init` | Create a new repository (`.git` folder) |
| `git clone <url>` | Download a repository and set `origin` |
| `git status` | Show tracked, staged and untracked files |
| `git add <file>` / `git add -p` | Stage a file / stage hunk by hunk |
| `git commit -m "msg"` | Store the staged snapshot |
| `git commit --amend` | Rewrite the last unpushed commit |
| `git diff` / `git diff --staged` | Unstaged / staged changes |
| `git log --oneline --graph --all` | Compact visual history of all branches |
| `git show <hash>` | Details of one commit |
| `git blame <file>` | Who last changed each line |
| `git switch -c <name>` | Create and switch to a branch |
| `git branch -d <name>` | Delete a merged branch |
| `git merge <branch>` | Join a branch into the current one |
| `git rebase <branch>` | Replay your commits on top of another branch |
| `git rebase -i HEAD~3` | Squash or reword your last 3 local commits |
| `git cherry-pick <hash>` | Copy one commit onto the current branch |
| `git fetch` | Download remote changes without merging |
| `git pull --rebase` | Fetch and replay your commits on top |
| `git push -u origin <branch>` | Publish a branch and set upstream |
| `git remote -v` / `git remote add` | List / add remotes |
| `git stash push` / `git stash pop` | Shelve work in progress / restore it |
| `git restore <file>` | Discard unstaged edits |
| `git restore --staged <file>` | Unstage a file |
| `git revert <hash>` | Undo a commit with a new commit (safe when shared) |
| `git reset --hard <hash>` | Move branch and discard changes (destructive) |
| `git reflog` | History of where HEAD has been, for recovery |
| `git tag -a v1.0.0 -m "msg"` | Create an annotated release tag |
| `git bisect` | Binary-search for the commit that broke something |
| `.gitignore` | List of paths Git should not track |
| `git rm --cached <file>` | Untrack a file but keep it on disk |
| `pre-commit install` | Activate hooks from `.pre-commit-config.yaml` |
| `gitleaks detect` | Scan commits and files for secrets |
| `CODEOWNERS` | Maps paths to required reviewers |
| Ruleset / branch protection | Enforces PRs, approvals and checks on branches |
| `gh pr create` / `gh pr merge` | Open and merge pull requests from the terminal |

## Go deeper
- DevSecOps for Git and GitHub, Top 10 Security Practices with Demos (DevSecOps Zero to Hero, Day 2) — hands-on `.gitignore`, pre-commit, Gitleaks, rulesets, CODEOWNERS and Dependabot demos.
- DevOps to DevSecOps in 9 Hours (Practical Learning series) — why a committed secret is a P0 and how shift-left Git hygiene fits the bigger picture.
- DevSecOps Mega Project series, Day 2 Environment and Branching Strategy — environments, branch-per-environment versus release-candidate flows, GitHub organisation teams and rulesets.
- Git Branching Strategy, Real World Example (DevOps Zero to Hero, Day 10) — main, feature, release and hotfix branches with the Kubernetes example.
- Git Interview Q&A and Commands for DevOps (Day 11) — clone vs fork, merge vs rebase vs cherry-pick, conflicts, SSH.
- Git and GitHub, What is Git and Version Control (Day 9) — why version control exists and the local lifecycle.
- GitHub API shell scripting project (Day 8) — curl, jq and tokens for access audits.
- DevSecOps Source Code Security (TryHackMe walkthrough 6.1) and CICD and Build Security 7.4 — credential hygiene, access levels and source-code risks.
- Enterprise DevOps Playbook and Practical DevOps (books) — Gitflow, trunk and release branching in larger organisations.
- Securing DevOps, Security in the Cloud (Julien Vehent, Manning) — protecting the pipeline from repository to deployment.
- Pro Git (free book) — https://git-scm.com/book
- Git reference documentation — https://git-scm.com/docs
- GitHub Docs — https://docs.github.com/
- GitHub Actions documentation — https://docs.github.com/actions
- Gitleaks project — https://github.com/gitleaks/gitleaks
