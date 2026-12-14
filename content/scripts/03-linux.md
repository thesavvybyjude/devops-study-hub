---
module: linux
title: The App That Died With The Tab
length: 85
hook_style: POV
character: Tunde
---

**Topic tag:** DEVOPS 03 / LINUX

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | POV: it is two in the morning, and your site is down. | 2 A.M. | Tunde, a white stick figure, sits at a desk in the dot-grid dark. His phone buzzes and glows emerald, then flashes red. | world scene | 4 |
| 2 | You ran the app in a terminal tab. You closed the laptop. The app died with the tab. | TERMINAL TAB | Terminal frame draws on showing `node app.js`. The laptop lid line-art slams shut and the process line fades out. | terminal: `node app.js` | 7 |
| 3 | A server needs a manager, not a tab. On Ubuntu that manager is systemd, process number one. | PID 1 | Line art draws kernel to systemd. A big emerald "1" punches in behind the word systemd. | diagram: kernel to systemd | 5 |
| 4 | So give the app its own user. A service account, with no login shell. | OWN USER | Terminal punch-in. The command types word by word and "myapp" glows. | terminal: `sudo useradd --system --no-create-home --shell /usr/sbin/nologin myapp` | 6 |
| 5 | Then write a unit file. Three sections: Unit, Service, and Install. | UNIT FILE | Three pill cards slide in one by one and each gets an emerald tick. | checklist: [Unit], [Service], [Install] | 5 |
| 6 | Set Restart on failure. Run as myapp, never as root. | RESTART ON FAILURE | Unit file inside a thin glowing frame. The lines `User=myapp` and `Restart=on-failure` highlight emerald, and the word root is struck through. | terminal: /etc/systemd/system/myapp.service | 6 |
| 7 | One command starts it now, and at every boot. | START NOW AND AT BOOT | Command types in. Two emerald pills, NOW and BOOT, pop above it. | terminal: `sudo systemctl enable --now myapp` | 5 |
| 8 | Now the cruel test. Kill it with signal nine. | SIGKILL | Tunde swings a glowing slash through a box labelled myapp. The box cracks and goes dark. | world scene | 5 |
| 9 | Three seconds later, it is active again. | 3 SECONDS | A giant counter ticks 1, 2, 3. The box relights and the word `active` prints below. | big number: 3 s, then `systemctl is-active myapp` | 5 |
| 10 | Need to know why it failed? Journalctl, dash u, myapp. | JOURNALCTL | Log lines scroll upward in a framed terminal. One line is circled in emerald. | terminal: `journalctl -u myapp -f` | 5 |
| 11 | Next, close the doors. The app listens on loopback only, not on every interface. | 127.0.0.1 ONLY | Split screen. Left: 0.0.0.0 with many open doors, faded. Right: 127.0.0.1 with one emerald door inside the box. | versus split | 6 |
| 12 | The firewall denies everything inbound, then allows SSH, port eighty, and port four forty-three. | DEFAULT DENY | A shield draws on. Three gates labelled 22, 80 and 443 open in emerald while the rest of the wall stays solid. | diagram: ufw shield with three gates | 6 |
| 13 | Disk filling up? Run df dash h, then du, and find the heavy log. | DF THEN DU | Terminal punch-in. The Use% column shows 100% and glows. A sorted du list highlights its top line. | terminal: `df -h` then `sudo du -xh / --max-depth=1 \| sort -rh \| head` | 6 |
| 14 | Logrotate makes sure that log never fills the disk again. | LOGROTATE | One large log file rolls into a neat stack of small compressed files. The oldest one fades away. | diagram: app.log to .gz stack | 5 |
| 15 | Now reboot. The site comes back by itself, without you. | REBOOT TEST | Screen cuts to black. A single emerald dot returns and expands into the running myapp box. | world scene | 5 |
| 16 | Fewer midnight calls. More sleep. That is Linux, done properly. | SLEEP | Tunde sleeps at the desk. The phone sits dark and still, and a small emerald check glows above it. | world scene | 4 |

**Payoff line:** SERVICES THAT SURVIVE / Crash it, close the tab, reboot it. It comes back.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Your app should not die when you close a tab. One systemd unit gives you auto-restart, boot start and clean logs. Free Linux lessons in the Digital Study Hub.
**On-screen terms:** systemd, PID 1, service account, nologin, unit file, Restart=on-failure, systemctl enable --now, SIGKILL, journalctl, loopback 127.0.0.1, ufw, df -h, du, logrotate
**Motion notes:**
- Beat 1 sets the POV: the red flash on the phone is the only non-emerald colour in the whole piece, so it reads as the problem.
- Act break at beat 3: the world scene gives way to the diagram, and the big "1" punches in on the word systemd.
- Beat 6 punches in on the struck-through word root, a quick snap with a short tick sound.
- Beat 8 to beat 9 is the peak: the slash and crack, then the 3-second counter and the box relighting on "active".
- Beats 11 and 12 draw lines in rhythm with the VO, and the three gates open on the numbers 22, 80 and 443.
