// The app: chooses the animal, the section and the layer. Holds the "look" section and the guided tour.
import * as THREE from 'three';
import { Stage, ahead } from './stage.js';
import { LOOK } from './look.js';
import { ORDER, SP, LANGS, T, PINS, TOUR, LINKS, RECORDINGS, info, factsOf } from './data.js';
import { speakIn, remember, CODES } from './lang.js';
import { $, el, icon, pic, LayerBar, Pins, voice, audio, wide, calm } from './ui.js';
import { compareMode, soundMode, playMode, heart } from './modes.js';
import { begin, loaded, note } from './stats.js';
import { passport } from './pass.js';
import { login } from './login.js';
import { hub } from './hub.js';

const V3 = (a) => new THREE.Vector3(...a), wait = (t) => new Promise(r => setTimeout(r, t));
const NEAR = { cat: [-.60, .15], dog: [-.60, .13], horse: [-.58, .08], cow: [-.62, .12], human: [-.35, .05] }, FAR = { cat: [-.80, .15], dog: [-.78, .13], horse: [-.78, .09], cow: [-.85, .12], human: [-.35, .05] }, SIDE = { cat: [-1.22, .10], dog: [-1.22, .10], horse: [-1.25, .08], cow: [-1.28, .10], human: [-.22, .04] };
// How much of the body to show around a place on the skin, as a share of its length.
const SPAN = { eye: .27, ear: .36, nose: .30, whiskers: .27, head: .46, neck: .55, mane: .5, body: .9, tail: .62, foreleg: .6, hindleg: .6, forepaw: .32, hindpaw: .32, horns: .4, udder: .4 }, MAN = { eye: .10, ear: .13, nose: .11, hair: .20, brow: .10, head: .20, neck: .24, arm: .34, hand: .19, body: .46, belly: .30, shorts: .42, leg: .5, foot: .2 };
const MARK = { head: 'eye', body: 'back', whiskers: 'nose', mane: 'neck', brow: 'eye' }, MMARK = { head: 'nose', body: 'belly', brow: 'eye', shorts: 'belly' }, TURN = { nose: -.5, eye: -.75, whiskers: -.5, ear: -.7, tail: -2.15, hindpaw: -1.9, forepaw: -.9, body: -1.1, mane: -1.0, horns: -.6, udder: -1.7 };

const A = window.app = { m: null, sp: 'cat', pair: ['cat', 'human'], layer: 0, views: [], actors: [], token: 0, recent: [], read: true, heart };
// The welcome page (land.js) lies over the stage until somebody goes in. While it is open, nothing counts as looked at.
const land = A.land = window.LANDING || null, out = () => !!land?.on, seenBy = (kind, what) => { if (!out()) note(kind, what); };
A.el = { top: $('#top'), panel: $('#panel'), tools: $('#tools'), sheet: $('#sheet'), layers: $('#layers'), whos: $('#whos'), air: $('#air'), title: $('#title') };

// ----- loading screen, also used as a coloured wipe between animals -----
const cur = $('#curtain'), curText = $('#cur-text'), curBar = $('#cur-bar'), curAgain = $('#cur-again');
const progress = (p) => { curBar.firstElementChild.style.width = (p * 100).toFixed(0) + '%'; curBar.setAttribute('aria-valuenow', (p * 100).toFixed(0)); };
async function cover(list, from) { const miss = list.filter(s => !stage.actors[s]), sp = miss[0] || list[list.length - 1]; cur.style.setProperty('--c', LOOK[sp].bg); curText.textContent = T.ui.loading(miss.length ? miss : list); curAgain.hidden = true; curBar.hidden = false; progress(0); cur.classList.toggle('quick', !miss.length); if (cur.classList.contains('on')) return; const r = from?.getBoundingClientRect(); cur.style.setProperty('--x', (r ? r.left + r.width / 2 : innerWidth / 2) + 'px'); cur.style.setProperty('--y', (r ? r.top + r.height / 2 : innerHeight / 2) + 'px'); cur.classList.add('on', 'grow'); await wait(calm.matches ? 0 : 420); cur.classList.remove('grow'); }
const uncover = () => cur.classList.remove('on', 'grow');

