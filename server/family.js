'use strict';
// 💍 marriage with a townsperson + children (docs/design/family.md). Rules only: index.js takes the money, plays the scenes, saves.
// a.fam = { id, vow, since, ring, help, hug, wish, told, div, kids: [{ n, g, lk, of, days, last, c: { milk, play, sleep } }] }
//   id = the townsperson (with `vow` = said yes, ceremony still to come · with `since` = married) · help / hug / last / c.* = day keys
// A child grows only on days somebody looked after them, is never ill, never leaves, never lost: also after a divorce they stay with the player.
const DAY = 864e5;
const P = { dates: 3, pts: 75, wed: 10000, baby: 30000, milk: 200, kids: 2, wait: 2 * DAY, rewed: 7 * DAY, crawl: 2, walk: 7, en: 35 };
const CARE = ['milk', 'play', 'sleep'], HELP = ['meal', 'garden', 'lunch'], WEARS = ['kidstripe', 'kinder'];
const fam = a => { a.fam ||= { id: '' }; a.fam.kids ||= []; return a.fam; };
const married = a => !!(a.fam?.id && a.fam.since), vowed = a => !!(a.fam?.id && !a.fam.since);
const dates = a => a.npcLove?.n ?? (a.npcLove?.d ? 1 : 0);   // (dates were not counted before 24 Dec: whoever had one starts at 1)
function dated(a) { a.npcLove.n = dates(a) + 1; }

// what still stands between them and "will you marry me": [what, have, need]
const needs = (a, pts) => [['dates', Math.min(P.dates, dates(a)), P.dates], ['pts', Math.min(P.pts, pts), P.pts], ['ring', a.ring ? 1 : 0, 1], ['home', a.hown ? 1 : 0, 1]];
function vow(a, id, pts, t) {
  if (a.spouse) return 'คุณแต่งงานแล้ว'; if (a.npcLove?.id !== id) return 'ต้องเป็นแฟนกันก่อน'; if (a.fam?.id) return married(a) ? 'แต่งงานกันแล้ว' : 'ตกลงกันแล้ว ไปจัดงานแต่งที่ซุ้มแต่งงานในวัดได้เลย';
  if (a.fam?.div && t - a.fam.div < P.rewed) return 'เพิ่งหย่า ต้องรอครบ 7 วันก่อนแต่งใหม่';
  const no = needs(a, pts).find(([, have, need]) => have < need);
  if (no) return { dates: `ไปเดทกันให้ครบ ${P.dates} ครั้งก่อน (${no[1]}/${P.dates})`, pts: `ต้องสนิทกัน ${P.pts} แต้มก่อน (ตอนนี้ ${no[1]})`, ring: 'ต้องมีแหวนก่อน ซื้อได้ที่ซุ้มแต่งงานในวัด', home: 'ต้องมีบ้านของตัวเองก่อน จะได้อยู่ด้วยกัน' }[no[0]];
  Object.assign(fam(a), { id, vow: t, since: 0, ring: a.ring, wish: 0, told: 0, seen: 0, open: 0 }); a.ring = null; return '';   // save-ok: the ring moves to a.fam.ring, part() gives it back
}
const canWed = a => vowed(a) ? '' : 'ต้องขอแต่งงานก่อน';
function wed(a, t) { a.fam.since = t; }
function part(a, t) {   // broken off before the wedding: the ring comes back · after it: divorced, the children stay
  const F = a.fam; if (!F?.id) return; if (!F.since) a.ring ||= F.ring; else F.div = t; Object.assign(F, { id: '', vow: 0, since: 0, ring: null, wish: 0, told: 0 });
}
// 👶 wish at the temple → two real days → a basket waits at home
function wish(a, t, r = Math.random()) {   // r: a girl or a boy, decided by luck (user-set 24 Dec), told when the basket is there
  if (!married(a)) return 'ขอพรมีลูกได้หลังแต่งงานกับชาวเมืองแล้ว'; if (a.fam.kids.length >= P.kids) return `มีลูกได้ไม่เกิน ${P.kids} คน`;
  if (a.fam.wish) return basket(a, t) ? 'นกกระสามาส่งแล้ว กลับบ้านไปรับได้เลย' : 'ขอพรไปแล้ว รออยู่ที่บ้านได้เลย';
  a.fam.wish = t; a.fam.told = 0; a.fam.sx = r < .5 ? 'f' : 'm'; return '';
}
const basket = (a, t) => married(a) && !!a.fam.wish && t >= a.fam.wish + P.wait;
function born(a, n, lk) { const g = a.fam.sx || 'f', k = { n, g, lk, of: g === 'f' ? 1 : 0, days: 0, last: '', c: {} }; a.fam.kids.push(k); a.fam.wish = 0; a.fam.told = 0; return k; }
const stage = k => k.days < P.crawl ? 0 : k.days < P.walk ? 1 : 2;   // 0 in the cradle · 1 crawls · 2 walks and runs
function care(k, what, day) {   // '' = not possible · otherwise 1, 2 when the child grew into the next stage
  if (!CARE.includes(what) || k.c[what] === day) return 0; const s = stage(k); k.c[what] = day;
  if (k.last !== day) { k.last = day; k.days++; } return stage(k) > s ? 2 : 1;
}
const once = (a, f, day) => { if (a.fam[f] === day) return false; a.fam[f] = day; return true; };   // a hug / a hand with the house, once a day

