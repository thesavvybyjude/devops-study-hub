---
id: ai-infrastructure
title: "AI Infrastructure: GPUs, Serving, Batching, Quantization, Distributed Training and Cost"
group: AI Engineering
order: 64
level: advanced
time: 22h
summary: The hardware and serving layer under AI. GPU memory arithmetic for weights, KV cache and training state, prefill versus decode and why decoding is memory-bound, paged KV caches and continuous batching, quantization, serving engines and GPU scheduling on Kubernetes, data, tensor and pipeline parallelism with ZeRO and FSDP, and capacity and cost planning.
clear: true
---
## Overview
AI Backend and APIs built the API in front of a model and MLOps and LLMOps the process around it. This module covers what runs **underneath**: GPUs, memory, serving engines and the cost of generating tokens. You do not need to train a frontier model to need this. Anyone who self-hosts an open model, fine-tunes a small one, sizes a cluster or compares "rent an API" with "run it ourselves" needs the same few ideas: **memory arithmetic**, **the difference between prefill and decode**, **batching**, **quantization**, **parallelism** and **unit economics**.

Docker and Kubernetes fundamentals are in Docker & Compose and Kubernetes and are not repeated; this module adds only what is specific to accelerators (device plugins, GPU requests, node pools, scheduling). The distributed-training section covers the vocabulary and the memory math, not a full training course.

Sources behind this module: the PagedAttention and vLLM paper (Kwon et al.), the Orca paper on iteration-level scheduling, the ZeRO paper and PyTorch FSDP documentation for sharded training, surveys of efficient LLM inference and KV-cache management, and the 16-bytes-per-parameter accounting commonly used for mixed-precision Adam training. Text, code and exercises are written for this course. The runnable examples use NumPy and the standard library to model memory, batching, roofline limits, quantization error and cost; hardware numbers are **placeholders you must replace with your GPU's datasheet and your own measurements**. The `vllm`, Kubernetes and `nvidia-smi` snippets were written from documentation and were not run here because this workspace has no GPU.

**You will be able to:**
- Explain why GPUs and the numbers that matter.
- Do memory arithmetic for weights, KV cache and training.
- Understand prefill versus decode, batching and quantisation.
- Choose a serving stack, size capacity and read latency metrics.

