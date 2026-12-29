// A small QR code maker for short links: bytes, low error correction, sizes 1 to 5 (up to 106 letters).
const CAP = [0, 19, 34, 55, 80, 108], ECC = [0, 7, 10, 15, 20, 26], EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function repair(data, n) { let g = [1]; for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((c, k) => { h[k + 1] ^= mul(c, EXP[i]); }); g = h; } const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, k) => { r[i + k] ^= mul(c, f); }); } return r.slice(data.length); }
const MASK = [(y, x) => (y + x) % 2, (y) => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + Math.floor(x / 3)) % 2, (y, x) => (y * x) % 2 + (y * x) % 3, (y, x) => ((y * x) % 2 + (y * x) % 3) % 2, (y, x) => ((y + x) % 2 + (y * x) % 3) % 2];
// How hard a pattern is to read: long runs, blocks, false corners and too much of one colour.
function trouble(m) { const n = m.length; let p = 0, dark = 0; const lines = [...m, ...m.map((_, x) => m.map(r => r[x]))]; for (const l of lines) { const s = l.join(''); for (const run of s.match(/0+|1+/g)) if (run.length > 4) p += run.length - 2; for (const c of ['10111010000', '00001011101']) for (let i = s.indexOf(c); i >= 0; i = s.indexOf(c, i + 1)) p += 40; } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += m[y][x]; if (y && x && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3; } return p + Math.floor(Math.abs(dark / n / n - .5) * 20) * 10; }
export function qr(text) {
  const b = [...new TextEncoder().encode(text)], v = CAP.findIndex(c => c >= b.length + 2); if (v < 1) return null;
  const half = [4, b.length >> 4, b.length & 15, ...b.flatMap(x => [x >> 4, x & 15]), 0], d = []; for (let i = 0; i < half.length; i += 2) d.push(half[i] << 4 | half[i + 1]); for (let i = 0; d.length < CAP[v]; i++) d.push(i % 2 ? 0x11 : 0xec); const all = [...d, ...repair(d, ECC[v])];
  const n = 17 + 4 * v, m = Array.from({ length: n }, () => Array(n).fill(0)), fix = Array.from({ length: n }, () => Array(n).fill(false)), put = (y, x, c) => { if (y >= 0 && x >= 0 && y < n && x < n) { m[y][x] = +c; fix[y][x] = true; } };
  for (const [cy, cx] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(y), Math.abs(x)); put(cy + y, cx + x, r !== 2 && r !== 4); }
  if (v > 1) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(n - 7 + y, n - 7 + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
  for (let i = 8; i < n - 8; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  const format = (k) => { let r = (8 | k) << 10; for (let i = 14; i > 9; i--) if (r >> i & 1) r ^= 0x537 << (i - 10); const f = ((8 | k) << 10 | r) ^ 0x5412; for (let i = 0; i < 15; i++) { const c = f >> i & 1; if (i < 6) put(i, 8, c); else if (i < 8) put(i + 1, 8, c); else put(n - 15 + i, 8, c); if (i < 8) put(8, n - 1 - i, c); else if (i < 9) put(8, 7, c); else put(8, 14 - i, c); } put(n - 8, 8, 1); };
  format(0); let i = 0; for (let x = n - 1; x > 0; x -= 2) { if (x === 6) x--; for (let k = 0; k < n; k++) { const y = ((x + 1) >> 1) % 2 ? k : n - 1 - k; for (const q of [x, x - 1]) if (!fix[y][q]) { m[y][q] = (all[i >> 3] ?? 0) >> (7 - (i & 7)) & 1; i++; } } }
  let best = null, low = Infinity; for (let k = 0; k < 8; k++) { format(k); const t = m.map((r, y) => r.map((c, x) => (fix[y][x] ? c : c ^ (MASK[k](y, x) === 0)))), p = trouble(t); if (p < low) { low = p; best = t; } } return best;
}
