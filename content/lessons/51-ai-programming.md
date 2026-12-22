---
id: ai-programming
title: "Programming Basics for AI Engineers"
group: AI Engineering
order: 51
level: beginner → intermediate
time: 18h
summary: The engineering skills an AI engineer needs before touching models. Python that is typed, tested and organised, SQL for the data, data structures and Big-O for efficiency, object-oriented design for reusable code, Git for collaboration and the Linux command line for the machines where models run.
clear: true
---
## Overview
Most of an AI engineer's day is ordinary software work: reading data, cleaning it, calling services, writing tests and keeping a project tidy. Models are one part of a larger program. Engineers who skip these basics produce notebooks that run once, on one laptop, and break when anyone else touches them.

This module covers the six skills that cover most daily work: **Python**, **SQL**, **data structures and algorithms**, **object-oriented programming**, **Git and GitHub** and the **Linux command line**. It also adds **testing**, because a model pipeline without tests fails silently. Git and Linux are taught in depth in Git & GitHub and Linux, so here you get the AI-specific view: what to commit and what not to, and which commands matter on a GPU machine.

The rule of this module is "build small projects, not just tutorials". Each lab ends with something you can put in a repository and show.

**You will be able to:**
- Write daily Python and organise a project with tests.
- Query data with SQL.
- Choose data structures and read Big-O.
- Use OOP, Git and the Linux command line for AI work.

