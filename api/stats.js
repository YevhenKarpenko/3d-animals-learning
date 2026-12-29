// The numbers for the admin page: GET /api/stats?days=30. Only after login.
import { hasStore, run } from '../server/store.js';
import { berlin, shift, span } from '../server/time.js';
import { dayOf, empty, merge, visits } from '../server/count.js';
import { hasPassword, loggedIn } from '../server/session.js';

const PAGE = 5000, MONTHS = 13, say = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const finished = new Map(); // days that are over never change
async function notesOf(day) { const all = []; for (let i = 0; ; i += PAGE) { const [l] = await run(['LRANGE', `log:${day}`, i, i + PAGE - 1]); for (const x of l) try { all.push(JSON.parse(x)); } catch { /* a broken line is left out */ } if (l.length < PAGE) return all; } }

export default { async fetch(request) {
  if (request.method !== 'GET') return say(405, { error: 'method' });
  if (!hasPassword() || !hasStore()) return say(503, { error: 'setup', need: { password: !hasPassword(), store: !hasStore() } });
  if (!loggedIn(request.headers)) return say(401, { error: 'login' });
  try {
    const n = [7, 30, 90, 365].find(x => x === +new URL(request.url).searchParams.get('days')) || 30, { day: today, hour } = berlin(), yesterday = shift(today, -1);
    const from = shift(today, 1 - n), before = shift(from, -n), monthStart = `${shift(today.slice(0, 7) + '-15', -30.4 * (MONTHS - 1) | 0).slice(0, 7)}-01`, all = span(before < monthStart ? before : monthStart, yesterday), days = {};
    // A day that is over is added up once. After that its sums are kept, and its single notes only for another 30 days.
    let partial = false; const ask = all.filter(d => !finished.has(d)); if (ask.length) {
      const [open, sums] = await run(['SMEMBERS', 'open'], ['MGET', ...ask.map(d => `day:${d}`)]), todo = new Set(open);
      ask.forEach((d, i) => { if (sums[i]) finished.set(d, JSON.parse(sums[i])); else if (!todo.has(d) && d < yesterday) finished.set(d, null); });
      // The newest first, eight at a time. If nobody looked here for months and time runs out, the page asks again for the rest.
      const sum = async (d) => { const x = dayOf(await notesOf(d)); if (d === yesterday && hour < 1) { days[d] = x; return; } await run(['SET', `day:${d}`, JSON.stringify(x), 'EX', 800 * 86400], ['EXPIRE', `log:${d}`, 30 * 86400], ['SREM', 'open', d]); finished.set(d, x); };
      const l = [...todo].filter(d => d < today && !finished.has(d)).sort().reverse(), start = Date.now(); while (l.length && Date.now() - start < 15000) await Promise.all(l.splice(0, 8).map(sum)); partial = l.length > 0;
    }
    for (const d of all) if (finished.get(d)) days[d] = finished.get(d);
    const fresh = await notesOf(today), old = fresh.length < 400 ? await notesOf(yesterday) : []; days[today] = dayOf(fresh);
    const range = (a, b) => span(a, b).map(d => days[d]).filter(Boolean), now = Date.now() / 1000, last = visits([...old, ...fresh]).filter(v => v.begun).sort((a, b) => b.t - a.t);
    const heat = Array.from({ length: 7 }, () => Array(24).fill(0)); for (const d of span(from, today)) days[d]?.h.forEach((x, i) => { heat[(new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7][i] += x; });
    const small = (x = empty()) => ({ v: x.v, u: x.u, s: x.s, q: x.q, p: Object.values(x.p).reduce((a, b) => a + b, 0) }), months = {}; for (const [d, x] of Object.entries(days)) if (d >= monthStart) (months[d.slice(0, 7)] ||= []).push(x);
    const known = Object.keys(days).filter(d => days[d].v).sort()[0] || today;
    return say(200, { partial, days: n, from, to: today, first: known, time: new Date().toISOString(), series: span(from, today).map(d => ({ d, ...small(days[d]) })), total: merge(range(from, today)), before: known <= before ? small(merge(range(before, shift(from, -1)))) : null, months: Object.entries(months).sort().map(([m, l]) => ({ m, ...small(merge(l)) })), heat,
      online: last.filter(v => now - v.last < 100).length, last: last.slice(0, 60).map(v => ({ t: v.t, now: now - v.last < 100, s: v.s, c: v.c, d: v.d, o: v.o, b: v.b, l: v.l, f: v.f, k: v.k, a: [...v.a], m: [...v.m], p: v.p.length, g: v.g, e: [...v.e] })) });
  } catch (e) { console.error(e); return say(502, { error: 'store' }); }
} };
