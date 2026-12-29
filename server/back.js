'use strict';
// 🌅 coming back (28 Dec, user ask: old players should come in every day): what a missed day costs, the welcome gift after a long time away, what waits next and what the phone says at 19:00.
// Plain functions, no names or logins leave them. Design: docs/design/come_back.md · page = public/backview.js · test: back.test.js
const S3 = require('./season3'), W = require('./townweek'), MEET = require('./meet'), PLOT = require('./plot'), HENS = require('./hens');
const DAY = 864e5, TH = 7 * 36e5, dayN = t => Math.floor((t + TH) / DAY), dayOf = k => k ? Math.round(Date.parse(k) / DAY) : null, midnight = t => (dayN(t) + 1) * DAY - TH;
const KEEP = 7, AWAY = 7, AGAIN = 30, WITHIN = 7, GIFT = [[1000, 5], [1500, 5], [2500, 10]];   // [LC, diamonds] on the first three days back
// days since the last login (0 = today, null = never)
const gap = (a, t) => a.lastLogin ? dayN(t) - dayOf(a.lastLogin) : null;
// one missed day is forgiven, once in seven days: the row of days goes on
const canKeep = (a, t) => (a.loginStreak || 0) >= 2 && !(a.gr && dayN(t) - a.gr < KEEP);
function streak(a, t) {   // (seen yesterday = played on past midnight without a new login: that day counts too)
  const g = gap(a, t); if (g === 1 || g > 1 && (a.seen || []).includes(dayN(t) - 1)) return { n: (a.loginStreak || 0) + 1 };
  if (g === 2 && canKeep(a, t)) { a.gr = dayN(t); return { n: a.loginStreak + 1, saved: 1 }; }
  return { n: 1 };
}
const giftDue = (a, t) => gap(a, t) >= AWAY && !(a.bk && dayN(t) - a.bk.d < AGAIN);
const giftOn = (a, t) => !!a.bk && a.bk.n < GIFT.length && dayN(t) - a.bk.d < WITHIN;   // the days need not be in a row
// a new day has begun for this player (call before lastLogin is written): the welcome gift of today, or null
function gift(a, t) {
  if (giftDue(a, t)) a.bk = { d: dayN(t), n: 0 }; else if (!giftOn(a, t)) return null;
  const n = a.bk.n, [lc, gems] = GIFT[n]; a.bk = { ...a.bk, n: n + 1 };
  return { n: n + 1, of: GIFT.length, lc, gems, next: GIFT[n + 1] || null };
}
// the main story: 'open' = something new to read, 'wait' = the next part comes at midnight, '' = neither
function story(a, t, on) {
  const s = a.s3 || {}, d = dayN(t), s2 = a.s2;
  if (on && s2?.done) { if ((s.ch || 0) >= S3.CH.length) return d <= (s.rd ?? -1) ? ['wait', 'ride'] : ['open', 'ride']; return S3.locked({ st: 0, ch: 0, ...s }, d) ? ['wait', 'story'] : ['open', 'story', S3.CH[s.ch || 0].ch]; }
  if (s2 && !s2.done) return dayOf(s2.dDay) === d ? ['wait', 'letter'] : ['open', 'letter'];
  return ['', ''];
}
// what waits next, soonest first: three things at most and the pay of the next day. o = { t, s3: season 3 is open, week: the story of the week, pay: { n, g, big } }
function soon(a, o) {
  const t = o.t, mid = midnight(t), L = [], e = a.brd?.egg, n = a.nb?.egg, [st, k] = story(a, t, o.s3), c = o.week;
  if (e && e.t > t) L.push({ k: 'egg', at: e.t }); if (n && !n.h && n.at > t) L.push({ k: 'egg', at: n.at, n: n.n || '' });
  if (st === 'wait') L.push({ k, at: mid });
  if (a.apm?.f && !MEET.due(a.apm, dayN(t))) L.push({ k: 'meet', at: a.apm.d * DAY - TH, n: o.nm?.(a.apm.f) || '', w: MEET.MEETS[a.apm.f]?.w || '' });
  if (a.hen) { const at = HENS.dawn(t); if (a.hen.fed && HENS.hday(t) <= a.hen.fed) L.push({ k: 'hen', at }); else if (a.hen.j.some(j => j && HENS.hday(t) <= j[1])) L.push({ k: 'jar', at }); }   // 🐔 five in the morning
  if (o.pot > t) L.push({ k: 'pot', at: o.pot });   // 🍲 I put something into the pot of tonight
  if (a.pl && PLOT.locked(a.pl, dayN(t))) L.push({ k: 'plot', at: mid });
  if (c) { const T = W.times(c.from); if (t < c.from) L.push({ k: 'week', at: c.from }); else if (t < T.vote) L.push({ k: 'vote', at: T.vote }); else if (!c.open && t < T.party) L.push({ k: 'party', at: T.party, n: o.where || '' });
    const act = (o.acts || []).map(d => c.from + d * DAY).find(x => x > t); if (act && c.goal && !c.open) L.push({ k: 'act', at: act, n: o.story || '' }); }   // the next scene of the story
  const g = giftOn(a, t) ? GIFT[a.bk.n] : null, p = o.pay;
  return [...L.sort((x, y) => x.at - y.at || (y.k === 'meet') - (x.k === 'meet')).slice(0, 3), { k: g ? 'gift' : 'pay', at: mid, n: p.n + (g ? g[0] : 0), g: p.g + (g ? g[1] : 0), ...(p.big ? { big: 1 } : {}) }].sort((x, y) => x.at - y.at);
}
// one line for the phone of somebody who has not come in today: the real thing that waits, never just "come back". o = { t, s3, week, story: its name, login }
function nudge(a, o) {
  const t = o.t, g = gap(a, t), lc = n => n.toLocaleString('en-US'), c = o.week; if (!(g >= 1)) return null;
  if (g === 2 && canKeep(a, t)) return { t: `🔥 ${a.loginStreak} วันติดกันยังไม่หาย`, b: 'เข้าเมืองก่อนเที่ยงคืนนี้ นับต่อให้เลย' };
  if (g === 7 || g === 14 || g === 30) return giftDue(a, t) ? { t: '🎁 ของต้อนรับกลับเมืองรออยู่', b: `เข้ามารับ ${lc(GIFT[0][0])} LC กับ ${GIFT[0][1]} เพชร แล้วรับต่ออีก 2 วัน` } : null;
  if (g <= 7 && MEET.due(a.apm, dayN(t))) { const q = MEET.MEETS[a.apm.f], n = o.nm?.(a.apm.f) || 'เพื่อน'; return { t: `📅 ${n}รออยู่ที่จุดนัด`, b: `นัด${q.w}ไว้วันนี้ มาเมื่อไรก็ได้ รออยู่ทั้งวัน` }; }   // 📅 somebody of the town waits for exactly this player
  if (o.n3 && !o.n3.got.includes(o.n3.day)) { const r = o.n3.rw[o.n3.day]; return { t: `🎁 ของขวัญวันที่ ${o.n3.day + 1} รออยู่`, b: `เข้าเมืองก่อนเที่ยงคืนนี้ รับ ${lc(r.money)} LC กับ ${r.gems} เพชร` }; }   // 🌱 a newcomer's first three days
  if (g > 3) return null;
  if (a.pl && !a.pl.n && a.pl.d && !PLOT.over(a.pl) && !PLOT.locked(a.pl, dayN(t))) return { t: `🃏 แผนซ้อนแผน ตอนที่ ${a.pl.d + 1} เปิดแล้ว`, b: PLOT.PARTS[a.pl.d - 1].z };
  if (giftOn(a, t)) return { t: `🎁 ของต้อนรับวันที่ ${a.bk.n + 1} รออยู่`, b: `เข้าเมืองวันนี้รับ ${lc(GIFT[a.bk.n][0])} LC กับ ${GIFT[a.bk.n][1]} เพชร` };
  if (c?.goal) {
    const T = W.times(c.from); if (dayN(t) === dayN(T.party) && !c.open && W.part(c) >= W.EASY || c.open && t < c.open + 40 * 6e4) return { t: `🏮 คืนนี้งานเปิด "${o.story}"`, b: `เจอกันที่${o.where || 'ลานน้ำพุ'} มีของแจกคนละชิ้น` };
    const n = (o.acts || []).indexOf(dayN(t) - dayN(c.from)); if (n > 0 && a.wkS?.id === c.id) return { t: `🎬 "${o.story}" มีตอนใหม่`, b: 'อ่านไม่ถึงนาที แล้วทายกันว่าใคร' };
    if (t >= T.vote && t < T.shut && a.wkS?.id === c.id && a.wkS.r && c.vote[o.login] === undefined) return { t: `🗳️ "${o.story}" รอเสียงของคุณ`, b: 'โหวตได้ถึงวันศุกร์ เข้ามาเลือกก่อนปิดนะ' };
  }
  const [st, k, no] = story(a, t, o.s3);
  if (st === 'open') return k === 'letter' ? { t: '💌 มีจดหมายจากชาวเมืองรออ่าน', b: 'วันละ 1 ฉบับ อ่านแล้วเรื่องเดินต่อ' } : k === 'ride' ? { t: '🚌 รถสาย 99 เที่ยวของวันนี้มาแล้ว', b: 'ขึ้นได้วันละ 1 เที่ยว' } : { t: Number.isInteger(no) ? `📖 บทที่ ${no} เปิดให้อ่านแล้ว` : '📖 บทพิเศษเปิดให้อ่านแล้ว', b: 'เรื่องของรถสาย 99 รอคุณอยู่' };
  return null;
}
// numbers for God → 📊: how many got each day of the welcome gift, whose row was saved in the last 30 days, who lets the phone tell them
function stats(P, t) {
  const S = { gift: GIFT.map(() => 0), saved: 0, push: 0 };
  for (const a of P) { for (let i = 0; i < (a.bk?.n || 0); i++) S.gift[i]++; if (a.gr && dayN(t) - a.gr < 30) S.saved++; if (a.push?.length) S.push++; }
  return S;
}
module.exports = { GIFT, KEEP, AWAY, AGAIN, WITHIN, dayN, midnight, gap, streak, gift, giftDue, giftOn, story, soon, nudge, stats };
