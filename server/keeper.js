'use strict';
// 🧤 NPC goalkeepers at the football ground: they come out while the pitch has 2 players or fewer (so playing alone is a
// shoot-out against a keeper). Each slides along its own goal line after the ball, slower than a shot, so aiming at a corner beats them.
const SPEED = 2.1;          // tiles a second along the goal line
const REACH = .55;          // how far from the keeper's middle a shot is still stopped
const MAX_PLAYERS = 2;
// y = keeper's spot, ball = { y }, cy = the goal's middle, half = the goal mouth's half height, dt = seconds; returns the new y
function step(y, ball, cy, half, dt) {
  const want = cy + (ball.y - cy) * .8, lim = half - .35;           // follows the ball, a little short of the posts
  const ty = Math.max(cy - lim, Math.min(cy + lim, want)), mv = SPEED * dt;
  return Math.abs(ty - y) <= mv ? ty : y + Math.sign(ty - y) * mv;
}
// side 0 = the left goal, 1 = the right one; P = pitch { x, w }; ball = { x, y, vx, vy }; rnd() in [0,1). Changes the ball and
// returns true when the keeper stops it.
function save(side, ky, ball, P, rnd = Math.random) {
  const line = side ? P.x + P.w - .5 : P.x + .5, coming = side ? ball.vx > 0 : ball.vx < 0;
  if (!coming || (side ? ball.x < line : ball.x > line) || Math.abs(ball.y - ky) > REACH) return false;
  ball.x = side ? line - .15 : line + .15; ball.vx = -ball.vx * .55 + (side ? -1 : 1); ball.vy = (rnd() - .5) * 4;
  return true;
}
module.exports = { step, save, SPEED, REACH, MAX_PLAYERS };
