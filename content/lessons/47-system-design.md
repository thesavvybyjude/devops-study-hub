---
id: system-design
title: "Bonus: System Design, Project by Project"
group: Bonus Engineering
order: 47
level: intermediate → advanced
time: 24h
summary: Learn to design systems the way working engineers do, with one seven-step method, back-of-the-envelope numbers, the twelve building blocks, two worked designs and a 31-day project map built around a real service you run yourself.
---
## Overview
System design is the skill of deciding what to build, which parts it needs and how they fit together, before and while you write the code. A DevOps engineer lives inside the results of those decisions: the load balancer you configure, the cache you restart, the database you fail over and the queue that fills up at 2 a.m. This module teaches you to make those decisions on purpose instead of by copying a diagram.

You learn one method and use it every time. The method has seven steps: clarify requirements, estimate the load, define the API, design the data, draw the boxes, dig into the hard part and name the trade-offs. Around that method sit twelve building blocks (latency, scaling, load balancers, caching, databases, replication, sharding, queues, idempotency, consistency, availability and rate limiting) explained first in everyday words and then precisely.

The module is project based. You build **Savvy Links**, a small URL shortener with a rate limiter and a cache, using Docker Compose, PostgreSQL and Redis on your own laptop. Two full designs (the URL shortener and the rate limiter) are worked step by step, and a 31-day map shows how the other classic systems (chat, notifications, payments, sharding, multi-region and more) build on the same blocks. After this module you can design a small service on paper, defend each choice with numbers, and run a working version.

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

### Requirements that drive design
Requirements come in two kinds. **Functional** requirements say what the system does: "create a short link", "redirect a visitor". **Non-functional** requirements say how well: "a redirect answers in under 50 ms", "99.9% of the time it is up", "a link is never lost". The non-functional ones shape the architecture far more than the functional ones do.

Ask about the people first: who uses it, how many, how often, and what happens to them when it is down? Then ask about the data: how long does it live, how wrong may it be, and can it be lost? A church donation record must never be lost or double counted. A "like" count may be a few seconds out of date.

Write requirements as short, testable sentences. "Fast" is not testable. "95% of redirects return in under 50 ms measured at the server" is. Also write down what is **out of scope** today, so you do not design the whole internet in an afternoon.

### Back-of-the-envelope estimates
An estimate is a rough number that tells you which design family you are in. Ten requests per second fits on a laptop. A hundred thousand needs caches, replicas and sharding. You are not after precision, you are after the right power of ten.

The core formula is: requests per second equals daily active users times actions per user per day, divided by 86,400 (the seconds in a day, round it to 100,000 when you are thinking fast). One million requests per day is only about 12 per second on average, but traffic comes in peaks, so plan for two to ten times the average.

Storage is rows times bytes per row. One billion rows of 500 bytes is 500 GB. Keep a short list of latency numbers in your head: memory is nanoseconds, an SSD read is about 0.1 ms, a Redis call in the same data center is about 1 ms, a simple indexed database query is 1 to 10 ms, and a round trip from Lagos to Europe is roughly 80 to 150 ms. These are approximate and vary with hardware, so use them for orders of magnitude only.

### APIs and data models
The API is the contract. Writing it before you draw boxes forces you to decide what the system actually accepts and returns. For Savvy Links the whole contract is two calls: `POST /api/links` creates a link and returns a short code, and `GET /{code}` answers with a redirect.

The data model follows from how you read the data, not the other way round. Ask "what is the exact lookup?" For a shortener the answer is "give me the long URL for this code", a pure key to value lookup, so one table with the code as the primary key is enough. Choose the database by that **access pattern**: key to value at huge scale points to a key-value store, while money moving between accounts points to a relational database with transactions.

Two API habits pay off later. Use status codes honestly (201 created, 302 redirect, 404 unknown, 429 slow down). And make write calls safe to retry, which you will meet again under idempotency.

### Load balancers and stateless servers
A load balancer is the usher at church who sends each visitor to a row with free seats. It spreads requests across several identical servers, checks which ones are healthy, and stops sending traffic to a dead one. Common algorithms are round robin (take turns), least connections (pick the quietest) and hashing (the same client goes to the same server).

For this to work your servers must be **stateless**: they keep nothing important in their own memory. A user's session, a counter or a cache lives in shared storage such as Redis or the database, so any server can handle any request and you can add or remove servers freely. That is horizontal scaling: more machines, not a bigger machine.

Vertical scaling (a bigger machine) is simpler and often right first. One well-tuned PostgreSQL box handles thousands of queries per second. The cost is a ceiling and a single point of failure, which is why you plan for the horizontal move before you need it.

