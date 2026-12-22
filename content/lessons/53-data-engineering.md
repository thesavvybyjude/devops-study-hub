---
id: ai-data-engineering
title: "Data Engineering for AI"
group: AI Engineering
order: 53
level: intermediate
time: 18h
summary: How data gets from the world into a model. Collection, cleaning, preprocessing, ETL and ELT pipelines, warehouses and lakes, feature engineering, data quality checks and the leakage and privacy traps that ruin models quietly.
clear: true
---
## Overview
A model is only as good as the data behind it, and most of an AI team's time goes into that data. Data engineering is the work of collecting data, checking it, shaping it and delivering it reliably, again and again, to the people and models that need it.

This module follows the data on its way. **Collection** brings it in from files, databases, APIs and event streams. **Cleaning** fixes missing values, duplicates and wrong types. **Preprocessing** turns it into numbers a model can use. **ETL and ELT pipelines** automate the movement. **Warehouses and lakes** store it. **Feature engineering** creates the inputs that help a model learn. **Data quality checks** catch problems before they reach a model.

One idea runs through all of it: a pipeline is code, so it needs tests, version control, monitoring and a way to rerun it. A one-off cleaning script in a notebook is not a pipeline.

**You will be able to:**
- Collect and ingest data from databases, files and APIs.
- Clean, validate and preprocess data for models.
- Compare ETL and ELT, and warehouses, lakes and file formats.
- Engineer features and keep data quality, privacy and contracts.

