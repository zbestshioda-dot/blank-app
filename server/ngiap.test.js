'use strict';
const a = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), NG = require('./ngiap');
const id = k => k.toString(16).padStart(16, '0'), T = Date.parse('2026-12-28T10:00:00+07:00');
a.equal(NG.clean(null), null); a.equal(NG.clean({ id: 'x' }), null); a.equal(NG.clean({ id: [id(1)] }), null);
{ const c = NG.clean({ id: id(1), n: 2, win: 99, go: -4, sec: 'abc', name: 'secret' }); a.deepEqual([c.n, c.win, c.go, c.sec, c.name], [2, 2, 0, 0, undefined]); }
// ten people: 7 play three rounds, 6 use sound, 2 blame the controls = passed; a third one = not
{ const all = {}, say = (i, x) => NG.put(all, id(i), NG.clean({ id: id(i), go: 3, n: i < 7 ? 3 : 1, lure: i < 6 ? 1 : 0, ctl: i < 2 ? 1 : 0, sec: 90, ...x }), T); for (let i = 0; i < 9; i++) say(i);
  a.deepEqual(NG.sum(all, T).rules.map(r => r.ok), [null, null, null], 'nobody is judged before ten'); say(9); NG.put(all, id(50), NG.clean({ id: id(50) }), T); let r = NG.sum(all, T); a.deepEqual(r.rules.map(x => [x.k, x.m, x.ok]), [[7, 10, 1], [6, 10, 1], [2, 10, 1]]); a.equal(r.seen, 11);
  say(8, { ctl: 1 }); a.equal(NG.sum(all, T).rules[2].ok, 0); NG.put(all, id(0), NG.clean({ id: id(0), n: 1 }), T); a.equal(all[id(0)].n, 3, 'never goes back'); }
{ const all = {}; for (let i = 0; i < NG.MAX; i++) all[id(i)] = { t: i }; NG.put(all, id(9e6), NG.clean({ id: id(9e6) }), T); a.equal(all[id(0)], undefined); a.equal(Object.keys(all).length, NG.MAX); }
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ng-')), mk = () => NG({ dir, now: Date.now, ok: u => !u || /localhost/.test(u), ipOf: () => '1' }), ng = mk();
  a.equal(ng.root('/bangrachan/'), null); a.equal(ng.root('/ngiap/').rel, 'index.html'); a.ok(fs.existsSync(path.join(ng.root('/ngiap/').dir, 'js/main.js')));
  const s = http.createServer((q, r) => { if (!ng.handle(q, r, q.url)) { r.writeHead(404); r.end(); } }); await new Promise(f => s.listen(0, f)); const u = `http://localhost:${s.address().port}/ngiap`, post = (b, h) => fetch(u + '/stat', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b), headers: h }).then(r => r.status);
  a.equal((await fetch(u, { redirect: 'manual' })).status, 301); a.equal((await fetch(u + '/stat')).status, 403); a.equal(await post({ id: id(1) }, { origin: 'http://evil.test' }), 403); a.equal(await post('{'), 400); a.equal(await post({ id: id(1), go: 1, n: 1 }), 204); a.equal(ng.sum().played, 1);
  await ng.flush(); a.equal(mk().sum().played, 1, 'kept over a restart'); let last; for (let i = 0; i < 45; i++) last = await post({ id: id(1), n: 1 }); a.equal(last, 429); s.close();
  for (const f of ['world.test.js', 'store.test.js', 'sim.test.js', 'town.test.js', 'townnet.test.js']) require('child_process').execFileSync(process.execPath, [path.join(__dirname, '../ngiap/test', f)]);   // the game's own rules, before anything goes live
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