### Caching
A cache is the popular bread kept at the front counter so you do not walk to the store room each time. It keeps hot data in fast memory, such as Redis, in front of a slower store, such as a database. It pays off when reads far outnumber writes and when a small part of the data gets most of the traffic.

The usual pattern is **cache-aside**: read the cache, and on a miss read the database, store the result in the cache with a **TTL** (time to live) and return it. The two classic problems are staleness (the cache holds an old value after the database changed) and the **thundering herd** (a hot key expires and thousands of requests hit the database at once). Fixes include short TTLs, deleting the key on update, adding random jitter to TTLs and letting only one request rebuild the value.

Measure it. The **hit ratio** (hits divided by hits plus misses) is the number that tells you whether the cache earns its place. Redis exposes it in `INFO stats`.

### Databases, replication and sharding
Choose the database by the access pattern. **SQL** databases (PostgreSQL, MySQL) give you tables, joins and ACID transactions, and they are the right default, especially for money and relationships. **NoSQL** families (key-value, document, wide-column, graph) trade some of that for easier horizontal scale or a flexible shape.

**Replication** keeps copies of the data. One primary takes writes and replicas copy them to serve reads, which scales reads and survives a failed machine. Copying is usually asynchronous, so a replica can lag. A user who saves a profile and reads from a lagging replica may see the old value. The fix is to read your own writes from the primary.

**Sharding** splits the data across machines by a shard key, which scales writes and storage. Splitting by `hash(key) mod N` is simple but moves most keys when N changes. **Consistent hashing** places nodes and keys on a ring so adding a node moves only about 1 divided by N of the keys. Sharding brings hard parts: hot shards, queries that span shards and resharding, so do it late.

### Queues and idempotency
A queue is the bakery's order slips. The cashier takes an order, hangs the slip and moves on, and the bakers work through the slips at their own pace. A producer puts messages on a queue and workers consume them, which absorbs traffic spikes, decouples services and allows retries.

Most queues promise **at-least-once** delivery: a message may arrive twice, for example when a worker crashes after doing the work but before confirming. So consumers must be **idempotent**, meaning doing the same operation twice has the same effect as doing it once. Pressing the lift button five times still calls one lift.

The standard tool is an **idempotency key**: the client sends a unique key with a request, the server stores the result under that key, and a repeat returns the stored result instead of doing the work again. This is how payments avoid charging twice when a phone loses signal and retries.

### Consistency and availability
When the network between your machines splits (a partition), a distributed system must choose: stay **consistent** (answer with the latest data or return an error) or stay **available** (always answer, maybe with older data). This is the CAP trade-off. Partitions happen whether you like it or not, so "we pick consistency and availability" is not a real option. The real choice is what to do *during* a partition.

Match the choice to the data. Account balances, seat bookings and stock counts need strong consistency, because a wrong answer costs money. Like counts, feeds and view counters can be eventually consistent, where all copies agree after a short delay.

**Availability** is measured in nines. 99.9% allows about 8.8 hours of downtime a year, 99.99% about 53 minutes. Each extra nine costs roughly ten times more effort in redundancy and failover, so pick the nines the business actually needs.

### Case study: URL shortener
This is a giant, fast dictionary: short code in, long URL out. It is read about 100 times for each write, so the design is about cheap reads and unique codes. Assume 100 million new links a month and a 100 to 1 read ratio. Writes are about 40 per second, reads about 4,000 per second with peaks several times higher, and five years of rows is about 6 billion, or about 3 TB at 500 bytes each.

Generating the code is the heart of it. Hashing the URL and truncating can collide. Random codes need a collision check. A counter turned into **base62** (digits 0 to 9, letters a to z and A to Z) never collides: seven characters give 62 to the power 7, about 3.5 trillion codes. The remaining problem is who hands out the counter. The answer is **range allocation**: each app server asks an allocator for a block of, say, 1,000 numbers and hands them out from memory.

Use a 302 (temporary) redirect, not a 301, so every click still reaches you and can be counted. Redirects go cache first, database on a miss.

### Case study: rate limiter
A rate limiter is a bouncer with a counter: it decides in about a millisecond whether a client has used up its allowance. It stops abuse and brute-force logins, protects the database and caps the bill on paid APIs. The counter must live in shared storage, because five servers each counting in their own memory allow five times the limit.

The algorithms differ on bursts and memory. A **fixed window** counts per calendar minute and is tiny and simple, but a client can send a full limit at 12:00:59 and another at 12:01:00, which is double in two seconds. A **token bucket** refills steadily and lets a short burst through, which is usually what you want. Sliding windows are more exact at more cost.

The deep dive is atomicity. Reading the count, checking it and writing it back as three steps races across servers. Use Redis `INCR`, which is atomic, or run the whole token bucket as one Lua script, which Redis runs without interruption. Decide what happens when Redis is down: **fail open** (allow everything, stay available) for link creation, **fail closed** for login and payments.

