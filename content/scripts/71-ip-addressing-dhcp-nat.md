---
module: ip-addressing-dhcp-nat
title: You can do subnetting in your head
length: 79
hook_style: promise
character: Tunde
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Slash twenty-six. How many machines fit? You will answer in five seconds by the end. | /26 = ? | The question sits in the corner until the end | big number: /26 | 7 |
| 2 | Most people fail this because they learn a table. Forget the table. | FORGET THE TABLE | A dense table is torn in half | world scene | 5 |
| 3 | An IP address is thirty-two switches. On, or off. | 32 SWITCHES | A row of 32 small lamps | diagram: 32 bits | 4 |
| 4 | The slash number says how many belong to the street name. | STREET NAME | 26 lamps turn blue | diagram: network bits | 5 |
| 5 | The rest are house numbers. | HOUSE NUMBERS | 6 lamps stay yellow | diagram: host bits | 3 |
| 6 | Thirty-two minus twenty-six. Six lamps left. | 6 LEFT | 32 - 26 = 6 | big number: 6 | 3 |
| 7 | Now double, six times. Two, four, eight, sixteen, thirty-two, sixty-four. | DOUBLE IT | The numbers land in rhythm | big number: 64 | 5 |
| 8 | Take away two. The first is the street itself. The last is the shout to everyone. | MINUS 2 | Two houses are crossed out | big number: 62 | 7 |
| 9 | Sixty-two machines. No table. | 62 | The answer stamps on | big number: 62 | 3 |
| 10 | Your turn. Slash twenty-eight. Three seconds. | /28? | A three-second ring counts down | big number: 3 2 1 | 5 |
| 11 | Four lamps. Sixteen, minus two. Fourteen. | 14 | 32 - 28 = 4; 16 - 2 = 14 | big number: 14 | 3 |
| 12 | So who gives you your number? Your laptop shouts: I am new here. Someone lends it one. That is DHCP. | "I AM NEW" | A laptop shouts; a clerk hands over a key | diagram: DHCP | 9 |
| 13 | And your number is private. The router swaps it for one public number. That is NAT. | THE SWAP | Many letters leave with one address | diagram: NAT | 7 |
| 14 | But one public number for a whole office will not last. So the new street has more numbers than you can imagine. IPv6. | IPv6 | The lamps grow from 32 to 128 | big number: 128 bits | 10 |
| 15 | Again. Slash twenty-six. Five seconds. | /26, GO | The question grows; the ring runs | big number: 5 4 3 2 1 | 3 |

**Held question:** Can you do it before the timer ends?
**What the viewer keeps:**
1. 32 minus the slash number; double that many times; take away two.
2. DHCP lends addresses, NAT swaps private ones for a public one.
3. IPv6 has 128 bits instead of 32.

**Who shares it:** Send this to someone with a networking exam. Time them.
**Comment question:** Your turn: how many machines fit in a /27?

**Payoff line:** 32 MINUS, DOUBLE, TAKE 2 / That is all of subnetting.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** /26. How many machines? By the end of this video you will answer in five seconds, without a table.
**Lessons that teach the rest:** IPv4 addresses, classes and special ranges, Masks, prefixes and the network/host split, Subnetting by hand: the block-size method, VLSM and CIDR: right-sizing and summarising, IPv6: addresses, types and autoconfiguration, DHCP: how a host gets its settings, NAT and PAT: sharing public addresses, Address design and troubleshooting
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 1 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
