---
id: scripting
title: Shell Scripting & Automation
group: Foundations
order: 05
level: beginner → intermediate
time: 8h
summary: Write safe, readable Bash scripts that automate repeated server and cloud tasks, run them on a schedule, and call APIs.
---
## Overview
A shell script is a plain text file of commands that the shell runs in order. Anything you type by hand more than twice (create users, check disk space, rotate logs, call a cloud API, back up a folder) can become a script. Bash is the shell you learn first because it is the default on almost every Linux server, container image and CI runner.

In the DevOps pipeline, scripts are the glue. They sit inside CI jobs (`run:` steps in GitHub Actions, `sh` steps in Jenkins), in Dockerfiles and container entrypoints, in cron jobs that report on servers, and in wrappers around bigger tools such as Ansible, Terraform or the AWS CLI. When a tool has no ready-made plugin, a 30-line script usually fills the gap.

After this lesson you will be able to: write a script with a correct shebang and safe defaults (`set -euo pipefail`), use variables, arguments, conditions, loops and functions, parse JSON with `jq`, call a REST API with `curl`, clean up with `trap`, schedule scripts with cron, lint them with ShellCheck, and know when to stop using Bash and switch to Python.

## Why it matters
**Before:** an engineer logs into 40 servers one by one to check disk usage, forgets two of them, and a full disk takes a service down at night. Creating 1,000 files, users or buckets by hand is simply not possible, and every person does the steps slightly differently.

**After:** one script, stored in Git and reviewed like any code, does the same steps every time. It runs on a schedule, writes a labelled report, exits loudly on failure, and anyone on the team can read and improve it.

**Real-world example:** a cloud bill grows because developers forget to delete test resources. A DevOps engineer writes a Bash script that uses the AWS CLI and `jq` to list EC2 instances, S3 buckets, Lambda functions and IAM users into a report, and runs it daily from cron. Orphaned resources get noticed within a day instead of at month end. This exact "resource tracker" is a classic first portfolio project, and you will build a local version in the labs.

## Diagram
```mermaid
flowchart LR
    A[Write script.sh] --> B[Shebang plus set -euo pipefail]
    B --> C[chmod u+x]
    C --> D{How is it run?}
    D -->|By hand| E[./script.sh args]
    D -->|Schedule| F[cron or systemd timer]
    D -->|Pipeline| G[CI job step]
    E --> H[Commands, curl, jq]
    F --> H
    G --> H
    H --> I{Exit code}
    I -->|0| J[Success and logs]
    I -->|non-zero| K[Fail loudly and alert]
```

## Core concepts
### The shell, the script and the shebang
The shell reads commands and runs programs. A script is those commands saved in a file. The first line, the **shebang** (`#!/bin/bash`), tells the kernel which interpreter must run the file. Without it, your current shell guesses.

Be explicit about bash. On Ubuntu and Debian, `/bin/sh` is a link to **dash**, a smaller shell that lacks bash features such as `[[ ]]`, arrays and `{1..10}`. A script that works on your laptop under bash can break under `sh`. Use `#!/bin/bash`, or `#!/usr/bin/env bash` if bash may live elsewhere (macOS, NixOS).

```bash
#!/bin/bash
echo "Hello from $(hostname)"
```

### Running a script and file permissions
Linux refuses to run a new file until it has the execute bit. This is by design. Run it with `./script.sh` after `chmod u+x script.sh`, or with `bash script.sh` (no execute bit needed, and the shebang is ignored).

Permissions are three digits (owner, group, others). Each digit is read 4 plus write 2 plus execute 1. So 7 is rwx, 5 is r-x, 0 is nothing. Course demos often use `chmod 777`; that makes the file writable by everyone and is bad practice. Use `chmod 750` (owner full, group read and run) or `chmod 700` for private scripts.

### Variables, quoting and command substitution
Assign with no spaces around `=`: `name="Jude"`. Read with `$name` or `${name}`. Capture a command's output with `$(command)`: `today=$(date +%F)`.

**Always quote expansions**: `"$file"`. Unquoted, a value containing spaces splits into several words, and an empty value disappears, which turns `rm -rf $dir/` into `rm -rf /` when `dir` is empty. Single quotes stop all expansion; double quotes allow `$` expansion.

Environment variables are inherited by child processes only if exported: `export TOKEN=...`. Read them with a default: `"${PORT:-8080}"`, or demand them: `"${TOKEN:?TOKEN is not set}"`.

### Arguments and exit codes
Scripts receive arguments as `$1`, `$2`, ... `$#` is the count, `"$@"` is all of them, `$0` is the script name. Every command returns an **exit code** in `$?`: 0 means success, anything else means failure. `exit 1` ends your script with failure, which is how CI knows a step failed. Exit codes are the contract between your script and everything that calls it.

```bash
[ $# -eq 2 ] || { echo "usage: $0 <owner> <repo>" >&2; exit 1; }
```

