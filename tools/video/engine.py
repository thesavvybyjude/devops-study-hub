"""script + scene notes -> a board that draws itself in time with the voice"""
import re,sys,json,os
sys.path.insert(0,'/home/claude/v01');sys.path.insert(0,'/home/claude/vid')
import icons;from icons import *;import board as BD
import soundfile as sf
from speak import videos,speak
import hashlib
key=lambda l:hashlib.sha1(speak(l).encode()).hexdigest()[:14]
VO='/home/claude/vid/vo/'
S0={};k_=None
for l_ in open('/home/claude/vid/scenes.txt'):
    l_=l_.rstrip('\n')
    if l_.startswith('@'):k_=l_[1:];S0.setdefault(k_,[] if k_[0]=='c' and k_[1:].isdigit() else {});continue
    if not l_:continue
    if isinstance(S0[k_],list):S0[k_].append(l_)
    else:q=re.split(r' \| ',l_);S0[k_][q[0]]=q[1:]
IT=re.compile(r'\s*(?:([a-z]\w*))?\s*(?:"((?:[^"\\]|\\.)*)")?(?::([a-z]))?([xv?]*)\s*')
CL={'t':TEAL,'r':CORAL,'b':BLUE,None:INK}
def parse(s):
    """'laptop"a"v > wall + server"b"x' -> [(join, icon, label, colour, marks)]"""
    o=[];i=0;j=None
    while i<len(s):
        m=IT.match(s,i);assert m.end()>i,(s,i)
        o.append((j,m[1],(m[2]or'').replace('\\"','"'),CL.get(m[3],INK),m[4]));i=m.end()
        if i<len(s):assert s[i] in'+>',(s,s[i:]);j=s[i];i+=1
        if o[-1][1]and o[-1][1]not in icons.I and o[-1][1]not in('term','big','count'):raise ValueError(o[-1][1]+' in '+s)
    return o
def place(parts,x,y,s=1):
    f=lambda q:[(a*s+x,b*s+y)for a,b in q]
    return[('t',a[1],a[2]*s+x,a[3]*s+y,a[4]*s,*a[5:])if a[0]=='t'else((a[0],f(a[1]),a[2]*s,*a[3:])if a[0]=='s'else('f',f(a[1]),a[2],(a[3]if len(a)>3 else 7)*s))for a in parts]
def arrowp(P,c=INK,w=8,h=30):
    P=spline(P,n=12);(x,y),(u,v)=P[-1],P[-5];a=math.atan2(y-v,x-u);return[('s',P,w,c),('s',[(x-h*math.cos(a-.5),y-h*math.sin(a-.5)),(x,y),(x-h*math.cos(a+.5),y-h*math.sin(a+.5))],w,c)]
LS=54
def wrap(s,mx):
    """label on one or two lines"""
    if textw(s,LS)<=mx or ' 'not in s:return[s]
    w=s.split();return min(([' '.join(w[:i]),' '.join(w[i:])]for i in range(1,len(w))),key=lambda q:max(textw(a,LS)for a in q))
