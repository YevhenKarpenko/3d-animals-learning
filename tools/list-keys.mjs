// Prints which body parts ended up in each built model.
import fs from 'node:fs';
const only = process.argv[2]; const all = {};
for (const s of ['cat','dog','horse','cow','human']) { const b = fs.readFileSync(`../site/models/${s}.bin`), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n)); if (!only) console.log(s, 'parts', h.parts.length, 'scale', h.scale.toFixed(3), 'box', h.box.join(','), 'marks', JSON.stringify(h.marks)); for (const p of h.parts) { const k = p.y + ':' + p.k; ((all[k] ??= {})[s] ??= new Set()).add((p.u || '') + (p.s ? '/' + p.s : '')); } }
for (const k of Object.keys(all).sort()) { if (only && !k.startsWith(only)) continue; const e = all[k]; console.log(k.padEnd(28), Object.entries(e).map(([s, v]) => `${s}(${v.size}${process.argv[3] ? ': ' + [...v].slice(0, 14).join(' ') : ''})`).join(' ')); }