let stage; const pins = A.pins = new Pins($('#pins'), $('#lines'));
A.show = async (list, from) => { const token = ++A.token; pins.set([]); const part = {}; const miss = list.filter(s => !stage.actors[s]); const covered = cover(list, from);
  try { await Promise.all([covered, ...list.map(s => stage.load(s, (p) => { part[s] = p; progress(miss.reduce((a, q) => a + (part[q] || 0), 0) / (miss.length || 1) * .92); }))]); }
  catch (e) { console.error(e); if (token !== A.token) return false; note('e', 'load'); await covered; cur.classList.remove('quick'); curText.textContent = T.ui.loadFail; curBar.hidden = true; curAgain.hidden = false; return new Promise(r => { curAgain.onclick = () => r(A.show(list, from)); }); }
  if (token !== A.token) return false; progress(1); A.actors = list.map(s => stage.actors[s]); A.views = stage.set(A.actors); for (const s of list) seenBy('a', s); stage.linked = list.length > 1; for (const a of A.actors) calmDown(a);
  A.recent = [...new Set([...list, ...A.recent])].slice(0, stage.mobile ? 2 : 5); stage.keep(A.recent); return true; };
const calmDown = (a) => { a.exG = a.ex = 0; a.heartGain = 1; a.lookAt = null; a.isoMuscle = false; a.isolate(null, true); a.paint(null); a.select(null); a.dirty = true; };
A.reveal = async () => { A.measure(); await wait(60); requestAnimationFrame(() => requestAnimationFrame(uncover)); };
// One animal alone on the stage.
A.single = async (sp, from) => { A.sp = sp; if (!(A.views.length === 1 && A.actors[0].sp === sp)) { if (!await A.show([sp], from)) return false; } else calmDown(A.actors[0]); A.views[0].reset(); const [az, el] = A.layer > 1.5 ? SIDE[sp] : start(sp); if (cur.classList.contains('on')) { A.views[0].az = az; A.views[0].el = el; A.views[0].dist = null; } else A.views[0].turn(az, el); theme(sp); return true; };
const theme = (sp) => { document.documentElement.style.setProperty('--bg', LOOK[sp].bg); $('meta[name=theme-color]').content = LOOK[sp].bg; $('#name').textContent = SP[sp].n; $('#latin').textContent = SP[sp].lat; address(sp); for (const b of $('#species').children) b.setAttribute('aria-current', b.dataset.sp === sp); };
const address = (sp) => { if (out() || window.HUB?.view) return; try { history.replaceState(null, '', `#${sp}-${T.code}`); } catch { /* the address is only a convenience */ } };

// ----- pointing the camera at something -----
A.focus = (v, { key, keys = [key], at, s, fill = .5, now }) => { const a = v.actor, hum = a.look.human, L = a.L; if (at) { const m = a.m.marks[at]; v.frame(new THREE.Box3().setFromCenterAndSize(V3(m), V3([1, 1, 1].map(() => s ?? (hum ? MAN : SPAN)[key] * L ?? .4 * L))), 1); return; } const has = a.m.parts.some(p => keys.includes(p.k) && p.s === a.near), b = a.boxOf(p => keys.includes(p.k) && (!has || !p.s || p.s === a.near)); if (!b.isEmpty()) v.frame(b, fill, L * (hum ? .62 : 1.0)); if (now) v.dist = null; };
const start = A.start = (sp) => (wide.matches ? FAR : NEAR)[sp];
A.pick = (a, keys) => a.select(keys ? (p) => keys.includes(p.k) : null);

