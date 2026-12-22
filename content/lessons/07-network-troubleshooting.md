---
id: network-troubleshooting
title: "Network Troubleshooting: ARP, DHCP and the Path of a URL"
group: Foundations
order: 07
level: intermediate
time: 10h
summary: Follow one URL from your keyboard to a server and back, layer by layer, and learn the tools and the habits that find a network fault quickly, including ARP, DHCP, routing, NAT, TLS, proxies and 502 versus 504.
clear: true
---
## Overview
"The network is down" is the most common and least useful bug report. A network is a stack of small jobs, and each job can fail in a way that looks different. This module teaches you to follow a single request, such as opening `https://shop.example.com`, through every job in order: find the address, find the next machine on your own network, send the packet along the route, open a connection, set up encryption, speak HTTP and finally reach the application behind a proxy.

At each step you learn what the step does, which command shows it, what a healthy answer looks like and what each kind of failure looks like. The goal is a habit: never guess, test the layers from the bottom up and stop at the first one that fails.

[Networking Essentials](#networking) taught the concepts (IP, subnets, TCP, DNS, TLS). Here you apply them to broken systems. You need a Linux machine, or WSL, with `ip`, `ping`, `dig`, `curl`, `ss`, `tcpdump` and `openssl`. Some commands need `sudo`. Capture packets only on networks you own or are allowed to test.

**You will be able to:**
- Name the steps behind opening a URL and say which tool checks each one.
- Tell apart connection refused, timeout, DNS failure, TLS failure and 502 versus 504.
- Work bottom-up with ip, dig, nc, openssl and curl, and capture packets with tcpdump when commands disagree.
- Run a read-only triage script that stops at the first failing layer.

**Before you start:** You can use a Linux shell ([Linux for DevOps](#linux)) and know what IP, DNS and ports are ([Networking Essentials](#networking)).

## Why it matters
**Before:** a user says "the site is slow". An engineer restarts the web server, then the database, then the load balancer. Nothing changes because the real problem is a DNS server that answers after four seconds.

**After:** the engineer times each step with `curl -w`, sees `time_namelookup` at 4.0 seconds and the rest under 100 ms, and fixes the resolver in one change.

**Real-world example:** a 504 Gateway Timeout means the proxy waited for the app and gave up. A 502 Bad Gateway means the proxy got an invalid answer or could not connect. They look alike and have different fixes, so reading the status code correctly saves an hour.

## Diagram
```mermaid
flowchart TD
    A[Browser: https://shop.example.com] --> B[1 DNS: name to IP]
    B --> C[2 Routing: same network or gateway?]
    C --> D[3 ARP: IP to MAC of next hop]
    D --> E[4 TCP: connect to port 443]
    E --> F[5 TLS: certificate and keys]
    F --> G[6 HTTP: request and status]
    G --> H[7 Proxy or load balancer]
    H --> I[8 Application and database]
```
Test top to bottom in this order. The first step that fails tells you which team or tool owns the problem.

## Core concepts
### The path of a URL
Opening a URL does eight things in order. The browser asks DNS for the IP address. It decides whether that IP is on its own network or behind a gateway. It uses ARP to learn the hardware address of the next machine. It opens a TCP connection to the port. It starts TLS and checks the certificate. It sends an HTTP request. A proxy or load balancer may forward the request to an application, which may ask a database. A failure at step N makes every later step impossible, so you always test in order.

<!-- simple: Opening a web address is a relay race with eight runners: find the address, decide where to send it, learn the next machine's hardware address, connect, secure the line, ask, answer, show. If the page fails, one runner dropped the baton, and your job is to find which. -->
<!-- deep: In order: DNS lookup, local-or-gateway decision from the prefix, ARP for the next hop, TCP handshake, TLS handshake, HTTP request, server work, response. Each stage has its own tool and its own failure signature, so debugging means testing stages in order rather than guessing. -->

### Links, MAC addresses and ARP
On your local network, machines are reached by **MAC address**, a hardware address on the network card. IP addresses say where a packet is going overall, but the next hop on the wire needs a MAC. **ARP** (Address Resolution Protocol) asks the local network "who has IP 192.168.1.1?" and the owner replies with its MAC. The answer is kept for a short time in the **neighbour table**, shown with `ip neigh`.

ARP explains a class of confusing faults: two machines with the same IP (an address conflict) make the MAC flip between answers, a wrong subnet mask makes a machine ARP for something that is really behind the gateway, and `FAILED` or `INCOMPLETE` in `ip neigh` means nobody answered on that link.

<!-- simple: On your own street, houses are found by a house number stamped on the door (the MAC address). The IP address is the postal address for the whole country. ARP is shouting 'who has this IP?' down the street to learn the door number. -->
<!-- deep: Ethernet delivers frames by MAC. ARP maps an IPv4 address to a MAC on the local segment. <code>ip neigh</code> shows the cache: REACHABLE and STALE are healthy, FAILED and INCOMPLETE mean nobody replied, often a wrong VLAN, cable or address. -->

### IP addresses, subnets and the routing table
An IP address with a prefix, such as `192.168.1.25/24`, says which addresses are on the same network (here `192.168.1.0` to `192.168.1.255`). To reach any other address the machine sends the packet to a **gateway** listed in the **routing table**. `ip route` shows it. The line starting `default via` is the gateway for everything else. `ip route get 8.8.8.8` shows exactly which interface, gateway and source address will be used.

Typical faults: no default route (you can reach the local network but nothing else), a route that points to a dead gateway, and overlapping subnets (for example a VPN using the same range as your home network).

<!-- simple: The prefix tells a machine which addresses are on its own street. Everything else goes to the gateway, the street's exit, and the routing table is the list of which exit to use for where. -->
<!-- deep: <code>192.168.1.25/24</code> means the first 24 bits identify the network. The routing table picks the most specific matching route, falling back to <code>default via</code>. <code>ip route get ADDR</code> shows the exact route and source address chosen. -->

### DHCP: where an address comes from
Most machines get their address, gateway and DNS server from a **DHCP** server. The exchange has four steps called DORA: the client broadcasts **D**iscover, a server replies with **O**ffer, the client sends **R**equest for that offer and the server sends **A**cknowledge. The address is leased for a time and renewed halfway through.

When DHCP fails you see an address starting with `169.254` (a link-local address the machine gave itself), a missing default route or the wrong DNS server. Check the logs with `journalctl -u systemd-networkd` or `NetworkManager`, watch the exchange with `tcpdump -ni any port 67 or port 68`, and remember that a rogue second DHCP server on the network can hand out bad settings.

<!-- simple: DHCP is checking in at a hotel front desk: the machine shouts for a room, a desk offers one, the machine asks for it, and the desk confirms with the key (address, gateway and DNS server). -->
<!-- deep: DORA: Discover (broadcast), Offer, Request, Acknowledge over UDP ports 67 and 68. The lease has a time limit and is renewed. A 169.254.x.x address means no DHCP server answered. -->

### DNS: names to addresses
The resolver in your machine asks a configured DNS server, which may ask others, until it finds the record. `dig example.com` shows the answer, the server that gave it and the time taken. `dig +trace` shows the whole walk from the root servers. Common faults: the wrong resolver in `/etc/resolv.conf`, a record that was changed but is still cached (the **TTL** tells you how long), a missing record and a split-horizon setup where inside and outside answers differ.

Always test with `dig @8.8.8.8 name` and `dig @your-resolver name` to tell whether the problem is the record or your resolver.

<!-- simple: DNS is the phone book: a name goes in, a number comes out. If the book gives the wrong number or no answer, nothing else works, even though the server is fine. -->
<!-- deep: The stub resolver asks a configured recursive server, which walks from the root through the TLD to the authoritative server. <code>dig</code> shows the answer, TTL and the server that replied, and <code>+trace</code> shows the whole walk. Common faults: wrong resolver, stale record cached by TTL, split-horizon differences, missing record. -->

### TCP, ports and what "connection refused" means
A TCP connection starts with a three-way handshake. The three most common results are different problems. **Connection refused** means the machine answered and nothing listens on that port (or a firewall actively rejected it). **Timeout** means no answer at all, usually a firewall that drops packets or a wrong route. **Reset** means a connection was open and one side closed it abruptly.

`ss -tlnp` lists what is listening locally and which program owns it. `nc -vz host port` or `curl -v telnet://host:port` tests whether a port accepts connections from where you stand.

<!-- simple: Connecting to a port is knocking on a door. 'Refused' means someone opened and said nobody here by that name. 'Timeout' means nobody opened at all, often because the road is blocked on the way. -->
<!-- deep: TCP uses SYN, SYN-ACK, ACK. A refusal means a RST came back: the host is reachable but nothing listens, or a firewall rejects. A timeout means no reply, typically a firewall dropping packets or a routing problem. <code>ss -tlnp</code> lists local listeners. -->

### NAT and the firewall
Your home or cloud network usually has private addresses, and a router rewrites them to one public address with **NAT**. For incoming traffic, a **port forward** or **DNAT** rule maps a public port to a private machine. On Linux, rules live in netfilter, shown by `nft list ruleset` or `iptables -t nat -L -n -v`, and the **conntrack** table (`conntrack -L`) remembers active connections. A packet counter that does not move in a rule tells you the traffic never reached it.

Think of a firewall as a list read from top to bottom, with the first match winning. A single rule in the wrong order explains many "it works from here but not from there" faults.

<!-- simple: NAT is a receptionist who answers the company's single public phone number and passes calls to the right private desk. A firewall is the guard who decides which calls are allowed in at all. -->
<!-- deep: NAT rewrites addresses and ports and tracks flows in conntrack. DNAT or a port forward maps a public port to a private host. On Linux, netfilter holds the rules (<code>iptables</code> or <code>nft</code>). A rule whose packet counter never moves is not matching your traffic. IP forwarding must be on for a router. -->

### TLS and certificates
TLS encrypts the connection and proves who the server is. The server sends a certificate, and the client checks that it names the right host, is not expired, and chains to a trusted authority. `openssl s_client -connect host:443 -servername host` shows the chain and dates, and `curl -v` shows the handshake. Typical faults: an expired certificate, a certificate for another name, a missing intermediate certificate, a wrong system clock and a proxy that terminates TLS with its own certificate.

<!-- simple: TLS is a sealed envelope plus an ID card. The server shows a certificate to prove it is who it claims, and the client checks the name, the expiry date and who vouched for it. -->
<!-- deep: The client checks that the host name appears in the certificate's subject alternative names, that it is within its validity dates and that it chains to a trusted CA through correct intermediates. <code>openssl s_client -connect host:443 -servername host</code> shows the chain. A missing intermediate shows as 'unable to get local issuer certificate'. -->

### HTTP, proxies and the 502 versus 504 split
HTTP status codes tell you who is complaining. 4xx means the request was wrong (401 and 403 are about identity and permission, 404 is not found, 429 is too many requests). 5xx means the server side failed. When a proxy or load balancer sits in front, two codes matter: **502 Bad Gateway** means the proxy could not get a valid reply from the application (it refused, crashed or sent garbage), and **504 Gateway Timeout** means the application was too slow and the proxy gave up waiting. A 502 usually points to a crashed or unreachable app. A 504 points to a slow app, a slow database or a proxy timeout set too low.

<!-- simple: Status codes say who is unhappy. 4xx means 'your request was wrong'. 5xx means 'our side broke'. When a middleman sits in front, 502 means the middleman got a bad answer and 504 means the answer never came in time. -->
<!-- deep: 401 means authentication is missing, 403 permission is denied, 404 not found, 429 rate limited. 502 Bad Gateway is an invalid response from the upstream, often a crashed or wrongly addressed backend. 504 Gateway Timeout means the upstream was too slow or unreachable. Look at the proxy and upstream logs, not just the client. -->

### VPNs and tunnels
A VPN or tunnel wraps traffic inside other traffic. **WireGuard** is a small, fast example: each side has a key pair, lists the other side's public key and the addresses it may send, and a virtual interface carries the traffic. Failures follow a pattern: no handshake (a firewall blocks the UDP port or a key is wrong), a handshake but no traffic (wrong `AllowedIPs` or a missing route), and slowness from a smaller **MTU** that makes packets fragment. `wg show` prints the latest handshake time, which is the first thing to check.

<!-- simple: A tunnel is a sealed pipe through the public internet. Both ends need to agree on keys and which addresses go inside. When it breaks, either the two ends never met, or they met but the addresses are wrong. -->
<!-- deep: WireGuard uses a key pair per peer, an interface address, a peer public key and AllowedIPs. <code>wg show</code> displays the latest handshake. No handshake suggests a key, endpoint or firewall problem; a handshake with no traffic suggests AllowedIPs or routing; large packets failing suggests MTU. -->

### A layer-by-layer method
Work from the bottom. First the link (`ip link`: is the interface up with a carrier?). Then the address and route (`ip addr`, `ip route get`). Then the neighbour (`ip neigh`). Then DNS (`dig`). Then TCP (`nc`, `ss`). Then TLS (`openssl s_client`). Then HTTP (`curl -v`). Then the proxy and the application logs. At every step write down what you expected, what you saw and what you concluded. When two steps both look fine and the result is still wrong, compare with a working machine and find the one difference.

<!-- simple: Fix it from the ground up. Check the cable, then the address, then the neighbours, then names, then the door, then the envelope, then the conversation. Skipping ahead wastes time testing the roof of a house with no floor. -->
<!-- deep: Order: <code>ip link</code>, <code>ip addr</code>, <code>ip route get</code>, <code>ip neigh</code>, <code>dig</code>, <code>nc</code> and <code>ss</code>, <code>openssl s_client</code>, then <code>curl -v</code>. Stop at the first layer that fails, and form a hypothesis before changing anything. -->

### Capturing packets with tcpdump
When commands disagree with your theory, look at the wire. `tcpdump -ni eth0 host 10.0.0.5 and port 443` prints packets, and `-w file.pcap` saves them to open in Wireshark. Read the pattern: a SYN with no SYN-ACK means the packet is lost or dropped, a SYN-ACK that never gets an ACK points to asymmetric routing, and a RST is an active refusal. Capture the smallest filter you can, for the shortest time, on a system you are allowed to inspect, and remember that captures can contain private data.

<!-- simple: When commands and your theory disagree, listen at the wire. tcpdump is a stethoscope for packets: you see who spoke, who answered and who stayed silent. -->
<!-- deep: <code>tcpdump -ni eth0 host X and port 443</code> filters traffic, <code>-w file.pcap</code> saves it for Wireshark. A SYN with no SYN-ACK means loss or a drop, a SYN followed by RST means refusal, and retransmissions point to loss. It needs root, so capture only what you are allowed to. -->

## Commands and examples
Replace the example names and addresses with your own. Commands that read state are safe; the ones that change state say so.

### See your link, address and route
The first three commands for any problem. Look for `state UP`, an address and a `default via` line.

```bash
ip -br link
ip -br addr
ip route
ip route get 1.1.1.1
```

**Predict first.** What do you expect to see in <code>ip -br addr</code> on a healthy machine? <details><summary>Check your prediction</summary>An interface in state UP with an IPv4 address and a prefix. <code>ip route</code> should show a <code>default via</code> line. Not run here: this workspace has no real network.</details>

**Trace it.**
1. Check the link state.
2. Check the address.
3. Check the route.
4. Ask which route a destination uses.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ip -br ___
ip -br ___
ip route
ip route ___ 1.1.1.1
```
<details><summary>Check the blanks</summary><code>link</code>, <code>addr</code>, <code>get</code></details>

### Read the neighbour table and test ARP
`REACHABLE` or `STALE` is healthy. `FAILED` or `INCOMPLETE` means nobody answered. `arping` needs root.

```bash
ip neigh
GW=$(ip route | awk '/default/ {print $3; exit}')
echo "gateway: $GW"
sudo arping -c 3 -I "$(ip route get "$GW" | awk '{for(i=1;i<=NF;i++) if($i=="dev") print $(i+1); exit}')" "$GW"
ip neigh show "$GW"
```

**Predict first.** What does a neighbour entry in state FAILED mean? <details><summary>Check your prediction</summary>That nobody answered the ARP request, so the next hop is missing or on the wrong network. REACHABLE and STALE are healthy. Not run here: it needs a live network (arping needs root).</details>

**Trace it.**
1. Find the gateway from the route table.
2. List neighbours.
3. Send ARP probes to the gateway.
4. Read the state.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ip ___
GW=$(ip route | awk '/default/ {print $3; exit}')
echo "gateway: $GW"
```
<details><summary>Check the blanks</summary><code>neigh</code></details>

### Watch DHCP happen
Capture the DORA exchange on the DHCP ports, then ask for a new lease in another terminal. This changes your address briefly, so do it on a lab machine.

```bash
sudo tcpdump -ni any -c 8 'port 67 or port 68'
# in a second terminal, on a machine using dhclient:
sudo dhclient -r && sudo dhclient -v
# on a machine using NetworkManager:
nmcli device reapply eth0
```

**Predict first.** Which four packets appear, in order, when a client gets a lease? <details><summary>Check your prediction</summary>Discover, Offer, Request, Acknowledge. Not run here: it needs a lab machine, root and a DHCP server.</details>

**Trace it.**
1. Start a capture on ports 67 and 68.
2. Release the lease in another terminal.
3. Renew it.
4. Read the four packets in order.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo tcpdump -ni any -c 8 'port ___ or port ___'
```
<details><summary>Check the blanks</summary><code>67</code>, <code>68</code></details>

### Check the DNS step
Time the lookup, query a second resolver and trace the full path.

```bash
dig example.com +noall +answer +stats
dig @8.8.8.8 example.com +short
dig @1.1.1.1 example.com +short
dig +trace example.com | tail -15
cat /etc/resolv.conf
resolvectl status 2>/dev/null | head -20
```

**Predict first.** If <code>dig @8.8.8.8</code> and <code>dig @1.1.1.1</code> agree but your default resolver differs, where is the fault? <details><summary>Check your prediction</summary>In your configured resolver or its cache, since the public ones agree. <code>+trace</code> shows the full walk. Not run here: it needs internet access.</details>

**Trace it.**
1. Time the lookup with +stats.
2. Ask a second resolver.
3. Ask a third.
4. Trace from the root.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
dig example.com +noall +answer +___
dig @___ example.com +short
dig +trace example.com | tail -15
```
<details><summary>Check the blanks</summary><code>stats</code>, <code>8.8.8.8</code></details>

### Test a port, a listener and a refusal
Show which program listens locally, then probe a remote port and read the three possible outcomes.

```bash
ss -tlnp
nc -vz example.com 443
nc -vz -w 3 example.com 81
curl -sS -o /dev/null --connect-timeout 3 http://example.com:81/ ; echo "exit: $?"
```

**Predict first.** Which of the three probes will print 'refused' and which will time out? <details><summary>Check your prediction</summary>A closed port on a reachable host usually refuses quickly; a filtered port times out after the wait. The curl exit code 7 means connection failed and 28 means timeout. Not run here: it needs internet access.</details>

**Trace it.**
1. List local listeners.
2. Probe a port that should be open.
3. Probe a closed port with a timeout.
4. Read the exit code.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ss -___
nc -vz example.com 443
nc -vz -w ___ example.com 81
```
<details><summary>Check the blanks</summary><code>tlnp</code>, <code>3</code></details>

### Time every step of an HTTP request
`curl -w` prints the time spent in each phase. A large `time_namelookup`, `time_connect` or `time_appconnect` points to DNS, TCP or TLS. A large gap between `time_starttransfer` and `time_appconnect` points to the application.

```bash
curl -s -o /dev/null https://example.com/ -w '
dns:       %{time_namelookup}
tcp:       %{time_connect}
tls:       %{time_appconnect}
first byte:%{time_starttransfer}
total:     %{time_total}
status:    %{http_code}
'
```

**Predict first.** If <code>time_namelookup</code> is large and the rest are small, which step is slow? <details><summary>Check your prediction</summary>DNS. A large <code>time_connect</code> points at TCP, <code>time_appconnect</code> at TLS and a big gap before the first byte at the application. Not run here: it needs a real URL.</details>

**Trace it.**
1. Fetch the URL, discarding the body.
2. Print each timing variable.
3. Compare them in order.
4. Blame the biggest jump.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -s -o /dev/null -w 'dns %{time_namelookup}\n' ___
```
<details><summary>Check the blanks</summary><code>https://example.com</code></details>

### Inspect a TLS certificate
Check the names, the issuer, the dates and the chain.

```bash
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
echo | openssl s_client -connect example.com:443 -servername example.com -showcerts 2>/dev/null | grep -E 's:|i:'
```

**Predict first.** Which three details do you check on a certificate? <details><summary>Check your prediction</summary>The host name in the subject alternative names, the validity dates, and that the chain reaches a trusted CA. Not run here: it needs a live TLS server.</details>

**Trace it.**
1. Connect with s_client and a server name.
2. Print subject and issuer.
3. Print the dates.
4. Check the alternative names.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
echo | openssl s_client -connect example.com:443 -servername ___ 2>/dev/null | openssl x509 -noout -___
```
<details><summary>Check the blanks</summary><code>example.com</code>, <code>dates</code></details>

### Pretend a name resolves somewhere else
Test a server before you change DNS by telling `curl` which IP to use for a name.

```bash
curl -sv --resolve shop.example.com:443:203.0.113.10 https://shop.example.com/ -o /dev/null 2>&1 | grep -E 'Connected|subject|HTTP/'
```

**Predict first.** Why use <code>--resolve</code> instead of editing DNS first? <details><summary>Check your prediction</summary>It points one curl at a chosen IP while keeping the real host name for TLS and the Host header, so you can test a new server before DNS changes. Not run here: the address is a documentation example.</details>

**Trace it.**
1. Pick the new server's IP.
2. Tell curl to map the name to it.
3. Check Connected and the certificate.
4. Change DNS only if it works.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -sv --___ shop.example.com:443:203.0.113.10 https://shop.example.com/
```
<details><summary>Check the blanks</summary><code>resolve</code></details>

### Look at NAT and firewall rules
Read the counters: a rule whose packet count never moves is not matching your traffic.

```bash
sudo iptables -t nat -L -n -v --line-numbers
sudo nft list ruleset | head -60
sudo conntrack -L 2>/dev/null | head
sysctl net.ipv4.ip_forward
```

**Predict first.** What does a rule whose packet counter stays at zero tell you? <details><summary>Check your prediction</summary>That no traffic matched it, so the rule is wrong, in the wrong place or the traffic takes another path. <code>ip_forward</code> must be 1 for routing. Not run here: it needs root.</details>

**Trace it.**
1. List the NAT table with counters.
2. Read nftables.
3. Check conntrack.
4. Check forwarding.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo iptables -t ___ -L -n -v --line-numbers
sysctl net.ipv4.___
```
<details><summary>Check the blanks</summary><code>nat</code>, <code>ip_forward</code></details>

### Find a path problem with mtr and tracepath
`mtr` combines ping and traceroute. A loss that starts at one hop and continues to the end is real, while loss at one hop only is usually rate limiting.

```bash
mtr -rwc 20 example.com
tracepath example.com
ping -c 4 -M do -s 1472 example.com    # tests a 1500 byte MTU without fragmentation
```

**Predict first.** Loss that starts at hop 6 and continues to the end of the path: real or rate limiting? <details><summary>Check your prediction</summary>Real. Loss only at one middle hop that disappears afterwards is usually the router rate limiting its replies. The <code>-M do -s 1472</code> ping tests whether a full-size 1500-byte packet fits. Not run here: it needs internet access.</details>

**Trace it.**
1. Run mtr in report mode.
2. Find where loss begins.
3. See if it continues to the end.
4. Test the path MTU.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mtr -rwc ___ example.com
ping -c 4 -M ___ -s 1472 example.com
```
<details><summary>Check the blanks</summary><code>20</code>, <code>do</code></details>

### A minimal WireGuard tunnel
Two machines, one tunnel. Generate keys on each side, exchange public keys, then bring the interface up. The key values are placeholders.

```bash
wg genkey | tee privatekey | wg pubkey > publickey
sudo tee /etc/wireguard/wg0.conf > /dev/null <<'EOF'
[Interface]
Address = 10.8.0.1/24
PrivateKey = <this machine's private key>
ListenPort = 51820

[Peer]
PublicKey = <other machine's public key>
AllowedIPs = 10.8.0.2/32
EOF
sudo chmod 600 /etc/wireguard/wg0.conf
sudo wg-quick up wg0
sudo wg show
ping -c 2 10.8.0.2
```

**Predict first.** What does <code>wg show</code> reveal when no handshake has happened? <details><summary>Check your prediction</summary>No latest handshake line for the peer, which suggests a wrong key, endpoint or a blocked UDP port. Not run here: it needs two machines and root.</details>

**Trace it.**
1. Generate a private key and its public key.
2. Write the interface config.
3. Add the peer's public key and AllowedIPs.
4. Bring the interface up and check.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
wg genkey | tee privatekey | wg ___ > publickey
sudo wg-quick ___ wg0
```
<details><summary>Check the blanks</summary><code>pubkey</code>, <code>up</code></details>

### Capture and read a handshake
Capture a short HTTPS connection and read the flags: `S` is SYN, `S.` is SYN-ACK, `.` is ACK, `R` is reset.

```bash
sudo tcpdump -ni any -c 12 'host example.com and tcp port 443' &
sleep 1; curl -s -o /dev/null https://example.com/; wait
sudo tcpdump -ni any -w capture.pcap -c 50 'port 53' &
sleep 1; dig example.com > /dev/null; wait
tcpdump -nr capture.pcap | head
```

**Predict first.** A SYN with no SYN-ACK: what does that mean? <details><summary>Check your prediction</summary>The packet was lost or dropped before the server answered, typically a firewall drop or a routing problem. A SYN followed by RST means refusal. Not run here: it needs root and a network.</details>

**Trace it.**
1. Start the capture.
2. Make a short HTTPS request.
3. Read the flags.
4. Match them to the three-way handshake.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo tcpdump -ni any -c 12 'host example.com and tcp port ___'
```
<details><summary>Check the blanks</summary><code>443</code></details>

### A small triage script
Run the whole path in order and stop at the first failure. It uses only read-only commands.

```bash
#!/usr/bin/env bash
# triage-url.sh - usage: ./triage-url.sh shop.example.com [port]
host="${1:?usage: $0 host [port]}"; port="${2:-443}"
step() { printf '\n== %s ==\n' "$1"; }
fail() { printf 'FAILED at: %s\n' "$1"; exit 1; }

step "1 link and route"
ip route get 1.1.1.1 >/dev/null 2>&1 || fail "no route to the internet"
ip route | grep -q '^default' || fail "no default route"

step "2 DNS"
ip=$(dig +short "$host" | tail -1)
[ -n "$ip" ] || fail "DNS gave no answer for $host"
echo "$host -> $ip"

step "3 TCP port $port"
nc -vz -w 3 "$ip" "$port" || fail "cannot connect to $ip:$port"

step "4 TLS"
if [ "$port" = "443" ]; then
  echo | openssl s_client -connect "$ip:$port" -servername "$host" 2>/dev/null \
    | openssl x509 -noout -dates || fail "TLS handshake or certificate"
fi

step "5 HTTP"
curl -sS -o /dev/null -w 'status %{http_code} in %{time_total}s\n' "https://$host/" || fail "HTTP request"
echo "all steps passed"
```

**Predict first.** Why does the triage script use only read-only commands? <details><summary>Check your prediction</summary>So it is safe to run on any machine during an incident. It checks the layers in order and stops at the first failure. Not run here: it needs a real host.</details>

**Trace it.**
1. Take the host and port as arguments.
2. Resolve the name.
3. Test the TCP port.
4. Test TLS and HTTP and report.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
host="${1:?usage: $0 host [port]}"; port="${2:-___}"
```
<details><summary>Check the blanks</summary><code>443</code></details>

## Try it
### Lab 1: Read your own network
Goal: describe your machine's network without guessing.
1. Run `ip -br addr`, `ip route` and `ip neigh`.
2. Write down your address and prefix, the gateway, the DNS server and the MAC of the gateway.
3. Check that the gateway's IP is inside your subnet.

**Verify:** you can say, from the output alone, how many addresses are in your subnet and which interface leaves the machine for the internet.

### Lab 2: Break DNS and fix it
Goal: tell a DNS fault from a network fault.
1. Edit a copy of `/etc/hosts` or use `dig @192.0.2.1 example.com +time=2 +tries=1` to simulate an unreachable resolver.
2. Observe the failure with `dig` and with `curl`.
3. Show that `curl --resolve example.com:443:<ip>` still works.

**Verify:** you can explain in one sentence why the connection works with the IP but not with the name.

### Lab 3: Three kinds of failure
Goal: recognise refused, timed out and reset.
1. Start a listener on port 9000 (`python3 -m http.server 9000`) and connect: it works.
2. Stop it and connect again: connection refused.
3. Add a firewall rule that drops port 9000 (`sudo iptables -A INPUT -p tcp --dport 9000 -j DROP`), start the listener and connect from another machine: timeout. Remove the rule afterwards.

**Verify:** you can match each of the three results to a cause, and you removed the rule with `iptables -D`.

### Lab 4: Find the slow step
Goal: locate where time goes in a request.
1. Run the `curl -w` example against three different sites.
2. For each, say which phase is the largest.
3. Repeat the slow one with `dig` and `mtr`.

**Verify:** you can name the slowest phase for each site and back it with a second tool.

### Lab 5: A 502 and a 504 on purpose
Goal: reproduce both proxy errors.
1. Run a tiny app on port 8000 and an Nginx proxy in front of it.
2. Stop the app and request through the proxy: 502.
3. Start an app that sleeps 10 seconds before answering and set `proxy_read_timeout 3s;`: 504.

**Verify:** you see 502 when the app is down and 504 when it is slow, and the Nginx error log names the reason each time.

### Lab 6: Layer-by-layer triage
Goal: run the method on a fault someone else made.
1. Ask a friend to break one thing between two machines (a route, a DNS entry, a firewall rule, a port).
2. Use only the order in this module to find it, writing down each step.
3. Fix it and write the one-line root cause.

**Verify:** your notes show a stop at the first failing layer, with a command and output as evidence, not a guess.

## Common mistakes
- **Restarting things before testing** — you destroy the evidence and fix nothing → measure first, change one thing and measure again.
- **Testing only with `ping`** — ICMP can be blocked while the service works, or work while the port is closed → test the actual port and protocol.
- **Blaming DNS or the firewall by habit** — it feels familiar and wastes time → follow the layers in order.
- **Ignoring the resolver** — you query only the system default and miss a bad resolver → ask a second resolver directly with `dig @server`.
- **Confusing refused with timeout** — they point to opposite problems → refused means someone answered, timeout means nobody did.
- **Reading a 502 as slowness** — you raise timeouts instead of fixing a crashed app → 502 is bad or no reply, 504 is too slow.
- **Forgetting the system clock** — certificates look invalid when the time is wrong → check `date` and time sync on both sides.
- **Capturing too much** — huge captures hide the problem and hold private data → use tight filters and short captures.
- **Changing firewall rules over SSH without a safety net** — you lock yourself out → schedule an automatic rollback or use the provider console.

## Security notes
- **Capture only what you may inspect** — packet captures can contain passwords, cookies and personal data, so get permission, filter tightly and delete files when done.
- **Do not disable TLS verification to "fix" errors** — `curl -k` hides the real problem and trains a bad habit; fix the certificate or the trust store.
- **Treat open ports as a decision** — use `ss -tlnp` to list listeners and close or firewall anything you did not mean to expose.
- **Scan only networks you own** — port scans against others can be illegal.
- **Protect VPN keys** — a WireGuard private key gives access to the tunnel, so keep the config file mode at `600` and rotate keys if one leaks.
- **Watch for rogue DHCP and ARP spoofing on shared networks** — they let an attacker redirect traffic, so use HTTPS everywhere and consider DHCP snooping on managed switches.

## Interview questions
**Q:** Walk me through what happens when you open a URL.
**A:** DNS resolves the name to an IP, routing decides the next hop, ARP finds its MAC if it is on the local network, TCP connects to the port, TLS sets up encryption and checks the certificate, HTTP sends the request, a proxy may forward it and the application answers.

**Q:** What does ARP do?
**A:** It maps an IP address on the local network to the hardware (MAC) address of the machine that owns it, and stores the answer in the neighbour table.

**Q:** How does DHCP work?
**A:** The client broadcasts Discover, a server sends an Offer, the client sends a Request for it and the server sends an Acknowledge. The client gets an address, gateway, DNS server and a lease time.

**Q:** A machine has an address starting with 169.254. What does that mean?
**A:** It did not get an answer from a DHCP server and assigned itself a link-local address. Check the cable or Wi-Fi, the DHCP server and the VLAN.

**Q:** What is the difference between connection refused and a timeout?
**A:** Refused means the host replied that nothing listens on that port or a rule rejected it. A timeout means no reply, typically a dropped packet from a firewall or a wrong route.

**Q:** What is the difference between 502 and 504?
**A:** 502 means the gateway got an invalid response or could not connect to the upstream. 504 means the upstream did not answer in time.

**Q:** How do you find where a request is slow?
**A:** Use `curl -w` to time DNS, connect, TLS and first byte, then investigate the largest phase with `dig`, `mtr` or the application logs.

**Q:** What is NAT and why can it cause trouble?
**A:** NAT rewrites addresses so private networks share a public IP. It breaks anything that carries addresses inside the data, and it hides which machine a connection belongs to unless you read the connection tracking table.

**Q:** How do you troubleshoot a VPN that connects but passes no traffic?
**A:** Check the latest handshake, the allowed IPs on both sides, routes, forwarding and firewall rules, and test the MTU.

**Q:** When do you use tcpdump?
**A:** When the tools disagree or you need proof of what is on the wire. Use a narrow filter and read the TCP flags to see whether packets arrive, get answered or get reset.

**Q:** A site works by IP address but not by name. What is wrong and how do you confirm it?
**A:** That points to DNS. I query the name with dig or nslookup against the configured resolver and a public one, and check the resolver settings and caches to see where the answer fails.

**Q:** What does a timeout tell you compared with a connection refused?
**A:** A refusal means the packet reached a host that actively rejected it, for example nothing is listening on that port. A timeout means no reply came back, which suggests a firewall dropping packets, a wrong route or a host that is down.

**Q:** How does ARP fit into a local network connection?
**A:** Before sending to an address on the same subnet, the host needs the destination's MAC address and asks for it with ARP. The reply is cached, and a wrong or stale entry can send traffic to the wrong place.

**Q:** What is your method for network problems?
**A:** I work layer by layer from the bottom: link and IP, then routing and gateway, then DNS, then the port and service, then the application. At each step I test with a simple tool and change one thing at a time.

## Quiz
### What is ARP used for?
- [ ] Translating names to IP addresses
- [x] Finding the MAC address that goes with an IP address on the local network
- [ ] Encrypting traffic
- [ ] Assigning IP addresses
> DNS maps names to IPs. ARP maps an IP on the same link to a hardware address.

### In the DHCP exchange, which message comes first?
- [ ] Offer
- [ ] Request
- [x] Discover
- [ ] Acknowledge
> The order is Discover, Offer, Request, Acknowledge.

### A connection to a port returns "connection refused" immediately. What does it mean?
- [ ] A firewall silently dropped the packet
- [x] The host answered and nothing is listening on that port, or a rule rejected it
- [ ] DNS failed
- [ ] The certificate is invalid
> A fast refusal is an answer. A silent timeout is the sign of dropped packets.

### What does a 504 from a reverse proxy usually mean?
- [ ] The proxy crashed
- [ ] The client sent a bad request
- [x] The upstream application did not answer within the timeout
- [ ] The TLS certificate expired
> 504 is a gateway timeout. A 502 would suggest an invalid reply or a refused connection.

### Which command shows which interface and gateway will be used for a destination?
- [ ] `ip neigh`
- [x] `ip route get ADDRESS`
- [ ] `ss -tlnp`
- [ ] `dig ADDRESS`
> It prints the chosen interface, gateway and source address for that destination.

### Why can a rule's packet counter staying at zero be a useful clue?
- [ ] It means the rule is broken
- [x] It shows your traffic never matched that rule, so look at earlier rules or the route
- [ ] It means the firewall is off
- [ ] It means traffic is encrypted
> Counters show which rules actually see packets.

### What should you check first when a TLS certificate "suddenly" looks invalid on one machine?
- [ ] The CPU load
- [x] The system clock and the certificate's dates and names
- [ ] The disk space
- [ ] The routing table
> A wrong clock makes valid certificates look expired or not yet valid.

### A WireGuard tunnel is up but nothing passes. Which command shows whether a handshake ever happened?
- [ ] `ip neigh`
- [x] `wg show`
- [ ] `ss -s`
- [ ] `dig`
> `wg show` prints the latest handshake time for each peer.

### What is the best first step when someone says "the network is down"?
- [ ] Restart the router
- [x] Check the layers in order from link and address up to the application, noting evidence
- [ ] Reinstall the operating system
- [ ] Change the DNS server
> A method finds the failing layer and stops guessing.

### Why is `curl -k` a bad fix for a certificate error?
- [ ] It is slower
- [x] It turns off verification, so it hides the real problem and removes the protection TLS gives
- [ ] It breaks DNS
- [ ] It only works on Windows
> Fix the certificate, the name or the trust store instead of ignoring the check.

### Recall (Networking Essentials): which protocol turns a name into an IP address?
- [ ] ARP
- [ ] DHCP
- [x] DNS
- [ ] NAT
> DNS maps names to addresses; ARP maps IPs to MACs on the local segment.

### Recall (Shell Scripting): what does <code>set -e</code> do?
- [ ] Prints every command
- [x] Exits the script when a simple command fails
- [ ] Makes variables read-only
- [ ] Runs the script in the background
> It stops the script at the first failing command, which is why diagnostics use it carefully.

### Recall (Git): what do you use to undo a commit that is already shared?
- [x] git revert
- [ ] git reset --hard
- [ ] git stash
- [ ] git blame
> Revert adds a new commit that undoes the old one without rewriting shared history.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `ip -br addr` / `ip -br link` | Addresses and link state |
| `ip route get IP` | The route a packet to IP will use |
| `ip neigh` | ARP and neighbour table |
| `arping -c 3 IP` | Test ARP reachability on the local network |
| `dig @server name` | Ask a specific DNS server |
| `dig +trace name` | Walk from the root servers to the answer |
| `ss -tlnp` | Listening TCP ports and their programs |
| `nc -vz host port` | Test whether a port accepts connections |
| `curl -w '%{time_namelookup} ...'` | Time each phase of a request |
| `openssl s_client -connect host:443 -servername host` | Inspect a TLS handshake |
| `tcpdump -ni any 'host H and port P'` | Capture packets on a filter |
| `mtr -rwc 20 host` | Path with loss and latency per hop |
| `wg show` | WireGuard handshake and traffic |
| 502 / 504 | Bad reply from upstream / upstream too slow |

## Go deeper
- `man ip`, `man ss`, `man tcpdump`, `man dig` on your own machine.
- RFC 2131 (DHCP) and RFC 826 (ARP) for the original protocol descriptions.
- Wireshark User's Guide: https://www.wireshark.org/docs/wsug_html_chunked/
- WireGuard quick start: https://www.wireguard.com/quickstart/
- Cloudflare Learning Center on DNS, TLS and HTTP status codes: https://www.cloudflare.com/learning/
- [Networking Essentials](#networking) and [DevSecOps Pipeline](#devsecops) in this course.
