#!/usr/bin/env python3
"""Pre-render every module and concept page as plain static HTML under learn/.

Why: the app is a hash-routed single page app, so search engines and AI crawlers
see an empty shell. These pages carry the same lesson text as real HTML, with a
title, description, canonical URL, JSON-LD and links, and point people to the
interactive version. Output is deterministic (no timestamps from git), so CI can
rebuild it and fail on a diff.

Writes: learn/**.html, sitemap.xml, robots.txt, llms.txt, 404.html
Usage:  python3 tools/prerender.py
"""
import json, html, re, shutil, sys
from pathlib import Path
import markdown

ROOT = Path(__file__).resolve().parent.parent
BASE = 'https://thesavvybyjude.github.io/devops-study-hub/'
REPO = 'https://github.com/thesavvybyjude/devops-study-hub'
AUTHOR = 'Jude Thompson'
UPDATED = (ROOT / 'content' / 'updated.txt').read_text().strip() if (ROOT / 'content' / 'updated.txt').exists() else '2026-12-12'
SITE = 'Digital Study Hub'
MD = markdown.Markdown(extensions=['fenced_code', 'tables', 'sane_lists'])
e = html.escape


IDS = {m['id'] for m in json.loads((Path(__file__).resolve().parent.parent / 'data' / 'index.json').read_text())}


def md(s):
    MD.reset()
    # scrollable code blocks must be reachable by keyboard (WCAG 2.1.1)
    # in-app links (#docker, #docker/compose) become links between the static pages
    h = re.sub(r'href="#([a-z0-9-]+)(?:/([a-z0-9-]+))?"', lambda m: f'href="../{m[1]}/{m[2] + ".html" if m[2] else ""}"' if m[1] in IDS else m[0], MD.convert(s or ''))
    return h.replace('<pre>', '<pre tabindex="0">')


def plain(s, n=155):
    s = re.sub(r'\[([^\]]+)\]\([^)]*\)', r'\1', s or '')
    t = re.sub(r'[`*_#>\[\]]', '', re.sub(r'\s+', ' ', s or '')).strip()
    if len(t) <= n:
        return t
    cut = t[:n].rsplit(' ', 1)[0].rstrip(',;:')
    return cut + '…'


def jsonld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False).replace('</', '<\\/') + '</script>'


CSS = '<link rel="stylesheet" href="{up}assets/static.css">'


def head(title, desc, path, up, extra=''):
    url = BASE + path
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#14609f" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0e1116" media="(prefers-color-scheme: dark)">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="{SITE}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}docs/social-preview.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{BASE}docs/social-preview.png">
<meta name="author" content="{AUTHOR}">
<link rel="icon" href="{up}icons/icon-192.png">
{CSS.format(up=up)}
{extra}
</head>
'''


def chrome(up, body, here=''):
    return f'''<body>
