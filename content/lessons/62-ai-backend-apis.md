---
id: ai-backend-apis
title: "AI Backend and APIs: Streaming, Queues, Rate Limits, Caching, Cost and Security"
group: AI Engineering
order: 62
level: advanced
time: 22h
summary: Build the service around the model. API and schema design for LLM endpoints, streaming with server-sent events, long-running jobs and idempotency, timeouts and retries with jitter, token-aware rate limiting and cost control, exact and semantic caching, authentication and multi-tenancy against the OWASP API Top 10, and observability.
clear: true
---
## Overview
A model is useless until it sits behind a dependable service. This module covers the backend that wraps models (yours or a provider's): the **API contract**, how to **stream** tokens, how to run **slow work** safely, how to survive **provider failures**, how to **limit** traffic and **control cost**, how to **cache**, how to **secure** the endpoints and how to **observe** them. Large Language Models taught how to call a model, RAG Systems how to retrieve, AI Agents how to build agents; this module is about turning those into a service that other people and systems rely on.

AI traffic differs from ordinary web traffic in ways that change design. Responses take **seconds to minutes** instead of milliseconds. Every call costs **real money that depends on token counts**, not request counts. Output arrives as a **stream**. Providers **rate-limit** you, and errors are often transient. The same prompt may give different answers, so **caching and idempotency** need thought. And the content is an attack surface: user text can carry **prompt injection** and a model's output can carry harmful markup, so the usual API security rules apply with extra care.

Sources behind this module: practitioner guides to FastAPI and server-sent events for LLM streaming, the WHATWG definition of server-sent events, gateway and rate-limiting write-ups on token-aware limits, retry-with-jitter guidance, and the OWASP API Security Top 10 (2023 edition). Text, code and exercises are written for this course. The runnable examples use only the Python standard library and simulate providers and clocks so the logic is testable; the FastAPI service snippet was written from documentation and not run here because FastAPI is not installed in this environment. Provider SDKs and framework versions change, so check current documentation.

**You will be able to:**
- Choose sync, streaming or asynchronous endpoints.
- Design schemas, stream with SSE and run long jobs with queues.
- Make calls reliable and control rate, cost and caching.
- Secure and observe AI APIs.

**Before you start:** You know Python APIs ([Python for AI](#python-for-ai)), backend basics ([Networking](#networking)) and LLMs ([Large Language Models](#large-language-models)).

## Why it matters
**Before:** a chatbot endpoint calls the provider directly from the web handler. Under load it times out, retries immediately in a tight loop, hits the provider's rate limit, bills a surprise amount when someone scripts it, and leaks one customer's conversation to another through a shared cache.

**After:** requests are validated, authenticated and budgeted; the service streams tokens with resumable events; retries use backoff with jitter inside a deadline; caches are keyed by tenant, model and prompt version; every call is metered; and a dashboard shows time to first token, errors and spend per customer.

**Real-world example:** a Nigerian fintech's support assistant serves thousands of chats on a mobile network where connections drop. Resumable streams let the app continue after a signal gap, idempotency keys stop duplicate dispute tickets, token-aware limits keep one noisy tenant from exhausting the provider quota, and a daily budget alert catches a runaway script before the invoice does.

## Diagram
```mermaid
flowchart LR
    C[Client / app] -->|HTTPS| E[API edge<br/>auth, validation,<br/>rate limits]
    E --> S[AI service<br/>prompts, RAG, tools]
    S --> G[Model gateway<br/>routing, retries,<br/>cache, budgets]
    G --> P1[Provider A]
    G --> P2[Provider B / self-hosted]
    S --> Q[(Job queue)] --> W[Workers]
    S --> O[(Logs, traces,<br/>metrics, cost ledger)]
    G --> O
```
Cross-cutting concerns (limits, retries, caching, budgets, redaction, logging) live in one gateway layer instead of being scattered through feature code.

## Core concepts
### Shapes of AI endpoints: sync, streaming and asynchronous jobs
Pick the interaction shape by how long the work takes and who is waiting. **Synchronous request-response** suits short calls (classification, extraction, embeddings) that finish within a few seconds. **Streaming** suits interactive generation: the client sees the first tokens quickly, which improves perceived speed and lets users stop early. **Asynchronous jobs** suit work that takes tens of seconds to minutes or more (long documents, batch embedding, agent runs, image or video generation): the client submits a job and gets an **id**, then polls, subscribes to events or receives a **webhook** when it is done.

A good backend often offers more than one shape over the same core function. Keep business logic out of the HTTP layer so the same function can serve a sync endpoint, a stream and a queue worker. Choose the model call mode on purpose: **batch APIs** from providers cost less and are meant for non-urgent bulk work. Plan the **timeout budget** from the outside in: a mobile client may give up after 30 to 60 seconds, a load balancer may close idle connections sooner, and each internal hop needs a shorter timeout than the one that calls it.

- **Sync:** short calls, one response.
- **Streaming:** interactive output, first tokens fast.
- **Async job:** submit, get an id, poll or be notified.
- **Batch mode:** cheaper bulk work with relaxed deadlines.
- **Timeout budget:** each inner timeout shorter than the outer.

<!-- flow: Short task:code|Interactive chat:users|Long task:server|Pick the right shape:check -->
<!-- say: Short work can use a plain request and response. | Interactive chat should stream tokens. | Long work should be a job with an id. -->
<!-- ex: 5 -->
<!-- q: For work that takes minutes, the client should receive a job what? | job = submit(task); return job.___ | id | Then it polls or gets a webhook. -->

<!-- simple: Pick how the client waits: instantly, as a stream or later. -->
<!-- deep: Synchronous, streaming and job-based endpoints. -->

### API and schema design for LLM endpoints
Design the contract before the code. Use **typed request and response schemas** (Pydantic models in FastAPI generate validation and an OpenAPI document automatically). Validate **everything**: allowed model names, maximum prompt size, a ceiling on `max_tokens`, temperature range, the roles in a message list, and **reject unknown fields** so clients cannot smuggle parameters through. Keep the public API **stable and versioned** (`/v1/...`) and decouple it from any provider's format, so changing provider or model does not break clients; return your own model aliases rather than provider-internal ids, and record the exact model and prompt version used in the response metadata for debugging.

Use consistent **error responses**: a machine-readable code, a human message, the field at fault and a request id. The "problem details" style (type, title, status, detail) is a good model. Choose status codes carefully: 400 or 422 for invalid input, 401 and 403 for authentication and permission, 404 for missing resources, **429** for rate limits (with a `Retry-After` header), 5xx for your failures and 502 or 503 or 504 for provider failures. Return **usage** (input and output tokens, cost estimate) so clients can see what they spent. Add **idempotency keys** to endpoints with side effects, **pagination** for lists and **request ids** in every response and log line. Document it, publish the OpenAPI file and write contract tests.

- **Typed schemas and OpenAPI:** validation and documentation from one definition.
- **Reject unknown fields and ceilings:** prompt size, token cap, allowed models.
- **Stable versioned contract:** independent of the provider's format.
- **Consistent errors and status codes:** 422, 429 with `Retry-After`, 5xx.
- **Metadata:** model alias, prompt version, usage and request id.

<!-- flow: Define schema:doc|Validate every field:lock|Return typed result and usage:chart|Version the contract:check -->
<!-- say: Describe requests and responses with a typed schema. | Validate every field and reject unknowns. | Return a typed result with usage, under a versioned path. -->
<!-- ex: 0 -->
<!-- q: Which HTTP status code means the client has been rate limited? | raise HTTPException(status_code=___) | 429 | Send a Retry-After header too. -->

<!-- simple: Design the contract before the code. -->
<!-- deep: Typed request and response schemas, versioning and errors. -->

### Streaming with server-sent events
**Server-sent events (SSE)** are the standard way to stream LLM output to browsers and apps: a long-lived HTTP response with `Content-Type: text/event-stream` whose body is a series of events separated by blank lines. Each event can have an `id`, an `event` name and `data`. SSE is one-way (server to client), uses plain HTTP, works through most proxies, and browsers' `EventSource` reconnects automatically and sends the **`Last-Event-ID`** header so the server can resume. WebSockets are bidirectional and suit interactive audio or collaborative features, but are more work to run behind proxies; for text generation SSE is usually enough.

Streaming has sharp edges. **Once streaming starts, the HTTP status line has been sent**, so you cannot change it to an error; send errors as a final `error` event and a clear `done` marker. Stream **structured events** (`token`, `tool_call`, `usage`, `error`, `done`) rather than raw text so clients can handle tool use. Send **heartbeats** (comment lines) so proxies do not close an idle connection and disable **proxy buffering** (for example the `X-Accel-Buffering: no` header on nginx). Handle **client disconnects** by cancelling the upstream model call to stop paying for tokens nobody reads. For resumability, store events by run id and replay from `Last-Event-ID`. Count **time to first token (TTFT)** and **tokens per second** separately from total latency. Each open stream holds a connection and a provider concurrency slot for its whole duration, so apply **per-user concurrent-stream limits**.

- **SSE format:** `id`, `event`, `data`, blank line between events.
- **Errors after start:** send an error event, not a new status code.
- **Heartbeats and no buffering:** keep proxies from stalling the stream.
- **Cancel upstream on disconnect:** stop paying for unread tokens.
- **Resume with `Last-Event-ID`:** replay stored events.

<!-- flow: Client opens stream:user|Server sends events with ids:gear|Connection drops:fire|Resume from last id:check -->
<!-- say: The client opens an event stream. | Each event has an id. | After a drop the client resumes from the last id it saw. -->
<!-- ex: 3 -->
<!-- q: Which header lets an SSE client resume after a disconnect? | last_id = request.headers.get('Last-Event-___') | ID | The browser sends it automatically on reconnect. -->

<!-- simple: SSE pushes text to the client as it is generated. -->
<!-- deep: Server-sent events, framing, heartbeats and cancellation. -->

### Long-running work: queues, workers, idempotency and webhooks
When a request cannot finish inside a normal timeout, move it to a **job queue**. The API validates the request, stores a job record (`queued`), enqueues it and returns `202 Accepted` with a job id and a status URL. **Workers** pull jobs, run them (calling models, tools or GPUs), record progress and results and mark them `succeeded` or `failed`. Clients **poll** the status endpoint, subscribe to **events**, or register a **webhook** that your service calls on completion (sign webhook payloads and retry failed deliveries with backoff). Use a real queue (a managed queue, Redis-backed task queue, or a database table with `SELECT ... FOR UPDATE SKIP LOCKED`) and design workers to be **stateless and horizontally scalable**.

Retries and double clicks happen, so make job creation **idempotent**: the client sends an **idempotency key**; the server stores the key with the job and returns the same job for a repeated key within a window. Make worker steps idempotent too, because queues usually deliver **at least once**. Use **visibility timeouts**, a **retry limit** with backoff and a **dead-letter queue** for jobs that keep failing, plus **cancellation** and **priorities**. Keep job inputs and outputs small in the queue and store large files in object storage by reference. Record every state change so you can answer "what happened to job 123?".

- **202 plus job id:** accept now, finish later.
- **Poll, events or webhooks:** three ways to get results.
- **Idempotency keys:** a retry returns the same job.
- **At-least-once delivery:** make steps safe to repeat.
- **Dead-letter queue:** park repeatedly failing jobs.

<!-- flow: Submit with key:user|Queue job:server|Worker runs:gear|Poll or webhook:check -->
<!-- say: The client submits work with an idempotency key. | The job is queued and a worker runs it. | The client polls, or your service calls its webhook. -->
<!-- ex: 5 -->
<!-- q: Which key makes repeated submissions of the same request safe? | headers['___-Key'] = uuid4().hex | Idempotency | The server returns the same job. -->

<!-- simple: Slow work belongs in a queue with workers. -->
<!-- deep: Idempotency keys, retries and webhooks. -->

### Reliability: timeouts, retries, circuit breakers and fallbacks
Provider calls fail in predictable ways: timeouts, connection resets, **429** rate limits and **5xx** overloads. Handle them deliberately. Set **explicit timeouts** for connect, first byte and total time; never use the library default of "wait forever". **Retry only what is safe**: transient errors (429, 500, 502, 503, 504, network resets) and **idempotent** calls; never blindly retry calls with side effects, and never retry validation errors (400). Use **exponential backoff with jitter** (a randomised delay) so a fleet of clients does not retry in lockstep and create a retry storm, honour a provider's **`Retry-After`** header, cap the number of attempts and cap total time by the request's **deadline**, so a retry never outlives the caller.

Add a **circuit breaker**: after repeated failures stop calling the provider for a short period and fail fast (or use a fallback) instead of piling up slow requests; test it periodically with a trial call. Provide **fallbacks**: a second provider or model, a cached answer, a simpler response or a clear "try again later". Limit **concurrency** with a semaphore so a slow provider cannot consume every worker. For streams, decide what a retry means mid-stream (usually restart with a note, or resume from stored events). Test failure paths on purpose with fault injection: kill the provider, add latency, return 429s and malformed bodies.

- **Timeouts at every hop:** connect, first byte, total.
- **Backoff with jitter and `Retry-After`:** avoid retry storms.
- **Retry only idempotent, transient failures.**
- **Circuit breaker:** fail fast when a dependency is down.
- **Fallbacks and concurrency limits:** degrade gracefully.

<!-- flow: Call provider:net|Transient error:fire|Wait with jitter:gear|Retry or fall back:check -->
<!-- say: A provider call fails with a transient error. | Wait a randomised, growing delay and respect Retry-After. | Retry within the deadline, then fall back. -->
<!-- ex: 2 -->
<!-- q: Adding randomness to retry delays is called what? | delay = min(cap, base * 2 ** n) * random.random()  # ___ | jitter | It prevents synchronised retries. -->

<!-- simple: Provider calls fail, so plan for it. -->
<!-- deep: Timeouts, retries with backoff, circuit breakers and fallbacks. -->

### Rate limiting, quotas and cost control
Ordinary request-per-second limits are not enough, because one LLM request can cost 100 times another. Limit on several axes at once: **requests per minute (RPM)**, **tokens per minute (TPM)** and **concurrent streams**, plus **daily or monthly spend** per tenant. A **token bucket** is the standard algorithm: the bucket holds up to `capacity` units and refills at `rate` per second; each request removes units in proportion to its **estimated cost** (input tokens plus the maximum output tokens); if there are not enough units the request is rejected with **429** and a `Retry-After` telling the client when to return. After the call, **reconcile** with the provider's reported usage and refund the unused estimate. Compare your local token estimates with provider-reported usage regularly, since tokenizer differences cause drift.

Do this at a **gateway** so every feature shares the same rules, and **partition quota** across tenants, workloads and API keys so no single consumer can use the whole provider allowance. Attach a **cost ledger**: record tenant, model, input and output tokens, cached tokens and price version for every call, and compute spend from it. Set **budgets with alerts** (for example at 80 percent and 100 percent), hard caps for free tiers and an emergency **kill switch**. Use cheaper models for easy requests (**routing or cascades**), set **`max_tokens` ceilings** and keep prompts short. Remember that provider limits reflect their own capacity, so also respect them with client-side throttling.

- **RPM, TPM, concurrency, spend:** four things to limit.
- **Token bucket with estimated cost:** reject with 429 and `Retry-After`.
- **Reconcile with real usage:** refund overestimates.
- **Per-tenant partitions and budgets:** isolation and alerts.
- **Routing and ceilings:** cheaper models and capped output.

<!-- flow: Estimate request cost:chart|Check bucket and budget:lock|Call model:robot|Reconcile usage:check -->
<!-- say: Estimate the cost from the prompt and the maximum output. | Check the token bucket and the tenant's budget. | After the call, reconcile with the real usage. -->
<!-- ex: 1 -->
<!-- q: Which algorithm refills at a steady rate and spends units per request? | limiter = ___Bucket(rate=100, capacity=500) | Token | It allows bursts up to the capacity. -->

<!-- simple: Request counts are not enough, tokens cost money. -->
<!-- deep: Rate limits by tokens, quotas and budgets. -->

### Caching: prompt caching, exact caches and semantic caches
Three caches help, with different risks. **Provider prompt caching** makes a repeated long prefix (system prompt, tool definitions, documents) cheaper and faster; structure prompts with stable content first and variable content last, and check the provider's rules for minimum sizes and lifetimes. An **exact-match response cache** stores the answer for an identical request. Build the key from everything that affects the answer: **tenant, model, prompt version, normalised messages and all generation parameters**; a key that omits the tenant can leak one customer's answer to another. Use short **TTLs**, skip caching when `temperature` is high or the answer depends on live data, and never cache personal or sensitive responses without a clear policy.

A **semantic cache** returns a stored answer when a new question is *similar* enough (by embedding similarity). It can save a large share of cost on repetitive traffic, but the threshold is a trade-off: set it too low and it returns a confident answer to a **different question** ("when is tuition due" versus "when is tuition refunded" look very close). Use high thresholds, scope the cache per tenant, restrict it to questions with stable answers (FAQ-style), add a reranker or exact-entity check before serving a hit, log hits for review and measure its error rate on a labelled set. Always provide a way to **invalidate** caches when documents, prompts or models change; include versions in the key.

- **Prompt caching:** stable prefix first.
- **Exact cache keys:** tenant, model, prompt version, messages, parameters.
- **Semantic cache risk:** near questions with different answers.
- **Scope, TTL and invalidation:** per tenant, short, versioned.
- **Measure hit rate and wrong-hit rate.**

<!-- flow: Build key with tenant and version:lock|Lookup:db|Hit returns:check|Miss calls model and stores:robot -->
<!-- say: Build a key that includes the tenant and every parameter. | Look it up before calling the model. | On a miss, call the model and store the answer with a TTL. -->
<!-- ex: 4 -->
<!-- q: What must a cache key include to stop one customer seeing another's answer? | key = hash(___, model, prompt_version, messages) | tenant | Otherwise answers can leak across customers. -->

<!-- simple: Three caches help in different ways. -->
<!-- deep: Prompt caching, exact caches and semantic caches. -->

### Authentication, authorisation, multi-tenancy and the OWASP API Top 10
AI endpoints are APIs first, and the **OWASP API Security Top 10 (2023)** applies directly. **Broken object level authorization (API1)**: every handler that takes an id (a conversation, document, job) must check that this caller owns it; most data breaches in chat products are a missing check on `/conversations/{id}`. **Broken authentication (API2)**: use proven mechanisms (OAuth 2.0 or OpenID Connect for users, short-lived signed tokens, API keys that are hashed at rest, scoped and rotatable), never roll your own. **Broken object property level authorization (API3)**: return only the fields a caller may see and ignore client-supplied fields such as `role` or `tenant_id` (mass assignment). **Unrestricted resource consumption (API4)**: enforce the token, concurrency and spend limits from the previous section, request size limits and timeouts. **Broken function level authorization (API5)**: admin and tool-management routes need separate permissions. **Unrestricted access to sensitive business flows (API6)**: protect high-value flows such as refunds, password reset and bulk generation against automation. **Server-side request forgery (API7)**: if a tool or "fetch this URL" feature lets users or the model supply URLs, resolve and allowlist hosts and block internal addresses and cloud metadata endpoints. **Security misconfiguration (API8)**, **improper inventory management (API9)** (old versions and forgotten endpoints) and **unsafe consumption of APIs (API10)**: treat third-party and model responses as untrusted input, which in AI means **model output is untrusted**: validate structured output, escape it before putting it in HTML or SQL, never execute it and never let it choose recipients or URLs unchecked.

For **multi-tenancy**, carry the tenant id from the authenticated token (never from the request body), apply it in every query and cache key, isolate vector-store filters ([AI Frameworks and Vector Databases](#ai-frameworks-vector-databases)), and log tenant ids for audit. Apply **least privilege** to provider keys (separate keys per environment and service, spend limits) and keep secrets in a secret manager. Store minimal personal data, redact it from logs, encrypt in transit and at rest, and follow the Nigeria Data Protection Act and the regulations of any market you serve. Add security headers, restrict CORS to known origins and run dependency and container scans in CI ([DevSecOps Pipeline](#devsecops), [Software Supply Chain Security](#supply-chain), [LLM & AI Application Security](#llm-security) and [AI-Native DevSecOps](#ai-native-devsecops)).

- **BOLA first:** check ownership on every object id.
- **Strong authentication:** OAuth/OIDC, hashed scoped keys.
- **Tenant from the token, never the body.**
- **SSRF controls:** allowlist outbound hosts for any fetching tool.
- **Model output is untrusted input.**

<!-- flow: Authenticate:lock|Authorise this object:shield|Limit resources:chart|Validate model output:check -->
<!-- say: Authenticate the caller with a proven mechanism. | Check that this caller owns the object. | Limit resources and treat model output as untrusted. -->
<!-- ex: 0 -->
<!-- q: Which OWASP API risk is a missing ownership check on an object id? | # API1: Broken Object Level ___ | Authorization | Check ownership in every handler. -->

<!-- simple: AI endpoints need the same security as any API. -->
<!-- deep: Authentication, authorisation, tenant isolation and the OWASP API Top 10. -->

### Observability and operating the service
You cannot run what you cannot see. Emit **structured logs** (JSON) with request id, tenant, route, model alias, prompt version, status, latency, token counts and cost, and **redact** secrets and personal data (log prompts only where policy allows, with retention limits). Emit **metrics**: request rate, error rate by type, latency percentiles, **time to first token**, tokens per second, queue depth, job age, cache hit and wrong-hit rates, rate-limit rejections, provider error rates and spend per tenant. Use **distributed traces** (OpenTelemetry) that connect the API, retrieval, tool calls and model calls so you can see where a slow request spent its time. Define **service-level objectives** (for example 99 percent of requests start streaming within 2 seconds) and alert on **symptoms users feel** plus budget breaches, not only on CPU.

Operate with the habits from earlier modules: configuration and secrets from the environment, **health and readiness endpoints** (readiness checks dependencies; liveness only checks the process), graceful shutdown that lets streams finish, containers with pinned base images ([Docker & Compose](#docker)), automated tests including contract tests and fault-injection tests, canary or blue-green deploys, and rollback plans. Version prompts and model aliases like code, and record them in each trace so a regression can be tied to a change. Keep a runbook for the three incidents you will see: provider outage, runaway spend and a leaked key. [MLOps and LLMOps](#mlops-llmops) covers evaluation and monitoring of model quality; [AI Infrastructure](#ai-infrastructure) covers serving your own models.

- **Structured, redacted logs:** request id, tenant, model, tokens, cost.
- **Metrics that matter:** TTFT, errors, queue depth, spend, cache wrong-hits.
- **Traces:** one request across retrieval, tools and models.
- **SLOs and alerts:** user-visible symptoms and budgets.
- **Health checks, graceful shutdown, canary deploys.**

<!-- flow: Log each request:doc|Measure latency and cost:chart|Trace across services:eye|Alert on SLO and budget:fire -->
<!-- say: Log every request with ids, tokens and cost, minus secrets. | Track latency, errors and spend as metrics. | Trace across components and alert on user-visible symptoms. -->
<!-- ex: 6 -->
<!-- q: Which metric measures the delay before the first streamed token? | metrics.observe('___', seconds) | ttft | Time to first token. -->

<!-- simple: You cannot run what you cannot see. -->
<!-- deep: Logs, metrics and traces with request IDs and token counts. -->

### REST in practice: resources, methods, status codes and safe retries
Most AI endpoints are ordinary web APIs underneath, so the REST basics still decide whether clients can use them. REST models things as **resources** with addresses (`/notes/7`) that clients act on with a small fixed set of verbs, sending and receiving **representations** such as JSON. Calls are **stateless**: each request carries what the server needs, so any instance can answer it. The verbs differ in safety. `GET` reads and changes nothing. `PUT` replaces a resource at a known address, so repeating it leaves the same final state. `DELETE` removes, and repeating it is harmless in effect. `POST` creates or triggers something and is not idempotent, so a retry can duplicate the work unless you add an idempotency key.

Status codes are part of the contract: `200` success, `201` created with a `Location` header, `204` success with no body, `400` bad request, `401` and `403` for who you are and what you may do, `404` not found, `409` conflict, `429` too many requests, and `5xx` for server faults. Return a consistent error body and use the right code, because clients, retries and monitoring all read it. When a client calls a third-party API, the same facts apply the other way: read its documentation, send keys in headers, never in URLs, and respect its rate limits.

- **Resource:** a noun with an address.
- **Safe and idempotent verbs:** GET reads; PUT and DELETE repeat safely.
- **POST:** not safe to retry without a key.
- **Status codes:** the machine-readable result.
- **Stateless:** every request is self-contained.

<!-- flow: Client:users|Request with verb:gear|Resource at address:doc|Status code back:check|Safe to retry?:shield -->
<!-- say: A REST API exposes resources at addresses and a few verbs. | The status code tells the client what happened. | Idempotent verbs can be retried, POST needs a key. -->
<!-- ex: 8 -->
<!-- q: Which HTTP method creates a resource and is not safe to retry blindly? | method = ___ | POST | Think create. -->

<!-- simple: Most AI endpoints are ordinary REST with a few twists. -->
<!-- deep: Resources, methods, status codes and safe retries. -->

### Graceful shutdown: draining work before a service stops
Servers are stopped all the time: every deploy, scale-down or node move sends the process a termination signal (SIGTERM). If the process just dies, requests in flight are cut off and a client sees an error for a request that was only a moment from finishing. A **graceful shutdown** does three things in order. First, **stop accepting** new work (the instance reports itself not ready, so the load balancer sends no more). Second, **drain**: let the requests and jobs already running finish. Third, **close** what you hold, such as database pools and message connections, and exit.

Put a **deadline** on the drain. An orchestrator like Kubernetes waits a set time (30 seconds by default) after SIGTERM and then sends SIGKILL, which cannot be caught, so your own limit must be shorter, say 10 seconds, and any work still running at the limit should be abandoned safely (a job handler that is idempotent can simply be retried elsewhere). In Go this is done by passing a **context**, an object that carries a deadline and a cancel signal down through every call; cancel the parent and every child sees it. Keep two health endpoints apart: **liveness** says "the process is alive" and **readiness** says "this instance can serve traffic right now", which is the one that goes false during shutdown. A service that cannot reach its database at startup should exit at once and let the orchestrator restart it, rather than look healthy while failing every request.

- **Order:** stop accepting, drain in-flight work, close resources, exit.
- **Deadline:** finish before the orchestrator's kill time.
- **Context:** carries cancellation and deadlines through the call chain.
- **Probes:** readiness goes false first; liveness stays true until exit.

<!-- flow: SIGTERM arrives:fire|Stop accepting:lock|Drain in-flight work:gear|Close pools:db|Exit before the deadline:check -->
<!-- say: Stop accepting new work first. | Let running work finish, but only until a deadline. | Close pools and connections, then exit. | Readiness goes false first; liveness stays true. -->
<!-- ex: 9 -->
<!-- q: The probe that turns false first during shutdown is ___ | ___ probe | readiness | It decides whether traffic is sent. -->

<!-- simple: Stop taking new work, finish what is running, then exit on time. -->
<!-- deep: Drain with a deadline shorter than the orchestrator's kill time; use readiness to stop traffic and make jobs idempotent for the stragglers. -->

### An AI gateway: one front door for caching, routing, fallback and budgets
Once an application calls several models, scattering those calls through the code makes cost, reliability and security hard to control. An **AI gateway** is a single front door (a library, a proxy such as LiteLLM, or your own service) that every request passes through. It keeps the policy in one place. It **caches** repeated prompts so the same question is free the second time (an exact cache, or a semantic one with care about stale or private answers). It **routes** by difficulty: simple requests go to a small, cheap model and hard ones to a strong, expensive one. It **falls back** when a provider is down or rate-limited, so the user still gets an answer, perhaps from a weaker model. And it enforces **budgets**: a spend cap per user, team or key that refuses or downgrades requests before the bill surprises you.

The gateway is also the natural place for the other production controls: timeouts, retries with backoff, request and token logging for observability, input and output filters, secrets kept out of application code, and per-key rate limits. Keep the routing rule simple and measurable (a cheap classifier or plain length and keyword rules), log which model served each request, and review quality when you change the rules, since a cheaper route that quietly lowers quality is a cost saved in the wrong place.

- **Cache:** repeated prompts cost nothing.
- **Route:** cheap model first, strong model for hard requests.
- **Fallback:** another model when one is down.
- **Budget:** refuse or downgrade before the cap is passed.

<!-- flow: App sends request:laptop|Check cache:disk|Route by difficulty:gear|Fall back if down:fire|Enforce budget and log:check -->
<!-- say: A gateway keeps model policy in one place. | Cache, route, fall back and cap spend. | Log which model served each request. | Re-check quality when routing rules change. -->
<!-- ex: 10 -->
<!-- q: When a model is down, the gateway ___ to another model | ___ to another | falls back | The user still gets an answer. -->

<!-- simple: Send every model call through one door that caches, routes and caps spend. -->
<!-- deep: A gateway centralises caching, difficulty routing, fallback and budgets, plus logging and limits; verify quality when routes change. -->

## Commands and examples
### Validate a chat request: allowlists, ceilings and problem-style errors
```python
from dataclasses import dataclass

ALLOWED_MODELS = {"small-model", "large-model"}       # your own aliases, not provider ids
MAX_MESSAGES, MAX_CHARS, MAX_OUTPUT_TOKENS = 20, 8000, 1024
ROLES = {"system", "user", "assistant"}
FIELDS = {"model", "messages", "max_tokens", "temperature", "stream"}

class ValidationError(Exception):
    def __init__(self, field, detail): super().__init__(detail); self.field, self.detail = field, detail

@dataclass
class ChatRequest:
    model: str
    messages: list
    max_tokens: int = 256
    temperature: float = 0.2
    stream: bool = False

def parse_request(p: dict) -> ChatRequest:
    extra = set(p) - FIELDS
    if extra: raise ValidationError(sorted(extra)[0], f"unknown field(s): {sorted(extra)}")      # blocks smuggled params like tenant_id
    if p.get("model") not in ALLOWED_MODELS: raise ValidationError("model", f"model must be one of {sorted(ALLOWED_MODELS)}")
    msgs = p.get("messages")
    if not isinstance(msgs, list) or not 1 <= len(msgs) <= MAX_MESSAGES: raise ValidationError("messages", f"need 1 to {MAX_MESSAGES} messages")
    total = 0
    for m in msgs:
        if not isinstance(m, dict) or m.get("role") not in ROLES or not isinstance(m.get("content"), str):
            raise ValidationError("messages", "each message needs a valid role and string content")
        total += len(m["content"])
    if total > MAX_CHARS: raise ValidationError("messages", f"prompt too long: {total} characters (limit {MAX_CHARS})")
    mt = p.get("max_tokens", 256)
    if not isinstance(mt, int) or isinstance(mt, bool) or not 1 <= mt <= MAX_OUTPUT_TOKENS: raise ValidationError("max_tokens", f"must be an integer from 1 to {MAX_OUTPUT_TOKENS}")
    t = p.get("temperature", 0.2)
    if not isinstance(t, (int, float)) or not 0 <= t <= 1.5: raise ValidationError("temperature", "must be between 0 and 1.5")
    return ChatRequest(p["model"], msgs, mt, float(t), bool(p.get("stream", False)))

def problem(err, request_id="req-1"):
    return {"type": "invalid_request", "title": "Invalid request", "status": 422, "field": err.field, "detail": err.detail, "request_id": request_id}

good = {"model": "small-model", "messages": [{"role": "user", "content": "When is tuition due?"}], "max_tokens": 200}
print(parse_request(good))
for bad in ({**good, "tenant_id": "other"}, {**good, "model": "gpt-secret"}, {**good, "max_tokens": 10**6},
            {**good, "messages": [{"role": "root", "content": "x"}]}, {**good, "messages": [{"role": "user", "content": "x" * 9000}]}):
    try: parse_request(bad)
    except ValidationError as e: print(problem(e)["field"], "->", e.detail)
```

**Predict first.** What is the goal of this example: Validate a chat request: allowlists, ceilings and problem-style errors? <details><summary>Check your prediction</summary>Validate a chat request: allowlists, ceilings and problem-style errors Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>from dataclasses import dataclass</code>
2. Read: <code>ALLOWED_MODELS = {&quot;small-model&quot;, &quot;large-model&quot;}       # your own al...</code>
3. Read: <code>MAX_MESSAGES, MAX_CHARS, MAX_OUTPUT_TOKENS = 20, 8000, 1024</code>
4. Read: <code>ROLES = {&quot;system&quot;, &quot;user&quot;, &quot;assistant&quot;}</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import dataclass
```
<details><summary>Check the blanks</summary><code>dataclasses</code></details>

### A token bucket that spends estimated tokens, with concurrency limits and reconciliation
```python
class Clock:                                        # a fake clock so the demo is deterministic
    def __init__(self): self.t = 0.0
    def __call__(self): return self.t
    def sleep(self, s): self.t += s

class TokenBucket:
    def __init__(self, rate, capacity, clock):
        self.rate, self.capacity, self.clock = rate, capacity, clock
        self.tokens, self.last = capacity, clock()
    def _refill(self):
        now = self.clock(); self.tokens = min(self.capacity, self.tokens + (now - self.last) * self.rate); self.last = now
    def take(self, cost):
        self._refill()
        if cost > self.capacity: return False, None                         # can never fit: reject outright
        if self.tokens >= cost: self.tokens -= cost; return True, 0.0
        return False, round((cost - self.tokens) / self.rate, 2)            # seconds until it would fit: Retry-After
    def refund(self, amount):
        self._refill(); self.tokens = min(self.capacity, self.tokens + amount)

class ConcurrencyLimiter:
    def __init__(self, limit): self.limit, self.active = limit, 0
    def acquire(self):
        if self.active >= self.limit: return False
        self.active += 1; return True
    def release(self): self.active -= 1

clock = Clock()
bucket = TokenBucket(rate=100, capacity=500, clock=clock)         # 100 tokens per second, burst of 500
streams = ConcurrencyLimiter(limit=2)

def handle(prompt_tokens, max_out, actual_out):
    estimate = prompt_tokens + max_out
    ok, retry = bucket.take(estimate)
    if ok is False and retry is None: return "413 too large for any budget"
    if not ok: return f"429 retry after {retry}s"
    if not streams.acquire(): bucket.refund(estimate); return "429 too many concurrent streams"
    try:
        used = prompt_tokens + actual_out
        bucket.refund(estimate - used)                              # reconcile estimate with real usage
        return f"200 used {used} tokens (estimated {estimate})"
    finally:
        streams.release()

print(handle(200, 200, 90))
print(handle(300, 200, 150))
print(handle(300, 200, 150))                                         # bucket is low: rejected with a retry time
clock.sleep(4)
print(handle(300, 200, 150))                                         # refilled
print(handle(900, 200, 10))
```

**Predict first.** What is the goal of this example: A token bucket that spends estimated tokens, with concurrency limits and reconciliation? <details><summary>Check your prediction</summary>A token bucket that spends estimated tokens, with concurrency limits and reconciliation Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>class Clock:                                        # a fake clock ...</code>
2. Read: <code>def __init__(self): self.t = 0.0</code>
3. Read: <code>def __call__(self): return self.t</code>
4. Read: <code>def sleep(self, s): self.t += s</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
class Clock:                                        # a ___ clock so the demo is deterministic
```
<details><summary>Check the blanks</summary><code>fake</code></details>

### Retries with exponential backoff, full jitter, Retry-After and a deadline
```python
import random

class Transient(Exception):
    def __init__(self, status, retry_after=None): super().__init__(status); self.status, self.retry_after = status, retry_after
class Permanent(Exception): pass

def call_with_retries(fn, *, max_attempts=5, base=0.5, cap=8.0, deadline_s=20.0, rng=None, log=print):
    rng, elapsed = rng or random.Random(0), 0.0                    # elapsed is virtual time so the demo runs instantly
    for attempt in range(1, max_attempts + 1):
        try:
            return fn(attempt)
        except Permanent:
            raise                                                  # never retry invalid requests
        except Transient as e:
            if attempt == max_attempts: raise
            backoff = rng.uniform(0, min(cap, base * 2 ** attempt))            # full jitter
            delay = max(backoff, e.retry_after or 0)                          # honour Retry-After
            if elapsed + delay > deadline_s:
                raise TimeoutError(f"deadline of {deadline_s}s would be exceeded after attempt {attempt}")
            log(f"  attempt {attempt}: {e.status}; waiting {delay:.2f}s")
            elapsed += delay

def flaky(attempt):
    if attempt == 1: raise Transient(429, retry_after=1.0)
    if attempt == 2: raise Transient(503)
    return "answer"

print("flaky provider:", call_with_retries(flaky))
try: call_with_retries(lambda a: (_ for _ in ()).throw(Permanent("400 bad request")))
except Permanent as e: print("permanent error raised at once:", e)
try: call_with_retries(lambda a: (_ for _ in ()).throw(Transient(503, retry_after=15)), deadline_s=10)
except TimeoutError as e: print("stopped:", e)
```

**Predict first.** What is the goal of this example: Retries with exponential backoff, full jitter, Retry-After and a deadline? <details><summary>Check your prediction</summary>Retries with exponential backoff, full jitter, Retry-After and a deadline Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import random</code>
2. Read: <code>def __init__(self, status, retry_after=None): super().__init__(stat...</code>
3. Read: <code>class Permanent(Exception): pass</code>
4. Read: <code>rng, elapsed = rng or random.Random(0), 0.0                    # el...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>random</code></details>

### Server-sent events: framing, errors after the start, heartbeats and resuming
```python
import json

RUNS = {"run-1": ["Tuition ", "is ", "due ", "within ", "14 ", "days ", "of ", "term ", "start."]}

def sse(data, event=None, id=None):
    out = ""
    if id is not None: out += f"id: {id}\n"
    if event: out += f"event: {event}\n"
    out += "".join(f"data: {line}\n" for line in str(data).split("\n"))
    return out + "\n"

def stream_run(run_id, last_event_id=None, fail_after=None):
    tokens, start = RUNS[run_id], int(last_event_id or 0)
    yield ": connected\n\n"                                          # a comment line, also usable as a heartbeat
    for i in range(start, len(tokens)):
        if fail_after is not None and i == fail_after:
            yield sse(json.dumps({"code": "upstream_error", "retryable": True}), event="error")      # the status line is already sent
            return
        yield sse(tokens[i], event="token", id=i + 1)
    yield sse(json.dumps({"finish": "stop", "tokens": len(tokens)}), event="done", id=len(tokens) + 1)

def parse(raw):
    events = []
    for block in raw.strip().split("\n\n"):
        ev = {"event": "message", "id": None, "data": []}
        for line in block.split("\n"):
            if line.startswith(":"): continue
            k, _, v = line.partition(": ")
            if k == "data": ev["data"].append(v)
            elif k in ("event", "id"): ev[k] = v
        if ev["data"]: events.append({**ev, "data": "\n".join(ev["data"])})
    return events

text, last_id = "", None
first = parse("".join(stream_run("run-1", fail_after=4)))
for e in first:
    if e["event"] == "token": text += e["data"]; last_id = e["id"]
    if e["event"] == "error": print("connection 1 ended with:", e["data"])
print("partial text:", repr(text), "| last event id:", last_id)
for e in parse("".join(stream_run("run-1", last_event_id=last_id))):       # the client reconnects with Last-Event-ID
    if e["event"] == "token": text += e["data"]
    if e["event"] == "done": print("done:", e["data"])
print("final text:", text)
```

**Predict first.** What is the goal of this example: Server-sent events: framing, errors after the start, heartbeats and resuming? <details><summary>Check your prediction</summary>Server-sent events: framing, errors after the start, heartbeats and resuming Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import json</code>
2. Read: <code>RUNS = {&quot;run-1&quot;: &#91;&quot;Tuition &quot;, &quot;is &quot;, &quot;due &quot;, &quot;within &quot;, &quot;14 &quot;, &quot;day...</code>
3. Read: <code>out += &quot;&quot;.join(f&quot;data: {line}\n&quot; for line in str(data).split(&quot;\n&quot;))</code>
4. Read: <code>return out + &quot;\n&quot;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>json</code></details>

### A cache key that cannot leak across tenants, and a semantic cache with a risky threshold
```python
import hashlib, json, math, re, time
from collections import Counter

def cache_key(tenant, model, prompt_version, messages, params):
    canon = json.dumps({"t": tenant, "m": model, "v": prompt_version, "msgs": messages, "p": params}, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canon.encode()).hexdigest()[:16]

msgs = [{"role": "user", "content": "When is tuition due?"}]
print("same request, tenant A :", cache_key("A", "small-model", "v3", msgs, {"temperature": 0}))
print("same request, tenant B :", cache_key("B", "small-model", "v3", msgs, {"temperature": 0}))
print("new prompt version      :", cache_key("A", "small-model", "v4", msgs, {"temperature": 0}))

def vec(text):
    c = Counter(re.findall(r"[a-z]+", text.lower())); n = math.sqrt(sum(v * v for v in c.values()))
    return {w: v / n for w, v in c.items()}
def cos(a, b): return sum(a[w] * b.get(w, 0) for w in a)

class SemanticCache:
    def __init__(self, threshold, ttl=3600): self.threshold, self.ttl, self.items = threshold, ttl, []
    def put(self, tenant, q, answer): self.items.append((tenant, vec(q), answer, time.time() + self.ttl))
    def get(self, tenant, q):
        v = vec(q)
        best = max(((cos(v, iv), a) for t, iv, a, exp in self.items if t == tenant and exp > time.time()), default=(0, None))
        return best[1] if best[0] >= self.threshold else None

for threshold in (0.8, 0.9):
    sc = SemanticCache(threshold)
    sc.put("A", "when is tuition due this term", "Tuition is due within 14 days.")
    print(f"\nthreshold {threshold}")
    for q in ("when is tuition due this term please", "when is tuition refunded this term", "what is the hostel fee"):
        print(f"  {q!r:45s} -> {sc.get('A', q)}")
    print("  other tenant asking the same question ->", sc.get("B", "when is tuition due this term"))
```

**Predict first.** What is the goal of this example: A cache key that cannot leak across tenants, and a semantic cache with a risky threshold? <details><summary>Check your prediction</summary>A cache key that cannot leak across tenants, and a semantic cache with a risky threshold Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import hashlib, json, math, re, time</code>
2. Read: <code>from collections import Counter</code>
3. Read: <code>canon = json.dumps({&quot;t&quot;: tenant, &quot;m&quot;: model, &quot;v&quot;: prompt_version, &quot;...</code>
4. Read: <code>return hashlib.sha256(canon.encode()).hexdigest()&#91;:16&#93;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, json, math, re, time
```
<details><summary>Check the blanks</summary><code>hashlib</code></details>

### Idempotent job submission with a worker and status polling
```python
import queue, threading, time, uuid

JOBS, KEYS, Q = {}, {}, queue.Queue()
LOCK = threading.Lock()
PROCESSED = []

def submit(tenant, idem_key, payload):
    with LOCK:
        k = (tenant, idem_key)
        if k in KEYS:                                              # a retry or double click: return the existing job
            return 200, KEYS[k]
        job_id = "job-" + uuid.uuid4().hex[:6]
        JOBS[job_id] = {"tenant": tenant, "status": "queued", "payload": payload, "result": None}
        KEYS[k] = job_id
    Q.put(job_id)
    return 202, job_id

def worker():
    while True:
        job_id = Q.get()
        if job_id is None: break
        JOBS[job_id]["status"] = "running"
        time.sleep(0.05)                                           # pretend to call models and tools
        PROCESSED.append(job_id)
        JOBS[job_id].update(status="succeeded", result=f"summary of {JOBS[job_id]['payload']}")
        Q.task_done()

def status(tenant, job_id):                                        # object-level authorization: only the owner can read it
    job = JOBS.get(job_id)
    if not job or job["tenant"] != tenant: return 404, None
    return 200, {"status": job["status"], "result": job["result"]}

t = threading.Thread(target=worker, daemon=True); t.start()
print(submit("A", "key-1", "report.pdf"))
code, same = submit("A", "key-1", "report.pdf")
print(code, same)
print("tenant B reading A's job:", status("B", same))
while status("A", same)[1]["status"] != "succeeded": time.sleep(0.02)
print("owner sees:", status("A", same))
print("jobs processed:", len(PROCESSED), "(one job despite two submissions)")
Q.put(None)
```

**Predict first.** What is the goal of this example: Idempotent job submission with a worker and status polling? <details><summary>Check your prediction</summary>Idempotent job submission with a worker and status polling Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import queue, threading, time, uuid</code>
2. Read: <code>JOBS, KEYS, Q = {}, {}, queue.Queue()</code>
3. Read: <code>LOCK = threading.Lock()</code>
4. Read: <code>PROCESSED = &#91;&#93;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, threading, time, uuid
```
<details><summary>Check the blanks</summary><code>queue</code></details>

### A cost ledger with budgets and a model cascade
Prices are placeholders; read your provider's price page.
```python
from collections import defaultdict

PRICES = {"small-model": (0.20, 0.80), "large-model": (3.00, 15.00)}      # dollars per million input and output tokens
BUDGET = {"tenant-a": 5.00, "tenant-b": 0.50}
ledger, spend = [], defaultdict(float)

def record(tenant, model, tin, tout):
    pin, pout = PRICES[model]
    cost = tin / 1e6 * pin + tout / 1e6 * pout
    ledger.append((tenant, model, tin, tout, cost)); spend[tenant] += cost
    pct = spend[tenant] / BUDGET[tenant]
    return cost, ("BLOCK new requests" if pct >= 1 else "ALERT 80% of budget" if pct >= 0.8 else "ok")

def route(prompt):
    hard = len(prompt) > 600 or any(w in prompt.lower() for w in ("analyse", "legal", "contract", "prove"))
    return "large-model" if hard else "small-model"

traffic = [("tenant-a", "when is tuition due"), ("tenant-a", "analyse this contract clause " + "x" * 300)] * 200 + [("tenant-b", "analyse the legal risk " + "y" * 700)] * 40
state = {}
for tenant, prompt in traffic:
    model = route(prompt)
    cost, state[tenant] = record(tenant, model, tin=len(prompt) // 4 + 200, tout=300)
print({t: round(v, 2) for t, v in spend.items()}, state)
all_large = sum((tin / 1e6 * PRICES["large-model"][0] + tout / 1e6 * PRICES["large-model"][1]) for _, _, tin, tout, _ in ledger)
print(f"cascade cost ${sum(spend.values()):.2f} versus ${all_large:.2f} if every call used the large model")
```

**Predict first.** What is the goal of this example: A cost ledger with budgets and a model cascade? <details><summary>Check your prediction</summary>Prices are placeholders; read your provider&#x27;s price page. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>from collections import defaultdict</code>
2. Read: <code>PRICES = {&quot;small-model&quot;: (0.20, 0.80), &quot;large-model&quot;: (3.00, 15.00)...</code>
3. Read: <code>BUDGET = {&quot;tenant-a&quot;: 5.00, &quot;tenant-b&quot;: 0.50}</code>
4. Read: <code>ledger, spend = &#91;&#93;, defaultdict(float)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import defaultdict
```
<details><summary>Check the blanks</summary><code>collections</code></details>

### A FastAPI streaming endpoint (not run here)
Written from the FastAPI and Pydantic documentation; install with `pip install fastapi uvicorn pydantic`. The provider call is a placeholder.
```python
import json, os, uuid
from fastapi import FastAPI, Header, HTTPException, Depends, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, ConfigDict

app = FastAPI(title="AI service", version="1.0")

class ChatIn(BaseModel):
    model_config = ConfigDict(extra="forbid")                         # reject unknown fields
    model: str = Field(pattern="^(small-model|large-model)$")
    messages: list[dict] = Field(min_length=1, max_length=20)
    max_tokens: int = Field(default=256, ge=1, le=1024)
    temperature: float = Field(default=0.2, ge=0, le=1.5)

async def current_tenant(authorization: str = Header(...)) -> str:
    tenant = verify_token(authorization)                              # your OAuth/OIDC or hashed API-key check
    if tenant is None: raise HTTPException(401, "invalid credentials")
    return tenant                                                     # the tenant comes from the token, never from the body

@app.post("/v1/chat/stream")
async def chat_stream(body: ChatIn, request: Request, tenant: str = Depends(current_tenant)):
    allowed, retry = limiter.take(tenant, estimate_tokens(body))      # token-aware limiter from the example above
    if not allowed:
        raise HTTPException(429, "rate limited", headers={"Retry-After": str(retry)})
    async def events():
        try:
            i = 0
            async for token in provider_stream(body):                 # provider SDK call with timeouts
                if await request.is_disconnected():                   # stop paying for tokens nobody reads
                    break
                i += 1
                yield f"id: {i}\nevent: token\ndata: {json.dumps(token)}\n\n"
            yield "event: done\ndata: {}\n\n"
        except Exception:
            yield 'event: error\ndata: {"code":"upstream_error","retryable":true}\n\n'     # cannot change the status after streaming starts
    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no", "X-Request-Id": uuid.uuid4().hex})

@app.get("/healthz")
async def healthz(): return {"status": "ok"}
```

**Predict first.** What is the goal of this example: A FastAPI streaming endpoint (not run here)? <details><summary>Check your prediction</summary>Written from the FastAPI and Pydantic documentation; install with `pip install fastapi uvicorn pydantic`. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import json, os, uuid</code>
2. Read: <code>from fastapi import FastAPI, Header, HTTPException, Depends, Request</code>
3. Read: <code>from fastapi.responses import StreamingResponse</code>
4. Read: <code>from pydantic import BaseModel, Field, ConfigDict</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, os, uuid
```
<details><summary>Check the blanks</summary><code>json</code></details>

### A tiny REST server and what retries do to each verb
A stdlib server on a free local port, called with urllib. Watch what happens when the same POST, PUT and DELETE are sent twice. Runs in memory and stops at the end.
```python
import json, threading, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, HTTPServer

NOTES = {}
NEXT = [1]

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, code, body=None, headers=None):
        data = json.dumps(body).encode() if body is not None else b""
        self.send_response(code)
        for k, v in (headers or {}).items(): self.send_header(k, v)
        self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(data)))
        self.end_headers(); self.wfile.write(data)
    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        try: return json.loads(self.rfile.read(n) or b"{}")
        except ValueError: return None
    def do_GET(self):
        if self.path == "/notes": return self._send(200, list(NOTES.values()))
        i = self.path.rsplit("/", 1)[-1]
        return self._send(200, NOTES[int(i)]) if i.isdigit() and int(i) in NOTES else self._send(404, {"error": "not found"})
    def do_POST(self):                       # create: not idempotent, the server picks the id
        b = self._body()
        if not b or "text" not in b: return self._send(400, {"error": "text required"})
        i = NEXT[0]; NEXT[0] += 1; NOTES[i] = {"id": i, "text": b["text"]}
        self._send(201, NOTES[i], {"Location": f"/notes/{i}"})
    def do_PUT(self):                        # replace at a known address: idempotent
        i = int(self.path.rsplit("/", 1)[-1]); b = self._body()
        if not b or "text" not in b: return self._send(400, {"error": "text required"})
        existed = i in NOTES; NOTES[i] = {"id": i, "text": b["text"]}
        self._send(200 if existed else 201, NOTES[i])
    def do_DELETE(self):
        i = int(self.path.rsplit("/", 1)[-1])
        self._send(204) if NOTES.pop(i, None) else self._send(404, {"error": "not found"})

srv = HTTPServer(("127.0.0.1", 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

def call(method, path, body=None):
    req = urllib.request.Request(f"http://127.0.0.1:{port}{path}", method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as r: return r.status, r.read()[:60]
    except urllib.error.HTTPError as e: return e.code, e.read()[:60]

print("POST twice  :", call("POST", "/notes", {"text": "hi"})[0], call("POST", "/notes", {"text": "hi"})[0], "-> two notes, retry duplicates")
print("PUT twice   :", call("PUT", "/notes/9", {"text": "x"})[0], call("PUT", "/notes/9", {"text": "x"})[0], "-> same end state")
print("GET missing :", call("GET", "/notes/404")[0])
print("bad body    :", call("POST", "/notes", {"nope": 1})[0])
print("DELETE twice:", call("DELETE", "/notes/9")[0], call("DELETE", "/notes/9")[0])
print("notes now   :", len(NOTES))
srv.shutdown()
```

**Predict first.** What is the goal of this example: A tiny REST server and what retries do to each verb? <details><summary>Check your prediction</summary>A stdlib server on a free local port, called with urllib. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import json, threading, urllib.request, urllib.error</code>
2. Read: <code>from http.server import BaseHTTPRequestHandler, HTTPServer</code>
3. Read: <code>NOTES = {}</code>
4. Read: <code>NEXT = &#91;1&#93;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, threading, urllib.request, urllib.error
```
<details><summary>Check the blanks</summary><code>json</code></details>

### Draining in-flight work with a deadline
Three jobs are running when shutdown starts and a fourth arrives late. Compare a generous and a tiny drain window. Save it as `graceful_shutdown.py`.
```python
import queue
import threading
import time


def serve(drain_seconds, job_seconds):
    inbox = queue.Queue()
    done, dropped = [], []
    accepting = threading.Event()
    accepting.set()

    def worker():
        while True:
            job = inbox.get()
            if job is None:
                return
            time.sleep(job_seconds)
            done.append(job)

    t = threading.Thread(target=worker)
    t.start()

    def submit(job):
        if not accepting.is_set():
            dropped.append(job)  # refused cleanly: a load balancer would retry elsewhere
            return False
        inbox.put(job)
        return True

    for j in ("r1", "r2", "r3"):
        submit(j)

    accepting.clear()  # 1) stop accepting new work
    submit("late")  # arrives after SIGTERM
    inbox.put(None)  # 2) let in-flight work finish, then stop
    t.join(timeout=drain_seconds)  # 3) but never wait past the deadline
    finished = not t.is_alive()
    return done[:], dropped, finished


for label, drain in (("generous drain", 1.0), ("tiny drain   ", 0.15)):
    done, dropped, finished = serve(drain, 0.1)
    print(label, "done:", done, "refused:", dropped, "exited cleanly:", finished)

done, dropped, finished = serve(1.0, 0.1)
assert done == ["r1", "r2", "r3"] and dropped == ["late"] and finished
done, dropped, finished = serve(0.15, 0.1)
assert len(done) < 3 and not finished
```

**Predict first.** With a one-second drain, which jobs finish and what happens to the late job? What changes with a 0.15-second drain? <details><summary>Check your prediction</summary>With one second all three jobs finish and the late job is refused cleanly (`done: [r1, r2, r3]`, `refused: [late]`, exited cleanly). With 0.15 seconds only `r1` finishes and the worker has not exited when the deadline hits, which is the case a real service must handle with idempotent retries. Run it to confirm.</details>

**Trace it.**
1. `submit` queues jobs while `accepting` is set.
2. Clearing `accepting` makes the next submit return False and record the job as refused.
3. A `None` marker tells the worker to stop after the queue is drained.
4. `t.join(timeout=...)` is the deadline: if the worker is still alive afterwards, `finished` is False.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
t.join(___=drain_seconds)
```
<details><summary>Check the blanks</summary><code>timeout</code></details>

### A tiny AI gateway with cache, routing, fallback and a budget
A fake pair of models stands in for real providers so the policy can be seen without any network. Save it as `ai_gateway.py`.
```python
"""One front door for many models: cache, route by difficulty, fall back on failure, enforce a budget."""
MODELS = {"small": {"cost": 1, "up": True}, "large": {"cost": 10, "up": True}}
cache, spent, BUDGET = {}, [0], 25


def call(prompt, hard=False):
    if prompt in cache:
        return "cache", 0, cache[prompt]
    order = ["large", "small"] if hard else ["small", "large"]
    for name in order:
        m = MODELS[name]
        if not m["up"]:
            continue
        if spent[0] + m["cost"] > BUDGET:
            return "refused", 0, "budget cap reached"
        spent[0] += m["cost"]
        cache[prompt] = f"answer from {name}"
        return name, m["cost"], cache[prompt]
    return "none", 0, "all models down"


print(call("hi")[0], call("hi")[0])           # miss then cache hit
print(call("prove it", hard=True)[0])         # large model
MODELS["large"]["up"] = False
print(call("hard again", hard=True)[0])       # falls back to small
print(call("x1")[0], call("x2")[0], call("x3")[0], "spent", spent[0])

assert call("hi")[0] == "cache"
assert spent[0] <= BUDGET
MODELS["small"]["up"] = False
assert call("new one")[0] == "none"
```

**Predict first.** Which backend serves the repeat of "hi", and which serves the hard request after the large model goes down? <details><summary>Check your prediction</summary>The repeat is served from the cache (cost 0). With the large model down, the hard request falls back to the small model. Total spend stays within the 25-unit budget (15 here). Run it to confirm.</details>

**Trace it.**
1. `call` checks the cache first and returns instantly on a hit.
2. Hard requests try the large model first; easy ones try the small model first.
3. A model that is marked down is skipped, which is the fallback.
4. Before spending, it checks `spent + cost` against the budget and refuses if it would pass the cap.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if spent[0] + m["cost"] > ___: return "refused"
```
<details><summary>Check the blanks</summary><code>BUDGET</code></details>

## Try it
### Lab 1: Contract first
Goal: design before coding.
1. Write the OpenAPI file or Pydantic models for a chat endpoint, a job endpoint and an error format.
2. Add 10 contract tests including unknown fields, oversize prompts and bad model names.

**Verify:** invalid requests always return the documented error, never a stack trace.

### Lab 2: Stream and resume
Goal: build a robust stream.
1. Build an SSE endpoint with event ids, heartbeats and an error event.
2. Test a dropped connection and reconnect with `Last-Event-ID`.

**Verify:** the client assembles the full answer across two connections without duplicate tokens.

### Lab 3: Break the provider
Goal: practise failure.
1. Put a fake provider behind your service that returns 429, 503, slow responses and malformed bodies.
2. Add timeouts, retries with jitter, a circuit breaker and a fallback.

**Verify:** under injected failures the service degrades gracefully and no retry outlives the caller's deadline.

### Lab 4: Meter and cap
Goal: control cost.
1. Add a token bucket, a concurrent-stream limit and a cost ledger per tenant.
2. Replay 1,000 synthetic requests with one abusive tenant.

**Verify:** the abusive tenant is limited, others are unaffected and the ledger matches the provider usage within a small margin.

### Lab 5: Cache safely
Goal: save money without leaks.
1. Add an exact cache with tenant, model and prompt version in the key and a semantic cache for FAQ questions.
2. Write a test set of near-miss questions that must not share an answer.

**Verify:** the wrong-hit rate on your near-miss set is zero at your chosen threshold.

### Lab 6: Attack your own API
Goal: apply the OWASP list.
1. Test object-id guessing on conversations and jobs, mass assignment of `tenant_id`, oversized bodies and a fetch tool pointed at an internal address.
2. Fix each finding and keep the test cases.

**Verify:** every attempt is blocked and logged, and the tests run in CI.

## Common mistakes
- **Calling the provider directly from the handler** — no retries, limits or metrics → a gateway layer.
- **Retrying everything immediately** — retry storms and double side effects → backoff with jitter, idempotent calls only, deadlines.
- **Counting requests, not tokens** — one huge prompt drains the budget → token-aware limits and ceilings.
- **Cache keys without tenant or prompt version** — data leaks and stale answers → include both.
- **Semantic cache threshold set too low** — confident wrong answers → high threshold, scope and tests.
- **Trusting the tenant id in the request body** — cross-tenant access → derive it from the token.
- **Streaming without disconnect handling** — you pay for unread output → cancel upstream calls.
- **Logging raw prompts and keys** — privacy and secret leaks → redact and set retention.

## Security notes
- **Broken object-level authorization** — the most common API flaw; test every id-taking route with another user's ids (OWASP API1).
- **Unrestricted resource consumption** — long prompts, huge `max_tokens` and many streams can exhaust money and capacity; enforce size, token, concurrency and spend limits (API4).
- **SSRF through fetching tools** — allowlist hosts, block private and metadata addresses and resolve DNS before connecting (API7).
- **Unsafe consumption of model output** — treat it like user input: validate, escape and never execute (API10).
- **Secrets and provider keys** — store in a secret manager, scope per service, rotate, set provider spend limits and never put keys in client apps.
- **Prompt injection** — separate untrusted content from instructions, restrict tool permissions and monitor ([AI Security](#ai-security)).

## Interview questions
**Q:** How would you design an endpoint that generates long documents?
**A:** As an asynchronous job: the API validates the request, stores a job and returns 202 with an id, workers run it with retries and idempotent steps, and the client polls, subscribes to events or receives a signed webhook. An idempotency key makes duplicate submissions safe.

**Q:** Why use server-sent events for LLM output?
**A:** It is one-way text over plain HTTP, simple, proxy-friendly and supported by browsers with automatic reconnect and `Last-Event-ID` resume. I send typed events and heartbeats, report errors as events because the status line is already sent, and cancel the upstream call if the client disconnects.

**Q:** How do you handle provider rate limits and outages?
**A:** Explicit timeouts, retries only for transient errors on idempotent calls with exponential backoff, full jitter and `Retry-After`, bounded by the caller's deadline, a circuit breaker, fallbacks to another model or a cached answer, and concurrency limits so one slow dependency cannot take everything down.

**Q:** How is rate limiting for LLMs different from ordinary APIs?
**A:** Cost varies enormously per request, so I limit tokens per minute, concurrent streams and spend per tenant, not only requests. A token bucket spends estimated tokens, rejects with 429 and `Retry-After`, then reconciles with actual usage.

**Q:** What are the risks of a semantic cache?
**A:** A near-duplicate question with a different meaning can receive the wrong answer with high confidence, and shared caches can leak data across tenants. I use high thresholds, per-tenant scope, versioned keys, limit it to stable FAQ-style questions and measure wrong-hit rate.

**Q:** Which OWASP API risks matter most for an AI chat backend?
**A:** Broken object-level authorization on conversations and files, broken authentication, mass assignment of tenant or role fields, unrestricted resource consumption, SSRF through fetch tools and unsafe consumption of model and third-party output.

**Q:** What would you monitor in production?
**A:** Error rate by type, latency percentiles, time to first token, tokens per second, queue depth, cache hit and wrong-hit rates, rate-limit rejections, provider errors and spend per tenant, with traces and alerts on user-visible symptoms and budget breaches.

**Q:** How do you stop a runaway cost incident?
**A:** Per-tenant and global budgets with alerts at thresholds, hard caps and a kill switch, `max_tokens` ceilings, concurrency limits, provider-side spend limits and a runbook for revoking keys quickly.

**Q:** Why make LLM endpoints asynchronous or streaming?
**A:** Generations take seconds, so streaming shows progress early and queues keep long jobs from holding connections or blocking workers.

**Q:** What is an idempotency key?
**A:** A client-supplied identifier that lets the server recognise a retried request and return the original result instead of repeating the work.

**Q:** How do you control LLM API cost?
**A:** Cache repeat requests, choose smaller models where quality allows, limit tokens, rate-limit per user, track cost per request and set budgets and alerts.

**Q:** How do you handle provider outages?
**A:** Use timeouts, retries with backoff and jitter, circuit breakers and a fallback model or graceful degraded response, and monitor error rates.

**Q:** Why is PUT safer to retry than POST?
**A:** PUT replaces a resource at a known address, so a second identical call leaves the same state. POST usually creates something new each time, so a retry after a timeout can duplicate it unless the client sends an idempotency key.

## Quiz
### Why is streaming useful for LLM responses?
- [ ] It reduces the cost per token
- [x] Users see the first tokens quickly, improving perceived speed and allowing early cancellation
- [ ] It removes the need for authentication
- [ ] It guarantees correct answers
> It is about latency and interactivity.

### What can you do about an error that happens after an SSE stream has started?
- [ ] Change the HTTP status code
- [x] Send an error event and close the stream
- [ ] Nothing at all
- [ ] Restart the server
> The status line has already been sent.

### What does `Retry-After` tell a client?
- [ ] The model version
- [x] How long to wait before retrying
- [ ] Which tenant it belongs to
- [ ] The token count
> Send it with 429 responses and honour it in clients.

### Why add jitter to retry delays?
- [ ] To make retries slower for everyone
- [x] To avoid many clients retrying at the same moment and creating a retry storm
- [ ] To increase accuracy
- [ ] To skip timeouts
> Randomised delays spread load.

### What makes job submission idempotent?
- [ ] A bigger queue
- [x] An idempotency key that returns the same job on repeated submissions
- [ ] A faster worker
- [ ] A longer timeout
> At-least-once queues also need idempotent steps.

### Why should rate limits count tokens as well as requests?
- [ ] Tokens are free
- [x] One request can cost far more than another, so request counts misrepresent usage
- [ ] Providers ignore requests
- [ ] It is required by HTTP
> Estimate before the call and reconcile after.

### Which item must be in an exact-match cache key to avoid cross-customer leaks?
- [ ] The current time
- [x] The tenant
- [ ] The server hostname
- [ ] The client's IP only
> Include model, prompt version and parameters too.

### What is the main risk of a semantic cache with a low similarity threshold?
- [ ] It uses too little memory
- [x] It can return a confident answer to a different question
- [ ] It cannot store text
- [ ] It slows down the model
> Test with near-miss questions.

### Where should the tenant id come from?
- [ ] The request body
- [x] The authenticated token
- [ ] A URL parameter
- [ ] A cookie the client can edit
> Never trust client-supplied tenant ids.

### Why treat model output as untrusted?
- [ ] Models never make mistakes
- [x] It can contain injected or harmful content and must be validated and escaped before use
- [ ] It is always JSON
- [ ] It is encrypted
> Never execute it or let it choose recipients or URLs unchecked.

### Recall (Networking): what does HTTP 429 mean?
- [ ] Not found
- [x] Too many requests
- [ ] OK
- [ ] Server crash
> 429 is rate limiting.

### Recall (Architecture): why set timeouts on calls?
- [ ] It is prettier
- [x] Networks fail
- [ ] It saves ink
- [ ] It is required by DNS
> Timeouts stop hangs.

### Recall (Observability): what ties logs to traces?
- [ ] A colour
- [x] A request or trace ID
- [ ] A file size
- [ ] A password
> IDs correlate telemetry.

### What is the right order for a graceful shutdown?
- [ ] Close the database, then stop accepting
- [x] Stop accepting new work, drain in-flight work, then close resources
- [ ] Exit immediately
- [ ] Drain first, accept more later
> Stop the flow before closing what it uses.

### Why must your drain deadline be shorter than the orchestrator's kill time?
- [x] SIGKILL cannot be caught, so you must finish on your own terms first
- [ ] The deadline sets the CPU speed
- [ ] Kubernetes ignores signals
- [ ] Readiness requires it
> After the kill signal there is no cleanup.

### What does an AI gateway add that scattered model calls do not?
- [x] One place for caching, routing, fallback and spend limits
- [ ] Larger models
- [ ] Faster GPUs
- [ ] Free tokens
> Policy lives in one door.

### A cheaper routing rule lowers quality quietly. What should you do?
- [ ] Ignore it
- [x] Measure quality when changing routes
- [ ] Remove logging
- [ ] Use only the large model
> Cost saved must not cost correctness.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Endpoint shape | Sync for short, SSE streaming for chat, jobs for long work |
| Contract | Typed schemas, reject unknown fields, versioned path, consistent errors |
| Streaming | SSE with ids, typed events, heartbeats, error events, cancel on disconnect |
| Jobs | 202 plus id, idempotency key, at-least-once safe workers, dead-letter queue |
| Reliability | Timeouts, backoff with jitter, `Retry-After`, deadlines, breaker, fallback |
| Limits | RPM, TPM, concurrency, spend; token bucket; reconcile usage |
| Caching | Prompt caching; exact keys with tenant and versions; careful semantic cache |
| Security | OWASP API Top 10, ownership checks, tenant from token, SSRF allowlists |
| Observability | Structured redacted logs, TTFT, queue depth, spend, traces, SLO alerts |
| Cost | Cascade models, cap output, budgets, kill switch |

## Go deeper
- [Large Language Models](#large-language-models), [RAG Systems](#rag-systems), [AI Agents](#ai-agents), [AI Frameworks and Vector Databases](#ai-frameworks-vector-databases), [MLOps and LLMOps](#mlops-llmops) (monitoring quality), [AI Infrastructure](#ai-infrastructure) (serving models), [DevSecOps Pipeline](#devsecops), [Software Supply Chain Security](#supply-chain), [LLM & AI Application Security](#llm-security) and [AI-Native DevSecOps](#ai-native-devsecops) (securing pipelines and apps).
- WHATWG HTML Living Standard, Server-sent events: https://html.spec.whatwg.org/multipage/server-sent-events.html
- FastAPI documentation (streaming responses, dependencies, security) and Pydantic documentation.
- OWASP API Security Top 10 (2023): https://owasp.org/API-Security/
- Retry and backoff guidance with jitter (for example the AWS Architecture Blog, Exponential Backoff and Jitter).
- Practitioner write-ups on token-aware LLM rate limiting, AI gateways, semantic caching and resumable SSE streams.
- Nigeria Data Protection Act 2023 for personal data handled by AI services.
- freeCodeCamp, "APIs for Beginners" course (Craig Dennis, transcript read from captions): resources, methods, status codes, and calling APIs with curl and a client. The lesson wording is my own.
