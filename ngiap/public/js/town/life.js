// ใช้ชีวิตในเมือง: ใจ ตัวเปียก คราบเลือด นั่งพัก วิทยุ ประกาศตอนเย็น เรื่องที่เกิดเองในเมือง นิสัยเก่าของผู้ติดเชื้อ สมุดประจำวัน · ไม่มี DOM
// กติกาเรียกจาก sim.js (คนเดียวและเซิร์ฟเวอร์) · บทพูดใช้ฝั่งหน้าเว็บ
(root => {
const VO = typeof module !== 'undefined' ? require('./voice.js') : root.VOICE;
const TR = typeof module !== 'undefined' ? require('./trait.js') : root.TRAIT, PL = typeof module !== 'undefined' ? require('./place.js') : root.PLACE, BU = typeof module !== 'undefined' ? require('./build.js') : root.BUILD;
const DAY = 2880, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v, EVE = 1800; // หกโมงเย็น
// ---------- บท ----------
// เสียงตามสายทุกเย็น วันที่ 1–40 (GDD 17) ห้ามเฉลยว่าใครพูดในข่าวหรือหน้าโปรโมต
const CAST = [
  ['ประกาศ ประกาศ ขอให้ทุกบ้านอยู่ในบ้าน ปิดประตูหน้าต่างให้สนิท', 'ใครมีไข้หรือถูกกัด ขอให้แยกห้อง แล้วรอเจ้าหน้าที่', 'พรุ่งนี้หกโมงเย็น จะประกาศอีกครั้ง'],
  ['ประกาศ วันนี้ยังไม่มีรถเข้าอำเภอ', 'บ้านไหนมีคนแก่กับเด็ก ให้รองน้ำใส่โอ่งไว้ให้เต็ม', 'ค่ำแล้ว ปิดไฟหน้าบ้านด้วย'],
  ['ประกาศ ศาลาประชาคมปิดแล้ว ไม่ต้องไปรวมกันที่นั่น', 'อยู่บ้านใครบ้านมัน อย่าเปิดประตูให้เสียงเคาะที่ไม่ตอบชื่อ'],
  ['ประกาศ ของในตลาดหยิบได้ตามจำเป็น เจ้าของเขาอนุญาตแล้ว', 'หยิบแล้วเหลือไว้ให้คนข้างหลังบ้าง'],
  ['ประกาศ เด็กๆ ที่ยังอยู่บ้าน คัดลายมือวันละหน้า', 'โรงเรียนเปิดเมื่อไร จะมาตรวจ'],
  ['ประกาศ ไฟฟ้าอาจดับเป็นช่วงๆ ขอให้เตรียมเทียนและไม้ขีด', 'ของในตู้เย็นให้รีบกินก่อน'],
  ['ประกาศ ครบเจ็ดวันแล้ว ขอให้ทุกบ้านจดชื่อคนที่อยู่ด้วยกันไว้', 'จดไว้ตัวโตๆ เผื่อคนมาอ่านทีหลัง'],
  ['ประกาศ น้ำประปาจะไหลอ่อนลง ใครมีบ่อ แบ่งเพื่อนบ้านด้วย', 'น้ำคลองต้องต้มก่อนทุกครั้ง'],
  ['ประกาศ พรุ่งนี้รถน้ำจะมาหน้าตลาดตอนสิบโมง', 'ขอให้เข้าแถวให้เรียบร้อย'],
  ['ประกาศ ปีนี้ฝนมาเร็ว คนริมคลองให้ยกของขึ้นที่สูง', 'หกสิบปีก่อนก็เป็นแบบนี้ น้ำมาตอนไม่มีใครมอง'],
], CAST2 = [
  ['ประกาศ วันนี้อากาศดี เปิดหน้าต่างรับลมตอนเช้าได้', 'ตอนเย็นปิดให้สนิทเหมือนเดิม'], ['ประกาศ ใครยังฟังอยู่ เก่งมากแล้ว', 'กินข้าวให้อิ่ม แล้วนอนให้หลับ'], ['ประกาศ รถโดยสารไปจังหวัดออกตามเวลาเดิม', 'ขอให้มาก่อนเวลาสิบห้านาที'], ['ประกาศ อย่าเดินคนเดียวตอนมืด', 'ถ้าต้องไป ให้บอกคนที่บ้านไว้ก่อน'], ['ประกาศ วันพระนี้งดใส่บาตรหน้าวัด', 'ให้ตั้งจิตอยู่ที่บ้านแทน'], ['ประกาศ น้ำในคลองขึ้นอีกหนึ่งคืบ', 'บ้านใต้ถุนต่ำให้เตรียมตัว'],
];
const cast = n => n > 40 ? null : CAST[n - 1] || CAST2[n % CAST2.length];
// วิทยุ: สถานีค่อยๆ หายไปทีละสถานี วันที่ 8 เป็นต้นไปเจอลุงเสริฐ (คนเดียวที่ยังพูดสด)
const AIR = [
  [1, 1, ['ข่าวต้นชั่วโมง ทางการขอให้ประชาชนอยู่ในที่พัก อย่าเชื่อข่าวลือ', 'โรงพยาบาลประจำจังหวัดงดรับผู้ป่วยใหม่ชั่วคราว', 'ถนนเข้าอำเภอปิดทั้งสองฝั่ง ผู้ที่อยู่ในพื้นที่ขอให้รอการติดต่อ', 'ต่อไปเป็นเพลงที่ท่านผู้ฟังขอมา ขอให้ปลอดภัยทุกบ้าน']],
  [2, 2, ['ผู้ประกาศข่าวอีกคนไม่มาวันนี้ ดิฉันจะอ่านแทนนะคะ', 'ผู้ที่มีไข้สูงและไอไม่หยุด ขอให้อยู่ห่างจากคนในบ้าน', 'มีรายงานว่าพวกเขามองเห็นได้ไม่ไกล แต่หูไวมาก', 'ถ้าท่านยังฟังอยู่ ลดเสียงวิทยุลงหน่อยนะคะ']],
  [3, 4, ['สถานีนี้จะเปิดเทปซ้ำทุกสิบห้านาที เจ้าหน้าที่ออกไปหมดแล้ว', 'รถอพยพขบวนสุดท้ายออกจากจังหวัดไปเมื่อวาน', 'ถ้าท่านต้องออกจากบ้าน ไปทีละน้อยคน และกลับก่อนค่ำ']],
  [5, 7, ['ซ่า... ทดสอบ... มีใครอยู่คลื่นนี้ไหม... ซ่า', 'ซ่า... เทปเพลงเก่าวนอยู่ท่อนเดิม...', 'ซ่า... ไม่มีสถานีไหนตอบ']],
  [8, 12, ['ซ่า... ลุงเสริฐพูด อยู่ในเรือ อำเภอข้างล่าง ใครได้ยินไม่ต้องตอบก็ได้', 'วันนี้ลุงได้ปลาสามตัว แต่ไม่มีใครให้แบ่ง', 'ถ้าอยู่คนเดียว พูดออกเสียงบ้างนะ เดี๋ยวลืมเสียงตัวเอง', 'น้ำขึ้นทุกวันเลย ลุงขีดไว้ข้างเรือ']],
  [13, 99, ['ลุงเสริฐเอง ยังอยู่ เรือยังลอย', 'เมื่อคืนเห็นไฟดวงหนึ่งทางฝั่งเอ็ง ใช่บ้านเอ็งหรือเปล่า', 'น้ำขึ้นอีกแล้ว ถ้าเอ็งมีของหนัก ยกขึ้นที่สูงไว้', 'เย็นนี้ลุงจะกินข้าวพร้อมเอ็งนะ เริ่มกินได้เลย']],
];
// วิทยุสื่อสาร: ลองเรียกหาคนอื่น เจอแต่คลื่นซ่า จนวันที่ 8 จึงมีลุงเสริฐ
const tune = n => n < 4 ? ['ซ่า... ทุกหน่วยถอนกำลังไปจุดรวมพล...', 'ซ่า... ไม่มีใครตอบ'] : n < 8 ? ['ซ่า...', 'มีใครอยู่ไหม ไม่มีใครตอบ'] : ['ลุงเสริฐเอง ได้ยินแล้ว', ['พูดมาเถอะ ลุงฟังอยู่', 'วันนี้กินข้าวหรือยัง', 'ระวังตัวตอนค่ำนะ', 'น้ำขึ้นอีกคืบแล้ว จดไว้ด้วย'][n % 4]];
const air = n => (AIR.find(a => n >= a[0] && n <= a[1]) || AIR[0])[2];
// ความคิดในหัวตามที่เห็น: [ชื่อ, ตอนไหน, ประโยค] พูดประโยคละครั้งต่อหนึ่งตัวละคร · x = { b อาคาร, inn, home, rain, lit, td, near }
const THINK = [
  ['mind', (g, p) => p.mind < 25, ['เมื่อกี้มีคนเรียกชื่อเราหรือเปล่า', 'มือสั่นไม่หยุดเลย', 'ต้องนั่งลงสักพัก ไม่อย่างนั้นไม่ไหวแน่']],
  ['blood', (g, p) => p.gore > 60, ['เลือดที่มือนี่ไม่ใช่ของเรา ต้องหาน้ำล้าง', 'กลิ่นมันติดเสื้อ']],
  ['kill', (g, p) => p.kills > 0, ['เขาเคยมีชื่อ', 'เสื้อตัวนั้นรีดมาอย่างดี', 'ขอโทษนะ']],
  ['wet', (g, p) => p.wet > 60, ['เปียกถึงข้างใน ต้องหาที่แห้ง', 'รองเท้าดังแฉะทุกก้าว']],
  ['rain', (g, p, x) => x.rain && x.inn, ['ฝนตกหนัก ข้างนอกคงไม่ได้ยินอะไรเลย', 'เสียงฝนบนสังกะสี เหมือนตอนเด็กๆ']],
  ['barber', (g, p, x) => x.b && x.b.t === 'barber', ['กระจกมีรอยขีดเรียงกัน เหมือนใครนับวัน', 'ผมบนพื้นยังไม่มีใครกวาด']],
  ['clinic', (g, p, x) => x.b && x.b.t === 'clinic', ['บัตรคิวใบสุดท้ายคือเบอร์ 64', 'รองเท้าเด็กข้างเดียวหน้าห้องตรวจ']],
  ['garage', (g, p, x) => x.b && x.b.t === 'garage', ['รถยังยกค้างอยู่ ช่างคงคิดว่าเดี๋ยวกลับมา']],
  ['mart', (g, p, x) => x.b && x.b.t === 'mart', ['ป้ายลดราคาหมดเขตสิ้นเดือน ไม่มีใครถอดแล้ว', 'ประตูไม่ร้องต้อนรับแล้ว']],
  ['food', (g, p, x) => x.b && x.b.t === 'food', ['ชามยังวางอยู่ ตะเกียบยังคาอยู่ในชาม', 'ราคาจานละสี่สิบ เขียนด้วยชอล์ก']],
  ['hall', (g, p, x) => x.b && x.b.t === 'hall', ['เก้าอี้ยังเรียงแถว คงมีประชุมที่ไม่ได้จบ']],
  ['temple', (g, p, x) => x.b && x.b.loot === 'temple', ['ที่นี่เงียบคนละแบบกับข้างนอก', 'ธูปดับไปนานแล้ว แต่ยังได้กลิ่น']],
  ['mill', (g, p, x) => x.b && x.b.loot === 'mill', ['แกลบหนาจนเดินไม่มีเสียง']],
  ['wood', (g, p, x) => x.b && x.b.wood && x.b.loot === 'home', ['ปฏิทินยังเปิดค้างเดือนเดิม', 'รูปรับปริญญายังแขวนอยู่ คนในรูปยิ้มกว้าง', 'กับข้าวในตู้กับข้าว มีฝาชีครอบไว้อย่างดี']],
  ['shop', (g, p, x) => x.b && x.b.t === 'shop', ['สมุดลูกหนี้ยังเปิดอยู่ ไม่มีใครต้องจ่ายแล้ว', 'พัดลมหลังร้านหันมาทางเรา']],
  ['row', (g, p, x) => x.b && /^row/.test(x.b.t) && !x.home, ['รองเท้าหน้าประตูมีสี่คู่ ขนาดไล่กัน', 'โทรศัพท์บ้านวางหูไม่สนิท', 'เสื้อนักเรียนรีดแขวนไว้ พร้อมสำหรับวันจันทร์']],
  ['home', (g, p, x) => x.home && !x.rain, ['บ้านเงียบไป แต่ก็ยังเป็นบ้าน', 'ถ้ามีคนอื่นอยู่ คงเสียงดังกว่านี้', 'พรุ่งนี้ต้องออกไปอีก วันนี้พักก่อน']],
  ['dark', (g, p, x) => x.lit < .2 && !x.inn, ['ไม่เคยเห็นดาวเยอะขนาดนี้ในเมือง', 'ไฟดวงไหนยังติดอยู่บ้างนะ']],
  ['dawn', (g, p, x) => x.td < 300 && !x.inn, ['ไก่ยังขันตรงเวลา', 'ปกติเวลานี้ร้านโจ๊กเปิดแล้ว']],
  ['noon', (g, p, x) => x.td > 900 && x.td < 1500 && !x.inn && !x.rain, ['แดดแรงจนเห็นไอถนน ไม่มีรถสักคัน', 'ตลาดเคยเสียงดังกว่านี้']],
  ['market', (g, p, x) => !x.inn && p.x > 49 && p.x < 100 && p.y > 22 && p.y < 44, ['แผงปลายังมีตาชั่งวางอยู่', 'ป้าคนนั้นยังยืนอยู่หน้าแผงของป้า']],
  ['habit', (g, p, x) => x.near && x.near.hb != null && !x.near.lure, ['มันยืนเหมือนรอคิวอยู่', 'ร่างกายจำทางมาได้ แต่จำไม่ได้ว่ามาทำไม', 'มาที่เดิมทุกวัน เหมือนตอนยังอยู่']],
  ['off', g => !g.on1, ['ตู้เย็นหยุดเดินแล้ว บ้านเงียบกว่าเดิมอีก', 'มืดทั้งเมืองจริงๆ แล้ว']],
  ['nuan', (g, p, x) => g.vo.k && !g.vo.win && g.day < 41 && x.td > EVE, ['ครูอัดเสียงไว้ทั้งที่รู้ว่าตัวเองจะไม่ได้ฟัง', 'สี่สิบเย็น ครูนั่งพูดคนเดียวในห้องนั้น']],
  ['calm', (g, p, x) => g.vo.win && !x.inn, ['เดินกลางถนนได้แล้ว แปลกดีเหมือนกัน', 'เย็นนี้จะได้ยินเสียงตัวเองอีกแล้ว', 'เมืองเงียบแบบที่ควรจะเงียบ']],
  ['flood', (g, p, x) => g.m.lv > .8 && !x.inn, ['น้ำนิ่งเกินไป มีอะไรอยู่ข้างใต้หรือเปล่า', 'เก้าอี้พลาสติกลอยผ่านไป ไม่รีบเหมือนกัน', 'เสียงน้ำกระทบบันได เหมือนมีคนเดินขึ้นมา']],
  ['week', g => g.day >= 7, ['เริ่มลืมว่าวันนี้วันอะไร', 'ไม่ได้คุยกับใครมากี่วันแล้ว']],
  ['walk', (g, p, x) => !x.inn, ['ขวดน้ำกลิ้งเองตามลม ตกใจหมด', 'ใครพ่นสีไว้บนกำแพง ว่ายังอยู่', 'รถจักรยานเด็กล้มอยู่ข้างทาง ล้อยังหมุนได้']],
];
// ---------- สมุดประจำวัน ----------
const today = () => ({ k: 0, b: 0, at: '', rain: 0, bit: 0, hot: 0, sit: 0, slp: 0, low: 100 });
// [วันที่, ล้มกี่ตัว, ค้นกี่ที่, ตอนจบวันอยู่ที่ไหน, ธง] ธง: 1 ฝน 2 ถูกกัด 4 กินของร้อน 8 ได้นั่งพัก 16 ใจไม่ดี 32 ได้นอน
const page = ([d, k, b, at, f]) => { const s = []; if (b) s.push('ค้นไป ' + b + ' ที่'); if (k) s.push(k > 5 ? 'ล้มไป ' + k + ' ตัว ไม่อยากนับแล้ว' : 'ล้มไป ' + k + ' ตัว'); if (!b && !k) s.push('ไม่ได้ออกไปไหน'); if (f & 2) s.push('ถูกกัด ยังไม่กล้าบอกใคร'); if (f & 1) s.push('ฝนตก'); if (f & 4) s.push('ได้กินของร้อน'); else if (f & 8) s.push('ได้นั่งเฉยๆ บ้าง'); if (f & 16) s.push('ใจไม่ค่อยดี'); s.push(f & 32 ? 'นอนที่' + at : at === 'ข้างนอก' ? 'คืนนี้ไม่มีหลังคา' : 'หลบอยู่ที่' + at); return [d, s.join(' ')]; };

// ---------- กติกา ----------
// ที่เดิมที่ร่างกายจำได้: หน้าร้าน หน้าศาลา ตลาด (คิดครั้งเดียวต่อแมพ) h = หันหน้าไปทางไหน
const spots = m => {
  if (m.haunts) return m.haunts; const L = [], ok = (x, y) => !m.solid[y * m.W + x] && !m.solid[y * m.W + x + 1] && !m.solid[y * m.W + x - 1];
  for (const b of m.builds) { if (['home', 'temple'].includes(b.loot) && !b.story || b.id === m.home || m.start && hyp(b.x + b.w / 2 - m.start.x, b.y + b.h / 2 - m.start.y) < 30) continue; const d = m.doors.find(d => d.b === b.id && d.front && !d.win); if (!d) continue; const up = d.y === b.y, y = d.y + (up ? -3 : 3); if (ok(d.x, y)) L.push({ x: d.x + .5, y: y + .5, h: up ? Math.PI / 2 : -Math.PI / 2 }); }
  for (const [x, y, h] of [[60, 29, -1.57], [90, 29, -1.57]]) if (ok(x, y)) L.push({ x: x + .5, y: y + .5, h }); return m.haunts = L;
};
const SEATS = ['sofa', 'chair', 'pew', 'bed'];
const near = (p, o) => hyp(cl(p.x, o.x, o.x + o.w) - p.x, cl(p.y, o.y, o.y + o.h) - p.y);
const seat = (g, p) => g.m.props.find(o => SEATS.includes(o.k) && !o.gone && Math.abs(o.x - p.x) < 5 && near(p, o) < 1.15) || g.things.find(t => t.k === 'stool' && hyp(t.x - p.x, t.y - p.y) < 1.15);
// วิทยุตั้งอยู่บนโต๊ะตัวแรกของทุกบ้าน
const radios = m => m.radios || (m.radios = m.builds.filter(b => b.loot === 'home').map(b => m.props.find(p => p.k === 'table' && p.b === b.id)).filter(Boolean).map((o, i) => ({ i, x: o.x + o.w / 2, y: o.y + o.h / 2, b: o.b, o })));
const airing = (g, r) => !r.o.gone && g.rad.some(q => q[0] === r.i);
const hear = (g, p, d = 7) => radios(g.m).find(r => airing(g, r) && hyp(r.x - p.x, r.y - p.y) < d);
// ความสบายของบ้าน 0–4: ที่นั่ง แสงไฟ เสียงวิทยุ และปิดมิดชิด · ของแต่งบ้านนับแยกใน place.js (deco 0–3)
const comfort = (g, b) => { if (b < 0) return []; const B = g.m.builds[b], inB = o => o.x >= B.x && o.x < B.x + B.w && o.y >= B.y && o.y < B.y + B.h, L = []; if (g.m.props.some(o => ['sofa', 'chair', 'pew'].includes(o.k) && !o.gone && inB(o)) || g.things.some(t => t.k === 'stool' && inB(t))) L.push('ที่นั่ง'); if (g.on1 || g.things.some(t => t.on && inB(t) && (t.k === 'lamp' || t.k === 'light' && g.hot(b)))) L.push('แสงไฟ'); if (g.sealed(b)) L.push('ปิดมิดชิด'); if (radios(g.m).some(r => r.b === b && airing(g, r))) L.push('เสียงวิทยุ'); return L; };
const feel = (p, v) => { p.mind = cl(p.mind + v, 0, 100); if (p.mind < p.td.low) p.td.low = p.mind; };

function body(g, p, dt, ct) {
  const b = g.inside(p.x, p.y), chased = p.grabs.length || g.z.some(z => z.by === p && z.st === 'grab' || z.st === 'chase' && Math.abs(z.x - p.x) < 7 && Math.abs(z.y - p.y) < 7), rest = p.act && p.act.k === 'sit', td = p.td;
  // ใจ: เสียเพราะมืด ถูกไล่ หิว เปียก · คืนด้วยบ้าน เพื่อน วิทยุ ของร้อน การนั่งและนอน
  let v = -100 / (DAY * 4); if (chased) v -= 100 / 1200; else if (g.lit < .3 && !p.light && !(p.torch > 0) && b < 0) v -= 100 / 1500 * TR.val(p, 'dark'); if (p.food < 25 || p.water < 25) v -= 100 / 3000; if (p.wet > 60) v -= 100 / 3000; if (p.gore > 60 || p.gore > 25 && TR.has(p, 'blood')) v -= 100 / 5000 * TR.val(p, 'blood');
  if (!chased) { if (g.co && g.ps.some(q => q !== p && !q.st && !q.away && hyp(q.x - p.x, q.y - p.y) < 6)) v += 100 / 1500; if (hear(g, p)) v += 100 / 1200; if (g.ours(b)) v += 100 / (g.root(b) === g.base ? 1800 : 3000) * (1 + .2 * PL.deco(g, b).length); if (p.slp) v += 100 / 700; if (rest) v += (1.6 + (b >= 0 ? .5 * comfort(g, b).length + .25 * PL.deco(g, b).length : 0)) * dt / Math.max(ct, 1e-6); } feel(p, v * ct);
  // เปียก: ตากฝนราวนาทีครึ่งก็ชุ่ม เข้าที่ร่มค่อยๆ แห้ง ใกล้เตาหรือตะเกียงแห้งเร็ว · เปียกนานแล้วเป็นไข้
  if (b < 0 && g.rain > .5 && !p.slp && !g.cab(p) && !BU.over(g, p.x, p.y)) p.wet = Math.min(100, p.wet + ct * 100 / (p.coat ? 400 : 90)); else if (p.wet > 0) p.wet = Math.max(0, p.wet - ct * 100 / (g.things.some(t => t.k === 'lamp' && t.on && hyp(t.x - p.x, t.y - p.y) < 2.5) ? 90 : b >= 0 ? 420 : 260));
  if (p.wet > 70) { if ((p.chill += ct) > 700) { p.chill = 0; if (!(p.ill > 0)) { p.ill = DAY / 2; g.emit({ k: 'chill' }); } } } else if (p.chill > 0) p.chill = Math.max(0, p.chill - ct);
  if (g.rain > .5) td.rain = 1; if (p.slp) td.slp = 1; if (p.day !== g.day) { if (p.day) { p.diary.push([p.day, td.k, td.b, g.placeOf(p), (td.rain ? 1 : 0) | (td.bit ? 2 : 0) | (td.hot ? 4 : 0) | (td.sit ? 8 : 0) | (td.low < 25 ? 16 : 0) | (td.slp ? 32 : 0)]); if (p.diary.length > 14) p.diary.shift(); } p.day = g.day; p.td = today(); }
}
// กินของร้อนใจดี กินซ้ำสามมื้อใจตก
const ate = (p, k, d) => { if (d.g !== 'food') { if (k === 'coffee') feel(p, 5); return; } if (d.joy || d.warm) { feel(p, d.joy ? 25 : 15); p.td.hot = 1; } p.meal = [...p.meal, k].slice(-3); if (p.meal.length > 2 && p.meal.every(m => m === k)) feel(p, -6); };

const EVT = { car: 24, dog: 12, shot: 45 };
// วันแรกมีแต่เสียงกับภาพ ฝูงยังไม่ขยับตาม: คนใหม่ตั้งตัวก่อน
function world(g, dt, ct) {
  const day = g.day, td = g.ck % DAY, S = g.ps.filter(p => g.on(p));
  // หกโมงเย็น เสียงตามสายดังเอง ใช้เทปกับแบตเตอรี่ จึงดังแม้ไฟดับ
  if (td >= EVE && td < EVE + 200 && g.eveD !== day) { g.eveD = day; const own = VO.say(g, day); if (g.vo.on) { /* กำลังประกาศสดอยู่ */ } else if (own || cast(day)) { g.eve = 40; g.eveT = 0; g.emit(own ? { k: 'eve', n: day, s: own[0] } : { k: 'eve', n: day }); } else VO.hush(g); } if (g.eve > 0) { g.eve -= dt; if ((g.eveT -= dt) <= 0 && day > 1) { g.eveT = 2; g.noise(g.m.speaker.x, g.m.speaker.y, 34, 'spk', 1); g.ev[g.ev.length - 1].mute = 1; } }
  // วิทยุที่เปิดอยู่: ไฟบ้านหมดก็เงียบ เว้นแต่ใส่ถ่าน · ดัง 5 ช่อง
  for (const q of g.rad) { if (q[1] ? (q[1] = Math.max(0, q[1] - ct)) <= 0 : !g.hot(radios(g.m)[q[0]].b)) q[2] = 1; } if (g.rad.some(q => q[2] || radios(g.m)[q[0]].o.gone)) g.rad = g.rad.filter(q => !q[2] && !radios(g.m)[q[0]].o.gone); if (g.rad.length && (g.radT -= dt) <= 0) { g.radT = 4; for (const q of g.rad) { const r = radios(g.m)[q[0]]; g.quiet(r.x, r.y, 5, 'radio'); } }
  // เมืองขยับเองแม้เราอยู่เฉยๆ
  if (g.siren && (g.siren.t -= dt, (g.siren.n -= dt) <= 0)) { g.siren.n = 1.1; g.emit({ k: 'far', s: 'car', x: g.siren.x, y: g.siren.y }); if (day > 1) { g.noise(g.siren.x, g.siren.y, EVT.car, 'car', 1); g.ev[g.ev.length - 1].mute = 1; } } if (g.siren && g.siren.t <= 0) g.siren = null;
  if (S.length && !S.every(p => p.slp) && (g.evt -= dt) <= 0) { g.evt = 80 + g.rnd() * 130; const p = S[Math.floor(g.rnd() * S.length)], r = g.rnd(), a = g.rnd() * 6.283, ring = (x, y) => S.every(q => hyp(q.x - x, q.y - y) > 26), far = (s, d) => { const x = cl(p.x + Math.cos(a) * d, 4, g.m.W - 5), y = cl(p.y + Math.sin(a) * d, 22, g.m.town - 6); if (!ring(x, y)) return; g.emit({ k: 'far', s, x, y }); if (EVT[s] && day > 1) { g.noise(x, y, EVT[s], s, s === 'shot' ? 2 : 0); g.ev[g.ev.length - 1].mute = 1; } };
    if (g.rain > .5 && r < .5) g.emit({ k: 'far', s: 'thunder', x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20 }); else if (g.on1 && g.power - g.ck < DAY * 2 && r < .35) g.emit({ k: 'flick' }); else if (r < .55) far('dog', 34 + g.rnd() * 25); else if (r < .7 && g.day < 9) far('shot', 55 + g.rnd() * 30); else if (r < .82) { const C = g.m.props.filter(o => ['car', 'pickup'].includes(o.k) && !o.gone && ring(o.x, o.y) && hyp(o.x - p.x, o.y - p.y) < 75), o = C[Math.floor(g.rnd() * C.length)]; if (o) g.siren = { x: o.x + 2, y: o.y + 1, t: 14, n: 0 }; } else far(r < .92 ? 'glass' : 'cry', 32 + g.rnd() * 20); }
  // ผู้ติดเชื้อว่างๆ ตอนกลางวันเดินกลับไปที่เดิมทีละตัว ที่ละไม่เกิน 2 เว้นรอบบ้านเริ่มต้นไว้ให้คนใหม่หัด
  if ((g.habT = (g.habT ?? 4) - dt) <= 0) { g.habT = 4; const H = spots(g.m), n = H.map(() => 0); for (const z of g.z) if (z.st !== 'dead' && z.hb != null) n[z.hb]++; const day1 = g.lit > .6 && g.rain < .5; for (const z of g.z) { if (z.st !== 'idle' || g.inside(z.x, z.y) >= 0) continue; if (z.hb != null) { if (!day1 && g.rnd() < .06) z.hb = null; else if (hyp(z.x - H[z.hb].x, z.y - H[z.hb].y) > 4) z.hb = null; else { z.ta = H[z.hb].h + Math.sin(z.id) * .3; z.wx = null; z.t = 5; } } }
    if (day1 && day > 1) { const L = g.z.filter(z => z.st === 'idle' && z.hb == null && !z.me && !z.lure && g.inside(z.x, z.y) < 0), z = L[Math.floor(g.rnd() * L.length)]; if (z) { let b = -1, bd = 18; H.forEach((h, i) => { const d = hyp(h.x - z.x, h.y - z.y); if (d < bd && n[i] < 2) { bd = d; b = i; } }); if (b >= 0) { const h = H[b]; z.hb = b; z.st = 'inv'; z.t = 0; z.stuck = 0; z.lure = 0; z.sx = h.x; z.sy = h.y; z.tx = h.x + (n[b] - 1) * .9; z.ty = h.y; if (g.block(Math.floor(z.tx), Math.floor(z.ty))) z.tx = h.x; } } } }
}
const LIFE = { cast, air, tune, THINK, page, today, spots, seat, radios, airing, hear, comfort, feel, body, ate, world, EVE }; if (typeof module !== 'undefined') module.exports = LIFE; else root.LIFE = LIFE;
})(typeof window !== 'undefined' ? window : globalThis);
