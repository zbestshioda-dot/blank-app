'use strict';
// node tools/loadtest.js [--steps 50,100,200] [--sec 60] [--cpu 0]
// 🤖 How many players can one server hold? Boots the game on a scratch data dir (never /data), pinned to ONE CPU core
// (like the fly machine), with a 1 GB heap cap. Then fake players join in steps: each walks around like a phone
// (a move 15x per second), chats every ~20 s, answers the "are you a person" button, and takes a job mission at its NPC.
// Per step it prints: server CPU, memory, how late the 10x/second position updates arrive (= what players feel as lag),
// and how long a chat takes to come back.  Lag rule of thumb: ps p95 under 150 ms = smooth, over 250 ms = players feel it.
const { spawn, execSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const WS = require('ws'), D = require('../server/data'), MIS = require('../server/missions');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const FILL = +arg('fill', 0), PADKB = +arg('padkb', 50), HEAP = arg('heap', '900');   // --fill 1400: that many offline players of ~padkb KB each (the real town's size)
const STEPS = String(arg('steps', '50,100,200')).split(',').map(Number), SEC = +arg('sec', 60), PORT = +arg('port', 3998), CPU = arg('cpu', '0');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-load-')), ROOT = path.join(__dirname, '..'), PIN = '1234', URL = `ws://localhost:${PORT}/ws`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CARS = Object.keys(MIS.M).filter(c => D.CAREERS[c] && D.STATIONS.some(s => s.id === 'staff_' + c));

// Start empty even when a restore seed exists. Never inherit production database or service credentials.
fs.writeFileSync(path.join(DIR, 'players.json'), '[]');
let srv = null, log = '';
async function boot() {
  const node = [process.execPath, '--max-old-space-size=' + HEAP, 'server/index.js'];
  let cmd = node; try { execSync('command -v taskset'); cmd = ['taskset', '-c', CPU, ...node]; } catch { console.log('(no taskset: server not pinned to one core)'); }
  srv = spawn(cmd[0], cmd.slice(1), { cwd: ROOT, env: { PATH: process.env.PATH, PORT, DATA_DIR: DIR, STORAGE: 'file', WATCHDOG: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let failure;
  srv.once('error', e => { failure = e; });
  log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
  for (let i = 0; i < 80 && !failure && srv.exitCode === null && !srv.signalCode && !/running on/.test(log); i++) await sleep(250);
  if (failure) throw failure;
  if (!/running on/.test(log)) throw new Error('server did not boot:\n' + log);
}
async function stop() { if (!srv?.pid || srv.exitCode !== null || srv.signalCode) return; srv.kill('SIGINT'); await new Promise(r => srv.on('exit', r)); srv = null; }

function connect(i, create) {   // resolves with the open socket once logged in
  return new Promise((res, rej) => {
    const w = new WS(URL, { headers: { Origin: `http://localhost:${PORT}` } }), login = `bot${i}`;
    const go = c => w.send(JSON.stringify({ t: 'login', name: login, pin: PIN, create: c, cname: 'บอท' + i, gender: i % 2 ? 'f' : 'm', shirt: 'white', dev: 'loadbot' + i }));
    const to = setTimeout(() => rej(new Error('login timeout ' + login)), 30000);
    w.on('open', () => go(0)); w.on('error', rej);
    w.on('message', function first(d) {
      const m = JSON.parse(d);
      if (m.t === 'newchar' && create) go(1);
      if (m.t === 'init') { clearTimeout(to); w.off('message', first); res({ w, id: m.id }); }
      if (m.t === 'loginfail' || m.t === 'fail') { clearTimeout(to); rej(new Error(m.msg)); }
    });
  });
}

// 1) make the accounts, 2) while the server is down give each a career and put it next to that career's NPC
async function prepare(n) {
  await boot();
  for (let i = 0; i < n; i += 20) await Promise.all([...Array(Math.min(20, n - i))].map((_, k) => connect(i + k, true).then(b => b.w.close())));
  await sleep(500); await stop();
  const f = path.join(DIR, 'players.json'), all = JSON.parse(fs.readFileSync(f));
  for (const a of all) {
    const i = +String(a.login).slice(3); if (!/^bot\d+$/.test(a.login)) continue;
    const car = CARS[i % CARS.length], st = D.STATIONS.find(s => s.id === 'staff_' + car);
    Object.assign(a, { career: car, created: 1, energy: 100, money: 5000, x: st.x, y: st.y, nb: null });
  }
  const pad = 'ข้อความจดหมายของชาวเมือง '.repeat(Math.ceil(PADKB * 1024 / 2 / 25));   // Thai text: 2 bytes a letter in memory, like real saves
  for (let i = 0; i < FILL; i++) all.push({ ...all[0], login: 'fill' + i, name: 'ชาวเมือง' + i, _pad: [...Array(20)].map((_, k) => pad.slice(k, k + pad.length / 20)) });
  fs.writeFileSync(f, JSON.stringify(all));
}

// ps may skip a stationary neighborhood. Track silence across all bots and independent WebSocket latency.
const S = { lastAny: 0, silence: 0, ping: [], ps: [], chat: [], err: 0, fixes: 0, sent: 0, bytes: 0 };
class Bot {
  constructor(i) { this.i = i; this.car = CARS[i % CARS.length]; this.st = D.STATIONS.find(s => s.id === 'staff_' + this.car); }
  async start() {
    const { w, id } = await connect(this.i, false); this.w = w; this.id = id;
    this.x = this.st.x; this.y = this.st.y; this.fx = 0; this.tx = this.x; this.ty = this.y; this.lastPs = 0;
    w.on('message', d => { S.bytes += d.length; this.on(JSON.parse(d)); });
    w.on('pong', data => S.ping.push(Date.now() - Number(data.toString())));
    w.on('close', () => { if (!this.done) S.err++; });
    const r = Math.random;
    this.timers = [
      setInterval(() => { if (w.readyState === WS.OPEN) w.ping(String(Date.now())); }, 1000),
      setInterval(() => this.walk(), 66),
      setInterval(() => this.chat(), 15000 + r() * 10000),
      setInterval(() => this.send({ t: 'mission', op: 'start', car: this.car, st: this.st.id }), 30000 + r() * 30000),
    ];
    setTimeout(() => this.send({ t: 'mission', op: 'start', car: this.car, st: this.st.id }), r() * 5000);
  }
  send(m) { if (this.w.readyState === 1) { this.w.send(JSON.stringify(m)); S.sent++; } }
  on(m) {
    if (m.t === 'ps') {
      const t = Date.now();
      if (this.lastPs) S.ps.push(t - this.lastPs);
      this.lastPs = t;
      if (S.lastAny) S.silence = Math.max(S.silence, t - S.lastAny);
      S.lastAny = t;
    }
    else if (m.t === 'fix') { this.x = m.x; this.y = m.y; this.fx = m.fx; this.tx = m.x; this.ty = m.y; S.fixes++; }
    else if (m.t === 'hc') setTimeout(() => this.send({ t: 'hc', tok: m.tok }), 800 + Math.random() * 1500);
    else if (m.t === 'chat' && m.id === this.id && this.chatT) { S.chat.push(Date.now() - this.chatT); this.chatT = 0; }
  }
  walk() {   // wander around the NPC like a person: pick a spot, walk there, pause sometimes
    const d = Math.hypot(this.tx - this.x, this.ty - this.y);
    if (d < .1) {
      if (Math.random() < .5) { const a = Math.random() * 6.28, r = Math.random() * 1.5, tx = this.st.x + Math.cos(a) * r, ty = this.st.y + Math.sin(a) * r;
        if ([...Array(11)].every((_, k) => !D.blocked(this.x + (tx - this.x) * k / 10, this.y + (ty - this.y) * k / 10, D.RADIUS))) { this.tx = tx; this.ty = ty; } }   // only open ground
      return;
    }
    const s = Math.min(d, 3.0 * .066 * .9);   // walking speed (3 tiles/s), a bit under the cap
    this.x += (this.tx - this.x) / d * s; this.y += (this.ty - this.y) / d * s;
    this.send({ t: 'p', x: +this.x.toFixed(2), y: +this.y.toFixed(2), f: this.tx < this.x ? 'l' : 'r', fx: this.fx });
  }
  chat() { this.chatT = Date.now(); this.send({ t: 'chat', text: ['สวัสดีครับ', 'ใครทำงานอยู่บ้าง', 'วันนี้อากาศดี', 'ไปตกปลากัน', 'ขอบคุณครับ'][Math.random() * 5 | 0] }); }
  stop() { this.done = true; this.timers?.forEach(clearInterval); this.w?.close(); }
}

function cpuOf(pid) {   // seconds of CPU used so far by the server process
  try { const f = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return (+f[11] + +f[12]) / 100; } catch { return 0; }
}
const rssOf = pid => { try { return +/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${pid}/status`, 'utf8'))[1] / 1024; } catch { return 0; } };
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };

(async () => {
  const bots = [], rows = [];
  try {
    const max = Math.max(...STEPS);
    console.log(`preparing ${max} bot accounts (careers: ${CARS.length}) …`);
    await prepare(max); await boot();
    const pid = srv.pid;
    for (const n of STEPS) {
      while (bots.length < n) { const b = new Bot(bots.length); bots.push(b); await b.start(); if (bots.length % 10 === 0) await sleep(200); }
      await sleep(5000);   // settle after the joins
      S.silence = 0; S.lastAny = Date.now(); S.ping = [];
      for (const bot of bots) bot.lastPs = 0;
      S.ps = []; S.chat = []; S.fixes = 0; S.sent = 0; S.bytes = 0; const e0 = S.err, logAt = log.length;
      const c0 = cpuOf(pid), t0 = Date.now(); let rss = 0;
      const mt = setInterval(() => { rss = Math.max(rss, rssOf(pid)); }, 1000);
      await sleep(SEC * 1000); clearInterval(mt);
      const allQuietMax = Math.max(S.silence, Date.now() - S.lastAny);
      const cpu = (cpuOf(pid) - c0) / ((Date.now() - t0) / 1000) * 100, newLog = log.slice(logAt);
      const connected = bots.filter(b => b.w.readyState === WS.OPEN).length;
      if (connected !== n || !S.ps.length) process.exitCode = 1;
      const r = { players: n, connected, samples: S.ps.length, cpu: cpu.toFixed(0) + '%', ramMB: rss.toFixed(0), 'ps p50': pct(S.ps, .5), 'ps p95': pct(S.ps, .95), 'ps max': pct(S.ps, 1), 'chat p95': pct(S.chat, .95),
        allQuietMax, pingP95: pct(S.ping, .95), pingMax: pct(S.ping, 1),
        dropped: S.err - e0, fixes: S.fixes, slowTicks: (newLog.match(/slow tick/g) || []).length, stalls: (newLog.match(/event loop stall/g) || []).length, msgsPerSec: Math.round(S.sent / SEC), outMbit: +(S.bytes * 8 / SEC / 1e6).toFixed(1) };
      rows.push(r); console.table([r]);
    }
    console.log('\nsummary (ps = how often each phone gets everyone\'s positions; normal is 100 ms):'); console.table(rows);
    const errs = log.split('\n').filter(l => /\[(msg|tick|uncaught|unhandled)/.test(l)); if (errs.length) console.log('server errors:\n  ' + errs.slice(0, 10).join('\n  '));
  } catch (e) { console.error('FAIL', e.message); process.exitCode = 1; }
  bots.forEach(b => b.stop()); await stop(); fs.rmSync(DIR, { recursive: true, force: true });
})();
