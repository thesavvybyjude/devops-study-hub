---
module: network-services-security-ops
title: Your email went to spam, and it was your fault
length: 76
hook_style: gentle accusation
character: Ngozi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Ngozi sent the invoice. The client never answered. It was in spam. | IN SPAM | An envelope slides into a dark box | world scene | 5 |
| 2 | Her words were polite. Her price was right. So why? | SO WHY? | The envelope opens; nothing wrong inside | world scene | 5 |
| 3 | Because anyone can write any name on the back of an envelope. | ANY NAME | A stranger writes "Ngozi" | world scene | 5 |
| 4 | The mail server asks: can you prove this is really you? She never answered. | PROVE IT | A guard waits; silence | world scene | 6 |
| 5 | Three small lines fix it. All three live in DNS, the internet's phone book. | 3 LINES | Three empty lines in a book | diagram: DNS records | 6 |
| 6 | Line one, SPF. These servers may send for me. | 1. SPF | A guest list | terminal: v=spf1 include:... -all | 4 |
| 7 | Line two, DKIM. A seal on every letter. Change one word, and it breaks. | 2. DKIM | Wax seal; it cracks when a word changes | diagram: signature | 6 |
| 8 | Line three, DMARC. If a letter fails, here is what to do with it. | 3. DMARC | An instruction card for the guard | terminal: v=DMARC1; p=quarantine | 6 |
| 9 | She sends it again. Inbox. | INBOX | The envelope lands in the light | world scene | 3 |
| 10 | But how long had this been broken? Eleven weeks. Nobody was watching. | 11 WEEKS | Calendar pages; a sleeping guard | big number: 11 weeks | 5 |
| 11 | So the second lesson is bigger than email. A service without a watcher is only luck. | ONLY LUCK | A row of services in the dark | world scene | 7 |
| 12 | First she writes down what normal looks like. | WHAT IS NORMAL? | A calm line is drawn | diagram: baseline | 4 |
| 13 | Then an alarm, when it is not normal. | NOT NORMAL | The line jumps; a bell | diagram: alert | 4 |
| 14 | And when something breaks, she writes down one theory, and tests it. One at a time. | ONE THEORY | A notebook: idea, test, result | checklist: idea, test, result | 7 |
| 15 | The client pays on Friday. | PAID | The phone buzzes, this time with good news | world scene | 3 |

**Held question:** What did she forget to prove?
**What the viewer keeps:**
1. SPF lists who may send, DKIM seals the message, DMARC says what to do when they fail.
2. Record what normal looks like, then alert on the difference.
3. Troubleshoot one theory at a time and write it down.

**Who shares it:** Send this to a business owner whose emails get no answer.
**Comment question:** Check your own domain. How many of the three do you have?

**Payoff line:** PROVE IT IS YOU / SPF, DKIM, DMARC. Then keep watching.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** The invoice was fine. Her domain never proved who she was. Three DNS lines take your email out of spam.
**Lessons that teach the rest:** Application protocols and ports, DNS records and resolution, Email and its authentication, Monitoring: SNMP, syslog, flow data and packet capture, Baselines, thresholds and reading reports, Virtual networks, overlays and SDN, Storage networking, cloud connectivity and VPNs, Network security controls, firewalls and troubleshooting method
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 2 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
