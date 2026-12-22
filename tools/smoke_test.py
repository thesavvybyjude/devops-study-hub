"""Browser smoke test: opens every route of the site and checks it renders.
Usage: python3 tools/smoke_test.py [shard shards]   (serve the repo first: python3 -m http.server 8765)
Needs: pip install playwright && playwright install chromium"""
import asyncio, json, sys, re
from playwright.async_api import async_playwright
import os
B=os.environ.get('BASE','http://localhost:8765/')
I=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','index.json')))
routes=['home','paths']+['path/'+x['id'] for x in json.load(open('content/paths.json'))['paths']]+['path/ultimate','setup','plan','plan/devops','plan/career','cv/devops','cv/ultimate','cv/career','reference','labs','cards','library','glossary','glossary/shift-left','book','search','share','exams','certs','verify','exam/foundations','exam/engineer','exam/m-docker','sandbox','sandbox/docker','sandbox/k8s','sandbox/network','sandbox/git','sandbox/flow','sandbox/keys','sandbox/review','sandbox/docs','placement/docker','placement/k8s-by-hand']
meta={}
GSLUGS={g['slug'] for g in json.load(open('data/glossary.json'))}
for m in I:
    M=json.load(open(f"data/{m['id']}.json"))
    routes.append(m['id']); meta[m['id']]=('mod',M)
    for p in M['pages']: routes.append(f"{m['id']}/{p['slug']}"); meta[f"{m['id']}/{p['slug']}"]=('page',p)
    for k in ['labs','exercises','quiz','interview','mistakes','cheatsheet','share']+(['video'] if m.get('script') else [])+(['examples'] if m.get('more') else []): routes.append(f"{m['id']}/{k}")
only=os.environ.get('ONLY')
if only: routes=[r for r in routes if r.split('/')[0] in only.split(',')]
part=int(sys.argv[1]) if len(sys.argv)>1 else 0; n=int(sys.argv[2]) if len(sys.argv)>2 else 1; routes=routes[part::n]
async def main():
    bad=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':900})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
        for r in routes:
            errs.clear()
            await pg.goto(B+'#'+r); await pg.wait_for_timeout(700)
            try: await pg.wait_for_function("()=>!document.querySelector('#main')?.innerText.match(/Loading[^.]{0,40}…/)",timeout=5000)
            except Exception: errs.append('stuck loading')
            await pg.wait_for_timeout(500)
            info=await pg.evaluate("""()=>({h1:document.querySelector('main h1')?.textContent||'',txt:document.querySelector('main').innerText.length,
              mer:document.querySelectorAll('.mer').length,merSvg:document.querySelectorAll('.mer svg').length,
              mo:document.querySelectorAll('.mo').length,moSvg:document.querySelectorAll('.mo svg').length,
              ex:document.querySelectorAll('.exer').length,ow:document.documentElement.scrollWidth>innerWidth,
              fail:/Could not load|Can't load/.test(document.querySelector('main').innerText),
              links:[...document.querySelectorAll('main a[href^="#"]')].map(a=>a.getAttribute('href').slice(1))})""")
            probs=[]
            if not info['h1']: probs.append('no h1')
            if info['txt']<150 and r!='search': probs.append('almost empty')
            if info['fail']: probs.append('load failure')
            if info['ow']: probs.append('horizontal overflow')
            if info['mer']!=info['merSvg']: probs.append(f"mermaid {info['merSvg']}/{info['mer']}")
            if info['mo']!=info['moSvg']: probs.append(f"motion {info['moSvg']}/{info['mo']}")
            k=meta.get(r)
            if k and k[0]=='page':
                if k[1].get('motion') and info['mo']==0: probs.append('expected motion missing')
                if info['ex']==0: probs.append('no exercise')
            await pg.set_viewport_size({'width':360,'height':780}); await pg.wait_for_timeout(120)
            if await pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth+1"): probs.append('horizontal overflow on a phone')
            await pg.set_viewport_size({'width':1280,'height':900})
            if errs: probs.append('errors: '+'; '.join(errs[:2]))
            bad_links=[l for l in info['links'] if l and l.split('/')[0] not in ['home','paths','path','setup','plan','cv','reference','labs','cards','library','search','share','exams','exam','certs','verify','sandbox','placement','glossary','book','print'] and l.split('/')[0] not in [m['id'] for m in I]] + [l for l in info['links'] if l.startswith('glossary/') and l.split('/',1)[1] not in GSLUGS]
            if bad_links: probs.append('bad links '+str(bad_links[:3]))
            if probs: bad.append((r,probs))
        await b.close()
    # the animation counter counts nested icons: only a missing animation is a failure
    bad=[(r,[p for p in ps if not (p.startswith('motion ') and int(p.split()[1].split('/')[0])>=int(p.split('/')[1]))]) for r,ps in bad]
    bad=[(r,ps) for r,ps in bad if ps]
    print(json.dumps({'checked':len(routes),'problems':bad}))
    sys.exit(1 if bad else 0)
asyncio.run(main())
