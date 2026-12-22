---
id: ai-engineering-path
title: "AI Engineering Roadmap: From Math to Shipped Projects"
group: AI Engineering
order: 49
level: beginner → advanced
time: 60h
summary: An 18-stage roadmap for becoming an AI engineer, from the maths and Python underneath every model, through machine learning, deep learning, LLMs, RAG and agents, to serving, operating, securing and shipping AI products. Each stage has the key ideas, one thing to build and a pointer to the matching DevOps and DevSecOps modules.
clear: true
---
## Overview
AI engineering is the work of turning models into products that run, stay up and stay safe. A model on its own is a file of numbers. An AI engineer gets data into it, calls it from code, wraps it in an API, watches it in production and defends it against misuse. Much of that is ordinary engineering, which is why this path sits next to the DevOps modules.

The path has **18 stages**. Early stages are foundations (maths, programming, Python libraries, data). Middle stages are the models (classic machine learning, deep learning, language models, generative AI). Later stages are the product and the operations around it (RAG, agents, frameworks, vector databases, backends, MLOps, infrastructure, security). The last stage is proof: real projects that you publish. This course adds a nineteenth stage after the projects, Agent Evaluation Engineering, as its own module.

Each stage has the same shape: **the idea** in one sentence, **use it** (what to build), then the topics to learn. You do not need to master a stage before starting the next. Learn the intuition first, then code it, then come back for depth. The structure follows a public 18-part roadmap graphic by @_sumitjha_; the explanations, code and exercises here are written for this course.

**You will be able to:**
- See the 18 stages of the AI engineering path and how they connect.
- Know what each stage teaches and what you build.
- Plan your learning order.
- Use the free learning map as a build-first checklist.