// ----- the space that is free for the body -----
const inset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--st')) || 0;
A.measure = () => { const r = (e) => e.hidden || !e.offsetParent && e !== A.el.panel && e !== A.el.sheet ? null : e.getBoundingClientRect(), tops = [A.el.tools, A.el.layers, ...(wide.matches && A.m !== 'compare' ? [] : [A.el.sheet])].map(r).filter(x => x && x.height).map(x => x.top); A.box = { bottom: Math.min(stage.H, ...tops, wide.matches ? stage.H - 24 : $('#tabs').getBoundingClientRect().top), head: Math.max((A.near && !wide.matches ? r($('#species')) : r(A.el.title))?.bottom ?? 0, wide.matches && stage.H < 520 ? r($('#tabs'))?.bottom ?? 0 : 0), right: wide.matches && A.m !== 'compare' && r(A.el.sheet)?.height ? r(A.el.sheet).left : stage.W, inset }; };
A.area = (v) => { const R = v.rect, W = stage.W, H = stage.H, w = wide.matches, x0 = R.x * W, y0 = R.y * H, x1 = x0 + R.w * W, y1 = y0 + R.h * H, B = A.box, two = A.views.length > 1, pile = two && R.w === 1; return { x0, y0, x1, y1, cx: R.x > 0 ? x0 : x1, l: x0 + (w && !two ? 112 : 10), r: Math.min(x1, B.right) - (w && !two ? 24 : 10), t: !two ? B.head + 6 : y0 + (R.y > 0 ? 8 : (w ? 88 : 12 + B.inset) + (A.mode?.real ? 40 : 0)), b: Math.min(y1, B.bottom) - (two && !pile ? 66 : 8), wide: w }; };
const corners = (v) => { const b = v.box, o = { l: 1e9, r: -1e9, t: 1e9, b: -1e9 }; for (let i = 0; i < 8; i++) { const p = v.px(v.actor.world(V3([i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z]))); o.l = Math.min(o.l, p.x); o.r = Math.max(o.r, p.x); o.t = Math.min(o.t, p.y); o.b = Math.max(o.b, p.y); } return o; };
const place = (v) => { const a = A.area(v); a.body = corners(v); return a; };
const pads = () => { if (out()) return land.pads(A.views[0]); for (const v of A.views) { const a = A.area(v), n = pins.want ? pins.it.filter(i => i.ends.some(e => e.view === v)) : [], m = n[0]?.mode, side = m === 'sides' && !a.wide ? 64 : 0, up = pins.need.t ?? 60, down = pins.need.b ?? 60, mid = m === 'mid' ? Math.max(...n.map(i => i.w)) / 2 + (a.wide ? 60 : 8) : 0, first = v.rect.x === 0; v.pad = { l: a.l - a.x0 + side + (m === 'right' ? 150 : 0) + (first ? 0 : mid), r: a.x1 - a.r + side + (m === 'right' ? 96 : 0) + (first ? mid : 0), t: a.t - a.y0 + (m === 'bands' || m === 'top' ? up : 0), b: a.y1 - a.b + (m === 'bands' ? down : 0) }; } };

// ----- bottom sheet -----
A.sheet = (...kids) => { const s = A.el.sheet; s.textContent = ''; s.append(...kids.filter(Boolean)); s.hidden = !kids.filter(Boolean).length; s.scrollTop = 0; A.chrome(); };
A.chrome = () => { document.body.toggleAttribute('data-sheet', !A.el.sheet.hidden); const open = !A.el.sheet.hidden, look = A.m === 'look', w = wide.matches; A.el.tools.hidden = !look || tour.on || (open && !w); A.el.layers.hidden = look ? tour.on || (open && !w) : A.m === 'compare' ? !A.mode.layers : true; A.measure(); };
A.speak = (text, b) => { if (voice.u) { voice.stop(); b?.setAttribute('aria-pressed', false); return; } b?.setAttribute('aria-pressed', true); voice.say(text, () => b?.setAttribute('aria-pressed', false)); };

// ----- section 1: look -----
A.setLayer = (n, turn = true) => { A.layer = n; for (const a of A.actors) a.pG = n; if (A.m === 'look' && !tour.on) { A.close(); if (n < 1 && A.actors[0].exG) A.apart(false); if (turn && A.views[0].zG < 1.3) A.views[0].turn(...(n > 1.5 ? SIDE[A.sp] : start(A.sp))); names(); } };
A.close = () => { if (!A.part) return; A.part = null; A.pick(A.actors[0], null); A.views[0].frame(null, A.actors[0].exG ? .62 : 1); voice.stop(); A.sheet(); names(); };
const partFn = A.partFn = (a, key, mark, side) => { if (mark) return () => a.spot(a.m.marks[mark]); let i = a.piece(key, side), n = a.near; return () => { if (!side && a.near !== n) { n = a.near; i = a.piece(key); } return a.center(i); }; };
function names() { const v = A.views[0], a = v.actor, n = Math.round(A.layer), y = ['skin', 'muscles', 'organs', 'bones'][n]; pins.set(PINS[A.sp][n].map(q => { const [k, mk] = Array.isArray(q) ? q : [q, null]; return { view: v, mode: a.look.human ? 'sides' : 'bands', text: info(A.sp, { k, y: n === 1 ? 'muscles' : y }).n, at: partFn(a, k, mk), tap: () => A.openPart({ k, y: n === 1 ? 'muscles' : y }, true) }; })); pins.want = true; }
// ----- interesting facts -----
const seen = new Map(); // which fact of a part comes next
// The yellow box with a fact, and a button for the next one.
function factBox(p) { const list = factsOf(A.sp, p); A.fact = ''; if (!list.length) return null; const id = A.sp + p.k, text = el('p', { class: 'f-t' }), count = el('span', { class: 'f-n' }), show = (step) => { const i = ((seen.get(id) ?? -1) + step + list.length) % list.length; seen.set(id, i); if (A.sp === 'cow' && p.k === 'heart' && !i) A.pass.found('e:bone'); A.fact = text.textContent = list[i]; count.textContent = T.ui.factN(i + 1, list.length); if (voice.u) voice.stop(); };
  const box = el('div', { class: 'fact' }, el('div', { class: 'f-h' }, icon('bulb'), el('h3', {}, T.ui.fact), list.length > 1 && count), text, list.length > 1 && el('button', { class: 'pill', onclick: () => { show(1); if (!calm.matches) { box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); } } }, T.ui.more, icon('next'))); show(A.keepFact ? 0 : 1); return box; }
