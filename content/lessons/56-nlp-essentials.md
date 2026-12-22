---
id: nlp-essentials
title: "NLP Essentials: Tokens, Embeddings, Classification and Search"
group: AI Engineering
order: 56
level: intermediate
time: 22h
summary: How machines read text. Cleaning and normalising text, tokenization from words to subwords (BPE, WordPiece), counting methods (bag of words, TF-IDF), embeddings and cosine similarity, text classification, named entity recognition, semantic search and how to evaluate language tasks, including low-resource languages.
clear: true
---
## Overview
Natural language processing (NLP) turns text into something a program can compare, classify, search and generate. Every language model in Large Language Models sits on the ideas here, so this module is the bridge between deep learning (Deep Learning) and large language models.

The pipeline has a clear order. **Text processing** cleans and normalises raw strings. **Tokenization** cuts them into units a model can index. **Representation** turns tokens into numbers: first by counting (bag of words, TF-IDF), then by learning **embeddings**, where meaning becomes direction in a vector space. **Tasks** sit on top: classification, named entity recognition (NER), semantic search and question answering. **Evaluation** tells you whether any of it works.

The sources behind this module: the Hugging Face LLM course (tokenizers: BPE, WordPiece and Unigram; transformers pipelines), the Hugging Face Transformers documentation, Jurafsky and Martin's *Speech and Language Processing* (3rd edition draft, chapters on embeddings and text classification) and the scikit-learn text feature guide. The explanations, code and exercises are written for this course. The NumPy and scikit-learn examples run anywhere; the Hugging Face snippets are written from the documentation and were not run here.

**You will be able to:**
- Clean and tokenise text.
- Use bag of words, TF-IDF and embeddings.
- Classify text, label sequences and search by meaning.
- Evaluate language tasks and use zero-shot classification.

