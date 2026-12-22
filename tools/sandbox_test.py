#!/usr/bin/env python3
"""Drive each simulator in a real browser and check key behaviours. Needs the site served on :8765."""
import sys
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:8765/'
bad = []
def check(name, cond):
    print(('ok   ' if cond else 'FAIL ') + name)
    if not cond: bad.append(name)

def term(page, cmd):
    page.fill('.sbt input', cmd); page.press('.sbt input', 'Enter')
def out(page): return page.inner_text('.sbt .out')

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    def go(tab):
        pg.goto(BASE + '#sandbox'); pg.goto(BASE + '#sandbox/' + tab); pg.wait_for_selector('.sbx-body *', state='attached'); pg.wait_for_timeout(250)
    go('linux')
    term(pg, 'cat app.log | grep ERROR | wc -l'); check('linux pipe', out(pg).rstrip().endswith('2'))
    term(pg, 'mkdir -p proj/src'); term(pg, 'cd proj'); term(pg, 'echo hi > a.txt'); term(pg, 'cat a.txt'); term(pg, 'ls -l'); o = out(pg)
    check('linux redirect and ls', 'hi' in o and 'a.txt' in o)
    term(pg, 'rm nothere'); check('linux error', 'No such file' in out(pg))
    term(pg, 'grep --help'); check('linux --help', 'Usage' in out(pg))
    go('docker')
    term(pg, 'docker run -d --name web -p 8080:80 nginx'); term(pg, 'docker ps'); check('docker run and ps', 'web' in out(pg) and 'Up' in out(pg))
    term(pg, 'docker run -d --name web2 -p 8080:80 nginx'); check('docker port clash', 'already allocated' in out(pg))
    term(pg, 'docker stop web'); term(pg, 'docker rm web'); term(pg, 'docker run alpine echo hello'); check('docker echo', 'hello' in out(pg))
    go('k8s')
    term(pg, 'kubectl apply -f demo.yaml'); term(pg, 'kubectl get pods'); term(pg, 'kubectl get pods'); check('k8s pods running', out(pg).count('Running') >= 2)
    name = [l.split()[0] for l in out(pg).splitlines() if l.startswith('web-')][0]
    term(pg, 'kubectl delete pod ' + name); term(pg, 'kubectl get pods'); check('k8s replaces pod', name not in out(pg).split('deleted')[-1] and 'web-' in out(pg))
    term(pg, 'kubectl create deployment bad --image=ngnix'); term(pg, 'kubectl get pods'); check('k8s image error', 'ImagePullBackOff' in out(pg) or 'ErrImagePull' in out(pg))
    term(pg, 'kubectl set image deployment/bad bad=nginx'); term(pg, 'kubectl get pods'); term(pg, 'kubectl rollout status deployment/bad'); check('k8s fix', 'successfully rolled out' in out(pg))
    term(pg, 'helm install shop redis'); term(pg, 'helm list'); check('helm', 'shop' in out(pg))
    go('network')
    term(pg, 'curl http://shop.lab'); check('network dns fault', 'resolve' in out(pg))
    term(pg, 'cat /etc/resolv.conf'); term(pg, 'echo nameserver 10.0.2.53 > /etc/resolv.conf'); term(pg, 'curl http://shop.lab'); check('network dns fixed', 'Welcome to the shop' in out(pg))
    pg.click('button[data-f=firewall]'); term(pg, 'curl http://10.0.2.20'); check('network firewall timeout', 'timed out' in out(pg))
    term(pg, 'ssh server "sudo iptables -D INPUT -p tcp --dport 80 -j DROP"'); term(pg, 'curl http://shop.lab'); check('network firewall fixed', out(pg).rstrip().endswith('shop</html>'))
    pg.click('button[data-f=route]'); term(pg, 'ping 10.0.2.20'); check('network route fault', 'unreachable' in out(pg))
    term(pg, 'sudo ip route add default via 10.0.1.1'); term(pg, 'ping 10.0.2.20'); check('network route fixed', 'bytes from' in out(pg))
    term(pg, 'tcpdump -ni eth0'); term(pg, 'curl http://10.0.2.20'); check('network tcpdump', 'Flags [S]' in out(pg))
    go('git')
    for c in ['git init', 'git add .', 'git commit -m "first"', 'git checkout -b feature', 'write app.py print("feature")', 'git add .', 'git commit -m "f"', 'git checkout main', 'write app.py print("main")', 'git add .', 'git commit -m "m"', 'git merge feature']: term(pg, c)
    check('git conflict', 'CONFLICT' in out(pg))
    term(pg, 'write app.py print("both")'); term(pg, 'git add .'); term(pg, 'git commit -m "merge"'); term(pg, 'git log --oneline'); check('git resolve', out(pg).count('merge') >= 1)
    term(pg, 'ci run'); check('ci pass', 'PIPELINE PASSED' in out(pg))
    term(pg, 'write cfg.py password = "x"'); term(pg, 'git add .'); term(pg, 'git commit -m "oops"'); term(pg, 'ci run'); check('ci secret scan fails', 'FAILED' in out(pg).split('git add')[-1])
    go('flow'); pg.click('#auto'); t1 = pg.inner_text('#kst'); check('flow runs', 'Day 20' in t1)
    go('keys'); pg.wait_for_function("document.querySelector('#kq') && document.querySelector('#kq').innerText.length > 2"); check('keys question', len(pg.inner_text('#kq')) > 2)
    pg.fill('#ka', 'zzz'); pg.press('#ka', 'Enter'); check('keys feedback', 'Not quite' in pg.inner_text('#kfb'))
    go('review'); pg.wait_for_selector('#rq .op'); pg.click('#rq .op'); pg.wait_for_selector('#rnx'); check('review answer', 'Correct' in pg.inner_text('#rfb') or 'Not quite' in pg.inner_text('#rfb'))
    go('docs'); pg.fill('#df', 'grep'); check('docs filter', pg.locator('.dcard').count() >= 1)
    pg.goto(BASE + '#placement/docker'); pg.wait_for_selector('#pf'); check('placement renders 8 questions', pg.locator('#pf fieldset').count() == 8)
    pg.click('#pf button[type=submit]'); pg.wait_for_selector('.xres'); check('placement verdict', any(w in pg.inner_text('.xres') for w in ['Beginner', 'Intermediate', 'Experienced']))
    pg.goto(BASE + '#k8s-by-hand'); pg.wait_for_selector('.chips'); check('new module renders', 'Kubernetes by Hand' in pg.inner_text('h1'))
    pg.goto(BASE + '#k8s-by-hand/' + pg.evaluate("document.querySelector('.tile').getAttribute('href').split('/')[1]")); pg.wait_for_selector('h1'); check('new concept page renders', len(pg.inner_text('main')) > 300)
    check('no console errors', not errs)
    if errs: print(errs[:5])
    b.close()
print('ALL PASSED' if not bad else 'FAILED: ' + ', '.join(bad)); sys.exit(1 if bad else 0)
