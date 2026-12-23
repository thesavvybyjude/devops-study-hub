"""three thumbnail designs per video, as canvas artboards (editable text, inline drawings)"""
import sys,os,json,re,html,itertools;sys.path[:0]=['/home/claude/vid','/home/claude/v01']
import icons,engine as E,speak,cairocffi as C
from base import NAVY as INK,DEEP,TEAL,YEL,CORAL
C_=C.Context(C.ImageSurface(C.FORMAT_A8,8,8))
def W(t,face,sz,bold=False):
    C_.select_font_face(face,C.FONT_SLANT_NORMAL,C.FONT_WEIGHT_BOLD if bold else C.FONT_WEIGHT_NORMAL);C_.set_font_size(sz);return C_.text_extents(t)[4]
def fit(t,face,mw,mh,mx,lh,bold=False,maxl=4):
    """best size and line breaks. A new sentence prefers a new line"""
    w=t.split();best=None;SZ=100;ww=lambda a:W(a,face,SZ,bold)
    for n in range(1,min(maxl,len(w))+1):
        for cut in itertools.combinations(range(1,len(w)),n-1):
            c=(0,)+cut+(len(w),);L=[' '.join(w[a:b])for a,b in zip(c,c[1:])];wd=[ww(l)for l in L]
            s=min(mx,mw/max(wd)*SZ,mh/(n*lh));bad=sum(1 for l in L[:-1] if not re.search(r'[.?!,:]"?$',l) and l.split()[-1].lower()in('a','the','of','to','is','an','in','or','and','it','you','your','what'))
            bad+=2*sum(1 for l in L if l.lower()in('of','the','a','in','is','it','and','to'));mid=sum(1 for l in L if re.search(r'[.?!]"? \S',l));q=s*(1-.05*bad-.16*mid)*(1-.10*(max(wd)-min(wd))/max(wd))
            if best is None or q>best[0]:best=(q,int(s),L)
    return best[1],best[2]
n1=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
def pth(P):return'M'+'L'.join(f'{n1(x)} {n1(y)}'for x,y in P)
def svg(parts,out=0):
    """drawing to svg. out = white sticker edge"""
    o=[]
    if out:
        d=''.join(pth(a[1])for a in parts if a[0]in'sf');o.append(f'<path d="{d}" fill="#fff" stroke="#fff" stroke-width="{out*2+8}"/>')
    for a in parts:
        if a[0]=='s':o.append(f'<path d="{pth(a[1])}" fill="none" stroke="{a[3]if len(a)>3 else INK}" stroke-width="{n1(a[2])}"/>')
        elif a[0]=='f':o.append(f'<path d="{pth(a[1])}Z" fill="{a[2]}" stroke="{INK}" stroke-width="{n1(a[3]if len(a)>3 else 7)}"/>')
        else:o.append(f'<text x="{n1(a[2])}" y="{n1(a[3])}" font-size="{n1(a[4])}" fill="{a[5]if len(a)>5 else INK}" text-anchor="middle" font-family="Gochi Hand, cursive">{html.escape(a[1])}</text>')
    return'<g fill-rule="nonzero">'+''.join(o)+'</g>'
def icon(n):return list(icons.I[n]())
def bbox(p):
    X=[q[0]for a in p if a[0]in'sf' for q in a[1]];Y=[q[1]for a in p if a[0]in'sf' for q in a[1]];return min(X),min(Y),max(X),max(Y)
def mark(m,x,y,k):
    if m=='v':q=icons.tick(x,y,1.5*k);S=[q[1]];col=TEAL
    elif m=='x':q=icons.cross(x,y,1.5*k);S=[a[1]for a in q];col=CORAL
    else:return f'<text x="{n1(x)}" y="{n1(y+66*k)}" font-size="{n1(200*k)}" font-family="Gochi Hand, cursive" text-anchor="middle" fill="{CORAL}" stroke="#fff" stroke-width="{n1(22*k)}" paint-order="stroke">?</text>'
    d=''.join(map(pth,S));return f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{n1(46*k)}"/><path d="{d}" fill="none" stroke="{col}" stroke-width="{n1(24*k)}"/>'
