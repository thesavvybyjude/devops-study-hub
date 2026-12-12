---
id: ai-math
title: "AI Stage 1: Math Foundations for AI"
group: AI Engineering Path
order: 50
level: beginner → intermediate
time: 14h
summary: The maths underneath every model, taught by intuition and by code. Vectors and matrices store data and weights, derivatives point the way to lower error, probability measures uncertainty, and gradient descent puts it all together. Each idea is run in a few lines of NumPy so you can see it work.
---
## Overview
Every model you will meet in this path is maths applied to data. A language model is a very large pile of matrix multiplications. A classifier is a function whose weights were nudged until its errors got small. You do not need a maths degree to build with AI, but you do need the **intuition** for five ideas: arrays of numbers, rates of change, uncertainty, step-by-step improvement and the structure of discrete problems.

This module teaches those five ideas in the order a model uses them. Data and weights live in **vectors and matrices**. **Calculus** says how the error changes when a weight changes. **Probability and statistics** describe noisy data and uncertain predictions. **Optimization** uses the slope to walk downhill. **Discrete maths** covers the logic, graphs and counting inside algorithms. The last page shows all of them inside one tiny model.

The approach is intuition first, proofs later. Every page ends with something you can run. If a formula looks scary, run the code, change a number and watch what moves.

## Why it matters
**Before:** a learner copies training code, sees the loss go down or not, and has no idea why. When a model misbehaves they can only change settings at random.

**After:** the learner can read a loss curve, knows why a learning rate that is too large makes training explode, understands why features are scaled, and can explain accuracy, precision and recall in terms of probabilities.

**Real-world example:** a team's model trains fine on one machine and produces `nan` on another. The cause is a numerical overflow in a softmax. Someone who understands exponentials and floating-point limits finds it in minutes; someone who does not rewrites the whole pipeline.

## Diagram
```mermaid
flowchart LR
    A[Vectors and matrices<br/>data and weights] --> B[Derivatives<br/>how error changes]
    B --> C[Gradient descent<br/>step downhill]
    D[Probability and statistics<br/>noise and uncertainty] --> C
    C --> E[Trained model]
    F[Discrete maths<br/>graphs, logic, counting] --> G[Algorithms and data structures]
    G --> E
```
Arrays hold the numbers, calculus finds the slope, probability explains the noise, optimization uses the slope to improve the weights, and discrete maths shapes the algorithms around them.

## Core concepts
### Vectors and matrices
A **vector** is an ordered list of numbers: the features of one house, the pixels of one image row, the embedding of one word. A **matrix** is a table of numbers: a whole dataset (one row per example, one column per feature) or the weights of one layer. Almost everything in machine learning is a vector or a matrix, which is why GPUs, built to multiply big tables of numbers quickly, made modern AI possible.

The key operation is the **dot product**: multiply two vectors element by element and add the results. It measures how much two vectors point the same way, and a prediction like `price = w1*size + w2*rooms + b` is just a dot product plus a bias. **Matrix multiplication** applies many dot products at once: a layer with 100 neurons multiplies the input by a matrix of 100 weight vectors. Remember two shape rules: you can only multiply `(m × n)` by `(n × p)`, and the result is `(m × p)`. Most beginner errors in NumPy and PyTorch are shape mismatches.

- **Shape:** the size of each dimension, for example `(200, 3)` is 200 examples with 3 features.
- **Transpose:** swap rows and columns; written `X.T`.
- **Norm:** the length of a vector; used to measure size and distance.
- **Cosine similarity:** the dot product of two vectors divided by their lengths; the basis of embedding search.
- **Broadcasting:** NumPy stretches a smaller array to match a larger one when the shapes allow it.

<!-- flow: Features:chart|Weights:gear|Dot product:code|Prediction:check -->
<!-- say: Each example is a vector of features. | The weights are another vector of the same length. | Multiply and add to get one number, the prediction. -->
<!-- ex: 0 -->
<!-- q: Which attribute of a NumPy array tells you its dimensions, such as (200, 3)? | print(X.___) | shape | It is a property, not a method. -->

