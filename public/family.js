'use strict';
/* 💍 married to a townsperson, and the children (24 Dec, user ask; design docs/design/family.md): the husband / wife walks about at home, a newborn lies in the cradle, a baby crawls, a child runs.
   Where they are comes from the clock (like waterlife.js): everybody in the house sees the same, and nothing is sent. They wait for whoever stands next to them. No pop-ups, no button of their own: the big action button.
   (part of game.js: the server puts this file back at its `//#part family.js` line, inside game.js's wrapper) Rules = server/family.js, pictures = tools/cut_family.py, look = public/css/season_family.css */
const FM_V = 1, FMC = 176, fmImg = k => `assets/family/${k}.webp?v=${FM_V}`;
const FM = { room: null, key: '', act: [], fx: {}, tint: new Map(), im: {} };
const fmPic = k => FM.im[k] ||= Object.assign(new Image(), { src: fmImg(k) }), fmOk = i => i.complete && i.naturalWidth > 0;
const fmNow = () => Date.now() + clockOff, fmName = () => msNm(me.fam?.id) || '', fmStage = ['ทารกแบเบาะ', 'วัยคลาน', 'วัยวิ่งเล่น'];
const fmHash = (a, b) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
// ------------------------------------------------------------------ the floor of this home: where one can stand, and the way from one place to another
function fmFloor(r) {
  const key = r.id + ':' + hLv(r.house); if (FM.room === roomWalls && FM.key === key) return FM.fl; FM.room = roomWalls; FM.key = key;
  const W = r.w, H = r.h, ok = new Uint8Array(W * H), at = i => [r.x + i % W + .5, r.y + (i / W | 0) + .62], seen = new Uint8Array(W * H); let best = [];
  for (let i = 0; i < W * H; i++) ok[i] = blockedAt(...at(i)) ? 0 : 1;
  for (let i = 0; i < W * H; i++) if (ok[i] && !seen[i]) { const q = [i]; seen[i] = 1; for (let k = 0; k < q.length; k++) for (const d of [1, -1, W, -W]) { const j = q[k] + d; if (ok[j] && !seen[j] && (Math.abs(d) > 1 || (j / W | 0) === (q[k] / W | 0))) { seen[j] = 1; q.push(j); } } if (q.length > best.length) best = q; }
  const ex = STN('exit_house' + r.house), far = (i, s, d) => { const [x, y] = at(i); return !s || Math.hypot(x - s.x, y - s.y) > d; };   // the way out stays free
  const go = best.filter(i => far(i, ex, 3) && far(i, STN(`hstair${r.house}_1`), 1.6)).sort((a, b) => a - b), near = (s, not = -1) => go.filter(i => i !== not).sort((a, b) => Math.hypot(at(a)[0] - s.x, at(a)[1] - s.y) - Math.hypot(at(b)[0] - s.x, at(b)[1] - s.y))[0];
  const bed = STN('hbed' + r.house), own = roomFurniture.find(f => f[0] === 'k_crib' && f[1] >= r.x && f[1] < r.x + r.w && f[2] >= r.y && f[2] < r.y + r.h), by = bed ? { x: bed.x + (bed.x < r.x + r.w / 2 ? 2.4 : -2.4), y: bed.y } : ex, c0 = go.length ? near(by) : -1, spot = i => i >= 0 ? at(i) : null;
  return FM.fl = { W, ok, at, go, own, crib: own ? [own[1], own[2] + .02] : spot(c0), crib2: go.length > 1 ? spot(near({ x: by.x + (by.x < r.x + r.w / 2 ? 2.2 : -2.2), y: by.y }, c0)) : null, basket: go.length ? spot(near({ x: ex.x - 2.5, y: ex.y - 2.7 })) : null, ways: new Map() };
}
function fmWay(F, a, b) {   // the shortest way over free tiles, corners cut where the straight line is free
  const k = a * 1e4 + b; let w = F.ways.get(k); if (w) return w; const { W, ok, at } = F, from = new Int32Array(ok.length).fill(-1), q = [a]; from[a] = a;
  for (let i = 0; i < q.length && from[b] < 0; i++) for (const d of [1, -1, W, -W]) { const j = q[i] + d; if (ok[j] && from[j] < 0 && (Math.abs(d) > 1 || (j / W | 0) === (q[i] / W | 0))) { from[j] = q[i]; q.push(j); } }
  const T = []; if (from[b] >= 0) for (let i = b; ; i = from[i]) { T.unshift(at(i)); if (i === a) break; } else T.push(at(a));
  const free = (p, r) => { const n = Math.ceil(Math.hypot(r[0] - p[0], r[1] - p[1]) / .25); for (let i = 1; i < n; i++) if (blockedAt(p[0] + (r[0] - p[0]) * i / n, p[1] + (r[1] - p[1]) * i / n)) return false; return true; };
  const P2 = [T[0]]; for (let i = 0; i < T.length - 1;) { let j = T.length - 1; while (j > i + 1 && !free(T[i], T[j])) j--; P2.push(T[j]); i = j; }
  w = { p: P2, L: [0] }; for (let i = 1; i < P2.length; i++) w.L.push(w.L[i - 1] + Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]));
  if (F.ways.size > 60) F.ways.clear(); F.ways.set(k, w); return w;
}
function fmAt(F, seed, t, slot, sp) {   // where someone is by the clock: a walk at the start of every slot, then a rest
  const n = Math.floor(t / slot), pt = i => F.go[fmHash(seed, i) % F.go.length], w = fmWay(F, pt(n - 1), pt(n)), len = w.L[w.L.length - 1], v = Math.max(sp, len / (slot / 1000 * .85)), d = (t % slot) / 1000 * v;
  if (d >= len) return { x: w.p.at(-1)[0], y: w.p.at(-1)[1], go: 0, n }; let i = 1; while (w.L[i] < d) i++;
  const a = w.p[i - 1], b = w.p[i], k = (d - w.L[i - 1]) / (w.L[i] - w.L[i - 1] || 1); return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, go: 1, n };
}
// ------------------------------------------------------------------ who is at home (called while the view stands in a house)
function fmHere() { const m = P.get(myId), r = m && roomOf(m.x, m.y), h = r?.rk === 'house' && (r.floor || 1) === 1 && wd?.houses?.[r.house]; return h && h[16] ? { r, v: h[16], mine: r.house === me.house && !!me.fam } : null; }
const FM_SLOT = [17000, 21000, 9000], FM_SP = [1.5, .75, 2.4];   // partner · crawling · running
function fmStep() {
  const H = fmHere(); if (!H) { FM.act = []; return null; } const { r, v } = H, F = fmFloor(r); if (!F.go.length) { FM.act = []; return null; }
  const L = [], t = fmNow(), now = performance.now(), dt = Math.min(.1, (now - (FM.t || now)) / 1000), m = P.get(myId), night = hourNow() >= 21 || hourNow() < 6; FM.t = now;
  const mk = (id, o) => { const q = FM.act.find(a => a.id === id && a.r === r.id) || { id, r: r.id }; return Object.assign(q, o); };
  if (v.p) L.push(mk('fam0', { k: 'p', who: v.p, name: v.p.n, kind: 0 }));
  (v.k || []).forEach((c, i) => L.push(mk('famk' + i, { k: 'c', i, who: c, name: c.n, kind: c.s })));
  if (v.b && F.basket) L.push(mk('famb', { k: 'b', x: F.basket[0], y: F.basket[1] }));
  let cribs = 0;
  for (const a of L) {
    if (a.k === 'b') continue;
    if (a.k === 'c' && !a.kind) { const c = cribs++ ? F.crib2 || F.crib : F.crib; a.x = c[0]; a.y = c[1]; a.own = cribs === 1 && !!F.own; continue; }
    const seed = r.house * 11 + (a.k === 'p' ? 0 : a.i + 3), z = a.k === 'c' && a.kind === 1 && (night || FM.fx[a.id]?.k === 'sleep' && now - FM.fx[a.id].t < 25e3);
    const q = fmAt(F, seed, z ? Math.floor(t / 36e5) * 36e5 : t, FM_SLOT[a.kind], FM_SP[a.kind]), talk = dlgQ?.npc === a.id, by = m && a.x !== undefined && Math.hypot(m.x - a.x, m.y - a.y) < (a.wait ? 1.7 : 1.35);   // (a wider ring to walk on again: no stop and go)
    a.z = z; if (a.x === undefined) { a.x = q.x; a.y = q.y; } a.wait = by || talk;
    const dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy), st = a.wait ? 0 : Math.min(d, FM_SP[a.kind] * 1.7 * dt); a.n = q.n;
    if (st > .0005) { a.x += dx / d * st; a.y += dy / d * st; }
    a.mv = st > .0005 && (q.go || d > .06); if (a.mv) a.f = Math.round((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4)) % 8; else if (a.wait && m) a.f = Math.round((Math.atan2(m.y - a.y, m.x - a.x) + Math.PI) / (Math.PI / 4)) % 8; else if (!q.go) a.f = 6;
  }
  FM.act = L; return L;
}
const fmFig = id => { const a = FM.act.find(x => x.id === id); return a && (a.k === 'p' || a.kind === 2) ? { ...a.who, id } : null; };   // for the talk window's picture
function fmDlg(c) {   // the talk window's picture of a baby
  const a = FM.act.find(x => x.id === c.dataset.dlg); if (!a || a.k !== 'c' || a.kind === 2) return false; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 84, 84); fmBaby(g, a.who.lk, a.kind ? 0 : 2, 3, 42, a.kind ? 88 : 80, a.kind ? 88 : 82); return true;
}
function fmEnts(ents, vis) {
  const L = fmStep(); if (!L) return; ftTick(L, fmHere());
  for (const a of L) {
    if (!vis(a.x, a.y, 3)) continue;
    if (a.k === 'p' || a.kind === 2) {
      const p = a.fig ||= { id: a.id, npc: 1, dz: [], ox: 0, oy: 0, bubble: '', bt: 0 }; Object.assign(p, { name: a.name, g: a.who.g, lk: a.who.lk || {}, of: a.who.of || '', small: a.kind === 2 ? .68 : 1, rx: a.x, ry: a.y, x: a.x + (a.mv ? .1 : 0), y: a.y, f: a.f ?? 6 });
      ents.push([a.y + .3, 4, p]);
    } else ents.push([a.y + (a.k === 'b' || !a.kind ? .02 : .2), 41, { draw(X, Y, t) { fmDraw(a, X, Y, t || performance.now()); } }]);
  }
}
// ------------------------------------------------------------------ the baby: one sheet, its tuft and skin in the child's own colours
function fmSheet(lk) {
  const im = fmPic('baby'); if (!fmOk(im)) return null; const key = `${lk?.hair}|${lk?.skin}`; let c = FM.tint.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const D = g.getImageData(0, 0, c.width, c.height), d = D.data, hx = lookColor('hair', lk?.hair || 'brown') || '#4a3020', C = [1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16)), R = SKIN_RAMP[lk?.skin];
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue; const r = d[i], q = d[i + 1], b = d[i + 2], l = r * .3 + q * .55 + b * .15;
    if (Math.max(r, q, b) - Math.min(r, q, b) < 22 && l > 60 && l < 185) { for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, C[k] * l / 128); }
    else if (R && r > q && q > b - 12 && r - b > 36 && l > 105) { const t = l / 212, A = t < 1 ? R[0] : R[2], u = t < 1 ? Math.max(0, (t - .55) / .45) : Math.max(0, 1 - (t - 1) / .12); for (let k = 0; k < 3; k++) d[i + k] = A[k] + (R[1][k] - A[k]) * u; }
  }
  g.putImageData(D, 0, 0); if (FM.tint.size > 12) FM.tint.clear(); FM.tint.set(key, c); return c;
}
function fmBaby(g, lk, col, row, x, y, h, flip) { const s = fmSheet(lk); if (!s) return; g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1); g.drawImage(s, col * FMC, row * FMC, FMC, FMC, -h / 2, -h * .975, h, h); g.restore(); }
function fmDraw(a, X, Y, t) {
  const px = a.x * TS + X, py = a.y * TS + Y;
  if (a.k === 'b') {
    softShadow(px, py, TS * .55, TS * .16, .35); const s = fmPic('stork'), b = fmPic('basket');
    if (fmOk(s)) { ctx.save(); ctx.translate(Math.round(px + TS * 1.5), Math.round(py - TS * 1.42 - Math.abs(Math.sin(t / 700)) * TS * .03)); ctx.scale(-1, 1); ctx.drawImage(s, 0, 0, TS * 1.15, TS * 1.15 * s.height / s.width); ctx.restore(); }   // looks at the basket
    if (fmOk(b)) { ctx.save(); ctx.translate(Math.round(px), Math.round(py)); ctx.rotate(Math.sin(t / 420) * .025); ctx.drawImage(b, -TS * .52, -TS * .86, TS * 1.05, TS * 1.05 * b.height / b.width); ctx.restore(); }
    return;
  }
  const lk = a.who.lk, fx = FM.fx[a.id], on = fx && performance.now() - fx.t < 4000;
  let top = py - TS * 1.02;
  if (!a.kind) { if (!a.own) { softShadow(px, py, TS * .7, TS * .14, .3); spr('k_crib', a.x, a.y, X, Y); } fmBaby(ctx, lk, 2, 3, px, py - TS * .3, TS * .92); top = py - TS * 1.62; }
  else {
    softShadow(px, py + TS * .06, TS * .4, TS * .12, .35); const S = TS * 1.12, f = a.f ?? 6;
    if (a.z) { fmBaby(ctx, lk, 2, 3, px, py + TS * .1, S); if (Math.floor(t / 900) % 3) sign('z', px + TS * .34, py - TS * (.62 + .1 * (Math.floor(t / 900) % 3)), { size: TS * .2, bg: 'rgba(0,0,0,0)', color: '#fff' }); }
    else if (on && fx.k !== 'sleep') fmBaby(ctx, lk, 0, 3, px, py + TS * .1 - Math.abs(Math.sin(t / 160)) * TS * .06, S);
    else if (!a.mv && !a.wait && a.n % 3 === 0) fmBaby(ctx, lk, 0, 3, px, py + TS * .1, S);   // sits down and laughs now and then
    else { const row = f === 2 || f === 1 || f === 3 ? 1 : f === 0 || f === 4 ? 2 : 0, col = a.mv ? [0, 1, 2, 1][Math.floor(t / 170) % 4] : 1; fmBaby(ctx, lk, col, row, px, py + TS * .1, S, f === 4); }
  }
  nameAndBubble({ npc: 1, name: a.name, dz: [] }, px, top, false, t);
}
// ------------------------------------------------------------------ next to them: the big button, or a tap on them
function fmNear(m, best, bd) {
  if (best?.type === 'exit') return null; let q = null, d0 = Math.min(bd, 1.7);
  for (const a of FM.act) { if (a.x === undefined) continue; const d = Math.max(0, Math.hypot(a.x - m.x, a.y - m.y) - (a.k === 'b' ? .7 : 0)); if (d < d0) { d0 = d; q = a; } } if (!q) return null; const mine = fmHere()?.mine;
  return { d: d0, b: { id: 'fam:' + q.id, type: 'fam', fa: q.id, icon: q.k === 'b' ? '👶' : q.k === 'p' ? '💞' : ['🍼', '🍼', '🧒'][q.kind], label: q.k === 'b' ? mine ? 'รับลูก' : 'ตะกร้าจากนกกระสา' : `${mine && q.k === 'c' ? 'เล่นกับ' : 'คุยกับ'} ${q.name}`, x: q.x, y: q.y, r: 1.7 } };
}
function fmTap(wx, wy) {
  const q = FM.act.find(a => a.x !== undefined && Math.abs(a.x - wx) < .75 && wy < a.y + .3 && wy > a.y - (a.k === 'p' ? 1.6 : 1.2)), m = P.get(myId); if (!q || !m) return false; FX.play('click');
  if (Math.hypot(q.x - m.x, q.y - m.y) > 2.6) { autoNav = false; walkTo(q.x, q.y + .9); return true; } fmTalk(q.id); return true;
}
const FM_KID = [['แอ้… แอ้…', 'ตัวเล็กนอนกำมืออยู่ในเปล'], ['แอ้! บู้ว!', 'ยื่นมือมาทางคุณ อยากให้อุ้ม'], ['พ่อแม่คนเก่งของหนูมาแล้ว!', 'วันนี้หนูวาดรูปบ้านเราด้วยนะ', 'หนูวิ่งเร็วที่สุดในบ้านเลย!',
  'หนูรอตรงประตูตั้งแต่เข็มยาวอยู่ข้างบนเลย', 'โตขึ้นหนูจะซื้อบ้านให้ อยู่ติดกันเลยนะ', 'อันนี้หนูเก็บมาให้ เป็นก้อนหินที่สวยที่สุดในโลก', 'กอดก่อน แล้วค่อยบอกว่าหนูทำอะไรหก', 'ในรูปนี้คนตัวใหญ่สุดคือคนที่หนูรักที่สุด', 'หนูเก็บที่นั่งข้างหนูไว้ให้ทุกมื้อเลย', 'เมื่อคืนหนูฝันว่าเราบินได้กันทั้งบ้านเลย']];
