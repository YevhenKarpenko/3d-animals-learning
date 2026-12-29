// Geometry toolbox: welding, simplifying, ray casting, voxel surfaces, geodesic distance.
import { MeshoptSimplifier } from 'meshoptimizer';

export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;

export function bounds(pos) {
  const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  for (let i = 0; i < pos.length; i += 3) for (let d = 0; d < 3; d++) { const v = pos[i + d]; if (v < a[d]) a[d] = v; if (v > b[d]) b[d] = v; }
  return [a, b];
}

// Merge vertices that share a position. Extra per-vertex arrays are averaged.
export function weld(m, eps) {
  const n = m.pos.length / 3, size = 1 << Math.ceil(Math.log2(n * 2 + 2)), table = new Int32Array(size).fill(-1), next = new Int32Array(n);
  const remap = new Uint32Array(n), keep = []; const q = 1 / eps;
  for (let i = 0; i < n; i++) {
    const x = Math.round(m.pos[i * 3] * q), y = Math.round(m.pos[i * 3 + 1] * q), z = Math.round(m.pos[i * 3 + 2] * q);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0; h &= size - 1;
    let found = -1;
    for (let k = table[h]; k >= 0; k = next[k]) { const v = keep[k];
      if (Math.round(m.pos[v * 3] * q) === x && Math.round(m.pos[v * 3 + 1] * q) === y && Math.round(m.pos[v * 3 + 2] * q) === z) { found = k; break; } }
    if (found < 0) { found = keep.length; keep.push(i); next[found] = table[h]; table[h] = found; }
    remap[i] = found;
  }
  const N = keep.length, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3);
  const fib = m.fibre ? new Float32Array(N * 4) : null, cnt = fib ? new Float32Array(N) : null;
  for (let k = 0; k < N; k++) for (let d = 0; d < 3; d++) pos[k * 3 + d] = m.pos[keep[k] * 3 + d];
  for (let i = 0; i < n; i++) { const k = remap[i]; for (let d = 0; d < 3; d++) nor[k * 3 + d] += m.nor[i * 3 + d];
    if (fib) { cnt[k]++; for (let d = 0; d < 4; d++) fib[k * 4 + d] += m.fibre[i * 4 + d]; } }
  normalizeAll(nor); if (fib) for (let k = 0; k < N; k++) for (let d = 0; d < 4; d++) fib[k * 4 + d] /= cnt[k];
  const idx = []; for (let t = 0; t < m.idx.length; t += 3) { const a = remap[m.idx[t]], b = remap[m.idx[t + 1]], c = remap[m.idx[t + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  return { ...m, pos, nor, fibre: fib, idx: Uint32Array.from(idx) };
}
export function normalizeAll(v) { for (let i = 0; i < v.length; i += 3) { const l = Math.hypot(v[i], v[i + 1], v[i + 2]) || 1; v[i] /= l; v[i + 1] /= l; v[i + 2] /= l; } return v; }

export function compact(m) {
  const n = m.pos.length / 3, map = new Int32Array(n).fill(-1); let c = 0; const idx = new Uint32Array(m.idx.length);
  for (let i = 0; i < idx.length; i++) { const v = m.idx[i]; if (map[v] < 0) map[v] = c++; idx[i] = map[v]; }
  const out = { ...m, idx };
  for (const k of ['pos', 'nor', 'fibre', 'extra', 'rgb']) { const a = m[k]; if (!a) continue; const s = a.length / n, b = new Float32Array(c * s); for (let v = 0; v < n; v++) if (map[v] >= 0) for (let d = 0; d < s; d++) b[map[v] * s + d] = a[v * s + d]; out[k] = b; }
  return out;
}
export function simplify(m, tris, err = 0.03) {
  if (m.idx.length / 3 <= tris) return compact(m);
  const [idx] = MeshoptSimplifier.simplify(m.idx, m.pos, 3, Math.max(4, Math.floor(tris)) * 3, err, []);
  return compact({ ...m, idx: Uint32Array.from(idx) });
}
// Same, but keeps the borders between coat colours crisp.
export function simplifyCoat(m, tris, err) { if (m.idx.length / 3 <= tris) return compact(m); const n = m.pos.length / 3, a = new Float32Array(n * 5), E = m.extra.length / n; for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) a[i * 5 + k] = m.rgb && k > 1 ? m.rgb[i * 3 + k - 2] : m.extra[i * E + k]; const [idx] = MeshoptSimplifier.simplifyWithAttributes(m.idx, m.pos, 3, a, 5, m.rgb ? [.05, .08, .12, .12, .12] : [.06, .10, .07, .10, .10], null, Math.floor(tris) * 3, err, []); return compact({ ...m, idx: Uint32Array.from(idx) }); }
export function computeNormals(m) {
  const { pos, idx } = m, nor = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) { const v = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const ux = pos[v[1]] - pos[v[0]], uy = pos[v[1] + 1] - pos[v[0] + 1], uz = pos[v[1] + 2] - pos[v[0] + 2], wx = pos[v[2]] - pos[v[0]], wy = pos[v[2] + 1] - pos[v[0] + 1], wz = pos[v[2] + 2] - pos[v[0] + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const k of v) { nor[k] += nx; nor[k + 1] += ny; nor[k + 2] += nz; } }
  m.nor = normalizeAll(nor); return m;
}
export function neighbours(m) {
  const n = m.pos.length / 3, deg = new Uint32Array(n + 1), { idx } = m;
  for (let i = 0; i < idx.length; i++) deg[idx[i] + 1] += 2; for (let i = 0; i < n; i++) deg[i + 1] += deg[i];
  const adj = new Uint32Array(deg[n]), at = deg.slice();
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = idx[t + k]; adj[at[a]++] = idx[t + (k + 1) % 3]; adj[at[a]++] = idx[t + (k + 2) % 3]; }
  return { start: deg, adj };
}
// Smooth a mesh. mask (0..1 per vertex) limits where. Taubin steps keep the volume.
export function relax(m, iters, mask, lambda = 0.5, mu = -0.53) {
  const nb = neighbours(m), n = m.pos.length / 3; let p = m.pos, q = new Float32Array(p.length);
  for (let it = 0; it < iters; it++) for (const l of (mu ? [lambda, mu] : [lambda])) {
    for (let i = 0; i < n; i++) { const s = nb.start[i], e = nb.start[i + 1], w = (mask ? mask[i] : 1) * l; let x = 0, y = 0, z = 0;
      for (let k = s; k < e; k++) { const j = nb.adj[k] * 3; x += p[j]; y += p[j + 1]; z += p[j + 2]; } const c = e - s || 1;
      q[i * 3] = p[i * 3] + (x / c - p[i * 3]) * w; q[i * 3 + 1] = p[i * 3 + 1] + (y / c - p[i * 3 + 1]) * w; q[i * 3 + 2] = p[i * 3 + 2] + (z / c - p[i * 3 + 2]) * w; }
    [p, q] = [q, p]; }
  m.pos = Float32Array.from(p); return m;
}

