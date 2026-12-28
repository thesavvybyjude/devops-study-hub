---
id: observability
title: Monitoring, Logging & Observability
group: Operate
order: 23
level: intermediate → advanced
time: 12h
summary: Learn to see what your running system is doing with uptime checks, metrics, logs, traces and alerts, so you find problems before users do and fix them fast.
clear: true
---
## Overview
Shipping code is only half the job. Once your app is running, you need to know whether it is up, whether it is fast, whether it is about to run out of disk, and why it broke at 2 a.m. Monitoring, logging and observability are the practices and tools that answer those questions. Monitoring watches known signals and tells you when something is wrong. Observability is the wider ability to ask new questions about a system you have never seen fail in that way, using the data it emits: metrics, logs and traces.

In the DevOps loop this sits at the "Operate and Monitor" end, and it feeds everything before it. Alerts tell you a deploy went bad, which triggers a rollback. Graphs annotated with deploy markers show whether a release changed latency. Incident reviews turn into new tests, new alerts and better code. It also supports the four delivery metrics (deployment frequency, lead time, change failure rate, time to restore) because you cannot measure recovery time if you cannot detect the failure.

After this lesson you will be able to: explain the three pillars and when to use each; run a free local stack of Uptime Kuma, Prometheus, Grafana, Loki, Alertmanager and exporters with Docker Compose; write basic PromQL and LogQL; instrument a small app with a `/metrics` endpoint; design a few good, low-noise alerts; and describe SLIs, SLOs and error budgets in plain words.

**You will be able to:**
- Tell monitoring from observability and name the three pillars.
- Run Prometheus, Grafana, Alertmanager and Loki locally and write basic PromQL.
- Write alerts a human will not hate, based on golden signals, RED and USE.
- Define SLIs, SLOs and error budgets, and add traces with OpenTelemetry.

