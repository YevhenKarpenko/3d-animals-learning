// Three languages. index.html has already chosen one: from the address, from the last visit or from the browser.
import { LANGS, use } from './data.js';
export const CODES = Object.keys(LANGS);
const again = async (u) => { try { return await import(u); } catch { await new Promise(r => setTimeout(r, 700)); return import(u + '?2'); } };
export async function speakIn(code) { const [t, f] = await Promise.all([again(`./text/${code}.js`), again(`./text/facts-${code}.js`), import(`./text/more-${code}.js`).catch(() => {})]); use(t.default, f.default); document.documentElement.lang = code; }
export const remember = (code) => { try { localStorage.setItem('lang', code); } catch { /* the address keeps it too */ } };
