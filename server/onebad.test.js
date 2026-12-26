'use strict';
// 🧯 one player with broken data: the others go on seeing each other move, a stop saves everybody, a write that fails is tried again (scratch town, never /data)
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), WS = require('ws');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-bad-')), F = path.join(DIR, 'players.json'), PORT = 4793, wait = ms => new Promise(r => setTimeout(r, ms)); let srv, log = '';
const boot = async () => { log = ''; srv = spawn(process.execPath, [path.join(__dirname, 'index.js')], { env: { PATH: process.env.PATH, PORT, DATA_DIR: DIR, STORAGE: 'file', WATCHDOG: '0' } }); srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d); for (let i = 0; i < 300 && !/running on/.test(log); i++) await wait(100); assert(/running on/.test(log), log); };
const stop = () => new Promise(r => { srv.on('exit', r); srv.kill('SIGTERM'); });
const join = (name, mode) => new Promise((ok, no) => { const ws = new WS(`ws://localhost:${PORT}/ws`), c = { ws, n: {} }; setTimeout(() => no(new Error(name + ' did not get in')), 10000).unref();
  ws.on('open', () => ws.send(JSON.stringify({ t: 'login', name, pin: '2580', mode, dev: 'd' + name }))); ws.on('message', d => { const m = JSON.parse(d); c.n[m.t] = (c.n[m.t] || 0) + 1; if (m.t === 'roster') c.roster = m.players;
    if (m.t === 'newchar') ws.send(JSON.stringify({ t: 'login', name, pin: '2580', mode, create: 1, cname: name, gender: 'm', shirt: 'white', dev: 'd' + name })); if (m.t === 'init') ok(c); if (m.t === 'loginfail') no(new Error(m.msg)); }); });
(async () => {
  fs.writeFileSync(F, '[]'); await boot(); await join('good1', 'register'); await join('badone', 'register'); await stop();
  const rows = JSON.parse(fs.readFileSync(F)); rows.find(r => r.login === 'badone').dogq = { kind: 'thief', x: 60, y: 60, t0: 1, until: 9e15, ch: 5 }; fs.writeFileSync(F, JSON.stringify(rows));   // a half-written chase: every tick that moves the thief throws
  await boot(); const g = await join('good1', 'login'); await join('badone', 'login').catch(() => { }); await wait(1500);
  assert(/badone/.test(log) && /tick player/.test(log), 'the log names who is broken: ' + log.slice(-300));
  const a = { ...g.n }; await wait(3000); assert((g.n.ps || 0) - (a.ps || 0) > 10, 'positions still go out: ' + ((g.n.ps || 0) - (a.ps || 0))); assert((g.n.me || 0) > (a.me || 0), 'my own numbers still come');
  await join('late1', 'register'); await wait(1500); assert(g.roster?.some(p => p.name === 'late1'), 'newcomers show up');
  fs.mkdirSync(F + '.tmp'); setTimeout(() => fs.rmdirSync(F + '.tmp'), 2500); await stop();   // the write fails while the server closes, then works again
  assert(/save failed/.test(log)); assert(JSON.parse(fs.readFileSync(F)).some(r => r.login === 'late1'), 'nobody is lost');
  if (/ReferenceError/.test(log)) throw new Error(log);
  console.log('ok   one broken player does not stop the town'); process.exit(0);
})().catch(e => { console.error(e); srv?.kill('SIGKILL'); process.exit(1); });
