---
id: ai-engineering-path
title: "AI Engineering Path: 18 Stages from Math to Shipped Projects"
group: AI Engineering Path
order: 49
level: beginner → advanced
time: 60h
summary: An 18-stage roadmap for becoming an AI engineer, from the maths and Python underneath every model, through machine learning, deep learning, LLMs, RAG and agents, to serving, operating, securing and shipping AI products. Each stage has the key ideas, one thing to build and a pointer to the matching DevOps and DevSecOps modules.
---
## Overview
AI engineering is the work of turning models into products that run, stay up and stay safe. A model on its own is a file of numbers. An AI engineer gets data into it, calls it from code, wraps it in an API, watches it in production and defends it against misuse. Much of that is ordinary engineering, which is why this path sits next to the DevOps modules.

The path has **18 stages**. Early stages are foundations (maths, programming, Python libraries, data). Middle stages are the models (classic machine learning, deep learning, language models, generative AI). Later stages are the product and the operations around it (RAG, agents, frameworks, vector databases, backends, MLOps, infrastructure, security). The last stage is proof: real projects that you publish.

Each stage has the same shape: **the idea** in one sentence, **use it** (what to build), then the topics to learn. You do not need to master a stage before starting the next. Learn the intuition first, then code it, then come back for depth. The structure follows a public 18-part roadmap graphic by @_sumitjha_; the explanations, code and exercises here are written for this course.

## Why it matters
**Before:** a learner jumps straight to a chatbot demo, cannot say why it gives wrong answers, and cannot deploy it.

**After:** the learner knows what a model is doing (maths and data), can call and ground one (LLMs, RAG), can give it tools (agents), can serve it (backend, containers, GPUs), can measure and monitor it (MLOps) and can defend it (AI security).

**Real-world example:** a support assistant that answers from company documents is a RAG system (stage 10) behind a FastAPI service (stage 14) in a container (stage 16), with evaluations and traces (stage 15) and prompt-injection tests (stage 17). One feature touches five stages.

## Diagram
```mermaid
flowchart LR
    F[Foundation<br/>1 Math, 2 Code, 3 Python for AI] --> D[Data<br/>4 Data engineering]
    D --> M[Models<br/>5 ML, 6 Deep learning, 7 NLP]
    M --> L[LLM era<br/>8 LLMs, 9 GenAI, 10 RAG, 11 Agents, 12 Frameworks]
    L --> P[Product<br/>13 Vector DBs, 14 Backend and APIs]
    P --> O[Operate<br/>15 MLOps, 16 Infrastructure, 17 Security]
    O --> X[Prove it<br/>18 Projects]
```
Read left to right. You can revisit earlier groups at any time; stages 15 to 17 are best practised alongside stages 10 to 14, not after.

## Core concepts
### Stage 1: Math foundations
Every model is maths underneath: numbers stored in arrays, nudged step by step to make a loss smaller. Learn the intuition first and the proofs later.

Use it: learn each idea by coding it next to a small model. Gradient descent on a line fit in NumPy teaches vectors, derivatives and optimisation in one sitting.

- **Linear algebra:** vectors and matrices, which is how data and weights are stored and multiplied.
- **Calculus:** derivatives and gradients tell you which way to move a weight to reduce the loss.
- **Probability and statistics:** distributions, Bayes' rule and uncertainty, which is how you reason about noisy predictions.
- **Optimization:** gradient descent minimises the loss a little at a time.
- **Discrete mathematics:** logic, graphs and combinatorics behind algorithms.

**Full lesson:** module 50.

### Stage 2: Programming basics
Python, SQL and Git cover most daily AI work, so these are the core engineering skills to have before touching models.

Use it: build small projects, not just tutorials. A command-line tool that reads a file, queries a database and commits its history teaches more than ten videos.

- **Python:** the main AI language: functions, classes and type hints.
- **SQL:** joins, aggregations and queries on relational data.
- **Data structures and algorithms:** arrays, trees, graphs, Big-O and efficiency.
- **Object-oriented programming:** classes and clean, reusable design.
- **Git and GitHub:** branches, pull requests and collaboration (module 6).
- **Linux and the command line:** shell, files, processes and servers (module 3).

