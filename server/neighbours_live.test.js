'use strict';
// 🍱 the neighbours' square on an isolated server: a pinto goes round four people, a made up line is guessed, a neighbour's hens are fed, the pot at nine and the bag of the next day; nobody's login ever leaves. No browser.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const D = require('./data'), H = require('./hens')(D.ITEMS, D.ANY), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-ngb-')), port = 3981, file = path.join(dir, 'players.json'), HR = 36e5, NAMES = ['ngbone', 'ngbtwo', 'ngbthree', 'ngbfour']; let srv, sockets = [];
const today = Math.floor((Date.now() + 7 * HR) / 864e5) * 864e5 - 7 * HR, shift = h => today + 864e5 + h * HR - Date.now();   // tomorrow at h o'clock, Thai time
async function until(label, check, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } assert.fail('Timed out waiting for ' + label); }
async function boot(h) {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0', TEST_CLOCK_SHIFT: String(shift(h)) } });
  let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000);
}
async function halt() { for (const w of sockets) w.close(); sockets = []; if (srv) { const s = srv; srv = null; s.kill(); await once(s, 'exit').catch(() => { }); } }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws);
  const c = { me: {}, v: null, tale: null, raw: '', toasts: [], ws, send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: 'คุณ' + name.slice(3), pin: '1234', create, gender: 'm', shirt: 0, hairSt: 0, hair: 0 });
  ws.on('message', raw => { const s = String(raw), m = JSON.parse(s); if (m.t.startsWith('ngb')) c.raw += s; if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'ngb') c.v = m; if (m.t === 'ngbtale') c.tale = m; if (m.t === 'toast') c.toasts.push(m.msg); });
  await once(ws, 'open'); login(0); await until('login', () => c.me.phone); return c;
}
const op = async (c, m = {}) => { c.toasts = []; await sleep(270); c.send({ t: 'ngb', ...m }); await sleep(120); return c.v; };
const edit = fn => { const all = JSON.parse(fs.readFileSync(file)); fs.rmSync(path.join(dir, 'players.journal'), { force: true }); fn(all.find(x => x.login === '__meta'), n => all.find(x => x.login === n)); fs.writeFileSync(file, JSON.stringify(all)); };
const DISH = ['kaprao', 'somtam', 'omelet', 'noodle'];
(async () => {
  await boot(12); for (const n of NAMES) await join(n); await sleep(300); await halt();
  edit((M, of) => NAMES.forEach((n, i) => Object.assign(of(n), { x: 45.7, y: 37.5, money: 5000, inv: { [DISH[i]]: 2, carrot: 5, water: 1 }, nb: null, created: 1, ...(i === 3 ? { hown: { style: 0, tier: 0, lv: 1, paid: 0 }, hen: { lv: 1, L: [['w', 0, 0], ['b', 1, 0]], fed: 0, eggs: [[2, 0], [3, 1]], j: [0], got: {} } } : {}) })));
  await boot(12); let [a, b, c] = [await join(NAMES[0]), await join(NAMES[1]), await join(NAMES[2])];
  // 🍱
  await op(a); assert.equal(a.v.pin.can, 1); await op(a, { op: 'p.put', it: 'water', x: 'x' }); await op(a, { op: 'p.put', it: 'steak', x: 'x' }); assert.equal(a.v.pin.L.length, 0, 'only a dish one has');
  await op(a, { op: 'p.put', it: 'kaprao', x: 'ไข่ดาวไม่สุกนะ <b>' }); assert.deepEqual([a.v.pin.L[0].n, a.v.pin.can], [1, 0]); assert.equal(a.me.inv.kaprao, 1); await op(a, { op: 'p.put', it: 'kaprao' }); assert.equal(a.v.pin.L.length, 1, 'one a day');
  await until('it comes to somebody', () => b.raw.includes('"hold":1') || c.raw.includes('"hold":1'), 8000); await op(b); await op(c); let [x, y] = b.v.pin.hold ? [b, c] : [c, b]; const id = x.v.pin.hold.id, dish = q => DISH[[a, b, c].indexOf(q)];
  assert(!y.v.pin.hold); assert(!x.raw.includes('ไข่ดาว'), 'the words are not told before it is full'); await op(y, { op: 'p.put', id, it: dish(y) }); assert.equal(y.me.inv[dish(y)], 2, 'it is not with them');
  await op(x, { op: 'p.put', id, it: dish(x), x: 'สอง' }); assert.equal(x.v.pin.L[0].n, 2); await op(y); if (!y.v.pin.hold) { await sleep(5200); await op(y); } await op(y, { op: 'p.pass', id }); assert(!y.v.pin.hold && !y.v.pin.L.length); await op(y); assert(!y.v.pin.hold, 'passed on for good');
  await sleep(200); await halt(); edit(M => { const p = M.neigh.pin.L[0]; assert.equal(p.lay.length, 2, 'kept over a restart'); p.lay[1][4] -= 9 * HR; p.lay[0][4] -= 9 * HR; }); await boot(12); [a, b, c] = [await join(NAMES[0]), await join(NAMES[1]), await join(NAMES[2])]; [x, y] = x.me.inv.somtam ? [b, c] : [c, b];
  await until('a layer of the townsfolk', () => { a.send({ t: 'ngb' }); return a.v?.pin.L[0]?.n === 3; }, 12000); await sleep(300); await halt(); edit(M => { const p = M.neigh.pin.L[0]; p.lay[2][4] -= 9 * HR; }); await boot(12); [a, b, c] = [await join(NAMES[0]), await join(NAMES[1]), await join(NAMES[2])]; x = [b, c].find(q => q.me.inv[dish(q)] === 1);
  await until('full', () => { a.send({ t: 'ngb' }); return a.v?.pin.L[0]?.done; }, 12000); assert.equal(a.v.pin.L[0].lay, 0); await op(a, { op: 'p.open', id }); assert.equal(a.v.pin.L[0].lay.length, 4); assert.equal(a.me.inv[dish(x)], 1, 'the dish of the next one'); await op(a, { op: 'p.open', id }); assert.equal(a.me.inv[dish(x)], 1); assert(!a.v.pin.L[0].lay[0].x.includes('<'));
  await op(a, { op: 'p.love', id, i: 1 }); assert.equal(a.v.pin.L[0].lay[1].h, 1); await op(x); assert.equal(x.v.pin.hr, 1);
  // 🦊
  const L = ['เคยตกน้ำที่ท่าเรือ', 'มีแมวสามตัว', 'ไม่ชอบทุเรียน']; await op(b, { op: 't.write', x: ['a'], k: 0 }); assert(!b.v.tale.me); await op(b, { op: 't.write', x: L, k: 1 }); assert.deepEqual([b.v.tale.me.k, b.v.tale.can], [1, 0]);
  await op(a); const card = a.v.tale.L.find(q => q.n === b.me.name); assert(card, 'the others see it'); assert(!('k' in card), 'not which one'); assert(a.v.tale.L.length >= 3, 'the townsfolk fill up'); const i0 = Object.values(a.me.inv).reduce((s, n) => s + n, 0);
  await op(a, { op: 't.guess', id: card.id, k: 1 }); assert.deepEqual([a.tale.ok, a.tale.k], [1, 1]); assert.equal(Object.values(a.me.inv).reduce((s, n) => s + n, 0), i0 + 1, 'something sweet'); assert(!a.v.tale.L.some(q => q.id === card.id)); a.tale = null; await op(a, { op: 't.guess', id: card.id, k: 1 }); assert(!a.tale, 'once'); await op(b, { op: 't.guess', id: card.id, k: 1 }); assert(!b.tale, 'not my own');
  await op(c); const c2 = c.v.tale.L.find(q => q.n === b.me.name); await op(c, { op: 't.tell', id: c2.id }); assert(!c.v.tale.L.some(q => q.id === c2.id), 'reported: out of my sight'); await op(b); assert.equal(b.v.tale.me.n, 1);
  // 🐔
  await op(a); const o = a.v.hen.L.find(q => q.n === 'คุณfour'); assert(o, 'the one who is away'); assert.equal(o.L, 'wb'); const e0 = a.me.inv.r_egg || 0; await op(a, { op: 'h.care', id: o.id, k: 2, no: [] }); assert.deepEqual([a.me.inv.r_egg, a.me.inv.carrot, a.v.hen.left], [e0 + 1, 4, 2]); assert(!a.v.hen.L.length); await op(b, { op: 'h.care', id: o.id, k: 0 }); assert.equal(b.v.hen.left, 3, 'fed already');
  let d = await join(NAMES[3]); await op(d); assert.deepEqual([d.v.hen.bk.e, d.v.hen.bk.g, d.v.hen.bk.x[0]], [5, 1, [a.me.name, 2]]); await op(d, { op: 'h.basket' }); assert.deepEqual([d.me.inv.r_egg, d.me.inv.gold_egg, d.v.hen.bk], [5, 1, null]); await op(d, { op: 'h.basket' }); assert.equal(d.me.inv.r_egg, 5);
  // 🍲
  await op(a, { op: 's.drop', it: 'water' }); assert(!a.v.pot.has); await op(a, { op: 's.drop', it: 'carrot' }); assert(a.v.pot.has && a.v.pot.n >= 4, 'with what the townsfolk brought'); await op(a, { op: 's.drop', it: 'carrot' }); assert.equal(a.me.inv.carrot, 3); await op(b, { op: 's.drop', it: 'carrot' }); await op(a, { op: 's.eat' }); assert(!a.v.pot.ate && a.v.pot.ph === 'drop'); await op(a, { op: 's.say', k: 2 }); assert.deepEqual([a.v.pot.my, a.v.pot.c[2]], [2, 1]);
  for (const q of [a, b, c, d]) for (const n of NAMES) assert(!q.raw.includes(n), 'no login is ever sent'); await sleep(300); await halt();
  await boot(20.6); a = await join(NAMES[0]); await op(a, { op: 's.eat' }); assert(a.v.pot.ph === 'eat' && a.v.pot.ate, 'nine o\'clock'); assert(a.v.pot.sit.length >= 4, 'not alone'); await op(a, { op: 's.bag' }); await sleep(300); await halt();
  edit((M, of) => { M.neigh.pot.d--; }); await boot(12); a = await join(NAMES[0]); b = await join(NAMES[1]); await op(a, { op: 's.bag' }); assert(!a.me.inv.shabu, 'who ate gets no bag'); await op(b); assert.equal(b.v.pot.bag, 1); await op(b, { op: 's.bag' }); await op(b, { op: 's.bag' }); assert.equal(b.me.inv.shabu, 1);
  await halt(); fs.rmSync(dir, { recursive: true, force: true }); console.log('ok   the neighbours\' square on a real server');
})().catch(async e => { console.error(e); await halt(); process.exit(1); });
