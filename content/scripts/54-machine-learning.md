---
module: machine-learning
title: 98% accurate, and completely useless
length: 84
hook_style: contradiction
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Your model is ninety-eight percent accurate. It has never caught a single thief. | 98%, 0 CAUGHT | A trophy; behind it, a thief walks past | big number: 98% | 6 |
| 2 | How is that possible? | HOW? | The thief waves at the camera | drawing | 3 |
| 3 | Two payments in a hundred are fraud. Your model says: everything is fine. Always. | ALWAYS FINE | A stamp hits every payment: OK, OK, OK | drawing | 7 |
| 4 | And it is right ninety-eight times. | RIGHT 98 TIMES | A counter climbs | big number: 98 of 100 | 3 |
| 5 | So accuracy can lie. Ask two better questions. | 2 QUESTIONS | The trophy falls over | drawing | 4 |
| 6 | One. Of the real thieves, how many did we catch? That is recall. | 1. CAUGHT? | A net; two thieves, zero inside | diagram: recall | 6 |
| 7 | Two. Of the people we stopped, how many were really thieves? That is precision. | 2. REALLY THIEVES? | A queue of stopped people, most innocent | diagram: precision | 7 |
| 8 | Now train a real model. It learns from old payments with known answers. | LEARN FROM ANSWERS | Cards flip: payment, answer | diagram: features and labels | 6 |
| 9 | It scores one hundred percent. You are delighted. And you should be worried. | 100%? | Fireworks, then a record scratch | big number: 100% | 6 |
| 10 | It knew the exam questions. The test data was mixed into the training data. | KNEW THE EXAM | A student peeks at an answer sheet | drawing | 7 |
| 11 | So hide a part of the data. The model sees it once, at the end. | HIDE A PART | A drawer locks | diagram: train, validation, test | 7 |
| 12 | The honest score: it catches eight thieves out of ten, and stops a few good customers. | 8 OF 10 | The net holds eight | big number: 8/10 | 7 |
| 13 | Is that good? That depends on the price of each mistake. | PRICE OF MISTAKES | A scale: lost money, angry customer | diagram: scale | 5 |
| 14 | So the business picks the balance. Not the computer. | PEOPLE CHOOSE | A slider moves | diagram: threshold slider | 5 |
| 15 | Next time someone says ninety-eight percent, what do you ask? | WHAT DO YOU ASK? | The trophy returns, waiting | drawing | 5 |

**Held question:** How do you build a better one?
**What the viewer keeps:**
1. Recall: of the real cases, how many did we find? Precision: of those we flagged, how many were real?
2. Keep test data hidden until the end; a perfect score usually means a leak.
3. The threshold is a business choice about the price of each mistake.

**Who shares it:** Send this to whoever shows you a model's accuracy.
**Comment question:** Which mistake costs more in your work: missing one, or a false alarm?

**Payoff line:** CAUGHT HOW MANY? / Accuracy can hide total failure.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** 98% accurate and it never caught one thief. Two questions show you if a model is any good.
**Lessons that teach the rest:** The families of machine learning, Regression and classification basics, Trees, forests and boosting, Unsupervised learning: clustering and dimensionality reduction, Reinforcement learning in brief, Evaluation: metrics, splits and baselines, Tuning, imbalance and model selection, Engineering ML well: Google's rules and the ML Test Score, More classic tools: collinearity, elastic net, AdaBoost, association rules, time series and HMMs, Kernels, polynomial features, voting and learning curves and more
