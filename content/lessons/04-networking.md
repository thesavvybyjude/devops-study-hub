---
id: networking
title: Networking Essentials
group: Foundations
order: 04
level: beginner → intermediate
time: 9h
summary: How computers find and talk to each other (IP, subnets, DNS, TCP, ports, TLS, firewalls) and how that carries into Docker, Kubernetes and cloud VPCs.
clear: true
---
## Overview
Networking is the plumbing under every DevOps task. When you SSH into a server, pull an image, call an API, open a security group port or expose a Kubernetes Service, you are using the same few ideas: addresses (IP), groups of addresses (subnets and CIDR), names (DNS), connections (TCP), doors (ports), and rules about who may use them (firewalls). Most "it does not work" tickets turn out to be one of these.

In the pipeline, networking sits between the server you have built (Linux, lesson 03) and everything you will deploy on it. Containers get virtual networks, Kubernetes adds Services and Ingress on top, and cloud providers wrap it all in VPCs, route tables and security groups. If you understand the base layer, the later layers are just the same ideas with new names.

After this lesson you will be able to: read and size a CIDR block by hand, design a public/private subnet layout, trace one web request from browser to server, debug connectivity with a repeatable ladder (`ip`, `ping`, `dig`, `ss`, `curl`, `tcpdump`), lock a server down with `ufw` and SSH keys, isolate containers with Docker networks, and explain how a Kubernetes Service and Ingress move traffic.

**You will be able to:**
- Read an IPv4 address with a CIDR prefix, and work out the size and range of a subnet.
- Walk a request through DNS, TCP, TLS and HTTP and say which layer a failure belongs to.
- Use ip, ss, dig, curl, nc and tcpdump to locate a fault step by step.
- Explain how Docker, Kubernetes and cloud VPC networking build on the same ideas.

**Before you start:** You are comfortable at a Linux shell: [Linux for DevOps](#linux). You know that computers send data to each other, nothing more.

## Why it matters
**Before:** you copy a config that worked on a tutorial, the site is "down", and you restart things at random. You open port 22 to the whole internet "just for now", put the database on a public IP, and a bot finds it within hours.

**After:** you ask the right question in the right order: does the name resolve, can I reach the host, is the port open, is something listening, is a firewall in the way, is TLS valid? You put only the load balancer in a public subnet, keep the database private, and allow each tier to talk only to the tier in front of it.

**Real example:** a typical three-tier layout puts a load balancer in front, an app tier behind it, and a database last. Each tier has its own security group that accepts traffic only from the tier before it: internet to port 443 on the load balancer, load balancer to the app port, app to database port 5432. When the database is breached by a bug in the app, the attacker still cannot reach anything else, and the database was never reachable from the internet at all. That one design decision is networking, and it is cheaper than any scanner.

## Diagram
```mermaid
flowchart LR
    U["Browser"] -->|1 asks name| R["DNS resolver"]
    R -->|2 returns IP| U
    U -->|3 TCP handshake and TLS| FW["Firewall or security group"]
    FW -->|4 only 443 allowed| P["Reverse proxy or load balancer"]
    subgraph PUB["Public subnet"]
        P
    end
    subgraph PRIV["Private subnets"]
        A["App servers"]
        D[("Database")]
    end
    P -->|5 HTTP to app port| A
    A -->|6 port 5432 only| D
    A -.->|7 outbound via NAT| N["NAT gateway"]
    N -.-> I["Internet"]
```

## Core concepts
### IP addresses, IPv4 and IPv6
An IP address identifies one network interface so other devices can send it data, like a street address for a house. IPv4 is 32 bits written as four octets (`192.168.1.10`). Each octet is 8 bits, so it runs 0 to 255; `300.1.1.1` is invalid. Place values per octet are 128, 64, 32, 16, 8, 4, 2, 1, so `192 = 128 + 64 = 11000000`. There are 2^32 (about 4.3 billion) IPv4 addresses, which ran out, so IPv6 (128 bits, written in hex like `2001:db8::1`) exists. You will still spend most of your time in IPv4 and dual-stack setups.

A host usually has a **public IP** (reachable from the internet, owned by a provider) or a **private IP** (only meaningful inside your network). Home routers and clouds hand out private addresses and translate them with NAT.

**Private ranges and special addresses.** Three blocks are reserved for private use (RFC 1918): `10.0.0.0/8`, `172.16.0.0/12` (that is 172.16 to 172.31, not all of 172), and `192.168.0.0/16`. Pick your internal ranges from these. Never invent a range from public space: `8.8.8.8` belongs to Google DNS, and using it inside your network breaks reaching the real one.

Also know `127.0.0.1` (localhost, this machine only), `0.0.0.0` (in a listener: all interfaces; in a route: "anywhere"), and `169.254.0.0/16` (link-local; cloud instances read their metadata at `169.254.169.254`). Tiny example: a server bound to `127.0.0.1:5432` cannot be reached from another machine even with the firewall open; bound to `0.0.0.0:5432` it can.

<!-- simple: An IP address is a street address for a network connection. IPv4 has four numbers from 0 to 255 separated by dots, like 192.168.1.10. IPv6 is a much longer address for a world that ran out of IPv4 ones. Private ranges such as 10.x.x.x and 192.168.x.x are the 'inside the building' addresses. -->
<!-- deep: IPv4 is 32 bits in four octets of 8 bits each, so each octet is 0 to 255 and 300.1.1.1 is invalid. IPv6 is 128 bits, written in hexadecimal groups. Private ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) are not routed on the public internet and need NAT to reach it. An address belongs to an interface, not to a computer. -->

### Subnets and CIDR
A subnet is a slice of a larger network, created for organisation and security: if one slice is compromised, the others are not automatically exposed. **CIDR** writes a network as `address/prefix`, where the prefix is how many leading bits are fixed (the network part). The rest are host bits.

Host count = 2^(32 - prefix). So `/24` = 256, `/16` = 65,536, `/8` = 16,777,216, `/28` = 16, `/27` = 32, `/26` = 64, `/30` = 4. Each step of one in the prefix doubles or halves the size. Informal names: /8 "Class A", /16 "Class B", /24 "Class C".

Worked example: `10.0.0.0/16` holds 65,536 addresses. Carve it into /24 slices: `10.0.1.0/24` (public), `10.0.2.0/24` (private app), `10.0.3.0/24` (private data). Slices must not overlap. Rule of thumb: for fewer than 256 hosts only the last octet changes; above that the third octet (or earlier) changes too.

Cloud catch: AWS reserves 5 addresses in every subnet (first four and the last), so a `/24` gives 251 usable, and the smallest allowed subnet is `/28` (11 usable). A VPC itself must be between /16 and /28. Always leave growth room; resizing a subnet later means rebuilding it.

<!-- simple: A subnet is one room in a big building. CIDR writes it as an address plus a number, like 10.0.0.0/24. The number says how many leading bits are the room name; the rest is for the seats in the room. A bigger number means a smaller room. -->
<!-- deep: In address/prefix, the prefix is the number of fixed network bits and the remaining bits are host bits. A /24 leaves 8 host bits, so 256 addresses (254 usable on a classic LAN as the network and broadcast addresses are reserved; cloud providers reserve a few more). Each extra prefix bit halves the block. Subnets limit the blast radius of a compromise and keep VPC ranges from overlapping. -->

### Ports, TCP and UDP
An IP finds the machine; a **port** (0 to 65535) finds the program on it, so one host can serve many apps. A connection is identified by source IP, source port, destination IP, destination port and protocol. Well-known ports below 1024 need privilege to bind: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS. Common service ports: 3306 MySQL, 5432 PostgreSQL, 6379 Redis, 8080 often Jenkins or an app, 9090 Prometheus, 3000 Grafana. Pick unusual ports for your own apps to avoid clashing with these ("address already in use").

A **listening** socket waits for connections; `ss -ltn` lists them. "Connection refused" usually means nothing is listening (or a REJECT rule); a timeout usually means a firewall silently dropped it.

**TCP, UDP and the three-way handshake.** TCP is reliable and ordered: it sets up a connection with SYN, SYN-ACK, ACK (the three-way handshake), numbers the bytes, retransmits losses and closes politely. Web, SSH, databases and most APIs use it. UDP just sends datagrams with no connection and no guarantee, which is faster and fits DNS queries, VoIP, video, and QUIC (HTTP/3). Analogy: TCP is a phone call (confirm the other side picked up), UDP is posting a postcard.

The handshake is a Layer 4 mechanism. If it never completes, the problem is reachability or a firewall, not your application code.

