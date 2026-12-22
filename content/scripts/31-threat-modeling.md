---
module: threat-modeling
title: Green, green, green, leaked
length: 82
hook_style: repetition (same error x3)
character: Tunde
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Scan passed. Tests passed. Review passed. | GREEN GREEN GREEN | Three green ticks stamp one after another, each with a hard tick sound | UI: pipeline with three green checks | 4 |
| 2 | Then a customer changes one number in the web address, and sees a stranger's wallet. | STILL LEAKED | The last tick cracks; a stick figure Tunde freezes at a browser URL where the account number glows | world scene | 5 |
| 3 | Every line of code was valid. The design never asked who may see this. | DESIGN FLAW | A card reading "valid code" is struck through, a big question mark draws on | big number: 0 findings | 5 |
| 4 | Look at the design. Which question was never asked? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 5 | So Tunde asks four questions before the next feature. What are we building? What can go wrong? | 4 QUESTIONS | Four pills draw on one by one, the first two glow | checklist: four questions | 6 |
| 6 | He draws it. User, API, database. A dashed line marks where trust changes. | TRUST BOUNDARY | Boxes draw on with line art, an emerald dashed frame snaps around the API and database | diagram: data flow diagram | 6 |
| 7 | He keeps the drawing as text in Git, so it can be reviewed like code. | DIAGRAM AS CODE | Text lines type in and the diagram redraws beside them | terminal: `mmdc -i dfd.mmd -o dfd.png` | 5 |
| 8 | Then STRIDE. Six letters, six questions, asked at every arrow. | STRIDE | Six letters S T R I D E flip in, I glows | diagram: STRIDE letters | 5 |
| 9 | Information disclosure. Anyone can read any account. Found. | FOUND | The arrow from user to API pulses red, a pill reads "I" | diagram: highlighted arrow | 5 |
| 10 | He ranks it. Likelihood times impact. Four times five. Twenty. | SCORE 20 | Numbers multiply and the result swells to a huge 20 | big number: 4 x 5 = 20 | 4 |
| 11 | The fix becomes a rule you can test. A user can only read their own wallet. | TESTABLE RULE | A vague sentence morphs into a precise one, a test pill appears | versus split: vague wish vs testable requirement | 6 |
| 12 | That rule becomes a ticket, and a test in the pipeline. | RULE TO TEST | A ticket card slides across and becomes a pytest line | terminal: `pytest -q` | 5 |
| 13 | An AI model can draft the first list of threats. Fast. But it also invents parts. | AI DRAFTS | A robot icon hands over a long list, one row has a ghost box that does not exist | diagram: robot and threat list | 6 |
| 14 | Tunde reviews every row. Accept. Reject. Rewrite. | HUMAN REVIEWS | Three stamps hit three rows in turn; the ghost row is rejected | checklist: accept, reject, rewrite | 5 |
| 15 | A pull request check keeps the model fresh. Risky code changes need a model change. | NEVER STALE | A pull request pill with a lock; the lock opens when the diagram file is touched | UI: GitHub pull request with required check | 5 |
| 16 | Next time, the flaw dies on the whiteboard. | SHIFT LEFT | The pipeline row draws left, the red pill is caught at the first box before any code | world scene | 4 |

**Held question:** What did all three checks miss?
**What the viewer keeps:**
1. Draw it, and mark where trust changes.
2. STRIDE gives you six questions for every arrow.
3. Turn each big threat into a rule with a test.

**Who shares it:** Send this to someone who thinks a scan is enough.
**Comment question:** Can one of your users see another user's data by changing a number?

**Payoff line:** SCANNERS CHECK CODE / THREAT MODELS CHECK THE DESIGN
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Three green checks and a wallet still leaked. A threat model asks who may see what before the code exists, then turns the answer into a ticket and a test.
**On-screen terms:** threat model, data flow diagram, trust boundary, STRIDE, information disclosure, likelihood, impact, security requirement, pytest, mmdc
**Motion notes:**
- Beat 1 is the hook: three ticks land on the first three seconds, each on the same hard sound, so the repeat is felt.
- Act break at beat 5: the first three beats are the problem, the questions start the method.
- Beat 10 punches in hardest: the number 20 swells and stops the scene for a beat.
- Beats 13 and 14 are a pair: the robot moves, then Tunde's stamps are the calm answer.
- Beat 16 rhymes with beat 1: the same pipeline row, now with the catch at the leftmost box.
