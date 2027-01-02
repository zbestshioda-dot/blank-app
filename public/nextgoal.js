'use strict';
// 🪧 ป้าย 3 ทาง (22 Dec) (part of game.js: the server puts it back in place, see server/static.js)
// Rules, texts and money are the server's (server/nextgoal.js). me.nx = null: not a newcomer, nothing here shows. Otherwise
// { g goal picked, p its progress, k goals done, off, q quiet, o: [{ id, i lane, t title, h hint, ic, n how many, m minutes, r LC, at places, old }],
//   b lamps lit (-1: today's gift box is out), bn how many make a box, bx 0 or the box waiting for you: [LC, home piece, gems] }
// Here: the goal bar in the place of the story line (tap = you walk there) and the signpost with three ways.
// The signs come up by themselves only when the server says so, at a calm moment. ✕ or 10 s: they fold into the bar, a tap on the bar brings them back
// 🎁 Every goal lights a lamp in the bar, five = a gift box: the bar turns red, a tap opens it, pick 1 of 3 (the very first box opens by itself)
const NXT = { want: 0, box: 0, at: 0, el: null, auto: 0, did: 0, sent: 0, g0: '', ft: 0, xy: '', still: 0, dly: 0, won: null, go: '', ar: '', walk: 0, sig: '', mk: null, mg: 0 };
const NG_MS = 10000, NG_MS_ASKED = 20000;      // came up by itself / you opened it
const NG_TAG = [['ใกล้สุด', ''], ['เงินเยอะสุด', 'm'], ['ของใหม่', 'n']];
const NG_ICON = '<svg class="ngIc" viewBox="0 0 28 28" aria-hidden="true"><g stroke="#2a1608" stroke-width="1.6" stroke-linejoin="round"><path d="M12.4 2h3.2v24h-3.2z" fill="#8a5a30"/><path d="M4 5h15l5 4-5 4H4z" fill="#F0B53A"/><path d="M24 14.5H10l-5 3.8 5 3.8h14z" fill="#D9A85B"/></g></svg>';
const NG_WOOD = '<svg viewBox="0 0 326 60" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="ngWood" patternUnits="userSpaceOnUse" x="-44" y="-28" width="414" height="123"><image href="assets/ui/k_nameplate.webp?v=1" width="414" height="123" preserveAspectRatio="none"/></pattern></defs><path d="M6,2H296L324,30L296,58H6Q2,58 2,54V6Q2,2 6,2Z" fill="url(#ngWood)" stroke="#2a1608" stroke-width="3" stroke-linejoin="round"/><path d="M8,6H294L318,30L294,54H8Q6,54 6,52V8Q6,6 8,6Z" fill="none" stroke="#D9A85B" stroke-width="1.7" stroke-linejoin="round"/></svg>';
const ngOn = () => !!me?.nx && !me.nx.off && !obOn() && (me.nx.o.length > 0 || !!me.nx.bx);
const ngCur = () => me.nx.o.find(c => c.id === me.nx.g);
const ngPic = ic => /\//.test(ic) ? `<img src="assets/${ic}.webp?v=d3" alt="">` : ic;   // an emoji turns into the game's own pixel icon by itself (pxIconize)
const ngCoin = n => n ? ` +${n}<img src="assets/hud/coin.webp?v=d3" alt="LC">` : '';