export function merge(parts) {
  let v = 0, t = 0; for (const p of parts) { v += p.pos.length / 3; t += p.idx.length; }
  const pos = new Float32Array(v * 3), nor = new Float32Array(v * 3), idx = new Uint32Array(t), part = new Uint16Array(v); let vo = 0, to = 0;
  parts.forEach((p, i) => { pos.set(p.pos, vo * 3); nor.set(p.nor, vo * 3); for (let k = 0; k < p.idx.length; k++) idx[to + k] = p.idx[k] + vo; part.fill(p.partIndex ?? i, vo, vo + p.pos.length / 3); vo += p.pos.length / 3; to += p.idx.length; });
  return { pos, nor, idx, part };
}

// ---------- ray casting ----------
export function buildBVH(pos, idx, shared = false) {
  const n = idx.length / 3, F = (k) => new Float32Array(shared ? new SharedArrayBuffer(k * 4) : k), I = (k) => new Int32Array(shared ? new SharedArrayBuffer(k * 4) : k);
  const cen = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), order = I(n);
  for (let t = 0; t < n; t++) { order[t] = t; for (let d = 0; d < 3; d++) { const a = pos[idx[t * 3] * 3 + d], b = pos[idx[t * 3 + 1] * 3 + d], c = pos[idx[t * 3 + 2] * 3 + d]; lo[t * 3 + d] = Math.min(a, b, c); hi[t * 3 + d] = Math.max(a, b, c); cen[t * 3 + d] = (lo[t * 3 + d] + hi[t * 3 + d]) / 2; } }
  const box = F(n * 2 * 6 + 12), kids = I(n * 2 * 2 + 4); let used = 1; const stack = [[0, 0, n]];
  while (stack.length) { const [ni, s, e] = stack.pop(); const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], cb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = s; i < e; i++) { const t = order[i] * 3; for (let d = 0; d < 3; d++) { if (lo[t + d] < b[d]) b[d] = lo[t + d]; if (hi[t + d] > b[d + 3]) b[d + 3] = hi[t + d]; if (cen[t + d] < cb[d]) cb[d] = cen[t + d]; if (cen[t + d] > cb[d + 3]) cb[d + 3] = cen[t + d]; } }
    for (let d = 0; d < 6; d++) box[ni * 6 + d] = b[d];
    const ext = [cb[3] - cb[0], cb[4] - cb[1], cb[5] - cb[2]], ax = ext[0] > ext[1] ? (ext[0] > ext[2] ? 0 : 2) : (ext[1] > ext[2] ? 1 : 2);
    if (e - s <= 4 || ext[ax] < 1e-12) { kids[ni * 2] = -(s + 1); kids[ni * 2 + 1] = e - s; continue; }
    const B = 12, cnt = new Array(B).fill(0), bl = Array.from({ length: B }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]), k = B / ext[ax] * 0.9999;
    for (let i = s; i < e; i++) { const t = order[i] * 3, bi = Math.floor((cen[t + ax] - cb[ax]) * k); cnt[bi]++; const q = bl[bi]; for (let d = 0; d < 3; d++) { if (lo[t + d] < q[d]) q[d] = lo[t + d]; if (hi[t + d] > q[d + 3]) q[d + 3] = hi[t + d]; } }
    const area = (q) => { const x = q[3] - q[0], y = q[4] - q[1], z = q[5] - q[2]; return x < 0 ? 0 : x * y + y * z + z * x; };
    let best = 1e30, cut = B / 2; const L = [], R = []; let q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], c = 0;
    const grow = (q, r) => { for (let d = 0; d < 3; d++) { q[d] = Math.min(q[d], r[d]); q[d + 3] = Math.max(q[d + 3], r[d + 3]); } };
    for (let i = 0; i < B - 1; i++) { grow(q, bl[i]); c += cnt[i]; L[i] = area(q) * c; } q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; c = 0;
    for (let i = B - 1; i > 0; i--) { grow(q, bl[i]); c += cnt[i]; R[i - 1] = area(q) * c; }
    for (let i = 0; i < B - 1; i++) if (L[i] + R[i] < best) { best = L[i] + R[i]; cut = i + 1; }
    let i = s, j = e - 1; while (i <= j) { const bi = Math.floor((cen[order[i] * 3 + ax] - cb[ax]) * k); if (bi < cut) i++; else { const t = order[i]; order[i] = order[j]; order[j] = t; j--; } }
    if (i === s || i === e) i = (s + e) >> 1;
    kids[ni * 2] = used; kids[ni * 2 + 1] = used + 1; stack.push([used, s, i], [used + 1, i, e]); used += 2; }
  const tri = F(n * 9);
  for (let i = 0; i < n; i++) { const t = order[i] * 3, a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3; for (let d = 0; d < 3; d++) { tri[i * 9 + d] = pos[a + d]; tri[i * 9 + 3 + d] = pos[b + d] - pos[a + d]; tri[i * 9 + 6 + d] = pos[c + d] - pos[a + d]; } }
  return { box, kids, tri, order };
}
const ST = new Int32Array(128);
export function raycast(b, ox, oy, oz, dx, dy, dz, tmax) { // nearest hit distance, or tmax
  const { box, kids, tri } = b, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, best = tmax; ST[sp++] = 0;
  while (sp) { const n = ST[--sp], o = n * 6;
    let a = (box[o] - ox) * ix, c = (box[o + 3] - ox) * ix, t0 = a < c ? a : c, t1 = a < c ? c : a;
    a = (box[o + 1] - oy) * iy; c = (box[o + 4] - oy) * iy; t0 = Math.max(t0, a < c ? a : c); t1 = Math.min(t1, a < c ? c : a);
    a = (box[o + 2] - oz) * iz; c = (box[o + 5] - oz) * iz; t0 = Math.max(t0, a < c ? a : c); t1 = Math.min(t1, a < c ? c : a);
    if (t1 < 0 || t0 > t1 || t0 > best) continue;
    const k = kids[n * 2];
    if (k < 0) { const s = -k - 1, e = s + kids[n * 2 + 1];
      for (let i = s; i < e; i++) { const p = i * 9, ex = tri[p + 3], ey = tri[p + 4], ez = tri[p + 5], fx = tri[p + 6], fy = tri[p + 7], fz = tri[p + 8];
        const hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, det = ex * hx + ey * hy + ez * hz; if (det > -1e-18 && det < 1e-18) continue; const f = 1 / det;
        const sx = ox - tri[p], sy = oy - tri[p + 1], sz = oz - tri[p + 2], u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue;
        const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue;
        const t = f * (fx * qx + fy * qy + fz * qz); if (t > 0 && t < best) best = t; } }
    else { ST[sp++] = k; ST[sp++] = kids[n * 2 + 1]; } }
  return best;
}
// Soft shadowing baked per vertex: [wide, close, thickness] each 0..1
export function bakeRange(bvh, pos, nor, from, to, R, rays, out, eps, thick) {
  const dirs = []; for (let i = 0; i < rays; i++) { const u = (i + 0.5) / rays, a = i * 2.399963; const r = Math.sqrt(u); dirs.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]); }
  const Rs = R * 0.14;
  for (let v = from; v < to; v++) { const p = v * 3, nx = nor[p], ny = nor[p + 1], nz = nor[p + 2];
    const s = nz >= 0 ? 1 : -1, a = -1 / (s + nz), b = nx * ny * a, tx = 1 + s * nx * nx * a, ty = s * b, tz = -s * nx, bx = b, by = s + ny * ny * a, bz = -ny;
    const h = ((Math.imul(v, 2654435761) >>> 0) / 4294967296) * 6.2832, ch = Math.cos(h), sh = Math.sin(h);
    const ox = pos[p] + nx * eps, oy = pos[p + 1] + ny * eps, oz = pos[p + 2] + nz * eps; let wide = 0, close = 0;
    for (const d of dirs) { const x = d[0] * ch - d[1] * sh, y = d[0] * sh + d[1] * ch, z = d[2];
      const t = raycast(bvh, ox, oy, oz, tx * x + bx * y + nx * z, ty * x + by * y + ny * z, tz * x + bz * y + nz * z, R);
      if (t < R) { const f = 1 - t / R; wide += Math.sqrt(f); if (t < Rs) close += 1 - t / Rs; } }
    out[p] = 1 - wide / rays; out[p + 1] = 1 - close / rays;
    if (thick) { let sum = 0; for (let i = 0; i < 12; i++) { const d = dirs[i * 3 % rays], z = -(0.6 + 0.4 * d[2]), l = 1 / Math.hypot(d[0] * .6, d[1] * .6, z), x = d[0] * .6 * l, y = d[1] * .6 * l, w = z * l;
      sum += raycast(bvh, pos[p] - nx * eps, pos[p + 1] - ny * eps, pos[p + 2] - nz * eps, tx * x + bx * y + nx * w, ty * x + by * y + ny * w, tz * x + bz * y + nz * w, thick); } out[p + 2] = sum / 12 / thick; } }
}

