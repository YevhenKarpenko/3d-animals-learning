// Cleans a recording before it is played: one channel, no rumble, soft edges, even loudness.
// hp: cut below this many hertz. drive: adds overtones, so that a low heartbeat can be heard from a phone. rms: loudness we aim for.
export const CLIPS = { meow: { hp: 180 }, purr: { hp: 28, drive: 1.2, fade: .5, rms: .2 }, bark: { hp: 120 }, howl: { hp: 150, fade: .12 }, neigh: { hp: 150, fade: .12 }, snort: { hp: 90, fade: .14 }, moo: { hp: 60, fade: .12 }, moo2: { hp: 60, fade: .12 }, lub: { file: 'beat', from: .09, to: .40, hp: 40, drive: 2.6, fade: .12, rms: .3 }, dub: { file: 'beat', from: .42, to: .80, hp: 40, drive: 2.2, fade: .12, rms: .24 },
  croak: { ext: 'wav', hp: 120, fade: .1 }, bubbles: { ext: 'wav', hp: 150, fade: .1, rms: .13 }, rumble: { ext: 'wav', hp: 34, drive: 1.6, fade: .3, rms: .22 }, trumpet: { ext: 'wav', hp: 200, fade: .08, rms: .14 }, giggle: { ext: 'wav', hp: 110, fade: .12 } };
export function shape(chan, sr, { from = 0, to = 1e9, hp = 60, drive = 0, fade = .06, rms = .17 } = {}) {
  const L = chan[0].length, a = Math.min(L, Math.floor(from * sr)), z = Math.min(L, Math.ceil(to * sr)); let x = new Float32Array(z - a), top = 0;
  for (const c of chan) for (let i = a; i < z; i++) x[i - a] += c[i] / chan.length;
  // two gentle filters against rumble
  const w = 2 * Math.PI * hp / sr, q = Math.sin(w) / 1.414, k = Math.cos(w), b0 = (1 + k) / 2 / (1 + q), a1 = -2 * k / (1 + q), a2 = (1 - q) / (1 + q);
  for (let n = 0; n < 2; n++) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * (v - 2 * x1 + x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } }
  for (const v of x) top = Math.max(top, Math.abs(v)); if (!top) return x;
  if (drive) { const g = drive / top, m = Math.tanh(drive); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g) / m; top = 1; }
  // silence at both ends goes away
  let i0 = 0, i1 = x.length - 1; while (i0 < i1 && Math.abs(x[i0]) < top * .03) i0++; while (i1 > i0 && Math.abs(x[i1]) < top * .012) i1--; x = x.slice(Math.max(0, i0 - Math.floor(sr * .012)), i1 + 1);
  const n = x.length, up = Math.min(n, Math.floor(sr * Math.min(.012, fade))), dn = Math.min(n, Math.floor(sr * fade)); for (let i = 0; i < up; i++) x[i] *= i / up; for (let i = 0; i < dn; i++) x[n - 1 - i] *= Math.sin(i / dn * Math.PI / 2);
  // loudness of the louder half, with a soft ceiling
  const e = [], st = Math.floor(sr / 50); for (let i = 0; i < n; i += st) { let s = 0, c = 0; for (let j = i; j < Math.min(n, i + st); j++) { s += x[j] * x[j]; c++; } e.push(s / c); } e.sort((p, r) => r - p); const h = Math.ceil(e.length / 2), loud = Math.sqrt(e.slice(0, h).reduce((p, r) => p + r, 0) / h), g = rms / (loud || 1);
  for (let i = 0; i < n; i++) { const v = x[i] * g, m = Math.abs(v); x[i] = m < .6 ? v : Math.sign(v) * (.6 + .36 * Math.tanh((m - .6) / .36)); } return x;
}
