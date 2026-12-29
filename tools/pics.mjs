// Puts the small pictures into js/pics.js, so that they are there at once and cannot fail to load later. node pics.mjs
import fs from 'node:fs';
const d = new URL('../site/img/', import.meta.url), o = {}; for (const f of fs.readdirSync(d).filter(f => /^(face|skull|arm)-\w+\.webp$/.test(f)).sort()) { const [k, s] = f.slice(0, -5).split('-'); (o[k] ??= {})[s] = 'data:image/webp;base64,' + fs.readFileSync(new URL(f, d)).toString('base64'); }
fs.writeFileSync(new URL('../js/pics.js', d), `// The small pictures. Made by tools/pics.mjs from img/*.webp.\nexport const PICS = ${JSON.stringify(o, null, 1)};\n`); console.log(Object.entries(o).map(([k, v]) => k + ' ' + Object.keys(v).length).join(', '), fs.statSync(new URL('../js/pics.js', d)).size);
