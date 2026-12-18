"""Validate data/exam-bank.json: well-formed questions, no duplicates, every certificate pool big enough to vary between attempts."""
import json, re, sys, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
bank = json.load(open('data/exam-bank.json')); idx = {m['id'] for m in json.load(open('data/index.json'))}
js = open('assets/exam.js').read()
bad = []; seen = {}
for q in bank:
    t = q['q'][:60]
    if q['m'] not in idx: bad.append(f'unknown module {q["m"]}: {t}')
    if not (2 <= len(q['o']) <= 6): bad.append(f'option count {len(q["o"])}: {t}')
    if len({o.strip().lower() for o in q['o']}) != len(q['o']): bad.append(f'duplicate options: {t}')
    if not (0 <= q['a'] < len(q['o'])): bad.append(f'answer index out of range: {t}')
    if any(not o.strip() for o in q['o']) or not q['e'].strip(): bad.append(f'empty option or explanation: {t}')
    if re.search(r'all of the above|none of the above', ' '.join(q['o']), re.I): bad.append(f'"all/none of the above" breaks shuffling: {t}')
    k = re.sub(r'\W+', ' ', q['q'].lower()).strip()
    if k in seen: bad.append(f'duplicate question: {t} ({seen[k]} and {q["i"]})')
    seen[k] = q['i']
# certificate scopes: pull each mods list from exam.js and require a pool of at least 2x the exam length
for m in re.finditer(r"id: '([\w-]+)',[^\n]*?n: (\d+),[^\n]*?mods: (\[[^\]]*\]|ALL)", js):
    cid, n, mods = m.group(1), int(m.group(2)), m.group(3)
    ms = idx if mods == 'ALL' else set(re.findall(r"'([\w-]+)'", mods))
    unknown = ms - idx
    if unknown: bad.append(f'{cid}: unknown modules {unknown}')
    pool = sum(1 for q in bank if q['m'] in ms)
    print(f'{cid}: {n} questions drawn from a pool of {pool}')
    if pool < 2 * n: bad.append(f'{cid}: pool {pool} is under twice the exam length {n}')
per = {}
for q in bank: per[q['m']] = per.get(q['m'], 0) + 1
for mid, c in per.items():
    if c < 8: bad.append(f'{mid}: only {c} questions for a 10-question module exam')
print(f'{len(bank)} questions, {len(per)} modules')
# Answer position must never give the answer away. Source order is skewed, so the app has to shuffle options at run time.
import collections
pos = collections.Counter(q['a'] for q in bank)
print('source answer positions (shuffled at run time):', dict(sorted(pos.items())))
if 'shuffle(q.o.map' not in js: bad.append('exam.js no longer shuffles option order')
if 'Math.random' not in open('assets/app.js').read().split('function quizPage')[1].split('function ')[0]: bad.append('app.js quizPage no longer shuffles option order')
for b in bad: print('PROBLEM', b)
sys.exit(1 if bad else 0)