### Conditions: test, [ ] and [[ ]]
`if` runs a command and checks its exit code. `[ ... ]` is the old `test` command, so the spaces inside the brackets are mandatory (`[ $n -gt 5 ]`, not `[$n -gt 5]`). `[[ ... ]]` is the bash version: safer with empty values, supports `&&`, `||`, patterns and regex.

Numbers use `-eq -ne -gt -lt -ge -le`. Strings use `= != -z` (empty) `-n` (not empty). Files use `-f` (file exists), `-d` (directory), `-r`, `-x`.

```bash
if [[ -f /etc/os-release && "$USER" != "root" ]]; then echo "normal user on linux"; fi
```

### Loops: for, while, until
`for` walks a list; `while` repeats while a command succeeds; `until` repeats until it succeeds. Bash has no `do ... while`. `break` leaves the loop; `continue` skips to the next round.

The classic way to read a file line by line is `while IFS= read -r line; do ...; done < file`. Never loop over `$(ls)`; use a glob (`for f in *.log`) which survives spaces in names.

```bash
for i in {1..100}; do                       # numbers 1 to 100
  if (( i % 3 == 0 || i % 5 == 0 )) && (( i % 15 != 0 )); then echo "$i"; fi
done
```

### Functions
Functions group steps and give them names. Arguments arrive as `$1`, `$2` inside the function. Use `local` for variables so they do not leak. A function "returns" an exit code; to return data, `echo` it and capture with `$(...)`.

```bash
usage() { echo "usage: $0 <env>" >&2; exit 1; }
log()   { printf '%s %s\n' "$(date '+%F %T')" "$*"; }
```

### Pipes, redirection and filters
`|` connects the standard output (stdout) of one command to the standard input (stdin) of the next. Only commands that read stdin work in a pipe: `grep`, `awk`, `sed`, `sort`, `wc`, `jq`, `cat`. `echo` ignores stdin, so `date | echo "now"` prints just "now".

Redirection: `>` overwrite, `>>` append, `2>` stderr, `2>&1` stderr to the same place as stdout, `< file` feed a file as input. Convention: errors and usage messages go to stderr (`>&2`) so that stdout stays clean for data.

Filter toolkit: `grep` picks lines, `awk '{print $2}'` picks a column, `cut -d, -f1`, `sort | uniq -c`, `wc -l` counts lines, `tr` swaps characters, `sed 's/old/new/'` substitutes.

### Safe mode: set -euo pipefail
By default Bash keeps going after an error, which can leave a half-built state. Four switches fix this:
- `set -e` exit when a command fails (checks only simple commands, with exceptions inside `if`, `&&`, `||`).
- `set -u` treat an unset variable as an error (catches typos like `$DIRR`).
- `set -o pipefail` a pipeline fails if any stage fails; without it `bad_cmd | sort` succeeds because `sort` succeeded.
- `set -x` print each command before running it. This is for debugging; do not leave it on in scripts that handle secrets, because it prints expanded values to logs.

Put each option on its own line so you can comment one out. The standard opening is `set -euo pipefail`. `set -e` is not a complete safety net: handle expected failures explicitly with `if ! cmd; then ...` or `cmd || true`.

### JSON and APIs with curl and jq
DevOps tools expose APIs as well as CLIs. `curl` makes HTTP calls; `jq` slices JSON. The pair covers most cloud and GitHub automation. Read the API reference to find the endpoint and method (for GitHub the host is `api.github.com`, not `github.com`).

Useful flags: `curl -sS` (silent but show errors), `-f` (fail on HTTP 4xx/5xx so `set -e` notices), `-L` (follow redirects), `-H` (header), `-X POST -d '...'`. `jq -r` prints raw strings without quotes. API permissions mirror the UI: if you cannot see something in the web interface, the API will refuse too.

### trap: cleanup and signals
Signals are notifications from the kernel: `SIGINT` is Ctrl+C, `SIGTERM` is a polite stop, `SIGKILL` (`kill -9`) cannot be caught. `trap 'handler' SIGNAL` runs your code when a signal arrives. The special name `EXIT` runs the handler however the script ends, which is ideal for deleting temp files.

Clean up only what you created (a `mktemp` path). A trap that runs `rm -rf *` is dangerous.

### Scheduling: cron and systemd timers
Cron runs commands at set times. A crontab line has five time fields then the command: `minute hour day-of-month month day-of-week command`. `0 18 * * *` is every day at 18:00; `*/5 * * * *` is every five minutes. Cron uses a minimal environment and a short `PATH`, so use absolute paths and redirect output to a log. Edit your table with `crontab -e`, list with `crontab -l`. On modern Ubuntu, a **systemd timer** gives you logs in `journalctl` and catch-up after downtime; cron remains the simplest option.

### Quality: ShellCheck, idempotence and when to stop
`shellcheck script.sh` is a free linter that catches missing quotes, bad tests and portability traps; run it locally and in CI. Write scripts to be **idempotent**: running twice gives the same result as running once (`mkdir -p`, `ln -sf`, check before creating).

Bash is weak at error handling, data structures, testing and scale. When a script grows past about 100-150 lines, needs nested data, retries or unit tests, move it to Python.

