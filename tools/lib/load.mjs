// Reads the source models into plain arrays: one entry per bone, muscle or organ.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptDecoder } from 'meshoptimizer';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const RAW = path.join(ROOT, 'raw');
const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const norm = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

function nodeMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    t[0], t[1], t[2], 1];
}

export async function loadGLB(file) {
  await MeshoptDecoder.ready;
  const b = fs.readFileSync(file);
  if (b.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a GLB: ' + file);
  const jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(20 + jl + 8);
  const views = j.bufferViews.map(v => {
    const e = v.extensions?.EXT_meshopt_compression;
    if (!e) return { data: bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), stride: v.byteStride };
    const out = new Uint8Array(e.count * e.byteStride);
    MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset || 0, (e.byteOffset || 0) + e.byteLength), e.mode, e.filter);
    return { data: out, stride: e.byteStride };
  });
  const read = (i) => {
    const a = j.accessors[i], n = NC[a.type], T = CT[a.componentType], sz = T.BYTES_PER_ELEMENT;
    const v = views[a.bufferView], st = v.stride || n * sz, off = a.byteOffset || 0;
    const dv = new DataView(v.data.buffer, v.data.byteOffset, v.data.byteLength);
    const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
    const k = a.normalized ? 1 / norm[a.componentType] : 1;
    const out = a.componentType === 5125 || (a.type === 'SCALAR' && !a.normalized) ? new Uint32Array(a.count * n) : new Float32Array(a.count * n);
    for (let c = 0; c < a.count; c++) for (let d = 0; d < n; d++) out[c * n + d] = dv[get](off + c * st + d * sz, true) * k;
    return { out, n };
  };
  const parts = [];
  const walk = (ni, parent) => {
    const n = j.nodes[ni], m = mul(parent, nodeMatrix(n));
    if (n.mesh != null) for (const p of j.meshes[n.mesh].primitives) {
      const P = read(p.attributes.POSITION).out, N = p.attributes.NORMAL != null ? read(p.attributes.NORMAL).out : flat(P, p.indices != null ? read(p.indices).out : null), T = p.attributes.TEXCOORD_0 != null ? read(p.attributes.TEXCOORD_0).out : null;
      const C = p.attributes.COLOR_0 != null ? read(p.attributes.COLOR_0) : null;
      const F = p.attributes._FIBRE != null ? read(p.attributes._FIBRE) : null;
      const pos = new Float32Array(P.length), nor = new Float32Array(N.length);
      for (let i = 0; i < P.length; i += 3) {
        const [x, y, z] = [P[i], P[i + 1], P[i + 2]];
        pos[i] = m[0] * x + m[4] * y + m[8] * z + m[12]; pos[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; pos[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        const [a, b2, c] = [N[i], N[i + 1], N[i + 2]];
        let nx = m[0] * a + m[4] * b2 + m[8] * c, ny = m[1] * a + m[5] * b2 + m[9] * c, nz = m[2] * a + m[6] * b2 + m[10] * c;
        const l = Math.hypot(nx, ny, nz) || 1; nor[i] = nx / l; nor[i + 1] = ny / l; nor[i + 2] = nz / l;
      }
      let col = null; if (C) { col = new Float32Array(P.length); for (let i = 0; i < P.length / 3; i++) for (let d = 0; d < 3; d++) col[i * 3 + d] = C.out[i * C.n + d]; }
      const mat = j.materials?.[p.material];
      parts.push({ name: n.name, pos, nor, col, fibre: F && F.out, fibreN: F && F.n, idx: p.indices != null ? Uint32Array.from(read(p.indices).out) : Uint32Array.from({ length: P.length / 3 }, (_, i) => i), base: mat?.pbrMetallicRoughness?.baseColorFactor, uv: T, img: picture(j, views, mat), mat: mat?.name });
    }
    (n.children || []).forEach(c => walk(c, m));
  };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  (j.scenes[j.scene || 0].nodes).forEach(r => walk(r, I));
  return parts;
}
// Normals for models that come without them.
function flat(P, I) { const N = new Float32Array(P.length), n = I ? I.length : P.length / 3; for (let t = 0; t < n; t += 3) { const [a, b, c] = [0, 1, 2].map(k => (I ? I[t + k] : t + k) * 3), u = [0, 1, 2].map(d => P[b + d] - P[a + d]), v = [0, 1, 2].map(d => P[c + d] - P[a + d]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let d = 0; d < 3; d++) N[q + d] += x[d]; } return N; }
// The colour picture of a material: raw bytes and how the model addresses it.
function picture(j, views, mat) { const t = mat?.pbrMetallicRoughness?.baseColorTexture ?? mat?.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture; if (!t) return null; const tex = j.textures[t.index], src = tex.source ?? tex.extensions?.EXT_texture_webp?.source, im = j.images[src]; return { id: src, mime: im.mimeType, data: im.bufferView != null ? views[im.bufferView].data : null, xf: t.extensions?.KHR_texture_transform }; }
function mul(a, b) { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; }

export function loadHuman() {
  const dir = path.join(RAW, 'human-atlas'), j = JSON.parse(fs.readFileSync(path.join(dir, 'atlas.json')));
  const bufs = new Map();
  return j.parts.map(p => {
    if (!bufs.has(p.chunk)) bufs.set(p.chunk, fs.readFileSync(path.join(dir, `body-${p.chunk}.bin`)));
    const b = bufs.get(p.chunk), o = b.byteOffset, n = p.vertexCount;
    const pos = new Float32Array(b.buffer.slice(o + p.positions, o + p.positions + n * 12));
    const n16 = new Int16Array(b.buffer.slice(o + p.normals, o + p.normals + n * 6)), nor = Float32Array.from(n16, v => v / 32767);
    const idx = new Uint32Array(b.buffer.slice(o + p.indices, o + p.indices + p.indexCount * 4));
    return { name: p.name, id: p.id, system: p.system, pos, nor, idx, bounds: p.bounds };
  });
}
export const bbox = (pos) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i += 3) for (let d = 0; d < 3; d++) { a[d] = Math.min(a[d], pos[i + d]); b[d] = Math.max(b[d], pos[i + d]); } return [a, b]; };
