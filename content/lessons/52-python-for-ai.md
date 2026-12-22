---
id: python-for-ai
title: "Python for AI: NumPy, Pandas, Matplotlib and scikit-learn"
group: AI Engineering
order: 52
level: beginner → intermediate
time: 20h
summary: The libraries you will use every single day to load, shape, plot and model data. NumPy for fast arrays, pandas for tables, Matplotlib for charts, scikit-learn for classic models and pipelines, Jupyter for experiments and the requests library for web APIs, all in one realistic workflow.
clear: true
---
## Overview
Python itself is slow at number crunching, but it is a wonderful glue. The libraries in this module do the heavy work in fast compiled code and give you a clean Python interface. Together they let you take a raw file, clean it, look at it, build a model and call an API, usually inside one notebook or script.

The six tools have clear roles. **NumPy** stores numbers in n-dimensional arrays and does maths on whole arrays at once. **Pandas** builds on NumPy and gives you labelled tables (DataFrames) for loading, cleaning and joining data. **Matplotlib** draws charts so you can see what the numbers are doing. **scikit-learn** provides classic machine learning models, preprocessing, pipelines and metrics with one consistent interface. **Jupyter Notebook** mixes code, output and notes for exploration. The **requests** library (or any HTTP client) calls web APIs, which is how you reach data and, later, language models.

The module follows one rule: analyse one real dataset end to end. The labs use a small dataset you can generate, so everything runs offline.

**You will be able to:**
- Use NumPy arrays and pandas tables, including cleaning, joins and summaries.
- Plot data and fit a scikit-learn model with its common interface.
- Use notebooks well and call HTTP APIs with requests.
- Handle files, dates, JSON and text with the standard library.

