"""the long videos: one per path, then every module in two parts"""
import json
from speak import videos,R
PJ=json.load(open(R+'data/paths.json'));PJ=PJ if isinstance(PJ,list)else PJ['paths'];V=videos();ALL=[]
[ALL.append(v['mod'])for v in V if v['mod']not in ALL]
IDX=[m['id']for m in json.load(open(R+'data/index.json'))]
W={1:'One',2:'Two',3:'Three',4:'Four',5:'Five',6:'Six',19:'Nineteen',20:'Twenty',23:'Twenty-three',30:'Thirty'}
H={'devops':('What takes you from your first Linux command to being on call?','monitor"first command" > phone"on call"?'),
'network-engineer':('One cable, or the whole internet. How does a message find its way?','plug"one cable" > globe"the internet"?'),
'devsecops':('Anyone can ship fast. Can you ship fast, and safe?','rocket"fast"v + shield"and safe"?'),
'ai-engineering':('Could you build an AI app, and trust it in front of real users?','ai"your app" > badges"real users"?'),
'system-design':('One user, or a million. What changes?','badge"one user" > badges"a million"?'),
'spec-driven':('The AI writes the code. So who decides what is right?','ai"writes the code" + doc"what is right"?'),
'ai-native-security':('Your AI reads everything. What if a page gives it orders?','globe"a page" > ai"orders"?'),
'containers-kubernetes':('It works on your machine. How do you run it on a hundred?','laptop"your machine"v > grid40"a hundred"?'),
'cloud-iac':('Could you delete every server, and have them back before lunch?','server"deleted"x > code"back before lunch"?'),
'sre-operations':('It is three in the morning, and the site is down. What do you do first?','moon"three in the morning" + globe"down"x + bubble"first?"?'),
'career':('You know the tools. How do you show it to someone who is hiring?','toolbox"you know them"v + badge"hiring"?'),
'backend-engineer':('A customer pays once. How do you make sure it is only once?','badge"pays once" > money"only once"?')}
P=[]
for p in PJ:
    if p['id']not in H:continue
    M=[m for s in p['stages']for m in s['m']]
    P.append(dict(id=p['id'],title=p['title'],mods=M,lines=[(H[p['id']]),(f"This is the full {p['title'].replace(' and ',' and ')} path. {W[len(M)]} modules, in order.",f'ladder"{len(M)} modules, in order"v')]))
half=IDX[:len(IDX)]
def words(m):return sum(len(l.split())for v in V if v['mod']==m for l in v['lines'])+sum(16 for v in V if v['mod']==m)
tot=sum(map(words,IDX));run=0;a=[]
for m in IDX:
    if run+words(m)/2>tot/2:break
    a.append(m);run+=words(m)
b=IDX[len(a):]
for k,(M,w)in enumerate(((a,'one'),(b,'two')),1):
    P.append(dict(id=f'ultimate-{k}',title=f'The Ultimate Path, part {k}',mods=M,lines=[('Seventy-six modules. How far could you go, if you took them one at a time?','stack"76 modules" > flag"how far?"?'),(f'This is the ultimate path, part {w} of two. {len(M)} modules, in order.',f'ladder"part {k} of 2"v')]))
for p in P:p['lines']+=[('You do not have to watch it in one go. Every module has its own chapter.','map"chapters"v + pointer"jump in"'),('Stop at the end of each lesson, and try it yourself. That is where you learn.','button"stop" > hammer"try it"v')]
if __name__=='__main__':
    for p in P:print(p['id'],len(p['mods']),sum(v['mod']in p['mods']for v in V),[l[0]for l in p['lines'][:2]])
    print(a[-1],b[0])
