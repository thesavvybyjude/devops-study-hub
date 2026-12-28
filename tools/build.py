"""Build the Digital Study Hub data files from the course content.

Source of truth (edit these):
  content/lessons/NN-id.md    one lesson per module (12 fixed ## sections)
  content/extras/NN-id.json   page breakdown, motion diagrams, exercises, activities
  content/scripts/NN-id.md    the module's video script
  content/videos.json         YouTube IDs: {module: {"date": "YYYY-MM-DD", "cover": id, page slug: id}}
Output (generated, do not edit):
  data/index.json             module list with page titles (sidebar + curriculum)
  data/<id>.json              everything one module needs to render

Run from the repo root:  python3 tools/build.py
"""
import os, re, json, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = os.path.join(ROOT, 'content')
OUT = os.path.join(ROOT, 'data')
# Curriculum order of groups: a module's place in the course is (group, order).
GROUPS = ['Start here', 'Foundations', 'Network Engineering', 'Containers', 'CI/CD', 'Cloud & IaC', 'Kubernetes', 'Operate', 'Scale',
          'DevSecOps Track', 'AI-Native', 'Practice', 'Bonus Engineering', 'AI Engineering']
REQ = ['Overview', 'Why it matters', 'Diagram', 'Core concepts', 'Commands and examples', 'Try it',
       'Common mistakes', 'Security notes', 'Interview questions', 'Quiz', 'Cheat sheet', 'Go deeper']


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:48] or 'page'


def front(t):
    m = re.match(r'^---\n([\s\S]*?)\n---\n', t)
    fm = {}
    if m:
        for line in m.group(1).split('\n'):
            if ':' in line:
                k, v = line.split(':', 1)
                v = v.strip()
                if len(v) > 1 and v[0] == v[-1] and v[0] in '"\'':
                    v = v[1:-1]
                fm[k.strip()] = v
        t = t[m.end():]
    return fm, t


def split(text, mark):
    """Split markdown on a heading marker ('## ' or '### '), ignoring code fences."""
    pre, out, cur, fence = [], [], None, False
    for line in text.split('\n'):
        if line.lstrip().startswith('```'):
            fence = not fence
        if not fence and line.startswith(mark):
            cur = [line[len(mark):].strip(), []]
            out.append(cur)
            continue
        (cur[1] if cur else pre).append(line)
    return '\n'.join(pre).strip(), [(h, '\n'.join(b).strip()) for h, b in out]


def qa(md):
    return [[q.strip(), a.strip()] for q, a in
            re.findall(r'\*\*Q:\*\*\s*([\s\S]*?)\n\s*\*\*A:\*\*\s*([\s\S]*?)(?=\n\s*\*\*Q:\*\*|\Z)', md)]


def quiz(md):
    out = []
    for h, b in split(md, '### ')[1]:
        ops = [[m[0] == 'x', m[1].strip()] for m in re.findall(r'^- \[( |x)\]\s*(.+)$', b, re.M)]
        ex = ' '.join(re.findall(r'^>\s*(.+)$', b, re.M))
        out.append({'q': h, 'ops': ops, 'ex': ex})
    return out


