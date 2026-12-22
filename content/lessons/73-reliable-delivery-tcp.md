---
id: reliable-delivery-tcp
title: "Error Detection, Flow Control, Media Access and TCP"
group: Network Engineering
order: 73
level: intermediate
time: 18h
summary: How data survives a noisy, shared, congested network: parity, checksums, CRC and Hamming codes, stop-and-wait and sliding windows (go-back-N and selective repeat), ALOHA and CSMA, UDP and the TCP handshake, retransmission timers and congestion control, each implemented and run
clear: true
---

## Overview
A network is not reliable. Bits flip, frames collide on shared media, packets are dropped when a queue fills, and a fast sender can drown a slow receiver. The layers above exist to hide these problems: the link layer detects damaged frames, the transport layer repairs losses and slows down when the network is crowded, and the application sees a clean stream.

This module teaches those mechanisms as small algorithms you can run. You will compute parity, a checksum, a CRC and a Hamming code, size a sliding window from the link's delay, compare go-back-N with selective repeat, see how ALOHA and CSMA share a medium, open a real TCP connection on your own machine, estimate a retransmission timer, and plot a congestion window over time.

It is the most theoretical module in the Network Engineer path and the one most often asked about in university networking courses and technical interviews. The reward is practical: when a transfer is slow, you will know whether to look at loss, delay, window size or congestion.

After this lesson you will be able to: detect and correct bit errors with parity, checksum, CRC and Hamming codes; compute link utilisation and the window size needed to fill a path; explain and compare stop-and-wait, go-back-N and selective repeat; describe how ALOHA, CSMA/CD and CSMA/CA share a medium; read a TCP handshake and explain sequence numbers, retransmission and flow control; and describe slow start and congestion avoidance.

**You will be able to:**
- Detect and correct bit errors with parity, checksum, CRC and Hamming codes, and say what each can miss.
- Explain stop-and-wait, Go-Back-N and Selective Repeat, and why windows are needed on long links.
- Describe the TCP handshake, acknowledgements, retransmission timers and flow control.
- Follow slow start and AIMD congestion control and compare with UDP.

