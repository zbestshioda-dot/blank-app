'use strict';
// 🤝 interaction (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ interaction
let near = null, actCd = 0;
// ☠️ toxic forest: rocks and ore you can swing at (drawn here until the art comes: assets tx_rock, tx_cu/ag/au/di, tx_tree)
let TOX = null;
const TOX_COL = { cu: '#d0773a', ag: '#dfe6ee', au: '#ffd24a', di: '#6fe8ff' };
const toxNear = () => { const m = P.get(myId); if (!TOX || !m || areaOf(m.x, m.y)?.id !== 'toxic') return null; let b = null, bd = 1.7; for (const n of TOX) { if (n.k === 'tree' || n.hp <= 0) continue; const d = Math.hypot(n.x - m.x, n.y - m.y); if (d < bd) { bd = d; b = n; } } return b; };
function drawTox(n, X, Y, t) {
  const px = n.x * TS + X, py = n.y * TS + Y, sh = n.hitT && t - n.hitT < 150 ? Math.sin(t / 15) * TS * .05 : 0;
  if (n.k === 'tree') { if (spr('tx_tree', n.x, n.y + .3, X, Y)) return; ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = TS * .16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, py + TS * .3); ctx.lineTo(px, py - TS * 1.3); ctx.moveTo(px, py - TS * .7); ctx.lineTo(px - TS * .45, py - TS * 1.15); ctx.moveTo(px, py - TS * .95); ctx.lineTo(px + TS * .4, py - TS * 1.45); ctx.stroke(); return; }
  if (n.hp <= 0) return;
  if (spr(n.k === 'rock' ? 'tx_rock' : 'tx_' + n.k, n.x + sh / TS, n.y + .3, X, Y)) return;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(px, py + TS * .25, TS * .45, TS * .14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7d7f86'; ctx.strokeStyle = '#3c3e44'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px + sh, py, TS * .42, TS * .32, 0, 0, 7); ctx.fill(); ctx.stroke();
  const c = TOX_COL[n.k]; if (c) { ctx.fillStyle = c; for (const [dx, dy] of [[-.15, -.08], [.12, .05], [.02, -.17]]) { ctx.beginPath(); ctx.moveTo(px + sh + dx * TS, py + (dy - .09) * TS); ctx.lineTo(px + sh + (dx + .07) * TS, py + dy * TS); ctx.lineTo(px + sh + dx * TS, py + (dy + .09) * TS); ctx.lineTo(px + sh + (dx - .07) * TS, py + dy * TS); ctx.fill(); } }
}
function findNear() {
  const m = P.get(myId); if (!m || !G || me?.down) return null;
  const here = areaOf(m.x, m.y)?.id;
  if (me?.pose === 'gym') return { id: 'gymbeat', type: 'gymbeat', icon: '💪', label: 'เล่นเกม', x: m.x, y: m.y };   // 🏋️ on a machine: the big button opens its game (gymgame.js)
  { const s = me?.sh?.decoded && !me.sh.ev.length && STN(me.sh.st); if (s && s.area === here && Math.hypot(s.x - m.x, s.y - m.y) <= 3.8) return { id: 'shlook', type: 'shlook', icon: '🔎', label: 'ตรวจที่เกิดเหตุ', x: s.x, y: s.y }; }   // 🔐 at the place the Shadow named: the big button searches it (it used to open the shop there)
  { const c = me?.mis?.cur; if (c?.k === 'work' && here === (c.area || 'town') && Math.hypot(c.x - m.x, c.y - m.y) < 1.9) return { id: 'misboost', type: 'misboost', icon: '⚡', label: `${c.label} · ⚡ ลงมือ! (มินิเกม)`, x: c.x, y: c.y }; }   // ⚡ a job on the spot: a quick action game finishes it (standing still still works, slowly)
  { const c = me?.mis?.cur; if (c?.k === 'talk' && here === (c.area || 'town') && Math.hypot(c.x - m.x, c.y - m.y) < 2.4) return { id: 'mistalk', type: 'mistalk', icon: '💬', label: `คุยกับ${c.who.name}`, x: c.x, y: c.y }; }   // 💬 whoever the mission sends you to wins over the door they stand at
  { const q = here === 'town' && mpNear(m); if (q) return q; }   // 👫 misplay.js
  { const c = me?.mis?.cur; if (c?.k === 'twist' && c.tw) return { id: 'mistw', type: 'mistw', icon: '🔀', label: 'เหตุการณ์ไม่คาดคิด · แตะเพื่อเลือก', x: m.x, y: m.y }; }
  if (BIGJ && here === 'town' && Math.hypot(BIGJ.x - m.x, BIGJ.y - m.y) < 4.5 && !G.stations.some(s => (s.type === 'door' || s.type === 'gate') && s.area === here && Math.hypot(s.x - m.x, s.y - m.y) <= s.r)) return { id: 'bigj', type: 'bigj', icon: BIGJ.icon, label: `👥 ${BIGJ.title} · แตะรัวๆ ช่วยกัน! (${Math.floor(BIGJ.prog / BIGJ.max * 100)}%)${(BIGJ.n || 0) < 2 ? ' · ต้องมีคนช่วย 2 คนขึ้นไป' : ''}`, x: BIGJ.x, y: BIGJ.y };
  if (hgIn()) {   // 🏚️ a frozen friend to revive, or something on the floor to pick up
    const r = roomOf(m.x, m.y);
    for (const p of P.values()) if (p.id !== myId && hgDown(p.id) && Math.hypot(p.x - m.x, p.y - m.y) < 1.5) return { id: 'hrev', type: 'hrev', icon: '🧶', label: 'ผูกข้อมือเรียกขวัญ', x: p.x, y: p.y };
    for (const [k, ix, iy] of HGV.here || []) if (Math.hypot(r.x + ix - m.x, r.y + iy - m.y) < 1.2) return { id: 'hpick', type: 'hpick', icon: HGV.it?.[k]?.[1] || '✋', label: 'เก็บ' + (HGV.it?.[k]?.[0] || ''), x: r.x + ix, y: r.y + iy };
  }
  { const ta = me?.tomeAt; for (const s of G.stations) if (s.type === 'tome') { const on = ta && ta[0] === s.n; s.x = on ? ta[1] : -99; s.y = on ? ta[2] : -99; } }   // 📕 only your next tome, at today's random spot (the rest stay hidden)
  let best = null, bd = 1e9;
  for (const s of G.stations) {
    if (s.until && Date.now() + clockOff >= s.until) continue;
    if (s.area === 'town' && projHides(s) || wkHides(s)) continue;
    if (s.area !== here || s.type === 'yzone' && yzOpen(s.idx, s.z) || (s.type === 'lk' || s.type === 'lksky') && !lkOnC()) continue;
    const d = Math.hypot(s.x - m.x, s.y - m.y), w = d + (s.type === 'rgate' && ranchOpen() ? 2 : 0);   // 🐄 an open gate never takes the button from the person beside it
    if (d <= s.r && w < bd && (s.type !== 'hdoor' || hgDoor(s))) { bd = w; best = s; }
  }
  if (me?.gang?.id) for (const h of HQS) if (h.id === me.gang.id && h.area === here && Math.hypot(h.tx + 3 - m.x, h.ty + 3.4 - m.y) < 1.8) return { id: 'ghqd', type: 'ghqdoor', icon: '🏴', label: `เข้าฐานแก๊ง ${h.name}`, x: h.tx + 3, y: h.ty + 3.4 };   // 🏴 our HQ's front door on the map
  { const r = areaOf(m.x, m.y), g = me?.gang;   // 🪑 my gang's HQ: sit / drink / eat / play with a placed piece
    if (r && (r.rk === 'ghq' || r.gyard) && g?.hq?.sl === r.gs) { const h = HQS.find(q => q.sl === r.gs), fl = r.gyard ? 9 : 1;
      for (const [k, f0, x, y, , kd, u] of h?.gd || []) { const L = GDU[u], d = Math.hypot(r.x + x - m.x, r.y + y - m.y); if (L && f0 === fl && d <= (kd === 'wall' ? 3 : 2.2) && d < bd) { bd = d; best = { id: 'gdu' + k, type: 'gduse', k, u, icon: L[0], label: L[1], x: r.x + x, y: r.y + y, r: 2.2, area: here }; } } } }
  if (best?.type === 'hdoor') { const d = hgDoor(best); best = { ...best, label: d[1], icon: d[2] >= 0 && !d[3] ? '🔒' : '🚪' }; }
  if (here === 'town' && wd?.stalls?.length) for (const st of wd.stalls) { const d = Math.hypot(st.x - m.x, st.y - m.y); if (d <= 2.4 && d < bd) { bd = d; best = { id: 'stall_' + st.l, type: 'stall_spot', icon: '🏮', label: st.sign, x: st.x, y: st.y, r: 2.4, area: 'town' }; } }
  if (MSV?.step && !MSV.end && MSV.step.k === 'go' && MSV.step.at) { const h = MSV.step.h, nowH = hourNow(), okH = !h || (h[0] <= h[1] ? (nowH >= h[0] && nowH < h[1]) : (nowH >= h[0] || nowH < h[1])); const ms0 = okH && STN(MSV.step.at); if (ms0 && ms0.area === here && Math.hypot(ms0.x - m.x, ms0.y - m.y) <= (ms0.r || 1) + 2.5) return { id: 'ms_go', type: 'ms_go', icon: '🔍', label: 'สำรวจตรงนี้', x: ms0.x, y: ms0.y, r: (ms0.r || 1) + 2.5, area: here }; }
  if (!best || best.type === 'pier' || best.type === 'seat') { const s = spiritNear(m, here); if (s) return s; }   // 👻
  { const u = utNearest(m, here); if (u && u.d < bd) { bd = u.d; best = u.b; } }   // ⚱️ cemetery chores / night finds / spirits / monk joins
  if (me?.case && here === 'town') {   // 🕵️ question a suspect / pick up a clue
    me.case.sus.forEach((q, i) => { const d = Math.hypot(q.x - m.x, q.y - m.y); if (d <= 2 && d < bd) { bd = d; best = { id: 'dets' + i, type: 'dets', i, icon: '🗣️', label: `สอบปากคำ ${q.name}`, x: q.x, y: q.y, r: 2, area: here }; } });
    me.case.clues.forEach((q, i) => { const d = Math.hypot(q.x - m.x, q.y - m.y); if (!q.found && d <= 2.4 && d < bd + .5) { bd = d; best = { id: 'detc' + i, type: 'detc', i, icon: '🔎', label: 'ตรวจเบาะแส', x: q.x, y: q.y, r: 2.4, area: here }; } });
  }
  // ☂️ the umbrella man (only around while it rains): a yellow ring and the action button talk to him
  for (const p of P.values()) if (p.umb && p.npc) { const d = Math.hypot(p.x - m.x, p.y - m.y); if (d <= 1.8 && d < bd) { bd = d; best = { id: 'umbman', type: 'umb', npc: p, label: 'คุยกับลุงชัย (ซื้อร่ม)', icon: '☂️', x: p.x, y: p.y, r: 1.8, area: here }; } }
  for (const n of STAFF) if (n.som && !somOff(n) && areaOf(n.rx, n.ry)?.id === here) { const d = Math.hypot(n.rx - m.x, n.ry - m.y); if (d <= 1.3 && d < bd) { bd = d; best = { id: 'som', type: 'som', npc: n, label: 'คุยกับลุงสมชาย', icon: '🧓', x: n.rx, y: n.ry, r: 1.3, area: here }; } }   // 🧓 he has no spot of his own (stands between the doctor and a bed)
  if (here === 'town' && FBALL && zoneOf(m.x, m.y) === 'field') { const d = Math.hypot(FBALL.rx - m.x, FBALL.ry - (m.y - .1)); if (d <= 1.25 && d < bd + .6) { bd = d; best = { id: 'fbball', type: 'ball', icon: '⚽', label: '⚽ เตะ!' }; } }   // ⚽ near the ball: the action button kicks it
  // vegetable fields laid out in a home yard
  const ya = AREA[here];
  if (ya?.yard) { const h = wd?.houses?.[ya.house]; if (h) for (const k of h[2]) {
    const pos = furnPos(h, k); if (!pos || pos[0] !== 9 || !G.shop.furniture[fbase(k)]?.field) continue;
    const tile = G.shop.furniture[fbase(k)].tile, x = yX(ya) + pos[1], y = yY(ya) + pos[2] - (tile ? .5 : .9), d = Math.hypot(x - m.x, y - m.y), rr = tile ? 1.0 : 1.6;
    if (d < rr && d < bd) { bd = d; best = { id: 'yf:' + k, type: 'yfield', k, house: ya.house, x, y, r: rr, icon: '🌱', label: tile ? 'แปลงดิน' : 'แปลงผัก', tile }; }
  } }
  { const q = GVA.act.length && gstNear(m, bd); if (q) { bd = q.d; best = q.b; } }   // 🌼 a guest in the garden
  { const q = WT.act.length && wtNear(m, bd); if (q) { bd = q.d; best = q.b; } }   // 📅🃏 somebody who waits for you
  { const q = sbNear(m, bd); if (q) { bd = q.d; best = q.b; } }   // 🐚 the sea folk's things at home
  { const q = HNY.near.length && hnNear(m, bd); if (q) { bd = q.d; best = q.b; } }   // 🐔 my coop and jars
  { const q = GZ.a && gzNear(m, best, bd); if (q) { bd = q.d; best = q.b; } }   // 🧟 the hired gardener
  { const q = PKR.a && pkNear(m, best, bd); if (q) { bd = q.d; best = q.b; } }   // 🧺 the hired picker
  { const q = FM.act.length && fmNear(m, best, bd); if (q) { bd = q.d; best = q.b; } }   // 💍 the family at home
  // the water's edge (with a rod): fish right here; keeps the spot while a cast is out
  if (!best && (me?.rods || []).length) {
    const pool = waterPoolAt(m.x, m.y);
    if (pool) { waterNear = { id: 'water', type: 'pier', pool, label: `ตกปลา · ${POOL_NAME[pool]}`, icon: '🎣', x: m.x, y: m.y, r: 3, area: here }; best = waterNear; }
    else if (me.cast && waterNear) best = waterNear;
    else waterNear = null;
  }
  // rider: hand the food to the customer you are standing next to
  if (me && job('rider')) for (const j of me.jobs || []) if (j.mine && j.state === 'picked') {
    const tgt = j.npc ? (j.area === here ? j.dest : null) : (() => { const p = P.get(j.custId); return p && areaOf(p.x, p.y)?.id === here ? p : null; })();
    if (tgt && Math.hypot(tgt.x - m.x, tgt.y - m.y) < 2.2) return { id: 'deliver' + j.id, type: 'deliver', oid: j.id, icon: '🥡', label: `ส่งอาหารให้ ${j.cust}`, x: tgt.x, y: tgt.y };
  }
  return best;
}
const onBike = () => { const m = P.get(myId), v = me?.ride && G.shop?.vehicles?.[me.ride]; return !!(v && v.kind === 'moto' && !v.mount && me.ride !== 'escoot' && m && !roomOf(m.x, m.y) && !me.pose); };
let nbGlowDone = false;
const nmNear = () => { const m = P.get(myId); if (!(NMV?.open && m)) return false; const d = Math.hypot(m.x - NM_SPOT.x, m.y - NM_SPOT.y); return d < 3 && !(near && Math.hypot(m.x - near.x, m.y - near.y) < d); };   // a closer person/place (พี่โฟกัส, ลุงจุก by the hall) wins over the stall   // 🏮 tap the big button at the stall
// 🛵 a friend on a bike/car right next to you: the big button hops on
const HN = { o: null }, HA = { v: null };
const hopNear = () => { const m = P.get(myId); if (!m || me?.ride || me?.pass || me?.pose) return null; let b = null, bd = 2.5;
  for (const o of P.values()) { const v = o.veh && G.shop?.vehicles?.[o.veh]; if (o.id === myId || o.npc || !v || v.kind === 'heli' || v.mount || o.veh === 'escoot') continue; const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < bd) { bd = d; b = o; } }
  return b; };
