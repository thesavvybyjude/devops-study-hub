---
id: monitoring-deep
title: "Monitoring Deep Dive: PromQL, Alertmanager, LogQL and Traces"
group: Operate
order: 25
level: intermediate → advanced
time: 12h
summary: Find outages before users do and find the cause fast. Read time series and labels, write PromQL with rates, aggregation and quantiles, route alerts with Alertmanager, search logs with LogQL, follow traces and watch Kubernetes with the USE method.
clear: true
---
## Overview
Module 23 introduced observability: metrics, logs and traces. This module is the hands-on deep dive. You run a small stack on your laptop (Prometheus, Alertmanager, Grafana, Loki and a sample app) and learn the four skills you use during every incident: reading metrics, writing queries, deciding what deserves an alert and searching logs and traces for the cause.

You learn PromQL, the Prometheus query language, from first principles: what a time series is, what labels do, how `rate()` turns a counter into a speed, how to aggregate across many pods and how to compute a 95th-percentile latency from a histogram. You write alert rules that page people only for problems that matter and route them with Alertmanager. You search logs with LogQL and read a trace to see where one slow request spent its time. Finally you apply the USE method to a Kubernetes cluster so you can say whether a node or a pod is the bottleneck.

You need Docker with Compose on a laptop with 4 GB of free memory. Everything is local and free. The sample queries use common metric names from the Prometheus ecosystem; your own metrics may be named differently, so look at what your exporters expose.

**You will be able to:**
- Read metric types, labels and PromQL ranges, rates and aggregations.
- Write recording and alert rules and route them in Alertmanager.
- Query logs with LogQL and read traces.
- Investigate an incident with RED and USE.

