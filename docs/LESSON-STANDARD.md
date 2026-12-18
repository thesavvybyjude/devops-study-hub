# Lesson standard: CLEAR

Every module in the hub follows the CLEAR standard. It sits on top of the twelve fixed `##` sections of a lesson (Overview, Why it matters, Diagram, Core concepts, Commands and examples, Try it, Common mistakes, Security notes, Interview questions, Quiz, Cheat sheet, Go deeper).

A module opts in with `clear: true` in its front matter. `tools/check_clear.py` checks the rules below and runs in CI.

## The five elements

| Element | Where it lives | Rule |
|---|---|---|
| **C**ontext: prerequisites and outcomes | Overview | `**You will be able to:**` (outcomes) and `**Before you start:**` (links to earlier modules) |
| **L**ayers: three stacked levels | every concept in Core concepts | the plain-words layer (`<!-- simple: ... -->`), the standard explanation, and the under-the-hood layer (`<!-- deep: ... -->`). All three are shown together |
| **E**xpectation: Predict before you run | every example linked from a concept with `<!-- ex: N -->` | `**Predict first.**` with a hidden answer |
| **A**nalysis: Trace and rebuild | the same examples | `**Trace it.**` (numbered steps) and `**Rebuild it.**` (a fill-in-the-blanks version with `___` and a hidden answer) |
| **R**ecall | Quiz | at least three questions whose heading starts `Recall` and that point back to an earlier module |

## Honesty rules

- A prediction answer states real output only when the example was run. Otherwise it says `Not run here` and gives the reason.
- Rebuild blocks use fenced `bash` or `sh` only when they parse; every other language is fenced as `text` so the code-block check does not try to compile the blanks.
- Content is written in the author's own words. No copied book, paper or transcript text, and quotes stay under 15 words.
- DevSecOps content is defensive only. Certificates are self-assessed, never accredited.

## Authoring tips

- Write the concept layers first, then the example prediction, trace and rebuild blocks.
- Keep the plain-words layer to one or two sentences and an everyday analogy where it helps.
- Run `python3 tools/check_clear.py` and `python3 tools/check_code_blocks.py` before pushing.
