---
module: linux
title: The App That Died With The Tab
length: 102
hook_style: POV
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | POV: it is two in the morning, and your site is down. | 2 A.M. | A phone on a desk in the dark. It buzzes and flashes red | drawing | 6 |
| 2 | You ran the app in a terminal tab. You closed the laptop. The app died with the tab. | TERMINAL TAB | Terminal frame draws on showing `node app.js`. The laptop lid line-art slams shut and the process line fades out. | terminal: `node app.js` | 8 |
| 3 | A server needs a manager, not a tab. On Ubuntu that manager is systemd, process number one. | PID 1 | Line art draws kernel to systemd. A big teal "1" punches in behind the word systemd. | diagram: kernel to systemd | 8 |
| 4 | So give the app its own user. A service account, with no login shell. | OWN USER | Terminal card draws on. The command types word by word and "myapp" lights up. | terminal: `sudo useradd --system --no-create-home --shell /usr/sbin/nologin myapp` | 7 |
| 5 | Then write a unit file. Three sections: Unit, Service, and Install. | UNIT FILE | Three pill cards slide in one by one and each gets a teal tick. | checklist: [Unit], [Service], [Install] | 5 |
| 6 | Set Restart on failure. Run as myapp, never as root. | RESTART ON FAILURE | Unit file inside a thin frame. The lines `User=myapp` and `Restart=on-failure` highlight teal, and the word root is struck through. | terminal: /etc/systemd/system/myapp.service | 5 |
| 7 | One command starts it now, and at every boot. | START NOW AND AT BOOT | Command types in. Two teal pills, NOW and BOOT, pop above it. | terminal: `sudo systemctl enable --now myapp` | 5 |
| 8 | Will it survive if we kill it on purpose? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 9 | Now the cruel test. Kill it with signal nine. | SIGKILL | A pen slashes through a box labelled myapp. The box cracks and goes grey | drawing | 5 |
| 10 | Three seconds later, it is active again. | 3 SECONDS | A giant counter ticks 1, 2, 3. The box relights and the word `active` prints below. | big number: 3 s, then `systemctl is-active myapp` | 4 |
| 11 | Need to know why it failed? Journalctl, dash u, myapp. | JOURNALCTL | Log lines scroll upward in a framed terminal. One line is circled in teal. | terminal: `journalctl -u myapp -f` | 5 |
| 12 | Next, close the doors. The app listens on loopback only, not on every interface. | 127.0.0.1 ONLY | Split screen. Left: 0.0.0.0 with many open doors, faded. Right: 127.0.0.1 with one teal door inside the box. | versus split | 7 |
| 13 | The firewall denies everything inbound, then allows SSH, port eighty, and port four forty-three. | DEFAULT DENY | A shield draws on. Three gates labelled 22, 80 and 443 open in teal while the rest of the wall stays solid. | diagram: ufw shield with three gates | 7 |
| 14 | Disk filling up? Run df dash h, then du, and find the heavy log. | DF THEN DU | Terminal card draws on. The Use% column shows 100% and lights up. A sorted du list highlights its top line. | terminal: `df -h` then `sudo du -xh / --max-depth=1 \| sort -rh \| head` | 7 |
| 15 | Logrotate makes sure that log never fills the disk again. | LOGROTATE | One large log file rolls into a neat stack of small compressed files. The oldest one fades away. | diagram: app.log to .gz stack | 5 |
| 16 | Now reboot. The site comes back by itself, without you. | REBOOT TEST | Screen cuts to black. A single teal dot returns and expands into the running myapp box. | drawing | 5 |
| 17 | Fewer midnight calls. More sleep. That is Linux, done properly. | SLEEP | A moon, and the phone lying dark and still with a small tick above it | drawing | 5 |

**Held question:** How does an app stay alive without you?
**What the viewer keeps:**
1. systemd starts your app at boot and restarts it after a crash.
2. Give each app its own user, never root.
3. journalctl shows why it failed; df and du show what filled the disk.

**Who shares it:** Send this to someone who runs their app in a terminal tab.
**Comment question:** What happens to your app when you close the laptop?

**Payoff line:** SERVICES THAT SURVIVE / Crash it, close the tab, reboot it. It comes back.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Your app should not die when you close a tab. One systemd unit gives you auto-restart, boot start and clean logs. Free Linux lessons in the Digital Study Hub.
**On-screen terms:** systemd, PID 1, service account, nologin, unit file, Restart=on-failure, systemctl enable --now, SIGKILL, journalctl, loopback 127.0.0.1, ufw, df -h, du, logrotate