def row(src,out=0,mxn=4):
    """the video's opening drawing as one svg group: returns inner svg and its box"""
    its=E.parse(src);o=[];x=0;top,bot=0,0
    its=[q for q in its if q[1]!='term' or q[2]];
    for i,(j,ic,lab,co,mk)in enumerate(its[:mxn]):
        if i:
            if j=='>':
                a=[('s',q[1],q[2]*1.3,INK)for q in E.arrowp([(x+34,6),(x+80,-8),(x+128,4)],w=11,h=34)]
                o.append(svg(a,out));x+=164
            else:x+=54+(70 if ic in(None,'big')or its[i-1][1]in(None,'big')else 0)
        if ic=='term'or ic is None or ic in('big','count'):
            lab=(lab or'').replace('|',' ');f=66 if ic=='term'else 170;w=W(lab,'JetBrains Mono',f)if 0 else len(lab)*f*(.62 if ic=='term'else .56)+(60 if ic=='term'else 0)
            if ic=='term':o.append(f'<rect x="{n1(x)}" y="-70" width="{n1(w)}" height="140" rx="16" fill="#06182a" stroke="{"#fff"if out else INK}" stroke-width="{out*1.2 if out else 8}"/><text x="{n1(x+w/2)}" y="24" font-size="{f}" fill="{YEL}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="600">{html.escape(lab)}</text>')
            else:o.append(f'<text x="{n1(x+w/2)}" y="62" font-size="{f}" fill="{co if isinstance(co,str)and co.startswith("#")else DEEP}" text-anchor="middle" font-family="Schibsted Grotesk, sans-serif" font-weight="800"{" stroke=%s stroke-width=%s paint-order=%s"%(chr(34)+"#fff"+chr(34),chr(34)+str(out*2)+chr(34),chr(34)+"stroke"+chr(34))if out else""}>{html.escape(lab)}</text>')
            X=x+w/2;top=min(top,-80);bot=max(bot,80);x+=w
            if mk and ic!='term':X=x+58-w*.26;x+=110
        else:
            p=icon(ic);a,b,c,d=bbox(p);cy=(b+d)/2;p=E.place(p,x-a,-cy);o.append(svg(p,out));X=x+(c-a)/2;x+=c-a;top=min(top,b-cy);bot=max(bot,d-cy);w=c-a
        for m in mk or'':o.append(mark(m,X+w*.26,46,.95));bot=max(bot,118)
    return''.join(o),(0-22-out,top-22-out,x+30+out,bot+22+out)
CV=[l.rstrip('\n').split('|')for l in open('/home/claude/th/copy.txt')];CV={l[0]:l[1:]for l in CV}
HEAD='''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>%s</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Caveat+Brush&family=Gochi+Hand&family=JetBrains+Mono:wght@600&family=Schibsted+Grotesk:wght@700;800&display=swap" rel="stylesheet">
<style>
body{margin:0}
a{color:#0f5fb5}a:hover{color:#0a2038}
</style>
</helmet>
'''
FOOT='''
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1280,"height":720}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
'''
five=lambda t:html.escape(t,quote=False).replace('5','<span style="font-family: \'Caveat Brush\', cursive; font-size: 1.04em; line-height: 0">5</span>')
def brand(col,mk,mc):return f'<div style="position: absolute; left: 56px; bottom: 40px; display: flex; align-items: center; gap: 14px; font: 800 30px/1 \'Schibsted Grotesk\', sans-serif; color: {col}"><span style="display: grid; place-items: center; width: 48px; height: 48px; border-radius: 12px; background: {mk}; color: {mc}; font-size: 36px; line-height: 1">∞</span><span>Digital Study Hub</span></div>'
def pic(inner,box,x,y,w,h,style='',right=False):
    a,b,c,d=box;k=min(w/(c-a),h/(d-b));ww,hh=(c-a)*k,(d-b)*k;X=x+(w-ww)*(1 if right else .5);Y=y+(h-hh)/2
    return f'<svg aria-hidden="true" viewBox="{n1(a)} {n1(b)} {n1(c-a)} {n1(d-b)}" style="position: absolute; left: {X:.0f}px; top: {Y:.0f}px; width: {ww:.0f}px; height: {hh:.0f}px; overflow: visible; {style}" stroke-linecap="round" stroke-linejoin="round">{inner}</svg>'
def two(L,c1,c2,f=lambda t:html.escape(t,quote=False)):
    """second sentence in another colour"""
    t='\n'.join(L);m=list(re.finditer(r'[.?!]"?\s(?=\S)',t));k=m[-1].end()if m else None
    P=[(t,c1)]if not k else[(t[:k],c1),(t[k:],c2)]
    return''.join(f'<span style="color: {c}">'+f(a).replace('\n','<br>')+'</span>'for a,c in P)
