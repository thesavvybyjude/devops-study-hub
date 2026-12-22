---
module: monitoring-deep
title: Monitoring Deep Dive: PromQL, Alertmanager, LogQL and Traces
length: 75
hook_style: problem-first
character: Halima
---

**Topic tag:** MODULE 25 / MONITORING-DEEP

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Prometheus pulls /metrics on a schedule. | METRICS AND LABELS | The Target node lights up | diagram: Metrics and labels | 5 |
| 2 | A counter only goes up. | COUNTER, GAUGE, HISTOG | The Counter node lights up | diagram: Counter, gauge, histogram | 5 |
| 3 | A raw counter only grows. | PROMQL BASICS | The Counter node lights up | diagram: PromQL basics | 5 |
| 4 | Each pod has its own series. | AGGREGATION | The Many pods node lights up | diagram: Aggregation | 5 |
| 5 | Buckets count requests under each time. | QUANTILES | The Buckets node lights up | diagram: Quantiles | 5 |
| 6 | The expression must stay true for the for duration. | RECORDING AND ALERT RU | The PromQL rule node lights up | diagram: Recording and alert rules | 5 |
| 7 | Alert on what users feel. | WHAT TO ALERT ON | The User symptom node lights up | diagram: What to alert on | 5 |
| 8 | Alerts match a route by label. | ALERTMANAGER | The Alert node lights up | diagram: Alertmanager | 5 |
| 9 | Choose logs by labels. | LOGQL | The Stream selector node lights up | diagram: LogQL | 5 |
| 10 | A request passes through services. | TRACES | The Request node lights up | diagram: Traces | 5 |
| 11 | USE asks utilization, saturation, errors. | USE AND RED | The Resource node lights up | diagram: USE and RED | 5 |
| 12 | Start at the user symptom. | INVESTIGATING WITH MET | The Symptom node lights up | diagram: Investigating with metrics | 5 |
| 13 | Node metrics show machine USE. | WATCHING KUBERNETES | The node_exporter node lights up | diagram: Watching Kubernetes | 5 |

**Payoff line:** YOU CAN EXPLAIN IT, THEN YOU CAN FIX IT
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Monitoring Deep Dive of the Study Hub: Monitoring Deep Dive: PromQL, Alertmanager, LogQL and Traces.
**On-screen terms:** metrics and labels, counter, gauge, histogram, promql basics, aggregation, quantiles, recording and alert rules
**Motion notes:**
- Each beat reuses the matching motion diagram from the module.
