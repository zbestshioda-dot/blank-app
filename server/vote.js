'use strict';
// 🗳️ mayor election rules: who may vote and how votes are counted (one vote per device, real players only)
const K = { minDays: 7, minPlay: 60, perIp: 3 };   // perIp: votes that count from one network (a home's wifi = a family; the device id alone can be faked)   // account at least 7 days old · at least 60 minutes of real play (moving around)

// why this account can't vote ('' = can vote)
function whyNot(acc, t) {
  if (!acc) return 'ไม่พบบัญชี';
  if (acc.created && t - acc.created < K.minDays * 864e5) return `บัญชีต้องสมัครมาแล้วเกิน ${K.minDays} วันจึงโหวตได้`;
  if ((acc.playMin || 0) < K.minPlay) return `ต้องเล่นจริงรวมอย่างน้อย ${K.minPlay} นาทีจึงโหวตได้`;
  if (!(acc.devs || []).length) return 'ยืนยันเครื่องไม่ได้ ลองเข้าเกมใหม่อีกครั้ง';
  return '';
}

// c: { cand: { v: { voter: time } } } → { cand: votes that count }. Earliest vote per device wins; votes from the
// candidate's own device(s) don't count; accounts that no longer qualify are dropped.
function count(c, getAcc, t) {
  const out = {}, used = new Set(), ipN = new Map(), all = [];
  for (const [l, x] of Object.entries(c)) { out[l] = 0; for (const [v, at] of Object.entries(x.v || {})) all.push({ l, v, at: +at || 0 }); }
  all.sort((p, q) => p.at - q.at);
  for (const { l, v } of all) {
    const acc = getAcc(v); if (whyNot(acc, t)) continue;
    const devs = acc.devs, own = getAcc(l)?.devs || [];
    if (devs.some(d => used.has(d) || own.includes(d))) continue;
    const ips = (acc.ips || []).slice(-3); if (ips.some(i => (ipN.get(i) || 0) >= K.perIp)) continue;
    devs.forEach(d => used.add(d)); ips.forEach(i => ipN.set(i, (ipN.get(i) || 0) + 1)); out[l]++;
  }
  return out;
}

// would a new vote from acc for cand count? ('' = yes)
function voteBlock(c, cand, acc, getAcc, t) {
  const w = whyNot(acc, t); if (w) return w;
  if ((getAcc(cand)?.devs || []).some(d => acc.devs.includes(d))) return 'โหวตจากเครื่องเดียวกับผู้สมัครไม่ได้';
  for (const x of Object.values(c)) for (const v of Object.keys(x.v || {})) {
    const o = getAcc(v); if (o && o !== acc && !whyNot(o, t) && (o.devs || []).some(d => acc.devs.includes(d))) return 'เครื่องนี้มีบัญชีอื่นโหวตไปแล้วในรอบนี้ (1 เครื่อง 1 เสียง)';
  }
  const ips = (acc.ips || []).slice(-3), n = new Map();
  for (const x of Object.values(c)) for (const v of Object.keys(x.v || {})) {
    const o = getAcc(v); if (!o || o === acc || whyNot(o, t)) continue;
    for (const i of (o.ips || []).slice(-3)) if (ips.includes(i)) n.set(i, (n.get(i) || 0) + 1);
  }
  if ([...n.values()].some(k => k >= K.perIp)) return 'เครือข่ายนี้โหวตครบจำนวนแล้ว (สูงสุด 3 เสียงต่อเน็ตบ้าน)';
  return '';
}
module.exports = { K, whyNot, count, voteBlock };
