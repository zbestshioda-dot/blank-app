'use strict';
// 🐞 bug reports, block and report, helpers: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), SF = require('./safety');
module.exports = town => {
const {
  BUILD, accounts, cd, cleanText, detach, gdirty, isAdmin, isMod, lk, mailTrim, markMe, mayorMod, now, online, playerById, recentChat, send, toast, tradeClose,
} = town;

// ------------------------------------------------------------------ bug reports (kept with the saves; admins read them in god mode)
function bugFixed(b, txt) {   // 🛠️ a report is fixed: mark it done and mail the player who sent it (returns them, or null)
  b.done = 1; town.bugsDirty = true; town.dirty = true;
  const o = accounts.get(String(b.login || '').toLowerCase()) || [...accounts.values()].find(x => x.login === b.login || x.name === b.by); if (!o) return null;
  const text = cleanText(txt, 500) || `🛠️ บัคที่คุณแจ้งมา "${b.text.slice(0, 80)}${b.text.length > 80 ? '…' : ''}" ทีมงานแก้ไขเรียบร้อยแล้วครับ ขอบคุณมากที่ช่วยแจ้งนะครับ 🙏`;
  mailTrim(o.mail = [{ id: now() + '' + (town.mailSeq = (town.mailSeq + 1) % 1000), from: '🛠️ ทีมงาน Lifetown', text, t: now(), read: 0 }, ...(o.mail || [])]);
  markMe(o); send(o, { t: 'mail', list: o.mail }); if (o.ws) toast(o, '📬 จดหมายใหม่จากทีมงาน: บัคที่คุณแจ้งแก้แล้ว', '📬');
  return o;
}
function bugReport(a, m) {
  const text = cleanText(m.text, 600); if (text.length < 5) return toast(a, 'เขียนรายละเอียดอีกนิด (อย่างน้อย 5 ตัวอักษร)', '🐞', false);
  if (!cd(a, 'bug', 60000)) return;
  const area = D.areaAt(a.x, a.y);
  const img = String(m.img || '');
  if (img && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 70000)) return toast(a, 'รูปใหญ่เกินไปหรือไม่ใช่ไฟล์รูป', '📸', false);
  town.bugs.push({ t: now(), by: a.name, login: a.login, text, where: `${area?.name || area?.label || '?'} (${a.x.toFixed(1)}, ${a.y.toFixed(1)})`, ua: cleanText(m.ua, 160), st: cleanText(m.st, 300), build: BUILD, ...(img ? { img } : {}) });
  { let k = 0; for (let j = town.bugs.length - 1; j >= 0; j--) if (town.bugs[j].img && ++k > 20) delete town.bugs[j].img; }   // only the newest 20 screenshots are kept (they live in the saved meta)
  if (town.bugs.length > 300) { const i = town.bugs.findIndex(b => !b.rep); town.bugs.splice(i < 0 ? 0 : i, town.bugs.length - 300); }
  town.bugsDirty = true; town.dirty = true;
  console.log(`[bug] ${a.name}: ${text}`);
  for (const o of online.values()) if (isAdmin(o) && o !== a) toast(o, `🐞 แจ้งบัคใหม่จาก ${a.name}`, '🐞');
  toast(a, 'ส่งรายงานบัคแล้ว ขอบคุณมากที่ช่วยกันทำให้เกมดีขึ้น 🙏', '🐞');
}