**Before you start:** You know the observability basics ([Observability](#observability)) and SRE concepts ([SRE](#sre)).

## Why it matters
**Before:** an on-call engineer is paged "CPU high" at 3 a.m. They look at five dashboards, see nothing wrong and go back to sleep. At 7 a.m. users complain that checkout fails.

**After:** the team alerts on what users feel: the error rate on checkout above 2% for five minutes. The page names the service, links a dashboard and a runbook, and the engineer finds a failing dependency in the logs within ten minutes.

**Real-world example:** a famous cause of alert fatigue is paging on causes (CPU, memory) instead of symptoms (errors, latency). People start ignoring pages, and the one that matters gets missed.

## Diagram
```mermaid
flowchart LR
    APP[App and exporters] -->|/metrics| PROM[(Prometheus)]
    APP -->|stdout logs| LOKI[(Loki)]
    APP -->|spans| TEMPO[(Traces backend)]
    PROM -->|rules fire| AM[Alertmanager]
    AM --> PAGE[Page or chat]
    PROM --> GRAF[Grafana]
    LOKI --> GRAF
    TEMPO --> GRAF
```
Metrics tell you that something is wrong, logs tell you what happened and traces tell you where the time went. You move between them with a shared label, such as the service name or a trace ID.

## Core concepts
### Metrics, time series and labels
A **metric** is a number measured over time. Each combination of a metric name and a set of **labels** is one **time series**: `http_requests_total{service="shop",status="500"}` is a different series from the one with `status="200"`. Prometheus **scrapes** (pulls) the `/metrics` page of each target every few seconds and stores the samples. Labels are the power and the danger: they let you slice data by service or pod, but every new label value creates a new series, so never use user IDs or request IDs as labels (this is called high cardinality and it can crash the server).

<!-- simple: A metric is a number over time, and labels are tags that split it into separate lines. -->
<!-- deep: Each name plus label set is a unique series. High-cardinality labels explode storage. -->

### Metric types: counter, gauge and histogram
A **counter** only goes up (requests served, errors) and resets when a process restarts. A **gauge** goes up and down (memory in use, queue length). A **histogram** counts observations in buckets (how many requests took under 0.1 s, under 0.5 s and so on) and is what you use to compute latency percentiles. A raw counter value means little. What matters is how fast it changes, which is what `rate()` gives you.

<!-- simple: Counters only go up, gauges move both ways, histograms count observations in buckets. -->
<!-- deep: Use <code>rate</code> on counters, read gauges directly and use histograms for latency percentiles. -->

### PromQL: instant vectors, range vectors and rate
A selector like `http_requests_total{service="shop"}` returns an **instant vector**: the latest value of every matching series. Adding a window like `[5m]` makes it a **range vector**: the last five minutes of samples per series. Functions such as `rate()` and `increase()` take a range vector. `rate(http_requests_total[5m])` is the per-second average speed over five minutes, calculated per series and tolerant of counter resets. Use a window of at least four times the scrape interval.

<!-- simple: A selector gives the latest value, a range selector gives a window of values, and rate turns a counter into per-second speed. -->
<!-- deep: Instant vectors, range vectors, <code>rate()</code>, <code>increase()</code>. -->

### Aggregation: sum, by and without
One service has many pods, so you aggregate. `sum(rate(http_requests_total[5m]))` is the total request rate. `sum by (service) (...)` keeps one result per service. `sum without (pod) (...)` removes only the pod label and keeps the rest. Other aggregations are `avg`, `max`, `min`, `count` and `topk`. A common error rate is a ratio of two sums: errors divided by all requests, aggregated the same way on both sides.

<!-- simple: Aggregation combines many series, like adding up every pod of one service. -->
<!-- deep: <code>sum</code>, <code>avg</code>, <code>max</code> with <code>by</code> or <code>without</code> to choose which labels stay. -->

### Quantiles from histograms
`histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))` computes the 95th-percentile latency: the time that 95% of requests are faster than. The `le` label ("less than or equal") must be kept when you aggregate. Percentiles matter more than averages because a few slow requests ruin the experience while hardly moving the mean. The quality of the answer depends on the bucket boundaries, so choose buckets around your latency goal.

<!-- simple: Percentiles come from histogram buckets with histogram_quantile. -->
<!-- deep: Aggregate bucket rates by <code>le</code> first, then call <code>histogram_quantile(0.95, ...)</code>. -->

### Recording rules and alert rules
A **recording rule** pre-computes an expensive query and stores the result as a new series, such as `job:http_errors:ratio5m`, so dashboards and alerts stay fast. An **alert rule** is a PromQL expression plus a `for:` duration, labels and annotations. The `for` clause means the condition must hold continuously before the alert fires, which filters out spikes. Prometheus evaluates rules and sends firing alerts to Alertmanager.

<!-- simple: A recording rule saves an expensive query result as a new series. An alert rule says when a condition is bad. -->
<!-- deep: Recording rules speed dashboards; alert rules have expression, <code>for</code>, labels and annotations. -->

### What to alert on
Alert on **symptoms users feel**: error rate, latency, and "is it up and answering". Use causes (CPU, disk) as warnings or dashboard material, except when they predict a certain outage (a disk that will be full in four hours). Every alert should say what is wrong, how bad it is, where to look and what to do first, and should link to a runbook. If an alert fires and nobody needs to act, delete or fix it.

<!-- simple: Alert on what users feel, such as errors and slowness, and use causes for diagnosis. -->
<!-- deep: Symptom-based alerts reduce noise; saturation alerts catch problems early. -->

### Alertmanager: routing, grouping, inhibition and silences
Alertmanager receives alerts and decides who hears about them. A **route** tree matches labels (`severity=page` goes to the on-call phone, `severity=warning` goes to chat). **group_by** merges related alerts into one message so a failing cluster does not send two hundred notifications. **group_wait**, **group_interval** and **repeat_interval** control how long it waits to batch, how often it sends updates and how often it repeats. **Inhibition** mutes lower-level alerts when a higher-level one is firing (do not page for every pod when the whole node is down). A **silence** mutes matching alerts for a set time during planned maintenance. Test the config with `amtool`.

<!-- simple: Alertmanager decides who is told, groups related alerts, silences planned noise and mutes duplicates. -->
<!-- deep: Routing trees, group_by, inhibition (one alert suppresses another), silences. -->

### Logs with LogQL
**Loki** stores logs indexed only by labels, so searching is a two-step: a stream selector chooses the logs, then filters narrow them. `{app="shop"} |= "error"` keeps lines containing "error". `| json` parses JSON lines into labels so you can filter `| level="error"` or `| status >= 500`. A metric query such as `sum by (app) (rate({namespace="prod"} |= "error" [5m]))` turns logs into a rate you can graph or alert on. Keep label sets small and put detail in the log line.

<!-- simple: LogQL first picks streams by label, then filters text. -->
<!-- deep: Selector, line filters, parsers and metric queries over logs. -->

### Traces and correlation
A **trace** follows one request through many services. It is made of **spans**: one per operation, with a start, a duration, a parent and attributes. A trace ID is passed between services in a header (the W3C `traceparent` header is the standard) so all spans join up. **OpenTelemetry** is the common standard and set of libraries for producing traces, metrics and logs. Put the trace ID in every log line, and you can jump from a slow request in a metric to its trace and from the trace to its logs.

<!-- simple: Tracing follows one request across services, and a shared ID ties logs, metrics and traces together. -->
<!-- deep: Spans, trace IDs, context propagation, exemplars and correlation. -->

### The USE and RED methods
The **USE method** checks every resource with three questions: **U**tilization (how busy), **S**aturation (how much work is waiting) and **E**rrors. Apply it to CPU, memory, disk and network. The **RED method** checks every service: **R**ate, **E**rrors and **D**uration. USE finds machine bottlenecks and RED finds user-facing symptoms. Between them, you can say which part is limited and whether users feel it.

<!-- simple: USE is for machines, RED is for services. -->
<!-- deep: USE: utilization, saturation, errors per resource. RED: rate, errors, duration per service. -->

### Investigating an incident with metrics
Work in a fixed order. Start with the user-facing symptom (RED for the service). Find when it started and what else changed at that time (a deploy, a config change, a traffic spike). Narrow by label: which pod, which route, which dependency. Check the resource layer with USE. Then jump to logs and traces for the exact failing request. Write down each finding as you go, and when the cause is clear, fix it and confirm the metric recovers.

<!-- simple: Investigate in order: symptom, scope, change, cause. -->
<!-- deep: Start with RED, narrow by labels, compare with deploys, then drill into USE and logs. -->

### Watching Kubernetes with USE
In Kubernetes, **node_exporter** gives machine metrics and **kube-state-metrics** gives the state of objects (restarts, pending pods, deployments not ready). Useful signals: container restarts, pods stuck pending, CPU throttling (a container hitting its CPU limit), memory near its limit, node disk pressure and network errors. For each resource ask the USE questions and confirm with a query.

<!-- simple: On Kubernetes use node metrics for machines and kube-state-metrics for object state. -->
<!-- deep: node_exporter for CPU, memory, disk and network; kube-state-metrics for pod phase, restarts and replicas. -->

## Commands and examples
These examples run locally with Docker Compose. Create a folder `monitoring-lab` and put the files in it.

### A local stack: Prometheus, Alertmanager, Grafana and Loki
Pin versions you have checked, and use your own passwords if you ever expose it. This is for a laptop only.

```yaml
# docker-compose.yml
services:
  prometheus:
    image: prom/prometheus:latest
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - ./rules.yml:/etc/prometheus/rules.yml:ro
    ports: ["9090:9090"]
  alertmanager:
    image: prom/alertmanager:latest
    volumes:
      - ./alertmanager.yml:/etc/alertmanager/alertmanager.yml:ro
    ports: ["9093:9093"]
  grafana:
    image: grafana/grafana:latest
    ports: ["3000:3000"]
    environment:
      GF_SECURITY_ADMIN_PASSWORD: lab-only-change-me
  loki:
    image: grafana/loki:latest
    ports: ["3100:3100"]
  node-exporter:
    image: prom/node-exporter:latest
    ports: ["9100:9100"]
  app:
    image: quay.io/brancz/prometheus-example-app:v0.3.0
    ports: ["8080:8080"]
```

**Predict first.** Why pin versions? <details><summary>Check your prediction</summary>So the lab behaves the same later. Not run here: needs the local stack.</details>

**Trace it.**
1. Write compose.
2. Pin tags.
3. Up.
4. Open Grafana.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker compose ___ -d
```
<details><summary>Check the blanks</summary><code>up</code></details>

### Prometheus config and an alert rule file
Scrape the app and the node exporter every 5 seconds and load the rules.

```yaml
# prometheus.yml
global:
  scrape_interval: 5s
  evaluation_interval: 5s
rule_files:
  - /etc/prometheus/rules.yml
alerting:
  alertmanagers:
    - static_configs:
        - targets: ["alertmanager:9093"]
scrape_configs:
  - job_name: app
    static_configs:
      - targets: ["app:8080"]
  - job_name: node
    static_configs:
      - targets: ["node-exporter:9100"]
```

```yaml
# rules.yml
groups:
  - name: app
    rules:
      - record: job:http_requests:rate1m
        expr: sum by (job) (rate(http_requests_total[1m]))
      - alert: InstanceDown
        expr: up == 0
        for: 1m
        labels:
          severity: page
        annotations:
          summary: "{{ $labels.job }} on {{ $labels.instance }} is down"
          runbook: "https://example.com/runbooks/instance-down"
      - alert: HighErrorRatio
        expr: |
          sum by (job) (rate(http_requests_total{code=~"5.."}[2m]))
            / sum by (job) (rate(http_requests_total[2m])) > 0.02
        for: 5m
        labels:
          severity: page
        annotations:
          summary: "More than 2% errors for {{ $labels.job }}"
```

**Predict first.** What does the scrape interval do? <details><summary>Check your prediction</summary>Sets how often targets are fetched. Not run here: needs the local stack.</details>

**Trace it.**
1. Add scrape.
2. Add rule files.
3. Reload.
4. Check targets.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rule_files:
  - ___.yml
```
<details><summary>Check the blanks</summary><code>alerts</code> (your rules file)</details>

### Alertmanager routing, grouping and inhibition
Page-level alerts go to one receiver, everything else to another, and a node-down alert mutes the instance alerts. The webhook is a placeholder URL.

```yaml
# alertmanager.yml
route:
  receiver: chat
  group_by: [alertname, job]
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  routes:
    - matchers: ['severity="page"']
      receiver: oncall
receivers:
  - name: chat
    webhook_configs:
      - url: http://example.invalid/chat
  - name: oncall
    webhook_configs:
      - url: http://example.invalid/pager
inhibit_rules:
  - source_matchers: ['alertname="NodeDown"']
    target_matchers: ['alertname=~"Instance.*"']
    equal: [instance]
```

```bash
docker compose up -d
docker compose ps
curl -s localhost:9090/-/ready
docker run --rm -v "$PWD:/w" --entrypoint promtool prom/prometheus:latest check config /w/prometheus.yml
docker run --rm -v "$PWD:/w" --entrypoint promtool prom/prometheus:latest check rules /w/rules.yml
docker run --rm -v "$PWD:/w" --entrypoint amtool prom/alertmanager:latest check-config /w/alertmanager.yml
```

**Predict first.** What does inhibition do? <details><summary>Check your prediction</summary>Mutes warnings when a critical alert for the same thing is firing. Not run here: needs the local stack.</details>

**Trace it.**
1. Route.
2. Group.
3. Inhibit.
4. Test.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
group_by: [___]
```
<details><summary>Check the blanks</summary><code>alertname</code></details>

### PromQL: first queries
Type these into the Prometheus page at http://localhost:9090. Read the result type (instant vector or range vector) before you run each.

```bash
curl -s 'localhost:9090/api/v1/query' --data-urlencode 'query=up' | head -c 600; echo
curl -s 'localhost:9090/api/v1/query' --data-urlencode 'query=rate(http_requests_total[1m])' | head -c 600; echo
curl -s 'localhost:9090/api/v1/query' --data-urlencode 'query=sum by (code) (rate(http_requests_total[1m]))' | head -c 600; echo
curl -s 'localhost:9090/api/v1/query' --data-urlencode 'query=http_requests_total[30s]' | head -c 600; echo
```

**Predict first.** What does <code>up</code> return? <details><summary>Check your prediction</summary>1 for reachable targets and 0 for down ones. Not run here: needs the local stack.</details>

**Trace it.**
1. Type up.
2. Read values.
3. Filter job.
4. Graph.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
up{job="___"}
```
<details><summary>Check the blanks</summary><code>app</code> (a job name)</details>

### PromQL for errors, latency and saturation
Reusable patterns. Replace the metric names with the ones your app exposes.

```bash
# Error ratio per service
#   sum by (job) (rate(http_requests_total{code=~"5.."}[5m])) / sum by (job) (rate(http_requests_total[5m]))
# 95th percentile latency
#   histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))
# Requests per second per pod, top 3
#   topk(3, sum by (pod) (rate(http_requests_total[5m])))
# Will the disk fill in 4 hours? (linear prediction)
#   predict_linear(node_filesystem_avail_bytes{mountpoint="/"}[1h], 4 * 3600) < 0
# CPU use per node (USE: utilization)
#   1 - avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m]))
echo "copy a query from the comments into the Prometheus expression box"
```

**Predict first.** What does the error ratio query divide? <details><summary>Check your prediction</summary>5xx requests by all requests. Not run here: needs the local stack.</details>

**Trace it.**
1. rate of errors.
2. rate of total.
3. divide.
4. alert.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
sum(rate(http_requests_total{code=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))
```
<details><summary>Check the blanks</summary><code>rate</code></details>

### Generate traffic and watch an alert fire
Send requests, stop the app and watch `InstanceDown` go from pending to firing, then see it reach Alertmanager.

```bash
for i in $(seq 1 200); do curl -s -o /dev/null localhost:8080/; curl -s -o /dev/null localhost:8080/err; done
docker compose stop app
sleep 90
curl -s localhost:9090/api/v1/alerts | head -c 800; echo
curl -s localhost:9093/api/v2/alerts | head -c 800; echo
docker compose start app
```

**Predict first.** What state does an alert enter before firing? <details><summary>Check your prediction</summary>Pending, while the for duration runs. Not run here: needs the local stack.</details>

**Trace it.**
1. Send traffic.
2. Stop app.
3. Pending.
4. Firing.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
for i in $(seq 1 20); do curl -s ___ localhost:8000/; done
```
<details><summary>Check the blanks</summary><code>-o /dev/null</code> (discard the body)</details>

### Silence an alert and test routing
Silence with `amtool`, and test which receiver a label set would reach.

```bash
docker run --rm --network host --entrypoint amtool prom/alertmanager:latest \
  --alertmanager.url=http://localhost:9093 silence add alertname=InstanceDown --duration=30m --comment="planned maintenance" --author=me
docker run --rm --network host --entrypoint amtool prom/alertmanager:latest \
  --alertmanager.url=http://localhost:9093 silence query
docker run --rm -v "$PWD:/w" --entrypoint amtool prom/alertmanager:latest \
  config routes test --config.file=/w/alertmanager.yml severity=page alertname=HighErrorRatio
```

**Predict first.** What does amtool silence do? <details><summary>Check your prediction</summary>Mutes matching alerts for a time. Not run here: needs the local stack.</details>

**Trace it.**
1. Create.
2. List.
3. Expire.
4. Test.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
amtool silence add alertname=InstanceDown --duration=___
```
<details><summary>Check the blanks</summary><code>1h</code></details>

### Send logs to Loki and query them with LogQL
Push two log lines with `curl`, then query them. In real systems a collector such as Promtail or Grafana Alloy does this for you.

```bash
NOW=$(date +%s)000000000
curl -s -X POST localhost:3100/loki/api/v1/push -H 'Content-Type: application/json' -d "{
  \"streams\": [{
    \"stream\": {\"app\": \"shop\", \"level\": \"error\"},
    \"values\": [[\"$NOW\", \"{\\\"level\\\":\\\"error\\\",\\\"msg\\\":\\\"payment failed\\\",\\\"status\\\":502,\\\"trace_id\\\":\\\"abc123\\\"}\"]]
  }]
}"
curl -sG localhost:3100/loki/api/v1/query_range --data-urlencode 'query={app="shop"} |= "payment"' | head -c 700; echo
```

```bash
# Useful LogQL patterns, to paste into Grafana's Explore view with the Loki data source:
#   {app="shop"} |= "error"                          lines containing error
#   {app="shop"} | json | status >= 500              parse JSON and filter on a field
#   {app="shop"} != "healthcheck"                    drop noisy lines
#   sum by (app) (rate({namespace="prod"} |= "error" [5m]))    errors per second per app
#   topk(5, sum by (msg) (count_over_time({app="shop"} | json [15m])))   the five most common messages
echo "open Grafana at http://localhost:3000 and use Explore"
```

**Predict first.** Why curl a push? <details><summary>Check your prediction</summary>It shows the Loki API without extra tools. Not run here: needs the local stack.</details>

**Trace it.**
1. Push.
2. Query.
3. Read result.
4. Use Grafana.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -G localhost:3100/loki/api/v1/query --data-urlencode 'query={job="demo"}' ___
```
<details><summary>Check the blanks</summary><code>-s</code></details>

