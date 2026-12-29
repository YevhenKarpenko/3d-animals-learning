// The welcome page. The first words and the first picture stand in index.html; this file adds the rest and starts the 3D behind it.
// The cat is the same live model as inside: scrolling takes off its layers, and going in needs no new page.
import { $, audio, calm, el, icon, pic, tone } from './ui.js';
import { LANGS, ORDER, SP, T, info } from './data.js';
import { LOOK } from './look.js';
import { CODES, remember, speakIn } from './lang.js';
import { begin } from './stats.js';
import { mine } from './book.js';
import { card, everybody, login, words } from './login.js';

const L = $('#land'), rest = $('#l-rest'), fx = $('#l-fx'), body = document.body, under = ['#stage', '#top', '#panel', '#tabs', '#pins', '#whos'].map(q => $(q)), wait = (t) => new Promise(r => setTimeout(r, t));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// How the cat stands in the first screen and in the three steps: turned, tilted. The pictures from tools/cuts.mjs stand the same way.
const POSE = [[-.60, .15], [-.86, .13], [-1.22, .10], [-1.22, .10]], LAST = [-.60, .15];
let A = null, boot = null, H = 1, boxes = [], endTop = 1e9, p = 0, off = 0, tail = false, live = false, t0 = 0, leave; const gone = new Promise(r => { leave = r; });
const land = window.LANDING = { on: true, gone, first: 'cat' };

// ----- the live cat -----
const start = () => boot ??= import('./app.js').then(() => { A = window.app; }).catch((e) => { console.error(e); boot = null; });
// Where the picture of a screen lies: as large as fits into the free space, in the shape of the pictures.
function measure() { H = L.clientHeight; L.style.setProperty('--h', H + 'px'); boxes = [...L.querySelectorAll('.l-full')].map(s => { const g = s.querySelector('.l-gap'), a = s.getBoundingClientRect(), b = g.getBoundingClientRect(), c = getComputedStyle(g), w = Math.min(b.width, b.height * 1.25) * c.getPropertyValue('--k'), h = w / 1.25; return { x: b.left + b.width / 2 - w * (.5 - c.getPropertyValue('--dx')), y: b.top - a.top + b.height / 2 - h / 2, w, h }; }); endTop = L.querySelector('.l-end')?.offsetTop ?? 1e9; }
function where() { const y = L.scrollTop, q = clamp((y - endTop + H) / H); if (q > 0) return { end: true, q, p: 3 * (1 - smooth(.35, .95, q)), pose: LAST, box: boxes[4], t: 9 }; const t = Math.min(3, y / H), k = Math.min(2, Math.floor(t)), e = smooth(.2, .8, t - k), a = boxes[k], b = boxes[k + 1] || a, m = (n) => mix(a[n], b[n], e); return { t, p: k + e, pose: [0, 1].map(i => mix(POSE[k][i], POSE[k + 1][i], e)), box: { x: m('x'), y: m('y'), w: m('w'), h: m('h') } }; }
let now = null;
land.frame = (dt) => { const v = A.views[0], a = v?.actor; if (!a || a.sp !== 'cat' || !boxes.length) return; now = where(); const jump = !!now.end !== tail; tail = !!now.end; const time = A.stage.time - t0, az = now.pose[0] + off + (calm.matches ? 0 : Math.sin(time * .5) * .07), k = jump ? 1 : 1 - Math.exp(-dt * 8); p = jump ? now.p : mix(p, now.p, 1 - Math.exp(-dt * 10)); if (Math.abs(p - now.p) < .003) p = now.p; a.p = a.pG = p; v.spin = false; v.azG = null; v.vaz = v.vel = 0; v.zG = 1; v.az = mix(v.az, az, k); v.el = mix(v.el, now.pose[1], k); if (jump) v.dist = null;
  if (A.heart.a) { if (Math.abs(now.t - 2) > .55) quiet(); else A.heart.frame(); } };
