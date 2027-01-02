'use strict';
// 🗑️ beggar trash run (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- beggars: the trash run. A street seen from behind the runner: three lanes. Jump the low things, slide under the washing
// lines, dodge the cars. Three hearts; magnet, umbrella (takes one knock), and a full bag = a few seconds nothing can stop you.
// What a run pays = server/trashrun.js (counts + distance only), so everything here is free to be playful.
let RUN = null;
const RUN_ITEMS = { cup: ['fcup', 5, .27], can: ['reddrink', 8, .13], bottle: ['fbag', 8, .32], coin: ['gcoin', 20, .28] }, RUN_KEY = { cup: 'cups', can: 'cans', bottle: 'bottles', coin: 'coins' };
// kind: 0 = jump over it, 1 = get out of its way, 2 = slide under it · width in lanes
const RUN_OBS = { cone: [0, .62, 'x_cones'], box: [0, .5, 'crate'], fence: [0, .8, '', 'barrier'], hole: [0, .8, '', 'hole'], dog: [0, .78], car: [1, .9], bin: [1, .42, 'o_bin'], line: [2, 1] };
const RUN_CARS = ['w_sedan', 'w_taxi', 'w_tuktuk', 'w_pickup', 'w_songthaew'];
const RUN_ZONE = [['ซอยบ้านไม้', ['#79bdea', '#d8eefb'], '#86b964', ['tree', 'h_cottage1', 'o_lamp', 'h_gable_red', 'o_pottree', 'h_cottage2']], ['ถนนตลาด', ['#f0a45c', '#fde3b0'], '#a5b266', ['w_foodtruck_f', 'o_lamp', 'o_flowercart', 'h_cottage4', 'tree', 'c_hotdog']],
  ['ทางผ่านสวน', ['#8f7cc4', '#f6b9a6'], '#7fae6a', ['tree_pink', 'bench', 'tree_pink', 'flowerbed', 'o_lamp', 'tree_pink']], ['เมืองยามค่ำ', ['#1f2a55', '#5c5a95'], '#4d7560', ['o_lamp', 'h_gable_blue', 'tree_oak', 'o_lamp', 'h_cottage3', 'o_pottree']]], RUN_ZL = 160;