### Derivatives and gradients
A **derivative** is the rate of change of a function: if you nudge the input a tiny bit, how much does the output move? For a model, the output you care about is the **loss**, a single number that says how wrong the predictions are. The derivative of the loss with respect to a weight says whether increasing that weight makes the loss go up or down, and by how much.

A **gradient** is the list of derivatives for all weights at once, one number per weight. It points in the direction where the loss rises fastest, so training moves the weights the opposite way. The **chain rule** is what makes this practical for deep networks: the derivative of a function made of nested functions is the product of the derivatives of its parts. **Backpropagation** is simply the chain rule applied layer by layer from the output back to the input, and frameworks such as PyTorch do it for you automatically.

- **Slope:** the derivative of a function at one point.
- **Partial derivative:** the derivative with respect to one variable while holding the others fixed.
- **Chain rule:** how derivatives combine through nested functions.
- **Automatic differentiation:** the framework records the operations and computes gradients for you.
- **Numerical gradient check:** compare an analytic gradient with `(f(x+h) - f(x-h)) / 2h` to catch bugs.

<!-- flow: Loss:chart|Nudge a weight:gear|Change in loss:eye|Gradient:check -->
<!-- say: The loss is one number for how wrong the model is. | Nudging a weight slightly changes the loss. | The ratio of the two is the derivative, and all of them together are the gradient. -->
<!-- ex: 1 -->
<!-- q: Which rule lets you differentiate nested functions by multiplying derivatives? | The ___ rule | chain | It links the layers together. -->

### Probability and distributions
**Probability** is a number between 0 and 1 for how likely something is. Machine learning uses it because data is noisy and predictions are uncertain: a spam filter does not know an email is spam, it estimates a probability. A **random variable** takes values with certain probabilities, and a **distribution** describes those probabilities. The **normal (Gaussian) distribution** is the bell curve that appears when many small effects add up; many models assume noise is roughly normal. The **Bernoulli** distribution describes one yes or no outcome, and the **categorical** distribution describes one choice among several, which is exactly what a classifier's softmax output represents.

Two summaries matter. The **expected value** (mean) is the long-run average. The **variance** (and its square root, the **standard deviation**) says how spread out the values are. **Independence** means one event tells you nothing about another; it simplifies the maths, but real data is often not independent, which is one reason models fail in production.

- **Sample space and event:** all possible outcomes, and a subset of them.
- **Conditional probability:** the probability of A given that B happened, written P(A | B).
- **Joint probability:** the probability that A and B both happen.
- **Softmax:** turns a list of scores into probabilities that add up to 1.
- **Sampling:** drawing random values from a distribution; used in training and in text generation.

<!-- flow: Scores:chart|Softmax:gear|Probabilities:code|Choose class:check -->
<!-- say: The model outputs raw scores for each class. | Softmax converts them into probabilities that sum to 1. | You pick the most likely class or sample from them. -->
<!-- ex: 2 -->
<!-- q: Which function turns raw scores into probabilities that add up to 1? | probs = ___(scores) | softmax | It is the soft version of picking the max. -->

### Bayes' rule and uncertainty
**Bayes' rule** tells you how to update a belief when you see evidence: `P(A | B) = P(B | A) × P(A) / P(B)`. The **prior** P(A) is what you believed before. The **likelihood** P(B | A) is how likely the evidence is if A is true. The **posterior** P(A | B) is your updated belief. It matters because it corrects a common mistake: a test that is 99% accurate does not mean a positive result is 99% likely to be right if the thing you are testing for is rare.

Take a fraud detector that catches 99% of fraud and wrongly flags 1% of honest transactions, in a world where 1 in 1,000 transactions is fraud. Out of 100,000 transactions, 100 are fraud (99 caught) and 99,900 are honest (999 wrongly flagged). A flagged transaction is fraud only about 9% of the time. This **base rate** effect explains why precision, not just accuracy, matters, and why rare-event models need careful evaluation. The same thinking sits behind **naive Bayes** classifiers and **Bayesian optimization** for tuning hyperparameters.

