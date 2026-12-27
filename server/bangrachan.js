'use strict';
// 🎬 game 3 (บางระจัน ไฟหลังจอหนัง, folder bangrachan/) as a trial on this site: its page is served at /bangrachan/ and the page tells how far a
// visitor got, without a name, a login or an address. Kept in its own small file `bangrachan.json`, never with the players of Lifetown.
// Shown to admins in God → 📊 วัดผล → บางระจัน (public/goddata.js). What counts as "passed" = bangrachan/docs/GDD.md 10.3.
const fs = require('fs'), path = require('path'), LH = require('./loginhelp');
const DIR = path.join(__dirname, '..', 'bangrachan', 'public'), MAX = 4000, IP_MIN = 40, IP_NEW = 60;   // visitors kept · notes a minute / new visitors a day from one address
const NEXT = ['อยากมาก', 'เฉยๆ', 'ไม่อยาก'], PART = ['ออกศึก', 'สร้างค่าย', 'รวมพล', 'ตีของ', 'เลี้ยงสัตว์', 'เนื้อเรื่อง', 'ไม่มี'], ASK = { next: NEXT, best: PART, dull: PART };
const MARK = /^(d([1-9]|10)|form[23]|pull|craft|build|event|petgrow)$/;
const day = t => Math.floor((t + 7 * 3600e3) / 864e5);   // Thai calendar day
const n = (v, max) => Math.min(max, Math.max(0, Math.round(+v) || 0));

