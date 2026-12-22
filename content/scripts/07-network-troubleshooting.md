---
module: network-troubleshooting
title: The page takes nine seconds. The server takes one.
length: 74
hook_style: mystery number
character: Zainab
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | The page takes nine seconds. The server answers in one. | 9 SECONDS | Zainab watches a loading spinner; a stopwatch spins to 9, a tiny server card shows 1 | big number: 9 s vs 1 s | 5 |
| 2 | So where do the other eight go? | WHERE ARE 8? | The gap between 1 and 9 glows red and stays on screen | diagram: timeline with a red gap | 3 |
| 3 | Before any page loads, your computer does four small jobs. | FOUR JOBS | Four empty boxes draw on in a row | diagram: four empty boxes | 5 |
| 4 | Job one. Turn the name into a number. That is DNS. | 1. NAME | A name card flips over and shows an IP address | terminal: dig +short example.com | 5 |
| 5 | Job two. Find the way out of the house. Your machine shouts: who has the router's address? That is ARP. | 2. NEXT HOP | A laptop shouts in a room; the router raises a hand | diagram: ARP question and answer | 9 |
| 6 | Job three. Say hello, and get a hello back. That is the TCP handshake. | 3. HELLO | Three arrows cross between laptop and server | diagram: SYN, SYN-ACK, ACK | 6 |
| 7 | Job four. Check the ID card, and agree on a secret code. That is TLS. | 4. ID CHECK | A certificate is stamped, a padlock closes | diagram: certificate and padlock | 7 |
| 8 | Each job can be slow. So stop guessing, and time each one. | TIME EACH ONE | Four small stopwatches appear on the four boxes | diagram: four timers | 5 |
| 9 | Curl can print the time of every step. | CURL -W | The command types on; four numbers appear one by one | terminal: curl -w "%{time_namelookup} %{time_connect} %{time_appconnect} %{time_total}" | 4 |
| 10 | Name lookup: eight seconds. There it is. | FOUND IT | The first box turns red and fills the whole gap | big number: 8.0 s | 3 |
| 11 | The first DNS server was dead. The laptop waited for it, then tried the second one. | DEAD SERVER | One DNS server is grey with cobwebs; the arrow waits, then moves on | diagram: two DNS servers | 7 |
| 12 | Zainab removes the dead one. The page loads in one second. | 1 SECOND | The stopwatch snaps back to 1 | terminal: resolv.conf, one line removed | 5 |
| 13 | She never touched the web server. It was never the problem. | NOT THE SERVER | The server card shrugs | world scene | 5 |
| 14 | Name. Next hop. Hello. ID check. Test the lowest one first. | LOWEST FIRST | The four boxes light up in order | diagram: four boxes, all green | 5 |

**Held question:** Where do the other eight seconds go?
**What the viewer keeps:**
1. Every request does four jobs: name, next hop, handshake, ID check.
2. curl -w prints the time each one takes.
3. Start at the lowest layer and move up.

**Who shares it:** Send this to the friend who restarts the server first.
**Comment question:** Which step is slow on your site? Run it and tell me the number.

**Payoff line:** TIME EVERY STEP / The slow part is often before the server.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Nine seconds to load, and the server was innocent. Here is how to find which step is slow, with one curl command.
**Lessons that teach the rest:** Path of a URL, ARP, IP and routing, DHCP, DNS, TCP and ports, NAT and firewall, TLS and certificates, 502 versus 504, VPNs and tunnels and more
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 2 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