class Film:
    def __init__(s,v):
        s.v=v;s.b=Board();s.b.sfx=[];s.vc=[];s.t=.35;s.M={};s.last=0;s.pad=set();s.P={}
    # --- words and time
    def say(s,line,gap):
        x,sr=sf.read(VO+key(line)+'.wav');d=len(x)/sr;t0=s.t;s.vc.append((key(line),t0));s.t=t0+d+gap
        def at(word,frac):
            """about when a word is said"""
            q=line.lower();w=re.sub(r'[^a-z0-9 ]','',word.lower()).split()
            for a in w:
                if len(a)>3 or a==w[0]:
                    i=q.find(a[:6])
                    if i>=0 and len(a)>1:return max(t0,t0+d*i/len(q)-.25)
            return t0+d*frac
        return t0,d,at
    def fx(s,n,t,g=.6):s.b.sfx.append((n,t,g))
    def cam(s,t0,t1,x,y,z):
        K=s.b.cam
        if K and t0<K[-1][1]+.02:t0=K[-1][1]+.02
        s.b.cam.append((t0,max(t1,t0+.45),x,y,z))
    def fit(s,q,mx=1.25,pw=150,ph=110,mn=.3):
        x0,y0,x1,y1=q;return(x0+x1)/2,(y0+y1)/2,max(mn,min(mx,W/(x1-x0+2*pw),H/(y1-y0+2*ph)))
    # --- marks
    def mark(s,t,x,y,m,k=1):
        i0=len(s.b.I);s.mark_(t,x,y,m,k);return s.b.I[i0:]
    def mark_(s,t,x,y,m,k=1):
        if m=='v':s.b.draw(t,.3,[('s',tick(x,y,1.55*k)[1],34*k,PAPER)],quiet=True);s.b.draw(t,.3,[tick(x,y,1.55*k,TEAL,15)]);s.fx('ding',t+.2,.45)
        elif m=='x':
            for a in cross(x,y,1.55*k,CORAL,15):s.b.draw(t,.3,[('s',a[1],36*k,PAPER)],quiet=True)
            s.b.draw(t,.34,cross(x,y,1.55*k,CORAL,15));s.fx('buzz',t+.1,.25)
        else:s.b.draw(t,.35,[('t','?',x,y+60*k,190*k,CORAL)])
    # --- a row of things
    def row(s,src,cx,cy,t0,d,at,scale=1.35,room=1640,back=.8):
        """draw a scene centred on cx,cy during a line. Returns box and item centres"""
        its=parse(src);G=[]
        for j,ic_,lab,co,mk in its:
            if ic_=='term':
                L_=lab.split('|')if' | 'not in lab else[lab];w=max(textw(a,62)for a in L_)+90;G.append([w,140+len(L_)*78,L_])
            elif ic_=='big':G.append([textw(lab,330)+20,300,None])
            elif ic_=='count':G.append([260,260,None])
            elif ic_ is None:G.append([textw(lab,200)+30+(170 if mk or len(G)in s.pad else 0),200,None])
            else:
                L_=wrap(lab,330)if lab else[];G.append([max([250*scale]+[textw(a,LS)for a in L_]),250*scale,L_])
        gaps=[0]+[150 if q[0]=='>'else 80 for q in its[1:]];tw=sum(g[0]for g in G)+sum(gaps);x=cx-tw/2;n=len(its);C_=[];tl=t0
        TA=[]
        for i,(j,ic_,lab,co,mk)in enumerate(its):
            q=at(lab,back*i/n)if lab and ic_ not in('term','count')else t0+d*back*i/n
            TA.append(max(q,TA[-1]+.5)if TA else max(t0,min(q,t0+d*.35)))
        if TA[-1]>t0+d*.84:TA=[t0+d*.84*i/n for i in range(n)]      # too bunched for one pen: share the line out evenly
        TA.append(t0+d+.1)
        for i,((j,ic_,lab,co,mk),(w,h,L_))in enumerate(zip(its,G)):
            x+=gaps[i];X=x+w/2;ta=TA[i];du=max(.38,min(1.15,TA[i+1]-ta-(.24 if i+1<n and its[i+1][0]=='>'else .04)))
            if j=='>':s.b.draw(max(tl,ta-.22),.24,arrowp([(x-gaps[i]+22,cy+8),(x-gaps[i]/2,cy-12),(x-22,cy)],INK,9,28));
            if ic_=='term':
                hh=G[i][1];y0=cy-hh/2;s.b.draw(ta,.3,[('f',rrect(x,y0,w,hh,20),NAVY,8)]+[('s',ell(x+36+a*34,y0+34,8,8,10),7,c_)for a,c_ in enumerate((CORAL,YEL,TEAL))])
                s.b.draw(ta+.3,max(.6,du),[('t',a,x+45,y0+118+m*78,62,YEL if a.startswith('$')else WHITE,'l')for m,a in enumerate(L_)]);bot=cy+hh/2;top=y0
            elif ic_=='big':s.b.draw(ta,.6,[('t',lab,X,cy+115,330,DEEP)]);s.fx('thud',ta+.1,.4);top,bot=cy-170,cy+140
            elif ic_=='count':
                e_=t0+d;s.b.draw(e_+.1,.2,[('s',ell(X,cy,110,110,40),7,GREY)]);s.b.draw(e_+.3,2.7,[('s',ell(X,cy,110,110,60,-math.pi/2,1.5*math.pi),18,YEL)],quiet=True)
                for q,a in enumerate('321'):s.b.draw(e_+.3+q*.9,.22,[('t',a,X,cy+52,160,INK)],off=e_+.3+(q+1)*.9 if q<2 else 1e9);s.fx('tock',e_+.3+q*.9,.5)
                top,bot=cy-120,cy+120
            elif ic_ is None:
                k0=len(s.b.I);pd=mk or i in s.pad;Xt=X-(85 if pd else 0)
                if pd:s.P[i]=(X+w/2-75,cy)
                s.b.draw(ta,du,[('t',lab,Xt,cy+70,200,co)])
                if re.fullmatch(r'\d{3}',lab):          # the main hand writes 5 like S, so big codes get another one
                    for it in s.b.I[k0:]:it.font='Caveat Brush';it.size=230;it.x=Xt-textw(lab,230,'Caveat Brush')/2
                top,bot=cy-110,cy+110
            else:
                s.b.draw(ta,du*.72,place(icons.I[ic_](),X,cy,scale));top,bot=cy-125*scale,cy+125*scale
                for m,a in enumerate(L_):s.b.draw(ta+du*.72+m*.16,max(.2,du*.3),[('t',a,X,cy+125*scale+56+m*54,LS,INK)])
                bot+=70+54*max(0,len(L_)-1)if L_ else 0
            tm=ta+du+.02
            mx_,my_=(X+70*scale,cy+40*scale)if ic_ else(X+w/2-75,cy)
            for m in mk:s.M[(i,cx)]=(mx_,my_),s.mark(min(tm,t0+d+.12),mx_,my_,m,scale*.85)
            C_.append((X,cy));tl=ta+.18;x+=w;G[i]=(top,bot)
        return(cx-tw/2,min(g[0]for g in G),cx+tw/2,max(g[1]for g in G)),C_
    def write(s,txt,cx,y,size,t,dur,c,mx=1500):
        w=txt.split();L_=[' '.join(w)]
        if textw(txt,size)>mx:L_=min(([' '.join(w[:i]),' '.join(w[i:])]for i in range(1,len(w))),key=lambda q:max(textw(a,size)for a in q))
        s.b.draw(t,dur,[('t',a,cx,y+i*size*1.02,size,c)for i,a in enumerate(L_)]);m=max(textw(a,size)for a in L_);return(cx-m/2,y-size*.8,cx+m/2,y+(len(L_)-1)*size+size*.3)
