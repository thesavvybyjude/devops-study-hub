/* Hour-by-hour curriculum.
   Routes: #plan (your path, or the ultimate path)  #plan/<path id>
   Every module's stated hours are split into lessons, labs and checks, then packed into one-hour blocks.
   Reading time comes from the page length; what is left goes to practice and labs. Labs come right after the lessons they use. */
(function () {
  const D = () => window.DSH, ST = () => D().store;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hrs = t => Math.max(...(String(t).match(/\d+(\.\d+)?/g) || ['4']).map(Number));
  const KIND = { learn: 'Learn', lab: 'Lab', check: 'Check' };
  let LABS = null;

  /* one module -> ordered work items whose minutes add up to the module's stated hours */
  function items(m) {
    const T = hrs(m.time) * 60, n = m.pages.length, labs = LABS[m.id] || [], L = labs.length;
    const checks = [['Quiz', 15, m.id + '/quiz'], ['Review: cheat sheet, mistakes and flashcards', 20, m.id + '/cheatsheet'], ['Module exam', 25, 'exam/m-' + m.id]];
    const read = m.pages.reduce((s, p) => s + p[2], 0), left = Math.max(0, T - 60 - read);
    const lab = L ? Math.max(10, Math.round(left * .6 / L / 5) * 5) : 0, prac = Math.max(0, Math.floor((left - lab * L) / n));
    const out = []; let k = 0;
    m.pages.forEach((p, i) => {
      out.push({ k: 'learn', t: p[1], min: p[2] + prac, h: m.id + '/' + p[0] });
      while (k < L && (k + 1) * n / L <= i + 1.001) { out.push({ k: 'lab', t: labs[k], min: lab, h: m.id + '/labs' }); k++; }
    });
    const sum = out.reduce((s, x) => s + x.min, 0), diff = T - 60 - sum, last = [...out].reverse().find(x => x.k === (L ? 'lab' : 'learn'));
    if (last && last.min + diff >= 15) last.min += diff;
    checks.forEach(([t, min, h]) => out.push({ k: 'check', t, min, h }));
    return out;
  }
  /* work items -> hours of exactly 60 minutes; long items continue into the next hour */
  function hoursOf(list) {
    const H = [[]]; let room = 60, carry = 0;
    list.forEach(x => {
      let left = x.min + carry, part = 0; carry = 0;
      while (left > 0) {
        const cur = H[H.length - 1];
        // no scraps: a few spare minutes go to the item before or after, so no block starts or ends with a tiny piece
        if (room < 7 && left > room && cur.length && !part) { cur[cur.length - 1].min += room; left -= room; room = 60; H.push([]); continue; }
        const take = Math.min(left, room); cur.push({ ...x, min: take, part: part++ });
        left -= take; room -= take; if (!room) { H.push([]); room = 60; }
        if (left && left < 7) { carry = left; left = 0; }
      }
    });
    if (carry) { const l = H[H.length - 1].length ? H[H.length - 1] : H[H.length - 2]; l[l.length - 1].min += carry; }
    if (!H[H.length - 1].length) H.pop();
    return H;
  }
  const day = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const fmt = d => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  function build(p) {
    let h = 0; const idx = D().IDX();
    return p.stages.map(st => ({ t: st.t, d: st.d, mods: st.m.map(id => idx.find(m => m.id === id)).filter(Boolean).map(m => { const H = hoursOf(items(m)), from = h + 1; h += H.length; return { m, H, from, to: h }; }) }));
  }

  async function page(id) {
    const main = D().main; main.innerHTML = '<div class="col"><p>Loading…</p></div>';
    await Paths.ready;
    try { LABS = LABS || await (await fetch('data/labs.json')).json(); } catch (e) { LABS = {}; }
    const all = Paths.all(), p = Paths._byId(id) || Paths._byId(ST().get('dsh-path', '')) || Paths._byId('ultimate'); if (!p) return;
    document.title = p.title + ' curriculum · Digital Study Hub';
    const stages = build(p), total = stages.reduce((s, x) => s + x.mods.reduce((a, y) => a + y.H.length, 0), 0);
    const mods = stages.reduce((s, x) => s + x.mods.length, 0), count = k => stages.reduce((s, x) => s + x.mods.reduce((a, y) => a + (k === 'lab' ? (LABS[y.m.id] || []).length : y.m.pages.length), 0), 0);
    const h0 = ST().get('dsh-hpw', 8), opt = [3, 5, 7, 8, 10, 14, 15, 20, 25, 30, 40];
    main.innerHTML = `<article class="col" style="max-width:940px"><div class="crumb"><a href="#path/${p.id}">${esc(p.title)}</a> › Curriculum</div><h1>${esc(p.title)}: hour by hour</h1>
      <p class="lead">Every module, lesson, lab and exam in order, in blocks of one hour. Set your weekly hours and start date, then open a module to see what each hour holds.</p>
      <div class="cur-f"><label>Path <select id="cp">${all.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
        <label>Hours a week <select id="ch">${opt.concat(opt.includes(h0) ? [] : [h0]).sort((a, b) => a - b).map(v => `<option ${v === h0 ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>Start date <input type="date" id="cd" value="${esc(ST().get('dsh-start', iso(new Date())))}"></label>
        <button class="btn" id="cpr">Print or save as PDF</button><button class="btn ghost" id="ccsv">Download for Excel or Sheets</button></div>
      <div id="cur"></div>
      <p class="hint">Hours are estimates. Each module's hours are split into reading (from the length of the page), typing the examples yourself, labs and checks. Move faster where you can already pass the quiz.</p></article>`;
    const $ = s => main.querySelector(s), box = $('#cur');
    const when = h => { const w = Math.ceil(h / +$('#ch').value), v = $('#cd').value, s = v ? new Date(v + 'T00:00') : new Date(); return { w, a: day(s, (w - 1) * 7), b: day(s, w * 7 - 1) }; };
    const draw = () => {
      ST().set('dsh-hpw', +$('#ch').value); ST().set('dsh-start', $('#cd').value);
      const open = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.id)), first = !box.children.length, end = when(total);
      box.innerHTML = `<div class="cur-sum"><div><b>${total} hours</b>in total</div><div><b>${end.w} weeks</b>at ${$('#ch').value} hours a week</div><div><b>${fmt(end.b)}</b>finish date</div><div><b>${mods} modules</b>${count('learn')} lessons, ${count('lab')} labs</div></div>` +
        stages.map(st => `<h2 class="cur-st">${esc(st.t)}</h2><p>${esc(st.d)}</p>${st.mods.map(x => { const a = when(x.from), b = when(x.to); return `<details class="cur-m" data-id="${x.m.id}" ${open.has(x.m.id) || (first && x.from === 1) ? 'open' : ''}><summary><b>${esc(x.m.title)}</b><span>Hours ${x.from} to ${x.to}, week ${a.w}${b.w > a.w ? ' to ' + b.w : ''}</span><small>${x.H.length} hours, ${fmt(a.a)} to ${fmt(b.b)}. ${x.m.pages.length} lessons, ${(LABS[x.m.id] || []).length} labs, quiz and exam.</small></summary><div class="cur-b"></div></details>`; }).join('')}`).join('');
      box.querySelectorAll('.cur-m').forEach(d => { d.addEventListener('toggle', () => fill(d)); if (d.open) fill(d); });
    };
    const find = id => { for (const s of stages) for (const x of s.mods) if (x.m.id === id) return x; };
    const fill = d => {
      const b = d.querySelector('.cur-b'); if (b.children.length || !d.open) return; const x = find(d.dataset.id);
      b.innerHTML = `<table class="cur-t"><thead><tr><th>Hour</th><th>What you do</th></tr></thead><tbody>${x.H.map((h, i) => `<tr><td>${x.from + i}</td><td><ul>${h.map(q => `<li><em class="k-${q.k}">${KIND[q.k]}</em><span><a href="#${q.h}">${esc(q.t)}</a>${q.part ? ', continued' : ''}</span><i>${q.min} min</i></li>`).join('')}</ul></td></tr>`).join('')}</tbody></table>`;
    };
    $('#cp').onchange = e => { location.hash = '#plan/' + e.target.value; };
    $('#ch').onchange = draw; $('#cd').onchange = draw;
    $('#cpr').onclick = () => { box.querySelectorAll('.cur-m').forEach(d => { d.open = true; fill(d); }); setTimeout(() => window.print(), 60); };
    $('#ccsv').onclick = () => {
      const q = v => `"${String(v).replace(/"/g, '""')}"`, rows = [['Hour', 'Week', 'Week starts', 'Stage', 'Module', 'Type', 'What you do', 'Minutes', 'Done']];
      stages.forEach(st => st.mods.forEach(x => x.H.forEach((h, i) => h.forEach(it => { const w = when(x.from + i); rows.push([x.from + i, w.w, iso(w.a), st.t, x.m.title, KIND[it.k], it.t + (it.part ? ' (continued)' : ''), it.min, '']); }))));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = `curriculum-${p.id}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    draw();
  }
  window.Planner = { page, _items: items, _hours: hoursOf };
})();