// ---------- voxels ----------
export class Grid {
  constructor(lo, hi, h) { this.lo = lo; this.h = h; this.n = [0, 1, 2].map(d => Math.ceil((hi[d] - lo[d]) / h) + 1); this.size = this.n[0] * this.n[1] * this.n[2]; }
  at(i, j, k) { return i + this.n[0] * (j + this.n[1] * k); }
  // Fill the inside of a closed mesh.
  solid(m, out, val = 1) {
    const [nx, ny, nz] = this.n, { lo, h } = this, cols = new Map(), { pos, idx } = m;
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ax = (pos[a] - lo[0]) / h, ay = (pos[a + 1] - lo[1]) / h, az = (pos[a + 2] - lo[2]) / h, bx = (pos[b] - lo[0]) / h, by = (pos[b + 1] - lo[1]) / h, bz = (pos[b + 2] - lo[2]) / h, cx = (pos[c] - lo[0]) / h, cy = (pos[c + 1] - lo[1]) / h, cz = (pos[c + 2] - lo[2]) / h;
      const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(det) < 1e-12) continue;
      for (let j = Math.max(0, Math.ceil(Math.min(ay, by, cy) - .01)); j <= Math.min(ny - 1, Math.max(ay, by, cy) + .01); j++) for (let i = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .01)); i <= Math.min(nx - 1, Math.max(ax, bx, cx) + .01); i++) {
        const x = i + 1.3e-4, y = j + 2.7e-4, u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / det, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / det; if (u < 0 || v < 0 || u + v > 1) continue;
        const key = i + j * nx; let l = cols.get(key); if (!l) cols.set(key, l = []); l.push(az + u * (bz - az) + v * (cz - az)); } }
    for (const [key, l] of cols) { l.sort((a, b) => a - b); for (let q = 0; q + 1 < l.length; q += 2) for (let k = Math.max(0, Math.ceil(l[q])); k <= Math.min(nz - 1, l[q + 1]); k++) out[key + nx * ny * k] = val; }
  }
  // Mark voxels touched by the surface.
  shell(m, out, val = 1) {
    const { pos, idx } = m, { lo, h } = this;
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, L = Math.max(Math.hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]), Math.hypot(pos[a] - pos[c], pos[a + 1] - pos[c + 1], pos[a + 2] - pos[c + 2]), Math.hypot(pos[c] - pos[b], pos[c + 1] - pos[b + 1], pos[c + 2] - pos[b + 2])), s = Math.max(1, Math.ceil(L / h * 1.6));
      for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) { const u = i / s, v = j / s, w = 1 - u - v; const g = [0, 1, 2].map(d => Math.round((pos[a + d] * w + pos[b + d] * u + pos[c + d] * v - lo[d]) / h)); if (g.every((x, d) => x >= 0 && x < this.n[d])) out[this.at(...g)] = val; } }
  }
  // Distance (in voxels, city-block-ish 3-4-5 chamfer) from marked cells.
  distance(mask) {
    const [nx, ny, nz] = this.n, D = new Float32Array(this.size).fill(1e6); for (let i = 0; i < D.length; i++) if (mask[i]) D[i] = 0; const off = [];
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (k < 0 || (k === 0 && (j < 0 || (j === 0 && i < 0)))) off.push([i, j, k, Math.hypot(i, j, k)]); }
    const pass = (s) => { for (let a = 0; a < nz; a++) for (let b = 0; b < ny; b++) for (let c = 0; c < nx; c++) { const k = s > 0 ? a : nz - 1 - a, j = s > 0 ? b : ny - 1 - b, i = s > 0 ? c : nx - 1 - c, q = this.at(i, j, k); let best = D[q];
      for (const o of off) { const x = i + o[0] * s, y = j + o[1] * s, z = k + o[2] * s; if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue; const v = D[this.at(x, y, z)] + o[3]; if (v < best) best = v; } D[q] = best; } };
    pass(1); pass(-1); return D;
  }
  blur(f, times = 1) { const [nx, ny, nz] = this.n, st = [1, nx, nx * ny]; let a = Float32Array.from(f), b = new Float32Array(a.length);
    for (let t = 0; t < times; t++) for (let d = 0; d < 3; d++) { const s = st[d], n = this.n[d]; for (let i = 0; i < a.length; i++) { const c = Math.floor(i / s) % n, l = c > 0 ? a[i - s] : 0, r = c < n - 1 ? a[i + s] : 0; b[i] = l * .25 + a[i] * .5 + r * .25; } [a, b] = [b, a]; } return a; }
  // Smooth closed surface where f crosses iso.
  surface(f, iso = 0.5) {
    const [nx, ny, nz] = this.n, vid = new Int32Array(this.size).fill(-1), P = [], I = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], g = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0; for (let c = 0; c < 8; c++) { g[c] = f[this.at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] - iso; if (g[c] > 0) m |= 1 << c; } if (m === 0 || m === 255) continue;
      let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) { if ((g[a] > 0) === (g[b] > 0)) continue; const t = g[a] / (g[a] - g[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
      vid[this.at(i, j, k)] = P.length / 3; P.push(this.lo[0] + (i + x / n) * this.h, this.lo[1] + (j + y / n) * this.h, this.lo[2] + (k + z / n) * this.h); }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = f[this.at(i, j, k)] > iso;
      if (s !== f[this.at(i + 1, j, k)] > iso) quad(vid[this.at(i, j - 1, k - 1)], vid[this.at(i, j, k - 1)], vid[this.at(i, j, k)], vid[this.at(i, j - 1, k)], !s);
      if (s !== f[this.at(i, j + 1, k)] > iso) quad(vid[this.at(i - 1, j, k - 1)], vid[this.at(i - 1, j, k)], vid[this.at(i, j, k)], vid[this.at(i, j, k - 1)], !s);
      if (s !== f[this.at(i, j, k + 1)] > iso) quad(vid[this.at(i - 1, j - 1, k)], vid[this.at(i, j - 1, k)], vid[this.at(i, j, k)], vid[this.at(i - 1, j, k)], !s); }
    return { pos: Float32Array.from(P), nor: new Float32Array(P.length), idx: Uint32Array.from(I) };
  }
}

