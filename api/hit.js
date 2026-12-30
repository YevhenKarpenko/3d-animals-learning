// The website reports here that somebody opened it, and once a minute what was looked at.
// No cookies, no names, no addresses are kept. A visit has a random number that lives only in the open page.
import { hasStore, run } from '../server/store.js';
import { berlin } from '../server/time.js';
import { BOT, device, markOf, place } from '../server/visitor.js';
import { loggedIn, ownPage } from '../server/session.js';

const ANIMALS = ['cat', 'dog', 'horse', 'cow', 'human', 'frog', 'fish', 'trex', 'penguin', 'yeti'], SECTIONS = ['look', 'compare', 'sounds', 'play'], TROUBLE = ['load', 'no3d', 'lost'], KEEP = 400 * 86400, FULL = 60000, BUSY = 1500;
const done = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
const some = (l, ok, max) => (Array.isArray(l) ? l.slice(0, max).filter(ok) : []), whole = (n, max) => (Number.isFinite(n) ? Math.min(max, Math.max(0, Math.round(n))) : 0);
let minute = 0, seen = new Map(), dated = '', full = '';

export default { async fetch(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const h = request.headers, ua = h.get('user-agent') || '';
  // Not counted: machines, test versions, the owners themselves, and everybody whose browser asks not to be counted.
  if (!hasStore() || !ownPage(h) || !ua || BOT.test(ua) || h.get('dnt') === '1' || h.get('sec-gpc') === '1' || (process.env.VERCEL_ENV || 'production') !== 'production' || loggedIn(h)) return done();
  try {
    const text = await request.text(); if (text.length > 3000) return done();
    const q = JSON.parse(text); if (!q || !/^[a-z0-9]{10,16}$/.test(q.i)) return done();
    const { day, hour } = berlin(); if (full === day) return done();
    const mark = await markOf(day, h), now = Math.floor(Date.now() / 60000); if (now !== minute) { minute = now; seen = new Map(); } seen.set(mark, (seen.get(mark) || 0) + 1); if (seen.get(mark) > BUSY) return done();
    const n = { i: q.i, t: Math.floor(Date.now() / 1000) }, put = (k, v) => { if (Array.isArray(v) ? v.length : v) n[k] = v; };
    put('s', whole(q.s, 90)); put('a', some(q.a, x => ANIMALS.includes(x), 10)); put('m', some(q.m, x => SECTIONS.includes(x), 4)); put('p', some(q.p, x => typeof x === 'string' && /^(cat|dog|horse|cow|human|frog|fish|trex|penguin|yeti)\.[a-z-]{2,40}$/.test(x), 30)); put('g', some(q.g, x => Number.isInteger(x) && x >= 0 && x <= 6, 5)); put('x', whole(q.x, 5)); put('y', q.y ? 1 : 0); put('e', some(q.e, x => TROUBLE.includes(x), 3)); if (Number.isFinite(q.z)) n.z = Math.round(Math.min(120, Math.max(0, q.z)) * 10) / 10;
    const first = [];
    if (q.begin === true) {
      const [fresh] = await run(['SADD', `seen:${day}`, mark]);
      Object.assign(n, { begin: 1, h: hour, n: fresh, ...place(h), ...device(ua), l: ['de', 'en', 'uk'].includes(q.l) ? q.l : '', f: typeof q.f === 'string' && /^[a-z0-9.-]{3,60}$/.test(q.f) ? q.f.replace(/^www\./, '') : '', k: typeof q.k === 'string' && /^[\p{L}\p{N}_-]{1,30}$/u.test(q.k) ? q.k.toLowerCase() : '' });
    }
    if (dated !== day) { dated = day; first.push(['EXPIRE', `seen:${day}`, 172800], ['EXPIRE', `log:${day}`, KEEP], ['SADD', 'open', day]); }
    const [length] = await run(['RPUSH', `log:${day}`, JSON.stringify(n)], ...first); if (length > FULL) full = day;
  } catch (e) { console.error('not counted:', e.message); }
  return done();
} };
