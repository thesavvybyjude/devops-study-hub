---
id: ai-frameworks-vector-databases
title: "AI Frameworks and Vector Databases: Choose, Wrap, Operate and Benchmark"
group: AI Engineering
order: 61
level: intermediate → advanced
time: 18h
summary: Decide when to use an AI framework and which one, use it without lock-in, and run a vector database in production. Orchestration and data frameworks versus plain SDKs, thin adapters, version pinning and tracing, the vector database landscape, selection and capacity planning, filtered search and multi-tenancy, embedding-model migrations, backups and honest benchmarking.
clear: true
---
## Overview
This module merges two roadmap stages that belong together: **AI frameworks** (LangChain and LangGraph, LlamaIndex, Haystack, DSPy and the provider SDKs) and **vector databases** (the stores that hold embeddings). Large Language Models, RAG Systems and AI Agents taught the ideas those tools implement: prompts, retrieval, ANN indexes and agent loops. Here the question is different: **which tools do you adopt, how do you keep your application free to change them, and how do you run them?**

A framework buys speed at the start (loaders, splitters, retrievers, agents, tracing hooks) and charges for it later (abstraction layers that hide prompts, fast-changing APIs, dependency weight, harder debugging). A vector database buys search at scale and charges operational care (memory, filtering behaviour, updates, backups, migrations). The professional habit is the same for both: **understand the primitive, adopt the tool where it saves real work, put a thin interface of your own in front of it, test against that interface and measure before you commit.** RAG Systems already covered how HNSW and IVF work, so this module does not repeat it; it covers choosing, wiring and operating.

Sources behind this module: comparisons and practitioner write-ups of LangChain, LangGraph, LlamaIndex and plain-SDK builds; the pgvector documentation on HNSW, IVFFlat and iterative index scans (added in version 0.8.0); database vendor selection guides for flat, IVFFlat, HNSW and DiskANN indexes; and research on filtered vector search (pre-, post- and in-search filtering). Frameworks and products change almost monthly, so treat every product name here as an example to verify, not as a recommendation. Text, code and exercises are written for this course; the runnable examples use NumPy and the standard library to demonstrate the engineering ideas, and the framework, Qdrant and pgvector snippets were written from documentation and not run here.

**You will be able to:**
- Judge what AI frameworks give and cost, and avoid lock-in.
- Choose a vector database from numbers, filters and operations.
- Benchmark and evaluate vendors honestly.
- Pick agent SDKs and build stateful graphs with limits.