**Before you start:** You know containers ([Docker](#docker)), Kubernetes ([Kubernetes](#kubernetes)) and LLMs ([Large Language Models](#large-language-models)).

## Why it matters
**Before:** a team buys the biggest GPU it can afford, loads a model, and finds that concurrent users run out of memory at 8 chats while the GPU sits at 20 percent compute. The cloud bill arrives and nobody can say what a million tokens costs.

**After:** they compute memory for weights and KV cache before buying, pick a quantization that fits, serve with continuous batching and a paged cache, load-test to find tokens per second per GPU, and know their cost per million tokens against the API alternative.

**Real-world example:** a Nigerian university wants a private assistant over its documents so student records never leave campus. Arithmetic shows a 7 to 8 billion parameter model in 4-bit fits one 24 GB GPU with room for roughly a dozen concurrent long conversations; a measured throughput of a few hundred tokens per second serves their peak of 30 users with queueing; the monthly cost is compared honestly with a hosted API before they commit.

## Diagram
```mermaid
flowchart LR
    R[Requests] --> Q[Scheduler<br/>continuous batching]
    Q --> P[Prefill<br/>read the prompt<br/>compute-bound]
    P --> D[Decode<br/>one token per step<br/>memory-bound]
    D --> K[(KV cache<br/>paged blocks)]
    K --> D
    D --> O[Streamed tokens]
    W[(Weights<br/>quantized)] --> P
    W --> D
    G[GPU memory budget<br/>weights + KV + overhead]
    G -.limits.-> Q
```
The weights are a fixed cost, the KV cache grows with every token of every active conversation, and the scheduler's job is to keep the GPU busy without running out of memory.

## Core concepts
### Why GPUs, and the numbers that matter
A neural network is mostly **matrix multiplication**, and GPUs have thousands of simple cores and very fast memory arranged to do exactly that in parallel. Four numbers describe an accelerator for AI work: **memory capacity** (GB; decides which models fit), **memory bandwidth** (GB/s or TB/s; decides how fast weights and caches can be read), **compute throughput** (FLOPS at a given precision such as FP16, BF16, FP8 or INT8) and **interconnect bandwidth** between GPUs (matters for multi-GPU work). Consumer cards, data-centre GPUs, TPUs and other accelerators trade these differently, and prices vary by region and availability; check current datasheets and listings rather than trusting any table.

Two ratios drive most decisions. **Arithmetic intensity** is the number of operations performed per byte read from memory; the **roofline model** says a workload is limited by either compute (high intensity) or memory bandwidth (low intensity). **Capacity versus bandwidth**: a model that fits but is bandwidth-starved will produce tokens slowly even on a powerful GPU. Alongside GPUs you also need adequate CPU memory, fast NVMe storage for model files, network bandwidth for large downloads and, for multi-node work, a fast interconnect. For learning and small tests, a free or low-cost notebook GPU, a rented GPU by the hour or a laptop running a small quantized model is enough; buy hardware only after you have measured what you need.

- **Four numbers:** memory capacity, memory bandwidth, compute, interconnect.
- **Roofline:** compute-bound or memory-bound, decided by arithmetic intensity.
- **Datasheets and measurement beat folklore.**
- **Rent first:** measure before you buy hardware.
- **CPU, disk and network** still matter for loading and data.

<!-- flow: Matrix maths:chart|Parallel cores:gear|Fast memory:disk|Measure, then size:check -->
<!-- say: Neural networks are mostly matrix multiplication. | GPUs run huge numbers of those operations in parallel using fast memory. | Check capacity, bandwidth and compute, and measure before buying. -->
<!-- ex: 3 -->
<!-- q: Which GPU number mostly limits how fast decode produces tokens? | decode_speed = memory____ / bytes_read_per_token | bandwidth | Decoding reads the weights every step. -->

<!-- simple: Neural nets are mostly matrix maths, which GPUs do in parallel. -->
<!-- deep: Compute, memory size and memory bandwidth are the key numbers. -->

### Memory arithmetic: weights, KV cache and training state
Do the sums before anything else. **Weights** take `parameters x bytes per parameter`: 8 billion parameters need about 16 GB in FP16 or BF16 (2 bytes), about 8 GB in INT8 (1 byte) and about 4 to 5 GB in 4-bit formats once scales are counted. Add **overhead** for activations, the runtime, CUDA context and fragmentation (often 10 to 20 percent or more), and never plan to use 100 percent of device memory.

The **KV cache** stores the attention keys and values of every token so the model does not recompute them. Per token it takes about `2 x layers x kv_heads x head_dim x bytes`. Models that use **grouped-query attention** have fewer KV heads, which shrinks the cache a lot. The cache grows **linearly with context length and with the number of concurrent sequences**, so a long context and many users can use more memory than the weights. **Training** needs much more than inference: with mixed precision and the Adam optimiser, a common accounting is 2 bytes for FP16 weights, 2 for FP16 gradients and 12 for FP32 optimiser state (master weights, momentum, variance), about **16 bytes per parameter** before activations. That is why a 7 billion parameter model needs on the order of 100 GB just for model state, far more than a single 80 GB GPU holds, and why people use sharding, offloading or parameter-efficient fine-tuning such as LoRA ([Large Language Models](#large-language-models)) instead of full fine-tuning.

Use these estimates to decide **what fits** (can you serve this model on this GPU?), **how many users** (how much KV budget is left after weights?) and **how to shrink** (quantize weights, quantize or limit the KV cache, shorten context, use a smaller model, add GPUs).

- **Weights = parameters x bytes.**
- **KV cache per token = 2 x layers x kv_heads x head_dim x bytes,** and it scales with users and context.
- **Training state is about 16 bytes per parameter** with mixed-precision Adam, plus activations.
- **Leave headroom** for overhead and fragmentation.
- **Shrink options:** quantization, shorter context, smaller model, more GPUs, LoRA.

<!-- flow: Weights:box|Add KV cache:disk|Add overhead:gear|Does it fit:check -->
<!-- say: Start with the weights in bytes. | Add the KV cache for your users and context length. | Add overhead and compare with the GPU memory. -->
<!-- ex: 0 -->
<!-- q: How many bytes does one FP16 parameter use? | weights_gb = params_b * ___ | 2 | FP16 and BF16 use two bytes. -->

<!-- simple: Do the sums before buying anything. -->
<!-- deep: Weights, KV cache and training state (gradients, optimiser). -->

### Prefill and decode: two different workloads
Generating text has two phases with opposite characteristics. **Prefill** processes the entire prompt at once: many tokens in parallel, large matrix multiplications, high arithmetic intensity, so it is **compute-bound**. It determines **time to first token** and grows with prompt length. **Decode** then generates one token per step: each step must read **all the weights** (and the growing KV cache) from memory to produce a single token for each sequence, so it is **memory-bandwidth-bound**. It determines the **inter-token latency** and tokens per second per user.

A rough decode speed for one sequence is `memory bandwidth / bytes read per token`. A 16 GB model on a GPU with 1,000 GB/s of bandwidth cannot exceed about 60 tokens per second for a single stream, whatever its FLOPS. The key trick is **batching**: reading the weights once can serve many sequences at the same time, so total throughput rises almost linearly with batch size until compute or KV memory becomes the limit, while per-user speed degrades slowly. That is why a server handles dozens of users far more efficiently than one. Optimisations follow from this split: **chunked prefill** so long prompts do not stall decoding, **prefix caching** to reuse the KV of a shared system prompt, **speculative decoding** (a small draft model proposes tokens that the large model verifies in one pass) and sometimes **disaggregated serving** that runs prefill and decode on different GPUs.

- **Prefill:** parallel, compute-bound, sets time to first token.
- **Decode:** sequential, memory-bound, sets tokens per second per user.
- **Single-stream speed is about bandwidth divided by bytes per token.**
- **Batching amortises weight reads** across users.
- **Chunked prefill, prefix caching, speculative decoding.**

<!-- flow: Read prompt:doc|Prefill in parallel:gear|Decode token by token:server|Stream tokens:check -->
<!-- say: Prefill reads the whole prompt in parallel and is compute-bound. | Decode produces one token per step and is memory-bound. | Batching shares each weight read across many users. -->
<!-- ex: 3 -->
<!-- q: Which phase generates one token at a time and is memory-bandwidth-bound? | phase = '___' | decode | Prefill is compute-bound. -->

<!-- simple: Generating text has two phases with different bottlenecks. -->
<!-- deep: Prefill is compute bound, decode is memory bound. -->

### The KV cache, fragmentation and paged attention
Because each request's cache grows token by token and its final length is unknown, naive servers **reserve the maximum context length** for each request in one contiguous block. Most of that reservation is never used, and gaps between blocks (**fragmentation**) waste more, so memory, not compute, caps how many requests run at once. **PagedAttention**, introduced with the vLLM engine, borrows an idea from operating systems: the cache is split into small fixed-size **blocks** (often 16 or so tokens), allocated on demand and mapped through a **block table**, so memory is used almost exactly as needed and freed blocks are reused immediately. Blocks can also be **shared**: requests with the same prompt prefix (a long system prompt, a shared document) can point at the same physical blocks with copy-on-write. The authors report a 2 to 4 times throughput improvement over earlier systems; treat headline numbers as workload-dependent and measure your own.

Practical consequences: set a sensible **maximum context length** (long contexts reserve and consume more), **limit concurrent sequences**, keep a **fraction of memory free** for spikes, use **prefix caching** when many requests share a prefix, and decide what happens when memory runs out (queue the request, **preempt** and recompute or swap a lower-priority one, or reject with a clear error). Quantizing the cache itself (for example to 8 bits) can roughly halve its size at some quality risk that you should evaluate ([MLOps and LLMOps](#mlops-llmops)).

- **Contiguous max-length reservation wastes memory.**
- **Paged blocks:** allocate on demand, reuse freed blocks, share prefixes.
- **Cap context length and concurrent sequences.**
- **Out-of-memory policy:** queue, preempt, or reject.
- **KV quantization:** smaller cache, check quality.

<!-- flow: Request arrives:user|Allocate small blocks:disk|Share common prefix:users|Free blocks on finish:check -->
<!-- say: Give each request small blocks only as it needs them. | Share blocks for identical prefixes. | Free blocks as soon as a request finishes. -->
<!-- ex: 1 -->
<!-- q: What do paged caches map logical token positions to physical memory with? | table = per_sequence_block____ | table | A block table. -->

<!-- simple: Each request's cache grows, so memory can fragment. -->
<!-- deep: KV cache and paged attention. -->

### Batching: static, dynamic and continuous
With **static batching** the server collects N requests, runs them together and returns when the **slowest** finishes. Outputs vary widely in length, so short requests sit idle holding their slots (the "padding tax"). **Dynamic batching** waits a short window to group requests, which helps throughput but adds delay. **Continuous batching** (iteration-level scheduling, introduced by the Orca paper) works at the granularity of **one decode step**: after every token step, finished sequences leave and waiting ones join, so the batch stays full. This single idea is the largest throughput win in modern LLM serving and is standard in vLLM, TGI, TensorRT-LLM and similar engines.

Scheduling policy matters too. A pure first-come-first-served queue can let one long prompt delay everyone, so engines apply **chunked prefill**, **priorities**, **maximum batch tokens** and **fairness limits**. Tune three knobs against your service goals: maximum concurrent sequences, maximum tokens per batch and maximum queue wait. There is a **latency versus throughput trade-off**: bigger batches raise tokens per second per GPU (lower cost) but increase per-token latency; define your target (for example time to first token under 2 seconds and 20 tokens per second per user at the 95th percentile) and tune to meet it at the lowest cost. Always **load-test with a realistic mix** of prompt and output lengths, not a single fixed prompt.

- **Static batching waits for the slowest request.**
- **Continuous batching refills the batch every token step.**
- **Chunked prefill, priorities and limits** keep latency fair.
- **Latency versus throughput:** pick a target and tune.
- **Realistic load tests,** not one repeated prompt.

<!-- flow: Requests queue:users|Run one token step:gear|Finished leave, new join:branch|Batch stays full:check -->
<!-- say: Requests wait in a queue. | After every token step finished sequences leave and new ones join. | The GPU stays busy instead of waiting for the slowest request. -->
<!-- ex: 2 -->
<!-- q: Which batching style refills the batch after every decode step? | scheduler = '___ batching' | continuous | Static batching waits for the slowest request. -->

<!-- simple: Batching decides how busy the GPU stays. -->
<!-- deep: Static, dynamic and continuous batching. -->

### Quantization and other ways to go faster or smaller
**Quantization** stores numbers with fewer bits. Moving weights from 16-bit to 8-bit halves memory and the bytes read per token (so decode speeds up because it is bandwidth-bound); 4-bit roughly quarters it. Methods differ: **post-training quantization** of weights (GPTQ, AWQ, GGUF formats used with llama.cpp and similar runtimes), **weight and activation** quantization (INT8, FP8 on supporting hardware) and **quantization-aware training**. Accuracy depends on how outliers are handled: a single large value forces a coarse scale on a whole tensor, so good schemes use **per-channel or per-group scales** (each small group of weights gets its own scale) and treat outlier channels carefully. Expect small quality loss at 8-bit, modest loss at 4-bit for large models and more noticeable loss for small models or at 2 to 3 bits. **Always evaluate on your own task** with the golden set from [MLOps and LLMOps](#mlops-llmops), because aggregate benchmarks hide failures in your domain (maths, code, long context, low-resource languages).

Other levers: **smaller or distilled models**, **FlashAttention** kernels (exact attention that reduces memory traffic), **KV cache quantization**, **speculative decoding**, **prefix caching**, **tensor parallelism across GPUs** when a model does not fit, **mixture-of-experts** models (large total size but fewer active parameters per token, still needing all weights in memory) and **compiling or fusing kernels** (TensorRT-LLM, torch.compile). Order your effort by payoff: right-size the model, quantize, use a modern engine with continuous batching, then tune.

- **Fewer bits mean fewer bytes read:** faster decode and smaller memory.
- **Per-channel or per-group scales** limit outlier damage.
- **8-bit is usually safe, 4-bit needs testing, lower needs care.**
- **Evaluate on your task** before adopting a quantized model.
- **Other levers:** distillation, FlashAttention, speculative decoding, prefix caching.

<!-- flow: 16-bit weights:box|Quantize to 8 or 4 bit:chart|Evaluate on your task:check|Serve smaller and faster:server -->
<!-- say: Store weights in fewer bits. | Use per-group scales to handle outliers. | Evaluate on your own golden set before adopting it. -->
<!-- ex: 4 -->
<!-- q: Which scale granularity reduces damage from outliers, one scale per what? | scales = quantize(w, per='___') | group | Per-channel or per-group scales. -->

<!-- simple: Storing numbers in fewer bits makes models smaller and faster. -->
<!-- deep: Quantisation, speculative decoding and other speedups. -->

### The serving stack: engines, containers and GPUs on Kubernetes
Choose a serving layer by need. **Hosted APIs** need no infrastructure. **Self-hosted engines** include vLLM, Hugging Face Text Generation Inference, TensorRT-LLM, SGLang and, for CPU or edge use, llama.cpp and Ollama; most expose an **OpenAI-compatible HTTP API**, so your gateway ([AI Backend and APIs](#ai-backend-apis)) can switch between providers and your own model by changing a base URL. For classical ML and small models, generic servers (Triton, TorchServe, BentoML, KServe) work. Your service wraps the engine with authentication, limits, logging and a gateway as in [AI Backend and APIs](#ai-backend-apis); do not expose the raw engine to the internet.

Containerise as in [Docker & Compose](#docker): pin the base image and engine version, download model files at build time or from a mounted volume (large weights make images huge, so prefer a model cache volume or object storage with checksum verification), run as a non-root user and set resource limits. On **Kubernetes** ([Kubernetes](#kubernetes)) GPUs are a **schedulable resource** exposed by a **device plugin**: pods request `nvidia.com/gpu` in `resources.limits`, nodes with GPUs are labelled and tainted so only GPU workloads land there, and a **GPU operator** manages drivers and the plugin. Whole GPUs are allocated by default; **MIG** or time-slicing can share a GPU, with weaker isolation. Plan **node pools** (a GPU pool that scales to zero when idle), **model cache volumes**, **readiness probes** that wait for the model to be loaded (starting can take minutes), **graceful shutdown** that drains streams, and **autoscaling** on queue depth or concurrent requests rather than CPU. Cold starts are slow and expensive: keep a minimum number of replicas for latency-sensitive services and accept scale-to-zero for batch jobs.

- **Choose hosted, self-hosted engine or generic server** by need.
- **OpenAI-compatible endpoints** make backends swappable.
- **Never expose the raw engine;** put your gateway in front.
- **Kubernetes GPUs:** device plugin, `nvidia.com/gpu` limits, taints, node pools.
- **Autoscale on queue depth;** mind cold starts and model-load time.

<!-- flow: Pin engine and model:lock|Container with GPU limit:container|Readiness waits for model:check|Autoscale on queue depth:chart -->
<!-- say: Pin the engine version and verify model files. | Request a GPU through the device plugin. | Mark the pod ready only after the model has finished loading. -->
<!-- ex: 6 -->
<!-- q: Which resource name do pods request to get an NVIDIA GPU? | resources: limits: ___/gpu: 1 | nvidia.com | A device plugin exposes it. -->

<!-- simple: Pick a serving layer, then run it on GPUs in Kubernetes. -->
<!-- deep: Engines, containers, GPU scheduling and autoscaling. -->

### Distributed training: data, tensor and pipeline parallelism, ZeRO and FSDP
When a model or its training state does not fit on one GPU, or training takes too long, you split the work. **Data parallelism (DP)**: every GPU holds a **full copy** of the model, processes a different slice of the batch and **averages gradients** with an **all-reduce** before each update; simple and scalable but limited by per-GPU memory. **ZeRO and FSDP (fully sharded data parallel)** remove the redundancy: ZeRO stage 1 shards optimiser state, stage 2 also gradients, stage 3 also the parameters themselves, gathering them just in time; per-GPU memory falls roughly in proportion to the number of GPUs at the cost of more communication. **Tensor parallelism (TP)** splits individual matrix multiplications across GPUs inside a layer; it needs very fast links (NVLink within a node) because it communicates in every layer. **Pipeline parallelism (PP)** puts different layers on different GPUs and streams micro-batches through them; it communicates little but leaves **bubbles** (idle time) unless micro-batching is tuned. Large runs combine them (**3D parallelism**), plus **sequence or context parallelism**, **expert parallelism** for mixture-of-experts, **activation checkpointing** (recompute instead of store), **mixed precision**, **gradient accumulation** and **CPU or disk offload**.

Operational realities: communication libraries (NCCL) and network topology decide scaling efficiency; jobs need **checkpointing** and restart because failures are routine at scale; schedulers (Kubernetes with queueing, Slurm, Ray) gang-schedule all workers; and **cost** is dominated by utilisation, so measure **model FLOPs utilisation** and fix input-pipeline stalls first. For most practitioners, **parameter-efficient fine-tuning** (LoRA and QLoRA) on one or two GPUs is the right tool; reach for multi-node training only when you have a clear need and budget.

- **Data parallel:** copies of the model, averaged gradients.
- **ZeRO and FSDP:** shard optimiser state, gradients, then parameters.
- **Tensor parallel:** split layers, needs fast links.
- **Pipeline parallel:** split by layers, watch the bubbles.
- **Checkpoint, restart and measure utilisation.**

<!-- flow: Replicate model:copy|Shard states with FSDP:gear|Split layers with TP and PP:branch|Checkpoint and scale:check -->
<!-- say: Data parallelism copies the model to each GPU. | FSDP shards model state so each GPU holds a part. | Tensor and pipeline parallelism split the model itself. -->
<!-- ex: 0 -->
<!-- q: Which ZeRO stage also shards the parameters themselves? | zero_stage = ___ | 3 | Stage 1 optimiser, stage 2 gradients, stage 3 parameters. -->

<!-- simple: Big models train across many GPUs. -->
<!-- deep: Data, tensor and pipeline parallelism, ZeRO and FSDP. -->

### Capacity, cost and the build-or-buy decision
Estimate capacity from **measured** numbers. Take tokens per second per GPU at your latency target (from a realistic load test), your **peak** traffic in input and output tokens per second, and a **target utilisation** (60 to 70 percent leaves room for bursts). GPUs needed is demand divided by usable throughput, rounded up, plus redundancy so one failure does not take you down. Cost per million output tokens is GPU cost per hour divided by tokens per hour. Compare with **hosted API prices** for the same quality. Include what self-hosting adds: engineering time, on-call, monitoring, upgrades, security patching, idle capacity at night and the cost of evaluation. Self-hosting tends to win with **steady high volume**, **data-residency or privacy requirements**, **predictable workloads**, fine-tuned models and the need for control; hosted APIs win for **spiky or low volume**, rapid iteration and top-end quality you cannot match.

Reduce cost with the right-sized model, quantization, prefix and response caching ([AI Backend and APIs](#ai-backend-apis)), routing easy requests to a smaller model, batch (non-urgent) jobs at off-peak times, spot or preemptible instances with checkpointing for training and shutting down idle GPUs. Monitor **GPU utilisation, memory, queue depth, time to first token, tokens per second and cost per request**, and alert on idle expensive hardware. Guard the **security** of this layer too: patch drivers and engines, restrict access to GPU nodes and model storage, verify model files and never run untrusted model code with `trust_remote_code` or unsafe pickle loading ([LLM & AI Application Security](#llm-security) and [AI Security](#ai-security)).

- **Capacity = peak demand / measured throughput / target utilisation.**
- **Cost per million tokens = GPU cost per token-hour of output.**
- **Compare with APIs honestly,** including people time and idle cost.
- **Cost levers:** smaller model, quantization, caching, routing, spot, scale to zero.
- **Monitor utilisation, latency and cost per request.**

<!-- flow: Measure tokens per second:chart|Size for peak and headroom:server|Compute cost per million tokens:doc|Compare with the API:check -->
<!-- say: Measure the throughput of one GPU at your latency target. | Divide peak demand by usable throughput and add redundancy. | Compare the cost per million tokens with the hosted alternative. -->
<!-- ex: 5 -->
<!-- q: What do you divide GPU cost per hour by to get cost per token? | cost_per_token = gpu_cost_per_hour / ___ | tokens_per_hour | Use a measured throughput. -->

<!-- simple: Estimate capacity from measured numbers and compare build to buy. -->
<!-- deep: Throughput tests, cost per token and utilisation. -->

### Latency metrics that matter: time to first token, token gaps and goodput
A single average latency hides how a streaming model feels to use. Serving guides break it into four numbers. **Time to first token (TTFT)** is how long the user waits before anything appears, and it is dominated by queueing and the prefill step that reads the prompt. **Inter-token latency (ITL)** is the gap between streamed tokens, and **time per output token (TPOT)** is the average of those gaps for a request. **End-to-end latency** is the whole wait until the last token. A long prompt or a crowded queue hurts TTFT, while a batch that is too large slows each decode step and hurts ITL and TPOT.

Throughput, the total tokens per second a server produces, can look excellent while users are unhappy, because pushing more requests into each batch raises it and also raises latency. **Goodput** counts only the work that met your service-level objectives, for example requests whose TTFT stayed under half a second and whose TPOT stayed under fifty milliseconds. Tune against goodput. Chunked prefill, continuous batching, prefix caching and limits on batch size are the levers that trade these numbers against each other. Measure percentiles such as p50 and p95, not only means, and test with prompts and output lengths that look like your real traffic.

- **TTFT:** wait for the first token; queueing plus prefill.
- **ITL and TPOT:** the gap between tokens; decode speed.
- **End-to-end latency:** the whole response.
- **Goodput:** throughput that met the SLO.

<!-- flow: Request arrives:net|Queue and prefill (TTFT):server|Decode tokens (ITL):gear|Count work that met the SLO:check -->
<!-- say: TTFT is queueing plus prefill. | ITL and TPOT describe decode speed. | Goodput counts only the work that met the targets. -->
<!-- ex: 7 -->
<!-- q: Throughput that still meets your latency targets is called ___ | metric = '___'  # tokens per second that met the SLO | goodput | Raw throughput can hide unhappy users. -->

<!-- simple: One average hides what users feel. -->
<!-- deep: Time to first token, token gaps, tail latency and goodput. -->

## Commands and examples
### Memory calculator: weights, KV cache, how many users fit, and training state
Model shapes below are illustrative; use the real configuration of your model.
```python
def weights_gb(params_b, bytes_per_param): return params_b * bytes_per_param          # billions of parameters x bytes = gigabytes

def kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per=2): return 2 * layers * kv_heads * head_dim * bytes_per

def users_that_fit(gpu_gb, w_gb, kv_tok_bytes, ctx_tokens, overhead=0.15):
    free = gpu_gb * (1 - overhead) - w_gb
    return max(0, int(free * 1e9 // (kv_tok_bytes * ctx_tokens)))

cfg = {"layers": 32, "kv_heads": 8, "head_dim": 128}                                  # a grouped-query-attention style 8B model
kv16 = kv_bytes_per_token(**cfg, bytes_per=2)
kv_mha = kv_bytes_per_token(32, 32, 128, 2)                                            # the same model if it used full multi-head KV
print(f"KV cache per token: {kv16 / 1024:.0f} KiB with 8 KV heads, {kv_mha / 1024:.0f} KiB with 32 KV heads")

print(f"\n{'format':10s} {'weights GB':>11s}   users at 8k context on 24 GB   on 80 GB")
for name, b in (("FP16", 2.0), ("INT8", 1.0), ("4-bit", 0.55)):                        # 4-bit is about 0.5 byte plus scales
    w = weights_gb(8, b)
    print(f"{name:10s} {w:11.1f}   {users_that_fit(24, w, kv16, 8192):>26d}   {users_that_fit(80, w, kv16, 8192):>9d}")

print("\ncontext length versus concurrent users (INT8 weights, 24 GB GPU):")
for ctx in (2048, 8192, 32768):
    print(f"  {ctx:6d} tokens -> {users_that_fit(24, weights_gb(8, 1.0), kv16, ctx)} users")

print("\ntraining state with mixed-precision Adam (about 16 bytes per parameter, before activations):")
for p in (1, 7, 13, 70):
    print(f"  {p:3d}B parameters: {p * 16:5d} GB of model state  -> needs at least {-(-p * 16 // 80)} x 80 GB GPUs if fully sharded")
print("LoRA trains a tiny fraction of parameters, so it avoids most of this state")
```

**Predict first.** What is the goal of this example: Memory calculator: weights, KV cache, how many users fit, and training state? <details><summary>Check your prediction</summary>Model shapes below are illustrative; use the real configuration of your model. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>def weights_gb(params_b, bytes_per_param): return params_b * bytes_...</code>
2. Read: <code>def kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per=2): re...</code>
3. Read: <code>free = gpu_gb * (1 - overhead) - w_gb</code>
4. Read: <code>return max(0, int(free * 1e9 // (kv_tok_bytes * ctx_tokens)))</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
def weights_gb(___, bytes_per_param): return params_b * bytes_per_param          # billions of parameters x bytes = gigabytes
```
<details><summary>Check the blanks</summary><code>params_b</code></details>

### A paged KV cache versus reserving the maximum length
```python
import numpy as np

rng = np.random.default_rng(0)
BLOCK = 16                                   # tokens per block
MAX_LEN = 4096                               # what a naive server reserves per request
BUDGET_TOKENS = 200_000                      # KV memory expressed in tokens

lengths = np.clip(rng.lognormal(mean=6.2, sigma=0.8, size=4000).astype(int), 20, MAX_LEN)   # real final lengths: mostly short, a few long
print(f"average real length {lengths.mean():.0f} tokens, reservation {MAX_LEN} tokens per request")

def contiguous_fit(lengths):
    return BUDGET_TOKENS // MAX_LEN                                                          # every request reserves MAX_LEN

def paged_fit(lengths):
    used, n = 0, 0
    for L in lengths:
        need = -(-L // BLOCK) * BLOCK                                                         # whole blocks only: waste is under one block
        if used + need > BUDGET_TOKENS: break
        used += need; n += 1
    return n, used

n_c = contiguous_fit(lengths)
n_p, used = paged_fit(lengths)
print(f"contiguous max-length reservation: {n_c} concurrent requests")
print(f"paged blocks of {BLOCK} tokens   : {n_p} concurrent requests ({n_p / n_c:.1f}x), memory actually used {100 * used / BUDGET_TOKENS:.1f}%")
waste = np.mean([(-(-L // BLOCK) * BLOCK - L) / (-(-L // BLOCK) * BLOCK) for L in lengths])
print(f"average internal waste with paging: {100 * waste:.1f}% of a request's blocks")

shared_prefix = 256                           # tokens of system prompt shared by every request (a multiple of the block size)
eligible = int((lengths[:n_p] >= shared_prefix).sum())
saved_tokens = (eligible - 1) * shared_prefix                 # all but one copy of the prefix blocks can be shared
print(f"with a {shared_prefix}-token shared system prompt, prefix sharing frees about {100 * saved_tokens / used:.0f}% of the memory in use ({eligible} requests carry the prefix)")
```

**Predict first.** What is the goal of this example: A paged KV cache versus reserving the maximum length? <details><summary>Check your prediction</summary>A paged KV cache versus reserving the maximum length Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(0)</code>
3. Read: <code>BLOCK = 16                                   # tokens per block</code>
4. Read: <code>MAX_LEN = 4096                               # what a naive server ...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Static versus continuous batching
```python
import numpy as np

rng = np.random.default_rng(1)
N, SLOTS = 400, 16
out_len = np.clip(rng.lognormal(mean=4.2, sigma=0.9, size=N).astype(int), 5, 800)       # tokens each request will generate

def static(out_len, slots):
    steps = 0
    for i in range(0, len(out_len), slots):
        steps += out_len[i:i + slots].max()                                                # the batch ends when its slowest member ends
    return steps

def continuous(out_len, slots):
    remaining, queue, active, steps = list(out_len), list(range(len(out_len))), [], 0
    while queue or active:
        while queue and len(active) < slots: active.append(queue.pop(0))                  # refill free slots every step
        steps += 1
        active = [r for r in active if (remaining.__setitem__(r, remaining[r] - 1) or remaining[r] > 0)]
    return steps

total_tokens = int(out_len.sum())
for name, steps in (("static", static(out_len, SLOTS)), ("continuous", continuous(out_len, SLOTS))):
    print(f"{name:11s} steps {steps:6d}   tokens per step {total_tokens / steps:5.2f} of {SLOTS} slots ({100 * total_tokens / steps / SLOTS:.0f}% utilisation)")
s, c = static(out_len, SLOTS), continuous(out_len, SLOTS)
print(f"continuous batching finishes the same work in {100 * c / s:.0f}% of the steps ({s / c:.2f}x throughput)")
print(f"output lengths: median {int(np.median(out_len))}, 95th percentile {int(np.percentile(out_len, 95))}, max {out_len.max()}")
```

**Predict first.** What is the goal of this example: Static versus continuous batching? <details><summary>Check your prediction</summary>Static versus continuous batching Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(1)</code>
3. Read: <code>N, SLOTS = 400, 16</code>
4. Read: <code>out_len = np.clip(rng.lognormal(mean=4.2, sigma=0.9, size=N).astype...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Why decode is memory-bound: a roofline estimate of speed versus batch size
Hardware numbers are placeholders; replace them with your GPU's datasheet.
```python
BANDWIDTH = 1000e9            # bytes per second of memory bandwidth (placeholder)
FLOPS = 150e12                # usable FLOPs per second at the chosen precision (placeholder)
PARAMS = 8e9
BYTES_PER_PARAM = 2           # FP16
KV_PER_TOKEN = 131072         # bytes, from the first example
CONTEXT = 2000                # average tokens of cache read per sequence per step

def step_time(batch, bytes_per_param=BYTES_PER_PARAM):
    mem_bytes = PARAMS * bytes_per_param + batch * CONTEXT * KV_PER_TOKEN                 # weights are read once per step, caches once per sequence
    flops = 2 * PARAMS * batch                                                             # about 2 FLOPs per parameter per token
    t_mem, t_cmp = mem_bytes / BANDWIDTH, flops / FLOPS
    return max(t_mem, t_cmp), "memory" if t_mem >= t_cmp else "compute"

print(f"single-stream ceiling: {1 / step_time(1)[0]:.0f} tokens/s  (weights alone take {PARAMS * BYTES_PER_PARAM / BANDWIDTH * 1000:.0f} ms per step)")
print(f"\n{'batch':>6s} {'ms/step':>8s} {'tok/s per user':>15s} {'total tok/s':>12s}  limit")
for b in (1, 4, 16, 32, 64, 128, 256):
    t, lim = step_time(b)
    print(f"{b:6d} {t * 1000:8.1f} {1 / t:15.1f} {b / t:12.0f}  {lim}")
print("\nsame batch of 32 with INT8 weights (half the bytes to read):")
t16, t8 = step_time(32)[0], step_time(32, 1)[0]
print(f"  FP16 {1 / t16:.1f} tok/s per user, INT8 {1 / t8:.1f} tok/s per user ({t16 / t8:.2f}x faster)")
```

**Predict first.** What is the goal of this example: Why decode is memory-bound: a roofline estimate of speed versus batch size? <details><summary>Check your prediction</summary>Hardware numbers are placeholders; replace them with your GPU&#x27;s datasheet. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>BANDWIDTH = 1000e9            # bytes per second of memory bandwidt...</code>
2. Read: <code>FLOPS = 150e12                # usable FLOPs per second at the chos...</code>
3. Read: <code>PARAMS = 8e9</code>
4. Read: <code>BYTES_PER_PARAM = 2           # FP16</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
BANDWIDTH = 1000e9            # ___ per second of memory bandwidth (placeholder)
```
<details><summary>Check the blanks</summary><code>bytes</code></details>

### Quantization error: per-tensor versus per-channel versus per-group
```python
import numpy as np

rng = np.random.default_rng(0)
W = rng.normal(0, 0.02, size=(512, 1024)).astype(np.float32)
W[:, 7] *= 40                                                  # a few outlier channels, as real transformer layers have
W[:, 300] *= 25

def quantize(w, bits, axis=None, group=None):
    qmax = 2 ** (bits - 1) - 1
    if group:
        shape = w.shape; g = w.reshape(-1, group)
        s = np.abs(g).max(axis=1, keepdims=True) / qmax
        return (np.round(g / s).clip(-qmax, qmax) * s).reshape(shape)
    s = np.abs(w).max(axis=axis, keepdims=axis is not None) / qmax
    return np.round(w / s).clip(-qmax, qmax) * s

def err(w, q): return float(np.linalg.norm(w - q) / np.linalg.norm(w))

x = rng.normal(0, 1, size=(64, 1024)).astype(np.float32)
y = x @ W.T
rows = [("INT8 per-tensor", quantize(W, 8)), ("INT8 per-row", quantize(W, 8, axis=1)), ("INT8 per-column", quantize(W, 8, axis=0)), ("INT8 per-group (64)", quantize(W, 8, group=64)),
        ("INT4 per-tensor", quantize(W, 4)), ("INT4 per-row", quantize(W, 4, axis=1)), ("INT4 per-column", quantize(W, 4, axis=0)), ("INT4 per-group (64)", quantize(W, 4, group=64))]
print(f"{'scheme':22s} {'weight error':>13s} {'output error':>13s}")
for name, q in rows:
    print(f"{name:22s} {100 * err(W, q):12.2f}% {100 * err(y, x @ q.T):12.2f}%")
print("\nmemory per parameter: FP16 2 bytes, INT8 1 byte, INT4 per-group about 0.5 + 2/64 bytes of scales =", round(0.5 + 2 / 64, 3))
print("a scale only helps if it isolates the outliers: the outliers here sit in two columns, so per-row scales do not help while per-column and per-group scales do")
print("always confirm quality on your own task")
```

**Predict first.** What is the goal of this example: Quantization error: per-tensor versus per-channel versus per-group? <details><summary>Check your prediction</summary>Quantization error: per-tensor versus per-channel versus per-group Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(0)</code>
3. Read: <code>W = rng.normal(0, 0.02, size=(512, 1024)).astype(np.float32)</code>
4. Read: <code>W&#91;:, 7&#93; *= 40                                                  # a ...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Capacity and cost planner, with the build-or-buy break-even
Prices and throughput are placeholders: measure your own throughput and read current prices.
```python
import math

def plan(peak_rps, avg_in, avg_out, tok_per_s_per_gpu, gpu_usd_hr, util=0.65, redundancy=1):
    demand = peak_rps * avg_out                                  # output tokens per second at peak
    gpus = math.ceil(demand / (tok_per_s_per_gpu * util)) + redundancy
    cost_hr = gpus * gpu_usd_hr
    per_m_out = gpu_usd_hr / (tok_per_s_per_gpu * 3600) * 1e6    # dollars per million output tokens at full utilisation
    return gpus, cost_hr, per_m_out

API_IN, API_OUT = 0.50, 1.50                                     # dollars per million tokens (placeholder prices)
GPU_HR, THROUGHPUT = 2.00, 2500                                  # dollars per GPU hour and measured tokens per second per GPU (placeholders)
AVG_IN, AVG_OUT = 900, 250

print(f"{'monthly requests':>17s} {'GPUs':>5s} {'self-host $/month':>18s} {'API $/month':>12s}  cheaper")
for monthly in (100_000, 1_000_000, 10_000_000, 100_000_000):
    peak_rps = monthly / (30 * 24 * 3600) * 3                    # peak is about 3x the average rate
    gpus, _, _ = plan(peak_rps, AVG_IN, AVG_OUT, THROUGHPUT, GPU_HR)
    self_cost = gpus * GPU_HR * 24 * 30 + 1500                   # plus a flat allowance for engineering, monitoring and storage
    api_cost = monthly * (AVG_IN * API_IN + AVG_OUT * API_OUT) / 1e6
    print(f"{monthly:17,d} {gpus:5d} {self_cost:18,.0f} {api_cost:12,.0f}  {'self-host' if self_cost < api_cost else 'API'}")
print(f"\nraw cost at full utilisation: ${plan(1, AVG_IN, AVG_OUT, THROUGHPUT, GPU_HR)[2]:.2f} per million output tokens; real cost is higher because GPUs are idle part of the day")
print("the break-even moves with utilisation, your measured throughput, current prices and how much engineering time you must add")
```

**Predict first.** What is the goal of this example: Capacity and cost planner, with the build-or-buy break-even? <details><summary>Check your prediction</summary>Prices and throughput are placeholders: measure your own throughput and read current prices. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import math</code>
2. Read: <code>demand = peak_rps * avg_out                                  # outp...</code>
3. Read: <code>gpus = math.ceil(demand / (tok_per_s_per_gpu * util)) + redundancy</code>
4. Read: <code>cost_hr = gpus * gpu_usd_hr</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>math</code></details>

### Serving with vLLM and requesting a GPU on Kubernetes (not run here)
Written from the vLLM, NVIDIA and Kubernetes documentation; flags, images and resource names change, so check current docs. Model ids and image tags are placeholders.
```bash
# Check the GPU and driver, then start an OpenAI-compatible server (pip install vllm)
nvidia-smi
vllm serve "$MODEL_ID" --max-model-len 8192 --gpu-memory-utilization 0.90 --max-num-seqs 64 --port 8000
# Smoke test through your gateway's base URL; the engine itself stays on a private network
curl -s http://localhost:8000/v1/models | head -c 300
```
```yaml
# Kubernetes: a GPU pod with a readiness probe that waits for the model to be loaded
apiVersion: apps/v1
kind: Deployment
metadata: { name: llm-server }
spec:
  replicas: 1
  selector: { matchLabels: { app: llm-server } }
  template:
    metadata: { labels: { app: llm-server } }
    spec:
      nodeSelector: { workload: gpu }
      tolerations: [{ key: nvidia.com/gpu, operator: Exists, effect: NoSchedule }]
      securityContext: { runAsNonRoot: true, runAsUser: 10001 }
      containers:
        - name: vllm
          image: <registry>/vllm@sha256:<pinned-digest>
          args: ["--model", "/models/<model-dir>", "--max-model-len", "8192"]
          ports: [{ containerPort: 8000 }]
          resources:
            limits: { nvidia.com/gpu: 1, memory: 48Gi }
          readinessProbe: { httpGet: { path: /health, port: 8000 }, initialDelaySeconds: 120, periodSeconds: 10 }
          volumeMounts: [{ name: models, mountPath: /models, readOnly: true }]
      volumes: [{ name: models, persistentVolumeClaim: { claimName: model-cache } }]
```

**Predict first.** What is the goal of this example: Serving with vLLM and requesting a GPU on Kubernetes (not run here)? <details><summary>Check your prediction</summary>Written from the vLLM, NVIDIA and Kubernetes documentation; flags, images and resource names change, so check current docs. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>nvidia-smi</code>
2. Read: <code>vllm serve &quot;$MODEL_ID&quot; --max-model-len 8192 --gpu-memory-utilizatio...</code>
3. Read: <code>curl -s http://localhost:8000/v1/models | head -c 300</code>
4. Compare the result with what the lesson says to expect.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
vllm ___ "$MODEL_ID" --max-model-len 8192 --gpu-memory-utilization 0.90 --max-num-seqs 64 --port 8000
```
<details><summary>Check the blanks</summary><code>serve</code></details>

### Latency metrics from token timestamps, and goodput under an SLO
The timings are invented to show the arithmetic.
```python
import statistics as st
# Timestamps in seconds: request sent, then arrival of each streamed token.
def metrics(sent, token_times):
    ttft = token_times[0] - sent
    gaps = [b - a for a, b in zip(token_times, token_times[1:])]
    e2e = token_times[-1] - sent
    return {"ttft": ttft, "itl_p50": st.median(gaps), "tpot": (e2e - ttft) / (len(token_times) - 1), "e2e": e2e, "tokens": len(token_times)}

def stream(first, gap, n, jitter=0.0):
    t, out = first, []
    for i in range(n):
        out.append(round(t, 3)); t += gap + (jitter if i % 17 == 16 else 0)
    return out

requests = [metrics(0.0, stream(0.30, 0.025, 120)), metrics(0.0, stream(0.45, 0.030, 200)),
            metrics(0.0, stream(1.90, 0.026, 80)),                      # slow first token: queued behind a long prefill
            metrics(0.0, stream(0.35, 0.090, 150)),                     # slow decode: batch too large
            metrics(0.0, stream(0.28, 0.024, 90))]
for i, m in enumerate(requests, 1):
    print(f"req {i}: ttft {m['ttft']:.2f}s  itl p50 {m['itl_p50']*1000:.0f}ms  tpot {m['tpot']*1000:.0f}ms  e2e {m['e2e']:.1f}s")
SLO = {"ttft": 0.5, "tpot": 0.05}
good = [m for m in requests if m["ttft"] <= SLO["ttft"] and m["tpot"] <= SLO["tpot"]]
total_tokens = sum(m["tokens"] for m in requests)
good_tokens = sum(m["tokens"] for m in good)
print(f"raw throughput: {total_tokens} tokens; goodput under SLO (ttft<=0.5s, tpot<=50ms): {good_tokens} tokens ({len(good)}/{len(requests)} requests)")
```

**Predict first.** What is the goal of this example: Latency metrics from token timestamps, and goodput under an SLO? <details><summary>Check your prediction</summary>The timings are invented to show the arithmetic. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import statistics as st</code>
2. Read: <code>ttft = token_times&#91;0&#93; - sent</code>
3. Read: <code>gaps = &#91;b - a for a, b in zip(token_times, token_times&#91;1:&#93;)&#93;</code>
4. Read: <code>e2e = token_times&#91;-1&#93; - sent</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as st
```
<details><summary>Check the blanks</summary><code>statistics</code></details>

## Try it
### Lab 1: Size a model on paper
Goal: do the arithmetic before touching hardware.
1. Take three open models and compute weights at 16, 8 and 4 bits.
2. Compute the KV cache per token from each model's configuration.

**Verify:** you can state how many 8k-context users fit on a 24 GB and an 80 GB GPU for each.

### Lab 2: Find the memory-bound ceiling
Goal: see decode limits.
1. Use your GPU's datasheet bandwidth and your model size to predict single-stream tokens per second.
2. Run a small quantized model locally or on a rented GPU and measure.

**Verify:** your measurement is within a factor of two of the prediction, and you can explain any gap.

### Lab 3: Load-test an engine
Goal: measure throughput honestly.
1. Serve a small model with an OpenAI-compatible engine.
2. Send 50 requests with varied prompt and output lengths at increasing concurrency and record time to first token, tokens per second and total throughput.

**Verify:** you can draw the latency versus throughput curve and name the concurrency that meets your target.

### Lab 4: Quantize and evaluate
Goal: trade size for quality knowingly.
1. Run the same golden set ([MLOps and LLMOps](#mlops-llmops)) on 16-bit, 8-bit and 4-bit versions.
2. Record quality, memory and speed.

**Verify:** you can justify one format with numbers on your own task.

### Lab 5: Deploy with a GPU request
Goal: make serving reproducible.
1. Write a container and Kubernetes manifest with a GPU limit, readiness probe and model cache volume.
2. Test a rollout and a pod restart.

**Verify:** the pod only receives traffic after the model has loaded, and a restart does not re-download the weights.

### Lab 6: Build-or-buy memo
Goal: decide with evidence.
1. Use your measured throughput to compute cost per million tokens and monthly cost at three traffic levels.
2. Compare with an API for the same quality and add engineering time.

**Verify:** a one-page recommendation that states the break-even and the assumptions.

## Common mistakes
- **Sizing by weights only** — the KV cache and overhead run you out of memory → compute weights plus cache plus headroom.
- **Judging a GPU by FLOPS alone** — decode is bandwidth-bound → look at memory bandwidth.
- **Load-testing one repeated prompt** — caching and uniform lengths flatter results → use a realistic mix.
- **Using static batching** — the slowest request blocks the rest → use an engine with continuous batching.
- **Quantizing without evaluating** — silent quality loss → test on your own golden set.
- **Marking pods ready before the model loads** — users hit errors → readiness probes that check the model.
- **Autoscaling on CPU** — GPU services scale on queue and concurrency → use those metrics.
- **Buying hardware first** — wasted money → rent, measure, then decide.

## Security notes
- **Exposed inference engines** — a raw engine has no authentication or limits; keep it private behind your gateway ([AI Backend and APIs](#ai-backend-apis)) and network policies.
- **Untrusted model files and code** — pickle-based checkpoints and `trust_remote_code` can execute arbitrary code; prefer safetensors, verify checksums and signatures and scan artifacts ([LLM & AI Application Security](#llm-security)).
- **Multi-tenant GPUs** — shared GPUs and caches can leak between tenants; prefer isolation by node or MIG, scope prefix caches per tenant and clear state between users.
- **Driver and runtime patching** — GPU drivers, container runtimes and engines have security fixes; track them like any dependency ([Software Supply Chain Security](#supply-chain)).
- **Model weights as assets** — restrict access to model storage, encrypt at rest and log downloads; leaked weights and fine-tuned models are intellectual property.
- **Resource abuse** — unbounded context and output lengths let one user exhaust memory; enforce limits at the gateway and engine.

## Interview questions
**Q:** Why is LLM decoding memory-bound?
**A:** Each step produces one token per sequence but must read all the model weights and the KV cache from memory, so speed is limited by memory bandwidth, not compute. Batching shares the weight reads across sequences, which is why servers batch.

**Q:** How do you estimate whether a model fits on a GPU?
**A:** Weights are parameters times bytes per parameter, plus the KV cache per token times context length times concurrent sequences, plus 10 to 20 percent overhead. The KV cache per token is two times layers times KV heads times head dimension times bytes.

**Q:** What is PagedAttention and why does it matter?
**A:** It stores the KV cache in small fixed-size blocks allocated on demand with a block table, like virtual memory. That removes fragmentation and over-reservation, fits many more concurrent requests and allows prefix sharing.

**Q:** What is continuous batching?
**A:** Scheduling at the level of a single decode step: finished sequences leave and waiting ones join after each token, so the GPU stays busy instead of waiting for the slowest request in a static batch.

**Q:** What are the trade-offs of quantization?
**A:** Lower precision shrinks memory and bytes read per token, so models fit and decode faster, at some quality cost that grows as bits fall and depends on outlier handling. Per-group scales help; I evaluate on my own task before adopting.

**Q:** Explain data, tensor and pipeline parallelism and FSDP.
**A:** Data parallelism replicates the model and averages gradients; tensor parallelism splits matrix operations inside layers and needs fast links; pipeline parallelism assigns layers to GPUs and has bubbles; FSDP and ZeRO shard optimiser state, gradients and parameters across data-parallel workers to save memory.

**Q:** Self-host or use an API?
**A:** I measure throughput, compute cost per million tokens including idle time and engineering effort, and compare with API prices at my expected volume. Self-hosting tends to win for steady high volume, privacy or control; APIs win for spiky or low volume and top quality.

**Q:** How do you run GPU workloads on Kubernetes?
**A:** Install the device plugin or GPU operator, label and taint GPU nodes, request nvidia.com/gpu in limits, use a model cache volume, readiness probes that wait for model load, graceful shutdown and autoscaling on queue depth.

**Q:** What takes GPU memory when serving an LLM?
**A:** The model weights, the key-value cache that grows with context length and concurrent requests, and activations and overhead. Long prompts and large batches are common causes of out-of-memory errors.

**Q:** What is quantisation and what does it cost?
**A:** It stores weights at lower precision to save memory and often speed up inference, at the cost of some accuracy that I measure on my own tasks.

**Q:** Why use continuous batching?
**A:** It admits new requests into a running batch as others finish, so the GPU stays busy and throughput rises compared with waiting for a whole batch.


**Q:** What is goodput and why prefer it to raw throughput?
**A:** Goodput is the throughput of requests that met the latency targets, such as time to first token and time per output token. Raw throughput can rise by packing larger batches while users wait longer, so tuning against goodput keeps the focus on experience.

## Quiz
### What mostly limits single-stream decode speed?
- [ ] Disk size
- [x] Memory bandwidth
- [ ] Screen resolution
- [ ] Network latency only
> Each step reads all the weights.

### How much memory do the weights of an 8 billion parameter model need in FP16?
- [ ] About 4 GB
- [x] About 16 GB
- [ ] About 64 GB
- [ ] About 1 GB
> Two bytes per parameter.

### What does the KV cache grow with?
- [ ] Only the model's name
- [x] Context length and the number of concurrent sequences
- [ ] The number of GPUs only
- [ ] Nothing, it is fixed
> Per token it is 2 x layers x kv_heads x head_dim x bytes.

### What problem does PagedAttention address?
- [ ] Slow disks
- [x] Wasted and fragmented KV cache memory
- [ ] Weak passwords
- [ ] Slow tokenizers
> Blocks are allocated on demand.

### Why does continuous batching beat static batching?
- [ ] It uses less electricity per request by design
- [x] Finished requests free slots immediately and new ones join, so the batch stays full
- [ ] It removes the need for a GPU
- [ ] It makes outputs shorter
> Static batches wait for the slowest request.

### Why is per-group quantization often better than per-tensor?
- [ ] It is always lossless
- [x] Each small group gets its own scale, limiting damage from outliers
- [ ] It increases memory use
- [ ] It removes the need for evaluation
> Outliers force coarse scales on whole tensors.

### What does ZeRO stage 3 or FSDP shard?
- [ ] Only the dataset
- [x] Optimiser state, gradients and parameters across workers
- [ ] Only the logs
- [ ] The tokenizer
> Memory per GPU falls as workers are added.

### Which resource name requests an NVIDIA GPU in Kubernetes?
- [ ] cpu/gpu
- [x] nvidia.com/gpu
- [ ] memory/gpu
- [ ] storage/gpu
> It is exposed by a device plugin.

### What should autoscaling for an LLM service use?
- [ ] Only CPU percent
- [x] Queue depth or concurrent requests
- [ ] The time of day only
- [ ] Screen brightness
> CPU says little about GPU load.

### Why should you not expose a raw inference engine to the internet?
- [ ] It cannot serve HTTP
- [x] It usually lacks authentication, limits and abuse protection
- [ ] It is too fast
- [ ] It only works offline
> Put your gateway in front (AI Backend and APIs).

### Recall (Docker): what does a container image hold?
- [ ] Only a log
- [ ] Only a password
- [x] App and dependencies
- [ ] A monitor
> Images package the app.

### Recall (Kubernetes): how does Kubernetes know a pod needs a GPU?
- [ ] Colour
- [ ] Port names
- [ ] Branch names
- [x] Resource requests
> Resources are requested.

### Recall (Large Language Models): what is the KV cache?
- [ ] A database
- [x] Stored attention keys and values
- [ ] A queue
- [ ] A file system
> It speeds decoding.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Weights | Parameters x bytes: FP16 2, INT8 1, 4-bit about 0.5 plus scales |
| KV cache | 2 x layers x kv_heads x head_dim x bytes per token; scales with users and context |
| Training state | About 16 bytes per parameter with mixed-precision Adam, plus activations |
| Prefill | Compute-bound; sets time to first token |
| Decode | Memory-bound; speed is about bandwidth divided by bytes per token |
| Paging | Small blocks on demand, shared prefixes, no max-length reservation |
| Batching | Continuous batching with limits; tune latency versus throughput |
| Quantization | Per-group scales; 8-bit usually safe; evaluate 4-bit and below |
| Parallelism | DP copies, FSDP shards, TP splits layers, PP splits depth |
| Cost | Measure tokens per second, divide GPU price, compare with API, include idle and people time |

## Go deeper
- [Docker & Compose](#docker) and [Kubernetes](#kubernetes) (containers and Kubernetes), [Deep Learning](#deep-learning), [Large Language Models](#large-language-models) (LLMs, LoRA and fine-tuning), [AI Backend and APIs](#ai-backend-apis), [MLOps and LLMOps](#mlops-llmops), [AI Security](#ai-security) (securing models and supply chain).
- Kwon et al., Efficient Memory Management for Large Language Model Serving with PagedAttention: https://arxiv.org/abs/2309.06180
- Yu et al., Orca: A Distributed Serving System for Transformer-Based Generative Models (iteration-level scheduling).
- Rajbhandari et al., ZeRO: Memory Optimizations Toward Training Trillion Parameter Models; PyTorch FSDP documentation.
- Dao et al., FlashAttention; Frantar et al., GPTQ; Lin et al., AWQ.
- A Survey on Efficient Inference for Large Language Models: https://arxiv.org/abs/2404.14294
- vLLM, Hugging Face TGI, TensorRT-LLM, llama.cpp and NVIDIA GPU Operator documentation.
- Added from the free resource map: the Modular LLM Inference Handbook (handbook.modular.com) and the vLLM docs (docs.vllm.ai) for the latency metrics and serving features. The timings in the code are invented.