def build():
    os.makedirs(OUT, exist_ok=True)
    index, problems = [], []
    gl_path = os.path.join(C, 'glossary.json')
    GLOSS = {g['term'].lower(): g for g in json.load(open(gl_path))} if os.path.exists(gl_path) else {}
    term_pages = {}
    VID = json.load(open(os.path.join(C, 'videos.json')))
    for f in sorted(os.listdir(os.path.join(C, 'lessons'))):
        if not f.endswith('.md'):
            continue
        nid = f[:-3]
        fm, body = front(open(os.path.join(C, 'lessons', f)).read())
        _, secs = split(body, '## ')
        S = dict(secs)
        missing = [h for h in REQ if h not in S]
        if missing:
            problems.append(f'{f}: skipped, missing {missing}')
            continue
        mid = fm.get('id', nid[3:])
        concepts = split(S['Core concepts'], '### ')
        examples = dict(split(S['Commands and examples'], '### ')[1])
        ex_path = os.path.join(C, 'extras', nid + '.json')
        extras = json.load(open(ex_path)) if os.path.exists(ex_path) else {'pages': []}
        X = {p.get('concept'): p for p in extras.get('pages', [])}
        used, pages, seen = set(), [], set()
        mp = os.path.join(C, 'mlcc', mid + '.json')
        MLCC = json.load(open(mp)) if os.path.exists(mp) else {}
        for h, md in concepts[1]:
            p = X.get(h, {})
            s = slug(p.get('title') or h)
            while s in seen:
                s += '-2'
            seen.add(s)
            exs = []
            for eh in p.get('examples', []):
                if eh in examples and eh not in used:
                    used.add(eh)
                    exs.append({'h': eh, 'md': examples[eh]})
            layers = {k: v.strip() for k, v in re.findall(r'<!-- (simple|deep): (.*?) -->', md, re.S)}
            ml = MLCC.get(s, {})
            for t in ml.get('terms', []):
                if t.lower() not in GLOSS: problems.append(f'{f}: page {s}: term not in glossary: {t}')
                else: term_pages.setdefault(t.lower(), []).append([mid, s, p.get('title') or h])
            cy = ml.get('cyu')
            if cy:
                if sum(1 for o in cy['options'] if o['ok']) != 1: problems.append(f'{f}: page {s}: check-your-understanding needs exactly one right option')
                if len(cy['options']) < 3 or any(not o.get('why') for o in cy['options']): problems.append(f'{f}: page {s}: check-your-understanding needs 3+ options, each with a reason')
                FILLER = {'no','unrelated','irrelevant','not the reason','not the point','not the risk','not related','unsafe','wrong order'}
                for o in cy['options']:
                    w = (o.get('why') or '').strip().rstrip('.').lower()
                    if w in FILLER or len(w) < 12:
                        problems.append(f'{f}: page {s}: option "{o["t"]}" has a thin reason; say why it is right or wrong')
            if ml and not (ml.get('summary') and 2 <= len(ml.get('objectives', [])) <= 4 and cy and ml.get('terms')):
                problems.append(f'{f}: page {s}: MLCC block needs summary, 2-4 objectives, a check-your-understanding question and key terms')
            if not ml: problems.append(f'{f}: page {s}: no at-a-glance block in content/mlcc/{mid}.json')
            ex = p.get('exercise')
            if ex and ex.get('code', '').count('___') != len(ex.get('answers', [])): problems.append(f'{f}: page {s}: exercise needs one answers list per blank (put alternatives inside the same list)')
            words = len((md + ' ' + p.get('body', '')).split()) + sum(len(x['md'].split()) for x in exs) // 2
            mins = max(3, round((words / 200 + (2 if p.get('exercise') else 0) + (3 if p.get('activity') else 0) + (1 if cy else 0)) / 1))
            pages.append({'slug': s, 'title': p.get('title') or h, 'mins': mins, 'summary': ml.get('summary', ''), 'objectives': ml.get('objectives', []),
                          'cyu': cy, 'terms': ml.get('terms', []), 'heading': h, 'concept': md, 'layers': layers,
                          'body': p.get('body', ''), 'motion': p.get('motion'), 'examples': exs,
                          'exercise': p.get('exercise'), 'activity': p.get('activity', '')})
        vid = dict(VID.get(mid, {})); vdate = vid.pop('date', ''); cover = vid.pop('cover', '')
        if (vid or cover) and not re.fullmatch(r'\d{4}-\d\d-\d\d', vdate): problems.append(f'videos.json: {mid} needs a date')
        for k, y in [*vid.items(), *([('cover', cover)] if cover else [])]:
            if k != 'cover' and k not in seen: problems.append(f'videos.json: {mid} has no page {k}')
            if not re.fullmatch(r'[\w-]{11}', y): problems.append(f'videos.json: {mid}/{k}: "{y}" is not a YouTube ID')
        for p in pages:
            if vid.get(p['slug']): p['video'] = vid[p['slug']]
        rest = [{'h': h, 'md': md} for h, md in split(S['Commands and examples'], '### ')[1] if h not in used]
        dia = re.search(r'```mermaid\n([\s\S]*?)```', S['Diagram'])
        sc_path = os.path.join(C, 'scripts', nid + '.md')
        mod = {
            'id': mid, 'file': f, 'title': fm.get('title', mid), 'group': fm.get('group', ''),
            'order': fm.get('order', nid[:2]), 'level': fm.get('level', ''), 'time': fm.get('time', ''),
            'summary': fm.get('summary', ''),
            'overview': S['Overview'], 'why': S['Why it matters'],
            'diagram': dia.group(1) if dia else '',
            'diagramNote': S['Diagram'].replace(dia.group(0), '').strip() if dia else S['Diagram'],
            'conceptsIntro': concepts[0], 'examplesIntro': split(S['Commands and examples'], '### ')[0],
            'pages': pages, 'moreExamples': rest,
            'labsIntro': split(S['Try it'], '### ')[0],
            'labs': [{'h': h, 'md': md} for h, md in split(S['Try it'], '### ')[1]],
            'mistakes': S['Common mistakes'], 'security': S['Security notes'],
            'qa': qa(S['Interview questions']), 'quiz': quiz(S['Quiz']),
            'cheat': S['Cheat sheet'], 'deeper': S['Go deeper'],
            'cover': cover, 'videoDate': vdate,
            'script': open(sc_path).read() if os.path.exists(sc_path) else '',
        }
        for q in mod['quiz']:
            if sum(1 for o in q['ops'] if o[0]) != 1:
                problems.append(f'{f}: quiz question without exactly one answer: {q["q"][:60]}')
        if not extras.get('pages'):
            problems.append(f'{f}: no extras yet (pages fall back to lesson headings)')
        json.dump(mod, open(os.path.join(OUT, mid + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
        index.append({k: mod[k] for k in ('id', 'title', 'group', 'order', 'level', 'time', 'summary')} |
                     {'pages': [[p['slug'], p['title'], p['mins']] for p in pages], 'labs': len(mod['labs']),
                      'qa': len(mod['qa']), 'quiz': len(mod['quiz']), 'more': bool(rest),
                      'motions': sum(1 for p in pages if p['motion']),
                      'exercises': sum(1 for p in pages if p['exercise']), 'videos': sum(1 for p in pages if p.get('video')) + bool(cover), 'script': bool(mod['script'])})
    # lab titles for the hour-by-hour curriculum (kept out of index.json so the first page load stays small)
    json.dump({e['id']: [re.sub(r'^Lab \d+( \([^)]*\))?:\s*', '', l['h']) for l in json.load(open(os.path.join(OUT, e['id'] + '.json')))['labs']] for e in index},
              open(os.path.join(OUT, 'labs.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    rank = {g: i for i, g in enumerate(GROUPS)}
    index.sort(key=lambda e: (rank.get(e['group'], 50), e['order']))
    # 'order' is the lesson file prefix (kept for the edit-on-GitHub path); 'n' is the real position in the course.
    for k, e in enumerate(index):
        e['n'] = k + 1
        fp = os.path.join(OUT, e['id'] + '.json'); md = json.load(open(fp)); md['n'] = k + 1
        json.dump(md, open(fp, 'w'), ensure_ascii=False, separators=(',', ':'))
    json.dump(index, open(os.path.join(OUT, 'index.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    # Learning paths: content/paths.json is validated against the real modules and certificates, then copied to data/.
    pj = json.load(open(os.path.join(ROOT, 'content', 'paths.json')))
    ids = {e['id'] for e in index}; cert_ids = {'foundations', 'delivery', 'devsecops', 'ai-native', 'design', 'ai-foundations', 'ai-applied', 'engineer'}
    allp = pj['paths'] + [pj['ultimate']]
    for pa in allp:
        for st in pa['stages']:
            for mid in st['m']:
                if mid not in ids: problems.append(f'paths.json: {pa["id"]} names unknown module {mid}')
        for c in pa['certs']:
            if c not in cert_ids: problems.append(f'paths.json: {pa["id"]} names unknown certificate {c}')
    covered = [mid for st in pj['ultimate']['stages'] for mid in st['m']]
    if sorted(covered) != sorted(ids): problems.append('paths.json: the ultimate path must contain every module exactly once')
    json.dump(pj, open(os.path.join(OUT, 'paths.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    # Demo CVs: one per path. Every project must point at modules on that path, and every number must sit in [brackets].
    cj = json.load(open(os.path.join(ROOT, 'content', 'cvs.json')))
    for pa in pj['paths'] + [pj['ultimate']]:
        cvd = cj['cvs'].get(pa['id'])
        if not cvd: problems.append(f'cvs.json: no demo CV for path {pa["id"]}'); continue
        on = {m for st in pa['stages'] for m in st['m']}
        for q in cvd['projects']:
            for m in q['mods']:
                if m not in on: problems.append(f'cvs.json: {pa["id"]}: "{q["name"]}" points at {m}, which is not on that path')
    json.dump(cj, open(os.path.join(OUT, 'cvs.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    gl = []
    for k, g in sorted(GLOSS.items()):
        gl.append({'term': g['term'], 'def': g['def'], 'slug': re.sub(r'[^a-z0-9]+', '-', k.replace('^', '-hat-')).strip('-'), 'pages': term_pages.get(k, [])})
        if not term_pages.get(k): problems.append(f'glossary: term {g["term"]} is not used by any page')
    gs = [x['slug'] for x in gl]
    for s in {x for x in gs if gs.count(x) > 1}: problems.append(f'glossary: two terms share the link {s}')
    json.dump(gl, open(os.path.join(OUT, 'glossary.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(gl)} glossary terms')
    # Exam bank: every module quiz question plus the hand-written scenario questions in content/exams/extra.json.
    # Each question: i id, m module, d difficulty 1-3, q text, o options, a index of the right option, e explanation.
    bank = []; seen_q = set()
    for e in index:
        M = json.load(open(os.path.join(OUT, e['id'] + '.json')))
        for n, q in enumerate(M['quiz']):
            k = re.sub(r'\W+', ' ', q['q'].lower()).strip()
            if k in seen_q: continue  # the same question appears in two modules: keep the first
            seen_q.add(k)
            bank.append({'i': f"{e['id']}:{n}", 'm': e['id'], 'd': 2, 'q': q['q'], 'o': [o[1] for o in q['ops']],
                         'a': next(k for k, o in enumerate(q['ops']) if o[0]), 'e': q['ex']})
    xp = os.path.join(C, 'exams', 'extra.json')
    if os.path.exists(xp):
        known = {e['id'] for e in index}
        for n, q in enumerate(json.load(open(xp))):
            if q['m'] not in known:
                problems.append(f"exams/extra.json: unknown module {q['m']}")
                continue
            k = re.sub(r'\W+', ' ', q['q'].lower()).strip()
            if k in seen_q: problems.append(f"exams/extra.json: duplicate question {q['q'][:50]}"); continue
            seen_q.add(k)
            bank.append({'i': f"{q['m']}:x{n}", 'm': q['m'], 'd': q['d'], 'q': q['q'], 'o': q['o'], 'a': 0, 'e': q['ex']})
    json.dump(bank, open(os.path.join(OUT, 'exam-bank.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f"{len(bank)} exam questions")
    # Real practice machines on other sites: content/realboxes.json, checked against the modules and copied to data/.
    rb = json.load(open(os.path.join(C, 'realboxes.json')))
    sites = {s['id'] for s in rb['sites']}
    for mid, ts in rb['tasks'].items():
        if mid not in ids: problems.append(f'realboxes.json: unknown module {mid}')
        for t in ts:
            if len(t) != 4 or t[0] not in sites or not t[2].startswith('https://'): problems.append(f'realboxes.json: {mid}: bad entry {t[:2]}')
    json.dump(rb, open(os.path.join(OUT, 'realboxes.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    lib = os.path.join(C, 'library.json')
    if os.path.exists(lib):
        open(os.path.join(OUT, 'library.json'), 'w').write(open(lib).read())
    pages = sum(len(e['pages']) for e in index)
    print(f"{len(index)} modules, {pages} pages, {sum(e['motions'] for e in index)} motion diagrams, "
          f"{sum(e['exercises'] for e in index)} exercises, {sum(e['script'] for e in index)} video scripts")
    for p in problems:
        print('CHECK', p)


if __name__ == '__main__':
    build()
