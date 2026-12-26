'use strict';
// 🎫 season 3 on an isolated server, with ordinary players: closed until season 2 is finished, then every chapter to the end, one a day, each paid once. No browser, ~12 s
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process'), { once } = require('node:events'), { setTimeout: sleep } = require('node:timers/promises'), WS = require('ws');
const S3 = require('./season3'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-s3-')), port = 3989, dayF = path.join(dir, 'day'), file = path.join(dir, 'players.json'); let srv, sockets = [];
// for this test only: the day is what the file says, its clock runs 8 times as fast, the four places of the story reach across the town, no fish have to be caught
const pre = path.join(dir, 'pre.js'), mod = f => JSON.stringify(path.join(__dirname, f)); fs.writeFileSync(dayF, '1000');
fs.writeFileSync(pre, `if (/index\\.js$/.test(process.argv[1] || '')) { const S = require(${mod('season3.js')}), D = require(${mod('data.js')}); const r = Date.now, b = r(); Date.now = () => b + (r() - b) * 8; S.dayNum = () => +require('fs').readFileSync(${JSON.stringify(dayF)}, 'utf8');
  for (const c of S.CH) for (const s of c.steps) { if (s.k === 'stat') s.n = 0; if (s.at) D.STATIONS.find(x => x.id === s.at).r = 500; } }`);
const OURS = /ซีซัน [23]|จบภาค 3|เที่ยวใหม่|แปดใบ|บทต่อไป|เดินไปก่อนนะ|^✅ |ต้องผ่านบทนี้/;   // only the story's own words count: the town's events (a fishing contest…) speak up at any hour
async function until(label, check, ms = 6000) { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } assert.fail('Timed out waiting for ' + label); }
async function boot() {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0', NODE_OPTIONS: '--require ' + pre } });
  let ready = false; srv.stdout.on('data', c => { if (c.toString().includes('running on')) ready = true; }); await until('startup', () => ready, 20000);
}
async function halt() { for (const w of sockets) w.close(); sockets = []; if (srv) { const s = srv; srv = null; s.kill(); await once(s, 'exit').catch(() => { }); } }
async function join(name) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws);
  const c = { me: {}, play: null, folks: null, say: null, toasts: [], send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: name, pin: '1234', create, gender: 'm', shirt: 0 });
  ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'newchar') login(1); if (m.t === 'me') Object.assign(c.me, m); if (m.t === 'msplay') c.play = m; if (m.t === 'folks') c.folks = m; if (m.t === 'storysay') c.say = m; if (m.t === 'toast' && OURS.test(m.msg)) c.toasts.push(m.msg); });
  await once(ws, 'open'); login(0); await until('login', () => c.me.phone); return c;
}
// one press of the story button; gives back the scene, or the words of the toast that came instead
async function press(c, m) { c.play = null; c.toasts = []; await sleep(95); c.send({ t: 's3', ...m }); await until(`an answer to ${JSON.stringify(m)}`, () => c.play || c.toasts.length); return c.play || c.toasts.join(); }
(async () => {
  await boot(); for (const n of ['newface', 'firstend', 'seconded']) await join(n); await sleep(300); await halt();
  const all = JSON.parse(fs.readFileSync(file)), of = n => all.find(x => x.login === n);
  of('firstend').endings = { happy: { at: 1, run: 1 } }; Object.assign(of('seconded'), { endings: { happy: { at: 1, run: 1 } }, s2: { ch: 8, st: 0, mem: 0, sac: 0, log: [], done: 'dawn_tears', shards: 0, dDay: '', dCnt: 0 } }); fs.writeFileSync(file, JSON.stringify(all));
  await boot(); const a = await join('newface'), b = await join('firstend'), c = await join('seconded');
  for (const p of [a, b]) { assert.match(await press(p, { op: 'adv' }), /ต้องจบซีซัน 2/, 'closed until season 2 is finished'); assert(!p.me.s3); }
  assert(!a.me.s2?.done && !b.me.s2?.done && c.me.s2.done, 'the page shows the tab by this');
  for (let i = 0; i < S3.CH.length; i++) {
    const C = S3.CH[i], m0 = c.me.money, g0 = c.me.gems;
    if (i) { assert.match(await press(c, { op: 'adv' }), /พรุ่งนี้/, 'one chapter a day'); fs.writeFileSync(dayF, String(1000 + i)); }
    let n = 0, sad = 0;
    while ((c.me.s3?.ch || 0) === i) {
      assert(++n < 40, `chapter ${C.ch} never ends`); let r = await press(c, { op: 'adv' }); if (typeof r === 'string') { assert.match(r, /✅/, r); continue; }
      for (const l of r.lines) if (/พี่ดำ จากไปแล้ว/.test(l.x || '')) sad = 1;
      if (r.s3opts) r = await press(c, { op: 'pick', id: r.s3opts[0].id }); else if (r.s3quiz) r = await press(c, { op: 'quiz' }); else if (r.s3mg) r = await press(c, { op: 'mg', n: 3 });
      assert(r.lines, `chapter ${C.ch}: ${r}`); await sleep(60);
    }
    await until(`the pay of chapter ${C.ch}`, () => c.me.money > m0); assert.equal(c.me.gems - g0, C.reward.gems); assert.equal(sad, C.ch === 21 ? 1 : 0);
  }
  fs.writeFileSync(dayF, '1099'); assert.match(await press(c, { op: 'adv' }), /จบภาค 3/);
  // 🌅 the album of endings: the first came with chapter 30, one new ride a day, paid once, free to watch again
  assert.deepEqual(Object.keys(c.me.s3.end), ['home']); assert.equal(c.me.s3.tk.length, 3); const g1 = c.me.gems, E = await press(c, { op: 'ride', k: 'drive' }); assert(E.end.isNew && E.end.n === 2 && E.lines.length > 3); await until('its pay', () => c.me.gems === g1 + S3.END_PAY.gems);
  assert.match(await press(c, { op: 'ride', k: 'seat' }), /พรุ่งนี้/); assert.match(await press(c, { op: 'ride', k: 'letter' }), /แปดใบ/); const E2 = await press(c, { op: 'ride', k: 'drive' }); assert(!E2.end.isNew && !E2.end.pay); await sleep(100); assert.equal(c.me.gems, g1 + S3.END_PAY.gems);
  const L = await press(c, { op: 'letter', who: 'dam' }); assert(L.letter === 'dam' && L.lines.length > 3, 'the last letter comes a week later');
  // 🕯️ พี่ดำ has left the town for this player only; his own story is read on from anywhere, as a memory
  const damOf = async p => { p.folks = null; p.send({ t: 'folks' }); await until('the townsfolk', () => p.folks); return p.folks.list.find(f => f.id === 'dam'); };
  assert.deepEqual(c.me.gone, ['dam', 'somjai']); assert.deepEqual(b.me.gone, []);
  const d = await damOf(c), e = await damOf(b); assert(d.gone && d.npc == null && d.x == null && !d.req, 'only the album remembers him'); assert(!e.gone && e.npc != null && e.req, 'others still meet him');
  const s0 = c.folks.stories.find(s => s.o === 'dam'); assert.equal(s0.state, 'on'); assert.equal(s0.step.npc, 'dam');
  c.send({ t: 'story', o: 'dam' }); await until('his story goes on', () => c.say); assert.equal((await damOf(c), c.folks.stories.find(s => s.o === 'dam').si), 1);
  assert((await press(c, { op: 'replay', i: 5 })).lines.length > 20, 'a finished chapter can be watched again');
  console.log('ok   season 3 live: closed until season 2 is finished, every chapter to the end, one a day, paid once, the last letter, who has gone');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => { await halt(); fs.rmSync(dir, { recursive: true, force: true }); });
