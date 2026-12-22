'use strict';
// 🙏👻🕰️ rounds on foot (22 Dec): where the monk's alms round / the nearest wandering ghost is, and how many REAL minutes until a story hour.
// The small arrow (misTarget in missions.js), the chip and the big button all ask here, so they never disagree.
// (part of game.js: the server puts this file back at its `//#part rounds.js` line, inside game.js's wrapper)
const isSeer = () => me?.career === 'brahmin' || me?.career === 'shaman';
function roundGoal() {
  const m = P.get(myId), A = me?.alms; if (!m || !me) return null;
  const close = L => L.sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
  if (A) {
    const all = A.pts.length, left = A.pts.map((p, i) => ({ x: p[0], y: p[1], label: 'หน้า' + p[2], i, area: 'town' })).filter(p => !A.got[p.i]), n = all - left.length;
    return left.length ? { ...close(left), alms: 1, n, all } : { ...STN('wat_pray'), label: 'พระอุโบสถ', i: -1, alms: 1, n, all };
  }
  if (!isSeer()) return null;
  const here = areaOf(m.x, m.y)?.id, L = GHOSTS.filter(g => g.area === here), has = L.filter(g => me.inv?.[g.item] > 0);   // a ghost whose wish is in the bag comes first
  return L.length ? { ...close(has.length ? has : L), ghost: 1 } : null;
}
// one tap walks there by itself; on the alms round it goes on to the next door until the bowl has been everywhere
let roundAt = null;   // the door the walk goes to now (-1 = the temple); null = not walking the round
function roundWalk() {
  const r = roundGoal(); if (!r) return; closePanel(); roundAt = r.alms ? r.i : null;
  guide = { x: r.x, y: r.y, area: r.area, label: r.label || r.name, ...(r.alms ? { alms: 1, here: 1 } : {}) }; autoNav = true; autoPath = null; paintNav(); placeLog();
}
FN.roundGo = roundWalk;
function almsChip(c) {
  const r = me?.alms && roundGoal(); if (!r) return false;
  c.classList.remove('hidden', 'late');
  const html = `<span class="mcL">${esc(r.i < 0 ? '🙏 ครบแล้ว กลับไปที่โบสถ์' : `🙏 บิณฑบาต · ${r.label}`)}</span><b class="mcT">${esc(` · ${r.n}/${r.all}`)}</b><span class="chipX">📍</span>`; if (c.innerHTML !== html) c.innerHTML = html;
  return true;
}
// 👻 a ghost (seers), the hooded stranger or the black shaman beside you: the big button talks to them
function spiritNear(m, here) {
  const at = (x, y, r) => Math.hypot(m.x - x, m.y - y) < r, S = (icon, label, run) => ({ id: 'spirit', type: 'spirit', icon, label, run, x: m.x, y: m.y, area: here });
  const g = isSeer() && GHOSTS.find(g => g.area === here && at(g.x, g.y, 2.4)); if (g) return S('👻', 'คุยกับ' + g.name, () => openPanel({ kind: 'ghostw', gid: g.id }));
  if (hoodOn() && at(HOOD.x, HOOD.y, 2.4)) return S('🕯️', 'คุยกับคนคลุมฮู้ด', hoodTalk);
  if ((me.virtue || 0) <= -1000 && me.career !== 'shaman' && here === 'town' && at(SHM.x, SHM.y, 2.6)) return S('🧿', 'คุยกับหมอผี', () => openPanel({ kind: 'shamanjoin' }));
  return null;
}
// 🕰️ real minutes until the game clock shows hour h
const minsTo = h => {
  const c = G.clock || { dawn: 0, dusk: 24, dayMin: 24 }, tot = G.dayMs / 60000, dayH = c.dusk - c.dawn;
  const at = q => { q = (q % 24 + 24) % 24; return q >= c.dawn && q < c.dusk ? (q - c.dawn) * c.dayMin / dayH : c.dayMin + (q - c.dusk + 24) % 24 * (tot - c.dayMin) / (24 - dayH); };
  return ((at(h) - at(hourNow())) % tot + tot) % tot;
};
const hourOk = (h, n = hourNow()) => !h || (h[0] <= h[1] ? n >= h[0] && n < h[1] : n >= h[0] || n < h[1]);
const waitTxt = h => !h ? '' : hourOk(h) ? `เปิดอยู่ เหลือ ~${Math.max(1, Math.round(minsTo(h[1])))} นาที` : `เปิดในอีก ~${Math.max(1, Math.round(minsTo(h[0])))} นาที`;
let stepOpen = null, almsOn = false;
setInterval(() => {
  if (!me || !G?.stations) return;
  const A = me.alms;
  if (A && !almsOn && panel?.kind === 'wpray') roundWalk();   // just set out: the walk starts by itself
  almsOn = !!A;
  if (!A) roundAt = null; else if (roundAt >= 0 && roundAt !== null && A.got[roundAt]) { if (autoNav) roundWalk(); else roundAt = null; }   // that door has given: on to the next one (unless the player took over the stick)
  // the story waits for an hour of the night: say so once when it opens (it is open for only a few minutes)
  const st = MSV?.step && !MSV.end ? MSV.step : null, key = st?.k === 'go' && st.h ? `${MSV.ch}:${MSV.si}` : '';
  if (!key) { stepOpen = null; return; }
  const on = hourOk(st.h); if (stepOpen?.key === key && stepOpen.on === on) return;
  const was = stepOpen; stepOpen = { key, on }; msHud();
  if (on && was?.key === key) toast(`🕰️ ถึงเวลาของเนื้อเรื่องแล้ว! ${st.label} · เหลือ ~${Math.max(1, Math.round(minsTo(st.h[1])))} นาที`, '📖');
}, 400);
setInterval(() => { if (stepOpen) msHud(); }, 20000);   // the minutes on the story card count down
