'use strict';
// 🐚 friendship with the four of the village on the water and what each of them lets you take home (docs/design/sea_village.md, part 3): rules only.
// The steps and the worth of a present are the town's own (befriend.js, FOLK_LV), but kept apart from the townsfolk: no LC for a new level, and nobody sees them before they have been there.
// Runs in town = server/town_seabond.js, windows = public/seabond.js, test = seabond.test.js.
// A player's own (in a.sea): f = { who: [points, day of the last talk, of the last present, of the last help] } · h = { piece: day it was last emptied; sea_dry: [day the fish went on, how many] }
const BEF = require('./befriend'), STEPS = [0, 3, 10, 25, 50], TOOL_LV = 3, MEAL = 40, DRY = 3, PEN = 2;
const FOLK = {
  samo: { love: 'kaengsom', likes: ['chili', 'kaprao', 'thaitea'], f: 'sea_meal', c: 3000, tale: ['ป้ามาที่นี่ตอนอายุเท่าน้องเม่น มากับเรือผัก แม่บอกว่าจะจอดแค่คืนเดียว คืนนั้นยังไม่จบเลย', 'หม้อใบนี้เคยเลี้ยงคนสี่สิบคน พายุปีนั้นพัดสะพานขาด คนทยอยขึ้นบกกันหมด ป้าก็ยังต้มเท่าเดิมทุกวัน เผื่อใครกลับมา', 'ที่ป้าต่อราคาทุกครั้งน่ะ ไม่ได้อยากได้ของหรอก ต่อราคากันนานๆ ก็แปลว่าได้คุยกันนานๆ อย่าไปบอกใครล่ะ'] },
  tun: { love: 'coffee', likes: ['wood', 'omelet', 'bread'], f: 'sea_dry', c: 4500, tale: ['สะพานพวกนี้ตาต่อเองทุกแผ่น หา ไม่ใช่สิ แผ่นนั้นพ่อของตาต่อ ตาแค่ตอกซ้ำทุกปี', 'หูตาไม่ได้ตึงหรอก ตาเลือกฟัง คืนที่พายุมา ตาได้ยินเสียงไม้หักชัดเกินไป ตั้งแต่นั้นก็เลยไม่อยากได้ยินอะไรชัดอีก', 'ค้อนนี้ของลูกชายตา เขาขึ้นบกไปทำงาน ตาทำเป็นหาค้อนทุกวัน จะได้มีเรื่องพูดถึงเขาทุกวัน'] },
  phai: { love: 'grilled_fish', likes: ['water', 'khaotom', 'eel'], f: 'sea_pen', c: 6000, tale: ['ผมไม่ขึ้นฝั่ง เดินบนพื้นที่ไม่โยกแล้วเวียนหัว', 'เคยขึ้นไปครั้งเดียว ซื้อรองเท้ามาคู่หนึ่ง ยังอยู่ในกล่อง', 'ผมบอกทุกคนว่านอนในเรือเพราะชอบ จริงๆ ผมเฝ้าอยู่ ถ้ามีเรือหลงมาตอนกลางคืน ต้องมีใครสักคนตื่น'] },
  men: { love: 'cottoncandy', likes: ['shell', 'icecream', 'luukchup'], f: 'sea_tide', c: 3500, tale: ['หนูตั้งชื่อให้หอยทุกอันเลย อันที่แตกชื่อพี่ใหญ่ เพราะมันอยู่มานานที่สุด', 'หนูวิ่งเพราะอยากให้พื้นมันดัง ถ้าเงียบๆ จะได้ยินว่าหมู่บ้านว่างแค่ไหน', 'หนูเก็บหอยไว้ให้คนที่กลับมา คนละอัน ตอนนี้มีอันเดียวที่มีเจ้าของแล้ว อันของพี่ไง'] },
};
const TOOLS = Object.fromEntries(Object.entries(FOLK).map(([id, f]) => [f.f, id]));
const row = (me, id) => (me.f ||= {})[id] ||= [0, '', '', ''], pts = (me, id) => me?.f?.[id]?.[0] || 0, level = p => BEF.level(STEPS, p);
const giftOk = it => !!it && it.base > 0 && !it.nosell && !it.egg && ['crop', 'fish', 'meal', 'goods', 'mat'].includes(it.kind);
// one point a day for a talk (k 1) and for a hand lent (k 3: mending, trading); a present once a day (k 2) → how many points were added
function bond(me, id, k, day, n = 1) { const r = row(me, id); if (r[k] === day) return 0; r[k] = day; r[0] += n; return n; }
const gift = (id, item) => BEF.gift(FOLK[id], item, false).pts;
const tales = (id, lv) => FOLK[id].tale.map((t, i) => lv >= i + 2 ? t : '');
// ---- what stands at home: once a (Thai) day each, nothing piles up
const ready = (me, f, day) => f === 'sea_dry' ? !!me.h?.sea_dry && me.h.sea_dry[0] !== day : me.h?.[f] !== day;
const empty = me => !me.h?.sea_dry;
function tide(r = Math.random) { const x = r(); return x < .7 ? 'shell' : x < .835 ? 'wood' : x < .97 ? 'cloth' : 'crystal'; }
// the fish that go on the rack: plain ones only, the cheapest first
const dryable = it => it?.kind === 'fish' && it.rar <= 2 && it.base > 0;
function forRack(inv, items, no = []) { const L = []; for (const id of Object.keys(inv).filter(i => inv[i] > 0 && dryable(items[i]) && !no.includes(i)).sort((a, b) => items[a].base - items[b].base)) for (let q = inv[id]; q > 0 && L.length < DRY; q--) L.push(id); return L.length === DRY ? L : null; }
module.exports = { FOLK, TOOLS, STEPS, TOOL_LV, MEAL, DRY, PEN, level, pts, giftOk, bond, gift, tales, ready, empty, tide, dryable, forRack };
