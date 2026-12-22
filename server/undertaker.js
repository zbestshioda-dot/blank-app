'use strict';
// ⚱️ undertaker: the cemetery (ลานสุสาน) east of the temple. Day: 3–4 care chores; night (18:00–05:00): a spirit lantern
// shows night forage spots + gentle chibi spirits; a spirit asks for something, then you light a lantern to send it off
// (hold 2 s, let go in the gold zone). A monk standing within 4 tiles joins the rite: both get ×1.5.
// Cozy-spooky: no blood, nothing scary. State on the player: a.ut (see fresh()).
const r = n => Math.floor(Math.random() * n), pick = a => a[r(a.length)];
const COOP = 1.5, COOP_R = 4, PEACE_MAX = 100;
const isSpiritHour = h => h >= 18 || h < 5;
// cemetery tile offsets (from TEMPLE.x + 44, TEMPLE.y): open lawn spots for chores, forage, spirits
const SPOTS = [[1, 4], [4, 4], [10, 4], [12, 4], [1, 8], [4, 8], [10, 8], [12, 9], [1, 13], [4, 13], [10, 13], [12, 13], [1, 18], [4, 18], [10, 18], [12, 18], [4, 23], [10, 23], [12, 24], [3, 28], [10, 28]];
const CHORES = [
  { k: 'weed', icon: '🌿', name: 'ถอนหญ้ารอบเจดีย์', done: 'ถอนหญ้าเรียบร้อย ลานดูสะอาดตาขึ้น' },
  { k: 'fence', icon: '🪵', name: 'ซ่อมรั้วไม้ที่ผุ', done: 'ซ่อมรั้วแข็งแรงแล้ว' },
  { k: 'flower', icon: '🌼', name: 'เปลี่ยนดอกดาวเรืองหน้าเจดีย์', done: 'ดอกดาวเรืองสีส้มสดใสแล้ว' },
  { k: 'leaf', icon: '🍂', name: 'กวาดใบไม้แห้ง', done: 'กวาดใบไม้เกลี้ยงแล้ว' },
];
const CHORE = { pay: 90, xp: 1, peace: 6 };
const FORAGE = [['n_jasmine', 40], ['n_moonshroom', 35], ['n_firefly', 20], ['n_moonstone', 5]];   // [item, weight]; moonstone = rare
const NAMES = ['ยายจันทร์', 'ตาเพิ่ม', 'น้องข้าวปั้น', 'พี่ทองดี', 'ป้าบุญมา', 'ลุงสายัณห์', 'หนูแก้ว', 'ปู่เย็น'];
const REQUESTS = [
  { k: 'bring', item: 'snack', ask: 'คิดถึงขนมที่หลานเคยซื้อให้จัง... ช่วยหามาให้หน่อยได้ไหม', bye: 'อร่อยเหมือนเดิมเลย ขอบใจนะ ฉันไปสบายแล้ว' },
  { k: 'bring', item: 'thaitea', ask: 'อยากดื่มชาเย็นหวานๆ อีกสักแก้ว ก่อนจะไป', bye: 'ชื่นใจจัง... ฝากดูแลเมืองนี้ด้วยนะ' },
  { k: 'bring', item: 'namlamyai', ask: 'น้ำลำไยเย็นๆ ที่ตลาด... คิดถึงรสนั้นจัง', bye: 'หวานเย็นชื่นใจ ขอบคุณมากนะ' },
  { k: 'bring', item: 'coffee', ask: 'ตอนอยู่ ฉันต้องกินกาแฟทุกเช้า ขออีกกระป๋องได้ไหม', bye: 'ตื่นตัวเลย! ถึงเวลาเดินทางแล้ว ลาก่อนนะ' },
  { k: 'bring', item: 'omelet', ask: 'ไข่เจียวฟูๆ แบบที่แม่ทำ... ช่วยหามาให้ทีนะ', bye: 'เหมือนฝีมือแม่เลย ฉันพร้อมไปแล้ว' },
  { k: 'tell', st: 'market', ask: 'ช่วยไปบอกแม่ค้าที่ตลาดกลางทีว่า ฉันไม่โกรธเรื่องเงินทอนแล้วนะ', say: '💌 ส่งข้อความถึงแม่ค้าแล้ว: "ฉันไม่โกรธแล้วนะ"', bye: 'ได้ยินว่าเขายิ้มด้วย... ใจฉันเบาแล้ว' },
  { k: 'tell', st: 'door_school', ask: 'ไปบอกเพื่อนที่มหาวิทยาลัยทีว่า หนังสือที่ยืมไป ให้เก็บไว้เป็นที่ระลึกเลย', say: '💌 ฝากข้อความถึงเพื่อนที่มหาวิทยาลัยแล้ว', bye: 'ดีจัง เพื่อนจะได้ไม่ต้องคิดมาก' },
  { k: 'tell', st: 'fishclub', ask: 'ช่วยไปบอกพวกที่สมาคมประมงว่า จุดตกปลาลับของฉันอยู่ใต้สะพานนะ', say: '💌 บอกความลับจุดตกปลาให้สมาคมประมงแล้ว', bye: 'ฮ่าๆ ความลับนั้นไม่ต้องเก็บแล้ว ขอบใจนะ' },
  { k: 'tell', st: 'square', ask: 'ไปที่ศาลาประชาคม บอกทุกคนทีว่าฉันมีความสุขที่ได้อยู่เมืองนี้', say: '💌 ประกาศที่ศาลาประชาคมแล้ว: "เขามีความสุขที่ได้อยู่เมืองนี้"', bye: 'ขอบคุณ... ฉันไปอย่างมีความสุขแล้ว' },
];
const CHARMS = {   // 🧿 night charms: crafted from what you find at night (use yourself or sell/trade to anyone)
  c_saisin: { need: { n_jasmine: 2, n_firefly: 1 } },
  c_lamp: { need: { n_moonshroom: 2, n_moonstone: 1 } },
};
const LAMP_EXTRA = 2;   // a night guide lantern used at night: +2 forage spots that night
// the lantern rite: hold to warm the bar; let go between GOLD[0] and GOLD[1]
const GOLD = [.78, .95], HOLD_MS = 2000;
const fresh = () => ({ peace: 30, day: null, night: null, lamp: 0, q: null, n: 0, pd: '' });
// a new real day lowers peace a little (graves need care), never below 0
function dayDecay(u, dk) { if (u.pd && u.pd !== dk) u.peace = Math.max(0, u.peace - 12); u.pd = dk; }
const addPeace = (u, n) => { u.peace = Math.max(0, Math.min(PEACE_MAX, u.peace + n)); };
// day chores: 3–4 distinct spots
function makeDay(until) {
  const s = [...SPOTS].sort(() => Math.random() - .5), n = 3 + r(2);
  return { until, ch: Array.from({ length: n }, (_, i) => ({ k: CHORES[r(CHORES.length)].k, x: s[i][0] + .5, y: s[i][1] + .5, done: 0 })) };
}
// night: forage spots (more with peace) and 2–3 spirits (rare ones likelier with peace)
function forageN(peace, extra = 0) { return 3 + Math.floor(peace / 25) + extra; }
const rareChance = peace => .05 + peace / 100 * .25;
function rollForage(peace) {
  const w = FORAGE.map(([id, wt]) => [id, id === 'n_moonstone' ? wt * (1 + peace / 25) : wt]), tot = w.reduce((s, q) => s + q[1], 0);
  let x = Math.random() * tot; for (const [id, wt] of w) if ((x -= wt) < 0) return id; return w[0][0];
}
function makeNight(until, peace, extra = 0) {
  const s = [...SPOTS].sort(() => Math.random() - .5), nf = Math.min(forageN(peace, extra), s.length - 3), ns = 2 + r(2);
  const f = Array.from({ length: nf }, (_, i) => ({ id: rollForage(peace), x: s[i][0] + .5, y: s[i][1] + .5, got: 0 }));
  const names = [...NAMES].sort(() => Math.random() - .5);
  const sp = Array.from({ length: ns }, (_, i) => ({ x: s[nf + i][0] + .5, y: s[nf + i][1] + .3, name: names[i], rare: Math.random() < rareChance(peace) ? 1 : 0, gone: 0 }));
  return { until, f, s: sp, x: extra };
}
const request = () => ({ ...pick(REQUESTS), stage: 'go' });   // go → (bring item / tell at station) → ready → released
const released = p => p >= GOLD[0] && p <= GOLD[1];
// reward for sending a spirit off: grows with job level; rare spirits pay double; a monk at the rite ×1.5
function reward(L, rare, coop) {
  const m = (rare ? 2 : 1) * (coop ? COOP : 1);
  return { money: Math.round((220 + 40 * L) * m), xp: Math.round((rare ? 4 : 2) * (coop ? COOP : 1)), peace: 10, drop: Math.random() < (rare ? .5 : .12) ? 'n_spiritpearl' : '' };
}
const monkReward = coop => ({ money: Math.round(120 * coop), virtue: 3 });
function canCraft(inv, id) { const c = CHARMS[id]; return !!c && Object.entries(c.need).every(([k, n]) => (inv[k] || 0) >= n); }
module.exports = { COOP, COOP_R, PEACE_MAX, isSpiritHour, SPOTS, CHORES, CHORE, FORAGE, REQUESTS, CHARMS, LAMP_EXTRA, GOLD, HOLD_MS,
  fresh, dayDecay, addPeace, makeDay, forageN, rareChance, rollForage, makeNight, request, released, reward, monkReward, canCraft };
