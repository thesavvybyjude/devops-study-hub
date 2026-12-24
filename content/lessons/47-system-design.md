---
id: system-design
title: "System Design, Project by Project"
group: Bonus Engineering
order: 47
level: intermediate → advanced
time: 24h
summary: Learn to design systems the way working engineers do, with one seven-step method, back-of-the-envelope numbers, the twelve building blocks, two worked designs and a 31-day project map built around a real service you run yourself.
clear: true
---
## Overview
System design is the skill of deciding what to build, which parts it needs and how they fit together, before and while you write the code. A DevOps engineer lives inside the results of those decisions: the load balancer you configure, the cache you restart, the database you fail over and the queue that fills up at 2 a.m. This module teaches you to make those decisions on purpose instead of by copying a diagram.

You learn one method and use it every time. The method has seven steps: clarify requirements, estimate the load, define the API, design the data, draw the boxes, dig into the hard part and name the trade-offs. Around that method sit twelve building blocks (latency, scaling, load balancers, caching, databases, replication, sharding, queues, idempotency, consistency, availability and rate limiting) explained first in everyday words and then precisely.

The module is project based. You build **Savvy Links**, a small URL shortener with a rate limiter and a cache, using Docker Compose, PostgreSQL and Redis on your own laptop. Two full designs (the URL shortener and the rate limiter) are worked step by step, and a 31-day map shows how the other classic systems (chat, notifications, payments, sharding, multi-region and more) build on the same blocks. After this module you can design a small service on paper, defend each choice with numbers, and run a working version.

**You will be able to:**
- Use the seven-step framework and ask requirements first.
- Estimate load, design APIs and choose caches, databases and queues.
- Reason about consistency, availability and reliability.
- Work through classic case studies and patterns.

