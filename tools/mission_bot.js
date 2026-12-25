'use strict';
// node tools/mission_bot.js [--only police,rider] [--n 1] [--sec 150] — walks whole missions to the end on a scratch town (never /data), one player per job: follows every step, answers people by their mood,
// helps whoever walks along, plays each mini-game by sending a fair score. Prints a line per mission: done / which step it stuck on, how long, what happened on the way.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), WS = require('ws');
const D = require('../server/data'), { M } = require('../server/missions'), MP = require('../server/misplay'), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const PORT = +arg('port', 3997), SEC = +arg('sec', 150), N = +arg('n', 1), ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-mis-')), sleep = ms => new Promise(r => setTimeout(r, ms)), ok = (x, y) => !D.blocked(x, y, D.RADIUS) && D.areaAt(x, y)?.id === 'town';
const ONLY = arg('only', ''), PICK = arg('idx', ''), CARS = Object.keys(M).filter(c => D.CAREERS[c] && (!ONLY || ONLY.split(',').includes(c))), BOTS = CARS.flatMap((car, i) => [...Array(N)].map((_, k) => ({ car, k, login: `mb${i}x${k}`, name: `บอท${i}ก${k}`.slice(0, 12) })));
fs.writeFileSync(path.join(DIR, 'players.json'), '[]'); let srv, log = '';
async function boot() { srv = spawn(process.execPath, ['server/index.js'], { cwd: ROOT, env: { PATH: process.env.PATH, PORT, DATA_DIR: DIR, STORAGE: 'file', WATCHDOG: '0', ADMINS: BOTS.map(b => b.login).join(',') }, stdio: ['ignore', 'pipe', 'pipe'] }); log = ''; for (const s of [srv.stdout, srv.stderr]) s.on('data', d => { log += d; }); for (let i = 0; i < 80 && !/running on/.test(log); i++) await sleep(250); if (!/running on/.test(log)) throw new Error(log); }
const stop = () => new Promise(r => { srv.on('exit', r); srv.kill('SIGINT'); });
const join = (b, make) => new Promise((res, rej) => { const w = new WS(`ws://localhost:${PORT}/ws`, { headers: { Origin: `http://localhost:${PORT}` } }), go = c => w.send(JSON.stringify({ t: 'login', name: b.login, pin: '1234', create: c, cname: b.name, gender: 'm', shirt: 'white', dev: b.login })), to = setTimeout(() => rej(new Error('login ' + b.login)), 20000); w.on('open', () => go(0)); w.on('error', rej); w.on('message', function f(d) { const m = JSON.parse(d); if (m.t === 'newchar' && make) go(1); if (/fail/.test(m.t)) rej(new Error(m.msg)); if (b.on) b.on(m); if (m.t === 'init') { clearTimeout(to); res(w); } }); });
function play(b) {
  return new Promise(end => {
    let me = null, x = b.x, y = b.y, fx = 0, L = null, key = '', live = null, wait = 0, t0 = Date.now(), got = false, story = [], last = ''; const send = m => b.w.readyState === 1 && b.w.send(JSON.stringify(m)), stopped = why => { clearInterval(iv); b.w.close(); end({ b, why, sec: (Date.now() - t0) / 1000, title: last, story, step: me?.mis?.cur }); };
    b.on = m => {
      if (m.t === 'me') { me = { ...me, ...m }; if (me.mis) { got = true; last = me.mis.title; } } if (m.t === 'fix') { x = m.x; y = m.y; fx = m.fx; L = null; key = ''; }
      if (m.t === 'hc') setTimeout(() => send({ t: 'hc', tok: m.tok }), 300); if (m.t === 'mt') live = m; if (m.t === 'mstar') { story.push('★' + m.n); setTimeout(() => stopped('done'), 50); } if (m.t === 'mtw') setTimeout(() => send({ t: 'mission', op: 'twist', i: m.ch.length - 1 }), 300);
      if (m.t === 'mfx' && m.kind === 'play') story.push(m.s + (m.p ? '+' + m.p : '')); if (m.t === 'toast' && (!me?.mis || /หมดเวลา|เดินหนี/.test(m.text || m.msg || ''))) { if (story.length < 14) story.push('!' + (m.text || m.msg).slice(0, 50)); } if (m.t === 'mini') setTimeout(() => send({ t: 'mission', op: 'mini', in: .9, pos: [50, 50, 50], ans: [0, 0, 0], taps: 60, hits: 12, ok: 5, skip: /^(tap|pick|photo)$/.test(m.g) ? 1 : undefined }), Math.min(5200, (m.ms || 3000) + 400));
      if (m.t === 'mq') setTimeout(() => { if (m.md?.act) { const by = MP.EMO[m.md.e].by; send({ t: 'mission', op: 'feel', i: by.indexOf(Math.max(...by)) }); } else { const s = M[b.car].flatMap(q => q[3]).find(s => s[0] === 'talk' && s[3] === m.q); send({ t: 'mission', op: 'answer', i: s ? m.ans.indexOf(s[4][s[5]]) : 0 }); } }, 350);
    };
    const iv = setInterval(() => {
      if (Date.now() - t0 > SEC * 1000) return stopped('TIME'); if (!me?.mis) { if (got && Date.now() - wait > 3000) return stopped('LOST'); if (!got && Date.now() - wait > 2000) { wait = Date.now(); send({ t: 'mission', op: 'start', car: b.car, idx: b.idx }); } return; } wait = Date.now();
      const m = me.mis, c = m.cur; if (!c) return; const lv = live?.k === c.k ? live : c, k2 = m.t0 + ':' + m.i; let g = c.k === 'escort' ? (lv.phase ?? c.phase) === 1 && !lv.ev ? c.to : { x: lv.fx, y: lv.fy } : c.k === 'chase' ? { x: lv.cx, y: lv.cy } : c.k === 'collect' ? (([a, q]) => ({ x: a, y: q }))(c.items.find(i => !i[2]) || [c.x, c.y]) : c;
      if (c.k === 'twist') return; if (lv.ev) { if (Math.random() < .4) send({ t: 'mission', op: 'care' }); if (Math.hypot(x - g.x, y - g.y) < 1.1) return; }
      if (c.k === 'work' && Math.hypot(x - c.x, y - c.y) < 1.2) { if (b.mg !== k2) { b.mg = k2; send({ t: 'mission', op: 'mini0' }); } return; } if (c.k === 'talk' && Math.hypot(x - c.x, y - c.y) < 1.5) return; if (c.k === 'deliver' && lv.cg?.w > .8 && c.cg?.k === 'frag') b.rest = Date.now() + 1500; if (Date.now() < (b.rest || 0)) return;
      const gk = k2 + Math.round(g.x) + ',' + Math.round(g.y); if (gk !== key || !L) { key = gk; L = MP.path(x, y, g.x, g.y, ok, 400); L.push([g.x, g.y]); L.shift(); } let left = 3 * .066 * .94; while (left > 0 && L.length) { const [a, q] = L[0], d = Math.hypot(a - x, q - y); if (d <= left) { left -= d; if (ok(a, q)) { x = a; y = q; } L.shift(); } else { x += (a - x) / d * left; y += (q - y) / d * left; left = 0; } }
      send({ t: 'p', x: +x.toFixed(2), y: +y.toFixed(2), f: 'r', fx });
    }, 66);
  });
}
(async () => {
  await boot(); for (let i = 0; i < BOTS.length; i += 8) await Promise.all(BOTS.slice(i, i + 8).map(b => join(b, 1).then(w => w.close()))); await sleep(400); await stop();
  const f = path.join(DIR, 'players.json'), all = JSON.parse(fs.readFileSync(f)); for (const a of all) { const b = BOTS.find(q => q.login === a.login); if (!b) continue; b.x = D.SPAWN.x; b.y = D.SPAWN.y; b.idx = PICK !== '' ? +PICK.split(',')[b.k] : Math.floor(Math.random() * M[b.car].length); Object.assign(a, { career: b.car, created: 1, energy: 100, money: 5000, x: b.x, y: b.y, nb: null, twAt: Date.now() }); } fs.writeFileSync(f, JSON.stringify(all)); await boot();
  const R = await Promise.all(BOTS.map(async b => { b.w = await join(b, 0); return play(b); })); let bad = 0;
  for (const r of R) { if (r.why !== 'done') bad++; console.log(`${r.why === 'done' ? 'ok  ' : r.why} ${r.b.car} #${r.b.idx} ${r.title || M[r.b.car][r.b.idx][0]} ${r.sec.toFixed(0)}s ${r.why === 'done' ? '' : JSON.stringify(r.step)?.slice(0, 260)} | ${r.story.join(' · ')}`); }
  const e = log.split('\n').filter(l => /error|TypeError|at /i.test(l)).slice(0, 8); console.log(`${R.length - bad} of ${R.length} finished; server errors: ${e.join('\n') || 'none'}`); srv.kill('SIGINT');
})().catch(e => { console.error(e); srv?.kill('SIGKILL'); process.exit(1); });