U=lambda a,b:(min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3]))
def outro(f,x,y,l1,l2):
    w=l1.split();wd=min([textw(l1,150)]+[max(textw(' '.join(w[:i]),150),textw(' '.join(w[i:]),150))for i in range(1,len(w))]) if textw(l1,150)>1500 else 0
    q=f.write(l1,x,y-60,150 if wd<1560 else 150*1560/wd,f.t+.3,.9,INK);e_=q[3];f.cam(f.t-.35,f.t+.55,x,(q[1]+e_+230)/2,1.0);f.b.draw(f.t+1.15,.35,[('s',spline([(x-330,e_+40),(x-100,e_+28),(x+120,e_+44),(x+330,e_+30)],n=10),10,YEL)])
    f.b.draw(f.t+1.5,.8,[('t',l2,x,e_+175,92,DEEP)]);f.fx('ding',f.t+1.4,.5)
def link(b,t,p,q,cy):
    """the pale line from one drawing to the next. p = (cx, box, cy) of the last one"""
    if abs(cy-p[2])<400:
        r=q[0]>p[1][0];A=(p[1][2]+40 if r else p[1][0]-40,p[2]);B=(q[0]-50 if r else q[2]+50,cy);m=((A[0]+B[0])/2,(A[1]+B[1])/2+50)
    else:A=(p[0],p[1][3]+50);B=((q[0]+q[2])/2,q[1]-60);m=((A[0]+B[0])/2+60,(A[1]+B[1])/2)
    b.draw(t,.35,[('s',spline([A,m,B],n=12),10,'#b9cfe0')],quiet=True)