**Full lesson:** module 51.

### Stage 3: Python for AI
A handful of libraries do the daily work of loading, shaping, plotting and modelling data. Together they let you analyse a dataset in one notebook.

Use it: take one real dataset (your own expenses, a public CSV) and go from raw file to chart to simple model, end to end.

- **NumPy:** fast n-dimensional arrays and vector maths.
- **Pandas:** DataFrames to load, clean and join data.
- **Matplotlib:** plot data and model results.
- **Scikit-learn:** classic machine learning models, pipelines and metrics.
- **Jupyter Notebook:** run experiments with code and notes together.
- **Python APIs:** call web APIs with `requests` or an HTTP client.

**Full lesson:** module 52.

### Stage 4: Data engineering
Models are only as good as the data behind them, so build the pipeline first. Data quality caps model quality.

Use it: build one ETL pipeline end to end: pull data, clean it, load it somewhere queryable and run it on a schedule.

- **Data collection:** pull from APIs, scraping (where allowed), databases and logs.
- **Data cleaning:** fix missing values, duplicates and outliers.
- **Data preprocessing:** scale, encode and split into train and test sets without leaking test data into training.
- **ETL and ELT pipelines:** extract, transform and load on a schedule; ELT loads first and transforms inside the warehouse.
- **Data warehousing:** central analytics storage such as BigQuery or Snowflake.
- **Feature engineering:** build inputs that make patterns easier to learn.

**Full lesson:** module 53.

### Stage 5: Machine learning
Algorithms learn patterns from examples instead of fixed rules. Start with regression and classification; most business problems are one of those two.

Use it: train a baseline model, measure it on held-out data, then try to beat it. Always keep the simple baseline for comparison.

- **Supervised learning:** learn from labelled examples.
- **Unsupervised learning:** find structure in unlabelled data.
- **Reinforcement learning:** learn from rewards by taking actions.
- **Regression and classification:** predict a number or pick a category.
- **Clustering:** group similar items (k-means, DBSCAN).
- **Model evaluation:** accuracy, F1, ROC-AUC and cross-validation.
- **Hyperparameter tuning:** grid, random and Bayesian search.

**Full lesson:** module 54.

### Stage 6: Deep learning
Stack layers of simple maths and you can learn very complex patterns. Depth lets models learn rich features on their own instead of relying on hand-made ones.

Use it: pick PyTorch first and TensorFlow later. Train a small network on a small dataset and watch the loss fall before scaling anything.

- **Neural networks:** layers of weights and activations trained by backpropagation.
- **CNNs:** convolutions for images and other spatial data.
- **RNNs and LSTMs:** sequence models that keep a memory.
- **Transformers:** the attention-based design behind modern AI.
- **PyTorch:** flexible, research-friendly framework.
- **TensorFlow:** production-focused framework with Keras.
- **GPU computing:** parallel hardware that trains models quickly.

**Full lesson:** module 55.

### Stage 7: NLP essentials
Machines read numbers, so text must become tokens and then vectors first. This is the bridge from ordinary software to language models.

Use it: build semantic search as a first project: embed a folder of notes and find the closest one to a question.

- **Tokenization:** split text into tokens (BPE, WordPiece).
- **Word embeddings:** words as vectors that capture meaning.
- **Attention mechanisms:** weigh which words matter to each other.
- **Transformer architecture:** encoder and decoder blocks built on attention.
- **Text classification:** sentiment, topics and spam detection.
- **Named entity recognition:** extract names, places and dates.
- **Semantic search:** find text by meaning, not keywords.

**Full lesson:** module 56.

### Stage 8: Large language models
LLMs predict the next token at huge scale, and that single skill powers chat, code, summaries and agents. Scale plus data gives general ability.

Use it: prompt first, fine-tune only if needed. Most products are solved with good instructions, examples and retrieval long before training.

