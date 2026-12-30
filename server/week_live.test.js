'use strict';
// 🎬 the story of the week on an isolated server, two ordinary players: a part from start to end, the vote, the party, the night cart, after it closes. No browser, ~10 s
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const D = require('./data'), S = require('./weekstories')[0], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-week-')), port = 3987, file = path.join(dir, 'players.json'), HR = 36e5, DAY = 864e5, at = D.STATIONS.find(s => s.id === S.st); let srv, sockets = [];
const pre = path.join(dir, 'pre.js'); fs.writeFileSync(pre, `if (/index\\.js$/.test(process.argv[1] || '')) require(${JSON.stringify(path.join(__dirname, 'townweek.js'))}).inHours = () => true;`);   // the cart sells at any hour here
async function until(label, check, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } assert.fail('Timed out waiting for ' + label); }
async function boot() {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0', NODE_OPTIONS: '--require ' + pre } });
  let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000);
}
async function halt() { for (const w of sockets) w.close(); sockets = []; if (srv) { const s = srv; srv = null; s.kill(); await once(s, 'exit').catch(() => { }); } }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws);
  const c = { me: {}, week: null, toasts: [], fw: 0, send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0 });
  ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'week') c.week = m; if (m.t === 'toast') c.toasts.push(m.text || m.msg || ''); if (m.t === 'fw') c.fw++; });
  await once(ws, 'open'); login(0); await until('login', () => c.me.phone); c.send({ t: 'xtra' }); await until('the story', () => c.week); return c;
}
const week = async (c, m) => { c.toasts = []; await sleep(120); c.send({ t: 'week', ...m }); await sleep(180); return c.week; };
// the town's file while the server is stopped
const edit = fn => { const all = JSON.parse(fs.readFileSync(file)); fs.rmSync(path.join(dir, 'players.journal'), { force: true }); fn(all.find(x => x.login === '__meta'), n => all.find(x => x.login === n)); fs.writeFileSync(file, JSON.stringify(all)); };
(async () => {
  await boot(); for (const n of ['weekone', 'weektwo']) await join(n); await sleep(300); await halt();
  edit((M, of) => { M.week = { done: [], cur: { ...require('./townweek').fresh(S, 0), from: Date.now() - 3 * DAY, goal: { fish: 40, dish: 15, wood: 25 }, got: { fish: 0, dish: 0, wood: 0 }, told: 1 } };
    for (const n of ['weekone', 'weektwo']) Object.assign(of(n), { x: at.x, y: at.y + .4, hown: 0, furniture: [], keep: [], bagx: 100, money: 90000, inv: { mackerel: 30, wood: 30, fish_congee: 3, fish_ball: 2, water: 1 } }); });
  await boot(); let a = await join('weekone'), b = await join('weektwo'), g0 = a.me.gems || 0; assert.equal(a.week.ph, 'run'); assert.deepEqual(a.week.goal, { fish: 40, dish: 15, wood: 25 });
  await week(a, { op: 'give', k: 'fish' }); assert.equal(a.week.got.fish, 0, 'a part first');
  await week(a, { op: 'pick', r: 'cook' }); assert.equal(a.week.me.r, 'cook'); await week(a, { op: 'pick', r: 'nobody' }); await week(a, { op: 'pick', r: 'find' }); assert.equal(a.week.me.r, 'find', 'may change before the first step');
  await week(a, { op: 'give', k: 'fish', n: 999 }); assert.equal(a.week.got.fish, 20, '20 of a kind a day'); assert.equal(a.me.inv.mackerel, 10); await week(a, { op: 'give', k: 'fish' }); assert.equal(a.week.got.fish, 20);
  await week(a, { op: 'vote', v: 1 }); await week(a, { op: 'vote', v: 0 }); assert.deepEqual(a.week.vote.n, [0, 1], 'one vote each'); await week(a, { op: 'buy', id: 'fish_congee' }); assert.equal(a.me.inv.fish_congee, 3, 'nothing is sold before it opens'); await week(a, { op: 'bowl' }); assert(!a.week.me.bowl);
  await until('b sees it', () => b.week.got.fish === 20); await halt();
  // the second step on, the party is due
  edit((M, of) => { assert.equal(M.week.cur.got.fish, 20, 'kept over a restart'); assert.equal(of('weekone').wkS.r, 'find'); of('weekone').wkS.i = 1; of('weekone').wkS.n = 0; M.week.cur.from = Date.now() - (5 * DAY + 19 * HR) + 4000; M.week.cur.got = { fish: 40, dish: 15, wood: 20 }; });
  await boot(); a = await join('weekone'); b = await join('weektwo'); await until('the opening', () => a.week.ph === 'open' && b.week.party); assert.equal(a.week.star, 1, 'the vote decides'); await until('fireworks', () => a.fw); assert.deepEqual(a.week.top, ['weekone']);
  await week(b, { op: 'bowl' }); assert(b.week.me.bowl && b.me.inv.fish_ball === 3, 'everybody at the party gets a dish'); await week(b, { op: 'bowl' }); assert.equal(b.me.inv.fish_ball, 3, 'once');
  await week(b, { op: 'pick', r: 'care' }); assert(b.week.me.r === 'care' && b.week.me.bowl, 'a part may still be played'); await week(b, { op: 'bowl' }); assert.equal(b.me.inv.fish_ball, 3, 'no second dish by picking a part');
  await week(a, { op: 'give', k: 'wood', n: 3 }); assert.equal(a.week.me.i, 2, 'the fish of the first day still count'); a.send({ t: 'use', item: 'water' }); await sleep(250); assert(!a.week.me.fin, 'water is no dish');
  await sleep(4200); g0 = a.me.gems || 0; a.send({ t: 'use', item: 'fish_congee' }); await until('the part is done', () => a.week.me.fin); await until('its gems', () => a.me.gems >= g0 + S.gems); assert(JSON.stringify([a.me.keep, a.me.furniture]).includes(S.gift), 'the little cart for home');
  const m0 = b.me.money, L = [S.vote.o[1][0], ...S.shop.also]; for (let i = 0; i < 8; i++) await week(b, { op: 'buy', id: L[i % 2] }); assert.equal(b.week.buy, S.shop.max, 'six a night'); await week(b, { op: 'buy', id: 'py_gold' }); assert(!b.me.inv.py_gold); assert(b.me.money < m0 - 3 * D.ITEMS.fish_ball.base);
  await week(b, { op: 'pick', r: 'find' }); assert.equal(b.week.buy, S.shop.max, 'a new part does not empty the count'); await halt();
  edit(M => { M.week.cur.from = Date.now() - 14 * DAY - 1000; }); await boot(); a = await join('weekone'); await until('it is over', () => a.week.old?.some(o => o.id === S.id)); b = await join('weektwo'); assert.notEqual(b.week.id, S.id, 'the next story comes, or waits for Monday when it is Thursday to Sunday'); await week(a, { op: 'buy', id: 'fish_ball' }); assert(a.me.inv.fish_ball >= 3, 'the cart goes on selling');
  console.log('ok   a part from start to end, the vote, the party, the night cart, kept over restarts, the cart stays after the story');
})().then(() => halt()).then(() => { fs.rmSync(dir, { recursive: true, force: true }); process.exit(0); }, async e => { console.error(e); await halt(); process.exit(1); });