land.pads = (v) => { const b = now?.box || boxes[0]; if (b) v.pad = { l: b.x, r: A.stage.W - b.x - b.w, t: b.y, b: A.stage.H - b.y - b.h }; };
// Called by app.js when the model stands on the stage.
land.live = async () => { A = window.app; if (!land.on) return; measure(); const v = A.views[0]; if (!v || v.actor.sp !== 'cat') return; now = where(); p = now.p; tail = !!now.end; t0 = A.stage.time; land.pads(v); [v.az, v.el] = now.pose; v.dist = null; scrolled(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); live = true; body.setAttribute('data-live', ''); scrolled(); };
function scrolled() { const y = L.scrollTop; if (A?.stage && land.on) A.stage.rest = live && y > H * 4 + 2 && y < endTop - H - 2; if (live) for (const [i, s] of [...L.querySelectorAll('.l-hero,.l-step')].entries()) for (const e of s.querySelectorAll('.l-text,.l-cta')) e.style.opacity = clamp(1.9 - Math.abs(y / H - i) * 3.4).toFixed(2); off *= .97; hush(); }

// ----- touching the cat -----
let hold = null, purr = null, bubble = null, glow = 0;
const quiet = () => { if (!A?.heart.a) return; A.heart.stop(); A.actors[0]?.select(null); const b = $('.l-hear'); if (b) { b.setAttribute('aria-pressed', false); b.lastChild.textContent = words().hear; } }, hush = () => { bubble?.remove(); bubble = null; };
function hearts(x, y) { if (calm.matches) return; for (let k = 0; k < 9; k++) { const i = el('i', { class: 'up', style: `left:${x}px;top:${y}px;--dx:${Math.round(Math.random() * 150 - 75)}px;--r:${Math.round(Math.random() * 60 - 30)}deg;color:${['#ff6a55', '#fff', '#ff62a5'][k % 3]};animation-delay:${(k * .06).toFixed(2)}s` }, icon('heart')); i.addEventListener('animationend', () => i.remove()); fx.append(i); } }
function touch(x, y) { const h = A.stage.pick(x, y); hush(); if (!h || h.i < 0) return; const a = A.actors[0]; if (a.p < .5) { hearts(x, y); if (purr) { purr.stop(); purr = null; } audio.play('purr', { end: () => { purr = null; } }).then(s => { purr = s; }).catch(() => {}); return; } const n = info('cat', h.part)?.n; if (!n) return; quiet(); a.select(q => q.k === h.part.k); clearTimeout(glow); glow = setTimeout(() => { if (land.on && !A.heart.a) a.select(null); hush(); }, 2200); tone([[520, 0, .1], [780, .07, .12]]); bubble = el('span', { class: 'l-name', style: `left:${clamp(x, 80, innerWidth - 80)}px;top:${Math.max(90, y - 26)}px` }, n); fx.append(bubble); }
L.addEventListener('pointerdown', (e) => { if (!live || !e.target.closest('.l-full') || e.target.closest('button')) return; hold = { x: e.clientX, y: e.clientY, x0: e.clientX, far: 0, t: performance.now(), id: e.pointerId }; });
L.addEventListener('pointermove', (e) => { if (!live) return; if (e.pointerType === 'mouse' && !hold && !calm.matches && A.actors[0]) A.actors[0].lookAt = clamp((e.clientX - (now?.box.x + now?.box.w / 2)) / innerWidth, -.5, .5) * .5; if (!hold || e.pointerId !== hold.id) return; const dx = e.clientX - hold.x; hold.x = e.clientX; hold.far += Math.abs(dx); off -= dx * 4.2 / Math.min(innerWidth, 700); });
addEventListener('pointerup', (e) => { const h = hold; hold = null; if (h && land.on && h.far < 7 && Math.abs(e.clientY - h.y) < 7 && performance.now() - h.t < 450) touch(e.clientX, e.clientY); }); addEventListener('pointercancel', () => { hold = null; });

