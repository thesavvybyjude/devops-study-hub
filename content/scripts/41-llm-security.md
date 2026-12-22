---
module: llm-security
title: Can a document give orders to your chatbot?
length: 90
hook_style: self-interview question
character: Ngozi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Can a document give orders to your chatbot? | THE QUESTION | Question mark draws on over a dot grid, a stick figure leans toward it | world scene | 4 |
| 2 | Ngozi thinks no. Her support bot reads customer files. | NGOZI'S BOT | Figure at a desk, a robot beside her, a file slides into the robot | world scene | 5 |
| 3 | Inside one file, a hidden note tells the bot to refund an order. | HIDDEN NOTE | A page opens and one line glows emerald inside the text | diagram: document with a highlighted line | 5 |
| 4 | The model cannot tell data from instructions. It reads one stream. | ONE STREAM | Two word-streams, instructions and data, merge into one line of tokens | diagram: two colored streams merging into one | 5 |
| 5 | So can you teach the model to ignore it? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 6 | So she stops hoping, and starts building controls. | BUILD CONTROLS | A shield draws around the robot, line art completing in a ring | world scene | 4 |
| 7 | Step one. A tool allow-list. Unknown tool, denied. | ALLOW-LIST | Code lines type in, the word Denied flashes | terminal: `python -c "from app.tools import dispatch; dispatch({'name':'delete_all','args':{}}, 'alice')"` ending in `Denied: unknown tool 'delete_all'` | 6 |
| 8 | Step two. Refunds are proposals. A human approves, outside the model. | HUMAN APPROVES | Proposal card slides to a human, key press, emerald check | diagram: robot, proposal queue, human | 6 |
| 9 | Step three. Retrieved text is fenced as data. | FENCE IT | Document text wraps in a thin box labelled data | checklist: random tag, escape brackets, reference only | 5 |
| 10 | Then she plants a harmless canary in a test document. | CANARY TEST | A small bird icon drops into a document and glows | world scene | 4 |
| 11 | The stub model obeys everything. Her gate still holds. | STILL HOLDS | Robot reaches toward the ledger, a gate slams, ledger stays zero | big number: 0 REFUNDS | 5 |
| 12 | The test runs in the terminal. Three passed. | THREE PASSED | Green dots fill a row one by one | terminal: `pytest -q` printing `3 passed` | 5 |
| 13 | Next she scans her own app with promptfoo. | SCAN YOUR OWN | Scanner beam sweeps over the app box, a report page prints | terminal: `npx promptfoo@latest redteam run -c redteam.yaml` | 5 |
| 14 | A model file? Safetensors only, pinned to one revision. | PIN THE MODEL | Pickle file struck through, safetensors file gets a lock | versus split: pickle file vs safetensors pinned | 6 |
| 15 | Secrets stay out of prompts. Logs are scrubbed. | NO SECRETS | A key icon stays behind a wall while a message passes through a redactor | terminal: `redact('mail bob@example.com')` printing `mail [EMAIL]` | 5 |
| 16 | Metrics watch for spikes in denied calls. | WATCH IT | A line chart climbs, a bell rings, emerald pulse on the alert | diagram: counter, Prometheus, bell | 5 |
| 17 | A fooled model can still do no harm. | LIMIT THE DAMAGE | Four ticks draw on: allow-list, approval, validation, alerts | checklist: allow-list, approval, validation, alerts | 5 |
| 18 | Assume it gets fooled. Design so it does not matter. | DESIGN FOR IT | Robot stumbles, the gate stays standing, calm emerald dot | world scene | 4 |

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
**Motion notes:**
- Beat 1 opens on the question alone, with a single tick sound as the question mark finishes drawing.
- Beat 4 is the first punch: the two streams snap into one line with a hit sound.
- Act break at beat 6: the world turns from worry to calm emerald as the shield draws on.
- Beat 11 is the biggest impact: the gate slams and the REFUNDS counter holds at zero.
- Beat 17 ticks pop in time with the voiceover, and beat 18 ends on silence before the payoff card.
