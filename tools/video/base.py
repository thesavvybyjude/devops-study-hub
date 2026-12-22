"""One little cast and one five-second scene, drawn by five different style renderers."""
import cairocffi as C, numpy as np, math, random, sys, subprocess, cv2
W,H,FPS,DUR=1920,1080,30,5.0
NAVY='#0a2038';BLUE='#1e86e8';DEEP='#1264c4';TEAL='#13a3b3';PALE='#e3f1fb';YEL='#ffd166';CORAL='#ff6b5e';WHITE='#ffffff';SKIN='#8a5637';SKIN2='#6f4229';HAIR='#1a1416'
def rgb(h,a=1):h=h.lstrip('#');return tuple(int(h[i:i+2],16)/255 for i in(0,2,4))+(a,)
cl=lambda v,a=0,b=1:max(a,min(b,v))
def ss(t,a,b):u=cl((t-a)/(b-a));return u*u*(3-2*u)
def out(t,a,b):u=cl((t-a)/(b-a));return 1-(1-u)**3
def back(t,a,b,s=1.7):u=cl((t-a)/(b-a))-1;return u*u*((s+1)*u+s)+1
lerp=lambda a,b,u:a+(b-a)*u
mix=lambda p,q,u:(lerp(p[0],q[0],u),lerp(p[1],q[1],u))
def ell(cx,cy,rx,ry,n=40,a0=0,a1=2*math.pi):return[(cx+rx*math.cos(a0+(a1-a0)*i/n),cy+ry*math.sin(a0+(a1-a0)*i/n))for i in range(n+1)]
def rrect(x,y,w,h,r,n=7):
    p=[]
    for cx,cy,a in((x+w-r,y+r,-math.pi/2),(x+w-r,y+h-r,0),(x+r,y+h-r,math.pi/2),(x+r,y+r,math.pi)):p+=[(cx+r*math.cos(a+math.pi/2*i/n),cy+r*math.sin(a+math.pi/2*i/n))for i in range(n+1)]
    return p+[p[0]]
def spline(pts,closed=False,n=9):
    P=list(pts);out_=[]
    if closed:P=[P[-1]]+P+[P[0],P[1]]
    else:P=[P[0]]+P+[P[-1]]
    for i in range(1,len(P)-2):
        a,b,c,d=P[i-1:i+3]
        for k in range(n):
            t=k/n;out_.append(tuple(.5*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(-a[j]+3*b[j]-3*c[j]+d[j])*t**3)for j in(0,1)))
    out_.append(P[-2]);return out_
def limb(a,b,bend,l1,l2):
    """two-bone arm, returned as a soft curve"""
    dx,dy=b[0]-a[0],b[1]-a[1];d=min(math.hypot(dx,dy),l1+l2-1);d=max(d,abs(l1-l2)+1);an=math.atan2(dy,dx)
    k=math.acos(cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1))*bend;e=(a[0]+l1*math.cos(an+k),a[1]+l1*math.sin(an+k));h=(a[0]+d*math.cos(an),a[1]+d*math.sin(an));return e,h
def thick(pts,w0,w1):
    L=[];R=[];n=len(pts)
    for i,p in enumerate(pts):
        q=pts[min(i+1,n-1)];o=pts[max(i-1,0)];dx,dy=q[0]-o[0],q[1]-o[1];m=math.hypot(dx,dy) or 1;w=lerp(w0,w1,i/(n-1))/2;L.append((p[0]-dy/m*w,p[1]+dx/m*w));R.append((p[0]+dy/m*w,p[1]-dx/m*w))
    return L+R[::-1]+[L[0]]
def xf(pts,x,y,s=1,flip=1,rot=0,piv=(0,0)):
    c,q=math.cos(rot),math.sin(rot);r=[]
    for a,b in pts:
        a-=piv[0];b-=piv[1];a,b=a*c-b*q+piv[0],a*q+b*c+piv[1];r.append((x+a*s*flip,y+b*s))
    return r
