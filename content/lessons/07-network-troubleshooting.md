---
id: network-troubleshooting
title: "Network Troubleshooting: ARP, DHCP and the Path of a URL"
group: Foundations
order: 07
level: intermediate
time: 10h
summary: Follow one URL from your keyboard to a server and back, layer by layer, and learn the tools and the habits that find a network fault quickly, including ARP, DHCP, routing, NAT, TLS, proxies and 502 versus 504.
---
## Overview
"The network is down" is the most common and least useful bug report. A network is a stack of small jobs, and each job can fail in a way that looks different. This module teaches you to follow a single request, such as opening `https://shop.example.com`, through every job in order: find the address, find the next machine on your own network, send the packet along the route, open a connection, set up encryption, speak HTTP and finally reach the application behind a proxy.

At each step you learn what the step does, which command shows it, what a healthy answer looks like and what each kind of failure looks like. The goal is a habit: never guess, test the layers from the bottom up and stop at the first one that fails.

Module 4 taught the concepts (IP, subnets, TCP, DNS, TLS). Here you apply them to broken systems. You need a Linux machine, or WSL, with `ip`, `ping`, `dig`, `curl`, `ss`, `tcpdump` and `openssl`. Some commands need `sudo`. Capture packets only on networks you own or are allowed to test.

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

### Links, MAC addresses and ARP
On your local network, machines are reached by **MAC address**, a hardware address on the network card. IP addresses say where a packet is going overall, but the next hop on the wire needs a MAC. **ARP** (Address Resolution Protocol) asks the local network "who has IP 192.168.1.1?" and the owner replies with its MAC. The answer is kept for a short time in the **neighbour table**, shown with `ip neigh`.

ARP explains a class of confusing faults: two machines with the same IP (an address conflict) make the MAC flip between answers, a wrong subnet mask makes a machine ARP for something that is really behind the gateway, and `FAILED` or `INCOMPLETE` in `ip neigh` means nobody answered on that link.

### IP addresses, subnets and the routing table
An IP address with a prefix, such as `192.168.1.25/24`, says which addresses are on the same network (here `192.168.1.0` to `192.168.1.255`). To reach any other address the machine sends the packet to a **gateway** listed in the **routing table**. `ip route` shows it. The line starting `default via` is the gateway for everything else. `ip route get 8.8.8.8` shows exactly which interface, gateway and source address will be used.

Typical faults: no default route (you can reach the local network but nothing else), a route that points to a dead gateway, and overlapping subnets (for example a VPN using the same range as your home network).

### DHCP: where an address comes from
Most machines get their address, gateway and DNS server from a **DHCP** server. The exchange has four steps called DORA: the client broadcasts **D**iscover, a server replies with **O**ffer, the client sends **R**equest for that offer and the server sends **A**cknowledge. The address is leased for a time and renewed halfway through.

When DHCP fails you see an address starting with `169.254` (a link-local address the machine gave itself), a missing default route or the wrong DNS server. Check the logs with `journalctl -u systemd-networkd` or `NetworkManager`, watch the exchange with `tcpdump -ni any port 67 or port 68`, and remember that a rogue second DHCP server on the network can hand out bad settings.

### DNS: names to addresses
The resolver in your machine asks a configured DNS server, which may ask others, until it finds the record. `dig example.com` shows the answer, the server that gave it and the time taken. `dig +trace` shows the whole walk from the root servers. Common faults: the wrong resolver in `/etc/resolv.conf`, a record that was changed but is still cached (the **TTL** tells you how long), a missing record and a split-horizon setup where inside and outside answers differ.

Always test with `dig @8.8.8.8 name` and `dig @your-resolver name` to tell whether the problem is the record or your resolver.

### TCP, ports and what "connection refused" means
A TCP connection starts with a three-way handshake. The three most common results are different problems. **Connection refused** means the machine answered and nothing listens on that port (or a firewall actively rejected it). **Timeout** means no answer at all, usually a firewall that drops packets or a wrong route. **Reset** means a connection was open and one side closed it abruptly.

`ss -tlnp` lists what is listening locally and which program owns it. `nc -vz host port` or `curl -v telnet://host:port` tests whether a port accepts connections from where you stand.

### NAT and the firewall
Your home or cloud network usually has private addresses, and a router rewrites them to one public address with **NAT**. For incoming traffic, a **port forward** or **DNAT** rule maps a public port to a private machine. On Linux, rules live in netfilter, shown by `nft list ruleset` or `iptables -t nat -L -n -v`, and the **conntrack** table (`conntrack -L`) remembers active connections. A packet counter that does not move in a rule tells you the traffic never reached it.

Think of a firewall as a list read from top to bottom, with the first match winning. A single rule in the wrong order explains many "it works from here but not from there" faults.

### TLS and certificates
TLS encrypts the connection and proves who the server is. The server sends a certificate, and the client checks that it names the right host, is not expired, and chains to a trusted authority. `openssl s_client -connect host:443 -servername host` shows the chain and dates, and `curl -v` shows the handshake. Typical faults: an expired certificate, a certificate for another name, a missing intermediate certificate, a wrong system clock and a proxy that terminates TLS with its own certificate.

