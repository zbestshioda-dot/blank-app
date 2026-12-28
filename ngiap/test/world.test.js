// node ngiap/test/world.test.js · โลกของเพื่อน: เข้า ออก หลุด กลับ ข้อความมั่ว และไม่ส่งสิ่งที่มองไม่เห็น
const assert = require('assert'), { World } = require('../server/world.js'), { pack, unpack } = require('../public/js/net.js'), hyp = Math.hypot, mk = () => { const L = []; const f = o => L.push(JSON.parse(JSON.stringify(o))); f.L = L; return f; };
{ const r = unpack(pack(4095, 59.5, .25, -1, 255, 1))[0]; assert(r[0] === 4095 && r[1] === 59.5 && r[2] === .25 && Math.abs(r[3] - 5.283) < .06 && r[4] === 255 && r[5] === 1, r.join()); }
const w = new World('t', 7), a = mk(), b = mk(), A = w.join(null, a), B = w.join(null, b); let n = 0; const go = (k, i = [0, 0, null, 0], c) => { for (let j = 0; j < k; j++) { n++; w.say(A, { n, i, c: j ? undefined : c }); w.say(B, { n, i: [0, 0, null, 0] }); w.tick(); } };
go(10); assert.equal(w.g.ps.length, 2); assert(a.L.at(-1).o.some(r => r[0] === B.id), 'อยู่ห้องเดียวกันต้องเห็นกัน'); const x = A.p.x; A.p.y = B.p.y = 45.4; go(12, [100, 0, null, 0]); assert(A.p.x > x + 1, 'เดิน'); assert.equal(a.L.at(-1).n, A.ack);
// ไม่ส่งตัวที่มองไม่เห็น
let sent = 0; for (const m of a.L) for (const r of unpack(m.z || '')) { sent++; const z = w.g.z[r[0]]; assert(hyp(z.x - A.p.x, z.y - A.p.y) < 26); } A.p.x = 24; A.p.y = 36.5; B.p.x = 22.5; B.p.y = 44.5; go(4); assert(!a.L.at(-1).o.length, 'เพื่อนอยู่หลังกำแพงต้องไม่ส่งตำแหน่ง');
// ผู้ติดเชื้อ: ตัวบนถนนโล่งต้องส่ง ตัวในบ้านหลังกำแพงต้องไม่ส่ง
w.g.z.length = 0; const seen = w.g.addZ(28, 36.5), hid = w.g.addZ(22.5, 45.5); seen.stag = hid.stag = 9; assert(w.g.los(24, 36.5, 28, 36.5) && !w.g.los(24, 36.5, 22.5, 45.5)); A.p.x = 24; A.p.y = 36.5; go(4); const ids = unpack(a.L.at(-1).z).map(r => r[0]); assert(ids.includes(seen.id), 'ตัวที่เห็นต้องส่ง'); assert(!ids.includes(hid.id), 'ตัวหลังกำแพงต้องไม่ส่ง'); sent += ids.length;
// ข้อความมั่วต้องไม่ล้ม และวิ่งเร็วเกินไม่ได้
for (const m of [null, 5, [], {}, { n: 'x' }, { n: 1e9, i: 0 }, { n: NaN, i: [] }, { n: 5e5, i: ['a', {}, 'z', 'q'], c: [['throw', 'x'], ['throw', [NaN, 1]], ['tap'], 'zz', {}, null] }]) w.say(A, m); w.tick(); A.ack = 0; A.q.length = 0; assert(Number.isFinite(A.p.x + A.p.y + A.p.a)); w.g.z.length = 0; A.p.x = 10; A.p.y = 36.5; A.p.act = null; const x0 = A.p.x; for (let k = 1; k <= 100; k++) w.say(A, { n: k, i: [1e9, 0, null, 1] }); for (let k = 0; k < 20; k++) w.tick(); assert(A.p.x - x0 < 5.3, 'ส่งก้าวรัวแล้วต้องไม่เร็วกว่าเดิม ' + (A.p.x - x0));
// หลุดแล้วกลับ
B.p.bottle = 2; const id = B.id, tk = B.token; w.leave(B, b); assert.equal(B.p.away, 1); w.tick(); const b2 = mk(), B2 = w.join(tk, b2); assert.equal(B2.id, id); assert.equal(B2.p.bottle, 2); assert.equal(B2.p.away, 0); w.leave(B2, b); assert.equal(B2.p.away, 0, 'สายเก่าปิดทีหลังต้องไม่เตะคนที่กลับมาแล้ว');
// เต็ม 8 คน
for (let i = 0; i < 6; i++) assert(w.join(null, mk())); assert.equal(w.join(null, mk()), null, 'คนที่ 9 เข้าไม่ได้');
// ทุกคนล้ม = จบ แล้วเริ่มใหม่ได้
for (const p of w.g.ps) { w.g.p = p; w.g.fallen(p); } assert.equal(w.g.over, 'dead'); w.tick(); assert.equal(a.L.at(-1).over, 'dead'); w.say(A, { again: 1 }); assert(a.L.at(-1).again && !w.g.over && w.g.ps.length === 8); console.log('ok โลกของเพื่อน ส่งแถวผู้ติดเชื้อ', sent);
