---
id: machine-learning
title: "Machine Learning: Supervised, Unsupervised, Evaluation and Tuning"
group: AI Engineering
order: 54
level: intermediate
time: 24h
summary: The classic machine learning toolkit and the habits that make it trustworthy. Supervised and unsupervised learning, regression and classification, trees and ensembles, clustering and dimensionality reduction, reinforcement learning basics, honest evaluation, tuning, and the engineering practices from Google's Rules of ML.
clear: true
---
## Overview
Machine learning (ML) is building systems that improve at a task from examples instead of hand-written rules. Even in the age of language models, classic ML is the workhorse for tabular business data (prices, churn, fraud, demand) and it teaches the habits every AI engineer needs: split your data properly, beat a baseline, measure the right thing and distrust a result that looks too good.

This module has three layers. **The families of learning:** supervised (learn from labelled examples), unsupervised (find structure without labels) and reinforcement (learn from rewards). **The algorithms:** linear and logistic regression, k-nearest neighbours, decision trees, random forests and gradient boosting, k-means and PCA. **The craft:** evaluation, cross-validation, hyperparameter tuning, handling imbalance and the engineering rules that keep a model useful once it ships.

Sources behind this module: the scikit-learn user guide (model selection and evaluation), Google's *Rules of Machine Learning* by Martin Zinkevich, the *ML Test Score* paper from Google researchers and Aurélien Géron's *Hands-On Machine Learning*. The text, code and exercises are written for this course.

**You will be able to:**
- Name the families of machine learning.
- Fit regression, classification, tree and clustering models.
- Evaluate with splits, baselines and the right metric.
- Tune, handle imbalance and engineer ML systems well.