### HTTP, proxies and the 502 versus 504 split
HTTP status codes tell you who is complaining. 4xx means the request was wrong (401 and 403 are about identity and permission, 404 is not found, 429 is too many requests). 5xx means the server side failed. When a proxy or load balancer sits in front, two codes matter: **502 Bad Gateway** means the proxy could not get a valid reply from the application (it refused, crashed or sent garbage), and **504 Gateway Timeout** means the application was too slow and the proxy gave up waiting. A 502 usually points to a crashed or unreachable app. A 504 points to a slow app, a slow database or a proxy timeout set too low.

### VPNs and tunnels
A VPN or tunnel wraps traffic inside other traffic. **WireGuard** is a small, fast example: each side has a key pair, lists the other side's public key and the addresses it may send, and a virtual interface carries the traffic. Failures follow a pattern: no handshake (a firewall blocks the UDP port or a key is wrong), a handshake but no traffic (wrong `AllowedIPs` or a missing route), and slowness from a smaller **MTU** that makes packets fragment. `wg show` prints the latest handshake time, which is the first thing to check.

### A layer-by-layer method
Work from the bottom. First the link (`ip link`: is the interface up with a carrier?). Then the address and route (`ip addr`, `ip route get`). Then the neighbour (`ip neigh`). Then DNS (`dig`). Then TCP (`nc`, `ss`). Then TLS (`openssl s_client`). Then HTTP (`curl -v`). Then the proxy and the application logs. At every step write down what you expected, what you saw and what you concluded. When two steps both look fine and the result is still wrong, compare with a working machine and find the one difference.

### Capturing packets with tcpdump
When commands disagree with your theory, look at the wire. `tcpdump -ni eth0 host 10.0.0.5 and port 443` prints packets, and `-w file.pcap` saves them to open in Wireshark. Read the pattern: a SYN with no SYN-ACK means the packet is lost or dropped, a SYN-ACK that never gets an ACK points to asymmetric routing, and a RST is an active refusal. Capture the smallest filter you can, for the shortest time, on a system you are allowed to inspect, and remember that captures can contain private data.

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

### Read the neighbour table and test ARP
`REACHABLE` or `STALE` is healthy. `FAILED` or `INCOMPLETE` means nobody answered. `arping` needs root.

```bash
ip neigh
GW=$(ip route | awk '/default/ {print $3; exit}')
echo "gateway: $GW"
sudo arping -c 3 -I "$(ip route get "$GW" | awk '{for(i=1;i<=NF;i++) if($i=="dev") print $(i+1); exit}')" "$GW"
ip neigh show "$GW"
```

### Watch DHCP happen
Capture the DORA exchange on the DHCP ports, then ask for a new lease in another terminal. This changes your address briefly, so do it on a lab machine.

```bash
sudo tcpdump -ni any -c 8 'port 67 or port 68'
# in a second terminal, on a machine using dhclient:
sudo dhclient -r && sudo dhclient -v
# on a machine using NetworkManager:
nmcli device reapply eth0
```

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

### Test a port, a listener and a refusal
Show which program listens locally, then probe a remote port and read the three possible outcomes.

```bash
ss -tlnp
nc -vz example.com 443
nc -vz -w 3 example.com 81
curl -sS -o /dev/null --connect-timeout 3 http://example.com:81/ ; echo "exit: $?"
```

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

### Inspect a TLS certificate
Check the names, the issuer, the dates and the chain.

```bash
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
echo | openssl s_client -connect example.com:443 -servername example.com -showcerts 2>/dev/null | grep -E 's:|i:'
```

### Pretend a name resolves somewhere else
Test a server before you change DNS by telling `curl` which IP to use for a name.

```bash
curl -sv --resolve shop.example.com:443:203.0.113.10 https://shop.example.com/ -o /dev/null 2>&1 | grep -E 'Connected|subject|HTTP/'
```

### Look at NAT and firewall rules
Read the counters: a rule whose packet count never moves is not matching your traffic.

```bash
sudo iptables -t nat -L -n -v --line-numbers
sudo nft list ruleset | head -60
sudo conntrack -L 2>/dev/null | head
sysctl net.ipv4.ip_forward
```

### Find a path problem with mtr and tracepath
`mtr` combines ping and traceroute. A loss that starts at one hop and continues to the end is real, while loss at one hop only is usually rate limiting.

```bash
mtr -rwc 20 example.com
tracepath example.com
ping -c 4 -M do -s 1472 example.com    # tests a 1500 byte MTU without fragmentation
```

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

### Capture and read a handshake
Capture a short HTTPS connection and read the flags: `S` is SYN, `S.` is SYN-ACK, `.` is ACK, `R` is reset.

```bash
sudo tcpdump -ni any -c 12 'host example.com and tcp port 443' &
sleep 1; curl -s -o /dev/null https://example.com/; wait
sudo tcpdump -ni any -w capture.pcap -c 50 'port 53' &
sleep 1; dig example.com > /dev/null; wait
tcpdump -nr capture.pcap | head
```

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
- Module 4 (Networking Essentials) and Module 29 (DevSecOps Pipeline) in this course.
