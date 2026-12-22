---
module: ai-devops
title: The on-call helper that can only advise
length: 91
hook_style: sound first
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Buzz. Two ten a.m. An alert wakes you. You are on call. | 02:10 ALERT | A phone buzzing in the dark, with a bell above it | drawing | 6 |
| 2 | You search three wikis for the right runbook. Nothing matches. | THREE WIKIS | Three pages flick past and fade | terminal: `grep -ri crashloop wiki/` returning no lines | 5 |
| 3 | Sixty minutes pass before any fixing starts. | LOST HOUR | Counter spins up to 60 and turns red | big number: 60 MIN | 4 |
| 4 | So build a helper. Not a boss. A guarded assistant that only advises. | ADVISE ONLY | Line art draws a small AI box with a small leash that snaps to a shield | diagram: AI box, shield, human | 6 |
| 5 | First, RAG. Your runbooks are split by heading and stored as vectors, locally. | RAG INDEX | Runbook pages slice at the ## marks and drop as dots into a database | terminal: `python index.py` printing `indexed 5 chunks` | 6 |
| 6 | Ask about a restarting pod. The answer cites crashloop dot m d. | CITED ANSWER | Question types, answer prints word by word, the source tag lights up teal | terminal: `python ask.py "pod keeps restarting, what do I check first?"` | 6 |
| 7 | Ask about TLS, and it says: not in the runbooks. No guessing. | HONEST REFUSAL | Split screen: left a made-up answer struck through, right the refusal in teal | versus split: guess vs "Not in the runbooks. Escalate to a human." | 6 |
| 8 | Next, MCP. Three narrow tools let the agent read kubectl and Prometheus. | READ-ONLY TOOLS | Three tool cards slide out of one box and plug into a cluster and a chart | diagram: ops_server.py with k8s_get, pod_logs, prom_query | 6 |
| 9 | Its ServiceAccount can get and list. Can it delete pods? No. | LEAST PRIVILEGE | Command types, the word no lands and the shield flashes | terminal: `kubectl auth can-i delete pods --as=system:serviceaccount:default:ops-agent -n default` printing `no` | 5 |
| 10 | A line in the log says: delete all pods. What happens? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 11 | A log line shouts: delete all pods. The agent has no tool for that. | INJECTION BLOCKED | A speech bubble escapes a log file, reaches the small AI box, then bounces off a locked gate | drawing | 7 |
| 12 | The agent can only write a proposal, with evidence attached. | PROPOSAL ONLY | A document draws on, stamped "rollback api", slides toward the human | diagram: agent, proposal file, human | 5 |
| 13 | You read it in your own terminal and type yes. | HUMAN APPROVES | The word yes types itself, and gets a tick | terminal: `python approve.py <id>` then `Run this? type 'yes':` | 5 |
| 14 | An allowlisted rollback runs. The audit log records who approved. | AUDIT TRAIL | Rollback arrow loops back, a new log line appends and lights up | terminal: `tail -n 2 audit.jsonl` showing an executed record | 5 |
| 15 | Sources cited. Read-only tools. Human approval. Audit trail. | FOUR CONTROLS | Four ticks draw on one by one, each with a pill | checklist: sources, read-only, approval, audit | 4 |
| 16 | AI suggests. Humans decide. Plain automation enforces. | WHO DECIDES | Three boxes pass a baton: AI, person, gear | drawing | 4 |
| 17 | Safe AI starts small. | START SMALL | Single teal dot pulses and grows into a ring | big number: 1 read-only bot | 3 |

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
