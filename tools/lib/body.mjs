// Everything on the outside: coat, skin, shorts, hair, whiskers, eyes.
import { smooth, clamp, mix, bounds, weld, relax, simplify, simplifyCoat, compact, computeNormals, geodesic, smoothField, gradient, neighbours, normalizeAll, buildBVH, raycast, loops, capLoops } from './mesh.mjs';
import { noise, fbm, rng } from './noise.mjs';
const V = { sub: (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], add: (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]], mul: (a, s) => [a[0]*s, a[1]*s, a[2]*s], dot: (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len: a => Math.hypot(...a), nrm: a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, cross: (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]] };
export { V };

export function fitSphere(pts) { // least squares
  const M = Array.from({ length: 4 }, () => new Array(5).fill(0)); for (const p of pts) { const r = [p[0], p[1], p[2], 1], b = V.dot(p, p); for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) M[i][j] += r[i] * r[j]; M[i][4] += r[i] * b; } }
  for (let i = 0; i < 4; i++) { let m = i; for (let k = i + 1; k < 4; k++) if (Math.abs(M[k][i]) > Math.abs(M[m][i])) m = k; [M[i], M[m]] = [M[m], M[i]]; for (let k = 0; k < 4; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j < 5; j++) M[k][j] -= f * M[i][j]; } }
  const s = M.map((r, i) => r[4] / r[i]), c = [s[0] / 2, s[1] / 2, s[2] / 2]; return { c, r: Math.sqrt(s[3] + V.dot(c, c)) };
}
export const verts = (m) => Array.from({ length: m.pos.length / 3 }, (_, i) => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]]);

// Which bone lies closest to each point of the skin: tells head from paw from tail.
export function nearestBone(pos, bones) { const xs = [], own = []; bones.forEach((b, q) => { const n = b.pos.length / 3, st = Math.max(1, Math.floor(n / (bones.length > 150 ? 36 : 60))); for (let i = 0; i < n; i += st) { xs.push(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]); own.push(q); } });
  const S = Float32Array.from(xs), m = own.length, n = pos.length / 3, out = new Array(n), dist = new Float32Array(n); for (let i = 0; i < n; i++) { let best = 1e9, w = 0; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; for (let k = 0, o = 0; k < m; k++, o += 3) { const a = S[o] - x, b = S[o + 1] - y, c = S[o + 2] - z, d = a * a + b * b + c * c; if (d < best) { best = d; w = k; } } out[i] = bones[own[w]]; dist[i] = Math.sqrt(best); } return { out, dist }; }

// Split triangles inside a zone so there is enough detail to sculpt.
export function refine(m, inside, rounds) { for (let r = 0; r < rounds; r++) { const P = Array.from(m.pos), N = Array.from(m.nor), I = [], mid = new Map();
    const mark = new Uint8Array(m.pos.length / 3); for (let i = 0; i < mark.length; i++) mark[i] = inside(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) ? 1 : 0;
    const M = (a, b) => { if (!(mark[a] && mark[b])) return -1; const k = a < b ? a * 4194304 + b : b * 4194304 + a; let v = mid.get(k); if (v == null) { v = P.length / 3; for (let d = 0; d < 3; d++) { P.push((P[a * 3 + d] + P[b * 3 + d]) / 2); N.push((N[a * 3 + d] + N[b * 3 + d]) / 2); } mid.set(k, v); } return v; };
    for (let t = 0; t < m.idx.length; t += 3) { const [a, b, c] = [m.idx[t], m.idx[t + 1], m.idx[t + 2]], x = M(a, b), y = M(b, c), z = M(c, a), k = (x >= 0) + (y >= 0) + (z >= 0);
      if (k === 3) I.push(a, x, z, x, b, y, z, y, c, x, y, z); else if (k === 1) { if (x >= 0) I.push(a, x, c, x, b, c); else if (y >= 0) I.push(a, b, y, a, y, c); else I.push(a, b, z, z, b, c); } else I.push(a, b, c); }
    m = { ...m, pos: Float32Array.from(P), nor: normalizeAll(Float32Array.from(N)), idx: Uint32Array.from(I) }; } return m; }