## Commands and examples
### Your first script, step by step
Create, make executable, run. Use `touch` or an editor; `touch` is the form safe inside automation because it never opens an editor.
```bash
nano hello.sh                 # write the script (Ctrl+O save, Ctrl+X exit)
cat hello.sh                  # check content
chmod u+x hello.sh            # give the owner permission to execute
./hello.sh                    # run with explicit path (current dir is not in PATH)
bash -x hello.sh              # run once in trace mode to debug without editing the file
```

### Script template with safe defaults
Copy this as the start of every script. The header records purpose and owner so the file explains itself.
```bash
#!/bin/bash
#######################################
# Purpose: report node health
# Author:  <your name>
# Date:    2026-12-05
# Version: 1.0
#######################################
set -euo pipefail            # stop on error, unset var, or failing pipe stage
IFS=$'\n\t'                  # safer word splitting (spaces no longer split)

readonly SCRIPT_NAME="${0##*/}"      # script file name without the directory

log()  { printf '%s [%s] %s\n' "$(date '+%F %T')" "$SCRIPT_NAME" "$*"; }
die()  { log "ERROR: $*" >&2; exit 1; }   # print error to stderr and fail

main() {
  log "starting"
  # ... your steps here ...
  log "done"
}
main "$@"                    # run main, passing all arguments through
```

### Node health report
A one-script spec sheet for any Linux box: disk, memory, CPU and a process check.
```bash
#!/bin/bash
set -euo pipefail

echo "=== Disk ===";   df -h /                       # usage of the root filesystem
echo "=== Memory ==="; free -h                       # human-readable RAM and swap
echo "=== CPU ===";    echo "cores: $(nproc)"; uptime  # core count and load averages

echo "=== Top 5 memory users ==="
ps -eo pid,user,%mem,comm --sort=-%mem | head -n 6   # header plus five rows

# PIDs of a named process; pgrep is safer than ps | grep | awk
if pids=$(pgrep -x sshd); then echo "sshd PIDs: $pids"; else echo "sshd not running"; fi
```

### Arguments, validation and usage
Validate input first so the script fails fast with a helpful message.
```bash
#!/bin/bash
set -euo pipefail

usage() { echo "usage: $0 <environment> <version>" >&2; exit 1; }
[[ $# -eq 2 ]] || usage                      # need exactly two arguments

env_name="$1"; version="$2"
case "$env_name" in                          # case is cleaner than many if/elif
  dev|stage|prod) ;;                         # allowed values
  *) echo "unknown environment: $env_name" >&2; exit 2 ;;
esac
echo "deploying $version to $env_name"
```

### Loops and counting idioms
The interview staples: divisible numbers, line counting and letter counting.
```bash
# numbers from 1-100 divisible by 3 or 5 but not by 15
for i in {1..100}; do
  if { (( i % 3 == 0 )) || (( i % 5 == 0 )); } && (( i % 15 != 0 )); then echo "$i"; fi
done

# count letter s (any case) in a word: tr deletes everything else, wc counts bytes
word="Mississippi"
echo "$word" | tr -cd 'sS' | wc -c           # prints 4

# read a file line by line without mangling spaces or backslashes
while IFS= read -r line; do echo "got: $line"; done < /etc/hostname

# find a target, then stop early
for n in 4 8 15 16 23 42; do [[ $n -eq 15 ]] && { echo "found 15"; break; }; done
```

### Process and log filtering
Pipes turn small tools into a log analyser.
```bash
ps -ef | awk '{print $2}'                    # column 2 of ps -ef is the PID
ps -ef | grep '[n]ginx' | awk '{print $2}'   # [n]ginx stops grep matching itself

# top 10 client IPs in an nginx access log (field 1 is the IP)
awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -10

# fetch a remote log without saving it and keep only error lines
curl -sSf https://example.com/app.log | grep -i 'ERROR'
```

### Safe temp files and trap cleanup
Create a private temp dir and guarantee removal even when the script fails or you press Ctrl+C.
```bash
#!/bin/bash
set -euo pipefail

tmp=$(mktemp -d)                             # unique private directory under /tmp
cleanup() { rm -rf -- "$tmp"; echo "cleaned $tmp"; }   # removes only our own dir
trap cleanup EXIT                            # runs on success, error and Ctrl+C

echo "working in $tmp"
date > "$tmp/stamp.txt"
sleep 1
cat "$tmp/stamp.txt"
```

### Backup with timestamp and retention
Make a dated archive and delete archives older than 14 days.
```bash
#!/bin/bash
set -euo pipefail

src="${1:?usage: backup.sh <source-dir>}"        # fail if no argument
dest="$HOME/backups"
mkdir -p "$dest"                                  # -p makes it idempotent

stamp=$(date +%F_%H%M)
tar -czf "$dest/backup_${stamp}.tar.gz" -C "$(dirname "$src")" "$(basename "$src")"
echo "created $dest/backup_${stamp}.tar.gz"

# -mtime +14 means modified more than 14 days ago; -delete removes them
find "$dest" -name 'backup_*.tar.gz' -mtime +14 -delete
```

