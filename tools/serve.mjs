// Small local web server: node serve.mjs [port]. Only this computer can reach it.
// The page loads three.js and its fonts from the internet; here they come from site/local, so the site also works offline.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site'), port = +process.argv[2] || 8801;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.bin': 'application/octet-stream', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8' };
const offline = (html) => html.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/build\//, './local/').replace(/https:\/\/fonts\.googleapis\.com\/css2[^"]*/, 'local/fonts.css').replace(/<link rel="preconnect"[^>]*>\n?/g, '');
http.createServer((q, r) => {
  let p; try { p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { r.writeHead(400).end(); return; }
  if (p !== root && !p.startsWith(root + path.sep)) { r.writeHead(403).end(); return; }
  if (p === root || p.endsWith(path.sep)) p = path.join(p, 'index.html');
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404).end('not found'); return; }
    if (p.endsWith('.html')) d = Buffer.from(offline(d.toString()));
    const h = { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store', 'content-length': d.length, 'accept-ranges': 'bytes' }, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || '');
    if (m && +m[1] < d.length) { const a = +m[1], b = m[2] ? Math.min(+m[2], d.length - 1) : d.length - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${d.length}`, 'content-length': b - a + 1 }).end(d.subarray(a, b + 1)); return; }
    r.writeHead(200, h).end(d);
  });
}).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Порт ${port} занят другой программой.` : e); process.exit(1); }).listen(port, '127.0.0.1', 512);
