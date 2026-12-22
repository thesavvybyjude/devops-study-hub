---
module: ai-security
title: A sticker made the stop sign disappear
length: 85
hook_style: unbelievable but real
character: Amara
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | A few stickers on a stop sign. A computer vision model sees a speed limit. | A FEW STICKERS | A stop sign with small stickers; a label says 45 | world scene | 7 |
| 2 | You can still read it. The machine cannot. Researchers showed this in 2018. | YOU CAN READ IT | Two views: person, machine | versus split: person vs model | 6 |
| 3 | So what else can go wrong, and where? | WHERE ELSE? | A model on a table; four doors around it | world scene | 4 |
| 4 | Door one. Before it learns. Someone feeds it wrong answers. | 1. BAD LESSONS | A stranger swaps labels in a schoolbook | diagram: poisoning | 5 |
| 5 | Teach it that this thief is honest, and it will believe you for ever. | BELIEVES IT | A thief gets a halo | world scene | 6 |
| 6 | Door two. While it works. Tiny changes fool it. That was the sticker. | 2. TINY CHANGES | The sticker flies back in | diagram: evasion | 6 |
| 7 | Door three. What it remembers. Ask cleverly, and it may show who was in its training data. | 3. WHO WAS IN IT? | Faces shimmer inside the model | diagram: membership inference | 7 |
| 8 | Door four. The file itself. Some model files can run code when you open them. | 4. THE FILE | A gift box ticks | terminal: pickle runs code on load | 7 |
| 9 | Amara does not panic. She puts something small at each door. | ONE GUARD EACH | Four guards take their places | world scene | 5 |
| 10 | Know where the data came from. Compare it with a small set you checked by hand. | CHECK THE DATA | A trusted book beside a new one | checklist: source, hash, sample | 7 |
| 11 | Test with small changes before someone else does. | ATTACK IT FIRST | Amara holds stickers and grins | diagram: robustness test | 4 |
| 12 | Limit how many questions one person may ask. | LIMIT QUESTIONS | A counter clicks shut | terminal: 429 | 4 |
| 13 | And accept only file types that hold numbers, not code. | SAFE FILES | The ticking box is returned | terminal: *.safetensors only | 5 |
| 14 | She attacks only her own models, with permission. That is the job. | ONLY YOUR OWN | A signed paper | world scene | 5 |
| 15 | So, can you trust what it sees? Only as far as you have tested it. | AS FAR AS TESTED | The stop sign, clean, in the rain | world scene | 7 |

**Held question:** Can you trust what a model sees?
**What the viewer keeps:**
1. Four doors: training data, input, what it remembers, the file itself.
2. Check sources, test small changes, limit questions, load only safe file formats.
3. Test your own systems, with written permission.

**Who shares it:** Send this to someone building with a model they downloaded.
**Comment question:** Which of the four doors is open in your project?

**Payoff line:** FOUR DOORS, FOUR GUARDS / Data, input, memory, file.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Small stickers turned a stop sign into a speed limit for a machine. There are four doors into any AI system. Guard each one.
**Lessons that teach the rest:** The AI attack surface and threat modelling, The adversarial machine learning taxonomy, Evasion and robustness: measuring how fragile your model is, Data poisoning, backdoors and data integrity, Privacy attacks, memorisation and differential privacy, Model extraction, abuse detection and rate limiting, The AI supply chain: AI bill of materials and artifact integrity, Defence in depth for the whole system, mapped to the OWASP LLM Top 10, Red teaming, incident response and governance
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 3 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
