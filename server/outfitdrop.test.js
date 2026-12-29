'use strict';
// 👗 node server/outfitdrop.test.js: the rounds of the Friday outfits: every outfit in exactly one, on sale to the second, still bought once and for all; then a real server over 18:00
const A = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process'), { once } = require('events'), WS = require('ws');
const DROP = require('./outfitdrop'), O = require('./data').OUTFITS, id = n => 'island' + String(n).padStart(3, '0');
A.deepEqual(DROP.ROUNDS.flatMap(r => r[1]).sort((a, b) => a - b), Array.from({ length: 120 }, (_, i) => i + 1), 'each outfit in exactly one round');
DROP.LIST.forEach((r, i) => {
  const d = new Date(r.at + 7 * 36e5), L = DROP.ofRound(O, i); A.deepEqual([d.getUTCDay(), d.getUTCHours(), d.getUTCMinutes(), L.length], [5, 18, 0, 12], r.nm);
  A(L[0].price >= 790000 && L.at(-1).price <= 145000, r.nm + ': dear and cheap ones together'); A.equal(DROP.last(r.at - 1), i - 1); A.equal(DROP.last(r.at), i);
});
let t = DROP.LIST[1].at - 1; DROP.clock.now = () => t; const buy = require('./act_shop')({ now: () => t, isAdmin: () => 0, godInf: () => 0, pay: (a, n) => a.money >= n && (a.money -= n, true), joy() { }, markMe() { }, sendRoster() { }, feed() { }, toast() { }, money: String })['fashion.outfit'], a = { money: 5e6, gems: 0, outfits: [], gender: 'm' };
const [first, second] = [id(112), id(102)]; buy(a, { id: second, v: 'm' }); A.deepEqual([a.outfits, a.money], [[], 5e6], 'a second too early'); buy(a, { id: first, v: 'm' }); A.deepEqual([a.outfits, a.money], [[first], 3e6], 'the round before stays on sale');
t++; buy(a, { id: second, v: 'm' }); A.deepEqual([a.outfits, a.money], [[first, second], 3e6 - O[second].price]);
// a real server, a moment before the first round
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drop-')), port = 3973, socks = []; let srv;
const until = async (what, f, ms = 30000) => { const s = Date.now(); while (!f()) { if (Date.now() - s > ms) throw Error('waited for: ' + what); await new Promise(r => setTimeout(r, 50)); } };
const join = async (name, create) => { const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }), c = { raw: '' }; socks.push(ws); const login = x => ws.send(JSON.stringify({ t: 'login', name, source: 'unknown', cname: 'คุณ' + name, pin: '123456', ...(x ? { create: 1, gender: 'm', shirt: 'white' } : {}) }));
  ws.on('message', b => { const s = String(b), m = JSON.parse(s); c.raw += s; if (m.t === 'newchar') login(1); if (m.t === 'init') c.init = m; }); await once(ws, 'open'); login(); await until('login ' + name, () => c.init); return c; };
(async () => {
  srv = spawn(process.execPath, [path.join(__dirname, 'index.js')], { env: { ...process.env, PORT: port, DATA_DIR: dir, ADMINS: '', WATCHDOG: '0', TEST_CLOCK_SHIFT: String(DROP.LIST[0].at - 20e3 - Date.now()) }, stdio: ['ignore', 'pipe', 'inherit'] });
  let up = 0; srv.stdout.on('data', c => { if (String(c).includes('running on')) up = 1; }); await until('startup', () => up);
  const early = await join('dropone'); A.equal(early.init.drop.length, 10); A.equal(early.init.outfitDefs[first].nosale, 1); A(!early.raw.includes('ร้านแฟชั่นขายชุดใหม่'));
  await until('the town is told', () => early.raw.includes('วันนี้ร้านแฟชั่นขายชุดใหม่ 12 ชุด')); const late = await join('droptwo'); A.equal(late.init.outfitDefs[first].nosale, 0); A.equal(late.init.outfitDefs[second].nosale, 1);
  console.log('ok   10 rounds of 12, every Friday 18:00; the shop opens to the second and the town is told once');
})().catch(e => { console.error('FAIL', e); process.exitCode = 1; }).finally(() => { socks.forEach(w => w.close()); srv?.kill(); setTimeout(() => { fs.rmSync(dir, { recursive: true, force: true }); process.exit(); }, 400); });