// ----- going in -----
async function enter(sp, who, from, push = true) {
  // Somebody else takes over while the site is already open.
  if (!land.on) { A.pass.reload(who); A.go('look', { sp }); return; } land.on = false; land.first = sp; quiet(); hush(); fx.replaceChildren(); purr?.stop(); purr = null; closeLangs(); body.removeAttribute('data-land'); body.removeAttribute('data-live'); for (const e of under) e.inert = false; L.classList.add('bye'); setTimeout(() => { L.hidden = true; L.classList.remove('bye'); }, calm.matches ? 0 : 620); leave();
  if (A?.stage) A.stage.rest = false; start(); for (let n = 0; !(window.app?.stage && window.app.pass) && n < 1200; n++) await wait(50); A = window.app; if (!A?.stage) return; const v = A.views[0]; if (v) v.spin = true; if (A.actors[0]) A.actors[0].lookAt = null; A.pass.reload(who); await A.enter(sp, from, push);
}
land.login = login({ enter });
const first = (from) => { const m = mine(); if (m) enter(m.face, m, from); else land.login(); };
// The back button of the browser leads out again, the forward button in.
addEventListener('popstate', async () => { const sp = location.hash.match(/^#(cat|dog|horse|cow|human)\b/)?.[1]; if (land.on && sp) return enter(sp, mine(), null, false); if (land.on || location.hash.length > 1) return; for (const d of document.querySelectorAll('dialog[open]')) d.close(); land.on = true; live = false; L.hidden = false; body.setAttribute('data-land', ''); for (const e of under) e.inert = true; land.relabel(); L.scrollTop = 0; off = 0; if (!A?.stage) return; A.pass.light(); A.layer = 0; if (await A.go('look', { sp: 'cat' }) !== false) land.live(); });

// ----- the page -----
const btn = (cls, t, f, ...x) => el('button', { class: 'pill ' + cls, onclick: (e) => f(e.currentTarget) }, ...x, t);
const step = ([h, t], i) => el('section', { class: 'l-full l-step' }, el('div', { class: 'l-gap' }, el('img', { class: 'cut', alt: '', loading: 'lazy', width: 840, height: 672, src: `img/cut-cat-${i + 1}.webp` })), el('div', { class: 'l-text' }, el('h2', {}, h), el('p', {}, t), i === 1 && el('button', { class: 'pill l-hear', 'aria-pressed': 'false', onclick: (e) => { if (A.heart.a) return quiet(); const a = A.actors[0], b = e.currentTarget; purr?.stop(); a.select(q => q.k === 'heart'); A.heart.start(A, a); b.setAttribute('aria-pressed', true); b.lastChild.textContent = words().stop; } }, icon('heart'), words().hear)));

// Bodies with a round X-ray glass that follows the finger; left alone it wanders by itself.
let rays = [], look = 0; const seen = new Set();
function ray(s, W, i) { const hum = s === 'human', size = hum ? [700, 860] : [840, 672], img = (n) => el('img', { alt: '', loading: 'lazy', draggable: 'false', width: size[0], height: size[1], src: `img/cut-${s}-${n}.webp` }), inner = img(3), lens = el('div', { class: 'lens' }, inner), box = el('div', { class: 'r-pic' + (hum ? ' hum' : '') }, img(0), lens), r = { box, lens, inner, x: null, i, held: 0, hum };
  const at = (e) => { const b = box.getBoundingClientRect(); r.gx = e.clientX - b.left; r.gy = e.clientY - b.top - (e.pointerType === 'touch' ? 34 : 0); r.held = performance.now() + (e.type === 'pointerup' ? 1600 : 6e5); }; box.addEventListener('pointerdown', at); box.addEventListener('pointermove', at); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) box.addEventListener(n, () => { r.held = performance.now() + 1600; }); rays.push(r);
  return el('article', { class: 'ray', style: `--c:${LOOK[s].bg}` }, box, el('div', { class: 'r-txt' }, el('h3', {}, SP[s].n), el('p', {}, W.rays[s][0]), btn('dark', W.rays[s][1], (b) => into(s, b)))); }
function glass(t) { look = seen.size ? requestAnimationFrame(glass) : 0; for (const r of rays) { if (!seen.has(r.box)) continue; const w = r.w ||= r.box.clientWidth, h = r.h ||= r.box.clientHeight, d = r.d ||= r.lens.offsetWidth, s = calm.matches ? 0 : t / 1000 + r.i * 1.7, held = t < r.held, gx = held ? r.gx : w * (.5 + Math.sin(s * .62) * (r.hum ? .10 : .30)), gy = held ? r.gy : h * (r.hum ? .48 + Math.cos(s * .43) * .25 : .45 + Math.cos(s * .85) * .07), k = r.x == null ? 1 : held ? .35 : .06; r.x = mix(r.x ?? gx, gx, k); r.y = mix(r.y ?? gy, gy, k); const x = r.x - d / 2, y = r.y - d / 2; r.lens.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; r.inner.style.transform = `translate(${(-x).toFixed(1)}px,${(-y).toFixed(1)}px)`; } }
const eye = new IntersectionObserver((l) => { for (const e of l) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); } if (seen.size && !look) look = requestAnimationFrame(glass); }, { root: L });
// Straight to an animal: with the open passport, or by way of the passport window.
const into = (s, from) => { const m = mine(); if (m) enter(s, m, from); else land.login('fresh', s); };

