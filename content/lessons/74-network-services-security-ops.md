---
id: network-services-security-ops
title: "Network Services, Monitoring, Virtual Networks, Security and Operations"
group: Network Engineering
order: 74
level: intermediate
time: 16h
summary: Running a network day to day: application protocols and ports, DNS records and email authentication, SNMP, syslog and NetFlow monitoring with baselines, virtualisation, overlays and SDN, storage and cloud connectivity, firewalls and ACLs, VPNs, VoIP quality, documentation and a structured troubleshooting method
clear: true
---

## Overview
Building a network is half the job. The other half is running it: knowing which services should be listening, noticing a problem before users do, keeping an accurate map, defending the edges, and fixing faults in an orderly way. This module covers that operational layer, from application protocols and DNS through monitoring, virtual and cloud networks, security controls and the habits that keep a network healthy.

You will build a DNS resolver with a cache, check an SPF record, parse syslog, turn SNMP counters into utilisation, detect an anomaly against a baseline, evaluate a firewall rule list, compute VoIP bandwidth and jitter, and see what a VXLAN overlay adds to a packet. Each is a small program, so the idea becomes something you can run and change.

It rounds out the Network Engineer path and covers the remaining CompTIA Network+ areas: network services, operations, security, and the troubleshooting method. The command examples use standard Linux tools, and the programs run on any computer.

After this lesson you will be able to: match common protocols to their ports and secure alternatives; explain DNS records and an email authentication setup; read SNMP, syslog and flow data and set alerts from a baseline; describe hypervisors, overlays and SDN; compare SAN and NAS and the main cloud connectivity options; write and reason about firewall rules and VPN choices; and follow a structured troubleshooting and documentation routine.

**You will be able to:**
- Match common services to ports and replace clear-text protocols with secure ones.
- Explain DNS records and caching, and SPF, DKIM and DMARC at a basic level.
- Turn SNMP counters, syslog and baselines into utilisation figures and alerts.
- Read a firewall rule list with implicit deny and state, and plan basic segmentation.

