/* Optional anonymous feedback collector for the Digital Study Hub. Runs free on Cloudflare Workers + KV.
   Receives votes, notes and error reports from assets/feedback.js and lets you read a summary.
   Setup steps: docs/FEEDBACK_SETUP.md.
   Bindings: KV namespace FEEDBACK, secret ADMIN_KEY, variable ALLOWED_ORIGIN (e.g. https://thesavvybyjude.github.io) */
const KINDS = new Set(['vote', 'note', 'error']);
const cap = (s, n) => String(s ?? '').slice(0, n);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = env.ALLOWED_ORIGIN || '*';
    const cors = { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, GET, OPTIONS', 'access-control-allow-headers': 'content-type' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    if (req.method === 'POST') {
      let d; try { d = JSON.parse(await req.text()); } catch { return new Response('bad json', { status: 400, headers: cors }); }
      if (!KINDS.has(d.kind)) return new Response('bad kind', { status: 400, headers: cors });
      const route = cap(d.route, 120), day = new Date().toISOString().slice(0, 10);
      if (d.kind === 'vote' && (d.v === 1 || d.v === -1)) {
        const k = `vote:${route}`, cur = JSON.parse((await env.FEEDBACK.get(k)) || '{"up":0,"down":0}');
        d.v === 1 ? cur.up++ : cur.down++; cur.title = cap(d.title, 100);
        await env.FEEDBACK.put(k, JSON.stringify(cur));
      } else {
        const bucket = `${d.kind}:${day}`, list = JSON.parse((await env.FEEDBACK.get(bucket)) || '[]');
        list.push({ t: Date.now(), route, browser: cap(d.browser, 60), type: cap(d.type, 30), msg: cap(d.msg || d.text, 400), extra: cap(d.extra, 200) });
        await env.FEEDBACK.put(bucket, JSON.stringify(list.slice(-200)), { expirationTtl: 60 * 60 * 24 * 90 });  // keep 90 days; at most 200 per kind per day
      }
      return new Response('ok', { headers: cors });
    }

    if (req.method === 'GET' && url.pathname === '/stats') {
      if (!env.ADMIN_KEY || url.searchParams.get('key') !== env.ADMIN_KEY) return new Response('forbidden', { status: 403 });
      const votes = [], l = await env.FEEDBACK.list({ prefix: 'vote:' });
      for (const k of l.keys) { const v = JSON.parse(await env.FEEDBACK.get(k.name)); votes.push({ route: k.name.slice(5), ...v }); }
      votes.sort((a, b) => b.down - a.down);
      const recent = async kind => { const out = []; for (let i = 0; i < 7; i++) { const day = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); out.push(...JSON.parse((await env.FEEDBACK.get(`${kind}:${day}`)) || '[]')); } return out.reverse().slice(0, 100); };
      return Response.json({ totals: { up: votes.reduce((a, v) => a + v.up, 0), down: votes.reduce((a, v) => a + v.down, 0) }, worstPages: votes.slice(0, 15), bestPages: [...votes].sort((a, b) => b.up - a.up).slice(0, 15), errors: await recent('error'), notes: await recent('note') });
    }
    return new Response('Digital Study Hub feedback collector', { headers: cors });
  }
};
