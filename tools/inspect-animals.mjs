import path from 'node:path'; import { loadGLB, RAW, bbox } from './lib/load.mjs';
const f = v => v.map(x => x.toFixed(3)).join(','), species = process.argv.slice(2);
await Promise.all(species.map(async s => { const lines = [];
  for (const y of ['skeletal', 'visceral', 'muscular', 'integumentary']) {
    const P = await loadGLB(path.join(RAW, 'vet-atlas', `${s}-${y}.glb`)); let all = [[1e9,1e9,1e9],[-1e9,-1e9,-1e9]];
    for (const p of P) { const b = bbox(p.pos); p.b = b; for (let d = 0; d < 3; d++) { all[0][d] = Math.min(all[0][d], b[0][d]); all[1][d] = Math.max(all[1][d], b[1][d]); } }
    lines.push(`\n## ${s}/${y} parts ${P.length} tris ${P.reduce((n, p) => n + p.idx.length / 3, 0)} bbox ${f(all[0])} .. ${f(all[1])}`);
    if (y === 'visceral' || y === 'integumentary') for (const p of P) { const m = [0,0,0], lo=[9,9,9], hi=[0,0,0]; const n = p.col ? p.col.length / 3 : 0;
      for (let i = 0; i < n; i++) for (let d = 0; d < 3; d++) { const c = p.col[i*3+d]; m[d] += c / n; lo[d] = Math.min(lo[d], c); hi[d] = Math.max(hi[d], c); }
      lines.push(`  ${p.name.split('_').slice(2).join('_').padEnd(24)} v${p.pos.length/3} t${p.idx.length/3} bb ${f(p.b[0])}..${f(p.b[1])} col ${f(m)} lo ${f(lo)} hi ${f(hi)} base ${p.base ? f(p.base.slice(0,3)) : '-'}`); }
    if (y === 'skeletal') lines.push('  ' + P.map(p => p.name.split('_').slice(2).join('_') + ':' + p.idx.length / 3).join(' '));
    if (y === 'muscular') { lines.push('  ' + [...new Set(P.map(p => p.name.split('_').slice(2).join('_').replace(/_[LR]$/, '')))].join(' ')); const q = P.find(p => p.fibre); if (q) lines.push('  fibre comps ' + q.fibreN + ' e.g. ' + f([...q.fibre.slice(0, 12)]) + ' on ' + P.filter(p => p.fibre).length); }
  } console.log(lines.join('\n')); }));
