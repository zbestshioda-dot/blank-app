'use strict';
// 🛵 rider rival + the race for the customer (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- riders: the orange rival in town, and the race: he shows what he is about to do, you pick the answer and hit the needle.
// Rules = server/rbattle.js (it sends his next move as `tell`; the page sends the move and how well the needle was hit)
let RIVAL = null;
function rivalEnts(ents, vis) {
  const r = me?.rival, P0 = P.get(myId);
  if (!r || !P0 || areaOf(P0.x, P0.y)?.id !== 'town') { RIVAL = null; return; }
  if (!RIVAL || RIVAL.name !== r.name) RIVAL = { id: 'rival', staff: 1, career: 'rider', c: 'rider', of: 'rider', dye: 'orange', g: 'm', lk: { hair: 'black' }, name: r.name, short: r.name, x: r.x, y: r.y, rx: r.x, ry: r.y, f: 6, dz: [] };
  const t = performance.now(); RIVAL.f = (t / 900 | 0) % 2 ? 6 : 2;
  if (vis(r.x, r.y, 3)) { ents.push([r.y + .3, 4, RIVAL]); ents.push([r.y + .31, 7, { k: 'mark', x: r.x, y: r.y }]); }
}
// your move: [key, icon, name, the move of his it answers] · his move: what you see just before it
const RBM = [['cut', '↗️', 'มุดทางลัด', 'แก้ทางปาดหน้า'], ['dash', '🔥', 'บิดคันเร่ง', 'แก้ทางเข้าโค้ง'], ['honk', '📣', 'บีบแตรสู้', 'แก้ทางตะโกน'], ['smile', '😊', 'ยิ้มให้ลูกค้า', 'แก้ทางโทร · ฟื้นแรงใจ']];
const RB_TELL = { block: ['↙️', ['เบี่ยงรถเข้ามาใกล้', 'เหลือบมองเลนของคุณ']], corner: ['↩️', ['เอียงตัวเตรียมเข้าโค้ง', 'ขยับไปชิดขอบถนน']], shout: ['😤', ['สูดลมหายใจเข้าลึก', 'หันมาทำหน้าดุ']], call: ['📱', ['ล้วงกระเป๋าหาอะไรสักอย่าง', 'ชำเลืองดูหน้าจอ']] };
let RB = null;
function rbOpen(st) {
  runArt(); closePanel();
  let w = $('#rbWin'); if (!w) { w = document.createElement('div'); w.id = 'rbWin'; document.body.appendChild(w); }
  w.innerHTML = `<canvas id="rbCv"></canvas><div class="rbTop"><div class="rbBox"><b data-raw>${esc(st.me.name)}</b><u><s id="rbMeHp"></s></u></div><i>VS</i><div class="rbBox foe"><b data-raw>${esc(st.foe.name)}</b><u><s id="rbFoeHp"></s></u></div></div>
    <div class="rbBottom"><div class="rbText" id="rbText"></div><div class="rbMenu hidden" id="rbMenu"></div><div class="rbGo hidden" id="rbGo"><div class="rbBar"><b></b><em></em><i></i></div><button class="primary big">แตะตอนเข็มถึงสีทอง</button></div></div>`;
  w.classList.remove('hidden');
  RB = { st, busy: true, t0: performance.now(), shown: { me: st.me.hp, foe: st.foe.hp }, me: { x: .3, of: { ...pplMe(), of: 'rider' } }, foe: { x: .62, of: { of: 'rider', dye: 'orange', g: 'm', lk: { hair: 'black' } } }, cust: wgFolk(st.cust, /ลุง|พี่/.test(st.cust) ? 'm' : 'f', ''), pops: [], fx: [], run: 0, last: performance.now(), n: 0 };
  $('#rbGo').onpointerdown = e => { e.preventDefault(); rbHit(); }; $('#rbCv').onpointerdown = () => { if (RB?.nd) rbHit(); else RB && (RB.skip = 1); };
  rbBars(); FX.play('notice'); requestAnimationFrame(rbFrame);
  rbTell(`${st.foe.name} จะแย่งส่งของให้${st.cust}! ใครแรงใจหมดก่อนแพ้`); rbWait(1900, rbMenu);
}
const rbTell = t => { const e = $('#rbText'); if (e) e.textContent = t; };
const rbWait = (ms, fn) => { const R = RB; R.skip = 0; const t0 = performance.now(), f = () => { if (RB !== R) return; const q = performance.now() - t0; if (q >= ms || R.skip && q > 350) return fn(); setTimeout(f, 40); }; f(); };
function rbBars() {
  if (!RB) return; const s = RB.st, sh = RB.shown;
  for (const [id, hp, max] of [['#rbFoeHp', sh.foe, s.foe.max], ['#rbMeHp', sh.me, s.me.max]]) { const e = $(id); if (!e) return; const f = Math.max(0, hp / max); e.style.width = f * 100 + '%'; e.className = f > .5 ? '' : f > .22 ? 'mid' : 'low'; }
}
function rbMenu() {
  if (!RB) return; RB.busy = false; RB.act = null; RB.n++; const mn = $('#rbMenu'), m = RB.st.me, T = RB_TELL[RB.st.tell]; RB.say = T ? { i: T[0], t: T[1][RB.n % 2] } : null;
  rbTell(T ? `${RB.st.foe.name}${T[1][RB.n % 2]}...` : 'จะทำอะไรดี');
  mn.innerHTML = RBM.map(([k, i, l, d]) => `<button data-rb="${k}" ${k === 'smile' && m.cd > 0 ? 'disabled' : ''}><i>${i}</i><b>${l}</b><small>${k === 'smile' && m.cd > 0 ? `พักอีก ${m.cd} รอบ` : d}</small></button>`).join('') + `<button class="lt" data-rb="drink" ${m.drinks ? '' : 'disabled'}>🧃 เครื่องดื่ม x${m.drinks}</button><button data-rb="run" class="lt">ยอมถอย</button>`;
  mn.classList.remove('hidden');
  mn.querySelectorAll('[data-rb]').forEach(b => b.onclick = () => { if (RB.busy) return; RB.busy = true; mn.classList.add('hidden'); FX.play('click'); const k = b.dataset.rb; if (k === 'drink' || k === 'run') return send({ t: 'rb', mv: k }); rbAim(k); });
}
// the needle runs up and down the bar: gold = right on it, green = good, else half as strong. It runs faster as the race goes on
function rbAim(mv) {
  const z = .22 + Math.random() * .56, el = $('#rbGo'), R = RB; el.classList.remove('hidden'); el.querySelector('b').style.left = (z - .16) * 100 + '%'; el.querySelector('em').style.left = (z - .055) * 100 + '%'; rbTell(RBM.find(m => m[0] === mv)[2] + '!');
  const nd = R.nd = { mv, z, t0: performance.now(), P: Math.max(900, 1500 - R.n * 90), at: 0 }, i = el.querySelector('i');
  const f = () => { if (RB !== R || R.nd !== nd) return; const q = (performance.now() - nd.t0) / nd.P; nd.at = 1 - Math.abs(q * 2 % 2 - 1); i.style.left = nd.at * 100 + '%'; if (q > 4) return rbHit(); requestAnimationFrame(f); }; f();
}
function rbHit() {
  const n = RB?.nd; if (!n || performance.now() - n.t0 < 180) return; RB.nd = null; const d = Math.abs(n.at - n.z), q = d <= .055 ? 2 : d <= .16 ? 1 : 0; $('#rbGo').classList.add('hidden');
  FX.play(q === 2 ? 'ding' : 'click'); rbPop('me', q === 2 ? 'เป๊ะ!' : q ? 'ดี' : 'พลาดจังหวะ', q === 2 ? '#ffd34d' : q ? '#d8f5b0' : '#ffb3a6'); if (navigator.vibrate) navigator.vibrate(q === 2 ? 40 : 15); send({ t: 'rb', mv: n.mv, q });
}
const rbPop = (who, txt, c = '#fff3d0', s = 24) => RB.pops.push({ who, txt, c, s, t: performance.now(), k: RB.pops.filter(p => p.who === who && performance.now() - p.t < 700).length });
function rbResult(m) {
  if (m.start) return rbOpen(m.st);
  if (!RB) return;
  RB.say = null; const ev = m.ev || [], name = w => w === 'me' ? 'คุณ' : RB.st.foe.name;
  const one = i => {
    if (!RB) return; const e = ev[i]; if (!e) { if (m.st) { RB.st = { ...RB.st, ...m.st }; RB.shown = { me: m.st.me.hp, foe: m.st.foe.hp }; rbBars(); } if (!m.end) return rbMenu(); RB.end = m.end; RB.endT = performance.now(); return rbWait(m.end === 'run' ? 900 : 2600, () => { $('#rbWin').classList.add('hidden'); RB = null; }); }
    const o = e.who === 'me' ? 'foe' : 'me'; RB.act = e.mv ? { who: e.who, mv: e.mv, t: performance.now(), stop: e.stop } : null;
    rbTell(e.mv ? e.stop ? `${name('foe')}จะ${e.text} แต่โดนคุณแก้ทาง!` : `${name(e.who)}${e.text}${e.miss && !e.text.includes('...') ? ' แต่พลาด' : e.ans ? ' แก้ทางสำเร็จ!' : ''}` : e.text);
    if (e.win) FX.play('levelup'); else if (e.lose) FX.play('lose'); else if (e.mv) FX.play(e.mv === 'honk' || e.mv === 'shout' ? 'notice' : e.mv === 'smile' || e.mv === 'call' || e.mv === 'drink' ? 'heal' : 'whoosh');
    if (e.ans) rbPop('me', 'แก้ทาง!', '#ffe28a', 28); if (e.stop) rbPop('foe', 'ทำไม่ได้', '#fff3d0', 20); if (e.miss) rbPop(e.who, 'พลาด', '#ffb3a6', 22);
    setTimeout(() => {
      if (!RB) return; if (e.dmg) { RB.shown[o] = Math.max(0, RB.shown[o] - e.dmg); RB.fx.push({ k: 'hit', who: o, t: performance.now() }); rbPop(o, `-${e.dmg}`, '#ffb3a6', 24 + Math.min(14, e.dmg / 5)); RB.shake = performance.now(); FX.play(e.ans || e.q === 2 ? 'bite' : 'fail'); if (navigator.vibrate) navigator.vibrate(e.ans ? 80 : 35); }
      if (e.heal) { RB.shown[e.who] += e.heal; rbPop(e.who, `+${e.heal}`, '#c8f7a8'); } if (e.debuff) rbPop(o, 'เสียขวัญ แรงลดลง', '#e2ccff', 19); rbBars();
    }, 420);
    rbWait(e.stop ? 750 : e.win || e.lose ? 700 : 1350, () => one(i + 1));
  }; one(0);
}
function rbFrame(now) {
  const R = RB, cv = $('#rbCv'); if (!R || !cv) return; const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(TOUCH_UI ? 1.75 : 2, devicePixelRatio || 1); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  const g = cv.getContext('2d'), dt = Math.max(0, Math.min(.05, (now - R.last) / 1000)); R.last = now; g.setTransform(d, 0, 0, d, 0, 0);
  const A = R.act && now - R.act.t < 1100 ? R.act : null, q = A ? (now - A.t) / 1100 : 0, hop = Math.sin(Math.min(1, q) * Math.PI), dash = A && A.mv === 'dash', sh = R.shake && now - R.shake < 320 ? Math.sin((now - R.shake) / 20) * 5 * (1 - (now - R.shake) / 320) : 0;
  R.run += dt * (R.end && R.end !== 'run' ? 1.5 : dash ? 9 : 5.2); g.save(); g.translate(sh, 0);
  const U = Math.min(H * .33, W * .34), hy = H * .5, y1 = H * .71, y2 = H * .93, u = U;   // U = how long a bike is
  const sky = g.createLinearGradient(0, 0, 0, hy); sky.addColorStop(0, '#f2a65e'); sky.addColorStop(1, '#fde9bd'); g.fillStyle = sky; g.fillRect(-9, 0, W + 18, hy + 1);
  g.fillStyle = '#fff3d6aa'; for (let i = 0; i < 4; i++) { const x = W + 90 - (R.run * 14 + i * 260) % (W + 260), y = H * (.17 + i % 3 * .07); for (const [a, b, r] of [[-26, 4, 15], [0, 0, 22], [27, 5, 14]]) { g.beginPath(); g.ellipse(x + a, y + b, r * 1.4, r * .8, 0, 0, 7); g.fill(); } }
  g.fillStyle = '#c98d6a88'; g.beginPath(); g.moveTo(-9, hy); for (let x = -9; x <= W + 18; x += 14) g.lineTo(x, hy - H * .13 - Math.sin((x + R.run * 9) / 70) * H * .035 - Math.sin((x + R.run * 9) / 31) * H * .02); g.lineTo(W + 9, hy); g.fill();
  g.fillStyle = '#9fb06a'; g.fillRect(-9, hy, W + 18, H); const row = (L, sp, gap, by, wf) => { const o = R.run * sp, n0 = Math.floor(o / gap) - 1; for (let n = n0; n * gap - o < W + gap; n++) { const b = L[(n % L.length + L.length) % L.length]; sftStand(g, sftBld(b), n * gap - o, by, wf(b)); } };
  row(['h_cottage1', 'tree', 'h_gable_red', 'h_cottage3', 'tree_pink', 'h_gable_blue', 'tree_oak'], u * .55, u * 1.02, hy + H * .035, b => u * (b[0] === 'h' ? 1.05 : .9));
  g.fillStyle = '#dcc79c'; g.fillRect(-9, hy + H * .03, W + 18, H * .06); g.fillStyle = '#5f5b5d'; g.fillRect(-9, hy + H * .09, W + 18, H); g.fillStyle = '#f0dfa8'; for (let x = -(R.run * u % (u * .9)); x < W; x += u * .9) g.fillRect(x, H * .765, u * .42, Math.max(2, H * .009));
  row(['o_lamp', 'o_pottree', 'o_lamp', 'bench'], u, u * 2.3, hy + H * .085, b => u * (b === 'bench' ? .55 : b === 'o_lamp' ? .2 : .32));
  // who has more heart left rides ahead
  const lead = R.shown.me / R.st.me.max - R.shown.foe / R.st.foe.max, E = R.end && R.end !== 'run' ? Math.min(1, (now - R.endT) / 1300) : 0, m0 = R.end === 'win' ? 1 : -1; const go = (o, x) => { o.x += (x - o.x) * Math.min(1, dt * 2.2); };
  go(R.me, E ? (m0 > 0 ? .56 : .22) : R.end ? -.4 : .36 + lead * .2); go(R.foe, E ? (m0 > 0 ? -.5 : 1.5) : R.end ? 1.5 : .64 - lead * .2);
  const bike = (who, o, veh, y) => {
    const a = A?.who === who ? A : null, hit = R.fx.find(f => f.who === who && now - f.t < 450), sx = who === 'me' ? 1 : -1; let X = o.x * W, Yy = y, rot = Math.sin(now / 90 + sx) * .008; X = Math.max(-U * 2, X);
    if (a) { if (a.mv === 'dash') { X += hop * U * .55; rot -= hop * .16; } if (a.mv === 'cut') { X += hop * U * .5; Yy += hop * H * .035; rot += Math.sin(q * 6.3) * .12; } if (a.mv === 'block' && !a.stop) { X -= hop * U * .4; Yy += hop * H * .09; } if (a.mv === 'corner' && !a.stop) { X += hop * U * .45; rot += hop * .22; } if (a.stop) rot += Math.sin(now / 40) * .05; }
    else if (who === 'foe' && R.say && !R.end) { if (R.st.tell === 'block') Yy += H * .02; if (R.st.tell === 'corner') rot += .09; }
    if (hit) { const h = (now - hit.t) / 450; X -= Math.sin(h * Math.PI) * U * .16; rot += Math.sin(now / 26) * .06 * (1 - h); }
    g.fillStyle = '#2a1a0e44'; g.beginPath(); g.ellipse(X, Yy, U * .46, U * .06, 0, 0, 7); g.fill();
    for (let i = 0; i < 3; i++) { const p = (now / 500 + i / 3) % 1; g.globalAlpha = .5 * (1 - p); g.fillStyle = '#efe4cd'; g.beginPath(); g.arc(X - U * (.48 + p * .4), Yy - U * (.08 + p * .1), U * (.03 + p * .05), 0, 7); g.fill(); } g.globalAlpha = 1;
    if (a?.mv === 'dash') for (let i = 0; i < 6; i++) { const p = (now / 220 + i / 6) % 1; g.fillStyle = p < .4 ? '#ffe28a' : '#ff8a3c'; g.globalAlpha = 1 - p; g.beginPath(); g.arc(X - U * (.44 + p * .5), Yy - U * .14 + Math.sin(i * 9) * U * .05, U * .075 * (1 - p * .6), 0, 7); g.fill(); } g.globalAlpha = 1;
    g.save(); g.translate(X, Yy + Math.sin(now / 70 + sx) * .8); g.rotate(rot); if (hit && Math.floor(now / 70) % 2) g.globalAlpha = .5;
    if (chImg) drawCharTo(g, o.of, -U * .06, -U * .2, U * 1.02 / CH_REF, 'side', 0, false); const im = sftBld(veh); if (im.naturalWidth) { g.scale(-1, 1); const h = U * im.naturalHeight / im.naturalWidth; g.drawImage(im, -U / 2, -h, U, h); } g.restore();
    if (a && !a.stop && (a.mv === 'honk' || a.mv === 'shout')) { g.lineWidth = 4; for (let i = 0; i < 3; i++) { const p = (q * 2 + i / 3) % 1; g.globalAlpha = 1 - p; g.strokeStyle = who === 'me' ? '#ffe28a' : '#ff9a6a'; g.beginPath(); g.arc(X + sx * U * .3, Yy - U * .6, U * (.15 + p * .7), sx > 0 ? -.7 : 2.44, sx > 0 ? .7 : 3.84); g.stroke(); } g.globalAlpha = 1; }
    if (a && !a.stop && (a.mv === 'smile' || a.mv === 'call')) for (let i = 0; i < 4; i++) { const p = (q * 1.3 + i / 4) % 1; g.globalAlpha = 1 - p; runPower(g, 'heart', X + Math.sin(i * 5) * U * .3, Yy - U * (.8 + p * .6), U * .16); } g.globalAlpha = 1;
    o.px = X; o.py = Yy - U * 1.05;
  };
  bike('foe', R.foe, 'w_dirt_s', y1); bike('me', R.me, 'w_delivery_s', y2);
  if (E) {   // the finish: the customer at the kerb, the winner stops there
    const cx = W * (1.35 - E * .6), cy = hy + H * .2, mv = R.end === 'win'; if (chImg) drawCharTo(g, R.cust, cx, cy, U * 1.05 / CH_REF, 'front', 0); if (mv && E > .7) for (let i = 0; i < 5; i++) { const p = (now / 1200 + i / 5) % 1; g.globalAlpha = 1 - p; runPower(g, 'heart', cx + Math.sin(i * 4) * U * .4, cy - U * (.7 + p * .8), U * .2); } g.globalAlpha = 1;
    const f = Math.min(46, W * .1); g.globalAlpha = Math.min(1, E * 2); g.textAlign = 'center'; g.font = `900 ${f}px Kodchasan,sans-serif`; g.lineWidth = 8; g.strokeStyle = '#3e2414'; g.fillStyle = mv ? '#ffe28a' : '#f4ecd2'; const t = mv ? 'ลูกค้าเลือกคุณ!' : 'โดนแย่งลูกค้าไป', y = Math.max(H * .3, 66 + f); g.strokeText(t, W / 2, y); g.fillText(t, W / 2, y); g.globalAlpha = 1;
  }
  if (R.say && !R.end) { const s = R.say, X = Math.max(U * .4, Math.min(W - U * .4, R.foe.px + U * .22)), Yb = Math.max(H * .2, R.foe.py - U * .12), r = Math.max(19, U * .19) * (1 + Math.sin(now / 180) * .05); g.fillStyle = '#fffbe8'; g.strokeStyle = '#3e2414'; g.lineWidth = 3; g.beginPath(); g.moveTo(X - r * .5, Yb + r * .7); g.lineTo(X - r * .7, Yb + r * 1.6); g.lineTo(X + r * .1, Yb + r * .9); g.closePath(); g.stroke(); g.beginPath(); g.arc(X, Yb, r, 0, 7); g.stroke(); g.fill(); g.beginPath(); g.moveTo(X - r * .5, Yb + r * .7); g.lineTo(X - r * .66, Yb + r * 1.5); g.lineTo(X + r * .1, Yb + r * .9); g.fill(); g.font = `${r * 1.15}px system-ui,'Noto Color Emoji'`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3e2414'; g.fillText(s.i, X, Yb + r * .08); g.textBaseline = 'alphabetic'; }
  R.fx = R.fx.filter(f => now - f.t < 450); R.pops = R.pops.filter(p => now - p.t < 1100); g.textAlign = 'center'; for (const p of R.pops) { const o = p.who === 'me' ? R.me : R.foe, k = (now - p.t) / 1100, s = p.s * (k < .12 ? .7 + k * 4 : 1.18 - Math.min(.18, k)); g.globalAlpha = Math.min(1, 3 - k * 3); g.font = `900 ${s}px Kodchasan,sans-serif`; g.lineWidth = 6; g.strokeStyle = '#3e2414'; g.fillStyle = p.c; const X = Math.max(70, Math.min(W - 70, o.px || 0)), y = Math.max(H * .22, (o.py || 0) + U * .2) - k * 34 - p.k * 28; g.strokeText(p.txt, X, y); g.fillText(p.txt, X, y); } g.globalAlpha = 1;
  g.restore(); requestAnimationFrame(rbFrame);
}