**Before you start:** You know basic computing and Python ([Intro](#intro), [Scripting](#scripting)).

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

**Full lesson:** [Math Foundations for AI](#ai-math).

<!-- simple: Models are numbers and arithmetic underneath, so start with math. -->
<!-- deep: Vectors, derivatives, probability and statistics. -->

### Stage 2: Programming basics
Python, SQL and Git cover most daily AI work, so these are the core engineering skills to have before touching models.

Use it: build small projects, not just tutorials. A command-line tool that reads a file, queries a database and commits its history teaches more than ten videos.

- **Python:** the main AI language: functions, classes and type hints.
- **SQL:** joins, aggregations and queries on relational data.
- **Data structures and algorithms:** arrays, trees, graphs, Big-O and efficiency.
- **Object-oriented programming:** classes and clean, reusable design.
- **Git and GitHub:** branches, pull requests and collaboration ([Git & GitHub](#git)).
- **Linux and the command line:** shell, files, processes and servers ([Linux](#linux)).

**Full lesson:** [Programming Basics for AI](#ai-programming).

<!-- simple: Python, SQL and Git cover most daily AI work. -->
<!-- deep: Core programming, data structures and version control. -->

### Stage 3: Python for AI
A handful of libraries do the daily work of loading, shaping, plotting and modelling data. Together they let you analyse a dataset in one notebook.

Use it: take one real dataset (your own expenses, a public CSV) and go from raw file to chart to simple model, end to end.

- **NumPy:** fast n-dimensional arrays and vector maths.
- **Pandas:** DataFrames to load, clean and join data.
- **Matplotlib:** plot data and model results.
- **Scikit-learn:** classic machine learning models, pipelines and metrics.
- **Jupyter Notebook:** run experiments with code and notes together.
- **Python APIs:** call web APIs with `requests` or an HTTP client.

**Full lesson:** [Python for AI](#python-for-ai).

<!-- simple: A few libraries do most of the daily work. -->
<!-- deep: NumPy, pandas, matplotlib and scikit-learn. -->

### Stage 4: Data engineering
Models are only as good as the data behind them, so build the pipeline first. Data quality caps model quality.

Use it: build one ETL pipeline end to end: pull data, clean it, load it somewhere queryable and run it on a schedule.

- **Data collection:** pull from APIs, scraping (where allowed), databases and logs.
- **Data cleaning:** fix missing values, duplicates and outliers.
- **Data preprocessing:** scale, encode and split into train and test sets without leaking test data into training.
- **ETL and ELT pipelines:** extract, transform and load on a schedule; ELT loads first and transforms inside the warehouse.
- **Data warehousing:** central analytics storage such as BigQuery or Snowflake.
- **Feature engineering:** build inputs that make patterns easier to learn.

**Full lesson:** [Data Engineering for AI](#ai-data-engineering).

<!-- simple: Models are only as good as their data. -->
<!-- deep: Collect, clean, store and serve data reliably. -->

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

**Full lesson:** [Machine Learning](#machine-learning).

<!-- simple: Learn patterns from examples, starting simple. -->
<!-- deep: Regression, classification, trees and evaluation. -->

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

**Full lesson:** [Deep Learning](#deep-learning).

<!-- simple: Stack simple layers to learn complex patterns. -->
<!-- deep: Neural networks, training and architectures. -->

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

**Full lesson:** [NLP Essentials](#nlp-essentials).

<!-- simple: Text becomes tokens and then vectors. -->
<!-- deep: Tokenisation, embeddings and sequence models. -->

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

**Full lesson:** [Large Language Models](#large-language-models).

<!-- simple: LLMs predict the next token at huge scale. -->
<!-- deep: Transformers, pretraining, prompting and fine-tuning. -->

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

**Full lesson:** [Generative AI](#generative-ai).

<!-- simple: Generative models create text, images and more. -->
<!-- deep: Diffusion, multimodal models and safe use. -->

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

**Full lesson:** [RAG Systems](#rag-systems).

<!-- simple: RAG looks up your documents before answering. -->
<!-- deep: Chunking, embeddings, retrieval and evaluation. -->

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

**Full lesson:** [AI Agents](#ai-agents).

<!-- simple: An agent is an LLM with tools and a loop. -->
<!-- deep: Planning, tool calling, memory and guardrails. -->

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

**Full lesson:** [AI Frameworks and Vector Databases](#ai-frameworks-vector-databases) (merged with stage 13).

<!-- simple: Frameworks handle plumbing. -->
<!-- deep: LangChain, LlamaIndex and when not to use them. -->

### Stage 13: Vector databases
Vector databases search by meaning instead of exact keywords, using stored embeddings. Similar meaning means nearby vectors.

Use it: already on PostgreSQL? Start with pgvector. Move to a dedicated engine only when scale, filtering or latency needs show it.

- **Pinecone:** fully managed and easy to scale.
- **Weaviate:** open source with built-in hybrid search.
- **Milvus:** built for very large vector collections.
- **Chroma:** lightweight and great for prototypes.
- **Qdrant:** a fast Rust engine with rich filtering.
- **PostgreSQL with pgvector:** vectors inside your existing Postgres.

**Full lesson:** [AI Frameworks and Vector Databases](#ai-frameworks-vector-databases) (merged with stage 12).

<!-- simple: Vector databases search by meaning. -->
<!-- deep: Indexes, similarity search and filtering. -->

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

**Full lesson:** [AI Backend and APIs](#ai-backend-apis).

<!-- simple: A backend turns a model into a product. -->
<!-- deep: APIs, queues, auth and streaming. -->

### Stage 15: MLOps and LLMOps
Production is where models drift and fail, so ship them, watch them and improve them continuously. This is DevOps applied to models and data.

Use it: log every run with MLflow from day one, so any result can be reproduced and compared.

- **Experiment tracking:** log parameters, metrics and results per run.
- **Model versioning:** track models and datasets over time.
- **MLflow:** open-source tracking and model registry.
- **DVC:** Git-like versioning for data and pipelines.
- **Model monitoring:** catch drift, latency spikes and failures.
- **CI/CD pipelines:** automate test, build and deploy ([CI/CD & GitHub Actions](#cicd) and [Release Strategies & GitOps](#releases-gitops)).
- **Model evaluation:** regression tests and LLM evals.
- **Observability:** traces, logs and cost for LLM apps ([Observability](#observability) and [Monitoring Deep Dive](#monitoring-deep)).

**Full lesson:** [MLOps and LLMOps](#mlops-llmops).

<!-- simple: Production is where models drift and fail. -->
<!-- deep: CI/CD for models, monitoring and evaluation. -->

### Stage 16: AI infrastructure
Package, orchestrate and scale models on GPUs and the cloud. Containers plus GPUs plus cloud is the pattern.

Use it: learn Docker first, then one cloud. Most of this stage is what the earlier DevOps modules already teach, applied to heavier workloads.

- **Docker:** package apps into reproducible containers ([Docker & Compose](#docker) and [Containers from Scratch](#containers-scratch)).
- **Kubernetes:** orchestrate and autoscale containers ([Kubernetes](#kubernetes) and [Kubernetes by Hand](#k8s-by-hand)).
- **Cloud computing:** rent compute, storage and managed services ([AWS for DevOps](#aws) and [Azure, GCP & Serverless](#cloud-other)).
- **GPU infrastructure:** pick, schedule and share GPUs.
- **Model serving:** low-latency inference endpoints.
- **Distributed training:** split training across many GPUs.
- **Ray:** scale Python and ML workloads.
- **AWS, Azure and GCP:** the big clouds and their AI services.

**Full lesson:** [AI Infrastructure](#ai-infrastructure).

<!-- simple: Package, orchestrate and scale models. -->
<!-- deep: Containers, Kubernetes, GPUs and cloud. -->

### Stage 17: AI security
AI apps add new attack surfaces, so defend them from the start. Treat model input as untrusted, because the model cannot reliably tell data from instructions.

Use it: red team your own app before users do, and keep the tests in CI (see [LLM & AI Application Security](#llm-security) and [AI-Native DevSecOps](#ai-native-devsecops)).

- **Prompt injection defence:** stop inputs that hijack instructions.
- **Data privacy:** protect personal data, secrets and user data.
- **Model security:** guard weights, APIs and the supply chain.
- **AI red teaming:** attack your own system to find gaps.
- **Guardrails:** filter inputs and outputs with rules.
- **Responsible AI:** fairness, bias and transparency.
- **AI governance:** policies, audits and regulations.

**Full lesson:** [AI Security](#ai-security).

<!-- simple: AI apps add new attack surfaces. -->
<!-- deep: Prompt injection, data leakage and model supply chain. -->

### Stage 18: Real-world projects
Projects turn knowledge into proof that you can build and ship. Proof beats certificates.

Use it: ship publicly and share on GitHub, with a README, a diagram, a way to run it and a note about what went wrong.

- **AI chatbot:** a chat interface with memory and streaming.
- **RAG knowledge assistant:** questions and answers over your own documents, with sources.
- **AI coding assistant:** explain, generate and review code.
- **Recommendation engine:** suggest items using embeddings.
- **AI research agent:** search, read and summarise the web.

**Full lesson:** [Real-World AI Projects](#real-world-projects).

<!-- simple: Projects are proof that you can build and ship. -->
<!-- deep: Portfolio projects with write-ups and demos. -->

### Free learning map: twelve topics, a link each, a build each
Courses and notes pile up in bookmarks and never get used. This map pairs each topic with free resources and one thing to build while you study, so every topic leaves something behind: a repo, a test set, a deployed endpoint.

Work one row at a time. Read or watch until you can explain the idea, then build the project in the last column before you start the next row. The table links each row to the module here that covers the same ground.

<!-- flow: Pick one topic:eye|Study it with the free links:doc|Build the matching project:gear|Move to the next row:check -->
<!-- say: One topic at a time beats twelve open tabs. | Every topic ends with something you built. | Only then do you move on. -->
<!-- ex: 0 -->
<!-- q: Before starting the next row of the learning map, you should finish the ___ | step = '___'  # the last column of the row | build | A topic is done when it leaves a built project behind. -->

| Topic | Where it lives in this course | Free resources | Build alongside |
|---|---|---|---|
| 1. LLM fundamentals and transformers | Large Language Models (stage 8) | [3Blue1Brown neural networks playlist](https://www.youtube.com/playlist?list=PLZHQObOWTQDNU6R1_67000Dx_ZCJB-3pi)<br>[Andrej Karpathy, Zero to Hero](https://karpathy.ai/zero-to-hero.html)<br>[Hugging Face NLP course](https://huggingface.co/learn/nlp-course)<br>[Stanford CS324, Large Language Models](https://stanford-cs324.github.io/winter2022/) | Write a tiny character-level GPT while you watch Zero to Hero |
| 2. Embeddings and vector databases | Vector Databases (stage 13) | [DeepLearning.AI, Vector Databases: from Embeddings to Applications](https://www.deeplearning.ai/short-courses/vector-databases-embeddings-applications/)<br>[Cohere LLM University](https://cohere.com/llmu)<br>[Zebron](https://zebron.org) | Embed 200 of your own notes and search them by meaning |
| 3. RAG and advanced retrieval | RAG Systems (stage 10) | [DeepLearning.AI, Advanced Retrieval for AI with Chroma](https://www.deeplearning.ai/short-courses/advanced-retrieval-for-ai/)<br>[Hamel Husain's blog](https://hamel.dev)<br>[Zebron](https://zebron.org) | A question-answering bot over one real document set, with a small test set |
| 4. Context engineering and management | AI Agents (stage 11) and Agent Evaluation (stage 19) | [Anthropic, Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)<br>[LangChain Academy](https://academy.langchain.com)<br>[Machine Learning Mastery](https://machinelearningmastery.com) | Give an agent notes outside its context window and measure the difference |
| 5. AI agents and multi-agent systems | AI Agents (stage 11) | [Hugging Face Agents course](https://huggingface.co/agents-course)<br>[Analytics Vidhya](https://www.analyticsvidhya.com)<br>[CrewAI docs](https://docs.crewai.com) | An agent with two tools and a step limit, then a second agent that reviews it |
| 6. MCP and tool calling | AI Frameworks (stage 12) | [Hugging Face MCP course](https://huggingface.co/learn/mcp-course)<br>[DeepLearning.AI, MCP: Build Rich-Context AI Apps with Anthropic](https://www.deeplearning.ai/short-courses/mcp-build-rich-context-ai-apps-with-anthropic/)<br>[Great Learning Academy](https://www.mygreatlearning.com/academy) | An MCP server that exposes one of your own scripts as a tool |
| 7. LLM evals and observability | Agent Evaluation (stage 19) | [Hamel Husain, AI Evals FAQ](https://hamel.dev/blog/posts/evals-faq/)<br>[Hamel Husain, Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/)<br>[LangChain Academy](https://academy.langchain.com)<br>[Inspect AI](https://inspect.aisi.org.uk) | A 50-case golden set and a regression gate for something you built |
| 8. Fine-tuning, LoRA and PEFT | Large Language Models (stage 8) and MLOps (stage 15) | [Maxime Labonne, LLM course](https://github.com/mlabonne/llm-course)<br>[IBM Cognitive Class](https://cognitiveclass.ai)<br>[Unsloth docs](https://docs.unsloth.ai)<br>[Hugging Face PEFT](https://huggingface.co/docs/peft/index) | Fine-tune a small model with LoRA on a narrow task and compare it with the base model |
| 9. Inference engineering and model serving | AI Infrastructure (stage 16) | [Modular LLM Inference Handbook](https://github.com/modular/llm-inference-handbook)<br>[Stanford CS336 lectures](https://cs336.stanford.edu/lectures/)<br>[MIT EfficientML](https://efficientml.ai)<br>[vLLM docs](https://docs.vllm.ai)<br>[Mini-SGLang](https://github.com/sgl-project/mini-sglang)<br>[GPU MODE](https://github.com/gpu-mode) | Serve a small model with vLLM and measure latency under load |
| 10. AI security and prompt injection | AI Security (stage 17) | [OWASP Top 10 for LLM applications](https://genai.owasp.org/llm-top-10/)<br>[Gandalf challenge by Lakera](https://gandalf.lakera.ai)<br>[Microsoft, Generative AI for Beginners](https://github.com/microsoft/generative-ai-for-beginners) | Attack your own agent in a sandbox, then add a defence and re-measure |
| 11. Agent orchestration and workflows | AI Frameworks (stage 12) | [LangGraph and LangChain Academy](https://academy.langchain.com)<br>[Deep Agents overview](https://docs.langchain.com/oss/python/deepagents/overview)<br>[n8n docs](https://docs.n8n.io)<br>[n8n learning](https://n8n.io/learn/) | A workflow with a human approval step and a retry path |
| 12. Production AI, deployment and scaling | MLOps and LLMOps (stage 15), AI Backend (stage 14) | [Made With ML](https://madewithml.com)<br>[Full Stack LLM Bootcamp](https://fullstackdeeplearning.com/llm-bootcamp/)<br>[NVIDIA AIPerf](https://github.com/NVIDIA/aiperf)<br>[Modal LLM Engineer's Almanac](https://modal.com/llm-almanac) | Deploy one of your builds behind an API with logging, a budget and a load test |

Some platforms charge for certificates or extra features. The learning material linked here is free. A full copy of this map is in `docs/AI-ENGINEERING-RESOURCES.md` in the repository.

<!-- simple: Courses pile up. Pick twelve topics, one link and one build each. -->
<!-- deep: A map from topic to resource to a small project. -->

### Ten GitHub repositories to star, by purpose: learn, build, fine-tune and serve
A practical way to start in AI engineering is to follow a short list of well-known open-source projects, in the order you will need them. This list comes from a LinkedIn post by Ashwini G. (a senior ML engineer), reproduced here as names and purposes only. Check each repository's current licence, activity and docs before you rely on it, because stars and maintenance change.

**Learn.** `microsoft/generative-ai-for-beginners` is a structured course on generative AI. `mlabonne/llm-course` is a roadmap with notebooks across the LLM field. `rasbt/LLMs-from-scratch` is a code-along that builds a language model step by step, which is the best way to see how the parts fit. **Build.** `Shubhamsaboo/awesome-llm-apps` is a collection of example LLM applications to read and adapt. `huggingface/transformers` is the standard library for pretrained models. `langchain-ai/langchain` is a framework for chaining models, tools and retrieval. `modelcontextprotocol/servers` is a set of reference servers for the Model Context Protocol (MCP), the standard way to give a model tools. **Fine-tune and serve.** `unslothai/unsloth` makes fine-tuning faster and lighter on memory. `ollama/ollama` runs open models locally with one command. `vllm-project/vllm` is a high-throughput inference server for production serving.

Use the list as a map onto this hub: the learn repos support the math, ML and LLM modules; the build repos support the RAG, agents and frameworks modules; and the fine-tune and serve repos support the LLM fine-tuning, AI infrastructure and MLOps modules. Do not star everything and read nothing: pick one repo per stage, run its example, and write down what you changed.

- **Learn:** generative-ai-for-beginners, llm-course, LLMs-from-scratch.
- **Build:** awesome-llm-apps, transformers, langchain, MCP servers.
- **Fine-tune and serve:** unsloth, ollama, vllm.
- **Habit:** one repo per stage, run it, change it, note what broke.

<!-- say: Follow ten repositories in the order you need them. | Learn first, then build, then fine-tune and serve. | Check licence and activity before relying on one. | Run one example per stage instead of collecting stars. -->

<!-- simple: Ten open-source projects to learn, build and serve, in that order. -->
<!-- deep: A short, staged repo list maps onto the hub's math, RAG, agent and serving modules; verify licence and activity before depending on any. -->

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

**Predict first.** What is the goal of this example: Track your stages and pick the next one? <details><summary>Check your prediction</summary>A tiny tracker that keeps the path honest. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>1: (&quot;Math foundations&quot;, 50), 2: (&quot;Programming basics&quot;, 51), 3: (&quot;Py...</code>
2. Read: <code>4: (&quot;Data engineering&quot;, 53), 5: (&quot;Machine learning&quot;, 54), 6: (&quot;Deep...</code>
3. Read: <code>7: (&quot;NLP essentials&quot;, 56), 8: (&quot;Large language models&quot;, 57), 9: (&quot;G...</code>
4. Read: <code>10: (&quot;RAG systems&quot;, 59), 11: (&quot;AI agents&quot;, 60), 12: (&quot;AI frameworks...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
name, ___ = STAGES[n]
```
<details><summary>Check the blanks</summary><code>module</code></details>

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

**Predict first.** What is the goal of this example: Map one feature to the stages it touches? <details><summary>Check your prediction</summary>Before building, list which stages a feature needs. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>FEATURE = &quot;Support assistant that answers from company documents&quot;</code>
2. Read: <code>4: &quot;load and clean the documents&quot;,</code>
3. Read: <code>7: &quot;split text and compute embeddings&quot;,</code>
4. Read: <code>10: &quot;retrieve the best chunks and ground the answer&quot;,</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
print(___)
```
<details><summary>Check the blanks</summary><code>FEATURE</code></details>

## Try it
### Lab 1: Write your own map
Goal: connect the stages to something you care about.
1. Pick a product idea you would like to build.
2. Use the second example as a template and list which stages it needs and why.
3. Mark the two stages you know least.

**Verify:** each line says what you would build at that stage, not just a topic name.

### Lab 2: Plan the first four stages
Goal: a realistic schedule.
1. Open [Math Foundations for AI](#ai-math) to [Data Engineering for AI](#ai-data-engineering) and read the time estimate on each.
2. Fit them into your weekly routine and write dates for each proof (a notebook, a tested repo, an end-to-end notebook, an idempotent pipeline).

**Verify:** every stage has a date and a proof you could show someone.

### Lab 3: Choose a capstone early
Goal: aim the whole path at one project.
1. Read the five projects in [Real-World AI Projects](#real-world-projects).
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
- **Security is a stage, not a footer** — stage 17 ([AI Security](#ai-security)) covers AI-specific risks, and the DevSecOps modules cover everything underneath (secrets in [Secrets Management](#secrets-mgmt), supply chain in [Software Supply Chain Security](#supply-chain), containers in [Container Security](#container-security), LLM security in [LLM & AI Application Security](#llm-security)).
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
> Machine Learning is stage 5.

### Where is RAG covered in depth?
- [ ] Math Foundations for AI
- [ ] NLP Essentials
- [x] RAG Systems
- [ ] Real-World AI Projects
> Stage 10 has its own module.

### Why practise MLOps and security alongside RAG and agents?
- [ ] They are easy
- [x] They are hard to add after a design is fixed
- [ ] They replace the models
- [ ] They are optional
> Evaluation, tracing and injection tests shape the design.

### Which stage and module cover AI security?
- [ ] Stage 8, Large Language Models
- [ ] Stage 12, AI Frameworks and Vector Databases
- [x] Stage 17, AI Security
- [ ] Stage 2, Programming Basics for AI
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
> AI Frameworks and Vector Databases covers both.

### What should you do before building a chatbot?
- [ ] Skip evaluation
- [x] Learn data, retrieval and how to measure answers
- [ ] Buy a GPU
- [ ] Add more prompts
> You cannot fix what you cannot measure.

### Recall (Intro): what is the first thing to learn in the path?
- [x] Foundations
- [ ] Deployment
- [ ] Fine-tuning
- [ ] Billing
> Start with foundations.

### Recall (AI for DevOps): what does an embedding do?
- [ ] Encrypts a file
- [x] Turns text into numbers
- [ ] Deletes logs
- [ ] Renames a branch
> Embeddings capture meaning.

### Recall (Scripting): what makes a script reusable?
- [x] Arguments and clear output
- [ ] Long comments only
- [ ] No functions
- [ ] Hard-coded paths
> Parameters help reuse.

### Which listed repository runs open models locally with one command?
- [ ] rasbt/LLMs-from-scratch
- [x] ollama/ollama
- [ ] vllm-project/vllm
- [ ] langchain-ai/langchain
> Ollama is the local runtime; vLLM is for high-throughput serving.

### What should you do before depending on a repository from a list like this?
- [ ] Nothing, stars prove quality
- [x] Check its licence, activity and docs
- [ ] Fork it immediately
- [ ] Delete the examples
> Popularity changes; verify first.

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
- The stage [Math Foundations for AI](#ai-math) to [Real-World AI Projects](#real-world-projects) in this course hold the full lessons, code, labs and quizzes.
- DevOps and DevSecOps foundations: [Linux](#linux), [Git & GitHub](#git), [Docker](#docker), [CI/CD](#cicd), [Secrets Management](#secrets-mgmt), [LLM Security](#llm-security) and [AI-Native DevSecOps](#ai-native-devsecops).
- The structure follows a public 18-part graphic by @_sumitjha_; the explanations and code are written for this course.
