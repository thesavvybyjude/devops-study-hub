---
id: ip-addressing-dhcp-nat
title: "IPv4 Subnetting by Hand, IPv6, DHCP and NAT"
group: Network Engineering
order: 71
level: intermediate
time: 16h
summary: Addressing from first principles: binary and masks, the block-size method for subnetting, VLSM and CIDR summarisation, IPv6 formats and types, SLAAC, DHCP lease exchange, NAT and PAT, and a fault-finding routine, each with a calculator or simulator you can run
clear: true
---

## Overview
Every device on an IP network needs an address, a mask that says which part of the address is the network, a gateway to reach other networks, and a way to get all of that. Most 'the network is down' tickets turn out to be one of these four being wrong. This module teaches addressing so well that you can check a plan on paper before you type a single command.

You will convert between decimal and binary, find the network, broadcast and usable range for any address and mask, split a block into subnets with the block-size shortcut, plan different-sized subnets with VLSM, summarise routes with CIDR, read and shorten IPv6 addresses, follow a DHCP lease, and see how NAT and PAT rewrite addresses. Each skill comes with a small program, and you can check your paper answers against Python's ipaddress module.

[Networking Essentials](#networking) gave the quick version aimed at cloud and containers. This module is the slower, exam-level version that matches the CompTIA Network+ addressing objectives and the first half of most networking university courses.

After this lesson you will be able to: turn any IPv4 address and mask into its network, broadcast and host range by hand and with code; split a block into equal and variable-size subnets; summarise a list of routes; read, compress and classify IPv6 addresses; follow a DHCP exchange and a NAT translation; and diagnose the common addressing faults.

**You will be able to:**
- Find the network, broadcast and usable range of an IPv4 address by hand and by program.
- Plan subnets with VLSM and summarise routes with CIDR without claiming addresses you do not own.
- Read and classify IPv6 addresses, and follow DHCP and NAT/PAT step by step.
- Explain how a wrong mask changes whether a host sends directly or to its gateway.

**Before you start:** You know what an IP address and a prefix like /24 mean ([Networking Essentials](#networking)) and can read binary.

## Why it matters
**Before:** an engineer is given 192.168.10.0/24 and told 'make room for sales, engineering, management and two router links'. They guess equal /26 subnets, run out of addresses in sales, waste a whole block on a two-host link, and overlap two ranges that silently break routing weeks later.

**After:** the plan is done on paper first: largest requirement gets the first block, each router link gets a /30 or /31, no ranges overlap, and the unused tail is documented. DHCP scopes match the plan, NAT hides the private ranges, and IPv6 is introduced alongside rather than bolted on.

**Real-world example:** an ISP's customer in Abuja needs to give 300 users addresses from a /23, keep 40 servers in a separate subnet and share one public IP. A written VLSM plan, a DHCP scope with reservations and a PAT rule fit on one page, and the helpdesk can check it in a minute.

## Diagram
```mermaid
flowchart LR
    A[Address + mask] --> B[Network address<br/>address AND mask]
    A --> C[Host range<br/>network+1 to broadcast-1]
    B --> D[Subnets<br/>borrow host bits]
    D --> E[VLSM and CIDR<br/>right-size and summarise]
    E --> F[DHCP scopes<br/>NAT and IPv6]
```
Start with the mask. Everything else is a consequence: where the network ends, how many hosts fit, how a block splits, and how routes combine.

## Core concepts
### IPv4 addresses, classes and special ranges
An IPv4 address is **32 bits**, written as four **octets** in decimal (192.168.10.5). Each octet is eight bits, so it runs from 0 to 255. The old **classful** system fixed the network part by the first bits of the address: **Class A** 1 to 126 (/8), **Class B** 128 to 191 (/16), **Class C** 192 to 223 (/24), **Class D** 224 to 239 (multicast) and **Class E** 240 to 255 (reserved). Classes are historical, but their ranges still appear in exams, in default masks and in the vocabulary of 'a /24 is a Class C size'.

Some ranges mean something special. **Private** addresses (RFC 1918) are not routed on the internet: 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16. **Loopback** is 127.0.0.0/8 (your own machine). **APIPA or link-local** 169.254.0.0/16 appears when a host cannot get a DHCP address. **100.64.0.0/10** is shared address space for carrier-grade NAT. **Multicast** is 224.0.0.0/4. Traffic types are **unicast** (one), **broadcast** (all on the network) and **multicast** (a group); IPv6 adds **anycast** (the nearest of several).

- **32 bits, four octets:** each 0 to 255
- **Classes A, B, C:** /8, /16, /24 by default (history)
- **Private ranges:** 10/8, 172.16/12, 192.168/16
- **Special:** 127/8 loopback, 169.254/16 APIPA, 224/4 multicast

<!-- flow: Binary bits:code|Four octets:doc|Class or range:globe|Meaning:check -->
<!-- say: An IPv4 address is 32 bits. | It is shown as four decimal octets. | The first octet suggests its class and range. | Special ranges carry special meaning. -->
<!-- ex: 0 -->
<!-- q: Which address range is Class C by default? | first_octet_range = '192 to ___'
print(first_octet_range) | 223 | Class C starts at 192. -->

<!-- simple: An IPv4 address is four numbers from 0 to 255, each made of eight bits, like a house number split into four parts. Some ranges are set aside: private ones for inside a network, loopback for talking to yourself. -->
<!-- deep: 32 bits in four octets. Private ranges: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16. Loopback is 127.0.0.0/8, link-local is 169.254.0.0/16 (what a host gives itself when DHCP fails). Classes are historical, CIDR prefixes replaced them. -->

### Masks, prefixes and the network/host split
A **subnet mask** says which bits of the address are the network and which are the host. A 1 in the mask means network, a 0 means host. **255.255.255.0** is the same as **/24** (24 ones). The **network address** is the address **AND** the mask, which sets every host bit to 0. The **broadcast address** sets every host bit to 1. The addresses in between are **usable hosts**.

With h host bits, a subnet holds **2^h addresses and 2^h − 2 usable hosts** (the network and broadcast addresses cannot be assigned). A /24 has 8 host bits: 256 addresses, 254 usable. A /30 has 2 host bits: 4 addresses, 2 usable, the classic size for a router-to-router link. A **/31** (RFC 3021) is allowed on point-to-point links and uses both addresses, and a **/32** names one host (used for loopbacks and routes to a single address). Two hosts can talk directly only if their addresses give the same network address under the same mask.

- **Mask:** ones for network bits, zeros for host bits
- **Network:** address AND mask
- **Broadcast:** all host bits set to 1
- **Usable hosts:** 2^h − 2 (with /31 and /32 as exceptions)

<!-- flow: Address:doc|AND mask:gear|Network address:net|Host range:users -->
<!-- say: Take the address and the mask. | AND them bit by bit. | The result is the network address. | Everything up to the broadcast is hosts. -->
<!-- ex: 1,0 -->
<!-- q: How many usable hosts does a /26 subnet hold? | host_bits = 32 - ___
print(2 ** host_bits - 2) | 26 | The host bits are the remainder of 32. -->

<!-- simple: The mask is a stencil: ones mark the network part and zeros mark the host part. Laying it over the address with AND reveals the network. -->
<!-- deep: Network address = address AND mask. Broadcast = network with all host bits set. Usable hosts = 2^(host bits) - 2. For 192.168.10.100/26 the network is .64, broadcast .127 and 62 usable hosts. -->

### Subnetting by hand: the block-size method
Subnetting means borrowing host bits to make more, smaller networks. Borrow **n** bits and you get **2^n subnets**, each with fewer hosts. The fastest paper method uses the **block size**: find the interesting octet (the one where the mask is not 0 or 255), then **block size = 256 − mask value in that octet**. Subnets start at multiples of the block size.

Example: split 192.168.10.0/24 into four subnets. Four needs 2 borrowed bits, so the mask is /26 = 255.255.255.192. Block size = 256 − 192 = **64**. The subnets start at .0, .64, .128 and .192. For subnet .64 the network is 192.168.10.64, the broadcast is the next network minus one, 192.168.10.127, and hosts are .65 to .126 (62 hosts). To check any address, find the multiple of the block size at or below its value: 192.168.10.100 belongs to the .64 subnet. Practise until you can do this in under a minute; it is the single most useful skill in this module.

- **Subnets:** 2^(borrowed bits)
- **Block size:** 256 minus the mask value in the interesting octet
- **Starts:** multiples of the block size
- **Broadcast:** next network minus 1

<!-- flow: Borrow bits:code|Block size:gear|List starts:doc|Pick the subnet:check -->
<!-- say: Decide how many subnets or hosts you need. | Work out the block size. | List the network starts. | Place an address in its subnet. -->
<!-- ex: 1,2,9 -->
<!-- q: What is the block size of the mask 255.255.255.224? | block_size = 256 - ___
print(block_size) | 224 | 256 minus the mask octet. -->

<!-- simple: Subnetting by block size means slicing the range into equal pieces whose size is 256 minus the mask octet. To find which slice an address is in, divide and round down. -->
<!-- deep: Borrow n bits for 2^n subnets. Block size = 256 minus the interesting mask octet. For /26 the mask octet is 192 and the block size is 64, so subnets start at 0, 64, 128 and 192. Network is the first address, broadcast the last. -->

### VLSM and CIDR: right-sizing and summarising
Equal subnets waste addresses when needs differ. **Variable Length Subnet Masking (VLSM)** uses different masks within one block so each subnet fits its need. The method: list requirements from **largest to smallest**, give each the smallest block that holds hosts plus 2, place them one after another from the start of the block so nothing overlaps, and keep the tail free for growth. Router links become /30 (or /31).

**CIDR** (Classless Inter-Domain Routing) drops classes and writes any prefix length, such as 203.0.113.0/27. It also lets routers **summarise** (aggregate) several routes into one: 10.1.0.0/24, 10.1.1.0/24, 10.1.2.0/24 and 10.1.3.0/24 become 10.1.0.0/22 because the four blocks are contiguous and aligned. Fewer routes means smaller routing tables and faster convergence. Summarising only works when the blocks line up and are contiguous; otherwise the summary covers addresses you do not own.

- **VLSM:** different masks inside one block, largest first
- **CIDR:** any prefix length, no classes
- **Summarisation:** contiguous, aligned blocks merge into one prefix
- **Link subnets:** /30 or /31

<!-- flow: List needs:doc|Largest first:chart|Allocate blocks:gear|Summarise routes:net -->
<!-- say: Write the host counts you need. | Sort from largest to smallest. | Allocate blocks with no overlap. | Aggregate routes where they line up. -->
<!-- ex: 3,4 -->
<!-- q: What prefix summarises four contiguous /24 networks? | prefix = '/___'   # four /24s combine into one shorter prefix
print(prefix) | 22 | Four blocks need two fewer bits. -->

<!-- simple: VLSM cuts big pieces for big groups and tiny pieces for point-to-point links, so little is wasted. CIDR joins neighbouring blocks into one shorter route, but only if they line up exactly. -->
<!-- deep: Allocate largest first so blocks stay aligned. Summarising needs contiguous blocks aligned to a power of two. A summary that is too wide claims addresses you do not own and can attract traffic for them. -->

### IPv6: addresses, types and autoconfiguration
IPv6 addresses are **128 bits**, written as eight groups of four hex digits: 2001:0db8:0000:0000:0000:ff00:0042:8329. Two rules shorten them: drop **leading zeros** in each group, and replace **one run** of all-zero groups with `::` (once only). The example becomes 2001:db8::ff00:42:8329. A /64 is the standard subnet size for a LAN: 64 bits of network (a /48 or /56 from your provider split into /64s) and 64 bits of interface identifier.

Types: **global unicast** (2000::/3, routable on the internet), **link-local** (fe80::/10, valid only on one link, always present on an interface), **unique local** (fc00::/7, the private equivalent), **multicast** (ff00::/8, replacing broadcast) and **loopback** (::1). Hosts configure themselves with **SLAAC**: they listen for a router advertisement carrying the prefix and build an address, either with **EUI-64** (from the MAC) or a random **privacy** address. **NDP** (Neighbor Discovery) replaces ARP. **DHCPv6** is optional, for stateful assignment or extra options. During the transition networks run **dual stack** (IPv4 and IPv6 together) or use **tunnels and translation**.

- **128 bits, hex:** drop leading zeros, one `::` only
- **Types:** global 2000::/3, link-local fe80::/10, ULA fc00::/7, multicast ff00::/8
- **/64 LANs, SLAAC:** hosts build their own addresses
- **NDP replaces ARP; dual stack during transition**

<!-- flow: Router advert:net|Prefix:doc|Host builds address:laptop|Ready:check -->
<!-- say: A router advertises the /64 prefix. | The prefix is delivered to the link. | The host adds its own interface identifier. | It now has a global address. -->
<!-- ex: 5 -->
<!-- q: How many times may :: appear in one IPv6 address? | times = ___
print(times) | 1 | More than once would be ambiguous. -->

<!-- simple: IPv6 addresses are 128 bits written in hex, with shortcuts for runs of zeros. Instead of broadcasts it uses multicast, and it often builds its own interface ID from the MAC. -->
<!-- deep: Drop leading zeros and replace one run of zero groups with <code>::</code>. Types: loopback ::1, link-local fe80::/10, unique local fc00::/7, multicast ff00::/8, global unicast 2000::/3. EUI-64 inserts ff:fe in the MAC and flips the universal/local bit. A /48 holds 65,536 subnets of /64. -->

### DHCP: how a host gets its settings
**DHCP** (Dynamic Host Configuration Protocol) hands out an IP address, mask, default gateway, DNS servers and other options on a **lease**. The client has no address yet, so it uses broadcasts: **Discover** (is there a server?), **Offer** (here is an address), **Request** (I accept that one), **Acknowledge** (it is yours for the lease time). Remember **DORA**. At half the lease time the client asks to **renew**; if the lease expires the address returns to the pool.

An administrator defines a **scope** (the address pool, mask, gateway, DNS, lease time), **exclusions** (ranges for static devices such as routers and servers) and **reservations** (always give this MAC the same address, ideal for printers). Because broadcasts do not cross routers, a **DHCP relay agent** (IP helper) on the router forwards requests to a central server. If a client gets nothing it falls back to a 169.254.x.x **APIPA** address. A **rogue DHCP server** can poison a whole LAN with a wrong gateway, which is why DHCP snooping ([Switching and VLANs](#switching-vlans-wireless)) matters.

- **DORA:** Discover, Offer, Request, Acknowledge
- **Scope, exclusion, reservation:** pool, static devices, fixed assignments
- **Relay agent:** carries requests across routers
- **APIPA 169.254/16:** no DHCP answer was received

<!-- flow: Discover:laptop|Offer:server|Request:laptop|Acknowledge:check -->
<!-- say: The client broadcasts a Discover. | The server offers an address. | The client requests it. | The server acknowledges the lease. -->
<!-- ex: 6 -->
<!-- q: What does the D in DORA stand for? | first_message = '___'
print(first_message) | Discover | The client's first broadcast. -->

<!-- simple: DHCP is a hotel desk that lends you a room (address) for a limited time. If you leave without checking out, the lease expires and the room goes back in the pool. -->
<!-- deep: DORA over UDP 67 and 68 delivers address, mask, gateway and DNS on a lease. Clients renew at about half the lease time. Reservations pin an address to a MAC. A relay agent forwards requests across routers. A full pool leaves new clients with no address. -->

### NAT and PAT: sharing public addresses
**NAT** (Network Address Translation) rewrites addresses as packets cross a router, usually so private hosts can reach the internet through public addresses. **Static NAT** maps one private address to one public address (for a server). **Dynamic NAT** takes a public address from a pool. **PAT** (Port Address Translation, also called NAT overload) maps many private hosts onto **one public address** by giving each connection a different **source port**; the router keeps a translation table to send replies back to the right host. This is what your home router does, and it is why IPv4 lasted so long.

NAT has costs. Outside hosts cannot start a connection to a private host unless you add a **port forward** (a static rule from public port to private address and port). Some protocols embed addresses and need helpers. Large providers share one public address across many customers with **carrier-grade NAT** (100.64.0.0/10), which makes inbound access very hard. NAT is **not a firewall**; it only happens to block unsolicited inbound traffic. IPv6 removes the need for it.

- **Static, dynamic, PAT:** one-to-one, pool, many-to-one with ports
- **Translation table:** remembers who asked for what
- **Inbound needs a port forward**
- **NAT is not security;** IPv6 does not need it

<!-- flow: Private host:laptop|NAT router:gear|Public address:globe|Internet server:server -->
<!-- say: A private host sends a packet. | The router rewrites the source to the public address and a unique port. | The packet crosses the internet. | The server's reply is mapped back using the table. -->
<!-- ex: 7 -->
<!-- q: Which NAT type maps many private hosts onto one public IP using ports? | nat_type = '___'
print(nat_type) | PAT | Also called overload. -->

<!-- simple: NAT is a receptionist swapping private desk numbers for one public number on outgoing calls, and remembering which reply belongs to whom. PAT tells conversations apart by port number. -->
<!-- deep: PAT (overload) rewrites source address and port and records the mapping in a table. Replies are matched by the translated port. Unsolicited inbound packets have no entry and are dropped unless a port forward exists. NAT is not a firewall, though it behaves a little like one. -->

### Address design and troubleshooting
A good plan is boring. Give each VLAN or site its own block, leave room to grow (aim for about half empty at the start), reserve the first or last addresses for gateways and infrastructure, and **document everything** in a spreadsheet or an IPAM tool so overlaps are found before they hurt. Keep the scheme consistent: for example the third octet matches the VLAN ID.

For faults, work from the host outward. **169.254.x.x** means DHCP failed. **Can reach local hosts but not other networks** points to a wrong or missing default gateway. **Can reach some local hosts but not others** points to a wrong mask. **Intermittent loss** with two machines can mean a **duplicate IP**. **Can reach IP addresses but not names** is DNS. The tools: `ip addr`, `ip route`, `ping` the gateway then a public IP then a name, `arping -D` to detect duplicates, and `ip neigh` to check ARP. Change one thing at a time and write down what you saw.

- **Plan:** one block per VLAN, documented, room to grow
- **169.254:** DHCP failed
- **Local works, remote fails:** gateway
- **Some local hosts fail:** mask or duplicate IP

<!-- flow: Check IP:doc|Check gateway:gear|Check by IP:net|Check DNS:globe -->
<!-- say: Confirm the host has the right address and mask. | Ping the default gateway. | Ping a public IP. | Test a name to prove DNS. -->
<!-- ex: 9,8 -->
<!-- q: Which address range appears when DHCP fails on a Windows or Linux client? | range = '169.254.0.0/___'
print(range) | 16 | The link-local block. -->

<!-- simple: A good address plan is boring: one block per site or VLAN, spare room to grow, and fixed spots for gateways and servers. When something breaks, check address, mask, gateway and DNS in that order. -->
<!-- deep: Give each VLAN or site its own block, aim to start about half empty, reserve the first address for the gateway and document everything. Troubleshoot: <code>ip -br addr</code>, then route and gateway reachability, then DNS. A wrong mask is a classic cause of one-way or partial connectivity. -->

## Commands and examples
### IPv4 in binary: network, broadcast and hosts
Do the AND operation yourself with bit operations, then cross-check against Python's ipaddress module.
```python
import ipaddress

def to_int(ip): return int.from_bytes(bytes(int(x) for x in ip.split(".")), "big")
def to_ip(n): return ".".join(str(b) for b in n.to_bytes(4, "big"))

def analyse(ip, prefix):
    mask = (0xFFFFFFFF << (32 - prefix)) & 0xFFFFFFFF
    net = to_int(ip) & mask                     # AND with the mask: host bits become 0
    bcast = net | (~mask & 0xFFFFFFFF)           # host bits all 1
    hosts = max(2 ** (32 - prefix) - 2, 0)
    return to_ip(net), to_ip(bcast), to_ip(net + 1), to_ip(bcast - 1), hosts

ip, prefix = "192.168.10.100", 26
print(f"{ip}/{prefix} binary:", ".".join(f"{int(x):08b}" for x in ip.split(".")))
print(f"mask:   ", ".".join(f"{b:08b}" for b in ((0xFFFFFFFF << (32 - prefix)) & 0xFFFFFFFF).to_bytes(4, "big")))
net, bc, first, last, hosts = analyse(ip, prefix)
print("network", net, "| broadcast", bc, "| range", first, "to", last, "| usable", hosts)
check = ipaddress.ip_network(f"{ip}/{prefix}", strict=False)
assert (str(check.network_address), str(check.broadcast_address), check.num_addresses - 2) == (net, bc, hosts)
print("matches the ipaddress module")
```
Expected: network 192.168.10.64, broadcast 192.168.10.127, usable hosts 62, and the library agrees.

**Predict first.** For 192.168.10.100/26, what are the network and broadcast addresses? <details><summary>Check your prediction</summary>Network 192.168.10.64, broadcast 192.168.10.127, usable 65 to 126, which is 62 hosts. I ran the program and it matched Python's ipaddress module.</details>

**Trace it.**
1. Convert to binary.
2. Build the mask for 26 ones.
3. AND them to get the network.
4. Set all host bits for the broadcast.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
network = ip & mask
broadcast = network | (~mask & 0x___)
```
<details><summary>Check the blanks</summary><code>FFFFFFFF</code></details>

### The block-size method as a program
Subnet 192.168.10.0/24 into four equal subnets using the paper method, and place an address into its subnet by division.
```python
import ipaddress

def block_subnets(base, new_prefix):
    net = ipaddress.ip_network(base)
    borrowed = new_prefix - net.prefixlen
    interesting = (new_prefix - 1) // 8                    # which octet holds the boundary
    mask_octet = (0xFFFFFFFF << (32 - new_prefix) >> (8 * (3 - interesting))) & 0xFF
    block = 256 - mask_octet                                # block size by the paper method
    print(f"borrow {borrowed} bits -> {2 ** borrowed} subnets, mask octet {mask_octet}, block size {block}")
    for start in range(0, 256, block):
        s = ipaddress.ip_network(f"{net.network_address + start}/{new_prefix}")
        print(f"  {s}  hosts {s.network_address + 1} - {s.broadcast_address - 1}  broadcast {s.broadcast_address}")
    return block

block = block_subnets("192.168.10.0/24", 26)
host = 100
print(f"host .{host} belongs to the subnet starting at .{(host // block) * block}")
```
Expected: four subnets starting at .0, .64, .128 and .192 and host .100 in the .64 subnet.

**Predict first.** Which subnet does host .100 belong to when a /24 is split into four? <details><summary>Check your prediction</summary>The subnet starting at .64 (the /26 block 64 to 127). Block size is 64 because the mask octet is 192. I ran it and it printed that.</details>

**Trace it.**
1. Borrow 2 bits to get 4 subnets.
2. Block size is 256 minus 192.
3. List the starts 0, 64, 128, 192.
4. Divide .100 by 64 and round down.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
block = 256 - ___
start = (host // block) * block
```
<details><summary>Check the blanks</summary><code>192</code></details>

### Subnet by host count: how many bits do I need?
Given the number of hosts you must support, find the smallest prefix, and check how many hosts fit.
```python
import math

def prefix_for_hosts(hosts):
    host_bits = max(math.ceil(math.log2(hosts + 2)), 2)   # +2 for network and broadcast, at least a /30
    return 32 - host_bits

for need in (2, 12, 30, 31, 100, 500, 1000):
    p = prefix_for_hosts(need)
    print(f"{need:5d} hosts needs /{p:<2d} ({2 ** (32 - p) - 2} usable, {2 ** (32 - p) - 2 - need} spare)")
```
Expected: 30 hosts fits a /27, 31 hosts needs a /26 (the classic off-by-one trap), 100 needs a /25 and 500 needs a /23.

**Predict first.** Why does 31 hosts need a /26 and not a /27? <details><summary>Check your prediction</summary>A /27 has only 30 usable addresses, so 31 does not fit. A /26 gives 62, with 31 spare. The program printed that, and 12 hosts needed /28.</details>

**Trace it.**
1. Add 2 for network and broadcast.
2. Find the smallest power of two that fits.
3. Subtract the host bits from 32.
4. Check spare capacity.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
bits = math.ceil(math.log2(hosts + ___))
prefix = 32 - bits
```
<details><summary>Check the blanks</summary><code>2</code></details>

### A VLSM planner
Allocate subnets for five requirements inside 192.168.10.0/24, largest first, and confirm there are no overlaps.
```python
import ipaddress, math

def vlsm(block, needs):
    pool = ipaddress.ip_network(block)
    cursor = int(pool.network_address)
    plan = []
    for name, hosts in sorted(needs.items(), key=lambda kv: -kv[1]):   # largest first
        bits = max(math.ceil(math.log2(hosts + 2)), 2)
        size = 2 ** bits
        cursor = (cursor + size - 1) // size * size                     # align to the block size
        net = ipaddress.ip_network((cursor, 32 - bits))
        assert net.subnet_of(pool), "out of space"
        plan.append((name, hosts, net))
        cursor += size
    return plan, pool

needs = {"Sales": 100, "Engineering": 50, "Management": 20, "Link R1-R2": 2, "Link R2-R3": 2}
plan, pool = vlsm("192.168.10.0/24", needs)
for name, hosts, net in plan:
    print(f"{name:12s} need {hosts:3d}  {str(net):18s} usable {net.num_addresses - 2}")
nets = [n for _, _, n in plan]
print("overlaps:", any(a.overlaps(b) for i, a in enumerate(nets) for b in nets[i + 1:]))
used = sum(n.num_addresses for n in nets)
print(f"used {used} of {pool.num_addresses} addresses; free tail starts at {ipaddress.ip_address(int(nets[-1].broadcast_address) + 1)}")
```
Expected: /25 for Sales, /26 for Engineering, /27 for Management and two /30 links, in order, with no overlaps and a free tail.

**Predict first.** Why allocate the largest subnet first? <details><summary>Check your prediction</summary>Large blocks need alignment, so placing them first leaves smaller blocks to fill the gaps without overlap. I ran it: Sales got /25, Engineering /26, Management /27, two /30 links, using 232 of 256 addresses with no overlaps.</details>

**Trace it.**
1. Sort requirements largest first.
2. Find the prefix for each.
3. Assign the next aligned block.
4. Check for overlaps.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
needs.sort(key=lambda r: r[1], reverse=___)
```
<details><summary>Check the blanks</summary><code>True</code></details>

### Summarise routes with CIDR
Combine contiguous blocks into one prefix, and see what goes wrong when blocks do not line up.
```python
import ipaddress

routes = [ipaddress.ip_network(f"10.1.{i}.0/24") for i in range(4)]
print("four contiguous /24s ->", list(ipaddress.collapse_addresses(routes)))

def smallest_summary(nets):
    lo = min(int(n.network_address) for n in nets); hi = max(int(n.broadcast_address) for n in nets)
    prefix = 32
    while prefix > 0 and (lo >> (32 - prefix)) != (hi >> (32 - prefix)):
        prefix -= 1
    return ipaddress.ip_network((lo >> (32 - prefix) << (32 - prefix), prefix))

gappy = [ipaddress.ip_network(n) for n in ("10.1.0.0/24", "10.1.1.0/24", "10.1.4.0/24")]
s = smallest_summary(gappy)
print("collapse keeps them apart:", list(ipaddress.collapse_addresses(gappy)))
print("one covering summary:", s, "covers", s.num_addresses, "addresses but you only own", sum(n.num_addresses for n in gappy))
```
Expected: 10.1.0.0/22 for the contiguous case, and for the gappy case a covering /21 that includes addresses you do not own, which is why summaries need aligned contiguous blocks.

**Predict first.** When can several routes be summarised into one? <details><summary>Check your prediction</summary>When they are contiguous and aligned: four /24s from 10.1.0.0 became 10.1.0.0/22. A forced summary of 10.1.0.0/21 would cover 2048 addresses while you own only 768. I ran it and printed those.</details>

**Trace it.**
1. List the routes.
2. Collapse if contiguous.
3. Notice the gap case.
4. Compare a covering summary with what you own.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
ipaddress.___(routes)
```
<details><summary>Check the blanks</summary><code>collapse_addresses</code></details>

### Read and classify IPv6 addresses
Compress and expand addresses, classify their type, build an EUI-64 interface identifier and count /64 subnets in a /48.
```python
import ipaddress

a = ipaddress.ip_address("2001:0db8:0000:0000:0000:ff00:0042:8329")
print("compressed:", a.compressed, "| exploded:", a.exploded)

def kind(addr):
    a = ipaddress.ip_address(addr)
    if a.is_loopback: return "loopback"
    if a.is_link_local: return "link-local"
    if a.is_multicast: return "multicast"
    if a.is_private: return "private or documentation"
    return "global unicast"
for x in ("::1", "fe80::1", "ff02::1", "fd12:3456:789a::1", "2001:db8::1", "2606:4700:4700::1111"):
    print(f"{x:24s} {kind(x)}")

def eui64(mac):
    b = bytearray(int(p, 16) for p in mac.split(":"))
    b[0] ^= 0x02                                   # flip the universal/local bit
    eui = bytes(b[:3]) + b"\xff\xfe" + bytes(b[3:])
    return ":".join(f"{eui[i]:02x}{eui[i + 1]:02x}" for i in range(0, 8, 2))
print("EUI-64 for 3c:22:fb:12:ab:cd ->", eui64("3c:22:fb:12:ab:cd"))
print("a /48 contains", 2 ** (64 - 48), "subnets of size /64")
```
Expected: the compressed form 2001:db8::ff00:42:8329, the right type for each address (note that Python treats 2001:db8:: as documentation space), the EUI-64 identifier 3e22:fbff:fe12:abcd, and 65536 subnets in a /48.

**Predict first.** What does the EUI-64 identifier for 3c:22:fb:12:ab:cd start with? <details><summary>Check your prediction</summary><code>3e22:fbff:fe12:abcd</code>: ff:fe is inserted in the middle and the universal/local bit is flipped, turning 3c into 3e. I ran it and printed that, plus 65536 /64 subnets in a /48.</details>

**Trace it.**
1. Split the MAC in half.
2. Insert ff:fe.
3. Flip the second-lowest bit of the first byte.
4. Read the result as four groups.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
first ^= 0x___
```
<details><summary>Check the blanks</summary><code>02</code></details>

### A DHCP server in 40 lines
Watch DORA, a reservation, lease renewal, exhaustion and expiry on a simulated clock.
```python
class Dhcp:
    def __init__(self, pool, lease, reservations=None):
        self.free, self.lease, self.res, self.leases = list(pool), lease, reservations or {}, {}
    def expire(self, now):
        for mac, (ip, until) in list(self.leases.items()):
            if until <= now:
                del self.leases[mac]; self.free.append(ip); print(f"  [t={now}] lease for {mac} expired, {ip} returned to the pool")
    def request(self, mac, now):
        self.expire(now)
        if mac in self.leases:                                      # renewal keeps the same address
            ip = self.leases[mac][0]
        elif mac in self.res:
            ip = self.res[mac]
        elif self.free:
            ip = self.free.pop(0)
        else:
            return "no address available (pool exhausted)"
        self.leases[mac] = (ip, now + self.lease)
        return f"DISCOVER -> OFFER {ip} -> REQUEST -> ACK {ip} for {self.lease}s"

d = Dhcp(["10.0.0.11", "10.0.0.12"], lease=60, reservations={"printer": "10.0.0.50"})
for t, mac in [(0, "laptop"), (5, "phone"), (6, "printer"), (7, "tablet"), (30, "laptop"), (65, "tablet")]:
    print(f"t={t:3d} {mac:8s}", d.request(mac, t))
```
Expected: the first two clients take pool addresses, the printer gets its reservation, the tablet is refused when the pool is empty, the laptop renews at t=30, and at t=65 the phone's lease has expired so the tablet succeeds.

**Predict first.** Why does the tablet get no address at t=7 but one at t=65? <details><summary>Check your prediction</summary>The pool of three addresses was full until the phone's 60-second lease expired at t=65 and its address returned to the pool. I ran it and it printed that.</details>

**Trace it.**
1. Offer from the free pool.
2. A reservation pins the printer.
3. Leases expire.
4. Returned addresses can be reused.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if now >= lease_end: pool.append(___)
```
<details><summary>Check the blanks</summary><code>ip</code></details>

### A NAT and PAT translation table
Two private hosts reach the same server through one public address. Watch the router pick unique source ports, map replies back, and drop an unsolicited inbound packet.
```python
class Pat:
    def __init__(self, public_ip, first_port=40000):
        self.public, self.port, self.out, self.back = public_ip, first_port, {}, {}
    def outbound(self, src, sport, dst, dport):
        key = (src, sport, dst, dport)
        if key not in self.out:
            self.out[key] = self.port; self.back[(self.port, dst, dport)] = (src, sport); self.port += 1
        return f"{src}:{sport} -> {self.public}:{self.out[key]} to {dst}:{dport}"
    def inbound(self, dst_port, remote, rport):
        hit = self.back.get((dst_port, remote, rport))
        return f"reply to {self.public}:{dst_port} -> deliver to {hit[0]}:{hit[1]}" if hit else f"DROP unsolicited packet from {remote}:{rport} to port {dst_port}"

nat = Pat("203.0.113.5")
print(nat.outbound("192.168.1.10", 51000, "198.51.100.7", 443))
print(nat.outbound("192.168.1.11", 51000, "198.51.100.7", 443))   # same source port, different host
print(nat.inbound(40001, "198.51.100.7", 443))
print(nat.inbound(40009, "198.51.100.99", 22))
```
Expected: the two hosts use the same private source port but get public ports 40000 and 40001, the reply maps back to the second host, and the unsolicited packet is dropped.

**Predict first.** What happens to an unsolicited packet to port 40009? <details><summary>Check your prediction</summary>It is dropped, because no translation entry exists for it. Replies to ports 40000 and 40001 map back to the two private hosts. I ran it and it printed those lines.</details>

**Trace it.**
1. Assign a unique public source port.
2. Store the mapping.
3. Look up replies by port.
4. Drop packets with no entry.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
table[public_port] = (___, private_port)
```
<details><summary>Check the blanks</summary><code>private_ip</code></details>

### Check and debug addressing on Ubuntu
The routine from the troubleshooting concept, as commands.
```bash
ip -br addr                         # does the interface have the right address and prefix?
ip route                            # is there a default route, and is it the right gateway?
ping -c 2 "$(ip route | awk '/default/ {print $3}')"   # reach the gateway
ping -c 2 1.1.1.1                   # reach the internet by IP
getent hosts example.com            # does a name resolve?
sudo arping -D -c 2 -I eth0 192.168.1.50   # duplicate address detection (replace the interface and IP)
resolvectl status | head -20        # which DNS servers are in use
```
Not run here: the output depends on your own network. Run the commands in order and stop at the first one that fails; that is where the fault is.

**Predict first.** Which command shows whether the interface has the right address and mask? <details><summary>Check your prediction</summary><code>ip -br addr</code>. Then <code>ip route</code> shows the gateway and a ping tests it. Not run here: the workspace has no real network.</details>

**Trace it.**
1. Check the address.
2. Check the default route.
3. Ping the gateway.
4. Test DNS.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ip -br ___
ip ___
ping -c 2 "$GW"
```
<details><summary>Check the blanks</summary><code>addr</code>, <code>route</code></details>

### Does this host send directly or via the gateway?
A host decides by comparing its own network with the destination's. A wrong mask changes the answer, which is how a mask error splits a LAN.
```python
import ipaddress

def next_hop(src_cidr, dst_ip, gateway):
    iface = ipaddress.ip_interface(src_cidr)
    return "deliver directly (ARP for the destination)" if ipaddress.ip_address(dst_ip) in iface.network else f"send to gateway {gateway} (ARP for the gateway)"

print("correct /24    ->", next_hop("192.168.10.20/24", "192.168.10.200", "192.168.10.1"))
print("wrong /26 mask ->", next_hop("192.168.10.20/26", "192.168.10.200", "192.168.10.1"))
print("remote network ->", next_hop("192.168.10.20/24", "10.9.9.9", "192.168.10.1"))
```
Expected: the first and third lines behave normally; with the wrong /26 mask the host thinks .200 is remote and sends it to the gateway, which is one way a wrong mask causes odd, partial connectivity.

**Predict first.** Why does the wrong /26 mask send traffic via the gateway? <details><summary>Check your prediction</summary>With /26 the destination looks like a different network, so the host sends to the gateway instead of ARPing it directly. I ran it: the correct /24 delivered directly, the /26 went via 192.168.10.1.</details>

**Trace it.**
1. Compute the host's network.
2. Compute the destination's network with the same mask.
3. Same means direct.
4. Different means via the gateway.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
same = ipaddress.ip_interface(f"{src}/{prefix}").___ == ipaddress.ip_network(f"{dst}/{prefix}", strict=False)
```
<details><summary>Check the blanks</summary><code>network</code></details>

## Try it
### Lab 1: Subnet by hand, then check
Goal: build speed and trust in your paper method.
1. Write ten address and prefix pairs on paper (mix /20 to /30).
2. For each, find network, broadcast, first and last host and the block size.
3. Check every answer with the binary calculator example and fix your mistakes.

**Verify:** all ten match; time yourself and aim for under a minute each.

### Lab 2: Plan a small company
Goal: use VLSM for real requirements.
1. Take 172.16.8.0/22 and list five LANs of 300, 120, 60, 25 and 10 hosts plus three router links.
2. Allocate with the VLSM planner and add a growth margin.
3. Write the final table with gateway addresses.

**Verify:** no overlaps, a free tail remains, and every subnet holds its hosts with spare room.

### Lab 3: Summarise and break it
Goal: learn when aggregation is safe.
1. Make a list of eight /24 routes, four contiguous and four scattered.
2. Use collapse_addresses and the covering-summary function.
3. Explain which summaries are safe to advertise and which are not.

**Verify:** your explanation names the unowned addresses a bad summary would claim.

### Lab 4: Follow DHCP and NAT on a real LAN
Goal: see the messages on the wire.
1. Capture with tcpdump -n -i any port 67 or port 68 while you release and renew a lease (sudo dhclient -r then sudo dhclient).
2. Find Discover, Offer, Request and Ack.
3. Then capture a web request from your laptop and note which address your router rewrites.

**Verify:** you can point to all four DHCP messages and explain the lease time shown in the options. Not run here: it needs a real network and root.

### Lab 5: IPv6 on your own machine
Goal: meet link-local and global addresses.
1. Run ip -6 addr and note the fe80:: address and any global address.
2. Ping ::1 and your link-local peer with an interface suffix.
3. Compare the interface identifier with your MAC address using the EUI-64 example.

**Verify:** you can explain each address, which are stable and which are random privacy addresses.

## Common mistakes
- **Forgetting the network and broadcast addresses** — a /30 holds two hosts, not four → always subtract two (except /31 and /32 cases).
- **Off-by-one on host counts** — exactly 31 hosts do not fit in a /27 (30 usable) → size from hosts plus 2.
- **Allocating smallest first in VLSM** — alignment gaps waste space and force overlaps → largest first.
- **Giving two subnets overlapping ranges** — routing silently misdelivers → check with a tool before you deploy.
- **Summarising non-contiguous routes** — you advertise addresses you do not own → summarise only aligned contiguous blocks.
- **Using :: twice in IPv6** — the address is ambiguous and invalid → use :: for one run only.
- **Treating NAT as a firewall** — it hides, but does not filter on purpose → add real firewall rules.
- **Running DHCP scopes that overlap static addresses** — duplicate IPs appear at random → exclude static ranges or use reservations.
- **Skipping documentation** — nobody knows what 10.4.17.0/24 is for in a year → keep an IPAM sheet.

## Security notes
- **Rogue DHCP servers** — can redirect a LAN through an attacker; use DHCP snooping and monitor for unexpected servers.
- **Private addressing is not a security control** — internal ranges still need firewalls, authentication and segmentation.
- **IPv6 may already be on** — if you only firewall IPv4, hosts can be reachable over IPv6; apply equal rules to both.
- **Privacy addresses and EUI-64** — EUI-64 embeds your MAC and lets websites track a device across networks, so keep privacy extensions on for clients.
- **Port forwards expose services** — each one is an open door; limit the source addresses and keep the service patched.
- **Scan only your own networks** — port or address scanning of networks you do not own may be illegal.

## Interview questions
**Q:** How do you find the network address of 172.16.37.201/20?
**A:** A /20 means 20 network bits, so the interesting octet is the third with mask 240 and block size 16. 37 divided by 16 gives 2, so the subnet starts at 32: network 172.16.32.0, broadcast 172.16.47.255.

**Q:** What is VLSM and why use it?
**A:** VLSM uses different prefix lengths within the same block so each subnet is sized to its need. It saves addresses, which matters for public IPv4 and keeps routing tables tidy when combined with summarisation.

**Q:** What are the four DHCP messages?
**A:** Discover, Offer, Request and Acknowledge (DORA). The client broadcasts a Discover, a server offers an address, the client requests it and the server acknowledges with a lease.

**Q:** What is the difference between NAT and PAT?
**A:** NAT translates addresses, possibly one to one. PAT translates many private addresses to one public address by using different source ports and keeping a translation table.

**Q:** Why is IPv6 not a drop-in replacement for IPv4?
**A:** Addresses are longer and in hex, there is no broadcast or ARP, hosts configure themselves with SLAAC and Neighbor Discovery, and the two protocols are separate, so networks run dual stack during the long transition.

## Quiz
### How many usable host addresses are in a /27 subnet?
- [ ] 32
- [x] 30
- [ ] 27
- [ ] 62
> A /27 has 5 host bits: 32 addresses, 30 usable.

### What is the block size for the mask 255.255.255.192?
- [ ] 32
- [x] 64
- [ ] 128
- [ ] 192
> 256 - 192 = 64.

### Which subnet does 192.168.1.130/26 belong to?
- [ ] 192.168.1.64/26
- [x] 192.168.1.128/26
- [ ] 192.168.1.192/26
- [ ] 192.168.1.0/26
> Block size 64: starts at 0, 64, 128, 192, so .130 is in the .128 subnet.

### What does VLSM let you do?
- [ ] Use one mask everywhere
- [x] Use different masks in one address block
- [ ] Avoid routing
- [ ] Encrypt traffic
> VLSM sizes each subnet to its needs.

### What does 10.1.0.0/24 through 10.1.3.0/24 summarise to?
- [ ] 10.1.0.0/23
- [x] 10.1.0.0/22
- [ ] 10.1.0.0/21
- [ ] 10.0.0.0/8
> Four contiguous aligned /24s combine into a /22.

### Which address is an IPv6 link-local address?
- [ ] 2001:db8::1
- [ ] ::1
- [x] fe80::1
- [ ] ff02::1
> Link-local is fe80::/10.

### What does a client get if DHCP fails?
- [ ] 127.0.0.1
- [x] A 169.254.x.x address
- [ ] 10.0.0.1
- [ ] No address ever
> APIPA self-assigns from 169.254.0.0/16.

### What does PAT use to tell connections apart?
- [ ] MAC addresses
- [x] Port numbers
- [ ] VLAN IDs
- [ ] TTL values
> PAT gives each connection a unique source port on the shared public address.

### In DORA, which message does the client broadcast first?
- [ ] Offer
- [ ] Request
- [x] Discover
- [ ] Acknowledge
> The client has no address, so it broadcasts a Discover.

### Which symptom suggests a wrong subnet mask?
- [ ] No address at all
- [x] Some local hosts reachable and others not
- [ ] DNS names fail but IPs work
- [ ] The link light is off
> A mask that is too long or short mislabels hosts as remote or local.

### Recall (Switching, VLANs and Wireless): why does each VLAN usually get its own subnet?
- [ ] It speeds up the cable
- [x] It is its own broadcast domain
- [ ] It encrypts traffic
- [ ] It removes the need for a gateway
> A VLAN is a broadcast domain, and a subnet maps neatly to one.

### Recall (Network Devices and Media): which device decides by the destination IP?
- [ ] Hub
- [ ] Repeater
- [ ] Switch
- [x] Router
> Routers work at layer 3.

### Recall (Networking Essentials): which range is private?
- [x] 192.168.0.0/16
- [ ] 8.8.8.0/24
- [ ] 1.1.1.0/24
- [ ] 203.0.113.0/24 as a real internet block
> RFC 1918 reserves 10/8, 172.16/12 and 192.168/16 for private use.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Binary and mask | Address AND mask is the network. Broadcast sets host bits to 1. Usable = 2^h - 2 |
| Block size | 256 minus the mask octet; subnets start at multiples of it |
| Hosts to prefix | Need N hosts: smallest h with 2^h >= N + 2; /30 for two-host links, /31 allowed |
| Private | 10/8, 172.16/12, 192.168/16; 100.64/10 CGNAT; 169.254/16 APIPA; 127/8 loopback |
| VLSM | Largest first, align blocks, no overlaps, keep a growth tail |
| CIDR | Summarise contiguous aligned blocks; four /24s make a /22 |
| IPv6 | 128 bits, drop leading zeros, one ::, /64 LANs, fe80::/10 link-local, SLAAC, NDP |
| DHCP and NAT | DORA, scope, exclusion, reservation, relay; PAT many to one with ports |

## Go deeper
- RFC 791 (Internet Protocol) and RFC 1918 (private address space): https://www.rfc-editor.org/rfc/rfc791 and https://www.rfc-editor.org/rfc/rfc1918
- RFC 4632, Classless Inter-domain Routing: https://www.rfc-editor.org/rfc/rfc4632
- RFC 8200 (IPv6) and RFC 4291 (IPv6 addressing architecture): https://www.rfc-editor.org/rfc/rfc8200 and https://www.rfc-editor.org/rfc/rfc4291
- RFC 2131 (DHCP) and RFC 3022 (traditional NAT): https://www.rfc-editor.org/rfc/rfc2131 and https://www.rfc-editor.org/rfc/rfc3022
- freeCodeCamp, Computer Networking Fundamentals Course (IPv4 addressing, CIDR and VLSM sections): https://www.youtube.com/watch?v=fQbBPa0ADvs
- [Networking Essentials](#networking) and [Routing and WAN](#routing-and-wan) in this hub.