// Flies to a part of this body that has not been shown yet.
let shown = []; const YS = { skin: 0, scalp: 0, cloth: 0, horn: 0, muscles: 1, organs: 2, vessels: 2, bones: 3 };
A.surprise = () => { const a = A.actors[0], pool = new Map(), add = (k, y, n) => { const p = { k, y }; if (info(A.sp, p)?.k && factsOf(A.sp, p).length) pool.set(n + k, { p, n }); };
  PINS[A.sp].forEach((l, n) => l.forEach(q => add(Array.isArray(q) ? q[0] : q, ['skin', 'muscles', 'organs', 'bones'][n], n))); for (const p of a.m.parts) if (p.b && ['organs', 'bones'].includes(p.y) && !['discs', 'hyoid', 'arteries', 'veins'].includes(p.k)) add(p.k, p.y, YS[p.y]);
  let l = [...pool].filter(([id]) => !shown.includes(A.sp + id)); if (!l.length) { shown = []; l = [...pool]; } const other = l.filter(([, o]) => o.n !== Math.round(A.layer)); if (other.length && Math.random() < .7) l = other; const [id, { p, n }] = l[Math.floor(Math.random() * l.length)]; shown.push(A.sp + id); if (a.exG) A.apart(false); if (Math.round(A.layer) !== n) A.setLayer(n); A.openPart(p, true); };

A.openPart = (p, fromName) => { const i = info(A.sp, p); if (!i?.k) return; if (!A.keepFact) { note('p', `${A.sp}.${p.k}`); A.pass.found(`p:${A.sp}.${p.k}`); } const v = A.views[0], a = v.actor, hum = a.look.human, skin = p.y === 'skin'; if (a.exG && skin) return; A.part = p; voice.stop(); pins.want = false; v.zG = 1;
  if (skin) { a.select(null); const has = a.m.parts.some(q => q.k === p.k && q.b); if (has && ['horns', 'udder'].includes(p.k)) A.focus(v, { key: p.k, fill: .45 }); else A.focus(v, { key: p.k, at: (hum ? MMARK : MARK)[p.k] || (a.m.marks[p.k] ? p.k : 'neck') }); if (fromName && !hum && TURN[p.k]) v.turn(TURN[p.k], .12); } else { A.pick(a, [p.k]); if (!a.exG) A.focus(v, { key: p.k, fill: p.y === 'muscles' ? .55 : .5 }); }
  const U = T.ui, box = factBox(p), vs = A.sp === 'human' ? 'cat' : 'human', say = el('button', { class: 'pill soft', 'data-voice': true, hidden: !voice.ok, onclick: () => A.speak(`${i.n}. ${i.k} ${A.fact ? U.fact + ': ' + A.fact : ''}`, say) }, icon('sound'), U.listen);
  A.sheet(el('div', { class: 's-h' }, el('h2', {}, i.n), el('p', { class: 'lat', lang: 'la' }, i.lat || ''), el('button', { class: 'x', 'aria-label': U.close, onclick: A.close }, icon('close'))), el('p', { class: 'k' }, i.k), box, i.a && el('p', { class: 'a' }, el('b', {}, U.adults), i.a), el('div', { class: 'btns' }, say, el('button', { class: 'pill sun', onclick: A.surprise }, icon('bulb'), U.surprise), i.t && el('button', { class: 'pill dark', onclick: () => A.go('compare', { topic: i.t, pair: [A.sp, vs] }) }, icon('compare'), U.vs[vs]))); };