<!-- simple: The IP address finds the computer and the port finds the program inside it, like an apartment number. A conversation is defined by both ends' address and port. TCP is a phone call that checks you heard everything. UDP is a postcard, quick and without guarantees. -->
<!-- deep: A connection is identified by source IP and port, destination IP and port, and protocol. Ports below 1024 are well known and need privilege to bind on Linux. TCP provides ordered, reliable delivery with a handshake; UDP sends independent datagrams and is used where speed beats completeness (DNS, voice, QUIC underneath). A 'connection refused' means nothing was listening, while a timeout usually means something dropped the packets. -->

### The OSI and TCP/IP models
The OSI model describes a request as seven layers; the sender works 7 down to 1, the receiver 1 up to 7. For DevOps, treat it as a troubleshooting map rather than something to memorise at packet level.

| Layer | Name | What lives here | Unit |
|---|---|---|---|
| 7 | Application | HTTP, DNS, SSH, gRPC | data |
| 6 | Presentation | encoding, TLS (loosely) | data |
| 5 | Session | session state, cookies (loosely) | data |
| 4 | Transport | TCP, UDP, ports | segment |
| 3 | Network | IP, routers, ICMP | packet |
| 2 | Data link | MAC, switches, Ethernet | frame |
| 1 | Physical | cables, radio, light | bits |

The practical TCP/IP model has four layers (link, internet, transport, application) and folds OSI 5 to 7 into one. Note: TLS does not sit neatly at Layer 6; it runs between the application and TCP. The OSI mapping is a teaching aid, so use it to ask "at which layer is it broken?" (cable or Wi-Fi, IP and route, port and firewall, or app and certificate).

<!-- simple: Think of a stack of envelopes. The message goes inside several wrappers and each wrapper is for a different job: the right program, the right computer, the right wire. When something is wrong you ask which wrapper failed. That is the use of the model: a map for troubleshooting. -->
<!-- deep: OSI has seven layers, and TCP/IP has four (link, internet, transport, application). Typical failures map to layers: cables and Wi-Fi (1 and 2), IP and routing (3), ports and firewalls (4), TLS and HTTP errors (5 to 7). Work from the bottom up or the top down, but test one layer at a time so each result narrows the search. -->

### Routing, gateways and NAT
A host sends traffic for its own subnet directly; for anything else it sends to its **default gateway** (a router). Routers compare the destination with a **route table** and pick the most specific match (longest prefix), with `0.0.0.0/0` as the "everything else" default. In the cloud this is how public and private subnets differ: a **public subnet** has a route `0.0.0.0/0 -> Internet Gateway`; a **private subnet** has no such route, or sends `0.0.0.0/0` to a **NAT gateway** so it can make outbound calls (updates, APIs) without being reachable from outside.

**NAT** rewrites addresses: many private hosts share one public IP for outbound traffic (source NAT), and port forwarding maps a public port to a private host (destination NAT). Docker and Kubernetes both rely on this internally. Cost warning: AWS NAT gateways bill per hour plus per GB, so tear down lab ones.

<!-- simple: Your computer only talks directly to neighbours in its own subnet. For anywhere else it hands the packet to the gateway, like leaving a parcel at the front desk. Routers choose the most specific route they know, and NAT lets many private machines share one public address. -->
<!-- deep: A host compares the destination with its own subnet; if it is not local it sends to the default gateway. Routers pick the longest matching prefix, with 0.0.0.0/0 as the default route. Source NAT (masquerade) rewrites private source addresses to a public one and remembers the mapping so replies find their way back. NAT is not a security feature, even though it hides internal addresses. -->

### DNS
DNS turns names into IPs. A client asks its **recursive resolver**, which (if not cached) walks root servers, then the TLD servers (`.com`), then the domain's authoritative servers, and caches the answer for the record's **TTL** (seconds). Home routers and ISPs only cache; records are not stored on "every router".

Record types you need: **A** (name to IPv4), **AAAA** (IPv6), **CNAME** (alias to another name; not allowed at the zone apex), **MX** (mail), **TXT** (verification, SPF, ACME challenges), **NS** (who is authoritative). Typical web setup: an A record for `example.com` to the load balancer IP and a CNAME for `www` to the apex or to a provider hostname. Before a planned change, lower the TTL a day or two earlier, then raise it again. On Ubuntu the local resolver is `systemd-resolved` (stub at `127.0.0.53`); inspect it with `resolvectl status`.

<!-- simple: DNS is the phone book of the internet. You ask for a name and get an address. Your resolver remembers answers for a set time (the TTL) so it does not ask again every time. When a site 'does not load' but the address works, suspect the phone book. -->
<!-- deep: A recursive resolver walks root, TLD and authoritative servers, caching each answer for its TTL. Record types include A, AAAA, CNAME, MX, TXT and PTR. Low TTLs allow fast changes but cause more queries, and high TTLs delay migrations. Compare the answer from your resolver with one from the authoritative server to tell stale caches from wrong records. -->

### HTTP and TLS (HTTPS)
HTTP is a text request and response: method (`GET`, `POST`), path, headers, optional body, then a status code (2xx success, 3xx redirect, 4xx client error, 5xx server error). HTTPS is HTTP inside **TLS**, which gives confidentiality, integrity and authenticity. The server presents a certificate signed by a trusted CA that proves it owns the name; client and server agree on session keys; then data flows encrypted. Basic auth only base64-encodes credentials, so it is safe only inside TLS.

Free, automated certificates come from Let's Encrypt (ACME). The HTTP-01 challenge proves control by serving a token on port 80; DNS-01 proves it with a TXT record and supports wildcards. Certificate lifetimes are getting shorter, so never renew by hand: use Caddy, certbot or cert-manager. Send `Strict-Transport-Security` (HSTS) so browsers refuse plain HTTP. Do not use HPKP; it was removed from browsers. Use Certificate Transparency monitoring and CAA records instead.

<!-- simple: HTTP is a polite letter exchange: you ask for a page, they answer with a status number. HTTPS puts the letter in a locked envelope and checks the sender's ID card first. Status codes beginning with 4 mean you got it wrong, and 5 means they did. -->
<!-- deep: An HTTP request has a method, path, headers and optional body; the response has a status code. TLS provides confidentiality, integrity and authenticity: the server proves its identity with a certificate chain that the client validates against trusted authorities, and the parties derive session keys. Certificate problems are usually expiry, a name mismatch or a missing intermediate certificate. -->

### Firewalls, security groups and SSH access
A firewall allows or denies traffic by source, destination, port and protocol. Host firewalls (`ufw`, `nftables`, `iptables`) run on the machine. Cloud **security groups** attach to instances and are **stateful**: reply traffic to an allowed connection is allowed automatically. Network ACLs are stateless, subnet-level lists. Good rules are default-deny with a short allow-list, and rules that reference another security group (not an IP) so instances can come and go without edits.

Example allow-list for a web server: 22 from your office IP only, 80 and 443 from anywhere, everything else denied. Restricting SSH to "my IP" protects you even if a private key leaks.

**SSH, bastions and tunnels.** SSH is encrypted remote login over port 22. Use key pairs (prefer `ed25519`), set a passphrase, give every person their own key, and disable password login once keys work. A **bastion (jump) host** is the only machine in a private network with SSH exposed; reach inner hosts with `ssh -J bastion target` (ProxyJump). Avoid agent forwarding (`ssh -A`) by default because root on the bastion can use your forwarded agent. An SSH **tunnel** (`ssh -L`) carries a local port to a private service, so you can reach a database or Grafana without publishing a port.

<!-- simple: A firewall is a doorman with a list. Host firewalls guard one machine, and cloud security groups guard instances. A stateful firewall remembers outgoing requests so replies can come back in. For servers, deny everything by default and open only what you need, and log in with keys instead of passwords. -->
<!-- deep: Firewalls match source, destination, port and protocol. Security groups are stateful, allow-only, and attached to instances; network ACLs are stateless and attached to subnets. Default-deny with a short allowlist reduces attack surface. SSH should use keys, no root login and restricted users, and be reachable only from trusted addresses or through a bastion. -->

### Reverse proxies and load balancers
A **reverse proxy** (nginx, Caddy, HAProxy, Traefik) receives public traffic and forwards it to private backends, terminating TLS, adding headers and spreading load. A **load balancer** does the same across several identical backends and uses **health checks** to stop sending traffic to a dead one. Layer 4 balancers route by IP and port; Layer 7 balancers route by host and path (`/api` to one service, `/` to another). Benefit: you can change where the proxy points without touching public DNS, which propagates slowly.

<!-- simple: A reverse proxy is the receptionist for your servers: all visitors talk to the receptionist, who passes requests to the right backend and handles the security badge (TLS). A load balancer is a receptionist with several identical offices behind her who sends visitors only to offices that are open. -->
<!-- deep: A reverse proxy terminates TLS, forwards to private backends and can add headers, cache and rate-limit. A load balancer spreads requests across backends using an algorithm (round robin, least connections) and uses health checks to stop sending to unhealthy ones. Layer 4 balancers route on addresses and ports, layer 7 ones can route on host and path. -->

