'use strict';
// 🌙 eerie easter eggs, server side (18 Dec): pure rules + texts; index.js does the toasts/teleports. Client side: public/eerie.js.
const night = h => h >= 19 || h < 5;
const at317 = h => h >= 3 + 17 / 60 && h < 3 + 21 / 60;   // 03:17–03:20 game time
const TXT = {
  rainSym: 'หนาวสั่น... เหมือนคืนที่ฝนตกหนักบนรถเมล์',
  fishVoice: '🌊 เบ็ดกระชากแรงมาก... แต่ไม่มีอะไรติดขึ้นมา มีแค่เสียงลอยขึ้นจากผิวน้ำ: "อย่าดึงขึ้นมา... ข้างล่างมันอุ่นดีแล้ว"',
  doctor: '🩺 หมอ: "ร่างกายคุณแข็งแรงดีนะ... แปลกจัง ทำไมผมจับชีพจรคุณไม่ได้เลยล่ะ?"',
  emptyTrade: "คุณได้แลกเปลี่ยน 'ความว่างเปล่า' สำเร็จแล้ว",
  sleepwalk: 'คุณละเมอเดินออกมาอีกแล้ว…',
};
// ☔ standing out in the rain: after 3 min outdoors without an umbrella you catch the "bus-night" cold (once per spell)
function rainTick(a, dt, wet) {
  if (!wet) { a._rainT = 0; return false; }
  a._rainT = (a._rainT || 0) + dt;
  if (a._rainT < 180) return false;
  a._rainT = -600; return true;   // then a 10-min breather before it can happen again
}
const fishVoice = (h, r) => night(h) && r < .01;
const hauntLake = r => r < .01;
const emptyTrade = (oa, ob) => [oa, ob].every(o => !(o.money > 0) && !Object.values(o.items || {}).some(q => q > 0));
const merit = (h, name) => night(h) ? `คุณอุทิศส่วนกุศลให้... ${name}` : '';
// 🗓️ unemployed for 7 game days in a row → the hidden title (the day you went jobless is kept in a.freeD)
function freeDays(a, day) {
  if (a.career && a.career !== 'none') { if (a.freeD) a.freeD = 0; return 0; }   // save-ok: back at work, the count starts over
  if (!a.freeD) a.freeD = day;
  return day - a.freeD;
}
const busStop = st => (st || []).find(s => s.type === 'transit' && s.kind === 'bus') || null;
module.exports = { night, at317, TXT, rainTick, fishVoice, hauntLake, emptyTrade, merit, freeDays, busStop };