<a class="skip" href="#main">Skip to content</a>
<header class="bar"><a class="brand" href="{up}"><i>∞</i> {SITE}</a>
<nav aria-label="Main"><a href="{up}learn/">All modules</a><a href="{up}#setup">Setup</a><a href="{up}#plan">Study plan</a><a href="{up}learn/glossary/">Glossary</a><a href="{up}#exams">Exams</a><a href="{up}#sandbox">Sandbox</a></nav></header>
<main id="main">
{body}
</main>
<footer>{SITE} · free and open source (MIT code, CC BY lessons) · by {e(AUTHOR)} · updated {UPDATED} · <a href="{REPO}">Source on GitHub</a> · <a href="{REPO}/issues/new/choose">Report a mistake</a></footer>
<script src="{up}assets/config.js"></script><script src="{up}assets/count.js" defer></script>
</body>
</html>
'''


def crumbs(items):
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': BASE + p} for i, (n, p) in enumerate(items)]}


def motion_line(m):
    if not isinstance(m, dict):
        return ''
    labels = [n.get('label') for n in m.get('nodes', []) if n.get('label')]
    if len(labels) < 2:
        return ''
    return f'<p class="flow"><b>The animation shows:</b> {e(" → ".join(labels))}. Open the interactive page to watch it move.</p>'


def main():
    idx = json.load(open(ROOT / 'data' / 'index.json'))
    out = ROOT / 'learn'
    if out.exists():
        shutil.rmtree(out)
    out.mkdir()
    urls = [('', 1.0), ('learn/', 0.9)]
    llms = [f'# {SITE}', '', "> A free study hub with learning paths for DevOps, DevSecOps and AI engineering, individual tracks (system design, spec-driven development and more) and one ultimate path: short pages, animated diagrams, exercises, labs, quizzes, timed exams and in-browser sandbox simulators.", '',
            f'Source: {REPO}  ·  Author: {AUTHOR}  ·  Last updated: {UPDATED}', '', '## Modules', '']
    flat = []
    mods = {}
    for m in idx:
        M = json.load(open(ROOT / 'data' / f'{m["id"]}.json'))
        mods[m['id']] = M
        for p in M['pages']:
            flat.append((m, M, p))
    # --- concept pages
    for n, (m, M, p) in enumerate(flat):
        path = f'learn/{m["id"]}/{p["slug"]}.html'
        title = f'{p["heading"] or p["title"]} · {m["title"]} · {SITE}'
        desc = plain(p.get('concept') or p.get('body'))
        parts = [f'<nav class="crumb" aria-label="Breadcrumb"><a href="../">Modules</a> › <a href="./">{e(m["title"])}</a></nav>',
                 f'<article><h1>{e(p["heading"] or p["title"])}</h1>',
                 f'<p class="meta">{e(m["level"])} · by {e(AUTHOR)} · updated {UPDATED}</p>']
        L = p.get('layers') or {}
        if p.get('summary') or p.get('objectives'):
            parts.append(f'<section class="glance"><p><b>At a glance</b> · about {p.get("mins", 5)} min</p><p>{e(p.get("summary", ""))}</p>' +
                         (('<p><b>After this page you can:</b></p><ul>' + ''.join(f'<li>{e(o)}</li>' for o in p['objectives']) + '</ul>') if p.get('objectives') else '') + '</section>')
        if p.get('video'):
            parts.append(f'<p class="cta"><a class="btn" href="https://www.youtube.com/watch?v={p["video"]}" rel="noopener">▶ Watch this lesson</a></p>')
        if L.get('simple'):
            parts.append(f'<div class="layer l1"><b class="t">In plain words</b>{md(L["simple"])}</div>')
        if p.get('concept'):
            parts.append(f'<div class="lead">{md(p["concept"])}</div>')
        if p.get('body'):
            parts.append(md(p['body']))
        if L.get('deep'):
            parts.append(f'<div class="layer l3"><b class="t">Under the hood</b>{md(L["deep"])}</div>')
        parts.append(motion_line(p.get('motion')))
        ex = p.get('examples') or []
        if ex:
            parts.append('<h2>Commands and examples</h2>')
            for x in ex:
                parts.append(f'<h3>{e(x.get("h", ""))}</h3>{md(x.get("md", ""))}')
        if p.get('activity'):
            parts.append(f'<h2>Try it</h2>{md(p["activity"])}')
        q = p.get('exercise')
        if q:
            parts.append(f'<h2>Exercise</h2><p>{e(q["q"])}</p><pre tabindex="0"><code>{e(q["code"])}</code></pre><p class="hint">Hint: {e(q["hint"])}</p>')
        cy = p.get('cyu')
        if cy:
            parts.append('<section class="cyu"><h2>Check your understanding</h2>' + f'<p>{e(cy["q"])}</p><ul>' +
                         ''.join(f'<li>{e(o["t"])}<details><summary>Why?</summary><p>{"Correct. " if o["ok"] else "Not this one. "}{e(o["why"])}</p></details></li>' for o in cy['options']) + '</ul></section>')
        if p.get('terms'):
            parts.append('<section class="terms"><h2>Key terms</h2><ul>' + ''.join(f'<li><a href="../glossary/#{re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")}">{e(t)}</a></li>' for t in p['terms']) + '</ul></section>')
        i = n
        prev = flat[i - 1] if i else None
        nxt = flat[i + 1] if i + 1 < len(flat) else None
        nav = '<nav class="pn" aria-label="Previous and next">'
        nav += (f'<a rel="prev" href="{"../" + prev[0]["id"] + "/" if prev[0]["id"] != m["id"] else ""}{prev[2]["slug"]}.html">❮ {e(prev[2]["title"])} · {prev[2].get("mins", 5)} min</a>' if prev else '<span></span>')
        nav += (f'<a rel="next" href="{"../" + nxt[0]["id"] + "/" if nxt[0]["id"] != m["id"] else ""}{nxt[2]["slug"]}.html">{e(nxt[2]["title"])} · {nxt[2].get("mins", 5)} min ❯</a>' if nxt else '<span></span>')
        nav += '</nav>'
        parts.append(f'<p class="cta"><a class="btn" href="../../#{m["id"]}/{p["slug"]}">Open the interactive version</a> with animation, fill-in exercise, quiz and progress tracking.</p>')
        parts.append(nav + '</article>')
        ld = [{'@context': 'https://schema.org', '@type': 'LearningResource', 'name': p['heading'] or p['title'], 'description': desc,
               'url': BASE + path, 'inLanguage': 'en', 'isAccessibleForFree': True, 'educationalLevel': m['level'],
               'learningResourceType': 'tutorial', 'dateModified': UPDATED,
               'author': {'@type': 'Person', 'name': AUTHOR}, 'license': 'https://creativecommons.org/licenses/by/4.0/',
               'isPartOf': {'@type': 'Course', 'name': m['title'], 'url': BASE + f'learn/{m["id"]}/'}},
              crumbs([(SITE, ''), ('Modules', 'learn/'), (m['title'], f'learn/{m["id"]}/'), (p['title'], path)])]
        if p.get('video'):
            ld.append({'@context': 'https://schema.org', '@type': 'VideoObject', 'name': p['title'], 'description': p.get('summary') or desc, 'uploadDate': M['videoDate'],
                       'thumbnailUrl': f'https://i.ytimg.com/vi/{p["video"]}/hqdefault.jpg', 'embedUrl': f'https://www.youtube-nocookie.com/embed/{p["video"]}'})
        d = out / m['id']
        d.mkdir(exist_ok=True)
        (ROOT / path).write_text(head(title, desc, path, '../../', ''.join(jsonld(x) for x in ld)) + chrome('../../', '\n'.join(parts)), encoding='utf-8')
        urls.append((path, 0.6))
    # --- module pages
    for m in idx:
        M = mods[m['id']]
        path = f'learn/{m["id"]}/'
        desc = plain(m['summary'])
        parts = [f'<nav class="crumb" aria-label="Breadcrumb"><a href="../">Modules</a> › {e(m["group"])}</nav>',
                 f'<article><h1>{e(m["title"])}</h1>',
                 f'<p class="meta">{e(m["level"])} · about {e(m["time"])} · {len(M["pages"])} short pages · by {e(AUTHOR)} · updated {UPDATED}</p>',
                 f'<div class="lead">{md(m["summary"])}</div>']
        if M.get('overview'):
            parts.append(f'<h2>Overview</h2>{md(M["overview"])}')
        if M.get('why'):
            parts.append(f'<h2>Why it matters</h2>{md(M["why"])}')
        parts.append('<h2>Pages in this module</h2><ol class="toc">' + ''.join(f'<li><a href="{p["slug"]}.html">{e(p["title"])}</a></li>' for p in M['pages']) + '</ol>')
        qa = (M.get('qa') or [])[:8]
        if qa:
            parts.append('<h2>Common questions</h2>' + ''.join(f'<details><summary>{e(q[0])}</summary>{md(q[1])}</details>' for q in qa))
        parts.append(f'<p class="cta"><a class="btn" href="../../#{m["id"]}">Open the interactive module</a> with labs, exercises, a quiz, a cheat sheet and the timed exam.</p></article>')
        ld = [{'@context': 'https://schema.org', '@type': 'Course', 'name': m['title'], 'description': desc, 'url': BASE + path,
               'provider': {'@type': 'Person', 'name': AUTHOR}, 'inLanguage': 'en', 'isAccessibleForFree': True,
               'educationalLevel': m['level'], 'numberOfCredits': 0, 'dateModified': UPDATED,
               'hasPart': [{'@type': 'LearningResource', 'name': p['title'], 'url': BASE + f'learn/{m["id"]}/{p["slug"]}.html'} for p in M['pages']]},
              crumbs([(SITE, ''), ('Modules', 'learn/'), (m['title'], path)])]
        if qa:
            ld.append({'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
                {'@type': 'Question', 'name': q[0], 'acceptedAnswer': {'@type': 'Answer', 'text': plain(q[1], 600)}} for q in qa]})
        (ROOT / path / 'index.html').write_text(head(f'{m["title"]} · {SITE}', desc, path, '../../', ''.join(jsonld(x) for x in ld)) + chrome('../../', '\n'.join(parts)), encoding='utf-8')
        urls.append((path, 0.8))
        llms.append(f'- [{m["title"]}]({BASE}{path}): {plain(m["summary"], 140)}')
    # --- learn index
    groups = {}
    for m in idx:
        groups.setdefault(m['group'], []).append(m)
    parts = ['<article><h1>All modules</h1>', f'<p class="lead">{len(idx)} modules and {len(flat)} short pages, from Linux and Git to Kubernetes, DevSecOps and AI-native security. Each page is plain HTML here; the interactive site adds animated diagrams, exercises, labs, quizzes, exams and a sandbox.</p>']
    for g, ms in groups.items():
        parts.append(f'<h2>{e(g)}</h2><ul class="mods">' + ''.join(f'<li><a href="{m["id"]}/">{e(m["title"])}</a> <span>{e(m["level"])} · {len(mods[m["id"]]["pages"])} pages</span></li>' for m in ms) + '</ul>')
    parts.append('<p class="cta"><a class="btn" href="../">Open the interactive course</a></p></article>')
    ldx = [{'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': f'All modules · {SITE}', 'url': BASE + 'learn/', 'isAccessibleForFree': True,
            'hasPart': [{'@type': 'Course', 'name': m['title'], 'url': BASE + f'learn/{m["id"]}/'} for m in idx]}, crumbs([(SITE, ''), ('Modules', 'learn/')])]
    (out / 'index.html').write_text(head(f'All modules · {SITE}', f'{len(idx)} free DevOps, DevSecOps and AI-native security modules with {len(flat)} short pages.', 'learn/', '../', ''.join(jsonld(x) for x in ldx)) + chrome('../', '\n'.join(parts)), encoding='utf-8')
    # --- learning paths: one plain-HTML page listing every path with links to its modules
    pj = json.load(open(ROOT / 'data' / 'paths.json')); titles = {m['id']: m['title'] for m in idx}
    allp = pj['paths'] + [pj['ultimate']]
    pp = ['<article><h1>Learning paths</h1>', f'<p class="lead">Pick a path: DevOps, DevSecOps, AI engineering, individual tracks such as system design and spec-driven development, or the ultimate path with all {len(idx)} modules. Each path has modules, labs, exercises, sandbox simulators, exams and certificates in the interactive site.</p>']
    for pa in allp:
        pp.append(f'<h2>{e(pa["title"])}</h2><p>{e(pa["tag"])}. {e(pa["who"])}</p>')
        for st in pa['stages']:
            pp.append(f'<h3>{e(st["t"])}</h3><ul class="mods">' + ''.join(f'<li><a href="../{mid}/">{e(titles[mid])}</a></li>' for mid in st['m']) + '</ul>')
    pp.append('<p class="cta"><a class="btn" href="../../">Open the interactive study hub</a></p></article>')
    (out / 'paths').mkdir(exist_ok=True)
    (out / 'paths' / 'index.html').write_text(head(f'Learning paths · {SITE}', f'{len(allp)} learning paths: DevOps, DevSecOps, AI engineering, system design, spec-driven development and the ultimate path.', 'learn/paths/', '../../', jsonld({'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': f'Learning paths · {SITE}', 'url': BASE + 'learn/paths/', 'isAccessibleForFree': True}) + jsonld(crumbs([(SITE, ''), ('Paths', 'learn/paths/')]))) + chrome('../../', '\n'.join(pp)), encoding='utf-8')
    urls.append(('learn/paths/', 0.9))
    # --- glossary: one plain-HTML page with an anchor per term
    gl = json.load(open(ROOT / 'data' / 'glossary.json'))
    gp = ['<article><h1>Glossary</h1>', f'<p class="lead">{len(gl)} key terms in plain words, with the lesson pages that use them.</p><dl>']
    for g in gl:
        used = ', '.join(f'<a href="../{mid}/{sl}.html">{e(t)}</a>' for mid, sl, t in g['pages'])
        gp.append(f'<dt id="{g["slug"]}">{e(g["term"])}</dt><dd>{e(g["def"])}<br><small>Used on: {used}</small></dd>')
    gp.append('</dl><p class="cta"><a class="btn" href="../../#glossary">Open the interactive glossary</a></p></article>')
    (out / 'glossary').mkdir(exist_ok=True)
    (out / 'glossary' / 'index.html').write_text(head(f'Glossary · {SITE}', f'{len(gl)} key terms from DevOps, DevSecOps and machine learning, defined in plain words.', 'learn/glossary/', '../../', jsonld({'@context': 'https://schema.org', '@type': 'DefinedTermSet', 'name': f'{SITE} glossary', 'url': BASE + 'learn/glossary/', 'hasDefinedTerm': [{'@type': 'DefinedTerm', 'name': g['term'], 'description': g['def']} for g in gl]}) + jsonld(crumbs([(SITE, ''), ('Modules', 'learn/'), ('Glossary', 'learn/glossary/')]))) + chrome('../../', '\n'.join(gp)), encoding='utf-8')
    urls.append(('learn/glossary/', 0.7))
    # --- sitemap, robots, llms, 404
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f'<url><loc>{BASE}{u}</loc><lastmod>{UPDATED}</lastmod><priority>{pr}</priority></url>' for u, pr in urls]
    sm.append('</urlset>')
    (ROOT / 'sitemap.xml').write_text('\n'.join(sm) + '\n', encoding='utf-8')
    bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'CCBot']
    rb = ['# Everything here is public course material. Crawlers, search engines and AI assistants are welcome.', 'User-agent: *', 'Allow: /', '']
    rb += [f'User-agent: {b}\nAllow: /\n' for b in bots]
    rb += [f'Sitemap: {BASE}sitemap.xml']
    (ROOT / 'robots.txt').write_text('\n'.join(rb) + '\n', encoding='utf-8')
    llms += ['', '## Learning paths', f'- [All learning paths]({BASE}learn/paths/): ' + '; '.join(pa['title'] for pa in allp)]
    llms += ['', '## Glossary', f'- [Glossary]({BASE}learn/glossary/): {len(gl)} key terms in plain words']
    llms += ['', '## Also', f'- [Study plan, setup, exams, sandbox simulators](' + BASE + '): the interactive app (needs JavaScript).', f'- [Source code and lesson files]({REPO})']
    (ROOT / 'llms.txt').write_text('\n'.join(llms) + '\n', encoding='utf-8')
    nf = head(f'Page not found · {SITE}', 'That page does not exist. Start from the module list.', '404.html', '/devops-study-hub/').replace('<meta property="og:type" content="article">', '<meta property="og:type" content="website">') + chrome('/devops-study-hub/', f'<article><h1>Page not found</h1><p>That address does not exist. Lesson links look like <code>learn/intro/what-it-is.html</code>.</p><p class="cta"><a class="btn" href="/devops-study-hub/learn/">Browse all modules</a> <a class="btn" href="/devops-study-hub/">Open the course</a></p></article>')
    nf = nf.replace('<link rel="canonical" href="' + BASE + '404.html">', '<meta name="robots" content="noindex">')
    (ROOT / '404.html').write_text(nf, encoding='utf-8')
    print(f'prerendered {len(flat)} concept pages, {len(idx)} module pages, sitemap with {len(urls)} URLs')


if __name__ == '__main__':
    sys.exit(main())
