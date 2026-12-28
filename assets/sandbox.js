/* Sandbox: small, simplified simulators that run in the browser. No downloads, nothing leaves the page.
   They teach the shape of the tools; they are not real Linux, Docker, Kubernetes or Git.
   Route: #sandbox, #sandbox/<tab>   Tabs: linux docker k8s network git flow keys review docs */
(function () {
  'use strict';
  const D = () => window.DSH, $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TABS = [['linux', 'Linux'], ['docker', 'Docker'], ['k8s', 'Kubernetes'], ['network', 'Network'], ['git', 'Git and CI'], ['flow', 'Flow of work'], ['keys', 'Editor keys'], ['review', 'Review queue'], ['docs', 'Docs'], ['real', 'Real machines']];
  let RB = null;
  const boxes = async () => RB = RB || await (await fetch('data/realboxes.json')).json();
  const ext = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}<span class="sr"> (opens in a new tab)</span></a>`;
  const taskList = (d, ts) => `<ul class="rb-t">${ts.map(([s, n, u, w]) => `<li><b>${ext(u, n)}</b> <small>${d.sites.find(x => x.id === s).name}</small><br>${w}</li>`).join('')}</ul>`;

  /* ---------- built-in documentation (also used by man and --help in the simulators) ---------- */
  const DOCS = {
    ls: ['List directory contents.', 'ls [-l] [-a] [path]', 'ls -la /etc'], cd: ['Change directory.', 'cd [path]', 'cd /var/log'], pwd: ['Print the current directory.', 'pwd', 'pwd'],
    cat: ['Print a file.', 'cat file...', 'cat notes.txt'], echo: ['Print text. With > it writes to a file, with >> it appends.', 'echo text [> file]', 'echo hello > hi.txt'],
    mkdir: ['Make a directory.', 'mkdir [-p] dir', 'mkdir -p app/logs'], touch: ['Create an empty file.', 'touch file', 'touch a.txt'], rm: ['Remove files. -r for directories. There is no trash can.', 'rm [-r] path', 'rm -r old'],
    cp: ['Copy a file.', 'cp src dst', 'cp a.txt b.txt'], mv: ['Move or rename.', 'mv src dst', 'mv a.txt b.txt'], grep: ['Show lines that match a pattern.', 'grep [-i] [-n] pattern [file]', 'grep -n error app.log'],
    head: ['First lines of a file.', 'head [-n N] file', 'head -n 3 app.log'], tail: ['Last lines of a file.', 'tail [-n N] file', 'tail -n 2 app.log'], wc: ['Count lines, words and bytes. -l for lines.', 'wc [-l] file', 'wc -l app.log'],
    sort: ['Sort lines.', 'sort [file]', 'sort names.txt'], uniq: ['Collapse repeated adjacent lines.', 'uniq [file]', 'sort a | uniq'], find: ['Find files by name.', 'find path -name pattern', 'find / -name "*.log"'],
    chmod: ['Change file permissions with a number such as 644 or 755.', 'chmod mode file', 'chmod 755 run.sh'], ps: ['List processes.', 'ps', 'ps'], whoami: ['Print your user name.', 'whoami', 'whoami'],
    docker: ['Run and manage containers.', 'docker run | ps | stop | rm | images | logs | exec', 'docker run -d --name web -p 8080:80 nginx'],
    kubectl: ['Control a Kubernetes cluster.', 'kubectl get | describe | create | scale | expose | delete | logs', 'kubectl create deployment web --image=nginx --replicas=2'],
    helm: ['Install packaged applications.', 'helm install NAME CHART | list | uninstall NAME', 'helm install shop nginx'],
    git: ['Track changes in files.', 'git init | status | add | commit | log | branch | checkout | merge', 'git commit -m "first"'],
    ip: ['Show and change network settings.', 'ip addr | route | neigh', 'ip route'], ping: ['Test whether a host answers.', 'ping host', 'ping 10.0.2.20'], dig: ['Ask DNS a question.', 'dig name', 'dig shop.lab'],
    curl: ['Make an HTTP request. -v shows details.', 'curl [-v] url', 'curl -v http://shop.lab'], traceroute: ['Show each router on the way to a host.', 'traceroute host', 'traceroute 10.0.2.20'],
    nc: ['Test a TCP port. -vz tests without sending data.', 'nc -vz host port', 'nc -vz 10.0.2.20 80'], iptables: ['Show or change firewall rules.', 'iptables -L -n', 'sudo iptables -L -n'],
    tcpdump: ['Capture packets. Start it, then run another command.', 'tcpdump -ni eth0', 'tcpdump -ni eth0'],
  };
  const docText = c => { const d = DOCS[c]; return d ? `${c}: ${d[0]}\nUsage:   ${d[1]}\nExample: ${d[2]}` : null; };

  /* ---------- terminal widget ---------- */
  function terminal(host, { prompt, run, banner, label }) {
    host.classList.add('sbt');
    host.innerHTML = `<pre class="out" role="log" tabindex="0" aria-label="${esc(label)} output"></pre><form class="in" autocomplete="off"><label><span class="pr"></span><input type="text" spellcheck="false" autocapitalize="off" aria-label="${esc(label)} command"></label></form>`;
    const out = $('.out', host), input = $('input', host), hist = []; let hi = 0;
    const pr = () => typeof prompt === 'function' ? prompt() : prompt;
    const setPrompt = () => { $('.pr', host).textContent = pr(); };
    const print = t => { out.textContent += t + (t.endsWith('\n') ? '' : '\n'); out.scrollTop = out.scrollHeight; };
    if (banner) print(banner);
    setPrompt();
    $('form', host).onsubmit = e => {
      e.preventDefault();
      const line = input.value; input.value = '';
      if (line.trim()) { hist.push(line); hi = hist.length; }
      print(pr() + line);
      if (!line.trim()) return;
      if (line.trim() === 'clear') { out.textContent = ''; return; }
      let r; try { r = run(line.trim()); } catch (x) { r = 'sandbox error: ' + x.message; }
      if (r) print(r);
      setPrompt();
    };
    input.onkeydown = e => {
      if (e.key === 'ArrowUp' && hist.length) { hi = Math.max(0, hi - 1); input.value = hist[hi]; e.preventDefault(); }
      else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; e.preventDefault(); }
    };
    return { print, setPrompt, focus: () => input.focus(), clear: () => { out.textContent = ''; } };
  }
  const words = s => { const w = []; const re = /"([^"]*)"|'([^']*)'|(\S+)/g; let m; while ((m = re.exec(s))) w.push(m[1] ?? m[2] ?? m[3]); return w; };

  /* ================= LINUX ================= */
  function linux() {
    const F = (d, m = '-rw-r--r--') => ({ t: 'f', d, m }), Dd = c => ({ t: 'd', c, m: 'drwxr-xr-x' });
    const root = Dd({
      home: Dd({ user: Dd({ 'notes.txt': F('buy milk\nlearn linux\nfix the server\n'), 'app.log': F('INFO start\nERROR disk full\nINFO retry\nERROR disk full\nWARN slow\n'), 'run.sh': F('#!/bin/sh\necho running\n', '-rw-r--r--') }) }),
      etc: Dd({ hostname: F('lab-box\n'), 'os-release': F('NAME="Alpine Linux"\nVERSION_ID=3.20\n') }),
      var: Dd({ log: Dd({ 'syslog': F('boot ok\nssh started\n') }) }), tmp: Dd({}),
    });
    let cwd = ['home', 'user']; const env = { HOME: '/home/user', USER: 'user' };
    const node = (p, from = cwd) => { const parts = p.startsWith('/') ? [] : from.slice(); for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') parts.pop(); else parts.push(s); } let n = root; for (const s of parts) { if (n.t !== 'd' || !n.c[s]) return { parts, n: null }; n = n.c[s]; } return { parts, n }; };
    const parent = p => { const r = node(p), name = r.parts.pop(); const par = node('/' + r.parts.join('/')).n; return { par, name, parts: r.parts }; };
    const path = () => '/' + cwd.join('/');
    const lines = s => s.replace(/\n$/, '').split('\n');
    const cmds = {
      pwd: () => path(), whoami: () => env.USER, id: () => 'uid=1000(user) gid=1000(user)', hostname: () => 'lab-box', date: () => new Date().toString(), uname: () => 'Linux lab-box 6.8 x86_64', ps: () => 'PID  CMD\n  1  init\n 42  sh\n 77  ps', env: () => Object.entries(env).map(([k, v]) => k + '=' + v).join('\n'),
      cd: a => { const r = node(a[0] || '/home/user'); if (!r.n || r.n.t !== 'd') return `cd: ${a[0]}: No such directory`; cwd = r.parts; },
      ls: a => { const fl = a.filter(x => x.startsWith('-')).join(''), t = a.find(x => !x.startsWith('-')) || '.'; const r = node(t); if (!r.n) return `ls: cannot access '${t}': No such file or directory`; if (r.n.t === 'f') return t; const names = Object.keys(r.n.c).filter(n => fl.includes('a') || !n.startsWith('.')).sort(); return fl.includes('l') ? names.map(n => { const c = r.n.c[n]; return `${c.m} user user ${String(c.t === 'f' ? c.d.length : 4096).padStart(5)} ${n}${c.t === 'd' ? '/' : ''}`; }).join('\n') : names.map(n => n + (r.n.c[n].t === 'd' ? '/' : '')).join('  '); },
      cat: (a, si) => a.length ? a.map(f => { const r = node(f); return !r.n ? `cat: ${f}: No such file or directory` : r.n.t === 'd' ? `cat: ${f}: Is a directory` : r.n.d.replace(/\n$/, ''); }).join('\n') : (si ?? ''),
      echo: a => a.join(' ').replace(/\$(\w+)/g, (_, k) => env[k] ?? ''),
      mkdir: a => { const p = a.includes('-p'); for (const x of a.filter(y => y !== '-p')) { const q = parent(x); if (!q.par) { if (!p) return `mkdir: cannot create '${x}': No such file or directory`; let n = root, ps = node(x).parts; for (const s of ps) { n.c[s] = n.c[s] || Dd({}); n = n.c[s]; } continue; } if (q.par.c[q.name]) return `mkdir: cannot create directory '${x}': File exists`; q.par.c[q.name] = Dd({}); } },
      touch: a => { for (const x of a) { const q = parent(x); if (!q.par) return `touch: cannot touch '${x}': No such file or directory`; if (!q.par.c[q.name]) q.par.c[q.name] = F(''); } },
      rm: a => { const rec = a.some(x => /^-.*r/.test(x)); for (const x of a.filter(y => !y.startsWith('-'))) { const q = parent(x); const n = q.par && q.par.c[q.name]; if (!n) return `rm: cannot remove '${x}': No such file or directory`; if (n.t === 'd' && !rec) return `rm: cannot remove '${x}': Is a directory (use -r)`; delete q.par.c[q.name]; } },
      cp: a => { const s = node(a[0]).n; if (!s || s.t !== 'f') return `cp: cannot copy '${a[0]}'`; const q = parent(a[1]); if (!q.par) return 'cp: no such directory'; q.par.c[q.name] = F(s.d, s.m); },
      mv: a => { const q1 = parent(a[0]); const s = q1.par && q1.par.c[q1.name]; if (!s) return `mv: cannot stat '${a[0]}'`; const q2 = parent(a[1]); if (!q2.par) return 'mv: no such directory'; q2.par.c[q2.name] = s; delete q1.par.c[q1.name]; },
      head: (a, si) => { const i = a.indexOf('-n'), n = i >= 0 ? +a[i + 1] : 10, f = a.filter((x, j) => j !== i && j !== i + 1)[0]; const t = f ? (node(f).n || {}).d : si; return t == null ? 'head: cannot open file' : lines(t).slice(0, n).join('\n'); },
      tail: (a, si) => { const i = a.indexOf('-n'), n = i >= 0 ? +a[i + 1] : 10, f = a.filter((x, j) => j !== i && j !== i + 1)[0]; const t = f ? (node(f).n || {}).d : si; return t == null ? 'tail: cannot open file' : lines(t).slice(-n).join('\n'); },
      wc: (a, si) => { const f = a.find(x => !x.startsWith('-')), t = f ? (node(f).n || {}).d : si; if (t == null) return 'wc: no such file'; const l = t ? lines(t).length : 0; return a.includes('-l') ? String(l) : `${l} ${t.split(/\s+/).filter(Boolean).length} ${t.length}`; },
      sort: (a, si) => { const f = a[0], t = f ? (node(f).n || {}).d : si; return lines(t || '').sort().join('\n'); },
      uniq: (a, si) => { const f = a[0], t = f ? (node(f).n || {}).d : si; const o = []; lines(t || '').forEach(l => { if (o[o.length - 1] !== l) o.push(l); }); return o.join('\n'); },
      grep: (a, si) => { const fl = a.filter(x => x.startsWith('-')).join(''), r = a.filter(x => !x.startsWith('-')), pat = r[0]; const t = r[1] ? (node(r[1]).n || {}).d : si; if (t == null) return 'grep: no such file'; const re = new RegExp(pat, fl.includes('i') ? 'i' : ''); return lines(t).map((l, i) => [l, i + 1]).filter(([l]) => re.test(l)).map(([l, i]) => (fl.includes('n') ? i + ':' : '') + l).join('\n'); },
      find: a => { const s = a[0] || '.', i = a.indexOf('-name'), pat = i >= 0 ? new RegExp('^' + a[i + 1].replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$') : null; const r = node(s), res = []; const walk = (n, p) => { if (!pat || pat.test(p.split('/').pop())) res.push(p); if (n.t === 'd') for (const k of Object.keys(n.c).sort()) walk(n.c[k], p.replace(/\/$/, '') + '/' + k); }; if (r.n) walk(r.n, s === '.' ? '.' : '/' + r.parts.join('/')); return res.join('\n'); },
      chmod: a => { const n = node(a[1]).n; if (!n) return `chmod: cannot access '${a[1]}'`; const m = a[0]; if (!/^[0-7]{3}$/.test(m)) return 'chmod: use a 3-digit number such as 644 or 755'; n.m = (n.t === 'd' ? 'd' : '-') + [...m].map(c => ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'][+c]).join(''); },
      export: a => { const [k, v] = (a[0] || '').split('='); if (k) env[k] = v ?? ''; },
      sh: a => { const n = node(a[0]).n; if (!n) return `sh: ${a[0]}: not found`; return n.d.split('\n').filter(l => l.startsWith('echo ')).map(l => cmds.echo(words(l).slice(1))).join('\n'); },
      man: a => docText(a[0]) || `No manual entry for ${a[0] || ''}`, help: () => 'Try: ls, cd, cat, echo, mkdir, touch, rm, cp, mv, grep, head, tail, wc, sort, uniq, find, chmod, ps, man <command>\nPipes work: cat app.log | grep ERROR | wc -l\nRedirects work: echo hi > a.txt',
    };
    function exec(line) {
      const redir = line.match(/^(.*?)(>>?)\s*(\S+)\s*$/); let append = false, target = null; if (redir && !/["'][^"']*>[^"']*["']/.test(line)) { line = redir[1]; append = redir[2] === '>>'; target = redir[3]; }
      let data = null, out = '';
      for (const stage of line.split('|')) {
        const w = words(stage.trim()); if (!w.length) continue; const c = w[0];
        if (w.includes('--help') && DOCS[c]) { out = docText(c); data = out; continue; }
        if (!cmds[c]) return `${c}: command not found (try help)`;
        out = cmds[c](w.slice(1), data) ?? ''; data = out;
      }
      if (target) { const q = parent(target); if (!q.par) return `sh: cannot create ${target}`; const ex = q.par.c[q.name]; q.par.c[q.name] = F((append && ex ? ex.d : '') + out + '\n'); return ''; }
      return out;
    }
    return { label: 'Linux', run: exec, prompt: () => `user@lab-box:${path() === '/home/user' ? '~' : path()}$ `, banner: 'A tiny Linux in your browser. Type help. Your files live only on this page.', tips: ['cat app.log | grep ERROR | wc -l', 'mkdir -p proj/src && cd proj', 'echo hello > hi.txt then cat hi.txt', 'chmod 755 run.sh then ls -l', 'find / -name "*.log"'] };
  }

  /* ================= DOCKER ================= */
  function docker() {
    const KNOWN = { alpine: 'a plain shell image', nginx: 'a web server on port 80', ubuntu: 'a bigger OS image', python: 'Python 3', redis: 'a key-value store on 6379', 'hello-world': 'prints a message', busybox: 'tiny tools' };
    const SERVER = new Set(['nginx', 'redis']);
    let images = ['alpine', 'hello-world'], cs = [], n = 0, vols = [], idc = 0xa1b2c3;
    const id = () => (idc += 0x1f3a7).toString(16).padStart(12, '0').slice(-12);
    const names = ['quirky_turing', 'happy_hopper', 'brave_ritchie', 'calm_lovelace', 'eager_knuth'];
    const find = x => cs.find(c => c.name === x || c.id.startsWith(x));
    const run = a => {
      let d = false, name = null, ports = [], env = [], rm = false, i = 0;
      for (; i < a.length && a[i].startsWith('-'); i++) { if (a[i] === '-d') d = true; else if (a[i] === '--rm') rm = true; else if (a[i] === '--name') name = a[++i]; else if (a[i] === '-p') ports.push(a[++i]); else if (a[i] === '-e') env.push(a[++i]); else if (a[i] === '-it' || a[i] === '-i' || a[i] === '-t') { /* terminal flags */ } else if (a[i] === '-v') i++; }
      const img = (a[i] || '').split(':')[0], cmd = a.slice(i + 1);
      if (!img) return '"docker run" requires at least 1 argument.';
      let out = '';
      if (!images.includes(img)) { if (!KNOWN[img]) return `Unable to find image '${img}:latest' locally\ndocker: Error response from daemon: pull access denied for ${img}, repository does not exist.`; images.push(img); out += `Unable to find image '${img}:latest' locally\nlatest: Pulling from library/${img}\nStatus: Downloaded newer image for ${img}:latest\n`; }
      if (name && cs.some(c => c.name === name)) return `docker: Error response from daemon: Conflict. The container name "/${name}" is already in use.`;
      for (const p of ports) { const hp = p.split(':')[0]; if (cs.some(c => c.up && c.ports.some(q => q.split(':')[0] === hp))) return `docker: Error response from daemon: Bind for 0.0.0.0:${hp} failed: port is already allocated.`; }
      const c = { id: id(), name: name || names[n++ % names.length], image: img, ports, env, up: false, code: 0, cmd: cmd.join(' ') || (SERVER.has(img) ? (img === 'nginx' ? 'nginx -g daemon off;' : 'redis-server') : 'sh'), logs: '', created: cs.length };
      if (img === 'hello-world') { c.logs = 'Hello from Docker!\nThis message shows that your installation appears to be working correctly.\n'; }
      else if (cmd.length && cmd[0] === 'echo') c.logs = cmd.slice(1).join(' ') + '\n';
      else if (SERVER.has(img)) { c.up = true; c.logs = img === 'nginx' ? '/docker-entrypoint.sh: Configuration complete; ready for start up\nnginx: worker process started\n' : '* Ready to accept connections tcp\n'; }
      if (!c.up) c.code = 0;
      cs.push(c);
      if (c.up && !d) { c.up = false; c.code = 130; return out + c.logs + '(in a real terminal this would stay in the foreground until Ctrl+C; the sandbox stopped it. Use -d to keep it running.)'; }
      if (rm && !c.up) { cs = cs.filter(x => x !== c); return out + c.logs.replace(/\n$/, ''); }
      return d ? out + c.id.padEnd(64, '0') : out + c.logs.replace(/\n$/, '');
    };
    const table = (head, rows) => [head, ...rows].map(r => r.map((x, k) => String(x).padEnd([14, 14, 24, 18, 26, 22][k] || 10)).join('')).join('\n');
    const cmd = line => {
      const a = words(line); if (a[0] === 'man' || a[0] === 'help') return a[1] ? docText(a[1]) || 'no docs' : 'docker run | ps | images | pull | stop | start | rm | rmi | logs | exec | inspect | build | volume | network\nTry: docker run -d --name web -p 8080:80 nginx';
      if (a[0] !== 'docker') return `${a[0]}: command not found (this sandbox only knows docker)`;
      const s = a[1], r = a.slice(2);
      if (s === 'run') return run(r);
      if (s === 'pull') { const im = (r[0] || '').split(':')[0]; if (!KNOWN[im]) return `Error response from daemon: pull access denied for ${im}`; if (!images.includes(im)) images.push(im); return `Pulling from library/${im}\nStatus: Downloaded newer image for ${im}:latest`; }
      if (s === 'images') return table(['REPOSITORY', 'TAG', 'IMAGE ID'], images.map((x, k) => [x, 'latest', (0xc0ffee + k * 99991).toString(16)]));
      if (s === 'ps') { const all = r.includes('-a') || r.includes('-A'); const rows = cs.filter(c => all || c.up).map(c => [c.id, c.image, c.cmd.slice(0, 20), c.up ? 'Up' : `Exited (${c.code})`, c.ports.join(','), c.name]); return table(['CONTAINER ID', 'IMAGE', 'COMMAND', 'STATUS', 'PORTS', 'NAMES'], rows); }
      if (s === 'stop' || s === 'kill') { const c = find(r[0]); if (!c) return `Error: No such container: ${r[0]}`; c.up = false; c.code = s === 'kill' ? 137 : 0; return c.name; }
      if (s === 'start') { const c = find(r[0]); if (!c) return `Error: No such container: ${r[0]}`; c.up = true; return c.name; }
      if (s === 'restart') { const c = find(r[0]); if (!c) return `Error: No such container: ${r[0]}`; c.up = true; return c.name; }
      if (s === 'rm') { const f = r.includes('-f'), t = r.filter(x => !x.startsWith('-'))[0], c = find(t); if (!c) return `Error: No such container: ${t}`; if (c.up && !f) return `Error response from daemon: cannot remove a running container (stop it first or use -f)`; cs = cs.filter(x => x !== c); return c.name; }
      if (s === 'rmi') { const t = r[0]; if (!images.includes(t)) return `Error: No such image: ${t}`; if (cs.some(c => c.image === t)) return `Error response from daemon: image is being used by a container`; images = images.filter(x => x !== t); return `Untagged: ${t}:latest`; }
      if (s === 'logs') { const c = find(r[r.length - 1]); return c ? c.logs.replace(/\n$/, '') : `Error: No such container: ${r[r.length - 1]}`; }
      if (s === 'exec') { const t = r.filter(x => !x.startsWith('-')), c = find(t[0]); if (!c) return `Error: No such container: ${t[0]}`; if (!c.up) return `Error response from daemon: container ${c.name} is not running`; const x = t.slice(1); if (x[0] === 'echo') return x.slice(1).join(' '); if (x[0] === 'hostname') return c.id; if (x[0] === 'whoami') return 'root'; if (x[0] === 'ls') return 'bin  etc  home  usr  var'; if (x[0] === 'cat' && /os-release/.test(x[1] || '')) return 'NAME="Alpine Linux"'; return x.length ? `sh: ${x[0]}: not found (sandbox knows echo, hostname, whoami, ls)` : 'A real "docker exec -it NAME sh" would open a shell here.'; }
      if (s === 'inspect') { const c = find(r[0]); return c ? JSON.stringify({ Id: c.id, Name: '/' + c.name, Image: c.image, State: { Running: c.up, ExitCode: c.code }, Env: c.env, Ports: c.ports }, null, 2) : `Error: No such object: ${r[0]}`; }
      if (s === 'build') { const i = r.indexOf('-t'); const t = i >= 0 ? r[i + 1].split(':')[0] : 'unnamed'; if (!images.includes(t)) images.push(t); KNOWN[t] = KNOWN[t] || 'your image'; return `[+] Building 2.1s (6/6) FINISHED\n => [1/3] FROM docker.io/library/alpine\n => [2/3] COPY . /app\n => [3/3] RUN echo built\n => exporting to image: ${t}:latest`; }
      if (s === 'volume') { if (r[0] === 'create') { vols.push(r[1]); return r[1]; } if (r[0] === 'ls') return table(['DRIVER', 'VOLUME NAME'], vols.map(v => ['local', v])); return 'docker volume create|ls'; }
      if (s === 'network') return table(['NETWORK ID', 'NAME', 'DRIVER'], [['a1b2c3d4e5f6', 'bridge', 'bridge'], ['b2c3d4e5f6a1', 'host', 'host'], ['c3d4e5f6a1b2', 'none', 'null']]);
      return `docker: '${s || ''}' is not supported in this sandbox. Try run, ps, images, stop, rm, logs, exec, inspect, build.`;
    };
    return { label: 'Docker', run: cmd, prompt: '$ ', banner: 'A toy Docker. Images: ' + Object.keys(KNOWN).join(', ') + '.\nTry: docker run -d --name web -p 8080:80 nginx', tips: ['docker run -d --name web -p 8080:80 nginx', 'docker run -d --name web2 -p 8080:80 nginx (see the port clash)', 'docker run alpine echo hello', 'docker ps -a', 'docker logs web', 'docker stop web && docker rm web'] };
  }

  /* ================= KUBERNETES ================= */
  function k8s() {
    const OK = new Set(['nginx', 'redis', 'busybox', 'alpine', 'httpd', 'python']);
    const dep = {}, svc = {}, rel = {}; let pods = [], tick = 0, sfx = 0;
    const nodes = ['worker-1', 'worker-2'];
    const rnd = () => { sfx++; return (0x3a9f1 + sfx * 7919).toString(36).slice(0, 5); };
    const rsOf = d => (0x6f2 + d.gen * 313).toString(36).slice(0, 9).padEnd(9, 'x');
    const reconcile = () => {
      Object.entries(dep).forEach(([name, d]) => {
        let mine = pods.filter(p => p.dep === name);
        mine.filter(p => p.gen !== d.gen).forEach(p => { pods = pods.filter(x => x !== p); });
        mine = pods.filter(p => p.dep === name);
        while (mine.length > d.replicas) { const p = mine.pop(); pods = pods.filter(x => x !== p); }
        while (mine.length < d.replicas) { const p = { name: `${name}-${rsOf(d)}-${rnd()}`, dep: name, image: d.image, gen: d.gen, born: tick, node: nodes[(sfx) % 2], bad: !OK.has(d.image.split(':')[0]) }; pods.push(p); mine.push(p); }
      });
      pods = pods.filter(p => dep[p.dep]);
    };
    const status = p => p.bad ? (tick - p.born > 0 ? 'ImagePullBackOff' : 'ErrImagePull') : tick - p.born >= 1 ? 'Running' : 'ContainerCreating';
    const age = p => Math.max(1, (tick - p.born) * 9) + 's';
    const table = (rows) => { const w = rows[0].map((_, k) => Math.max(...rows.map(r => String(r[k]).length)) + 3); return rows.map(r => r.map((x, k) => String(x).padEnd(w[k])).join('').trimEnd()).join('\n'); };
    const getPods = () => { if (!pods.length) return 'No resources found in default namespace.'; return table([['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE'], ...pods.map(p => [p.name, status(p) === 'Running' ? '1/1' : '0/1', status(p), 0, age(p)])]); };
    const getDep = () => Object.keys(dep).length ? table([['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE'], ...Object.entries(dep).map(([n, d]) => { const up = pods.filter(p => p.dep === n && status(p) === 'Running').length; return [n, `${up}/${d.replicas}`, d.replicas, up]; })]) : 'No resources found in default namespace.';
    const getSvc = () => table([['NAME', 'TYPE', 'CLUSTER-IP', 'PORT(S)'], ['kubernetes', 'ClusterIP', '10.96.0.1', '443/TCP'], ...Object.entries(svc).map(([n, s], i) => [n, s.type, `10.96.${10 + i}.${20 + i}`, s.type === 'NodePort' ? `${s.port}:3${String(1000 + i * 7).slice(-4)}/TCP` : `${s.port}/TCP`])]);
    const find = t => pods.find(p => p.name === t || p.name.startsWith(t));
    const events = p => { if (p.bad) return `  Warning  Failed     Failed to pull image "${p.image}": repository does not exist\n  Warning  BackOff    Back-off pulling image "${p.image}"`; return `  Normal   Scheduled  Successfully assigned default/${p.name} to ${p.node}\n  Normal   Pulled     Container image "${p.image}" present\n  Normal   Started    Started container`; };
    const kubectl = a => {
      const v = a[0], r = a.slice(1), flag = k => { const x = r.find(y => y.startsWith('--' + k + '=')); if (x) return x.split('=')[1]; const i = r.indexOf('--' + k); return i >= 0 ? r[i + 1] : null; };
      if (v === 'get') { const t = r[0]; if (t === 'pods' || t === 'pod' || t === 'po') return getPods(); if (t === 'deploy' || t === 'deployments' || t === 'deployment') return getDep(); if (t === 'svc' || t === 'services') return getSvc(); if (t === 'nodes') return table([['NAME', 'STATUS', 'ROLES', 'VERSION'], ['control-plane', 'Ready', 'control-plane', 'v1.x'], ['worker-1', 'Ready', '<none>', 'v1.x'], ['worker-2', 'Ready', '<none>', 'v1.x']]); if (t === 'all') return 'PODS\n' + getPods() + '\n\nDEPLOYMENTS\n' + getDep() + '\n\nSERVICES\n' + getSvc(); if (t === 'events') return pods.filter(p => p.bad).map(p => events(p)).join('\n') || 'No events.'; return `error: the server doesn't have a resource type "${t}" in this sandbox (try pods, deploy, svc, nodes, all, events)`; }
      if (v === 'create' && r[0] === 'deployment') { const n = r[1], img = flag('image'); if (!n || !img) return 'error: usage: kubectl create deployment NAME --image=IMAGE [--replicas=N]'; if (dep[n]) return `Error from server (AlreadyExists): deployments.apps "${n}" already exists`; dep[n] = { image: img, prev: null, replicas: +(flag('replicas') || 1), gen: 1 }; reconcile(); return `deployment.apps/${n} created`; }
      if (v === 'run') { const n = r[0], img = flag('image'); dep[n] = { image: img, prev: null, replicas: 1, gen: 1 }; reconcile(); return `pod/${n} created`; }
      if (v === 'apply') { if (!/demo\.ya?ml|-f/.test(r.join(' '))) return 'error: must specify -f'; dep.web = { image: 'nginx', prev: null, replicas: 2, gen: 1 }; svc.web = { type: 'ClusterIP', port: 80 }; reconcile(); return 'deployment.apps/web created\nservice/web created   (the sandbox applies a built-in demo manifest: nginx x2 plus a Service)'; }
      if (v === 'scale') { const t = (r[0] || '').replace('deployment/', '').replace('deploy/', ''); if (!dep[t]) return `Error from server (NotFound): deployments.apps "${t}" not found`; dep[t].replicas = +flag('replicas'); reconcile(); return `deployment.apps/${t} scaled`; }
      if (v === 'set' && r[0] === 'image') { const t = r[1].replace('deployment/', '').replace('deploy/', ''), img = (r[2] || '').split('=')[1]; if (!dep[t]) return `Error from server (NotFound): deployments.apps "${t}" not found`; dep[t].prev = dep[t].image; dep[t].image = img; dep[t].gen++; reconcile(); return `deployment.apps/${t} image updated`; }
      if (v === 'rollout') { const t = (r[1] || '').replace('deployment/', '').replace('deploy/', ''); if (!dep[t]) return `Error from server (NotFound): deployments.apps "${t}" not found`; if (r[0] === 'status') { const up = pods.filter(p => p.dep === t && status(p) === 'Running').length; return up === dep[t].replicas ? `deployment "${t}" successfully rolled out` : `Waiting for deployment "${t}" rollout to finish: ${up} of ${dep[t].replicas} updated replicas are available...`; } if (r[0] === 'undo') { if (!dep[t].prev) return 'error: no rollout history'; [dep[t].image, dep[t].prev] = [dep[t].prev, dep[t].image]; dep[t].gen++; reconcile(); return `deployment.apps/${t} rolled back`; } return 'rollout status|undo'; }
      if (v === 'expose') { const t = (r[1] || '').replace('deployment/', '').replace('deploy/', ''); if (!dep[t]) return `Error from server (NotFound): deployments.apps "${t}" not found`; svc[t] = { type: flag('type') || 'ClusterIP', port: +(flag('port') || 80) }; return `service/${t} exposed`; }
      if (v === 'delete') { const k = r[0], t = r[1]; if (k === 'pod' || k === 'pods') { const p = find(t); if (!p) return `Error from server (NotFound): pods "${t}" not found`; pods = pods.filter(x => x !== p); if (dep[p.dep]) { tick++; reconcile(); return `pod "${p.name}" deleted\n(the Deployment noticed one Pod missing and started a new one)`; } return `pod "${p.name}" deleted`; } if (k === 'deployment' || k === 'deploy') { if (!dep[t]) return `Error from server (NotFound): deployments.apps "${t}" not found`; delete dep[t]; reconcile(); return `deployment.apps "${t}" deleted`; } if (k === 'svc' || k === 'service') { delete svc[t]; return `service "${t}" deleted`; } return 'delete pod|deployment|svc NAME'; }
      if (v === 'describe') { const p = find(r[1] || ''); if (r[0].startsWith('pod') && p) return `Name:    ${p.name}\nNode:    ${p.node}\nImage:   ${p.image}\nStatus:  ${status(p)}\nEvents:\n${events(p)}`; if (r[0].startsWith('deploy') && dep[r[1]]) return `Name: ${r[1]}\nReplicas: ${dep[r[1]].replicas}\nImage: ${dep[r[1]].image}`; return `Error from server (NotFound): ${r[1]} not found`; }
      if (v === 'logs') { const p = find(r[0] || ''); if (!p) return `Error from server (NotFound): pods "${r[0]}" not found`; if (status(p) !== 'Running') return `Error from server (BadRequest): container is waiting to start: ${status(p)}`; return p.image.startsWith('nginx') ? '/docker-entrypoint.sh: ready for start up\n10.0.0.5 "GET / HTTP/1.1" 200' : 'started'; }
      if (v === 'config') return 'sandbox-context';
      return `error: unknown command "${v || ''}" in this sandbox. Try get, create deployment, scale, set image, rollout, expose, delete, describe, logs, apply -f demo.yaml`;
    };
    const helm = a => {
      if (a[0] === 'install') { const [n, c] = [a[1], a[2]]; if (!OK.has(c)) return `Error: chart "${c}" not found (sandbox charts: ${[...OK].join(', ')})`; if (rel[n]) return `Error: cannot re-use a name that is still in use`; rel[n] = c; dep[n] = { image: c, prev: null, replicas: 1, gen: 1 }; reconcile(); return `NAME: ${n}\nSTATUS: deployed\nREVISION: 1`; }
      if (a[0] === 'list') return table([['NAME', 'CHART', 'STATUS'], ...Object.entries(rel).map(([n, c]) => [n, c + '-1.0.0', 'deployed'])]);
      if (a[0] === 'uninstall') { if (!rel[a[1]]) return `Error: uninstall: Release not loaded: ${a[1]}`; delete rel[a[1]]; delete dep[a[1]]; reconcile(); return `release "${a[1]}" uninstalled`; }
      return 'helm install NAME CHART | list | uninstall NAME';
    };
    const run = line => { const a = words(line); if (a[0] === 'man' || a[0] === 'help') return a[1] ? docText(a[1]) || 'no docs' : 'kubectl get|create|scale|set image|rollout|expose|delete|describe|logs, helm install|list|uninstall\nStart: kubectl apply -f demo.yaml'; tick++; reconcile(); if (a[0] === 'kubectl' || a[0] === 'k') return kubectl(a.slice(1)); if (a[0] === 'helm') return helm(a.slice(1)); return `${a[0]}: command not found (try kubectl or helm)`; };
    return { label: 'Kubernetes', run, prompt: '$ ', banner: 'A toy cluster: control-plane, worker-1, worker-2. Each command passes a little time.\nStart: kubectl apply -f demo.yaml   or   kubectl create deployment web --image=nginx --replicas=3', tips: ['kubectl apply -f demo.yaml', 'kubectl get pods (run it twice)', 'kubectl delete pod <name> and watch the Deployment replace it', 'kubectl create deployment bad --image=ngnix then kubectl describe pod bad', 'kubectl set image deployment/bad bad=nginx', 'kubectl scale deployment web --replicas=5', 'helm install shop redis'] };
  }

  /* ================= NETWORK ================= */
  function network() {
    const S = { fault: 'dns', cap: false, route: false, dns: false, fw: false, app: false, fixed: false };
    const apply = f => { S.route = f === 'route'; S.dns = f === 'dns'; S.fw = f === 'firewall'; S.app = f === 'app'; };
    apply('dns');
    const SRV = '10.0.2.20', GW = '10.0.1.1';
    const resolve = h => { if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return h; if (h === 'shop.lab' && !S.dns) return SRV; return null; };
    const reach = () => !S.route;
    const pk = (t, s) => S.cap ? s : '';
    const finish = (out, pkts) => { const o = out + (S.cap && pkts ? '\n\n--- tcpdump ---\n' + pkts : ''); S.cap = false; return o; };
    const probe = (host, port) => {
      const ip = resolve(host); if (!ip) return { err: `Could not resolve host: ${host}`, code: 6, pk: `${t()} IP 10.0.1.10.41234 > 10.0.2.53.53: A? ${host}   (no reply)` };
      if (!reach() && ip !== GW) return { err: 'Network is unreachable', code: 7, pk: '(nothing sent: no route to ' + ip + ')' };
      if (S.fw && port === 80) return { err: 'Connection timed out after 5001 milliseconds', code: 28, pk: `${t()} 10.0.1.10.50000 > ${ip}.80: Flags [S]\n${t()} 10.0.1.10.50000 > ${ip}.80: Flags [S] (retransmit)   (no SYN-ACK)` };
      if (S.app && port === 80) return { err: 'Connection refused', code: 7, pk: `${t()} 10.0.1.10.50000 > ${ip}.80: Flags [S]\n${t()} ${ip}.80 > 10.0.1.10.50000: Flags [R.]` };
      return { ip, ok: true, pk: `${t()} 10.0.1.10.50000 > ${ip}.80: Flags [S]\n${t()} ${ip}.80 > 10.0.1.10.50000: Flags [S.]\n${t()} 10.0.1.10.50000 > ${ip}.80: Flags [.]\n${t()} GET / HTTP/1.1  ->  HTTP/1.1 200 OK` };
    };
    let tt = 0; const t = () => (12 + (tt++ % 40) * 0.013).toFixed(6).replace(/^/, '14:02:');
    const ssh = c => {
      if (/iptables -D INPUT -p tcp --dport 80 -j DROP/.test(c)) { if (!S.fw) return 'iptables: Bad rule (does a matching rule exist in that chain?).'; S.fw = false; return ''; }
      if (/systemctl start shop/.test(c)) { if (!S.app) return 'shop.service is already active'; S.app = false; return ''; }
      if (/iptables -L/.test(c)) return 'Chain INPUT (policy ACCEPT)\n' + (S.fw ? 'DROP       tcp  --  anywhere  anywhere  tcp dpt:80' : '(no rules)');
      if (/ss -tlnp|ss -tln/.test(c)) return 'State   Local Address:Port\nLISTEN  0.0.0.0:22  sshd\n' + (S.app ? '' : 'LISTEN  0.0.0.0:80  shop\n');
      if (/systemctl status shop/.test(c)) return S.app ? 'shop.service - Shop web app\n   Active: inactive (dead)' : 'shop.service - Shop web app\n   Active: active (running)';
      return 'server commands in this sandbox: sudo iptables -L -n, ss -tlnp, systemctl status shop, sudo iptables -D INPUT -p tcp --dport 80 -j DROP, sudo systemctl start shop';
    };
    const run = line => {
      const a = words(line), c = a[0] === 'sudo' ? a[1] : a[0], r = a[0] === 'sudo' ? a.slice(2) : a.slice(1);
      if (c === 'man' || c === 'help') return r[0] ? docText(r[0]) || 'no docs' : 'ip addr|route|neigh, ping, dig, curl [-v], nc -vz, traceroute, tcpdump -ni eth0, ssh server "cmd"\nMission: users say http://shop.lab is down. Find the cause, then fix it.';
      if (c === 'ip') { if (r[0] === 'addr' || r[0] === 'a') return '2: eth0: <UP> inet 10.0.1.10/24\n   link/ether 52:54:00:12:34:56'; if (r[0] === 'route' || r[0] === 'r') { if (r[0] === 'route' && r[1] === 'add') { if (/default via 10\.0\.1\.1/.test(r.join(' '))) { if (!S.route) return 'RTNETLINK answers: File exists'; S.route = false; return ''; } return 'RTNETLINK answers: Network is unreachable'; } return '10.0.1.0/24 dev eth0 proto kernel scope link src 10.0.1.10' + (S.route ? '' : '\ndefault via 10.0.1.1 dev eth0'); } if (r[0] === 'neigh') return '10.0.1.1 dev eth0 lladdr 52:54:00:aa:bb:01 REACHABLE'; return 'ip addr | route | neigh'; }
      if (c === 'tcpdump') { S.cap = true; return 'listening on eth0 (the next ping, dig, curl or nc will show its packets)'; }
      if (c === 'ping') { const ip = resolve(r[0] || ''); if (!ip) return finish(`ping: ${r[0]}: Temporary failure in name resolution`, `${t()} IP 10.0.1.10 > 10.0.2.53: DNS A? ${r[0]}  (no reply)`); if (S.route && ip !== GW) return finish('ping: connect: Network is unreachable', '(nothing sent)'); return finish(`64 bytes from ${ip}: icmp_seq=1 ttl=63 time=0.8 ms\n64 bytes from ${ip}: icmp_seq=2 ttl=63 time=0.7 ms\n(note: ping working does not prove port 80 works)`, `${t()} ICMP echo request ${ip}\n${t()} ICMP echo reply ${ip}`); }
      if (c === 'dig' || c === 'nslookup') { const h = r[0]; if (S.dns) return finish(';; communications error to 10.0.2.99#53: timed out\n;; no servers could be reached', `${t()} 10.0.1.10 > 10.0.2.99.53: A? ${h}  (no reply)`); if (h === 'shop.lab') return finish(`;; ANSWER SECTION:\nshop.lab.  300  IN  A  ${SRV}\n;; Query time: 4 msec  SERVER: 10.0.2.53#53`, `${t()} 10.0.1.10 > 10.0.2.53.53: A? shop.lab\n${t()} 10.0.2.53.53 > 10.0.1.10: A ${SRV}`); return finish(`;; status: NXDOMAIN`, ''); }
      if (c === 'curl') { const u = r.filter(x => !x.startsWith('-'))[0] || '', host = u.replace(/^https?:\/\//, '').split('/')[0].split(':')[0], v = r.includes('-v'), p = probe(host, 80); if (!p.ok) return finish(`curl: (${p.code}) ${p.err}`, p.pk); return finish((v ? `* Connected to ${host} (${p.ip}) port 80\n> GET / HTTP/1.1\n< HTTP/1.1 200 OK\n` : '') + '<html>Welcome to the shop</html>', p.pk); }
      if (c === 'nc') { const h = r.filter(x => !x.startsWith('-'))[0], port = +r.filter(x => !x.startsWith('-'))[1], p = probe(h, port); return finish(p.ok ? `Connection to ${h} ${port} port [tcp] succeeded!` : `nc: ${p.err}`, p.pk); }
      if (c === 'traceroute') { const ip = resolve(r[0] || ''); if (!ip) return `traceroute: unknown host ${r[0]}`; if (S.route) return `traceroute to ${ip}: connect: Network is unreachable`; return ` 1  ${GW}  0.4 ms\n 2  10.0.2.1  0.6 ms\n 3  ${ip}  0.8 ms`; }
      if (c === 'ssh') return r[0] === 'server' ? (S.route ? 'ssh: connect to host server: Network is unreachable' : ssh(r.slice(1).join(' '))) : 'ssh: usage: ssh server "command"';
      if (c === 'cat' && /resolv/.test(r[0] || '')) return 'nameserver ' + (S.dns ? '10.0.2.99' : '10.0.2.53');
      if (/nameserver 10\.0\.2\.53/.test(line) && /resolv\.conf/.test(line)) { S.dns = false; return ''; }
      if (c === 'status') return `fault: ${S.route ? 'route' : S.dns ? 'dns' : S.fw ? 'firewall' : S.app ? 'app' : 'none'}`;
      return `${c}: not available in this sandbox (type help)`;
    };
    return { label: 'Network', run, prompt: 'client$ ', banner: 'Mission: users say http://shop.lab is down. You are on "client" (10.0.1.10). Find the cause with real commands, then fix it.\nThe fault is hidden; pick another one with the buttons above. Type help.', tips: ['ip route', 'dig shop.lab', 'cat /etc/resolv.conf', 'curl -v http://shop.lab', 'nc -vz 10.0.2.20 80', 'tcpdump -ni eth0 then curl http://10.0.2.20', 'ssh server "ss -tlnp"'], faults: [['dns', 'Break DNS'], ['route', 'Remove default route'], ['firewall', 'Firewall drops port 80'], ['app', 'App is stopped'], ['none', 'Healthy']], setFault: f => { apply(f); S.cap = false; } };
  }

  /* ================= GIT AND CI ================= */
  function git() {
    let files = { 'README.md': '# demo\n', 'app.py': 'print("hello")\n' }, commits = [], branches = { main: null }, head = 'main', staged = {}, inited = false, cid = 0;
    const snap = () => ({ ...files });
    const sha = () => (0xabc123 + (++cid) * 70001).toString(16).slice(0, 7);
    const tip = () => branches[head];
    const anc = c => { const s = new Set(); while (c) { s.add(c.id); c = c.parent; } return s; };
    const files_ = () => { const t = tip(); return t ? t.files : {}; };
    const changed = () => { const base = files_(), all = new Set([...Object.keys(base), ...Object.keys(files)]); return [...all].filter(f => base[f] !== files[f]).sort(); };
    const status = () => { const m = changed().filter(f => !(f in staged) || staged[f] !== files[f]), st = Object.keys(staged).filter(f => files_()[f] !== staged[f]); return `On branch ${head}\n` + (st.length ? `Changes to be committed:\n${st.map(f => '  ' + (f in files_() ? 'modified: ' : 'new file: ') + f).join('\n')}\n` : '') + (m.length ? `Changes not staged:\n${m.map(f => '  ' + (f in files ? (f in files_() ? 'modified: ' : 'untracked: ') : 'deleted:  ') + f).join('\n')}\n` : '') + (!st.length && !m.length ? 'nothing to commit, working tree clean' : ''); };
    const commit = (msg, parents) => { const c = { id: sha(), msg, files: { ...staged_all() }, parent: parents[0], parent2: parents[1] || null }; branches[head] = c; commits.push(c); return c; };
    const staged_all = () => { const base = { ...files_() }; for (const f of Object.keys(staged)) base[f] = staged[f]; for (const f of Object.keys(base)) if (!(f in files) && !(f in staged)) delete base[f]; return base; };
    const ci = () => {
      const out = []; let ok = true; const all = Object.entries(files_());
      out.push('[lint]  checking file endings ... ok');
      const bug = all.find(([f, t]) => f.endsWith('.py') && /bug|syntax error/.test(t)); out.push(bug ? `[test]  FAILED in ${bug[0]}: found "bug"` : '[test]  2 passed'); if (bug) ok = false;
      const sec = all.find(([, t]) => /password\s*=|AKIA[A-Z0-9]{8,}|secret\s*=/i.test(t)); out.push(sec ? `[scan]  FAILED: a secret-like string in ${sec[0]} (remove it, rotate it, and clean the history)` : '[scan]  no secrets found'); if (sec) ok = false;
      out.push(ok ? '[build] image built\n[deploy] released   PIPELINE PASSED' : '[build] skipped\nPIPELINE FAILED  (fix the problem, commit, run ci run again)'); return out.join('\n');
    };
    const run = line => {
      const a = words(line), c = a[0], r = a.slice(1);
      if (c === 'help' || c === 'man') return r[0] ? docText(r[0]) || 'no docs' : 'git init|status|add|commit -m|log --oneline|branch|checkout [-b]|merge|diff\nwrite FILE TEXT, cat FILE, ls, rm FILE, ci run\nStart: git init';
      if (c === 'write') { files[r[0]] = r.slice(1).join(' ') + '\n'; return ''; }
      if (c === 'cat') return files[r[0]] != null ? files[r[0]].replace(/\n$/, '') : `cat: ${r[0]}: No such file`;
      if (c === 'ls') return Object.keys(files).sort().join('  ');
      if (c === 'rm') { delete files[r[0]]; return ''; }
      if (c === 'ci') return inited ? ci() : 'fatal: run git init and make a commit first';
      if (c !== 'git') return `${c}: not available here (git, write, cat, ls, rm, ci run)`;
      const s = r.shift();
      if (s === 'init') { inited = true; return 'Initialized empty Git repository'; }
      if (!inited) return 'fatal: not a git repository (run git init)';
      if (s === 'status') return status();
      if (s === 'add') { const t = r[0]; (t === '.' ? Object.keys(files) : [t]).forEach(f => { if (f in files) staged[f] = files[f]; else return; }); if (t === '.') Object.keys(files_()).forEach(f => { if (!(f in files)) staged[f] = null; }); return ''; }
      if (s === 'commit') { const i = r.indexOf('-m'); if (i < 0) return 'error: use git commit -m "message"'; const sf = Object.keys(staged).filter(f => files_()[f] !== staged[f]); if (!sf.length) return 'nothing to commit (use git add first)'; const c2 = commit(r[i + 1], [tip()]); staged = {}; return `[${head} ${c2.id}] ${c2.msg}`; }
      if (s === 'log') { let c = tip(), o = []; if (!c) return 'fatal: no commits yet'; while (c) { o.push(r.includes('--oneline') ? `${c.id} ${c.msg}` : `commit ${c.id}\n    ${c.msg}\n`); c = c.parent; } return o.join('\n'); }
      if (s === 'branch') { if (!r[0]) return Object.keys(branches).map(b => (b === head ? '* ' : '  ') + b).join('\n'); if (!tip()) return 'fatal: make a commit first'; branches[r[0]] = tip(); return ''; }
      if (s === 'checkout' || s === 'switch') { let n = r[r[0] === '-b' ? 1 : 0]; if (r[0] === '-b') { if (!tip()) return 'fatal: make a commit first'; branches[n] = tip(); } if (!(n in branches)) return `error: pathspec '${n}' did not match`; if (changed().length) return 'error: you have uncommitted changes (commit them first)'; head = n; files = { ...files_() }; staged = {}; return `Switched to branch '${n}'`; }
      if (s === 'diff') { const ch = changed(); return ch.length ? ch.map(f => `--- ${f}\n+++ ${f}\n${(files[f] || '').split('\n').filter(Boolean).map(l => '+' + l).join('\n')}`).join('\n') : ''; }
      if (s === 'merge') { const other = branches[r[0]]; if (!other) return `merge: ${r[0]} - not something we can merge`; if (changed().length) return 'error: commit your changes before merging'; const mine = tip(); if (anc(mine).has(other.id)) return 'Already up to date.'; if (anc(other).has(mine.id)) { branches[head] = other; files = { ...other.files }; return `Updating ${mine.id}..${other.id}\nFast-forward`; } const am = anc(mine); let base = other; while (base && !am.has(base.id)) base = base.parent; const b = base ? base.files : {}; const res = {}, conf = []; for (const f of new Set([...Object.keys(mine.files), ...Object.keys(other.files), ...Object.keys(b)])) { const m = mine.files[f], o = other.files[f], bb = b[f]; if (m === o) res[f] = m; else if (m === bb) res[f] = o; else if (o === bb) res[f] = m; else { conf.push(f); res[f] = `<<<<<<< ${head}\n${m || ''}=======\n${o || ''}>>>>>>> ${r[0]}\n`; } } files = res; if (conf.length) { return `CONFLICT in ${conf.join(', ')}\nAutomatic merge failed. Fix the files (use: write FILE TEXT), then git add . and git commit -m "merge".`; } staged = { ...res }; const c2 = commit(`Merge ${r[0]} into ${head}`, [mine, other]); staged = {}; return `Merge made by the 'ort' strategy. [${c2.id}]`; }
      return `git ${s}: not supported in this sandbox`;
    };
    const api = { label: 'Git', run, prompt: () => (inited ? `(${head}) $ ` : '$ '), banner: 'A toy Git repo with README.md and app.py. Type help. Start with: git init\nUse write FILE TEXT to edit a file. ci run runs a three-step pipeline (test, secret scan, build).', tips: ['git init, git add ., git commit -m "first"', 'git checkout -b feature then write app.py print("hi") and commit', 'git checkout main then write app.py print("main") and commit, then git merge feature (a conflict)', 'write config.py password = "hunter2" then commit and ci run (the scan fails)'] };
    return api;
  }

  /* ================= SIMULATOR PAGE ================= */
  function simPage(host, sim, extra) {
    host.innerHTML = `<div class="sbx-tools"></div><div class="sbx-term"></div><details class="sbx-tips"><summary>Things to try</summary><ul>${(sim.tips || []).map(t => `<li><code>${esc(t)}</code></li>`).join('')}</ul></details>`;
    const T = terminal($('.sbx-term', host), sim);
    if (extra) extra($('.sbx-tools', host), T);
    T.focus();
  }

  /* ================= FLOW OF WORK (Kanban) ================= */
  function flow(host) {
    host.innerHTML = `<p>Cards move from Backlog to Done. Click a card to move it to the next column. Press <b>Next day</b> to let work progress. Compare the two modes: with limits on, work in progress stays small and cards finish sooner.</p>
      <div class="sbx-tools"><label><input type="checkbox" id="wip" checked> WIP limits (Doing 3, Review 2)</label> <button class="btn ghost" id="day">Next day ❯</button> <button class="btn ghost" id="auto">Run 20 days</button> <button class="btn ghost" id="rst">Reset</button></div>
      <div class="kb" id="kb"></div><p id="kst" class="hint" aria-live="polite"></p>`;
    let day, cards, nid;
    const reset = () => { day = 0; nid = 1; cards = []; for (let i = 0; i < 8; i++) cards.push(mk()); };
    const mk = () => ({ id: nid++, col: 'backlog', size: 1 + (nid * 7 % 3), left: 0, born: day, done: null });
    const lim = { doing: 3, review: 2 }, wip = () => $('#wip', host).checked;
    const cols = [['backlog', 'Backlog'], ['doing', 'Doing'], ['review', 'Review'], ['done', 'Done']];
    const draw = () => {
      $('#kb', host).innerHTML = cols.map(([k, t]) => { const cs = cards.filter(c => c.col === k); return `<section class="kc" aria-label="${t}"><h4>${t} <small>${cs.length}${lim[k] && wip() ? ' / ' + lim[k] : ''}</small></h4>${cs.map(c => `<button class="kcard" data-id="${c.id}" ${k === 'done' ? 'disabled' : ''} aria-label="Card ${c.id}, ${c.size} days of work${k === 'done' ? ', done' : ', move to next column'}"><b>#${c.id}</b> <small>${c.size}d${k === 'doing' ? ', ' + c.left + ' left' : ''}</small></button>`).join('')}</section>`; }).join('');
      const dn = cards.filter(c => c.col === 'done'), avg = dn.length ? (dn.reduce((s, c) => s + (c.done - c.born), 0) / dn.length).toFixed(1) : '-';
      $('#kst', host).textContent = `Day ${day} · done ${dn.length} · average lead time ${avg} days · work in progress ${cards.filter(c => c.col === 'doing' || c.col === 'review').length}`;
      host.querySelectorAll('.kcard').forEach(b => b.onclick = () => move(+b.dataset.id));
    };
    const move = id => { const c = cards.find(x => x.id === id); const nx = { backlog: 'doing', doing: 'review', review: 'done' }[c.col]; if (!nx) return; if (wip() && lim[nx] && cards.filter(x => x.col === nx).length >= lim[nx]) { $('#kst', host).textContent = `${nx} is full (limit ${lim[nx]}). Finish something first. That is the point of a limit.`; return; } if (c.col === 'backlog') { c.left = c.size; c.born = day; } if (nx === 'done') c.done = day; c.col = nx; draw(); };
    const step = () => { day++; const dg = cards.filter(c => c.col === 'doing'); const share = wip() ? 1 : Math.max(0.34, 3 / Math.max(3, dg.length)); dg.forEach(c => { c.left = Math.max(0, +(c.left - share).toFixed(2)); }); dg.forEach(c => { if (c.left <= 0) { c.left = 0; c.col = (!wip() || cards.filter(x => x.col === 'review').length < lim.review) ? 'review' : 'doing'; } }); const rv = cards.filter(c => c.col === 'review'); if (rv[0] && day % 2 === 0) { rv[0].col = 'done'; rv[0].done = day; } draw(); };
    const autoplay = () => { for (let i = 0; i < 20; i++) { /* pull work in as a person would */ cards.filter(c => c.col === 'backlog').slice(0, wip() ? Math.max(0, lim.doing - cards.filter(c => c.col === 'doing').length) : 5).forEach(c => { if (!wip() || cards.filter(x => x.col === 'doing').length < lim.doing) { c.left = c.size; c.born = day; c.col = 'doing'; } }); step(); } };
    $('#day', host).onclick = step; $('#auto', host).onclick = autoplay; $('#rst', host).onclick = () => { reset(); draw(); }; $('#wip', host).onchange = draw;
    reset(); draw();
  }

  /* ================= EDITOR KEYS ================= */
  const KEYS = {
    vim: [['Move down one line (normal mode)', ['j']], ['Go to the end of the file', ['G', 'shift+g']], ['Go to the start of the file', ['gg']], ['Delete the current line', ['dd']], ['Undo', ['u']], ['Save the file (command mode)', [':w']], ['Quit (command mode)', [':q']], ['Save and quit', [':wq', 'ZZ']], ['Enter insert mode before the cursor', ['i']], ['Open a new line below and insert', ['o']], ['Copy (yank) the current line', ['yy']], ['Paste after the cursor', ['p']], ['Search forward for "foo"', ['/foo']], ['Jump to the next search match', ['n']], ['Delete one word', ['dw']], ['Go to the end of the line', ['$']], ['Go to the start of the line', ['0']], ['Quit without saving', [':q!']], ['Replace "a" with "b" on every line', [':%s/a/b/g']], ['Leave insert mode', ['esc', 'Esc', 'ESC']]],
    emacs: [['Save the file', ['C-x C-s']], ['Open a file', ['C-x C-f']], ['Quit Emacs', ['C-x C-c']], ['Cancel the current command', ['C-g']], ['Move to the start of the line', ['C-a']], ['Move to the end of the line', ['C-e']], ['Undo', ['C-/', 'C-_', 'C-x u']], ['Search forward', ['C-s']], ['Delete the rest of the line (kill)', ['C-k']], ['Paste (yank) killed text', ['C-y']], ['Go to the next line', ['C-n']], ['Split the window in two (top and bottom)', ['C-x 2']]],
    tmux: [['Prefix key (default)', ['C-b']], ['Split the window left and right', ['C-b %']], ['Split the window top and bottom', ['C-b "']], ['Detach from the session', ['C-b d']], ['Create a new window', ['C-b c']], ['Next window', ['C-b n']]],
  };
  function keys(host) {
    host.innerHTML = `<p>Type the keys for the action. Separate keys that are pressed one after another with no spaces (vim: <code>dd</code>), and chords with a space (emacs: <code>C-x C-s</code>, where <code>C-</code> means Ctrl). Nothing here is a real editor, it is a drill for muscle memory.</p>
      <div class="sbx-tools"><label>Set <select id="kset"><option value="vim">Vim</option><option value="emacs">Emacs</option><option value="tmux">tmux</option></select></label> <span id="ksc" aria-live="polite"></span></div>
      <form id="kf"><p class="kq" id="kq"></p><input id="ka" aria-label="Your answer" autocomplete="off" spellcheck="false"> <button class="btn" type="submit">Check</button> <button class="btn ghost" type="button" id="kskip">Skip</button></form><p id="kfb" aria-live="polite"></p>`;
    let q, ok = 0, tot = 0;
    const next = () => { const set = KEYS[$('#kset', host).value]; q = set[Math.floor(Math.random() * set.length)]; $('#kq', host).textContent = q[0]; $('#ka', host).value = ''; $('#ka', host).focus(); };
    $('#kf', host).onsubmit = e => { e.preventDefault(); const v = $('#ka', host).value.trim(); if (!v) return; tot++; const good = q[1].some(x => x === v); if (good) ok++; $('#kfb', host).innerHTML = good ? 'Correct.' : `Not quite. Expected <code>${esc(q[1][0])}</code>.`; $('#ksc', host).textContent = `${ok} of ${tot} right`; next(); };
    $('#kskip', host).onclick = () => { $('#kfb', host).innerHTML = `Answer: <code>${esc(q[1][0])}</code>`; next(); };
    $('#kset', host).onchange = next; next();
  }

  /* ================= REVIEW QUEUE (spaced repetition over the exam bank) ================= */
  const INT = [0, 1, 2, 4, 8, 16, 32];
  function review(host) {
    const ST = () => D().store, get = () => ST().get('dsh-review', {}), day = () => Math.floor(Date.now() / 864e5);
    host.innerHTML = '<p>Questions come back on a schedule: right answers return later (1, 2, 4, 8, 16 days), wrong ones return tomorrow. It uses the same questions as the exams.</p><div id="rq">Loading…</div>';
    fetch('data/exam-bank.json').then(r => r.json()).then(bank => {
      const draw = () => {
        const rv = get(), due = bank.filter(q => rv[q.i] && rv[q.i].due <= day()), fresh = bank.filter(q => !rv[q.i]);
        const learned = Object.keys(rv).length;
        const q = due[0] || fresh[Math.floor(Math.random() * fresh.length)];
        const el = $('#rq', host);
        if (!q) { el.innerHTML = '<p>Nothing is due. Come back tomorrow.</p>'; return; }
        const order = q.o.map((_, i) => i).sort(() => Math.random() - 0.5);
        el.innerHTML = `<p class="hint">${due.length} due today · ${learned} in your queue · ${bank.length} questions in total · <button class="btn ghost" id="rrs">Reset queue</button></p><fieldset class="qq"><legend><small>${due[0] ? 'Due for review' : 'New question'} · ${esc(q.m)}</small><br>${esc(q.q)}</legend>${order.map(i => `<button class="op" data-i="${i}">${esc(q.o[i])}</button>`).join('')}</fieldset><div id="rfb" aria-live="polite"></div>`;
        $('#rrs', host).onclick = () => { ST().set('dsh-review', {}); draw(); };
        el.querySelectorAll('.op').forEach(b => b.onclick = () => {
          const good = +b.dataset.i === q.a, box = good ? Math.min(INT.length - 1, ((rv[q.i] || {}).box || 0) + 1) : 1;
          rv[q.i] = { box, due: day() + (good ? INT[box] : 1) }; ST().set('dsh-review', rv);
          el.querySelectorAll('.op').forEach(x => { x.disabled = true; if (+x.dataset.i === q.a) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
          $('#rfb', host).innerHTML = `<p class="why"><b>${good ? 'Correct.' : 'Not quite.'}</b> ${esc(q.e)}</p><button class="btn" id="rnx">Next ❯</button>`; $('#rnx', host).onclick = draw; $('#rnx', host).focus();
        });
      };
      draw();
    }).catch(() => { $('#rq', host).textContent = 'Could not load the question bank.'; });
  }

  /* ================= DOCS ================= */
  function docs(host) {
    host.innerHTML = `<p>Short built-in reference. In the Linux, Docker and Kubernetes simulators you can also type <code>man NAME</code> or <code>NAME --help</code>.</p><input id="df" type="search" aria-label="Filter the docs" placeholder="Filter, for example grep"><div id="dl"></div>`;
    const draw = () => { const f = $('#df', host).value.toLowerCase(); $('#dl', host).innerHTML = Object.entries(DOCS).filter(([k, v]) => !f || k.includes(f) || v[0].toLowerCase().includes(f)).map(([k, v]) => `<div class="dcard"><h3><code>${esc(k)}</code></h3><p>${esc(v[0])}</p><p><b>Usage:</b> <code>${esc(v[1])}</code><br><b>Example:</b> <code>${esc(v[2])}</code></p></div>`).join('') || '<p>No match.</p>'; };
    $('#df', host).oninput = draw; draw();
  }

  /* ---------- real machines on other sites ---------- */
  async function real(host) {
    host.innerHTML = '<p>Loading…</p>';
    let d; try { d = await boxes(); } catch (e) { host.innerHTML = '<p>Could not load the list. Check your connection and try again.</p>'; return; }
    const IDX = D().IDX(), name = id => IDX.find(m => m.id === id)?.title || id;
    host.innerHTML = `<p>When the simulators feel easy, move to a real Linux machine that you may break. These sites belong to other people and open in a new tab. Links checked on ${d.checked}. <a href="#roadmap/free-sandboxes">Read the lesson first</a>.</p>
      <div class="rb">${d.sites.map(s => `<section class="pbox"><h3>${ext(s.url, s.name)}</h3><p>${s.what}</p><p><b>Best for:</b> ${s.best}</p><p><b>You need:</b> ${s.need}</p></section>`).join('')}</div>
      <h2>What to practise after each module</h2>${Object.entries(d.tasks).map(([m, ts]) => `<h3><a href="#${m}">${name(m)}</a></h3>${taskList(d, ts)}`).join('')}
      <h2>House rules</h2><ul><li>Never type a real password, key or token there. The machine is not yours.</li><li>Everything is deleted when the session ends, so keep your notes at home.</li><li>Try for fifteen minutes before you open a hint, and do not publish the answers.</li><li>Play with Docker, which many lists still name, was closed on 1 March 2026.</li></ul>`;
  }
  async function realFor(mid) {
    try { const d = await boxes(), ts = d.tasks[mid]; return ts ? `<h2>Now on a real machine</h2><p>Free sandboxes on other sites that match this module. They open in a new tab. <a href="#sandbox/real">See all of them and the house rules</a>.</p>${taskList(d, ts)}` : ''; } catch (e) { return ''; }
  }

  /* ================= PAGE ================= */
  function page(tab) {
    const main = D().main; tab = TABS.some(t => t[0] === tab) ? tab : 'linux';
    document.title = 'Sandbox · Digital Study Hub';
    main.innerHTML = `<article class="col sbx"><div class="crumb">Practice › Sandbox</div><h1>Sandbox simulators</h1>
      <p class="lead">Small, simplified practice machines that run in this page. Nothing to install, nothing leaves your browser, and a refresh resets them. They teach the shape of the tools, so check real behaviour in a real lab (see the Toolbox page).</p>
      <div class="sbx-tabs" role="tablist" aria-label="Simulators">${TABS.map(([k, t]) => `<a role="tab" href="#sandbox/${k}" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}">${t}</a>`).join('')}</div>
      <div class="sbx-body" id="sbb" role="tabpanel"></div>
      <details class="sbx-note"><summary>What this is and is not</summary><p>These are written for this course and are far smaller than the real tools. They do not boot a real Linux kernel, run real containers or start a real cluster, so some behaviour is approximated and many commands are missing. Real-machine emulators (a full Linux in WebAssembly, a real cluster in the tab, switches and VLANs on real machines) need large downloads and are not included. For those, open the Real machines tab, or use the local labs in the modules (Multipass, kind, k3s). There is no AI mentor here, because that would need your own API key.</p></details></article>`;
    const host = $('#sbb');
    const mk = { linux, docker, k8s, network, git };
    if (mk[tab]) {
      const sim = mk[tab]();
      simPage(host, sim, sim.faults ? (tools, T) => {
        tools.innerHTML = `<span>Pick a hidden fault:</span> ${sim.faults.map(([k, t]) => `<button class="btn ghost" data-f="${k}">${t}</button>`).join(' ')}`;
        tools.querySelectorAll('button').forEach(b => b.onclick = () => { sim.setFault(b.dataset.f); T.print(`\n--- A new situation was set (${b.dataset.f === 'none' ? 'healthy' : 'a hidden fault'}). Diagnose it. ---`); T.focus(); });
      } : null);
    } else ({ flow, keys, review, docs, real })[tab](host);
  }
  window.Sandbox = { page, realFor, _sims: { linux, docker, k8s, network, git } };
})();