**Before you start:** You can use Linux and logs ([Linux](#linux)), run containers with Compose ([Docker](#docker)) and read basic HTTP status codes ([Networking](#networking)).

## Why it matters
**Before:** a user tweets that your site is down. Nobody on the team knew. Someone SSHes into the server, runs `top`, greps random log files, restarts things and hopes. There is no history, so nobody can say when it started, what changed, or whether it is fixed for good. The next outage repeats the same story.

**After:** an alert reaches the team chat within a minute: "API error rate above 5% for 5 minutes". A dashboard shows the spike began right at the 14:02 deploy marker. A log search for that container shows a database connection error. The team rolls back, confirms the graph recovers, and adds a missing alert for connection pool exhaustion.

**Real example:** when HealthCare.gov launched in 2013 it reportedly had no monitoring in place, and the team learned about outages from news coverage. A system you cannot see is a system you cannot run. The opposite lesson also exists: teams that alert on everything get so many pages that they ignore all of them (alert fatigue), which is just as dangerous.

## Diagram
```mermaid
flowchart LR
    U[Users] --> C[Caddy proxy]
    C --> A[App with /metrics]
    K[Uptime Kuma] -->|probe from outside| C
    BB[blackbox exporter] -->|probe| C
    NE[node exporter] --> P[Prometheus]
    CA[cAdvisor] --> P
    A -->|scrape every 15s| P
    BB --> P
    A -->|stdout logs| AL[Alloy agent]
    AL --> L[Loki]
    P --> G[Grafana]
    L --> G
    P -->|firing alerts| AM[Alertmanager]
    AM --> S[Slack or email]
    S --> H[On-call human]
```

## Core concepts
### Monitoring vs observability
Monitoring is checking things you decided in advance: "is the site up, is CPU under 80%". Observability is how well you can understand the internal state of a system from the outside, including for failures you did not predict. Analogy: monitoring is the dashboard warning lights in a car; observability is having the full diagnostic port so a mechanic can ask any question. You need both: warning lights to know something is wrong, rich data to find out why.

<!-- simple: Monitoring asks questions you wrote down in advance. Observability lets you ask new questions about a system you did not predict. -->
<!-- deep: Monitoring checks known failure modes with dashboards and alerts. Observability means rich enough telemetry (metrics, logs, traces) to explain unknown failures. -->

### The three pillars: metrics, logs, traces
- **Metrics** are numbers over time (CPU percent, requests per second, p95 latency). Cheap to store, great for dashboards and alerts, bad at explaining a single odd request. Tools: Prometheus.
- **Logs** are timestamped records of events ("user 42 failed login"). Rich in detail, expensive at volume, great for "what exactly happened". Tools: Loki, the ELK/EFK stack (Elasticsearch, Logstash or Fluentd, Kibana), `journalctl`.
- **Traces** follow one request across many services, showing where the time went. Needed once you have more than one service. Tools: Tempo, Jaeger, via OpenTelemetry.

Typical flow during an incident: an alert (metric) tells you something is wrong, a trace or dashboard narrows down which service, and logs tell you the exact error.

<!-- simple: Metrics are numbers over time, logs are diary entries, traces follow one request through the system. -->
<!-- deep: Metrics are cheap and good for trends and alerts, logs hold detail for one event, traces show where time went across services. You usually need all three. -->

### Black-box vs white-box monitoring
Black-box monitoring tests from the outside like a user: can I load the page over HTTPS, is the status 200, how long did it take? It catches DNS, routing, proxy and certificate failures. White-box monitoring looks inside: CPU, memory, queue depth, error counters. It explains causes. A site can show perfect internal metrics while being unreachable because the proxy or DNS is broken, so run both. Uptime Kuma and blackbox_exporter are black-box; node_exporter, cAdvisor and your app's `/metrics` are white-box.

<!-- simple: Black-box checks test like a user from outside. White-box checks look inside using the app's own numbers. -->
<!-- deep: Black-box catches what users feel (page loads, status, latency). White-box explains why (queue depth, error counters). Use both. -->

### Metric types and labels
A Prometheus time series is a stream of (timestamp, value) samples identified by a metric name plus labels, for example `http_requests_total{method="GET",status="500"}`. There are four metric types:
- **Counter**: only goes up (resets on restart). Always query it with `rate()`.
- **Gauge**: goes up and down (memory in use, queue length, temperature).
- **Histogram**: counts observations into buckets so you can compute percentiles like p95 on the server side.
- **Summary**: client-side percentiles; rarely preferred because it cannot be aggregated across instances.

Labels are how you slice data, but every unique label combination is a separate series. Putting a user ID or full URL in a label creates millions of series and can crash Prometheus. This is called a cardinality explosion.

<!-- simple: A metric is a name plus labels, like a spreadsheet column with tags. Counters only go up, gauges go up and down. -->
<!-- deep: Types are counter, gauge, histogram and summary. Every unique label combination is a separate series, so avoid high-cardinality labels like user IDs. -->

### Pull model, scraping and exporters
Prometheus pulls: every `scrape_interval` (commonly 15s) it fetches the `/metrics` page of each target. Pull makes debugging easy (open the URL in a browser), lets Prometheus detect dead targets (the `up` metric becomes 0), and keeps control of frequency in one place. For short-lived batch jobs that vanish before a scrape, use the Pushgateway.

An **exporter** translates a system's stats into Prometheus format when it has no `/metrics` itself:
- `node_exporter` (port 9100): host CPU, load, memory, disk, network.
- `cAdvisor` (port 8080): per-container CPU, memory, network.
- `blackbox_exporter` (port 9115): probes endpoints over HTTP, TCP, ICMP, DNS.
- `kube-state-metrics`: Kubernetes object state, such as desired versus available replicas. It sees the cluster's objects; node_exporter sees the machine.
- Database exporters such as `postgres_exporter` and `redis_exporter`.

<!-- simple: Prometheus visits each target on a timer and reads its /metrics page, like a teacher collecting homework. -->
<!-- deep: Pull model with a scrape interval. Exporters expose metrics for things that cannot (node_exporter for hosts). A down target shows as <code>up == 0</code>. -->

### Prometheus and Grafana: who does what
Prometheus collects, stores (in a local time-series database), evaluates alert rules and answers PromQL queries. Grafana only visualises: it stores no metrics and reads from data sources (Prometheus, Loki, PostgreSQL and many more). Each panel is driven by a query. Import community dashboards by ID (for example, Node Exporter Full) instead of drawing everything by hand, then trim to what your team uses.

<!-- simple: Prometheus collects and stores numbers and checks alert rules. Grafana draws them. -->
<!-- deep: Prometheus is the time-series database and rule engine; Alertmanager routes alerts; Grafana is a dashboard layer over many data sources. -->

### PromQL essentials
PromQL is the query language. The pieces you use daily:
- Instant selectors: `up`, `node_memory_MemAvailable_bytes`.
- Label filters: `http_requests_total{status=~"5.."}` (`=~` is regex match).
- Range vectors and `rate()`: `rate(http_requests_total[5m])` is per-second average over 5 minutes.
- Aggregation: `sum by (job) (...)`, `avg by (instance) (...)`.
- Percentiles: `histogram_quantile(0.95, sum by (le) (rate(x_bucket[5m])))`.
- Prediction: `predict_linear(node_filesystem_avail_bytes[6h], 4*3600) < 0` warns that the disk will fill in four hours.

<!-- simple: PromQL is a small language for asking Prometheus questions, like 'how many requests per second in the last five minutes'. -->
<!-- deep: Selectors, label filters, <code>rate()</code> over range vectors, aggregation with <code>sum by</code>, and <code>histogram_quantile</code> for percentiles. -->

### Logging that helps
Good logs are structured (JSON, one event per line), timestamped in UTC with RFC 3339 format, and written to stdout so the platform (Docker, Kubernetes, systemd) can collect them. Include fields such as service, host, level, request or trace ID, and client IP where appropriate. Avoid free text that must be parsed with fragile regex. Logging pipelines have five layers: collection (agent), transport or buffering, processing, storage, and access (dashboards with authentication). Never log passwords, tokens or full card numbers.

Docker's default `json-file` driver has no size cap, so a chatty container can fill the disk. Set `max-size` and `max-file`.

<!-- simple: Good logs are one line per event in a predictable shape, with a timestamp, so machines and people can search them. -->
<!-- deep: Structured JSON to stdout, UTC RFC 3339 timestamps, levels, request IDs, no secrets. Cap log size so disks do not fill. -->

### Loki, Alloy and the ELK alternative
Loki is "Prometheus for logs": it indexes only labels (container, job, level) and stores the log text compressed, which makes it cheap to run on a small VM. You query with LogQL. An agent ships logs to it. Promtail was the classic agent but is end-of-life; Grafana Alloy is the current replacement and also collects metrics and traces. Elasticsearch plus Kibana indexes the full text; it is more powerful for search and analytics but needs far more RAM (plan several GB), so it is a poor first choice on a 16 GB laptop that also runs everything else.

<!-- simple: Loki stores log lines cheaply and finds them by labels. ELK indexes every word, which is powerful but heavier. -->
<!-- deep: Loki indexes labels only; Alloy ships logs; LogQL selects streams then filters text. ELK uses full-text indexing and needs more resources. -->

### Alerting that people do not hate
An alert should mean "a human must act now". If it fires and nobody needs to do anything, it is noise. Rules of thumb:
- Alert on symptoms users feel (error rate, latency, site down) more than on causes (CPU 85%).
- Use a `for:` duration so a 10-second spike does not page anyone.
- Every alert links to a runbook: what it means, how to check, how to fix.
- Group, deduplicate and route in Alertmanager: critical to on-call chat or phone, warnings to a channel or ticket queue.
- Review alerts regularly: for two weeks log each one as actionable or not, then delete or tune the useless ones.

A minimal useful set for one server: instance down, site down (blackbox), disk almost full, memory almost full, high error rate, high p95 latency.

<!-- simple: An alert should mean a person must do something now. If nobody acts, it is noise. -->
<!-- deep: Alert on user-facing symptoms, add a <code>for</code> duration to avoid flapping, link a runbook and route by severity. -->

### Golden signals, RED and USE
Three checklists save you from staring at a blank dashboard:
- **Four golden signals** (Google SRE): latency, traffic, errors, saturation.
- **RED** for services: Rate (requests/s), Errors (failed requests), Duration (latency).
- **USE** for resources like CPU, disk, network: Utilisation, Saturation, Errors.

Build one dashboard per service with RED on top and USE for its host underneath.

<!-- simple: Three checklists keep you from staring at a blank dashboard: golden signals, RED for services, USE for resources. -->
<!-- deep: Golden signals: latency, traffic, errors, saturation. RED: rate, errors, duration. USE: utilization, saturation, errors. -->

### SLIs, SLOs and error budgets
An **SLI** (indicator) is a measured number, such as "percentage of requests that return non-5xx in under 500 ms". An **SLO** (objective) is the target for it, such as 99.5% over 30 days. The **error budget** is the allowed failure: 0.5% of 30 days is about 3.6 hours. While budget remains you can ship fast; when it is spent you slow down and fix reliability. This turns the argument between "ship" and "be stable" into a shared number. Alert on how fast you burn the budget rather than on single blips.

<!-- simple: An SLI is a measurement, an SLO is the target for it, and the error budget is how much failure you may spend. -->
<!-- deep: SLI as good events over total events, SLO as target over a window, budget as 100 percent minus the SLO. Burn rate says how fast you spend it. -->

### Distributed tracing and OpenTelemetry
A trace is a tree of spans, one per step (HTTP handler, database call, outbound API call) with durations and a shared trace ID. The ID is passed between services in headers and can be added to log lines so you jump from a slow trace to its logs. OpenTelemetry (OTel) is the vendor-neutral standard for generating and shipping metrics, logs and traces; the OTel Collector receives data and forwards it to backends such as Tempo, Jaeger or Prometheus. Instrument once with OTel and you can change backends later.

<!-- simple: A trace is a family tree of one request: each step is a span with a start and duration. -->
<!-- deep: Spans share a trace ID propagated across services. OpenTelemetry is the vendor-neutral way to produce them. -->

### The OpenTelemetry Collector
Before a letter reaches another city it goes through a sorting office. Letters come in from every street, get stamped and sorted, bad ones are thrown out, and each bag goes on the right lorry. The **OpenTelemetry Collector** is that sorting office for metrics, logs and traces. Your apps send to one place. The Collector decides what happens next.

It has three kinds of parts, joined into **pipelines**:

- **Receivers** take data in. OTLP is the standard one, on port 4317 for gRPC and 4318 for HTTP.
- **Processors** change it on the way: batch it, drop noise, remove personal data, sample traces. They run in the order you list them.
- **Exporters** send it out, to Tempo, Prometheus, Loki or a paid platform.

```yaml
# collector.yaml
receivers:
  otlp:
    protocols:
      grpc: { endpoint: "0.0.0.0:4317" }
      http: { endpoint: "0.0.0.0:4318" }
processors:
  memory_limiter: { check_interval: 1s, limit_mib: 400 }
  attributes/clean:
    actions:
      - { key: user.email, action: delete }    # never leaves our network
  batch: {}
exporters:
  otlp/tempo:
    endpoint: tempo:4317
    tls: { insecure: true }                    # lab only
service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, attributes/clean, batch]
      exporters: [otlp/tempo]
```

The classic mistake is at the bottom. **Defining a part does not switch it on.** If a processor is not named in a pipeline under `service`, it does nothing, and there may be no error.

Why not send straight from the app? Because then every app holds the password of your platform, changing vendor means redeploying everything, and nobody can remove a customer's email in one place. With a Collector you change one file.

On Kubernetes people usually run a small Collector on each node as an **agent**, and a few central ones as a **gateway**. Start with one.

<!-- simple: It is the sorting office for your logs, metrics and traces. Everything comes to one place, gets cleaned and sorted, and goes on the right lorry. -->
<!-- deep: Put memory_limiter first so the Collector refuses data before it runs out of memory, and batch near the end. Tail sampling keeps whole traces that are slow or failed, but every span of a trace must reach the same instance, which needs trace-aware load balancing. Many components live only in the contrib build, so check which build you run. -->

### Observability on Kubernetes
On Kubernetes the usual stack is the `kube-prometheus-stack` Helm chart: Prometheus Operator, Prometheus, Alertmanager, Grafana, node-exporter, kube-state-metrics and prebuilt dashboards in one install. Apps are discovered with `ServiceMonitor` resources instead of hand-edited scrape configs. For logs, run an agent (Alloy, Fluent Bit) as a DaemonSet that reads container stdout from each node. `kubectl top` needs metrics-server and gives quick CPU and memory numbers, but it keeps no history.

<!-- simple: On Kubernetes the usual shortcut is one Helm chart that installs the whole monitoring stack. -->
<!-- deep: The kube-prometheus-stack chart installs the Prometheus Operator, Prometheus, Alertmanager, Grafana and exporters, configured by ServiceMonitor objects. -->

### Monitoring the pipeline and the business
Monitor your delivery process too: chat notifications from CI on success and failure (Jenkins `post` blocks, GitHub Actions to Slack), deploy markers on graphs, and DORA metrics plotted in Grafana. Application-level tools complete the picture: Sentry for errors and performance, PostHog for product analytics. Black-box monitoring should live outside the system it watches, or it will go down together with it.

<!-- simple: Monitor the delivery pipeline and the business too, not only servers. -->
<!-- deep: CI notifications, deploy markers on dashboards and business metrics like orders per minute catch problems technical metrics miss. -->

### APM platforms: Datadog, New Relic and Elastic
Prometheus, Loki and Grafana are pieces you put together and run. An **observability platform** sells the finished house: you install one **agent**, and metrics, logs and traces arrive in one place, already joined.

**Datadog** and **New Relic** are hosted services with hundreds of ready-made integrations. The **Elastic Stack** (Elasticsearch, Logstash, Kibana, often called **ELK**, with Beats or Elastic Agent to collect) began as log search and now does metrics and traces too. You can host it yourself or rent it. **OpenSearch** is a fork of Elasticsearch and Kibana that AWS started.

Their centre is **APM**, application performance monitoring. A library inside your app follows each request, so you see that checkout is slow *because* one database query runs forty times. You go from a red number to a line of code.

You pay for it: per host, per gigabyte, per user, or for custom metrics. The usual shock is a label with thousands of values, or debug logs left on over a weekend.

- Send data with **OpenTelemetry**, so you can change the platform without touching the code
- Set a daily limit and an alert on the bill in the first week
- Drop what nobody reads, before it is sent

<!-- simple: You can build your own dashboard from good parts, or buy a car with everything already wired. The car is quicker on day one. Just look at what it costs per kilometre. -->
<!-- deep: An APM agent patches common libraries to create spans, and samples them to limit cost: head sampling decides at the start, tail sampling after seeing the whole trace. High-cardinality tags multiply the number of time series and the price. Remove personal data in the collector before it leaves your network, because the platform is a third party. -->

## Commands and examples
### Quick host health check before any tooling
Use this first when a server feels slow. It shows load, memory, disk and the top consumers.
```bash
uptime                      # load average for 1, 5 and 15 minutes
free -h                     # memory and swap in human units
df -h                       # disk usage per filesystem
top -b -n 1 | head -15      # one snapshot of busiest processes
# In interactive top: M sorts by memory, P by CPU, q quits
# Read the CPU line: wa (I/O wait) high means a disk problem, st means VM steal
```

**Predict first.** Which command shows memory and disk at a glance? <details><summary>Check your prediction</summary><code>free -h</code> and <code>df -h</code>. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Load with uptime.
2. Memory with free.
3. Disk with df.
4. Top processes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
___ -h
```
<details><summary>Check the blanks</summary><code>free</code> (and <code>df</code>)</details>

### Read system and service logs with journalctl
Use on any systemd Ubuntu host. No extra install needed.
```bash
sudo journalctl -u docker --since "1 hour ago"   # logs of one service
sudo journalctl -p err -b                        # errors only, since last boot
sudo journalctl -f -u ssh                        # follow live, like tail -f
sudo journalctl --disk-usage                     # how much space the journal uses
grep -i "out of memory" /var/log/syslog          # evidence the OOM killer ran
sudo tail -n 50 /var/log/auth.log                # login attempts, sudo use
```

**Predict first.** What does <code>--since</code> do? <details><summary>Check your prediction</summary>Limits output to a time window. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Pick a unit.
2. Limit time.
3. Follow.
4. Filter priority.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo journalctl -u docker --___ "1 hour ago"
```
<details><summary>Check the blanks</summary><code>since</code></details>

### Docker container logs and live resource use
The fastest way to look at one container.
```bash
docker logs --since 10m -f api            # last 10 minutes, then follow
docker logs --tail 100 api 2>&1 | grep -i error
docker stats --no-stream                  # CPU, memory, network per container
docker inspect --format '{{json .State.Health}}' api   # healthcheck status
```

**Predict first.** What does <code>-f</code> do on docker logs? <details><summary>Check your prediction</summary>Follows new lines as they arrive. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Show recent logs.
2. Follow.
3. Check stats.
4. Stop.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker logs --since 10m ___ api
```
<details><summary>Check the blanks</summary><code>-f</code></details>

### Cap Docker log size so logs cannot fill the disk
Set once for the whole daemon, then restart Docker. Applies to new containers only.
```json
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "20m", "max-file": "5" }
}
```
```bash
# Save the JSON above as /etc/docker/daemon.json, then:
sudo systemctl restart docker
docker run -d --name test --log-opt max-size=10m nginx   # or set it per container
```

**Predict first.** Why cap log size? <details><summary>Check your prediction</summary>An uncapped json-file log can fill the disk. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Write daemon.json.
2. Set max-size.
3. Restart Docker.
4. Recreate containers.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
"max-___": "10m"
```
<details><summary>Check the blanks</summary><code>size</code></details>