# ---------- the scene ----------
THROW,LAND,CRACK=1.75,2.55,2.95
def box_pos(t,A,B,top):
    if t<=THROW:return None
    u=cl((t-THROW)/(LAND-THROW));return(lerp(A[0],B[0],u),lerp(A[1],B[1],u)-top*4*u*(1-u))
def person(who,t,held=None):
    """shapes in local units, feet at 0,0. Each: (name, kind, points, colour). kind f=filled l=line"""
    S=[];add=lambda n,k,p,c:S.append((n,k,p,c))
    dev=who=='dev'
    if dev:
        wind=ss(t,1.15,1.62);go=out(t,1.62,1.85);rest=ss(t,2.2,2.7)
        lean=lerp(lerp(0,-.17,wind),.2,go);lean=lerp(lean,-.03,rest)
        h=mix((70,-235),(-100,-440),wind);h=mix(h,(190,-400),go);h1=mix(h,(42,-215),rest)
        h=mix((10,-228),(-165,-400),wind);h=mix(h,(170,-330),go);h2=mix(h,(-42,-212),rest)
        if t>3.0:q=math.sin((t-3)*13)*20*(1-ss(t,4.0,4.4));h1=(h1[0]-10,h1[1]+q);h2=(h2[0]+14,h2[1]-q)
        mouth='smile' if t>2.2 else('grit' if wind>.4 else 'flat');top,bot,shoe=TEAL,NAVY,WHITE;by=0
    else:
        up=ss(t,1.95,2.45);sq=math.exp(-((t-LAND)*7)**2);shock=ss(t,CRACK-.05,CRACK+.12)
        lean=lerp(.02,-.1,up)*(1-shock)+.06*shock
        h1=mix((92,-215),(128,-262),up);h2=mix((44,-210),(74,-262),up);h1=(h1[0],h1[1]+sq*55);h2=(h2[0],h2[1]+sq*55)
        mouth='o' if shock>.3 else('oh' if up>.4 else 'smile');top,bot,shoe=YEL,DEEP,WHITE;by=sq*16
    br=math.sin(t*3+(0 if dev else 1.4))*3
    for sx in(-1,1):
        add(f'leg{sx}','b',spline([(sx*34,-165+by),(sx*(40+by*.8),-85+by*.5),(sx*42,-16)],n=6),bot)
        add(f'shoe{sx}','f',xf(rrect(-26,-24,74,28,14),sx*42-6,0),shoe)
    R=lambda p:xf(p,0,by,rot=lean,piv=(0,-160))
    sh=lambda s:R([(s*62,-318+br)])[0]
    flip=(ss(t,1.18,1.5)*(1-ss(t,2.2,2.6))) if dev else 0
    def ink(s,h,b):
        a,q=limb(sh(s),h,b,118,112);a2,_=limb(sh(s),h,-b,118,112);return mix(a,a2,flip if s>0 else 0),q
    e2,h2=ink(-1,h2,1 if dev else 1);arm2=spline([sh(-1),e2,h2],n=8)
    add('arm2','b',arm2,top);add('hand2','f',ell(*h2,23,23,18),SKIN)
    if dev:add('hood','f',R(ell(0,-338+br,78,34,24)),'#0d7f8c')
    add('body','f',R(spline([(-70,-330+br),(0,-345+br),(70,-330+br),(88,-235),(80,-150),(0,-138),(-80,-150),(-88,-235)],True,6)),top)
    if dev:add('pocket','l',R(spline([(-46,-182),(-34,-218),(34,-218),(46,-182)],n=6)),'#0b6c78')
    else:add('badge','f',R(rrect(20,-268,34,42,6)),WHITE)
    e1,h1=ink(1,h1,-1 if dev else 1);arm1=spline([sh(1),e1,h1],n=8);early=dev and flip>.04
    if early:add('arm1','b',arm1,top);add('hand1','f',ell(*h1,23,23,18),SKIN)
    # head
    hr=lean*.6+(.1*math.sin(t*2.1) if dev and t>3 else 0);Hd=lambda p:R(xf(p,0,br*1.4,rot=hr*.5,piv=(0,-340)))
    add('neck','f',R(rrect(-24,-366,48,50,14)),SKIN2)
    if not dev:add('puff','f',Hd(spline([(118*math.cos(a)*(1+.045*math.sin(a*9)),-478+112*math.sin(a)*(1+.045*math.cos(a*8)))for a in np.linspace(0,2*math.pi,20)[:-1]],True,5)),HAIR)
    add('ear','f',Hd(ell(-84 if not dev else -86,-428,17,22,16)),SKIN)
    add('head','f',Hd(spline([(-84,-450),(-62,-512),(0,-530),(62,-512),(84,-450),(76,-388),(40,-350),(0,-342),(-40,-350),(-76,-388)],True,6)),SKIN)
    if dev:add('hair','f',Hd(spline([(-90,-448),(-96,-540),(-60,-584),(30,-592),(92,-566),(92,-486),(80,-470),(60,-494),(-40,-500),(-70,-486),(-76,-448)],True,5)),HAIR)
    else:
        add('fringe','f',Hd(spline([(-88,-440),(-84,-508),(-30,-546),(40,-544),(86,-504),(88,-452),(70,-486),(20,-502),(-34,-500),(-68,-480)],True,5)),HAIR)
        add('band','l',Hd(spline([(-78,-498),(-20,-528),(40,-528),(80,-496)],n=7)),CORAL)
    look=9;blink=1 if(t%2.3)>.09 else .12;wide=1.35 if mouth=='o' else 1
    for ex in(-24,40):
        add('eyew','f',Hd(ell(ex,-430,20*wide,23*wide*blink,20)),WHITE);add('eye','f',Hd(ell(ex+look*.6,-428,9,11*blink,14)),HAIR)
        if dev:add('glass','l',Hd(ell(ex,-430,29,29,24)),NAVY)
    lift=-16 if mouth in('o','oh') else 0
    for ex,k in((-24,-1),(40,1)):add('brow','l',Hd([(ex-17,-468+lift+(5 if k<0 else -2)),(ex,-475+lift),(ex+17,-468+lift+(-2 if k<0 else 5))]),HAIR)
    if dev:add('bridge','l',Hd([(5,-432),(11,-432)]),NAVY)
    add('nose','l',Hd(spline([(12,-418),(24,-402),(10,-396)],n=5)),SKIN2)
    m={'smile':('l',spline([(-14,-378),(8,-366),(32,-380)],n=6),HAIR),'flat':('l',[(-10,-374),(26,-374)],HAIR),'grit':('f',rrect(-12,-384,40,16,6),WHITE),'oh':('f',ell(10,-374,9,10,14),HAIR),'o':('f',ell(10,-368,17,22,18),HAIR)}[mouth]
    add('mouth',m[0],Hd(m[1]),m[2])
    if not early:add('arm1','b',arm1,top);add('hand1','f',ell(*h1,23,23,18),SKIN)
    return S,h1,h2
