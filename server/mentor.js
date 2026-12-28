'use strict';
// 🤝 a helper for a newcomer, step 1 (design: docs/design/mentor.md): somebody who came with a friend's code and that friend share a book of 7 things for 7 days; 5 of them = done.
// Rules only; what the town does with them = town_mentor.js. a.mtee (newcomer) = { o: who helps, t: began, s: { thing: when }, p: { half done }, end, ok }  ·  a.mtor (helper) = { of: whose helper now, n: books finished, off, lamp }
// No LC and no gems anywhere in here (user-set: the town has too much money already).
const H = 3600e3, K = { newH: 72, days: 7, oldDays: 7, oldMin: 300, need: 5, playMin: 30, near: 8, win: 5 * 60e3, away: 48 * H, fish: 2 };
const SLOTS = ['hi', 'job', 'home', 'visit', 'fish', 'ride', 'pray'], MEET = ['fish', 'ride', 'pray'];   // MEET: side by side only. Four can be done apart, so a finished book has met at least once
const SOLO = { task: 'job', hplace: 'home' };   // event of nxEv → what the newcomer does alone
// 💌 ready-made words only: two people who may not know each other, some of them children
const TRIPS = ['ไปตกปลาด้วยกันไหม', 'ไปสวนสนุกกันไหม เครื่องเล่นฟรี', 'ไปไหว้พระที่วัดด้วยกันไหม'];
const SAY = { m: ['ยินดีต้อนรับสู่เมือง มีอะไรถามได้เลย', ...TRIPS, 'เก่งมาก ทำได้ดีเลย', 'วันนี้ไม่ว่าง ไว้เจอกันพรุ่งนี้นะ'], t: ['สวัสดี ฝากตัวด้วยนะ', ...TRIPS, 'ขอบคุณที่ช่วยนะ', 'วันนี้ไม่ว่าง ไว้เจอกันพรุ่งนี้นะ'] };
const open = a => !!a?.mtee && !a.mtee.end, count = a => Object.keys(a.mtee?.s || {}).length;
// why somebody can't help a newcomer now ('' = can)
function whyNot(o, t) {
  if (!o || o.guest || o.ban) return 'gone';
  if (open(o) || t - (o.created || 0) < K.oldDays * 24 * H) return 'young';
  if ((o.playMin || 0) < K.oldMin) return 'play';
  if (o.mtor?.off) return 'off';
  return o.mtor?.of ? 'busy' : '';
}
const isNew = (a, t) => !a.guest && !a.mtee && t - (a.created || 0) < K.newH * H;   // once per account, for good
function start(a, o, ka, ko, t) {
  if (a === o || !isNew(a, t) || whyNot(o, t)) return false;
  a.mtee = { o: ko, t, s: {}, p: {} }; o.mtor = { ...(o.mtor || {}), of: ka }; return true;
}
const put = (a, k, t) => { if (a.mtee.s[k]) return ''; a.mtee.s[k] = t; delete a.mtee.p[k]; return k; };
// what one of the two just did. a = the newcomer, who = 't' (the newcomer) or 'm' (the helper), near = the other one stands close by. Gives the thing that got finished, '+' = one step of it, '' = nothing
function did(a, who, ev, near, t) {
  if (!open(a)) return '';
  if (SOLO[ev]) return who === 't' ? put(a, SOLO[ev], t) : '';
  const s = a.mtee.s, p = a.mtee.p, i = who === 't' ? 0 : 1, k = ev === 'q.fish' ? 'fish' : ev;
  if (k === 'hi') { if (s.hi) return ''; p.hi ||= [0, 0]; if (p.hi[i]) return ''; p.hi[i] = 1; return p.hi[1 - i] ? put(a, 'hi', t) : '+'; }
  if (k === 'visit') return who === 'm' ? put(a, 'visit', t) : '';
  if (!MEET.includes(k) || s[k] || !near) return '';
  p[k] ||= [0, 0];
  if (k === 'fish') { if (p.fish[i] >= K.fish) return ''; p.fish[i]++; return p.fish[1 - i] >= K.fish && p.fish[i] >= K.fish ? put(a, 'fish', t) : '+'; }
  p[k][i] = t; return t - p[k][1 - i] <= K.win ? put(a, k, t) : '+';
}
const full = a => open(a) && count(a) >= K.need && (a.playMin || 0) >= K.playMin;   // 30 minutes of real play as well: empty accounts bring nothing
const over = (a, t) => open(a) && t - a.mtee.t >= K.days * 24 * H;
// the pair parts. ok = the book is finished
function close(a, o, t, ok) {
  if (!open(a)) return false; a.mtee.end = t; if (ok) a.mtee.ok = 1; a.mtee.p = {};
  if (o?.mtor) { o.mtor.of = ''; if (ok) o.mtor.n = (o.mtor.n || 0) + 1; } return true;
}
// 📊 God → วัดผล: how many came with a code, got a helper, finished; and who was still around on day 7: with a book against with a code but no book (the only fair pair to compare)
function stats(list, t) {
  const P = list.filter(a => a.mtee), t0 = Math.min(...P.map(a => a.mtee.t)), n = {}, day = ms => Math.floor((ms + 7 * H) / (24 * H));
  for (const a of P) for (const k of Object.keys(a.mtee.s)) n[k] = (n[k] || 0) + 1;
  const back = L => { const o = L.filter(a => (a.created || 0) > 0 && t - a.created >= 8 * 24 * H); return [o.filter(a => (a.seen || []).some(d => d >= day(a.created) + 6)).length, o.length]; };
  return { n: P.length, on: P.filter(open).length, ok: P.filter(a => a.mtee.ok).length, m: list.filter(a => a.mtor?.n).length, s: SLOTS.map(k => n[k] || 0),
    d7: back(P), d70: back(list.filter(a => a.refBy && !a.mtee && (a.created || 0) >= t0 - K.newH * H)) };
}
module.exports = { K, SLOTS, MEET, SAY, open, count, whyNot, isNew, start, did, full, over, close, stats };
