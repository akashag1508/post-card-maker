// Saves what a visitor chooses to send. Card text and photos are never sent here.
const NOTICE = '2026-12-29';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
// Trim, cap the length and drop leading characters that spreadsheets read as formulas.
const clean = (v, max) => String(v ?? '').trim().slice(0, max).replace(/^[=+\-@\t\r]+/, '');
const phoneClean = (v) => String(v ?? '').replace(/[^0-9+ ()-]/g, '').trim().slice(0, 24);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    const origin = request.headers.get('origin');
    if (origin && new URL(origin).host !== url.host) return json({ error: 'origin' }, 403);
    if (env.LIMIT) {
      const { success } = await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') || 'local' });
      if (!success) return json({ error: 'slow down' }, 429);
    }
    let b;
    try {
      const raw = await request.text();
      if (raw.length > 2000) return json({ error: 'too long' }, 413);
      b = JSON.parse(raw);
    } catch { return json({ error: 'bad request' }, 400); }
    if (!b || typeof b !== 'object') return json({ error: 'bad request' }, 400);
    if (b.website) return json({ ok: true }); // honeypot field only bots fill

    const now = new Date().toISOString();
    if (url.pathname === '/api/lead') {
      const email = String(b.email ?? '').trim().toLowerCase().slice(0, 200);
      if (!EMAIL.test(email)) return json({ error: 'email' }, 400);
      const id = crypto.randomUUID(), token = crypto.randomUUID();
      const cf = request.cf || {};
      await env.DB.prepare('INSERT INTO leads (id, token, email, city, country, contact_ok, notice_version, created_at) VALUES (?,?,?,?,?,?,?,?)')
        .bind(id, token, email, clean(cf.city, 80), clean(cf.country, 8), b.contactOk === true ? 1 : 0, NOTICE, now).run();
      return json({ ok: true, id, token });
    }
    if (url.pathname === '/api/lead/details') {
      await env.DB.prepare('UPDATE leads SET name = ?, phone = ?, updated_at = ? WHERE id = ? AND token = ?')
        .bind(clean(b.name, 120), phoneClean(b.phone), now, String(b.id ?? ''), String(b.token ?? '')).run();
      return json({ ok: true });
    }
    if (url.pathname === '/api/feedback') {
      await env.DB.prepare('INSERT INTO feedback (id, useful, comment, created_at) VALUES (?,?,?,?)')
        .bind(crypto.randomUUID(), b.useful ? 1 : 0, clean(b.comment, 500), now).run();
      return json({ ok: true });
    }
    return json({ error: 'not found' }, 404);
  },
};