### jq: parse JSON
`jq` is the standard JSON tool in scripts (`yq` is the YAML equivalent). Install it first.
```bash
sudo apt update && sudo apt install -y jq        # install jq on Ubuntu

echo '{"users":[{"name":"ada","admin":true},{"name":"bob","admin":false}]}' > users.json

jq -r '.users[].name' users.json                 # ada, bob (raw strings)
jq -r '.users[] | select(.admin == true) | .name' users.json   # only admins: ada
jq '.users | length' users.json                  # count: 2
jq -r '.users[] | [.name, .admin] | @csv' users.json           # CSV rows
```

### Call a REST API with curl and jq
Public GitHub data needs no token. This lists the open pull requests of a repo.
```bash
#!/bin/bash
set -euo pipefail

owner="${1:?owner}"; repo="${2:?repo}"
api="https://api.github.com"

# -f fails on HTTP errors, -sS hides progress but still prints errors
curl -fsS -H "Accept: application/vnd.github+json" \
  "$api/repos/$owner/$repo/pulls?state=open" \
  | jq -r '.[] | "#\(.number) \(.title) (\(.user.login))"'
```

### Authenticated API calls without leaking the token
Read secrets from the environment, never from the script text. Passing the header through stdin keeps the token out of the process list.
```bash
#!/bin/bash
set -euo pipefail

: "${GITHUB_TOKEN:?export GITHUB_TOKEN first (fine-grained token, read-only scope)}"
owner="${1:?owner}"; repo="${2:?repo}"

# curl -H @- reads headers from stdin, so the token is not visible in ps output
printf 'Authorization: Bearer %s\n' "$GITHUB_TOKEN" | curl -fsS -H @- \
  "https://api.github.com/repos/$owner/$repo/collaborators" \
  | jq -r '.[] | select(.permissions.pull == true) | .login'
# note: a wrong repo or missing rights returns an error object, and jq then
# complains "cannot index string with string"; -f makes curl fail first instead
```

### Retry a flaky command
Networks fail. A small retry loop with backoff is more robust than one attempt.
```bash
retry() {                                    # usage: retry 5 curl -fsS URL
  local max=$1; shift
  local n=1
  until "$@"; do                             # run the command; loop while it fails
    (( n >= max )) && { echo "failed after $n tries" >&2; return 1; }
    sleep $(( n * 2 ))                       # wait 2s, 4s, 6s ...
    (( n++ ))
  done
}
retry 5 curl -fsS https://example.com/health
```

### Schedule with cron
Edit your crontab and always use absolute paths and a log file.
```bash
crontab -e                                   # opens your crontab in an editor
# add these lines inside the editor:
#   m  h  dom mon dow  command
#   0  18  *   *   *   /home/jude/bin/node-health.sh >> /home/jude/health.log 2>&1
#   */5 *  *   *   *   date >> /tmp/cron-test.txt     # test: grows every 5 minutes
crontab -l                                   # list the installed entries
grep CRON /var/log/syslog | tail -5          # see cron run jobs on Ubuntu
```

### Rotate logs with logrotate
Stops logs filling the disk. Test with `-d` (dry run) before trusting it.
```ini
# /etc/logrotate.d/myapp
/home/jude/health.log {
    daily            # rotate every day
    rotate 30        # keep 30 old files, delete older
    compress         # gzip rotated files
    missingok        # no error if the log is absent
    notifempty       # skip empty logs
}
```
```bash
sudo logrotate -d /etc/logrotate.d/myapp     # -d is a dry run: prints what would happen
```

### Lint with ShellCheck
Run it on every script and in CI to catch bugs before they run.
```bash
sudo apt install -y shellcheck               # install the linter
shellcheck node-health.sh                    # prints warnings with SC codes and line numbers
shellcheck -x -S warning scripts/*.sh        # follow sourced files, show warnings and above
bash -n node-health.sh                       # syntax check only, runs nothing
```

### Hard links and soft links
A frequent interview and troubleshooting topic.
```bash
echo "data" > original.txt
ln original.txt hard.txt                     # hard link: second name for the same inode
ln -s original.txt soft.txt                  # soft link: a pointer to the path
ls -li original.txt hard.txt soft.txt        # hard shares an inode number; soft has its own
rm original.txt
cat hard.txt                                 # still works, data lives until the last name goes
cat soft.txt                                 # fails: dangling link, the target path is gone
```

## Try it
### Lab 1: Hello script and the permission bit
Goal: write, run and break a first script to understand shebang and permissions.
1. Create `~/scripts` and a file `hello.sh` with `#!/bin/bash`, a comment header and `echo "Hello $(whoami) on $(hostname)"`.
2. Run `./hello.sh` before any chmod and read the error.
3. Run `chmod u+x hello.sh` and run it again.
4. Run `chmod 444 hello.sh`, try `./hello.sh`, then restore with `chmod 750 hello.sh`.
5. Add `name="${1:-friend}"` and greet that name. Run with and without an argument.

