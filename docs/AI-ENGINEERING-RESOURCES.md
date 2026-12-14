# Free resources to learn AI engineering

Twelve topics, a link for each resource, and one thing to build alongside it. Pick a topic, build the project, then move on. Some platforms charge for certificates; the learning material is free.

Link status: most pages were opened and confirmed to load. Links marked (as listed) came from the original list and were not opened: karpathy.ai (the fetch tool could not read it), and the general homepages. Two paths were shortened in the original list; the full addresses here are my best match and are worth a quick click: Hamel Husain's evals notes (here: his evals FAQ and evals post) and the Microsoft repo (here: Generative AI for Beginners, which may not be the security repo the list meant).

## 1. LLM fundamentals and transformers

Covered in this course: Large Language Models (stage 8).

- [3Blue1Brown neural networks playlist](https://www.youtube.com/playlist?list=PLZHQObOWTQDNU6R1_67000Dx_ZCJB-3pi)
- [Andrej Karpathy, Zero to Hero](https://karpathy.ai/zero-to-hero.html)
- [Hugging Face NLP course](https://huggingface.co/learn/nlp-course)
- [Stanford CS324, Large Language Models](https://stanford-cs324.github.io/winter2022/)

Build alongside: Write a tiny character-level GPT while you watch Zero to Hero.

## 2. Embeddings and vector databases

Covered in this course: Vector Databases (stage 13).

- [DeepLearning.AI, Vector Databases: from Embeddings to Applications](https://www.deeplearning.ai/short-courses/vector-databases-embeddings-applications/)
- [Cohere LLM University](https://cohere.com/llmu)
- [Zebron](https://zebron.org)

Build alongside: Embed 200 of your own notes and search them by meaning.

## 3. RAG and advanced retrieval

Covered in this course: RAG Systems (stage 10).

- [DeepLearning.AI, Advanced Retrieval for AI with Chroma](https://www.deeplearning.ai/short-courses/advanced-retrieval-for-ai/)
- [Hamel Husain's blog](https://hamel.dev)
- [Zebron](https://zebron.org)

Build alongside: A question-answering bot over one real document set, with a small test set.

## 4. Context engineering and management

Covered in this course: AI Agents (stage 11) and Agent Evaluation (stage 19).

- [Anthropic, Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [LangChain Academy](https://academy.langchain.com)
- [Machine Learning Mastery](https://machinelearningmastery.com)

Build alongside: Give an agent notes outside its context window and measure the difference.

## 5. AI agents and multi-agent systems

Covered in this course: AI Agents (stage 11).

- [Hugging Face Agents course](https://huggingface.co/agents-course)
- [Analytics Vidhya](https://www.analyticsvidhya.com)
- [CrewAI docs](https://docs.crewai.com)

Build alongside: An agent with two tools and a step limit, then a second agent that reviews it.

## 6. MCP and tool calling

Covered in this course: AI Frameworks (stage 12).

- [Hugging Face MCP course](https://huggingface.co/learn/mcp-course)
- [DeepLearning.AI, MCP: Build Rich-Context AI Apps with Anthropic](https://www.deeplearning.ai/short-courses/mcp-build-rich-context-ai-apps-with-anthropic/)
- [Great Learning Academy](https://www.mygreatlearning.com/academy)

Build alongside: An MCP server that exposes one of your own scripts as a tool.

## 7. LLM evals and observability

Covered in this course: Agent Evaluation (stage 19).

- [Hamel Husain, AI Evals FAQ](https://hamel.dev/blog/posts/evals-faq/)
- [Hamel Husain, Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/)
- [LangChain Academy](https://academy.langchain.com)
- [Inspect AI](https://inspect.aisi.org.uk)

Build alongside: A 50-case golden set and a regression gate for something you built.

## 8. Fine-tuning, LoRA and PEFT

Covered in this course: Large Language Models (stage 8) and MLOps (stage 15).

- [Maxime Labonne, LLM course](https://github.com/mlabonne/llm-course)
- [IBM Cognitive Class](https://cognitiveclass.ai)
- [Unsloth docs](https://docs.unsloth.ai)
- [Hugging Face PEFT](https://huggingface.co/docs/peft/index)

Build alongside: Fine-tune a small model with LoRA on a narrow task and compare it with the base model.

## 9. Inference engineering and model serving

Covered in this course: AI Infrastructure (stage 16).

- [Modular LLM Inference Handbook](https://github.com/modular/llm-inference-handbook)
- [Stanford CS336 lectures](https://cs336.stanford.edu/lectures/)
- [MIT EfficientML](https://efficientml.ai)
- [vLLM docs](https://docs.vllm.ai)
- [Mini-SGLang](https://github.com/sgl-project/mini-sglang)
- [GPU MODE](https://github.com/gpu-mode)

Build alongside: Serve a small model with vLLM and measure latency under load.

## 10. AI security and prompt injection

Covered in this course: AI Security (stage 17).

- [OWASP Top 10 for LLM applications](https://genai.owasp.org/llm-top-10/)
- [Gandalf challenge by Lakera](https://gandalf.lakera.ai)
- [Microsoft, Generative AI for Beginners](https://github.com/microsoft/generative-ai-for-beginners)

Build alongside: Attack your own agent in a sandbox, then add a defence and re-measure.

## 11. Agent orchestration and workflows

Covered in this course: AI Frameworks (stage 12).

- [LangGraph and LangChain Academy](https://academy.langchain.com)
- [Deep Agents overview](https://docs.langchain.com/oss/python/deepagents/overview)
- [n8n docs](https://docs.n8n.io)
- [n8n learning](https://n8n.io/learn/)

Build alongside: A workflow with a human approval step and a retry path.

## 12. Production AI, deployment and scaling

Covered in this course: MLOps and LLMOps (stage 15), AI Backend (stage 14).

- [Made With ML](https://madewithml.com)
- [Full Stack LLM Bootcamp](https://fullstackdeeplearning.com/llm-bootcamp/)
- [NVIDIA AIPerf](https://github.com/NVIDIA/aiperf)
- [Modal LLM Engineer's Almanac](https://modal.com/llm-almanac)

Build alongside: Deploy one of your builds behind an API with logging, a budget and a load test.