**Before you start:** You know basic Python ([AI Programming](#ai-programming)) and the command line ([Linux](#linux)).

## Why it matters
**Before:** a learner writes `for` loops over rows, waits minutes for what should take a second, and cannot tell if a chart is lying.

**After:** the learner vectorises the maths, uses pandas to clean and join tables in a few lines, plots the distribution before modelling, builds a scikit-learn pipeline that cannot leak test data and fetches fresh data from an API safely.

**Real-world example:** a product team asks which customers are likely to cancel. The analyst loads usage logs with pandas, joins them with billing data, plots the usage drop before cancellation, trains a baseline pipeline and reports precision and recall. The whole thing is 60 lines and rerunnable.

## Diagram
```mermaid
flowchart LR
    A[Raw data<br/>CSV, API, database] --> B[pandas<br/>load and clean]
    B --> C[NumPy<br/>arrays and maths]
    B --> D[Matplotlib<br/>look at it]
    C --> E[scikit-learn<br/>pipeline and model]
    D --> E
    E --> F[Metrics<br/>and a decision]
    G[requests<br/>web APIs] --> A
    H[Jupyter<br/>experiments] -.-> B
```
Data comes in through files or APIs, pandas cleans it, charts check it, NumPy and scikit-learn model it and metrics judge it.

## Core concepts
### NumPy: fast arrays
A NumPy **array** is a grid of numbers of one type stored in a compact block of memory. Operations on whole arrays run in compiled code, which is often tens to hundreds of times faster than a Python loop. This is called **vectorisation**: instead of looping, you write `a * 2 + b` and NumPy does it for every element at once.

Learn four things well. **Shape and dtype** (`a.shape`, `a.dtype`) tell you the size and number type; a `float32` array uses half the memory of `float64`, which matters for big models. **Indexing and slicing** (`a[0]`, `a[:, 1]`, `a[a > 0]`) select rows, columns and masks. **Broadcasting** lets arrays of different shapes combine when their trailing dimensions match or equal 1, so subtracting a row of column means from a matrix needs no loop. **Axis arguments** (`a.sum(axis=0)`) choose the direction of a reduction. Most NumPy bugs are shape bugs, so print shapes often.

- **`np.array`, `np.zeros`, `np.arange`, `np.linspace`:** make arrays.
- **`reshape`:** change shape without changing data.
- **`np.where`:** a vectorised if-else.
- **`np.random.default_rng(seed)`:** reproducible random numbers.
- **`@` operator:** matrix multiplication.

<!-- flow: Python loop:fire|Vectorise:gear|NumPy C code:code|Fast result:check -->
<!-- say: A Python loop handles one number at a time. | Vectorised code hands the whole array to NumPy. | Compiled code runs it much faster. -->
<!-- ex: 0 -->
<!-- q: Which method changes an array's shape without changing its data? | a.___(3, 4) | reshape | The name says it. -->

<!-- simple: A NumPy array is a fast grid of numbers of one type. -->
<!-- deep: Vectorised operations, shapes and broadcasting. -->

### Pandas: tables you can ask questions of
A pandas **DataFrame** is a table with labelled columns and an index, and each column is a **Series**. It reads data from CSV, Excel, JSON, SQL and Parquet in one line (`pd.read_csv`). Start every analysis with the same five calls: `df.head()`, `df.shape`, `df.info()` (types and missing values), `df.describe()` (summary statistics) and `df.isna().sum()` (missing per column).

Select with `df["col"]`, filter with boolean masks (`df[df["age"] > 30]`), and use `.loc` (by label) or `.iloc` (by position) for precise selection. Create new columns with expressions (`df["ratio"] = df["a"] / df["b"]`). Prefer vectorised column operations and `.str` and `.dt` helpers over looping over rows; looping with `iterrows` is slow. Watch for the **SettingWithCopy** warning, which means you may be changing a copy, not the original: use `.loc` or `.copy()`.

- **Dtypes:** numbers, strings (`object`/`string`), dates (`datetime64`), categories.
- **`pd.to_datetime`:** parse dates; always do this early.
- **`astype("category")`:** saves memory for repeated labels.
- **`read_csv` options:** `usecols`, `dtype`, `parse_dates` and `chunksize` for large files.
- **Parquet:** a compact, typed, fast file format, better than CSV for repeated use.

<!-- flow: CSV file:disk|read_csv:code|DataFrame:chart|Inspect with info:eye -->
<!-- say: A file holds the raw rows. | read_csv parses it into a DataFrame. | info and describe show types and gaps. -->
<!-- ex: 1 -->
<!-- q: Which method prints column types and the number of non-null values? | df.___() | info | It gives a compact overview. -->

<!-- simple: A DataFrame is a table you can ask questions of. -->
<!-- deep: Selecting, filtering and sorting rows and columns. -->

### Pandas: clean, join and summarise
Most of the time in a data project goes into cleaning. **Missing values:** count them, then decide to drop (`dropna`), fill with a constant, median or group statistic (`fillna`), or flag with an indicator column. **Duplicates:** `drop_duplicates`. **Types:** convert text numbers and dates. **Outliers:** look at them before removing; sometimes they are the interesting rows. **Text:** `.str.strip()`, `.str.lower()` and `.str.replace()` normalise labels so "Lagos " and "lagos" match.

To combine tables use `merge` (like a SQL join, with `how="left"` or `"inner"`) and `concat` (stack tables). To summarise use `groupby` with `agg`, and `pivot_table` for a cross-tab. Always check the row count after a merge: a many-to-many join silently multiplies rows. The `validate="m:1"` option makes pandas raise an error if the keys are not what you expect.

- **`groupby().agg()`:** count, mean and more by group.
- **`merge(..., validate=...)`:** catch accidental duplication.
- **`value_counts()`:** a quick frequency table.
- **`apply`:** a flexible but slow escape hatch; try vectorised options first.
- **`.copy()`:** make a safe independent copy.

<!-- flow: Messy table:bug|Fix types and gaps:gear|Join and group:chart|Tidy table:check -->
<!-- say: Real data has gaps, duplicates and wrong types. | Fix those first and check row counts. | Then join and summarise. -->
<!-- ex: 1 -->
<!-- q: Which merge option makes pandas raise an error if the join keys are not many-to-one? | df.merge(other, on='id', ___='m:1') | validate | It validates the relationship. -->

<!-- simple: Most of the time goes into cleaning. -->
<!-- deep: Missing values, duplicates, joins and group summaries. -->

### Matplotlib: look at the data
A chart catches problems numbers hide: a spike, a gap, two clusters, a column that is mostly zero. Matplotlib has two interfaces. The quick **pyplot** style (`plt.plot(...)`) is fine for exploration. The **object** style (`fig, ax = plt.subplots()` then `ax.plot(...)`) gives full control and is better for anything you will keep.

Choose the chart for the question. A **histogram** shows the distribution of one variable. A **scatter plot** shows the relationship between two. A **line chart** shows change over time. A **bar chart** compares categories. A **box plot** shows spread and outliers by group. Label axes with units, give each chart a title that states the point, and save figures with `fig.savefig("name.png", dpi=150, bbox_inches="tight")`. Plot the **training loss** and the **validation loss** during model training: the gap between them is the clearest sign of overfitting. Pandas can plot directly (`df["x"].hist()`) and Seaborn builds statistical charts on top of Matplotlib.

- **Figure and axes:** the canvas and the plot area.
- **`plt.subplots(1, 2)`:** several charts side by side.
- **Log scale:** `ax.set_yscale("log")` for data spanning orders of magnitude.
- **Colour:** use sparingly and keep charts readable for colour-blind viewers.
- **Avoid:** truncated axes that exaggerate differences, and 3D charts.

<!-- flow: Question:doc|Pick chart type:gear|Draw with Matplotlib:chart|Spot the pattern:eye -->
<!-- say: Start from the question you want answered. | Choose the chart type that fits it. | Draw it and read what it shows. -->
<!-- ex: 2 -->
<!-- q: Which Matplotlib call writes a figure to an image file? | fig.___("plot.png") | savefig | It is short for save figure. -->

<!-- simple: A chart catches problems numbers hide. -->
<!-- deep: Matplotlib line, bar, scatter and histogram plots. -->

### Scikit-learn: models with one interface
**Scikit-learn** gives classic models a single, consistent API. An **estimator** has `fit(X, y)` to learn and `predict(X)` to use. A **transformer** has `fit` and `transform` and prepares data, such as `StandardScaler` or `OneHotEncoder`. A **pipeline** chains transformers and a model into one object, so preprocessing is learned only from training data and applied identically to new data. This single feature prevents the most common beginner mistake, **data leakage**.

The standard workflow is: split with `train_test_split` (use `stratify=y` for classification), build a `Pipeline` or `ColumnTransformer` that handles numeric and categorical columns differently, evaluate with **cross-validation** (`cross_val_score`) on the training set, tune with `GridSearchCV` or `RandomizedSearchCV`, then score once on the test set. Report the right metric for the problem ([Machine Learning](#machine-learning) covers metrics), and always compare with a **dummy baseline** (`DummyClassifier`) so you know if the model is better than guessing. Save a trained pipeline with `joblib.dump`.

- **`train_test_split`:** a held-out test set.
- **`ColumnTransformer`:** different preprocessing per column group.
- **`Pipeline`:** preprocessing and model as one object.
- **`cross_val_score`:** an honest estimate of performance.
- **`joblib`:** save and load fitted objects (only load files you trust).

<!-- flow: Split data:gear|Pipeline fit on train:code|Cross-validate:chart|Test once:check -->
<!-- say: Split before any learning happens. | The pipeline learns scaling and the model from training data only. | Cross-validation estimates performance, and the test set is used once. -->
<!-- ex: 3 -->
<!-- q: Which scikit-learn object chains preprocessing steps and a model so they are fitted together? | make____(StandardScaler(), LogisticRegression()) | pipeline | It is a sequence of steps. -->

<!-- simple: Scikit-learn gives classic models one interface. -->
<!-- deep: fit, predict, score, pipelines and train/test splits. -->

### Jupyter notebooks, used well
A **notebook** is a document of code cells, outputs and text. It is excellent for exploration, teaching and sharing results, because you see the output next to the code. Its weakness is hidden state: cells can run out of order, and a notebook that works today may fail tomorrow after a restart. Treat a notebook like a lab bench, not a factory.

Good habits keep notebooks honest. **Restart the kernel and run all** before you trust a result. Put imports and settings in the first cell. Keep cells small and named by a heading. Move reusable code into a `.py` module and import it, so it can be tested and reused. Set random seeds. **Clear outputs and strip secrets** before committing, or use a tool such as `nbstripout`; notebooks store output, which can include data and keys. For a repeatable job, export the notebook to a script or run it with a tool like `papermill`. VS Code, JupyterLab and Google Colab all open the same `.ipynb` files.

- **Kernel:** the Python process behind the notebook.
- **Magic commands:** `%timeit`, `%matplotlib inline`.
- **Colab:** a hosted notebook with a free GPU tier, handy for learning.
- **`nbconvert`:** turn a notebook into a script or HTML.
- **Version control:** diff notebooks with care; consider Jupytext to keep a plain-text twin.

<!-- flow: Explore in cells:terminal|Move code to module:code|Restart and run all:gear|Trusted result:check -->
<!-- say: Explore quickly in cells. | Move reusable logic into a Python file. | Restart the kernel and run everything to prove it works. -->
<!-- ex: 4 -->
<!-- q: Which step proves a notebook does not depend on hidden state? | Restart the kernel and ___ all | run | It executes every cell in order. -->

<!-- simple: A notebook mixes code, output and text. Keep it tidy. -->
<!-- deep: Restart and run all, small cells and moving stable code into modules. -->

### Python APIs with requests
Data and models often arrive over **HTTP APIs**. The `requests` library (or `httpx`, which also supports async) sends a request and gives you the response. A request has a **method** (GET reads, POST sends data, PUT and DELETE change things), a **URL**, **headers** (such as authorisation and content type), optional **query parameters** and an optional **body**. A response has a **status code** (200 ok, 400 bad request, 401 not authorised, 404 not found, 429 too many requests, 500 server error) and a body, usually JSON that `response.json()` turns into Python data.

Write API code defensively. Always set a **timeout**, because the default is to wait forever. Call `response.raise_for_status()` so errors are not ignored. **Retry** transient errors (429, 502, 503) with **exponential backoff**, and respect rate limits and `Retry-After`. Read keys from environment variables and send them in headers, never in URLs. **Paginate** through large results. Cache responses you will reuse, so you do not pay or wait twice. The same habits apply later when you call language model APIs ([Large Language Models](#large-language-models)).

- **`requests.Session`:** reuse connections and shared headers.
- **`params=` and `json=`:** let the library encode the query and body for you.
- **Rate limits:** the number of calls allowed in a time window.
- **Idempotency:** safe to repeat; GET is, POST often is not.
- **`httpx.AsyncClient`:** many requests at once.

<!-- flow: Build request:code|Send with timeout:globe|Check status:eye|Parse JSON:check -->
<!-- say: Build the URL, headers and parameters. | Send it with a timeout so it cannot hang. | Check the status code before using the body. -->
<!-- ex: 5 -->
<!-- q: Which method on a requests response raises an exception for 4xx and 5xx status codes? | response.___() | raise_for_status | Call it right after the request. -->

<!-- simple: Data and models often arrive over HTTP. -->
<!-- deep: requests, status codes, timeouts, JSON and retries. -->

### Files, dates and text: pathlib, json, datetime and re
Most data work starts with messy files. **pathlib** gives paths as objects (`Path("data") / "raw.csv"`), so code works on any operating system and you can check `.exists()`, read text and list folders without string tricks. **json** converts between text and Python dictionaries and lists, and **csv** reads rows without you splitting on commas by hand. For dates, parse text into `datetime` objects with an explicit format and keep one time zone (usually UTC) inside your data; comparing dates stored as text is a common source of bugs. **Regular expressions** (`re`) pull patterns such as order ids or emails out of text; write them small, name the groups and test them on awkward examples. Always open files with an explicit encoding (`utf-8`) and close them with a `with` block.

- **pathlib:** paths as objects that work on any system.
- **json and csv:** read and write structured text safely.
- **datetime:** parse with a format, store in UTC.
- **re:** small patterns with named groups, tested on bad examples.

<!-- flow: Find the file:disk|Read it safely:doc|Parse dates and text:gear|Check the result:check -->
<!-- say: Use pathlib so paths work everywhere. | Parse dates with an explicit format and keep one time zone. | Test a regular expression on awkward input before you trust it. -->
<!-- ex: 5 -->
<!-- q: Open files with an explicit ___ such as utf-8 | open("data.txt", encoding="___") | utf-8 | Different systems have different default encodings. -->

<!-- simple: Real data starts as messy files. -->
<!-- deep: pathlib, json, datetime and re for everyday tasks. -->

## Commands and examples
### NumPy: vectorise and broadcast
```python
import time
import numpy as np

a = np.arange(1_000_000, dtype=np.float64)

t = time.perf_counter(); loop = sum(x * 2 + 1 for x in a); t_loop = time.perf_counter() - t
t = time.perf_counter(); vec = (a * 2 + 1).sum();            t_vec = time.perf_counter() - t
print(np.isclose(loop, vec), f"loop {t_loop:.3f}s, vectorised {t_vec:.5f}s")

X = np.array([[1.0, 200.0], [2.0, 220.0], [3.0, 180.0]])
standardised = (X - X.mean(axis=0)) / X.std(axis=0)     # broadcasting: (3,2) minus (2,)
print(standardised.round(2))
print(X.shape, X.reshape(2, 3).shape, X.astype(np.float32).dtype)
```

**Predict first.** What is the goal of this example: NumPy: vectorise and broadcast? <details><summary>Check your prediction</summary>NumPy: vectorise and broadcast Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import time</code>
2. Read: <code>import numpy as np</code>
3. Read: <code>a = np.arange(1_000_000, dtype=np.float64)</code>
4. Read: <code>t = time.perf_counter(); loop = sum(x * 2 + 1 for x in a); t_loop =...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>time</code></details>

### Pandas: inspect, clean, merge and summarise
```python
import pandas as pd

users = pd.DataFrame({"id": [1, 2, 3, 3], "city": ["Jos ", "lagos", "Kaduna", "Kaduna"], "age": [24, None, 31, 31]})
orders = pd.DataFrame({"user_id": [1, 1, 2, 3], "amount": [20.0, 35.0, 10.0, 12.5]})

users = users.drop_duplicates()
users["city"] = users["city"].str.strip().str.title()
users["age"] = users["age"].fillna(users["age"].median())
print(users.info())

merged = orders.merge(users, left_on="user_id", right_on="id", how="left", validate="m:1")
print(merged.groupby("city")["amount"].agg(["count", "sum", "mean"]).round(2))
print(merged["city"].value_counts())
```

**Predict first.** What is the goal of this example: Pandas: inspect, clean, merge and summarise? <details><summary>Check your prediction</summary>Pandas: inspect, clean, merge and summarise Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import pandas as pd</code>
2. Read: <code>users = pd.DataFrame({&quot;id&quot;: &#91;1, 2, 3, 3&#93;, &quot;city&quot;: &#91;&quot;Jos &quot;, &quot;lagos&quot;,...</code>
3. Read: <code>orders = pd.DataFrame({&quot;user_id&quot;: &#91;1, 1, 2, 3&#93;, &quot;amount&quot;: &#91;20.0, 35...</code>
4. Read: <code>users = users.drop_duplicates()</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as pd
```
<details><summary>Check the blanks</summary><code>pandas</code></details>

### Matplotlib: a clear chart saved to a file
```python
import matplotlib
matplotlib.use("Agg")                  # draw without a screen
import matplotlib.pyplot as plt
import numpy as np

rng = np.random.default_rng(0)
data = np.r_[rng.normal(50, 5, 500), rng.normal(80, 5, 200)]    # two groups hidden in one column

fig, ax = plt.subplots(figsize=(6, 3.5))
ax.hist(data, bins=30, color="#1264c4")
ax.set_title("Response time has two clusters")
ax.set_xlabel("milliseconds")
ax.set_ylabel("requests")
fig.savefig("hist.png", dpi=150, bbox_inches="tight")
print("saved hist.png", round(float(data.mean()), 1), round(float(np.median(data)), 1))
```

**Predict first.** What is the goal of this example: Matplotlib: a clear chart saved to a file? <details><summary>Check your prediction</summary>Matplotlib: a clear chart saved to a file Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import matplotlib</code>
2. Read: <code>matplotlib.use(&quot;Agg&quot;)                  # draw without a screen</code>
3. Read: <code>import matplotlib.pyplot as plt</code>
4. Read: <code>import numpy as np</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>matplotlib</code></details>

### Scikit-learn: preprocessing and a model in one pipeline
```python
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

rng = np.random.default_rng(0)
n = 600
df = pd.DataFrame({
    "tenure": rng.integers(1, 60, n),
    "monthly": rng.normal(50, 15, n).round(2),
    "plan": rng.choice(["basic", "plus", "pro"], n),
})
churn_logit = -0.05 * df["tenure"] + 0.03 * df["monthly"] + (df["plan"] == "basic") * 0.8
df["churn"] = (rng.random(n) < 1 / (1 + np.exp(-churn_logit))).astype(int)

X, y = df.drop(columns="churn"), df["churn"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=0, stratify=y)

prep = ColumnTransformer([("num", StandardScaler(), ["tenure", "monthly"]), ("cat", OneHotEncoder(handle_unknown="ignore"), ["plan"])])
model = Pipeline([("prep", prep), ("clf", RandomForestClassifier(n_estimators=100, random_state=0))])
baseline = Pipeline([("prep", prep), ("clf", DummyClassifier(strategy="most_frequent"))])

print("baseline:", cross_val_score(baseline, X_train, y_train, cv=5).mean().round(3))
print("model:   ", cross_val_score(model, X_train, y_train, cv=5).mean().round(3))
model.fit(X_train, y_train)
print("test accuracy:", round(model.score(X_test, y_test), 3))
```

**Predict first.** What is the goal of this example: Scikit-learn: preprocessing and a model in one pipeline? <details><summary>Check your prediction</summary>Scikit-learn: preprocessing and a model in one pipeline Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>import pandas as pd</code>
3. Read: <code>from sklearn.compose import ColumnTransformer</code>
4. Read: <code>from sklearn.dummy import DummyClassifier</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### A notebook workflow in the terminal
Commands for a fresh machine. Versions are not pinned here; pin yours in `requirements.txt`.
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install jupyterlab pandas numpy matplotlib scikit-learn nbstripout
nbstripout --install                      # strip notebook outputs before every commit
jupyter lab                               # opens the browser; stop with Ctrl-C
jupyter nbconvert --to script analysis.ipynb
```

**Predict first.** What is the goal of this example: A notebook workflow in the terminal? <details><summary>Check your prediction</summary>Commands for a fresh machine. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>python3 -m venv .venv &amp;&amp; source .venv/bin/activate</code>
2. Read: <code>pip install jupyterlab pandas numpy matplotlib scikit-learn nbstripout</code>
3. Read: <code>nbstripout --install                      # strip notebook outputs ...</code>
4. Read: <code>jupyter lab                               # opens the browser; stop...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
python3 -m ___ .venv && source .venv/bin/activate
```
<details><summary>Check the blanks</summary><code>venv</code></details>

### Calling an API safely with requests
This example starts a tiny local server so it runs offline. Replace the URL and add the key from the environment to call a real service. Needs `pip install requests`.
```python
import json
import threading
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

import requests

calls = {"n": 0}

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        calls["n"] += 1
        if calls["n"] == 1:                                  # first call fails, like a busy server
            self.send_response(503); self.end_headers(); return
        body = json.dumps({"items": [1, 2, 3]}).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.end_headers()
        self.wfile.write(body)
    def log_message(self, *a): pass

server = HTTPServer(("127.0.0.1", 8799), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()

def get_json(url, tries=4):
    for attempt in range(tries):
        r = requests.get(url, timeout=5)                     # always set a timeout
        if r.status_code in (429, 502, 503):                 # retry transient errors with backoff
            time.sleep(0.1 * 2 ** attempt); continue
        r.raise_for_status()
        return r.json()
    raise RuntimeError("gave up")

print(get_json("http://127.0.0.1:8799/data"), "after", calls["n"], "calls")
server.shutdown()
```

**Predict first.** What is the goal of this example: Calling an API safely with requests? <details><summary>Check your prediction</summary>This example starts a tiny local server so it runs offline. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import json</code>
2. Read: <code>import threading</code>
3. Read: <code>import time</code>
4. Read: <code>from http.server import BaseHTTPRequestHandler, HTTPServer</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>json</code></details>

### Files, dates and text with the standard library
Write a small file, read it back with pathlib, parse dates with an explicit format and pull ids out of text.
```python
import json, re, tempfile
from datetime import datetime, timezone
from pathlib import Path

with tempfile.TemporaryDirectory() as d:
    path = Path(d) / "orders.json"
    rows = [{"id": "ORD-1042", "when": "2026-03-05 14:30", "note": "refund for ORD-0999"},
            {"id": "ORD-1043", "when": "2026-03-06 09:05", "note": "express shipping"}]
    path.write_text(json.dumps(rows, indent=2), encoding="utf-8")
    loaded = json.loads(path.read_text(encoding="utf-8"))
    print("file exists:", path.exists(), "rows:", len(loaded))

for r in loaded:
    r["when"] = datetime.strptime(r["when"], "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc)
gap = loaded[1]["when"] - loaded[0]["when"]
print("hours between orders:", round(gap.total_seconds() / 3600, 1))

pattern = re.compile(r"ORD-(?P<num>\d{4})")
print("order numbers mentioned:", [m.group("num") for r in loaded for m in pattern.finditer(r["note"])])
```

**Predict first.** What is the goal of this example: Files, dates and text with the standard library? <details><summary>Check your prediction</summary>Write a small file, read it back with pathlib, parse dates with an explicit format and pull ids out of text. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import json, re, tempfile</code>
2. Read: <code>from datetime import datetime, timezone</code>
3. Read: <code>from pathlib import Path</code>
4. Read: <code>path = Path(d) / &quot;orders.json&quot;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, re, tempfile
```
<details><summary>Check the blanks</summary><code>json</code></details>

## Try it
### Lab 1: One dataset, end to end
Goal: raw file to model in one notebook.
1. Choose a small CSV (or generate one like the scikit-learn example) and load it with pandas.
2. Run `head`, `info`, `describe` and `isna().sum()` and write down three things you notice.
3. Clean it, plot two charts, build a pipeline and report the cross-validation score against a dummy baseline.

**Verify:** your model beats the baseline, or you can explain why it does not.

### Lab 2: Kill a loop
Goal: feel vectorisation.
1. Write a loop that computes a value for each of 1,000,000 numbers.
2. Rewrite it with NumPy and time both.
3. Record the speedup.

**Verify:** both give the same total, and the NumPy version is far faster.

### Lab 3: A merge that goes wrong
Goal: catch silent row multiplication.
1. Make two tables where the key is duplicated in one of them.
2. Merge them and compare row counts before and after.
3. Add `validate="m:1"` and read the error.

**Verify:** you can explain why the row count changed and how validation prevents it.

### Lab 4: Honest notebook
Goal: a notebook that survives a restart.
1. Move your cleaning code into a `.py` file and import it.
2. Restart the kernel and run all cells.
3. Add `nbstripout` and commit without outputs.

**Verify:** a fresh clone runs top to bottom with no manual steps and no stored outputs.

### Lab 5: A resilient API client
Goal: handle failure on purpose.
1. Adapt the requests example to call a public API of your choice.
2. Add a timeout, `raise_for_status`, retries with backoff and a cache of responses on disk.

**Verify:** unplugging the network gives a clear error within seconds, not a hang.

## Common mistakes
- **Looping over rows in pandas or NumPy** — slow → use vectorised operations.
- **Fitting a scaler or encoder on all the data** — leakage → fit inside a pipeline on training data only.
- **Merging without checking row counts** — duplicated keys multiply rows → use `validate` and print shapes.
- **Changing a slice and hitting SettingWithCopy** — silent bugs → use `.loc` or `.copy()`.
- **Charts with truncated axes or no labels** — they mislead → label axes and start bars at zero.
- **Reporting accuracy without a baseline** — a model that always says "no" can score 95% on rare events → compare with a dummy model.
- **Hidden notebook state** — it only works in the order you happened to run it → restart and run all.
- **Requests with no timeout or retry** — a script hangs or fails on one blip → set a timeout and back off on transient errors.

## Security notes
- **Never commit notebook outputs with data or keys** — outputs can contain personal data, tokens and file paths; strip them (`nbstripout`).
- **Do not load untrusted pickle or joblib files** — loading can run attacker code; only load files you created or verified.
- **Keep API keys out of code and URLs** — use environment variables and headers; URLs end up in logs.
- **Validate and limit data from APIs** — treat responses as untrusted input; check types and sizes before use.
- **Respect licences and terms** — check data and API terms before collecting or redistributing; avoid scraping where it is not allowed.
- **Pin and audit dependencies** — notebooks install many packages; use a lock file and an audit tool ([Software Supply Chain Security](#supply-chain)).

## Interview questions
**Q:** Why is NumPy faster than a Python loop?
**A:** Arrays are stored in a contiguous block of one type and operations run in compiled code across the whole array, avoiding Python's per-item overhead.

**Q:** What is broadcasting?
**A:** The rule that lets NumPy combine arrays of different shapes by stretching dimensions of size 1 (or missing leading dimensions), so you can subtract a vector of column means from a matrix without a loop.

**Q:** How do you avoid data leakage in scikit-learn?
**A:** Split first and put preprocessing inside a Pipeline so scalers and encoders are fitted only on the training data. With cross-validation the pipeline is refitted inside each fold.

**Q:** What do you check first when you load a new dataset?
**A:** Shape, column types, missing values, duplicates, summary statistics and a few plots. Then I check how the data was collected and whether the target is balanced.

**Q:** How do you handle missing values?
**A:** I look at why they are missing first. Depending on that I drop rows, fill with a median or group value, or add an indicator column, and I do it inside the pipeline so it is learned from training data.

**Q:** What are the risks of a notebook in production?
**A:** Hidden state, no tests, outputs with secrets and hard-to-review diffs. I move reusable code into modules, restart and run all before trusting results and strip outputs before committing.

**Q:** How would you call a flaky API reliably?
**A:** Set a timeout, check the status, retry transient errors with exponential backoff and respect rate limits, cache results and keep the key in an environment variable.

**Q:** When would you not use pandas?
**A:** When the data does not fit in memory (use chunks, a database, Polars or Spark), or when it is a streaming pipeline with strict latency.

**Q:** What is vectorisation and why does it matter?
**A:** It applies an operation to a whole array in compiled code instead of looping in Python, which is far faster and shorter. In NumPy and pandas I avoid row loops where an array operation exists.

**Q:** How do you handle missing values in pandas?
**A:** I first measure how many there are and why they are missing, then drop, fill or flag them depending on the feature. Any fill statistic must be learned on the training split only.

**Q:** What does a scikit-learn Pipeline protect against?
**A:** It chains preprocessing and the model so each step is fitted only on the training fold during cross-validation, which prevents leakage and keeps training and prediction steps identical.

**Q:** How do you make a notebook result reproducible?
**A:** Fix random seeds, record library versions and the data version, keep cells runnable top to bottom and move reusable code into modules.

## Quiz
### What is vectorisation?
- [ ] Converting text to vectors
- [x] Applying an operation to a whole array at once instead of looping in Python
- [ ] Drawing vector graphics
- [ ] Splitting data
> It moves the loop into fast compiled code.

### What does broadcasting do?
- [ ] Sends data over a network
- [x] Lets arrays of different shapes combine by stretching size-1 dimensions
- [ ] Copies data to disk
- [ ] Sorts rows
> It is how you subtract column means from a matrix without a loop.

### What does `df.merge(other, on="id", validate="m:1")` protect you from?
- [ ] Slow queries
- [x] Accidentally multiplying rows because the key is duplicated on the right side
- [ ] Missing columns
- [ ] Wrong types
> It raises an error if the relationship is not many-to-one.

### Why use a scikit-learn Pipeline?
- [ ] It makes charts
- [x] It fits preprocessing and the model together on training data only and applies them identically later
- [ ] It saves memory
- [ ] It replaces cross-validation
> This prevents leakage.

### Why compare a model with a dummy baseline?
- [ ] Dummy models are faster
- [x] To check the model does better than a trivial rule such as always predicting the most common class
- [ ] To skip evaluation
- [ ] To change the dataset
> On imbalanced data, high accuracy can mean nothing.

### What should you do before trusting a notebook result?
- [ ] Add more outputs
- [x] Restart the kernel and run all cells from the top
- [ ] Close the browser
- [ ] Increase the font
> It proves the result does not depend on hidden state.

### What does `response.raise_for_status()` do?
- [ ] Retries the call
- [x] Raises an exception if the status code is 4xx or 5xx
- [ ] Parses JSON
- [ ] Closes the connection
> It stops errors from being silently ignored.

### Which status code usually means "too many requests, slow down"?
- [ ] 200
- [ ] 404
- [x] 429
- [ ] 301
> Back off and honour `Retry-After` if present.

### Why is `.iterrows()` usually a poor choice?
- [ ] It deletes rows
- [x] It loops in Python row by row and is much slower than vectorised column operations
- [ ] It changes the index
- [ ] It needs a GPU
> Prefer vectorised expressions or `groupby`.

### Why is loading an untrusted pickle file dangerous?
- [ ] It is too slow
- [x] It can execute arbitrary code while loading
- [ ] It deletes your notebook
- [ ] It changes dtypes
> Only load serialised objects from sources you trust.

### Recall (AI Programming): which structure maps keys to values?
- [x] dict
- [ ] list only
- [ ] int
- [ ] None
> A dict maps keys to values.

### Recall (Scripting): what does a virtual environment do?
- [ ] Speeds the CPU
- [x] Isolates dependencies
- [ ] Deletes files
- [ ] Hides code
> It isolates packages.

### Recall (AI Math): what is a vector?
- [ ] A single picture
- [ ] A server
- [ ] A password
- [x] An ordered list of numbers
> A vector is a list of numbers.

## Cheat sheet
| Tool | Task | Snippet |
|---|---|---|
| NumPy | Standardise columns | `(X - X.mean(0)) / X.std(0)` |
| NumPy | Boolean filter | `a[a > 0]` |
| pandas | First look | `df.head(); df.info(); df.describe()` |
| pandas | Missing values | `df.isna().sum()`, `df.fillna(...)` |
| pandas | Join safely | `a.merge(b, on="id", how="left", validate="m:1")` |
| pandas | Summarise | `df.groupby("k")["v"].agg(["count", "mean"])` |
| Matplotlib | Save chart | `fig.savefig("x.png", dpi=150, bbox_inches="tight")` |
| scikit-learn | Split | `train_test_split(X, y, stratify=y, random_state=0)` |
| scikit-learn | Pipeline | `make_pipeline(StandardScaler(), model)` |
| scikit-learn | Score | `cross_val_score(pipe, X, y, cv=5)` |
| Jupyter | Strip outputs | `nbstripout --install` |
| requests | Safe call | `requests.get(url, timeout=5).raise_for_status()` |

## Go deeper
- [Programming Basics for AI](#ai-programming) before this one and [Data Engineering for AI](#ai-data-engineering) after.
- NumPy user guide: https://numpy.org/doc/stable/user/index.html
- pandas user guide: https://pandas.pydata.org/docs/user_guide/index.html
- Matplotlib tutorials: https://matplotlib.org/stable/tutorials/index.html
- scikit-learn getting started: https://scikit-learn.org/stable/getting_started.html
- Requests documentation: https://requests.readthedocs.io/
- Jupyter documentation: https://docs.jupyter.org/
