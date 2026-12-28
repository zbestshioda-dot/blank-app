'use strict';
// 🌱 first three days, morning paper, night market, named benches, bus 99 (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- 🌱 first three days · 📰 morning paper · 🏮 night market · 🪑 named benches · 🚌 bus 99 (server: n3View / paperView / nmOp / sponOp / ghost*)
let N3V = null, PAPER = null, NMV = null, SPONV = null, BUS = null, xtraT = 0;
let RIFT = null;
// 🌑 the rift over the fountain (Wed / Sat 21:00, 10 minutes): near it the button sends light (the server takes one every 4 s), elsewhere it shows the way. popstage.js finds the box its place, off the buttons
function riftHud() {
  let el = $('#riftHud'); if (!RIFT?.on) return void el?.remove();
  if (!el) {
    el = document.createElement('div'); el.id = 'riftHud';
    el.innerHTML = '<b><span class="bL">🌑 รอยแยก 03:17 · น้ำพุกลางเมือง</span><span class="bS">🌑 รอยแยก</span></b><time></time><u><i></i></u><small class="bL"></small><button type="button" data-rf="go">📍 ไปน้ำพุ</button><button type="button" data-rf="hit"><span class="bL">✨ ส่งแสงปิดรอยแยก</span><span class="bS">✨ ส่งแสง</span></button>';
    el.querySelector('[data-rf="go"]').onclick = () => { FN.storyGuide({ at: 'wish' }); };
    el.querySelector('[data-rf="hit"]').onclick = e => { const b = e.currentTarget; FX.play('chime'); send({ t: 'rift', op: 'hit' }); b.disabled = true; setTimeout(() => { b.disabled = false; }, 4000); };
    document.body.appendChild(el);
  }
  const sec = Math.max(0, Math.ceil((RIFT.endAt - (Date.now() + clockOff)) / 1000)), put = (s, t) => { const n = el.querySelector(s); if (n.textContent !== t) n.textContent = t; };
  put('time', `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`); put('small', `HP ${RIFT.hp}/${RIFT.maxHp} · ผู้ร่วมช่วย ${RIFT.n || 0} คน`);
  el.querySelector('u i').style.width = clamp(Math.round(RIFT.hp / Math.max(1, RIFT.maxHp) * 100), 0, 100) + '%';
  const w = targetOf('wish'), m = P.get(myId); el.classList.toggle('near', !!(w && m && areaOf(m.x, m.y)?.id === (w.area || 'town') && Math.hypot(m.x - w.x, m.y - w.y) < 11.5));
  if (!el._put) popMoved();
}
setInterval(() => { if (RIFT?.on) riftHud(); }, 1000);
let NM_IMG = new Image();
const BUS_IMG = new Image(), NM_SPOT = { x: 50.6, y: 28.2 }; BUS_IMG.src = 'assets/bus99_ghost.webp?v=1'; NM_IMG.src = 'assets/nightmarket_stall.webp?v=3';
let autoPop = 0;   // 🪟 one pop-up per visit (paper, gift, update news, Christmas): returning players had 3 stacked on login
const popOnce = () => autoPop ? false : (autoPop = 1, true);
const xtraSeen = k => { try { return localStorage.getItem(k); } catch { return 1; } }, xtraMark = k => { try { localStorage.setItem(k, 1); } catch { } };
function xtraQueue() {   // show today's gift, then the paper, once each, when nothing else is on screen
  clearTimeout(xtraT); xtraT = setTimeout(() => {
    if (!me || obPopupBlocked() || hgIn() || areaOf(me.x, me.y)?.id === 'toxic') return xtraQueue();   // (☠️ not while zombies are around: it covered the screen)
    if (N3V && !N3V.got.includes(N3V.day)) return N3V.day > 0 || !nbActive() ? (popOnce() && openPanel({ kind: 'n3' })) : xtraQueue();   // day 1: after the starter path
    if (PAPER && !nbActive() && (PAPER.items.length || PAPER.rich.length) && !xtraSeen('paper_' + PAPER.d) && popOnce()) { xtraMark('paper_' + PAPER.d); return openPanel({ kind: 'paper' }); }
  }, 2500);
}
function n3Panel() {
  const v = N3V; if (!v) return '<h2>🌱 ของขวัญ 3 วันแรก</h2>';
  const cards = v.rw.map((r, i) => { const got = v.got.includes(i), now = i === v.day, past = i < v.day;
    return `<div class="n3c ${got ? 'got' : now ? 'now' : past ? 'miss' : 'lock'}"><b>วันที่ ${i + 1}</b><i>${got ? '✅' : now ? '🎁' : past ? '💨' : '🔒'}</i><span>💎${r.gems}<br>${money(r.money)}</span></div>`; }).join('');
  const todayGot = v.got.includes(v.day), nx = v.rw[v.day + 1];
  return `<h2>🌱 ของขวัญ 3 วันแรก</h2><div class="sub">เข้าเกม 3 วันติดกัน รับของขวัญทุกวัน วันที่ 3 ใหญ่ที่สุด!</div><div class="n3row">${cards}</div>
    ${todayGot ? `<div class="jobbox ok">✅ รับของวันนี้แล้ว${nx ? ` · <b>พรุ่งนี้กลับมารับ 💎${nx.gems} + ${money(nx.money)}</b>` : ' · ครบ 3 วันแล้ว เก่งมาก!'}</div>${newDay() ? B('เล่นต่อ', { fn: 'phClose' }, 'primary big') + (me.quick ? `<div class="sub">ตัวละครอยู่แค่ในเครื่องนี้ ตั้ง PIN ไว้จะได้ไม่หาย</div>${B('ไปตั้ง PIN', { fn: 'n3Pin' })}` : '') : ''}` : B(`🎁 รับของขวัญวันที่ ${v.day + 1}`, { t: 'n3' }, 'primary big')}`;
}
function nmPanel() {
  const v = NMV; if (!v) return '<h2>🏮 ตลาดนัดกลางคืน</h2>';
  if (!v.open) return `<h2>🏮 ตลาดนัดกลางคืน</h2><div class="sub">เปิดทุกวัน ${v.hrs || `${v.from}:00–${v.to}:00`} น. หน้าศาลาประชาคม · ตอนนี้ปิดอยู่ (รอบต่อไป ${v.from}:00)</div>`;
  const rows = v.items.map(x => { const it = G.items[x.id]; return itemRowRaw(it?.icon || '❔', `${esc(it?.name || x.id)} <small>เหลือ ${x.left}</small>`, `ราคา ${money(x.price)}`, B(x.left > 0 ? '🛒 ซื้อ' : 'หมด', { t: 'nm', op: 'buy', id: x.id }, 'good', !(x.left > 0))); }).join('');
  return `<h2>🏮 ตลาดนัดกลางคืน</h2><div class="sub">ถึง ${v.to}:00 น. · ของมีจำกัดทั้งเมือง ใครมาก่อนได้ก่อน · ต้องยืนอยู่หน้าศาลาประชาคม ${B('📍 นำทาง', { fn: 'guide', key: 'square' })}</div>
    <div class="list">${rows}</div><div class="secT">🎁 ถุงสุ่มลุ้นโชค</div><div class="sub">ลุ้นได้ไข่สัตว์เลี้ยง ชิ้นส่วนเพชร คริสตัล หรือของเล็กๆ · คืนนี้ซื้อได้อีก ${v.bagLeft} ถุง</div>${B(`🎁 เปิดถุงสุ่ม ${money(v.bag)}`, { t: 'nm', op: 'bag' }, 'primary', !v.bagLeft)}`;
}
function sponPanel() {
  const v = SPONV; if (!v) return '<h2>🪑 ป้ายชื่อบนม้านั่ง</h2>';
  const rows = v.list.map(s => itemRowRaw('🪑', s.n ? `ม้านั่งของ <b>${esc(s.n)}</b>` : 'ม้านั่งว่าง', s.n ? `ถึง ${new Date(s.until).toLocaleDateString('th-TH')}` : `จองได้ ${v.days} วัน`,
    s.n && s.i !== v.mine ? '' : B(s.i === v.mine ? `ต่ออายุ ${money(v.price)}` : `จอง ${money(v.price)}`, { t: 'spon', op: 'buy', i: s.i }, 'good', v.mine >= 0 && s.i !== v.mine))).join('');
  return `<h2>🪑 ชื่อคุณบนเมือง</h2><div class="sub">ม้านั่งในเมืองมีแค่ ${v.list.length} ตัว จองแล้วชื่อคุณจะลอยอยู่บนม้านั่งให้ทุกคนเห็น ${v.days} วัน · คนละ 1 ตัว</div><div class="list">${rows}</div>`;
}
Object.assign(FN, {
  openSpon() { send({ t: 'spon' }); openPanel({ kind: 'spon' }); },
  n3Pin() { openPanel({ kind: 'settings', stt: 'acc' }); },
  nbShowAll() { try { localStorage.setItem('lt_allapps', '1'); } catch {} refreshPanel(true); },
  shareProf() { shareCur = { k: 'profile' }; if (!window.__ref) send({ t: 'refcode' }); shareOpen(); }
});
$('#paperBtn')?.addEventListener('click', () => { FX.play('click'); send({ t: 'xtra' }); openPanel({ kind: 'paper' }); });
$('#busBtn')?.addEventListener('click', () => { FX.play('click'); const m = P.get(myId); if (!BUS?.on || !m) return; if (Math.hypot(m.x - BUS.x, m.y - BUS.y) < 4) send({ t: 'ghost' }); else { setGuide('bus99', false, true); toast('🚌 รีบไป! รถเมล์จะออกใน ' + Math.max(1, Math.ceil((BUS.until - Date.now() - clockOff) / 60000)) + ' นาที', '🚌'); } });
