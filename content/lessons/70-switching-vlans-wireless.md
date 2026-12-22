---
id: switching-vlans-wireless
title: "Switching, VLANs, Spanning Tree and Wireless"
group: Network Engineering
order: 70
level: intermediate
time: 14h
summary: How switched LANs are built and kept safe: forwarding and MAC tables, VLANs and 802.1Q trunks, inter-VLAN routing, spanning tree, link aggregation, layer 2 attacks and defences, and Wi-Fi standards, channels, security and design, with simulators you can run
clear: true
---

## Overview
A modern LAN is almost entirely switches and access points. Getting it right means more than plugging cables into a box: you decide which devices share a broadcast domain, how a trunk carries many networks over one cable, how redundant links avoid forwarding loops, and how to stop a stranger who plugs in or associates from seeing traffic that is not theirs.

This module covers wired switching first (forwarding, VLANs, trunks, spanning tree, link aggregation, layer 2 security) and then wireless (standards, bands, channels, signal strength, security and design). The examples are small programs: a VLAN-aware switch, an 802.1Q tag builder, a spanning-tree election, a link-aggregation hash, a port-security guard, a channel planner and a signal-loss calculator.

It assumes the layer map and the learning-switch idea from [Network Devices and Ethernet](#network-devices-media). Configuration is shown in vendor-neutral terms plus Linux commands you can try on your own machine; real switch syntax differs by vendor, so read your device's manual for exact commands.

After this lesson you will be able to: explain how a switch builds and uses its MAC table; design VLANs and a trunk and say where inter-VLAN routing happens; explain why spanning tree is needed and how a root bridge is elected; describe link aggregation and its limits; list the main layer 2 attacks with their defences; and choose Wi-Fi bands, channels and security settings for a small site.

**You will be able to:**
- Explain VLANs, trunks and 802.1Q tags, and why inter-VLAN traffic needs a router.
- Say how spanning tree elects a root and blocks one end of a loop.
- Describe link aggregation, port security and the common layer 2 attacks.
- Plan Wi-Fi channels and VLAN subnets, and pick a sensible wireless security setting.

**Before you start:** You know how a switch learns MAC addresses ([Network Devices and Media](#network-devices-media)) and what a subnet is.

## Why it matters
**Before:** one flat network serves the whole office. A guest's laptop, the finance PC and the security cameras share a broadcast domain. Someone plugs a spare cable between two wall ports and the whole building slows to a crawl in a broadcast storm. The Wi-Fi password is on a sticky note and every phone in the car park can join.

**After:** staff, guests and cameras sit in separate VLANs, carried on trunks and routed through a firewall. Spanning tree breaks the accidental loop in seconds and a BPDU guard shuts the offending port. Guests join a separate SSID that can reach only the internet, and the staff network uses per-user authentication.

**Real-world example:** a school in Kaduna moves from one flat network to four VLANs (staff, students, labs, cameras). The weekly 'internet is slow' complaint ends once the camera uploads and student downloads stop sharing one broadcast and one uplink, and a loop made by a student with a patch cable is isolated to a single port instead of the whole building.

## Diagram
```mermaid
flowchart TB
    R[Router or layer 3 switch<br/>inter-VLAN routing] --- T{{Trunk: 802.1Q<br/>VLANs 10, 20, 30}}
    T --- S1[Access switch 1]
    T --- S2[Access switch 2]
    S1 --- V10[VLAN 10 staff]
    S1 --- V20[VLAN 20 guests]
    S2 --- V30[VLAN 30 cameras]
    S2 --- AP[Access point<br/>SSIDs mapped to VLANs]
```
VLANs make logical LANs on shared hardware. A trunk carries them tagged between switches. Only the router or layer 3 switch moves traffic between VLANs, which is where you apply firewall rules.

## Core concepts
### Switch forwarding in practice
You met MAC learning in [Network Devices and Ethernet](#network-devices-media). In practice three more ideas matter. First, **forwarding mode**: a **store-and-forward** switch receives the whole frame, checks the FCS and only then forwards it, so damaged frames stop at the first switch. A **cut-through** switch starts sending after reading the destination address, which lowers latency but passes damaged frames along. Second, **duplex and speed**: modern ports **auto-negotiate**, and a one-sided manual setting causes a **duplex mismatch**, seen as late collisions, errors and slow transfers. Third, **table limits and ageing**: the MAC table holds a fixed number of entries and forgets idle ones (often after five minutes), so a flood of fake addresses can overflow it.

A switch forwards three kinds of destination differently. **Unicast** goes to one port if known. **Broadcast** goes to every port in the VLAN. **Multicast** is flooded by default, unless the switch uses **IGMP snooping** to send it only to ports whose hosts joined the group.

- **Store-and-forward vs cut-through:** safety versus latency
- **Auto-negotiation:** set both ends to auto, or both ends to the same fixed values
- **MAC table:** limited size, entries age out
- **IGMP snooping:** keeps multicast off ports that did not ask

<!-- flow: Frame in:doc|Check FCS:eye|Table lookup:db|Send out:net -->
<!-- say: A frame arrives at the switch. | The switch checks that it is intact. | It looks up the destination in the MAC table. | It sends the frame out of the right port or ports. -->
<!-- ex: 0 -->
<!-- q: What setting should both ends of a link normally use for speed and duplex? | setting = '___'
print(setting) | auto | Mismatches cause late collisions. -->

<!-- simple: A switch can pass a frame along after seeing only the address, or wait until it has the whole frame and checks it. Waiting is slightly slower but stops damaged frames spreading. -->
<!-- deep: Store-and-forward receives the whole frame and checks the FCS before forwarding, which is the normal mode. Cut-through starts forwarding after reading the destination MAC for lower latency, but it can pass on bad frames. MAC tables age out entries and have a size limit. -->

### VLANs: many logical LANs on one switch
A **VLAN** (virtual LAN) is a broadcast domain defined in software. Ports in VLAN 10 never exchange frames with ports in VLAN 20 at layer 2, even on the same switch, and broadcasts stay inside their VLAN. That gives you **segmentation** (staff and guests apart), **smaller broadcast domains** (less noise) and **easier policy** (rules per network).

The usual rule is **one VLAN, one IP subnet**: VLAN 10 uses 10.0.10.0/24, VLAN 20 uses 10.0.20.0/24. An **access port** belongs to one VLAN and sends and receives untagged frames, which is what a PC expects. VLAN IDs run from 1 to 4094; VLAN 1 is the default on many switches and is best left unused for real traffic. A **voice VLAN** lets one port carry a phone's tagged traffic and a PC's untagged traffic.

- **VLAN = broadcast domain:** isolated at layer 2
- **One VLAN, one subnet:** a simple, predictable rule
- **Access port:** one VLAN, untagged
- **IDs 1 to 4094:** keep user traffic off the default VLAN

<!-- flow: PC in VLAN 10:laptop|Switch:server|PC in VLAN 20:laptop -->
<!-- say: A PC in VLAN 10 sends a broadcast. | The switch delivers it only to VLAN 10 ports. | VLAN 20 never hears it. -->
<!-- ex: 0 -->
<!-- q: What does one VLAN normally map to? | mapping = 'one ___'
print(mapping) | subnet | Each VLAN has its own IP range. -->

<!-- simple: A VLAN is like colour-coding the ports of one switch so red ports only talk to red ports. One physical box behaves like several separate small switches. -->
<!-- deep: A VLAN is a broadcast domain defined in software. Ports in different VLANs never exchange frames at layer 2, even on the same switch. VLANs separate staff, guests and cameras for security and to shrink broadcast domains. Each VLAN normally gets its own subnet. -->

### Trunks, 802.1Q tags and inter-VLAN routing
A **trunk** link carries several VLANs between switches (or to a router or AP) over one cable by inserting a 4-byte **802.1Q tag** into the Ethernet frame. The tag holds a TPID (0x8100), a 3-bit priority (PCP), a drop-eligible bit and a 12-bit **VLAN ID**. One VLAN, the **native VLAN**, can be sent untagged; both ends must agree on it, and a mismatch leaks traffic between VLANs, so set it to an unused VLAN and limit the trunk's **allowed VLAN list**.

VLANs cannot talk to each other at layer 2. Traffic between them must be **routed**: by a router with a sub-interface per VLAN (**router on a stick**), or by a **layer 3 switch** with a virtual interface per VLAN (**SVI**), each acting as that VLAN's default gateway. Routing is also the place to apply firewall rules between networks.

- **Trunk:** tagged frames for many VLANs on one link
- **Tag:** TPID 0x8100 + priority + 12-bit VLAN ID
- **Native VLAN:** the untagged one; match both ends and make it unused
- **Inter-VLAN routing:** router sub-interfaces or layer 3 switch SVIs

<!-- flow: Access port:laptop|Trunk with tags:net|Router or SVI:gear|Other VLAN:laptop -->
<!-- say: A frame enters on an access port. | The trunk adds a VLAN tag. | The router or SVI routes between VLANs. | The frame leaves into the other VLAN. -->
<!-- ex: 1,0 -->
<!-- q: How many bits long is the VLAN ID field in an 802.1Q tag? | bits = ___
print(bits, 'bits ->', 2 ** bits, 'values') | 12 | 2^12 = 4096. -->

<!-- simple: A trunk is one cable carrying several colours at once, so each frame gets a small coloured sticker (the tag) saying which VLAN it belongs to. Moving between colours needs a router. -->
<!-- deep: An 802.1Q tag adds 4 bytes after the source MAC: TPID 0x8100, a priority field, a drop-eligible bit and a 12-bit VLAN ID. Access ports send untagged frames in one VLAN. Trunks carry tagged frames. Traffic between VLANs must be routed, by a router on a stick or a layer 3 switch with SVIs. -->

### Spanning Tree: loops, the root bridge and RSTP
Redundant links protect against a failed cable, but at layer 2 they create **loops**. Ethernet frames have no TTL, so a broadcast circles forever, copies multiply and the network dies in a **broadcast storm**, and MAC tables flap as the same address appears on different ports. **Spanning Tree Protocol (STP, 802.1D)** fixes this by logically blocking redundant ports so the topology becomes a loop-free tree, and unblocking them if a link fails.

Switches exchange **BPDUs** and **elect a root bridge**: the lowest **bridge ID** (priority, then MAC address) wins. Every other switch picks its **root port** (lowest total path cost to the root, where faster links cost less), each segment gets one **designated port**, and the rest are **blocked**. Classic STP takes up to 50 seconds to converge; **RSTP (802.1w)** does it in a second or two and is the default today. Set the priority yourself so the root is a core switch, use **PortFast** on edge ports for instant start, and **BPDU guard** so a stray switch on an edge port is shut down.

- **Loop without TTL:** a broadcast storm
- **Root bridge:** lowest priority then lowest MAC
- **Roles:** root port, designated port, blocked port
- **Safeguards:** RSTP, PortFast and BPDU guard on edge ports

<!-- flow: Elect root:users|Pick root ports:gear|Block extra link:lock|Loop-free tree:check -->
<!-- say: Switches exchange BPDUs and elect a root. | Each switch finds its best path to the root. | Redundant ports are blocked. | The topology is a loop-free tree. -->
<!-- ex: 2 -->
<!-- q: Which switch becomes the root bridge? | rule = 'lowest bridge ___'
print(rule) | ID/id | Priority first, then MAC. -->

<!-- simple: Spare cables are good, but loops make frames circle forever. Spanning tree picks a boss switch (the root) and then shuts exactly enough ends of links to leave a tree with no loops, keeping the spare ready. -->
<!-- deep: Ethernet frames have no TTL, so broadcasts in a loop multiply. STP elects the lowest bridge ID as root, each other switch picks its lowest-cost root port, and one end of each remaining loop link becomes blocked. RSTP converges in seconds rather than tens of seconds. -->

### Link aggregation and redundancy
**Link aggregation** (LACP, IEEE 802.3ad/802.1AX) bundles several physical links into one logical link, called a port-channel or LAG. You get more total bandwidth and the bundle survives the loss of a member. To keep frames in order, the switch **hashes** each flow (for example on source and destination MAC, IP or ports) and sends it down one member, so a single flow never goes faster than one link while many flows spread out. Both ends must agree on the mode (**LACP active/passive**, not static on one side only).

Redundancy is layered. Beyond aggregation, **stacking** and **MLAG** make two switches act as one for the far end, so a bundle can span both. **First-hop redundancy** (VRRP, HSRP) gives hosts a virtual gateway address that moves to a standby router if the active one fails. Always test failover: an untested redundant link is only a hope.

- **LAG:** several links as one logical link
- **Hashing:** keeps one flow on one link, spreads many flows
- **LACP:** negotiated, safer than static bundles
- **VRRP/HSRP:** a virtual gateway that survives a router failure

<!-- flow: Flow A:laptop|Hash:gear|Member link 1:net|Member link 2:net -->
<!-- say: Each new flow is hashed. | The hash picks a member link. | The same flow always uses the same link. -->
<!-- ex: 3 -->
<!-- q: Can one TCP flow use the full speed of a 4-link bundle? | answer = '___'   # yes or no
print(answer) | no | One flow hashes to one link. -->

<!-- simple: Bundling several cables into one fat pipe gives more total speed and survives a cable failure. Each conversation sticks to one cable so the packets stay in order. -->
<!-- deep: LACP bundles links into a port-channel. A hash of addresses or ports chooses the member for each flow, so one flow never exceeds a single link's speed, but many flows spread out. Both ends must agree on the mode and members. -->

### Layer 2 security: port security and the common attacks
The LAN edge is where a stranger with a cable meets your network, so the switch must defend itself. **Port security** limits how many MAC addresses a port may learn (and can pin them, called sticky), and reacts to a violation by dropping frames, logging, or shutting the port. **DHCP snooping** marks which ports may host DHCP servers, which blocks **rogue DHCP** servers that hand out a malicious gateway. **Dynamic ARP Inspection (DAI)** checks ARP messages against the snooping table to stop **ARP spoofing**, where an attacker poisons caches to sit in the middle. **802.1X** makes a device authenticate before the port opens.

Other classic attacks: **MAC flooding** overflows the MAC table so the switch behaves like a hub; **VLAN hopping** abuses automatic trunk negotiation or the native VLAN to reach another VLAN; **STP manipulation** claims root with a crafted BPDU. The defences are boring and effective: turn off negotiation (set ports to access or trunk explicitly), disable unused ports, keep the native VLAN unused, and enable BPDU guard and root guard.

- **Port security:** cap and pin MAC addresses per port
- **DHCP snooping and DAI:** stop rogue DHCP and ARP spoofing
- **802.1X:** authenticate before access
- **Hardening:** no trunk negotiation, disable unused ports, BPDU guard

<!-- flow: Plug in:laptop|Port security:shield|Violation:fire|Port shut:lock -->
<!-- say: A device is plugged into an edge port. | Port security counts the learned MACs. | A second unexpected MAC triggers a violation. | The port goes into an error-disabled state. -->
<!-- ex: 4 -->
<!-- q: Which feature stops a rogue DHCP server on an edge port? | feature = 'DHCP ___'
print(feature) | snooping | It trusts only the uplink port. -->

<!-- simple: The wall socket is where a stranger meets your network, so the switch should limit who can plug in, ignore fake servers and refuse fake announcements. -->
<!-- deep: Port security limits learned MACs and reacts with restrict or shutdown. Attacks to know: MAC flooding, DHCP spoofing, ARP spoofing and VLAN hopping. Defences: DHCP snooping, dynamic ARP inspection, disabling unused ports and not using VLAN 1 for user traffic. -->

### Wi-Fi fundamentals: standards, bands and channels
Wi-Fi is the 802.11 family of wireless LAN standards. Newer generations mean more speed and capacity: **802.11n (Wi-Fi 4)** used 2.4 and 5 GHz, **802.11ac (Wi-Fi 5)** is 5 GHz, **802.11ax (Wi-Fi 6/6E)** adds efficiency in crowded places and the 6 GHz band, and **802.11be (Wi-Fi 7)** raises speed and latency performance further. Older standards (b, g) still slow down a cell when they are allowed.

Bands trade range against speed. **2.4 GHz** travels farther and through walls but has only three non-overlapping 20 MHz channels (1, 6 and 11) and is crowded by other devices. **5 GHz** has many more channels and more speed with less range. **6 GHz** is cleaner still. A **BSS** is one access point and its clients, identified by a **BSSID** (the AP radio's MAC); several APs sharing one **SSID** (network name) form an **ESS** so clients can **roam**. Quality is judged by **signal strength (RSSI)** and **signal-to-noise ratio (SNR)**; aim for around -67 dBm or better in work areas with SNR above 25 dB as a common planning target. Wi-Fi is **half duplex** and shared: every client in range of a channel takes turns, so capacity per user falls as more join.

- **Standards:** n (Wi-Fi 4), ac (5), ax (6/6E), be (7)
- **Bands:** 2.4 GHz far and crowded, 5 GHz fast, 6 GHz clean
- **2.4 GHz plan:** channels 1, 6 and 11 do not overlap
- **Quality:** RSSI and SNR, shared airtime

<!-- flow: Client:laptop|Access point:net|Controller:gear|Wired LAN:server -->
<!-- say: A client associates with an access point. | The AP bridges it to the wired network. | A controller (or cloud) manages many APs. | Frames reach the switch and the LAN. -->
<!-- ex: 5,6 -->
<!-- q: Which three 2.4 GHz channels do not overlap? | channels = [1, ___, 11]
print(channels) | 6 | Spaced five channels apart. -->

<!-- simple: Wi-Fi is radio shared by everyone nearby. Standards set speed, bands set range versus capacity, and channels are lanes that neighbours should not share if they can avoid it. -->
<!-- deep: 2.4 GHz travels farther through walls but has only three non-overlapping 20 MHz channels (1, 6, 11) in most regions. 5 GHz and 6 GHz have more channels and capacity but shorter range. Newer standards (Wi-Fi 5, 6, 6E, 7) add speed and efficiency. -->

### Wireless security and design
Radio waves pass through walls, so anyone nearby can capture your frames; encryption is the only protection. **WEP** is broken and must never be used. **WPA2** with **AES-CCMP** is the long-standing baseline and **WPA3** improves on it: it replaces the pre-shared-key handshake with **SAE**, which resists offline password guessing, and adds forward secrecy. **Personal** mode uses one shared passphrase; **Enterprise** mode uses **802.1X** with a **RADIUS** server so each user has their own credentials and can be removed individually. Turn **WPS** off, and do not rely on hiding the SSID or MAC filtering, which stop nobody.

Threats include **rogue access points** (an unauthorised AP plugged into your wired network), the **evil twin** (a fake AP copying your SSID) and **deauthentication attacks**; WPA3 and management-frame protection reduce the last. Design starts with a **site survey**: map walls and users, place APs for coverage and capacity (more APs at lower power beats one loud AP), choose non-overlapping channels, map SSIDs to VLANs, and give guests an isolated network with internet-only access.

- **WPA3 or WPA2-AES:** never WEP or open networks for staff
- **Enterprise 802.1X:** per-user credentials via RADIUS
- **Threats:** rogue AP, evil twin, deauthentication
- **Design:** survey first, then channels, power, VLAN per SSID, guest isolation

<!-- flow: Survey:eye|Place APs:net|Secure SSIDs:lock|Map to VLANs:gear -->
<!-- say: A site survey shows coverage and walls. | APs are placed and channels chosen. | Each SSID gets the right security mode. | SSIDs are mapped to VLANs. -->
<!-- ex: 7 -->
<!-- q: Which Wi-Fi security protocol uses SAE? | protocol = 'WPA___'
print(protocol) | 3 | The newer one. -->

<!-- simple: Radio passes through walls, so anyone nearby can hear. Encryption is the lock. Never use the broken old kind, use WPA3 or WPA2 with a strong passphrase, and keep guests on a separate VLAN. -->
<!-- deep: WEP is broken. WPA2 with AES-CCMP is the baseline, WPA3 adds stronger key exchange (SAE) and protection against offline guessing. WPA2/3-Enterprise uses 802.1X with per-user credentials. Map each SSID to a VLAN, and place access points for overlap and capacity. -->

## Commands and examples
### A VLAN-aware switch with access and trunk ports
Learn per VLAN, flood only within the VLAN, tag on trunks and strip tags on access ports. Frames between VLANs never appear on the other VLAN's ports.
```python
BCAST = "ff:ff:ff:ff:ff:ff"

class VlanSwitch:
    def __init__(self, ports): self.ports, self.table = ports, {}
    def carries(self, port, vlan):
        kind, v = self.ports[port]
        return v == vlan if kind == "access" else vlan in v
    def receive(self, in_port, tag, src, dst):
        kind, v = self.ports[in_port]
        vlan = v if kind == "access" else tag            # access ports ignore tags
        if not self.carries(in_port, vlan): return "drop (VLAN not allowed here)", []
        self.table[(vlan, src)] = in_port                # learn per VLAN
        cands = [p for p in self.ports if p != in_port and self.carries(p, vlan)]
        if dst != BCAST and (vlan, dst) in self.table:
            cands = [p for p in cands if p == self.table[(vlan, dst)]]
        out = [(p, "tagged" if self.ports[p][0] == "trunk" else "untagged") for p in cands]
        return f"vlan {vlan}", out

sw = VlanSwitch({0: ("access", 10), 1: ("access", 10), 2: ("access", 20), 3: ("trunk", {10, 20})})
A, B, C = "aa:00:00:00:00:0a", "aa:00:00:00:00:0b", "aa:00:00:00:00:0c"
for in_port, tag, s, d in [(0, None, A, BCAST), (2, None, C, BCAST), (3, 10, B, A), (3, 30, B, A)]:
    print(f"in={in_port} tag={tag}", *sw.receive(in_port, tag, s, d))
```
Expected: a broadcast in VLAN 10 reaches port 1 untagged and the trunk tagged, the VLAN 20 broadcast reaches only its own trunk copy, a tagged frame for A is delivered to port 0 only, and VLAN 30 is dropped by the trunk.

**Predict first.** What happens to a frame that arrives on trunk port 3 tagged VLAN 30? <details><summary>Check your prediction</summary>It is dropped because VLAN 30 is not allowed on that trunk. I ran the program: tagged 10 goes out of access port 0 untagged, and the VLAN-30 frame printed 'drop (VLAN not allowed here)'.</details>

**Trace it.**
1. A frame arrives on an access port and gets that port's VLAN.
2. The switch floods only within the VLAN.
3. On trunks it adds a tag.
4. On access ports it removes the tag.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
vlan = port_vlan[in_port] if tag is None else ___
if vlan not in allowed[in_port]: drop
```
<details><summary>Check the blanks</summary><code>tag</code></details>

### Build and read an 802.1Q tag
The tag is four bytes inserted after the source MAC. Pack one with struct and take it apart again.
```python
import struct

def make_tag(vlan_id, pcp=0, dei=0):
    assert 1 <= vlan_id <= 4094
    tci = (pcp << 13) | (dei << 12) | vlan_id        # 3 bits priority, 1 bit DEI, 12 bits VLAN ID
    return struct.pack("!HH", 0x8100, tci)

def read_tag(tag):
    tpid, tci = struct.unpack("!HH", tag)
    return {"tpid": hex(tpid), "pcp": tci >> 13, "dei": (tci >> 12) & 1, "vlan_id": tci & 0x0FFF}

tag = make_tag(20, pcp=5)
print(tag.hex(), read_tag(tag))

dst, src = bytes.fromhex("ffffffffffff"), bytes.fromhex("aa000000000a")
untagged = dst + src + struct.pack("!H", 0x0800) + b"payload"
tagged = dst + src + tag + struct.pack("!H", 0x0800) + b"payload"
print("untagged", len(untagged), "bytes; tagged", len(tagged), "bytes; difference", len(tagged) - len(untagged))
```
Expected: tag 8100a014, VLAN 20 with priority 5, and a tagged frame four bytes longer. That is why trunks need MTU room for 1522-byte frames.

**Predict first.** How many bytes does an 802.1Q tag add? <details><summary>Check your prediction</summary>Four. I ran it: an untagged 21-byte example became 25 bytes tagged, a difference of 4, and the tag for VLAN 20 priority 5 was <code>8100a014</code>.</details>

**Trace it.**
1. Pack TPID 0x8100.
2. Pack priority, DEI and VLAN ID into 16 bits.
3. Insert after the source MAC.
4. Unpack and read the fields back.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
tci = (pcp << 13) | (dei << 12) | ___
struct.pack('!HH', 0x8100, tci)
```
<details><summary>Check the blanks</summary><code>vlan_id</code></details>

### Elect a spanning-tree root and block the loop
Three switches joined in a triangle. The program elects the root, picks root ports and designated ports, and reports which end of which link is blocked.
```python
import heapq

def stp(bridges, links):
    """bridges: {name: (priority, mac)}; links: [(a, b, cost)]. Returns each link's port states."""
    root = min(bridges, key=lambda n: bridges[n])
    adj = {n: [] for n in bridges}
    for a, b, c in links:
        adj[a].append((b, c)); adj[b].append((a, c))
    dist = {n: float("inf") for n in bridges}; dist[root] = 0; pq = [(0, root)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]: continue
        for v, c in adj[u]:
            if d + c < dist[v]: dist[v] = d + c; heapq.heappush(pq, (d + c, v))
    root_nb = {n: min((dist[v] + c, bridges[v], v) for v, c in adj[n])[2] for n in bridges if n != root}
    report = []
    for a, b, c in links:
        if root_nb.get(a) == b:   states = (f"{a}:root", f"{b}:designated")
        elif root_nb.get(b) == a: states = (f"{a}:designated", f"{b}:root")
        else:
            win = min((dist[a], bridges[a], a), (dist[b], bridges[b], b))[2]
            lose = b if win == a else a
            states = (f"{win}:designated", f"{lose}:BLOCKED")
        report.append((a, b, c, states))
    return root, dist, report

bridges = {"S1": (4096, 0x0A), "S2": (32768, 0x0B), "S3": (32768, 0x0C)}
links = [("S1", "S2", 4), ("S1", "S3", 4), ("S2", "S3", 4)]
root, dist, report = stp(bridges, links)
print("root bridge:", root, "| cost to root:", dist)
for a, b, c, st in report:
    print(f"{a}-{b} cost {c}: {st[0]}, {st[1]}")
```
Expected: S1 is root because of its lower priority. Both S2 and S3 use their direct link to S1 as root port, and S3's end of the S2-S3 link is blocked, which breaks the loop.

**Predict first.** Which end of which link is blocked in the triangle, and why that one? <details><summary>Check your prediction</summary>The S3 end of the S2-S3 link. S1 is root because it has the lowest bridge ID, S2 and S3 each reach it at cost 4, and on the S2-S3 link the tie is broken in favour of S2, so S3 blocks. I ran it and it printed S3:BLOCKED.</details>

**Trace it.**
1. Elect the lowest bridge ID as root.
2. Each switch picks its cheapest path to root.
3. Each link picks a designated port.
4. The other end blocks.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
root = min(bridges, key=lambda b: b.___)
```
<details><summary>Check the blanks</summary><code>bridge_id</code></details>

### Link aggregation hashing
Hash flows onto four member links. Many flows spread out, but each flow always lands on the same link, so one flow can never use more than one link's speed.
```python
import zlib, collections

def member_link(src_ip, dst_ip, src_port, dst_port, links=4):
    key = f"{src_ip}-{dst_ip}-{src_port}-{dst_port}".encode()
    return zlib.crc32(key) % links

flow = ("10.0.1.5", "10.0.9.9", 50000, 443)
print("same flow, 5 packets ->", {member_link(*flow) for _ in range(5)})

load = collections.Counter(member_link("10.0.1.5", "10.0.9.9", p, 443) for p in range(40000, 42000))
print("2000 different flows spread over links:", dict(sorted(load.items())))
print("share of the busiest link: %.0f%%" % (100 * max(load.values()) / 2000))
```
Expected: a single link number for the repeated flow, and a roughly even spread (around 25 percent each) across the four members for many flows.

**Predict first.** Why can one big download not use all four links? <details><summary>Check your prediction</summary>A flow's hash always picks the same member link, so one flow stays on one link. I ran it: the same flow landed on link {0} for all 5 packets, while 2000 flows spread 500 per link, 25 percent each.</details>

**Trace it.**
1. Hash the flow identifiers.
2. Take the remainder by the number of links.
3. Send on that link.
4. Count packets per link.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
link = hash(flow) % ___
```
<details><summary>Check the blanks</summary><code>n_links</code></details>

### A port-security guard
Limit a port to two MAC addresses and react to a third. The same logic runs on real switches; here you can watch the states change.
```python
class Port:
    def __init__(self, max_macs=2, violation="shutdown"):
        self.max, self.mode, self.macs, self.state = max_macs, violation, set(), "up"
    def frame(self, src):
        if self.state != "up": return f"{src}: dropped (port {self.state})"
        if src in self.macs: return f"{src}: allowed"
        if len(self.macs) < self.max:
            self.macs.add(src); return f"{src}: learned ({len(self.macs)}/{self.max})"
        if self.mode == "shutdown":
            self.state = "err-disabled"; return f"{src}: VIOLATION, port shut down"
        return f"{src}: VIOLATION, frame dropped and logged"

p = Port()
for mac in ["aa:01", "aa:02", "aa:01", "aa:99", "aa:01"]:
    print(p.frame(mac))
```
Expected: two MACs learned, the repeat allowed, aa:99 shuts the port, and the last frame is dropped because the port is err-disabled.

**Predict first.** What does the third new MAC address trigger? <details><summary>Check your prediction</summary>A violation: the port is shut down (err-disabled) and later frames, even from a known MAC, are dropped. I ran it: aa:99 printed 'VIOLATION, port shut down'.</details>

**Trace it.**
1. Learn MACs up to the limit.
2. Allow known MACs.
3. Treat a new one over the limit as a violation.
4. Disable the port.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if mac not in self.macs and len(self.macs) >= self.___:
    self.state = 'err-disabled'
```
<details><summary>Check the blanks</summary><code>limit</code></details>

### Plan 2.4 GHz channels and estimate signal loss
Find which Wi-Fi channels overlap, then estimate signal strength with the free-space loss formula plus wall losses. The figures are planning approximations, not a substitute for a site survey.
```python
import math

def centre_mhz(ch): return 2412 + 5 * (ch - 1)      # 2.4 GHz channels 1 to 13
def overlaps(a, b, width=22): return abs(centre_mhz(a) - centre_mhz(b)) < width   # 22 MHz: classic channel mask
free = []
for ch in range(1, 12):
    if all(not overlaps(ch, other) for other in free): free.append(ch)
print("greedy non-overlapping channels:", free)
print("channels 1 and 4 overlap?", overlaps(1, 4), "| 1 and 6?", overlaps(1, 6))

def fspl_db(distance_m, freq_mhz):                   # free-space path loss
    return 20 * math.log10(distance_m) + 20 * math.log10(freq_mhz) - 27.55

def rssi(tx_dbm, distance_m, freq_mhz, walls=0, wall_db=5):
    return tx_dbm - fspl_db(distance_m, freq_mhz) - walls * wall_db

for band, f in [("2.4 GHz", 2437), ("5 GHz", 5200)]:
    print(f"{band}: 10 m open {rssi(20, 10, f):6.1f} dBm | 20 m + 2 walls {rssi(20, 20, f, walls=2):6.1f} dBm")
```
Expected: channels 1, 6 and 11, and 5 GHz weaker than 2.4 GHz at the same distance by about 6 to 7 dB, which is why 5 GHz needs more APs for the same coverage.

**Predict first.** Which three 2.4 GHz channels do not overlap, and which signal is stronger at 10 m? <details><summary>Check your prediction</summary>Channels 1, 6 and 11. At 10 m open space the 2.4 GHz signal was -40.2 dBm against -46.8 dBm at 5 GHz, so 2.4 GHz is stronger. With walls it weakens by their losses. Planning figures only.</details>

**Trace it.**
1. Channels 5 apart overlap.
2. Pick greedily with at least 5 apart.
3. Compute free-space loss.
4. Subtract wall losses.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if abs(ch - chosen) >= ___: ok
```
<details><summary>Check the blanks</summary><code>5</code></details>

### VLANs and a bridge on a Linux machine
Make a tagged sub-interface and a software switch with iproute2. Try it inside a virtual machine, not on a production server.
```bash
sudo ip link add link eth0 name eth0.10 type vlan id 10     # tagged sub-interface for VLAN 10
sudo ip addr add 10.0.10.2/24 dev eth0.10
sudo ip link set eth0.10 up
sudo ip link add br0 type bridge                            # a software switch
sudo ip link set dev br0 up
sudo ip link set eth1 master br0                            # attach a port to the bridge
bridge fdb show br br0                                      # the bridge's MAC table
bridge vlan show                                            # VLAN membership per port
sudo ip link del eth0.10                                    # clean up
```
Not run here: it changes network interfaces and needs root and spare NICs. Use a virtual machine and replace eth0 and eth1 with your interface names.

**Predict first.** Which command creates a tagged sub-interface for VLAN 10? <details><summary>Check your prediction</summary><code>ip link add link eth0 name eth0.10 type vlan id 10</code>. Not run here: it needs root, a real interface and a VM. A bridge then joins interfaces into a software switch.</details>

**Trace it.**
1. Create the VLAN interface.
2. Bring it up.
3. Create a bridge.
4. Attach interfaces to the bridge.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ip link add link eth0 name eth0.10 type ___ id 10
```
<details><summary>Check the blanks</summary><code>vlan</code></details>

### Plan VLANs for a small office
A table you can fill in is the best design tool. This script checks that a VLAN plan has no overlapping subnets and shows how many hosts each VLAN can hold.
```python
import ipaddress

plan = {10: ("staff", "10.0.10.0/24"), 20: ("guests", "10.0.20.0/24"),
        30: ("cameras", "10.0.30.0/25"), 40: ("servers", "10.0.40.0/28")}
nets = {v: ipaddress.ip_network(c) for v, (n, c) in plan.items()}
for v, (name, cidr) in plan.items():
    n = nets[v]
    print(f"VLAN {v:3d} {name:8s} {cidr:14s} gateway {n.network_address + 1} usable hosts {n.num_addresses - 2}")
vs = list(nets)
clash = [(a, b) for i, a in enumerate(vs) for b in vs[i + 1:] if nets[a].overlaps(nets[b])]
print("overlapping VLAN subnets:", clash or "none")
```
Expected: four VLANs with gateways at the first usable address, host counts 254, 254, 126 and 14, and no overlaps.

**Predict first.** Which VLAN has the fewest usable hosts, and why does the script report none overlapping? <details><summary>Check your prediction</summary>VLAN 40 (servers) with 14 usable hosts on a /28. Each VLAN has its own non-overlapping subnet. I ran it and it printed 254, 254, 126 and 14 usable hosts and 'overlapping VLAN subnets: none'.</details>

**Trace it.**
1. List VLANs with subnets.
2. Compute usable hosts as 2^(32-prefix)-2.
3. Compare pairs for overlap.
4. Print the plan.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
usable = 2 ** (32 - prefix) - ___
```
<details><summary>Check the blanks</summary><code>2</code></details>

## Try it
### Lab 1: Design VLANs for an office
Goal: turn a requirement list into a VLAN and subnet plan.
1. List groups: staff, guests, phones, cameras, servers, printers.
2. Give each a VLAN ID and a subnet sized for growth, using the plan checker.
3. Decide which VLAN pairs may talk and which must be blocked at the router.

**Verify:** the checker reports no overlaps and your rule list says exactly which traffic crosses the router.

### Lab 2: Break and fix a loop
Goal: see why spanning tree exists.
1. Use the STP example to add a fourth switch and extra links.
2. Predict which ports will be blocked before running it.
3. Change a priority so a different switch becomes root and compare.

**Verify:** your prediction matches the output and the root is the switch you chose.

### Lab 3: Harden an edge port
Goal: apply the layer 2 defences in order.
1. Write the checklist for one access port: access mode, VLAN, no negotiation, port security limit, BPDU guard, DHCP snooping, shutdown action.
2. Run the port-security example with your limit and test a third device.
3. Write what the logs would show.

**Verify:** a spare device plugged into the port is blocked and shows up in the log, and the checklist covers every item.

### Lab 4: Survey your own Wi-Fi
Goal: measure instead of guessing.
1. On a laptop or phone list nearby SSIDs with channel and signal.
2. Draw the channel usage for 2.4 GHz and note overlaps.
3. Choose the best channel and move your AP to it.

**Verify:** your channel has fewer neighbours than before and your signal at your usual desk is stronger or less noisy.

## Common mistakes
- **Letting VLAN 1 carry user traffic** — default settings are well known to attackers → use VLAN 1 for nothing.
- **Native VLAN mismatch on a trunk** — frames leak into the wrong VLAN → agree on an unused native VLAN at both ends.
- **Allowing all VLANs on every trunk** — a compromise anywhere reaches everywhere → prune the allowed list.
- **Leaving spanning tree to defaults** — a random old switch becomes the root → set priorities so the core is root.
- **No BPDU guard or PortFast on edge ports** — slow start or a stray switch changes the topology → enable both on access ports.
- **Static link aggregation on one side only** — a loop or black hole follows → use LACP at both ends.
- **Trusting the hidden SSID or MAC filter** — neither stops a determined person → use WPA3 or 802.1X.
- **Using the same channel for neighbouring APs** — co-channel interference halves capacity → plan 1, 6, 11 on 2.4 GHz and use 5 GHz.
- **One powerful AP instead of several lower-power ones** — clients hear it but it cannot hear them → more APs, lower power.

## Security notes
- **Disable unused ports and put them in an unused VLAN** — an open wall socket is an open door.
- **Turn off trunk auto-negotiation on user ports** — an attacker can ask the switch to form a trunk and see all VLANs.
- **Use DHCP snooping and DAI on user VLANs** — they stop rogue DHCP servers and ARP spoofing.
- **Use WPA3 (or WPA2-AES) and 802.1X for staff** — shared passphrases cannot be revoked per person.
- **Isolate guests** — guest Wi-Fi gets internet only, with client isolation, and no route to internal VLANs.
- **Only test attacks on equipment you own** — MAC flooding or deauthentication against a network you do not control is illegal in most places.
- **Protect management access** — put switch management on its own VLAN, use SSH not Telnet, and back up configurations without leaving passwords in them.

## Interview questions
**Q:** What is a VLAN and why use one?
**A:** A VLAN is a broadcast domain created in switch software. It separates groups of ports that share hardware, cutting broadcast noise and letting you apply security rules between groups. Each VLAN normally has its own subnet and traffic between VLANs must be routed.

**Q:** What is the difference between an access port and a trunk port?
**A:** An access port belongs to one VLAN and carries untagged frames for an ordinary device. A trunk carries several VLANs between switches, routers or APs by adding 802.1Q tags, with an optional untagged native VLAN.

**Q:** Why do Ethernet loops cause storms, and how does STP help?
**A:** Ethernet frames have no TTL, so broadcasts circle forever and multiply. STP elects a root bridge and blocks redundant ports to leave a loop-free tree, then unblocks one if an active link fails. RSTP does this in a couple of seconds.

**Q:** How does a layer 3 switch differ from a layer 2 switch?
**A:** A layer 3 switch can also route between VLANs and subnets in hardware using SVIs, so it can be the default gateway for each VLAN. A layer 2 switch only forwards frames inside a VLAN.

**Q:** How would you secure a small office Wi-Fi?
**A:** Use WPA3 (or WPA2-AES), 802.1X for staff where possible, a separate isolated guest SSID, WPS off, updated AP firmware, a unique strong passphrase, non-overlapping channels and a site survey so coverage comes from several low-power APs.

## Quiz
### What does a VLAN create?
- [ ] A separate collision domain per cable
- [x] A separate broadcast domain on shared switches
- [ ] A faster port
- [ ] An encrypted tunnel
> A VLAN is a logical broadcast domain.

### What does an 802.1Q tag add to an Ethernet frame?
- [ ] 2 bytes
- [x] 4 bytes
- [ ] 8 bytes
- [ ] 16 bytes
> The tag is 4 bytes: TPID plus priority, DEI and VLAN ID.

### What is needed for hosts in different VLANs to communicate?
- [ ] A hub
- [ ] A bigger MAC table
- [x] A router or layer 3 switch
- [ ] A longer cable
> VLANs are separate at layer 2, so traffic between them must be routed.

### Which switch becomes the spanning-tree root bridge?
- [ ] The newest one
- [x] The one with the lowest bridge ID
- [ ] The one with the most ports
- [ ] The one with the highest MAC
> Lowest priority wins, and the lowest MAC breaks ties.

### Why can a Layer 2 loop bring a network down?
- [ ] MAC addresses expire too soon
- [x] Frames have no TTL, so broadcasts circle and multiply
- [ ] The cable length is exceeded
- [ ] ARP stops working
> Without a TTL there is nothing to stop a circling broadcast.

### A single TCP flow over a four-link LAG can use about how much bandwidth?
- [ ] The sum of all four links
- [ ] Two links
- [x] One member link
- [ ] None
> The flow hashes to one member link.

### Which feature limits how many MAC addresses a switch port may learn?
- [ ] DHCP snooping
- [x] Port security
- [ ] IGMP snooping
- [ ] Root guard
> Port security caps and pins MACs per port.

### Which three 2.4 GHz Wi-Fi channels do not overlap (20 MHz)?
- [ ] 1, 2, 3
- [x] 1, 6, 11
- [ ] 2, 7, 12
- [ ] 3, 8, 13
> Channels 1, 6 and 11 are 25 MHz apart.

### Which Wi-Fi security option should never be used?
- [ ] WPA3
- [ ] WPA2 with AES
- [x] WEP
- [ ] 802.1X with RADIUS
> WEP is broken.

### What does DHCP snooping protect against?
- [ ] ARP broadcasts
- [x] A rogue DHCP server handing out bad settings
- [ ] Weak Wi-Fi
- [ ] Cable faults
> Only trusted ports may answer DHCP.

### Recall (Network Devices and Media): what does a switch store in its MAC table?
- [x] Source MAC against the arrival port
- [ ] Routes
- [ ] DNS records
- [ ] Passwords
> A switch learns the source MAC of each frame and the port it came in on.

### Recall (Network Devices and Media): what does a router separate?
- [x] Broadcast domains
- [ ] Only collision domains
- [ ] Nothing
- [ ] Cable categories
> Each router interface is its own broadcast domain.

### Recall (Networking Essentials): what is the purpose of a subnet prefix like /24?
- [x] It says how many leading bits identify the network
- [ ] It sets the speed
- [ ] It encrypts traffic
- [ ] It names the VLAN
> The prefix length splits the network part from the host part.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Switching | Learn source, forward known, flood unknown, age out; set auto-negotiation on both ends |
| VLAN | Broadcast domain, one subnet each, IDs 1 to 4094, keep VLAN 1 unused |
| Trunk | 802.1Q tag 4 bytes, TPID 0x8100, prune allowed VLANs, unused native VLAN |
| Inter-VLAN | Router on a stick or layer 3 switch SVIs; apply firewall rules here |
| STP | Lowest bridge ID is root; root, designated, blocked; RSTP, PortFast, BPDU guard |
| LAG | LACP both ends, hash per flow, one flow uses one link |
| L2 defences | Port security, DHCP snooping, DAI, 802.1X, disable unused ports, no auto trunks |
| Wi-Fi | n/ac/ax/be; 2.4 GHz channels 1, 6, 11; 5 and 6 GHz for capacity; WPA3 or WPA2-AES; survey first |

## Go deeper
- IEEE 802.1Q (VLANs) and 802.1D/802.1w (spanning tree) are the source standards; many are free through the IEEE Get program: https://ieeexplore.ieee.org/browse/standards/get-program/page
- Wi-Fi Alliance, security and certification overview: https://www.wi-fi.org/discover-wi-fi/security
- Linux bridge and VLAN documentation in the iproute2 manual pages (man ip-link, man bridge).
- freeCodeCamp, Computer Networking Course: Network Engineering (CompTIA Network+ exam prep): https://www.youtube.com/watch?v=qiQR5rTSshw
- [Network Devices and Ethernet](#network-devices-media), [Subnetting, DHCP and NAT](#ip-addressing-dhcp-nat) and [Routing and WAN](#routing-and-wan) in this hub.
