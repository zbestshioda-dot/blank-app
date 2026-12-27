'use strict';
const a = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), BR = require('./bangrachan');
const id = k => k.toString(16).padStart(16, '0'), T = Date.parse('2026-12-28T10:00:00+07:00'), D = 864e5;
a.equal(BR.clean({ id: 'x' }), null); a.equal(BR.clean(null), null);
{ const c = BR.clean({ id: id(1), sec: 'abc', stage: 99, first: -4, ask: { next: '<b>', best: 'ออกศึก' }, mark: { d1: 3, evil: 1, __proto__: { x: 1 } }, name: 'secret' }); a.deepEqual([c.sec, c.stage, c.first, c.ask, c.mark, c.name], [0, 10, 0, { best: 'ออกศึก' }, { d1: 3 }, undefined]); }
// ten people: 8 play long, 5 come back on day 2, 4 on day 3, 6 want more
{ const all = {}; for (let i = 0; i < 10; i++) { const say = (d, x) => BR.put(all, id(i), BR.clean({ id: id(i), sec: 1000, first: i < 8 ? 1000 : 300, stage: i, ask: { next: i < 6 ? 'อยากมาก' : 'เฉยๆ' }, mark: { d1: 2 + i }, ...x }), T + d * D); say(0); if (i < 5) say(1); if (i < 4) say(2, { stage: 0, sec: 40 }); }
  BR.put(all, id(99), BR.clean({ id: id(99), sec: 0 }), T);   // opened the page only
  let r = BR.sum(all, T + 3 * D); a.deepEqual(r.rules.map(x => [x.k, x.m, x.ok]), [[8, 10, 1], [5, 10, 1], [4, 10, 1], [6, 10, 1]]); a.equal(r.seen, 11); a.equal(r.played, 10); a.equal(r.reach[0][0], 9); a.equal(all[id(3)].stage, 3); a.equal(all[id(3)].first, 1000);
  r = BR.sum(all, T + 6e4); a.equal(r.rules[1].ok, null, 'nobody is judged before the day is over'); }
{ const all = {}; for (let i = 0; i < BR.MAX + 5; i++) all[id(i)] = { t: i, days: [1] }; BR.put(all, id(9e6), BR.clean({ id: id(9e6) }), T); a.equal(all[id(0)], undefined); }
(async () => {   // over http: the page, the notes, strangers, too many
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'br-')), got = [], br = BR({ report: { clean: (s, k) => String(s ?? '').trim().slice(0, k), add: e => got.push(e) }, dir, now: Date.now, ok: u => !u || /localhost/.test(u), ipOf: () => 'ip' });
  a.equal(br.root('/assets/x'), null); a.equal(br.root('/bangrachan/').rel, 'index.html'); a.ok(fs.existsSync(path.join(br.root('/bangrachan/').dir, 'js/stat.js')));
  const s = http.createServer((q, r) => { if (!br.handle(q, r, q.url)) { r.writeHead(404); r.end(); } }); await new Promise(f => s.listen(0, f)); const u = `http://localhost:${s.address().port}/bangrachan`;
  const post = (b, h) => fetch(u + '/stat', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b), headers: h }).then(r => r.status);
  a.equal((await fetch(u, { redirect: 'manual' })).status, 301); a.equal((await fetch(u + '/stat')).status, 403); a.equal(await post({ id: id(1), sec: 60 }, { origin: 'http://evil.test' }), 403);
  a.equal(await post('{'), 400); a.equal(await post({ id: id(1), sec: 60, stage: 2 }), 204); a.equal(br.sum().played, 1); let last; for (let i = 0; i < 45; i++) last = await post({ id: id(1), sec: 60 }); a.equal(last, 429);
  const bug = (b, h) => fetch(u + '/bug', { method: 'POST', body: JSON.stringify(b), headers: h }).then(r => r.status), B = { text: 'กดแล้วค้าง', stage: 3, scr: '<b>', contact: 'line' };
  a.equal(await bug({ text: 'ก' }), 400); a.equal(await bug(null), 400); a.equal(await bug(B, { origin: 'http://evil.test' }), 403); a.equal(await bug(B), 204); a.ok(got[0].text.includes('กดแล้วค้าง') && !got[0].text.includes('<b>') && got[0].login === ''); await bug(B); await bug(B); a.equal(await bug(B), 429); a.equal(got.length, 3); s.close();
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, '../bangrachan/test/core.test.js')]);   // the game's own rules, before anything goes live
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