- **Prior, likelihood, posterior:** belief before, evidence strength, belief after.
- **Base rate:** how common the thing is overall; ignoring it is the base rate fallacy.
- **Maximum likelihood:** pick the parameters that make the observed data most probable; the idea behind most loss functions.
- **Calibration:** whether a model that says "80% sure" is right about 80% of the time.

<!-- flow: Prior belief:doc|Evidence:eye|Bayes rule:gear|Posterior belief:check -->
<!-- say: You start with how common the thing is. | New evidence arrives, such as a positive test. | Bayes rule combines them into an updated probability. -->
<!-- ex: 2 -->
<!-- q: In Bayes' rule, what do we call the belief after seeing the evidence? | prior -> likelihood -> ___ | posterior | It comes after. -->

### Statistics: describing and testing data
**Descriptive statistics** summarise data: mean, median, standard deviation, quantiles and correlation. Always look at them before modelling, because they reveal skew, outliers and mistakes. The **mean** is pulled by extreme values, so the **median** is better for skewed data such as incomes or response times. **Correlation** measures how two variables move together, from -1 to 1, but it does not prove one causes the other.

**Inference** asks whether what you see in a sample reflects the wider population. A **confidence interval** gives a range of plausible values for a measurement. A **hypothesis test** asks how surprising the data would be if there were no real effect; the **p-value** is that probability, and it is not the probability that your hypothesis is true. Two habits prevent most statistical mistakes: **split your data** into training, validation and test sets, and **never evaluate on data the model has seen**. Overfitting is when a model memorises noise, and the gap between training and test scores reveals it.

- **Train, validation, test split:** fit on one part, tune on another, judge once on the last.
- **Cross-validation:** rotate which part is held out to get a steadier estimate.
- **Bias and variance:** underfitting is high bias, overfitting is high variance; you trade one for the other.
- **Outlier:** a value far from the rest; investigate before deleting.
- **A/B test:** compare two versions with a random split and a pre-chosen metric.

<!-- flow: Raw data:disk|Summarise:chart|Split:gear|Honest test score:check -->
<!-- say: First summarise the data with mean, median and spread. | Split before you fit anything. | Report the score on data the model never saw. -->
<!-- ex: 0 -->
<!-- q: Which summary is better than the mean for skewed data such as incomes? | np.___(values) | median | It is the middle value. -->

### Optimization and gradient descent
**Optimization** means finding the inputs that make a function as small (or large) as possible. Training a model is minimising the loss over its weights. **Gradient descent** does it by repeating one move: compute the gradient, then step the weights a little in the opposite direction. The size of the step is the **learning rate**. Too small and training crawls; too large and it overshoots, bounces and may diverge to `nan`. A good value is usually found by trying a few orders of magnitude (0.1, 0.01, 0.001) and watching the loss curve.

Real training adds refinements. **Stochastic** and **mini-batch** gradient descent compute the gradient on a small random batch instead of all the data, which is faster and adds helpful noise. **Momentum** keeps a running average of past gradients so the path is smoother. **Adam** adapts the step for each weight and is a common default. Loss surfaces for deep networks are not simple bowls: there are flat areas and saddle points, yet gradient descent works well in practice. **Convex** problems such as linear regression have a single minimum; deep networks do not, so results depend on initialisation and randomness.

- **Loss function:** a single number measuring error, such as mean squared error or cross-entropy.
- **Learning rate:** the step size; the most important setting to get right.
- **Epoch:** one pass through all the training data.
- **Batch size:** how many examples are used for each gradient estimate.
- **Regularisation:** a penalty that discourages very large weights and reduces overfitting.

<!-- flow: Compute loss:chart|Compute gradient:gear|Step downhill:code|Loss falls:check -->
<!-- say: The forward pass gives the loss. | The gradient says which way is uphill. | The weights move the opposite way by the learning rate. -->
<!-- ex: 3 -->
<!-- q: What do we call the size of each gradient descent step? | The ___ rate | learning | It controls how fast the model learns. -->