**Verify:** `./hello.sh` first prints `Permission denied`; after step 3 it prints `Hello <you> on <host>`; `./hello.sh Ada` prints a greeting containing `Ada`; `ls -l hello.sh` shows `-rwxr-x---`.

### Lab 2: Make a script fail safely
Goal: see exactly what `set -e`, `set -u` and `pipefail` change.
1. Create `unsafe.sh` containing `#!/bin/bash`, then `false | sort`, `echo "pipe ok: $?"`, `echo "dir is: $DIRR"`, `echo "reached the end"`. Run it and note that everything runs.
2. Create `safe.sh` as a copy with `set -euo pipefail` on the second line. Run it again.
3. Add `trap 'echo "cleanup ran"' EXIT` and run it again.
4. Run `bash -x safe.sh 2>&1 | head` to see the trace.

**Verify:** `./unsafe.sh; echo $?` prints "reached the end" and exit code `0`. `./safe.sh; echo $?` stops at the `false | sort` line (pipefail), prints `cleanup ran`, never prints "reached the end", and the exit code is `1`.

### Lab 3: Local resource tracker with cron
Goal: build the free, local version of the cloud resource tracker and schedule it.
1. Write `~/scripts/tracker.sh` using the template above. Output labelled sections: disk (`df -h /`), memory (`free -h`), the five largest folders in `$HOME` (`du -sh ~/* 2>/dev/null | sort -rh | head -5`), listening ports (`ss -tln`), and the ten most recent files in `/tmp`.
2. Write the report to `~/reports/tracker_$(date +%F).txt` and create the folder with `mkdir -p`.
3. Add a `find ~/reports -mtime +7 -delete` retention line.
4. Run `shellcheck` on it and fix any warning.
5. Schedule `*/2 * * * * /home/<you>/scripts/tracker.sh >> /home/<you>/tracker.log 2>&1` with `crontab -e` for testing, wait five minutes, then change it to once a day.

**Verify:** `ls ~/reports` shows a dated file; `grep -c "===" ~/reports/tracker_$(date +%F).txt` prints `5` or more; `tail -3 ~/tracker.log` shows no errors; `shellcheck ~/scripts/tracker.sh` prints nothing.

### Lab 4: GitHub access auditor with jq
Goal: consume a REST API from Bash with arguments, a function, and safe secret handling.
1. Install jq with `sudo apt install -y jq`. Choose a public repo, for example `cli/cli`.
2. Write `list-prs.sh` taking `<owner> <repo>`, with a `usage` function that exits 1 when arguments are missing.
3. Use `curl -fsS` and `jq` to print `number`, title and author of open pull requests. Add `per_page=5` to the URL.
4. Add an optional token: if `GITHUB_TOKEN` is set, send it in an `Authorization` header via `-H @-`; otherwise call anonymously.
5. Wrap the call in the `retry` function from the examples. Test with a bogus repo name.

**Verify:** `./list-prs.sh cli cli` prints up to five lines like `#1234 Fix something (author)`; `./list-prs.sh` prints the usage line and `echo $?` gives `1`; `./list-prs.sh cli not-a-repo-xyz` exits non-zero with an HTTP 404 message instead of a jq error.

### Lab 5: Project script for the running app
Goal: attach one script to the pipeline of the running project (a small web app taken from code to production through this whole course).
1. In your project repo create `scripts/` with `build.sh`, `smoke-test.sh` and `deploy.sh`, each with the template header and `set -euo pipefail`.
2. `build.sh` runs your tests and builds the Docker image tagged with the short Git SHA (`git rev-parse --short HEAD`). Fail if the working tree is dirty (`git diff --quiet`).
3. `smoke-test.sh <url>` calls `/health` with `retry` and checks that the JSON field `.status` equals `ok` using `jq -e`.
4. `deploy.sh <env>` validates the environment with `case`, reads settings from env vars (never hard-coded), and logs each step with timestamps.
5. Add `shellcheck scripts/*.sh` to your CI workflow so a bad script blocks the merge.
6. Commit with the message "add pipeline scripts" and push.

**Verify:** `shellcheck scripts/*.sh` prints nothing; `./scripts/smoke-test.sh http://localhost:8080` exits `0` while the app is up and non-zero (after retries) when it is stopped; `git log --oneline -1` shows your commit.

