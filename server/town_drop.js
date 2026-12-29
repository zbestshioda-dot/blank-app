'use strict';
// 👗 Friday 18:00: tells the town that new outfits are on sale (a part, how it is joined: server/cmd.js `join`). Rules and rounds = outfitdrop.js, page = public/dropview.js
const DROP = require('./outfitdrop'), PUSH = require('./push'), D = require('./data');
module.exports = town => {
const {
  accounts, feed, now, online,
} = town;
DROP.clock.now = now;
let told = DROP.last(now()), rang = -1;
// the phones of who is not here, once a round: PUSH keeps the tag for the day, so a restart that evening never rings twice
function dropCall(i, t = now()) {
  const L = DROP.ofRound(D.OUTFITS, i), r = DROP.LIST[i];
  for (const o of accounts.values()) if (o.push?.length && !o.ws && !o.ban && !o.guest && t - (o.lastOff || 0) < 30 * 864e5) PUSH.send(o, `👗 วันนี้ร้านแฟชั่นขายชุดใหม่ ${r.n} ชุด`, `ธีม${r.nm} มี${L[0].name} ${L[1].name} และอีก ${r.n - 2} ชุด แวะมาดูได้เลย`, { tag: 'drop', ttl: 5 * 3600 });
}
function dropTick(t = now()) {
  const i = DROP.last(t); if (i < 0) return;
  if (i > told) { told = i; const r = DROP.LIST[i], L = DROP.ofRound(D.OUTFITS, i); if (online.size) feed(`👗 วันนี้ร้านแฟชั่นขายชุดใหม่ ${r.n} ชุด ธีม${r.nm} ตัวเด่น ${L[0].name}`); }
  if (i > rang) { rang = i; if (DROP.sameDay(DROP.LIST[i].at, t)) dropCall(i, t); }
}
setInterval(() => { try { dropTick(); } catch (e) { console.error('dropTick', e); } }, 5000).unref?.();
return {
};
};
