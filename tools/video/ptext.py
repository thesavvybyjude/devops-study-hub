"""YouTube words and join kit for the long videos, and the real hours for their thumbnails"""
import json,os,shutil
from paths import P
from pthumb_words import Q
S='https://thesavvybyjude.github.io/devops-study-hub/';ts=lambda s:f'{int(s//3600)}:{int(s//60%60):02d}:{int(s%60):02d}'
D='/home/claude/send3/Join and upload kit for the full paths';shutil.rmtree(D,ignore_errors=True);os.makedirs(D+'/chapters');os.makedirs(D+'/youtube text');h={}
for n,p in enumerate(P,1):
    j=json.load(open(f"parts/{p['id']}.json"));m=round(j['dur']/60);x=j['dur']/3600
    h[p['id']]=f'{m} minutes'if m<58 else f'{x:.1f} hours'.replace('.0','')if x>=1.05 else'1 hour'
    long=f'{m} minutes'if m<60 else f'{m//60} h {m%60} min';t=f"{Q[p['id']]} {p['title']}, the full path ({long})"
    d=f"{p['lines'][0][0]}\n\n{'Part of the ultimate path: all 76 modules, in two videos.' if 'ultimate' in p['id'] else 'This is the whole '+p['title']+' path, joined into one video.'} {j['mods']} modules, {j['n']} short lessons, in order. Jump to any module below.\n\n"+'\n'.join(f'{ts(a)} {c}'for a,c in j['ch'])+f"\n\nRead the lessons and do the labs, free, no sign-up:\n{S}\n\nDrawn by code, read by a computer voice. Script and lessons by Savvy by Jude.\n\n#DevOps #LearnToCode #DigitalStudyHub"
    assert len(t)<=100 and len(d)<5000 and all(b[0]-a[0]>=10 for a,b in zip(j['ch'],j['ch'][1:])),(t,len(t),len(d))
    open(f"{D}/youtube text/{n:02d} {j['name']}.txt",'w').write(f'TITLE\n{t}\n\nDESCRIPTION\n{d}\n');shutil.copy(f"parts/{j['name']}.chapters.txt",D+'/chapters/');print(t,h[p['id']],len(d))
shutil.copy('glue/make-one-video.sh',D);json.dump(h,open('/home/claude/th/hours.json','w'))
