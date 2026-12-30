// The downloaded bodies of the newer species, turned and scaled to one frame: metres, facing -Z, feet on y = 0, the animal's left is -X.
import path from 'node:path'; import { loadGLB, RAW } from './load.mjs'; import { merge, bounds, weld, computeNormals } from './mesh.mjs';
export const FRAMES = {
  'frog-skin': { from: 'frog-penwell', pick: /Main/, yaw: 180, k: .1 / 337, foot: 4.378 }, 'frog-eyes': { from: 'frog-penwell', pick: /Eyes/, yaw: 180, k: .1 / 337, foot: 4.378 }, 'frog-bones': { from: 'frog-bones', yaw: 180, k: .001 },
  'fish-skin': { from: 'goldfish-sekinger', yaw: -90, k: .16 / .061, foot: -.02478, mid: [0, 0, .000686] },
  'trex-skin': { from: 'trex-ktk', yaw: 180, k: 12 / 566.5, foot: 910.798, mid: [0, 0, 105] }, 'trex-bones': { from: 'trex-bones', yaw: 148.6, k: 1.3 },
  'penguin-skin': { from: 'penguin-porsiel', yaw: 0, k: 1.1 / .754, foot: -.3935, mid: [.048, 0, -.257] },
};
export async function frame(name, o = {}) { const f = { ...FRAMES[name], ...o }, P = (await loadGLB(path.join(RAW, 'new', f.from, 'model.glb'))).filter(p => !f.pick || f.pick.test(p.name)), a = f.yaw * Math.PI / 180, C = Math.cos(a), S = Math.sin(a);
  for (const p of P) for (const q of ['pos', 'nor']) for (let i = 0; i < p[q].length; i += 3) { let x = p[q][i], y = p[q][i + 1], z = p[q][i + 2]; if (q === 'pos') { x -= f.mid?.[0] || 0; y -= f.foot || 0; z -= f.mid?.[2] || 0; } const X = C * x + S * z, Z = -S * x + C * z, k = q === 'pos' ? f.k : 1; p[q][i] = X * k; p[q][i + 1] = y * k; p[q][i + 2] = Z * k; }
  return P; }
export const closed = (P, L) => { let m = weld(merge(P.map(p => ({ pos: p.pos, nor: p.nor, idx: p.idx }))), L * 2e-6); return { pos: m.pos, nor: computeNormals(m).nor, idx: m.idx }; };
