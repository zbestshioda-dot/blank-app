'use strict';
// 📔 สมุดเที่ยวเมือง (24 Dec): everything the town has on one page, 24 stamps in 6 rows of 4. Tried it once = a stamp, for good; a full row = gems.
// + บอกถูกจังหวะ: right after you did something, one short line about the thing that goes with it. One a day.
// Pure rules (no sockets): index.js looks after every change of a player, pays and sends; public/tour.js draws. Design: docs/design/town_book.md
// a.tour = { s: { key: day of the stamp, 0 = from before the book }, r: rows paid (6 = the whole book), hd day of the last hint, hn: { key: times told },
//   n / l / nn / nw the thing of the day (daily), op opened the book, go: { key: 1 } "take me there" tapped, w how many of those got their stamp, hs / ht hints shown / tapped, off no hints, ev: { key: 1 } things no saved field tells }
const PAY = 5, PAY_ALL = 20;            // gems: a full row / the whole book, once each
const HINT_MAX = 2;                     // the same thing is told twice at most, ever
const num = (a, k) => +(a.stats?.[k] || 0) > 0, any = o => !!o && Object.keys(o).length > 0;

// t: name (short: it stands under a stamp) · h: what you do there · c: what it costs to try ('' = free) · min: money you should have before we send you
// (home: the two vegetable beds every home comes with do not count)
// at: a place (station id) or '' = the page opens what it needs · done(a): read from what the server already saves, so old players get theirs at once
const ROWS = [
  ['หาเงิน', ['fish', 'job', 'market', 'lotto']],
  ['บ้านของเรา', ['home', 'veg', 'cook', 'pet']],
  ['เที่ยวเล่น', ['ride', 'claw', 'arcade', 'sing']],
  ['ลุ้นและลึกลับ', ['pray', 'tarot', 'cave', 'haunt']],
  ['ผู้คน', ['gift', 'friend', 'story', 'gang']],
  ['ดูแลตัวเอง', ['uni', 'gym', 'dress', 'car']],
];
const STAMPS = {
  fish: { t: 'ตกปลา', h: 'ยืนริมน้ำที่ไหนก็ได้ กดปุ่มใหญ่ แล้วเอาปลาไปขาย', c: '', at: '', done: a => any(a.fishdex) || num(a, 'sold') },
  job: { t: 'ทำงาน', h: 'สมัครอาชีพ รับงานจากหัวหน้า จบงานได้ค่าจ้าง', c: '', at: '', done: a => num(a, 'jobDone') || num(a, 'jobmis') || num(a, 'shifts') },
  market: { t: 'ตลาดกลาง', h: 'ฝากของขายให้ผู้เล่นคนอื่น ตั้งราคาเองได้', c: '', at: 'market', done: a => num(a, 'psold') || (a.listings || []).length > 0 },
  lotto: { t: 'ลอตเตอรี่', h: 'ซื้อกับคนขายแถวน้ำพุ ลุ้นรางวัลใหญ่ 3 ล้าน', c: 'ใบละ 100 LC', min: 100, at: 'lotto', done: a => num(a, 'lotto') || any(a.lotto?.nums) },
  home: { t: 'แต่งบ้าน', h: 'กลับบ้านของเรา แล้ววางเฟอร์นิเจอร์ชิ้นแรก', c: '', at: '', done: a => Object.keys(a.fpos || {}).some(k => !/^gfield/.test(k)) },
  veg: { t: 'ปลูกผัก', h: 'ปลูกในสวนหน้าบ้าน กลับมาเก็บไปขายหรือทำกิน', c: '', at: '', done: a => num(a, 'harvest') },
  cook: { t: 'ทำอาหาร', h: 'เอาผักกับปลามาทำกับข้าวที่ครัวใหญ่', c: '', at: 'kitchen', done: a => num(a, 'cooked') },
  pet: { t: 'สัตว์เลี้ยง', h: 'รับน้องกลับบ้าน เดินตามเราไปทั่วเมือง', c: 'เริ่ม 500 LC', min: 500, at: 'petshop1', done: a => (a.pets || []).length > 0 },
  ride: { t: 'สวนสนุก', h: 'ขึ้นชิงช้าสวรรค์ ม้าหมุน รถไฟเหาะ เล่นฟรีทุกเครื่อง', c: '', at: 'ride_ferris', done: a => num(a, 'rides') },
  claw: { t: 'ตู้คีบตุ๊กตา', h: 'คีบได้เก็บสะสมในสมุดชีวิต', c: 'ครั้งละ 30 LC', min: 30, at: 'clawst', done: a => num(a, 'claw') },
  arcade: { t: 'เกมตู้', h: 'ชู้ตบาส ทุบตัวตุ่น เต้น เก็บตั๋วไปแลกของ', c: 'ครั้งละ 20 LC', min: 20, at: 'ad_hoopm', done: a => num(a, 'arcade') },
  sing: { t: 'คาราโอเกะ', h: 'ขึ้นเวทีในบาร์ ร้องสักเพลง คนอื่นให้ทิปได้', c: '', at: 'bstage', done: a => num(a, 'sing') },
  pray: { t: 'ไหว้พระ', h: 'ไหว้ครั้งแรกของวัน ได้เงินกับแรงกลับมา', c: 'ครั้งละ 20 LC', min: 40, at: 'wat_pray', done: a => num(a, 'pray') },
  tarot: { t: 'ดูดวง', h: 'เปิดไพ่ดูเงิน งาน ความรัก หรือผูกดวงจากวันเกิดฟรี', c: 'วันละครั้ง 50 LC', min: 50, at: 'fortune', done: a => num(a, 'tarot') },
  cave: { t: 'ถ้ำสมบัติ', h: 'ลงไปทีละชั้น ยิ่งลึกยิ่งได้เยอะ พอใจเมื่อไหร่ค่อยออก', c: 'รอบละ 300 LC', min: 300, at: 'cave', done: a => num(a, 'dungeon') },
  haunt: { t: 'บ้านผีสิง', h: 'หากุญแจ หนีผี เล่นคนเดียวหรือกับเพื่อนก็ได้', c: 'คนละ 100 LC', min: 100, at: 'haunt', done: () => false },
  gift: { t: 'ชาวเมือง', h: 'ให้ของขวัญคนที่ชอบ สนิทแล้วเขาเล่าเรื่องลับให้ฟัง', c: '', at: '', done: a => Object.values(a.folk || {}).some(f => f?.gift || f?.mg) },
  friend: { t: 'เพื่อน', h: 'เก็บเบอร์ผู้เล่นอื่นไว้ โทรหาและไปหาได้', c: '', at: '', done: a => (Array.isArray(a.contacts) ? a.contacts.length : Object.keys(a.contacts || {}).length) > 0 },
  story: { t: 'รถสาย 99', h: 'เนื้อเรื่องหลัก ความลับของรถเมล์ที่หายไป', c: '', at: '', done: a => !!a.ms && ((a.ms.ch || 0) > 0 || (a.ms.st || 0) > 0 || (a.ms.run || 1) > 1) || any(a.endings) },
  gang: { t: 'แก๊ง', h: 'เข้าแก๊งเพื่อน หรือตั้งเอง ช่วยกันยึดย่าน', c: '', at: '', done: a => !!a.gang },
  uni: { t: 'มหาลัย', h: 'เรียนเป็นเกมสั้นๆ จบคาบได้ EXP อาชีพ', c: 'เริ่ม 1,500 LC', min: 1500, at: 'school', done: a => (a.classes || 0) > 0 || num(a, 'degree') || num(a, 'taught') },
  gym: { t: 'ฟิตเนส', h: 'วิ่งหรือปั่นจักรยาน แรงเต็มได้เกิน 100', c: 'วันละ 150 LC', min: 150, at: 'gym', done: a => (a.gymT || 0) > 0 || (a.gymPass || 0) > 0 },
  dress: { t: 'ชุดใหม่', h: 'ซื้อชุดที่ร้านแฟชั่น หรือเปลี่ยนทรงผม', c: 'เริ่ม 300 LC', min: 300, at: 'fashion', done: a => (a.outfits || []).length > 0 || Object.values(a.wardrobe || {}).reduce((n, L) => n + (L?.length || 0), 0) > 3 },
  car: { t: 'รถคันแรก', h: 'มีรถแล้วไปไหนก็เร็วขึ้น เริ่มที่จักรยานได้', c: 'เริ่ม 4,000 LC', min: 4000, at: 'dealer', done: a => (a.vehicles || []).length > 0 },
};
const KEYS = ROWS.flatMap(r => r[1]);
// ☀️ "วันนี้ลองอันนี้" also knows these, for who has most stamps already: no stamp of their own. go = where the button leads (goTo in public/tour.js) · pic = public/assets/ · can(a) = only for them
const DROP = require('./outfitdrop');
const MORE = {
  works: { t: 'สร้างศาลาด้วยกัน', h: 'เอาไม้ ผ้า เปลือกหอย หรืออาหารไปส่งที่กล่องหน้าน้ำพุ ศาลาริมน้ำจะค่อยๆ สูงขึ้นให้เห็น', c: '', go: 's:proj_box', pic: 'bld/b_market', can: () => require('./works').open, done: a => num(a, 'works') },
  craft: { t: 'โรงช่างคราฟ', h: 'เอาแร่กับของในกระเป๋ามาทำเฟอร์นิเจอร์และเครื่องมือใช้เอง', c: '', go: 's:workshop', pic: 'bld/xed_craft', done: a => num(a, 'crafted') },
  goal: { t: 'เตะบอล', h: 'ลงสนามแล้ววิ่งชนลูกได้เลย ยิงให้เข้าสักลูก', c: '', go: 'p:67,107', pic: 'bld/i_ball', done: a => num(a, 'goals') },
  tome: { t: 'ตำราลับ 10 เล่ม', h: 'หนังสือซ่อนอยู่ทั่วเมือง ไปอ่านคำใบ้ที่หอสมุด เจอเล่มแรกได้เพชร', c: '', go: 's:library', pic: 'bld/i_books', done: a => (a.tome || []).length > 0 },
  toy: { t: 'ตุ๊กตาที่บ้าน', h: 'ตุ๊กตาจากตู้คีบวางบนเตียงหรือโซฟาได้ กดที่ตุ๊กตาในกระเป๋า', c: '', go: 'w:bag', pic: 'bld/pg_bear', can: a => !!a.hown && Object.keys(a.inv || {}).some(k => /^py_/.test(k) && a.inv[k] > 0), done: a => (a.furniture || []).some(k => /^p[lg]_/.test(k)) },
  paint: { t: 'ทำสีรถ', h: 'ช่างเปี๊ยกพ่นสีใหม่ให้ เลือกได้กว่า 30 สี เพื่อนเห็นด้วย', c: 'คันละ 1,500 LC', min: 3000, go: 's:paintshop', pic: 'vshop/vespa', can: a => (a.vehicles || []).length > 0, done: a => any(a.vpaint) },
  zgard: { t: 'จ้างซอมบี้คนสวน', h: 'พี่เปื่อยมาเดินรดน้ำในสวนให้ทั้งวัน กดที่แปลงดินแล้วจ้างได้เลย', c: 'วันละ 3,000 LC', min: 8000, go: 'w:myhome', pic: 'gardz_h', can: a => !!a.hown && (a.furniture || []).some(k => String(k).startsWith('gsoil')), done: a => (a.gdn || 0) > 0 },
  hhand: { t: 'จ้างลุงขันดูแลไก่', h: 'ลุงขันให้อาหารไก่และเก็บไข่เข้ากระเป๋าให้ทุกเช้า แม้ตอนคุณไม่อยู่', c: 'วันละ 300 LC', min: 2000, go: 'w:hens', pic: 'items2/r_egg', can: a => !!a.hen, done: a => !!a.hen?.hp },
  picker: { t: 'จ้างป้าสอยเก็บผัก', h: 'ป้าสอยเก็บผักที่โตแล้วในสวนใส่กระเป๋าให้ แม้ตอนคุณไม่อยู่ กดที่แปลงดินแล้วจ้างได้เลย', c: 'วันละ 3,000 LC', min: 8000, go: 'w:myhome', pic: 'bld/i_basket', can: a => !!a.hown && (a.furniture || []).some(k => String(k).startsWith('gsoil')), done: a => !!a.pk },
  hpet: { t: 'สัตว์เลี้ยงอยู่ในบ้าน', h: 'ให้สัตว์เลี้ยงเดินเล่นอยู่ในบ้านได้พร้อมกันหลายตัว เพื่อนมาเยี่ยมก็เห็น', c: '', go: 'w:pets', pic: 'bld/pg_bear', can: a => !!a.hown && (a.pets || []).length > 0, done: a => (a.hpet || []).length > 0 },
  hens: { t: 'เลี้ยงไก่กับโอ่งดอง', h: 'เย็นให้อาหาร เช้ามาเก็บไข่ ของเหลือในกระเป๋าเอาลงโอ่งดองได้ มีสูตรลับ 6 สูตร', c: 'เริ่ม 2,500 LC', min: 5000, go: 'w:hens', pic: 'bld/hc_1', can: a => !!a.hown, done: a => !!a.hen },
  neigh: { t: 'ลานเพื่อนบ้าน', h: 'ส่งปิ่นโตต่อให้คนแปลกหน้า ทายเรื่องหลอก ให้อาหารไก่แทนเพื่อน แล้วสองทุ่มครึ่งมากินชาบูด้วยกัน', c: '', go: 'w:neigh', pic: 'bld/nbpot_3', done: a => num(a, 'pinto') || num(a, 'taleguess') || num(a, 'hencare') || num(a, 'potdrop') },
  drop: { t: 'ชุดใหม่ทุกศุกร์', h: 'ร้านแฟชั่นมีชุดใหม่ทุกวันศุกร์ 18:00 น. ลองใส่ดูก่อนซื้อได้', c: 'เริ่ม 79,000 LC', min: 79000, go: 's:fashion', pic: 'hud/wardrobe', can: () => DROP.last(DROP.clock.now()) >= 0, done: a => (a.outfits || []).some(k => /^island/.test(k)) },
  lifework: { t: 'รับจ้างใน LifeWork', h: 'รับงานจากผู้เล่นคนอื่น หรือจ้างเขามารดน้ำ ตกปลาให้ ต่อราคากันในแชทได้', c: '', go: 'w:lifework', pic: 'phapp2/lifework', can: a => !a.guest, done: a => num(a, 'lifework') || !!a.lw },
  tank: { t: 'ตู้ปลาที่บ้าน', h: 'ซื้อตู้ไปวาง แล้วเอาปลาที่ตกได้มาเลี้ยงโชว์', c: 'ตู้เริ่ม 12,000 LC', min: 20000, go: 's:furnshop', pic: 'bld/x_aquarium', can: a => !!a.hown, done: a => (a.aq || []).length > 0 },
};

