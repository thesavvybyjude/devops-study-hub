---
module: system-design
title: Do the numbers before the boxes
length: 96
hook_style: caught mistake
character: Emeka
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | The limit was ten requests. Fifty got through. | 10 BECAME 50 | A gate marked 10 opens; the counter runs past it to 50 | big number: 10 to 50 | 4 |
| 2 | Emeka's link goes out on WhatsApp, and five servers handle the rush. | PROMO DAY | Five server icons pop in a row under a link icon | diagram: link, five servers | 5 |
| 3 | Each server counts alone. So the limit of ten becomes fifty. | 5 x THE LIMIT | The number 10 multiplies into 50 on every server | big number: 10 x 5 = 50 | 5 |
| 4 | Every server did its job. So where is the mistake? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 5 | Fix one. Do the numbers first. A million requests a day is twelve a second. | THE NUMBERS | A calculator line types 1,000,000 / 86,400 = 12 | terminal: `python3 estimate.py` | 5 |
| 6 | His real load: four thousand reads a second, forty writes. | 100 TO 1 | A seesaw tips hard toward reads | versus split: reads vs writes | 5 |
| 7 | Reads dominate, so a cache goes in front of the database. | ADD A CACHE | A Redis box slides in between app and database | diagram: app, cache, database | 5 |
| 8 | Cache first. On a miss, the database. Then remember the answer. | CACHE ASIDE | A token flies to the cache, bounces, goes on to the database and returns | terminal: `redis-cli INFO stats` | 5 |
| 9 | Hit ratio, ninety eight percent. The database barely notices. | HIT RATIO | A gauge sweeps to 98 and glows emerald | big number: 98% | 4 |
| 10 | Fix two. Count in Redis, in one place. Every server asks the same counter. | ONE COUNTER | Five lines converge into a single Redis box | diagram: five servers to one Redis | 5 |
| 11 | Reading then writing races. Use a Lua script so Redis does it in one step. | ATOMIC | Two arrows both read 9, then a padlock snaps over the script | terminal: `redis-cli EVAL` | 6 |
| 12 | Fifteen requests come in. Ten get through. Five get a 429. | 429 TOO MANY | Fifteen dots stream in, ten turn emerald, five turn red | terminal: `python3 token_bucket.py` | 5 |
| 13 | A load balancer spreads the traffic. Servers keep no state of their own. | STATELESS | Requests fan out from a balancer to three servers | diagram: balancer, three servers, shared Redis | 6 |
| 14 | One server dies. The balancer notices and routes around it. | HEALTH CHECK | One server icon fades to red, the arrows skip it | diagram: balancer with one failed server | 5 |
| 15 | Retries happen. Payments carry an idempotency key, so nobody pays twice. | NO DOUBLE CHARGE | Two identical requests merge into one receipt | terminal: `python3 idempotent.py` | 5 |
| 16 | Then he writes down what breaks first at ten times the load. | TRADE-OFFS | A short list types in: Redis, database, one region | checklist: three risks | 5 |
| 17 | Savvy Links runs in Docker Compose on his laptop, with real numbers in the README. | PORTFOLIO | A terminal splits into a repo page with a latency table | terminal: `docker compose up -d` | 5 |
| 18 | Seven steps. Requirements. Numbers. API. Data. Boxes. Deep dive. Trade-offs. | SEVEN STEPS | Seven pills draw on in a row, the last loops back to the second | world scene | 6 |
| 19 | Do the numbers before the boxes. | THE POINT | The pills collapse into the single word numbers | world scene | 3 |

**Held question:** How did fifty get through?
**What the viewer keeps:**
1. Do the numbers before you draw the boxes.
2. Count in one shared place, in one step.
3. Cache what is read often, and make repeated requests harmless.

**Who shares it:** Send this to someone with a system design interview.
**Comment question:** A million requests a day: how many is that a second?

**Payoff line:** NUMBERS BEFORE BOXES / every design starts with a count
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** My promo link got five times the traffic limit because each server counted alone. The fix was seven boring steps, a shared Redis counter and a cache. System Design of the Study Hub walks through it with code you can run.
**On-screen terms:** QPS, read to write ratio, cache-aside, hit ratio, Redis, Lua script, token bucket, 429, load balancer, stateless, idempotency key, trade-offs
**Motion notes:**
- Beat 1 is the hook: the counter must pass 10 without slowing, with one sour note at 50.
- Beat 3 punches in hardest: the 10 turns into 50 with a heavy low hit.
- Act break at beat 10: the fix section starts, so reset the framing and change the accent from red to emerald.
- Beat 12 is a visual rhyme with beat 3: the same limit number, now holding.