let last = '';
function quiz(W) { const box = el('div', { class: 'q-box' }), ask = () => { const all = [...ORDER].sort(() => Math.random() - .5), good = all.find(s => s !== last); last = good; const three = [good, ...all.filter(s => s !== good).slice(0, 2)].sort(() => Math.random() - .5), say = el('p', { class: 'q-say', role: 'status' });
    const row = el('div', { class: 'q-row' }, three.map(s => { const b = el('button', { onclick: () => { if (box.dataset.done) return; if (s !== good) { b.classList.add('no'); b.disabled = true; say.textContent = W.no; tone([[220, 0, .16]]); return; } box.dataset.done = 1; b.classList.add('ok'); say.replaceChildren(W.yes(SP[s].n), ' ', el('button', { class: 'pill dark', onclick: ask }, W.again, icon('next'))); tone([[523, 0, .12], [659, .1, .12], [784, .2, .25]]); const r = b.getBoundingClientRect(); hearts(r.left + r.width / 2, r.top); } }, pic('face', s), el('span', {}, SP[s].n)); return b; })); delete box.dataset.done; box.replaceChildren(pic('skull', good, { alt: W.skull, class: 'q-pic' }), row, say); }; ask(); return box; }

function build() { const W = words(), P = [['dog', 5, 2], ['cow', 2, 4], ['cat', 0, 0]]; rays = []; seen.clear(); eye.disconnect();
  rest.replaceChildren(...W.steps.map(step),
    el('section', { class: 'l-band l-rays' }, el('div', { class: 'l-head' }, el('h2', {}, W.rayH), el('p', {}, W.rayP)), el('div', { class: 'rays' }, ['dog', 'horse', 'cow', 'human'].map((s, i) => ray(s, W, i)))),
    el('section', { class: 'l-band l-quiz' }, el('h2', {}, W.quizH), quiz(W)),
    el('section', { class: 'l-band l-pass' }, el('div', { class: 'fan', 'aria-hidden': 'true' }, P.map(([face, a, b]) => card({ face, name: [a, b] }))), el('div', { class: 'l-say' }, el('h2', {}, W.passH), el('p', {}, W.passP), btn('sun big', mine() ? W.start : W.passGo, () => first()))),
    el('section', { class: 'l-band l-ad' }, el('h2', {}, W.adH), el('ul', {}, W.ad.map(t => el('li', {}, icon('check'), el('span', {}, t)))), btn('soft', W.about, async (b) => { b.disabled = true; start(); for (let n = 0; !window.app?.about && n < 400; n++) await wait(50); b.disabled = false; window.app?.about?.(); }, icon('info'))),
    el('section', { class: 'l-full l-end' }, el('h2', {}, W.endH), el('div', { class: 'l-gap' }, el('img', { class: 'cut', alt: '', loading: 'lazy', width: 1000, height: 800, src: 'img/cut-cat-0.webp' })), el('div', { class: 'l-five' }, ORDER.map(s => el('button', { style: `--c:${LOOK[s].bg}`, onclick: (e) => into(s, e.currentTarget) }, pic('face', s), el('span', {}, SP[s].n))))));
  for (const r of rays) eye.observe(r.box); }
