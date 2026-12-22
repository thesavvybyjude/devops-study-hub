import subprocess
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.boundsPen import BoundsPen
fp=lambda n:subprocess.check_output(['fc-match','-f','%{file}',n]).decode()
a=TTFont(fp('Gochi Hand'));b=TTFont(fp('Caveat Brush'));print(list(a.keys()))
ga,gb=a.getGlyphSet(),b.getGlyphSet();na,nb=a.getBestCmap()[53],b.getBestCmap()[53]
def bd(gs,n):
    p=BoundsPen(gs);gs[n].draw(p);return p.bounds
six=bd(ga,a.getBestCmap()[ord('6')]);f=bd(gb,nb);k=(six[3]-six[1])/(f[3]-f[1])*.97;print(six,f,k)
t=TTGlyphPen(None);w=ga[na].width
sx=k*1.14;dx=w/2-(f[0]+f[2])/2*sx
gb[nb].draw(Cu2QuPen(TransformPen(t,(sx,0,0,k,dx,six[1]-f[1]*k)),1))
g=t.glyph();a['glyf'][na]=g;g.recalcBounds(a['glyf']);a['hmtx'][na]=(w,g.xMin)
for r in a['name'].names:
    if r.nameID in(1,3,4,6,16):r.string='Hub Hand' if r.nameID!=6 else 'HubHand-Regular'
import os
os.makedirs('/root/.fonts',exist_ok=True);a.save('/root/.fonts/HubHand.ttf')