### Instrument an app with traces (OpenTelemetry)
A tiny Python script that creates a parent span and a child span and prints them. In a real service the exporter sends spans to a backend such as Tempo or Jaeger.

```python
# trace_demo.py - pip install opentelemetry-sdk
import time
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor, ConsoleSpanExporter

provider = TracerProvider()
provider.add_span_processor(SimpleSpanProcessor(ConsoleSpanExporter()))
trace.set_tracer_provider(provider)
tracer = trace.get_tracer("shop")

with tracer.start_as_current_span("checkout") as parent:
    parent.set_attribute("order.items", 3)
    with tracer.start_as_current_span("charge-card"):
        time.sleep(0.2)
    with tracer.start_as_current_span("write-order"):
        time.sleep(0.05)
```

**Predict first.** How do spans relate? <details><summary>Check your prediction</summary>A child span has the parent's trace ID. Not run here: needs the local stack.</details>

**Trace it.**
1. Create tracer.
2. Parent span.
3. Child span.
4. Print.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
with tracer.start_as_current_span("___"):
```
<details><summary>Check the blanks</summary><code>parent</code> (a span name)</details>

### Kubernetes USE queries
Queries for a cluster that runs node_exporter, kube-state-metrics and cAdvisor. Run them in Prometheus or Grafana.

```bash
# Utilization: node CPU busy
#   1 - avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m]))
# Saturation: CPU throttling per container (high means the limit is too low)
#   sum by (pod) (rate(container_cpu_cfs_throttled_periods_total[5m])) / sum by (pod) (rate(container_cpu_cfs_periods_total[5m]))
# Utilization: memory near its limit
#   container_memory_working_set_bytes / container_spec_memory_limit_bytes > 0.9
# Errors: restarts in the last hour
#   increase(kube_pod_container_status_restarts_total[1h]) > 3
# Saturation: pods that cannot be scheduled
#   sum(kube_pod_status_phase{phase="Pending"})
# Errors: node disk pressure
#   kube_node_status_condition{condition="DiskPressure",status="true"} == 1
echo "paste any query from the comments into the expression box"
```

**Predict first.** What does saturation look like on a node? <details><summary>Check your prediction</summary>High load or memory pressure. Not run here: needs the local stack.</details>

**Trace it.**
1. CPU use.
2. Memory.
3. Disk.
4. Network.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
100 - (avg by (instance) (rate(node_cpu_seconds_total{mode="___"}[5m])) * 100)
```
<details><summary>Check the blanks</summary><code>idle</code></details>