### Container networking (Docker)
Docker creates a virtual bridge `docker0` on the host, and each container on the default bridge gets a virtual ethernet pair (veth) plugged into it, with an address in `172.17.0.0/16`. Outbound traffic is NAT-masqueraded; published ports (`-p 8080:80`) are DNAT rules. The drivers: **bridge** (default, isolated behind NAT), **host** (shares the host network stack: fast, no isolation, port clashes), **none** (no network), **overlay** (spans several hosts, used by Swarm and similar), plus macvlan.

Two facts that matter in practice. First, the default bridge has no name-based DNS; **user-defined bridge networks** do, so containers resolve each other by name, and that is what Compose uses. Second, containers on different user-defined networks cannot reach each other, which gives you cheap segmentation: put the database on a network the public-facing container is not on. Note: `--link` is legacy; use user-defined networks.

<!-- simple: Docker gives each container a private network cable plugged into a virtual switch on the host. By default containers can reach the internet through NAT, and the outside world can reach them only through ports you publish. Networks you create yourself also give name lookups. -->
<!-- deep: The default bridge docker0 uses a veth pair per container and a subnet like 172.17.0.0/16. Outbound traffic is masqueraded and published ports are DNAT rules. User-defined bridge networks add an embedded DNS so containers find each other by name and isolate groups of containers from each other. Publishing a port exposes it on all host interfaces unless you bind to a specific address. -->

### Kubernetes networking: Pods, Services, Ingress
Kubernetes' model: every Pod gets its own IP and can reach every other Pod without NAT, with a **CNI plugin** (Calico, Cilium, Flannel) doing the cross-node delivery. Pods are mortal and their IPs change, so you never use Pod IPs directly. A **Service** gives a stable virtual IP and DNS name (`<service>.<namespace>.svc`) over a label-selected set of Pods, and load-balances across them (kube-proxy programs iptables or IPVS rules on each node).

Service types: **ClusterIP** (default, inside the cluster only), **NodePort** (opens a port from 30000 to 32767 on every node), **LoadBalancer** (asks the cloud for a public load balancer; stays `<pending>` on minikube or kind), **ExternalName** (a DNS alias), and headless (`clusterIP: None`, DNS returns Pod IPs, used by StatefulSets). In a Service, `port` is what clients call and `targetPort` is the container's port. A selector typo means no endpoints and failed connections.

One LoadBalancer per app is expensive, so **Ingress** routes by host and path to many Services through one entry point. It needs an **Ingress controller** (nginx, Traefik, HAProxy and others); an Ingress resource without a controller does nothing. The newer **Gateway API** splits roles: `GatewayClass` (platform team picks the implementation), `Gateway` (listeners and ports), `HTTPRoute` (app teams define hosts, paths, weights and traffic splitting). It replaces the pile of controller-specific annotations with portable fields. Note: the community ingress-nginx controller was retired in March 2026 and gets no more security fixes, so prefer Gateway API or another maintained controller for anything real.

By default every Pod can reach every other Pod. **NetworkPolicy** is the Pod-level firewall: once any policy selects a Pod, other ingress to it is denied, and policies are additive. It only works if your CNI enforces it (Calico, Cilium; the default minikube CNI may not).

<!-- simple: In Kubernetes every Pod has its own address, but Pods come and go, so you never rely on those addresses. A Service is a stable name and address in front of a changing set of Pods. An Ingress is the front door that sends web requests to the right Service by host and path. -->
<!-- deep: Each Pod gets an IP and the CNI plugin makes Pod-to-Pod traffic work across nodes without NAT. A Service selects Pods by labels and load-balances to them (ClusterIP, NodePort, LoadBalancer). An Ingress or Gateway API route sends external HTTP traffic by host and path to Services. NetworkPolicy, enforced by the CNI, limits which Pods can talk to which. -->

### Service mesh and mTLS (advanced)
Inside a cluster, Pod-to-Pod traffic is often plain HTTP, so one compromised Pod can read or spoof traffic. A **service mesh** (Istio, Linkerd, Consul) puts a sidecar proxy (Envoy in Istio) beside each Pod to give automatic **mutual TLS** (both sides prove identity), retries, metrics and tracing without changing app code. In Istio, `PERMISSIVE` mode accepts both plain and mTLS (for migration) and `STRICT` accepts only mTLS. A Pod showing `2/2` ready has the app plus its sidecar. Meshes add CPU, memory and operational cost, so adopt one only when you need the security or traffic control.

<!-- simple: Inside a cluster, traffic between Pods is often unencrypted. A service mesh puts a small helper next to each Pod that encrypts the conversation and checks both sides' identities. It is like giving every employee a badge and requiring badges to be shown in every meeting, not only at the front door. -->
<!-- deep: A sidecar proxy (Envoy in Istio) or an ambient data plane handles mutual TLS, retries, timeouts and telemetry without changing application code. Identity comes from certificates issued per workload. Costs are added latency, resource use and operational complexity, so adopt a mesh when you need those properties and not by default. -->

## Commands and examples
### See your addresses, routes and DNS settings
Start every investigation by learning what the machine thinks its network is. `ip` replaces the old `ifconfig` and `route`.
```bash
ip -br addr                 # brief list of interfaces and their IPs
ip route                    # routing table; the "default via" line is your gateway
ip route get 8.8.8.8        # which interface and gateway would reach this address
resolvectl status           # DNS servers per interface (Ubuntu uses systemd-resolved)
hostname -I                 # all IPv4 addresses of this host
curl -s https://ifconfig.me # your public IP as the internet sees it (after NAT)
```

**Predict first.** Which of these commands tells you which gateway your machine will use for an internet address? <details><summary>Check your prediction</summary><code>ip route get 8.8.8.8</code> shows the interface and gateway chosen for that address. <code>ip route</code> alone shows the table, where the 'default via' line is the gateway.</details>

**Trace it.**
1. <code>ip -br addr</code> lists interfaces and addresses.
2. <code>ip route</code> lists the routing table.
3. <code>ip route get</code> asks which route would be used.
4. <code>resolvectl status</code> shows DNS servers.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ip -br ___
ip ___
ip route get 8.8.8.8
resolvectl ___
```
<details><summary>Check the blanks</summary><code>addr</code>, <code>route</code>, <code>status</code></details>

### Check CIDR maths without a calculator
Use Python's standard library to confirm sizes and overlaps before you create a VPC.
```bash
# how many addresses in a block, and its first and last address
python3 -c "import ipaddress as i; n=i.ip_network('10.0.0.0/24'); print(n.num_addresses, n[0], n[-1])"
# split a /16 into /24 subnets and show the first three
python3 -c "import ipaddress as i; s=list(i.ip_network('10.0.0.0/16').subnets(new_prefix=24)); print(len(s), s[:3])"
# do two ranges overlap? (must be False inside one VPC)
python3 -c "import ipaddress as i; print(i.ip_network('10.0.1.0/24').overlaps(i.ip_network('10.0.1.128/25')))"
# is an address in a private range?
python3 -c "import ipaddress as i; print(i.ip_address('172.32.16.1').is_private)"   # False: 172.32 is outside 172.16/12
```

**Predict first.** How many addresses does 10.0.0.0/24 contain, and how many /24 subnets fit in a /16? <details><summary>Check your prediction</summary>256 addresses, from 10.0.0.0 to 10.0.0.255, and 256 subnets of size /24 fit in a /16. A /24 has 8 host bits (2^8) and a /16 to /24 split borrows 8 bits (2^8). All of this is the same arithmetic you do by hand.</details>

**Trace it.**
1. <code>ip_network</code> parses the block.
2. <code>num_addresses</code> counts it.
3. <code>n[0]</code> and <code>n[-1]</code> are the first and last.
4. <code>subnets(new_prefix=24)</code> splits it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
python3 -c "import ipaddress as i; n=i.ip_network('10.0.0.0/___'); print(n.num_addresses)"
python3 -c "import ipaddress as i; print(len(list(i.ip_network('10.0.0.0/16').subnets(new_prefix=___))))"
```
<details><summary>Check the blanks</summary><code>24</code>, <code>24</code></details>

### Test reachability with ping and traceroute
Work outwards: loopback, gateway, then a public IP, then a name. Each step tells you which layer is broken.
```bash
ping -c 3 127.0.0.1         # is the local stack alive
ping -c 3 "$(ip route | awk '/default/ {print $3}')"   # can I reach my gateway
ping -c 3 1.1.1.1           # internet by IP (no DNS involved)
ping -c 3 example.com       # internet by name (needs DNS)
traceroute -n example.com   # hops to the target; -n skips slow reverse DNS
mtr -rwn -c 10 example.com  # ping plus traceroute, as a report (sudo apt install mtr-tiny)
```

