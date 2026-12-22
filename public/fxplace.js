'use strict';
// ✨ one effect in one place, so they never lie on top of each other (part of game.js, see server/static.js; user-set 22 Dec). m the mayor's · o the outfit's · a the walking aura · w the wings.
// Places (bits): 1 the ring at the feet, 2 round the body, 4 the trail on the move. A place goes to the first in its line of FX_ORD that is on; the player can give it to another one (server/fxplace.js keeps the pick: p.fx, me.fxp)
const FX_ORD = ['moa', 'oma', 'awo'], FXW = { m: 0, o: 0, a: 0, w: 0 };
function fxShare(pick, m, o, a, w) {   // the places each could fill right now → the places each gets (always the same object)
  FXW.m = m; FXW.o = o; FXW.a = a; FXW.w = w;
  for (let i = 0; i < 3; i++) {
    const b = 1 << i, L = FX_ORD[i]; let who = pick && FXW[pick[i]] & b ? pick[i] : '';
    for (let j = 0; !who && j < 3; j++) if (FXW[L[j]] & b) who = L[j];
    for (const k in FXW) if (k !== who) FXW[k] &= ~b;
  }
  return FXW;
}
// 👗 the places an outfit has something for · 👀 an aura or wings being tried on go first
const fxOutfit = p => p.of === MASK_OF ? 7 : auraOf(p) !== undefined ? 3 : p.of === 'winter' ? 2 : 0;
const fxTry = p => p.id !== myId ? '' : TRYAU && performance.now() < TRYAU.t ? 'aaa' : TRYWG && performance.now() < TRYWG ? '--w' : '';
// the picker (wardrobe, aura window): there only while two effects want the same place
const FX_PLN = ['วงที่เท้า', 'รอบตัว', 'รอยเดิน'], FX_KN = { m: 'นายก', o: 'ชุด', a: 'ออร่า', w: 'ปีก' };
function fxBox() {
  const on = { m: P.get(myId)?.mayo ? 3 : 0, o: fxOutfit({ of: me.ofx, g: me.gender }), a: me.aura ? 7 : 0, w: me.wgo ? 4 : 0 };
  const rows = FX_ORD.map((L, i) => { const has = [...L].filter(k => on[k] & 1 << i), cur = has.includes(me.fxp?.[i]) ? me.fxp[i] : has[0]; return has.length < 2 ? '' : `<div class="fxRow"><span>${FX_PLN[i]}</span>${has.map(k => B(FX_KN[k], { fn: 'fxPick', p: i, k }, k === cur ? 'on' : '')).join('')}</div>`; }).join('');
  return rows && `<div class="fxBox"><canvas data-fxme width="280" height="430"></canvas><div><b>เอฟเฟกต์ที่โชว์</b><small>จุดละ 1 อย่าง จะได้ไม่ซ้อนกัน แตะเพื่อเปลี่ยน</small>${rows}</div></div>`;
}
FN.fxPick = m => {
  const q = [...(me.fxp || '---')], s = P.get(myId); q[m.p] = m.k; me.fxp = q.join(''); if (s) s.fx = me.fxp;
  send({ t: 'fxp', p: m.p, k: m.k }); refreshPanel(true);
};
// <canvas data-fxme>: you with everything on, walking and then standing: exactly what the town sees (drawPlayer), in the size the town is drawn in so its cached pictures are used again
const FXQ = { id: 'fxme', rx: 0, ry: -60, f: 6, view: 'down', _pv: 1 };
function fxShow(c) {
  const g = c.getContext('2d'), W = c.width, H = c.height; let at = 0;
  const loop = t => {
    if (!c.isConnected) return; requestAnimationFrame(loop); if (!chImg || t - at < 24) return;
    const dt = Math.min(60, t - at), q = FXQ, go = t % 5200 < 3400, s = P.get(myId) || {}; at = t;
    Object.assign(q, { g: me.gender, og: s.og, lk: me.look || {}, of: me.ofx, dye: s.dye, au: me.aura, mayo: s.mayo, wg: me.wgo ? 1 : 0, fx: me.fxp, f: go ? 4 : 6 });
    if (go) q.rx += dt * .0032; q.x = q.rx + (go ? .1 : 0); q.y = q.ry;
    const oc = ctx, k = W / (TS * (me.wgo ? 2.7 : 2.05)); ctx = g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;
    try { drawPlayer(q, W / k / 2 - q.rx * TS, H * .76 / k - (q.ry + .32) * TS, t); } finally { ctx = oc; }
  };
  requestAnimationFrame(loop);
}
