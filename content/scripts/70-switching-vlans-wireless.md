---
module: switching-vlans-wireless
title: Your guest just printed on the boss's printer
length: 84
hook_style: awkward moment
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | A guest joins the office Wi-Fi. Five minutes later, a page comes out of the boss's printer. | OOPS | A holiday photo slides out of a printer | drawing | 8 |
| 2 | Nobody hacked anything. The guest was simply in the same room. | SAME ROOM | Walls fade; everyone stands together | drawing | 5 |
| 3 | You could buy a second network. Or you could draw a line. | BUY OR DRAW? | A price tag; a piece of chalk | versus split: second switch vs VLAN | 6 |
| 4 | One switch. Two groups. They cannot see each other. That is a VLAN. | A LINE | Chalk splits the switch in two colours | diagram: VLAN 10, VLAN 20 | 6 |
| 5 | Staff are ten. Guests are twenty. | 10 AND 20 | Two colours, two numbers | terminal: vlan 10, vlan 20 | 3 |
| 6 | But there are two floors and one cable between them. How does it carry both? | ONE CABLE | Two colours meet at one cable | drawing | 7 |
| 7 | Each message wears a small tag. Ten, or twenty. That cable is a trunk. | A TAG | Envelopes get coloured stickers | diagram: trunk, 802.1Q | 7 |
| 8 | Then you add a second cable, for safety. And the whole network stops. | EVERYTHING STOPS | A spare cable clicks in; lights out | drawing | 6 |
| 9 | Why would a spare cable break it? | WHY? | Freeze on the spare cable | drawing | 4 |
| 10 | Because now there is a circle, and messages run round it for ever. | A CIRCLE | Envelopes race in a ring | diagram: loop | 6 |
| 11 | So the switches vote for a leader, and put one cable to sleep. | ONE SLEEPS | A crown; one cable dims with a blanket | diagram: spanning tree | 6 |
| 12 | If the first cable breaks, the sleeping one wakes up. That is spanning tree. | IT WAKES UP | A cut; the dim cable lights up | diagram: failover | 7 |
| 13 | Wi-Fi has the same idea of rooms. And slow Wi-Fi is often just too many neighbours on one channel. | TOO MANY NEIGHBOURS | Overlapping circles; one moves away | diagram: channels 1, 6, 11 | 9 |
| 14 | The guest prints again. Printer not found. | NOT FOUND | A polite message; the boss's printer sleeps | drawing | 4 |

**Held question:** How do you split one network without buying another?
**What the viewer keeps:**
1. A VLAN splits one switch into separate networks; a trunk carries several with tags.
2. Spare links make loops, so spanning tree puts one to sleep.
3. On 2.4 GHz Wi-Fi use channels 1, 6 or 11.

**Who shares it:** Send this to whoever runs your office Wi-Fi.
**Comment question:** Can your guests see your printer? Go and check.

**Payoff line:** DRAW THE LINE / One switch, many separate rooms.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** A guest printed on the boss's printer and hacked nothing. One line inside the switch fixes it, for free.
**Lessons that teach the rest:** Switch forwarding in practice, VLANs: many logical LANs on one switch, Trunks, 802.1Q tags and inter-VLAN routing, Spanning Tree: loops, the root bridge and RSTP, Link aggregation and redundancy, Layer 2 security: port security and the common attacks, Wi-Fi fundamentals: standards, bands and channels, Wireless security and design