// ---------- distance along the surface ----------
export function geodesic(m, seeds) {
  const nb = neighbours(m), n = m.pos.length / 3, D = new Float32Array(n).fill(1e9), heap = [], P = m.pos;
  const push = (d, v) => { let i = heap.length; heap.push([d, v]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= d) break; heap[i] = heap[p]; i = p; } heap[i] = [d, v]; };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
  for (const s of seeds) { D[s] = 0; push(0, s); }
  while (heap.length) { const [d, v] = pop(); if (d > D[v]) continue; for (let k = nb.start[v]; k < nb.start[v + 1]; k++) { const w = nb.adj[k], e = Math.fround(d + Math.hypot(P[v * 3] - P[w * 3], P[v * 3 + 1] - P[w * 3 + 1], P[v * 3 + 2] - P[w * 3 + 2])); if (e < D[w]) { D[w] = e; push(e, w); } } }
  return { D, nb };
}
export function smoothField(f, comps, nb, iters) { const n = f.length / comps; let a = f, b = new Float32Array(f.length);
  for (let t = 0; t < iters; t++) { for (let i = 0; i < n; i++) { const s = nb.start[i], e = nb.start[i + 1]; for (let d = 0; d < comps; d++) { let x = a[i * comps + d] * 2; for (let k = s; k < e; k++) x += a[nb.adj[k] * comps + d]; b[i * comps + d] = x / (e - s + 2); } } [a, b] = [b, a]; } return Float32Array.from(a); }