## Try it
### Lab 1: Read the numbers
Goal: explain what a time series is using real data.
1. Start the stack and open Prometheus.
2. Run `up`, `http_requests_total` and `rate(http_requests_total[1m])`.
3. Find the labels on each series and say which labels would be dangerous as high-cardinality.

**Verify:** you can explain in your own words why the raw counter keeps climbing while the rate does not, and name three labels that are safe and three that are not.

### Lab 2: Error ratio and latency
Goal: build the two numbers users care about.
1. Generate normal and error traffic against the app.
2. Write the error-ratio query and the 95th-percentile query (if the sample app exposes a histogram).
3. Make a Grafana panel for each.

**Verify:** when you send only errors, the ratio rises towards 1, and when you stop, it falls back to 0 within a few minutes.

### Lab 3: An alert that pages once
Goal: tune an alert so it is useful.
1. Load the rules and watch `HighErrorRatio` go from inactive to pending to firing.
2. Add a `for: 5m` and see how a short spike no longer fires.
3. Add a runbook link and a clear summary.

**Verify:** the alert reaches Alertmanager only after the `for` period, and its annotation says what is wrong and where to look.

### Lab 4: Route, group and inhibit
Goal: send the right alert to the right place.
1. Test the routing with `amtool config routes test` for `severity=page` and `severity=warning`.
2. Fire two related alerts and confirm they arrive grouped.
3. Add an inhibition rule and prove the lower alert is muted.