**Before you start:** You know RAG ([RAG Systems](#rag-systems)) and LLM APIs ([Large Language Models](#large-language-models)).

## Why it matters
**Before:** a prototype built on a framework's high-level "RetrievalQA" helper works in a demo. Six months later the framework's API has changed, the team cannot see the exact prompt being sent, the vector database cannot filter by tenant fast enough, and swapping either means rewriting the application.

**After:** the application talks to its own small `VectorStore` and `Retriever` interfaces. The framework is used for loaders and tracing where it helps, versions are pinned, a shared test suite proves any backend behaves the same, and a capacity plan and a benchmark on real data justify the database choice.

**Real-world example:** a startup in Jos begins with Chroma on a laptop, moves to PostgreSQL with pgvector because its data and permissions already live there, and keeps a Qdrant adapter ready for the day a customer needs hundreds of millions of vectors. Because both sit behind one interface and one conformance test, the move costs days, not months.

## Diagram
```mermaid
flowchart TB
    APP[Your application code] --> PORT[Your interfaces<br/>VectorStore, Retriever, LLM]
    PORT --> A1[Adapter: plain SDK]
    PORT --> A2[Adapter: framework component]
    PORT --> V1[(pgvector)]
    PORT --> V2[(Qdrant / Weaviate / Milvus)]
    PORT --> V3[(Managed service)]
    T[Conformance tests<br/>+ benchmarks + tracing] -.-> PORT
```
The application depends on its own interfaces. Frameworks and databases plug in behind them and can be replaced by changing an adapter.

## Core concepts
### What AI frameworks give you, and what they cost
An AI framework packages common pieces so you do not rebuild them: **model wrappers** that unify provider APIs, **prompt templates**, **document loaders** and **text splitters**, **retriever and vector-store integrations**, **output parsers**, **tool and agent abstractions**, **memory helpers**, **evaluation and tracing hooks** and **graph or workflow engines** for multi-step flows. At the start of a project that saves days. The same practitioner write-ups that praise this speed describe the costs: layers of abstraction that hide the actual prompts and responses, which makes behaviour harder to debug; the temptation to add machinery when a simpler design would do; APIs and package layouts that change between releases; large dependency trees; and lock-in to the framework's mental model.

Anthropic's agent guidance puts it directly: frameworks make it easy to start, but the extra layers can obscure the underlying prompts and responses, so start with the model provider's own API and use a framework only if you understand what it does under the hood. Practitioner reports for 2026 note a shift toward plain Python or lightweight agent SDKs for simple workflows, adopting heavier orchestration only when the complexity justifies it. A fair test before adopting a framework: **can I write the same thing in 100 lines of plain code?** If yes, and the pipeline is stable, plain code is cheaper to own. If you need durable multi-step state, human-in-the-loop pauses, many integrations or ready-made evaluation and tracing, a framework earns its place.

- **What frameworks supply:** wrappers, templates, loaders, splitters, retrievers, agents, tracing, graphs.
- **What they cost:** hidden prompts, API churn, dependency weight, lock-in.
- **The 100-lines test:** if plain code is small, prefer it.
- **When they pay off:** durable state, many integrations, team-wide conventions.
- **Start from the SDK:** know the raw calls first.

<!-- flow: Raw SDK calls:code|Spot repeated glue:gear|Adopt a framework for that part:box|Keep control of prompts:check -->
<!-- say: Start by writing the raw model and retrieval calls yourself. | Notice which glue code you keep repeating. | Adopt a framework for that part, but keep the prompts visible. -->
<!-- ex: 3 -->
<!-- q: What do heavy abstraction layers make harder to see and debug? | print(chain.get____())  # inspect what is really sent | prompt | The exact prompt sent to the model. -->

<!-- simple: A framework packages common parts, and you pay with extra layers. -->
<!-- deep: Speed up prototypes, but watch abstraction cost and churn. -->

### The framework landscape and how to choose
Think in roles, not brands. **Orchestration frameworks** model multi-step flows: LangChain provides components and integrations, and LangGraph (from the same ecosystem) models agent workflows as graphs with state, branching, persistence and human-in-the-loop pauses. **Data and retrieval frameworks** such as LlamaIndex focus on ingesting varied document types, indexing and query engines; many teams use a data framework for retrieval and an orchestration framework for the application layer, and some skip both. **Haystack** offers pipeline components for search and RAG. **DSPy** treats prompts as programs with modules you can optimise against a metric rather than hand-tuning text. **Provider SDKs** (the official clients, plus lightweight agent SDKs) are the thinnest option. **Enterprise toolkits** such as Semantic Kernel suit teams in particular ecosystems. **Observability and evaluation platforms** (for example LangSmith, Langfuse, Arize Phoenix and open standards such as OpenTelemetry for traces) work across several of these.

Choose with a short written decision record. Questions: what is the **main job** (retrieval-heavy, agent workflow, prompt optimisation, chat product)? Which **language and runtime** does the team use? How **stable** is the pipeline? How much **state and durability** do you need? What are the **licence, maintenance and security** records of the project (release cadence, open advisories, number of active maintainers)? How easy is it to **inspect and override** prompts? How **portable** is your code if you drop the framework? Prototype the same small task in two options and compare the lines of code, the clarity of traces and the pain of debugging a deliberately broken run. Revisit the decision when your needs change.

- **Orchestration versus data frameworks:** flows and agents versus ingestion and query.
- **LangGraph-style graphs:** state, branches, persistence, human pauses.
- **DSPy-style optimisation:** prompts as programs tuned against a metric.
- **Observability platforms:** traces and evaluation across frameworks.
- **Decision record:** job, stability, state, security record, portability.

<!-- flow: Define the job:doc|Prototype in two options:gear|Compare clarity and debugging:eye|Write the decision record:check -->
<!-- say: Name the main job the framework must do. | Build the same small task in two options. | Compare traces and debugging, then record the decision. -->
<!-- ex: 3 -->
<!-- q: Which kind of written note records why you chose a tool? | write_decision____('why this framework') | record | A short decision record. -->

<!-- simple: Think in roles, not brands. -->
<!-- deep: Orchestration, retrieval, agents, evaluation and observability tools. -->

### Using frameworks without being trapped
Adopt the **ports and adapters** (hexagonal) pattern. Define small interfaces your application depends on, such as `VectorStore.upsert/search/delete`, `Retriever.retrieve(query)`, `LLM.complete(messages)` and `Embedder.embed(texts)`. Implement them once with plain SDK calls and, where useful, once with a framework component. Business logic imports only your interfaces. A **conformance test suite** run against every adapter proves they behave the same (the example below does this for two storage backends).

Operational rules for any framework: **pin exact versions** and commit the lock file; read release notes before upgrading and upgrade deliberately with your evaluation set ([RAG Systems](#rag-systems)) as the safety net; **log the final prompt and raw model response** at the boundary so you can see what really happened; wrap integrations in your own timeouts, retries and budgets; keep the framework out of your **data model** (store chunks and metadata in your own schema); avoid features marked experimental in production; and watch **supply-chain risk**: frameworks pull in many dependencies and community integrations, so use a lockfile with hashes, scan for known vulnerabilities ([LLM & AI Application Security](#llm-security)), review any integration that runs code, and never run unreviewed community "tools" with real credentials. Package names that look like official integrations can be typosquats, so install from the official documentation's names only.

- **Ports and adapters:** your interfaces, replaceable implementations.
- **Conformance tests:** the same behavioural tests for every backend.
- **Pinned versions and lock files:** deliberate upgrades with evaluation.
- **Boundary logging:** see the real prompt and response.
- **Supply-chain hygiene:** hashes, scanning, official packages only.

<!-- flow: App code:code|Your interface:box|Adapter:gear|Framework or SDK:server -->
<!-- say: Application code depends on your own small interface. | An adapter translates to the framework or SDK. | Swapping tools means swapping the adapter. -->
<!-- ex: 0 -->
<!-- q: Which design pattern puts your own interfaces in front of tools so they can be swapped? | class ___Adapter(VectorStore): | Qdrant | One adapter per backend. -->

<!-- simple: Keep your core code free of one framework. -->
<!-- deep: Ports and adapters so you can swap libraries. -->

### The vector database landscape
Vector search comes in several shapes, and the right one depends on scale, team and existing infrastructure.

- **Libraries (FAISS, hnswlib, ScaNN):** in-process indexes with no server, filtering or replication of their own; excellent for experiments, batch jobs and embedding inside a service.
- **Embedded and lightweight stores (Chroma, LanceDB, SQLite-based options):** simple to start, good for prototypes and small production use; check persistence, concurrency and scaling limits.
- **Relational databases with vector support (PostgreSQL with pgvector and similar extensions):** your vectors live beside your rows, transactions, joins, permissions and backups; pgvector offers exact search, IVFFlat and HNSW indexes and, since version 0.8.0, iterative index scans for filtered queries. A strong default when data is under tens of millions of vectors and you already run PostgreSQL.
- **Dedicated vector databases (Qdrant, Weaviate, Milvus and others):** purpose-built for large collections, rich payload filtering, quantization, sharding, replication and hybrid search; more to operate, more headroom.
- **Search engines with vectors (Elasticsearch, OpenSearch):** combine mature keyword search, filters, analytics and ANN in one system; natural when you already run them for text search.
- **Managed or serverless services (Pinecone, cloud-provider offerings):** no cluster to run; trade control, cost predictability and data-residency options for convenience.

Vendor claims of "fastest" mean little without your data, your filters and your recall target. Differences that matter in practice: **filtering behaviour**, **hybrid search support**, **update and delete handling**, **consistency after writes**, **quantization options**, **multi-tenancy features**, **backup and restore**, **observability**, **licence** and **where the data is stored**.

- **Library, embedded, relational, dedicated, search engine, managed:** the six shapes.
- **pgvector:** vectors beside your relational data.
- **Dedicated databases:** scale and filtering features.
- **Search engines:** keyword plus vector in one place.
- **Selection facts:** filtering, hybrid, updates, consistency, tenancy, backup, residency.

<!-- flow: Prototype with a library:code|Small production on Postgres:db|Scale with a dedicated store:server|Managed if ops is costly:net -->
<!-- say: Start with an in-process library or embedded store. | Use PostgreSQL with pgvector when your data already lives there. | Move to a dedicated or managed store when scale demands it. -->
<!-- ex: 2 -->
<!-- q: Which PostgreSQL extension adds vector similarity search? | CREATE EXTENSION ___; | vector | It is the pgvector extension. -->

<!-- simple: Vector search comes in several shapes. -->
<!-- deep: Libraries, extensions to existing databases and dedicated servers. -->

### Choosing a database and planning capacity
Decide with numbers. Write down: **number of vectors now and in 12 months**, **dimension**, **queries per second** and **latency target** (p95), **recall target**, **filter patterns** (which metadata fields, how selective), **update rate** (static corpus or constant churn), **tenancy model**, **availability needs** and **budget and team skill**. Then estimate memory. Raw float32 vectors need `N × d × 4` bytes; an HNSW graph adds roughly `N × (2·M × 4 + overhead)` bytes for neighbour links; add index and runtime overhead (30 percent is a reasonable starting guess) and multiply by replicas. One million 768-dimensional float32 vectors are about 3 GB raw, and HNSW with `M = 16` adds well under a gigabyte, so a single modest server holds them comfortably; a hundred million of the same vectors need hundreds of gigabytes, which is the point at which **quantization**, disk-based graphs or sharding become design decisions.

Reduce memory with **scalar quantization** (float16 or int8, 2 to 4 times smaller), **product quantization** (much smaller, more recall loss), **binary quantization** with re-scoring against the full vectors, and **lower-dimensional embeddings** (some models support truncating dimensions with small quality loss; verify). Keep the **original vectors on disk** for re-scoring the shortlist. Remember that HNSW generally wants the graph in RAM for good performance, and that pgvector's HNSW has had a dimension limit for the standard vector type (check the current documentation for the limit and for half-precision or other types that raise it). Capacity planning is arithmetic plus a **load test on your own data**: never trust a number you did not measure.

- **Inputs:** vectors, dimension, QPS, latency, recall, filters, churn.
- **Memory formula:** raw vectors plus graph links plus overhead times replicas.
- **Quantization options:** float16, int8, product, binary with re-scoring.
- **Dimension reduction:** shorter embeddings where quality allows.
- **Measure, then decide:** a load test beats a datasheet.

<!-- flow: Count vectors and dimension:chart|Estimate memory:gear|Pick quantization:box|Load test:check -->
<!-- say: Count how many vectors and how many dimensions. | Estimate raw memory plus graph overhead. | Choose quantization if needed, then load test. -->
<!-- ex: 1 -->
<!-- q: How many bytes does one float32 value need? | bytes_per_value = ___ | 4 | 32 bits is 4 bytes. -->

<!-- simple: Decide with numbers: how many vectors, how fast, how filtered. -->
<!-- deep: Capacity from vector count, dimension and replicas. -->

### Filtered search, hybrid search and multi-tenancy
Real queries almost always have filters: tenant, language, department, date range, access level. Filtering interacts with approximate indexes in three ways. **Pre-filtering** applies the filter first and searches only matching rows (exact and safe, but can be slow without a good index on the filter column). **Post-filtering** searches the index and then discards non-matching results, which can return **fewer than k results** or none when the filter is selective, because the nearest neighbours were not the ones that matched. **In-search (inline) filtering** checks the filter while traversing the index, which good dedicated databases implement and which works well for moderate selectivity. Research comparing strategies in PostgreSQL finds that the best approach depends on how selective the filter is, with exact or list-based indexes sometimes beating graph indexes when very few rows match. In pgvector, an HNSW query with the default `hnsw.ef_search` of 40 and a filter matching about 10 percent of rows returns only around four matching rows on average; since version 0.8.0 you can enable **iterative index scans** (`hnsw.iterative_scan` as `strict_order` or `relaxed_order`, bounded by `hnsw.max_scan_tuples`) so the scan continues until enough rows survive the filter. Relaxed order trades exact distance ordering for better recall, and you can re-sort the final results strictly.

**Hybrid search** needs both a keyword path and a vector path ([RAG Systems](#rag-systems)): some databases fuse them internally, others expect you to run two queries and fuse in your application. **Multi-tenancy** has three common designs: a **separate collection or table per tenant** (strong isolation, many small indexes, operational overhead), a **shared collection with a tenant filter** (simple, relies on filter correctness and performance) and **partitioning** by tenant (a middle path). Whatever you choose, enforce the tenant filter **in the query layer in code** and test that one tenant can never retrieve another's chunks; a missing filter is a data breach.

- **Pre, post and in-search filtering:** apply the filter before, after or during the search.
- **Selective filters hurt post-filtering:** results can be fewer than k.
- **pgvector iterative scans:** continue scanning until enough filtered rows are found.
- **Hybrid support:** native fusion or two queries fused in your code.
- **Tenancy designs:** per tenant, shared with filter, partitioned.

<!-- flow: Query plus filter:user|Search index:db|Too few matches?:eye|Scan more or filter first:gear -->
<!-- say: A query arrives with a metadata filter. | The index returns its nearest candidates. | If too few match, scan further or filter first. -->
<!-- ex: 2 -->
<!-- q: Which filtering approach discards non-matching results after the index search? | strategy = '___-filtering' | post | It can return fewer than k results. -->

<!-- simple: Real queries filter by user and fields too. -->
<!-- deep: Filtered, hybrid and multi-tenant search. -->

### Operating a vector database: updates, migrations, backups and monitoring
**Writes and deletes.** Some indexes handle inserts and deletes gracefully; others need periodic rebuilds or compaction, and deleted vectors may linger until then. Check how your database handles **upserts**, **tombstones**, **index rebuilds** and **consistency** (is a write searchable immediately or after a refresh?). Make ingestion **idempotent** with stable ids ([RAG Systems](#rag-systems)) and keep the source text and metadata in a system of record, so the vector index can always be **rebuilt** from it.

**Embedding-model migrations** are the operation teams underestimate. Vectors from different models are not comparable, so a new model means re-embedding the whole corpus. Do it safely: add a **model-version field**, build the new index **alongside** the old one, **dual-write** new documents to both, run the evaluation set (and a shadow comparison on live queries) against the new index, and **cut over only when it wins** on recall and latency, keeping the old index for fast rollback. **Backups and recovery**: back up the database (snapshots or logical dumps) and test a restore; because the index can be rebuilt from the system of record, the critical backup is that source plus the embedding configuration. **Monitoring**: query latency percentiles, error rate, memory and disk, index size, recall measured periodically against a flat-search sample, and ingestion lag. Secure it: network isolation, TLS, authentication, per-service credentials, and encryption at rest, because vectors can leak information about the text they encode.

- **Rebuildable index:** the system of record is the source of truth.
- **Model-version field and dual indexes:** safe embedding migrations.
- **Cutover gate:** switch only when the new index wins.
- **Backups and restore tests:** practice recovery.
- **Monitoring and security:** latency, memory, recall drift, access control.

<!-- flow: New embedding model:robot|Build second index:db|Compare on test set:chart|Cut over with rollback:check -->
<!-- say: Build the new index beside the old one. | Compare both on your evaluation set and live traffic. | Cut over only if the new one wins, and keep the old for rollback. -->
<!-- ex: 4 -->
<!-- q: Vectors from different embedding models are not what? | if model_a != model_b: vectors_not___() | comparable | You must re-embed everything. -->

<!-- simple: Operating a vector database means updates, migrations and backups. -->
<!-- deep: Index rebuilds, monitoring and restore tests. -->

### Benchmarking and vendor evaluation honestly
Public benchmarks are a starting point. For a real decision run your own: use **your vectors** (or realistic ones at the right dimension and distribution), **your filters** and **your query mix**. Fix the recall target first (for example recall@10 of 0.95 against exact search), then **tune each candidate to that recall** and compare **latency percentiles (p50, p95, p99), throughput at a target concurrency, memory, build time, update behaviour and cost**. Comparing latency at different recall levels is the classic benchmarking mistake. Warm up caches, discard the first runs, use the same hardware, report the variance over several runs and test filtered queries and concurrent writes, because many systems look good only on read-only, unfiltered queries.

Count the **total cost of ownership**: infrastructure, managed fees, the time to operate and upgrade, backup storage and the migration cost if you leave. Check **exit options**: can you export vectors and metadata in a standard form? Review the **licence**, the **security posture** (authentication, encryption, audit logs), **data residency** and the **project's health** (maintenance, release cadence, open issues). Write the result as a decision record with the numbers, the date and the assumptions, so that the next person knows when to revisit it.

- **Own data and filters:** public benchmarks do not match your workload.
- **Equal recall first:** compare latency only at the same recall.
- **Percentiles, concurrency, writes:** report more than an average.
- **Total cost of ownership:** fees plus operations plus exit cost.
- **Decision record:** numbers, date, assumptions.

<!-- flow: Fix recall target:chart|Tune each candidate:gear|Measure p95 and cost:eye|Record the decision:doc -->
<!-- say: Decide the recall target before comparing anything. | Tune each candidate to hit it. | Compare latency, memory and cost and write down the decision. -->
<!-- ex: 5 -->
<!-- q: Which latency percentile is commonly used as a service-level target? | target = p___ < 150  # ms | 95 | p95 means 95 percent of requests are faster. -->

<!-- simple: Public benchmarks are a start, not the answer. -->
<!-- deep: Test with your data, queries and recall target. -->

### The agent SDK landscape: raw loop first, then LangGraph, CrewAI, the lab SDKs and Microsoft Agent Framework
Write the raw loop against a provider API first, so you understand what any framework hides: the message list, the tool-calling cycle, the stop conditions and the budget. After that, a framework earns its place only if it removes work you would otherwise repeat. **LangGraph** models an agent as a graph with shared state, nodes, edges, checkpoints for resuming after failure, and pauses for a human, which suits long-running agents that need control. **CrewAI** is organised around role-based crews, where each agent has a role and goal and works through tasks, which makes quick multi-agent prototypes easy. The **OpenAI Agents SDK** and the **Claude Agent SDK** come from the model providers and bring the runtime pieces those labs use, such as tool execution, handoffs or sub-agents and permissions. **Microsoft Agent Framework** is an open-source SDK and runtime for .NET and Python that combines the earlier Semantic Kernel and AutoGen work, with sequential, concurrent, group-chat and handoff orchestrations and a distinction between handoffs and agents-as-tools.

Choose by constraints, not fashion: language and cloud fit, need for durable state and human approval, how many agents you really need, how well the framework exposes traces, and how hard it is to leave. Keep your tools, prompts and evaluation set outside the framework so you can swap it, and re-read the current documentation before you commit, because these projects change quickly.

- **Raw loop first:** learn the cycle before using an abstraction.
- **Graph frameworks:** state, checkpoints and human pauses for control.
- **Role-based crews:** fast multi-agent prototypes.
- **Lab SDKs and Microsoft Agent Framework:** provider runtimes and enterprise orchestration.
- **Stay portable:** tools, prompts and tests live outside the framework.

<!-- flow: Write the raw loop:gear|List what you keep repeating:doc|Pick a framework for that gap:box|Keep tests framework-free:check -->
<!-- say: Learn the loop before you adopt an abstraction. | Pick a framework for a real gap, not a brand. | Keep your tools and tests portable. -->
<!-- ex: 3 -->
<!-- q: Before adopting an agent framework, you should first write the raw ___ yourself | step = 'write the raw ___ with a plain API'  # the cycle every framework wraps | loop | It shows what the framework hides. -->

<!-- simple: Start with a raw loop, then add an SDK if you need it. -->
<!-- deep: LangGraph, CrewAI, lab SDKs and Microsoft options compared. -->

### Stateful agent graphs: state, reducers, checkpoints and human interrupts
Graph-style agent frameworks (LangGraph is the best known) model a workflow as **nodes** that read a shared **state** and return updates, joined by **edges**, some of them conditional ("if the review fails, go back to the fix step"). A **reducer** says how an update merges into the state: lists are usually appended and plain values replaced, which matters when parallel branches write at once. A **checkpointer** saves the state after every step under a **thread id**, so a conversation can continue later, a crashed run can resume, and you can replay from an earlier step with a changed input.

An **interrupt** pauses the graph before a risky node, such as sending an email or publishing, until a person approves, and the saved state means the pause can last minutes or days. All of this is ordinary code you could write yourself, which is a good way to learn it: state in, state out, a loop with a step limit, a snapshot after each node. Use a framework when you want persistence backends, streaming and tracing without building them; keep the logic of the flow readable either way, and cap loops so a bad review cannot cycle forever.

- **State and reducer:** shared data and the rule for merging updates.
- **Conditional edges:** routing decided by the state.
- **Checkpoints:** a snapshot after each node, per thread.
- **Interrupt:** pause for human approval, then resume.
- **Step limit:** every loop needs one.

<!-- flow: Node runs:gear|Reducer merges state:doc|Checkpoint saved:db|Interrupt for approval:shield|Resume or replay:check -->
<!-- say: Each node returns an update and the reducer merges it into the state. | A snapshot after every step makes resume and replay possible. | An interrupt waits for a person before a risky step. -->
<!-- ex: 7 -->
<!-- q: What lets a paused agent graph continue later from where it stopped? | saved ___ per thread | checkpoint | A snapshot of the state. -->

<!-- simple: Graph agents carry state, save checkpoints and can pause for humans. -->
<!-- deep: State, reducers, checkpoints and interrupts. -->

### Agent middleware: fallback, call limits and trimming
Some behaviour belongs around every model call and not inside your agent's logic: switching to a backup model when the main one is down, stopping after too many calls, trimming a long message list. **Middleware** wraps the model call so each concern is a small, separate layer. Each layer takes a function that calls the model and returns a new function with the same shape, so you can stack them in any order, test each one alone and swap them without touching the agent loop. Frameworks such as LangChain ship ready-made versions of these layers; writing one yourself shows what they do.

Order matters. The first layer in your list is the outermost, so it sees the request first and the response last. In the example the call limit counts every attempt, the trimmer shortens the message list to four (keeping the system message), and the fallback is innermost, trying the backup model only when the primary raises a connection error. The fourth call raises an error that stops the run, and when every model fails the error reaches the caller instead of being swallowed. This is different from the pipe-style chain earlier in this module, which composes steps in a pipeline; middleware wraps one call with policy.

- **Wrapper:** a function that takes a model call and returns a better one.
- **Fallback:** try the backup model when the primary fails.
- **Call limit:** raise an error after N calls so a loop cannot run up the bill.
- **Trim:** shorten the message list but keep the system message.
- **Order:** the first layer is the outermost.

<!-- flow: Agent loop:robot|Call limit:shield|Trim messages:box|Fallback:gear|Model call:server -->
<!-- say: Middleware wraps the model call. | Each layer does one job. | The first layer in the list is the outermost. | Errors that nothing can handle still reach the caller. -->
<!-- ex: 8 -->
<!-- q: Which layer should raise an error after too many model calls? | A ___ limit | call | It caps how many calls a run may make. -->

<!-- simple: Some behaviour belongs around the agent loop. -->
<!-- deep: Middleware for fallback, call limits and trimming. -->

## Commands and examples
### Your own VectorStore interface, two backends and one conformance test
```python
import json, sqlite3
from abc import ABC, abstractmethod
import numpy as np

class VectorStore(ABC):
    @abstractmethod
    def upsert(self, id, vector, metadata): ...
    @abstractmethod
    def delete(self, id): ...
    @abstractmethod
    def search(self, vector, k=3, where=None): ...

def _rank(rows, vector, k, where):
    q = np.asarray(vector, dtype="float32"); q = q / np.linalg.norm(q)
    hits = []
    for id, v, meta in rows:
        if where and any(meta.get(a) != b for a, b in where.items()):
            continue
        hits.append((float(v @ q / np.linalg.norm(v)), id))
    return [(i, round(s, 3)) for s, i in sorted(hits, reverse=True)[:k]]

class MemoryStore(VectorStore):
    def __init__(self): self.rows = {}
    def upsert(self, id, vector, metadata): self.rows[id] = (np.asarray(vector, dtype="float32"), dict(metadata))
    def delete(self, id): self.rows.pop(id, None)
    def search(self, vector, k=3, where=None):
        return _rank([(i, v, m) for i, (v, m) in self.rows.items()], vector, k, where)

class SqliteStore(VectorStore):
    def __init__(self):
        self.db = sqlite3.connect(":memory:")
        self.db.execute("create table t(id text primary key, vec blob, meta text)")
    def upsert(self, id, vector, metadata):
        self.db.execute("insert or replace into t values (?,?,?)", (id, np.asarray(vector, dtype="float32").tobytes(), json.dumps(metadata)))
    def delete(self, id): self.db.execute("delete from t where id=?", (id,))
    def search(self, vector, k=3, where=None):
        rows = [(i, np.frombuffer(b, dtype="float32"), json.loads(m)) for i, b, m in self.db.execute("select id, vec, meta from t")]
        return _rank(rows, vector, k, where)

def conformance(store, name):
    store.upsert("a", [1, 0, 0], {"tenant": "t1"})
    store.upsert("b", [0.9, 0.1, 0], {"tenant": "t2"})
    store.upsert("c", [0, 1, 0], {"tenant": "t1"})
    assert store.search([1, 0, 0], k=1)[0][0] == "a", "nearest neighbour"
    assert [i for i, _ in store.search([1, 0, 0], k=3, where={"tenant": "t1"})] == ["a", "c"], "filter must be respected"
    store.upsert("a", [0, 0, 1], {"tenant": "t1"})                                   # overwrite
    assert store.search([1, 0, 0], k=1)[0][0] == "b", "upsert overwrites"
    store.delete("b")
    assert "b" not in [i for i, _ in store.search([1, 0, 0], k=5)], "delete removes"
    assert {i for i, _ in store.search([1, 0, 0], k=5, where={"tenant": "t1"})} <= {"a", "c"}, "tenant isolation"
    print(f"{name}: 5 conformance checks passed")

for cls in (MemoryStore, SqliteStore):
    conformance(cls(), cls.__name__)
```

**Predict first.** What is the goal of this example: Your own VectorStore interface, two backends and one conformance test? <details><summary>Check your prediction</summary>Your own VectorStore interface, two backends and one conformance test Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import json, sqlite3</code>
2. Read: <code>from abc import ABC, abstractmethod</code>
3. Read: <code>import numpy as np</code>
4. Read: <code>@abstractmethod</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, sqlite3
```
<details><summary>Check the blanks</summary><code>json</code></details>

### Capacity planning: memory by vector count, dimension and quantization
```python
GIB = 1024 ** 3

def plan(n, d, bytes_per_value=4.0, M=16, overhead=1.3, replicas=1, graph=True):
    raw = n * d * bytes_per_value
    links = n * (2 * M * 4 + 16) if graph else 0              # layer-0 neighbour ids plus a small header per node
    return (raw + links) * overhead * replicas / GIB

options = [("float32", 4.0), ("float16", 2.0), ("int8", 1.0), ("binary (1 bit)", 1 / 8)]
for n, d in ((1_000_000, 768), (10_000_000, 768), (100_000_000, 1024)):
    print(f"\n{n:>11,} vectors x {d} dimensions")
    for name, b in options:
        print(f"  {name:15s} {plan(n, d, b):9.1f} GiB  (index in RAM, 1 replica)")
rescore = 100_000_000 * 1024 * 4 / GIB
print(f"\nkeeping full float32 vectors on disk for re-scoring the 100M case: {rescore:.0f} GiB of disk")
print("these are estimates: load test your own data before buying hardware")
```

**Predict first.** What is the goal of this example: Capacity planning: memory by vector count, dimension and quantization? <details><summary>Check your prediction</summary>Capacity planning: memory by vector count, dimension and quantization Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>GIB = 1024 ** 3</code>
2. Read: <code>raw = n * d * bytes_per_value</code>
3. Read: <code>links = n * (2 * M * 4 + 16) if graph else 0              # layer-0...</code>
4. Read: <code>return (raw + links) * overhead * replicas / GIB</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
links = n * (2 * M * 4 + 16) if ___ else 0              # layer-0 neighbour ids plus a small header per node
```
<details><summary>Check the blanks</summary><code>graph</code></details>

### Filtered search: post-filtering versus iterative scanning
Candidates are exact here, so the demo isolates what filtering does to the result count and how much of the index must be visited.
```python
import numpy as np

rng = np.random.default_rng(0)
n, d = 20_000, 16
X = rng.normal(size=(n, d)).astype("float32"); X /= np.linalg.norm(X, axis=1, keepdims=True)
attr = rng.random(n)                                         # a filter matches rows where attr < selectivity

def candidates(q, ef):
    return np.argsort(-(X @ q))[:ef]                          # stands in for the ef nearest nodes an index scan visits

def post_filter(q, sel, k=10, ef=40):
    return [i for i in candidates(q, ef) if attr[i] < sel][:k]

def iterative(q, sel, k=10, ef=40, max_ef=20_000):
    while ef <= max_ef:
        res = post_filter(q, sel, k, ef)
        if len(res) >= k:
            return res, ef
        ef *= 2
    return res, ef // 2

queries = X[rng.choice(n, 40, replace=False)] + rng.normal(scale=0.05, size=(40, d)).astype("float32")
queries /= np.linalg.norm(queries, axis=1, keepdims=True)
print("selectivity   post-filter results (want 10)   iterative: results   average ef needed")
for sel in (0.5, 0.1, 0.01):
    got = [len(post_filter(q, sel)) for q in queries]
    it = [iterative(q, sel) for q in queries]
    print(f"{sel:10.2f}   {np.mean(got):24.1f}   {np.mean([len(r) for r, _ in it]):22.1f}   {np.mean([e for _, e in it]):10.0f}")
```

**Predict first.** What is the goal of this example: Filtered search: post-filtering versus iterative scanning? <details><summary>Check your prediction</summary>Candidates are exact here, so the demo isolates what filtering does to the result count and how much of the index must be visited. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(0)</code>
3. Read: <code>n, d = 20_000, 16</code>
4. Read: <code>X = rng.normal(size=(n, d)).astype(&quot;float32&quot;); X /= np.linalg.norm(...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### What a framework abstracts: a pipe-style chain with retries, fallback and tracing
```python
import time

TRACE = []

class Step:
    def __init__(self, fn, name=None, retries=0, fallback=None):
        self.fn, self.name, self.retries, self.fallback = fn, name or fn.__name__, retries, fallback
    def __call__(self, x):
        for attempt in range(self.retries + 1):
            t = time.perf_counter()
            try:
                out = self.fn(x)
                TRACE.append((self.name, "ok", attempt, round((time.perf_counter() - t) * 1000, 2)))
                return out
            except ConnectionError as e:
                TRACE.append((self.name, f"error: {e}", attempt, round((time.perf_counter() - t) * 1000, 2)))
                time.sleep(0.01 * 2 ** attempt)
        if self.fallback:
            TRACE.append((self.name, "fallback used", self.retries + 1, 0))
            return self.fallback(x)
        raise ConnectionError(f"{self.name} failed after {self.retries + 1} attempts")
    def __or__(self, other):
        return Step(lambda x: other(self(x)), name=f"{self.name} | {other.name}")

calls = {"n": 0}
def rewrite(q): return q.strip().lower()
def retrieve(q):
    calls["n"] += 1
    if calls["n"] == 1: raise ConnectionError("vector store timed out")       # fails once, then recovers
    return [{"id": "H-12", "text": "Tuition is due within 14 days."}]
def build_prompt(chunks): return "Answer from: " + " ".join(c["text"] for c in chunks)
def fake_llm(prompt): return f"[answer based on: {prompt[:40]}...]"

pipeline = Step(rewrite) | Step(retrieve, retries=2) | Step(build_prompt) | Step(fake_llm)
print(pipeline("  When is TUITION due? "))
for row in TRACE:
    print(row)
print("this is the kind of plumbing frameworks provide; know it so you can read their traces")
```

**Predict first.** What is the goal of this example: What a framework abstracts: a pipe-style chain with retries, fallback and tracing? <details><summary>Check your prediction</summary>What a framework abstracts: a pipe-style chain with retries, fallback and tracing Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import time</code>
2. Read: <code>TRACE = &#91;&#93;</code>
3. Read: <code>self.fn, self.name, self.retries, self.fallback = fn, name or fn.__...</code>
4. Read: <code>t = time.perf_counter()</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>time</code></details>

### Embedding-model migration: compare indexes before cutover
```python
import numpy as np

rng = np.random.default_rng(1)
n, dz, d_old, d_new, nq, k = 4000, 24, 48, 64, 200, 10
Z = rng.normal(size=(n, dz))                                   # the "true meaning" of each document
Zq = Z[rng.choice(n, nq, replace=False)] + rng.normal(scale=0.3, size=(nq, dz))
A, B = rng.normal(size=(dz, d_old)), rng.normal(size=(dz, d_new))
old = lambda Zx: Zx @ A + rng.normal(scale=2.0, size=(len(Zx), d_old))      # a noisier model
new = lambda Zx: Zx @ B + rng.normal(scale=0.7, size=(len(Zx), d_new))      # a better model
unit = lambda M: M / np.linalg.norm(M, axis=1, keepdims=True)
D_old, D_new, Q_old, Q_new = unit(old(Z)), unit(new(Z)), unit(old(Zq)), unit(new(Zq))

topk = lambda D, Q: np.argsort(-(Q @ D.T), axis=1)[:, :k]
truth, r_old, r_new = topk(unit(Z), unit(Zq)), topk(D_old, Q_old), topk(D_new, Q_new)
recall = lambda r: np.mean([len(set(a) & set(b)) / k for a, b in zip(r, truth)])
overlap = np.mean([len(set(a) & set(b)) / k for a, b in zip(r_old, r_new)])
print(f"recall@{k} old index: {recall(r_old):.2f}   new index: {recall(r_new):.2f}   old/new result overlap: {overlap:.2f}")
latency_ok = True                                              # measure p95 for the new index in a real system
print("cutover:", "YES, keep the old index for rollback" if recall(r_new) > recall(r_old) and latency_ok else "NO, keep the old index")
```

**Predict first.** What is the goal of this example: Embedding-model migration: compare indexes before cutover? <details><summary>Check your prediction</summary>Embedding-model migration: compare indexes before cutover Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(1)</code>
3. Read: <code>n, dz, d_old, d_new, nq, k = 4000, 24, 48, 64, 200, 10</code>
4. Read: <code>Z = rng.normal(size=(n, dz))                                   # th...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### A latency harness: percentiles and concurrency
```python
import time
from concurrent.futures import ThreadPoolExecutor
import numpy as np

rng = np.random.default_rng(2)
X = rng.normal(size=(20_000, 64)).astype("float32"); X /= np.linalg.norm(X, axis=1, keepdims=True)
queries = rng.normal(size=(600, 64)).astype("float32")

def search(q):
    t = time.perf_counter()
    s = X @ q
    top = np.argpartition(-s, 10)[:10]
    return (time.perf_counter() - t) * 1000

def run(workers, label):
    for q in queries[:50]: search(q)                       # warm-up, discarded
    t0 = time.perf_counter()
    with ThreadPoolExecutor(max_workers=workers) as ex:
        lat = list(ex.map(search, queries))
    wall = time.perf_counter() - t0
    p50, p95, p99 = np.percentile(lat, [50, 95, 99])
    print(f"{label:11s} p50={p50:5.2f} ms  p95={p95:5.2f} ms  p99={p99:5.2f} ms  throughput={len(queries) / wall:7.0f} queries/s")

run(1, "1 worker")
run(4, "4 workers")
print("report percentiles at a stated recall target and concurrency, never an average alone")
```

**Predict first.** What is the goal of this example: A latency harness: percentiles and concurrency? <details><summary>Check your prediction</summary>A latency harness: percentiles and concurrency Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import time</code>
2. Read: <code>from concurrent.futures import ThreadPoolExecutor</code>
3. Read: <code>import numpy as np</code>
4. Read: <code>rng = np.random.default_rng(2)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>time</code></details>

### Framework, Qdrant and pgvector setup (not run here)
Written from the projects' documentation; package APIs change, so check the current docs and pin versions.
```yaml
# docker-compose.yml : local pgvector and Qdrant for experiments (pin image tags you have verified)
services:
  pg:
    image: pgvector/pgvector:<verified-tag>
    environment: { POSTGRES_PASSWORD: change-me-locally }
    ports: ["5432:5432"]
  qdrant:
    image: qdrant/qdrant:<verified-tag>
    ports: ["6333:6333"]
    volumes: ["./qdrant_data:/qdrant/storage"]
```
```python
# An adapter for Qdrant behind the same VectorStore interface (pip install qdrant-client)
from qdrant_client import QdrantClient, models

class QdrantStore:                                            # implements upsert, delete and search as VectorStore does
    def __init__(self, url="http://localhost:6333", collection="chunks", dim=384):
        self.c, self.name = QdrantClient(url=url), collection
        if not self.c.collection_exists(collection):
            self.c.create_collection(collection, vectors_config=models.VectorParams(size=dim, distance=models.Distance.COSINE))
    def upsert(self, id, vector, metadata):
        self.c.upsert(self.name, points=[models.PointStruct(id=id, vector=list(vector), payload=metadata)])   # ids: unsigned ints or UUIDs
    def search(self, vector, k=3, where=None):
        flt = models.Filter(must=[models.FieldCondition(key=a, match=models.MatchValue(value=b)) for a, b in (where or {}).items()]) if where else None
        hits = self.c.query_points(self.name, query=list(vector), limit=k, query_filter=flt).points
        return [(h.id, round(h.score, 3)) for h in hits]

# pgvector with iterative scans for filtered queries (version 0.8.0 or later), run through your SQL client:
#   SET hnsw.iterative_scan = relaxed_order;   -- better recall, slightly out-of-order distances
#   SET hnsw.max_scan_tuples = 20000;          -- safety cap
#   SELECT id FROM chunks WHERE tenant = $1 ORDER BY embedding <=> $2 LIMIT 10;
```

**Predict first.** What is the goal of this example: Framework, Qdrant and pgvector setup (not run here)? <details><summary>Check your prediction</summary>Written from the projects&#x27; documentation; package APIs change, so check the current docs and pin versions. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>image: pgvector/pgvector:&lt;verified-tag&gt;</code>
2. Read: <code>environment: { POSTGRES_PASSWORD: change-me-locally }</code>
3. Read: <code>ports: &#91;&quot;5432:5432&quot;&#93;</code>
4. Read: <code>image: qdrant/qdrant:&lt;verified-tag&gt;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
image: pgvector/pgvector:<___-tag>
```
<details><summary>Check the blanks</summary><code>verified</code></details>

### A tiny state graph with a reducer, checkpoints, an approval pause and a replay
No framework: plain functions, a merge rule, a snapshot after every node and a pause before the publish step. The shape matches graph frameworks, and this is a sketch, not their API.
```python
import json, copy

# A miniature stateful agent graph: nodes read and return partial state, a reducer merges lists,
# a checkpoint is saved after every node, and one node asks a human before continuing.
def merge(state, update):
    out = dict(state)
    for k, v in update.items():
        out[k] = state.get(k, []) + v if isinstance(v, list) else v      # lists are appended (a reducer); scalars replace
    return out

def draft(s):  return {"draft": f"Post about {s['topic']}", "log": ["draft"]}
def review(s): return {"needs_edit": len(s["draft"]) < 30, "log": ["review"]}
def fix(s):    return {"draft": s["draft"] + " with two concrete details", "log": ["fix"]}
def approve(s):return {"log": ["approve"]}
def publish(s):return {"published": True, "log": ["publish"]}

NODES = {"draft": draft, "review": review, "fix": fix, "approve": approve, "publish": publish}
def next_node(name, s):
    if name == "draft": return "review"
    if name == "review": return "fix" if s["needs_edit"] else "approve"
    if name == "fix": return "review"
    if name == "approve": return "publish"
    return None

CHECKPOINTS = {}          # thread id -> list of (node just finished, state) snapshots
INTERRUPT_BEFORE = {"publish"}

def run(thread, state=None, start="draft", approved=False, limit=10):
    state = state or {"topic": "rate limiting", "log": []}
    node, steps = start, 0
    while node and steps < limit:                      # a hard step limit, as every agent loop needs
        if node in INTERRUPT_BEFORE and not approved:
            CHECKPOINTS.setdefault(thread, []).append((f"paused before {node}", copy.deepcopy(state)))
            return state, f"paused before {node}"
        state = merge(state, NODES[node](state))
        CHECKPOINTS.setdefault(thread, []).append((node, copy.deepcopy(state)))
        node, steps = next_node(node, state), steps + 1
    return state, "finished" if not node else "step limit"

state, status = run("t1")
print("first run:", status, "| log:", state["log"])
print("checkpoints saved:", [name for name, _ in CHECKPOINTS["t1"]])

# Resume later (even in another process) from the last snapshot, after a human says yes.
_, last = CHECKPOINTS["t1"][-1]
state2, status2 = run("t1", state=last, start="publish", approved=True)
print("resumed:", status2, "| published:", state2.get("published"), "| log:", state2["log"])

# Time travel: replay from an earlier checkpoint with a changed value.
_, early = CHECKPOINTS["t1"][0]
early = dict(early, topic="caching")
state3, status3 = run("t2", state=early, start="draft")
print("replay from the first checkpoint with a changed topic:", state3["draft"], "|", status3)
print("lesson: state + checkpoints + an interrupt give you memory, human approval and replay without any framework magic")
```

**Predict first.** What is the goal of this example: A tiny state graph with a reducer, checkpoints, an approval pause and a replay? <details><summary>Check your prediction</summary>No framework: plain functions, a merge rule, a snapshot after every node and a pause before the publish step. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import json, copy</code>
2. Read: <code>out = dict(state)</code>
3. Read: <code>out&#91;k&#93; = state.get(k, &#91;&#93;) + v if isinstance(v, list) else v      # ...</code>
4. Read: <code>return out</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, copy
```
<details><summary>Check the blanks</summary><code>json</code></details>

### Agent middleware: fallback, call limit and message trimming
Three small wrappers stacked around a flaky primary model, tested offline with stand-in models. Save it as `middleware.py`.
```python
"""Agent middleware: small wrappers around a model call that add a fallback, a call limit and message trimming
without touching the agent loop. The 'models' are stand-ins so the example runs offline."""
class CallLimitExceeded(Exception): pass

def fallback(*others):
    def mw(call):
        def wrapped(messages):
            try:
                return call(messages)
            except ConnectionError:
                for alt in others:                       # try the cheaper or alternative model in order
                    try: return alt(messages)
                    except ConnectionError: continue
                raise
        return wrapped
    return mw

def call_limit(max_calls):
    def mw(call):
        used = [0]
        def wrapped(messages):
            used[0] += 1
            if used[0] > max_calls:                      # a runaway loop stops here, not on the invoice
                raise CallLimitExceeded(f"more than {max_calls} model calls")
            return call(messages)
        return wrapped
    return mw

def trim(max_messages, keep_first=True):
    def mw(call):
        def wrapped(messages):
            if len(messages) > max_messages:
                head = messages[:1] if keep_first else []    # the system message always survives
                messages = head + messages[-(max_messages - len(head)):]
            return call(messages)
        return wrapped
    return mw

def build(model, *middleware):
    for mw in reversed(middleware):                      # first in the list is the outermost wrapper
        model = mw(model)
    return model

seen = []
def primary(messages):
    raise ConnectionError("primary model down")
def backup(messages):
    seen.append(list(messages)); return f"backup answered ({len(messages)} messages)"

agent_model = build(primary, call_limit(3), trim(4), fallback(backup))
history = ["SYSTEM"] + [f"turn {i}" for i in range(1, 10)]
print(agent_model(history))
assert seen[0] == ["SYSTEM", "turn 7", "turn 8", "turn 9"]     # trimmed to 4, system message kept
agent_model(history); agent_model(history)
try:
    agent_model(history)
except CallLimitExceeded as e:
    print("stopped:", e)
else:
    raise AssertionError("limit not enforced")

def dead(messages): raise ConnectionError("also down")
all_down = build(primary, fallback(dead))
try: all_down(["hi"])
except ConnectionError: print("every model failed: the error reaches the caller")
```

**Predict first.** What is the goal of this example: Agent middleware: fallback, call limit and message trimming? <details><summary>Check your prediction</summary>Three small wrappers stacked around a flaky primary model, tested offline with stand-in models. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Agent middleware: small wrappers around a model call that add a ...</code>
2. Read: <code>without touching the agent loop. The &#x27;models&#x27; are stand-ins so the ...</code>
3. Read: <code>class CallLimitExceeded(Exception): pass</code>
4. Read: <code>return call(messages)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
"""Agent middleware: ___ wrappers around a model call that add a fallback, a call limit and message trimming
```
<details><summary>Check the blanks</summary><code>small</code></details>

## Try it
### Lab 1: Write the interfaces
Goal: own your boundary.
1. Define `VectorStore`, `Embedder` and `LLM` interfaces for a RAG app you have built.
2. Implement each once with plain SDK calls and write a conformance test.

**Verify:** you can replace one implementation and the test suite still passes.

### Lab 2: Framework versus plain code
Goal: judge a framework with evidence.
1. Build the same small RAG question-answering flow in plain Python and in one framework.
2. Compare lines of code, clarity of the trace, and the effort to find a deliberately broken prompt.

**Verify:** you have a one-page decision record with the comparison.

### Lab 3: Capacity plan
Goal: turn guesses into numbers.
1. Use the planning example with your expected vector count, dimension and growth.
2. Add a quantization option and the disk needed for re-scoring.

**Verify:** you can state memory needs for today and in 12 months, with the assumptions.

### Lab 4: Break filtered search
Goal: see the failure.
1. In PostgreSQL with pgvector (or any database you choose), create an HNSW index and run queries whose filters match 50, 10 and 1 percent of rows.
2. Count the results returned, then enable iterative scanning (or the database's equivalent).

**Verify:** you can show a filtered query that returns too few rows before the fix and a full result set after.

### Lab 5: Embedding migration drill
Goal: rehearse the risky operation.
1. Build a second index with a different embedding model beside the first.
2. Compare both on your evaluation set and write the cutover and rollback steps.

**Verify:** a teammate can follow your steps and switch back within minutes.

### Lab 6: Honest benchmark
Goal: compare two databases fairly.
1. Load the same 100,000 vectors into two systems and tune each to recall@10 of 0.95.
2. Record p50 and p95 latency, throughput at 8 clients, memory and build time, with and without a filter.

**Verify:** your table states the recall, hardware and data, and a reader can repeat it.

### Lab 7: Reorder the layers
Goal: see why order matters.
1. In `middleware.py` move `call_limit` to the innermost position.
2. Run the example with the primary model failing and count the calls the limit sees.

**Verify:** you can explain why the limit counts differently when it sits outside or inside the fallback.

## Common mistakes
- **Adopting a framework before writing the raw calls** — you cannot debug what you do not understand → write the plain version first.
- **Importing framework types throughout the app** — migration touches everything → keep them behind adapters.
- **Floating dependency versions** — a minor release breaks production → pin and upgrade with tests.
- **Choosing a database from a vendor chart** — workloads differ → benchmark with your data, filters and recall target.
- **Comparing latency at different recall** — an unfair race → tune each system to the same recall first.
- **Ignoring filter selectivity** — post-filtering returns too few results → test filters at several selectivities.
- **Changing embedding models in place** — mixed vectors are meaningless → dual index, evaluate, cut over.
- **No tenant filter test** — one missing clause leaks data → write an isolation test.

- **Swallowing every error in a fallback layer** - real bugs look like outages → fall back only on the errors you expect, such as connection failures.

## Security notes
- **Dependency and supply-chain risk** — AI frameworks pull in many packages and community integrations; use lockfiles with hashes, scan for advisories, install only the packages named in official documentation and review anything that executes code ([LLM & AI Application Security](#llm-security)).
- **Tenant isolation in vector stores** — enforce tenant and permission filters in code, test them, and prefer isolation features of the database for high-risk data.
- **Embeddings are sensitive data** — vectors can reveal information about their source text; protect them with the same access control, encryption and retention as the documents.
- **Exposed databases** — default configurations of some vector databases have no authentication; never expose ports publicly, enable authentication and TLS and restrict networks.
- **Unsafe deserialisation** — some libraries load pickled indexes or models; load only files you created or can verify.
- **Secrets in framework logs and traces** — tracing tools can capture prompts and keys; mask secrets and restrict access to trace storage.

## Interview questions
**Q:** When would you not use an AI framework?
**A:** When the pipeline is simple and stable enough to write in a hundred lines of plain code with the provider SDK, because that is easier to debug, has fewer dependencies and keeps prompts visible. I adopt a framework for specific needs such as durable multi-step state, many integrations or shared tracing.

**Q:** How do you avoid framework lock-in?
**A:** I define my own small interfaces for the vector store, retriever, embedder and model, implement them with adapters, keep framework types out of business logic and prove adapters equivalent with a shared conformance test.

**Q:** Compare pgvector with a dedicated vector database.
**A:** pgvector keeps vectors with relational data, transactions and permissions in a system the team already runs, and works well up to tens of millions of vectors. Dedicated databases offer more scale features such as sharding, richer filtering and quantization, at the cost of another system to operate.

**Q:** Why can filtered vector search return too few results?
**A:** Approximate indexes return the nearest candidates first and the filter is applied afterwards, so if few of those match, the result list is short. Fixes are in-search filtering, iterative index scans such as pgvector 0.8.0 provides, a larger candidate list or filtering first when the filter is very selective.

**Q:** How do you size a vector database?
**A:** From vector count, dimension and bytes per value, plus graph links and about thirty percent overhead, times replicas, then reduce with quantization if needed and confirm with a load test on real data and filters.

**Q:** How do you change the embedding model of a live system?
**A:** Add a model-version field, build a second index beside the first, dual-write new documents, compare both on an evaluation set and live traffic, cut over only when the new index wins and keep the old one for rollback.

**Q:** What makes a vector-database benchmark trustworthy?
**A:** Real data and filters, a fixed recall target with each system tuned to it, percentiles and throughput under concurrency, writes included, repeated runs on the same hardware, and a total cost view.

**Q:** How do you secure a multi-tenant vector store?
**A:** I enforce the tenant and permission filter in server-side code or database features, test isolation with automated cases, authenticate and encrypt all connections and avoid putting sensitive text into logs and traces.

**Q:** When is a framework worth using?
**A:** When it removes real complexity such as connectors, tracing or orchestration. For a simple prompt and parse flow, calling the API directly is easier to debug.

**Q:** What is approximate nearest neighbour search?
**A:** It finds close vectors without comparing against every one, using structures such as HNSW graphs, trading a little recall for large speed gains.

**Q:** How do you choose a vector database?
**A:** I consider scale, filtering needs, hybrid search, operations burden, cost and whether an existing database such as Postgres with pgvector is enough.

**Q:** What happens if you change the embedding model?
**A:** Old and new vectors live in different spaces and are not comparable, so I must re-embed the corpus and rebuild the index.


**Q:** How do you choose between LangGraph, CrewAI and a provider SDK?
**A:** I write the raw loop first, then list the gap I want a framework to fill. A graph framework fits long-running work that needs checkpoints and human pauses, a role-based crew fits quick multi-agent prototypes, and a provider SDK fits when I want that provider's runtime and permissions. I keep tools, prompts and tests outside the framework so I can switch.

**Q:** What do checkpoints and interrupts give an agent workflow?
**A:** A snapshot of the state after every step lets a run resume after a crash, continue a conversation by thread id and replay from an earlier point. An interrupt pauses before a risky node until a person approves, and the snapshot means the wait can be as long as needed.

**Q:** Why implement fallbacks and limits as middleware instead of inside the agent?
**A:** They are policies that apply to every model call. As separate layers they can be tested alone, reordered, reused across agents and changed without touching the agent's logic.

## Quiz
### What is the main risk of heavy framework abstraction?
- [ ] It makes code run on GPUs only
- [x] It can hide the actual prompts and responses and make debugging harder
- [ ] It removes the need for tests
- [ ] It forbids logging
> Know what the framework does under the hood.

### What does the ports-and-adapters pattern achieve here?
- [ ] Faster embeddings
- [x] Your application depends on your own interfaces, so backends can be swapped by changing an adapter
- [ ] Automatic backups
- [ ] Free hosting
> A conformance test keeps adapters honest.

### Why pin exact dependency versions for AI libraries?
- [ ] To use older models
- [x] APIs change often and unplanned upgrades can break production
- [ ] To reduce token costs
- [ ] Because pip requires it
> Upgrade deliberately with tests.

### Roughly how much raw memory do 1 million 768-dimensional float32 vectors need?
- [ ] 30 MB
- [x] About 3 GB
- [ ] About 300 GB
- [ ] 3 TB
> One million times 768 times 4 bytes.

### Why can post-filtering return fewer than k results?
- [ ] The database is broken
- [x] The nearest candidates may not match the filter, so most are discarded afterwards
- [ ] Filters disable the index
- [ ] k is capped at 4
> Selective filters make this worse.

### What does pgvector's iterative index scan do?
- [ ] Rebuilds the index
- [x] Keeps scanning the index until enough rows pass the filter or a limit is reached
- [ ] Deletes duplicates
- [ ] Changes the embedding model
> Available from version 0.8.0.

### What is the right way to compare two vector databases on speed?
- [ ] Compare average latency at whatever recall each gives
- [x] Tune both to the same recall target, then compare percentiles, throughput and cost
- [ ] Use the vendors' charts
- [ ] Compare only index build times
> Equal recall first.

### Why not swap an embedding model in place?
- [ ] It breaks licences
- [x] Vectors from different models are not comparable, so you must re-embed and validate
- [ ] It deletes your documents
- [ ] It speeds up queries too much
> Use a second index and a cutover gate.

### Where should the tenant filter be enforced?
- [ ] In the prompt only
- [x] In server-side code or database features, with automated isolation tests
- [ ] In the browser
- [ ] It is optional
> A missing filter is a data breach.

### What should always be kept so the vector index can be rebuilt?
- [ ] Only the vectors
- [x] The source documents and metadata in a system of record, plus the embedding configuration
- [ ] The prompts only
- [ ] Nothing
> Indexes are derived data.

### In a middleware stack, which layer sees the request first?
- [ ] The innermost
- [x] The first one in the list, the outermost
- [ ] The last in the list
- [ ] The model
> Each layer wraps the next, so the first in the list is the outside wrapper.

### Recall (RAG Systems): what does a retriever do?
- [ ] Writes final answers
- [ ] Trains models
- [ ] Compiles code
- [x] Finds relevant text
> It finds evidence.

### Recall (Architecture): what is a port in ports and adapters?
- [ ] A network socket only
- [ ] A cable
- [ ] A server
- [x] An interface your core depends on
> Ports are interfaces.

### Recall (AI Math): what does cosine similarity compare?
- [x] Direction of vectors
- [ ] File size
- [ ] Time
- [ ] Colour
> It compares direction.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Framework choice | Try the 100-lines test; adopt for state, integrations or tracing |
| Lock-in | Own interfaces, adapters, conformance tests |
| Dependencies | Pin versions, lockfile with hashes, scan, official packages only |
| Database shapes | Library, embedded, Postgres, dedicated, search engine, managed |
| Memory estimate | N x d x bytes + graph links, x1.3 overhead, x replicas |
| Reduce memory | float16 or int8, product or binary quantization with re-scoring |
| Filtering | Pre, post or in-search; selective filters need iterative or in-search |
| Tenancy | Per tenant, shared with filter, or partitioned; test isolation |
| Migrations | Version field, second index, dual-write, evaluate, cut over, roll back |
| Benchmarks | Own data, same recall, percentiles, concurrency, cost, repeat |
| Agent middleware | Wrappers around the model call for fallback, call limits and trimming; first layer is outermost |

## Go deeper
- [RAG Systems](#rag-systems), [AI Agents](#ai-agents) (agent frameworks and MCP), [AI Backend and APIs](#ai-backend-apis), [MLOps and LLMOps](#mlops-llmops), [AI Infrastructure](#ai-infrastructure) (serving), [LLM & AI Application Security](#llm-security).
- Anthropic, Building effective agents (the section on frameworks): https://www.anthropic.com/research/building-effective-agents
- LangChain, LangGraph and LlamaIndex documentation and the practitioner comparisons of them with plain SDK builds.
- pgvector documentation, including indexing and iterative scans: https://github.com/pgvector/pgvector
- Research on filtered vector search in PostgreSQL: https://arxiv.org/abs/2603.23710 and the survey of filtering strategies in vector databases: https://arxiv.org/abs/2602.11443
- Vendor index-selection guides for flat, IVFFlat, HNSW and DiskANN (for example Microsoft Learn's vector index selection guide).
- ANN-Benchmarks, and Qdrant, Weaviate and Milvus documentation for filtering and quantization features.
- Cosmic Python, Architecture Patterns with Python (ports and adapters).
- freeCodeCamp, "Agentic AI: Complete Course for Beginners" (a very long LangChain and LangGraph course; I sampled sections on state graphs, memory, checkpoints and human approval, not the whole 20-plus hours). The lesson example is my own plain-Python sketch of those ideas.
- LangChain documentation: agent middleware — the ready-made fallback, call-limit and summarisation layers.
- Source note: the agent supervisor, memory and middleware sections were studied from a LangChain and LangGraph course you shared; the explanations and code are original.
