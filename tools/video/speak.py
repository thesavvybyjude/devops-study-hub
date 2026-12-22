"""spoken form of a script line, and the list of videos with their lines"""
import re,json,sys
sys.path.insert(0,'/home/claude/devops-study-hub/tools')
R='/home/claude/devops-study-hub/'
SP=[
(r'v1\.0\.0','version one point zero'),(r'docker rm -f db1','docker R M dash F, D B one,'),(r'\bdb([12])\b',r'D B \1'),(r'COPY --from=build','Copy from build'),(r'COPY from','Copy from'),(r'ENTRYPOINT','entry point'),(r'\bCMD\b','C M D'),(r'\bRUN\b','run'),(r'NET_BIND_SERVICE','net bind service'),(r'service_healthy','service healthy'),(r'depends_on','depends on'),
(r'\b502\b','five oh two'),(r'\b504\b','five oh four'),(r'\b137\b','one thirty-seven'),(r'ports 2375 and 2376','ports twenty-three seventy-five and twenty-three seventy-six'),(r'port 8080','port eighty eighty'),(r'port 80\b','port eighty'),(r'\bARP\b','arp'),(r'\bDNS\b','D N S'),(r'\bMAC\b','mac'),(r'\bC([12])\b',r'C \1'),(r'\bF1\b','F one'),(r'\bSBOM\b','ess bom'),(r'\btype 10\b','type ten'),(r'\btyped 10\b','typed ten'),(r'sleep 10\b','sleep ten'),(r'tag dash a\b','tag dash A'),(r'git tag -a','git tag dash A'),(r'\bAPI\b','A P I'),(r'\bapi\b','A P I'),
(r'At 18:00','At eighteen hundred'),(r'README','read me'),(r'set -euo pipefail','set dash E U O pipe fail'),(r'set -o pipefail','set dash O pipe fail'),(r'pipefail','pipe fail'),(r'set -(e|u)\b',lambda m:'set dash '+m[1].upper()),
(r'0\.0\.0\.0/0','zero dot zero dot zero dot zero, slash zero,'),(r'127\.0\.0\.1','one twenty-seven dot zero dot zero dot one'),(r'1\.1\.1\.1','one dot one dot one dot one'),
(r'\.env\.example','dot env dot example'),(r'\.env\b','dot env'),(r'\.gitignore','dot git ignore'),(r'\./hello\.sh','dot slash hello dot S H'),(r'(\w+)\.sh\b',r'\1 dot S H'),(r'/bin/bash','bin bash'),
(r'sudoers\.d','sudoers dot D'),(r'(auth|app)\.log',r'\1 dot log'),(r'myapp\.service','my app dot service'),(r'\bmyapp\b','my app'),(r'app\.example\.test','app dot example dot test'),(r'example\.com','example dot com'),
(r'chmod 750','ch mod seven fifty'),(r'\bchmod\b','ch mod'),(r'\b777\b','seven seven seven'),(r'systemctl','system control'),(r'\bsystemd\b','system D'),(r'\b[Jj]ournalctl','journal control'),(r'\bsudo\b','soo doo'),(r'\bSudo\b','Soo doo'),
(r'kill 4242','kill, forty-two forty-two,'),(r'SIGTERM','sig term'),(r'SIGKILL','sig kill'),(r'kill -9','kill dash nine'),(r'uniq -c','unique dash C'),(r'nc -zv','N C dash Z V'),(r'ssh-keygen','S S H key gen'),(r'authorized_keys','authorized keys'),(r'ssh -L','S S H dash L'),
(r'port 5432','port fifty-four thirty-two'),(r'\b443\b','four forty-three'),(r'bad_cmd','bad command'),(r'nproc','N proc'),(r'\bwa\b','W A'),(r'with high us\b','with high U S'),(r'\bufw\b','U F W'),(r'nginx','engine X'),(r'\bsshd\b','S S H D'),(r'fail2ban','fail to ban'),
(r'\bNAT\b','nat'),(r'/16','slash sixteen'),(r'/24','slash twenty-four'),(r'SYN-ACK','sin ack'),(r'\bSYN\b','sin'),(r'\bACK\b','ack'),(r'\bstderr\b','standard error'),(r'\bjq\b','J Q'),(r'\bmktemp\b','make temp'),(r'Ctrl\+C','control C'),(r'crontab','cron tab'),(r'\bPATH\b','path'),
(r'[Ss]hell[Cc]heck','shell check'),(r'\bCI\b','C I'),(r'\bCV\b','C V'),(r'\bCVs\b','C Vs'),(r'\bIaC\b','I A C'),(r'\bADR\b','A D R'),(r'gitleaks','git leaks'),(r'statusboard','status board'),(r'\bJSON\b','Jason'),(r'DevSecOps','dev sec ops'),(r'logrotate','log rotate'),(r'Logrotate','Log rotate'),
(r'Pod web-2','Pod web two'),(r'not-15','not fifteen'),(r'\bSTRICT\b','strict'),(r'\bEXIT\b','exit'),(r'\bIP\b','I P'),(r'\bVPC\b','V P C'),(r'\bTTL\b','T T L'),(r'\bRun df\b','Run D F'),(r'\bdf (minus|dash) h',r'D F \1 H'),(r'then du,','then D U,'),(r'with ss\.','with S S.'),(r'\bls\b','L S'),(r'\bPOV:','P O V.'),(r'dash u,','dash U,'),(r'curl minus f','curl minus F'),(r'The f flag','The F flag'),(r'u plus x','U plus X'),(r'\bA record\b','A record'),(r'\bSC code\b','S C code'),(r'500 gigabyte','five hundred gigabyte'),(r'\b465\b','four hundred and sixty-five'),(r'\bIIS\b','I I S'),(r'\buid\b','U I D'),(r'\b([Rr])un id\b',r'\1un I D')]
def speak(t):
    for a,b in SP:t=re.sub(a,b,t)
    t=re.sub(r'\b(\d)\b(?![.,:]\d)',lambda m:'zero one two three four five six seven eight nine'.split()[int(m[1])],t).replace('65,536','sixty-five thousand, five hundred and thirty-six').replace('256 ','two hundred and fifty-six ').replace('251 ','two hundred and fifty-one ').replace('port 22','port twenty-two').replace('Port 22','Port twenty-two').replace('Number 15','Number fifteen')
    return re.sub(r'\s+',' ',t).replace(' ,',',')
