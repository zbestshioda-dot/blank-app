'use strict';
// 🚨 server error alerts: every console.error that carries an Error is grouped by "where + message".
// The first time a group shows up, and again when it keeps repeating (5, 25, 100, 500… times), it is reported:
// to admins online (toast) and to Discord (DISCORD_WEBHOOK env). At most one report per group every 10 minutes.
// Pure: index.js passes in the time and does the sending.
const STEPS = [1, 5, 25, 100, 500, 2000, 10000], QUIET_MS = 10 * 60e3, MAX = 100;

function make() { return new Map(); }

// args = what console.error got. Returns the group to report, or null.
function note(g, args, t) {
  const e = args.find(x => x instanceof Error);
  if (!e) return null;
  const where = args.filter(x => typeof x === 'string').join(' ').slice(0, 80).trim();
  const msg = String(e.message || e).slice(0, 160), key = where + '|' + msg;
  let r = g.get(key);
  if (!r) {
    if (g.size >= MAX) { const old = [...g.values()].sort((a, b) => a.last - b.last)[0]; g.delete(old.key); }
    r = { key, where, msg, stack: String(e.stack || '').split('\n').slice(1, 4).map(s => s.trim()).join(' · ').slice(0, 300), n: 0, first: t, last: t, sentN: 0, sentT: -Infinity };
    g.set(key, r);
  }
  r.n++; r.last = t;
  const step = STEPS.filter(s => s <= r.n).pop();
  if (step > r.sentN && t - r.sentT >= QUIET_MS) { r.sentN = step; r.sentT = t; return r; }
  return null;
}

// newest problems first, for the admin page
const list = g => [...g.values()].sort((a, b) => b.last - a.last).slice(0, 40).map(({ where, msg, stack, n, first, last }) => ({ where, msg, stack, n, first, last }));

const text = r => `🚨 เซิร์ฟ error ${r.n > 1 ? `ซ้ำ ${r.n} ครั้ง` : 'ใหม่'}: [${r.where || '?'}] ${r.msg}${r.stack ? '\n' + r.stack : ''}`;

module.exports = { make, note, list, text, STEPS, QUIET_MS };
