'use strict';
// 🗄️ daily backup, restoring one player: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const GDB = require('./gdisband'), store = require('./store');
module.exports = town => {
const {
  SAVE_KEYS, accounts, dayKey, detach, gangs, gdirty, hydrate, logErr, markMe, metaRec, money, nameKey, now, recOf, save, send, sendRoster, sysMail, toast,
} = town;

// ------------------------------------------------------------------ 🗄️ daily backup (7 days kept) + restoring one player
let bkDay = '';
async function dailyBackup(boot) {
  const d = dayKey(); if (bkDay === d) return;
  if (!boot && new Date(now() + 7 * 3600e3).getUTCHours() < 4) return;   // the daily copy is taken after 04:00 Thai time (quiet), or on boot if today's is missing
  try {
    if (await store.hasBackup(d)) { bkDay = d; return; }
    const rows = [...accounts.values()].map(recOf).concat([metaRec()]);
    const size = await store.backup(d, rows); bkDay = d;
    console.log(`[backup] ${d}: ${rows.length} records, ${(size / 1e6).toFixed(1)} MB`);
  } catch (e) { console.error('backup failed:', e.message); }
}
async function adminGangRestore(a, text) {   // admin chat: "/restoregang <gang name>" brings a disbanded gang back (30-day list first, then the daily backups, newest first)
  const name = text.replace(/^\/restoregang\s*/, '').trim(), key = nameKey(name); if (!key) return toast(a, 'ใช้: /restoregang <ชื่อแก๊ง>', '🗄️', false);
  if ([...gangs.values()].some(g => nameKey(g.name) === key)) return toast(a, `แก๊ง ${name} ยังอยู่ (หรือมีแก๊งชื่อนี้แล้ว)`, '🗄️', false);
  toast(a, `🔎 กำลังค้นแก๊ง ${name} ในข้อมูลสำรอง… รอสักครู่`, '🗄️');
  const live = new Set([...gangs.values()].map(g => nameKey(g.name))), gone = new Set(), hit = g => g && (nameKey(g.name) === key || g.id === name || nameKey(g.name).includes(key));
  let old = [...town.gangsGone].reverse().find(hit), from = 'รายการแก๊งที่ถูกยุบ';
  try { if (!old) for (const b of await store.listBackups()) { const rows = await store.readBackup(b.day); const gs = rows?.find(r => r?.login === '__meta')?.gangs || [];
    for (const g of gs) if (!live.has(nameKey(g.name))) gone.add(g.name); old = gs.find(g => !live.has(nameKey(g.name)) && hit(g)); if (old) { from = 'สำรองวันที่ ' + b.day; break; } } }
  catch (e) { logErr('restoregang', e); return toast(a, 'อ่านข้อมูลสำรองไม่ได้: ' + e.message, '🗄️', false); }
  if (!old) return sysMail(a, `🗄️ ไม่พบแก๊ง ${name} ในข้อมูลสำรอง 7 วัน\n\nแก๊งที่หายไปแล้วแต่ยังอยู่ในสำรอง:\n${[...gone].slice(0, 30).map(n => '• ' + n).join('\n') || 'ไม่มี'}`), toast(a, `ไม่พบแก๊ง ${name} · ดูรายชื่อแก๊งที่กู้ได้ในจดหมาย`, '🗄️', false);
  const inGang = l => { const o = accounts.get(l), g = o?.gang && gangs.get(o.gang); return !!g?.mem?.[l]; };
  const r = GDB.revive(old, id => gangs.has(id), inGang, () => 'g' + town.gangSeq++); if (r.err) return toast(a, r.err, '🗄️', false);
  const g = r.g; gangs.set(g.id, g); town.gangsGone = town.gangsGone.filter(x => x !== old);
  for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (!o) continue; o.gang = g.id; o.sd = true; const msg = `🏴 แก๊ง ${g.name} กลับมาแล้ว! แอดมินกู้แก๊งคืนให้ (สมาชิก แต้ม เลเวล ของแต่ง และเงินคลังส่วนที่เหลือ) · ฐานบนแผนที่ต้องตั้งใหม่`;
    if (o.ws) { toast(o, msg, '🏴'); markMe(o); } else sysMail(o, msg); }
  gdirty(); town.dirty = true; await save(true); sendRoster(); console.log(`[restoregang] ${a.login} restored ${g.id} ${g.name} from ${from}`);
  return toast(a, `กู้แก๊ง ${g.name} จาก${from}แล้ว · สมาชิก ${Object.keys(g.mem).length} คน${r.lost.length ? ` (${r.lost.length} คนอยู่แก๊งอื่นแล้ว ไม่ได้ดึงกลับ)` : ''} · คลัง ${money(g.bank)}`, '🗄️');
}
async function adminBackupCmd(a, text) {   // admin chat: "/backup" lists the copies · "/restore <id> <YYYY-MM-DD>" puts one player back · "/restore <id> undo"
  const [cmd, who, day] = text.trim().split(/\s+/);
  if (cmd === '/backup') {
    const L = await store.listBackups().catch(e => { toast(a, 'อ่านรายการสำรองไม่ได้: ' + e.message, '🗄️', false); return null; }); if (!L) return;
    return sysMail(a, `🗄️ ข้อมูลสำรอง (เก็บ 7 วันล่าสุด)\n\n${L.length ? L.map(b => `• ${b.day}${b.n ? ` · ${b.n} บัญชี` : ''} · ${b.mb} MB`).join('\n') : 'ยังไม่มี'}\n\nกู้ผู้เล่นคนเดียว: พิมพ์ในแชท /restore <ไอดี> <วันที่>\nเช่น /restore somchai ${L[0]?.day || dayKey()}\nย้อนการกู้: /restore <ไอดี> undo`) || toast(a, 'ส่งรายการสำรองไปที่จดหมายแล้ว ✉️', '🗄️');
  }
  const l = String(who || '').toLowerCase(); if (!l) return toast(a, 'ใช้: /restore <ไอดี> <YYYY-MM-DD> หรือ /restore <ไอดี> undo', '🗄️', false);
  let r;
  if (day === 'undo') { r = town.rsUndo[l]?.rec; if (!r) return toast(a, 'ไม่มีการกู้ของไอดีนี้ให้ย้อน', '🗄️', false); }
  else { const rows = await store.readBackup(day).catch(() => null); if (!rows) return toast(a, `ไม่มีข้อมูลสำรองวันที่ ${day} (พิมพ์ /backup ดูรายการ)`, '🗄️', false);
    r = rows.find(x => x && String(x.login || '').toLowerCase() === l); if (!r) return toast(a, `ไม่พบไอดี ${l} ในสำรองวันที่ ${day}`, '🗄️', false); }
  const x = accounts.get(l);
  if (x?.ws) { send(x, { t: 'kicked', msg: 'แอดมินกำลังกู้ข้อมูลตัวละครให้ เข้าเกมใหม่ได้เลย' }); try { x.ws.close(); } catch { } detach(x); }
  if (x && day !== 'undo') { town.rsUndo[l] = { t: now(), rec: JSON.parse(JSON.stringify(recOf(x))) }; gdirty(); }
  const h = hydrate(JSON.parse(JSON.stringify(r)));
  if (x) { for (const k of SAVE_KEYS) x[k] = h[k]; x.sd = true; } else { accounts.set(l, h); h.sd = true; }   // same object: houses, phone book, gangs keep pointing at it
  if (day === 'undo') delete town.rsUndo[l];
  town.dirty = true; await save(true);
  console.log(`[restore] ${a.login} restored ${l} from ${day}`);
  return toast(a, `กู้ ${l} ${day === 'undo' ? 'กลับเป็นก่อนกู้' : 'จากสำรองวันที่ ' + day} แล้ว · เงิน ${money((x || h).money)}${day === 'undo' ? '' : ` · ย้อนได้ด้วย /restore ${l} undo`}`, '🗄️');
}

return {
  adminBackupCmd, adminGangRestore, dailyBackup,
};
};
