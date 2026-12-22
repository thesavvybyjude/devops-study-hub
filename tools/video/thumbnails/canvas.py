import json,os,shutil,datetime,sys;sys.path.insert(0,'/home/claude/th')
import gen,speak
M={m['id']:m for m in json.load(open(speak.R+'data/index.json'))};mod={v['id'][:2]:v['mod']for v in speak.videos()}
T='/home/claude/t';shutil.rmtree(T,ignore_errors=True);os.makedirs(T);B={};O=[];N={};P=[]
row={};lab={'a':'Question','b':'Topic','c':'Punchline'}
for i,t,_ in gen.videos():
    m=i[:2]
    if m not in row:
        row[m]=0;P.append({'id':'m'+m,'name':f"{int(m)}. {M[mod[m]]['title']}"[:60]});N['t'+m]={'x':0,'y':-260,'text':M[mod[m]]['title'],'kind':'title1','maxW':8000,'page':'m'+m}
    r=row[m];y=r//3*840;gx=r%3*4280;row[m]+=1
    for c,k in enumerate('abc'):
        f=f"{k}{i.replace('-','')}.dc.html";g='Main.dc.html'if f=='a0100.dc.html'else f;shutil.copy(f'project/{f}',f'{T}/{g}')
        B[g]={'x':gx+c*1360,'y':y,'w':1280,'h':720,'title':f"{int(m)}.{i[3:]} {lab[k]}",'page':'m'+m};O.append(g)
now=datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')
json.dump({'v':3,'createdOnFiles':{'v':1,'at':now},'title':'YouTube thumbnails','launch':{'view':'canvas','page':'m01'},'pages':P,'boards':B,'order':O,'notes':N,'designSystems':[{'title':'Digital Study Hub','namespace':'digital-study-hub','artifact':'https://claude.ai/artifact/CKZWbKhhYDkTGhHSfQQuND','version':None,'copiedAt':now}]},open(T+'/canvas.json','w'))
print(len(O),len(P),os.path.getsize(T+'/canvas.json'))