def A(q,src,title):
    sz,L=fit(q,'Hub Hand',1150,300,176,.98,maxl=3);h=len(L)*sz*.98;inner,box=row(src)
    top=44;y=top+h+18;H=720-y-24
    return HEAD%html.escape(title)+f'''<div style="position: relative; width: 1280px; height: 720px; box-sizing: border-box; overflow: hidden; background-color: #fbfcfd; background-image: linear-gradient(#d3e5f1 2px, transparent 2px), linear-gradient(90deg, #d3e5f1 2px, transparent 2px); background-size: 64px 64px">
<h1 style="position: absolute; left: 60px; top: {top}px; width: 1180px; margin: 0; font: 400 {sz}px/.98 'Gochi Hand', cursive; white-space: nowrap">{two(L,INK,'#d43a2c',five)}</h1>
{pic(inner,box,60,y,1160,min(H,400))if box[2]-box[0]>560 else pic(inner,box,420,y,800,H)}
{brand(INK,DEEP,'#fff')if box[2]-box[0]<=560 or H-min(H,400)>90 else ''}
</div>'''+FOOT
def B(t,ic,title):
    sz,L=fit(t,'SchibH',690,400,172,1.0,False,4);p=icon(ic);a,b,c,d=bbox(p);h=len(L)*sz;y0=max(56,(720-90-h)/2-20);w0=max(W(l,'SchibH',sz)for l in L)
    s=svg(p,13);bx=(a-20,b-20,c+20,d+20);uy=y0+h+26
    return HEAD%html.escape(title)+f'''<div style="position: relative; width: 1280px; height: 720px; box-sizing: border-box; overflow: hidden; background: {DEEP}">
<div style="position: absolute; left: 762px; top: 40px; width: 640px; height: 640px; border-radius: 50%; background: {YEL}"></div>
<h1 style="position: absolute; left: 56px; top: {y0:.0f}px; width: 730px; margin: 0; font: 800 {sz}px/1 'Schibsted Grotesk', sans-serif; letter-spacing: -.025em; color: #fff; white-space: nowrap">{'<br>'.join(html.escape(l,quote=False)for l in L)}</h1>
<svg aria-hidden="true" viewBox="0 0 400 30" preserveAspectRatio="none" style="position: absolute; left: 56px; top: {uy:.0f}px; width: {min(640,w0):.0f}px; height: 30px; overflow: visible"><path d="M4 18C70 6 130 8 196 15S330 22 396 8" fill="none" stroke="{YEL}" stroke-width="13" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
{pic(s,bx,790,100,440,500,'transform: rotate(-5deg)')}
{brand('#fff','#fff',DEEP)}
</div>'''+FOOT
def Cc(t,src,title):
    inner,box=row(src,11,4);wide=(box[2]-box[0])/(box[3]-box[1]);cw=min(760,max(400,230*wide+70));ch=min(290,(cw-60)/wide+50)
    sz,L=fit(t,'SchibH',1150,330,196,1.0,False,3);h=len(L)*sz
    x=1240-cw;y=720-ch-26;
    return HEAD%html.escape(title)+f'''<div style="position: relative; width: 1280px; height: 720px; box-sizing: border-box; overflow: hidden; background: {YEL}">
<h1 style="position: absolute; left: 56px; top: {max(40,(720-ch-40-h)/2+8):.0f}px; width: 1200px; margin: 0; font: 800 {sz}px/1 'Schibsted Grotesk', sans-serif; letter-spacing: -.03em; white-space: nowrap">{two(L,INK,'#b3261a')}</h1>
<div style="position: absolute; left: {x-70:.0f}px; top: {y-14:.0f}px; width: {cw:.0f}px; height: {ch:.0f}px; border-radius: 20px; background: #fff; border: 8px solid {INK}; box-sizing: border-box; transform: rotate(-2.5deg)">
{pic(inner,box,18,10,cw-52,ch-36)}
</div>
{brand(INK,INK,YEL)}
</div>'''+FOOT
def videos():
    V=[('01-00','What is DevOps?','code"code"v > wall > server"live"x')]
    for v in speak.videos():
        m=v['mod']
        if v['n']:V.append((v['id'],v['title'],E.S0[m][v['page']['slug']][0]))
        else:V.append((v['id'],v['title'],None))
    return sorted(V)
COV={'11-00':'pipes"green"v + bug"23 holes"x','12-00':'button"1" > tiles"9"v + pointer"0"x','13-00':'laptop > server > gear"?"?','14-00':'calendar > rocket > house"home"v','15-00':'key"stored"x + stopwatch"1 hour"v','02-00':'cert + cert + cert > door"x"x','03-00':'moon + phone + globe"down"x','04-00':'server > router > globe"down"x','05-00':'moon + bell + doc"script"?','06-00':'key > bin + eye?','07-00':'stopwatch + server"1 s"v + globe"9 s"x','08-00':'whale"running"v > globe"blank"x','09-00':'box + crown"root"x','10-00':'whale"container"x + gear"program"v','75-00':'server + server > hourglass"slow"x','76-00':'stopwatch"40"v + pointer"6"x'}
COV.update(json.load(open('/home/claude/th/cov.json')))if os.path.exists('/home/claude/th/cov.json')else None
if __name__=='__main__':
    out='/home/claude/th/project';os.makedirs(out,exist_ok=True);only=sys.argv[1:]
    for i,t,src in videos():
        if only and not any(i.startswith(o)for o in only):continue
        src=src or COV[i];a,b,c,ic=CV[i];n=i.replace('-','')
        for k,s in zip('abc',(A(a,src,t or b),B(b,ic,t or b),Cc(c,src,t or b))):open(f'{out}/{k}{n}.dc.html','w').write(s)