### The 31-day map and Savvy Links project
The classic systems all reuse the same blocks. A calendar of 31 systems, one per day, groups into five layers: core blocks (shortener, rate limiter, cache, pastebin, launch day, news feed), real time and async (chat, notifications, flash sale, scheduler, file sync, live chat), data at scale (autocomplete, unique IDs, crawler, metrics, sharding, leaderboard), correctness and money (payments, collaborative docs, checkout, hotel booking, order matching) and reliability (multi-region, famous outages, serving an AI app, design review and a capstone).

You learn it by designing first and reading second. Spend 25 minutes sketching your own design, then compare it with the reference, fix the gaps, and redraw it from memory the next morning.

The running project turns the first week into one real service. Savvy Links gives you short branded links with click counts and abuse protection. Day 1 adds create and redirect, day 2 the rate limiter, day 3 the Redis cache, day 4 paste mode, day 5 a load test and day 6 an asynchronous click counter. By the end you have a portfolio piece with measured numbers.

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

### Reliability, disaster recovery and the AI system design pattern
**High availability (HA)** removes single points of failure: redundant instances across zones, health checks, automatic failover and graceful degradation. **Disaster recovery (DR)** plans for losing a whole site or region. Two numbers drive it: **RPO** (recovery point objective, how much data you can afford to lose, measured as time) and **RTO** (recovery time objective, how long you can be down). Strategies run from **backup and restore** (cheapest, slowest), through **pilot light** and **warm standby**, to **active-active** across regions (fastest, costliest, hardest to keep consistent). Untested backups are hopes, so rehearse restores, and set targets with the business, then price the options. Add **authentication** (who are you) and **authorization** (what may you do) at every boundary, with **rate limiting** at the edge and per user to protect capacity (module 47's limiter examples).

**AI system design** applies the same method to a model-centred product. Estimate load in **requests, tokens per request and concurrent streams**, because cost and latency track tokens. A typical shape is: an API gateway with authentication and rate limits; a **retrieval layer** (embeddings, a vector index, a keyword index and a reranker) feeding a prompt builder; a **model-serving tier** (a hosted API, or your own GPUs behind a batching server with a cache for repeated prefixes) with timeouts, fallbacks to a cheaper or alternative model and streaming responses; an **agent loop** with tool permissions and approval gates where actions have side effects; a **queue and workers** for slow jobs; storage for conversations, documents and feedback; and **evaluation and monitoring** (quality scores, groundedness, cost per request, latency, safety events, drift) feeding back into the test set. The hard trade-offs are quality against cost and latency, freshness against index cost, and autonomy against safety; state them, then measure (modules 59 to 66).

- **HA versus DR:** survive component failure versus survive losing a site.
- **RPO and RTO:** data loss and downtime you accept.
- **DR ladder:** backup and restore, pilot light, warm standby, active-active.
- **AI design:** tokens drive load; retrieval, serving, agents, queues, evaluation, monitoring.

<!-- flow: Set RPO and RTO:chart|Pick a DR strategy:gear|Design the AI request path:server|Monitor quality and cost:eye -->
<!-- say: RPO is data you can lose, RTO is time you can be down. | Test restores or they are only hopes. | For AI systems, tokens drive both cost and latency. -->
<!-- ex: 18 -->
<!-- q: RPO stands for recovery ___ objective | term = 'recovery ___ objective'  # how much data you can lose | point | It is measured as time of data loss. -->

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

### Calculate downtime for a number of nines
Turn "99.9%" into minutes so the conversation with the business is concrete.
```python
# nines.py: how much downtime does an availability target allow?
for target in (99.0, 99.9, 99.95, 99.99, 99.999):
    down_year_min = (1 - target / 100) * 365 * 24 * 60
    print(f"{target}% -> {down_year_min / 60:7.2f} h/year, {down_year_min / 12:7.1f} min/month")
```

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

## Go deeper
- Your own 31-day system design calendar and the matching Claude study document: follow the daily loop of design first, learn, exercise, build, consolidate.
- Designing Data-Intensive Applications (Martin Kleppmann) — the best single book on replication, partitioning and consistency; read chapters 5 to 9 after this module.
- Site Reliability Engineering (Google) — the chapters on load balancing, handling overload and addressing cascading failures.
- Redis documentation: https://redis.io/docs/ — for `INCR`, Lua scripting and `INFO stats`.
- PostgreSQL documentation: https://www.postgresql.org/docs/ — for indexes, replication and transactions.
- k6 documentation: https://grafana.com/docs/k6/ — for thresholds and load test scripts.
- Nginx documentation: https://nginx.org/en/docs/ — for `upstream` and load balancing methods.
