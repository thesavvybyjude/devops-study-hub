"""A board that draws itself: ink strokes, watercolour fills, real pen-order handwriting, a travelling camera."""
from base import *
from skimage.morphology import skeletonize
INK=NAVY;PAPER='#fbfcfd'
def ptile(n,sig,seed):
    r=np.random.default_rng(seed).standard_normal((n,n));f=np.fft.fftfreq(n);g=np.exp(-2*(np.pi*sig)**2*(f[:,None]**2+f[None]**2));o=np.fft.ifft2(np.fft.fft2(r)*g).real;return o/o.std()
_N=.55*ptile(1024,34,1)+.35*ptile(1024,10,2)+.14*ptile(1024,2,3)
def _tex(col):
    r,g,b,_=rgb(col);a=np.clip(.70+.13*_N,.36,.96);o=np.empty((1024,1024,4),np.uint8);o[:,:,3]=a*255
    for i,v in enumerate((b,g,r)):o[:,:,i]=v*a*255
    s=C.ImageSurface.create_for_data(bytearray(o.tobytes()),C.FORMAT_ARGB32,1024,1024);p=C.SurfacePattern(s);p.set_extend(C.EXTEND_REPEAT);return p
TX={}
def tex(col):
    if col not in TX:TX[col]=_tex(col)
    return TX[col]
# ---------- handwriting: follow the skeleton of each letter ----------
_G={}
def glyph(ch,font):
    k=(ch,font)
    if k in _G:return _G[k]
    Z=160;s=C.ImageSurface(C.FORMAT_A8,320,340);c=C.Context(s);c.select_font_face(font);c.set_font_size(Z);adv=c.text_extents(ch)[4];c.move_to(60,220);c.show_text(ch);s.flush()
    a=np.frombuffer(s.get_data(),np.uint8).reshape(340,-1)[:,:320]>110;L=[]
    if a.any():
        dt=cv2.distanceTransform(a.astype(np.uint8),cv2.DIST_L2,5);sk=skeletonize(a);wd=float(np.median(dt[sk]))*2 if sk.any() else 14
        P={(x,y)for y,x in zip(*np.nonzero(sk))}
        nb=lambda p:[(p[0]+i,p[1]+j)for i in(-1,0,1)for j in(-1,0,1)if(i or j)and(p[0]+i,p[1]+j)in P]
        while P:
            e=[p for p in P if len(nb(p))==1] or list(P);p=min(e,key=lambda q:q[0]+.7*q[1]);path_=[p];P.discard(p);d=(0,0)
            while True:
                n=nb(p)
                if not n:break
                q=max(n,key=lambda q:(q[0]-p[0])*d[0]+(q[1]-p[1])*d[1]-(.01*(abs(q[0]-p[0])+abs(q[1]-p[1]))));
                d=(d[0]*.75+(q[0]-p[0]),d[1]*.75+(q[1]-p[1]));p=q;P.discard(p);path_.append(p)
            if len(path_)>5 or not L:L.append([((x-60)/Z,(y-220)/Z)for x,y in path_[::3]+[path_[-1]]])
        W_=wd/Z
    else:W_=.08
    _G[k]=(adv/Z,L,W_);return _G[k]
def textw(s,size,font='Gochi Hand'):return sum(glyph(c,font)[0]for c in s)*size
# ---------- timeline ----------
class Item:
    __slots__=('k','p','t0','t1','w','col','xf','box','off','txt','size','font','x','y','quiet','base')
    def __init__(s,k_,**a):
        s.xf=None;s.off=1e9;s.quiet=False;s.w=7;s.col=INK;s.base=True
        for q,v in a.items():setattr(s,q,v)
        if k_!='t':xs=[q[0]for q in s.p];ys=[q[1]for q in s.p];s.box=(min(xs),min(ys),max(xs),max(ys))
        else:s.box=(s.x-20,s.y-s.size,s.x+textw(s.txt,s.size,s.font)+20,s.y+s.size*.4)
        s.k=k_
