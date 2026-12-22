---
module: observability
title: Your site was down for an hour. Nobody told you.
length: 101
hook_style: caught mistake (struck-through wrong thing)
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | The site was down for an hour. A customer on Twitter was the first to know. | A TWEET | A phone shows one angry post; behind it, a site icon has been grey for a long time | drawing | 7 |
| 2 | Nobody on your team saw it, and there was nothing to look back at. | 1 HOUR SILENT | A big counter ticks up to 60 minutes while a tiny server icon turns grey. | big number: 60 MIN | 7 |
| 3 | You need to see inside your system before users do. | SEE INSIDE | A server box opens into three lanes | drawing | 5 |
| 4 | Three signals. Metrics are numbers over time. Logs are exact events. Traces follow one request. | 3 PILLARS | Three pill cards slide in: chart, document, branching line. Each lights up as named. | checklist | 7 |
| 5 | Prometheus pulls your app's metrics page every fifteen seconds, so a dead target shows up at once. | PULL, NOT PUSH | An arrow from Prometheus to the app pulses every second. Badge "15s" appears. | diagram: Prometheus scrapes app /metrics | 8 |
| 6 | The config is short. Scrape interval, fifteen seconds. | SCRAPE CONFIG | Terminal card draws on, the line types out and the cursor blinks on 15s. | terminal: prometheus.yml with scrape_interval: 15s | 4 |
| 7 | A single query turns raw counts into an error ratio you can graph and alert on. | ONE QUERY | Query types out. A graph line spikes in a thin device frame. | terminal: sum(rate(app_requests_total{status="500"}[5m])) / sum(rate(app_requests_total[5m])) | 7 |
| 8 | Prometheus stores. Grafana only draws. | STORE VS DRAW | Split screen: left database drum labelled Prometheus, right chart window labelled Grafana. | versus split | 3 |
| 9 | You can watch only four things. Which four? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 10 | Watch four things: latency, traffic, errors, saturation. | GOLDEN SIGNALS | Four pill checks tick on one by one beside a dashboard silhouette. | checklist | 4 |
| 11 | Logs land in Loki through the Alloy agent. One search finds the exact error line. | FIND THE LINE | LogQL line types out and one red log line highlights in teal. | terminal: {container="app"} \|= "error" | 7 |
| 12 | Uptime Kuma checks from outside, like a real user, so DNS and proxy failures cannot hide. | OUTSIDE VIEW | A knock on a door from outside; the light above it turns red | drawing | 7 |
| 13 | An alert rule waits two minutes before it fires. No flapping, no false alarms. | FOR: 2M | A clock ring fills while a spike shrinks away, then a steady problem trips the bell. | terminal: for: 2m in alert_rules.yml | 7 |
| 14 | Alertmanager groups related alerts and posts one message to chat. | ONE MESSAGE | Three alert dots merge into one bubble that flies to a phone frame. | diagram: Alertmanager to team chat | 5 |
| 15 | You see it within a minute. The graph shows the problem began at the fourteen-oh-two deploy. | 1 MINUTE | A deploy line cuts through the graph exactly where the spike starts | UI: Grafana graph with deploy marker | 7 |
| 16 | Roll back. The line drops, and the alert resolves on its own. | ROLLBACK | Graph line falls back to flat, teal check pops over the bell. | UI: Grafana graph recovering | 6 |
| 17 | From one hour to one minute. | 60 MIN TO 1 | Big numbers swap: 60 shrinks into 1. | big number: 60 to 1 | 3 |

**Held question:** How do you know before your users do?
**What the viewer keeps:**
1. Metrics are numbers, logs are events, traces follow one request.
2. Watch four signals: delay, traffic, errors, how full it is.
3. Alert only when a person must act now.

**Who shares it:** Send this to someone who learns about outages from customers.
**Comment question:** Who tells you first when your site is down?

**Payoff line:** SEE IT FIRST / alerts that mean act now, not noise
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Your users found the outage before you did. Metrics, logs and one good alert fix that. Full module is free.
**On-screen terms:** Prometheus, Grafana, Loki, Alloy, Uptime Kuma, Alertmanager, scrape_interval, /metrics, PromQL, LogQL, for: 2m, metrics, logs, traces, golden signals, deploy marker
