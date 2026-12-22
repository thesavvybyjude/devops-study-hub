/* Motion diagrams: a tiny storyboard engine.
   A spec has nodes on an 8x4 grid, optional groups and edges, and steps.
   Each step has a caption ("say") plus show / hide / flow / glow / badge / set.
   Captions double as narration. Renders SVG and plays itself when scrolled into view.
   The grid only gives the ORDER of nodes. The engine sets the real spacing: columns and rows
   move apart until no cards overlap, then the picture fills the stage, so text keeps its size
   on a phone. Arrows try several routes and take the one that crosses the fewest cards.
   Card colour shows what a thing is: see FAM. */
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
  I.img = I.image; I.copy = I.doc; I.brain = I.robot;
  // what each icon stands for -> colour family (CSS: .f-*)
  const FAM = {
    people: 'user users laptop dollar', code: 'code terminal git branch doc copy', run: 'server container image img pod k8s box gear',
    net: 'cloud globe lb net queue', data: 'db disk chart eye clock', safe: 'lock key shield check', risk: 'bug fire cross bell', ai: 'robot brain'
  };
  const famOf = {}; for (const f in FAM) FAM[f].split(' ').forEach(i => famOf[i] = f);
  const SANS = '"Schibsted Grotesk",system-ui,sans-serif';
  const cx2d = document.createElement('canvas').getContext('2d');
  const textW = (t, px, w = 700) => { if (!cx2d) return t.length * px * .56; cx2d.font = `${w} ${px}px ${SANS}`; return cx2d.measureText(t).width; };
  function wrap(t, px, max) {
    const out = []; let cur = '';
    for (const w of String(t).split(/\s+/)) {
      const nx = cur ? cur + ' ' + w : w;
      if (cur && textW(nx, px) > max) { out.push(cur); cur = w; } else cur = nx;
    }
    if (cur) out.push(cur); return out;
  }
  const BTN = { prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3.4"/>', re: '<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5"/>' };
  const bi = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${BTN[n]}</svg>`;
  const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function Motion(host, spec) {
    this.spec = spec; this.k = 0; this.playing = false; this.timer = 0; this.run = 0;
    const fig = document.createElement('figure'); fig.className = 'mo';
    fig.innerHTML = `<div class="mo-top"><b>${esc(spec.title || '')}</b></div>
      <div class="mo-stage"></div><figcaption class="mo-cap" aria-live="polite"></figcaption>
      <div class="mo-dots"></div>
      <div class="mo-ctl"><button class="mo-play"></button><span class="mo-n"></span><button class="mo-prev" aria-label="Previous step">${bi('prev')}</button><button class="mo-next" aria-label="Next step">${bi('next')}</button></div>`;
    host.appendChild(fig); this.fig = fig;
    this.stage = fig.querySelector('.mo-stage'); this.cap = fig.querySelector('.mo-cap');
    const dots = fig.querySelector('.mo-dots');
    (spec.steps || []).forEach((s, i) => { const b = document.createElement('button'); b.className = 'mo-dot'; b.innerHTML = '<i></i>'; b.setAttribute('aria-label', 'Step ' + (i + 1)); b.onclick = () => { this.pause(); this.go(i); }; dots.appendChild(b); });
    fig.querySelector('.mo-prev').onclick = () => { this.pause(); this.go(Math.max(0, this.k - 1)); };
    fig.querySelector('.mo-next').onclick = () => { this.pause(); this.go(Math.min(this.steps() - 1, this.k + 1)); };
    fig.querySelector('.mo-play').onclick = () => this.playing ? this.pause() : this.play();
    this.portrait = null; this.layout();
    this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(this.stage);
    this.go(0, true); this.label();
    // text is measured to wrap it, so measure again once the web font is in
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { this.draw(); this.apply(this.k, true); });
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
  Motion.prototype.pos = function (n) { return this.xy[n.id]; };

  /* Turn grid order into real positions. Main axis = left to right on wide screens, top to bottom on phones. */
  Motion.prototype.place = function (tight, pairs) {
    const s = this.spec, P = this.portrait, N = pairs || s.nodes || [], rows = new Set(N.map(n => +n.y)).size;
    this.wide = P && rows === 1 && !tight;                                    // one column on a phone: wide cards, icon on the left
    this.side = P && !tight;                                        // icon beside the text (phones) or above it
    const fs = this.fs = tight ? (P ? 13.5 : 15) : P ? 14.5 : 16, lh = this.lh = fs * 1.2, sfs = this.sfs = P ? 12.5 : 13;
    const nw = this.nw = tight ? (P ? 108 : 142) : this.wide ? 262 : P ? 158 : 164, tw = this.tw = this.side ? nw - 60 : nw - (P ? 12 : 22);
    const sets = {}; (s.steps || []).forEach(t => (t.set || []).forEach(x => (sets[x.node] = sets[x.node] || []).push(x.label)));
    let lines = 1, sub = 0;
    N.forEach(n => { [n.label || n.id, ...(sets[n.id] || [])].forEach(t => { lines = Math.max(lines, wrap(t, fs, tw).length); }); if (n.sub) sub = 1; });
    const text = lines * lh + sub * (sfs + 5);
    const nh = this.nh = this.side ? Math.max(56, text + 20) : 34 + 12 + 10 + text + 12;
    const gOf = {}; (s.groups || []).forEach((g, i) => (g.nodes || []).forEach(x => gOf[x] = i));
    const differ = (a, b) => (s.groups || []).length && gOf[a.id] !== gOf[b.id];
    const named = (a, b) => (s.edges || []).find(e => e.label && ((e.from === a.id && e.to === b.id) || (e.from === b.id && e.to === a.id)));
    const badges = (s.steps || []).some(t => (t.badge || []).length), gt = this.gt = badges ? 50 : 34, dg = P ? 18 : 30;
    // horizontal key / vertical key of a node on this screen shape
    const hk = n => P ? +n.y : +n.x, vk = n => P ? +n.x : +n.y;
    const H = {}, V = {}, hs = [...new Set(N.map(hk))].sort((a, b) => a - b), vs = [...new Set(N.map(vk))].sort((a, b) => a - b);
    const near = .8;
    hs.forEach((h, i) => {
      let x = 0;
      for (let j = 0; j < i; j++) {
        let gap = j === i - 1 ? (P ? 62 : 96) : 0;
        N.forEach(a => N.forEach(b => { if (hk(a) === hs[j] && hk(b) === h && (Math.abs(vk(a) - vk(b)) < near || differ(a, b))) { const e = named(a, b); gap = Math.max(gap, nw + (e && !P ? textW(e.label, 13) + 46 : P ? 14 : tight ? 40 : 52) + (differ(a, b) ? dg : 0)); } }));
        x = Math.max(x, H[hs[j]] + gap);
      }
      H[h] = x;
    });
    // too wide for readable text: once more with narrower cards
    const span = H[hs[hs.length - 1]] || 0; if (!tight && span + nw > (P ? 372 : 880)) return this.place(true);
    // four or more side by side on a phone: two columns, in reading order, each group on its own rows
    if (P && !pairs && span + nw > 420) {
      let i = -1, was; const go = n => gOf[n.id] ?? -1;
      return this.place(false, [...N].sort((a, b) => go(a) - go(b) || a.x - b.x || a.y - b.y).map(n => { i++; if (go(n) !== was) { i += i % 2; was = go(n); } return { ...n, x: i >> 1, y: i % 2 }; }));
    }
    // stretch short pictures so they use the width
    const want = (P ? 344 : 760) - nw;
    if (span > 0 && span < want) { const k = Math.min(want / span, 2.2); hs.forEach(h => H[h] *= k); }
    vs.forEach((v, i) => {
      let y = 0;
      for (let j = 0; j < i; j++) {
        let gap = j === i - 1 ? (P ? 44 : 60) : 0;
        N.forEach(a => N.forEach(b => {
          if (vk(a) !== vs[j] || vk(b) !== v) return;
          const over = Math.abs(H[hk(a)] - H[hk(b)]) < nw + 12, same = P && Math.abs(vk(a) - vk(b)) < near;
          if (over) gap = Math.max(gap, nh + (P ? 38 : 50) + (badges ? 14 : 0) + (named(a, b) ? 12 : 0) + (differ(a, b) ? gt : 0));
          else if (same) gap = Math.max(gap, 0);
        }));
        y = Math.max(y, V[vs[j]] + gap);
      }
      V[v] = y;
    });
    this.xy = {}; N.forEach(n => { this.xy[n.id] = { x: H[hk(n)], y: V[vk(n)] }; });
  };

  /* Possible arrow routes between two cards; the one that crosses the fewest other cards wins. */
  Motion.prototype.route = function (e, twin) {
    const a = this.xy[e.from], b = this.xy[e.to], w = this.nw / 2, h = this.nh / 2, g = 5, dx = b.x - a.x, dy = b.y - a.y;
    const o = twin ? (e.from < e.to ? 9 : -9) : 0, C = [], sx = Math.sign(dx) || 1, sy = Math.sign(dy) || 1;
    const f = v => v.toFixed(1), push = (pts, bias) => C.push({ pts, bias });
    // arrive and leave on the half that faces the other card, so two arrows do not share one point
    const py = sy * Math.min(h * .36, Math.abs(dy) * .3), px = sx * Math.min(w * .4, Math.abs(dx) * .3);
    if (Math.abs(dx) > this.nw + 24) {                               // leave from the side, arrive at the side
      const x1 = a.x + sx * (w + g), x2 = b.x - sx * (w + g), m = Math.max(24, Math.abs(x2 - x1) * .5);
      push([[x1, a.y + o + py], [x1 + sx * m, a.y + o + py], [x2 - sx * m, b.y + o - py], [x2, b.y + o - py]], 0);
    }
    if (Math.abs(dy) > this.nh + 10) {                               // leave from the top or bottom
      const y1 = a.y + sy * (h + g), y2 = b.y - sy * (h + g), m = Math.max(16, Math.abs(y2 - y1) * .55);
      push([[a.x + o + px, y1], [a.x + o + px, y1 + sy * m], [b.x + o - px, y2 - sy * m], [b.x + o - px, y2]], Math.abs(dx) < this.nw ? -60 : 40);
    }
    if (Math.abs(dx) > w && Math.abs(dy) > h) {                      // one bend: side then top, or top then side
      const x1 = a.x + sx * (w + g), y2 = b.y - sy * (h + g); if ((b.x - x1) * sx > 18 && (y2 - a.y) * sy > 18) push([[x1, a.y], [b.x - sx * 6, a.y], [b.x, a.y + sy * 6], [b.x, y2]], 20);
      const y1 = a.y + sy * (h + g), x2 = b.x - sx * (w + g); if ((x2 - a.x) * sx > 18 && (b.y - y1) * sy > 18) push([[a.x, y1], [a.x, b.y - sy * 6], [a.x + sx * 6, b.y], [x2, b.y]], 20);
    }
    const lift = 50;
    [-1, 1].forEach(d => {                                          // go around: over / under, left / right
      const y = d < 0 ? Math.min(a.y, b.y) - h : Math.max(a.y, b.y) + h;
      if (Math.abs(dx) > w) push([[a.x + sx * 14, a.y + d * (h + g)], [a.x + sx * 34, y + d * lift], [b.x - sx * 34, y + d * lift], [b.x - sx * 14, b.y + d * (h + g)]], 130);
      const x = d < 0 ? Math.min(a.x, b.x) - w : Math.max(a.x, b.x) + w;
      if (Math.abs(dy) > h) push([[a.x + d * (w + g), a.y + sy * 8], [x + d * lift, a.y + sy * 20], [x + d * lift, b.y - sy * 20], [b.x + d * (w + g), b.y - sy * 8]], 150);
    });
    const at = (p, t) => { const u = 1 - t, q = i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]; return [q(0), q(1)]; };
    let best = null;
    C.forEach(c => {
      let hit = 0, len = 0, pv = null;
      for (let i = 0; i <= 28; i++) {
        const q = at(c.pts, i / 28);
        for (const id in this.xy) { const n = this.xy[id]; if (id !== e.from && id !== e.to && Math.abs(q[0] - n.x) < w + 5 && Math.abs(q[1] - n.y) < h + 5) hit++; }
        if (i > 1 && i < 27) [a, b].forEach(n => { if (Math.abs(q[0] - n.x) < w && Math.abs(q[1] - n.y) < h) hit++; });
        if (pv) len += Math.hypot(q[0] - pv[0], q[1] - pv[1]); pv = q;
      }
      c.score = hit * 400 + len + c.bias; if (!best || c.score < best.score) best = c;
    });
    if (!best) best = { pts: [[a.x, a.y], [a.x, a.y], [b.x, b.y], [b.x, b.y]] };
    const p = best.pts;
    const seen = []; for (let i = 0; i <= 12; i++) seen.push(at(p, i / 12));
    return { seen, d: `M${f(p[0][0])} ${f(p[0][1])}C${p.slice(1).map(q => q.map(f).join(' ')).join(' ')}`, mid: at(p, .5) };
  };

  Motion.prototype.draw = function () {
    const s = this.spec, P = this.portrait;
    this.place();
    const { nw, nh, fs, sfs, lh } = this;
    this.stage.innerHTML = '';
    const svg = el('svg', { role: 'img', 'aria-label': s.title || 'Animated diagram' }, this.stage), uid = this.uid = Math.random().toString(36).slice(2, 7);
    const defs = el('defs', {}, svg);
    ['', 'h'].forEach(k => { const mk = el('marker', { id: 'ar' + k + uid, viewBox: '0 0 10 10', refX: 7.5, refY: 5, markerWidth: k ? 11 : 10, markerHeight: k ? 11 : 10, markerUnits: 'userSpaceOnUse', orient: 'auto' }, defs); el('path', { d: 'M1.5 1.5L8 5L1.5 8.5', class: 'mo-arrowhead' + (k ? ' hot' : '') }, mk); });
    const byId = {}; (s.nodes || []).forEach(n => byId[n.id] = n); this.byId = byId;
    const gG = el('g', { class: 'mo-groups' }, svg), eG = el('g', { class: 'mo-edges' }, svg);
    this.tokG = el('g', { class: 'mo-tokens' }, svg);
    const nG = el('g', { class: 'mo-nodes' }, svg), bG = el('g', {}, svg);
    this.groups = (s.groups || []).map(g => {
      const G = el('g', { class: 'mo-gr' }, gG), r = el('rect', { rx: 18, class: 'mo-group' }, G), t = el('text', { class: 'mo-glabel', 'font-size': sfs + 1 }, G); t.textContent = g.label || '';
      return { G, r, t, ids: (g.nodes || []).filter(i => byId[i]) };
    });
    this.edges = [];
    (s.edges || []).forEach(e => {
      if (!byId[e.from] || !byId[e.to] || e.from === e.to) return;
      const R = this.route(e, (s.edges || []).some(x => x.from === e.to && x.to === e.from));
      const g = el('g', { class: 'mo-edge' + (e.dashed ? ' dashed' : '') }, eG);
      const path = el('path', { d: R.d, class: 'mo-line', 'marker-end': `url(#ar${uid})` }, g);
      if (e.label) { const t = el('text', { x: R.mid[0], y: R.mid[1] - 8, 'text-anchor': 'middle', class: 'mo-elabel', 'font-size': 13 }, g); t.textContent = e.label; }
      this.edges.push({ e, g, path, seen: R.seen, mid: R.mid });
    });
    this.nodes = {};
    (s.nodes || []).forEach(n => {
      const p = this.xy[n.id], fam = famOf[n.icon] || 'run';
      const g = el('g', { class: 'mo-node f-' + fam, transform: `translate(${p.x} ${p.y})` }, nG), inner = el('g', { class: 'mo-in' }, g);
      el('rect', { x: -nw / 2 - 6, y: -nh / 2 - 6, width: nw + 12, height: nh + 12, rx: 20, class: 'mo-ring' }, inner);
      el('rect', { x: -nw / 2, y: -nh / 2 + 3, width: nw, height: nh, rx: 14, class: 'mo-shade' }, inner);
      el('rect', { x: -nw / 2, y: -nh / 2, width: nw, height: nh, rx: 14, class: 'mo-box' }, inner);
      const ix = this.side ? -nw / 2 + 10 : -17, iy = this.side ? -17 : -nh / 2 + 12;
      el('rect', { x: ix, y: iy, width: 34, height: 34, rx: 10, class: 'mo-tile' }, inner);
      const ic = el('svg', { x: ix + 6, y: iy + 6, width: 22, height: 22, viewBox: '0 0 24 24', class: 'mo-icon' }, inner); ic.innerHTML = I[n.icon] || I.box;
      const t = el('text', { class: 'mo-label', 'font-size': fs, 'text-anchor': this.side ? 'start' : 'middle' }, inner);
      const st = n.sub ? el('text', { class: 'mo-sub', 'font-size': sfs, 'text-anchor': this.side ? 'start' : 'middle' }, inner) : null; if (st) st.textContent = n.sub;
      const bd = el('g', { class: 'mo-badge', transform: `translate(${p.x} ${p.y - nh / 2 - 3})` }, bG);
      el('rect', { y: -13, height: 25, rx: 12.5 }, bd); el('text', { x: 0, y: 4.5, 'text-anchor': 'middle', 'font-size': 13 }, bd);
      const N = this.nodes[n.id] = { g, t, st, bd, base: n.label || n.id }; this.write(N, N.base);
    });
    this.svg = svg;
    // the frame: every card, badge and arrow, plus an even margin
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity; const grow = (a, b, c, d) => { x1 = Math.min(x1, a); y1 = Math.min(y1, b); x2 = Math.max(x2, c); y2 = Math.max(y2, d); };
    const badge = (s.steps || []).some(t => (t.badge || []).length) ? 14 : 0;
    Object.values(this.xy).forEach(p => grow(p.x - nw / 2, p.y - nh / 2 - badge, p.x + nw / 2, p.y + nh / 2 + 3));
    this.groups.forEach(g => g.ids.forEach(i => { const p = this.xy[i]; grow(p.x - nw / 2 - 14, p.y - nh / 2 - this.gt, p.x + nw / 2 + 14, p.y + nh / 2 + 16); }));
    this.edges.forEach(({ e, seen, mid }) => { seen.forEach(q => grow(q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4)); if (e.label) { const w = textW(e.label, 13) / 2 + 4; grow(mid[0] - w, mid[1] - 22, mid[0] + w, mid[1]); } });
    if (!isFinite(x1)) { x1 = y1 = 0; x2 = 400; y2 = 200; }
    const pad = P ? 12 : 26, minW = P ? 350 : 700; x1 -= pad; x2 += pad; y1 -= P ? 16 : 24; y2 += P ? 14 : 24;
    if (x2 - x1 < minW) { const c = (x1 + x2) / 2; x1 = c - minW / 2; x2 = c + minW / 2; }
    svg.setAttribute('viewBox', [x1, y1, x2 - x1, y2 - y1].map(v => Math.round(v)).join(' '));
  };
  /* write a label on one or more lines, centred in its card together with the small line under it */
  Motion.prototype.write = function (N, text) {
    const { fs, lh, sfs, nw, nh } = this, L = wrap(text, fs, this.tw), x = this.side ? -nw / 2 + 53 : 0; N.text = text; N.t.textContent = '';
    const total = L.length * lh + (N.st ? sfs + 4 : 0), top = this.side ? 0 : -nh / 2 + 34 + 12 + 6, y0 = this.side ? -total / 2 : top + (nh / 2 - 8 - top - total) / 2;
    const over = Math.max(...L.map(l => textW(l, fs))) / this.tw; N.t.setAttribute('font-size', over > 1 ? (fs / over).toFixed(1) : fs);
    L.forEach((l, i) => { const q = el('tspan', { x, y: (y0 + lh * (i + .78)).toFixed(1) }, N.t); q.textContent = l; });
    if (N.st) { N.st.setAttribute('x', x); N.st.setAttribute('y', (y0 + L.length * lh + sfs).toFixed(1)); }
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
  Motion.prototype.frame = function (g, ids) {
    const ps = ids.map(i => this.xy[i]); g.G.classList.toggle('hid', !ps.length); if (!ps.length) return;
    const w = this.nw / 2 + 14, x = Math.min(...ps.map(p => p.x)) - w, y = Math.min(...ps.map(p => p.y)) - this.nh / 2 - this.gt;
    const a = { x, y, width: Math.max(...ps.map(p => p.x)) + w - x, height: Math.max(...ps.map(p => p.y)) + this.nh / 2 + 16 - y };
    for (const q in a) g.r.setAttribute(q, a[q]); g.t.setAttribute('x', x + 14); g.t.setAttribute('y', y + 21);
  };
  Motion.prototype.apply = function (k, quiet) {
    if (!this.nodes) return;
    const s = (this.spec.steps || [])[k] || {}, S = this.state(k), flow = s.flow || [];
    const act = new Set([...(s.glow || []), ...flow.flat(), ...(s.show || []), ...(s.badge || []).map(b => b.node), ...(s.set || []).map(b => b.node)]);
    for (const id in this.nodes) {
      const N = this.nodes[id];
      N.g.classList.toggle('hid', !S.vis[id]);
      N.g.classList.toggle('glow', (s.glow || []).includes(id));
      N.g.classList.toggle('dim', act.size > 0 && !act.has(id));
      const lab = S.label[id] ?? N.base; if (N.text !== lab) { this.write(N, lab); if (!quiet) { N.g.classList.remove('pop'); void N.g.getBBox(); N.g.classList.add('pop'); } }
      const b = S.badge[id], on = b && S.vis[id];
      if (on) { N.bd.querySelector('text').textContent = b; const w = Math.max(40, textW(b, 13) + 24), r = N.bd.querySelector('rect'); r.setAttribute('x', -w / 2); r.setAttribute('width', w); }
      N.bd.classList.toggle('on', !!on);
    }
    this.groups.forEach(g => this.frame(g, g.ids.filter(i => S.vis[i])));      // a group frames only what is on screen
    this.edges.forEach(({ e, g, path }) => {
      g.classList.toggle('hid', !(S.vis[e.from] && S.vis[e.to]));
      const f = flow.some(f => f[0] === e.from && f[1] === e.to), r = flow.some(f => f[0] === e.to && f[1] === e.from);
      g.classList.toggle('hot', f || r); g.classList.toggle('rev', r && !f); path.setAttribute('marker-end', `url(#ar${f || r ? 'h' : ''}${this.uid})`);
    });
    this.cap.textContent = s.say || ''; this.fig.querySelector('.mo-n').textContent = `Step ${k + 1} of ${this.steps()}`;
    this.fig.querySelectorAll('.mo-dot').forEach((d, i) => { d.classList.toggle('on', i === k); d.classList.toggle('done', i < k); if (i === k) { d.setAttribute('aria-current', 'step'); d.style.setProperty('--t', this.dur() + 'ms'); } else d.removeAttribute('aria-current'); });
    this.flows(flow);
  };
  Motion.prototype.flows = function (list) {
    const run = ++this.run; this.tokG.innerHTML = '';
    if (!list.length || reduce) return;
    const trips = list.filter(f => this.byId[f[0]] && this.byId[f[1]]).map(([a, b]) => {
      let E = this.edges.find(x => x.e.from === a && x.e.to === b), back = false;
      if (!E) { E = this.edges.find(x => x.e.from === b && x.e.to === a); back = !!E; }
      const path = E ? E.path : el('path', { d: this.route({ from: a, to: b }).d }); return { path, back, len: path.getTotalLength(), to: b };
    });
    const go = i => {
      if (run !== this.run) return;
      if (i >= trips.length) { setTimeout(() => go(0), 650); return; }
      const T = trips[i], dur = Math.min(1300, 520 + T.len * 1.6), tail = [7, 5, 3.4, 2.2].map((r, j) => el('circle', { r, class: 'mo-token', opacity: [1, .55, .32, .18][j] }, this.tokG)), t0 = performance.now();
      const tick = t => {
        if (run !== this.run) return;
        const u = Math.min(1, (t - t0) / dur), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        tail.forEach((c, j) => { const at = Math.max(0, e * T.len - j * 11), q = T.path.getPointAtLength(T.back ? T.len - at : at); c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); });
        if (u < 1) requestAnimationFrame(tick); else { tail.forEach(c => c.remove()); const n = this.nodes[T.to]; if (n) { n.g.classList.remove('hit'); void n.g.getBBox(); n.g.classList.add('hit'); } go(i + 1); }
      };
      requestAnimationFrame(tick);
    };
    go(0);
  };
  Motion.prototype.go = function (k, quiet) { this.k = k; this.apply(k, quiet); this.label(); };
  Motion.prototype.dur = function () { const s = (this.spec.steps || [])[this.k] || {}; return Math.max(2800, 1100 + (s.say || '').length * 52 + (s.flow || []).length * 500); };
  Motion.prototype.label = function () {
    const m = this.playing ? ['pause', 'Pause'] : this.started && this.k >= this.steps() - 1 ? ['re', 'Replay'] : ['play', 'Play'], b = this.fig.querySelector('.mo-play');
    if (b.dataset.m !== m[0]) { b.dataset.m = m[0]; b.innerHTML = bi(m[0]) + `<span>${m[1]}</span>`; }
    this.fig.classList.toggle('playing', this.playing);
  };
  Motion.prototype.play = function () {
    this.started = true; if (this.k >= this.steps() - 1) this.go(0);
    this.playing = true; this.label(); clearTimeout(this.timer);
    const next = () => { this.timer = setTimeout(() => { if (!this.playing) return; if (this.k >= this.steps() - 1) { this.pause(); return; } this.go(this.k + 1); next(); }, this.dur()); };
    next();
  };
  Motion.prototype.pause = function () { this.playing = false; clearTimeout(this.timer); this.label(); };

  /* The same diagram for paper: every card and arrow at once, a number where each step happens,
     and all the captions as a numbered list. Nothing moves and nothing is hidden. */
  function paper(host, spec) {
    const fig = document.createElement('figure'), M = Object.create(Motion.prototype); fig.className = 'mo mo-paper';
    fig.innerHTML = `<div class="mo-top"><b>${esc(spec.title || '')}</b></div><div class="mo-stage"></div><ol class="mo-list">${(spec.steps || []).map(s => `<li>${esc(s.say || '')}</li>`).join('')}</ol>`;
    host.appendChild(fig);
    Object.assign(M, { spec, fig, stage: fig.querySelector('.mo-stage'), portrait: false }); M.draw();
    M.groups.forEach(g => M.frame(g, g.ids));
    const at = {}, put = (k, x, y, n) => { (at[k] = at[k] || { x, y, n: [] }).n.includes(n) || at[k].n.push(n); };
    (spec.steps || []).forEach((s, i) => {
      let done = false;
      (s.flow || []).forEach(([a, b]) => { const E = M.edges.find(x => (x.e.from === a && x.e.to === b) || (x.e.from === b && x.e.to === a)); if (E) { done = true; put('e' + M.edges.indexOf(E), E.mid[0], E.mid[1] + (E.e.label ? 13 : 0), i + 1); } });
      if (!done) [...(s.glow || []), ...(s.show || []), ...(s.badge || []).map(b => b.node), ...(s.set || []).map(b => b.node)].filter((x, k, l) => M.xy[x] && l.indexOf(x) === k).slice(0, 2).forEach(id => { const q = M.xy[id]; put('n' + id, q.x - M.nw / 2 + 4, q.y - M.nh / 2 + 2, i + 1); });
    });
    for (const k in at) { const q = at[k], t = q.n.join(', '), w = Math.max(24, textW(t, 13) + 14), g = el('g', { class: 'mo-num', transform: `translate(${q.x} ${q.y})` }, M.svg); el('rect', { x: -w / 2, y: -12, width: w, height: 24, rx: 12 }, g); const x = el('text', { y: 4.5, 'text-anchor': 'middle', 'font-size': 13 }, g); x.textContent = t; }
    return fig;
  }

  window.MotionDiagram = { paper, mount: (host, spec) => new Motion(host, spec), icons: I, family: i => famOf[i] || 'run' };
})();