let apartB; A.apart = (on) => { const a = A.actors[0], v = A.views[0]; if (on && A.layer < 1) { A.setLayer(3); } a.exG = on ? 1 : 0; A.close(); pins.want = !on; v.frame(null, on ? .62 : 1); apartB?.setAttribute('aria-pressed', !!on); if (apartB) apartB.lastChild.textContent = on ? T.ui.together : T.ui.apart; };
const tools = () => { const a = A.actors[0], U = T.ui; apartB = el('button', { class: 'pill', 'aria-pressed': !!a.exG, onclick: () => A.apart(!a.exG) }, icon('apart'), a.exG ? U.together : U.apart); A.el.tools.replaceChildren(el('button', { class: 'pill dark', onclick: () => tour.start() }, icon('go'), U.tour), el('button', { class: 'pill sun wonder', 'aria-label': U.surprise, onclick: A.surprise }, icon('bulb'), el('span', {}, U.surprise)), apartB); };
const look = { async enter(o = {}) { if (!await A.single(o.sp || A.sp, o.from)) return; const a = A.actors[0]; if (cur.classList.contains('on')) a.p = A.layer; a.pG = A.layer; tools(); A.sheet(); names(); await A.reveal(); },
  leave() { if (tour.on) tour.stop(true); A.part = null; A.el.tools.textContent = ''; },
  relabel() { tools(); if (tour.on) return tour.go(tour.i); if (!A.part) { A.sheet(); names(); pins.want = !A.actors[0].exG; return; } A.keepFact = true; A.openPart(A.part); A.keepFact = false; },
  tap(h) { if (tour.on || A.pass.tap(h)) return; if (!h || h.i < 0) { A.close(); return; } A.openPart(h.part.k === 'body' && A.sp === 'human' && A.layer < .5 ? { k: 'body', y: 'skin' } : h.part); } };

// ----- guided tour -----
const tour = A.tour = { on: false, i: 0,
  start() { note('x'); A.close(); if (A.actors[0].exG) A.apart(false); this.on = true; this.go(0); },
  stop(quiet) { this.on = false; voice.stop(); const v = A.views[0]; if (!v) return; A.pick(v.actor, null); A.sheet(); if (!quiet) { A.setLayer(0); v.reset(); v.turn(...start(A.sp)); names(); } },
  go(i) { const all = TOUR[A.sp], s = all[i], text = T.tour[A.sp][i], U = T.ui; if (!s) { A.pass.found('t:' + A.sp); return this.stop(); } this.i = i; const v = A.views[0], a = v.actor, keys = s.keys || (s.key ? [s.key] : null); A.layer = s.p; a.pG = s.p; v.zG = 1; v.turn(s.az, s.el ?? .10); const onSkin = s.p === 0;
    if (s.at) A.focus(v, { key: s.key, at: s.at, s: s.s * 1.25 }); else if (keys) { A.focus(v, { keys, fill: keys.length > 1 ? .7 : .46 }); } else v.frame(null); a.select(keys && !onSkin ? (p) => keys.includes(p.k) : null);
    pins.set(s.key ? [{ view: v, mode: a.look.human ? 'sides' : 'bands', text: info(A.sp, { k: s.key, y: s.p === 1 ? 'muscles' : onSkin ? 'skin' : 'bones' }).n, at: partFn(a, s.key, s.at) }] : []); pins.want = !!s.key;
    const b = el('button', { class: 'round', 'aria-pressed': A.read, 'aria-label': U.read, 'data-voice': true, hidden: !voice.ok, onclick: () => { A.read = !A.read; b.setAttribute('aria-pressed', A.read); b.replaceChildren(icon(A.read ? 'sound' : 'mute')); if (A.read) voice.say(text); else voice.stop(); } }, icon(A.read ? 'sound' : 'mute')), last = i === all.length - 1;
    A.sheet(el('div', { class: 'q-h' }, el('div', { class: 'dots', role: 'img', 'aria-label': U.step(i + 1, all.length) }, all.map((_, k) => el('i', { class: k <= i ? 'on' : '' }))), el('button', { class: 'round', style: 'background:var(--soft)', 'aria-label': U.endTour, onclick: () => this.stop() }, icon('close'))), el('p', { class: 't-text' }, text), el('div', { class: 't-row' }, el('button', { class: 'round', 'aria-label': U.back, disabled: !i, style: i ? '' : 'visibility:hidden', onclick: () => this.go(i - 1) }, icon('back')), b, el('button', { class: 'pill dark', style: 'flex:1', onclick: () => this.go(i + 1) }, last ? U.done : U.next, !last && icon('next')))); if (A.read) voice.say(text); else voice.stop(); } };

