// The database: Upstash Redis over plain HTTPS, no packages needed. Vercel sets the two variables when the database is connected.
const pick = (end) => { const k = Object.keys(process.env).find(k => k.endsWith(end) && process.env[k]); return k && process.env[k]; };
export const address = () => ({ url: pick('KV_REST_API_URL') || pick('UPSTASH_REDIS_REST_URL'), token: pick('KV_REST_API_TOKEN') || pick('UPSTASH_REDIS_REST_TOKEN') });
export const hasStore = () => { const a = address(); return !!(a.url && a.token); };

// Several commands in one request: run(['GET', 'a'], ['INCR', 'b']) gives the answers in the same order.
export async function run(...commands) {
  const { url, token } = address();
  const r = await fetch(url.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(commands), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`The database answered ${r.status}`);
  return (await r.json()).map((x) => { if (x.error) throw new Error(x.error); return x.result; });
}
