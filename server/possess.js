'use strict';
// 👻 "possess" a player (24 Dec, user-set): an admin's camera follows somebody and shows what they are doing, look only.
// Rules only (plain functions): who may be watched, what is noted, what is shown, the book of who watched whom. index.js sends and saves; page = public/possess.js.
// Never here: chat words, letters, phone numbers, PIN, e-mail. A note is only the NAME of what was done (LED_T), taken from the list below what may be named.
const ACTS = 40, BOOK = 300, LEDGER = 40;
const PRIVATE = new Set(['p', 'ping', 'lag', 'pn', 'chat', 'gchat', 'dm', 'lw', 'mail', 'mailread', 'call', 'call_msg', 'call_end', 'contact_add', 'contact_pin', 'contact_del', 'ctc', 'login', 'pin', 'god', 'look', 'afk']);
const make = () => ({ by: new Map(), acts: new Map() });   // by: admin login → { l: watched login, t0 } · acts: watched login → [[time, text, count]]

const mayWatch = (admin, o, isAdmin) => !!o && o !== admin && !!o.login && !o.guest && !isAdmin(o);
const watched = (st, l) => { for (const w of st.by.values()) if (w.l === l) return true; return false; };
// ⏭️ everyone who may be watched, in the order they came in; those away from the game are left out while somebody is awake (never the one on screen)
function queue(list, admin, cur, isAdmin) {
  const L = [...list].filter(o => o.ws && mayWatch(admin, o, isAdmin)), up = L.filter(o => !o.afk || o.login === cur); return up.some(o => o.login !== cur) ? up : L;
}
const next = (L, cur, d, at = 0) => { const n = L.length, i = L.findIndex(o => o.login === cur), o = n && L[(((i < 0 ? d > 0 ? at : at - 1 : i + d) % n) + n) % n]; return o && o.login !== cur ? o : null; };   // at = where the one who has left stood
function stop(st, admin, book, t) {
  const w = st.by.get(admin); if (!w) return null; st.by.delete(admin); if (w.row) w.row[3] = Math.round((t - w.t0) / 1000);
  if (!watched(st, w.l)) st.acts.delete(w.l); return w;
}
function start(st, admin, name, o, book, t) {   // one at a time; the book keeps [when, admin, who, seconds]
  stop(st, admin, book, t); const row = [t, name, `${o.name} (${o.login})`, 0]; book.push(row); if (book.length > BOOK) book.splice(0, book.length - BOOK);
  st.by.set(admin, { l: o.login, t0: t, row }); if (!st.acts.has(o.login)) st.acts.set(o.login, []);
}
// what the watched player just did: only its name; the same thing again within 20 s = one line, counted
function note(st, l, type, text, t) {
  const L = st.acts.get(l); if (!L || !text || PRIVATE.has(type) || text === type) return; const e = L[L.length - 1];
  if (e && e[1] === text && t - e[0] < 20e3) { e[0] = t; e[2]++; } else { L.push([t, text, 1]); if (L.length > ACTS) L.shift(); }
}
// what they are at right now, the most telling thing first
function doing(a, t, names) {
  if (!a.ws) return 'ออกจากเกมไปแล้ว'; if (a.jail?.until > t) return 'ติดคุกอยู่'; if (a.down) return 'หมดสติ'; if (a.shf) return `เข้ากะ${names.career(a.shf.car)} ${a.shf.score || 0} แต้ม`; if (a.trade) return 'แลกของกับผู้เล่น';
  if (a.cast) return a.cast.state === 'fight' ? 'กำลังสู้กับปลา' : 'ตกปลา'; if (a.cook) return 'ทำอาหาร'; if (a.afk) return 'พับจอหรือไม่ได้แตะเกม'; if (a.mis) return 'ทำภารกิจ' + (a.mis.title ? ` ${a.mis.title}` : ''); if (a.fun) return 'เล่นเครื่องเล่น';
  const ps = { bed: 'นอนพัก', rest: 'พักผ่อน', seat: 'นั่งพัก', gym: 'ออกกำลังกาย', study: 'เรียนหนังสือ', beg: 'นั่งขอทาน' }[a.pose]; if (ps) return ps; return a.ride ? 'ขี่รถ' : 'เดินเล่น';
}
const TABS = ['act', 'money', 'bag', 'quest', 'home'];
function view(st, admin, a, tab, t, X) {   // X = what index.js knows: career name, level, worth, quests, gear, furniture names
  const o = { on: a.ws ? 1 : 0, id: a.id, n: a.name, l: a.login, x: +a.x.toFixed(1), y: +a.y.toFixed(1), c: X.career(a.career), lv: X.lv(a), do: doing(a, t, X), pn: a.ws && a.pn || '', m: Math.round(a.money), b: Math.floor(a.bank || 0), g: a.gems || 0, en: Math.round(a.energy || 0), since: st.by.get(admin)?.t0 || t, tab };
  if (tab === 'act') o.acts = (st.acts.get(a.login) || []).slice().reverse(); else if (tab === 'money') o.led = (a.ledger || []).slice(-LEDGER).reverse();
  else if (tab === 'bag') { o.inv = a.inv || {}; o.gear = X.gear(a); } else if (tab === 'quest') o.q = a.ws ? X.quests(a) : []; else if (tab === 'home') o.home = X.home(a);
  o.last = (a.ledger || []).slice(-1)[0] || null; return o;
}
module.exports = { make, mayWatch, watched, queue, next, start, stop, note, doing, view, TABS, PRIVATE, ACTS, BOOK };
