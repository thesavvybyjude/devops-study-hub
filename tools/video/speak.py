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
def speak1(t):
    for a,b in SP:t=re.sub(a,b,t)
    t=re.sub(r'\b(\d)\b(?![.,:]\d)',lambda m:'zero one two three four five six seven eight nine'.split()[int(m[1])],t).replace('65,536','sixty-five thousand, five hundred and thirty-six').replace('256 ','two hundred and fifty-six ').replace('251 ','two hundred and fifty-one ').replace('port 22','port twenty-two').replace('Port 22','Port twenty-two').replace('Number 15','Number fifteen')
    return re.sub(r'\s+',' ',t).replace(' ,',',')

SP2=[(r'aws sts get-caller-identity','A W S, S T S, get caller identity'),(r'aws budgets create-budget','A W S budgets, create budget'),(r'aws s3 sync','A W S, S three sync,'),(r's3 presign','S three pre-sign'),(r's3:GetObject','S three get object'),(r'\bEC2\b','E C two'),(r'\bS3\b','S three'),
(r'\b(AWS|OIDC|ECR|ECS|EKS|SNS|STS|SSM|SSH|SCM|URL|GHCR|MFA|CLI|AMI|CPU|IAM)\b',lambda m:' '.join(m[1])),(r'\bAZ\b','A Z'),(r'\bAZs\b','A Zs'),(r'\bENV\b','env'),(r'params\.','params dot '),(r'\bSHA\b','sha'),(r'\bCVEs\b','C V Es'),(r'Argo CD','Argo C D'),(r'CODEOWNERS','Code owners'),(r'dockerhub','docker hub'),(r'withCredentials','With credentials'),(r'JCasC','J cask'),
(r'http://website','H T T P, website'),(r'expand/contract','expand and contract'),(r'v1\.4\.0','version one point four'),(r'(\d+) percent',lambda m:{'5':'five','10':'ten','20':'twenty','60':'sixty','80':'eighty','100':'one hundred'}.get(m[1],m[1])+' percent'),(r'slash 32','slash thirty-two'),(r'\b403\b','four oh three'),(r'lasts 12 hours','lasts twelve hours'),(r'tag 42\b','tag forty-two'),(r'\bALARM\b','alarm'),
(r'the on: key','the on key'),(r'\.github/workflows','dot github, workflows'),(r'dot gitlab dash c ?i dot (yml|i yml)','dot gitlab dash C I dot Y M L'),(r'\bnpm ci\b','N P M C I'),(r'\bnpm\b','N P M'),(r'docker ps dash a\b','docker P S dash A'),(r'docker ps','docker P S'),(r'glrt','G L R T'),(r'\bdind\b','docker in docker'),(r'kubectl','cube control'),(r'maxSurge','Max surge'),(r'maxUnavailable','max unavailable'),(r'safeRestart','safe restart'),(r'jenkins\.yaml','jenkins dot yammel'),(r'\bid-token\b','I D token'),(r'run-instances','Run instances'),(r'get-login-password','Get login password'),(r'user data','user data'),(r'readme','read me'),(r'ReplicaSet','replica set'),(r'OutOfSync','out of sync'),(r'docker ps dash a','docker P S dash A'),(r'CloudWatch','Cloud Watch'),(r'CloudTrail','Cloud Trail'),(r'node 22 alpine','node twenty-two alpine'),(r'\bcurl\b','curl')]
import os,hashlib

