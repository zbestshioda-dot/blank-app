'use strict';
// 🕹️ ตู้เกมของต้นกล้า on an isolated server, two ordinary players: scenes by the day without spoilers, a clue, parts (rare ones stay), the guess and its prize, the machine: pay, play, board, PLAYER 0, Monday's prizes. No browser, ~14 s
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const D = require('./data'), W = require('./townweek'), C = require('./cab'), S = require('./weekstories')[1], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-cab-')), port = 3986, file = path.join(dir, 'players.json'), DAY = 864e5, HR = 36e5, at = D.STATIONS.find(s => s.id === S.st); let srv, sockets = [];
async function until(label, check, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } assert.fail('Timed out waiting for ' + label); }
async function boot() {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0' } });
  let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000);
}
async function halt() { for (const w of sockets) w.close(); sockets = []; if (srv) { const s = srv; srv = null; s.kill(); await once(s, 'exit').catch(() => { }); } }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws);
  const c = { me: {}, week: null, cab: null, go: null, end: null, scene: null, raw: '', toasts: [], send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0 });
  ws.on('message', raw => { const s = String(raw), m = JSON.parse(s); if (m.t !== 'mscut') c.raw += s; if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'week') c.week = m; if (m.t === 'cab') c.cab = m; if (m.t === 'cabgo') c.go = m; if (m.t === 'cabend') c.end = m; if (m.t === 'mscut') c.scene = m; if (m.t === 'toast') c.toasts.push(m.text || m.msg || ''); });
  await once(ws, 'open'); login(0); await until('login', () => c.me.phone); c.send({ t: 'xtra' }); await until('the story', () => c.week); return c;
}
const week = async (c, m) => { c.toasts = []; await sleep(120); c.send({ t: 'week', ...m }); await sleep(180); return c.week; };
const edit = fn => { const all = JSON.parse(fs.readFileSync(file)); fs.rmSync(path.join(dir, 'players.journal'), { force: true }); fn(all.find(x => x.login === '__meta'), n => all.find(x => x.login === n)); fs.writeFileSync(file, JSON.stringify(all)); };
const play = async (c, score, ms) => { c.go = c.end = null; await sleep(1300); c.send({ t: 'cab', op: 'start' }); await until('the game', () => c.go); await sleep(ms); c.send({ t: 'fair', op: 'end', id: c.go.id, score }); await until('the result', () => c.end); return c.end; };
(async () => {
  await boot(); for (const n of ['cabone', 'cabtwo']) await join(n); await sleep(300); await halt();
  const G = { part: 10, wood: 12, ball: 12 }, spot = { x: at.x, y: at.y + 1, hown: 0, furniture: [], keep: [], bagx: 100, money: 90000 };
  edit((M, of) => { M.week = { done: [{ id: 'late', at: Date.now() - 9 * DAY, star: 0, n: 2, top: ['x'] }], cur: { ...W.fresh(S, 0), from: Date.now() - 1.5 * DAY, goal: G, told: 1 } }; for (const n of ['cabone', 'cabtwo']) Object.assign(of(n), spot, { inv: { meatball: 12, wood: 12, pt_mine_g: 2, pt_fish_y: 1, pt_mine_r: 4 } }); });
  await boot(); let a = await join('cabone'), b = await join('cabtwo'); assert.equal(a.week.id, 'cab'); assert.equal(a.week.old[0].id, 'late', 'the cart of the first story stands on'); assert.equal(a.week.acts.length, 2, 'two scenes by Tuesday');
  await week(a, { op: 'act', i: 3 }); assert(!a.scene, 'not yet'); await week(a, { op: 'act', i: 0 }); await until('the first scene', () => a.scene?.lines.length > 4); assert.equal(a.week.seen, 1);
  for (const w of ['PLAYER 0 · 99,999', 'หลอกต้นกล้า', S.tell['']]) assert(!a.raw.includes(w), 'told too early: ' + w); assert(a.week.who && a.week.who.a === undefined);
  await week(a, { op: 'pick', r: 'fix' }); await week(a, { op: 'give', k: 'part', n: 9 }); assert.equal(a.week.got.part, 3); assert.equal(a.me.inv.pt_mine_r, 4, 'rare parts stay'); assert(!a.me.inv.pt_mine_g); await week(a, { op: 'give', k: 'fish' }); assert.equal(a.week.got.fish, undefined);
  await week(a, { op: 'who', v: 9 }); assert.equal(a.week.who.mine, null); await week(a, { op: 'who', v: 3 }); await week(b, { op: 'who', v: 0 }); assert.equal(a.week.who.mine, 3); await week(a, { op: 'prize' }); a.send({ t: 'cab', op: 'start' }); await sleep(300); assert(!a.go && !a.cab, 'no machine before it opens'); const g0 = a.me.gems || 0; await halt();
  // Saturday: the machine opens
  edit(M => { M.week.cur.from = Date.now() - (5 * DAY + 19 * HR) + 1500; M.week.cur.got = { ...G }; M.week.cur.vote = { x: 0 }; });
  await boot(); a = await join('cabone'); b = await join('cabtwo'); await until('the opening', () => a.week.ph === 'open' && b.week.ph === 'open'); assert.equal(a.week.acts.length, 5); assert.deepEqual([a.week.who.a, a.week.who.n], [3, [1, 0, 0, 1]]);
  await week(a, { op: 'prize' }); await until('its gems', () => a.me.gems >= g0 + S.quiz.gems); const g1 = a.me.gems; await week(a, { op: 'prize' }); assert.equal(a.me.gems, g1, 'once'); await week(b, { op: 'prize' }); assert(!b.week.who.got, 'a wrong guess gets nothing');
  const n0 = b.me.inv.meatball; await week(b, { op: 'bowl' }); assert.equal(b.me.inv.meatball, n0 + 1); await week(b, { op: 'bowl' }); assert.equal(b.me.inv.meatball, n0 + 1);
  a.send({ t: 'cab', op: 'view' }); await until('the board', () => a.cab); assert.equal(a.cab.g, 'tower'); const m0 = a.me.money; let r = await play(a, 999, 3000); assert(r.sc >= 4 && r.sc <= 6, 'no more than the clock allows: ' + r.sc); assert(r.best && r.first); assert(a.me.money <= m0 - C.PRICE + 1);
  a.send({ t: 'fair', op: 'end', id: a.go.id, score: 5 }); await sleep(200); assert.equal(a.cab.top.length, 1, 'a game counts once'); r = await play(b, 2, 2500); assert(!r.first && r.best); await until('both on the board', () => b.cab?.top.length === 2); assert.deepEqual(b.cab.top.map(x => x[0]), ['cabone', 'cabtwo']); await halt();
  // the next Monday: prizes, the other game, an empty board, the next story may come
  edit(M => { assert(M.week.cab.b.cabone, 'kept over a restart'); M.week.cab.w -= 7; M.week.cur.from -= 7 * DAY; M.week.cur.open -= 7 * DAY; });
  await boot(); a = await join('cabone'); await until('the story is over', () => a.week.old?.some(o => o.id === 'cab')); a.send({ t: 'cab', op: 'view' }); await until('the machine stays', () => a.cab); assert.equal(a.cab.g, 'bus'); assert.deepEqual(a.cab.top, []); assert.equal(a.cab.last.n, 'cabone');
  a.scene = null; await week(a, { op: 'act', s: 'cab', i: 4 }); await until('the end may be read again', () => a.scene?.lines.length > 9); await halt();
  edit((M, of) => assert(JSON.stringify(of('cabone').mail || []).includes(`"gems":${C.PRIZE[0]}`), 'a letter with the gems'));
  console.log('ok   scenes by the day, the guess, the machine: paid, played, on the board, prizes on Monday, it stays after the story');
})().then(() => halt()).then(() => { fs.rmSync(dir, { recursive: true, force: true }); process.exit(0); }, async e => { console.error(e); await halt(); process.exit(1); });
