'use strict';
// ⚽ the football ground: one shared ball: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), KEEPER = require('./keeper');
module.exports = town => {
const {
  areaId, cd, joy, markMe, now, online, stat, toast, zoneId,
} = town;

// ------------------------------------------------------------------ ⚽ the football ground: one shared ball, simulated here (10 Hz).
// Walk into the ball to dribble it; the kick button (near the ball) shoots it the way you aim. Across the goal line between the
// posts = a goal for the other side; the last player to touch it is the scorer. The ball bounces off the touchlines.
const FB = { x: 0, y: 0, vx: 0, vy: 0, sc: [0, 0], last: null, lastName: '', resetAt: 0, quietAt: 0, sentAt: 0, moved: true };
const FBP = D.FOOTBALL.pitch, FB_R = .22, FB_GOAL = D.FOOTBALL.goalH / 2;
function fbCentre() { FB.x = FBP.x + FBP.w / 2; FB.y = FBP.y + FBP.h / 2; FB.vx = FB.vy = 0; FB.moved = true; }
fbCentre();
const fbPlayers = () => [...online.values()].filter(o => !o.down && zoneId(o) === 'field');
const fbNear = o => areaId(o) === 'town' && Math.abs(o.x - (FBP.x + FBP.w / 2)) < 30 && Math.abs(o.y - (FBP.y + FBP.h / 2)) < 22;   // close enough to see the pitch
function fbSend(extra) {
  const m = JSON.stringify({ t: 'ball', x: +FB.x.toFixed(2), y: +FB.y.toFixed(2), vx: +FB.vx.toFixed(2), vy: +FB.vy.toFixed(2), sc: FB.sc, gk: FB.gk ? FB.gk.map(v => +v.toFixed(2)) : 0, ...extra });
  for (const o of online.values()) if (o.ws?.readyState === 1 && fbNear(o)) o.ws.send(m);
}
function fbTick(t, dt) {
  const ps = fbPlayers();
  for (const a of online.values()) { a._fbx = a._fbx ?? a.x; a._fby = a._fby ?? a.y; }
  if (!ps.length) { for (const a of online.values()) { a._fbx = a.x; a._fby = a.y; } if (t > FB.quietAt && (FB.sc[0] || FB.sc[1] || FB.x !== FBP.x + FBP.w / 2)) { FB.sc = [0, 0]; fbCentre(); } if (t > FB.sentAt + 2000) { FB.sentAt = t; fbSend(); } return; }   // people walking past still see the ball
  FB.quietAt = t + 5 * 60e3;   // nobody on the ground for 5 minutes: the score is wiped and the ball goes back to the spot
  if (FB.resetAt) { if (t > FB.resetAt) { FB.resetAt = 0; fbCentre(); fbSend(); } }
  else {
    // dribbling: a player walking into the ball pushes it along a little faster than they walk
    for (const a of ps) {
      const mx = (a.x - a._fbx) / Math.max(dt, .05), my = (a.y - a._fby) / Math.max(dt, .05), sp = Math.hypot(mx, my);
      const dx = FB.x - a.x, dy = FB.y - (a.y - .1), d = Math.hypot(dx, dy);
      if (d < .55 && sp > .5 && sp < 15 && (mx * dx + my * dy) > 0) {
        const k = Math.min(1.3 * sp, 7) / sp; FB.vx = mx * k; FB.vy = my * k;
        const nx = d ? dx / d : mx / sp, ny = d ? dy / d : my / sp; FB.x = a.x + nx * .56; FB.y = a.y - .1 + ny * .56;
        fbTouch(a);
      }
    }
    const cy = FBP.y + FBP.h / 2, gkOn = ps.length <= KEEPER.MAX_PLAYERS;   // 🧤 NPC keepers come out when 2 or fewer play (rules: server/keeper.js)
    if (gkOn) { const o = FB.gk || [cy, cy]; FB.gk = o.map(y => KEEPER.step(y, FB, cy, FB_GOAL, dt)); if (FB.gk.some((y, i) => Math.abs(y - o[i]) > .01)) FB.moved = true; } else if (FB.gk) { FB.gk = null; FB.moved = true; }
    const n = 4; for (let i = 0; i < n; i++) {
      FB.x += FB.vx * dt / n; FB.y += FB.vy * dt / n;
      if (FB.gk && [0, 1].some(sd => KEEPER.save(sd, FB.gk[sd], FB, FBP))) { FB.last = null; fbSend({ save: 1 }); continue; }
      if (fbEdges()) break;
    }
    const f = Math.exp(-1.1 * dt); FB.vx *= f; FB.vy *= f;
    if (Math.hypot(FB.vx, FB.vy) < .08) FB.vx = FB.vy = 0;
    if (FB.vx || FB.vy) FB.moved = true;
  }
  for (const a of online.values()) { a._fbx = a.x; a._fby = a.y; }
  if (FB.moved || t > FB.sentAt + 2000) { FB.moved = false; FB.sentAt = t; fbSend(); }
}
function fbTouch(a) { if (FB.last !== a.id) { FB.last = a.id; FB.lastName = a.name; } }
// keep the ball on the pitch; returns true once a goal is scored
function fbEdges() {
  const cy = FBP.y + FBP.h / 2, inMouth = Math.abs(FB.y - cy) < FB_GOAL - FB_R;
  if (FB.x < FBP.x + FB_R || FB.x > FBP.x + FBP.w - FB_R) {
    if (inMouth) { if (FB.x < FBP.x - .3 || FB.x > FBP.x + FBP.w + .3) { fbGoal(FB.x < FBP.x ? 1 : 0); return true; } }
    else { FB.x = Math.max(FBP.x + FB_R, Math.min(FBP.x + FBP.w - FB_R, FB.x)); FB.vx *= -.6; }
  }
  if (FB.x < FBP.x || FB.x > FBP.x + FBP.w) { const lo = cy - FB_GOAL + FB_R, hi = cy + FB_GOAL - FB_R; if (FB.y < lo || FB.y > hi) { FB.y = Math.max(lo, Math.min(hi, FB.y)); FB.vy *= -.6; } }   // inside the net
  if (FB.y < FBP.y + FB_R || FB.y > FBP.y + FBP.h - FB_R) { FB.y = Math.max(FBP.y + FB_R, Math.min(FBP.y + FBP.h - FB_R, FB.y)); FB.vy *= -.6; }
  return false;
}
// side: 0 = the blue team (attacks the right-hand goal) scored, 1 = the pink team (attacks the left-hand goal) scored
function fbGoal(side) {
  FB.sc[side]++; FB.vx = FB.vy = 0; FB.resetAt = now() + 2500;
  const a = FB.last && online.get(FB.last), who = a ? a.name : 'ใครสักคน';
  if (a && zoneId(a) === 'field') { joy(a, 4); stat(a, 'goals'); markMe(a); }
  fbSend({ goal: side, by: who });
  for (const o of fbPlayers()) toast(o, `⚽ โกล! ${who} ยิงเข้า · ${FB.sc[0]} - ${FB.sc[1]}`, '🥅', false);
  FB.last = null;
}
function fbKick(a, m) {
  if (zoneId(a) !== 'field' || a.down || FB.resetAt || !cd(a, 'kick', 350, true)) return;
  const d = Math.hypot(FB.x - a.x, FB.y - (a.y - .1)); if (d > 1.3) return;
  let dx = +m.dx || 0, dy = +m.dy || 0, l = Math.hypot(dx, dy);
  if (!l || !isFinite(l)) { dx = FB.x - a.x; dy = FB.y - (a.y - .1); l = Math.hypot(dx, dy) || 1; }
  const p = Math.max(.4, Math.min(1, +m.p || 1)), sp = 5 + 5 * p;
  FB.vx = dx / l * sp; FB.vy = dy / l * sp; fbTouch(a); FB.moved = true;
  fbSend({ kick: a.id });
}

return {
  fbKick, fbTick,
};
};