### Healthcheck endpoint and Compose healthcheck
A cheap `/health` route lets monitors and Compose know the app is truly ready, not merely started.
```yaml
# compose.yaml excerpt
services:
  api:
    image: myapp:1.0
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 15s      # how often to check
      timeout: 3s        # fail the check if no answer in 3 seconds
      retries: 3         # unhealthy after 3 failures in a row
    logging:
      driver: json-file
      options: { max-size: "20m", max-file: "5" }
  db:
    image: postgres:16
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      retries: 5
```

**Predict first.** What does a healthcheck prove that 'running' does not? <details><summary>Check your prediction</summary>The app is answering, not just started. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Add /health.
2. Add healthcheck.
3. Compose waits.
4. Check status.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
healthcheck:
  ___: ["CMD", "curl", "-f", "http://localhost/health"]
```
<details><summary>Check the blanks</summary><code>test</code></details>

### Instrument a Python app with a metrics endpoint
Use the official client library so Prometheus can scrape your own business and latency numbers.
```python
# app.py  (pip install prometheus-client flask)
import time, random
from flask import Flask
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST

app = Flask(__name__)
# Counter: total requests, labelled by route and status. Keep labels low-cardinality.
REQS = Counter("app_requests_total", "Total requests", ["route", "status"])
# Histogram: latency buckets so Prometheus can compute p95
LAT = Histogram("app_request_seconds", "Request latency", ["route"],
                buckets=[0.05, 0.1, 0.25, 0.5, 1, 2.5])

@app.route("/health")
def health():
    return {"status": "ok"}

@app.route("/work")
def work():
    start = time.time()
    time.sleep(random.random() / 3)          # pretend to do work
    status = "500" if random.random() < 0.1 else "200"   # 10% fake errors
    REQS.labels("/work", status).inc()
    LAT.labels("/work").observe(time.time() - start)
    return ("boom", 500) if status == "500" else ("ok", 200)

@app.route("/metrics")
def metrics():
    return generate_latest(), 200, {"Content-Type": CONTENT_TYPE_LATEST}

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000)
```

**Predict first.** What path does Prometheus scrape? <details><summary>Check your prediction</summary><code>/metrics</code>. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Create counter.
2. Increment.
3. Start server.
4. Scrape.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
start_http_server(___)
```
<details><summary>Check the blanks</summary><code>8000</code> (any free port)</details>