// ------------------------------------------------------------------ 🔇 block · 🚩 report (players protect themselves without waiting for an admin)
function blockOp(a, m) {
  if (!cd(a, 'block', 800, true)) return;
  a.blk = a.blk || [];
  if (m.op === 'off') { const x = a.blk[+m.i]; if (!x) return; a.blk.splice(+m.i, 1); markMe(a); return toast(a, `เลิกบล็อก ${accounts.get(x.l)?.name || x.n} แล้ว`, '🔓'); }
  const o = playerById(+m.id); if (!o || o === a) return;
  if (isAdmin(o)) return toast(a, 'บล็อกแอดมินไม่ได้ ถ้ามีปัญหากด 🚩 รายงาน', '🚫', false);
  if (!SF.toggleBlock(a, o)) toast(a, `เลิกบล็อก ${o.name} แล้ว`, '🔓');
  else {
    town.mtBlock(a, o);   // 🤝 a pair book between them ends
    if (a.trade && (a.trade.a === o || a.trade.b === o)) tradeClose(a.trade, 'ยกเลิกการแลกเปลี่ยน');
    toast(a, `🔇 บล็อก ${o.name} แล้ว · ไม่เห็นแชท ไม่ได้รับจดหมาย สาย หรือคำขอจากเขา (เลิกบล็อกได้ที่ ⚙️ ตั้งค่า)`, '🔇');
  }
  markMe(a);
}
function reportPlayer(a, m, who) {   // who = somebody who need not be here now (a line they left somewhere, town_neigh.js)
  const o = who || playerById(+m.id); if (!o || o === a) return;
  const why = cleanText(m.why, 200); if (why.length < 2) return toast(a, 'บอกเหตุผลสั้นๆ ด้วยนะ', '🚩', false);
  if (o.reps?.some(r => r.l === lk(a) && now() - r.t < 3600e3)) return toast(a, `รายงาน ${o.name} ไปแล้ว แอดมินจะตรวจสอบให้`, '🚩', false);
  if (!cd(a, 'report', 30000)) return;
  const _repOld = !a.created || now() - a.created >= 864e5, _repDupDev = (o.reps || []).some(r => { const p = accounts.get(r.l); return p && ((p.devs || []).some(d => (a.devs || []).includes(d)) || (p.ips || []).slice(-3).some(i => (a.ips || []).slice(-3).includes(i))); });   // same phone or same network = one reporter
  const R = _repOld && !_repDupDev ? SF.report(o, a, now(), isAdmin(o)) : { ok: true, muted: false };
  const said = (recentChat.get(lk(o)) || []).map(c => `"${c}"`).join(' · ') || '-', area = D.areaAt(o.x, o.y);
  town.bugs.push({ t: now(), by: a.name, login: a.login, rep: o.login, text: `🚩 รายงานผู้เล่น ${o.name} (ไอดี ${o.login}) · เหตุผล: ${why} · แชทล่าสุดของเขา: ${said}${o.bio ? ` · แนะนำตัว: "${o.bio}"` : ''}`, where: `${area?.name || area?.label || '?'} (${o.x.toFixed(1)}, ${o.y.toFixed(1)})`, build: BUILD });
  if (town.bugs.length > 300) { const i = town.bugs.findIndex(b => !b.rep); town.bugs.splice(i < 0 ? 0 : i, town.bugs.length - 300); }
  town.bugsDirty = true; town.dirty = true; markMe(o);
  console.log(`[report] ${a.name} -> ${o.name}: ${why}`);
  for (const x of online.values()) if (isMod(x) && x !== a) toast(x, `🚩 ${a.name} รายงาน ${o.name}: ${why}`, '🚩');
  if (R.muted) {   // 3 different people within an hour: chat and mail off for 30 minutes, no admin needed
    toast(o, '🔇 มีผู้เล่นหลายคนรายงานคุณ แชทและจดหมายถูกปิด 30 นาที', '🔇', false);
  }
  toast(a, `ส่งรายงาน ${o.name} ให้แอดมินแล้ว ขอบคุณที่ช่วยดูแลเมือง · ไม่อยากเจอเขาอีกกด 🔇 บล็อก`, '🚩');
}

// ------------------------------------------------------------------ 🛡️ helpers (ผู้ช่วยดูแล): read player reports, mute, kick. No money, saves or god mode.
const modReps = () => town.bugs.filter(b => b.rep).slice(-60).reverse().map(({ img, ua, st, build, ...b }) => b);
function modAct(a, m) {
  if (!isMod(a) || !cd(a, 'mod', 500, true)) return;
  if (m.op === 'reps') return send(a, { t: 'modreps', list: modReps() });
  if (m.op === 'done') { const b = town.bugs.find(x => x.rep && x.t === +m.bt && x.login === m.login); if (b) { b.done = 1; b.by2 = a.login; town.bugsDirty = true; town.dirty = true; } return send(a, { t: 'modreps', list: modReps() }); }
  const x = m.id != null ? playerById(+m.id) : accounts.get(String(m.login || '').toLowerCase()), bad = SF.modTarget(x, a, isMod);
  if (bad) return toast(a, bad, '🛡️', false);
  if ((m.op === 'kick' || m.op === 'mute' && +m.min > 0) && mayorMod(a) && !isAdmin(a) && !SF.isMod(a, town.mods) && SF.modSpam(town.mayor.ml = town.mayor.ml || [], now())) {
    town.mayor.modOff = 1; gdirty(); markMe(a); console.log(`[mod] mayor ${a.login} lost helper rights: too many kicks/mutes`);
    return toast(a, `เตะ/ปิดเสียงเกิน ${SF.MAYOR_MOD_MAX} ครั้งใน 1 ชั่วโมง สิทธิ์ผู้ช่วยดูแลของนายกถูกถอดแล้วจนจบวาระ`, '🛡️', false);
  }
  if (m.op === 'mute') {
    const min = SF.modMute(x, now(), m.min); x.sd = true; town.dirty = true;
    if (x.ws) toast(x, min ? `🔇 ทีมงานปิดแชทและจดหมายของคุณ ${min} นาที` : '🔊 ทีมงานเปิดแชทให้คุณแล้ว', '🔇', false);
    console.log(`[mod] ${a.login} mute ${x.login} ${min}m`);
    return toast(a, min ? `ปิดเสียง ${x.name} ${min} นาทีแล้ว` : `เปิดเสียง ${x.name} แล้ว`, '🔇');
  }
  if (m.op === 'kick') {   // out now + 10 minutes before they can log back in
    const why = cleanText(String(m.why || ''), 80);
    x.kickTo = now() + 10 * 60e3; x.sd = true; town.dirty = true;
    if (x.ws) { send(x, { t: 'kicked', msg: `ถูกทีมงานเตะออกจากเกม 10 นาที${why ? ' · เหตุผล: ' + why : ''}` }); try { x.ws.close(); } catch { } detach(x); }
    console.log(`[mod] ${a.login} kick ${x.login}: ${why}`);
    return toast(a, `เตะ ${x.name} ออก 10 นาทีแล้ว`, '👢');
  }
}

return {
  blockOp, bugFixed, bugReport, modAct, reportPlayer,
};
};
