// All passports on this device. One is open, the others wait. Nothing is written before a child asks for a passport, and nothing goes to a server.
import { ORDER, PINS, SOUNDS, TOPICS } from './data.js';

const KEY = 'pass', MORE = 'passes';
export const MAX = 8, EGGS = ['tickle', 'night', 'bone', 'ruffle', 'rattle', 'sock'];
export const PARTS = Object.fromEntries(ORDER.map(s => [s, [...new Set(PINS[s].flatMap(l => l.map(q => (Array.isArray(q) ? q[0] : q))))]]));
const list = (k, l) => l.map(x => `${k}:${x}`), voicesOf = (l) => l.flatMap(s => SOUNDS[s]).filter(v => v !== 'speak'), VOICES = voicesOf(ORDER);
export const partsOf = (s) => list('p', PARTS[s].map(k => `${s}.${k}`));
export const NEED = { tours: list('t', ORDER), topics: list('c', TOPICS.map(t => t.id)), voices: list('v', VOICES), hearts: list('h', ORDER), langs: list('l', ['de', 'en', 'uk']), game: ['g:6'] };
// Everything that can be found, always in this order: the link holds one yes or no for each.
export const ALL = [...ORDER.flatMap(partsOf), ...Object.values(NEED).flat(), ...list('e', EGGS)];
// What the first version of the link knew: five bodies and five secrets.
const FIRST = ORDER.slice(0, 5), ALL1 = [...FIRST.flatMap(partsOf), ...list('t', FIRST), ...NEED.topics, ...list('v', voicesOf(FIRST)), ...list('h', FIRST), ...NEED.langs, ...NEED.game, ...list('e', EGGS.slice(0, 5))];
// How many of these were found, and every sticker with how much is done and how much is needed.
export const count = (got, ids) => ids.reduce((n, x) => n + got.has(x), 0);
export const stickers = (got) => [{ id: 'ten', done: Math.min(10, count(got, ORDER.flatMap(partsOf))), of: 10 }, ...ORDER.map(s => ({ id: s, face: s, done: count(got, partsOf(s)), of: PARTS[s].length })), ...Object.keys(NEED).map(id => ({ id, done: count(got, NEED[id]), of: NEED[id].length })), ...EGGS.map(id => ({ id, secret: true, done: count(got, [`e:${id}`]), of: 1 }))];
export const won = (got) => stickers(got).filter(s => s.done >= s.of);

// ----- kept in this browser -----
const clean = (o) => (o && Array.isArray(o.got) ? { name: [0, 1].map(i => (Number.isInteger(o.name?.[i]) ? o.name[i] & 7 : 0)), face: ORDER.includes(o.face) ? o.face : 'cat', got: new Set(o.got.filter(x => ALL.includes(x))) } : null);
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const put = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const plain = (s) => ({ name: s.name, face: s.face, got: [...s.got] });
export const same = (a, b) => a.face === b.face && a.name.join() === b.name.join();
export const mine = () => clean(read(KEY));
export const others = () => { const l = read(MORE); return (Array.isArray(l) ? l : []).map(clean).filter(Boolean); };
export const save = (s) => put(KEY, plain(s));
export const wipe = () => put(KEY, null);
// Opens this passport. The one that was open until now goes to the others; the same passport twice becomes one.
export function turnTo(s) { const m = mine(), all = [m, ...others()].filter(Boolean), got = new Set(s.got); for (const x of all) if (same(x, s)) for (const g of x.got) got.add(g); const rest = all.filter(x => !same(x, s)); return put(MORE, rest.length ? rest.map(plain) : null) && save({ ...s, got }); }
// A made-up name that nobody on this device has yet.
export function fresh(face, not) { const rnd = () => Math.floor(Math.random() * 8), all = [mine(), ...others(), not].filter(Boolean); let name; for (let n = 0; n < 40; n++) { name = [rnd(), rnd()]; if (!all.some(x => x.name.join() === name.join())) break; } return { name, face, got: new Set() }; }

// ----- the link: 4 bits version, 4 picture (3 in version 1), 3 + 3 name, the finds, 8 bits to notice a broken link -----
const sum = (bits, all = ALL) => { let h = 7; for (const c of bits + all.join()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ((h ^ h >>> 8 ^ h >>> 16) & 255).toString(2).padStart(8, '0'); }, bin = (n, w) => n.toString(2).padStart(w, '0');
export function pack(s) { let b = bin(2, 4) + bin(ORDER.indexOf(s.face), 4) + bin(s.name[0], 3) + bin(s.name[1], 3) + ALL.map(x => +s.got.has(x)).join(''); b += sum(b); b = b.padEnd(Math.ceil(b.length / 8) * 8, '0'); return btoa(String.fromCharCode(...b.match(/.{8}/g).map(x => parseInt(x, 2)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); }
export function unpack(code) { try { const b = [...atob(code.replace(/-/g, '+').replace(/_/g, '/'))].map(c => bin(c.charCodeAt(0), 8)).join(''), v = parseInt(b.slice(0, 4), 2), all = v === 1 ? ALL1 : ALL, f = v === 1 ? 7 : 8, n = f + 6 + all.length, face = ORDER[parseInt(b.slice(4, f), 2)]; if ((v !== 1 && v !== 2) || b.length < n + 8 || b.slice(n, n + 8) !== sum(b.slice(0, n), all) || !face) return null; return { face, name: [parseInt(b.slice(f, f + 3), 2), parseInt(b.slice(f + 3, f + 6), 2)], got: new Set(all.filter((_, i) => b[f + 6 + i] === '1')) }; } catch { return null; } }
// Finds the code in a link that was opened or pasted.
export const codeIn = (text) => String(text).match(/#pass=([\w-]{10,90})\s*$/)?.[1];