- **LLM fundamentals:** next-token prediction at massive scale.
- **GPT architecture:** a decoder-only transformer trained in stages (pretraining, then instruction and preference tuning).
- **Open-source LLMs:** families such as Llama, Mistral and Qwen that you can run yourself.
- **Prompt engineering:** clear instructions, examples and structure.
- **Context windows:** how much text a model sees at once.
- **Tokenization:** tokens drive cost, speed and limits.
- **Fine-tuning:** adapt a model with supervised fine-tuning or LoRA on your data.
- **Model quantization:** shrink weights to 8 or 4 bits to run cheaper.

**Full lesson:** module 57.

### Stage 9: Generative AI
Generative models create text, images, audio and video from a prompt. One prompt can produce many output types, and combining them gives richer products.

Use it: combine two modalities in one small product, for example an image upload that returns a spoken description.

- **Text generation:** chat, writing, code and summaries.
- **Image generation:** create images from text prompts.
- **Audio generation:** speech, voice and music synthesis.
- **Video generation:** clips from text or images.
- **Diffusion models:** denoise random noise into content.
- **Multimodal AI:** one model for text, image and audio.
- **Vision-language models:** understand images and answer questions about them.

**Full lesson:** module 58.

### Stage 10: RAG systems
Retrieval-augmented generation retrieves your own documents at question time and gives them to the model, so answers are grounded in facts you control. Retrieve facts first, then generate.

Use it: hybrid search plus reranking beats naive vector search. Build the naive version first, measure it, then add each upgrade only when the measurement shows a gain.

- **Document processing:** parse PDFs and HTML into clean text.
- **Embeddings:** turn chunks into vectors of meaning.
- **Vector databases:** store and search vectors with metadata.
- **Chunking strategies:** split by size, structure or meaning.
- **Retrieval strategies:** top-k, MMR and query rewriting.
- **Reranking:** re-score results with a cross-encoder.
- **Hybrid search:** combine keyword (BM25) and vector search.
- **RAG evaluation:** measure retrieval quality and faithfulness to the sources.

**Full lesson:** module 59.

### Stage 11: AI agents
An agent is an LLM with tools and a loop: think, call a tool, observe the result and repeat. The loop is simple; the engineering is in limits, memory and approvals.

Use it: start with one agent and two tools. Add a step limit and a human approval for anything that changes the outside world before adding more agents.

- **Agent architecture:** LLM plus tools plus memory plus a control loop.
- **Tool calling:** let the model choose and use external tools.
- **Function calling:** structured JSON arguments for your code.
- **Agent memory:** short-term context and long-term storage.
- **Planning and reasoning:** break goals into steps (the ReAct pattern).
- **Multi-agent systems:** specialist agents that collaborate.
- **MCP:** a standard protocol to connect tools and data to models.
- **Agent orchestration:** control flow, retries and human approval.

**Full lesson:** module 60.

### Stage 12: AI frameworks
Libraries handle the plumbing so you can focus on the product. Frameworks save time on common tasks, but learn the raw API calls first so you know what they hide.

Use it: run a model locally with Ollama, serve one with vLLM, and only then reach for an orchestration framework.

- **LangChain:** chains, prompts and tool integrations.
- **LangGraph:** stateful agent workflows as graphs.
- **LlamaIndex:** data connectors and indexing for RAG.
- **Hugging Face:** a hub of models, datasets and libraries.
- **Transformers:** load and run pretrained models in Python.
- **vLLM:** a high-throughput LLM serving engine.
- **Ollama:** run open models locally with one command.

**Full lesson:** module 61 (merged with stage 13).

### Stage 13: Vector databases
Vector databases search by meaning instead of exact keywords, using stored embeddings. Similar meaning means nearby vectors.

Use it: already on PostgreSQL? Start with pgvector. Move to a dedicated engine only when scale, filtering or latency needs show it.

- **Pinecone:** fully managed and easy to scale.
- **Weaviate:** open source with built-in hybrid search.
- **Milvus:** built for very large vector collections.
- **Chroma:** lightweight and great for prototypes.
- **Qdrant:** a fast Rust engine with rich filtering.
- **PostgreSQL with pgvector:** vectors inside your existing Postgres.

**Full lesson:** module 61 (merged with stage 12).

### Stage 14: AI backend and APIs
A backend turns a model into a product people can use. Without it there is only a notebook.