ALL_=json.load(open(R+'data/index.json'));ORD={m['id']:m['order']for m in ALL_}
MODS=['intro','roadmap','linux','networking','scripting','git','network-troubleshooting','docker','container-security','containers-scratch','computer-fundamentals','windows-server']
MODS=[m for m in MODS if m in ORD]
GRP={'02-06':[1,1,1,2],'05-05':[2,1,1,1,2]}
def split(s,L,id):
    """hand-written middles: one sentence, one drawing"""
    if not s.get('middle'):return L
    q=re.findall(r'[^.?!]+[.?!]+(?=\s|$)',s['middle']);q=[a.strip()for a in q];o=[]
    for n in GRP.get(id,[1]*len(q)):o.append(' '.join(q[:n]));q=q[n:]
    assert not q;return L[:2]+o+L[-2:]
def videos():
    import lesson_scripts as ls
    o=[]
    for m in MODS:
        k=ORD[m];src=json.load(open(R+f'content/lesson-scripts/{m}.json'));pg=json.load(open(R+f'data/{m}.json'))['pages']
        for i,(s,p) in enumerate(zip(src,pg),1):o.append(dict(id=f'{k}-{i:02d}',kind='lesson',mod=m,n=i,title=p['title'],src=s,page=p,lines=split(s,[t for t,_ in ls.script(s,p)],f'{k}-{i:02d}')))
        if m!='intro':
            L=[re.split(r'(?<!\\) \| ',l.strip()[2:-2])[1] for l in open(__import__('glob').glob(R+f'content/scripts/{k}-*.md')[0]) if re.match(r'\| \d+ \|',l)]
            o.append(dict(id=f'{k}-00',kind='cover',mod=m,n=0,title='',lines=L))
    o.sort(key=lambda v:v['id']);return o
if __name__=='__main__':
    for v in videos():
        for l in v['lines']:
            q=speak(l)
            if re.search(r'[^A-Za-z ,.?!\'’:-]|\d|\b[a-z]*[A-Z]{2,}',re.sub(r'\b[A-Z]\b','',q)):print(v['id'],q)
