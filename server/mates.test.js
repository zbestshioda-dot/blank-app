'use strict';
// 🧑‍🤝‍🧑 the town's own players (town_mates.js, mategoals.js, matelearn.js): the plain rules, then a real town on a spare port where they come in by themselves. (node server/mates.test.js)
const A = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process'), WS = require('ws');
const ML = require('./matelearn'), G = require('./mategoals'), T = require('./town_mates'), D = require('./data'), SF = require('./safety');
{ // what they learn from real players: sums that fade, no names
  const L = ML.fresh(), o = { k: 'fish', x: 30, y: 40 }; let was = null, t = 0; for (let i = 0; i < 30; i++) was = ML.see(L, i % 10 < 7 ? o : { k: 'shop', shop: 'r_cstore' }, was, t += 20e3);
  A(L.act.fish > L.act.shop && L.shop.r_cstore > 0 && !/login|name/.test(JSON.stringify(L))); const n = { fish: 0, sit: 0 }; for (let i = 0; i < 4000; i++) n[ML.next(L, 'shop', ['fish', 'sit'])]++; A(n.fish > n.sit);
  const m = { fish: 0, sit: 0 }; for (let i = 0; i < 4000; i++) m[ML.next(L, 'shop', ['fish', 'sit'], Math.random, k => k === 'fish' ? .2 : 2)]++; A(m.sit > n.sit, 'own experience counts too');
  for (let i = 0; i < 900; i++) ML.fade(L); A.deepEqual(Object.keys(L.act), []);
}
{ // own names, own hours, own experience
  const S = new Set(); for (let i = 0; i < 3000; i++) { const n = T.naming(i % 2 ? 'f' : 'm'); A(/^[\p{L}\p{M}\p{N}_. -]{2,16}$/u.test(n) && !SF.badName(n), n); S.add(n); } A(S.size > 250);
  for (let i = 0; i < 3000; i++) { const p = T.playMs(), w = T.awayMs(); A(p >= 4 * 60e3 && p <= 5.1 * 3600e3 && w >= 4 * 60e3 && w <= 7.1 * 864e5); }
  const ai = { q: {}, n: {} }; for (let i = 0; i < 5; i++) { T.felt(ai, 'work', 50, 2); T.felt(ai, 'walk', 0, 2); } A(T.worthOf(ai, 'work') > 1 && T.worthOf(ai, 'walk') < 1);
}
{ // 🥱 no loops: what pays well is not done over and over
  const ai = { q: { fish: [90, 9], walk: [1, 9], sit: [1, 9], shop: [1, 9] }, n: {} }, L = ML.fresh(), acts = ['walk', 'fish', 'shop', 'sit'], S = []; for (let i = 0; i < 3000; i++) { const k = ML.next(L, S[S.length - 1] || 'walk', acts, Math.random, k => T.worthOf(ai, k) * T.fun(ai, k)); S.push(k); T.noted(ai, k); }
  A(S.every((k, i) => !i || k !== S[i - 1]), 'never twice running'); A(S.filter(k => k === 'fish').length < 1100, 'fishing: under 37 in 100, not ' + S.filter(k => k === 'fish').length / 30); A(ai.did.length === 6 && T.fun(ai, 'work') === 1);
}
{ // 💊🛒 what helps when ill, what a counter sells them; where they cast from there is water (47 in 100 spots were a step too far: "บอทตกปลาวน")
  A(G.helps({ dz: ['poison'], health: 90 }, 'med_ors') && !G.helps({ dz: ['poison'], health: 90 }, 'med_fever') && G.helps({ dz: [], health: 20 }, 'medkit') && !G.helps({ dz: [], health: 90 }, 'medkit')); A.deepEqual(G.foodIn({ inv: { bread: 1, water: 2, carrot: 3 } }), ['bread']);
  const a = { money: 200000, hown: {}, inv: {}, pets: [], outfits: [], furniture: [], vehicles: [], ai: { taste: {}, know: {} } }; for (const t of Object.keys(G.SELL)) for (let i = 0; i < 40; i++) { const w = G.SELL[t](a); A(w && w[2] && (D.ITEMS[w[2]] || D.OUTFITS[w[2]] || D.PETS[w[2]] || D.FURNITURE[w[2]] || D.LOOKS[w[1].cat]?.[w[2]] || D.HOME_WALLS[w[2]] || D.HOME_FLOORS[w[2]]), t); }
  const MH = require('./matehome'), P = MH.place({ fpos: { sofa: [1, 2, 3] } }, 'xfan', { x0: 0, x1: 14, y0: 0, y1: 10 }); A(P[0] >= 1 && P[0] <= 13 && Math.hypot(P[0] - 2, P[1] - 3) > 1.5, 'not on top of the sofa'); A(D.CROPS[MH.wantSeed({ money: 1000 }, 3)]); A.deepEqual(MH.crops({ inv: { carrot: 3, bread: 2 } }), ['carrot']);
  for (const g of ['first', 'sign', 'chat', 'story', 'cure', 'farm', 'crops', 'home']) A(G.GOALS[g].run, g);
}
{ // 🪧 a sign that did not move is a bug only when the thing really got done (2 Jan: a job out of time was reported as "ทำแล้วไม่นับ")
  const run = (work, ready) => { const told = [], a = { energy: 90, stats: { jobDone: 4 }, ai: { know: {} }, nx: { g: 'work1', k: 0, p: 0, o: ['work1', '', ''] } }, S = require('./matequests')({ work: { ready, *run(b) { work(b.a); yield { wait: 1 }; } } }).GOALS.sign; for (const _ of S.run({ a, day: () => 'd', say() { }, fail: k => told.push(k) })); return [told.length, a.ai.sg > Date.now()]; };
  A.deepEqual(run(() => { }), [0, true], 'nothing done'); A.deepEqual(run(() => { }, () => false), [0, true], 'too tired'); A.deepEqual(run(a => a.stats.jobDone++), [1, true], 'done, not counted'); A.deepEqual(run(a => { a.stats.jobDone++; a.nx.g = ''; a.nx.k++; }), [0, false], 'done and counted');
}
{ // 🗣️ the same for the others: nobody greeted, a shut kitchen, somebody of the story who walked on = nothing to report; 🚪 every gate of a trip its own spot
  const Qs = require('./matequests'), now = { x: 5, y: 5, area: 'town' }, mk = (g, goal, a = {}, b = {}) => { const told = [], x = { a: { x: 5, y: 5, energy: 90, money: 900, stats: {}, folk: {}, cd: {}, ai: { know: {} }, nx: { g, k: 0, p: 0, o: [g, '', ''] }, ...a }, day: () => 'd', hour: () => 12, area: () => 'town', open: () => true, def: id => ({ id }), st: id => ({ id, area: 'town', x: 99, y: 99, r: 1.3 }), npc: () => now, folk: () => [{ fid: 'joe', id: 1 }], ms: () => x.a.ms, say() { }, act() { }, fail: k => told.push(k), ...b }, G0 = { eat: goal, chat: null }, G1 = Qs(G0).GOALS; Object.assign(G0, G1, goal ? { eat: goal } : {}); return { x, G1, told }; };
  const go = (k, t) => { for (const s of t.G1[k].run(t.x)) t.step?.(s); return t.told; }, eat = f => ({ *run(b) { f(b.a); yield { wait: 1 }; } });
  A.deepEqual(go('sign', mk('eat', eat(() => { }))), [], 'the kitchen was shut'); A.deepEqual(go('sign', mk('eat', eat(a => { a.cd.eat = 7; }))), ['sign:eat'], 'really ate, not counted');
  A.deepEqual(go('sign', mk('chat', null, {}, { npc: () => null })), [], 'nobody there'); A.deepEqual(go('sign', mk('siamsi')), [], 'never got to the temple');
  { let n = { ...now }; const t = mk('chat', null, { ms: { ch: 0, st: 3 } }, { npc: () => n }); t.step = s => { if (s.wait > 1.9) n = { ...now, x: 30 }; if (s.go) n = null; }; A.deepEqual(go('story', t), [], 'auntie walked on'); A(t.x.a.ai.st > Date.now(), 'another time'); }
  A.deepEqual(go('story', mk('chat', null, { ms: { ch: 0, st: 3 } })), ['story:0:3'], 'stood beside her and it did not go on');
  const s = {}, f = q => [q.x, q.y]; A.deepEqual([T.gateSpot(s, { id: 'yard', x: 1, y: 1 }, f), T.gateSpot(s, { id: 'village', x: 2, y: 2 }, f), T.gateSpot(s, { id: 'temple', x: 3, y: 3 }, f)], [[1, 1], [2, 2], [3, 3]]);
}
{ // wishes: only what is known, for sale for LC, in reach
  const a = { money: 5000, ai: { taste: { car: 1, fit: 1, pet: 1, furn: 1 }, know: {} } }; A.equal(G.wish(a), null); a.ai.know.fit = 1;
  for (let i = 0; i < 300; i++) { const w = G.wish(a); A(w.k === 'fit' && D.OUTFITS[w.id].price <= 20000 && !D.OUTFITS[w.id].gems && !D.OUTFITS[w.id].adm); } A(!G.JOBS.some(c => ['doctor', 'rider', 'police', 'monk', 'bartender'].includes(c)));
}
// never: talk, trade, market, bids, lottery, votes, gangs, building the town
A(!/t: '(chat|say|dm|trade|trade_offer|list|bid|auc|lotto|vote|gang|coop|proj|stall)'/.test(fs.readFileSync(path.join(__dirname, 'mategoals.js'), 'utf8') + fs.readFileSync(path.join(__dirname, 'town_mates.js'), 'utf8')));
(async () => {
  const PORT = 3600 + process.pid % 300, DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-mates-')), f = path.join(DIR, 'players.json'); fs.writeFileSync(f, '[]'); let log = '';
  const srv = spawn(process.execPath, ['server/index.js'], { cwd: path.join(__dirname, '..'), env: { PATH: process.env.PATH, PORT, DATA_DIR: DIR, STORAGE: 'file', WATCHDOG: '0', ADMINS: 'boss', MATES_FAST: '20' }, stdio: ['ignore', 'pipe', 'pipe'] }); for (const s of [srv.stdout, srv.stderr]) s.on('data', d => { log += d; });
  const end = setTimeout(() => { srv.kill('SIGKILL'); console.error('mates: no end', log.slice(-800)); process.exit(1); }, 60e3), sleep = ms => new Promise(r => setTimeout(r, ms));
  try {
    for (let i = 0; i < 80; i++) { await sleep(150); if (await fetch(`http://localhost:${PORT}/api/status`).then(r => r.ok, () => 0)) break; }
    const w = new WS(`ws://localhost:${PORT}/ws`, { headers: { Origin: `http://localhost:${PORT}` } }); let roster = [], on = 0; w.on('message', d => { let m; try { m = JSON.parse(d); } catch { return; } if (m.t === 'roster') roster = m.list || m.p || m.players || []; if (m.t === 'wd' && m.on !== undefined) on = m.on; });
    await new Promise(r => w.on('open', r)); w.send(JSON.stringify({ t: 'login', name: 'person1', pin: '1234', create: 1, cname: 'คนจริง', gender: 'm', shirt: 'white', dev: 'd1' })); const w2 = new WS(`ws://localhost:${PORT}/ws`, { headers: { Origin: `http://localhost:${PORT}` } }); let seen = []; w2.on('message', d => { let m; try { m = JSON.parse(d); } catch { return; } if (m.t === 'roster') seen = m.players; }); await new Promise(r => w2.on('open', r)); w2.send(JSON.stringify({ t: 'login', name: 'boss', pin: '1234', create: 1, cname: 'เจ้าเมือง', gender: 'm', shirt: 'white', dev: 'd2' })); await sleep(24e3);
    A.equal((await (await fetch(`http://localhost:${PORT}/api/status`)).json()).online > 1, true, 'the online number counts them too (owner, 2 Jan)'); A(on > 1, 'in town as well: ' + on);
    A(roster.length > 1 && roster.every(p => !('ai' in p)), 'a player is never told who is who'); A(seen.some(p => p.ai === 1) && !seen.find(p => p.name === 'คนจริง').ai, 'an admin is'); w2.close();
    w.close(); await sleep(300); srv.kill('SIGINT'); await new Promise(r => srv.on('exit', r)); const all = JSON.parse(fs.readFileSync(f)), M = all.filter(a => a.ai), me = all.find(a => a.login === 'person1');
    A(M.length >= 2, 'they come in one after another: ' + M.length); A(!me.ai); const c = M.map(a => a.created).sort(); A(c[1] - c[0] > 500, 'never two at once');
    for (const a of M) A(a.career && a.xp && !a.pic && (a.listings || []).length === 0 && !a.gang && a.money < 1e5, a.name); A(M.some(a => a.x !== D.NB_SPAWN.x), 'they walk'); A(M.some(a => Object.keys(a.ai.n).length > 0), 'they do things');
    A(!/\[mates\]|tick mates|\[msg\]/.test(log), log.slice(-1500)); clearTimeout(end); console.log('mates ok'); process.exit(0);
  } catch (e) { srv.kill('SIGKILL'); console.error(e, log.slice(-600)); process.exit(1); }
})();
