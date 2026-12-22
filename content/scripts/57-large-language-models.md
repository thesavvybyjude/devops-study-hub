---
module: large-language-models
title: AI Stage 8: Large Language Models (Architecture, Prompting, Fine-Tuning, Quantization)
length: 95
hook_style: problem-first
character: Halima
---

**Topic tag:** MODULE 57 / LARGE-LANGUAGE-MODELS

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Pretraining teaches next-token prediction on huge text. | HOW AN LLM IS TRAINED: | The Pretrain on text node lights up | diagram: How an LLM is trained: pretraining, SFT and preference tuning | 5 |
| 2 | The prompt is processed in parallel. | THE DECODER-ONLY TRANS | The Prompt tokens node lights up | diagram: The decoder-only transformer and how generation works | 5 |
| 3 | The model produces scores for every token. | SAMPLING AND DECODING | The Logits node lights up | diagram: Sampling and decoding | 5 |
| 4 | Write clear instructions and the question. | TOKENS, CONTEXT WINDOW | The Instructions and question node lights up | diagram: Tokens, context windows and memory | 5 |
| 5 | Start from the task and the constraints. | OPEN AND HOSTED MODELS | The Task and limits node lights up | diagram: Open and hosted models, and how to choose | 5 |
| 6 | State the role and the task clearly. | PROMPTING: CLEAR INSTR | The Role and task node lights up | diagram: Prompting: clear instructions, structure, examples and format | 5 |
| 7 | First measure the prompted baseline. | FINE-TUNING: SFT, LORA | The Measure prompt baseline node lights up | diagram: Fine-tuning: SFT, LoRA and QLoRA | 5 |
| 8 | Weights start in 16-bit floats. | QUANTIZATION AND RUNNI | The FP16 weights node lights up | diagram: Quantization and running models locally | 5 |
| 9 | Build an evaluation set first. | EVALUATION, COST, RELI | The Eval set node lights up | diagram: Evaluation, cost, reliability and calling a model API | 5 |
| 10 | Most fine-tuning quality is decided by the data. | THE FINE-TUNING PIPELI | The Prepare and split data node lights up | diagram: The fine-tuning pipeline from data to monitoring | 5 |
| 11 | Min-p tightens when the model is confident. | DECODING IN DEPTH: TOP | The Model gives probabilities node lights up | diagram: Decoding in depth: top-k, top-p, min-p, penalties, and getting diversity back | 5 |
| 12 | Soft labels carry the teacher's doubt. | DISTILLATION: SOFT LAB | The Teacher produces outputs node lights up | diagram: Distillation: soft labels, hard labels and co-distillation | 5 |
| 13 | Prediction training stores facts in the direction they were written. | MENTAL MODELS FOR LLMS | The Fact in text node lights up | diagram: Mental models for LLMs: one-way knowledge, fast thinking and the context window as memory | 5 |
| 14 | Several samples give several answers. | SPENDING MORE COMPUTE  | The Question node lights up | diagram: Spending more compute at answer time: sampling and majority vote | 5 |
| 15 | People pick the better of two answers and a reward model learns that taste. | PREFERENCE TUNING IN D | The Preference pairs node lights up | diagram: Preference tuning in detail: reward models, PPO and the KL leash | 5 |
| 16 | The model writes several answers to the same problem. | REINFORCEMENT LEARNING | The Prompt node lights up | diagram: Reinforcement learning with checkable rewards: GRPO and reasoning models | 5 |
| 17 | A model can sound sure when it is wrong. | HALLUCINATION, ABSTENT | The Question node lights up | diagram: Hallucination, abstention and tokens to think | 5 |

**Payoff line:** YOU CAN EXPLAIN IT, THEN YOU CAN FIX IT
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Large Language Models of the Study Hub: AI Stage 8: Large Language Models (Architecture, Prompting, Fine-Tuning, Quantization).
**On-screen terms:** how an llm is trained: pretraining, sft and preference tuning, the decoder-only transformer and how generation works, sampling and decoding, tokens, context windows and memory, open and hosted models, and how to choose, prompting: clear instructions, structure, examples and format
**Motion notes:**
- Each beat reuses the matching motion diagram from the module.
