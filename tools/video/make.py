import sys,time,subprocess,os,fcntl;from sound import *
cv2.setNumThreads(1);OUT='/home/claude/vid/out/';os.makedirs(OUT,exist_ok=True)
def render(v):
    t0=time.time();f=build(v);L=Live(f);o=OUT+v['id'];n=int(f.end*30)
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','yuv420p','-s','1920x1080','-r','30','-i','-','-c:v','libsvtav1','-preset','12','-crf','39','-g','300','-svtav1-params','lp=1','-pix_fmt','yuv420p',o+'.tmp.mp4'],stdin=subprocess.PIPE,stderr=subprocess.DEVNULL)
    for i in range(n):p.stdin.write(cv2.cvtColor(L.frame(i/30),cv2.COLOR_BGRA2YUV_I420).data)
    p.stdin.close();assert p.wait()==0
    lim=mix_(f,o+'.m4a',int(v['id'].replace('-','')))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',o+'.tmp.mp4','-i',o+'.m4a','-c','copy','-movflags','+faststart',o+'.part.mp4'],check=True);os.rename(o+'.part.mp4',o+'.mp4');os.remove(o+'.tmp.mp4');os.remove(o+'.m4a')
    print(v['id'],round(f.end,1),'s made in',round(time.time()-t0),'limited',lim,flush=True)
if __name__=='__main__':
    V=videos()
    if len(sys.argv)>1:V=[v for v in V if v['id']in sys.argv[1:]]
    V=[v for v in V if (('c'+v['id'][:2]in S0)if v['kind']=='cover'else v['page']['slug']in S0.get(v['mod'],{}))]
    while True:
        left=0
        for v in V:
            if os.path.exists(OUT+v['id']+'.mp4'):continue
            left+=1
            if not all(os.path.exists(VO+key(l)+'.wav')for l in v['lines']):continue
            lk=open(OUT+v['id']+'.lock','w')
            try:fcntl.flock(lk,fcntl.LOCK_EX|fcntl.LOCK_NB)
            except OSError:continue
            if not os.path.exists(OUT+v['id']+'.mp4'):render(v)
            lk.close()
        if not left:break
        time.sleep(10)
    print('ALL DONE')
