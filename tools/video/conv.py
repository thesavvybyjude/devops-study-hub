"""av/<id>.mp4 for every finished video: the small copies that the long videos are joined from"""
import os,subprocess,re,time,sys
from speak import *
def name(v):
    m=int(v['id'][:2]);t=v['title'] or json.load(open(R+f"data/{v['mod']}.json"))['title'];n=v['n'];t=re.sub(r'[^A-Za-z0-9 ._-]',' ',t.replace('&','and').replace('+','and'));t=re.sub(r'\s+',' ',t).strip();return f"{m}/{m}.{n:02d} {t}{' - cover'if n==0 else''}.mp4"
codec=lambda f:subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=codec_name','-of','csv=p=0',f],text=True).strip()
for v in [dict(id='01-00',n=0,mod='intro',title='')]+videos():
    i=f"out/{v['id']}.mp4";o=f"av/{v['id']}.mp4";d='drive/'+name(v)
    if os.path.exists(o)or not os.path.exists(i):continue
    if codec(i)=='av1':os.link(i,o);continue
    if os.path.exists(d):os.link(d,o);continue
    t=time.time();subprocess.run(['ffmpeg','-y','-loglevel','error','-threads','1','-i',i,'-c:v','libsvtav1','-preset','12','-crf','39','-g','300','-svtav1-params','lp=1','-pix_fmt','yuv420p','-c:a','copy','av/t.mp4'],check=True,stderr=subprocess.DEVNULL);os.rename('av/t.mp4',o);print(v['id'],round(time.time()-t),round(os.path.getsize(o)/1e6,1),flush=True)
print('done')