**Before you start:** You know ports, TCP and DNS basics ([Network Troubleshooting](#network-troubleshooting) and [Reliable Delivery and TCP](#reliable-delivery-tcp)).

## Why it matters
**Before:** a manager calls: 'email is broken and the VPN is slow'. There is no diagram, no baseline, no log retention and the firewall rules are 600 lines nobody understands. Everyone starts changing things at once, and a second outage appears while the first is still open.

**After:** monitoring shows exactly when the link crossed 90 percent, flow data names the backup job that caused it, the firewall rules are short and commented, the change was logged, and the engineer follows a fixed method: define the problem, test one theory, plan, fix, verify, document.

**Real-world example:** an ISP's NOC in Port Harcourt watches utilisation, errors and latency per link against baselines. When a fibre cut doubles traffic on the backup path, the alert fires at 80 percent utilisation, not at the first customer complaint, and rerouting starts before the SLA clock does.

## Diagram
```mermaid
flowchart LR
    S[Services<br/>DNS, DHCP, mail, NTP] --> M[Monitor<br/>SNMP, syslog, flow, baselines]
    M --> A[Alert and analyse]
    A --> F[Fix with a method<br/>and change control]
    F --> D[Document and learn]
    D --> S
    X[Security controls<br/>firewall, VPN, 802.1X, segmentation] --- S
```
Operations is a loop: run services, watch them, react, document what changed, and feed that back. Security controls surround every stage.

## Core concepts
### Application protocols and ports
Services are programs that **listen on a port**, and a port number plus a transport protocol names the service. The ones you must know: **HTTP 80 and HTTPS 443**; **DNS 53** (UDP, and TCP for large answers); **DHCP 67/68** (UDP); **SSH 22**; **Telnet 23** (clear text, avoid); **SMTP 25** (mail between servers), **587** (submission from clients with authentication) and **465**; **POP3 110**, **IMAP 143** and their TLS versions **995** and **993**; **FTP 20/21** (clear text), **SFTP over SSH 22** and **FTPS 990**; **TFTP 69** (no authentication, for device firmware); **NTP 123** (time); **SNMP 161/162**; **LDAP 389** and **LDAPS 636**; **RDP 3389**; **SMB 445**; **syslog 514**; **Kerberos 88**.

The security habit: for each clear-text protocol, know the encrypted replacement (Telnet to SSH, FTP to SFTP, HTTP to HTTPS, POP3 and IMAP to their TLS ports, SNMP v1/v2c to v3, LDAP to LDAPS). **Time** matters more than people expect: certificates, Kerberos and log correlation all break when clocks drift, so every device should use NTP. A service is **reachable** only if it is listening, the host firewall allows it and every network firewall between allows it, and `ss -tulpn` shows what is listening on a Linux host.

- **Know the ports:** web, DNS, mail, file transfer, remote access, management
- **Clear text versus secure:** Telnet/SSH, FTP/SFTP, HTTP/HTTPS, SNMPv2c/v3
- **NTP:** time is a dependency of TLS, Kerberos and logs
- **Listening, host firewall, network firewall:** all three must allow it

<!-- flow: Client:laptop|Port:key|Service:server|Reply:check -->
<!-- say: A client connects to a port. | The port identifies the service. | The service handles the request. | The reply returns. -->
<!-- ex: 0 -->
<!-- q: Which port is HTTPS? | port = ___
print(port) | 443 | HTTP is 80. -->

<!-- simple: A service is a program waiting at a numbered door (a port). Knowing the usual door numbers tells you what is running, and which ones talk in plain text that anyone on the path can read. -->
<!-- deep: A port plus a transport names a service: HTTP 80, HTTPS 443, SSH 22, DNS 53, SMTP 25, IMAP 143, SNMP 161. Telnet (23), FTP (21) and plain HTTP send credentials and data in clear text, so replace them with SSH, SFTP and HTTPS. -->

### DNS records and resolution
**DNS** translates names to addresses through a hierarchy. A client asks a **recursive resolver** (your ISP, company or a public service), which asks a **root server**, then the **TLD server** (.ng, .com), then the domain's **authoritative server**, and caches each answer for its **TTL**. A hosts file or local cache is checked first. Record types: **A** (name to IPv4), **AAAA** (name to IPv6), **CNAME** (alias to another name; cannot sit at the zone apex), **MX** (mail servers with priority, lower number first), **NS** (the zone's name servers), **PTR** (address back to name, for reverse lookups), **TXT** (free text: SPF, DKIM, verification) and **SOA** (zone details and timers).

DNS is the cause of many outages that look like network faults: a TTL set too high delays a migration, a missing PTR breaks mail reputation, a stale cache serves the old address. Check with `dig` and compare the authoritative answer with the resolver's answer. DNS also needs defending: restrict who may use your resolver (open resolvers are abused for amplification attacks), enable **DNSSEC** to sign answers, and consider DNS over HTTPS or TLS to protect queries from eavesdroppers.

- **Resolution path:** resolver, root, TLD, authoritative, cached by TTL
- **Records:** A, AAAA, CNAME, MX, NS, PTR, TXT, SOA
- **Debug with dig:** compare authoritative and resolver answers
- **Defend:** no open resolvers, DNSSEC, encrypted DNS

<!-- flow: Ask resolver:laptop|Root and TLD:globe|Authoritative:server|Cache the answer:db -->
<!-- say: The client asks its resolver. | The resolver follows root and TLD referrals. | The authoritative server answers. | The resolver caches the result for the TTL. -->
<!-- ex: 1,2 -->
<!-- q: Which DNS record type maps a name to an IPv6 address? | record = '___'
print(record) | AAAA | Four As. -->

<!-- simple: DNS is a chain of phone books. Your resolver asks the root, then the top-level domain, then the owner's server, and remembers each answer for a set time so it need not ask again. -->
<!-- deep: A recursive resolver walks root, TLD, then the authoritative server. Record types: A and AAAA (addresses), CNAME (alias), MX (mail, with priority), TXT (text, used by SPF), NS and PTR. The TTL sets how long an answer is cached; an NXDOMAIN means the name does not exist. -->

### Email and its authentication
Email uses **SMTP** to move messages between servers and from clients, and **IMAP** (messages stay on the server, synchronised across devices) or **POP3** (download and usually delete) so users can read them. A sending server finds the recipient's server through the domain's **MX** records. Plain SMTP lets anyone claim any sender, so three DNS records prove a message is real. **SPF** lists the servers allowed to send for the domain. **DKIM** signs messages with a private key and publishes the public key in DNS. **DMARC** tells receivers what to do when SPF or DKIM fail to align with the visible From address (none, quarantine or reject) and where to send reports.

Setting these up correctly is one of the most useful skills for a small-business network admin: it keeps your mail out of spam folders and stops others forging your domain. Add TLS for transport, authenticated submission on port 587, rate limits to contain compromised accounts, and keep a PTR record that matches the sending IP.

- **SMTP sends, IMAP syncs, POP3 downloads**
- **MX:** where mail for a domain goes
- **SPF, DKIM, DMARC:** who may send, a signature, and what to do on failure
- **Add TLS, authenticated submission, and a matching PTR**

<!-- flow: Sender:laptop|SMTP server:server|DNS checks SPF DKIM:globe|Inbox:check -->
<!-- say: A user sends a message. | The server delivers it by SMTP. | The receiver checks SPF, DKIM and DMARC in DNS. | It is accepted or rejected. -->
<!-- ex: 2 -->
<!-- q: Which record tells receivers what to do when SPF and DKIM fail? | record = '___'
print(record) | DMARC | It sets the policy. -->

<!-- simple: Email servers pass messages by SMTP and you read them by IMAP or POP3. Because anyone can claim to be anyone, domains publish records saying which servers may send for them and sign messages. -->
<!-- deep: SPF lists allowed sending IPs in a TXT record, DKIM signs messages with a key published in DNS, and DMARC tells receivers what to do when SPF or DKIM alignment fails. Use TLS between servers and clients. -->

### Monitoring: SNMP, syslog, flow data and packet capture
Monitoring gives you four complementary views. **SNMP** (Simple Network Management Protocol) lets a manager **poll** devices for counters (interface bytes, errors, CPU, temperature) identified by **OIDs**, and lets devices send **traps** when something happens. Use **SNMPv3** with authentication and encryption; v1 and v2c send a community string in clear text. **Syslog** collects log messages with a **facility** and a **severity** from 0 (emergency) to 7 (debug); ship logs to a central server so they survive a failed device and can be correlated. **Flow data** (NetFlow, sFlow, IPFIX) summarises conversations (who talked to whom, on which ports, how many bytes), which answers 'what is using the bandwidth' without storing every packet. **Packet capture** (tcpdump, Wireshark) is the microscope for the final detail.

What to watch: **availability** (is it up), **utilisation** (percent of capacity), **errors and discards** (CRC errors mean a bad cable, discards mean congestion), **latency, jitter and loss**, and device health. Alert on conditions that need a human, and tune out noise, or the real alert will be ignored.

- **SNMP:** poll counters by OID, traps for events; use v3
- **Syslog:** severity 0 to 7, central collection
- **Flow data:** who is using the bandwidth
- **Capture:** the last-resort microscope

<!-- flow: Devices:server|Collect SNMP syslog flow:db|Dashboards and alerts:chart|Human acts:user -->
<!-- say: Devices expose counters and logs. | A collector gathers them. | Dashboards and alerts show what matters. | An engineer investigates. -->
<!-- ex: 3,4 -->
<!-- q: What is the most severe syslog level number? | most_severe = ___
print(most_severe) | 0 | Emergency. -->

<!-- simple: Four ways to watch a network: ask devices for counters (SNMP), read their diary (syslog), count conversations (flow data) and, as a last resort, listen to everything (packet capture). -->
<!-- deep: SNMP polls counters such as interface octets, and SNMPv3 adds authentication and encryption. Syslog collects event messages by severity. NetFlow or IPFIX summarise who talked to whom. Packet capture is the most detail and the most data, so use it for short, targeted looks. -->

### Baselines, thresholds and reading reports
A number alone means little: is 70 percent link utilisation normal? A **baseline** records what 'normal' looks like for each metric across hours, days and weeks, so you can spot what is different. Take it when the network is healthy and refresh it after major changes. Good practice is to track **averages, peaks and the 95th percentile** (the value below which 95 percent of samples fall), because averages hide spikes and maximums exaggerate one-off events. Many carriers bill on the 95th percentile.

Alerts should come from the baseline. A fixed threshold (alert above 80 percent utilisation) is simple. A **statistical threshold** (alert when a value is more than three standard deviations from the mean for that hour) adapts to patterns such as busy Monday mornings. Reports for managers should show **trends** and **capacity forecasts**: 'this link will reach 80 percent in about 10 weeks' is a better message than a graph. Agree **SLAs and SLOs** (for example 99.9 percent availability, which allows about 43 minutes of downtime per month) and measure against them.

- **Baseline:** what normal looks like, refreshed after changes
- **Average, peak, p95:** each tells a different story
- **Static and statistical alerts:** fixed limit versus deviation from normal
- **Reports:** trends, forecasts and SLA numbers

<!-- flow: Collect samples:db|Compute baseline:chart|Compare new data:eye|Alert on deviation:bell -->
<!-- say: Samples are collected over time. | A baseline is calculated. | New data is compared with it. | A large deviation raises an alert. -->
<!-- ex: 5,4 -->
<!-- q: How many minutes of downtime per 30-day month does 99.9 percent availability allow (to the nearest minute)? | minutes = 30 * 24 * 60 * (1 - 0.999)
print(round(minutes, ___)) | 0 | About 43 minutes. -->

<!-- simple: Normal differs for every network, so measure it. A baseline says what a quiet Tuesday looks like, so an alert fires when something is truly unusual rather than merely busy. -->
<!-- deep: A baseline stores mean, spread and percentiles over time. The 95th percentile is common for capacity planning. A z-score above 3 flags an outlier. Trends predict when a link will reach a threshold, for example 80 percent utilisation. -->

### Virtual networks, overlays and SDN
Virtualisation puts many virtual machines on one physical server. A **Type 1 hypervisor** runs directly on hardware (ESXi, KVM, Hyper-V) and is the data-centre standard; a **Type 2 hypervisor** runs on top of a normal operating system (VirtualBox, VMware Workstation) and suits laptops. Inside the host, a **virtual switch** connects VM network cards to each other and to physical NICs, and supports VLANs. Containers reach the network through bridges, namespaces and overlays ([Docker & Compose](#docker)).

Traditional VLANs are limited to 4094 segments and to one layer 2 domain. **Overlay networks** such as **VXLAN** wrap the original Ethernet frame in a UDP packet (port 4789) with a 24-bit **VNI** identifier, giving about 16 million segments over any routed network, at the cost of roughly 50 bytes of overhead per packet, so the underlay MTU must be raised. **Software-defined networking (SDN)** separates the **control plane** (decisions, run by a central controller) from the **data plane** (forwarding in switches), so policy is configured through APIs and automation, the same way you configure servers. Cloud virtual networks (VPCs) are SDN offered as a service.

- **Type 1 and Type 2 hypervisors:** bare metal versus hosted
- **Virtual switch:** connects VMs and uplinks
- **VXLAN:** layer 2 over layer 3, 24-bit VNI, about 50 bytes overhead
- **SDN:** central control plane, programmable forwarding

<!-- flow: VM:laptop|Virtual switch:net|Overlay tunnel:globe|Remote VM:server -->
<!-- say: A VM sends a frame. | The virtual switch handles it. | The overlay wraps it for the underlay. | The remote host unwraps it for the other VM. -->
<!-- ex: 8 -->
<!-- q: How many bits is the VXLAN network identifier? | bits = ___
print(bits, 'bits ->', 2 ** bits, 'segments') | 24 | About 16 million. -->

<!-- simple: Virtual machines share one physical server, and virtual networks stretch layer 2 over layer 3 with overlays. Software-defined networking separates the brain that decides from the boxes that forward. -->
<!-- deep: A Type 1 hypervisor runs on hardware, and a virtual switch connects VMs. VXLAN wraps Ethernet frames in UDP with 50 bytes of overhead, so the underlay MTU must be larger. SDN splits the control plane from the data plane. -->

### Storage networking, cloud connectivity and VPNs
**NAS** (network attached storage) shares files over the network with **NFS** or **SMB**; clients see a shared folder. A **SAN** (storage area network) presents raw block storage that servers treat like a local disk, over **Fibre Channel** or **iSCSI** (SCSI over IP, often on a dedicated VLAN with jumbo frames). Use NAS for shared files and SAN for databases and virtual machine disks.

The cloud adds **IaaS, PaaS and SaaS** service models and **public, private and hybrid** deployment models. To connect a site to a cloud network you choose among an **internet VPN** (IPsec site-to-site, quick and cheap), a **dedicated connection** (a private circuit into the cloud provider, steadier and costlier) and **peering** between virtual networks. Inside the cloud you control traffic with subnets, route tables, **security groups** (stateful, per instance) and **network ACLs** (stateless, per subnet), and reach the internet through a NAT gateway or internet gateway ([AWS for DevOps](#aws)).

A **VPN** extends a private network across an untrusted one. **Site-to-site** VPNs join two networks (IPsec). **Remote-access** VPNs connect a user (TLS-based clients, IPsec or WireGuard). Choose a **split tunnel** to send only company traffic through the VPN, or a **full tunnel** to send everything. Use strong authentication and keep the VPN device patched, because it faces the internet.

- **NAS:** files (NFS, SMB); **SAN:** blocks (Fibre Channel, iSCSI)
- **Cloud models:** IaaS, PaaS, SaaS; public, private, hybrid
- **Cloud links:** internet VPN, dedicated line, peering
- **VPN:** site-to-site or remote access; split or full tunnel

<!-- flow: Site network:server|VPN tunnel:lock|Cloud edge:cloud|Cloud network:cloud -->
<!-- say: The site network sends traffic to the VPN device. | It is encrypted through the tunnel. | The cloud edge decrypts it. | It enters the cloud network. -->
<!-- ex: 3 -->
<!-- q: Which storage type presents raw blocks to a server? | type = '___'   # SAN or NAS
print(type) | SAN | NAS shares files. -->

<!-- simple: Network storage shares files over the network (NAS) or presents raw disk blocks (SAN). Cloud connects through VPNs or private links, with the same ideas of segmentation and least access. -->
<!-- deep: NAS uses NFS or SMB for files, SAN presents block devices over Fibre Channel or iSCSI. Site-to-site VPNs (IPsec) and remote-access VPNs protect traffic over the internet, and private cloud links give more predictable performance. -->

### Network security controls, firewalls and troubleshooting method
**Defence in depth** means several layers so that no single failure is fatal: a perimeter firewall, **segmentation** into zones (**DMZ** for public servers, internal, management), host firewalls, authentication on every port (**802.1X**), encryption, logging, and patching. **Firewalls** come in types: **packet filters** (stateless, match each packet on address and port), **stateful** firewalls (track connections, so replies are allowed automatically), **next-generation** firewalls (also identify applications and users and inspect content) and **web application firewalls** (protect HTTP services). Rules in an **ACL** are checked **top to bottom, the first match wins**, and everything not allowed is denied by the **implicit deny** at the end; put specific rules first, keep the list short and comment why each rule exists. **IDS** detects, **IPS** blocks. **Zero trust** removes the idea of a trusted inside: every request is authenticated and authorised, whatever network it comes from.

When something breaks, follow a **method**: (1) identify the problem and gather information, (2) establish a theory of probable cause, (3) test the theory, (4) plan the fix and its impact, (5) implement it or escalate, (6) verify the system works and add preventive measures, (7) **document** findings and actions. Question the user, check what changed recently, and change one thing at a time. Keep **documentation** current: a topology diagram, an IP and VLAN plan, device inventory and configuration backups, cabling labels, and a **change log**, so the next engineer (often you in six months) starts from facts.

- **Defence in depth:** segmentation, host and network firewalls, 802.1X, logging
- **ACL rules:** first match wins, implicit deny, specific first
- **Zero trust:** authenticate every request
- **Method:** identify, theory, test, plan, fix, verify, document

<!-- flow: Identify:eye|Theory and test:gear|Fix:check|Document:doc -->
<!-- say: Identify the problem and gather facts. | Form a theory and test it. | Implement the fix. | Document what you found and did. -->
<!-- ex: 6,7 -->
<!-- q: In a rule list, which matching rule is applied? | applied = 'the ___ match'
print(applied) | first | Rules are read from the top. -->

<!-- simple: Defence in depth means several locks, not one. Firewalls check rules top to bottom, deny anything not allowed, and remember connections so replies can come back in. -->
<!-- deep: Layers: perimeter firewall, segmentation into zones, host controls, monitoring and least privilege. Rules are matched first-to-last with an implicit deny at the end. A stateful firewall records connections so replies are allowed without a separate rule. Troubleshoot methodically: define the problem, test layer by layer, change one thing at a time, document. -->

## Commands and examples
### Ports and their secure replacements
A lookup you can extend, used to audit a list of listening services for clear-text protocols.
```python
PORTS = {  # port: (service, secure replacement or None)
    20: ("FTP data", "SFTP (22)"), 21: ("FTP", "SFTP (22)"), 22: ("SSH / SFTP", None), 23: ("Telnet", "SSH (22)"),
    25: ("SMTP", "SMTP over TLS (587/465)"), 53: ("DNS", None), 67: ("DHCP server", None), 69: ("TFTP", "SFTP (22)"),
    80: ("HTTP", "HTTPS (443)"), 110: ("POP3", "POP3S (995)"), 123: ("NTP", None), 143: ("IMAP", "IMAPS (993)"),
    161: ("SNMP", "SNMPv3"), 389: ("LDAP", "LDAPS (636)"), 443: ("HTTPS", None), 445: ("SMB", None), 3389: ("RDP", None),
}
listening = [22, 80, 23, 443, 3389, 161, 8080, 21]       # what a scan of one server returned
for p in listening:
    svc, better = PORTS.get(p, ("unknown", None))
    flag = f"CLEAR TEXT: use {better}" if better and p not in (25,) else ("review exposure" if p in (445, 3389) else "ok")
    print(f"{p:5d} {svc:12s} {flag}")
```
Expected: Telnet, FTP, HTTP and SNMP are flagged with replacements, RDP is flagged for exposure review, and SSH and HTTPS are fine; 8080 is reported as unknown because it is not in the table.

**Predict first.** Which ports does the audit mark as clear text? <details><summary>Check your prediction</summary>80, 23, 161 and 21 (HTTP, Telnet, SNMP, FTP), each with its secure replacement; 3389 (RDP) is marked for exposure review. I ran it and it printed that list.</details>

**Trace it.**
1. Look up each port.
2. If it is a clear-text service, suggest the replacement.
3. Flag remote desktop for review.
4. Mark unknown ports ok.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
PORTS = {23: ('Telnet', 'use SSH (___)')}
```
<details><summary>Check the blanks</summary><code>22</code></details>

### A DNS resolver with a cache
A tiny zone, a recursive lookup that follows CNAMEs, MX records sorted by priority, and a TTL cache driven by a fake clock.
```python
ZONE = {
    ("www.example.ng", "CNAME"): ("web.example.ng", 300),
    ("web.example.ng", "A"): ("203.0.113.10", 60),
    ("example.ng", "MX"): [(20, "mail2.example.ng"), (10, "mail1.example.ng")],
    ("mail1.example.ng", "A"): ("203.0.113.25", 3600),
}
class Resolver:
    def __init__(self): self.cache, self.now, self.queries = {}, 0, 0
    def lookup(self, name, rtype, depth=0):
        key = (name, rtype)
        if key in self.cache and self.cache[key][1] > self.now: return self.cache[key][0]   # cached and not expired
        self.queries += 1                                                 # a real query to the authoritative server
        if (name, "CNAME") in ZONE and rtype != "CNAME" and depth < 5:
            target, ttl = ZONE[(name, "CNAME")]
            ans = self.lookup(target, rtype, depth + 1)
        elif key in ZONE:
            ans, ttl = ZONE[key] if isinstance(ZONE[key], tuple) else (sorted(ZONE[key]), 300)
        else:
            return "NXDOMAIN"
        self.cache[key] = (ans, self.now + ttl)
        return ans

r = Resolver()
print("www ->", r.lookup("www.example.ng", "A"), "| authoritative queries so far:", r.queries)
print("again ->", r.lookup("www.example.ng", "A"), "| queries:", r.queries, "(served from cache)")
r.now += 61
print("after 61 s ->", r.lookup("web.example.ng", "A"), "| queries:", r.queries, "(the 60 s TTL expired)")
print("MX in priority order:", r.lookup("example.ng", "MX"))
print("missing name ->", r.lookup("nope.example.ng", "A"))
```
Expected: the CNAME is followed to the A record, the second lookup is cached, the 60 second record is fetched again after 61 seconds, MX records are listed lowest priority number first, and an unknown name returns NXDOMAIN.

**Predict first.** Why does the third lookup make a new authoritative query? <details><summary>Check your prediction</summary>Because 61 seconds passed and the cached answer's TTL was 60 seconds, so it expired. The second lookup came from the cache and the count stayed at 2. I ran it and it printed that, plus NXDOMAIN for a missing name.</details>

**Trace it.**
1. Look in the cache first.
2. If missing or expired, ask the zone.
3. Follow CNAMEs.
4. Store with an expiry time.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if entry and now < entry.___: return entry.value
```
<details><summary>Check the blanks</summary><code>expires</code></details>

### Check a sender against an SPF record
Parse an SPF TXT record and decide whether a sending IP is allowed. (Includes and redirects are skipped in this simplified version.)
```python
import ipaddress

SPF = "v=spf1 ip4:203.0.113.0/24 ip4:198.51.100.7 include:_spf.google.com -all"
QUALIFIER = {"+": "pass", "-": "fail", "~": "softfail", "?": "neutral"}

def check_spf(record, ip):
    ip = ipaddress.ip_address(ip)
    for term in record.split()[1:]:
        q = QUALIFIER.get(term[0], "pass")
        t = term.lstrip("+-~?")
        if t.startswith("ip4:") and ip in ipaddress.ip_network(t[4:], strict=False): return q, f"matched {t}"
        if t.startswith("include:"): continue                  # a real checker would resolve this record too
        if t == "all": return q, "default for everyone else"
    return "neutral", "no mechanism matched"

for ip in ("203.0.113.55", "198.51.100.7", "192.0.2.1"):
    print(ip, "->", check_spf(SPF, ip))
```
Expected: the first two addresses pass, and an unlisted address fails because the record ends in -all (a hard fail).

**Predict first.** Why does 192.0.2.1 fail? <details><summary>Check your prediction</summary>It matches no ip4 mechanism, so the record's final rule for everyone else applies, and it printed fail. The first two IPs matched an ip4 network and an ip4 address. Includes and redirects are skipped in this simplified version.</details>

**Trace it.**
1. Split the record into terms.
2. Check each ip4 against the sender.
3. First match decides.
4. Otherwise apply the default.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if ip in ipaddress.ip_network(value, strict=___): return 'pass'
```
<details><summary>Check the blanks</summary><code>False</code></details>

### Parse syslog and summarise by severity
Turn raw log lines into counts by host and severity and find repeated authentication failures.
```python
import re, collections

SEVERITY = ["emergency", "alert", "critical", "error", "warning", "notice", "info", "debug"]
LOGS = """<34>Dec 18 09:01:12 sw1 %LINK-3: Interface Gi0/3 changed state to down
<30>Dec 18 09:01:15 fw1 sshd[812]: Failed password for root from 203.0.113.99 port 51544
<30>Dec 18 09:01:17 fw1 sshd[812]: Failed password for root from 203.0.113.99 port 51562
<30>Dec 18 09:01:19 fw1 sshd[812]: Failed password for admin from 203.0.113.99 port 51580
<38>Dec 18 09:02:00 r1 OSPF: neighbour 10.0.0.2 is Full
<28>Dec 18 09:02:30 sw1 duplex mismatch detected on Gi0/7
<30>Dec 18 09:03:00 fw1 sshd[815]: Accepted publickey for deploy from 10.0.0.50 port 40022"""

by_host, by_sev, fails = collections.Counter(), collections.Counter(), collections.Counter()
for line in LOGS.splitlines():
    m = re.match(r"<(\d+)>(\w+ \d+ [\d:]+) (\S+) (.*)", line)
    pri, ts, host, msg = int(m[1]), m[2], m[3], m[4]
    sev = pri % 8                                   # PRI = facility x 8 + severity
    by_host[host] += 1; by_sev[SEVERITY[sev]] += 1
    f = re.search(r"Failed password for (\S+) from (\S+)", msg)
    if f: fails[f[2]] += 1
print("by severity:", dict(by_sev))
print("by host:", dict(by_host))
for ip, n in fails.items():
    if n >= 3: print(f"ALERT: {n} failed logins from {ip} within a minute")
```
Expected: three failed SSH logins from 203.0.113.99 produce an alert, and severity counts show one critical, one warning and five info entries (PRI mod 8 gives the severity).

**Predict first.** What triggers the failed-login alert? <details><summary>Check your prediction</summary>Three failed logins from 203.0.113.99 within a minute. The summary counted 1 critical, 1 warning and 5 info messages. I ran it and it printed that.</details>

**Trace it.**
1. Parse each line with a regex.
2. Count by severity and host.
3. Group failures by source IP.
4. Alert when the count in a minute reaches three.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if len(recent[ip]) >= ___: alert
```
<details><summary>Check the blanks</summary><code>3</code></details>

### SNMP counters to utilisation
Interface counters only go up, and 32-bit counters wrap around. Turn two samples into a utilisation percentage, handling the wrap.
```python
WRAP = 2 ** 32

def utilisation(octets_t0, octets_t1, seconds, link_bps):
    delta = (octets_t1 - octets_t0) % WRAP              # the modulo handles a counter that wrapped
    return delta * 8 / (seconds * link_bps) * 100

link = 100e6                                            # a 100 Mbps interface
samples = [(0, 3_800_000_000), (60, 4_250_000_000), (120, 655_032_704), (180, 955_032_704)]   # the counter wraps between 60 s and 120 s
for (t0, c0), (t1, c1) in zip(samples, samples[1:]):
    u = utilisation(c0, c1, t1 - t0, link)
    naive = (c1 - c0) * 8 / ((t1 - t0) * link) * 100        # what you get if you forget the wrap
    print(f"{t0:3d}s to {t1:3d}s: {u:5.1f}% utilised (naive subtraction says {naive:7.1f}%)" + ("   <-- over 80%, alert" if u > 80 else ""))
```
Expected: 60.0, 93.3 and 40.0 percent. The middle interval spans the counter wrap, so naive subtraction shows a large negative number while the modulo gives the right answer, and only the 93.3 percent interval raises the alert.

**Predict first.** Why does naive subtraction give -479 percent in the second interval? <details><summary>Check your prediction</summary>The 32-bit counter wrapped around, so the second sample is smaller than the first. Adding the counter's range back gives the true 93.3 percent. I ran it and it printed both numbers.</details>

**Trace it.**
1. Read two counter samples.
2. Subtract.
3. If negative, add the wrap value.
4. Convert to a percentage of link capacity.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
delta = b - a
if delta < 0: delta += ___
```
<details><summary>Check the blanks</summary><code>WRAP</code></details>

### Baselines, percentiles and anomalies
Compute a baseline for a metric, the 95th percentile, and flag a value that is far outside normal.
```python
import statistics, random

rng = random.Random(7)
normal = [round(rng.gauss(300, 40)) for _ in range(500)]          # outbound Mbps samples over normal weeks
mean, sd = statistics.mean(normal), statistics.pstdev(normal)
p95 = sorted(normal)[int(0.95 * len(normal)) - 1]
print(f"baseline: mean {mean:.0f}, stdev {sd:.0f}, 95th percentile {p95}, max {max(normal)}")

for value in (310, 380, 450, 900):
    z = (value - mean) / sd
    print(f"{value:4d} Mbps  z={z:5.1f}  " + ("ANOMALY (more than 3 standard deviations)" if abs(z) > 3 else "normal"))

def forecast_weeks(current, growth_per_week, capacity, limit=0.8):
    return (capacity * limit - current) / growth_per_week
print("link at 600 of 1000 Mbps growing 15 Mbps/week reaches 80% in", round(forecast_weeks(600, 15, 1000)), "weeks")
```
Expected: a baseline around 300 Mbps with a standard deviation near 40, ordinary values judged normal, 450 flagged as anomalous and 900 flagged strongly, and a capacity forecast of 13 weeks.

**Predict first.** What counts as an anomaly in this baseline, and why is 380 Mbps normal? <details><summary>Check your prediction</summary>More than 3 standard deviations from the mean. 380 has z of 2.0 so it is normal, while 450 (z 3.7) and 900 (z 14.7) are anomalies. At 15 Mbps per week growth, 600 of 1000 Mbps reaches 80 percent in about 13 weeks. I ran it.</details>

**Trace it.**
1. Compute mean and stdev.
2. Compute the 95th percentile.
3. Compute z for each new value.
4. Project growth to a threshold.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
z = (value - mean) / ___
```
<details><summary>Check the blanks</summary><code>stdev</code></details>

### A firewall rule list and a stateful table
First match wins, implicit deny at the end, and a state table that lets replies back in without a separate rule.
```python
import ipaddress

RULES = [  # (action, source, destination port or None)
    ("deny", "10.0.0.66/32", None), ("allow", "10.0.0.0/24", 443), ("allow", "10.0.0.0/24", 53),
    ("allow", "10.0.0.0/16", 22), ("deny", "0.0.0.0/0", 23),
]
def acl(src, port):
    for action, net, p in RULES:
        if ipaddress.ip_address(src) in ipaddress.ip_network(net) and p in (None, port): return action, (action, net, p)
    return "deny", "implicit deny"

for src, port in [("10.0.0.5", 443), ("10.0.0.66", 443), ("10.0.9.9", 22), ("10.0.0.5", 23), ("192.0.2.9", 80)]:
    print(f"{src:10s} -> {port:4d}: {acl(src, port)}")

state = set()                                                          # stateful: remember outbound connections
def outbound(src, sport, dst, dport): state.add((dst, dport, src, sport)); return "allowed out"
def inbound(src, sport, dst, dport): return "allowed (reply to a known connection)" if (src, sport, dst, dport) in state else "dropped (no state)"
outbound("10.0.0.5", 51000, "198.51.100.7", 443)
print("reply:", inbound("198.51.100.7", 443, "10.0.0.5", 51000))
print("unsolicited:", inbound("198.51.100.7", 443, "10.0.0.5", 52000))
```
Expected: 10.0.0.66 is denied by its specific rule even though a later rule would allow it (move that deny below the allow and watch the result change), anything unmatched hits the implicit deny, and only the reply to an outbound connection is let back in.

**Predict first.** Why is 10.0.0.66 denied while 10.0.0.5 is allowed on port 443? <details><summary>Check your prediction</summary>The rules are checked top to bottom and the first match wins; the deny for 10.0.0.66 sits above the broader allow. A packet matching nothing hits the implicit deny. The reply was allowed because the state table had the connection. I ran it.</details>

**Trace it.**
1. Check rules in order.
2. First match decides.
3. No match means implicit deny.
4. Replies match the state table.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
for rule in RULES:
    if matches(rule, pkt): return rule
return 'implicit ___'
```
<details><summary>Check the blanks</summary><code>deny</code></details>

### VoIP bandwidth, jitter and an overlay's overhead
Compute the real bandwidth of a G.711 call, the RFC 3550 jitter estimate from packet arrival times, and the size of a VXLAN packet.
```python
payload = 160                                                  # G.711, 20 ms of audio = 160 bytes
for name, extra in (("IP+UDP+RTP only", 20 + 8 + 12), ("on Ethernet", 20 + 8 + 12 + 18)):
    size = payload + extra
    print(f"G.711 {name:16s}: {size} bytes x 50 packets/s = {size * 8 * 50 / 1000:.1f} kbps per direction")

def jitter(arrivals_ms, interval_ms=20):
    j, prev = 0.0, None
    for i, a in enumerate(arrivals_ms):
        transit = a - i * interval_ms
        if prev is not None: j += (abs(transit - prev) - j) / 16     # RFC 3550 smoothing
        prev = transit
    return j
smooth = [i * 20 + 5 for i in range(50)]
bumpy = [i * 20 + 5 + (12 if i % 7 == 0 else 0) for i in range(50)]
print(f"jitter smooth {jitter(smooth):.2f} ms | bumpy {jitter(bumpy):.2f} ms | guideline: keep one-way delay under 150 ms, jitter under 30 ms, loss under 1%")

inner = 1500 + 14                                              # an inner Ethernet frame (payload + header)
vxlan = inner + 8 + 8 + 20 + 14                                # VXLAN + UDP + outer IP + outer Ethernet
print(f"VXLAN: inner frame {inner} bytes -> outer packet {vxlan} bytes, overhead {vxlan - inner} bytes; set the underlay MTU to at least {1500 + 50}")
```
Expected: about 80 kbps per call at the IP layer and 87 kbps with Ethernet framing, near-zero jitter for steady arrivals and a larger value for bumpy ones, and 50 bytes of VXLAN overhead.

**Predict first.** How much bandwidth does one G.711 call use, and what does VXLAN add? <details><summary>Check your prediction</summary>About 80 kbps per direction at the IP level and 87.2 kbps on Ethernet (50 packets a second). VXLAN adds 50 bytes, so the underlay MTU should be at least 1550. I ran it and printed those.</details>

**Trace it.**
1. Packet size times packets per second.
2. Add Ethernet overhead.
3. Estimate jitter from arrival times.
4. Add VXLAN outer headers.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
kbps = size_bytes * ___ * 8 / 1000
```
<details><summary>Check the blanks</summary><code>pps</code></details>

### Everyday service and monitoring commands on Ubuntu
A quick service check, DNS investigation, certificate check and a look at logs, for your own machines.
```bash
sudo ss -tulpn                                         # what is listening, on which port, owned by which program
dig +short example.com A                               # a record lookup
dig +short example.com MX                              # mail servers
dig +short TXT example.com                             # SPF and verification records
dig @1.1.1.1 example.com +trace | tail -5              # follow the delegation chain from the root
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null | openssl x509 -noout -dates -issuer
chronyc tracking                                       # is the clock synchronised? (sudo apt install chrony)
journalctl -p warning --since "1 hour ago" | tail -20  # recent warnings and worse
```
Not run here: it needs internet access and your own system's services. Read each result and say which layer of the stack it tells you about.

**Predict first.** Which command lists the listening services and the programs behind them? <details><summary>Check your prediction</summary><code>sudo ss -tulpn</code>. Not run here: it needs a real machine with services running.</details>

**Trace it.**
1. List listeners.
2. Query DNS.
3. Check a certificate.
4. Read logs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ss -___
dig example.com MX +short
```
<details><summary>Check the blanks</summary><code>tulpn</code></details>

## Try it
### Lab 1: Map and document a small network
Goal: make the documentation you wish you had.
1. Draw your home or lab network with devices, VLANs and addresses.
2. Write an IP and VLAN table, a port list for each server and a short change log.
3. Hand it to a friend and ask them to find the default gateway and the DNS server from it alone.

**Verify:** a stranger answers from the document without asking you anything.

### Lab 2: Authenticate a domain's email
Goal: set up SPF, DKIM and DMARC records.
1. With a domain you own, publish an SPF record listing your mail provider.
2. Enable DKIM at the provider and publish its key.
3. Start DMARC with p=none and a report address, then move to quarantine after checking reports.

**Verify:** a test message shows spf=pass, dkim=pass and dmarc=pass in its headers. Not run here: it needs your own domain.

### Lab 3: Build a baseline and an alert
Goal: turn raw counters into a useful alert.
1. Poll an interface counter or collect load average every minute for a day (a script and cron is enough).
2. Compute mean, stdev and p95 per hour.
3. Write an alert rule and test it with a deliberate load spike.

**Verify:** your alert fires on the spike and stays quiet on normal busy hours.

### Lab 4: Review a firewall
Goal: reduce a rule list safely.
1. Take the ACL example and add ten more rules, including two that shadow others and one that is never used.
2. Find the shadowed rules by reasoning about the order.
3. Rewrite the list shorter, with comments, and re-test the same packets.

**Verify:** the shorter list gives identical decisions for your test packets.

### Lab 5: Run the troubleshooting method
Goal: practise the seven steps on a staged fault.
1. Ask a friend to break one thing (wrong gateway, blocked port, bad DNS) without telling you.
2. Follow the seven steps and write each down.
3. Document the root cause and the prevention.

**Verify:** your notes show a theory, a test, a fix and a verification, and the cause matches what your friend changed.

## Common mistakes
- **Leaving clear-text management protocols on** — Telnet, SNMPv2c and FTP leak credentials → use SSH, SNMPv3 and SFTP.
- **Forgetting NTP** — certificate errors and unreadable logs follow clock drift → synchronise everything to NTP.
- **No SPF, DKIM or DMARC** — your mail lands in spam and your domain is easy to forge → publish all three.
- **Alerting on everything** — important alerts drown in noise → alert on what needs a human.
- **No baseline** — nobody can say if today is abnormal → measure when the network is healthy.
- **Rule lists nobody understands** — shadowed and unused rules hide mistakes → comment, review and remove.
- **Changing many things at once while troubleshooting** — you cannot tell what fixed or broke it → change one thing, test, record.
- **No documentation or backups** — a failed device costs days → keep diagrams, IP plans and config backups.
- **Trusting the 'inside'** — a single stolen laptop reaches everything → segment and authenticate every request.

## Security notes
- **Defence in depth** — no single control is enough; combine segmentation, firewalls, authentication, encryption, logging and patching.
- **Protect management planes** — put device management on its own network, use MFA and SSH keys, and log every login.
- **Collect and protect logs** — send logs off the device; an attacker will try to erase local logs.
- **Patch edge devices first** — VPN gateways and firewalls face the internet and are targeted quickly after a vulnerability is published.
- **Secure DNS and email** — restrict resolvers, enable DNSSEC where you host zones, and enforce DMARC to stop spoofing of your domain.
- **Scan and test only what you own or are authorised to test** — keep written permission for any penetration test.
- **Back up configuration and treat it as a secret** — configs contain keys, community strings and topology.

## Interview questions
**Q:** Walk through what happens when you type a URL, at the DNS level.
**A:** The browser checks its cache and the operating system, then asks the configured recursive resolver. The resolver, if it has no cached answer, asks a root server, then the TLD server, then the domain's authoritative server, caches the answer for its TTL and returns the address. The browser then connects to that address.

**Q:** What are SPF, DKIM and DMARC?
**A:** SPF lists the servers allowed to send mail for a domain. DKIM signs messages so receivers can verify they were not altered and came from the domain. DMARC ties them to the visible From address and tells receivers whether to monitor, quarantine or reject failures.

**Q:** How do you decide if a network issue is real or normal?
**A:** Compare current metrics with a baseline for the same time of day and week. A fixed threshold catches obvious overload, and a statistical threshold catches unusual deviation. Then check logs and flow data for what changed.

**Q:** Explain the difference between a stateless and a stateful firewall.
**A:** A stateless filter evaluates each packet alone against the rules, so return traffic needs its own rule. A stateful firewall tracks connections, so a reply to an allowed outbound connection is permitted automatically and unsolicited inbound traffic is dropped.

**Q:** What are the steps of a good troubleshooting method?
**A:** Identify the problem, form a theory, test it, plan the fix and its impact, implement or escalate, verify and add preventive measures, and document the findings and actions.

## Quiz
### Which port does HTTPS normally use?
- [ ] 80
- [x] 443
- [ ] 8080
- [ ] 22
> HTTPS is on TCP 443.

### Which protocol should replace Telnet?
- [ ] FTP
- [x] SSH
- [ ] SNMP
- [ ] TFTP
> SSH provides encrypted remote access.

### Which DNS record type holds the mail servers for a domain?
- [ ] A
- [ ] CNAME
- [x] MX
- [ ] PTR
> MX records list mail servers by priority.

### Which DNS record maps an address back to a name?
- [x] PTR
- [ ] SOA
- [ ] NS
- [ ] TXT
> PTR is the reverse lookup record.

### Which email record lists the servers allowed to send for a domain?
- [ ] DKIM
- [ ] DMARC
- [x] SPF
- [ ] MX
> SPF is the allowed-senders list.

### What is the most severe syslog severity level?
- [x] 0 (emergency)
- [ ] 3 (error)
- [ ] 6 (info)
- [ ] 7 (debug)
> Severity runs from 0 emergency down to 7 debug.

### What is a baseline used for?
- [ ] Encrypting logs
- [x] Knowing what normal looks like so abnormal stands out
- [ ] Replacing monitoring
- [ ] Setting IP addresses
> A baseline provides the reference for alerts and forecasts.

### In an ACL, when a packet matches an early rule, what happens?
- [ ] All rules still run
- [x] The first matching rule is applied and processing stops
- [ ] The last rule wins
- [ ] The packet is always logged and dropped
> ACLs are evaluated top to bottom and the first match wins.

### What does VXLAN add to a frame?
- [ ] A VLAN tag only
- [x] A UDP-based outer packet with a 24-bit network identifier
- [ ] A TCP handshake
- [ ] Nothing
> VXLAN encapsulates frames in UDP with a 24-bit VNI.

### Which is the correct first step of the troubleshooting method?
- [ ] Replace hardware
- [x] Identify the problem and gather information
- [ ] Reboot everything
- [ ] Write the report
> Start by understanding the problem and gathering facts.

### Recall (Reliable Delivery and TCP): which protocol would DNS normally use for a short query?
- [ ] TCP
- [x] UDP
- [ ] ICMP
- [ ] ARP
> DNS queries are small and usually use UDP port 53, with TCP as a fallback.

### Recall (Routing and WAN): which part of the VXLAN problem relates to MTU?
- [ ] The TTL
- [x] The 50-byte overlay overhead
- [ ] The DHCP lease
- [ ] The ARP cache
> Extra headers make the outer packet bigger, so the underlay MTU must grow.

### Recall (IP Addressing, DHCP and NAT): what does a NAT table do for replies?
- [ ] Encrypts them
- [ ] Drops them
- [x] Maps the translated port back to the private host
- [ ] Changes the MAC
> PAT matches replies by the translated port.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Ports | 80/443 web, 53 DNS, 22 SSH, 25/587 mail send, 110/143 and 995/993 mail read, 161 SNMP, 389/636 LDAP, 3389 RDP, 123 NTP |
| DNS | A, AAAA, CNAME, MX, NS, PTR, TXT, SOA; resolver, root, TLD, authoritative; TTL caching |
| Email | SMTP send, IMAP sync, POP3 download; SPF allowed senders, DKIM signature, DMARC policy |
| Monitoring | SNMP counters and traps (v3), syslog severity 0 to 7, NetFlow or sFlow, packet capture |
| Baselines | Mean, peak, p95; static and statistical alerts; trend and capacity reports; 99.9% is about 43 min per month |
| Virtual and cloud | Type 1 and 2 hypervisors, vSwitch, VXLAN +50 bytes, SDN; NAS files, SAN blocks; site-to-site and remote-access VPN |
| Security | Defence in depth, segmentation, stateless, stateful, NGFW, WAF, first match wins, implicit deny, 802.1X, zero trust |
| Method | Identify, theory, test, plan, implement, verify, document; one change at a time |

## Go deeper
- RFC 1034 and RFC 1035 (DNS concepts and specification): https://www.rfc-editor.org/rfc/rfc1034 and https://www.rfc-editor.org/rfc/rfc1035
- RFC 7208 (SPF), RFC 6376 (DKIM) and RFC 7489 (DMARC): https://www.rfc-editor.org/rfc/rfc7208, https://www.rfc-editor.org/rfc/rfc6376 and https://www.rfc-editor.org/rfc/rfc7489
- RFC 3550 (RTP, including the jitter estimate) and RFC 7348 (VXLAN): https://www.rfc-editor.org/rfc/rfc3550 and https://www.rfc-editor.org/rfc/rfc7348
- RFC 5424 (syslog protocol): https://www.rfc-editor.org/rfc/rfc5424
- freeCodeCamp, Computer Networking Course: Network Engineering (network services, monitoring, virtualisation, security): https://www.youtube.com/watch?v=qiQR5rTSshw
- [Networking Essentials](#networking), [Network Troubleshooting](#network-troubleshooting), [AWS for DevOps](#aws) (AWS networking), [Kubernetes](#kubernetes) and the other Network Engineering modules in this hub.
