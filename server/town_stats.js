'use strict';
// 📈 who plays when and what they use (admin numbers): what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const ACQ = require('./acquisition'), BACK = require('./back'), D = require('./data'), ECO = require('./ecostat'), GOODS = require('./goodscount'), UG = require('./usage'), MT = require('./mentor'), NBM = require('./newbie'), NX = require('./nextgoal'), OB = require('./onboard'), SEAL = require('./seal'),
  TR = require('./tour');
module.exports = town => {
const {
  NB, REF, ST, accounts, ecoDay, ecoSup, gcLetter, gdirty, hidden, isAdmin, jobXp, listingsTick, lk, lvl, nbDaily, now, online, sysMail,
} = town;

// 📊 which Thai calendar days each player was in town (for the admin stats: active players, retention); last 120 days kept
const dayNum = (t = now()) => Math.floor((t + 7 * 3600e3) / 864e5);
function markSeen(a) {
  if (!a?.login || a.login === '__meta') return;
  const d = dayNum(), L = a.seen || (a.seen = []);
  if (L[L.length - 1] !== d) { L.push(d); if (L.length > 120) L.shift(); a.sd = true; }
}
// 📈 how many real players are online, sampled every 5 minutes, last 14 days (kept with the town data)
function onSample() {
  const n = [...online.values()].filter(o => o.login && !hidden(o) && !isAdmin(o)).length, t = now();
  town.onLog.push([Math.round(t / 1000), n]); const cut = t / 1000 - 14 * 86400; while (town.onLog.length && town.onLog[0][0] < cut) town.onLog.shift(); gdirty();
}
setInterval(() => { try { onSample(); } catch (e) { console.error('onSample', e); } }, 5 * 60e3).unref?.();
function onlineStats() {
  const t7 = now() / 1000 - 7 * 86400, H = Array.from({ length: 24 }, () => ({ s: 0, c: 0, max: 0 })), days = {};
  let top = null;
  for (const [ts, n] of town.onLog) {
    const bk = new Date(ts * 1000 + 7 * 3600e3), h = bk.getUTCHours(), dk = bk.toISOString().slice(0, 10);
    if (!days[dk] || n > days[dk][0]) days[dk] = [n, h, bk.getUTCMinutes()];
    if (ts < t7) continue;
    H[h].s += n; H[h].c++; H[h].max = Math.max(H[h].max, n);
    if (!top || n > top[0]) top = [n, ts];
  }
  return { avg: H.map(x => x.c ? +(x.s / x.c).toFixed(1) : null), max: H.map(x => x.c ? x.max : null), top, days: Object.entries(days).slice(-14), since: town.onLog[0]?.[0] || 0 };
}
// 🧭 what players really do each day: every action counted (uses + how many different players), last 14 days, saved with the town.
// a.lastDid = the last thing someone did, so the stats can show what quitters were doing just before they stopped coming.
const USE_SKIP = new Set(['pn', 'act', 'p', 'ping', 'look', 'info', 'sealsee', 'fbinfo', 'mailread', 'mailget', 'ledger', 'achsync', 'lbnseen', 'afk', 'hc', 'pushsub', 'storylog', 'stockhist', 'refcode', 'lkv', 'homes', 'show', 'frecs', 'god', 'nbev', 'run', 'cal', 'glink', 'login', 'xtra', 'ev7', 'nb.pwa', 'unstick', 'exit', 'enter', 'pic']);
const stKey = st => { if (st.type === 'exit') return null; const sl = String(st.label || st.type).replace(/\s*#?\d+$/, ''); return st.type === 'door' ? '🚪 เข้า' + sl : `${st.icon || '📍'} ${sl}`; };
const TD_K = ['work', 'folk', 'story', 'new', 'try', 'news', 'goal', 'auto', 'soon'];   // ☀️ the cards of the "วันนี้" page (public/today.js)
function useMark(a, m) {
  if (!a.login || isAdmin(a) || typeof m.t !== 'string') return;
  const st = (m.t === 'act' || m.t === 'enter') && ST[m.st];
  const w = m.t === 'pn' && UG.winKey(String(m.k || '').slice(0, 24)), k = w ? w : st ? stKey(st) : m.t === 'act' || USE_SKIP.has(m.t) ? null : m.t === 'td' ? 'td_' + (TD_K.includes(m.k) ? m.k : 'open') : m.td ? null : m.t.slice(0, 20); if (!k || k === '__t' || k in Object.prototype) return;   // (m.td: the "วันนี้" page only loading its lists is nobody using them)
  const d = dayNum(), L = town.useLog[d] || (town.useLog[d] = {}), e = L[k] || (L[k] = [0, []]), l = lk(a);
  if (!L.__t) { L.__t = 1; for (const x of Object.keys(town.useLog)) if (+x < d - 13) delete town.useLog[x]; }   // a new day: drop the oldest
  e[0]++; if (!e[1].includes(l)) e[1].push(l);
  if (!w && a.lastDid !== k) { a.lastDid = k; a.sd = true; }
}
const USE_N = { gacha: '🎱 ตู้กาชา', chat: '💬 แชท', mail: '✉️ จดหมาย', trade_offer: '🤝 แลกของ', req: '🙋 ขอ/ชวนผู้เล่น', ride: '🛵 ขี่รถ', gang: '🏴 แก๊ง', td_open: '☀️ เปิดหน้า วันนี้', td_auto: '☀️ วันนี้ เปิดเองหลังรับโบนัส', td_soon: '☀️ วันนี้ → เปิดแจ้งเตือน', td_work: '☀️ วันนี้ → งาน', td_folk: '☀️ วันนี้ → ชาวเมือง', td_story: '☀️ วันนี้ → เรื่องราว', td_new: '☀️ วันนี้ → ลองของใหม่', td_try: '☀️ วันนี้ → วันนี้ลองอันนี้', td_news: '🆕 ข่าวอัปเดต → ลองเลย', td_goal: '☀️ วันนี้ → เป้าหมายผู้เล่นใหม่', folks: '🏘️ ชาวเมือง', folktalk: '🏘️ คุยชาวเมือง', folkdo: '🏘️ ทำกิจกรรมชาวเมือง', folkgift: '🎁 ให้ของชาวเมือง', folklove: '💘 จีบชาวเมือง', pay: '💎 เติมเงิน', mission: '📜 ภารกิจ', story: '📖 เนื้อเรื่อง', mayor: '🏛️ นายกเมือง', lotto: '🎟️ หวย', idea: '📘 โพสต์ไลฟ์บุ๊ก', hplace: '🛋️ จัดบ้าน', decor: '🛋️ แต่งบ้าน', yfarm: '🌱 สวนหลังบ้าน', minigame: '🎮 มินิเกม', fair: '🎡 งานวัด', pet: '🐶 สัตว์เลี้ยง', order: '🍱 สั่งอาหาร', taxi: '🚕 เรียกแท็กซี่', call: '📞 โทร', crime: '😈 ล้วง/ทำร้าย', auc: '🔨 ประมูล', donate: '🙏 บริจาค', block: '🔇 บล็อก', report: '🚩 รายงาน', homevisit: '🏡 ไปบ้านเพื่อน', coop: '🤝 เควสต์ร่วม', rb: '🏍️ แข่งรถ', quizans: '❓ ตอบควิซ', resign: '👋 ลาออก', ms: '🎬 ฉากเรื่องราว' };
const USE_NAME = k => USE_N[k] || k;
// every system that could show up, so the ones nobody touched are listed too (houses' own doors are left out: too many)
const USE_ALL = () => [...new Set([...Object.keys(USE_N), ...D.STATIONS.filter(x => x.house === undefined).map(stKey).filter(Boolean)])];
function useStats(W) {
  const today = dayNum(), days = Object.keys(town.useLog).map(Number).filter(d => d >= today - 6), tot = {};
  for (const d of days) for (const [k, e] of Object.entries(town.useLog[d])) { if (k === '__t') continue; const t = tot[k] || (tot[k] = [0, new Set()]); t[0] += e[0]; for (const l of e[1]) t[1].add(l); }
  const use = Object.entries(tot).map(([k, [n, u]]) => [USE_NAME(k), u.size, n]).sort((x, y) => y[1] - x[1] || y[2] - x[2]);
  // quitters: played some time in the last 30 days, then nothing for 3+ days
  const Q = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x) && !x.ws && (x.seen || []).some(d => d >= today - 29) && Math.max(...(x.seen || [0])) <= today - 3), last = {};
  for (const x of Q) { const k = USE_NAME(x.lastDid || '?'); last[k] = (last[k] || 0) + 1; }
  const bucket = (f, cuts) => cuts.map(([lo, hi, name]) => [name, Q.filter(x => { const v = f(x); return v >= lo && v <= hi; }).length]);
  const seenK = new Set(Object.keys(tot)), zero = USE_ALL().filter(k => !seenK.has(k)).map(USE_NAME).sort();
  const wk = new Set([...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x) && (x.seen || []).some(d => d >= today - 6)).map(lk)), byType = {};
  for (const x of D.STATIONS) if (x.house === undefined) { const k = stKey(x); if (k) (byType[x.type] ||= new Set()).add(k); }
  return { sys: UG.view(town.useLog, today, wk, t => [...byType[t] || []]), days: days.length, use: use.filter(r => !String(r[0]).startsWith('w:')).slice(0, 60), zero, quitN: Q.length, quitLast: Object.entries(last).sort((x, y) => y[1] - x[1]).slice(0, 12),
    quitDays: bucket(x => (x.seen || []).length || 1, [[1, 1, 'เล่นวันเดียว'], [2, 3, '2–3 วัน'], [4, 7, '4–7 วัน'], [8, 1e9, '8 วันขึ้นไป']]),
    quitMin: bucket(x => x.playMin || 0, [[0, 9, 'ไม่ถึง 10 นาที'], [10, 29, '10–29 นาที'], [30, 119, '30 นาที–2 ชม.'], [120, 599, '2–10 ชม.'], [600, 1e9, '10 ชม. ขึ้นไป']]),
    quitLv: bucket(x => lvl(x), [[1, 2, 'Lv.1–2'], [3, 5, 'Lv.3–5'], [6, 10, 'Lv.6–10'], [11, 1e9, 'Lv.11+']]) };
}
function adminStats() {
  const today = dayNum(), N = 30, d0 = today - N + 1, idx = d => d - d0;
  const S = { d0, today, newN: Array(N).fill(0), active: Array(N).fill(0), d1: Array(N).fill(null), d7: Array(N).fill(null), thb: Array(N).fill(0), payers: Array(N).fill(0) };
  const r1 = Array(N).fill(0), r7 = Array(N).fill(0);
  let total = 0;
  for (const a of accounts.values()) {
    if (!a.login || a.login === '__meta' || isAdmin(a)) continue;
    total++;
    const cd = dayNum(a.created || 0), seen = new Set(a.seen?.length ? a.seen : [cd]);
    if (!a.seen?.length && a.lastLogin) seen.add(dayNum(Date.parse(a.lastLogin + 'T12:00:00+07:00')));   // players from before tracking: their first and last day only
    for (const d of seen) if (d >= d0 && d <= today) S.active[idx(d)]++;
    if (cd < d0 || cd > today) continue;
    S.newN[idx(cd)]++;
    if (seen.has(cd + 1)) r1[idx(cd)]++;
    if (seen.has(cd + 7)) r7[idx(cd)]++;
  }
  S.retention = {};
  for (const [delay, returns] of [[1, r1], [7, r7]]) {
    const { daily, ...summary } = NBM.retention(S.newN, returns, delay);
    S['d' + delay] = daily;
    S.retention['d' + delay] = summary;
  }
  const payDays = Array.from({ length: N }, () => new Set());
  for (const o of Object.values(town.payOrders)) if (o.st === 'paid' && o.paidT) { const d = dayNum(o.paidT); if (d >= d0 && d <= today) { S.thb[idx(d)] += o.thb || 0; payDays[idx(d)].add(o.l); } }
  S.payers = payDays.map(x => x.size);
  // 🌱 where newcomers stop: players who joined in the last 30 days, how many finished each starter step; and who never came back
  { const C = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x) && dayNum(x.created || 0) >= d0 && dayNum(x.created || 0) <= today - 1);
    { const Z = [...accounts.values()].filter(town.sealWho); S.seal = { n: Z.filter(x => x.seal?.t).length, gold: Z.filter(x => x.seal?.t && x.seal.no <= SEAL.GOLD).length, near: Z.filter(x => SEAL.left(x, now())).length }; }
    S.once = C.filter(x => (x.seen?.length || 1) <= 1).length; S.allN = C.length; const Cn = C.filter(x => x.nb); S.nbN = Cn.length; S.nbStep = NB.map((st, i) => Cn.filter(x => (x.nb.p?.[i] || 0) >= st.n).length); S.nbDone = Cn.filter(x => x.nb.done).length; S.nbName = NB.map(st => st.text); }   // only players who got the starter path (added 22/11)
  // 🧭 which systems players actually use: everyone who played in the last 7 days
  { const W = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x) && (x.seen || []).some(d => d >= today - 6));
    const has = f => W.filter(x => { try { return !!f(x); } catch { return false; } }).length;
    S.wN = W.length;
    S.feat = [['มีงานทำ', x => x.career && x.career !== 'none'], ['มีบ้าน', x => x.hown], ['ตกปลาได้', x => Object.keys(x.fishdex || {}).length], ['ปลูกผักในสวน', x => Object.keys(x.ycrops || {}).length],
      ['มีสัตว์เลี้ยง', x => (x.pets || []).length], ['อยู่แก๊ง', x => x.gang], ['แต่งงาน', x => x.spouse], ['สนิทชาวเมือง', x => Object.values(x.folk || {}).some(f => f.p > 0)],
      ['ไปทำบุญวัด', x => x.prayDays], ['มีเพื่อนในโทรศัพท์', x => (x.contacts || []).length], ['เคยเติมเงิน', x => x.paidN]].map(([n, f]) => [n, has(f)]);
    const pm = W.map(x => x.playMin || 0).filter(Boolean).sort((p, q) => p - q); S.playMed = pm.length ? pm[pm.length >> 1] : 0; S.playN = pm.length;
    const dd = W.map(x => (x.seen || []).length).sort((p, q) => p - q); S.daysMed = dd.length ? dd[dd.length >> 1] : 0; }
  const players = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x));
  S.acquisition = ACQ.report(players, town.payOrders, dayNum, today);
  S.clipStats = ACQ.report(players, town.payOrders, dayNum, today, true);
  S.firstTen = NBM.firstTen(players, now());
  S.tour = TR.stats(players);   // 📔
  S.next = NX.stats(players); S.next.ways = OB.picked(players);   // 🪧 🌱
  S.back = BACK.stats(players, now());   // 🌅
  S.ment = MT.stats(players, now());   // 🤝
  S.ftue = NBM.funnel(players, dayNum);   // 🧭 v2 newcomers step by step
  { ecoSup(); const nC = {}, of = [0, 0, 0]; for (const x of players) if ((x.seen || []).some(d => d >= today - 6)) { nC[x.career || 'none'] = (nC[x.career || 'none'] || 0) + 1; if (x.career === 'office') { of[0]++; of[1] += lvl(x); of[2] += jobXp(x.xp?.office || 0).L; } }
    S.eco = ECO.view(town.econLog, nC, c => D.CAREERS[c]?.name || c, of[0] ? of.map((v, i) => i ? +(v / of[0]).toFixed(1) : v) : null); }
  S.goods = GOODS.view(players, x => (x.seen || []).some(d => d >= today - 6), x => town.stalls.get(lk(x)), town.econLog);   // 📦
  S.on = onlineStats(); S.use = useStats(); S.total = total; S.online = [...online.values()].filter(o => !hidden(o) && !isAdmin(o)).length;
  return S;
}
// every minute: count real play (moved in the last 2 minutes) and pay the inviter once the friend reaches REF.needMin
function refTick() {
  const t = now(); if (Math.floor(t / 60e3) % 10 === 0) ecoSup();   // (every 10 minutes)
  for (const a of online.values()) {
    markSeen(a); nbDaily(a); gcLetter(a);
    if (t - (a.lastMoveT || 0) < 120e3) { a.playMin = (a.playMin || 0) + 1; a.sd = true; town.passPt(a); if (a.playMin === 40) town.offerStarter(a, 'play'); if (a.career && a.career !== 'none' && !isAdmin(a)) ECO.minute(ecoDay(), a.career, lvl(a)); }   // ⏱️ active minutes per career (admin: LC per minute)   // 📊 minutes of real play (for the admin stats) · 🎟️ pass points
    town.mtMin(a);   // 🤝
    if (!a.refPend || t - (a.lastMoveT || 0) > 120e3) continue;
    a.actMin = (a.actMin || 0) + 1; a.sd = true;
    if (a.actMin < REF.needMin) continue;
    a.refPend = 0;
    const o = accounts.get(a.refBy) || [...accounts.values()].find(x => lk(x) === a.refBy); if (!o) continue;
    o.refPaid = (o.refPaid || 0) + 1; o.sd = true; town.dirty = true;
    if (o.refPaid <= REF.max) sysMail(o, `🎉 ${a.name} เล่นครบ ${REF.needMin} นาทีแล้ว! รับไข่สัตว์เลี้ยงสุ่ม 1 ใบ และ 💎${REF.gems}`, { eggs: 1, gems: REF.gems });
  }
}
setInterval(() => { try { refTick(); } catch (e) { console.error('refTick', e); } }, 60e3).unref?.();
setInterval(() => { try { listingsTick(); } catch (e) { console.error('listingsTick', e); } }, 60e3).unref?.();

return {
  USE_SKIP, adminStats, dayNum, markSeen, useMark,
};
};