const ltsNear = () => { const m = P.get(myId); return !!(LTS.near && m && areaOf(m.x, m.y)?.id === 'town'); };
const busNear = () => { const m = P.get(myId); return !!(BUS?.on && m && Date.now() + clockOff < BUS.until && Math.hypot(m.x - BUS.x, m.y - BUS.y) < 4); };
// 📜 standing by something the town built (not the bridge you walk on): its plaque with the builders' names
const projNear = () => { const m = P.get(myId); if (!m || !PROJ?.done?.length || areaOf(m.x, m.y)?.id !== 'town') return null;
  return PROJ.done.find(d => { const L = G.projPlace?.[d.id]; return L && d.id !== 'bridge13' && Math.abs(m.x - L.cx) < L.w / 2 + .8 && m.y > L.by - 3.2 && m.y < L.by + 1.6; }) || null; };
function onAction() {
  FS.tap = 1;   // 🧭 stuck.js counts the ones that did nothing
  if ($('.nbFishPop')) return;
  if (!nbGlowDone && near && (near.id === 'water' || STAFF_AT[near.id])) { nbGlowDone = true; $('#actBtn').classList.remove('nbGlow'); }
  if (dlgQ && !$('#dlg')?.classList.contains('hidden')) { dlgTap(1); return; }   // 🐞 bug report 18 Dec: E/Space in a talk restarted it (a townsperson nearby won before this check) → it 'bounced'
  if (driving() || swimming()) return send({ t: 'rideoff' });
  if (me.pass) return send({ t: 'hopoff' });
  if (busNear()) return send({ t: 'ghost' });   // 🚌 standing at bus 99: the big button gets you on
  if (me?.cast && waterNear) return me.cast.state === 'fight' ? fightPress() : strike();   // 🎣 a cast is out: the button stays the rod even if a person/NPC walks up
  if (!near || near.type !== 'gate') { const n = toxNear(); if (n) { const t0 = performance.now(); if (t0 < actCd) return; actCd = t0 + 330; const m = P.get(myId); if (m) { m.swT = t0; m.swF = n.x < m.x; } return send({ t: 'mine.hit', i: n.i }); } }   // ☠️ swing the pickaxe
  if (near?.type === 'spirit') return near.run();   // 👻 before a passer-by takes the button
  if (!near) { const d = projNear(); if (d) return openPanel({ kind: 'projsign', id: d.id }); }   // 📜 a finished town building: read its plaque
  { const tp = near?.type === 'mistalk' ? null : talkTarget(); if (tp) return talkToTown(tp); }
  { const h = heldAct(); if (h) return h.run(); }   // ⛏️🚿 a farm tool in hand: dig / water
  if (nmNear()) { send({ t: 'nm', op: 'view' }); return openPanel({ kind: 'nightmkt' }); }   // 🏮 at the night-market stall
  if (!near && ltsNear()) return FN.openLotto();   // 🎫 by the lottery seller: the big button (the pop-up button was in the way)
  if (!near) { const o = hopNear(); if (o) return send({ t: 'req', kind: 'hop', to: o.id }); }
  if (!near && onBike()) { const t0 = performance.now(); if (t0 < actCd) return; actCd = t0 + 1800; return send({ t: 'wheelie' }); }
  if (!near) { toast('เดินเข้าไปใกล้สถานที่ต่างๆ (ไอคอนลอย) เพื่อใช้งาน', '👣', true); return; }
  if (near.type === 'ghqdoor') return send({ t: 'gang', op: 'hqin' });
  if (near.type === 'gduse') {   // 🗺️ 📌 📮 open here; the rest the server does
    const g = me?.gang;
    if (near.u === 'plan') return FN.openDist();
    if (near.u === 'store') return g?.role === 'mem' ? openPanel({ kind: 'gang', gtab: 'deco' }) : startPick();
    if (near.u === 'board') { if (g?.role === 'mem') return toast(g.note ? '📌 ' + g.note : 'ยังไม่มีประกาศ', '📌', true);
      const t = prompt('ประกาศถึงสมาชิกแก๊ง (ไม่เกิน 120 ตัว · เว้นว่าง = ลบ)', g?.note || ''); return t == null ? undefined : send({ t: 'gang', op: 'gdnote', text: t }); }
    if (near.u === 'mail') { const t = prompt('จดหมายถึงสมาชิกแก๊งทุกคน (ส่งได้ทุก 30 นาที)', ''); return t?.trim() ? send({ t: 'gang', op: 'gdmail', text: t }) : undefined; }
    return send({ t: 'gang', op: 'gduse', k: near.k });
  }
  if (near.type === 'ms_go') { const t0 = performance.now(); if (t0 < actCd) return; actCd = t0 + 700; return FN.msAdv(); }
  if (near.type === 'stall_spot') return FN.openStalls({ at: near.id.slice(6) });
  if (near.type === 'mayordesk') return FN.openMayor();   // 🏛️ the mayor's desk in the residence: the election / mayor app
  if (near.type === 'ball') return fbKick();
  const t = performance.now();
  const master = me.admin && me.god?.doors;
  if (near.type === 'door' && near.renov && !master) return toast(`${near.label} ปิดปรับปรุงชั่วคราว 🚧`, '🚧', false);
  if (near.type === 'door' && near.house !== undefined && wd?.houses?.[near.house]?.[0]) { if (t < actCd) return; actCd = t + 1300; return send({ t: 'enter', st: near.id }); }   // 🏠 a house with an owner: walk straight in like any building (the server checks who may enter)
  if (near.type === 'door' && near.house === undefined) {
    if (t < actCd) return; actCd = t + 1300;
    return send({ t: 'enter', st: near.id });
  }
  if (near.type === 'exit') { if (t < actCd) return; actCd = t + 1300; return send({ t: 'exit' }); }
  if (near.type === 'gate') { if (t < actCd) return; actCd = t + 1300; return doAct(near.id, 'go'); }
  if (near.type === 'deliver') return send({ t: 'order_deliver', id: near.oid });
  if (near.type === 'gymbeat') { if (t < actCd || $('#miniG')) return; actCd = t + 500; FX.play('click'); return gymPlay(); }   // 🏋️ gymgame.js
  if (near.type === 'misboost') { if (t < actCd || $('#miniG')) return; actCd = t + 800; FX.play('click'); return send({ t: 'mission', op: 'mini0' }); }
  if (near.type === 'miscare') return mpCare(t);
  if (near.type === 'mistalk') { if (t < actCd || $('#miniG')) return; actCd = t + 800; FX.play('click'); return send({ t: 'mission', op: 'ask' }); }
  if (near.type === 'mistw') { const c = me.mis.cur; return twistDlg(c.icon || '🔀', String(c.label || '').replace(/^🔀 /, ''), c.tw); }
  if (near.type === 'bigj') { FX.play('chop'); juHit(.35); if (navigator.vibrate) navigator.vibrate(12); return send({ t: 'mission', op: 'big' }); }
  if (near.type === 'hpick' || near.type === 'hrev') { if (t < actCd) return; actCd = t + 350; FX.play('pop'); return send({ t: 'haunt', op: near.type === 'hpick' ? 'pick' : 'revive' }); }
  if (near.type === 'hdoor' || near.type === 'hexit') { if (t < actCd) return; actCd = t + 700; if (near.type === 'hdoor') hgSnd(Math.random() < .35 ? 'creak' : 'door', .6); return doAct(near.id, 'go'); }
  if (near.type === 'apin') { if (t < actCd) return; actCd = t + 250; FX.play('click'); if (navigator.vibrate) navigator.vibrate(15); return doAct(near.id, 'knock'); }
  if (near.type === 'seat') return doAct(near.id, 'sit');
  if (near.type === 'wbell') { if (t < actCd) return; actCd = t + 600; bellT = performance.now(); return doAct(near.id, 'ring'); }
  if (near.type === 'siamsi') { if (t < actCd) return; actCd = t + 1500; return doAct(near.id, 'shake'); }
  if (near.type === 'trash' && me.redeem && me.crook) { if (t < actCd) return; actCd = t + 1000; return doAct(near.id, 'clean'); }   // 🧹 the police quest
  if (near.type === 'trash' && job('beggar')) { if (t < actCd) return; actCd = t + 1500; return doAct(near.id, 'run'); }
  if (near.type === 'trash') return toast('ถังขยะ · ขอทานวิ่งเก็บขยะเริ่มจากตรงนี้', '🗑️', false);
  if (near.type === 'chair' && me.career === 'office') return doAct(near.id, 'sit');
  if (near.type === 'sdesk' && me.career === 'teacher') { if (t < actCd) return; actCd = t + 800; if (klMine(near)) return klOpen(); return pupilAt(near) ? FN.jgGo({ k: 'teach' }) : me.enrolled && !klAt(near) ? doAct(near.id, 'sit') : doAct(near.id, 'teach'); }   // 📝 a pupil's homework / a player's class
  if (near.type === 'sdesk' && me.enrolled) return klMine(near) ? klOpen() : doAct(near.id, 'sit');
  if (near.type === 'gym') {   // 🏋️ the first machine of the day costs money: ask before taking it
    if (t < actCd) return; actCd = t + 600; const go = () => doAct(near.id, 'use'), C = G.gymPass;
    return me.gymPass > Date.now() + clockOff ? go() : popup(`🎫 <b>บัตรฟิตเนสรายวัน ${money(C.price)}</b><br>เล่นได้ทุกเครื่อง ${C.hours} ชั่วโมง (เวลาจริง)`, [[`ซื้อบัตร ${money(C.price)}`, 'primary', go], ['ยังก่อน', '', () => { }]]);
  }
  if (near.type === 'rgate') { if (t < actCd) return; actCd = t + 800; return doAct(near.id, 'use'); }
  if (near.type === 'rbarn') { if (me.career !== 'rancher' && !me.admin) return toast('ต้องเป็นคนเลี้ยงสัตว์ก่อน · คุยกับลุงทุ่งที่สำนักงานฟาร์มเพื่อสมัครงาน', '🐄', false); if (t < actCd) return; actCd = t + 1200; return doAct(near.id, 'use'); }
  if (/^k(pantry|board|pan|pot|grill|plate)$/.test(near.type)) { if (t < actCd) return; actCd = t + 250; return doAct(near.id, 'use'); }   // cooking battle stations
  if (near.type === 'kitchen' && me.cook) { if (t < actCd) return; actCd = t + 400; return doAct(near.id, 'serve'); }   // the server decides (the client copy can lag right after picking up the plate)
  if (heldHead && heldTool && /^(pier|gym|trash|rbarn|kpantry|kboard|kpan|kpot|kgrill|kplate|kitchen|wbell|siamsi)$/.test(near.type)) return toast('เก็บของบนหัวก่อน แตะปุ่มเก็บบนจอ', '🙌', false);   // 🙌 both hands up: no hand jobs
  if (near.type === 'pier') {                                         // fishing is all on the big button: cast, strike, (hold to reel), lift
    if (!me.cast) {
      if (t < actCd) return;
      if (!faceFishingWater()) return toast(window.LT_LANG === 'en' ? 'Move closer to the water' : 'เดินเข้าใกล้น้ำอีกนิด', '🎣');
      actCd = t + 900;
      return doAct(near.id, 'cast');
    }
    if (me.cast.state === 'fight') return fightPress();
    return strike();
  }
  if (near.type === 'umb') return talkToTown(near.npc);
  if (near.type === 'som') return somTalk(near.npc);
  if (near.type === 'fam') return fmTalk(near.fa);
  if (near.type === 'guest') return gstTalk(near.f);
  if (near.type === 'wait') { if (t < actCd) return; actCd = t + 800; return wtGo(near.k); }
  if (near.type === 'gardz') return gzTalk();
  if (near.type === 'picker') return pkTalk();
  if (near.type === 'hens') return openPanel({ kind: 'hens' });
  if (near.type === 'dets') { if (t < actCd) return; actCd = t + 800; return send({ t: 'det', op: 'ask', i: near.i }); }
  if (near.type === 'ut') { if (t < actCd) return; actCd = t + 600; return utTap(near); }
  if (near.type === 'shlook') { if (t < actCd) return; actCd = t + 800; return send({ t: 'shadow', op: 'look' }); }
  if (near.type === 'hoodboat') { if (t < actCd) return; actCd = t + 800; return hbPress(); }   // ⛵ boatview.js
  if (near.type === 'seacase') { if (t < actCd) return; actCd = t + 800; return scPress(near); }   // 🕯️ seacase.js
  if (near.type === 'detc') { if (t < actCd) return; actCd = t + 800; return send({ t: 'det', op: 'clue', i: near.i }); }
  if (near.type === 'note') return dialog({ name: near.label, face: null, lines: [near.text], choices: [{ label: '👌 โอเค', fn: dialogClose }] });   // a plain readable sign
  if (near.type === 'tome') { if (t < actCd) return; actCd = t + 1500; return doAct(near.id, 'take'); }   // 📕 a secret tome
  if (near.type === 'wish' || near.type === 'secret') { if (t < actCd) return; actCd = t + 900; return doAct(near.id, near.type === 'wish' ? 'toss' : 'read'); }
  if (panel?.st === near.id) { closePanel(); return; }
  { const k = !me.mis && shutOf(near); if (k) return toast(roomOf(near.x, near.y) ? `เข้านอนแล้ว · ${hoursTxt(k).replace('เปิด', 'รับงาน')}` : `ปิดแล้ว กลับบ้านกันหมดแล้ว · ${hoursTxt(k)}`, '🌙', false); }
  if (STAFF_AT[near.id]?.guide) return guideTalk(STAFF_AT[near.id]);
  if (STAFF_AT[near.id] && !(STAFF_AT[near.id].keeper && somOff(STAFF_AT[near.id]))) return talkTo(STAFF_AT[near.id], near.id);
  openPanel({ kind: near.type, st: near.id });
}
// the big button: tap = use / enter, press and hold = run while held
{
  const ab = $('#actBtn'); let hold = null;
  ab.addEventListener('pointerdown', e => { e.preventDefault(); ab.setPointerCapture?.(e.pointerId); if (FG) { reelHold = true; fightPress(); hold = { id: e.pointerId, fish: 1 }; return; } hold = { id: e.pointerId, ran: false, tm: setTimeout(() => { if (hold) { hold.ran = true; setRun(true); if (navigator.vibrate) navigator.vibrate(20); } }, 320) }; });
  const up = e => { if (!hold || hold.id !== e.pointerId) return; if (hold.fish) { reelHold = false; hold = null; return; } clearTimeout(hold.tm); const ran = hold.ran; hold = null; if (ran) setRun(false); else if (e.type === 'pointerup') onAction(); };
  ab.addEventListener('pointerup', up); ab.addEventListener('pointercancel', up);
  ab.addEventListener('contextmenu', e => e.preventDefault());
}

