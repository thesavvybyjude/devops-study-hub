"""listen to the finished lines again, half a minute at a time, and list the ones that do not read back"""
import sys,os
from tts import *
import soundfile as sf
os.chdir('/home/claude/vid')
seen=set(open('checked.txt').read().split())if os.path.exists('checked.txt')else set()
B=[];tot=0
def flush():
    global B,tot
    if not B:return
    x=np.concatenate([np.concatenate([a,np.zeros(int(.35*44100),np.float32)])for _,_,_,a in B]);h=heard(x,44100);q=' '.join(b[2]for b in B);e=err(q,h)
    if e>.04:
        for i,k,t,a in B:
            h1=heard(a,44100);e1=err(t,h1)
            if e1>.12:open('bad.txt','a').write(json.dumps([i,k,round(e1,2),t,h1])+'\n')
    open('checked.txt','a').write('\n'.join(b[1]for b in B)+'\n');B=[];tot=0
logd={json.loads(l)[1]for l in open(OUT+'log.txt')if json.loads(l)[5]}      # already listened to one by one
for v in videos():
    if sys.argv[1:]and v['id'][:2]not in sys.argv[1:]:continue
    for l in v['lines']:
        k=key(l)
        if k in seen or k in logd or not os.path.exists(OUT+k+'.wav'):continue
        seen.add(k);a,sr=sf.read(OUT+k+'.wav',dtype='float32');d=len(a)/sr+.35
        if tot+d>28:flush()
        B.append((v['id'],k,speak(l),a));tot+=d
flush();print('listened',len(seen))