const fmPick = L => L[Math.floor(Math.random() * L.length)], fmDone = (ok, a, b) => ok ? `${a} (วันนี้แล้ว)` : b || a;
function fmTalk(id) {
  const a = FM.act.find(x => x.id === id), H = fmHere(); if (!a || !H) return; const F = H.mine && me.fam, bye = { label: '👋 ไว้คุยกันใหม่นะ', fn: dialogClose };
  if (a.k === 'b') return F?.bk ? fmBasket() : toast('นกกระสามาส่งลูกให้บ้านนี้ รอเจ้าของบ้านมารับ', '👶');
  if (a.k === 'c') return fmKid(a, F, bye);
  const face = fmFace(F?.id || a.who.id), base = { name: a.name, face, npc: a.id, instant: true };
  if (!F) return dialog({ ...base, lines: [`สวัสดี ยินดีต้อนรับ เข้ามานั่งก่อนสิ`], choices: [bye] });
  if (!FOLKS) send({ t: 'folks' }); send({ t: 'folktalk', fid: F.id }); const fd = folkById(F.id), base2 = { ...base, main: 1, lines: [ftHello(F)] }, deep = ftDeep(F); send({ t: 'fam', op: 'talk' }); if (deep) return ftOpen(a.id, base, F, deep);
  const help = () => dialog({ ...base, lines: ['วันนี้ให้ช่วยอะไรดี เลือกได้อย่างเดียวนะ'], choices: [['meal', '🍳 ทำกับข้าวให้กิน (พลังงาน +35)'], ['garden', '🌱 รดน้ำสวนให้ทุกช่อง'], ['lunch', '🍱 ห่อข้าวผัดไปทำงาน']].map(([k, label]) => ({ label, fn: () => { dialogClose(); send({ t: 'fam', op: 'help', k }); } })).concat({ label: '↩️ กลับ', fn: () => fmTalk(id) }) });
  dialog({ ...base2, choices: [{ label: fmDone(F.hug, '🤗 กอด'), cls: F.hug ? 'big' : 'big primary', fn: () => { dialogClose(); if (!F.hug) send({ t: 'fam', op: 'hug' }); } },
    { label: fmDone(F.help, '🧺 ช่วยงานบ้าน', '🧺 ขอให้ช่วยงานบ้าน'), cls: F.help ? '' : 'good', fn: F.help ? dialogClose : help },
    { label: fmDone(LOVEV.dated, '💘 ไปเดทกัน'), fn: () => { dialogClose(); if (!LOVEV.dated) send({ t: 'folklove', op: 'date', fid: F.id }); } },
    ...(fd ? [{ label: fd.gave ? '🎁 ให้ของแล้ววันนี้' : '🎁 ให้ของขวัญ', fn: () => { dialogClose(); if (!fd.gave) openPanel({ kind: 'folkgift', fid: F.id }); } }] : []), { label: '💬 ชวนคุย', fn: () => ftChat(a.id, base, F) }, { label: '💞 หน้าคู่ของฉัน', fn: () => { dialogClose(); FN.fmPage(); } }, bye] });
}
const fmFace = fid => { for (const p of P.values()) if (p.fid === fid && p.face) return p.face; const f = folkById(fid), n = f && STAFF.find(s => s.name === f.name); return n ? NPC_FACE[n.id] || null : null; };
const fmGrow = k => k.s > 1 ? 'โตเต็มที่แล้ว วิ่งเล่นได้ทั้งบ้าน' : `ดูแลอีก ${k.left} วัน จะ${k.s ? 'เดิน' : 'คลาน'}ได้`;
function fmKid(a, F, bye) {
  const k = F?.kids?.[a.i], base = { name: a.name, npc: a.id, instant: true, lines: a.kind === 2 ? [fmPick(FM_KID[2])] : [FM_KID[a.kind].join(' ')] };
  if (!k) return dialog({ ...base, lines: [a.kind === 2 ? 'สวัสดีครับ/ค่ะ! มาเล่นกันไหม' : FM_KID[a.kind][0]], choices: [bye] });
  const T = k.s === 2 ? ['🥛 นมกับขนม · 200 LC', '🏃 เล่นวิ่งไล่จับ', '📖 เล่านิทาน'] : ['🍼 ป้อนนม · 200 LC', '🧸 เล่นด้วย', '🌙 กล่อมนอน'], c0 = k.c.indexOf(0);
  dialog({ ...base, main: 1, lines: [...base.lines, fmGrow(k)].slice(0, 2), choices: [...T.map((label, i) => ({ label: fmDone(k.c[i], label.replace(/ · .*/, ''), label), cls: i === c0 ? 'big primary' : k.c[i] ? '' : 'good', fn: () => { dialogClose(); if (!k.c[i]) send({ t: 'fam', op: 'care', i: a.i, k: ['milk', 'play', 'sleep'][i] }); } })),
    ...(k.s === 2 ? [{ label: '👕 เปลี่ยนชุด', fn: () => { dialogClose(); send({ t: 'fam', op: 'wear', i: a.i }); } }] : []), bye] });
}
// ------------------------------------------------------------------ 🧺 the basket: the scene once, then a name
const FM_NOTE = 'ขอฝากตัวเล็กไว้ที่บ้านหลังนี้ด้วยนะ';
function fmBasket() {
  if (FM.saw) return openPanel({ kind: 'fambaby' }); FM.saw = 1; FX.play('chime');
  msShow({ title: 'นกกระสามาส่งแล้ว', bg: 'fam_stork', lines: [{ x: 'เช้านี้มีขนนกสีขาวปลิวเข้ามาในบ้าน' }, { x: 'หน้าประตูมีตะกร้าใบหนึ่ง มือเล็กๆ โผล่ออกมาโบก' }, { s: me.fam.id, x: 'ดูสิ… มาอยู่กับเราแล้วจริงๆ' }, { s: me.fam.id, x: 'ตั้งชื่อว่าอะไรดี {n}' }] });
  const t = setInterval(() => { if (msQ) return; clearInterval(t); if (me.fam?.bk && !panel) openPanel({ kind: 'fambaby' }); }, 250);
}
function fmBabyPanel() {
  if (!me.fam?.bk) return `<h2>รับลูก</h2><div class="fk">${fkName('รับลูก')}${owStrip('c:5', '<i class="owI">👶</i>', 'sm')}<p class="fkNo">ยังไม่มีตะกร้าจากนกกระสา</p></div>`; const g = me.fam.bk, ok = me.money >= 30000;
  return `<h2>รับลูก</h2><div class="fk fm">${fkName('รับลูก')}<div class="fmB"><img src="${fmImg('basket')}" alt="" draggable="false"><b class="${g}">${g === 'f' ? 'ได้ลูกสาว!' : 'ได้ลูกชาย!'}</b><p>${FM_NOTE}</p></div>
    <div class="fkHd"><span><b>ชื่อลูก</b><small>ไม่เกิน 14 ตัวอักษร เปลี่ยนทีหลังไม่ได้</small></span></div><div class="fmN"><input id="fmNm" maxlength="14" placeholder="พิมพ์ชื่อลูก" autocomplete="off" enterkeyhint="done" value=""></div>
    <div class="fkBt">${B(`รับลูกเข้าบ้าน · ${money(30000)}`, { fn: 'fmBorn' }, 'primary big', !ok)}</div><p class="fkTip">${ok ? 'ค่าเตรียมห้อง เปล และของใช้เด็ก จ่ายครั้งเดียว' : 'เงินยังไม่พอ ตะกร้ารออยู่ที่บ้านได้ ไม่หายไปไหน'}</p></div>`;
}
// ------------------------------------------------------------------ on the pages: the townsperson's own page, the couple window, the arch, the temple
const fmNeed = N => `<div class="fmQ">${N.map(([k, h, n]) => `<div class="${h >= n ? 'ok' : ''}"><u></u><span><b>${{ dates: `เดทด้วยกัน ${n} ครั้ง`, pts: `สนิทกัน ${n} แต้ม`, ring: 'มีแหวน', home: 'มีบ้านของตัวเอง' }[k]}</b><small>${h >= n ? 'พร้อมแล้ว' : { ring: 'ซื้อที่ซุ้มแต่งงานในวัด', home: 'ซื้อที่หมู่บ้านจัดสรร' }[k] || `ตอนนี้ ${h}/${n}`}</small></span></div>`).join('')}</div>`;
function fmKids() {
  const F = me.fam; if (!F?.kids?.length && !F?.wish) return ''; const row = k => `<div class="fmK">${k.s === 2 ? pplFace({ g: k.g, lk: k.lk, of: k.of }, k.n) : `<canvas data-fmb="${svJ({ lk: k.lk, s: k.s })}" width="112" height="112"></canvas>`}<span><b data-raw>${esc(k.n)}</b><small>${fmStage[k.s]} · ${fmGrow(k)}</small><i>${['นม', 'เล่น', 'นอน'].map((t, i) => `<em class="${k.c[i] ? 'ok' : ''}">${t}</em>`).join('')}</i></span></div>`;
  return `<section class="fkSec"><h3>ลูกของเรา</h3>${F.kids.map(row).join('')}${F.wish ? `<div class="fmK"><img src="${fmImg('stork')}" alt=""><span><b>${F.bk ? 'นกกระสามาส่งแล้ว' : 'นกกระสากำลังมา'}</b><small>${F.bk ? 'กลับบ้านไปรับลูกได้เลย' : `อีก ${qcdTxt(fmNow() + F.wish)}`}</small></span></div>` : ''}</section>`;
}
function fmSec(f) {   // on a townsperson's page
  const F = me.fam; if (!F) return ''; if (F.id !== f.id) return LOVEV.id === f.id && F.need ? `<section class="fkSec"><h3>ขอแต่งงาน</h3>${fmNeed(F.need)}<p class="fkTip">ครบทุกข้อแล้วคุยกับ${esc(fkNm(f))} แล้วกดขอแต่งงานได้เลย</p></section>` : '';
  if (F.vow) return `<section class="fkSec"><h3>งานแต่งของเรา</h3><p class="fkTip">ตกลงกันแล้ว เหลือจัดพิธีที่ซุ้มแต่งงานในวัด</p><div class="fkBt">${B('พาไปซุ้มแต่งงาน', { fn: 'guide', key: 'wedding' }, 'primary')}</div></section>`;
  return fmKids() + (F.kids.length < 2 && !F.wish ? `<section class="fkSec"><h3>อยากมีลูก</h3><p class="fkTip">ไปขอพรที่โบสถ์ในวัด อีก 2 วันนกกระสาจะมาส่งที่บ้าน</p><div class="fkBt">${B('พาไปโบสถ์', { fn: 'guide', key: 'wat_pray' }, '')}</div></section>` : '');
}
const fmRole = f => me.fam?.id === f.id ? me.fam.vow ? '💍 คู่หมั้นของคุณ' : '💞 คู่ชีวิตของคุณ' : '';
const fmWedPic = () => me?.fam?.sm ? 'ch5_temple' : 'fam_wedding';   // the wedding picture shows a bride and a groom
function fmWedCard(st, phone) {   // the wedding window for someone who has a townsperson (null = not our case)
  const F = me.fam; if (!F?.id) return ''; const f = folkById(F.id), nm = esc(fmName()); if (!FOLKS && !FM.ask) { FM.ask = 1; send({ t: 'folks' }); }
  const B0 = FM.act.find(a => a.k === 'p')?.who || wd?.houses?.[me.house]?.[16]?.p, dn = Math.floor((fmNow() - F.since) / 864e5) + 1;
  if (F.vow) return `<div class="fmV" style="background-image:url(assets/ms/${fmWedPic()}.webp)"></div><div class="cpT1"><b>งานแต่งของคุณกับ${nm}</b><p>ได้ชุดแต่งงาน จุดพลุทั้งเมือง<br>จบพิธีแล้ว${nm}ย้ายมาอยู่บ้านด้วย</p></div><div class="fkBt cpBt">${phone ? B('พาไปซุ้มแต่งงาน', { fn: 'guide', key: 'wedding' }, 'primary') : B(`จัดพิธีแต่งงาน · ${money(10000)}`, { t: 'act', st, a: 'npc' }, 'primary big', me.money < 10000)}</div>`;
  return `<div class="cpPh">${pplPic({ bg: frBg(), L: [{ f: pplMe(), n: me.name, x: 32 }, ...(B0 ? [{ f: { g: B0.g, lk: B0.lk, of: B0.of }, n: tr(fmName()), x: 68 }] : [])], h: .76, d: .02 })}<span class="cpHt"><b>${dn.toLocaleString('en-US')}</b><small>วัน</small></span></div><div class="cpT1"><b>คุณกับ${nm}</b><p>อยู่ด้วยกันที่บ้านของคุณ</p></div>
    <div class="fkBt cpBt">${B(`หน้าของ${f ? nm : 'คู่'}`, { fn: 'fmPage' }, 'primary')}</div>${fmKids()}<button class="cpDv" data-m="${svJ({ fn: 'fkPop', k: 'fmDiv' })}">หย่า</button>`;
}
FKPOP.fmDiv = () => me.fam?.id ? `<div class="mdX"><b>จะหย่าจริงไหม</b><p>${me.fam.vow ? 'ยกเลิกงานแต่ง ได้แหวนคืน' : 'แหวนไม่คืน แต่ลูกอยู่กับคุณเหมือนเดิม<br>แต่งใหม่ได้ในอีก 7 วัน'}</p></div><div class="mkBox"><div class="fkBt"><button data-m="${svJ({ fn: 'fkPop' })}">ไม่หย่าแล้ว</button><button class="warn" data-m="${svJ({ fn: 'fmPart' })}">ยืนยันหย่า</button></div></div>` : '';
function fmPray(st) {   // the prayer window of the temple
  const F = me.fam; if (!F?.since || F.kids.length >= 2) return '';
  return F.wish ? `<div class="jobbox">👶 ${F.bk ? '<b>นกกระสามาส่งแล้ว</b> กลับบ้านไปรับลูกได้เลย' : `ขอพรมีลูกแล้ว นกกระสาจะมาส่งที่บ้านในอีก <b>${qcdTxt(fmNow() + F.wish)}</b>`}</div>` : B(`👶 ขอพรมีลูกกับ${esc(fmName())}`, { t: 'act', st, a: 'wish' }, 'primary big');
}
// 💍 "will you marry me": in the talk with your sweetheart (loveChoices in dialogbox.js)
function fmAsk(o, fd) {
  const F = me.fam; if (F?.id === fd.id) return F.vow ? [{ label: '💒 ไปจัดงานแต่งที่วัด', cls: 'primary', hot: 1, fn: () => { dialogClose(); setGuide('wedding', false, true); } }] : [];
  const N = F?.need; if (!N) return []; const no = N.filter(([, h, n]) => h < n), nm = msNm(fd.id) || fd.name;
  return [{ label: '💍 ขอแต่งงาน', cls: no.length ? '' : 'primary', fn: () => no.length ? openFolk(fd.id) : dialog({ name: o.name, face: o.face || null, npc: o.id, instant: true, lines: [`จะขอ${nm}แต่งงานจริงไหม แหวนที่มีจะเป็นของ${nm}`], choices: [{ label: '💍 ขอแต่งงานเลย', cls: 'primary', fn: () => { dialogClose(); send({ t: 'fam', op: 'vow', fid: fd.id }); } }, { label: '↩️ ยังก่อน', fn: dialogClose }] }) }];
}
const openFolk = id => { dialogClose(); openPanel({ kind: 'folks', fo: id }); };
// ------------------------------------------------------------------ what comes back from the server
function fmMsg(m) {
  const id = m.fid, nm = msNm(id), at = k => FM.act.find(a => a.id === k), pop = (a, k, c) => { FM.fx[a?.id] = { k, t: performance.now() }; if (a && c) FX.burst(a.x, a.y - .8, c, 14); };
  if (m.op === 'vow') { FX.play('affection'); msShow({ title: 'แหวนวงหนึ่ง', bg: 'fam_propose', lines: [{ x: 'เย็นวันนั้นที่สะพานปลา ลมทะเลพัดเบาๆ' }, { x: 'คุณหยิบแหวนที่เก็บไว้มานานออกมา' }, { s: id, x: 'นี่… จริงเหรอ' }, { s: id, x: 'ตกลง ฉันอยากกลับบ้านหลังเดียวกับ {n}' }, { x: 'เหลือจัดพิธีที่ซุ้มแต่งงานในวัด' }] }); }
  else if (m.op === 'wed') { closePanel(); FX.play('legend'); FM.saw = 0; msShow({ title: `งานแต่งของคุณกับ${nm}`, bg: fmWedPic(), lines: [{ x: 'ระฆังวัดดังขึ้น คนทั้งเมืองมายืนรอที่ซุ้มดอกไม้' }, { s: id, x: 'ต่อจากนี้ เรากลับบ้านด้วยกันทุกวันนะ' }, { x: `${nm}ย้ายมาอยู่บ้านของคุณแล้ว กลับไปหาได้ทุกเมื่อ` }] }); }
  else if (m.op === 'born') { closePanel(); FM.saw = 0; FX.play('levelup'); toast(`ยินดีต้อนรับ ${m.n} เข้าบ้าน ดูแลวันละนิด แล้วจะค่อยๆ โต`, '👶'); }
  else if (m.op === 'hug') { FX.play('affection'); const a = at('fam0'), p = P.get(myId); pop(a, 'hug'); if (a || p) { const u = a || p, v = p || a; PFX.at('hearts', (u.x + v.x) / 2, (u.y + v.y) / 2 - 1.1); } ftSay(a, ftWho(id)[6]); }
  else if (m.op === 'care') { const a = at('famk' + m.i); FX.play({ milk: 'munch', play: 'pop', sleep: 'chime' }[m.k]); pop(a, m.k, m.k === 'sleep' ? '#bcd2ff' : '#ffb0c4'); ftSay(a, { milk: 'อร่อยจัง!', play: 'จับไม่ทันหรอก!', sleep: 'แล้วยังไงต่อ เล่าอีก' }[m.k]); }
}
function fmBind(root) { root.querySelectorAll('canvas[data-fmb]').forEach(function go(c, n) { const o = JSON.parse(c.dataset.fmb), g = c.getContext('2d'); if (!fmOk(fmPic('baby'))) return void ((c._n = (c._n || 0) + 1) < 60 && setTimeout(() => go(c), 120)); g.clearRect(0, 0, 112, 112); fmBaby(g, o.lk, o.s ? 0 : 2, 3, 56, 110, 112); }); }
Object.assign(FN, {
  fmPage() { if (!FOLKS) send({ t: 'folks' }); openPanel({ kind: 'folks', fo: me.fam?.id }); },
  fmBorn() { const n = ($('#fmNm')?.value || '').trim(); if (!n) { $('#fmNm')?.focus(); return toast('ตั้งชื่อลูกก่อนนะ', '👶', false); } send({ t: 'fam', op: 'born', n }); },
  fmPart() { FN.fkPop({}); send({ t: 'folklove', op: 'end', fid: me.fam?.id }); },
});
