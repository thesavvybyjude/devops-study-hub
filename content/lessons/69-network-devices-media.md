---
id: network-devices-media
title: "Network Devices, Cabling, Topologies and Ethernet"
group: Network Engineering
order: 69
level: beginner
time: 12h
summary: The physical and link layers in practice: which device works at which layer, hubs, switches and routers, collision and broadcast domains, twisted pair, coax and fibre, topologies and network types, MAC addresses, ARP and the Ethernet frame, with runnable simulators
clear: true
---

## Overview
A network is a set of devices joined by a medium, following shared rules. Before you can design or fix one you need a clear picture of the parts: the cable or radio that carries bits, the device that decides where each frame goes, and the addresses that name every interface. This module builds that picture from the bottom of the stack upward.

You will learn to place any device on the layer map (a hub only repeats bits, a switch reads MAC addresses, a router reads IP addresses), to count collision and broadcast domains, to pick a cable for a given speed and distance, to read a topology diagram, and to follow one frame across several devices. Each idea comes with a small program you can run, so the rules are things you have watched happen, not just facts to memorise.

Everything here is vendor neutral and matches the physical and data-link parts of the CompTIA Network+ objectives. The later modules in the Network Engineer path (switching and VLANs, addressing, routing, reliable delivery, operations) all assume this vocabulary.

After this lesson you will be able to: place any device on the OSI layer map and say what it inspects; count collision and broadcast domains in a diagram; choose twisted pair, coax or fibre for a speed and distance; draw and compare the common topologies; read a MAC address and an Ethernet frame; and explain how ARP joins IP addresses to MAC addresses.

**You will be able to:**
- Place a device at its OSI layer by the highest layer it inspects.
- Count collision and broadcast domains for a given set of devices.
- Choose a cable type for a speed and distance, and read a T568B wire map.
- Read a MAC address and an Ethernet header, and say how ARP links IP to MAC.

