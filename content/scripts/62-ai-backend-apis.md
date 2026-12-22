---
module: ai-backend-apis
title: One user, one night, one very big bill
length: 74
hook_style: true-to-life scare
character: Zainab
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Zainab wakes up to a message from her bank. | A MESSAGE | A phone glows in the dark | world scene | 4 |
| 2 | Her little AI app spent four hundred dollars overnight. | 400 DOLLARS | The number burns on screen | big number: $400 | 4 |
| 3 | It had eleven users. | 11 USERS | Eleven small figures sleep | big number: 11 | 3 |
| 4 | One of them was not a person. It was a script in a loop. | NOT A PERSON | One figure is a machine, pressing one key | world scene | 6 |
| 5 | What would have stopped it? Five small walls. Count them. | 5 WALLS | Five outlines draw on | diagram: five walls | 5 |
| 6 | Wall one. Know who is asking. No key, no answer. | 1. WHO? | A door asks for a badge | terminal: 401 Unauthorized | 5 |
| 7 | Wall two. A limit per minute. Too fast? Wait. | 2. HOW FAST? | A bucket fills with tokens and empties | terminal: 429, Retry-After: 20 | 4 |
| 8 | Wall three. A limit per month. At eighty percent, warn. At one hundred, stop. | 3. HOW MUCH? | A gauge with a red end | diagram: budget 80%, 100% | 6 |
| 9 | Wall four. The same question twice? Use the old answer. | 4. AGAIN? | A drawer hands back an answer | diagram: cache | 5 |
| 10 | Careful. "When is tuition due" and "when is tuition refunded" look almost the same. A loose cache gives the wrong answer. | CAREFUL | Two similar cards; one cross | versus split: due vs refunded | 9 |
| 11 | Wall five. A cap on every answer. No limit means an essay you pay for. | 5. HOW LONG? | Scissors cut a scroll | terminal: max_tokens=400 | 7 |
| 12 | And when the provider fails, wait a little longer each time. Do not hammer. | WAIT LONGER | Knocks slow down: 1, 2, 4 | diagram: backoff | 6 |
| 13 | That night, the script comes back. | IT COMES BACK | The machine presses the key again | world scene | 3 |
| 14 | Too many requests. Too many requests. Too many requests. | 429, 429, 429 | The same stamp, again and again | big number: 429 | 4 |
| 15 | Cost of the night: eleven cents. | 11 CENTS | Zainab sleeps | big number: $0.11 | 3 |

**Held question:** What stops it next time?
**What the viewer keeps:**
1. Five walls: identity, rate limit, budget, cache, answer length.
2. A cache must include the user and must not match loosely similar questions.
3. Retry with growing waits, and only for temporary errors.

**Who shares it:** Send this to someone about to launch an AI app.
**Comment question:** Which of the five is missing in yours?

**Payoff line:** LIMITS BEFORE LAUNCH / Who, how fast, how much, again, how long.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Eleven users, one night, four hundred dollars. Five small walls to build before you share the link.
**Lessons that teach the rest:** Shapes of AI endpoints: sync, streaming and asynchronous jobs, API and schema design for LLM endpoints, Streaming with server-sent events, Long-running work: queues, workers, idempotency and webhooks, Reliability: timeouts, retries, circuit breakers and fallbacks, Rate limiting, quotas and cost control, Caching: prompt caching, exact caches and semantic caches, Authentication, authorisation, multi-tenancy and the OWASP API Top 10, Observability and operating the service, REST in practice: resources, methods, status codes and safe retries and more
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 5 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