from num2words import num2words
WORDS=set('DAST SAST RAG STRIDE REST EARS PASTA ZAP CAN FAILED HIGH CRITICAL FAIL USER RED USE RAPTOR GET PUT DELETE POST RIP PAT LOG LEVEL HOST PASSWORD A I OK VAR UTC'.split())-{'UTC'}
SAY={'README':'read me','SHA':'sha','SHA-256':'sha two fifty-six','OK':'okay','DB_PASSWORD':'D B password','HTTPRoute':'H T T P route','27001':'twenty-seven thousand and one','k8s_get':'kubernetes get','IaC':'I A C','rm':'R M','id':'I D','SVG':'S V G','EC2':'E C two','S3':'S three','a.m':'A M','p.m':'P M','LOG':'log','LEVEL':'level','DB_HOST':'D B host','443':'four forty-three','137':'one thirty-seven','ps':'P S','ss':'S S','wa':'W A','api':'A P I','CODEOWNERS':'Code owners','JSON':'Jason','GitHub':'GitHub','GitLab':'GitLab','CrashLoopBackOff':'crash loop back off','ReplicaSet':'replica set','OutOfSync':'out of sync','sql':'S Q L','HTML':'H T M L','OWASP':'oh wasp','SOC':'sock','LINDDUN':'lin dun','MITRE':'mighter','CK':'','WAF':'waff','SIEM':'sim','YAML':'yammel','STRICT':'strict','LoRA':'lora','QLoRA':'Q lora','GitOps':'git ops','DevOps':'dev ops','DevSecOps':'dev sec ops','MLOps':'M L ops','LLMOps':'L L M ops','AIOps':'A I ops','OAuth':'oh auth','gRPC':'G R P C','GraphQL':'graph Q L','PyTorch':'pie torch','NumPy':'num pie','DataFrame':'data frame','TensorFlow':'tensor flow','JAX':'jacks','CrewAI':'crew A I','LangGraph':'lang graph','ReAct':'re-act','HyDE':'hide','eBPF':'E B P F','LogQL':'log Q L','PromQL':'prom Q L','CycloneDX':'cyclone D X','cAdvisor':'C advisor','k6':'K six','k3s':'K three S','OpenTofu':'open tofu','OpenTelemetry':'open telemetry','CloudFormation':'cloud formation','OOMKilled':'out of memory killed','vLLM':'V L L M','IPv6':'I P version six','IPv4':'I P version four','base64':'base sixty-four','Base64':'Base sixty-four','base62':'base sixty-two','GRPO':'G R P O','C2PA':'C two P A','TF-IDF':'T F I D F','SD-WAN':'S D wan','WhatsApp':"What's app",'LinkedIn':'linked in','SonarQube':'sonar cube','SonarLint':'sonar lint','DefectDojo':'defect dojo','AIBOM':'A I bom','SBOM':'ess bom','SBOMs':'ess boms','JavaScript':'java script','WebSocket':'web socket','ADRs':'A D Rs','5xx':'five hundred','P1':'P one','L1':'L one','L2':'L two','L3':'L three','T7':'T seven','R3':'R three','p95':'P ninety-five','web1':'web one','web2':'web two','kubectl':'cube control','kubelet':'cubelet','etcd':'et C D','nginx':'engine X','sudo':'soo doo','PostgreSQL':'post gres','MySQL':'my S Q L','ArgoCD':'Argo C D','MB':'megabytes','GB':'gigabytes','WPA3':'W P A three','WPA2':'W P A two','AS':'A S','JWT':'J W T','LSTM':'L S T M','FSDP':'F S D P','ECR':'E C R','X.image_id':'X dot image I D','iptables':'I P tables','npm':'N P M','jq':'J Q','awk':'awk','pgvector':'P G vector','OSPF':'O S P F','STRIDE':'stride','MTTR':'M T T R','LLMs':'L L Ms','LLM':'L L M','URLs':'U R Ls','VLANs':'V lans','VLAN':'V lan','WAN':'wan','LAN':'lan','RAM':'ram','RBAC':'are back','CIDR':'cider','SLO':'S L O','CSV':'C S V','ID':'I D','IDs':'I Ds','CVEs':'C V Es','APIs':'A P Is','ONNX':'onyx','RAID':'raid','MAC':'mac','NAT':'nat','LEVEL':'level','CEO\'s':"C E O's","SQL's":"S Q L's","AI's":"A I's"}
def num(m):
    w=m[0].replace(',','')
    if '.'in w:return num2words(int(w.split('.')[0]))+' point '+' '.join(num2words(int(c))for c in w.split('.')[1])
    n=int(w)
    if len(w)==3 and w in('401','403','404','410','429','500','502','503','504','302','301','200','201'):return{'401':'four oh one','403':'four oh three','404':'four oh four','410':'four ten','429':'four twenty-nine','502':'five oh two','503':'five oh three','504':'five oh four','302':'three oh two','301':'three oh one','201':'two oh one'}.get(w,num2words(n))
    if len(w)>1 and w[0]=='0':return'oh '+num2words(n)if len(w)==2 else' '.join(num2words(int(c))for c in w)
    if ','not in m[0]and len(w)==4 and w[1:]!='000':
        a,b=int(w[:2]),int(w[2:]);return num2words(a)+' '+(num2words(b)if b>9 else'hundred'if b==0 else'oh '+num2words(b))
    if len(w)==5 and w[2:]!='000'and','not in m[0]:return num2words(n) if w=='10001' else num2words(int(w[:2]))+' '+' '.join(num2words(int(c))for c in w[2:])
    return num2words(n).replace(',','')
