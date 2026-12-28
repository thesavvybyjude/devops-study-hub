/* Learning paths for the Study Hub.
   Routes: #paths (all paths)  #path/<id> (one path)
   Data: data/paths.json, built from content/paths.json (every module and certificate is validated at build time).
   Everything here reads progress from the same browser storage the rest of the hub uses. */
(function () {
  const D = () => window.DSH, ST = () => D().store;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hrs = t => { const n = (String(t).match(/\d+(\.\d+)?/g) || ['4']).map(Number); return Math.max(...n); };
  const SIMS = { linux: 'Linux terminal', docker: 'Docker', k8s: 'Kubernetes', network: 'Network', git: 'Git' };
  let DATA = null;
  const ready = fetch('data/paths.json').then(r => r.json()).then(d => { DATA = d; }).catch(() => { DATA = null; });

  const PIC = { devops: 'branch', 'network-engineer': 'net', devsecops: 'shield', 'ai-engineering': 'robot', 'system-design': 'box', 'spec-driven': 'doc', 'ai-native-security': 'lock', 'containers-kubernetes': 'k8s', 'cloud-iac': 'cloud', 'sre-operations': 'chart', career: 'user', 'backend-engineer': 'server', ultimate: 'image' };
  const pic = (p, big) => { const M = window.MotionDiagram, n = PIC[p.id]; return M && M.icons[n] ? `<div class="pic${big ? ' big' : ''} f-${M.family(n)}" aria-hidden="true"><svg viewBox="0 0 24 24">${M.icons[n]}</svg></div>` : `<div class="pic${big ? ' big' : ''}" aria-hidden="true">${esc(p.icon)}</div>`; };
  const all = () => DATA ? [...DATA.paths, DATA.ultimate] : [];
  const byId = id => all().find(p => p.id === id);
  const modsOf = p => p.stages.flatMap(s => s.m);
  const idx = () => D().IDX();
  const mod = id => idx().find(m => m.id === id);
  const exams = () => ST().get('dsh-exams', {}), certs = () => ST().get('dsh-certs', {});
  const certDef = id => ((window.Exam && Exam.CERTS) || []).find(c => c.id === id) || { id, title: id, level: '' };

  function modDone(m) { const { seen } = D().state(); const n = m.pages.length, d = m.pages.filter(p => seen[m.id + '/' + p[0]]).length; return [d, n]; }
  function stats(p) {
    const ms = modsOf(p).map(mod).filter(Boolean);
    let d = 0, n = 0, passed = 0;
    ms.forEach(m => { const [a, b] = modDone(m); d += a; n += b; if (exams()['m-' + m.id]?.passed) passed++; });
    return {
      ms, pages: n, seen: d, pct: n ? Math.round(d / n * 100) : 0, passed,
      hours: ms.reduce((s, m) => s + hrs(m.time), 0), labs: ms.reduce((s, m) => s + m.labs, 0),
      ex: ms.reduce((s, m) => s + m.exercises, 0), motions: ms.reduce((s, m) => s + m.motions, 0)
    };
  }
  function nextModule(p) { return modsOf(p).map(mod).find(m => m && modDone(m)[0] < modDone(m)[1]) || null; }
  const chosen = () => byId(ST().get('dsh-path', ''));

  function card(p, big) {
    const s = stats(p), c = p.certs.length, started = s.seen > 0;
    return `<div class="pcard ${p.kind}${big ? ' big' : ''}">${pic(p)}
      <div><h3><a href="#path/${p.id}">${esc(p.title)}</a></h3><p class="ptag">${esc(p.tag)}</p>
      ${big ? `<p>${esc(p.outcome)}</p>` : ''}
      <div class="pmeta"><span>${s.ms.length} modules</span><span>about ${s.hours} h</span><span>${s.labs} labs</span>${c ? `<span>${c} certificate${c > 1 ? 's' : ''}</span>` : '<span>module exams</span>'}</div>
      ${started ? `<div class="bar2 wide"><div style="width:${s.pct}%"></div></div><small>${s.pct}% of the pages done</small>` : ''}
      <a class="btn${big ? '' : ' ghost'}" href="#path/${p.id}">${started ? 'Continue this path' : 'See this path'} ❯</a></div></div>`;
  }

  /* the block that sits on the home page, under the hero */
  function html() {
    if (!DATA) return '';
    const mine = chosen(), main3 = DATA.paths.filter(p => p.kind === 'main'), tracks = DATA.paths.filter(p => p.kind === 'track');
    let h = '';
    if (mine) {
      const s = stats(mine), nx = nextModule(mine);
      h += `<div class="pnow"><div><small>Your path</small><h2>${esc(mine.title)}</h2><div class="bar2 wide"><div style="width:${s.pct}%"></div></div><small>${s.pct}% of the pages done · ${s.passed} of ${s.ms.length} module exams passed</small></div>
        <div class="btns">${nx ? `<a class="btn" href="#${nx.id}">Continue: ${esc(nx.title)} ❯</a>` : ''}<a class="btn ghost" href="#path/${mine.id}">Open the path</a></div></div>`;
    }
    h += `<div class="sec-h" id="pick"><h2>Choose your path</h2><small>Each one has modules, labs, tasks, sandboxes, exams and certificates</small></div>
      <div class="pgrid3">${main3.map(p => card(p, true)).join('')}</div>
      <div class="pult">${pic(DATA.ultimate)}<div><small class="pk">The one with everything</small><h3><a href="#path/ultimate">${esc(DATA.ultimate.title)}</a></h3>
        <p>${esc(DATA.ultimate.who)} All ${modsOf(DATA.ultimate).length} modules in ${DATA.ultimate.stages.length} phases, ${DATA.ultimate.certs.length} certificates, and the capstone exam at the end.</p>
        <a class="btn" href="#path/ultimate">Take the ultimate path ❯</a></div></div>
      <div class="sec-h"><h2>Individual tracks</h2><small>Take just one subject, with its own exam where there is one</small></div>
      <div class="pgrid2">${tracks.map(p => card(p, false)).join('')}</div>
      <div class="sec-h"><h2>Not sure? Start from what you want</h2></div>
      <div class="pwant">${[
        ['I want a DevOps or cloud job', 'devops'], ['I want to secure pipelines and clusters', 'devsecops'], ['I want to build AI apps and agents', 'ai-engineering'],
        ['I have a system design interview', 'system-design'], ['I use AI coding agents and want control', 'spec-driven'], ['I want to run Kubernetes properly', 'containers-kubernetes'],
        ['I want to manage infrastructure with code', 'cloud-iac'], ['I want everything', 'ultimate']].map(([t, id]) => `<a href="#path/${id}"><b>${esc(t)}</b><span>${esc(byId(id).title)} ❯</span></a>`).join('')}</div>`;
    return h;
  }

  function sideHtml(cur) {
    if (!DATA) return '';
    return `<h5>Learning paths</h5>` + all().map(p => `<a href="#path/${p.id}" class="${cur === 'path/' + p.id ? 'on' : ''}"><i class="d"></i><span>${esc(p.title)}</span></a>`).join('');
  }
  function chipsFor(id) {
    if (!DATA) return '';
    const ps = all().filter(p => modsOf(p).includes(id) && p.id !== 'ultimate');
    const u = byId('ultimate');
    return `<div class="chips"><span class="chip">On paths:</span>${ps.map(p => `<a class="chip em" href="#path/${p.id}">${esc(p.title)}</a>`).join('')}<a class="chip" href="#path/${u.id}">${esc(u.title)}</a></div>`;
  }

  function indexPage() {
    const main = D().main; document.title = 'Learning paths · Digital Study Hub';
    main.innerHTML = `<article class="col" style="max-width:1040px"><div class="crumb">Learning paths</div><h1>Learning paths</h1>
      <p class="lead">Pick one path and follow it in order. Every path has modules, labs, tasks, sandbox simulators, exams and certificates, and the same progress tracker.</p>${html()}</article>`;
  }

  function certRow(id) {
    const c = certDef(id), R = exams()[id], C = certs()[id];
    const st = C ? '<span class="xs ok">Certificate issued</span>' : R?.passed ? `<span class="xs ok">Passed ${R.best}%: issue your certificate</span>` : R ? `<span class="xs">Best ${R.best}%</span>` : '<span class="xs">Not taken</span>';
    return `<li><a href="#exam/${id}"><b>${esc(c.title)}</b></a> <small>${esc(c.level || '')}${c.n ? ` · ${c.n} questions · ${c.mins} min · pass ${c.pass}%` : ''}</small> ${st}</li>`;
  }

  function page(id) {
    const main = D().main, p = byId(id);
    if (!p) { main.innerHTML = '<article class="col"><h1>That path does not exist</h1><p><a href="#paths">See all paths</a></p></article>'; return; }
    document.title = p.title + ' path · Digital Study Hub';
    const s = stats(p), nx = nextModule(p), mine = chosen()?.id === p.id, n = s.ms.length;
    const sims = p.sims || [];
    const stages = p.stages.map(st => `<section class="pstage"><h2>${esc(st.t)}</h2><p class="pd">${esc(st.d)}</p>${st.m.map(mid => {
      const m = mod(mid); if (!m) return '';
      const [d, t] = modDone(m), ex = exams()['m-' + m.id], pc = t ? Math.round(d / t * 100) : 0;
      return `<div class="mod"><div><h3><a href="#${m.id}">${esc(m.title)}</a></h3><p>${esc(m.summary)}</p>
        <div class="plinks"><a href="#${m.id}">${m.pages.length} pages</a><a href="#${m.id}/labs">${m.labs} labs</a><a href="#${m.id}/exercises">${m.exercises} exercises</a><a href="#${m.id}/quiz">Quiz</a><a href="#exam/m-${m.id}">${ex?.passed ? 'Exam passed ' + ex.best + '%' : 'Module exam'}</a></div></div>
        <div class="meta">⏱ ${esc(m.time)}<br>${esc(m.level)}<div class="bar2"><div style="width:${pc}%"></div></div>${d === t && t ? '<b class="okc">Done</b>' : `<span class="pct">${pc}%</span>`}</div></div>`;
    }).join('')}</section>`).join('');
    main.innerHTML = `<article class="col" style="max-width:1040px"><div class="crumb"><a href="#paths">Learning paths</a> › ${esc(p.title)}</div>
      <div class="phead">${pic(p, true)}<div><h1>${esc(p.title)}</h1><p class="lead">${esc(p.tag)}</p></div></div>
      <p><b>Who it is for.</b> ${esc(p.who)}</p><p><b>What you can do at the end.</b> ${esc(p.outcome)}</p>
      <div class="chips"><span class="chip em">${n} modules</span><span class="chip">about ${s.hours} hours</span><span class="chip">${s.pages} pages</span><span class="chip">${s.motions} animations</span><span class="chip">${s.ex} exercises</span><span class="chip">${s.labs} labs</span><span class="chip">${p.certs.length ? p.certs.length + ' certificate' + (p.certs.length > 1 ? 's' : '') : n + ' module exams'}</span></div>
      <div class="pnow"><div><small>Your progress on this path</small><div class="bar2 wide"><div style="width:${s.pct}%"></div></div><small>${s.pct}% of the pages done · ${s.passed} of ${n} module exams passed</small></div>
        <div class="btns">${nx ? `<a class="btn" href="#${nx.id}">${s.seen ? 'Continue' : 'Start'}: ${esc(nx.title)} ❯</a>` : '<span class="chip em">Every page done</span>'}<button class="btn ghost" id="mine">${mine ? '✓ This is my path' : 'Make this my path'}</button><a class="btn ghost" href="#plan/${p.id}">Hour-by-hour curriculum</a></div></div>
      <div class="pcols"><div>${stages}${window.CV ? CV.block(p.id) : ''}</div>
      <aside class="pside">
        <div class="pbox"><h3>Certificates</h3>${p.certs.length ? `<ul>${p.certs.map(certRow).join('')}</ul>` : '<p>No certificate exam for this track. Pass the module exams below each module, or take a certificate exam from a wider path.</p>'}
          <p class="xs">Certificates here are self-assessed completion records from this site, not accredited qualifications.</p><a class="btn ghost" href="#exams">All exams</a></div>
        ${sims.length ? `<div class="pbox"><h3>Sandboxes</h3><p>Practise in the browser, nothing to install.</p><ul>${sims.map(x => `<li><a href="#sandbox/${x}">${esc(SIMS[x] || x)} simulator</a></li>`).join('')}<li><a href="#sandbox/real">Real machines on free sites</a></li></ul></div>` : ''}
        <div class="pbox"><h3>Practice</h3><ul><li><a href="#labs">All hands-on labs</a></li><li><a href="#cards">Flashcards</a></li><li><a href="#reference">Command reference</a></li><li><a href="#plan/${p.id}">Hour-by-hour curriculum</a></li><li><a href="#cv/${p.id}">Demo CV for this path</a></li><li><a href="#share">Share your progress</a></li></ul></div>
        <div class="pbox"><h3>Other paths</h3><ul>${all().filter(x => x.id !== p.id).map(x => `<li><a href="#path/${x.id}">${esc(x.title)}</a></li>`).join('')}</ul></div>
      </aside></div></article>`;
    const b = main.querySelector('#mine'); if (b) b.onclick = () => { ST().set('dsh-path', p.id); page(id); };
  }

  window.Paths = { ready, html, sideHtml, chipsFor, indexPage, page, all: () => all(), _byId: byId };
})();
