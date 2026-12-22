---
module: ai-devops
title: The on-call helper that can only advise
length: 88
hook_style: sound first
character: Halima
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Buzz. Two ten a.m. An alert wakes Halima, the on-call engineer. | 02:10 ALERT | Phone buzz sound hits first, then a stick figure sits up in bed and an emerald bell pulses on the dot grid | world scene | 5 |
| 2 | She searches three wikis for the right runbook. Nothing matches. | THREE WIKIS | Figure types at a laptop, three doc icons flick past and fade | terminal: `grep -ri crashloop wiki/` returning no lines | 6 |
| 3 | Sixty minutes pass before any fixing starts. | LOST HOUR | Counter spins up to 60 and turns red | big number: 60 MIN | 4 |
| 4 | So she builds a helper. Not a boss. A guarded assistant that only advises. | ADVISE ONLY | Line art draws a robot with a small leash that snaps to a shield | diagram: robot, shield, human | 6 |
| 5 | First, RAG. Her runbooks are split by heading and stored as vectors, locally. | RAG INDEX | Runbook pages slice at the ## marks and drop as dots into a database | terminal: `python index.py` printing `indexed 5 chunks` | 5 |
| 6 | She asks about a restarting pod. The answer cites crashloop dot m d. | CITED ANSWER | Question types, answer prints word by word, the source tag glows emerald | terminal: `python ask.py "pod keeps restarting, what do I check first?"` | 6 |
| 7 | Ask about TLS, and it says: not in the runbooks. No guessing. | HONEST REFUSAL | Split screen: left a made-up answer struck through, right the refusal in emerald | versus split: guess vs "Not in the runbooks. Escalate to a human." | 5 |
| 8 | Next, MCP. Three narrow tools let the agent read kubectl and Prometheus. | READ-ONLY TOOLS | Three tool cards slide out of one box and plug into a cluster and a chart | diagram: ops_server.py with k8s_get, pod_logs, prom_query | 6 |
| 9 | Its ServiceAccount can get and list. Can it delete pods? No. | LEAST PRIVILEGE | Command types, the word no lands and the shield flashes | terminal: `kubectl auth can-i delete pods --as=system:serviceaccount:default:ops-agent -n default` printing `no` | 5 |
| 10 | A line in the log says: delete all pods. What happens? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 11 | A log line shouts: delete all pods. The agent has no tool for that. | INJECTION BLOCKED | A speech bubble escapes a log file, reaches the robot, then bounces off a locked gate | world scene | 6 |
| 12 | The agent can only write a proposal, with evidence attached. | PROPOSAL ONLY | A document draws on, stamped "rollback api", slides toward the human | diagram: agent, proposal file, human | 5 |
| 13 | Halima reads it in her own terminal and types yes. | HUMAN APPROVES | Figure leans in, key presses, an emerald check appears | terminal: `python approve.py <id>` then `Run this? type 'yes':` | 5 |
| 14 | An allowlisted rollback runs. The audit log records who approved. | AUDIT TRAIL | Rollback arrow loops back, a new log line appends and glows | terminal: `tail -n 2 audit.jsonl` showing an executed record | 5 |
| 15 | Sources cited. Read-only tools. Human approval. Audit trail. | FOUR CONTROLS | Four ticks draw on one by one, each with a pill | checklist: sources, read-only, approval, audit | 5 |
| 16 | AI suggests. Humans decide. Plain automation enforces. | WHO DECIDES | Three stick figures hand a baton: robot, human, gear | world scene | 4 |
| 17 | Safe AI starts small. | START SMALL | Single emerald dot pulses and grows into a ring | big number: 1 read-only bot | 3 |

**Held question:** How much power do you give the helper?
**What the viewer keeps:**
1. Give the assistant your runbooks, and make it name its source.
2. Its tools can read; they cannot change anything.
3. A person approves, and a log remembers who.

**Who shares it:** Send this to someone who wants AI on call.
**Comment question:** What would you let it do without asking?

**Payoff line:** AI SUGGESTS. HUMANS DECIDE. / The allowlist, not the model, is the control.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** 2:10 a.m. and the alert already came with the runbook, the metrics and a proposed fix. The agent advises, a human approves, the allowlist enforces.
**On-screen terms:** AIOps, RAG, runbook, vector store, embedding, MCP, ServiceAccount, read-only, prompt injection, allowlist, audit log, human in the loop
**Motion notes:**
- Beat 1 opens on sound only: the phone buzz lands a half second before any picture appears.
- Beat 3 is the first punch: the 60 MIN counter snaps to red with a hit sound.
- Act break at beat 4: the world turns from red panic to calm emerald as the helper is drawn.
- Beat 11 is the biggest impact: the injected speech bubble bounces off the gate with a single thud.
- Beat 15 ticks pop in time with the voiceover, and beat 17 ends on silence before the payoff card.
