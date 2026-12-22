"""Accessibility check (WCAG 2 A/AA) with axe-core on key routes, light and dark.
Setup: npm i axe-core && pip install playwright. Serve the repo on :8765 first. Fails if any violation is found."""
import asyncio, json, collections
from playwright.async_api import async_playwright
axe=open('node_modules/axe-core/axe.min.js').read()
routes=['home','book','print/git','aws/the-seven-step-finish-line-for-every-aws-project','paths','path/devops','path/ultimate','setup','plan','plan/devsecops','cv/devsecops','share','reference','kubernetes','docker/layers-cache','system-design','system-design/caching','spec-driven-dev','spec-driven-dev/ears','secure-code/untrusted-input','docker/quiz','docker/labs','docker/exercises','cards','exams','exam/m-docker','certs','sandbox','sandbox/network','sandbox/flow','sandbox/review','sandbox/docs','placement/docker','k8s-by-hand','ai-engineering-path','ai-engineering-path/rag-systems','ai-backend-apis','ai-backend-apis/quiz','mlops-llmops/labs','ai-infrastructure','ai-security/exercises','real-world-projects','network-troubleshooting/path-of-a-url','verify/foundations/93/2026-12-11/ABCD-1234-EF56/Jude%20Thompson','learn/','learn/docker/','learn/docker/layers-cache.html','learn/intro/what-it-is.html','learn/system-design/caching.html','404.html']
routes=[r for r in routes if r.startswith(__import__('os').environ.get('ONLY',''))]
async def main():
    agg=collections.defaultdict(lambda:[0,set(),''])
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for theme in ['light','dark']:
            pg=await b.new_page(viewport={'width':1280,'height':900}, color_scheme=theme)
            for r in routes:
                await pg.goto(__import__('os').environ.get('BASE','http://localhost:8765/')+('' if r.startswith(('learn/','404')) else '#')+r); await pg.wait_for_timeout(1800)
                await pg.evaluate(axe)
                res=await pg.evaluate("axe.run({runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,ex:v.nodes[0].html.slice(0,110),sel:v.nodes[0].target.join(' ')})))")
                for v in res:
                    k=(v['id'],theme); a=agg[k]; a[0]+=v['n']; a[1].add(r); a[2]=v['help']+' | '+v['sel']+' | '+v['ex']
            await pg.close()
        await b.close()
    for (i,t),(n,rs,ex) in sorted(agg.items(), key=lambda x:-x[1][0]): print(t,i,n,len(rs),'routes\n   ',ex)
    print('WCAG A/AA violations:',len(agg))
    raise SystemExit(1 if agg else 0)
asyncio.run(main())