**Predict first.** The ping to your gateway works but the ping to <code>example.com</code> fails while <code>1.1.1.1</code> works. Which layer is the likely fault? <details><summary>Check your prediction</summary>DNS. The internet path works because the IP address answers; only name resolution fails. Work outwards in order: loopback, gateway, public IP, then name.</details>

**Trace it.**
1. Loopback tests the local stack.
2. The gateway test tests your link and local network.
3. A public IP tests the route to the internet.
4. A name tests DNS on top of that.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ping -c 3 ___
ping -c 3 1.1.1.1
ping -c 3 example.com
traceroute -___ example.com
```
<details><summary>Check the blanks</summary><code>127.0.0.1</code>, <code>n</code></details>

### Look up DNS records
`dig` shows what a resolver returns, including the TTL, and lets you query a specific server to compare answers.
```bash
dig +short example.com A            # just the IPv4 address
dig example.com MX +short           # mail servers
dig example.com TXT +short          # TXT records (SPF, domain verification)
dig @1.1.1.1 example.com            # ask a specific resolver, bypassing your local one
dig +trace example.com              # walk root -> TLD -> authoritative, step by step
dig -x 8.8.8.8 +short               # reverse lookup (IP to name)
resolvectl flush-caches             # clear the local cache after changing a record
```

**Predict first.** What is the difference between <code>dig example.com</code> and <code>dig @1.1.1.1 example.com</code>? <details><summary>Check your prediction</summary>The second asks that specific resolver instead of the one configured on your machine, so you can compare answers and spot stale caches. <code>+trace</code> shows the walk from the root.</details>

**Trace it.**
1. <code>+short</code> prints only the answer.
2. Record type after the name chooses A, MX or TXT.
3. <code>@server</code> picks the resolver.
4. <code>+trace</code> follows root, TLD and authoritative.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
dig +short example.com ___
dig example.com ___ +short
dig ___1.1.1.1 example.com
```
<details><summary>Check the blanks</summary><code>A</code>, <code>MX</code>, <code>@</code></details>

### List open ports and what is listening
`ss` replaces `netstat`. Flags: `-l` listening, `-t` TCP, `-u` UDP, `-n` no name lookups, `-p` show process (needs sudo).
```bash
sudo ss -ltnp                       # listening TCP ports with the owning process
ss -tn state established            # live TCP connections
sudo ss -ltnp | grep ':80 '         # who owns port 80
# 0.0.0.0:PORT or *:PORT = all interfaces; 127.0.0.1:PORT = local only
```

**Predict first.** A line shows <code>127.0.0.1:5432</code> and another <code>0.0.0.0:80</code>. Which one can other machines reach? <details><summary>Check your prediction</summary>Port 80 on 0.0.0.0, which means all interfaces. 127.0.0.1 is local only, which is the safe default for a database.</details>

**Trace it.**
1. <code>-l</code> lists listening sockets.
2. <code>-t</code> chooses TCP and <code>-n</code> skips name lookups.
3. <code>-p</code> shows the owning process and needs sudo.
4. The address column tells you how exposed each one is.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ss -___ -p
ss -tn state ___
```
<details><summary>Check the blanks</summary><code>ltn</code>, <code>established</code></details>

### Test a TCP port and fetch with curl
`nc` tests whether a port accepts connections; `curl -v` shows DNS, TCP, TLS and HTTP in one run.
```bash
nc -zv example.com 443              # -z scan only, -v verbose: "succeeded" means the port is open
curl -v https://example.com -o /dev/null           # watch DNS, connect, TLS handshake, HTTP lines
curl -sI https://example.com | head -n 5           # response headers only
curl -s -o /dev/null -w "%{http_code} %{time_total}s\n" https://example.com   # status and timing
# test a site before DNS points at it: force the name to a chosen IP
curl --resolve app.example.com:443:203.0.113.10 https://app.example.com/
```

**Predict first.** What does <code>nc -zv example.com 443</code> tell you, and what would a failure mean? <details><summary>Check your prediction</summary>Success means the TCP port accepts connections. Failure with 'refused' means nothing is listening, and a timeout means a firewall or route is dropping the packets.</details>

**Trace it.**
1. <code>nc -z</code> only scans, with no data.
2. <code>curl -v</code> shows DNS, TCP, TLS and HTTP steps.
3. <code>-I</code> fetches headers only.
4. <code>-w</code> prints the status and the time.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
nc -___ example.com 443
curl -s -o /dev/null -w "%{http_code} %{time_total}s\n" https://example.com
```
<details><summary>Check the blanks</summary><code>zv</code></details>

### Inspect a TLS certificate
Use this when browsers complain or a renewal failed. Check the subject, issuer and expiry dates.
```bash
# fetch the server certificate and print who it is for and when it expires
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates
# days left, quick check for monitoring scripts
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null \
  | openssl x509 -noout -enddate
```

**Predict first.** Which fields from <code>openssl x509</code> tell you who the certificate is for and when it expires? <details><summary>Check your prediction</summary><code>-subject</code> names the holder, <code>-issuer</code> the authority and <code>-dates</code> the start and expiry. Use <code>-enddate</code> alone in a monitoring script. Not run here: it needs internet access.</details>

**Trace it.**
1. <code>s_client</code> connects and fetches the server certificate.
2. <code>-servername</code> sends the name for virtual hosting.
3. <code>x509 -noout</code> prints chosen fields only.
4. The expiry date is the one to watch.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null \
  | openssl x509 -noout -subject -issuer -___
```
<details><summary>Check the blanks</summary><code>dates</code></details>

### Capture packets with tcpdump
Capture is the last resort when logs disagree. `-n` skips DNS lookups so a DNS fault cannot stall the tool. Capture only what you are allowed to inspect.
```bash
sudo tcpdump -ni any port 53                       # watch DNS queries and answers
sudo tcpdump -ni any host 203.0.113.10 and port 443   # traffic to one server on 443
sudo tcpdump -ni any -c 100 -w /tmp/cap.pcap port 80  # save 100 packets to a file
sudo tcpdump -nr /tmp/cap.pcap | head              # read the capture back (or open in Wireshark)
# a healthy TCP open shows flags [S], then [S.], then [.] = SYN, SYN-ACK, ACK
```

**Predict first.** Why is <code>-n</code> used with tcpdump, and which command saves packets to a file? <details><summary>Check your prediction</summary><code>-n</code> skips name lookups so a DNS fault cannot stall the capture. <code>-w file</code> writes packets to a file, and <code>-r</code> reads them back. Not run here: it needs root and live traffic.</details>

**Trace it.**
1. Filter by port or host so you capture only what you need.
2. <code>-c 100</code> stops after 100 packets.
3. <code>-w</code> saves the capture.
4. <code>-r</code> reads it back or opens in Wireshark.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo tcpdump -ni any port ___
sudo tcpdump -ni any -c 100 -___ /tmp/cap.pcap port 80
```
<details><summary>Check the blanks</summary><code>53</code>, <code>w</code></details>

### Lock down a server with ufw
Default-deny incoming, then allow only what you need. Allow SSH before you enable the firewall, or you will lock yourself out.
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH                    # or: sudo ufw allow from 203.0.113.5 to any port 22 proto tcp
sudo ufw allow 80,443/tcp                 # web traffic
sudo ufw limit OpenSSH                    # optional: rate-limit SSH to slow brute force
sudo ufw enable
sudo ufw status numbered                  # review rules; delete one with: sudo ufw delete 3
```

**Predict first.** What happens if you run <code>ufw enable</code> over SSH before allowing SSH? <details><summary>Check your prediction</summary>You lock yourself out, because default-deny blocks your own session. Allow SSH first, then enable. Not run here: it changes a real firewall.</details>

**Trace it.**
1. Default deny incoming, allow outgoing.
2. Allow SSH.
3. Allow web ports.
4. Enable and review the numbered rules.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ufw default ___ incoming
sudo ufw allow OpenSSH
sudo ufw allow 80,443/___
sudo ufw enable
```
<details><summary>Check the blanks</summary><code>deny</code>, <code>tcp</code></details>

### Create and use SSH keys, jump hosts and tunnels
Keys replace passwords; ProxyJump replaces agent forwarding; `-L` replaces publishing a database port.
```bash
ssh-keygen -t ed25519 -C "jude@laptop"    # set a passphrase when asked
ssh-copy-id user@server                   # installs the public key and fixes permissions
chmod 400 ~/keys/server.pem               # cloud .pem keys must not be group/world readable
ssh -i ~/keys/server.pem ubuntu@203.0.113.10   # default user on Ubuntu AMIs is ubuntu
ssh -J bastion.example.com ubuntu@10.0.2.15    # reach a private host through a bastion
ssh -L 5432:10.0.3.20:5432 bastion.example.com # local port 5432 now reaches the private DB
```
```ini
# ~/.ssh/config : shortcuts and safe defaults
Host bastion
    HostName bastion.example.com
    User ubuntu
    IdentityFile ~/.ssh/id_ed25519
    ForwardAgent no                  # do not expose your agent to the bastion
Host 10.0.*
    User ubuntu
    ProxyJump bastion                # every private host goes through the bastion
```