## Common mistakes
- **`Permission denied` when running `./script.sh`** — the file has no execute bit → `chmod u+x script.sh` (not 777), or run `bash script.sh`.
- **`bad interpreter` or `^M` errors** — the file was saved with Windows (CRLF) line endings → run `sed -i 's/\r$//' script.sh` or `dos2unix script.sh`, and set your editor to LF.
- **`[: missing ]` or `command not found: [$n`** — no spaces inside `[ ]` → write `[ "$n" -gt 5 ]`; or use `[[ ]]`.
- **`x = 5` gives "command not found"** — spaces around `=` in an assignment → write `x=5`.
- **Works on your laptop, breaks on a colleague's or in CI** — script starts with `#!/bin/sh`, which is dash on Ubuntu/Debian, but uses bash features → use `#!/bin/bash`, or write strictly POSIX.
- **Script keeps going after a failure** — no `set -e` → add `set -euo pipefail`; remember `set -e` only looks at the last command in a pipeline unless `pipefail` is on.
- **`bad_cmd | sort` succeeds** — pipeline status is the last command → add `set -o pipefail`.
- **Typo variable expands to nothing and `rm -rf "$DIR/"` hits `/`** — unset variables are silently empty → `set -u` and `"${DIR:?}"`; always quote.
- **Filenames with spaces break loops** — unquoted `$f` or `for f in $(ls)` → use `"$f"` and globs: `for f in *.log`.
- **`jq: command not found`** — not installed → `sudo apt install -y jq`.
- **`jq: error: cannot index string with string`** — the API returned an error object (bad name, no permission, rate limit), not the list you expected → use `curl -f`, print the raw response, check the endpoint and token.
- **Works by hand, fails in cron** — cron has a tiny `PATH` and no profile → use absolute paths, `cd` explicitly, redirect output with `>> log 2>&1`.
- **Cron entry never runs** — missing trailing newline, wrong field order or unescaped `%` (it means newline in crontab) → `crontab -l`, check `grep CRON /var/log/syslog`, write `\%` in date formats.
- **`set +x` does nothing** — `-x` turns tracing on and `+x` turns it off → use `set -x`, and `bash -x script.sh` for one-off runs.
- **Edits vanish in vim** — you quit with `:q!` → save with `:wq`; typing does nothing until you press `i`.
- **Counting letters misses capitals** — `grep -o s` is case-sensitive → use `tr -cd 'sS' | wc -c` or `grep -io`.

## Security notes
- **Least privilege on files:** use `chmod 750` or `700`, never `777`. A world-writable script that root runs is a privilege escalation hole. Check with `find . -perm -o+w -type f`.
- **No secrets in scripts or Git:** read tokens from environment variables or a secret manager; add `.env` to `.gitignore`; provide `.env.example` with keys only. A token pasted into a script and pushed must be treated as leaked and revoked.
- **Token hygiene:** create tokens with the minimum scope (fine-grained and read-only where possible), set expiry, and never share your screen with one visible. Anyone holding it can act as you.
- **Do not leak via tracing:** `set -x` prints expanded values, so a token can land in CI logs. Turn tracing off around secret use (`set +x`), and never pass secrets as command arguments, which appear in `ps` output.
- **Avoid running as root:** use your own user and `sudo` for single commands. Root deletes without a safety net, so have backups or snapshots.
- **Quote everything and validate input:** unquoted or unvalidated input used in a command, `eval` or a filename is the classic command injection route. Avoid `eval`; allow-list values with `case`.
- **Temp files:** use `mktemp`, never a predictable `/tmp/file` name (symlink and race risks), and clean up with `trap`.
- **Use HTTPS and fail on errors:** `curl -fsS` over `https://`; never pipe an unknown URL straight into `bash` (`curl ... | bash`). Download, read, verify checksum, then run.
- **Lint and review:** run ShellCheck in CI, review scripts like application code, and store them in Git so changes are auditable.
- **Logs:** rotate with logrotate so disks do not fill, keep enough retention for audits, and avoid logging secrets.
- **Account hygiene as automation:** access-audit scripts (list repo collaborators, IAM users) support offboarding and least-privilege reviews.

## Interview questions
**Q:** What is a shebang and why use `#!/bin/bash` instead of `#!/bin/sh`?
**A:** The shebang is the first line that tells the kernel which interpreter runs the file. `/bin/sh` is a link to the system default shell, which is dash on Ubuntu and Debian, so bash-only syntax can fail; naming bash is explicit and portable.

**Q:** What do `set -e`, `set -u` and `set -o pipefail` do?
**A:** `-e` exits on the first failing command, `-u` fails on unset variables, and `pipefail` makes a pipeline fail if any stage fails. Together they stop a script from continuing in a broken state.

**Q:** Why is `set -e` alone not enough?
**A:** It only checks the final command of a pipeline and is ignored in conditions such as `if`, `&&` and `||`. You still need `pipefail` and explicit error handling for expected failures.

**Q:** What does `chmod 750 script.sh` mean, and why not 777?
**A:** Owner gets rwx (7), group gets r-x (5), others get nothing (0), using read 4, write 2, execute 1. 777 lets anyone modify the script, which violates least privilege.

**Q:** How do you pass secrets to a script?
**A:** Through environment variables or a secret manager, not hard-coded text or arguments. Check them with `${TOKEN:?message}` and keep the script itself free of credentials.

**Q:** How do you read arguments in Bash?
**A:** `$1`, `$2` for positions, `$#` for the count, `"$@"` for all of them, and `$0` for the script name. Validate the count at the start and print a usage message.