Use it: FastAPI is a common default for AI APIs. Wrap one model call in an endpoint with validation, authentication and streaming.

- **FastAPI:** async Python APIs with automatic docs.
- **Flask:** a minimal and flexible web framework.
- **REST APIs:** clean endpoints, validation and status codes.
- **WebSockets:** two-way real-time connections.
- **Authentication:** JWT, OAuth and API keys.
- **Background jobs:** queues (Celery) for slow tasks.
- **Streaming responses:** send tokens as they generate (server-sent events).

**Full lesson:** module 62.

### Stage 15: MLOps and LLMOps
Production is where models drift and fail, so ship them, watch them and improve them continuously. This is DevOps applied to models and data.

Use it: log every run with MLflow from day one, so any result can be reproduced and compared.

- **Experiment tracking:** log parameters, metrics and results per run.
- **Model versioning:** track models and datasets over time.
- **MLflow:** open-source tracking and model registry.
- **DVC:** Git-like versioning for data and pipelines.
- **Model monitoring:** catch drift, latency spikes and failures.
- **CI/CD pipelines:** automate test, build and deploy (modules 11 and 14).
- **Model evaluation:** regression tests and LLM evals.
- **Observability:** traces, logs and cost for LLM apps (modules 23 and 25).

**Full lesson:** module 63.

### Stage 16: AI infrastructure
Package, orchestrate and scale models on GPUs and the cloud. Containers plus GPUs plus cloud is the pattern.

Use it: learn Docker first, then one cloud. Most of this stage is what the earlier DevOps modules already teach, applied to heavier workloads.

- **Docker:** package apps into reproducible containers (modules 8 and 10).
- **Kubernetes:** orchestrate and autoscale containers (modules 20 and 22).
- **Cloud computing:** rent compute, storage and managed services (modules 15 and 16).
- **GPU infrastructure:** pick, schedule and share GPUs.
- **Model serving:** low-latency inference endpoints.
- **Distributed training:** split training across many GPUs.
- **Ray:** scale Python and ML workloads.
- **AWS, Azure and GCP:** the big clouds and their AI services.

**Full lesson:** module 64.

### Stage 17: AI security
AI apps add new attack surfaces, so defend them from the start. Treat model input as untrusted, because the model cannot reliably tell data from instructions.

Use it: red team your own app before users do, and keep the tests in CI (see modules 41 and 42).

- **Prompt injection defence:** stop inputs that hijack instructions.
- **Data privacy:** protect personal data, secrets and user data.
- **Model security:** guard weights, APIs and the supply chain.
- **AI red teaming:** attack your own system to find gaps.
- **Guardrails:** filter inputs and outputs with rules.
- **Responsible AI:** fairness, bias and transparency.
- **AI governance:** policies, audits and regulations.

**Full lesson:** module 65.

### Stage 18: Real-world projects
Projects turn knowledge into proof that you can build and ship. Proof beats certificates.

Use it: ship publicly and share on GitHub, with a README, a diagram, a way to run it and a note about what went wrong.

- **AI chatbot:** a chat interface with memory and streaming.
- **RAG knowledge assistant:** questions and answers over your own documents, with sources.
- **AI coding assistant:** explain, generate and review code.
- **Recommendation engine:** suggest items using embeddings.
- **AI research agent:** search, read and summarise the web.

**Full lesson:** module 66.

## Commands and examples
### Track your stages and pick the next one
A tiny tracker that keeps the path honest. Each stage has a proof you can show, not just a tick.
```python
STAGES = {
    1: ("Math foundations", 50), 2: ("Programming basics", 51), 3: ("Python for AI", 52),
    4: ("Data engineering", 53), 5: ("Machine learning", 54), 6: ("Deep learning", 55),
    7: ("NLP essentials", 56), 8: ("Large language models", 57), 9: ("Generative AI", 58),
    10: ("RAG systems", 59), 11: ("AI agents", 60), 12: ("AI frameworks", 61),
    13: ("Vector databases", 61), 14: ("AI backend and APIs", 62), 15: ("MLOps and LLMOps", 63),
    16: ("AI infrastructure", 64), 17: ("AI security", 65), 18: ("Real-world projects", 66),
}
proofs = {1: "gradient descent notebook", 2: "tested CLI repo", 3: "end-to-end notebook"}   # edit as you go

def next_stage():
    for n in STAGES:
        if n not in proofs:
            name, module = STAGES[n]
            return f"Stage {n}: {name} (module {module})"
    return "all stages have a proof: ship a project"

print(next_stage())
for n, p in proofs.items():
    print(f"  done {n}: {STAGES[n][0]} -> {p}")
```

