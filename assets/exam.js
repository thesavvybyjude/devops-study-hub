/* Exams and certificates for Digital Study Hub.
   Routes: #exams (hub)  #exam/<id> (start, run, results)  #certs (your certificates)  #verify/<cert>/<score>/<date>/<code>/<name>
   Exam ids: m-<moduleId> for a 10-question module exam, or one of the certificate ids in CERTS.
   Everything is stored in this browser (localStorage). Certificates are self-assessed completion records, not accredited credentials,
   and the pages say so. The question bank is data/exam-bank.json, built by tools/build.py from every module quiz plus content/exams/extra.json. */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inl = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  const $ = s => document.querySelector(s);
  const D = () => window.DSH, ST = () => D().store;
  const ISSUER = 'Digital Study Hub';

  /* the certificate exams: scope, length, time and pass mark */
  const ALL = null;
  const CERTS = [
    { id: 'foundations', title: 'DevOps Foundations', level: 'Associate', n: 30, mins: 40, pass: 70, mods: ['intro', 'roadmap', 'computer-fundamentals', 'linux', 'networking', 'scripting', 'git', 'docker', 'containers-scratch', 'network-troubleshooting', 'windows-server'], blurb: 'Linux, networking, scripting, Git and Docker: the ground every other skill stands on.' },
    { id: 'delivery', title: 'CI/CD, Cloud and Kubernetes Practitioner', level: 'Practitioner', n: 40, mins: 55, pass: 70, mods: ['cicd', 'jenkins', 'gitlab', 'releases-gitops', 'aws', 'cloud-other', 'terraform', 'ansible', 'kubernetes', 'observability', 'sre', 'k8s-by-hand', 'iac-cluster', 'monitoring-deep', 'oncall-final'], blurb: 'Pipelines, releases, cloud, infrastructure as code, Kubernetes, monitoring and reliability.' },
    { id: 'devsecops', title: 'DevSecOps Practitioner', level: 'Practitioner', n: 40, mins: 55, pass: 75, mods: ['container-security', 'k8s-security', 'devsecops', 'security-foundations', 'threat-modeling', 'secure-code', 'secrets-mgmt', 'supply-chain', 'dast', 'policy-as-code', 'runtime-soc', 'incident-compliance', 'devsecops-capstone'], blurb: 'Security built into the pipeline: threat models, SAST and DAST, secrets, supply chain, policy as code, runtime and incident response.' },
    { id: 'ai-native', title: 'AI-Native Security', level: 'Specialist', n: 20, mins: 30, pass: 75, mods: ['ai-devops', 'llm-security', 'ai-native-devsecops'], blurb: 'Working with AI agents safely, and defending systems that contain language models.' },
    { id: 'design', title: 'Engineering Design: Systems and Specs', level: 'Specialist', n: 30, mins: 40, pass: 70, mods: ['enterprise', 'architecture', 'system-design', 'spec-driven-dev', 'backend-engineering'], blurb: 'Architecture, system design (estimates, caching, queues, limits) and spec-driven development.' },
    { id: 'ai-foundations', title: 'AI Engineering Foundations', level: 'Associate', n: 30, mins: 40, pass: 70, mods: ['ai-engineering-path', 'ai-math', 'ai-programming', 'python-for-ai', 'ai-data-engineering', 'machine-learning', 'deep-learning', 'nlp-essentials', 'large-language-models'], blurb: 'Maths, Python, data, machine learning, deep learning, NLP and large language models: the base of the AI Engineering Roadmap (stages 1 to 8).' },
    { id: 'ai-applied', title: 'Applied AI Engineering', level: 'Practitioner', n: 40, mins: 55, pass: 75, mods: ['generative-ai', 'rag-systems', 'ai-agents', 'ai-frameworks-vector-databases', 'ai-backend-apis', 'mlops-llmops', 'ai-infrastructure', 'ai-security', 'real-world-projects', 'agent-evaluation'], blurb: 'Generative AI, RAG, agents, frameworks and vector databases, AI backends, MLOps and LLMOps, infrastructure, AI security and real projects (stages 9 to 18).' },
    { id: 'engineer', title: 'AI-Native DevSecOps Engineer', level: 'Capstone', n: 60, mins: 80, pass: 80, mods: ALL, requires: ['foundations', 'delivery', 'devsecops', 'ai-native', 'design'], blurb: 'The whole course in one sitting. Unlocks after the five certificate exams above.' },
  ];
  const REAL = [
    ['Security+', 'DevSecOps Practitioner and Security Foundations overlap with its security concepts, tools and incident topics.'],
    ['AWS Cloud Practitioner / Solutions Architect Associate', 'The AWS and Architecture modules overlap, but those exams cover far more services.'],
    ['Kubernetes (CKA, CKAD, CKS)', 'Kubernetes and Kubernetes Security prepare the thinking; those exams are timed hands-on labs in a real cluster.'],
    ['HashiCorp Terraform Associate', 'The Terraform module overlaps with the core workflow, state and modules.'],
    ['GitHub Actions and GitLab certifications', 'CI/CD, GitLab and Releases cover the main ideas; follow each vendor\'s own study guide.'],
  ];

  /* ---------- small utilities ---------- */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function seedOf(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function sha256(str) {
    const pr = []; for (let n = 2; pr.length < 64; n++) if (pr.every(q => n % q)) pr.push(n);
    const fr = x => ((x - Math.floor(x)) * 4294967296) >>> 0;
    const K = pr.map(x => fr(Math.cbrt(x))), h = pr.slice(0, 8).map(x => fr(Math.sqrt(x)));
    const m = [...new TextEncoder().encode(str)], bits = m.length * 8; m.push(0x80); while (m.length % 64 !== 56) m.push(0);
    for (let i = 7; i >= 0; i--) m.push(i > 3 ? 0 : (bits >>> (i * 8)) & 255);
    const w = new Array(64), rot = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < m.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = ((m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3]) >>> 0;
      for (let i = 16; i < 64; i++) { const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0; }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0, t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      [a, b, c, d, e, f, g, hh].forEach((v, i) => h[i] = (h[i] + v) >>> 0);
    }
    return h.map(v => v.toString(16).padStart(8, '0')).join('');
  }
  const cleanName = n => String(n || '').replace(/[\/\\<>#?%&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const codeFor = (name, cert, score, date) => { const x = sha256(`DSH1|${name}|${cert}|${score}|${date}`).slice(0, 12).toUpperCase(); return `${x.slice(0, 4)}-${x.slice(4, 8)}-${x.slice(8)}`; };
  const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- data ---------- */
  let BANK = null;
  async function bank() { if (BANK) return BANK; const b = await (await fetch('data/exam-bank.json')).json(); BANK = Object.fromEntries(b.map(q => [q.i, q])); return BANK; }
  const results = () => ST().get('dsh-exams', {});
  const certs = () => ST().get('dsh-certs', {});
  function defs() {
    const mods = D().IDX(), list = [];
    CERTS.forEach(c => list.push({ ...c, kind: 'cert', mods: c.mods || mods.map(m => m.id) }));
    mods.forEach(m => list.push({ id: 'm-' + m.id, kind: 'module', title: m.title, n: 10, mins: 15, pass: 70, mods: [m.id] }));
    return list;
  }
  const defOf = id => defs().find(d => d.id === id);
  const titleOf = id => (D().IDX().find(m => m.id === id) || {}).title || id;
  function readiness(def) {
    const { seen } = D().state(); let d = 0, n = 0;
    D().IDX().filter(m => def.mods.includes(m.id)).forEach(m => m.pages.forEach(p => { n++; if (seen[m.id + '/' + p[0]]) d++; }));
    return n ? Math.round(d / n * 100) : 0;
  }

  /* pick questions: spread across the modules in scope, prefer ones not seen in the last attempt */
  function pick(def, bk, seed, avoid) {
    const r = rng(seed), by = {};
    Object.values(bk).forEach(q => { if (def.mods.includes(q.m)) (by[q.m] = by[q.m] || []).push(q); });
    const mods = shuffle(Object.keys(by), r);
    mods.forEach(m => { const f = shuffle(by[m], r); by[m] = [...f.filter(q => !avoid.has(q.i)), ...f.filter(q => avoid.has(q.i))]; });
    const out = []; let any = true;
    while (out.length < def.n && any) { any = false; for (const m of mods) { if (out.length >= def.n) break; const q = by[m].shift(); if (q) { out.push(q.i); any = true; } } }
    return shuffle(out, r);
  }
  /* option order is derived from the seed so a resumed attempt looks identical */
  function view(att, bk) {
    return att.qids.map(id => { const q = bk[id], perm = shuffle(q.o.map((_, i) => i), rng(att.seed ^ seedOf(id))); return { id, q, perm, right: perm.indexOf(q.a) }; });
  }

  /* ---------- hub ---------- */
  function hub() {
    const R = results(), C = certs(), main = D().main;
    document.title = 'Exams and certificates · Digital Study Hub';
    const card = c => {
      const r = R[c.id], got = C[c.id], rd = readiness(c), locked = c.requires && !c.requires.every(x => R[x]?.passed);
      const status = got ? `<span class="xs ok">Certificate issued</span>` : r?.passed ? `<span class="xs ok">Passed ${r.best}%, issue your certificate</span>` : r ? `<span class="xs">Best ${r.best}% · needs ${c.pass}%</span>` : `<span class="xs">Not taken yet</span>`;
      return `<div class="xcard"><div class="xl">${esc(c.level)}</div><h3>${esc(c.title)}</h3><p>${esc(c.blurb)}</p>
        <ul class="xf"><li>${c.n} questions</li><li>${c.mins} minutes</li><li>Pass at ${c.pass}%</li><li>${c.mods.length} modules</li></ul>
        <div class="rd" title="Pages you have opened in these modules"><div style="width:${rd}%"></div></div><small>${rd}% of the lessons read</small>
        <div class="xrow">${status}</div>
        <div class="btns">${locked ? `<span class="xs">Locked: pass the ${c.requires.filter(x => !R[x]?.passed).length} other certificate exam(s) first</span>` : `<a class="btn" href="#exam/${c.id}">${r ? 'Take it again' : 'Start exam'} ❯</a>`}${got ? `<a class="btn ghost" href="#certs">View certificate</a>` : ''}</div></div>`;
    };
    const rows = D().IDX().map(m => { const r = R['m-' + m.id]; return `<tr><td><a href="#${m.id}">${esc(m.title)}</a></td><td>${r ? (r.passed ? '✔ ' : '') + r.best + '%' : '–'}</td><td>${r ? r.attempts.length : 0}</td><td><a href="#exam/m-${m.id}">${r ? 'Retake' : 'Start'}</a></td></tr>`; }).join('');
    main.innerHTML = `<article class="col" style="max-width:980px"><div class="crumb">Test yourself</div><h1>Exams and certificates</h1>
      <p class="lead">Check what you actually know. Take a short exam on any module, or a longer certificate exam for a whole track. Pass and you can download a certificate. Wrong answers come back with the reason, and the results page tells you which modules to revisit.</p>
      <div class="xnote"><b>Be clear about what these are.</b> Certificates here are self-assessed completion records from this site. They show you studied and passed its exams. They are not accredited, and nobody checks who sat the exam, so they do not replace industry certifications such as Security+ or the Kubernetes exams. Put them next to real projects, not instead of them.</div>
      <div class="sec-h"><h2>Certificate exams</h2><small>${CERTS.length} certificates</small></div>
      <div class="xgrid">${defs().filter(d => d.kind === 'cert').map(card).join('')}</div>
      <div class="sec-h"><h2>Module exams</h2><small>10 questions · 15 minutes · pass at 70%</small></div>
      <div class="tw"><table><thead><tr><th>Module</th><th>Best</th><th>Attempts</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="sec-h"><h2>How it works</h2></div>
      <ul class="xhow"><li><b>Exam mode</b> hides the answers until you submit, runs a countdown, and lets you flag questions and move around. If you close the tab you can resume until the time is up.</li>
      <li><b>Practice mode</b> shows the explanation straight after each answer and has no timer. It never counts toward a certificate.</li>
      <li>Questions are drawn from a bank of more than 500: every module quiz plus scenario questions on topics interviewers ask about (release strategies, immutable infrastructure, probes, circuit breakers and more). Each attempt draws a fresh set and avoids repeating your last one.</li></ul>
      <div class="sec-h"><h2>Real certifications this course helps with</h2></div>
      <div class="tw"><table><thead><tr><th>Certification</th><th>How the course relates</th></tr></thead><tbody>${REAL.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint">This is topic overlap, not a promise you are exam-ready. Always read the current exam objectives from the vendor.</p>
      <p><a class="btn" href="#certs">My certificates ❯</a></p></article>`;
  }

  /* ---------- exam: start, run, results ---------- */
  let tick = null, keyH = null;
  async function run(id) {
    clearInterval(tick);
    const def = defOf(id); if (!def) return hub();
    const main = D().main; main.innerHTML = '<div class="col"><p>Loading the exam…</p></div>';
    let bk; try { bk = await bank(); } catch (e) { window.Feedback && Feedback.log('load-fail', 'exam bank: ' + e.message); main.innerHTML = '<div class="col"><p>Could not load the question bank.</p></div>'; return; }
    document.title = def.title + ' exam · Digital Study Hub';
    const live = ST().get('dsh-exam-live', null);
    if (live && live.id === id && live.mode === 'exam') {
      if (Date.now() > live.deadline) return finish(def, live, bk, true);
      return render(def, live, bk, true);
    }
    start(def, bk);
  }
  function start(def, bk) {
    const R = results()[def.id], r = R ? R.attempts[R.attempts.length - 1] : null, pool = Object.values(bk).filter(q => def.mods.includes(q.m)).length;
    D().main.innerHTML = `<article class="col"><div class="crumb"><a href="#exams">Exams</a> › ${esc(def.kind === 'cert' ? def.level : 'Module exam')}</div><h1>${esc(def.title)}${def.kind === 'module' ? ' exam' : ''}</h1>
      <p class="lead">${esc(def.blurb || 'Ten questions on this module, drawn from its quiz and scenario questions.')}</p>
      <ul class="xf big"><li><b>${def.n}</b> questions</li><li><b>${def.mins}</b> minutes</li><li>Pass at <b>${def.pass}%</b></li><li>${pool} in the question pool</li></ul>
      <div class="xnote">${def.kind === 'cert' ? `Passing lets you issue a certificate. ` : ''}In exam mode you see no answers until you submit. Your attempt is saved in this browser, and the clock keeps running if you leave.${r ? ` Last attempt: ${r.pct}% on ${esc(r.t)}.` : ''}</div>
      <div class="btns"><button class="btn" id="go">Start exam ❯</button><button class="btn ghost" id="pr">Practice mode (no timer, instant feedback)</button><a class="btn ghost" href="#exams">Back</a></div></article>`;
    const begin = mode => {
      const prev = results()[def.id], avoid = new Set(ST().get('dsh-exam-last-' + def.id, []));
      const seed = (Date.now() ^ seedOf(def.id)) >>> 0, qids = pick(def, bk, seed, avoid);
      const att = { id: def.id, mode, seed, qids, ans: {}, flag: {}, cur: 0, start: Date.now(), deadline: Date.now() + def.mins * 60000 };
      ST().set('dsh-exam-last-' + def.id, qids);
      if (mode === 'exam') ST().set('dsh-exam-live', att);
      render(def, att, bk, false);
    };
    $('#go').onclick = () => begin('exam'); $('#pr').onclick = () => begin('practice');
  }
  function render(def, att, bk, resumed) {
    const V = view(att, bk), practice = att.mode === 'practice', main = D().main;
    const save = () => { if (!practice) ST().set('dsh-exam-live', att); };
    main.innerHTML = `<article class="col xrun"><div class="xbar"><div><b>${esc(def.title)}</b><small> · ${practice ? 'Practice mode' : 'Exam mode'}${resumed ? ' · resumed' : ''}</small></div>
      ${practice ? '' : '<div class="xtime" id="xt" role="timer" aria-label="Time left">--:--</div>'}<div class="xans" id="xa"></div><button class="btn dark" id="sub">Submit</button></div>
      <div id="qc"></div><div class="xnav"><button class="btn ghost" id="pv">❮ Previous</button><button class="btn ghost" id="fl" aria-pressed="false">⚑ Flag</button><button class="btn ghost" id="nx">Next ❯</button></div>
      <div class="xgridq" id="gq" role="group" aria-label="Question navigator"></div><p class="hint">Keys: 1–4 pick an answer · ← → move · F flags a question.</p></article>`;
    const answered = () => Object.keys(att.ans).length;
    function draw() {
      const v = V[att.cur], a = att.ans[v.id], done = practice && a !== undefined;
      $('#qc').innerHTML = `<div class="qq"><small class="xq">Question ${att.cur + 1} of ${V.length}</small><h3 id="qh">${inl(v.q.q)}</h3><div role="radiogroup" aria-labelledby="qh">${v.perm.map((oi, k) => {
        const cls = done ? (k === v.right ? 'right' : a === k ? 'wrong' : '') : (a === k ? 'sel' : '');
        return `<button class="op ${cls}" role="radio" aria-checked="${a === k}" data-k="${k}"><b>${'ABCD'[k] || k + 1}</b> ${inl(v.q.o[oi])}</button>`;
      }).join('')}</div>${done ? `<p class="why"><b>${a === v.right ? 'Correct.' : 'Not quite.'}</b> ${inl(v.q.e)}</p>` : ''}</div>`;
      $('#qc').querySelectorAll('.op').forEach(b => b.onclick = () => { if (done) return; att.ans[v.id] = +b.dataset.k; save(); draw(); });
      $('#fl').setAttribute('aria-pressed', !!att.flag[v.id]); $('#fl').textContent = att.flag[v.id] ? '⚑ Flagged' : '⚑ Flag';
      $('#pv').disabled = att.cur === 0; $('#nx').disabled = att.cur === V.length - 1;
      $('#xa').textContent = `${answered()} / ${V.length} answered`;
      $('#gq').innerHTML = V.map((x, i) => `<button class="${i === att.cur ? 'cur' : ''} ${att.ans[x.id] !== undefined ? 'got' : ''} ${att.flag[x.id] ? 'flag' : ''}" data-i="${i}" aria-label="Question ${i + 1}${att.ans[x.id] !== undefined ? ', answered' : ''}${att.flag[x.id] ? ', flagged' : ''}">${i + 1}</button>`).join('');
      $('#gq').querySelectorAll('button').forEach(b => b.onclick = () => go(+b.dataset.i));
    }
    const go = i => { att.cur = Math.max(0, Math.min(V.length - 1, i)); save(); draw(); };
    $('#pv').onclick = () => go(att.cur - 1); $('#nx').onclick = () => go(att.cur + 1);
    $('#fl').onclick = () => { const id = V[att.cur].id; att.flag[id] = !att.flag[id]; save(); draw(); };
    $('#sub').onclick = () => {
      const left = V.length - answered();
      if (left && !confirm(`${left} question(s) are unanswered and will count as wrong. Submit anyway?`)) return;
      if (!left && !practice && !confirm('Submit your exam now?')) return;
      finish(def, att, bk, false);
    };
    const key = e => {
      if (!document.body.contains($('#qc')) || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { removeEventListener('keydown', key); return; }
      if (e.key === 'ArrowRight') go(att.cur + 1); else if (e.key === 'ArrowLeft') go(att.cur - 1);
      else if (/^[1-4]$/.test(e.key)) $('#qc').querySelectorAll('.op')[+e.key - 1]?.click(); else if (e.key.toLowerCase() === 'f') $('#fl').click();
    };
    if (keyH) removeEventListener('keydown', keyH); keyH = key; addEventListener('keydown', key);
    if (!practice) {
      const t = () => { const left = (att.deadline - Date.now()) / 1000, el = $('#xt'); if (!el) { clearInterval(tick); return; } el.textContent = fmtTime(left); el.classList.toggle('low', left < 300); if (left <= 0) { clearInterval(tick); finish(def, att, bk, true); } };
      clearInterval(tick); tick = setInterval(t, 1000); t();
    }
    draw();
  }
  function finish(def, att, bk, timedOut) {
    clearInterval(tick);
    const V = view(att, bk), per = {}; let right = 0;
    V.forEach(v => { const ok = att.ans[v.id] === v.right; if (ok) right++; const p = per[v.q.m] = per[v.q.m] || { r: 0, n: 0 }; p.n++; if (ok) p.r++; });
    const pct = Math.round(right / V.length * 100), pass = pct >= def.pass, secs = (Math.min(Date.now(), att.deadline) - att.start) / 1000;
    if (att.mode === 'exam') {
      ST().set('dsh-exam-live', null);
      const R = results(), e = R[def.id] || { best: 0, passed: false, attempts: [] };
      e.attempts.push({ t: today(), pct, right, n: V.length, pass, secs: Math.round(secs) }); e.attempts = e.attempts.slice(-20);
      e.best = Math.max(e.best, pct); e.passed = e.passed || pass; R[def.id] = e; ST().set('dsh-exams', R);
    }
    results_view(def, att, V, per, { right, pct, pass, secs, timedOut });
  }
  function results_view(def, att, V, per, r) {
    const practice = att.mode === 'practice', weak = Object.entries(per).filter(([m, p]) => p.r / p.n < .7).sort((a, b) => a[1].r / a[1].n - b[1].r / b[1].n);
    const issued = certs()[def.id], canIssue = def.kind === 'cert' && r.pass && !practice && !issued;
    const review = V.map((v, i) => ({ v, i, ok: att.ans[v.id] === v.right })).sort((a, b) => a.ok - b.ok);
    D().main.innerHTML = `<article class="col"><div class="crumb"><a href="#exams">Exams</a> › ${esc(def.title)}</div>
      <div class="xres ${r.pass ? 'pass' : 'fail'}"><div class="big">${r.pct}%</div><div><h1>${practice ? 'Practice finished' : r.pass ? 'You passed' : 'Not passed yet'}</h1>
      <p>${r.right} of ${V.length} correct · pass mark ${def.pass}% · ${fmtTime(r.secs)} used${r.timedOut ? ' · time ran out' : ''}${practice ? ' · practice attempts are not recorded' : ''}</p></div></div>
      ${canIssue ? `<div class="xnote ok"><b>Issue your certificate.</b> Enter your name exactly as you want it printed. It is stored only in this browser.<div class="xform"><input id="nm" type="text" maxlength="60" placeholder="Your full name" aria-label="Name for the certificate" value="${esc(ST().get('dsh-name', ''))}"><button class="btn" id="iss">Issue certificate</button></div></div>` : ''}
      ${issued ? `<div class="xnote ok">Certificate already issued. <a href="#certs">Open it ❯</a></div>` : ''}
      <h2>By module</h2><div class="xmods">${Object.entries(per).sort((a, b) => a[1].r / a[1].n - b[1].r / b[1].n).map(([m, p]) => `<div><a href="#${m}">${esc(titleOf(m))}</a><span>${p.r}/${p.n}</span><div class="rd"><div style="width:${p.r / p.n * 100}%"></div></div></div>`).join('')}</div>
      ${weak.length ? `<h2>Revise these first</h2><ul>${weak.map(([m, p]) => `<li><a href="#${m}">${esc(titleOf(m))}</a> (${p.r}/${p.n}) · <a href="#${m}/quiz">module quiz</a> · <a href="#${m}/interview">interview prep</a></li>`).join('')}</ul>` : '<p>No weak modules in this attempt. Nicely done.</p>'}
      <div class="btns"><a class="btn" href="#exam/${def.id}" id="again">Try again ❯</a><a class="btn ghost" href="#exams">All exams</a></div>
      <h2>Review every question</h2>${review.map(({ v, i, ok }) => `<details class="xrev ${ok ? 'ok' : 'bad'}" ${ok ? '' : 'open'}><summary>${ok ? '✔' : '✘'} ${i + 1}. ${inl(v.q.q)}</summary>
        <p>Your answer: ${att.ans[v.id] === undefined ? '<i>none</i>' : inl(v.q.o[v.perm[att.ans[v.id]]])}</p><p>Correct answer: <b>${inl(v.q.o[v.q.a])}</b></p><p>${inl(v.q.e)}</p></details>`).join('')}</article>`;
    if (canIssue) $('#iss').onclick = () => { const nm = cleanName($('#nm').value); if (nm.length < 2) { $('#nm').focus(); return; } issue(def.id, nm); location.hash = '#certs'; };
    $('#again').onclick = e => { if (location.hash === '#exam/' + def.id) { e.preventDefault(); run(def.id); } };
  }

  /* ---------- certificates ---------- */
  function issue(id, name) {
    const R = results()[id], def = defOf(id); if (!R || !R.passed) return null;
    const best = R.attempts.filter(a => a.pass).reduce((m, a) => Math.max(m, a.pct), 0) || R.best;
    const date = today(), C = certs(); C[id] = { name, score: best, date, code: codeFor(name, id, best, date) };
    ST().set('dsh-certs', C); ST().set('dsh-name', name); return C[id];
  }
  const verifyUrl = (id, c) => `${D().SITE}#verify/${id}/${c.score}/${c.date}/${c.code}/${encodeURIComponent(c.name)}`;
  function certSVG(def, c) {
    const nm = esc(c.name), fs = c.name.length > 34 ? 40 : c.name.length > 24 ? 52 : 64, t = esc(def.title);
    const words = def.title.split(' '), lines = []; let cur = '';
    words.forEach(w => { if ((cur + ' ' + w).trim().length > 34) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); lines.push(cur);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 850" width="1200" height="850" role="img" aria-label="Certificate of completion for ${nm}: ${t}">
<rect width="1200" height="850" fill="#fbfdfd"/><rect x="28" y="28" width="1144" height="794" fill="none" stroke="#1e86e8" stroke-width="6"/><rect x="46" y="46" width="1108" height="758" fill="none" stroke="#1e86e8" stroke-width="1.5"/>
<circle cx="600" cy="130" r="40" fill="#1e86e8"/><text x="600" y="146" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="46" font-weight="bold" fill="#fff">∞</text>
<text x="600" y="215" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="30" letter-spacing="8" fill="#0a1015">CERTIFICATE OF COMPLETION</text>
<text x="600" y="275" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="20" fill="#49555e">This records that</text>
<text x="600" y="365" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="${fs}" font-style="italic" fill="#0f5fb5">${nm}</text>
<line x1="250" y1="390" x2="950" y2="390" stroke="#0a1015" stroke-width="1.5"/>
<text x="600" y="440" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="20" fill="#49555e">passed the ${ISSUER} exam for</text>
${lines.map((l, i) => `<text x="600" y="${500 + i * 46}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="40" font-weight="bold" fill="#0a1015">${esc(l)}</text>`).join('')}
<text x="600" y="${520 + lines.length * 46}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="22" fill="#0a1015">${esc(def.level)} level · score ${c.score}% · ${esc(c.date)}</text>
<text x="600" y="700" text-anchor="middle" font-family="'Courier New',monospace" font-size="20" fill="#0a1015">Certificate ID ${esc(c.code)}</text>
<text x="600" y="735" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="15" fill="#49555e">Check it at thesavvybyjude.github.io/devops-study-hub (Exams, Verify)</text>
<text x="600" y="772" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="14" fill="#49555e">Self-assessed completion certificate issued by ${ISSUER}. Not an accredited or industry certification.</text></svg>`;
  }
  function certsPage() {
    const C = certs(), R = results(); document.title = 'My certificates · Digital Study Hub';
    const items = CERTS.map(c => {
      const def = defOf(c.id), got = C[c.id], r = R[c.id];
      if (got) return `<div class="ccard" data-id="${c.id}"><div class="cprev">${certSVG(def, got)}</div><div class="btns"><button class="btn" data-a="png">Download PNG</button><button class="btn ghost" data-a="print">Print or save as PDF</button><a class="btn ghost" target="_blank" rel="noopener" href="${linkedin(def, got, c.id)}">Add to LinkedIn</a><button class="btn ghost" data-a="link">Copy verify link</button><button class="btn ghost" data-a="post">Copy post text</button></div><p class="hint">Wrong name? <button class="lnk" data-a="rename">Re-issue with a different name</button> (this changes the certificate ID).</p></div>`;
      if (r?.passed) return `<div class="ccard"><h3>${esc(c.title)}</h3><p>You passed with ${r.best}%. Issue the certificate:</p><div class="xform"><input type="text" maxlength="60" placeholder="Your full name" aria-label="Name for ${esc(c.title)}" value="${esc(ST().get('dsh-name', ''))}"><button class="btn" data-a="issue" data-id="${c.id}">Issue certificate</button></div></div>`;
      return `<div class="ccard locked"><h3>${esc(c.title)}</h3><p>${r ? `Best so far ${r.best}%, needs ${c.pass}%.` : 'Not taken yet.'} <a href="#exam/${c.id}">Go to the exam ❯</a></p></div>`;
    }).join('');
    D().main.innerHTML = `<article class="col" style="max-width:980px"><div class="crumb"><a href="#exams">Exams</a> › Certificates</div><h1>My certificates</h1>
      <p class="lead">${Object.keys(C).length} of ${CERTS.length} earned. Your results live in this browser, so export them if you clear your data or change device.</p>
      <div class="xnote">These are self-assessed completion certificates. The ID proves the name, score and date were not edited after issue, but anyone could sit the exam, so treat it as a record of your own study. Link real projects next to it.</div>
      <div class="btns"><button class="btn ghost" id="exp">Export my results (JSON)</button><label class="btn ghost" for="imp" style="cursor:pointer">Import results</label><input type="file" id="imp" accept="application/json" hidden></div>
      ${items}</article>`;
    const host = D().main;
    host.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
      const a = b.dataset.a, card = b.closest('.ccard'), id = card?.dataset.id || b.dataset.id, def = id && defOf(id), c = certs()[id];
      if (a === 'issue') { const nm = cleanName(card.querySelector('input').value); if (nm.length < 2) { card.querySelector('input').focus(); return; } issue(id, nm); certsPage(); }
      else if (a === 'png') png(def, c); else if (a === 'print') printCert(def, c);
      else if (a === 'link') copy(verifyUrl(id, c), b); else if (a === 'post') copy(postText(def, c, id), b);
      else if (a === 'rename') { const nm = cleanName(prompt('Name to print on the certificate', c.name) || ''); if (nm.length > 1) { const C2 = certs(); C2[id] = { ...c, name: nm, code: codeFor(nm, id, c.score, c.date) }; ST().set('dsh-certs', C2); ST().set('dsh-name', nm); certsPage(); } }
    });
    $('#exp').onclick = () => { const blob = new Blob([JSON.stringify({ v: 1, exams: results(), certs: certs() }, null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'digital-study-hub-results.json'; a.click(); };
    $('#imp').onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); if (j.v !== 1 || typeof j.exams !== 'object' || typeof j.certs !== 'object') throw 0; const bad = Object.entries(j.certs).some(([id, c]) => !CERTS.find(x => x.id === id) || c.code !== codeFor(c.name, id, c.score, c.date)); if (bad) { alert('That file has a certificate whose ID does not match its details, so it was not imported.'); return; } ST().set('dsh-exams', { ...results(), ...j.exams }); ST().set('dsh-certs', { ...certs(), ...j.certs }); certsPage(); } catch (x) { alert('Could not read that file.'); } };
  }
  function linkedin(def, c, id) {
    const [y, m] = c.date.split('-');
    return 'https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=' + encodeURIComponent(def.title) + '&organizationName=' + encodeURIComponent(ISSUER) + '&issueYear=' + +y + '&issueMonth=' + +m + '&certUrl=' + encodeURIComponent(verifyUrl(id, c)) + '&certId=' + encodeURIComponent(c.code);
  }
  function postText(def, c, id) {
    return `I passed the "${def.title}" exam on Digital Study Hub with ${c.score}%.\n\nIt is a self-assessed check, not an accredited certification, so here is what I actually learned instead of the badge:\n- (write 2 or 3 specific things you can now do or explain)\n\nThe free course: ${D().SITE}\nCertificate ID ${c.code}: ${verifyUrl(id, c)}`;
  }
  function copy(text, btn) { const old = btn.textContent; (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { btn.textContent = 'Copied'; setTimeout(() => btn.textContent = old, 1500); }, () => prompt('Copy this:', text)); }
  function png(def, c) {
    const url = URL.createObjectURL(new Blob([certSVG(def, c)], { type: 'image/svg+xml;charset=utf-8' })), img = new Image();
    img.onload = () => { const cv = document.createElement('canvas'); cv.width = 2400; cv.height = 1700; cv.getContext('2d').drawImage(img, 0, 0, 2400, 1700); cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `certificate-${def.id}.png`; a.click(); URL.revokeObjectURL(url); }, 'image/png'); };
    img.onerror = () => alert('Could not draw the certificate. Use Print or save as PDF instead.'); img.src = url;
  }
  function printCert(def, c) {
    const d = document.createElement('div'); d.id = 'certprint'; d.innerHTML = certSVG(def, c); document.body.appendChild(d); document.body.classList.add('printing-cert');
    const done = () => { document.body.classList.remove('printing-cert'); d.remove(); removeEventListener('afterprint', done); }; addEventListener('afterprint', done); setTimeout(() => print(), 50);
  }

  /* ---------- verify ---------- */
  function verify(p) {
    const [cert = '', score = '', date = '', code = '', name = ''] = p; document.title = 'Verify a certificate · Digital Study Hub';
    D().main.innerHTML = `<article class="col"><div class="crumb"><a href="#exams">Exams</a> › Verify</div><h1>Check a certificate</h1>
      <p class="lead">Enter the details printed on a certificate. This recomputes the ID from the name, certificate, score and date, and tells you whether they still match.</p>
      <form class="xv" id="vf"><label>Name<input id="vn" value="${esc(name)}" maxlength="60"></label><label>Certificate<select id="vc">${CERTS.map(c => `<option value="${c.id}" ${c.id === cert ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select></label>
      <label>Score (%)<input id="vs" type="number" min="0" max="100" value="${esc(score)}"></label><label>Date (YYYY-MM-DD)<input id="vd" value="${esc(date)}" placeholder="2026-12-11"></label><label>Certificate ID<input id="vi" value="${esc(code)}" placeholder="XXXX-XXXX-XXXX"></label><button class="btn" type="submit">Check</button></form>
      <div id="vr" aria-live="polite"></div>
      <div class="xnote"><b>What this does and does not prove.</b> A match means nobody changed the name, score or date after the ID was made. It does not prove who sat the exam, and because the check runs in your browser, someone who reads the code could make matching IDs. Treat it as a tamper check on honest records, not as an accreditation.</div></article>`;
    const check = () => {
      const n = cleanName($('#vn').value), id = $('#vc').value, s = $('#vs').value.trim(), d = $('#vd').value.trim(), c = $('#vi').value.trim().toUpperCase(), def = CERTS.find(x => x.id === id);
      const ok = n && s !== '' && /^\d{4}-\d{2}-\d{2}$/.test(d) && codeFor(n, id, +s, d) === c, box = $('#vr');
      box.innerHTML = ok ? `<div class="xnote ok"><b>Consistent.</b> ${esc(n)} · ${esc(def.title)} · ${+s}% · ${esc(d)}. The ID matches these details.</div>` : `<div class="xnote bad"><b>Does not match.</b> Check each field for typos. If everything is exactly as printed and it still fails, the certificate was altered or the ID was copied wrongly.</div>`;
    };
    $('#vf').onsubmit = e => { e.preventDefault(); check(); }; if (code) check();
  }


  /* ---------- placement check: 8 quick questions, no timer, no certificate ---------- */
  async function placement(id) {
    const main = D().main, m = D().IDX().find(x => x.id === id);
    if (!m) return hub();
    document.title = 'Placement check · ' + m.title + ' · Digital Study Hub';
    main.innerHTML = '<div class="col"><p>Loading…</p></div>';
    let bk; try { bk = await bank(); } catch (e) { main.innerHTML = '<div class="col"><p>Could not load the question bank.</p></div>'; return; }
    const r = rng((Date.now() ^ seedOf('place' + id)) >>> 0);
    const qs = shuffle(Object.values(bk).filter(q => q.m === id), r).slice(0, 8);
    const att = { seed: (Date.now() & 0xffff) >>> 0 }, V = qs.map(q => { const perm = shuffle(q.o.map((_, i) => i), rng(att.seed ^ seedOf(q.i))); return { q, perm, right: perm.indexOf(q.a) }; });
    const crumb = `<div class="crumb"><a href="#${m.id}">${esc(m.title)}</a> › Placement check</div>`;
    main.innerHTML = `<article class="col">${crumb}<h1>Where should you start in "${esc(m.title)}"?</h1>
      <p class="lead">Eight questions, no timer, nothing is saved or scored for a certificate. Pick the best answer for each, and you get a suggested starting point: Beginner, Intermediate or Experienced.</p>
      <form id="pf">${V.map((v, i) => `<fieldset class="qq"><legend><small class="xq">Question ${i + 1} of ${V.length}</small> ${inl(v.q.q)}</legend>${v.perm.map((oi, k) => `<label class="op"><input type="radio" name="q${i}" value="${k}"> <b>${'ABCD'[k] || k + 1}</b> ${inl(v.q.o[oi])}</label>`).join('')}</fieldset>`).join('')}
      <div class="btns"><button class="btn" type="submit">See my starting point ❯</button><a class="btn ghost" href="#${m.id}">Skip, start from page one</a></div></form><div id="pres" aria-live="polite"></div></article>`;
    $('#pf').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData($('#pf')); let ok = 0; const miss = [];
      V.forEach((v, i) => { const a = fd.get('q' + i); if (a !== null && +a === v.right) ok++; else miss.push(v); });
      const lvl = ok >= 7 ? ['Experienced', 'You know most of this. Skim the pages, do the labs, then take the module exam.', '#exam/m-' + m.id, 'Take the module exam']
        : ok >= 4 ? ['Intermediate', 'You have the basics. Start with the pages for the topics you missed below, then do the labs.', '#' + m.id, 'Open the module']
        : ['Beginner', 'Start at page one and go in order. Do each exercise before you move on.', '#' + (m.pages[0] ? m.id + '/' + m.pages[0][0] : m.id), 'Start at page one'];
      $('#pres').innerHTML = `<div class="xres"><h2>${ok} of ${V.length} · ${lvl[0]}</h2><p>${lvl[1]}</p>${miss.length ? `<h3>What you missed</h3>${miss.map(v => `<div class="qq"><b>${inl(v.q.q)}</b><p class="why">${inl(v.q.e)}</p></div>`).join('')}` : ''}
        <div class="btns"><a class="btn" href="${lvl[2]}">${lvl[3]} ❯</a><button class="btn ghost" id="pagain">Try different questions</button></div></div>`;
      $('#pagain').onclick = () => placement(id); $('#pres').scrollIntoView({ behavior: 'smooth' });
    };
  }

  window.Exam = { hub, run, placement, certs: certsPage, verify, _sha256: sha256, _code: codeFor, CERTS };
})();
