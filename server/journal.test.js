'use strict';
// 📓 the notebook between two saves: what is noted comes back, torn notes and foreign notebooks are ignored, and a town killed on the spot keeps a trade whole (scratch town, never /data)
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), WS = require('ws');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-jr-')), B = path.join(DIR, 'b.json'), F = path.join(DIR, 'b.journal'), J = () => require('./journal')(F, B), txt = r => JSON.stringify(r);
const wait = ms => new Promise(r => setTimeout(r, ms)), base = [{ login: 'A', name: 'A', n: 1 }, { login: 'b', name: 'B', n: 1 }, { login: 'c', name: 'C', n: 1 }], read = () => { const r = structuredClone(base), n = J().replay(r); return [n, r.map(x => x.login + x.n).join()]; };
async function unit() {
  fs.writeFileSync(B, txt(base)); assert.deepStrictEqual(read(), [0, 'A1,b1,c1']);
  const j = J(); assert.strictEqual(await j.note([{ login: 'a', n: 2 }, { login: 'b', n: 2 }], txt), 2);
  assert.strictEqual(await j.note([{ login: 'a', n: 2 }, { login: 'b', n: 2 }], txt), 0, 'nothing new = nothing written');
  await j.note([{ login: 'b', n: 3 }, { login: 'new', n: 1 }], txt); assert.deepStrictEqual(read(), [3, 'a2,b3,c1,new1']);
  fs.appendFileSync(F, '\nabc123 [{"login":"c","n":9'); assert.deepStrictEqual(read(), [3, 'a2,b3,c1,new1'], 'a torn note is skipped');
  const k = J(); k.replay(structuredClone(base)); await k.note([{ login: 'c', n: 4 }], txt); assert.deepStrictEqual(read(), [4, 'a2,b3,c4,new1'], 'after a restart the same notebook goes on');
  fs.writeFileSync(B, txt(base) + ' '); assert.deepStrictEqual(read(), [0, 'A1,b1,c1'], 'another players.json: never used');
  await k.fresh([]); assert.deepStrictEqual(read(), [0, 'A1,b1,c1']);
}
const EXTRA = 150, PORT = 4795, T = path.join(DIR, 'town'); fs.mkdirSync(T); const all = new Set();
const boot = async () => { let log = ''; const s = spawn(process.execPath, [path.join(__dirname, 'index.js')], { env: { PATH: process.env.PATH, PORT, DATA_DIR: T, STORAGE: 'file', WATCHDOG: '0' } }); all.add(s); s.stdout.on('data', d => log += d); s.stderr.on('data', d => log += d); for (let i = 0; i < 300 && !/running on/.test(log); i++) await wait(100); s.log = () => log; return s; };
const join = (n, mode) => new Promise((ok, no) => { const w = new WS(`ws://localhost:${PORT}/ws`), m = { t: 'login', name: n, pin: '2580', mode, dev: 'd' + n }; w.me = {}; w.on('error', no); w.on('open', () => w.send(txt(m)));
  w.on('message', d => { d = JSON.parse(d); if (d.t === 'newchar') w.send(txt({ ...m, create: 1, cname: n, gender: 'm', shirt: 'white' })); if (d.t === 'loginfail') no(Error(d.msg)); if (d.t === 'me') Object.assign(w.me, d.me || d); if (d.t === 'init') { w.id = d.id; ok(w); } }); });
const kill = s => new Promise(r => { s.on('exit', r); s.kill('SIGKILL'); });
async function town() {
  fs.writeFileSync(path.join(T, 'players.json'), '[]'); let s = await boot(); let a = await join('Anna', 'register'); await join('Bert', 'register'); for (let i = 0; i < 1400; i += 100) await wait(100);
  s.kill('SIGTERM'); await new Promise(r => s.on('exit', r));   // an ordinary stop: both are in players.json
  const f = path.join(T, 'players.json'), R = JSON.parse(fs.readFileSync(f)), x = R.find(r => r.login === 'Anna'), y = R.find(r => r.login === 'Bert'); assert(x && y);
  Object.assign(x, { money: 5000, lvl: 20 }); Object.assign(y, { money: 100, x: x.x, y: x.y }); for (let i = 0; i < EXTRA; i++) R.push({ ...x, login: 'x' + i, name: 'x' + i, devs: [], phone: undefined });   // players who are away: they must all still be there
  fs.writeFileSync(f, txt(R));
  s = await boot(); a = await join('Anna', 'login'); const b = await join('Bert', 'login'); await wait(2500); const t0 = fs.statSync(f).mtimeMs;
  const ask = new Promise(r => b.on('message', d => { d = JSON.parse(d); if (d.t === 'req') r(d); })); a.send(txt({ t: 'req', kind: 'trade', to: b.id })); const q = await Promise.race([ask, wait(4000)]); assert(q, 'the request to trade arrived');
  b.send(txt({ t: 'req_ans', id: q.id, ok: 1 })); await wait(150); a.send(txt({ t: 'trade_offer', money: 700, items: {} })); await wait(150); a.send(txt({ t: 'trade_confirm' })); b.send(txt({ t: 'trade_confirm' }));
  await wait(1700); assert.strictEqual(fs.statSync(f).mtimeMs, t0, 'the big save did not run in between'); await kill(s);   // 💥 no goodbye
  const old = JSON.parse(fs.readFileSync(f)); assert.strictEqual(old.find(r => r.login === 'Bert').money, 100, 'the file on disk still has the old numbers');
  s = await boot(); assert(/records from the notes/.test(s.log()), s.log().slice(-400)); s.kill('SIGTERM'); await new Promise(r => s.on('exit', r));
  const N = JSON.parse(fs.readFileSync(f)), m = l => N.find(r => r.login === l).money; const quest = l => N.find(r => r.login === l).ledger.filter(e => /เควสต์/.test(e[2])).reduce((n, e) => n + e[1], 0);   // (a day's quest may be "trade with somebody": its reward is no fault)
  assert(m('Bert') >= 800 && m('Anna') - quest('Anna') <= 4400 && m('Anna') - quest('Anna') >= 4300, `after: ${m('Anna')} / ${m('Bert')}`); assert.strictEqual(N.filter(r => r.name).length, 2 + EXTRA, 'nobody lost, nobody twice');
}
if (require.main === module) (async () => { await unit(); await town(); console.log('ok   notebook, and a trade survives a sudden death'); })().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { for (const s of all) s.kill('SIGKILL'); fs.rmSync(DIR, { recursive: true, force: true }); });
