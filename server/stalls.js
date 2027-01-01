'use strict';
// 🏮 stalls players open on the square: looks, fee, what others may see of a stall, and the check before a sale. Pure: index.js moves goods and money
const MAX = 3, FEE = .97, NEAR = 12, STAY = 24 * 36e5;               // goods per stall · the seller gets 97% · tiles from the square · how long it goes on selling at the lakeside pavilion after its owner left
const THEMES = [
  { id: 'classic', icon: '🏮', name: 'แผงไม้คลาสสิก', cost: 0, cur: 'lc' },
  { id: 'gold', icon: '👑', name: 'แผงทองเศรษฐี', cost: 25000, cur: 'lc' },
  { id: 'sakura', icon: '🌸', name: 'แผงซากุระ', cost: 50, cur: 'gem' },
  { id: 'neon', icon: '⚡', name: 'แผงนีออนไซเบอร์', cost: 90, cur: 'gem' },
];
const net = gross => Math.floor(gross * FEE);
// a stall as anybody may see it: `l` is the seller's number in town, never the login
const pub = (s, face) => ({ l: String(s.id), name: s.name, sign: s.sign, theme: s.theme || 'classic', x: s.x, y: s.y, items: s.items, ...(s.until ? { until: s.until } : {}), ...(face ? { f: face } : {}) });
const find = (stalls, owner) => { const k = String(owner ?? '').toLowerCase(); for (const s of stalls.values()) if (String(s.id) === k) return s; return stalls.get(k); };   // (a page from before 23 Dec still sends the login)
// the goods row a buyer means, or null: never quietly fill a smaller order, another price or another thing
function pick(st, me, m) {
  const x = st?.items.find(r => r.id === m.id), q = m.qty;
  return !x || st.l === me || !Number.isInteger(q) || q < 1 || q > 50 || q > x.qty || (m.price !== undefined && m.price !== x.price) || (m.item !== undefined && m.item !== x.item) ? null : x;
}
// after a restart: may this stored stall (a.stl) go on? Else its goods go back into the bag
const keeps = (s, built, t) => !!built && !!s?.items?.length && (!s.until || s.until > t);
module.exports = { MAX, FEE, NEAR, STAY, keeps, THEMES, net, pub, find, pick };
