'use strict';
// 🔒 PIN hashing + lock-out after wrong PINs (plain functions; index.js does the toasts/sends/saving)
// Hash formats in a.hash:
//   's$<hex>'  scrypt(pin)                     (new PINs, and old ones after their next good login)
//   'w$<hex>'  scrypt(old sha256 hash)         (old accounts upgraded in the background at boot)
//   <64 hex>   sha256(salt:pin)                (old: cracked in seconds if the database leaks)
const crypto = require('crypto');
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const sha = (pin, salt) => crypto.createHash('sha256').update(salt + ':' + pin).digest('hex');
const scr = (s, salt) => new Promise((ok, no) => crypto.scrypt(String(s), String(salt), 32, SCRYPT, (e, k) => e ? no(e) : ok(k.toString('hex'))));
const same = (x, y) => x.length === y.length && crypto.timingSafeEqual(Buffer.from(x), Buffer.from(y));

// async = runs on Node's thread pool, so a flood of logins does not freeze the town
async function hashPin(pin, salt) { return 's$' + await scr(pin, salt); }
function hashPinSync(pin, salt) { return 's$' + crypto.scryptSync(String(pin), String(salt), 32, SCRYPT).toString('hex'); }
async function checkPin(pin, a) {
  const h = String(a?.hash || ''); pin = String(pin ?? '');
  if (h.startsWith('s$')) return same(h, 's$' + await scr(pin, a.salt));
  if (h.startsWith('w$')) return same(h, 'w$' + await scr(sha(pin, a.salt), a.salt));
  return /^[0-9a-f]{64}$/.test(h) && same(h, sha(pin, a.salt));
}
const isOld = h => /^[0-9a-f]{64}$/.test(String(h || ''));          // still the fast sha256 kind
const needsUpgrade = h => !String(h || '').startsWith('s$');
const wrapOld = async (h, salt) => 'w$' + await scr(h, salt);

// ⏳ lock-out: 3 free tries, then 1 min, 2, 4, 8 ... doubling up to 24 h. Only a good login (PIN or Google) resets it,
// so guessing all 10,000 4-digit PINs takes years instead of days.
const FREE = 3, MIN = 60000, CAP = 24 * 3600000;
const lockMs = n => n <= FREE ? 0 : Math.min(CAP, MIN * 2 ** (n - FREE - 1));
function addFail(L, t) { const n = (L?.n || 0) + 1; return { n, until: t + lockMs(n) }; }
const lockLeft = (L, t) => L && L.until > t ? L.until - t : 0;
function waitText(ms) {
  const m = Math.ceil(ms / MIN);
  return m < 60 ? `${m} นาที` : `${Math.ceil(m / 60)} ชั่วโมง`;
}
// what the owner sees on their next login
function warnText(bad, google) {
  const when = new Date(bad.t).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' });
  return `มีคนพยายามเข้าบัญชีคุณด้วย PIN ผิด ${bad.n} ครั้ง (ล่าสุด ${when}) · ถ้าไม่ใช่คุณ`
    + (google ? ' แนะนำเข้าเกมด้วย Google แทนการใช้ PIN' : ' แนะนำผูกบัญชี Google ที่ ⚙️ ตั้งค่า จะได้เข้าเกมได้เสมอแม้ PIN ถูกล็อก');
}

module.exports = { hashPin, hashPinSync, checkPin, isOld, needsUpgrade, wrapOld, lockMs, addFail, lockLeft, waitText, warnText, FREE, sha };
