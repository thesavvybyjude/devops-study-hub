---
id: backend-engineering
title: "Backend Engineering: Distributed Systems to Production in Twelve Stages"
group: Bonus Engineering
order: 68
level: advanced
time: 30h
summary: A twelve-stage backend roadmap with eighteen runnable simulations: consistency and consensus, database internals, events and streaming, API design, caching, concurrency, orchestration, observability and SLOs, security, deployments, scaling and profiling, and how to prove it in a portfolio
clear: true
---
## Overview
Backend work pays well because the hard parts are not syntax. They are what happens when machines fail, when two things happen at once, when data grows tenfold and when someone changes a schema while the old code is still running. This module walks through twelve stages that cover that ground, in an order where each stage uses the one before it.

Each stage has a plain explanation, a short list of what to remember, and at least one **runnable simulation** written with the Python standard library. The simulations are small on purpose: they show the behaviour (a quorum refusing a write, a crash replayed from a log, a cache stampede, a burn-rate alert firing) so you can change a number and watch what happens.

Honest limits: the simulations run in one process with made-up numbers, so they teach the idea, not production performance. Details about Postgres, Kafka, PgBouncer, Kubernetes and Terraform come from their documentation (linked in Go deeper) and were not run here. The one Postgres-only snippet is labelled as such. This module builds on [System Design](#system-design), [AI Backend and APIs](#ai-backend-apis) and the operations modules.

**You will be able to:**
- Reason about distributed systems, database internals and event-driven design.
- Design fast, safe APIs and caching.
- Use concurrency, async I/O and backpressure properly.
- Operate with IaC, observability, security, deployments and cost control.

**Before you start:** You know APIs ([AI Backend and APIs](#ai-backend-apis)), databases ([AI Programming](#ai-programming)) and Kubernetes ([Kubernetes](#kubernetes)).

## Why it matters
**Before:** a service works in testing, then in production a retry double-charges a customer, a cache expiry takes the database down, a migration locks a table for ten minutes and nobody can tell which service is slow.

**After:** writes are idempotent, hot keys are protected, schema changes happen in safe steps, every request carries a trace, alerts fire on error-budget burn, and each design choice is written down with its trade-off.

**Real-world example:** a payments team in Lagos moves from one database to several services. They add idempotency keys so a network retry cannot charge twice, switch a risky column rename to expand and contract, and replace a noisy latency alert with a burn-rate alert that pages only when the budget is really at risk.

## Diagram
```mermaid
flowchart TB
    C[Clients] --> E[Edge: auth, rate limit]
    E --> A[API services]
    A --> K[(Cache)]
    A --> D[(Database: WAL, MVCC, replicas)]
    A --> Q[[Event log]]
    Q --> W[Consumers: idempotent]
    A --> O[Traces, metrics, SLOs]
    W --> O
    D --> S[Shards when one primary is not enough]
```
Reading order: consistency and storage first, then the log, then the edges (API, cache, concurrency), then operating it (deploy, observe, secure, scale).

## Core concepts
### Stage 1: Distributed systems: consistency, consensus and failure
Once data lives on more than one machine, the network can drop, delay or reorder messages, and a machine you cannot reach may be dead or merely slow. **CAP** says that during a partition you must choose between answering every request (availability) and answering correctly (consistency). **PACELC** adds the everyday case: with no partition you still trade latency against consistency. Neither is a product label; each operation in a system can sit at a different point.

Two patterns carry most of the practical weight. **Consensus** (Raft, Paxos) lets a majority agree on one ordered log, so a cluster survives minority failures and never accepts a write that a majority has not seen. **Sagas** replace distributed transactions for business workflows: each step has a compensating action, and a retry with the same **idempotency key** changes nothing. Two-phase commit blocks when its coordinator dies, which is why services avoid it across boundaries. A stale leader that does not know it was replaced causes **split-brain**; terms or fencing tokens make the old leader's writes fail.

- **CAP and PACELC:** the trade-off during a partition, and latency versus consistency otherwise.
- **Quorum:** a majority (3 of 5) must agree, so two sides of a partition can never both commit.
- **Saga:** local transactions plus compensations, instead of one global lock.
- **Idempotency key:** the same request twice has the effect of once.
- **Fencing:** a term or token number that makes a stale leader's writes fail.

<!-- flow: Request:users|Leader log:db|Majority acks:check|Commit:gear|Stale leader fenced:shield -->
<!-- say: A write commits only when a majority has it. | A minority side cannot commit anything. | A stale leader is rejected because its term is old. -->
<!-- ex: 0,1 -->
<!-- q: In a 5-node cluster, how many nodes must acknowledge a write for a majority? | needed = 5 // 2 + ___ | 1 | Half, rounded down, plus one. -->

<!-- simple: Once data lives on more than one machine, the network can drop messages. -->
<!-- deep: Consistency, consensus and failure models. -->

### Stage 2: Database internals: B-trees, LSM trees, the write-ahead log and MVCC
A **B-tree** keeps sorted pages on disk and updates them in place, so reads are quick and a small change rewrites a whole page. An **LSM tree** buffers writes in memory, flushes sorted files and merges them later (**compaction**), which makes writes cheap and reads check several files. The price of LSM is **write amplification**: one logical write is rewritten several times as files merge. Choose by workload: read-heavy and range-heavy leans B-tree, write-heavy and append-heavy leans LSM.

Durability comes from the **write-ahead log**: record the change in a sequential log and flush it before touching data pages, so a crash is repaired by replaying the log. **MVCC** keeps several versions of a row so readers see a consistent snapshot while writers continue, with no read locks. Indexes are chosen by reading the **query plan**: a covering index answers a query from the index alone, so the table is never visited. In Postgres an index-only scan also needs the visibility map to be current, so vacuum matters.

- **B-tree:** in-place sorted pages, strong for reads and ranges.
- **LSM tree:** memtable, sorted files, compaction; strong for writes.
- **WAL:** log first, apply second, replay after a crash.
- **MVCC:** readers see a snapshot; writers add versions.
- **Covering index:** holds every column the query needs.

<!-- flow: Write:gear|WAL append:doc|Apply to pages:db|Crash:eye|Replay log:check -->
<!-- say: The log is written before the data. | After a crash the log is replayed. | Readers keep their snapshot while writers continue. -->
<!-- ex: 2,3 -->
<!-- q: Which structure is written before data pages so a crash can be repaired? | structure = '___-ahead log' | write | It is written first. -->

<!-- simple: B-trees and LSM trees store data differently. -->
<!-- deep: Write-ahead logs, compaction and read/write trade-offs. -->

### Stage 3: Event-driven architecture, streaming and consumer groups
In an event-driven system services publish facts ("order paid") to a log and others react. A partitioned log such as Kafka keeps order **within a partition**, not across them, so everything about one entity must share a key. A **consumer group** splits partitions among its members, and each member saves a **committed offset**. If a consumer crashes after doing the work but before committing, the message is delivered again, so the default guarantee is **at-least-once**.

The practical answer is an idempotent consumer: remember what you applied, or make the write naturally repeatable. Kafka also offers an idempotent producer and transactions for exactly-once effects inside Kafka, but any side effect outside it (an email, a payment) still needs its own idempotency. **Event sourcing** stores events as the source of truth and builds read models from them; **CQRS** separates the write model from query-shaped read models. Poison messages go to a **dead-letter** list instead of blocking the partition, and out-of-order events are held until the gap fills.

- **Partition key:** order is guaranteed only for one key.
- **Consumer group:** partitions are shared among members; a rebalance moves them.
- **At-least-once:** crash before commit means a repeat.
- **Idempotent consumer:** repeats are harmless.
- **Dead-letter list:** poison events are set aside, not retried forever.

<!-- flow: Producer:gear|Partitioned log:db|Consumer group:users|Idempotent apply:check|Dead letters:shield -->
<!-- say: Order is kept inside one partition. | A crash before commit causes a repeat. | An idempotent consumer makes repeats harmless. -->
<!-- ex: 4,5 -->
<!-- q: Delivery that may repeat but never loses a message is called at-least-___? | guarantee = 'at-least-___' | once | Think repeats. -->

<!-- simple: Services publish facts and others react. -->
<!-- deep: Streams, consumer groups, ordering and exactly-once myths. -->

### Stage 4: High-performance API design: gRPC, Protobuf, REST, streaming and limits
**REST over JSON** is readable and cacheable and is the right default for public APIs. **gRPC** uses HTTP/2 and **Protocol Buffers**, a binary format where each field is a numbered tag plus a value, so messages are small and clients are generated. Because fields are found by number, an old client simply skips fields it does not know, which is what makes adding fields safe and renumbering dangerous. **GraphQL** lets the client choose fields and fixes over-fetching, but moves cost control onto the server.

For live updates choose **server-sent events** (one way, simple, proxy-friendly) or **WebSockets** (two way, you manage the connection state). Version by adding fields, never by reusing numbers; keep old behaviour until clients move. Protect every API with **rate limits** (token bucket per client) and return `429` with `Retry-After`. Pagination by cursor beats offset pagination on large, changing tables.

- **Protobuf:** numbered fields, varints, unknown fields skipped.
- **gRPC:** HTTP/2, generated clients, streaming.
- **REST:** resources, verbs, cacheable.
- **SSE or WebSocket:** one-way versus two-way push.
- **Cursor pagination:** stable on changing data.

<!-- flow: Client:users|Typed contract:doc|Binary message:box|Rate limit:shield|Response:check -->
<!-- say: Fields are identified by number, not name. | Unknown fields are skipped so old clients keep working. | Never reuse a field number. -->
<!-- ex: 6 -->
<!-- q: What does a Protobuf reader do with a field number it does not know? | action = '___ it' | skip | Old clients stay compatible. -->

<!-- simple: Pick REST, gRPC or GraphQL by need. -->
<!-- deep: Protobuf, pagination and versioning. -->

### Stage 5: Caching strategies: invalidation, stampedes and consistent hashing
A cache trades freshness for speed. **Cache-aside** (read the cache, on a miss read the database and fill) is the common default; **write-through** writes both together for fresher reads; **write-back** acknowledges after the cache and flushes later, which is fast and can lose data. Every entry needs a **TTL**, and the key should include tenant and version so one customer never reads another's data.

The classic failure is the **stampede**: a hot key expires and thousands of requests hit the database at once. **Single-flight** lets one caller rebuild while the rest wait for its result, and **TTL jitter** stops many keys expiring together. Spreading keys over cache nodes with **consistent hashing** means adding a node moves only about 1/N of the keys instead of nearly all of them. A distributed lock is a last resort and needs an expiry and a fencing token.

- **Cache-aside:** app fills the cache on a miss.
- **Write-through / write-back:** freshness versus speed and risk.
- **Single-flight:** one rebuild per key.
- **Jitter:** spread expiry times.
- **Consistent hashing:** adding a node moves few keys.

<!-- flow: Request:users|Cache lookup:db|Miss:eye|One rebuild:gear|Fill and serve:check -->
<!-- say: A hot key expires and many callers miss together. | Single-flight lets one caller rebuild. | The others wait and reuse the result. -->
<!-- ex: 7 -->
<!-- q: A hot key expires and thousands of requests hit the database at once. This is called a cache ___? | problem = 'cache ___' | stampede | Think herd. -->

<!-- simple: A cache trades freshness for speed. -->
<!-- deep: Cache-aside, invalidation and stampede protection. -->

### Stage 6: Concurrency, async I/O, connection pools and backpressure
A server with one thread per connection runs out of memory long before it runs out of work. **Async I/O** uses an **event loop**: one thread waits on many sockets and resumes tasks when data arrives, so waiting costs almost nothing, but one blocking call stalls everyone. CPU-heavy work belongs in a thread or process pool, not on the loop.

Databases cannot accept unlimited connections, so a **connection pool** caps them, and a proxy such as PgBouncer shares a few server connections among many clients. In transaction pooling mode a connection is lent only for one transaction, which breaks session features such as prepared statements, `SET`, `LISTEN` and advisory locks. **Backpressure** means a full queue says no (or slows the producer) instead of growing without bound; a bounded queue and a semaphore turn overload into a fast, clear rejection.

- **Event loop:** one thread, many waiting sockets.
- **Pool:** a fixed number of database connections.
- **Pool modes:** session, transaction, statement.
- **Bounded queue:** overload becomes a rejection.
- **Semaphore:** limits concurrent work.

<!-- flow: Many requests:users|Bounded queue:box|Pool of 20:db|Work:gear|Reject when full:shield -->
<!-- say: Opening ten thousand connections would crash the database. | A pool caps concurrent work. | A full queue rejects instead of growing. -->
<!-- ex: 8 -->
<!-- q: What primitive limits how many tasks run at once in async code? | limiter = asyncio.___(20) | Semaphore | Counts permits. -->

<!-- simple: Threads run out. Async handles many waiting connections. -->
<!-- deep: Connection pools, timeouts and backpressure. -->

### Stage 7: Infrastructure as code and orchestration for backend services
A backend is more than code: it is the cluster, network, database and secrets around it, described as files. **Terraform** keeps a **state file** that maps resources in code to real ones, so state must be stored remotely, locked and never edited by hand. **Helm** packages Kubernetes manifests with values per environment, and **Kustomize** patches them without templates.

In Kubernetes a **Service** gives pods a stable address, an **Ingress** or gateway routes outside traffic, and a **sidecar** runs beside the app for proxying, logging or mTLS. **HPA** scales pods on CPU or custom metrics and **KEDA** scales on events such as queue length. Set resource requests and limits, readiness and liveness probes, and a PodDisruptionBudget so rollouts do not take everything down. [Terraform](#terraform) and [Kubernetes](#kubernetes) cover the tools in depth; this stage is about knowing what a backend needs from them.

- **Terraform state:** remote, locked, never hand-edited.
- **Helm / Kustomize:** per-environment configuration.
- **Probes:** readiness gates traffic, liveness restarts.
- **HPA / KEDA:** scale on load or queue depth.
- **PodDisruptionBudget:** keeps replicas during rollouts.

<!-- flow: Code:doc|Plan:eye|Apply:gear|Cluster runs service:box|Autoscale:chart -->
<!-- say: Infrastructure is described in files. | The plan shows changes before they happen. | Autoscaling follows load or queue depth. -->
<!-- ex:  -->
<!-- q: Which Kubernetes probe decides whether a pod receives traffic? | probe = '___ probe' | readiness | Gate for traffic. -->

<!-- simple: A backend is more than code. -->
<!-- deep: Terraform and Kubernetes for the cluster, network and data. -->

### Stage 8: Observability, tracing and SRE: SLIs, SLOs, error budgets and burn rates
Observability means you can ask new questions of a running system from its outputs: **metrics** for trends, **logs** for detail and **traces** for the path of one request. **OpenTelemetry** standardises how they are produced, and the W3C `traceparent` header carries a trace id and parent span id across services so the spans join into one tree. Finding the bottleneck means comparing **self time** (a span's own work) rather than total time.

An **SLI** is a measured ratio such as good requests over all requests; an **SLO** is the target, for example 99.9% over 30 days; the **error budget** is what is left (0.1%, about 43 minutes of full outage). Alerting on the **burn rate** pages you when the budget is being spent too fast: the Google SRE Workbook suggests paging at 14.4 times the sustainable pace over one hour (2% of the budget) with a short confirming window, and a slower ticket for gentler burns. Percentiles cannot be averaged across hosts; merge samples or histograms first.

- **Three signals:** metrics, logs, traces.
- **traceparent:** carries trace id and parent span id.
- **SLI, SLO, budget:** measure, target, allowance.
- **Burn rate:** how fast the budget is spent.
- **Percentiles:** never average them.

<!-- flow: Request:users|Spans across services:eye|SLI ratio:chart|Burn rate alert:shield|Page or ticket:check -->
<!-- say: Each service passes the trace context on. | The error budget is what the target leaves over. | Alert on how fast the budget burns. -->
<!-- ex: 11,12 -->
<!-- q: A 99.9% SLO leaves what error budget fraction? | budget = 1 - ___ | 0.999 | Target is 99.9%. -->

<!-- simple: Observability asks new questions of a running system. -->
<!-- deep: Tracing, SLIs, SLOs and error budgets. -->

### Stage 9: Security, authentication and cryptography for APIs
Authentication proves who you are; authorisation decides what you may do, and most API breaches are the second one, especially **broken object-level authorisation** (changing an id in the URL to read someone else's record). **OAuth 2 and OpenID Connect** delegate login to an identity provider; a **JWT** is a signed token whose signature, issuer, audience and expiry must all be checked, and an algorithm taken from the token itself must never be trusted.

Service-to-service traffic should use **mTLS** so both sides prove identity. For multi-tenant data, enforce isolation twice: the application builds every query through a tenant-scoped layer, and the database enforces **row-level security** as a backstop. Passwords are hashed with a slow, salted function, secrets live in a secret manager, and the OWASP API Security Top 10 is the checklist to test against.

- **AuthN vs AuthZ:** who you are versus what you may do.
- **JWT checks:** signature, issuer, audience, expiry.
- **mTLS:** both ends authenticate.
- **Row-level security:** the database refuses cross-tenant rows.
- **OWASP API Top 10:** the standard test list.

<!-- flow: Request:users|Verify token:shield|Tenant scope:doc|Row-level rule:db|Allowed data:check -->
<!-- say: The tenant comes from the verified token. | Every query is scoped to that tenant. | The database enforces the same rule as a backstop. -->
<!-- ex: 14 -->
<!-- q: Where must the tenant id come from: the request body or the verified token? | source = 'the verified ___' | token | Never trust the body. -->

<!-- simple: Authentication proves identity, authorisation limits it. -->
<!-- deep: Tokens, hashing, TLS and API security. -->

### Stage 10: Deployment strategies and zero-downtime database migrations
**Blue/green** runs two full environments and switches traffic; **canary** sends a small share to the new version and widens it while health metrics hold; **feature flags** separate deploying code from releasing behaviour; **shadow traffic** copies real requests to a new version and discards its responses. Each needs a fast rollback path.

Database changes are the hard part because the old and new application versions run together. The **expand / migrate / contract** pattern keeps both working: add new columns (expand), write both shapes and backfill old rows in small batches (migrate), switch reads, then drop the old column only when nothing uses it (contract). Never rename or drop a column in the same release that stops using it.

- **Blue/green:** switch whole environments.
- **Canary:** widen gradually on healthy metrics.
- **Feature flag:** deploy now, release later.
- **Expand / contract:** both versions always work.
- **Batch backfill:** no giant locks.

<!-- flow: Expand schema:gear|Dual write:doc|Backfill:db|Switch reads:eye|Contract:check -->
<!-- say: Add the new column first. | Write both shapes while backfilling in batches. | Drop the old column last. -->
<!-- ex: 9 -->
<!-- q: Which phase drops the old column? | phase = '___' | contract | It comes last. -->

<!-- simple: Deploy without downtime, including the database. -->
<!-- deep: Blue/green, canary and expand-contract migrations. -->

### Stage 11: FinOps, scaling and profiling: sharding, leaks and cost
Scale vertically first, then add read replicas, then **shard** when one primary cannot hold the data or writes. Sharding by a key such as tenant id keeps one tenant's data together (Citus calls this the distribution column and co-locates related tables), but a **hot tenant** still lands on one shard, and mod-N placement moves most keys when a node is added; a consistent-hash ring moves about 1/N.

Profiling finds where time and memory go: a **flame graph** or `cProfile` shows the function that dominates, and snapshot diffs (for example `tracemalloc`) show which line keeps allocating when memory climbs, usually an unbounded cache or list. Cost follows the same discipline: model cost per request, use spot or preemptible capacity for work that can be retried, set budgets and alerts, and measure before optimising.

- **Shard key:** decides locality and skew.
- **Consistent hashing:** adding a node moves few keys.
- **Hot tenant:** one key can overload one shard.
- **Profile first:** flame graph, cProfile, snapshot diff.
- **Unit cost:** cost per request, not per server.

<!-- flow: Measure:eye|Find hotspot:chart|Fix or shard:gear|Re-measure:check|Cost per request:db -->
<!-- say: Measure before changing anything. | Find the one function or line that dominates. | Re-measure to prove the fix. -->
<!-- ex: 10,13 -->
<!-- q: Adding a node to a mod-N scheme moves most keys. What placement method moves only about 1/N? | method = 'consistent ___' | hashing | Uses a ring. -->

<!-- simple: Scale in order: up, replicas, then shard. -->
<!-- deep: Profiling, leaks and FinOps. -->

### Stage 12: Open source and system design portfolios: ADRs, RFCs and teardowns
Employers trust evidence. A portfolio for a backend engineer is a small number of repositories with a clear problem, a design written before the code, benchmarks you can reproduce and an honest list of what does not work yet. An **architecture decision record (ADR)** is one short page: the context, the options considered, the choice and its consequences. An **RFC** is the same idea written for others to review before you build.

Good projects to show: a rate limiter with load-test numbers, a small queue or key-value store with a crash-recovery test, a multi-tenant API with isolation tests, and a **teardown** where you read how a well-known system solves one problem and write it up in your own words. Contributing a fix to an open source project, even documentation or a failing test, shows you can work inside someone else's design.

- **ADR:** context, options, decision, consequences.
- **RFC:** a design reviewed before the build.
- **Benchmarks:** scripts others can rerun.
- **Teardown:** a system explained in your own words.
- **Small contributions:** tests, docs, fixes.

<!-- flow: Problem:eye|Write ADR:doc|Build small:gear|Benchmark and test:chart|Publish write-up:check -->
<!-- say: Write the decision down before building. | Show a reproducible benchmark. | List what does not work yet. -->
<!-- ex:  -->
<!-- q: What does the D in ADR stand for? | word = 'architecture ___ record' | decision | It records a choice. -->

<!-- simple: Employers trust evidence. -->
<!-- deep: ADRs, RFCs and open source contributions. -->

### CPU-bound against I/O-bound work, threads, processes and the GIL
Before choosing threads, processes or `asyncio`, ask what the work is waiting for. **I/O-bound** work spends its time waiting on a network, disk or database; the CPU is idle while it waits, so doing many waits at once helps a lot. **CPU-bound** work (hashing, image resizing, parsing, number crunching) keeps a core busy, so only more cores help. Measure one request and look at how much of its time is waiting.

In standard CPython, the **global interpreter lock (GIL)** lets only one thread run Python bytecode at a time. Threads and `asyncio` therefore overlap waiting beautifully, but threads running pure-Python CPU work take about as long as one thread. For CPU-bound work use **processes** (a process pool), a native library that releases the lock (NumPy, many C extensions) or another language for the hot part. Processes cost memory and make data sharing explicit, so keep the data they pass small. Some newer Python builds can run without the GIL, which is why you should test on your own interpreter rather than assume.

- **I/O-bound:** mostly waiting; threads and asyncio help.
- **CPU-bound:** mostly computing; processes or native code help.
- **GIL:** one thread runs Python bytecode at a time in standard CPython.
- **Process pool:** real parallelism with separate memory.
- **Measure first:** time the work serially before you add concurrency.

<!-- flow: Work arrives:users|Waiting or computing:eye|Waiting: threads or asyncio:server|Computing: processes:gear|Measure the speedup:chart -->
<!-- say: First ask whether the work waits or computes. | Waiting overlaps well with threads or asyncio. | Pure Python computing needs processes because of the GIL. | Always time it serially first. -->
<!-- ex: 15 -->
<!-- q: Which pool gives real parallelism for CPU-bound pure Python in CPython? | pool = concurrent.futures.___PoolExecutor() | Process | Separate processes, separate GILs. -->

<!-- simple: Ask what the work waits on before choosing a tool. -->
<!-- deep: Threads, processes or asyncio for CPU versus I/O work. -->

### The LSM read path, Bloom filters and tombstones
Stage 2 showed why an LSM tree writes fast. The cost moves to reads: a key might be in the memtable or in any of several sorted files (**SSTables**), so a naive read checks each file, newest first. A **Bloom filter** per file makes that cheap. It is a small bit array that can say "definitely not here" or "maybe here"; a "no" skips the file with no disk read, and a "maybe" is occasionally wrong (a false positive) but never causes a missing key.

Deletes are writes too. Removing a key writes a **tombstone** marker that shadows older values, and the space is reclaimed only when **compaction** merges files and can drop keys that no newer file contradicts. Sizing matters: a filter with too few bits per key has many false positives and stops helping. In the example, 500 lookups of absent keys cost 29 file reads with filters against 4,000 without, and compaction leaves one file holding the 399 live keys.

- **Read path:** memtable, then files from newest to oldest.
- **Bloom filter:** definitely absent or maybe present; never a false negative.
- **False positive:** a wasted file read, not a wrong answer.
- **Tombstone:** a delete marker that shadows older values.
- **Compaction:** merges files and finally drops deleted data.

<!-- flow: Lookup a key:users|Memtable:db|Bloom filter per file:shield|Read only maybe-files:server|Compaction merges files:gear -->
<!-- say: A read may have to check several sorted files. | A Bloom filter skips files that cannot contain the key. | A delete is a tombstone that hides older values. | Compaction merges files and drops dead data. -->
<!-- ex: 16 -->
<!-- q: Can a Bloom filter wrongly say a key is absent when it is present? | False negatives: ___ | never | It only errs by saying maybe. -->

<!-- simple: LSM reads pay for fast writes. -->
<!-- deep: Bloom filters, tombstones and read amplification. -->

### Clocks, causality and process pauses
Every machine has its own clock, and they disagree by milliseconds or more. If two servers both accept a write and you keep the one with the later wall-clock timestamp (**last write wins**), a server whose clock runs fast can win with an older value. The example shows exactly that: the newer write v2 loses to v1. Wall clocks are good for logs and human display; they are a poor way to decide which of two writes came first.

A **Lamport clock** orders events by causality instead: each node keeps a counter, increases it for every event and, on receiving a message, jumps to one more than the larger of its own counter and the message's. That respects "this happened because of that", though it cannot tell you when two events were truly concurrent (**vector clocks** can). A second trap is the **process pause**: a garbage collection or a frozen VM can stop a client for seconds, after which it still believes it holds a lock. A **fencing token** (a number that increases with each lock grant, checked by the storage) rejects the late write.

- **Clock skew:** machines disagree about the time.
- **Last write wins:** simple, but can keep the older value.
- **Lamport clock:** a counter that respects cause and effect.
- **Process pause:** a stalled client may wrongly think it still holds a lock.
- **Fencing token:** an increasing number the storage checks.

<!-- flow: Two nodes write:server|Clocks disagree:eye|Order by causality:gear|Lock with fencing token:shield|Stale writer rejected:check -->
<!-- say: Server clocks disagree, so timestamps can pick the older write. | A Lamport counter orders events by cause and effect. | A paused client may still think it holds the lock. | A fencing token makes the storage reject its late write. -->
<!-- ex: 17 -->
<!-- q: What increasing number lets storage reject a write from a paused lock holder? | A ___ token | fencing | It fences out the stale client. -->

<!-- simple: Clocks disagree and processes pause. -->
<!-- deep: Causality, logical clocks and fencing. -->

### Concurrent money movement: row locks, deadlocks and lock ordering
Two transfers can touch the same wallets at the same moment: Alice sends to Bob while Bob sends to Alice. Without protection each reads a balance, subtracts, and writes back, and one update can overwrite the other, so money appears or vanishes. The fix is a **row lock**: in a database, `SELECT ... FOR UPDATE` locks the rows you are about to change until your transaction ends, so the second transfer waits and then sees the first one's result. The price is a new failure called a **deadlock**: transfer one holds Alice and waits for Bob, while transfer two holds Bob and waits for Alice, and neither can ever move. Databases such as Postgres notice the cycle and abort one transaction, but you should not rely on being rescued.

The standard cure is **lock ordering**: every transaction must take its locks in one global order, for example by ascending wallet id, no matter which direction the money flows. With one agreed order a cycle cannot form, because no one ever waits for a lock that sorts before one they already hold. Keep transactions short, never call another service while holding a lock, and still retry a transaction the database aborted. Prove it by running many transfers at once and checking that the total money never changes; in Go the race detector helps find unsynchronised access, and the equivalent habit in any language is a concurrency test, not a single happy-path call.

- **Row lock:** `SELECT ... FOR UPDATE` makes others wait.
- **Deadlock:** two transactions each wait for what the other holds.
- **Lock ordering:** always lock in sorted order, whatever the direction.
- **Proof:** a concurrent test where the total balance stays constant.

<!-- flow: Two transfers start:users|Each locks a wallet:lock|Wait for the other:fire|Cycle forms:bug|Sort the locks:check -->
<!-- say: Row locks stop two transfers overwriting each other. | Opposite directions can deadlock. | Lock in one global order and a cycle cannot form. | Test with many concurrent transfers. -->
<!-- ex: 18 -->
<!-- q: To avoid deadlocks, every transaction takes its locks in one agreed ___ | one agreed ___ | order | A cycle needs two different orders. -->

<!-- simple: Lock wallets in sorted order so two transfers can never wait on each other. -->
<!-- deep: FOR UPDATE row locks prevent lost updates; a global lock order removes deadlock cycles; test it concurrently. -->

### Durable workflows: steps that survive a crash
Some jobs take longer than a request and must not be lost or repeated: onboarding a new customer (create the organisation, create its database, send a welcome email), a trial that ends in two weeks, a failed payment retried four times over days. A plain function loses its place if the process restarts. A **durable workflow** engine such as Temporal records the result of each finished step, and after a crash it replays the workflow from the start, **skipping every step that already has a recorded result** and carrying on from the first unfinished one. Each step therefore runs to completion once, even though the code runs again.

Two rules follow. The workflow code that decides what comes next must be deterministic (no random numbers, no reading the clock directly), because it is replayed and must make the same choices. The steps that touch the outside world, called activities, may fail and are retried with backoff, so they should be idempotent: a retried "send welcome email" must not send two. Durable workflows pair well with sagas and the outbox: the workflow remembers where it is, and each step stays safe to repeat. They also cost another system to run, so use one when a process spans time, services or retries, not for a single quick call.

- **Replay:** rerun the workflow code, reuse saved step results.
- **Deterministic:** the decision code must behave the same each replay.
- **Activities:** outside actions, retried, so make them idempotent.
- **When:** long, multi-step processes that must survive restarts.

<!-- flow: Start workflow:gear|Step finishes:check|Result saved:disk|Crash:fire|Replay and skip done steps:eye -->
<!-- say: A durable workflow saves each step result. | After a crash it replays and skips finished steps. | Decision code must be deterministic. | Outside steps are retried, so they must be idempotent. -->
<!-- ex: 19 -->
<!-- q: After a crash a durable workflow ___ finished steps instead of running them again | ___ finished steps | skips | It reuses the saved result. -->

<!-- simple: Save each step so a restart carries on instead of starting over. -->
<!-- deep: Replay with recorded results gives once-only steps; keep decisions deterministic and activities idempotent. -->

## Commands and examples
### A booking saga with compensations and idempotency keys
Three steps (flight, hotel, payment) run as local transactions. When payment fails, the completed steps are undone in reverse order, and a retry of an order that already finished changes nothing.
```python
"""A booking saga across three services, with compensations and idempotency keys."""
class Service:
    def __init__(self, name, fail_on=None):
        self.name, self.fail_on, self.state, self.done = name, fail_on, {}, {}
    def do(self, key, order):                      # idempotent: same key, same answer
        if key in self.done:
            return self.done[key]
        if self.fail_on == order:
            raise RuntimeError(f"{self.name} unavailable")
        self.state[order] = "held"
        self.done[key] = f"{self.name}:{order}:held"
        return self.done[key]
    def undo(self, key, order):                    # compensation is idempotent too
        self.state[order] = "released"
        return f"{self.name}:{order}:released"

def run_saga(order, services, ledger):
    completed = []
    for svc in services:
        try:
            ledger.append(svc.do(f"{order}-{svc.name}", order))
            completed.append(svc)
        except RuntimeError as e:
            ledger.append(f"FAILED {e}; compensating {len(completed)} step(s)")
            for done in reversed(completed):       # undo in reverse order
                ledger.append(done.undo(f"{order}-{done.name}-undo", order))
            return "rolled back"
    return "booked"

flight, hotel, pay = Service("flight"), Service("hotel"), Service("payment", fail_on="o2")
log = []
print("o1:", run_saga("o1", [flight, hotel, pay], log))
print("o2:", run_saga("o2", [flight, hotel, pay], log))
print(*log, sep="\n")
print("states:", {s.name: s.state for s in (flight, hotel, pay)})
before = dict(flight.state)
run_saga("o1", [flight, hotel, pay], [])           # a client retry of o1 must not double-book
assert flight.state == before and len(flight.done) == 2
print("retry of o1 changed nothing:", True)
```

**Predict first.** What is the goal of this example: A booking saga with compensations and idempotency keys? <details><summary>Check your prediction</summary>Three steps (flight, hotel, payment) run as local transactions. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;A booking saga across three services, with compensations and ide...</code>
2. Read: <code>self.name, self.fail_on, self.state, self.done = name, fail_on, {}, {}</code>
3. Read: <code>def do(self, key, order):                      # idempotent: same k...</code>
4. Read: <code>return self.done&#91;key&#93;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
def do(self, key, ___):                      # idempotent: same key, same answer
```
<details><summary>Check the blanks</summary><code>order</code></details>

### A five-node cluster split by a partition
The side with three nodes keeps committing, the side with two cannot, and a stale leader from an old term is fenced. After the partition heals every log matches. This is a simulation of the idea, not Raft itself.
```python
"""Majority quorum writes: a 3/2 partition, and a stale leader fenced by its term."""
class Node:
    def __init__(self, i): self.id, self.log, self.term, self.up = i, [], 1, True
nodes = [Node(i) for i in range(5)]
partition = {0, 1, 2}                      # nodes 0-2 can talk to each other; 3-4 are cut off
def write(leader, value, reachable):
    acks = [n for n in nodes if n.id in reachable and n.term <= leader.term]
    if len(acks) * 2 <= len(nodes):        # need a strict majority of ALL nodes
        return f"REJECT {value!r}: only {len(acks)}/5 reachable"
    for n in acks: n.log.append((leader.term, value))
    return f"COMMIT {value!r} on {len(acks)}/5"
print("healthy   :", write(nodes[0], "a", {0, 1, 2, 3, 4}))
print("majority  :", write(nodes[0], "b", partition))
print("minority  :", write(nodes[3], "c", {3, 4}))
print("logs      :", [[v for _, v in n.log] for n in nodes])
for n in nodes[:3]: n.term = 2             # the majority side elected a new leader at term 2
print("old leader:", write(nodes[3], "d", {0, 1, 2, 3, 4}))   # term 1 < term 2: fenced out
nodes[3].term = nodes[4].term = 2
for n in nodes[3:]:                        # heal: followers copy the leader's log
    n.log = list(nodes[0].log)
print("after heal:", [[v for _, v in n.log] for n in nodes])
assert all(n.log == nodes[0].log for n in nodes)
```

**Predict first.** What is the goal of this example: A five-node cluster split by a partition? <details><summary>Check your prediction</summary>The side with three nodes keeps committing, the side with two cannot, and a stale leader from an old term is fenced. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Majority quorum writes: a 3/2 partition, and a stale leader fenc...</code>
2. Read: <code>def __init__(self, i): self.id, self.log, self.term, self.up = i, &#91;...</code>
3. Read: <code>nodes = &#91;Node(i) for i in range(5)&#93;</code>
4. Read: <code>partition = {0, 1, 2}                      # nodes 0-2 can talk to ...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
def __init__(self, i): self.id, self.log, self.term, self.up = i, [], 1, ___
```
<details><summary>Check the blanks</summary><code>True</code></details>

### Reading query plans and measuring LSM write amplification
Real SQLite query plans show a table scan, an index search and then a covering index. A toy LSM counts how many times keys are rewritten during compaction. The B-tree page figure is a back-of-envelope estimate.
```python
"""Query plans with a real SQLite, plus a toy LSM tree that counts its own write amplification."""
import sqlite3, random
db = sqlite3.connect(":memory:")
db.execute("create table orders(id integer primary key, customer int, status text, total real, note text)")
rnd = random.Random(1)
db.executemany("insert into orders(customer,status,total,note) values (?,?,?,?)",
               [(rnd.randrange(2000), rnd.choice("ab"), rnd.random()*100, "x"*50) for _ in range(20000)])
q = "select status, total from orders where customer = 42"
def plan(): return db.execute("explain query plan " + q).fetchall()[0][3]
print("1 no index      :", plan())
db.execute("create index i_cust on orders(customer)")
print("2 plain index   :", plan())
db.execute("create index i_cover on orders(customer, status, total)")
print("3 covering index:", plan())
assert "COVERING" in plan()

class Lsm:
    def __init__(self, mem=100, ratio=4):
        self.mem, self.ratio, self.buf, self.levels, self.user, self.disk = mem, ratio, {}, [], 0, 0
    def put(self, k, v):
        self.user += 1; self.buf[k] = v
        if len(self.buf) >= self.mem: self.flush()
    def flush(self):
        run = dict(self.buf); self.buf = {}; self.disk += len(run)
        i = 0
        while True:
            if i == len(self.levels): self.levels.append({})
            if len(self.levels[i]) + len(run) <= self.mem * self.ratio ** (i + 1):
                if self.levels[i]:                 # merge-rewrite the existing sorted run
                    self.disk += len(self.levels[i]) + len(run)
                self.levels[i] = {**self.levels[i], **run}; return
            run = {**self.levels[i], **run}; self.levels[i] = {}; self.disk += len(run); i += 1
lsm = Lsm()
for n in range(30000): lsm.put(rnd.randrange(10**9), n)
print(f"LSM: wrote {lsm.user} user keys, {lsm.disk} key-writes to disk -> write amplification ~{lsm.disk/lsm.user:.1f}x")
print("B-tree note: changing one 100-byte row rewrites a whole 8192-byte page: ~82x at the page level, plus a WAL copy")
```

**Predict first.** What is the goal of this example: Reading query plans and measuring LSM write amplification? <details><summary>Check your prediction</summary>Real SQLite query plans show a table scan, an index search and then a covering index. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Query plans with a real SQLite, plus a toy LSM tree that counts ...</code>
2. Read: <code>import sqlite3, random</code>
3. Read: <code>db = sqlite3.connect(&quot;:memory:&quot;)</code>
4. Read: <code>db.execute(&quot;create table orders(id integer primary key, customer in...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, random
```
<details><summary>Check the blanks</summary><code>sqlite3</code></details>

### Write-ahead log recovery and snapshot reads
A commit is written to the log first. A reader holding an older snapshot keeps seeing the old value while a new reader sees the new one, and a simulated crash is repaired by replaying the log.
```python
"""Write-ahead log recovery and MVCC snapshots in about 50 lines."""
class Store:
    def __init__(self): self.log, self.versions, self.clock = [], {}, 0
    def commit(self, writes, crash_before_apply=False):
        self.clock += 1; txid = self.clock
        self.log.append(("COMMIT", txid, writes))          # 1. log first (this is the durable fact)
        if crash_before_apply: return txid                  # power cut before the data pages changed
        self._apply(txid, writes); return txid
    def _apply(self, txid, writes):
        for k, v in writes.items(): self.versions.setdefault(k, []).append((txid, v))
    def read(self, k, snapshot):                            # newest version visible to the snapshot
        seen = [v for t, v in self.versions.get(k, []) if t <= snapshot]
        return seen[-1] if seen else None
    def recover(self):
        self.versions = {}
        for _, txid, writes in self.log: self._apply(txid, writes)   # replay the log
s = Store()
s.commit({"balance": 100})
snap = s.clock                                              # a long report starts here
s.commit({"balance": 80})
print("report (snapshot 1) sees:", s.read("balance", snap), "| a new reader sees:", s.read("balance", s.clock))
s.commit({"balance": 50}, crash_before_apply=True)
print("after crash, data pages say:", s.read("balance", s.clock), "(the commit is only in the log)")
s.recover()
print("after replaying the WAL    :", s.read("balance", s.clock))
assert s.read("balance", snap) == 100 and s.read("balance", s.clock) == 50
```

**Predict first.** What is the goal of this example: Write-ahead log recovery and snapshot reads? <details><summary>Check your prediction</summary>A commit is written to the log first. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Write-ahead log recovery and MVCC snapshots in about 50 lines.&quot;&quot;&quot;</code>
2. Read: <code>def __init__(self): self.log, self.versions, self.clock = &#91;&#93;, {}, 0</code>
3. Read: <code>self.clock += 1; txid = self.clock</code>
4. Read: <code>self.log.append((&quot;COMMIT&quot;, txid, writes))          # 1. log first (...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
self.log.append(("COMMIT", txid, ___))          # 1. log first (this is the durable fact)
```
<details><summary>Check the blanks</summary><code>writes</code></details>

### An event-sourced order with ordering, duplicates and a dead-letter list
Events carry a sequence number per order. Duplicates are dropped, an event that arrives early is held until the gap fills, an unknown type goes to the dead-letter list, and the read model rebuilt from the log equals the live one.
```python
"""Event-sourced orders: an append-only log, a rebuildable read model, out-of-order and duplicate events, a dead-letter list."""
import json
log, seen, view, dead, pending, nxt = [], set(), {}, [], {}, {}
def apply(e):
    o = view.setdefault(e["order"], {"status": "none", "total": 0})
    if e["type"] == "created": o.update(status="created")
    elif e["type"] == "item_added": o["total"] += e["price"]
    elif e["type"] == "paid": o.update(status="paid")
    else: raise ValueError("unknown event type " + e["type"])
def handle(e):
    if e["id"] in seen: return "duplicate ignored"         # at-least-once delivery means repeats happen
    k = e["order"]; want = nxt.get(k, 1)
    if e["seq"] > want:                                     # arrived early: park it, do not guess
        pending.setdefault(k, {})[e["seq"]] = e; return f"held (waiting for seq {want})"
    apply(e); seen.add(e["id"]); log.append(e); nxt[k] = want + 1   # a poison event raises before it is logged
    while nxt[k] in pending.get(k, {}):                     # release anything now in order
        nx = pending[k].pop(nxt[k]); apply(nx); seen.add(nx["id"]); log.append(nx); nxt[k] += 1
    return "applied"
E = lambda i, s, t, **kw: {"id": i, "order": "A", "seq": s, "type": t, **kw}
stream = [E("e1", 1, "created"), E("e3", 3, "paid"), E("e2", 2, "item_added", price=30),
          E("e2", 2, "item_added", price=30), E("e4", 4, "refund_requested")]
for e in stream:
    try: print(e["id"], "->", handle(e))
    except ValueError as err: dead.append((e, str(err))); print(e["id"], "-> dead letter:", err)
print("read model :", view)
rebuilt = {}; view_backup, view = view, rebuilt
for e in log: apply(e)
assert rebuilt == view_backup
print("rebuilt from the log equals the live view:", True, "| dead letters:", len(dead))
```

**Predict first.** What is the goal of this example: An event-sourced order with ordering, duplicates and a dead-letter list? <details><summary>Check your prediction</summary>Events carry a sequence number per order. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Event-sourced orders: an append-only log, a rebuildable read mod...</code>
2. Read: <code>import json</code>
3. Read: <code>log, seen, view, dead, pending, nxt = &#91;&#93;, set(), {}, &#91;&#93;, {}, {}</code>
4. Read: <code>o = view.setdefault(e&#91;&quot;order&quot;&#93;, {&quot;status&quot;: &quot;none&quot;, &quot;total&quot;: 0})</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>json</code></details>

### A consumer group, a crash before commit and an idempotent sink
Two consumers share three partitions and one dies, so the survivor takes over. A crash between the side effect and the offset commit produces a duplicate unless the sink remembers what it applied.
```python
"""A consumer group: partitions, committed offsets, a crash between 'process' and 'commit', and an idempotent sink."""
partitions = {p: [f"p{p}-m{i}" for i in range(4)] for p in range(3)}      # 3 partitions, 4 messages each
def assign(consumers): return {p: consumers[p % len(consumers)] for p in partitions}   # simple round-robin
print("2 consumers      :", assign(["A", "B"]))
print("B dies, rebalance:", assign(["A"]), "(A now owns every partition and resumes from the committed offsets)")
def run(dedup, crash=(1, 2), commit_every=2):
    committed = {p: 0 for p in partitions}; sink, seen, crashed = [], set(), False
    for p, msgs in partitions.items():
        pos = committed[p]
        while pos < len(msgs):
            if not dedup or (p, pos) not in seen:
                sink.append(msgs[pos]); seen.add((p, pos))                 # the side effect happens first
            if (p, pos) == crash and not crashed:                          # crash AFTER the effect, BEFORE the commit
                crashed = True; pos = committed[p]; continue               # restart from the last committed offset
            pos += 1
            if pos % commit_every == 0: committed[p] = pos                 # offsets are saved every 2 messages
    return sink
plain, safe = run(False), run(True)
print(f"at-least-once, no dedup: {len(plain)} effects for 12 messages (duplicates: {len(plain)-len(set(plain))})")
print(f"same crash, idempotent : {len(safe)} effects for 12 messages (duplicates: {len(safe)-len(set(safe))})")
assert len(safe) == 12 and len(plain) == 13
```

**Predict first.** What is the goal of this example: A consumer group, a crash before commit and an idempotent sink? <details><summary>Check your prediction</summary>Two consumers share three partitions and one dies, so the survivor takes over. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;A consumer group: partitions, committed offsets, a crash between...</code>
2. Read: <code>partitions = {p: &#91;f&quot;p{p}-m{i}&quot; for i in range(4)&#93; for p in range(3)...</code>
3. Read: <code>def assign(consumers): return {p: consumers&#91;p % len(consumers)&#93; for...</code>
4. Read: <code>print(&quot;2 consumers      :&quot;, assign(&#91;&quot;A&quot;, &quot;B&quot;&#93;))</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
print("2 consumers      :", ___(["A", "B"]))
```
<details><summary>Check the blanks</summary><code>assign</code></details>

### Protobuf wire format written by hand
Tags, varints, ZigZag numbers and length-delimited fields are encoded with a few lines of Python, compared with JSON size, and an old reader skips fields it does not know.
```python
"""Protobuf's wire format by hand: varints, field tags, ZigZag, and skipping a field we do not know."""
import json
def varint(n):
    out = bytearray()
    while True:
        b = n & 0x7F; n >>= 7
        out.append(b | (0x80 if n else 0))
        if not n: return bytes(out)
def read_varint(buf, i):
    n = shift = 0
    while True:
        b = buf[i]; i += 1; n |= (b & 0x7F) << shift; shift += 7
        if not b & 0x80: return n, i
zigzag = lambda n: (n << 1) ^ (n >> 63)
def field_varint(num, n): return varint(num << 3 | 0) + varint(n)
def field_bytes(num, data): return varint(num << 3 | 2) + varint(len(data)) + data
assert field_varint(1, 150) == bytes([0x08, 0x96, 0x01])      # the documented example
msg = field_varint(1, 150) + field_bytes(2, b"lagos") + field_varint(3, zigzag(-5)) + field_varint(9, 7)
print("wire bytes:", msg.hex(), f"({len(msg)} bytes)")
as_json = json.dumps({"id": 150, "city": "lagos", "delta": -5, "extra": 7}, separators=(",", ":"))
print("same data as JSON:", len(as_json), "bytes ->", as_json)
def decode(buf, known):
    i, out = 0, {}
    while i < len(buf):
        tag, i = read_varint(buf, i); num, wt = tag >> 3, tag & 7
        if wt == 0: v, i = read_varint(buf, i)
        elif wt == 2: ln, i = read_varint(buf, i); v, i = buf[i:i+ln], i + ln
        else: raise ValueError("wire type not handled in this sketch")
        if num in known: out[known[num]] = v          # unknown fields are skipped, not errors
    return out
old_reader = {1: "id", 2: "city"}                       # an old client that never heard of fields 3 and 9
print("old client reads:", decode(msg, old_reader))
assert decode(msg, old_reader) == {"id": 150, "city": b"lagos"}
```

**Predict first.** What is the goal of this example: Protobuf wire format written by hand? <details><summary>Check your prediction</summary>Tags, varints, ZigZag numbers and length-delimited fields are encoded with a few lines of Python, compared with JSON size, and an old reader skips fields it does not know. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Protobuf&#x27;s wire format by hand: varints, field tags, ZigZag, and...</code>
2. Read: <code>import json</code>
3. Read: <code>out = bytearray()</code>
4. Read: <code>b = n &amp; 0x7F; n &gt;&gt;= 7</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>json</code></details>

### A cache stampede, single-flight and TTL jitter
Forty threads ask for one expired key. Without protection the database is called forty times; with single-flight it is called once. Jitter then spreads expiry times.
```python
"""A cache stampede: 40 threads miss on the same slow key. Single-flight makes it one database call."""
import threading, time, random
def run(single_flight):
    cache, calls, lock, inflight = {}, [0], threading.Lock(), {}
    def slow_db(key):
        calls[0] += 1; time.sleep(0.05); return f"value-of-{key}"
    def get(key):
        if key in cache: return cache[key]
        if not single_flight:
            cache[key] = slow_db(key); return cache[key]
        with lock:
            ev = inflight.get(key); leader = ev is None
            if leader: inflight[key] = ev = threading.Event()
        if leader:
            cache[key] = slow_db(key); ev.set()
        else: ev.wait()
        return cache[key]
    ts = [threading.Thread(target=get, args=("hot",)) for _ in range(40)]
    [t.start() for t in ts]; [t.join() for t in ts]
    return calls[0]
print("without single-flight: database calls =", run(False))
print("with single-flight   : database calls =", run(True))
assert run(True) == 1
rnd = random.Random(7)
ttls = [3600 + rnd.randint(-360, 360) for _ in range(5)]
print("TTL with +/-10% jitter so entries do not all expire together:", ttls)
```

**Predict first.** What is the goal of this example: A cache stampede, single-flight and TTL jitter? <details><summary>Check your prediction</summary>Forty threads ask for one expired key. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;A cache stampede: 40 threads miss on the same slow key. Single-f...</code>
2. Read: <code>import threading, time, random</code>
3. Read: <code>cache, calls, lock, inflight = {}, &#91;0&#93;, threading.Lock(), {}</code>
4. Read: <code>calls&#91;0&#93; += 1; time.sleep(0.05); return f&quot;value-of-{key}&quot;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, time, random
```
<details><summary>Check the blanks</summary><code>threading</code></details>

### Ten thousand requests through a pool of twenty
A semaphore limits concurrent work and a bounded queue rejects overflow, so peak connections stay at twenty. The unbounded version opens ten thousand.
```python
"""10,000 requests, 20 database connections: a semaphore pool and a bounded queue give backpressure."""
import asyncio, time
async def main():
    POOL, REQUESTS = 20, 10000
    sem, live, peak, done, rejected = asyncio.Semaphore(POOL), [0], [0], [0], [0]
    async def query():
        async with sem:                                   # at most POOL connections are ever in use
            live[0] += 1; peak[0] = max(peak[0], live[0])
            await asyncio.sleep(0.002); live[0] -= 1; done[0] += 1
    q = asyncio.Queue(maxsize=200)                        # bounded: a full queue means "slow down"
    async def worker():
        while True:
            await q.get(); await query(); q.task_done()
    workers = [asyncio.create_task(worker()) for _ in range(POOL)]
    t0 = time.perf_counter()
    for _ in range(REQUESTS):
        try: q.put_nowait(1)
        except asyncio.QueueFull:
            rejected[0] += 1; await asyncio.sleep(0.001)  # shed or wait; here we wait then retry once
            await q.put(1)
    await q.join(); [w.cancel() for w in workers]
    print(f"{done[0]} requests done, peak connections in use = {peak[0]} (limit {POOL}), times the queue was full = {rejected[0]}")
    print(f"elapsed {time.perf_counter()-t0:.1f}s; throughput is bounded by pool/latency = {POOL/0.002:.0f}/s")
    assert peak[0] <= POOL and done[0] == REQUESTS
    naive = [0]
    async def naive_one():
        naive[0] += 1; await asyncio.sleep(0.01)
    await asyncio.gather(*(naive_one() for _ in range(REQUESTS)))
    print(f"unbounded gather opened {naive[0]} 'connections' at once; a Postgres default of 100 would refuse most of them")
asyncio.run(main())
```

**Predict first.** What is the goal of this example: Ten thousand requests through a pool of twenty? <details><summary>Check your prediction</summary>A semaphore limits concurrent work and a bounded queue rejects overflow, so peak connections stay at twenty. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;10,000 requests, 20 database connections: a semaphore pool and a...</code>
2. Read: <code>import asyncio, time</code>
3. Read: <code>POOL, REQUESTS = 20, 10000</code>
4. Read: <code>sem, live, peak, done, rejected = asyncio.Semaphore(POOL), &#91;0&#93;, &#91;0&#93;...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, time
```
<details><summary>Check the blanks</summary><code>asyncio</code></details>

### Expand, backfill and contract on a live table
A column is split in two without ever breaking the old application version: add, dual write, backfill in batches, switch reads and finally drop the old column.
```python
"""Expand / migrate / contract on a live table, with the OLD app version checked at every step."""
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("create table users(id integer primary key, name text not null)")
db.executemany("insert into users(name) values (?)", [("Ada Lovelace",), ("Grace Hopper",), ("Linus",)])
old_app = lambda: [r[0] for r in db.execute("select name from users order by id")]   # v1 reads `name`
def old_insert(n): db.execute("insert into users(name) values (?)", (n,))
base = old_app()

db.execute("alter table users add column first_name text")        # EXPAND: add, nullable, nothing removed
db.execute("alter table users add column last_name text")
assert old_app() == base; print("1 expand       : v1 still reads", len(old_app()), "rows")

def split(n): a, _, b = n.partition(" "); return a, b            # v2 writes BOTH shapes (dual write)
def new_insert(n): f, l = split(n); db.execute("insert into users(name,first_name,last_name) values (?,?,?)", (n, f, l))
new_insert("Alan Turing"); old_insert("Barbara Liskov")           # old and new app versions run side by side
print("2 dual write   : v1 and v2 both inserting; v1 rows have first_name NULL")

while True:                                                        # BACKFILL in small batches, never one giant lock
    rows = db.execute("select id,name from users where first_name is null limit 2").fetchall()
    if not rows: break
    for i, n in rows: f, l = split(n); db.execute("update users set first_name=?, last_name=? where id=?", (f, l, i))
    db.commit()
print("3 backfill     : remaining NULLs =", db.execute("select count(*) from users where first_name is null").fetchone()[0])
assert db.execute("select count(*) from users where first_name is null").fetchone()[0] == 0
print("4 switch reads : v2 reads", [r[0] for r in db.execute("select first_name from users order by id")])
db.execute("update users set name = first_name || ' ' || last_name where last_name != ''")   # keep `name` valid for v1 until it is gone
print("5 retire v1, then CONTRACT: drop the old column only after nothing reads it")
db.execute("alter table users drop column name")
print("   columns now:", [r[1] for r in db.execute("pragma table_info(users)")])
```

**Predict first.** What is the goal of this example: Expand, backfill and contract on a live table? <details><summary>Check your prediction</summary>A column is split in two without ever breaking the old application version: add, dual write, backfill in batches, switch reads and finally drop the old column. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Expand / migrate / contract on a live table, with the OLD app ve...</code>
2. Read: <code>import sqlite3</code>
3. Read: <code>db = sqlite3.connect(&quot;:memory:&quot;)</code>
4. Read: <code>db.execute(&quot;create table users(id integer primary key, name text no...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>sqlite3</code></details>

### Moving keys when a node is added, and a hot tenant
Mod-N placement moves about four fifths of the keys when going from four to five nodes; a consistent-hash ring with virtual nodes moves about one fifth. One huge tenant still overloads its shard.
```python
"""Adding a node: how many keys move with mod-N hashing versus a consistent-hash ring; and a hot tenant."""
import hashlib, bisect
h = lambda s: int(hashlib.md5(str(s).encode()).hexdigest(), 16)
keys = [f"tenant-{i}" for i in range(20000)]
def mod_assign(n): return {k: h(k) % n for k in keys}
a, b = mod_assign(4), mod_assign(5)
print(f"mod-N : 4 -> 5 nodes moves {sum(a[k]!=b[k] for k in keys)/len(keys):.0%} of keys")
class Ring:
    def __init__(self, nodes, vnodes=100):
        self.ring = sorted((h(f"{n}#{v}"), n) for n in nodes for v in range(vnodes)); self.pts = [p for p, _ in self.ring]
    def node(self, k): return self.ring[bisect.bisect(self.pts, h(k)) % len(self.ring)][1]
r4, r5 = Ring(range(4)), Ring(range(5))
moved = sum(r4.node(k) != r5.node(k) for k in keys) / len(keys)
print(f"ring  : 4 -> 5 nodes moves {moved:.0%} of keys (ideal 1/5 = 20%)")
assert moved < 0.3
load = {}
for k in keys: load[r5.node(k)] = load.get(r5.node(k), 0) + 1
print("keys per node:", sorted(load.values()))
rows = {k: 1 for k in keys}; rows["tenant-7"] = 50000            # one tenant is huge
per = {}
for k, n in rows.items(): per[r5.node(k)] = per.get(r5.node(k), 0) + n
print("rows per node with one 50,000-row tenant:", sorted(per.values()), "-> sharding by tenant cannot split a hot tenant")
```

**Predict first.** What is the goal of this example: Moving keys when a node is added, and a hot tenant? <details><summary>Check your prediction</summary>Mod-N placement moves about four fifths of the keys when going from four to five nodes; a consistent-hash ring with virtual nodes moves about one fifth. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Adding a node: how many keys move with mod-N hashing versus a co...</code>
2. Read: <code>import hashlib, bisect</code>
3. Read: <code>h = lambda s: int(hashlib.md5(str(s).encode()).hexdigest(), 16)</code>
4. Read: <code>keys = &#91;f&quot;tenant-{i}&quot; for i in range(20000)&#93;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, bisect
```
<details><summary>Check the blanks</summary><code>hashlib</code></details>

### Error budgets, burn-rate alerts and why percentiles cannot be averaged
The budget for 99.9% over thirty days is about 43 minutes. A two-window burn-rate rule fires during a simulated incident, and averaging two hosts' p99 values gives a wrong answer.
```python
"""Error budgets, burn-rate paging, and why you cannot average p99s."""
import random
slo, days = 0.999, 30
budget_min = (1 - slo) * days * 24 * 60
print(f"99.9% over {days} days allows {budget_min:.1f} minutes of full outage")
for window_h, pct in ((1, 2), (6, 5), (72, 10)):                   # the workbook's page/ticket tiers
    burn = pct / 100 * days * 24 / window_h
    print(f"  burning {pct}% of the budget in {window_h}h means a burn rate of {burn:.1f}x the sustainable pace")
rnd = random.Random(3)
errs = [0.0005] * 300 + [0.05] * 40 + [0.0005] * 80                # error ratio per minute: a 40-minute incident
def page(errs, t, long_m, short_m, burn):                          # BOTH windows must exceed the threshold
    avg = lambda w: sum(errs[max(0, t-w+1):t+1]) / min(w, t+1)
    return avg(long_m) > burn * (1 - slo) and avg(short_m) > burn * (1 - slo)
fired = [t for t in range(len(errs)) if page(errs, t, 60, 5, 14.4)]
print(f"alert fires at minute {fired[0]} and clears at minute {fired[-1]+1} (incident ran minutes 300-339)")
def p99(xs): s = sorted(xs); return s[int(0.99 * len(s)) - 1]
fast = [rnd.gauss(50, 5) for _ in range(9900)]; slow = [rnd.gauss(400, 40) for _ in range(100)]
print(f"p99 of fast host {p99(fast):.0f} ms, slow host {p99(slow):.0f} ms; average of the two = {(p99(fast)+p99(slow))/2:.0f} ms")
print(f"true p99 of all requests together = {p99(fast+slow):.0f} ms  (merge the samples or histograms, never average percentiles)")
```

**Predict first.** What is the goal of this example: Error budgets, burn-rate alerts and why percentiles cannot be averaged? <details><summary>Check your prediction</summary>The budget for 99.9% over thirty days is about 43 minutes. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Error budgets, burn-rate paging, and why you cannot average p99s...</code>
2. Read: <code>import random</code>
3. Read: <code>slo, days = 0.999, 30</code>
4. Read: <code>budget_min = (1 - slo) * days * 24 * 60</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>random</code></details>

### Propagating a trace context and finding the bottleneck
Three services pass a traceparent-style header so five spans share one trace id; ranking by self time points at the database, not the gateway.
```python
"""Trace-context propagation across three services, then finding the bottleneck by self time."""
import secrets, time
spans = []
def new_span(trace, parent, name): return {"trace": trace, "id": secrets.token_hex(8), "parent": parent, "name": name, "ms": 0.0}
def header(s): return f"00-{s['trace']}-{s['id']}-01"                       # W3C traceparent
def parse(h): v, t, p, f = h.split("-"); assert len(t) == 32 and len(p) == 16; return t, p
def service(name, work_ms, incoming, calls=()):
    trace, parent = parse(incoming) if incoming else (secrets.token_hex(16), None)
    s = new_span(trace, parent, name); spans.append(s); t0 = s["ms"] = work_ms   # own work
    for fn in calls: s["ms"] += fn(header(s))                                    # child latency adds on
    return s["ms"]
db      = lambda h: service("db", 120, h)
cache   = lambda h: service("cache", 3, h)
catalog = lambda h: service("catalog", 10, h, [cache, db])
payment = lambda h: service("payment", 15, h)
total = service("gateway", 5, None, [catalog, payment])
byid = {s["id"]: s for s in spans}
print(f"request took {total:.0f} ms; all {len(spans)} spans share trace id {spans[0]['trace'][:8]}...")
for s in spans:
    kids = sum(c["ms"] for c in spans if c["parent"] == s["id"])
    s["self"] = s["ms"] - kids
for s in sorted(spans, key=lambda s: -s["self"]): print(f"  {s['name']:8} total {s['ms']:6.0f} ms   self {s['self']:6.0f} ms")
assert len({s["trace"] for s in spans}) == 1
```

**Predict first.** What is the goal of this example: Propagating a trace context and finding the bottleneck? <details><summary>Check your prediction</summary>Three services pass a traceparent-style header so five spans share one trace id; ranking by self time points at the database, not the gateway. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Trace-context propagation across three services, then finding th...</code>
2. Read: <code>import secrets, time</code>
3. Read: <code>spans = &#91;&#93;</code>
4. Read: <code>def new_span(trace, parent, name): return {&quot;trace&quot;: trace, &quot;id&quot;: se...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, time
```
<details><summary>Check the blanks</summary><code>secrets</code></details>

### Finding a memory leak and a hot function
tracemalloc snapshot differences point at the unbounded cache line, and cProfile shows that the slow summation dominates while the closed form is negligible.
```python
"""Finding a memory leak with tracemalloc snapshots, and the hot function with cProfile."""
import tracemalloc, cProfile, pstats, io
_cache = {}                                   # the bug: entries are added and never evicted
def handle(i): _cache[i] = bytearray(1000); return len(_cache)
tracemalloc.start()
for i in range(200): handle(i)
before = tracemalloc.take_snapshot()
for i in range(200, 5200): handle(i)
after = tracemalloc.take_snapshot()
top = after.compare_to(before, "lineno")[0]
print(f"growth: {top.size_diff/1e6:.1f} MB in {top.count_diff} new objects at {top.traceback[0].filename.split('/')[-1]}:{top.traceback[0].lineno}")
assert top.size_diff > 4_000_000
_cache.clear()
def slow_sum(n): return sum(i * i for i in range(n))
def fast_sum(n): return n * (n - 1) * (2 * n - 1) // 6
def endpoint():
    for _ in range(30): slow_sum(20000)
    for _ in range(30): fast_sum(20000)
pr = cProfile.Profile(); pr.enable(); endpoint(); pr.disable()
st = pstats.Stats(pr, stream=io.StringIO())
cum = {name: round(v[3], 4) for (f, l, name), v in st.stats.items() if name in ("slow_sum", "fast_sum")}
print("cumulative seconds by function:", cum)
assert cum["slow_sum"] > 10 * cum["fast_sum"]
print("fix the bounded-cache bug with an LRU (functools.lru_cache(maxsize=1000)) and re-run the snapshot diff")
```

**Predict first.** What is the goal of this example: Finding a memory leak and a hot function? <details><summary>Check your prediction</summary>tracemalloc snapshot differences point at the unbounded cache line, and cProfile shows that the slow summation dominates while the closed form is negligible. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Finding a memory leak with tracemalloc snapshots, and the hot fu...</code>
2. Read: <code>import tracemalloc, cProfile, pstats, io</code>
3. Read: <code>_cache = {}                                   # the bug: entries ar...</code>
4. Read: <code>def handle(i): _cache&#91;i&#93; = bytearray(1000); return len(_cache)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, cProfile, pstats, io
```
<details><summary>Check the blanks</summary><code>tracemalloc</code></details>

### Tenant isolation: scoped queries, a test and row-level security
A repository that always adds the tenant filter, a test that proves isolation in both directions, and the Postgres row-level security statements shown for reference (not run here).
```python
"""Tenant isolation: a scoped repository, a test that catches a forgotten filter, and the Postgres row-level-security SQL (not run here)."""
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("create table docs(id integer primary key, tenant_id int not null, title text)")
db.executemany("insert into docs(tenant_id,title) values (?,?)", [(1, "acme plan"), (1, "acme budget"), (2, "globex secrets")])
class Repo:                                           # every query is built here, so the tenant filter cannot be forgotten
    def __init__(self, tenant): self.t = tenant
    def titles(self): return [r[0] for r in db.execute("select title from docs where tenant_id = ?", (self.t,))]
    def insert(self, title): db.execute("insert into docs(tenant_id,title) values (?,?)", (self.t, title))
print("tenant 1 sees:", Repo(1).titles())
leaky = [r[0] for r in db.execute("select title from docs")]           # what a forgotten WHERE does
print("a query that forgot the filter returns", len(leaky), "rows, including:", [x for x in leaky if "globex" in x])
def test_no_cross_tenant_reads():
    for t, other in ((1, 2), (2, 1)):
        assert not set(Repo(t).titles()) & set(Repo(other).titles())
test_no_cross_tenant_reads(); print("isolation test passed for both directions")
print("""
-- Postgres, enforced by the database even when application code forgets the filter (documented behaviour; not run here):
ALTER TABLE docs ENABLE ROW LEVEL SECURITY;
ALTER TABLE docs FORCE ROW LEVEL SECURITY;            -- the table owner is subject to it too
CREATE POLICY tenant_isolation ON docs
  USING (tenant_id = current_setting('app.tenant_id')::int)
  WITH CHECK (tenant_id = current_setting('app.tenant_id')::int);
-- per request, inside the transaction:  SET LOCAL app.tenant_id = '1';   (connect as a role that is not a superuser)
""")
```

**Predict first.** What is the goal of this example: Tenant isolation: scoped queries, a test and row-level security? <details><summary>Check your prediction</summary>A repository that always adds the tenant filter, a test that proves isolation in both directions, and the Postgres row-level security statements shown for reference (not run here). Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Tenant isolation: a scoped repository, a test that catches a for...</code>
2. Read: <code>import sqlite3</code>
3. Read: <code>db = sqlite3.connect(&quot;:memory:&quot;)</code>
4. Read: <code>db.execute(&quot;create table docs(id integer primary key, tenant_id int...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>sqlite3</code></details>

### Threads, asyncio and processes on I/O-bound and CPU-bound work
Eight waiting tasks and four heavy computations, run serially, with threads, with asyncio and with processes. Save it as `concurrency.py`.
```python
"""I/O-bound work gains from threads and asyncio; CPU-bound work does not gain from threads in CPython (the GIL)."""
import asyncio, multiprocessing, sys, time
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor

def io_task(_):
    time.sleep(0.2)                                   # waiting for a network reply: the CPU is idle

def cpu_task(n):
    total = 0
    for i in range(n):
        total += i * i                                # pure computation: the CPU is busy
    return total

def timed(fn, *args):
    t = time.perf_counter(); out = fn(*args); return time.perf_counter() - t, out

def serial_io():   [io_task(i) for i in range(8)]
def threaded_io():
    with ThreadPoolExecutor(8) as ex: list(ex.map(io_task, range(8)))
async def _gather(): await asyncio.gather(*[asyncio.sleep(0.2) for _ in range(8)])
def async_io():    asyncio.run(_gather())

t_serial, _ = timed(serial_io); t_threads, _ = timed(threaded_io); t_async, _ = timed(async_io)
print(f"I/O  8 tasks: serial {t_serial:.2f}s  threads {t_threads:.2f}s  asyncio {t_async:.2f}s")
assert t_threads < t_serial / 3 and t_async < t_serial / 3

N = 5_000_000
def serial_cpu():   return [cpu_task(N) for _ in range(4)]
def threaded_cpu():
    with ThreadPoolExecutor(4) as ex: return list(ex.map(cpu_task, [N] * 4))
def process_cpu():
    ctx = multiprocessing.get_context("fork")         # Linux and macOS; Windows needs the spawn method and a main guard
    with ProcessPoolExecutor(4, mp_context=ctx) as ex: return list(ex.map(cpu_task, [N] * 4))

t1, r1 = timed(serial_cpu); t2, r2 = timed(threaded_cpu); t3, r3 = timed(process_cpu)
gil = getattr(sys, "_is_gil_enabled", lambda: True)()
print(f"CPU  4 tasks: serial {t1:.2f}s  threads {t2:.2f}s  processes {t3:.2f}s  (GIL enabled: {gil})")
assert r1 == r2 == r3                                  # same answers whichever way they ran
if gil:
    assert t2 > t1 * 0.7                               # threads cannot run Python bytecode in parallel
```

**Predict first.** What is the goal of this example: Threads, asyncio and processes on I/O-bound and CPU-bound work? <details><summary>Check your prediction</summary>Eight waiting tasks and four heavy computations, run serially, with threads, with asyncio and with processes. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;I/O-bound work gains from threads and asyncio; CPU-bound work do...</code>
2. Read: <code>import asyncio, multiprocessing, sys, time</code>
3. Read: <code>from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor</code>
4. Read: <code>time.sleep(0.2)                                   # waiting for a n...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, multiprocessing, sys, time
```
<details><summary>Check the blanks</summary><code>asyncio</code></details>

### An LSM read path with Bloom filters, tombstones and compaction
Counts segment reads for absent keys with and without Bloom filters and shows compaction dropping deleted keys. Save it as `bloom_lsm.py`.
```python
"""A tiny LSM store: a memtable, sorted immutable segments, tombstones for deletes,
and a Bloom filter that lets a read skip segments that cannot contain the key."""
import hashlib, math

class Bloom:
    def __init__(self, n, fp=0.01):
        self.m = max(8, int(-n * math.log(fp) / math.log(2) ** 2))      # bits for n keys at the target false-positive rate
        self.k = max(1, round(self.m / n * math.log(2)))                # number of hash functions
        self.bits = bytearray(self.m)
    def _slots(self, key):                             # k independent hashes: the same key always lands on the same bits
        return [int.from_bytes(hashlib.sha256(f"{i}|{key}".encode()).digest()[:8], "big") % self.m for i in range(self.k)]
    def add(self, key):
        for s in self._slots(key): self.bits[s] = 1
    def might_contain(self, key):                      # False means definitely absent; True means maybe present
        return all(self.bits[s] for s in self._slots(key))

TOMB = object()                                        # a delete is written as a marker, never in place

class Segment:
    def __init__(self, items):
        self.data = dict(sorted(items.items())); self.bloom = Bloom(len(items))
        for k in self.data: self.bloom.add(k)

class LSM:
    def __init__(self, limit=50):
        self.mem, self.segs, self.limit, self.segment_reads = {}, [], limit, 0
    def put(self, k, v):
        self.mem[k] = v
        if len(self.mem) >= self.limit: self.flush()
    def delete(self, k): self.put(k, TOMB)
    def flush(self):
        if self.mem: self.segs.insert(0, Segment(self.mem)); self.mem = {}      # newest segment first
    def get(self, k):
        if k in self.mem: v = self.mem[k]; return None if v is TOMB else v
        for seg in self.segs:
            if not seg.bloom.might_contain(k): continue                          # skipped without reading the segment
            self.segment_reads += 1
            if k in seg.data: v = seg.data[k]; return None if v is TOMB else v
        return None
    def compact(self):
        self.flush(); merged = {}
        for seg in reversed(self.segs): merged.update(seg.data)                  # oldest first, so the newest value wins
        merged = {k: v for k, v in merged.items() if v is not TOMB}              # tombstones can go: all segments merged
        self.segs = [Segment(merged)] if merged else []

db = LSM()
for i in range(400): db.put(f"user{i}", i)
db.delete("user3"); db.put("user7", 700)
assert db.get("user7") == 700 and db.get("user3") is None and db.get("user399") == 399
print("segments:", len(db.segs), "| each Bloom filter:", db.segs[0].bloom.m, "bits,", db.segs[0].bloom.k, "hashes for 50 keys")
db.segment_reads = 0
absent = [f"ghost{i}" for i in range(500)]
assert all(db.get(k) is None for k in absent)
no_bloom = 500 * len(db.segs)
print(f"500 misses: {db.segment_reads} segment reads with Bloom filters, {no_bloom} without")
assert db.segment_reads < no_bloom * 0.03             # about 1% of checks are false positives
db.compact()
assert len(db.segs) == 1 and db.get("user3") is None and db.get("user7") == 700 and TOMB not in db.segs[0].data.values()
print("after compaction:", len(db.segs), "segment,", len(db.segs[0].data), "live keys")
assert len(db.segs[0].data) == 399                          # 400 keys minus the deleted user3
```

**Predict first.** What is the goal of this example: An LSM read path with Bloom filters, tombstones and compaction? <details><summary>Check your prediction</summary>Counts segment reads for absent keys with and without Bloom filters and shows compaction dropping deleted keys. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;A tiny LSM store: a memtable, sorted immutable segments, tombsto...</code>
2. Read: <code>and a Bloom filter that lets a read skip segments that cannot conta...</code>
3. Read: <code>import hashlib, math</code>
4. Read: <code>self.m = max(8, int(-n * math.log(fp) / math.log(2) ** 2))      # b...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
"""A tiny LSM store: a ___, sorted immutable segments, tombstones for deletes,
```
<details><summary>Check the blanks</summary><code>memtable</code></details>

### Wall-clock last-write-wins, a Lamport clock and a fencing token
A fast clock wins with the older value, Lamport counters order events and a paused client is rejected. Save it as `be_clocks.py`.
```python
"""Wall clocks disagree, so last-write-wins by timestamp can keep the older write.
A Lamport clock orders events by causality, and a fencing token stops a paused client from writing late."""

class Node:
    def __init__(self, name, skew): self.name, self.skew, self.lamport = name, skew, 0
    def wall(self, true_time): return true_time + self.skew           # this machine's clock is off by 'skew' seconds
    def event(self): self.lamport += 1; return self.lamport
    def receive(self, stamp): self.lamport = max(self.lamport, stamp) + 1; return self.lamport

a, b = Node("A", skew=0), Node("B", skew=-3)                          # B's clock runs 3 seconds behind
write_a = ("v1", a.wall(100))                                        # true time 100
write_b = ("v2", b.wall(101))                                        # true time 101: later, but B's clock reads 98
winner = max([write_a, write_b], key=lambda w: w[1])
print("last-write-wins by wall clock keeps:", winner[0], "(the newer write was v2)")
assert winner[0] == "v1"

sent = a.event()                                                      # A writes, then sends a message carrying its counter
b.receive(sent)
reply = b.event()                                                     # B's next event is ordered after the message it saw
assert reply > sent
print("Lamport counters: A sent", sent, "-> B's next event is", reply)

class Storage:
    def __init__(self): self.max_token, self.value = 0, None
    def write(self, token, value):
        if token < self.max_token: return False                       # a newer lock holder exists
        self.max_token, self.value = token, value
        return True

class LockService:
    def __init__(self): self.token = 0
    def acquire(self): self.token += 1; return self.token

locks, store = LockService(), Storage()
t1 = locks.acquire()                                                  # client 1 gets the lock
# ...client 1 checks "do I still hold the lock?", then its process pauses for 20 s (garbage collection, swap, a VM freeze)...
t2 = locks.acquire()                                                  # the lease expired, so client 2 gets the lock
assert store.write(t2, "client 2 writes")
late = store.write(t1, "client 1 wakes up and writes")
print("late write from the paused client accepted?", late, "-> value stays:", store.value)
assert late is False and store.value == "client 2 writes"
```

**Predict first.** What is the goal of this example: Wall-clock last-write-wins, a Lamport clock and a fencing token? <details><summary>Check your prediction</summary>A fast clock wins with the older value, Lamport counters order events and a paused client is rejected. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Wall clocks disagree, so last-write-wins by timestamp can keep t...</code>
2. Read: <code>A Lamport clock orders events by causality, and a fencing token sto...</code>
3. Read: <code>def __init__(self, name, skew): self.name, self.skew, self.lamport ...</code>
4. Read: <code>def wall(self, true_time): return true_time + self.skew           #...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
"""Wall ___ disagree, so last-write-wins by timestamp can keep the older write.
```
<details><summary>Check the blanks</summary><code>clocks</code></details>

### Two opposite transfers with and without lock ordering
Two threads move money in opposite directions between two wallets. First they lock in arrival order, then in sorted order. Save it as `lock_order.py`.
```python
import threading

wallets = {"alice": 100, "bob": 100}
locks = {name: threading.Lock() for name in wallets}


def transfer(src, dst, amount, ordered, barrier=None):
    first, second = (sorted([src, dst]) if ordered else [src, dst])
    if not locks[first].acquire(timeout=1):
        return "stuck"
    try:
        if barrier:
            try:
                barrier.wait(timeout=1)
            except threading.BrokenBarrierError:
                pass
        if not locks[second].acquire(timeout=0.3):
            return "deadlock (gave up waiting)"
        try:
            wallets[src] -= amount
            wallets[dst] += amount
            return "ok"
        finally:
            locks[second].release()
    finally:
        locks[first].release()


def run(ordered):
    wallets.update(alice=100, bob=100)
    barrier = threading.Barrier(2)
    out = {}
    t1 = threading.Thread(target=lambda: out.update(a=transfer("alice", "bob", 10, ordered, barrier)))
    t2 = threading.Thread(target=lambda: out.update(b=transfer("bob", "alice", 10, ordered, barrier)))
    t1.start(); t2.start(); t1.join(); t2.join()
    return out, sum(wallets.values())


for ordered in (False, True):
    out, total = run(ordered)
    print("sorted lock order" if ordered else "arrival order    ", out, "total", total)

out, _ = run(False)
assert "deadlock (gave up waiting)" in out.values()
out, total = run(True)
assert set(out.values()) == {"ok"} and total == 200 and wallets == {"alice": 100, "bob": 100}
```

**Predict first.** With arrival-order locking, what happens, and what happens to the total money? What changes when locks are taken in sorted order? <details><summary>Check your prediction</summary>In arrival order the threads each hold one wallet and wait for the other, so one gives up with "deadlock (gave up waiting)" after its timeout (which one varies from run to run); the total stays 200 because the failed transfer changed nothing. In sorted order both succeed and the wallets end where they started. Run it to confirm.</details>

**Trace it.**
1. Each thread locks its first wallet; the barrier makes both reach that point together.
2. With `ordered=False` thread one holds alice and wants bob, while thread two holds bob and wants alice, so each waits on the other.
3. The 0.3 second timeout stands in for the database aborting one transaction, and one transfer reports a deadlock.
4. With `ordered=True` both lock `alice` then `bob`; the second simply waits for the first to finish, and both succeed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
first, second = (___([src, dst]) if ordered else [src, dst])
```
<details><summary>Check the blanks</summary><code>sorted</code></details>

### A workflow that resumes after a crash
Each step saves its result to a log file; a crash in the last step is followed by a restart. Save it as `durable_steps.py`.
```python
import json
import os
import tempfile

LOG = os.path.join(tempfile.mkdtemp(), "workflow.json")
calls = []


class Crash(Exception):
    pass


def load():
    return json.load(open(LOG)) if os.path.exists(LOG) else {}


def run_step(name, fn, crash_at=None):
    log = load()
    if name in log:
        return log[name]  # finished before the crash: replay the saved result
    if crash_at == name:
        raise Crash(name)
    result = fn()
    calls.append(name)
    log[name] = result
    json.dump(log, open(LOG, "w"))
    return result


def onboard_tenant(crash_at=None):
    org = run_step("create_org", lambda: "org-42", crash_at)
    run_step("create_db", lambda: f"db-for-{org}", crash_at)
    run_step("send_welcome", lambda: "email-sent", crash_at)
    return "ready"


try:
    onboard_tenant(crash_at="send_welcome")
except Crash as e:
    print("crashed before:", e, "| steps done so far:", calls)

print("after restart:", onboard_tenant(), "| steps run in total:", calls)
assert calls == ["create_org", "create_db", "send_welcome"]  # each ran exactly once
assert load() == {"create_org": "org-42", "create_db": "db-for-org-42", "send_welcome": "email-sent"}
```

**Predict first.** After the crash and the restart, how many times does each step actually run? <details><summary>Check your prediction</summary>Exactly once each: `create_org` and `create_db` finished before the crash and are replayed from the log, and `send_welcome` runs only after the restart. The list of real calls is `create_org, create_db, send_welcome`. Run it to confirm.</details>

**Trace it.**
1. `run_step` first looks in the log; if the name is there it returns the saved result without calling the function.
2. The first run saves `create_org` and `create_db`, then raises `Crash` at `send_welcome`.
3. The second run replays the first two from the log, then runs `send_welcome` and saves it.
4. The assert checks each step appears once in `calls` and the log holds all three results.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if name in log: return log[___]
```
<details><summary>Check the blanks</summary><code>name</code></details>

## Try it
### Lab 1: Break a quorum
Goal: see why majorities matter.
1. Change `quorum.py` to a 6-node cluster split 3 and 3.
2. Predict which side commits, then run it.

**Verify:** neither side can commit, and you can explain why an odd cluster size is preferred.

### Lab 2: Make a consumer safe to repeat
Goal: survive a crash before commit.
1. Change the crash point in `consumers.py` to a different message.
2. Add a unique constraint or a seen-set keyed by partition and offset to your own sink.

**Verify:** the sink holds exactly one effect per message however many times you replay.

### Lab 3: Read a query plan
Goal: choose an index from evidence.
1. In `storage.py` add a second query that filters on two columns.
2. Compare `EXPLAIN QUERY PLAN` with no index, a single-column index and a covering index.

**Verify:** you can say which plan avoids visiting the table and why.

### Lab 4: Migrate without downtime
Goal: practise expand and contract.
1. Using `migrate.py` as a pattern, split a `phone` column into `country_code` and `number` on your own SQLite table.
2. Keep a copy of the old reader running after each step.

**Verify:** the old reader works after every step and no step needs a long lock.

### Lab 5: Write a burn-rate alert
Goal: alert on budget, not on noise.
1. Edit `slo.py` so the incident lasts 8 minutes at a 20% error rate.
2. Check whether the 14.4x rule fires, then test a slower, longer burn.

**Verify:** you can explain which burn shapes page you and which only open a ticket.

### Lab 6: Prove tenant isolation
Goal: test the boundary, not the happy path.
1. Add a `delete` method to `tenant.py` that is scoped to the tenant.
2. Write a test that tenant 2 cannot delete tenant 1's row, even by guessing its id.

**Verify:** the test fails if you remove the tenant filter. If you have Postgres, add the row-level security policy and repeat; that part was not run here.

### Lab 7: Find the crossover
Goal: learn where processes start to pay for themselves.
1. In `concurrency.py` change the CPU work size from 5,000,000 to 50,000 and then to 50,000,000.
2. Note when processes beat serial, and when starting them costs more than it saves.

**Verify:** you can say why small CPU jobs should not use a process pool.

### Lab 8: Tune a Bloom filter
Goal: see the trade between filter size and wasted reads.
1. In `bloom_lsm.py` halve the bits per key, then double them.
2. Count segment reads for 500 missing keys each time.

**Verify:** you can explain why fewer bits mean more false positives and more reads, never wrong answers.

## Common mistakes
- **Treating retries as free** - double charges and duplicate emails → idempotency keys and idempotent consumers.
- **Assuming order across partitions** - wrong totals and races → one key per entity.
- **Claiming exactly-once for outside effects** - duplicate emails and payments → make the effect idempotent.
- **Letting a hot key expire all at once** - database stampede → single-flight and jitter.
- **Unbounded queues and pools** - memory growth and cascading failure → bound them and reject early.
- **Renaming a column in one release** - the old version breaks → expand, migrate, contract.
- **Averaging percentiles** - a number nobody experienced → merge histograms.
- **Trusting the tenant id from the request** - cross-tenant data leak → take it from the verified token and enforce it in the database too.
- **Optimising before measuring** - effort on the wrong function → profile first.

- **Using threads for pure-Python CPU work** - no speedup in standard CPython → use processes or native libraries.
- **Trusting wall-clock timestamps to order writes** - a fast clock keeps the older value → use causal ordering, versions or a single writer.
- **Locks without a fencing token** - a paused client writes after the lock moved on → have storage reject out-of-date tokens.

## Security notes
- **Object-level authorisation** is the most common API flaw: test every id-taking route with another user's ids (OWASP API1).
- **JWT handling:** verify signature, issuer, audience and expiry, fix the allowed algorithms on the server, keep tokens short-lived.
- **Row-level security** is a backstop, not a replacement for scoped queries; connect as a role that does not bypass it.
- **Replay and duplicate delivery** are security issues too: an unauthenticated retry of a payment endpoint must not repeat the charge.
- **Secrets** belong in a secret manager, never in images, repos or traces; scrub headers and bodies from logs.
- **Only attack systems you own.** Use your own test tenants and local databases for the labs.

- **Do not use timestamps for security decisions across machines** - a skewed clock can make a token or signature look valid or expired; allow small tolerances and use a trusted time source.

## Interview questions
**Q:** What does CAP actually tell you?
**A:** That during a network partition you must choose between consistency and availability for a given operation. It says nothing about normal operation, where PACELC reminds you that latency and consistency still trade off.

**Q:** Why is exactly-once delivery hard?
**A:** A sender cannot tell whether a lost acknowledgement meant the message was lost or processed. Systems get exactly-once effects by combining at-least-once delivery with idempotent processing, and any external side effect needs its own idempotency key.

**Q:** When would you pick an LSM tree over a B-tree?
**A:** For write-heavy, append-like workloads where cheap sequential writes matter more than the extra reads and the background compaction cost. B-trees suit read-heavy and range-heavy workloads.

**Q:** How do you prevent a cache stampede?
**A:** Let one caller rebuild an expired key while others wait for its result (single-flight), add random jitter to TTLs, and consider serving slightly stale data while refreshing in the background.

**Q:** How would you rename a database column with no downtime?
**A:** Add the new column, write to both while backfilling old rows in small batches, switch reads, wait until no old code runs, then drop the old column in a later release.

**Q:** What is an error budget?
**A:** The amount of unreliability the SLO allows. A 99.9% target over 30 days permits about 43 minutes of full outage, and burn-rate alerts tell you when it is being spent too quickly.

**Q:** Why can you not average p99 latencies from several servers?
**A:** A percentile depends on the whole distribution. Averaging two hosts' p99 values can be far from the real p99 of all requests; merge the raw samples or histograms and compute it once.

**Q:** How do you stop one tenant reading another's data?
**A:** Derive the tenant from the verified token, build every query through a tenant-scoped layer, test both directions, and add database row-level security as a second barrier.

**Q:** When do threads help and when do they not?
**A:** Threads help when work mostly waits on I/O, because the waits overlap. In standard CPython the global interpreter lock lets one thread run Python bytecode at a time, so threads do not speed up pure-Python CPU work; use processes or native code for that.

**Q:** What problem does a Bloom filter solve in an LSM tree?
**A:** A read may have to check many files. A per-file Bloom filter says definitely not here or maybe here, so most files are skipped without a disk read. False positives cost an extra read but never lose a key.

**Q:** Why is last-write-wins by timestamp dangerous?
**A:** Clocks on different machines disagree, so the write with the later timestamp may not be the later write. Use version vectors, a single writer or logical clocks, and use fencing tokens to stop a paused client from writing after its lock expired.

## Quiz
### Why must two sides of a partition not both accept writes?
- [ ] It saves disk space
- [x] They could commit conflicting histories that cannot be merged safely
- [ ] Partitions heal faster that way
- [ ] Clients prefer a single node
> A majority requirement guarantees only one side can commit.

### What problem does an idempotency key solve?
- [ ] Slow queries
- [x] A repeated request being applied twice
- [ ] Expired certificates
- [ ] Large message sizes
> The same key must produce the same effect once.

### What is the main cost of an LSM tree?
- [ ] It cannot store strings
- [x] Write amplification from compaction and reads that check several files
- [ ] It cannot be recovered after a crash
- [ ] It needs a GPU
> Compaction rewrites data to keep reads manageable.

### What lets a reader keep a consistent view while others write?
- [ ] A global lock
- [x] Multiple row versions (MVCC)
- [ ] A bigger cache
- [ ] Disabling the log
> Snapshots are served from versions.

### Why does a Kafka consumer sometimes process a message twice?
- [ ] Partitions are random
- [x] It crashed after the work but before committing its offset
- [ ] Producers always send duplicates
- [ ] The broker is out of disk
> Offsets are saved after the work, so a crash repeats it.

### Why is it safe to add a new field to a Protobuf message?
- [ ] JSON ignores it
- [x] Readers skip field numbers they do not know
- [ ] Field names are sent
- [ ] Old clients are forced to upgrade
> Fields are found by number.

### What does single-flight do?
- [ ] Sends every request to a different node
- [x] Lets one caller rebuild a missing key while the others wait for the result
- [ ] Removes the TTL
- [ ] Encrypts the cache
> It collapses many rebuilds into one.

### What does a bounded queue give you under overload?
- [ ] Unlimited memory use
- [x] A fast, clear rejection instead of unbounded growth
- [ ] Faster disks
- [ ] Longer timeouts
> Backpressure keeps the service alive.

### What does a burn rate of 1 mean?
- [ ] The service is down
- [x] The budget is being spent exactly as fast as the SLO window allows
- [ ] Twice the allowed errors
- [ ] No traffic
> Above 1 the budget runs out before the window ends.

### Why add row-level security when queries already filter by tenant?
- [ ] Filters are illegal
- [x] It protects you when someone forgets the filter in a new query
- [ ] It makes queries faster
- [ ] It removes the need for authentication
> Two independent barriers fail less often.

### Eight tasks each wait 0.2 seconds for a network reply. Roughly how long do eight threads or one asyncio loop take?
- [ ] About 1.6 seconds
- [x] About 0.2 seconds
- [ ] About 8 seconds
- [ ] Exactly 0 seconds
> The waits overlap, so the total is close to the longest single wait.

### A Bloom filter says a key is not in an SSTable. What does that mean?
- [ ] It might still be there
- [x] It is definitely not there, so the file can be skipped
- [ ] The file is corrupt
- [ ] The key was deleted
> Bloom filters have no false negatives, so a no is certain.

### What does a fencing token do?
- [ ] Encrypts the lock
- [x] Lets storage reject writes from a client holding an out-of-date lock
- [ ] Speeds up the lock
- [ ] Replaces TLS
> The storage keeps the highest token seen and refuses lower ones, which stops a paused client.

### Recall (AI Backend and APIs): why set timeouts?
- [ ] It is prettier
- [x] Networks fail
- [ ] It saves ink
- [ ] Docs require it
> Timeouts stop hangs.

### Recall (System Design): what does a cache trade?
- [ ] Speed for colour
- [x] Freshness for speed
- [ ] Cost for logs
- [ ] Disk for RAM only
> Caches trade freshness.

### Recall (Observability): what is an SLO?
- [ ] A server
- [x] A reliability target
- [ ] A log
- [ ] A password
> SLOs are targets.

### Why can two opposite transfers deadlock?
- [ ] They use different currencies
- [x] Each holds one wallet lock and waits for the one the other holds
- [ ] The database is full
- [ ] Locks expire instantly
> A cycle of waiting never resolves.

### What does lock ordering change?
- [x] Every transaction takes locks in the same order, so no cycle can form
- [ ] Locks become faster
- [ ] Rows are copied
- [ ] Transactions skip locks
> Sorted order removes the cycle.

### A durable workflow crashes after step two of three. What happens on restart?
- [ ] It starts again and repeats steps one and two
- [x] It reuses saved results for steps one and two and runs step three
- [ ] It deletes the workflow
- [ ] It asks the user to retry
> Replay skips finished steps.

## Cheat sheet
| Stage | Rule of thumb |
|---|---|
| Consistency | Majority quorums; idempotency keys; fence stale leaders; sagas over 2PC across services |
| Storage | B-tree for reads, LSM for writes; log before data; read the query plan |
| Events | Order per key only; at-least-once plus idempotent consumers; dead-letter poison events |
| APIs | Number fields never reused; cursor pagination; 429 with Retry-After |
| Caching | TTL with jitter; single-flight; tenant and version in the key |
| Concurrency | Bound pools, queues and concurrency; never block the event loop |
| Orchestration | Remote locked state; probes; PodDisruptionBudget; scale on load or queue depth |
| Observability | Trace context everywhere; rank by self time; alert on burn rate |
| Security | Authorise every object; verify tokens fully; tenant from the token; row-level security as backstop |
| Deploys | Canary and flags; expand, migrate, contract; fast rollback |
| Scaling | Profile first; consistent hashing; plan for hot tenants; track cost per request |
| Portfolio | ADRs, reproducible benchmarks, honest limits |
| Concurrency choice | Waiting work: threads or asyncio; Python CPU work: processes or native code; measure serial first |
| LSM reads | Memtable then files newest first; Bloom filters skip files; tombstones and compaction handle deletes |
| Time and order | Wall clocks skew; use logical clocks or versions for order and fencing tokens for locks |

## Go deeper
- [System Design](#system-design), [AI Backend and APIs](#ai-backend-apis), [Terraform](#terraform), [Kubernetes](#kubernetes), [Observability](#observability), [SRE & Incidents](#sre), [DevSecOps Pipeline](#devsecops) and [Secrets Management](#secrets-mgmt).
- Ongaro and Ousterhout, "In Search of an Understandable Consensus Algorithm" (Raft), USENIX ATC 2014: https://www.usenix.org/conference/atc14/technical-sessions/presentation/ongaro
- PostgreSQL documentation, index-only scans: https://www.postgresql.org/docs/current/indexes-index-only-scans.html
- PostgreSQL documentation, row security policies: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- Google SRE Workbook, alerting on SLOs: https://sre.google/workbook/alerting-on-slos/
- Confluent documentation, Kafka delivery semantics: https://docs.confluent.io/kafka/design/delivery-semantics.html
- PgBouncer features and pool modes: https://www.pgbouncer.org/features.html
- Protocol Buffers, encoding guide: https://protobuf.dev/programming-guides/encoding/
- W3C Trace Context: https://www.w3.org/TR/trace-context/
- Citus documentation, co-location: https://docs.citusdata.com/en/latest/sharding/colocation.html
- Microsoft Azure Architecture Center, Event Sourcing pattern: https://learn.microsoft.com/azure/architecture/patterns/event-sourcing
- Dong et al., RocksDB write, space and read amplification analysis (search the paper title).
- Source note: the twelve-stage outline came from a backend engineering roadmap post you shared; every explanation, example and exam question here is written fresh and the facts were checked against the documentation above.
- Python documentation: `concurrent.futures`, `asyncio` and the free-threaded build notes — for the current state of the GIL on your version.
- Martin Kleppmann, Designing Data-Intensive Applications — chapter 8 on clocks, pauses and fencing tokens, and chapter 3 on SSTables and Bloom filters.
- Leslie Lamport, Time, Clocks, and the Ordering of Events in a Distributed System — search the paper title.
- Source note: the concurrency, LSM read-path and clock sections were studied from a live system design class you shared; the explanations and code are original.
