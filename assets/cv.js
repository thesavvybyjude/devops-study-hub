/* Demo CV for every path.
   Route: #cv/<path id>   Data: data/cvs.json (from content/cvs.json, checked at build time)
   A sample to rewrite, never a claim: names are blank, numbers sit in [brackets], and each project names the modules that give you the proof. */
(function () {
  const D = () => window.DSH, ST = () => D().store;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tx = s => esc(s).replace(/\[([^\]]+)\]/g, '<mark>[$1]</mark>');
  let DATA = null;
  const ready = fetch('data/cvs.json').then(r => r.json()).then(d => { DATA = d; }).catch(() => { DATA = null; });
  const ul = a => `<ul>${a.map(x => `<li>${tx(x)}</li>`).join('')}</ul>`;
  const title = id => (((window.Exam && Exam.CERTS) || []).find(c => c.id === id) || { title: id }).title;

  function sheet(id) {
    const c = DATA && DATA.cvs[id], p = Paths._byId(id); if (!c || !p) return '';
    const certs = p.certs.slice(-3).map(x => `Digital Study Hub, ${title(x)} (self-assessed course certificate), [year]`).concat([DATA.vendor[id] || DATA.vendor.other]);
    return `<h2>[Your Name]</h2><p class="cv-r">${esc(c.role)}</p><p>${tx('[City, Country]  |  [email]  |  [phone]  |  github.com/[you]  |  linkedin.com/in/[you]')}</p>
      <h3>Summary</h3><p>${tx(c.summary)}</p>
      <h3>Skills</h3>${c.skills.map(([a, b]) => `<p><b>${esc(a)}:</b> ${esc(b)}</p>`).join('')}
      <h3>Projects</h3>${c.projects.map(q => `<h4>${esc(q.name)} <span>| ${esc(q.stack)} | github.com/[you]/[repo]</span></h4>${ul(q.bullets)}`).join('')}
      <h3>Experience</h3><h4>[Job title], [Company] <span>| [Month Year] to [Month Year]</span></h4>${ul(c.experience)}
      <h3>Education and certificates</h3><p>${tx('[Degree or diploma], [School], [Year]')}</p>${ul(certs)}`;
  }
  const mark = h => h.replace(/\[Your Name\]/, '<mark>[Your Name]</mark>').replace(/<h4>\[Job title\], \[Company\] <span>\| \[Month Year\] to \[Month Year\]/, '<h4><mark>[Job title], [Company]</mark> <span>| <mark>[Month Year] to [Month Year]</mark>').replace(/github\.com\/\[you\]\/\[repo\]/g, 'github.com/<mark>[you]/[repo]</mark>');

  /* the block at the end of every path page */
  function block(id) {
    if (!DATA || !DATA.cvs[id]) return '';
    return `<section class="pstage" id="demo-cv"><h2>Your CV at the end of this path</h2><p class="pd">A demo of the one-page CV this path leads to. Yellow parts are yours to fill in.</p><div class="cv">${mark(sheet(id))}</div><p><a class="btn" href="#cv/${id}">Edit this CV and print it ❯</a></p></section>`;
  }

  async function page(id) {
    const main = D().main; main.innerHTML = '<div class="col"><p>Loading…</p></div>'; await Paths.ready; await ready;
    const all = Paths.all(), p = Paths._byId(id) || Paths._byId(ST().get('dsh-path', '')) || all[0];
    if (!DATA || !p) { main.innerHTML = '<div class="col"><h1>Demo CVs</h1><p>Could not load the CVs.</p></div>'; return; }
    const key = 'dsh-cv-' + p.id, saved = ST().get(key, ''), c = DATA.cvs[p.id];
    document.title = p.title + ' demo CV · Digital Study Hub';
    main.innerHTML = `<article class="col cv-page" style="max-width:900px"><div class="crumb"><a href="#path/${p.id}">${esc(p.title)}</a> › Demo CV</div><h1>${esc(p.title)}: demo CV</h1>
      <p class="lead">What your CV can look like when you finish this path. Click the page and type to make it yours. Your version stays in this browser.</p>
      <div class="cur-f cv-tools"><label>Path <select id="vp">${all.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label><button class="btn" id="vpr">Print or save as PDF</button><button class="btn ghost" id="vtx">Copy as plain text</button><button class="btn ghost" id="vre">Start again from the demo</button></div>
      <div class="note cv-note"><b class="t">Keep only what is true</b>This is a sample, not a record. Delete any line you have not done, and put your own numbers in the brackets. If someone asks about a line, you should be able to open the repository and show it.</div>
      <div class="cv" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Your CV, editable" spellcheck="true">${mark(sheet(p.id))}</div>
      <h2>Where the proof comes from</h2><p>Each project on this CV is something you build in the hub.</p>
      <table class="cv-src"><thead><tr><th>On the CV</th><th>Build it here</th></tr></thead><tbody>${c.projects.map(q => `<tr><td>${esc(q.name)}</td><td>${q.mods.map(m => `<a href="#${m}/labs">${esc((D().IDX().find(x => x.id === m) || { title: m }).title)}</a>`).join('<br>')}</td></tr>`).join('')}</tbody></table>
      <h2>Five checks before you send it</h2><ol><li>One page, one column, no photo and no skill bars, so hiring software can read it.</li><li>The words in the job advert appear in your skills and bullets, where they are true.</li><li>Every bullet has an action, a tool and a result.</li><li>Every link opens, and each repository has a README.</li><li>No brackets left.</li></ol><p><a href="#career">Career and CV module</a> has the full method.</p></article>`;
    const $ = s => main.querySelector(s), cv = $('.cv'); if (saved) restore(cv, saved);
    cv.oninput = () => ST().set(key, snapshot(cv));
    cv.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
    $('#vp').onchange = e => { location.hash = '#cv/' + e.target.value; };
    $('#vre').onclick = () => { ST().set(key, ''); page(p.id); };
    $('#vtx').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(cv.innerText.replace(/\n{3,}/g, '\n\n')); b.textContent = 'Copied'; } catch (x) { b.textContent = 'Select the text and copy it'; } setTimeout(() => { b.textContent = 'Copy as plain text'; }, 1800); };
    $('#vpr').onclick = () => { document.body.classList.add('cv-only'); const t = document.title; document.title = 'CV'; addEventListener('afterprint', () => { document.body.classList.remove('cv-only'); document.title = t; }, { once: true }); setTimeout(() => window.print(), 60); };
  }
  /* saved as a small list of [tag, class, text] so nothing but text and known tags ever comes back out of storage */
  const OK = { H2: 1, H3: 1, H4: 1, P: 1, LI: 1, DIV: 1 };
  function snapshot(cv) { const out = []; [...cv.children].forEach(n => { if (n.tagName === 'UL') [...n.children].forEach(l => out.push(['LI', '', l.innerText])); else if (OK[n.tagName]) out.push([n.tagName, n.className === 'cv-r' ? 'cv-r' : '', n.innerText]); }); return JSON.stringify(out); }
  function restore(cv, s) {
    let L; try { L = JSON.parse(s); } catch (e) { return; } cv.textContent = ''; let u = null;
    L.forEach(([t, c, x]) => {
      if (!OK[t]) return; const n = document.createElement(t); if (c === 'cv-r') n.className = c; n.innerHTML = tx(x).replace(/\n/g, '<br>'); if (t === 'P') n.innerHTML = n.innerHTML.replace(/^([A-Z][^:<]{2,40}:)/, '<b>$1</b>');
      if (t === 'LI') { if (!u) { u = document.createElement('ul'); cv.appendChild(u); } u.appendChild(n); } else { u = null; cv.appendChild(n); }
    });
  }
  window.CV = { page, block, ready };
})();
