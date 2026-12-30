// Small building blocks of the interface: elements, icons, pictures, layer bar, part names with lines, voice, recordings.
import { PICS } from './pics.js';
import { CLIPS, shape } from './sound.js';
export const $ = (s, r = document) => r.querySelector(s);
export function el(tag, p = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(p || {})) { if (k.startsWith('aria-') && v != null) { e.setAttribute(k, String(v)); continue; } if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); } if (tag === 'button' && !p?.type) e.type = 'button'; for (const c of kids.flat()) if (c != null && c !== false) e.append(c); return e; }
const I = {
  sock: '<path d="M8 2.500h7v10.200l4.200 3.200a3.300 3.300 0 0 1-4 5.200L8.900 16.700A2.500 2.500 0 0 1 8 14.700zM8 6.500h7" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/>',
  look: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  compare: '<path d="M12 3v18"/><path d="M8.5 7H5.5A2.5 2.5 0 0 0 3 9.500v5A2.500 2.500 0 0 0 5.500 17h3"/><path d="M15.500 7h3A2.500 2.500 0 0 1 21 9.500v5a2.500 2.500 0 0 1-2.500 2.500h-3"/>',
  sound: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500Z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.500 6a8.500 8.500 0 0 1 0 12"/>',
  mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500Z"/><path d="m16 9.500 5 5m0-5-5 5"/>',
  play: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8Z"/>',
  go: '<path class="f" d="M8 5.200v13.600a1 1 0 0 0 1.500.86l11-6.800a1 1 0 0 0 0-1.720l-11-6.800A1 1 0 0 0 8 5.200Z"/>',
  stop: '<rect class="f" x="6.500" y="6.500" width="11" height="11" rx="2"/>',
  apart: '<path d="M9 9 4 4m0 4.500V4h4.500M15 9l5-5m-4.500 0H20v4.500M9 15l-5 5m4.500 0H4v-4.500M15 15l5 5m0-4.500V20h-4.500"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>', next: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m15 5-7 7 7 7"/>', down: '<path d="m5 9 7 7 7-7"/>',
  bulb: '<path d="M9.300 18h5.400M10.300 21h3.400"/><path d="M12 3a6.200 6.200 0 0 0-3.800 11.100c.7.6 1.100 1.200 1.100 2v1.900h5.400v-1.900c0-.8.4-1.400 1.100-2A6.200 6.200 0 0 0 12 3Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500v.1"/>',
  heart: '<path class="f" d="M12 20.500S3 15.200 3 8.900A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.700c0 6.300-9 11.600-9 11.600Z"/>',
  pass: '<rect x="5" y="2.800" width="14" height="18.400" rx="2.600"/><circle cx="12" cy="10" r="3"/><path d="M9 17.200h6"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', moon: '<path class="f" d="M20 14.600A8.600 8.600 0 0 1 9.400 4a8.600 8.600 0 1 0 10.600 10.600Z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5.500 5 12.500 0 18M12 3c-5 5.500-5 12.500 0 18"/>', wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13.500h15a3 3 0 1 1-3 3M3 18h6"/>', paw: '<g class="f"><circle cx="5.500" cy="11" r="2"/><circle cx="9.600" cy="6.600" r="2.200"/><circle cx="14.400" cy="6.600" r="2.200"/><circle cx="18.500" cy="11" r="2"/><path d="M12 11.500c3 0 5.500 3 5.500 5.600 0 2.700-3 2.900-5.500 2.200-2.500.700-5.500.500-5.500-2.200 0-2.600 2.500-5.600 5.500-5.600Z"/></g>',
  bone: '<path class="f" d="m9.300 16.900 7.600-7.600a2.900 2.900 0 1 0 1.900-4.100 2.900 2.900 0 1 0-4.100 1.900L7.100 14.700a2.900 2.900 0 1 0-1.900 4.100 2.900 2.900 0 1 0 4.100-1.900Z"/>',
  skull: '<path d="M12 3a8 8 0 0 0-8 8c0 2.800 1.300 4.600 3 5.800V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3.200c1.700-1.200 3-3 3-5.800a8 8 0 0 0-8-8Z"/><circle class="f" cx="9" cy="11.500" r="1.700"/><circle class="f" cx="15" cy="11.500" r="1.700"/><path d="M10.500 21v-2.500M13.500 21v-2.500"/>',
  home: '<path d="M4 9V5.500A1.500 1.500 0 0 1 5.500 4H9M15 4h3.500A1.500 1.500 0 0 1 20 5.500V9M20 15v3.500a1.500 1.500 0 0 1-1.500 1.500H15M9 20H5.500A1.500 1.500 0 0 1 4 18.500V15"/><circle class="f" cx="12" cy="12" r="2.600"/>',
  trio: '<circle cx="12" cy="6.500" r="3.900"/><circle cx="6.300" cy="16.800" r="3.900"/><circle cx="17.700" cy="16.800" r="3.900"/>',
  size: '<circle cx="8" cy="5" r="2.600"/><path d="M3.500 21v-6.500a4.500 4.500 0 0 1 9 0V21"/><circle cx="18.500" cy="13.500" r="1.600"/><path d="M16 21v-1.500a2.500 2.500 0 0 1 5 0V21"/>', again: '<path d="M4.500 12a7.500 7.500 0 1 0 2.400-5.500M4.500 4v4h4"/>',
};
export const icon = (n) => { const t = document.createElement('template'); t.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`; return t.content.firstChild; };
export const star = (on) => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}" aria-hidden="true"><path d="m12 2.600 2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.200 1.200-6.500L2.500 9.500l6.600-.900Z"/></svg>`; return t.content.firstChild; };
// A small picture. It is part of the code; the file on the server is only a second chance.
export const pic = (kind, s, p = {}) => { const i = el('img', { alt: '', decoding: 'sync', draggable: 'false', ...p }); let n = 0; i.onerror = () => { if (n++ < 3) setTimeout(() => { i.src = `img/${kind}-${s}.webp${n > 1 ? '?' + n : ''}`; }, n * 500); }; i.src = PICS[kind][s]; return i; };
// Fetches a file and tries again when the connection drops for a moment.
export async function grab(url, tries = 3) { for (let n = 1; ; n++) { try { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return r; } catch (e) { if (n >= tries) throw e; await new Promise(r => setTimeout(r, 500 * n * n)); } } }
export const wide = matchMedia('(min-width:900px),(min-width:600px) and (min-aspect-ratio:5/4)'), calm = matchMedia('(prefers-reduced-motion:reduce)');

