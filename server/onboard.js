'use strict';
// 🎓 new-player onboarding (19 Dec): 5 short goals, the HUD opens up as you go (public/onboard.js draws it).
// Saved in a.ob = { s: step 0..5, done: time }. Only the server moves the step, and only on a real action
// (talked to Uncle Juk at his desk, ate, reached the lake pier, caught a fish, sold one).
// While it runs: no hunger drain and no energy cost, and other players are hidden on the phone.
const STEPS = [
  { id: 'talk', ev: 'talk:staff_beggar', text: 'เดินไปคุยกับลุงจุก', go: 'staff_beggar', money: 100 },
  { id: 'eat', ev: 'eat', text: 'เปิดกระเป๋า กินขนมปัง', money: 100 },
  { id: 'pier', ev: 'at:pier_l1', text: 'ไปท่าตกปลาใกล้สมาคมประมง', go: 'pier_l1', money: 100 },
  { id: 'fish', ev: 'fish', text: 'ตกปลา 1 ตัว (ยืนริมน้ำ กดปุ่มใหญ่)', go: 'pier_l1', money: 150 },
  { id: 'sell', ev: 'sell', text: 'ขายปลาที่สมาคมประมง', go: 'fishclub', money: 200 },
];
const LAST = STEPS.length;
const END = { money: 300, gems: 5 };
const HUD_AT = { bag: 1, stats: 1, map: 2, clock: 2, all: 3 };   // step at which each part of the HUD shows
const START_ITEM = 'bread';

const fresh = () => ({ s: 0 });
const on = a => !!a?.ob && !a.ob.done && (a.ob.s || 0) < LAST;
const hud = a => on(a) ? Math.min(a.ob.s || 0, HUD_AT.all) : HUD_AT.all;   // 3 = everything
const view = a => { if (!a?.ob) return null; const st = on(a) && STEPS[a.ob.s]; return { s: a.ob.s || 0, done: a.ob.done ? 1 : 0, n: LAST, text: st ? st.text : '', go: st ? st.go || '' : '', id: st ? st.id : '' }; };

// an action happened: returns what to pay, or null. Steps only go forward, one at a time.
function ev(a, key, t) {
  if (!on(a)) return null;
  const st = STEPS[a.ob.s]; if (!st || st.ev !== key) return null;
  a.ob.s++;
  const fin = a.ob.s >= LAST; if (fin) a.ob.done = t;
  return { step: st, fin, money: st.money + (fin ? END.money : 0), gems: fin ? END.gems : 0 };
}
// "at a place" checks (run on the server tick): close enough to the place of the current step
function atKey(a, stn) {
  if (!on(a)) return null;
  const st = STEPS[a.ob.s]; if (!st || !st.ev.startsWith('at:')) return null;
  const s = stn(st.ev.slice(3)); if (!s) return null;
  return Math.hypot(a.x - s.x, a.y - s.y) <= s.r + .4 ? st.ev : null;
}
// the 'eat' goal with nothing left to eat (given away, sold, thrown away): one more bread, after that the goal passes by itself. '' = nothing to do
function noFood(a, has) {
  if (!on(a) || STEPS[a.ob.s]?.id !== 'eat' || has) return '';
  if (a.ob.b) return 'pass';
  a.ob.b = 1; return 'bread';
}
function skip(a, t) { if (!on(a)) return false; a.ob.done = t; return true; }
module.exports = { STEPS, LAST, END, HUD_AT, START_ITEM, fresh, on, hud, view, ev, atKey, noFood, skip };
