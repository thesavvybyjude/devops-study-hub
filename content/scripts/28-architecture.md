---
module: architecture
title: Four things that stop a small shop crashing all at once
length: 85
hook_style: list ("4 things...")
character: Emeka
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Emeka's shop is one big app. One bad payment line, and the whole shop goes down. | ONE BIG APP | Stick figure Emeka at a desk, one big white box behind him; a single line inside the box flickers, then the whole box goes dark | world scene | 6 |
| 2 | Four things fix that. | 4 THINGS | A huge emerald numeral 4 slams in, then splits into four small dots along the bottom | big number | 2 |
| 3 | One: split by business job. Catalogue, orders, payments. | 1 SPLIT | The big box breaks into three small boxes with icons; line art draws on between them | diagram | 4 |
| 4 | Each service owns its data and its own releases. No shared database. | OWN DATA | Left: two boxes tied to one database with a struck-through emerald line. Right: each box with its own database | versus split | 4 |
| 5 | Two: run them together with Compose. | 2 COMPOSE | Three small boxes slide onto a shared line labelled appnet | world scene | 3 |
| 6 | Services find each other by name. The API is just http://api:5000. | FIND BY NAME | Terminal punch-in inside a thin glowing frame, the line DB_HOST: db highlights in emerald | terminal: compose.yaml, line `DB_HOST: db` | 5 |
| 7 | One command builds and starts everything. | ONE COMMAND | Typed command with a progress bar filling, then three green ticks | terminal: `docker compose up --build -d` then `docker compose ps` | 3 |
| 8 | Three: one front door. Caddy takes port 443 and sends slash api to the API. | 3 FRONT DOOR | Stick figure walks to a glowing door labelled 443; the door splits the path into two arrows | diagram: browser, Caddy, web, api | 6 |
| 9 | Backends publish no ports, so strangers cannot reach them directly. | NO PUBLIC PORTS | Checklist ticks in one by one: caddy 80 and 443, api none, db none; a stray arrow bounces off the api box | checklist | 4 |
| 10 | In Kubernetes, a Service keeps a stable name while pods change. Ingress routes by host and path. | SERVICE + INGRESS | Pods blink out and return with new numbers while the Service box stays fixed; an Ingress arrow fans out to two Services | diagram: Ingress, Service, pods | 7 |
| 11 | Roll out safely. Send twenty percent of traffic to version two. | 80 / 20 SPLIT | Big numerals 80 and 20 sit on two arrows from a gateway box | big number | 4 |
| 12 | Errors rise? Scale the canary to zero. Instant rollback. | ROLLBACK | Terminal punch-in, replicas count drops to 0 and the canary pod fades out | terminal: `kubectl scale deploy orders-canary --replicas=0` | 4 |
| 13 | Four: watch everything. | 4 WATCH | Stick figure puts on a thin emerald frame like glasses; a dashboard grid draws on behind | world scene | 2 |
| 14 | Uptime Kuma asks, is it up? Prometheus shows why it is slow. | UP VS WHY | Split screen: left a green UP badge, right a rising latency chart | versus split | 5 |
| 15 | k6 sends a crowd of virtual users to find the limit. | LOAD TEST | Terminal punch-in with a stream of small dots flowing into a box | terminal: `docker run --rm -i --network host grafana/k6 run - < loadtest.js` | 4 |
| 16 | He switches the API off. What do you think falls over? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 17 | Now Emeka stops the API on purpose. | STOP ONE | Emeka presses a key; the api box dims | terminal: `docker compose stop api` | 3 |
| 18 | The edge answers 502. Kuma turns red. Everything else still works. | ONLY ONE DOWN | The api box is red, the web and database boxes stay emerald, a red 502 pill pops above the door | terminal: `curl -i localhost:8080/api/health` shows 502, plus Kuma tile | 5 |
| 19 | One command, and it comes back. | BACK UP | Terminal types the command, the api box relights, status goes green | terminal: `docker compose start api` | 3 |
| 20 | Small services, one safe door, and eyes on everything. | PAYOFF | Four dots from the start reconnect into one glowing ring around the shop | big number | 4 |

**Held question:** What still works when one part dies?
**What the viewer keeps:**
1. Split by business job, and give each service its own data.
2. One front door; everything behind it stays private.
3. Break it on purpose, so you know what survives.

**Who shares it:** Send this to someone whose whole app is one big box.
**Comment question:** What happens in your system if one part stops?

**Payoff line:** SMALL SERVICES / one safe front door, eyes on everything
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Split by business job, run with Compose, put one front door in front, then watch it. Four things that stop one bug from taking the whole shop down.
**On-screen terms:** microservices, monolith, bounded context, Docker Compose, service name DNS, Caddy, reverse proxy, port 443, Service, Ingress, canary, weight, Uptime Kuma, Prometheus, k6, 502
**Motion notes:**
- Beat 2 is the first impact moment: the numeral 4 slams in with a short bass hit and the dot grid ripples once.
- Act breaks land at beats 5, 8 and 13, each with a one-word numeral slam (2, 3, 4) so the list structure stays clear.
- Beats 6, 12 and 17 punch in on a single terminal line, with the real command typed word by word in sync with the captions.
- Beat 18 is the emotional turn: only the api box goes red while everything else stays emerald, held for one full second.
- Use the emerald accent (#00a86b) only for the thing that is working or being taught; failures are white outline with a red flicker.