// ---------------------------------------------------------------- where a goal is done
// steps from you to a place: doors and gates on the way count, not the coordinates inside a room or on another map
function ngFar(g) {
  const m = P.get(myId), A = m && areaOf(m.x, m.y); if (!A) return 1e9;
  const R = AREA[g.area], to = R?.kind === 'room' && A.id !== g.area && R.doorPt || g, a = mapOf(A.id), b = mapOf(g.area);
  const from = a !== b ? G.stations.find(s => s.type === 'gate' && s.area === b && GATE_TO[s.to] === a) : A.kind === 'room' && A.id !== g.area && A.doorPt;
  return Math.hypot(to.x - (from || m).x, to.y - (from || m).y) + (a !== b ? 60 : 0);
}
const ngSpot = k => { const g = k && targetOf(k); return g ? { ...g, id: k } : null; };   // a copy: setGuide writes on it · id: am I standing there? (handTick)
// your own vegetable bed: an empty one, standing right under it
function ngBed() {
  const h = wd?.houses?.[me.house], A = AREA['yard' + me.house]; if (!h || !A) return null;
  const L = h[2].map(k => [k, furnPos(h, k)]).filter(([k, p]) => p?.[0] === 9 && G.shop.furniture[fbase(k)]?.field), b = L.find(([k]) => !h[10]?.[k]) || L[0];
  return b && { x: yX(A) + b[1][1], y: yY(A) + b[1][2] + .5, label: 'แปลงผัก', area: A.id };
}
function ngTgt(c) {
  const m = P.get(myId), A = m && areaOf(m.x, m.y), home = () => ngSpot('door_house' + me.house);
  switch (c.id) {
    case 'sell': return ngSpot(fishShop());
    case 'work1': case 'work2': { const g = misTarget(); return g ? { x: g.x, y: g.y, area: g.area || me.mis?.cur?.area || 'town', label: me.mis?.cur?.label || 'งาน' } : ngSpot(ngBoss() || workTarget(me.career)); }   // on a mission: its next step
    case 'home': return home();
    case 'furn': return !inMyHome() ? home() : A.yard ? ngSpot('ydoor' + me.house) : null;
    case 'veg': return inMyHome() ? ngBed() : home();
    case 'chat': { const p = [...P.values()].filter(p => p.fid && areaOf(p.x, p.y)?.id === A?.id).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0]; return p ? { player: p.id, label: p.name } : null; }
  }
  return c.at.map(ngSpot).filter(Boolean).sort((a, b) => ngFar(a) - ngFar(b))[0] || null;
}
// go and do it: walk there, or open what it needs
function ngDo(c) {
  if (panel) closePanel();
  const A = areaOf(P.get(myId)?.x, P.get(myId)?.y), home = inMyHome(); NXT.go = ''; NXT.walk = 0;
  if (c.id === 'home' && hwCan()) return hwStart();   // 🏡 taught: yourself, go home, the motorbike
  if (c.id === 'job') return ngHire() ? ngBlink() : jobPick();
  if (/^work/.test(c.id) && me.mis?.cur?.k === 'twist') return ngBlink();   // (a choice to make right here)
  if (c.id === 'egg') return nbEggCard();
  if (c.id === 'chat') { const n = me.nx?.w && near?.id === 'guide' && STAFF.find(x => x.guide); if (n) return guideTalk(n); const g = ngTgt(c), o = g?.player && P.get(g.player); if (o) return walkToTalk(o); }   // พี่ฟ้า beside you first; people on their way somewhere are followed and spoken to
  if (c.id === 'favour') return FN.openJournal();
  if (c.id === 'story') return msGo();
  if (c.id === 'furn' && home && !A.yard) {   // in the house: the first piece from storage stands two steps further in (you came in by the door mat) with ✓ on it
    const h = wd?.houses?.[me.house], k = h && (me.furniture || []).find(k => { const f = G.shop.furniture[fbase(k)]; return f && !f.tile && f.cat !== 'garden' && !furnPos(h, k); });
    if (!k) return openPanel({ kind: 'homedeco' });
    startPlace(k); if (!placing) return;
    const [x0, x1, y0, y1] = placing.bx, x = placing.x; placing.y = clamp(Math.round((P.get(myId).y - A.y - (A.fy || 0)) * 2) / 2 - 2, y0, y1); placing.set = true; decoBack = false;   // (✓ = done, not on to arranging everything)
    for (const d of [0, 1.5, -1.5, 3, -3]) { placing.x = clamp(x + d, x0, x1); if (!placeBad()) break; }
    decoBtns(); return layoutFurniture();
  }
  if (c.id === 'veg' && home && !heldTool.startsWith('sd_') && toolOwn('seed')) toolHold('sd_' + seedMine()[0]);   // seeds in hand by themselves: nobody new finds the swap button
  const water = /^fish/.test(c.id) && near?.id === 'water', g = !water && ngTgt(c);
  if (g) {
    if (c.id === 'home' || c.id === 'furn' || c.id === 'veg' && !home) { NXT.go = c.id; NXT.ar = A?.id; }   // in through your own door and on from there: ngTick
    setGuide(g, true, true); if (!guide?.here) { NXT.walk = 1; if (NXT.go) guide.onboarding = true; return; }   // (no "you are there, press the button": the door opens by itself)
  } else if (c.id === 'chat') return FN.openFolks();
  ngBlink();   // already there
}
const ngBoss = () => MIS_CAREERS.includes(me.career) && STAFF.find(x => x.career === me.career && !x.keeper && targetOf(x.st))?.st;   // who gives you missions
const ngHire = () => !!near && STAFF.some(x => x.st === near.id && x.career && !x.keeper);   // beside somebody who hires
const ngBlink = () => { const b = $('#actBtn'); b?.classList.add('obBlink'); setTimeout(() => b?.classList.remove('obBlink'), 5000); };   // the big button is next

