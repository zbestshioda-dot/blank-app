'use strict';
// 🧹 the town plans laid over the map, job staff, fortunes, last clean-up. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ POSTBOOK, BUILDINGS, CAREERS, GATES, HAUNT, ITEMS, LK, PROPS, RANCH, ROOMS, SPR, STATIONS, TREES, areaAt, blocked, get, set }) => {
// 🪑 benches, redone: every old bench in town (park and football ground too) is replaced by the new wooden / stone benches, drawn
// from four sides (assets/benches.webp). Each seats two, and whoever sits faces the way the bench does: 'down' (front view),
// 'up' (seen from behind: they sit looking away, the backrest in front of them), 'left' / 'right' (seen from the side).
// Old seat ids are handed on to the bench that replaces them (quests and the map point at some).
{
  const OLD = /^(bench|bench2|bench_stone|o_bench|o_stonebench)$/, gone = [];
  for (let i = PROPS.length - 1; i >= 0; i--) {
    const p = PROPS[i]; if (!OLD.test(p.s) || areaAt(p.x, p.y)?.id !== 'town') continue;
    const ids = []; let ar = null;
    for (let j = STATIONS.length - 1; j >= 0; j--) { const st = STATIONS[j]; if (st.type === 'seat' && Math.hypot(st.x - p.x, st.y - p.y) < 1.6) { ids.unshift(st.id); ar = st.area; STATIONS.splice(j, 1); } }
    gone.push({ s: p.s, x: p.x, y: p.y, ids, ar }); PROPS.splice(i, 1);
  }
  // cleared at the players' request: the L-shaped planters in the square, the pots and the little fountain in the east park, the bench
  // and the ice-cream cart by the fountain square
  const drop = (s, x, y, floor = '.') => { const i = PROPS.findIndex(q => q.s === s && Math.abs(q.x - x) < .3 && Math.abs(q.y - y) < .3); if (i < 0) return; const q = PROPS[i]; PROPS.splice(i, 1); if (get(Math.floor(q.x), Math.floor(q.y - .5)) === 'o') set(Math.floor(q.x), Math.floor(q.y - .5), floor); };
  drop('o_lplanter', 47.4, 31.4); drop('o_lplanter', 52.6, 31.4);
  for (const [s1, x, y] of [['o_tulips', 60.6, 44.7], ['o_roses', 64.6, 44.7], ['flowerbox', 59.6, 47.5], ['bush2', 63.5, 50.05], ['o_tulips', 64.5, 49.95], ['o_tulips', 65.2, 50.1], ['o_roses', 66, 49.95], ['o_topiary', 56.4, 54], ['o_topiary', 61.6, 54], ['flowerbed2', 70.5, 45.2]]) drop(s1, x, y);
  drop('o_fountain2', 59, 53.9); for (let y = 52; y < 54; y++) for (let x = 58; x < 61; x++) if (get(x, y) === 'o') set(x, y, '.');
  drop('cartstall', 62.2, 58.1, 'k'); for (let x = 61; x < 64; x++) if (get(x, 57) === 'o') set(x, 57, 'k');
  { const k = STATIONS.findIndex(st => st.id === 'pshop_sq'); if (k >= 0) STATIONS.splice(k, 1); }
  const SIDE_H = 3.6;
  const bench = (mat, v, x, by, ids = [], ar = null) => {
    PROPS.push({ s: `bn_${mat}_${v}`, x, y: by, ...(v === 'l' || v === 'r' ? { sy: by - SIDE_H } : {}) });
    for (let i = 0; i < 2; i++) {
      const sx = v === 'f' || v === 'b' ? x + (i ? .55 : -.55) : x + (v === 'r' ? .15 : -.15);
      const sy = v === 'f' ? by - .25 : v === 'b' ? by - 1.25 : by - (i ? 2.3 : 1.1);
      STATIONS.push({ id: ids[i] || `seat_n${x}_${by}_${i}`, type: 'seat', label: 'ม้านั่ง', icon: '🪑', x: +sx.toFixed(2), y: +sy.toFixed(2), r: .9, area: ar || areaAt(sx, sy)?.id || 'town', face: { f: 'down', b: 'up', l: 'left', r: 'right' }[v] });
    }
    for (let yy = Math.floor(by - (v === 'l' || v === 'r' ? SIDE_H : 1)); yy <= Math.floor(by - .1); yy++) for (const xx of [Math.floor(x - 1), Math.floor(x), Math.floor(x + 1)]) {   // no tree growing through it
      const t = TREES.findIndex(q => q[0] === xx && q[1] === yy); if (t >= 0) { TREES.splice(t, 1); if (get(xx, yy) === 'T') set(xx, yy, '.'); }
    }
  };
  // where an old bench stood, a new one takes its place, turned to face what is worth looking at
  const at = (x, y) => gone.find(g => Math.abs(g.x - x) < .4 && Math.abs(g.y - y) < .4);
  const used = new Set(), take = (x, y) => { const g = at(x, y); if (g) used.add(g); return g?.ids || []; };
  bench('wood', 'f', 44.6, 30.1, take(44.6, 29.95)); bench('wood', 'f', 55.4, 30.1, take(55.4, 29.95));     // the square: north side looks down at the fountain
  bench('wood', 'b', 44.6, 36.3, take(44.6, 35.95)); bench('wood', 'b', 55.4, 36.3, take(55.4, 35.95));   // south side: their backs to us, facing it
  bench('wood', 'r', 52.4, 61.9, [...take(52.6, 58.2), ...take(52.6, 61.2)]); bench('wood', 'l', 60.8, 61.9);   // fountain square: both sides face the fountain
  take(59, 56.9);                                                                                              // (taken out)
  bench('wood', 'f', 62.6, 44.4, take(62.6, 44.2)); bench('wood', 'f', 73.8, 49.5, take(74.6, 45.6)); take(72, 47); bench('stone', 'f', 80.5, 41.4, take(80.5, 41.2)); take(86.5, 40);   // east park
  bench('stone', 'b', 86, 59.6, take(86, 59.3));                                                              // looking out over the pond
  bench('wood', 'f', 98.5, 59.6, take(98.6, 59.2));                                                           // on the beach (front view: the side view read as a grey post)
  for (const [x, y] of [[9.5, 65.9], [10.5, 72.9], [15.5, 76.9], [20.5, 77.9], [24.5, 78.9], [42.5, 68.9]]) take(x, y);   // the lake gets its own set:
  bench('wood', 'r', 8.2, 69.2); bench('wood', 'l', 43.8, 69.6);                                              // west and east shores facing the water
  bench('wood', 'b', 21.5, 80.4); bench('wood', 'b', 30.5, 80.4);                                             // south shore, looking north over it
  for (const g of gone) if (!used.has(g)) bench(/stone/.test(g.s) ? 'stone' : 'wood', 'f', g.x, +(g.y + .2).toFixed(2), g.ids, g.ar);   // anywhere else: same spot, facing front
}
// 🗺️ the town plan (server/townplan.js): everything above builds the town the old way (rooms keep their order), this puts it where it stands now
const PLAN = { get, set, SPR, BUILDINGS, STATIONS, PROPS, TREES, ROOMS, GATES, RANCH, POSTBOOK }, UND = require('./townplan').apply(PLAN);
require('./villageplan').apply({ ...PLAN, UND });   // 🏘️ and the village its own
require('./templeplan').apply({ ...PLAN, UND, HAUNT, LK });   // 🛕 the temple too
require('./toxicplan').apply({ ...PLAN, UND });   // ☠️ and the poisoned forest
require('./seaplan').apply({ ...PLAN, UND });   // 🛖 and the village on the water (closed: admins only)
// trash bins beggars can dig through (one station in front of each bin in town)
PROPS.filter(p => /bin/.test(p.s) && areaAt(p.x, p.y)?.id === 'town').forEach((p, i) => STATIONS.push({ id: 'trash' + i, type: 'trash', label: 'ถังขยะ', icon: '🗑️', x: p.x, y: p.y + .7, r: 1.1, area: 'town' }));
// 📕 the 10 secret tomes (server/tomes.js) wait beside these doors; invisible until you stand on one
require('./tomes').TOMES.forEach((t, n) => { const d = STATIONS.find(s => s.id === 'door_' + t.bld || s.id === t.bld); if (d) STATIONS.push({ id: 'tome' + n, type: 'tome', n, label: 'มีบางอย่างซ่อนอยู่', icon: '✨', x: +(d.x + t.dx).toFixed(2), y: +(d.y + (t.dy || 0)).toFixed(2), r: .9, bx: d.x, by: d.y, area: d.area || 'town' }); });
// ================================================================= job staff: an NPC at every place that hires (and the rod seller)
// Each gets its own talk spot next to the place's counter, so talking to staff and using the place are separate.
{
  const near = (s, x, y) => STATIONS.some(o => o !== s && o.area === s.area && Math.hypot(o.x - x, o.y - y) < 1.7);
  const spots = [[2.6, 0], [-2.6, 0], [2.6, 1.2], [-2.6, 1.2], [3.2, -1], [-3.2, -1], [0, 2.2], [3.4, 2], [-3.4, 2], [1.6, 2.4], [-1.6, 2.4]];
  const want = [...Object.entries(CAREERS).filter(([, c]) => c.where).map(([k, c]) => [k, c.where]), ['fishing', 'fishclub']];
  for (const [key, where] of want) {
    const s = STATIONS.find(x => x.id === where); if (!s) continue;
    const fixed = { chef: [s.x - 3.7, s.y + 4.35], thug: [s.x + 5.4, s.y + .15], photographer: [44.4, 30.5], beggar: [46.6, 23.4] }[key];   // 📷 Focus: on the square's west side, across from the guide · 🥣 Uncle Juk: right of the square's motorbike stand (user-set 17 Dec)   // 😎 Suea: on the pavement, right of Jae Sri (not in the road; the client stacks their name tags)   // Chef Mee: the quiet lower left corner, away from the whole row of stoves, sink and counter: next to them the button took the wrong one (players' report 25 Dec)
    const ok = fixed || spots.slice(key === 'thug' ? 1 : 0 /* 😎 not on top of Jae Sri */).map(([dx, dy]) => [s.x + dx, s.y + dy]).find(([x, y]) => areaAt(x, y)?.id === s.area && !blocked(x, y, 0.36) && !near(s, x, y)) || [s.x + 1.5, s.y];
    STATIONS.push({ id: 'staff_' + key, type: 'staff', career: key, at: where, label: 'เจ้าหน้าที่', icon: '💬', x: ok[0], y: ok[1], r: 1.3, area: fixed ? areaAt(ok[0], ok[1]).id : s.area });
  }
  // the private detective's office: in front of the town library (a closed building), so the officer stands outside
  { const r = ROOMS.find(q => q.id === 'r_inn');   // in the library, in front of the office desk
    STATIONS.push({ id: 'staff_detective', type: 'staff', career: 'detective', at: 'staff_detective', label: 'สำนักงานนักสืบ (ในหอสมุดเมือง)', icon: '🕵️', x: r.x + 13.0, y: r.y + 6.1, r: 1.3, area: r.id });
    for (const [i, dx, dy] of [[1, 2.6, 11.3], [2, 12.3, 11.4], [3, 13.3, 11.4]]) STATIONS.push({ id: 'seat_lib' + i, type: 'seat', label: 'ที่นั่งอ่านหนังสือ', icon: '📖', room: r.id, area: r.id, x: r.x + dx, y: r.y + dy - .25, r: 1.1 }); }
}

