'use strict';
// 🚪 how many people one internet address may bring in. A home, a school, a shop's Wi-Fi and some phone networks share ONE address,
// so these only stop floods; what stops second accounts is the limit per device (2, town_login.js) and the rules per device (invites, votes).
const MAX = { signup: 30, conn: 40, guest: 5, guests: 50 };   // new accounts a day · game connections at once · visitors at once from one address · visitors in the whole town
const KEEP = 14;   // days of turned-away numbers kept (__meta.turned)
const local = ip => /^(::ffff:)?(127\.0\.0\.1|::1)$/.test(ip || '');   // this machine itself: tests and load bots

// new accounts today per address: Map ip → { d: day, n }
const full = (m, ip, day) => { const e = m.get(ip); return !!ip && !local(ip) && !!e && e.d === day && e.n >= MAX.signup; };
const count = (m, ip, day) => { if (!ip) return; const e = m.get(ip); m.set(ip, e && e.d === day ? { d: day, n: e.n + 1 } : { d: day, n: 1 }); };
const guestNo = (total, sameIp) => total >= MAX.guests ? 'town' : sameIp >= MAX.guest ? 'net' : '';

// 📊 who was turned away at the door: sums only, no addresses: { day: { signup, conn, guest } }
function turned(T, day, k) {
  const e = T[day] || (T[day] = {}); e[k] = (e[k] || 0) + 1;
  const old = Object.keys(T).sort(); while (old.length > KEEP) delete T[old.shift()];
}
module.exports = { MAX, KEEP, local, full, count, guestNo, turned };