def boxshape(x,y,s,rot,crack=0):
    P=lambda p:xf(p,x,y,s,1,rot);S=[('box','f',P(rrect(-62,-52,124,104,16)),WHITE),('boxbar','f',P(rrect(-62,-52,124,26,10)),BLUE)]
    S+=[('code','l',P([(-22,-8),(-38,10),(-22,28)]),NAVY),('code','l',P([(22,-8),(38,10),(22,28)]),NAVY),('code','l',P([(7,-12),(-7,32)]),DEEP)]
    if crack>0:
        z=[(-62,6),(-34,-6),(-18,18),(6,-2),(26,24),(62,8)];n=max(2,int(round(crack*len(z))));S.append(('crack','l',P(z[:n]),CORAL))
    return S
BW={'arm1':44,'arm2':44,'leg-1':48,'leg1':48}
GY=930;SX={'dev':430,'ops':1450};WX=960
def scene(t,s=1.12):
    """world-space shapes: dev, ops, box, plus the state other drawing needs"""
    d,h1,h2=person('dev',t);o,g1,g2=person('ops',t)
    D=[(n,k,xf(p,SX['dev'],GY,s),c)for n,k,p,c in d];O=[(n,k,xf(p,SX['ops'],GY,s,-1),c)for n,k,p,c in o]
    hw=lambda h,x,f:(x+h[0]*s*f,GY+h[1]*s)
    a,b=hw(h1,SX['dev'],1),hw(h2,SX['dev'],1);A=((a[0]+b[0])/2,(a[1]+b[1])/2-46)
    c,e=hw(g1,SX['ops'],-1),hw(g2,SX['ops'],-1);B=((c[0]+e[0])/2,(c[1]+e[1])/2-46)
    p=box_pos(t,A if t<THROW else(SX['dev']+205*s,GY-425*s),B,430)
    if p is None:p=A;rot=lerp(0,-.5,ss(t,1.15,1.62))
    else:rot=lerp(.2,2*math.pi,cl((t-THROW)/(LAND-THROW)))if t<LAND else math.sin(max(0,t-CRACK)*40)*.09*math.exp(-max(0,t-CRACK)*4)*(t>CRACK)
    return D,O,boxshape(*p,s,rot,cl((t-CRACK)/.2)if t>CRACK else 0),p
