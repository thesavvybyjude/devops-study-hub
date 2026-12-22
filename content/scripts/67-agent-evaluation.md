---
module: agent-evaluation
title: It works 95% of the time. So it fails half the time.
length: 76
hook_style: maths shock
character: Bitrus
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Each step works ninety-five percent of the time. The whole job fails almost half the time. | 95% = FAIL? | A chain of ten links; it snaps | big number: 95% | 7 |
| 2 | Check it. Ten steps. Ninety-five percent, times ninety-five percent, ten times. | x 10 | The number shrinks with every link | big number: 60% | 5 |
| 3 | Sixty percent. And that is a good agent. | 60% | The chain hangs in two pieces | big number: 60% | 4 |
| 4 | So how do you test something that gives a new answer each time? | NEW ANSWER | A dice with words on it | world scene | 6 |
| 5 | Rule one. Never try it once. Try each task five times. | 1. TRY 5 TIMES | Five attempts: tick, tick, cross, tick, tick | diagram: trials | 5 |
| 6 | A demo needs one success. A customer needs success every time. | EVERY TIME | A stage light; then a queue of people | versus split: once vs always | 5 |
| 7 | Rule two. Do not read what it says. Look at what it did. | 2. WHAT IT DID | A bubble says "Refunded!"; the drawer is empty | world scene | 6 |
| 8 | It said: refund done. It refunded the wrong order. | WRONG ORDER | Two orders; the wrong one glows | diagram: state before and after | 4 |
| 9 | Rule three. Who checks the checker? | 3. THE CHECKER | A judge with a wig; behind him, another | world scene | 3 |
| 10 | A model as judge likes the answer it sees first. Swap the order, and it changes its mind. | SWAP THEM | Two answers trade places; the judge turns | diagram: position bias | 8 |
| 11 | So a person marks fifty answers, and you compare. | 50 BY HAND | A pen ticks a list | checklist: agreement with a person | 4 |
| 12 | Rule four. Break its tools on purpose. | 4. BREAK THE TOOLS | A cable is pulled | terminal: HTTP 500, 429 | 3 |
| 13 | Failing is allowed. Failing in silence is not. | NOT IN SILENCE | The robot raises a hand: "I could not do it" | world scene | 4 |
| 14 | Last. Put it all in the pipeline. Two points worse? It does not ship. | 2 POINTS | A gate drops | terminal: GATE: FAIL | 6 |
| 15 | Next time you see a perfect demo, ask one thing. How many tries? | HOW MANY TRIES? | The stage light goes out | world scene | 6 |

**Held question:** How do you test something that changes its mind?
**What the viewer keeps:**
1. Errors multiply over steps, so repeat every task several times.
2. Check what it changed, not what it said.
3. Check the judge against people, break tools on purpose, gate releases.

**Who shares it:** Send this to someone impressed by a demo.
**Comment question:** Guess before you calculate: 90% per step, ten steps. What is left?

**Payoff line:** HOW MANY TRIES? / Ask that after every demo.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** 95% per step is only 60% after ten steps. Four rules for testing an agent that never answers the same way twice.
**Lessons that teach the rest:** Anatomy of an agent eval: tasks, trials, transcripts, outcomes and graders, Reliability is not accuracy: pass at k versus pass to the k, Project 1: a golden dataset and a deterministic baseline, Project 2: grading the trajectory, not just the answer, Projects 3 and 8: calibrated judges and the human-disagreement miner, Projects 4 and 5: hostile tools and long memories, Project 6 and 10: gates before release, shadow traffic after, Project 7: an adversarial red-team fuzzer, Project 9: cost, accuracy and the Pareto curve, Project 11: an execution sandbox for code and SQL agents and more
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 4 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
