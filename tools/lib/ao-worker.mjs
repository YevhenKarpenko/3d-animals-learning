import { parentPort } from 'node:worker_threads'; import { bakeRange } from './mesh.mjs';
parentPort.on('message', (m) => { bakeRange(m.bvh, m.pos, m.nor, m.from, m.to, m.R, m.rays, m.out, m.eps, m.thick); parentPort.postMessage(1); });