// Keep the part of a mesh on one side of a plane, cutting triangles cleanly.
export function clipPlane(m, n, d) { const P = Array.from(m.pos), N = Array.from(m.nor), I = [], cut = new Map(); const S = (i) => P[i * 3] * n[0] + P[i * 3 + 1] * n[1] + P[i * 3 + 2] * n[2] - d;
  const X = (a, b) => { const k = a < b ? a * 4194304 + b : b * 4194304 + a; let v = cut.get(k); if (v == null) { const sa = S(a), t = sa / (sa - S(b)); v = P.length / 3; for (let q = 0; q < 3; q++) { P.push(mix(P[a * 3 + q], P[b * 3 + q], t)); N.push(mix(N[a * 3 + q], N[b * 3 + q], t)); } cut.set(k, v); } return v; };
  for (let t = 0; t < m.idx.length; t += 3) { const v = [m.idx[t], m.idx[t + 1], m.idx[t + 2]], q = []; for (let i = 0; i < 3; i++) { const a = v[i], b = v[(i + 1) % 3], A = S(a) >= 0, B = S(b) >= 0; if (A) q.push(a); if (A !== B) q.push(X(a, b)); } for (let i = 2; i < q.length; i++) I.push(q[0], q[i - 1], q[i]); }
  return compact({ pos: Float32Array.from(P), nor: normalizeAll(Float32Array.from(N)), idx: Uint32Array.from(I) }); }

const HEAD = new Set(['skull', 'mandible', 'hyoid', 'teeth']), LEGS = { humerus: 'foreleg', radius: 'foreleg', ulna: 'foreleg', femur: 'hindleg', tibia: 'hindleg', fibula: 'hindleg', patella: 'hindleg', carpus: 'foreleg', metacarpus: 'foreleg', tarsus: 'hindleg', metatarsus: 'hindleg', 'phalanges-thoracic': 'forepaw', 'phalanges-pelvic': 'hindpaw' };

