// What a request tells about a visitor. Only headers that every browser sends by itself are read here.
import { createHmac, randomBytes } from 'node:crypto';
import { run } from './store.js';

export const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|externalhit|whatsapp|telegram|curl|wget|python|axios|node|java\/|monitor|uptime|scan/i;
export function device(ua = '') {
  const ipad = /iPad/.test(ua), android = /Android/.test(ua), cros = /CrOS/.test(ua);
  const o = ipad ? 'iPadOS' : /iPhone|iPod/.test(ua) ? 'iOS' : android ? 'Android' : /Windows/.test(ua) ? 'Windows' : cros ? 'ChromeOS' : /Mac OS X|Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'other';
  const b = /Edg(e|A|iOS)?\//.test(ua) ? 'Edge' : /OPR\/|OPT\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'other';
  return { d: ipad || (android && !/Mobile/.test(ua)) ? 'tablet' : /Mobi|iPhone|iPod/.test(ua) ? 'phone' : 'computer', o, b };
}
const code = (v, re) => (re.test(v || '') ? v : '');
export const place = (h) => { const c = code(h.get('x-vercel-ip-country'), /^[A-Z]{2}$/); return { c, r: c === 'DE' ? code(h.get('x-vercel-ip-country-region'), /^[A-Z]{2}$/) : '' }; };
export const ipOf = (h) => h.get('x-real-ip') || (h.get('x-forwarded-for') || '').split(',')[0].trim();

// The same browser on the same day gets the same mark, so that it is counted once. The key is random, new every day and gone after two days:
// then nobody, the owners of the site included, can find out which address a mark was made from. The address itself is never kept.
let kept = { day: '' };
export async function markOf(day, headers) {
  if (kept.day !== day) { const fresh = randomBytes(32).toString('base64url'), [, key] = await run(['SET', `key:${day}`, fresh, 'NX', 'EX', 172800], ['GET', `key:${day}`]); kept = { day, key }; }
  return createHmac('sha256', kept.key).update(ipOf(headers) + '\n' + (headers.get('user-agent') || '')).digest('base64url').slice(0, 16);
}