### Discrete maths: logic, graphs and counting
Not everything is smooth numbers. **Logic** (and, or, not, implies) underlies conditions in code, database queries and rules. **Sets** and **functions** model collections and mappings. **Graphs** are nodes joined by edges and describe networks, dependencies, social links, road maps and knowledge graphs; algorithms such as breadth-first search find shortest paths and connected groups. The DevOps world uses them constantly: a CI pipeline is a directed acyclic graph, and a Kubernetes dependency chain is a graph.

**Combinatorics** is the art of counting: permutations (order matters), combinations (order does not) and the explosive growth of possibilities. It explains why brute force fails (there are `n!` orderings of `n` items) and why search spaces need smart pruning. **Big-O notation** describes how an algorithm's cost grows with input size, so you can tell that an `O(n²)` step will hurt when your data grows a hundredfold. Probability and counting connect directly: many probabilities are "favourable outcomes divided by all outcomes".

- **Directed graph and DAG:** edges have a direction; a DAG has no cycles and can be ordered.
- **BFS and DFS:** two ways to walk a graph, level by level or deep first.
- **Permutations and combinations:** `n!` and `n choose k`.
- **Big-O:** how time or memory grows with input size.
- **Boolean algebra:** the rules for combining true and false conditions.

<!-- flow: Nodes and edges:net|Walk the graph:gear|Shortest path:code|Answer:check -->
<!-- say: Model the problem as nodes joined by edges. | Breadth-first search visits nodes level by level. | The first time it reaches the goal is a shortest path. -->
<!-- ex: 4 -->
<!-- q: Which graph search visits nodes level by level and finds shortest paths in unweighted graphs? | ___-first search | breadth | The opposite of depth. -->

### Putting it together in one model
Here is how the pieces meet in a model as small as linear regression. The **data** is a matrix `X` (examples by features) and a vector `y` of targets. The **weights** are a vector `w`. The **prediction** is the matrix-vector product `X @ w`. The **loss** is the mean of the squared differences between predictions and targets. The **gradient** of that loss with respect to `w` is a short formula you can write by hand. **Gradient descent** repeats: predict, compute the loss, compute the gradient, update `w`. **Statistics** tells you to evaluate on held-out data, and **probability** explains the assumption that the remaining error is random noise around the true line.

A neural network is the same pattern with more layers: more matrices, nonlinear functions between them, and the chain rule to get the gradients. If you can follow this one loop and explain each line, you have the maths you need for the rest of the path. When something goes wrong later, check these in order: the shapes, the loss value, the gradient size and the learning rate.

- **Forward pass:** compute predictions from inputs and weights.
- **Loss:** compare predictions with targets.
- **Backward pass:** compute gradients.
- **Update:** change weights using the gradients.
- **Evaluate:** score on data the model has not seen.

<!-- flow: Forward pass:code|Loss:chart|Backward pass:gear|Update weights:check -->
<!-- say: Predictions come from X times the weights. | The loss turns them into one number. | The gradient comes from the chain rule. | The weights move and the loop repeats. -->
<!-- ex: 3 -->
<!-- q: In which pass are gradients computed? | forward -> loss -> ___ -> update | backward | It runs from the loss back to the weights. -->

## Commands and examples
### Vectors, matrices and shapes
Run these in a Python session with NumPy installed (`pip install numpy`).
```python
import numpy as np

x = np.array([2.0, 3.0, 4.0])          # one example with 3 features
w = np.array([0.5, -1.0, 2.0])         # weights
print("dot:", x @ w)                    # 2*0.5 + 3*(-1) + 4*2 = 6.0

X = np.array([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]])   # shape (3, 2)
W = np.array([[1.0, 0.0, -1.0], [0.5, 2.0, 1.0]])    # shape (2, 3)
print("shapes:", X.shape, W.shape, (X @ W).shape)    # (3, 2) @ (2, 3) -> (3, 3)

a, b = np.array([1.0, 0.0]), np.array([1.0, 1.0])
cos = a @ b / (np.linalg.norm(a) * np.linalg.norm(b))
print("cosine similarity:", round(float(cos), 3))    # 0.707
```

