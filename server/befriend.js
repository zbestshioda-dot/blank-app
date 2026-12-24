'use strict';
// 💞 friendship with the townsfolk (split out of index.js 23 Dec): what a present is worth, how near you must stand, and how long a person
// waits for you while you talk to them or look through your bag. Plain rules; toasts, money and saving stay in index.js.
const REACH = 3.5;                              // steps: a talk, a present, a favour, a story step
const NEAR = 6, TALK = 20e3, KEEP = 12e3, LONG = 180e3;

// the level a number of points stands for (steps = FOLK_LV)
const level = (steps, p) => { let l = 0; steps.forEach((v, i) => { if (p >= v) l = i; }); return l; };
// is it their birthday? d = { month (0–11), day } of the town's calendar
const birthday = (def, d) => !!def.bday && d.month + 1 === def.bday[0] && d.day === def.bday[1];
// a present: what they love +6, what they like +3, anything else +1, twice that on their birthday
function gift(def, id, bday) {
  const love = def.love === id, like = def.likes.includes(id);
  return { love, like, pts: (love ? 6 : like ? 3 : 1) * (bday ? 2 : 1) };
}
// 💬 they stop and face you. A talk holds them 20 s; while your window with them is open the page asks again every few seconds (keep), 3 minutes at
// the most, then they get on with their day. (They used to walk off after 20 s: a present picked slowly was never given · bug 23 Dec)
function wait(n, a, t, keep) {
  if (n.zb || !(Math.hypot(a.x - n.x, a.y - n.y) < NEAR)) return false;
  const on = n.hold > t, f = Math.round(((Math.atan2(a.y - n.y, a.x - n.x) + Math.PI) / (Math.PI / 4))) % 8;
  if (!keep) n.h0 = t;                                                         // a talk: a new wait
  else if (!on) { if (t < (n.free || 0)) return false; n.h0 = t; }             // called from a few steps away
  else if (t - n.h0 > LONG) { n.free = t + 60e3; return false; }               // long enough: they walk on, and are left alone for a minute
  n.hold = Math.max(n.hold || 0, t + (keep ? KEEP : TALK));
  if (!keep || !on || f !== n.f) { n.f = f; n.hf = 1; }   // hf: tell everyone where they stand and which way they look
  return true;
}
module.exports = { REACH, NEAR, TALK, KEEP, LONG, level, birthday, gift, wait };
