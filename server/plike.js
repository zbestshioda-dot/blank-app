'use strict';
// ❤️ profile hearts: tap the heart on someone's profile, they collect likes (o.plk, saved).
// One heart per person per day; at most DAY_MAX hearts given a day (no farming with alt accounts).
const DAY_MAX = 20;
// a = giver, o = receiver, day = today's key. Returns { err } or { n } (the receiver's new total).
function like(a, o, day) {
  if (!o || o === a) return { err: 'กดหัวใจให้ตัวเองไม่ได้นะ' };
  if (!a.plkd || a.plkd.d !== day) a.plkd = { d: day, to: [] };
  if (a.plkd.to.includes(o.name)) return { err: `วันนี้กดหัวใจให้ ${o.name} แล้ว พรุ่งนี้มาใหม่นะ` };
  if (a.plkd.to.length >= DAY_MAX) return { err: `วันนี้กดหัวใจครบ ${DAY_MAX} ครั้งแล้ว` };
  a.plkd.to.push(o.name);
  o.plk = (o.plk || 0) + 1;
  return { n: o.plk };
}
const likedToday = (a, o, day) => !!(a.plkd && a.plkd.d === day && a.plkd.to.includes(o.name));
module.exports = { like, likedToday, DAY_MAX };
