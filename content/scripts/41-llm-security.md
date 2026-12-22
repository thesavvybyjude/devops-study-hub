---
module: llm-security
title: Can a document give orders to your chatbot?
length: 85
hook_style: self-interview question
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Can a document give orders to your chatbot? | THE QUESTION | A question mark draws on, very large | drawing | 4 |
| 2 | You think no. But your support bot reads customer files. | YOUR BOT | A file slides into a small AI box | drawing | 5 |
| 3 | Inside one file, a hidden note tells the bot to refund an order. | HIDDEN NOTE | A page opens and one line lights up teal inside the text | diagram: document with a highlighted line | 6 |
| 4 | The model cannot tell data from instructions. It reads one stream. | ONE STREAM | Two word-streams, instructions and data, merge into one line of tokens | diagram: two colored streams merging into one | 5 |
| 5 | So can you teach the model to ignore it? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 6 | So stop hoping, and start building controls. | BUILD CONTROLS | A shield draws around the small AI box, line art completing in a ring | drawing | 4 |
| 7 | Step one. A tool allow-list. Unknown tool, denied. | ALLOW-LIST | Code lines type in, the word Denied flashes | terminal: `python -c "from app.tools import dispatch; dispatch({'name':'delete_all','args':{}}, 'alice')"` ending in `Denied: unknown tool 'delete_all'` | 4 |
| 8 | Step two. Refunds are proposals. A human approves, outside the model. | HUMAN APPROVES | Proposal card slides to a human, key press, teal check | diagram: AI box, proposal queue, human | 5 |
| 9 | Step three. Retrieved text is fenced as data. | FENCE IT | Document text wraps in a thin box labelled data | checklist: random tag, escape brackets, reference only | 4 |
| 10 | Then plant a harmless canary in a test document. | CANARY TEST | A small bird icon drops into a document and lights up | drawing | 5 |
| 11 | The stub model obeys everything. Your gate still holds. | STILL HOLDS | An arrow from the AI box reaches toward the ledger, a gate slams, ledger stays zero | big number: 0 REFUNDS | 5 |
| 12 | The test runs in the terminal. Three passed. | THREE PASSED | Green dots fill a row one by one | terminal: `pytest -q` printing `3 passed` | 4 |
| 13 | Next, scan your own app with promptfoo. | SCAN YOUR OWN | Scanner beam sweeps over the app box, a report page prints | terminal: `npx promptfoo@latest redteam run -c redteam.yaml` | 4 |
| 14 | A model file? Safetensors only, pinned to one revision. | PIN THE MODEL | Pickle file struck through, safetensors file gets a lock | versus split: pickle file vs safetensors pinned | 5 |
| 15 | Secrets stay out of prompts. Logs are scrubbed. | NO SECRETS | A key icon stays behind a wall while a message passes through a redactor | terminal: `redact('mail bob@example.com')` printing `mail [EMAIL]` | 4 |
| 16 | Metrics watch for spikes in denied calls. | WATCH IT | A line chart climbs, a bell rings, teal pulse on the alert | diagram: counter, Prometheus, bell | 4 |
| 17 | A fooled model can still do no harm. | LIMIT THE DAMAGE | Four ticks draw on: allow-list, approval, validation, alerts | checklist: allow-list, approval, validation, alerts | 4 |
| 18 | Assume it gets fooled. Design so it does not matter. | DESIGN FOR IT | The AI box tips over, the gate stays standing, calm teal dot | drawing | 5 |

**Held question:** Can a document give orders to your chatbot?
**What the viewer keeps:**
1. The model cannot separate your orders from text it reads.
2. Decide in code which tools it may use, and who must approve.
3. Test it with harmless traps on every change.

**Who shares it:** Send this to someone building a support bot.
**Comment question:** What is the worst thing your bot could be told to do?

**Payoff line:** THE MODEL CAN BE FOOLED / the controls must not be
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Text inside a document can steer your chatbot. Limit what it can do, gate the risky actions, and test with canaries on your own app.
**On-screen terms:** prompt injection, indirect injection, allow-list, human approval, canary test, safetensors, promptfoo, redaction, Prometheus, OWASP LLM Top 10