**Before you start:** You know architecture basics ([Architecture](#architecture)), SRE concepts ([SRE](#sre)) and databases ([Scripting](#scripting)).

## Why it matters
**Before:** a developer ships a feature that works for ten users. A promo goes out on WhatsApp, a hundred thousand people click, and the single server, the single database and the code that "just counts in a dictionary" all fall over together. Nobody wrote down how many requests per second to expect, so nobody noticed the design could not hold them.

**After:** the team wrote the expected load first (about 4,000 reads per second at peak), saw that reads outnumber writes 100 to 1, and put a cache in front of the database on day one. The rate limiter counts in shared Redis so five servers agree. When the promo hits, latency rises a little and nothing falls over, and the postmortem is a short note, not a crisis.

**Real-world example:** the 2021 Facebook outage started with a routine maintenance command that withdrew the network routes to its data centers, and many of its internal tools depended on the same network. The lesson is a design lesson: a system's failure modes, and what depends on what, must be thought through before the bad day. That is what the last step of the method (trade-offs and bottlenecks) is for.

## Diagram
```mermaid
flowchart LR
    R[1 Requirements] --> N[2 Numbers]
    N --> A[3 API]
    A --> D[4 Data model]
    D --> B[5 Boxes]
    B --> H[6 Deep dive]
    H --> T[7 Trade-offs]
    T -.->|numbers changed| N
```
Read left to right and loop back when your trade-offs change the numbers. Each step feeds the next: the requirements decide what you estimate, the estimates decide the boxes, and the boxes show you which part is hard enough for a deep dive.

## Core concepts
### The seven-step framework
Think of planning a wedding party. You do not start by renting chairs. You ask how many guests, what food, what budget, and only then decide on the hall. System design works the same way, and every design in this module follows the same seven steps in order.

1. **Clarify requirements.** What must it do (functional), and how well (non-functional: speed, uptime, correctness, scale)?
2. **Estimate the load.** Requests per second, storage per year, read to write ratio.
3. **Define the API.** The endpoints, with inputs and outputs.
4. **Design the data model.** What you store, and how you look it up.
5. **Draw the high-level design.** Clients, load balancer, servers, cache, database, queue.
6. **Deep dive.** Pick the one or two hardest parts and solve them properly.
7. **Name the trade-offs.** What breaks first at ten times the load, and what did you give up?

The habit matters more than any single answer. If your design differs from a reference design and you can say what you traded, you are doing it right.

<!-- simple: Plan like a party: clarify, estimate, sketch, deepen, then check. -->
<!-- deep: Seven steps from requirements to trade-offs. -->

### Requirements that drive design
Requirements come in two kinds. **Functional** requirements say what the system does: "create a short link", "redirect a visitor". **Non-functional** requirements say how well: "a redirect answers in under 50 ms", "99.9% of the time it is up", "a link is never lost". The non-functional ones shape the architecture far more than the functional ones do.

Ask about the people first: who uses it, how many, how often, and what happens to them when it is down? Then ask about the data: how long does it live, how wrong may it be, and can it be lost? A church donation record must never be lost or double counted. A "like" count may be a few seconds out of date.

Write requirements as short, testable sentences. "Fast" is not testable. "95% of redirects return in under 50 ms measured at the server" is. Also write down what is **out of scope** today, so you do not design the whole internet in an afternoon.

<!-- simple: Requirements shape the design. -->
<!-- deep: Functional versus non-functional, with numbers. -->

### Back-of-the-envelope estimates
An estimate is a rough number that tells you which design family you are in. Ten requests per second fits on a laptop. A hundred thousand needs caches, replicas and sharding. You are not after precision, you are after the right power of ten.

The core formula is: requests per second equals daily active users times actions per user per day, divided by 86,400 (the seconds in a day, round it to 100,000 when you are thinking fast). One million requests per day is only about 12 per second on average, but traffic comes in peaks, so plan for two to ten times the average.

Storage is rows times bytes per row. One billion rows of 500 bytes is 500 GB. Keep a short list of latency numbers in your head: memory is nanoseconds, an SSD read is about 0.1 ms, a Redis call in the same data center is about 1 ms, a simple indexed database query is 1 to 10 ms, and a round trip from Lagos to Europe is roughly 80 to 150 ms. These are approximate and vary with hardware, so use them for orders of magnitude only.

<!-- simple: Rough numbers tell you which design fits. -->
<!-- deep: Requests per second, storage and bandwidth. -->

### APIs and data models
The API is the contract. Writing it before you draw boxes forces you to decide what the system actually accepts and returns. For Savvy Links the whole contract is two calls: `POST /api/links` creates a link and returns a short code, and `GET /{code}` answers with a redirect.

The data model follows from how you read the data, not the other way round. Ask "what is the exact lookup?" For a shortener the answer is "give me the long URL for this code", a pure key to value lookup, so one table with the code as the primary key is enough. Choose the database by that **access pattern**: key to value at huge scale points to a key-value store, while money moving between accounts points to a relational database with transactions.

Two API habits pay off later. Use status codes honestly (201 created, 302 redirect, 404 unknown, 429 slow down). And make write calls safe to retry, which you will meet again under idempotency.

<!-- simple: Write the contract before you draw boxes. -->
<!-- deep: API endpoints and data models. -->

### Load balancers and stateless servers
A load balancer is the usher at church who sends each visitor to a row with free seats. It spreads requests across several identical servers, checks which ones are healthy, and stops sending traffic to a dead one. Common algorithms are round robin (take turns), least connections (pick the quietest) and hashing (the same client goes to the same server).

For this to work your servers must be **stateless**: they keep nothing important in their own memory. A user's session, a counter or a cache lives in shared storage such as Redis or the database, so any server can handle any request and you can add or remove servers freely. That is horizontal scaling: more machines, not a bigger machine.

Vertical scaling (a bigger machine) is simpler and often right first. One well-tuned PostgreSQL box handles thousands of queries per second. The cost is a ceiling and a single point of failure, which is why you plan for the horizontal move before you need it.

<!-- simple: A load balancer spreads visitors, and stateless servers make that easy. -->
<!-- deep: Round robin, health checks and sessions. -->

### Caching
A cache is the popular bread kept at the front counter so you do not walk to the store room each time. It keeps hot data in fast memory, such as Redis, in front of a slower store, such as a database. It pays off when reads far outnumber writes and when a small part of the data gets most of the traffic.

The usual pattern is **cache-aside**: read the cache, and on a miss read the database, store the result in the cache with a **TTL** (time to live) and return it. The two classic problems are staleness (the cache holds an old value after the database changed) and the **thundering herd** (a hot key expires and thousands of requests hit the database at once). Fixes include short TTLs, deleting the key on update, adding random jitter to TTLs and letting only one request rebuild the value.

Measure it. The **hit ratio** (hits divided by hits plus misses) is the number that tells you whether the cache earns its place. Redis exposes it in `INFO stats`.

<!-- simple: A cache keeps popular things close. -->
<!-- deep: Cache-aside, TTLs and invalidation. -->

### Databases, replication and sharding
Choose the database by the access pattern. **SQL** databases (PostgreSQL, MySQL) give you tables, joins and ACID transactions, and they are the right default, especially for money and relationships. **NoSQL** families (key-value, document, wide-column, graph) trade some of that for easier horizontal scale or a flexible shape.

**Replication** keeps copies of the data. One primary takes writes and replicas copy them to serve reads, which scales reads and survives a failed machine. Copying is usually asynchronous, so a replica can lag. A user who saves a profile and reads from a lagging replica may see the old value. The fix is to read your own writes from the primary.

**Sharding** splits the data across machines by a shard key, which scales writes and storage. Splitting by `hash(key) mod N` is simple but moves most keys when N changes. **Consistent hashing** places nodes and keys on a ring so adding a node moves only about 1 divided by N of the keys. Sharding brings hard parts: hot shards, queries that span shards and resharding, so do it late.

<!-- simple: Choose the database by access pattern. -->
<!-- deep: SQL versus NoSQL, replication and sharding. -->

### Queues and idempotency
A queue is the bakery's order slips. The cashier takes an order, hangs the slip and moves on, and the bakers work through the slips at their own pace. A producer puts messages on a queue and workers consume them, which absorbs traffic spikes, decouples services and allows retries.

Most queues promise **at-least-once** delivery: a message may arrive twice, for example when a worker crashes after doing the work but before confirming. So consumers must be **idempotent**, meaning doing the same operation twice has the same effect as doing it once. Pressing the lift button five times still calls one lift.

The standard tool is an **idempotency key**: the client sends a unique key with a request, the server stores the result under that key, and a repeat returns the stored result instead of doing the work again. This is how payments avoid charging twice when a phone loses signal and retries.

<!-- simple: A queue holds work so you can do it later, safely. -->
<!-- deep: At-least-once delivery and idempotency. -->

### Consistency and availability
When the network between your machines splits (a partition), a distributed system must choose: stay **consistent** (answer with the latest data or return an error) or stay **available** (always answer, maybe with older data). This is the CAP trade-off. Partitions happen whether you like it or not, so "we pick consistency and availability" is not a real option. The real choice is what to do *during* a partition.

Match the choice to the data. Account balances, seat bookings and stock counts need strong consistency, because a wrong answer costs money. Like counts, feeds and view counters can be eventually consistent, where all copies agree after a short delay.

**Availability** is measured in nines. 99.9% allows about 8.8 hours of downtime a year, 99.99% about 53 minutes. Each extra nine costs roughly ten times more effort in redundancy and failover, so pick the nines the business actually needs.

<!-- simple: When the network splits, you choose consistency or availability. -->
<!-- deep: CAP, partitions and trade-offs. -->

### Case study: URL shortener
This is a giant, fast dictionary: short code in, long URL out. It is read about 100 times for each write, so the design is about cheap reads and unique codes. Assume 100 million new links a month and a 100 to 1 read ratio. Writes are about 40 per second, reads about 4,000 per second with peaks several times higher, and five years of rows is about 6 billion, or about 3 TB at 500 bytes each.

Generating the code is the heart of it. Hashing the URL and truncating can collide. Random codes need a collision check. A counter turned into **base62** (digits 0 to 9, letters a to z and A to Z) never collides: seven characters give 62 to the power 7, about 3.5 trillion codes. The remaining problem is who hands out the counter. The answer is **range allocation**: each app server asks an allocator for a block of, say, 1,000 numbers and hands them out from memory.

Use a 302 (temporary) redirect, not a 301, so every click still reaches you and can be counted. Redirects go cache first, database on a miss.

<!-- simple: A URL shortener is a giant, fast dictionary. -->
<!-- deep: Key generation, redirects and scaling reads. -->

### Case study: rate limiter
A rate limiter is a bouncer with a counter: it decides in about a millisecond whether a client has used up its allowance. It stops abuse and brute-force logins, protects the database and caps the bill on paid APIs. The counter must live in shared storage, because five servers each counting in their own memory allow five times the limit.

The algorithms differ on bursts and memory. A **fixed window** counts per calendar minute and is tiny and simple, but a client can send a full limit at 12:00:59 and another at 12:01:00, which is double in two seconds. A **token bucket** refills steadily and lets a short burst through, which is usually what you want. Sliding windows are more exact at more cost.

The deep dive is atomicity. Reading the count, checking it and writing it back as three steps races across servers. Use Redis `INCR`, which is atomic, or run the whole token bucket as one Lua script, which Redis runs without interruption. Decide what happens when Redis is down: **fail open** (allow everything, stay available) for link creation, **fail closed** for login and payments.

<!-- simple: A rate limiter is a bouncer with a counter. -->
<!-- deep: Token bucket, sliding window and distributed counters. -->

### The 31-day map and Savvy Links project
The classic systems all reuse the same blocks. A calendar of 31 systems, one per day, groups into five layers: core blocks (shortener, rate limiter, cache, pastebin, launch day, news feed), real time and async (chat, notifications, flash sale, scheduler, file sync, live chat), data at scale (autocomplete, unique IDs, crawler, metrics, sharding, leaderboard), correctness and money (payments, collaborative docs, checkout, hotel booking, order matching) and reliability (multi-region, famous outages, serving an AI app, design review and a capstone).

You learn it by designing first and reading second. Spend 25 minutes sketching your own design, then compare it with the reference, fix the gaps, and redraw it from memory the next morning.

The running project turns the first week into one real service. Savvy Links gives you short branded links with click counts and abuse protection. Day 1 adds create and redirect, day 2 the rate limiter, day 3 the Redis cache, day 4 paste mode, day 5 a load test and day 6 an asynchronous click counter. By the end you have a portfolio piece with measured numbers.

<!-- simple: The classic systems reuse the same blocks. -->
<!-- deep: 31-day map and the Savvy Links project. -->

### Architecture patterns: monolith, microservices, events, serverless and hexagonal
No pattern is best; each trades simplicity against independence. A **monolith** deploys as one unit: simple to build, test and debug, with in-process calls, and a sensible start for most products until team size or scaling needs say otherwise. **Microservices** split the system into independently deployable services owned by teams, which lets teams ship and scale separately, at the price of network calls, partial failure, distributed data and heavy operations (tracing, versioned APIs, service discovery). **Event-driven** designs publish facts (an order was placed) and let other services react, which decouples producers from consumers and absorbs bursts, but makes flows harder to follow and needs careful handling of duplicates and ordering. **Serverless** functions run on demand and scale to zero, ideal for spiky or glue work, with limits on duration, cold starts and local state. **Hexagonal** (ports and adapters) architecture keeps business logic in the middle behind interfaces ("ports"), with databases, queues, web frameworks and external APIs as swappable "adapters", so the core can be tested without infrastructure and technology choices stay reversible.

A good default is a **modular monolith**: one deployable with strict module boundaries, which can be split later along the seams that prove real. Choose by team structure, change rate, scaling profile and operational maturity, and write the decision down as a short record with the alternatives and the reasons.

- **Monolith:** one unit, simplest, a good start.
- **Microservices:** independent teams and scaling, higher operational cost.
- **Event-driven:** decoupled and bursty-friendly, harder to trace.
- **Serverless:** pay per use, limits on time and state.
- **Hexagonal:** core logic behind ports, swappable adapters.

<!-- flow: Start as a modular monolith:box|Find real seams:eye|Split where teams or scale demand:gear|Record the decision:doc -->
<!-- say: Match the pattern to team and scale, not fashion. | A modular monolith keeps options open. | Ports and adapters keep business logic testable. -->
<!-- ex: 15 -->
<!-- q: An architecture that keeps business logic behind ports with swappable adapters is called ___ | style = '___'  # ports and adapters | hexagonal | The core does not depend on infrastructure. -->

<!-- simple: No pattern is best; each trades simplicity for independence. -->
<!-- deep: Monolith, microservices, events and serverless. -->

### Distributed systems essentials: CAP, quorums, consensus, locks and sagas
Once data lives on several machines, networks fail and clocks disagree. The **CAP theorem** says that when a **partition** (a network split) happens, a system must choose between **consistency** (every read sees the latest write, so some requests are refused) and **availability** (every request gets an answer, possibly stale). The useful reading is not "pick two"; partitions are a fact, so you choose behaviour during them, and the **PACELC** extension adds that even without a partition you trade latency against consistency. **Eventual consistency** means replicas converge if writes stop, which is fine for likes and feeds and wrong for balances.

**Quorums** make replicated reads and writes safe. With N replicas, writing to W and reading from R, you read the latest write whenever **R plus W is greater than N**. **Consensus** protocols such as **Raft** and **Paxos** let a group agree on a single leader and an ordered log despite failures, as long as a majority is alive, and they underpin systems like etcd and ZooKeeper; you rarely write one, but you must know what it guarantees. **Distributed locks** need care: a lock held by a paused or partitioned client can expire while the client still believes it owns it, so use **leases** with expiry and **fencing tokens** (a number that increases with each grant, which the resource checks, rejecting stale holders). For multi-service workflows without a global transaction, use a **saga**: a sequence of local transactions, each with a **compensating action** that undoes it (cancel the reservation, refund the payment) if a later step fails. **Two-phase commit** gives atomicity but blocks if the coordinator fails, so it is used sparingly. Design every operation to be **idempotent** and every consumer to tolerate duplicates and reordering.

- **CAP and PACELC:** choose behaviour during partitions, and latency against consistency otherwise.
- **Quorum rule:** R plus W greater than N reads the latest write.
- **Consensus:** majority agreement on a leader and a log.
- **Leases and fencing tokens:** safe distributed locks.
- **Sagas with compensations:** workflows without a global transaction.

<!-- flow: Replicate data:db|Choose consistency during partitions:gear|Use quorums and leases:check|Compensate with sagas:chart -->
<!-- say: A partition forces a choice between consistency and availability. | R plus W greater than N overlaps the latest write. | Fencing tokens reject stale lock holders. -->
<!-- ex: 16 -->
<!-- q: To always read the latest write, R plus W must be greater than ___ | N = 3; W = 2; R = 2; ok = R + W > ___ | N | The read set must overlap the write set. -->

<!-- simple: Once data lives on several machines, networks and clocks fail. -->
<!-- deep: CAP, quorums, consensus and locks. -->

### Messaging and streaming: queues, pub/sub, Kafka and RabbitMQ
Messaging decouples services in time: the sender does not wait for the receiver. A **message queue** delivers each message to one consumer in a group, which spreads work and smooths bursts; a **publish/subscribe** topic delivers each message to every subscriber. **RabbitMQ** is a broker built around exchanges, queues and routing, with acknowledgements, retries and dead-letter queues, a good fit for task queues and flexible routing. **Apache Kafka** is a distributed, partitioned, replicated **log**: producers append records to topic partitions, consumers track an **offset** per partition, and consumer groups share partitions so each record is processed by one member of a group. Because records are retained for a period, consumers can replay history, which suits event streams, analytics and event sourcing. Ordering is guaranteed only **within a partition**, so choose the partition key (such as the customer id) to keep related events together, and size partitions for parallelism.

Delivery semantics matter. **At-most-once** may lose messages, **at-least-once** may duplicate them (the common default, so consumers must be idempotent), and **exactly-once** effects need idempotent consumers or transactional support end to end. Plan for **poison messages** (retry limits and a dead-letter queue), **backpressure** (consumers that cannot keep up, so monitor lag), **schema evolution** (versioned, compatible schemas) and the **outbox pattern** (write the event and the state change in one local transaction, then publish reliably) so a service never changes data without publishing, or publishes without changing it. **WebSockets** are a different tool: a long-lived two-way connection for pushing updates to clients, which needs sticky routing or a shared fan-out layer to scale.

- **Queue versus pub/sub:** one consumer per message versus every subscriber.
- **Kafka:** partitioned replicated log, offsets, consumer groups, replay.
- **RabbitMQ:** broker with exchanges, routing, acknowledgements and dead letters.
- **At-least-once plus idempotent consumers:** the practical default.
- **Outbox pattern:** keep state and events consistent.

<!-- flow: Producer appends event:server|Broker stores in partitions:db|Consumers read by offset:eye|Retry or dead-letter failures:check -->
<!-- say: A log lets consumers replay history. | Ordering holds within a partition only. | Make consumers idempotent because duplicates happen. -->
<!-- ex: 17 -->
<!-- q: In Kafka, ordering is guaranteed within a ___ | scope = '___'  # unit of ordering | partition | Choose the key to keep related events together. -->

<!-- simple: Messaging decouples sender and receiver in time. -->
<!-- deep: Queues, pub/sub, Kafka and RabbitMQ. -->

### Reliability, disaster recovery and the AI system design pattern
**High availability (HA)** removes single points of failure: redundant instances across zones, health checks, automatic failover and graceful degradation. **Disaster recovery (DR)** plans for losing a whole site or region. Two numbers drive it: **RPO** (recovery point objective, how much data you can afford to lose, measured as time) and **RTO** (recovery time objective, how long you can be down). Strategies run from **backup and restore** (cheapest, slowest), through **pilot light** and **warm standby**, to **active-active** across regions (fastest, costliest, hardest to keep consistent). Untested backups are hopes, so rehearse restores, and set targets with the business, then price the options. Add **authentication** (who are you) and **authorization** (what may you do) at every boundary, with **rate limiting** at the edge and per user to protect capacity ([System Design](#system-design)'s limiter examples).

**AI system design** applies the same method to a model-centred product. Estimate load in **requests, tokens per request and concurrent streams**, because cost and latency track tokens. A typical shape is: an API gateway with authentication and rate limits; a **retrieval layer** (embeddings, a vector index, a keyword index and a reranker) feeding a prompt builder; a **model-serving tier** (a hosted API, or your own GPUs behind a batching server with a cache for repeated prefixes) with timeouts, fallbacks to a cheaper or alternative model and streaming responses; an **agent loop** with tool permissions and approval gates where actions have side effects; a **queue and workers** for slow jobs; storage for conversations, documents and feedback; and **evaluation and monitoring** (quality scores, groundedness, cost per request, latency, safety events, drift) feeding back into the test set. The hard trade-offs are quality against cost and latency, freshness against index cost, and autonomy against safety; state them, then measure ([RAG Systems](#rag-systems) to [Real-World AI Projects](#real-world-projects)).

- **HA versus DR:** survive component failure versus survive losing a site.
- **RPO and RTO:** data loss and downtime you accept.
- **DR ladder:** backup and restore, pilot light, warm standby, active-active.
- **AI design:** tokens drive load; retrieval, serving, agents, queues, evaluation, monitoring.

<!-- flow: Set RPO and RTO:chart|Pick a DR strategy:gear|Design the AI request path:server|Monitor quality and cost:eye -->
<!-- say: RPO is data you can lose, RTO is time you can be down. | Test restores or they are only hopes. | For AI systems, tokens drive both cost and latency. -->
<!-- ex: 18 -->
<!-- q: RPO stands for recovery ___ objective | term = 'recovery ___ objective'  # how much data you can lose | point | It is measured as time of data loss. -->

<!-- simple: Plan for failure and recovery. -->
<!-- deep: High availability, disaster recovery, RPO and RTO. -->

### Latency budgets, percentiles and hedging
A user-facing request has a time budget, and every step spends part of it. Say a page must feel instant at 300 ms: the network takes some, the database takes some, and whatever is left is all your code and your other services may use. Calls made one after another add up, calls made in parallel cost only the slowest one, and a loop that makes one small call per item (the N+1 pattern) quietly burns the whole budget. Batching the loop into one call is often the cheapest fix there is.

The mean hides the users who suffer. When one request in a hundred is very slow, the mean barely moves but **p99** shows it plainly. Fan-out makes this worse: if a page calls 40 services and each is slow 1% of the time, about a third of page loads (1 minus 0.99 to the power 40) contain at least one slow call. **Hedging** attacks that tail: if a read has not answered after roughly your p95 time, send a second copy to another replica and use whichever answers first. Do it only for idempotent reads, and cap it at a few percent of traffic so the hedges do not become the overload.

- **Budget:** split the total time across steps before you build them.
- **Sequential vs parallel:** sum of the steps vs the slowest step.
- **N+1:** one call per item; batch it into one call.
- **p99:** the latency 1 in 100 requests exceeds; averages hide it.
- **Hedged request:** a second copy sent after a short wait; first answer wins.

<!-- flow: Latency budget:chart|Split by step:gear|Parallel where possible:server|Measure p99:eye|Hedge slow reads:check -->
<!-- say: A 300 ms budget has to be shared by every step. | Parallel calls cost the slowest one, sequential calls add up. | p99 shows the pain the mean hides. | A hedged read asks a second replica after a short wait. -->
<!-- ex: 19 -->
<!-- q: Three independent calls of 80, 120 and 50 ms run in parallel. How long does the page wait? | wait_ms = ___(80, 120, 50) | max | Parallel work costs the slowest call. -->

<!-- simple: Every step spends part of a time budget. -->
<!-- deep: Percentiles, hedging and latency budgets. -->

### Bulkheads and load shedding
A **bulkhead** is a wall that keeps one failure from flooding the whole ship. In a service it means giving each dependency or each customer class its own small limit (its own thread pool, connection pool or semaphore) instead of one big shared pool. Without it, a single slow dependency, say a recommendations service that now takes ten seconds, holds every worker, and the unrelated menu endpoint starts failing too. That chain of failures is a **cascading failure**, and it is how a small outage becomes a big one.

**Load shedding** is the second half. When you are over capacity, refuse some work quickly and cheaply (a 503 with `Retry-After`) rather than accepting everything and failing all of it slowly. Shed the least important work first, such as recommendations before payments, and decide the order in advance. The trade is honest: the bulkheaded service rejects more of the slow dependency's own traffic, and that is the point, because the healthy paths keep working.

- **Bulkhead:** a separate limit per dependency or customer class.
- **Cascading failure:** one slow part exhausts shared workers and drags others down.
- **Load shedding:** reject excess work early and cheaply.
- **Priority:** shed optional features before core ones.
- **Timeouts:** every outbound call needs one, or the bulkhead never frees.

<!-- flow: Slow dependency:server|Shared pool fills:db|Healthy paths fail:shield|Bulkhead per path:box|Shed low priority:check -->
<!-- say: One slow dependency can hold every shared worker. | Then unrelated endpoints start failing. | A bulkhead gives each path its own limit. | Shedding refuses the least important work first. -->
<!-- ex: 20 -->
<!-- q: What gives each dependency its own small limit so one slow one cannot use every worker? | The pattern is called a ___ | bulkhead | Named after the walls in a ship's hull. -->

<!-- simple: Walls keep one failure from flooding everything. -->
<!-- deep: Bulkheads and load shedding. -->

### News feed fan-out: push, pull and hybrid
A feed shows posts from the accounts you follow, newest first. There are two honest ways to build it. **Fan-out on write (push)**: when someone posts, copy the post id into the feed list of every follower, so reading a feed is one cheap lookup. **Fan-out on read (pull)**: store each author's posts once and, when a user opens the app, fetch and merge the recent posts of everyone they follow. Push makes reads fast and writes expensive; pull is the reverse.

The celebrity problem decides it. One account with millions of followers makes push write millions of list entries for a single post, most for people who will never open the app. The usual answer is **hybrid**: push for ordinary accounts, and for very large accounts skip the push and merge their recent posts in at read time. The example counts the writes: the hybrid does about a thirtieth of the writes that pure push would. Feed lists hold ids only; the post bodies are fetched from a cache.

- **Push (fan-out on write):** precompute each follower's feed.
- **Pull (fan-out on read):** merge followed authors when the feed opens.
- **Celebrity problem:** one post would need millions of writes.
- **Hybrid:** push for normal accounts, pull for huge ones.
- **Store ids, not posts:** keep the feed list small and fetch bodies from cache.

<!-- flow: New post:doc|Normal author: push:users|Celebrity: skip push:server|Reader merges:gear|Feed:chart -->
<!-- say: Push copies a post into every follower's list. | One huge account makes that far too many writes. | Hybrid skips the push for huge accounts. | The reader merges their posts in at read time. -->
<!-- ex: 21 -->
<!-- q: Which approach copies a new post into every follower's feed list when it is posted? | Fan-out on ___ | write | Push moves the cost to write time. -->

<!-- simple: A feed shows posts from followed accounts. -->
<!-- deep: Fan-out on write, on read, or hybrid. -->

### Chat design: message ids, sequences and device inboxes
A chat system has three jobs that sound alike and are not. The first is **safe retries**: a phone on a weak mobile connection will send the same message twice, so the client creates the message id and the server remembers ids it has already accepted; a repeat returns the stored result instead of a second message. The second is **order**: instead of trusting timestamps from different phones, the server gives each chat its own increasing **sequence number**, and clients sort by it.

The third job is **delivery to every device**. Each device has its own **inbox** (or a cursor into the chat's log), and a message stays in that inbox until that device acknowledges it. A phone that acknowledged does not hide the message from a laptop that has not. Connections are usually long-lived (WebSocket), with a push notification as the wake-up when the app is closed. In the example the sequence numbers come out 1, 1 (the retry) and 2, and the laptop still has one message waiting after the phone's acknowledgement.

- **Client message id:** makes a retry harmless.
- **Per-chat sequence number:** server-assigned order, not phone clocks.
- **Device inbox or cursor:** each device acknowledges for itself.
- **Ack and resend:** unacknowledged messages are sent again.
- **WebSocket plus push:** a live connection, and a notification to wake the app.

<!-- flow: Phone sends:users|Dedupe by id:shield|Assign sequence:gear|Store in inboxes:db|Devices ack:check -->
<!-- say: The client creates the message id so a retry is harmless. | The server gives each chat an increasing sequence number. | Every device has its own inbox. | A message leaves an inbox only when that device acknowledges it. -->
<!-- ex: 22 -->
<!-- q: What does the server assign to each message in a chat so clients can sort them? | A per-chat ___ number | sequence | Do not trust phone clocks. -->

<!-- simple: Chat has three jobs: delivery, order and sync. -->
<!-- deep: Message IDs, sequences and device inboxes. -->

### Video streaming: adaptive bitrate and the CDN
Streaming video is not one big file. The video is cut into segments a few seconds long and encoded at several qualities (240p up to 1080p, say), and a **manifest** (HLS or DASH) lists them. The player downloads one segment at a time and, before each one, picks the best quality it expects to finish downloading in time, based on the speed it measured on the last segment and on how much video is already buffered. This is **adaptive bitrate (ABR)**. A cautious rule, such as using only 80% of the measured speed, trades a little sharpness for far fewer stalls.

Segments are plain files, so they cache well. A **CDN** keeps copies on servers near viewers, so most requests never reach your **origin**; popular segments stay hot in the edge cache and rare ones are fetched once and kept. In the example, a player that adapts plays all eight segments with no stall, while one that insists on 1080p stalls four times on the same network.

- **Segments:** a few seconds of video each, at several qualities.
- **Manifest:** the list of segments and qualities (HLS or DASH).
- **ABR:** pick quality from measured throughput and buffer level.
- **Safety margin:** assume less speed than you measured.
- **CDN:** edge caches serve segments close to the viewer; the origin sees few requests.

<!-- flow: Upload:doc|Encode qualities:gear|Cut into segments:box|CDN edge cache:server|Player picks quality:eye -->
<!-- say: Video is cut into short segments at several qualities. | The player measures its speed and picks the next quality. | A safety margin avoids stalls. | The CDN serves segments near the viewer. -->
<!-- ex: 23 -->
<!-- q: What does the player do before each segment to avoid stalling? | It picks a quality using the measured ___ | throughput/speed/bandwidth | Adaptive bitrate. -->

<!-- simple: Video is cut into small segments. -->
<!-- deep: Adaptive bitrate and CDN edges. -->

### Geohash and proximity search
"Find couriers near me" cannot scan every row and measure every distance. A **geohash** turns a latitude and longitude into a short string by repeatedly halving the map; the longer the string, the smaller the cell, and places in the same cell share a prefix. Index the cell string, and a nearby search becomes a prefix lookup on a few cells instead of a scan.

The catch is the border. Two points a metre apart can sit in different cells with no shared prefix, so you always search the cell **and its eight neighbours**, then compute the real distance for the few candidates and keep those inside the radius. The example checks about 2,200 of 20,000 couriers and finds 33 within a kilometre, matching a brute-force scan. A **quadtree** does the same job by splitting busy areas into smaller squares, which suits very uneven density such as a city centre against the countryside.

- **Geohash:** a string for a map cell; longer means smaller.
- **Shared prefix:** usually means near, but not always.
- **Neighbours:** search the cell and the eight around it.
- **Exact filter:** compute true distance on the candidates.
- **Quadtree:** splits dense areas finer; good for uneven data.

<!-- flow: Courier location:users|Encode to geohash:gear|Index by cell:db|Search cell and neighbours:server|Exact distance filter:check -->
<!-- say: A geohash turns a location into a short cell name. | Nearby places share a prefix. | Border cases mean you search the neighbour cells too. | A final distance check removes false candidates. -->
<!-- ex: 24 -->
<!-- q: Why search the eight neighbouring cells as well as your own? | Two close points can sit in different ___ | cells | Borders split nearby points. -->

<!-- simple: Finding nearby things cannot scan every row. -->
<!-- deep: Geohash and spatial indexes. -->

### File sync: chunks and content hashes
A sync service such as a cloud drive should not re-upload a 2 GB file because one paragraph changed. The client splits the file into **chunks**, computes a hash of each, and asks the server which hashes it lacks; only those chunks travel. The server stores each chunk by its hash, so identical chunks, within one file, across files or across users, are stored once. This is **deduplication** (a security note: dedup across users can leak whether someone else has a file, so scope it carefully).

The server must never trust the client's claim: it recomputes the hash of every chunk it receives. Versions are committed against a **base version**: if you edit version 1 offline and someone else already created version 2, your commit is refused and the client must merge, instead of silently overwriting. The example sends 4 chunks, then 1 after a small edit, then 0 for a file whose chunk already exists, and refuses the stale commit.

- **Chunking:** split files so a small edit moves a small piece.
- **Content hash:** the chunk's identity; the server verifies it.
- **Ask first:** the client asks which hashes are missing.
- **Base version:** a commit built on an old version is rejected.
- **Merge or keep both:** conflicts are resolved by the client, not hidden.

<!-- flow: File:doc|Split into chunks:box|Hash each chunk:gear|Upload missing only:server|Commit on base version:check -->
<!-- say: Large files are split into chunks and each chunk is hashed. | The server says which hashes it is missing. | Only those chunks are uploaded. | A commit on an old base version is refused. -->
<!-- ex: 25 -->
<!-- q: What identifies a chunk so the server can tell whether it already has it? | The chunk's content ___ | hash | Same content, same hash. -->

<!-- simple: Sync should send only what changed. -->
<!-- deep: Chunking and content hashes. -->

### A double-entry ledger and reconciliation
Money systems record every movement as a set of **entries** that add up to zero: every debit has an equal credit somewhere else. Paying 5,000 means one account goes down and another goes up, in one posting that is either all stored or all rejected. A posting that does not balance is refused at the door. Balances are never edited in place; they are the sum of the entries, and a mistake is fixed with a new, reversing entry so the history stays honest.

Two more rules complete the design. Every posting carries an **idempotency key** (the payment id), so a retried request returns the first result and never posts twice. And a **reconciliation** job compares your ledger with the outside world, for example the payment provider's settlement file, and lists breaks: payments one side has and the other lacks. In the example the unbalanced posting is rejected, the duplicate is ignored, and reconciliation finds one payment the provider reported that the ledger never recorded.

- **Double entry:** debits and credits sum to zero in one posting.
- **Append-only:** fix mistakes with reversing entries, never edits.
- **Idempotency key:** a retry cannot post twice.
- **State machine:** pending, settled, failed, with allowed moves only.
- **Reconciliation:** compare against the provider and list the breaks.

<!-- flow: Payment request:users|Idempotency check:shield|Balanced entries:gear|Append to ledger:db|Reconcile with provider:check -->
<!-- say: Every posting must balance to zero. | An idempotency key stops double posting. | Mistakes are fixed with reversing entries. | Reconciliation compares the ledger with the provider's file. -->
<!-- ex: 26 -->
<!-- q: Entries in one posting must add up to what number? | sum(entries) == ___ | 0 | Debits equal credits. -->

<!-- simple: Money records every movement as balanced entries. -->
<!-- deep: Double-entry ledger and reconciliation. -->

### Search and typeahead: inverted index and trie
A search box needs two different structures. To find documents, build an **inverted index**: a map from each word to the list of documents that contain it, made once when documents are added. A query for "spicy noodle" looks up both words and intersects their lists, instead of reading every document. Ranking then orders the matches, with simple signals such as how often the word appears and how rare it is across all documents.

**Typeahead** is a different problem: suggest completions after each keystroke, in a few tens of milliseconds. A **trie** (prefix tree) stores terms letter by letter, so the node for "sp" leads straight to every term that starts with "sp", and each node can keep its few most popular completions. At scale both live in a dedicated search engine, are sharded by document or by term range, and are updated from a queue, so the index can be a little behind the database, which is acceptable for search but worth stating.

- **Inverted index:** word to the documents that contain it.
- **Intersect lists:** a multi-word query combines postings lists.
- **Ranking:** order matches by simple relevance signals.
- **Trie:** prefix tree for fast completions.
- **Freshness:** the index trails the database by a little; say so.

<!-- flow: Documents:doc|Tokenise words:gear|Inverted index:db|Query lookup:server|Ranked results:chart -->
<!-- say: An inverted index maps each word to its documents. | A query intersects the lists for each word. | A trie finds completions for a prefix. | The index is built from a queue, so it can lag. -->
<!-- ex: 27 -->
<!-- q: Which structure maps each word to the documents that contain it? | An ___ index | inverted | Words point to documents. -->

<!-- simple: Search needs two structures. -->
<!-- deep: Inverted index for documents, trie for typeahead. -->

### Real-time delivery: polling, long polling, SSE and WebSockets
Plain HTTP is a question and an answer: the client asks, the server replies, and a server cannot speak first. That is awkward for chat, live scores and notifications, where the news starts on the server. There are four common fixes. **Short polling** asks "anything new?" on a timer; it is simple, but most answers are "no", every ask costs a request, and a message can wait a whole interval. **Long polling** asks once and the server holds the request open until there is something to say (or a timeout), then the client asks again; delay drops to near zero and the wasted requests mostly disappear. **Server-sent events (SSE)** keep one HTTP response open and the server writes events down it, one direction only, with automatic reconnect built into browsers. A **WebSocket** upgrades one connection to a two-way channel, so either side can send at any time.

Pick the weakest tool that meets the need. Notifications and AI token streams are one-way, so SSE is enough and works through ordinary HTTP infrastructure. Chat, games and collaborative editing need both directions, so use WebSockets. The cost of any held connection is that the server now keeps state: each open socket uses memory, and a load balancer must send the client back to the same machine or let any machine take over. Plan for reconnects, because connections drop, and send a heartbeat so a dead connection is noticed.

- **Short polling:** easy, wasteful, delay up to the interval.
- **Long polling:** the server holds the request until news exists.
- **SSE:** one-way stream over HTTP with built-in reconnect.
- **WebSocket:** two-way channel on one long-lived connection.
- **Cost:** open connections are state; budget memory and handle reconnects.

<!-- flow: Client asks:laptop|Server holds or streams:server|Event happens:fire|Message pushed:check|Client reconnects:net -->
<!-- say: Plain HTTP cannot let the server speak first. | Polling wastes requests; long polling and push do not. | SSE is one-way, a WebSocket is two-way. | Open connections are state, so plan reconnects. -->
<!-- ex: 28 -->
<!-- q: For a one-way stream of notifications, the simplest push tool is ___ | Server-sent ___ | events | The browser reconnects by itself. -->

<!-- simple: Pick polling, SSE or a WebSocket by how news must travel. -->
<!-- deep: Held connections are state; budget memory, heartbeats and reconnects. -->

### Read replicas, replication lag and denormalisation
When reads far outnumber writes, add **read replicas**: copies of the database that apply the primary's changes and serve read-only queries, so the primary is left for writes. The catch is **replication lag**. A replica applies changes a little after the primary, so a read there can return the old value. Most pages tolerate that. A user who has just saved their profile does not: they reload and see the old data, and think the save failed. The usual fix is **read-your-writes**: for a short window after a user writes, send that user's reads to the primary, or compare a version number the replica must have reached.

Replicas help reads, not writes, which still go to one primary until you shard. A related trade is **denormalisation**: copying data into the shape a read needs (a username stored on every comment, a running like count on a post) so a hot read needs no join. Reads get faster and writes get harder, because the copies must be updated together and can drift. Normalise first, measure the slow query, and denormalise only that path, with a plan for keeping copies in step.

- **Replica:** a read-only copy that trails the primary.
- **Lag:** a replica read can be stale for a moment.
- **Read-your-writes:** route a user's reads to the primary right after they write.
- **Denormalise:** store a copy for a fast read, and own the update cost.

<!-- flow: Write to primary:db|Change replicates:copy|Replica serves reads:server|Check for staleness:eye|Pin recent writers:check -->
<!-- say: Replicas scale reads, not writes. | Replication lag means a replica can be stale. | Read-your-writes sends a fresh writer to the primary. | Denormalising speeds one read and costs every write. -->
<!-- ex: 29 -->
<!-- q: A user saves then reloads and sees old data. The fix is read-your-___ | read-your-___ | writes | Route their reads to the primary for a short while. -->

<!-- simple: Replicas speed reads but can be a moment behind. -->
<!-- deep: Lag needs read-your-writes; denormalised copies need an update plan. -->

### Choosing REST, GraphQL or gRPC by who is calling
Choose the API style from the caller, not from fashion. **REST** models things as resources with standard verbs, works with every client and with HTTP caching, and is the safe default for public APIs. Its weakness is shape: each endpoint returns a fixed object, so a screen that needs a user, their posts and their followers may need three round trips and download fields it never shows. **GraphQL** gives one endpoint where the client names the fields it wants and receives exactly that, which suits varied screens and mobile networks. In return the server must defend against expensive queries (limit depth and cost), and HTTP caching is harder because everything is a POST to one URL. **gRPC** sends compact binary messages (Protocol Buffers) over HTTP/2 with a typed contract and streaming, which is fast and strict for service-to-service calls; browsers cannot speak it directly without a gateway.

A common shape is REST or GraphQL at the edge for outside clients and gRPC between internal services. Whatever you pick, errors stay explicit: GraphQL usually returns HTTP 200 with an `errors` field, so clients must check the body, not just the status.

- **REST:** resources and verbs, cacheable, the safe default.
- **GraphQL:** the client picks fields; guard query depth and cost.
- **gRPC:** typed binary calls between services; needs a gateway for browsers.
- **Mix:** outside clients on REST or GraphQL, internal calls on gRPC.

<!-- flow: Who is the caller:users|Public or varied screens:globe|Internal services:server|Pick the style:gear|Guard the cost:shield -->
<!-- say: Choose the style from the caller. | REST is the cacheable default. | GraphQL cuts round trips but needs query limits. | gRPC suits service to service. -->
<!-- ex: 30 -->
<!-- q: Which style lets the client choose exactly which fields it receives? | ___QL | Graph | One endpoint, fields named by the client. -->

<!-- simple: Pick the API style by who calls it. -->
<!-- deep: REST caches, GraphQL trims round trips but needs cost limits, gRPC is typed and binary. -->

### Paging a feed: offset against keyset (cursor) pagination
A feed is too long to send at once, so it goes out in pages. The obvious way is **offset paging**: "skip 20 rows, give me the next 20". It is easy, but it has two faults. While the reader is on page one, new posts arrive at the top, so everything shifts down and page two repeats items the reader has already seen (or skips some when rows are deleted). And the database must walk past every skipped row, so page 500 is far slower than page 1.

**Keyset paging**, also called cursor paging, asks a different question: "give me the 20 posts older than the last one I showed". The client sends back the id (or the time and id) of the last item, and the query says `WHERE id < ? ORDER BY id DESC LIMIT 20`. New posts at the top cannot disturb it, and with an index on the sort column the database jumps straight to the right place, so every page costs about the same. The trade-offs: you can only go forward and back one page at a time, not jump to page 37, and the sort key must be unique and stable (add the id as a tiebreaker when sorting by time). Return the cursor inside a response object (`{"posts": [...], "next": 4821}`), not in a bare array, so the API can grow without breaking clients.

- **Offset:** simple, but repeats rows when data changes and slows down deep pages.
- **Keyset:** "after this item", stable and fast with an index.
- **Cost:** no jumping to an arbitrary page; needs a unique sort key.
- **API shape:** wrap the list in an object that carries the cursor.

<!-- flow: Client asks for page:laptop|Server returns items and cursor:server|New posts arrive:fire|Client sends cursor:key|Next page is stable:check -->
<!-- say: Offset paging shifts when new rows arrive. | Keyset paging asks for items after the last one seen. | An index makes every page equally cheap. | Return the cursor inside an object. -->
<!-- ex: 31 -->
<!-- q: Paging by "items older than the last one I saw" is called ___ paging | ___ paging | keyset | It uses a cursor, not a skip count. -->

<!-- simple: Ask for "the next items after this one", not "skip N". -->
<!-- deep: Keyset paging is stable under inserts and index-friendly; it needs a unique sort key and gives up random page jumps. -->

### Choosing storage: block, file, object, SQL or NoSQL
"Where do we keep it?" has two parts: what kind of **storage**, and what kind of **database**.

Three kinds of storage:

- **Block storage** is a raw disk for one machine. Databases live here because it is fast and can change a few bytes in place. Example: Amazon EBS.
- **File storage** is a shared folder that several machines open at once. Example: NFS or Amazon EFS.
- **Object storage** keeps whole files under a key, over HTTP, with almost no size limit and a low price. You replace an object, you do not edit it. Photos, videos and backups belong here. Example: Amazon S3.

Two families of database:

- **SQL** keeps tables with a fixed shape, joins them, and changes several rows together safely. Start here unless you have a reason not to.
- **NoSQL** is a group name: key-value (Redis, DynamoDB), document (MongoDB), wide-column (Cassandra) and graph (Neo4j). Each is very good at one way of asking, and you design the data **around the questions** you will ask.

A common mistake is to put pictures in the database. Put the picture in object storage and keep only its key in the table. The database stays small, backups stay quick, and a CDN can serve the picture.

<!-- simple: Block storage is a disk in your own computer. File storage is a shared drive. Object storage is a huge coat check: hand it in, get a ticket, take the whole thing back. -->
<!-- deep: Ask how the data is read before you choose. A wide-column store answers one known question at huge scale, but an unplanned question means a full scan or a second copy of the data. To upload to object storage without passing bytes through your servers, hand the client a signed URL that works for a few minutes. -->

### Isolation levels: when two people buy the last ticket
A database lets many people work at once. Each **transaction** is a group of changes that happen together or not at all. **Isolation** decides how much one transaction can notice of another that is still running. More isolation means fewer surprises and more waiting.

The four standard levels, weakest first:

- **Read uncommitted:** you may see changes that are later cancelled (a dirty read). Almost nobody wants this.
- **Read committed:** you only see finished changes, but the same question asked twice can give two answers. This is the default in PostgreSQL and Oracle.
- **Repeatable read:** what you read stays the same until you finish. This is the default in MySQL's InnoDB.
- **Serializable:** the result is as if everyone took turns. The safest. The database may refuse one transaction, and your code must try again.

The classic bug is the **lost update**. Two buyers both read "1 ticket left", both take one away, and both write zero. Two people have the last ticket. Three good cures: do it in one statement (`UPDATE tickets SET left = left - 1 WHERE id = 7 AND left > 0` and check that one row changed), lock the row while you work (`SELECT ... FOR UPDATE`), or use serializable and retry.

<!-- simple: Two people read the same whiteboard, both think "one left", and both rub it out. Isolation is the rule about who may touch the board, and when. -->
<!-- deep: Levels with the same name behave differently between databases. PostgreSQL's repeatable read is snapshot isolation: it stops a second read from changing but still allows write skew, where two transactions read the same rows and change different ones. Only serializable stops that. Keep transactions short, whatever the level. -->

### CQRS, event sourcing and the outbox
Three patterns that are often mentioned together. You can use each one alone, and most apps need only the last.

**CQRS** (command query responsibility segregation) splits **writing** from **reading**. Writes go to a model that protects the rules. Reads come from a copy shaped for the screen, such as one ready-made row per dashboard. Reads get fast and simple. The price is that the copy is a moment behind.

**Event sourcing** stores **what happened** instead of only the latest state. Not "balance 70", but "paid in 100, took out 30". You get a full history, and you can work out any past state. The price: you must keep understanding old events for years, and correcting a mistake means adding a new event, never editing an old one.

The **outbox** fixes a small, nasty problem. You save an order in the database and then send a message to a queue. If the app dies between the two, the order exists and nobody hears about it. So write the message into an `outbox` table **in the same transaction** as the order. A separate worker reads that table and sends the messages. If the worker dies after sending but before ticking it off, it sends the message again, so receivers must cope with a repeat.

<!-- simple: Write the letter in the same breath as the order and put it in the tray by the door. The postman comes later, and nothing is forgotten. -->
<!-- deep: The outbox gives at-least-once delivery, so pair it with an idempotent consumer that remembers message ids. Instead of a polling worker, change data capture can read the database log and publish from it. Keep a snapshot every few hundred events so that rebuilding state in event sourcing stays quick. -->

## Commands and examples
### Estimate load with a small script
Turn the estimate formula into a script so you can change one assumption and see every number move.
```python
# estimate.py: back-of-the-envelope numbers for a service
SECONDS_PER_DAY = 86_400

def estimate(new_per_month, read_write_ratio, years, bytes_per_row, peak_factor=5):
    writes_per_day = new_per_month / 30
    write_qps = writes_per_day / SECONDS_PER_DAY
    read_qps = write_qps * read_write_ratio
    rows = new_per_month * 12 * years
    storage_tb = rows * bytes_per_row / 1e12
    return {
        "write_qps": round(write_qps),
        "read_qps": round(read_qps),
        "peak_read_qps": round(read_qps * peak_factor),
        "rows_billion": round(rows / 1e9, 1),
        "storage_tb": round(storage_tb, 1),
    }

if __name__ == "__main__":
    # 100 million new links a month, 100 reads per write, 5 years, 500 bytes per row
    print(estimate(100_000_000, 100, 5, 500))
```

**Predict first.** With the lesson's inputs, which of `write_qps`, `read_qps` and `peak_read_qps` is largest, and roughly what number does it print? <details><summary>Check your prediction</summary>`peak_read_qps`, about 19,290. For 100 million new links a month and 100 reads per write, writes are about 39 a second and reads about 3,858; peak multiplies reads by `peak_factor=5`.</details>

**Trace it.**
1. `writes_per_day` is new items per month divided by 30.
2. Dividing by `SECONDS_PER_DAY` gives `write_qps`; multiplying by the read-to-write ratio gives `read_qps`.
3. `peak_read_qps` is `read_qps * peak_factor`, the number you size servers for.
4. Storage comes from `rows * bytes_per_row`, so changing one assumption moves every dependent number.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
writes_per_day = ___ / 30
```
<details><summary>Check the blanks</summary><code>new_per_month</code></details>

### Encode short codes in base62
Base62 counts with 62 digits so a big number becomes a short string. The counter never repeats, so codes never collide.
```python
# base62.py: turn a unique integer ID into a short code and back
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"

def encode(n: int) -> str:
    if n == 0:
        return ALPHABET[0]
    out = []
    while n:
        n, rem = divmod(n, 62)    # peel off one base-62 digit at a time
        out.append(ALPHABET[rem])
    return "".join(reversed(out))  # digits come out last-first

def decode(code: str) -> int:
    n = 0
    for ch in code:
        n = n * 62 + ALPHABET.index(ch)
    return n

assert encode(0) == "0" and encode(61) == "Z" and encode(62) == "10" and encode(125) == "21"
assert decode(encode(10**12)) == 10**12
print(encode(125_000_000))
```

**Predict first.** The last line prints `encode(125_000_000)`. How many characters is the code, and what would a 7-character code be able to count up to? <details><summary>Check your prediction</summary>Five characters: `8sud2`. Five base-62 digits reach about 916 million, and seven reach about 3.5 trillion, so short codes cover a huge URL space.</details>

**Trace it.**
1. `divmod(n, 62)` splits off the last base-62 digit and keeps the rest of the number.
2. Each remainder indexes `ALPHABET`, so digits come out last-first.
3. `reversed` puts them back in reading order and `join` builds the code.
4. `decode` runs the reverse: multiply the running total by 62 and add each character's position.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
return ___[0]
```
<details><summary>Check the blanks</summary><code>ALPHABET</code></details>

### Call the Savvy Links API with curl
Test the two-call contract by hand. The first call returns a code, the second shows the redirect without following it.
```bash
# Create a short link (expects the stack from the compose example to be running)
curl -s -X POST http://localhost:8080/api/links \
  -H "Content-Type: application/json" \
  -d '{"long_url": "https://example.com/very/long/promo/page"}'

# Use the returned code. -i shows headers; no -L, so curl does not follow the redirect
curl -i http://localhost:8080/ab12X
# Expect: HTTP/1.1 302 Found  and a Location: header with the long URL

# An unknown code should be a clean 404
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/doesnotexist
```

**Predict first.** You POST a long URL and get a code back. The second `curl -i` has no `-L`. What status and header do you expect, and what does the third command print for an unknown code? <details><summary>Check your prediction</summary>A `302 Found` with a `Location:` header holding the long URL, because `-i` shows headers and no `-L` stops curl following it. The unknown code prints `404`. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. The POST sends JSON with `long_url` and returns a short code such as `ab12X`.
2. `curl -i http://localhost:8080/ab12X` prints the response headers; the redirect is the answer, not the page behind it.
3. Without `-L` curl stops at the `302`, so you can read the `Location` header yourself.
4. `-o /dev/null -w "%{http_code}\n"` discards the body and prints only the status, which should be `404`.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -s -X ___ http://localhost:8080/api/links
```
<details><summary>Check the blanks</summary><code>POST</code></details>

### Create the links table
One table, read only by its primary key. The index you get from `PRIMARY KEY` is the whole lookup path.
```sql
-- links: code to long URL, nothing else
CREATE TABLE links (
    code        VARCHAR(10) PRIMARY KEY,           -- the short code, looked up on every redirect
    long_url    TEXT        NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at  TIMESTAMPTZ                        -- NULL means never expires
);

-- Two writers picking the same random code: the second INSERT fails, so the app catches it and retries
INSERT INTO links (code, long_url) VALUES ('ab12X', 'https://example.com/promo');
```

**Predict first.** Two writers pick the same random code, `ab12X`. What happens to the second `INSERT`, and what must the app do next? <details><summary>Check your prediction</summary>It fails, because `code` is the `PRIMARY KEY` and must be unique. The app catches that error, picks a new code and retries. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. `code VARCHAR(10) PRIMARY KEY` makes the code both unique and the lookup key.
2. `long_url` is `NOT NULL`, so a link without a target cannot be stored.
3. `expires_at` stays `NULL` for links that never expire.
4. The `INSERT` shows the insert path; the unique key is what turns a clash into a clean error you can retry.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
code        ___(10) PRIMARY KEY,           -- the short code, looked up on every redirect
```
<details><summary>Check the blanks</summary><code>VARCHAR</code></details>

### Round-robin load balancing with Nginx
Nginx spreads requests over two identical app servers. If one stops answering, Nginx stops sending it traffic.
```nginx
# nginx.conf: a small reverse proxy in front of two stateless app servers
events {}
http {
    upstream savvy_app {
        server app1:8000 max_fails=2 fail_timeout=10s;   # marked down after 2 failures
        server app2:8000 max_fails=2 fail_timeout=10s;
    }
    server {
        listen 80;
        location / {
            proxy_pass http://savvy_app;                 # round robin by default
            proxy_set_header Host $host;
            proxy_set_header X-Forwarded-For $remote_addr;
        }
    }
}
```

**Predict first.** `app1` stops answering and fails twice in a row. What does Nginx do with traffic for the next 10 seconds? <details><summary>Check your prediction</summary>It marks `app1` as down (`max_fails=2`, `fail_timeout=10s`) and sends requests to `app2`. After the timeout it tries `app1` again. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. `upstream savvy_app` lists two servers, each with the same failure limits.
2. With no other setting, `proxy_pass` uses round robin: one request to `app1`, the next to `app2`.
3. `max_fails=2 fail_timeout=10s` takes a server out of rotation after two failures for ten seconds.
4. The two `proxy_set_header` lines pass the original host and client address to the app.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
server app1:8000 max_fails=2 fail_timeout=10s;   # ___ down after 2 failures
```
<details><summary>Check the blanks</summary><code>marked</code></details>

### Cache-aside read with Redis
Read the cache first, fall back to the database and remember the answer. Unknown codes are cached briefly too, so a flood of bad codes cannot hammer the database.
```python
# cache_aside.py: requires `pip install redis` and a Redis on localhost
import redis

r = redis.Redis(host="localhost", port=6379, decode_responses=True)
HIT_TTL, MISS_TTL = 3600, 60          # seconds: keep real links longer than "not found"

def get_url(code, db_lookup):
    cached = r.get(f"url:{code}")
    if cached is not None:             # cache hit (an empty string means "known missing")
        return cached or None
    value = db_lookup(code)            # cache miss: ask the database
    r.set(f"url:{code}", value or "", ex=HIT_TTL if value else MISS_TTL)
    return value
```

**Predict first.** The first request for `ab12X` finds nothing in Redis. Which two things happen before the function returns, and what TTL is used if the database also has no such code? <details><summary>Check your prediction</summary>It asks the database via `db_lookup`, then stores the answer in Redis. A missing code is stored as an empty string with the short 60-second `MISS_TTL`, so repeated bad lookups do not hit the database. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. `r.get` returns `None` on a miss, so the `if cached is not None` branch is skipped.
2. `db_lookup(code)` asks the database for the real value.
3. `r.set` stores the answer; `ex` picks 3,600 seconds for a real link and 60 for a missing one.
4. Later requests for the same code return from Redis; `cached or None` turns the stored empty string back into `None`.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>redis</code></details>

### Measure the cache hit ratio
Redis counts hits and misses for you. Divide them to see whether the cache is earning its place.
```bash
# Read the two counters
redis-cli INFO stats | grep -E "keyspace_(hits|misses)"

# Hit ratio as a percentage
redis-cli INFO stats | awk -F: '
  /keyspace_hits/   {h=$2+0}
  /keyspace_misses/ {m=$2+0}
  END {if (h+m>0) printf "hit ratio: %.1f%%\n", 100*h/(h+m); else print "no traffic yet"}'
```

**Predict first.** Redis reports 900 `keyspace_hits` and 100 `keyspace_misses`. What hit ratio does the `awk` command print? <details><summary>Check your prediction</summary>`hit ratio: 90.0%`, which is 900 divided by 1,000 lookups. With no traffic it prints `no traffic yet` instead of dividing by zero. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. The first command prints only the two counters from `INFO stats`.
2. `awk -F:` splits each line at the colon so `$2` is the number.
3. `+0` forces the value to a number; `h` and `m` hold hits and misses.
4. `END` prints `100*h/(h+m)` if there was any traffic, or `no traffic yet` if not.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
redis-cli INFO ___ | grep -E "keyspace_(hits|misses)"
```
<details><summary>Check the blanks</summary><code>stats</code></details>

### Consistent hashing in 20 lines
Every node appears on the ring many times (virtual nodes) so load spreads evenly. Adding a node moves only the keys that land in its new arcs.
```python
# ring.py: why consistent hashing beats hash(key) % N when you add a server
import bisect, hashlib

def h(s: str) -> int:
    return int(hashlib.md5(s.encode()).hexdigest(), 16)

class Ring:
    def __init__(self, nodes, vnodes=100):
        self.ring = sorted((h(f"{n}#{i}"), n) for n in nodes for i in range(vnodes))
        self.points = [p for p, _ in self.ring]

    def node(self, key: str) -> str:
        i = bisect.bisect(self.points, h(key)) % len(self.points)   # next point clockwise
        return self.ring[i][1]

keys = [f"code{i}" for i in range(10_000)]
before, after = Ring(["s1", "s2", "s3"]), Ring(["s1", "s2", "s3", "s4"])
moved = sum(before.node(k) != after.node(k) for k in keys)
print(f"ring: {moved / len(keys):.0%} of keys moved")                       # about 25 percent
mod_moved = sum(h(k) % 3 != h(k) % 4 for k in keys)
print(f"mod N: {mod_moved / len(keys):.0%} of keys moved")                  # about 75 percent
```

**Predict first.** The code adds a fourth server `s4` to three. About what share of the 10,000 keys move on the ring, and what share would move with `hash(key) % N`? <details><summary>Check your prediction</summary>About 24% on the ring against 75% with modulo. The ring only hands the new server its own arc, while changing N from 3 to 4 reshuffles most keys.</details>

**Trace it.**
1. Each node is placed on the ring 100 times as `node#i` points, which spreads load evenly.
2. `bisect` finds the next point clockwise from the key's hash; that point's node owns the key.
3. `before` and `after` differ only by `s4`, so only keys now closest to `s4`'s points change owner.
4. The modulo line compares `h(k) % 3` with `h(k) % 4`, which differ for most keys.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, hashlib
```
<details><summary>Check the blanks</summary><code>bisect</code></details>

### An idempotent payment handler
The same request key always returns the same result, so a retry after a timeout never charges twice. The database is the source of truth for "have I seen this key?".
```python
# idempotent.py: a sketch of the idempotency-key pattern (storage is a dict here)
import uuid

processed = {}          # in production this is a database table with a UNIQUE key column

def charge(idempotency_key: str, amount_kobo: int):
    if idempotency_key in processed:
        return processed[idempotency_key]            # repeat: return the stored result
    result = {"id": str(uuid.uuid4()), "amount_kobo": amount_kobo, "status": "paid"}
    processed[idempotency_key] = result              # save BEFORE telling the client
    return result

first = charge("order-1001", 500_000)
retry = charge("order-1001", 500_000)                # network retry
assert first == retry                                # same payment, charged once
```

**Predict first.** The retry calls `charge` with the same key. Do `first` and `retry` hold the same payment, and how many times is the card charged? <details><summary>Check your prediction</summary>They are the same dictionary, with the same `id`, and the card is charged once. The second call finds the key in `processed` and returns the stored result.</details>

**Trace it.**
1. The first call finds no key, so it builds a result with a fresh `uuid4` id.
2. It saves the result in `processed` before returning it, so a crash after saving cannot charge twice.
3. The retry sees the key already in `processed` and returns the stored result at once.
4. The `assert` passes because both calls return identical results.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>uuid</code></details>

### Calculate downtime for a number of nines
Turn "99.9%" into minutes so the conversation with the business is concrete.
```python
# nines.py: how much downtime does an availability target allow?
for target in (99.0, 99.9, 99.95, 99.99, 99.999):
    down_year_min = (1 - target / 100) * 365 * 24 * 60
    print(f"{target}% -> {down_year_min / 60:7.2f} h/year, {down_year_min / 12:7.1f} min/month")
```

**Predict first.** Which targets leave less than an hour of downtime a year, and about how many minutes a month does 99.99% allow? <details><summary>Check your prediction</summary>99.99% and 99.999% (0.88 and 0.09 hours a year). 99.99% allows about 4.4 minutes a month; 99.9% already allows about 44.</details>

**Trace it.**
1. `1 - target / 100` is the share of time allowed to be down.
2. Multiplying by `365 * 24 * 60` turns that share into minutes per year.
3. Dividing by 60 gives hours a year; dividing by 12 gives minutes a month.
4. The loop prints five targets, and each extra nine cuts the budget by about ten times.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
down_year_min = (1 - ___ / 100) * 365 * 24 * 60
```
<details><summary>Check the blanks</summary><code>target</code></details>

### Fixed-window limiter with INCR
The simplest limiter. `INCR` is atomic, so two servers can never both read 9 and both write 10.
```python
# fixed_window.py: 10 requests per client per minute, counted in shared Redis
import time
import redis

r = redis.Redis(host="localhost", port=6379, decode_responses=True)
LIMIT = 10

def allow(client_id: str) -> bool:
    key = f"rl:{client_id}:{int(time.time() // 60)}"   # one counter per calendar minute
    count = r.incr(key)                                # atomic add-and-read
    if count == 1:
        r.expire(key, 60)                              # clean up after the window
    return count <= LIMIT
```

**Predict first.** A client sends 12 requests in the same calendar minute. How many are allowed, and what happens to the counter when the next minute starts? <details><summary>Check your prediction</summary>The first 10 are allowed and requests 11 and 12 are refused. The next minute uses a different key, so the count starts again; the old key expires after 60 seconds. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. The key includes `int(time.time() // 60)`, so each calendar minute has its own counter.
2. `r.incr` adds one atomically and returns the new count.
3. When the count is 1, `expire` sets a 60-second life so old counters clean themselves up.
4. `count <= LIMIT` decides: true up to 10, false after that.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>time</code></details>

### Token bucket as a Redis Lua script
Redis runs a Lua script as one uninterrupted step, so refilling, checking and taking a token cannot race. `TIME` comes from Redis itself, so app-server clocks never disagree.
```lua
-- KEYS[1] = bucket key, ARGV[1] = capacity, ARGV[2] = tokens per second
local cap  = tonumber(ARGV[1])
local rate = tonumber(ARGV[2])
local t    = redis.call("TIME")
local now  = t[1] * 1000 + math.floor(t[2] / 1000)       -- milliseconds
local b    = redis.call("HMGET", KEYS[1], "tokens", "ts")
local tokens = tonumber(b[1]) or cap                      -- new clients start with a full bucket
local ts     = tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) / 1000 * rate) -- refill for the time that passed
local allowed = 0
if tokens >= 1 then tokens = tokens - 1; allowed = 1 end  -- spend one token
redis.call("HSET", KEYS[1], "tokens", tokens, "ts", now)
redis.call("PEXPIRE", KEYS[1], math.ceil(cap / rate * 1000))
return allowed
```

**Predict first.** A new client calls the script with capacity 10. How many calls in a row succeed before one is refused, and why does a pause help? <details><summary>Check your prediction</summary>Ten, because a new client starts with a full bucket and each call spends one token. After a pause tokens refill at `rate` per second up to `cap`, so calls succeed again. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. `HMGET` reads the stored `tokens` and timestamp, defaulting to a full bucket and the current time.
2. `math.min(cap, tokens + elapsed * rate)` refills for the time that passed without going over capacity.
3. If at least one token is left it spends one and returns 1; otherwise it returns 0.
4. `HSET` and `PEXPIRE` save the new state and let idle buckets expire.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
local cap  = ___(ARGV[1])
```
<details><summary>Check the blanks</summary><code>tonumber</code></details>

### Call the Lua limiter from Python
Load the script once and call it per request. Put it in the middleware so every route is covered.
```python
# token_bucket.py: capacity 10, refilling 10 tokens per minute
import redis

r = redis.Redis(host="localhost", port=6379, decode_responses=True)
LUA = open("token_bucket.lua").read()          # the script from the previous example
bucket = r.register_script(LUA)

def allow(client_id: str, capacity: int = 10, per_second: float = 10 / 60) -> bool:
    return bucket(keys=[f"tb:{client_id}"], args=[capacity, per_second]) == 1

if __name__ == "__main__":
    results = [allow("demo") for _ in range(15)]
    print(f"{sum(results)} allowed, {results.count(False)} rejected")   # 10 allowed, 5 rejected
```

**Predict first.** With capacity 10 and `10 / 60` tokens per second, how many calls in a row are allowed from a fresh client, and how long until the next one succeeds? <details><summary>Check your prediction</summary>Ten calls are allowed at once. After that, a token is back about every 6 seconds, because 10 tokens per minute is one per 6 seconds. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. `register_script` sends the Lua code to Redis once and returns a callable.
2. `keys=[f"tb:{client_id}"]` gives each client its own bucket.
3. `args=[capacity, per_second]` passes the limits into the Lua script.
4. `== 1` turns the script's 1 or 0 into the `True` or `False` that `allow` returns.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>redis</code></details>

### Run the Savvy Links stack
One command starts the load balancer, two app servers, Postgres and Redis. The app image and code are the project you build in the labs.
```yaml
# compose.yaml: Savvy Links, week 1
services:
  nginx:
    image: nginx:1.27-alpine
    ports: ["8080:80"]
    volumes: ["./nginx.conf:/etc/nginx/nginx.conf:ro"]
    depends_on: [app1, app2]
  app1: &app
    build: ./app
    environment:
      DATABASE_URL: postgresql://savvy:savvy@db:5432/savvy
      REDIS_URL: redis://redis:6379/0
    depends_on: [db, redis]
  app2: *app
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: savvy
      POSTGRES_PASSWORD: savvy     # local lab only; never reuse this anywhere real
      POSTGRES_DB: savvy
    volumes: ["pgdata:/var/lib/postgresql/data"]
  redis:
    image: redis:7-alpine
volumes:
  pgdata:
```

**Predict first.** After `docker compose up`, which service is reachable from your browser, and why can `app1` reach the database as `db` but you cannot reach `db` from outside? <details><summary>Check your prediction</summary>Only `nginx` publishes a port (`8080:80`). Containers on the Compose network resolve each other by service name, so `app1` uses `db:5432`, while `db` publishes no port to the host. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. `nginx` mounts `nginx.conf` read-only and starts after `app1` and `app2`.
2. `app2: *app` reuses the whole `app1` definition, so both app servers are identical.
3. The `db` service keeps its data in the `pgdata` volume, so it survives a container restart.
4. The database password here is for a local lab only.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
depends_on: [app1, ___]
```
<details><summary>Check the blanks</summary><code>app2</code></details>

### Load test with k6
k6 plays thousands of requests against your own stack and reports the percentiles that matter. Run it only against a system you own.
```javascript
// loadtest.js: run with  k6 run loadtest.js
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 50,                      // 50 virtual users at once
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],      // under 1 percent errors
    http_req_duration: ['p(95)<100'],    // 95 percent of redirects under 100 ms
  },
};

export default function () {
  const res = http.get('http://localhost:8080/ab12X', { redirects: 0 });
  check(res, { 'is a redirect': (r) => r.status === 302 });
}
```

**Predict first.** The test fails if more than 1% of requests fail or the 95th percentile is 100 ms or more. If 3% of requests error, does the run pass? <details><summary>Check your prediction</summary>No. `http_req_failed` must stay under 0.01, so 3% breaches the threshold and k6 exits with a failure even if the redirects are fast. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. `options` asks for 50 virtual users for 30 seconds.
2. The two `thresholds` are pass-or-fail rules, not just numbers to read.
3. Each virtual user requests `/ab12X` with `redirects: 0`, so k6 measures the redirect itself.
4. `check` counts a response only if its status is 302.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ from 'k6/http';
```
<details><summary>Check the blanks</summary><code>http</code></details>

### Patterns in code: ports and adapters
```python
from typing import Protocol

class OrderStore(Protocol):                               # the port
    def save(self, order: dict) -> None: ...

class MemoryStore:                                        # adapter 1, used in tests
    def __init__(self): self.rows = []
    def save(self, order): self.rows.append(order)

class LoggingStore:                                       # adapter 2, stands in for a real database
    def save(self, order): print("would write to a database:", order)

def place_order(store: OrderStore, item: str, qty: int):  # core logic knows only the port
    if qty <= 0: raise ValueError("quantity must be positive")
    order = {"item": item, "qty": qty}
    store.save(order)
    return order

mem = MemoryStore()
place_order(mem, "laptop", 2)
place_order(LoggingStore(), "phone", 1)
print("core logic tested without infrastructure:", mem.rows)
```

**Predict first.** Which line prints, and what do `mem.rows` and the logging store show after the two `place_order` calls? <details><summary>Check your prediction</summary>The logging store prints `would write to a database: {'item': 'phone', 'qty': 1}`, then the last line shows `mem.rows` as `[{'item': 'laptop', 'qty': 2}]`. The core logic ran with no database.</details>

**Trace it.**
1. `OrderStore` is the port: anything with a `save(order)` method fits.
2. `MemoryStore` and `LoggingStore` are two adapters for the same port.
3. `place_order` checks the quantity, builds the order and calls `store.save`; it never names a concrete store.
4. Passing a different adapter changes where the order goes without touching `place_order`.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import Protocol
```
<details><summary>Check the blanks</summary><code>typing</code></details>

### Quorums and a saga with compensation
```python
def reads_latest(n, w, r): return r + w > n
for n, w, r in [(3, 2, 2), (3, 1, 1), (5, 3, 3), (5, 2, 3)]:
    print(f"N={n} W={w} R={r}: reads latest write guaranteed = {reads_latest(n, w, r)}")

def run_saga(steps, fail_at=None):
    done = []
    for i, (name, do, undo) in enumerate(steps):
        if i == fail_at:
            print(f"step {name} FAILED, compensating {len(done)} earlier steps")
            for dname, dundo in reversed(done): print("  undo:", dundo)
            return False
        print("do:", do); done.append((name, undo))
    return True

steps = [("reserve", "reserve stock", "release stock"), ("charge", "charge card", "refund card"), ("ship", "create shipment", "cancel shipment")]
print("all steps ok:", run_saga(steps))
print("shipping fails:", run_saga(steps, fail_at=2))
```

**Predict first.** For N=5, W=2, R=3 does a read always see the latest write, and which setting of N=3 is not guaranteed? <details><summary>Check your prediction</summary>No: 2 + 3 is not more than 5, so the read and write sets can miss each other. With N=3, W=1 and R=1 is not guaranteed; W=2, R=2 is.</details>

**Trace it.**
1. `r + w > n` is the rule: the read and write sets must overlap in at least one replica.
2. The loop prints True for (3,2,2) and (5,3,3), False for (3,1,1) and (5,2,3).
3. `run_saga` does each step and remembers its undo action.
4. When a step fails, it undoes earlier steps in reverse order (refund the card, then release the stock) and returns False.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
def reads_latest(n, w, r): ___ r + w > n
```
<details><summary>Check the blanks</summary><code>return</code></details>

### A partitioned log with consumer groups, offsets and a stale-lock fence
```python
import hashlib

class Log:
    def __init__(self, partitions=3):
        self.parts = [[] for _ in range(partitions)]
    def append(self, key, value):
        p = int(hashlib.md5(key.encode()).hexdigest(), 16) % len(self.parts)
        self.parts[p].append((key, value)); return p

log = Log()
for i, key in enumerate(["ada", "tunde", "ada", "chi", "tunde", "ada"]):
    log.append(key, f"event{i}")
print("per-partition contents:", [[v for _, v in p] for p in log.parts])

class Consumer:
    def __init__(self, name, partitions): self.name, self.partitions, self.offsets = name, partitions, {p: 0 for p in partitions}
    def poll(self, log):
        out = []
        for p in self.partitions:
            while self.offsets[p] < len(log.parts[p]):
                out.append(log.parts[p][self.offsets[p]]); self.offsets[p] += 1
        return out
group = [Consumer("c1", [0, 1]), Consumer("c2", [2])]          # one group: each partition has exactly one owner
for c in group: print(c.name, "read", [v for _, v in c.poll(log)])
print("lag after reading:", [len(log.parts[p]) - c.offsets[p] for c in group for p in c.partitions])

class FencedResource:
    def __init__(self): self.highest = 0
    def write(self, token, data):
        if token < self.highest: return f"rejected stale holder (token {token} < {self.highest})"
        self.highest = token; return f"accepted token {token}: {data}"
res = FencedResource()
print(res.write(34, "from client A"))
print(res.write(35, "from client B after A's lease expired"))
print(res.write(34, "late write from paused client A"))
```

**Predict first.** Which partition receives the keys `ada`, and what does consumer `c2` read once the group is balanced? <details><summary>Check your prediction</summary>The same key always lands in one partition: all of `ada`'s events are in the middle partition (event0, event2, event5). `c2` reads only `event3`, the one-event partition.</details>

**Trace it.**
1. `append` hashes the key and takes it modulo the number of partitions, so one key stays in one partition and keeps its order.
2. The printed per-partition contents show events grouped by key hash, not by arrival order.
3. Consumers keep offsets per partition; after reading, the lag is `[0, 0, 0]`.
4. The lock demo rejects token 34 after token 35 was accepted, so a stale holder cannot write.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>hashlib</code></details>

### RPO and RTO, nines and an AI request budget
```python
from math import ceil

def downtime_minutes_per_year(availability): return (1 - availability) * 365 * 24 * 60
for a in (0.99, 0.999, 0.9999):
    print(f"{a:.2%} available -> {downtime_minutes_per_year(a):8.1f} minutes of downtime a year")

strategies = {"backup and restore": (24 * 60, 8 * 60), "pilot light": (15, 60), "warm standby": (5, 15), "active-active": (0, 1)}  # (RPO min, RTO min), invented
need_rpo, need_rto = 15, 30
print("strategies that meet RPO <= 15 min and RTO <= 30 min:",
      [n for n, (rpo, rto) in strategies.items() if rpo <= need_rpo and rto <= need_rto])

# An AI assistant: capacity planning from tokens, with invented numbers.
users, req_per_user_day, in_tok, out_tok = 20000, 6, 1800, 350
reqs_day = users * req_per_user_day
peak_rps = reqs_day / 86400 * 4                                  # peak is about 4 times the average
out_tokens_per_sec_peak = peak_rps * out_tok
gpu_tokens_per_sec = 1500                                         # placeholder throughput for one serving GPU with batching
print(f"requests/day {reqs_day:,}  peak rps {peak_rps:.1f}  peak output tokens/s {out_tokens_per_sec_peak:,.0f}")
print("GPUs needed at peak (placeholder throughput):", ceil(out_tokens_per_sec_peak / gpu_tokens_per_sec))
daily_tokens = reqs_day * (in_tok + out_tok)
print(f"tokens per day {daily_tokens / 1e6:.0f}M, at a placeholder $1 per million tokens: ${daily_tokens / 1e6:.0f}/day")
```

**Predict first.** Which of the four strategies meets an RPO of 15 minutes and an RTO of 30 minutes, and how many minutes of downtime a year does 99.9% allow? <details><summary>Check your prediction</summary>Warm standby and active-active meet both. 99.9% allows 525.6 minutes a year, about 8.8 hours.</details>

**Trace it.**
1. `downtime_minutes_per_year` turns an availability into minutes: `(1 - availability) * 365 * 24 * 60`.
2. The `strategies` table pairs each plan with its RPO and RTO in minutes.
3. The list comprehension keeps a plan only if both numbers are within the targets.
4. The AI example turns users, requests and tokens into requests a day, peak requests a second and output tokens a second. Its numbers are invented.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import ceil
```
<details><summary>Check the blanks</summary><code>math</code></details>

### Where a 300 ms budget goes: percentiles, batching and parallel calls
Mean, p95 and p99 on the same data, 40 one-by-one calls against one batched call, and sequential against parallel. Save it as `sd_latency.py`.
```python
"""A latency budget, percentiles instead of averages, and the cost of sequential round trips."""
import random
random.seed(7)
budget = {"network": 50, "backend": 150, "render": 100}          # milliseconds for the menu page
print("page budget:", sum(budget.values()), "ms")

# 1) averages hide the tail: 98 ordinary requests and 2 very slow ones
samples = [random.gauss(80, 10) for _ in range(98)] + [900, 1200]
def pct(data, p):                                                # nearest-rank percentile
    s = sorted(data)
    return s[min(len(s) - 1, int(p / 100 * len(s)))]
mean = sum(samples) / len(samples)
print(f"mean={mean:.0f} ms  p50={pct(samples, 50):.0f}  p95={pct(samples, 95):.0f}  p99={pct(samples, 99):.0f}")
assert mean < 120 and pct(samples, 99) > 800     # the mean looks fine, p99 shows the pain

# 2) count round trips: 40 calls one after another versus one batched call
RTT, WORK = 3, 1                                  # ms per round trip, ms of server work per dish
sequential = 40 * (RTT + WORK)
batched = RTT + 40 * WORK
print("40 sequential calls:", sequential, "ms   one batched call:", batched, "ms")
assert batched < sequential / 2.5

# 3) independent calls in parallel cost the slowest one, not the sum
calls = [30, 45, 20]
print("one after another:", sum(calls), "ms   in parallel:", max(calls), "ms")
assert max(calls) < sum(calls)
```

**Predict first.** The mean is about 99 ms. Is the page inside its 300 ms budget for the slowest 1% of users, and what does p99 show? <details><summary>Check your prediction</summary>No. The mean looks fine, but p99 is 1,200 ms, four times the budget. Averages hide the slow tail.</details>

**Trace it.**
1. `budget` adds up to 300 ms across network, backend and render.
2. `samples` is 98 normal requests near 80 ms plus two very slow ones.
3. `pct` sorts the data and picks the value at the given percentile; the `assert` checks that the mean is low while p99 is high.
4. Forty sequential calls cost far more than one batched call; two parallel calls cost the slower of the two.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>random</code></details>

### Bulkheads: one slow dependency, shared pool against separate limits
A shared pool lets a slow dependency starve the menu endpoint; separate limits keep the menu fully served. Save it as `sd_bulkhead.py`.
```python
"""One slow dependency, with and without bulkheads. Time is counted in ticks."""
import random

def run(shared, ticks=300, seed=3):
    rnd = random.Random(seed)
    pools = {"all": 10} if shared else {"pay": 4, "menu": 6}      # same 10 workers, split or not
    busy = {k: [] for k in pools}                                  # ticks left for each running request
    served = {"menu": 0, "pay": 0}
    rejected = {"menu": 0, "pay": 0}
    for _ in range(ticks):
        for k in busy:
            busy[k] = [x - 1 for x in busy[k] if x > 1]
        arrivals = ["menu"] * 3 + (["pay"] if rnd.random() < 0.6 else [])
        rnd.shuffle(arrivals)                                      # arrival order within a tick is arbitrary
        for kind in arrivals:
            pool = "all" if shared else kind
            duration = 1 if kind == "menu" else 25                 # the payment provider is slow today
            if len(busy[pool]) < pools[pool]:
                busy[pool].append(duration)
                served[kind] += 1
            else:
                rejected[kind] += 1
    return served, rejected

for name, shared in (("one shared pool", True), ("bulkheads", False)):
    served, rejected = run(shared)
    print(f"{name:16} menu served {served['menu']:4} rejected {rejected['menu']:4} | pay served {served['pay']:3} rejected {rejected['pay']:3}")
s1, r1 = run(True)
s2, r2 = run(False)
assert r1["menu"] > 200 and r2["menu"] == 0       # the slow payments starve the menu only when the pool is shared
assert r2["pay"] > 0                               # payments still suffer, but they are contained
```

**Predict first.** Which setup serves more menu requests when payment is slow, and which serves more payments? <details><summary>Check your prediction</summary>Separate pools serve more menu requests (900 against 488) and no menu request is rejected. The shared pool serves more payments (104 against 48), because with separate pools the payment requests fill their own small pool.</details>

**Trace it.**
1. `run(shared=True)` uses one pool of 10 workers; `shared=False` splits them 4 for payments and 6 for the menu.
2. Each tick, running requests count down and finished ones free a worker.
3. Arrivals are three menu requests and sometimes a payment; a request is rejected when its pool is full.
4. The two printed lines compare served and rejected counts for each kind of request.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>random</code></details>

### A hybrid news feed: push for normal accounts, pull for celebrities
Counts the feed-list writes with the hybrid rule against pure push and builds a reader's merged feed. Save it as `sd_feed.py`.
```python
"""Feed fan-out: push for ordinary accounts, pull for celebrities, merged at read time."""
followers = {"ana": [f"u{i}" for i in range(50)],
             "bola": [f"u{i}" for i in range(10)],
             "star": [f"u{i}" for i in range(2000)]}          # "star" is the celebrity
THRESHOLD = 1000
feeds, celeb_posts, writes = {}, {}, 0                         # pushed lists, pulled posts, counter

def publish(author, post_id, t, hybrid=True):
    global writes
    if hybrid and len(followers[author]) >= THRESHOLD:         # big account: store once, do not fan out
        celeb_posts.setdefault(author, []).append((t, post_id)); writes += 1
        return
    for f in followers[author]:                                # everyone else: push into each follower's list
        feeds.setdefault(f, []).append((t, post_id)); writes += 1

def read_feed(reader, follows_celebrities, limit=10):
    items = list(feeds.get(reader, []))
    for c in follows_celebrities:
        items += celeb_posts.get(c, [])                        # a small read that many users share, so cache it
    return [p for _, p in sorted(items, reverse=True)][:limit]

posts = [("ana", "a1", 1), ("star", "s1", 2), ("bola", "b1", 3), ("star", "s2", 4), ("ana", "a2", 5)]
for a, pid, t in posts:
    publish(a, pid, t)
pure_push = sum(len(followers[a]) for a, _, _ in posts)
print("feed-list writes, hybrid:", writes, " pure push would be:", pure_push)
print("u3 follows ana, bola and star ->", read_feed("u3", ["star"]))
assert writes < pure_push / 20
assert read_feed("u3", ["star"]) == ["a2", "s2", "b1", "s1", "a1"]
assert read_feed("u1500", ["star"]) == ["s2", "s1"]            # reader who only follows the celebrity
```

**Predict first.** How many feed-list writes does the hybrid design do, compared with pure push, and what does `u3` see? <details><summary>Check your prediction</summary>112 writes against 4,110 for pure push. `u3` follows ana, bola and star, so the feed merges pushed posts with star's pulled posts, newest first.</details>

**Trace it.**
1. `followers` holds three authors; `star` has 2,000 followers, over the 1,000 `THRESHOLD`.
2. For ordinary authors `publish` pushes the post id into every follower's list.
3. For `star` it stores the post once in `celeb_posts` and counts one write.
4. `read_feed` merges the pushed list with the celebrity posts the reader follows.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
global ___
```
<details><summary>Check the blanks</summary><code>writes</code></details>

### A chat server with idempotent message ids, sequences and device inboxes
A retried message is accepted once, each chat has its own order and each device acknowledges for itself. Save it as `sd_chat.py`.
```python
"""A chat server: client message ids make retries safe, per-chat sequence numbers give order,
and an inbox keeps each message until the device acknowledges it."""
class ChatServer:
    def __init__(self):
        self.seen = {}      # (chat, msg_id) -> sequence number: remembers messages already accepted
        self.seq = {}       # chat -> last sequence number
        self.inbox = {}     # device -> [(chat, seq, text)] waiting for an acknowledgement

    def send(self, chat, msg_id, text, devices):
        key = (chat, msg_id)
        if key in self.seen:                          # a retry after a timeout: same answer, no duplicate
            return self.seen[key]
        self.seq[chat] = self.seq.get(chat, 0) + 1
        n = self.seen[key] = self.seq[chat]
        for d in devices:
            self.inbox.setdefault(d, []).append((chat, n, text))
        return n

    def sync(self, device, last_seen):                # reconnect: everything after the last sequence number seen
        return [m for m in self.inbox.get(device, []) if m[1] > last_seen.get(m[0], 0)]

    def ack(self, device, chat, n):                   # delivered: the server can forget it
        self.inbox[device] = [m for m in self.inbox.get(device, []) if not (m[0] == chat and m[1] <= n)]

s = ChatServer()
a = s.send("emma-liam", "m1", "hi", ["liam-phone", "liam-laptop"])
b = s.send("emma-liam", "m1", "hi", ["liam-phone", "liam-laptop"])     # the phone retried
c = s.send("emma-liam", "m2", "dinner?", ["liam-phone", "liam-laptop"])
print("sequence numbers:", a, b, c)
assert (a, b, c) == (1, 1, 2) and len(s.inbox["liam-phone"]) == 2
assert [m[1] for m in s.sync("liam-phone", {})] == [1, 2]
assert [m[1] for m in s.sync("liam-phone", {"emma-liam": 1})] == [2]    # he already has message 1
s.ack("liam-phone", "emma-liam", 2)
assert s.inbox["liam-phone"] == [] and len(s.inbox["liam-laptop"]) == 2  # each device has its own inbox
print("phone inbox after ack:", s.inbox["liam-phone"], "| laptop still waiting:", len(s.inbox["liam-laptop"]))
```

**Predict first.** A client retries a message after a timeout with the same `msg_id`. What sequence numbers come back, and what does the laptop inbox hold after the phone acknowledges? <details><summary>Check your prediction</summary>The retry returns the same sequence number as the first send, so there is no duplicate: `1 1 2` for the first message, its retry and the next message. The phone's inbox is empty after the ack, while the laptop still holds 2 messages.</details>

**Trace it.**
1. `seen` maps `(chat, msg_id)` to a sequence number, so a retry returns the stored answer.
2. `seq` adds one per new message in a chat, which gives a stable order.
3. Each message is copied into every device's `inbox` until that device acknowledges it.
4. Acknowledging on one device removes only that device's copy.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
"""A chat server: ___ message ids make retries safe, per-chat sequence numbers give order,
```
<details><summary>Check the blanks</summary><code>client</code></details>

### Adaptive bitrate against a fixed quality on a changing network
The same network trace played by an adaptive player and by one that insists on the top quality. Save it as `sd_abr.py`.
```python
"""Adaptive bit rate: choose the best rung of a ladder that the measured bandwidth can carry."""
LADDER = [(235, "240p"), (750, "360p"), (1750, "480p"), (3000, "720p"), (5800, "1080p")]   # kbit/s per rung
SEGMENT_S = 4                                         # every segment holds 4 seconds of video

def choose(measured_kbps, buffer_s, current=None, safety=0.8):
    if buffer_s < 4:                                  # buffer almost empty: take the cheapest rung
        return LADDER[0]
    fit = [r for r in LADDER if r[0] <= measured_kbps * safety]
    pick = fit[-1] if fit else LADDER[0]
    if current and pick[0] > current[0] and buffer_s < 10:   # climb only while the buffer is healthy
        return current
    return pick

bandwidth = [6000, 6200, 2500, 900, 700, 1500, 4000, 7000]    # measured kbit/s before each segment
buffer_s, cur, played, stalls = 12.0, None, [], 0
for kbps in bandwidth:
    cur = choose(kbps, buffer_s, cur)
    download_s = cur[0] * SEGMENT_S / kbps            # time to fetch one segment at this rung
    buffer_s = buffer_s - download_s + SEGMENT_S      # it plays 4 s while we download
    if buffer_s < 0:
        stalls += 1; buffer_s = 0
    played.append(cur[1])
print(played, "stalls:", stalls)
assert stalls == 0                                    # quality dipped, playback did not stop
assert played[0] == "720p" and "240p" in played       # 80% of 6000 kbit/s only fits 720p; the dip went to 240p
# without adaptation a fixed 1080p stream stalls when bandwidth falls to 900 kbit/s
buf, fixed_stalls = 12.0, 0
for kbps in bandwidth:
    buf = buf - 5800 * SEGMENT_S / kbps + SEGMENT_S
    if buf < 0: fixed_stalls += 1; buf = 0
print("fixed 1080p stalls:", fixed_stalls)
assert fixed_stalls > 0
```

**Predict first.** Which resolution does the player pick when bandwidth falls to 900 kbit/s, and how does a fixed 1080p stream do on the same network? <details><summary>Check your prediction</summary>It drops to 240p, the cheapest rung, and finishes with 0 stalls. Fixed 1080p stalls 4 times.</details>

**Trace it.**
1. `LADDER` lists bitrates from 240p to 1080p.
2. `choose` takes the best rung under 80% of the measured bandwidth.
3. A buffer under 4 seconds forces the lowest rung.
4. The player climbs only while the buffer is above 10 seconds, so it avoids bouncing.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
LADDER = [(235, "240p"), (750, "360p"), (1750, "480p"), (3000, "720p"), (5800, "1080p")]   # kbit/s per ___
```
<details><summary>Check the blanks</summary><code>rung</code></details>

### Geohash cells and nearby search checked against brute force
A real geohash encoder, a search over a cell and its neighbours, and a check that nothing nearby is missed. Save it as `sd_geohash.py`.
```python
"""Geohash cells for "who is near me": look in the cell and its eight neighbours, then measure exactly."""
import math, random
B32 = "0123456789bcdefghjkmnpqrstuvwxyz"

def encode(lat, lon, precision=5):
    lat_r, lon_r = [-90.0, 90.0], [-180.0, 180.0]
    out, bits, ch, even = "", 0, 0, True              # bits alternate: longitude, latitude, longitude...
    while len(out) < precision:
        rng, val = (lon_r, lon) if even else (lat_r, lat)
        mid = (rng[0] + rng[1]) / 2
        if val >= mid: ch, rng[0] = ch * 2 + 1, mid
        else:          ch, rng[1] = ch * 2, mid
        even, bits = not even, bits + 1
        if bits == 5:
            out, bits, ch = out + B32[ch], 0, 0
    return out

def cell_size(p):                                     # degrees of latitude and longitude covered by one cell
    bits = 5 * p
    return 180 / 2 ** (bits // 2), 360 / 2 ** ((bits + 1) // 2)

def around(lat, lon, p):                              # the cell holding the point plus its 8 neighbours
    dlat, dlon = cell_size(p)
    return {encode(lat + i * dlat, lon + j * dlon, p) for i in (-1, 0, 1) for j in (-1, 0, 1)}

def km(a, b):                                         # haversine distance
    (la1, lo1), (la2, lo2) = map(lambda x: tuple(map(math.radians, x)), (a, b))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))

assert encode(57.64911, 10.40744, 11) == "u4pruydqqvj"      # a published reference value
random.seed(5)
couriers = [(9.9 + random.random() * 0.4, 8.7 + random.random() * 0.4) for _ in range(20000)]   # around Jos
index = {}
for i, (la, lo) in enumerate(couriers):
    index.setdefault(encode(la, lo), []).append(i)

me = (10.02, 8.90)
candidates = [i for c in around(*me, 5) for i in index.get(c, [])]
fast = sorted(i for i in candidates if km(me, couriers[i]) <= 1.0)
slow = sorted(i for i in range(len(couriers)) if km(me, couriers[i]) <= 1.0)
print(f"checked {len(candidates)} of {len(couriers)} couriers, found {len(fast)} within 1 km")
assert fast == slow and len(candidates) < len(couriers) / 5
```

**Predict first.** The nearby search scans only some of the 20,000 couriers. How many does it check and how many does it find within 1 km? <details><summary>Check your prediction</summary>It checks 2,209 couriers and finds 33 within 1 km, and the check against brute force confirms the same 33.</details>

**Trace it.**
1. `encode` interleaves longitude and latitude bits and turns every five bits into a base-32 character.
2. Nearby points share a prefix, so a cell holds the couriers in one small area.
3. The search looks in the cell and its eight neighbours, so a courier just across an edge is not missed.
4. It then measures the exact distance for each candidate and keeps those within 1 km.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, random
```
<details><summary>Check the blanks</summary><code>math</code></details>

### File sync with chunk hashes, deduplication and conflict detection
Only changed chunks are uploaded, repeated chunks are stored once and a stale commit is refused. Save it as `sd_filesync.py`.
```python
"""File sync: split into chunks, hash each, upload only what the server lacks, then commit the version."""
import hashlib
CHUNK = 4                                            # bytes, tiny so the example is readable

class Server:
    def __init__(self): self.blobs, self.versions = {}, {}
    def missing(self, hashes): return {h for h in hashes if h not in self.blobs}
    def put(self, h, data):
        assert hashlib.sha256(data).hexdigest() == h, "hash mismatch"     # never trust the client
        self.blobs[h] = data
    def commit(self, name, base, hashes):
        current = self.versions.get(name, (0, []))[0]
        if current != base or self.missing(hashes):  # lost a race, or a chunk never arrived
            return False
        self.versions[name] = (base + 1, hashes)
        return True

def sync(server, name, data, base):
    parts = [data[i:i + CHUNK] for i in range(0, len(data), CHUNK)]
    hashes = [hashlib.sha256(p).hexdigest() for p in parts]
    todo, sent = server.missing(hashes), 0
    for p, h in zip(parts, hashes):
        if h in todo:
            server.put(h, p); todo.discard(h); sent += 1       # a repeated chunk is sent once
    return sent, server.commit(name, base, hashes)

s = Server()
print(sync(s, "notes.txt", b"AAAABBBBCCCCDDDD", 0))             # (4, True): everything is new
print(sync(s, "notes.txt", b"AAAABBBBXXXXDDDD", 1))             # (1, True): only the edited chunk moves
print(sync(s, "copy.txt", b"AAAAAAAAAAAA", 0))                  # (0, True): 'AAAA' was stored already
assert sync(s, "other.txt", b"QQQQQQQQ", 0) == (1, True)        # two equal chunks, one upload
assert s.versions["notes.txt"][0] == 2
r = sync(s, "notes.txt", b"ZZZZ", 1)                              # still based on version 1, but version 2 exists
assert r == (1, False)                                          # chunk stored, commit refused: the client must merge
print("conflict detected:", r)
```

**Predict first.** The last call syncs `notes.txt` again from base version 1, after the server is already on version 2. What does it return, and was the chunk stored? <details><summary>Check your prediction</summary>`(1, False)`: one chunk was uploaded, but the commit is refused because the base is out of date, so the client must merge. The earlier calls returned `(4, True)`, `(1, True)` and `(0, True)`: all new, one edited chunk, and a chunk the server already had.</details>

**Trace it.**
1. The file is split into 4-byte chunks and each chunk is hashed.
2. `missing` tells the client which hashes the server lacks, so only those are uploaded.
3. `put` re-hashes the data and rejects a mismatch, so the server never trusts the client.
4. `commit` succeeds only if `base` equals the server's current version and every chunk is present.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>hashlib</code></details>

### A double-entry ledger with idempotent postings and reconciliation
Balanced postings, a duplicate ignored, an unbalanced posting rejected and a break found against a provider file. Save it as `sd_ledger.py`.
```python
"""A double-entry ledger: every payment is a set of balanced entries, retries are ignored,
and a reconciliation compares our books with the provider's report."""
from collections import defaultdict

class Ledger:
    def __init__(self): self.entries, self.seen = [], set()
    def post(self, txn_id, lines):                   # lines: (account, amount in kobo); debits +, credits -
        if txn_id in self.seen:
            return "duplicate ignored"                # same transaction id, same result
        if sum(a for _, a in lines) != 0:
            raise ValueError(f"{txn_id}: entries do not balance")
        self.seen.add(txn_id)
        self.entries += [(txn_id, acc, amt) for acc, amt in lines]
        return "posted"
    def balances(self):
        b = defaultdict(int)
        for _, acc, amt in self.entries: b[acc] += amt
        return dict(b)

L = Ledger()
sale = [("provider_receivable", 10_000), ("restaurant_payable", -8_000), ("courier_payable", -1_500), ("platform_revenue", -500)]
print(L.post("pay-1", sale))
print(L.post("pay-1", sale))                          # a retried message: nothing changes
print(L.post("pay-2", [("provider_receivable", 5_000), ("restaurant_payable", -4_000), ("courier_payable", -750), ("platform_revenue", -250)]))
try:
    L.post("pay-3", [("provider_receivable", 3_000), ("platform_revenue", -2_500)])
except ValueError as e:
    print("rejected:", e)
bal = L.balances()
assert sum(bal.values()) == 0                         # the books always sum to zero
assert bal["provider_receivable"] == 15_000 and bal["platform_revenue"] == -750

provider_report = {"pay-1": 10_000}                    # what the card processor says it settled
ours = {t: sum(a for tid, acc, a in L.entries if tid == t and acc == "provider_receivable") for t in L.seen}
breaks = {t: (ours[t], provider_report.get(t)) for t in ours if ours[t] != provider_report.get(t)}
print("reconciliation breaks:", breaks)
assert breaks == {"pay-2": (5_000, None)}              # pay-2 is in our books but not yet settled by the provider
```

**Predict first.** Which postings succeed, which is ignored, and what does the reconciliation report as a break? <details><summary>Check your prediction</summary>The first posts, the repeat of the same id is ignored as a duplicate, the next posts, and `pay-3` is rejected because its entries do not sum to zero. The break is `pay-2`, which our books have (5,000) but the provider's report does not.</details>

**Trace it.**
1. `post` ignores a transaction id it has seen, so a retry is safe.
2. It rejects any set of lines whose amounts do not add to zero.
3. Balanced entries are stored under the transaction id.
4. Reconciliation compares our totals with the provider's report and lists differences.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
"""A double-entry ledger: every ___ is a set of balanced entries, retries are ignored,
```
<details><summary>Check the blanks</summary><code>payment</code></details>

### An inverted index and a prefix trie for search and typeahead
Find documents by word and suggest completions from a prefix, with no libraries. Save it as `sd_search.py`.
```python
"""Search and typeahead: an inverted index finds documents, a prefix trie suggests completions."""
import re
from collections import defaultdict
docs = {1: "spicy noodle soup", 2: "noodle salad with peanuts", 3: "jollof rice and chicken", 4: "spicy rice bowl"}
words = lambda text: re.findall(r"[a-z]+", text.lower())
index = defaultdict(set)                              # word -> ids of the documents that contain it
for d, text in docs.items():
    for w in words(text):
        index[w].add(d)

def search(query):                                    # every query word must appear: intersect the posting lists
    sets = [index.get(w, set()) for w in words(query)]
    return sorted(set.intersection(*sets)) if sets else []

assert search("spicy noodle") == [1] and search("rice") == [3, 4] and search("pizza") == []

class Trie:
    def __init__(self): self.kids, self.count = {}, 0
    def add(self, phrase, n=1):
        node = self
        for ch in phrase:
            node = node.kids.setdefault(ch, Trie())
        node.count += n
    def suggest(self, prefix, k=3):
        node = self
        for ch in prefix:
            node = node.kids.get(ch)
            if node is None:
                return []
        found = []
        def walk(n, acc):
            if n.count: found.append((-n.count, prefix + acc))
            for ch, kid in n.kids.items(): walk(kid, acc + ch)
        walk(node, "")
        return [p for _, p in sorted(found)[:k]]       # the most searched completions first

t = Trie()
for phrase, n in [("spicy noodles", 90), ("spicy noodle soup", 40), ("spinach", 25), ("sushi", 60)]:
    t.add(phrase, n)
print(search("noodle"), t.suggest("sp"))
assert t.suggest("sp") == ["spicy noodles", "spicy noodle soup", "spinach"] and t.suggest("z") == []
```

**Predict first.** What do `search("noodle")` and `t.suggest("sp")` print, and why is `sushi` missing from the suggestions? <details><summary>Check your prediction</summary>`[1, 2]` and `['spicy noodles', 'spicy noodle soup', 'spinach']`, most searched first (90, 40, 25). `sushi` does not start with `sp`, so the trie never reaches it.</details>

**Trace it.**
1. `words` lowercases text and splits it into words.
2. The inverted index maps each word to the set of documents containing it, and `search` intersects those sets.
3. `add` walks the trie one character at a time and stores each phrase's search count at its end.
4. `suggest` walks to the prefix, collects every phrase below it and returns the highest counts first.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import defaultdict
```
<details><summary>Check the blanks</summary><code>collections</code></details>

### Polling, long polling and push: count the requests
See how many requests each delivery style spends for the same five messages in one minute. Save it as `sd_realtime.py`.
```python
"""Real-time delivery: how many requests do polling, long polling and push need for the same chat?"""
events = [4, 11, 12, 37, 51]          # seconds (in a 60-second window) at which a new message arrives
WINDOW = 60

def short_polling(every):
    """Ask 'anything new?' on a timer. Each ask is a request, answered at once, usually 'no'."""
    asks = list(range(every, WINDOW + 1, every))
    delays = []
    for e in events:
        next_ask = next(a for a in asks if a >= e)
        delays.append(next_ask - e)            # the message waits until the next ask
    return len(asks), max(delays)

def long_polling():
    """Ask once and the server holds the request open until a message exists, then the client asks again."""
    requests = len(events) + 1                 # one held request per message, plus the one still waiting at the end
    return requests, 0

def push():
    """WebSocket or SSE: one connection stays open and the server writes when something happens."""
    return 1, 0

for name, (reqs, worst) in [("polling every 5s", short_polling(5)), ("polling every 1s", short_polling(1)),
                            ("long polling", long_polling()), ("push (SSE/WebSocket)", push())]:
    print(f"{name:22} requests={reqs:3}  worst delay={worst}s")
assert short_polling(5) == (12, 4) and short_polling(1) == (60, 0) and long_polling() == (6, 0)
```

**Predict first.** How many requests does polling every 5 seconds use, and what is the longest a message waits? <details><summary>Check your prediction</summary>12 requests (one every 5 seconds for 60 seconds) and a worst wait of 4 seconds, for the message that arrived one second after an ask. Push uses 1 connection and no wait. Run it to confirm.</details>

**Trace it.**
1. `short_polling(5)` makes an ask at 5, 10, 15 and so on, 12 in all.
2. Each message waits until the first ask after it; the largest gap is 4 seconds.
3. `long_polling` needs one held request per message plus one still waiting, 6 here, with no delay.
4. `push` opens one connection and the server writes when events happen.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
asks = list(range(every, ___ + 1, every))
```
<details><summary>Check the blanks</summary><code>WINDOW</code></details>

### A read replica that lags, and read-your-writes
A replica applies each change two ticks late. Watch a stale read, then fix it for the user who just wrote. Save it as `sd_replica.py`.
```python
"""A read replica trails the primary. Show a stale read, then fix it with read-your-writes."""
class Primary:
    def __init__(self): self.data, self.log = {}, []
    def write(self, k, v, t): self.data[k] = v; self.log.append((t, k, v))

class Replica:
    LAG = 2                                     # the replica applies a change 2 ticks after the primary
    def __init__(self, primary): self.p, self.data = primary, {}
    def read(self, k, now):
        for t, key, v in self.p.log:            # apply only the changes that are old enough
            if t + self.LAG <= now: self.data[key] = v
        return self.data.get(k)

p = Primary(); r = Replica(p)
p.write("name", "Ada", t=0)
assert r.read("name", now=2) == "Ada"            # old enough: replicated
p.write("name", "Ada Lovelace", t=10)            # the user edits their profile at tick 10

print("plain replica read at 11:", r.read("name", now=11))

def read_my_writes(user_last_write, k, now):
    """Route the read to the primary for a few ticks after this user's own write."""
    if now - user_last_write < Replica.LAG + 1:
        return p.data.get(k)
    return r.read(k, now)

print("with read-your-writes at 11:", read_my_writes(10, "name", 11))
print("replica read at 13:", r.read("name", now=13))
assert r.read("name", now=11) == "Ada" and read_my_writes(10, "name", 11) == "Ada Lovelace" and r.read("name", now=13) == "Ada Lovelace"
```

**Predict first.** At tick 11 the user edited their name at tick 10. What does a plain replica read return, and what does the read-your-writes read return? <details><summary>Check your prediction</summary>The plain replica returns `Ada`, the old name, because its lag is 2 ticks and the change is only 1 tick old. The read-your-writes read returns `Ada Lovelace` from the primary. At tick 13 the replica has caught up. Run it to confirm.</details>

**Trace it.**
1. The primary logs every write with its time.
2. `Replica.read` applies only changes that are at least `LAG` ticks old, so the tick-10 edit is not visible at tick 11.
3. `read_my_writes` sends reads to the primary for a few ticks after the user's own write.
4. After tick 12 the replica has applied the change and plain reads agree again.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if t + self.___ <= now:
```
<details><summary>Check the blanks</summary><code>LAG</code></details>

### One profile page in three API styles
Compare round trips and bytes for REST, a GraphQL-style field selection and a packed binary message. A teaching model: no real servers or libraries. Save it as `sd_api_styles.py`.
```python
"""One profile page, three API styles: round trips and bytes (a teaching model, not real servers)."""
import json, struct
USER = {"id": 7, "name": "Ada", "email": "ada@example.com", "bio": "x" * 200, "plan": "pro", "created": "2024-01-02"}
POSTS = [{"id": i, "title": f"Post {i}", "body": "y" * 300, "likes": i} for i in range(1, 4)]
FOLLOWERS = [{"id": 100 + i, "name": f"User{i}", "email": f"u{i}@example.com", "bio": "z" * 150} for i in range(1, 6)]

# REST: three resources, three round trips, each returns the full object.
rest_calls = [USER, POSTS, FOLLOWERS]
rest_bytes = sum(len(json.dumps(x)) for x in rest_calls)

# GraphQL style: one request names only the fields the page shows.
def select(obj, fields):
    if isinstance(obj, list): return [select(o, fields) for o in obj]
    return {f: obj[f] for f in fields}
page = {"user": select(USER, ["name"]), "posts": select(POSTS, ["title"]), "followers": select(FOLLOWERS, ["name"])}
gql_bytes = len(json.dumps(page))

# gRPC style: a fixed binary layout both sides agreed on (id, likes), no field names on the wire.
packed = b"".join(struct.pack("<ii", p["id"], p["likes"]) for p in POSTS)
json_posts = len(json.dumps([{"id": p["id"], "likes": p["likes"]} for p in POSTS]))

print(f"REST    : {len(rest_calls)} round trips, {rest_bytes} bytes")
print(f"GraphQL : 1 round trip,  {gql_bytes} bytes")
print(f"posts as JSON {json_posts} bytes, as packed binary {len(packed)} bytes")
assert len(rest_calls) == 3 and gql_bytes < rest_bytes // 10 and len(packed) < json_posts
```

**Predict first.** How many round trips does the REST version need, and roughly how much smaller is the GraphQL-style response? <details><summary>Check your prediction</summary>REST needs 3 round trips and about 2,455 bytes; the field-selecting response is 1 round trip and about 209 bytes, roughly a tenth. The packed binary posts take 24 bytes against 69 as JSON. Run it to confirm.</details>

**Trace it.**
1. REST returns three full objects (user, posts, followers), one per call.
2. `select` keeps only the fields the page shows, so one request carries just names and titles.
3. `struct.pack("<ii", ...)` writes two integers as 8 bytes with no field names, as a gRPC message does in spirit.
4. The asserts check three round trips, a much smaller selected response and a smaller binary form.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
page = {"user": select(USER, ["___"])}
```
<details><summary>Check the blanks</summary><code>name</code></details>

### Offset and keyset paging while new posts arrive
Page through ten posts, add two new ones between page one and page two, and compare the two styles. Save it as `keyset_paging.py`.
```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("create table posts (id integer primary key, body text)")
db.executemany("insert into posts (body) values (?)", [(f"post {i}",) for i in range(1, 11)])


def offset_page(limit, offset):
    return [r[0] for r in db.execute("select id from posts order by id desc limit ? offset ?", (limit, offset))]


def keyset_page(limit, before=None):
    if before is None:
        rows = db.execute("select id from posts order by id desc limit ?", (limit,))
    else:
        rows = db.execute("select id from posts where id < ? order by id desc limit ?", (before, limit))
    return [r[0] for r in rows]


# the reader loads page 1 of each style
p1_off = offset_page(4, 0)
p1_key = keyset_page(4)
print("page 1:", p1_off)

# two new posts arrive while the reader is looking
db.executemany("insert into posts (body) values (?)", [("new a",), ("new b",)])

p2_off = offset_page(4, 4)
p2_key = keyset_page(4, before=p1_key[-1])
print("offset page 2:", p2_off, "repeats:", sorted(set(p1_off) & set(p2_off)))
print("keyset page 2:", p2_key, "repeats:", sorted(set(p1_key) & set(p2_key)))

assert p1_off == [10, 9, 8, 7]
assert p2_off == [8, 7, 6, 5] and set(p1_off) & set(p2_off) == {8, 7}
assert p2_key == [6, 5, 4, 3] and not set(p1_key) & set(p2_key)

plan = " ".join(r[3] for r in db.execute("explain query plan select id from posts where id < 5 order by id desc limit 4"))
print("keyset plan:", plan)
assert "SEARCH" in plan
```

**Predict first.** After two new posts arrive, which paging style repeats items on page two, and which ids come back from the keyset page? <details><summary>Check your prediction</summary>Offset paging repeats ids 8 and 7 on page two (it returns 8, 7, 6, 5). Keyset paging returns 6, 5, 4, 3 with no repeats. The query plan for the keyset query is a SEARCH on the primary key, not a scan. Run it to confirm.</details>

**Trace it.**
1. Page one returns ids 10, 9, 8, 7 for both styles.
2. Two new posts get ids 11 and 12, pushing every old post two places down the offset list.
3. `offset 4` therefore starts at id 8 and repeats 8 and 7.
4. Keyset asks for `id < 7`, which ignores the new rows and gives 6, 5, 4, 3, using the primary-key index.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
select id from posts where id < ? order by id ___ limit ?
```
<details><summary>Check the blanks</summary><code>desc</code></details>

### A picture in the table, or only its key?
```python
import sqlite3, os
photo = os.urandom(500_000)                        # half a megabyte
def size(rows, store_photo):
    name = "with.db" if store_photo else "keys.db"
    if os.path.exists(name): os.remove(name)
    db = sqlite3.connect(name); db.execute("create table users (id integer, photo)")
    for i in range(rows):
        db.execute("insert into users values (?, ?)", (i, photo if store_photo else f"photos/{i}.jpg"))
    db.commit(); db.close(); n = os.path.getsize(name); os.remove(name); return n
a, b = size(20, True), size(20, False)
print("photos in the table: %.1f MB" % (a / 1e6))
print("only the key:        %.3f MB" % (b / 1e6))
print("times bigger:", round(a / b))
```
Output from a real run:
```text
photos in the table: 10.0 MB
only the key:        0.008 MB
times bigger: 1223
```

**Predict first.** Twenty users. Is the table with photos ten times bigger, or a thousand times? <details><summary>Check your prediction</summary>More than a thousand times, and every backup has to carry it.</details>

**Trace it.**
1. Each photo is half a megabyte of random bytes.
2. The first table holds the bytes themselves.
3. The second holds a short text that says where the photo is.
4. The difference is what every backup, copy and restore has to move.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
db.execute("insert into users values (?, ?)", (i, photo if ___ else f"photos/{i}.___"))
```
<details><summary>Check the blanks</summary><code>store_photo</code>, <code>jpg</code></details>

### The lost update, and the one-statement cure
```python
import sqlite3
def shop():
    db = sqlite3.connect(":memory:"); db.execute("create table t (id integer, n integer)")
    db.execute("insert into t values (7, 1)"); return db
db = shop(); sold = 0
ada  = db.execute("select n from t where id = 7").fetchone()[0]     # both read first
musa = db.execute("select n from t where id = 7").fetchone()[0]
for seen in (ada, musa):
    if seen > 0:
        db.execute("update t set n = ? where id = 7", (seen - 1,)); sold += 1
print("read, then write: sold", sold, "of 1")
db = shop(); sold = 0
for buyer in ("ada", "musa"):
    done = db.execute("update t set n = n - 1 where id = 7 and n > 0").rowcount
    sold += done; print(buyer, "gets it" if done else "is told: sold out")
print("one statement:    sold", sold, "of 1")
```
Output from a real run:
```text
read, then write: sold 2 of 1
ada gets it
musa is told: sold out
one statement:    sold 1 of 1
```

**Predict first.** There is one ticket. How many are sold in the first version? <details><summary>Check your prediction</summary>Two. Both buyers read the number before either of them changed it.</details>

**Trace it.**
1. Both buyers read 1 before anyone writes.
2. Each writes what they worked out from an old number.
3. The second version checks and changes in one step.
4. rowcount says if the change happened, so the loser gets an honest answer.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
done = db.execute("update t set n = n - 1 where id = 7 and n ___ 0").___
```
<details><summary>Check the blanks</summary><code>&gt;</code>, <code>rowcount</code></details>

### The outbox survives a crash
```python
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("create table orders (id integer)"); db.execute("create table outbox (id integer, msg text, sent integer)")
queue = []
def order_unsafe(i, crash):
    db.execute("insert into orders values (?)", (i,)); db.commit()
    if crash: return "crashed"
    queue.append(f"order {i}")
def order_outbox(i, crash):
    with db:                                    # both rows, or neither
        db.execute("insert into orders values (?)", (i,))
        db.execute("insert into outbox values (?, ?, 0)", (i, f"order {i}"))
    if crash: return "crashed"
def worker():
    for i, msg in db.execute("select id, msg from outbox where sent = 0").fetchall():
        queue.append(msg); db.execute("update outbox set sent = 1 where id = ?", (i,))
order_unsafe(1, crash=True); order_outbox(2, crash=True)
print("after both crashes, queue:", queue)
worker(); print("after the worker runs: ", queue)
print("orders saved:", [r[0] for r in db.execute("select id from orders")])
```
Output from a real run:
```text
after both crashes, queue: []
after the worker runs:  ['order 2']
orders saved: [1, 2]
```

**Predict first.** Both orders crash right after saving. Which one does the warehouse still hear about? <details><summary>Check your prediction</summary>Order 2. Its message was saved together with the order, so the worker finds it later.</details>

**Trace it.**
1. The first version saves, and then dies before it can tell anyone.
2. The second saves the order and the message in one transaction.
3. The worker looks for messages not sent yet.
4. Order 1 is in the database and lost to everyone else.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
db.execute("insert into ___ values (?, ?, 0)", (i, f"order {i}"))
```
<details><summary>Check the blanks</summary><code>outbox</code></details>

## Try it
### Lab 1: Estimate before you build
Goal: produce the numbers that justify a design.
1. Save the estimate script as `estimate.py`.
2. Change the inputs to your own case: Savvy Devices creates 10 million links a day, 50 reads per write, 500 bytes per row, 5 years.
3. Note the write rate, the read rate, the row count and the storage, and decide whether one database machine is enough.

**Verify:** `python3 estimate.py` prints the five numbers. For the 10 million a day case you should get roughly 116 writes per second, 5,800 reads per second and about 9 TB of storage over five years. Write one sentence on what that tells you.

### Lab 2: Short codes you can trust
Goal: a tested base62 encoder.
1. Save the base62 example as `base62.py`.
2. Add asserts for 0, 61, 62 and 125.
3. Prove codes do not collide: encode the numbers 0 to 99,999 and check you get 100,000 different strings.

**Verify:** `python3 base62.py` runs with no error. Then run `python3 -c "from base62 import encode; print(len({encode(i) for i in range(100000)}))"` and see `100000`.

### Lab 3: Count in one place
Goal: show that a shared counter limits across processes, and a local one does not.
1. Start Redis: `docker run -d --rm --name lab-redis -p 6379:6379 redis:7-alpine`.
2. Install the client: `pip install redis` (use a virtual environment).
3. Run the token bucket example from two terminals at the same moment.

**Verify:** the two terminals together are allowed 10 requests, not 20. Then `docker stop lab-redis` and describe in one sentence what your limiter should do when Redis is down (fail open or closed) and why.

### Lab 4: Watch a cache work
Goal: measure the effect of a cache with numbers.
1. Run the cache-aside example against a slow fake database (add `time.sleep(0.02)` inside `db_lookup`).
2. Request 1,000 lookups for a small set of 20 codes.
3. Read the hit ratio with the `redis-cli` example.

**Verify:** the hit ratio is above 90 percent and the total time is far less than 1,000 times 20 ms. Write down the before and after times.

### Lab 5: Savvy Links, week 1
Goal: a working link shortener you can show someone.
1. Create a repository with a small FastAPI or Flask app that implements `POST /api/links` and `GET /{code}` using the base62 counter and PostgreSQL.
2. Add the Nginx and Compose files, the rate limiter and the Redis cache.
3. Write a README with an architecture diagram, setup steps and the design decisions.
4. Run the k6 test and record p50 and p95 latency in the README.

**Verify:** `docker compose up -d` brings up the stack; the curl example returns a 302; the sixteenth rapid creation call returns 429; and your README has measured numbers plus a short "what breaks at 100 times the load" section.

### Lab 6: Hedge a slow read
Goal: see why the tail, not the mean, hurts.
1. Open `sd_latency.py` and change the slow-request chance from 1% to 5%.
2. Predict how p99 and the 40-call page change, then run it.

**Verify:** p99 rises sharply while the mean barely moves, and you can say why a page that fans out to many services feels the tail.

### Lab 7: Give a cascading failure a wall
Goal: stop one slow dependency from taking the rest.
1. In `sd_bulkhead.py` make the slow dependency twice as slow.
2. Change the bulkhead sizes and find the split where the menu is still never rejected.

**Verify:** you can explain what the slow dependency's own users pay for keeping everything else healthy.

### Lab 8: Design a chat or feed on one page
Goal: practise the whole method, not just the parts.
1. Pick the feed or chat design and write QPS, storage and the read to write ratio first.
2. Draw the boxes, then spend most of your time on the one hardest problem (fan-out for a feed, ordering and multi-device delivery for chat).

**Verify:** a friend can name the hardest problem and your chosen trade-off without looking at your diagram.

## Common mistakes
- **Skipping the numbers** — you design for the wrong scale in both directions → write the QPS, storage and read to write ratio first, even if rough.
- **Averages hide pain** — the mean latency looks fine while 1 in 100 users waits seconds → report p95 and p99 percentiles.
- **State inside the app server** — a counter or session in process memory breaks the moment you add a second server → move shared state to Redis or the database.
- **Read-then-write counters** — two servers read 9 and both write 10 → use atomic operations (`INCR`) or a Lua script.
- **Caching write-heavy data** — constant invalidation means a cache that mostly misses → cache read-heavy, slow-changing data and measure the hit ratio.
- **No TTL or jitter on hot keys** — they all expire at once and the database takes the herd → add TTLs with random jitter and rebuild a hot key from one request.
- **Reading your own write from a lagging replica** — a user saves, reloads and sees old data → read recent writes from the primary.
- **Sharding too early** — it adds cross-shard queries and resharding pain → scale up and add replicas and caches first; one tuned Postgres goes a long way.
- **Retries without idempotency** — a timeout triggers a retry and a customer is charged twice → require an idempotency key on every write that moves money or state.
- **301 on links you want to count** — browsers cache the permanent redirect and later clicks never reach you → use 302 for tracked or changeable links.
- **Per-IP limits only** — many Nigerian mobile users share one carrier IP, so you block a whole area → prefer API keys or user IDs, with IP as a loose outer limit.
- **Never deciding what happens when the limiter or cache fails** — the failure mode decides itself at 2 a.m. → choose fail open or fail closed per endpoint and write it down.
- **Drawing boxes with no deep dive** — the diagram looks complete while the hard part is untouched → always solve the one or two hardest problems properly.

- **Judging latency by the mean** - a 1,200 ms tail hides behind a 99 ms average → track p95 and p99 and set the budget on them.
- **One shared worker pool for every dependency** - one slow call drags every endpoint → bulkhead each dependency and shed optional work first.
- **Pure push for a feed with celebrities** - one post becomes millions of writes → use hybrid push and pull.
- **Ordering chat by phone timestamps** - clocks disagree and messages swap places → use a server-assigned per-chat sequence.
- **Editing balances in place** - history is lost and audits fail → append entries and fix with reversals.

## Security notes
- **Rate limit authentication endpoints hardest** — login, password reset and OTP calls are brute-force targets; use per-account limits, not only per-IP, and fail closed.
- **Never trust the client for limits or identity** — a limiter in the browser or app is a suggestion, so enforce on the server.
- **Validate redirect targets** — an open redirect or a shortener that accepts any scheme (`javascript:`, `file:`) helps phishing; allow only `http` and `https` and consider a blocklist.
- **Do not put secrets in cache keys or logs** — keys and logs are widely readable; keep tokens out of them.
- **Protect Redis and databases** — never expose them to the internet; bind to private networks, require authentication and keep them off public ports.
- **Idempotency keys must be unguessable and scoped** — scope each key to the user so one customer cannot replay another's request.
- **Plan for abuse in the design** — anyone can create millions of short links to hide spam, so limit creation and add reporting and takedown.
- **Load test only your own systems** — pointing k6 at a service you do not own can be an attack; use a copy you control.
- **Defend with layers** — a rate limiter stops abusive clients, but a real distributed attack must be absorbed upstream by your cloud provider or a CDN.

- **Verify chunk hashes on the server** - a client that lies about a hash can poison a shared, deduplicated store; recompute every hash on upload.
- **Scope deduplication carefully** - cross-user dedup can reveal that someone else holds a file; prefer per-account scope for private data.
- **Reconcile money, then alert on breaks** - an unexplained difference between the ledger and the provider can be fraud or a bug; investigate every break.

## Interview questions
**Q:** What are the seven steps you follow in a system design interview?
**A:** Clarify requirements, estimate the load, define the API, design the data model, draw the high-level design, deep dive into the hard parts and discuss trade-offs and bottlenecks.

**Q:** Why do you estimate before drawing boxes?
**A:** The numbers decide the design family. Ten requests per second needs one server, while a hundred thousand needs caches, replicas and probably sharding.

**Q:** What is the difference between latency and throughput?
**A:** Latency is how long one request takes. Throughput is how many requests finish per second. A system can have good throughput and bad tail latency.

**Q:** Vertical versus horizontal scaling?
**A:** Vertical means a bigger machine, which is simple but capped and a single point of failure. Horizontal means more machines behind a load balancer, which needs stateless servers.

**Q:** What does a load balancer do besides spreading traffic?
**A:** It runs health checks and removes dead servers from rotation. An L7 balancer can also route by path or header and terminate TLS.

**Q:** Explain cache-aside.
**A:** The app reads the cache first. On a miss it reads the database, writes the value to the cache with a TTL and returns it.

**Q:** What is a thundering herd and how do you reduce it?
**A:** When a hot key expires and many requests hit the database at once. Add TTL jitter, rebuild from one request using a lock, or refresh before expiry.

**Q:** When would you choose SQL over NoSQL?
**A:** When you need joins, transactions and a strict schema, such as for payments and relationships. Choose by access pattern, not fashion.

**Q:** What is replication lag and what problem does it cause?
**A:** Replicas copy the primary asynchronously, so they can be behind. A user may not see their own just-saved change if the read goes to a lagging replica.

**Q:** Why is `hash(key) mod N` a poor sharding scheme?
**A:** When N changes, most keys map to a different shard and must move. Consistent hashing moves only about 1 divided by N of the keys.

**Q:** What does idempotent mean and why does it matter?
**A:** Repeating the operation has the same effect as doing it once. Clients and queues retry, so writes like payments must tolerate repeats.

**Q:** State the CAP trade-off in plain words.
**A:** During a network partition you must choose between returning the latest data or an error (consistency) and always returning something possibly stale (availability).

**Q:** How would you generate unique short codes without collisions at scale?
**A:** Use a unique integer from a counter or ID service and encode it in base62. Hand out ID ranges to app servers so no database call is needed per code.

**Q:** Why 302 instead of 301 for a URL shortener?
**A:** A 301 is cached by browsers, so repeat clicks bypass you and cannot be counted or changed. A 302 sends every click through your service.

**Q:** Fixed window versus token bucket?
**A:** Fixed windows are tiny and simple but allow a double burst at the boundary. A token bucket allows a controlled burst and a steady long-run rate.

**Q:** Where does the rate limiter's counter live and why?
**A:** In shared storage such as Redis, so every app server sees the same count. Per-server counters multiply the limit by the number of servers.

**Q:** Your Redis rate limiter goes down. What do you do?
**A:** Decide per endpoint. Link creation fails open to stay available, while login and payments usually fail closed to stay protected.

**Q:** A promo link gets half your traffic. What helps?
**A:** A cache in front of the database absorbs the hot key. Also check the cache TTL, add replicas and make sure the load balancer is not the limit.

**Q:** What are the "nines" of availability?
**A:** The percentage of time the system is up. 99.9% allows about 8.8 hours of downtime a year and 99.99% about 53 minutes, and each extra nine costs far more.

**Q:** How do you present trade-offs at the end of a design?
**A:** Say what breaks first at ten times the load, what you chose not to build, and what you would measure to know when to change course.

**Q:** When would you choose microservices over a monolith?
**A:** When separate teams need to deploy and scale parts independently, the boundaries are well understood and the organisation can afford the operations cost (tracing, versioned APIs, partial-failure handling). Otherwise I start with a modular monolith and split along seams that prove real.

**Q:** Explain the CAP theorem in practical terms.
**A:** When a network partition happens, a system must either refuse some requests to stay consistent or answer possibly stale data to stay available. Partitions are a fact, so I choose per data type: strong consistency for balances and bookings, eventual consistency for feeds and counters. PACELC adds the latency versus consistency trade-off when there is no partition.

**Q:** How do quorums guarantee that a read sees the latest write?
**A:** With N replicas, a write acknowledged by W and a read from R always overlap on at least one replica when R plus W is greater than N, so the read includes the latest acknowledged write.

**Q:** Why are distributed locks tricky, and how do fencing tokens help?
**A:** A client can pause or be partitioned after its lease expires and still believe it holds the lock. Each grant carries an increasing token and the protected resource rejects writes with an older token, so a stale holder cannot corrupt data.

**Q:** How do you handle a workflow across services without a global transaction?
**A:** A saga: a sequence of local transactions, each with a compensating action (release stock, refund payment) that runs in reverse if a later step fails. Steps and compensations must be idempotent, and the outbox pattern keeps state and events consistent.

**Q:** Compare Kafka and RabbitMQ.
**A:** Kafka is a partitioned, replicated log with consumer offsets and replay, suited to event streams and high throughput, with ordering per partition. RabbitMQ is a broker with exchanges, routing, acknowledgements and dead-letter queues, suited to task queues and flexible routing. Both usually deliver at least once, so consumers must be idempotent.

**Q:** What are RPO and RTO and how do they choose a DR strategy?
**A:** RPO is how much data loss in time you accept and RTO is how long you can be down. Tight targets push towards warm standby or active-active at higher cost, loose ones allow backup and restore. I set them with the business, price the options and rehearse restores.

**Q:** How would you design the backend for an AI assistant product?
**A:** I estimate requests and tokens per request, then lay out a gateway with authentication and rate limits, a retrieval layer, a serving tier with timeouts, fallbacks and streaming, an agent loop with permissions and approvals, queues for slow work, storage, and evaluation and monitoring for quality, cost and latency. I state the trade-offs and measure them.

**Q:** Why do you design from p99 rather than the average?
**A:** The average is dominated by fast requests, so it stays calm while a few users wait seconds. A page that calls many services is slow whenever any one call is slow, so the tail of each call becomes the typical page. You set the budget on percentiles and attack the tail with batching, parallelism, timeouts and hedged reads.

**Q:** A feed works for ordinary users but one celebrity's posts take minutes to appear. What is happening and how do you fix it?
**A:** Push fan-out writes one list entry per follower, so a post from an account with millions of followers becomes millions of writes queued behind each other. Use a hybrid: keep push for normal accounts, skip the push for very large ones and merge their recent posts into the reader's feed at read time.

**Q:** How does a chat system avoid duplicate and out-of-order messages?
**A:** The client generates a message id and the server stores accepted ids, so a retry returns the first result. The server assigns an increasing sequence number per chat, which clients sort by, instead of trusting device clocks. Each device acknowledges from its own inbox, so one device's ack never hides a message from another.

**Q:** How does a payments ledger stay correct when requests are retried?
**A:** Every posting balances to zero and carries an idempotency key, so a retry is recognised and ignored. Entries are append-only, mistakes are reversed with new entries, and a reconciliation job compares the ledger with the provider's settlement file and reports any breaks.

## Quiz
### Your service gets 1 million requests per day. About how many requests per second is that on average?
- [ ] About 1,000
- [x] About 12
- [ ] About 100
- [ ] About 86,400
> 1,000,000 divided by 86,400 seconds is roughly 12 per second, though peaks may be several times higher.

### Why must app servers be stateless before you add a load balancer?
- [ ] Stateless servers use less memory
- [ ] Load balancers refuse stateful servers
- [x] Any server must be able to handle any request, so shared state lives elsewhere
- [ ] It makes TLS faster
> If state lives in one server's memory, a request sent to a different server cannot find it.

### In cache-aside, what happens on a cache miss?
- [ ] The request fails
- [x] The app reads the database, stores the result in the cache and returns it
- [ ] The cache calls the database by itself
- [ ] The cache is cleared
> The application owns the logic: read cache, then database, then fill the cache.

### What is the main weakness of a fixed-window rate limiter?
- [ ] It uses too much memory
- [ ] It cannot count in Redis
- [x] A client can send a full limit just before and just after the window boundary, nearly doubling the rate
- [ ] It does not work with more than one server
> Both bursts land in different windows, so each is under the limit while together they exceed it in seconds.

### Why use a Lua script for a token bucket in Redis?
- [ ] Lua is faster than Python
- [x] Redis runs the script atomically, so refill, check and take cannot race
- [ ] Redis cannot store hashes otherwise
- [ ] It avoids the need for TTLs
> Several separate commands could interleave with other clients. A script runs as one uninterrupted unit.

### What does idempotent mean for a payment endpoint?
- [ ] It is encrypted
- [x] Repeating the same request with the same key does not charge twice
- [ ] It only works once per day
- [ ] It returns no response
> Retries happen, so the server returns the stored result for a repeated key.

### Adding a fourth server to a consistent hash ring moves roughly what share of keys?
- [ ] About 75 percent
- [ ] All of them
- [x] About 25 percent
- [ ] None
> Only the keys that fall into the new node's arcs move, about 1 divided by the new node count.

### Which data most needs strong consistency?
- [ ] A video view counter
- [ ] A like count
- [x] An account balance
- [ ] A trending hashtag list
> A wrong balance costs money, while counters can be eventually consistent.

### 99.9% availability allows roughly how much downtime in a year?
- [ ] About 53 minutes
- [x] About 8.8 hours
- [ ] About 3.65 days
- [ ] About 5 seconds
> 0.1 percent of 8,760 hours is about 8.76 hours.

### Why is a 7-character base62 code enough for a very large shortener?
- [ ] Base62 codes cannot collide because they are random
- [x] 62 to the power 7 is about 3.5 trillion distinct codes
- [ ] Browsers limit URLs to 7 characters
- [ ] Seven is a Redis requirement
> Seven positions with 62 choices each gives more than three trillion combinations.

### Many users on one mobile carrier share a public IP. What does that mean for rate limiting?
- [ ] IP limits are always best
- [x] Strict per-IP limits can block innocent users, so prefer API keys or user IDs
- [ ] You should disable rate limiting
- [ ] It only affects IPv6
> Carrier-grade NAT puts many people behind one address, so identity-based limits are fairer.

### What does R + W > N guarantee in a replicated store?
- [ ] Faster writes
- [x] A read overlaps the latest acknowledged write
- [ ] No partitions
- [ ] Exactly-once delivery
> The read set and write set must share at least one replica.

### What does a fencing token prevent?
- [ ] Slow queries
- [x] A stale lock holder from writing after its lease expired
- [ ] Cache misses
- [ ] Duplicate DNS records
> The resource rejects writes with an older token.

### In Kafka, where is message ordering guaranteed?
- [ ] Across the whole topic
- [x] Within a partition
- [ ] Across consumer groups
- [ ] Across clusters
> Pick the partition key to keep related events together.

### A page calls 40 services, each slow in 1% of calls. About what share of page loads contain at least one slow call?
- [ ] About 1%
- [x] About a third
- [ ] About 99%
- [ ] Almost none, because the calls are independent
> One minus 0.99 to the power 40 is about 0.33: independent small tails add up when one page needs many calls.

### What does a bulkhead protect against?
- [ ] Slow disks
- [x] One slow dependency using every shared worker and dragging unrelated endpoints down
- [ ] Expired TLS certificates
- [ ] Clock drift
> Separate limits per dependency stop a cascading failure.

### Why does a hybrid feed skip push for accounts with millions of followers?
- [ ] Followers dislike push
- [x] One post would need millions of list writes, most for people who never open the app
- [ ] Push cannot store post ids
- [ ] Pull is always faster
> The write cost of pushing grows with follower count, so huge accounts are merged at read time.

### Why must a geohash search look at neighbouring cells?
- [ ] Neighbours are always closer
- [x] Two nearby points can fall in different cells that share no prefix
- [ ] Cells have no prefix
- [ ] It makes the hash shorter
> Cell borders cut through neighbourhoods, so the nine-cell search avoids missing close points.

### A file-sync commit is built on version 1 but version 2 already exists. What should the server do?
- [ ] Overwrite version 2
- [x] Refuse the commit so the client merges
- [ ] Delete version 1
- [ ] Accept it and hope
> A base-version check turns a silent overwrite into a visible conflict.

### Recall (Architecture): why keep servers stateless?
- [ ] Faster disks
- [ ] Smaller logs
- [x] Easy to scale and replace
- [ ] Cheaper DNS
> Stateless scales.

### Recall (SRE): what is an SLO?
- [ ] A server
- [x] A reliability target
- [ ] A bug
- [ ] A cost
> SLO is a target.

### Recall (Observability): what does a metric measure?
- [ ] A story
- [ ] A person
- [x] A number over time
- [ ] A cable
> Metrics are numbers.

### Why does a user sometimes see old data right after saving, when reads use a replica?
- [ ] The cache is full
- [x] Replication lag: the replica has not yet applied the change
- [ ] The primary rejected the write
- [ ] TLS expired
> Replicas trail the primary; read-your-writes routes that user to the primary briefly.

### When is SSE enough instead of a WebSocket?
- [ ] When both sides must send at any time
- [x] When the server only pushes updates to the client
- [ ] Never, WebSockets are always better
- [ ] Only for binary files
> SSE is one-way and simpler to run.

### What must a GraphQL server defend against that a fixed REST endpoint rarely does?
- [x] Expensive deeply nested queries chosen by the client
- [ ] Missing HTTP verbs
- [ ] Slow DNS
- [ ] Large images
> Limit query depth and cost.

### Why can offset paging show the same post twice?
- [ ] The database caches pages
- [x] New rows arriving at the top shift later rows down
- [ ] Offsets are random
- [ ] Indexes duplicate rows
> Items move while the reader is paging.

### What is the main cost of keyset paging?
- [ ] It repeats items
- [x] You cannot jump straight to an arbitrary page number
- [ ] It needs no index
- [ ] It is slower on page one
> It only moves relative to a cursor.

### Where should a web app keep its users' profile pictures?
- [ ] In a database column
- [ ] On the web server's own disk
- [ ] In the cache only
- [x] In object storage, with only the key in the database
> The server disk is lost with the server, and a picture column makes every backup slow.

### Two requests read stock = 1 and both write 0. What is this bug called?
- [x] A lost update
- [ ] A dirty read
- [ ] A deadlock
- [ ] A cache miss
> The second write is based on an old read, so the first one's effect is lost.

### Why does the outbox pattern still need receivers that cope with repeats?
- [ ] The database copies rows
- [x] The worker can crash after sending and before marking it as sent
- [ ] Queues always send twice
- [ ] Orders have no ids
> It then finds the message still marked as unsent and sends it again.

## Cheat sheet
| Command / term | What it does |
|---|---|
| QPS | Queries per second; daily users times actions per user divided by 86,400 |
| p50 / p95 / p99 | Latency percentiles; p99 means 1 in 100 requests is slower |
| Read to write ratio | Decides whether a cache pays off; shorteners are about 100 to 1 |
| Stateless server | Keeps nothing important in its own memory, so any copy can serve any request |
| Vertical scaling | A bigger machine; simple, capped, single point of failure |
| Horizontal scaling | More machines behind a load balancer |
| Round robin | Load balancing by taking turns |
| Health check | The balancer probes servers and drops dead ones |
| Cache-aside | Read cache, on a miss read the database and fill the cache |
| TTL | How long a cached value lives before it expires |
| Hit ratio | hits divided by hits plus misses; read it from `redis-cli INFO stats` |
| Thundering herd | A hot key expires and many requests hit the database together |
| ACID | Atomic, consistent, isolated, durable transactions in SQL databases |
| Replication | Copies of data on other machines; reads scale, copies may lag |
| Sharding | Splitting data across machines by a shard key |
| Consistent hashing | A ring where adding a node moves only about 1 divided by N of the keys |
| Message queue | Buffer between producer and workers; absorbs spikes and allows retries |
| At-least-once | A message may be delivered more than once |
| Idempotency key | A client-supplied key so repeats return the stored result |
| CAP | During a partition choose consistency or availability |
| Eventual consistency | Copies agree after a short delay |
| Nines | 99.9% is about 8.8 hours of downtime per year |
| Base62 | Counting with 0 to 9, a to z and A to Z; 7 characters is about 3.5 trillion codes |
| 301 vs 302 | Permanent (cached by browsers) vs temporary (every click reaches you) redirect |
| Fixed window | A counter per calendar minute; simple but double-burst at the edge |
| Token bucket | A refilling bucket; allows bursts with a fair average |
| Fail open / closed | Let traffic through or block it when the limiter fails |
| 429 and Retry-After | The status and header that tell a client to slow down |
| k6 | A load-testing tool for your own services |
| Latency budget | Total time split across steps; sequential adds, parallel costs the slowest |
| N+1 calls | One call per item in a loop; batch them into one call |
| Hedged request | A second copy of an idempotent read sent after about p95 time; first answer wins |
| Bulkhead | A separate small limit per dependency so one slow one cannot use every worker |
| Load shedding | Reject low-priority work early and cheaply when over capacity |
| Fan-out on write / read | Push copies a post to follower feeds; pull merges at read time; hybrid does both |
| Sequence number | A server-assigned per-chat counter that fixes message order |
| ABR and CDN | The player picks segment quality from measured speed; edge caches serve the segments |
| Geohash | A string for a map cell; search the cell and its eight neighbours, then filter by distance |
| Chunk hash | Content identity for sync and dedup; the server recomputes it |
| Double entry | Entries in a posting sum to zero; append-only; reconcile with the provider |
| Inverted index and trie | Word to documents, and prefix to completions |

## Go deeper
**The usual eleven-stage roadmap, and where each stage lives here**

| Stage | Where to study it |
|---|---|
| 1. Networking, HTTP, DNS, TCP and UDP | [Networking](#networking), [Reliable delivery and TCP](#reliable-delivery-tcp) |
| 2. Requirements, estimates, latency and throughput | This module: the seven steps, estimates, latency budgets |
| 3. Scaling, stateless servers, load balancers | This module, and [Architecture](#architecture) |
| 4. Databases, indexes, transactions, replication, sharding | This module: storage, isolation levels, replicas; [Backend engineering](#backend-engineering) |
| 5. Caching and CDNs | This module, and [Backend engineering](#backend-engineering) |
| 6. Queues, streams, events, the outbox | This module: messaging, CQRS and the outbox |
| 7. Consistency, CAP, consensus, sagas | This module: distributed systems essentials |
| 8. Reliability, failover, load shedding | This module, and [SRE](#sre) |
| 9. Security, sign-in, rate limits | [Security foundations](#security-foundations), [Backend engineering](#backend-engineering) |
| 10. Monitoring, logs, traces | [Observability](#observability) |
| 11. Case studies and interview practice | This module: shortener, limiter, feed, chat, video, search and more |

- Your own 31-day system design calendar and the matching Claude study document: follow the daily loop of design first, learn, exercise, build, consolidate.
- Designing Data-Intensive Applications (Martin Kleppmann) — the best single book on replication, partitioning and consistency; read chapters 5 to 9 after this module.
- Site Reliability Engineering (Google) — the chapters on load balancing, handling overload and addressing cascading failures.
- Redis documentation: https://redis.io/docs/ — for `INCR`, Lua scripting and `INFO stats`.
- PostgreSQL documentation: https://www.postgresql.org/docs/ — for indexes, replication and transactions.
- k6 documentation: https://grafana.com/docs/k6/ — for thresholds and load test scripts.
- Nginx documentation: https://nginx.org/en/docs/ — for `upstream` and load balancing methods.
- Jeff Dean and Luiz Barroso, The Tail at Scale (Communications of the ACM, 2013) — the source of the latency-tail and hedged-request ideas; search the paper title.
- Apple's HTTP Live Streaming and the DASH specification — the segment and manifest formats behind adaptive bitrate.
- Geohash on Wikipedia, and the Redis GEO commands — for cell encoding and a practical nearby search.
- Source note: the case studies in this part (feed, chat, video, delivery, file sync, payments, search) were studied from a full system design course you shared; the explanations and code are original and every number comes from the examples above.
