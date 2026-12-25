'use strict';
// 🏆 weddings of players, treasure cave, contests, rich list, lottery, home prizes: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const CHEF = require('./chef'), D = require('./data'), DG = require('./dungeon'), HM = require('./homes'), LO = require('./lotto'), MR = require('./marry'),
  PHOTO = require('./photo');
module.exports = town => {
const {
  LOTTO, ST, accounts, areaId, aucEnds, byPhone, clamp, earn, feed, festNow, furnOf, gdirty, isAdmin, lk, markMe, money, now, online, paperAdd, send, stat, sysMail,
  toast, weekKey,
} = town;

// 💞 closeness and weddings. Closeness grows for two friends (each has the other's number) who are near each other online.
// One wedding at a time: the proposer's ring is used when the other says yes; both must reach the arch in the temple in 15 min.
const WED = { come: 15 * 60e3, rite: 60e3, ask: 120e3 };
const wedView = a => ({ t: 'wedinfo', rings: D.RINGS, ring: a.ring || null, need: MR.BOND_NEED, day: MR.BOND_DAY,
  spouse: a.spouse ? { name: a.spouse.name, ring: a.spouse.ring, since: a.spouse.since, lp: a.spouse.lp || 0, f: town.faceOf(accounts.get(a.spouse.login)), id: accounts.get(a.spouse.login)?.ws ? accounts.get(a.spouse.login).id : 0, book: MR.familyBook(a, accounts.get(a.spouse.login), town.dayKey()), on: !!accounts.get(a.spouse.login)?.ws, tier: MR.tier(a.spouse.lp || 0), wn: a.spouse.wl?.w === weekKey() ? a.spouse.wl.n : 0, today: a.spouse.ld === town.dayKey() ? a.spouse.ln : 0, near: spouseNear(a) } : null,
  top: coupleTop(), loveDay: MR.LOVE_DAY, tiers: MR.TIERS, end: aucEnds(),
  list: (a.contacts || []).map(c => byPhone.get(c.p)).filter(b => b && b !== a && town.friendOf(b, a)).map(b => [b, MR.bond(a, b)]).sort((x, y) => y[1] - x[1]).slice(0, 20).map(([b, v]) => ({ id: b.ws ? b.id : 0, n: b.name, v, mut: 1, sp: b.spouse ? 1 : 0, f: town.faceOf(b) })),
  wed: town.wed ? { an: town.wed.an, bn: town.wed.bn, fa: town.faceOf(accounts.get(town.wed.a)), fb: town.faceOf(accounts.get(town.wed.b)), began: town.wed.began, until: town.wed.until, me: town.wed.a === lk(a) || town.wed.b === lk(a) ? 1 : 0 } : null });
// 🗝️ treasure cave: the run lives on the account (a.dg) so a reconnect picks it up again
const DGC = D.DUNGEON;
const dgLeft = a => DGC.perDay - (a.dgd?.d === town.dayKey() ? a.dgd.n : 0);
let dgTopC = { t: 0, v: [] };   // the rankings scan every account: recount at most every 30 s
function dgTop(wk = weekKey()) { if (now() - dgTopC.t < 30e3) return dgTopC.v; dgTopC = { t: now(), v: dgTopRaw(wk) }; return dgTopC.v; }
function dgTopRaw(wk) { return [...accounts.values()].filter(a => a.dgw?.w === wk && a.dgw.f > 0).sort((x, y) => y.dgw.f - x.dgw.f).slice(0, 5).map(a => ({ n: a.name, f: a.dgw.f })); }
const dgView = a => ({ t: 'dg', g: a.dg ? DG.view(a.dg) : null, res: a.dgRes || null, left: dgLeft(a), torch: a.dgTorch || 0, coin: a.dgc || 0, pot: a.dgPot || 0, charm: a.dgCharm || 0,
  best: a.dgBest || 0, top: dgTop(), furn: Object.entries(D.FURNITURE).filter(([, f]) => f.dgc).map(([k, f]) => ({ k, n: f.name, spr: f.spr, c: f.dgc, has: furnOf(a).includes(k) })), ticket: DGC.ticket, perDay: DGC.perDay, shop: DGC.shop, relics: DG.RELICS, hint: DG.HINT, prize: DGC.prize });
function dgFinish(a) {
  const g = a.dg, p = DG.payout(g), fl = g.f - 1;   // the deepest floor cleared, the same whether you left or died
  if (p.money) { a.ledCtx = '🗝️ ถ้ำสมบัติ'; earn(a, p.money, true); a.ledCtx = null; }
  if (p.shard) town.addItem(a, 'gshard', p.shard); if (p.crystal) town.addItem(a, 'crystal', p.crystal); if (p.coin) a.dgc = (a.dgc || 0) + p.coin;
  a.dgBest = Math.max(a.dgBest || 0, fl); const wk = weekKey();
  if (a.dgw?.w !== wk) { dgTick(); a.dgw = { w: wk, f: 0 }; } a.dgw.f = Math.max(a.dgw.f, fl);   // pay last week first: a run ending in its first minute must not wipe a prize
  a.dgRes = { over: g.over, f: fl, ...p }; a.dg = null; a.sd = true; town.dirty = true; town.joy(a, 6); stat(a, 'dungeon'); markMe(a);
  if (fl >= 10) feed(`🗝️ ${a.name} ลงถ้ำสมบัติลึกถึงชั้น ${fl}!${g.over === 'out' ? ` ขนสมบัติออกมาได้ ${money(p.money)}` : ''}`);
}
function dgTick() {                            // 🗝️ a finished week: the 3 deepest divers get gems, #1 the title for 7 days
  const wins = DG.weekly([...accounts.values()].filter(a => a.dgw), weekKey()); if (!wins.length) return; town.dirty = true;
  for (const x of wins) {
    x.a.sd = true; sysMail(x.a, `🗝️ ยินดีด้วย! คุณลงถ้ำสมบัติลึกเป็นอันดับ ${x.rank} ของสัปดาห์ (ชั้น ${x.f})${x.rank === 1 ? '\nได้ฉายา 🗝️ นักล่าสมบัติ 7 วัน' : ''}`, { gems: DGC.prize[x.rank - 1] });
    if (x.rank === 1) { x.a.dgKing = now() + 7 * 864e5; if (x.a.ws) markMe(x.a); feed(`🗝️ นักล่าสมบัติประจำสัปดาห์: ${x.a.name} (ชั้น ${x.f})!`); town.sendRoster(); }
  }
}
setInterval(() => { try { dgTick(); } catch (e) { console.error('dgTick', e); } }, 60e3).unref?.();
function cfTick() {                            // 👨‍🍳 a finished week: the 3 chefs with the most ⭐ get gems, #1 the title for 7 days
  const wins = CHEF.weekly([...accounts.values()].filter(a => a.kst && !isAdmin(a)), weekKey()); if (!wins.length) return; town.dirty = true;
  for (const x of wins) {
    x.a.sd = true; sysMail(x.a, `👨‍🍳 ยินดีด้วย! คุณได้ดาวในครัวมากเป็นอันดับ ${x.rank} ของสัปดาห์ (${x.s} ⭐)${x.rank === 1 ? '\nได้ฉายา 👨‍🍳 เชฟประจำสัปดาห์ 7 วัน' : ''}`, { gems: CHEF.PRIZE[x.rank - 1] });
    if (x.rank === 1) { x.a.cfKing = now() + 7 * 864e5; if (x.a.ws) markMe(x.a); feed(`👨‍🍳 เชฟประจำสัปดาห์: ${x.a.name} (${x.s} ⭐)!`); town.sendRoster(); }
  }
}
setInterval(() => { try { cfTick(); } catch (e) { console.error('cfTick', e); } }, 60e3).unref?.();
function phTick() {                            // 📸 a finished week: the 3 photographers with the most ⭐ get gems, #1 the title for 7 days
  const wins = PHOTO.weekly([...accounts.values()].filter(a => a.phst && !isAdmin(a)), weekKey()); if (!wins.length) return; town.dirty = true;
  for (const x of wins) {
    x.a.sd = true; sysMail(x.a, `📸 ยินดีด้วย! คุณได้ดาวถ่ายรูปมากเป็นอันดับ ${x.rank} ของสัปดาห์ (${x.s} ⭐)${x.rank === 1 ? '\nได้ฉายา 📸 ช่างภาพประจำสัปดาห์ 7 วัน' : ''}`, { gems: PHOTO.PRIZE[x.rank - 1] });
    if (x.rank === 1) { x.a.phKing = now() + 7 * 864e5; if (x.a.ws) markMe(x.a); feed(`📸 ช่างภาพประจำสัปดาห์: ${x.a.name} (${x.s} ⭐)!`); town.sendRoster(); }
  }
}
setInterval(() => { try { phTick(); } catch (e) { console.error('phTick', e); } }, 60e3).unref?.();
// 💰 the rich list pays out every week (Monday 00:00): the top 10 on the board get gems by mail, #1 also the title for 7 days.
// The board is the one players see (AI rivals keep their places but get nothing). richWk = the week already paid (saved in __meta).
const RICH = { gems: [100, 60, 40, 15, 15, 15, 15, 15, 15, 15] };
const richBoard = () => [...accounts.values()].filter(a => !isAdmin(a)).map(a => ({ a, w: town.worth(a) })).sort((x, y) => y.w - x.w).slice(0, RICH.gems.length);
function richTick() {
  const wk = weekKey(); if (!town.richWk) { town.richWk = wk; gdirty(); return; } if (town.richWk === wk) return;
  town.richWk = wk; gdirty(); town.dirty = true;
  richBoard().forEach(({ a, w }, i) => {
    if (!a) return;
    a.sd = true; sysMail(a, `💰 ยินดีด้วย! สัปดาห์ที่แล้วคุณติดอันดับเศรษฐีที่ ${i + 1} ของเมือง (ทรัพย์สิน ${money(Math.round(w))})${i === 0 ? '\nได้ฉายา 💰 เศรษฐีอันดับ 1 ของเมือง 7 วัน' : ''}\nขอบคุณที่ปั้นเมืองไปด้วยกันนะ 🙏`, { gems: RICH.gems[i] });
    if (i === 0) { a.richKing = now() + 7 * 864e5; if (a.ws) markMe(a); feed(`💰 เศรษฐีอันดับ 1 ประจำสัปดาห์: ${a.name}!`); town.sendRoster(); }
  });
}
setInterval(() => { try { richTick(); } catch (e) { console.error('richTick', e); } }, 60e3).unref?.();
function spouseNear(a) { const o = a.spouse && accounts.get(a.spouse.login); return !!(o?.ws && a.ws && o.spouse?.login === lk(a) && areaId(o) === areaId(a) && Math.hypot(o.x - a.x, o.y - a.y) <= 6); }
let cpTopC = { t: 0, v: [] };
function coupleTop(wk = weekKey()) { if (now() - cpTopC.t < 30e3) return cpTopC.v; cpTopC = { t: now(), v: coupleTopRaw(wk) }; return cpTopC.v; }
function coupleTopRaw(wk) {          // this week's couples by love gained, each pair once
  const seen = new Set(), out = [];
  for (const a of accounts.values()) { const s = a.spouse; if (!s || s.wl?.w !== wk || !s.wl.n) continue; const k = [lk(a), s.login].sort().join('|'); if (seen.has(k)) continue; seen.add(k); out.push({ an: a.name, bn: s.name, n: s.wl.n, ring: s.ring, fa: town.faceOf(a), fb: town.faceOf(accounts.get(s.login)) }); }
  return out.sort((x, y) => y.n - x.n).slice(0, 5);
}
function coupleTick() {                       // 👑 a finished week: the top 3 couples get gems, #1 the title for 7 days
  const wins = MR.coupleAwards([...accounts.values()].filter(a => a.spouse), weekKey(), l => accounts.get(l)); if (!wins.length) { return; }
  const G = [30, 20, 10]; town.dirty = true;
  for (const x of wins) for (const o of [x.a, x.b]) {
    o.sd = true; sysMail(o, `💞 ยินดีด้วย! คุณกับ${o === x.a ? x.b.name : x.a.name}ได้อันดับ ${x.rank} คู่รักประจำสัปดาห์ (${x.n} 💗)${x.rank === 1 ? '\nได้ฉายา 👑 คู่รักแห่งเมือง 7 วัน' : ''}`, { gems: G[x.rank - 1] });
    if (x.rank === 1) { o.cpKing = now() + 7 * 864e5; if (o.ws) markMe(o); }
  }
  const w1 = wins.find(x => x.rank === 1); if (w1) { feed(`👑 คู่รักแห่งเมืองสัปดาห์นี้: ${w1.a.name} 💞 ${w1.b.name} (${w1.n} 💗)!`); town.sendRoster(); }
}
setInterval(() => { try { coupleTick(); } catch (e) { console.error('coupleTick', e); } }, 60e3).unref?.();
const festLove = () => festNow()?.f.love || 1;   // 💘 Valentine's: friendship and love grow twice as fast (daily caps stay)
function loveTick() {                         // 💗 married and near each other: +1 love every 2 minutes, 30 a day
  const day = town.dayKey(), wk = weekKey(), seen = new Set();
  for (const a of online.values()) {
    if (!a.spouse || !spouseNear(a)) continue; const b = accounts.get(a.spouse.login), k = [lk(a), lk(b)].sort().join('|');
    if (seen.has(k)) continue; seen.add(k);
    const t0 = MR.tier(a.spouse.lp || 0).i; for (let i = festLove(); i > 0; i--) MR.loveAdd(a, b, day, wk); a.sd = b.sd = true; town.dirty = true;
    const t1 = MR.tier(a.spouse.lp).i;
    if (t1 > t0) { for (const o of [a, b]) { markMe(o); toast(o, `💗 ความรักขึ้นขั้น! ตอนนี้เป็น ${MR.tier(o.spouse.lp).name}แล้ว`, '💗'); } feed(`💗 ${a.name} กับ ${b.name} เป็น${MR.tier(a.spouse.lp).name}แล้ว!`); town.sendRoster(); }
  }
}
function bondTick() {
  try { loveTick(); } catch (e) { console.error('loveTick', e); }
  const day = town.dayKey(), seen = new Set();
  for (const a of online.values()) {
    if (!a.ws || !a.phone || !a.contacts?.length) continue;
    for (const c of a.contacts) {
      const b = byPhone.get(c.p); if (!b || b === a || !b.ws || !town.friendOf(b, a)) continue;
      const k = [lk(a), lk(b)].sort().join('|'); if (seen.has(k)) continue; seen.add(k);
      if (areaId(a) !== areaId(b) || Math.hypot(a.x - b.x, a.y - b.y) > 5) continue;
      const before = MR.bond(a, b); let v = 0; for (let i = festLove(); i > 0; i--) v = MR.bondAdd(a, b, day); a.sd = b.sd = true; town.dirty = true;
      if (before < MR.BOND_NEED && v >= MR.BOND_NEED) for (const [x, y] of [[a, b], [b, a]]) toast(x, `💞 คุณกับ${y.name}เป็นเพื่อนสนิทกันแล้ว! ขอแต่งงานได้ที่ซุ้มแต่งงานในวัด`, '💞');
    }
  }
}
setInterval(() => { try { bondTick(); } catch (e) { console.error('bondTick', e); } }, 120e3).unref?.();
function wedTick() {
  if (!town.wed) return; const t = now(), A = accounts.get(town.wed.a), B = accounts.get(town.wed.b);
  if (!A || !B) { town.wed = null; return; }
  if (!town.wed.began) {
    if (t > town.wed.until) { if (!A.ring) A.ring = town.wed.ring; A.sd = true; town.dirty = true; if (A.ws) markMe(A); feed(`💒 งานแต่งของ ${town.wed.an} กับ ${town.wed.bn} ยกเลิก (มาไม่ทันเวลา) แหวนคืนเจ้าของแล้ว`); town.wed = null; return; }
    const S = ST.wedding, at = o => o.ws && areaId(o) === 'temple' && Math.hypot(o.x - S.x, o.y - S.y) <= 3.2;
    if (at(A) && at(B)) { town.wed.began = t; feed(`💒 พิธีแต่งงานของ ${town.wed.an} กับ ${town.wed.bn} เริ่มแล้วที่วัด! ไปกด 🎉 อวยพรที่ซุ้มแต่งงาน รับขนมแต่งงาน`); }
    return;
  }
  if (t - town.wed.began < WED.rite) return;
  MR.marry(A, B, town.wed.ring, t); A.sd = B.sd = true; town.dirty = true;
  for (const o of [A, B]) if (o.ws) { markMe(o); toast(o, `💞 ยินดีด้วย! คุณกับ${o === A ? town.wed.bn : town.wed.an}แต่งงานกันแล้ว`, '💒'); }
  for (const o of online.values()) send(o, { t: 'fw', k: town.wed.ring === 'diamond' ? 'l' : 'm', n: `${town.wed.an} 💞 ${town.wed.bn}` });
  paperAdd(`💍 ${town.wed.an} กับ ${town.wed.bn} แต่งงานกันแล้ว`, [town.wed.a, town.wed.b]); feed(`💞 ${town.wed.an} กับ ${town.wed.bn} แต่งงานกันแล้ว! ${D.RINGS[town.wed.ring]?.icon || '💍'}`); town.sendRoster(); town.wed = null;
}
setInterval(() => { try { wedTick(); } catch (e) { console.error('wedTick', e); } }, 2000).unref?.();
const lottoNext = (t = now()) => LO.next(t, D);   // the next draw: [key 'Y-MM-DD' (game date, Buddhist year), real time]
const lottoNum = () => LO.num();
function lottoView(a) {
  const [key, at] = lottoNext(), my = a.lotto?.key === key ? a.lotto.nums : [];
  send(a, { t: 'lotto', key, at, price: LOTTO.price, max: LOTTO.max, prize: { first: LOTTO.first, l3: LOTTO.l3, l2: LOTTO.l2 }, my, last: town.lotto.last, myLast: a.lottoRes || null });
}
function lottoOp(a, m) {
  if (m.op === 'view') return lottoView(a);
  const [key] = lottoNext();
  if (a.lotto?.key !== key) { lottoTick(); a.lotto = { key, nums: [] }; }   // draw (and pay) the old tickets before a new draw's list replaces them
  const L = a.lotto;
  if (m.op === 'buy') {
    let nums = [];
    if (m.num != null) { const n = LO.ticket(m.num); if (!n) return toast(a, 'ใส่เลข 6 หลัก', '🎫', false); nums = [n]; }
    else { const q = clamp(Math.floor(+m.qty) || 1, 1, 50); for (let i = 0; i < q; i++) nums.push(lottoNum()); }
    if (L.nums.length + nums.length > LOTTO.max) return toast(a, `ซื้อได้งวดละไม่เกิน ${LOTTO.max} ใบ`, '🎫', false);
    if (!town.pay(a, nums.length * LOTTO.price)) return;
    L.nums.push(...nums); a.sd = true; stat(a, 'lotto', nums.length);
    toast(a, `ซื้อลอตเตอรี่ ${nums.length} ใบ (${money(nums.length * LOTTO.price)}) ลุ้นงวด ${thDate(key)}`, '🎫');
    return lottoView(a);
  }
}
const thDate = k => LO.thDate(k, !!D.MONTHS);
function lottoTick() {
  const [key] = lottoNext();
  if (!town.lotto.cur) { town.lotto.cur = key; gdirty(); return; }
  if (town.lotto.cur === key) return;
  // the current draw time has passed: draw it
  const k = town.lotto.cur, r = LO.draw(), { first, l3, l2 } = r;
  let winners = 0, firstBy = [];
  for (const a of accounts.values()) {
    if (a.lotto?.key !== k) continue;
    const { won, hits, first: f1 } = LO.check(a.lotto.nums, r); if (f1) firstBy.push(a.name);
    a.lottoRes = { key: k, n: a.lotto.nums.length, won }; a.lotto = null; a.sd = true;
    if (won) { winners++; sysMail(a, `🎫 ยินดีด้วย! ลอตเตอรี่งวด ${thDate(k)} ถูกรางวัล\n${hits.slice(0, 8).join('\n')}${hits.length > 8 ? `\n...อีก ${hits.length - 8} รางวัล` : ''}\nรวม ${money(won)} กดรับเงินได้เลย`, { money: won }); }
    else if (a.ws) toast(a, `ลอตเตอรี่งวด ${thDate(k)} ออกแล้ว: รางวัลที่ 1 ${first} · ไม่ถูกรางวัล เสียดายจัง`, '🎫', false);
  }
  town.lotto.last = { key: k, first, l3, l2, winners, firstBy };
  town.lotto.cur = key; gdirty();
  feed(`🎫 ผลลอตเตอรี่งวด ${thDate(k)} · รางวัลที่ 1: ${first} · 3 ตัวท้าย: ${l3.join(', ')} · 2 ตัวท้าย: ${l2}${firstBy.length ? ` · 🎉 ${firstBy.join(', ')} ถูกรางวัลที่ 1!` : ''}`);
}
setInterval(() => { try { lottoTick(); } catch (e) { console.error('lottoTick', e); } }, 60e3).unref?.();
// 🏡 house contest prizes: any finished week not paid yet (restart-safe: each week is marked paid on the accounts)
function homeTick() {
  const wk = weekKey(), due = [...accounts.values()].filter(a => [a.hl, a.hlp].some(e => e && e.w < wk && e.n > 0 && !e.paid)); if (!due.length) return;
  const wins = HM.awards(due, wk); for (const a of due) a.sd = true; town.dirty = true;
  for (const x of wins) {
    sysMail(x.a, `🏡 ยินดีด้วย! บ้านของคุณได้อันดับ ${x.rank} ประกวดบ้านสวยประจำสัปดาห์ (${x.n} ❤️) รับ ${money(x.prize.money)} + 💎 ชิ้นส่วนเพชร x${x.prize.gshard}${x.rank === 1 ? ' + ฉายา 🏡 บ้านสวยที่สุดในเมือง 7 วัน' : ''}`, { money: x.prize.money, items: { gshard: x.prize.gshard } });
    if (x.rank === 1) { x.a.homeKing = now() + 7 * 864e5; feed(`🏡 บ้านสวยที่สุดในเมืองสัปดาห์นี้: ${x.a.name} (${x.n} ❤️)!`); if (x.a.ws) markMe(x.a); town.sendRoster(); }
  }
}
setInterval(() => { try { homeTick(); } catch (e) { console.error('homeTick', e); } }, 60e3).unref?.();
setTimeout(() => { try { lottoTick(); } catch (e) { console.error('lottoTick', e); } }, 5000);

return {
  DGC, RICH, WED, coupleTop, dgFinish, dgLeft, dgView, lottoNext, lottoOp, spouseNear, wedView,
};
};