land.relabel = () => { const W = words(), m = mine(), y = L.scrollTop / H; quiet(); for (const e of L.querySelectorAll('[data-l]')) e.textContent = W[e.dataset.l]; document.title = W.brand; $('#l-lang').textContent = T.code === 'uk' ? 'UA' : T.code.toUpperCase(); $('#l-lang').setAttribute('aria-label', `${W.lang}: ${LANGS[T.code]}`);
  const g = $('#l-go'), i = $('#l-in'); g.replaceChildren(...(m ? [pic('face', m.face), el('span', {}, W.on(T.pass.nick(...m.name)))] : [el('span', {}, W.go)])); i.replaceChildren(...(m ? [pic('face', m.face)] : []), el('span', {}, W.start)); $('#l-have').textContent = everybody().length ? W.else : W.have; $('.l-hint').replaceChildren(el('span', {}, W.hint), icon('down')); if (land.on) build(); measure(); L.scrollTop = y * H; };

// ----- languages -----
let menu = null; const lb = $('#l-lang'), closeLangs = () => { menu?.remove(); menu = null; lb.setAttribute('aria-expanded', false); };
lb.onclick = () => { if (menu) return closeLangs(); const r = lb.getBoundingClientRect(); menu = el('div', { class: 'langs', role: 'group', 'aria-label': words().lang, style: `top:${Math.round(r.bottom + 8)}px;right:${Math.round(innerWidth - r.right)}px` }, CODES.map(c => el('button', { lang: c, 'aria-current': c === T.code, onclick: async () => { closeLangs(); lb.focus(); if (c === T.code) return; if (window.app?.pass) return window.app.tongue(c); try { await speakIn(c); } catch (e) { console.error(e); return; } remember(c); land.relabel(); } }, LANGS[c]))); body.append(menu); lb.setAttribute('aria-expanded', true); menu.querySelector('[aria-current=true]').focus({ preventScroll: true }); };
addEventListener('pointerdown', (e) => { if (menu && !menu.contains(e.target) && !e.target.closest?.('#l-lang')) closeLangs(); }, true); addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLangs(); });

// ----- start -----
(async () => {
  for (const e of under) e.inert = true; const code = document.documentElement.lang; try { await speakIn(code); } catch (e) { console.error(e); return; }
  begin(code); L.onclick = null; $('#l-go').onclick = (e) => first(e.currentTarget); $('#l-in').onclick = (e) => first(e.currentTarget); $('#l-have').onclick = () => land.login(everybody().length ? 'who' : 'move'); $('#l-logo').onclick = () => L.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  land.relabel(); L.addEventListener('scroll', scrolled, { passive: true }); const again = () => { for (const r of rays) r.w = r.h = r.d = 0; measure(); }; new ResizeObserver(again).observe(L); document.fonts?.ready.then(again); document.fonts?.addEventListener?.('loadingdone', again);
  const early = window.EARLY; if (early?.id) early.click();
  // The model is about as heavy as a short video: whoever saves data only gets the pictures until they go in.
  const net = navigator.connection; if (net?.saveData || /2g/.test(net?.effectiveType || '')) return; if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true })); await wait(250); if (land.on) start();
})();
