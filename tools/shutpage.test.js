'use strict';
// 🙈 one admin's page can't be opened by players: boots the real server, a player asks for it and gets nothing; other pages still open
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), WS = require('ws'), assert = require('assert');
const PORT = 4900 + process.pid % 90, DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-shut-')), wait = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, ['server/index.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT, DATA_DIR }, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
const join = (name, cname) => new Promise((res, rej) => { const w = new WS(`ws://localhost:${PORT}/ws`, { headers: { Origin: `http://localhost:${PORT}` } }), got = [], go = create => w.send(JSON.stringify({ t: 'login', name, pin: '1234', create, cname, gender: 'm', shirt: 0 }));
  w.on('open', () => go(0)); w.on('error', rej); w.on('message', d => { const m = JSON.parse(d); got.push(m); if (m.t === 'newchar') go(1); if (m.t === 'fail') rej(new Error(m.msg)); if (m.t === 'me' && !w.id) { w.id = m.id; res({ w, got, id: m.id }); } }); });
(async () => {
  for (let i = 0; i < 80 && !/running on/.test(log); i++) await wait(250);
  const J = await join('james2324', 'Bossa'), A = await join('plaina', 'Plaina'), B = await join('plainb', 'Plainb');
  const ask = async (x, id) => { x.got.length = 0; x.w.send(JSON.stringify({ t: 'info', id })); await wait(700); return x.got.some(m => m.t === 'info' && m.id === id); };
  assert.strictEqual(await ask(A, J.id), false, 'a player gets nothing'); assert.strictEqual(await ask(A, B.id), true, 'other pages open'); assert.strictEqual(await ask(J, A.id), true); assert.strictEqual(await ask(J, J.id), true, 'their own');
  console.log('ok   shut page');
})().then(() => 0, e => (console.error(e.message, log.slice(-400)), 1)).then(c => { srv.kill('SIGKILL'); fs.rmSync(DATA_DIR, { recursive: true, force: true }); process.exit(c); });
