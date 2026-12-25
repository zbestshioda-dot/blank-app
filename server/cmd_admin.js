'use strict';
// 📝 bug reports, votes, ideas, guards against bots. What the page asks → who does it (how it works: server/cmd.js).
const GD = require('./guard'), RV = require('./review');
module.exports = town => {
  const {
    bugReport, cd, clamp, cleanText, gdirty, grevView, hcSend, ideaOp, ideaView, isAdmin, isMod, lk, modAct, muted, now, online, saveGrevDisk, send,
    sus, toast,
  } = town;
  return {
    review: (a, m) => {   // 📝 vote 1–4 on the admin's question · the admin asks / closes / lists
      if (!cd(a, 'review', 400, true)) return;
      const p = town.reviews.find(x => x.id === +m.id);
      if (m.op === 'vote') { const e = RV.vote(p, lk(a), m.n); if (e) return toast(a, e, '📝', false); town.dirty = true; return send(a, { t: 'review', op: 'res', p: RV.view(p, lk(a)) }); }
      if (m.op === 'answer') { const e = RV.answer(p, { l: lk(a), n: a.name }, m, now()); if (e) return toast(a, e, '📝', false); town.dirty = true; return send(a, { t: 'review', op: 'res', p: { ...RV.view(p, lk(a)), sent: 1 } }); }   // ✏️ typed, only admins read it
      if (!isAdmin(a)) return;
      if (m.op === 'new') { const id = Math.max(0, ...town.reviews.map(x => x.id)) + 1, r = RV.make(town.reviews, m.q, id, now()); if (typeof r === 'string') return toast(a, r, '📝', false);
        town.dirty = true; for (const o of online.values()) send(o, { t: 'review', op: 'ask', p: RV.view(r, lk(o)) }); toast(a, 'ส่งคำถามให้ผู้เล่นทุกคนแล้ว', '📝'); }
      else if (m.op === 'close' && p) { p.open = !p.open; town.dirty = true; }
      else if (m.op === 'del' && p) { town.reviews = town.reviews.filter(x => x !== p); town.dirty = true; }
      return send(a, { t: 'review', op: 'list', list: [...town.reviews].reverse().map(x => RV.full(x, lk(a))) });
    },
    idea: (a, m) => { if (!cd(a, 'idea', 300, true)) return; if (m.op === 'list') return ideaView(a, m.sort); return ideaOp(a, m); },
    grev: (a, m) => {
      if (!cd(a, 'grev', 400, true)) return;
      const l = lk(a);
      if (m.op === 'list') return send(a, grevView(a));
      if (m.op === 'post') {
        if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะเขียนรีวิวเกมได้นะ', '⭐', false);
        if (muted(a)) return;
        if (!cd(a, 'grevp', 5000)) return toast(a, 'รอสักครู่ก่อนส่งรีวิวอีกครั้ง', '⏳', false);
        const stars = clamp(Number.isFinite(+m.stars) ? Math.floor(+m.stars) : 5, 1, 5);
        const text = cleanText(m.text, 240);
        if (text.length < 2) return toast(a, 'พิมพ์ข้อความรีวิวอย่างน้อย 2 ตัวอักษรนะ', '⭐', false);
        const cur = town.gameReviews.find(r => r.l === l);
        if (cur) { cur.stars = stars; cur.text = text; cur.name = a.name; cur.c = a.career; cur.t = now(); }
        else { const id = Math.max(0, ...town.gameReviews.map(r => r.id || 0)) + 1; town.gameReviews.push({ id, l, name: a.name, c: a.career, stars, text, t: now(), likes: [] }); }
        saveGrevDisk(); gdirty(); toast(a, cur ? '⭐ อัปเดตรีวิวเกมของคุณแล้ว ขอบคุณมาก!' : '⭐ ส่งรีวิวเกมเรียบร้อย ขอบคุณสำหรับคำติชมนะ!', '⭐');
        return send(a, grevView(a));
      }
      if (m.op === 'like') {
        if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะกดถูกใจรีวิวได้นะ', '⭐', false);
        if (!cd(a, 'grevl', 800, true)) return;
        const r = town.gameReviews.find(x => x.id === +m.id); if (!r) return;
        const L = (r.likes ||= []), i = L.indexOf(l);
        if (i >= 0) L.splice(i, 1); else L.push(l);
        saveGrevDisk(); gdirty(); return send(a, grevView(a));
      }
      if (m.op === 'del') {
        const r = town.gameReviews.find(x => x.id === +m.id); if (!r) return;
        if (r.l !== l && !isMod(a)) return;
        town.gameReviews = town.gameReviews.filter(x => x !== r); saveGrevDisk(); gdirty();
        toast(a, 'ลบรีวิวแล้ว', '🗑️'); return send(a, grevView(a));
      }
      return;
    },
    bug: (a, m) => bugReport(a, m),
    mod: (a, m) => modAct(a, m),
    // (🎆 buying fireworks was removed 9 Dec: the town's own new-year/treat fireworks still play)
    hc: (a, m) => { const r = GD.answer(a, m.tok, now()); if (!r.ok) return; if (r.fast) sus(a, 'hcfast'); a.sd = true; return toast(a, 'ขอบคุณ! เล่นต่อได้เลย', '🙋'); },
    untr: (a, m) => { if (cd(a, 'untr', 60000, true)) { sus(a, 'untrusted'); if (a.ws) hcSend(a, 'untr'); } return; },   // the client saw clicks made by a script, not a finger
  };
};
