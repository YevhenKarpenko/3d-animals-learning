// The explorer's passport: what was found, stickers and secrets. There is no account and nothing goes to a server.
// Finds live in this page until the child presses "save"; then they are kept in this browser only. A link or QR code carries them to another device.
import { ORDER, PINS, SOUNDS, SP, T, TOPICS } from './data.js';
import { LOOK } from './look.js';
import { $, audio, calm, el, icon, pic, tone } from './ui.js';
import { qr } from './qr.js';

const KEY = 'pass', EGGS = ['tickle', 'night', 'bone', 'ruffle', 'rattle'], RANKS = [0, 2, 5, 9, 14];
const PARTS = Object.fromEntries(ORDER.map(s => [s, [...new Set(PINS[s].flatMap(l => l.map(q => (Array.isArray(q) ? q[0] : q))))]]));
const list = (k, l) => l.map(x => `${k}:${x}`), partsOf = (s) => list('p', PARTS[s].map(k => `${s}.${k}`)), VOICES = ORDER.flatMap(s => SOUNDS[s]).filter(v => v !== 'speak');
const NEED = { tours: list('t', ORDER), topics: list('c', TOPICS.map(t => t.id)), voices: list('v', VOICES), hearts: list('h', ORDER), langs: list('l', ['de', 'en', 'uk']), game: ['g:6'] };
// Everything that can be found, always in this order: the link holds one yes or no for each.
const ALL = [...ORDER.flatMap(partsOf), ...Object.values(NEED).flat(), ...list('e', EGGS)];
const ICON = { ten: 'look', tours: 'go', topics: 'compare', voices: 'sound', hearts: 'heart', langs: 'globe', game: 'play', tickle: 'paw', night: 'moon', bone: 'bone', ruffle: 'wind', rattle: 'skull' };