**Verify:** the page goes to `oncall`, the warning goes to `chat`, and the inhibited alert does not notify while its source alert fires.

### Lab 5: Find a cause across logs and traces
Goal: move from a symptom to the failing request.
1. Push five log lines with different statuses and trace IDs to Loki.
2. Find the failing ones with a LogQL query and read their trace IDs.
3. Run the trace demo and match the slow span to the log line.

**Verify:** you can name the slowest span and the log line with the same trace ID.

### Lab 6: Apply USE to a node
Goal: say whether a machine is the bottleneck.
1. Run a CPU stress (`docker run --rm progrium/stress --cpu 2 --timeout 60s` or `stress-ng`) on your laptop.
2. Watch node CPU utilization and the load average in Prometheus.
3. Write one sentence each for utilization, saturation and errors.

**Verify:** CPU utilization rises while the stress runs and falls after, and your three sentences are backed by three queries.

## Common mistakes
- **Alerting on causes** — "CPU above 80%" pages people when nothing is wrong → alert on symptoms such as error rate and latency, and keep causes as dashboards.
- **No `for` duration** — a single blip fires a page → add `for:` so the condition must persist.
- **Graphing raw counters** — the line only goes up and tells you nothing → use `rate()` or `increase()`.
- **Averaging latency** — it hides the slow tail → use percentiles from histograms.
- **High-cardinality labels** — user IDs or URLs as labels explode memory → keep labels to a few bounded values and put detail in logs.
- **Rate windows shorter than the scrape interval** — queries return nothing → use at least four times the scrape interval.
- **Aggregating a histogram without `le`** — the quantile is wrong or empty → keep `le` in `sum by (le)`.
- **Alerts without owners or runbooks** — people ignore them → every alert names what to do and who owns it.
- **Never testing the alert path** — the pager config is broken when you need it → fire a test alert regularly.

