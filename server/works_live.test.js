'use strict';
// 🏪 building with goods on an isolated server: bring goods, the limits, the finish; then a stall that goes on selling while its owner is away, over a restart, with no goods lost or doubled. No browser, ~20 s
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const D = require('./data'), W = require('./works'), b = W.LIST[0], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-works-')), port = 3979, file = path.join(dir, 'players.json'), box = D.STATIONS.find(s => s.id === 'proj_box'), site = D.STATIONS.find(s => s.id === b.st); let srv, sockets = [];
async function until(label, check, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } assert.fail('Timed out waiting for ' + label); }
async function boot() { srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0' } }); let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000); }
async function halt(sig = 'SIGTERM') { const s = srv; srv = null; if (s) { s.kill(sig); await once(s, 'exit').catch(() => { }); } for (const w of sockets) w.close(); sockets = []; }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws);
  const c = { ws, me: {}, works: null, st: null, toasts: [], send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0 });
  ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'works') c.works = m; if (m.t === 'stalls') c.st = m; if (m.t === 'toast') c.toasts.push(m.text || m.msg || ''); });
  await once(ws, 'open'); login(0); await until('login', () => c.me.phone); c.send({ t: 'works' }); await until('the works', () => c.works); return c;
}
const ask = async (c, m) => { c.toasts = []; await sleep(430); c.send(m); await sleep(200); }, give = (c, k, n, no) => ask(c, { t: 'works', op: 'give', k, n, no });
const read = () => { const L = JSON.parse(fs.readFileSync(file)), j = path.join(dir, 'players.journal'); return { L, j: fs.existsSync(j) ? fs.readFileSync(j, 'utf8') : '' }; };
const edit = fn => { const { L } = read(); fs.rmSync(path.join(dir, 'players.journal'), { force: true }); fn(L.find(x => x.login === '__meta'), n => L.find(x => x.login === n)); fs.writeFileSync(file, JSON.stringify(L)); };
(async () => {
  await boot(); for (const n of ['workone', 'worktwo']) await join(n); await sleep(300); await halt();
  edit((M, of) => { for (const n of ['workone', 'worktwo']) Object.assign(of(n), { x: box.x, y: box.y + .6, hown: 0, furniture: [], keep: [], bagx: 100, money: 90000, inv: { wood: 60, cloth: 10, fried_rice: 3, tomyum: 2 } }); });
  await boot(); let a = await join('workone'), z = await join('worktwo');
  await give(a, 'wood', 999); assert.equal(a.works.cur.got.wood, 40, '40 of a kind a day'); assert.equal(a.me.inv.wood, 20); await give(a, 'wood', 5); assert.equal(a.works.cur.got.wood, 40); assert.equal(a.me.inv.wood, 20);
  assert(JSON.stringify([a.me.keep, a.me.furniture]).includes(W.GIFT), 'the gift at 200 points'); await give(a, 'cloth', -3); await give(a, 'cloth', 'x'); await give(a, '__proto__', 1); assert(!a.works.cur.got.cloth, 'nonsense brings nothing');
  await give(a, 'meal', 4, ['tomyum']); assert.equal(a.works.cur.got.meal, 3); assert.equal(a.me.inv.tomyum, 2, 'a kept dish stays');
  const m0 = a.me.money; await give(a, 'lc', 500); assert.equal(a.me.money, m0); await give(a, 'lc', 5000); assert.equal(a.works.cur.got.lc, 5000); assert.equal(a.me.money, m0 - 5000);
  await until('the other one sees it', () => z.works.cur.got.lc === 5000);
  // not built: a town that dies with a stall open gives its goods back
  await halt();
  edit((M, of) => { assert.equal(M.works.got.wood, 40, 'kept over a restart'); assert.equal(of('workone').wks.n.wood, 40); for (const n of ['workone', 'worktwo']) Object.assign(of(n), { x: site.x, y: site.y + .4 });
    of('workone').stl = { l: 'workone', id: 5, name: 'workone', sign: 'x', theme: 'classic', x: 1, y: 1, items: [{ id: 3, item: 'wood', qty: 7, price: 10 }] }; M.works.got = { ...b.need, cloth: b.need.cloth - 1 }; });
  await boot(); a = await join('workone'); assert.equal(a.me.inv.wood, 27, 'back in the bag'); z = await join('worktwo');
  await give(z, 'cloth', 10); await until('it is built', () => z.works.done.length === 1 && a.works.done.length === 1); assert.equal(z.me.inv.cloth, 9, 'only what was missing is taken'); assert.equal(z.works.done[0].n, 2);
  // the stall stays
  await ask(a, { t: 'stall', op: 'open', sign: 'shop' }); assert(a.st.mine, 'opens at the pavilion'); await ask(a, { t: 'stall', op: 'add', item: 'wood', qty: 20, price: 12 }); assert.equal(a.me.inv.wood, 7);
  const owe = a.me.money; a.ws.close(); await sleep(400); await ask(z, { t: 'stall', op: 'list' }); let s = z.st.list[0]; assert(s?.until > Date.now() + 23 * 36e5, 'still open'); assert.equal(s.items[0].qty, 20);
  const wood = z.me.inv.wood; await ask(z, { t: 'stall', op: 'buy', owner: s.l, id: s.items[0].id, qty: 5, price: 12, item: 'wood' }); assert.equal(z.me.inv.wood, wood + 5); await sleep(1500);
  await halt('SIGKILL'); await boot(); z = await join('worktwo'); assert.equal(z.me.inv.wood, wood + 5, 'a sudden stop loses nothing'); await ask(z, { t: 'stall', op: 'list' }); s = z.st.list[0]; assert.equal(s?.items[0].qty, 15); await halt();
  await boot(); z = await join('worktwo'); await ask(z, { t: 'stall', op: 'list' }); assert.equal(z.st.list[0]?.items[0].qty, 15, 'nor an update'); a = await join('workone'); assert(a.me.money >= owe + 58, 'paid while away');
  await ask(a, { t: 'stall', op: 'list' }); assert.equal(a.st.mine.items[0].qty, 15); assert(!a.st.mine.until, 'theirs again'); await ask(a, { t: 'stall', op: 'close' }); assert.equal(a.me.inv.wood, 22); await ask(a, { t: 'stall', op: 'open', sign: 'shop' }); await ask(a, { t: 'stall', op: 'add', item: 'wood', qty: 22, price: 12 }); a.ws.close(); await sleep(300); await halt();
  edit((M, of) => { assert(of('workone').stl.until); of('workone').stl.until = Date.now() - 1; }); await boot(); a = await join('workone'); assert.equal(a.me.inv.wood, 22, 'the day is over: back in the bag'); await ask(a, { t: 'stall', op: 'list' }); assert(!a.st.mine);
  console.log('ok   goods for the pavilion, the finish, a stall that sells for a day without its owner, over updates and a sudden stop');
})().then(() => halt()).then(() => { fs.rmSync(dir, { recursive: true, force: true }); process.exit(0); }, async e => { console.error(e); await halt(); process.exit(1); });
