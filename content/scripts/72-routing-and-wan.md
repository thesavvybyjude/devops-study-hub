---
module: routing-and-wan
title: Your message to next door goes through another country
length: 70
hook_style: surprising journey
character: Amara
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Amara messages the office across the street. It travels through London. | VIA LONDON | A line leaves Lagos, loops through London, lands next door | diagram: map | 5 |
| 2 | Two hundred metres. Ten thousand kilometres. | 200 M, 10,000 KM | Two numbers side by side | versus split: distance vs path | 3 |
| 3 | Who chose that road? | WHO CHOSE? | The line glows; a question mark | world scene | 3 |
| 4 | Not one person. No machine on Earth knows the whole way. | NOBODY KNOWS IT | A dark map with small lights | world scene | 5 |
| 5 | Each router knows only one thing. The next step. | THE NEXT STEP | A signpost with arrows | diagram: next hop | 4 |
| 6 | Like asking for directions, at every corner. | EVERY CORNER | A walker asks again and again | world scene | 3 |
| 7 | If two signs fit, the most exact one wins. | MOST EXACT WINS | Two signs; the detailed one lights up | terminal: 10.1.2.0/24 beats 10.0.0.0/8 | 4 |
| 8 | Inside one company, the routers talk to each other, and find the cheapest road. That is OSPF. | OSPF | Routers draw a shared map | diagram: link state | 7 |
| 9 | Cheapest means fast. Not short. | FAST, NOT SHORT | A motorway beats a path through a field | versus split: hops vs cost | 3 |
| 10 | Between companies, it is not about speed. It is about contracts. That is BGP. | BGP: CONTRACTS | A handshake between two buildings | diagram: AS to AS | 6 |
| 11 | Now the answer. Her two offices use two providers. They do not meet in Lagos. | THEY DO NOT MEET | Two clouds, a gap between them | diagram: no local peering | 7 |
| 12 | They meet in London. So everything goes there and comes back. | THEY MEET IN LONDON | The loop appears again | diagram: map | 5 |
| 13 | You can see it yourself. One command, and each corner says its name. | SEE IT | Lines appear, one city per line | terminal: mtr -rw example.com | 6 |
| 14 | The fix is a local exchange, a place where providers meet at home. | MEET AT HOME | The two clouds shake hands in Lagos | diagram: internet exchange | 6 |
| 15 | The line jumps straight across the street. | STRAIGHT ACROSS | The loop snaps to a short line | big number: 90 ms to 2 ms | 3 |

**Held question:** Who chose that road?
**What the viewer keeps:**
1. Routers know only the next hop; the most exact match wins.
2. OSPF finds the cheapest path inside a company; BGP follows agreements between companies.
3. Use mtr or traceroute to see the road.

**Who shares it:** Send this to someone who thinks the internet takes the shortest way.
**Comment question:** Run mtr to your favourite site. Which countries do you see?

**Payoff line:** NOBODY KNOWS THE WHOLE WAY / Every router knows only the next step.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** A message across the street can travel through London. Nobody planned it. Here is how the internet really chooses a road.
**Lessons that teach the rest:** How a router decides: the routing table, Static and default routes, Distance-vector routing: RIP and Bellman-Ford, Link-state routing: OSPF and Dijkstra, BGP and the internet, Switching techniques, MPLS, delay and MTU, WAN technologies, Redundancy, QoS and troubleshooting routes
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 3 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
