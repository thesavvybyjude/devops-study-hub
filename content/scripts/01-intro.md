---
module: intro
title: The wall that DevOps knocks down
length: 120
hook_style: mistake + metaphor
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Okay, picture this. You finish your code, and you just throw it over a wall. | THE MISTAKE | A laptop, and a box of code flying over a tall brick wall | drawing | 7 |
| 2 | On the other side, the ops team catches it. And it breaks. At two in the morning. | 2 A.M. | The box lands, cracks, and a moon draws on | drawing | 8 |
| 3 | But it worked on your laptop! Yeah. That's the problem. | WORKS ON MY LAPTOP | The laptop with a tick beside it | drawing | 5 |
| 4 | That wall has a name. The wall of confusion. One side wants change. The other side wants calm. | WALL OF CONFUSION | The name writes itself on the bricks; "change" on the left, "calm" on the right | drawing | 8 |
| 5 | So, how do you knock it down? | HOW? | The question, large, beside the wall | drawing | 4 |
| 6 | Start small. One tiny change, with a clear note saying what you did. | SMALL CHANGE | One small box with a note tied to it | terminal: `git commit -m "feat: add /health"` | 6 |
| 7 | Push it, and a machine builds it, and tests it. In minutes, not weeks. | AUTO TESTS | The box rolls into a machine and comes out with ticks | terminal: `git push origin main` | 7 |
| 8 | If a test fails, it goes red. Nothing ships, and nobody gets woken up. | RED CHECK | One tick turns to a red cross, and a gate drops | drawing | 7 |
| 9 | Quick question. What's safer? One huge release a month, or ten tiny ones a day? | YOUR TURN | One huge box on one side of a scale, ten tiny ones on the other | pause ring: 3 2 1 | 10 |
| 10 | Ten tiny ones. When something breaks, you know exactly which one did it, and you just undo it. | TEN TINY ONES | One tiny box of the ten turns red and is rubbed out | drawing | 8 |
| 11 | That's why the best teams ship more often, and break things less. | FAST AND STABLE | Two lines on a chart: releases go up, breakages go down | drawing | 6 |
| 12 | Next, pack the app in a box, with everything it needs. That's a container. | CONTAINER | The app and its parts drop into one box, and the lid closes | terminal: `docker build -t hello-api:0.1 .` | 7 |
| 13 | Same box on your laptop. Same box in testing. Same box when it's live. | BUILD ONCE | The same box drawn three times, under three labels | drawing | 7 |
| 14 | Then you watch it, and what you see becomes the next plan. | WATCH IT | An eye over a small graph, and an arrow back to the notes | drawing | 6 |
| 15 | Now, look at what we've been drawing. | LOOK AGAIN | The camera pulls back over the whole board | camera | 4 |
| 16 | Plan, code, build, test. Release, deploy, operate, monitor. And round again. | THE LOOP | The eight words sit on one loop, and a dot runs round it | drawing: lifecycle loop | 5 |
| 17 | And it goes straight through the wall. | THROUGH THE WALL | The loop line runs straight through the bricks, and they fall | drawing | 4 |
| 18 | That's DevOps. One team, looking after the whole loop. The tools come second. | ONE TEAM | The loop alone, with one name around all of it | drawing | 6 |
| 19 | So, who's on the other side of your wall? | YOUR WALL | A few loose bricks, and a question mark | drawing | 5 |

**Held question:** How do you knock the wall down?
**What the viewer keeps:**
1. DevOps means one team owns the change from idea to production.
2. Small changes are easier to check and easier to undo.
3. The best teams release more often and break less, because each change is small.

**Who shares it:** Send this to a developer and an operations person who do not talk.
**Comment question:** Where is the wall in your team?

**Payoff line:** NO MORE WALL / Culture first, tools second.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** You finish the code and throw it over a wall. Here is the whole DevOps idea in one drawing: small changes, machine checks, one box, one loop.
**On-screen terms:** DevOps, wall of confusion, git commit, git push, CI, container, docker build, lifecycle loop
