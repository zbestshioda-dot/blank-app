'use strict';
// 📮🌼 the capsule and the garden guests on an isolated server, two ordinary players over three starts of the server (write → buried → open). No browser, ~8 s
const A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const D = require('./data'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'visit-')), port = 3979, file = path.join(dir, 'players.json'), HR = 36e5, at = D.STATIONS.find(s => s.id === 'capsule'); let srv, sockets = [];
const pre = path.join(dir, 'pre.js'); fs.writeFileSync(pre, `if (/index\\.js$/.test(process.argv[1] || '')) { const T = require(${JSON.stringify(path.join(__dirname, 'capsule.js'))}).T, n = Date.now(), k = process.env.CAPT; T.shut = k === 'write' ? n + 9e6 : n - 9e6; T.open = k === 'open' ? n - 1e6 : n + 9e7; }`);
async function until(label, check, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } A.fail('Timed out waiting for ' + label); }
async function boot(k) {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0', CAPT: k, NODE_OPTIONS: '--require ' + pre } });
  let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000);
}
async function halt() { for (const w of sockets) w.close(); sockets = []; if (srv) { const s = srv; srv = null; s.kill(); await once(s, 'exit').catch(() => { }); } }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws);
  const c = { me: {}, toasts: [], raw: '', send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0 });
  ws.on('message', raw => { c.raw += raw; const m = JSON.parse(raw); if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'cap') c.cap = m; if (m.t === 'gst') { if (m.new) c.new = 1; c.g = m; } if (m.t === 'toast') c.toasts.push(m.text || m.msg || ''); });
  await once(ws, 'open'); login(0); await until('login', () => c.me.phone); c.send({ t: 'xtra' }); await until('the capsule', () => c.cap); return c;
}
const cap = async (c, m) => { await sleep(750); c.send({ t: 'cap', ...m }); await sleep(150); return c.cap; };
const edit = fn => { const all = JSON.parse(fs.readFileSync(file)); fs.rmSync(path.join(dir, 'players.journal'), { force: true }); fn(n => all.find(x => x.login === n)); fs.writeFileSync(file, JSON.stringify(all)); };
(async () => {
  await boot('write'); let a = await join('capone'), b = await join('captwo'); await sleep(300); const pa = a.me.phone, pb = b.me.phone; await halt();
  edit(of => { Object.assign(of('capone'), { x: at.x, y: at.y + .4, contacts: [{ p: pb, n: 'captwo' }] }); });
  await boot('write'); a = await join('capone'); b = await join('captwo');
  await cap(b, { op: 'put', x: 'from far away' }); A.equal(b.cap.me, '', 'only at the chest');
  await cap(a, { op: 'put', x: 'ถึงตัวฉัน' }); A.equal(a.cap.me, 'ถึงตัวฉัน'); await cap(a, { op: 'put', p: pb, x: 'SECRETWORD ควย' }); A.equal(a.cap.fr.length, 1); A.match(a.cap.fr[0].x, /SECRETWORD \*+/);
  await until('b hears of it', () => b.cap.in === 1); A.equal(b.cap.all, 2); await cap(a, { op: 'put', p: '000', x: 'nobody' }); A.equal(a.cap.fr.length, 1);
  await halt(); await boot('shut'); a = await join('capone'); b = await join('captwo'); A.equal(a.cap.ph, 'shut'); A.equal(a.cap.mine, 1); await cap(a, { op: 'put', x: 'too late' }); await cap(b, { op: 'open' });
  A(!b.raw.includes('SECRETWORD') && !b.cap.op && !JSON.stringify(b.cap).includes('capone'), 'neither the words nor the name before the day');
  await halt(); edit(of => { Object.assign(of('captwo'), { x: at.x, y: at.y + .4 }); Object.assign(of('capone'), { lastOff: Date.now() - 50 * HR, x: D.SPAWN.x, y: D.SPAWN.y }); A.equal(of('capone').cap.me.x, 'ถึงตัวฉัน', 'kept over restarts'); });
  await boot('open'); b = await join('captwo'); A(!b.raw.includes('SECRETWORD')); await cap(b, { op: 'open' }); A.equal(b.cap.op, 1); A.equal(b.cap.got[0].n, 'capone'); A.match(b.cap.got[0].x, /SECRETWORD/); A.equal(b.cap.was, null);
  // 🌼 50 hours away: three guests wait in the garden, seen and spoken to only there
  a = await join('capone'); await until('guests', () => a.new && a.g.L.length === 3); A(a.g.L.every(x => x.n && x.x && !x.x.includes('{}') && x.lk)); const f = a.g.L[0].f, inv = JSON.stringify(a.me.inv);
  a.send({ t: 'gst', op: 'talk', f }); await sleep(200); A.equal(a.g.L.length, 3, 'not from the square'); await halt();
  edit(of => { A.equal(of('capone').gv.L.length, 3); of('capone').gv.c = { [f]: 4 }; Object.assign(of('capone'), (s => ({ x: s.x, y: s.y + .4 }))(D.STATIONS.find(s => s.type === 'estate'))); }); await boot('open'); a = await join('capone'); await until('still waiting', () => a.g?.L.length === 3); A(!a.new, 'the same three');
  a.send({ t: 'homeup', op: 'go' }); await sleep(600); a.send({ t: 'gst', op: 'talk', f }); await until('one has gone', () => a.g.L.length === 2, 3000); A.equal(a.g.c[f], 5); A.notEqual(JSON.stringify(a.me.inv), inv);
  A(a.toasts.some(t => /ฝาก.*ไว้ให้/.test(t)), 'a piece for good on the 5th visit'); await halt();
  console.log('ok   the capsule keeps its secrets until the day, over restarts; guests wait at home and leave something');
})().catch(e => { console.error('FAIL', e); process.exitCode = 1; }).finally(async () => { await halt(); fs.rmSync(dir, { recursive: true, force: true }); });