### Map one feature to the stages it touches
Before building, list which stages a feature needs. It shows where the risk and the learning are.
```python
FEATURE = "Support assistant that answers from company documents"
TOUCHES = {
    4: "load and clean the documents",
    7: "split text and compute embeddings",
    10: "retrieve the best chunks and ground the answer",
    13: "store and search the vectors",
    14: "serve it behind an API with authentication",
    15: "evaluate answers and trace each request",
    16: "package it in a container",
    17: "test for prompt injection and leaks",
}
print(FEATURE)
for stage in sorted(TOUCHES):
    print(f"  stage {stage:>2}: {TOUCHES[stage]}")
print(len(TOUCHES), "stages in one feature")
```

## Try it
### Lab 1: Write your own map
Goal: connect the stages to something you care about.
1. Pick a product idea you would like to build.
2. Use the second example as a template and list which stages it needs and why.
3. Mark the two stages you know least.

**Verify:** each line says what you would build at that stage, not just a topic name.

### Lab 2: Plan the first four stages
Goal: a realistic schedule.
1. Open modules 50 to 53 and read the time estimate on each.
2. Fit them into your weekly routine and write dates for each proof (a notebook, a tested repo, an end-to-end notebook, an idempotent pipeline).

**Verify:** every stage has a date and a proof you could show someone.

### Lab 3: Choose a capstone early
Goal: aim the whole path at one project.
1. Read the five projects in module 66.
2. Pick one and write the stages it needs.
3. Note which later modules (15 to 17) you will practise alongside it instead of after it.

**Verify:** your capstone plan has evaluation, tests and a security check in it from the start.

## Common mistakes
- **Starting at the chatbot** — you cannot debug it → learn data, retrieval and evaluation first.
- **Finishing every stage before building anything** — motivation fades → build a small project at each stage.
- **Leaving operations and security to the end** — they are hardest to add late → practise stages 15 to 17 alongside 10 to 14.
- **Collecting certificates instead of proofs** — nobody can see the skill → publish repositories with a README and a failure note.
- **Treating the stages as a strict ladder** — you will get stuck → learn the intuition, code it, return for depth.
- **Copying a roadmap without a goal** — no direction → choose the project the roadmap serves.

## Security notes
- **Security is a stage, not a footer** — stage 17 (module 65) covers AI-specific risks, and the DevSecOps modules cover everything underneath (secrets in module 33, supply chain in module 34, containers in module 9, LLM security in module 41).
- **Never publish live keys in your project repositories** — scan before every push.
- **Only test systems you own** — practise prompt-injection and red-team exercises on your own apps.
- **Keep sample data free of personal information** — use synthetic or public data for portfolio projects.
- **Respect licences** — check model, dataset and library licences before publishing.

## Interview questions
**Q:** How would you describe the work of an AI engineer?
**A:** Turning models into products that run, stay up and stay safe: preparing data, calling or fine-tuning models, grounding them with retrieval, giving them tools, serving them, measuring and monitoring them and defending them.

**Q:** Why do operations and security belong beside the model stages?
**A:** Evaluation, tracing, access control and injection testing are much harder to add after the design is fixed. Practising them with the first project keeps them normal.

**Q:** Where do you start if you know software but not machine learning?
**A:** The maths intuition and data stages (1 and 4), then classic machine learning (5) so you can see what a model is doing, before moving to language models.

**Q:** What links stages 10, 13 and 14?
**A:** A RAG system retrieves from a vector store and is served through a backend API. Retrieval quality, storage and serving each need their own measurements.

**Q:** What makes a good portfolio project?
**A:** A working demo, a README with a diagram and run steps, an evaluation, a test for failure and a short note on what went wrong and how it was fixed.