// ----- the link: 4 bits version, 3 picture, 3 + 3 name, the finds, 8 bits to notice a broken link -----
const sum = (bits) => { let h = 7; for (const c of bits + ALL.join()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ((h ^ h >>> 8 ^ h >>> 16) & 255).toString(2).padStart(8, '0'); }, bin = (n, w) => n.toString(2).padStart(w, '0');
function pack(s) { let b = bin(1, 4) + bin(ORDER.indexOf(s.face), 3) + bin(s.name[0], 3) + bin(s.name[1], 3) + ALL.map(x => +s.got.has(x)).join(''); b += sum(b); b = b.padEnd(Math.ceil(b.length / 8) * 8, '0'); return btoa(String.fromCharCode(...b.match(/.{8}/g).map(x => parseInt(x, 2)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); }
function unpack(code) { try { const b = [...atob(code.replace(/-/g, '+').replace(/_/g, '/'))].map(c => bin(c.charCodeAt(0), 8)).join(''), n = 13 + ALL.length, face = ORDER[parseInt(b.slice(4, 7), 2)]; if (b.length < n + 8 || b.slice(n, n + 8) !== sum(b.slice(0, n)) || !face) return null; return { face, name: [parseInt(b.slice(7, 10), 2), parseInt(b.slice(10, 13), 2)], got: new Set(ALL.filter((_, i) => b[13 + i] === '1')) }; } catch { return null; } }

export function passport(A) {
  const rnd = (n) => Math.floor(Math.random() * n), blank = () => ({ name: [rnd(8), rnd(8)], face: A.sp, got: new Set() });
  let S = blank(), kept = false, news = 0, nudged = false, moving = false, sure = false, note = '';
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.got)) { S = { name: [0, 1].map(i => (Number.isInteger(o.name?.[i]) ? o.name[i] & 7 : 0)), face: ORDER.includes(o.face) ? o.face : 'cat', got: new Set(o.got.filter(x => ALL.includes(x))) }; kept = true; } } catch { /* begins empty */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ name: S.name, face: S.face, got: [...S.got] })); return true; } catch { return false; } };
  const count = (ids) => ids.reduce((n, x) => n + S.got.has(x), 0);
  // Every sticker: how much is done, how much is needed.
  const stickers = () => { const P = T.pass; return [{ id: 'ten', n: P.s.ten, done: Math.min(10, count(ORDER.flatMap(partsOf))), of: 10 }, ...ORDER.map(s => ({ id: s, face: s, n: P.whole(s), done: count(partsOf(s)), of: PARTS[s].length })), ...Object.keys(NEED).map(id => ({ id, n: P.s[id], done: count(NEED[id]), of: NEED[id].length })), ...EGGS.map(id => ({ id, secret: true, n: P.s[id], done: count([`e:${id}`]), of: 1 }))]; };
  const won = (l = stickers()) => l.filter(s => s.done >= s.of), badge = (s, on) => el('span', { class: 'badge' + (on ? '' : ' off'), style: `--c:${s.face ? LOOK[s.face].bg : 'var(--sun)'}` }, s.face ? pic('face', s.face) : icon(ICON[s.id]));

  // ----- messages at the top -----
  const box = $('#toast'), queue = []; let hold = 0;
  const say = (...kids) => { queue.push(kids); if (!hold) next(); };
  function next() { const k = queue.shift(); if (!k) { hold = 0; box.replaceChildren(); return; } box.replaceChildren(el('button', { onclick: () => { queue.length = 0; clearTimeout(hold); next(); open(); } }, k)); hold = setTimeout(next, 4200); }
  const shower = (n, love) => { if (calm.matches) return; const c = ['#ff6a55', '#ffd23f', '#35c98a', '#2f9bff', '#ff62a5', '#fff']; for (let k = 0; k < n; k++) { const b = el('i', { class: love ? 'love' : 'bit', style: `left:${rnd(100)}%;${love ? 'color' : 'background'}:${love ? c[[0, 4, 5][k % 3]] : c[k % 6]};--dx:${rnd(160) - 80}px;--r:${love ? rnd(60) - 30 : rnd(1400) - 700}deg;animation-delay:${(Math.random() * .7).toFixed(2)}s` }, love && icon('heart')); b.addEventListener('animationend', () => b.remove()); A.el.air.append(b); } };

  function found(id) {
    if (!ALL.includes(id) || S.got.has(id)) return false; const before = new Set(won().map(s => s.id)); S.got.add(id); if (kept) keep();
    const fresh = won().filter(s => !before.has(s.id)); for (const s of fresh) { news++; say(badge(s, true), el('span', {}, el('b', {}, T.pass.got), s.n[0])); } if (fresh.length) shower(26);
    if (!kept && !nudged && S.got.size >= 8) { nudged = true; say(el('span', { class: 'badge', style: '--c:var(--sun)' }, icon('pass')), el('span', {}, el('b', {}, T.pass.nudge), T.pass.nudgeP)); }
    mark(); if (id[0] === 'p' && !calm.matches) { const w = tab.querySelector('.w'); w.classList.remove('hop'); void w.offsetWidth; w.classList.add('hop'); } if (dlg.open) draw(); return true;
  }

  // ----- the button and the page itself -----
  const dlg = $('#pass'), tab = el('button', { class: 'tab pass', 'aria-haspopup': 'dialog', onclick: () => open() }, el('span', { class: 'w' }, icon('pass'), el('i', { class: 'dot', hidden: true })), el('span', {}, ''));
  const mark = () => { const d = tab.querySelector('.dot'); d.hidden = !news; d.textContent = news || ''; };
  function open() { news = 0; mark(); moving = sure = false; draw(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); dlg.addEventListener('close', () => { note = ''; });
  const link = () => `${location.origin}${location.pathname}#pass=${pack(S)}`;
  function code() { const m = qr(link()); if (!m) return null; const n = m.length + 8, t = document.createElement('template'); let d = ''; m.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; })); t.innerHTML = `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" shape-rendering="crispEdges"><path d="${d}"/></svg>`; t.content.firstChild.setAttribute('aria-label', T.pass.qr); return t.content.firstChild; }
  function draw() {
    const P = T.pass, l = stickers(), w = won(l).length, r = RANKS.filter(x => w >= x).length - 1, to = RANKS[r + 1], at = dlg.scrollTop, change = (f) => () => { f(); if (kept) keep(); draw(); };
    const tile = (s) => { const on = s.done >= s.of; return el('li', { class: on ? 'on' : '' }, badge(s, on), el('b', {}, s.secret && !on ? '???' : s.n[0]), el('span', {}, s.n[1]), !on && s.of > 1 && el('small', {}, P.of(s.done, s.of))); };
    dlg.replaceChildren(...[
      el('div', { class: 'p-top', style: `--c:${LOOK[S.face].bg}` }, el('button', { class: 'p-face', 'aria-label': P.face(ORDER[(ORDER.indexOf(S.face) + 1) % ORDER.length]), onclick: change(() => { S.face = ORDER[(ORDER.indexOf(S.face) + 1) % ORDER.length]; }) }, pic('face', S.face)), el('div', {}, el('p', { class: 'p-t' }, P.title), el('h2', { id: 'pass-h' }, P.nick(...S.name)), el('button', { class: 'p-name', onclick: change(() => { const o = S.name.join(); while (S.name.join() === o) S.name = [rnd(8), rnd(8)]; }) }, icon('again'), P.another)), el('button', { class: 'x', 'aria-label': T.ui.close, onclick: () => dlg.close() }, icon('close'))),
      note && el('p', { class: 'p-note', role: 'status' }, note),
      el('div', { class: 'p-rank' }, el('strong', {}, P.ranks[r]), el('span', { class: 'p-bar' }, el('i', { style: `width:${Math.round(to ? (w - RANKS[r]) / (to - RANKS[r]) * 100 : 100)}%` })), el('p', {}, to ? P.next(to - w, P.ranks[r + 1]) : P.top)),
      kept ? el('p', { class: 'p-kept' }, icon('check'), P.saved) : el('div', { class: 'fact' }, el('h3', {}, P.saveH), el('p', {}, P.saveP), el('button', { class: 'pill dark', onclick: () => { if (keep()) { kept = true; note = ''; } else note = P.noSave; draw(); } }, P.save)),
      el('h3', {}, P.bodies), el('ul', { class: 'p-body' }, ORDER.map(s => { const n = count(partsOf(s)); return el('li', {}, el('button', { onclick: () => { dlg.close(); A.go('look', { sp: s }); } }, pic('face', s), el('span', { class: 'p-n' }, SP[s].n), el('span', { class: 'p-bar' }, el('i', { style: `width:${n / PARTS[s].length * 100}%;background:${LOOK[s].bg}` })), el('span', { class: 'p-c' }, P.of(n, PARTS[s].length)))); })),
      el('h3', {}, P.stickers), el('ul', { class: 'p-st' }, l.filter(s => !s.secret).map(tile)), el('h3', {}, P.secrets), el('p', {}, P.secretsP), el('ul', { class: 'p-st two' }, l.filter(s => s.secret).map(tile)),
      moving ? el('div', { class: 'p-move' }, code(), el('div', {}, el('p', {}, P.moveP), el('button', { class: 'pill dark', onclick: async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(link()); b.textContent = P.copied; } catch { b.replaceWith(el('input', { class: 'p-link', readonly: true, value: link(), 'aria-label': P.copy, onfocus: (x) => x.target.select() })); } } }, P.copy))) : null,
      el('div', { class: 'btns' }, !moving && el('button', { class: 'pill soft', onclick: () => { moving = true; draw(); dlg.querySelector('.p-move').scrollIntoView({ block: 'center' }); } }, P.move), (kept || S.got.size > 1) && !sure && el('button', { class: 'pill soft', onclick: () => { sure = true; draw(); dlg.querySelector('.p-sure button').focus(); } }, P.wipe)),
      sure && el('div', { class: 'p-sure' }, el('p', {}, P.sure), el('button', { class: 'pill dark', onclick: () => { sure = false; draw(); } }, P.no), el('button', { class: 'pill soft', onclick: () => { try { localStorage.removeItem(KEY); } catch { /* there was nothing */ } S = blank(); kept = sure = moving = false; nudged = true; draw(); dlg.scrollTop = 0; } }, P.yes)),
    ].filter(Boolean)); dlg.scrollTop = at;
  }

  // ----- secrets -----
  let row = { k: '', n: 0, t: 0 }, dark = false, k = 0, last = '', played = null;
  const lamp = $('#lamp'), base = new Map(), NIGHT = { uBg: '#0a1030', uFl: '#0c1434', uGlow: '#1c2b66' };
  function night(on) { if (on === dark) return; dark = on; document.body.toggleAttribute('data-night', on); lamp.hidden = !on; if (on) label(); }
  const label = () => { if (dark) lamp.replaceChildren(el('p', {}, A.sp === 'human' ? T.pass.nightH : T.pass.nightA), el('button', { class: 'pill sun', onclick: () => night(false) }, icon('bulb'), T.pass.light)); };
  function shade(dt) { const g = dark ? 1 : 0, st = A.stage, now = A.actors.map(a => a.sp).join(); if (k === g && (!k || now === last)) return; if (now !== last) { last = now; label(); } k = calm.matches || Math.abs(g - k) < .004 ? g : k + (g - k) * (1 - Math.exp(-dt * 3.2)); st.U.uExp.value = 1 - .87 * k; st.U.uNight.value = k; for (const a of A.actors) { const U = a.U; for (const n in NIGHT) { U[n].value.set(LOOK[a.sp][{ uBg: 'bg', uFl: 'fl', uGlow: 'glow' }[n]]); if (k) { let c = base.get(n); if (!c) base.set(n, c = U[n].value.clone().set(NIGHT[n])); U[n].value.lerp(c, k); } } U.uPupil.value = LOOK[a.sp].pupil + k * (a.sp === 'cat' ? .36 : .12); } }
  const rattle = () => { A.apart(true); const n = [0, 2, 4, 7, 9, 12, 14, 16].map(x => 520 * 2 ** (x / 12)), up = [...n].sort(() => Math.random() - .5); tone([...up.map((f, i) => [f, i * .07, .12]), ...n.map((f, i) => [f, 1.75 + i * .06, .14])]); setTimeout(() => { if (A.m === 'look' && A.actors[0]?.exG) A.apart(false); }, 1700); };
  // Taps on the same spot in a row. The second and later ones no longer open the part again.
  function tap(h) {
    const a = h?.actor, v = h?.view; if (!a || h.i < 0) { row.n = 0; return false; } const L = Math.round(A.layer), near = (m, r) => { const p = v.px(a.spot(a.m.marks[m])), q = v.px(a.spot([a.m.marks[m][0], a.m.marks[m][1] + a.L * .05, a.m.marks[m][2]])); return Math.hypot(p.x - h.x, p.y - h.y) < Math.max(20, Math.hypot(p.x - q.x, p.y - q.y) * r); };
    const what = L === 0 && (h.eye || h.part.k === 'eye') ? 'night' : L === 0 && a.sp === 'cat' && h.part.k === 'head' && near('nose', .55) ? 'tickle' : L === 3 && ['skull', 'mandible', 'teeth'].includes(h.part.k) && !a.exG ? 'rattle' : '', now = performance.now(), key = what && what + a.sp;
    row = { k: key, n: key && row.k === key && now - row.t < 5000 ? row.n + 1 : 1, t: now }; if (!what || row.n === 1) return false; const full = what === 'tickle' ? 5 : 3; if (row.n < full) { tone([[what === 'rattle' ? 300 : 440 * 1.19 ** row.n, 0, .09]]); return true; }
    row.n = 0; if (what === 'night') { A.close(); if (a.sp !== 'human') found('e:night'); night(!dark); return true; } if (what === 'rattle') { rattle(); found('e:rattle'); return true; }
    found('e:tickle'); shower(18, true); played?.stop(); audio.play('purr', { end: () => { played = null; } }).then(p => { played = p; }).catch(() => {}); return true;
  }
  function frame(dt) { shade(dt); const a = A.actors[0], s = a?.sw?.p; if (s && a.sp !== 'human' && A.m === 'look' && a.p < .5 && !S.got.has('e:ruffle') && A.stage.drag == null && A.stage.idle < 2.5 && Math.hypot(...s) > 1.05) found('e:ruffle'); }

  // A link from another device: the finds are added, and the child decides whether to save them here.
  const from = location.hash.match(/^#pass=([\w-]{10,90})$/)?.[1];
  const arrive = () => { if (!from) return; const o = unpack(from); if (o) { const empty = S.got.size < 3 && !kept; if (empty) { S.name = o.name; S.face = o.face; } for (const x of o.got) S.got.add(x); if (kept) keep(); note = T.pass.came; } else note = T.pass.bad; open(); };
  return { tab, found, open, tap, frame, arrive, light: () => night(false), relabel() { tab.lastChild.textContent = T.pass.tab; label(); if (dlg.open) draw(); }, get state() { return { ...S, kept, dark, link: link() }; } };
}
