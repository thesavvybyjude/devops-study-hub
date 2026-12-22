"""Everything the pen can draw. Each icon is a list of strokes in a box of about 240 x 240 around 0,0."""
import sys;sys.path.insert(0,'/home/claude/v01')
from board import *
GREY='#c9dcea';MID='#8da2b5';CARD='#f2c48d';CARD2='#e5a963';GREEN='#9fdcd2';SKY='#dcefff';ROSE='#ffd0ca';LEAF='#6fc3a6';BR='#d9a066'
P=lambda *q:[(float(a),float(b))for a,b in q]
def l(*q,w=8,c=INK):return('s',P(*q),w,c)
def z(*q,w=8,c=INK,n=7):return('s',spline(P(*q),n=n),w,c)
def r(x,y,w,h,q=10,c=WHITE,k=8):return('f',rrect(x,y,w,h,min(q,w/2,h/2)),c,k)
def p(*q,c=WHITE,k=8):q=P(*q);return('f',q+[q[0]],c,k)
def b(*q,c=WHITE,k=8,n=7):return('f',spline(P(*q),closed=True,n=n),c,k)
def e(x,y,a,d=None,c=WHITE,k=8):return('f',ell(x,y,a,d or a,30),c,k)
def o(x,y,a,d=None,w=8,c=INK,a0=0,a1=2*math.pi):return('s',ell(x,y,a,d or a,30,a0,a1),w,c)
def dot(x,y,a=9,c=INK):return('f',ell(x,y,a,a,12),c,4)
def t(s,x,y,size=80,c=INK):return('t',s,x,y,size,c)
def lines(x,y,ws,d=30,w=7,c=INK):return[l((x,y+i*d),(x+q,y+i*d),w=w,c=c if isinstance(c,str)else c[i%len(c)])for i,q in enumerate(ws)]
def tick(x,y,s=1,c=TEAL,w=16):return('s',P((x-34*s,y+2*s),(x-8*s,y+30*s),(x+44*s,y-38*s)),w*s,c)
def cross(x,y,s=1,c=CORAL,w=16):return[l((x-32*s,y-32*s),(x+32*s,y+32*s),w=w*s,c=c),l((x+32*s,y-32*s),(x-32*s,y+32*s),w=w*s,c=c)]
def gearp(cx,cy,q,n):
    a_=[]
    for i in range(n):
        for a,f in((0,.78),(.22,.78),(.32,1.),(.62,1.),(.74,.78)):an=2*math.pi*(i+a)/n;a_.append((cx+q*f*math.cos(an),cy+q*f*math.sin(an)))
    return a_
def star(cx,cy,q,f=.45,n=5):return[(cx+(q if i%2==0 else q*f)*math.sin(math.pi*i/n),cy-(q if i%2==0 else q*f)*math.cos(math.pi*i/n))for i in range(2*n)]
I={}
def ic(f):I[f.__name__.rstrip('_')]=f;return f
col=lambda c,d:c or d
@ic
def laptop(c=None):return[r(-100,-90,200,136,12),r(-86,-76,172,108,6,c or SKY,5),p((-100,56),(100,56),(128,88),(-128,88),c=GREY),*lines(-66,-46,(60,96,40),30,8,(DEEP,TEAL,CORAL))]
@ic
def monitor(c=None):return[r(-115,-95,230,150,12,NAVY),l((0,55),(0,88)),l((-50,90),(50,90),w=10),('s',P((-84,-50),(-60,-30),(-84,-10)),8,YEL),l((-44,-8),(-4,-8),c=YEL)]
@ic
def code(c=None):return[r(-100,-85,200,170,16),r(-100,-85,200,40,14,c or BLUE),l((-32,-10),(-62,20),(-32,50),w=9),l((12,-16),(-12,56),w=9,c=DEEP),l((32,-10),(62,20),(32,50),w=9)]
@ic
def server(c=None):return[r(-90,-110,180,220,14,c or GREY)]+[r(-74,-94+i*50,148,40,6,WHITE,5)for i in range(4)]+[q for i in range(4)for q in(l((-58,-74+i*50),(0,-74+i*50),w=5),dot(50,-74+i*50,8,TEAL))]
@ic
def cloud(c=None):return[b((-110,50),(-128,5),(-90,-30),(-60,-80),(5,-92),(55,-55),(100,-45),(125,5),(100,50),(0,56),c=c or SKY)]
@ic
def wall(c=None):
    q=[]
    for i in range(5):
        n=2 if i%2 else 3;w=220/n;q+=[r(-110+j*w+2,72-i*42,w-4,38,5,['#f0895f','#e8754f','#f5a07c'][(i+j)%3],5)for j in range(n)]
    return q
