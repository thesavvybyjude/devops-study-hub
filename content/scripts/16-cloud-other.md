---
module: cloud-other
title: Four things every cloud shares, and how Zainab stopped paying for idle servers
length: 92
hook_style: list ("4 things...")
character: Zainab
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | She rented a server for a month. It worked for two minutes a day. | 2 MINUTES A DAY | A server box sleeps under a coin counter that never stops; it wakes for a blink | big number: 2 min / 24 h | 6 |
| 2 | Zainab pays for the other twenty-three hours and fifty-eight minutes. Four ideas fix that, and they are the same in every cloud. | 4 IDEAS | Zainab reads the bill; four numbered dots draw on above her | world scene | 9 |
| 3 | One. Every cloud has a billing boundary, and on Azure a folder inside it called a resource group. | RESOURCE GROUP | Nested boxes draw on: subscription, then resource group, then a VM and a disk drop inside | diagram: subscription, resource group, resources | 6 |
| 4 | She makes one group for the whole lab. Everything she builds goes inside it. | ONE GROUP | Command types on in a thin glowing device frame; the group box pulses emerald | terminal: az group create -n lab-rg -l westeurope | 5 |
| 5 | When she is done, one command deletes the lot. No stray public IPs left billing. | ONE DELETE | The box and every item inside it dissolve into dots; the coin counter freezes | terminal: az group delete -n lab-rg --yes --no-wait | 5 |
| 6 | Two. Learn one cloud, then translate. Lambda, Azure Functions, Cloud Run functions. | TRANSLATE | Screen splits in three; three different labels slide into the same emerald function icon | versus split: Lambda vs Azure Functions vs Cloud Run functions | 5 |
| 7 | Three. She swaps the server for a function. It wakes on a request and scales to zero. | SCALE TO ZERO | Visitor arrow hits a dim box; box lights up, answers, then fades; counter shows $0 | diagram: request wakes an instance, then it fades | 6 |
| 8 | What is the catch? There is always a catch. | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 9 | The trade is a cold start. The first call after a quiet spell waits while a new instance starts. | COLD START | A small clock hand sweeps slowly on the first request, then snaps quickly on the second | diagram: first request slow, second fast | 7 |
| 10 | On Cloud Run she deploys the app private, with a cap of two instances. | PRIVATE + CAPPED | Command types on line by line; the two flags highlight emerald | terminal: gcloud run deploy demo --source . --region europe-west1 --no-allow-unauthenticated --max-instances 2 | 6 |
| 11 | Call it with no token, and the answer is four oh three. | 403 FORBIDDEN | A big 403 stamps on a door; a token key slides in and the door opens | big number: 403 | 4 |
| 12 | Four. No passwords. GitHub proves who it is with a short-lived token, and the cloud trusts it. | NO PASSWORDS | Token key draws from the GitHub box to a shield; a stored JSON key is struck through and fades | diagram: GitHub, OIDC token, cloud trust | 6 |
| 13 | One line lets the job ask for that token. There is no key left to leak. | ID-TOKEN: WRITE | YAML lines type on; the id-token line glows emerald | terminal: permissions: id-token: write in .github/workflows/deploy.yml | 6 |
| 14 | One warning. If a function writes into the bucket that triggers it, it loops, and the bill climbs. | LOOP = BILL | An arrow circles from bucket to function and back, faster each lap; an emerald counter spins up | diagram: bucket, function, loop | 6 |
| 15 | Group it. Translate it. Scale it. Trust it. | CHECKLIST | Four checkboxes tick one after another beside the four words | checklist: four ticks | 5 |
| 16 | Her bill that month is almost nothing. | BILL: ALMOST ZERO | Zainab nods; the coin counter shrinks to a single dot | world scene | 4 |

**Held question:** How does the bill get close to zero?
**What the viewer keeps:**
1. Learn one cloud, then translate the names.
2. Functions cost nothing while idle, but the first call is slow.
3. Put a lab in one group so one command removes it all.

**Who shares it:** Send this to someone paying for an idle server.
**Comment question:** What are you paying for right now that nobody uses?

**Payoff line:** PAY FOR WORK / not for waiting
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Four things every cloud shares: a billing boundary, a service map, serverless compute and keyless identity. Learn them once, use them on Azure, GCP and AWS.
**On-screen terms:** resource group, subscription, az group create, az group delete, Lambda, Azure Functions, Cloud Run, scale to zero, cold start, --no-allow-unauthenticated, --max-instances, 403, OIDC, workload identity federation, id-token: write
**Motion notes:**
- Beat 1 is the hook: only the coin counter moves while the server sleeps. In beat 2 the four dots draw on, and each lights up again when its number is spoken.
- Beat 5 is the first punch: the whole group dissolves in one beat, with a short low thud as the coin counter freezes.
- Beat 11 punches in hard on the 403 stamp, then the key slides in to open the door.
- Act break between beats 9 and 10: the world dims and the terminal frame glows up for the Cloud Run commands.
- Beat 14 speeds up each lap of the loop for tension, then beat 15 snaps to calm with four quick ticks.
