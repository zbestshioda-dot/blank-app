'use strict';
// 🕵️ ใครคือคนร้าย: rounds, clues, vote: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data');
module.exports = town => {
const {
  areaId, evBusy, feed, hidden, money, now, online, pick, rideOff, rnd, send, sysMail, teleport, toast,
} = town;

// 🕵️ ใครคือคนร้าย: rules in server/culprit.js; here only timers, sends, toasts, mail
const CUL = require('./culprit'), CUR = CUL.CU;
let cuKey = '';
const evDim = a => town.cu && town.cu.ph !== 'warn' && town.cu.all.has(a.id) ? 1 : 0, sameDim = (a, o) => evDim(a) === evDim(o);   // players of a round only see and hear each other
function bringOut(a) {   // out of a building / back from another area, into town
  if (a.fun) rideOff(a);
  const r = D.roomAt(a.x, a.y);
  if (r?.outside && D.areaAt(r.outside.x, r.outside.y)?.id === 'town') return teleport(a, r.outside.x, r.outside.y);
  if (areaId(a) !== 'town') { const p = town.standNear('town', D.SPAWN.x + rnd(-2, 2), D.SPAWN.y + rnd(-1, 2)) || [D.SPAWN.x, D.SPAWN.y]; teleport(a, p[0], p[1]); }
}
function cuState(a) {
  if (!town.cu) return { t: 'cu', ph: 'off' };
  const me = town.cu.alive.has(a.id) ? (town.cu.crooks.has(a.id) ? 'crook' : 'town') : town.cu.out.has(a.id) ? 'out' : '';
  return { t: 'cu', ph: town.cu.ph, left: Math.max(0, town.cu.end - now()), round: town.cu.round, rounds: CUR.rounds, joined: town.cu.joined.has(a.id) ? 1 : 0, nj: town.cu.joined.size, me,
    stolen: town.cu.stolen, need: CUR.gems, gems: me ? town.cu.gems.filter(g => !g.gone).map(g => [g.x, g.y]) : [], clues: me && me !== 'out' ? town.cu.clues.filter(c => !c.got.has(a.id)).map(c => [c.x, c.y]) : [],
    players: me ? [...town.cu.alive].map(id => [id, online.get(id)?.name || '?']) : [], notes: town.cu.notes.get(a.id) || [], vote: town.cu.votes.get(a.id) || 0, mates: me === 'crook' ? [...town.cu.crooks] : [], ids: town.cu.ph !== 'warn' ? [...town.cu.all] : [] };
}
function cuSendAll() { for (const o of online.values()) send(o, cuState(o)); }
function cuStart(test) {
  town.cu = { ph: 'warn', end: now() + (test ? 20e3 : CUR.warn), test, joined: new Set(), alive: new Set(), crooks: new Set(), allCrooks: new Set(), out: new Set(), all: new Set(),
    round: 0, stolen: 0, gems: [], clues: [], votes: new Map(), hits: new Map(), did: new Set(), notes: new Map(), still: new Map() };
  feed('🕵️ ใครคือคนร้าย! มีคนร้ายแฝงตัวอยู่ในเมือง กดเข้าร่วมภายใน 3 นาที');
  for (const o of online.values()) toast(o, '🕵️ เกม "ใครคือคนร้าย" กำลังจะเริ่ม! อ่านกติกาแล้วกดเข้าร่วม', '🕵️');
  cuSendAll();
}
function cuRound(t) {
  town.cu.round++; town.cu.ph = 'play'; town.cu.end = t + (town.cu.test ? 90e3 : CUR.round); town.cu.votes.clear();
  const tiles = town.walkableIn('town').filter(([x, y]) => !D.roomAt(x + .5, y + .5));
  town.cu.gems = CUL.spread(tiles, CUR.spots); town.cu.clues = CUL.spread(tiles, CUR.clues, Math.random, 4).map(c => ({ ...c, got: new Set() }));
  if (town.cu.test) for (const id of town.cu.alive) { const o = online.get(id), g = town.standNear('town', o.x, o.y + 2), c = town.standNear('town', o.x, o.y - 2); if (g) town.cu.gems.push({ x: g[0], y: g[1] }); if (c) town.cu.clues.push({ x: c[0], y: c[1], got: new Set() }); }   // 🧪 admin test: one 💎 + 🧩 right beside each player
  feed(`🕵️ รอบ ${town.cu.round}/${CUR.rounds} เริ่มแล้ว! ชาวเมืองเก็บเบาะแส 🧩 · คนร้ายแอบขโมย 💎`);
  cuSendAll();
}
function cuBegin(t) {
  for (const id of town.cu.joined) { const o = online.get(id); if (o?.ws && !o.down && !hidden(o)) { bringOut(o); town.cu.alive.add(id); } }
  if (town.cu.alive.size < (town.cu.test ? 2 : CUR.min)) { feed(`🕵️ คนเข้าร่วมไม่ถึง ${CUR.min} คน ยกเลิกเกมคืนนี้`); return cuEnd(''); }
  for (const id of CUL.pickCrooks([...town.cu.alive])) { town.cu.crooks.add(id); town.cu.allCrooks.add(id); }
  town.cu.all = new Set(town.cu.alive);
  for (const id of town.cu.alive) send(online.get(id), { t: 'curole', crook: town.cu.crooks.has(id) ? 1 : 0, n: town.cu.crooks.size });
  cuRound(t);
}
function cuClue(o, c) {
  c.got.add(o.id); town.cu.did.add(o.id);
  const cr = [...town.cu.crooks].map(id => online.get(id)).filter(Boolean); if (!cr.length) return;
  const txt = CUL.clueText(pick(cr), pick(CUL.KINDS), D.SPAWN, k => D.CAREERS[k]?.name || 'ว่างงาน');
  town.cu.notes.set(o.id, [...(town.cu.notes.get(o.id) || []), txt]);
  toast(o, '🧩 เบาะแส: ' + txt, '🧩'); send(o, cuState(o));
}
function cuSteal(o, g) {
  g.gone = 1; town.cu.stolen++; town.cu.did.add(o.id);
  toast(o, `💎 ขโมยสำเร็จ! (${town.cu.stolen}/${CUR.gems})`, '🤫');
  for (const id of town.cu.all) { const q = online.get(id); if (!q || q === o) continue;
    toast(q, town.cu.alive.has(id) && Math.hypot(q.x - o.x, q.y - o.y) <= CUR.see ? '👀 มีคนทำอะไรแปลก ๆ ใกล้คุณ!' : `🚨 ของมีค่าหายไปแถว${CUL.side(g, D.SPAWN)}ของน้ำพุ! (${town.cu.stolen}/${CUR.gems})`, town.cu.alive.has(id) && Math.hypot(q.x - o.x, q.y - o.y) <= CUR.see ? '👀' : '🚨'); }
  const w = CUL.winner(town.cu.crooks, town.cu.stolen, town.cu.round, false, town.cu.test ? 99 : town.cu.alive.size);
  if (w) return cuEnd(w);
  cuSendAll();
}
function cuVoteEnd(t) {
  const id = CUL.tally(town.cu.votes, town.cu.alive), was = town.cu.crooks.has(id), nm = online.get(id)?.name || '?';
  for (const [v, tg] of town.cu.votes) if (town.cu.crooks.has(tg)) town.cu.hits.set(v, (town.cu.hits.get(v) || 0) + 1);
  if (id) { town.cu.alive.delete(id); town.cu.crooks.delete(id); town.cu.out.add(id); }
  const txt = id ? `🗳️ ${nm} โดนจับ... ${was ? 'เป็นคนร้ายจริง! 🎉' : 'เป็นชาวเมืองบริสุทธิ์ 😱'}` : '🗳️ คะแนนเท่ากันหรือไม่มีใครโหวต ไม่มีใครโดนจับ';
  feed(txt);
  for (const q of town.cu.all) { const o = online.get(q); if (o) send(o, { t: 'cureveal', txt, crook: was ? 1 : 0 }); }
  const w = CUL.winner(town.cu.crooks, town.cu.stolen, town.cu.round, true, town.cu.test ? 99 : town.cu.alive.size);
  if (w) return cuEnd(w);
  cuRound(t);
}
function cuEnd(w) {
  const was = town.cu; town.cu = null; let fin = null;
  if (w) {
    const day = town.dayKey(), names = [...was.allCrooks].map(id => online.get(id)?.name || '?').join(', ');
    for (const id of was.all) {
      const o = online.get(id); if (!o) continue;   // left mid-game: no prize
      const crook = was.allCrooks.has(id), won = (w === 'crook') === crook, v = CUL.prize(crook, won, was.did.has(id), was.hits.get(id) || 0, o.cul?.day === day);
      o.cul = { ...(o.cul || {}), g: (o.cul?.g || 0) + 1, w: (o.cul?.w || 0) + (won ? 1 : 0), ...(v ? { day } : {}) }; o.sd = true; town.dirty = true;
      if (v) sysMail(o, `🕵️ ใครคือคนร้าย: ${won ? 'ฝั่งคุณชนะ! 🎉' : 'ฝั่งคุณแพ้'}\n\nคนร้ายคือ ${names}\nรางวัล ${money(v)}`, { money: v });
    }
    const txt = w === 'town' ? `🎉 ชาวเมืองชนะ! จับคนร้ายได้ครบ: ${names}` : `🤫 คนร้ายชนะ! ${names} รอดไปได้ (ขโมย 💎 ${was.stolen})`;
    feed(txt); fin = { w, txt };
  }
  for (const o of online.values()) send(o, { t: 'cu', ph: 'off', ...(fin && was.all.has(o.id) ? { fin: { ...fin, mine: was.allCrooks.has(o.id) ? 'crook' : 'town' } } : {}) });
}
function cuTick() {
  const t = now();
  if (!town.cu) {
    const th = new Date(t + 7 * 3600e3), key = town.dayKey();
    if (CUR.days.includes(th.getUTCDay()) && th.getUTCHours() === CUR.hour && th.getUTCMinutes() < 5 && cuKey !== key && !evBusy('cu')) { cuKey = key; cuStart(false); }
    return;
  }
  if (town.cu.ph === 'warn') { if (t >= town.cu.end) cuBegin(t); else if (t % 3000 < 500) cuSendAll(); return; }
  for (const id of [...town.cu.alive]) { const o = online.get(id); if (!o?.ws) { town.cu.alive.delete(id); town.cu.crooks.delete(id); town.cu.all.delete(id); } }   // left the game
  const w0 = CUL.winner(town.cu.crooks, town.cu.stolen, town.cu.round, false, town.cu.test ? 99 : town.cu.alive.size); if (w0) return cuEnd(w0);
  if (town.cu.ph === 'play') {
    for (const id of town.cu.alive) {
      const o = online.get(id); if (areaId(o) !== 'town' || D.roomAt(o.x, o.y)) bringOut(o);
      for (const c of town.cu.clues) if (!c.got.has(id) && Math.hypot(o.x - c.x, o.y - c.y) < CUR.reach) cuClue(o, c);
      if (!town.cu.crooks.has(id)) continue;
      const s = town.cu.still.get(id);
      if (!s || s.x !== o.x || s.y !== o.y) town.cu.still.set(id, { x: o.x, y: o.y, t });
      else if (t - s.t >= CUR.still) { const g = town.cu.gems.find(g => !g.gone && Math.hypot(o.x - g.x, o.y - g.y) < CUR.reach); if (g) { s.t = t; cuSteal(o, g); if (!town.cu) return; } }
    }
    if (t >= town.cu.end) { town.cu.ph = 'vote'; town.cu.end = t + CUR.vote; feed(`🗳️ หมดเวลารอบ ${town.cu.round}! โหวตจับคนร้าย 30 วินาที`); cuSendAll(); return; }
  } else if (town.cu.ph === 'vote' && t >= town.cu.end) return cuVoteEnd(t);
  if (t % 3000 < 500) cuSendAll();
}
setInterval(() => { try { if (online.size || town.cu) cuTick(); } catch (e) { console.error('cuTick', e); } }, 500).unref?.();

return {
  cuEnd, cuSendAll, cuStart, cuState, sameDim,
};
};
