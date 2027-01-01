'use strict';
// 🔨 the village on the water is mended by the whole town (docs/design/sea_village.md, part 1): rules only. Five steps, each lays a deck (DECKS in seaplan.js) and opens a new place.
// Runs in town = town_sea.js, window = public/seafix.js, test = seavillage.test.js. st = { v, step: how many are done, goal, got, by: { login: [pieces, name] }, at: [when each was done], trial }
const CAP = 30, PER = 12, MIN = 200, LAMP = 60;   // pieces a day each · goal: pieces for every player who ever came, at least MIN · so many pieces in all = the shell lamp
const KINDS = { wood: ['ไม้', 'ท่อน'], cloth: ['ผ้า', 'ผืน'], veg: ['ผัก', 'ชิ้น'], fish: ['ปลา', 'ตัว'], shell: ['เปลือกหอยมุก', 'ชิ้น'], cu: ['ทองแดงแท่ง', 'แท่ง'], crystal: ['เศษคริสตัล', 'ชิ้น'] };
const STEPS = [
  { id: 'bridge', n: 'สะพานไปบ้านป้าสมอ', open: 'ทางไปบ้านป้าสมอเดินได้แล้ว', why: 'สะพานขาด ป้าสมอกลับบ้านไม่ได้ ต้องนอนในเรือน้าพาย', k: { wood: 1 } },
  { id: 'market', n: 'ตลาดเรือ', open: 'เรือ 4 ลำเข้ามาจอดที่ตลาดแล้ว', why: 'ไม่มีท่าให้เรือขายของจอด', k: { cloth: .4, veg: .6 } },
  { id: 'west', n: 'บ้านตาทุ่นกับน้องเม่น', open: 'ตาทุ่นกับน้องเม่นกลับมาอยู่บ้านแล้ว', why: 'บ้านสองหลังร้างมานาน เจ้าของบ้านยังกลับมาไม่ได้', k: { wood: .5, fish: .5 } },
  { id: 'pens', n: 'กระชังปลา', open: 'กระชังปลาใช้ได้แล้ว', why: 'กระชังพัง ปลาหนีออกทะเลหมด', k: { shell: .6, cu: .4 } },
  { id: 'shut', n: 'หอโคม', open: 'โคมบนหอติดแล้ว มองเห็นทางไปบ้านที่ปิดอยู่', why: 'โคมบนหอดับมานาน ทางด้านหลังหอก็ขาด', k: { cloth: .7, crystal: .3 } },
];
const fresh = trial => ({ v: 1, step: 0, goal: null, got: {}, by: {}, at: [], ...(trial ? { trial: 1 } : {}) });
const now = st => STEPS[st.step] || null, sum = o => Object.values(o).reduce((a, b) => a + b, 0);
// what the step asks for, all kinds together = the goal (whole tens)
function goalOf(s, came) { const all = Math.max(MIN, came * PER); return Object.fromEntries(Object.entries(s.k).map(([k, p]) => [k, Math.ceil(all * p / 10) * 10])); }
const part = st => st.goal ? sum(Object.fromEntries(Object.keys(st.goal).map(k => [k, Math.min(st.goal[k], st.got[k] || 0)]))) / sum(st.goal) : 0;
// more people arrive while it is being mended: the goal grows with them until the first half is there, then it stays
function aim(st, came) { const s = now(st); if (!s) { st.goal = null; return; } const g = goalOf(s, came); if (!st.goal || part(st) < .5 && sum(g) > sum(st.goal)) st.goal = g; }
const left = (me, day) => me?.d?.[0] === day ? Math.max(0, CAP - me.d[1]) : CAP;
const room = (st, me, k, day) => st.goal?.[k] ? Math.min(left(me, day), Math.max(0, st.goal[k] - (st.got[k] || 0))) : 0;
// n pieces go in (n already checked against room) → { fin: the step that is done with them, lamp: 1 the first time 60 are reached }
function give(st, me, k, n, day, who, name, at) {
  const r = {}; st.got[k] = (st.got[k] || 0) + n; const b = st.by[who] || [0, name]; st.by[who] = [b[0] + n, name];
  me.d = [day, CAP - left(me, day) + n]; me.n = (me.n || 0) + n; if (me.n >= LAMP && !me.lamp) { me.lamp = 1; r.lamp = 1; }
  if (part(st) >= 1) { r.fin = now(st); set(st, st.step + 1); st.at.push(at); }
  return r;
}
function set(st, step) { st.step = Math.max(0, Math.min(STEPS.length, Math.floor(step) || 0)); st.goal = null; st.got = {}; }
const top = (st, n = 3) => Object.values(st.by).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
module.exports = { CAP, PER, MIN, LAMP, KINDS, STEPS, fresh, now, goalOf, aim, part, left, room, give, set, top };