**Predict first.** Why copy the public key with <code>ssh-copy-id</code> and set <code>chmod 400</code> on a .pem key? <details><summary>Check your prediction</summary><code>ssh-copy-id</code> installs the public key on the server and fixes permissions. SSH refuses a private key that others can read, so 400 is required. <code>-J</code> jumps through a bastion and <code>-L</code> forwards a local port.</details>

**Trace it.**
1. Generate an ed25519 key pair with a passphrase.
2. Install the public key.
3. Lock down the private key file.
4. Connect directly, via a jump host or through a tunnel.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ssh-keygen -t ___ -C "jude@laptop"
ssh-copy-id user@server
chmod ___ ~/keys/server.pem
```
<details><summary>Check the blanks</summary><code>ed25519</code>, <code>400</code></details>

### Harden sshd
Edit `/etc/ssh/sshd_config.d/10-hardening.conf`, then test before closing your current session.
```ini
PermitRootLogin no
PasswordAuthentication no        # only after your key login works
PubkeyAuthentication yes
AllowUsers ubuntu deploy         # explicit allow-list of login accounts
MaxAuthTries 3
```
```bash
sudo sshd -t && sudo systemctl reload ssh   # syntax check first; keep your old session open
```

**Predict first.** Why run <code>sshd -t</code> before reloading, and why keep your old session open? <details><summary>Check your prediction</summary>The test catches syntax errors that would stop SSH from reloading, and an existing session lets you undo a mistake that locks you out.</details>

**Trace it.**
1. Disable root login.
2. Disable passwords only after key login works.
3. Allow only named users.
4. Check syntax, then reload.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
PermitRootLogin ___
PasswordAuthentication ___
MaxAuthTries 3
```
<details><summary>Check the blanks</summary><code>no</code>, <code>no</code></details>

### Docker: user-defined networks and isolation
A user-defined bridge gives name-based DNS and separates groups of containers.
```bash
docker network create backend                       # new bridge with its own subnet
docker network ls                                   # bridge, host, none, plus yours
docker run -d --name db --network backend -e POSTGRES_PASSWORD=change-me postgres:16
docker run --rm --network backend alpine nslookup db        # resolves by container name
docker run --rm alpine nslookup db                          # default bridge: fails, no name DNS
docker network inspect backend --format '{{range .Containers}}{{.Name}} {{.IPv4Address}}{{"\n"}}{{end}}'
docker run -d --name web -p 127.0.0.1:8080:80 nginx   # publish on localhost only, not on every interface
```

**Predict first.** On the default bridge, <code>nslookup db</code> fails but on the user-defined network it works. Why? <details><summary>Check your prediction</summary>The user-defined bridge has an embedded DNS that resolves container names. The default bridge does not. Not run here: Docker is not available in this workspace.</details>

**Trace it.**
1. Create a named network.
2. Start a database on it.
3. Another container on the same network resolves the name.
4. A container on the default bridge cannot.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker network create ___
docker run -d --name db --network backend postgres:16
docker run --rm --network backend alpine nslookup ___
```
<details><summary>Check the blanks</summary><code>backend</code>, <code>db</code></details>

### Docker Compose: separate frontend and backend networks
Compose creates networks for you; `internal: true` blocks all outbound internet for that network.
```yaml
# compose.yaml
services:
  proxy:
    image: caddy:2-alpine
    ports: ["127.0.0.1:8080:80"]    # only the proxy is published
    command: caddy reverse-proxy --from :80 --to web:80
    networks: [edge]
  web:
    image: traefik/whoami           # tiny test app that prints request details
    networks: [edge, backend]
  tools:
    image: alpine:3.20              # stands in for your app; has nc and nslookup
    command: sleep infinity
    networks: [edge, backend]
  cache:
    image: redis:7-alpine           # no ports published at all
    networks: [backend]
networks:
  edge: {}
  backend:
    internal: true                  # no route to the internet from this network
```

**Predict first.** Which service is published to the host in this Compose file? <details><summary>Check your prediction</summary>Only the proxy, on 127.0.0.1:8080. The web app sits on both networks, and a network with <code>internal: true</code> has no outbound internet. Not run here: Docker is not available in this workspace.</details>

**Trace it.**
1. The proxy joins the edge network and publishes one port.
2. The web app joins edge and backend.
3. Internal networks block outbound traffic.
4. Only the proxy is reachable from outside.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
services:
  proxy:
    ports: ["127.0.0.1:___:80"]
    networks: [___]
```
<details><summary>Check the blanks</summary><code>8080</code>, <code>edge</code></details>

### Reverse proxy with automatic HTTPS (Caddy) and nginx
Caddy gets and renews Let's Encrypt certificates itself. Point the DNS A record at the server first.
```caddy
# /etc/caddy/Caddyfile
app.example.com {
    reverse_proxy 127.0.0.1:8000     # TLS is automatic; HTTP redirects to HTTPS
    header Strict-Transport-Security "max-age=31536000"
}
```
```nginx
# /etc/nginx/conf.d/app.conf : plain nginx, TLS added with certbot
server {
    listen 80;
    server_name app.example.com;
    location / {
        proxy_pass http://127.0.0.1:8000;          # the private backend
        proxy_set_header Host $host;               # keep the original host name
        proxy_set_header X-Forwarded-For $remote_addr;  # pass the client IP to the app
    }
}
```

**Predict first.** What does Caddy do that plain nginx needs certbot for? <details><summary>Check your prediction</summary>Caddy obtains and renews Let's Encrypt certificates itself. The DNS A record must already point at the server. nginx needs certbot added. Not run here: it needs a real domain.</details>

**Trace it.**
1. Point DNS at the server.
2. Write a Caddy site block for the domain.
3. <code>reverse_proxy</code> forwards to the local backend.
4. Caddy handles certificates and redirects.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
app.example.com {
    ___ 127.0.0.1:8000
}
```
<details><summary>Check the blanks</summary><code>reverse_proxy</code></details>

### Kubernetes: Service and Ingress
Run these on minikube or kind. A Service selects Pods by label; an Ingress routes by host and path.
```yaml
apiVersion: v1
kind: Service
metadata: { name: web }
spec:
  type: ClusterIP                 # NodePort or LoadBalancer to expose further
  selector: { app: web }          # must match the labels in the Pod template
  ports:
    - port: 80                    # what clients call
      targetPort: 8080            # the container's port
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: { name: web }
spec:
  ingressClassName: nginx         # needs an Ingress controller installed
  rules:
    - host: app.example.test
      http:
        paths:
          - path: /
            pathType: Prefix
            backend: { service: { name: web, port: { number: 80 } } }
```
```bash
minikube addons enable ingress              # installs the nginx Ingress controller
kubectl get svc,endpoints web               # endpoints empty = selector matches no Pods
kubectl port-forward svc/web 8080:80        # reach a ClusterIP Service from your laptop
kubectl run tmp --rm -it --image=busybox:1.36 --restart=Never -- wget -qO- http://web   # test cluster DNS
```

**Predict first.** Which field of the Service must match the Pod labels, and what is the difference between <code>port</code> and <code>targetPort</code>? <details><summary>Check your prediction</summary>The <code>selector</code> must match the labels in the Pod template. <code>port</code> is what clients call on the Service and <code>targetPort</code> is the container's port. Not run here: it needs a cluster.</details>

**Trace it.**
1. The Service selects Pods by label.
2. ClusterIP gives an internal address.
3. An Ingress routes by host and path to the Service.
4. Traffic reaches the container's port.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
spec:
  type: ClusterIP
  selector: { app: ___ }
  ports:
    - port: 80
      targetPort: ___
```
<details><summary>Check the blanks</summary><code>web</code>, <code>8080</code></details>

### Kubernetes: default-deny NetworkPolicy and Gateway API route
Start with deny-all for a namespace, then allow only needed flows. Requires a CNI that enforces policy (Calico, Cilium).
```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: default-deny-ingress, namespace: prod }
spec:
  podSelector: {}                 # all Pods in the namespace
  policyTypes: [Ingress]          # no ingress rules listed = all ingress denied
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: allow-web-to-db, namespace: prod }
spec:
  podSelector: { matchLabels: { app: db } }
  ingress:
    - from: [{ podSelector: { matchLabels: { app: web } } }]
      ports: [{ port: 5432, protocol: TCP }]
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: web, namespace: prod }
spec:
  parentRefs: [{ name: public-gateway }]    # a Gateway owned by the platform team
  hostnames: ["app.example.com"]
  rules:
    - backendRefs:
        - { name: web-v1, port: 80, weight: 8 }   # 80 percent
        - { name: web-v2, port: 80, weight: 2 }   # 20 percent canary
```

