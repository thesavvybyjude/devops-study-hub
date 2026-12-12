"""End-to-end test of the exam and certificate system. Serve the repo on :8765 first.
Checks: hub renders, a module exam can be passed and failed, a certificate exam issues a certificate, the verify page accepts it and
rejects a tampered copy, resume and time-out work, practice mode explains, and the exported results re-import."""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
import glob
NMOD=len(glob.glob("content/lessons/*.md"))
B=os.environ.get('BASE','http://localhost:8765/')
bank={q['i']:q for q in json.load(open('data/exam-bank.json'))}
norm=lambda s: re.sub(r'\s+',' ',s.replace('`','')).strip()
right={}; wrong={}
for q in bank.values():
    right[norm(q['q'])]=norm(q['o'][q['a']]); wrong.setdefault(norm(q['q']),[norm(o) for k,o in enumerate(q['o']) if k!=q['a']])
fails=[]
def check(c,msg):
    print(('ok   ' if c else 'FAIL ')+msg)
    if not c: fails.append(msg)
async def answer_all(pg,good=True,n=None):
    total=int(re.search(r'of (\d+)',await pg.inner_text('.xq')).group(1))
    for i in range(total):
        qtext=norm(await pg.inner_text('#qh'))
        ops=await pg.query_selector_all('#qc .op')
        texts=[norm(re.sub(r'^[A-D]\s','',await o.inner_text())) for o in ops]
        want=right[qtext]; idx=next((k for k,t in enumerate(texts) if t==want),None)
        if idx is None: raise Exception('no match for '+qtext[:60]+' | '+str(texts)[:100])
        if not good: idx=(idx+1)%len(ops)
        if n is not None and i>=n: break
        await ops[idx].click()
        if i<total-1: await pg.click('#nx')
    return total
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':1280,'height':900}, accept_downloads=True); pg=await ctx.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.on('dialog',lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(B+'#exams'); await pg.wait_for_selector('.xcard')
        check(await pg.locator('.xcard').count()==8,'hub shows 8 certificate cards')
        check(await pg.locator('.tw >> nth=0').locator('tbody tr').count()==NMOD,'hub lists every module exam')
        check('Locked' in await pg.inner_text('.xcard:last-child'),'capstone is locked at the start')
        # module exam: pass
        await pg.goto(B+'#exam/m-docker'); await pg.click('#go'); await pg.wait_for_selector('#qh')
        check(await pg.locator('#xt').count()==1,'timer shown in exam mode')
        total=await answer_all(pg); check(total==10,'module exam has 10 questions')
        await pg.click('#sub'); await pg.wait_for_selector('.xres')
        check('100%' in await pg.inner_text('.xres') and 'You passed' in await pg.inner_text('.xres'),'all-correct module exam passes at 100%')
        check(await pg.locator('.xrev').count()==10,'results review lists every question')
        # module exam: fail with all wrong
        await pg.goto(B+'#exam/m-git'); await pg.click('#go'); await pg.wait_for_selector('#qh'); await answer_all(pg,False); await pg.click('#sub'); await pg.wait_for_selector('.xres')
        t=await pg.inner_text('.xres'); check('0%' in t and 'Not passed' in t,'all-wrong exam fails'); check('Revise these first' in await pg.inner_text('main'),'weak-module report shown')
        st=await pg.evaluate("JSON.parse(localStorage.getItem('dsh-exams'))"); check(st['m-docker']['passed'] and not st['m-git']['passed'] and st['m-git']['attempts'][0]['pct']==0,'results saved per exam')
        # practice mode explains and is not recorded
        await pg.goto(B+'#exam/m-linux'); await pg.click('#pr'); await pg.wait_for_selector('#qh'); await pg.click('#qc .op >> nth=0')
        check(await pg.locator('.why').count()==1,'practice mode shows the explanation at once'); check(await pg.locator('#xt').count()==0,'no timer in practice mode')
        await pg.goto(B+'#exams'); st=await pg.evaluate("JSON.parse(localStorage.getItem('dsh-exams'))"); check('m-linux' not in st,'practice attempts are not recorded')
        # resume
        await pg.goto(B+'#exam/foundations'); await pg.click('#go'); await pg.wait_for_selector('#qh'); await answer_all(pg,True,3)
        await pg.goto(B+'#home'); await pg.reload(); await pg.goto(B+'#exam/foundations'); await pg.wait_for_selector('#qh')
        check('resumed' in await pg.inner_text('.xbar'),'exam resumes after leaving'); check('3 / 30' in await pg.inner_text('#xa') or '4 / 30' in await pg.inner_text('#xa'),'answers are kept on resume')
        # time-out auto-submits
        await pg.evaluate("()=>{const l=JSON.parse(localStorage.getItem('dsh-exam-live'));l.deadline=Date.now()-1000;localStorage.setItem('dsh-exam-live',JSON.stringify(l))}")
        await pg.reload(); await pg.wait_for_selector('.xres'); check('time ran out' in await pg.inner_text('.xres'),'expired exam is submitted automatically')
        # full certificate exam, pass, issue
        await pg.goto(B+'#exams'); await pg.goto(B+'#exam/foundations'); await pg.click('#go'); await pg.wait_for_selector('#qh'); total=await answer_all(pg); check(total==30,'foundations exam has 30 questions')
        await pg.click('#sub'); await pg.wait_for_selector('.xres'); check('You passed' in await pg.inner_text('.xres'),'certificate exam passes')
        await pg.fill('#nm','Test Learner'); await pg.click('#iss'); await pg.wait_for_selector('.cprev svg')
        svg=await pg.inner_html('.cprev'); check('Test Learner' in svg and 'DevOps Foundations' in svg and 'Not an accredited' in svg,'certificate shows name, title and the not-accredited line')
        async with pg.expect_download() as d: await pg.click('[data-a=png]')
        dl=await d.value; path=await dl.path(); check(os.path.getsize(path)>20000 and open(path,'rb').read(4)==b'\x89PNG','PNG download works')
        # verify link round trip
        c=await pg.evaluate("JSON.parse(localStorage.getItem('dsh-certs')).foundations")
        url=f"{B}#verify/foundations/{c['score']}/{c['date']}/{c['code']}/{'Test%20Learner'}"
        await pg.goto(url); await pg.wait_for_selector('#vr .xnote'); check('Consistent' in await pg.inner_text('#vr'),'verify accepts the real certificate')
        await pg.goto(f"{B}#verify/foundations/{min(100,c['score']+1) if c['score']<100 else 99}/{c['date']}/{c['code']}/Test%20Learner"); await pg.wait_for_selector('#vr .xnote'); check('Does not match' in await pg.inner_text('#vr'),'verify rejects a changed score')
        await pg.goto(f"{B}#verify/foundations/{c['score']}/{c['date']}/{c['code']}/Someone%20Else"); await pg.wait_for_selector('#vr .xnote'); check('Does not match' in await pg.inner_text('#vr'),'verify rejects a changed name')
        # export / import
        await pg.goto(B+'#certs'); await pg.wait_for_selector('#exp')
        async with pg.expect_download() as d: await pg.click('#exp')
        ex=json.load(open(await (await d.value).path())); check(ex['v']==1 and 'foundations' in ex['certs'],'export contains the certificate')
        await pg.evaluate("localStorage.removeItem('dsh-certs')"); await pg.reload(); await pg.wait_for_selector('#imp',state='attached')
        await pg.set_input_files('#imp',files=[{'name':'r.json','mimeType':'application/json','buffer':json.dumps(ex).encode()}]); await pg.wait_for_selector('.cprev svg'); check(True,'import restores the certificate')
        bad=json.loads(json.dumps(ex)); bad['certs']['foundations']['score']=1
        await pg.evaluate("localStorage.removeItem('dsh-certs')"); await pg.reload(); await pg.wait_for_selector('#imp',state='attached')
        await pg.set_input_files('#imp',files=[{'name':'r.json','mimeType':'application/json','buffer':json.dumps(bad).encode()}]); await pg.wait_for_timeout(500)
        check(await pg.locator('.cprev svg').count()==0,'import refuses a tampered certificate')
        # capstone unlocks only after all five
        await pg.goto(B+'#exams'); await pg.wait_for_selector('.xcard'); check('Locked' in await pg.inner_text('.xcard:last-child'),'capstone still locked with one certificate')
        # capstone: unlock by recording the five prerequisite passes, then pass with 60 questions
        await pg.evaluate("()=>{const r=JSON.parse(localStorage.getItem('dsh-exams'));for(const k of ['foundations','delivery','devsecops','ai-native','design'])r[k]={best:90,passed:true,attempts:[{t:'2026-12-11',pct:90,right:1,n:1,pass:true,secs:1}]};localStorage.setItem('dsh-exams',JSON.stringify(r))}")
        await pg.goto(B+'#home'); await pg.goto(B+'#exams'); await pg.wait_for_selector('.xcard'); check('Locked' not in await pg.inner_text('.xcard:last-child'),'capstone unlocks after the five certificate exams')
        await pg.goto(B+'#exam/engineer'); await pg.click('#go'); await pg.wait_for_selector('#qh'); total=await answer_all(pg); check(total==60,'capstone has 60 questions')
        await pg.click('#sub'); await pg.wait_for_selector('.xres'); check('You passed' in await pg.inner_text('.xres'),'capstone passes')
        await pg.screenshot(path='/tmp/shot-results.png')
        check(not errs,'no console or page errors: '+'; '.join(errs[:3]))
        await b.close()
    print('\n'+('ALL PASSED' if not fails else f'{len(fails)} FAILED'))
    sys.exit(1 if fails else 0)
asyncio.run(main())
