'use strict';
// 🎓 new-player onboarding (19 Dec) (part of game.js: the server puts it back in place, see server/static.js).
// Rules + saved step live on the server (server/onboard.js, me.ob). Here: the goal line on top (tap = arrow for 5 s),
// the HUD opening step by step (body.obL0..2), a spotlight that makes you press the real button, button labels,
// long-press help (0.4 s) and the ❓ list of every button. Other players stay hidden until the social step.
const obOn = () => !!me?.ob && !me.ob.done && (me.ob.s || 0) < (me.ob.n || 5);
const obLvl = () => obOn() ? Math.min(me.ob.s || 0, 3) : 3;   // 0 walk + action · 1 + bag, stats · 2 + map, clock · 3 everything
const obHideOther = p => obLvl() < 3 && !!me && p.id !== myId && !(p.npc && !p.bot);   // used by inMyDim (zombie.js): NPCs stay
// spotlights: one at a time, each once (remembered on this phone); hints leave movement and other controls available
const OB_SPOTS = [
  { id: 'talk', sel: '#actBtn', t: 'กดปุ่มโต้ตอบ คุยกับลุงจุก', when: () => me.ob.s === 0 && near?.id === 'staff_beggar' },
  { id: 'bag', sel: '#bagBtn', t: 'เปิดกระเป๋า แล้วกินขนมปัง', when: () => me.ob.s === 1 },
  { id: 'cast', sel: '#actBtn', t: 'กดปุ่มใหญ่ เหวี่ยงเบ็ด', when: () => me.ob.s === 3 && near?.id === 'water' && !me.cast },
  { id: 'shop', sel: '#actBtn', t: 'กดปุ่มใหญ่ เข้าร้านขายปลา', when: () => me.ob.s === 4 && near?.type === 'fishclub' },
  { id: 'sellall', sel: '#panel [data-m*="fishSellAll"]', t: 'กดขายปลา รับเงิน', inP: 1, when: () => me.ob.s === 4 && panel?.kind === 'fishclub' },
];
const OBX = { spot: null, job: false, egg: false, rewardAt: 0, seen: new Set() };
try { JSON.parse(localStorage.getItem('lt_obspot') || '[]').forEach(k => OBX.seen.add(k)); } catch { }
const obSeen = id => { OBX.seen.add(id); try { localStorage.setItem('lt_obspot', JSON.stringify([...OBX.seen])); } catch { } };
function obNear(st, r) { const s = STN(st), m = P.get(myId); return !!s && !!m && Math.hypot(m.x - s.x, m.y - s.y) <= (s.r || 1.3) + r; }
const obVis = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden'; };
const obBusy = () => !!(me?.cast || msQ || $('.nbFishPop, .catchPop, #dailyWrap:not(.hidden)') || panel || dlgQ || $('#reqs .req, #reqTop .req') || $('.hatchPop') || !$('#mapView')?.classList.contains('hidden') || !$('#tut')?.classList.contains('hidden'));
const obWalking = () => !!(guide && autoNav);
const obPopupBlocked = () => obOn() || OBX.egg || OBX.rewardAt || pendingDaily || obBusy() || obWalking();
function obEl(id, tag = 'div') { let e = document.getElementById(id); if (!e) { e = document.createElement(tag); e.id = id; document.body.appendChild(e); } return e; }
function obTick() {
  const on = !!(me && G && obOn()), L = on ? obLvl() : 3;
  for (let i = 0; i < 3; i++) document.body.classList.toggle('obL' + i, on && L === i);
  document.body.classList.toggle('obOn', on);
  try { localStorage.setItem('lt_obdone', on ? '' : '1'); } catch { }
  const tr0 = $('#obTrack'), sk = $('#obSkip');
  if (on || !me || me.career !== 'none') OBX.job = false;
  if (!on && me && G && (OBX.job || OBX.egg || OBX.rewardAt)) {
    const blocked = obBusy() || obWalking();
    // The shop can stay open indefinitely. Start the grace period only when the shortcut is visible.
    if (!blocked && OBX.rewardAt === -1) OBX.rewardAt = performance.now() + 12000;
    if (!blocked && performance.now() >= OBX.rewardAt) {
      OBX.rewardAt = 0;
      if (OBX.egg) { OBX.egg = false; nbEggCard(); }
      else if (pendingDaily) { const d = pendingDaily; pendingDaily = null; showDaily(d); }
    }
    if (OBX.job) {
      obSpot(null); $('#obArrow')?.remove(); sk?.remove();
      const t = obEl('obTrack', 'button');
      t.style.visibility = obBusy() || obWalking() ? 'hidden' : '';
      t.style.top = Math.max(8, ($('#card')?.getBoundingClientRect().bottom || 0) + 6) + 'px';
      t.textContent = '💼 ' + tr('สมัครงานแรก');
      t.onclick = () => { OBX.job = false; t.remove(); jobPick(); };
      return;
    }
  }
  if (!on) { tr0?.remove(); sk?.remove(); obSpot(null); $('#obArrow')?.remove(); return; }
  // the goal line: one line, top centre, below the stats card once that shows
  const label = me.ob.id === 'fish' && near?.id === 'water' ? 'กดปุ่มใหญ่ เหวี่ยงเบ็ด' : OB_LABELS[me.ob.id] || me.ob.text;
  const t = obEl('obTrack', 'button'), txt = `${me.ob.s + 1}/${me.ob.n} ${tr(label || '')}`;
  if (t.dataset.k !== txt) { t.dataset.k = txt; t.innerHTML = `<i>🎯</i><span>${esc(txt).replace(/(\d) (?=LC\b)/g, '$1&nbsp;').split(' ').map(w => `<span>${w}</span>`).join(' ')}</span>`; t.onclick = obPoint; }
  const card = $('#card'), cr = L >= 1 && obVis(card) ? card.getBoundingClientRect() : null;
  let top = cr && cr.right > innerWidth * .3 ? Math.round(cr.bottom + 6) : 8;
  const busy = obBusy();
  t.style.top = top + 'px'; t.style.visibility = busy || top < 2 ? 'hidden' : '';
  const s = obEl('obSkip', 'button'); if (!s.onclick) { s.textContent = tr('ข้าม'); s.onclick = () => popup(tr('ข้ามช่วงเริ่มต้น? ปุ่มทั้งหมดจะเปิดเลย (ไม่ได้รางวัลที่เหลือ)'), [[tr('ข้ามเลย'), 'warn', () => { send({ t: 'ob.skip' }); obSpot(null); }], [tr('เล่นต่อ'), 'primary', () => { }]]); }
  s.style.visibility = busy ? 'hidden' : '';
  // the spotlight
  const pOnly = panel && !msQ && !dlgQ && !$('#reqs .req, #reqTop .req');   // 💰 a spot inside the open panel (fish club sell-all)
  const sp = OB_SPOTS.find(x => (x.inP ? pOnly : !busy) && !OBX.seen.has(x.id + ':' + me.ob.s) && x.when() && obVis($(x.sel)));
  obSpot(sp || null);
  obArrowDraw();
}
function obSpot(sp) {
  OBX.spot = sp; const ring = $('#obRing'), tip = $('#obTip');
  if (!sp) { ring?.remove(); tip?.remove(); return; }
  const el = $(sp.sel), r = el.getBoundingClientRect(), pad = 6, round = el.id !== 'obTrack';
  const g = obEl('obRing'); g.className = round ? 'rnd' : '';
  Object.assign(g.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
  const p = obEl('obTip'); if (p.dataset.k !== sp.id) { p.dataset.k = sp.id; p.textContent = tr(sp.t); }
  const below = r.top < innerHeight / 2, pw = Math.min(innerWidth - 16, 340);
  Object.assign(p.style, { width: pw + 'px', left: Math.round(Math.max(8, Math.min(innerWidth - pw - 8, r.left + r.width / 2 - pw / 2))) + 'px', top: below ? Math.round(r.bottom + pad + 10) + 'px' : '', bottom: below ? '' : Math.round(innerHeight - r.top + pad + 10) + 'px' });
}
// Hints never consume movement, map or fishing input.
addEventListener('pointerdown', e => {
  const sp = OBX.spot;
  if (sp && $(sp.sel)?.contains(e.target)) { obSeen(sp.id + ':' + me.ob.s); obSpot(null); }
}, true);
const OB_LABELS = {
  talk: 'แตะไปหาลุงจุก คุยรับ 100 LC',
  eat: 'เปิดกระเป๋า กินขนมปัง',
  pier: 'แตะไปท่าตกปลา',
  fish: 'แตะไปริมน้ำ ตกปลา 1 ตัว',
  sell: 'แตะไปขายปลาที่สมาคมประมง',
};
const obGo = () => me.ob.go === 'fishclub' ? fishShop() : me.ob.go;   // sell the fish at whichever shop is nearer
function obWalk(key) {
  setGuide(key, true, true);
  if (guide) guide.onboarding = true;
}
function obPoint() {
  if (!obOn() || obBusy()) return;
  FX.play('click');
  if (me.ob.id === 'fish' && near?.id === 'water') { obArrowDraw(); return; }
  if (me.ob.go) obWalk(obGo());
  if (!me.ob.go) { const b = $('#bagBtn'); b?.classList.add('obBlink'); setTimeout(() => b?.classList.remove('obBlink'), 5000); }
  obArrowDraw();
}
function obArrowDraw() {
  const a = $('#obArrow');
  if (!me?.ob?.go || !obOn() || obBusy() || guide || near?.id === obGo() || (me.ob.id === 'fish' && near?.id === 'water')) { a?.remove(); return; }
  const m = P.get(myId), g = targetOf(obGo()); if (!m || !g) return a?.remove();
  const h = nextHop(m, g) || g, c = camera(), sx = m.rx * TS - c.x, sy = (m.ry - .6) * TS - c.y, ang = Math.atan2(h.y - m.y, h.x - m.x), R = 64;
  const e = obEl('obArrow'); e.textContent = '➤';
  Object.assign(e.style, { left: Math.round(sx + Math.cos(ang) * R) + 'px', top: Math.round(sy + Math.sin(ang) * R) + 'px', transform: `translate(-50%,-50%) rotate(${ang}rad)` });
}
setInterval(obTick, 200);
// 🎉 the server moved the goal on (real action done)
function obMsg(m) {
  if (me?.ob) { me.ob.s = m.s; if (m.fin || m.skip) me.ob.done = 1; }
  OBX.job = !!m.fin && me?.career === 'none'; obSpot(null);
  if (m.fin) { FX.play('levelup'); try { kBanner('🎉 พร้อมใช้ชีวิตในเมืองแล้ว!', 'ปุ่มทั้งหมดเปิดแล้ว · แตะค้างที่ปุ่มไหนก็ได้ ดูว่าทำอะไร'); } catch { } }
  else if (!m.skip) FX.play('chime');
  if (m.fin || m.skip) OBX.rewardAt = OBX.job ? -1 : performance.now() + 3500;
}
// 💡 long-press (0.4 s) any HUD button or status bar = what it does (the press is not used)
const OB_HELP = {
  '#bagBtn': ['🎒 กระเป๋า', 'ของที่มีอยู่ แตะของเพื่อกิน ใช้ หรือขาย'],
  '#restBtn': ['😌 พักผ่อน', 'นั่งพักหลับตา พลังงานฟื้นเร็วขึ้น'],
  '#emoBtn': ['😀 อิโมจิ', 'ส่งท่าทางขึ้นบนหัว ให้คนรอบตัวเห็น'],
  '#runBtn': ['👟 วิ่ง', 'เดินเร็วขึ้น ใช้พลังงานนิดหน่อย'],
  '#talkBtn': ['💬 คุย', 'คุยกับคนหรือ NPC ที่อยู่ใกล้ที่สุด'],
  '#cbOpen': ['💬 แชท', 'คุยกับคนทั้งเมือง'],
  '#phoneBtn': ['📱 มือถือ', 'แอปทั้งหมด: เควสต์ ธนาคาร ตลาด ตั้งค่า'],
  '#mailFab': ['✉️ จดหมาย', 'ของขวัญและข่าวจากเมือง'],
  '#eyeBtn': ['👁️ ซ่อนจอ', 'ซ่อนปุ่ม เหลือแค่ปุ่มเดินกับปุ่มใหญ่'],
  '#miniWrap': ['🗺️ แผนที่', 'แตะดูทั้งเมือง เลือกที่ไหนก็พาเดินไปได้'],
  '#clock': ['🕐 เวลาในเมือง', 'ร้านและงานเปิดปิดตามเวลานี้'],
  '#meMoney': ['💰 เงินสด', 'เงินในมือ ฝากธนาคารได้ ดอกเบี้ยงอกทุกวัน'],
  '#meGems': ['💎 เพชร', 'ใช้ซื้อของพิเศษ ได้จากภารกิจและกิจกรรม'],
  '[data-bar="energy"]': ['⚡ พลังงาน', 'ใช้ทำงาน ตกปลา วิ่ง · หมดแล้วนอนหรือพักเพื่อฟื้น'],
  '[data-bar="hunger"]': ['🍚 ความอิ่ม', 'กินของจากกระเป๋าหรือร้านอาหารเพื่อเติม'],
  '[data-bar="health"]': ['❤️ สุขภาพ', 'ป่วยหรือหิวนานจะลด · หาหมอที่โรงพยาบาล'],
  '[data-bar="happy"]': ['😊 ความสุข', 'เล่นสนุก คุยกับคน ทำให้สุขขึ้น'],
  '#actBtn': ['👆 ปุ่มโต้ตอบ', 'คุย เข้าอาคาร ตกปลา ใช้งาน · กดค้าง = วิ่ง'],
};
{
  let lp = null; const SEL = Object.keys(OB_HELP).filter(k => k !== '#actBtn').join(',');
  const stop = () => { if (lp) clearTimeout(lp.tm); lp = null; };
  addEventListener('pointerdown', e => {
    stop(); const el = e.target.closest?.(SEL); if (!el || OBX.spot) return;
    const k = Object.keys(OB_HELP).find(s => el.matches(s)); if (!k) return;
    lp = { x: e.clientX, y: e.clientY, tm: setTimeout(() => { obTip(el, OB_HELP[k]); OBX.eat = performance.now() + 900; try { navigator.vibrate?.(15); } catch { } }, 400) };
  }, true);
  addEventListener('pointermove', e => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) stop(); }, true);
  addEventListener('pointerup', stop, true); addEventListener('pointercancel', stop, true);
  addEventListener('click', e => { if (performance.now() < (OBX.eat || 0)) { OBX.eat = 0; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation?.(); } }, true);   // the long press does not use the button
  addEventListener('contextmenu', e => { if (e.target.closest?.(SEL)) e.preventDefault(); }, true);
}
function obTip(el, [h, d]) {
  $('#obHelpTip')?.remove(); const r = el.getBoundingClientRect(), t = document.createElement('div'); t.id = 'obHelpTip';
  t.innerHTML = `<b>${esc(tr(h))}</b><span>${esc(tr(d))}</span>`; document.body.appendChild(t);
  const w = t.offsetWidth, hh = t.offsetHeight, up = r.top > hh + 16;
  Object.assign(t.style, { left: Math.round(Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2))) + 'px', top: Math.round(up ? r.top - hh - 8 : r.bottom + 8) + 'px' });
  setTimeout(() => t.remove(), 2600);
}
// ❓ every button, any time (⚙️ settings)
function obHelpPanel() {
  return `<h2>❓ ปุ่มต่างๆ ทำอะไร</h2><div class="sub">แตะค้างที่ปุ่มบนจอ 0.4 วินาที ก็ดูคำอธิบายได้ (ไม่กดใช้งานจริง)</div><div class="list obHelpList">${Object.values(OB_HELP).map(([h, d]) => `<div class="row"><b>${esc(h)}</b><span class="sub">${esc(d)}</span></div>`).join('')}</div>`;
}