## Security notes
- **Do not expose Prometheus, Alertmanager or Grafana to the internet** — they reveal your system's inner details and Alertmanager can silence alerts; put them behind authentication and a VPN.
- **Never log secrets or personal data** — logs are widely readable and kept for months, so mask tokens, passwords and card numbers.
- **Protect webhooks and API tokens** — the URLs in Alertmanager receivers can post to your chat or pager, so treat them as secrets.
- **Use alerts for security signals too** — spikes in failed logins or 403s are detections, so route them to the right team.
- **Restrict who can silence or edit alerts** — a silence can hide a real attack or outage.
- **Change default passwords** — Grafana's default admin credentials must not remain on any shared machine.

## Interview questions
**Q:** What is the difference between a counter and a gauge?
**A:** A counter only increases and resets on restart, like requests served. A gauge can go up and down, like memory use. You usually graph a counter as a rate.

**Q:** What does `rate(x[5m])` return?
**A:** The per-second average increase of a counter over the last five minutes, per series, handling counter resets.

**Q:** How do you compute a p95 latency in Prometheus?
**A:** `histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))`, keeping the `le` label when aggregating.

**Q:** What is cardinality and why does it matter?
**A:** The number of unique series. Each label value combination is a series, so unbounded label values such as user IDs use huge memory and can bring the server down.

