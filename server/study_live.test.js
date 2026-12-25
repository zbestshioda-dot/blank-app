'use strict';
// 🎓 two players at the desks on an isolated server: a class is one game, studying together gives both more EXP, the question at the end, the invitation. No browser, ~5 s
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-study-')), port = 3988, sockets = []; let srv;
// for this test only: the desks and the counter stand on the square where newcomers arrive, always open, the course is free
const pre = path.join(dir, 'pre.js'); fs.writeFileSync(pre, `if (/index\\.js$/.test(process.argv[1] || '')) { const D = require(${JSON.stringify(path.join(__dirname, 'data.js'))}); for (const s of D.STATIONS) if (s.type === 'sdesk' || s.type === 'school') { delete s.room; s.area = 'town'; s.x = 48 + (s.idx || 0); s.y = 32; s.r = 60; } D.HOURS.school = [0, 24]; D.LICENSES.hs.price = 0; }`);
async function until(label, check, ms = 6000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(30); } assert.fail('Timed out waiting for ' + label); }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws); const c = { me: {}, st: {}, toasts: [], send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0 });
  ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'study') c.st[m.op] = m; if (m.t === 'toast') c.toasts.push(m.text || m.m || JSON.stringify(m)); }); await once(ws, 'open'); login(0); await until('login', () => c.me.phone); return c;
}
(async () => {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0', NODE_OPTIONS: '--require ' + pre } });
  let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000);
  const a = await join('sunpupil'), b = await join('moonpupil'), id = require('./data').STATIONS.find(s => s.type === 'school').id;
  for (const p of [a, b]) p.send({ t: 'act', st: id, a: 'enroll', lic: 'hs' }); await until('enrolled', () => a.me.enrolled === 'hs' && b.me.enrolled === 'hs');
  a.send({ t: 'act', st: 'sdesk0', a: 'sit' }); await until('a sits', () => a.st.in && a.me.desk === 0); assert.equal(a.st.in.i, 0);
  a.send({ t: 'study', op: 'end', in: 1 }); await sleep(300); assert(!a.st.end, 'a class that never began gives nothing');
  a.send({ t: 'contact_add', phone: b.me.phone }); await until('friend', () => a.me.friends?.some(f => f.p === b.me.phone && f.on));
  a.send({ t: 'study', op: 'call', p: b.me.phone }); await until('the invitation', () => b.st.call); assert.equal(b.st.call.n, 'sunpupil');
  // alone
  a.send({ t: 'study', op: 'go' }); await until('the class begins', () => a.st.go); assert.equal(a.st.go.g, 'rocket');
  a.send({ t: 'study', op: 'end', in: .9 }); await until('the class is over', () => a.st.end); assert.equal(a.st.end.stars, 1, 'over in no time = one star'); assert.deepEqual(a.st.end.parts, []); assert.equal(a.st.end.xp, 10); await until('counted', () => a.me.classes === 1);
  a.send({ t: 'study', op: 'end', in: .9 }); await sleep(250); assert.equal(a.me.classes, 1, 'the same class twice gives nothing');
  assert.equal(a.st.end.q.o.length > 1, true); a.send({ t: 'study', op: 'ans', i: 0 }); await until('the answer', () => a.st.ans); assert.equal(!!a.st.ans.ok, a.st.ans.ans === 0);
  // together
  b.send({ t: 'act', st: 'sdesk1', a: 'sit' }); await until('b sits', () => b.me.desk === 1); a.st = {}; await sleep(900);
  a.send({ t: 'study', op: 'go' }); await until('second class', () => a.st.go); assert.equal(a.st.go.g, 'citymap'); a.send({ t: 'study', op: 'end', in: .9 }); await until('second class over', () => a.st.end);
  assert.equal(a.st.end.mates, 1); assert.deepEqual(a.st.end.parts, [['mate', 1.5]]); assert.equal(a.st.end.xp, 11.5);
  // to the end of the course
  for (const g of ['cake', 'hop']) { a.st = {}; await sleep(900); a.send({ t: 'study', op: 'go' }); await until(g, () => a.st.go); assert.equal(a.st.go.g, g); a.send({ t: 'study', op: 'end', in: 1 }); await until(g + ' over', () => a.st.end); }
  assert.equal(a.st.end.grad, 20); await until('the diploma', () => (a.me.licenses || []).includes('hs') && !a.me.enrolled);
  console.log('ok   study live: one game a class, together = more EXP for both, the invitation, the question, the diploma');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => { for (const w of sockets) w.close(); if (srv) { srv.kill(); await once(srv, 'exit').catch(() => { }); } fs.rmSync(dir, { recursive: true, force: true }); });
