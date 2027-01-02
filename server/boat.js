'use strict';
// ⛵ the hooded man's boat at the lighthouse pier (docs/design/boat_island.md): rules and words only. Every player mends it for themselves with goods no shop sells; whole = the way to the village on the water.
// Runs in town = town_boat.js, window = public/boatview.js, test = boat.test.js. A player's own: a.boat = { i: { wood: 7 … } what lies in it, t: 1 spoke to him, s: how many of his stories were heard, w: times sailed }
// Nothing that went in ever goes out or runs down. Never sell a shortcut for LC, gems or a pass.
const NEED = { wood: 60, cloth: 30, shell: 30, crystal: 15, in_cu: 15 }, TOTAL = Object.values(NEED).reduce((a, b) => a + b, 0);
const MARKS = [.25, .5, .75, 1].map(k => Math.ceil(TOTAL * k));   // pieces in the boat → hull, roof, lantern, ready to sail
const count = b => Object.keys(NEED).reduce((t, k) => t + Math.min(NEED[k], b?.i?.[k] || 0), 0), stage = b => MARKS.filter(m => count(b) >= m).length, done = b => count(b) >= TOTAL;
const room = (b, k) => Object.hasOwn(NEED, k) ? Math.max(0, NEED[k] - (b.i?.[k] || 0)) : 0;
// L = [[kind, n]…] as asked for → what really goes in: never more than the bag holds or the boat lacks
function put(b, inv, L) {
  const take = {}; for (const [k, n] of L) { const q = Math.min(Math.floor(n) || 0, inv[k] || 0, room(b, k)); if (take[k] || !(q > 0)) continue; take[k] = q; (b.i ||= {})[k] = (b.i[k] || 0) + q; }
  return take;
}
// Lines: [who, text] · who '' = told, 'me' = the player, 'hood' = him. What happened on the water is told over there (seacase.js): nothing of it may slip out here
const MEET = [['hood', 'เธอคือคนที่ลงมาจากรถเมล์คันนั้น']];   // the first words to whoever never met him by the temple
const KNOWN = [['hood', 'คราวก่อนที่วัด ตะเกียงดับเสียก่อน เลยคุยกันไม่จบ']];
const INTRO = [['', 'เรือพายลำหนึ่งเกยอยู่ข้างท่า ท้องเรือแตกเป็นรู ชายใส่ฮู้ดนั่งเฝ้าอยู่ข้างใน'], 0, ['me', 'เรือเป็นอะไรไป'], ['hood', 'พายุพัดมากระแทกท่า ฉันซ่อมเองไม่ได้ มือฉันจับตะปูไม่อยู่แล้ว'], ['me', 'แล้วจะไปไหน'],
  ['hood', 'ที่ที่ไม่มีใครในเมืองนี้เคยไป'], ['hood', 'หาของมาซ่อมให้ครบ แล้วฉันจะพาไป ค่อยๆ หาก็ได้ ฉันไม่รีบ']];
const STORY = [
  [['', 'แผ่นไม้ใหม่เข้าที่พอดี เรือลอยพ้นน้ำแล้ว'], ['hood', 'ที่ที่ฉันเคยอยู่ไม่มีพื้นดินเลยสักก้อน'], ['me', 'แล้วอยู่กันยังไง'], ['hood', 'อยู่บนไม้แบบนี้แหละ'], ['hood', 'ไม้ทุกแผ่นมีคนตอก ฉันจำเสียงค้อนได้ว่าแผ่นไหนเป็นของใคร']],
  [['', 'ผ้าผืนใหม่ขึงตึง กันแดดกันฝนได้แล้ว'], ['me', 'ผืนเก่าหายไปไหน'], ['hood', 'ฉันเอาไปห่มให้คนอื่น'], ['me', 'ใคร'], ['', 'เขามองหน้าคุณอยู่นาน แล้วหันไปมองทะเล']],
  [['', 'ตะเกียงหัวเรือติดแล้ว ทั้งที่ยังไม่มีใครจุดไฟ'], ['me', 'ติดไว้ทำไม ยังสว่างอยู่เลย'], ['hood', 'เผื่อมีคนมองหา'], ['hood', 'คนที่นั่นนอนตอนเช้า แล้วตื่นมาเดินเล่นทั้งคืน']],
  [['', 'ตะปูตัวสุดท้ายตอกเอียงไปนิดหนึ่ง'], ['hood', 'เธอตอกเอียงตัวเดิมเลยนะ'], ['me', 'ตัวเดิมหมายความว่ายังไง'], ['', 'เขาลูบหัวตะปูตัวนั้นเบาๆ แล้วไม่ตอบ'], ['hood', 'ขึ้นมาเถอะ เรือพร้อมแล้ว']],
];
const SAIL = [['', 'ท่าเรือเล็กลงเรื่อยๆ จนเหลือแค่แสงประภาคาร'], ['hood', 'ถ้าเห็นใครโบกมืออยู่ในน้ำ โบกกลับก็พอ ไม่ต้องเรียก'], ['', 'ไม่มีใครพูดอะไรอีกเลยจนเห็นแสงตะเกียงเรียงกันอยู่กลางทะเล'], ['hood', 'ถึงแล้ว']];
const SAY = ['ท้องเรือยังรั่วอยู่ เริ่มจากอะไรก่อนก็ได้', 'ลอยน้ำได้แล้ว เหลือหลังคากับตะเกียง', 'มีร่มเงาแล้ว นั่งรอสบายขึ้นเยอะ', 'ใกล้แล้ว ได้ยินเสียงคลื่นทางโน้นไหม', 'เรือพร้อมแล้ว อยากไปเมื่อไรก็บอก'];
const intro = met => INTRO.flatMap(l => l ? [l] : met ? KNOWN : MEET);
module.exports = { NEED, TOTAL, MARKS, count, stage, done, room, put, intro, MEET, KNOWN, INTRO, STORY, SAIL, SAY };
