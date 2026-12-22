'use strict';
// 💎 the diamond shop's two pages, built from the real packs (server/pay.js): every pack shown with its price, the numbers add up, each player is only offered what they can buy, nothing undefined
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert'), PAY = require('../server/pay'), VIP = require('../server/vip');
const src = fs.readFileSync(path.join(__dirname, '../public/topup.js'), 'utf8').replace("'use strict';", '');
const c = vm.createContext({ console, setInterval() { }, history: {}, location: { search: '' }, URLSearchParams, performance, FN: {}, clockOff: 0, payOpenRef: '', payBackRef: '', payAdm: null, creds: {}, P: new Map(), myId: 1, panel: null, ECO: false,
  G: { outfitDefs: { angel: { name: 'ชุดเทวดา' }, a: { name: 'ชุด ก', gems: 250 }, b: { name: 'ชุด ข', gems: 900 }, z: { name: 'ชุดแอดมิน', gems: 9999, adm: 1 } }, payTitle: { title: 'ผู้สนับสนุนเมือง' } },
  esc: s => String(s).replace(/[&<>"]/g, x => `&#${x.charCodeAt(0)};`), money: n => n + ' LC', titleHtml: t => t, ofName: o => o?.name, ofGems: o => o.gems, gcOn: () => false, B: (l, m, k, dis) => `<button ${dis ? 'disabled' : ''} data-m='${JSON.stringify(m)}'>${l}</button>` });
vm.runInContext(src, c);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/gacha.js'), 'utf8').match(/^const gcCard = .*$/m)[0], Object.assign(c, { gcImg: k => `<img data-k="${k}">` }));   // 🎱 the machine's own card
const see = (me, res, sel, ref) => { c.me = { gems: 10, contacts: [], outfits: [], ...me }; c.payRes = { on: 1, pv: 0, packs: PAY.PACKS, first: 1, bonus: PAY.FIRST_BONUS, methods: { slip: 1 }, my: [], stBuy: 0, tpOn: 1, prem: 0, hasAngel: 0, paid: 0, vip: VIP.TIERS, rnD: VIP.RENEW_DAYS, rnG: VIP.RENEW_GEMS, ...res }; c.paySel = { pack: 'p100', m: 'slip', to: '', ...sel }; c.payOpenRef = ref || '';
  const out = [vm.runInContext('shopHtml()', c), vm.runInContext('topupHtml()', c)]; for (const h of out) assert(!/undefined|NaN|\[object/.test(h), h.match(/.{0,60}(undefined|NaN|\[object).{0,40}/)?.[0]); return out; };
const top = h => h.match(/class="dsTop"[^>]*data-m="([^"]*)"/)[1].match(/id&#34;:&#34;(\w+)/)[1];
// a new player: all packs with their prices, the starter pack on top, the first-time extra counted in
let [shop, pay] = see({}, {});
for (const p of PAY.PACKS) assert(shop.includes(`id&#34;:&#34;${p.id}&#34;`) && shop.includes(`฿${p.thb}`), 'missing ' + p.id);
assert.equal(top(shop), 'starter'); assert(shop.includes('💎1,500') && shop.includes('รวมแถม 500') && shop.includes('💎120')); assert(pay.includes('💎150') && pay.includes('ชำระ ฿29'));
// "better value" = diamonds per baht against the smallest pack, never more
const g = PAY.PACKS.filter(p => !p.kind), base = g.reduce((a, p) => p.thb < a.thb ? p : a);
for (const p of g) { const m = Math.round(p.gems / p.thb / (base.gems / base.thb) * 100 - 100); assert.equal(shop.includes(`+${m}%<`), m > 0, p.id); }
// not the first time: no extra anywhere; a gift never gets it either
[shop, pay] = see({}, { first: 0, stBuy: 1 }); assert(!shop.includes('แถม') && shop.includes('💎1,000')); assert.equal(top(shop), 'month');
[, pay] = see({ contacts: [{ p: 'x1', n: 'มะลิ' }] }, {}, { to: 'x1' }); assert(pay.includes('💎100') && !pay.includes('รวมแถม') && pay.includes('ให้ มะลิ'));
// owns everything: the angel outfit can only be a gift, and only with friends
[shop, pay] = see({ outfits: ['angel'], card: { until: Date.now() + 20 * 864e5 } }, { first: 0, stBuy: 1, hasAngel: 1, prem: 1 }, { pack: 'angel' }); assert.equal(top(shop), 'month'); assert(/disabled[^>]*angel/.test(shop) && pay.includes('disabled') && !pay.includes('"payBuy"'));
[shop] = see({ outfits: ['angel'], contacts: [{ p: 'x1', n: 'มะลิ' }] }, { hasAngel: 1 }); assert(!/disabled[^>]*angel/.test(shop) && shop.includes('ให้เพื่อน ฿99'));
// the monthly card: near its end it says what renewing now gives, and moves to the top; long to go = the VIP card is on top
[shop] = see({ card: { until: Date.now() + 1.5 * 864e5 } }, { stBuy: 1 }); assert.equal(top(shop), 'month'); assert(shop.includes(`ต่อตอนนี้แถม 💎${VIP.RENEW_GEMS}`));
[shop] = see({ card: { until: Date.now() + 20 * 864e5 } }, { stBuy: 1 }); assert.equal(top(shop), 'tpass'); assert(shop.includes('เหลือ 20 วัน ซื้อต่อได้'));
[shop] = see({ card: { until: Date.now() - 864e5 } }, { stBuy: 1 }); assert(!shop.includes('เหลือ'));   // run out = as if never bought
// orders: open → QR + a way back to it from the shop · paid, waiting for an admin, closed → their own words · paying switched off → no pay button
const o = { ref: '7', pack: 'p300', gems: 300, bonus: 0, thb: 79, m: 'slip', t: Date.now(), st: 'new', qr: 'QRDATA' };
[shop, pay] = see({}, { my: [o] }, {}, '7'); assert(shop.includes('รอชำระ: 💎450 ฿79') && pay.includes('id="payQr"') && pay.includes('id="paySlipPick"') && !pay.includes('payOk'));
for (const [st, w] of [['paid', 'สำเร็จ'], ['review', 'แอดมินกำลังตรวจ'], ['void', 'รายการนี้ปิดแล้ว']]) assert(see({}, { my: [{ ...o, st, qr: '' }] }, {}, '7')[1].includes(w), st);
[, pay] = see({}, { on: 0, pv: 1 }); assert(pay.includes('เปิดชำระเร็วๆ นี้') && !pay.includes('"payBuy"'));
[shop, pay] = see({}, { on: 0 }); assert(shop.includes('ยังไม่เปิดให้บริการ') && !shop.includes('dsPack"') && pay.includes('ยังไม่เปิดให้บริการ'));
// 🎱 the gacha card: only while the machine can be used, first of all in the shop, and it says so when a free ticket waits
assert(!shop.includes('dsTop gc')); c.gcOn = () => true; [shop] = see({}, {}); assert(shop.indexOf('dsTop gc') > 0 && shop.indexOf('dsTop gc') < shop.indexOf('class="dsTop"') && shop.includes('ไปหมุน') && !shop.includes('ตั๋วฟรี')); assert.equal(top(shop), 'starter');
[shop] = see({ inv: { gticket: 2 } }, {}); assert(shop.includes('มีตั๋วฟรี 2 ใบ') && shop.includes('หมุนฟรี')); c.gcOn = () => false;
// the shop window never offers an admin outfit; the dearest one you don't have yet comes first
[shop] = see({}, {}); assert(shop.includes('ชุด ข') && !shop.includes('ชุดแอดมิน'));
// every me.<field> these pages read is really sent by the server (the rename card once was not: owners were told to pay 💎100)
const sv = fs.readFileSync(path.join(__dirname, '../server/index.js'), 'utf8'), at = sv.indexOf("t: 'me', blk:"), st = sv.slice(at, sv.indexOf('\nfunction ', at)); assert(at > 0);
for (const k of new Set([...src.matchAll(/\bme\??\.(\w+)/g)].map(m => m[1]))) assert(new RegExp(`[{,\\s]${k}(:|,)`).test(st), 'the page reads me.' + k + ' but the server never sends it');
console.log('ok   diamond shop: every pack, right numbers, only what the player can buy');