**Before you start:** You know basic Python ([Scripting](#scripting)), Git ([Git](#git)) and Linux ([Linux](#linux)).

## Why it matters
**Before:** a learner has a notebook with 40 cells run out of order, a hard-coded file path, a copied API key and no way to rerun it next week.

**After:** the learner has a small package with functions that have type hints, a test that passes in CI, a database query that fetches exactly the rows needed, a clean Git history and a script that runs on a remote Linux server.

**Real-world example:** a data scientist hands over a model. The engineer's first job is to turn a notebook into a repeatable command with pinned dependencies and tests. Nothing about the model changes, but now it can be deployed, reviewed and fixed.

## Diagram
```mermaid
flowchart TD
    A[Python<br/>logic] --> E[A small project]
    B[SQL<br/>data access] --> E
    C[Data structures<br/>and Big-O] --> A
    D[OOP<br/>clean design] --> A
    F[Tests<br/>pytest] --> E
    G[Git and GitHub<br/>history, review] --> E
    H[Linux CLI<br/>run anywhere] --> E
```
Everything feeds one small, tested, version-controlled project that runs on any Linux machine.

## Core concepts
### Python you will use every day
Python is the main language of AI because its libraries (NumPy, pandas, PyTorch, scikit-learn) are written for it and because it reads close to plain English. Know the core well: **functions** with default and keyword arguments, **lists, dicts, sets and tuples**, **comprehensions** for compact loops, **generators** for streaming large data without loading it all, **exceptions** for handling failure and **context managers** (`with open(...)`) for cleaning up files and connections.

Three habits make Python code reliable. First, use **virtual environments** so each project has its own pinned packages. Second, add **type hints** (`def clean(text: str) -> str`) so tools and teammates know what goes in and out. Third, keep **configuration out of code**: read paths, keys and settings from environment variables, never from hard-coded strings. A notebook is fine for exploring, but anything you want to rerun should live in a `.py` file with a `main()` function.

- **Virtual environment:** an isolated set of packages for one project (`python -m venv .venv`).
- **`requirements.txt` or `pyproject.toml`:** the list of dependencies with versions.
- **Generators and `yield`:** produce items one at a time to save memory.
- **f-strings:** readable string formatting.
- **`pathlib`:** safe, portable file paths.

<!-- flow: Raw script:code|Functions and types:gear|Config from env:lock|Repeatable run:check -->
<!-- say: Start from a script that works once. | Split it into typed functions. | Move paths and keys into environment variables. -->
<!-- ex: 0 -->
<!-- q: Which keyword lets a Python function produce values one at a time instead of building a whole list? | def rows(): ___ line | yield | It turns the function into a generator. -->

<!-- simple: Python is the main AI language because its libraries do the heavy work. -->
<!-- deep: Functions, comprehensions, modules and virtual environments. -->

### Types, tests and project layout
A project that is easy to change has three things: a clear folder layout, type hints and tests. A common layout is `src/yourpackage/` for code, `tests/` for tests, `data/` (ignored by Git) for files, a `README.md` that says how to run it and a `pyproject.toml` for dependencies. Keep notebooks in a `notebooks/` folder and move reusable code out of them into the package.

**Tests** check that a function still does what you think after you change it. With **pytest**, a test is a function whose name starts with `test_` and that uses plain `assert`. In AI projects, test the boring parts hard: text cleaning, feature code, data validation and the shape of model outputs. Exact accuracy is hard to test, but you can test that a trained model beats a trivial baseline on a small fixed sample, and that a function never returns `nan`. Run tests automatically on every push in CI ([CI/CD & GitHub Actions](#cicd)).

- **Unit test:** checks one small function.
- **Fixture:** shared setup for tests, such as a small sample dataframe.
- **Mocking:** replace a slow or paid service (such as an LLM call) with a fake in tests.
- **Linting and formatting:** `ruff` and `black` keep style consistent without arguments.
- **Type checking:** `mypy` or `pyright` catch mismatched types before running.

<!-- flow: Write function:code|Write test:doc|Run pytest:gear|CI keeps it green:check -->
<!-- say: Write a small function with types. | Write a test that states what it must do. | Run pytest locally. | CI reruns it on every push. -->
<!-- ex: 1 -->
<!-- q: Which testing tool finds functions named test_* and uses plain assert? | python -m ___ | pytest | It is the most popular Python test runner. -->

<!-- simple: Easy-to-change projects have layout, types and tests. -->
<!-- deep: Folders, type hints and pytest. -->

### SQL for relational data
Much real-world data lives in relational databases, so SQL is a core skill. A table has rows and columns; **SELECT** chooses columns, **WHERE** filters rows, **GROUP BY** with aggregates (`COUNT`, `SUM`, `AVG`) summarises, and **JOIN** combines tables on a key. **HAVING** filters groups after aggregation. **Window functions** (`ROW_NUMBER()`, `SUM() OVER (...)`) compute running totals and rankings without collapsing rows, and are common in feature engineering.

Know the join types: **INNER** keeps only matches, **LEFT** keeps every left row, and unmatched ones get nulls. Know why **indexes** make lookups fast but slow writes, how to read a query plan with `EXPLAIN`, and why you should never build SQL by pasting user input into a string. **Parameterised queries** (`?` placeholders) stop SQL injection and are the default in every driver.

- **Primary and foreign key:** identify a row, and point to a row in another table.
- **NULL:** unknown; comparisons need `IS NULL`, not `= NULL`.
- **CTE (`WITH`):** a named temporary result that makes long queries readable.
- **Normalisation:** store each fact once; joins bring them together.
- **Transaction:** a group of changes that all succeed or all roll back.

<!-- flow: Tables:db|JOIN on key:gear|GROUP BY and aggregate:chart|Result rows:check -->
<!-- say: Data is split across related tables. | A join combines them on a shared key. | Aggregates summarise by group. -->
<!-- ex: 2 -->
<!-- q: Which SQL clause combines rows from two tables on a matching key? | SELECT * FROM a ___ b ON a.id = b.a_id | JOIN | It is also what you use for INNER and LEFT variants. -->

<!-- simple: Much real data lives in relational databases. -->
<!-- deep: SELECT, JOIN, GROUP BY and indexes. -->

### Data structures and Big-O
The right data structure turns a slow program into a fast one. A **list** is ordered and fast to index but slow to search. A **dict** (hash map) finds a value by key in constant time on average. A **set** tests membership quickly and removes duplicates. A **heap** gives the smallest or largest item fast, which is how you keep the top-k results. A **deque** is a queue with fast adds and removals at both ends. **Trees** keep sorted data and organise hierarchies; **graphs** model networks.

**Big-O notation** describes how cost grows with input size. `O(1)` is constant, `O(log n)` grows slowly (binary search), `O(n)` grows in step with the input, `O(n log n)` is good sorting, and `O(n²)` (a loop inside a loop) becomes painful when the input grows a hundredfold. In AI work this shows up as "checking every item against every other item" (a similarity matrix) and as memory limits. The practical rule: if a loop searches a list inside another loop, replace the list with a set or dict.

- **Hash map:** key to value in about `O(1)`.
- **Binary search:** `O(log n)` on sorted data.
- **Sorting:** `O(n log n)`; Python's `sorted` is fast and stable.
- **Space complexity:** how much memory an approach needs.
- **Amortised cost:** the average cost over many operations.

<!-- flow: Slow loop in loop:fire|Spot the lookup:eye|Use a set or dict:gear|Fast:check -->
<!-- say: A list lookup inside a loop is slow. | Find the repeated search. | Replace the list with a set or dict. -->
<!-- ex: 3 -->
<!-- q: Which built-in type gives fast membership tests and removes duplicates? | seen = ___() | set | Its name is the mathematical term. -->

<!-- simple: The right data structure turns a slow program into a fast one. -->
<!-- deep: Lists, dicts, sets and Big-O costs. -->

### Algorithms you will meet
You do not need to memorise hundreds of algorithms, but you will meet a handful again and again. **Sorting and searching** underlie ranking and lookup. **Recursion and dynamic programming** solve problems made of smaller copies of themselves (edit distance between strings is a classic, used in fuzzy matching). **Greedy** methods take the best local choice; **divide and conquer** splits a problem in two. **Graph algorithms** (breadth-first search, depth-first search, shortest paths, topological sort) describe dependency ordering, such as the order of pipeline steps. **Hashing** underlies deduplication and checksums. **Approximate nearest neighbour search** is the algorithm behind vector databases ([AI Frameworks and Vector Databases](#ai-frameworks-vector-databases)).

A good habit when a program is slow: measure first. Use `time.perf_counter()` or the `cProfile` module to find the real bottleneck, then fix that. Rewriting code that is not the bottleneck wastes effort and adds bugs.

- **Topological sort:** order tasks so each comes after the tasks it depends on.
- **Dynamic programming:** store answers to subproblems so they are computed once.
- **Edit distance:** the minimum number of changes to turn one string into another.
- **Hash:** a fixed-size fingerprint of data.
- **Profiling:** measuring where time and memory go.

<!-- flow: Problem:doc|Choose algorithm:gear|Measure with profiler:chart|Fix the bottleneck:check -->
<!-- say: Describe the problem as a known shape. | Choose the matching algorithm or data structure. | Measure before and after. -->
<!-- ex: 3 -->
<!-- q: Which module measures where a Python program spends its time? | python -m ___ script.py | cProfile | It profiles function calls. -->

<!-- simple: You will meet a handful of algorithms again and again. -->
<!-- deep: Sorting, searching and graph traversal. -->

### Object-oriented programming and clean design
**Classes** bundle data and the functions that work on it. A `Dataset` class can hold file paths and a `load()` method; a `Model` class can have `fit()` and `predict()`. This is the pattern scikit-learn and PyTorch use, so knowing it lets you read their code and write compatible components. The four ideas to know are **encapsulation** (hide details behind methods), **inheritance** (a class reuses another's behaviour), **polymorphism** (different classes respond to the same method name) and **composition** (build an object from other objects, usually better than deep inheritance).

Clean design matters more than clever design. Give each function one job, name things for what they mean, keep functions short and avoid hidden global state. **Dataclasses** (`@dataclass`) remove boilerplate for simple data holders. **Dependency injection**, passing a collaborator in rather than creating it inside, makes code testable: you can pass a fake LLM client in a test and the real one in production.

- **Class and instance:** the blueprint and a particular object.
- **`__init__` and `self`:** set up and refer to the object.
- **Interface (protocol):** the methods a component promises to have.
- **Dataclass:** a compact class mainly for holding fields.
- **SOLID principles:** guidelines for classes that stay easy to change.

<!-- flow: Data and behaviour:box|Class:code|Inject dependencies:gear|Testable component:check -->
<!-- say: Group the data with the functions that use it. | Define a class with a clear job. | Pass collaborators in so tests can fake them. -->
<!-- ex: 0 -->
<!-- q: Which decorator creates a class mainly for holding fields with little boilerplate? | @___ | dataclass | Imported from the dataclasses module. -->

<!-- simple: Classes bundle data and behaviour. -->
<!-- deep: OOP basics and clean design principles. -->

### Git and GitHub for AI projects
Git records every change so you can compare, undo and collaborate ([Git & GitHub](#git) covers it in depth). The workflow: create a **branch**, make small **commits** with clear messages, push, open a **pull request**, get a review and merge. For AI projects, three extra rules apply. First, **never commit secrets** such as API keys: add `.env` to `.gitignore` and scan before pushing. Second, **do not commit large data or model files** into normal Git; keep them in object storage, or track them with a tool such as DVC or Git LFS, and commit only a small pointer. Third, **commit the environment**: `requirements.txt` or a lock file, and a `Dockerfile` if you have one, so the project runs the same way later.

A good **README** answers five questions: what is it, how do I install it, how do I run it, how do I test it and what does the output look like. Add a short **model card** or notes file describing the data, the metrics and the known limits. These small habits are what make a repository look professional.

- **Branch and pull request:** isolate work and request review.
- **`.gitignore`:** names files Git must never track.
- **Git LFS and DVC:** handle big files and datasets.
- **Conventional commits:** consistent message style such as `fix: handle empty input`.
- **GitHub Actions:** run tests on every push.

<!-- flow: Branch:branch|Commit small:code|Pull request:users|Merge after review:check -->
<!-- say: Start a branch for each change. | Make small commits with clear messages. | Open a pull request so someone reviews it. -->
<!-- ex: 4 -->
<!-- q: Which file lists patterns that Git should never track, such as .env? | .___ignore | git | It is named after the tool. -->

<!-- simple: Git records changes so you can compare and undo. -->
<!-- deep: Branches, commits and GitHub collaboration. -->

### Linux and the command line
Models usually train and run on Linux servers, often with a GPU, so you will work over **SSH** in a terminal. Know how to move around (`cd`, `ls`, `pwd`), read files (`cat`, `less`, `head`, `tail`, `grep`), manage processes (`ps`, `top`, `kill`), check disk and memory (`df -h`, `free -h`) and edit files (`nano`, `vim`). Pipes (`|`) connect commands: `grep ERROR train.log | wc -l` counts errors. **File permissions** (`chmod`, `chown`) control who can read and run files, and a private key must be readable only by you.

For long training jobs, use **tmux** or `nohup` so a dropped connection does not kill the run. On a GPU machine, `nvidia-smi` shows GPU memory, utilisation and running processes, and it is the first command to run when a job is slow or crashes with an out-of-memory error. Learn to write small **shell scripts** to chain the steps of a run, and read [Linux](#linux) and [Shell Scripting](#scripting) for more.

- **SSH keys:** log in without passwords; keep the private key secret.
- **`tmux`:** a terminal session that survives disconnects.
- **`nvidia-smi`:** GPU status.
- **`tail -f`:** follow a log file as it grows.
- **Environment variables:** pass settings and secrets to a process.

<!-- flow: SSH in:terminal|Start tmux:gear|Run training:robot|Watch logs and GPU:eye -->
<!-- say: Connect to the server over SSH. | Start the job inside tmux so it survives a disconnect. | Follow the log and check the GPU. -->
<!-- ex: 4 -->
<!-- q: Which command shows GPU memory and the processes using it on an NVIDIA machine? | ___-smi | nvidia | It is named after the GPU maker. -->

<!-- simple: Models usually run on Linux servers. -->
<!-- deep: Shell, files, processes and SSH. -->

## Commands and examples
### A typed class, a dataclass and configuration from the environment
```python
import os
from dataclasses import dataclass
from pathlib import Path


@dataclass
class Config:
    data_dir: Path
    batch_size: int = 32

    @classmethod
    def from_env(cls) -> "Config":
        return cls(Path(os.environ.get("DATA_DIR", "data")), int(os.environ.get("BATCH_SIZE", "32")))


def clean(text: str) -> str:
    """Lowercase and collapse whitespace."""
    return " ".join(text.lower().split())


def read_lines(path: Path):
    with path.open() as f:          # a context manager closes the file for us
        for line in f:
            yield clean(line)        # a generator streams lines instead of loading the file


cfg = Config.from_env()
print(cfg, clean("  Hello   WORLD "))
```

**Predict first.** You set <code>BATCH&#95;SIZE=64</code> in the shell and run it. What changes in the output?

<details><summary>Check your prediction</summary><code>batch&#95;size=64</code>. Without it, the default is 32 and the folder is <code>data</code>. Output checked by running it.</details>

**Trace it.**

1. <code>@dataclass</code> writes the start-up and printing code for you.
2. <code>from&#95;env</code> reads the settings, and <code>int</code> turns text into a number.
3. <code>clean</code> makes text lower case and joins the spaces.
4. <code>yield</code> gives one line at a time, so a huge file fits in memory.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import dataclass
```
<details><summary>Check the blanks</summary><code>dataclasses</code></details>

### A pytest test file
Save as `tests/test_clean.py` next to your package. Run with `pytest -q`. This needs `pip install pytest`.
```python
from mypackage.text import clean


def test_clean_collapses_whitespace():
    assert clean("  Hello   WORLD ") == "hello world"


def test_clean_handles_empty_string():
    assert clean("") == ""
```

**Predict first.** How does pytest know which functions to run?

<details><summary>Check your prediction</summary>By name. It runs functions that start with <code>test&#95;</code> in files named <code>test&#95;&#42;.py</code>. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. The import needs your package installed or on the path.
2. <code>assert</code> compares the result with what you expect.
3. The second test tries an empty string, an edge people forget.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from mypackage.text ___ clean
```
<details><summary>Check the blanks</summary><code>import</code></details>

### SQL joins, aggregates and a window function
```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE user (id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE purchase (id INTEGER PRIMARY KEY, user_id INTEGER, amount REAL);
INSERT INTO user VALUES (1, 'Ada'), (2, 'Tunde'), (3, 'Ngozi');
INSERT INTO purchase VALUES (1, 1, 20), (2, 1, 35), (3, 2, 10);
""")
rows = db.execute("""
SELECT u.name,
       COALESCE(SUM(p.amount), 0) AS total,
       RANK() OVER (ORDER BY COALESCE(SUM(p.amount), 0) DESC) AS rank
FROM user u LEFT JOIN purchase p ON p.user_id = u.id
GROUP BY u.id
ORDER BY rank
""").fetchall()
print(rows)                                               # [('Ada', 55.0, 1), ('Tunde', 10.0, 2), ('Ngozi', 0, 3)]
print(db.execute("SELECT name FROM user WHERE id = ?", (2,)).fetchall())   # parameterised query
```

**Predict first.** Ngozi has bought nothing. Is she in the result?

<details><summary>Check your prediction</summary>Yes, with a total of 0 and rank 3. <code>LEFT JOIN</code> keeps every user. Output checked by running it.</details>

**Trace it.**

1. <code>SUM</code> over nothing gives NULL, and <code>COALESCE</code> turns that into 0.
2. <code>GROUP BY</code> makes one row for each user.
3. <code>RANK() OVER</code> numbers them by total.
4. The <code>?</code> sends the value separately from the SQL.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>sqlite3</code></details>

### Data structures and timing
Searching a list inside a loop is slow; a set is fast. Measure it.
```python
import heapq
import time
from collections import Counter, deque

items = list(range(20000))
queries = list(range(0, 40000, 4))

t = time.perf_counter(); hits = sum(1 for q in queries if q in items); slow = time.perf_counter() - t
s = set(items)
t = time.perf_counter(); hits2 = sum(1 for q in queries if q in s); fast = time.perf_counter() - t
print(hits == hits2, f"list {slow:.3f}s vs set {fast:.5f}s")

words = "the cat sat on the mat the end".split()
print(Counter(words).most_common(2))             # [('the', 3), ('cat', 1)]
print(heapq.nlargest(3, [5, 1, 9, 3, 7]))        # [9, 7, 5] without sorting everything
q = deque([1, 2, 3]); q.appendleft(0); q.pop(); print(list(q))
```

**Predict first.** Checking 10,000 values against 20,000 items: how much faster is a set than a list?

<details><summary>Check your prediction</summary>Around two thousand times here: 0.64 s against 0.0003 s. Your times will differ. Output checked by running it.</details>

**Trace it.**

1. <code>in</code> on a list looks at items one by one.
2. A set goes straight to the right place.
3. <code>Counter</code> counts words, and <code>nlargest</code> finds the top values without sorting everything.
4. A <code>deque</code> adds and removes quickly at both ends.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>heapq</code></details>

### Git and Linux commands for an AI project
Replace the placeholders. These are standard commands; run them in a scratch folder first.
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install numpy pandas scikit-learn pytest
pip freeze > requirements.txt
printf '.venv/\n.env\ndata/\n*.pt\n__pycache__/\n' > .gitignore
git init && git add . && git commit -m "chore: project skeleton"
git switch -c feature/clean-text
ssh -i ~/.ssh/id_ed25519 <user>@<gpu-host>
tmux new -s train
nvidia-smi
tail -f train.log | grep -i loss
```

**Predict first.** You close your laptop during training on the remote machine. Does it stop?

<details><summary>Check your prediction</summary>Not inside <code>tmux</code>. Connect again and run <code>tmux attach -t train</code>. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The virtual environment and <code>requirements.txt</code> make the project repeatable.
2. <code>.gitignore</code> keeps data, secrets and model files out of Git.
3. A branch keeps new work apart.
4. <code>nvidia-smi</code> shows the GPU, and <code>tail -f</code> follows the log.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
python3 -m ___ .venv && source .venv/bin/activate
```
<details><summary>Check the blanks</summary><code>venv</code></details>

## Try it
### Lab 1: From notebook to script
Goal: make one analysis rerunnable.
1. Take any notebook or script and move the logic into functions with type hints.
2. Read file paths from environment variables with defaults.
3. Add a `main()` and run it from the command line.

**Verify:** someone else can run one command and get the same output.

### Lab 2: Write three tests
Goal: protect the boring parts.
1. Choose a cleaning or feature function.
2. Write three pytest tests: a normal case, an empty input and an odd input.
3. Break the function on purpose and watch a test fail.

**Verify:** `pytest -q` passes, then fails when you break the code, then passes again after the fix.

### Lab 3: Ask SQL three questions
Goal: be comfortable with joins and groups.
1. Build a small SQLite database with two related tables.
2. Write a query for total per user, one with a left join that shows users with none, and one with a window function.
3. Rewrite one query using a parameter instead of pasting a value into the text.

**Verify:** you can explain what each query returns without running it.

### Lab 4: Fix a slow loop
Goal: use the right data structure.
1. Write a function that checks whether each of 10,000 ids appears in a list of 10,000.
2. Time it, then change the list to a set and time it again.
3. Record both times in the README.

**Verify:** the set version is many times faster and returns the same answer.

### Lab 5: Publish a clean repository
Goal: leave a professional trail.
1. Push your project to GitHub with a `.gitignore`, a `requirements.txt` and a README with install, run and test steps.
2. Add a GitHub Actions workflow that installs the requirements and runs pytest.

**Verify:** the repository shows a green check and no secrets or large data files.

## Common mistakes
- **Everything in one notebook** — nobody can rerun it → move reusable code to modules and keep notebooks for exploration.
- **Hard-coded paths and keys** — it breaks on another machine and leaks secrets → use environment variables.
- **No virtual environment** — package versions clash → one environment per project, versions pinned.
- **Pasting values into SQL strings** — SQL injection and quoting bugs → use parameters.
- **Searching lists inside loops** — slow at scale → use sets and dicts.
- **Committing data, models or `.env`** — a huge repository and leaked secrets → `.gitignore`, DVC or object storage.
- **Training in an SSH session without tmux** — a dropped connection kills the job → use tmux or a job scheduler.
- **No tests** — silent breakage after changes → test cleaning, features and shapes, and run tests in CI.

## Security notes
- **Never hard-code or commit secrets** — keep keys in environment variables or a secret manager, add `.env` to `.gitignore`, scan with a tool such as Gitleaks, and rotate anything that leaks ([Secrets Management](#secrets-mgmt)).
- **Use parameterised queries** — building SQL from user input is a classic injection hole.
- **Pin and scan dependencies** — the Python package ecosystem is a supply-chain target; pin versions and use an audit tool ([Software Supply Chain Security](#supply-chain)).
- **Protect SSH keys** — permissions `600` on private keys, a passphrase and key-only login on servers.
- **Do not run untrusted code or load untrusted files** — `pickle` can run code when loaded; prefer safe formats for data and model weights from unknown sources.
- **Least privilege on servers** — a training job does not need root.

## Interview questions
**Q:** What is the difference between a list and a set in Python, and when do you use each?
**A:** A list is ordered and allows duplicates; a set is unordered, has unique items and tests membership in about constant time. I use a set for lookups and deduplication, and a list when order matters.

**Q:** How would you make a notebook reproducible?
**A:** Move logic into functions in a package, pin dependencies, read paths and keys from the environment, set random seeds, add tests and provide one command that reruns it.

**Q:** Explain the difference between INNER and LEFT JOIN.
**A:** INNER returns only rows with a match in both tables. LEFT returns every row from the left table and fills the right side with nulls when there is no match.

**Q:** What is Big-O for a nested loop over two lists of size n?
**A:** `O(n²)`. If the inner search can be replaced by a set or dict lookup, it becomes about `O(n)`.

**Q:** Why use dependency injection?
**A:** Passing collaborators in rather than creating them inside makes code testable and flexible. In tests I pass a fake LLM client, in production the real one.

**Q:** What should not be committed to Git in an AI project?
**A:** Secrets, large datasets and model weights, virtual environments and cache files. Track big files with DVC or object storage and commit a pointer.

**Q:** How do you keep a long training job alive over SSH?
**A:** Run it in tmux or with `nohup`, or submit it to a scheduler, and write logs to a file I can `tail`.

**Q:** What does a good README contain?
**A:** What the project is, how to install it, how to run it, how to test it and what the output looks like, plus known limits.

**Q:** Why are small pure functions easier to test?
**A:** They depend only on their inputs and return a result without side effects, so a test needs no setup and gives repeatable results.

**Q:** What is big-O used for in day-to-day work?
**A:** It shows how cost grows with input size, so I can avoid designs that work on a sample and collapse on real data, for example a nested loop over a million rows.

**Q:** How do you structure a project so it can be reviewed and reused?
**A:** Separate code into small modules, pin dependencies, keep configuration out of the code, add tests and a README that shows how to run it.

**Q:** What is the point of version control for a solo project?
**A:** It records every change with a reason, lets me undo mistakes and compare versions, and gives collaborators and reviewers a history to read.

## Quiz
### Why use a virtual environment for each project?
- [ ] To make Python faster
- [x] To keep each project's package versions separate and reproducible
- [ ] To hide the code
- [ ] To use less disk
> Different projects need different versions of the same libraries.

### What does a Python generator with `yield` help with?
- [ ] Encrypting data
- [x] Producing items one at a time so a large file need not fit in memory
- [ ] Faster GPU use
- [ ] Naming variables
> It streams data lazily.

### Which is safest for putting a user-supplied value into a SQL query?
- [ ] An f-string
- [ ] String concatenation
- [x] A parameter placeholder
- [ ] Copy and paste
> Parameters keep data separate from the SQL text.

### What does a LEFT JOIN guarantee?
- [ ] Only matching rows
- [x] Every row from the left table, with nulls where nothing matches
- [ ] Sorted output
- [ ] No duplicates
> It is the join to use when missing matches matter.

### A loop checks `x in big_list` for each of 100,000 items. What is the best quick fix?
- [ ] Use a bigger machine
- [x] Convert the list to a set first
- [ ] Add print statements
- [ ] Sort the output
> Set membership is about constant time.

### What is `O(n²)` growth?
- [ ] Cost stays the same
- [ ] Cost doubles
- [x] Cost grows with the square of the input size
- [ ] Cost shrinks with data
> Ten times more data means about a hundred times more work.

### Which of these should not go into Git?
- [ ] Source code
- [ ] A README
- [x] An `.env` file with API keys
- [ ] A test file
> Secrets belong in the environment or a secret manager.

### What is the benefit of passing a fake client into a function in a test?
- [ ] The function runs slower
- [x] The test runs fast and free, with no network call
- [ ] It removes the need for assertions
- [ ] It hides bugs
> That is dependency injection.

### What does `tmux` do for a long training job?
- [ ] Makes it faster
- [x] Keeps it running if your SSH connection drops
- [ ] Encrypts the logs
- [ ] Moves it to a GPU
> A tmux session survives disconnects.

### Why avoid loading `pickle` files from untrusted sources?
- [ ] They are too large
- [x] A malicious file can execute arbitrary code when it is read in
- [ ] They cannot hold numbers
- [ ] They are slow
> Use safer formats for data and weights from unknown sources.

### Recall (Git): what does a commit record?
- [ ] A password
- [ ] A server
- [ ] A diagram
- [x] A snapshot of changes
> Commits save snapshots.

### Recall (Linux): which command lists files?
- [ ] cd
- [x] ls
- [ ] mv
- [ ] rm
> ls lists files.

### Recall (Scripting): what does a virtual environment isolate?
- [ ] Hardware
- [x] Dependencies
- [ ] Network cables
- [ ] Time zones
> Venvs isolate packages.

## Cheat sheet
| Task | Tool or command | Note |
|---|---|---|
| Isolate packages | `python -m venv .venv` | Activate before `pip install` |
| Freeze versions | `pip freeze > requirements.txt` | Or use a lock file |
| Run tests | `pytest -q` | Files named `test_*.py` |
| Format and lint | `black .`, `ruff check .` | Run in CI |
| Fast lookup | `set`, `dict` | About `O(1)` |
| Top-k | `heapq.nlargest(k, xs)` | No full sort |
| Parameterised SQL | `execute("... WHERE id = ?", (x,))` | Never string-paste |
| New branch | `git switch -c name` | One change per branch |
| Ignore files | `.gitignore` | `.env`, `data/`, `.venv/` |
| Survive disconnects | `tmux new -s name` | Detach with Ctrl-b d |
| GPU status | `nvidia-smi` | Memory, utilisation, processes |
| Follow a log | `tail -f train.log` | Combine with `grep` |

## Go deeper
- [Linux](#linux), [Shell Scripting](#scripting), [Git & GitHub](#git) and [CI/CD & GitHub Actions](#cicd) in this course.
- The Python tutorial: https://docs.python.org/3/tutorial/
- pytest documentation: https://docs.pytest.org/
- SQLite documentation: https://www.sqlite.org/docs.html
- Big-O Cheat Sheet: https://www.bigocheatsheet.com/
- Pro Git (free book): https://git-scm.com/book
