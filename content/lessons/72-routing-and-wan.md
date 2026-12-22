---
id: routing-and-wan
title: "Routing, Dynamic Protocols, Delay and WAN"
group: Network Engineering
order: 72
level: intermediate
time: 16h
summary: How packets find their way between networks: longest-prefix matching, static and default routes, distance-vector and link-state algorithms with RIP and OSPF, BGP and the internet, switching techniques and MPLS, delay and MTU, WAN technologies, redundancy and QoS, with working simulations
clear: true
---

## Overview
Switches move frames inside a network. **Routers** move packets between networks, and the rules they follow are the heart of the internet. A router holds a table of destination prefixes and next hops, and for every packet it asks one question: which entry matches this destination best? Everything else in this module is about how that table is filled in, kept correct and made fast.

You will build the lookup yourself, then learn the two big families of routing algorithms by running them: **distance vector** (RIP, Bellman-Ford) and **link state** (OSPF, Dijkstra), and see why the first can count to infinity and the second does not. Then you will meet **BGP**, the protocol that joins thousands of independent networks, see how packets are switched in different ways (datagram, virtual circuit, MPLS labels), calculate delay, handle MTU and fragmentation, and look at the WAN technologies that connect sites.

It builds on addressing from [Subnetting, DHCP and NAT](#ip-addressing-dhcp-nat). Configuration is shown as vendor-neutral ideas and Linux commands; commercial routers use different syntax but the same concepts.

After this lesson you will be able to: explain how a router chooses a route with longest-prefix match, administrative distance and metric; configure static and default routes; compare distance-vector and link-state routing and say why each behaves as it does; describe what BGP and an autonomous system are; compute transmission and propagation delay; explain fragmentation and MPLS label switching; and choose a WAN technology for a given need.

**You will be able to:**
- Explain how a router picks a route by longest prefix, then administrative distance and metric.
- Compare distance-vector, link-state and path-vector routing, and say why split horizon and cost matter.
- Estimate delay and bandwidth-delay product, and read a traceroute.
- Describe MPLS, MTU and fragmentation, WAN options and redundancy at a practical level.

**Before you start:** You can work out a network address from an IP and prefix ([IP Addressing, DHCP and NAT](#ip-addressing-dhcp-nat)).

## Why it matters
**Before:** two offices are joined by one link. When it fails, nothing works until someone logs into a router and types a new static route. A mistake in one route sends traffic in a circle until its TTL ends, and a customer's data travels half way around the world because nobody looked at the path.

**After:** the offices run a dynamic routing protocol and have two links. When one fails the routers recompute in seconds, summary routes keep the tables small, and traceroute and the routing table show exactly why a packet takes the path it takes. Backup paths are tested, not hoped for.

**Real-world example:** a bank in Lagos with branches in Abuja and Kano uses MPLS between sites and a VPN over broadband as backup. When the MPLS provider has an outage, routing switches to the VPN within seconds because the backup route has a higher administrative distance but is already in the table.

## Diagram
```mermaid
flowchart LR
    P[Packet to 10.2.3.4] --> L[Routing table<br/>longest prefix wins]
    L -->|10.2.0.0/16 via R2| N[Next hop R2]
    L -->|0.0.0.0/0 via ISP| D[Default route]
    T[Static routes<br/>RIP, OSPF, BGP] --> L
```
Routes come from connected networks, static configuration and dynamic protocols. When several match, the longest prefix wins; when several protocols know the same prefix, the lowest administrative distance wins.

## Core concepts
### How a router decides: the routing table
A **routing table** is a list of entries: a destination prefix, a next hop (or exit interface) and a **metric**. For each packet the router finds every entry whose prefix contains the destination and picks the one with the **longest prefix** (the most specific), such as /24 beating /16 beating the **default route** 0.0.0.0/0. Only if no entry matches does the packet get dropped and an ICMP 'destination unreachable' go back. The router then lowers the **TTL** by one (discarding the packet at zero, which stops loops), rewrites the Layer 2 header for the next link and sends it.

Entries come from three sources: **connected** networks (the router's own interfaces), **static** routes (typed by an administrator) and **dynamic** protocols. When two sources know the same prefix, the router prefers the lower **administrative distance (AD)**, a trust ranking: connected 0, static 1, OSPF 110, RIP 120, external BGP 20 (typical vendor defaults; check your device). When one protocol has several paths to the same prefix, it picks the lowest **metric**.

- **Longest prefix match:** the most specific route wins
- **Default route 0.0.0.0/0:** matches everything, used last
- **Admin distance:** which source to trust (lower is better)
- **Metric:** which path inside one protocol (lower is better)

<!-- flow: Packet arrives:doc|Match prefixes:eye|Pick longest:gear|Forward to next hop:net -->
<!-- say: A packet arrives with a destination address. | The router finds every matching prefix. | It chooses the longest one. | It forwards the packet and lowers the TTL. -->
<!-- ex: 0 -->
<!-- q: Which route wins when 10.1.1.0/24 and 10.1.0.0/16 both match? | winner = '10.1.1.0/___'
print(winner) | 24 | The longer prefix is more specific. -->

<!-- simple: A router looks up a destination in its list of routes and picks the most specific match, like choosing the street entry over the city entry. If several tie, the more trusted source wins, then the lower metric. -->
<!-- deep: A routing table entry holds prefix, next hop or interface and metric. Selection: longest prefix first, then lowest administrative distance (trust of the source), then lowest metric. Connected routes are added automatically for configured interfaces. -->

### Static and default routes
A **static route** is typed by hand: 'to reach 10.2.0.0/16, send to 192.168.1.2'. It uses almost no resources, is predictable and is easy to secure, so it suits small networks, stub sites with one exit, and single special cases. Its weakness is that it does not adapt: if the next hop dies the route stays in the table pointing at nothing (unless tracked), and every change needs an administrator.

A **default route** (0.0.0.0/0 in IPv4, ::/0 in IPv6) says 'if you know nothing more specific, send it here', which is how nearly every host and edge router reaches the internet. A **floating static route** is a backup: it is configured with a higher administrative distance than the dynamic route, so it sits unused until the preferred route disappears. A **summary** static route covers a block of networks with one entry. On Linux, `ip route` shows and changes the table, and the machine becomes a router once IP forwarding is enabled.

- **Static:** manual, predictable, no overhead, no adaptation
- **Default route:** the catch-all toward the internet
- **Floating static:** backup with higher admin distance
- **Linux router:** ip route plus net.ipv4.ip_forward=1

<!-- flow: Destination:doc|Static route:gear|Next hop:net|Network reached:check -->
<!-- say: You name a destination prefix. | You choose the next hop for it. | The router forwards matching traffic there. | The remote network is reachable. -->
<!-- ex: 1 -->
<!-- q: What prefix is the IPv4 default route? | default = '0.0.0.0/___'
print(default) | 0 | It matches every address. -->

<!-- simple: A static route is a hand-written direction. A default route is the 'everything else goes this way' sign. A floating static route is a backup sign that only counts if the main one disappears. -->
<!-- deep: Static routes use no protocol traffic and are predictable. The default route 0.0.0.0/0 is the least specific match. A floating route has a higher distance or metric so it appears in the table only when the preferred route is gone. -->

### Distance-vector routing: RIP and Bellman-Ford
In **distance-vector** routing every router tells its **neighbours** what it knows: for each destination, a distance (metric) and a direction (vector). A router adds the cost of the link to each received distance, keeps the best, and passes on its updated table. This is the **Bellman-Ford** algorithm spread across routers. **RIP** is the classic example: its metric is **hop count**, the maximum is **15** (16 means unreachable), and it sends updates every 30 seconds. It is simple and light but slow to adapt and unsuited to large networks.

The flaw is **count to infinity**. If a link fails, two neighbours can keep swapping a stale route, each raising the metric by one per round until it reaches the limit. Fixes: **split horizon** (never advertise a route back out of the interface you learned it on), **route poisoning** (advertise a failed route as 16), **poison reverse**, **hold-down timers** and **triggered updates** (send changes immediately). Because routers know only what neighbours tell them, distance-vector is sometimes called 'routing by rumour'.

- **Neighbours share their tables:** distance plus direction
- **RIP:** hop count, max 15, updates every 30 s
- **Count to infinity:** stale routes bounce between neighbours
- **Fixes:** split horizon, poisoning, hold-down, triggered updates

<!-- flow: Learn from neighbour:users|Add link cost:gear|Keep best:check|Advertise onward:net -->
<!-- say: A router hears its neighbour's table. | It adds the link cost. | It keeps the best route. | It passes the result to its own neighbours. -->
<!-- ex: 2 -->
<!-- q: What hop count means 'unreachable' in RIP? | unreachable = ___
print(unreachable) | 16 | The maximum usable is 15. -->

<!-- simple: In distance-vector routing, routers gossip with neighbours: 'I can reach X in 2 steps'. News travels slowly, and bad news can bounce back and forth, so counting creeps upward until a limit stops it. -->
<!-- deep: RIP uses hop count with 16 as infinity and shares its table with neighbours (Bellman-Ford). Count to infinity happens when stale routes bounce between routers. Split horizon, poison reverse and hold-down timers limit it. -->

### Link-state routing: OSPF and Dijkstra
In **link-state** routing every router builds a complete map of the network. Each router floods small announcements (**LSAs**) describing its own links and their **costs** to every other router in its area. All routers then hold the same **link-state database** and each runs **Dijkstra's shortest path first (SPF)** algorithm to build its own tree and routing table. Because everyone works from the same map, link-state converges quickly and cannot count to infinity.

**OSPF** is the standard interior protocol. Its cost is based on bandwidth (reference bandwidth divided by link speed, so faster links cost less), and it has no hop limit. Routers find neighbours with **hello** packets, and on shared segments elect a **designated router (DR)** and backup to reduce chatter. Large networks are split into **areas**, with area 0 as the backbone, so a change in one area does not recalculate the whole network. The price is more memory and CPU, and a more careful design.

- **Flood link information:** everyone builds the same map
- **Dijkstra SPF:** each router computes its own shortest-path tree
- **Cost from bandwidth:** faster links are cheaper
- **Areas and area 0:** limit the size of the problem

<!-- flow: Hello:users|Flood LSAs:net|Build database:db|Run SPF:chart -->
<!-- say: Routers find neighbours with hellos. | Each floods its link state. | All routers hold the same database. | Each runs SPF for its own routing table. -->
<!-- ex: 3 -->
<!-- q: Which algorithm do link-state routers run on their database? | algorithm = '___'   # a shortest-path algorithm named after a Dutch computer scientist
print(algorithm) | Dijkstra | SPF is Dijkstra. -->

<!-- simple: In link-state routing every router draws the whole map and works out the best path itself. Costs, usually based on bandwidth, decide the best path, not just the number of hops. -->
<!-- deep: OSPF floods LSAs so each router holds the same link-state database, then runs Dijkstra's SPF. Cost is derived from bandwidth, so a longer path over fast links can beat a short path over a slow one. Areas limit flooding in big networks. -->

### BGP and the internet
The internet is thousands of independently run networks called **autonomous systems (AS)**, each with an **AS number**. Inside an AS the operator uses an **interior gateway protocol** (IGP: OSPF, IS-IS, RIP). Between ASes they use an **exterior gateway protocol**, and the one that matters is **BGP** (Border Gateway Protocol, version 4). BGP is a **path-vector** protocol: each advertisement carries the list of ASes it passed through (the **AS path**). A router rejects any route whose AS path contains its own number, which prevents loops, and normally prefers the shortest AS path, after policy settings such as **local preference**.

BGP is about **policy** more than speed: who you buy transit from, who you peer with for free, and what you choose to announce. Because it is built on trust, mistakes and attacks happen: a **route leak** or a **hijack** (announcing prefixes you do not own, often a more-specific one that wins the longest-prefix match) can pull traffic through the wrong place. **RPKI** lets prefix owners sign which AS may originate their routes, and networks filter accordingly. Most organisations only need BGP when they have their own ASN and connect to more than one provider.

- **AS and ASN:** an independently run network with its own number
- **IGP inside, BGP between:** OSPF versus BGP
- **Path vector:** the AS path prevents loops and guides choice
- **Hijacks and leaks:** defended by filtering and RPKI

<!-- flow: Your AS:server|Provider A:cloud|Provider B:cloud|Internet:globe -->
<!-- say: Your AS announces its prefixes. | Provider A passes them on, adding its AS number. | Provider B does the same. | The internet learns more than one path to you. -->
<!-- ex: 4 -->
<!-- q: What does the BGP AS path prevent? | prevents = 'routing ___'
print(prevents) | loops | A router rejects a path with its own AS in it. -->

<!-- simple: The internet is thousands of independent networks, each with a number. BGP is how they announce which addresses they can reach and agree on paths, using policy as much as speed. -->
<!-- deep: BGP is a path-vector protocol between autonomous systems. Routes carry an AS path, used for loop prevention and as a tie-breaker, and policies such as local preference come first. Because BGP trusts announcements, a more-specific false announcement can hijack traffic, which RPKI and filtering help prevent. -->

### Switching techniques, MPLS, delay and MTU
Networks move data in three styles. **Circuit switching** reserves a dedicated path for the whole call (the old telephone network), with guaranteed capacity but wasted idle time. **Packet switching** splits data into packets that share links. In the **datagram** style each packet carries the full destination address and is routed independently (IP). In the **virtual circuit** style a path is set up first and packets carry a short circuit ID (Frame Relay, ATM). **MPLS** combines both ideas: the ingress router attaches a short **label** based on the destination class, core routers forward by swapping labels using a small table without examining the IP header, and the egress router removes the label. Providers use it for fast forwarding, traffic engineering and VPNs.

Packet delay has four parts: **processing** (header check), **queuing** (waiting for the link), **transmission** (packet size divided by link rate) and **propagation** (distance divided by signal speed, about 200,000 km per second in fibre). Long fat paths need large windows: the **bandwidth-delay product** is rate times round-trip time. Each link has an **MTU**; if a packet is larger, IPv4 routers may **fragment** it (offsets are counted in 8-byte units) unless the **DF** bit is set, in which case they drop it and return an ICMP message. Path MTU discovery uses that message to find the largest size that fits.

- **Circuit, datagram, virtual circuit:** reserved path versus per-packet routing versus pre-set path
- **MPLS:** forward by label swap, not IP lookup
- **Delay:** processing + queuing + transmission + propagation
- **MTU and fragments:** offsets in 8-byte units; DF means do not fragment

<!-- flow: Ingress adds label:doc|Core swaps label:gear|Core swaps label:gear|Egress removes label:check -->
<!-- say: The ingress router attaches an MPLS label. | A core router swaps the label. | The next core router swaps it again. | The egress router removes the label and forwards the IP packet. -->
<!-- ex: 5,6,7 -->
<!-- q: What is propagation delay a function of? | formula = 'distance / ___'
print(formula) | speed | The signal speed in the medium. -->

<!-- simple: Delay has four parts: time to put bits on the wire, time to travel, time waiting in queues and time to process. Distance sets a hard floor, which is why a satellite call lags. -->
<!-- deep: Transmission delay = size / bandwidth. Propagation = distance / signal speed (about 2e8 m/s in fibre). The bandwidth-delay product, bandwidth times RTT, is how much data must be in flight to fill a link, and it sets the useful TCP window. MPLS forwards by labels instead of IP lookups. MTU limits packet size and larger packets are fragmented or dropped when DF is set. -->

### WAN technologies
A **WAN** joins sites across distance, usually by renting service from a provider. Options, from most expensive and predictable to cheapest: a **leased line** (a dedicated point-to-point circuit with guaranteed speed), **MPLS VPN** (a provider-run private network with quality guarantees), **metro Ethernet** (Ethernet services across a city) and **broadband** (DSL, cable, fibre-to-the-home) plus an encrypted **VPN** over the internet. Mobile sites use **4G and 5G cellular**. Remote places use **satellite**: a geostationary satellite adds around 500 to 600 ms of round trip delay by physics, while low-earth-orbit constellations cut that to tens of milliseconds.

Typical WAN layouts are **point-to-point**, **hub-and-spoke** (branches to head office; simple but the hub is a bottleneck and a single point of failure) and **full or partial mesh**. **SD-WAN** adds a software controller that steers traffic across several links (MPLS, broadband, cellular) by application and measured quality. Pick by need: required uptime and speed, latency tolerance, security, who manages it and the monthly bill. Often a pair works best: a main link plus a backup of a different type from a different provider.

- **Dedicated:** leased line, MPLS (predictable, costly)
- **Internet-based:** broadband plus VPN (cheap, variable)
- **Wireless WAN:** cellular and satellite (note latency)
- **SD-WAN:** policy over many links

<!-- flow: Branch:laptop|Router:gear|WAN link:globe|Head office:server -->
<!-- say: A branch sends traffic to its router. | The router picks a WAN link. | The link crosses the provider network. | The head office receives it. -->
<!-- ex: 5 -->
<!-- q: Which WAN type is hardest to use for low-latency work? | wan = 'geostationary ___'
print(wan) | satellite | Physics adds hundreds of milliseconds. -->

<!-- simple: A WAN joins sites across distance, usually by renting service. Leased lines are dedicated and pricey, carrier services and VPN over broadband are cheaper, and wireless links fill the gaps. -->
<!-- deep: Options include leased line, MPLS VPN, metro Ethernet, broadband with IPsec or WireGuard VPN, and cellular or satellite as backup. Choose by cost, performance guarantee (SLA) and how many sites need to join. -->

### Redundancy, QoS and troubleshooting routes
Reliable routing uses redundancy at several levels: two links to each site, two routers per site sharing a **virtual gateway** with **VRRP or HSRP** (the standby takes over the gateway address when the active one fails), and **ECMP** (equal-cost multipath) to share traffic over several equal paths. Fast failure detection matters as much as having a spare: protocol timers, **BFD** and link-state tracking decide whether failover takes seconds or minutes.

**Quality of Service (QoS)** decides who waits when a link is full. Traffic is **classified** (voice, video, business apps, bulk), **marked** (for example DSCP), then **queued** with priority for delay-sensitive classes. **Policing** drops or marks traffic above a rate, while **shaping** buffers it to smooth the rate. For troubleshooting, work by tool: `ip route get <address>` shows which route the machine will use, `traceroute` or `mtr` shows each hop, and the routing table, protocol neighbours and logs show why. Typical faults are a missing return route, a wrong next hop, an asymmetric path through a stateful firewall, MTU black holes and a flapping link.

- **Redundancy:** two links, two routers, VRRP gateway, ECMP
- **Fast detection:** BFD and tuned timers
- **QoS:** classify, mark, queue, police or shape
- **Debug:** ip route get, traceroute, mtr; check the return path

<!-- flow: Classify:eye|Mark:doc|Queue:queue|Send:net -->
<!-- say: Traffic is classified by type. | It is marked with a priority. | It waits in a queue that favours urgent traffic. | It leaves the link. -->
<!-- ex: 8,9 -->
<!-- q: What does traceroute use to discover each hop? | mechanism = 'increasing ___'
print(mechanism) | TTL | Each router decrements it. -->

<!-- simple: Redundancy means no single cable, router or provider can take the site down, and QoS decides who goes first when the link is full. When a route misbehaves, ask the table what it would do. -->
<!-- deep: Use two links per site and two routers sharing a virtual gateway with VRRP or HSRP. QoS marks and queues traffic so voice beats bulk transfers. Troubleshoot with <code>ip route get</code>, <code>traceroute</code>, <code>mtr</code> and by checking that the next hop is reachable. -->

## Commands and examples
### A router doing longest-prefix match
Build a routing table and look up several destinations. The same packet can match several entries, and the most specific one wins.
```python
import ipaddress

TABLE = [  # (prefix, next hop, source, admin distance)
    ("0.0.0.0/0", "203.0.113.1", "static", 1),
    ("10.0.0.0/8", "192.168.1.2", "ospf", 110),
    ("10.1.0.0/16", "192.168.1.3", "ospf", 110),
    ("10.1.1.0/24", "192.168.1.4", "static", 1),
    ("192.168.1.0/24", "connected", "connected", 0),
]

def lookup(dst):
    ip = ipaddress.ip_address(dst)
    matches = [(ipaddress.ip_network(p), nh, src, ad) for p, nh, src, ad in TABLE if ip in ipaddress.ip_network(p)]
    if not matches: return "no route: drop and send ICMP unreachable"
    best = max(matches, key=lambda m: (m[0].prefixlen, -m[3]))      # longest prefix first, then lowest AD
    return f"via {best[1]} ({best[2]}, {best[0]}), {len(matches)} matching entries"

for d in ("10.1.1.77", "10.1.9.9", "10.200.0.1", "192.168.1.50", "8.8.8.8"):
    print(f"{d:14s} {lookup(d)}")
```
Expected: 10.1.1.77 matches four entries and takes the /24; 10.1.9.9 takes the /16; 10.200.0.1 takes the /8; the connected network is local; 8.8.8.8 falls to the default route.

**Predict first.** Which route does 10.1.9.9 use, and why not the /8? <details><summary>Check your prediction</summary>The OSPF /16 via 192.168.1.3. It matches three entries and the longest prefix (/16) wins over /8. I ran it and it printed that, with 8.8.8.8 falling through to the default route.</details>

**Trace it.**
1. Find all entries that contain the destination.
2. Keep the longest prefix.
3. Break ties by distance.
4. Then break ties by metric.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
best = max(matches, key=lambda r: r.network.___)
```
<details><summary>Check the blanks</summary><code>prefixlen</code></details>

### Static, default and floating routes on Linux
The commands behind the concepts. Use a virtual machine or a spare Linux box; the metric value plays the role of administrative distance for the floating route.
```bash
ip route show                                         # the current table
sudo ip route add 10.2.0.0/16 via 192.168.1.2         # a static route to a remote network
sudo ip route add default via 192.168.1.1 metric 100  # the preferred default route
sudo ip route add default via 192.168.2.1 metric 200  # floating backup: used only if the first disappears
ip route get 10.2.5.5                                 # which route would the kernel use for this address?
sudo sysctl -w net.ipv4.ip_forward=1                  # turn the machine into a router
sudo ip route del 10.2.0.0/16                         # clean up
```
Not run here: the changes need root and real interfaces. Try them in a virtual machine and watch ip route get change after you delete a route.

**Predict first.** Why does the backup route not show up in the table until the main link fails? <details><summary>Check your prediction</summary>A floating route has a higher metric, so the better route wins while it exists. Not run here: it needs root and a real interface.</details>

**Trace it.**
1. Add the main default route.
2. Add a backup with a higher metric.
3. The main one is used.
4. On failure the backup takes over.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ip route add default via 10.0.0.1 metric ___
sudo ip route add default via 10.0.1.1 metric 200
```
<details><summary>Check the blanks</summary><code>100</code></details>

### Distance vector and count to infinity
A line of three routers A, B, C with a network X attached to C. Then X's link fails. Without split horizon the stale route bounces between B and C and the metric climbs to 16; with split horizon it is removed at once.
```python
INF = 16
NB = {"A": ["B"], "B": ["A", "C"], "C": ["B"]}

def run(split_horizon, rounds=40):
    table = {"A": (3, "B"), "B": (2, "C"), "C": (INF, "direct")}        # X just failed on C; A and B still hold stale routes
    for rnd in range(1, rounds + 1):
        old = dict(table)
        for n in NB:
            best = (INF, "direct")
            for m in NB[n]:
                cost_m, via_m = old[m]
                if split_horizon and via_m == n: continue                # never advertise a route back to where it was learned
                cand = min(cost_m + 1, INF)
                if cand < best[0]: best = (cand, m)
            table[n] = best
        if rnd <= 5: print(f"  round {rnd:2d}: " + "  ".join(f"{n}={table[n][0]:2d} via {table[n][1]:6s}" for n in "ABC"))
        if all(table[n][0] == INF for n in "ABC"):
            print(f"  converged after {rnd} rounds: X is unreachable everywhere"); return rnd
    print("  still counting after", rounds, "rounds")

print("without split horizon:"); run(False)
print("with split horizon:"); run(True)
```
Expected: without split horizon the metrics for B and C climb one step per round (a loop between B and C) until they reach 16 after many rounds; with split horizon the failure spreads in two rounds.

**Predict first.** Why does split horizon converge in 2 rounds when plain distance-vector takes 14? <details><summary>Check your prediction</summary>Split horizon stops a router advertising a route back to the neighbour it learned it from, so the stale route cannot bounce. I ran it: 14 rounds without it and 2 with it.</details>

**Trace it.**
1. X's link fails.
2. B and C still believe A or each other.
3. Without split horizon they trade a rising distance.
4. With it, the bounce is blocked.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if learned_from == neighbour: skip  # ___ horizon
```
<details><summary>Check the blanks</summary><code>split</code></details>

### Link-state SPF and why cost beats hop count
Run Dijkstra on the same topology with hop count (RIP style) and with bandwidth-based cost (OSPF style) and compare the best path.
```python
import heapq

LINKS = [("R1", "R4", 10), ("R1", "R2", 1000), ("R2", "R3", 1000), ("R3", "R4", 1000), ("R2", "R4", 10)]  # (a, b, Mbps)

def spf(src, dst, weight):
    adj = {}
    for a, b, bw in LINKS:
        adj.setdefault(a, []).append((b, weight(bw))); adj.setdefault(b, []).append((a, weight(bw)))
    dist, prev, pq = {src: 0}, {}, [(0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, 1e18): continue
        for v, w in adj[u]:
            if d + w < dist.get(v, 1e18): dist[v], prev[v] = d + w, u; heapq.heappush(pq, (d + w, v))
    path, n = [dst], dst
    while n != src: n = prev[n]; path.append(n)
    return dist[dst], " -> ".join(reversed(path))

REF = 1000          # reference bandwidth in Mbps (cost of a 1 Gbps link is 1)
print("hop count (RIP style):", spf("R1", "R4", lambda bw: 1))
print("bandwidth cost (OSPF style):", spf("R1", "R4", lambda bw: max(1, REF // bw)))
```
Expected: hop count picks the direct R1 to R4 link (1 hop) while the bandwidth-based cost picks the longer path over the fast 1 Gbps links (R1, R2, R3, R4), because the direct link is only 10 Mbps.

**Predict first.** Why does the OSPF-style path take three hops when RIP takes one? <details><summary>Check your prediction</summary>The direct R1 to R4 link has a high cost (slow), so the three-hop path over fast links has lower total cost. I ran both: hop count chose R1 to R4, cost chose R1, R2, R3, R4.</details>

**Trace it.**
1. Build the graph with costs.
2. Run Dijkstra with hop count as cost.
3. Run it again with bandwidth cost.
4. Compare the winners.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
cost = ___ / bandwidth
```
<details><summary>Check the blanks</summary><code>reference_bw</code></details>

### BGP-style best path and a prefix hijack
Choose among several routes by local preference then AS-path length, reject loops, and see how a more-specific hijack wins on longest prefix.
```python
import ipaddress

MY_AS = 64500
routes = [  # (prefix, neighbour, local_pref, as_path)
    ("203.0.113.0/24", "providerA", 100, [64501, 64999]),
    ("203.0.113.0/24", "providerB", 100, [64502, 64510, 64999]),
    ("203.0.113.0/24", "peerC", 150, [64503, 64520, 64999]),
    ("203.0.113.0/24", "loop", 200, [64504, MY_AS, 64999]),
]
valid = [r for r in routes if MY_AS not in r[3]]                       # reject a path that contains our own AS
best = min(valid, key=lambda r: (-r[2], len(r[3])))                    # higher local pref, then shorter AS path
print("rejected loops:", [r[1] for r in routes if MY_AS in r[3]])
print("best route:", best[1], "local_pref", best[2], "as_path", best[3])

table = [("203.0.113.0/24", "providerA, legitimate")]
def forward(dst):
    ip = ipaddress.ip_address(dst)
    return max(((ipaddress.ip_network(p), who) for p, who in table if ip in ipaddress.ip_network(p)), key=lambda x: x[0].prefixlen)[1]
print("before the hijack:", forward("203.0.113.10"))
table.append(("203.0.113.0/25", "attacker AS announces a more-specific route"))
print("after the hijack: ", forward("203.0.113.10"))
```
Expected: the looping route is rejected, the peer with local_pref 150 wins even though its path is longer, and the attacker's /25 captures traffic for the legitimate /24 because the longest prefix wins.

**Predict first.** How can a /24 announcement beat a /16 even when the /16 is the legitimate route? <details><summary>Check your prediction</summary>Routers pick the longest prefix first, so the more-specific hijack wins before AS-path or local preference matter. I ran it and it printed the best route by local preference 150 and showed the hijack announcing a more-specific route.</details>

**Trace it.**
1. Reject routes with your own AS in the path.
2. Prefer higher local preference.
3. Then prefer the shorter AS path.
4. A more-specific prefix overrides all of it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
best = max(routes, key=lambda r: (r.local_pref, -len(r.___)))
```
<details><summary>Check the blanks</summary><code>as_path</code></details>

### Delay, bandwidth-delay product and satellite
Calculate each delay part for fibre and satellite links, and the bandwidth-delay product that sets a TCP window.
```python
C_FIBRE, C_VACUUM = 2.0e8, 3.0e8            # signal speed in metres per second

def delays(packet_bytes, rate_bps, distance_m, speed):
    trans = packet_bytes * 8 / rate_bps
    prop = distance_m / speed
    return trans, prop

links = {
    "LAN 100 Mbps, 100 m copper": (1500, 100e6, 100, C_FIBRE),
    "Lagos to Abuja fibre, 1 Gbps, 750 km": (1500, 1e9, 750e3, C_FIBRE),
    "Geostationary satellite hop (up and down, 71,572 km)": (1500, 10e6, 71_572e3, C_VACUUM),
    "Low-earth satellite (up and down, ~1,100 km)": (1500, 50e6, 1_100e3, C_VACUUM),
}
for name, (size, rate, dist, speed) in links.items():
    t, p = delays(size, rate, dist, speed)
    rtt_ms = 2 * p * 1000
    bdp = rate * 2 * p / 8
    print(f"{name:55s} trans {t*1000:7.3f} ms  prop {p*1000:8.3f} ms  RTT >= {rtt_ms:7.1f} ms  BDP {bdp/1000:9.1f} kB")
```
Expected: the geostationary hop has a minimum round trip near 477 ms, which no extra bandwidth can fix, and its bandwidth-delay product is large, so TCP needs a big window to fill the link.

**Predict first.** Which link has the largest round-trip time and why? <details><summary>Check your prediction</summary>The geostationary satellite at about 477 ms, because the signal travels 71,572 km up and down. Fibre from Lagos to Abuja is about 7.5 ms. I ran the calculation and these were its figures.</details>

**Trace it.**
1. Transmission delay is size over bandwidth.
2. Propagation delay is distance over speed.
3. RTT is at least twice propagation.
4. BDP is bandwidth times RTT.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
prop = distance_m / ___
rtt = 2 * prop
```
<details><summary>Check the blanks</summary><code>speed</code></details>

### MPLS label switching simulated
An ingress router pushes a label, two core routers swap labels from their tables without reading the IP header, and the egress pops it.
```python
LFIB = {   # per router: incoming label -> (outgoing label or None to pop, next router)
    "LSR1": {17: (22, "LSR2")},
    "LSR2": {22: (31, "LER-out")},
    "LER-out": {31: (None, "customer")},
}
FEC = {"10.5.0.0/16": (17, "LSR1")}        # ingress: destination class -> first label and next router

def send(dst_prefix, payload):
    label, node = FEC[dst_prefix]
    print(f"LER-in: IP lookup once, push label {label}, send to {node}")
    while label is not None:
        out_label, nxt = LFIB[node][label]
        action = f"swap {label}->{out_label}" if out_label else f"pop {label} and forward the IP packet"
        print(f"{node:8s}: {action} (no IP lookup), next {nxt}")
        label, node = out_label, nxt
    print(f"{node}: received {payload!r}")

send("10.5.0.0/16", "hello")
```
Expected: one IP lookup at the ingress, label swaps 17 to 22 to 31 in the core, then a pop at the egress.

**Predict first.** Which routers do an IP lookup in the MPLS example? <details><summary>Check your prediction</summary>Only the ingress router. The core routers swap labels 17 to 22 to 31 without reading the IP header, and the egress pops the label. I ran it and it printed that.</details>

**Trace it.**
1. Ingress looks up the IP and pushes a label.
2. Each core router swaps by table.
3. The last router pops the label.
4. The customer receives the packet.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
label, next_hop = table[label]  # ___, not an IP lookup
```
<details><summary>Check the blanks</summary><code>swap</code></details>

### Fragment an IPv4 packet and reassemble it
Split 4000 bytes of data across a link with MTU 1500 using the 8-byte offset rule, then reassemble.
```python
def fragment(payload, mtu, header=20):
    per = (mtu - header) // 8 * 8                      # data per fragment must be a multiple of 8
    frags, off = [], 0
    while off < len(payload):
        chunk = payload[off:off + per]
        more = off + per < len(payload)
        frags.append({"offset_units": off // 8, "len": len(chunk), "MF": int(more), "data": chunk})
        off += per
    return frags

data = bytes(range(256)) * 15 + bytes(160)             # 4000 bytes
frags = fragment(data, 1500)
for f in frags: print({k: v for k, v in f.items() if k != "data"})
rebuilt = b"".join(f["data"] for f in sorted(frags, key=lambda f: f["offset_units"]))
print("reassembled correctly:", rebuilt == data, "| fragments:", len(frags))
```
Expected: offsets 0, 185 and 370 with lengths 1480, 1480 and 1040, MF set on all but the last, and a correct reassembly.

**Predict first.** How many fragments does 4000 bytes of data need at MTU 1500, and what do the offsets mean? <details><summary>Check your prediction</summary>Three fragments of 1480, 1480 and 1040 bytes, with offsets 0, 185 and 370 in 8-byte units; the last has MF 0. I ran it and reassembly matched the original.</details>

**Trace it.**
1. Subtract the 20-byte header from the MTU.
2. Round the data per fragment down to a multiple of 8.
3. Set MF on all but the last.
4. Reassemble by offset.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
chunk = (mtu - header) // 8 * ___
```
<details><summary>Check the blanks</summary><code>8</code></details>

### Traceroute explained by a simulation
Traceroute sends packets with TTL 1, 2, 3 and so on. Each router that drops a packet at TTL zero reports itself, revealing the path.
```python
PATH = [("home-router", 0.8), ("isp-edge", 4.1), ("lagos-ix", 6.3), ("transit-1", 31.0), ("server", 33.5)]

def probe(ttl):
    for hop, (name, rtt) in enumerate(PATH, start=1):
        ttl -= 1
        if hop == len(PATH): return name, rtt, "reply from the destination"
        if ttl == 0: return name, rtt, "ICMP time exceeded"
    return None

for ttl in range(1, len(PATH) + 1):
    name, rtt, why = probe(ttl)
    print(f"{ttl:2d}  {name:12s} {rtt:5.1f} ms   ({why})")
```
Expected: five lines that look like real traceroute output, one new router per TTL, ending with the destination.

**Predict first.** What tells traceroute that it has reached the destination? <details><summary>Check your prediction</summary>A normal reply from the destination instead of an ICMP time-exceeded message from a router. The simulation printed four routers and then the server at hop 5.</details>

**Trace it.**
1. Send with TTL 1.
2. A router drops it and reports.
3. Increase the TTL.
4. Stop when the destination replies.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
for ttl in range(1, ___):
```
<details><summary>Check the blanks</summary><code>max_hops</code></details>

### Real traceroute and route checks on Ubuntu
The tools behind the simulation, plus a quick check of which route and MTU your machine uses.
```bash
ip route get 8.8.8.8                       # which route and source address would be used
traceroute -n 8.8.8.8                      # one line per hop (sudo apt install traceroute if missing)
mtr -rwn -c 20 8.8.8.8                     # traceroute plus loss and latency per hop, as a report
ping -M do -s 1472 -c 2 8.8.8.8            # do-not-fragment test; 1472 + 28 header bytes = 1500
ip link show | grep mtu                    # the MTU of each interface
```
Not run here: it needs internet access from your own machine. If the 1472-byte ping fails but a smaller one works, a link on the path has a smaller MTU.

**Predict first.** Which command shows which route and source address the machine will use for a destination? <details><summary>Check your prediction</summary><code>ip route get 8.8.8.8</code>. Not run here: it needs a real network. <code>tracepath</code> also shows path MTU.</details>

**Trace it.**
1. Ask for the chosen route.
2. Trace the hops.
3. Check path MTU.
4. Read the output.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ip route ___ 8.8.8.8
traceroute -n 8.8.8.8
```
<details><summary>Check the blanks</summary><code>get</code></details>

## Try it
### Lab 1: Predict the next hop
Goal: read a routing table fluently.
1. Write a routing table with a default route, three static prefixes of different lengths and one overlapping pair.
2. Predict the next hop for ten destinations on paper.
3. Check with the longest-prefix-match example.

**Verify:** all ten predictions match, and you can explain each tie-break (prefix length, then admin distance).

### Lab 2: Break RIP on purpose
Goal: see count to infinity.
1. Run the distance-vector example without split horizon.
2. Extend it to four routers and fail a different link.
3. Add poison reverse and compare the number of rounds.

**Verify:** you can explain why the metric climbs and which fix removed the loop.

### Lab 3: Hop count or cost?
Goal: see why OSPF uses bandwidth.
1. Edit the link speeds in the SPF example so that a longer path becomes slower.
2. Change the reference bandwidth and note when cost ties appear.
3. Write down the lesson about reference bandwidth for 10 Gbps networks.

**Verify:** your table shows the chosen path changes as you change speeds, and you can explain why a too-low reference makes fast links tie.

### Lab 4: Build a two-router lab
Goal: route between two networks on Linux.
1. In a virtual machine create two network namespaces or two VMs, one per network, plus a router with ip_forward enabled.
2. Add routes on each end and verify with ping and traceroute.
3. Remove one route and observe the failure and the ICMP message.

**Verify:** traceroute shows the router as hop 1 and removing a route breaks only one direction, which teaches the return-path rule. Not run here: it needs root and virtual networking.

### Lab 5: Choose a WAN
Goal: turn requirements into a decision.
1. Write requirements for three sites: bank branch (high uptime), remote clinic (rural), pop-up office (temporary).
2. Choose primary and backup links for each with reasons.
3. Estimate latency and cost trade-offs.

**Verify:** each site has two different link types from different providers and a stated reason.

## Common mistakes
- **Forgetting the return route** — pings leave but replies never arrive → configure routes in both directions.
- **Pointing a static route at an interface or hop that is down** — traffic disappears silently → track the next hop or use a dynamic protocol.
- **Using RIP in a large network** — slow convergence and the 15-hop limit → use OSPF or IS-IS.
- **Leaving area design to chance in OSPF** — one flapping link recomputes everything → plan areas and summarise at area borders.
- **Setting the OSPF reference bandwidth too low** — 10 G and 1 G links get the same cost → raise it to match your fastest link.
- **Summarising a block you do not fully own** — traffic is attracted to you and dropped → advertise only aligned, owned blocks.
- **Accepting any route from a BGP peer** — a leak or hijack spreads → filter by prefix lists, max prefix and RPKI.
- **Ignoring MTU on tunnels** — large packets silently vanish while pings work → lower the MTU or clamp the TCP MSS.
- **Trusting asymmetric paths through a stateful firewall** — the firewall sees only one direction and drops it → keep both directions on the same device.

## Security notes
- **Authenticate routing protocols** — use OSPF and BGP authentication so a stranger cannot inject routes.
- **Filter what you accept and announce** — ingress and egress prefix filters stop leaks and bogons from entering your network.
- **Use RPKI route origin validation** — reject announcements from the wrong origin AS where your provider supports it.
- **Protect the control plane** — limit who can reach the router's management and routing sessions with access lists and CoPP.
- **Disable source routing and unneeded ICMP redirects** — they let attackers influence the path.
- **Do not run traceroute or scans against networks you do not own** — keep tests to your own address space or an authorised lab.
- **Back up configurations securely** — router configs contain secrets and topology.

## Interview questions
**Q:** How does a router pick a route when several match?
**A:** First the longest prefix match (the most specific). If the same prefix was learned from several sources, the lowest administrative distance wins. Within one protocol the lowest metric wins. Equal-cost paths may be load-balanced.

**Q:** Compare distance-vector and link-state routing.
**A:** Distance-vector routers share their whole tables only with neighbours and compute routes by Bellman-Ford, which is simple but slow to converge and can count to infinity. Link-state routers flood link information so everyone builds the same map and runs Dijkstra, which converges faster but uses more memory and CPU.

**Q:** What is an autonomous system and why does BGP exist?
**A:** An AS is a network under one administration with its own AS number. BGP exchanges reachability between ASes and applies policy about who carries whose traffic, which interior protocols such as OSPF are not designed for.

**Q:** What is the difference between circuit and packet switching?
**A:** Circuit switching reserves a fixed path and capacity for the whole conversation. Packet switching divides data into packets that share links and may take different paths, using capacity much more efficiently for bursty traffic.

**Q:** How would you troubleshoot 'I can reach the server by IP from site A but not site B'?
**A:** Compare routes and paths from both sites with ip route get and traceroute, check the return route on the server side, check firewalls and NAT on each path, test MTU with do-not-fragment pings, and look at routing neighbours and logs for flaps.

## Quiz
### Which route is used when both 10.0.0.0/8 and 10.1.1.0/24 match a packet?
- [ ] 10.0.0.0/8
- [x] 10.1.1.0/24
- [ ] Either, at random
- [ ] The default route
> Longest prefix match picks the most specific route.

### What does a lower administrative distance mean?
- [ ] A less trusted source
- [x] A more trusted source
- [ ] A slower link
- [ ] A shorter cable
> Lower AD is preferred.

### What is the maximum usable hop count in RIP?
- [ ] 10
- [x] 15
- [ ] 16
- [ ] 255
> 16 means unreachable.

### Which technique stops a router advertising a route back to the neighbour it learned it from?
- [ ] Hold-down
- [x] Split horizon
- [ ] Summarisation
- [ ] Load balancing
> Split horizon prevents count-to-infinity loops between neighbours.

### Which algorithm does OSPF run on its link-state database?
- [ ] Bellman-Ford
- [x] Dijkstra
- [ ] Spanning tree
- [ ] Kruskal
> SPF is Dijkstra's algorithm.

### Which protocol joins autonomous systems on the internet?
- [ ] RIP
- [ ] OSPF
- [x] BGP
- [ ] ARP
> BGP is the exterior gateway protocol of the internet.

### What does the BGP AS path let a router do?
- [ ] Encrypt routes
- [x] Detect loops and prefer shorter paths
- [ ] Assign IP addresses
- [ ] Measure bandwidth
> A path containing your own AS number is rejected.

### What does an MPLS core router use to forward a packet?
- [ ] The IP routing table lookup
- [x] The label
- [ ] The ARP cache
- [ ] The DNS name
> It swaps labels using a small table.

### A 4000-byte payload crosses a link with MTU 1500. How many IPv4 fragments result (20-byte headers)?
- [ ] 2
- [x] 3
- [ ] 4
- [ ] 5
> 1480 + 1480 + 1040 bytes of data makes three fragments.

### What puts a hard lower limit on round-trip time over a geostationary satellite?
- [ ] Link bandwidth
- [x] Propagation delay
- [ ] Packet size
- [ ] Number of routers
> The distance to orbit and back is fixed by the speed of light.

### Recall (IP Addressing, DHCP and NAT): which prefix is more specific, /24 or /16?
- [ ] /16
- [x] /24
- [ ] They are equal
- [ ] Neither
> A longer prefix matches fewer addresses so it is more specific.

### Recall (Network Devices and Media): what changes at every router hop?
- [x] The MAC addresses and the TTL
- [ ] The IP addresses
- [ ] The payload
- [ ] Nothing
> IPs stay the same, MACs are rewritten per link and the TTL drops by 1.

### Recall (Network Troubleshooting): which tool shows hop-by-hop loss?
- [ ] ping to localhost
- [ ] dig
- [ ] cat
- [x] mtr
> mtr combines ping and traceroute.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Lookup | Longest prefix first, then lowest admin distance, then lowest metric; default is 0.0.0.0/0 |
| Admin distance | Connected 0, static 1, eBGP 20, OSPF 110, RIP 120 (typical defaults) |
| Distance vector | Share tables with neighbours, Bellman-Ford, RIP max 15 hops, split horizon, poisoning |
| Link state | Flood LSAs, same database, Dijkstra, OSPF areas and area 0, cost from bandwidth |
| BGP | AS and ASN, path vector, AS path, local pref, hijacks and leaks, RPKI |
| Switching | Circuit reserved, datagram per packet, virtual circuit pre-set path, MPLS labels |
| Delay | processing + queuing + transmission (size / rate) + propagation (distance / speed); BDP = rate x RTT |
| WAN | Leased line, MPLS, metro Ethernet, broadband + VPN, cellular, satellite, SD-WAN |

## Go deeper
- RFC 2328 (OSPF version 2): https://www.rfc-editor.org/rfc/rfc2328
- RFC 2453 (RIP version 2): https://www.rfc-editor.org/rfc/rfc2453
- RFC 4271 (BGP-4): https://www.rfc-editor.org/rfc/rfc4271
- RFC 3031 (MPLS architecture): https://www.rfc-editor.org/rfc/rfc3031
- RFC 6480 (RPKI architecture): https://www.rfc-editor.org/rfc/rfc6480
- freeCodeCamp, Computer Networking Course: Network Engineering (routing and WAN sessions): https://www.youtube.com/watch?v=qiQR5rTSshw
- [Networking Essentials](#networking), [Network Troubleshooting](#network-troubleshooting), [Subnetting, DHCP and NAT](#ip-addressing-dhcp-nat) and [TCP and Reliable Delivery](#reliable-delivery-tcp) in this hub.