def lesson(v):
    f=Film(v);b=f.b;d_=S0[v['mod']][v['page']['slug']];src,ans,fin,nodes=d_[:4];L=v['lines'];s=v['src'];pg=v['page']
    # hook
    t0,d,at=f.say(L[0],.55);f.pad={int(a[0])-1 for a in fin.split()};bx,C_=f.row(src,0,0,t0-.25,d,at);f.pad=set();x,y,z=f.fit(bx,1.2);b.cam.append((0,0,x,y,z*1.12));f.cam(.02,1.6,x,y,z)
    # question
    t0,d,at=f.say(L[1],1.25);q=f.write(L[1],0,bx[3]+190,120,t0,max(.8,d*.95),CORAL);bq=U(bx,q);f.cam(t0-.4,t0+.5,*f.fit(bq,1.2,130,80))
    full=bq;mid=L[2:-2]
    if len(d_)>4:                      # hand-written middle: one drawing per spoken beat, on a winding path
        sc=[re.match(r'(?:(\d)\*)?(.*)',q).groups()for q in d_[4].split(' ;; ')];assert sum(int(q[0]or 1)for q in sc)==len(mid),(v['id'],mid);px=0;mi=0
        for i,(m_,a)in enumerate(sc):
            m_=int(m_ or 1);G=mid[mi:mi+m_];mi+=m_;P0=[f.say(q,.28 if j<m_-1 else .5)for j,q in enumerate(G)];t0=P0[0][0];d=P0[-1][0]+P0[-1][1]-t0
            def at(word,frac,P0=P0,G=G,t0=t0,d=d):
                w=re.sub(r'[^a-z0-9 ]','',word.lower()).split()
                for (u,_,h),q in zip(P0,G):
                    if any(len(z)>1 and z[:6]in q.lower()for z in w if len(z)>3 or z==w[0]):return max(t0,h(word,0))
                return t0+d*frac
            cx=bq[2]+1150+(i%2 if(i//2)%2==0 else 1-i%2)*1850;cy=-300+(i//2)*1080+(i%2)*90
            q,_=f.row(a,cx,cy,t0-.1,d,at,1.45);f.cam(t0-.55,t0+.45,*f.fit(q,1.25));full=U(full,q)
            if i:link(b,t0-.35,px,q,cy)
            px=(cx,q,cy)
    else:
        N=[n['id']for n in pg['motion']['nodes']];lab={n['id']:n['label']for n in pg['motion']['nodes']};ik=dict(zip(N,nodes.split()));assert len(ik)==len(N),(v['id'],N,nodes)
        n=len(N);cols=n if n<=4 else math.ceil(n/2);X0=bq[2]+620;pos={}
        for i,a in enumerate(N):
            rw=i//cols;c=i%cols
            if rw and n>=6:c=cols-1-c          # snake, so the next thing is always beside the last one
            off=(cols-(n-cols))/2 if rw and n<6 else 0;pos[a]=(X0+(c+off)*620,-60 if n<=4 else(-330+rw*640))
        seen=set();box={};ar={};bad={};steps=pg['motion']['steps'];circ=[]
        def nb(a):return(pos[a][0]-215,pos[a][1]-200,pos[a][0]+215,pos[a][1]+310)
        def show(a,t,du=.75):
            if a in seen:return
            seen.add(a);x,y=pos[a];L_=wrap(lab[a],400);b.draw(t,du*.68,place(icons.I[ik[a]](),x,y,1.3))
            for m,q in enumerate(L_):b.draw(t+du*.68+m*.15,max(.2,du*.3),[('t',q,x,y+246+m*52,LS,INK)])
        offs={}  # badges get replaced
        for i,st in enumerate(steps):
            t0,d,at=f.say(st['say'],.5);use=[]
            fl=st.get('flow')or[];gl=st.get('glow')or[];bg=[q for q in st.get('badge')or[]]
            for a in[q for e in fl for q in e]+gl+[q['node']for q in bg]:
                if a not in use:use.append(a)
            if i==len(steps)-1:use+=[a for a in N if a not in seen and a not in use]
            new=[a for a in use if a not in seen];tt={};tl=t0-.1
            for j,a in enumerate(new):
                q=min(max(tl,at(lab[a],j/max(1,len(new))*.6)-.15),t0+d*(.25+.5*(j+1)/len(new))-.3);q=max(q,tl);show(a,q);tt[a]=q;tl=q+.5
            foc=use or N;q=None
            for a in foc:q=nb(a)if q is None else U(q,nb(a))
            if any(pos[a][1]==pos[c][1]and abs(pos[a][0]-pos[c][0])>700 for a,c in fl):q=U(q,(q[0],q[1]-230,q[2],q[3]))
            f.cam(t0-.55,t0+.4,*f.fit(q,1.12,90,50));full=U(full,q)
            m0=max([t0+.1]+[tt[a]+.75 for a in tt]);m1=max(m0+.2,t0+d*.9);acts=[('a',e)for e in fl]+[('b',q)for q in bg]+([('g',a)for a in gl]if gl and len(gl)<3 else[])+[('h',a)for a in st.get('hide')or[]]
            for j,(k,a)in enumerate(acts):
                q=m0+(m1-m0)*j/len(acts)
                if k=='a':
                    if a[0]in tt and a[1]in tt:q=max(tt[a[1]]-.05,t0)
                    (x0,y0),(x1,y1)=pos[a[0]],pos[a[1]];dx,dy=x1-x0,y1-y0;h=math.hypot(dx,dy);ux,uy=dx/h,dy/h;same=abs(dy)<1
                    au=abs(uy);r0=185 if same else(215 if y1<y0 else min(330,300/max(au,.3)));r1=185 if same else(min(350,325/max(au,.3)) if y1<y0 else(265 if au>.5 else 215))
                    if same and h>700:                       # hop over what's in between
                        P_=[(x0+ux*60,y0-285),((x0+x1)/2,y0-345-h*.03),(x1-ux*60,y1-285)]
                    else:
                        sd=26 if tuple(a[::-1])in ar else(-14 if same else 0);P_=[(x0+ux*r0-uy*sd,y0+uy*r0+ux*sd),(x0+dx/2-uy*(sd*2),y0+dy/2+ux*(sd*2)),(x1-ux*r1-uy*sd,y1-uy*r1+ux*sd)]
                    if tuple(a)in ar:b.draw(q,.35,[('s',spline(P_,n=12),16,YEL)],quiet=True);b.draw(q+.05,.35,arrowp(P_,DEEP,9,30))
                    else:b.draw(q,.38,arrowp(P_,DEEP,9,30))
                    ar[tuple(a)]=1;f.fx('pop',q+.3,.3)
                elif k=='b':
                    nd=a['node'];x,y=pos[nd];tx=a.get('text','')
                    if nd in bad:
                        for it in bad[nd]:it.off=min(it.off,q)
                        bad[nd]=[]
                    if not tx:continue
                    i0=len(b.I);w=textw(tx,58)+46;yy=y-228;b.draw(q,.02,[('f',rrect(x-w/2,yy-50,w,76,16),'#fff1b8',5)],quiet=True);b.draw(q+.02,.42,[('t',tx,x,yy+8,58,DEEP)]);bad[nd]=b.I[i0:];f.fx('pop',q,.3)
                elif k=='g':
                    x,y=pos[a]
                    for it in circ:it.off=min(it.off,t0)
                    i0=len(b.I);b.draw(q,.4,[('s',spline([(x-30,y-196),(x+168,y-150),(x+196,y+30),(x+90,y+178),(x-110,y+176),(x-198,y+10),(x-150,y-160),(x+30,y-206)],n=9),9,TEAL)]);circ=[]if len(gl)>1 else b.I[i0:]
                elif k=='h':x,y=pos[a];f.mark(q,x,y,'x',1.5)
    # the answer, back on the first drawing
    f.t+=.25;t0,d,at=f.say(L[-2],.6);y0=q0=bq[3]+150;q=f.write(ans,0,bq[3]+150,130,t0+d*.12,max(.9,min(1.8,d*.5)),TEAL);bz=U(bq,q);f.cam(t0-.85,t0+.35,*f.fit(bz,1.2,130,70));full=U(full,bz)
    for j,a in enumerate(fin.split()):
        n_=int(a[0])-1;X,Y=C_[n_];tm=t0+d*.62+j*.35;old=f.M.get((n_,0))
        if old:
            for it in old[1]:it.off=tm
        f.mark(tm,*(old[0]if old else f.P.get(n_,(X+80,Y+45))),a[1],1.15)
    t0,d,at=f.say(L[-1],.45);tx,ty=0,full[3]+1300
    f.cam(t0-.5,t0+.75,*f.fit(full,1,200,200,.12));outro(f,tx,ty,v['title'],'exercise below  -  Digital Study Hub');s_=f;f.end=f.t+3.3;return f
def cover(v):
    f=Film(v);b=f.b;sc=S0['c'+v['id'][:2]];L=v['lines'];assert len(sc)==len(L),(v['id'],len(sc),len(L));full=None;px=None
    for i,(ln,a)in enumerate(zip(L,sc)):
        pause='count'in a;t0,d,at=f.say(ln,3.2 if pause else .55);cx=(i%4 if(i//4)%2==0 else 3-i%4)*2150;cy=(i//4)*1250+(i%2)*120
        q,_=f.row(a,cx,cy,t0-.1 if i else t0-.25,d,at,1.45);z=f.fit(q,1.25)
        if i==0:b.cam.append((0,0,z[0],z[1],z[2]*1.12));f.cam(.02,1.6,*z)
        else:
            f.cam(t0-.55,t0+.45,*z);link(b,t0-.4,px,q,cy)
        px=(cx,q,cy);full=q if full is None else U(full,q)
    f.t+=.1;f.cam(f.t,f.t+1.3,*f.fit(full,1,250,250,.1));f.t+=2.4
    import json as J;m=J.load(open('/home/claude/devops-study-hub/data/'+v['mod']+'.json'));outro(f,(full[0]+full[2])/2,full[3]+1400,m['title'],'free lessons  -  Digital Study Hub');f.end=f.t+3.3;return f
def build(v):return lesson(v)if v['kind']=='lesson'else cover(v)
# ---------- fast frames: finished ink is kept in four wobbling copies, only the live stroke is drawn ----------
class Live:
    def __init__(s,f):
        s.end=f.end;s.b=b=f.b;b.pens=sorted([i for i in b.I if i.k in'st'and not i.quiet],key=lambda i:i.t0)
        for i in b.I:
            if i.k!='t':i.p=[tuple(map(float,q))for q in i.p]
        s.A=[(i,np.array(i.p)if i.k!='t'else None)for i in b.I];s.hold=None;s.base=(None,);s.offs=sorted({i.off for i in b.I if i.off<1e8})
    def ink(s,c,it,P,t,k,thin):
        """one item"""
        u=cl((t-it.t0)/max(1e-6,it.t1-it.t0))
        if it.k=='f':
            Q=wobn(P,k,WOB);poly(c,Q);c.close_path();c.set_source_rgba(*rgb(PAPER,min(1,u*2)));c.fill()
            if it.col!=WHITE:c.save();poly(c,Q+[4,3]);c.close_path();c.clip();c.set_source(tex(it.col));c.paint_with_alpha(u);c.restore()
        elif it.k=='s':
            Q=np.array(cut(it.p,max(.004,u)))if u<1 else P
            if len(Q)>1:poly(c,wobn(Q,k,WOB));c.set_line_width(it.w*(thin if it.w<20 else 1));c.set_source_rgba(*rgb(it.col));c.stroke()
        else:
            g=[glyph(ch,it.font)for ch in it.txt];X=it.x+1.2*math.sin(k*2);Y=it.y+1.2*math.cos(k*3);c.select_font_face(it.font);c.set_font_size(it.size);c.set_source_rgba(*rgb(it.col))
            if u>=1:c.move_to(X,Y);c.show_text(it.txt);return
            tot=sum(sum(len(l)for l in a[1])+2 for a in g);n=u*tot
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
    def setup(s,su,w,h,x,y,z):
        c=C.Context(su);c.translate(w/2,h/2);c.scale(z,z);c.translate(-x,-y);c.set_line_cap(C.LINE_CAP_ROUND);c.set_line_join(C.LINE_JOIN_ROUND);return c
    def vis(s,it,x,y,z,t,w=W,h=H):
        q=it.box;hw,hh=w/2/z+60,h/2/z+60;return it.t0<=t<it.off and not(q[2]<x-hw or q[0]>x+hw or q[3]<y-hh or q[1]>y+hh)
    def frame(s,t):
        b=s.b;x,y,z=b.view(t);k=int(t*7)%4;K=b.cam;mv=next((i for i,q in enumerate(K)if q[0]<=t<q[1]),None);tq=t
        if mv is None and t>=K[0][0]:      # between camera moves the slow drift and the wobble step 7.5 times a second; the pen stays at 30
            tq=max(int(t*7.5+1e-6)/7.5,max((q[1]for q in K if q[1]<=t),default=0));k=int(tq*7.5+1e-6)%4;x,y,z=b.view(tq)
        if mv is not None or t<K[0][0]:
            su=surf();c=s.setup(su,W,H,x,y,z);BD.paper(c,x,y,z);th=max(1,.42/z)
            for it,P in s.A:
                if s.vis(it,x,y,z,t):s.ink(c,it,P,t,k,th)
            s.hold=None
        else:
            nx=next((q[0]for q in K if q[0]>t),1e7);g=(nx,sum(o<=t for o in s.offs))
            if s.hold!=g:
                z1=max(z,b.view(min(nx-1e-4,s.end))[2]);s.w,s.h=int(W*z1/z)+8,int(H*z1/z)+8;s.z1=z1;s.xy=(x,y);s.hold=g;s.c=[None]*4;s.q=[(it,P)for it,P in s.A if it.off>t and s.vis(it,x,y,z,nx-1e-6 if it.t0<nx else t)]
            th=max(1,.42/s.z1)
            if s.c[k]is None:su=surf(s.w,s.h);c=s.setup(su,s.w,s.h,*s.xy,s.z1);BD.paper(c,*s.xy,s.z1*W/s.w);s.c[k]=[su,c,0,set()]
            C_=s.c[k]
            if s.base[0]!=(g,tq):
                for i in range(C_[2],len(s.q)):
                    it,P=s.q[i]
                    if it.t0>t:continue
                    if it.t1>t:break
                    if i in C_[3]:continue
                    s.ink(C_[1],it,P,1e9,k,th);C_[3].add(i)
                while C_[2]<len(s.q)and C_[2]in C_[3]:C_[2]+=1
                C_[0].flush();a=arr(C_[0]);r=z/s.z1;s.base=((g,tq),cv2.warpAffine(a,np.float32([[r,0,W/2-r*s.w/2],[0,r,H/2-r*s.h/2]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE))
            out_=s.base[1].copy()
            su=C.ImageSurface.create_for_data(out_,C.FORMAT_ARGB32,W,H);c=s.setup(su,W,H,x,y,z);th=max(1,.42/z)
            for i in range(C_[2],len(s.q)):
                it,P=s.q[i]
                if it.t0<=t and i not in C_[3]:s.ink(c,it,P,t,k,th)
        act=[i for i in b.pens if i.t0<=t<i.t1];scr=lambda p:((p[0]-x)*z+W/2,(p[1]-y)*z+H/2);home=(W+260,H*.92)
        if act:P=scr(tipat(act[-1],t))
        else:
            pr=[i for i in b.pens if i.t1<=t];nxt=next((i for i in b.pens if i.t0>t),None);a=max(pr,key=lambda i:i.t1)if pr else None
            pa=scr(tipat(a,a.t1))if a else home;pn=scr(tipat(nxt,nxt.t0))if nxt else home;ta=a.t1 if a else-1;tn=nxt.t0 if nxt else 1e9
            if tn-ta<.75:u=ss(t,ta,tn);P=mix(pa,pn,u);P=(P[0],P[1]-40*math.sin(math.pi*u))
            else:P=mix(pa,home,ss(t,ta,ta+.4))if t<tn-.35 else mix(home,pn,ss(t,tn-.35,tn))
        if-300<P[0]<W+250:pen(C.Context(su),P[0],P[1],1.05)
        su.flush();s.keep=su,s.base;return arr(su)      # the picture must outlive this call
if __name__=='__main__':
    # check every scene note, then a sheet of stills
    V={v['id']:v for v in videos()}
    if sys.argv[1]=='check':
        for v in V.values():
            if v['kind']=='cover':
                sc=S0['c'+v['id'][:2]];assert len(sc)==len(v['lines']),(v['id'],len(sc),len(v['lines']));[parse(a)for a in sc]
            else:
                d=S0[v['mod']][v['page']['slug']];parse(d[0])
                if len(d)>4:
                    sc=[re.match(r'(?:(\d)\*)?(.*)',q).groups()for q in d[4].split(' ;; ')];[parse(a)for _,a in sc]
                    if sum(int(q[0]or 1)for q in sc)!=len(v['lines'])-4:print(v['id'],v['lines'][2:-2])
                else:
                    n=len(v['page']['motion']['nodes'])
                    if n!=len(d[3].split())or any(q not in icons.I and q+'_'not in icons.I for q in d[3].split()):print(v['id'],n,d[3])
        sys.exit()
    f=build(V[sys.argv[1]]);print('end',round(f.end,1),'cams',len(f.b.cam));L_=Live(f);import time
    T=[float(a)for a in sys.argv[3:]]or[min(f.end-.1,q[0]-.3)for q in f.b.cam[2:]]+[f.end-.2];I_=[]
    for t_ in T:I_.append(cv2.resize(L_.frame(t_)[:,:,:3],(960,540),interpolation=cv2.INTER_AREA))
    n=3 if len(I_)>4 else 2
    while len(I_)%n:I_.append(I_[0]*0)
    cv2.imwrite(sys.argv[2],np.vstack([np.hstack(I_[i:i+n])for i in range(0,len(I_),n)]))