def path(c,p,close=False):
    c.move_to(*p[0])
    for q in p[1:]:c.line_to(*q)
    if close:c.close_path()
def surf(w=W,h=H):return C.ImageSurface(C.FORMAT_ARGB32,w,h)
def arr(s):return np.frombuffer(s.get_data(),np.uint8).reshape(s.get_height(),s.get_width(),4)
def tosurf(a):
    a=np.ascontiguousarray(a);return C.ImageSurface.create_for_data(bytearray(a.tobytes()),C.FORMAT_ARGB32,a.shape[1],a.shape[0])
def noise(w,h,scales,seed=1):
    r=np.random.default_rng(seed);o=np.zeros((h,w),np.float32)
    for s,a in scales:o+=a*cv2.resize(r.random((max(2,h//s+1),max(2,w//s+1)),dtype=np.float32)-.5,(w,h),interpolation=cv2.INTER_CUBIC)
    return o
def plen(p):return[math.hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1])for i in range(len(p)-1)]
def cut(p,u):
    if u>=1:return p
    if u<=0:return[]
    L=plen(p);T=sum(L)*u;r=[p[0]]
    for i,l in enumerate(L):
        if T<=l:k=T/(l or 1);r.append(mix(p[i],p[i+1],k));return r
        T-=l;r.append(p[i+1])
    return r
def text(c,s,x,y,size,face,col,center=True,bold=False):
    c.select_font_face(face,C.FONT_SLANT_NORMAL,C.FONT_WEIGHT_BOLD if bold else C.FONT_WEIGHT_NORMAL);c.set_font_size(size);e=c.text_extents(s)
    c.move_to(x-(e[2]/2+e[0] if center else 0),y);c.set_source_rgba(*rgb(col));c.show_text(s);return e[2]
def run(draw,name,times=None):
    if times is not None:
        for t in times:cv2.imwrite(f'{name}_{t:.2f}.png',draw(t)[:,:,:3])
        return
    n=int(FPS*DUR);p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgra','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p',f'{name}.mp4'],stdin=subprocess.PIPE)
    for i in range(n):p.stdin.write(np.ascontiguousarray(draw(i/FPS)).tobytes())
    p.stdin.close();p.wait()
