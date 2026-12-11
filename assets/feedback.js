/* Feedback and monitoring, with no backend required.
   - Every page ends with "Was this helpful?" (👍 / 👎) and links to report a problem, suggest an improvement,
     or edit the lesson on GitHub. Reports open a prefilled GitHub issue, so everything is logged in the repo.
   - Anything that breaks (script errors, failed data loads, diagrams that fail) is captured in a small local log
     and a toast offers to report it with the details attached.
   - If DSH_CONFIG.endpoint is set, votes and error reports are also sent there (anonymous, no personal data).
   What is sent: page route, vote or error text, browser family, screen width. Nothing else. No cookies, no IDs. */
(function () {
  const C = window.DSH_CONFIG || {}, REPO = C.repo || '';
  const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const route = () => decodeURIComponent(location.hash.slice(1)) || 'home';
  const browser = () => { const u = navigator.userAgent; const f = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'other'; return f + (/Mobi/.test(u) ? ' mobile' : ' desktop') + ' ' + innerWidth + 'px'; };
  const reporting = () => !!C.endpoint && (C.reportHosts || []).includes(location.hostname);
  let sent = 0, seenErr = new Set(), toast;

  function send(kind, data) {
    if (!reporting() || sent >= 8) return;               // at most 8 events per page load: a broken page must not flood the collector
    sent++;
    const body = JSON.stringify({ kind, route: route(), browser: browser(), t: Date.now(), ...data });
    try { navigator.sendBeacon ? navigator.sendBeacon(C.endpoint, new Blob([body], { type: 'text/plain' })) : fetch(C.endpoint, { method: 'POST', body, keepalive: true, mode: 'no-cors' }); } catch (e) { }
  }
  const issue = (label, title, body) => `https://github.com/${REPO}/issues/new?labels=${encodeURIComponent(label)}&title=${encodeURIComponent(title.slice(0, 120))}&body=${encodeURIComponent(body.slice(0, 5500))}`;
  const context = () => `Page: ${location.origin}${location.pathname}#${route()}\nBrowser: ${browser()}\n`;

  /* ---------- error log ---------- */
  function log(kind, msg, extra) {
    msg = String(msg || '').slice(0, 300);
    const key = kind + '|' + route() + '|' + msg; if (seenErr.has(key)) return; seenErr.add(key);
    const L = LS.get('dsh-errors', []); L.push({ t: Date.now(), kind, route: route(), msg, extra: extra ? String(extra).slice(0, 400) : '' });
    LS.set('dsh-errors', L.slice(-30));
    send('error', { type: kind, msg, extra: extra ? String(extra).slice(0, 400) : '' });
    showToast(kind, msg, extra);
  }
  function showToast(kind, msg, extra) {
    if (!document.body) return;
    toast = toast || (() => { const d = document.createElement('div'); d.className = 'fb-toast'; d.setAttribute('role', 'status'); document.body.appendChild(d); return d; })();
    const body = `${context()}What broke: ${kind}\nDetails: ${msg}${extra ? '\n' + extra : ''}\n\nWhat I was doing:\n`;
    toast.innerHTML = `<span>Something on this page didn't load properly.</span> <a href="${esc(issue('bug', 'Bug: ' + kind + ' on ' + route(), body))}" target="_blank" rel="noopener">Report it</a> <button aria-label="Dismiss">×</button>`;
    toast.querySelector('button').onclick = () => toast.remove() || (toast = null);
    toast.hidden = false;
  }
  addEventListener('error', e => {
    if (e.target && e.target !== window && (e.target.src || e.target.href)) { log('resource', 'failed to load ' + (e.target.src || e.target.href).replace(location.origin, '')); return; }
    if (/ResizeObserver loop|Script error\.?$/.test(e.message || '')) return;           // browser noise, not a bug
    log('script-error', e.message, (e.filename || '').replace(location.origin, '') + ':' + e.lineno);
  }, true);
  addEventListener('unhandledrejection', e => log('promise', (e.reason && (e.reason.message || e.reason)) || 'rejected'));

  /* ---------- the "was this helpful" widget ---------- */
  function widget(host, o) {
    const r = o.route || route(), votes = LS.get('dsh-votes', {}), prev = votes[r];
    const file = o.file ? `https://github.com/${REPO}/edit/main/${o.file}` : `https://github.com/${REPO}`;
    const base = `${context()}Page title: ${o.title || ''}\n\n`;
    const w = document.createElement('section'); w.className = 'fb'; w.setAttribute('aria-label', 'Feedback');
    w.innerHTML = `<div class="fb-q"><b>Was this page helpful?</b>
        <button class="fb-b" data-v="1" aria-pressed="${prev === 1}">👍 Yes</button><button class="fb-b" data-v="-1" aria-pressed="${prev === -1}">👎 Not really</button><span class="fb-t" aria-live="polite"></span></div>
      <div class="fb-more" hidden><label>What was wrong or missing? <textarea rows="3" maxlength="800" placeholder="e.g. the command in step 3 gives an error on Ubuntu 24.04"></textarea></label>
        <a class="btn ghost fb-send" target="_blank" rel="noopener">Send as a GitHub issue ❯</a> <small>Opens a prefilled issue on GitHub. You need a free GitHub account.</small></div>
      <div class="fb-links"><a target="_blank" rel="noopener" href="${esc(issue('bug', 'Bug: ' + (o.title || r), base + 'What happened:\n'))}">Report a problem</a>
        <a target="_blank" rel="noopener" href="${esc(issue('suggestion', 'Suggestion: ' + (o.title || r), base + 'What would make this better:\n'))}">Suggest an improvement</a>
        <a target="_blank" rel="noopener" href="${esc(issue('content-error', 'Wrong or outdated: ' + (o.title || r), base + 'What is wrong (command, flag, version, fact) and what it should be:\n'))}">Something is wrong or outdated</a>
        <a target="_blank" rel="noopener" href="${esc(file)}">Edit this lesson on GitHub</a></div>`;
    const more = w.querySelector('.fb-more'), ta = w.querySelector('textarea'), t = w.querySelector('.fb-t'), sendA = w.querySelector('.fb-send');
    const upd = () => { sendA.href = issue('suggestion', 'Feedback: ' + (o.title || r), base + 'Not helpful because:\n' + ta.value); };
    ta.oninput = upd; upd();
    w.querySelectorAll('.fb-b').forEach(b => b.onclick = () => {
      const v = +b.dataset.v; votes[r] = v; LS.set('dsh-votes', votes);
      w.querySelectorAll('.fb-b').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      send('vote', { v, title: o.title || '' });
      t.textContent = v === 1 ? 'Thanks. That helps.' : 'Sorry about that. Tell us what was wrong:';
      more.hidden = v === 1;
      if (v === -1) ta.focus();
    });
    ta.addEventListener('change', () => { if (ta.value.trim()) send('note', { text: ta.value.trim().slice(0, 800), title: o.title || '' }); });
    host.appendChild(w);
  }

  window.Feedback = { widget, log, errors: () => LS.get('dsh-errors', []) };
})();
