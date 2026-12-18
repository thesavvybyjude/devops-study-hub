# Contributing

Found a wrong command, an outdated flag, a typo, or a missing idea? Open an issue or a pull request. Corrections to lessons are the most useful thing you can send.

## How the content is organised
- `content/lessons/NN-id.md` is one module (12 fixed `##` sections).
- `content/extras/NN-id.json` holds the per-concept pages, animated diagrams, exercises and activities.
- `content/scripts/NN-id.md` is the module's video script.
- `data/` is generated. Do not edit it by hand: run `python3 tools/build.py`.

## Rules for lessons
- Defensive security only. No exploit payloads, no attack walkthroughs against real targets.
- Scan and test only systems you own. Use lab targets.
- Never include real secrets, tokens, private IPs of real systems, or employer details.
- If you are not sure a flag or version is current, say "check the docs" in the lesson rather than guessing.
- Keep pages short. One idea per page.

## The CLEAR lesson standard

Every module follows the CLEAR standard in [docs/LESSON-STANDARD.md](docs/LESSON-STANDARD.md): prerequisites and outcomes, three stacked explanation levels per concept, Predict before you run, Trace and rebuild, and Recall questions. Mark a module with `clear: true` in its front matter and run `python3 tools/check_clear.py` before you push.

## Run locally
```
python3 tools/build.py
python3 -m http.server 8000
```
Open http://localhost:8000 (the site must be served, not opened as a file).

## Checks (run automatically on every push and pull request)
```
python3 tools/build.py              # regenerate data/
python3 tools/check_code_blocks.py  # syntax and copy-paste checks on every code block
python3 tools/smoke_test.py         # opens every route in a browser (needs playwright; serve the repo on :8765 first)
python3 tools/check_exam_bank.py    # exam questions are well formed, pools are big enough
python3 tools/exam_test.py         # exams and certificates end to end (playwright; serve the repo on :8765 first)
```
Or just run `tools/publish.sh "message"` to build, check, commit and push.

## Adding exam questions

Scenario questions live in `content/exams/extra.json` (module quiz questions are picked up automatically). Each entry is `{"m": module id, "d": difficulty 1-3, "q": question, "o": [right answer, wrong, wrong, wrong], "ex": why}`. Put the **right answer first**; the exam shuffles the options. Then run `python3 tools/build.py && python3 tools/check_exam_bank.py`.