### Prometheus scrape configuration
Tells Prometheus what to scrape, including a blackbox probe of a public URL.
```yaml
# prometheus/prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s
rule_files:
  - /etc/prometheus/alert_rules.yml
alerting:
  alertmanagers:
    - static_configs: [{ targets: ['alertmanager:9093'] }]
scrape_configs:
  - job_name: prometheus
    static_configs: [{ targets: ['prometheus:9090'] }]
  - job_name: node                       # host metrics
    static_configs: [{ targets: ['node-exporter:9100'] }]
  - job_name: cadvisor                   # per-container metrics
    static_configs: [{ targets: ['cadvisor:8080'] }]
  - job_name: app                        # your instrumented app
    static_configs: [{ targets: ['app:8000'] }]
  - job_name: blackbox                   # black-box probes from outside
    metrics_path: /probe
    params: { module: [http_2xx] }       # module defined in blackbox.yml
    static_configs:
      - targets: ['http://app:8000/health']   # use your public https URL in production
    relabel_configs:
      - source_labels: [__address__]     # the URL becomes the ?target= parameter
        target_label: __param_target
      - source_labels: [__param_target]  # keep the URL as the instance label
        target_label: instance
      - target_label: __address__        # actually send the scrape to blackbox exporter
        replacement: blackbox:9115
```

**Predict first.** What does <code>scrape_interval</code> control? <details><summary>Check your prediction</summary>How often Prometheus fetches each target. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Set global.
2. List targets.
3. Add blackbox job.
4. Reload.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
scrape____: 15s
```
<details><summary>Check the blanks</summary><code>interval</code></details>

### Full local stack with Docker Compose
One file for the whole lab. Runs comfortably in a few GB of RAM. Images use `latest` for convenience; pin versions for anything real.
```yaml
# compose.yaml  (run: docker compose up -d)
services:
  app:
    build: ./app                          # the Flask app above with a Dockerfile
    ports: ["8000:8000"]
  prometheus:
    image: prom/prometheus:latest
    command: ["--config.file=/etc/prometheus/prometheus.yml",
              "--storage.tsdb.retention.time=15d"]   # keep 15 days of data
    volumes:
      - ./prometheus/prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - ./prometheus/alert_rules.yml:/etc/prometheus/alert_rules.yml:ro
      - prom-data:/prometheus
    ports: ["127.0.0.1:9090:9090"]        # bind to localhost only
  node-exporter:
    image: prom/node-exporter:latest
    command: ["--path.rootfs=/host"]
    pid: host                             # lets it see host processes
    volumes: ["/:/host:ro,rslave"]
  cadvisor:
    image: gcr.io/cadvisor/cadvisor:latest
    volumes:
      - /:/rootfs:ro
      - /var/run:/var/run:ro
      - /sys:/sys:ro
      - /var/lib/docker/:/var/lib/docker:ro
  blackbox:
    image: prom/blackbox-exporter:latest
  alertmanager:
    image: prom/alertmanager:latest
    volumes:
      - ./alertmanager/alertmanager.yml:/etc/alertmanager/alertmanager.yml:ro
      - ./secrets/slack_url:/etc/alertmanager/slack_url:ro
    ports: ["127.0.0.1:9093:9093"]
  loki:
    image: grafana/loki:latest
    ports: ["127.0.0.1:3100:3100"]
    volumes: [loki-data:/loki]
  alloy:
    image: grafana/alloy:latest
    command: ["run", "/etc/alloy/config.alloy"]
    volumes:
      - ./alloy/config.alloy:/etc/alloy/config.alloy:ro
      - /var/run/docker.sock:/var/run/docker.sock:ro   # read container list and logs
  grafana:
    image: grafana/grafana-oss:latest
    ports: ["127.0.0.1:3000:3000"]
    environment:
      GF_SECURITY_ADMIN_PASSWORD__FILE: /run/secrets/grafana_pw   # no password in the file
    secrets: [grafana_pw]
    volumes: [grafana-data:/var/lib/grafana]
  uptime-kuma:
    image: louislam/uptime-kuma:1         # major tag per the course; check the current major
    ports: ["127.0.0.1:3001:3001"]
    volumes: [kuma-data:/app/data]
secrets:
  grafana_pw: { file: ./secrets/grafana_pw }
volumes: { prom-data: {}, loki-data: {}, grafana-data: {}, kuma-data: {} }
```

**Predict first.** Why pin versions in Compose? <details><summary>Check your prediction</summary><code>latest</code> can change under you and break the lab. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Write compose.
2. Up.
3. Open ports.
4. Check targets.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker compose ___ -d
```
<details><summary>Check the blanks</summary><code>up</code></details>

### Blackbox exporter module
A named probe profile referenced by `module: [http_2xx]` above.
```yaml
# The image ships with a default http_2xx module. To customise, save as blackbox.yml and
# mount it at /etc/blackbox_exporter/config.yml in the blackbox service.
modules:
  http_2xx:
    prober: http
    timeout: 5s
    http:
      method: GET
      valid_status_codes: []        # empty means any 2xx counts as success
      follow_redirects: true
      preferred_ip_protocol: ip4
```

**Predict first.** What does the http_2xx module check? <details><summary>Check your prediction</summary>That a URL returns a 2xx status. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Define module.
2. Reference it.
3. Probe.
4. Read probe_success.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
modules:
  ___:
    prober: http