const RUN_BW = { tree: 1.5, tree_oak: 1.5, tree_pink: 1.5, o_lamp: .38, bench: .9, flowerbed: 1, o_pottree: .6, o_flowercart: 1.1, c_hotdog: 1.1, w_foodtruck_f: 1.4 };
const runArt = () => SFT.at || fetch(`assets/shift/shift.json?v=${SFT_V}`).then(r => r.json()).then(j => { SFT.at = j; }).catch(() => { });   // the pictures of the work shifts, used by the small games too
const runSum = g => g.cups * 5 + g.cans * 8 + g.bottles * 8 + g.coins * 20;
function runStart(seed) {
  closePanel(); runArt();
  let w = $('#runWin'); if (!w) { w = document.createElement('div'); w.id = 'runWin'; w.innerHTML = '<canvas id="runCv"></canvas><div class="runHud" id="runHud"><span class="rhL"></span><span class="rhD"></span><span class="rhM"></span><u class="rhF"><s></s><b>ถุงเต็มแล้วลุย!</b></u></div><button class="x" id="runX" title="เลิกวิ่ง"></button><div class="runEnd hidden" id="runEnd"></div><div class="runHelp" id="runHelp"></div>'; document.body.appendChild(w); }
  $('#runHelp').innerHTML = TOUCH_UI ? 'ปัดซ้ายขวา เปลี่ยนเลน<br>ปัดขึ้น กระโดด · ปัดลง สไลด์' : '← → เปลี่ยนเลน · ↑ กระโดด · ↓ สไลด์';
  w.classList.remove('hidden'); $('#runEnd').classList.add('hidden'); $('#runHelp').classList.remove('hidden');
  const r = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(seed || 1);
  RUN = { r, t: 0, v: 11, dist: 0, lane: 0, lx: 0, jt: -9, sl: -9, lt: -9, objs: [], nextZ: 26, row: 0, got: { cups: 0, cans: 0, bottles: 0, coins: 0 }, hp: 3, hurt: -9, bag: 0, fev: -9, mag: -9, shield: 0, crashed: 0, shake: 0, step: 0, last: performance.now(), pops: [], bits: [], best: me.stats?.runBest || 0, zone: 0, big: null };
  $('#runX').onclick = () => runCrash(true);
  const cv = $('#runCv');
  let p0 = null;
  cv.onpointerdown = e => { p0 = { x: e.clientX, y: e.clientY }; };
  // a swipe counts as soon as the finger has travelled far enough, not when it lifts
  cv.onpointermove = e => {
    if (!p0 || !RUN || RUN.crashed) return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) { p0 = null; runMove(dx > 0 ? 1 : -1); }
    else if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx)) { p0 = null; dy < 0 ? runJump() : runSlide(); }
  };
  cv.onpointerup = e => { if (!p0 || !RUN || RUN.crashed) return; p0 = null; const x = e.clientX / innerWidth; if (x < .33) runMove(-1); else if (x > .67) runMove(1); else if (e.clientY > innerHeight * .82) runSlide(); else runJump(); };
  cv.onpointercancel = () => { p0 = null; };
  setTimeout(() => $('#runHelp')?.classList.add('hidden'), 4200);
  FX.play('whoosh'); requestAnimationFrame(runFrame);
}
const runMove = d => { if (!RUN || RUN.crashed) return; const n = Math.max(-1, Math.min(1, RUN.lane + d)); if (n !== RUN.lane) { RUN.lane = n; RUN.lt = RUN.t; FX.play('click'); } };
const runJump = () => { if (!RUN || RUN.crashed) return; if (RUN.t - RUN.jt > .62) { RUN.jt = RUN.t; RUN.sl = -9; FX.play('pop'); } };
const runSlide = () => { if (!RUN || RUN.crashed) return; if (RUN.t - RUN.sl > .5) { RUN.sl = RUN.t; RUN.jt = -9; FX.play('whoosh'); } };
addEventListener('keydown', e => {
  if (!RUN || $('#runWin')?.classList.contains('hidden')) return;
  const k = e.key; e.stopImmediatePropagation(); e.preventDefault();
  if (RUN.crashed) { if ((k === 'Enter' || k === ' ') && !e.repeat) $('#runEnd:not(.hidden) #runOk')?.click(); return; }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') runMove(-1); else if (k === 'ArrowRight' || k === 'd' || k === 'D') runMove(1);
  else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') runJump(); else if (k === 'ArrowDown' || k === 's' || k === 'S') runSlide(); else if (k === 'Escape') runCrash(true);
}, true);
// the next row of the street. At least one lane (or one jump / slide) is always free. Server limits: about 6 pieces and one coin a row.
function runSpawn() {
  const R = RUN, r = R.r, z = R.nextZ, lanes = [-1, 0, 1].sort(() => r() - .5), any = L => L[Math.floor(r() * L.length)], ob = (l, o, m = {}) => R.objs.push({ z, lane: l, o, s: any(RUN_CARS), ...m }), it = (l, dz, i, h) => R.objs.push({ z: z + dz, lane: l, i, h });
  const n = R.row++, low = () => any(['cone', 'box', 'fence', 'hole']), pat = n === 0 ? .7 : n === 1 ? .9 : n === 2 ? .1 : r();
  if (pat < .3) {                                            // one thing in the way (a dog runs across), a line of rubbish in another lane
    const k = r(), a = any([-1, 1]); if (k < .28) ob(a, 'dog', { to: 0, d: -a }); else ob(lanes[0], k < .6 ? 'car' : k < .75 ? 'bin' : low(), { go: k > .45 && k < .6 });
    const free = k < .28 ? -a : lanes[1], q = any(['cup', 'can', 'bottle']); for (let i = 0; i < 4; i++) it(free, i * 2.2, i === 3 && r() < .4 ? 'coin' : q);
  } else if (pat < .5) {                                     // two blockers, one gap with rubbish in it
    ob(lanes[0], r() < .6 ? 'car' : 'bin'); ob(lanes[1], r() < .5 ? 'car' : low()); it(lanes[2], -1.5, 'can'); it(lanes[2], 1.5, 'cup');
  } else if (pat < .78) {                                    // a low thing with rubbish arcing over it: jump through it
    const wide = n && r() < .35; ob(lanes[0], n ? low() : 'cone', { tip: n ? '' : 'กระโดด!' }); if (wide || !n) for (const l of lanes.slice(1)) ob(l, n ? low() : 'cone');
    for (let i = -2; i <= 2; i++) it(lanes[0], i * 1.4, i === 0 && r() < .75 ? 'coin' : 'bottle', 1.3 * (1 - (i / 2.6) ** 2));
  } else if (pat < .92) {                                    // a washing line across the whole street: slide
    ob(0, 'line', { tip: n < 2 || r() < .1 ? 'สไลด์!' : '' }); for (let i = 0; i < 4; i++) it(lanes[0], i * 2 - 2, 'cup');
  } else {                                                   // a zig-zag of rubbish
    let L = lanes[0]; for (let i = 0; i < 6; i++) { it(L, i * 2.4, i === 5 && r() < .65 ? 'coin' : 'can'); if (r() < .4) L = Math.max(-1, Math.min(1, L + (r() < .5 ? -1 : 1))); }
  }
  if (n > 3 && n % 7 === 4) R.objs.push({ z: z + 5.5, lane: any(lanes), p: R.hp < 3 && r() < .45 ? 'heart' : r() < .55 ? 'mag' : 'umb' });
  R.nextZ = z + 14 + r() * 8 - Math.min(5, R.t / 25);
}
const runSay = (t, c = '#ffd34d', s = 24) => RUN.pops.push({ t: performance.now(), txt: t, c, s });
function runHurt(o) {   // a knock: the umbrella takes it, else a heart goes and you slow down for a moment
  const R = RUN; o.done = 1; if (R.shield) { R.shield = 0; R.hurt = R.t - .6; FX.play('pop'); return runSay('ร่มกันไว้!', '#bfe8ff'); }
  if (--R.hp <= 0) return runCrash(false);
  R.hurt = R.t; R.shake = .8; R.v = Math.max(10, R.v * .7); R.bag = Math.max(0, R.bag - .3); FX.play('fail'); if (navigator.vibrate) navigator.vibrate(60); runSay(R.hp === 1 ? 'เหลือหัวใจดวงเดียว!' : 'โอ๊ย!', '#ffb3a6');
}
function runCrash(quit) {
  const R = RUN; if (!R || R.crashed) return;
  R.crashed = performance.now(); $('#runHelp').innerHTML = ''; R.shake = 1; FX.play(quit ? 'click' : 'fail'); if (!quit && navigator.vibrate) navigator.vibrate([80, 40, 120]);
  const g = R.got, d = Math.floor(R.dist), best = R.best, rec = d > best && d >= 50, bonus = rec ? Math.min(100, 20 + Math.floor(d / 10)) : 0;   // same numbers as server/trashrun.js
  const mul = 1 + (me.jx?.pay || 0) / 100, cap = Math.round(500 * mul), val = Math.round((runSum(g) + Math.floor(d / 100) * 10 + bonus) * mul);
  setTimeout(() => {
    const e = $('#runEnd'); e.classList.remove('hidden');
    e.innerHTML = `<h2>${rec ? 'สถิติใหม่!' : quit ? 'เลิกวิ่ง' : 'หมดแรงแล้ว'}</h2><div class="runBig${rec ? ' rec' : ''}"><b>${d}</b> ม.</div><small>${rec ? `โบนัสสถิติ ${money(bonus)}` : best ? `อีก ${best - d + 1} ม. จะทำลายสถิติ ${best} ม.` : 'วิ่งให้ถึง 50 ม. เพื่อตั้งสถิติแรก'}</small>
      <div class="runSum">${Object.entries(RUN_ITEMS).map(([k, i]) => `<span>${SFT.at ? sftPic(i[0], 2.4) : ''}<b>x${g[RUN_KEY[k]]}</b></span>`).join('')}</div><div class="runVal">ขายได้ประมาณ <b>${money(Math.min(cap, val))}</b>${val > cap ? '<small>เต็มเพดานต่อรอบแล้ว</small>' : ''}</div><button class="primary big" id="runOk">เอาไปขาย</button>`;
    $('#runOk').onclick = () => { if (RUN !== R) return; send({ t: 'trashrun.end', ...g, dist: Math.floor(R.dist) }); $('#runWin').classList.add('hidden'); RUN = null; };
    if (rec) FX.play('levelup');
  }, quit ? 100 : 1100);
}
function runStep(R, dt, now) {
  const fev = R.t < R.fev, mag = fev || R.t < R.mag;
  R.t += dt; R.v = Math.min(29, R.v + dt * (R.v < 11 + R.t * .3 ? 2 : 0)); const dz = Math.min(30, R.v + (fev ? 5 : 0)) * dt; R.dist += dz; R.step += dz;
  R.nextZ -= dz; while (R.nextZ < 75) runSpawn();
  if (R.step > 3.1) { R.step = 0; if (R.r() < .5) FX.play('step', ','); }
  R.lx += (R.lane - R.lx) * Math.min(1, dt * 14);
  const u = (R.t - R.jt) / .62, jh = R.jh = u >= 0 && u < 1 ? Math.sin(u * Math.PI) * 1.6 : 0, slide = R.slide = R.t - R.sl < .6;
  for (const o of R.objs) {
    o.z -= dz + (o.go && o.z < 45 ? 3 * dt : 0); if (o.d && o.z < 26) o.lane += (o.to - o.lane) * Math.min(1, dt * 1.6);
    if (o.done) continue;
    if (mag && o.i && o.z < 9 && o.z > -.5) { const q = Math.min(1, dt * 9); o.lane += (R.lx - o.lane) * q; o.h = (o.h || 0) + (jh - (o.h || 0)) * q; }
    if (o.z > .9 || o.z < -.6) { if (o.o && o.z < -.6 && !o.seen) { o.seen = 1; const by = Math.abs(o.lane - R.lx), k = RUN_OBS[o.o][0]; if (!fev && (by < 1.15 && by > .45 && R.t - R.lt < .5 || k !== 1 && by < .45)) { R.bag += .05; if (k === 1) { runSay('เฉียด!', '#c8f7a8', 20); } } } continue; }
    if (o.o !== 'line' && Math.abs(o.lane - R.lx) > .45) continue;
    if (o.i) { if (Math.abs(jh - (o.h || 0)) < 1.1) { o.done = 1; R.got[RUN_KEY[o.i]]++; if (!fev) R.bag += .035; FX.play(o.i === 'coin' ? 'coin' : 'pop'); runSay(`+${RUN_ITEMS[o.i][1]}`, o.i === 'coin' ? '#ffd34d' : '#fff3d0', o.i === 'coin' ? 26 : 19); } }
    else if (o.p) { o.done = 1; FX.play('ding'); if (o.p === 'heart') { R.hp = Math.min(3, R.hp + 1); runSay('หัวใจ +1', '#ffb0b8'); } else if (o.p === 'mag') { R.mag = R.t + 8; runSay('แม่เหล็กดูดขยะ!', '#ffd34d'); } else { R.shield = 1; runSay('ได้ร่มกันชน!', '#bfe8ff'); } }
    else if (RUN_OBS[o.o][0] === 2 ? slide : RUN_OBS[o.o][0] === 0 && jh > .55) continue;
    else if (fev) { o.done = 1; R.bits.push({ ...o, t: now, dx: (R.r() - .5) * 700 }); R.shake = .3; FX.play('chop'); }
    else if (R.t - R.hurt > 1.5) { runHurt(o); if (R.crashed) break; }
  }
  if (R.bag >= 1 && !fev) { R.bag = 0; R.fev = R.t + 6; R.big = { t: now, a: 'ถุงเต็ม!', b: 'ลุยเลย ชนอะไรก็ไม่เจ็บ' }; FX.play('levelup'); }
  const zn = Math.floor(R.dist / RUN_ZL); if (zn !== R.zone) { R.zone = zn; R.big = { t: now, a: RUN_ZONE[zn % 4][0], b: `${zn * RUN_ZL} ม.` }; }
  R.objs = R.objs.filter(o => o.z > -3 && !o.done);
}
const runMix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k))})`; };
function runFrame(now) {
  const R = RUN; if (!R) return;
  const cv = $('#runCv'); if (!cv) return;
  const W = innerWidth, H = innerHeight, dpr = Math.min(TOUCH_UI ? 1.5 : 2, devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const dt = Math.max(0, Math.min(.05, (now - R.last) / 1000)); R.last = Math.max(R.last, now);   // the first frame's time can be a little before runStart: a minus step ran the game backwards (distance -1, runner frame -1 threw, the run froze)
  if (!R.crashed) runStep(R, dt, now);
  const fev = R.t < R.fev && !R.crashed, jh = R.jh || 0;
  const sh = R.shake > .02 ? (R.shake *= .9, (Math.random() - .5) * 14 * R.shake) : 0;
  g.save(); g.translate(sh, 0);
  // object z = how far ahead of the runner it is (it shrinks as you run)
  const y0 = H * .32, D = 5.2, by = H, cx = W / 2 - R.lx * W * .03, lw = Math.min(W * .26, H * .3, 230);
  const S = z => D / (Math.max(-D * .8, z) + D), Y = z => y0 + (by - y0) * S(z), X = (l, z) => cx + l * lw * S(z);
  // the place changes every RUN_ZL metres, its colours blend over the last stretch
  const zi = Math.floor(R.dist / RUN_ZL), zk = Math.max(0, (R.dist % RUN_ZL) / RUN_ZL * 5 - 4), za = RUN_ZONE[zi % 4], zb = RUN_ZONE[(zi + 1) % 4], grass = runMix(za[2], zb[2], zk);
  const sky = g.createLinearGradient(0, 0, 0, y0); sky.addColorStop(0, runMix(za[1][0], zb[1][0], zk)); sky.addColorStop(1, runMix(za[1][1], zb[1][1], zk)); g.fillStyle = sky; g.fillRect(-20, 0, W + 40, y0 + 1);
  g.globalAlpha = .55; g.fillStyle = runMix(za[1][0], '#4a5a70', .45); g.beginPath(); g.moveTo(-20, y0); for (let x = -20; x <= W + 40; x += 20) g.lineTo(x, y0 - 26 - Math.sin(x / 90 + 1) * 14 - Math.sin(x / 37) * 7); g.lineTo(W + 20, y0); g.fill(); g.globalAlpha = 1;
  g.fillStyle = grass; g.fillRect(-20, y0, W + 40, by - y0);
  const quad = (l1, l2, a, b, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(X(l1, b), Y(b)); g.lineTo(X(l2, b), Y(b)); g.lineTo(X(l2, a), Y(a)); g.lineTo(X(l1, a), Y(a)); g.fill(); };
  g.globalAlpha = .1; for (let k = 0; k < 9; k++) { const z = k * 10 - R.dist % 10; quad(-30, 30, Math.max(-2, z), z + 5, '#1c3010'); } g.globalAlpha = 1;
  quad(-2.05, 2.05, -2, 90, '#d9c7a2'); quad(-1.62, 1.62, -2, 90, '#8d7f6c'); quad(-1.55, 1.55, -2, 90, '#5d5a5c');
  g.globalAlpha = .25; for (let k = 0; k < 16; k++) { const z = k * 4 - R.dist % 4; for (const s of [-1, 1]) quad(s * 1.62, s * 2.05, Math.max(-2, z), Math.max(-2, z + .18), '#6b5636'); } g.globalAlpha = 1;
  for (let k = 0; k < 14; k++) { const z1 = k * 6 - R.dist % 6; if (z1 + 2.5 < -1) continue; for (const l of [-.5, .5]) quad(l - .02, l + .02, Math.max(-2, z1), z1 + 2.5, '#f0dfa8'); }
  if (R.best >= 50 && R.best > R.dist - 2 && R.best - R.dist < 60) { const z = R.best - R.dist; quad(-1.55, 1.55, z, z + .7, '#ffd34d'); g.font = `900 ${Math.round(lw * .26 * S(z))}px Kodchasan,sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff3d0'; g.strokeStyle = '#3e2414'; g.lineWidth = 4 * S(z); g.strokeText('สถิติของคุณ', X(0, z), Y(z) - lw * .1 * S(z)); g.fillText('สถิติของคุณ', X(0, z), Y(z) - lw * .1 * S(z)); }
  // everything that stands, far to near: roadside first in the same list
  const L = R.objs.filter(o => o.z < 66), k0 = Math.floor(R.dist / 7);
  for (let k = 0; k < 11; k++) for (const s of [-1, 1]) { const n = k0 + k, z = n * 7 + (s > 0 ? 3 : 0) - R.dist; if (z > -1.5) { const zd = RUN_ZONE[Math.floor(Math.max(0, R.dist + z) / RUN_ZL) % 4][3]; L.push({ z, side: s, b: zd[(n * 5 + (s > 0 ? 2 : 0)) % 6] }); } }
  const oval = (x, y, w) => { g.fillStyle = 'rgba(30,20,10,.28)'; g.beginPath(); g.ellipse(x, y, w * .5, w * .1, 0, 0, 7); g.fill(); };
  let drawn = 0; const runner = () => { drawn = 1; runMe(g, R, X(R.lx, 0), Y(0) - H * .035, Math.min(H * .23, lw * 1.2) / CH_REF, now, jh, fev, lw); };
  for (const o of L.sort((a, b) => b.z - a.z)) {
    if (!drawn && o.z < 0) runner();
    const s = S(o.z), u = lw * s, y = Y(o.z); g.globalAlpha = Math.min(1, (66 - o.z) / 8);
    if (o.b) { const w = (RUN_BW[o.b] || 1.7) * u, x = X(o.side * (2.15 + (RUN_BW[o.b] || 1.7) * .5), o.z); if (x > -w && x < W + w) sftStand(g, sftBld(o.b), x, y, w); continue; }
    const x = X(o.lane, o.z);
    if (o.i || o.p) {
      const gy = y - (o.h || 0) * .55 * u - u * .2, rg = g.createRadialGradient(x, gy, 0, x, gy, u * .32), bob = Math.sin(now / 200 + o.lane * 2) * 4 * s; rg.addColorStop(0, o.p ? 'rgba(170,240,255,.85)' : o.i === 'coin' ? 'rgba(255,215,80,.8)' : 'rgba(255,250,210,.65)'); rg.addColorStop(1, 'rgba(255,240,180,0)'); oval(x, y, u * .25); g.fillStyle = rg; g.beginPath(); g.arc(x, gy, u * .32, 0, 7); g.fill();
      if (o.p) runPower(g, o.p, x, gy - bob, u * .4); else sftDraw(g, RUN_ITEMS[o.i][0], x, gy + u * .17 - bob, RUN_ITEMS[o.i][2] * u);
    } else runOb(g, o, x, y, u, now, oval);
    if (o.tip && o.z < 34) { const f = Math.max(17, 34 * s); g.globalAlpha = 1; g.font = `900 ${f}px Kodchasan,sans-serif`; g.textAlign = 'center'; g.lineWidth = f / 5; g.strokeStyle = '#3e2414'; g.fillStyle = '#ffe28a'; const ty = Math.max(H * .2, y - (o.o === 'line' ? 1.25 : .85) * u); g.strokeText(o.tip, X(0, o.z), ty); g.fillText(o.tip, X(0, o.z), ty); }
  }
  g.globalAlpha = 1; if (!drawn) runner();
  for (const b of R.bits) { const q = (now - b.t) / 600; if (q > 1) continue; g.save(); g.globalAlpha = 1 - q; g.translate(X(b.lane, 1) + b.dx * q, Y(1) - Math.sin(q * 2.6) * H * .4); g.rotate(q * 7); runOb(g, b, 0, 0, lw * .8, now, () => { }); g.restore(); } R.bits = R.bits.filter(b => now - b.t < 600);
  if (fev) { g.strokeStyle = 'rgba(255,236,170,.5)'; g.lineWidth = 3; for (let i = 0; i < 16; i++) { const a = i * 2.4, q = (now / 420 + i * .37) % 1, r1 = W * (.25 + q * .6); g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, y0 + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r1 * 1.15, y0 + Math.sin(a) * r1 * 1.15); g.stroke(); } }
  const px = X(R.lx, 0); R.pops = R.pops.filter(p => now - p.t < 800).slice(-7);
  g.textAlign = 'center'; R.pops.forEach((p, i) => { const u = (now - p.t) / 800; g.globalAlpha = Math.min(1, 2 - u * 2); g.font = `900 ${p.s}px Kodchasan,sans-serif`; g.fillStyle = p.c; g.strokeStyle = '#2a1a0e'; g.lineWidth = 5; const x = Math.max(90, Math.min(W - 90, px + (p.s < 27 && p.txt[0] === '+' ? 54 + i % 3 * 12 : 0))), y = Y(0) - H * .3 - u * 56 - i % 3 * 16; g.strokeText(p.txt, x, y); g.fillText(p.txt, x, y); }); g.globalAlpha = 1;
  if (R.big && now - R.big.t < 1900 && !R.crashed) { const q = (now - R.big.t) / 1900, a = Math.min(1, q * 7, (1 - q) * 5), f = Math.min(44, W * .09); g.globalAlpha = a; g.fillStyle = '#fff6dc'; g.strokeStyle = '#3e2414'; g.lineWidth = 7; g.font = `900 ${f}px Kodchasan,sans-serif`; const y = H * .25; g.strokeText(R.big.a, W / 2, y); g.fillText(R.big.a, W / 2, y); g.font = `800 ${f * .45}px Kodchasan,sans-serif`; g.lineWidth = 5; g.strokeText(R.big.b, W / 2, y + f * .7); g.fillText(R.big.b, W / 2, y + f * .7); g.globalAlpha = 1; }
  g.restore();
  if (now - (R.hudT || 0) > 90) { R.hudT = now; const h = $('#runHud'), set = (c, t) => { const e = h.querySelector(c); if (e.dataset.v !== t) { e.dataset.v = t; e.innerHTML = t; } };
    set('.rhL', [1, 2, 3].map(i => `<i class="${i <= R.hp ? 'on' : ''}"></i>`).join('') + (R.shield && SFT.at ? sftPic('brolly', 1.5) : '')); set('.rhD', `<b>${Math.floor(R.dist)}</b> ม.`); set('.rhM', `${SFT.at ? sftPic('gcoin', 1.2) : ''}<b>${runSum(R.got) + Math.floor(R.dist / 100) * 10}</b>`);
    const f = h.querySelector('.rhF'); f.classList.toggle('on', fev); f.firstChild.style.transform = `scaleX(${fev ? (R.fev - R.t) / 6 : Math.min(1, R.bag)})`; }
  if (!(R.crashed && now - R.crashed > 3000)) requestAnimationFrame(runFrame);
}
function runOb(g, o, x, y, u, now, oval) {
  const K = RUN_OBS[o.o], w = K[1] * u;
  if (o.o === 'line') {   // washing between two poles, high enough to slide under
    const a = x - 1.6 * u, b = x + 1.6 * u, top = y - u * 1.02, sag = u * .1, at = q => top + Math.sin(q * Math.PI) * sag; g.strokeStyle = '#6b4a2a'; g.lineWidth = Math.max(2, u * .06); for (const p of [a, b]) { g.beginPath(); g.moveTo(p, y); g.lineTo(p, top - u * .1); g.stroke(); }
    g.strokeStyle = '#f4ecd2'; g.lineWidth = Math.max(1, u * .02); g.beginPath(); g.moveTo(a, top); g.quadraticCurveTo(x, top + sag * 2, b, top); g.stroke();
    ['#d9705f', '#f3e6c8', '#6f9fc4', '#e0b252', '#8fb36a', '#c58ab0'].forEach((c, i) => { const q = (i + .5) / 6, X = a + (b - a) * q, Y = at(q), W = u * .4, h = u * (i % 2 ? .52 : .44), s = Math.sin(now / 300 + i) * u * .03; g.fillStyle = c; g.strokeStyle = '#3e2414'; g.lineWidth = Math.max(1, u * .02); g.beginPath();
      if (i % 2) { g.moveTo(X - W / 2, Y); g.lineTo(X + W / 2, Y); g.lineTo(X + W / 2 + s, Y + h); g.lineTo(X - W / 2 + s, Y + h); } else { const v = W * .28; g.moveTo(X - v, Y); g.lineTo(X + v, Y); g.lineTo(X + W * .6, Y + h * .3); g.lineTo(X + W * .42, Y + h * .48); g.lineTo(X + v + s, Y + h * .38); g.lineTo(X + v + s, Y + h); g.lineTo(X - v + s, Y + h); g.lineTo(X - v + s, Y + h * .38); g.lineTo(X - W * .42, Y + h * .48); g.lineTo(X - W * .6, Y + h * .3); }
      g.closePath(); g.fill(); g.stroke(); }); return;
  }
  if (o.o !== 'hole') oval(x, y, w);
  if (o.o === 'car') sftStand(g, sftBld(`${o.s}_${o.go ? 'f' : 'b'}`), x, y + u * .02, w); else if (o.o === 'dog') { g.save(); g.translate(x, y); if (o.d < 0) g.scale(-1, 1); sftDraw(g, Math.floor(now / 130) % 2 ? 'pup0' : 'pup1', 0, 0, w); g.restore(); }
  else if (K[2]) sftStand(g, sftBld(K[2]), x, y, w); else sftDraw(g, K[3], x, y + (o.o === 'hole' ? w * .16 : 0), w);
}
function runPower(g, p, x, y, w) {
  if (p === 'umb') return sftDraw(g, 'brolly', x, y + w * .5, w * 1.1);
  g.lineJoin = 'round'; if (p === 'heart') { const s = w * .5; g.beginPath(); g.moveTo(x, y + s * .85); g.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .7, y - s * 1.1, x, y - s * .35); g.bezierCurveTo(x + s * .7, y - s * 1.1, x + s * 1.5, y - s * .1, x, y + s * .85); g.fillStyle = '#e2574c'; g.strokeStyle = '#3e2414'; g.lineWidth = w * .09; g.stroke(); g.fill(); return; }
  for (const [c, l] of [['#3e2414', .38], ['#d9483b', .24]]) { g.strokeStyle = c; g.lineWidth = w * l; g.beginPath(); g.moveTo(x - w * .32, y - w * .4); g.lineTo(x - w * .32, y); g.arc(x, y, w * .32, Math.PI, 0, true); g.lineTo(x + w * .32, y - w * .4); g.stroke(); } g.fillStyle = '#f4ecd2'; for (const s of [-.32, .32]) g.fillRect(x + (s - .12) * w, y - w * .4, w * .24, w * .18);
}
function runMe(g, R, x, y, k, now, jh, fev, lw) {   // the runner, from behind
  const slide = R.slide && !R.crashed, hurt = R.t - R.hurt < 1.5 && !R.crashed && Math.floor(now / 90) % 2, h = CH_REF * k;
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y, h * .24 * (1 - jh * .2), h * .06, 0, 0, 7); g.fill();
  if (fev || R.t < R.mag && !R.crashed) { const rg = g.createRadialGradient(x, y - h * .5, h * .1, x, y - h * .5, h * .85); rg.addColorStop(0, fev ? 'rgba(255,214,90,.75)' : 'rgba(255,150,130,.4)'); rg.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = rg; g.beginPath(); g.arc(x, y - h * .5, h * .85, 0, 7); g.fill(); }
  if (slide || fev) { g.fillStyle = 'rgba(236,222,190,.7)'; for (let i = 0; i < 5; i++) { const q = (now / 260 + i * .2) % 1; g.globalAlpha = .7 * (1 - q); g.beginPath(); g.arc(x + (i - 2) * h * .13, y + q * h * .08, h * .05 * (1 + q), 0, 7); g.fill(); } g.globalAlpha = 1; }
  g.save(); g.globalAlpha = hurt ? .45 : 1; g.translate(x, y - jh * lw * .36); if (slide) { g.rotate(-.16); g.scale(1.12, .55); } else g.rotate((R.lane - R.lx) * .14);
  if (chImg) drawCharTo(g, { of: 'beggar', g: me.gender, lk: me.look || {} }, 0, 0, k, 'back', R.crashed ? 0 : Math.floor(R.dist / 1.4) % 4);
  const w = h * (.2 + .16 * Math.min(1, fev ? 1 : R.bag)); sftDraw(g, 'fbag', 0, -h * .16, w); g.restore();   // the bag on your back grows as it fills
  if (R.shield) sftDraw(g, 'brolly', x + h * .1, y - jh * lw * .36 - h * (slide ? .35 : .72), h * .62);
  if (R.crashed) for (let i = 0; i < 3; i++) { const a = now / 260 + i * 2.1; sftDraw(g, 'star', x + Math.cos(a) * h * .28, y - h * .95 + Math.sin(a) * h * .07, h * .14); }
}
