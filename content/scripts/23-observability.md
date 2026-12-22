---
module: observability
title: Ngozi's site was down for an hour. Nobody told her.
length: 94
hook_style: caught mistake (struck-through wrong thing)
character: Ngozi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | The site was down for an hour. A customer on Twitter was the first to know. | A TWEET | A phone shows one angry post; behind it, a site icon has been grey for a long time | world scene | 7 |
| 2 | Nobody on Ngozi's team saw it, and there was nothing to look back at. | 1 HOUR SILENT | A big counter ticks up to 60 minutes while a tiny server icon turns grey. | big number: 60 MIN | 6 |
| 3 | She needs to see inside her system before users do. | SEE INSIDE | Ngozi puts on a glowing emerald visor. The server icon opens into three glowing lanes. | world scene | 4 |
| 4 | Three signals. Metrics are numbers over time. Logs are exact events. Traces follow one request. | 3 PILLARS | Three pill cards slide in: chart, document, branching line. Each lights up as named. | checklist | 7 |
| 5 | Prometheus pulls her app's metrics page every fifteen seconds, so a dead target shows up at once. | PULL, NOT PUSH | An arrow from Prometheus to the app pulses every second. Badge "15s" appears. | diagram: Prometheus scrapes app /metrics | 6 |
| 6 | The config is short. Scrape interval, fifteen seconds. | SCRAPE CONFIG | Terminal punch-in, the line types out and the cursor blinks on 15s. | terminal: prometheus.yml with scrape_interval: 15s | 4 |
| 7 | A single query turns raw counts into an error ratio she can graph and alert on. | ONE QUERY | Query types out. A graph line spikes in a thin glowing device frame. | terminal: sum(rate(app_requests_total{status="500"}[5m])) / sum(rate(app_requests_total[5m])) | 7 |
| 8 | Prometheus stores. Grafana only draws. | STORE VS DRAW | Split screen: left database drum labelled Prometheus, right chart window labelled Grafana. | versus split | 4 |
| 9 | You can watch only four things. Which four? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 10 | She watches four things: latency, traffic, errors, saturation. | GOLDEN SIGNALS | Four pill checks tick on one by one beside a dashboard silhouette. | checklist | 5 |
| 11 | Logs land in Loki through the Alloy agent. One search finds the exact error line. | FIND THE LINE | LogQL line types out and one red log line highlights in emerald. | terminal: {container="app"} \|= "error" | 6 |
| 12 | Uptime Kuma checks from outside, like a real user, so DNS and proxy failures cannot hide. | OUTSIDE VIEW | A stick figure outside a building knocks on a door. Door light turns red. | world scene | 6 |
| 13 | An alert rule waits two minutes before it fires. No flapping, no false alarms. | FOR: 2M | A clock ring fills while a spike shrinks away, then a steady problem trips the bell. | terminal: for: 2m in alert_rules.yml | 6 |
| 14 | Alertmanager groups related alerts and posts one message to chat. | ONE MESSAGE | Three alert dots merge into one bubble that flies to a phone frame. | diagram: Alertmanager to team chat | 5 |
| 15 | Ngozi sees it within a minute. The graph shows the problem began at the fourteen-oh-two deploy. | 1 MINUTE | Her phone buzzes. A deploy marker line cuts through the graph exactly where the spike starts. | UI: Grafana graph with deploy marker | 6 |
| 16 | She rolls back. The line drops, and the alert resolves on its own. | ROLLBACK | Graph line falls back to flat, emerald check pops over the bell. | UI: Grafana graph recovering | 5 |
| 17 | From one hour to one minute. | 60 MIN TO 1 | Big numbers swap: 60 shrinks into 1, with an emerald glow. | big number: 60 to 1 | 4 |

**Held question:** How do you know before your users do?
**What the viewer keeps:**
1. Metrics are numbers, logs are events, traces follow one request.
2. Watch four signals: delay, traffic, errors, how full it is.
3. Alert only when a person must act now.

**Who shares it:** Send this to someone who learns about outages from customers.
**Comment question:** Who tells you first when your site is down?

**Payoff line:** SEE IT FIRST / alerts that mean act now, not noise
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Her users found the outage before she did. Metrics, logs and one good alert fix that. Full module is free.
**On-screen terms:** Prometheus, Grafana, Loki, Alloy, Uptime Kuma, Alertmanager, scrape_interval, /metrics, PromQL, LogQL, for: 2m, metrics, logs, traces, golden signals, deploy marker
**Motion notes:**
- Beat 1 is the hook: the post slides in with a normal phone sound, then the clock behind it is seen to read 60 minutes.
- Act break between beat 4 and 5: the world fades from character scenes into diagrams and terminals.
- Beat 7 is the longest terminal shot: type the query word by word with captions in sync, then the graph spike draws on.
- Beat 13 punches in on the clock ring: the spike shrinks away and only the steady problem trips the bell.
- Beat 17 is the payoff: the number 60 collapses into 1 with a single emerald pulse, then cut to the payoff card.
