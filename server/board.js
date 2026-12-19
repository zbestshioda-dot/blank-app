'use strict';
// 📋 daily request board (กระดานคำขอประจำวัน) in the town square: 3 requests a day (one easy, one medium, one hard),
// the same three for everyone on a Thai day; each player may swap one not-yet-handed-in card once a day,
// takes a card, brings the items, hands in for money / XP / gems; all three done = a bonus box.
// Plain rules: state lives in a.bb = { d, q: [ids], acc: [0|1], done: [0|1], rr: 0|1, box: 0|1 }.
const POOL = {
  easy: [
    { id: 'e_carrot', npc: 'ป้าแดง', icon: '👵', say: 'ทำแกงจืดให้หลาน ขาดแครอทพอดีเลย', item: 'carrot', n: 5, money: 150, xp: 1 },
    { id: 'e_egg', npc: 'ลุงจุก', icon: '🧓', say: 'อยากกินไข่ต้มตอนเช้า ช่วยหาไข่ไก่ให้หน่อย', item: 'r_egg', n: 4, money: 160, xp: 1 },
    { id: 'e_sardine', npc: 'แมวส้มหน้าร้านชำ', icon: '🐈', say: 'เมี้ยว... (ดูหิวปลาซาร์ดีนมาก)', item: 'sardine', n: 3, money: 140, xp: 1 },
  ],
  medium: [
    { id: 'm_tomato', npc: 'เชฟโต้ง', icon: '👨‍🍳', say: 'ร้านต้องใช้มะเขือเทศทำซอสด่วน!', item: 'tomato', n: 6, money: 420, xp: 2 },
    { id: 'm_milk', npc: 'ครูแอน', icon: '👩‍🏫', say: 'เด็กๆ ในห้องอยากดื่มนมสดตอนพัก', item: 'r_milk', n: 4, money: 380, xp: 2 },
    { id: 'm_tilapia', npc: 'น้าเล็ก', icon: '🎣', say: 'ลูกค้าสั่งปลานิลมา ตกให้หน่อยได้ไหม', item: 'tilapia', n: 3, money: 400, xp: 2 },
  ],
  hard: [
    { id: 'h_straw', npc: 'คุณนายร้านเค้ก', icon: '🍰', say: 'เค้กวันเกิดลูกค้า ต้องใช้สตรอว์เบอร์รี่สดๆ', item: 'strawberry', n: 5, money: 1100, xp: 4, gems: 2 },
    { id: 'h_durian', npc: 'เสี่ยหมู', icon: '🤵', say: 'จะเอาทุเรียนไปฝากผู้ใหญ่ ต้องลูกสวยๆ', item: 'durian', n: 3, money: 1200, xp: 4, gems: 2 },
    { id: 'h_snake', npc: 'ยายมี', icon: '👵', say: 'อยากทำปลาช่อนแดดเดียวขายที่ตลาด', item: 'snakehead', n: 3, money: 1000, xp: 4, gems: 2 },
  ],
};
const TIERS = ['easy', 'medium', 'hard'];
const BOX = { money: 500, gems: 3 };
const ALL = Object.fromEntries(TIERS.flatMap(t => POOL[t].map(q => [q.id, { ...q, tier: t }])));
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
// the day's three cards (same for everyone on that day)
const pickDay = day => TIERS.map((t, i) => POOL[t][hash(day + ':' + i) % POOL[t].length].id);
function today(a, day) {
  if (!a.bb || a.bb.d !== day) a.bb = { d: day, q: pickDay(day), acc: [0, 0, 0], done: [0, 0, 0], rr: 0, box: 0 };
  return a.bb;
}
const quest = id => ALL[id];
function accept(a, i, day) { const b = today(a, day); if (!(i >= 0 && i < 3) || b.done[i]) return { err: 'รับงานนี้ไม่ได้' }; b.acc = b.acc.map((v, j) => j === i ? 1 : v); return { ok: 1 }; }
// swap one card once a day for another of the same level (not one already on the board)
function reroll(a, i, day) {
  const b = today(a, day); if (!(i >= 0 && i < 3)) return { err: 'เลือกการ์ดก่อน' };
  if (b.rr) return { err: 'วันนี้เปลี่ยนงานฟรีไปแล้ว' };
  if (b.done[i]) return { err: 'ส่งงานนี้ไปแล้ว เปลี่ยนไม่ได้' };
  const t = TIERS[i], opts = POOL[t].filter(q => q.id !== b.q[i]); if (!opts.length) return { err: 'ไม่มีงานอื่นให้เปลี่ยน' };
  const q = opts[hash(day + ':rr:' + b.q[i] + ':' + (a.name || '')) % opts.length];
  b.q = b.q.map((v, j) => j === i ? q.id : v); b.acc = b.acc.map((v, j) => j === i ? 0 : v); b.rr = 1;
  return { ok: 1 };
}
// hand in: checks the bag, returns what to take and pay (the caller takes the items and pays); marks done first so a double tap pays once
function turnIn(a, i, day) {
  const b = today(a, day); if (!(i >= 0 && i < 3)) return { err: 'เลือกการ์ดก่อน' };
  if (b.done[i]) return { err: 'ส่งงานนี้ไปแล้ว' };
  if (!b.acc[i]) return { err: 'กดรับงานก่อน' };
  const q = ALL[b.q[i]], have = a.inv?.[q.item] || 0; if (have < q.n) return { err: `ของยังไม่ครบ (${have}/${q.n})` };
  b.done = b.done.map((v, j) => j === i ? 1 : v);
  return { item: q.item, n: q.n, money: q.money, xp: q.xp, gems: q.gems || 0 };
}
function claimBox(a, day) {
  const b = today(a, day); if (b.box) return { err: 'รับกล่องโบนัสไปแล้ว' };
  if (b.done.some(v => !v)) return { err: 'ส่งงานให้ครบ 3 ใบก่อน' };
  b.box = 1; return { ...BOX };
}
// what the client needs: cards with have-counts, and whether the board deserves a "!" (a card to take, or one ready to hand in, or the box)
function view(a, day) {
  const b = today(a, day);
  const cards = b.q.map((id, i) => { const q = ALL[id]; return { ...q, i, have: Math.min(q.n, a.inv?.[q.item] || 0), acc: b.acc[i], done: b.done[i] }; });
  const alert = cards.some(c => !c.done && (!c.acc || c.have >= c.n)) || (!b.box && cards.every(c => c.done));
  return { d: day, cards, rr: b.rr, box: b.box, n: b.done.filter(Boolean).length, alert: alert ? 1 : 0, boxR: BOX };
}
module.exports = { POOL, TIERS, BOX, pickDay, today, quest, accept, reroll, turnIn, claimBox, view };