**Before you start:** You know Python tables ([Python for AI](#python-for-ai)) and SQL ([AI Programming](#ai-programming)).

## Why it matters
**Before:** a team trains a model on a CSV someone exported by hand. Accuracy is 99%. In production it is 70%, because the training file contained a column that is only known after the event the model should predict.

**After:** the team has a pipeline that builds training data from the source with the same code every time, checks it for leakage, nulls and drift, versions each snapshot and produces the same features for training and serving.

**Real-world example:** a lender predicts loan default. The raw table has "days overdue" filled in after a loan defaults. A cleaning pipeline that drops columns unavailable at decision time removes the leak, and the honest accuracy is lower but real.

## Diagram
```mermaid
flowchart LR
    A[Sources<br/>DB, files, APIs, streams] --> B[Ingest<br/>raw zone]
    B --> C[Clean and validate]
    C --> D[Transform<br/>features]
    D --> E[Warehouse or lake<br/>versioned]
    E --> F[Training set]
    E --> G[Dashboards]
    D -.-> H[Quality checks<br/>and alerts]
    C -.-> H
```
Raw data lands untouched, is cleaned and validated, transformed into features and stored, with checks along the way.

## Core concepts
### Data collection and ingestion
Data comes from **databases** (copy or stream changes), **files** (CSV, JSON, Parquet), **APIs** (paged HTTP calls), **event streams** (Kafka, message queues), **logs and sensors**, and sometimes **web pages** or **human labelling**. Choose between **batch** ingestion (load everything on a schedule) and **streaming** (process each event as it arrives); batch is simpler and enough for most training data.

Keep the **raw data untouched** in a landing area. Never edit it in place; every later step reads from it and writes elsewhere. That way a bug in cleaning can be fixed and rerun. Record **where each file came from, when and under what licence**. For incremental loads use a **watermark** (the last timestamp or id loaded) so you fetch only what is new, and make loads **idempotent**: running the same load twice must not duplicate rows. Respect terms of service and robots rules when collecting from the web, and do not collect personal data you do not need.

- **Schema:** the expected columns and types of a source.
- **Change data capture (CDC):** stream inserts, updates and deletes from a database.
- **Partitioning:** store data in folders by date for fast, cheap reads.
- **Raw, clean and curated zones:** layers of increasing trust.
- **Provenance:** a record of origin and licence.

<!-- flow: Sources:db|Pull batch or stream:net|Land raw copy:disk|Record provenance:doc -->
<!-- say: Data lives in databases, files, APIs and streams. | Pull it in batches or as a stream. | Land an untouched raw copy and note where it came from. -->
<!-- ex: 0 -->
<!-- q: What property means running the same load twice does not duplicate rows? | An ingestion job should be ___ | idempotent | Safe to repeat. -->

<!-- simple: Data comes from databases, files, APIs and streams. -->
<!-- deep: Batch and streaming ingestion, change data capture and scraping with permission. -->

### Data cleaning and validation
Cleaning is a set of small decisions, and each one should be written down. **Missing values:** find out why they are missing (not collected, not applicable, system error) before choosing to drop, fill or flag them. **Duplicates:** decide what makes two rows the same. **Wrong types and formats:** dates as text, numbers with commas, mixed units (kg and lb), inconsistent labels ("NG", "Nigeria"). **Outliers:** distinguish errors (an age of 400) from real extremes (a large legitimate purchase). **Inconsistent text:** trim, normalise case, fix encodings.

Then **validate** with explicit rules that fail loudly: a column is never null, an age is between 0 and 120, an id is unique, a category is in an allowed list, a date is not in the future. Tools such as Great Expectations, Pandera and Pydantic express these as code. Run validation on every load and **quarantine** bad rows rather than silently dropping them, so you can count and review them. Cleaning that hides a problem is worse than cleaning that reports it.

- **Schema validation:** types and required columns.
- **Constraint checks:** ranges, uniqueness, allowed values.
- **Referential integrity:** every foreign key points to a real row.
- **Quarantine table:** rejected rows with a reason.
- **Data contract:** an agreement about what a source will provide.

<!-- flow: Raw rows:disk|Validate rules:check|Fix or quarantine:bug|Clean table:db -->
<!-- say: Start from the raw rows. | Run explicit validation rules. | Fix what you can and quarantine the rest with a reason. -->
<!-- ex: 1 -->
<!-- q: Instead of silently dropping bad rows, where should a pipeline put them for review? | a ___ table | quarantine | It holds rejected rows with a reason. -->

<!-- simple: Cleaning is many small decisions you should record. -->
<!-- deep: Missing values, duplicates, types, outliers and validation rules. -->

### Preprocessing for models
Models need numbers in a consistent form. **Numeric features** are often **scaled**: standardisation (subtract the mean, divide by the standard deviation) or min-max scaling, which matters for distance-based and gradient-based models and not for tree models. **Categorical features** need encoding: **one-hot** for few categories, **ordinal** when there is a real order, **target or frequency encoding** for many categories (with care, see leakage). **Dates** become parts (day of week, month, hour) and elapsed times. **Text** is tokenised and turned into counts or embeddings ([NLP Essentials](#nlp-essentials)). **Images** are resized and normalised.

The golden rule: **fit preprocessing on the training split only**, then apply it unchanged to validation, test and production data. Fitting the scaler on everything lets information from the test set leak into training. Keep the fitted preprocessing together with the model (a scikit-learn `Pipeline`, [Python for AI](#python-for-ai)) so serving uses exactly the same steps.

- **Standardisation:** mean 0, standard deviation 1.
- **One-hot encoding:** one 0/1 column per category.
- **Imputation:** fill missing values with a learned statistic.
- **Class imbalance:** use weights, resampling inside folds, or better metrics.
- **Train-serve skew:** the model sees different preprocessing in production than in training.

<!-- flow: Raw features:chart|Fit on train only:gear|Apply to all splits:box|Model-ready:check -->
<!-- say: Raw columns come in many shapes. | Learn scalers and encoders from training data only. | Apply the same steps to every other split. -->
<!-- ex: 2 -->
<!-- q: On which data split should a scaler be fitted? | fit on the ___ split only | training | Never on the test set. -->

<!-- simple: Models need numbers in a consistent form. -->
<!-- deep: Scaling, encoding categories and avoiding leakage. -->

### ETL and ELT pipelines
**ETL** (extract, transform, load) cleans and reshapes data before loading it into the destination. **ELT** loads raw data into a powerful warehouse first and transforms it there with SQL; it is the modern default for warehouses such as BigQuery, Snowflake and Redshift because the warehouse scales cheaply and you keep the raw data. Choose by where the heavy work is best done.

A good pipeline is **a graph of small, idempotent steps** with dependencies. An **orchestrator** such as Airflow, Dagster or Prefect schedules the steps, retries failures, records history and alerts on problems. Tools such as **dbt** manage SQL transformations as tested, versioned models. Design for failure: every step can be rerun for a given date without side effects, outputs are written atomically (write to a temp name, then rename) and each run is **logged with row counts**, so a sudden drop is visible. Treat pipeline code like application code: version control, code review, tests and CI ([CI/CD & GitHub Actions](#cicd)).

- **DAG:** a directed acyclic graph of tasks and dependencies.
- **Backfill:** rerun a pipeline for past dates.
- **Orchestrator:** Airflow, Dagster, Prefect.
- **dbt:** SQL transformations with tests and documentation.
- **Lineage:** which inputs produced which outputs.

<!-- flow: Extract:globe|Load raw:disk|Transform in SQL:db|Orchestrate and alert:gear -->
<!-- say: Extract data from the sources. | Load the raw copy into the warehouse. | Transform it there and let an orchestrator run and monitor it. -->
<!-- ex: 3 -->
<!-- q: Which style loads raw data into the warehouse first and transforms it there? | ___ | ELT | It swaps the last two letters of ETL. -->

<!-- simple: ETL cleans before storing. ELT stores first and transforms in the warehouse. -->
<!-- deep: Pipelines with scheduling, idempotence and retries. -->

### Warehouses, lakes and file formats
A **data warehouse** stores structured, modelled data optimised for analytic SQL (BigQuery, Snowflake, Redshift, or PostgreSQL for small cases). A **data lake** stores raw files of any kind cheaply in object storage (S3, GCS, Azure Blob). A **lakehouse** adds table features such as transactions and time travel on top of lake files (Delta Lake, Apache Iceberg). Small teams do well with PostgreSQL and object storage.

**File format matters.** CSV is universal but has no types and is slow. **Parquet** is columnar, compressed, typed and fast to read only the columns you need, so it is the default for analytics and ML data. **JSON Lines** suits nested records and logs. Partition large datasets by date or another common filter. Use a **star schema** (a central fact table of events and dimension tables for who, what and where) for reporting. Keep **time zone and units** explicit. Version datasets (DVC, lakeFS, or dated snapshots) so any training run can be reproduced exactly.

- **Columnar storage:** reads only the columns you ask for.
- **Object storage:** cheap, durable files accessed over HTTP.
- **Fact and dimension tables:** events and descriptive context.
- **Time travel:** query a table as it was at a past time.
- **Retention:** how long data is kept, which should match purpose and law.

<!-- flow: Raw files:disk|Lake in object storage:server|Warehouse tables:db|Queries and training:chart -->
<!-- say: Raw files are cheap to store in object storage. | Curated tables live in a warehouse. | Queries and training jobs read columns they need. -->
<!-- ex: 3 -->
<!-- q: Which columnar file format is the usual choice for analytics and ML datasets? | write to ___ | parquet | It is named after a floor pattern. -->

<!-- simple: A warehouse is organised for questions, a lake keeps raw files. -->
<!-- deep: Parquet, partitions and the lakehouse idea. -->

### Feature engineering
Features are the model's view of the world. Good ones often beat a fancier model. Common techniques: **aggregates** over a window (purchases in the last 30 days), **ratios** (spend per visit), **time features** (hour, weekday, days since last event), **counts and frequencies**, **text statistics**, **interactions** (product of two features), **binning**, **log transforms** for skewed values, and **embeddings** for text and images. Domain knowledge matters more than tricks: talk to the people who understand the process.

The central danger is **leakage**: using information that would not be available at prediction time. A rolling average that includes tomorrow, a column filled in after the outcome, a scaler fitted on the test set, or the same customer in both training and test sets all give false confidence. Use **point-in-time correct** joins (only data before the prediction time) and **split by time or by entity** when rows are related. A **feature store** (Feast, or a managed one) keeps the same feature definitions for training and serving, which prevents train-serve skew.

- **Window features:** statistics over a time window.
- **Target leakage:** a feature that encodes the answer.
- **Point-in-time join:** attach only what was known then.
- **Feature store:** shared, versioned feature definitions.
- **Group split:** keep all rows of one entity in the same split.

<!-- flow: Events:chart|Aggregate windows:gear|Check for leakage:eye|Feature table:check -->
<!-- say: Raw events describe what happened. | Turn them into windowed features. | Make sure nothing uses information from the future. -->
<!-- ex: 4 -->
<!-- q: What is it called when a feature contains information not available at prediction time? | target ___ | leakage | It makes offline scores look too good. -->

<!-- simple: Features are the model's view of the world. -->
<!-- deep: Aggregates, ratios, time windows and text features. -->

### Data quality, privacy and governance
Quality is measured, not assumed. Track **completeness** (share of non-null values), **uniqueness**, **validity** (values pass the rules), **consistency**, **freshness** (data is as recent as it should be) and **volume** (row counts within the normal range). Set alerts for sudden changes and watch for **drift**, where the data in production slowly differs from the data the model was trained on.

**Privacy** is part of the design. Collect only what you need. Treat names, phone numbers, emails, ids, locations and health or financial details as personal data. **Pseudonymise** (replace identifiers with tokens) or **anonymise** where possible, remember that combinations of ordinary fields can re-identify people, **encrypt** data at rest and in transit, restrict access by role and keep an **audit log**. Know the rules that apply, such as the Nigeria Data Protection Act 2023 and the GDPR where it applies, and keep a record of purpose, retention and deletion. **Document datasets** with a datasheet: source, collection method, known biases, licence and intended use. These records protect people and your own project.

- **Data minimisation:** collect and keep only what you need.
- **Pseudonymisation:** replace direct identifiers with tokens.
- **Access control:** least privilege on data.
- **Data catalogue:** a searchable inventory of datasets and owners.
- **Datasheet:** a short document describing a dataset's origin, limits and use.

<!-- flow: Measure quality:chart|Alert on change:eye|Protect personal data:lock|Document the dataset:doc -->
<!-- say: Track completeness, freshness and volume. | Alert when they move. | Minimise and protect personal data, then document the dataset. -->
<!-- ex: 1 -->
<!-- q: What do you call replacing a direct identifier such as an email with a random token? | row['email'] = ___(row['email'])  # token | pseudonymise | The data can be re-linked only with a separate key. -->

<!-- simple: Quality is measured, protected and governed. -->
<!-- deep: Completeness, accuracy and freshness; privacy and access controls. -->

### Data contracts and schema changes
A **data contract** is an agreement between whoever produces a dataset and whoever uses it: the columns, their types, which may be empty, what the values mean and how often it is delivered. Without one, a producer renames a column and every model downstream breaks without anyone knowing why. Check the contract in code at ingestion. Plan for change: adding an optional column is usually safe (backward compatible), while renaming or removing a column, or changing its type, is breaking and needs a new version and a notice period. Keep the schema version with the data so a model can be traced to the exact shape it was trained on, and alert the producer when a check fails instead of silently fixing the data.

- **Contract:** columns, types, nullability, meaning and freshness.
- **Backward compatible:** adding an optional column.
- **Breaking:** renaming, removing or retyping a column.
- **Version:** store the schema version with every batch.

<!-- flow: Producer publishes schema:doc|Consumer checks contract:check|Change is versioned:gear|Failures alert the owner:eye -->
<!-- say: A contract says what columns and types a dataset promises. | Adding an optional column is safe, renaming one is breaking. | Store the schema version with the data so models can be traced. -->
<!-- ex: 5 -->
<!-- q: Renaming a column is a ___ change | change = '___'  # breaking or compatible | breaking | Consumers still expect the old name. -->

<!-- simple: A data contract is an agreement about the shape of data. -->
<!-- deep: Schema, meaning and change rules between producers and consumers. -->

## Commands and examples
### Idempotent incremental ingestion with a watermark
Running it twice loads each record once.
```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE source (id INTEGER PRIMARY KEY, updated_at TEXT, amount REAL);
CREATE TABLE raw_orders (id INTEGER PRIMARY KEY, updated_at TEXT, amount REAL);
CREATE TABLE watermark (name TEXT PRIMARY KEY, value TEXT);
INSERT INTO source VALUES (1, '2026-01-01', 10), (2, '2026-01-02', 20), (3, '2026-01-03', 30);
""")

def load_new():
    row = db.execute("SELECT value FROM watermark WHERE name='orders'").fetchone()
    last = row[0] if row else "0000-00-00"
    new = db.execute("SELECT id, updated_at, amount FROM source WHERE updated_at > ?", (last,)).fetchall()
    db.executemany("INSERT OR REPLACE INTO raw_orders VALUES (?,?,?)", new)   # upsert: safe to repeat
    if new:
        db.execute("INSERT OR REPLACE INTO watermark VALUES ('orders', ?)", (max(r[1] for r in new),))
    db.commit()
    return len(new)

print(load_new(), load_new())          # 3 then 0
db.execute("INSERT INTO source VALUES (4, '2026-01-04', 40)")
print(load_new(), db.execute("SELECT COUNT(*) FROM raw_orders").fetchone())
```

**Predict first.** What is the goal of this example: Idempotent incremental ingestion with a watermark? <details><summary>Check your prediction</summary>Running it twice loads each record once. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import sqlite3</code>
2. Read: <code>db = sqlite3.connect(&quot;:memory:&quot;)</code>
3. Read: <code>db.executescript(&quot;&quot;&quot;</code>
4. Read: <code>CREATE TABLE source (id INTEGER PRIMARY KEY, updated_at TEXT, amoun...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>sqlite3</code></details>

### Validation with quarantine
```python
import pandas as pd

df = pd.DataFrame({
    "id": [1, 2, 2, 4, 5],
    "age": [25, 400, 31, None, 29],
    "country": ["NG", "Nigeria", "NG", "GH", "XX"],
    "signup": ["2026-01-05", "2026-02-30", "2026-03-01", "2026-01-09", "2099-01-01"],
})
df["signup"] = pd.to_datetime(df["signup"], errors="coerce")
df["country"] = df["country"].replace({"Nigeria": "NG"})

rules = {
    "duplicate_id": df["id"].duplicated(keep="first"),
    "age_out_of_range": ~df["age"].between(0, 120),
    "bad_or_future_date": df["signup"].isna() | (df["signup"] > pd.Timestamp("2026-12-12")),
    "unknown_country": ~df["country"].isin(["NG", "GH", "KE"]),
}
bad = pd.DataFrame(rules).any(axis=1)
reasons = pd.DataFrame(rules).apply(lambda r: ",".join(r.index[r]), axis=1)
quarantine = df[bad].assign(reason=reasons[bad])
clean = df[~bad]
print(len(clean), "clean;", len(quarantine), "quarantined")
print(quarantine[["id", "reason"]])
```

**Predict first.** What is the goal of this example: Validation with quarantine? <details><summary>Check your prediction</summary>Validation with quarantine Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import pandas as pd</code>
2. Read: <code>&quot;id&quot;: &#91;1, 2, 2, 4, 5&#93;,</code>
3. Read: <code>&quot;age&quot;: &#91;25, 400, 31, None, 29&#93;,</code>
4. Read: <code>&quot;country&quot;: &#91;&quot;NG&quot;, &quot;Nigeria&quot;, &quot;NG&quot;, &quot;GH&quot;, &quot;XX&quot;&#93;,</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as pd
```
<details><summary>Check the blanks</summary><code>pandas</code></details>

### Preprocessing without leakage
```python
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(1)
df = pd.DataFrame({"x": np.r_[rng.normal(0, 1, 90), [50] * 10]})   # the last rows are a shifted tail
train, test = train_test_split(df, test_size=0.3, random_state=1)

right = StandardScaler().fit(train)             # learn mean and std from training only
wrong = StandardScaler().fit(df)                # peeks at the test rows
print("train-only mean:", round(float(right.mean_[0]), 2), " all-data mean:", round(float(wrong.mean_[0]), 2))
print("test scaled with train stats:", right.transform(test).mean().round(2))
```

**Predict first.** What is the goal of this example: Preprocessing without leakage? <details><summary>Check your prediction</summary>Preprocessing without leakage Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>import pandas as pd</code>
3. Read: <code>from sklearn.model_selection import train_test_split</code>
4. Read: <code>from sklearn.preprocessing import StandardScaler</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### A tiny ETL job and a Parquet write
Needs `pip install pyarrow` for Parquet. The transform is plain SQL, as it would be in dbt.
```python
import sqlite3
import pandas as pd

raw = pd.DataFrame({"user": ["a", "a", "b", "c"], "day": ["2026-01-01", "2026-01-02", "2026-01-01", "2026-01-03"], "spend": [10, 5, 7, 20]})
db = sqlite3.connect(":memory:")
raw.to_sql("raw_events", db, index=False)                  # E and L: land the raw copy
db.execute("""CREATE TABLE user_summary AS
              SELECT user, COUNT(*) AS days_active, SUM(spend) AS total_spend, ROUND(AVG(spend), 2) AS avg_spend
              FROM raw_events GROUP BY user""")             # T: transform in the warehouse
out = pd.read_sql("SELECT * FROM user_summary ORDER BY user", db)
print(out)
try:
    out.to_parquet("user_summary.parquet", index=False)
    print("wrote parquet", pd.read_parquet("user_summary.parquet").shape)
except ImportError:
    print("pyarrow not installed: skipping the parquet write")
```

**Predict first.** What is the goal of this example: A tiny ETL job and a Parquet write? <details><summary>Check your prediction</summary>Needs `pip install pyarrow` for Parquet. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import sqlite3</code>
2. Read: <code>import pandas as pd</code>
3. Read: <code>raw = pd.DataFrame({&quot;user&quot;: &#91;&quot;a&quot;, &quot;a&quot;, &quot;b&quot;, &quot;c&quot;&#93;, &quot;day&quot;: &#91;&quot;2026-01-...</code>
4. Read: <code>db = sqlite3.connect(&quot;:memory:&quot;)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>sqlite3</code></details>

### Point-in-time features
```python
import pandas as pd

events = pd.DataFrame({
    "user": ["a", "a", "a", "b", "b"],
    "ts": pd.to_datetime(["2026-01-01", "2026-01-05", "2026-01-20", "2026-01-02", "2026-01-30"]),
    "spend": [10, 20, 40, 5, 50],
})
labels = pd.DataFrame({"user": ["a", "b"], "cutoff": pd.to_datetime(["2026-01-10", "2026-01-10"]), "churned": [0, 1]})

m = events.merge(labels, on="user")
past = m[m["ts"] < m["cutoff"]]                                       # only information known before the cutoff
features = past.groupby("user").agg(n_events=("spend", "size"), total_spend=("spend", "sum")).reset_index()
print(labels.merge(features, on="user", how="left").fillna(0))
leaky = m.groupby("user").agg(total_spend_all=("spend", "sum"))       # includes the future: do not use
print(leaky)
```

**Predict first.** What is the goal of this example: Point-in-time features? <details><summary>Check your prediction</summary>Point-in-time features Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import pandas as pd</code>
2. Read: <code>&quot;user&quot;: &#91;&quot;a&quot;, &quot;a&quot;, &quot;a&quot;, &quot;b&quot;, &quot;b&quot;&#93;,</code>
3. Read: <code>&quot;ts&quot;: pd.to_datetime(&#91;&quot;2026-01-01&quot;, &quot;2026-01-05&quot;, &quot;2026-01-20&quot;, &quot;20...</code>
4. Read: <code>&quot;spend&quot;: &#91;10, 20, 40, 5, 50&#93;,</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as pd
```
<details><summary>Check the blanks</summary><code>pandas</code></details>

### Check a batch against a data contract
Compare incoming columns and types with a contract and classify the change as compatible or breaking.
```python
contract = {"version": 2, "columns": {"user_id": "int", "country": "str", "amount": "float"}, "optional": {"coupon": "str"}}

def check(batch_cols, contract):
    problems, notes = [], []
    for name, typ in contract["columns"].items():
        if name not in batch_cols: problems.append(f"missing column {name}")
        elif batch_cols[name] != typ: problems.append(f"{name} is {batch_cols[name]}, contract says {typ}")
    for name in batch_cols:
        if name not in contract["columns"] and name not in contract["optional"]:
            notes.append(f"new column {name} (compatible if optional)")
    return problems, notes

good = {"user_id": "int", "country": "str", "amount": "float", "coupon": "str"}
renamed = {"user_id": "int", "country_code": "str", "amount": "float"}
retyped = {"user_id": "str", "country": "str", "amount": "float", "channel": "str"}
for label, b in [("good", good), ("renamed column", renamed), ("retyped column", retyped)]:
    p, n = check(b, contract)
    print(f"{label}: {'OK' if not p else 'BREAKING'} {p} {n}")
```

**Predict first.** What is the goal of this example: Check a batch against a data contract? <details><summary>Check your prediction</summary>Compare incoming columns and types with a contract and classify the change as compatible or breaking. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>contract = {&quot;version&quot;: 2, &quot;columns&quot;: {&quot;user_id&quot;: &quot;int&quot;, &quot;country&quot;: ...</code>
2. Read: <code>problems, notes = &#91;&#93;, &#91;&#93;</code>
3. Read: <code>notes.append(f&quot;new column {name} (compatible if optional)&quot;)</code>
4. Read: <code>return problems, notes</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
problems, ___ = [], []
```
<details><summary>Check the blanks</summary><code>notes</code></details>

## Try it
### Lab 1: Build an idempotent loader
Goal: load new rows safely.
1. Create a source table and a destination with a watermark, as in the example.
2. Run the loader twice, then add a row and run it again.
3. Add a test that proves there are no duplicates.

**Verify:** the destination row count equals the source after any number of runs.

### Lab 2: Validate and quarantine
Goal: make bad data visible.
1. Take a messy CSV and write five validation rules.
2. Split it into clean and quarantined rows with reasons.
3. Report counts per reason.

**Verify:** nothing is dropped silently, and every rejected row has a reason.

### Lab 3: Find a leak
Goal: feel leakage.
1. Build a dataset where one feature is computed after the outcome.
2. Train a model with and without it and compare scores.
3. Rebuild the feature using a point-in-time cutoff.

**Verify:** the leaky model looks great offline and fails on a time-based split; the fixed one is honest.

### Lab 4: Convert CSV to partitioned Parquet
Goal: see the format gain.
1. Generate a large CSV (a million rows).
2. Write it to Parquet partitioned by date.
3. Compare file size and the time to read two columns.

**Verify:** Parquet is smaller and reads the two columns faster.

### Lab 5: A scheduled pipeline
Goal: automate it.
1. Wrap your steps in a script with logging of row counts.
2. Schedule it with cron or an orchestrator such as Airflow or Prefect locally.
3. Add an alert when the row count drops by more than half.

**Verify:** you can rerun a past date and get the same output.

## Common mistakes
- **Editing raw data in place** — you cannot rerun or audit → keep raw immutable and write outputs elsewhere.
- **Silently dropping bad rows** — problems stay hidden → quarantine with a reason and count them.
- **Fitting scalers on all the data** — test information leaks in → fit on training only, inside a pipeline.
- **Random splits for time or grouped data** — related rows land in both sets → split by time or by entity.
- **Non-idempotent loads** — retries duplicate data → use upserts, keys and watermarks.
- **Features that use the future** — offline results are fantasy → point-in-time joins.
- **Different preprocessing in training and serving** — train-serve skew → share one pipeline or feature store.
- **Collecting personal data "just in case"** — risk and legal exposure → minimise, pseudonymise, set retention.

## Security notes
- **Treat personal data as a liability** — minimise it, pseudonymise or anonymise it, encrypt at rest and in transit and limit access by role (see the Nigeria Data Protection Act 2023 and similar laws).
- **Never put real production data in notebooks, repos or chats** — use samples or synthetic data for development.
- **Keep credentials out of pipelines' code** — use a secret manager, not committed config ([Secrets Management](#secrets-mgmt)).
- **Validate untrusted input** — files and API data can be malformed or hostile; check types and sizes, and never build SQL from raw values.
- **Beware data poisoning** — attackers who can write to your sources can bias a model; track provenance, review unusual changes and restrict who can write.
- **Audit access and keep lineage** — know who read and changed what, and which data trained which model.

## Interview questions
**Q:** What is the difference between ETL and ELT?
**A:** ETL transforms data before loading it into the destination; ELT loads raw data first and transforms it inside the warehouse. ELT keeps the raw data and uses the warehouse's scale, so it is the common modern choice.

**Q:** What does it mean for a pipeline step to be idempotent, and why does it matter?
**A:** Running it again with the same input gives the same result and no duplicates. Retries and backfills are routine, so non-idempotent steps corrupt data.

**Q:** What is data leakage and how do you prevent it?
**A:** Using information at training time that will not exist at prediction time. I fit preprocessing on training data only, build features with point-in-time joins, split by time or entity and review each feature for how it would be known in production.

**Q:** Why is Parquet preferred over CSV for ML data?
**A:** It is columnar, typed and compressed, so files are smaller and reading a few columns is much faster. CSV has no types and must be parsed in full.

**Q:** How do you handle missing values?
**A:** I first learn why they are missing. Then I drop, impute with a statistic learned from training data, or add a missing-indicator feature, and I report how many were affected.

**Q:** What is train-serve skew?
**A:** A mismatch between how features are computed in training and in production. I prevent it with a shared preprocessing pipeline or a feature store, and by testing that the two produce identical values for the same input.

**Q:** How would you monitor data quality in production?
**A:** Track completeness, uniqueness, validity, freshness and volume per run, alert on thresholds and watch input distributions for drift against the training data.

**Q:** What would you do before using a scraped or third-party dataset?
**A:** Check its licence and terms, how it was collected, personal data content, known biases and whether I can reproduce or version it. I keep a datasheet for it.

**Q:** What checks belong at data ingestion?
**A:** Schema and type checks, null and range limits, duplicate detection, freshness and volume checks. A failing check should stop the pipeline and alert someone.

**Q:** Why version datasets?
**A:** A model is the result of code and data, so reproducing or debugging it needs the exact data used. Versioned snapshots and hashes make a model and its data traceable.

**Q:** What is a feature store for?
**A:** It serves the same computed features for training and for real-time prediction, which reduces training-serving skew and avoids duplicate work.

## Quiz
### Why keep the raw data untouched?
- [ ] To save disk space
- [x] So any cleaning bug can be fixed and the pipeline rerun from the original
- [ ] Because raw data is always correct
- [ ] To avoid validation
> Immutable raw data makes the pipeline reproducible and auditable.

### What makes a load idempotent?
- [ ] It is fast
- [x] Running it again gives the same result without duplicates
- [ ] It uses SQL
- [ ] It runs at night
> Upserts and watermarks are common techniques.

### On which data should a scaler be fitted?
- [ ] The whole dataset
- [ ] The test set
- [x] The training set only
- [ ] A random sample of production
> Then apply it unchanged to other splits.

### What is ELT?
- [ ] Transform before loading
- [x] Load raw data into the warehouse, then transform it there
- [ ] A kind of model
- [ ] A file format
> It keeps raw data and uses the warehouse's compute.

### Why is Parquet usually better than CSV for analytics and ML?
- [ ] It is human readable
- [x] It is columnar, typed and compressed, so reads are smaller and faster
- [ ] It is encrypted
- [ ] It has no schema
> Reading only the needed columns saves time and memory.

### Which is an example of target leakage?
- [ ] Using last month's average spend to predict next month's churn
- [x] Using a "days overdue" column that is filled in after a loan defaults
- [ ] Scaling numeric features
- [ ] Encoding a category
> The feature encodes the outcome itself.

### Why quarantine bad rows instead of dropping them?
- [ ] To make the table bigger
- [x] So problems can be counted, reviewed and fixed at the source
- [ ] To improve accuracy
- [ ] To avoid logging
> Silent drops hide data problems.

### What is train-serve skew?
- [ ] A slow GPU
- [x] Features computed differently in training than in production
- [ ] A type of overfitting
- [ ] A cloud region
> Share the pipeline or use a feature store to prevent it.

### Why use a point-in-time join?
- [ ] To speed up queries
- [x] To attach only information that was known before the prediction time
- [ ] To compress data
- [ ] To sort rows
> It prevents the future from leaking into features.

### Which practice best reduces privacy risk in a dataset?
- [ ] Collect everything in case it is useful
- [x] Collect only what you need and pseudonymise identifiers
- [ ] Email the file around
- [ ] Share one admin login
> Data minimisation and access control are the core habits.

### Recall (Python for AI): what is a DataFrame?
- [x] A labelled table
- [ ] A network
- [ ] A server
- [ ] A password
> A DataFrame is a table.

### Recall (AI Programming): what does SQL JOIN do?
- [ ] Deletes tables
- [ ] Sorts files
- [ ] Starts a server
- [x] Combines rows from tables
> JOIN combines tables.

### Recall (AI Math): why check data distributions?
- [ ] To save disk
- [ ] To speed Wi-Fi
- [ ] To rename files
- [x] To spot problems and skew
> Distributions reveal issues.

## Cheat sheet
| Stage | Practice | Tool or hint |
|---|---|---|
| Ingest | Keep raw immutable, use watermarks | Idempotent upserts |
| Validate | Explicit rules, quarantine bad rows | Great Expectations, Pandera |
| Preprocess | Fit on train only, use pipelines | scikit-learn `Pipeline` |
| Orchestrate | Small idempotent tasks, retries, alerts | Airflow, Dagster, Prefect |
| Transform | SQL models with tests | dbt |
| Store | Columnar, partitioned, versioned | Parquet, Delta, Iceberg |
| Features | Point-in-time, same for train and serve | Feature store |
| Split | By time or entity for related rows | `GroupKFold`, time split |
| Quality | Completeness, freshness, volume, drift | Alerts on thresholds |
| Privacy | Minimise, pseudonymise, encrypt, audit | Retention policy |

## Go deeper
- [Python for AI](#python-for-ai) before this one and [Machine Learning](#machine-learning) after.
- [Secrets Management](#secrets-mgmt) and [LLM & AI Application Security](#llm-security) for related controls.
- pandas documentation: https://pandas.pydata.org/docs/
- Apache Parquet: https://parquet.apache.org/docs/
- dbt documentation: https://docs.getdbt.com/
- Great Expectations: https://docs.greatexpectations.io/
- Google, Rules of Machine Learning: https://developers.google.com/machine-learning/guides/rules-of-ml