**Q:** How do you run a script every day at 6 PM?
**A:** Add `0 18 * * * /full/path/script.sh >> /path/log 2>&1` with `crontab -e`. The fields are minute, hour, day of month, month, day of week; use absolute paths because cron has a minimal environment.

**Q:** Hard link versus soft link?
**A:** A hard link is another name for the same inode, so data survives until the last name is removed. A soft link points to a path and dangles if the target is deleted.

**Q:** Difference between `break` and `continue`? Does Bash have do-while?
**A:** `break` leaves the loop; `continue` skips to the next iteration. Bash has `for`, `while` and `until` but no do-while keyword.

**Q:** How do you debug a script?
**A:** Use `bash -x script.sh` or `set -x` to trace commands, `bash -n` for a syntax check, ShellCheck for static analysis, and echo labels for readable output. Add `set -u` to catch typos.

**Q:** Print only the PIDs of a process.
**A:** `pgrep -x name` is the clean way; the classic form is `ps -ef | grep '[n]ame' | awk '{print $2}'`, where column 2 of `ps -ef` is the PID.

**Q:** `curl` versus `wget`?
**A:** `curl` writes to stdout by default and supports many HTTP methods, so it suits pipes and API calls. `wget` saves to a file and suits downloads.

**Q:** How do you extract a field from JSON in a script?
**A:** Pipe it to `jq`, for example `jq -r '.items[].name'`, and use `select()` to filter. Use `curl -f` first so an HTTP error never reaches jq as unexpected JSON.

**Q:** What is `trap` and give a use case.
**A:** It runs a handler when a signal or the special `EXIT` event occurs. Use `trap cleanup EXIT` to delete a `mktemp` directory however the script ends.

**Q:** What happens if you pipe `date | echo "today"`?
**A:** Only "today" prints because `echo` does not read stdin. Pipes only help commands that read standard input, such as `grep`, `awk`, `wc` and `jq`.

**Q:** Scenario: your script works when you run it but fails in cron. What do you check?
**A:** Cron's minimal `PATH` and working directory: use absolute paths for the script and every tool, `cd` explicitly, load needed variables, and redirect stdout and stderr to a log. Then read that log and `/var/log/syslog`.

**Q:** Scenario: disk fills up because of application logs. What do you do?
**A:** Configure `logrotate` to rotate daily or by size, compress, and delete after N days; find the culprit with `du -sh /var/log/* | sort -rh | head`. Test the config with `logrotate -d`.

**Q:** When would you rewrite a Bash script in Python?
**A:** When it needs complex data structures, retries and error handling, unit tests, or has grown beyond about 100-150 lines. Bash is best as glue between tools.

## Quiz
### Which line makes a script stop when any stage of a pipeline fails?
- [ ] `set -e`
- [ ] `set -x`
- [x] `set -o pipefail`
- [ ] `set -u`
> `pipefail` makes the pipeline's status fail if any command in it fails; `-e` alone only sees the last command.

### On Ubuntu, what is `/bin/sh` usually linked to?
- [ ] bash
- [x] dash
- [ ] zsh
- [ ] ksh
> Debian and Ubuntu point `/bin/sh` to dash, which lacks many bash features, so use `#!/bin/bash` when you need them.

### What does `chmod 750 deploy.sh` give to others (not owner, not group)?
- [ ] Read and execute
- [ ] Read only
- [x] No permissions
- [ ] Full permissions
> The last digit 0 means no read, write or execute for others; 7 is owner, 5 is group.

### Which crontab line runs a script every day at 18:00?
- [ ] `18 0 * * * /opt/job.sh`
- [x] `0 18 * * * /opt/job.sh`
- [ ] `* 18 * * * /opt/job.sh`
- [ ] `0 6 * * 18 /opt/job.sh`
> The field order is minute, hour, day of month, month, weekday, so minute 0 and hour 18 is correct (`* 18` would run every minute of that hour).

### Why should you write `rm -rf "$DIR"/tmp` with quotes and `set -u`?
- [ ] It makes the command run faster
- [ ] Quotes are needed only for numbers
- [x] An unset or space-containing value can otherwise expand into a dangerous or wrong path
- [ ] Bash refuses unquoted variables
> Unquoted expansion splits on spaces and vanishes when empty, so quoting plus `set -u` prevents deleting the wrong thing.

### What is the difference between `>` and `>>`?
- [ ] `>` appends and `>>` overwrites
- [x] `>` overwrites the file and `>>` appends to it
- [ ] `>` redirects stderr and `>>` redirects stdout
- [ ] There is no difference
> Single `>` truncates then writes; double `>>` adds to the end.

### What does `trap 'rm -rf "$tmp"' EXIT` do?
- [ ] Deletes the directory immediately
- [ ] Only runs when you press Ctrl+C
- [x] Runs the cleanup whenever the script exits, success or failure
- [ ] Prevents the script from exiting
> The `EXIT` pseudo-signal fires at script end regardless of how it ended, which makes it ideal for cleanup.