### Check a derivative numerically
Compare an analytic gradient with a numerical one. This catches most gradient bugs.
```python
import numpy as np

def f(w):
    return (w[0] - 3) ** 2 + 2 * (w[1] + 1) ** 2

def grad(w):                                  # analytic gradient
    return np.array([2 * (w[0] - 3), 4 * (w[1] + 1)])

def numeric_grad(w, h=1e-5):
    g = np.zeros_like(w)
    for i in range(len(w)):
        e = np.zeros_like(w); e[i] = h
        g[i] = (f(w + e) - f(w - e)) / (2 * h)
    return g

w = np.array([0.0, 0.0])
print(grad(w), numeric_grad(w).round(4))      # both close to [-6.  4.]
```

### Softmax, probabilities and Bayes' rule
```python
import numpy as np

def softmax(z):
    z = z - z.max()                  # subtract the max for numerical stability
    e = np.exp(z)
    return e / e.sum()

scores = np.array([2.0, 1.0, 0.1])
p = softmax(scores)
print(p.round(3), p.sum())           # [0.659 0.242 0.099] 1.0

# Bayes' rule: a fraud detector in a world where 1 in 1000 transactions is fraud
prior = 0.001
catch = 0.99                         # P(flag | fraud)
false_flag = 0.01                    # P(flag | honest)
p_flag = catch * prior + false_flag * (1 - prior)
posterior = catch * prior / p_flag
print(round(posterior, 3))           # about 0.09: most flags are false alarms
```

### Gradient descent and the learning rate
Fit a line, then try different learning rates and watch what happens.
```python
import numpy as np

rng = np.random.default_rng(1)
X = rng.normal(size=(100, 1))
y = 3 * X[:, 0] + 2 + rng.normal(scale=0.1, size=100)
Xb = np.c_[X, np.ones(len(X))]                  # add a column of ones for the bias

def train(lr, steps=100):
    w = np.zeros(2)
    for _ in range(steps):
        grad = 2 * Xb.T @ (Xb @ w - y) / len(y)
        w -= lr * grad
    loss = float(np.mean((Xb @ w - y) ** 2))
    return w.round(2), loss

for lr in (0.001, 0.1, 1.2):
    print(lr, train(lr))                        # too small: slow; good: near [3, 2]; too big: explodes
```

### Graphs and counting
Breadth-first search finds the shortest path in an unweighted graph, such as services that call each other.
```python
from collections import deque
from math import comb, factorial

graph = {"web": ["api", "cache"], "api": ["db", "queue"], "cache": [], "queue": ["worker"], "db": [], "worker": ["db"]}

def shortest_path(start, goal):
    seen, q = {start}, deque([[start]])
    while q:
        path = q.popleft()
        if path[-1] == goal:
            return path
        for nxt in graph[path[-1]]:
            if nxt not in seen:
                seen.add(nxt); q.append(path + [nxt])
    return None

print(shortest_path("web", "worker"))      # ['web', 'api', 'queue', 'worker']
print(factorial(5), comb(5, 2))            # 120 orderings, 10 pairs
```

## Try it
### Lab 1: See the learning rate
Goal: feel what a bad learning rate does.
1. Run the gradient descent example and print the loss for learning rates 0.001, 0.01, 0.1, 1.0 and 1.5.
2. For each, note whether the loss falls slowly, falls quickly or grows.
3. Write one sentence explaining what you saw.

**Verify:** the smallest rate is still far from the answer after 100 steps, and the largest produces a loss that grows or becomes `nan`.

### Lab 2: Catch a gradient bug
Goal: trust the numerical check.
1. Take the derivative example and deliberately change the analytic gradient (for example, drop the factor 2).
2. Run both gradients and compare them.
3. Fix it and confirm they match.

**Verify:** the two gradients differ with the bug and agree to about four decimals after the fix.

### Lab 3: The base rate surprise
Goal: understand why precision matters.
1. Change `prior` in the Bayes example to 0.1, then 0.01, then 0.0001.
2. Record the posterior each time.
3. Explain in two sentences why the same detector is far less useful on a rarer event.

