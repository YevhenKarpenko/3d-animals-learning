// Turns the notes of one day into numbers. A note is one line in the list log:<day>, see api/hit.js.
const add = (o, k, n = 1) => { if (k !== '' && k != null) o[k] = (o[k] || 0) + n; };
export const LOAD = [2, 4, 8, 15]; // seconds until the first animal is there
export const empty = () => ({ v: 0, u: 0, s: 0, q: 0, t: 0, w: Array(5).fill(0), h: Array(24).fill(0), g: Array(7).fill(0), c: {}, r: {}, d: {}, o: {}, b: {}, l: {}, f: {}, k: {}, a: {}, m: {}, p: {}, e: {} });

// All notes of a visit, put together.
export function visits(notes) {
  const all = new Map();
  for (const n of notes) {
    let v = all.get(n.i); if (!v) all.set(n.i, v = { i: n.i, t: n.t, last: n.t, s: 0, a: new Set(), m: new Set(), p: [], g: [], e: new Set(), tour: 0, begun: false });
    v.last = Math.max(v.last, n.t); v.s += n.s || 0; for (const x of n.a || []) v.a.add(x); for (const x of n.m || []) v.m.add(x); for (const x of n.e || []) v.e.add(x); v.p.push(...n.p || []); v.g.push(...n.g || []); v.tour += n.x || 0;
    if (n.z != null) v.z = n.z; if (n.y) v.touch = true;
    if (n.begin) Object.assign(v, { begun: true, t: n.t, hour: n.h, fresh: n.n, c: n.c, r: n.r, d: n.d, o: n.o, b: n.b, l: n.l, f: n.f, k: n.k });
  }
  // An iPad calls itself a Mac. A Mac that is touched with a finger is an iPad.
  for (const v of all.values()) if (v.touch && v.o === 'macOS') { v.o = 'iPadOS'; v.d = 'tablet'; }
  return [...all.values()];
}
export function dayOf(notes) {
  const x = empty();
  for (const v of visits(notes)) {
    x.s += v.s; x.t += v.tour; for (const k of v.a) add(x.a, k); for (const k of v.m) add(x.m, k); for (const k of v.p) add(x.p, k); for (const k of v.e) add(x.e, k); for (const g of v.g) x.g[g]++;
    if (v.z != null) x.w[LOAD.filter(l => v.z >= l).length]++;
    if (!v.begun) continue; // the visit began before midnight and is counted there
    x.v++; x.u += v.fresh ? 1 : 0; if (v.s < 10) x.q++; x.h[v.hour]++; for (const k of ['c', 'r', 'd', 'o', 'b', 'l', 'f', 'k']) add(x[k], v[k]);
  }
  return x;
}
export function merge(list) {
  const x = empty(); for (const d of list) for (const [k, v] of Object.entries(d)) if (typeof v === 'number') x[k] += v; else if (Array.isArray(v)) v.forEach((n, i) => { x[k][i] += n; }); else for (const [q, n] of Object.entries(v)) add(x[k], q, n);
  return x;
}
