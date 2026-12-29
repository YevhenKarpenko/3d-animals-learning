// Tells our own server that the site was opened and what was looked at. Nothing is written to the device and no name is known:
// the visit has a random number that lives only as long as this page is open. The server side is api/hit.js.
const here = location.hostname, off = !/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[)|claude/.test(here) && !/[?&]count\b/.test(location.search);
const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
let box = {}, secs = 0, busy = 0, been = new Set(), ready = false;
const post = (o) => { if (off) return; const text = JSON.stringify({ i: id, ...o }); try { if (navigator.sendBeacon?.('/api/hit', text)) return; } catch { /* the other way */ } fetch('/api/hit', { method: 'POST', body: text, keepalive: true }).catch(() => {}); };
function flush() { if (!secs && !Object.keys(box).length) return; post({ ...box, s: secs }); box = {}; secs = 0; }

// note('a', 'cat') an animal, 'm' a section, 'p' a part of the body, 'g' stars of a game, 'x' a tour, 'e' trouble. Animals and sections count once a visit.
export function note(kind, what) { if (kind === 'x') box.x = (box.x || 0) + 1; else { const k = kind + what; if (kind !== 'p' && kind !== 'g') { if (been.has(k)) return; been.add(k); } const l = box[kind] ||= []; if (l.length < 30) l.push(what); } if (kind === 'e') flush(); }
// The first animal can be seen: how long did that take?
export function loaded() { if (ready) return; ready = true; if (!document.hidden) box.z = Math.round(performance.now() / 100) / 10; }
let begun = false;
export function begin(lang) {
  if (begun) return; begun = true;
  let from = ''; try { const h = new URL(document.referrer).hostname; if (h !== here) from = h; } catch { /* typed in or opened from an app */ }
  post({ begin: true, l: lang, f: from.toLowerCase(), k: new URLSearchParams(location.search).get('von') || '' });
  const touch = (e) => { busy = 0; if (e.pointerType === 'touch' && !been.has('touch')) { been.add('touch'); box.y = 1; } };
  addEventListener('pointerdown', touch, true); addEventListener('keydown', () => { busy = 0; }, true);
  // Only time that somebody really spends here: the page is in front and was touched in the last two minutes.
  setInterval(() => { if (!document.hidden && ++busy <= 120) secs++; if (secs >= 60) flush(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); addEventListener('pagehide', flush);
}