**Predict first.** What does the empty <code>podSelector: {}</code> with <code>policyTypes: [Ingress]</code> do? <details><summary>Check your prediction</summary>It selects every Pod in the namespace and lists no ingress rules, so all ingress is denied. Later policies allow specific flows. It works only if the CNI enforces policy. Not run here: it needs a cluster.</details>

**Trace it.**
1. Start with deny-all.
2. Add a policy that allows only the needed flow.
3. Selectors choose which Pods and from where.
4. Check that the CNI enforces policy.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
spec:
  podSelector: ___
  policyTypes: [___]
```
<details><summary>Check the blanks</summary><code>{}</code>, <code>Ingress</code></details>

### AWS VPC layout with Terraform (read, then try on a free tier carefully)
Public subnets route to an Internet Gateway; private subnets do not. Note: a NAT gateway bills hourly, so skip it in labs.
```hcl
resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
}
resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.1.0/24"
  map_public_ip_on_launch = true
}
resource "aws_subnet" "private" {
  vpc_id     = aws_vpc.main.id
  cidr_block = "10.0.2.0/24"        # no route to the internet gateway
}
resource "aws_internet_gateway" "igw" { vpc_id = aws_vpc.main.id }
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block = "0.0.0.0/0"        # default route out
    gateway_id = aws_internet_gateway.igw.id
  }
}
resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}
resource "aws_security_group" "app" {
  vpc_id = aws_vpc.main.id        # app tier group; its own rules omitted here
}
resource "aws_security_group" "db" {
  vpc_id = aws_vpc.main.id
  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.app.id]   # only the app tier, never 0.0.0.0/0
  }
}
```

**Predict first.** Which subnet gets a route to the internet gateway, and why is the NAT gateway skipped in labs? <details><summary>Check your prediction</summary>The public subnet. The private subnet has no such route. A NAT gateway bills by the hour, so it is skipped in labs. Not run here: it needs an AWS account.</details>

**Trace it.**
1. The VPC defines the address range.
2. Public and private subnets are slices of it.
3. Only the public route table points at the internet gateway.
4. Private traffic needs NAT to reach out.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/___"
}
resource "aws_subnet" "public" {
  cidr_block = "10.0.___.0/24"
}
```
<details><summary>Check the blanks</summary><code>16</code>, <code>1</code></details>

## Try it
### Lab 1: Read your own network and do CIDR maths
Goal: find your IP, gateway and DNS server, then size and split a CIDR block by hand and confirm with code.
1. Run `ip -br addr`, `ip route` and `resolvectl status`. Write down your IP, prefix, default gateway and DNS server.
2. On paper, work out how many addresses `/27`, `/26`, `/22` and `/30` hold using 2^(32 - prefix).
3. Convert `172.32.16.1` to four 8-bit binary octets by hand. Decide whether it is private (hint: the private block is 172.16.0.0 to 172.31.255.255).
4. Plan a VPC: `10.0.0.0/16` with a public `/24`, a private app `/24` and a private data `/24`, with no overlaps.
5. Confirm with Python: `python3 -c "import ipaddress as i; print(i.ip_network('10.0.0.0/22').num_addresses)"`.

**Verify:** `python3 -c "import ipaddress as i; print([i.ip_network(f'10.0.0.0/{p}').num_addresses for p in (27,26,22,30)])"` prints `[32, 64, 1024, 4]`, and `python3 -c "import ipaddress as i; print(i.ip_address('172.32.16.1').is_private)"` prints `False`.

### Lab 2: Trace one web request layer by layer
Goal: see DNS, the TCP handshake, TLS and HTTP happen as separate steps and name the layer of each.
1. Resolve the name: `dig +short example.com` and note the IP and the TTL from plain `dig example.com`.
2. Run `curl -v https://example.com -o /dev/null 2>&1 | head -n 30`. Mark the lines for connecting, the TLS handshake and the `GET` request.
3. In one terminal start a capture: `sudo tcpdump -ni any -c 12 host example.com and port 443`. In another run `curl -s -o /dev/null https://example.com`.
4. Find the SYN, SYN-ACK and ACK packets at the start of the capture.
5. Label each step with its layer: DNS lookup (7), TCP handshake (4), IP routing (3), the `GET` (7).

**Verify:** `dig +short example.com | head -n 1` prints an IPv4 address, `curl -s -o /dev/null -w "%{http_code}\n" https://example.com` prints `200`, and the tcpdump output shows flags `[S]`, `[S.]` and `[.]` in that order. (Packet output may be empty if you captured on the wrong interface; `-i any` avoids that.)

### Lab 3: Break and fix connectivity on a local server
Goal: practise the troubleshooting ladder by causing the three classic failures: nothing listening, wrong bind address, firewall block.
1. Start a server: `python3 -m http.server 8000 --bind 127.0.0.1 &`. Check `ss -ltnp | grep 8000`.
2. Test locally: `curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8000/`. Then try your LAN IP: `curl -m 3 http://$(hostname -I | awk '{print $1}'):8000/`. It fails because the server is bound to localhost only.
3. Restart it on all interfaces: `kill %1; python3 -m http.server 8000 --bind 0.0.0.0 &`, and repeat the LAN IP test.
4. Stop the server (`kill %1`) and run `curl -m 3 http://127.0.0.1:8000/`. Note "Connection refused": nothing is listening.
5. Optional, on a VM with console access only: restart the server, run `sudo ufw default deny incoming && sudo ufw allow OpenSSH && sudo ufw enable`, then `curl -m 3` from another machine and notice a timeout instead of a refusal. Undo with `sudo ufw disable`.

**Verify:** step 2 prints `200` for 127.0.0.1 but fails with `Connection refused` on the LAN IP; after step 3 the LAN test prints `200`; after step 4 `curl` prints `curl: (7) Failed to connect ... Connection refused`.

### Lab 4: Isolate containers with Docker networks
Goal: show that a cache on a private network is unreachable from the public-facing proxy, while the app tier can reach it.
1. Save the Compose file from the Commands section as `compose.yaml` in a new folder and run `docker compose up -d`.
2. Check the networks exist: `docker network ls | grep -E "edge|backend"`.
3. From the proxy (edge only), try to reach the cache by name: `docker compose exec proxy nc -zv -w 2 cache 6379`.
4. From the `tools` container (on both networks), try the same: `docker compose exec tools nc -zv -w 2 cache 6379`.
5. Test the published side: `curl -s http://127.0.0.1:8080 | head -n 5`. Confirm Redis is not published: `ss -ltn | grep 6379` prints nothing.

**Verify:** step 3 prints `bad address 'cache'` (the proxy shares no network with the cache); step 4 prints `cache (172.x.x.x:6379) open`; step 5 prints whoami lines starting with `Hostname:`; `ss -ltn | grep 6379` prints nothing. Clean up with `docker compose down`.

### Lab 5: One app through the whole pipeline: private, firewalled, HTTPS-ready
Goal: take your running project idea (the same small web app you will carry through every DevOps Hub lesson) from "reachable by anyone" to a properly networked deployment.
1. Pick the app: any container that listens on one port (for example your Flask or Node app, or `traefik/whoami` as a stand-in). Put it in `compose.yaml` with a Redis or Postgres service on an `internal: true` backend network, and publish only a proxy on `127.0.0.1:8080`.
2. Replace the proxy command with a Caddyfile mounted into the container (use the `app.example.com` block from the Commands section, with `localhost` as the site name for a local HTTPS test). Run `docker compose up -d`.
3. Check what listens on the host: `sudo ss -ltnp`. Only the proxy port (and SSH) should appear.
4. Set a host firewall on a VM or VPS you control: `ufw default deny incoming`, allow OpenSSH, 80 and 443, enable. (Do this only on a machine where you have console access.) Remember that Docker-published ports can bypass `ufw`, which is why you bound to `127.0.0.1` and publish only the proxy.
5. Write down the network diagram for your app: subnets, ports and which tier may talk to which, in the same style as the diagram at the top of this lesson. If you have a cloud account, turn it into the VPC Terraform from the Commands section, run `terraform plan` only, and do not apply a NAT gateway.
6. Add this to your project README as the "network design" section, so the next lessons (CI/CD, Kubernetes) can reuse it.