// what the page sends → what is kept (null = not ours). Every field is a number in bounds or one of the ready answers: nothing typed is stored
function clean(m) {
  if (!m || typeof m !== 'object' || !/^[a-f0-9]{16}$/.test(m.id)) return null;
  const q = {}, k = {}; for (const a in ASK) if (ASK[a].includes(m.ask?.[a])) q[a] = m.ask[a];
  if (m.mark && typeof m.mark === 'object') for (const x of Object.keys(m.mark).slice(0, 80)) if (MARK.test(x)) k[x] = Math.min(9999, Math.max(0, +m.mark[x] || 0));
  return { sec: n(m.sec, 3e6), first: n(m.first, 86400), stage: n(m.stage, 10), hall: n(m.hall, 30), lose: n(m.lose, 1e5), auto: n(m.auto, 1e5), fight: n(m.fight, 1e5), mark: k, ask: q };
}
function put(all, id, c, t) {
  const d = day(t), e = all[id] || (all[id] = { days: [] }); if (!e.days.includes(d)) { e.days.push(d); if (e.days.length > 60) e.days.splice(1, 1); }   // (the first day is always kept)
  const best = Math.max(e.stage || 0, c.stage), sec = Math.max(e.sec || 0, c.sec);   // starting over never takes back how far they had come
  Object.assign(e, c, { stage: best, sec, first: Math.max(e.first || 0, sec === c.sec ? c.first : 0), mark: { ...c.mark, ...e.mark }, ask: { ...e.ask, ...c.ask }, t });
  const ids = Object.keys(all); if (ids.length > MAX) delete all[ids.reduce((a, b) => all[a].t < all[b].t ? a : b)];
}
// a problem written in the game → one entry of the bug list admins already read (clean = the server's text cleaner); null = too short
function bug(m, clean, ua, t) {
  const text = clean(m?.text, 500), contact = clean(m?.contact, 80), err = clean(m?.err, 160), scr = /^\d{2,5}x\d{2,5}$/.test(m?.scr) ? m.scr : '-'; if (text.length < 5) return null;
  return { t, by: '🎬 บางระจัน', login: '', text: `🎬 ${text} · ชนะแล้ว ${n(m.stage, 10)} ด่าน ศาลา ${n(m.hall, 30)} จอ ${scr}${contact ? ' · ติดต่อกลับ: ' + contact : ''}${err ? ' · error: ' + err : ''}`, where: 'เกมบางระจัน', ua: clean(ua, 160) };
}
const med = L => { if (!L.length) return null; const s = [...L].sort((a, b) => a - b); return s[s.length >> 1]; };
// the four questions of GDD 10.3: k of m people, target in %; ok: 1 passed, 0 not, null = fewer than ten people whose answer is known
function sum(all, t) {
  const d = day(t), V = Object.values(all), P = V.filter(e => e.sec >= 30), rule = (name, L, hit, pc, over) => { const k = L.filter(hit).length, m = L.length, r = m ? k / m * 100 : 0; return { name, k, m, pc, ok: m < 10 ? null : (over ? r > pc : r >= pc) ? 1 : 0 }; };
  const back = x => P.filter(e => d > e.days[0] + x || e.days.includes(e.days[0] + x)), tally = q => PART.map(x => [x, P.filter(e => e.ask[q] === x).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  return { seen: V.length, played: P.length, today: P.filter(e => e.days.includes(d)).length, min: med(P.map(e => Math.round(e.sec / 6) / 10)), first: med(P.map(e => Math.round(e.first / 6) / 10)),
    rules: [rule('เล่นครั้งแรกเกิน 15 นาที', P.filter(e => e.first >= 900 || t - e.t > 20 * 60e3), e => e.first >= 900, 70), rule('กลับมาวันที่ 2', back(1), e => e.days.includes(e.days[0] + 1), 50),
      rule('กลับมาวันที่ 3', back(2), e => e.days.includes(e.days[0] + 2), 40), rule('ตอบว่าอยากเล่นบทต่อไปมาก', P.filter(e => e.ask.next), e => e.ask.next === NEXT[0], 50, 1)],
    reach: Array.from({ length: 10 }, (_, i) => { const L = P.filter(e => e.stage > i), gone = P.filter(e => e.stage === i && t - e.t > 2 * 864e5).length; return [L.length, med(L.map(e => e.mark['d' + (i + 1)]).filter(Boolean)), gone]; }),   // passed stage i+1 · minute (middle) · stopped in front of it, away two days
    lose: med(P.map(e => e.lose)), auto: (f => f ? Math.round(P.reduce((a, e) => a + Math.min(e.auto, e.fight), 0) / f * 100) : null)(P.reduce((a, e) => a + e.fight, 0)), best: tally('best'), dull: tally('dull') };
}

// the live side: one file, read at the first need, written at most every 15 s
module.exports = ({ dir, now, ok, ipOf, report }) => {
  const bugLim = { ip: new Map(), all: [] };
  const file = path.join(dir, 'bangrachan.json'), lim = new Map(); let all = null, timer = null, busy = false;
  const load = () => { if (all) return all; try { all = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch (e) { all = {}; if (e.code !== 'ENOENT') { console.error('[bangrachan] file not read', e.message); try { fs.renameSync(file, file + '.bad'); } catch { } } } return all; };
  const flush = async () => { timer = null; if (busy) return later(); busy = true; try { await fs.promises.writeFile(file + '.tmp', JSON.stringify(all)); await fs.promises.rename(file + '.tmp', file); } catch (e) { console.error('[bangrachan] not saved', e.message); } busy = false; };
  const later = () => { if (!timer) { timer = setTimeout(flush, 15e3); timer.unref?.(); } };
  const allow = (ip, fresh) => { const t = now(), m = Math.floor(t / 6e4), d = day(t); if (lim.size > 5000) lim.clear(); const e = lim.get(ip) || { m, c: 0, d, f: 0 }; if (e.m !== m) { e.m = m; e.c = 0; } if (e.d !== d) { e.d = d; e.f = 0; } lim.set(ip, e); return ++e.c <= IP_MIN && (!fresh || ++e.f <= IP_NEW); };
  return {
    sum: () => sum(load(), now()),
    // the folder a page address belongs to (null = Lifetown's own)
    root: url => url.startsWith('/bangrachan/') ? { dir: DIR, rel: url.slice(11) === '/' ? 'index.html' : url.slice(11) } : null,
    handle: (req, res, url) => {
      if (url === '/bangrachan') { res.writeHead(301, { Location: '/bangrachan/' }); res.end(); return true; }
      const isBug = url === '/bangrachan/bug'; if (!isBug && url !== '/bangrachan/stat') return false;
      const end = c => { res.writeHead(c, { 'Cache-Control': 'no-store' }); res.end(); };
      if (req.method !== 'POST' || !ok(req.headers.origin || req.headers.referer)) { end(403); return true; }
      let body = ''; req.on('data', c => { body += c; if (body.length > 4096) req.destroy(); });
      req.on('end', () => { let m; try { m = JSON.parse(body); } catch { return end(400); }
        if (isBug) { const e = bug(m, report.clean, req.headers['user-agent'], now()); if (!e) return end(400); if (!LH.allow(bugLim, ipOf(req), now())) return end(429); report.add(e); return end(204); }
        const c = clean(m); if (!c) return end(400); if (!allow(ipOf(req), !load()[m.id])) return end(429); put(all, m.id, c, now()); later(); end(204); });
      return true;
    },
  };
};
Object.assign(module.exports, { clean, bug, put, sum, day, MAX });