**Q:** What should you alert on?
**A:** Symptoms users feel: error rate, latency and availability. Use cause metrics such as CPU as warnings unless they predict a certain outage.

**Q:** What do group_by, inhibition and silences do in Alertmanager?
**A:** group_by merges related alerts into one notification, inhibition mutes lower-level alerts when a higher-level one fires, and a silence mutes matching alerts for a set time.

**Q:** How is Loki different from Elasticsearch?
**A:** Loki indexes only labels and stores log lines compressed, so it is cheaper and simpler, and searches filter the selected streams with LogQL. Elasticsearch indexes the full text.

**Q:** What is a trace and how do you correlate it with logs?
**A:** A trace is the path of one request across services, made of spans with timing. Pass a trace ID in a header and write it in every log line to jump between the two.

**Q:** What are the USE and RED methods?
**A:** USE (utilization, saturation, errors) for resources like CPU and disk. RED (rate, errors, duration) for services. USE finds bottlenecks and RED shows user impact.

**Q:** How do you investigate an incident with metrics?
**A:** Start at the user-facing symptom, find when it began and what changed, narrow by label, check resource saturation, then use logs and traces for the exact failing request.

**Q:** Why use `rate()` on a counter in PromQL instead of the raw value?
**A:** A counter only goes up and resets on restart, so the raw number is not useful on its own. `rate()` gives the per-second increase over a window and handles resets.

**Q:** How do you avoid noisy alerts?
**A:** Alert on symptoms users feel such as error rate and latency against an SLO, add a `for` duration, group and route in Alertmanager, and attach a runbook. Every alert should need a human to act.

**Q:** When would you choose logs, metrics or traces?
**A:** Metrics show that something is wrong and how big it is, logs explain what happened in one place, and traces show where time went across services. I usually go from a metric alert to traces to logs.

**Q:** What is label cardinality and why is it dangerous?
**A:** Every unique combination of label values creates a new time series. Labels such as user id or request id can create millions of series and exhaust memory, so labels should have a small, bounded set of values.

## Quiz
### Why do you use `rate()` on a counter?
- [ ] To make the counter smaller
- [x] To get how fast it increases per second, which is meaningful, instead of an ever-growing total
- [ ] To reset the counter
- [ ] To convert it to a gauge
> A counter's raw value only grows. The rate shows what is happening now.

### Which PromQL expression gives total requests per second across all pods of a service?
- [ ] `http_requests_total`
- [x] `sum(rate(http_requests_total[5m]))`
- [ ] `rate(http_requests_total)`
- [ ] `max(http_requests_total)`
> `rate()` needs a range vector, and `sum` adds the per-pod rates together.

