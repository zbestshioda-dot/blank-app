'use strict';
// 🤝 town co-op goal (split out of index.js, 12 Dec): one goal a (Thai) day the whole town works toward together, no money
// needed; everyone who chipped in MIN+ gets GEMS once it is reached. Plain rules: index.js keeps the toasts, paper and feed.
const GOALS = [
  { type: 'fish', n: 600, name: 'ตกปลารวมกันทั้งเมือง', icon: '🎣', unit: 'ตัว' },
  { type: 'work', n: 300, name: 'ทำงานรวมกันทั้งเมือง', icon: '💼', unit: 'งาน' },
  { type: 'folk', n: 250, name: 'คุยกับชาวเมืองรวมกัน', icon: '💬', unit: 'ครั้ง' },
  { type: 'harvest', n: 250, name: 'เก็บผักรวมกันทั้งเมือง', icon: '🥕', unit: 'ครั้ง' },
  { type: 'cook', n: 150, name: 'ทำอาหารรวมกันทั้งเมือง', icon: '🍳', unit: 'จาน' },
];
const MIN = 5, GEMS = 3;
const fresh = d => ({ d, i: Math.floor(Date.parse(d) / 864e5) % GOALS.length, got: 0, by: {}, done: 0, paid: {} });   // the day picks the goal
const kind = type => type === 'deliver' || type === 'treat' || type.startsWith('job_') ? 'work' : type;   // every career's job counts as work
// count n of `type` for player k; true when this made the goal (c.done is set to t)
function add(c, k, type, n, t) {
  const g = GOALS[c.i]; if (g.type !== kind(type) || c.done || !(n > 0)) return false;
  c.got += n; c.by[k] = (c.by[k] || 0) + n;
  if (c.got >= g.n) { c.done = t; return true; }
  return false;
}
const owed = (c, k) => !!c.done && !c.paid[k] && (c.by[k] || 0) >= MIN;   // a gift is due (paid once)
module.exports = { GOALS, MIN, GEMS, fresh, kind, add, owed };
