---
module: ai-infrastructure
title: You bought a faster chip. Nothing got faster.
length: 90
hook_style: costly surprise
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You pay for a chip with twice the power. Your model is not one bit faster. | 2x POWER, 1x SPEED | Two race cars stuck behind one lorry | versus split: power vs speed | 7 |
| 2 | The power was real. So what were you waiting for? | WAITING FOR? | A gauge reads: chip 20% busy | big number: 20% busy | 5 |
| 3 | Think of a chef who chops at lightning speed. | A FAST CHEF | Knives flash | drawing | 5 |
| 4 | And one small door to the storeroom. | ONE SMALL DOOR | Vegetables arrive one at a time | drawing | 4 |
| 5 | To write one word, the chip must read the whole model from memory. Every single word. | READ IT ALL | A huge book is read again for each word | diagram: weights read per token | 7 |
| 6 | Sixteen billion bytes. For "the". Then again, for "cat". | 16 GB PER WORD | The number stamps on for each word | big number: 16 GB | 5 |
| 7 | So speed comes from the door, not from the knife. That is memory bandwidth. | THE DOOR | The door lights up | diagram: bandwidth | 7 |
| 8 | Fix one. Make the vegetables smaller. Store each number in fewer bits. | 1. SMALLER | A book shrinks to half | diagram: quantization | 6 |
| 9 | Half the size, almost half the wait. Check that the answers are still good. | CHECK QUALITY | A taste test | checklist: compare answers | 7 |
| 10 | Fix two. One trip to the storeroom can serve many tables. | 2. MANY TABLES | One tray, thirty-two plates | diagram: batching | 5 |
| 11 | Four users, instead of one. Each is almost as fast. The total is nearly four times higher. | 1 TO 4 USERS | A bar jumps | big number: 61 to 235 tokens/s | 8 |
| 12 | And when one guest leaves, seat the next at once. Do not wait for the whole table. | SEAT THE NEXT | A chair empties and fills | diagram: continuous batching | 8 |
| 13 | Before buying anything, do the sum. How many people, how many words, how much an hour? | DO THE SUM | A napkin with three lines | terminal: requests x tokens / throughput | 7 |
| 14 | At a million requests a month, renting an API was cheaper. By far. | RENT WAS CHEAPER | Two price tags | versus split: own GPU vs API | 6 |
| 15 | Send the chip back. | SENDS IT BACK | A box leaves the building | drawing | 3 |

**Held question:** What were you really waiting for?
**What the viewer keeps:**
1. Writing each word reads the whole model, so memory speed is the limit.
2. Use fewer bits per number and serve users in batches.
3. Work out the cost first; at low traffic an API is usually cheaper.

**Who shares it:** Send this to someone about to buy a GPU.
**Comment question:** What is your chip waiting for?

**Payoff line:** WIDEN THE DOOR / Smaller numbers, fuller trips, then hardware.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Twice the chip, the same speed. The slow part is reading the model from memory. Two free fixes come before new hardware.
**Lessons that teach the rest:** Why GPUs, and the numbers that matter, Memory arithmetic: weights, KV cache and training state, Prefill and decode: two different workloads, The KV cache, fragmentation and paged attention, Batching: static, dynamic and continuous, Quantization and other ways to go faster or smaller, The serving stack: engines, containers and GPUs on Kubernetes, Distributed training: data, tensor and pipeline parallelism, ZeRO and FSDP, Capacity, cost and the build-or-buy decision, Latency metrics that matter: time to first token, token gaps and goodput
