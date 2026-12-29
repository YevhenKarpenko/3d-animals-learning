// Opens and closes the admin page. POST {password} logs in, DELETE logs out.
import { createHash } from 'node:crypto';
import { hasStore, run } from '../server/store.js';
import { cookie, hasPassword, noCookie, ownPage, right } from '../server/session.js';
import { ipOf } from '../server/visitor.js';

const TRIES = 8, PAUSE = 900, say = (status, body, more = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...more } });
export default { async fetch(request) {
  const h = request.headers; if (!ownPage(h)) return say(403, { error: 'foreign' });
  if (request.method === 'DELETE') return say(200, { ok: true }, { 'set-cookie': noCookie });
  if (request.method !== 'POST') return say(405, { error: 'method' }, { allow: 'POST, DELETE' });
  if (!hasPassword() || !hasStore()) return say(503, { error: 'setup', need: { password: !hasPassword(), store: !hasStore() } });
  const who = 'try:' + createHash('sha256').update(ipOf(h) + process.env.ADMIN_PASSWORD).digest('base64url').slice(0, 22);
  try {
    const [n] = await run(['INCR', who], ['EXPIRE', who, PAUSE, 'NX']); if (n > TRIES) return say(429, { error: 'wait' });
    let q; try { q = JSON.parse((await request.text()).slice(0, 2000)); } catch { return say(400, { error: 'body' }); }
    if (!right(q?.password)) return say(401, { error: 'wrong', left: Math.max(0, TRIES - n) });
    await run(['DEL', who]); return say(200, { ok: true }, { 'set-cookie': cookie() });
  } catch (e) { console.error(e); return say(502, { error: 'store' }); }
} };
