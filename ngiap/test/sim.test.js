// node ngiap/test/sim.test.js · ฉากเดินถึงทุกจุด กติกาหลักถูก และความยากอยู่ในช่วงที่ตั้งไว้
const assert = require('assert'), { Game, R } = require('../public/js/sim.js'), { play } = require('./bots.js');
const g = new Game(5), f = g.field(g.p.x, g.p.y), ok = (x, y, r = 1.6) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (f[j * 60 + i] < 1e9 && Math.hypot(i + .5 - x, j + .5 - y) < r) return true; return false; };
for (const b of g.m.boxes) assert(ok(b.x + .5, b.y + .5), 'ถึงตู้ ' + b.name); for (const k of ['radio', 'ctrl', 'stairs']) assert(ok(g.m[k].x, g.m[k].y), k); for (const d of g.m.doors) assert(ok(d.x + .5, d.y + .5), d.name);
for (const z of g.z) assert(f[Math.floor(z.y) * 60 + Math.floor(z.x)] < 1e9, 'ผู้ติดเชื้ออยู่ในที่ปิด');
const still = { mx: 0, my: 0 }, alone = () => { const g = new Game(9); g.z.length = 0; const z = g.addZ(22.5, 45.5); z.a = -Math.PI / 2; g.p.x = 22.5; g.p.y = 44; return [g, z]; }, run = (g, s, i = still) => { for (let t = 0; t < s; t += .05) g.step(.05, { ...i }); };
{ const [g] = alone(); run(g, 3); assert.equal(g.p.bit, 1, 'ไม่ผลัก = โดนกัด'); }
{ const [g] = alone(); for (let i = 0; i < 80 && !g.p.grabs.length; i++) g.step(.05, { ...still }); assert(g.p.grabs.length); g.step(.8, { ...still }); g.push(); g.step(.05, { ...still }); assert.equal(g.p.bit, 0, 'ผลักทัน = ไม่โดนกัด'); }
{ const g = new Game(3); g.z.length = 0; const near = g.addZ(20, 34), far = g.addZ(23, 48); g.noise(20, 30, R.bottle, 'bottle'); assert.equal(near.st, 'inv'); assert.notEqual(far.st, 'inv', 'หลังกำแพงหรือไกลเกินไม่ได้ยิน'); }
const a = play('lure', 11), b = play('lure', 11); assert.deepEqual(a, b, 'เลขเดิมต้องได้ผลเดิม');
const win = k => { let n = 0; for (let s = 1; s <= 16; s++) { const r = play(k, s * 131); assert(!/stuck/.test(r.over), k + ' ' + r.over); n += r.over === 'win'; } return n; }, rush = win('rush'), lure = win('lure');
assert(rush <= 6, 'เดินดุ่มต้องไม่รอดง่าย ' + rush); assert(lure >= 9, 'ใช้เสียงล่อต้องได้เปรียบ ' + lure); console.log('ok เดินดุ่มรอด', rush + '/16', 'ใช้เสียงล่อรอด', lure + '/16');
