'use strict';
// ⏩⏭️ a mission's work step without its mini-game, then the next mission from where you stand: an ordinary player on an isolated server (one-step missions). No browser, ~35 s (the real wait between two jobs is 18 s)
const A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const D = require('./data'), O = require('./misoffer'), F = require('./misfun');
{ const a = { career: 'chef', misOn: 100 }; A.equal(O.onward(a, 'chef', 50), true); A.equal(O.onward(a, 'chef', 150), false); A.equal(O.onward(a, 'police', 50), false); A.equal(O.onward(a, 'chef', 50, 'exam'), false); A.equal(O.onward({ career: 'chef' }, 'chef', 5), false); }
{ const m = { acc: [] }; F.skipGame(m, {}); A.equal(F.stars({ frac: .2, acc: m.acc }), 2); A.equal(F.starWhy({ frac: .2, acc: m.acc, skip: m.skip }), 'ข้ามมินิเกม'); }
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mskip-')), port = 3978, file = path.join(dir, 'players.json'), at = D.STATIONS.find(s => /^staff_/.test(s.id) && s.area === 'town' && s.career === process.env.CAR) || D.STATIONS.find(s => /^staff_/.test(s.id) && s.area === 'town' && require('./missions').M[s.career]), car = at.career;
const pre = path.join(dir, 'pre.js'); fs.writeFileSync(pre, `if (/index\\.js$/.test(process.argv[1] || '')) { const M = require(${JSON.stringify(path.join(__dirname, 'missions.js'))}).M; M.${car} = [0, 1, 2, 3].map(i => ['งาน' + i, '🔧', 'ทดสอบ', [['work', 'here', 60, '🔧', 'ขันน็อต']]]); require(${JSON.stringify(path.join(__dirname, 'misfun.js'))}).twistRoll = () => null; }`);
let srv, ws; async function until(label, check, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } A.fail('Timed out waiting for ' + label); }
async function boot() { srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0', NODE_OPTIONS: '--require ' + pre } }); let ok = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ok = true; }); await until('startup', () => ok, 20000); }
async function halt() { ws?.close(); if (srv) { const s = srv; srv = null; s.kill(); await once(s, 'exit').catch(() => { }); } }
async function join(name) {
  ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); const c = { me: {}, toasts: [], stars: [], send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0 });
  ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'mini') c.mini = m; if (m.t === 'mstar') c.stars.push(m); if (m.t === 'toast') c.toasts.push(m.text || m.msg || ''); }); await once(ws, 'open'); login(0); await until('login', () => c.me.phone); return c;
}
(async () => {
  await boot(); await join('skipper'); await sleep(300); await halt(); const all = JSON.parse(fs.readFileSync(file)); fs.rmSync(path.join(dir, 'players.journal'), { force: true });
  let y = at.y; while (D.blocked(at.x, y, D.RADIUS) && y < at.y + 3) y += .2; Object.assign(all[0], { career: car, x: at.x, y, energy: 100, money: 0 }); fs.writeFileSync(file, JSON.stringify(all));
  await boot(); const c = await join('skipper'); await until('three on the desk', () => c.me.misO?.length === 3); const go = (o = {}) => c.send({ t: 'mission', op: 'start', car, ...o });
  go(); await sleep(300); A.equal(c.me.mis, null, 'the first one only from the desk'); go({ st: at.id, idx: c.me.misO[0].i }); await until('a mission', () => c.me.mis);
  c.send({ t: 'mission', op: 'mini', skip: 2 }); await sleep(200); A(c.me.mis, 'nothing to skip before the game is open');
  c.send({ t: 'mission', op: 'mini0' }); await until('the game', () => c.mini); const m0 = c.me.money; c.send({ t: 'mission', op: 'mini', skip: 2 }); await until('done', () => c.stars.length === 1);
  const s = c.stars[0]; A.equal(s.n, 2); A.equal(s.why, 'ข้ามมินิเกม'); A(s.pay >= 100, 'paid ' + s.pay); await until('the money', () => c.me.money > m0); A(c.me.misOn > Date.now() + 1.5e5);
  c.send({ t: 'mission', op: 'mini', skip: 2 }); go({ idx: c.me.misO[1].i }); await sleep(300); A.equal(c.me.mis, null, 'the wait between two jobs stays'); A.equal(c.stars.length, 1);
  await until('the wait is over', () => Date.now() > c.me.misAt + 200, 20000); go({ mode: 'arc' }); await sleep(300); A.equal(c.me.mis, null, 'the story stays at the desk');
  const o = c.me.misO[1]; go({ idx: o.i }); await until('the next one, no desk', () => c.me.mis); A.equal(c.me.mis.title, o.t); await halt(); console.log('ok   mission step without its game, the next mission without the desk');
})().catch(async e => { console.error('FAIL', e.message); await halt(); process.exitCode = 1; }).finally(() => fs.rmSync(dir, { recursive: true, force: true }));
