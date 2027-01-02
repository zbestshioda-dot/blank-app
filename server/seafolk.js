'use strict';
// 🐚 the four who live on the water: habits and days of their own, like in The Sims, but no emoji over their heads (user, 2 Jan): what they do is seen in their hands (public/seafolk.js), what they think is said in words.
// Rules only; town_sea.js walks them. Places = tiles inside the village (seaplan.js), f = the way they face (0 left, 2 up, 4 right, 6 down), st = from which finished step on.
const SIMS = require('./sims');
const FOLK = {
  samo: { name: 'ป้าสมอ', g: 'f', of: 'phasin', look: { hair: 'silver', hs: 'f_bun', face: 'f9', skin: 'brown' }, speed: 1.1, st: 0, home: [5, 20.6], from: 1, who: 'เจ้าของแผงของทะเล ขี้ต่อราคา ใจดีกับคนหิว' },
  tun: { name: 'ตาทุ่น', g: 'm', of: 'island066', look: { hair: 'silver', hs: 'swept', face: 'f16', skin: 'brown' }, speed: .8, st: 3, home: [5, 30.6], from: 3, who: 'ช่างไม้ หูตึง ขี้ลืม ชอบงีบ' },
  phai: { name: 'น้าพาย', g: 'm', of: 'island004', look: { hair: 'black', hs: 'm_wild', face: 'f3', skin: 'dark' }, speed: 1.2, st: 0, home: [20.3, 26.5], from: 0, who: 'คนหาปลา พูดน้อย นอนในเรือ ชอบดูดาว' },
  men: { name: 'น้องเม่น', g: 'f', of: 'raincoat', look: { hair: 'brown', hs: 'odango', face: 'f5', skin: 'light' }, speed: 2.1, small: .8, st: 3, home: [12.6, 30.6], from: 3, who: 'เด็กเก็บเปลือกหอย อยู่ไม่นิ่ง ขี้สงสัย' },
};
const BOAT = [20.3, 26.5];   // น้าพาย's boat: whoever has no way home yet sleeps there too
// what can be done: n = what it is called, at = places, need = what it fills, secs, ac = what is in their hands, sit = on a bench, say = now and then said aloud
const ACTS = {
  home: { n: 'นอนหลับอยู่' },
  sweep: { n: 'กวาดพื้นไม้', ac: 'broom', at: [[22.3, 19.2, 4], [27.6, 19.6, 0], [28.6, 22.6, 4], [22.4, 24.9, 4], [30.6, 20.6, 0], [8.6, 21.6, 0, 1]], secs: [16, 28], say: ['ทรายมาจากไหนเยอะแยะ', 'สะอาดแล้วเดินสบายเท้า', 'ใครกินถั่วทิ้งไว้ตรงนี้'] },
  cook: { n: 'ต้มน้ำแกงหม้อใหญ่', ac: 'ladle', at: [[18.4, 22.4, 4]], secs: [22, 36], need: 'fun', say: ['ขาดเกลืออีกนิด', 'กลิ่นนี้แหละ ใช้ได้', 'หม้อนี้กินได้ทั้งหมู่บ้าน'] },
  stall: { n: 'เฝ้าแผงของทะเล', at: [[36.4, 20.5, 6, 2], [38.4, 20.5, 6, 2], [36.4, 22.5, 2, 2]], secs: [26, 44], say: ['ปลาสดๆ เพิ่งขึ้นเมื่อกี้', 'ต่อได้ แต่อย่าต่อแรงนะ', 'ผักลำนี้ล่องมาทั้งคืน'] },
  sort: { n: 'คัดเปลือกหอยลงตะกร้า', ac: 'basket', at: [[27.4, 23.6, 6], [18.2, 18.6, 6]], secs: [20, 32], say: ['อันนี้สวย เก็บไว้ก่อน', 'วันนี้ได้น้อยจัง'] },
  eat: { n: 'กินข้าว', ac: 'bowl', need: 'food', secs: [16, 26], sit: 1, say: ['ร้อนๆ', 'อิ่มแล้วค่อยทำต่อ'] },
  fire: { n: 'นั่งผิงไฟ', need: 'rest', secs: [24, 44], sit: 1, say: ['คืนนี้ลมเย็นดี', 'เสียงคลื่นเบากว่าเมื่อวาน'] },
  nap: { n: 'งีบ', ac: 'nap', need: 'rest', secs: [30, 55], at: [[8.95, 27.4, 6, 3], [9.8, 30.95, 6, 3]], say: ['ครอก...', 'ขอห้านาที...'] },
  tap: { n: 'เคาะไม้ดูว่าผุตรงไหน', ac: 'hammer', at: 'fix', secs: [18, 30], say: ['แผ่นนี้ผุ แผ่นนั้นก็ผุ', 'ตอกอีกทีน่าจะอยู่', 'ไม้ดีต้องเสียงแน่น'] },
  saw: { n: 'ทำงานไม้ที่โต๊ะช่าง', ac: 'hammer', at: [[4.4, 31.5, 0, 3]], secs: [22, 38], need: 'fun', say: ['วัดสองครั้ง ตัดครั้งเดียว', 'เก้าอี้ตัวนี้ขาไม่เท่ากันอีกแล้ว'] },
  seek: { n: 'เดินหาค้อน ทั้งที่ถืออยู่ในมือ', ac: 'seek', at: [[10.6, 30.6, 6, 3], [9, 25.4, 6, 3], [22.6, 22.2, 4], [26.9, 17.8, 0], [6.6, 21.4, 0, 1]], secs: [7, 12], say: ['ค้อนหายไปไหนนะ', 'เมื่อกี้ยังอยู่ตรงนี้', 'ใครเห็นค้อนตาบ้าง'] },
  fish: { n: 'ตกปลา', ac: 'rod', at: [[17.7, 26.4, 6], [26.7, 26.4, 6], [44.5, 24.4, 6, 2]], secs: [34, 60], need: 'fun', say: ['...', 'เงียบๆ ปลาจะมา', 'น้ำนิ่ง รออีกหน่อย'] },
  net: { n: 'ปะอวน', ac: 'net', at: [[30.3, 26.1, 4], [30.3, 18.4, 4]], secs: [26, 44], say: ['รูนี้ปลาตัวใหญ่แน่', 'ปะเสร็จพรุ่งนี้ก็ขาดอีก'] },
  stars: { n: 'ยืนดูดาว', at: [[21.4, 6.7, 2], [27.4, 6.7, 2]], secs: [30, 55], need: 'rest', say: ['ดาวดวงนั้นชี้ทางกลับบ้าน', 'คืนนี้ฟ้าเปิด'] },
  shells: { n: 'เก็บเปลือกหอย', ac: 'pick', at: [[23.5, 33.9, 0], [25.4, 30.4, 4], [31.9, 20, 4], [15.4, 30.7, 4, 3], [3, 30.4, 0, 3], [45.4, 22.6, 4, 2]], secs: [7, 13], need: 'fun', say: ['เจออันสีชมพูด้วย', 'อันนี้มีเสียงทะเลข้างใน', 'ครบร้อยอันแล้วมั้ง'] },
  run: { n: 'วิ่งเล่น', at: [[24.5, 18, 6], [30.6, 23, 0], [22, 20, 4], [24.4, 29, 6], [24.4, 12, 6], [36, 21, 0, 2], [9, 26, 6, 3], [9, 21, 4, 1]], secs: [2, 5], need: 'fun', say: ['แตะเสาแล้ว', 'ใครถึงทีหลังเป็นปูนะ'] },
  pens: { n: 'นับปลาในกระชัง', at: [[9.5, 33.5, 4, 4], [9.5, 33.5, 0, 4]], secs: [14, 24], need: 'fun', say: ['หนึ่ง สอง สาม... เริ่มใหม่', 'ตัวนั้นชื่อบุญมา'] },
  shut: { n: 'แอบดูบ้านที่ปิดอยู่', at: [[38.4, 7.7, 2, 5]], secs: [14, 22], need: 'fun', say: ['มีเสียงข้างในจริงๆ นะ', 'อย่าบอกป้าสมอนะ'] },
  walk: { n: 'เดินเล่นกลางคืน', at: [[21.4, 6.7, 2], [27.4, 6.7, 2], [24.5, 12, 6], [24.5, 29.4, 6], [24.5, 33.9, 6], [30.4, 21, 4], [18.6, 20.4, 0], [30.4, 25.4, 6], [8.6, 21.6, 2, 1], [13, 21.4, 2, 1], [36, 21, 6, 2], [44.4, 23.4, 4, 2], [9, 26, 0, 3], [13, 30.7, 4, 3], [9.5, 33.5, 6, 4], [36, 8.4, 6, 5]], secs: [6, 14], say: ['กลางคืนเดินสบายกว่า', 'แดดเช้าแสบตา ไว้นอนดีกว่า', 'คลื่นเบาดีจัง'] },
  chat: { n: 'ยืนคุยกัน', need: 'soc', secs: [4, 6] },
  greet: { n: 'ถามคนที่เพิ่งมาถึง', need: 'soc', secs: [7, 10], say: ['มาจากเมืองบนบกเหรอ', 'ที่เมืองมีรถไฟมั้ย', 'บนบกเดินแล้วพื้นไม่โยกจริงเหรอ', 'กินข้าวมายัง ป้าสมอต้มแกงไว้'] },
};
// their day: [from, to (game hours), what, how much they like it]. They sleep through the morning and are out and about all night (user, 2 Jan)
const DAY = {
  samo: [[12, 14, 'sweep', 3], [12.5, 15, 'cook', 2], [13, 19, 'sort', 1.4], [14, 16, 'eat', 2.5], [14, 20, 'stall', 3], [17.5, 20.5, 'cook', 3], [19, 22, 'eat', 2.5], [19.5, 6, 'walk', 8], [20, 2, 'fire', 1.8], [22, 6, 'sweep', .9], [23, 4, 'stall', 1], [1, 3, 'eat', 2], [15, 6, 'chat', 2], [6, 12, 'home']],
  tun: [[13, 14.5, 'eat', 2.5], [13.5, 18.5, 'tap', 2.5], [14, 19.5, 'saw', 2.5], [14, 6, 'seek', 2], [16, 18, 'nap', 1.8], [19, 21, 'eat', 3], [19.5, 6, 'walk', 8], [21, 4, 'tap', .8], [21, 3, 'fire', 2], [1, 3, 'eat', 2], [15, 6, 'chat', 1.4], [6, 13, 'home']],
  phai: [[12, 14, 'eat', 2.5], [12.5, 17, 'net', 3], [16, 20, 'fish', 4], [19, 21, 'eat', 2], [19.5, 5, 'walk', 7], [20.5, 3, 'stars', 2], [21, 2, 'fire', 1.6], [1, 2.5, 'eat', 2], [4, 7, 'fish', 4], [16, 5, 'chat', .7], [7, 12, 'home']],
  men: [[12, 13.5, 'eat', 3], [12.5, 6, 'run', 2.6], [13, 6, 'shells', 2.4], [14, 19, 'pens', 2.7], [18.5, 20, 'eat', 2], [19.5, 6, 'walk', 7], [20, 6, 'shut', 1.8], [21, 3, 'fire', 1.2], [0, 2, 'eat', 2], [13, 6, 'chat', 2], [6, 12, 'home']],
};
const inH = (h, a, b) => a <= b ? h >= a && h < b : h >= a || h < b;
const lives = (id, step) => step >= FOLK[id].st, homeOf = (id, step) => step >= FOLK[id].from ? FOLK[id].home : BOAT;
const atOf = (act, step, fix) => { const L = ACTS[act].at; return L === 'fix' ? [fix || [22.6, 22.2, 4]] : (L || []).filter(p => step >= (p[3] || 0)); };
const SEATS = [0, 1, 2, 3];
// what now? c = { h: hour, step, fix: the spot being mended, seats: free ones, mates: who can be talked to, s: needs (sims.js), last: the act before } → act name
function choose(id, c, r = Math.random) {
  const L = DAY[id].filter(([a, b]) => inH(c.h, a, b)); if (L.some(x => x[2] === 'home')) return 'home';
  const can = L.filter(([, , k]) => ACTS[k].sit ? c.seats.length : k === 'chat' ? c.mates.length : atOf(k, c.step, c.fix).length);
  const score = ([, , k, w]) => { const A = ACTS[k], lack = A.need ? (100 - c.s[A.need]) / 100 : .55; return w * (.15 + lack * lack) * (c.last === k ? .35 : 1) * (.75 + r() * .5); };
  return can.map(x => [x[2], score(x)]).sort((a, b) => b[1] - a[1])[0]?.[0] || (id === 'men' ? 'run' : id === 'phai' ? 'net' : id === 'tun' ? 'seek' : 'sweep');
}
const fill = (s, act, secs) => { const k = ACTS[act].need; if (k) s[k] = Math.min(100, s[k] + secs * 2); };
// two of them together: lines in turn, the first one speaks for whoever walked over
const PAIRS = {
  'samo tun': [['ตาทุ่น สะพานเสร็จหรือยัง', 'กินแล้ว อร่อยดี', 'ถามเรื่องสะพาน!', 'อ๋อ พรุ่งนี้ฝนไม่ตกหรอก'], ['ค้อนอยู่ในมือตานั่นแหละ', 'หา ใครเอาไปขายนะ', 'ช่างเถอะ กินแกงมั้ย']],
  'samo phai': [['วันนี้ได้ปลามั้ย', 'ได้', 'กี่ตัว', 'พอกิน'], ['คืนนี้ลมแรงนะ ผูกเรือดีๆ', 'ผูกแล้ว']],
  'samo men': [['เม่น อย่าวิ่งใกล้ขอบ', 'หนูว่ายน้ำเป็น!', 'ป้ารู้ แต่ป้าขี้เกียจซักผ้า'], ['แบ่งหอยให้ป้ามั่งสิ', 'อันนี้ไม่ได้ อันนี้ชื่อน้องแป้ง']],
  'tun phai': [['ปลาเยอะมั้ยวันนี้', 'เงียบดี', 'หา เผ็ดเหรอ', '...'], ['เรือรั่วตรงไหนบอกนะ', 'ไม่รั่ว', 'เออ เดี๋ยวไปดูให้']],
  'tun men': [['เม่น เห็นค้อนตามั้ย', 'อยู่ในมือตาไง', 'อยู่ในเรือเหรอ ไปหยิบให้หน่อย'], ['ตาสอนหนูตอกตะปูหน่อย', 'ตะกร้าเหรอ อยู่ที่ป้าสมอ']],
  'phai men': [['น้าพาย ปลาหลับตอนไหน', 'ตอนเม่นเงียบ', 'งั้นมันไม่ได้นอนเลยสิ'], ['ดาวดวงนั้นชื่ออะไร', 'ดาวเหนือ', 'หนูจะตั้งชื่อใหม่ให้']],
};
const talk = (a, b, r = Math.random) => { const k = PAIRS[a + ' ' + b] ? a + ' ' + b : b + ' ' + a, L = PAIRS[k]; if (!L) return []; const x = L[Math.floor(r() * L.length)], p = k.split(' '); return x.map((t, i) => [p[i % 2], t]); };
// what they answer a player: always something of their own, and the repair when there is one
const HI = {
  samo: ['มาถึงแล้วเหรอ นั่งก่อนๆ น้ำแกงยังร้อนอยู่', 'ของป้าสดทุกอย่าง ต่อได้ แต่ป้าไม่ลดนะ', 'เมื่อก่อนที่นี่เรือจอดเต็มไปหมด เดี๋ยวก็ได้เห็นอีก'],
  tun: ['หา ว่าไงนะ อ๋อ ไม้เหรอ วางตรงนั้นแหละ', 'ตาไม่ได้หลับ ตาพักตา', 'เห็นค้อนตามั้ย วางไว้ตรงนี้เมื่อกี้'],
  phai: ['...มาไกลเหมือนกันนะ', 'ตรงนี้ปลาเยอะตอนเช้ามืด', 'คนใส่ฮู้ดบนเรือน่ะเหรอ อย่าถามเขาเยอะ'],
  men: ['พี่ๆ บนบกมีแมวตัวใหญ่กว่าเรือจริงมั้ย', 'หนูมีเปลือกหอยเจ็ดสิบสองอัน ไม่สิ เจ็ดสิบสาม', 'บ้านหลังโน้นมีคนอยู่นะ หนูได้ยินเสียง'],
};
const THANKS = { samo: ['ขอบใจนะ แบบนี้เสร็จไวแน่', 'ของดีทั้งนั้น ขอบใจจริงๆ'], tun: ['วางเลยๆ เดี๋ยวตาตอกให้', 'โอ้ ไม้เนื้อดี'], phai: ['ขอบใจ'], men: ['เย้! หนูช่วยยก!', 'พี่แข็งแรงจัง'] };
const COUNT = ['นับครบแล้ว ไม่โกงหรอก', 'ต่อได้ แต่ป้าไม่ให้เพิ่มนะ'];
const TRADE = {   // by boat: what was just handed over
  veg: ['ผักสดดีนะเนี่ย เอาเบี้ยไป', ...COUNT], fish: ['ปลายังตาใสอยู่เลย เอาเบี้ยไป', ...COUNT], ore: ['หนักดีแท้ เอาเบี้ยไป', ...COUNT], meal: ['หอมเชียว เย็นนี้ป้าไม่ต้องทำกับข้าวแล้ว', ...COUNT], phai: ['ปลาดี', 'เบี้ยอยู่ในตะกร้า'],
};
const DONE = { samo: 'เสร็จแล้ว! ไม่คิดว่าจะได้เห็นอีก', tun: 'ตาบอกแล้วว่าตอกอีกทีก็อยู่', phai: 'ดีมาก', men: 'เย้! หนูไปก่อนคนแรก!' };
// the day as a list for their card: [hour, what], the main thing of each stretch
function plan(id, step) { const out = []; for (let h = 12; h < 36; h++) { const H = h % 24, L = DAY[id].filter(([a, b]) => inH(H + .5, a, b)), k = L.find(x => x[2] === 'home') ? 'home' : L.filter(x => ACTS[x[2]].sit || x[2] === 'chat' || atOf(x[2], step).length).sort((a, b) => b[3] - a[3])[0]?.[2]; if (k && out.at(-1)?.[1] !== k) out.push([H, k]); } return out.map(([h, k]) => [h, ACTS[k].n.split(' ทั้งที่')[0]]); }
module.exports = { FOLK, ACTS, DAY, BOAT, SEATS, PAIRS, HI, THANKS, TRADE, DONE, inH, lives, homeOf, atOf, choose, fill, talk, plan, fresh: SIMS.fresh, tick: SIMS.tick };
