---
module: scripting
title: The Script That Never Forgets
length: 100
hook_style: sound first
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Beep. Beep. Beep. It is three a.m., and that is your phone. | 3 A.M. ALERT | A phone on a bedside table, three rings drawn round it, one for each beep | drawing | 6 |
| 2 | One server out of forty has a full disk. | 1 OF 40 | Big "40" draws on as a grid of dots; one dot turns red-outlined, then teal stays the only accent | big number | 5 |
| 3 | Yesterday you checked each one by hand. You missed two. | BY HAND | Two halves: on the left a list ticked one by one; on the right two rows stay unticked | versus split | 5 |
| 4 | How would you check forty servers before breakfast? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 5 | Today you write a script. It starts with one line, the shebang. | THE SHEBANG | Terminal punches in; the first line types out and lights up | terminal: `#!/bin/bash` in nano | 6 |
| 6 | Next, safe mode. Any error, any typo, any broken pipe now stops the script. | SAFE MODE | Three words fly in under the line and lock into place | terminal: `set -euo pipefail` | 7 |
| 7 | A pipeline fails if any stage fails. No more quiet, half-built states. | PIPEFAIL | Three boxes joined by arrows; the first box turns red, a gate slams shut before the last | diagram: bad_cmd, sort, script | 6 |
| 8 | Then the check itself. df minus h shows the disk. Quote every variable. | QUOTE EVERYTHING | Command types out; quote marks wrap the variable one by one | terminal: `df -h /` and `echo "$disk"` | 6 |
| 9 | The server name arrives as an argument. A wrong count exits with one. | EXIT CODES | Arrow carries an argument into a box; a wrong count bounces back as a red 1 | diagram: `$1`, `$#`, `exit 1` | 6 |
| 10 | A temp folder appears. Trap on EXIT removes it, however the script ends. | TRAP EXIT | Folder pops in; Ctrl+C key flashes; the folder dissolves | terminal: `tmp=$(mktemp -d)` then `trap cleanup EXIT` | 6 |
| 11 | Call the API with curl minus f. Then jq picks out the field you need. | CURL PLUS JQ | Pipe line draws from curl through a cloud into jq, clean text drops out | terminal: `curl -fsS URL \| jq -r '.[] \| .name'` | 7 |
| 12 | ShellCheck lints it. Zero warnings. | SHELLCHECK | Checklist rows tick in sequence; a zero grows large | checklist: `shellcheck node-health.sh` prints nothing | 3 |
| 13 | Then cron. Zero, eighteen, star, star, star. Every day at six p.m. | CRON 18:00 | The five fields slide into a crontab line; a clock hand sweeps to 18 | terminal: `0 18 * * * /home/you/bin/node-health.sh >> health.log 2>&1` | 6 |
| 14 | That evening, the report lands in the log before you even sleep. | REPORT READY | A page slides into a folder marked log and gets a tick | drawing | 6 |
| 15 | Forty servers. One script. Zero missed. | ZERO MISSED | Big "40 / 1 / 0" counters tick in, final zero lights up teal | big number | 3 |
| 16 | By hand, it differs every time. By script, it is the same steps, stored in Git, and reviewed. | HAND VS SCRIPT | Split screen: left, wobbly repeated lines; right, a clean line and a Git branch icon | versus split | 8 |
| 17 | Shebang. Safe mode. Quotes. Trap. Cron. ShellCheck. | THE CHECKLIST | Six items tick one after another, each with a small icon | checklist | 4 |
| 18 | Automate what you do twice. | DO IT ONCE | Everything fades out around one teal dot | drawing | 3 |

**Held question:** Can one script check all forty?
**What the viewer keeps:**
1. Start with set -euo pipefail so errors stop the script.
2. Quote variables and check your inputs.
3. trap cleans up; ShellCheck finds the mistakes you do not see.

**Who shares it:** Send this to someone who logs in to servers one by one.
**Comment question:** What do you do twice a week that a script could do?

**Payoff line:** AUTOMATE WHAT YOU DO TWICE / One script beats forty logins.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** A full disk at 3 a.m. is a scripting problem, not a people problem. Shebang, safe mode, trap, cron, ShellCheck. Free lesson in the Study Hub.
**On-screen terms:** shebang, #!/bin/bash, set -euo pipefail, pipefail, quoting, exit code, df -h, trap, EXIT, mktemp, curl -fsS, jq, ShellCheck, cron, crontab