// Four stops from fur to bone. Tap a stop, or drag the knob to scan slowly by hand.
export class LayerBar {
  constructor(root, names, on) { this.root = root; this.knob = el('div', { class: 'knob' }); this.b = names.map((n, i) => el('button', { class: 'lay', onclick: () => { if (!this.scanned) on.pick(i); this.scanned = false; } }, n)); root.append(this.knob, ...this.b); this.set(0); let x0 = null;
    const val = (x) => { const r = root.getBoundingClientRect(), w = (r.width - 10) / 4; return Math.min(3, Math.max(0, (x - r.left - 5 - w / 2) / w)); };
    root.addEventListener('pointerdown', (e) => { x0 = e.clientX; this.scanned = false; }); root.addEventListener('pointermove', (e) => { if (x0 == null || !(e.buttons & 1 || e.pointerType !== 'mouse')) return; if (!this.scanned && Math.abs(e.clientX - x0) < 8) return; if (!this.scanned) root.setPointerCapture(e.pointerId); this.scanned = true; on.scan(val(e.clientX)); });
    const end = (e) => { if (x0 == null) return; x0 = null; if (this.scanned) { on.pick(Math.round(val(e.clientX))); setTimeout(() => this.scanned = false, 60); } }; root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end); }
  names(l) { l.forEach((n, i) => { this.b[i].textContent = n; }); }
  set(v) { if (v === this.v) return; this.v = v; this.knob.style.transform = `translateX(${v * 100}%)`; const k = Math.round(v); this.b.forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-pressed', i === k); }); }
}

