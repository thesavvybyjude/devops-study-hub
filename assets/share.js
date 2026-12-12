/* Share your progress: daily tracker, streaks, post drafts for X and LinkedIn, and a no-slop checker.
   Everything runs in the browser. Nothing is sent anywhere. Posting is always a manual click by you.
   Routes: #share (tracker + composer) and #<module>/share (end-of-module step). */
(function () {
  const D = () => window.DSH;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = t => new Date(t).toLocaleDateString('en-CA');           // YYYY-MM-DD in the learner's own timezone
  const today = () => day(Date.now());
  const SITE = () => D().SITE;

  /* ---------- activity, streak, today ---------- */
  function events(prefix) {
    const { seen, solved, labs } = D().state(), ev = [];
    const add = (o, kind) => Object.entries(o).forEach(([k, t]) => { if (!prefix || k.startsWith(prefix + '/') || k.startsWith(prefix + '#')) ev.push({ k, t: +t, kind }); });
    add(seen, 'page'); add(solved, 'exercise'); add(labs, 'lab');
    return ev;
  }
  function journal() { return D().store.get('dsh-journal', {}); }
  function posts() { return D().store.get('dsh-posts', []); }
  function dayCounts(d, prefix) {
    const c = { page: 0, exercise: 0, lab: 0 };
    events(prefix).forEach(e => { if (day(e.t) === d) c[e.kind]++; });
    return c;
  }
  function activeDays() {
    const s = new Set(events().map(e => day(e.t)));
    Object.keys(journal()).forEach(d => { if (journal()[d] && Object.values(journal()[d]).some(Boolean)) s.add(d); });
    return s;
  }
  function streak() {
    const s = activeDays(); let n = 0, d = new Date();
    if (!s.has(day(d))) d.setDate(d.getDate() - 1);          // today not done yet: streak is still alive until midnight
    while (s.has(day(d))) { n++; d.setDate(d.getDate() - 1); }
    let best = 0, run = 0; const all = [...s].sort();
    all.forEach((x, i) => { run = i && (new Date(x) - new Date(all[i - 1])) === 864e5 ? run + 1 : 1; best = Math.max(best, run); });
    return { now: n, best, days: s.size, aliveToday: s.has(today()) };
  }
  function modStats(m) {
    const ev = events(m.id), sum = (k) => ev.filter(e => e.kind === k).length;
    return { pages: sum('page'), exercises: sum('exercise'), labs: sum('lab') };
  }

  /* ---------- the no-slop checker ---------- */
  const BANNED = [
    [/\b(excited|thrilled|delighted|humbled|proud) to (share|announce|say)/i, 'Opens with a feeling announcement. Say what happened instead.'],
    [/\bgame[- ]?chang\w*/i, '"Game-changer" says nothing. Name the change.'],
    [/\b(delve|tapestry|landscape|ever-evolving|fast-paced world|in today.s)\b/i, 'Stock AI phrase. Cut or replace with the specific thing.'],
    [/\b(unlock|supercharge|revolutioni[sz]e|leverage|seamless(ly)?|robust|cutting-edge)\b/i, 'Buzzword. Use the plain verb or the concrete result.'],
    [/\b(buckle up|here.s the thing|let that sink in|read that again)\b/i, 'Hype filler. Delete it.'],
    [/\b(thoughts\?|agree\?|who.s with me|drop a .{0,12} below|like and share)\b/i, 'Engagement bait. Ask a real question you want answered, or none.'],
    [/\bnot (just|only) [^.]{3,60}\bbut\b/i, '"Not just X but Y" is a classic AI shape. State Y.'],
    [/\b(game plan|the key takeaway|in conclusion|in summary)\b/i, 'Wrap-up filler. End on the lesson itself.']
  ];
  const SECRETS = [
    [/AKIA[0-9A-Z]{16}/, 'AWS access key ID'],
    [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub token'],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
    [/\bxox[abprs]-[A-Za-z0-9-]{10,}/, 'Slack token'],
    [/\bsk-[A-Za-z0-9_-]{20,}/, 'API secret key'],
    [/\b(password|passwd|secret|token|api[_-]?key)\s*[:=]\s*['"]?[^\s'"]{8,}/i, 'a value assigned to password/secret/token/key'],
    [/\b(?!10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/, 'a public-looking IP address']
  ];
  const TOOLS = /\b(docker|kubectl|k8s|kubernetes|terraform|ansible|jenkins|github actions|gitlab|trivy|semgrep|gitleaks|cosign|syft|grype|zap|checkov|kyverno|opa|falco|prometheus|grafana|nginx|caddy|aws|iam|s3|ec2|ci\/cd|pipeline|sbom|sast|dast|llm|mcp|git|bash|linux|chmod|ssh|yaml|dockerfile|helm)\b/i;

  function lint(text, platform) {
    const t = text.trim(), out = [], bad = [];
    if (!t) return { items: [{ s: 'warn', m: 'Nothing to check yet.' }], secrets: [], pass: false };
    const first = t.split('\n').find(l => l.trim()) || '';
    const words = t.split(/\s+/).filter(Boolean).length;
    const chunks = platform === 'x' ? t.split(/\n-{3,}\n/) : [t];
    // point
    if (/^(i['’]m|i am|so|today|just)\b.*\b(excited|happy|glad|pleased)/i.test(first)) out.push({ s: 'bad', m: 'Opening line is a feeling, not a point. Lead with the finding.' });
    else if (first.length > 180 && platform !== 'li') out.push({ s: 'warn', m: 'Opening line is long. Put the point in one short sentence.' });
    else out.push({ s: 'ok', m: 'Opening line states something.' });
    // substance
    const concrete = /\d/.test(t) || /`[^`]+`/.test(t) || /\n\s{2,}\S/.test(t) || /(error|exit code|denied|failed|timeout|refused)/i.test(t) || TOOLS.test(t);
    out.push(concrete ? { s: 'ok', m: 'Has something concrete (number, command, error or named tool).' } : { s: 'bad', m: 'No real substance: add the exact error, a command, a number or a named tool.' });
    // problem + attempt (the angle recruiters read)
    const attempt = /\b(tried|tested|checked|ran|compared|ruled out|narrowed|bisect|reproduced|fixed|changed|because|turned out|still (open|stuck|unsure))\b/i.test(t);
    out.push(attempt ? { s: 'ok', m: 'Shows what you tried, not only the result.' } : { s: 'warn', m: 'Say what you tried and why. That is your problem-solving on show.' });
    // lesson / rule
    const lesson = /\b(rule|next time|now i|i now|lesson|check first|before i|the fix|the cause|root cause)\b/i.test(t);
    out.push(lesson ? { s: 'ok', m: 'Ends with a lesson or a rule you will reuse.' } : { s: 'warn', m: 'End with the rule you will reuse. That is the part people save.' });
    // banned
    BANNED.forEach(([re, msg]) => { const m = t.match(re); if (m) out.push({ s: 'bad', m: `“${m[0]}”: ${msg}` }); });
    // formatting tells
    const hash = (t.match(/#\w+/g) || []).length, emo = (t.match(/\p{Extended_Pictographic}/gu) || []).length, dash = (t.match(/—/g) || []).length;
    if (hash > 3) out.push({ s: 'warn', m: `${hash} hashtags. Use at most 2 or 3.` });
    if (emo > 2) out.push({ s: 'warn', m: `${emo} emoji. Two at most; none is fine.` });
    if (dash > 1) out.push({ s: 'warn', m: 'Several em dashes read as machine-written. Use full stops or commas.' });
    if (/^\s*[-•*] .+\n\s*[-•*] .+\n\s*[-•*] .+/m.test(t) && words < 90) out.push({ s: 'warn', m: 'A short post that is only bullets reads as a template. Write one sentence of reasoning.' });
    // length
    if (platform === 'x') {
      chunks.forEach((c, i) => { const n = [...c.trim()].length; if (n > 280) out.push({ s: 'bad', m: `Post ${i + 1} is ${n} characters. X free accounts stop at 280.` }); });
    } else if (words < 80) out.push({ s: 'warn', m: `${words} words. LinkedIn does better at 150 to 300 with one real example.` });
    else if (words > 380) out.push({ s: 'warn', m: `${words} words. Cut to the one problem and the one lesson.` });
    SECRETS.forEach(([re, name]) => { if (re.test(t)) bad.push(name); });
    return { items: out, secrets: bad, pass: !out.some(i => i.s === 'bad') && !bad.length };
  }
  function lintHTML(r) {
    const ic = { ok: '✓', warn: '!', bad: '✕' };
    let h = r.secrets.length ? `<div class="lint-stop"><b>STOP.</b> This looks like it contains ${esc(r.secrets.join(', '))}. Remove it before you copy. Rotate the real secret if it was ever real.</div>` : '';
    h += '<ul class="lint">' + r.items.map(i => `<li class="${i.s}"><i>${ic[i.s]}</i><span>${esc(i.m)}</span></li>`).join('') + '</ul>';
    return h;
  }

  /* ---------- drafts ---------- */
  const val = (root, n) => (root.querySelector(`[name="${n}"]`)?.value || '').trim();
  const sent = s => s ? s.replace(/\s+/g, ' ').replace(/[.!\s]+$/, '') + '.' : '';
  const lines = s => (s || '').split('\n').map(x => x.trim()).filter(Boolean);

  function launchDraft(M) {
    const mods = M.mods, pages = M.pages, ex = M.ex;
    const x = `I'm starting to learn DevSecOps, aiming at AI-native security work.\n\nFirst step: I had AI turn my DevOps books and course transcripts into a W3Schools-style site. ${mods} modules, ${pages} short pages, animated diagrams, an exercise on every page.\n---\nIt's open source: ${SITE()}\n\nFrom here I'll post the problems I hit, what I tried, and what fixed them.`;
    const li = `I'm about to start learning to be an AI-native DevSecOps engineer, and I started by building the thing I wanted to learn from.\n\nI had a pile of DevOps books and YouTube course transcripts. Reading them in order wasn't working, so I had AI compile them into a W3Schools-style site. W3Schools was where I learned to code as a kid: one short page per idea, a runnable example, and a task at the end.\n\nWhat it has now:\n- ${mods} modules from Linux and Git through Kubernetes, DevSecOps and AI security\n- ${pages} short pages, each with an animated diagram and a fill-in-the-blank exercise\n- labs with a Verify step, so I know it worked\n- video scripts for every module\n\nThe site is free and open source: ${SITE()}\n\nWhat I'll post from here: the real problems I hit while building labs, what I tried, what fixed it, and the rule I took from it. No certificates parade. If you work in DevSecOps and see something wrong in a lesson, tell me; I'd rather fix it.`;
    return { x, li };
  }

  function dailyDraft(f, c, st) {
    const lead = f.point;
    const proof = f.proof ? `\n\n${f.proof}` : '';
    const stats = [c.page && `${c.page} page${c.page > 1 ? 's' : ''}`, c.exercise && `${c.exercise} exercise${c.exercise > 1 ? 's' : ''}`, c.lab && `${c.lab} lab${c.lab > 1 ? 's' : ''}`].filter(Boolean).join(', ');
    const tail = `Day ${st.days}${stats ? ` · ${stats}` : ''}`;
    const x = [sent(lead), f.tried && sent('What I tried: ' + f.tried.replace(/\n/g, '; ')), f.result && sent(f.result), f.lesson && sent('Rule now: ' + f.lesson)].filter(Boolean).join('\n\n') + proof.replace(/\n\n/, '\n\n') + `\n\n${tail}`;
    const li = [sent(lead), f.problem && 'The problem: ' + sent(f.problem), f.tried && 'What I tried:\n' + lines(f.tried).map(l => '- ' + l).join('\n'), f.result && 'What happened: ' + sent(f.result), f.lesson && 'The rule I took from it: ' + sent(f.lesson)].filter(Boolean).join('\n\n') + proof + `\n\n${tail} of learning AI-native DevSecOps. Notes and the site: ${SITE()}`;
    return { x, li };
  }

  function problemDraft(f) {
    const t = lines(f.tried);
    const x = [
      `${f.title || 'A problem I hit'}${f.title ? '' : ''}\n\n${sent(f.symptom)}\n\nHere's how I worked through it.`,
      `Context: ${sent(f.context)}`,
      `I tried:\n${t.map((l, i) => `${i + 1}. ${l}`).join('\n')}`,
      `${f.fix ? 'What fixed it: ' : 'Where it stands: '}${sent(f.fix || f.open)}`,
      `The rule I took from it: ${sent(f.lesson)}`,
      `Full write-up, lab setup and the lesson page: ${SITE()}`
    ].filter(s => s && !/: \.$/.test(s)).join('\n---\n');
    const li = `${f.title || 'A problem I hit'}\n\n${sent(f.symptom)}\n\nContext: ${sent(f.context)}\n\nHow I approached it:\n${t.map((l, i) => `${i + 1}. ${l}`).join('\n')}\n\n${f.fix ? 'What fixed it: ' + sent(f.fix) : 'Still open: ' + sent(f.open)}\n\nThe rule I took from it: ${sent(f.lesson)}\n\nThis was in my own lab, not a production system. If you've hit this and know a better way, I want to hear it.`;
    return { x, li };
  }

  /* ---------- UI pieces ---------- */
  function draftBox(title, text, platform, id) {
    const w = document.createElement('div'); w.className = 'draft';
    w.innerHTML = `<header><h4>${esc(title)}</h4><small class="cnt"></small></header><textarea rows="${platform === 'x' ? 12 : 16}" spellcheck="true" aria-label="${esc(title)}">${esc(text)}</textarea><div class="lintbox"></div><div class="btns"><button class="btn cp-d">Copy</button><a class="btn ghost op" target="_blank" rel="noopener">Open ${platform === 'x' ? 'X' : 'LinkedIn'} ❯</a><button class="btn ghost mk">I posted this</button></div><p class="note">${platform === 'x' ? 'Put <code>---</code> on its own line between posts to make a thread.' : 'LinkedIn opens with the text prefilled. Read it once more before you press Post.'}</p>`;
    const ta = w.querySelector('textarea'), box = w.querySelector('.lintbox'), cp = w.querySelector('.cp-d'), op = w.querySelector('.op'), cnt = w.querySelector('.cnt');
    const run = () => {
      const r = lint(ta.value, platform); box.innerHTML = lintHTML(r);
      cp.disabled = r.secrets.length > 0;
      const first = ta.value.split(/\n-{3,}\n/)[0].trim();
      cnt.textContent = platform === 'x' ? `${ta.value.split(/\n-{3,}\n/).length} post(s) · first: ${[...first].length}/280` : `${ta.value.split(/\s+/).filter(Boolean).length} words`;
      op.href = r.secrets.length ? '#share' : platform === 'x' ? 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(first) : 'https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(ta.value.trim());
      op.onclick = e => { if (r.secrets.length) e.preventDefault(); };
    };
    ta.oninput = run; run();
    cp.onclick = () => navigator.clipboard?.writeText(ta.value.trim()).then(() => { cp.textContent = 'Copied'; setTimeout(() => cp.textContent = 'Copy', 1500); }, () => { ta.select(); cp.textContent = 'Press Ctrl+C'; });
    w.querySelector('.mk').onclick = e => {
      const p = posts(); p.push({ t: Date.now(), p: platform, kind: id, n: ta.value.trim().slice(0, 80) });
      D().store.set('dsh-posts', p); e.target.textContent = '✓ Logged'; e.target.disabled = true;
    };
    return w;
  }
  const GATE = `<div class="gate"><h3>Before anything goes out: the four-question gate</h3><label><input type="checkbox"> <b>One point.</b> I can say what this post is about in one sentence.</label><label><input type="checkbox"> <b>My angle.</b> It has something only I could say: my error, my lab, my decision, my mistake.</label><label><input type="checkbox"> <b>Real substance.</b> It has the exact error, command, number or diagram, not a summary of a topic.</label><label><input type="checkbox"> <b>Safe.</b> No live keys, no employer details, nothing about systems I don't own, no real IPs or customer data.</label></div>`;
  const RULES = `<details class="rules"><summary>The posting rules this hub follows</summary><ul>
    <li><b>Post the problem, not the certificate.</b> Show the error, what you tried, what fixed it, the rule you took away. That is the evidence a hiring manager can actually read.</li>
    <li><b>One point per post.</b> If you can't say it in a sentence, it's two posts.</li>
    <li><b>Be specific.</b> “Learned about Docker networking” is nothing. “My container couldn't reach the database because both were on different networks” is a post.</li>
    <li><b>Write it yourself.</b> The drafts here are scaffolds from your own notes. Rewrite them in your voice. Posts that read as machine-written get ignored, and recruiters notice.</li>
    <li><b>Lab only, sanitised.</b> Scan and attack only what you own. No real secrets, no employer or client details, no exploit steps against real targets.</li>
    <li><b>Say what you don't know.</b> “Still unsure why” is a stronger post than a fake conclusion.</li>
    <li><b>Same post, both places, adapted.</b> X gets the short, sharp version. LinkedIn gets the story with context.</li></ul></details>`;

  function fields(spec) {
    return spec.map(([n, label, ph, rows]) => `<label class="fld"><span>${esc(label)}</span>${rows ? `<textarea name="${n}" rows="${rows}" placeholder="${esc(ph)}"></textarea>` : `<input name="${n}" placeholder="${esc(ph)}">`}</label>`).join('');
  }
  const DAILY = [
    ['point', 'The one point', 'e.g. A container can be up and still unreachable, and docker ps will not tell you why.'],
    ['problem', 'The problem I hit (exact error if any)', 'e.g. curl: (7) Failed to connect to db:5432', 2],
    ['tried', 'What I tried (one per line)', 'checked docker ps\ninspected both networks\nran ping from inside the container', 4],
    ['result', 'What happened / what fixed it', 'They were on different user-defined networks. Attached both to one.', 2],
    ['lesson', 'The rule I take from it', 'When one container cannot reach another, compare their networks first.'],
    ['proof', 'Proof: a command, output or number (optional)', 'docker network inspect app-net | grep -c Containers', 3]
  ];
  const PROBLEM = [
    ['title', 'Headline', 'e.g. My container was running and nobody could reach it'],
    ['symptom', 'What went wrong (exact symptom or error)', 'curl returned connection refused from the other container'],
    ['context', 'Context (your own lab, tool, version)', 'Local lab, Docker Compose, two services'],
    ['tried', 'What I tried, in order (one per line)', 'checked the container was running\nchecked the port mapping\ncompared the networks', 5],
    ['fix', 'What fixed it (leave empty if still open)', '', 2],
    ['open', 'If still open: what I think is going on', '', 2],
    ['lesson', 'The rule I take from it', 'Check networks before ports.']
  ];

  function composer(host, M, defaults) {
    const c = dayCounts(today()), st = streak();
    host.innerHTML = `<div class="tabs"><button data-t="daily" class="on">Daily win</button><button data-t="problem">Problem log</button><button data-t="launch">Launch post</button></div><div class="pane"></div>`;
    const pane = host.querySelector('.pane');
    const show = t => {
      host.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
      if (t === 'launch') {
        const L = launchDraft(M); pane.innerHTML = `<p class="lead">Your first post. Edit it so it sounds like you. Facts below are generated from the course in this hub.</p><div class="two"></div>`;
        const two = pane.querySelector('.two'); two.appendChild(draftBox('X post', L.x, 'x', 'launch')); two.appendChild(draftBox('LinkedIn post', L.li, 'li', 'launch')); return;
      }
      const isDaily = t === 'daily';
      pane.innerHTML = `<p class="lead">${isDaily ? 'Fill in what you actually did today. The drafts build from your words; nothing is invented.' : 'One problem, told as a story: symptom, what you tried, the fix, the rule. This is the post that shows how you think.'}</p>
        <form class="gen">${fields(isDaily ? DAILY : PROBLEM)}<button class="btn" type="submit">Build the drafts</button></form><div class="out"></div>`;
      if (defaults && isDaily) Object.entries(defaults).forEach(([k, v]) => { const e = pane.querySelector(`[name="${k}"]`); if (e && !e.value) e.value = v; });
      const key = (isDaily ? 'daily-' : 'problem-') + today();
      const saved = (journal()[today()] || {})[t]; if (saved) Object.entries(saved).forEach(([k, v]) => { const e = pane.querySelector(`[name="${k}"]`); if (e) e.value = v; });
      pane.querySelector('form').onsubmit = ev => {
        ev.preventDefault();
        const f = {}; pane.querySelectorAll('[name]').forEach(e => f[e.name] = e.value.trim());
        const j = journal(); j[today()] = Object.assign(j[today()] || {}, { [t]: f }); D().store.set('dsh-journal', j);
        const R = isDaily ? dailyDraft(f, dayCounts(today()), streak()) : problemDraft(f);
        const out = pane.querySelector('.out'); out.innerHTML = GATE + '<div class="two"></div>';
        const two = out.querySelector('.two'); two.appendChild(draftBox('X post', R.x, 'x', key)); two.appendChild(draftBox('LinkedIn post', R.li, 'li', key));
        out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    };
    host.querySelectorAll('.tabs button').forEach(b => b.onclick = () => show(b.dataset.t));
    show(defaults && defaults.__tab || 'daily');
  }

  function tracker() {
    const st = streak(), c = dayCounts(today()), d = new Date();
    const cells = []; for (let i = 41; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); const k = day(x), n = Object.values(dayCounts(k)).reduce((a, b) => a + b, 0), has = activeDays().has(k); cells.push(`<i class="${has ? (n > 6 ? 'l3' : n > 2 ? 'l2' : 'l1') : ''}" title="${k}${has ? ': ' + n + ' item(s)' : ''}"></i>`); }
    const wins = [c.page && `<b>${c.page}</b> page${c.page > 1 ? 's' : ''} finished`, c.exercise && `<b>${c.exercise}</b> exercise${c.exercise > 1 ? 's' : ''} solved`, c.lab && `<b>${c.lab}</b> lab${c.lab > 1 ? 's' : ''} verified`].filter(Boolean);
    const log = posts(), posted = log.filter(p => day(p.t) === today()).length;
    return `<div class="stats"><div><b>${st.now}</b><small>day streak${st.aliveToday ? '' : ' (do one thing today to keep it)'}</small></div><div><b>${st.best}</b><small>best streak</small></div><div><b>${st.days}</b><small>active days</small></div><div><b>${log.length}</b><small>posts logged</small></div></div>
      <h3>Today you achieved</h3><p class="today">${wins.length ? wins.join(' · ') : 'Nothing logged yet. Finish a page, solve an exercise or tick off a lab, then come back.'}${posted ? ` · <b>${posted}</b> post(s) shared` : ''}</p>
      <div class="heat" aria-label="Last 6 weeks of activity">${cells.join('')}</div><small class="mut">Last 6 weeks. Streaks count a day when you finish a page, exercise or lab, or write a journal entry. Stored only in this browser.</small>`;
  }

  /* ---------- pages ---------- */
  /* ---------- back up and restore progress (no account needed) ---------- */
  const BACKUP_SKIP = new Set(['dsh-errors', 'dsh-exam-live']);
  function backupData() {
    const out = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('dsh-') === 0 && !BACKUP_SKIP.has(k)) out[k] = localStorage.getItem(k); } } catch (e) { }
    return { app: 'devops-study-hub', version: 1, saved: new Date().toISOString(), data: out };
  }
  function restoreData(obj) {
    if (!obj || obj.app !== 'devops-study-hub' || typeof obj.data !== 'object') throw new Error('This is not a Study Hub backup file.');
    let n = 0;
    Object.keys(obj.data).forEach(k => { if (k.indexOf('dsh-') === 0 && !BACKUP_SKIP.has(k) && typeof obj.data[k] === 'string') { try { JSON.parse(obj.data[k]); localStorage.setItem(k, obj.data[k]); n++; } catch (e) { } } });
    return n;
  }
  function backupCard(host) {
    host.insertAdjacentHTML('beforeend', `<section class="callout" id="bak" aria-labelledby="bak-h"><h2 id="bak-h" style="margin-top:0">Keep your progress safe</h2>
      <p>There is no account, so your progress lives in this browser. Save it to a file to move to another device or browser, or to keep a copy. The file stays on your device: nothing is uploaded.</p>
      <p><button class="btn" type="button" id="bak-save">Save progress to a file</button> <label class="btn ghost" for="bak-file" style="cursor:pointer">Restore from a file</label><input type="file" id="bak-file" accept="application/json,.json" style="position:absolute;left:-9999px" aria-label="Choose a progress backup file"></p>
      <p class="mut" id="bak-msg" role="status" aria-live="polite"><small>Restoring adds your saved progress to this browser and replaces matching entries. Clearing site data or private browsing removes progress, so save a copy now and then.</small></p></section>`);
    const msg = host.querySelector('#bak-msg');
    host.querySelector('#bak-save').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(backupData(), null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'study-hub-progress-' + today() + '.json';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      msg.textContent = 'Saved. Keep the file somewhere you will find it.';
    });
    host.querySelector('#bak-file').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > 5e6) { msg.textContent = 'That file is too large to be a backup.'; return; }
      const r = new FileReader();
      r.onload = () => { try { const n = restoreData(JSON.parse(r.result)); msg.textContent = 'Restored ' + n + ' items. Reloading…'; setTimeout(() => location.reload(), 600); } catch (err) { msg.textContent = 'Could not restore: ' + err.message; } };
      r.readAsText(f);
    });
  }
  async function summary() {
    const I = D().IDX(); return { mods: I.length, pages: I.reduce((a, m) => a + m.pages.length, 0), ex: I.reduce((a, m) => a + (m.exercises || 0), 0) };
  }
  window.Share = {
    async page() {
      const M = await summary(), { main } = D();
      main.innerHTML = `<article class="col" style="max-width:1000px"><div class="crumb">Share</div><h1>Share your progress</h1><p class="lead">Learn in the open, but show the thinking, not the trophy. Post the problems you hit and how you work through them. That is what shows a recruiter how you solve things.</p><div id="trk"></div>${RULES}<div id="cmp"></div><h3>Posting history</h3><div id="hist"></div></article>`;
      main.querySelector('#trk').innerHTML = tracker();
      backupCard(main.querySelector('article'));
      composer(main.querySelector('#cmp'), M);
      const log = posts().slice().reverse().slice(0, 12);
      main.querySelector('#hist').innerHTML = log.length ? '<ul class="hist">' + log.map(p => `<li><small>${day(p.t)} · ${p.p === 'x' ? 'X' : 'LinkedIn'}</small> ${esc(p.n)}…</li>`).join('') + '</ul>' : '<p class="mut">Nothing logged yet. Press “I posted this” on a draft after you publish it.</p>';
    },
    async module(m, Mod) {
      const M = await summary(), { frame } = D(), { col, end } = frame(m, m.id + '/share', 'Share your progress');
      const s = modStats(m), total = m.pages.length;
      const learned = Mod.pages.slice(0, 3).map(p => p.title).join(', ');
      col.insertAdjacentHTML('beforeend', `<p class="lead">You reached the end of <b>${esc(m.title)}</b>. Turn what you did into one honest post.</p>
        <div class="chips"><span class="chip em">${s.pages}/${total} pages</span><span class="chip">${s.exercises} exercises</span><span class="chip">${s.labs} labs</span><span class="chip">Streak ${streak().now} day(s)</span></div>
        <div class="callout"><b>Don't post “I finished a module.”</b> Post the one thing that went wrong, or the one thing that surprised you. Look back at your labs: where did a Verify step fail first? That is your post.</div>
        <h3>Prompts to find your post</h3><ul><li>Which lab failed first, and what was the exact error?</li><li>What did you assume that turned out wrong?</li><li>What would you check first next time?</li><li>Which command or setting do you now understand properly?</li></ul>`);
      const host = document.createElement('div'); col.appendChild(host);
      composer(host, M, { point: '', problem: '', __tab: 'daily' });
      col.insertAdjacentHTML('beforeend', RULES + `<p><a class="btn ghost" href="#share">Open the daily tracker ❯</a></p>`);
      end();
    },
    streak, tracker
  };
})();