**Before you start:** You know what an IP address and a MAC address are at a basic level ([Networking Essentials](#networking)) and can read short Python programs.

## Why it matters
**Before:** a new engineer is told 'the network is slow' and has no map. They cannot say whether a hub is sharing one collision domain, whether a cable is longer than 100 metres, or why a broadcast storm reaches every desk. Every symptom looks the same.

**After:** the engineer reads the diagram layer by layer: cabling and link lights first, then the switch's MAC table, then the router. Domains are counted before a design is signed off, cable runs are checked against distance limits, and each device is bought for the layer it needs.

**Real-world example:** an office in Jos replaces an old hub with a managed switch. Collisions disappear because each port becomes its own collision domain, but a printer's broadcast chatter still reaches every desk until the staff network is split into VLANs ([Switching and VLANs](#switching-vlans-wireless)). Knowing which problem belongs to which layer saves a week of guessing.

## Diagram
```mermaid
flowchart LR
    A[Bits on a medium<br/>layer 1: cable, hub, repeater] --> B[Frames between neighbours<br/>layer 2: switch, bridge, access point]
    B --> C[Packets between networks<br/>layer 3: router, layer 3 switch]
    C --> D[Segments and sessions<br/>layer 4 to 7: firewall, load balancer, proxy]
```
A device sits at the highest layer it reads. A hub never looks inside a frame, a switch reads the frame header, a router reads the packet header, and a firewall or proxy may read the application data.

## Core concepts
### The layer map: which device works where
The OSI model is a filing system for networking jobs. A device belongs to the **highest layer it actually inspects**, even though it also uses the layers beneath. A repeater only regenerates a signal, so it lives at layer 1. A switch reads the destination MAC address in the Ethernet header, so it lives at layer 2. A router reads the destination IP address and decides which network is next, so it lives at layer 3. Firewalls, load balancers and proxies may look at ports, URLs or whole messages, which puts them at layers 4 to 7.

One packet crossing a router shows the split clearly. The **IP addresses stay the same** from end to end (unless NAT rewrites them), the **TTL drops by one** at every router, and the **MAC addresses change at every hop** because each link has its own pair of interfaces.

- **Layer 1:** hub, repeater, modem, media converter (bits)
- **Layer 2:** switch, bridge, access point, NIC (frames, MAC addresses)
- **Layer 3:** router, layer 3 switch (packets, IP addresses)
- **Layers 4 to 7:** firewall, load balancer, proxy, IDS/IPS (ports, sessions, content)

<!-- flow: Cable:net|Switch:server|Router:gear|Firewall:shield -->
<!-- say: Bits travel over the cable. | The switch reads the MAC address and forwards the frame. | The router reads the IP address and chooses the next network. -->
<!-- ex: 0 -->
<!-- q: Which header does a switch read to decide where to send a frame? | header = '___'
print('A switch reads the', header, 'address') | MAC/mac | It is a layer 2 device. -->

<!-- simple: Sort devices by the deepest thing they open and read. A repeater only boosts a signal, so it works at the bottom. A switch reads the hardware address, a router reads the IP address, and firewalls and proxies may read ports or whole messages. -->
<!-- deep: A device belongs to the highest layer it actually inspects. Repeater and hub: layer 1. Switch: layer 2 (destination MAC). Router: layer 3 (destination IP). Firewall, load balancer, proxy: layers 4 to 7. Across a router the IP addresses stay the same, the TTL drops by 1 and the MAC addresses change on every link. -->

### Layer 1 devices: hubs, repeaters, modems and media converters
A **repeater** cleans up and re-sends a weakening signal so a cable run can be longer. A **hub** is a multi-port repeater: whatever arrives on one port is copied to every other port, so every device on a hub hears every transmission and must take turns. Hubs are obsolete, but they teach the key idea: all the ports share **one collision domain**, so two senders at the same time ruin each other's frames.

A **modem** converts between digital data and the signal a line can carry, such as telephone, cable TV or fibre light. A **media converter** joins two different media types, for example copper Ethernet to fibre. None of these devices reads an address, which is why they sit at layer 1 and why they cannot keep traffic away from machines that do not need it.

- **Hub:** repeats bits out of every other port; one shared collision domain
- **Repeater:** regenerates a signal to extend distance
- **Modem:** converts digital data to the line's signal and back
- **Media converter:** copper to fibre, or fibre type to fibre type

<!-- flow: Sender:laptop|Hub:net|All ports:users -->
<!-- say: A device sends a signal into the hub. | The hub copies it to every other port. | Every attached device hears it, so only one can talk at a time. -->
<!-- ex: 1 -->
<!-- q: How many collision domains does a 4-port hub create? | domains = ___
print(domains) | 1 | All hub ports share one. -->

<!-- simple: A hub is a loudspeaker: whatever one person says, everybody hears, so only one can talk at a time. That shared space is a collision domain. Hubs and repeaters just copy bits. -->
<!-- deep: Repeaters regenerate signals and hubs are multi-port repeaters that copy every bit to every other port, so all ports share one collision domain. Modems and media converters also work at layer 1, converting between signal types. -->

### Layer 2: switches, MAC learning and domains
A **switch** reads the source MAC address of every frame and records which port it arrived on in its **MAC address table** (also called the CAM table). To forward a frame it looks up the destination MAC. If the address is in the table, the frame goes out of that one port only (**forwarding**). If it is unknown, or the frame is a broadcast, the switch sends it out of every port except the one it came from (**flooding**). Entries expire after a few minutes if the device stays silent.

This changes the domains. **Every switch port is its own collision domain**, so full-duplex links have no collisions at all. But a switch still passes broadcasts to all ports, so a whole switch (or a whole VLAN) is **one broadcast domain**. Only a router, or a VLAN boundary with routing, splits broadcast domains. A **bridge** is the older two-port ancestor of the switch; wireless **access points** bridge Wi-Fi clients to the wired LAN at the same layer.

- **Learn:** note the source MAC and the arrival port
- **Forward:** known destination goes out of one port
- **Flood:** unknown or broadcast goes out of every other port
- **Domains:** one collision domain per port, one broadcast domain per switch or VLAN

<!-- flow: Frame arrives:doc|Learn source:eye|Look up destination:db|Forward or flood:net -->
<!-- say: A frame arrives and the switch reads its addresses. | It records the source MAC against the incoming port. | It looks the destination up in the table. | Known means one port, unknown means flood. -->
<!-- ex: 2 -->
<!-- q: What does a switch do with a frame whose destination MAC is not in its table? | action = '___'   # forward or flood
print(action) | flood | It cannot know the right port yet. -->

<!-- simple: A switch is a post office clerk who learns which door each person lives behind by watching the return addresses. For an unknown address, the clerk asks everyone (flooding) until someone replies. -->
<!-- deep: A switch records each frame's source MAC against the arrival port in its MAC (CAM) table. It forwards known destinations to one port, floods unknown or broadcast destinations to all other ports, and never sends a frame back out its arrival port. Each switch port is its own collision domain, but all ports share one broadcast domain unless VLANs split it. -->

### Layer 3 and above: routers, firewalls, load balancers and proxies
A **router** connects different networks. It reads the destination IP address, looks it up in its routing table ([Routing and WAN](#routing-and-wan)) and sends the packet toward the next hop. Because routers do not pass broadcasts, each router interface is its own **broadcast domain** as well as its own collision domain. A **layer 3 switch** combines fast switching with routing between VLANs.

Above the router sit devices that read more of the message. A **firewall** allows or blocks traffic by address, port, connection state or application. A **load balancer** spreads requests across servers. A **proxy** makes requests on behalf of clients, and a **reverse proxy** does the same on behalf of servers. An **IDS** raises alerts about suspicious traffic and an **IPS** also blocks it. A **VPN concentrator** terminates encrypted tunnels. Placement matters: put a firewall at every trust boundary, and put an IDS where it can see the traffic it should judge.

- **Router:** joins networks, one broadcast domain per interface
- **Firewall:** allow or block by rule and state
- **Load balancer and reverse proxy:** share and shield servers
- **IDS and IPS:** detect and optionally block attacks

<!-- flow: Client:laptop|Firewall:shield|Router:gear|Server:server -->
<!-- say: Traffic starts at a client. | The firewall checks it against its rules. | The router chooses the next hop. | The server answers. -->
<!-- ex: 3 -->
<!-- q: Which device type splits broadcast domains? | device = '___'
print(device) | router | Switches pass broadcasts. -->

<!-- simple: A router is the gateway between streets, deciding the next hop by the destination address. Firewalls, load balancers and proxies sit higher and make decisions on ports and content too. -->
<!-- deep: Routers join networks and each router interface is its own broadcast domain, so routers stop broadcasts. Stateful firewalls track connections at layer 4. Load balancers spread requests over servers, and proxies make requests on a client's behalf, both often at layer 7. -->

### Twisted pair, connectors and Ethernet categories
**Twisted pair** is the cable you see in offices: four pairs of copper wires, each pair twisted so that outside interference (**EMI**) and leakage between pairs (**crosstalk**) mostly cancel. **UTP** is unshielded; **STP** (shielded) adds foil or braid for noisy places at the cost of price and flexibility. The plug is an **RJ45** (8P8C) connector. The pin order follows **T568A** or **T568B**; the important rule is to use the same standard at both ends for a **straight-through** cable. Today's interfaces detect the pairing automatically (**auto-MDI/MDI-X**), so the old crossover cable is rarely needed.

Categories describe quality. **Cat5e** supports gigabit Ethernet, **Cat6** supports 10 gigabit over short runs, **Cat6a** supports 10 gigabit to the full distance, and **Cat8** targets 25 and 40 gigabit in the data centre. The limit to remember is **100 metres** for a channel (90 metres of fixed cable plus patch cords). Beyond that, add a switch or switch to fibre. **PoE** sends power over the same cable to phones, cameras and access points.

- **Four pairs, twisted:** cancel interference and crosstalk
- **T568B pin order:** orange pair, green pair, blue pair, brown pair on pins 1 to 8
- **100 m limit:** per channel; longer needs a switch or fibre
- **PoE:** power plus data for access points and cameras

<!-- flow: PC:laptop|Patch cable:net|Wall port:box|Switch:server -->
<!-- say: The PC connects with a patch cable. | The cable runs to the wall port. | Fixed cabling reaches the switch. -->
<!-- ex: 4 -->
<!-- q: What is the maximum length of a copper Ethernet channel in metres? | limit_m = ___
print(limit_m) | 100 | A number you will see on every exam. -->

<!-- simple: Twisted pair cable twists each pair of wires so outside noise cancels itself out. Higher categories twist tighter and shield more, so they carry faster signals over the same 100 metres. -->
<!-- deep: Four twisted pairs reduce EMI and crosstalk. UTP is unshielded, STP or FTP adds shielding. Cat5e supports 1 Gbps to 100 m, Cat6 handles 10 Gbps over shorter runs and Cat6a keeps 10 Gbps to 100 m. The T568B pin order is white-orange, orange, white-green, blue, white-blue, green, white-brown, brown. -->

### Coaxial, fibre and transceivers
**Coaxial cable** has a centre conductor, insulation, a braided shield and an outer jacket. It is still used for cable-TV broadband and some video links, with F-type or BNC connectors. **Fibre optic** cable carries light instead of electricity, so it ignores EMI, can run much further and does not leak signals easily. **Multimode fibre (MMF)** has a wide core, uses cheap light sources and suits buildings and campuses, up to a few hundred metres at high speeds. **Single-mode fibre (SMF)** has a very thin core, uses lasers, and spans kilometres.

Fibre connectors include **LC** (small, the common one on switches), **SC** (square push-pull) and **ST** (round bayonet). Switches take hot-swappable **transceiver modules** (SFP, SFP+, QSFP) so one chassis can use copper or any fibre type per port. Ethernet standard names encode the answer: in **1000BASE-T**, 1000 is the speed in Mbps, BASE means baseband signalling and T means twisted pair; SX and SR mean short-range multimode, LX and LR mean long-range single-mode.

- **Coax:** cable broadband and video; centre conductor plus shield
- **Multimode fibre:** short runs, cheaper optics
- **Single-mode fibre:** long runs, laser optics
- **SFP family:** swappable transceivers choose the medium per port

<!-- flow: Switch SFP:server|Fibre:globe|Switch SFP:server -->
<!-- say: A transceiver turns electrical signals into light. | Light travels down the fibre, far past 100 metres. -->
<!-- ex: 5 -->
<!-- q: Which fibre type suits a 10 km link? | fibre = '___'   # single-mode or multimode
print(fibre) | single-mode | Thin core, laser source. -->

<!-- simple: Coax is a wire inside a shielded tube, now mostly cable TV. Fibre sends light through glass, so it goes much farther and faster and ignores electrical noise. Transceivers are the plug-in adapters that connect a switch port to the cable type. -->
<!-- deep: Coax has a centre conductor and braided shield. Multimode fibre has a wide core for short runs, single-mode has a narrow core for long distance. Transceivers (SFP and SFP+) match the port to the medium and wavelength, and both ends must match. -->

### Topologies and network types
A **topology** is a map of how a network is laid out. The **physical topology** is where cables and devices really are; the **logical topology** is how signals flow. They need not match: a wired star can behave logically like a bus. In a **bus** all devices share one cable (cheap, one break stops everyone). A **star** joins every device to a central switch (easy to manage and the standard for LANs, with the switch as a single point of failure). A **ring** passes traffic around a loop. A **full mesh** links every device to every other (very resilient, links grow as n(n-1)/2), while a **partial mesh** adds only the important extra links. **Hybrid** designs mix these.

Networks are also named by **reach**: **PAN** (personal, Bluetooth), **LAN** (a building), **WLAN** (wireless LAN), **MAN** (a city), **WAN** (between cities or countries), and **SAN** (storage). By **role**, a **client-server** network centralises resources on servers, while **peer-to-peer** lets every machine share its own. Campus designs use a **three-tier** layout (access, distribution, core) and data centres often use **spine-leaf**, where every leaf switch connects to every spine switch for predictable paths.

- **Physical vs logical:** cables versus signal path
- **Star:** the LAN standard; centre is a single point of failure
- **Mesh:** links = n(n-1)/2; resilient but expensive
- **Three-tier and spine-leaf:** campus and data-centre designs

<!-- flow: Bus:net|Star:server|Mesh:users|Spine-leaf:cloud -->
<!-- say: A bus shares one cable. | A star centralises on a switch. | A mesh multiplies links for resilience. -->
<!-- ex: 6 -->
<!-- q: How many links does a full mesh of 5 devices need? | n = 5
links = n * (n - 1) // ___
print(links) | 2 | Each link was counted twice. -->

<!-- simple: A topology is the shape of the network. A star hangs every device off one centre, which is cheap but the centre is a single point of failure. A full mesh joins every pair, which is tough but the link count explodes. -->
<!-- deep: Full mesh needs n(n-1)/2 links, so 8 devices need 28 and 32 need 496, while a star needs n. Physical topology is cabling, logical topology is how signals flow. LAN, WAN, MAN and PAN describe size, not shape. -->

### MAC addresses, ARP and the Ethernet frame
Every network interface has a **MAC address**: 48 bits written as six hex pairs such as `3c:22:fb:12:ab:cd`. The first three bytes are the **OUI**, which the IEEE assigns to a manufacturer. Two bits in the first byte carry meaning: the lowest bit set means **multicast** (the all-ones address `ff:ff:ff:ff:ff:ff` is **broadcast**), and the next bit set means the address is **locally administered**, as in virtual machines and privacy-randomised phones. MAC addresses only matter on one link; routers replace them at every hop.

IP needs to find the MAC of the next hop. **ARP** does this: the sender broadcasts 'who has 192.168.1.1?', the owner replies with its MAC, and the answer is cached for a short time (`ip neigh` on Linux). An **Ethernet frame** carries destination MAC, source MAC, a type field (0x0800 for IPv4, 0x86DD for IPv6, 0x0806 for ARP), a payload of 46 to 1500 bytes, and a 4-byte **FCS** (CRC) so the receiver can drop damaged frames. 1500 bytes is the usual **MTU**.

- **MAC:** 48 bits, OUI plus device part; broadcast is all ones
- **ARP:** broadcast question, unicast answer, short-lived cache
- **Frame:** dst MAC, src MAC, type, payload 46 to 1500 bytes, FCS
- **MTU 1500:** largest payload per frame by default

<!-- flow: Ask who has:users|Owner replies:laptop|Cache stores:db -->
<!-- say: The sender broadcasts an ARP request. | The owner replies with its MAC address. | The sender caches the answer for later frames. -->
<!-- ex: 7,8 -->
<!-- q: What destination MAC means broadcast? | broadcast = '___:ff:ff:ff:ff:ff'
print(broadcast) | ff | All 48 bits are 1. -->

<!-- simple: A MAC address is a name stamped on the network card. The Ethernet frame is the envelope with that name on it, and ARP is the question 'who has this IP address?' that discovers the name. -->
<!-- deep: A MAC is 48 bits. The first three bytes are the OUI (manufacturer). The least significant bit of the first byte marks multicast and the next bit marks locally administered. An Ethernet header holds destination MAC, source MAC and a 2-byte EtherType (0x0800 for IPv4). ARP broadcasts a request and receives a unicast reply. -->

## Commands and examples
### Follow one packet across three devices
A frame is rebuilt at every router hop. This program sends a packet through two routers and prints what stays the same (IP addresses) and what changes (MAC addresses, TTL).
```python
packet = {"src_ip": "10.0.1.10", "dst_ip": "10.0.3.20", "ttl": 64}
hops = [  # (device, incoming MAC pair, outgoing MAC pair)
    ("host A -> router R1", ("aa:aa:aa:00:00:0a", "aa:aa:aa:00:01:01")),
    ("router R1 -> router R2", ("aa:aa:aa:00:01:02", "aa:aa:aa:00:02:01")),
    ("router R2 -> host B", ("aa:aa:aa:00:02:02", "aa:aa:aa:00:00:0b")),
]
for i, (name, (src_mac, dst_mac)) in enumerate(hops):
    if i > 0:
        packet["ttl"] -= 1           # every router lowers the TTL by one
    print(f"{name:24s} src_mac={src_mac} dst_mac={dst_mac} ip {packet['src_ip']}->{packet['dst_ip']} ttl={packet['ttl']}")
print("IP addresses never changed; MAC addresses changed on every link; TTL dropped by", 2)
```
Expected: three lines with different MAC pairs, the same IP pair, and TTL 64, 63, 62.

**Predict first.** After the packet crosses two routers, which values stay the same and which change? <details><summary>Check your prediction</summary>The IP addresses stay the same, the MAC addresses change on every link, and the TTL falls from 64 to 62. I ran this program and it printed exactly that, ending with 'TTL dropped by 2'.</details>

**Trace it.**
1. Host A sends to its router's MAC.
2. Router R1 rewrites the MAC pair and lowers the TTL.
3. Router R2 does the same.
4. Host B receives the packet with the original IPs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
ttl = 64
for hop in routers:
    ttl -= ___
    src_mac, dst_mac = new_macs(hop)
```
<details><summary>Check the blanks</summary><code>1</code></details>

### Count collision and broadcast domains
Give the program a list of devices and links. It applies the layer rules from this module: a hub merges its links into one collision domain, a switch splits collision domains per port, and only a router splits broadcast domains.
```python
def domains(devices, links):
    """devices: {name: kind}, kind in host/hub/switch/router. links: list of (a, b)."""
    parent = {}
    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    def union(a, b): parent[find(a)] = find(b)
    # collision domain: each link is its own domain, except hubs merge all links they touch
    link_ids = list(range(len(links)))
    for i in link_ids: find(("L", i))
    for name, kind in devices.items():
        if kind == "hub":
            touching = [i for i, (a, b) in enumerate(links) if name in (a, b)]
            for i in touching[1:]: union(("L", touching[0]), ("L", i))
    collision = len({find(("L", i)) for i in link_ids})
    # broadcast domain: hosts, hubs and switches connect; routers cut
    parent.clear()
    for name in devices: find(name)
    for a, b in links:
        if devices[a] != "router" and devices[b] != "router": union(a, b)
    # each router interface joins the domain of its neighbour but not across the router
    broadcast = len({find(n) for n, k in devices.items() if k != "router"})
    return collision, broadcast

devices = {"pc1": "host", "pc2": "host", "pc3": "host", "sw1": "switch", "pc4": "host", "hub1": "hub", "pc5": "host", "r1": "router"}
links = [("pc1", "sw1"), ("pc2", "sw1"), ("pc3", "sw1"), ("sw1", "r1"), ("r1", "hub1"), ("hub1", "pc4"), ("hub1", "pc5")]
c, b = domains(devices, links)
print("collision domains:", c, "| broadcast domains:", b)
```
Expected: 5 collision domains (four switch-side links plus the single shared hub segment of three links) and 2 broadcast domains (the switch side and the hub side of the router). Check it by hand against the layer rules.

**Predict first.** How many collision and broadcast domains does the sample network have? <details><summary>Check your prediction</summary>5 collision domains and 2 broadcast domains, as printed when I ran it. The switch splits collision domains per port and only the router splits broadcast domains.</details>

**Trace it.**
1. A hub merges its links into one collision domain.
2. A switch gives each port its own.
3. A router separates broadcast domains.
4. Count each kind.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
collision = hubs_as_one + ___ * switch_ports
broadcast = 1 + number_of_ ___
```
<details><summary>Check the blanks</summary><code>1</code>, <code>routers</code></details>

### A learning switch in 40 lines
A small switch that learns source addresses, forwards known destinations and floods unknown ones.
```python
class Switch:
    def __init__(self, ports): self.ports, self.table = ports, {}
    def receive(self, in_port, src, dst):
        self.table[src] = in_port                      # learn
        if dst == "ff:ff:ff:ff:ff:ff" or dst not in self.table:
            out = [p for p in range(self.ports) if p != in_port]   # flood
            return "flood", out
        out_port = self.table[dst]
        return ("filter", []) if out_port == in_port else ("forward", [out_port])

sw = Switch(4)
A, B, C = "aa:00:00:00:00:01", "aa:00:00:00:00:02", "aa:00:00:00:00:03"
steps = [(0, A, B), (1, B, A), (0, A, B), (2, C, "ff:ff:ff:ff:ff:ff"), (1, B, C)]
for port, s, d in steps:
    action, out = sw.receive(port, s, d)
    print(f"port {port} {s[-2:]}->{d[-2:]}: {action:7s} out={out}")
print("table:", {k[-2:]: v for k, v in sw.table.items()})
```
Expected: the first A to B frame floods, the reply B to A is forwarded to port 0 (A was learned), the second A to B is forwarded to port 1, the broadcast from C floods, and the last frame, B to C, is forwarded to port 2 because C was learned from that broadcast.

**Predict first.** What does the switch do with the very first frame, and why? <details><summary>Check your prediction</summary>It floods it out of ports 1, 2 and 3, because it has not learned where host 02 is. Once 02 replies, the switch learns it and later frames are forwarded to one port. I ran it: the final table was 01 on port 0, 02 on port 1 and 03 on port 2.</details>

**Trace it.**
1. Learn the source MAC and port.
2. Look up the destination.
3. Forward if known.
4. Flood if unknown or broadcast.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
self.table[src] = in_port
out = [self.table[dst]] if dst in self.table else [p for p in self.ports if p != ___]
```
<details><summary>Check the blanks</summary><code>in_port</code></details>

### Read your own layer 1 to 3 facts on Ubuntu
Link state and speed, MAC addresses, the ARP cache and the routing table, each one layer up.
```bash
ip -br link                      # layer 1 and 2: interface names, state and MAC addresses
sudo ethtool eth0 | head -20     # speed, duplex and link detected (replace eth0 with your interface)
ip neigh                         # layer 2 to 3: the ARP cache, IP to MAC
ip -br addr                      # layer 3: the IP addresses
ip route                         # layer 3: where packets go next
```
Not run here: interface names and output differ on every machine. Run it on your own Ubuntu laptop and label each output with its layer.

**Predict first.** Which of these commands shows layer 2 and which shows layer 3 information? <details><summary>Check your prediction</summary><code>ip -br link</code> shows interface state and MAC addresses (layers 1 and 2), the ARP cache shows IP-to-MAC mappings, and the routing table is layer 3. Not run here: this workspace has no real interfaces.</details>

**Trace it.**
1. Read link state and MACs.
2. Read the link speed.
3. Read the ARP cache.
4. Read the routing table.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ip -br ___
ip ___
ip route
```
<details><summary>Check the blanks</summary><code>link</code>, <code>neigh</code></details>

### Wire map checker for T568B
A cable tester shows which pin connects to which. This program checks a measured wire map against a straight-through T568B cable and finds swapped pairs.
```python
T568B = ["white-orange", "orange", "white-green", "blue", "white-blue", "green", "white-brown", "brown"]

def check(map_far_end):
    """map_far_end[i] = pin number (1 to 8) on the far end that pin i+1 reaches."""
    problems = []
    for i, far in enumerate(map_far_end, start=1):
        if far != i:
            problems.append(f"pin {i} ({T568B[i-1]}) arrives on pin {far}")
    if not problems: return "straight-through OK"
    if map_far_end == [3, 6, 1, 4, 5, 2, 7, 8]: return "crossover (pairs 1-2 and 3-6 swapped)"
    return "FAULT: " + "; ".join(problems)

print(check([1, 2, 3, 4, 5, 6, 7, 8]))
print(check([3, 6, 1, 4, 5, 2, 7, 8]))
print(check([1, 2, 3, 4, 5, 6, 8, 7]))
```
Expected: straight-through OK, then crossover, then a fault listing pins 7 and 8 swapped.

**Predict first.** Which result do you expect when pairs 1-2 and 3-6 are swapped? <details><summary>Check your prediction</summary>It reports a crossover cable. The straight-through cable passes OK and a swapped pin 7 and 8 is reported as a fault. I ran all three cases and these were the printed results.</details>

**Trace it.**
1. Compare each pin to the T568B list.
2. If all match, straight-through.
3. If pairs 1-2 and 3-6 swap, crossover.
4. Otherwise report the first fault.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if measured == T568B:
    return "straight-through OK"
```
<details><summary>Check the blanks</summary>(just the equality test)</details>

### Pick a medium for a distance and a speed
A simple chooser built from the usual limits (typical figures; real products vary, so always check the datasheet).
```python
MEDIA = [  # (name, speed_gbps, max_metres)
    ("Cat5e copper", 1, 100), ("Cat6a copper", 10, 100),
    ("Multimode fibre (1000BASE-SX)", 1, 550), ("Multimode fibre (10GBASE-SR, OM3)", 10, 300),
    ("Single-mode fibre (10GBASE-LR)", 10, 10_000), ("Single-mode fibre (1000BASE-LX)", 1, 5_000),
]
def choose(speed_gbps, metres):
    return [n for n, s, m in MEDIA if s >= speed_gbps and m >= metres]

for need in [(1, 80), (10, 80), (10, 250), (10, 5000)]:
    print(f"{need[0]} Gbps over {need[1]} m ->", choose(*need) or "no listed medium")
```
Expected: copper works up to 100 m, multimode takes over to a few hundred metres, and anything past that needs single-mode fibre.

**Predict first.** Which options remain for 10 Gbps over 250 m, and why not copper? <details><summary>Check your prediction</summary>Only multimode 10GBASE-SR (OM3) and single-mode 10GBASE-LR, because Cat6a copper stops at 100 m. I ran it and it printed those two.</details>

**Trace it.**
1. List each medium with speed and range.
2. Keep those with enough speed.
3. Keep those with enough range.
4. Print the survivors.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
ok = [n for n, s, m in MEDIA if s >= speed and m >= ___]
```
<details><summary>Check the blanks</summary><code>metres</code></details>

### Full mesh versus star: counting links
How the cost of a topology grows with the number of devices, and what happens when the centre of a star fails.
```python
def links(topology, n):
    return {"bus": 1, "ring": n, "star": n, "full mesh": n * (n - 1) // 2}[topology]

print("devices | star | ring | full mesh")
for n in (4, 8, 16, 32):
    print(f"{n:7d} | {links('star', n):4d} | {links('ring', n):4d} | {links('full mesh', n):9d}")

def reachable_pairs_after_centre_fails(topology, n):
    # pairs of devices that can still talk after the central switch (star) or one cable (mesh) fails
    return {"star": 0, "full mesh": n * (n - 1) // 2}[topology]
print("star of 8: pairs that can still talk after the switch fails:", reachable_pairs_after_centre_fails("star", 8))
print("full mesh of 8 after one cable fails: nearly all", reachable_pairs_after_centre_fails("full mesh", 8), "pairs still have a path")
```
Expected: the mesh row at 32 devices shows 496 links against 32 for a star, which is why only partial meshes are built in practice.

**Predict first.** How many links does a full mesh of 16 devices need, and what happens to an 8-device star when the switch fails? <details><summary>Check your prediction</summary>120 links for 16 devices (16 times 15 divided by 2). When the central switch fails in a star of 8, no pair can talk (0 pairs). I ran it and it printed the table.</details>

**Trace it.**
1. Star and ring need n links.
2. Full mesh needs n(n-1)/2.
3. Compare for 4, 8, 16, 32.
4. Think about the single point of failure.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
mesh = n * (n - ___) // 2
```
<details><summary>Check the blanks</summary><code>1</code></details>

### Parse a MAC address and build an Ethernet frame
Read the flag bits of a MAC address, then pack and unpack a real Ethernet header with the struct module.
```python
import struct

def parse_mac(mac):
    b = bytes(int(x, 16) for x in mac.split(":"))
    return {"oui": ":".join(f"{x:02x}" for x in b[:3]),
            "multicast": bool(b[0] & 1), "locally_administered": bool(b[0] & 2),
            "broadcast": b == b"\xff" * 6}

for m in ["3c:22:fb:12:ab:cd", "01:00:5e:00:00:fb", "02:42:ac:11:00:02", "ff:ff:ff:ff:ff:ff"]:
    print(m, parse_mac(m))

def mac_bytes(mac): return bytes(int(x, 16) for x in mac.split(":"))
payload = b"hello ethernet".ljust(46, b"\x00")          # minimum payload is 46 bytes
frame = mac_bytes("ff:ff:ff:ff:ff:ff") + mac_bytes("3c:22:fb:12:ab:cd") + struct.pack("!H", 0x0800) + payload
dst, src, etype = struct.unpack("!6s6sH", frame[:14])
print("frame length without FCS:", len(frame), "| type:", hex(etype), "| dst:", dst.hex(":"))
```
Expected: the first MAC is a normal manufacturer address, the second is multicast, the third (a Docker-style address) is locally administered, the fourth is broadcast, and the frame is 14 + 46 = 60 bytes.

**Predict first.** Which MAC address is the broadcast address, and what do its flags show? <details><summary>Check your prediction</summary><code>ff:ff:ff:ff:ff:ff</code>, where multicast, locally administered and broadcast are all true. The Docker-style <code>02:42:...</code> address is locally administered. The built frame is 60 bytes without the FCS with type 0x800.</details>

**Trace it.**
1. Convert the text to bytes.
2. Read the first byte's two low bits.
3. Pack destination, source and EtherType.
4. Pad to the minimum size.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
multicast = bool(b[0] & 0x___)
local = bool(b[0] & 0x___)
```
<details><summary>Check the blanks</summary><code>01</code>, <code>02</code></details>

### Watch ARP on your machine
Make your computer ask for a neighbour's MAC address and read the request and reply as they cross the wire.
```bash
ip neigh show                          # the current ARP cache
sudo ip neigh flush all                # empty it (safe on a normal desktop)
sudo tcpdump -n -i any arp &           # start capturing ARP in the background
ping -c 1 192.168.1.1                  # use your own gateway's address
sleep 1; sudo pkill tcpdump            # stop the capture
ip neigh show                          # the gateway is back with its MAC
```
Not run here: it needs a real LAN and root. Expect one 'who-has' broadcast and one 'is-at' reply in the capture.

**Predict first.** What do you expect after flushing the ARP cache and pinging a neighbour? <details><summary>Check your prediction</summary>A new ARP request (who has IP) as a broadcast followed by a unicast reply, and a new cache entry. Not run here: it needs a real network and root.</details>

**Trace it.**
1. Show the current cache.
2. Flush it.
3. Start a capture for ARP.
4. Ping a neighbour and read request and reply.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ip neigh ___
sudo tcpdump -ni any ___
```
<details><summary>Check the blanks</summary><code>flush</code>, <code>arp</code></details>

## Try it
### Lab 1: Draw and label your own network
Goal: practise placing devices on the layer map.
1. Sketch your home or lab network: modem, router, switch or access point, three devices.
2. Next to each device write its layer and what it reads (MAC, IP or ports).
3. Count collision and broadcast domains and mark them with two colours.

**Verify:** a colleague can follow the picture and agree with your counts; a router or VLAN boundary separates every broadcast domain.

### Lab 2: Learn like a switch
Goal: watch MAC learning happen.
1. Run the learning-switch example and add two more hosts and a second broadcast.
2. Print the table after each step.
3. Add an ageing rule that removes entries after N steps without traffic.

**Verify:** an entry disappears after its ageing time, and the next frame to that address floods again.

### Lab 3: Cable and medium decisions
Goal: choose media from requirements.
1. List five links: desk to switch (30 m), floor to floor (180 m), building to building (400 m), campus to ISP (6 km), camera at 120 m.
2. Use the medium chooser and the 100 m rule to pick copper or fibre for each.
3. Note where PoE or a switch in the middle fixes a distance problem.

**Verify:** every link has a medium and a reason; the 120 m camera is solved with a mid-span switch or fibre, not a longer cable.

### Lab 4: Trace a frame on a real LAN
Goal: see MACs change at the gateway.
1. Capture with tcpdump -e while you load a website.
2. Find the frame to the gateway's MAC with the website's IP inside.
3. Compare the destination MAC with the server's MAC (you will not find it).

**Verify:** the destination MAC is always the gateway's, never the server's, while the destination IP is the server's.

## Common mistakes
- **Treating a switch like a router** — a switch passes broadcasts, so one flat switched network is still one broadcast domain → split with VLANs and route between them.
- **Assuming a hub and a switch are the same** — a hub makes one collision domain, a switch gives each port its own → replace hubs everywhere.
- **Running copper past 100 m** — errors and slow links appear with no clear fault → add a switch or use fibre.
- **Mixing T568A at one end and T568B at the other by accident** — that makes a crossover that may fail on old devices → use one standard everywhere.
- **Using single-mode transceivers on multimode fibre (or the reverse)** — links run badly or not at all → match the module to the fibre type and distance.
- **Thinking the MAC address crosses routers** — it changes on every link → debug layer 2 on each segment separately.
- **Ignoring duplex mismatches** — one side full and one side half causes late collisions and slow transfers → use auto-negotiation on both ends.
- **Forgetting the switch is a single point of failure in a star** — one device failure drops the whole LAN → plan redundant links ([Switching and VLANs](#switching-vlans-wireless)).

## Security notes
- **Unused switch ports are open doors** — disable them or put them in an unused VLAN, and turn on port security ([Switching and VLANs](#switching-vlans-wireless)).
- **Cables and patch panels are physical attack surfaces** — lock wiring closets and label them without revealing sensitive device names.
- **A hub lets every device hear everyone's frames** — that makes eavesdropping trivial, which is another reason hubs are gone.
- **MAC addresses are not a security control** — they are easy to change or spoof, so never rely on a MAC filter as your only protection.
- **ARP has no authentication** — any host can claim another's address (ARP spoofing); use dynamic ARP inspection and encrypted protocols ([Switching and VLANs](#switching-vlans-wireless)).
- **Run capture tools only on networks you own or are allowed to test** — packet captures may include other people's data.

## Interview questions
**Q:** What is the difference between a hub, a switch and a router?
**A:** A hub repeats bits to all ports at layer 1 and makes one shared collision domain. A switch reads MAC addresses at layer 2, learns where devices are and forwards frames only to the right port, so each port is its own collision domain. A router reads IP addresses at layer 3, connects different networks and does not pass broadcasts.

**Q:** How many collision and broadcast domains does a 24-port switch have?
**A:** Twenty-four collision domains, one per port. One broadcast domain unless VLANs are configured. VLANs split it into several broadcast domains, and a router (or layer 3 switch) is then needed to move traffic between them.

**Q:** Why does the MAC address change at every router but the IP address does not?
**A:** A MAC address names an interface on one link, so each hop needs the source and destination of that link. The IP address names the end systems, so it stays the same across the path (unless NAT rewrites it). The router strips the old frame and builds a new one for the next link.

**Q:** When would you pick fibre over copper?
**A:** For distances over about 100 metres, for very high speeds over long runs, between buildings (no electrical grounding problems), in electrically noisy places, and where security matters, since fibre is harder to tap and does not radiate. Copper is cheaper and can carry PoE for short in-building runs.

**Q:** Explain ARP in two sentences.
**A:** ARP maps an IPv4 address on the local network to a MAC address. The sender broadcasts a request, the owner of the IP replies with its MAC, and the sender caches the answer so it can build frames.

## Quiz
### Which device creates one collision domain per port?
- [ ] Hub
- [ ] Repeater
- [x] Switch
- [ ] Media converter
> Each switch port is its own collision domain; hubs and repeaters share one.

### Which device splits a network into separate broadcast domains by default?
- [ ] Switch
- [x] Router
- [ ] Hub
- [ ] Access point
> Routers do not forward broadcasts. A switch needs VLANs to do it.

### A frame crosses two routers. What stays the same from source to destination (no NAT)?
- [ ] Source MAC
- [ ] Destination MAC
- [x] Source and destination IP addresses
- [ ] TTL value
> IP addresses are end to end. MACs change at every link and the TTL drops at every router.

### What is the maximum length of a copper Ethernet channel?
- [ ] 55 metres
- [x] 100 metres
- [ ] 300 metres
- [ ] 1 kilometre
> Twisted-pair Ethernet is limited to 100 metres per channel.

### Which cable suits a 6 km link between two sites?
- [ ] Cat6a UTP
- [ ] Coaxial
- [ ] Multimode fibre
- [x] Single-mode fibre
> Single-mode fibre with laser optics reaches kilometres.

### What does a switch do with a frame whose destination MAC is unknown?
- [ ] Drops it
- [x] Floods it out of all other ports
- [ ] Sends it to the router
- [ ] Returns it to the sender
> Unknown unicast is flooded until the destination replies and is learned.

### How many links does a full mesh of 10 nodes need?
- [ ] 10
- [ ] 20
- [x] 45
- [ ] 90
> n(n-1)/2 = 10 x 9 / 2 = 45.

### What does the all-ones MAC address ff:ff:ff:ff:ff:ff mean?
- [ ] A loopback address
- [ ] The default gateway
- [x] Broadcast to every device on the link
- [ ] An unused address
> It is the Ethernet broadcast address.

### Which protocol finds the MAC address for a known IPv4 address on the local network?
- [ ] DNS
- [ ] DHCP
- [x] ARP
- [ ] ICMP
> ARP maps IPv4 addresses to MAC addresses on a link.

### In 1000BASE-T, what does the T stand for?
- [ ] Token
- [x] Twisted pair
- [ ] Transceiver
- [ ] Terabit
> 1000 Mbps, baseband signalling, twisted pair.

### Recall (Networking Essentials): what does a MAC address identify?
- [ ] A website
- [x] A network interface
- [ ] A user
- [ ] A router's routing table
> A MAC address names a network interface on the local link.

### Recall (Network Troubleshooting): which command shows neighbours learned by ARP?
- [ ] ip route
- [ ] ss -tlnp
- [x] ip neigh
- [ ] dig
> <code>ip neigh</code> shows the ARP cache.

### Recall (earlier in this module): which devices stop broadcasts?
- [ ] Hubs
- [ ] Repeaters
- [ ] Switches without VLANs
- [x] Routers
> Each router interface is its own broadcast domain.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Layer map | L1 hub, repeater, modem; L2 switch, bridge, AP; L3 router; L4 to L7 firewall, load balancer, proxy |
| Domains | Collision: one per switch port, one per hub. Broadcast: one per switch or VLAN, cut by routers |
| Switch behaviour | Learn source, forward known, flood unknown and broadcast, age out entries |
| Copper | UTP four pairs, RJ45, T568B, 100 m limit, Cat5e 1 G, Cat6a 10 G, PoE for power |
| Fibre | Multimode short and cheap, single-mode long; LC, SC, ST; SFP modules |
| Topologies | Bus, star, ring, mesh (n(n-1)/2), hybrid; physical versus logical |
| Frame | Dst MAC, src MAC, type (0x0800 IPv4), payload 46 to 1500, FCS |
| ARP | Broadcast who-has, unicast is-at, cache with ip neigh |

## Go deeper
- freeCodeCamp, Computer Networking Course: Network Engineering (CompTIA Network+ exam prep), a free video course: https://www.youtube.com/watch?v=qiQR5rTSshw
- RFC 826, An Ethernet Address Resolution Protocol: https://www.rfc-editor.org/rfc/rfc826
- IEEE 802.3 (Ethernet) and the IEEE OUI registry, to look up who owns a MAC prefix: https://standards.ieee.org/products-programs/regauth/
- CompTIA Network+ exam objectives (a free PDF from CompTIA) for the official topic list
- [Networking Essentials](#networking), [Network Troubleshooting](#network-troubleshooting) and [Switching and VLANs](#switching-vlans-wireless) in this hub.
