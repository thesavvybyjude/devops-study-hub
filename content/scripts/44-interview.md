---
module: interview
title: Running is not ready
length: 92
hook_style: quiz / edge case
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Quiz time. A pod is Running, but users get a five-oh-three. You have ten seconds. | QUIZ | A big 503 on a whiteboard, and a ten-second ring counting down | drawing | 7 |
| 2 | You have ten seconds too. What do you check first? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 3 | You say, restart it. The room goes quiet. | WRONG ANSWER | The words "restart it" appear and get struck through | drawing | 4 |
| 4 | Running is not ready. So follow the request path. | RUNNING ≠ READY | Pod icon flips from green to hollow; a line draws from user toward the cluster | diagram: pod Running, 0/1 READY | 5 |
| 5 | Ingress. Service. Endpoints. Pod. | REQUEST PATH | A token travels the four boxes, each lighting up in order | diagram: Ingress, Service, Endpoints, Pod | 3 |
| 6 | The endpoints list is empty. So check the readiness probe and the selector. | EMPTY ENDPOINTS | Command types in, output shows no addresses, selector box pulses teal | terminal in frame: `kubectl get endpointslices -n demo -l kubernetes.io/service-name=api` | 6 |
| 7 | That is a method, not a guess. Scope, evidence, divide, test, fix, verify. | THE LADDER | Six checklist rows tick off one by one | checklist | 6 |
| 8 | Next, the design round. Fifty thousand users a day. | DESIGN ROUND | One small box, and a crowd of dots filling the board around it | drawing | 5 |
| 9 | Divide by eighty-six thousand four hundred. Under one request a second. | 50,000 ÷ 86,400 | Numbers count down into a big 0.6 req/s | big number | 5 |
| 10 | So start with one box, Compose, Caddy and backups. Restraint beats twelve services. | ONE BOX | Split screen: twelve tangled boxes on the left fade out, one calm box on the right lights up | versus split | 6 |
| 11 | Then the behavioural round. Situation, task, action, result. | STAR | Four letters S, T, A, R draw on and link with arrows | checklist | 4 |
| 12 | Action takes sixty percent. Say I, and add a number. | ACTION 60% | A bar fills to 60 percent in teal; the word "I" pops, then "40 → 6 min" | big number | 5 |
| 13 | No job history? A repo is your experience. Compose up, CI scan, runbook, postmortem. | REPO = PROOF | Terminal runs, four pills (CI, SCAN, RUNBOOK, POSTMORTEM) stack beside it | terminal in frame: `docker compose up -d` | 7 |
| 14 | Before it goes public, scan the history for secrets. | SCAN HISTORY | A shield sweeps down a git log; a green line appears | terminal in frame: `docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:latest detect --source /repo` | 5 |
| 15 | Drill daily, mixed topics, at one, three, seven and twenty-one days. | SPACED DRILL | Four dots on a timeline light at 1, 3, 7 and 21; cards shuffle above | big number: 1 · 3 · 7 · 21 | 5 |
| 16 | Do not know something? Say what you know, mark the boundary, say how you would learn. | HONEST GAPS | Three labels in order: KNOW, BOUNDARY, LEARN | drawing | 7 |
| 17 | Same knowledge. Better shape. You get the offer. | OFFER | The 503 from the start turns into a tick | drawing | 4 |

**Held question:** What should you have said?
**What the viewer keeps:**
1. Follow the request: Ingress, Service, Endpoints, Pod.
2. Do the arithmetic before you draw boxes.
3. In stories, say I, spend most time on what you did, and give a number.

**Who shares it:** Send this to someone with an interview this week.
**Comment question:** What would you have said in those ten seconds?

**Payoff line:** SAME KNOWLEDGE / the shape of the answer is what gets the offer
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** A pod can be Running and still serve a 503. Interviews reward the method, not the guess. Claim, example, trade-off, every time.
**On-screen terms:** 503, Running vs Ready, Ingress, Service, EndpointSlices, readiness probe, selector, requests per second, Docker Compose, Caddy, STAR, gitleaks, spaced repetition