export function animalSkin(sp, src, bones, eyes, cfg) {
  let m = weld(src, 1e-6 * cfg.L); { const open = loops(m).filter(h => h.r < .05 * cfg.L && h.c[1] > .12 * cfg.H && !eyes.some(e => V.len(V.sub(h.c, e.c)) < e.r * 1.9)); m = capLoops(m, open); for (const h of open) { const R = h.r * 1.5; m = refine(m, (x, y, z) => Math.hypot(x - h.c[0], y - h.c[1], z - h.c[2]) < R, 2); const k = new Float32Array(m.pos.length / 3); for (let i = 0; i < k.length; i++) k[i] = 1 - smooth(h.r * .9, R, Math.hypot(m.pos[i * 3] - h.c[0], m.pos[i * 3 + 1] - h.c[1], m.pos[i * 3 + 2] - h.c[2])); relax(m, 40, k, .7, 0); } if (open.length) { computeNormals(m); if (process.env.DEBUG !== '0') console.log(`[${sp}] closed openings`, open.map(h => h.edges.length + ' edges at ' + h.c.map(x => x.toFixed(3)).join(',')).join(' | ')); } }
  const n0 = m.pos.length / 3;
  if (cfg.soften) { const mask = new Float32Array(n0); for (let i = 0; i < n0; i++) mask[i] = smooth(cfg.headZ, cfg.headZ + .12 * cfg.L, m.pos[i * 3 + 2]) * smooth(cfg.softY?.[0] ?? -1, cfg.softY?.[1] ?? 0, m.pos[i * 3 + 1]); relax(m, cfg.soften, mask, .5, -.505); computeNormals(m); }
  for (const b of cfg.melt || []) { const mask = new Float32Array(m.pos.length / 3); for (let i = 0; i < mask.length; i++) mask[i] = 1 - smooth(b.r * .6, b.r, Math.hypot(Math.abs(m.pos[i * 3]) - b.c[0], m.pos[i * 3 + 1] - b.c[1], m.pos[i * 3 + 2] - b.c[2])); relax(m, b.n, mask, .8, 0); computeNormals(m); }
  if (cfg.carveEyes) { for (const e of eyes) { m = refine(m, (x, y, z) => Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]) < e.r * 2.6, 2); }
    for (const e of eyes) { const f = e.dir, up = V.nrm(V.sub(cfg.eyeUp, V.mul(f, V.dot(cfg.eyeUp, f)))), rt = V.cross(up, f); const n = m.pos.length / 3; for (let i = 0; i < n; i++) { const p = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], q = V.sub(p, e.c); if (V.len(q) > e.r * 2.4 || V.dot(q, f) < -e.r * .3) continue; const u = V.dot(q, rt) / (e.r * 1.02), v = V.dot(q, up) / (e.r * .62), k = Math.sqrt(u * u + v * v);
        const inside = 1 - smooth(.86, 1.06, k), lid = Math.exp(-((k - 1.22) ** 2) / .045), h = Math.sqrt(Math.max(0, 1 - Math.min(1, (V.dot(q, rt) ** 2 + V.dot(q, up) ** 2) / (e.r * e.r))));
        const surf = e.r * h, want = surf + e.r * .1, cur = V.dot(q, f); let t = cur; if (k < 1.7) t = mix(cur, Math.max(cur, want), lid * .95); t = mix(t, surf - e.r * .55, inside); for (let d = 0; d < 3; d++) m.pos[i * 3 + d] += f[d] * (t - cur); } }
    computeNormals(m); }
  for (const k of cfg.carve || []) { const Q = (x, y, z) => Math.hypot((Math.abs(x) - k.c[0]) / k.r[0], (y - k.c[1]) / k.r[1], (z - k.c[2]) / k.r[2]); m = refine(m, (x, y, z) => Q(x, y, z) < 2.6, k.fine ?? 2); for (let i = 0; i < m.pos.length; i += 3) { const x = m.pos[i], d = Q(x, m.pos[i + 1], m.pos[i + 2]); if (d > 2.4) continue; const a = k.depth * (1 - smooth(.35, 1.05, d)) - (k.lip || 0) * Math.exp(-((d - 1.35) ** 2) / .09); m.pos[i] += Math.sign(x) * k.dir[0] * a; m.pos[i + 1] += k.dir[1] * a; m.pos[i + 2] += k.dir[2] * a; } computeNormals(m); }
  for (const k of cfg.fine || []) m = refine(m, (x, y, z) => Math.hypot(Math.abs(x) - k.c[0], y - k.c[1], z - k.c[2]) < k.r, k.n || 1);
  const n = m.pos.length / 3, P = m.pos; let nose = -1; for (let i = 0; i < n; i++) if (Math.abs(P[i * 3]) < .012 * cfg.L && P[i * 3 + 1] < (cfg.noseY || 1e9) && (nose < 0 || P[i * 3 + 2] < P[nose * 3 + 2])) nose = i;
  const seeds = [nose]; const { D, nb } = geodesic(m, seeds); let far = 0; for (let i = 0; i < n; i++) if (D[i] > 1e8) D[i] = -1; else far = Math.max(far, D[i]);
  // loose scraps that the walk never reached borrow a nearby value
  const { out: near, dist } = nearestBone(P, bones); for (let i = 0; i < n; i++) if (D[i] < 0) { D[i] = Math.abs(P[i * 3 + 2] - P[nose * 3 + 2]) + .3 * Math.hypot(P[i * 3] - P[nose * 3], P[i * 3 + 1] - P[nose * 3 + 1]); }
  let flow = smoothField(gradient(m, D), 3, nb, cfg.flow || 60); normalizeAll(flow);
  const sn = smoothField(m.nor, 3, nb, 30); normalizeAll(sn);
  const bvh = buildBVH(P, m.idx), region = new Array(n), L = cfg.L; const nosep = [P[nose * 3], P[nose * 3 + 1], P[nose * 3 + 2]];
  const F = { len: new Float32Array(n), bare: new Float32Array(n), tint: new Float32Array(n), white: new Float32Array(n), dark: new Float32Array(n), stripe: new Float32Array(n), dorsal: new Float32Array(n), ear: new Float32Array(n), thick: new Float32Array(n) };
  for (let i = 0; i < n; i++) { const b = near[i].t.key, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const th = raycast(bvh, x - m.nor[i * 3] * 1e-4 * L, y - m.nor[i * 3 + 1] * 1e-4 * L, z - m.nor[i * 3 + 2] * 1e-4 * L, -m.nor[i * 3], -m.nor[i * 3 + 1], -m.nor[i * 3 + 2], L); F.thick[i] = th / L;
    F.ear[i] = (HEAD.has(b) || (cfg.ear.z && z < cfg.ear.z && Math.abs(x) > cfg.ear.x)) && dist[i] > cfg.ear.gap && y > cfg.ear.y && th < cfg.ear.thin ? 1 : 0;
    region[i] = HEAD.has(b) ? 'head' : b === 'cervical' ? 'neck' : b === 'caudal' ? 'tail' : LEGS[b] || 'body'; }
  if (process.env.DEBUG !== '0') console.log(`[${sp}] ear points`, F.ear.reduce((a, b) => a + b, 0), 'of', n); F.ear = smoothField(F.ear, 1, nb, 3); for (let i = 0; i < n; i++) if (F.ear[i] > .45) region[i] = 'ear';
  const W = {}; for (const r of ['head', 'neck', 'tail', 'foreleg', 'hindleg', 'forepaw', 'hindpaw', 'body']) { const f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = region[i] === r || (r === 'head' && region[i] === 'ear') ? 1 : 0; W[r] = smoothField(f, 1, nb, 14); }
  for (let i = 0; i < n; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], N = [m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]], S = [sn[i * 3], sn[i * 3 + 1], sn[i * 3 + 2]]; let ed = 9, er = 1; for (const e of eyes) { const d = V.len(V.sub(p, e.c)) / e.r; if (d < ed) ed = d; }
    const w = {}; for (const k in W) w[k] = W[k][i]; w.leg = w.foreleg + w.hindleg; w.paw = w.forepaw + w.hindpaw;
    const c = cfg.paint({ p, N, S, g: D[i] / L, w, ear: F.ear[i], eye: ed, thick: F.thick[i], nd: V.len(V.sub(p, nosep)) / L, noise, fbm, smooth, clamp, mix });
    for (const k of ['len', 'bare', 'tint', 'white', 'dark', 'stripe']) F[k][i] = clamp(c[k] || 0); F.dorsal[i] = clamp(S[1] * .5 + .5); }
  for (const k of ['len', 'white', 'dark', 'stripe']) F[k] = smoothField(F[k], 1, nb, k === 'len' ? 3 : 2);
  const names = ['head', 'ear', 'neck', 'body', 'foreleg', 'hindleg', 'forepaw', 'hindpaw', 'tail'];
  const E = 14, extra = new Float32Array(n * E); for (let i = 0; i < n; i++) extra.set([F.len[i], F.bare[i], F.tint[i], F.white[i], F.dark[i], D[i] / far, F.stripe[i], F.dorsal[i], flow[i * 3], flow[i * 3 + 1], flow[i * 3 + 2], names.indexOf(region[i]), F.thick[i], F.ear[i]], i * E);
  m.extra = extra; if (cfg.coat) m.rgb = cfg.coat(m, nb, F.bare); return { mesh: simplifyCoat(m, cfg.skinTris, .01), full: m, nose: nosep, names, far };
}

