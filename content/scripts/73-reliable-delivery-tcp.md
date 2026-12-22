---
module: reliable-delivery-tcp
title: A bad connection, and your file still arrives perfect
length: 74
hook_style: quiet miracle
character: Bitrus
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | One in fifty pieces of this file got lost. The file is perfect. | 1 IN 50 LOST | Pieces fall off a bridge; the picture at the end is whole | big number: 2% lost | 6 |
| 2 | Not almost perfect. Every single letter. | EVERY LETTER | A magnifying glass finds no error | world scene | 3 |
| 3 | How do you get a perfect copy out of a broken road? | HOW? | The bridge, with holes | world scene | 5 |
| 4 | Imagine sending a book by post. One page in each envelope. | ONE PAGE EACH | Envelopes line up | world scene | 5 |
| 5 | You number every page. | NUMBER THEM | 1, 2, 3, 4 stamp on | diagram: sequence numbers | 3 |
| 6 | Your friend answers: I have everything up to page three. Send four. | "SEND FOUR" | A card comes back | diagram: acknowledgement | 5 |
| 7 | No answer? Send it again. | SEND AGAIN | The same page leaves twice | diagram: timeout and retransmit | 3 |
| 8 | That is TCP. Number, confirm, repeat. | NUMBER, CONFIRM, REPEAT | Three words click into place | diagram: TCP | 3 |
| 9 | But waiting after each page would take years. So you send many at once. | MANY AT ONCE | Ten envelopes fly together | diagram: window | 6 |
| 10 | How many? That is the clever part. | HOW MANY? | A hand hovers over a dial | world scene | 3 |
| 11 | Start small. No losses? Double it. One lost? Slow down. | DOUBLE, THEN SLOW | A line climbs, drops, climbs | diagram: congestion window | 5 |
| 12 | Every phone in the world does this, politely, all day. That is why the internet does not collapse. | POLITE | Thousands of lines share one road | world scene | 8 |
| 13 | And if a page is damaged on the way? A small sum on each envelope tells you. | A SMALL SUM | Digits add up; one does not | diagram: checksum | 7 |
| 14 | Some things cannot wait, like a video call. They use UDP. Lost? Forget it, keep talking. | UDP: KEEP TALKING | A face blurs for a moment, then speaks | versus split: TCP vs UDP | 7 |
| 15 | The last page lands. Your friend holds the whole book. | THE WHOLE BOOK | A cover closes | world scene | 5 |

**Held question:** How?
**What the viewer keeps:**
1. TCP numbers data, waits for confirmation and repeats what is missing.
2. It speeds up until something is lost, then slows down.
3. UDP skips all that for calls and games.

**Who shares it:** Send this to someone whose video call just froze.
**Comment question:** What would you rather lose: one second of a call, or one letter of a contract?

**Payoff line:** NUMBER, CONFIRM, REPEAT / How a broken road delivers a perfect copy.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** One in fifty pieces lost, and the file is still perfect. TCP is a friend who counts every page.
**Lessons that teach the rest:** Error detection: parity, 2D parity and the checksum, CRC: the cyclic redundancy check, Error correction: Hamming codes and ARQ versus FEC, Flow control and ARQ: stop-and-wait and sliding windows, Media access: sharing one channel, UDP, TCP and the three-way handshake, TCP reliability and flow control, TCP congestion control
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 3 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
