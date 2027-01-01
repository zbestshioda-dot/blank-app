'use strict';
// 🛡️ cheat watch, devices, suspensions: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
module.exports = town => {
const {
  accounts, detach, docFlag, hcSend, isAdmin, now, online, send, toast,
} = town;

// ⚡ energy history for the admins (last hour, in memory): what used it and where it came back from
// 🛡️ silent cheat watch: suspicious events are only counted (nobody is told, nothing is announced); admins review them in God
// mode (player card + "ผู้เล่นน่าสงสัย" list). Speed / wall / distance cheats are already refused by the server; this keeps the evidence.
const SUS_W = { bandev: 10, speed: 1, wall: 2, far: 1, flood: 3, bot: 6, doc: 10, docbot: 20, hcfail: 8, hcfast: 4, marathon: 1, untrusted: 5 };
const SUS_NM = { bandev: 'เล่นจากเครื่องของบัญชีที่ถูกแบน', hcfail: 'ไม่แตะยืนยันตัวตนใน 90 วิ', hcfast: 'แตะยืนยันเร็วเกินคน', marathon: 'เล่นต่อเนื่องเกิน 2 ชม.', untrusted: 'คลิกที่มาจากสคริปต์', docbot: 'หมอตอบจังหวะเท่ากันทุกเคส (เหมือนบอท)', speed: 'เดินเร็วเกิน', wall: 'ทะลุกำแพง', far: 'กดจากระยะไกล', flood: 'ส่งคำสั่งรัว', bot: 'จังหวะกดเหมือนบอท', doc: 'หมอตอบเร็ว/ถูกผิดปกติ' };
// 🔗 which devices / networks an account plays from (last 8 of each): same device = very likely the same person; same network
// is only a hint (phone carriers share addresses). A device with a banned account cannot make new accounts.
const banOn = x => !!(x?.ban && (!x.ban.until || x.ban.until > now()));
function seenOn(a, ws) {
  const add = (k, v) => { if (!v) return; const L = (a[k] || []).filter(x => x !== v); L.push(v); a[k] = L.slice(-8); };
  add('devs', ws.dev); add('ips', ws.ip); a.sd = true;
  if (ws.dev && !isAdmin(a) && [...accounts.values()].some(o => o !== a && banOn(o) && (o.devs || []).includes(ws.dev))) sus(a, 'bandev');
}
const devBanned = dev => !!dev && [...accounts.values()].some(o => banOn(o) && (o.devs || []).includes(dev));
function altsOf(a) {
  const out = [];
  for (const o of accounts.values()) {
    if (o === a || !o.login) continue;
    const dev = (o.devs || []).some(d => (a.devs || []).includes(d)), ip = !dev && (o.ips || []).some(i => (a.ips || []).includes(i));
    if (dev || ip) out.push({ login: o.login, name: o.name, how: dev ? 'เครื่องเดียวกัน' : 'เน็ตเดียวกัน', ban: banOn(o) ? 1 : 0 });
  }
  return out.sort((p, q) => (p.how === q.how ? 0 : p.how === 'เครื่องเดียวกัน' ? -1 : 1)).slice(0, 10);
}
// 🚫 automatic 24 h suspension when the evidence is strong (scripted clicks, robot rhythm, ignored person-checks); admins are told
// only signals a person cannot produce by accident; a missed person-check (phone locked, gone for lunch) is left to the admins
const AUTO_BAN = { untrusted: 5, bot: 3 };
function autoBan(a, kind) {
  if (isAdmin(a) || banOn(a) || !AUTO_BAN[kind]) return;
  const n = (a.susL || []).filter(([t, k]) => k === kind && now() - t < 86400e3).reduce((s0, r) => s0 + r[2], 0);
  if (n < AUTO_BAN[kind]) return;
  const why = `ระบบตรวจพบ: ${SUS_NM[kind] || kind} ${n} ครั้งใน 24 ชม.`;
  a.ban = { until: now() + 86400e3, why, by: 'ระบบอัตโนมัติ', at: now() }; a.sd = true; town.dirty = true;
  if (a.ws) { send(a, { t: 'kicked', msg: `บัญชีถูกระงับ 24 ชั่วโมง · ${why}` }); try { a.ws.close(); } catch { } detach(a); }
  console.log(`[autoban] ${a.login}: ${why}`);
  for (const o of online.values()) if (isAdmin(o)) toast(o, `🚫 ระงับอัตโนมัติ 24 ชม.: ${a.name} (${a.login}) · ${why}`, '🛡️', false);
}
function sus(a, kind) {
  if (a.ai) return;
  const t = now(), L = a.susL || (a.susL = []), last = L[L.length - 1];
  if (last && last[1] === kind && t - last[0] < 60000) last[2]++; else L.push([t, kind, 1]);   // one row a minute per kind
  while (L.length && t - L[0][0] > 7 * 86400e3) L.shift(); if (L.length > 400) L.shift(); a.sd = true;
  autoBan(a, kind);
}
function susSum(a) {   // the last 24 h: counts per kind and a weighted score (a few speed/far/wall hits are normal lag)
  const by = {}; for (const [t, k, n] of a.susL || []) if (now() - t < 86400e3) by[k] = (by[k] || 0) + n;
  const df = docFlag(a); if (df?.sus) by.doc = 1; if (df?.bot) by.docbot = 1;
  const score = Object.entries(by).reduce((s0, [k, n]) => s0 + (SUS_W[k] || 1) * (k === 'speed' || k === 'far' || k === 'wall' ? Math.max(0, n - 20) : n), 0);
  return { score, rows: Object.entries(by).map(([k, n]) => [SUS_NM[k] || k, n]) };
}
// robot timing: a person never taps at exactly the same rhythm; 15 actions in a row with almost no jitter is a script
function botBeat(a) {
  const t = now(), T = a.beat || (a.beat = []); T.push(t); if (T.length > 16) T.shift();
  if (T.length < 16 || t - T[0] > 120000) return;
  const g = T.slice(1).map((x, i) => x - T[i]), mean = g.reduce((p, q) => p + q, 0) / g.length, sd = Math.sqrt(g.reduce((p, q) => p + (q - mean) ** 2, 0) / g.length);
  if (mean > 300 && sd < 25) { sus(a, 'bot'); a.beat = []; hcSend(a, 'bot'); }
}

return {
  altsOf, botBeat, devBanned, seenOn, sus, susSum,
};
};
