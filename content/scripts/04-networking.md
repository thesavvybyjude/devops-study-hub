---
module: networking
title: Four questions before you restart anything
length: 82
hook_style: list ("4 things...")
character: Zainab
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | The site is down. Restarting it three times did nothing. | DOWN, STILL DOWN | A dotted site icon is dark; a restart button is hit three times, nothing changes | terminal: restart, restart, restart | 5 |
| 2 | Zainab is about to try a fourth time. There is a better way: four questions, in order. | 4 QUESTIONS | Zainab's hand stops above the button; a huge 4 draws on and splits into four dots | big number: 4 | 7 |
| 3 | Nothing changes. Restarting never asks where the break is. | RANDOM RESTARTS | Restart icons pile up and fade out, a question mark glows over her head | world scene | 5 |
| 4 | Question one. Does the name resolve? She runs dig plus short. | 1 NAME | Dot-grid shifts to a glowing terminal frame, the command types in and an IP address appears | terminal: `dig +short example.com` | 5 |
| 5 | An IP comes back. DNS is fine, so the problem lives further along. | DNS OK | Line art draws browser to resolver to authoritative server, a check mark pops on the resolver | diagram: DNS lookup chain | 5 |
| 6 | Question two. Can she reach the host? Ping answers, so the route is fine. | 2 ROUTE | Terminal punch-in, three reply lines tick in one by one | terminal: `ping -c 3 1.1.1.1` | 5 |
| 7 | Question three. Is anything listening? She lists open ports with ss. | 3 PORT | Terminal punch-in, the listening table scrolls and one line highlights in emerald | terminal: `sudo ss -ltnp` | 5 |
| 8 | Her app listens on localhost only. Other machines are turned away. | LOCALHOST ONLY | Screen splits: left shows 127.0.0.1:8000 with a closed door, right shows 0.0.0.0:8000 with an open door | versus split: 127.0.0.1 vs 0.0.0.0 | 6 |
| 9 | She binds it to all interfaces. Now the port is open to the network. | BIND 0.0.0.0 | Terminal command types in, the closed door on screen swings open | terminal: `python3 -m http.server 8000 --bind 0.0.0.0` | 5 |
| 10 | But from another machine, curl just waits. A timeout, not a refusal. | TIMEOUT | A giant word TIMEOUT pulses, a thin clock hand sweeps around three seconds | big number: `curl -m 3` waiting | 5 |
| 11 | It waits. It does not refuse. What does that tell you? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 12 | A timeout usually means a silent drop. Question four. Is a firewall in the way? | 4 FIREWALL | A shield draws on between the laptop and the server, a packet token stops at its edge | diagram: laptop, firewall, server | 5 |
| 13 | The security group blocks port 443. She allows it from the load balancer only. | ONE RULE | Three tiers draw left to right, the rule row appears and a glowing arrow links load balancer to app | checklist: allow 443 from load balancer | 5 |
| 14 | One precise rule. Not the whole internet. | NOT 0.0.0.0/0 | The text 0.0.0.0/0 is struck through, a narrow emerald line replaces it | big number: 0.0.0.0/0 struck through | 3 |
| 15 | Curl returns two hundred. The site is back, and she knows why. | 200 OK | Terminal punch-in, the status code lands, Zainab stands up and the site icon glows steady | terminal: `curl -s -o /dev/null -w "%{http_code}\n" https://example.com/` | 4 |
| 16 | Name. Route. Port. Firewall. Four questions, in that order, every time. | THE LADDER | Four rungs of a ladder draw upward, each rung ticks as the word is spoken | checklist: name, route, port, firewall | 5 |

**Held question:** Which of the four questions finds the break?
**What the viewer keeps:**
1. Ask in order: name, route, port, firewall.
2. Refused means nobody is listening; a timeout usually means something drops you.
3. An app on localhost can be reached only from its own machine.

**Who shares it:** Send this to the person who always restarts first.
**Comment question:** Which of the four was your last outage?

**Payoff line:** ASK IN ORDER / name, route, port, firewall, then restart nothing.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Site down? Do not restart anything yet. Ask four questions in order: name, route, port, firewall.
**On-screen terms:** DNS, dig, ping, port, ss, listening, 127.0.0.1, 0.0.0.0, timeout, connection refused, firewall, security group, port 443, load balancer, curl, HTTP 200
**Motion notes:**
- Beat 1 is the hook: three hits on the restart button in two seconds, each with the same dead thud. Beat 2 brings the 4, and its four dots return as the pills of the four questions.
- Act breaks: beats 1-3 are the problem, beats 4-9 climb the first three questions, beats 10-15 are the timeout twist and the fix, beat 16 is the recap.
- Beat 8 punches in hardest: the split screen slams to the middle on the word "localhost" and the closed door shakes once.
- Beat 14 is the visual payoff: the struck-through 0.0.0.0/0 gets a quick emerald flash as the narrow rule replaces it.
- Keep pill labels small caps and kinetic captions word-by-word, with a tick sound each time a question number appears.
