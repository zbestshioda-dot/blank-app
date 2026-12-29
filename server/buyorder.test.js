'use strict';
// 📢 a buy order in a running town (scratch, never /data): everybody hears of it at once, it is never filled below the price on the card, the seller gets exactly 92% of the buyer's money, whatever bonuses they have
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), WS = require('ws');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-bo-')), F = path.join(DIR, 'players.json'), PORT = 4797, all = new Set(), txt = JSON.stringify, wait = ms => new Promise(r => setTimeout(r, ms));
const boot = async () => { let log = ''; const s = spawn(process.execPath, [path.join(__dirname, 'index.js')], { env: { PATH: process.env.PATH, PORT, DATA_DIR: DIR, STORAGE: 'file', WATCHDOG: '0' } }); all.add(s); s.stdout.on('data', d => log += d); s.stderr.on('data', d => log += d); for (let i = 0; i < 300 && !/running on/.test(log); i++) await wait(100); assert(/running on/.test(log), log.slice(-400)); return s; };
const stop = s => new Promise(r => { s.on('exit', r); s.kill('SIGTERM'); });
const join = (n, mode) => new Promise((ok, no) => { const w = new WS(`ws://localhost:${PORT}/ws`), m = { t: 'login', name: n, pin: '2580', mode, dev: 'd' + n }; w.me = {}; w.mk = {}; w.said = []; w.on('error', no); w.on('open', () => w.send(txt(m)));
  w.on('message', d => { d = JSON.parse(d); if (d.t === 'newchar') w.send(txt({ ...m, create: 1, cname: n, gender: 'm', shirt: 'white' })); if (d.t === 'loginfail') no(Error(d.msg)); if (d.t === 'me') Object.assign(w.me, d.me || d); if (d.t === 'toast') w.said.push(d.msg || d.text || txt(d)); if (d.t === 'wd') Object.assign(w.mk, d.mk, d.mkd); if (d.t === 'init') ok(w); }); });
const until = async (f, m) => { for (let i = 0; i < 60; i++) { if (f()) return; await wait(100); } assert.fail(m); };
(async () => {
  fs.writeFileSync(F, '[]'); let s = await boot(); await join('Anna', 'register'); await join('Bert', 'register'); await wait(1200); await stop(s);
  const R = JSON.parse(fs.readFileSync(F)), x = R.find(r => r.login === 'Anna'), y = R.find(r => r.login === 'Bert'); Object.assign(x, { money: 1000, inv: { wood: 5 }, bless: Date.now() + 9e6 }); Object.assign(y, { money: 1000, inv: {} }); fs.writeFileSync(F, txt(R));   // (a blessed seller earns more at work: not here)
  s = await boot(); const a = await join('Anna', 'login'), b = await join('Bert', 'login'); await until(() => a.me.inv && b.me.inv, 'both are in town'); await wait(1500);
  const act = (w, o) => w.send(txt({ t: 'act', st: 'market', ph: 1, item: 'wood', ...o })), n0 = b.me.money, w0 = b.me.inv.wood || 0;
  act(b, { a: 'bid', qty: 3, price: 40 }); await until(() => a.mk.wood?.bp === 40, 'the order is heard of within seconds'); assert.strictEqual(a.mk.wood.bt, 3); assert.strictEqual(b.me.money, n0 - 120, 'the money is held');
  act(a, { a: 'fill', qty: 3, min: 41 }); await wait(900); assert.strictEqual(a.me.inv.wood, 5, 'never below the price on the card');
  act(a, { a: 'fill', qty: 1, min: 40 }); await until(() => a.me.inv.wood === 4 && a.said.some(t => / 36 LC/.test(t)), 'sold one'); await wait(1500);   // (the very first sale ever also brings the newcomer's goal money)
  const m1 = a.me.money; act(a, { a: 'fill', qty: 2, min: 40 }); await until(() => a.me.inv.wood === 2, 'sold two more'); await until(() => a.me.money !== m1, 'paid'); await wait(600); assert.strictEqual(a.me.money - m1, 73, '92% of 80, no bonus on top');
  await until(() => (b.me.inv.wood || 0) === w0 + 3, 'the buyer has the wood');
  await until(() => !a.mk.wood.bp, 'the filled order is gone'); await stop(s); console.log('ok   a buy order: heard at once, the price holds, 92% for the seller');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { for (const s of all) s.kill('SIGKILL'); fs.rmSync(DIR, { recursive: true, force: true }); });