export function gradient(m, f) { const { pos: P, idx } = m, g = new Float32Array(P.length);
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2], e1 = [0, 1, 2].map(d => P[b * 3 + d] - P[a * 3 + d]), e2 = [0, 1, 2].map(d => P[c * 3 + d] - P[a * 3 + d]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], A = n[0] ** 2 + n[1] ** 2 + n[2] ** 2; if (A < 1e-24) continue; const u = f[b] - f[a], v = f[c] - f[a];
    const cr = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], p = cr(e2, n), q = cr(n, e1);
    for (let d = 0; d < 3; d++) { const s = (u * p[d] + v * q[d]) / Math.sqrt(A); g[a * 3 + d] += s; g[b * 3 + d] += s; g[c * 3 + d] += s; } }
  return normalizeAll(g); }
export function pca(pos) { const n = pos.length / 3, c = [0, 0, 0]; for (let i = 0; i < pos.length; i++) c[i % 3] += pos[i] / n; const M = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) { const x = pos[i * 3] - c[0], y = pos[i * 3 + 1] - c[1], z = pos[i * 3 + 2] - c[2]; M[0] += x * x; M[1] += x * y; M[2] += x * z; M[3] += y * y; M[4] += y * z; M[5] += z * z; }
  let v = [M[0] + 1e-9, M[3] * .9 + 1e-9, M[5] * 1.1 + 1e-9]; for (let i = 0; i < 60; i++) { const w = [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[1] * v[0] + M[3] * v[1] + M[4] * v[2], M[2] * v[0] + M[4] * v[1] + M[5] * v[2]], l = Math.hypot(...w) || 1; v = w.map(x => x / l); }
  return { c, axis: v }; }

