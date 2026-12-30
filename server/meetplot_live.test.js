'use strict';
// 📅🃏 an appointment and แผนซ้อนแผน on an isolated server with an ordinary player: asked, kept the next day, paid once; a part a day, only at the place, over a restart. No browser, ~8 s
const A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const D = require('./data'), M = require('./meet'), P = require('./plot'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meetplot-')), port = 3917, file = path.join(dir, 'players.json'), st = id => D.STATIONS.find(s => s.id === id); let srv, sockets = [];
async function until(label, check, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } A.fail('Timed out waiting for ' + label); }
async function boot() {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0' } });
  let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000);
}
async function halt() { for (const w of sockets) w.close(); sockets = []; if (srv) { const s = srv; srv = null; s.kill(); await once(s, 'exit').catch(() => { }); } }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws);
  const c = { me: {}, cuts: [], send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0 });
  ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'meet') { c.meet = m; if (m.done) c.done = m.done; } if (m.t === 'plot') c.plot = m; if (m.t === 'mscut') c.cuts.push(m); });
  await once(ws, 'open'); login(0); await until('login', () => c.me.phone); c.send({ t: 'xtra' }); await until('both views', () => c.meet && c.plot); return c;
}
const say = async (c, m) => { c.send(m); await sleep(160); }, edit = fn => { const all = JSON.parse(fs.readFileSync(file)); fs.rmSync(path.join(dir, 'players.journal'), { force: true }); fn(all.find(x => x.login === 'meetone')); fs.writeFileSync(file, JSON.stringify(all)); };
const near = id => ({ x: st(id).x, y: st(id).y + .4 });
(async () => {
  await boot(); let a = await join('meetone'); A(a.meet.nx.f && !a.meet.cur); await say(a, { t: 'meet', op: 'yes', f: '__proto__' }); A(!a.meet.cur); await say(a, { t: 'meet', op: 'yes', f: 'james' }); A.equal(a.meet.cur.f, 'james'); await say(a, { t: 'meet', op: 'yes', f: 'dam' }); A.equal(a.meet.cur.f, 'james');
  await say(a, { t: 'meet', op: 'at' }); A.equal(a.cuts.length, 0, 'not before tomorrow'); await halt();
  edit(o => { A.equal(o.apm.f, 'james', 'saved'); o.apm.d -= 3; Object.assign(o, near('pier_l1'), { hunger: 40, inv: { bread: 2 } }); });
  await boot(); a = await join('meetone'); await say(a, { t: 'meet', op: 'at' }); A.equal(a.cuts.length, 0, 'only at the place'); await say(a, { t: 'use', id: 'bread', item: 'bread' }); A(!a.done); await halt(); edit(o => Object.assign(o, near(M.MEETS.james.at), { hunger: 40 }));
  await boot(); a = await join('meetone'); await say(a, { t: 'meet', op: 'at' }); A.equal(a.cuts[0].lines[0].s, 'james'); A.equal(a.meet.cur.st, 1); const had = a.me.money; await say(a, { t: 'use', id: 'bread', item: 'bread' }); await until('the thanks', () => a.done); A.equal(a.done.f, 'james'); A(a.me.money - had >= M.LC); A(!a.meet.cur && a.meet.nx.f !== 'james');
  await say(a, { t: 'use', id: 'bread', item: 'bread' }); A.equal(a.meet.k, 1, 'paid once');
  // แผนซ้อนแผน: the opening anywhere, the rest at the place, the next part tomorrow
  a.cuts.length = 0; await say(a, { t: 'plot', op: 'go' }); A.equal(a.cuts[0].plopts.length, 2); await say(a, { t: 'plot', op: 'next', id: 'constructor' }); A.equal(a.cuts.length, 1); await say(a, { t: 'plot', op: 'next', id: 'open' }); A.equal(a.cuts[1].walk, 1); A.equal(a.plot.st, 1); await say(a, { t: 'plot', op: 'go' }); await say(a, { t: 'plot', op: 'next' }); A.equal(a.cuts.length, 2, 'not from here'); await halt();
  edit(o => Object.assign(o, near(P.PARTS[0].at))); await boot(); a = await join('meetone'); await say(a, { t: 'plot', op: 'go' }); A.equal(a.cuts[0].adv, 1); const m0 = a.me.money, g0 = a.me.gems || 0; await say(a, { t: 'plot', op: 'next' }); await sleep(300); A.equal(a.cuts[1].fin.n, 1); A.equal(a.me.gems - g0, P.PAY.gems); A(a.me.money - m0 >= P.PAY.money);
  A.equal(a.plot.lock, 1); A.equal(a.plot.ts[1], ''); await say(a, { t: 'plot', op: 'go' }); await say(a, { t: 'plot', op: 'next' }); A.equal(a.cuts.length, 2, 'one part a day'); await say(a, { t: 'plot', op: 'replay', d: 0 }); A.equal(a.cuts[2].replay, 1); await say(a, { t: 'plot', op: 'replay', d: 1 }); A.equal(a.cuts.length, 3);
  console.log('ok   an appointment kept and paid once, one part of the plan a day, saved over restarts');
})().then(halt, async e => { await halt(); console.error(e); process.exitCode = 1; }).finally(() => fs.rmSync(dir, { recursive: true, force: true }));
