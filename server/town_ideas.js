'use strict';
// 🔔 notifications and push, idea board, leaderboard rivals: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), PUSH = require('./push'), Q = require('./quests'), RIV = require('./rivals'), BACK = require('./back'), WEEKS = require('./weekstories'), S3 = require('./season3'), VIP = require('./vip');
module.exports = town => {
const {
  MCARD, accounts, cardOn, cleanText, delUpload, feed, gdirty, isAdmin, lk, markMe, now, online, saveUpload, send, sysMail, toast,
} = town;

// 🔔 lifebook notifications: kept on the account (players who are away see them next time), newest first
// 🔔 push to everyone who turned notifications on and is not in the game right now
function pushAll(title, body, tag) { for (const o of accounts.values()) if (o.push?.length && !o.ws) PUSH.send(o, title, body, { tag }); }
// once a day at 19:00 (Bangkok): players on a login streak who have not come in today get a nudge
let pushNudgeDay = '';
function pushTick() {
  const bk = new Date(now() + 7 * 3600e3), today = Q.dayKey(); if (bk.getUTCHours() !== 19 || pushNudgeDay === today) return;
  pushNudgeDay = today;
  if (now() < D.XMAS_END) {
    if (!town.xmasPush.a) { town.xmasPush.a = 1; gdirty(); pushAll('🎄 ของรุ่นจำกัดคริสต์มาสมาแล้ว!', '🦌 เรนเดียร์จมูกแดง + 🛷 รถเลื่อนซานต้า ขายถึง 31 ธ.ค. เท่านั้น ใส่คู่กับชุดซานต้าเท่สุด', 'xmas'); }
    else if (!town.xmasPush.b && D.XMAS_END - now() < 3 * 864e5) { town.xmasPush.b = 1; gdirty(); pushAll('⏰ เหลืออีก 3 วัน! ของคริสต์มาสรุ่นจำกัด', 'เรนเดียร์กับรถเลื่อนซานต้าจะเลิกขายหลัง 31 ธ.ค. แล้วจะไม่กลับมาอีก', 'xmas'); }
  }
  const wk = town.week.cur, story = WEEKS.find(s => s.id === wk?.id)?.name || '';
  for (const o of accounts.values()) if (o.push?.length && !o.ws && o.lastLogin && o.lastLogin < today) {   // one line each: the real thing that waits, else somebody misses them, else their row of days
    const w = town.capNudge(o) || BACK.nudge(o, { t: now(), s3: town.S3_OPEN, week: wk, story, login: lk(o), nm: f => String(town.FOLK_DEF[f]?.name || '').replace(/\s*\(.*$/, ''), n3: town.n3View(o) }); if (w) { PUSH.send(o, w.t, w.b, { tag: 'back', ttl: 4 * 3600 }); continue; }
    const gap = Math.round((Date.parse(today) - Date.parse(o.lastLogin)) / 864e5);
    if (gap <= 5 && o.pushBack !== o.lastLogin && !(gap === 1 && (o.loginStreak || 0) >= 2 && !o.npcLove)) {   // 💌 away 1-5 days: their sweetheart (or closest townsperson) misses them, once per absence
      const lv = o.npcLove && town.FOLK_DEF[o.npcLove.id], best = lv ? null : Object.entries(S3.alive(o) || {}).filter(([id, f]) => town.FOLK_DEF[id] && f.p >= 3).sort((x, y2) => y2[1].p - x[1].p)[0], def = lv || (best && town.FOLK_DEF[best[0]]);
      if (def) { const nm = def.name.replace(/\s*\(.*$/, ''); o.pushBack = o.lastLogin; o.sd = true; town.dirty = true;
        PUSH.send(o, lv ? `💌 ${nm}: คิดถึงนะ...` : `💬 ${nm}: ช่วงนี้ไม่เห็นหน้าเลย`, lv ? 'วันนี้ว่างไหม มาเดทกันหน่อยสิ 💕' : gap > 1 ? `หายไป ${gap} วันแล้ว คนในเมืองถามถึงอยู่นะ` : 'วันนี้แวะมาคุยกันหน่อยไหม', { tag: 'miss', ttl: 4 * 3600 }); continue; }
    }
    if (gap === 1 && (o.loginStreak || 0) >= 2) PUSH.send(o, `🔥 วันนี้เข้าเมืองครบ ${o.loginStreak + 1} วันติดกัน`, 'แวะมารับโบนัสก่อนเที่ยงคืนนะ', { tag: 'streak', ttl: 4 * 3600 });
  }
  for (const o of accounts.values()) for (const r of VIP.remind(o, now())) {   // ⏰ card / supporter title ends within 3 days
    const nm = r.k === 'card' ? '💳 บัตรรายเดือน' : '💖 ฉายาผู้สนับสนุน', d = Math.max(1, Math.ceil((r.until - now()) / 864e5));
    o.sd = true; town.dirty = true; sysMail(o, `⏰ ${nm} จะหมดในอีก ${d} วัน\n\nต่ออายุตอนนี้ (ก่อนหมด) รับโบนัส 💎${VIP.RENEW_GEMS} ทันที · วันที่เหลือไม่หาย ต่อจากของเดิม\nกดที่ 💎 เติมเพชร`);
    if (o.push?.length && !o.ws) PUSH.send(o, `⏰ ${nm} เหลือ ${d} วัน`, `ต่ออายุก่อนหมด รับโบนัส 💎${VIP.RENEW_GEMS}`, { tag: 'renew' });
  }
  for (const o of accounts.values()) if (o.push?.length && !o.ws && cardOn(o) && o.card.last !== today)
    PUSH.send(o, '💳 อย่าลืมรับเพชรวันนี้!', `บัตรรายเดือน: เข้าเกมกดรับ 💎${MCARD()?.daily || 20} วันละครั้ง วันไหนไม่รับจะหายไปนะ`, { tag: 'card' });
}
setInterval(() => { try { pushTick(); } catch (e) { console.error('pushTick', e); } }, 60e3).unref?.();
function lbNote(o, icon, text) {
  if (!o || !o.login) return;
  if (!o.ws) PUSH.send(o, '📘 lifebook', `${icon} ${String(text).slice(0, 120)}`);   // away: the phone tells them
  o.lbn = [{ t: now(), ic: icon, text: String(text).slice(0, 160) }, ...(o.lbn || [])].slice(0, 40);
  o.sd = true; town.dirty = true; if (o.ws) markMe(o);
}
// the people who saved this player's number (their friends list on lifebook)
const friendsOf = a => a.phone ? [...accounts.values()].filter(o => o !== a && (o.contacts || []).some(c => c.p === a.phone)) : [];
// ------------------------------------------------------------------ idea board (phone app): players post game ideas, like and comment
const IDEA_CATS = ['job', 'build', 'event', 'item', 'game', 'other'];
function ideaView(a, sort) {
  const me = lk(a), gi = sort === 'gidea', vote = x => Object.keys(x.lk).length - Object.keys(x.dl || {}).length;
  const L = town.ideas.filter(x => !gi || x.k === 'idea').sort(gi ? (x, y) => (x.st === 'done') - (y.st === 'done') || vote(y) - vote(x) || y.t - x.t : sort === 'top' ? (x, y) => Object.keys(y.lk).length - Object.keys(x.lk).length || y.t - x.t : (x, y) => y.t - x.t).slice(0, 60);
  const who = [], ix = new Map(), face = l => { const o = l && accounts.get(l); if (!o) return -1; if (!ix.has(l)) { ix.set(l, who.length); who.push(town.faceOf(o)); } return ix.get(l); };   // each person's face once: posts and comments point at it (no login leaves the server)
  send(a, { t: 'ideas', sort, list: L.map(i => ({ id: i.id, n: i.n, f: face(i.l), text: i.text, t: i.t, img: i.img ? 1 : 0, av: (accounts.get(i.l)?.pic || '').length, dislikes: Object.keys(i.dl || {}).length, disliked: i.dl?.[me] ? 1 : 0, likes: Object.keys(i.lk).length, liked: i.lk[me] ? 1 : 0, mine: i.l === me || isAdmin(a) ? 1 : 0, k: i.k || '', st: i.st || '', cat: i.cat || '', cm: i.cm.slice(-30).map(c => ({ n: c.n, text: c.text, t: c.t, a: c.a, f: face(c.l) })) })), who, admin: isAdmin(a) ? 1 : 0 });
}
function ideaOp(a, m) {
  const me = lk(a), i = town.ideas.find(x => x.id === +m.id);
  if (m.op === 'post') {
    const img = String(m.img || ''), text = cleanText(m.text, 300);
    if (img && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 70000)) return toast(a, 'รูปใหญ่เกินไปหรือไม่ใช่ไฟล์รูป', '📸', false);
    if (!img && text.length < 5) return toast(a, 'เขียนอย่างน้อย 5 ตัวอักษร หรือแนบรูป', '📘', false);
    const gi = m.k === 'idea', cat = gi && IDEA_CATS.includes(m.cat) ? m.cat : '';
    if (gi && text.length < 10) return toast(a, 'เล่าไอเดียอีกนิด (อย่างน้อย 10 ตัวอักษร)', '💡', false);
    const d = town.dayKey(); if (!a.idd || a.idd.d !== d) a.idd = { d, n: 0 };
    if (a.idd.n >= 5 && !isAdmin(a)) return toast(a, 'วันนี้โพสต์ครบ 5 โพสต์แล้ว พรุ่งนี้มาใหม่นะ', '📘', false);
    const imgUrl = img ? saveUpload('fb', img) : '';
    a.idd.n++; a.sd = true; town.ideas.push({ id: town.ideaSeq++, l: me, n: a.name, text, t: now(), lk: {}, dl: {}, cm: [], ...(imgUrl ? { img: imgUrl } : {}), ...(gi ? { k: 'idea', cat } : {}) }); if (town.ideas.length > 300) { const old = town.ideas.shift(); if (old?.img) delUpload(old.img); }
    { let k = 0; for (let j = town.ideas.length - 1; j >= 0; j--) if (town.ideas[j].img && ++k > 40) { delUpload(town.ideas[j].img); delete town.ideas[j].img; } } if (town.ideas.length > 500) town.ideas = town.ideas.slice(-500);   // only the newest 40 photos are kept (they live in the saved town data)
    toast(a, gi ? 'ส่งไอเดียแล้ว ขอบคุณมาก! ให้เพื่อนๆ ช่วยโหวตได้เลย 💡' : 'โพสต์ลงฟีดแล้ว 📘', gi ? '💡' : '📘');
    for (const o of friendsOf(a)) lbNote(o, '📝', `${a.name} โพสต์ใหม่: ${text || '📸 รูปภาพ'}`);
    for (const o of online.values()) if (isAdmin(o) && o !== a) toast(o, `💡 ไอเดียใหม่จาก ${a.name}`, '💡');
  } else if (!i) return ideaView(a, m.sort);
  else if (m.op === 'like') { if (!town.cd(a, 'idealike', 1000, true)) return; if (i.lk[me]) delete i.lk[me]; else { i.lk[me] = 1; if (i.dl) delete i.dl[me]; i._nl ||= {}; if (i.l !== me && !i._nl[me]) { i._nl[me] = 1; lbNote(accounts.get(i.l), '👍', `${a.name} ถูกใจโพสต์ของคุณ: ${i.text.slice(0, 40)}`); } } }
  else if (m.op === 'unlike') { if (!town.cd(a, 'idealike', 1000, true)) return; i.dl ||= {}; if (i.dl[me]) delete i.dl[me]; else { i.dl[me] = 1; delete i.lk[me]; } }
  else if (m.op === 'cm') {
    const text = cleanText(m.text, 150); if (text.length < 1) return;
    if (!town.cd(a, 'ideacm', 5000)) return;
    i.cm.push({ n: a.name, l: me, text, t: now(), a: isAdmin(a) ? 1 : 0 }); if (i.cm.length > 60) i.cm.shift();
    const o = accounts.get(i.l); if (o?.ws && o !== a) toast(o, `💬 ${a.name} คอมเมนต์ไอเดียของคุณ`, '💡');
    if (o && o !== a) lbNote(o, '💬', `${a.name} คอมเมนต์โพสต์ของคุณ: ${text}`);
  } else if (m.op === 'st') {          // 👑 the developer marks a game idea: planned / done / back to new
    if (!isAdmin(a) || !['', 'plan', 'done'].includes(m.st)) return;
    i.st = m.st; const o = accounts.get(i.l);
    if (o && m.st) lbNote(o, m.st === 'done' ? '✅' : '📋', m.st === 'done' ? `ไอเดียของคุณได้ใส่ในเกมแล้ว! "${i.text.slice(0, 40)}"` : `ผู้พัฒนาวางแผนจะทำไอเดียของคุณ: "${i.text.slice(0, 40)}"`);
    if (m.st === 'done') feed(`💡 ไอเดียของ ${i.n} ได้ใส่ในเกมแล้ว!`);
  } else if (m.op === 'del') { if (i.l !== me && !isAdmin(a)) return; town.ideas = town.ideas.filter(x => x !== i); if (i.img) delUpload(i.img); }
  gdirty(); ideaView(a, m.sort);
}
// ------------------------------------------------------------------ leaderboard rivals (rules: server/rivals.js)
function ghostLook() {   // keep the saved money, always show the current names/titles (old saves had other names)
  town.ghosts.forEach((g, i) => { const G = RIV.GHOST[i]; if (!G) return; g.n = accounts.has(G[0].toLowerCase()) ? G[0] + '_' : G[0]; g.c = G[1]; g.ti = G[4]; });
}
const ghostTi = g => D.ACHIEVEMENTS.find(x => x.id === g.ti)?.title || '';
function phantomTick() {
  const R = [...accounts.values()].filter(a => !isAdmin(a)).map(a => town.worth(a)).sort((x, y) => y - x);
  if (town.ghosts.length !== RIV.GHOST.length) town.ghosts = RIV.roster(town.ghosts, R);
  ghostLook(); const t = now();
  for (const g of town.ghosts) RIV.step(g, R, t);
  gdirty();
}
setInterval(() => { try { phantomTick(); } catch (e) { console.error('phantomTick', e); } }, 5 * 60e3).unref?.();
setTimeout(() => { try { phantomTick(); } catch { } }, 4000);

return {
  friendsOf, ideaOp, ideaView, lbNote, pushAll,
};
};