// ----- sections -----
const MODES = { look, compare: compareMode(A), sounds: soundMode(A), play: playMode(A) };
A.go = async (m, o = {}) => { const old = A.mode; old?.leave?.(); voice.stop(); pins.set([]); pins.want = false; A.m = m; A.mode = MODES[m]; seenBy('m', m); if (m !== 'look') A.pass.light(); document.body.dataset.mode = m; A.el.whos.textContent = ''; for (const b of $('#tabs').children) b.setAttribute('aria-current', b.dataset.m === m); A.sheet(); await A.mode.enter(o); };
// Goes back into the section that is open, with fresh models. Used after the 3D had to be started again.
A.enter = async (sp, from, push) => { if (push) history.pushState(null, '', `#${sp}-${T.code}`); A.layer = 0; const here = A.actors[0]?.sp === sp; if (here) note('a', sp); await A.go('look', { sp, from }); };
A.again = () => A.go(A.m, A.m === 'compare' ? { pair: A.pair } : { sp: A.sp });

A.about = () => about(); A.languages = (b) => languages(b);
function about() { const d = $('#info'), U = T.ui; if (d.lang !== T.code) { d.lang = T.code; const link = ([t, u]) => el('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, t[0] === '=' ? t.slice(1) : T.links[t]), list = { ...LINKS, sounds: RECORDINGS.map(([id, who, lic, u]) => [`=${id === 'heart' ? U.heart : T.sounds[id]}: ${who}, ${lic}`, u]) }; d.replaceChildren(el('div', { class: 's-h' }, el('h2', { id: 'info-h' }, U.aboutH), el('button', { class: 'x', 'aria-label': U.close, onclick: () => d.close() }, icon('close'))), el('p', {}, U.aboutP), el('h3', {}, U.simpleH), el('ul', {}, T.honest.map(t => el('li', {}, t))), el('h3', {}, U.statsH), el('p', {}, U.statsP), el('h3', {}, U.termsH), el('p', {}, U.termsP), ...Object.entries(T.credits).flatMap(([k, [h, t]]) => [el('h3', {}, h), el('p', {}, t), el('p', {}, (list[k] || []).map(link))])); d.scrollTop = 0; } d.showModal(); }

// ----- languages -----
let menu; const shut = () => { menu?.remove(); menu = null; for (const b of document.querySelectorAll('.lang')) b.setAttribute('aria-expanded', false); };
function languages(b) { if (menu) return shut(); const r = b.getBoundingClientRect(); menu = el('div', { class: 'langs', role: 'group', 'aria-label': T.ui.language, style: `top:${Math.round(r.bottom + 8)}px;right:${Math.round(innerWidth - r.right)}px` }, CODES.map(c => el('button', { lang: c, 'aria-current': c === T.code, onclick: () => { shut(); b.focus(); A.tongue(c); } }, LANGS[c]))); document.body.append(menu); b.setAttribute('aria-expanded', true); menu.querySelector('[aria-current=true]').focus({ preventScroll: true }); }
// Everything on the screen changes its language, the models stay as they are.
A.tongue = async (code) => { if (code === T.code) return; try { await speakIn(code); } catch (e) { console.error(e); return; } remember(code); voice.tongue(code); if (!out()) A.pass.found('l:' + code); labels(); address(A.sp); land?.relabel(); window.HUB?.relabel(); if (!cur.classList.contains('on')) A.mode?.relabel?.(); A.chrome(); };
function labels() { const U = T.ui, name = (q, t) => $(q).setAttribute('aria-label', t); document.title = $('.cur-brand').textContent = U.brand; name('#stage', U.stage); name('#species', U.who); name('#layers', U.layer); name('#tabs', U.sections); name('#cur-bar', U.progress); curAgain.textContent = U.again; name('#home', U.whole); $('#name').textContent = SP[A.sp].n; $('#latin').textContent = SP[A.sp].lat; for (const b of document.querySelectorAll('.about')) b.setAttribute('aria-label', U.about); for (const b of document.querySelectorAll('.hubB')) b.setAttribute('aria-label', window.LAND[T.code].hub.back); for (const b of $('#species').children) b.lastChild.textContent = SP[b.dataset.sp].n; for (const b of $('#tabs').children) if (b.dataset.m) b.lastChild.textContent = U.tabs[b.dataset.m]; for (const b of document.querySelectorAll('.lang')) { b.textContent = T.code === 'uk' ? 'UA' : T.code.toUpperCase(); b.setAttribute('aria-label', `${U.language}: ${LANGS[T.code]}`); } A.bar.names(T.layers); A.pass.relabel(); }

// ----- start -----
function fail(t, press) { cur.classList.remove('quick', 'grow'); cur.classList.add('on'); curText.textContent = t; curBar.hidden = true; curAgain.hidden = !press; curAgain.onclick = press || null; }
// Draws one picture: called sixty times a second.
// Once a visit, after the first turn: there is more that fingers can do.
let tipped = false; const tip = () => { if (tipped || A.m !== 'look' || out()) return; tipped = true; setTimeout(() => { if (out() || window.HUB?.view || A.m !== 'look' || $('#hint') || document.querySelector('dialog[open]')) return; const h = el('p', { id: 'hint', role: 'status' }, matchMedia('(pointer:coarse)').matches ? T.ui.tipTouch : T.ui.tipMouse); h.addEventListener('animationend', () => h.remove()); document.body.append(h); setTimeout(() => h.remove(), 5200); }, 1400); };
const home = el('button', { id: 'home', class: 'round', hidden: true, onclick: () => { for (const v of A.views) v.home(); } }, icon('home')); document.body.insertBefore(home, $('#panel'));
let n = 0; function frame(dt) { if (n++ % 12 === 0) A.measure(); if (!A.views.length) return; pads(); A.bar.set(A.actors[0].p); if (out()) land.frame(dt); else A.mode?.frame?.(dt); A.pass.frame(dt); const v = A.views[0]; { const h = out() || A.m !== 'look' || tour.on || !v.away; if (home.hidden !== h) home.hidden = h; } const close = A.views.length === 1 && (v.box !== v.actor.box || v.zG > 1.25); if (close !== A.near) { A.near = close; document.body.toggleAttribute('data-near', close); A.measure(); }
  const still = A.actors.every(a => a.p === a.pG && Math.abs(a.ex - a.exG) < .05) && !(stage.drag && Math.abs(v.vaz) + Math.abs(v.vel) > .1) && A.views.every(q => Math.abs(q.vaz) < .14 && (q.azG == null || Math.abs(q.azG - q.az) < .12)); if (still) for (const q of A.views) { const a = q.actor; if (a.selected !== a.cleared && a.p > 1.6 && a.p < 2.4) { a.cleared = a.selected; if (a.selected) stage.clear(q); } }
  pins.show(!!pins.want && still && !out() && !cur.classList.contains('on')); pins.tick(dt, place); }
function keys(e) { const s = { ArrowLeft: [.25, 0], ArrowRight: [-.25, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[e.key]; stage.idle = 0; if (s && e.shiftKey) { for (const v of A.views) v.shift(s[0] * 160, s[1] * 260); e.preventDefault(); } else if (s) { for (const v of A.views) v.turn((v.azG ?? v.az) + s[0], (v.elG ?? v.el) + s[1]); e.preventDefault(); } else if (e.key === '+' || e.key === '=' || e.key === '-') for (const v of A.views) v.zG = Math.min(7, Math.max(.7, v.zG * (e.key === '-' ? .8 : 1.25))); }
// Phones sometimes take the graphics memory away. Then the picture comes back by itself: first the easy way, then with a new canvas.
let losses = [], waiting = 0, rebuilding = false;
function open3d(canvas, low) { stage = A.stage = new Stage(canvas, { calm: calm.matches, low }); stage.on.tap = (h) => A.mode?.tap?.(h); stage.on.frame = frame; stage.on.move = tip; stage.on.pan = () => { tipped = true; $('#hint')?.remove(); }; canvas.addEventListener('keydown', keys);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (canvas === stage.canvas && !document.hidden) lost(); });
  canvas.addEventListener('webglcontextrestored', () => { if (canvas !== stage.canvas || rebuilding) return; clearTimeout(waiting); waiting = 0; try { stage.restore(); if (A.views.length) uncover(); } catch (e) { console.warn(e); rebuild(); } }); }
function lost() { if (waiting || rebuilding) return; note('e', 'lost'); losses = [...losses.filter(t => performance.now() - t < 60000), performance.now()]; if (losses.length > 4) return fail(T.ui.lostFail, () => location.reload()); fail(T.ui.lost); waiting = setTimeout(rebuild, 1800); }
async function rebuild() { clearTimeout(waiting); waiting = 0; if (rebuilding) return; rebuilding = true; try { const old = stage, c = old.canvas.cloneNode(false); old.stop(); try { old.renderer.dispose(); } catch { /* it is gone anyway */ } old.canvas.replaceWith(c); A.views = []; A.actors = []; A.recent = []; open3d(c, true); stage.start(); rebuilding = false; await A.again(); } catch (e) { console.error(e); rebuilding = false; fail(T.ui.lostFail, () => location.reload()); } }
A.rebuild = rebuild;

(async () => {
  const [, h, l] = location.hash.match(/^#([a-z]+)(?:-([a-z]{2}))?$/) || [], first = ORDER.includes(h) ? h : land?.first || 'cat', code = [l, document.documentElement.lang].find(c => CODES.includes(c)) || 'en'; A.sp = first; cur.style.setProperty('--c', LOOK[first].bg);
  try { await speakIn(code); } catch (e) { console.error(e); return fail(window.LATER, () => location.reload()); }
  begin(code); voice.code = code; const langB = (cls) => el('button', { class: cls + ' lang', 'aria-expanded': 'false', onclick: (e) => languages(e.currentTarget) }), infoB = (cls) => el('button', { class: cls + ' about', onclick: about }, icon('info'));
  $('#species').append(...ORDER.map(s => el('button', { class: 'sp', 'data-sp': s, style: `--c:${LOOK[s].bg}`, onclick: (e) => { if (s === A.sp && A.actors[0]?.sp === s) { if (A.m === 'look' && !tour.on) { A.close(); A.views[0].reset(); A.views[0].turn(...start(s)); } return; } A.sp = s; A.go(A.m === 'compare' ? 'look' : A.m, { sp: s, from: e.currentTarget }); } }, pic('face', s), el('span', {}, SP[s].n))));
  const hubB = (cls) => el('button', { class: cls + ' hubB', onclick: () => window.HUB.open() }, icon('trio')); $('#extra').append(langB('round'), infoB('round')); $('#top').append(hubB('round'));
  $('#tabs').append(...['look', 'compare', 'sounds', 'play'].map(m => el('button', { class: 'tab', 'data-m': m, onclick: () => { if (A.m !== m || m === 'play') A.go(m); } }, el('span', { class: 'w' }, icon(m === 'sounds' ? 'sound' : m)), el('span', {}, ''))), (A.pass = passport(A)).tab, hubB('tab only-wide'), langB('tab only-wide'), infoB('tab only-wide'));
  A.login = land ? land.login : login({ enter: (sp, who) => { A.pass.reload(who); if (window.HUB.view) window.HUB.open({ sp, who }); else A.go('look', { sp }); } }); if (!window.HUB) hub({ go: () => {}, inside: () => true, login: () => A.login(), relabel: () => {} }); A.bar = new LayerBar(A.el.layers, T.layers, { pick: (n) => A.setLayer(n), scan: (v) => { if (A.part) A.close(); pins.want = false; A.layer = v; for (const a of A.actors) a.p = a.pG = v; } }); labels();
  try { open3d($('#stage')); } catch (e) { console.error(e); note('e', 'no3d'); return fail(T.ui.no3d); }
  voice.init(() => { for (const b of document.querySelectorAll('#sheet [data-voice]')) b.hidden = !voice.ok; if (A.m === 'sounds' && A.sp === 'human' && A.ready) A.mode.relabel(); });
  addEventListener('pointerdown', (e) => { if (menu && !menu.contains(e.target) && !e.target.closest?.('.lang')) shut(); }, true); $('#info').addEventListener('click', (e) => { if (e.target === $('#info')) $('#info').close(); });
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (menu) return shut(); if (A.m === 'look' && !$('#info').open && !$('#pass').open && !$('#login').open) tour.on ? tour.stop() : A.close(); });
  wide.addEventListener?.('change', () => { shut(); A.chrome(); A.mode?.resize?.(); }); calm.addEventListener?.('change', () => { stage.calm = calm.matches; });
  document.fonts?.addEventListener?.('loadingdone', () => { pins.measure(); A.mode?.fonts?.(); A.measure(); });
  const back = () => { if (document.hidden) return voice.stop(); if (stage.renderer.getContext().isContextLost()) lost(); }; document.addEventListener('visibilitychange', back); addEventListener('pageshow', back);
  A.box = { bottom: innerHeight - 200, head: 120, right: innerWidth }; stage.start(); await A.go('look', { sp: first }); A.ready = true; loaded(); if (!land) { A.pass.found('l:' + T.code); A.pass.arrive(); } land?.live();
  // On a computer the other animals are fetched while nobody waits for them.
  if (!stage.mobile && !navigator.connection?.saveData) { await land?.gone; await wait(2500); for (const s of ORDER) if (!stage.actors[s]) try { await ahead(s); } catch { break; } }
})();
