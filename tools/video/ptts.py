import tts,paths;tts.videos=lambda:[dict(id='P-'+p['id'],lines=[l for l,_ in p['lines']])for p in paths.P]
import sys
src=open('/home/claude/vid/tts.py').read().split("if __name__=='__main__':")[1].replace('only=sys.argv[1:]','only=[]');import textwrap
exec(textwrap.dedent(src),tts.__dict__)