// ---------------------------------------------------------------- the goal bar
function ngHint(c) {
  if (HW.on && c.id === 'home' && HW_SAY[HW.k]) return HW_SAY[HW.k];
  if (c.id === 'story' && MSV?.step && !MSV.end) return msHint(MSV.step);
  if (/^fish/.test(c.id) && near?.id === 'water') return 'กดปุ่มใหญ่ เหวี่ยงเบ็ด';
  if (c.id === 'job' && ngHire()) return 'กดปุ่มใหญ่ คุยเพื่อสมัคร';
  if (/^work/.test(c.id) && me.mis) return 'ทำภารกิจให้จบ แล้วรับค่าจ้าง';
  if (/^work/.test(c.id) && near && near.id === ngBoss()) return sftKind(me.career) ? 'กดปุ่มใหญ่ คุยแล้วเลือก เข้ากะ' : 'กดปุ่มใหญ่ คุยรับภารกิจ';
  if (c.id === 'veg' && inMyHome()) return heldTool.startsWith('sd_') ? near?.type === 'yfield' ? 'กดปุ่มใหญ่ หว่านเมล็ด' : 'ยืนข้างแปลงผัก กดปุ่มใหญ่หว่านเมล็ด' : 'แตะปุ่มสลับของในมือให้เป็นเมล็ด';
  return me.nx.b === me.nx.bn - 1 ? 'เสร็จอันนี้ ได้กล่องของขวัญ!' : c.h;
}
const ngLamps = (b, lit) => `<em class="lm"><i class="ngL">${Array.from({ length: me.nx.bn }, (_, i) => `<u class="${i >= b ? '' : lit && i === b - 1 ? 'on new' : 'on'}"></u>`).join('')}</i><img src="assets/hud/gift.webp?v=d3" alt="">${b < me.nx.bn ? `ทำอีก ${me.nx.bn - b} อย่าง` : 'ครบแล้ว!'}</em>`;
function ngPaint() {
  const el = $('#ngLine'), X = me.nx, w = NXT.won && performance.now() < NXT.won.until ? NXT.won : null, box = !w && !!X.bx, c = !w && !box && ngCur(), n = c && c.n > 1 ? `${X.p}/${c.n}` : '';
  const ti = w ? w.ti || 'เสร็จแล้ว!' : box ? 'เปิดกล่องของขวัญ' : c ? c.t : 'เลือกทางต่อไป', say = t => `<em>${esc(t)}</em>`;
  const em = w ? w.b > 0 ? ngLamps(w.b, 1) : say(w.t) : box ? say(`ทำครบ ${X.bn} อย่าง เลือกได้ 1 ชิ้น`) : c ? say(ngHint(c)) : X.b >= 0 ? ngLamps(X.b) : say('แตะดู 3 ทาง'), go = c && !guide && !HW.on && X.k < 5 && !/^กดปุ่ม/.test(ngHint(c)), sig = [ti, em, n, w?.pay, !!c, go].join('|');
  if (sig === NXT.sig) return; NXT.sig = sig;
  el.classList.toggle('win', !!w); el.classList.toggle('ask', !w && !c && !box); el.classList.toggle('ngGift', box);
  el.innerHTML = `<button type="button" class="ngGo">${box ? '<img src="assets/hud/gift.webp?v=d3" alt="">' : c ? '<img src="assets/hud/where.webp?v=d3" alt="">' : NG_ICON}<span><b><span>${esc(ti)}</span>${w ? ngCoin(w.pay) : ''}${n ? `<i>${n}</i>` : ''}</b>${em}</span>${go ? `<u>${esc(tr('พาไป'))}</u>` : ''}</button>${c ? `<button type="button" class="ngAsk" aria-label="เปลี่ยนเป้าหมาย">${NG_ICON}</button>` : ''}`;
}
$('#ngLine').onclick = e => {
  e.stopPropagation(); if (!ngOn() || dlgQ || msQ) return; FX.play('click'); const c = ngCur(), box = !!me.nx.bx;
  if (!box && c && !e.target.closest('.ngAsk')) return ngDo(c);
  if (me.nx.w) return popup(tr('อยากลองอย่างอื่นแทนไหม?'), [[tr('ดูทางอื่น'), 'primary', () => { send({ t: 'next', op: 'free' }); if (pendingDaily) OBX.rewardAt = -1; }], [tr('ทำต่อ'), '', () => { }]]);   // 🌱
  if (NXT.el?.isConnected) return ngFold('x');
  if (NXT.el) ngDrop(NXT.el); if (panel) closePanel(); box ? ngBox(0) : ngShow(0);
};

