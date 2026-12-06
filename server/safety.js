'use strict';
// 🛡️ players protecting themselves (no admin needed): rude-word mask, block list, reports + auto-mute.
// Pure rules only: index.js does the talking (toasts, mail, admin notices). Tested in safety.test.js.

// 🤬 rude words in anything one player shows another become *** (careful with Thai words that contain them: หีบ, เหี้ยม, ควาย, สัตว์เลี้ยง,
//    สัดส่วน, กระดอง, อิหร่าน, ออร่า, เฮี้ยน; sound-alike dodges like หรรม = หำ). New words: check them against a Thai word list first.
const BADW = /ควย|เหี้ย(?!ม)|สัส|เย็ด|(?<!เ)หี(?![บ่้๊๋])|แตด|ระยำ|จัญไร|ตอแหล|อีดอก|ส้นตีน|ชาติหมา|(ไอ้|อี)สัตว์|หำ|หรรม|(?<!ส)หัม(?!มี)|(?<!ส่วน|ติด|เป็น|ว)สัด(?!ส่วน|จอง|เป็น)|เย้?ด|กระดอ(?![งนม])|ดอกทอง|(ไอ้|อี)กะหรี่|(?<![อห]|หนอน)ร่าน|เฮี้ย(?![นบว])|dick|pussy|n[i1]gg|f+u+c+k+|f[*.]ck|sh[i1]t|b[i1]tch|cunt|asshole|motherf\w*/gi;
const mask = s => String(s).replace(BADW, w => '*'.repeat([...w].length));
// 🤬 a name that hides a rude word between spaces, dots, digits or symbols (ค.ว.ย, f u c k) is refused outright
const BADN = new RegExp(BADW.source, 'i');
const badName = s => BADN.test(String(s)) || BADN.test(String(s).replace(/[^\p{L}\p{M}]/gu, ''));

// 🔇 block list on the account: [{ l: login (lowercase), n: name when blocked }], newest last, at most BLOCK_MAX
const BLOCK_MAX = 100;
const lc = a => String(a.login).toLowerCase();
const blocks = (o, a, isAdmin = () => false) => !!o?.blk?.length && !isAdmin(a) && o.blk.some(x => x.l === lc(a));   // o blocked a (admins are never blocked)
function toggleBlock(a, o) {   // -> true if o is now blocked, false if unblocked
  a.blk = a.blk || [];
  const i = a.blk.findIndex(x => x.l === lc(o));
  if (i >= 0) { a.blk.splice(i, 1); return false; }
  if (a.blk.length >= BLOCK_MAX) a.blk.shift();
  a.blk.push({ l: lc(o), n: o.name });
  return true;
}

// 🚩 reports: one per reporter per target per hour; REPORT_MUTE different reporters within the hour = chat + mail off for MUTE_MS
const REPORT_WINDOW = 3600e3, REPORT_MUTE = 3, MUTE_MS = 30 * 60e3;
function report(o, a, t, oIsAdmin = false) {   // -> { ok:false, dup:true } | { ok:true, muted: bool }
  o.reps = (o.reps || []).filter(r => t - r.t < REPORT_WINDOW);
  if (o.reps.some(r => r.l === lc(a))) return { ok: false, dup: true };
  o.reps.push({ l: lc(a), t });
  if (o.reps.length >= REPORT_MUTE && !(o.muteTo > t) && !oIsAdmin) { o.muteTo = t + MUTE_MS; return { ok: true, muted: true }; }
  return { ok: true, muted: false };
}
// 🛡️ helpers (ผู้ช่วยดูแล): read reports, mute, kick. Never money, saves or god mode.
const MOD_MUTE_MAX = 24 * 60;   // minutes
const isMod = (a, mods) => !!a?.login && (mods || []).includes(lc(a));
function toggleMod(mods, login) {   // -> true if login is now a helper
  const l = String(login).toLowerCase(), i = mods.indexOf(l);
  if (i >= 0) { mods.splice(i, 1); return false; }
  mods.push(l); return true;
}
function modMute(x, t, min) {   // min 0 = unmute; -> minutes set
  const m = Math.max(0, Math.min(MOD_MUTE_MAX, Math.round(+min || 0)));
  x.muteTo = m ? t + m * 60e3 : 0; return m;
}
const modTarget = (x, a, staff) => !x ? 'ไม่พบผู้เล่นนี้' : x === a ? 'ทำกับตัวเองไม่ได้' : staff(x) ? 'ทำกับทีมงานไม่ได้' : '';   // '' = ok
// 🏛️ the mayor helps as a helper for the term; too many kicks/mutes in an hour = rights taken away at once
const MAYOR_MOD_MAX = 5, MAYOR_MOD_WIN = 3600e3;
function modSpam(log, t) {   // log: times of the mayor's kicks/mutes (kept trimmed); -> true if this one is over the limit
  while (log.length && log[0] <= t - MAYOR_MOD_WIN) log.shift();
  log.push(t); return log.length > MAYOR_MOD_MAX;
}
const muteLeft = (a, t) => a.muteTo > t ? Math.ceil((a.muteTo - t) / 60000) : 0;   // minutes left (0 = can talk)

module.exports = { badName, modSpam, MAYOR_MOD_MAX, isMod, toggleMod, modMute, modTarget, MOD_MUTE_MAX, BADW, mask, blocks, toggleBlock, report, muteLeft, BLOCK_MAX, REPORT_MUTE, MUTE_MS };