**Before you start:** You know Python text handling ([Python for AI](#python-for-ai)) and ML basics ([Machine Learning](#machine-learning)).

## Why it matters
**Before:** a team builds a keyword search for support tickets. "refund" finds tickets, but "I want my money back" finds nothing, and the model they train on tickets fails on Pidgin and Hausa messages because the tokenizer shreds them into single letters.

**After:** the team uses embeddings so meaning matches, picks a tokenizer and model that cover their languages, measures F1 per language and keeps a TF-IDF baseline to prove the neural model earns its cost.

**Real-world example:** a bank classifies incoming customer messages (card issue, loan, complaint, fraud). A TF-IDF with logistic regression baseline reaches a solid score in minutes and runs on a CPU. A fine-tuned small transformer adds a few points on messages with typos and code-switching, and the team decides together whether the gain justifies the cost.

## Diagram
```mermaid
flowchart LR
    A[Raw text] --> B[Normalise<br/>and clean]
    B --> C[Tokenize<br/>subwords]
    C --> D[Represent<br/>TF-IDF or embeddings]
    D --> E[Task head<br/>classify, tag, search]
    E --> F[Evaluate<br/>per class and language]
    F -.-> B
```
Text becomes tokens, tokens become vectors, vectors feed a task, and evaluation points back to what to fix.

## Core concepts
### Text processing and normalisation
Real text is messy: mixed case, accents, emoji, HTML, URLs, typos, repeated spaces and different Unicode forms of the same character. **Normalisation** makes equal things look equal: Unicode normalisation (NFC or NFKC), lowercasing where case carries no meaning, stripping markup, collapsing whitespace and handling numbers and URLs consistently. **Regular expressions** extract and clean patterns (emails, phone numbers, dates). Older pipelines removed **stop words** and applied **stemming** (chopping suffixes) or **lemmatisation** (dictionary base forms); modern transformer pipelines usually keep the text almost raw, because the model learns from context and aggressive cleaning throws away signal ("not good" must not become "good").

Decide cleaning from the task and the model: classic bag-of-words models benefit from lowercasing and light normalisation; transformers prefer minimal changes and their own tokenizer. Always **keep the original text** alongside the cleaned version, apply exactly the same steps at training and serving time and be careful with personal data (names, phone numbers, account numbers) that should be masked before text reaches logs or third-party services. Know your languages: accents and diacritics carry meaning in Yoruba and many other languages, so stripping them can change words.

- **Unicode normalisation:** one canonical form for each character.
- **Regex:** pattern matching for extraction and cleanup.
- **Stop words, stemming, lemmatisation:** classic reductions, often unnecessary now.
- **PII masking:** replace names and numbers before storing or sending text.
- **Language identification:** detect the language before choosing a model.

<!-- flow: Raw text:doc|Normalise Unicode:gear|Mask personal data:lock|Clean text:check -->
<!-- say: Raw text arrives with noise. | Normalise Unicode and whitespace. | Mask personal data and keep the original. -->
<!-- ex: 0 -->
<!-- q: Which Unicode normalisation form is the usual canonical choice for text? | unicodedata.normalize('___', text) | NFC | It composes characters into a single code point. -->

<!-- simple: Real text is messy, so clean it deliberately. -->
<!-- deep: Case, accents, HTML, emoji and Unicode normalisation. -->

### Tokenization: from words to subwords
A model works on integers, so text must be cut into **tokens** and mapped to ids through a **vocabulary**. Word-level tokenization has a huge vocabulary and no answer for unseen words; character-level has a tiny vocabulary but very long sequences. **Subword tokenization** is the middle path and is used by almost every modern model: frequent words stay whole, rare words split into pieces, and nothing is ever unknown. The three families in the Hugging Face documentation are **BPE** (byte-pair encoding: start from characters or bytes and repeatedly merge the most frequent adjacent pair), **WordPiece** (like BPE but chooses merges by how informative they are; used by BERT) and **Unigram** (start big and prune pieces by likelihood; used with **SentencePiece** in many multilingual models). **Byte-level BPE** (GPT-2 and later) works on raw bytes, so any text can be encoded.

Tokenization has real consequences. Prices, context limits and speed are counted in tokens, not words. A tokenizer trained mostly on English may split Yoruba, Hausa, Igbo or Nigerian Pidgin into many more tokens per word (higher **fertility**), which costs more, fits less in the context window and often lowers quality. Tokenization quirks also explain odd model failures with spelling, arithmetic and code. **Special tokens** (start, end, padding, separators and chat-role markers) must match what the model was trained with; using the wrong template quietly degrades results. Always load the tokenizer that belongs to the model.

- **Vocabulary:** the list of tokens and their ids (typically 30,000 to 250,000).
- **Merge rules:** the learned steps BPE applies to build tokens.
- **Special tokens:** padding, end-of-sequence, chat markers.
- **Fertility:** average tokens per word; a proxy for cost and quality in a language.
- **Padding and truncation:** make batches equal length and respect the maximum length.

<!-- flow: Characters:code|Count frequent pairs:chart|Merge into tokens:gear|Token ids:check -->
<!-- say: Start from characters or bytes. | Count the most frequent adjacent pair. | Merge it into a new token and repeat. -->
<!-- ex: 1 -->
<!-- q: Which subword algorithm repeatedly merges the most frequent adjacent pair? | ___ tokenizer | BPE | Byte-pair encoding. -->

<!-- simple: Models read integers, so text becomes tokens. -->
<!-- deep: Words, characters and subwords like BPE. -->

### Counting representations: bag of words and TF-IDF
Before embeddings, text was a **bag of words**: a vector with one entry per vocabulary word counting how often it appears, ignoring order. Add **n-grams** (pairs and triples of words) to capture a little order, such as "not good". **TF-IDF** improves raw counts: **term frequency** says how often a word appears in this document, **inverse document frequency** down-weights words that appear in almost every document (like "the"), so rare, informative words stand out. The vectors are **sparse** (mostly zeros) and have one dimension per word, so they are large but cheap to compute.

These methods are fast, need no GPU, are easy to inspect (you can read the words that drive a decision) and are an excellent **baseline**: a TF-IDF plus logistic regression classifier frequently comes within a few points of far heavier models on topic-like tasks. Their weakness is meaning: "car" and "automobile" are different columns, so they share nothing, and word order and context are mostly lost. That gap is exactly what embeddings fill. Use `TfidfVectorizer` in scikit-learn, put it in a `Pipeline` with the classifier to avoid leakage ([Python for AI](#python-for-ai)) and tune `ngram_range`, `min_df` and `max_features`.

- **Bag of words:** counts per vocabulary word.
- **n-gram:** a run of n consecutive tokens.
- **TF-IDF:** frequency in the document weighted by rarity across documents.
- **Sparse matrix:** stores only non-zero entries.
- **Baseline value:** cheap, transparent and hard to beat by much on simple tasks.

<!-- flow: Documents:doc|Count words:chart|Weight by rarity:gear|Sparse vectors:check -->
<!-- say: Documents are split into words. | Words are counted. | TF-IDF down-weights words that appear everywhere. -->
<!-- ex: 2 -->
<!-- q: Which scikit-learn class turns documents into TF-IDF vectors? | from sklearn.feature_extraction.text import ___Vectorizer | Tfidf | It combines term frequency and inverse document frequency. -->

<!-- simple: Before embeddings, text was counted. -->
<!-- deep: Bag of words and TF-IDF with sparse vectors. -->

### Embeddings and similarity
An **embedding** is a dense vector, usually a few hundred to a few thousand numbers, that represents meaning so that similar things sit close together. The idea comes from the distributional hypothesis: words used in similar contexts have similar meanings. **Static** word embeddings (word2vec, GloVe, fastText) give each word one vector learned from co-occurrence, and famously capture relations such as king minus man plus woman near queen. **Contextual** embeddings from transformers (BERT and its descendants) give a word a different vector in each sentence, so "bank" in "river bank" and "bank account" differ. **Sentence and document embeddings** (Sentence-Transformers, modern embedding models from many providers) map a whole passage to one vector trained so that related texts score high; these power semantic search and retrieval-augmented generation ([RAG Systems](#rag-systems)).

Compare vectors with **cosine similarity**: the dot product of the vectors after dividing by their lengths, which depends only on direction. Higher means closer in meaning. Practical points: use the same model for queries and documents, normalise vectors if the model expects it, remember that embeddings from different models are not comparable, and check the model's language coverage and maximum input length. Embeddings can encode **bias** from their training text, and they can leak information about the text they were built from, so treat stored embeddings of private text as sensitive data too. Classic **LSA** (SVD on TF-IDF) is a tiny, runnable example of the same idea.

- **Dense vector:** every dimension holds a value; typical sizes 384 to 3072.
- **Cosine similarity:** angle between vectors; 1 is the same direction.
- **Static versus contextual:** one vector per word, versus one per word in context.
- **Sentence embedding:** one vector for a whole text.
- **Dimensionality and cost:** more dimensions cost more storage and search time.

<!-- flow: Text:doc|Embedding model:robot|Vector:chart|Nearest neighbours:check -->
<!-- say: Text goes into an embedding model. | It comes out as a vector. | Similar meanings land near each other. -->
<!-- ex: 3 -->
<!-- q: Which measure compares the direction of two embedding vectors? | ___ similarity | cosine | Dot product divided by the lengths. -->

<!-- simple: An embedding is a list of numbers that captures meaning. -->
<!-- deep: Cosine similarity and nearest neighbours. -->

### Text classification
**Text classification** assigns a label to a text: topic, sentiment, intent, spam, language, urgency, toxicity. The progression is a good habit for every project. **Step one:** a rule or keyword baseline. **Step two:** TF-IDF with logistic regression or a linear SVM. **Step three:** embeddings from a pretrained model with a simple classifier on top. **Step four:** fine-tune a small transformer ([Large Language Models](#large-language-models) covers fine-tuning). **Step five:** only if needed, prompt a large language model with examples and compare. Each step must beat the previous one on a held-out set before you accept its extra cost.

Details that decide success: label quality (have two people label a sample and measure agreement, such as Cohen's kappa), class imbalance (use macro F1, per-class recall and a confusion matrix), duplicates between train and test (a common leak in text), domain shift (a model trained on tweets may fail on emails) and **calibration** so a confidence score means something. Look at the errors: they usually reveal ambiguous labels, missing classes or sarcasm and code-switching the model never saw. For multi-label problems (a ticket can be about billing and about delivery) use one sigmoid output per label rather than a single softmax.

- **Macro F1:** the average F1 across classes; fair to small classes.
- **Inter-annotator agreement:** how consistently humans label the data.
- **Multi-label versus multi-class:** many labels per text, or exactly one.
- **Data leakage in text:** near-duplicate messages across splits.
- **Few-shot prompting:** a language model labels from a handful of examples.

<!-- flow: Keyword baseline:doc|TF-IDF classifier:chart|Embeddings or fine-tune:robot|Compare on held-out:check -->
<!-- say: Begin with a keyword baseline. | Move up through TF-IDF to embeddings and fine-tuning. | Keep a step only if it wins on held-out data. -->
<!-- ex: 2 -->
<!-- q: Which metric averages F1 across classes so small classes count equally? | f1_score(y, p, average='___') | macro | It does not weight by class size. -->

<!-- simple: Classification labels a text with a topic or sentiment. -->
<!-- deep: TF-IDF with linear models, or fine-tuned transformers. -->

### Named entity recognition and sequence labelling
**Sequence labelling** gives a label to every token. **Named entity recognition (NER)** finds spans such as people, organisations, places, dates and amounts; **part-of-speech tagging** labels grammar roles. The standard encoding is **BIO tags**: `B-PER` begins a person entity, `I-PER` continues it, `O` is outside any entity. A model (a fine-tuned transformer, or a CRF in older systems) predicts one tag per token, and a small post-processing step joins the tags into spans and maps them back to character positions in the original text. Subword tokenization means one word can become several tokens, so the labels must be aligned (usually the first subword carries the label).

Evaluate NER at the **entity level**, not the token level: an entity counts as correct only if its type and its exact span both match, which is stricter and what the `seqeval` library computes. For business extraction (invoice numbers, dates, amounts) combine **rules and models**: regular expressions are precise for fixed formats, a model handles variation, and a validator (does the date parse, does the check digit match) catches mistakes. Be aware that entity types and name formats differ across cultures, and a model trained mainly on Western names may miss many Nigerian names and places, so test on your own data. Treat extracted personal data with the same privacy care as the source text.

- **BIO tagging:** begin, inside, outside labels per token.
- **Entity-level F1:** counts an entity only if type and span match.
- **Label alignment:** map word labels to subword tokens.
- **Rules plus models:** regex for formats, models for variation.
- **Validation:** parse and check extracted values.

<!-- flow: Tokens:code|Predict BIO tags:robot|Join into spans:gear|Validate entities:check -->
<!-- say: The model tags every token. | Tags are joined into entity spans. | Validators check formats such as dates and amounts. -->
<!-- ex: 4 -->
<!-- q: In BIO tagging, which prefix marks the first token of an entity? | tag = '___-PER' | B | It stands for begin. -->

<!-- simple: Sequence labelling tags each token. -->
<!-- deep: Named entity recognition with BIO tags. -->

### Semantic search and question answering
**Lexical search** (BM25, the improved cousin of TF-IDF) matches words. **Semantic search** embeds the query and the documents and ranks by cosine similarity, so "I want my money back" finds "refund policy". The two have complementary strengths: lexical search is better for exact names, codes and rare terms, semantic search for paraphrase and intent. **Hybrid search** combines both scores and is a strong default; a **reranker** (a cross-encoder that reads the query and a candidate together) then reorders the top results for higher precision. This is the retrieval half of RAG ([RAG Systems](#rag-systems)), and the vector storage side is in [AI Frameworks and Vector Databases](#ai-frameworks-vector-databases).

Build it in stages: split documents into sensible **chunks**, embed each chunk once, store the vectors and search with a nearest-neighbour index (exact for small sets, approximate for large). Evaluate with a small labelled set of queries and the right passage for each, measuring **recall@k** (is the right passage in the top k?) and **MRR** (how high is it?). **Extractive question answering** finds an answer span inside a passage; **generative** question answering lets a language model write the answer from retrieved text. Retrieval quality limits answer quality, so measure retrieval separately before blaming the generator.

- **BM25:** the standard lexical ranking function.
- **Hybrid search:** combine lexical and semantic scores.
- **Reranker (cross-encoder):** reads query and passage together for precise ordering.
- **recall@k and MRR:** whether and how high the right result appears.
- **Chunking:** splitting documents into searchable pieces.

<!-- flow: Query:doc|Embed query:robot|Nearest chunks:chart|Rerank and answer:check -->
<!-- say: The query is embedded. | Nearest chunks are found by cosine similarity. | A reranker orders them and an answer is built from the best. -->
<!-- ex: 3 -->
<!-- q: Which metric asks whether the right passage appears in the top k results? | ___@k | recall | It measures coverage of the correct answer. -->

<!-- simple: Semantic search matches meaning, not only words. -->
<!-- deep: BM25 versus embeddings, hybrid search and QA. -->

### Evaluating language tasks and working across languages
Pick metrics that match the task. Classification: precision, recall, F1 and the confusion matrix. NER: entity-level F1. Retrieval: recall@k, MRR and nDCG. Summarisation and translation: **ROUGE** and **BLEU** compare overlap with a reference but are crude; add **human review**, a rubric and, carefully, an LLM judge ([MLOps and LLMOps](#mlops-llmops)). For any metric, look at the **per-slice** numbers: by language, by length, by customer segment. A strong average can hide a language the model cannot handle.

Low-resource and code-switched text needs deliberate care. Nigeria alone has hundreds of languages; English, Pidgin, Hausa, Yoruba and Igbo often appear in one message. Check what the tokenizer and model were trained on, measure fertility on your text, collect a small labelled test set in each language you serve (even a few hundred examples is revealing), and prefer multilingual or Africa-focused models when they exist (for example multilingual encoders and community models trained on African languages). Respect licences and consent when collecting language data, and involve native speakers in labelling. Treat model confidence with suspicion on languages it has seen rarely.

- **ROUGE and BLEU:** n-gram overlap with a reference text.
- **nDCG:** ranking quality with graded relevance.
- **Slice analysis:** metrics by language and segment.
- **Code-switching:** mixing languages within a sentence.
- **Native-speaker review:** the most reliable check for low-resource languages.

<!-- flow: Choose metrics:chart|Slice by language:users|Add human review:eye|Fix the weakest slice:check -->
<!-- say: Choose a metric for each task. | Report it by language and segment. | Add human review and fix the weakest slice. -->
<!-- ex: 5 -->
<!-- q: Reporting metrics for each language or customer group separately is called ___ analysis | analysis = '___'  # per-group metrics | slice | An average can hide a weak slice. -->

<!-- simple: Pick metrics that match the task, and test across languages. -->
<!-- deep: Accuracy, F1, BLEU and multilingual checks. -->

### Zero-shot classification by entailment
Normally a text classifier needs labelled examples for every label. **Zero-shot classification** skips that. You write each candidate label as a short statement, for example "This review is happy", and ask a model trained on **natural language inference (NLI)** whether the text **entails** that statement (supports it), contradicts it or is neutral. The label with the highest entailment score wins. Because the labels are just words you supply at run time, adding a new label needs no retraining: you only add another statement.

It is a strong starting point when you have no labelled data, and a poor choice when labels are subtle, domain-specific or need consistent behaviour at scale. Calibrate it: set a **confidence threshold** below which the answer is "unsure", and send those to a human or a stronger model, because a zero-shot model can return a confident wrong label. The example uses a tiny word-overlap scorer in place of a real NLI model so it runs offline; it shows the structure (label statements, scores, an abstain rule, a new label with no retraining), and a real model would replace only the scoring function. Running a real NLI model needs a download and was not run here.

- **Entailment:** does the text support the statement?
- **Label as a statement:** "This review is happy."
- **No retraining:** a new label is just a new statement.
- **Abstain below a threshold:** send unsure cases elsewhere.
- **Check against labelled data:** measure accuracy before trusting it.

<!-- flow: Text:doc|Write label statements:gear|Score entailment:chart|Pick best label:check|Abstain if unsure:shield -->
<!-- say: Each label becomes a short statement. | An entailment model scores how well the text supports each one. | The best score wins unless it is too low. | A new label needs no retraining. -->
<!-- ex: 7 -->
<!-- q: What do you return when the best label score is below your threshold? | if best < threshold: return "___" | unsure | Abstain and route to a person. -->

<!-- simple: Zero-shot classification asks whether a label fits the text. -->
<!-- deep: Entailment models with candidate labels. -->

## Commands and examples
### Normalise text safely
```python
import re
import unicodedata

def normalise(text: str) -> str:
    text = unicodedata.normalize("NFC", text)          # one canonical form per character
    text = re.sub(r"<[^>]+>", " ", text)               # drop HTML tags
    text = re.sub(r"https?://\S+", "<URL>", text)      # replace links
    text = re.sub(r"\b\d{10,}\b", "<NUM>", text)       # mask long numbers (phone, account)
    return re.sub(r"\s+", " ", text).strip()

raw = "Ẹ káàbọ̀!  Call 08012345678 or visit https://example.com/help <b>now</b>"
print(normalise(raw))
print(len(raw.encode("utf-8")), "bytes vs", len(raw), "characters")     # bytes matter for byte-level tokenizers
a, b = "é", "é"                                                    # two ways to write the same letter
print(a == b, unicodedata.normalize("NFC", a) == unicodedata.normalize("NFC", b))
```

**Predict first.** What is the goal of this example: Normalise text safely? <details><summary>Check your prediction</summary>Normalise text safely Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import re</code>
2. Read: <code>import unicodedata</code>
3. Read: <code>text = unicodedata.normalize(&quot;NFC&quot;, text)          # one canonical ...</code>
4. Read: <code>text = re.sub(r&quot;&lt;&#91;^&gt;&#93;+&gt;&quot;, &quot; &quot;, text)               # drop HTML tags</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>unicodedata</code></details>

### Byte-pair encoding from scratch
```python
from collections import Counter

corpus = "low low low low low lower lower newest newest newest newest newest newest widest widest widest".split()
words = Counter(tuple(w) + ("</w>",) for w in corpus)       # each word as a tuple of symbols

def pair_counts(words):
    pairs = Counter()
    for symbols, freq in words.items():
        for a, b in zip(symbols, symbols[1:]):
            pairs[(a, b)] += freq
    return pairs

def merge(words, pair):
    out = Counter()
    for symbols, freq in words.items():
        s, i = [], 0
        while i < len(symbols):
            if i < len(symbols) - 1 and (symbols[i], symbols[i + 1]) == pair:
                s.append(symbols[i] + symbols[i + 1]); i += 2
            else:
                s.append(symbols[i]); i += 1
        out[tuple(s)] += freq
    return out

merges = []
for _ in range(8):
    best = pair_counts(words).most_common(1)[0][0]
    merges.append(best); words = merge(words, best)
print("learned merges:", merges)
print("words as tokens:", [[t.replace("</w>", "_") for t in k] for k in words])
```

**Predict first.** What is the goal of this example: Byte-pair encoding from scratch? <details><summary>Check your prediction</summary>Byte-pair encoding from scratch Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>from collections import Counter</code>
2. Read: <code>corpus = &quot;low low low low low lower lower newest newest newest newe...</code>
3. Read: <code>words = Counter(tuple(w) + (&quot;&lt;/w&gt;&quot;,) for w in corpus)       # each ...</code>
4. Read: <code>pairs = Counter()</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import Counter
```
<details><summary>Check the blanks</summary><code>collections</code></details>

### TF-IDF classifier as a baseline
```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

texts = [
    "my card was declined at the shop", "card blocked after payment failed", "atm kept my card",
    "i want a refund for the double charge", "please reverse the duplicate debit", "money was charged twice",
    "how do i apply for a loan", "what is the interest rate on loans", "loan repayment period options",
    "someone hacked my account", "suspicious transfer i did not make", "fraud alert on my account",
] * 4
labels = (["card"] * 3 + ["refund"] * 3 + ["loan"] * 3 + ["fraud"] * 3) * 4

Xtr, Xte, ytr, yte = train_test_split(texts, labels, test_size=0.25, stratify=labels, random_state=0)
clf = make_pipeline(TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True), LogisticRegression(max_iter=300))
clf.fit(Xtr, ytr)
print(classification_report(yte, clf.predict(Xte), zero_division=0))
vec, lr = clf.named_steps["tfidfvectorizer"], clf.named_steps["logisticregression"]
top = vec.get_feature_names_out()[lr.coef_[list(lr.classes_).index("fraud")].argsort()[-5:]]
print("words driving 'fraud':", list(top))
print(clf.predict(["a suspicious transfer left my account"]))
```
The sample is tiny and repeated, so the scores are only a demo. Real work needs real, de-duplicated data.

**Predict first.** What is the goal of this example: TF-IDF classifier as a baseline? <details><summary>Check your prediction</summary>TF-IDF classifier as a baseline Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>from sklearn.feature_extraction.text import TfidfVectorizer</code>
2. Read: <code>from sklearn.linear_model import LogisticRegression</code>
3. Read: <code>from sklearn.metrics import classification_report</code>
4. Read: <code>from sklearn.model_selection import train_test_split</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from sklearn.feature_extraction.text ___ TfidfVectorizer
```
<details><summary>Check the blanks</summary><code>import</code></details>

### Embeddings by LSA and cosine search
A small stand-in for neural embeddings that runs anywhere: TF-IDF followed by SVD.
```python
import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize

docs = [
    "refund policy for returned items", "how to get your money back after a return",
    "reset your password from the login page", "forgot password and cannot sign in",
    "delivery takes three to five working days", "track your parcel and delivery status",
]
tfidf = TfidfVectorizer().fit(docs)
svd = TruncatedSVD(n_components=3, random_state=0).fit(tfidf.transform(docs))
embed = lambda texts: normalize(svd.transform(tfidf.transform(texts)))      # unit-length vectors
D = embed(docs)

for q in ["i need my money back", "cannot log in"]:
    sims = D @ embed([q]).ravel()                      # cosine similarity (vectors are normalised)
    best = np.argsort(-sims)[:2]
    print(q, "->", [(docs[i], round(float(sims[i]), 2)) for i in best])
```

**Predict first.** What is the goal of this example: Embeddings by LSA and cosine search? <details><summary>Check your prediction</summary>A small stand-in for neural embeddings that runs anywhere: TF-IDF followed by SVD. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from sklearn.decomposition import TruncatedSVD</code>
3. Read: <code>from sklearn.feature_extraction.text import TfidfVectorizer</code>
4. Read: <code>from sklearn.preprocessing import normalize</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Entity recognition baseline and entity-level scoring
```python
import re

text = "Ada paid NGN 25,000 to Tunde Bello in Jos on 2026-12-03."
patterns = {"MONEY": r"NGN\s?[\d,]+", "DATE": r"\d{4}-\d{2}-\d{2}", "PER": r"\b(?:Ada|Tunde Bello)\b", "LOC": r"\bJos\b"}
pred = {(m.start(), m.end(), label) for label, p in patterns.items() for m in re.finditer(p, text)}
gold = {(0, 3, "PER"), (9, 19, "MONEY"), (23, 34, "PER"), (38, 41, "LOC"), (45, 55, "DATE")}

tp = len(pred & gold); precision = tp / len(pred); recall = tp / len(gold)
f1 = 2 * precision * recall / (precision + recall)
print({e: text[s:t] for s, t, e in sorted(pred)})
print(f"entity-level precision {precision:.2f} recall {recall:.2f} F1 {f1:.2f}")      # exact span and type must match

```

**Predict first.** What is the goal of this example: Entity recognition baseline and entity-level scoring? <details><summary>Check your prediction</summary>Entity recognition baseline and entity-level scoring Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import re</code>
2. Read: <code>text = &quot;Ada paid NGN 25,000 to Tunde Bello in Jos on 2026-12-03.&quot;</code>
3. Read: <code>patterns = {&quot;MONEY&quot;: r&quot;NGN\s?&#91;\d,&#93;+&quot;, &quot;DATE&quot;: r&quot;\d{4}-\d{2}-\d{2}&quot;,...</code>
4. Read: <code>pred = {(m.start(), m.end(), label) for label, p in patterns.items(...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
tp = len(pred & ___); precision = tp / len(pred); recall = tp / len(gold)
```
<details><summary>Check the blanks</summary><code>gold</code></details>

### Retrieval metrics: recall@k and MRR
```python
def recall_at_k(ranked, relevant, k):
    return int(any(r in relevant for r in ranked[:k]))

def mrr(ranked, relevant):
    for i, r in enumerate(ranked, 1):
        if r in relevant:
            return 1 / i
    return 0.0

# for each query: the ranked document ids the system returned and the set that is correct
runs = [
    (["d3", "d1", "d7"], {"d1"}),
    (["d2", "d9", "d4"], {"d4"}),
    (["d5", "d6", "d8"], {"d1"}),          # a miss
]
for k in (1, 3):
    print(f"recall@{k}:", sum(recall_at_k(r, rel, k) for r, rel in runs) / len(runs))
print("MRR:", round(sum(mrr(r, rel) for r, rel in runs) / len(runs), 3))
```

**Predict first.** What is the goal of this example: Retrieval metrics: recall@k and MRR? <details><summary>Check your prediction</summary>Retrieval metrics: recall@k and MRR Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>return int(any(r in relevant for r in ranked&#91;:k&#93;))</code>
2. Read: <code>return 1 / i</code>
3. Read: <code>return 0.0</code>
4. Read: <code>(&#91;&quot;d3&quot;, &quot;d1&quot;, &quot;d7&quot;&#93;, {&quot;d1&quot;}),</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
return int(any(r in ___ for r in ranked[:k]))
```
<details><summary>Check the blanks</summary><code>relevant</code></details>

### Hugging Face pipelines (not run here)
Written from the Transformers documentation; model ids are placeholders to replace with ones you have checked for language coverage and licence. Needs `pip install transformers torch sentence-transformers`.
```python
from transformers import AutoTokenizer, pipeline
from sentence_transformers import SentenceTransformer, util

MODEL = "<your-multilingual-model-id>"
tok = AutoTokenizer.from_pretrained(MODEL)
for text in ["How are you today?", "<a sentence in Yoruba, Hausa or Pidgin>"]:
    ids = tok(text)["input_ids"]
    print(len(text.split()), "words ->", len(ids), "tokens")        # fertility check for your languages

clf = pipeline("text-classification", model="<your-classifier-id>")
ner = pipeline("token-classification", model="<your-ner-id>", aggregation_strategy="simple")
print(clf("my card was declined"), ner("Ada paid Tunde in Jos"))

emb = SentenceTransformer("<your-embedding-model-id>")
docs = ["refund policy", "reset password"]
scores = util.cos_sim(emb.encode("I want my money back"), emb.encode(docs))
print(scores)
```

**Predict first.** What is the goal of this example: Hugging Face pipelines (not run here)? <details><summary>Check your prediction</summary>Written from the Transformers documentation; model ids are placeholders to replace with ones you have checked for language coverage and licence. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>from transformers import AutoTokenizer, pipeline</code>
2. Read: <code>from sentence_transformers import SentenceTransformer, util</code>
3. Read: <code>MODEL = &quot;&lt;your-multilingual-model-id&gt;&quot;</code>
4. Read: <code>tok = AutoTokenizer.from_pretrained(MODEL)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import AutoTokenizer, pipeline
```
<details><summary>Check the blanks</summary><code>transformers</code></details>

### Zero-shot classification with an abstain rule (toy scorer, structure only)
A word-overlap stand-in for an entailment model scores label statements, abstains on mixed text and takes a new label with no training. A real NLI model would replace only the scoring function. Save it as `ai_zeroshot.py`.
```python
"""Zero-shot classification by entailment: turn each label into a sentence ("This review is unhappy"),
score how well the text supports it, and keep the best label or say "unsure".
The scorer below is a toy stand-in for a trained natural-language-inference model."""
import math, re
CUES = {"happy": {"love", "great", "excellent", "fast", "perfect"},
        "unhappy": {"broken", "late", "refund", "terrible", "slow"},
        "neutral": {"okay", "average", "arrived"}}

def entail(premise, hypothesis):                      # toy score: cue words for this label count for it, other labels' cues count against
    label = hypothesis.split()[-1]
    words = set(re.findall(r"[a-z]+", premise.lower()))
    for_, against = len(words & CUES[label]), sum(len(words & v) for k, v in CUES.items() if k != label)
    return 2.0 * for_ - 1.5 * against

def classify(text, labels, template="This review is {}", min_prob=0.6):
    scores = {l: entail(text, template.format(l)) for l in labels}
    z = sum(math.exp(s) for s in scores.values())
    probs = {l: math.exp(s) / z for l, s in scores.items()}
    best = max(probs, key=probs.get)
    return (best if probs[best] >= min_prob else "unsure"), {l: round(p, 2) for l, p in probs.items()}

labels = ["happy", "unhappy", "neutral"]
for text in ["I love it, great and fast", "Arrived late and broken, I want a refund", "It was okay, average", "Great phone but it arrived late"]:
    print(f"{text!r:46} ->", *classify(text, labels))
assert classify("I love it, great and fast", labels)[0] == "happy"
assert classify("Arrived late and broken, I want a refund", labels)[0] == "unhappy"
assert classify("Great phone but it arrived late", labels)[0] == "unsure"     # mixed evidence: abstain instead of guessing
# changing the label set needs no retraining: just new hypotheses
CUES["delivery"] = {"late", "arrived", "courier"}
assert classify("The courier arrived late", ["delivery", "happy"])[0] == "delivery"
```

**Predict first.** What is the goal of this example: Zero-shot classification with an abstain rule (toy scorer, structure only)? <details><summary>Check your prediction</summary>A word-overlap stand-in for an entailment model scores label statements, abstains on mixed text and takes a new label with no training. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;Zero-shot classification by entailment: turn each label into a s...</code>
2. Read: <code>score how well the text supports it, and keep the best label or say...</code>
3. Read: <code>The scorer below is a toy stand-in for a trained natural-language-i...</code>
4. Read: <code>import math, re</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
"""Zero-shot classification by entailment: turn each label into a sentence ("This ___ is unhappy"),
```
<details><summary>Check the blanks</summary><code>review</code></details>

## Try it
### Lab 1: Count the tokens you pay for
Goal: see tokenization costs.
1. Take ten sentences in English and ten in a language you use (Pidgin, Hausa, Yoruba or Igbo).
2. Count words and tokens with a tokenizer of your chosen model.
3. Compute tokens per word for each group.

**Verify:** you can state the fertility for both languages and what it means for cost and context length.

### Lab 2: Beat a keyword baseline
Goal: earn each step up in complexity.
1. Label 200 short messages into four classes (write them yourself or use a public dataset).
2. Score a keyword rule, TF-IDF with logistic regression and embeddings with a classifier using macro F1.
3. Print the confusion matrix for the best one.

**Verify:** each step is compared on the same held-out data, and you can name the confusions.

### Lab 3: Write BPE
Goal: demystify tokenizers.
1. Run the BPE example on your own small corpus.
2. Add a function that encodes a new word using the learned merges in order.

**Verify:** common words become one token and rare words split into pieces.

### Lab 4: Search that understands meaning
Goal: a working semantic search.
1. Take 50 FAQ answers, embed each (LSA here or a sentence-embedding model) and search with ten paraphrased questions.
2. Compute recall@3 and MRR.

**Verify:** you have two numbers and a list of questions that failed with a guess at why.

### Lab 5: Entity extraction with validation
Goal: combine rules and checks.
1. Extract dates, amounts and names from ten receipts or messages.
2. Validate dates with a parser and amounts with a range.
3. Score at entity level against your own gold labels.

**Verify:** invalid extractions are flagged, not passed on silently.

### Lab 6: Per-language report
Goal: expose hidden weaknesses.
1. Evaluate any classifier on separate test sets for each language you serve.
2. Report the metric per language.

**Verify:** you can name the weakest language and one concrete step to improve it.

### Lab 7: Add a label without training
Goal: feel why zero-shot is flexible.
1. Add a fourth label to the example, such as `delivery`, with a statement and some keywords.
2. Run three sample reviews and read the scores.

**Verify:** the new label works with no training step, and you can name one situation where it would still be unreliable.

## Common mistakes
- **Over-cleaning for transformers** — stripping punctuation or stop words removes signal → use minimal cleaning and the model's own tokenizer.
- **Mismatched tokenizer and model** — silent quality loss → always load both from the same model id.
- **Skipping the TF-IDF baseline** — you cannot tell if a big model helps → baseline first.
- **Duplicate texts across train and test** — inflated scores → de-duplicate before splitting.
- **Reporting only an average** — a weak language or class hides → report per slice.
- **Comparing embeddings from different models** — the numbers mean nothing → use one model for queries and documents.
- **Judging search by looking at a few examples** — misleading → build a labelled query set and measure recall@k.
- **Sending raw personal text to third-party APIs** — a privacy risk → mask or avoid it, and check terms.

- **Trusting zero-shot scores as probabilities** - a confident wrong label slips through → set an abstain threshold and evaluate on labelled examples.

## Security notes
- **Mask personal data before logging or sending text out** — names, phone numbers and account numbers in prompts and logs are a breach waiting to happen; follow the Nigeria Data Protection Act and similar laws.
- **Embeddings are not anonymous** — vectors of private text can leak information; store and protect them like the source.
- **Prompt injection in retrieved text** — a document can contain instructions aimed at a model that reads it later; treat retrieved text as data ([AI Security](#ai-security)).
- **Poisoned or biased training text** — scraped data may contain hidden triggers and stereotypes; review sources and test on sensitive slices.
- **Model downloads** — pin model versions and hashes, prefer safe weight formats and check licences ([Software Supply Chain Security](#supply-chain)).
- **Toxic or harmful content** — classification systems used for moderation need appeal paths and human review.

## Interview questions
**Q:** Why do modern models use subword tokenization?
**A:** It keeps the vocabulary manageable while avoiding unknown words: frequent words stay whole and rare words split into pieces. It balances the huge vocabulary of word-level and the very long sequences of character-level approaches.

**Q:** Explain TF-IDF.
**A:** Term frequency counts a word in a document, and inverse document frequency down-weights words that appear in many documents. The product highlights words that are frequent here and rare elsewhere.

**Q:** Why can a TF-IDF baseline still be worth running?
**A:** It is fast, cheap, transparent and often within a few points of heavier models. It also tells me whether a neural model is really adding value.

**Q:** What is cosine similarity and why is it used for embeddings?
**A:** It is the dot product of normalised vectors, so it depends on direction, not length. Embedding models are trained so that direction encodes meaning.

**Q:** How do you evaluate a semantic search system?
**A:** With a labelled set of queries and the correct passages, measuring recall@k, MRR and nDCG, separately from answer quality, and inspecting the failures.

**Q:** What are BIO tags?
**A:** A labelling scheme for entities: B for the first token of an entity, I for continuing tokens and O for outside. Entity-level evaluation then requires the type and the whole span to match.

**Q:** Why does the language of your users matter for tokenization?
**A:** Tokenizers trained mainly on English split other languages into more tokens, which raises cost, fills the context window sooner and often lowers quality. I measure tokens per word on my own languages and test per language.

**Q:** When would you choose hybrid search?
**A:** When queries mix exact terms such as product codes and names with natural language. Lexical scores handle the exact matches and embeddings handle paraphrase, and a reranker polishes the top results.

**Q:** What is tokenisation and why does it matter?
**A:** It splits text into units the model sees, such as subwords. The choice affects vocabulary size, handling of rare words and cost, because models are priced and limited in tokens.

**Q:** What is the difference between static and contextual embeddings?
**A:** Static embeddings such as word2vec give a word one vector everywhere. Contextual embeddings from transformers change with the surrounding sentence, so the same word gets different vectors for different meanings.

**Q:** How would you evaluate a text classifier?
**A:** Use a labelled held-out set and report precision, recall and F1 per class, look at the confusion matrix and read errors by hand. For imbalanced classes accuracy alone is not enough.

**Q:** Why does a model trained on one domain fail on another?
**A:** Vocabulary, style and label meaning shift between domains, so patterns learned in one do not transfer. The fix is domain data, adaptation and monitoring.

**Q:** How does zero-shot classification work, and when would you not use it?
**A:** Each label is turned into a statement and an entailment model scores whether the text supports it, so no labelled training data is needed. Avoid it when labels are subtle or domain-specific, or when you need consistent, measured accuracy; collect labelled data and train a classifier instead.

## Quiz
### What problem does subword tokenization solve?
- [ ] It removes the need for a model
- [x] It avoids unknown words while keeping vocabulary and sequence length manageable
- [ ] It translates text
- [ ] It encrypts text
> Frequent words stay whole and rare words split into pieces.

### What does BPE do repeatedly?
- [ ] Removes the rarest word
- [x] Merges the most frequent adjacent pair of symbols into a new token
- [ ] Sorts the vocabulary
- [ ] Deletes stop words
> That is how the vocabulary is built.

### Why is "not good" a problem for bag of words without n-grams?
- [ ] It has too many letters
- [x] Word order is lost, so "not" and "good" are counted separately
- [ ] It contains a stop word
- [ ] It is too long
> n-grams or contextual models capture the negation.

### What does the IDF part of TF-IDF do?
- [ ] Counts the words
- [x] Down-weights words that appear in many documents
- [ ] Removes numbers
- [ ] Sorts documents
> Common words carry less information.

### Why must the same embedding model be used for queries and documents?
- [ ] To save disk space
- [x] Vectors from different models live in different spaces and cannot be compared
- [ ] It is a licence rule
- [ ] Models only accept one language
> Cosine similarity only makes sense within one embedding space.

### Which metric is best for a classifier with a rare but important class?
- [ ] Accuracy alone
- [x] Per-class recall and macro F1 with a confusion matrix
- [ ] Training loss
- [ ] Number of parameters
> Accuracy hides failure on the rare class.

### What makes NER evaluation entity-level?
- [ ] Counting correct tokens
- [x] An entity counts only if both its type and its exact span match
- [ ] Averaging over sentences
- [ ] Ignoring the O tag
> It is stricter than token-level accuracy.

### What does a reranker add to search?
- [ ] Cheaper storage
- [x] A more precise ordering of the top candidates by reading query and passage together
- [ ] Faster indexing
- [ ] Translation
> It is usually applied to a short list from the first search.

### Why measure tokens per word in your own languages?
- [ ] Words are always one token
- [x] A tokenizer built mostly on English can split other languages into many tokens, raising cost and lowering quality
- [ ] To count characters
- [ ] To choose a font
> Fertility is a quick check on language coverage.

### Which is a safe handling of personal data in text pipelines?
- [ ] Log every raw message
- [x] Mask names and numbers before logging or sending text to external services
- [ ] Store embeddings publicly
- [ ] Share the dataset by email
> Embeddings and logs can expose private information.

### In entailment-based zero-shot classification, what is a label turned into?
- [ ] A numeric id
- [x] A short statement the model checks the text against
- [ ] A training set
- [ ] A regular expression
> The model asks whether the text supports the statement, so new labels need no retraining.

### Recall (Python for AI): which module handles regular expressions?
- [ ] os
- [ ] sys
- [ ] json
- [x] re
> re is regular expressions.

### Recall (Machine Learning): what is a train/test split for?
- [x] Honest evaluation
- [ ] Faster CPU
- [ ] Cleaner logs
- [ ] Smaller files
> Test data is held back.

### Recall (AI Math): what does cosine similarity compare?
- [x] Direction of vectors
- [ ] Colour
- [ ] File size
- [ ] Time
> It compares angle.

## Cheat sheet
| Task | Method | Metric |
|---|---|---|
| Clean text | Unicode NFC, light regex, keep original | Manual check |
| Tokenize | Model's own subword tokenizer | Tokens per word |
| Baseline classify | TF-IDF plus logistic regression | Macro F1 |
| Better classify | Embeddings or fine-tuned small transformer | Macro F1 per class |
| Tag entities | BIO tags, rules plus model, validators | Entity-level F1 |
| Search | BM25, embeddings, hybrid, reranker | recall@k, MRR, nDCG |
| Compare vectors | Cosine similarity, same model | n/a |
| Summarise or translate | Model plus human review | ROUGE, BLEU, rubric |
| Languages | Test each language separately | Per-slice score |
| Zero-shot classification | Labels as statements, scored by entailment; add a threshold and an unsure path |

## Go deeper
- [Deep Learning](#deep-learning) before this one and [Large Language Models](#large-language-models) after.
- Hugging Face LLM course, tokenizers and NLP tasks: https://huggingface.co/learn/llm-course
- Hugging Face Transformers, summary of the tokenizers: https://huggingface.co/docs/transformers/tokenizer_summary
- Jurafsky and Martin, Speech and Language Processing (3rd ed. draft, free): https://web.stanford.edu/~jurafsky/slp3/
- scikit-learn, text feature extraction: https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction
- Sennrich et al., Neural Machine Translation of Rare Words with Subword Units (BPE for NLP, 2016).
- Devlin et al., BERT (2018), and Reimers and Gurevych, Sentence-BERT (2019).
- Hugging Face documentation: the `zero-shot-classification` pipeline and NLI models — for a real model (download needed; not run here).