**Verify:** the posterior rises with the prior and is below 10% for the rarest case.

### Lab 4: Split before you scale
Goal: avoid leakage.
1. Create 200 random numbers, split them 80 and 20, and compute the mean and standard deviation from the training part only.
2. Standardise both parts with those numbers.
3. Repeat using statistics from all 200 and compare the test part's mean.

**Verify:** you can say why the first way is the honest one.

## Common mistakes
- **Memorising formulas without running them** — they do not stick → change a number in code and watch the result.
- **Shape errors in matrix products** — `(m, n)` must meet `(n, p)` → print `.shape` before every multiplication.
- **Learning rate chosen once and forgotten** — training stalls or explodes → try several orders of magnitude and plot the loss.
- **Ignoring the base rate** — accuracy looks great on a rare event and means nothing → report precision and recall.
- **Evaluating on training data** — the model looks perfect → hold out a test set.
- **Treating correlation as cause** — two things move together for another reason → run an experiment or reason about the mechanism.
- **Unscaled features** — one large-valued feature dominates the gradient → standardise using training statistics.
- **Overflow in `exp`** — `nan` appears in softmax → subtract the maximum first or use a library function.

## Security notes
- **Reproducibility is a safety property** — set random seeds and record library versions so a surprising result can be investigated.
- **Numerical limits can be exploited** — extreme inputs can cause overflow or `nan` in unguarded code; validate input ranges at the API boundary.
- **Do not leak test data into training** — it makes a weak or unsafe model look good and hides problems until production.
- **Randomness for security needs a secure source** — use the `secrets` module for tokens, not a seeded model-style generator.
- **Privacy and statistics** — small groups in aggregate results can identify people; suppress or generalise small counts.

## Interview questions
**Q:** Explain gradient descent to a non-technical person.
**A:** Imagine walking down a foggy hill by feeling the slope under your feet and stepping downhill. The model measures how wrong it is, works out which way to change each setting to be less wrong, and takes a small step. It repeats until the steps stop helping.

**Q:** What happens if the learning rate is too high?
**A:** Steps overshoot the minimum, the loss bounces or grows, and it can reach `nan`. Lower the rate, scale the inputs or clip gradients.

**Q:** What is the chain rule and why does it matter for deep learning?
**A:** It gives the derivative of nested functions as a product of derivatives. Backpropagation applies it layer by layer so every weight in a deep network gets a gradient.

**Q:** Why can a 99%-accurate test still give mostly false alarms?
**A:** Because of the base rate. If the condition is rare, even a small false-positive rate produces more false alarms than true cases. Bayes' rule quantifies it.

**Q:** What is the difference between variance and bias?
**A:** Bias is error from a model that is too simple to capture the pattern (underfitting). Variance is error from a model so flexible it fits noise and changes a lot with different training data (overfitting).

**Q:** Why do we split data into train, validation and test sets?
**A:** Train fits the weights, validation chooses settings, and the test set gives one honest score. Using one set for everything lets the model and the engineer overfit to it.

**Q:** What does softmax do?
**A:** It turns a vector of scores into probabilities that are positive and sum to 1, so the largest score gets the largest probability.

**Q:** When would you use a graph in an AI or DevOps problem?
**A:** Any time relationships matter: dependency order in a pipeline (a DAG), service calls, knowledge graphs, recommendations and social links.

**Q:** Why do embeddings and similarity search depend on linear algebra?
**A:** Embeddings are vectors, and comparing meaning becomes measuring angle or distance between them. Dot products, norms and matrix multiplication are the operations behind both similarity search and neural network layers.

**Q:** What does the gradient tell you?
**A:** It is the direction in which the loss increases fastest for each parameter. Moving the opposite way, scaled by the learning rate, lowers the loss.

**Q:** What is the difference between probability and likelihood?
**A:** Probability is how likely data is given fixed parameters. Likelihood treats the data as fixed and asks how plausible different parameter values are, which is what training maximises.

**Q:** Why does a very high learning rate break training?
**A:** The steps overshoot the minimum and the loss bounces or diverges. Too low a rate is safe but slow, so I try a range and watch the loss curve.

