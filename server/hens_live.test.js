'use strict';
// 🐔 hens and jars on an isolated server: buy, collect, feed, pickle, the next morning, a secret, what cannot be cheated, and that everything is there after a restart. No browser.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const D = require('./data'), H = require('./hens')(D.ITEMS, D.ANY), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-hen-')), port = 3984, file = path.join(dir, 'players.json'), DAY = 864e5, HR = 36e5; let srv, sockets = [];
async function until(label, check, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } assert.fail('Timed out waiting for ' + label); }
async function boot() {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0' } });
  let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000);
}
async function halt() { for (const w of sockets) w.close(); sockets = []; if (srv) { const s = srv; srv = null; s.kill(); await once(s, 'exit').catch(() => { }); } }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws);
  const c = { me: {}, hen: null, open: null, raw: '', toasts: [], send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0, hairSt: 0, hairC: 0, skin: 1 });
  ws.on('message', raw => { const s = String(raw), m = JSON.parse(s); c.raw += s; if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'hen') c.hen = m; if (m.t === 'henopen') c.open = m; if (m.t === 'toast') c.toasts.push(m.text || m.msg || ''); });
  await once(ws, 'open'); login(0); await until('login', () => c.me.phone); return c;
}
const hen = async (c, m) => { c.toasts = []; await sleep(150); c.send({ t: 'hen', ...m }); await sleep(200); return c.hen; };
const edit = fn => { const all = JSON.parse(fs.readFileSync(file)); fs.rmSync(path.join(dir, 'players.journal'), { force: true }); fn(all.find(x => x.login === '__meta'), n => all.find(x => x.login === n)); fs.writeFileSync(file, JSON.stringify(all)); };
const play = async (c, score, ms) => { c.go = c.end = null; await sleep(1300); c.send({ t: 'cab', op: 'start' }); await until('the game', () => c.go); await sleep(ms); c.send({ t: 'fair', op: 'end', id: c.go.id, score }); await until('the result', () => c.end); return c.end; };(async () => {
  await boot(); await join('henone'); await sleep(300); await halt();
  edit((M, of) => Object.assign(of('henone'), { money: 400000, hown: { style: 0, tier: 0, lv: 1, paid: 0 }, furniture: ['gfield', 'gfield#2'], fpos: { gfield: [9, 12.5, 16], 'gfield#2': [9, 19.5, 16] }, inv: { chili: 6, carrot: 3, rice: 2 } }));
  await boot(); let a = await join('henone'); await hen(a, {}); assert.equal(a.hen.lv, 0);
  const m0 = a.me.money, g0 = a.me.gems || 0; await hen(a, { op: 'buy', c: 'b' }); assert.equal(a.hen.lv, 0, 'no hen without a coop'); await hen(a, { op: 'start' });
  assert.deepEqual([a.hen.lv, a.hen.L.length, a.hen.j.length, m0 - a.me.money], [1, 1, 1, H.COOPS[1].price]); assert.deepEqual(a.me.fpos.hcoop1[0], 9, 'the coop stands on the lawn'); assert.equal(a.me.fpos.hjar[0], 9);
  await hen(a, { op: 'start' }); assert.equal(m0 - a.me.money, H.COOPS[1].price, 'once');
  await hen(a, { op: 'feed' }); assert(!a.hen.fed, 'eggs first'); await hen(a, { op: 'egg', i: 5 }); await hen(a, { op: 'egg', i: 0 }); await until('two eggs', () => a.me.inv.r_egg === 2); await hen(a, { op: 'egg', i: 0 }); assert.equal(a.me.inv.r_egg, 2, 'a nest is emptied once');
  await hen(a, { op: 'feed', no: ['chili', 'rice', 'carrot'] }); assert(!a.hen.fed, 'kept things stay'); await hen(a, { op: 'feed', no: ['chili', 'rice'] }); assert(a.hen.fed); assert.equal(a.me.inv.carrot, 2);
  await hen(a, { op: 'buy', c: 's' }); await hen(a, { op: 'buy', c: 'b' }); assert.equal(a.hen.L.length, 2, 'the small coop holds two'); await hen(a, { op: 'up' }); assert.equal(a.hen.lv, 2); assert(a.me.fpos.hcoop2 && !a.me.fpos.hcoop1 && !a.me.furniture.includes('hcoop1'), 'the coop was changed on its place');
  await hen(a, { op: 'put', i: 0, in: ['chili', 'chili'] }); await hen(a, { op: 'put', i: 0, in: ['chili', 'chili', 'wood'] }); await hen(a, { op: 'put', i: 0, in: ['durian', 'durian', 'rice'] }); await hen(a, { op: 'put', i: 4, in: ['chili', 'chili', 'rice'] }); assert.equal(a.hen.j[0], 0, 'three things of the bag'); assert.equal(a.me.inv.chili, 6);
  await hen(a, { op: 'put', i: 0, in: ['chili', 'chili', 'carrot'] }); assert(a.hen.j[0]); assert.equal(a.me.inv.chili, 4); await hen(a, { op: 'open', i: 0 }); assert(!a.open, 'not before the morning');
  assert(!a.raw.includes('hot') || !/"dk_fire":\[/.test(a.raw), 'the mixtures are never sent'); await sleep(300); await halt();
  edit((M, of) => { const h = of('henone').hen; assert(h, 'saved'); h.fed--; h.j[0][1]--; });
  await boot(); a = await join('henone'); await hen(a, {}); assert(!a.hen.fed && a.hen.eggs.length === 2 && a.hen.lv === 2, 'the next morning'); assert.equal(a.hen.j[0][1] ? 1 : 0, 1);
  await hen(a, { op: 'open', i: 0 }); await until('the secret', () => a.open); assert.deepEqual([a.open.id, !!a.open.sec], ['dk_fire', true]); await until('its gems', () => a.me.gems === g0 + H.GEM); await hen(a, { op: 'open', i: 0 }); assert.equal(a.me.inv.dk_fire, a.open.n, 'once');
  await halt(); edit((M, of) => Object.assign(of('henone'), { furniture: [], fpos: {} })); await boot(); a = await join('henone'); await hen(a, {}); await until('the coop in the new garden', () => a.me.fpos?.hcoop2?.[0] === 9 && a.me.fpos.hjar?.[0] === 9 && a.me.furniture.includes('hjar'));
  await halt(); fs.rmSync(dir, { recursive: true, force: true }); console.log('ok   hens and jars on a real server');
})().catch(async e => { console.error(e); await halt(); process.exit(1); });