// what the owner's page needs · what everyone who walks into the house sees (goes out with the town's houses: keep it small)
const kid = k => ({ n: k.n, g: k.g, lk: k.lk, of: WEARS[k.of | 0], s: stage(k) });
function view(a, pts, day, t) {
  const F = a.fam || {}, love = a.npcLove; if (!love && !F.id && !F.kids?.length) return null;
  return { id: F.id || '', vow: vowed(a) ? 1 : 0, since: F.since || 0, seen: F.seen || 0, open: F.open | 0, mem: F.mem?.[F.id] || {}, need: love && !F.id ? needs(a, pts) : null, help: F.help === day ? 1 : 0, hug: F.hug === day ? 1 : 0, wish: F.wish ? Math.max(0, F.wish + P.wait - t) || 1 : 0, bk: basket(a, t) ? F.sx || 'f' : 0,
    kids: (F.kids || []).map(k => ({ ...kid(k), days: k.days, left: [P.crawl, P.walk][stage(k)] - k.days || 0, c: CARE.map(c => k.c[c] === day ? 1 : 0) })) };
}
const shown = (a, t, body) => { if (!a.fam) return 0; const F = fam(a); if (!F.since && !F.kids.length) return 0; return { p: married(a) ? body(F.id) : 0, k: F.kids.map(kid), b: basket(a, t) ? 1 : 0 }; };
// 💬 talking at home: they notice when you were last there, open up twice (3 and 7 days after the wedding) and remember what you answered
const OPEN = [3, 7], TOPICS = ['trip', 'nook', 'first', 'sky', 'dish', 'sleep', 'food', 'old', 'mind', 'kid', 'like', 'baby'];
function talk(a, t) { const F = a.fam; if (!married(a)) return; F.seen = t; const o = F.open | 0; if (o < OPEN.length && t - F.since >= OPEN[o] * 864e5) F.open = o + 1; }
function mem(a, k, v) { if (!married(a) || !TOPICS.includes(k)) return false; const M = a.fam.mem = a.fam.mem || {}; (M[a.fam.id] = M[a.fam.id] || {})[k] = v ? 1 : 0; return true; }   // kept per person
module.exports = { talk, mem, TOPICS, OPEN, P, CARE, HELP, WEARS, fam, married, vowed, dates, dated, needs, vow, canWed, wed, part, wish, basket, born, stage, care, once, view, shown };
