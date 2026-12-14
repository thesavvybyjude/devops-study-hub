---
module: scripting
title: The Script That Never Forgets
length: 82
hook_style: sound first
character: Bitrus
---

**Topic tag:** DEVOPS 05 / SHELL SCRIPTING

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Beep. Beep. Beep. Bitrus wakes at three a.m. | 3 A.M. ALERT | Three emerald pulses with a beep each; a stick figure sits up in bed, phone glowing | world scene | 4 |
| 2 | One server out of forty has a full disk. | 1 OF 40 | Big "40" draws on as a grid of dots; one dot turns red-outlined, then emerald stays the only accent | big number | 3 |
| 3 | Yesterday he checked each one by hand. He missed two. | BY HAND | Split screen: left, Bitrus ticks a list one by one; right, two rows stay unticked | versus split | 5 |
| 4 | Today he writes a script. It starts with one line, the shebang. | THE SHEBANG | Terminal punches in; the first line types out and glows | terminal: `#!/bin/bash` in nano | 5 |
| 5 | Next, safe mode. Any error, any typo, any broken pipe now stops the script. | SAFE MODE | Three words fly in under the line and lock into place | terminal: `set -euo pipefail` | 5 |
| 6 | A pipeline fails if any stage fails. No more quiet, half-built states. | PIPEFAIL | Three boxes joined by arrows; the first box turns red, a gate slams shut before the last | diagram: bad_cmd, sort, script | 5 |
| 7 | Then the check itself. df minus h shows the disk. He quotes every variable. | QUOTE EVERYTHING | Command types out; quote marks wrap the variable one by one | terminal: `df -h /` and `echo "$disk"` | 5 |
| 8 | The server name arrives as an argument. A wrong count exits with one. | EXIT CODES | Arrow carries an argument into a box; a wrong count bounces back as a red 1 | diagram: `$1`, `$#`, `exit 1` | 5 |
| 9 | A temp folder appears. Trap on EXIT removes it, however the script ends. | TRAP EXIT | Folder pops in; Ctrl+C key flashes; the folder dissolves | terminal: `tmp=$(mktemp -d)` then `trap cleanup EXIT` | 5 |
| 10 | He calls the API with curl minus f. Then jq picks out the field he needs. | CURL PLUS JQ | Pipe line draws from curl through a cloud into jq, clean text drops out | terminal: `curl -fsS URL \| jq -r '.[] \| .name'` | 6 |
| 11 | ShellCheck lints it. Zero warnings. | SHELLCHECK | Checklist rows tick in sequence; a zero grows large | checklist: `shellcheck node-health.sh` prints nothing | 4 |
| 12 | Then cron. Zero, eighteen, star, star, star. Every day at six p.m. | CRON 18:00 | The five fields slide into a crontab line; a clock hand sweeps to 18 | terminal: `0 18 * * * /home/bitrus/bin/node-health.sh >> health.log 2>&1` | 6 |
| 13 | That evening, the report lands in the log before Bitrus even sleeps. | REPORT READY | Bitrus at a desk, a document slides in with a green check, he leans back | world scene | 5 |
| 14 | Forty servers. One script. Zero missed. | ZERO MISSED | Big "40 / 1 / 0" counters tick in, final zero glows emerald | big number | 4 |
| 15 | By hand, it differs every time. By script, it is the same steps, stored in Git, and reviewed. | HAND VS SCRIPT | Split screen: left, wobbly repeated lines; right, a clean line and a Git branch icon | versus split | 5 |
| 16 | Shebang. Safe mode. Quotes. Trap. Cron. ShellCheck. | THE CHECKLIST | Six items tick one after another, each with a small icon | checklist | 4 |
| 17 | Automate what you do twice. | DO IT ONCE | Bitrus waves; the dot grid fades out around one emerald dot | world scene | 4 |

**Payoff line:** AUTOMATE WHAT YOU DO TWICE / One script beats forty logins.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** A full disk at 3 a.m. is a scripting problem, not a people problem. Shebang, safe mode, trap, cron, ShellCheck. Free lesson in the Study Hub.
**On-screen terms:** shebang, #!/bin/bash, set -euo pipefail, pipefail, quoting, exit code, df -h, trap, EXIT, mktemp, curl -fsS, jq, ShellCheck, cron, crontab
**Motion notes:**
- Beats 1 to 3 are the hook: the beeps land on the first second, and each beep makes the scene pulse once.
- Act break at beat 4: the world scene gives way to the terminal, with the first terminal frame punching in from the center.
- Beats 5, 9 and 12 punch in hardest, with the new line glowing emerald for one second before it settles.
- Beat 11 ends with the "0" scaling up and holding for a full second; this is the quiet payoff before the speed-up.
- Beats 14 to 17 run faster, with word-by-word captions in sync, finishing on the single emerald dot.
