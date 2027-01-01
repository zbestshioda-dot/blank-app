'use strict';
// 🧰 LifeWork on an isolated server with two ordinary players: post, haggle, talk, locked money, pay, stars; a garden watered while its owner is away, over a restart; no LC made or lost. No browser, ~8 s
const A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lifework-')), port = 3989, file = path.join(dir, 'players.json'); let srv, sockets = [];
async function until(label, check, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } A.fail('Timed out waiting for ' + label); }
async function boot() {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0' } });
  let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000);
}
async function halt() { for (const w of sockets) w.close(); sockets = []; if (srv) { const s = srv; srv = null; s.kill(); await once(s, 'exit').catch(() => { }); } }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws);
  const c = { me: {}, say: [], op: async (op, m) => { ws.send(JSON.stringify({ t: 'lw', op, ...m })); await sleep(560); } }, login = create => ws.send(JSON.stringify({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0 }));
  ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'lw') c.v = m; if (m.t === 'lwd') c.d = m.d; if (m.t === 'lwn') c.n = m.n; if (m.t === 'toast') c.say.push(m.msg || m.text); });
  await once(ws, 'open'); login(0); await until('login', () => c.me.phone); await sleep(300); return c;
}
const rows = () => JSON.parse(fs.readFileSync(file)), edit = fn => { const all = rows(); fs.rmSync(path.join(dir, 'players.journal'), { force: true }); fn(n => all.find(x => x.login === n)); fs.writeFileSync(file, JSON.stringify(all)); };
(async () => {
  await boot(); let a = await join('bossone'), b = await join('workone'); await halt();
  edit(q => { q('bossone').money = 5000; q('workone').money = 100; for (const n of ['bossone', 'workone']) q(n).ledBal = q(n).money; });
  await boot(); a = await join('bossone'); b = await join('workone'); const M0 = a.me.money, W0 = b.me.money;
  // a job in words, haggled over
  await a.op('post', { s: 'hire', k: 'any', lc: 300, x: 'พาเที่ยวรอบเมือง' }); await b.op('list'); const p = b.v.p.find(x => x.o.n === 'bossone'); A(p); await a.op('ask', { id: p.id }); A(!a.d, 'not your own');
  await b.op('ask', { id: p.id }); const id = b.d.id; A.equal(b.d.w, 'w'); A.equal(a.d.w, 'b'); await b.op('say', { id, x: 'ขอ 450 ได้ไหม<b>' }); A.equal(a.d.m.at(-1)[1], 'ขอ 450 ได้ไหมb'); await b.op('bid', { id, lc: 450 });
  await a.op('ok', { id, lc: 300, q: 1 }); A.equal(a.d.st, 'talk', 'the price has changed'); await a.op('ok', { id, lc: 450, q: 1 }); A.equal(b.d.st, 'work'); await until('locked', () => a.me.money === M0 - 450); A.equal(b.me.money, W0);
  await b.op('pay', { id }); A.equal(b.d.st, 'work', 'only the payer pays'); await b.op('do', { id }); A.equal(a.d.st, 'sent'); await a.op('end', { id }); A.equal(a.d.st, 'sent', 'no running away after "done"'); await a.op('pay', { id }); await a.op('pay', { id });
  await until('paid', () => b.me.money === W0 + 450); A.equal(a.me.money, M0 - 450); await a.op('star', { id, n: 5 }); await a.op('star', { id, n: 1 }); A.equal(b.d.sr, 5); await b.op('list'); A(!b.v.p.some(x => x.id === p.id), 'the post is taken');
  // the worker offers to water; hired, then the payer goes to bed
  await b.op('post', { s: 'offer', k: 'water', q: 3, lc: 301 }); await a.op('list'); await a.op('ask', { id: a.v.p.find(x => x.o.n === 'workone').id }); const id2 = a.d.id; A.equal(a.d.w, 'b'); await a.op('ok', { id: id2, lc: 301, q: 3 }); await b.op('ok', { id: id2, lc: 301, q: 3 }); A.equal(a.d.st, 'work'); await halt();
  edit(q => { const t = Date.now(), B = q('bossone'), d = B.lw.d[0]; B.lw.d.push({ ...d, id: 'away1', p: 'x', k: 'any', q: 1, lc: 50, x: 'งานพิมพ์เอง', st: 'work', got: 0, t, at: t }); });
  edit(q => { const t = Date.now() + 36e5; q('bossone').ycrops = { k1: ['carrot', t, 0], k2: ['carrot', t, 0], k3: ['carrot', t, 1], k4: ['carrot', 5, 0] }; });
  await boot(); b = await join('workone'); await b.op('room', { id: id2 }); A.equal(b.d.st, 'work', 'kept'); await b.op('go', { id: id2 }); await b.op('do', { id: id2 }); await sleep(300); A.equal(b.d.got, 2, 'only thirsty cells'); await b.op('do', { id: id2 }); A.equal(b.d.got, 2);
  await sleep(400); await b.op('do', { id: 'away1' }); A.equal(b.d.st, 'sent'); A(!b.d.sv && b.d.end - Date.now() > 6 * 864e5, '"done" while the payer is away: no 24 h clock');
  await b.op('end', { id: id2 }); A.equal(b.d.st, 'end'); await until('the part done', () => b.me.money === W0 + 450 + 200); await halt();
  const q = n => rows().find(x => x.login === n); A.equal(q('bossone').money, M0 - 450 - 200, 'the rest came back'); A.deepEqual([q('workone').lw.n, q('bossone').lw.h, q('workone').lw.s], [1, 1, [5, 1]]); A.equal(q('bossone').ycrops.k1[2], 1);
  console.log('ok   LifeWork: haggled, paid once, a garden watered while its owner sleeps, no LC made or lost');
})().then(halt, async e => { await halt(); console.error(e); process.exitCode = 1; }).finally(() => fs.rmSync(dir, { recursive: true, force: true }));