// ---------------------------------------------------------------- the signpost
// as big as the free room under your feet allows: full planks, else low ones (no room there at all: anywhere but on you).
// A small phone: the small round buttons step aside while you choose, then the question above goes too (the bar says it), so a plank is never too thin for a finger
const NG_SIDE = '#emoBtn,#restBtn,#rideBtn,#moreBtn,#eyeBtn';
function ngFit(d) {
  const B = document.body.classList; B.remove('ngTight'); const W = innerWidth, H = innerHeight, s = popSelf(), w = clamp(W - 12, 340, 362), z0 = Math.min(clamp(window.UIZ || 1, 1, 1.25), (W - 12) / w), gift = d.classList.contains('ngGift');
  const cam = popSafe(W, H), hud = [...cam, ...popRects(POP_HUD, d)], few = [...cam, ...popRects(POP_HUD, d, NG_SIDE)], L = [];   // [0 full · 1 low · 2 low without the question, small buttons aside, zoom, plank height]
  for (let z = z0; z > .94 || z === z0; z -= .05) L.push([0, 0, z, 60]);
  for (const [k, side, min] of [[1, 0, 41], [1, 1, 41], [2, 0, 41], [2, 1, 41], [2, 1, 36], [2, 1, 32]]) for (let z = z0; z > .79; z -= .05) L.push([k, side, z, Math.max(k > 1 ? 32 : 44, min / z)]);
  const tall = (k, h) => gift ? [230, 140, 110][k] : [54, 36, 6][k] + h * 3, at = obs => L.find(([k, side, z, h]) => freeSpot((k || gift ? 344 : w) * z, tall(k, h) * z, W / 2, H * .8, [...obs, ...(side ? few : hud)], W, H, 6, .4));
  const [k, side, z, h] = s && at([{ left: 0, right: W, top: 0, bottom: s.bottom }]) || at(s ? [s] : []) || [1, 1, .8, 44];
  d.classList.toggle('slim', !!k); d.classList.toggle('bare', k > 1); B.toggle('ngTight', !!side); for (const [n, v] of [['--ngw', w + 'px'], ['--ngz', z.toFixed(3)], ['--ngh', h.toFixed(1) + 'px']]) d.style.setProperty(n, v);
}
function ngShow(auto) {
  const m = P.get(myId), w = auto && NXT.won, d = document.createElement('div'); d.id = 'ngPost'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'ไปทางไหนต่อดี?');
  const side = me.nx.o.map(c => { const g = ngTgt(c), h = g && m && nextHop(m, g); return h ? Math.sign(h.x - m.x) || 1 : 0; }), other = side.reduce((a, b) => a + b, 0) > 0 ? -1 : 1;   // they point to where it really is; one without a place takes the emptier side
  d.innerHTML = `<div class="ngIn"><div class="ngHd${w ? ' won' : ''}${(side[0] || other) < 0 ? '' : ' xl'}">${w ? `<b class="w"><span>เสร็จแล้ว!</span>${ngCoin(w.pay)}</b>` : ''}<b class="q">ไปทางไหนต่อดี?</b><button type="button" class="ngX" aria-label="ปิดป้าย"><img src="assets/hud/x.webp?v=d3" alt=""></button></div>` + me.nx.o.map((c, j) => {
    const left = (side[j] || other) < 0, cur = c.id === me.nx.g, [tag, k] = cur ? ['กำลังทำ', 'c'] : c.old ? ['เปลี่ยนบรรยากาศ', 'n'] : NG_TAG[c.i];
    return `<button type="button" class="ngW ${left ? 'l' : 'r'}" data-i="${c.i}" style="--d:${120 + j * 90}ms">${NG_WOOD}<i>${ngPic(c.ic)}${TOUCH_UI ? '' : `<kbd>${j + 1}</kbd>`}</i><span><b>${esc(c.t)}</b><small><em class="${k}">${tag}</em><span>${c.m} นาที</span></small></span>${c.r ? `<strong>${ngCoin(c.r)}</strong>` : ''}</button>`;
  }).join('') + '</div>';
  d.onclick = e => { const b = e.target.closest('.ngX,.ngW'); if (!b) return; e.stopPropagation(); FX.play('click'); if (b.dataset.i) ngPick(+b.dataset.i); else ngFold('x'); };
  ngUp(d, auto, auto ? NG_MS : NG_MS_ASKED, () => { if (auto && !NXT.sent) { NXT.sent = 1; send({ t: 'next', op: 'shown' }); } });
}
function ngUp(d, auto, ms, show) {
  Object.assign(NXT, { want: 0, box: 0, el: d, auto, did: 0, sent: 0, g0: me.nx.g, won: null });
  stage(d, ms, { low: true, first: true, now: !auto, mine: !auto, fit: ngFit, show: () => {   // (small lines and chips make way)
    FX.play('pop'); show();
    clearTimeout(NXT.ft); NXT.ft = setTimeout(() => ngFold('idle'), ms - 350);
  } });
}
// 🎁 the box of five goals: it lands, the lid flies off, three gifts come out. Pick one
function ngBox(auto) {
  const [lc, k, gem] = me.nx.bx, f = G.shop.furniture[fbase(k)], d = document.createElement('div'); d.id = 'ngPost'; d.className = 'ngGift'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'เลือกของขวัญ 1 ชิ้น');
  const gifts = [['<img src="assets/hud/money.webp?v=d3" alt="">', money(lc), 'ใช้ได้เลย'], [`<canvas data-spr="${furnSpr(k)}" width="76" height="57"></canvas>`, f?.name || '', f?.cat === 'garden' ? 'วางในสวน' : 'วางในบ้าน'], ['<img src="assets/hud/gem.webp?v=d3" alt="">', `เพชร ${gem} เม็ด`, 'ซื้อของพิเศษ']];
  d.innerHTML = `<div class="ngIn"><div class="ngHd"><b class="q">เลือกของขวัญ 1 ชิ้น</b><button type="button" class="ngX" aria-label="ปิดกล่อง"><img src="assets/hud/x.webp?v=d3" alt=""></button></div><div class="ngGs">` + gifts.map(([pic, t, s], i) =>
    `<button type="button" class="ngT" data-i="${i}"><i>${pic}</i>${TOUCH_UI ? '' : `<kbd>${i + 1}</kbd>`}<b${t.length > 22 ? ' class="s"' : ''}>${esc(t)}</b><small>${s}</small></button>`).join('') + '</div><div class="ngBx"><i></i><img class="bd" src="assets/hud/gift.webp?v=d3" alt=""><img class="ld" src="assets/hud/gift.webp?v=d3" alt=""></div></div>';
  d.onclick = e => { const b = e.target.closest('.ngX,.ngT'); if (!b) return; e.stopPropagation(); if (b.dataset.i) ngTake(+b.dataset.i); else { FX.play('click'); ngFold('x'); } };
  ngUp(d, auto, (auto ? NG_MS : NG_MS_ASKED) + 1200, () => { NXT.at = performance.now() + 1100; setTimeout(() => { if (d.isConnected) FX.play('legend'); }, 620); });
}
function ngTake(i) {
  const d = NXT.el; if (!d || NXT.did || !me.nx?.bx || performance.now() < NXT.at) return; NXT.did = 1;   // (still flying out: a finger that was already on its way takes nothing)
  d.querySelector(`[data-i="${i}"]`)?.classList.add('on'); d.classList.add('picked'); setTimeout(() => ngDrop(d), 420);
  send({ t: 'next', op: 'box', i }); me.nx.bx = 0; NXT.won = { ti: 'ได้ของขวัญแล้ว!', t: me.nx.b < 0 ? `พรุ่งนี้ทำครบ ${me.nx.bn} อย่าง ได้อีกกล่อง` : `ทำครบ ${me.nx.bn} อย่าง ได้อีกกล่อง`, until: performance.now() + 4500 }; ngPaint();
  FX.play('chime'); const s = P.get(myId); if (s) { FX.burst(s.x, s.y - .8, '#ffd34d', 18); FX.ring(s.x, s.y, '#ffd34d', 700, 1.2); }
}
function ngDrop(d) { STG.q = STG.q.filter(q => q.el !== d); if (STG.cur?.el === d) stgEnd(); else d.remove(); if (NXT.el === d) NXT.el = null; }
// ✕ or nobody picked: they slide into the bar, so you see where they come back from
function ngFold(how) {
  const d = NXT.el, b = $('#ngLine'); if (!d?.isConnected || NXT.did) return; NXT.did = 1;
  if (NXT.auto && NXT.sent) send({ t: 'next', op: how });   // (the box is not counted)
  const p = d.getBoundingClientRect(), q = b.getBoundingClientRect();
  if (q.width) { d.style.setProperty('--fx', Math.round(q.left + q.width / 2 - p.left - p.width / 2) + 'px'); d.style.setProperty('--fy', Math.round(q.top + q.height / 2 - p.top - p.height / 2) + 'px'); }
  d.classList.add('away'); setTimeout(() => ngDrop(d), 300);
  b.classList.add('ping'); setTimeout(() => b.classList.remove('ping'), 1300);
}
function ngPick(i) {
  const d = NXT.el, c = me.nx.o.find(c => c.i === i); if (!c || !d || NXT.did) return; NXT.did = 1;
  d.querySelector(`[data-i="${i}"]`)?.classList.add('on'); d.classList.add('picked'); setTimeout(() => ngDrop(d), 260);
  if (c.id === me.nx.g) return ngDo(c);
  send({ t: 'next', op: 'pick', i });   // the server's answer (go) starts the walk
}
function ngMsg(m) {
  const t = performance.now(); if (!me) return;
  if (m.fin) kBanner('🎉 พร้อมใช้ชีวิตในเมืองแล้ว!', fsPaid(m), '', 3200), fsEnd();
  if (m.fin && pendingDaily) OBX.rewardAt = -1;   // 🌱 the first life is under way: now the login gift, then the signs
  if (m.done) {
    if (me.nx) { me.nx.g = ''; me.nx.p = 0; }   // (the new signs come with the next state, a moment later)
    NXT.won = { t: m.done, pay: m.pay, b: m.b, until: t + 3500 }; FX.play('chime'); juHit(.35); const s = P.get(myId); if (s) { FX.burst(s.x, s.y - .8, '#ffd34d', 16); FX.ring(s.x, s.y, '#ffd34d', 700, 1.2); }
    ngPaint(); if (m.pop || m.box > 1) { NXT.want = t + (m.pop ? 600 : 1600); NXT.box = m.pop ? 0 : 1; } return;   // (the fifth lamp lights first)
  }
  if (m.pop) { NXT.won = null; NXT.want = t + 600; NXT.box = 0; return; }
  if (m.go) { if (!me.nx) return; me.nx.g = m.go; me.nx.p = 0; ngPaint(); const c = ngCur(); if (c) ngDo(c); return; }
  toast('ทางนั้นทำไปแล้ว ลองเลือกใหม่อีกที', '🪧'); setTimeout(() => { if (ngOn() && !NXT.el) ngShow(0); }, 600);
}
// something is going on: a window, talk, fish, ride, mission, mini-game, typing or another pop-up. The signs wait until you stood still for a second after it
const ngBusy = () => !!(document.hidden || STG.cur || STG.q.length || obBusy() || stgBlocked() || fishingBusy() || obWalking() || FG || placing || picking
  || me.ride || me.down || me.mis || P.get(myId)?.fn || hgIn() || ['mgOn', 'fcOn'].some(c => document.body.classList.contains(c)) || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || ''));
