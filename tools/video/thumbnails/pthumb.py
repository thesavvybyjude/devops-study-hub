import sys;sys.path[:0]=['/home/claude/th','/home/claude/vid']
import gen,json,os
from paths import P
hrs=json.load(open('/home/claude/th/hours.json'))
C={'devops':('First command to on call?','DevOps Engineer full path','rocket','monitor > phone"on call"?'),
'network-engineer':('How does a message find its way?','Network Engineer full path','router','plug"one cable" > globe"?"?'),
'devsecops':('Ship fast. And safe?','DevSecOps Engineer full path','shield','rocket"fast"v + shield"safe"?'),
'ai-engineering':('Can you build AI people trust?','AI Engineer full path','ai','ai > badges"?"?'),
'system-design':('1 user, or a million?','System Design full path','tiles','badge > badges"?"?'),
'spec-driven':('AI writes it. Who decides?','Spec-Driven full path','doc','ai + doc"?"?'),
'ai-native-security':('The page gives your AI orders?','AI-Native Security full path','lock','globe > ai"?"?'),
'containers-kubernetes':('Works on yours. On a hundred?','Docker and Kubernetes full path','whale','laptop"1"v > grid40"100"?'),
'cloud-iac':('Delete it all. Back by lunch?','Cloud and Terraform full path','cloud','server"x"x > code"?"?'),
'sre-operations':('3 am. Site down. What first?','SRE full path','bell','moon + globe"down"x + bubble"?"?'),
'career':('You know the tools. Now what?','DevOps Career full path','briefcase','toolbox"v"v + badge"?"?'),
'backend-engineer':('Paid once. Charged once?','Backend Engineer full path','server','badge > money"?"?'),
'ultimate-1':('How far can you go?','The Ultimate Path: part 1','trophy','stack"76" > flag"?"?'),
'ultimate-2':('How far can you go now?','The Ultimate Path: part 2','crown','ladder"76"v > flag"?"?')}
out='/home/claude/th/pp/';os.makedirs(out,exist_ok=True)
for n,p in enumerate(P,1):
    q,t,ic,src=C[p['id']];h=hrs[p['id']];c=f"{h}. {len(p['mods'])} modules."
    for k,s in zip('abc',(gen.A(q,src,t),gen.B(t,ic,t),gen.Cc(c,src,t))):open(f'{out}{k}{n:02d}.dc.html','w').write(s)
