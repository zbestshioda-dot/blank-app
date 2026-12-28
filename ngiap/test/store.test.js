// node ngiap/test/store.test.js · เซฟโลก: เก็บแล้วเปิดได้เหมือนเดิม ไฟล์เสียใช้ของสำรอง และเซิร์ฟเวอร์จริงถูกปิดแล้วเปิดใหม่
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process'), store = require('../server/store.js'), { World } = require('../server/world.js'), WS = require('ws');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ng-')), wait = ms => new Promise(r => setTimeout(r, ms)), J = o => JSON.parse(JSON.stringify(o)); let T = Date.parse('2026-12-27T10:00:00Z');
const live = []; process.on('exit', () => live.forEach(p => p.kill('SIGKILL')));
(async () => {
  const d = tmp(), S = store(d, () => T), id = 'abcdefg', w = new World(id, 9), send = () => { }; S.worlds.set(id, w); const A = w.join(null, send), B = w.join(null, send);
  // โลกที่เล่นไปแล้ว: ประตูเปิด ตู้ค้นแล้ว ตัวตาย คนถูกจับ ขวดกำลังลอย
  const g = w.g; g.m.doors[0].open = true; g.m.doors[1].broken = true; g.m.boxes[0].done = true; g.m.boxes[1].items = ['bat']; g.p = A.p; g.kill(g.z[0], 'x'); Object.assign(A.p, { x: 24.5, y: 36.5, hp: 61, bottle: 3, bit: 1, light: 1, ws: [{ k: 'fist', hp: 0 }, { k: 'bat', hp: 33 }], w: 1 }); const z = g.z[1]; z.st = 'grab'; z.by = A.p; A.p.grabs = [z]; A.p.act = { k: 'help', t: 1, d: 3, o: B.p }; g.t = 77; g.fly.push({ x0: 1, y0: 1, x: 2, y: 2, t: 0, d: 1 });
  const r = World.unpack(J(w.pack())), q = r.g; assert.equal(q.t, 77); assert.equal(q.m.doors[0].open, true); assert.equal(q.m.doors[1].broken, true); assert.equal(q.m.boxes[0].done, true); assert.deepEqual(q.m.boxes[1].items, ['bat']); assert.equal(q.z.length, g.z.length); assert.equal(q.z[0].st, 'dead'); assert.equal(q.z[1].st, 'chase', 'ปล่อยคนที่จับอยู่'); assert.equal(q.sd, g.sd); assert.equal(q.fly.length, 1);
  const a = q.ps[0]; assert.deepEqual([a.x, a.y, a.hp, a.bottle, a.bit, a.w, a.ws[1].hp, a.grabs.length, a.act, a.away], [24.5, 36.5, 61, 3, 1, 1, 33, 0, null, 1]); assert.equal(r.join(A.token, send).id, A.id); for (let i = 0; i < 60; i++) r.tick(); assert(!q.over);
  { const o = J(w.pack()); o.g.doors.push([99, 99, true, false, false, 1]); o.g.boxes.length = 1; delete o.g.ps[0].stepT; const n = World.unpack(o); assert.equal(n.g.ps[0].stepT, 0, 'ช่องใหม่ในเกมรุ่นหลังได้ค่าเริ่มต้น'); assert.equal(n.g.m.doors[0].open, true); }
  // ทุกคนออก = โลกหยุด ไม่ใช่แพ้
  w.leave(A, send); w.leave(B, send); assert.equal(g.over, ''); const t = g.t; for (let i = 0; i < 430; i++) { w.tick(); S.care(w); if (i % 50 === 0) await wait(5); } await wait(60); assert.equal(g.t, t); assert(!S.worlds.has(id), 'ไม่มีคนแล้วปิดโลก'); assert(S.has(id));
  const w2 = S.open(id, 9); assert.equal(w2.g.ps[0].bottle, 3); assert.equal(S.open('zzzzzzz', 9), null); assert.equal(S.open('../../x', 9), null); assert.equal(S.open(undefined, 9), null);
  // คนกลับเข้ามาตอนกำลังเซฟปิด: โลกต้องไม่หาย
  w2.empty = 99; const sv = S.save(w2, true); w2.join(A.token, send); await sv; assert.equal(S.worlds.get(id), w2);
  // ไฟล์เสีย = ใช้ของสำรอง และเก็บไฟล์เสียไว้
  S.worlds.clear(); fs.writeFileSync(path.join(d, id + '.json'), '{"v":1,"g":'); const err = console.error; console.error = () => { }; const S2 = store(d, () => T); assert.equal(S2.open(id, 9).g.ps[0].bottle, 3); assert(fs.readdirSync(d).some(f => f.includes('.bad-')));
  // เก็บสำรอง 14 วัน
  const w3 = S2.worlds.get(id); w3.join(A.token, send); for (let i = 0; i < 17; i++) { T += 864e5; await S2.save(w3); } assert.equal(fs.readdirSync(path.join(d, 'back')).length, 14);
  // เซฟไม่ลงดิสก์: เตือน แล้วลองใหม่เอง
  fs.renameSync(d, d + 'x'); await S2.save(w3); assert.equal(S2.bad, 1); fs.renameSync(d + 'x', d); T += 6000; S2.care(w3); await wait(50); assert.equal(S2.bad, 0); console.error = err;
  for (let i = 0; i < 30; i++) w3.join(null, send); assert(w3.seats.length <= 24 && w3.seats.some(s => s.token === A.token), 'คนใหม่ไม่ไล่คนเก่าออก');
  // เซิร์ฟเวอร์จริง: ปิดดีๆ และดับกะทันหัน
  const D = tmp(), boot = () => new Promise((ok, no) => { const p = spawn(process.execPath, [path.join(__dirname, '../server/index.js'), '0'], { env: { ...process.env, NGIAP_DATA: D, PORT: '0' } }); live.push(p); let o = ''; p.stdout.on('data', c => { o += c; const m = /localhost:(\d+)/.exec(o); if (m) ok({ p, port: m[1] }); }); p.stderr.on('data', c => no(new Error(String(c)))); });
  const go = (port, r, tk = '') => new Promise(ok => { const s = new WS(`ws://localhost:${port}/ws?r=${r}&t=${tk}`), o = { s }; s.on('message', m => { m = JSON.parse(m); if (m.hi) o.tk = m.hi; if (m.p) { o.x = m.p[0]; o.y = m.p[1]; if (!o.got) { o.got = 1; ok(o); } } }); s.on('close', c => { o.code = c; ok(o); }); });
  let s = await boot(); const rid = (await (await fetch(`http://localhost:${s.port}/api/new`, { method: 'POST' })).json()).id; let c = await go(s.port, rid); const x0 = c.x; for (let n = 1; n <= 14; n++) { c.s.send(JSON.stringify({ n, i: [0, 100, null, 0] })); await wait(50); } await wait(250); const [x, y] = [c.x, c.y]; assert(y > 45 || x !== x0, 'เดินแล้ว');
  const bye = p => new Promise(r => p.on('exit', r)); let e = bye(s.p); s.p.kill('SIGTERM'); await e; s = await boot(); c = await go(s.port, rid, c.tk); assert.deepEqual([c.x, c.y], [x, y], 'ปิดเปิดเครื่องแล้วอยู่ที่เดิม');
  const c2 = await go(s.port, rid, c.tk); await wait(100); assert.equal(c.code, 4004, 'เปิดซ้ำ หน้าต่างเก่าหลุด'); c2.s.close(); await wait(400); e = bye(s.p); s.p.kill('SIGKILL'); await e; s = await boot(); c = await go(s.port, rid, c2.tk); assert.deepEqual([c.x, c.y], [x, y], 'ดับกะทันหันหลังออกจากเมือง'); s.p.kill('SIGTERM'); console.log('ok เซฟโลก');  process.exit(0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