**Verify:** `curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8080` prints `200`; `sudo ss -ltnp | grep -c 6379` prints `0`; `sudo ufw status` shows `Status: active` with only 22, 80 and 443 allowed in; `terraform plan` (if used) shows only VPC, subnets, route table and security group resources to add.

## Common mistakes
- **`Connection refused` on a port you "opened"** — the firewall rule is fine but nothing is listening, or the app is bound to `127.0.0.1` → check `sudo ss -ltnp`, then bind to `0.0.0.0` (or the right interface).
- **Request hangs and times out** — a firewall or security group is silently dropping packets (refusal is instant, a drop is a timeout) → check security groups, NACLs, `ufw status`, and the cloud route table.
- **Site works by IP but not by name** — DNS is missing, wrong, or cached → `dig +short name`, compare with `dig @1.1.1.1 name`, check TTL and wait or flush the cache.
- **Subnet "runs out of IPs" or creation fails** — the CIDR was too small, overlaps another subnet, or you forgot the 5 addresses AWS reserves per subnet → size with 2^(32 - prefix) minus 5, leave growth room, use distinct blocks.
- **Browser says the site cannot be reached on port 80 after install** — only HTTPS is listening, or the browser forces `https://` → open both ports in the security group, redirect 80 to 443, or use `http://` explicitly.
- **Cannot SSH: "Permission denied (publickey)" or "UNPROTECTED PRIVATE KEY FILE"** — wrong user (`ubuntu` vs `ec2-user`), wrong key, or key permissions too open → `chmod 400 key.pem`, `ssh -i key.pem ubuntu@ip -v`.
- **Locked yourself out after enabling `ufw` or `PasswordAuthentication no`** — enabled before allowing SSH or before testing key login → allow `OpenSSH` first, test a second session before closing the first, keep console access.
- **Containers cannot find each other by name** — they are on the default bridge, which has no name DNS → use a user-defined network or Compose.
- **Container database reachable from the whole host** — you published `-p 5432:5432` or used `--network host` → do not publish backend ports; put them on an internal network, or bind to `127.0.0.1`.
- **`ufw deny` has no effect on a Docker published port** — Docker writes its own iptables rules ahead of ufw's → bind published ports to `127.0.0.1`, publish only the proxy, or filter in the `DOCKER-USER` chain.
- **Kubernetes Service has no endpoints / connection fails** — the selector does not match the Pod template labels (even one character) → `kubectl get endpoints`, compare labels, fix the selector.
- **`EXTERNAL-IP` stays `<pending>` for a LoadBalancer Service** — no cloud controller (minikube, kind) → use `kubectl port-forward`, `minikube tunnel`, or an Ingress.
- **Ingress shows an empty ADDRESS and routes nothing** — no Ingress controller installed, or wrong `ingressClassName` → install a controller and match the class.
- **NetworkPolicy does nothing** — the CNI does not enforce policies → use Calico or Cilium and test with a denied connection.
- **Certificate stays not ready or browsers warn** — DNS does not point at the server yet, port 80 blocked for the HTTP-01 challenge, or the certificate expired → fix DNS first, open 80, automate renewal with Caddy, certbot or cert-manager.

## Security notes
- Default deny. Open only the ports a role needs; expose SSH to known IPs or via a bastion, and never expose databases, Redis, Docker daemon ports or admin UIs (Grafana, Prometheus, Jenkins) to `0.0.0.0/0`.
- Never publish the Docker daemon on TCP 2375 (unauthenticated: whoever reaches it controls the host). If remote access is needed, use an SSH context (`docker context create ... --docker host=ssh://user@host`) or TLS with client certificates on 2376, and firewall it.
- Segment by tier: public subnet only for load balancers and bastions; app and data in private subnets. Security groups should reference other groups, not wide CIDR ranges, so one compromised host cannot reach everything (small blast radius).
- Put sensitive containers on their own user-defined network; avoid `--network host` and namespace sharing (`--pid=host`, `--privileged`) outside of a justified case, since it removes the isolation boundary.
- Use SSH keys only: `ed25519`, a passphrase, one key per person, `PasswordAuthentication no`, `PermitRootLogin no`, and `fail2ban` or `ufw limit` against brute force. Set `ForwardAgent no` and use ProxyJump instead of agent forwarding.
- Use TLS everywhere users connect, and prefer it between services too (mTLS with a mesh, or a private CA). HSTS on public sites. Automate certificate renewal; certificates expire silently and cause outages.
- In Kubernetes, start each namespace with a default-deny NetworkPolicy and add explicit allows; plain Pod-to-Pod HTTP lets a compromised Pod sniff or move sideways.
- Keep secrets out of images and repos, and protect webhooks: if you disable TLS verification on a webhook because the target has no certificate, treat that as a lab shortcut and put the target behind HTTPS.
- Know the cloud metadata address `169.254.169.254`: restrict container and Pod access to it, and require IMDSv2 on AWS so a server-side request bug cannot hand out instance credentials.
- Log and watch: keep firewall, proxy and auth logs, and alert on new listening ports (`ss -ltn` baseline) and unexpected outbound connections. Only capture packets on systems you are authorised to inspect.
- Do not expose lab monitoring (Prometheus, node exporter, Grafana with a weak password) through public load balancers in real environments; keep them internal behind authentication.

## Interview questions
**Q:** What happens when you type a URL into a browser?
**A:** The browser resolves the name through DNS, opens a TCP connection (SYN, SYN-ACK, ACK), performs a TLS handshake for HTTPS, then sends an HTTP request and receives the response. Each step can fail independently, which is why you debug them in order.

**Q:** What is the difference between a public and a private IP address?
**A:** A public IP is globally routable and unique; a private IP (10/8, 172.16/12, 192.168/16) only works inside a network and reaches the internet through NAT.

**Q:** How many addresses are in a /24, /16 and /27, and how do you work it out?
**A:** 256, 65,536 and 32, using 2^(32 - prefix). On AWS subtract 5 reserved addresses per subnet, so a /24 has 251 usable.

**Q:** What is a subnet and why use them?
**A:** A slice of a larger network used for isolation, security and organisation. It limits blast radius, because a compromise in one subnet does not automatically expose the others.

**Q:** What makes a subnet public or private in AWS?
**A:** Its route table. A public subnet has a `0.0.0.0/0` route to an Internet Gateway; a private one has none, or sends outbound traffic to a NAT gateway.

**Q:** TCP versus UDP?
**A:** TCP is connection-oriented, reliable and ordered (web, SSH, databases). UDP is connectionless and has no delivery guarantee but lower overhead (DNS queries, streaming, QUIC).

**Q:** Explain the TCP three-way handshake.
**A:** The client sends SYN, the server replies SYN-ACK, the client sends ACK, and the connection is open. If it never completes, suspect a firewall, a closed port or a routing problem.

**Q:** Name the OSI layers and which tools or devices sit where.
**A:** Application, Presentation, Session, Transport, Network, Data Link, Physical. Browsers and HTTP are layer 7, TCP and ports layer 4, routers and IP layer 3, switches and MACs layer 2.

**Q:** "Connection refused" versus "connection timed out", what does each suggest?
**A:** Refused means the host answered but nothing is listening (or a REJECT rule). A timeout means packets are being dropped or not routed, typically a firewall or security group.

**Q:** A site works by IP but not by name. What do you check?
**A:** DNS: `dig +short name`, compare against another resolver with `dig @1.1.1.1`, check the record type, TTL and caches, and `/etc/resolv.conf` or `resolvectl status`.

**Q:** What is a CNAME and what is a limitation?
**A:** An alias from one name to another name. It cannot coexist with other records at the zone apex, so use an A record or a provider alias record there.

**Q:** Security group versus network ACL?
**A:** A security group is stateful and attaches to instances; replies are allowed automatically. A NACL is stateless, applies to a subnet and needs explicit rules both ways.

**Q:** What are the Docker network drivers, and when would you use each?
**A:** Bridge (default, single host), host (shares the host stack, no isolation), none, and overlay for multi-host clusters. Use user-defined bridges for name-based DNS and isolation.

**Q:** How do you stop two containers on one host from talking to each other?
**A:** Put them on different user-defined networks. Containers on separate networks have no route to each other; the database goes on a network the public-facing container does not join.

**Q:** Difference between ClusterIP, NodePort and LoadBalancer?
**A:** ClusterIP is reachable only inside the cluster; NodePort opens a port (30000-32767) on every node; LoadBalancer asks the cloud for an external load balancer. Each includes the one before it.

**Q:** Service `port` versus `targetPort`?
**A:** `port` is what clients call on the Service; `targetPort` is the port the container listens on.

**Q:** Why use Ingress or Gateway API instead of one LoadBalancer per Service?
**A:** One entry point can route many services by host and path with TLS, saving cost and adding L7 features. Gateway API fixes Ingress's annotation sprawl and splits ownership between platform and app teams.