// 💼 a mission taken for a sign: the arrow leaves the boss's desk for the next thing to do. The very first job walks you there by itself, step after step
function ngMis(c, t) {
  const M = me.mis, got = M?.cur?.items?.filter(i => i[2]).length || 0, mk = c && /^work/.test(c.id) && M ? [M.t0, M.i, got].join() : '';
  if (mk !== NXT.mk) { NXT.mg = mk && NXT.mk !== null ? t + 400 : 0; NXT.mk = mk; }   // (null = just came in: nobody is walked off at login)
  if (!NXT.mg || t < NXT.mg || !mk) return;
  const fresh = !M.i && !got;
  if (fresh && guide && c.id !== 'work1') { guide = null; autoNav = false; paintNav(); }   // (drawMisGuide shows the way)
  if (c.id !== 'work1') return void (NXT.mg = 0);
  if (dlgQ || msQ || document.querySelector('#reqs .req, #mg:not(.hidden)') || !fresh && (panel || t - NXT.still < 250)) return;
  NXT.mg = 0; ngDo(c);
}
function ngTick() {
  const on = !!(G && me && ngOn()), b = document.body.classList;
  if (b.contains('ngOn') !== on) { b.toggle('ngOn', on); $('#ngLine').classList.toggle('hidden', !on); placeLogSoon(); }
  const t = performance.now();
  if (!on) { if (NXT.el) ngDrop(NXT.el); if (t > NXT.want + 4000) NXT.want = 0; return; }   // ("come up now" can arrive a moment before the signs themselves)
  const m = P.get(myId), xy = m ? m.x.toFixed(1) + ',' + m.y.toFixed(1) : ''; if (xy !== NXT.xy) { NXT.xy = xy; NXT.still = t; }
  if (pendingDaily || OBX.rewardAt || OBX.egg || FS.end) NXT.dly = t + 2200;   // (it opens 1.5 s after its turn has come)
  ngPaint();
  const c = ngCur(); if (NXT.go && NXT.go !== c?.id) NXT.go = '';
  if (guide && c?.id === 'job') NXT.walk = 1;   // (พี่ฟ้า sends you on)
  if (NXT.walk && !guide && t - NXT.still > 250) { NXT.walk = 0; if (!NXT.go && c && near) ngBlink(); }   // arrived (the arrow ends two steps before)
  ngMis(c, t);
  if (NXT.go && !guide && !panel && m) {   // home by a sign: in through your own door, then on to the house / the bed
    if (near && (near.id === 'door_house' + me.house || near.id === 'ydoor' + me.house && NXT.go === 'furn')) { if (t - NXT.still > 250 && t > (NXT.inAt || 0)) { NXT.inAt = t + 2500; send({ t: 'enter', st: near.id }); } }
    else if (inMyHome() && areaOf(m.x, m.y)?.id !== NXT.ar) ngDo(c);
  }
  const d = NXT.el;
  if (d) {
    if (!NXT.did && (d.className.includes('ngGift') ? !me.nx.bx : me.nx.g !== NXT.g0)) { NXT.did = 1; ngDrop(d); }   // started on one of them without the sign (the box: opened on another phone)
    else if (!d.isConnected && !STG.q.some(q => q.el === d)) { if (NXT.auto && NXT.sent && !NXT.did) send({ t: 'next', op: 'idle' }); NXT.el = null; }   // a window opened over them near the end
  } else if (NXT.want && t > NXT.want) { if (NXT.box ? !me.nx.bx && t > NXT.want + 4000 : me.nx.g) NXT.want = 0; else if (ngBusy()) NXT.still = t; else if (t - NXT.still > 900 && t > NXT.dly && !(t < NXT.want + 4000 && $('#notices').firstChild)) { if (!NXT.box) ngShow(1); else if (me.nx.bx) ngBox(1); } }   // (short notices first)
}
setInterval(ngTick, 250);
addEventListener('uifit', () => { const d = NXT.el; if (d?.isConnected && STG.cur?.el === d) stgPut(STG.cur); });
// computers: 1 2 3 pick a sign (or a gift), Esc folds them (Enter / space on the one in focus)
addEventListener('keydown', e => {
  const d = NXT.el; if (!d?.isConnected || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
  const n = /^(?:Digit|Numpad)?([123])$/.exec(e.code || e.key)?.[1], f = document.activeElement, b = n ? d.querySelectorAll('.ngW,.ngT')[n - 1] : /^(Enter| )$/.test(e.key) && d.contains(f) ? f : null;
  if (!b && e.key !== 'Escape') return;
  e.preventDefault(); e.stopImmediatePropagation(); FX.play('click'); if (b?.dataset.i) (d.className.includes('ngGift') ? ngTake : ngPick)(+b.dataset.i); else ngFold('x');
}, true);
FN.ngOff = () => { if (!me.nx) return; me.nx.off = me.nx.off ? 0 : 1; send({ t: 'next', op: 'off', on: me.nx.off ? 0 : 1 }); refreshPanel(true); ngTick(); };
