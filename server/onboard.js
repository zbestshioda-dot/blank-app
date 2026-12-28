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
// 🌱 28 Dec: a newcomer first picks a life to try (the page after "how to play", nsWays in public/newscene.js), then two or three short steps lead into it.
// fish = the steps below, drawn by this file with the calm screen; every other one = goals of server/nextgoal.js one after the other (NX.way), whole screen open.
// Whoever closes the page without picking starts on fish. a.ob.v 2 = this list; no v = joined before, keeps the five above. All ways pay the same in all: 650 + END
const FISH = [
  { id: 'pier', ev: 'at:pier_l1', text: 'ไปท่าตกปลา', go: 'pier_l1', money: 150 },
  { id: 'fish', ev: 'fish', text: 'ตกปลาตัวแรก', go: 'pier_l1', money: 250 },
  { id: 'sell', ev: 'sell', text: 'เอาปลาไปขาย', go: 'fishclub', money: 250 },
];
const WAYS = { fish: null, veg: ['veg'], job: ['job', 'work1'], home: ['furn'], pet: ['egg', 'chat'], folk: ['chat', 'story'] };
const AT_HOME = ['veg', 'home'];   // these two start right at home (it is most of a minute on foot): พี่ฟ้า takes you there
const WAY_PAY = 650;
const list = a => a.ob?.v === 2 ? FISH : STEPS;
// only before anything was done (or paid): '' = no, else the way
function way(a, k, t) { if (!on(a) || a.ob.v !== 2 || a.ob.s || a.ob.w && a.ob.w !== 'fish' || !Object.hasOwn(WAYS, k)) return ''; a.ob.w = k; if (WAYS[k]) a.ob.done = t; return k; }
const picked = L => { const r = {}; for (const a of L) if (a.ob?.w) r[a.ob.w] = (r[a.ob.w] || 0) + 1; return r; };   // 📊 which life newcomers pick
const END = { money: 300, gems: 5 };
const HUD_AT = { bag: 1, stats: 1, map: 2, clock: 2, all: 3 };   // step at which each part of the HUD shows
const START_ITEM = 'bread';

const fresh = () => ({ s: 0, v: 2 });
const on = a => !!a?.ob && !a.ob.done && (a.ob.s || 0) < list(a).length;
const hud = a => on(a) ? Math.min((a.ob.s || 0) + (a.ob.v === 2 ? 1 : 0), HUD_AT.all) : HUD_AT.all;   // 3 = everything
const view = a => { if (!a?.ob) return null; const st = on(a) && list(a)[a.ob.s]; return { s: a.ob.s || 0, done: a.ob.done ? 1 : 0, n: list(a).length, v: a.ob.v || 1, w: a.ob.w || '', m: st ? st.money : 0, lv: hud(a), text: st ? st.text : '', go: st ? st.go || '' : '', id: st ? st.id : '' }; };

// an action happened: returns what to pay, or null. Steps only go forward, one at a time.
function ev(a, key, t) {
  if (!on(a)) return null;
  const st = list(a)[a.ob.s]; if (!st || st.ev !== key) return null;
  a.ob.s++;
  const fin = a.ob.s >= list(a).length; if (fin) a.ob.done = t;
  return { step: st, fin, money: st.money + (fin ? END.money : 0), gems: fin ? END.gems : 0 };
}
// "at a place" checks (run on the server tick): close enough to the place of the current step
function atKey(a, stn) {
  if (!on(a)) return null;
  const st = list(a)[a.ob.s]; if (!st || !st.ev.startsWith('at:')) return null;
  const s = stn(st.ev.slice(3)); if (!s) return null;
  return Math.hypot(a.x - s.x, a.y - s.y) <= s.r + .4 ? st.ev : null;
}
// the 'eat' goal with nothing left to eat (given away, sold, thrown away): one more bread, after that the goal passes by itself. '' = nothing to do
function noFood(a, has) {
  if (!on(a) || list(a)[a.ob.s]?.id !== 'eat' || has) return '';
  if (a.ob.b) return 'pass';
  a.ob.b = 1; return 'bread';
}
function skip(a, t) { if (!on(a)) return false; a.ob.done = t; return true; }
module.exports = { STEPS, FISH, WAYS, WAY_PAY, AT_HOME, way, picked, LAST, END, HUD_AT, START_ITEM, fresh, on, hud, view, ev, atKey, noFood, skip };
