"""YouTube kit: caption file and thumbnail per finished video, and kit.json with titles and descriptions"""
import engine as E,json,os,re,difflib,collections,subprocess,cv2
from speak import *
LOG=collections.defaultdict(list)
for l in open(E.VO+'log.txt'):r=json.loads(l);LOG[r[4]].append(r[1]);LOG['*'].append(r)
nz=lambda t:re.sub('[^a-z0-9]','',t.lower())
k0=E.key
def key(l):
    k=k0(l)
    if os.path.exists(E.VO+k+'.wav'):return k
    q=nz(speak(l));return max(LOG['*'],key=lambda r:difflib.SequenceMatcher(None,q,nz(r[4]),autojunk=False).ratio()if abs(len(nz(r[4]))-len(q))<12 else 0)[1]
E.key=key
SITE='https://thesavvybyjude.github.io/devops-study-hub/'
MT={m['id']:m['title']for m in ALL_}
def ts(t):h=int(t//3600);return f'{h:02d}:{int(t//60)%60:02d}:{int(t%60):02d},{int(t*1000)%1000:03d}'
def chunks(l):
    """even caption lines, broken at punctuation where there is some"""
    w=l.split();n=-(-len(l)//60)
    if n==1:return[l]
    best={0:(0,[])};goal=len(l)/n
    for e in range(1,len(w)+1):
        o=[]
        for a in best:
            c=' '.join(w[a:e])
            if len(c)<=74:o.append((best[a][0]+((len(c)-goal)/goal)**2-(.12 if re.search(r'[.?!,:;]"?$',c)else 0)+.05,best[a][1]+[c]))
        if o:best[e]=min(o,key=lambda q:q[0])
    return best[len(w)][1]
def thumb(mp,tt,title,j):
    import cairocffi as C,numpy as np
    raw=subprocess.check_output(['ffmpeg','-loglevel','error','-ss',f'{tt:.2f}','-i',mp,'-frames:v','1','-vf','scale=1280:720','-f','rawvideo','-pix_fmt','bgra','-'])
    a=np.frombuffer(raw,np.uint8).reshape(720,1280,4).copy();a[:-90]=a[90:].copy();s=C.ImageSurface(C.FORMAT_RGB24,1280,720,data=a);c=C.Context(s)
    c.select_font_face('Hub Hand');sz=128
    def lay(sz):
        c.set_font_size(sz);W=lambda t:c.text_extents(t)[4]
        if W(title)<1180:return[title]
        w=title.split();o=[(' '.join(w[:i]),' '.join(w[i:]))for i in range(1,len(w))]
        o=[q for q in o if max(map(W,q))<1180];return list(min(o,key=lambda q:max(map(W,q))))if o and sz<=96 else None
    while not lay(sz):sz-=4
    L=lay(sz);h=len(L)*sz*.98+58;c.rectangle(0,720-h,1280,h);c.set_source_rgb(.059,.298,.522);c.fill();c.rectangle(0,720-h,1280,9);c.set_source_rgb(1,.82,.4);c.fill();c.set_source_rgb(1,1,1)
    for i,t in enumerate(L):c.move_to(640-c.text_extents(t)[4]/2,720-h+sz*.92+22+i*sz*.98);c.show_text(t)
    s.flush();cv2.imwrite(j,a[:,:,:3],[cv2.IMWRITE_JPEG_QUALITY,90])
def srt(v,f):
    o=[];n=0
    for l,(k,t)in zip(v['lines'],f.vc):
        x,sr=E.sf.read(E.VO+k+'.wav');d=len(x)/sr;C=chunks(l);T=sum(map(len,C));a=t
        for c in C:
            b=a+d*len(c)/T;n+=1;o.append(f'{n}\n{ts(a)} --> {ts(b)}\n{c}\n');a=b
    return '\n'.join(o)
def safe(t):t=re.sub(r'[^A-Za-z0-9 ._-]',' ',t.replace('&','and').replace('+','and'));return re.sub(r'\s+',' ',t).strip()
if __name__=='__main__':
    os.makedirs('kit',exist_ok=True);K=[]
    for v in videos():
        mp=f"out/{v['id']}.mp4"
        mt=MT[v['mod']];cov=v['n']==0;t=mt if cov else v['title'];sc=[re.sub(r'\s+',' ',l)for l in v['lines']]
        url=SITE+f"learn/{v['mod']}/"+('' if cov else v['page']['slug']+'.html')
        title=f"{mt}, explained on one board" if cov else f"{t} | {mt}"
        if len(title)>100:title=title[:97]+'...'
        if cov:d=f"{sc[0]}\n\nThis is the introduction to {mt}. Every lesson after it is about a minute.\n\nRead the lessons and do the labs, free:\n{url}"
        else:d=f"{sc[0]} {sc[1]}\n\nThe exercise is on the lesson page, free, no sign-up:\n{url}\n\nPart of the {mt} module in the Digital Study Hub."
        d+="\n\nDrawn by code, read by a computer voice. Script and lessons by Savvy by Jude.\n\n#DevOps #LearnToCode #DigitalStudyHub"
        e=dict(id=v['id'],ready=os.path.exists(mp),mod=v['mod'],mt=mt,slug='cover'if cov else v['page']['slug'],title=title,desc=d,file=f"{int(v['id'][:2])}.{v['n']:02d} {safe(t)}{' - cover'if cov else''}")
        s,j=f"kit/{v['id']}.srt",f"kit/{v['id']}.jpg"
        if e['ready']and not(os.path.exists(s)and os.path.exists(j)):
            f=E.build(v);D=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',mp]))
            if abs(D-f.end)>.6:print(v['id'],'timing differs',D,f.end)
            open(s,'w').write(srt(v,f))
            c=f.b.cam;tt=c[2][0]-.1
            thumb(mp,tt,t.replace('&','and'),j)
        K.append(e)
    if os.path.exists('out/01-00.mp4'):          # the first video was built by hand; use its designed thumbnail, YouTube writes its captions
        if not os.path.exists('kit/01-00.jpg'):cv2.imwrite('kit/01-00.jpg',cv2.imread('/home/claude/th/jt/a0100.jpg'))
        K.insert(0,dict(id='01-00',ready=True,mod='intro',mt=MT['intro'],slug='cover',title='What is DevOps? The wall it knocks down',desc=f"Two teams, one wall, and a website that breaks. This is why DevOps exists.\n\nThis is the introduction to {MT['intro']}. Every lesson after it is about a minute.\n\nRead the lessons and do the labs, free:\n{SITE}learn/intro/\n\nDrawn by code, read by a computer voice. Script and lessons by Savvy by Jude.\n\n#DevOps #LearnToCode #DigitalStudyHub",file='1.00 DevOps Introduction and Culture - cover'))
    json.dump(K,open('kit/kit.json','w'),indent=0);print(sum(k['ready']for k in K),'of',len(K))
    os.makedirs('site/t',exist_ok=True);json.dump(K,open('site/kit.json','w'))
    import numpy as np
    for m in sorted({k['id'][:2]for k in K}):         # one sheet of small thumbnails per module, 4 across, cell = lesson number
        G=[k for k in K if k['id'][:2]==m]
        if not any(k['ready']for k in G):continue
        n=max(int(k['id'][3:])for k in G)//4+1;S=np.full((n*270,1920,3),245,np.uint8)
        for k in G:
            if k['ready']:
                c=int(k['id'][3:]);y,x=c//4*270,c%4*480;S[y:y+270,x:x+480]=cv2.resize(cv2.imread(f"kit/{k['id']}.jpg"),(480,270),interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'site/t/{m}.jpg',S,[cv2.IMWRITE_JPEG_QUALITY,80])
