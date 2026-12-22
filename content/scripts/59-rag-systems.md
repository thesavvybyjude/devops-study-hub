---
module: rag-systems
title: AI Stage 10: RAG Systems (Chunking, Hybrid Search, ANN Indexes, Reranking, Evaluation)
length: 85
hook_style: problem-first
character: Halima
---

**Topic tag:** MODULE 59 / RAG-SYSTEMS

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | The user asks a question. | THE RAG PIPELINE AND W | The Question node lights up | diagram: The RAG pipeline and when to use it | 5 |
| 2 | Parse each file and keep its structure. | INGESTION AND CHUNKING | The Parse documents node lights up | diagram: Ingestion and chunking | 5 |
| 3 | Each chunk is turned into a vector once. | EMBEDDINGS, SIMILARITY | The Chunk text node lights up | diagram: Embeddings, similarity and what can go wrong | 5 |
| 4 | Vectors are organised into clusters or a graph. | APPROXIMATE NEAREST-NE | The All vectors node lights up | diagram: Approximate nearest-neighbour indexes | 5 |
| 5 | Run keyword search and vector search side by side. | HYBRID SEARCH AND RANK | The Question node lights up | diagram: Hybrid search and rank fusion | 5 |
| 6 | Hybrid search returns many candidates quickly. | RERANKING AND QUERY TR | The Top 50 candidates node lights up | diagram: Reranking and query transformation | 5 |
| 7 | Wrap the best chunks in tags with ids. | GROUNDED GENERATION WI | The Ranked chunks node lights up | diagram: Grounded generation with citations | 5 |
| 8 | Build a question set with known relevant chunks. | EVALUATING RAG: RETRIE | The Question set node lights up | diagram: Evaluating RAG: retrieval first, then the answer | 5 |
| 9 | Know who is asking. | PRODUCTION RAG: ACCESS | The User identity node lights up | diagram: Production RAG: access, freshness, cost and failure handling | 5 |
| 10 | One phrasing can miss a passage that another finds. | QUERY TRANSLATION: MUL | The Question node lights up | diagram: Query translation: multi-query, fusion, decomposition, step-back and HyDE | 5 |
| 11 | A router picks the right source from a short list. | ROUTING AND QUERY CONS | The Question node lights up | diagram: Routing and query construction: pick the source, write the filter | 5 |
| 12 | A summary can be a better thing to search than the full text. | SMARTER INDEXES: MULTI | The Chunks node lights up | diagram: Smarter indexes: multi-representation, RAPTOR trees and late interaction | 5 |
| 13 | Grading passages stops bad context reaching the model. | CORRECTIVE AND SELF-CH | The Retrieve node lights up | diagram: Corrective and self-checking RAG: grade, rewrite, fall back, regenerate | 5 |
| 14 | A chunk can lose the name that identifies it. | CONTEXT-AWARE CHUNKS A | The Chunk node lights up | diagram: Context-aware chunks and graph retrieval: contextual prefixes, late chunking and GraphRAG | 5 |
| 15 | Every chunk gets an id built from its content and model version. | DETERMINISTIC CHUNK ID | The Documents node lights up | diagram: Deterministic chunk ids and incremental updates | 5 |

**Payoff line:** YOU CAN EXPLAIN IT, THEN YOU CAN FIX IT
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** RAG Systems of the Study Hub: AI Stage 10: RAG Systems (Chunking, Hybrid Search, ANN Indexes, Reranking, Evaluation).
**On-screen terms:** the rag pipeline and when to use it, ingestion and chunking, embeddings, similarity and what can go wrong, approximate nearest-neighbour indexes, hybrid search and rank fusion, reranking and query transformation
**Motion notes:**
- Each beat reuses the matching motion diagram from the module.
