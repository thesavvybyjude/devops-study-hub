/* Digital Study Hub: W3Schools-style router and renderer.
   Routes: #home  #setup  #plan  #reference  #labs  #cards  #library  #search
           #<module>            module home
           #<module>/<page>     a concept page
           #<module>/examples|labs|exercises|quiz|interview|mistakes|cheatsheet|video */
(function () {
  const $ = s => document.querySelector(s), main = $('#main'), side = $('#side'), strip = $('#strip');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const REPO = 'https://github.com/thesavvybyjude/devops-study-hub';
  const SITE = 'https://thesavvybyjude.github.io/devops-study-hub/';
  let IDX = [], CACHE = {}, LIB = null;
  let seen = store.get('dsh-seen', {}), solved = store.get('dsh-ex', {}), labs = store.get('dsh-labs', {});
  const dark = () => document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  let merP;  // Mermaid is 3 MB: load it only when a page actually has a diagram
  const loadMer = () => merP || (merP = new Promise((ok, no) => {
    if (window.mermaid) return ok();
    const add = (src, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); };
    add('vendor/mermaid.min.js', () => add('https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js', () => { merP = null; no(new Error('mermaid failed to load')); }));
  }));
  const initMer = light => { try { const d = !light && dark(); mermaid.initialize({ startOnLoad: false, theme: 'base', securityLevel: 'strict', fontFamily: '"Schibsted Grotesk",system-ui,sans-serif', themeVariables: { fontFamily: '"Schibsted Grotesk",system-ui,sans-serif', fontSize: '16px', darkMode: d, background: d ? '#161b22' : '#ffffff', textColor: d ? '#e6e9ee' : '#0a2038', primaryColor: d ? '#22303f' : '#e3f1fb', primaryTextColor: d ? '#eef2f7' : '#0a2038', primaryBorderColor: d ? '#6fb3ff' : '#1264c4', lineColor: d ? '#8b97a8' : '#4d7fa8', edgeLabelBackground: d ? '#161b22' : '#ffffff', clusterBkg: d ? '#1a2029' : '#f3f8fc', clusterBorder: d ? '#3a4553' : '#b9d3e6', titleColor: d ? '#e6e9ee' : '#0a2038' }, flowchart: { useMaxWidth: false, curve: 'basis', padding: 14, nodeSpacing: 34, rankSpacing: 52 }, sequence: { useMaxWidth: false } }) } catch (e) { } };
  const cut = t => t.split(/\s+(?:&|and|\(|—|:|,)\s*/)[0].replace(/\)$/, '');
  // Keep the "Capstone:" / "Project:" prefix on short names; other titles are cut at the first connector.
  const short = t => { const q = t.match(/^((?:Bonus|Capstone|Project)):\s*(.*)$/); return q ? q[1] + ': ' + cut(q[2].split(/,\s*/)[0]) : cut(t); };
  const hours = t => { const n = (String(t).match(/\d+(\.\d+)?/g) || ['4']).map(Number); return Math.max(...n); };

  const SPECIAL = [['examples', 'More examples'], ['labs', 'Labs'], ['exercises', 'Exercises'], ['quiz', 'Quiz'], ['interview', 'Interview prep'], ['mistakes', 'Mistakes & security'], ['cheatsheet', 'Cheat sheet'], ['video', 'Video script'], ['share', 'Share your progress']];

  window.DSH = { store, SITE, main, frame: (...a) => frame(...a), IDX: () => IDX, state: () => ({ seen, solved, labs }) };
  async function boot() {
    const saved = store.get('dsh-theme', ''); if (saved) document.documentElement.dataset.theme = saved;
    initMer(); themeLabel();
    try { IDX = await (await fetch('data/index.json')).json(); } catch (e) { main.innerHTML = `<div class="col"><h1>Can't load the course data</h1><p>Open this site through a web server, not by double-clicking the file. In the folder run <code>python3 -m http.server 8000</code> then visit <code>http://localhost:8000</code>.</p></div>`; return; }
    strip.innerHTML = `<a href="#home" data-r="home">Home</a>` + IDX.map(m => `<a href="#${m.id}" data-r="${m.id}">${esc(short(m.title))}</a>`).join('');
    try { await (window.Paths && Paths.ready); } catch (e) { }
    route(); addEventListener('hashchange', route);
  }
  async function mod(id) {
    if (CACHE[id]) return CACHE[id];
    return CACHE[id] = await (await fetch('data/' + id + '.json')).json();
  }
  const allMods = () => Promise.all(IDX.map(m => mod(m.id).catch(() => null))).then(a => a.filter(Boolean));

  /* sequence of routes inside a module, for the sidebar and prev/next */
  function seq(m) {
    const out = [[m.id, short(m.title) + ' HOME', 'home']];
    m.pages.forEach(p => out.push([m.id + '/' + p[0], p[1], 'page']));
    SPECIAL.forEach(([k, t]) => { if (k === 'examples' && !m.more) return; if (k === 'video' && !m.script) return; out.push([m.id + '/' + k, t, k]); });
    return out;
  }
  function flat() { const o = []; IDX.forEach(m => seq(m).forEach(s => o.push([...s, m]))); return o; }
  function progress(m) { const ks = m.pages.map(p => m.id + '/' + p[0]); return [ks.filter(k => seen[k]).length, ks.length]; }

  function drawSide(cur, m) {
    let h = '';
    if (m) {
      const [d, n] = progress(m);
      h += `<h4>${esc(m.title)}</h4><small>${d} of ${n} pages done</small><div class="pg"><div style="width:${n ? d / n * 100 : 0}%"></div></div>`;
      const s = seq(m);
      s.forEach(([r, t, k], i) => {
        if (k === 'labs') h += '<h5>Practice</h5>'; if (k === 'interview') h += '<h5>Reference</h5>';
        h += `<a href="#${r}" class="${r === cur ? 'on' : ''} ${seen[r] ? 'done' : ''}">${k === 'page' ? '<i class="d"></i>' : ''}<span>${esc(t)}</span></a>`;
      });
      h += '<h5>All modules</h5>';
    } else {
      h += `<h4>Start here</h4><a href="#home" class="${cur === 'home' ? 'on' : ''}">Home</a><a href="#setup" class="${cur === 'setup' ? 'on' : ''}">Set up your toolbox</a><a href="#plan" class="${cur.startsWith('plan') ? 'on' : ''}">Study plan and curriculum</a>`;
    }
    if (!m && window.Paths) h += Paths.sideHtml(cur);
    [...new Set(IDX.map(x => x.group))].forEach(g => {
      h += `<h5>${esc(g)}</h5>` + IDX.filter(x => x.group === g).map(x => { const [d, n] = progress(x); return `<a href="#${x.id}" class="${m && m.id === x.id && cur === x.id ? 'on' : ''} ${d === n && n ? 'done' : ''}"><i class="d"></i><span>${esc(short(x.title))}</span></a>`; }).join('');
    });
    h += `<h5>Practice &amp; reference</h5><a href="#exams">Exams &amp; certificates</a><a href="#certs">My certificates</a><a href="#sandbox">Sandbox simulators</a><a href="#share">Share your progress</a><a href="#labs">All labs</a><a href="#reference">Command reference</a><a href="#cards">Flashcards</a><a href="#glossary">Glossary</a><a href="#book">Print a module or the book</a><a href="#library">Library</a><a href="#setup">Toolbox setup</a><a href="#plan">Study plan and curriculum</a>`;
    side.innerHTML = h;
    const on = side.querySelector('a.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  function markTop(r, mid) {
    strip.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.r === (mid || r)));
    document.querySelectorAll('.bar nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + (r.startsWith('path/') ? 'paths' : r)));
    const on = strip.querySelector('a.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
    side.classList.remove('open'); $('#scrim').classList.remove('open');
  }
  $('#menu').onclick = () => { side.classList.toggle('open'); $('#scrim').classList.toggle('open'); };
  $('#scrim').onclick = () => { side.classList.remove('open'); $('#scrim').classList.remove('open'); };
  const themeLabel = () => { $('#theme').textContent = dark() ? 'Light' : 'Dark'; };
  $('#theme').onclick = () => { const t = dark() ? 'light' : 'dark'; document.documentElement.dataset.theme = t; store.set('dsh-theme', t); themeLabel(); initMer(); route(); };

  async function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'home';
    scrollTo(0, 0);
    const [a, b] = h.split('/');
    const m = IDX.find(x => x.id === a);
    markTop(h, m ? m.id : (h === 'home' ? 'home' : ''));
    drawSide(h, m);
    document.title = 'Digital Study Hub';
    if (!m) {
      const parts = h.split('/'), P = { home, paths: () => window.Paths ? Paths.indexPage() : home(), path: () => window.Paths ? Paths.page(parts[1]) : home(), setup, plan: () => Planner.page(parts[1]), cv: () => CV.page(parts[1]), reference, labs: labsPage, share: () => Share.page(), cards, library, search: () => searchPage($('#q').value), exams: () => Exam.hub(), exam: () => Exam.run(parts[1]), certs: () => Exam.certs(), placement: () => Exam.placement(parts[1]), sandbox: () => window.Sandbox ? Sandbox.page(parts[1]) : home(), glossary: () => glossaryPage(parts[1]), book: bookPage, print: () => printBook(parts[1]), verify: () => Exam.verify(parts.slice(1)) }[a];
      return (P || home)();
    }
    main.innerHTML = '<div class="col"><p>Loading…</p></div>';
    let M; try { M = await mod(m.id); } catch (e) { window.Feedback && Feedback.log('load-fail', 'module data ' + m.id + ': ' + e.message); main.innerHTML = '<div class="col"><p>Could not load this module.</p></div>'; return; }
    document.title = (b ? (m.pages.find(p => p[0] === b)?.[1] || b) + ' · ' : '') + m.title + ' · Digital Study Hub';
    if (!b) return moduleHome(m, M);
    const page = M.pages.find(p => p.slug === b);
    if (page) return conceptPage(m, M, page);
    const fn = { examples: examplesPage, labs: modLabs, exercises: exercisesPage, quiz: quizPage, interview: interviewPage, mistakes: mistakesPage, cheatsheet: cheatPage, video: videoPage, share: (m, M) => Share.module(m, M) }[b];
    return fn ? fn(m, M) : moduleHome(m, M);
  }

  /* ---------- shared renderers ---------- */
  function md(s, cls = 'md') {
    const d = document.createElement('div'); d.className = cls; d.innerHTML = marked.parse(s || '');
    d.querySelectorAll('table').forEach(t => { const w = document.createElement('div'); w.className = 'tw'; t.replaceWith(w); w.appendChild(t); });
    d.querySelectorAll('pre').forEach(p => { p.tabIndex = 0; const b = document.createElement('button'); b.className = 'cp'; b.textContent = 'Copy'; b.onclick = () => { const t = p.querySelector('code')?.innerText || p.innerText; navigator.clipboard?.writeText(t.trim()).then(() => b.textContent = 'Copied', () => b.textContent = 'Select text to copy'); }; p.prepend(b); });
    d.querySelectorAll('a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
    return d;
  }
  function frame(m, route, title, crumbExtra) {
    const f = flat(), i = f.findIndex(x => x[0] === route), prev = f[i - 1], next = f[i + 1];
    const when = x => { const k = x[2] === 'page' ? x[3].pages.find(q => x[0] === x[3].id + '/' + q[0]) : null; return k && k[2] ? ` · ${k[2]} min` : ''; };
    const lab = x => (m && x[3].id !== m.id ? `${short(x[3].title)} › ` : '') + x[1];
    const pn = `<nav class="pn">${prev ? `<a href="#${prev[0]}" title="${esc(lab(prev))}">❮ Previous<small>${esc(lab(prev))}${when(prev)}</small></a>` : ''}<span></span>${next ? `<a href="#${next[0]}" title="${esc(lab(next))}">Next ❯<small>${esc(lab(next))}${when(next)}</small></a>` : ''}</nav>`;
    const col = document.createElement('article'); col.className = 'col';
    col.innerHTML = `<div class="crumb">${esc(m.group)} › <a href="#${m.id}">${esc(m.title)}</a>${crumbExtra ? ' › ' + esc(crumbExtra) : ''}</div><h1>${esc(title)}</h1><button type="button" class="btn ghost prt" title="Print this page or save it as a PDF">Print or save as PDF</button>${pn}`;
    main.innerHTML = ''; main.appendChild(col);
    col.querySelector('.prt').onclick = () => window.print();
    return { col, end: () => { col.insertAdjacentHTML('beforeend', `<hr class="sep">${pn}<div class="foot">Digital Study Hub · free and open source · <a href="${REPO}">Star it on GitHub</a></div>`); window.Feedback && Feedback.widget(col, { route, title, file: `content/lessons/${String(m.order).padStart(2, '0')}-${m.id}.md` }); } };
  }
  function motion(host, spec) { if (spec && window.MotionDiagram) { try { MotionDiagram.mount(host, spec); MotionDiagram.paper(host, spec); } catch (e) { console.warn('motion', e); window.Feedback && Feedback.log('motion', (e && e.message) || 'animation failed'); } } }
  // Draw a chart, then fit it: scale down a little if needed, and turn a very wide one so it reads top to bottom.
  async function drawMer(b, fixed) {
    const run = async src => { b.innerHTML = '<pre class="mermaid"></pre>'; b.firstChild.textContent = src; await mermaid.run({ nodes: [b.firstChild] }); const g = b.querySelector('svg'); return { g, w: g.viewBox.baseVal.width }; };
    const room = fixed || b.clientWidth - 34; let src = b.dataset.src, r = await run(src);
    if (room / r.w < .78 && /^\s*(flowchart|graph) LR/.test(src)) { const t = await run(src.replace(/^(\s*(?:flowchart|graph)) LR/, '$1 TB')); r = t.w < r.w ? t : await run(src); }
    r.g.style.width = Math.round(r.w * Math.max(.74, Math.min(1, room / r.w))) + 'px';
    if (!fixed && b.scrollWidth > b.clientWidth + 4 && !(b.nextElementSibling && b.nextElementSibling.className === 'merhint')) b.insertAdjacentHTML('afterend', '<p class="merhint">Swipe the chart sideways to see the rest.</p>');
    r.g.querySelectorAll('.node rect').forEach(x => { x.setAttribute('rx', 10); x.setAttribute('ry', 10); });
  }
  async function mermaidIn(el) { try { if (!el.querySelector('.mer')) return; await loadMer(); if (document.fonts) await document.fonts.ready; initMer(); for (const b of el.querySelectorAll('.mer')) await drawMer(b); } catch (e) { window.Feedback && Feedback.log('diagram', (e && e.message) || 'diagram failed'); el.querySelectorAll('.mer').forEach(x => { if (!x.querySelector('svg')) x.innerHTML = '<pre style="text-align:left">' + esc(x.dataset.src) + '</pre>'; }); } }
  function mer(src) { const b = document.createElement('div'); b.className = 'mer'; b.tabIndex = 0; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Diagram, scrollable'); b.dataset.src = src; const p = document.createElement('pre'); p.className = 'mermaid'; p.textContent = src; b.appendChild(p); return b; }
  const markSeen = r => { if (!seen[r]) { seen[r] = Date.now(); store.set('dsh-seen', seen); } };

  /* ---------- module home ---------- */
  function moduleHome(m, M) {
    const { col, end } = frame(m, m.id, M.title + ' Tutorial');
    col.insertAdjacentHTML('beforeend', `<div class="chips"><span class="chip">${esc(M.level)}</span><span class="chip">⏱ ${esc(M.time)}</span><span class="chip">${m.pages.length} pages</span><span class="chip">${m.motions} animations</span><span class="chip">${m.labs} labs</span><span class="chip">${m.exercises} exercises</span></div><p class="lead">${esc(M.summary)}</p>`);
    if (window.Paths) col.insertAdjacentHTML('beforeend', Paths.chipsFor(m.id));
    col.appendChild(md(M.overview));
    col.insertAdjacentHTML('beforeend', `<p class="hint">Not sure where to start? <a href="#placement/${m.id}">Take the 8-question placement check</a> and get a suggested starting point.</p>`);
    col.insertAdjacentHTML('beforeend', '<h2>Why it matters</h2>'); col.appendChild(md(M.why));
    { const v = [M.cover, ...M.pages.map(p => p.video)].filter(Boolean); if (v.length) col.appendChild(videoBox(v, M.title, v.length > 1 ? `${v.length} short videos, one after another.` : 'A short introduction to this module.')); }
    if (M.diagram) { col.insertAdjacentHTML('beforeend', '<h2>The big picture</h2>'); col.appendChild(mer(M.diagram)); if (M.diagramNote) col.appendChild(md(M.diagramNote)); }
    col.insertAdjacentHTML('beforeend', `<h2>In this module</h2><p>Work through the pages in order. Each one has an explanation, an animated diagram, real commands, a small activity and an exercise.</p>`);
    const t = document.createElement('div'); t.className = 'tiles';
    t.innerHTML = M.pages.map((p, i) => `<a class="tile ${seen[m.id + '/' + p.slug] ? 'done' : ''}" href="#${m.id}/${p.slug}"><small>${m.pages[i]?.[2] ? m.pages[i][2] + ' min' : 'Page'}${p.motion ? ', animated' : ''}${p.video ? ', video' : ''}</small><b>${esc(p.title)}</b></a>`).join('') +
      seq(m).filter(s => !['home', 'page'].includes(s[2])).map(s => `<a class="tile k" href="#${s[0]}"><small>${s[2]}</small><b>${esc(s[1])}</b></a>`).join('');
    col.appendChild(t);
    col.insertAdjacentHTML('beforeend', `<p><a class="btn" href="#${m.id}/${M.pages[0]?.slug || 'labs'}">Start the module ❯</a> <a class="btn ghost" href="#print/${m.id}">Print this whole module</a></p>`);
    end(); mermaidIn(col);
  }

  /* ---------- video ----------
     Nothing loads from YouTube until the learner presses play. ids[0] plays first, the rest follow in order. */
  function videoBox(ids, title, note) {
    const box = document.createElement('section'); box.className = 'vid'; box.setAttribute('aria-label', 'Video');
    box.innerHTML = `<button type="button" class="vid-p"><span class="vid-t">${esc(title)}</span><span class="vid-b">▶ Play</span></button><p class="vid-n">${esc(note)} <a href="https://www.youtube.com/watch?v=${ids[0]}" target="_blank" rel="noopener">Open on YouTube</a></p>`;
    if (self !== top) { // inside another page (the Claude copy) the player is blocked, so Play opens YouTube
      const a = document.createElement('a'); a.className = 'vid-p'; a.href = `https://www.youtube.com/watch?v=${ids[0]}`; a.target = '_blank'; a.rel = 'noopener'; a.append(...box.querySelector('button').childNodes);
      box.querySelector('button').replaceWith(a); return box;
    }
    box.querySelector('button').onclick = ev => {
      const f = document.createElement('iframe'); f.title = title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.src = `https://www.youtube-nocookie.com/embed/${ids[0]}?autoplay=1&rel=0&cc_load_policy=1${ids.length > 1 ? '&playlist=' + ids.slice(1).join(',') : ''}`;
      ev.currentTarget.replaceWith(f); f.focus();
    };
    return box;
  }

  /* ---------- concept page ---------- */
  function conceptPage(m, M, p) {
    const r = m.id + '/' + p.slug, { col, end } = frame(m, r, p.title, p.title);
    markSeen(r); drawSide(r, m);
    const L = p.layers || {};
    { const g = document.createElement('section'); g.className = 'glance'; g.setAttribute('aria-label', 'At a glance');
      g.innerHTML = `<div class="gl-h"><b>At a glance</b><span class="gl-t">About ${p.mins || 5} min</span></div>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}${(p.objectives || []).length ? `<p class="gl-o">After this page you can:</p><ul>${p.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}`;
      col.appendChild(g); }
    if (p.video) col.appendChild(videoBox([p.video], p.title, 'Watch this first, then read the page and do the exercise.'));
    if (L.simple) { const n = document.createElement('div'); n.className = 'layer l1'; n.innerHTML = '<b class="t">In plain words</b>'; n.appendChild(md(L.simple)); col.appendChild(n); }
    if (p.concept) { const n = document.createElement('div'); n.className = 'note'; n.innerHTML = '<b class="t">In short</b>'; n.appendChild(md(p.concept)); col.appendChild(n); }
    if (p.body) col.appendChild(md(p.body));
    if (L.deep) { const n = document.createElement('div'); n.className = 'layer l3'; n.innerHTML = '<b class="t">Under the hood</b>'; n.appendChild(md(L.deep)); col.appendChild(n); }
    if (p.motion) { const h = document.createElement('div'); col.appendChild(h); motion(h, p.motion); }
    p.examples.forEach((e, i) => {
      const box = document.createElement('section'); box.className = 'ex';
      box.innerHTML = `<div class="lbl">Example${p.examples.length > 1 ? ' ' + (i + 1) : ''}</div><h3>${esc(e.h)}</h3>`; box.appendChild(md(e.md)); col.appendChild(box);
    });
    if (p.cyu) col.appendChild(checkUnderstanding(p.cyu));
    if (p.activity) col.insertAdjacentHTML('beforeend', `<div class="act"><b class="t">▶ Your turn</b>${esc(p.activity)}</div>`);
    if (p.exercise) col.appendChild(exercise(p.exercise, r, 'Test yourself with an exercise'));
    if ((p.terms || []).length) col.insertAdjacentHTML('beforeend', `<section class="terms"><h3>Key terms</h3><ul>${p.terms.map(t => `<li><a href="#glossary/${termSlug(t)}">${esc(t)}</a></li>`).join('')}</ul></section>`);
    if ((p.terms || []).length) inlineTerms(col, p.terms);
    end();
  }

  const termSlug = t => t.toLowerCase().replace(/\^/g, '-hat-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  /* MLCC-style check: pick an answer, then every option explains why it is right or wrong */
  function checkUnderstanding(c) {
    const box = document.createElement('section'); box.className = 'cyu';
    const opts = c.options.map(o => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map(x => x[1]); // fresh order each visit
    box.innerHTML = `<h3>Check your understanding</h3><p class="q">${esc(c.q)}</p><div class="opts"></div><p class="msg" aria-live="polite"></p>`;
    const wrap = box.querySelector('.opts'), msg = box.querySelector('.msg');
    opts.forEach(o => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'op'; b.textContent = o.t;
      const why = document.createElement('p'); why.className = 'why'; why.hidden = true; why.textContent = (o.ok ? 'Correct. ' : 'Not this one. ') + o.why;
      b.onclick = () => {
        if (box.dataset.done) return; box.dataset.done = 1;
        msg.textContent = o.ok ? 'Correct.' : 'Not quite. Read why each option is right or wrong below.';
        wrap.querySelectorAll('.opt').forEach(w => { w.querySelector('.why').hidden = false; w.querySelector('.op').disabled = true; });
        b.classList.add(o.ok ? 'right' : 'wrong'); wrap.querySelectorAll('.opt').forEach((w, k) => { if (opts[k].ok) w.querySelector('.op').classList.add('right'); });
      };
      const w = document.createElement('div'); w.className = 'opt'; w.append(b, why); wrap.appendChild(w);
    });
    return box;
  }

  /* Underline the first use of each key term in the lesson text and link it to its glossary entry. */
  async function inlineTerms(col, terms) {
    try { GL = GL || await (await fetch('data/glossary.json')).json(); } catch (e) { return; }
    const by = {}; GL.forEach(g => { by[g.slug] = g; });
    const skip = 'pre,code,a,button,input,textarea,svg,h1,h2,h3,.exer,.terms,.cyu,details,.lbl,.t';
    const walk = [], w = document.createTreeWalker(col, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) if (n.nodeValue.trim().length > 3 && !(n.parentElement && n.parentElement.closest(skip))) walk.push(n);
    [...terms].sort((x, y) => y.length - x.length).forEach(t => {
      const g = by[termSlug(t)]; if (!g || t.length < 3) return;
      const re = new RegExp('(^|[^A-Za-z0-9])(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![A-Za-z0-9])', 'i');
      for (const n of walk) {
        if (!n.parentNode) continue;
        const m = re.exec(n.nodeValue); if (!m) continue;
        const at = m.index + m[1].length, a = document.createElement('a');
        a.className = 'gt'; a.href = '#glossary/' + g.slug; a.title = g.def; a.textContent = m[2];
        const after = n.splitText(at); after.nodeValue = after.nodeValue.slice(m[2].length);
        n.parentNode.insertBefore(a, after); walk.splice(walk.indexOf(n) + 1, 0, after); break;
      }
    });
  }

  /* ---------- print helpers ----------
     Folded answers do not open on paper, so each one gets a number and the answers go together at the end. */
  function answerKey(root) {
    const list = [];
    root.querySelectorAll('details').forEach(d => { const s = d.querySelector('summary'); if (!s || !/^(Check your prediction|Check the blanks)/.test(s.textContent)) return; const c = d.cloneNode(true); c.querySelector('summary').remove(); list.push(c.innerHTML.trim()); const n = document.createElement('p'); n.className = 'ansref'; n.textContent = `Answer ${list.length} is at the end.`; d.after(n); });
    if (!list.length) return null;
    const k = document.createElement('section'); k.className = 'ans'; k.innerHTML = `<h2>Answers</h2><ol>${list.map(x => `<li>${x}</li>`).join('')}</ol>`; return k;
  }
  let PR = [];
  addEventListener('beforeprint', () => {
    if (PR.length || main.querySelector('.book')) return;
    const col = main.querySelector('.col'); if (!col) return;
    const k = answerKey(col); if (k) { col.appendChild(k); PR = [k, ...col.querySelectorAll('.ansref')]; }
  });
  addEventListener('afterprint', () => { PR.forEach(x => x.remove()); PR = []; });

  /* ---------- print a module, a selection, or the whole book ---------- */
  let PTOK = 0;
  function bookPage() {
    const col = document.createElement('article'); col.className = 'col';
    const groups = [...new Set(IDX.map(x => x.group))];
    col.innerHTML = `<h1>Print a module or the whole book</h1><p class="lead">Tick the modules you want, then build one printable document with a cover, contents and every lesson in order. Use your browser's print dialog and choose "Save as PDF" or a printer. Exercise answers stay out, so the printout is a study copy.</p>
      <form id="bk"><p><button type="button" class="btn ghost" id="bk-all">Tick everything</button> <button type="button" class="btn ghost" id="bk-none">Clear</button> <span id="bk-n" aria-live="polite"></span></p>
      ${groups.map(g => `<fieldset class="bk-g"><legend>${esc(g)}</legend>${IDX.filter(x => x.group === g).map(x => `<label class="bk-m"><input type="checkbox" value="${x.id}"> ${esc(short(x.title))}</label>`).join('')}</fieldset>`).join('')}
      <p><button type="submit" class="btn">Build the printable document ❯</button></p></form>
      <p class="hint">Tip: the whole hub is thousands of pages. Print a group or a few modules at a time; a single module is usually 40 to 120 pages.</p>`;
    main.innerHTML = ''; main.appendChild(col);
    const boxes = () => [...col.querySelectorAll('input[type=checkbox]')], cnt = () => { col.querySelector('#bk-n').textContent = boxes().filter(b => b.checked).length + ' selected'; };
    col.addEventListener('change', cnt); cnt();
    col.querySelector('#bk-all').onclick = () => { boxes().forEach(b => b.checked = true); cnt(); };
    col.querySelector('#bk-none').onclick = () => { boxes().forEach(b => b.checked = false); cnt(); };
    col.querySelector('#bk').onsubmit = e => { e.preventDefault(); const ids = boxes().filter(b => b.checked).map(b => b.value); if (ids.length) location.hash = '#print/' + (ids.length === IDX.length ? 'all' : ids.join(',')); };
  }
  async function printBook(spec) {
    const tok = ++PTOK;
    const ids = !spec || spec === 'all' ? IDX.map(x => x.id) : spec.split(',').filter(id => IDX.some(x => x.id === id));
    const col = document.createElement('article'); col.className = 'col book';
    col.innerHTML = `<div class="bk-tools"><h1>Printable copy</h1><p id="bk-st">Loading 0 of ${ids.length} modules…</p><p><button type="button" class="btn" id="bk-print" disabled>Print or save as PDF</button> <a class="btn ghost" href="#book">Choose other modules</a></p></div><div id="bk-body"></div>`;
    main.innerHTML = ''; main.appendChild(col);
    const body = col.querySelector('#bk-body'), st = col.querySelector('#bk-st');
    const sec = (title, text) => { if (!text || !String(text).trim()) return; const d = document.createElement('section'); d.innerHTML = `<h3>${esc(title)}</h3>`; d.appendChild(md(text)); return d; };
    let pages = 0; const toc = [];
    const chunks = [];
    for (let i = 0; i < ids.length; i++) {
      if (tok !== PTOK) return;
      const M = await mod(ids[i]); st.textContent = `Loading ${i + 1} of ${ids.length} modules…`;
      const box = document.createElement('section'); box.className = 'bk-mod';
      box.innerHTML = `<div class="crumb">${esc(M.group)} · ${esc(M.level || '')} · about ${esc(M.time || '')}</div><h1 class="bk-t">${esc(M.title)}</h1>`;
      if (M.summary) box.insertAdjacentHTML('beforeend', `<p class="lead">${esc(M.summary)}</p>`);
      [['Overview', M.overview], ['Why it matters', M.why]].forEach(([t, x]) => { const d = sec(t, x); if (d) { d.firstChild.outerHTML = `<h2>${t}</h2>`; box.appendChild(d); } });
      if (M.diagram) { box.insertAdjacentHTML('beforeend', '<h2>The big picture</h2>'); box.appendChild(mer(M.diagram)); if (M.diagramNote) box.appendChild(md(M.diagramNote)); }
      (M.pages || []).forEach(p => {
        pages++; const L = p.layers || {}, d = document.createElement('section'); d.className = 'bk-p';
        d.innerHTML = `<h2>${esc(p.title)}</h2>${p.summary ? `<p><em>${esc(p.summary)}</em></p>` : ''}${(p.objectives || []).length ? `<p><b>After this page you can:</b></p><ul>${p.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}`;
        [L.simple, p.concept, p.body, L.deep].forEach(x => { if (x) d.appendChild(md(x)); });
        if (p.motion && window.MotionDiagram) { try { MotionDiagram.paper(d, p.motion); } catch (e) { console.warn('paper', e); } }
        (p.examples || []).forEach(e => { d.insertAdjacentHTML('beforeend', `<h3>${esc(e.h)}</h3>`); d.appendChild(md(e.md)); });
        if (p.exercise) { d.insertAdjacentHTML('beforeend', `<div class="bk-ex"><b>Exercise.</b> ${esc(p.exercise.q || '')}<pre>${esc(String(p.exercise.code || '').replace(/___/g, '________'))}</pre></div>`); }
        if (p.activity) d.insertAdjacentHTML('beforeend', `<p><b>Your turn.</b> ${esc(p.activity)}</p>`);
        if ((p.terms || []).length) d.insertAdjacentHTML('beforeend', `<p><b>Key terms:</b> ${p.terms.map(esc).join(', ')}</p>`);
        box.appendChild(d);
      });
      if ((M.labs || []).length) { box.insertAdjacentHTML('beforeend', '<h2>Labs</h2>'); M.labs.forEach(l => { box.insertAdjacentHTML('beforeend', `<h3>${esc(l.h)}</h3>`); box.appendChild(md(l.md)); }); }
      [['Common mistakes', M.mistakes], ['Security notes', M.security], ['Cheat sheet', M.cheat], ['Go deeper', M.deeper]].forEach(([t, x]) => { const d = sec(t, x); if (d) { d.firstChild.outerHTML = `<h2>${t}</h2>`; box.appendChild(d); } });
      const key = answerKey(box); if (key) box.appendChild(key);
      chunks.push(box); toc.push(`<li><b>${esc(M.title)}</b> <small>about ${esc(M.time || '')}</small><div class="bk-l">${(M.pages || []).map(p => esc(p.title)).join(' · ')}</div></li>`);
    }
    if (tok !== PTOK) return;
    const cover = document.createElement('section'); cover.className = 'bk-cover';
    cover.innerHTML = `<h1 class="bk-t">Digital Study Hub</h1><p class="lead">A study copy: ${ids.length} module${ids.length === 1 ? '' : 's'}, ${pages} lesson pages. Free and open source. Printed ${new Date().toLocaleDateString()}.</p><h2>Contents</h2><ol>${toc.join('')}</ol>`;
    body.appendChild(cover); chunks.forEach(c => body.appendChild(c));
    col.querySelectorAll('.cp').forEach(b => b.remove());
    const charts = [...body.querySelectorAll('.mer')];
    if (charts.length) { try { await loadMer(); initMer(true); for (let i = 0; i < charts.length; i++) { if (tok !== PTOK) return; st.textContent = `Drawing chart ${i + 1} of ${charts.length}…`; await drawMer(charts[i], 660); } } catch (e) { console.warn('book charts', e); } }
    st.textContent = `Ready: ${ids.length} module${ids.length === 1 ? '' : 's'}, ${pages} lesson pages.`;
    const pb = col.querySelector('#bk-print'); pb.disabled = false; pb.onclick = () => window.print();
  }

  /* ---------- glossary ---------- */
  let GL = null;
  async function glossaryPage(focus) {
    main.innerHTML = '<div class="col"><p>Loading…</p></div>';
    try { GL = GL || await (await fetch('data/glossary.json')).json(); } catch (e) { main.innerHTML = '<div class="col"><h1>Glossary</h1><p>Could not load the glossary.</p></div>'; return; }
    const col = document.createElement('article'); col.className = 'col';
    col.innerHTML = `<h1>Glossary</h1><p class="lead">${GL.length} key terms, defined in plain words, with the pages that use them. Each lesson page lists its key terms at the bottom.</p><input type="search" id="gq" class="gq" placeholder="Filter terms" aria-label="Filter glossary terms"><div id="gl"></div>`;
    main.innerHTML = ''; main.appendChild(col);
    const list = col.querySelector('#gl');
    const draw = q => {
      const f = GL.filter(g => !q || (g.term + ' ' + g.def).toLowerCase().includes(q.toLowerCase()));
      list.innerHTML = f.map(g => `<dl class="gloss" id="g-${g.slug}"><dt>${esc(g.term)}</dt><dd>${esc(g.def)}<span class="used">Used on: ${g.pages.map(([mid, sl, t]) => `<a href="#${mid}/${sl}">${esc(t)}</a>`).join(', ')}</span></dd></dl>`).join('') || '<p>No term matches.</p>';
    };
    draw(''); col.querySelector('#gq').oninput = e => draw(e.target.value);
    if (focus) { const el = document.getElementById('g-' + focus); if (el) { el.classList.add('hit'); el.scrollIntoView({ block: 'center' }); } }
  }

  function exercise(x, key, title) {
    const box = document.createElement('section'); box.className = 'exer';
    const parts = String(x.code || '').split('___');
    box.innerHTML = `<h3>${esc(title)}</h3><p class="q">${esc(x.q || '')}</p><div class="code"></div><div class="row"><button class="btn sub">Submit answer ❯</button><button class="btn ghost show">Show answer</button><span class="msg" aria-live="polite"></span></div>${x.hint ? `<p class="hint">Hint: ${esc(x.hint)}</p>` : ''}`;
    const code = box.querySelector('.code');
    parts.forEach((t, i) => {
      code.appendChild(document.createTextNode(t));
      if (i < parts.length - 1) { const inp = document.createElement('input'); const a = (x.answers?.[i] || [''])[0]; inp.size = Math.max(3, String(a).length + 1); inp.setAttribute('aria-label', 'Blank ' + (i + 1)); inp.autocapitalize = 'off'; inp.spellcheck = false; inp.onkeydown = e => { if (e.key === 'Enter') box.querySelector('.sub').click(); }; code.appendChild(inp); }
    });
    const norm = s => String(s).trim().replace(/\s+/g, ' ').toLowerCase();
    const ins = [...code.querySelectorAll('input')];
    box.querySelector('.sub').onclick = () => {
      let ok = true; ins.forEach((inp, i) => { const good = (x.answers?.[i] || []).some(a => norm(a) === norm(inp.value)); inp.className = good ? 'ok' : 'no'; ok = ok && good; });
      box.querySelector('.msg').textContent = ok ? '✓ Correct!' : 'Not quite, try again.';
      if (ok) { solved[key] = Date.now(); store.set('dsh-ex', solved); }
    };
    box.querySelector('.show').onclick = () => { ins.forEach((inp, i) => { inp.value = (x.answers?.[i] || [''])[0]; inp.className = 'ok'; }); box.querySelector('.msg').textContent = 'Answer shown. Type it once yourself to lock it in.'; };
    if (solved[key]) box.querySelector('.msg').textContent = '✓ You solved this before';
    return box;
  }

  /* ---------- module special pages ---------- */
  function examplesPage(m, M) {
    const { col, end } = frame(m, m.id + '/examples', M.title + ' examples', 'More examples');
    if (M.examplesIntro) col.appendChild(md(M.examplesIntro));
    M.moreExamples.forEach(e => { const b = document.createElement('section'); b.className = 'ex'; b.innerHTML = `<div class="lbl">Example</div><h3>${esc(e.h)}</h3>`; b.appendChild(md(e.md)); col.appendChild(b); });
    end();
  }
  function modLabs(m, M) {
    const { col, end } = frame(m, m.id + '/labs', M.title + ' labs', 'Labs');
    col.insertAdjacentHTML('beforeend', `<p class="lead">Hands-on labs. Each one ends with a <b>Verify</b> step that proves it worked. Tick it off when it passes.</p>`);
    if (M.labsIntro) col.appendChild(md(M.labsIntro));
    M.labs.forEach((l, k) => col.appendChild(labCard(m.id, k, l)));
    const rb = document.createElement('section'); rb.className = 'md'; col.appendChild(rb);
    if (window.Sandbox?.realFor) Sandbox.realFor(m.id).then(h => { rb.innerHTML = h; });
    end();
  }
  function labCard(id, k, l) {
    const key = id + '#' + k, ok = !!labs[key], el = document.createElement('div'); el.className = 'lab' + (ok ? ' done' : '');
    el.innerHTML = `<header><h3>${esc(l.h)}</h3><label><input type="checkbox" ${ok ? 'checked' : ''}> Done</label></header>`;
    const b = md(l.md.replace(/^\*\*Verify:\*\*(.*)$/m, '<div class="verify"><strong>Verify:</strong>$1</div>')); b.classList.add('lb'); el.appendChild(b);
    el.querySelector('input').onchange = e => { if (e.target.checked) labs[key] = Date.now(); else delete labs[key]; store.set('dsh-labs', labs); el.classList.toggle('done', e.target.checked); };
    return el;
  }
  function exercisesPage(m, M) {
    const { col, end } = frame(m, m.id + '/exercises', M.title + ' exercises', 'Exercises');
    const n = M.pages.filter(p => p.exercise).length, d = M.pages.filter(p => solved[m.id + '/' + p.slug]).length;
    col.insertAdjacentHTML('beforeend', `<p class="lead">Fill in the blanks. ${d} of ${n} solved so far. Each exercise links back to the page that teaches it.</p>`);
    M.pages.forEach((p, i) => { if (!p.exercise) return; const e = exercise(p.exercise, m.id + '/' + p.slug, `Exercise ${i + 1}: ${p.title}`); e.insertAdjacentHTML('beforeend', `<p class="hint"><a href="#${m.id}/${p.slug}">Review the page ❯</a></p>`); col.appendChild(e); });
    end();
  }
  function quizPage(m, M) {
    const { col, end } = frame(m, m.id + '/quiz', M.title + ' quiz', 'Quiz');
    const qs = M.quiz; let right = 0, ans = 0;
    const sc = document.createElement('p'); sc.className = 'score'; sc.textContent = `${qs.length} questions. Pick an answer to see why.`; col.appendChild(sc);
    qs.forEach(q0 => {
      const q = Object.assign({}, q0, { ops: q0.ops.map(o => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map(x => x[1]) }); // fresh option order on every visit, so position never gives the answer away
      const el = document.createElement('div'); el.className = 'qq'; el.innerHTML = `<h3>${esc(q.q.replace(/`/g, ''))}</h3>`;
      q.ops.forEach(([ok, t], j) => { const b = document.createElement('button'); b.className = 'op'; b.textContent = t.replace(/`/g, ''); b.onclick = () => {
        if (el.dataset.done) return; el.dataset.done = 1; ans++; if (ok) right++;
        b.classList.add(ok ? 'right' : 'wrong'); el.querySelectorAll('.op').forEach((b2, k) => { if (q.ops[k][0]) b2.classList.add('right'); });
        el.insertAdjacentHTML('beforeend', `<p class="why">${esc(q.ex)}</p>`);
        sc.textContent = `Score: ${right} of ${ans} answered · ${qs.length} questions`;
        if (ans === qs.length) { const best = store.get('dsh-quiz', {}); best[m.id] = Math.max(best[m.id] || 0, right); store.set('dsh-quiz', best); sc.textContent += right / qs.length >= .8 ? ' · Passed! 🎉' : ' · Review and try again'; }
      }; el.appendChild(b); });
      col.appendChild(el);
    });
    end();
  }
  function interviewPage(m, M) {
    const { col, end } = frame(m, m.id + '/interview', M.title + ': interview prep', 'Interview prep');
    col.insertAdjacentHTML('beforeend', `<p class="lead">Say your answer out loud first, then open the card. The same questions are in the <a href="#cards">flashcards</a>.</p>`);
    M.qa.forEach(([q, a]) => { const d = document.createElement('details'); d.className = 'qa'; d.innerHTML = `<summary>${esc(q)}</summary>`; d.appendChild(md(a)); col.appendChild(d); });
    end();
  }
  function mistakesPage(m, M) {
    const { col, end } = frame(m, m.id + '/mistakes', M.title + ': mistakes & security', 'Mistakes & security');
    col.insertAdjacentHTML('beforeend', '<h2>Common mistakes</h2>'); col.appendChild(md(M.mistakes));
    col.insertAdjacentHTML('beforeend', '<h2>Security notes</h2>'); col.appendChild(md(M.security));
    end();
  }
  function cheatPage(m, M) {
    const { col, end } = frame(m, m.id + '/cheatsheet', M.title + ' cheat sheet', 'Cheat sheet');
    col.appendChild(md(M.cheat)); col.insertAdjacentHTML('beforeend', '<h2>Go deeper</h2>'); col.appendChild(md(M.deeper));
    end();
  }
  function parseScript(t) {
    let fm = {}, body = t; const mm = t.match(/^---\n([\s\S]*?)\n---\n?/);
    if (mm) { body = t.slice(mm[0].length); mm[1].split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) fm[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }); }
    const beats = [];
    body.split('\n').forEach(l => {
      if (!/^\|\s*\d+\s*\|/.test(l)) return;
      const c = l.replace(/\\\|/g, '\u0001').split('|').slice(1, -1).map(x => x.replace(/\u0001/g, '|').trim());
      if (c.length >= 6) beats.push({ n: c[0], vo: c[1], pill: c[2], vis: c[3], asset: c[4], sec: parseFloat(c[5]) || 4 });
    });
    return { fm, body, beats };
  }
  function videoPage(m, M) {
    const { col, end } = frame(m, m.id + '/video', 'Video script: ' + M.title, 'Video script');
    const S = parseScript(M.script || '');
    col.insertAdjacentHTML('beforeend', `<div class="chips"><span class="chip em">Script ready · video not produced yet</span>${S.fm.length ? `<span class="chip">⏱ ${esc(S.fm.length)}s</span>` : ''}${S.fm.character ? `<span class="chip">Character: ${esc(S.fm.character)}</span>` : ''}${S.fm.hook_style ? `<span class="chip">Hook: ${esc(S.fm.hook_style)}</span>` : ''}</div>
      <p class="lead">${esc(S.fm.title || '')}</p><p>A short story that opens one question, answers it at the end and teaches the main idea of this module on the way. Press play for a rough <b>animatic</b>: the voiceover, on-screen words and shot notes, timed beat by beat.</p>`);
    if (S.beats.length) col.appendChild(animatic(S, M));
    col.insertAdjacentHTML('beforeend', '<h2>Full script</h2>'); col.appendChild(md(S.body));
    end();
  }
  function animatic(S, M) {
    const a = document.createElement('div'); a.className = 'anim';
    a.innerHTML = `<div class="scr"><span class="tag">${esc((S.body.match(/\*\*Topic tag:\*\*\s*(.+)/) || [])[1] || M.title)}</span><div><div class="pill"></div><div class="vis"></div><div class="vo"></div></div></div><div class="ctl2"><button class="p">▶ Play animatic</button><button class="pv">◀</button><button class="nx">▶</button><div class="tl"><div></div></div><small class="n"></small></div>`;
    const B = S.beats, total = B.reduce((s, b) => s + b.sec, 0); let k = 0, t0 = 0, timer = 0, raf = 0, playing = false, before = 0;
    const show = i => {
      k = i; const b = B[i]; a.querySelector('.pill').textContent = b.pill; a.querySelector('.vis').textContent = b.vis + (b.asset ? ' · ' + b.asset : '');
      a.querySelector('.vo').innerHTML = b.vo.split(/\s+/).map(w => `<span>${esc(w)}</span> `).join(''); a.querySelector('.n').textContent = `Beat ${i + 1}/${B.length}`;
      before = B.slice(0, i).reduce((s, x) => s + x.sec, 0); if (!playing) { a.querySelectorAll('.vo span').forEach(s => s.classList.add('on')); a.querySelector('.tl div').style.width = before / total * 100 + '%'; }
    };
    const tick = () => {
      const el = (performance.now() - t0) / 1000, b = B[k], ws = a.querySelectorAll('.vo span');
      const n = Math.ceil(Math.min(1, el / (b.sec * .85)) * ws.length); ws.forEach((w, i) => w.classList.toggle('on', i < n));
      a.querySelector('.tl div').style.width = Math.min(100, (before + el) / total * 100) + '%';
      if (el >= b.sec) { if (k < B.length - 1) { show(k + 1); t0 = performance.now(); } else { stop(); return; } }
      raf = requestAnimationFrame(tick);
    };
    const stop = () => { playing = false; cancelAnimationFrame(raf); a.querySelector('.p').textContent = '▶ Play animatic'; };
    a.querySelector('.p').onclick = () => { if (playing) return stop(); playing = true; if (k >= B.length - 1) show(0); else show(k); t0 = performance.now(); a.querySelector('.p').textContent = '❚❚ Pause'; raf = requestAnimationFrame(tick); };
    a.querySelector('.pv').onclick = () => { stop(); show(Math.max(0, k - 1)); };
    a.querySelector('.nx').onclick = () => { stop(); show(Math.min(B.length - 1, k + 1)); };
    show(0); return a;
  }

  /* ---------- home ---------- */
  const HOW = [
    ['Read', 'Short pages, one idea each', '<path d="M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4zM20 5h-5a3 3 0 0 0-3 3"/>'],
    ['Watch it move', 'Animated diagrams for every flow', '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>'],
    ['Run the example', 'Real commands you can copy', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12.5 15h4.5"/>'],
    ['Your turn', 'A tiny task on your machine', '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="4"/>'],
    ['Exercise', 'Fill in the blank, get instant feedback', '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>'],
    ['Quiz & labs', 'Prove it, then build it', '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>']];
  const LOOP = ['Plan', 'Code', 'Build', 'Test', 'Release', 'Deploy', 'Operate', 'Monitor'];
  const WHAT = {
    title: 'One change, from laptop to users and back', nodes: [
      { id: 'dev', label: 'Amina', icon: 'user', x: 0, y: 1, sub: 'developer' }, { id: 'git', label: 'Git push', icon: 'git', x: 2, y: 1 },
      { id: 'ci', label: 'CI pipeline', icon: 'gear', x: 4, y: 1, sub: 'test + scan' }, { id: 'reg', label: 'Registry', icon: 'image', x: 6, y: 1 },
      { id: 'k8s', label: 'Cluster', icon: 'k8s', x: 8, y: 1 }, { id: 'users', label: 'Users', icon: 'users', x: 8, y: 3.4 },
      { id: 'mon', label: 'Monitoring', icon: 'chart', x: 4, y: 3.4 }, { id: 'bug', label: 'Failing test', icon: 'bug', x: 4, y: 0 }],
    edges: [{ from: 'dev', to: 'git' }, { from: 'git', to: 'ci' }, { from: 'ci', to: 'reg' }, { from: 'reg', to: 'k8s' }, { from: 'k8s', to: 'users' }, { from: 'users', to: 'mon', dashed: true }, { from: 'mon', to: 'dev', dashed: true }],
    steps: [
      { say: 'Amina fixes a bug on her laptop and pushes the commit to Git.', flow: [['dev', 'git']], glow: ['git'] },
      { say: 'The push wakes the CI pipeline. It builds, tests and scans the code automatically.', flow: [['git', 'ci']], glow: ['ci'] },
      { say: 'A test fails, so the pipeline stops. Nothing broken reaches users.', show: ['bug'], glow: ['bug'], badge: [{ node: 'ci', text: 'blocked' }] },
      { say: 'She fixes it and pushes again. Green. The pipeline publishes a versioned image.', hide: ['bug'], badge: [{ node: 'ci', text: 'passed' }], flow: [['ci', 'reg']], glow: ['reg'] },
      { say: 'The cluster rolls the new version out gradually, with zero downtime.', flow: [['reg', 'k8s'], ['k8s', 'users']], badge: [{ node: 'k8s', text: 'v1.4.2' }] },
      { say: 'Monitoring watches real traffic and feeds what it learns back to the team.', flow: [['users', 'mon'], ['mon', 'dev']], glow: ['mon'] },
      { say: 'That loop, small changes shipped safely and fast, is DevOps.', glow: ['dev', 'git', 'ci', 'reg', 'k8s', 'users', 'mon'] }]
  };
  function loopSVG() {
    const W = 620, H = 330, cx = W / 2, cy = 165, a = 230;
    const pt = t => { const s = Math.sin(t), c = Math.cos(t), d = 1 + s * s; return [cx + a * c / d, cy + a * s * c / d * 1.15]; };
    let d = ''; for (let i = 0; i <= 200; i++) { const [x, y] = pt(i / 200 * Math.PI * 2); d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
    const ts = [Math.PI * .78, Math.PI * .62, Math.PI * .5 - .0001, Math.PI * .38, Math.PI * .22, Math.PI * 1.78, Math.PI * 1.5, Math.PI * 1.22].map((t, i) => i < 4 ? Math.PI + (Math.PI - t) : t);
    const tt = [Math.PI * 1.14, Math.PI * 1.32, Math.PI * 1.68, Math.PI * 1.86, Math.PI * .14, Math.PI * .32, Math.PI * .68, Math.PI * .86];
    const lab = tt.map((t, i) => { const [x, y] = pt(t); const up = Math.sin(t) * Math.cos(t) < 0; return `<g data-t="${t}"><circle class="st" cx="${x}" cy="${y}" r="9"/><text x="${x}" y="${y + (up ? -20 : 32)}" text-anchor="middle">${LOOP[i]}</text></g>`; }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="The DevSecOps infinity loop: plan, code, build, test, release, deploy, operate, monitor, with security around all of it"><rect class="ring" x="10" y="14" width="${W - 20}" height="${H - 28}" rx="150"/><text class="sec" x="${cx}" y="26" text-anchor="middle">Sec</text><path class="lp" d="${d}"/><path class="lp2" d="${d}"/>${lab}<circle id="tok" r="11" fill="#9fe7ff" style="filter:drop-shadow(0 0 8px #5fd0ff)"/><text class="mid" x="${cx - 132}" y="${cy + 14}" text-anchor="middle">Dev</text><text class="mid" x="${cx + 132}" y="${cy + 14}" text-anchor="middle">Ops</text></svg>`;
  }
  function runLoop(box) {
    const svg = box.querySelector('svg'), tok = svg.querySelector('#tok'), path = svg.querySelector('.lp'), L = path.getTotalLength();
    const gs = [...svg.querySelectorAll('g[data-t]')].map(g => { const c = g.querySelector('circle'); return { g, x: +c.getAttribute('cx'), y: +c.getAttribute('cy') }; });
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; let t0 = performance.now();
    const f = now => { if (!document.body.contains(svg)) return; const u = ((now - t0) / 14000) % 1, p = path.getPointAtLength(u * L); tok.setAttribute('cx', p.x); tok.setAttribute('cy', p.y);
      gs.forEach(o => { const on = Math.hypot(o.x - p.x, o.y - p.y) < 34; o.g.querySelector('circle').classList.toggle('on', on); o.g.querySelector('text').classList.toggle('on', on); });
      if (!reduce) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  function home() {
    const P = IDX.reduce((s, m) => s + m.pages.length, 0), MO = IDX.reduce((s, m) => s + m.motions, 0), L = IDX.reduce((s, m) => s + m.labs, 0), Q = IDX.reduce((s, m) => s + m.qa, 0), E = IDX.reduce((s, m) => s + m.exercises, 0);
    const done = Object.keys(seen).length;
    const first = IDX[0];
    main.innerHTML = `<div class="hero"><div><h1>Pick a path. <em>Finish it.</em> Get certified.</h1>
      <p>A free study hub for DevOps, DevSecOps and AI engineering. Choose the path that fits your goal, or take the ultimate path that covers everything. Every path has short lessons that move, tasks, hands-on labs, sandbox simulators, exams and certificates.</p>
      <div class="btns"><a class="btn" href="#${done ? (Object.keys(seen).sort((a, b) => seen[b] - seen[a])[0]) : 'path/ultimate'}">${done ? 'Continue where you left off ❯' : 'Take the ultimate path ❯'}</a><button class="btn ghost" id="pickbtn" type="button">Choose a path</button><a class="btn ghost" href="#setup">Set up your toolbox</a></div></div>
      <div class="loop" id="loop">${loopSVG()}</div></div>
      ${window.Paths ? Paths.html() : ''}
      <div class="stats stats6"><div><b>${IDX.length}</b><span>modules</span></div><div><b>${P}</b><span>short pages</span></div><div><b>${MO}</b><span>animated diagrams</span></div><div><b>${E}</b><span>exercises</span></div><div><b>${L}</b><span>hands-on labs</span></div><div><b>${Q}</b><span>interview questions</span></div></div>
      <div class="sec-h"><h2>What is DevOps?</h2><small>Press play, or scroll and it plays itself</small></div>
      <p class="lead">Before DevOps, developers wrote code and threw it over a wall to an operations team who had to run it. Releases were rare, scary and slow. DevOps tears the wall down: one team owns the whole path from idea to production, and automation does the repetitive, error-prone parts.</p>
      <div id="what"></div>
      <div class="pillars"><div><b>Culture</b><span>Shared ownership, blameless postmortems, small batches.</span></div><div><b>Automation</b><span>Pipelines build, test, scan and deploy every change.</span></div><div><b>Measurement</b><span>Metrics, logs and traces tell you what is really happening.</span></div><div><b>Sharing</b><span>Code, docs and dashboards everyone can read and improve.</span></div></div>
      <div class="sec-h"><h2>How every page works</h2></div>
      <div class="how">${HOW.map(h => `<div><svg viewBox="0 0 24 24">${h[2]}</svg><b>${h[0]}</b><span>${h[1]}</span></div>`).join('')}</div>
      <div class="sec-h"><h2>All modules</h2><small>${IDX.length} modules · about ${IDX.reduce((s, m) => s + hours(m.time), 0)} hours</small></div>
      <div id="cur"></div>
      <div class="xband"><div><h2>Test yourself. Earn a certificate.</h2><p>Timed exams for every module and eight certificate exams, from DevOps Foundations to the AI-Native DevSecOps Engineer capstone. Each path page shows the ones that belong to it. Wrong answers explain themselves, and the results page tells you what to revisit.</p></div><div class="btns" style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="#exams">Take an exam ❯</a><a class="btn ghost" href="#certs">My certificates</a><a class="btn ghost" href="#sandbox">Try the sandbox</a><a class="btn ghost" href="#glossary">Glossary</a></div></div>
      <div class="cta-band"><div><h2>Free, open source, built in public</h2><p>Use it, share it, fix a typo, add a lab. If it helps you, a star on GitHub helps more people find it.</p></div><div class="btns" style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="${REPO}">★ Star on GitHub</a><a class="btn ghost" style="color:#e5f0f5;border-color:#384d5c" href="#setup">Install the tools</a></div></div>
      <div class="foot">Digital Study Hub · content from 30 books, a Security+ course and 140+ video lessons, rewritten in plain English. Lessons and code are free to use; see the licence in the repo.</div>`;
    const pb = $('#pickbtn'); if (pb) pb.onclick = () => { const el = $('#pick'); if (el) el.scrollIntoView({ behavior: 'smooth' }); };
    runLoop($('#loop'));
    motion($('#what'), WHAT);
    const cur = $('#cur'); let g0 = '';
    IDX.forEach(m => {
      if (m.group !== g0) { g0 = m.group; cur.insertAdjacentHTML('beforeend', `<div class="cur-g">${esc(g0)}</div>`); }
      const [d, n] = progress(m);
      cur.insertAdjacentHTML('beforeend', `<div class="mod"><div><h3><a href="#${m.id}">${esc(m.title)}</a></h3><p>${esc(m.summary)}</p>
        <details><summary>${m.pages.length} pages · ${m.labs} labs · quiz · video script</summary><ol>${m.pages.map(p => `<li><a href="#${m.id}/${p[0]}">${esc(p[1])}</a></li>`).join('')}</ol></details></div>
        <div class="meta">⏱ ${esc(m.time)}<br>${esc(m.level)}<div class="bar2"><div style="width:${n ? d / n * 100 : 0}%"></div></div></div></div>`);
    });
  }

  /* ---------- setup ---------- */
  const TOOLS = [
    ['Core', 'git, curl, jq, make, unzip, tree', 'Version control and everyday shell tools', '01-06', 'apt'],
    ['Core', 'VS Code', 'Editor with YAML, Docker and Terraform extensions', 'all', 'snap / download'],
    ['Containers', 'Docker Engine + Compose v2', 'Build and run containers', '08-09', 'Docker apt repo'],
    ['Containers', 'Trivy', 'Scan images, IaC and repos for vulnerabilities', '09, 29', 'Aqua apt repo'],
    ['Containers', 'hadolint', 'Lint Dockerfiles', '08', 'binary'],
    ['CI/CD', 'GitHub CLI (gh)', 'Repos, PRs and Actions from the terminal', '06, 11', 'GitHub apt repo'],
    ['CI/CD', 'act', 'Run GitHub Actions locally', '11', 'binary'],
    ['Kubernetes', 'kubectl', 'Talk to any Kubernetes cluster', '20-21', 'Kubernetes apt repo'],
    ['Kubernetes', 'kind', 'A real cluster inside Docker, free', '20-21', 'binary'],
    ['Kubernetes', 'Helm', 'Package manager for Kubernetes', '20', 'script'],
    ['Kubernetes', 'k9s', 'Terminal UI for clusters', '20', 'binary'],
    ['IaC', 'Terraform (or OpenTofu)', 'Provision cloud infrastructure as code', '17', 'HashiCorp apt repo'],
    ['IaC', 'Ansible', 'Configure servers with playbooks', '18', 'pipx'],
    ['Cloud', 'AWS CLI v2', 'Manage AWS from the terminal', '15', 'official zip'],
    ['Cloud', 'Azure CLI', 'Manage Azure', '16', 'Microsoft script'],
    ['Security', 'gitleaks', 'Stop secrets reaching Git', '06, 29, 33', 'release binary'],
    ['Security', 'Semgrep', 'Fast SAST rules for your code', '29, 32', 'pipx'],
    ['Security', 'Syft + Grype', 'Generate an SBOM and scan it', '34', 'Anchore install script'],
    ['Security', 'Cosign', 'Sign and verify container images', '34', 'release binary'],
    ['IaC', 'Checkov', 'Policy checks for Terraform, K8s and Dockerfiles', '17, 29, 36', 'pipx'],
    ['Observability', 'Prometheus + Grafana + Loki', 'A local monitoring stack (docker compose)', '23-24', 'setup/playground'],
    ['Observability', 'k6', 'Load testing and latency percentiles', '23-24, 47', 'k6 apt repo'],
    ['Python', 'Python venv: NumPy, pandas, scikit-learn, Matplotlib', 'Run the maths, ML and NLP examples', '50, 54, 56', 'pip in a venv'],
    ['AI-native', 'Ollama', 'Run local LLMs for the AI triage labs', '40-42', 'official script']];
  function setup() {
    main.innerHTML = `<article class="col" style="max-width:960px"><div class="crumb">Start here</div><h1>Set up your DevOps toolbox</h1>
    <p class="lead">One script installs the free tools this course uses on <b>Ubuntu 22.04/24.04</b> (or Ubuntu inside WSL2 on Windows). You won't need everything on day one: install the core tier now and add the rest when a module asks for it.</p>
    <div class="note"><b class="t">Before you run anything from the internet</b>Read it first. That's a DevOps habit worth building on day one. The script is short and commented, asks before each tier, and only uses official package sources.</div>
    <h2>1. Get the script</h2>
    <div class="md"><pre><code># download, read, then run
curl -fsSLO https://raw.githubusercontent.com/thesavvybyjude/devops-study-hub/main/setup/install-devops-toolbox.sh
less install-devops-toolbox.sh
bash install-devops-toolbox.sh            # asks tier by tier
bash install-devops-toolbox.sh --all      # everything, no questions
bash install-devops-toolbox.sh core k8s   # only the tiers you name</code></pre></div>
    <div class="dl"><a class="btn" href="setup/install-devops-toolbox.sh" download>Download install-devops-toolbox.sh</a><a class="btn ghost" href="setup/verify-toolbox.sh" download>Download verify-toolbox.sh</a><a class="btn ghost" href="setup/playground/docker-compose.yml" download>Monitoring playground (compose)</a></div>
    <h2>2. Check what you have</h2><div class="md"><pre><code>bash verify-toolbox.sh    # prints a ✓ or ✗ and the version for every tool</code></pre></div>
    <h2>3. What gets installed</h2><div class="md tool-t"><div class="tw"><table><thead><tr><th>Tier</th><th>Tool</th><th>What it's for</th><th>Modules</th><th>Source</th></tr></thead><tbody>${TOOLS.map(t => `<tr><td>${t[0]}</td><td><b>${esc(t[1])}</b></td><td>${esc(t[2])}</td><td>${t[3]}</td><td>${esc(t[4])}</td></tr>`).join('')}</tbody></table></div></div>
    <h2>Windows and macOS</h2><div class="md"><ul><li><b>Windows:</b> in PowerShell as admin run <code>wsl --install -d Ubuntu-24.04</code>, reboot, open Ubuntu, then run the script there. Install Docker Desktop with the WSL2 backend <i>or</i> let the script install Docker Engine inside WSL.</li><li><b>macOS:</b> install <a href="https://brew.sh">Homebrew</a>, then <code>brew install git jq gh kubectl kind helm k9s terraform ansible awscli azure-cli trivy gitleaks k6 hadolint</code> and Docker Desktop or Colima.</li><li><b>Low-spec laptop?</b> Core + Containers is enough for modules 1-12. Use a free cloud shell (GitHub Codespaces, Killercoda) for Kubernetes labs.</li></ul></div>
    <h2>The monitoring playground</h2><div class="md"><p>Modules 23-24 use a small local stack. From <code>setup/playground</code> run <code>docker compose up -d</code>, then open Grafana at <code>http://localhost:3000</code> (admin / admin, you'll be asked to change it) and Prometheus at <code>http://localhost:9090</code>.</p></div>
    <p><a class="btn" href="#${IDX[0].id}">Start module 1 ❯</a></p></article>`;
  }

  /* ---------- reference (all cheat sheets) ---------- */
  async function reference() {
    main.innerHTML = '<div class="col"><p>Loading every cheat sheet…</p></div>';
    const Ms = await allMods();
    main.innerHTML = `<article class="col" style="max-width:1000px"><div class="crumb">Reference</div><h1>Command reference</h1><p class="lead">Every module's cheat sheet in one place: the DevOps version of a tag reference. Type to filter rows across all of them.</p>
      <div class="filters"><input id="rf" placeholder="Filter, e.g. kubectl logs, terraform plan, chmod" aria-label="Filter commands"><select id="rm" aria-label="Filter by module"><option value="">All modules</option>${Ms.map(M => `<option value="${M.id}">${esc(M.title)}</option>`).join('')}</select></div><div id="refs"></div></article>`;
    const box = $('#refs');
    Ms.forEach(M => { const s = document.createElement('section'); s.dataset.id = M.id; s.innerHTML = `<h2><a href="#${M.id}/cheatsheet" style="color:inherit;text-decoration:none">${esc(M.title)}</a></h2>`; s.appendChild(md(M.cheat)); box.appendChild(s); });
    const f = () => { const q = $('#rf').value.toLowerCase(), mm = $('#rm').value;
      box.querySelectorAll('section').forEach(s => { let any = false; const okm = !mm || s.dataset.id === mm;
        s.querySelectorAll('tbody tr, li').forEach(r => { const hit = okm && (!q || r.textContent.toLowerCase().includes(q)); r.style.display = hit ? '' : 'none'; any = any || hit; });
        s.style.display = okm && (any || !q) ? '' : 'none'; }); };
    $('#rf').oninput = f; $('#rm').onchange = f;
  }

  /* ---------- labs, flashcards, library, search ---------- */
  async function labsPage() {
    main.innerHTML = '<div class="col"><p>Collecting labs…</p></div>'; const Ms = await allMods(); let n = 0, d = 0;
    const rows = Ms.map(M => `<h3>${esc(M.title)}</h3>` + M.labs.map((l, k) => { n++; const ok = !!labs[M.id + '#' + k]; if (ok) d++; return `<a href="#${M.id}/labs"><b>${ok ? '✓ ' : ''}${esc(l.h)}</b></a>`; }).join('')).join('');
    main.innerHTML = `<article class="col"><div class="crumb">Practice</div><h1>All labs</h1><p class="lead">${d} of ${n} labs done. Labs build on each other: by the end you've taken one app through the whole pipeline.</p><div class="list">${rows}</div></article>`;
  }
  async function cards() {
    main.innerHTML = '<div class="col"><p>Gathering interview questions…</p></div>'; const Ms = await allMods(); const C = [];
    Ms.forEach(M => M.qa.forEach(p => C.push([M.title, ...p])));
    let miss = store.get('dsh-miss', []), topic = 'All', pos = 0, flip = false, order = C.map((_, i) => i);
    main.innerHTML = `<article class="col" style="max-width:1000px"><div class="crumb">Practice</div><h1>Flashcards</h1><p class="lead">${C.length} interview questions from every module. Answer out loud, then flip.</p>
      <div class="fc"><button class="fcard" id="fcard" aria-live="polite"></button><div class="ctl"><select id="ft" aria-label="Topic"><option>All</option><option>Review again</option>${Ms.map(M => `<option>${esc(M.title)}</option>`).join('')}</select><button id="fp">◀ Previous</button><button id="fn">Next ▶</button><button id="fs">Shuffle</button><button id="fm">Mark "review again"</button><small id="fi"></small></div></div></article>`;
    const deck = () => order.filter(i => topic === 'All' || (topic === 'Review again' ? miss.includes(i) : C[i][0] === topic));
    const draw = () => { const d = deck(), el = $('#fcard'); if (!d.length) { el.innerHTML = '<span class="q">No cards here yet.</span>'; return; } pos = (pos + d.length) % d.length; const c = C[d[pos]];
      el.innerHTML = `<small>${esc(c[0])} · card ${pos + 1} of ${d.length}${miss.includes(d[pos]) ? ' · review again' : ''}</small><span class="q">${esc(c[1])}</span>${flip ? `<span class="a">${esc(c[2].replace(/[`*]/g, ''))}</span>` : '<small>Tap to flip</small>'}`; $('#fi').textContent = miss.length + ' marked for review'; };
    $('#fcard').onclick = () => { flip = !flip; draw(); }; $('#fn').onclick = () => { pos++; flip = false; draw(); }; $('#fp').onclick = () => { pos--; flip = false; draw(); };
    $('#fs').onclick = () => { order = order.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]); pos = 0; flip = false; draw(); };
    $('#fm').onclick = () => { const d = deck(); if (!d.length) return; const i = d[pos]; miss = miss.includes(i) ? miss.filter(x => x !== i) : [...miss, i]; store.set('dsh-miss', miss); draw(); };
    $('#ft').onchange = e => { topic = e.target.value; pos = 0; flip = false; draw(); }; draw();
  }
  async function library() {
    if (!LIB) { try { LIB = await (await fetch('data/library.json')).json(); } catch (e) { LIB = []; } }
    let k = 'All', f = '';
    main.innerHTML = `<article class="col" style="max-width:1000px"><div class="crumb">Reference</div><h1>Library</h1><p class="lead">The sources behind the course: ${LIB.filter(x => x.kind === 'book').length} books and ${LIB.filter(x => x.kind === 'video').length} videos. "Read" means it was studied end to end; "indexed" means only its outline was used. Everything here was rewritten in plain English, not copied.</p>
      <div class="filters">${['All', 'book', 'video'].map(x => `<button data-k="${x}" class="${x === 'All' ? 'on' : ''}">${x === 'All' ? 'All' : x + 's'}</button>`).join('')}<input id="lf" placeholder="Filter by title or topic"></div><div class="list" id="ll"></div></article>`;
    const draw = () => { $('#ll').innerHTML = LIB.filter(x => (k === 'All' || x.kind === k) && (!f || (x.title + ' ' + (x.tags || []).join(' ')).toLowerCase().includes(f))).map(x => `<div class="row"><b>${esc(x.title)}</b><small><span class="chip">${esc(x.kind)}</span> <span class="chip">${esc(x.status)}</span> ${esc((x.tags || []).slice(0, 5).join(', '))}${x.url ? ` · <a href="${esc(x.url)}" target="_blank" rel="noopener">watch</a>` : ''}</small></div>`).join(''); };
    main.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { k = b.dataset.k; main.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); draw(); }); $('#lf').oninput = e => { f = e.target.value.toLowerCase(); draw(); }; draw();
  }
  async function searchPage(q) {
    q = (q || '').trim(); if (!q) return home();
    main.innerHTML = '<div class="col"><p>Searching all modules…</p></div>'; const Ms = await allMods(), ql = q.toLowerCase(), hits = [];
    const look = (M, route, where, text) => { const t = text || '', i = t.toLowerCase().indexOf(ql); if (i >= 0) hits.push([M, route, where, t.slice(Math.max(0, i - 70), i + 110)]); return i >= 0; };
    Ms.forEach(M => {
      M.pages.forEach(p => { if (!look(M, M.id + '/' + p.slug, p.title, p.title + ' ' + p.concept + ' ' + p.body)) p.examples.some(e => look(M, M.id + '/' + p.slug, p.title + ' › ' + e.h, e.h + '\n' + e.md)); });
      M.labs.some(l => look(M, M.id + '/labs', 'Lab: ' + l.h, l.h + ' ' + l.md));
      M.qa.some(([a, b]) => look(M, M.id + '/interview', 'Interview: ' + a, a + ' ' + b));
      look(M, M.id + '/cheatsheet', 'Cheat sheet', M.cheat);
    });
    const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    main.innerHTML = `<article class="col"><h1>Results for “${esc(q)}”</h1><p>${hits.length} matches.</p><div class="list">${hits.slice(0, 150).map(([M, r, w, c]) => `<a href="#${r}"><b>${esc(short(M.title))} › ${esc(w)}</b><small>…${esc(c.replace(/[#*`>|]/g, ' ')).replace(re, x => `<mark>${x}</mark>`)}…</small></a>`).join('')}</div></article>`;
  }
  $('#sf').onsubmit = e => { e.preventDefault(); if (location.hash === '#search') route(); else location.hash = 'search'; };

  // keyboard users can scroll any wide code block
  new MutationObserver(() => main.querySelectorAll('pre:not([tabindex])').forEach(p => p.tabIndex = 0)).observe(main, { childList: true, subtree: true });
  boot();
  // Offline support on the real site only (https, not the artifact viewer or file previews)
  if ('serviceWorker' in navigator && location.protocol === 'https:' && /github\.io$/.test(location.hostname)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
})();