// easter eggs: the wishing fountain, the disguised mayor, the legendary fish and the secret signs
const EGG = { wishCost: 10, wishWin: 1000, wishOdds: 50, wishDay: 30, legend: { x: 42.6, y: 63.3, r: 2.8, odds: .25 }, secretGems: 5, secretFrame: 30, mayorGems: 3 };
const FORTUNES = [
  'วันนี้ปลาหายากจะกินเบ็ดคุณ', 'จะมีคนแปลกหน้าทักคุณก่อน แล้วกลายเป็นเพื่อนสนิท', 'เงินจะไหลมาเทมา... แต่ก็จะไหลออกเหมือนกัน', 'อย่าเพิ่งขายการ์ดบริษัทวันนี้ รออีกนิด',
  'ของที่คุณตามหาอยู่ใกล้กว่าที่คิด', 'วันนี้เหมาะกับการกินของอร่อยๆ สักมื้อ', 'มีคนแอบชื่นชมคุณอยู่นะ', 'ดวงการงานรุ่งเรือง เจ้านายจะยิ้มให้',
  'ระวังเดินชนเสาไฟ', 'ลองเดินไปมุมที่ไม่เคยไป อาจเจออะไรดีๆ', 'คืนนี้ดาวสวย ฟ้าเปิด', 'สัตว์เลี้ยงของคุณรักคุณมากกว่าที่คิด',
  'โชคดีจะมาตอนที่คุณไม่ทันตั้งตัว', 'วันนี้เหมาะกับการโทรหาเพื่อนเก่า', 'น้ำพุบอกว่า... ขอเหรียญอีกสักเหรียญ', 'ดวงความรักสดใส ยิ้มเยอะๆ นะ',
  'เที่ยงคืนเป็นเวลาของสิ่งแปลกประหลาด', 'คนที่เดินผ่านคุณไปเมื่อกี้ อาจไม่ใช่คนธรรมดา', 'อดทนอีกนิด สิ่งที่รอจะมาถึง', 'วันนี้ใครให้อะไร รับไว้ด้วยรอยยิ้ม',
];
// 🔮 tarot reading at the fortune teller's tent: pick a topic (money / work / love), draw ONE card (upright or reversed), once a day.
// s = [upright, reversed] omen: 1 good, 0 neutral, -1 warning. A good omen pays a small bonus.
const FORTUNE = { price: 50, perDay: 1, bonus: 30, topics: { money: ['💰', 'การเงิน'], work: ['💼', 'การงาน'], love: ['💖', 'ความรัก'] } };
const TAROT = {   // key order = card order in assets/tarot.webp (see tools/build_tarot.py)
  fool:       { n: 'ไพ่ผู้เริ่มต้น (The Fool)', s: [1, -1],
    up: { money: 'มีโอกาสหาเงินทางใหม่ๆ ลองเสี่ยงเล็กน้อยได้ แต่อย่าทุ่มหมดตัว', work: 'เริ่มงานหรือไอเดียใหม่ได้เลย วันนี้ใจกล้าจะพาไปไกล', love: 'ความสัมพันธ์ใหม่กำลังจะเริ่ม เปิดใจให้คนแปลกหน้าสักนิด' },
    rev: { money: 'ระวังใช้เงินไม่คิด ของที่อยากได้ตอนนี้อาจไม่จำเป็น', work: 'อย่าเพิ่งรีบตัดสินใจเรื่องงาน คิดให้รอบคอบก่อน', love: 'ระวังพูดหรือทำอะไรหุนหัน อาจทำให้คนที่รักเข้าใจผิด' } },
  magician:   { n: 'ไพ่นักมายากล (The Magician)', s: [1, -1],
    up: { money: 'คุณมีฝีมือหาเงินอยู่ในมือแล้ว ลงมือทำเลยวันนี้', work: 'ความสามารถของคุณโดดเด่น เหมาะกับการนำเสนอหรือเริ่มโปรเจกต์', love: 'เสน่ห์ของคุณเปล่งประกาย พูดอะไรคนก็อยากฟัง' },
    rev: { money: 'ระวังคำชวนลงทุนที่ฟังดีเกินจริง', work: 'อย่าพูดเกินความจริงกับเพื่อนร่วมงานหรือลูกค้า', love: 'มีคนพูดหวานเกินไป ลองดูการกระทำมากกว่าคำพูด' } },
  priestess:  { n: 'ไพ่นักบวชหญิง (The High Priestess)', s: [0, -1],
    up: { money: 'อย่าเพิ่งรีบ เก็บข้อมูลก่อนตัดสินใจเรื่องเงิน', work: 'เชื่อสัญชาตญาณของคุณ มีคำตอบอยู่ในใจแล้ว', love: 'ความรู้สึกลึกๆ ของคุณถูกต้อง ฟังเสียงหัวใจให้มาก' },
    rev: { money: 'มีค่าใช้จ่ายซ่อนอยู่ ตรวจรายการให้ละเอียด', work: 'มีบางอย่างที่ยังไม่ถูกบอก ลองถามให้ชัดก่อน', love: 'อย่าเก็บความรู้สึกไว้คนเดียว ลองพูดออกมาตรงๆ' } },
  empress:    { n: 'ไพ่จักรพรรดินี (The Empress)', s: [1, 0],
    up: { money: 'ความอุดมสมบูรณ์กำลังมา ผลงานที่ลงแรงไว้จะออกดอกผล', work: 'งานที่ใส่ใจดูแลมาตลอดจะได้รับคำชม', love: 'ความรักอบอุ่นและเติบโต เหมาะกับการดูแลคนที่รัก' },
    rev: { money: 'ใช้จ่ายให้ตัวเองบ้าง แต่อย่าฟุ่มเฟือยเกินไป', work: 'พักผ่อนให้พอ อย่าให้งานกินเวลาชีวิตทั้งหมด', love: 'อย่าลืมรักตัวเองก่อน แล้วความรักจะดีขึ้นเอง' } },
  emperor:    { n: 'ไพ่จักรพรรดิ (The Emperor)', s: [1, -1],
    up: { money: 'การวางแผนการเงินที่มั่นคงจะให้ผลดี ออมเพิ่มได้', work: 'ผู้นำและความรับผิดชอบของคุณจะเป็นที่ยอมรับ', love: 'ความรักที่มั่นคงและเชื่อถือได้ กำลังอยู่ใกล้คุณ' },
    rev: { money: 'ระวังยึดติดกับความคิดเดิมเรื่องเงินมากเกินไป', work: 'อย่าดื้อ ลองฟังความเห็นของคนอื่นบ้าง', love: 'ระวังการควบคุมกันเกินไป ให้พื้นที่แก่กันบ้าง' } },
  hierophant: { n: 'ไพ่พระสังฆราช (The Hierophant)', s: [1, 0],
    up: { money: 'ผู้ใหญ่ใจดีหรือคนมีประสบการณ์จะแนะนำเรื่องเงินให้', work: 'เรียนรู้จากรุ่นพี่แล้วจะก้าวหน้าเร็วขึ้น', love: 'ความรักแบบดั้งเดิม ซื่อตรง จริงใจ จะนำโชคมาให้' },
    rev: { money: 'ไม่ต้องทำตามคนอื่นเสมอไป ลองหาวิธีของตัวเอง', work: 'วิธีเดิมๆ อาจไม่เวิร์กแล้ว ลองคิดนอกกรอบ', love: 'อย่ายึดกฎของใครมากเกินไป ทำตามใจตัวเองบ้าง' } },
  chariot:    { n: 'ไพ่รถศึก (The Chariot)', s: [1, -1],
    up: { money: 'ความมุ่งมั่นจะพาคุณถึงเป้าหมายทางการเงิน', work: 'ลุยเต็มที่ได้เลย งานเดินหน้าและชนะอุปสรรค', love: 'ถ้าชอบใครอยู่ วันนี้กล้าก้าวเข้าไปได้' },
    rev: { money: 'ไปเร็วเกินไปอาจพลาด ชะลอและเช็กตัวเลขอีกที', work: 'ระวังรีบจนงานผิดพลาด ใจเย็นลงสักนิด', love: 'อย่าฝืนเร่งความสัมพันธ์ ให้เวลาแก่กัน' } },
  strength:   { n: 'ไพ่พลัง (Strength)', s: [1, 0],
    up: { money: 'ความอดทนและใจเย็นจะช่วยให้การเงินมั่นคง', work: 'คุณรับมือแรงกดดันได้ดี งานยากวันนี้ผ่านไปได้', love: 'ความอ่อนโยนและความเข้าใจชนะใจคนที่รัก' },
    rev: { money: 'ช่วงนี้ใจอาจไม่มั่นใจเรื่องเงิน อย่าเพิ่งตัดสินใจใหญ่', work: 'ใจอ่อนแรงนิดหน่อย ขอกำลังใจจากเพื่อนร่วมงานได้', love: 'อย่ากลัวที่จะอ่อนแอต่อหน้าคนที่ไว้ใจ' } } };
