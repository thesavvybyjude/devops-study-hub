"""one notes file -> scenes.txt + thumbnail copy.txt. '=' lines are thumbnails for the line above"""
import sys,re
sys.path.insert(0,'/home/claude/th')
import speak
from speak import ORD
src=open(sys.argv[1]).read().split('\n');sc=[];cp=[];cov={};mod=None;cur=None
V={(v['mod'],(v['page']['slug']if v['n']else'')):v for v in speak.videos()}
for l in src:
    l=l.rstrip()
    if not l:continue
    if l[0]=='@':
        m=l[1:];sc.append(l);cur=None
        if re.fullmatch(r'c\d\d',m):mod=[k for k in ORD if ORD[k]==m[1:]][0];cur=(mod,'')
        else:mod=m;assert m in ORD,m
    elif l[0]=='+':cur=(mod,l[1:]);assert cur in V,cur
    elif l[0]=='=':
        f=l[1:].split('|');assert 4<=len(f)<=5,l;i=V[cur]['id'];cp.append('|'.join([i]+f[:4]))
        if len(f)>4:cov[i]=f[4]
    else:
        sc.append(l)
        if ' | 'in l and cur!=(mod,''):cur=(mod,l.split(' | ')[0]);assert cur in V,cur
import json,os
S=open('scenes.txt').read().rstrip('\n')+'\n'+'\n'.join(sc)+'\n'
bak=open('scenes.txt').read();open('scenes.txt','w').write(S)
try:
    import engine as E
    ic=E.icons.I;bad=0;ms={k for k in ORD}
    done={m[1:]for m in sc if m[0]=='@'}
    for v in speak.videos():
        m=v['id'][:2]
        if v['kind']=='cover':
            if 'c'+m not in done:continue
            q=E.S0['c'+m];
            if len(q)!=len(v['lines']):print(v['id'],'cover',len(q),'of',len(v['lines']));bad=1;continue
            for a in q:E.parse(a)
        elif v['mod']in done:
            d=E.S0[v['mod']].get(v['page']['slug'])
            if not d:print('missing',v['id'],v['page']['slug']);bad=1;continue
            try:n=len(E.parse(d[0]))
            except Exception as e:print(v['id'],e);bad=1;continue
            for a in d[2].split():
                if not re.fullmatch(r'\d[vx]',a)or int(a[0])>n:print(v['id'],'mark',a,n);bad=1
            if len(d)>4:
                try:
                    z=[re.match(r'(?:(\d)\*)?(.*)',q).groups()for q in d[4].split(' ;; ')];[E.parse(a)for _,a in z]
                    k=sum(int(q[0]or 1)for q in z)
                    if k!=len(v['lines'])-4:print(v['id'],'middle',k,'of',len(v['lines'])-4);bad=1
                except Exception as e:print(v['id'],e);bad=1
            else:
                nn=len(v['page']['motion']['nodes'])if not v['src'].get('middle')else -1
                if nn!=len(d[3].split())or any(q not in ic for q in d[3].split()):print(v['id'],'nodes',nn,d[3],[q for q in d[3].split()if q not in ic]);bad=1
    ids={c[:5]for c in cp}|{l[:5]for l in open('/home/claude/th/copy.txt')};want={v['id']for v in speak.videos()if v['mod']in done or 'c'+v['id'][:2]in done}
    if want-ids:print('no thumbnail words',sorted(want-ids));bad=1
    for c in cp:
        if c.split('|')[4]not in ic:print('thumb icon',c);bad=1
    for i,a in cov.items():E.parse(a)
    if bad:raise SystemExit('fix and rerun')
except BaseException:
    open('scenes.txt','w').write(bak);raise
C='/home/claude/th/copy.txt';open(C,'a').write('\n'.join(cp)+'\n')
P='/home/claude/th/cov.json';d=json.load(open(P))if os.path.exists(P)else{};d.update(cov);json.dump(d,open(P,'w'));print('added',len(cp))
