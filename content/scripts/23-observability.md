---
module: observability
title: Ngozi's site was down for an hour. Nobody told her.
length: 85
hook_style: caught mistake (struck-through wrong thing)
character: Ngozi
---

**Topic tag:** DEVOPS 19 / OBSERVABILITY

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Ngozi's plan for finding outages: wait for a customer to tweet. That is the mistake. | THE OLD PLAN | White stick figure Ngozi sits at a desk. Text "wait for a customer tweet" draws on, then a green strike-through slashes it out. | world scene | 5 |
| 2 | Her site was down for an hour. Nobody on her team knew, and she had no history to check. | 1 HOUR SILENT | A big counter ticks up to 60 minutes while a tiny server icon turns grey. | big number: 60 MIN | 5 |
| 3 | She needs to see inside her system before users do. | SEE INSIDE | Ngozi puts on a glowing emerald visor. The server icon opens into three glowing lanes. | world scene | 4 |
| 4 | Three signals. Metrics are numbers over time. Logs are exact events. Traces follow one request. | 3 PILLARS | Three pill cards slide in: chart, document, branching line. Each lights up as named. | checklist | 7 |
| 5 | Prometheus pulls her app's metrics page every fifteen seconds, so a dead target shows up at once. | PULL, NOT PUSH | An arrow from Prometheus to the app pulses every second. Badge "15s" appears. | diagram: Prometheus scrapes app /metrics | 6 |
| 6 | The config is short. Scrape interval, fifteen seconds. | SCRAPE CONFIG | Terminal punch-in, the line types out and the cursor blinks on 15s. | terminal: prometheus.yml with scrape_interval: 15s | 4 |
| 7 | A single query turns raw counts into an error ratio she can graph and alert on. | ONE QUERY | Query types out. A graph line spikes in a thin glowing device frame. | terminal: sum(rate(app_requests_total{status="500"}[5m])) / sum(rate(app_requests_total[5m])) | 7 |
| 8 | Prometheus stores. Grafana only draws. | STORE VS DRAW | Split screen: left database drum labelled Prometheus, right chart window labelled Grafana. | versus split | 4 |
| 9 | She watches four things: latency, traffic, errors, saturation. | GOLDEN SIGNALS | Four pill checks tick on one by one beside a dashboard silhouette. | checklist | 5 |
| 10 | Logs land in Loki through the Alloy agent. One search finds the exact error line. | FIND THE LINE | LogQL line types out and one red log line highlights in emerald. | terminal: {container="app"} \|= "error" | 6 |
| 11 | Uptime Kuma checks from outside, like a real user, so DNS and proxy failures cannot hide. | OUTSIDE VIEW | A stick figure outside a building knocks on a door. Door light turns red. | world scene | 6 |
| 12 | An alert rule waits two minutes before it fires. No flapping, no false alarms. | FOR: 2M | A clock ring fills while a spike shrinks away, then a steady problem trips the bell. | terminal: for: 2m in alert_rules.yml | 6 |
| 13 | Alertmanager groups related alerts and posts one message to chat. | ONE MESSAGE | Three alert dots merge into one bubble that flies to a phone frame. | diagram: Alertmanager to team chat | 5 |
| 14 | Ngozi sees it within a minute. The graph shows the problem began at the fourteen-oh-two deploy. | 1 MINUTE | Her phone buzzes. A deploy marker line cuts through the graph exactly where the spike starts. | UI: Grafana graph with deploy marker | 6 |
| 15 | She rolls back. The line drops, and the alert resolves on its own. | ROLLBACK | Graph line falls back to flat, emerald check pops over the bell. | UI: Grafana graph recovering | 5 |
| 16 | From one hour to one minute. | 60 MIN TO 1 | Big numbers swap: 60 shrinks into 1, with an emerald glow. | big number: 60 to 1 | 4 |

**Payoff line:** SEE IT FIRST / alerts that mean act now, not noise
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Her users found the outage before she did. Metrics, logs and one good alert fix that. Full module is free.
**On-screen terms:** Prometheus, Grafana, Loki, Alloy, Uptime Kuma, Alertmanager, scrape_interval, /metrics, PromQL, LogQL, for: 2m, metrics, logs, traces, golden signals, deploy marker
**Motion notes:**
- Beat 1 punches in with the struck-through "wait for a customer tweet": the slash lands on the word "mistake".
- Act break between beat 4 and 5: the world fades from character scenes into diagrams and terminals.
- Beat 7 is the longest terminal shot: type the query word by word with captions in sync, then the graph spike draws on.
- Beat 12 punches in on the clock ring: the spike shrinks away and only the steady problem trips the bell.
- Beat 16 is the payoff: the number 60 collapses into 1 with a single emerald pulse, then cut to the payoff card.