## Quiz
### What does the dot product of a weight vector and a feature vector produce?
- [ ] A matrix
- [x] A single number, such as a prediction score
- [ ] A new dataset
- [ ] A list of gradients
> It multiplies matching elements and adds them up.

### What does a gradient tell you?
- [ ] The size of the dataset
- [x] How the loss changes for each weight, and so which way to move to reduce it
- [ ] The number of layers
- [ ] The accuracy
> Training steps opposite to the gradient.

### What is backpropagation?
- [ ] Copying a model
- [x] The chain rule applied layer by layer from the loss back to the weights
- [ ] Removing outliers
- [ ] A kind of dataset
> Frameworks compute it automatically.

### If you multiply a (100, 5) matrix by a (5, 10) matrix, what is the shape of the result?
- [ ] (5, 5)
- [ ] (100, 5)
- [x] (100, 10)
- [ ] (10, 100)
> The inner dimensions must match and are removed.

### What is the main risk of a learning rate that is too large?
- [ ] Training is slower
- [x] The loss may bounce or grow instead of falling
- [ ] The dataset shrinks
- [ ] The model becomes more accurate
> Steps overshoot the minimum.

### A detector flags 99% of fraud and 1% of honest transactions. Fraud is 1 in 1,000. Roughly how often is a flagged transaction really fraud?
- [ ] 99%
- [ ] 50%
- [x] About 9%
- [ ] 1%
> The honest transactions are so numerous that false flags outnumber true ones.

### Why subtract the maximum score before applying exp in a softmax?
- [ ] To make the answer larger
- [x] To avoid overflow and `nan` without changing the probabilities
- [ ] To reorder the classes
- [ ] To remove bias
> Softmax is unchanged when the same number is subtracted from every score.

### Which is the best summary for skewed data such as response times?
- [ ] The mean only
- [x] The median and some quantiles
- [ ] The maximum
- [ ] The count
> Extreme values pull the mean away from the typical case.

### What is overfitting?
- [ ] Training for too few steps
- [x] Fitting the noise in the training data so that new data scores worse
- [ ] Using too little memory
- [ ] Scaling the inputs
> A large gap between training and test scores is the sign.

### Which search finds the fewest-hops path in an unweighted graph?
- [ ] Depth-first search
- [x] Breadth-first search
- [ ] Random search
- [ ] Binary search
> It explores level by level, so the first arrival is the shortest.

## Cheat sheet
| Idea | One line | Code or formula |
|---|---|---|
| Vector | Ordered list of numbers | `np.array([1, 2, 3])` |
| Dot product | Multiply and add | `x @ w` |
| Shape rule | Inner sizes must match | `(m, n) @ (n, p) -> (m, p)` |
| Gradient | Slope of the loss for every weight | `2 * X.T @ (pred - y) / n` |
| Chain rule | Derivatives multiply through layers | used by backprop |
| Softmax | Scores to probabilities | `exp(z - max) / sum` |
| Bayes' rule | Update belief with evidence | `P(A|B) = P(B|A) P(A) / P(B)` |
| Gradient descent | Step against the gradient | `w -= lr * grad` |
| Learning rate | The step size | try 0.1, 0.01, 0.001 |
| Train/val/test | Fit, tune, judge once | `train_test_split` |
| BFS | Shortest path by hops | `deque` queue |
| Big-O | Growth of cost with size | `O(n)`, `O(n log n)`, `O(n^2)` |

## Go deeper
- Module 49 (AI Engineering Path) for the full roadmap, and Module 51 (Programming Basics for AI) next.
- NumPy documentation and quickstart: https://numpy.org/doc/stable/user/quickstart.html
- 3Blue1Brown, "Essence of linear algebra" and "Neural networks" video series: https://www.3blue1brown.com/
- Khan Academy: linear algebra, multivariable calculus, statistics and probability: https://www.khanacademy.org/math
- Scikit-learn user guide, model evaluation: https://scikit-learn.org/stable/modules/model_evaluation.html
- Mathematics for Machine Learning (free book): https://mml-book.github.io/