// food no longer gives energy (energy comes back by sleeping at home or at the amusement park)
for (const it of Object.values(ITEMS)) if (it.eat && it.eat.energy && !it.keepEnergy) { delete it.eat.energy; if (!Object.keys(it.eat).length) it.eat.happy = 2; }
// what the plant nursery sells: every garden piece, plus the potted plants for indoors
const PLANT_INDOOR = ['xfern', 'xbonsai', 'xtree', 'xplantx', 'xvases', 'xflowers', 'xopalm', 'xotree', 'xotulip', 'xoroses', 'xopot', 'xocactus', 'xobowl', 'xoplanter'];
// 🧹 taken out everywhere at the players' request: the rock lily ponds, the wooden pavilion, the beach umbrellas with their tables and
// deckchairs, and the big wooden flower troughs. The ground they stood on goes back to whatever surrounds it (sand on the beach).
{
  const GONE = /^(pond|b_pavilion|parasol|parasol2|deckchair|flowerbed2)$/;
  for (let i = PROPS.length - 1; i >= 0; i--) {
    const q = PROPS[i]; if (!GONE.test(q.s)) continue; PROPS.splice(i, 1);
    const x = Math.floor(q.x), y = Math.floor(q.y - .5);
    if ('og'.includes(get(x, y)) && !PROPS.some(o => Math.floor(o.x) === x && Math.floor(o.y - .5) === y)) {
      const n = {}; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = get(x + dx, y + dy); if (c && '.sckm,'.includes(c)) n[c] = (n[c] || 0) + 1; }
      set(x, y, Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '.');
    }
  }
}

return { EGG, FORTUNE, FORTUNES, PLANT_INDOOR, TAROT, UND };
};