**Before you start:** You know pandas and scikit-learn basics ([Python for AI](#python-for-ai)) and statistics ([AI Math](#ai-math)).

## Why it matters
**Before:** a learner trains a model, sees 97% accuracy and ships it. The data had 3% fraud, so a model that always said "not fraud" scored 97%.

**After:** the learner compares against a baseline, looks at precision and recall, uses cross-validation, checks for leakage and monitors the model after launch.

**Real-world example:** a telecom predicts which customers will leave. A gradient-boosted model beats logistic regression only slightly, but logistic regression's coefficients tell the retention team which factors matter. The team ships the simpler model, because a decision the business can act on beats a tiny gain in score.

## Diagram
```mermaid
flowchart LR
    A[Frame the problem<br/>and the metric] --> B[Baseline<br/>dummy and simple model]
    B --> C[Features<br/>and split]
    C --> D[Train and<br/>cross-validate]
    D --> E[Tune on<br/>validation data]
    E --> F[Test once]
    F --> G[Ship, monitor<br/>and retrain]
    G -.-> A
```
The loop is the point: frame, baseline, train, validate, test once, ship and watch.

## Core concepts
### The families of machine learning
**Supervised learning** learns a mapping from inputs to known outputs. If the output is a number (a house price) the task is **regression**; if it is a category (spam or not) it is **classification**. **Unsupervised learning** has no labels and looks for structure: **clustering** groups similar items, **dimensionality reduction** compresses many features into a few, **anomaly detection** finds the unusual. **Reinforcement learning** (RL) trains an **agent** that takes actions in an environment and learns from **rewards**; it powers game players, robotics and the fine-tuning of language models with human feedback ([Large Language Models](#large-language-models)). **Self-supervised learning** makes its own labels from raw data (predict the next word) and is how large language models are pretrained. **Semi-supervised** methods mix a few labels with many unlabelled examples.

Choosing the family starts with the question: do I have labels, and what decision will the output feed? Always ask whether **machine learning is needed at all**. Google's first rule is not to be afraid to launch without it: a simple rule or heuristic is often enough for version one, and it gives you the data and the baseline that ML needs.

- **Features (X) and target (y):** the inputs and what you predict.
- **Training and inference:** learning the parameters, then using them on new data.
- **Parameters versus hyperparameters:** learned by training, versus set by you.
- **Batch versus online learning:** train on all data at once, or update as data arrives.
- **Instance-based versus model-based:** compare to stored examples, or learn a general function.

<!-- flow: Labelled data:doc|Supervised:gear|Unlabelled data:disk|Unsupervised:chart -->
<!-- say: With labels you predict a number or a category. | Without labels you find groups or compress features. | With rewards an agent learns by acting. -->
<!-- ex: 0 -->
<!-- q: Predicting a house price is a ___ task | task = '___'  # supervised, numeric target | regression | The target is a number. -->

<!-- simple: Supervised learns from labelled examples, unsupervised finds structure, reinforcement learns by reward. -->
<!-- deep: Choose the family from the data and goal. -->

### Regression and classification basics
**Linear regression** fits a straight line (or plane) that minimises squared error; its coefficients say how much the prediction moves per unit of each feature. **Regularisation** adds a penalty on large coefficients: **Ridge** (L2) shrinks them, **Lasso** (L1) can push some to exactly zero, which performs feature selection. **Logistic regression** is the standard first classifier: it outputs a probability through the sigmoid function and a threshold turns it into a class. The default threshold of 0.5 is a choice, not a law; move it to trade precision against recall.

**k-nearest neighbours** predicts from the closest training examples, so it needs scaled features and gets slow with large data. **Naive Bayes** is a fast text baseline. **Support vector machines** find a margin-maximising boundary. These models are interpretable and quick, which makes them excellent baselines. Remember the bias-variance trade-off: a model that is too simple **underfits** (high bias), and one that is too flexible **overfits** (high variance, memorising noise).

- **Underfitting:** poor on training and test data.
- **Overfitting:** great on training data, poor on new data.
- **Regularisation strength:** `alpha` in Ridge and Lasso, `C` in logistic regression and SVM.
- **Sigmoid:** squashes a score into a 0 to 1 probability.
- **Calibration:** whether a predicted 0.8 is right about 80% of the time.

<!-- flow: Features:chart|Linear score:gear|Sigmoid probability:robot|Threshold decision:check -->
<!-- say: Features go in. | A linear score is computed. | The sigmoid turns it into a probability and a threshold makes the decision. -->
<!-- ex: 1 -->
<!-- q: Which regularisation penalty can shrink some coefficients to exactly zero? | from sklearn.linear_model import ___ | Lasso | It uses the L1 penalty. -->

<!-- simple: Regression predicts a number, classification predicts a label. -->
<!-- deep: Linear and logistic regression with loss and decision thresholds. -->

### Trees, forests and boosting
A **decision tree** asks a series of yes-or-no questions about features and splits the data to make each group purer. Trees need no scaling, handle mixed feature types and are easy to explain, but a single deep tree overfits badly. **Ensembles** combine many models. A **random forest** trains many trees on random samples of rows and features and averages them, which cuts variance (this is **bagging**). **Gradient boosting** (XGBoost, LightGBM, CatBoost, scikit-learn's `HistGradientBoosting`) builds trees one after another, each fixing the errors of the last, which cuts bias. For tabular data, gradient boosting is usually the strongest practical choice and a frequent winner of competitions.

Tune trees with `max_depth`, `min_samples_leaf`, the number of trees and the learning rate. Use **feature importance** (and permutation importance, which is more reliable) to understand what the model uses, and remember importance shows association, not cause. Tree ensembles can still fail on data that differs from training data, and they cannot extrapolate beyond the range of values they have seen.

- **Bagging:** many models on random samples, averaged.
- **Boosting:** models built in sequence to fix earlier errors.
- **Out-of-bag score:** a free validation estimate from the rows each tree did not see.
- **Permutation importance:** how much the score drops when a feature is shuffled.
- **Stacking:** a model that learns to combine other models.

<!-- flow: One tree:branch|Many trees:users|Average or boost:gear|Stronger model:check -->
<!-- say: A single tree overfits. | Many trees on random samples average out the noise. | Boosting adds trees that fix earlier mistakes. -->
<!-- ex: 2 -->
<!-- q: Which scikit-learn class is a strong default boosted-tree model for tabular data? | from sklearn.ensemble import ___Classifier | HistGradientBoosting | It bins features into histograms for speed. -->

<!-- simple: A tree asks yes or no questions. Forests and boosting combine many trees. -->
<!-- deep: Random forests and gradient boosting often win on tables. -->

### Unsupervised learning: clustering and dimensionality reduction
**k-means** groups points around k centres by repeatedly assigning each point to its nearest centre and moving the centres to the group means. You choose k, scale the features first and run it with several random starts. Judge a clustering with the **silhouette score**, the elbow in inertia and, above all, whether the groups mean something to a person. Other methods: **hierarchical clustering** (a tree of merges), **DBSCAN** (finds dense regions and flags noise, no k needed) and **Gaussian mixtures** (soft assignment).

**Principal component analysis (PCA)** finds the directions of greatest variance and projects data onto the top few, which compresses features, removes noise and helps with plotting. **t-SNE** and **UMAP** make 2D maps of high-dimensional data for exploration (not for measuring distances). **Anomaly detection** (Isolation Forest, one-class SVM) finds rare, unusual points such as fraud or faults. Embeddings from language models ([NLP Essentials](#nlp-essentials)) are high-dimensional vectors, and these same tools are used to cluster and visualise them.

- **Inertia:** the sum of squared distances to the cluster centres.
- **Silhouette score:** how well each point fits its own cluster versus the next.
- **Explained variance ratio:** how much information each PCA component keeps.
- **Curse of dimensionality:** distances become less meaningful as features grow.
- **Isolation Forest:** isolates outliers with random splits.

<!-- flow: Unlabelled points:disk|Scale features:gear|Cluster or reduce:chart|Name the groups:eye -->
<!-- say: Start with points that have no labels. | Scale the features so none dominates. | Cluster or compress, then ask what the groups mean. -->
<!-- ex: 3 -->
<!-- q: Which method finds the directions of greatest variance to compress features? | from sklearn.decomposition import ___ | PCA | Principal component analysis. -->

<!-- simple: Clustering groups similar points. Dimensionality reduction shrinks features. -->
<!-- deep: k-means, PCA and their limits. -->

### Reinforcement learning in brief
In **reinforcement learning** an agent observes a **state**, takes an **action**, receives a **reward** and moves to a new state. The goal is a **policy**, a rule for choosing actions, that maximises the total reward over time. The central tension is **exploration** (try new actions to learn) versus **exploitation** (use what already works). **Q-learning** stores a value for each state-action pair and updates it from experience; deep RL replaces the table with a neural network. A **multi-armed bandit** is the simplest case, with one state, and it is widely used for choosing between ads or recommendations.

RL needs a safe place to practise (a simulator or a carefully limited live test), a well-designed reward and patience. A badly specified reward gets exploited: an agent rewarded for score may find a loop that gains points without doing the task, which is called **reward hacking**. This matters later: RL from human feedback is used to align language models ([Large Language Models](#large-language-models)), and agents ([AI Agents](#ai-agents)) face the same exploration and reward-design questions.

- **Policy, value function, reward:** what to do, how good a state is, the feedback signal.
- **Epsilon-greedy:** explore randomly with probability epsilon, otherwise exploit.
- **Episode:** one run from start to end.
- **Off-policy and on-policy:** learning from any data, or only from the current policy's actions.
- **Reward hacking:** exploiting a flaw in the reward.

<!-- flow: State:eye|Action:gear|Reward:chart|Update policy:robot -->
<!-- say: The agent sees the state. | It acts and receives a reward. | It updates its policy and tries again. -->
<!-- ex: 4 -->
<!-- q: In RL, trying new actions to learn instead of using the best known one is called ___ | explore_or_exploit = '___' | exploration | The opposite is exploitation. -->

<!-- simple: An agent learns by trying actions and getting rewards. -->
<!-- deep: State, action, reward and policy. -->

### Evaluation: metrics, splits and baselines
Choose the metric before training, from the cost of mistakes. For regression use **MAE** (average absolute error, easy to explain), **RMSE** (punishes large errors) and **R²** (share of variance explained). For classification, **accuracy** misleads on imbalanced data. The **confusion matrix** counts true and false positives and negatives. **Precision** (of the cases flagged, how many are right) and **recall** (of the real cases, how many were found) trade off through the threshold; **F1** combines them. **ROC AUC** summarises ranking quality across thresholds, and **PR AUC** is more informative when positives are rare. For probabilities, check **calibration** and use log loss or the Brier score.

Split honestly. Use **train, validation and test** sets: train to learn, validation to tune, and the test set once at the end. **Cross-validation** averages over several splits for a steadier estimate; use **stratified** folds for classification, **group** folds when rows from one entity are related and **time-series splits** when order matters. Always compare with a **baseline**: scikit-learn's `DummyClassifier` and `DummyRegressor` give the score for always predicting the majority class or the mean. If the model cannot beat the dummy, stop and look at the data. Report uncertainty (a standard deviation across folds) and look at errors by segment, not just the average.

- **Confusion matrix:** the four counts behind every classification metric.
- **Precision and recall:** correctness of flags and completeness of detection.
- **ROC AUC and PR AUC:** threshold-free ranking scores.
- **Stratified, group and time-series splits:** the right fold type for the data.
- **Error analysis:** reading the mistakes to find what to fix.

<!-- flow: Choose metric:chart|Dummy baseline:check|Cross-validate:gear|Test once:eye -->
<!-- say: Pick the metric from the cost of errors. | Score a dummy baseline first. | Cross-validate, then touch the test set once. -->
<!-- ex: 5 -->
<!-- q: Which scikit-learn class gives the always-predict-the-majority baseline? | from sklearn.dummy import ___ | DummyClassifier | It is the trivial benchmark. -->

<!-- simple: Choose the metric first, then split data honestly. -->
<!-- deep: Train, validation and test sets, baselines, precision, recall and F1. -->

### Tuning, imbalance and model selection
**Hyperparameters** control how a model learns (tree depth, learning rate, regularisation). Tune them on validation data, never on the test set. **Grid search** tries every combination; **random search** samples combinations and usually finds good settings faster; **Bayesian optimisation** (Optuna) uses past trials to choose the next. Always tune inside cross-validation and put preprocessing inside the pipeline. Start with a small search on the few settings that matter most, and stop when gains are smaller than the noise between folds.

For **imbalanced classes**, try in order: pick a metric that suits it (PR AUC, recall at a fixed precision), use **class weights**, move the decision threshold, and only then try **resampling** such as SMOTE, applied inside the training folds only. Collecting more minority examples is often best of all. For model selection, prefer the simplest model that meets the requirement; compare **learning curves** (score versus training size) to see whether more data or a better model would help. If training and validation scores are both low, you have high bias; if training is high and validation low, high variance.

- **Random search and Optuna:** efficient hyperparameter search.
- **Class weights:** make rare-class errors cost more.
- **Threshold tuning:** choose the cut-off from precision and recall needs.
- **Learning curve:** shows whether to add data or change the model.
- **Early stopping:** halt boosting when validation stops improving.

<!-- flow: Define search space:doc|Random search in CV:gear|Pick simplest good model:check|Test once:eye -->
<!-- say: Decide which few settings to search. | Run a randomised search inside cross-validation. | Choose the simplest model that meets the need. -->
<!-- ex: 5 -->
<!-- q: Which scikit-learn class samples random hyperparameter combinations? | from sklearn.model_selection import ___SearchCV | Randomized | It is the alternative to grid search. -->

<!-- simple: Hyperparameters are settings you tune. Imbalance needs care. -->
<!-- deep: Cross-validation, grid search, class weights and resampling. -->

### Engineering ML well: Google's rules and the ML Test Score
Google's *Rules of Machine Learning* has a clear message: most of the gains come from good features and good engineering, not from fancier algorithms. Some of its rules most useful to a beginner: launch the first version with a simple model and a solid pipeline; **design and implement metrics first**; choose ML over a complex heuristic only when it clearly helps; **test the infrastructure independently** of the model; log the features at serving time and reuse them for training to avoid **training-serving skew**; and watch for feedback loops where the model's own decisions shape its future data.

The *ML Test Score* rubric (Breck and colleagues at Google) adds a checklist, treating training like compilation where both code and data are the source. Test the **data** (schema, ranges, privacy controls), the **model** (compare to a baseline, check slices, test for staleness), the **infrastructure** (can you reproduce training, roll back a model, run the serving pipeline end to end?) and **monitoring** (are inputs and predictions drifting, are features available on time?). Even a few of these tests put a project well ahead of the average. [MLOps and LLMOps](#mlops-llmops) turns them into pipelines and dashboards.

- **Training-serving skew:** features that differ between training and production.
- **Data tests:** schema, range and distribution checks.
- **Slice analysis:** scores for subgroups, not just the average.
- **Reproducibility:** same code, data and seed give the same model.
- **Rollback:** the ability to return to the previous model quickly.

<!-- flow: Metrics first:chart|Simple model and pipeline:gear|Test data and model:check|Monitor and roll back:eye -->
<!-- say: Decide the metrics before the model. | Ship a simple model on a solid pipeline. | Test the data and model, then monitor and keep a rollback. -->
<!-- ex: 5 -->
<!-- q: Features that are computed differently in training and in production cause training-serving ___ | skew = '___' | skew | Log serving features to prevent it. -->

<!-- simple: Good ML is mostly good engineering. -->
<!-- deep: Rules of ML and test scores for pipelines. -->

### More classic tools: collinearity, elastic net, AdaBoost, association rules, time series and HMMs
Interviews and real projects keep returning to a handful of older tools. **Multicollinearity** means two or more features carry nearly the same information, so a linear model cannot tell their effects apart: coefficients swing wildly and change sign between samples even when predictions stay fine. Measure it with the **variance inflation factor (VIF)**: regress each feature on all the others, and VIF = 1 / (1 - R squared). A common rule of thumb treats a VIF above about 5 to 10 as a warning. Fix it by dropping or combining features, or by using regularisation. **Elastic net** blends the L1 and L2 penalties, so it can zero out useless features like Lasso while keeping groups of correlated features together like Ridge.

**AdaBoost** is the older, simpler boosting method: it trains weak learners (often one-split "stumps") in turn, raises the weight of the rows the last learner got wrong, and combines the learners with a weighted vote. Gradient boosting generalises the idea to any differentiable loss and is the usual modern default on tabular data.

**Association rules** (market-basket analysis) find items that appear together. For a rule A -> B, **support** is how often A and B occur together, **confidence** is the share of A-baskets that also contain B, and **lift** is confidence divided by how common B is on its own; lift above 1 means A and B appear together more than chance. Apriori and FP-Growth are the algorithms that search for frequent itemsets without counting every combination. **Collaborative filtering** recommends by similarity of behaviour (people who liked what you liked), while **content-based** recommenders use item features; both suffer the **cold start** problem for new users and items.

**Time series** data has an order, so you must split by time (train on the past, test on the future) and never shuffle. Always beat the simple baselines first: the naive forecast (tomorrow equals today) and the seasonal naive forecast (tomorrow equals the same day last week). Classical models such as ARIMA (autoregression, differencing, moving average) and its seasonal form SARIMA, and exponential smoothing, model trend and seasonality; watch for **concept drift**, where the pattern itself changes. **Hidden Markov models** describe a sequence generated by hidden states that you only see through noisy observations, for example speech sounds or market regimes; the **EM algorithm** is the general recipe for fitting models with hidden variables (it also fits Gaussian mixtures).

- **VIF:** how well the other features predict this one; high means redundant.
- **Lift:** confidence divided by the base rate of the consequent; above 1 is a real association.
- **Time split:** train on earlier dates, test on later dates.
- **Seasonal naive:** the baseline every forecast must beat.
- **Cold start:** no history for a new user or item.

<!-- flow: Check correlation:chart|Pick a baseline:gear|Fit the model:robot|Test on later data:check -->
<!-- say: Correlated features hide each other's effect, so measure VIF. | Beat the naive and seasonal naive baselines before anything fancy. | Always split time series by date, never at random. -->
<!-- ex: 6 -->
<!-- q: A rule's lift above 1 means the items appear together ___ than chance | lift = '___'  # more or less | more | Lift is confidence divided by the base rate. -->

<!-- simple: More classic tools cover special cases. -->
<!-- deep: Collinearity, elastic net, AdaBoost, association rules and time series. -->

### Kernels, polynomial features, voting and learning curves
When a straight line cannot separate the classes, you can bend the problem instead of the model. **Polynomial features** add products of the inputs (squares, cross terms) so a linear model can draw a curved boundary, at the cost of many more columns. A **kernel** gets a similar effect without building those columns: a support vector machine with an RBF kernel scores how close two points are, so it can carve flexible regions. Its two main settings pull in opposite directions: **C** sets how strictly it punishes training mistakes, and **gamma** sets how local each point's influence is (a large gamma tends to overfit). Always scale features first, because kernels are distance based.

A **voting ensemble** combines different models by majority (hard voting) or by averaging probabilities (soft voting). It helps most when the members make different mistakes, and it is not guaranteed to beat the best single member. **Learning curves** plot training and validation scores as the training set grows, and they tell you what to do next: a large, persistent gap means variance (overfitting, so simplify or regularise, and more data helps only if the gap is closing), while both scores low and close means bias (use a richer model or better features).

- **Polynomial features:** curved boundaries for linear models; many columns.
- **RBF kernel SVM:** local, flexible; tune C and gamma; scale first.
- **Voting:** hard (majority) or soft (average probabilities); diverse members.
- **Learning curve:** gap shows variance, low plateau shows bias.

<!-- flow: Scale the features:gear|Try a kernel or polynomial terms:box|Check the learning curve:chart|Vote only if members differ:users -->
<!-- say: Kernels bend the boundary without building every column. | A big gap between train and validation means variance. | An ensemble is not guaranteed to beat its best member. -->
<!-- ex: 7 -->
<!-- q: In an RBF SVM, a very large ___ makes each point's influence very local and tends to overfit | model = SVC(kernel='rbf', ___=50)  # how local each point's influence is | gamma | C controls how strictly mistakes are punished. -->

<!-- simple: Kernels and extra features let simple models bend. -->
<!-- deep: Polynomial features, voting ensembles and learning curves. -->

### K-nearest neighbours and why feature scaling matters
**K-nearest neighbours (KNN)** has almost no training step. To classify a new point it measures the distance to every stored example, takes the **k** closest and lets them vote. A small k follows the data closely and chases noise; a large k smooths it out and can blur real boundaries, so you choose k with validation data, using an odd k for two classes to avoid ties.

Everything depends on distance, and distance depends on units. If one feature is measured in thousands (income) and another in single digits (age), the big one dominates the distance and the small one is ignored. **Scaling** puts features on a comparable footing, for example by standardising each to mean 0 and standard deviation 1, and you fit the scaler on the training data only. In the example, the same KNN scores 0.51 accuracy on raw features and 0.81 once they are scaled. KNN also stores all its data and compares against every example, so prediction gets slow as data grows; approximate nearest-neighbour indexes (the same idea as in vector search) fix that.

- **KNN:** classify by a vote of the k closest stored examples.
- **Small k:** noisy; **large k:** blurry.
- **Distance depends on units:** large-valued features dominate.
- **Scale first:** standardise, fitting on training data only.
- **Slow to predict:** compares against every stored example.

<!-- flow: New point:users|Measure distances:gear|Take k nearest:box|Vote on the label:check|Scale features first:shield -->
<!-- say: KNN looks at the k closest stored examples. | Distance depends on feature units. | Scaling stops a big-valued feature dominating. | Fit the scaler on training data only. -->
<!-- ex: 8 -->
<!-- q: What should you do to features measured on very different scales before using KNN? | Apply feature ___ | scaling/standardisation/normalisation/standardization/normalization | Put them on a comparable footing. -->

<!-- simple: KNN votes among the nearest examples, so scale matters. -->
<!-- deep: Distance depends on feature scale; standardise first. -->

## Commands and examples
### Frame the problem: baseline first
A dummy model sets the bar. Here accuracy looks excellent and means nothing.
```python
import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score

rng = np.random.default_rng(0)
X = rng.normal(size=(2000, 4))
y = (X[:, 0] + 0.5 * X[:, 1] + rng.normal(0, 1, 2000) > 2.2).astype(int)      # rare positive class
print("positives:", y.mean().round(3))

dummy = DummyClassifier(strategy="most_frequent").fit(X, y)
p = dummy.predict(X)
print("accuracy", round(accuracy_score(y, p), 3), "recall", recall_score(y, p), "precision", precision_score(y, p, zero_division=0))
```

**Predict first.** What is the goal of this example: Frame the problem: baseline first? <details><summary>Check your prediction</summary>A dummy model sets the bar. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from sklearn.dummy import DummyClassifier</code>
3. Read: <code>from sklearn.metrics import accuracy_score, precision_score, recall...</code>
4. Read: <code>rng = np.random.default_rng(0)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Regression and regularisation
```python
import numpy as np
from sklearn.linear_model import Lasso, LinearRegression, Ridge
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error

rng = np.random.default_rng(0)
X = rng.normal(size=(120, 30))
true = np.zeros(30); true[:3] = [3.0, -2.0, 1.5]               # only three features matter
y = X @ true + rng.normal(0, 1.0, 120)
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.4, random_state=0)

for name, m in [("linear", LinearRegression()), ("ridge", Ridge(alpha=10)), ("lasso", Lasso(alpha=0.1))]:
    m.fit(Xtr, ytr)
    print(f"{name:7s} test MAE {mean_absolute_error(yte, m.predict(Xte)):.2f}   non-zero coefficients: {(abs(m.coef_) > 1e-6).sum()}")
```

**Predict first.** What is the goal of this example: Regression and regularisation? <details><summary>Check your prediction</summary>Regression and regularisation Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from sklearn.linear_model import Lasso, LinearRegression, Ridge</code>
3. Read: <code>from sklearn.model_selection import train_test_split</code>
4. Read: <code>from sklearn.metrics import mean_absolute_error</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Trees, forests and boosting on tabular data
```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

X, y = make_classification(n_samples=1500, n_features=12, n_informative=5, weights=[0.85], random_state=0)
cv = StratifiedKFold(5, shuffle=True, random_state=0)
models = {
    "logistic": make_pipeline(StandardScaler(), LogisticRegression(max_iter=500)),
    "deep tree": DecisionTreeClassifier(random_state=0),
    "forest": RandomForestClassifier(200, random_state=0),
    "boosting": HistGradientBoostingClassifier(random_state=0),
}
for name, m in models.items():
    s = cross_val_score(m, X, y, cv=cv, scoring="average_precision")      # PR AUC suits the imbalance
    print(f"{name:10s} PR AUC {s.mean():.3f} +/- {s.std():.3f}")
```

**Predict first.** What is the goal of this example: Trees, forests and boosting on tabular data? <details><summary>Check your prediction</summary>Trees, forests and boosting on tabular data Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from sklearn.datasets import make_classification</code>
3. Read: <code>from sklearn.ensemble import HistGradientBoostingClassifier, Random...</code>
4. Read: <code>from sklearn.linear_model import LogisticRegression</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Clustering and PCA
```python
import numpy as np
from sklearn.cluster import KMeans
from sklearn.datasets import make_blobs
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

X, _ = make_blobs(n_samples=600, centers=4, n_features=8, cluster_std=1.5, random_state=3)
X = StandardScaler().fit_transform(X)
for k in range(2, 8):
    labels = KMeans(k, n_init=10, random_state=0).fit_predict(X)
    print(k, "silhouette", round(silhouette_score(X, labels), 3))

pca = PCA().fit(X)
print("variance kept by 2 components:", pca.explained_variance_ratio_[:2].sum().round(3))
```

**Predict first.** What is the goal of this example: Clustering and PCA? <details><summary>Check your prediction</summary>Clustering and PCA Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from sklearn.cluster import KMeans</code>
3. Read: <code>from sklearn.datasets import make_blobs</code>
4. Read: <code>from sklearn.decomposition import PCA</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### A tiny reinforcement learning bandit
Epsilon-greedy: explore a little, exploit the best arm.
```python
import numpy as np

rng = np.random.default_rng(0)
true_rates = np.array([0.2, 0.5, 0.35])          # unknown to the agent
counts = np.zeros(3); values = np.zeros(3); total = 0.0
eps = 0.1
for t in range(5000):
    arm = rng.integers(3) if rng.random() < eps else int(values.argmax())     # explore or exploit
    reward = float(rng.random() < true_rates[arm])
    counts[arm] += 1
    values[arm] += (reward - values[arm]) / counts[arm]                       # running average
    total += reward
print("pulls per arm:", counts.astype(int), "estimates:", values.round(2), "average reward:", round(total / 5000, 3))
```

**Predict first.** What is the goal of this example: A tiny reinforcement learning bandit? <details><summary>Check your prediction</summary>Epsilon-greedy: explore a little, exploit the best arm. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(0)</code>
3. Read: <code>true_rates = np.array(&#91;0.2, 0.5, 0.35&#93;)          # unknown to the a...</code>
4. Read: <code>counts = np.zeros(3); values = np.zeros(3); total = 0.0</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Evaluation: a confusion matrix, the threshold trade-off and a tuned model
```python
import numpy as np
from scipy.stats import loguniform, randint
from sklearn.datasets import make_classification
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import classification_report, confusion_matrix, precision_recall_curve
from sklearn.model_selection import RandomizedSearchCV, train_test_split

X, y = make_classification(n_samples=3000, n_features=15, n_informative=6, weights=[0.92], random_state=1)
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, stratify=y, random_state=1)

search = RandomizedSearchCV(
    HistGradientBoostingClassifier(random_state=1),
    {"learning_rate": loguniform(0.01, 0.3), "max_depth": randint(2, 8), "min_samples_leaf": randint(10, 60)},
    n_iter=12, cv=4, scoring="average_precision", random_state=1, n_jobs=1,
).fit(Xtr, ytr)                                            # tune on training data with cross-validation only
print("best params:", {k: (round(v, 3) if isinstance(v, float) else v) for k, v in search.best_params_.items()})

proba = search.predict_proba(Xte)[:, 1]
prec, rec, thr = precision_recall_curve(yte, proba)
ok = np.where(prec[:-1] >= 0.8)[0]                         # smallest threshold that gives precision >= 0.8
t = thr[ok[0]] if len(ok) else 0.5
print("chosen threshold:", round(float(t), 3))
pred = (proba >= t).astype(int)
print(confusion_matrix(yte, pred))
print(classification_report(yte, pred, digits=3))
```

**Predict first.** What is the goal of this example: Evaluation: a confusion matrix, the threshold trade-off and a tuned model? <details><summary>Check your prediction</summary>Evaluation: a confusion matrix, the threshold trade-off and a tuned model Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from scipy.stats import loguniform, randint</code>
3. Read: <code>from sklearn.datasets import make_classification</code>
4. Read: <code>from sklearn.ensemble import HistGradientBoostingClassifier</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Collinearity, an association rule and a time-series baseline
Measure VIF by hand, compute support, confidence and lift for one rule, and beat a naive forecast with a seasonal naive one.
```python
import numpy as np

rng = np.random.default_rng(1)
n = 400
x1 = rng.normal(size=n)
x2 = 0.95 * x1 + rng.normal(scale=0.2, size=n)       # nearly a copy of x1
x3 = rng.normal(size=n)                              # independent
X = np.column_stack([x1, x2, x3])

def vif(X):
    out = []
    for j in range(X.shape[1]):
        y = X[:, j]
        A = np.column_stack([np.delete(X, j, axis=1), np.ones(len(X))])
        beta = np.linalg.lstsq(A, y, rcond=None)[0]
        r2 = 1 - ((y - A @ beta) ** 2).sum() / ((y - y.mean()) ** 2).sum()
        out.append(1 / (1 - r2))
    return np.round(out, 1)
print("VIF per feature:", vif(X), "(x1 and x2 are redundant)")

baskets = [{"bread", "milk"}, {"bread", "eggs"}, {"bread", "milk", "eggs"}, {"milk"},
           {"bread", "milk"}, {"eggs"}, {"bread", "milk", "tea"}, {"tea"}]
n_b = len(baskets)
a_and_b = sum(1 for b in baskets if {"bread", "milk"} <= b)
a = sum(1 for b in baskets if "bread" in b)
m = sum(1 for b in baskets if "milk" in b)
support, confidence = a_and_b / n_b, a_and_b / a
lift = confidence / (m / n_b)
print(f"bread -> milk: support {support:.2f}, confidence {confidence:.2f}, lift {lift:.2f}")

t = np.arange(140)
series = 50 + 0.1 * t + 10 * np.sin(2 * np.pi * t / 7) + rng.normal(scale=1.5, size=140)
train, test = series[:126], series[126:]            # split by time, never shuffled
naive = np.full(len(test), train[-1])
seasonal = np.array([train[-7 + (i % 7)] for i in range(len(test))])
mae = lambda p: float(np.abs(test - p).mean())
print(f"naive MAE {mae(naive):.2f}, seasonal naive MAE {mae(seasonal):.2f}")
```

**Predict first.** What is the goal of this example: Collinearity, an association rule and a time-series baseline? <details><summary>Check your prediction</summary>Measure VIF by hand, compute support, confidence and lift for one rule, and beat a naive forecast with a seasonal naive one. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(1)</code>
3. Read: <code>x1 = rng.normal(size=n)</code>
4. Read: <code>x2 = 0.95 * x1 + rng.normal(scale=0.2, size=n)       # nearly a cop...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Kernels, a voting ensemble and a learning curve on curved data
Needs scikit-learn; numbers vary a little between versions.
```python
import numpy as np
from sklearn.datasets import make_moons
from sklearn.model_selection import train_test_split, learning_curve
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler, PolynomialFeatures
from sklearn.svm import SVC
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import VotingClassifier

X, y = make_moons(n_samples=600, noise=0.25, random_state=0)
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=0)

linear = make_pipeline(StandardScaler(), LogisticRegression())
poly = make_pipeline(PolynomialFeatures(3), StandardScaler(), LogisticRegression(max_iter=1000))
rbf = make_pipeline(StandardScaler(), SVC(kernel="rbf", C=1.0, gamma=1.0))
for name, m in (("linear", linear), ("poly-3 features", poly), ("rbf kernel", rbf)):
    print("%-16s test accuracy %.3f" % (name, m.fit(Xtr, ytr).score(Xte, yte)))

vote = VotingClassifier([("lr", poly), ("svm", rbf), ("tree", DecisionTreeClassifier(max_depth=4, random_state=0))],
                        voting="hard")
print("hard voting      test accuracy %.3f" % vote.fit(Xtr, ytr).score(Xte, yte))

# Learning curve: gap between train and validation says what to do next.
sizes, tr, va = learning_curve(DecisionTreeClassifier(random_state=0), Xtr, ytr,
                               train_sizes=[0.2, 0.6, 1.0], cv=5)
for s, a, b in zip(sizes, tr.mean(1), va.mean(1)):
    print("n=%3d train %.2f validation %.2f gap %.2f" % (s, a, b, a - b))
gap = (tr.mean(1) - va.mean(1))[-1]
print("train is perfect and the gap stays near %.2f as n grows: more rows barely help; limit depth or add regularisation" % gap)
print("note: voting beat linear but not the best single member here; an ensemble is not guaranteed to win")
```

**Predict first.** What is the goal of this example: Kernels, a voting ensemble and a learning curve on curved data? <details><summary>Check your prediction</summary>Needs scikit-learn; numbers vary a little between versions. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from sklearn.datasets import make_moons</code>
3. Read: <code>from sklearn.model_selection import train_test_split, learning_curve</code>
4. Read: <code>from sklearn.pipeline import make_pipeline</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### KNN from scratch: raw features against scaled features
The same classifier and data, scored with and without scaling, and across several values of k. Save it as `ai_knn.py`.
```python
"""k-nearest neighbours from scratch, and why feature scaling changes the answer."""
import math, random
from collections import Counter
random.seed(2)
def make(n):
    rows = []
    for _ in range(n):
        c = random.choice([0, 1])
        age = random.gauss(30 if c == 0 else 45, 6)                          # informative: classes sit 2.5 SDs apart
        income = random.gauss(300_000 if c == 0 else 320_000, 60_000)        # almost useless, but huge numbers
        rows.append(([age, income], c))
    return rows
train, test = make(300), make(200)

def knn(train, x, k, dist):
    near = sorted(train, key=lambda r: dist(r[0], x))[:k]
    return Counter(c for _, c in near).most_common(1)[0][0]
accuracy = lambda k, dist: sum(knn(train, x, k, dist) == y for x, y in test) / len(test)

mu = [sum(r[0][j] for r in train) / len(train) for j in range(2)]
sd = [(sum((r[0][j] - mu[j]) ** 2 for r in train) / len(train)) ** 0.5 for j in range(2)]
scaled = lambda a, b: math.dist([(a[j] - mu[j]) / sd[j] for j in range(2)], [(b[j] - mu[j]) / sd[j] for j in range(2)])
raw = accuracy(5, math.dist); fixed = accuracy(5, scaled)
print(f"k=5  raw distance {raw:.2f}   scaled distance {fixed:.2f}")
assert fixed > raw + 0.15                                                   # income swamped age until we scaled
print("scaled, by k:", {k: round(accuracy(k, scaled), 2) for k in (1, 5, 15, 51)})
assert accuracy(1, scaled) <= max(accuracy(k, scaled) for k in (5, 15, 51))  # k=1 chases noise
```

**Predict first.** What is the goal of this example: KNN from scratch: raw features against scaled features? <details><summary>Check your prediction</summary>The same classifier and data, scored with and without scaling, and across several values of k. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>&quot;&quot;&quot;k-nearest neighbours from scratch, and why feature scaling chang...</code>
2. Read: <code>import math, random</code>
3. Read: <code>from collections import Counter</code>
4. Read: <code>random.seed(2)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, random
```
<details><summary>Check the blanks</summary><code>math</code></details>

## Try it
### Lab 1: Baseline then model
Goal: prove a model adds value.
1. Take a tabular dataset (or the generated one above) with an imbalanced target.
2. Score a `DummyClassifier`, logistic regression and gradient boosting with stratified cross-validation and the metric you chose.
3. Write down the gain over the dummy.

**Verify:** you can say, in one line, why you chose the metric and how much better the model is than guessing.

### Lab 2: Break it with leakage
Goal: see a too-good score.
1. Add a feature that is computed from the target (for example the target plus noise).
2. Watch the score jump, then remove it.
3. Run your model on a time-ordered split and note the gap versus a random split.

**Verify:** you can explain how you would detect a leak you did not create yourself.

### Lab 3: Tune without peeking
Goal: honest tuning.
1. Run a randomised search with cross-validation on the training split.
2. Evaluate the best model once on the test split.
3. Compare the cross-validation score and the test score.

**Verify:** the two scores are close, and the test set was touched exactly once.

### Lab 4: Pick a threshold from a business rule
Goal: tie the model to a decision.
1. Suppose a missed fraud costs 50 and a false alarm costs 2.
2. Compute the expected cost for thresholds from 0.05 to 0.95.
3. Choose the threshold with the lowest cost.

**Verify:** the chosen threshold differs from 0.5, and you can explain why.

### Lab 5: Cluster and name the groups
Goal: make unsupervised results useful.
1. Cluster customers on scaled features with k-means for several k.
2. Choose k from the silhouette score and common sense.
3. Describe each group in a sentence and say what you would do differently for each.

**Verify:** a non-technical colleague agrees the groups make sense.

### Lab 6: A small test suite for a model
Goal: put the ML Test Score ideas into code.
1. Write tests for data (column types and ranges), the model (beats the dummy, a minimum score on a fixed sample) and the pipeline (the saved model loads and predicts the right shape).
2. Run them with pytest.

**Verify:** breaking one of the three on purpose makes a test fail.

### Lab 7: Break distance on purpose
Goal: see how units decide the answer.
1. Multiply one feature in the example by 1,000 and re-run without scaling.
2. Then scale and re-run.

**Verify:** accuracy drops without scaling and recovers with it, and you can explain why.

## Common mistakes
- **Reporting accuracy on imbalanced data** — a lazy model looks great → use precision, recall, PR AUC and a dummy baseline.
- **Fitting preprocessing on all data** — leakage → use a pipeline and fit on training only.
- **Tuning on the test set** — an optimistic final score → tune with cross-validation, test once.
- **Random splits for time or grouped data** — related rows leak → use time-series or group splits.
- **Starting with the most complex model** — hard to debug and explain → baseline, then a simple model, then boosting.
- **Ignoring features and data quality** — most gains come from there → invest in features and checks first.
- **Treating feature importance as cause** — it shows association → be careful with claims, use experiments for cause.
- **No monitoring after launch** — quiet decay as data changes → track inputs, outputs and a business metric.

- **Fitting the scaler on all the data** - test information leaks into training → fit on training data only, then apply to the test set.

## Security notes
- **Poisoned training data** — an attacker who can write to your data can bias or backdoor a model; control write access, track provenance and review sudden shifts.
- **Evasion** — small crafted changes to inputs can flip a classifier (fraud and spam filters are attacked this way); monitor for adversarial patterns and keep rules as a second layer.
- **Privacy leakage** — models can memorise rows; membership inference may reveal whether a person was in the data; minimise personal data and consider differential privacy for sensitive cases.
- **Unsafe model files** — loading `pickle` or `joblib` from untrusted sources can run code; verify source and hash, and prefer safe formats for sharing.
- **Fairness and harm** — check scores by group before deploying decisions about people, and keep a human route for appeal.
- **Model theft and abuse** — an exposed prediction API can be probed to copy the model; use rate limits and authentication ([AI Backend and APIs](#ai-backend-apis)).

## Interview questions
**Q:** Explain the bias-variance trade-off.
**A:** A model that is too simple misses the pattern (high bias, underfits). One that is too flexible fits noise (high variance, overfits). Regularisation, more data, simpler models and ensembling move the balance, and learning curves show which side I am on.

**Q:** Why can accuracy be misleading, and what do you use instead?
**A:** With rare positives a model that always predicts the majority class scores high. I use precision, recall, F1, PR AUC and the confusion matrix, and I choose a threshold from the costs of each error.

**Q:** Random forest versus gradient boosting?
**A:** A forest averages many independent deep trees to reduce variance and needs little tuning. Boosting builds shallow trees in sequence to reduce bias, usually scores higher on tabular data, and needs more careful tuning and early stopping.

**Q:** How do you avoid data leakage?
**A:** Split before any learning, fit all preprocessing on the training folds inside a pipeline, build features with only information available at prediction time and use time or group splits for related rows.

**Q:** When would you choose logistic regression over a boosted model?
**A:** When I need explainable coefficients, a fast, stable baseline, well-calibrated probabilities or very little data, or when the gain from boosting is within the noise.

**Q:** What is cross-validation and why use it?
**A:** It trains and scores a model on several different splits and averages them, which gives a steadier estimate and a spread, and it is the right way to tune without touching the test set.

**Q:** What is training-serving skew?
**A:** A difference between how features are computed in training and in production. I prevent it by sharing the pipeline, logging serving features and testing them against training values.

**Q:** Explain exploration versus exploitation.
**A:** Exploration tries uncertain actions to learn about them, exploitation uses the action that looks best now. Too little exploration locks in a poor choice, too much wastes reward; epsilon-greedy and Thompson sampling manage the balance.

**Q:** How do you choose a metric for a model?
**A:** I start from the business cost of each kind of error, then pick a metric that reflects it, such as recall for catching rare fraud or precision when false alarms are expensive. I also track a simple baseline for comparison.

**Q:** What is regularisation and which kinds exist?
**A:** It penalises complexity to reduce overfitting. Ridge (L2) shrinks weights, Lasso (L1) can set some to zero, and elastic net mixes both.

**Q:** When is a time-based split necessary?
**A:** When rows are ordered in time or the model predicts the future. Training on the past and testing on later data avoids leaking future information.

**Q:** How do you detect and treat multicollinearity?
**A:** Check pairwise correlations and the variance inflation factor, then drop or combine redundant features, or use regularisation or a tree-based model.


**Q:** When would you use a kernel SVM instead of adding polynomial features?
**A:** When the boundary is curved and adding many polynomial columns would be slow or noisy. An RBF kernel gets flexible boundaries from point-to-point similarity, but I scale the features first and tune C and gamma with cross-validation.

**Q:** How do you read a learning curve?
**A:** If training is near perfect and validation stays well below it, the gap is variance, so I simplify or regularise and check whether more data closes the gap. If both scores are low and close, it is bias, so I need a richer model or better features.

**Q:** Why must features be scaled for KNN but not for a decision tree?
**A:** KNN is built on distances, so a feature with large numbers dominates them. A tree splits on one feature at a time against a threshold, so the units do not change which split is best.

## Quiz
### What is the main danger of judging a fraud model by accuracy when only 2% of cases are fraud?
- [ ] Accuracy is too hard to compute
- [x] A model that never flags fraud scores 98% and is useless
- [ ] Accuracy cannot be used for classification
- [ ] Accuracy only works on regression
> Use precision, recall and PR AUC with a baseline.

### Which describes overfitting?
- [ ] Poor scores on training and test data
- [x] Great on training data, poor on new data
- [ ] A model that trains too fast
- [ ] Too few features
> It memorises noise.

### What does Lasso (L1) regularisation do that Ridge does not?
- [ ] It removes the need for scaling
- [x] It can set some coefficients exactly to zero
- [ ] It increases variance
- [ ] It works only for classification
> That performs a kind of feature selection.

### Why does bagging (random forest) reduce overfitting compared with one deep tree?
- [ ] It uses fewer features
- [x] It averages many trees trained on different samples, cutting variance
- [ ] It uses shallower trees only
- [ ] It removes noise from labels
> Averaging uncorrelated errors cancels some of them.

### Which split is right when each customer has many rows?
- [ ] A plain random row split
- [x] A group split so a customer is only in one set
- [ ] No split
- [ ] Sorting by id
> Otherwise the same customer leaks across sets.

### What is the correct use of the test set?
- [ ] Tuning hyperparameters
- [x] One final check of the chosen model
- [ ] Choosing features
- [ ] Training the final model
> Repeated peeking makes the score optimistic.

### What does k-means require you to do before running it?
- [ ] Add labels
- [x] Scale features and choose k
- [ ] Remove all outliers by hand
- [ ] Convert to images
> It uses distances, so scale matters.

### In reinforcement learning, what is a policy?
- [ ] The reward signal
- [x] The rule for choosing an action in each state
- [ ] The dataset
- [ ] The loss function
> The goal is the policy that maximises total reward.

### According to Google's Rules of ML, where do most gains usually come from?
- [ ] More complex algorithms
- [x] Good features and sound engineering
- [ ] Larger GPUs
- [ ] Longer training
> Do ML like the engineer you are, not the ML expert you are not.

### What does a PR AUC tell you that ROC AUC may hide on rare-positive data?
- [ ] Nothing, they are identical
- [x] How well the model keeps precision as recall rises, which matters when positives are rare
- [ ] The training time
- [ ] The number of features
> ROC AUC can look high because of the many true negatives.

### Income is in naira (hundreds of thousands) and age is in years. What happens to unscaled KNN?
- [ ] Both count equally
- [x] Income dominates the distance and age is almost ignored
- [ ] Age dominates
- [ ] KNN refuses to run
> Distances are driven by the feature with the largest numbers until you scale.

### Recall (Python for AI): which scikit-learn method trains a model?
- [ ] print
- [ ] open
- [ ] join
- [x] fit
> fit trains the model.

### Recall (AI Math): what does gradient descent minimise?
- [ ] A file
- [ ] A server
- [x] A loss
- [ ] A cost centre
> It minimises a loss.

### Recall (Data Engineering): what is data leakage?
- [x] Test information in training
- [ ] A power cut
- [ ] A slow disk
- [ ] A network drop
> Leakage inflates scores.

## Cheat sheet
| Need | Tool | Note |
|---|---|---|
| Baseline | `DummyClassifier`, `DummyRegressor` | Always run first |
| Linear models | `LogisticRegression`, `Ridge`, `Lasso` | Scale features |
| Strong tabular default | `HistGradientBoostingClassifier` | Early stopping |
| Variance cut | `RandomForestClassifier` | Little tuning |
| Clustering | `KMeans`, `DBSCAN` | Silhouette score |
| Compression | `PCA` | Check explained variance |
| Splits | `StratifiedKFold`, `GroupKFold`, `TimeSeriesSplit` | Match the data |
| Metrics | precision, recall, F1, PR AUC, MAE, RMSE | Pick before training |
| Tuning | `RandomizedSearchCV`, Optuna | In cross-validation |
| Imbalance | class weights, threshold, PR AUC | Resample inside folds |
| Guard rails | tests for data, model, infrastructure, monitoring | ML Test Score |
| KNN | Vote of the k nearest stored examples; no training; scale features; slow to predict at scale |

## Go deeper
- [Data Engineering for AI](#ai-data-engineering) before this one and [Deep Learning](#deep-learning) after.
- scikit-learn user guide, model selection and evaluation: https://scikit-learn.org/stable/model_selection.html
- Google, Rules of Machine Learning (Martin Zinkevich): https://developers.google.com/machine-learning/guides/rules-of-ml
- Breck et al., The ML Test Score: A Rubric for ML Production Readiness and Technical Debt Reduction (Google Research).
- Aurélien Géron, Hands-On Machine Learning with Scikit-Learn, Keras and TensorFlow (O'Reilly).
- Andrew Ng, Machine Learning Specialization (Coursera, DeepLearning.AI).
- Hands-On Machine Learning with Scikit-Learn and TensorFlow (Aurelien Geron, first edition): chapters on SVMs, ensembles, dimensionality reduction and autoencoders. The TensorFlow code in that edition is outdated; use the concepts and the current Keras documentation.
- scikit-learn user guide: nearest neighbours and preprocessing (`StandardScaler`) — the production versions of these ideas.
