'use strict';
// 🔗 friends' links: the rules of postcards, the page's head, and the whole way round on an isolated server (somebody away for ten days comes home; a newcomer comes with the shabu link)
const assert = require('node:assert/strict'), { spawn } = require('child_process'), { once } = require('events'), WS = require('ws'), fs = require('fs'), os = require('os'), path = require('path');
const PC = require('./postcard'), INV = require('./invite'), ACQ = require('./acquisition'), DAY = 864e5, t0 = Date.parse('2026-12-29T12:00:00+07:00');
{ const L = [], o = { lastOff: t0 - 8 * DAY }; assert(PC.away(o, t0)); assert(!PC.away({ lastOff: t0 - 6 * DAY }, t0)); assert(!PC.away({ ws: 1, lastOff: 1 }, t0)); assert(!PC.away({}, t0), 'nobody knows since when');
  assert.equal(PC.why(L, 'a', 'x', t0), ''); PC.make(L, 'id1', 'a', 'x', 0, 0, t0); assert(PC.why(L, 'a', 'x', t0 + 13 * DAY)); assert.equal(PC.why(L, 'a', 'x', t0 + 15 * DAY), ''); PC.make(L, 'id2', 'a', 'y', 0, 0, t0); PC.make(L, 'id3', 'a', 'z', 0, 0, t0); assert.equal(PC.left(L, 'a', t0), 0); assert(PC.why(L, 'a', 'w', t0)); assert.equal(PC.left(L, 'a', t0 + 8 * DAY), 3);
  PC.make(L, 'id4', 'b', 'x', 0, 0, t0); PC.make(L, 'id5', 'c', 'x', 0, 0, t0); assert(PC.why(L, 'd', 'x', t0), 'three wait for the same one'); assert.equal(PC.home(L, 'x', t0 + DAY).length, 3); assert.equal(PC.home(L, 'x', t0 + DAY).length, 0, 'once'); assert.equal(PC.trim(L, t0 + 31 * DAY).length, 0);
  assert(PC.words(t0).includes(5)); assert(!PC.words(Date.parse('2027-03-01T12:00:00+07:00')).includes(5)); }
{ assert.deepEqual(INV.ask('/?pot=abc234&openExternalBrowser=1'), { k: 'pot', v: 'ABC234' }); assert.equal(INV.ask('/?pot=<b>'), null); assert.equal(INV.kind('/?card=abcd-_12'), 'card'); assert.equal(INV.kind('/?card=../../etc'), ''); assert.equal(INV.kind('/'), '');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8'); for (const k of ['pot', 'card']) { const h = INV.page(html, k), pic = INV.OG[k].i; assert(h.includes(`og:image" content="https://lifetown.asia/${pic}"`)); assert(h.includes(`twitter:image" content="https://lifetown.asia/${pic}"`)); assert(h.includes(INV.OG[k].t)); assert(!/rel="canonical"|og:url/.test(h)); assert(fs.existsSync(path.join(__dirname, '../public', pic.split('?')[0]))); } assert.equal(INV.page(html, ''), html);
  assert.equal(ACQ.source('pot'), 'pot'); assert.equal(ACQ.source('card'), 'card'); }
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'inv-')), file = path.join(dir, 'players.json'), port = 43978, sleep = ms => new Promise(r => setTimeout(r, ms)), until = async (what, f, ms = 15000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw Error('waited for: ' + what); await sleep(60); } };
let srv, sockets = [];
async function boot() { srv = spawn(process.execPath, [path.join(__dirname, 'index.js')], { env: { ...process.env, PORT: port, DATA_DIR: dir, ADMINS: '' }, stdio: 'ignore' }); for (let i = 0; i < 100; i++) { try { if ((await fetch(`http://localhost:${port}/api/status`)).ok) return; } catch { } await sleep(120); } throw Error('no server'); }
async function halt() { for (const w of sockets) w.close(); sockets = []; if (srv) { const s = srv; srv = null; s.kill(); await once(s, 'exit').catch(() => { }); } }
async function join(name, more = {}) {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port }); sockets.push(ws); const c = { me: {}, raw: '', toasts: [], mail: [], ws, send: m => ws.send(JSON.stringify(m)) }, login = create => c.send({ t: 'login', name, source: 'unknown', cname: 'คุณ' + name.slice(3), pin: '1234', create, gender: 'm', dev: 'dev-' + name, ...more });
  ws.on('message', raw => { const s = String(raw), m = JSON.parse(s); if (m.t === 'newchar') login(1); if (m.t === 'me') { Object.assign(c.me, m); if (m.mail) c.mail = m.mail; } if (m.t === 'mail') c.mail = m.list; if (/^(pcd|ngbl)/.test(m.t)) c.raw += s; if (m.t === 'pcd') c.v = m; if (m.t === 'pcdok') c.ok = m; if (m.t === 'ngbl') c.lite = m; if (m.t === 'refcode') c.code = m.code; if (m.t === 'toast') c.toasts.push(m.msg || m.text || ''); });
  await once(ws, 'open'); login(0); await until('login', () => c.me.phone); return c;
}
const api = async q => { const r = await fetch(`http://localhost:${port}/api/invite?${q}`); return r.ok ? r.json() : null; };
(async () => {
  await boot(); const A = await join('zz_one'), B = await join('zz_two'), pa = A.me.phone, pb = B.me.phone; await sleep(300); await halt();
  const all = JSON.parse(fs.readFileSync(file)), of = n => all.find(x => x.login === n); fs.rmSync(path.join(dir, 'players.journal'), { force: true }); Object.assign(of('zz_one'), { contacts: [{ p: pb, n: 'คุณtwo' }] }); of('zz_two').lastOff = Date.now() - 10 * DAY; fs.writeFileSync(file, JSON.stringify(all));
  await boot(); const a = await join('zz_one'); a.send({ t: 'pcd' }); await until('the list', () => a.v); assert.deepEqual(a.v.P.map(o => [o.p, o.d]), [[pb, 10]]);
  a.send({ t: 'pcd', op: 'send', p: '000', m: 0, b: 0 }); await sleep(700); assert(!a.ok, 'not a friend'); a.send({ t: 'pcd', op: 'send', p: pb, m: 99, b: 0 }); await sleep(700); assert(!a.ok, 'only the ready-made words');
  a.send({ t: 'pcd', op: 'send', p: pb, m: 0, b: 1 }); await until('sent', () => a.ok); await sleep(600); a.ok = null; a.send({ t: 'pcd', op: 'send', p: pb, m: 0, b: 1 }); await sleep(400); assert(!a.ok, 'one card for a friend'); const id = a.v.L[0].id;
  const c = await api('card=' + id); assert.deepEqual([c.n, c.to, c.p, c.m], ['คุณone', 'คุณtwo', 1, PC.WORDS[0]]); assert(!JSON.stringify(c).includes('zz_'), 'never a login'); assert.equal(await api('card=nothing1'), null); assert.equal(await api('pot=ZZZZZZ'), null);
  const b = await join('zz_two'); b.send({ t: 'td' });   // Open Today as public/today.js does, independent of pot updates.
  await until('the row on "today"', () => b.lite?.card === 1); b.send({ t: 'pcd' }); await until('the card', () => b.v?.I.length === 1); assert.equal(b.v.I[0].n, 'คุณone'); await sleep(550); b.send({ t: 'pcd', op: 'seen' }); await until('read', () => b.lite.card === 0);
  await until('both have a letter', () => [a, b].every(x => x.mail.some(m => m.gift?.items?.shabu === 1))); assert.equal(a.v.L.length, 1); for (const x of [a, b]) assert(!x.raw.includes('zz_'), 'never a login');
  a.send({ t: 'refcode' }); await until('the code', () => a.code); const p = await api('pot=' + a.code.toLowerCase()); assert.equal(p.n, 'คุณone'); assert(p.at > 0 && !JSON.stringify(p).includes('zz_'));
  const n = await join('zz_new', { source: 'pot', code: a.code }); await until('a carrot', () => n.me.inv?.carrot === 1); await until('the friend hears', () => a.toasts.some(s => s.includes('ลิงก์ชาบู')));
  for (const [u, w] of [['/', 'og.jpg'], ['/?pot=' + a.code, 'og_pot.jpg'], ['/?card=' + id, 'og_card.jpg'], ['/', 'og.jpg']]) assert((await (await fetch(`http://localhost:${port}${u}`)).text()).includes('lifetown.asia/' + w), u);
  await halt(); fs.rmSync(dir, { recursive: true, force: true }); console.log('ok   postcards and the shabu link');
})().catch(async e => { console.error(e); await halt(); process.exit(1); });
