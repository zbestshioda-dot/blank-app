'use strict';
// 🎁 node tools/gainfeed.test.js: which notices move to the "what you got" lines on the left, and the lines' own rules (public/gainfeed.js)
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
let now = 1000; const timers = [];
const el = () => ({ children: [], style: {}, classList: { toggle() { }, add(c) { this.o = c; } }, set innerHTML(v) { this.h = v; }, get innerHTML() { return this.h; }, appendChild(c) { this.children.push(c); c.p = this; }, remove() { this.p.children = this.p.children.filter(x => x !== this); }, replaceChildren() { this.children = []; }, animate() { }, offsetTop: 0, get offsetHeight() { return this.children.length * 32 - 2; } });
const box = el(), S = { blocked: false };
const ctx = vm.createContext({ performance: { now: () => now }, setTimeout: (f, ms) => { timers.push([now + ms, f]); return timers.length; }, clearTimeout: i => { if (i) timers[i - 1] = null; }, $: () => box, document: { createElement: el }, esc: s => String(s), bindSpr() { }, stgBlocked: () => S.blocked, popSafe: () => [], popRects: () => [], popSelf: () => null, freeSpot: (w, h, x, y) => [x, y], POP_HUD: '', POP_CARDS: '', FX_LOW: true, innerWidth: 390, innerHeight: 844, Math, String });
vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/gainfeed.js'), 'utf8') + ';this.X={isGain,gain,gainText,gainSay,GF}', ctx);
const { isGain, gain, gainText, gainSay, GF } = ctx.X;
const run = ms => { const end = now + ms; while (now < end) { now += 20; for (let i = 0; i < timers.length; i++) if (timers[i] && timers[i][0] <= now) { const f = timers[i][1]; timers[i] = null; f(); } } };
for (const m of ['คุยกับผู้กองเอก (สถานีตำรวจ) · 💞 +1 (1/3)', 'ส่งเอกสารที่ โรงพยาบาล เรียบร้อย ได้ 350 LC · กลับไปรับงานต่อ', '💰 เงินเดือนฐาน (สิบตำรวจ) +1,200 LC', '📖 เรื่องแรก · ได้ 💎5!', 'เก็บเกี่ยว 🥕แครอท ได้ 4 หน่วย', '🎁 ถุงสุ่มได้ 🥕แครอท x3!', 'ได้ EXP อาชีพ +25', '📋 ส่งออเดอร์สำเร็จ! ได้ 900 LC + 💎2', '🔓 ถอดรหัสสำเร็จ! รับ 300 LC (รอบรอง 1/3 วันนี้)']) assert(isGain(m), 'should go left: ' + m);
for (const m of ['พลังงานไม่พอ พักก่อนนะ', 'ซื้อ🍞ขนมปัง x2 ใส่กระเป๋าแล้ว 40 LC', '💸 วันนี้รายได้เกิน 50,000 LC แล้ว เริ่มเสียภาษี 5%', '🎉 เลเวลอาชีพตำรวจอัปเป็น Lv.5! ได้เงินจากงานเพิ่มเป็น +8%', 'กู้เงิน 5,000 LC (ยอดหนี้ 5,500 LC)', '🏆 ภารกิจแก๊งสำเร็จ! เข้าหน้าแก๊งกดรับ 5,000 LC + 💎5', 'วันนี้ได้เงินจากเกมครบ 300 LC แล้ว พรุ่งนี้มาใหม่', 'นั่งครบ 1 ชั่วโมงในเกมจะได้ 1 คาบ', '🚕 เรียกแท็กซี่แล้ว ค่าโดยสาร 50 LC', 'สมชาย เข้าเมืองแล้ว', '📬 บิลค่าน้ำ 50 LC + ค่าไฟ 80 LC มาแล้ว จ่ายภายในสิ้นเดือน']) assert(!isGain(m), 'should stay: ' + m);
const lines = () => box.children.map(c => c.innerHTML.replace(/<[^>]+>/g, ''));
gain('xp', '⭐', 'EXP', 350); gain('i_a', '🔩', 'ได้รับ ชิ้นส่วนอุปกรณ์หมอ (เทา)', 1, 'x', 1); gain('xp', '⭐', 'EXP', 50);
run(700); assert.deepStrictEqual(lines(), ['⭐EXP +400', '🔩ได้รับ ชิ้นส่วนอุปกรณ์หมอ (เทา) ']);   // same thing twice = one line that counts up
for (const k of 'bcd') gain('i_' + k, '🔩', k, 2, 'x'); run(900); assert.strictEqual(box.children.length, 3, 'never more than the room there is'); assert(GF.q.length === 2);
run(1700); assert(!lines()[0].includes('EXP'), 'the oldest goes first: ' + lines()); run(12000); assert.strictEqual(box.children.length + GF.q.length, 0, 'all gone');
gainSay('เควสต์สำเร็จ! +250 LC'); gain('lc', '🪙', 'ได้เงิน', 250, ' LC'); run(600); assert.strictEqual(box.children.length, 0, 'a card told it already');
S.blocked = true; gainText('ได้ 90 LC', '💰'); run(3000); assert.strictEqual(box.children.length, 0, 'waits under an open window'); S.blocked = false; run(600); assert.strictEqual(box.children.length, 1);
console.log('ok   gain lines on the left');