// 💡 what just happened → what goes with it (the first one without a stamp is told)
const HINTS = {
  sold: [['market', 'ฝากขายที่ตลาดกลาง อาจได้แพงกว่านี้'], ['cook', 'ปลาเอาไปทำกับข้าวที่ครัวใหญ่ได้ด้วย']],
  harvest: [['cook', 'ผักที่เก็บมา ทำกับข้าวที่ครัวใหญ่ได้'], ['market', 'ผักฝากขายที่ตลาดกลางได้']],
  cooked: [['market', 'กับข้าวที่ทำ ฝากขายที่ตลาดกลางได้'], ['gift', 'ทำของอร่อยแล้ว ลองเอาไปฝากชาวเมืองสิ']],
  jobDone: [['car', 'เงินพอซื้อจักรยานแล้ว ไปทำงานเร็วขึ้น'], ['uni', 'เรียนมหาลัย เลเวลงานขึ้นด้วย ไม่ใช่แค่วุฒิ'], ['gym', 'ทำงานเหนื่อยไหม ไปฟิตเนส แรงเต็มได้เกิน 100']],
  rides: [['claw', 'ข้างๆ มีตู้คีบตุ๊กตา ลองมือไหม'], ['arcade', 'เกมตู้อยู่ใกล้ๆ เล่นแล้วได้ตั๋วแลกของ']],
  claw: [['arcade', 'เกมตู้อยู่ใกล้ๆ เล่นแล้วได้ตั๋วแลกของ'], ['ride', 'เครื่องเล่นสวนสนุกขึ้นฟรีทุกเครื่อง']],
  arcade: [['claw', 'ตู้คีบตุ๊กตาอยู่ใกล้ๆ ลองมือไหม'], ['ride', 'เครื่องเล่นสวนสนุกขึ้นฟรีทุกเครื่อง']],
  pray: [['tarot', 'อยากรู้ดวงวันนี้ ลองให้แม่หมอเปิดไพ่ดู'], ['lotto', 'ไหว้พระมาแล้ว ลองเสี่ยงหวยสักใบไหม'], ['haunt', 'ในเขตวัดมีบ้านร้าง เขาว่ามีผี กล้าเข้าไหม']],
  tarot: [['lotto', 'รู้ดวงแล้ว ลองเสี่ยงหวยสักใบไหม'], ['pray', 'ไปไหว้พระต่อ ครั้งแรกของวันได้เงินด้วย']],
  lotto: [['pray', 'ไหว้พระขอพรก่อนหวยออก ได้เงินติดมือด้วย'], ['tarot', 'อยากรู้ดวงวันนี้ ลองให้แม่หมอเปิดไพ่ดู']],
  folktalk: [['gift', 'ให้ของขวัญเขาดูสิ สนิทกันเร็วขึ้น'], ['story', 'มีเรื่องลับของรถสาย 99 รอคนไปสืบ']],
  hplace: [['veg', 'สวนหน้าบ้านปลูกผักขายได้นะ'], ['pet', 'บ้านสวยแล้ว ขาดแค่น้องสักตัว']],
  friend: [['gang', 'มีเพื่อนแล้ว ตั้งแก๊งด้วยกันไหม'], ['haunt', 'ชวนเพื่อนไปบ้านผีสิงสิ เล่นด้วยกันได้']],
  dungeon: [['gym', 'แรงหมดเร็วไหม ไปฟิตเนส แรงเต็มได้เกิน 100'], ['haunt', 'ใจกล้าขนาดนี้ ลองบ้านผีสิงในเขตวัดดูไหม']],
};

