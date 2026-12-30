'use strict';
// 🕹️ the town's arcade machine in front of the game centre (a part, how it is joined: server/cmd.js `join`). Rules = cab.js, page = public/cabview.js + cabgames.js. It works once ตู้เกมของต้นกล้า has opened (town_week.js wkBuilt)
// town.week.cab = { w week, g game, b: { login: [score, name, when, beat PLAYER 0] }, last } (saved with the town)
const crypto = require('crypto'), C = require('./cab'), S = require('./weekstories').find(s => s.vote.cab);
module.exports = town => {
const {
  ST, accounts, areaId, cd, dist, feed, isAdmin, lk, markMe, now, online, pay, quest, send, stat, sysMail, toast,
} = town;
const O = S.vote.o.map(x => x[0]), P = ST[S.st];
function cabNow() {   // the machine as it is this week, or null before it stands
  const b = town.wkBuilt(S.id); if (!b) return null; const t = now(), r = C.roll(town.week.cab, C.gameOf(O, b.open || b.at, b.star, t), t); if (!r) return town.week.cab;
  town.week.cab = r.cab; town.dirty = true;
  r.won.forEach(([l, sc, gems], i) => { const o = accounts.get(l); if (o) sysMail(o, `🕹️ ตู้เกมของเมือง: สัปดาห์ที่แล้วคุณได้อันดับ ${i + 1} ด้วย ${sc} คะแนน รับ 💎${gems} ได้เลย`, { gems }); });
  if (r.cab.last && r.won.length) feed(`🕹️ แชมป์ตู้เกมสัปดาห์ที่แล้วคือ ${r.cab.last.n} ${r.cab.last.sc} คะแนน สัปดาห์นี้เปลี่ยนเป็นเกม${C.GAMES[r.cab.g].name}`);
  return r.cab;
}
function cabView(a) {
  const c = cabNow(); if (!c) return null; const L = C.top(c), l = lk(a), all = C.top(c, 1e4), i = all.findIndex(x => x[0] === l);
  return { t: 'cab', g: c.g, p0: C.GAMES[c.g].p0, top: L.map(([, x]) => [x[1], x[0]]), me: c.b[l]?.[0] || 0, rank: i + 1, beat: c.b[l]?.[3] || 0, last: c.last, end: (c.w + 7) * C.DAY - 7 * 36e5 };
}
const cabSend = a => { const v = cabView(a); if (v && a.ws) send(a, v); };
function cabOp(a, m) {
  const c = cabNow(); if (!c) return; if (m.op !== 'start') return cabSend(a);
  if (areaId(a) !== P.area || dist(a, P) > 4) return toast(a, `ต้องมาที่${S.where}ก่อน`, '🕹️', false);
  if (!cd(a, 'fairg', 1200) || !pay(a, C.PRICE)) return;
  a.fairG = { k: c.g, t: now(), id: crypto.randomBytes(6).toString('hex'), cab: 1 }; send(a, { t: 'cabgo', k: c.g, id: a.fairG.id, p0: C.GAMES[c.g].p0, best: c.b[lk(a)]?.[0] || 0 });
}
function cabEnd(a, g, m) {
  const c = cabNow(), secs = (now() - g.t) / 1000; if (!c) return; if (secs > 3) quest(a, 'play');
  const sc = C.score(g.k, secs, m.score), r = C.play(c.g === g.k ? c : C.fresh(g.k, now()), lk(a), a.name, sc, now(), isAdmin(a) ? 0 : 1);   // (a game that ran over Monday midnight counts for nobody's board)
  a.tix = (a.tix || 0) + r.tix; if (r.beat) a.gems = (a.gems || 0) + C.BEAT; town.joy(a, 4); stat(a, 'arcade'); town.dirty = true; markMe(a);
  if (r.first && sc >= 5) { feed(`🕹️ ${a.name} ขึ้นที่ 1 ของตู้เกมเมืองด้วย ${sc} คะแนน`); for (const o of online.values()) cabSend(o); } else cabSend(a);
  send(a, { t: 'cabend', ...r, gems: r.beat ? C.BEAT : 0 });
}
setInterval(() => { try { cabNow(); } catch (e) { console.error('cab', e); } }, 60e3).unref?.();

return {
  cabEnd, cabOp, cabSend,
};
};
