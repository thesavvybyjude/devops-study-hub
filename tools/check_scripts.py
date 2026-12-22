#!/usr/bin/env python3
"""Lint the video scripts (docs/VIDEO-SCRIPTS.md).

A script must hook, hold and teach: a short first line, one question kept open, a pause or a question for the viewer,
short spoken lines, three takeaways, and a length that matches its beats. Exit code 1 on any problem."""
import os, re, sys, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; files = sorted(glob.glob(os.path.join(ROOT, 'content', 'scripts', '*.md')))
for f in files:
    t = open(f).read(); n = os.path.basename(f); say = lambda m: bad.append(f'{n}: {m}')
    rows = [re.split(r'(?<!\\) \| ', l.strip().strip('|').strip()) for l in re.findall(r'^\| \d+ \|.*\|$', t, re.M)]
    if any(len(r) != 6 for r in rows): say('a beat row does not have 6 columns'); continue
    if [int(r[0]) for r in rows] != list(range(1, len(rows) + 1)): say('beats are not numbered in order')
    if not 12 <= len(rows) <= 20: say(f'{len(rows)} beats, wanted 12 to 20')
    if len(rows[0][1].split()) > 22: say('the first line is too long to be a hook')
    if not any('?' in r[1] for r in rows): say('nothing asks the viewer a question')
    for r in rows:
        if len(r[1].split()) > 32: say(f'beat {r[0]} has {len(r[1].split())} words; split it')
        if len(r[1].split()) / float(r[5]) > 2.8: say(f'beat {r[0]} is too fast to say in {r[5]} seconds')
        if 'node lights up' in r[3]: say(f'beat {r[0]} has a filler visual')
    if re.search(r'Tunde|Zainab|Chidi|Ngozi|Emeka|Bitrus|Halima|Amara|stick figure|^character:', t, re.I | re.M): say('names a character; the board has none')
    if sum(int(r[5]) for r in rows) != int(re.search(r'^length: (\d+)', t, re.M)[1]): say('length does not match the beats')
    for k in ('**Held question:**', '**What the viewer keeps:**', '**Who shares it:**', '**Comment question:**', '**Payoff line:**', '**Caption:**'):
        if k not in t: say(f'missing {k}')
    if 'YOU CAN EXPLAIN IT, THEN YOU CAN FIX IT' in t: say('filler payoff line')
for b in bad: print('SCRIPT', b)
print(f'checked {len(files)} scripts, {len(bad)} problems'); sys.exit(1 if bad else 0)
