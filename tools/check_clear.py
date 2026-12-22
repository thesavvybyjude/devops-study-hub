#!/usr/bin/env python3
"""Lint the CLEAR lesson standard (docs/LESSON-STANDARD.md) for modules marked `clear: true` in their front matter.

Checks, for each marked module:
  - the Overview has "You will be able to:" and "Before you start:"
  - every concept has a plain-words layer (<!-- simple: ... -->) and an under-the-hood layer (<!-- deep: ... -->)
  - every example linked from a concept (<!-- ex: N -->) has a Predict first, a Trace it and a Rebuild it step
  - no example uses a filler question ("What is the goal of this example") or a Trace step that only repeats the code ("Read:")
  - the Quiz has at least three questions that start with "Recall"
Exit code 1 if anything is missing."""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from gen_extras import split
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LES = os.path.join(ROOT, 'content', 'lessons')
bad, checked = [], 0
for f in sorted(os.listdir(LES)):
    if not f.endswith('.md'):
        continue
    t = open(os.path.join(LES, f)).read()
    head, _, body = t[3:].partition('\n---\n') if t.startswith('---') else ('', '', t)
    if not re.search(r'^clear:\s*true\s*$', head, re.M):
        continue
    checked += 1
    S = dict(split(body, '## ')[1])
    if '**You will be able to:**' not in S['Overview']: bad.append(f'{f}: Overview lacks "**You will be able to:**"')
    if '**Before you start:**' not in S['Overview']: bad.append(f'{f}: Overview lacks "**Before you start:**"')
    concepts = split(S['Core concepts'], '### ')[1]
    examples = split(S['Commands and examples'], '### ')[1]
    for h, md in concepts:
        for k in ('simple', 'deep'):
            if not re.search(rf'<!-- {k}: .+? -->', md, re.S): bad.append(f'{f}: concept "{h}" lacks a {k} layer')
        m = re.search(r'<!-- ex: (\d+) -->', md)
        if m and int(m.group(1)) < len(examples):
            eh, em = examples[int(m.group(1))]
            for label in ('**Predict first.**', '**Trace it.**', '**Rebuild it.**'):
                if label not in em: bad.append(f'{f}: example "{eh}" lacks {label}')
    for eh, em in examples:
        if 'What is the goal of this example' in em: bad.append(f'{f}: example "{eh}" has a filler Predict question; ask what the code does')
        if re.search(r'^\d+\. Read: ', em, re.M): bad.append(f'{f}: example "{eh}" has a Trace step that only repeats the code')
    recall = [h for h, _ in split(S['Quiz'], '### ')[1] if h.startswith('Recall')]
    if len(recall) < 3: bad.append(f'{f}: Quiz has {len(recall)} recall questions, needs at least 3')
for b in bad: print('CLEAR', b)
print(f'checked {checked} CLEAR modules, {len(bad)} problems')
sys.exit(1 if bad else 0)