@ic
def box(c=None):return[r(-90,-40,180,140,6,c or CARD),p((-104,-86),(104,-86),(90,-40),(-90,-40),c=CARD2),l((0,-86),(0,-10),w=7)]
@ic
def openbox(c=None):return[r(-90,-30,180,130,6,c or CARD),l((-90,-30),(-130,-78)),l((90,-30),(130,-78)),l((-90,-30),(90,-30))]
@ic
def clock(c=None):return[e(0,0,105,c=c or YEL),l((0,0),(0,-70),w=9),l((0,0),(48,32),w=12)]+[l((88*math.cos(a),88*math.sin(a)),(97*math.cos(a),97*math.sin(a)),w=7)for a in(0,1.571,3.142,4.712)]
@ic
def stopwatch(c=None):return[r(-18,-122,36,26,5,GREY),e(0,12,100,c=c or WHITE),l((72,-68),(90,-86),w=12),l((0,12),(38,-44),w=10,c=CORAL),o(0,12,74,w=5,c=MID,a0=-1.57,a1=1.2)]
@ic
def phone(c=None):return[r(-62,-115,124,230,20,NAVY),r(-50,-92,100,172,6,c or SKY,4),l((-14,98),(14,98),w=6,c=WHITE)]
@ic
def key(c=None):return[e(-62,0,48,c=c or YEL),o(-66,0,17,w=7),l((-14,0),(110,0),w=16),l((70,0),(70,36),w=13),l((102,0),(102,42),w=13)]
@ic
def keys(c=None):return[o(0,-56,52,w=9),*[q for i,(a,cc)in enumerate(((-.7,YEL),(-.25,CORAL),(.2,GREEN),(.65,BLUE)))for q in(l((52*math.sin(a),-56+52*math.cos(a)),(150*math.sin(a),-56+150*math.cos(a)),w=15,c=cc),l((150*math.sin(a),-56+150*math.cos(a)),(150*math.sin(a)+24,-56+150*math.cos(a)-8),w=11,c=cc))]]
@ic
def lock(c=None):return[('s',P((-50,-14),(-50,-60))+ell(0,-60,50,54,20,math.pi,2*math.pi)+P((50,-14)),16,INK),r(-80,-14,160,124,16,c or YEL),e(0,34,14,c=INK),l((0,40),(0,72),w=11)]
@ic
def openlock(c=None):return[('s',P((-50,-14),(-50,-70))+ell(0,-70,50,54,20,math.pi,1.9*math.pi),16,INK),r(-80,-14,160,124,16,c or GREEN),e(0,34,14,c=INK),l((0,40),(0,72),w=11)]
@ic
def shield(c=None):return[b((0,-112),(60,-86),(98,-84),(96,0),(62,72),(0,114),(-62,72),(-96,0),(-98,-84),(-60,-86),c=c or GREEN),tick(-2,2,1.2,INK,13)]
@ic
def gear(c=None):return[p(*gearp(0,0,110,9),c=c or YEL),e(0,0,36)]
@ic
def gears(c=None):return[p(*gearp(-40,-20,88,9),c=c or YEL),e(-40,-20,27),p(*gearp(78,62,60,7),c=CORAL),e(78,62,18)]
@ic
def doc(c=None):return[p((-78,-110),(38,-110),(80,-66),(80,110),(-78,110),c=c or WHITE),l((38,-110),(38,-66),(80,-66),w=6),*lines(-52,-34,(104,84,104,60),36,7,(DEEP,INK,INK,TEAL))]
@ic
def folder(c=None):return[p((-110,-74),(-26,-74),(-6,-48),(110,-48),(110,84),(-110,84),c=c or YEL),l((-110,-22),(110,-22),w=6)]
@ic
def db(c=None):return[('f',P((-84,-70))+P((-84,72))+ell(0,72,84,30,20,math.pi,0)+P((84,-70))+ell(0,-70,84,30,20,0,math.pi),c or SKY,8),o(0,-70,84,30),o(0,-24,84,30,6,INK,math.pi,0),o(0,24,84,30,6,INK,math.pi,0)]
@ic
def globe(c=None):return[e(0,0,106,c=c or SKY),o(0,0,48,106,6),l((-106,0),(106,0),w=6),z((-92,-52),(0,-38),(92,-52),w=6),z((-92,52),(0,38),(92,52),w=6)]
@ic
def bug(c=None):return[e(0,18,58,74,c or CORAL),e(0,-66,34,26,INK),l((0,-50),(0,90),w=6),*[l((s*54,y),(s*100,y+d),w=8)for s in(-1,1)for y,d in((-16,-26),(20,0),(56,30))],l((-16,-88),(-34,-116),w=7),l((16,-88),(34,-116),w=7)]
@ic
def rocket(c=None):return[b((0,-122),(44,-50),(44,40),(0,58),(-44,40),(-44,-50),c=c or WHITE),e(0,-34,19,c=BLUE),p((-44,10),(-86,64),(-40,48),c=CORAL),p((44,10),(86,64),(40,48),c=CORAL),b((-22,62),(0,120),(22,62),c=YEL,k=6)]
@ic
def bell(c=None):return[('f',spline(P((-90,66),(-66,30),(-62,-34),(0,-92),(62,-34),(66,30),(90,66)))+P((-90,66)),c or YEL,8),l((0,-92),(0,-112),w=12),e(0,84,18,14,INK)]
@ic
def eye(c=None):return[b((-118,0),(-50,-60),(50,-60),(118,0),(50,60),(-50,60),n=8),e(0,0,44,c=c or BLUE),e(0,0,18,c=INK)]
@ic
def chart(c=None):return[l((-104,-96),(-104,92),(110,92),w=9),l((-74,54),(-30,10),(14,28),(94,-70),w=13,c=c or TEAL)]
@ic
def heartbeat(c=None):return[r(-120,-84,240,168,18),l((-96,10),(-40,10),(-16,-50),(12,56),(34,10),(96,10),w=11,c=c or TEAL)]
@ic
def lens(c=None):return[e(-22,-22,78,c=c or SKY),l((36,36),(104,104),w=22),o(-22,-22,52,w=6,c=WHITE,a0=3.4,a1=4.6)]
@ic
def branch(c=None):return[l((-50,-80),(-50,80),w=10),z((-50,40),(20,20),(52,-40),w=10,n=9),e(-50,-86,24,c=YEL),e(-50,86,24,c=c or TEAL),e(54,-62,24,c=CORAL)]
@ic
def mail(c=None):return[r(-112,-74,224,152,10,c or WHITE),l((-108,-68),(0,18),(108,-68)),]
@ic
def door(c=None):return[r(-76,-116,152,232,4,GREY),r(-60,-100,120,216,3,c or BR),e(38,12,10,c=YEL,k=6)]
@ic
def opendoor(c=None):return[r(-76,-116,152,232,4,YEL),p((-76,-116),(20,-80),(20,128),(-76,116),c=c or BR),e(2,26,9,c=YEL,k=6)]
@ic
def house(c=None):return[r(-78,-20,156,128,4,c or WHITE),p((-108,-16),(0,-112),(108,-16),c=CORAL),r(-24,34,48,74,3,BR,7),]
@ic
def building(c=None):return[r(-80,-112,160,222,5,c or SKY),*[r(-58+i*44,-90+j*46,28,30,3,YEL,4)for j in range(3)for i in range(3)],r(-18,56,36,54,3,BR,6)]
@ic
def book(c=None):return[p((-112,-70),(0,-50),(0,92),(-112,72),c=c or SKY),p((112,-70),(0,-50),(0,92),(112,72)),*lines(-90,-32,(66,60,66),30,5),*lines(24,-32,(66,60,66),30,5)]
@ic
def calendar(c=None):return[r(-98,-88,196,190,12),r(-98,-88,196,48,12,c or CORAL),l((-52,-108),(-52,-70),w=11),l((52,-108),(52,-70),w=11)]+[dot(-60+i*40,-6+j*38,8,DEEP if(i+j)%3 else TEAL)for j in range(3)for i in range(4)]
@ic
def coin(c=None):return[e(0,0,88,c=c or YEL),o(0,0,66,w=6),t('$',0,38,120)]
@ic
def money(c=None):return[r(-114,-62,228,124,8,c or GREEN),e(0,0,36),t('$',0,24,70)]
@ic
def scale(c=None):return[l((0,-96),(0,92),w=10),l((-54,96),(54,96),w=12),l((-94,-66),(94,-66),w=9),*[q for s in(-1,1)for q in(l((s*94,-66),(s*94-34,14),w=5),l((s*94,-66),(s*94+34,14),w=5),('f',ell(s*94,14,40,26,16,0,math.pi)+P((s*94+40,14)),YEL if s<0 else GREEN,7))]]
@ic
def funnel(c=None):return[p((-108,-86),(108,-86),(26,16),(26,96),(-26,70),(-26,16),c=c or SKY)]
@ic
def bridge(c=None):return[l((-124,-70),(-40,-18),(40,-18),(124,-70),w=10),l((-124,70),(-40,18),(40,18),(124,70),w=10),*[l((-110+i*44,0),(-86+i*44,0),w=7,c=YEL)for i in range(6)]]
@ic
def map_(c=None):return[p((-112,-70),(-38,-92),(38,-66),(112,-92),(112,72),(38,94),(-38,70),(-112,92),c=c or '#eaf6e6'),l((-38,-92),(-38,70),w=5),l((38,-66),(38,94),w=5),z((-90,50),(-40,0),(20,30),(80,-40),w=9,c=CORAL)]
@ic
def ladder(c=None):return[l((-52,112),(-30,-114),w=11,c=BR),l((52,112),(30,-114),w=11,c=BR)]+[l((-48+i*3.6,78-i*42),(48-i*3.6,78-i*42),w=10,c=BR)for i in range(5)]
@ic
def hammer(c=None):return[l((0,-30),(0,112),w=20,c=BR),r(-76,-92,136,58,10,c or GREY),]
@ic
def wrench(c=None):return[l((-52,82),(40,-24),w=26,c=MID),('s',ell(62,-52,44,44,20,.1,4.6),20,MID)]
@ic
def bin_(c=None):return[p((-70,-56),(70,-56),(54,108),(-54,108),c=c or GREY),l((-88,-60),(88,-60),w=12),l((-26,-82),(26,-82),w=10),*[l((x,-26),(x*.8,78),w=6)for x in(-28,0,28)]]
@ic
def plug(c=None):return[r(-52,-40,104,84,16,c or YEL),l((-24,-40),(-24,-88),w=12),l((24,-40),(24,-88),w=12),z((0,44),(6,84),(50,96),(106,88),w=11)]
@ic
def router(c=None):return[r(-106,10,212,72,14,c or GREY),l((-70,10),(-92,-66),w=9),l((70,10),(92,-66),w=9),dot(-60,46,9,TEAL),dot(-24,46,9,YEL),o(0,-30,28,20,7,DEEP,3.5,5.9),o(0,-30,56,46,7,DEEP,3.5,5.9)]
@ic
def star_(c=None):return[p(*star(0,6,112),c=c or YEL)]
@ic
def trophy(c=None):return[('f',P((-60,-96),(60,-96))+spline(P((60,-96),(52,0),(0,36),(-52,0),(-60,-96))),c or YEL,8),o(-66,-52,28,30,8,INK,1.7,4.8),o(66,-52,28,30,8,INK,-1.7,1.5),l((0,36),(0,74),w=12),r(-46,74,92,28,5,BR)]
@ic
def flag(c=None):return[l((-64,-112),(-64,114),w=11),('f',spline(P((-64,-104),(-10,-118),(40,-92),(100,-104)))+spline(P((100,-104),(100,-16)))+spline(P((100,-16),(40,-4),(-10,-28),(-64,-14))),c or TEAL,8)]
@ic
def finish(c=None):return[l((-84,-110),(-84,110),w=11),r(-84,-104,176,112,3)]+[r(-84+i*44,-104+j*37,44,37,1,INK,2)for j in range(3)for i in range(4)if(i+j)%2==0]
@ic
def gauge(c=None):return[('f',ell(0,40,112,112,30,math.pi,2*math.pi)+P((-112,40)),c or WHITE,9),o(0,40,82,w=14,c=TEAL,a0=math.pi,a1=1.36*math.pi),o(0,40,82,w=14,c=YEL,a0=1.4*math.pi,a1=1.64*math.pi),o(0,40,82,w=14,c=CORAL,a0=1.68*math.pi,a1=1.98*math.pi),l((0,40),(46,-20),w=11),dot(0,40,12)]
@ic
def thermo(c=None):return[('f',P((-20,46),(-20,-90))+ell(0,-90,20,20,12,math.pi,2*math.pi)+P((20,46))+ell(0,72,38,38,20,-.98,4.12),WHITE,8),e(0,74,22,c=CORAL,k=5),l((0,60),(0,-30),w=13,c=CORAL)]
@ic
def bulb(c=None):return[('f',spline(P((-28,44),(-36,14),(-72,-36),(-52,-92),(0,-112),(52,-92),(72,-36),(36,14),(28,44)))+P((-28,44)),c or YEL,8),l((-28,66),(28,66),w=9),l((-18,88),(18,88),w=9),l((-12,40),(-20,-20),(0,0),(20,-20),(12,40),w=6)]
@ic
def bubble(c=None):return[('f',spline(P((-60,58),(-112,20),(-104,-56),(0,-92),(104,-56),(110,20),(40,62),(-10,64)))+P((-50,104),(-60,58)),c or WHITE,8),dot(-44,-14,10,DEEP),dot(0,-14,10,DEEP),dot(44,-14,10,DEEP)]
@ic
def warn(c=None):return[p((0,-104),(116,92),(-116,92),c=c or YEL),l((0,-34),(0,34),w=16),dot(0,64,10)]
@ic
def gate(c=None):return[r(-112,-80,30,190,4,MID),r(82,-80,30,190,4,MID),r(-82,-30,164,34,5,c or CORAL),*[l((-60+i*44,-28),(-78+i*44,2),w=8,c=WHITE)for i in range(4)]]
@ic
def light(c=None):return[r(-46,-116,92,206,20,NAVY),e(0,-76,24,c=CORAL,k=5),e(0,-14,24,c=YEL if c is None else MID,k=5),e(0,48,24,c=TEAL if c is None else MID,k=5),l((0,90),(0,120),w=12)]
@ic
def train(c=None):return[r(-108,-70,200,130,24,c or BLUE),r(-84,-46,60,48,6),r(-8,-46,60,48,6),e(-58,72,20,c=INK),e(42,72,20,c=INK),l((-128,98),(128,98),w=9),l((92,20),(124,60),w=9)]
@ic
def van(c=None):return[r(-116,-62,150,120,8,c or YEL),p((34,-30),(80,-30),(116,16),(116,58),(34,58),c=WHITE),e(-64,64,26,c=INK),e(66,64,26,c=INK),e(-64,64,9,k=3),e(66,64,9,k=3)]
@ic
def pencil(c=None):return[p((-92,58),(56,-90),(92,-54),(-56,94),c=c or YEL),p((-92,58),(-112,112),(-56,94),c='#ffe9c9'),l((28,-62),(64,-26),w=7)]
@ic
def button(c=None):return[r(-100,30,200,64,12,GREY),('f',ell(0,28,74,60,24,math.pi,2*math.pi)+P((-74,28)),c or CORAL,9)]
@ic
def toolbox(c=None):return[r(-108,-26,216,118,10,c or CORAL),l((-46,-26),(-46,-66),(46,-66),(46,-26),w=13),l((-108,20),(108,20),w=7),r(-18,6,36,30,4,YEL,6)]
@ic
def badge(c=None):return[l((-30,-116),(0,-74),(30,-116),w=9,c=DEEP),r(-70,-74,140,182,12,c or WHITE),r(-34,-48,68,58,8,SKY,6),*lines(-44,40,(88,60),30,8)]
@ic
def badges(c=None):return[r(-112,-66,90,132,9,YEL),r(-46,-86,92,140,9),r(22,-66,90,132,9,GREEN),*[l((x-24,20),(x+24,20),w=7)for x in(-67,0,67)],*[r(x-18,-44,36,34,5,SKY,5)for x in(-67,0,67)]]
@ic
def briefcase(c=None):return[l((-36,-48),(-36,-82),(36,-82),(36,-48),w=12),r(-108,-48,216,142,14,c or BR),l((-108,14),(108,14),w=7),r(-16,0,32,30,4,YEL,6)]
@ic
def chip(c=None):return[*[l((-60+i*40,-104),(-60+i*40,104),w=9)for i in range(4)],*[l((-104,-60+i*40),(104,-60+i*40),w=9)for i in range(4)],r(-78,-78,156,156,10,c or GREEN),r(-36,-36,72,72,6,WHITE,6)]
@ic
def disk(c=None):return[r(-90,-106,180,212,14,c or GREY),e(0,-22,66,k=7),e(0,-22,16,c=INK,k=4),l((52,66),(14,-10),w=10,c=MID),dot(-62,82,7,TEAL)]
@ic
def ram(c=None):return[r(-116,-46,232,84,6,c or GREEN),*[r(-98+i*52,-30,38,44,4,NAVY,3)for i in range(4)],*[l((-96+i*32,38),(-96+i*32,60),w=8)for i in range(7)]]
@ic
def receipt(c=None):return[p((-66,-112),(66,-112),(66,104),(44,86),(22,104),(0,86),(-22,104),(-44,86),(-66,104),c=c or WHITE),*lines(-42,-76,(84,56,84,40),38,7,(INK,MID,MID,DEEP))]
@ic
def cert(c=None):return[r(-116,-84,232,150,8,c or '#fff6dc'),*lines(-80,-48,(160,120,90),32,7),p((44,54),(30,116),(56,98),(82,116),(68,54),c=CORAL,k=6),e(56,44,30,c=YEL)]
@ic
def arm(c=None):return[r(-116,70,84,36,6,GREY),l((-74,70),(-60,-30),w=24,c=MID),l((-60,-30),(34,-76),w=22,c=MID),e(-60,-30,20,c=c or YEL),e(34,-76,16,c=YEL),l((34,-76),(74,-20),w=12),l((34,-76),(16,-10),w=12)]
@ic
def ai(c=None):return[r(-88,-64,176,146,30,c or SKY),l((0,-64),(0,-98),w=9),e(0,-106,12,c=CORAL,k=5),t('AI',0,40,110,DEEP)]
@ic
def moon(c=None):return[('f',ell(0,0,96,96,30,.9,5.2)+ell(48,-14,74,80,24,4.55,1.75-.0),c or YEL,8)]
@ic
def sun(c=None):return[('f',ell(0,40,66,66,24,math.pi,2*math.pi)+P((-66,40)),c or YEL,8),l((-120,42),(120,42),w=9)]+[l((86*math.cos(a),40+86*math.sin(a)),(118*math.cos(a),40+118*math.sin(a)),w=9,c=CORAL)for a in(-.4,-.95,-1.57,-2.2,-2.74)]
@ic
def ticket(c=None):return[r(-92,-70,184,140,8,c or YEL),*lines(-66,-34,(132,100,60),34,8),]
@ic
def board_(c=None):return[r(-120,-88,240,176,8),l((-40,-88),(-40,88),w=6),l((40,-88),(40,88),w=6),r(-108,-66,54,40,4,YEL,4),r(-108,-16,54,40,4,CORAL,4),r(-27,-66,54,40,4,GREEN,4),r(54,-66,54,40,4,SKY,4)]
@ic
def room(c=None):return[p((-112,-84),(112,-84),(112,96),(-112,96),c=c or SKY),l((-112,50),(112,50),w=6),r(-26,-46,52,96,3,BR,6)]
@ic
def tiles(c=None):return[r(-100+(i%4)*52+(i//4)*7,58-(i//4)*46,46,42,8,[YEL,CORAL,GREEN,BLUE,SKY][(i*3)%5],6)for i in range(12)]
@ic
def tower(c=None):return[r(-44,-114+i*44,88,40,5,[YEL,CORAL,GREEN,BLUE,SKY][i%5],7)for i in range(3)]+[l((-44,20),(-44,104),w=5,c=MID),l((44,20),(44,104),w=5,c=MID),l((-44,62),(44,62),w=5,c=MID),l((-44,104),(44,104),w=5,c=MID)]
@ic
def stack(c=None):return[r(-90,66-i*26,180,24,4,[YEL,CORAL,GREEN,BLUE,SKY,WHITE,GREY][i%7],6)for i in range(7)]
@ic
def paper_(c=None):return[r(-84+((i*37)%23)-11,84-i*17,168,14,3,c or WHITE,5)for i in range(11)]
@ic
def checkbox(c=None):return[r(-80,-80,160,160,14,c or WHITE,12)]
@ic
def balloon(c=None):return[b((0,-116),(80,-76),(80,0),(20,62),(-20,62),(-80,0),(-80,-76),c=c or CORAL),p((-12,64),(12,64),(0,80),c=c or CORAL),z((0,80),(14,98),(-6,120),w=6)]
@ic
def bag(c=None):return[p((-80,-40),(80,-40),(94,104),(-94,104),c=c or GREEN),o(0,-40,42,56,10,INK,math.pi,2*math.pi)]
@ic
def mask(c=None):return[b((-112,-40),(-40,-52),(0,-34),(40,-52),(112,-40),(92,34),(44,46),(0,12),(-44,46),(-92,34),c=c or NAVY),e(-48,-4,24,16,k=4),e(48,-4,24,16,k=4)]
@ic
def helmet(c=None):return[('f',ell(0,40,96,100,28,math.pi,2*math.pi)+P((-96,40)),c or YEL,9),l((-122,42),(122,42),w=15),l((-20,-54),(-20,36),w=7),l((20,-54),(20,36),w=7)]
@ic
def crown(c=None):return[p((-92,60),(-104,-56),(-48,-6),(0,-88),(48,-6),(104,-56),(92,60),c=c or YEL),dot(-104,-62,9,CORAL),dot(0,-94,9,CORAL),dot(104,-62,9,CORAL)]
@ic
def hash_(c=None):return[l((-26,-96),(-46,96),w=20,c=c or DEEP),l((46,-96),(26,96),w=20,c=c or DEEP),l((-92,-34),(92,-34),w=20,c=c or DEEP),l((-96,36),(88,36),w=20,c=c or DEEP)]
@ic
def feet(c=None):return[q for i,(x,y)in enumerate(((-96,66),(-46,18),(10,30),(54,-30),(100,-50)))for q in(e(x,y,15,24,c or MID,5),dot(x+3,y-32,6,c or MID))]
@ic
def pipes(c=None):return[r(-120,-26,70,52,4,c or GREEN),r(-34,-26,70,52,4,YEL),r(52,-26,70,52,4,CORAL),r(-54,-38,20,76,4,GREY,7),r(34,-38,20,76,4,GREY,7)]
@ic
def envelopes(c=None):return[q for i in range(7)for q in(r(-110+i*12,-104+i*20,150,74,6,[SKY,WHITE,GREEN,YEL,ROSE,WHITE,SKY][i],6),)]+[l((-36,18),(39,64),(112,18),w=6)]
@ic
def plant(c=None):return[p((-46,30),(46,30),(34,106),(-34,106),c=c or CORAL),z((0,30),(-4,-20),(0,-70),w=8,c=LEAF),b((0,-20),(-50,-40),(-66,-84),(-20,-70),c=LEAF,k=6),b((0,-40),(46,-54),(66,-100),(16,-88),c=LEAF,k=6)]
@ic
def tape(c=None):return[r(-122,-20,244,44,3,c or YEL),*[l((-100+i*48,-18),(-124+i*48,22),w=13)for i in range(6)]]
@ic
def eraser(c=None):return[p((-90,30),(20,-80),(90,-20),(-20,90),c=c or ROSE),l((-36,-24),(36,38),w=7),l((-110,108),(0,108),w=7,c=MID)]
@ic
def land(c=None):return[r(-105,-105,210,210,4,c or '#dff2d8'),l((0,-105),(0,105),w=6),l((-105,0),(105,0),w=6),l((0,52),(105,52),w=5),l((52,0),(52,105),w=5)]
@ic
def doors(c=None):return[r(-116,-104,232,208,5,SKY)]+[r(-98+i*52,-84+j*66,36,54,3,[BR,YEL,CORAL,GREEN][(i+j)%4],5)for j in range(3)for i in range(4)]
@ic
def tag(c=None):return[p((-110,-46),(60,-46),(112,0),(60,46),(-110,46),c=c or YEL),e(70,0,9,k=5)]
@ic
def pods(c=None):return[r(-116+i*82,-40,68,76,16,[SKY,GREEN,YEL][i],7)for i in range(3)]
@ic
def pod(c=None):return[r(-70,-70,140,140,34,c or SKY),r(-34,-34,68,68,10,CARD,6)]
@ic
def wheel(c=None):return[e(0,0,86,c=c or SKY),e(0,0,24)]+[l((26*math.cos(a),26*math.sin(a)),(116*math.cos(a),116*math.sin(a)),w=10)for a in[i*math.tau/7-1.57 for i in range(7)]]
@ic
def whale(c=None):return[('f',spline(P((-120,10),(100,10),(112,-20),(124,6),(96,52),(30,88),(-60,84),(-108,50),(-120,10)),n=6),c or BLUE,8)]+[r(-86+i*36,-24-(j*34),32,30,3,SKY,5)for j,m in enumerate((4,2))for i in range(m)]
@ic
def tree(c=None):return[r(-22,-112,92*0+44,40,5,YEL,6),*[l((0,-72),(x,-14),w=7)for x in(-76,0,76)],*[r(x-30,-14,60,40,5,q,6)for x,q in((-76,SKY),(0,GREEN),(76,CORAL))],l((76,26),(76,62),w=7),r(46,62,60,40,5,WHITE,6)]
@ic
def bus(c=None):return[l((-120,0),(120,0),w=16,c=c or TEAL)]
@ic
def switch(c=None):return[r(-56,-100,112,200,18,GREY),r(-26,-60,52,120,10),r(-26,-60,52,60,10,c or CORAL)]
@ic
def catalog(c=None):return[r(-92,-108,184,216,8,c or YEL),*[r(-70+i*78,-84+j*62,62,46,5,[SKY,WHITE,GREEN,ROSE][(i+j)%4],5)for j in range(3)for i in range(2)]]
@ic
def dials(c=None):return[r(-112,-56,224,130,14,c or YEL),*[r(-90+i*64,-34,52,86,6)for i in range(3)],*[t('7',-64+i*64,30,76)for i in range(3)],('s',P((-46,-56),(-46,-74))+ell(0,-74,46,40,16,math.pi,2*math.pi)+P((46,-56)),13,INK)]
@ic
def road(c=None):return[p((-40,-100),(40,-100),(112,104),(-112,104),c=GREY),*[l((0,-84+i*58),(0,-54+i*58),w=10,c=WHITE)for i in range(3)]]
@ic
def pointer(c=None):return[p((-50,-90),(-50,70),(-12,36),(18,100),(48,86),(18,24),(66,20),c=c or WHITE)]
@ic
def desk(c=None):return[l((-112,20),(112,20),w=14,c=BR),l((-92,24),(-92,108),w=11,c=BR),l((92,24),(92,108),w=11,c=BR),r(-46,-66,92,66,6,c or SKY),l((-60,10),(60,10),w=9)]
@ic
def chair(c=None):return[r(-50,-108,100,96,12,c or BLUE),r(-60,8,120,28,8,c or BLUE),l((-46,36),(-56,112),w=11),l((46,36),(56,112),w=11),l((-40,-12),(-40,8),w=9),l((40,-12),(40,8),w=9)]
@ic
def ring(c=None):return[('s',ell(0,0,86,86,50,-math.pi/2,1.5*math.pi),17,c or YEL)]
@ic
def grid40(c=None):return[('f',ell(-108+(i%8)*31,-62+(i//8)*31,9,9,10),(CORAL if i==21 else GREEN),4)for i in range(40)]
@ic
def ship(c=None):return[p((-110,30),(110,30),(76,92),(-76,92),c=c or BLUE),l((0,30),(0,-108),w=9),p((8,-100),(8,10),(84,10),c=WHITE),p((-8,-80),(-8,10),(-70,10),c=YEL)]
@ic
def hourglass(c=None):return[l((-70,-108),(70,-108),w=14,c=BR),l((-70,108),(70,108),w=14,c=BR),p((-54,-100),(54,-100),(8,0),(54,100),(-54,100),(-8,0),c=c or SKY),p((-36,92),(0,46),(36,92),c=YEL,k=4)]
@ic
def seesaw(c=None):return[p((0,20),(40,96),(-40,96),c=GREY),l((-116,-20),(116,60),w=13,c=BR)]
if __name__=='__main__':
    from board import frame,Board
    n=len(I);C_=14;b_=Board();b_.cam=[(0,0,C_*150-150,1080-150,.44)]
    for i,(k,f)in enumerate(I.items()):
        x,y=(i%C_)*300,(i//C_)*320
        q=[(a[0],a[1],a[2]+x,a[3]+y,*a[4:])if a[0]=='t'else(a[0],[(u+x,v+y)for u,v in a[1]],*a[2:])for a in f()]
        b_.draw(-2,.5,q+[('t',k.rstrip('_'),x,y+165,40,DEEP)])
    cv2.imwrite('icons.png',frame(b_,0)[:,:,:3]);print(n)
