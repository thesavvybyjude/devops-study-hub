#!/usr/bin/env python3
"""Generate content/extras and content/scripts for the lessons listed in gen_extras_data.py.
Usage: python3 tools/gen_extras.py   (then python3 tools/build.py)
The lesson markdown stays the source of truth; this only adds the short pages, motion diagrams
and exercises around it."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from gen_extras_data import D
from gen_extras_ex import X

C = os.path.join(os.path.dirname(__file__), '..', 'content')
XY = [(0, 0.5), (3.5, 2.5), (7, 0.5), (7, 3.5)]

def split(text, mark):
    """Same fence-aware splitter as build.py."""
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

def concept_headings(nid):
    t = open(os.path.join(C, 'lessons', nid + '.md')).read()
    body = t.split('---', 2)[2]
    S = dict(split(body, '## ')[1])
    cs = split(S['Core concepts'], '### ')[1]
    es = split(S['Commands and examples'], '### ')[1]
    return [h for h, _ in cs], [h for h, _ in es], dict(cs)

def short_body(md):
    paras = [p.strip() for p in md.strip().split('\n\n') if p.strip() and not p.strip().startswith(('```', '|', '-', '<!--'))]
    return '\n\n'.join(paras[:2])

def layout(n):
    if n == 3:
        return [(0, 1.5), (3.5, 1.5), (7, 1.5)]
    if n == 2:
        return [(1, 1.5), (6, 1.5)]
    return [(0, 0.5), (3, 3), (5, 0.5), (7, 3)][:n] if n == 4 else [(0, 0.5), (2.5, 3), (4.5, 0.5), (6, 3), (7, 1)][:n]

def motion(title, spec, says):
    nodes = []
    parts = [p.rsplit(':', 1) for p in spec.split('|')]
    pos = layout(len(parts))
    for i, (label, icon) in enumerate(parts):
        nodes.append({'id': f'n{i}', 'label': label, 'icon': icon, 'x': pos[i][0], 'y': pos[i][1]})
    edges = [{'from': f'n{i}', 'to': f'n{i+1}'} for i in range(len(nodes) - 1)]
    says = list(says)[:len(edges)]
    while len(says) < len(edges):
        says.append(f"The result is {nodes[len(says)+1]['label'].lower()}.")
    steps = [{'say': s, 'flow': [[f'n{i}', f'n{i+1}']], 'glow': [f'n{i+1}']} for i, s in enumerate(says)]
    return {'title': title, 'nodes': nodes, 'edges': edges, 'steps': steps}

def md_specs(nid, concepts, cmd):
    """Specs written inside the lesson as HTML comments under each concept:
    <!-- flow: A:icon|B:icon|C:icon -->  <!-- say: one | two -->  <!-- ex: 0,2 -->  <!-- q: question | code with ___ | ans1/ans2 | hint -->"""
    specs = []
    for h in concepts:
        t = cmd[h]
        g = lambda k: (re.search(r'<!-- ' + k + r': (.*?) -->', t, re.S) or [None, ''])[1].strip()
        flow, say, ex, q = g('flow'), g('say'), g('ex'), g('q')
        assert flow, (nid, h, 'missing flow comment')
        exs = [int(x) for x in ex.split(',') if x.strip()]
        qq = None
        if q:
            a, b, c, d = [x.strip() for x in q.split(' | ')]
            qq = (a, b, [[x] for x in c.split('/')], d)
        specs.append((h, flow, [x.strip() for x in say.split(' | ')] if say else [], exs, qq))
    return specs

def write_script(nid, pages):
    # short video script (text only, not rendered into a video): one beat per page, no cap
    t = open(os.path.join(C, 'lessons', nid + '.md')).read()
    title = re.search(r'^title: "?(.+?)"?$', t, re.M).group(1)
    rows = []
    for i, p in enumerate(pages, 1):
        for s in p['motion']['steps'][:1]:
            rows.append(f"| {len(rows)+1} | {s['say']} | {p['title'].upper()[:22]} | The {p['motion']['nodes'][0]['label']} node lights up | diagram: {p['title']} | 5 |")
    sc = (f"---\nmodule: {nid[3:]}\ntitle: {title}\nlength: {len(rows)*5+10}\nhook_style: problem-first\ncharacter: Halima\n---\n\n"
          f"**Topic tag:** MODULE {nid[:2]} / {nid[3:].upper()}\n\n| # | VO line | Pill label | Visual | Screen asset | Sec |\n|---|---|---|---|---|---|\n"
          + '\n'.join(rows) + f"\n\n**Payoff line:** YOU CAN EXPLAIN IT, THEN YOU CAN FIX IT\n**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)\n"
          f"**Caption:** Module {nid[:2]} of the Study Hub: {title}.\n**On-screen terms:** {', '.join(p['title'].lower() for p in pages[:6])}\n**Motion notes:**\n- Each beat reuses the matching motion diagram from the module.\n")
    open(os.path.join(C, 'scripts', nid + '.md'), 'w').write(sc)

def main():
    import glob
    mdl = {os.path.basename(f)[:-3] for f in glob.glob(os.path.join(C, 'lessons', '*.md')) if int(os.path.basename(f)[:2]) >= 50}
    todo = dict(D)
    for nid in sorted(mdl):
        concepts, _, cmd = concept_headings(nid)
        todo[nid] = md_specs(nid, concepts, cmd)
    for nid, specs in todo.items():
        concepts, examples, cmd = concept_headings(nid)
        if len(concepts) > len(specs) and nid < '50':
            # hand-extended module: its extra pages were appended to content/extras by hand, so only rewrite the script
            pages = json.load(open(os.path.join(C, 'extras', nid + '.json')))['pages']
            write_script(nid, pages)
            continue
        assert len(concepts) == len(specs), (nid, len(concepts), len(specs))
        pages = []
        for h, (title, spec, says, exs, ex) in zip(concepts, specs):
            page = {'concept': h, 'title': title,
                    'examples': [examples[i] for i in exs],
                    'body': short_body(cmd[h]),
                    'motion': motion(title, spec, says),
                    'activity': 'Say it aloud in your own words, then try the matching example or lab.'}
            ex = ex or X.get((nid[:2], title))
            if ex:
                q, code, answers, hint = ex
                assert '___' in code, (nid, title)
                page['exercise'] = {'q': q, 'code': code, 'answers': answers, 'hint': hint}
            pages.append(page)
        json.dump({'pages': pages}, open(os.path.join(C, 'extras', nid + '.json'), 'w'), ensure_ascii=False, indent=1)
        write_script(nid, pages)
        print(nid, len(pages), 'pages')

if __name__ == '__main__':
    main()