### You run `curl -s URL | jq '.[].name'` and get "cannot index string with string". Most likely cause?
- [ ] jq is too old
- [ ] The script lacks the execute bit
- [x] The API returned an error object instead of a list
- [ ] `pipefail` is turned on
> Error responses (404, 401, rate limit) are JSON objects, and indexing them as a list fails; use `curl -f` and check the response.

### Which statement about hard and soft links is correct?
- [ ] Deleting the original breaks a hard link
- [x] Deleting the original leaves a hard link readable but makes a soft link dangle
- [ ] Soft links share the inode of the target
- [ ] Hard links can point to paths that do not exist
> A hard link is another directory entry for the same inode; a soft link only stores a path.

### Which is the best way to give a script an API token?
- [ ] Hard-code it at the top of the script and commit it
- [ ] Put it in the script name
- [x] Export it as an environment variable and check it with `${TOKEN:?}`
- [ ] Pass it as the first command-line argument
> Environment variables keep the secret out of the repository and, unlike arguments, out of `ps` output.

### Why does a cron job often fail even though the script works by hand?
- [ ] Cron cannot run Bash scripts
- [x] Cron runs with a minimal environment and PATH, so relative paths and tools are not found
- [ ] Cron needs `chmod 777`
- [ ] Cron ignores the shebang
> Cron does not load your profile, so use absolute paths, set needed variables and capture output in a log.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `#!/bin/bash` | Shebang: runs the file with bash |
| `chmod u+x f.sh` | Add execute permission for the owner |
| `chmod 750 f` | Owner rwx, group r-x, others none (4 read, 2 write, 1 execute) |
| `./f.sh` / `bash f.sh` | Run with execute bit / run without it |
| `set -euo pipefail` | Exit on error, on unset variable, on any failed pipe stage |
| `set -x` / `bash -x f.sh` | Trace each command (debug) |
| `bash -n f.sh` | Syntax check without running |
| `var="x"; "$var"` | Assign with no spaces; quote when using |
| `$(cmd)` | Command substitution: use output of cmd |
| `"${v:-default}"` / `"${v:?msg}"` | Default value / fail if unset |
| `$1 $2 $# "$@" $0 $?` | Arguments, count, all args, script name, last exit code |
| `[[ -f f && -n "$v" ]]` | Bash test: file exists and string not empty |
| `-eq -ne -gt -lt` | Numeric comparisons inside tests |
| `for i in {1..5}` / `while` / `until` | Loop forms (no do-while in bash) |
| `break` / `continue` | Leave loop / skip to next iteration |
| `fn() { local x=$1; }` | Define a function with a local variable |
| `cmd1 \| cmd2` | Pipe stdout of cmd1 into stdin of cmd2 |
| `> f` / `>> f` / `2>&1` | Overwrite / append / send stderr to stdout |
| `ps -ef \| awk '{print $2}'` | List PIDs (column 2) |
| `grep -o s \| wc -l` | Count matches (one per line); use `tr -cd` for case control |
| `curl -fsS URL` | Fetch, fail on HTTP errors, quiet but show errors |
| `jq -r '.[] \| .name'` | Extract raw JSON fields |
| `trap 'cmd' EXIT` | Run cmd whenever the script ends |
| `mktemp -d` | Create a private temp directory |
| `crontab -e` / `-l` | Edit / list scheduled jobs |
| `0 18 * * *` | Cron: minute hour day month weekday, here daily 18:00 |
| `logrotate -d conf` | Dry-run log rotation config |
| `shellcheck f.sh` | Lint a script for common bugs |
| `ln` / `ln -s` | Hard link / soft (symbolic) link |

## Go deeper
- DevOps Zero to Hero, Day 6, Linux and Shell Scripting (Abhishek Veeramalla) — OS, kernel duties and basic commands, the breadth-first study approach.
- DevOps Zero to Hero, Day 7, AWS resource tracker with shell scripting — AWS CLI plus jq plus cron as a first portfolio project.
- DevOps Zero to Hero, Day 8, GitHub API shell project — REST APIs with curl and jq, arguments, functions and access audits.
- Shell Scripting and Linux Interview Questions for DevOps Engineers (Bash Zero to Hero series) — about 20 live-coded interview problems and how to narrate answers.
- Shell Scripting Zero to Hero, Parts 1 and 2 — shebang, permissions arithmetic, node-health script, set -e, pipefail and trap.
- DevOps Prerequisites Course (Mumshad Mannambeth, KodeKloud) — shells, services and systemd units that scripts run under.
- Microservices, IoT, and Azure (Bob Familiar, Apress, 2015) — numbered provision, build and deploy script pattern with prefix and suffix naming (tooling is outdated, the pattern is not).
- Note on corrections: course demos use `chmod 777` and `rm -rf *` inside traps; this lesson uses least-privilege modes and scoped cleanup instead. "Do-while" does not exist in bash.
- GNU Bash manual — https://www.gnu.org/software/bash/manual/
- ShellCheck wiki (explains every warning code) — https://www.shellcheck.net/wiki/
- jq manual — https://jqlang.github.io/jq/manual/
- GitHub REST API docs — https://docs.github.com/en/rest
