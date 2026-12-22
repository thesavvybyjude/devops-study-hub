"""voice, pen, little sounds and a quiet tune"""
from engine import *
from scipy.signal import butter,sosfilt,resample_poly
from scipy.ndimage import maximum_filter1d
import subprocess
SR=48000
def bp(x,a,b):return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,a):return sosfilt(butter(2,a,'low',fs=SR,output='sos'),x)
T=lambda d:np.arange(int(SR*d))/SR
nm=lambda x:x/max(1e-9,np.abs(x).max())
def put(o,x,t,g):
    i=max(0,int(t*SR));x=x[:max(0,len(o)-i)];o[i:i+len(x)]+=x*g
def tone(f0,f1,d,dc):t=T(d);f=f1+(f0-f1)*np.exp(-t*20);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*dc)*np.minimum(1,t/.003)
def bell(f,d=1.1):t=T(d);return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*dc)for m,a,dc in((1,1,5),(2.01,.4,8),(3.9,.18,14)))*np.minimum(1,t/.003)
def mix_(f,out,seed):
    R=np.random.default_rng(seed);N=int(SR*f.end);v=np.zeros(N)
    nz=lambda d,a,b_,dc:bp(R.standard_normal(int(SR*d)),a,b_)*np.exp(-T(d)*dc)*np.minimum(1,T(d)/.002)
    for k,t in f.vc:
        x,sr=sf.read(VO+k+'.wav');x=x*(.12/np.sqrt(np.mean(x[np.abs(x)>.02]**2)));put(v,resample_poly(x,160,147),t,1)
    v=sosfilt(butter(2,70,'high',fs=SR,output='sos'),v);h=np.hanning(int(SR*.26)|1);from scipy.signal import fftconvolve as fc
    e0=np.sqrt(np.maximum(0,fc(v**2,h/h.sum(),'same'))+1e-9);v*=np.clip(e0/.11,.6,3)**-.28
    env=np.zeros(N)
    for it in f.b.I:
        if it.k in'st'and not it.quiet and it.t1-it.t0>.02:
            a,b_=int(it.t0*SR),min(N,int(it.t1*SR));n=b_-a
            if n<200:continue
            u=np.arange(n)/SR;e=(.35+.65*np.abs(np.sin(np.pi*(7 if it.k=='t'else 3)*u+a)));k=min(n//3,int(.02*SR));e[:k]*=np.linspace(0,1,k);e[-k:]*=np.linspace(1,0,k);env[a:b_]=np.maximum(env[a:b_],e)
    tk=np.convolve(np.abs(v[::480]),np.hanning(31)/15,'same');tk=np.interp(np.arange(N),np.arange(len(tk))*480,np.clip(tk/.05,0,1))
    s=(bp(R.standard_normal(N),700,2400)*.8+bp(R.standard_normal(N),300,800)*.4)*env*.026*(1-.88*tk)
    F={'thud':lambda:nm(tone(170,58,.3,13)+.3*nz(.3,200,900,30)),'ding':lambda:nm(bell(1174)+.7*np.pad(bell(1568),(int(.08*SR),0))[:int(1.1*SR)]),'buzz':lambda:nm(lp(np.sign(np.sin(2*np.pi*150*T(.28))),900)*np.exp(-T(.28)*6)),'pop':lambda:nm(tone(420,760,.09,45)),'tock':lambda:nm(tone(900,700,.08,55))}
    G={'thud':.30,'ding':.10,'buzz':.10,'pop':.14,'tock':.16}
    for n,t,g in f.b.sfx:put(s,F[n](),t,G[n]*g)
    m=np.zeros((N,2));bt=60/92;hz=lambda q:440*2**((q-69)/12);tr=int(R.integers(-3,4));CH=[[[48,55,60,64,67],[45,52,57,60,64],[41,48,53,57,60],[43,50,55,59,62]],[[41,48,53,57,60],[48,55,60,64,67],[43,50,55,59,62],[45,52,57,60,64]],[[45,52,57,60,64],[41,48,53,57,60],[48,55,60,64,67],[43,50,55,59,62]]][int(R.integers(3))]
    def pl(n,d=1.6):t=T(d);q=hz(n);return(np.sin(2*np.pi*q*t)+.28*np.sin(4*np.pi*q*t)*np.exp(-t*6)+.1*np.sin(8*np.pi*q*t)*np.exp(-t*18))*np.exp(-t*3.4)*np.minimum(1,t/.004)
    pat=[[0,2,3,1,4,2,3,1],[0,3,1,4,2,3,1,2],[0,1,2,4,3,2,1,3]][int(R.integers(3))];st=0
    while st*bt/2<f.end-2:
        t=st*bt/2;c=[q+tr for q in CH[(st//16)%4]]
        x=pl(c[pat[st%8]]+12)*(.5 if st%2 else .75)*R.uniform(.85,1);pan=.5+.28*np.sin(st*1.3)
        for z_ in(0,1):put(m[:,z_],x,t+R.uniform(0,.008),pan if z_ else 1-pan)
        if st%8==0:
            for z_ in(0,1):put(m[:,z_],pl(c[0],2.6),t,.8)
        st+=1
    fa=np.ones(N);fa[:SR]=np.linspace(0,1,SR);fa[-2*SR:]=np.linspace(1,0,2*SR);m=m/np.abs(m).max()*.085*(1-.45*tk)[:,None]*fa[:,None]
    o=np.stack([v+s]*2,1)+m;tmp=out+'.wav'
    def lufs(x):
        sf.write(tmp,x,SR,subtype='FLOAT');r=subprocess.run(['ffmpeg','-hide_banner','-i',tmp,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;return float(r.split('I:')[-1].split('LUFS')[0])
    o*=10**((-17-lufs(o))/20);pk=np.abs(o).max(1);w=int(.02*SR)|1;g=np.minimum(1,.86/np.maximum(maximum_filter1d(pk,2*w),1e-6));g=fc(g,np.hanning(w)/np.hanning(w).sum(),'same') if g.min()<1 else g;o*=g[:,None]
    sf.write(tmp,o,SR,subtype='PCM_24');subprocess.run(['ffmpeg','-y','-loglevel','error','-i',tmp,'-c:a','aac','-b:a','160k',out],check=True);os.remove(tmp);return round(float((g<.98).mean()*100),2)