// ---- strands ----
export class Strands { constructor() { this.p = []; this.t = []; this.s = []; this.u = []; this.k = []; this.w = []; this.idx = []; this.kind = 0; }
  add(pts, width, kind, seed) { const base = this.u.length; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = V.nrm(V.sub(b, a)), u = i / (pts.length - 1); for (const s of [-1, 1]) { this.p.push(...p); this.t.push(...t); this.s.push(s); this.u.push(u); this.k.push(kind); this.w.push(width * seed.w); } if (i) { const q = base + i * 2; this.idx.push(q - 2, q - 1, q, q, q - 1, q + 1); } }); } }

// March a strand: it starts in one direction, bends with gravity and stays outside the body along "out".
export function strand(root, dir, len, segs, grav, stiff, bvh, clear, curl, r, out) { const pts = [root]; let p = root, d = V.nrm(dir); const h = len / segs, c1 = r() * 6.28, c2 = curl * (.5 + r()), R0 = .9;
  for (let i = 0; i < segs; i++) { const t = i / segs; d = V.nrm([d[0] + Math.sin(c1 + t * 5) * c2, d[1] - grav * (1 - stiff * (1 - t)), d[2] + Math.cos(c1 * 1.7 + t * 4) * c2]); let q = V.add(p, V.mul(d, h));
    if (bvh && out) { const hit = raycast(bvh, q[0] + out[0] * R0, q[1] + out[1] * R0, q[2] + out[2] * R0, -out[0], -out[1], -out[2], 2 * R0); const s = R0 - hit; if (hit < 2 * R0 - 1e-4 && s > -clear && s < .24) { q = V.add(q, V.mul(out, s + clear)); d = V.nrm(V.sub(q, p)); q = V.add(p, V.mul(d, h)); } }
    pts.push(q); p = q; } return pts; }
