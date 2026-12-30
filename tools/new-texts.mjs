// Turns text/new-*.mjs (path: [Ukrainian, English, German]) into js/text/more-{uk,en,de}.js. node new-texts.mjs
import fs from 'node:fs';
const src = new URL('./text/', import.meta.url), all = {};
for (const f of fs.readdirSync(src).filter(f => /^new-\d+\.mjs$/.test(f)).sort()) for (const [k, v] of Object.entries((await import(new URL(f, src))).default)) { if (all[k]) console.log('twice', k); if (v.length !== 3) console.log('not three', k); all[k] = v; }
['uk', 'en', 'de'].forEach((c, i) => { const rows = Object.entries(all).filter(([, v]) => v[i] != null).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v[i])},`); fs.writeFileSync(new URL(`../site/js/text/more-${c}.js`, import.meta.url), `// Words for the newer bodies. Made by tools/new-texts.mjs from tools/text/new-*.mjs.\nexport default {\n${rows.join('\n')}\n};\n`); console.log(c, rows.length); });
