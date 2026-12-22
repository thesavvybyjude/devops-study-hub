---
module: rag-systems
title: It answered perfectly, from the wrong page
length: 89
hook_style: near miss
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | The bot says tuition is due in twenty-one days. It is due in fourteen. | 21 OR 14? | Two dates; a student circles the wrong one | big number: 21 vs 14 | 7 |
| 2 | It did not invent that number. It read it, on the wrong page. | WRONG PAGE | A finger points at the refunds page | drawing | 6 |
| 3 | Most people would buy a better model. That fixes nothing. | NOT THE MODEL | A shiny AI box reads the same wrong page | drawing | 5 |
| 4 | The problem is the search. Let us follow it. | FOLLOW IT | A trail lights up behind the bot | diagram: question to answer | 5 |
| 5 | First, the documents were cut into pieces. One piece says: it must be paid in fourteen days. | "IT"? | The word "it" lights up | diagram: chunk without subject | 8 |
| 6 | What is it? The heading was cut off. So the search could not know. | LOST HEADING | Scissors cut a title away | drawing | 7 |
| 7 | Fix one. Keep the heading with every piece. | 1. KEEP THE HEADING | The title clips back on | diagram: chunk with heading | 4 |
| 8 | Fix two. Search in two ways, by exact word and by meaning. Then join the lists. | 2. TWO SEARCHES | Two lists merge; the right page rises | diagram: hybrid search | 7 |
| 9 | Fix three. A second, slower reader puts the best ones on top. | 3. READ AGAIN | A careful reader reorders five cards | diagram: reranker | 6 |
| 10 | Fix four. If nothing is good enough, say so. | 4. SAY NOT FOUND | The bot closes the book | terminal: NOT FOUND | 5 |
| 11 | But how do you know it is better, and not just different? | BETTER OR DIFFERENT? | Two bots stand side by side | drawing | 6 |
| 12 | Sixty real questions, each with the right page written beside it. | 60 QUESTIONS | A sheet of question cards | diagram: golden set | 5 |
| 13 | Before: forty-one right pages out of sixty. After: fifty-five. | 41 TO 55 | A bar jumps | big number: 55/60 | 5 |
| 14 | One last wall. The search checks who is asking first. A student must never see staff files. | WHO IS ASKING? | A door checks a badge | diagram: access filter in the search | 8 |
| 15 | When is tuition due? Fourteen days. And here is the page. | 14 DAYS, PAGE 3 | The answer appears with its source | drawing | 5 |

**Held question:** How do you make it find the right one?
**What the viewer keeps:**
1. Most wrong answers come from the wrong page, not the model.
2. Keep headings, search two ways, rerank, and allow "not found".
3. Measure with a fixed set of real questions, and check access inside the search.

**Who shares it:** Send this to the team that wants a bigger model.
**Comment question:** Has a bot ever shown you the right words from the wrong page?

**Payoff line:** FIX THE SEARCH FIRST / A brilliant reader with the wrong page is still wrong.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** The bot was not lying. It read the wrong page. Four fixes for the search, and sixty questions to prove they work.
**Lessons that teach the rest:** The RAG pipeline and when to use it, Ingestion and chunking, Embeddings, similarity and what can go wrong, Approximate nearest-neighbour indexes, Hybrid search and rank fusion, Reranking and query transformation, Grounded generation with citations, Evaluating RAG: retrieval first, then the answer, Production RAG: access, freshness, cost and failure handling, Query translation: multi-query, fusion, decomposition, step-back and HyDE and more