// Names around the body. Every name keeps a line to its place.
const NS = 'http://www.w3.org/2000/svg', svg = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
export class Pins {
  constructor(layer, lines) { this.need = {}; this.layer = layer; this.lines = lines; this.it = []; this.clock = 1; }
  // An item is { text, mode, view, at } or, for a name shared by two bodies, { text, mode: 'mid', ends: [{ view, at }, …] }.
  set(list) { this.need = {}; this.layer.textContent = ''; this.lines.textContent = ''; this.it = list.map((o) => { const b = el(o.tap ? 'button' : 'div', { class: 'pin' + (o.big ? ' big' : ''), onclick: o.tap }, o.color && el('i', { style: 'background:' + o.color }), el('span', {}, o.text)); this.layer.append(b);
      const ends = (o.ends || [{ view: o.view, at: o.at }]).map(e => { const g = svg('g'), h = svg('line', { class: 'h' }), l = svg('line', { class: 'l' }), c = svg('circle', { r: 5 }); if (o.color) c.style.fill = o.color; g.append(h, l, c); this.lines.append(g); return { ...e, h, l, c }; }); return { ...o, b, ends, view: ends[0].view }; }); for (const i of this.it) { i.w = i.b.offsetWidth; i.hh = i.b.offsetHeight; } this.clock = 1; this.fresh = true; }
  // Letters of a new language arrive a moment later and are a little wider or narrower.
  measure() { for (const i of this.it) { i.w = i.b.offsetWidth; i.hh = i.b.offsetHeight; } this.clock = 1; }
  show(on) { if (on === this.on) return; this.on = on; if (on) { this.clock = 1; this.fresh = true; } this.layer.classList.toggle('show', on); this.lines.classList.toggle('show', on); this.layer.inert = !on; }
  tick(dt, area) { if (!this.it.length || !this.on) return; for (const i of this.it) { for (const e of i.ends) { const p = e.view.px(e.at()); e.x = p.x; e.y = p.y; } const n = i.ends.length; i.ax = i.ends.reduce((s, e) => s + e.x, 0) / n; i.ay = i.ends.reduce((s, e) => s + e.y, 0) / n; }
    this.clock += dt; if (this.clock > .22) { this.clock = 0; const by = new Map(); for (const i of this.it) { const k = i.mode === 'mid' ? 'mid' : i.view; (by.get(k) || by.set(k, []).get(k)).push(i); } for (const l of by.values()) this.place(l, area(l[0].view), l[0].mode); }
    const k = this.fresh || calm.matches ? 1 : 1 - Math.exp(-dt * 9); this.fresh = false; for (const i of this.it) { i.x = i.x == null ? i.tx : i.x + (i.tx - i.x) * k; i.y = i.y == null ? i.ty : i.y + (i.ty - i.y) * k; i.b.style.transform = `translate(${i.x.toFixed(1)}px,${i.y.toFixed(1)}px)`; const cx = i.x + i.w / 2, cy = i.y + i.hh / 2;
      for (const e of i.ends) { let x = Math.min(i.x + i.w - 14, Math.max(i.x + 14, e.x)), y = e.y < i.y ? i.y : e.y > i.y + i.hh ? i.y + i.hh : cy; if (i.flat) { x = e.x < cx ? i.x : i.x + i.w; y = cy; } const gone = e.x < -6 || e.y < -6 || e.x > innerWidth + 6 || e.y > innerHeight + 6; if (gone !== e.gone) { e.gone = gone; e.h.parentNode.style.display = gone ? 'none' : ''; i.b.style.visibility = i.ends.every(q => q.gone) ? 'hidden' : ''; } const a = { x1: x, y1: y, x2: e.x, y2: e.y }; for (const n of [e.h, e.l]) for (const q in a) n.setAttribute(q, a[q].toFixed(1)); e.c.setAttribute('cx', e.x.toFixed(1)); e.c.setAttribute('cy', e.y.toFixed(1)); } } }
  place(l, R, mode) { const B = R.body, sum = (a) => a.reduce((s, i) => s + i.w + 8, -8);
    const spread = (row, lo, hi, p, s, d) => { row.sort((a, b) => a[p] - b[p]); let e = lo; for (const i of row) { i[d] = Math.max(e, Math.min(hi - i[s], i[p] - i[s] / 2)); e = i[d] + i[s] + 8; } e = hi; for (const i of [...row].reverse()) { i[d] = Math.min(i[d], e - i[s]); e = i[d] - 8; } if (row[0] && row[0][d] < lo) { e = lo; for (const i of row) { i[d] = e; e += i[s] + 8; } } };
    const rows = (set, edge, dir) => { if (!set.length) return; let n = 1; while (n < 3 && sum(set) > (R.r - R.l) * n * .94) n++; set.sort((a, b) => a.ax - b.ax); const rs = Array.from({ length: n }, (_, r) => set.filter((_, i) => i % n === r)), H = rs.map(r => Math.max(...r.map(i => i.hh))), tot = H.reduce((a, b) => a + b + 9, -9); this.need[dir < 0 ? 't' : 'b'] = tot + 26; let y = dir < 0 ? Math.max(R.t + tot, edge) : Math.min(R.b - tot, edge); rs.forEach((r, k) => { spread(r, R.l, R.r, 'ax', 'w', 'tx'); for (const i of r) { i.ty = dir < 0 ? y - i.hh : y; i.flat = false; } y += dir * (H[k] + 9); }); };
    if (mode === 'mid') { spread(l, R.t, R.b, 'ay', 'hh', 'ty'); for (const i of l) { i.flat = true; i.tx = R.cx - i.w / 2; } }
    else if (mode === 'bands') { const mid = (B.t + B.b) / 2, top = [], bot = []; for (const i of [...l].sort((a, b) => a.ay - b.ay)) (i.ay < mid + (i.up == null ? 0 : i.up ? 16 : -16) ? top : bot).push(i); const max = Math.ceil(l.length / 2) + (l.length < 6 ? 1 : 0); while (top.length > max) bot.unshift(top.pop()); while (bot.length > max) top.push(bot.shift()); for (const i of top) i.up = true; for (const i of bot) i.up = false; rows(top, B.t - 20, -1); rows(bot, B.b + 20, 1); }
    else if (mode === 'top') rows(l, B.t - 14, -1);
    else if (mode === 'sides') { const c = (B.l + B.r) / 2, s = [...l].sort((a, b) => a.ax - b.ax), L = s.filter(i => i.ax < c), Q = s.filter(i => i.ax >= c), max = Math.ceil(l.length / 2); while (L.length > max) Q.unshift(L.pop()); while (Q.length > max) L.push(Q.shift()); const gap = R.wide ? 60 : 0; for (const [set, left] of [[L, 1], [Q, 0]]) { spread(set, R.t, R.b, 'ay', 'hh', 'ty'); for (const i of set) { i.flat = true; i.tx = left ? (gap ? B.l - gap - i.w : R.l) : (gap ? B.r + gap : R.r - i.w); } } }
    else { spread(l, R.t, R.b, 'ay', 'hh', 'ty'); for (const i of l) { i.flat = true; i.tx = Math.min(R.r - i.w, B.r + (R.wide ? 50 : 26)); } } }
}

