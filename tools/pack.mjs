// Turns models/*.bin into text files that every visitor's browser is allowed to fetch, and writes their sizes for the progress bar.
import fs from 'node:fs'; import zlib from 'node:zlib';
const dir = new URL('../site/', import.meta.url).pathname, look = dir + 'js/look.js'; let s = fs.readFileSync(look, 'utf8');
for (const sp of (process.argv[2] ? process.argv.slice(2) : ['cat', 'dog', 'horse', 'cow', 'human', 'frog', 'fish', 'trex', 'penguin', 'yeti'].filter(sp => fs.existsSync(`${dir}models/${sp}.bin`)))) { const b = fs.readFileSync(`${dir}models/${sp}.bin`), t = JSON.stringify({ about: 'Geometry of the 3D model, meshopt, base64', data: b.toString('base64') }); fs.writeFileSync(`${dir}models/${sp}.json`, t); s = s.replace(new RegExp(`(  ${sp}: \\{ size: )\\d+`), `$1${t.length}`); console.log(sp, 'raw', b.length, 'text', t.length, 'sent', zlib.gzipSync(t).length); }
fs.writeFileSync(look, s);
