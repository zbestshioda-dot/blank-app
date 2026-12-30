'use strict';
// 🌼 townsfolk who drop by your garden while you are away (28 Dec, user ask): who comes depends on what stands there, they leave a word and a little something, and wait in the yard to be spoken to.
// Plain rules (a.gv = { d: day of the last visit, L: waiting [{ f, p: the piece they like, n: which line }], c: { f: times }, all }). Design docs/design/garden_guests.md · glue town_guests.js · page public/guestview.js · test guests.test.js
// The words never speak of ripe crops (user-set 17 Dec).
const HR = 36e5, W = s => s.split(' ');
// f → what they like (l = in words, p = the pieces), what they bring, what they leave for good on the 5th visit, lines about the piece {} · lines when nothing they like is there
const FOLK = {
  joe: { l: 'ที่นั่งเล่น', p: W('gbench gsbench gparasol gwtable bhammock gpergola'), it: 'coffee', keep: 'gsbench', x: ['เลิกงานแล้วขาพามาเอง ขอนั่ง{}แป๊บนึงนะ แป๊บของพี่คือชั่วโมงกว่า', 'นั่ง{}ของเราแล้วลืมไปเลยว่าพรุ่งนี้มีประชุม'], o: ['สวนลมดีนะ ถ้ามีม้านั่งสักตัว พี่คงแวะมาบ่อยกว่านี้'] },
  may: { l: 'ดอกไม้', p: W('groses gtulips gfbed gfbed2 gfbox gpot gplanter glplanter garch gfcart h4garc'), it: 'malai', keep: 'groses', x: ['ยืนขายของมาทั้งวัน เห็น{}แล้วหายเมื่อยเลยค่ะ', '{}สวยจนเมย์แอบถ่ายรูปไปอวดลูกค้าเลยค่ะ'], o: ['ตรงริมรั้วน่าจะมีดอกไม้นะคะ เมย์จะได้มีข้ออ้างแวะมาบ่อยๆ'] },
  somjai: { l: 'ศาลและโคมหิน', p: W('tspirit jtorii jlantern'), it: 'kanomthai', keep: 'glantern', x: ['ป้าผ่านมาเห็น{} เลยยกมือไหว้ให้ ขอให้บ้านนี้อยู่เย็นเป็นสุขนะลูก', '{}สะอาดเรียบร้อยดี ป้าเห็นแล้วชื่นใจ'], o: ['บ้านนี้ยังไม่มีศาลเลยลูก ถ้ามีสักหลัง ป้าจะมาไหว้ให้ทุกเช้า'] },
  dam: { l: 'เครื่องมือทำสวน', p: W('ymill yship gtap ghay h4hbar gwell gsprk gsprk2'), it: 'wood', q: 3, keep: 'gtap', x: ['พี่ตรวจ{}ให้แล้ว ยังแข็งแรงดี ไม่คิดตังค์', '{}นี่ของดีนะ ใครเลือกให้ ตาถึงจริง'], o: ['สวนกว้างขนาดนี้ หาเครื่องมือมาลงบ้างสิ เดี๋ยวพี่แวะมาดูให้'] },
  tonkla: { l: 'ไฟในสวน', p: W('glamp glampb glantern h4hlmp auc_lamp cr_arch'), it: 'popcorn', keep: 'glampb', x: ['{}ตอนกลางคืนเหมือนฉากในเกมเลย ผมนั่งดูอยู่ตั้งนาน', 'ขอยืมแสงจาก{}แป๊บนะครับ แบตมือถือผมใกล้หมดแล้ว'], o: ['สวนนี้กลางคืนมืดไปนิด ถ้ามีไฟสักดวง ผมมานั่งเล่นได้ทั้งคืนเลย'] },
  mprang: { l: 'ของเล่นและรูปปั้น', p: W('gslide ggnome gcat gbird h4gowl h4hdog gtopiary xm_snowman xm_sleigh xm_candy'), it: 'snack', keep: 'ggnome', x: ['หนูเล่นกับ{}ด้วยล่ะ! วันหลังหนูมาอีกได้ไหมคะ', 'หนูตั้งชื่อให้{}แล้วนะ แต่เป็นความลับ'], o: ['สวนกว้างจัง! แต่ไม่มีของเล่นเลยอะ'] },
  nuan: { l: 'แปลงผัก', p: W('gfield gsoil h4gpln yglass ycrow'), it: 'rice', keep: 'gfbox', x: ['ป้าขอดู{}หน่อยนะลูก ดินดีเชียว คนดูแลใจเย็นแน่ๆ', 'เห็น{}แล้วคิดถึงสวนที่บ้านเก่าของป้า'], o: ['ดินตรงนี้ดีออก ลองทำแปลงผักเล็กๆ ดูไหมลูก'] },
  choei: { l: 'น้ำพุและบ่อน้ำ', p: W('gpond jpond gfount gfount2 gfount3 bfount h4gfou'), it: 'namlamyai', keep: 'grock', x: ['(ตาเฉยยืนมอง{}อยู่นาน แล้วยิ้มมุมปาก)', '(ตาเฉยแตะน้ำที่{}เบาๆ แล้วพยักหน้าให้คุณ)'], o: ['(ตาเฉยเดินวนรอบสวนหนึ่งรอบ แล้วยื่นของในมือให้)'] },
  james: { l: 'ต้นไม้ร่มๆ', p: W('gtree gtreeoak gsakura gtreew gpine gpalm auc_bonsai'), it: 'bread', keep: 'gstump', x: ['ครูให้วาดรูปต้นไม้ ผมเลยมาวาด{}ที่นี่ครับ', 'ใต้{}ลมเย็นมากครับ ผมทำการบ้านเสร็จไปสองวิชาเลย'], o: ['ถ้ามีต้นไม้ให้นั่งใต้ร่ม ผมจะมาทำการบ้านที่นี่ทุกวันเลยครับ'] },
};
const IDS = Object.keys(FOLK), KEEP = 5, GEMS = 10, AWAY = 4;   // a present for good on the 5th visit · 💎 once everybody has been here · hours away before anyone comes
const many = h => h < AWAY ? 0 : h < 12 ? 1 : h < 48 ? 2 : 3;
// coming in after h hours away: who came by. have = { piece: how many stand in the yard }, can(f) = may they come · lv(f) = friendship 0–4 → the new guests ([] = nobody)
function come(a, o) {
  const g = a.gv || {}, n = many(o.h); if (!n || g.L?.length || g.d === o.day) return []; const R = o.rnd || Math.random, L = [], pool = IDS.filter(o.can);
  while (L.length < n && pool.length) {
    const fans = !L.length && R() < .8 ? pool.filter(f => FOLK[f].p.some(k => o.have[k])) : [];   // the first one mostly comes for something that stands there
    const w = pool.map(f => fans.length && !fans.includes(f) ? 0 : 1 + Math.min(6, FOLK[f].p.reduce((s, k) => s + (o.have[k] || 0), 0)) * 2 + o.lv(f) + (g.c?.[f] ? 0 : 2)); let r = R() * w.reduce((x, y) => x + y, 0), i = 0; while (i < w.length - 1 && (r -= w[i]) >= 0) i++;   // (somebody who has never been here is a little likelier)
    const f = pool.splice(i, 1)[0], P = FOLK[f].p.filter(k => o.have[k]), p = P.length ? P[Math.floor(R() * P.length)] : ''; L.push({ f, p, n: Math.floor(R() * (p ? FOLK[f].x : FOLK[f].o).length) });
  }
  if (L.length) a.gv = { ...g, d: o.day, L }; return L;
}
const text = (g, name) => (g.p ? FOLK[g.f].x : FOLK[g.f].o)[g.n]?.replace('{}', name) || '';
// spoken to: → { it, q, keep: a piece for good, all: everybody has been here now }, null = not waiting
function take(a, f) {
  const g = a.gv, x = g?.L?.find(y => y.f === f); if (!x) return null; const F = FOLK[f]; g.L = g.L.filter(y => y !== x); g.c = { ...(g.c || {}), [f]: (g.c?.[f] || 0) + 1 };
  const all = !g.all && IDS.every(i => g.c[i]); if (all) g.all = 1;
  return { it: F.it, q: (F.q || 1) * (x.p ? 2 : 1), keep: g.c[f] === KEEP ? F.keep : '', all };
}
module.exports = { HR, FOLK, IDS, KEEP, GEMS, AWAY, many, come, text, take };