### What does `for: 5m` do in an alert rule?
- [ ] Repeats the alert every five minutes
- [x] Requires the condition to be true continuously for five minutes before the alert fires
- [ ] Deletes the alert after five minutes
- [ ] Sets the scrape interval
> It filters short spikes so that people are paged for real problems.

### Why are user IDs a bad label?
- [ ] Labels must be numbers
- [x] Each unique value creates a new time series, which causes very high cardinality
- [ ] Prometheus cannot store strings
- [ ] They make alerts fire
> High cardinality uses large amounts of memory and slows or crashes the server.

### Which statement about percentiles is correct?
- [ ] Averages show the worst users better than p99
- [x] A p99 latency means 99% of requests were faster than that value
- [ ] p50 is the slowest request
- [ ] Percentiles cannot be computed from histograms
> Percentiles reveal the slow tail that averages hide.

### What does an Alertmanager inhibition rule do?
- [ ] Deletes alerts forever
- [x] Mutes certain alerts while another, more important alert is firing
- [ ] Changes the scrape interval
- [ ] Sends alerts to Grafana
> For example, do not page for each pod while the whole node is down.

### In LogQL, what does `{app="shop"} |= "error"` do?
- [ ] Deletes error lines
- [x] Selects the shop logs and keeps only lines containing "error"
- [ ] Counts errors per second
- [ ] Creates a metric named error
> A stream selector picks the logs, and `|=` filters lines containing the text.

### What links a metric spike to the log lines of one failing request?
- [ ] The Prometheus job name
- [x] A shared identifier such as a trace ID written in the logs and passed between services
- [ ] The Grafana dashboard title
- [ ] The scrape interval
> A trace ID in each log line lets you jump from a slow trace to its logs.

### What are the three questions of the USE method?
- [ ] Uptime, speed, errors
- [x] Utilization, saturation, errors
- [ ] Users, servers, endpoints
- [ ] Updates, security, events
> Ask them for each resource, such as CPU, memory, disk and network.

### Which signal in Kubernetes suggests a container's CPU limit is too low?
- [ ] A high pod count
- [x] A high ratio of throttled CPU periods
- [ ] A new namespace
- [ ] A changed label
> Throttling means the container wanted more CPU than its limit allowed, which adds latency without any error.

### Recall (Observability): which metric type only goes up?
- [x] Counter
- [ ] Gauge
- [ ] Label
- [ ] Dashboard
> Counters increase and reset on restart.

### Recall (SRE): which signal measures how slow requests are?
- [x] Latency
- [ ] Traffic
- [ ] Saturation
- [ ] Cost
> Latency is time to respond.

### Recall (Docker): why pin image versions in a lab?
- [ ] Smaller images
- [ ] Free storage
- [ ] Faster CPU
- [x] Reproducibility
> Pinned versions stop surprise changes.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `up` | 1 if a target was scraped successfully |
| `rate(m[5m])` | Per-second speed of a counter |
| `increase(m[1h])` | Total increase over a window |
| `sum by (l) (...)` | Aggregate and keep label `l` |
| `histogram_quantile(0.95, sum by (le) (rate(b[5m])))` | p95 from a histogram |
| `predict_linear(m[1h], 4*3600)` | Value predicted four hours ahead |
| `for: 5m` | Condition must hold before an alert fires |
| `group_by`, `group_wait`, `repeat_interval` | Batch and repeat alert notifications |
| `inhibit_rules` | Mute alerts under a bigger alert |
| `amtool silence add` | Mute alerts for a period |
| `promtool check rules FILE` | Validate rule files |
| `{app="x"} \|= "err"` | LogQL: select, then filter lines |
| `\| json \| status >= 500` | LogQL: parse and filter on a field |
| USE | Utilization, Saturation, Errors per resource |
| RED | Rate, Errors, Duration per service |

## Go deeper
- Prometheus documentation, querying basics and functions: https://prometheus.io/docs/prometheus/latest/querying/basics/
- Prometheus documentation, alerting rules and Alertmanager: https://prometheus.io/docs/alerting/latest/overview/
- Grafana Loki documentation, LogQL: https://grafana.com/docs/loki/latest/query/
- OpenTelemetry documentation: https://opentelemetry.io/docs/
- Brendan Gregg, The USE Method: https://www.brendangregg.com/usemethod.html
- Google, Site Reliability Engineering book, chapter on monitoring distributed systems.
- Module 23 (Monitoring, Logging & Observability) and Module 24 (SRE, Incidents & Troubleshooting) in this course.
