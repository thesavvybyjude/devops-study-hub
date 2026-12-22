import os,sys;os.chdir('/home/claude/tts');sys.path[:0]=['/home/claude/tts','/home/claude/v01','/home/claude/vid']
import warnings;warnings.filterwarnings('ignore')
import hashlib,json
from cand import *;import cand
from speak import *
OUT='/home/claude/vid/vo/';s=sup()
def nm(t):
    t=t.lower().replace('-',' ').replace("'",'').replace('’','')
    return re.sub(r'[^a-z0-9 ]','',t).replace(' ','')
import difflib
def err(a,b):return 1-difflib.SequenceMatcher(None,nm(a),nm(b),autojunk=False).ratio()
def key(l):return hashlib.sha1(speak(l).encode()).hexdigest()[:14]
def soft(x,sr):
    y,(a,b)=librosa.effects.trim(x,top_db=42);a=max(0,a-int(.03*sr));b=min(len(x),b+int(.10*sr));x=x[a:b].copy();f=int(.015*sr);x[:f]*=np.linspace(0,1,f);x[-f*3:]*=np.linspace(1,0,f*3);return x
if __name__=='__main__':
    only=sys.argv[1:]
    for v in videos():
        if only and not v['id'].startswith(tuple(only)):continue
        for l in v['lines']:
            k=key(l)
            if os.path.exists(OUT+k+'.wav'):continue
            best=None;q=speak(l);n=len(q.split());sp=.88;top=182 if n>4 else 200
            for i in range(6):
                x,sr=gen(s,q,sid=1,speed=sp,steps=14,seed=40+i*7);x=soft(x,sr);w=n/(len(x)/sr)*60
                off=max(0,w-top)/100+max(0,105-w)/100*(n>4)
                if off>.03 and i<4:sp=float(np.clip(sp*(165 if w>top else 130)/w,.6,1.05));h='(pace)';e=.5
                else:h=heard(x,sr);e=err(q,h)
                sc=e+float(np.mean(np.abs(x)>.97))*50+off
                if best is None or sc<best[0]:best=(sc,x,h,w)
                if sc<.07 or (i>=2 and best[0]<.13):break
            sf.write(OUT+k+'.tmp.wav',best[1],sr);os.rename(OUT+k+'.tmp.wav',OUT+k+'.wav');open(OUT+'log.txt','a').write(json.dumps([v['id'],k,round(best[0],3),round(best[3]),q,best[2]])+'\n')
    print('DONE')