const make = a => a.tour || (a.tour = { s: {}, r: [] });
const has = (a, k) => a.tour?.s?.[k] !== undefined;
const tried = (a, k) => { try { return !!a.tour?.ev?.[k] || !!STAMPS[k].done(a); } catch { return false; } };
// look what is new. The first look ever fills the book silently (day 0); later ones return the keys that just got their stamp
function sync(a, day) {
  const first = !a.tour, T = make(a), got = [];
  for (const k of KEYS) if (T.s[k] === undefined && tried(a, k)) { T.s[k] = first ? 0 : day; if (!first) { got.push(k); if (T.go?.[k]) T.w = (T.w || 0) + 1; } }
  return { first, got };
}
// ☀️ one thing a day never tried yet, the same one until midnight: T.n = { d day, k key, ok tried }, T.l = { key: day it was last put forward }, T.nn / T.nw = put forward / really tried that day
// First what was never put forward, then the row nearest to full, then the cheap ones. NOT = the page's other cards are about these. true = something changed
const NOT = ['gift', 'job', 'story'], thing = k => STAMPS[k] || MORE[k], knows = (a, k) => STAMPS[k] ? has(a, k) : (() => { try { return !!MORE[k].done(a); } catch { return false; } })();
function daily(a, day) {
  const T = a.tour; if (!T) return false;
  if (T.n?.d === day && thing(T.n.k)) { if (T.n.ok || !knows(a, T.n.k)) return false; T.n.ok = 1; T.nw = (T.nw || 0) + 1; return true; }
  const left = k => { const r = ROWS.find(r => r[1].includes(k)); return r ? r[1].filter(q => !has(a, q)).length : 5; }, min = k => thing(k).min || 0;
  const L = [...KEYS, ...Object.keys(MORE)].filter(k => !NOT.includes(k) && !knows(a, k) && (a.money || 0) >= min(k) && (!MORE[k]?.can || MORE[k].can(a)));
  if (!L.length) { if (!T.n) return false; delete T.n; return true; }
  const k = L.map((k, i) => [T.l?.[k] || 0, left(k), min(k), i, k]).sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || p[3] - q[3])[0][4];
  T.n = { d: day, k }; T.l = { ...(T.l || {}), [k]: day }; T.nn = (T.nn || 0) + 1; return true;
}
const mark = (a, k) => { const T = make(a); if (!STAMPS[k] || T.ev?.[k]) return false; T.ev = { ...(T.ev || {}), [k]: 1 }; return true; };   // something no saved field tells
const full = (a, i) => i === ROWS.length ? KEYS.every(k => has(a, k)) : !!ROWS[i] && ROWS[i][1].every(k => has(a, k));
// a full row (0-5) or the whole book (6): gems, once. 0 = not full, or taken before
function claim(a, i) {
  const T = a.tour; if (!T || !Number.isInteger(i) || i < 0 || i > ROWS.length || T.r.includes(i) || !full(a, i)) return 0;
  T.r.push(i); return i === ROWS.length ? PAY_ALL : PAY;
}
// 💡 null, or [key, text]. calm: false while the newcomers' signs still come up by themselves
function hint(a, ev, today, calm = true) {
  const T = a.tour; if (!calm || !T || T.off || T.hd === today) return null;
  const f = (HINTS[ev] || []).find(([k]) => !has(a, k) && (T.hn?.[k] || 0) < HINT_MAX && (a.money || 0) >= (STAMPS[k].min || 0)); if (!f) return null;
  T.hd = today; T.hn = { ...(T.hn || {}), [f[0]]: (T.hn?.[f[0]] || 0) + 1 }; T.hs = (T.hs || 0) + 1; return f;
}
function op(a, m) {   // small things the page tells: opened · "take me there" (h: from the hint) · hints on / off
  const T = make(a);
  if (m.op === 'open') { if (T.op) return false; T.op = 1; return true; }
  if (m.op === 'go' && Object.hasOwn(STAMPS, String(m.k))) { if (m.h) T.ht = (T.ht || 0) + 1; T.go = { ...(T.go || {}), [m.k]: 1 }; return true; }
  if (m.op === 'off') { if (m.on) delete T.off; else T.off = 1; return true; }
  return false;
}
const view = a => { const T = a.tour; return T ? { s: T.s, r: T.r, off: T.off ? 1 : 0, op: T.op ? 1 : 0, n: T.n ? [T.n.k, T.n.ok || 0] : null } : null; };
const book = () => ({ rows: ROWS, pay: PAY, all: PAY_ALL, st: Object.fromEntries(KEYS.map(k => { const { t, h, c, at, min } = STAMPS[k]; return [k, { t, h, c, at, min: min || 0 }]; })), more: Object.fromEntries(Object.entries(MORE).map(([k, { t, h, c, go, pic }]) => [k, { t, h, c, go, pic }])) });   // sent once at login
// 📊 God page: who opened it, who was taken somewhere and really tried it, the hints, the stamps fewest people have
function stats(list) {
  const L = list.filter(a => a.tour), sum = f => L.reduce((s, a) => s + (f(a.tour) || 0), 0), has1 = f => L.filter(a => f(a.tour)).length;
  return { n: L.length, op: has1(T => T.op), go: sum(T => Object.keys(T.go || {}).length), w: sum(T => T.w), hs: sum(T => T.hs), ht: sum(T => T.ht), nn: sum(T => T.nn), nw: sum(T => T.nw), off: has1(T => T.off), row: has1(T => T.r.length), all: has1(T => T.r.includes(ROWS.length)),
    low: KEYS.map(k => [STAMPS[k].t, L.filter(a => has(a, k)).length]).sort((p, q) => p[1] - q[1]).slice(0, 8) };
}
module.exports = { PAY, PAY_ALL, HINT_MAX, ROWS, STAMPS, KEYS, MORE, NOT, HINTS, sync, daily, mark, has, full, claim, hint, op, view, book, stats };
