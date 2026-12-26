'use strict';
// 🚪 one shared address: many people may sign up and play, the way in is refused BEFORE the character is made, and it is counted (scratch town, never /data)
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), WS = require('ws'), N = require('./netlimit');
const m = new Map(); for (let i = 0; i < N.MAX.signup; i++) { assert(!N.full(m, '1.1.1.1', 'a')); N.count(m, '1.1.1.1', 'a'); }
assert(N.full(m, '1.1.1.1', 'a')); assert(!N.full(m, '1.1.1.1', 'b'), 'a new day starts at 0'); assert(!N.full(m, '2.2.2.2', 'a')); assert(!N.full(m, '127.0.0.1', 'a'));
const T = {}; for (let i = 10; i < 30; i++) N.turned(T, '2026-12-' + i, 'conn'); N.turned(T, '2026-12-29', 'conn'); assert.strictEqual(Object.keys(T).length, N.KEEP); assert.strictEqual(T['2026-12-29'].conn, 2);
assert.strictEqual(N.guestNo(50, 0), 'town'); assert.strictEqual(N.guestNo(9, 5), 'net'); assert.strictEqual(N.guestNo(9, 4), '');

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-net-')), PORT = 4794, IP = '49.0.0.9'; fs.writeFileSync(path.join(DIR, 'players.json'), '[]');
const srv = spawn(process.execPath, [path.join(__dirname, 'index.js')], { env: { PATH: process.env.PATH, PORT, DATA_DIR: DIR, STORAGE: 'file', WATCHDOG: '0' } }); let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
const go = (first, made, keep) => new Promise(ok => { const w = new WS(`ws://localhost:${PORT}/ws`, { headers: { 'fly-client-ip': IP } }), seen = [], end = r => { if (!keep) w.close(); ok({ r, seen, w }); };
  w.on('error', () => { }); w.on('close', c => ok({ r: 'closed ' + c, seen, w })); w.on('open', () => w.send(JSON.stringify(first)));
  w.on('message', d => { d = JSON.parse(d); seen.push(d.t); if (d.t === 'newchar') w.send(JSON.stringify({ ...first, ...made, create: 1, gender: 'm', shirt: 'white' })); if (d.t === 'init') end('in'); if (d.t === 'loginfail') end(d.msg); }); });
(async () => {
  for (let i = 0; i < 300 && !/running on/.test(log); i++) await new Promise(r => setTimeout(r, 100));
  const open = [], reg = i => go({ t: 'login', name: 'net' + i, pin: '2580', mode: 'register', dev: 'dev' + i }, { cname: 'net' + i }, 1);
  for (let i = 0; i < N.MAX.signup; i++) { const r = await reg(i); assert.strictEqual(r.r, 'in', i + ': ' + r.r); open.push(r.w); }   // all of them stay in: 30 people playing from one address
  for (const [f, c] of [[{ t: 'login', name: 'late', pin: '2580', mode: 'register', dev: 'devl' }, {}], [{ t: 'login', quick: 1, dev: 'devq' }, { cname: 'quickie' }]]) { const r = await go(f, c); assert(/สมัคร/.test(r.r), r.r); assert(!r.seen.includes('newchar'), 'told before the character maker'); }
  assert.strictEqual((await go({ t: 'login', name: 'net1', pin: '2580', mode: 'login', dev: 'dev1' })).r, 'in', 'those who have an account still get in');
  const more = []; for (let i = 0; i < 14; i++) more.push(new Promise(ok => { const w = new WS(`ws://localhost:${PORT}/ws`, { headers: { 'fly-client-ip': IP } }); w.on('error', () => { }); w.on('close', c => ok(c)); setTimeout(() => ok('open'), 1500); }));
  assert((await Promise.all(more)).includes(1008), 'a flood is still stopped');
  srv.on('exit', () => { const t = JSON.parse(fs.readFileSync(path.join(DIR, 'players.json'))).find(r => r.login === '__meta').turned, d = Object.values(t)[0]; assert.strictEqual(d.signup, 2); assert(d.conn >= 1); console.log('ok   one address, many people'); process.exit(0); }); srv.kill('SIGTERM');
})().catch(e => { console.error(e, log.slice(-600)); srv.kill('SIGKILL'); process.exit(1); });