**Q:** A new Pod can reach every other Pod in the cluster. How do you restrict it?
**A:** Apply a default-deny NetworkPolicy to the namespace and add explicit allow rules, using a CNI that enforces policy such as Calico or Cilium.

**Q:** Scenario: a developer cannot SSH into a private EC2 instance. How do you debug?
**A:** Check they use the bastion (`ssh -J`), the key and username are right, the instance's security group allows 22 from the bastion's group, the bastion has a route, and `ss -ltn` shows sshd listening. Test from the bastion first to split the problem in two.

**Q:** Scenario: the app's HTTPS certificate expired overnight. What went wrong and how do you prevent it?
**A:** Renewal was manual or the ACME challenge failed (DNS or port 80 blocked). Use Caddy, certbot with a timer, or cert-manager, and add an alert on days until expiry.

## Quiz
### How many addresses are in a 10.0.0.0/22 block?
- [ ] 256
- [ ] 512
- [x] 1024
- [ ] 4096
> The host count is 2^(32 - 22) = 2^10 = 1024.

### Which range is NOT a private (RFC 1918) range?
- [ ] 10.20.30.40
- [ ] 172.20.5.5
- [x] 172.32.16.1
- [ ] 192.168.100.7
> Private 172 space is only 172.16.0.0 to 172.31.255.255, so 172.32.16.1 is public.

### On AWS, how many usable addresses does a /24 subnet have?
- [ ] 256
- [ ] 254
- [x] 251
- [ ] 250
> AWS reserves five addresses in every subnet, leaving 251 of the 256.

### What makes an AWS subnet "public"?
- [ ] It has a public name tag
- [x] Its route table sends 0.0.0.0/0 to an Internet Gateway
- [ ] It is larger than a /24
- [ ] Its security group allows port 80
> Public versus private is decided by the route to an Internet Gateway, not by names or ports.

### A `curl` to a server returns instantly with "Connection refused". What is the most likely cause?
- [ ] A cloud security group is dropping the packets
- [x] The host is reachable but nothing is listening on that port
- [ ] DNS cannot resolve the name
- [ ] The TLS certificate has expired
> An immediate refusal means the host replied with a reset, so no process owns the port; a drop would cause a timeout.

### Which command lists listening TCP ports and their owning processes on modern Ubuntu?
- [ ] ifconfig -a
- [ ] route -n
- [x] sudo ss -ltnp
- [ ] dig -x 127.0.0.1
> `ss` with -l, -t, -n and -p shows listening TCP sockets with the owning process, replacing netstat.

### Why can containers on the default Docker bridge not resolve each other by name?
- [ ] Containers never share a network
- [ ] Docker blocks DNS in all bridges
- [ ] The host firewall removes the records
- [x] Name-based DNS exists only on user-defined networks
> The default bridge lacks the embedded DNS that user-defined bridges and Compose networks provide.

### In Kubernetes, what does a Service with a selector that matches no Pods give you?
- [ ] A LoadBalancer with a random IP
- [ ] Traffic sent to the node's IP
- [x] A Service with no endpoints, so connections fail
- [ ] Automatic creation of matching Pods
> The Service watches Pods by label; with no match the Endpoints list is empty and nothing receives traffic.

### What is the default behaviour of Pod-to-Pod traffic in a cluster with no NetworkPolicies?
- [ ] Only Pods in the same Deployment can talk
- [ ] All traffic is denied
- [x] Every Pod can reach every other Pod
- [ ] Traffic requires mTLS
> Kubernetes is flat by default; you must add NetworkPolicies, enforced by the CNI, to restrict it.

### Why should you avoid exposing the Docker daemon on TCP port 2375?
- [ ] It is slower than the Unix socket
- [ ] The port is reserved for DNS
- [x] It is unauthenticated, so anyone who can reach it controls the host's containers
- [ ] It only works over IPv6
> Port 2375 is plain, unauthenticated remote Docker; use an SSH context or TLS client certificates on 2376 instead.

### Why does `ufw deny 8080` sometimes fail to block a Docker container published on 8080?
- [ ] ufw only handles UDP
- [x] Docker inserts its own iptables rules that are evaluated before ufw's
- [ ] Containers ignore all firewalls by design
- [ ] ufw is disabled while Docker runs
> Published ports are handled by Docker's NAT and FORWARD rules, so bind to 127.0.0.1 or filter in DOCKER-USER.

### Recall (Linux for DevOps): which command shows listening network sockets on a Linux host?
- [x] ss -ltnp
- [ ] chmod 755
- [ ] tar -xzf
- [ ] useradd
> <code>ss</code> with <code>-ltnp</code> lists listening TCP sockets and the owning process.

### Recall (Linux for DevOps): why must an SSH private key file have strict permissions such as 400 or 600?
- [ ] It makes the key shorter
- [ ] It speeds up the login
- [ ] It lets the key expire
- [x] SSH refuses a key that other users can read
> A private key readable by others is no longer private, so the SSH client rejects it.

### Recall (Linux for DevOps): what does a non-zero exit code mean in a shell?
- [x] The command failed
- [ ] The command succeeded
- [ ] The terminal closed
- [ ] A file was deleted
> Zero means success and any other value signals an error, which scripts and pipelines read.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `ip -br addr` | Brief list of interfaces and IPs |
| `ip route` | Show routing table and default gateway |
| `ip route get <ip>` | Show which route and interface reach an address |
| `resolvectl status` | Show DNS servers (systemd-resolved) |
| `ping -c 3 <host>` | Test ICMP reachability |
| `traceroute -n <host>` | List hops to a destination |
| `mtr -rwn <host>` | Combined ping and traceroute report |
| `dig +short <name>` | Resolve a name quickly |
| `dig @<server> <name>` | Query one specific DNS server |
| `dig +trace <name>` | Follow root, TLD and authoritative lookups |
| `sudo ss -ltnp` | Listening TCP ports with process |
| `nc -zv <host> <port>` | Test whether a TCP port is open |
| `curl -v <url>` | Show DNS, TCP, TLS and HTTP detail |
| `curl --resolve h:443:IP url` | Force a hostname to a chosen IP |
| `openssl s_client -connect h:443` | Inspect a server's TLS certificate |
| `sudo tcpdump -ni any port 53` | Capture DNS packets without name lookups |
| `sudo ufw allow 443/tcp` | Allow HTTPS through the host firewall |
| `ssh -J bastion target` | SSH through a jump host |
| `ssh -L 5432:host:5432 jump` | Forward a local port to a private service |
| `docker network create <n>` | New user-defined bridge network |
| `docker network inspect <n>` | Show subnet and attached containers |
| `kubectl get svc,endpoints` | Check Services and their backing Pods |
| `kubectl port-forward svc/x 8080:80` | Reach a Service from your laptop |
| CIDR `/n` | n fixed network bits; hosts = 2^(32 - n) |
| Private ranges | 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 |
| NAT | Rewrites addresses so private hosts share a public IP |
| Security group | Stateful, instance-level cloud firewall |
| ClusterIP / NodePort / LoadBalancer | Internal / node port 30000-32767 / cloud public LB |
| Ingress / Gateway API | L7 host and path routing into the cluster |
| NetworkPolicy | Pod-level firewall, enforced by the CNI |

## Go deeper
- Networking Concepts are Easy (Networking Explained in a simple way), Abhishek Veeramalla playlist — IPv4, binary octets, CIDR maths, subnets and ports.
- OSI Model Simplified, same playlist — following one request through the seven layers, DNS and the handshake.
- Day-28 Docker Networking: Bridge vs Host vs Overlay — custom bridge networks for isolating containers.
- Securing DevOps: Security in the Cloud (Julien Vehent, Manning, 2018) — security groups per tier, TLS, SSH hardening and bastions.
- DevOps Troubleshooting: Linux Server Best Practices (Kyle Rankin) — the network isolation ladder, DNS, tcpdump and port checks.
- DevOps with Kubernetes (Hideto Saito et al., Packt) — how Pod networking, Services, Ingress and NetworkPolicy work underneath.
- Kubernetes Services (Day 35 and 37), Ingress (Day 38) and the Gateway API explainer — Service types, Ingress controllers and Gateway API roles.
- Microservices Architecture (TryHackMe) and Container Vulnerabilities / Hardening rooms — service mesh with mTLS and exposed Docker daemon risks.
- AXEL DevOps Runbook — a real single-VPS layout: only 80 and 443 public, ufw, internal Docker network.
- https://docs.docker.com/engine/network/
- https://kubernetes.io/docs/concepts/services-networking/
- https://gateway-api.sigs.k8s.io/
- https://letsencrypt.org/docs/
- https://docs.aws.amazon.com/vpc/latest/userguide/