// ---------- open edges ----------
// Every open loop of a mesh as an ordered ring of directed edges [a, b].
export function loops(m) { const E = new Map(), { idx } = m; for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = idx[t + k], b = idx[t + (k + 1) % 3], q = a < b ? a * 4194304 + b : b * 4194304 + a; E.set(q, E.has(q) ? null : [a, b]); }
  const at = new Map(), left = new Set(); for (const e of E.values()) if (e) { left.add(e); for (const v of e) (at.get(v) || at.set(v, []).get(v)).push(e); }
  const out = []; for (const e of left) { const ring = [e]; left.delete(e); for (let i = 0; i < ring.length; i++) for (const v of ring[i]) for (const f of at.get(v)) if (left.has(f)) { left.delete(f); ring.push(f); } const vs = [...new Set(ring.flat())], c = [0, 1, 2].map(d => vs.reduce((s, v) => s + m.pos[v * 3 + d], 0) / vs.length), r = Math.max(...vs.map(v => Math.hypot(m.pos[v * 3] - c[0], m.pos[v * 3 + 1] - c[1], m.pos[v * 3 + 2] - c[2]))); out.push({ edges: ring, c, r }); }
  return out; }
// Lids over open loops: a simple fan towards a middle point. The caller smooths the patch afterwards.
export function capLoops(m, list) { if (!list.length) return m; const P = Array.from(m.pos), N = Array.from(m.nor), I = Array.from(m.idx); for (const h of list) { const n = [0, 0, 0]; for (const [a] of h.edges) for (let d = 0; d < 3; d++) n[d] += m.nor[a * 3 + d]; const l = Math.hypot(...n) || 1, v = P.length / 3; P.push(...h.c); N.push(...n.map(x => x / l)); for (const [a, b] of h.edges) I.push(b, a, v); } return { ...m, pos: Float32Array.from(P), nor: Float32Array.from(N), idx: Uint32Array.from(I) }; }
// Pull open ends further along a direction, so that a horn is rooted in the head.
export function growEnds(m, dir, len, steps = 3) { const P = Array.from(m.pos), N = Array.from(m.nor), I = Array.from(m.idx); for (const h of loops(m)) { const map = new Map(), at = (v, k) => { if (!k) return v; const q = v + '_' + k; let i = map.get(q); if (i == null) { i = P.length / 3; const t = k / steps * len; for (let d = 0; d < 3; d++) P.push(m.pos[v * 3 + d] + dir[d] * t); N.push(m.nor[v * 3], m.nor[v * 3 + 1], m.nor[v * 3 + 2]); map.set(q, i); } return i; }; for (const [a, b] of h.edges) for (let k = 0; k < steps; k++) { const x = at(a, k), y = at(b, k), z = at(a, k + 1), w = at(b, k + 1); I.push(y, x, z, y, z, w); } } return { ...m, pos: Float32Array.from(P), nor: Float32Array.from(N), idx: Uint32Array.from(I) }; }
