---
module: ai-infrastructure
title: AI Stage 16: AI Infrastructure (GPUs, Serving, Batching, Quantization, Distributed Training, Cost)
length: 60
hook_style: problem-first
character: Halima
---

**Topic tag:** MODULE 64 / AI-INFRASTRUCTURE

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Neural networks are mostly matrix multiplication. | WHY GPUS, AND THE NUMB | The Matrix maths node lights up | diagram: Why GPUs, and the numbers that matter | 5 |
| 2 | Start with the weights in bytes. | MEMORY ARITHMETIC: WEI | The Weights node lights up | diagram: Memory arithmetic: weights, KV cache and training state | 5 |
| 3 | Prefill reads the whole prompt in parallel and is compute-bound. | PREFILL AND DECODE: TW | The Read prompt node lights up | diagram: Prefill and decode: two different workloads | 5 |
| 4 | Give each request small blocks only as it needs them. | THE KV CACHE, FRAGMENT | The Request arrives node lights up | diagram: The KV cache, fragmentation and paged attention | 5 |
| 5 | Requests wait in a queue. | BATCHING: STATIC, DYNA | The Requests queue node lights up | diagram: Batching: static, dynamic and continuous | 5 |
| 6 | Store weights in fewer bits. | QUANTIZATION AND OTHER | The 16-bit weights node lights up | diagram: Quantization and other ways to go faster or smaller | 5 |
| 7 | Pin the engine version and verify model files. | THE SERVING STACK: ENG | The Pin engine and model node lights up | diagram: The serving stack: engines, containers and GPUs on Kubernetes | 5 |
| 8 | Data parallelism copies the model to each GPU. | DISTRIBUTED TRAINING:  | The Replicate model node lights up | diagram: Distributed training: data, tensor and pipeline parallelism, ZeRO and FSDP | 5 |
| 9 | Measure the throughput of one GPU at your latency target. | CAPACITY, COST AND THE | The Measure tokens per second node lights up | diagram: Capacity, cost and the build-or-buy decision | 5 |
| 10 | TTFT is queueing plus prefill. | LATENCY METRICS THAT M | The Request arrives node lights up | diagram: Latency metrics that matter: time to first token, token gaps and goodput | 5 |

**Payoff line:** YOU CAN EXPLAIN IT, THEN YOU CAN FIX IT
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** AI Infrastructure of the Study Hub: AI Stage 16: AI Infrastructure (GPUs, Serving, Batching, Quantization, Distributed Training, Cost).
**On-screen terms:** why gpus, and the numbers that matter, memory arithmetic: weights, kv cache and training state, prefill and decode: two different workloads, the kv cache, fragmentation and paged attention, batching: static, dynamic and continuous, quantization and other ways to go faster or smaller
**Motion notes:**
- Each beat reuses the matching motion diagram from the module.
