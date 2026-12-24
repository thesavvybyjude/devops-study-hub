/* Visit counter. Off until DSH_CONFIG.counter holds a GoatCounter site code.
   Sends: which page was opened, its title, and where the visitor came from. No cookies, no IDs, nothing they typed.
   Links shared on social media carry ?from=tiktok (or instagram, youtube, telegram...), which is counted as the source. */
(function () {
  const C = window.DSH_CONFIG || {}, code = C.counter || '', BASE = '/devops-study-hub/';
  if (!/^[a-z0-9-]+$/i.test(code) || !(C.reportHosts || []).includes(location.hostname) || navigator.webdriver) return;
  const from = (new URLSearchParams(location.search).get('from') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
  let ref = from || document.referrer, last;
  const page = () => {
    const file = location.pathname.replace(BASE, '').replace(/index\.html$/, '');
    if (file && file !== '/') return file;                                   // a static page under learn/
    let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { }
    const p = h.split('/');
    return p[0] === 'verify' ? 'verify' : p.slice(0, 2).join('/') || 'home'; // a certificate link holds a name: never send it
  };
  function count() {
    const p = page(); if (p === last) return; last = p;
    const q = new URLSearchParams({ p: '/' + p, t: p === 'verify' ? 'Verify a certificate' : document.title, r: ref, rnd: Math.random().toString(36).slice(2, 8) });
    ref = '';                                                                // only the first page of a visit has a source
    fetch(`https://${code}.goatcounter.com/count?${q}`, { mode: 'no-cors', keepalive: true, credentials: 'omit' }).catch(() => { });
  }
  const soon = () => setTimeout(count, 1200);                                // wait for the lesson to set its title
  soon(); addEventListener('hashchange', soon);
})();
