/* Motion diagrams: a tiny storyboard engine.
   A spec has nodes on an 8x4 grid, optional groups and edges, and steps.
   Each step has a caption ("say") plus show / hide / flow / glow / badge / set.
   Captions double as narration. Renders SVG, plays itself when scrolled into view,
   and switches to a portrait layout on narrow screens. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const I = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><circle cx="17.5" cy="7.5" r="2.5"/><path d="M17.5 13.5c2.6 0 4.5 1.4 4.5 4"/>',
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12.5 15h4.5"/>',
    git: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="12" r="2.5"/><path d="M6 8.5v7M15.5 12H11c-2.8 0-5-1.6-5-3.5"/>',
    branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="7" r="2"/><path d="M6 7v10M18 9c0 5-12 3.5-12 8"/>',
    server: '<rect x="4" y="3" width="16" height="7.5" rx="1.5"/><rect x="4" y="13.5" width="16" height="7.5" rx="1.5"/><circle cx="8" cy="6.75" r=".8"/><circle cx="8" cy="17.25" r=".8"/>',
    container: '<path d="M3 8l3-3h12l3 3v11H3z"/><path d="M7 8v11M11 8v11M15 8v11M3 8h18"/>',
    image: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5M3 16.5l9 5 9-5"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    cloud: '<path d="M7 18h10.5a4 4 0 0 0 .4-8A6 6 0 0 0 6.4 11.4 3.4 3.4 0 0 0 7 18z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.2 3.2 14.8 0 18M12 3c-3.2 3.2-3.2 14.8 0 18"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    key: '<circle cx="7.5" cy="15.5" r="4"/><path d="M10.5 12.5L19 4M15.5 7.5l2.5 2.5M18 5l2 2"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    bug: '<rect x="8" y="8" width="8" height="12" rx="4"/><path d="M12 8V5.5M9.5 5l1.5 2M14.5 5L13 7M4 13h4M16 13h4M5 18l3-1.2M19 18l-3-1.2M5 8.5l3 1.5M19 8.5L16 10"/>',
    gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    chart: '<path d="M4 20V4M4 20h16M8.5 16v-4M12.5 16V8M16.5 16v-6"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    box: '<path d="M12 3l9 4.5v9L12 21l-9-4.5v-9z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>',
    k8s: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 9.5V3.5M14.4 11.2l5.7-1.9M13.5 14l3.5 4.9M10.5 14L7 18.9M9.6 11.2L3.9 9.3"/>',
    pod: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="3"/>',
    lb: '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18.5" r="2.2"/><circle cx="12" cy="18.5" r="2.2"/><circle cx="19" cy="18.5" r="2.2"/><path d="M12 7.2v9M12 10l-6.2 6.5M12 10l6.2 6.5"/>',
    net: '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="19" r="2.2"/><path d="M12 7.2V12M12 12l-5.4 5.4M12 12l5.4 5.4M7.2 19h9.6"/>',
    disk: '<path d="M3 13l3-8h12l3 8v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 13h18"/><circle cx="17" cy="16.5" r=".9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    cross: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    robot: '<rect x="5" y="8" width="14" height="11" rx="2.5"/><path d="M12 8V4.5"/><circle cx="12" cy="3.5" r="1"/><circle cx="9.5" cy="13" r="1.2"/><circle cx="14.5" cy="13" r="1.2"/><path d="M9.5 16.5h5"/>',
    queue: '<rect x="2.5" y="8" width="5" height="8" rx="1"/><rect x="9.5" y="8" width="5" height="8" rx="1"/><rect x="16.5" y="8" width="5" height="8" rx="1"/>',
    fire: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3 0-5 1-8z"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    dollar: '<circle cx="12" cy="12" r="9"/><path d="M15 9.2c-.5-1-1.6-1.7-3-1.7-1.9 0-3 1-3 2.2 0 3 6 1.8 6 4.8 0 1.3-1.2 2.3-3 2.3-1.5 0-2.6-.6-3.1-1.6M12 6v1.5M12 16.8v1.4"/>'
  };
  const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function Motion(host, spec) {
    this.spec = spec; this.k = 0; this.playing = false; this.timer = 0; this.run = 0;
    const fig = document.createElement('figure'); fig.className = 'mo';
    fig.innerHTML = `<div class="mo-top"><span class="mo-tag">Animated diagram</span><b>${esc(spec.title || '')}</b></div>
      <div class="mo-stage"></div><figcaption class="mo-cap" aria-live="polite"></figcaption>
      <div class="mo-ctl"><button class="mo-prev" aria-label="Previous step">◀</button><button class="mo-play" aria-label="Play">▶ Play</button><button class="mo-next" aria-label="Next step">▶</button><span class="mo-dots"></span><button class="mo-re" aria-label="Replay from the start">↺ Replay</button></div>`;
    host.appendChild(fig); this.fig = fig;
    this.stage = fig.querySelector('.mo-stage'); this.cap = fig.querySelector('.mo-cap');
    const dots = fig.querySelector('.mo-dots');
    (spec.steps || []).forEach((s, i) => { const b = document.createElement('button'); b.className = 'mo-dot'; b.setAttribute('aria-label', 'Step ' + (i + 1)); b.onclick = () => { this.pause(); this.go(i); }; dots.appendChild(b); });
    fig.querySelector('.mo-prev').onclick = () => { this.pause(); this.go(Math.max(0, this.k - 1)); };
    fig.querySelector('.mo-next').onclick = () => { this.pause(); this.go(Math.min(this.steps() - 1, this.k + 1)); };
    fig.querySelector('.mo-play').onclick = () => this.playing ? this.pause() : this.play();
    fig.querySelector('.mo-re').onclick = () => { this.go(0); this.play(); };
    this.portrait = null; this.layout();
    this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(this.stage);
    this.go(0, true);
    if (!reduce && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting && !this.started) { this.started = true; this.play(); } else if (!e.isIntersecting && this.playing) this.pause(); }); }, { threshold: .45 });
      io.observe(fig);
    }
  }
  Motion.prototype.steps = function () { return (this.spec.steps || []).length; };
  Motion.prototype.layout = function () {
    const w = this.stage.clientWidth || 800, portrait = w < 560;
    if (portrait === this.portrait) return; this.portrait = portrait; this.draw(); this.apply(this.k, true);
  };
  Motion.prototype.pos = function (n) {
    return this.portrait ? { x: 95 + (+n.y) * 160, y: 70 + (+n.x) * 118 } : { x: 95 + (+n.x) * 120, y: 58 + (+n.y) * 94 };
  };
  Motion.prototype.draw = function () {
    const s = this.spec, P = this.portrait, W = P ? 830 : 1150, H = P ? 1080 : 500;
    const nw = P ? 150 : 152, nh = P ? 92 : 80, fs = P ? 19 : 15;
    this.nw = nw; this.nh = nh;
    this.stage.innerHTML = '';
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': s.title || 'Animated diagram' }, this.stage);
    const defs = el('defs', {}, svg);
    const mk = el('marker', { id: 'ar' + (this.uid = Math.random().toString(36).slice(2, 7)), viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0 0L10 5L0 10z', class: 'mo-arrowhead' }, mk);
    const flt = el('filter', { id: 'gl' + this.uid, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
    el('feGaussianBlur', { stdDeviation: 4, result: 'b' }, flt); const fm = el('feMerge', {}, flt); el('feMergeNode', { in: 'b' }, fm); el('feMergeNode', { in: 'SourceGraphic' }, fm);
    // background dot grid
    const pat = el('pattern', { id: 'dg' + this.uid, width: 24, height: 24, patternUnits: 'userSpaceOnUse' }, defs); el('circle', { cx: 2, cy: 2, r: 1.2, class: 'mo-gridDot' }, pat);
    el('rect', { x: 0, y: 0, width: W, height: H, fill: `url(#dg${this.uid})` }, svg);
    const byId = {}; (s.nodes || []).forEach(n => byId[n.id] = n); this.byId = byId;
    // groups
    const gG = el('g', { class: 'mo-groups' }, svg);
    (s.groups || []).forEach(g => {
      const ps = (g.nodes || []).filter(i => byId[i]).map(i => this.pos(byId[i])); if (!ps.length) return;
      const x1 = Math.min(...ps.map(p => p.x)) - nw / 2 - 18, x2 = Math.max(...ps.map(p => p.x)) + nw / 2 + 18;
      const y1 = Math.min(...ps.map(p => p.y)) - nh / 2 - 30, y2 = Math.max(...ps.map(p => p.y)) + nh / 2 + 14;
      el('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, rx: 14, class: 'mo-group' }, gG);
      const t = el('text', { x: x1 + 14, y: y1 + 19, class: 'mo-glabel', 'font-size': fs - 2 }, gG); t.textContent = g.label || '';
    });
    // edges
    const eG = el('g', { class: 'mo-edges' }, svg); this.edges = [];
    (s.edges || []).forEach(e => {
      const a = byId[e.from], b = byId[e.to]; if (!a || !b) return;
      const [p, q] = this.clip(this.pos(a), this.pos(b));
      const g = el('g', { class: 'mo-edge' + (e.dashed ? ' dashed' : '') }, eG);
      el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, 'marker-end': `url(#ar${this.uid})` }, g);
      if (e.label) { const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2; const t = el('text', { x: mx, y: my - 7, 'text-anchor': 'middle', class: 'mo-elabel', 'font-size': fs - 3 }, g); t.textContent = e.label; }
      this.edges.push({ e, g });
    });
    // nodes
    const nG = el('g', { class: 'mo-nodes' }, svg); this.nodes = {};
    (s.nodes || []).forEach(n => {
      const p = this.pos(n);
      const g = el('g', { class: 'mo-node', transform: `translate(${p.x} ${p.y})` }, nG);
      const inner = el('g', { class: 'mo-in' }, g);
      el('rect', { x: -nw / 2, y: -nh / 2, width: nw, height: nh, rx: 12, class: 'mo-box' }, inner);
      const ic = el('svg', { x: -14, y: -nh / 2 + 9, width: 28, height: 28, viewBox: '0 0 24 24', class: 'mo-icon' }, inner);
      ic.innerHTML = I[n.icon] || I.box;
      const t = el('text', { x: 0, y: n.sub ? nh / 2 - 26 : nh / 2 - 16, 'text-anchor': 'middle', class: 'mo-label', 'font-size': fs }, inner); t.textContent = n.label || n.id;
      let st = null; if (n.sub) { st = el('text', { x: 0, y: nh / 2 - 9, 'text-anchor': 'middle', class: 'mo-sub', 'font-size': fs - 4 }, inner); st.textContent = n.sub; }
      const bd = el('g', { class: 'mo-badge', transform: `translate(0 ${-nh / 2 - 16})` }, g);
      el('rect', { x: -40, y: -14, width: 80, height: 26, rx: 13 }, bd); el('text', { x: 0, y: 4, 'text-anchor': 'middle', 'font-size': fs - 3 }, bd);
      this.nodes[n.id] = { g, t, bd, base: n.label || n.id };
    });
    this.tokG = el('g', { class: 'mo-tokens' }, svg); this.svg = svg; this.W = W; this.H = H;
    // crop the canvas to the content (+ room for badges), keeping a sensible minimum size
    try {
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      [gG, eG, nG].forEach(g => { if (!g.childNodes.length) return; const b = g.getBBox(); x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.width); y2 = Math.max(y2, b.y + b.height); });
      if (isFinite(x1)) {
        const pad = 26, minW = P ? 520 : 760, minH = P ? 360 : 260;
        x1 -= pad; y1 -= pad + 34; x2 += pad; y2 += pad;
        if (x2 - x1 < minW) { const c = (x1 + x2) / 2; x1 = c - minW / 2; x2 = c + minW / 2; }
        if (y2 - y1 < minH) { const c = (y1 + y2) / 2; y1 = c - minH / 2; y2 = c + minH / 2; }
        svg.setAttribute('viewBox', `${x1} ${y1} ${x2 - x1} ${y2 - y1}`);
        const bg = svg.querySelector('rect'); bg.setAttribute('x', x1); bg.setAttribute('y', y1); bg.setAttribute('width', x2 - x1); bg.setAttribute('height', y2 - y1);
      }
    } catch (e) { }
  };
  Motion.prototype.clip = function (p, q) {
    const dx = q.x - p.x, dy = q.y - p.y, hw = this.nw / 2 + 6, hh = this.nh / 2 + 6;
    const f = t => { const sx = Math.abs(dx) > 1e-6 ? hw / Math.abs(dx) : Infinity, sy = Math.abs(dy) > 1e-6 ? hh / Math.abs(dy) : Infinity; return Math.min(sx, sy); };
    const k = f(); return [{ x: p.x + dx * k, y: p.y + dy * k }, { x: q.x - dx * k, y: q.y - dy * k }];
  };
  Motion.prototype.state = function (k) {
    const st = this.spec.steps || [], vis = {}, label = {}, badge = {};
    const shown = new Set(); st.forEach(s => (s.show || []).forEach(i => shown.add(i)));
    (this.spec.nodes || []).forEach(n => vis[n.id] = !shown.has(n.id));
    for (let i = 0; i <= k && i < st.length; i++) {
      const s = st[i];
      (s.show || []).forEach(x => vis[x] = true); (s.hide || []).forEach(x => vis[x] = false);
      (s.set || []).forEach(x => label[x.node] = x.label); (s.badge || []).forEach(x => badge[x.node] = x.text);
    }
    return { vis, label, badge };
  };
  Motion.prototype.apply = function (k, quiet) {
    if (!this.nodes) return;
    const s = (this.spec.steps || [])[k] || {}, S = this.state(k);
    for (const id in this.nodes) {
      const N = this.nodes[id];
      N.g.classList.toggle('hid', !S.vis[id]);
      N.g.classList.toggle('glow', (s.glow || []).includes(id));
      const lab = S.label[id] ?? N.base; if (N.t.textContent !== lab) { N.t.textContent = lab; if (!quiet) { N.g.classList.remove('pop'); void N.g.getBBox(); N.g.classList.add('pop'); } }
      const b = S.badge[id];
      if (b) { const tx = N.bd.querySelector('text'); tx.textContent = b; const w = Math.max(56, b.length * 8.6 + 26); const r = N.bd.querySelector('rect'); r.setAttribute('x', -w / 2); r.setAttribute('width', w); N.bd.classList.add('on'); }
      else N.bd.classList.remove('on');
    }
    this.edges.forEach(({ e, g }) => {
      g.classList.toggle('hid', !(S.vis[e.from] && S.vis[e.to]));
      g.classList.toggle('hot', (s.flow || []).some(f => (f[0] === e.from && f[1] === e.to) || (f[0] === e.to && f[1] === e.from)));
    });
    this.cap.innerHTML = `<span class="mo-n">${k + 1}/${this.steps()}</span> ${esc(s.say || '')}`;
    this.fig.querySelectorAll('.mo-dot').forEach((d, i) => d.classList.toggle('on', i === k));
    this.flows(s.flow || []);
  };
  Motion.prototype.flows = function (list) {
    const run = ++this.run; this.tokG.innerHTML = '';
    if (!list.length || reduce) return;
    const pairs = list.map(f => [this.byId[f[0]], this.byId[f[1]]]).filter(p => p[0] && p[1]);
    const go = i => {
      if (run !== this.run) return;
      if (i >= pairs.length) { setTimeout(() => go(0), 650); return; }
      const a = this.pos(pairs[i][0]), b = this.pos(pairs[i][1]);
      const c = el('circle', { r: 8, class: 'mo-token', filter: `url(#gl${this.uid})` }, this.tokG);
      const t0 = performance.now(), dur = 850;
      const tick = t => {
        if (run !== this.run) { c.remove(); return; }
        let u = Math.min(1, (t - t0) / dur); const e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        c.setAttribute('cx', a.x + (b.x - a.x) * e); c.setAttribute('cy', a.y + (b.y - a.y) * e);
        if (u < 1) requestAnimationFrame(tick); else { c.remove(); const n = this.nodes[pairs[i][1].id]; if (n) { n.g.classList.remove('hit'); void n.g.getBBox(); n.g.classList.add('hit'); } go(i + 1); }
      };
      requestAnimationFrame(tick);
    };
    go(0);
  };
  Motion.prototype.go = function (k, quiet) { this.k = k; this.apply(k, quiet); };
  Motion.prototype.dur = function () { const s = (this.spec.steps || [])[this.k] || {}; return Math.max(2800, 1100 + (s.say || '').length * 52 + (s.flow || []).length * 500); };
  Motion.prototype.play = function () {
    if (this.k >= this.steps() - 1) this.go(0);
    this.playing = true; this.fig.querySelector('.mo-play').textContent = '❚❚ Pause'; this.fig.classList.add('playing');
    clearTimeout(this.timer);
    const next = () => { this.timer = setTimeout(() => { if (!this.playing) return; if (this.k >= this.steps() - 1) { this.pause(); return; } this.go(this.k + 1); next(); }, this.dur()); };
    next();
  };
  Motion.prototype.pause = function () { this.playing = false; clearTimeout(this.timer); this.fig.querySelector('.mo-play').textContent = '▶ Play'; this.fig.classList.remove('playing'); };

  window.MotionDiagram = { mount: (host, spec) => new Motion(host, spec), icons: I };
})();
