"""modules 16 to 74: one board per module, every video a row of three thumbnails"""
import json,os,shutil,datetime,sys,re;sys.path.insert(0,'/home/claude/th')
import gen,speak
M={m['id']:m for m in json.load(open(speak.R+'data/index.json'))};mod={v['id'][:2]:v['mod']for v in speak.videos()}
T='/home/claude/t3';shutil.rmtree(T,ignore_errors=True);os.makedirs(T);G={}
for i,t,_ in gen.videos():
    if 16<=int(i[:2])<=74:G.setdefault(i[:2],[]).append((i,t))
B={};O=[];P=[];cut=lambda f:re.search(r'</helmet>(.*?)</x-dc>',open(f).read(),re.S)[1].strip()
K=sorted(G.items());X={}
for n_,(m,V)in enumerate(K):
    title=M[mod[m]]['title'];cells='';per=18;blk=-(-len(V)//per);per=-(-len(V)//blk);w=blk*2080+40;h=per*400+40
    for r,(i,t)in enumerate(V):
        for c,k in enumerate('abc'):
            x=40+r//per*2080+c*680;y=40+r%per*400;f=f"project/{k}{i.replace('-','')}.dc.html"
            cells+=f'<div style="position: absolute; left: {x}px; top: {y}px; width: 640px; height: 360px; overflow: hidden"><div style="width: 1280px; height: 720px; transform: scale(.5); transform-origin: 0 0">{cut(f)}</div></div>\n'
    g='Main.dc.html'if not O else f'm{m}.dc.html'
    open(f'{T}/{g}','w').write(gen.HEAD%gen.html.escape(f'{title} thumbnails')+f'<div style="position: relative; width: {w}px; height: {h}px; box-sizing: border-box; overflow: hidden; background: #e9eef4">\n{cells}</div>'+gen.FOOT)
    p=n_//6;pid=f'p{p+1}'
    if n_%6==0:q=[int(a)for a,_ in K[p*6:p*6+6]];P.append({'id':pid,'name':f"Modules {q[0]} to {q[-1]}"});X[pid]=0
    B[g]={'x':X[pid],'y':0,'w':w,'h':h,'title':f"{int(m)}. {title}"[:60],'page':pid};X[pid]+=w+160;O.append(g)
    assert h<=8000 and w<=8000
now=datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')
json.dump({'v':3,'createdOnFiles':{'v':1,'at':now},'title':'YouTube thumbnails, modules 16 to 74','launch':{'view':'canvas','page':'p1'},'pages':P,'boards':B,'order':O,'notes':{},'designSystems':[{'title':'Digital Study Hub','namespace':'digital-study-hub','artifact':'https://claude.ai/artifact/CKZWbKhhYDkTGhHSfQQuND','version':None,'copiedAt':now}]},open(T+'/canvas.json','w'))
print(len(O),sum(os.path.getsize(T+'/'+f)for f in os.listdir(T))/1e6)
