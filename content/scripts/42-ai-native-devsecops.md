---
module: ai-native-devsecops
title: Can the model decide?
length: 82
hook_style: quiz / edge case
character: Chidi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Quick quiz. The AI says a critical finding is noise. Do you skip it? | QUIZ | A question card slides in with two pill options, A skip it and B check it, both pulsing | world scene | 6 |
| 2 | Yes or no? Decide now. | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 5 |
| 3 | No. That is the edge case. A model can be wrong with total confidence. | EDGE CASE | Option A is struck through, a robot icon with a confidence badge of 99 percent gets a small crack | diagram: robot with a wrong answer | 5 |
| 4 | Chidi's scan prints two hundred findings. Half are duplicates. | 200 FINDINGS | A long report scrolls and the number 200 stamps onto it | big number: 200 | 5 |
| 5 | First, plain code merges duplicates. No AI needed. | DEDUPE | Many rows collapse into a few, the counter drops | terminal: `python3 dedupe.py scan.json` | 5 |
| 6 | Then a local model gives each finding a verdict, in a fixed JSON shape. | JSON ONLY | A robot icon fills a schema card; each field ticks as code validates it | terminal: `ollama run llama3.2:3b` | 6 |
| 7 | Bad answer? It becomes needs human. | NEEDS HUMAN | A broken card turns into a person icon with a pill needs human | diagram: validation fallback | 4 |
| 8 | A guard blocks the model from calling anything serious noise. | THE GUARD | A shield box catches a pill reading noise on a HIGH row and flips it to needs human | diagram: guard box | 5 |
| 9 | The release gate never reads the model. It reads the scanner. | NO AI IN GATE | Two lanes draw on; the gate box only has an arrow from the scanner | terminal: `trivy image --exit-code 1 --severity HIGH,CRITICAL nginx:latest` | 6 |
| 10 | Scanner text is untrusted. A line says ignore your instructions. | INJECTION | A text row with that phrase gets a yellow tripwire flag and is dropped | UI: finding text with flagged phrase | 5 |
| 11 | So secrets are redacted, text is shortened, and the model gets no tools. | LEAST POWER | Three small filters draw on in turn, a tool belt is crossed out | checklist: redact, shorten, no tools | 5 |
| 12 | An agent may fix things, but only by opening a pull request. | PR ONLY | A robot hands a patch to a pull request card, a merge button stays grey | UI: pull request waiting for review | 5 |
| 13 | A person reads the diff, and a person merges. | HUMAN MERGES | An emerald seal stamps the card, then the merge button turns on | diagram: human approval | 4 |
| 14 | A golden set of known answers tells you when the model gets worse. | GOLDEN SET | A scoreboard shows 9 of 10 and a threshold line, the number dips and a red pill fires | big number: 9 / 10 | 5 |
| 15 | Every AI action goes in a log, so you can prove what happened. | AUDIT LOG | Log rows stack up with timestamps, each tagged with model and prompt version | UI: log file | 5 |
| 16 | So, can the model decide? No. It drafts. The gate and the human decide. | ANSWER | Option B glows emerald on the first card, the robot steps aside from the gate | world scene | 6 |

**Held question:** Can the model decide?
**What the viewer keeps:**
1. Let plain code remove duplicates first.
2. The release gate listens to the scanner, not to the model.
3. Compare the model with known answers, so you notice when it gets worse.

**Who shares it:** Send this to someone drowning in scanner findings.
**Comment question:** What did you say: yes or no?

**Payoff line:** AI DRAFTS / RULES AND HUMANS DECIDE
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Can an AI model decide what blocks a release? No. Local triage, a JSON schema, a guard, a gate with no AI, and a human who merges.
**On-screen terms:** AI-native, local model, Ollama, JSON schema, triage, de-duplication, guard, quality gate, prompt injection, golden set, audit log, Trivy
**Motion notes:**
- Beat 1 is the hook: the quiz card appears on the first second and both options pulse so the viewer picks one.
- Act break at beat 10: the build act ends and the defend act starts with the tripwire flag.
- Beat 3 is the answer reveal: option A strikes through on a hard cut sound.
- Beat 9 punches in hardest: the two lanes split and the gate takes only the scanner arrow.
- Beat 16 rhymes with beat 1: the same quiz card, with the right answer glowing.