def speak2(t):
    """automatic reading for modules 16 up: names, codes and numbers"""
    t=re.sub(r'\bATT&CK\b','attack',t);t=re.sub(r'\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b',lambda m:' dot '.join(num2words(int(x)).replace('one hundred and twenty-seven','one twenty-seven').replace('one hundred and ninety-two','one ninety-two').replace('one hundred and sixty-eight','one sixty-eight')for x in m.groups()),t);t=re.sub(r'\bv(\d+)\.(\d+)\.(\d+)\b',r'version \1 point \2 point \3',t);t=re.sub(r'\bv(\d+)\b',r'version \1',t);t=re.sub(r'\b(\d+)\.(\d+)\.(\d+)\b',r'\1 point \2 point \3',t)
    t=t.replace('with high us','with high U S');t=re.sub(r'(\d+):00\b',r"\1 o'clock",t);t=re.sub(r'(\d+):(\d\d)\b',r'\1 \2',t)
    t=re.sub(r'\s&\s',' and ',t).replace('%',' percent')
    o=[]
    for w in re.split(r"([^\w.,/:&'’_-]+)",t):
        a=re.match(r"^([.,:'’]*)(.*?)([.,:?!'’]*)$",w,re.S);p,c,q=a.groups()
        if c in SAY:c=SAY[c]
        elif re.fullmatch(r'[A-Z]{2,6}s?',c)and c not in WORDS:c=' '.join(c.rstrip('s'))+('s'if c.endswith('s')else'')
        elif re.fullmatch(r'[A-Z]{3,}',c):c=c.lower()
        elif re.fullmatch(r'\d[\d,]*(\.\d+)?',c):c=num(re.match(r'.*',c))
        elif re.search(r'[/_=@]|\.\w|::',c)or re.search(r'[a-z][A-Z]',c):
            c=re.sub(r'([a-z])([A-Z])',r'\1 \2',c);c=re.sub(r'\.(?=\w)',' dot ',c);c=c.replace('=',' equals ');c=re.sub(r'[/_@:]+',' ',c)
            c=' '.join(SAY.get(x,(' '.join(x)if re.fullmatch(r'[A-Z]{2,5}',x)and x not in WORDS else num(re.match(r'.*',x))if x.isdigit()else x))for x in c.split())
        else:c='-'.join(SAY.get(x,(' '.join(x)if re.fullmatch(r'[A-Z]{2,5}',x)and x not in WORDS else x))for x in c.split('-'))
        o.append(p+c+q)
    return re.sub(r'\s+',' ',''.join(o)).strip().replace('one gigabytes','one gigabyte')
OLD=None
def speak(t):
    """newer spellings only for lines that were not recorded the old way"""
    a=speak1(t)
    if os.path.exists('/home/claude/vid/vo/'+hashlib.sha1(a.encode()).hexdigest()[:14]+'.wav'):return a
    b=t
    for x,y in SP2:b=re.sub(x,y,b)
    b=speak1(b)
    if os.path.exists('/home/claude/vid/vo/'+hashlib.sha1(b.encode()).hexdigest()[:14]+'.wav'):return b
    return speak2(t)
ALL_=json.load(open(R+'data/index.json'));ORD={m['id']:m['order']for m in ALL_}
MODS=['intro', 'roadmap', 'linux', 'networking', 'scripting', 'git', 'network-troubleshooting', 'docker', 'container-security', 'containers-scratch', 'cicd', 'jenkins', 'gitlab', 'releases-gitops', 'aws', 'cloud-other', 'terraform', 'ansible', 'iac-cluster', 'kubernetes', 'k8s-security', 'k8s-by-hand', 'observability', 'sre', 'monitoring-deep', 'oncall-final', 'enterprise', 'architecture', 'devsecops', 'security-foundations', 'threat-modeling', 'secure-code', 'secrets-mgmt', 'supply-chain', 'dast', 'policy-as-code', 'runtime-soc', 'incident-compliance', 'devsecops-capstone', 'ai-devops', 'llm-security', 'ai-native-devsecops', 'projects', 'interview', 'career', 'pet-projects', 'system-design', 'spec-driven-dev', 'ai-engineering-path', 'ai-math', 'ai-programming', 'python-for-ai', 'ai-data-engineering', 'machine-learning', 'deep-learning', 'nlp-essentials', 'large-language-models', 'generative-ai', 'rag-systems', 'ai-agents', 'ai-frameworks-vector-databases', 'ai-backend-apis', 'mlops-llmops', 'ai-infrastructure', 'ai-security', 'real-world-projects', 'agent-evaluation', 'backend-engineering', 'network-devices-media', 'switching-vlans-wireless', 'ip-addressing-dhcp-nat', 'routing-and-wan', 'reliable-delivery-tcp', 'network-services-security-ops', 'computer-fundamentals', 'windows-server']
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
