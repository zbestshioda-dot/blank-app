'use strict';
// 🌱 first three days, morning paper, night market, named benches, bus 99 (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- 🌱 first three days · 📰 morning paper · 🏮 night market · 🪑 named benches · 🚌 bus 99 (server: n3View / paperView / nmOp / sponOp / ghost*)
let N3V = null, PAPER = null, NMV = null, SPONV = null, BUS = null, xtraT = 0;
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
  if (!v.open) return `<h2>🏮 ตลาดนัดกลางคืน</h2><div class="rwL"><i>🌙</i><b>ตลาดยังไม่เปิด</b><p>เปิดทุกวัน ${v.hrs || `${v.from}:00–${v.to}:00`} น. หน้าศาลาประชาคม</p></div>`;
  return `<h2>🏮 ตลาดนัดกลางคืน</h2>${rwFacts([['เปิดถึง', `${v.to}:00 น.`], ['ของมีจำกัดทั้งเมือง', 'มาก่อนได้ก่อน']])}
    <div class="rwG nm">${v.items.map(x => `<div class="rwC${x.left > 0 ? '' : ' out'}"><span>${itemIco(x.id, 84, 60)}</span><b>${esc(G.items[x.id]?.name || x.id)}</b><small>${x.left > 0 ? `เหลือ ${x.left}` : 'หมดแล้ว'}</small>${B(x.left > 0 ? money(x.price) : 'หมด', { t: 'nm', op: 'buy', id: x.id }, 'good', !(x.left > 0))}</div>`).join('')}</div>
    <div class="nmB"><i>🎁</i><p><b>ถุงสุ่มลุ้นโชค</b>ไข่สัตว์เลี้ยง ชิ้นส่วนเพชร คริสตัล หรือของเล็กๆ<small>คืนนี้ซื้อได้อีก ${v.bagLeft} ถุง</small></p>${B(`เปิดถุง ${money(v.bag)}`, { t: 'nm', op: 'bag' }, 'primary big', !v.bagLeft)}</div>${B('พาไปหน้าศาลาประชาคม', { fn: 'guide', key: 'square' }, 'rwQ')}`;
}
Object.assign(FN, {
  openSpon() { send({ t: 'spon' }); openPanel({ kind: 'spon' }); },
  n3Pin() { openPanel({ kind: 'settings', stt: 'acc' }); },
  nbShowAll() { try { localStorage.setItem('lt_allapps', '1'); } catch {} refreshPanel(true); },
  shareProf() { shareCur = { k: 'profile' }; if (!window.__ref) send({ t: 'refcode' }); shareOpen(); }
});
$('#paperBtn')?.addEventListener('click', () => { FX.play('click'); send({ t: 'xtra' }); openPanel({ kind: 'paper' }); });
$('#busBtn')?.addEventListener('click', () => { FX.play('click'); const m = P.get(myId); if (!BUS?.on || !m) return; if (Math.hypot(m.x - BUS.x, m.y - BUS.y) < 4) send({ t: 'ghost' }); else { setGuide('bus99', false, true); toast('🚌 รีบไป! รถเมล์จะออกใน ' + Math.max(1, Math.ceil((BUS.until - Date.now() - clockOff) / 60000)) + ' นาที', '🚌'); } });