// Reading aloud with the voice of the device.
const GOOD = { uk: /premium|enhanced|natural|lesya|google/i, de: /premium|enhanced|natural|anna|petra|google/i, en: /premium|enhanced|natural|samantha|serena|google uk english female|daniel|google/i }, ODD = /eloquence|\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i;
export const voice = { ok: false, on: true, code: 'en', init(cb) { this.cb = cb; const s = window.speechSynthesis; if (!s) return; this.find(); s.addEventListener?.('voiceschanged', () => this.find()); setTimeout(() => this.find(), 1200); },
  // Looks for the best voice of the chosen language on this device.
  find() { const all = (window.speechSynthesis?.getVoices() || []).filter(v => v.lang.toLowerCase().startsWith(this.code)), v = all.filter(v => !ODD.test(v.name)); this.v = v.find(v => /premium|enhanced|natural/i.test(v.name)) || v.find(v => GOOD[this.code].test(v.name)) || v[0] || all[0]; const was = this.ok; this.ok = !!this.v; if (was !== this.ok) this.cb?.(); },
  tongue(code) { this.stop(); this.code = code; this.find(); },
  say(t, end) { if (!this.ok) return false; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = this.v; u.lang = this.v.lang; u.rate = .95; u.pitch = 1.05; u.onend = u.onerror = () => { if (this.u === u) { this.u = null; end?.(); } }; this.u = u; speechSynthesis.speak(u); return true; } catch { return false; } },
  stop() { this.u = null; try { window.speechSynthesis?.cancel(); } catch { /* nothing to stop */ } } };

// Recordings.
export const audio = { buf: {}, get ctx() { if (!this.c) { this.c = new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only iPhones know this */ } } return this.c; }, async wake() { if (this.ctx.state !== 'running') await Promise.race([this.ctx.resume(), new Promise(r => setTimeout(r, 400))]); },
  async load(n) { return this.buf[n] ??= grab(`sounds/${CLIPS[n].file || n}.${CLIPS[n].ext || 'mp3'}`).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => this.ctx.decodeAudioData(b, ok, no))).then(b => { const x = shape(Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)), b.sampleRate, CLIPS[n]), o = this.ctx.createBuffer(1, Math.max(1, x.length), b.sampleRate); o.getChannelData(0).set(x); return o; }).catch(e => { delete this.buf[n]; throw e; }); },
  async play(n, { rate = 1, gain = 1, delay = 0, end } = {}) { const c = this.ctx; this.wake(); const b = await this.load(n), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(c.destination); s.onended = () => end?.(); s.start(c.currentTime + delay); return { b, at: c.currentTime + delay, stop() { s.onended = null; try { s.stop(); } catch { /* already over */ } } }; } };
// Short notes from the browser itself: [height in hertz, start, length], …
export const tone = (seq) => { try { const c = audio.ctx; audio.wake(); seq.forEach(([f, t, d]) => { const o = c.createOscillator(), g = c.createGain(), at = c.currentTime + t; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.22, at + .012); g.gain.exponentialRampToValueAtTime(.001, at + d); o.connect(g).connect(c.destination); o.start(at); o.stop(at + d + .05); }); } catch { /* silence is fine */ } };
