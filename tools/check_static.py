#!/usr/bin/env python3
"""Check the pre-rendered pages: one h1, unique title, canonical, valid JSON-LD, working internal links,
sitemap entries that exist, robots.txt pointing at the sitemap. No browser needed."""
import json, re, sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, unquote

ROOT = Path(__file__).resolve().parent.parent
BASE = 'https://thesavvybyjude.github.io/devops-study-hub/'
bad = []


class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.h1 = 0; s.title = ''; s.in_title = False; s.links = []; s.ld = []; s.in_ld = False; s.canon = None; s.desc = None; s.main = 0; s.lang = None
    def handle_starttag(s, t, a):
        a = dict(a)
        if t == 'html': s.lang = a.get('lang')
        if t == 'h1': s.h1 += 1
        if t == 'main': s.main += 1
        if t == 'title': s.in_title = True
        if t == 'a' and a.get('href'): s.links.append(a['href'])
        if t == 'link' and a.get('rel') == 'stylesheet': s.links.append(a['href'])
        if t == 'link' and a.get('rel') == 'canonical': s.canon = a.get('href')
        if t == 'meta' and a.get('name') == 'description': s.desc = a.get('content')
        if t == 'script' and a.get('type') == 'application/ld+json': s.in_ld = True; s.ld.append('')
    def handle_endtag(s, t):
        if t == 'title': s.in_title = False
        if t == 'script': s.in_ld = False
    def handle_data(s, d):
        if s.in_title: s.title += d
        if s.in_ld: s.ld[-1] += d


def resolve(page, href):
    u = urlparse(href)
    if u.scheme or href.startswith(('#', 'mailto:')): return True
    p = unquote(u.path)
    t = (Path('/') / page.parent.relative_to(ROOT) / p) if not p.startswith('/') else Path(p)
    t = Path(*[x for x in __import__('os').path.normpath(str(t)).split('/') if x])
    f = ROOT / t if str(t) != '.' else ROOT
    if p.startswith('/devops-study-hub/'):
        f = ROOT / p[len('/devops-study-hub/'):]
    return f.is_file() or (f.is_dir() and (f / 'index.html').is_file())


pages = sorted((ROOT / 'learn').rglob('*.html')) + [ROOT / '404.html']
titles = {}
for pg in pages:
    s = P(); s.feed(pg.read_text(encoding='utf-8')); rel = pg.relative_to(ROOT)
    if s.lang != 'en': bad.append(f'{rel}: missing lang')
    if s.h1 != 1: bad.append(f'{rel}: {s.h1} h1')
    if s.main != 1: bad.append(f'{rel}: {s.main} main')
    if not s.title.strip(): bad.append(f'{rel}: empty title')
    if s.title in titles: bad.append(f'{rel}: duplicate title with {titles[s.title]}')
    titles[s.title] = rel
    if not s.desc or len(s.desc) < 40: bad.append(f'{rel}: weak description')
    if pg.name != '404.html' and not (s.canon and s.canon.startswith(BASE) and s.canon == BASE + str(rel).replace('index.html', '')):
        bad.append(f'{rel}: bad canonical {s.canon}')
    for j in s.ld:
        try: json.loads(j)
        except Exception as x: bad.append(f'{rel}: JSON-LD invalid ({x})')
    if pg.name != '404.html' and not s.ld: bad.append(f'{rel}: no JSON-LD')
    for h in s.links:
        if not resolve(pg, h): bad.append(f'{rel}: broken link {h}')
sm = (ROOT / 'sitemap.xml').read_text()
locs = re.findall(r'<loc>(.*?)</loc>', sm)
for l in locs:
    p = l[len(BASE):]
    f = ROOT / p
    if not (f.is_file() or (f.is_dir() and (f / 'index.html').is_file()) or p == ''): bad.append(f'sitemap: {l} has no file')
if len(set(locs)) != len(locs): bad.append('sitemap: duplicate URLs')
learn = {str(p.relative_to(ROOT)) for p in (ROOT / 'learn').rglob('*.html')}
missing = [x for x in learn if (BASE + x.replace('index.html', '')) not in locs]
if missing: bad.append(f'sitemap: {len(missing)} pages missing, e.g. {missing[0]}')
rb = (ROOT / 'robots.txt').read_text()
if 'Sitemap: ' + BASE + 'sitemap.xml' not in rb or 'Disallow: /' in re.sub(r'Disallow: /\S', '', rb): bad.append('robots.txt: sitemap line missing or site blocked')
idx = (ROOT / 'index.html').read_text()
for need in ['rel="canonical"', 'application/ld+json', 'og:image', 'twitter:card', '<noscript>']:
    if need not in idx: bad.append(f'index.html: missing {need}')
print(f'checked {len(pages)} static pages, {len(locs)} sitemap URLs, {len(bad)} problem(s)')
for b in bad[:25]: print(' -', b)
sys.exit(1 if bad else 0)
