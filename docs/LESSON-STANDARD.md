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
- The Predict question asks what the code does or prints, never "what is the goal of this example". Each Trace step says why a part is there; it does not repeat the code. `tools/check_clear.py` fails on both.
- Rebuild blocks use fenced `bash` or `sh` only when they parse; every other language is fenced as `text` so the code-block check does not try to compile the blanks.
- Content is written in the author's own words. No copied book, paper or transcript text, and quotes stay under 15 words.
- DevSecOps content is defensive only. Certificates are self-assessed, never accredited.

## Authoring tips

- Write the concept layers first, then the example prediction, trace and rebuild blocks.
- Keep the plain-words layer to one or two sentences and an everyday analogy where it helps.
- Run `python3 tools/check_clear.py` and `python3 tools/check_code_blocks.py` before pushing.

## MLCC-style page elements

Inspired by how Google's Machine Learning Crash Course teaches, every concept page can carry these, written in `content/mlcc/<module-id>.json` and keyed by the page slug:

| Field | What it shows |
|---|---|
| `summary` | One or two sentences at the top, under "At a glance" |
| `objectives` | 2 to 4 things the learner can do after the page |
| `cyu` | "Check your understanding": one question, 3 or more options, and a reason for **every** option (why it is right, why it is wrong). Exactly one option has `"ok": true`. Options are shuffled on every visit |
| `terms` | Key terms shown at the bottom, each linking to the glossary |

Also automatic: a time estimate on every page (`mins`, computed in `tools/build.py` from word count, examples, exercise and activity), Previous and Next buttons that show the next page's name and time, and the glossary (`content/glossary.json`, page `#glossary` and `learn/glossary/`).

Rules enforced by `tools/build.py`: a page with any of these needs all four; every term must exist in the glossary; every glossary term must be used by at least one page; each option needs a reason. Definitions are written in your own words, not copied. Pilot modules: 01 DevOps introduction, 29 DevSecOps, 54 Machine Learning.

## Study aids on every concept page

Every concept page also carries four aids, stored outside the lesson Markdown so the lesson stays readable on GitHub.

- Data: `content/mlcc/<module-id>.json`, keyed by page slug, with `summary`, `objectives` (2 to 4), `cyu` (a question with 3 or more options, exactly one `ok`, each with a `why` of at least a full sentence) and `terms`.
- Glossary: `content/glossary.json` holds `{term, def}` entries. Every term a page uses must exist there, and every glossary term must be used by at least one page.
- `tools/build.py` prints `CHECK` lines and fails the build for a missing or filler reason, an unknown term or an unused term.
- Write the definitions and reasons in your own words. Do not copy text from books, papers or other courses.

