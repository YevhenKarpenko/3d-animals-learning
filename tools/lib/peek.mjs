// Tiny software renderer for looking at geometry without a browser.
import fs from 'node:fs'; import zlib from 'node:zlib';
export function png(file, w, h, rgb) { const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = b => { let c = ~0 >>> 0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2; fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 4 })), chunk('IEND', Buffer.alloc(0))])); }
// tiles: [{meshes:[{pos,nor,idx,color,vcol}], yaw, pitch, box:[lo,hi]?}]
export function sheet(file, tiles, cols, W, H) { const rows = Math.ceil(tiles.length / cols), out = new Uint8Array(W * cols * H * rows * 3).fill(238);
  tiles.forEach((t, ti) => { const cy = Math.cos(t.yaw || 0), sy = Math.sin(t.yaw || 0), cp = Math.cos(t.pitch || 0), sp = Math.sin(t.pitch || 0), z = new Float32Array(W * H).fill(-1e9);
    const rot = (x, y, w) => { const a = cy * x + sy * w, b = -sy * x + cy * w; return [a, cp * y - sp * b, sp * y + cp * b]; };
    let lo = [1e9, 1e9], hi = [-1e9, -1e9]; const box = t.box; if (box) { for (let c = 0; c < 8; c++) { const p = rot(box[c & 1][0], box[c >> 1 & 1][1], box[c >> 2][2]); for (let d = 0; d < 2; d++) { lo[d] = Math.min(lo[d], p[d]); hi[d] = Math.max(hi[d], p[d]); } } } else for (const m of t.meshes) for (let i = 0; i < m.pos.length; i += 3) { const p = rot(m.pos[i], m.pos[i + 1], m.pos[i + 2]); for (let d = 0; d < 2; d++) { lo[d] = Math.min(lo[d], p[d]); hi[d] = Math.max(hi[d], p[d]); } }
    const s = Math.min(W / (hi[0] - lo[0]), H / (hi[1] - lo[1])) * .95, mx = (lo[0] + hi[0]) / 2, my = (lo[1] + hi[1]) / 2, ox = (ti % cols) * W, oy = Math.floor(ti / cols) * H;
    for (const m of t.meshes) { const n = m.pos.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), S = new Float32Array(n);
      for (let i = 0; i < n; i++) { const p = rot(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]); X[i] = (p[0] - mx) * s + W / 2; Y[i] = H / 2 - (p[1] - my) * s; Z[i] = p[2]; const q = rot(m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]); S[i] = .25 + .75 * Math.max(0, q[0] * -.35 + q[1] * .5 + q[2] * .79); }
      const base = m.color || [200, 190, 175];
      for (let k = 0; k < m.idx.length; k += 3) { const a = m.idx[k], b = m.idx[k + 1], c = m.idx[k + 2], det = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (Math.abs(det) < 1e-9) continue;
        for (let y = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[c]))); y <= Math.min(H - 1, Math.max(Y[a], Y[b], Y[c])); y++) for (let x = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[c]))); x <= Math.min(W - 1, Math.max(X[a], X[b], X[c])); x++) { const u = ((x - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (y - Y[a])) / det, v = ((X[b] - X[a]) * (y - Y[a]) - (x - X[a]) * (Y[b] - Y[a])) / det; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
          const d = Z[a] + u * (Z[b] - Z[a]) + v * (Z[c] - Z[a]), q = y * W + x; if (d <= z[q]) continue; z[q] = d; const w = 1 - u - v, sh = S[a] * w + S[b] * u + S[c] * v, o = ((oy + y) * W * cols + ox + x) * 3;
          for (let e = 0; e < 3; e++) out[o + e] = Math.min(255, (m.vcol ? m.vcol[a * 3 + e] * w + m.vcol[b * 3 + e] * u + m.vcol[c * 3 + e] * v : base[e]) * sh); } } } });
  png(file, W * cols, H * rows, out); }
