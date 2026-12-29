// The login of the admin page: one password, kept only in the Vercel setting ADMIN_PASSWORD.
import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
const NAME = '__Host-admin', DAYS = 7;
export const MIN = 12;
export const hasPassword = () => (process.env.ADMIN_PASSWORD || '').trim().length >= MIN;
// The key for the login cookie comes from the password: a new password ends every old login.
let made = { of: '' };
const secret = () => { const of = process.env.ADMIN_PASSWORD.trim(); if (made.of !== of) made = { of, key: scryptSync(of, '3d-animals-learning admin', 32) }; return made.key; };
const sign = (t) => createHmac('sha256', secret()).update(t).digest('base64url');
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export const right = (password) => typeof password === 'string' && password.length < 500 && same(password.trim(), process.env.ADMIN_PASSWORD.trim());
export const cookie = () => { const until = String(Date.now() + DAYS * 864e5); return `${NAME}=${until}.${sign(until)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`; };
export const noCookie = `${NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
export function loggedIn(headers) {
  if (!hasPassword()) return false;
  const m = (headers.get('cookie') || '').match(/(?:^|;\s*)__Host-admin=(\d{13})\.([\w-]{43})(?:;|$)/);
  return !!m && +m[1] > Date.now() && same(m[2], sign(m[1]));
}
// Other websites must not be able to send anything here in the name of a visitor.
export function ownPage(headers) { const site = headers.get('sec-fetch-site'); if (site) return site === 'same-origin'; try { return new URL(headers.get('origin')).host === headers.get('host'); } catch { return false; } }