**Q:** Describe the path from raw data to a shipped AI feature.
**A:** Frame the problem and a metric, collect and validate data, build a baseline, train or choose a model, evaluate on held-out data, wrap it in an API, deploy with monitoring and keep a rollback. Each stage has its own failure modes, which is why the stages are separate.

**Q:** Why start with a baseline?
**A:** A simple baseline sets the bar a complex model must beat and often turns out to be good enough. It also exposes data problems early and gives a fair comparison.

**Q:** What is the difference between an ML model and an LLM application?
**A:** A classic model is trained for one narrow task on your data. An LLM application mostly uses a pretrained general model through prompts, retrieval and tools, so the engineering work is in context, evaluation and safety rather than training.

**Q:** When would you not use AI for a problem?
**A:** When a simple rule, query or formula solves it reliably, when errors are too costly to tolerate without strong checks, or when there is no data or way to measure success.

**Q:** What does an AI engineer own that a data scientist may not?
**A:** The path to production: APIs, latency, cost, deployment, monitoring, security and keeping the system working as data and models change.

**Q:** How do you keep up with fast-moving tools?
**A:** I learn the stable ideas underneath (data, evaluation, retrieval, serving, security), treat tools as replaceable, and check claims by running small tests on my own data.

## Quiz
### How many stages does the path have?
- [ ] 12
- [x] 18
- [ ] 24
- [ ] 6
> The path runs from math foundations to real-world projects.

### Which module covers machine learning?
- [ ] 52
- [x] 54
- [ ] 59
- [ ] 63
> Module 54 is stage 5.

### Where is RAG covered in depth?
- [ ] Module 50
- [ ] Module 56
- [x] Module 59
- [ ] Module 66
> Stage 10 has its own module.

### Why practise MLOps and security alongside RAG and agents?
- [ ] They are easy
- [x] They are hard to add after a design is fixed
- [ ] They replace the models
- [ ] They are optional
> Evaluation, tracing and injection tests shape the design.

### Which stage and module cover AI security?
- [ ] Stage 8, module 57
- [ ] Stage 12, module 61
- [x] Stage 17, module 65
- [ ] Stage 2, module 51
> It builds on the DevSecOps modules.

### What is the best way to prove a stage?
- [ ] Watch the videos
- [x] Build something small you can show, with a README
- [ ] Collect certificates
- [ ] Memorise the terms
> Proof beats certificates.

### Which stages share one module because they overlap?
- [ ] 1 and 2
- [x] 12 and 13 (frameworks and vector databases)
- [ ] 5 and 6
- [ ] 16 and 18
> Module 61 covers both.

### What should you do before building a chatbot?
- [ ] Skip evaluation
- [x] Learn data, retrieval and how to measure answers
- [ ] Buy a GPU
- [ ] Add more prompts
> You cannot fix what you cannot measure.

## Cheat sheet
| Stage | Topic | Module |
|---|---|---|
| 1 | Math foundations | 50 |
| 2 | Programming basics | 51 |
| 3 | Python for AI | 52 |
| 4 | Data engineering | 53 |
| 5 | Machine learning | 54 |
| 6 | Deep learning | 55 |
| 7 | NLP essentials | 56 |
| 8 | Large language models | 57 |
| 9 | Generative AI | 58 |
| 10 | RAG systems | 59 |
| 11 | AI agents | 60 |
| 12 and 13 | Frameworks and vector databases | 61 |
| 14 | AI backend and APIs | 62 |
| 15 | MLOps and LLMOps | 63 |
| 16 | AI infrastructure | 64 |
| 17 | AI security | 65 |
| 18 | Real-world projects | 66 |

## Go deeper
- The stage modules 50 to 66 in this course hold the full lessons, code, labs and quizzes.
- DevOps and DevSecOps foundations: modules 3 (Linux), 6 (Git), 7 (Docker), 9 (CI/CD), 30 (Secrets), 36 (LLM security) and 37 (AI-native DevSecOps).
- The structure follows a public 18-part graphic by @_sumitjha_; the explanations and code are written for this course.