class Board:
    def __init__(s):s.I=[];s.cam=[];s.sfx=[]
    def draw(s,t0,dur,parts,xf=None,off=1e9,quiet=False):
        """parts drawn one after another in dur seconds. Part: ('s',pts,width,col) ('f',pts,col) line then wash, ('t',text,x,y,size,col[,align])"""
        def ln(p):
            if p[0]=='t':return textw(p[1],p[4])*1.9
            q=p[1];return sum(math.dist(q[i],q[i+1])for i in range(len(q)-1))**.8*3
        L=[ln(p)for p in parts];T=sum(L)or 1;t=t0
        for p,l in zip(parts,L):
            d=dur*l/T;e=t+d
            if p[0]=='s':s.I.append(Item('s',p=p[1],t0=t,t1=e,w=p[2]if len(p)>2 else 7,col=p[3]if len(p)>3 else INK,xf=xf,off=off,quiet=quiet))
            elif p[0]=='f':
                s.I.append(Item('f',p=p[1],t0=e-.05,t1=e+.3,col=p[2],xf=xf,off=off,quiet=True));s.I.append(Item('s',p=p[1],t0=t,t1=e,w=p[3]if len(p)>3 else 7,xf=xf,off=off,quiet=quiet))
            else:
                w=textw(p[1],p[4]);al=p[6]if len(p)>6 else 'c';x=p[2]-(w/2 if al=='c'else 0);s.I.append(Item('t',txt=p[1],x=x,y=p[3],size=p[4],col=p[5],font='Gochi Hand',t0=t,t1=e,xf=xf,off=off,quiet=quiet))
            t=e
        return t0+dur
    def view(s,t):
        K=s.cam
        if t<=K[0][0]:return K[0][2:]
        for (a0,a1,x0,y0,z0),(b0,b1,x1,y1,z1) in zip(K,K[1:]):
            if t<b0:
                return x0,y0,z0*(1+.012*(t-a1)) if t>a1 else z0
            if t<b1:
                z0*=1+.012*max(0,b0-a1);u=(t-b0)/(b1-b0);u=u*u*u*(u*(6*u-15)+10);z=math.exp(lerp(math.log(z0),math.log(z1),u))
                # keep the picture steady while zooming
                q=u if abs(z1-z0)<1e-6 else (1/z-1/z0)/(1/z1-1/z0);q=lerp(u,cl(q),.75);return lerp(x0,x1,q),lerp(y0,y1,q),z
        a=K[-1];return a[2],a[3],a[4]*(1+.008*(t-a[1]))
WOB=1.6
def wobn(P,k,amp):
    q=k*17.3;x,y=P[:,0],P[:,1];return np.stack([x+amp*(np.sin(x*.031+y*.017+q)+.6*np.sin(y*.07-q*1.7)),y+amp*(np.cos(y*.029-x*.013+q*1.3)+.6*np.sin(x*.066+q))],1)
