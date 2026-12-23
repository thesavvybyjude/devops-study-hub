"""python3 join.py <path id>   -> /home/claude/long/<title>.mp4, chapters and description
   the opening is drawn here; every lesson is copied as it is, nothing is encoded twice"""
import sys,re,os,subprocess,json
import engine as E,make
from paths import P,V
LONG='/home/claude/long/';os.makedirs(LONG,exist_ok=True);os.makedirs('parts',exist_ok=True)
def opening(p,n):
    v=dict(id=f'99-{n:02d}',kind='cover',mod='intro',lines=[l for l,_ in p['lines']]);f=E.Film(v);b=f.b;full=px=None
    for i,(ln,a)in enumerate(p['lines']):
        t0,d,at=f.say(ln,.55);cx=(0,2150,2150,0)[i];cy=(i//2)*1250+(i%2)*120;q,_=f.row(a,cx,cy,t0-.1 if i else t0-.25,d,at,1.45);z=f.fit(q,1.25)
        if i==0:b.cam.append((0,0,z[0],z[1],z[2]*1.12));f.cam(.02,1.6,*z)
        else:f.cam(t0-.55,t0+.45,*z);E.link(b,t0-.4,px,q,cy)
        px=(cx,q,cy);full=q if full is None else E.U(full,q)
    f.t+=.1;f.cam(f.t,f.t+1.3,*f.fit(full,1,250,250,.1));f.t+=1.2
    E.outro(f,(full[0]+full[2])/2,full[3]+1400,p['title'],'the full path  -  Digital Study Hub');f.end=f.t+3.3;return v,f
def dur(f):return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
ts=lambda s:f'{int(s//3600)}:{int(s//60%60):02d}:{int(s%60):02d}'
def meta(title,ch,t):return f';FFMETADATA1\ntitle={title}\n'+''.join(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={int(a*1000)}\nEND={int(b*1000)}\ntitle={x}\n'for(a,x),b in zip(ch,[c[0]for c in ch[1:]]+[t]))
def files(p):
    r=[]
    for m in p['mods']:r+=[(v['id'],v)for v in ([dict(id='01-00',n=0,mod='intro')]if m=='intro'and not any(v['id']=='01-00'for v in V)else[])+[v for v in V if v['mod']==m]]
    return r
if __name__=='__main__':
    T={m['id']:m['title']for m in json.load(open(E.S.R+'data/index.json'))}if hasattr(E,'S')else{m['id']:m['title']for m in json.load(open('/home/claude/devops-study-hub/data/index.json'))}
    for n,p in enumerate(P,1):
        if p['id']not in sys.argv[1:]:continue
        o=f'parts/{p["id"]}.mp4';F=files(p);miss=[i for i,_ in F if not os.path.exists(f'av/{i}.mp4')]
        if miss:print(p['id'],'waits for',len(miss),miss[:5]);continue
        if not os.path.exists(o):
            v,f=opening(p,n);make.build=lambda _:f;make.render(v);os.rename(f'out/{v["id"]}.mp4',o)
        name=re.sub(r'[^A-Za-z0-9 -]','',p['title'].replace(',',''))+' - full path';G=[[(o,None,'Start')]];LIM=375*2**20;sz=os.path.getsize(o)
        for m in dict.fromkeys(v['mod']for _,v in F):          # whole modules only: a file never stops inside one
            B=[(f'av/{i}.mp4',m,T[m])for i,v in F if v['mod']==m];w=sum(os.path.getsize(b[0])for b in B)
            if sz+w>LIM and len(G[-1])>1:G.append([]);sz=0
            G[-1]+=B;sz+=w
        allc=[];t0=0;d=LONG+p['id']+'/';os.makedirs(d,exist_ok=True);out=[]
        for g,B in enumerate(G,1):
            t=0;ch=[];last=0;L=['ffconcat version 1.0']
            for f,m,x in B:
                if m!=last:last=m;ch.append((t,x));allc.append((t0+t,x))
                L.append(f"file '{os.path.abspath(f)}'");t+=dur(f)
            open('parts/l.txt','w').write('\n'.join(L));open('parts/c.txt','w').write(meta(p['title'],ch,t));fn=name+(f' ({g} of {len(G)})'if 0 else f' - file {g} of {len(G)}'if len(G)>1 else'')+'.mp4'
            subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i','parts/l.txt','-i','parts/c.txt','-map','0:v','-map','0:a','-map_metadata','1','-map_chapters','1','-c','copy','-movflags','+faststart',d+fn],check=True)
            r=dur(d+fn);assert abs(r-t)<3,(fn,r,t);t0+=r;out.append(fn);print(fn,ts(r),round(os.path.getsize(d+fn)/2**20),'MiB',flush=True)
        json.dump(dict(id=p['id'],title=p['title'],name=name,dur=t0,n=len(F),mods=len(p['mods']),ch=allc,files=out),open(f'parts/{p["id"]}.json','w'));open(f'parts/{name}.chapters.txt','w').write(meta(p['title']+', the full path',allc,t0));print(p['id'],ts(t0),len(F),'videos')
