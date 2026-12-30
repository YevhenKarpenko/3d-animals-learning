// The way in for children: choose an animal, get a made-up name, go. No password, no email, no account.
// Several children can share a device; each has an own passport. See book.js for what is kept and where.
import { ORDER, SP, T } from './data.js';
import { LOOK } from './look.js';
import { $, calm, el, icon, pic, tone } from './ui.js';
import { MAX, codeIn, fresh, mine, others, same, turnTo, unpack, won } from './book.js';

export const words = () => window.LAND[T.code];
export const everybody = () => [mine(), ...others()].filter(Boolean);
const nick = (s) => T.pass.nick(...s.name), up = (t) => t.toUpperCase().replace(/[^\p{L}\p{N}]+/gu, '<');
// The passport as a thing to look at: cover in the colour of the animal, picture, name and the line that machines read.
export function card(s, W = words()) { const line = `${up(W.title)}<<${up(nick(s))}`.padEnd(30, '<').slice(0, 30); return el('div', { class: 'card', style: `--c:${LOOK[s.face].bg}` }, el('span', { class: 'c-t' }, W.title), el('span', { class: 'c-face' }, pic('face', s.face)), el('strong', {}, nick(s)), el('span', { class: 'c-paw' }, icon(['human', 'fish'].includes(s.face) ? 'heart' : 'paw')), el('code', { 'aria-hidden': 'true' }, line)); }

// enter(animal, passport, from) is called when somebody has opened a passport; without a passport for a look around.
export function login({ enter }) {
  const d = $('#login'); let me, view, busy = false, bad = false; const wait = (t) => new Promise(r => setTimeout(r, calm.matches ? 0 : t));
  const go = (s, from) => { d.close(); enter(s.face, s, from); };
  const show = (v) => { view = v; bad = false; draw(); d.scrollTop = 0; };
  const head = (t, back) => el('div', { class: 'i-h' }, back && el('button', { class: 'round', 'aria-label': words().back, onclick: () => show(back) }, icon('back')), el('h2', { id: 'login-h' }, t), el('button', { class: 'round', 'aria-label': words().close, onclick: () => d.close() }, icon('close')));
  const link = (t, f) => el('button', { class: 'i-link', onclick: f }, t);

  const VIEWS = {
    // A new passport: everything on one screen, two taps are enough.
    fresh() { const W = words(), big = card(me), first = everybody().length ? 'who' : null;
      const face = (s) => el('button', { class: 'i-face', 'aria-pressed': s === me.face, 'aria-label': SP[s].n, style: `--c:${LOOK[s].bg}`, onclick: () => { if (busy) return; me.face = s; tone([[330 * 2 ** (ORDER.indexOf(s) / 6), 0, .12]]); draw(); d.querySelector('.i-face[aria-pressed=true]').focus({ preventScroll: true }); } }, pic('face', s));
      const other = async () => { if (busy) return; busy = true; const n = d.querySelector('.card strong'); for (let k = 0; k < (calm.matches ? 1 : 7); k++) { me.name = fresh(me.face, me).name; n.textContent = nick(me); await wait(45 + k * 9); } busy = false; tone([[660, 0, .1]]); draw(); d.querySelector('.i-name')?.focus({ preventScroll: true }); };
      const mineNow = async () => { if (busy) return; busy = true; big.append(el('span', { class: 'c-stamp' }, icon('check'))); tone([[392, 0, .12], [523, .1, .12], [784, .2, .3]]); navigator.vibrate?.(30); turnTo(me); await wait(780); busy = false; go(me); };
      return [head(W.inH, first), big, el('button', { class: 'pill soft i-name', onclick: other }, icon('again'), W.name), el('p', { class: 'i-p' }, W.pick), el('div', { class: 'i-faces', role: 'group', 'aria-label': W.pick }, ORDER.map(face)), el('button', { class: 'pill sun big', onclick: mineNow }, W.me), el('p', { class: 'i-safe' }, W.safe), el('div', { class: 'i-links' }, link(W.away, () => show('move')), link(W.skip, () => { d.close(); enter(me.face); }))]; },
    // Everybody who already has a passport on this device.
    who() { const W = words(), l = everybody(); return [head(W.who), el('ul', { class: 'i-who' }, l.map(s => el('li', {}, el('button', { style: `--c:${LOOK[s.face].bg}`, onclick: (e) => { const r = e.currentTarget; turnTo(s); go(s, r); } }, el('span', { class: 'c-face' }, pic('face', s.face)), el('span', {}, el('strong', {}, nick(s)), W.st(won(s.got).length)), icon('next'))))), l.length < MAX && el('button', { class: 'pill soft wide', onclick: () => { me = fresh(ORDER.find(f => !l.some(s => s.face === f)) || 'cat'); show('fresh'); } }, icon('pass'), W.fresh), el('div', { class: 'i-links' }, link(W.away, () => show('move')), link(W.skip, () => { d.close(); enter('cat'); }))]; },
    // The passport is on another device.
    move() { const W = words(), box = el('input', { id: 'i-code', type: 'url', inputmode: 'url', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'i-bad' }), say = el('p', { id: 'i-bad', class: 'i-bad', role: 'status' }, bad ? T.pass.bad : ''); const open = (e) => { e.preventDefault(); const o = unpack(codeIn(box.value.trim()) || ''); if (!o) { say.textContent = T.pass.bad; box.focus(); return; } const s = everybody().find(x => same(x, o)); turnTo(o); go(s || o); };
      return [head(W.moveH, everybody().length ? 'who' : 'fresh'), el('ol', { class: 'i-move' }, W.move.map(t => el('li', {}, t))), el('form', { onsubmit: open }, el('label', { for: 'i-code' }, W.paste), box, say, el('button', { class: 'pill sun', type: 'submit' }, W.open))]; },
  };
  const draw = () => d.replaceChildren(...VIEWS[view]().filter(Boolean));
  d.addEventListener('click', (e) => { if (e.target === d && !busy) d.close(); }); d.addEventListener('cancel', (e) => { if (busy) e.preventDefault(); });
  const open = (v, face) => { me = fresh(face || 'cat'); show(v || (everybody().length ? 'who' : 'fresh')); if (!d.open) d.showModal(); d.scrollTop = 0; };
  return open;
}