_paper=None
def paper(c,x,y,z):
    global _paper
    if _paper is None:
        a=np.clip(251+1.6*_N[:512,:512]*.8,240,255);a=ptile(512,1.2,9)*1.3+ptile(512,22,8)*1.1;o=np.empty((512,512,4),np.uint8)
        for i,v in enumerate((253,252,250)):o[:,:,i]=np.clip(v+a-1,0,255)
        o[:,:,3]=255;_paper=C.SurfacePattern(C.ImageSurface.create_for_data(bytearray(o.tobytes()),C.FORMAT_ARGB32,512,512));_paper.set_extend(C.EXTEND_REPEAT)
    c.set_source(_paper);c.paint();g=60
    for st,al in((60,cl((z-.3)/.35)*.6),(300,.62)):
        if al<=.02:continue
        hw,hh=W/2/z,H/2/z;c.set_line_width(2 if st==60 else 1.8/max(z,.35));c.set_source_rgba(*rgb('#cfe4f2',al))
        for i in range(int((x-hw)//st),int((x+hw)//st)+2):c.move_to(i*st,y-hh);c.line_to(i*st,y+hh)
        for i in range(int((y-hh)//st),int((y+hh)//st)+2):c.move_to(x-hw,i*st);c.line_to(x+hw,i*st)
        c.stroke()
def poly(c,P):
    c.move_to(*P[0])
    for q in P[1:]:c.line_to(*q)
def pen(c,x,y,s=1):
    c.save();c.translate(x,y);c.rotate(.62);c.scale(s,s);c.move_to(0,0);c.line_to(-13,-52);c.line_to(13,-52);c.close_path();c.set_source_rgba(*rgb('#d9a441'));c.fill();c.move_to(0,-4);c.line_to(0,-36);c.set_line_width(2.5);c.set_source_rgba(*rgb(NAVY));c.stroke()
    path(c,rrect(-17,-430,34,380,12),True);c.set_source_rgba(*rgb(DEEP));c.fill();path(c,rrect(-17,-92,34,22,4),True);c.set_source_rgba(*rgb(YEL));c.fill();path(c,rrect(-9,-418,6,300,3),True);c.set_source_rgba(1,1,1,.35);c.fill();c.restore()
def tipat(it,t):
    """where the nib is on this item, in world units"""
    u=cl((t-it.t0)/max(1e-6,it.t1-it.t0))
    if it.k=='s':q=cut(it.p,max(.002,u));p=q[-1] if q else it.p[0]
    else:
        g=[glyph(ch,it.font)for ch in it.txt];tot=sum(sum(len(l)for l in a[1])+2 for a in g);n=u*tot;x=it.x;p=(x,it.y)
        for gi,a in enumerate(g):
            m=sum(len(l)for l in a[1])+2
            if n<=m or gi==len(g)-1:
                for l in a[1]:
                    if n<=len(l):q=l[min(len(l)-1,int(n))];return(x+q[0]*it.size,it.y+q[1]*it.size)
                    n-=len(l);p=(x+l[-1][0]*it.size,it.y+l[-1][1]*it.size)
                return p
            n-=m;x+=a[0]*it.size
    if it.xf:
        dx,dy,rot,sc,al,px,py=it.xf(t);X,Y=(p[0]-px)*sc,(p[1]-py)*sc;p=(px+dx+X*math.cos(rot)-Y*math.sin(rot),py+dy+X*math.sin(rot)+Y*math.cos(rot))
    return p
def frame(b,t):
    if not hasattr(b,'pens'):
        b.pens=sorted([i for i in b.I if i.k in'st'and not i.quiet],key=lambda i:i.t0)
        for i in b.I:
            if i.k!='t':i.p=[tuple(map(float,q))for q in i.p]
        b.NP=[np.array(i.p)if i.k!='t'else None for i in b.I]
    x,y,z=b.view(t);k=int(t*7)%4;s=surf();c=C.Context(s);c.translate(W/2,H/2);c.scale(z,z);c.translate(-x,-y);paper(c,x,y,z)
    hw,hh=W/2/z+80,H/2/z+80;c.set_line_cap(C.LINE_CAP_ROUND);c.set_line_join(C.LINE_JOIN_ROUND);thin=max(1,.42/z)
    for it,P in zip(b.I,b.NP):
        if t<it.t0 or t>it.off:continue
        q=it.box
        if it.xf is None and(q[2]<x-hw or q[0]>x+hw or q[3]<y-hh or q[1]>y+hh):continue
        u=cl((t-it.t0)/max(1e-6,it.t1-it.t0));al=1;c.save()
        if it.xf:
            dx,dy,rot,sc,al,px,py=it.xf(t)
            if al<=0 or sc<=0:c.restore();continue
            c.translate(px+dx,py+dy);c.rotate(rot);c.scale(sc,sc);c.translate(-px,-py)
        if al<1:c.push_group();c.set_line_cap(C.LINE_CAP_ROUND);c.set_line_join(C.LINE_JOIN_ROUND)
        if it.k=='f':
            Q=wobn(P,k,WOB);poly(c,Q);c.close_path();c.set_source_rgba(*rgb(PAPER,min(1,u*2)));c.fill()
            if it.col!=WHITE:
                c.save();poly(c,Q+[4,3]);c.close_path();c.clip();c.set_source(tex(it.col))
                c.paint_with_alpha(u);c.restore()
        elif it.k=='s':
            w=it.w*(thin if it.w<20 else 1);
            if u<1:Q=np.array(cut(it.p,max(.004,u)))
            else:Q=P
            if len(Q)>1:poly(c,wobn(Q,k,WOB));c.set_line_width(w);c.set_source_rgba(*rgb(it.col));c.stroke()
        else:
            g=[glyph(ch,it.font)for ch in it.txt];tot=sum(sum(len(l)for l in a[1])+2 for a in g);n=u*tot if u<1 else 1e9;X=it.x+1.2*math.sin(k*2);Y=it.y+1.2*math.cos(k*3);c.select_font_face(it.font);c.set_font_size(it.size);c.set_source_rgba(*rgb(it.col))
            if u>=1:c.move_to(X,Y);c.show_text(it.txt)
            else:
                for ch,a in zip(it.txt,g):
                    m=sum(len(l)for l in a[1])+2
                    if n<=0:break
                    if n>=m:c.move_to(X,Y);c.show_text(ch)
                    else:
                        c.save();c.move_to(X,Y);c.text_path(ch);c.clip();v=n
                        for l in a[1]:
                            if v<=1:break
                            R=l[:max(2,int(v)+1)];poly(c,[(X+q[0]*it.size,Y+q[1]*it.size)for q in R]);c.set_line_width(a[2]*it.size*1.75);c.stroke();v-=len(l)
                        c.restore()
                    n-=m;X+=a[0]*it.size
        if al<1:c.pop_group_to_source();c.paint_with_alpha(al)
        c.restore()
    if getattr(b,'runner',None) and t>b.runner[0]:
        c.new_path();X,Y=b.runner[1]((t-b.runner[0])*1.15);c.arc(X,Y,62*min(1,(t-b.runner[0])*4),0,7);c.set_source_rgba(*rgb(YEL));c.fill_preserve();c.set_line_width(22);c.set_source_rgba(*rgb(INK));c.stroke()
    # the pen
    act=[i for i in b.pens if i.t0<=t<i.t1];scr=lambda p:((p[0]-x)*z+W/2,(p[1]-y)*z+H/2);home=(W+260,H*.92)
    if act:P=scr(tipat(act[-1],t))
    else:
        pr=[i for i in b.pens if i.t1<=t];nx=[i for i in b.pens if i.t0>t];a=max(pr,key=lambda i:i.t1)if pr else None;n=nx[0]if nx else None
        pa=scr(tipat(a,a.t1))if a else home;pn=scr(tipat(n,n.t0))if n else home;ta=a.t1 if a else -1;tn=n.t0 if n else 1e9
        if tn-ta<.75:u=ss(t,ta,tn);P=mix(pa,pn,u);P=(P[0],P[1]-40*math.sin(math.pi*u))
        else:P=mix(pa,home,ss(t,ta,ta+.4)) if t<tn-.35 else mix(home,pn,ss(t,tn-.35,tn))
    if P[0]<W+250:pen(c_ := C.Context(s),P[0],P[1],1.05)
    s.flush();return arr(s).copy()