**Before you start:** You know what ports, TCP and UDP are ([Networking Essentials](#networking)) and can read binary and short Python programs.

## Why it matters
**Before:** a file download crawls at 2 Mbps over a 1 Gbps link between two data centres. Nobody can say why. The team blames the ISP, buys a bigger circuit and the speed does not change, because the real limit was the TCP window against a 40 ms round-trip time.

**After:** the engineer calculates the bandwidth-delay product, finds the window was smaller than the pipe, enables window scaling, and sees the same link reach near line rate. They also know when a slow link is caused by loss (congestion control backs off) rather than by distance.

**Real-world example:** a clinic's video consultations stutter over a satellite link. Using the mechanisms in this module, the team chooses UDP-based real-time streaming with forward error correction instead of TCP, because waiting half a second for a retransmission is worse than losing one frame.

## Diagram
```mermaid
flowchart LR
    A[Sender] -->|segments| B[Network<br/>noise, queues, collisions]
    B -->|damaged or lost| C[Detect: parity, checksum, CRC]
    C --> D[Repair: retransmit with ARQ<br/>or correct with FEC]
    D --> E[Control the rate: flow window<br/>and congestion window]
    E --> F[Receiver: ordered stream]
```
Detection tells you something is wrong. ARQ or FEC repairs it. Flow control protects the receiver and congestion control protects the network.

## Core concepts
### Error detection: parity, 2D parity and the checksum
Errors happen when noise flips bits in transit. The cheapest detection is a **parity bit**: add one bit so the number of 1s is even (even parity) or odd. It catches any **single-bit** error but misses any error that flips two bits. **Two-dimensional parity** arranges data in rows and columns and adds a parity bit for each row and each column. A single-bit error makes exactly one row and one column fail, so the bit can be **located and corrected**; two-bit errors are still detected in most patterns.

The **Internet checksum** (used in IP, UDP and TCP headers) adds the data as 16-bit words using one's-complement arithmetic and stores the complement of the sum. The receiver adds everything including the checksum and expects all ones. It is cheap to compute in software but weak: it misses errors that cancel out, such as swapped words. That is why the link layer uses a stronger CRC underneath.

- **Parity:** one extra bit, detects single-bit errors only
- **2D parity:** locates and corrects a single flipped bit
- **Internet checksum:** 16-bit one's-complement sum, cheap but weak
- **Why layers:** the checksum catches errors a CRC cannot (such as in a router's memory)

<!-- flow: Data:doc|Add check bits:gear|Send:net|Receiver checks:check -->
<!-- say: The sender adds check information. | The data and check bits travel together. | The receiver recomputes the check. | A mismatch means an error. -->
<!-- ex: 0,1 -->
<!-- q: How many bit errors can single parity always detect? | detects = ___   # an odd number of flipped bits is caught; how many guaranteed?
print(detects) | 1 | A second flip restores the parity. -->

<!-- simple: Parity is a one-bit tripwire: add a bit so the count of ones is even, and any single flip trips it. A grid of parity bits (rows and columns) can even pinpoint the flipped bit. The checksum adds the data in chunks, but it has blind spots. -->
<!-- deep: Even parity detects any odd number of flips. 2D parity locates one flipped bit at the intersection of the failing row and column, so it can correct it. The Internet checksum (RFC 1071) is a ones' complement sum of 16-bit words, cheap but blind to reordered words. -->

### CRC: the cyclic redundancy check
A **CRC** treats the data as one long binary number, divides it by an agreed **generator polynomial** using modulo-2 arithmetic (subtraction is XOR, with no carries), and sends the **remainder** as the check value (the **FCS**, which Ethernet places at the end of every frame). The receiver divides the whole frame including the FCS; a remainder of zero means no detected error.

A good generator catches **all single-bit errors, all double-bit errors in typical frame lengths, any odd number of errors** (when the generator includes the factor x+1) and **every burst of errors no longer than the degree of the generator**. CRC-32 (used by Ethernet, ZIP and PNG) detects bursts up to 32 bits and misses roughly one random corruption in 4 billion. It is fast in hardware, which is why every Ethernet frame carries one. A CRC is for accidental errors, not an attacker: anyone can compute a matching CRC for tampered data, so use a cryptographic hash or MAC (see the security modules) when you need security.

- **Modulo-2 division:** XOR, no carries
- **FCS = remainder:** appended to the frame
- **Burst detection:** any burst up to the degree of the generator
- **Not security:** use HMAC or a hash against attackers

<!-- flow: Data bits:doc|Divide by generator:gear|Append remainder:code|Receiver gets zero:check -->
<!-- say: The data is read as a binary number. | It is divided by the generator polynomial. | The remainder is appended. | The receiver divides again and expects zero. -->
<!-- ex: 2 -->
<!-- q: What does the receiver expect as the remainder for an intact frame? | remainder = ___
print(remainder) | 0 | Data plus FCS divides evenly. -->

<!-- simple: A CRC treats the data as a huge number and divides it by an agreed pattern, keeping only the remainder. The receiver divides again: a zero remainder means the frame is probably intact. -->
<!-- deep: Modulo-2 division uses XOR with no carries. The sender appends the remainder, so the whole frame divides evenly by the generator. CRC-32 is used by Ethernet. CRC catches burst errors well but is not secure against deliberate tampering. -->

### Error correction: Hamming codes and ARQ versus FEC
Detection alone forces a retransmission. **Forward error correction (FEC)** adds enough redundancy that the receiver can fix some errors itself. The classic example is the **Hamming code**. In Hamming(7,4), 4 data bits are protected by 3 parity bits placed at positions 1, 2 and 4 of a 7-bit word. Each parity bit checks the positions whose binary numbers contain its own bit. After a bit flips, the three parity checks form a binary number called the **syndrome** that **names the position of the bad bit**, so the receiver flips it back. In general you need r parity bits with 2^r ≥ m + r + 1 for m data bits.

The design choice is **ARQ (automatic repeat request)** versus FEC. ARQ resends data on error: efficient when errors are rare and the delay of a resend is acceptable (TCP, Ethernet-based links). FEC spends bandwidth on every packet but avoids waiting: valuable on long-delay or one-way links (satellite, deep space, video broadcast, mobile radio, storage media). Modern systems often combine them, using stronger codes such as Reed-Solomon and LDPC.

- **Hamming(7,4):** parity at positions 1, 2, 4; syndrome names the bad bit
- **r parity bits:** 2^r ≥ m + r + 1
- **ARQ:** detect and resend
- **FEC:** correct without resending; costs bandwidth

<!-- flow: Encode 4 bits:doc|Flip one bit:fire|Compute syndrome:eye|Correct it:check -->
<!-- say: Four data bits become a seven-bit word. | Noise flips one bit. | The syndrome points to its position. | The receiver flips it back. -->
<!-- ex: 3 -->
<!-- q: Which positions hold parity bits in Hamming(7,4)? | positions = [1, ___, 4]
print(positions) | 2 | Powers of two. -->

<!-- simple: Correction means adding extra bits so the receiver can fix a small error without asking again. ARQ instead detects and asks for a resend. -->
<!-- deep: Hamming(7,4) adds 3 parity bits to 4 data bits, and the syndrome of the failing checks gives the position of a single flipped bit. FEC suits links where retransmission is costly, like satellites. ARQ suits most wired links where errors are rare. -->

### Flow control and ARQ: stop-and-wait and sliding windows
**Flow control** stops a fast sender from overwhelming a slow receiver, and **ARQ** repairs lost data using acknowledgements and timers. The simplest scheme is **stop-and-wait**: send one frame, wait for its ACK, send the next. It is correct but wasteful on long links. With transmission time Tt and one-way propagation delay Tp, utilisation is **U = Tt / (Tt + 2·Tp)**. Define **a = Tp / Tt**; then U = 1 / (1 + 2a). On a 1 Gbps link with 20 ms of delay, U is a few thousandths of a percent.

The cure is **pipelining**: keep several frames in flight with a **sliding window** of size W, so U = min(1, W / (1 + 2a)). The window needed to fill the pipe is **1 + 2a** frames. Two classic designs: **Go-Back-N** uses a sender window of up to N but the receiver accepts only the next in-order frame, so one loss forces the sender to resend that frame and everything after it. **Selective Repeat** lets the receiver buffer out-of-order frames and the sender resends only the missing ones, at the cost of buffers and bookkeeping. With k-bit sequence numbers the window limits are **N ≤ 2^k − 1 for Go-Back-N** and **W ≤ 2^(k−1) for Selective Repeat**; larger windows make old and new frames indistinguishable.

- **Stop-and-wait:** U = 1 / (1 + 2a), poor on long paths
- **Sliding window:** keep W frames in flight; need 1 + 2a to fill the pipe
- **Go-Back-N:** receiver accepts in order only; resend from the loss
- **Selective Repeat:** buffer and resend only what is missing; W ≤ 2^(k-1)

<!-- flow: Send window:net|Receiver ACKs:check|Window slides:gear|Loss: resend:fire -->
<!-- say: The sender transmits up to a window of frames. | The receiver acknowledges them. | The window slides forward. | A loss triggers a resend, of one frame or of many depending on the protocol. -->
<!-- ex: 4,5 -->
<!-- q: What is the window size (in frames) needed to fill a pipe where a = 99? | window = 1 + 2 * ___
print(window) | 99 | 1 + 2a frames. -->

<!-- simple: Stop-and-wait sends one frame and waits, which wastes a long fast link. A window lets many frames be in flight, like a conveyor with many parcels travelling at once. -->
<!-- deep: Utilisation of stop-and-wait is about 1/(1+2a) where a is propagation delay over transmission time. Go-Back-N resends from the first missing frame, Selective Repeat resends only the lost one. Windows must be about the bandwidth-delay product to fill a link. -->

### Media access: sharing one channel
When many stations share one channel, the **MAC protocol** decides who may transmit. **Random access** protocols let stations try and recover from collisions. **Pure ALOHA** transmits whenever a station has data; a frame survives only if nobody else sends in the two frame-times around it, giving a best throughput of **18.4 %** (S = G·e^(−2G)). **Slotted ALOHA** forces starts at slot boundaries, halving the vulnerable window to 36.8 % (S = G·e^(−G)). **CSMA** (carrier sense) listens before sending. **CSMA/CD** (collision detection) also listens while sending, aborts on a collision, and backs off for a random time that doubles after each collision; it was the rule of shared-cable Ethernet, and full-duplex switched links no longer need it. **CSMA/CA** (collision avoidance) is used by Wi-Fi: because a wireless station cannot hear a collision while sending, it waits a random backoff before each frame, and the receiver acknowledges every frame (optionally with RTS/CTS to handle hidden stations).

**Controlled access** removes collisions by organising turns: **polling** (a master asks each station), **reservation** and **token passing** (the station holding the token may send). **Channelisation** divides the medium: **FDMA** by frequency, **TDMA** by time slot and **CDMA** by unique code, as used in cellular networks.

- **ALOHA:** max 18.4 % pure, 36.8 % slotted
- **CSMA/CD:** listen, send, abort on collision, random exponential backoff (old Ethernet)
- **CSMA/CA:** random backoff plus ACKs (Wi-Fi)
- **Controlled and channelised:** token, polling; FDMA, TDMA, CDMA

<!-- flow: Listen:eye|Send:net|Collision?:fire|Back off and retry:clock -->
<!-- say: The station listens for a quiet channel. | It starts transmitting. | A collision may corrupt the frame. | The station waits a random time and retries. -->
<!-- ex: 6 -->
<!-- q: What is the maximum throughput of slotted ALOHA (as a percent)? | max_percent = 36.___
print(max_percent) | 8 | 1 / e is about 0.368. -->

<!-- simple: When many stations share one channel, rules decide who may talk. ALOHA lets anyone try and accept collisions, and slotted ALOHA makes everyone start at tick marks to halve the collisions. -->
<!-- deep: Pure ALOHA peaks at about 18.4 percent throughput and slotted ALOHA at 36.8 percent. CSMA listens before talking, CSMA/CD detects collisions on classic Ethernet and CSMA/CA avoids them on Wi-Fi. -->

### UDP, TCP and the three-way handshake
The transport layer gives each application a **port** and either a light or a reliable service. **UDP** is the light one: an 8-byte header (source port, destination port, length, checksum), no connection, no ordering, no retransmission. It suits DNS, voice, video and games where speed beats perfection, and it is the base for QUIC. **TCP** is a reliable, ordered, connection-oriented byte stream with a 20-byte (or longer) header carrying ports, **sequence and acknowledgement numbers**, flags (SYN, ACK, FIN, RST), the receive **window** and a checksum.

A TCP connection starts with the **three-way handshake**: the client sends **SYN** with its initial sequence number, the server replies **SYN-ACK** with its own and an acknowledgement, and the client sends **ACK**. Both sides now agree on starting numbers and can send. Data is cut into segments up to the **MSS** (usually 1460 bytes on Ethernet), each numbered by the first byte it carries; the ACK number is the **next byte expected**. A connection closes with **FIN** from each side (a four-step exchange) or abruptly with **RST**. Knowing the states (LISTEN, SYN_SENT, ESTABLISHED, TIME_WAIT) lets you read `ss` and spot half-open floods.

- **UDP:** 8-byte header, no guarantees
- **TCP:** reliable ordered stream, sequence and ACK numbers
- **Handshake:** SYN, SYN-ACK, ACK
- **Close:** FIN each way, or RST; MSS about 1460

<!-- flow: Client SYN:laptop|Server SYN-ACK:server|Client ACK:laptop|Data flows:net -->
<!-- say: The client sends SYN. | The server answers SYN-ACK. | The client sends ACK. | The connection is established and data flows. -->
<!-- ex: 7,10 -->
<!-- q: How many segments make up the TCP three-way handshake? | segments = ___
print(segments) | 3 | SYN, SYN-ACK, ACK. -->

<!-- simple: UDP is a postcard: quick, no promise it arrives. TCP is a phone call: set up first (three-way handshake), then a reliable ordered conversation. -->
<!-- deep: UDP has an 8-byte header and no connection. TCP opens with SYN, SYN-ACK, ACK, then numbers bytes and acknowledges them. Ports identify the application. Choose UDP for DNS and real-time media, TCP for web, mail and files. -->

### TCP reliability and flow control
TCP numbers every byte, and the receiver's cumulative ACK says 'I have everything up to here'. If the sender hears nothing within the **retransmission timeout (RTO)** it resends. The RTO must adapt to the path, so TCP keeps a smoothed round-trip time **SRTT** and a variation **RTTVAR** and sets **RTO = SRTT + 4·RTTVAR** (RFC 6298). Too small means false resends; too large means slow recovery. If the receiver sees a gap it repeats the last ACK; after **three duplicate ACKs** the sender resends the missing segment immediately (**fast retransmit**) without waiting for the timer. **SACK** lets the receiver report exactly which ranges it holds so only gaps are resent.

**Flow control** is the receiver's job: in every ACK it advertises its **receive window (rwnd)**, the free buffer space, and the sender never has more than that unacknowledged. A window of 0 pauses the sender. Because the 16-bit window field is only 64 KB, **window scaling** multiplies it so high-bandwidth, high-delay paths can be filled. The throughput limit is therefore **window / RTT**: a 64 KB window over a 100 ms path cannot exceed about 5 Mbps whatever the link speed.

- **Cumulative ACKs and RTO:** resend on timeout; RTO from SRTT and RTTVAR
- **Fast retransmit:** three duplicate ACKs
- **rwnd:** the receiver paces the sender
- **Throughput ≤ window / RTT:** use window scaling on long fat paths

<!-- flow: Send segments:net|Receiver ACKs:check|Gap seen:fire|Fast retransmit:gear -->
<!-- say: The sender transmits numbered segments. | The receiver sends cumulative ACKs. | A gap produces duplicate ACKs. | Three duplicates trigger a fast retransmit. -->
<!-- ex: 8 -->
<!-- q: How many duplicate ACKs trigger a fast retransmit? | dupacks = ___
print(dupacks) | 3 | The usual threshold. -->

<!-- simple: TCP numbers every byte and the receiver says 'I have everything up to here'. If an ack does not come back in time, the sender resends, and the timer adapts to how fast the network currently is. -->
<!-- deep: Cumulative ACKs plus a retransmission timeout (RTO) from smoothed RTT and variation (RFC 6298). Three duplicate ACKs trigger fast retransmit. The receiver's advertised window provides flow control so the sender cannot overrun it. -->

### TCP congestion control
Flow control protects the receiver. **Congestion control** protects the network: if every sender transmits as fast as it can, queues overflow and everyone loses packets. TCP keeps a second window, the **congestion window (cwnd)**, and sends at most min(cwnd, rwnd). It infers congestion from loss and probes for capacity.

The classic algorithm (Reno) has phases. **Slow start**: cwnd begins small (about 10 segments in modern stacks) and doubles every round-trip until it reaches the slow-start threshold **ssthresh**. **Congestion avoidance**: cwnd grows by about one segment per round trip (additive increase). On a **triple duplicate ACK** TCP halves cwnd (multiplicative decrease) and continues in **fast recovery**. On a **timeout**, a harsher signal, ssthresh is set to half of cwnd and cwnd restarts from one segment in slow start. This **AIMD** (additive increase, multiplicative decrease) pattern makes flows share a bottleneck fairly. Modern variants differ: **CUBIC** (the Linux default) grows along a cubic curve to use fast long paths better, and **BBR** estimates bandwidth and delay instead of reacting to loss. Oversized buffers cause **bufferbloat**: a queue fills, latency soars and loss signals arrive late.

- **Slow start:** double each RTT until ssthresh
- **Congestion avoidance:** +1 segment per RTT
- **Loss:** triple duplicate ACK halves cwnd; timeout resets to 1
- **CUBIC and BBR:** modern algorithms; bufferbloat is the enemy

<!-- flow: Slow start:chart|Congestion avoidance:chart|Loss:fire|Halve and continue:gear -->
<!-- say: cwnd doubles each round trip. | After ssthresh it grows by one. | A loss signals congestion. | TCP backs off and probes again. -->
<!-- ex: 9 -->
<!-- q: What does AIMD stand for? | name = 'additive increase, ___ decrease'
print(name) | multiplicative | Halving is multiplicative. -->

<!-- simple: Flow control protects the receiver. Congestion control protects the road: start slowly, speed up fast, then creep up until packets are lost, then back off. -->
<!-- deep: Slow start doubles the congestion window each RTT until ssthresh. Congestion avoidance adds about one segment per RTT. On loss, the window is cut (halved on triple duplicate ACK, reset to 1 on timeout in Reno). This additive-increase multiplicative-decrease keeps flows fair. -->

## Commands and examples
### Parity and 2D parity: detect, locate and correct
Add parity to a block of bits, flip one bit in transit, and use the failing row and column to find and fix it.
```python
def add_parity(rows):
    rows = [r + [sum(r) % 2] for r in rows]                       # row parity bit (even parity)
    col = [sum(r[i] for r in rows) % 2 for i in range(len(rows[0]))]   # column parity row
    return rows + [col]

def check(block):
    bad_rows = [i for i, r in enumerate(block) if sum(r) % 2]
    bad_cols = [j for j in range(len(block[0])) if sum(r[j] for r in block) % 2]
    return bad_rows, bad_cols

data = [[1, 0, 1, 1], [0, 1, 1, 0], [1, 1, 0, 0]]
block = add_parity(data)
print("clean block errors:", check(block))
block[1][2] ^= 1                                                   # noise flips one bit
r, c = check(block)
print("failing rows:", r, "failing columns:", c, "-> bad bit at row", r[0], "column", c[0])
block[r[0]][c[0]] ^= 1                                             # correct it
print("after correction:", check(block), "| data restored:", [row[:4] for row in block[:3]] == data)
block[0][0] ^= 1; block[0][1] ^= 1                                 # two flips in one row
print("two flips in a row are still noticed:", check(block))
```
Expected: one failing row and one failing column pinpoint the flipped bit and it is corrected; two flips in one row show failures in two columns, so the error is detected.

**Predict first.** When the bad bit is at row 1 and column 2, which parity checks fail? <details><summary>Check your prediction</summary>Row 1 and column 2, and their intersection locates the bad bit so it can be flipped back. I ran it: the block was restored, and two flips in one row were still noticed.</details>

**Trace it.**
1. Add a parity bit per row and column.
2. Flip one bit.
3. Find the failing row and column.
4. Flip the bit at the intersection.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
bit_to_fix = (bad_rows[0], ___[0])
```
<details><summary>Check the blanks</summary><code>bad_cols</code></details>

### The Internet checksum, and its blind spot
Compute the RFC 1071 checksum, verify it, and show that swapping two 16-bit words slips past it.
```python
def checksum(data):
    if len(data) % 2: data += b"\x00"
    total = 0
    for i in range(0, len(data), 2):
        total += (data[i] << 8) | data[i + 1]
        total = (total & 0xFFFF) + (total >> 16)                   # fold the carry back in (one's complement)
    return ~total & 0xFFFF

msg = b"HELLO NETWORKING!!"
c = checksum(msg)
print(f"checksum {c:#06x}")
print("receiver sums data + checksum and expects 0:", checksum(msg + c.to_bytes(2, "big")) == 0)
bad = bytearray(msg); bad[0] ^= 0x01
print("one flipped bit changes the checksum:", checksum(bytes(bad)) != c)
swapped = msg[2:4] + msg[0:2] + msg[4:]
print("swapping two 16-bit words goes unnoticed:", checksum(swapped) == c)
```
Expected: the flipped bit is detected, but the swapped words give the same checksum, which is the weakness that makes a CRC at the link layer worthwhile.

**Predict first.** Why does swapping two 16-bit words slip past the checksum? <details><summary>Check your prediction</summary>Addition is commutative, so the sum is the same in either order. I ran it: one flipped bit changed the checksum, but the swap printed True for 'goes unnoticed'.</details>

**Trace it.**
1. Add the 16-bit words.
2. Fold the carry back in.
3. Invert the result.
4. Verify by summing to zero.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
total = (total & 0xFFFF) + (total >> ___)
```
<details><summary>Check the blanks</summary><code>16</code></details>

### CRC by long division, and CRC-32 against zlib
Do the textbook modulo-2 division, then implement the Ethernet CRC-32 bit by bit and compare it with Python's zlib.
```python
import zlib

def mod2_remainder(data_bits, gen_bits):
    data = list(map(int, data_bits + "0" * (len(gen_bits) - 1)))   # append zeros for the remainder
    gen = list(map(int, gen_bits))
    for i in range(len(data_bits)):
        if data[i]:
            for j, g in enumerate(gen): data[i + j] ^= g              # XOR the generator in
    return "".join(map(str, data[-(len(gen_bits) - 1):]))

fcs = mod2_remainder("100100", "1101")
print("data 100100, generator 1101 -> remainder", fcs, "| frame sent:", "100100" + fcs)
print("receiver remainder for the frame:", mod2_remainder("100100" + fcs, "1101")[-3:], "(all zeros means no error detected)")
print("after flipping one bit the receiver's remainder is", mod2_remainder("101100" + fcs, "1101")[-3:], "(not zero, so the error is detected)")

def crc32(data):
    crc = 0xFFFFFFFF
    for byte in data:
        crc ^= byte
        for _ in range(8):
            crc = (crc >> 1) ^ (0xEDB88320 if crc & 1 else 0)         # reflected polynomial of Ethernet
    return crc ^ 0xFFFFFFFF

frame = b"ethernet frame payload"
print(f"my crc32 {crc32(frame):#010x} | zlib {zlib.crc32(frame):#010x} | equal: {crc32(frame) == zlib.crc32(frame)}")
corrupt = bytes([frame[0] ^ 0x40]) + frame[1:]
print("a one-bit corruption changes it:", crc32(corrupt) != crc32(frame))
```
Expected: remainder 001 for the classic example, a non-zero remainder after a flipped bit, and my CRC-32 equal to zlib's.

**Predict first.** What remainder does the receiver get for a correct frame? <details><summary>Check your prediction</summary>All zeros (000). With data 100100 and generator 1101 the remainder was 001, the frame was 100100001, and after flipping one bit the remainder was 100, which is not zero. My CRC-32 matched zlib.</details>

**Trace it.**
1. Append zeros equal to the generator degree.
2. Divide using XOR.
3. Append the remainder.
4. Divide again at the receiver.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if bit: rem ^= ___
```
<details><summary>Check the blanks</summary><code>generator</code></details>

### Hamming(7,4): correct a flipped bit
Encode four bits, flip any one of the seven, and let the syndrome find and repair it.
```python
def encode(d):                       # d = [d1, d2, d3, d4]; layout p1 p2 d1 p3 d2 d3 d4 (positions 1 to 7)
    w = [0] * 8
    w[3], w[5], w[6], w[7] = d
    w[1] = w[3] ^ w[5] ^ w[7]        # covers positions 1, 3, 5, 7
    w[2] = w[3] ^ w[6] ^ w[7]        # covers positions 2, 3, 6, 7
    w[4] = w[5] ^ w[6] ^ w[7]        # covers positions 4, 5, 6, 7
    return w[1:]

def decode(word):
    w = [0] + list(word)
    syndrome = (w[1] ^ w[3] ^ w[5] ^ w[7]) + 2 * (w[2] ^ w[3] ^ w[6] ^ w[7]) + 4 * (w[4] ^ w[5] ^ w[6] ^ w[7])
    if syndrome: w[syndrome] ^= 1    # the syndrome is the position of the bad bit
    return [w[3], w[5], w[6], w[7]], syndrome

data = [1, 0, 1, 1]
code = encode(data)
print("data", data, "-> codeword", code)
ok = True
for pos in range(7):
    noisy = code.copy(); noisy[pos] ^= 1
    fixed, syn = decode(noisy)
    ok &= fixed == data and syn == pos + 1
print("all 7 single-bit errors located and corrected:", ok)
```
Expected: for every possible single-bit error the syndrome equals the 1-based position of the flipped bit and the data is restored.

**Predict first.** What does the syndrome tell you? <details><summary>Check your prediction</summary>The position of the single flipped bit, or zero if all checks pass. I ran it: data 1011 became codeword 0110011 and all 7 single-bit errors were corrected.</details>

**Trace it.**
1. Place data and parity bits.
2. Flip one of the seven.
3. Recompute the three checks.
4. Read the syndrome as a position.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
pos = s1 * 1 + s2 * 2 + s3 * ___
```
<details><summary>Check the blanks</summary><code>4</code></details>

### Stop-and-wait utilisation and the window you need
Calculate how badly stop-and-wait wastes a long fast link and how large a window fixes it.
```python
def link(rate_bps, one_way_s, frame_bytes=1500):
    tt = frame_bytes * 8 / rate_bps
    a = one_way_s / tt
    return tt, a

cases = [("LAN 100 Mbps, 10 us", 100e6, 10e-6), ("Lagos to Abuja 1 Gbps, 4 ms", 1e9, 4e-3),
         ("Intercontinental 1 Gbps, 80 ms", 1e9, 80e-3), ("Geostationary satellite 10 Mbps, 240 ms", 10e6, 240e-3)]
print(f"{'link':42s} {'a':>9s} {'stop&wait U':>12s} {'window to fill':>15s}")
for name, rate, delay in cases:
    tt, a = link(rate, delay)
    u = 1 / (1 + 2 * a)
    print(f"{name:42s} {a:9.1f} {u*100:11.3f}% {1 + 2*a:15.0f}")
tt, a = link(1e9, 80e-3)
for w in (1, 100, 1000, 10000, 20000):
    print(f"window {w:6d} frames -> utilisation {min(1, w / (1 + 2 * a)) * 100:6.2f}%")
```
Expected: stop-and-wait uses about 0.01 percent of an intercontinental gigabit link, and roughly 13,000 frames must be in flight to fill it.

**Predict first.** Why is stop-and-wait only 0.15 percent efficient between Lagos and Abuja? <details><summary>Check your prediction</summary>The round trip is far longer than the time to send a frame, so the sender idles almost all of the time (a is about 333). A window of about 668 frames fills the link. I ran it and it printed these figures.</details>

**Trace it.**
1. Compute transmission time.
2. Compute propagation time.
3. a is propagation over transmission.
4. Window needed is about 1+2a.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
util = 1 / (1 + 2 * ___)
```
<details><summary>Check the blanks</summary><code>a</code></details>

### Go-Back-N versus Selective Repeat under loss
Send 200 frames over a channel that loses 10 percent of transmissions and count how many transmissions each protocol needs (a round-based model with the same random losses).
```python
import random

def run(protocol, n=200, window=8, loss=0.10, seed=1):
    rng, base, sent = random.Random(seed), 0, 0
    acked = set()
    while base < n:
        window_seqs = [s for s in range(base, min(base + window, n)) if s not in acked]
        results = {s: rng.random() >= loss for s in window_seqs}          # True means delivered
        sent += len(window_seqs)
        if protocol == "GBN":
            for s in range(base, min(base + window, n)):
                if s in results and results[s]: base += 1                 # accept in order only
                else: break
        else:                                                             # selective repeat
            acked |= {s for s, ok in results.items() if ok}
            while base in acked: base += 1
    return sent

for proto in ("GBN", "SR"):
    avg = sum(run(proto, seed=s) for s in range(20)) / 20
    print(f"{proto:3s}: average transmissions for 200 frames = {avg:6.1f}  (overhead {100 * (avg / 200 - 1):4.1f}%)")
```
Expected: Selective Repeat needs close to 222 transmissions (about 10 percent overhead, one resend per loss) while Go-Back-N needs noticeably more because each loss also resends later frames.

**Predict first.** Which protocol needs fewer transmissions under 10 percent loss? <details><summary>Check your prediction</summary>Selective Repeat: roughly 223 transmissions for 200 frames against roughly 320 for Go-Back-N, because it resends only lost frames. The exact numbers vary slightly with the random seed, but the order does not.</details>

**Trace it.**
1. Send a window of frames.
2. Some are lost.
3. GBN resends from the first lost onward.
4. SR resends only the lost.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
resend = frames[first_lost:] if gbn else [f for f in frames if ___]
```
<details><summary>Check the blanks</summary><code>lost(f)</code></details>

### ALOHA throughput, formula and simulation
Compare pure and slotted ALOHA, and simulate slotted ALOHA to see the 36.8 percent peak appear.
```python
import math, random

def pure(G): return G * math.exp(-2 * G)
def slotted(G): return G * math.exp(-G)

for G in (0.1, 0.5, 1.0, 2.0):
    print(f"offered load G={G:3.1f}: pure {pure(G):.3f}  slotted {slotted(G):.3f}")
print("peaks: pure at G=0.5 ->", round(pure(0.5), 3), "| slotted at G=1 ->", round(slotted(1), 3))

def simulate_slotted(stations, p, slots=100000, seed=3):
    rng, ok = random.Random(seed), 0
    for _ in range(slots):
        talkers = sum(rng.random() < p for _ in range(stations))
        ok += talkers == 1                                             # success only if exactly one station sends
    return ok / slots

for p in (0.05, 0.1, 0.2):
    print(f"20 stations, each sends with p={p}: G={20*p:.1f}, simulated success rate {simulate_slotted(20, p):.3f}")
```
Expected: the formulas peak at 0.184 and 0.368, and the simulation tracks the slotted formula (best near an offered load of 1).

**Predict first.** At what offered load does slotted ALOHA peak, and how high is it? <details><summary>Check your prediction</summary>At G=1, about 36.8 percent. Pure ALOHA peaks lower at G=0.5 with 18.4 percent. At G=4 the simulated success rate collapses to about 0.06 because collisions dominate.</details>

**Trace it.**
1. Compute pure: G times e^(-2G).
2. Compute slotted: G times e^(-G).
3. Compare across loads.
4. Simulate with stations sending at random.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
slotted = G * math.exp(-___)
```
<details><summary>Check the blanks</summary><code>G</code></details>

### A real TCP and UDP exchange on your own machine
Open a TCP connection and a UDP exchange on the loopback interface, so you can see the socket calls behind the handshake.
```python
import socket, threading

srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
srv.bind(("127.0.0.1", 0)); srv.listen(1)                               # LISTEN state; port 0 means 'pick a free port'
port = srv.getsockname()[1]
def serve():
    conn, addr = srv.accept()                                           # returns after the three-way handshake completes
    conn.sendall(b"echo: " + conn.recv(100)); conn.close()
t = threading.Thread(target=serve); t.start()
c = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
c.connect(("127.0.0.1", port))                                          # SYN, SYN-ACK, ACK happen inside this call
c.sendall(b"hello tcp")
print("TCP reply:", c.recv(100), "| local", c.getsockname(), "-> remote", c.getpeername())
c.close(); t.join(); srv.close()

u_srv = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); u_srv.bind(("127.0.0.1", 0))
u_cli = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
u_cli.sendto(b"hello udp", u_srv.getsockname())                         # no handshake, no connection
data, addr = u_srv.recvfrom(100)
print("UDP datagram:", data, "from", addr)
```
Expected: the TCP echo, the connected socket pair, and a UDP datagram that needed no handshake.

**Predict first.** Which socket calls correspond to the handshake? <details><summary>Check your prediction</summary>The server calls listen and accept, and the client connect triggers SYN, SYN-ACK, ACK inside the kernel. UDP just sends a datagram with no connection. I ran it on loopback: TCP replied 'echo: hello tcp' and UDP delivered 'hello udp'.</details>

**Trace it.**
1. Server binds and listens.
2. Client connects.
3. Server accepts.
4. Both send and receive.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
server.___(1)
conn, addr = server.accept()
```
<details><summary>Check the blanks</summary><code>listen</code></details>

### Estimate the retransmission timeout (RFC 6298)
Feed round-trip measurements into SRTT, RTTVAR and RTO, and watch a delay spike widen the timer.
```python
ALPHA, BETA = 1 / 8, 1 / 4

def rto_series(samples_ms):
    srtt = rttvar = rto = None
    for r in samples_ms:
        if srtt is None:
            srtt, rttvar = r, r / 2                                      # first measurement
        else:
            rttvar = (1 - BETA) * rttvar + BETA * abs(srtt - r)           # update the variation first
            srtt = (1 - ALPHA) * srtt + ALPHA * r
        rto = srtt + 4 * rttvar
        yield r, srtt, rttvar, rto

samples = [100, 105, 98, 102, 100, 300, 110, 101, 99, 100]                # a delay spike at the sixth sample
print(" RTT   SRTT  RTTVAR    RTO   (ms)")
for r, s, v, o in rto_series(samples):
    print(f"{r:4.0f} {s:6.1f} {v:7.1f} {o:6.1f}")
print("RFC 6298 also says to keep RTO at least 1 second in practice; the table shows the raw values.")
```
Expected: RTO falls from 300 ms to about 170 ms as the variation shrinks, jumps to about 376 ms after the 300 ms spike because RTTVAR grows, then decays again.

**Predict first.** Why does the RTO jump from 169 ms to 376 ms after the 300 ms sample? <details><summary>Check your prediction</summary>The delay spike raised both SRTT and the variation term RTTVAR, and RTO is SRTT plus four times RTTVAR. It then falls as samples return to normal. I ran it. In practice RFC 6298 also sets a floor of 1 second.</details>

**Trace it.**
1. Start from the first sample.
2. Update SRTT with weight 1/8.
3. Update RTTVAR with weight 1/4.
4. RTO = SRTT + 4 * RTTVAR.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rto = srtt + 4 * ___
```
<details><summary>Check the blanks</summary><code>rttvar</code></details>

### Watch slow start and AIMD
Simulate a Reno-style congestion window across 40 round trips with a triple-duplicate-ACK loss and a timeout.
```python
def reno(rtts=40, ssthresh=32, dupack_at=(14,), timeout_at=(27,)):
    cwnd, rows = 1, []
    for rtt in range(1, rtts + 1):
        rows.append((rtt, cwnd, ssthresh))
        if rtt in timeout_at:
            ssthresh = max(cwnd // 2, 2); cwnd = 1                         # timeout: severe, restart slow start
        elif rtt in dupack_at:
            ssthresh = max(cwnd // 2, 2); cwnd = ssthresh                  # fast recovery: halve and continue
        elif cwnd < ssthresh:
            cwnd = min(cwnd * 2, ssthresh)                                 # slow start: double each RTT
        else:
            cwnd += 1                                                      # congestion avoidance: add one
    return rows

for rtt, cwnd, ss in reno():
    note = {14: "<- triple duplicate ACK: halve", 27: "<- timeout: back to 1"}.get(rtt, "")
    print(f"RTT {rtt:2d}  cwnd {cwnd:3d}  ssthresh {ss:3d}  {'#' * cwnd} {note}")
```
Expected: doubling to 32, a +1 climb, halving after the dup-ACK loss, and a fall to 1 after the timeout followed by slow start to the new threshold.

**Predict first.** When does the window stop doubling? <details><summary>Check your prediction</summary>At ssthresh (32): it doubled 1, 2, 4, 8, 16, 32 and then grew by one per round trip. I ran it and the printout shows that, followed by the cut after a loss.</details>

**Trace it.**
1. Start at 1.
2. Double each RTT while below ssthresh.
3. Add one per RTT after that.
4. Cut the window on loss.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
cwnd = cwnd * 2 if cwnd < ssthresh else cwnd + ___
```
<details><summary>Check the blanks</summary><code>1</code></details>

### Capture a real handshake and measure throughput limits
Read the handshake on the wire, and compare the window-over-RTT limit with what iperf measures.
```bash
sudo tcpdump -n -i any 'tcp port 80 and (tcp[tcpflags] & (tcp-syn|tcp-fin) != 0)' &   # show SYN and FIN packets
curl -s -o /dev/null http://example.com/                                       # make a connection
sleep 1; sudo pkill tcpdump
ss -tni | head -20                                                             # live TCP info: rtt, cwnd, retransmits
sysctl net.ipv4.tcp_congestion_control net.ipv4.tcp_window_scaling             # which algorithm and is scaling on?
iperf3 -c <server> -t 10 -P 1                                                  # measure one flow; run iperf3 -s on the other machine
```
Not run here: it needs a real network, root and a second machine for iperf3. Expect [S], [S.] and [.] flags in the handshake and a cwnd that matches the pattern above.

**Predict first.** Which flags make up the three packets of the handshake? <details><summary>Check your prediction</summary>SYN, then SYN-ACK, then ACK. Throughput is limited by window divided by RTT. Not run here: it needs root, a network and iperf.</details>

**Trace it.**
1. Start the capture.
2. Open a connection.
3. Read the flags.
4. Compare window over RTT with measured speed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo tcpdump -n -i any 'tcp port ___'
```
<details><summary>Check the blanks</summary><code>80</code></details>

## Try it
### Lab 1: Detect and correct
Goal: work the error-control algorithms by hand, then by code.
1. Write the 2D parity block for four 6-bit rows by hand.
2. Flip one bit and locate it, then two bits and explain what you can and cannot do.
3. Check yourself with the parity example and the Hamming example.

**Verify:** your hand-built blocks match the program output and you can say why two flips cannot be corrected.

### Lab 2: Size a window
Goal: turn a link description into a window size.
1. Take a link rate and a one-way delay from your own connection (measure with ping).
2. Compute a and the window needed to fill the pipe.
3. Compare it with the TCP window you see in ss -tni during a download.

**Verify:** your computed bandwidth-delay product is close to the window you observe, or you can explain the gap.

### Lab 3: Go-Back-N versus Selective Repeat
Goal: feel the cost of loss.
1. Change the loss rate to 1, 5 and 20 percent in the simulation.
2. Plot transmissions against loss for both protocols.
3. Write when the extra complexity of Selective Repeat is worth it.

**Verify:** the gap between the protocols grows with loss and your conclusion ties it to window size and loss rate.

### Lab 4: Read a handshake
Goal: connect the theory to the wire.
1. Capture a connection to a web server with tcpdump or Wireshark.
2. Mark the SYN, SYN-ACK, ACK and the first data segment, with sequence and ack numbers.
3. Explain each number in your own words.

**Verify:** you can predict the ack number of the third packet from the first two. Not run here: it needs a real network and capture permissions.

### Lab 5: Congestion in action
Goal: see the AIMD sawtooth on a real flow.
1. Run an iperf3 test between two machines while watching ss -tni every second.
2. Add loss with tc qdisc add dev eth0 root netem loss 1% (on a test machine).
3. Compare cwnd and throughput before and after.

**Verify:** cwnd stops growing smoothly and throughput falls when loss is added, matching the simulation. Not run here: it needs two machines and root.

## Common mistakes
- **Thinking a CRC or checksum is a security feature** — an attacker can recompute either → use HMAC, signatures or TLS.
- **Using stop-and-wait on a long link** — utilisation collapses → use a sliding window sized to 1 + 2a.
- **Exceeding the window limits for the sequence-number space** — old and new frames become ambiguous → keep N ≤ 2^k − 1 for Go-Back-N and W ≤ 2^(k−1) for Selective Repeat.
- **Blaming the link when the window is the limit** — throughput is window / RTT → check window scaling and buffers first.
- **Setting the retransmission timer by guess** — spurious resends or slow recovery → adapt from measured RTT as RFC 6298 does.
- **Treating every loss as the end of the world** — one dup-ACK loss halves cwnd, not resets it → read the signal before tuning.
- **Using TCP for real-time media** — retransmission delay is worse than loss → use UDP-based protocols with FEC or a jitter buffer.
- **Oversized router buffers** — bufferbloat adds seconds of latency → use active queue management such as fq_codel.
- **Ignoring MSS and MTU on tunnels** — large segments are dropped and connections hang → clamp the MSS.

## Security notes
- **SYN floods** — an attacker sends SYNs and never completes the handshake; defend with SYN cookies, rate limits and a front-end that absorbs the load.
- **TCP sequence-number prediction and spoofing** — random initial sequence numbers and TLS make blind injection impractical.
- **UDP amplification** — small spoofed requests produce large replies at a victim; rate-limit, disable open resolvers and use BCP 38 ingress filtering.
- **Checksums and CRCs do not authenticate** — a packet that passes them may still be forged; use cryptographic protection at a higher layer.
- **Open ports are visible** — scanning only your own systems keeps you inside the law; unexpected listening ports deserve investigation.
- **Use iperf and netem only on equipment you control** — load and loss tests can disrupt shared networks.

## Interview questions
**Q:** Explain the difference between error detection and error correction.
**A:** Detection (parity, checksum, CRC) tells the receiver data is damaged so it can ask for a resend. Correction (Hamming, Reed-Solomon) adds enough redundancy for the receiver to repair some errors itself, which is useful when resending is slow or impossible.

**Q:** Why is stop-and-wait inefficient and how do sliding windows help?
**A:** Stop-and-wait sends one frame per round trip, so on a long fast link the sender is idle almost all the time (U = 1/(1+2a)). A sliding window keeps many frames in flight, up to 1 + 2a to fill the pipe.

**Q:** Compare Go-Back-N and Selective Repeat.
**A:** Go-Back-N has a simple receiver that accepts only in-order frames, so one loss makes the sender retransmit that frame and all later ones. Selective Repeat buffers out-of-order frames and retransmits only the missing ones, using bandwidth better but needing more buffer and complexity.

**Q:** Walk through the TCP three-way handshake.
**A:** The client sends SYN with its initial sequence number. The server replies SYN-ACK with its own sequence number and acknowledges the client's. The client replies ACK. After that both sides can send numbered data.

**Q:** How does TCP congestion control work?
**A:** TCP keeps a congestion window. It doubles each round trip in slow start until ssthresh, then adds one segment per round trip in congestion avoidance. A triple duplicate ACK halves the window, while a timeout drops it to one segment and restarts slow start. This AIMD behaviour finds and shares capacity.

## Quiz
### How many bit errors can a single even-parity bit always detect?
- [x] Only one
- [ ] Any number
- [ ] Exactly two
- [ ] None
> One flipped bit is always noticed; two flips restore parity and go unnoticed.

### In Hamming(7,4), what does the syndrome give you?
- [ ] The checksum
- [x] The position of the erroneous bit
- [ ] The sender's address
- [ ] The number of data bits
> The binary syndrome is the position of the flipped bit (0 means none).

### What is the Ethernet FCS?
- [ ] A parity bit
- [x] A CRC-32 remainder
- [ ] A hash for security
- [ ] A sequence number
> The frame check sequence is a CRC-32.

### Utilisation of stop-and-wait is given by:
- [ ] 1 + 2a
- [x] 1 / (1 + 2a)
- [ ] a / (1 + a)
- [ ] 2a
> U = Tt / (Tt + 2Tp) = 1 / (1 + 2a).

### What window size is needed to fill a pipe with a = 49?
- [ ] 49
- [ ] 50
- [x] 99
- [ ] 100
> 1 + 2a = 99 frames.

### With 3-bit sequence numbers, the maximum Go-Back-N sender window is:
- [ ] 3
- [ ] 4
- [x] 7
- [ ] 8
> N ≤ 2^k − 1 = 7.

### What is the maximum throughput of slotted ALOHA?
- [ ] 18.4 %
- [x] 36.8 %
- [ ] 50 %
- [ ] 100 %
> S = G·e^(−G), peaking at 1/e.

### Which MAC method does Wi-Fi use?
- [ ] CSMA/CD
- [x] CSMA/CA
- [ ] Token passing
- [ ] Pure ALOHA
> Wireless stations cannot hear collisions while sending, so they avoid them.

### What does a TCP ACK number mean?
- [ ] The sequence number just sent
- [x] The next byte the receiver expects
- [ ] The number of packets received
- [ ] The window size
> ACKs are cumulative and name the next expected byte.

### After a timeout, what does classic TCP do to its congestion window?
- [ ] Halves it
- [ ] Doubles it
- [x] Resets it to one segment and restarts slow start
- [ ] Leaves it unchanged
> A timeout is treated as severe congestion.

### Recall (Routing and WAN): what is the bandwidth-delay product?
- [ ] Bandwidth plus delay
- [x] Bandwidth times round-trip time
- [ ] Packet size over bandwidth
- [ ] Distance over speed
> It is how much data must be in flight to fill a link.

### Recall (Network Troubleshooting): what does a SYN with no SYN-ACK suggest?
- [x] The packet was dropped or lost
- [ ] The port refused
- [ ] TLS failed
- [ ] DNS failed
> No reply at all points to loss or a drop; a refusal would return a RST.

### Recall (earlier in this module): which protocol has an 8-byte header and no connection?
- [x] UDP
- [ ] TCP
- [ ] ICMP
- [ ] ARP
> UDP is the lightweight, connectionless transport.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Detection | Parity (1 bit), 2D parity (locates), Internet checksum (weak), CRC (bursts up to degree); none authenticate |
| Correction | Hamming 2^r >= m + r + 1, syndrome names the bit; ARQ resends, FEC repairs |
| Stop-and-wait | U = 1/(1+2a), a = Tp/Tt; window to fill = 1 + 2a |
| Windows | GBN: N <= 2^k - 1, receiver in order. SR: W <= 2^(k-1), receiver buffers |
| Media access | ALOHA 18.4 %/36.8 %; CSMA/CD wired; CSMA/CA Wi-Fi; token, polling; FDMA, TDMA, CDMA |
| TCP basics | SYN, SYN-ACK, ACK; seq per byte; ACK = next expected; MSS about 1460; FIN or RST to close |
| TCP control | RTO = SRTT + 4 RTTVAR; 3 dup ACKs = fast retransmit; throughput <= window / RTT |
| Congestion | Slow start, then +1 per RTT; dup-ACK halves; timeout resets to 1; CUBIC, BBR; bufferbloat |

## Go deeper
- RFC 9293 (Transmission Control Protocol): https://www.rfc-editor.org/rfc/rfc9293
- RFC 5681 (TCP congestion control) and RFC 6298 (retransmission timer): https://www.rfc-editor.org/rfc/rfc5681 and https://www.rfc-editor.org/rfc/rfc6298
- RFC 1071 (computing the Internet checksum): https://www.rfc-editor.org/rfc/rfc1071
- RFC 768 (User Datagram Protocol): https://www.rfc-editor.org/rfc/rfc768
- freeCodeCamp, Computer Networking Fundamentals Course (error detection, flow control, MAC protocols and TCP): https://www.youtube.com/watch?v=fQbBPa0ADvs
- [Networking Essentials](#networking), [Network Troubleshooting](#network-troubleshooting) and [Routing and WAN](#routing-and-wan) in this hub.
