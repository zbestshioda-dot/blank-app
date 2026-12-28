'use strict';
// 🤝 a newcomer with a friend's code on an isolated server: the pair begins, words, warp, a visit, rides and prayers side by side, the lamp and the titles, blocking. No browser, ~8 s
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-mentor-')), port = 3979, sockets = []; let srv;
// for this test only: a ride and the altar stand on the square where newcomers arrive; whoever is called sun… has been here for a month, moon… has played an hour already; a new pair gives the newcomer a lamp to put up
const pre = path.join(dir, 'pre.js'); fs.writeFileSync(pre, `if (/index\\.js$/.test(process.argv[1] || '')) { const D = require(${JSON.stringify(path.join(__dirname, 'data.js'))}), M = require(${JSON.stringify(path.join(__dirname, 'mentor.js'))});
  for (const s of D.STATIONS) if (s.type === 'ride' && s.k === 'carousel' || s.type === 'wpray') { delete s.room; s.area = 'town'; s.x = 48; s.y = 32; s.r = 60; }
  const age = a => { if (/^sun/.test(a?.name || '')) { a.created = Date.now() - 30 * 864e5; a.playMin = 900; } if (/^moon/.test(a?.name || '')) a.playMin = 60; }, w = M.whyNot, f = M.full, g = M.start; M.start = (a, o, ...r) => { age(o); const ok = g(a, o, ...r); if (ok) a.furniture = [...(a.furniture || []), 'xdlamp']; return ok; }; M.whyNot = (o, t) => { age(o); return w(o, t); }; M.full = a => { age(a); return f(a); }; }`);
async function until(label, check, ms = 6000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(30); } assert.fail('Timed out waiting for ' + label); }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws); const c = { me: {}, mt: {}, got: [], mail: [], toasts: [], pos: null, send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0 });
  ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'refcode') c.code = m; if (m.t === 'mail') c.mail = m.list; if (m.t === 'mentor') { c.mt = m; if (m.got) c.got.push(m.got); if (m.fin) c.fin = 1; } if (m.t === 'toast') c.toasts.push(m.msg); }); await once(ws, 'open'); login(0); await until('login', () => c.me.phone); return c;
}
(async () => {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0', NODE_OPTIONS: '--require ' + pre } });
  let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000);
  const sun = await join('sunguide'), moon = await join('moonkid'), star = await join('moonstar');
  sun.send({ t: 'refcode' }); await until('the code', () => sun.code?.code); moon.send({ t: 'mentor', op: 'see' }); await until('the empty window', () => moon.mt.t); assert.equal(moon.mt.role, ''); assert.equal(moon.mt.fresh, 1); assert.equal(moon.mt.from, null);
  moon.send({ t: 'refuse', code: sun.code.code }); await until('the pair', () => moon.mt.role === 't' && sun.mt.role === 'm'); assert.equal(moon.mt.o.n, 'sunguide'); assert.equal(sun.mt.o.n, 'moonkid'); await until('letters', () => moon.mail.some(x => x.go === 'mentor') && sun.mail.some(x => x.go === 'mentor')); await until('me', () => moon.me.mt === 't' && sun.me.mt === 'm');
  star.send({ t: 'refuse', code: sun.code.code }); await until('the code counts', () => star.toasts.some(x => /sunguide/.test(x))); star.send({ t: 'mentor', op: 'see' }); await until('no second one', () => star.mt.t); assert.equal(star.mt.role, ''); assert.equal(star.mt.from, null, 'the helper is busy');
  moon.send({ t: 'mentor', op: 'say', i: 0 }); await until('half a hello', () => sun.mt.hi?.[1] === 1); moon.send({ t: 'mentor', op: 'say', i: 99 }); await sleep(100); sun.send({ t: 'mentor', op: 'say', i: 0 }); await until('hello', () => moon.got.includes('hi') && sun.got.includes('hi')); assert(moon.mail.some(x => x.from === 'sunguide'));
  // the newcomer rides, the helper rides next to them
  const D = require('./data'), ride = D.STATIONS.find(s => s.type === 'ride' && s.k === 'carousel').id, altar = D.STATIONS.find(s => s.type === 'wpray').id;
  for (const p of [moon, sun]) p.send({ t: 'act', st: ride, a: 'play' }); await until('the ride', () => moon.got.includes('ride') && sun.got.includes('ride'));
  for (const p of [moon, sun]) p.send({ t: 'act', st: altar, a: 'pray' }); await until('the prayer', () => sun.got.includes('pray'));
  // to the newcomer's home
  const i = () => moon.me.house; sun.send({ t: 'visit', p: moon.me.phone }); await until('the visit', () => sun.got.includes('visit')); await until('the plot reaches the newcomer', () => i() >= 0); assert.equal(Object.keys(sun.mt.s).length, 4); assert(!sun.fin);
  sun.send({ t: 'mentor', op: 'go' }); await until('the warp', () => sun.toasts.some(x => /วาร์ปมาหา moonkid/.test(x)));
  moon.send({ t: 'mentor', op: 'see' }); await sleep(80); assert.equal(moon.mt.o.on, 1);
  // the fifth: a piece in the home
  const lamp = c => [...(c.me.furniture || []), ...(c.me.keep || [])].filter(k => /^mtlamp/.test(k)).length, R = D.houseRect(1); assert(moon.me.furniture.includes('xdlamp')); moon.send({ t: 'hplace', k: 'xdlamp', fl: 1, x: (R.x0 + R.x1) / 2, y: 7 });
  await until('the book is finished', () => moon.fin && sun.fin); await until('a lamp each + the titles', () => lamp(moon) === 1 && lamp(sun) === 1 && (moon.me.ach || []).includes('mtee1') && (sun.me.ach || []).includes('mtor1') && sun.me.mt === ''); assert.equal(moon.mt.past.ok, 1); assert.equal(sun.mt.done, 1);
  // the helper is free again: the other friend may begin, and blocking ends it
  star.mt = {}; await sleep(450); star.send({ t: 'mentor', op: 'see' }); await until('free again', () => star.mt.from?.n === 'sunguide'); star.send({ t: 'mentor', op: 'start' }); await until('second pair', () => star.mt.role === 't' && sun.mt.o?.n === 'moonstar');
  await sleep(450); star.send({ t: 'mentor', op: 'end' }); await until('ended', () => star.mt.role === '' && sun.mt.role === ''); assert.equal(sun.mt.done, 1); assert.equal(star.mt.from, null, 'once per account');
  console.log('ok   mentor live: the code makes a pair, words, warp, side by side, lamp + titles, ending');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => { for (const w of sockets) w.close(); if (srv) { srv.kill(); await once(srv, 'exit').catch(() => { }); } fs.rmSync(dir, { recursive: true, force: true }); });