```
<details><summary>Check the blanks</summary><code>http_2xx</code></details>

### Everyday PromQL queries
Paste these into Prometheus (port 9090) or a Grafana panel.
```promql
up                                                   # 1 = target scraped OK, 0 = down
probe_success                                        # black-box check passing?
probe_duration_seconds                               # how slow was the probe
100 - avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100   # host CPU percent
(1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100         # memory used percent
sum by (name) (rate(container_cpu_usage_seconds_total{name!=""}[5m]))           # CPU cores per container
sum(rate(app_requests_total{status="500"}[5m])) / sum(rate(app_requests_total[5m]))   # error ratio
histogram_quantile(0.95, sum by (le) (rate(app_request_seconds_bucket[5m])))    # p95 latency in seconds
predict_linear(node_filesystem_avail_bytes{mountpoint="/"}[6h], 4*3600) < 0     # disk full within 4h
```

**Predict first.** What does <code>rate(x[5m])</code> return? <details><summary>Check your prediction</summary>Per-second increase of a counter averaged over five minutes. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Pick counter.
2. Apply rate.
3. Sum.
4. Graph.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
sum(___(http_requests_total[5m]))
```
<details><summary>Check the blanks</summary><code>rate</code></details>

### Alert rules
Rules evaluated by Prometheus; firing alerts go to Alertmanager. The `for` clause prevents flapping.
```yaml
# prometheus/alert_rules.yml
groups:
  - name: basics
    rules:
      - alert: InstanceDown
        expr: up == 0
        for: 2m                                  # must stay down 2 minutes
        labels: { severity: critical }
        annotations:
          summary: "{{ $labels.job }} on {{ $labels.instance }} is down"
          runbook: "https://wiki.example.com/runbooks/instance-down"
      - alert: SiteDown
        expr: probe_success == 0
        for: 1m
        labels: { severity: critical }
        annotations: { summary: "Probe failing for {{ $labels.instance }}" }
      - alert: DiskAlmostFull
        expr: (node_filesystem_avail_bytes{fstype!~"tmpfs|overlay"} / node_filesystem_size_bytes) < 0.10
        for: 10m
        labels: { severity: warning }
        annotations: { summary: "Less than 10 percent free on {{ $labels.mountpoint }}" }
      - alert: HighErrorRate
        expr: sum(rate(app_requests_total{status="500"}[5m])) / sum(rate(app_requests_total[5m])) > 0.05
        for: 5m
        labels: { severity: critical }
        annotations: { summary: "More than 5 percent of requests are failing" }
      - alert: HighLatencyP95
        expr: histogram_quantile(0.95, sum by (le) (rate(app_request_seconds_bucket[5m]))) > 1
        for: 5m
        labels: { severity: warning }
        annotations: { summary: "p95 latency above 1 second" }
```

**Predict first.** Why add <code>for: 5m</code>? <details><summary>Check your prediction</summary>It stops a brief blip from paging anyone. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Write expr.
2. Add for.
3. Add labels.
4. Add annotation.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
expr: up == 0
___: 5m
```
<details><summary>Check the blanks</summary><code>for</code></details>

### Alertmanager routing to Slack
Routes by severity and keeps the webhook URL out of the config file.
```yaml
# alertmanager/alertmanager.yml
route:
  receiver: team-chat
  group_by: [alertname, instance]   # one message for related alerts
  group_wait: 30s                   # collect for 30s before first notification
  group_interval: 5m
  repeat_interval: 4h               # re-notify unresolved warnings every 4 hours
  routes:
    - matchers: [severity="critical"]
      receiver: team-chat
      repeat_interval: 15m          # critical keeps nagging until fixed
receivers:
  - name: team-chat
    slack_configs:
      - api_url_file: /etc/alertmanager/slack_url   # file holds the webhook URL, chmod 600
        channel: "#alerts"
        send_resolved: true
        title: "{{ .CommonLabels.alertname }} ({{ .Status }})"
        text: "{{ range .Alerts }}{{ .Annotations.summary }}\n{{ end }}"
```

**Predict first.** Where does the webhook URL live? <details><summary>Check your prediction</summary>In a secret or file the config reads, not in the repo. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Define route.
2. Match severity.
3. Set receiver.
4. Keep secret.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
route:
  receiver: ___
```
<details><summary>Check the blanks</summary><code>slack</code> (a receiver name)</details>

### Ship Docker logs to Loki with Grafana Alloy
Alloy discovers containers through the Docker socket and pushes their stdout to Loki.
```hcl
// alloy/config.alloy
discovery.docker "local" {
  host = "unix:///var/run/docker.sock"
}

discovery.relabel "containers" {
  targets = discovery.docker.local.targets
  rule {                                  // turn "/api" into the label container="api"
    source_labels = ["__meta_docker_container_name"]
    regex         = "/(.*)"
    target_label  = "container"
  }
}

loki.source.docker "default" {
  host          = "unix:///var/run/docker.sock"
  targets       = discovery.docker.local.targets
  relabel_rules = discovery.relabel.containers.rules
  forward_to    = [loki.write.default.receiver]
}

loki.write "default" {
  endpoint { url = "http://loki:3100/loki/api/v1/push" }
}
```

**Predict first.** What does Alloy read to find containers? <details><summary>Check your prediction</summary>The Docker socket. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Discover.
2. Relabel.
3. Forward to Loki.
4. Check Grafana.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
loki.write "default" { endpoint { url = "___" } }
```
<details><summary>Check the blanks</summary><code>http://loki:3100/loki/api/v1/push</code></details>

### LogQL queries in Grafana Explore
Choose the Loki data source (`http://loki:3100`) and run these.
```logql
{container="app"}                                   # all logs from one container
{container="app"} |= "error"                        # lines containing "error"
{container="app"} != "health"                       # drop noisy health-check lines
{container="app"} | json | level="error"            # parse JSON logs, filter on a field
sum(rate({container="app"} |= "error" [5m]))        # errors per second as a metric
```

**Predict first.** What does the first part of a LogQL query select? <details><summary>Check your prediction</summary>A stream by labels, before any text filter. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Pick label.
2. Filter text.
3. Count.
4. Graph.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
{container="app"} |= "___"
```
<details><summary>Check the blanks</summary><code>error</code></details>

### Provision Grafana data sources as code
Keeps dashboards reproducible instead of clicked together by hand.
```yaml
# grafana/provisioning/datasources/ds.yml  (mount to /etc/grafana/provisioning/datasources/)
apiVersion: 1
datasources:
  - name: Prometheus
    type: prometheus
    url: http://prometheus:9090
    isDefault: true
  - name: Loki
    type: loki
    url: http://loki:3100
```

**Predict first.** Why provision data sources as code? <details><summary>Check your prediction</summary>So a rebuilt Grafana looks the same. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Write YAML.
2. Mount.
3. Start.
4. See data source.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
datasources:
  - name: Prometheus
    ___: prometheus
```
<details><summary>Check the blanks</summary><code>type</code></details>

### Install the full stack on Kubernetes with Helm
For a minikube or kind cluster. Replaces hand-wiring every component.
```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update                                  # avoid installing an old chart
helm upgrade --install monitoring prometheus-community/kube-prometheus-stack \
  -n monitoring --create-namespace                # works for first install and upgrades
kubectl get pods -n monitoring                    # wait until all are Running
# Reach Grafana without exposing it publicly:
kubectl port-forward -n monitoring svc/monitoring-grafana 3000:80
# Admin password is stored in a Secret:
kubectl get secret -n monitoring monitoring-grafana \
  -o jsonpath="{.data.admin-password}" | base64 --decode; echo
kubectl top pods -A                               # quick view; needs metrics-server
```

**Predict first.** What does the Helm chart replace? <details><summary>Check your prediction</summary>Hand-wiring each component. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Add repo.
2. Update.
3. Install.
4. Port-forward.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
helm ___ monitoring prometheus-community/kube-prometheus-stack
```
<details><summary>Check the blanks</summary><code>install</code></details>

### Load test with k6 and watch the dashboards
Shows how latency and CPU behave under many users. It tells you that something is slow, not why.
```js
// load.js
import http from 'k6/http';
import { check, sleep } from 'k6';
const BASE = __ENV.BASE_URL || 'http://localhost:8000';   // no trailing slash
export const options = {
  stages: [
    { duration: '15s', target: 5 },    // ramp up to 5 virtual users
    { duration: '30s', target: 15 },   // hold at 15
    { duration: '15s', target: 0 },    // ramp down
  ],
  thresholds: {                        // the test fails if these are broken
    http_req_failed: ['rate<0.15'],    // the lab app fakes 10% errors
    http_req_duration: ['p(95)<800'],
  },
};
export default function () {
  check(http.get(`${BASE}/health`), { 'health 200': r => r.status === 200 });
  http.get(`${BASE}/work`);
  sleep(1);
}
```
```bash
docker run --rm -i --network host -e BASE_URL=http://localhost:8000 \
  grafana/k6 run - < load.js              # then watch Grafana refreshing every 5s
```

**Predict first.** What does a load test tell you? <details><summary>Check your prediction</summary>That something is slow, not why. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Define VUs.
2. Run k6.
3. Watch dashboards.
4. Read p95.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
k6 ___ load.js
```
<details><summary>Check the blanks</summary><code>run</code></details>

### Notify Slack from a Jenkins or shell step
Pipeline results are monitoring data too. Keep the webhook in a credential store, never in the repo.
```bash
# SLACK_WEBHOOK_URL is injected from a CI secret (Jenkins credential, GitHub secret)
curl -sS -X POST -H 'Content-type: application/json' \
  --data "{\"text\":\"Deploy of ${APP:-app} finished: ${STATUS:-unknown}\"}" \
  "$SLACK_WEBHOOK_URL"
```
```groovy
// Jenkinsfile excerpt: runs after all stages, on success or failure
post {
  failure {
    withCredentials([string(credentialsId: 'slack-webhook', variable: 'URL')]) {
      sh 'curl -sS -X POST -H "Content-type: application/json" --data "{\\"text\\":\\"FAILED: $JOB_NAME #$BUILD_NUMBER $BUILD_URL\\"}" "$URL"'
    }
  }
}
```

**Predict first.** Why keep the webhook in a credential store? <details><summary>Check your prediction</summary>A URL in a repo can be stolen and abused. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Read env.
2. Post JSON.
3. Check reply.
4. Rotate if leaked.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -X ___ -H 'Content-type: application/json' --data '{"text":"done"}' "$SLACK_WEBHOOK"
```
<details><summary>Check the blanks</summary><code>POST</code></details>

### Look back in time with sysstat
Prometheus not installed yet? `sar` keeps host history so you can ask what happened at 3 a.m.
```bash
sudo apt install sysstat
sudo sed -i 's/ENABLED="false"/ENABLED="true"/' /etc/default/sysstat
sudo systemctl enable --now sysstat    # collects every 10 minutes
sar -u                                 # CPU history today
sar -r                                 # memory history
sar -s 02:00:00 -e 04:00:00            # a specific time window
```

**Predict first.** What does sar give you that top does not? <details><summary>Check your prediction</summary>History from earlier hours. Not run here: needs a live host or stack.</details>

**Trace it.**
1. Install sysstat.
2. Enable.
3. Query yesterday.
4. Read.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sar -___
```
<details><summary>Check the blanks</summary><code>u</code> (CPU)</details>

### Find the query that runs forty times
A trace is a list of spans. This is what an APM tool does with one, in small.
```python
from collections import defaultdict
spans = [("http GET /checkout", 0, 930)] + [("db SELECT price", 20 + i * 22, 20) for i in range(40)] + [("http payment", 905, 20)]
total = defaultdict(lambda: [0, 0])
for name, start, ms in spans[1:]:
    total[name][0] += 1; total[name][1] += ms
page = spans[0][2]
for name, (count, ms) in sorted(total.items(), key=lambda x: -x[1][1]):
    print(f"{name:<18}{count:>3} times {ms:>4} ms  {ms / page:.0%} of the page")
```
Output from a real run:
```text
db SELECT price    40 times  800 ms  86% of the page
http payment        1 times   20 ms  2% of the page
```

**Predict first.** Which line would you fix first? <details><summary>Check your prediction</summary>The price query. It takes only 20 ms each time but runs 40 times, which is 86 percent of the page.</details>

**Trace it.**
1. The first span is the whole page.
2. Each other span is grouped by its name.
3. Counting and adding shows that a fast thing done often is the real problem.
4. Loading all the prices in one query would fix it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
total[name][0] += ___      # how many times
total[name][1] += ___      # how long in all
```
<details><summary>Check the blanks</summary><code>1</code>, <code>ms</code></details>

## Try it
### Lab 1: Find out what is wrong with a slow box (no tools to install)
Goal: practise the first-five-minutes checks so you can describe a host's health with evidence.
1. Open two terminals. In the first run `yes > /dev/null &` twice to burn CPU (kill later with `kill %1 %2`, or `pkill yes`).
2. In the second run `uptime`, then `top` and press `P` to sort by CPU.
3. Run `free -h` and `df -h` and note memory and disk use.
4. Run `sudo journalctl -p warning --since "30 min ago"` and read what the system logged.
5. Stop the CPU burners with `pkill yes` and run `uptime` again after a minute.

**Verify:** `top` shows two `yes` processes near 100% CPU each, then `uptime` shows the 1-minute load average above 1.5 during the test and falling afterwards; `pgrep yes` prints nothing after cleanup.

### Lab 2: Uptime Kuma, break the app, see the alert
Goal: get black-box monitoring running and watch it detect a real outage.
1. Create a folder and a `compose.yaml` with only the `uptime-kuma` service and an `nginx` service (`image: nginx:alpine`, `ports: ["8080:80"]`).
2. Run `docker compose up -d`, open http://localhost:3001 and create the admin account.
3. Add a monitor: type HTTP(s), URL `http://nginx:80` (the Compose service name works because both are on one network), interval 20 seconds.
4. Add a notification (Slack, Discord, email or a webhook to a test channel) and attach it to the monitor.
5. Run `docker compose stop nginx`. Wait up to a minute. Then `docker compose start nginx`.

**Verify:** the monitor turns red after the stop and you receive a "down" notification; after the start it turns green and a "recovered" notification arrives. `docker compose ps` shows nginx running again.

### Lab 3: Metrics with Prometheus and Grafana, plus a firing alert
Goal: instrument an app, scrape it, graph it, and trigger an alert on purpose.
1. Create the project folders: `app/`, `prometheus/`, `alertmanager/`, `secrets/`. Put `app.py` from the examples in `app/` with a `Dockerfile` (`FROM python:3.12-slim`, `pip install flask prometheus-client`, `CMD ["python","app.py"]`).
2. Add `prometheus.yml` and `alert_rules.yml` from the examples. Create a minimal `alertmanager.yml` with a single receiver and no integration (`receivers: [{name: default}]`, `route: {receiver: default}`) so you can read alerts in its UI first.
3. Use the Compose file from the examples but start only what you need: `docker compose up -d app prometheus node-exporter cadvisor blackbox alertmanager grafana` (create `secrets/grafana_pw` and `secrets/slack_url` files first, even with placeholder text).
4. Generate traffic: `for i in $(seq 1 300); do curl -s localhost:8000/work > /dev/null; done`.
5. Open Prometheus at http://localhost:9090, go to Status then Targets, then run the error-ratio and p95 queries.
6. In Grafana (http://localhost:3000) add the Prometheus data source `http://prometheus:9090`, import dashboard ID 1860 (Node Exporter Full), and create one panel for the p95 query.
7. Trigger an alert: `docker compose stop app`, wait 2 to 3 minutes.

**Verify:** `curl -s localhost:9090/api/v1/targets | grep -o '"health":"[a-z]*"'` shows `"health":"up"` for each target before the stop; after the stop the Prometheus Alerts page shows `InstanceDown` as firing and http://localhost:9093 lists it.

### Lab 4: Centralised logs with Loki and Alloy
Goal: search your container logs in Grafana and turn errors into a number.
1. Add the `loki` and `alloy` services and the `config.alloy` file from the examples; set `docker compose up -d loki alloy`.
2. Make the app log JSON: add `import json, logging` and print `json.dumps({"level": "error", "msg": "boom", "route": "/work"})` when it returns a 500. Rebuild: `docker compose up -d --build app`.
3. In Grafana add the Loki data source `http://loki:3100` and open Explore.
4. Run `{container="app"} | json | level="error"`, then `sum(rate({container="app"} |= "error" [5m]))`.
5. Add a Docker log size cap to the app service (`max-size: 20m`, `max-file: 5`) and recreate it.

**Verify:** Explore returns your JSON error lines with a parsed `level` field, the rate query draws a non-zero line while traffic runs, and `docker inspect app --format '{{.HostConfig.LogConfig}}'` shows the `max-size` option.

### Lab 5: Monitor one app through the whole pipeline (project lab)
Goal: take the sample app (the Flask API from the lessons or your own, such as the status-board app) from commit to monitored production and prove you would detect a bad release.
1. Put the app, `compose.yaml`, Prometheus, Alertmanager, Alloy and Grafana provisioning files in one Git repository under `ops/observability/`.
2. In CI (GitHub Actions `actions/checkout@v7`), add a job that validates configs before deploy: `docker run --rm -v "$PWD/ops/observability/prometheus:/p" --entrypoint promtool prom/prometheus:latest check config /p/prometheus.yml` and `promtool check rules /p/alert_rules.yml`.
3. Deploy to a local VM, a free-tier VPS or your laptop with `docker compose up -d`; put Caddy in front if you have a domain. Keep Grafana and Prometheus on localhost or behind authentication.
4. Add the Uptime Kuma monitor for the public URL and a blackbox probe for `/health`; send alerts to a Slack or Discord test channel using a webhook secret stored in a file, not in Git.
5. Add a post-deploy step that calls a Grafana annotation or simply posts a "deployed version X" message to the chat so you can line graphs up with releases.
6. Release a deliberately broken version (make `/work` return 500 for every request), push it, and let the pipeline deploy it.
7. Use the alert, the error-rate panel and the logs to find and describe the problem; roll back by re-deploying the previous image tag.
8. Write five lines of postmortem in the repo: impact, timeline, root cause, what detected it, what you will change. Add one alert or dashboard panel that would have caught it sooner.

**Verify:** `promtool` exits with `SUCCESS` in CI; after the bad release `HighErrorRate` shows as firing in Prometheus and a Slack message arrives within about 6 minutes (5 minute `for` plus group wait); after rollback the alert resolves and `curl -s localhost:9090/api/v1/query --data-urlencode 'query=ALERTS{alertstate="firing"}'` returns an empty result list.

## Common mistakes
- **Dashboard is empty or a target shows DOWN** — wrong target name or port, or Prometheus and the exporter are not on the same Docker network → use the Compose service name (`node-exporter:9100`), not `localhost`, and check Status then Targets for the error text.
- **Prometheus scrapes only itself** — the default config only has `localhost:9090` → add a job for every new target and reload the config (`docker compose restart prometheus` or POST to `/-/reload` if `--web.enable-lifecycle` is on).
- **Counter graph looks like an ever-rising staircase** — counters only increase and you graphed the raw value → wrap it in `rate(x[5m])` or `increase(x[1h])`.
- **Grafana shows "No data"** — wrong data source URL (`localhost` inside the Grafana container points to Grafana itself) or time range set too far back → use `http://prometheus:9090`, set range to "last 15 minutes", and press Save and test.
- **Prometheus memory and disk explode** — a label with unbounded values (user ID, full URL, request ID) created millions of series → keep labels to small known sets, put identifiers in logs or traces instead.
- **Disk fills up with container logs** — Docker's json-file driver has no cap by default → set `max-size` and `max-file` in `daemon.json` or per service, and use logrotate for host files.
- **Pages every night that nobody acts on (alert fatigue)** — alerts on causes or thresholds without a `for:` duration → alert on user-visible symptoms, add `for:`, and delete or downgrade any alert that was not actionable in the last two weeks.
- **Alert never fires on a rare event such as 5xx errors** — the metric does not exist until the first error, or the alarm treats missing data wrongly → expose zero-initialised counters, and decide deliberately how missing data is handled (for cloud alarms, do not trigger actions on "insufficient data").
- **Monitoring went down with the system it watches** — Kuma or Prometheus runs on the same single VM and network → keep at least one external black-box check (another provider, another region, or a cheap second VPS) and alert on `up` of the monitor itself.
- **Prometheus or Grafana reachable by the whole internet** — ports published as `0.0.0.0` with a default password, which was only acceptable for a lab → bind to `127.0.0.1`, put it behind Caddy or an SSH tunnel with authentication, and change default credentials.
- **Slack alerts silently stop working** — webhook revoked, credential ID mismatch in the pipeline, or app scopes changed without reinstalling → send a test alert after every change, and make credential IDs match exactly.
- **Logs cannot be parsed or correlated** — free-text messages, mixed time zones, no request ID → log JSON with UTC RFC 3339 timestamps and a shared request or trace ID.
- **Logs sent over UDP syslog arrive truncated or reordered** — UDP has no delivery order and old syslog caps messages near 1 KB → ship structured JSON over TCP or use an agent such as Alloy.
- **Retention too short for an investigation** — raw logs kept only 90 days, but the problem started earlier → keep compressed archives longer (cheap object storage) and set Prometheus retention to match your capacity planning needs.
- **Alert says "disk 90%" but the app already failed** — percentage thresholds hide small volumes and fast growth → add `predict_linear` alerts and alert on both space and inodes (`df -i`).

## Security notes
- Treat metrics endpoints and dashboards as sensitive: they reveal hostnames, versions, internal routes and traffic patterns. Do not expose Prometheus, Alertmanager, Loki, node_exporter or cAdvisor to the public internet; bind to localhost, use a firewall, an SSH tunnel, a VPN, or a reverse proxy with authentication and TLS.
- Change default Grafana credentials immediately, store the admin password in a secret (Docker secret, file, Kubernetes Secret), and prefer SSO or per-user accounts with the Viewer role for most people.
- Webhook URLs and API tokens (Slack, Discord, PagerDuty) are secrets: anyone with them can post to your channel. Keep them in files or CI credential stores, never in Git, and rotate them if leaked. Request only the minimum Slack scopes the app needs and reinstall the app after changing scopes.
- Mounting `/var/run/docker.sock` (as Alloy and cAdvisor-style tools often do) gives broad control of the host. Mount it read-only, use pinned trusted images, and consider a socket proxy that allows only the read endpoints.
- Do not log secrets or personal data: passwords, tokens, session IDs, full card numbers. Add tests or log filters that check for them, and follow data-protection rules for any personal information in logs.
- Log security-relevant events (login success and failure, permission changes, admin actions, access denials, key use) and send auth logs off the host, because a compromised machine can edit its own local logs. Protect centralised logs with access control, and make them append-only where you can.
- Keep enough log retention to investigate older incidents, but define it deliberately: security investigations often need months, while privacy rules may require deleting personal data sooner.
- Apply least privilege to exporters: run as non-root where possible, use read-only mounts, and restrict which networks can reach them with Docker networks or Kubernetes NetworkPolicy.
- Pin image versions and scan the monitoring images (for example with Trivy) like any other workload; monitoring tools run with wide visibility and are valuable targets.
- Monitor the security signals too: failed logins, unexpected outbound connections, file-integrity changes on fixed hosts, and CI or cloud audit logs (such as AWS CloudTrail). Threshold them to avoid noise, or the team will learn to ignore them.
- Alert on the monitoring itself: a silent Prometheus, a full Loki disk or a failing Alertmanager is an outage in your safety net.

## Interview questions
**Q:** What is the difference between monitoring and observability?
**A:** Monitoring checks predefined signals and alerts when they cross thresholds. Observability is the ability to explore a system's behaviour from the data it emits (metrics, logs, traces) to answer questions you did not plan for.

**Q:** Name the three pillars of observability and what each is best for.
**A:** Metrics are cheap numeric trends for dashboards and alerts, logs hold detailed event records for finding exact errors, and traces follow one request across services to show where time is spent.

**Q:** Why does Prometheus use a pull model, and when do you need the Pushgateway?
**A:** Pulling lets Prometheus control scrape frequency, detect dead targets through the `up` metric, and makes targets easy to inspect in a browser. The Pushgateway is for short-lived batch jobs that finish before they can be scraped.

**Q:** Prometheus versus Grafana: what does each do?
**A:** Prometheus collects, stores, queries and evaluates alert rules for time-series data. Grafana only visualises data from sources such as Prometheus or Loki and stores no metrics itself.

**Q:** What is an exporter? Give examples.
**A:** An exporter exposes a system's stats in Prometheus format on an HTTP endpoint when the system has no `/metrics` itself. Examples are node_exporter for hosts, cAdvisor for containers, blackbox_exporter for probes and postgres_exporter for databases.

**Q:** node_exporter versus kube-state-metrics?
**A:** node_exporter reports machine-level metrics such as CPU, memory and disk. kube-state-metrics reports the state of Kubernetes objects, such as how many replicas a Deployment wants versus has available.

**Q:** Black-box versus white-box monitoring, and why use both?
**A:** Black-box tests from the user's viewpoint (is it reachable and fast), catching DNS, proxy and certificate faults. White-box inspects internals (CPU, queues, errors) to explain causes. Using both detects the symptom and finds the reason.

**Q:** What are the four metric types in Prometheus?
**A:** Counter (only increases), gauge (up and down), histogram (bucketed observations for percentiles) and summary (client-side quantiles). Counters are queried with `rate()`.

**Q:** What is a cardinality explosion and how do you avoid it?
**A:** Every unique label combination creates a new time series, so labels with unbounded values like user IDs blow up memory and storage. Keep labels to small known sets and put high-variety identifiers in logs or traces.

**Q:** What are the golden signals, and how do RED and USE relate?
**A:** Latency, traffic, errors and saturation. RED (rate, errors, duration) applies the idea to services; USE (utilisation, saturation, errors) applies it to resources like CPU and disks.

**Q:** Explain SLI, SLO and error budget with an example.
**A:** An SLI is a measured indicator, such as the share of requests answered successfully within 500 ms. The SLO is the target, say 99.5% over 30 days, and the error budget is the remaining allowed failure (about 3.6 hours a month), which guides how fast you can ship versus when you must fix reliability.

**Q:** Your alert fires 30 times a week and nobody acts on it. What do you do?
**A:** Treat it as a bug in the alert. Check whether it reflects user impact, add a `for:` duration, change it to alert on symptoms, route it to a ticket queue instead of a page, or delete it, and make sure each remaining alert has a runbook.

**Q:** How would you monitor a service that sometimes goes down but looks healthy in internal metrics?
**A:** Add black-box probes from outside the infrastructure (Uptime Kuma or blackbox_exporter, ideally from another network) so DNS, TLS, proxy or routing failures are caught, and compare with internal metrics to locate the break.

**Q:** Why would you choose Loki over Elasticsearch for a small team?
**A:** Loki indexes only labels and stores compressed log text, so it needs much less RAM and storage and fits well beside Prometheus and Grafana. Elasticsearch gives richer full-text search and analytics at a higher resource cost.

**Q:** What is OpenTelemetry and why does it matter?
**A:** It is a vendor-neutral standard and set of SDKs and a Collector for producing and shipping metrics, logs and traces. You instrument your code once and can swap backends like Tempo, Jaeger or a commercial APM without rewriting.

**Q:** A user reports the site is slow right now. Walk through your investigation.
**A:** Check the alert and RED dashboard to confirm scope and start time, compare with deploy markers, check USE metrics for the host or container, then search logs for errors around that time and use traces to find the slow step. Roll back if a recent deploy lines up.

**Q:** How do you keep container logs from filling a disk?
**A:** Set Docker's json-file `max-size` and `max-file` options (in `daemon.json` or per service), ship logs to central storage, and use logrotate for files written outside Docker.

**Q:** Why alert on `predict_linear` for disks rather than only a percent threshold?
**A:** A fixed threshold warns too late on fast-growing disks and too early on huge stable ones. Predicting when free space will hit zero gives actionable lead time.

## Quiz
### Which Prometheus metric type should you wrap in `rate()` to get requests per second?
- [ ] Gauge
- [x] Counter
- [ ] Label
- [ ] Exporter
> A counter only increases, so `rate()` converts its growth into a per-second value.

### What does Grafana do in the Prometheus plus Grafana stack?
- [ ] Scrapes targets and stores time series
- [ ] Evaluates alert rules and sends emails
- [x] Visualises data it reads from data sources
- [ ] Converts system stats into metrics
> Grafana stores no metrics; it queries data sources and draws dashboards.

### Your site is unreachable because of a DNS failure, yet CPU and memory look normal. Which tool would catch it?
- [ ] node_exporter
- [ ] cAdvisor
- [ ] kube-state-metrics
- [x] blackbox_exporter or Uptime Kuma
> Black-box probes test from the outside like a user, so they notice DNS, proxy and routing failures that internal metrics cannot see.

### Which is the best label choice for `http_requests_total`?
- [ ] `user_id`
- [ ] `full_url_with_query`
- [x] `method` and `status`
- [ ] `request_id`
> Labels should have a small, known set of values; unbounded labels cause a cardinality explosion.

### What does `for: 5m` in an alert rule do?
- [ ] Repeats the notification every five minutes
- [x] Requires the condition to stay true for five minutes before firing
- [ ] Keeps the alert history for five minutes
- [ ] Scrapes the target every five minutes
> The `for` clause prevents short spikes from paging anyone.

### Why is Loki cheaper to run than a full-text log indexer?
- [ ] It deletes logs after one hour
- [ ] It only stores errors
- [x] It indexes labels only and stores compressed log text
- [ ] It does not support queries
> Indexing only labels keeps memory and storage use low, with LogQL filtering the text at query time.

### A 99.9% availability SLO over 30 days allows roughly how much downtime?
- [ ] About 4 seconds
- [ ] About 7 minutes
- [x] About 43 minutes
- [ ] About 7 hours
> 0.1% of 30 days (43,200 minutes) is about 43 minutes.

### Which is the best reason to avoid exposing Prometheus and node_exporter publicly?
- [ ] They stop working over HTTPS
- [x] Their data reveals internal details useful to attackers and they have no built-in authentication by default
- [ ] They cannot run in containers
- [ ] They delete data when queried
> Metrics endpoints disclose hosts, versions and routes, so restrict them with firewalls, tunnels or an authenticated proxy.

### What is distributed tracing mainly used for?
- [ ] Rotating log files
- [ ] Storing CPU history
- [x] Following one request through several services to find where time is spent
- [ ] Sending alerts to Slack
> A trace links spans from each service by a shared trace ID, showing the path and duration of one request.

### Which alert is best practice for a small web app?
- [ ] CPU above 70% for 10 seconds, page everyone
- [ ] Any single log line containing "warn"
- [x] Error rate above a threshold for several minutes, with a runbook link
- [ ] Memory changed by 1 MB
> Good alerts reflect user-visible symptoms, avoid flapping, and tell the responder what to do.

### Docker container logs are filling the server disk. What is the standard fix?
- [ ] Delete the Docker socket
- [ ] Switch to UDP syslog
- [x] Set `max-size` and `max-file` log options and ship logs centrally
- [ ] Disable the healthcheck
> The default json-file driver has no cap, so size limits and rotation prevent disk exhaustion.

### Recall (Docker): how can you stop container logs filling a disk?
- [x] Set max-size and max-file on the log driver
- [ ] Delete the image
- [ ] Disable networking
- [ ] Use latest tag
> Log rotation limits disk use.

### Recall (Linux): which command shows service logs on a systemd host?
- [ ] ls /var
- [x] journalctl -u NAME
- [ ] cat /proc
- [ ] top
> journalctl reads the systemd journal.

### Recall (Kubernetes): what can a Running pod still be?
- [ ] Deleted
- [ ] Unscheduled
- [ ] Built
- [x] Not Ready
> Running does not mean the readiness probe passes.

### What does APM show that a simple error-rate graph does not?
- [x] Where the time went inside one request
- [ ] Whether the server has power
- [ ] The price of the server
- [ ] The number of developers
> APM follows single requests through the code, queries and other services, so you see the slow part.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `uptime` | Shows load average for 1, 5 and 15 minutes |
| `top` / `free -h` / `df -h` | Quick view of CPU and processes, memory, and disk |
| `journalctl -u <svc> -f` | Follow a systemd service's logs live |
| `journalctl -p err -b` | Show only errors since the last boot |
| `docker logs -f --since 10m <c>` | Follow recent logs of one container |
| `docker stats --no-stream` | Per-container CPU, memory and network snapshot |
| `sar -u` / `sar -r` | Historical CPU / memory from sysstat |
| `kubectl logs -f <pod>` | Follow a pod's logs |
| `kubectl top pods` | Current pod CPU and memory (needs metrics-server) |
| Metrics, logs, traces | The three pillars: numbers, events, request paths |
| Black-box / white-box | Outside user view versus inside internals |
| Counter / gauge / histogram | Always up / up and down / bucketed for percentiles |
| Label | Key-value tag on a series; each combination is a new series |
| Scrape / `scrape_interval` | Prometheus fetching `/metrics`, typically every 15s |
| Exporter | Adapter that exposes a system's stats in Prometheus format |
| `node_exporter` :9100 | Host metrics (CPU, memory, disk, network) |
| `cAdvisor` :8080 | Per-container resource metrics |
| `blackbox_exporter` :9115 | Probes URLs, TCP, DNS, ICMP from outside |
| `up` | 1 when the last scrape of a target worked, else 0 |
| `rate(x[5m])` | Per-second average increase of a counter over 5 minutes |
| `histogram_quantile(0.95, ...)` | Computes p95 from histogram buckets |
| `predict_linear(x[6h], 3600)` | Projects a gauge forward, used for disk-full alerts |
| Alert rule `for:` | How long a condition must hold before firing |
| Alertmanager | Groups, deduplicates, routes and silences alerts |
| Loki / LogQL | Label-indexed log store and its query language |
| Grafana Alloy | Agent that collects logs, metrics and traces (replaces Promtail) |
| OpenTelemetry | Vendor-neutral standard for telemetry data |
| Golden signals | Latency, traffic, errors, saturation |
| RED / USE | Service view: rate, errors, duration; resource view: utilisation, saturation, errors |
| SLI / SLO / error budget | Measure, target, and allowed failure that guides release speed |
| `promtool check rules` | Validates alert rule files before deploy |

## Go deeper
- Securing DevOps: Security in the Cloud — logging pipeline layers, structured logs, what to collect, retention and alert-noise lessons.
- DevOps with Kubernetes — Prometheus pull model, kube-state-metrics, logging patterns (node agent and sidecar), EFK stack.
- Implementing Modern DevOps — black-box versus white-box monitoring, APM and alerting on Kubernetes.
- Effective DevOps — alert fatigue, on-call tooling and why launching with no monitoring fails.
- Effective DevOps with AWS — CloudWatch metrics, alarms and the insufficient-data pitfall.
- Continuous Delivery and DevOps Quickstart Guide — deploy markers on graphs and health endpoints.
- Linux troubleshooting guide for DevOps teams (Kyle Rankin) — load, I/O wait, sar, OOM killer, blameless postmortems.
- DevSecOps Mega Project series, Day 7 and Day 8 videos — Prometheus and Grafana on Kubernetes with Helm, Jenkins Slack notifications.
- Day 42 Kubernetes monitoring with Prometheus and Grafana video — exposing services, importing dashboards by ID, adding scrape jobs.
- AXEL DevOps runbook — a real small-VPS monitoring layout with a minimal alert set and Docker log rotation.
- Prometheus documentation — https://prometheus.io/docs/
- Grafana documentation — https://grafana.com/docs/
- Loki documentation — https://grafana.com/docs/loki/latest/
- OpenTelemetry documentation — https://opentelemetry.io/docs/
- Google SRE book — https://sre.google/sre-book/table-of-contents/
