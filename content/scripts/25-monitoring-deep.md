---
module: monitoring-deep
title: The graph says everything is fine. Users say it is broken.
length: 80
hook_style: contradiction
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | The average page takes a fifth of a second. Users are furious. | 200 MS | A calm green graph beside angry messages | big number: 200 ms | 6 |
| 2 | Both are true. How? | BOTH TRUE | The graph and the messages freeze side by side | diagram: split screen | 3 |
| 3 | Imagine one hundred people in a queue. Ninety-five wait one second. Five wait a minute. | 100 PEOPLE | A queue of five dots; they turn grey, one after another | drawing | 7 |
| 4 | The average is about four seconds. Nobody waited four seconds. | NOBODY DID | The number 4 crosses itself out | big number: 3.95 s | 5 |
| 5 | Averages hide the people who suffer. So ask a better question. | BETTER QUESTION | The average line fades out | diagram: average fades | 5 |
| 6 | How long did the slowest five percent wait? | SLOWEST 5% | The five dots light up red | diagram: p95 | 4 |
| 7 | For that, Prometheus counts requests in buckets. Under a tenth of a second. Under half. Under one. | BUCKETS | Balls drop into labelled buckets | diagram: histogram buckets | 8 |
| 8 | One query, and the real number appears. Two seconds. | 2 SECONDS | The graph redraws with a tall red line | terminal: histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m]))) | 5 |
| 9 | Now find who is slow. Split by page. It is only checkout. | ONLY CHECKOUT | Five lines; four flat, one high | diagram: lines by page | 6 |
| 10 | Then the logs. Same time, same page. One error, again and again. | THE LOGS | Log lines scroll; one repeats in red | terminal: {app="shop"} \|= "timeout" | 6 |
| 11 | Then a trace. One request, step by step. The payment call takes almost all of it. | ONE REQUEST | Bars stack; one is very long | diagram: trace bars | 7 |
| 12 | Metric says something is wrong. Log says what. Trace says where. | WRONG, WHAT, WHERE | Three icons light up in turn | checklist: metric, log, trace | 5 |
| 13 | Last, the alert. It fires on what users feel, not on a busy processor. | WHAT USERS FEEL | A bell rings beside a waiting customer card, not a server | terminal: alert on p95 for 5m | 7 |
| 14 | The average was never lying. You were asking it the wrong question. | WRONG QUESTION | The calm graph and the angry users shake hands | drawing | 6 |

**Held question:** How can the average be fine and the users be right?
**What the viewer keeps:**
1. Look at the 95th percentile, not the average.
2. Metrics say something is wrong, logs say what, traces say where.
3. Alert on what users feel, and wait a few minutes before paging.

**Who shares it:** Send this to the person who says "the dashboard is green".
**Comment question:** Is your dashboard showing an average?

**Payoff line:** ASK ABOUT THE SLOWEST / Averages hide the people who suffer.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Average 200 ms, and one user in twenty still waits two seconds. Percentiles show who suffers, logs show what broke, traces show where.
**Lessons that teach the rest:** Metrics and labels, Counter, gauge, histogram, PromQL basics, Aggregation, Quantiles, Recording and alert rules, What to alert on, Alertmanager, LogQL, Traces and more
