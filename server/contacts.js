// 📇 phone contacts: save, star and delete a number, swap numbers, the list a player sees (who is on, where) and the friends' faces for the phone (client: public/contacts.js)
const MAX = 100;   // per player (was 30: full lists silently dropped exchanged numbers)
const of = a => a.contacts || [];
const has = (a, phone) => of(a).some(c => c.p === phone);
const full = (a, phone) => of(a).length >= MAX && !has(a, phone);

// save the number `num`, which belongs to `who` (nobody = no such number) → { err } or { ok }: what to tell the player, [text, icon]
function add(a, num, who) {
  if (!who) return { err: ['ไม่พบเบอร์นี้', '📵'] };
  if (who === a) return { err: ['นี่เบอร์ของคุณเอง', '📱'] };
  if (has(a, num)) return { err: [`มี ${who.name} ในรายชื่อแล้ว`, '📇'] };
  if (full(a, num)) return { err: [`รายชื่อเต็มแล้ว (${MAX})`, '📇'] };
  a.contacts = [...of(a), { p: num, n: who.name }];
  return { ok: [`บันทึกเบอร์ ${who.name} แล้ว`, '📇'] };
}
const put = (a, who) => { if (!has(a, who.phone) && !full(a, who.phone)) a.contacts = [...of(a), { p: who.phone, n: who.name }]; };   // (swapped numbers: quietly)
const pin = (a, phone) => { const c = of(a).find(c => c.p === phone); if (c) c.fav = !c.fav; return !!c; };
const del = (a, phone) => { const n = of(a).length; a.contacts = of(a).filter(c => c.p !== phone); return a.contacts.length < n; };

// R: find(phone) → account · secret(o) = never shown as on, nor when last seen · away(o) = shown as off for this player (invisible, blocked) · home(o) · doing(o) · wears(o)
const view = (a, R) => of(a).map(c => {
  const o = R.find(c.p), on = !!(o && o.ws && !R.secret(o) && !R.away(o));
  return { p: c.p, fav: c.fav ? 1 : 0, n: o ? o.name : c.n, home: on && R.home(o) ? 1 : 0, on, afk: on && !!o.afk, where: on ? R.doing(o) : '', lastOff: !on && o && !R.secret(o) ? o.lastOff || 0 : 0 };
});
const pf = o => ({ ...(o.pic && { pic: o.pic }), ...(o.avp && { avp: o.avp }) });   // their profile picture: a photo, or the character they picked
// faces: only asked for when the list is opened (they don't belong in the state sent every few seconds). No face = the client shows the first letter
const faces = (a, R) => of(a).map(c => { const o = R.find(c.p); return o && !o.ban && !R.blocked(o) ? { p: c.p, g: o.gender, lk: o.look || {}, of: R.wears(o), ...pf(o) } : null; }).filter(Boolean);

// anybody's face for the windows that show players (election posters, couples, stalls, the town feed): the clothes they wear, never who they log in as
const face = (o, wears) => o && !o.ban ? { g: o.gender, lk: o.look || {}, of: wears(o) || '', ...pf(o) } : null;
module.exports = { MAX, has, full, add, put, pin, del, view, faces, face };
