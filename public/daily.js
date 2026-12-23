'use strict';
// 🌱 first three days, morning paper, night market, named benches, bus 99 (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- 🌱 first three days · 📰 morning paper · 🏮 night market · 🪑 named benches · 🚌 bus 99 (server: n3View / paperView / nmOp / sponOp / ghost*)
let N3V = null, PAPER = null, NMV = null, SPONV = null, BUS = null, xtraT = 0;
let RIFT = null;
function riftHud() {
  let el = $('#riftHud');
  if (!RIFT || !RIFT.on) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'riftHud';
    el.style.cssText = 'position:fixed;top:max(64px,34vh);left:50%;transform:translateX(-50%);z-index:45;background:linear-gradient(135deg,#2e1065,#4c1d95);color:#fff;border:2px solid #f59e0b;border-radius:14px;padding:7px 12px;box-shadow:0 6px 20px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:4px;min-width:250px;max-width:92vw;font-size:12px';
    document.body.appendChild(el);
  }
  const pct = Math.max(0, Math.min(100, Math.round((RIFT.hp / Math.max(1, RIFT.maxHp)) * 100)));
  const sec = Math.max(0, Math.ceil((RIFT.endAt - (Date.now() + clockOff)) / 1000));
  const mm = Math.floor(sec / 60), ss = String(sec % 60).padStart(2, '0');
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>🌑 รอยแยก 03:17 · น้ำพุกลางเมือง</b><span>⏱️ ${mm}:${ss}</span></div>
    <div style="height:8px;background:rgba(255,255,255,.2);border-radius:99px;overflow:hidden"><div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#c084fc,#f59e0b)"></div></div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap"><small>HP ${RIFT.hp}/${RIFT.maxHp} · ผู้ร่วมช่วย ${RIFT.n || 0} คน</small><div style="display:flex;gap:5px"><button type="button" data-rf="go" style="background:#312e81;color:#fff;border:1px solid #818cf8;border-radius:8px;padding:3px 8px;font-size:11px;cursor:pointer">📍 ไปน้ำพุ</button><button type="button" data-rf="hit" style="background:#f59e0b;color:#1e1b4b;font-weight:700;border:0;border-radius:8px;padding:3px 10px;font-size:11px;cursor:pointer">✨ ส่งแสงปิดรอยแยก</button></div></div>`;
  el.querySelector('[data-rf="go"]').onclick = () => { FN.storyGuide({ at: 'wish' }); };
  el.querySelector('[data-rf="hit"]').onclick = () => { FX.play('chime'); send({ t: 'rift', op: 'hit' }); };
}
const BUS_IMG = new Image(), NM_IMG = new Image(), NM_SPOT = { x: 50.6, y: 28.2 }; BUS_IMG.src = 'assets/bus99_ghost.webp?v=1'; NM_IMG.src = 'assets/nightmarket_stall.webp?v=2';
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
    ${todayGot ? `<div class="jobbox ok">✅ รับของวันนี้แล้ว${nx ? ` · <b>พรุ่งนี้กลับมารับ 💎${nx.gems} + ${money(nx.money)}</b>` : ' · ครบ 3 วันแล้ว เก่งมาก!'}</div>` : B(`🎁 รับของขวัญวันที่ ${v.day + 1}`, { t: 'n3' }, 'primary big')}`;
}
function paperPanel() {
  const p = PAPER; if (!p) return '<h2>📰 ข่าวเมือง</h2><div class="sub">กำลังโหลด...</div>';
  const [y, mo, d] = p.d.split('-'), date = `${+d}/${+mo}/${+y + 543}`;
  const news = p.items.length ? p.items.slice().reverse().map(x => `<div class="npItem">${esc(x)}</div>`).join('') : '<div class="sub">เมื่อวานเมืองเงียบสงบ... วันนี้มาสร้างข่าวกันเถอะ!</div>';
  const rich = p.rich.length ? p.rich.map((r, i) => `${['🥇', '🥈', '🥉'][i]} <b>${esc(r[0])}</b> ${money(r[1])}`).join('<br>') : '-';
  return `<div class="npPaper"><div class="npHead"><b>หนังสือพิมพ์ Lifetown</b><small>ฉบับวันที่ ${date} · ราคา 0 LC</small></div>
    <div class="secT">🗞️ พาดหัวข่าวจากชาวเมือง</div>${(p.ads && p.ads.length) ? p.ads.slice().reverse().map(a => `<div class="npItem" style="${a.gold ? 'background:#fffbeb;border:1.5px solid #f59e0b;border-radius:8px;padding:6px 8px;margin-bottom:4px' : ''}">${a.gold ? '🌟 ' : '📌 '}<b>${esc(a.by)}:</b> ${esc(a.text)}</div>`).join('') : '<div class="sub">ยังไม่มีพาดหัวข่าวจากชาวเมืองวันนี้</div>'}<div class="grid2" style="margin:6px 0">${B('📝 ลงข่าว (2,000 LC)', { fn: 'postPaperAd', gold: 0 })}${B('🌟 พาดหัวกรอบทอง (💎20)', { fn: 'postPaperAd', gold: 1 }, 'primary')}</div>
    <div class="npCols"><div><div class="secT">💰 รวยที่สุดในเมือง</div><div class="npItem">${rich}</div></div>
    <div><div class="secT">🎂 วันเกิดวันนี้</div><div class="npItem">${p.bday.length ? p.bday.map(esc).join(', ') + '<br><small>ให้ของขวัญวันนี้ได้ความสนิท x2</small>' : 'ไม่มีใครเกิดวันนี้'}</div></div></div>
    <div class="secT">📣 โฆษณา</div><div class="npItem">🏮 ตลาดนัด หน้าศาลาประชาคม ทุกวัน 12:00–13:00 และ 21:00–22:00 · ของจำกัด!<br>🪑 อยากให้ชื่อคุณอยู่บนม้านั่งในเมือง? ${B('จองม้านั่ง', { fn: 'openSpon' })}</div>
    <div class="secT">📢 ข่าวเมื่อวาน</div>${news}</div>`;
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
  openStalls() { send({ t: 'stall', op: 'list' }); openPanel({ kind: 'stalls' }); },
  stallOpen(m, root) { send({ t: 'stall', op: 'open', sign: root.querySelector('#stSign')?.value || '' }); },
  stallAdd(m, root) { send({ t: 'stall', op: 'add', item: root.querySelector('#stItem')?.value, qty: +(root.querySelector('#stQty')?.value || 1), price: +(root.querySelector('#stPrice')?.value || 0) }); },
  nbShowAll() { try { localStorage.setItem('lt_allapps', '1'); } catch {} refreshPanel(true); },
  shareProf() { shareCur = { k: 'profile' }; if (!window.__ref) send({ t: 'refcode' }); shareOpen(); }
});
$('#paperBtn')?.addEventListener('click', () => { FX.play('click'); send({ t: 'xtra' }); openPanel({ kind: 'paper' }); });
$('#busBtn')?.addEventListener('click', () => { FX.play('click'); const m = P.get(myId); if (!BUS?.on || !m) return; if (Math.hypot(m.x - BUS.x, m.y - BUS.y) < 4) send({ t: 'ghost' }); else { setGuide('bus99', false, true); toast('🚌 รีบไป! รถเมล์จะออกใน ' + Math.max(1, Math.ceil((BUS.until - Date.now() - clockOff) / 60000)) + ' นาที', '🚌'); } });
// 🎫 the 12 passengers of bus 99 (the night it fell off the bridge, 30 years ago): each ride you meet one you haven't met and keep their ticket
const PAX99 = [
  { n: 'ลุงสมหมาย', i: '👨', who: 'คนนั่งข้างคนขับ', l: ['ชายวัยกลางคนนั่งเบาะหน้าสุด ข้างที่นั่งคนขับที่ว่างอยู่', '"คืนนั้นผมชวนตาเฉยคุยทั้งทาง กลัวแกหลับ... แต่สุดท้ายผมหลับเอง"', '"ฝากบอกตาเฉยด้วยนะ ว่าผมไม่เคยโกรธแกเลย"'] },
  { n: 'ยายจำปี', i: '👵', who: 'คนให้ผ้ายันต์', l: ['หญิงชราแถวหน้ายิ้มให้คุณ มือถือผ้ายันต์ผืนเก่า', '"ยายทำผ้ายันต์ไว้ 13 ผืน แจกได้แค่ 12"', '"ผืนสุดท้ายเก็บไว้ให้หนู... ยายรู้ว่าหนูจะกลับมา"'] },
  { n: 'น้องแก้ว', i: '👧', who: 'น้องสาวของป้านวล', l: ['เด็กหญิงตัวเล็กกอดตุ๊กตากระต่ายหูขาด', '"พี่นวลบอกว่าจะเย็บหูให้ แต่หนูขึ้นรถก่อน"', '"ถ้าเจอพี่นวล บอกด้วยนะว่าหนูไม่ได้งอนแล้ว"'] },
  { n: 'พ่อเฒ่าดำรง', i: '🎣', who: 'พ่อของพี่ดำ', l: ['ชายแก่ผิวคล้ำ กลิ่นทะเลสาบติดตัว', '"ลูกชายข้ายังตกปลาที่ท่าน้ำอยู่ใช่ไหม"', '"บอกมันว่าป้ายที่มันเกี่ยวขึ้นมา... ข้าโยนลงไปเองแหละ ให้มันได้เจอ"'] },
  { n: 'ช่างวิชัย', i: '🕰️', who: 'ช่างซ่อมนาฬิกา', l: ['ชายใส่แว่นหนา ก้มมองนาฬิกาพกที่หยุดเดิน', '"03:17 นาฬิกาทุกเรือนในเมืองหยุดพร้อมกันตอนนั้น"', '"ถ้ามีคนสร้างหอนาฬิกาใหม่ ช่วยตั้งให้มันเดินต่อด้วยนะ"'] },
  { n: 'พลทหารเอก', i: '🪖', who: 'ทหารเกณฑ์ปลดประจำการ', l: ['ชายหนุ่มทรงผมเกรียน ใบปลดทหารอยู่ในกระเป๋าเสื้อ', '"วันนั้นผมปลดพอดี กำลังจะกลับไปหาแม่"', '"สองปีที่ไม่ได้กินแกงของแม่... คิดถึงชะมัด"'] },
  { n: 'ป้าบุญมี', i: '🎟️', who: 'แม่ค้าลอตเตอรี่', l: ['หญิงวัยกลางคนถือแผงลอตเตอรี่ที่เปียกน้ำ', '"งวดนั้นป้าเก็บใบนึงไว้เอง เลข 0317"', '"ออกรางวัลที่หนึ่งด้วยนะ... ตลกดีเนอะ"'] },
  { n: 'หมอนก', i: '🩺', who: 'นักศึกษาแพทย์ฝึกหัด', l: ['หญิงสาวสวมเสื้อกาวน์ทับชุดนักศึกษา', '"ฉันกำลังจะไปเข้าเวรที่โรงพยาบาลเป็นวันแรก"', '"ฝากบอกหมอที่โรงพยาบาลด้วยนะ ว่าช่วยดูแลคนไข้แทนฉันที"'] },
  { n: 'ครูมานพ', i: '🎶', who: 'ครูระนาด', l: ['ชายผมขาวเคาะนิ้วบนเบาะเป็นจังหวะเพลง', '"ได้ยินเสียงระนาดในเมืองไหม? นั่นเพลงที่ครูแต่งไม่จบ"', '"ใครเล่นต่อให้จบได้ ครูจะได้ลงจากรถเสียที"'] },
  { n: 'พระมหาเอก', i: '🙏', who: 'พระหนุ่มจากวัดในเมือง', l: ['พระหนุ่มนั่งนิ่ง สงบกว่าใครบนรถ', '"อาตมาไม่ได้ค้างคาอะไร"', '"แต่ยังอยู่เป็นเพื่อนคนอื่นบนรถจนกว่าทุกคนจะพร้อมไป ขอบใจที่ทำบุญมาให้นะโยม"'] },
  { n: 'พี่ฝน', i: '🎒', who: 'นักเรียน ม.6', l: ['เด็กสาวชุดนักเรียนกำดินสอ 2B ไว้แน่น', '"พรุ่งนี้สอบเข้ามหาลัย หนูอ่านหนังสือมาทั้งปี"', '"ถ้ามีใครในเมืองได้เรียนมหาลัย ช่วยเรียนให้จบแทนหนูด้วยนะ"'] },
  { n: 'คนแปลกหน้าท้ายรถ', i: '🕶️', who: '???', st: 'ยืนท้ายรถ', l: ['ชายใส่แว่นดำยืนเกาะราวท้ายรถ ไม่มีเบาะของตัวเอง ข้างเบาะที่ 13 ที่ว่างอยู่', '"เธอนั่งเบาะนั้นมาหลายรอบแล้วนะ รู้ตัวไหม"', '"ทุกรอบเธอเลือกต่างกัน... แต่ทุกรอบเธอยังดันเด็กคนนั้นขึ้นไปเสมอ"', '"สักวันจะมีคนขับคนต่อไป... ไม่ใช่ฉันหรอก"'] },
];
const PAX_V = 1, paxFace = (i, px) => `<i class="dlgPic" style="display:block;width:${px}px;height:${px}px;border-radius:10px;background:url(assets/pax99.webp?v=${PAX_V}) -${i * px}px 0/${12 * px}px ${px}px"></i>`;   // tools/split_pax99.py
function busRide(m) {
  if (m.mine) BUS = { ...(BUS || {}), mine: m.mine };
  const P = PAX99[m.seat] || PAX99[1], n = (m.mine || []).length;
  FX.play('creak'); msShow({ title: '🚌 รถเมล์สาย 99', side: 1, bus99: 1, lines: [{ x: 'ประตูรถเปิดเอง... ไม่มีคนขับ ในรถเย็นเฉียบ นาฬิกาบนรถหยุดอยู่ที่ 03:17' },
    { x: m.isNew ? `ผู้โดยสาร${P.st || `เบาะที่ ${m.seat + 1}`} หันมามองคุณ... ${P.i} <b>${P.n}</b>` : `${P.i} ${P.n} พยักหน้าให้คุณเหมือนคนรู้จักกันมานาน` },
    ...(m.isNew ? P.l : [P.l[P.l.length - 1]]).map((x, k) => x.startsWith('"') ? { s: 'pax', nm: P.n, pf: paxFace(m.seat, 72), x } : { x }),
    { x: 'พริบตาเดียว คุณยืนอยู่ที่ป้ายคนเดียว รถเมล์หายไปแล้ว' },
    { x: (m.isNew ? `🎫 ได้ตั๋วของ${P.n} (${n}/12) · ` : '') + `🎁 💎${m.gems} + 🧧 ผ้ายันต์นำโชค` + (m.full ? `<br>🎉 ครบ 12 ใบ! ได้อีก 💎${m.full} + ฉายา "ผู้โดยสารคนที่ 13" + 👮 ชุดคนขับรถเมล์สาย 99 (ใส่ให้แล้ว)` : '') }] });
}
// 👻 inside bus 99: a dark pixel bus interior behind the story text (flickering light, see-through passengers, the stopped clock)
// Route 99 secrets. Nothing here changes the server's recovery clock.
console.info('[ต้นกล้า]: เฮ้ย! แอบเปิดดูหลังบ้านเมืองนี้เหรอ? อย่าไปลบไฟล์ year_1996.dat ล่ะ');
let townTitle99 = null;
function tab99() {
  if (document.hidden && townTitle99 === null) {
    townTitle99 = document.title;
    document.title = Math.random() < .5 ? 'สาย 99 ใกล้ถึงแล้ว...' : 'เบาะ 13 ยังว่างนะ';
  } else if (!document.hidden && townTitle99 !== null) {
    document.title = townTitle99;
    townTitle99 = null;
  }
}
document.addEventListener('visibilitychange', tab99);
addEventListener('pageshow', tab99);

function sky317(now) {
  // Bangkok is UTC+7 all year. Use the synced wall clock, never the town phase.
  const ms = (now + 7 * 3600000) % 86400000 - 197 * 60000;
  return Math.max(0, Math.min(1, ms / 2500, (60000 - ms) / 2500));
}
function tint317(strength) {
  const wash = ctx.createLinearGradient(0, 0, 0, VH);
  wash.addColorStop(0, 'rgba(83,48,110,.64)');
  wash.addColorStop(1, 'rgba(61,33,84,.22)');
  ctx.save(); ctx.globalAlpha = strength; ctx.fillStyle = wash;
  ctx.fillRect(0, 0, VW, VH); ctx.restore();
}

const wakeLine99 = 'ตื่นได้แล้ว ยังไม่ถึงป้าย';
let dream99 = null;
function endDream99() {
  const d = dream99;
  if (!d) return;
  dream99 = null;
  clearTimeout(d.timer);
  if (d.ov) { d.ov.dataset.ch = ''; d.ov.remove(); }
  if (d.audio) d.audio.pause();
  if (d.utterance && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
}
function voice99(d) {
  if (!FX.opts.voice || !FX.opts.sfx || !FX.opts.vol) return;
  const speak = () => {
    if (dream99 !== d || !FX.opts.voice || !FX.opts.sfx || !window.SpeechSynthesisUtterance || !window.speechSynthesis || speechSynthesis.speaking || speechSynthesis.pending) return;
    const u = new SpeechSynthesisUtterance(wakeLine99);
    u.lang = 'th-TH'; u.rate = 1.16; u.pitch = .88; u.volume = FX.opts.vol;
    d.utterance = u; u.onend = u.onerror = () => { d.utterance = null; };
    speechSynthesis.speak(u);
  };
  if (!d.audio || d.audio.readyState < 2) return speak();
  d.audio.volume = FX.opts.vol; d.audio.playbackRate = 1.15;
  d.audio.play().catch(speak);
}
function queueDream99(down) {
  endDream99();
  if (!down || !['veg', 'hosp'].includes(down.kind) || !Number.isFinite(down.until) || Math.random() >= .1) return;
  const d = dream99 = {};
  if (TTS_ON && FX.opts.voice && FX.opts.sfx) {
    d.audio = new Audio('api/tts?g=f&t=' + encodeURIComponent(wakeLine99));
    d.audio.preload = 'auto';
  }
  d.timer = setTimeout(() => {
    const player = P.get(myId);
    if (!player || me?.down?.t !== down.t || !me?.down || document.hidden || down.until <= Date.now() + clockOff) return endDream99();
    const ov = d.ov = document.createElement('div');
    ov.id = 'dream99'; ov.dataset.ch = '99';
    ov.innerHTML = '<b>สาย 99</b><canvas width="320" height="320"></canvas><strong></strong>';
    ov.lastChild.textContent = wakeLine99;
    document.body.appendChild(ov);
    d.timer = setTimeout(endDream99, 2000);
    const g = ov.querySelector('canvas').getContext('2d');
    bus99Bg(ov);
    if (CH_ATLAS?.h) {
      // The foreground seat is aligned with the sleeper, even on wide screens.
      g.fillStyle = '#101e27'; g.fillRect(47, 119, 218, 170);
      g.fillStyle = '#28444a'; g.fillRect(53, 124, 206, 122);
      g.fillStyle = '#172c35'; g.fillRect(56, 139, 200, 102);
      g.fillStyle = '#305259'; g.fillRect(45, 245, 222, 19);
      g.fillStyle = '#efce87'; g.font = 'bold 16px monospace'; g.fillText('13', 226, 156);
      g.translate(160, 278); g.rotate(-.12);
      drawCharTo(g, { ...player, pose: 'bed', face: 'sleepy', faceT: Infinity }, 0, 0, 275 / CH_REF, 'front', 0, false, true);
    }
    voice99(d);
  }, Math.max(0, down.until - Date.now() - clockOff - 2000));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && dream99?.ov) endDream99(); });


// A private reaction only for participants standing beside Ton Kla.
function outfitMatch99(a, b) {
  if (a.id === b.id || b.npc || b.id <= 0 || b.veh || b.ps || b.fl) return false;
  if (a.of !== b.of || a.au !== b.au || a.bl !== b.bl || a.um !== b.um || a.dye !== b.dye) return false;
  // A full outfit covers the base shirt and pants.
  if (a.of && OUTFIT_SHEET[G.outfitDefs?.[a.of]?.base || a.of]) return true;
  return ['shirt','pants'].every(k => (a.lk?.[k] ?? DEFAULT_LOOK[k]) === (b.lk?.[k] ?? DEFAULT_LOOK[k]));
}
let twinNear99 = false, twinNext99 = 0;
function twins99() {
  const s = P.get(myId);
  if (!s || s.veh || s.ps || s.fl || s.pose || !me) { twinNear99 = false; return; }
  let ton;
  for (const o of P.values()) if (o.fid === 'tonkla') { ton = o; break; }
  const near = p => Math.hypot(p.x - ton.x, p.y - ton.y) <= 3 && inMyDim(p);
  if (!ton || !near(s)) { twinNear99 = false; return; }
  for (const o of P.values()) {
    if (!outfitMatch99(s, o) || !near(o) || Math.hypot(s.x - o.x, s.y - o.y) > 3) continue;
    if (!twinNear99 && performance.now() >= twinNext99) {
      ton.bubble = 'เฮ้ย! บั๊กเหรอ?'; ton.bt = performance.now() + 4000;
      toast('ต้นกล้า: เฮ้ย! บั๊กเหรอ? เมืองนี้เริ่มก๊อปปี้คนแล้วเหรอเนี่ย!', '😲', true, true);
      twinNext99 = performance.now() + 60000;
    }
    twinNear99 = true;
    return;
  }
  twinNear99 = false;
}

function bus99Bg(ov) {
  let c = ov.querySelector('.ms99'); if (!c) { c = document.createElement('canvas'); c.className = 'ms99'; ov.prepend(c); }
  const W = 120, H = Math.round(W * innerHeight / innerWidth); c.width = W; c.height = H; const g = c.getContext('2d'), vx = W / 2, vy = H * .36;
  const seats = []; for (let r = 0; r < 5; r++) for (const sd of [-1, 1]) seats.push({ r, sd, ghost: Math.random() < .55, ph: Math.random() * 7 });
  const drops = Array.from({ length: 40 }, () => [Math.random() * W, Math.random() * H, 2 + Math.random() * 3]);
  let dark = 0, next = performance.now() + 3000;
  const loop = t => {
    if (ov.classList.contains('hidden') || ov.dataset.ch !== '99') return;
    if (t > next) { dark = t + 120 + Math.random() * 200; next = t + 3500 + Math.random() * 5000; if (Math.random() < .5) FX.play('creak'); }
    const flick = t < dark ? 0 : Math.random() < .06 ? .3 : .75 + Math.sin(t / 90) * .05, bump = Math.sin(t / 260) * .6 * (Math.sin(t / 1700) > .7);
    g.setTransform(1, 0, 0, 1, 0, Math.round(bump)); g.fillStyle = '#050a0c'; g.fillRect(0, -2, W, H + 4);
    for (const sd of [-1, 1]) {   // windows: night, rain, streetlights going by
      const x0 = sd < 0 ? 0 : W * .72, w = W * .28; g.fillStyle = '#0b1630'; g.fillRect(x0, H * .12, w, H * .3);
      const lx = ((t / 9) % (H * 1.4)) - H * .2; g.fillStyle = `rgba(255,210,120,${.18 * flick + .05})`; g.fillRect(x0, H * .12 + (lx % (H * .3)), w, 3);
      g.fillStyle = 'rgba(150,180,220,.35)'; for (const d of drops) if (d[0] >= x0 && d[0] < x0 + w) g.fillRect(d[0], H * .12 + d[1] % (H * .3), 1, d[2]);
    }
    for (const d of drops) d[1] += 1.8;
    g.fillStyle = `rgba(120,255,200,${.05 + .12 * flick})`; g.beginPath(); g.moveTo(vx - 6, vy); g.lineTo(vx + 6, vy); g.lineTo(W * .75, H); g.lineTo(W * .25, H); g.fill();   // the aisle under the tube light
    g.fillStyle = `rgba(200,255,230,${flick})`; g.fillRect(vx - 14, H * .2, 28, 2);   // ceiling tube
    for (const S of seats.slice().sort((a, b) => b.r - a.r)) {   // seats in rows toward the back, far ones first
      const k = 1 - S.r * .17, x = vx + S.sd * (10 + 34 * k), y = vy + 6 + H * .52 * k, sw = 22 * k, sh = 16 * k;
      g.fillStyle = `rgb(${20 + 30 * flick},${40 + 40 * flick},${45 + 35 * flick})`; g.fillRect(x - sw / 2, y - sh, sw, sh);
      if (S.ghost) {
        const a = (.25 + .2 * Math.sin(t / 700 + S.ph)) * (t < dark ? 1.8 : 1); g.fillStyle = `rgba(190,230,255,${a})`;
        g.beginPath(); g.arc(x, y - sh - 5 * k, 4.5 * k, 0, 7); g.fill(); g.fillRect(x - 6 * k, y - sh - 1 * k, 12 * k, 6 * k);
        if (Math.sin(t / 1300 + S.ph * 3) > .93) { g.fillStyle = `rgba(255,60,60,${a * 2})`; g.fillRect(x - 2 * k, y - sh - 6 * k, 1, 1); g.fillRect(x + 1.5 * k, y - sh - 6 * k, 1, 1); }   // it turns to look at you
      }
    }
    g.fillStyle = '#000'; g.fillRect(vx - 13, H * .24, 26, 10); g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillStyle = (t / 600 | 0) % 2 ? '#ff3b3b' : '#6a0d0d'; g.fillText('03:17', vx, H * .24 + 8);   // the bus clock, stopped
    const v = g.createRadialGradient(vx, H * .45, H * .15, vx, H * .45, H * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = v; g.fillRect(0, -2, W, H + 4);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function bus99Panel() {
  const mine = BUS?.mine || [], rows = PAX99.map((P, i) => mine.includes(i)
    ? itemRowRaw(paxFace(i, 56), `${P.st || `เบาะ ${i + 1}`} · ${esc(P.n)} <small>${esc(P.who)}</small>`, P.l.map(x => esc(x)).join('<br>'), '')
    : itemRowRaw('❔', `${PAX99[i].st || `เบาะ ${i + 1}`} · ???`, 'ยังไม่เคยเจอ', '')).join('');
  return `<h2>🎫 ตั๋วรถเมล์สาย 99 (${mine.length}/12)</h2><div class="sub">ทุกคืน (20:00–23:00) รถสาย 99 จะจอดหน้าวัด 10 นาที · ขึ้นได้สัปดาห์ละ 1 ครั้ง · ขึ้นรถแล้วได้เจอผู้โดยสาร 1 คนที่ยังไม่เคยเจอ · ครบ 12 ใบได้ 💎100 + ฉายา "ผู้โดยสารคนที่ 13" + ชุดคนขับรถเมล์สาย 99</div><div class="list">${rows}</div>`;
}
// 🏮 the market stall and 🚌 the ghost bus stand in the world (sorted by depth with people)
function xtraEnts(ents, vis) {
  if (NMV?.open && NM_IMG.complete && NM_IMG.naturalWidth && vis(NM_SPOT.x, NM_SPOT.y, 5)) ents.push([NM_SPOT.y, 41, { draw: (X, Y) => { const w = TS * 3.6, h = w * NM_IMG.naturalHeight / NM_IMG.naturalWidth; ctx.drawImage(NM_IMG, NM_SPOT.x * TS + X - w / 2, NM_SPOT.y * TS + Y - h, w, h); } }]);
  if (BUS?.on && Date.now() + clockOff < BUS.until && BUS_IMG.complete && BUS_IMG.naturalWidth && vis(BUS.x, BUS.y, 5)) ents.push([BUS.y, 41, { draw: (X, Y, t) => { const w = TS * 3.4, h = w * BUS_IMG.naturalHeight / BUS_IMG.naturalWidth;
    ctx.save(); ctx.globalAlpha = .75 + Math.sin(t / 400) * .2; ctx.drawImage(BUS_IMG, BUS.x * TS + X - w / 2, BUS.y * TS + Y - h + Math.sin(t / 700) * TS * .05, w, h); ctx.restore(); } }]);
}
// world overlays in town: names over sponsored benches, and the ghost bus while it waits (drawn shape only if its picture failed to load)
function townXtraDraw(X, Y, t) {
  if (SPONV) for (const s of SPONV.list) if (s.n) { const x = s.x * TS + X, y = (s.y - 1.55) * TS + Y; if (x < -80 || x > VW + 80 || y < -40 || y > VH + 40) continue;
    ctx.save(); ctx.font = `bold ${Math.round(TS * .32)}px sans-serif`; ctx.textAlign = 'center'; const w = ctx.measureText('🪑 ' + s.n).width + 10;
    ctx.fillStyle = 'rgba(60,40,20,.8)'; ctx.fillRect(x - w / 2, y - TS * .3, w, TS * .42); ctx.fillStyle = '#ffe9a8'; ctx.fillText('🪑 ' + s.n, x, y); ctx.restore(); }
  if (BUS?.on && Date.now() + clockOff < BUS.until && !(BUS_IMG.complete && BUS_IMG.naturalWidth)) { const x = BUS.x * TS + X, y = BUS.y * TS + Y, w = TS * 5.5, h = TS * 2.4; if (x < -w || x > VW + w || y < -h * 2 || y > VH + h) return;
    ctx.save(); ctx.globalAlpha = .55 + Math.sin(t / 300) * .2; ctx.fillStyle = '#7fd4c8'; ctx.shadowColor = '#9ff'; ctx.shadowBlur = 24;
    ctx.fillRect(x - w / 2, y - h, w, h * .85); ctx.shadowBlur = 0; ctx.fillStyle = '#163a3a';
    for (let i = 0; i < 5; i++) ctx.fillRect(x - w / 2 + TS * .3 + i * TS * 1.02, y - h + TS * .3, TS * .75, TS * .7);
    ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(TS * .6)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('99', x + w / 2 - TS * .6, y - h + TS * .9);
    ctx.fillStyle = '#163a3a'; ctx.beginPath(); ctx.arc(x - w / 3, y - h * .12, TS * .35, 0, 7); ctx.arc(x + w / 3, y - h * .12, TS * .35, 0, 7); ctx.fill(); ctx.restore(); }
}
function staffFolkChoices(n, fd) {   // 💞 story / request / gift buttons for a staff member you can befriend
  const o = { id: n.id, fid: fd.id, name: n.name, face: NPC_FACE[n.id] }, rq = fd.req, have = rq ? (me.inv?.[rq.item] || 0) : 0;
  const req = rq && !rq.done ? [{ label: have >= rq.n ? `📦 ส่ง ${G.items[rq.item]?.icon || ''} x${rq.n} (${money(rq.pay)})` : `📋 ขอ ${G.items[rq.item]?.icon || ''}${G.items[rq.item]?.name || ''} ${have}/${rq.n}`, cls: have >= rq.n ? 'good' : '', hot: have >= rq.n, ready: have >= rq.n, fn: () => { if (have >= rq.n) { send({ t: 'folkdo', fid: fd.id }); dialogClose(); } else toast(`หา${G.items[rq.item]?.name || ''}ได้ที่${whereGet(rq.item)}`, '📋', false); } }] : [];
  const gift = { label: fd.gave ? '🎁 ให้ของแล้ววันนี้' : `🎁 ให้ของขวัญ · ${FOLK_LVN[fd.lv]}`, cls: fd.gave ? '' : 'good', fn: () => { dialogClose(); if (!fd.gave) openPanel({ kind: 'folkgift', npc: n.id, fid: fd.id }); } };
  return [...storyChoices(o), ...req, gift, ...loveChoices(o, fd)];
}
const staffFolk = n => { const b = s => String(s || '').replace(/\s*\(.*$/, '').trim(), k = b(n.name); return FOLKS?.find(f => f.desk && f.name === n.name) || FOLKS?.find(f => f.desk && b(f.name) === k) || null; };
// tapping a townsperson NPC: a short chat (with their portrait), the profile one tap away
const FOLK_TALK = {
  folk_m1: [['เพิ่งเลิกงานมาครับ วันนี้ส่งเอกสารไปสิบรอบ', 'ขาลากเลย ฮ่าๆ'], ['ถ้าอยากทำงานบริษัท มีแล็ปท็อปเครื่องเดียวก็สมัครได้เลยครับ', 'ไปหาคุณนภาฝ่ายบุคคล ...อย่าไปตอนเธองอนก็พอ'], ['กาแฟวันนี้แก้วที่ห้าแล้ว', 'แปลกนะ แก้วสุดท้ายรสชาติเหมือนนมอุ่นทุกที', 'สงสัยลิ้นพี่เพี้ยน'], ['ความฝันของพี่คือได้นอนกลางวันวันธรรมดา', 'แค่วันเดียวก็พอ', 'ไม่ต้องเที่ยว ไม่ต้องรวย ขอแค่หลับยาวๆ 😴']],
  folk_f1: [['กำลังจะไปธนาคารค่ะ', 'ได้ยินว่าการ์ดบริษัทตัวหนึ่งขึ้นแรงมาก', '...แต่เมย์จะเอาเงินไปซื้อตุ๊กตากระต่ายแทน 🐰'], ['น้องมุกที่ร้านแฟชั่นให้คะแนนชุดเมย์ 9 เต็ม 10!', 'คะแนนที่หายไปคือ... \'รองเท้าไม่เข้ากับอารมณ์\'', 'อารมณ์มีรองเท้าด้วยเหรอคะ'], ['เมย์สะสมตุ๊กตามายี่สิบสามตัวแล้ว', 'ตั้งชื่อครบทุกตัว', 'ตัวที่ยี่สิบสี่... เมย์จะตั้งชื่อตามคนที่ให้มานะ 👀'], ['ชาไทยหวานน้อยไม่มีอยู่จริงค่ะ', 'สั่งหวานน้อยทีไรก็หวานปกติ', 'ซึ่งเมย์ชอบ เลยไม่เคยบ่น']],
  folk_f2: [['ป้าตื่นตีห้าทุกวัน ร้อยมาลัยไปถวายพระ', 'ทำบุญแล้วใจมันฟูนะหลาน'], ['หลวงพ่อเย็นบอกป้าว่า \'เย็นไว้โยม\'', 'ป้าก็เย็นมาตลอด', 'ยกเว้นตอนแม่ค้าแย่งที่ขายดอกไม้ อันนั้นร้อนนิดนึง'], ['เดี๋ยวนี้เมืองเราคนเยอะขึ้นเยอะเลย', 'ป้าดีใจจริงๆ มาลัยขายดีด้วย ฮิๆ'], ['ขนมไทยของโปรดป้าคือขนมชั้น', 'กินทีละชั้น ช้าๆ', 'ชีวิตก็เหมือนกัน ไม่ต้องรีบลูก']],
  folk_m2: [['วันนี้แดดแรงจัง', 'เลยใส่หมวกออกมา... แต่ยังดำเท่าเดิม'], ['ไปตกปลาริมหาดมา ได้ปลาทูสองตัว', 'อันที่จริงตัวเท่าแขน', '...โอเค เท่านิ้ว อย่าบอกน้าเล็กนะ'], ['พี่ซ่อมรถเสร็จก็ไปตกปลาต่อ', 'เครื่องยนต์กับเบ็ดตกปลาเหมือนกันนะ', 'ต้องใจเย็น ฟังเสียง แล้วรอจังหวะ'], ['แข่งตกปลาสองทุ่มคืนนี้พี่ต้องได้ที่หนึ่ง!', 'พลาดมาสามคืนแล้ว', 'คืนนี้พี่มีเหยื่อลับ... ใส้กรอกจากร้านสะดวกซื้อ']],
  folk_m3: [['กำลังเก็บเงินซื้อบ้านในหมู่บ้านจัดสรรครับ', 'อีกนิดเดียว!', '...ถ้าไม่เติมเกมอีกนะ'], ['ผมได้แรงค์สูงสุดในเกมเซ็นเตอร์แล้ว', 'แต่ตกวิชาภาษาอังกฤษ', 'ผอ.ประเสริฐบอกว่าลำดับความสำคัญผมกลับหัว'], ['ผมหลับในคาบตอนบ่าย', 'ตื่นมามีการบ้านเขียนอยู่ข้างแก้ม', 'ใครทำ!? ...จริงๆ ผมรู้ ผอ. นั่นแหละ'], ['ป๊อปคอร์นกับน้ำอัดลม', 'อาหารหลักห้าหมู่ของเกมเมอร์ครับ 🎮']],
  mprang_happy: [['หนูได้แลกสติกเกอร์กับพี่ข้างบ้านด้วย', 'ได้รูปปลาโลมาวิบวับ! เขินจัง'], ['ลุงโป่งให้ลูกโป่งสีชมพูหนูทุกเย็น', 'หนูตั้งชื่อว่า \'ปุ้ง\' ทุกลูกเลย', 'ปุ้งหนึ่ง ปุ้งสอง... ตอนนี้ถึงปุ้งเจ็ดสิบแล้วค่ะ 🎈'], ['รู้ไหมคะ ที่ทะเลมีคนตกโลมาได้ด้วย!', 'หนูจะไปช่วยน้าเล็กตกบ้าง', 'แต่หนูจะปล่อยคืนนะ ให้มันกลับบ้านหาแม่'], ['หนูไปร้านพี่มะลิทุกวัน', 'ลูบแมวได้ห้านาที ลูบหมาร้านพี่ภูผาได้ห้านาที', 'ยุติธรรมค่ะ หนูไม่อยากให้ใครน้อยใจ']],
  folk_f3: [['ป้าปลูกผักหน้าบ้านมาสิบปีแล้ว', 'เพื่อนบ้านน่ารักทุกคน ...ยกเว้นนกที่มาจิกพริกป้า'], ['ปลูกผักในลานบ้านสนุกนะ', 'ลองดูสิ รดน้ำทุกวัน แล้วมันจะตอบแทนเราเอง 🌶️'], ['ทุเรียนของโปรดป้าเลย', 'กลิ่นแรงก็ช่างมัน', 'ตาเฉยข้างบ้านบ่น แต่ก็มาขอชิมทุกที ฮ่าๆ'], ['ลูกหลานป้าอยู่ในเมืองหมด', 'มาเยี่ยมปีละสองสามที', 'ป้าเลยรักคนในหมู่บ้านเหมือนลูกหลานไปแล้ว']],
  folk_m4: [['สมัยตาหนุ่มๆ ที่นี่ยังเป็นทุ่งนาอยู่เลย', 'เดี๋ยวนี้มีร้านสะดวกซื้อแล้ว สะดวกจริงๆ'], ['ตาชื่อเฉย เพราะตอนเกิดตาไม่ร้องเลย', 'หมอตีก้นสามที ตาก็เฉย', 'นิสัยติดตัวมาจนทุกวันนี้... ฮ่าๆ'], ['ทุกบ่ายตาไปนั่งหน้าร้านยายบุญ', 'เล่าเรื่องเดิมทุกวัน', 'ยายบุญก็ฟังทุกวัน... นั่นแหละที่ตาชอบเขา'], ['ออกมาเดินเล่นทุกเย็น', 'หมอแพรบอกว่าดีต่อหัวใจ', 'หัวใจตาแข็งแรงดี... แค่เต้นแรงตอนเห็นขนมครก']],
  folk_m5: [['เพิ่งเลิกเรียนครับ', 'การบ้านเยอะมากเลย 😩'], ['โตขึ้นผมอยากเป็นตำรวจ', 'ตอนนี้ฝึกวิ่งไล่หมาอยู่ทุกเย็น', 'ผู้กองเอกบอกว่าตำรวจต้องกินไอติมเก่งด้วย ผมพร้อมมาก!'], ['ยายบุญแถมลูกอมผมทุกวัน', 'แม่บอกว่าฟันผุแล้ว', 'แต่ยายแถมให้แม่ด้วย แม่เลยไม่บ่นแล้ว 🍬'], ['ผมชนะพี่ต้นกล้าในเกมตาหนึ่งด้วย!', 'เขาบอกว่าแกล้งให้ชนะ', 'แต่หน้าเขาไม่ได้แกล้งนะครับ ฮ่าๆ']],
};
// how each townsperson greets you, warmer as your friendship grows ({n} = your name)
const FOLK_HI = {
  folk_m1: ['หาว... สวัสดีครับ ขอโทษ กาแฟยังไม่เข้าเส้น', 'อ้าว คุณ{n}! ว่าไงครับ', '{n}! มาพอดี ช่วยพี่ตื่นหน่อย ☕', '{n}~ ถ้าไม่มีนาย พี่คงหลับคาโต๊ะไปแล้ว', '{n}! น้องรักของพี่โจ้ วันนี้พี่เลี้ยงกาแฟ!'],
  folk_f1: ['สวัสดีค่ะ~ ✨', 'อ้าว คุณ{n} วันนี้แต่งตัวน่ารักนะคะ', '{n}! มาพอดี เมย์มีเรื่องเล่า!', '{n}~ เมย์เก็บขนมไว้ให้ครึ่งนึงด้วย 🍡', '{n}! เพื่อนรักของเมย์! กอดทีนึง~'],
  folk_f2: ['สวัสดีจ้ะหลาน 🌸', 'อ้าว หนู{n} ทำบุญมาหรือยังลูก', '{n} มาแล้ว! ป้าเพิ่งนึกถึงอยู่เลย', '{n}~ ป้าเก็บมาลัยสวยๆ ไว้ให้นะ', '{n} ลูกรักของป้า! มานี่ ป้าอวยพรให้'],
  folk_m2: ['เออ หวัดดี', 'อ้าว {n} ไปตกปลามายัง', '{n}! เมื่อวานพี่ได้ปลาตัวเท่าแขนนะ!', '{n}~ วันนี้ไปตกปลาด้วยกันไหม พี่สอนให้', '{n} เพื่อนตายของพี่ดำ! ปลาตัวใหญ่สุดยกให้เลย'],
  folk_m3: ['เอ่อ... หวัดดีครับ (ตายังจ้องจอ)', 'อ้าว {n} เล่นเกมไหม', '{n}! มาๆ ตาเดียว ตาเดียวจริงๆ 🎮', '{n} คู่หูในทีมของผม! พร้อมลุย?', '{n}! ตอนนี้ผมยอมแพ้เกมให้นายได้เลย... เกือบ'],
  mprang_happy: ['สวัสดีค่ะ! หนูชื่อมะปราง', 'พี่{n}! สวัสดีค่ะ~', 'พี่{n}มาแล้ว! หนูมีสติกเกอร์ใหม่ด้วย!', 'พี่{n}~ หนูวาดรูปพี่ไว้ด้วยนะ (ตัวกลมๆ อันนั้นแหละค่ะ)', 'พี่{n}! พี่ที่ดีที่สุดในโลกของหนู! ✨'],
  folk_f3: ['สวัสดีจ้ะ เดินระวังแปลงผักป้าด้วยนะ', 'อ้าว {n} มาเก็บผักกับป้าไหม', '{n}! พริกป้าออกเต็มต้นเลย เอาไปแกงสิ', '{n}~ ป้าเก็บมะเขือเทศลูกที่สวยที่สุดไว้ให้', '{n} ลูกหลานป้า! คืนนี้มากินข้าวบ้านป้านะ'],
  folk_m4: ['หือ... สวัสดีหลาน', 'อ้าว ไอ้หนู{n} มานั่งด้วยกันสิ', '{n} มาพอดี ตามีเรื่องสมัยก่อนจะเล่า', '{n}~ เดี๋ยวตาให้ดูพระเครื่ององค์โปรด', '{n}! หลานรักของตา! ตาดีใจทุกครั้งที่เห็นหน้า'],
  folk_m5: ['สวัสดีครับ! (กำลังเคี้ยวขนม)', 'พี่{n}! กินขนมไหมครับ', 'พี่{n}! ผมได้เกรดสามวิชาเลขด้วย!', 'พี่{n}~ ช่วยติวการบ้านหน่อยได้ไหม นะๆๆ', 'พี่{n}! ฮีโร่ของผม! โตขึ้นผมจะเท่แบบพี่'],
};
// 📕 secret tomes (public/assets/tomes.webp: 10 covers 96x112, then 6 open pages 192x120)
const tomeImg = (k, i, z = 1) => { const c = k === 'c', w = (c ? 96 : 192) * z, h = (c ? 112 : 120) * z;
  return `<span style="display:inline-block;vertical-align:middle;width:${w}px;height:${h}px;background:url(assets/tomes.webp?v=1) no-repeat ${-(c ? i * 96 : (i % 6) * 192) * z}px ${c ? 0 : -112 * z}px/${1152 * z}px ${232 * z}px;image-rendering:pixelated"></span>`; };
const tomePage = T => `<div style="text-align:center;margin-top:4px">${tomeImg('p', T.n, Math.max(.8, Math.min(1.3, (innerWidth - 110) / 192)))}</div><div class="jobbox">📜 <i>"${esc(T.clue)}"</i><br><small>มุมกระดาษมีคำเขียนจางๆ: <b>${esc(T.code)}</b></small></div>`;
function tomeBoard() {
  const got = me.tome || [], F = me.tomeF || {}, open = me.tomeOpen || 2;
  const cell = n => { const T = got.find(o => o.n === n), f = F[n];
    return `<div style="text-align:center;width:62px">${T ? B(tomeImg('c', n, .6), { fn: 'tomeRead', n }, 'tomeC') : `<span style="display:inline-block;width:58px;height:67px;line-height:67px;background:#0003;border-radius:6px;font-size:22px">${n < open ? '❔' : '🔒'}</span>`}<small style="display:block;line-height:1.1">${f ? '🥇' + esc(f.n) : n < open ? '' : 'เร็วๆ นี้'}</small></div>`; };
  return `<div class="jobbox">📕 <b>ตำราลับ 10 เล่มหายไปจากหอสมุด</b> (${got.length}/10)<div class="sub">${got.length ? 'แตะปกเพื่ออ่านหน้าลับอีกครั้ง' : 'ข่าวลือว่า... เล่มแรกจะตื่นตอนที่ทั้งเมืองหลับ ใกล้ๆ ประตูหอสมุดนี่เอง'} · ปลดเพิ่มสัปดาห์ละเล่ม · 🥇 = คนแรกของเมืองที่เจอ</div>${(() => { const L = got.reduce((x, o) => !x || o.n > x.n ? o : x, null); if (!L || got.length >= 10) return ''; return `<div class="sub">🔎 <b>เบาะแสเล่มถัดไป</b> (จากหน้าลับเล่มล่าสุด): <i>"${esc(L.clue)}"</i>${L.n + 1 >= open ? ' · 🔒 เล่มนี้ยังไม่ตื่น รอปลดสัปดาห์หน้า' : ''}</div>`; })()}<div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:center">${Array.from({ length: 10 }, (_, n) => cell(n)).join('')}</div></div>`;
}
// easter eggs: coin in the fountain, a secret sign, the disguised mayor, the legendary fish
function eggFx(m) {
  document.querySelectorAll('#reqs .req.egg').forEach(e => e.remove());
  const pop = (...a) => popup(...a).classList.add('egg');
  const s = P.get(myId), x = s?.x || 50, y = s?.y || 35;
  if (m.k === 'wish') {
    FX.play('coin'); FX.float(50, 33.2, '🪙', '#ffd34d', .5); FX.ring(50, 33.6, '#bfe8ff', 700, 1.2);
    if (m.win) { FX.play('coin', true); FX.play('levelup'); for (let i = 0; i < 4; i++) setTimeout(() => { FX.burst(50 + (Math.random() - .5) * 2, 33 + (Math.random() - .5), '#ffd34d', 26); FX.ring(50, 33.6, '#ffe58a', 1000, 2.4); }, i * 220); }
    pop(`⛲ <b>คำทำนายจากน้ำพุ</b><br>"${esc(m.f)}"${m.win ? `<br><br>✨ <b>น้ำพุคืนโชคให้คุณ ${money(m.win)}!</b>` : ''}`, [['🙏 สาธุ', 'good', () => { }]], m.win ? 12000 : 6000);
  } else if (m.k === 'secret') {
    FX.play('secret'); FX.burst(x, y - .6, '#9be7ff', 22); FX.ring(x, y, '#ffffff', 900, 1.6);
    pop(`🪧 <b>"คุณเจอที่ลับแล้ว!"</b><br>ได้ 💎${m.gems} · เจอแล้ว ${m.n}/5 จุด${m.frame ? `<br><br>🖼️ <b>เจอครบทุกจุด! ได้กรอบพิเศษ "${esc(m.frame)}"</b> ใส่ได้ที่โปรไฟล์ → กรอบรูป` : ''}`, [['เยี่ยม!', 'good', () => { }]], 10000);
  } else if (m.k === 'tome') {           // 📕 a secret tome: its page + the riddle for the next one + a cheat code
    FX.play('tome'); for (let i = 0; i < 4; i++) setTimeout(() => { FX.burst(x, y - .6, ['#ff4d6d', '#5ad1ff', '#7dff8a', '#c08bff'][i], 24); FX.ring(x, y, '#ffe58a', 1000, 2); }, i * 200);
    const T = { n: m.n, name: m.name, clue: m.clue, code: m.code };
    pop(`${tomeImg('c', m.n, .45)} <b>ได้ตำราลับ "${esc(T.name)}"</b> (${m.got}/10) · 💎${m.gems}${m.first ? '<br>🥇 <b>คุณคือคนแรกของเมืองที่เจอเล่มนี้!</b>' : ''}<br>${tomePage(T)}${m.done ? '<br>🧠 <b>ไขครบทั้ง 10 เล่มแล้ว!</b><br>🕸️ ได้กรอบ <b>ใยแมงมุม</b> (ใส่ให้แล้ว) + ฉายา <b>«ผู้ไขตำราทั้งสิบ»</b>' : ''}`, [['📖 เก็บไว้', 'good', () => { }]], 30000);
  } else if (m.k === 'cheat') {          // 🎮 a cheat code typed in chat: emoji rain only you see
    const e = ['👁️', '🌀', '⚛️', '🟢', '🐟', '💀', '🕷️', '🔮', '🟣', '🧠'][m.n] || '✨';
    FX.play(m.again ? 'pop' : 'chime');
    if (!m.again) for (let i = 0; i < 24; i++) setTimeout(() => FX.float(x + (Math.random() - .5) * 6, y - 1 - Math.random() * 2, e, '#fff', .7), i * 90);
    toastNow(m.again ? 'สูตรนี้ใช้วันนี้ไปแล้ว พรุ่งนี้ลองใหม่' : '🎮 สูตรโกงทำงาน!', e);
  } else if (m.k === 'mayor') {
    closePanel(); FX.play(m.again ? 'pop' : 'levelup');
    if (!m.again) { FX.burst(x, y - .6, '#ffd34d', 30); FX.ring(x, y, '#ffd34d', 1000, 2); }
    dialog({ name: `${m.name} (นายกฯ ปลอมตัว)`, face: null, lines: m.again ? ['ชู่ว์... วันนี้คุณจับผมได้แล้วนะ', 'พรุ่งนี้ผมจะปลอมตัวให้เนียนกว่านี้!'] : ['เอ๊ะ! จำผมได้ด้วยเหรอเนี่ย', 'ผมนายกฯ เอง แอบปลอมตัวมาดูชีวิตชาวเมือง', `เก่งมาก! รับ 💎${m.gems} ไปเลย แล้วอย่าบอกใครว่าผมปลอมตัวเป็นใครนะ... อ้าว ประกาศไปแล้ว`], choices: [{ label: '😆 แล้วเจอกันใหม่', fn: dialogClose }] });
  } else if (m.k === 'fun') {
    FX.play(m.isNew ? 'levelup' : 'chime');
    FX.burst(x, y - .6, m.scary ? '#c08bff' : m.isNew ? '#ffd34d' : '#9be7ff', m.isNew ? 30 : 16);
    FX.ring(x, y, m.scary ? '#ff4d6d' : '#ffe58a', 1000, 2.0);
    const rw = [m.gems ? `+💎${m.gems}` : '', m.cash ? `+${money(m.cash)}` : '', m.joy ? `😊+${m.joy}` : '', m.virtue ? `😇+${m.virtue}` : ''].filter(Boolean).join(' · ');
    const hood = m.hood ? '<span class="hoodFace" style="margin:0 auto 6px"></span>' : '';
    const rk = m.rank ? `<div style="margin:6px 0;padding:4px 8px;border-radius:8px;background:${m.rank <= 10 ? '#3a2208' : '#2a2238'};color:#ffd86b;font-weight:700;font-size:13px">${m.rank === 1 ? '🥇' : m.rank <= 10 ? '🌟' : '🥚'} คุณคือคนที่ #${m.rank} ของทั้งเมืองที่เจอความลับนี้!</div>` : '';
    pop(`${hood}${esc(m.ic || '🥚')} <b>${esc(m.title || 'อีสเตอร์เอ้ก!')}</b><br>${esc(m.text || '')}${rk}${rw ? `<div style="margin-top:6px"><b>${rw}</b></div>` : ''}<small>🥚 ค้นพบอีสเตอร์เอ้กแล้ว ${m.got || 0}/${m.total || 18}</small>`, [['✨ เยี่ยม!', 'good', () => { }]], 14000);
  } else if (m.k === 'legend') {
    FX.play('levelup'); for (let i = 0; i < 6; i++) setTimeout(() => { FX.burst(x + (Math.random() - .5) * 2, y - .8, `hsl(${i * 60},95%,65%)`, 26); FX.ring(x, y, `hsl(${i * 60 + 30},95%,70%)`, 1100, 2.6); }, i * 200);
  }
}
// Optional town vignettes. Remember only the latest scene per resident in this session.
const townNotes = new Map();
function townNote(o, fd) {
  const dt = me.date, h = hourNow();
  const slot = h < 6 || h >= 18 ? 2 : h < 12 ? 0 : 1;
  const key = [dt?.year, dt?.month, dt?.day, slot, wd?.ev?.id].join('/');
  const show = (lines, choices) => dialog({ name: o.name, face: o.face, npc: o.id, lines, choices });
  const back = { label: tr('กลับไปคุยกัน'), fn: () => talkToTown(o, true) };
  const last = townNotes.get(o.fid);
  if (last?.key === key) return show([tr(last.ending)], [back]);
  const plans = ['เช้านี้ช่วยกันติดธงหน้าตลาด', 'บ่ายนี้กำลังจัดโต๊ะงานชุมชน', 'คืนนี้ช่วยกันเก็บโคมที่ลานเมือง'];
  const lines = [tr(plans[slot])];
  if (fd?.doing && fd.lv >= 1) lines.unshift(tr(fd.doing));
  const friend = fd?.rel?.find(r => r.w && r.n && r.d);
  if (friend && fd.lv >= 2) lines.push(tr('คนที่อยากชวนมาด้วย') + ' · ' + tr(friend.n) + ' · ' + tr(friend.d));
  const rain = wd?.ev?.id === 'rain';
  const scene = rain ? 0 : fd?.today ? 1 : 2 + Math.floor(Math.random() * 2);
  const [question, ...options] = [
    ['ฝนลงเม็ดแล้ว กระดาษคำอวยพรจะเปียกหมด ทำไงดี?', ['ย้ายไปใต้ชายคา', 'เสียงฝนบนหลังคาเข้าจังหวะกับเพลงพอดีเลย'], ['พับเป็นเรือ', 'เรือคำอวยพรลอยเต็มอ่าง เด็ก ๆ ยิ้มกันใหญ่']],
    ['วันเกิดปีนี้อยากแบ่งเค้กให้คนที่ยังทำงานอยู่ เริ่มที่ไหนดี?', ['แวะร้านสะดวกซื้อ', 'พนักงานกะดึกปักเทียนให้ด้วยนะ'], ['ไปที่โรงพยาบาล', 'พยาบาลแบ่งเค้กชิ้นสุดท้ายให้คนเฝ้าไข้']],
    ['มีโปสการ์ดไม่มีชื่ออยู่ในกล่องรับคำอวยพร จะทำยังไงดี?', ['อ่านให้ทุกคนฟัง', 'เจ้าของลายมือยกมือขึ้นตอนเราอ่านถึงคำว่าคิดถึง'], ['แขวนไว้ข้างโคม', 'มีคนมาเขียนตอบใต้แสงโคมว่า ยินดีต้อนรับกลับบ้าน']],
    ['วงดนตรีขาดมือกลอง ช่วยคิดหน่อยสิ', ['ชวนคนดูปรบมือ', 'ทั้งลานปรบมือพร้อมกันจนวงขอเล่นอีกเพลง'], ['ลองเคาะถังสี', 'ถังใบเล็กเสียงใส ใบใหญ่เสียงทุ้ม ได้วงใหม่เลย']]
  ][scene];
  show([...lines, tr(question)], [...options.map(([label, ending]) => ({
    label: tr(label), fn: () => {
      townNotes.set(o.fid, { key, ending });
      show([tr(ending), tr(fd?.lv >= 3 ? 'ดีใจที่มีเพื่อนสนิทอย่างเธออยู่ด้วย' : 'ขอบคุณที่มาช่วยงานนะ')], [back]);
    }
  })), back]);
}
function talkToTown(o, resume = false) {
  if (o.umb) {   // ☂️ the umbrella man in the square (only while it rains)
    const has = (me?.inv?.umbrella || 0) > 0;
    return dialog({ name: o.name, face: null, npc: o.id, lines: has ? ['ฝนตกหนักเลยนะ', 'อ้าว มีร่มแล้วนี่! ร่มลุงใช่ไหม สีสวยใช่ไหมล่ะ', 'ไม่เปียกไม่เป็นหวัด ลุงชัยดีใจ ☂️'] : ['ร่มจ้า ร่ม! ฝนมาแล้ว ลุงชัยก็มา! ☂️', 'ลุงขายร่มมาสามสิบปี ไม่เคยเปียกสักวัน... เพราะลุงมีร่มไง ฮ่าๆ', `คันละ ${money(o.umb)} ซื้อครั้งเดียวใช้ได้ตลอด`, 'เก็บไว้ในกระเป๋า ฝนตกตอนอยู่ข้างนอกจะกางให้เอง'],
      choices: [...['🔴 แดง', '🔵 น้ำเงิน', '🟡 เหลือง', '🟢 เขียว', '🟣 ม่วง', '🟠 ส้ม'].map((l, c) => has ? { label: `🎨 เปลี่ยนเป็น${l.slice(2)}${me.umbc === c ? ' ✓' : ''}`, cls: me.umbc === c ? 'primary' : '', fn: () => { send({ t: 'umbcol', c }); dialogClose(); } } : { label: `☂️ ร่ม${l} ${money(o.umb)}`, cls: 'primary', fn: () => { send({ t: 'umbbuy', c }); dialogClose(); } }), { label: '👋 ลาก่อน', fn: dialogClose }] });   // 🎨 pick the umbrella's colour (change it free later)
  }
  if (!resume) send({ t: 'npctalk', id: o.id });
  const info = { label: '👤 ดูข้อมูล', fn: () => { dialogClose(); openPanel({ kind: 'player', pid: o.id }); } }, bye = { label: '👋 ลาก่อน', fn: dialogClose };
  const fd = o.fid && FOLKS?.find(f => f.id === o.fid);
  if (o.fid) {   // 💞 the townsfolk remember you: the greeting warms up with your friendship, a gift once a day
    const lv = fd?.lv || 0, nm = me.name;
    const hi = (FOLK_HI[o.face] || [`สวัสดีจ้า`, `อ้าว สวัสดีคุณ{n}`, `{n} มาแล้ว! สบายดีไหม`, `{n}~ คิดถึงพอดีเลย`, `{n}! วันนี้เป็นไงบ้าง เล่าให้ฟังหน่อย`])[Math.min(lv, 4)].replaceAll('{n}', nm || 'เธอ');
    const pool = FOLK_TALK[o.face] || TALK.town, t = pool[Math.floor(Math.random() * pool.length)];
    const mgIt = fd?.mg && G.items[fd.mg[0]], mgD = fd?.mg?.[1], party = (() => { try { return localStorage.getItem('nevbd_' + o.fid); } catch { return null; } })();   // 💭 they remember you
    const mem = party && fd && !fd.today ? `ขอบคุณที่มาร่วมปาร์ตี้วันเกิดฉันนะ ยังจำได้อยู่เลย 🎂` : mgIt ? `${mgD < 1 ? 'เมื่อวาน' : mgD < 2 ? 'เมื่อวาน' : mgD + ' วันก่อน'}เธอให้${mgIt.icon}${mgIt.name}มา ${fd.love === fd.mg[0] ? 'ของโปรดฉันเลย ยังดีใจไม่หาย!' : 'ยังจำได้นะ ขอบใจจ้า'}` : null;
    const extra = [fd?.today ? '🎂 วันนี้วันเกิดฉันเองนะ!' : null, mem, fd?.doing && lv >= 1 ? `ตอนนี้${fd.doing}` : null].filter(Boolean);
    const rq = fd?.req, have = rq ? (me.inv?.[rq.item] || 0) : 0;
    if (rq && !rq.done) extra.push(`[n]ขอให้ช่วยหน่อยได้ไหม... อยากได้ ${G.items[rq.item]?.icon || ''}${G.items[rq.item]?.name || ''} ${rq.n} ชิ้น (${whereGet(rq.item)}) เดี๋ยวให้ค่าเหนื่อย ${money(rq.pay)}`);
    const req = rq && !rq.done ? [{ label: have >= rq.n ? `📦 ส่ง ${G.items[rq.item]?.icon || ''} x${rq.n} (${money(rq.pay)})` : `📋 ขอ ${G.items[rq.item]?.icon || ''}${G.items[rq.item]?.name || ''} ${have}/${rq.n}`, cls: have >= rq.n ? 'good' : '', fn: () => { if (have >= rq.n) { send({ t: 'folkdo', id: o.id, fid: o.fid }); dialogClose(); } else toast(`หา${G.items[rq.item]?.name || ''}ได้ที่${whereGet(rq.item)}`, '📋', false); } }] : [];
    const gift = { label: fd?.gave ? '🎁 ให้ของแล้ววันนี้' : '🎁 ให้ของขวัญ', cls: fd?.gave ? '' : 'primary', fn: () => { dialogClose(); if (!fd?.gave) openPanel({ kind: 'folkgift', npc: o.id, fid: o.fid }); } };
    if (LOVEV.id === o.fid) extra.unshift(LOVEV.dated ? 'วันนี้สนุกมากเลย คิดถึงนะ 💕' : 'มาหาแล้ว! วันนี้ว่างไหม ไปเที่ยวกันเถอะ 💕');
    return dialog({ name: o.name, face: o.face || null, npc: o.id, instant: true, lines: [hi, ...extra, ...t], choices: [...storyChoices(o), ...req, gift, ...loveChoices(o, fd), { label: tr('เรื่องเล่าลานเมือง'), fn: () => townNote(o, fd) }, { label: '💞 ชาวเมือง', fn: () => { dialogClose(); FN.openFolks(); } }, { label: '💬 คุยต่อ', fn: () => talkToTown(o) }, bye] });
  }
  if (/^mprang/.test(o.face)) {   // น้องมะปราง changes expression as she talks
    const q = me.quests?.list.find(x => x.type === 'trade');
    const lines = q && !q.done ? ['สวัสดีค่ะ! หนูชื่อมะปราง', 'อยากลองแลกของกับคนอื่นจัง... ช่วยหนูหน่อยได้ไหมคะ', 'ถ้าพี่แลกของสำเร็จ หนูจะดีใจมากเลย! ว้าว!', 'ไว้เจอกันใหม่นะคะ บ๊ายบาย!']
      : ['สวัสดีค่ะ! หนูชื่อมะปราง', 'วันนี้หนูได้แลกสติกเกอร์กับพี่ข้างบ้านด้วย... เขินจัง', 'รู้ไหมคะ ที่ทะเลมีคนตกโลมาได้ด้วยนะ! ว้าว!', 'ไว้เจอกันใหม่นะคะ บ๊ายบาย!'];
    return dialog({ name: o.name, face: 'mprang_happy', faces: ['mprang_happy', 'mprang_shy', 'mprang_wow', 'mprang_wave'], npc: o.id, lines, choices: [info, bye] });
  }
  const pool = FOLK_TALK[o.face] || TALK.town, t = pool[Math.floor(Math.random() * pool.length)];
  dialog({ name: o.name, face: o.face || null, npc: o.id, lines: ['สวัสดีจ้า', ...t], choices: [info, { label: '💬 คุยต่อ', fn: () => talkToTown(o) }, bye] });
}
// quest givers talk too (tap their portrait in the quest list)
function talkQuest(type) {
  const g = QUEST_GIVER[type], x = me.quests?.list.find(q => q.type === type) || me.wquests?.list.find(q => q.type === type); if (!g) return;
  const lines = x?.done ? [g.thx, 'มีอะไรให้ช่วยอีกก็มาบอกนะ'] : [g.ask, x ? `ฝากด้วยนะ: ${x.text} (ตอนนี้ ${x.p.toLocaleString()}/${x.n.toLocaleString()})` : 'ฝากด้วยนะ', `ทำสำเร็จ ได้รางวัล ${money(x?.reward || 0)}`];
  dialog({ name: g.name, face: g.f, lines, choices: [{ label: '📜 กลับไปหน้าเควสต์', fn: () => { dialogClose(); openPanel({ kind: 'quests' }); }, cls: 'primary' }, { label: '👋 ลาก่อน', fn: dialogClose }] });
}
// 📖 สมุดชีวิต: one leather book over every collection (assets/ui/book). Counts follow server/lbook.js (same rules), 💎 per finished set.
const lbOwn = (arr, id) => Array.isArray(arr) && arr.includes(id), lbNow = () => Date.now() + clockOff;
const lbPetIds = () => Object.keys(G.pets).filter(id => !G.pets[id].adm && (!G.pets[id].until || lbNow() < G.pets[id].until || lbOwn(me.pets, id)));   // limited ones count only while on sale or owned
const lbOfIds = () => Object.keys(G.outfitDefs || {}).filter(id => { const o = G.outfitDefs[id]; return !o.adm && (!o.g || o.g === me.gender) && (lbOwn(me.outfits, id) || !(o.nosale || /ไม่มีขาย/.test(o.how || '')) && (!o.sale || lbNow() < o.sale)); });
const lbFish = () => Object.entries(G.items).filter(([, it]) => it.kind === 'fish' && it.rar && it.spr).sort((a, b) => a[1].rar - b[1].rar || a[1].base - b[1].base);
const LB_TABS = [['id', '🪪', 'บัตร'], ['fish', '🐟', 'ปลา'], ['pet', '🐾', 'สัตว์'], ['of', '👗', 'ชุด'], ['story', '📜', 'เรื่องราว'], ['stamp', '🏅', 'ตรา']];
const LB_GEMS = { fish: 150, pet: 120, toy: 20, of: 120, tome: 40, egg: 50, end: 60 };   // = server/lbook.js REWARD
function lbCats() {
  const toys = Object.keys(G.arcade?.prizes || {}), eb = EGGBOOK?.book || G.eggBook || [], found = new Set(EGGBOOK?.found || me.eggsFound || []), ends = MSV?.endings || [], pets = lbPetIds(), ofs = lbOfIds(), fish = lbFish();
  return [['fish', '🐟', 'ปลา', fish.filter(([id]) => me.fishdex?.[id]).length, fish.length], ['pet', '🐾', 'สัตว์เลี้ยง', pets.filter(id => lbOwn(me.pets, id)).length, pets.length],
    ['toy', '🧸', 'ตุ๊กตา', toys.filter(id => lbOwn(me.pyd, id)).length, toys.length], ['of', '👗', 'ชุด', ofs.filter(id => lbOwn(me.outfits, id)).length, ofs.length],
    ['tome', '📕', 'ตำราลับ', Math.min(10, (me.tome || []).length), 10], ['egg', '🕵️', 'ความลับเมือง', eb.filter(b => found.has(b.id)).length, eb.length], ['end', '🚌', 'ฉากจบสาย 99', ends.filter(e => e.name).length, ends.length]]
    .filter(c => c[4] > 0);
}
const lbBar = (g, n) => `<div class="lbBar"><i style="width:${n ? Math.round(g / n * 100) : 0}%"></i></div>`;
// the writing area of one page, in CSS px (must match the .lbook / .lbPg sizes in style.css)
function lbGeom() {
  const iw = innerWidth, ih = innerHeight;
  if (iw > 720 && ih <= 520 && iw > ih) { const W = Math.min(iw * .9, (ih - 30) * 1.5), H = W * 801 / 1200; return { two: 1, pw: W * .31 - 4, ph: H * .67 - 4 }; }   // landscape phone: bigger book (style.css)
  if (iw > 720) { const W = Math.min(1000, iw * .9, (ih * .88 - 70) * 1.5), H = W * 801 / 1200; return { two: 1, pw: W * .31 - 24, ph: H * .67 - 8 }; }
  const W = Math.min(480, iw * .92), H = Math.min(ih * .72, W * 1.62); return { two: 0, pw: W - 20 - 36, ph: H - 20 - 22 - 36 };
}
// blocks → pages: text blocks keep together; a grid fills whole rows and carries on over the page (with a small "(ต่อ)" title)
const lbT = (html, h) => ({ html, h }), lbH = t => lbT(`<h3>${t}</h3>`, 36), lbS = t => lbT(`<div class="sub">${t}</div>`, 6 + 18 * Math.ceil(String(t).replace(/<[^>]+>/g, '').length * 6.4 / Math.max(120, lbGeom().pw)));
function lbPaginate(blocks, g) {
  const pages = []; let cur = [], used = 0; const flush = () => { pages.push(cur.join('')); cur = []; used = 0; };
  for (const b of blocks) {
    if (b.br) { if (cur.length) flush(); continue; }
    if (!b.cells) { if (used + b.h > g.ph && cur.length) flush(); cur.push(b.html); used += b.h; continue; }
    const cols = Math.max(1, Math.floor((g.pw + b.gap) / (b.cw + b.gap)));
    for (let i = 0; i < b.cells.length;) {
      if (used + b.ch > g.ph && cur.length) { flush(); if (b.cont) { cur.push(`<h4>${b.cont} <small>(ต่อ)</small></h4>`); used = 30; } }
      const rows = Math.max(1, Math.floor((g.ph - used + b.gap) / (b.ch + b.gap))), take = b.cells.slice(i, i + rows * cols); i += take.length;
      cur.push(`<div class="${b.cls}" style="grid-template-columns:repeat(${cols},1fr)">${take.join('')}</div>`); used += Math.ceil(take.length / cols) * (b.ch + b.gap) + 6;
    }
  }
  if (cur.length || !pages.length) flush();
  return pages;
}
const lbCell = (on, gold, pic, name) => `<div class="fbook ${on ? 'got' : 'lbSil'}${gold ? ' lbG' : ''}"${on ? ` title="${esc(name)}"` : ''}>${pic}<small>${on ? esc(name) : '???'}</small></div>`;
function lbBlocks(t, cats) {
  const C = k => cats.find(c => c[0] === k) || [k, '', '', 0, 0], grid = (cells, cont) => ({ cells, cw: 64, ch: 76, gap: 4, cls: 'lbGrid', cont });
  if (t === 'fish') {
    const dex = me.fishdex || {}, c = C('fish');
    return [lbH('🐟 สมุดภาพปลา'), lbS(`${c[3]}/${c[4]} ชนิด · ยิ่งหายากยิ่งเป็นกรอบทอง`), lbT(lbBar(c[3], c[4]), 24),
      grid(lbFish().map(([id, it]) => lbCell(dex[id], it.rar >= 4, atlas?.sprites?.[it.spr] ? `<canvas class="fspr" data-spr="${it.spr}" width="56" height="40"></canvas>` : `<span class="lbEm">${it.icon}</span>`, it.name)), '🐟 สมุดภาพปลา')];
  }
  if (t === 'pet') {
    const toys = Object.keys(G.arcade?.prizes || {}), pets = lbPetIds().sort((x, y) => (G.pets[x].rar || 0) - (G.pets[y].rar || 0)), ct = C('toy'), cp = C('pet');
    return [lbH(`🧸 ตุ๊กตา ${ct[3]}/${ct[4]}`), lbS('ได้จากเคาน์เตอร์แลกรางวัล / ตู้คีบในเกมเซ็นเตอร์'), grid(toys.map(id => lbCell(lbOwn(me.pyd, id), 0, itemIco(id, 44, 38), window.LT_LANG === 'en' ? G.items[id]?.name || '' : (G.items[id]?.name || '').replace('ตุ๊กตา', ''))), '🧸 ตุ๊กตา'), { br: 1 },
      lbH(`🐾 สัตว์เลี้ยง ${cp[3]}/${cp[4]}`), lbT(lbBar(cp[3], cp[4]), 24), grid(pets.map(id => lbCell(lbOwn(me.pets, id), G.pets[id].rar >= 4, `<canvas data-pet="${id}" width="48" height="48"></canvas>`, G.pets[id].name)), '🐾 สัตว์เลี้ยง')];
  }
  if (t === 'of') {
    const ids = lbOfIds(), own = ids.filter(id => lbOwn(me.outfits, id)), not = ids.filter(id => !own.includes(id));
    return [lbH(`👗 ชุดที่มี ${own.length}/${ids.length}`), lbT(lbBar(own.length, ids.length), 24), own.length ? grid(own.map(id => lbCell(1, 0, `<canvas data-of="${id}" data-og="${me.gender}" width="48" height="64"></canvas>`, ofName(G.outfitDefs[id]))), '👗 ชุดที่มี') : lbS('ยังไม่มีชุด · ไปเลือกซื้อที่ร้านแฟชั่นได้เลย'), own.length ? { br: 1 } : lbT('', 0),
      lbH(`❔ ยังไม่มี ${not.length}`), { cells: not.map(id => `<div><img class="lbUnk" src="assets/ui/book/unk.webp" alt=""><b>${esc(ofName(G.outfitDefs[id]))}</b><small>${esc(G.outfitDefs[id].how || '')}</small></div>`), cw: 9999, ch: 40, gap: 0, cls: 'lbList', cont: '❔ ยังไม่มี' }];
  }
  if (t === 'story') {
    const row = c => lbT(`<div class="lbRow"><span>${c[1]} ${c[2]}</span><b>${c[3]}/${c[4]}</b>${lbBar(c[3], c[4])}</div>`, 58);
    return [lbH('📜 เรื่องราวของเมือง'), ...cats.filter(c => ['tome', 'egg', 'end'].includes(c[0])).map(row), lbS('ทุกเรื่องในเมืองถูกบันทึกไว้ที่นี่ ยิ่งสำรวจยิ่งเปิดหน้าใหม่'), { br: 1 },
      lbH('📖 เปิดอ่าน'), ...[B('🚌 สาย 99 · สมุดฉากจบ', { fn: 'openMain' }), B('🕵️ สมุดล่าความลับเมือง', { fn: 'openEggBook' }), B('💞 ชาวเมือง', { fn: 'openFolks' })].map(b => lbT(`<div class="lbBtns">${b}</div>`, 48)), lbS('📕 ตำราลับอ่านได้ที่บอร์ดในหอสมุดเมือง')];
  }
  if (t === 'stamp') {
    const got = me.lbc || {}, st = (c, i) => { const was = got[c[0]] || 0, ok = c[3] >= c[4], on = ok || was, nw = was ? c[4] - was : 0, g = LB_GEMS[c[0]], g2 = Math.ceil(g * .3);   // a claimed stamp stays; new things → claim again for 30%
      const end = nw > 0 ? (ok ? B(`🆕 รับ 💎${g2}`, { t: 'lbclaim', k: c[0] }, 'good') : `<em class="lbNew">🆕 ใหม่ +${nw} · 💎${g2}</em>`) : was ? `<em>✅ รับ 💎${g} แล้ว</em>` : ok ? B(`รับ 💎${g}`, { t: 'lbclaim', k: c[0] }, 'good') : `<em>ครบรับ 💎${g}</em>`;
      return `<div class="lbStamp ${on ? 'ok' : ''}"><span class="lbSImg"><img src="assets/ui/book/${!on ? 'lock' : i < 3 ? 'stamp' + i : 'stampE'}.webp" alt="">${on && i >= 3 ? `<i>${c[1]}</i>` : ''}</span><b>${c[1]} ${c[2]}</b><small>${c[3]}/${c[4]} · ${Math.floor(c[3] / c[4] * 100)}%</small>${end}</div>`; };
    return [lbH('🏅 ตราประทับ'), lbS('ครบหมวดไหน ได้ตราปั๊ม + รับเพชร'), { cells: cats.map(st), cw: 108, ch: 132, gap: 8, cls: 'lbStamps', cont: '🏅 ตราประทับ' }];
  }
  const sh = { of: '', pet: '', car: '', ...(me.show || {}) }, g = cats.reduce((s, c) => s + c[3], 0), n = cats.reduce((s, c) => s + c[4], 0), done = cats.filter(c => c[3] >= c[4]).length;
  const ti = G.ach.find(x => x.id === me.title) || (G.lux || []).find(x => x.id === me.title), r = (a, b) => lbT(`<div class="lbRow"><span>${a}</span><b>${b}</b></div>`, 32);
  return [lbT(`<div class="lbPhoto">${showCv({ of: sh.of, pet: sh.pet, car: sh.car, bg: sh.bg || 0, spic: mySPic, g: me.gender, lk: me.look || {} }, 180, 180)}<img src="assets/ui/book/photo.webp" alt=""></div>`, 250), lbT(`<div class="lbName"><b>${esc(me.name)}</b>${ti ? titleHtml(ti.title, ti.r) : ''}</div>`, 80), { br: 1 },
    lbH('🪪 บัตรชาวเมือง'), r('💼 อาชีพ', esc(G.careers[me.career]?.name || 'ยังไม่มีงาน')), r('⭐ เลเวล', me.lv || 1), r('🐟 ปลาที่ตก', `${(me.stats?.fish || 0).toLocaleString()} ตัว`), r('🏅 ตราประทับ', `${done}/${cats.length}`),
    { br: 1 }, lbH(`📖 สมุดเต็มแล้ว ${n ? Math.floor(g / n * 100) : 0}%`), lbT(lbBar(g, n), 24),
    lbT(`<div class="lbChips">${cats.map(c => `<div class="lbChip${c[3] >= c[4] ? ' ok' : ''}" title="${c[2]}"><span>${c[1]}</span><b>${c[3]}/${c[4]}</b>${lbBar(c[3], c[4])}</div>`).join('')}</div>`, 30 * Math.ceil(cats.length / 2) + 4)];
}
// every page of the book in order; a computer shows two at a time (each section starts on a left page), a phone one
function lbViews() {
  const g = lbGeom(), cats = lbCats(), views = [], start = {}; let num = 1;
  for (const [k] of LB_TABS) {
    const pages = lbPaginate(lbBlocks(k, cats), g); start[k] = views.length;
    if (g.two) { if (pages.length % 2) pages.push(''); for (let i = 0; i < pages.length; i += 2, num += 2) views.push({ t: k, L: pages[i], R: pages[i + 1], n: num }); }
    else for (const p of pages) views.push({ t: k, L: p, n: num++ });
  }
  return { g, views, start };
}
function lbookPanel(p) {
  const { g, views, start } = lbViews(), cov = p.cov; p.cov = 0; p.pg = Math.max(0, Math.min(views.length - 1, p.pg || 0)); const v = views[p.pg];
  const go = n => esc(JSON.stringify({ fn: 'lbTurn', pg: n })), num = (n, s) => `<span class="lbNum ${s}">${n}</span>`;
  return `<div class="lbook${cov ? ' cov' : ''}${g.two ? '' : ' one'}"><div class="lbTabs">${LB_TABS.map(([k, ic, nm], i) => `<button class="lbTab${k === v.t ? ' on' : ''}" title="${nm}" aria-label="${nm}" data-m="${go(start[k])}"><img src="assets/ui/book/tab${i}.webp" alt=""><span>${ic}</span></button>`).join('')}</div>
    <div class="lbBody"><div class="lbOpen"><div class="lbPg lbL">${v.L}</div>${g.two ? `<div class="lbPg lbR">${v.R || ''}</div>${v.L ? num(v.n, 'l') : ''}${v.R ? num(v.n + 1, 'r') : ''}` : num(v.n, 'c')}</div>${cov ? '<div class="lbCover"><i></i></div>' : ''}
    <button class="lbX" title="ปิด" data-m="${esc(JSON.stringify({ fn: 'lbClose' }))}"><img src="assets/ui/book/close.webp" alt="✕"></button>${p.pg > 0 ? `<button class="lbNav prev" data-m="${go(p.pg - 1)}"><img src="assets/ui/book/prev.webp" alt=""></button>` : ''}${p.pg < views.length - 1 ? `<button class="lbNav next" data-m="${go(p.pg + 1)}"><img src="assets/ui/book/next.webp" alt=""></button>` : ''}</div></div>`;
}
// 📖 turning a real page: the old page is copied onto a paper leaf that swings over the spine (phones: the page peels away)
let lbFlipT = 0, lbHoldT = 0, lbLate = 0;
const lbClone = el => { const c = el.cloneNode(true), a = el.querySelectorAll('canvas'), b = c.querySelectorAll('canvas'); a.forEach((x, i) => { try { b[i].getContext('2d').drawImage(x, 0, 0); } catch { } }); return c; };
function lbTurn(n) {
  if (!panel || panel.kind !== 'lbook' || (panel.pg || 0) === n || n < 0 || performance.now() < lbFlipT) return;
  const dir = n > (panel.pg || 0) ? 1 : -1, op = $('#panelBody .lbOpen'), snap = e => ({ c: lbClone(e), l: e.offsetLeft, t: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight });
  const old = op ? [...op.querySelectorAll('.lbPg')].map(snap) : [];
  lbHoldT = 0; panel.pg = n; refreshPanel(true); FX.play('page'); lbFlipT = performance.now() + 450; lbHoldT = performance.now() + 700;
  const np = $('#panelBody .lbOpen'); if (!np || !old.length) return;
  const pgE = [...np.querySelectorAll('.lbPg')], pg = pgE.map(snap), two = pgE.length > 1, W = np.clientWidth, H = np.clientHeight;
  pg.forEach((o, i) => [120, 300, 450].forEach(ms => setTimeout(() => { const a = pgE[i].querySelectorAll('canvas'), b = o.c.querySelectorAll('canvas'); a.forEach((x, j) => { try { b[j].getContext('2d').drawImage(x, 0, 0); } catch { } }); }, ms)));   // new page icons draw a moment later: copy them onto the turning leaf too
  const put = (box, o, x, y) => { const c = o.c; c.style.cssText = `position:absolute;left:${o.l - x}px;top:${o.t - y}px;width:${o.w}px;height:${o.h}px;margin:0`; box.appendChild(c); };
  const leaf = document.createElement('div'), tmp = [leaf]; leaf.className = 'lbLeaf ' + (two ? '' : 'one ') + (dir > 0 ? 'nx' : 'pv');
  const face = (o, fx, top, back) => { const f = document.createElement('div'); f.className = 'lbFace' + (back ? ' bk' : '') + (two ? '' : ' one'); if (two) { f.style.backgroundSize = `${W}px ${H}px`; f.style.backgroundPosition = `${-fx}px ${-top}px`; } put(f, o, fx, top); leaf.appendChild(f); };
  if (two) {
    const S = W / 2, pad = H * .04, src = dir > 0 ? old[1] : old[0], top = src.t - pad, w = dir > 0 ? src.l + src.w + pad - S : S - (src.l - pad), x0 = dir > 0 ? S : S - w;
    const under = document.createElement('div'), ux = dir > 0 ? 0 : S; under.className = 'lbUnder'; under.style.cssText = `left:${ux}px;top:0;width:${S}px;height:${H}px;background-size:${W}px ${H}px;background-position:${-ux}px 0`; put(under, dir > 0 ? old[0] : old[1], ux, 0); np.appendChild(under); tmp.push(under);   // the far page keeps the old one until the leaf lands on it
    leaf.style.cssText = `left:${x0}px;top:${top}px;width:${w}px;height:${src.h + pad * 2}px`;
    face(src, x0, top, 0); face(dir > 0 ? pg[0] : pg[1], dir > 0 ? S - w : S, top, 1);
  } else { leaf.style.cssText = `left:0;top:0;width:${W}px;height:${H}px`; face(old[0], 0, 0, 0); }
  const cast = document.createElement('div'); cast.className = 'lbCast ' + (dir > 0 ? 'nx' : 'pv'); cast.style.cssText = two ? `left:${dir > 0 ? W / 2 : 0}px;top:0;width:${W / 2}px;height:${H}px` : `left:0;top:0;width:${W}px;height:${H}px`; np.appendChild(cast); tmp.push(cast);   // the shadow the lifting page throws on the page below
  np.appendChild(leaf); const end = () => tmp.forEach(e => e.remove()); leaf.addEventListener('animationend', e => e.target === leaf && end()); setTimeout(end, 2500);
}
// swipe the open book left / right to turn pages
addEventListener('pointerdown', e => { const o = e.target.closest?.('.lbOpen'); if (!o) return; const x = e.clientX, y = e.clientY;
  addEventListener('pointerup', u => { const dx = u.clientX - x, dy = u.clientY - y; if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2 || panel?.kind !== 'lbook') return; lbTurn((panel.pg || 0) + (dx < 0 ? 1 : -1)); }, { once: true }); });
// 📖 fish book: every species with its sprite; ones you have not caught yet are dark silhouettes
function fishBook() {
  const all = Object.entries(G.items).filter(([, it]) => it.kind === 'fish' && it.rar && it.spr).sort((a, b) => a[1].rar - b[1].rar || a[1].base - b[1].base);
  const dex = me.fishdex || {}, got = all.filter(([id]) => dex[id]).length;
  const cell = ([id, it]) => `<div class="fbook ${dex[id] ? 'got' : ''} r${it.rar}" title="${esc(it.name)}"><canvas class="fspr" data-spr="${it.spr}" width="56" height="40"></canvas><small>${it.hr ? `🌙${String(it.hr[0]).padStart(2, '0')}–${String(it.hr[1]).padStart(2, '0')} ` : it.tod ? (it.tod === 'n' ? '🌙' : '☀️') : ''}${dex[id] ? esc(it.name) : '???'}</small>${dex[id] ? `<em>x${dex[id]}</em>` : ''}${me.frec?.[id] ? `<em class="kg">⚖️${me.frec[id].toFixed(2)}</em>` : ''}</div>`;
  const cells = [...new Set(all.map(([, it]) => it.rar))].map(r => { const g = all.filter(([, it]) => it.rar === r); return `<div class="fbookH"><span class="rtag r${r}">${G.fishRarity[r] || RAR[r]}</span> <small>${g.filter(([id]) => dex[id]).length}/${g.length}</small></div><div class="fbookGrid">${g.map(cell).join('')}</div>`; }).join('');
  return `<div class="secT" style="margin-top:14px">📖 สมุดภาพปลา ${got}/${all.length}</div>
    <div class="sub">${[1, 2, 3, 4, 5].map(r => `<span class="rtag r${r}">${G.fishRarity[r]}</span>`).join('')} · ยิ่งหายากยิ่งราคาดี · เบ็ดที่ดีขึ้นทำให้ปลาหายากกินเบ็ดบ่อยขึ้น</div>
    ${aqBox()}<div class="grid2" style="margin-top:8px">${B('📜 สถิติปลาของเมือง', { fn: 'fishRecs' })}${B('🏆 แข่งตกปลา', { fn: 'open', kind: 'fishcomp' })}</div><div class="secT" style="margin-top:10px">🏆 เป้าสะสมปลา (ได้เพชร)</div><div class="list">${fishGoals(all, dex)}</div>${cells}`;
}
// 📊 admin stats: the last 30 days of new players, players in town, who came back (D1 / D7) and top-up income
let aStats = null;
const AS_C = ['#2a78d6', '#eb6834'];   // series 1 blue, series 2 orange
function asDay(d) { const t = new Date(d * 864e5); return `${t.getUTCDate()}/${t.getUTCMonth() + 1}`; }
function asChart(S, series, opt = {}) {
  const W = 320, H = 130, L = 30, R = 6, T = 8, B = 20, N = series[0].v.length, xl = opt.xl || (i => asDay(S.d0 + i)), pw = W - L - R, ph = H - T - B;
  const all = series.flatMap(x => x.v).filter(v => v != null), max = opt.max || Math.max(1, ...all), nice = opt.max || (() => { const q = max / 4, p = 10 ** Math.floor(Math.log10(q)), k = [1, 2, 3, 4, 5, 6, 8, 10].find(k => k * p >= q); return Math.max(4, k * p * 4); })();   // 4 round steps
  const y = v => T + ph - v / nice * ph, bw = pw / N, fmt = opt.fmt || (v => v.toLocaleString());
  let g = '';
  for (let i = 0; i <= 4; i++) { const v = nice * i / 4, yy = y(v); g += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" stroke="currentColor" stroke-opacity="${i ? .12 : .35}" stroke-width="1"/><text x="${L - 4}" y="${yy + 3}" text-anchor="end" font-size="8" fill="currentColor" opacity=".7">${opt.pct ? v + '%' : v >= 1000 ? (v / 1000) + 'k' : v}</text>`; }
  for (let i = 0; i < N; i += opt.xStep || 5) g += `<text x="${L + bw * (i + .5)}" y="${H - 6}" text-anchor="middle" font-size="8" fill="currentColor" opacity=".7">${xl(i)}</text>`;
  let marks = '';
  if (opt.type === 'line') series.forEach((sr, k) => {
    const pts = sr.v.map((v, i) => v == null ? null : [L + bw * (i + .5), y(v), v, i]).filter(Boolean);
    if (pts.length > 1) marks += `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${AS_C[k]}" stroke-width="2" stroke-linejoin="round"/>`;
    marks += pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${AS_C[k]}" stroke="var(--panel,#fff)" stroke-width="1"><title>${xl(p[3])} · ${sr.name} ${fmt(p[2])}</title></circle>`).join('');
  });
  else { const sr = series[0]; marks += sr.v.map((v, i) => { const x = L + bw * i + 1, h = Math.max(0, ph - (y(v || 0) - T)); return `<g><rect x="${x}" y="${T}" width="${bw - 2}" height="${ph}" fill="transparent"/><rect x="${x}" y="${T + ph - h}" width="${Math.max(1, bw - 2)}" height="${h}" rx="${Math.min(3, (bw - 2) / 2)}" fill="${AS_C[0]}"/><title>${xl(i)} · ${sr.name} ${fmt(v || 0)}${sr.tip ? sr.tip(i) : ''}</title></g>`; }).join(''); }
  const legend = series.length > 1 ? `<div class="asLeg">${series.map((sr, k) => `<span><i style="background:${AS_C[k]}"></i>${sr.name}</span>`).join('')}</div>` : '';
  return `<div class="asCard"><b>${opt.title}</b>${opt.sub ? `<small>${opt.sub}</small>` : ''}${legend}<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${opt.title}">${g}${marks}</svg></div>`;
}
// 🕗 when the town is busiest: average players online per hour of day (last 7 days), the best hour and each day's peak
function onlineBlock(S) {
  const O = S.on; if (!O || !O.since) return '<div class="asCard"><b>🕗 ช่วงเวลาที่คนออนไลน์เยอะสุด</b><small>เริ่มเก็บข้อมูลแล้ว (ทุก 5 นาที) · กลับมาดูอีกสักวันจะเห็นกราฟ</small></div>';
  const hh = h => `${String(h).padStart(2, '0')}:00`, best = O.avg.reduce((b, v, h) => v != null && (b < 0 || v > O.avg[b]) ? h : b, -1);
  const top = O.top ? (() => { const d = new Date(O.top[1] * 1000 + 7 * 3600e3); return `${d.getUTCDate()}/${d.getUTCMonth() + 1} เวลา ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; })() : '';
  const days = O.days.slice().reverse().map(([dk, [n, h, m]]) => `<tr><td>${+dk.slice(8)}/${+dk.slice(5, 7)}</td><td>${n} คน</td><td>${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}</td></tr>`).join('');
  const since = new Date(O.since * 1000 + 7 * 3600e3);
  return `<div class="asTiles"><div class="asTile"><small>ชั่วโมงที่คนเยอะสุด (เฉลี่ย 7 วัน)</small><b>${best >= 0 ? `${hh(best)}–${hh((best + 1) % 24)}` : '–'}</b>${best >= 0 ? `<em>เฉลี่ย ${O.avg[best]} คน</em>` : ''}</div><div class="asTile"><small>ออนไลน์พร้อมกันสูงสุด 7 วัน</small><b>${O.top ? O.top[0] + ' คน' : '–'}</b><em>${top}</em></div></div>
    ${asChart(S, [{ name: 'ออนไลน์เฉลี่ย', v: O.avg, tip: i => O.max[i] != null ? ` (สูงสุด ${O.max[i]})` : '' }], { title: '🕗 คนออนไลน์เฉลี่ยแต่ละชั่วโมง', sub: `เวลาไทย · 7 วันล่าสุด · เริ่มเก็บ ${since.getUTCDate()}/${since.getUTCMonth() + 1}`, xl: i => hh(i), xStep: 3, fmt: v => v + ' คน' })}
    <details class="sub"><summary>ยอดสูงสุดรายวัน</summary><table class="asTbl"><tr><th>วัน</th><th>สูงสุด</th><th>เวลา</th></tr>${days}</table></details>`;
}
function campaignUrl(key, paid, clip) {
  if (!campaignChannels.includes(key)) return '';
  return location.origin + '/?utm_source=' + key + '&utm_medium=' + (paid ? 'paid' : 'organic') + (campaignClips.includes(clip) ? '&utm_content=' + clip : '');
}
function acquisitionHtml(rows, clips = []) {
  if (!rows) return '';
  const en = window.LT_LANG === 'en';
  const names = { facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', discord: 'Discord', line: 'LINE',
    invite: en ? 'Invite link' : 'ลิงก์ชวนเพื่อน', share: en ? 'Shared link' : 'ลิงก์แชร์',
    unknown: en ? 'Untagged' : 'ไม่ทราบช่องทาง', legacy: en ? 'Before tracking' : 'ก่อนเริ่มเก็บข้อมูล' };
  const rate = (n, total) => total ? `${n}/${total} (${Math.round(n * 100 / total)}%)` : '–';
  const titles = en ? {fish:'First catch', home:'Home visit', chef:'Chef'} : {fish:'ปลาตัวแรก', home:'เยี่ยมบ้าน', chef:'ชีวิตเชฟ'};
  const cards = list => list.map(r => {
    const key = r.key.replace(/_paid$/, ''), paid = r.key !== key;
    const name = names[key] + (paid ? en ? ' · Paid' : ' · โฆษณา' : '') + (r.clip ? ' · ' + titles[r.clip] : '');
    return `<div class="asCard"><b>${esc(name)} · ${r.n} ${en ? 'signups' : 'บัญชีใหม่'}</b>
      <div>D1 ${rate(r.d1, r.n1)} · D7 ${rate(r.d7, r.n7)}</div>
      <div>${en ? 'Redeemed a friend code' : 'ใช้โค้ดเพื่อนสำเร็จ'} ${r.referred}/${r.n}</div>
      <div>${en ? 'First week payers' : 'ผู้เติมในสัปดาห์แรก'} ${rate(r.payers, r.eligible)} · ${r.eligible ? '฿' + r.thb.toLocaleString('en-US') : '–'}</div></div>`;
  }).join('');
  const links = campaignChannels.map(key => `<div class="campaignLinks"><b>${names[key]}</b>
    ${B(en ? 'Copy post link' : 'คัดลอกลิงก์โพสต์', { fn: 'copyCampaign', key, paid: false })}
    ${B(en ? 'Copy ad link' : 'คัดลอกลิงก์โฆษณา', { fn: 'copyCampaign', key, paid: true })}</div>`).join('');
  return `<details class="campaignStats"><summary>📊 ${en ? 'Signup sources and links' : 'ช่องทางผู้สมัครและลิงก์โปรโมต'}</summary>
    <p>${en ? 'Signup link tags over 30 days. Exact D1/D7 use completed Thai days. First-week payments cover signup day through day +6 for mature accounts. A dash means no eligible accounts.' : 'แยกตามป้ายลิงก์ตอนสมัครใน 30 วัน นับ D1/D7 ตรงวันไทยที่จบแล้ว ยอดเติมนับวันสมัครถึงวันที่ +6 เฉพาะบัญชีที่ครบช่วงแล้ว ขีดหมายถึงยังไม่มีบัญชีที่วัดได้'}</p>
    <details><summary>🔗 ${en ? 'Copy links for each channel' : 'คัดลอกลิงก์แต่ละช่องทาง'}</summary>
      <select class="campaignClip" aria-label="${en ? 'Clip' : 'คลิป'}"><option value="">${en ? 'General link' : 'ลิงก์ทั่วไป'}</option>${campaignClips.map(k => `<option value="${k}">${titles[k]}</option>`).join('')}</select>
      ${links}</details>
    <details><summary>🎬 ${en ? 'Signups by clip' : 'ผู้สมัครแยกตามคลิป'}</summary>${cards(clips) || (en ? 'No signups yet' : 'ยังไม่มีผู้สมัคร')}</details>
    ${cards(rows) || (en ? 'No signups yet' : 'ยังไม่มีผู้สมัคร')}</details>`;
}
function aStatsHtml() {
  const S = aStats; if (!S) return '<h2>📊 วัดผล</h2><div class="sub">กำลังโหลด…</div>';
  const N = S.newN.length, last = a => a[N - 1] || 0, sum = a => a.reduce((t, v) => t + (v || 0), 0);
  const baht = v => '฿' + v.toLocaleString('en-US');
  const tile = (l, v, sub) => `<div class="asTile"><small>${l}</small><b>${v}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
  const retentionTile = (label, r) => tile(label, r?.eligible ? r.pct + '%' : '–',
    r?.eligible ? `${r.returned} จาก ${r.eligible} คน` : 'รอข้อมูลครบวัน');
  const tbl = `<details class="sub"><summary>ดูเป็นตาราง</summary><table class="asTbl"><tr><th>วัน</th><th>ใหม่</th><th>เข้าเล่น</th><th>D1</th><th>D7</th><th>รายได้</th></tr>${S.newN.map((_, i) => N - 1 - i).map(i => `<tr><td>${asDay(S.d0 + i)}</td><td>${S.newN[i]}</td><td>${S.active[i]}</td><td>${S.d1[i] ?? '–'}${S.d1[i] != null ? '%' : ''}</td><td>${S.d7[i] ?? '–'}${S.d7[i] != null ? '%' : ''}</td><td>${baht(S.thb[i])}</td></tr>`).join('')}</table></details>`;
  return `<h2>📊 วัดผล 30 วัน</h2><div class="sub">เริ่มเก็บวันที่เข้าเล่นละเอียดตั้งแต่อัปเดตนี้ ข้อมูลก่อนหน้านับได้แค่วันสมัครกับวันล่าสุดที่เข้า (กราฟเข้าเล่น/D1/D7 ย้อนหลังจึงต่ำกว่าจริง) · ไม่นับแอดมิน ${B('🔄 โหลดใหม่', { fn: 'god', op: 'stats' })}</div>
    <div class="asTiles">${tile('ผู้เล่นทั้งหมด', S.total.toLocaleString())}${tile('ออนไลน์ตอนนี้', S.online)}${tile('เข้าเล่นวันนี้', last(S.active))}${tile('ใหม่วันนี้', last(S.newN), `30 วัน: ${sum(S.newN)}`)}${retentionTile('กลับมาวันถัดไป (D1)', S.retention?.d1)}${retentionTile('กลับมาตรงวันที่ +7 (D7)', S.retention?.d7)}${tile('รายได้ 30 วัน', baht(sum(S.thb)), `วันนี้ ${baht(last(S.thb))}`)}</div>
    ${acquisitionHtml(S.acquisition, S.clipStats)}
    ${onlineBlock(S)}
    ${asChart(S, [{ name: 'ผู้เล่นใหม่', v: S.newN }], { title: '🆕 ผู้เล่นใหม่ต่อวัน', sub: 'สมัครใหม่วันละกี่คน' })}
    ${asChart(S, [{ name: 'เข้าเล่น', v: S.active }], { title: '👥 คนเข้าเล่นต่อวัน', sub: 'คนที่ออนไลน์อย่างน้อย 1 ครั้งในวันนั้น' })}
    ${asChart(S, [{ name: 'D1 กลับมาวันถัดไป', v: S.d1 }, { name: 'D7 ตรงวันที่ +7', v: S.d7 }], { type: 'line', max: 100, pct: 1, fmt: v => v + '%', title: '🔁 การกลับมาเล่น', sub: 'นับตรงวันตามเวลาไทย เฉพาะวันที่จบแล้ว · ยอดรวมถ่วงตามจำนวนผู้สมัคร' })}
    ${asChart(S, [{ name: 'รายได้', v: S.thb }], { title: '💎 รายได้จากการเติมเงินต่อวัน', sub: `จ่ายเงินแล้ว 30 วัน ${sum(S.payers)} คน-วัน (คนเดิมนับวันละครั้ง)`, fmt: baht })}
    ${asExtra(S)}
    ${asUse(S.use, S.wN)}
    ${asEco(S.eco)}
    ${tbl}`;
}
// 🧭 what people really did (last 7 days) and what quitters were doing just before they stopped
function asUse(U, wN) {
  if (!U) return '';
  const bar = (label, n, of, col, extra = '') => { const p = of ? Math.round(n / of * 100) : 0; return `<div class="asBar"><span>${esc(label)}</span><i><u style="width:${Math.min(100, p)}%;background:${col}"></u></i><b>${n}${extra}</b></div>`; };
  const low = u => wN >= 20 && u / wN < .05;   // used by under 5% of this week's players: a candidate to hide or merge
  const use = U.use.length ? U.use.map(([n, u, c]) => bar((low(u) ? '🔻 ' : '') + n, u, wN || U.use[0][1], low(u) ? '#f2a35c' : '#8fb3ff', ` คน · ${c.toLocaleString()} ครั้ง`)).join('') : '<div class="sub">เริ่มเก็บตั้งแต่อัปเดตนี้ รอข้อมูลสักวัน</div>';
  const q = rows => rows.map(([n, v]) => bar(n, v, U.quitN, '#f27b6b', U.quitN ? ` · ${Math.round(v / U.quitN * 100)}%` : '')).join('');
  return `<div class="secT">🧭 ระบบไหนมีคนใช้จริง (${U.days || 0} วันล่าสุด)</div><div class="sub">นับจากการกดใช้จริง · ตัวเลขแรก = จำนวนคน (เทียบกับคนที่เข้าเล่นใน 7 วัน) · ครั้ง = กดทั้งหมด</div>
    <details class="sub" open><summary>ดู ${U.use.length} อันดับ</summary>${use}</details>
    <div class="sub">🔻 = ใช้ไม่ถึง 5% ของคนที่เข้าเล่นสัปดาห์นี้ (ควรซ่อนหรือรวมกับอย่างอื่น) · ต้องมีคนเล่นอย่างน้อย 20 คนถึงจะตัดสิน</div>
    ${U.days >= 7 && U.zero?.length ? `<details class="sub"><summary>💤 ไม่มีใครใช้เลย 7 วัน: ${U.zero.length} อย่าง</summary>${U.zero.map(esc).join(' · ')}</details>` : U.zero ? `<div class="sub">💤 รายการ "ไม่มีใครใช้เลย" จะขึ้นเมื่อเก็บข้อมูลครบ 7 วัน (ตอนนี้ ${U.days || 0} วัน)</div>` : ''}
    <div class="secT">🚪 คนที่เลิกเล่น (หายไป 3 วันขึ้นไป ใน 30 วัน): ${U.quitN} คน</div>
    ${U.quitN ? `<div class="sub">ทำอะไรเป็นอย่างสุดท้ายก่อนหาย (เริ่มเก็บตั้งแต่อัปเดตนี้ คนเก่าจะขึ้นเป็น ?)</div>${q(U.quitLast)}
    <div class="sub" style="margin-top:6px">เล่นไปกี่วันก่อนเลิก</div>${q(U.quitDays)}
    <div class="sub" style="margin-top:6px">เล่นไปนานแค่ไหนรวม</div>${q(U.quitMin)}
    <div class="sub" style="margin-top:6px">เลเวลตอนเลิก</div>${q(U.quitLv)}` : ''}`;
}
// 💰 money in / out of town (last 7 real days)
function asEco(E) {
  if (!E?.days?.length) return '';
  const max = Math.max(1, ...E.days.flatMap(d => [d.in, d.out]));
  const bar = (label, v, of, col, extra = '') => `<div class="asBar"><span>${esc(label)}</span><i><u style="width:${Math.round(v / of * 100)}%;background:${col}"></u></i><b>${money(v)}${extra}</b></div>`;
  const days = E.days.slice(-7).map(d => `<div class="sub" style="margin-top:6px">${d.k.slice(5)} · สุทธิ <b style="color:${d.in - d.out >= 0 ? 'var(--ok)' : 'var(--bad)'}">${d.in - d.out >= 0 ? '+' : ''}${money(d.in - d.out)}</b>${d.sup != null ? ` · เงินทั้งเมือง ${money(d.sup)}` : ''}</div>${bar('เข้า', d.in, max, '#7fd38a')}${bar('ออก', d.out, max, '#f27b6b')}`).join('');
  const list = (rows, col) => rows.length ? rows.map(([n, v]) => bar(n, v, rows[0][1], col)).join('') : '<div class="sub">ยังไม่มีข้อมูล</div>';
  const car = E.car.length ? E.car.map(([n, v, k, mn]) => bar(n, v, E.car[0][1], '#8fb3ff') + (k ? `<div class="sub" style="margin:-2px 0 4px;text-align:right">${k} คน · เฉลี่ย ${money(Math.round(v / k / 7))}/คน/วัน${mn ? ` · ⏱️ ${money(Math.round(v / mn))}/นาทีที่เล่น` : ''}</div>` : '')).join('') : '<div class="sub">ยังไม่มีข้อมูล</div>';
  return `<div class="secT">💰 เงินเข้า/ออกเมือง (รายวัน)</div><div class="sub">นับทุกบรรทัดในสมุดบัญชีผู้เล่น (ไม่รวมแอดมิน) · ซื้อขายกันเองนับทั้งสองฝั่งจึงหักล้างกันในยอดสุทธิ · "เงินทั้งเมือง" = เงินสด+ธนาคาร ตอนที่เปิดหน้านี้</div>${days}
    <div class="secT">⬆️ เงินเข้ามาจากไหน (7 วัน)</div>${list(E.src, '#7fd38a')}
    <div class="secT">⬇️ เงินออกไปทางไหน (7 วัน)</div>${list(E.sink, '#f27b6b')}
    <div class="secT">👷 รายได้จากงานแยกอาชีพ (7 วัน)</div><div class="sub">คน = เข้าเล่นใน 7 วันที่มีอาชีพนี้ตอนนี้</div>${car}`;
}
// 📊 newcomer drop-off, which systems get used, play time (bars: plain HTML, no chart library)
function asExtra(S) {
  if (S.nbStep == null) return '';
  const bar = (label, n, of, col) => { const p = of ? Math.round(n / of * 100) : 0; return `<div class="asBar"><span>${esc(label)}</span><i><u style="width:${p}%;background:${col}"></u></i><b>${n} · ${p}%</b></div>`; };
  const nb = S.nbN ? [bar('สมัครแล้ว', S.nbN, S.nbN, '#8fb3ff'), ...S.nbName.map((t, i) => bar(`${i + 1}. ${t.split(' (')[0]}`, S.nbStep[i], S.nbN, '#7fd38a')), bar('🎉 ครบทุกข้อ', S.nbDone, S.nbN, '#ffd34d')].join('') : '<div class="sub">ยังไม่มีผู้เล่นใหม่ใน 30 วัน</div>';
  const ft = S.wN ? S.feat.map(([n, v]) => bar(n, v, S.wN, '#f2a35c')).join('') : '<div class="sub">ยังไม่มีข้อมูล</div>';
  const ten = S.firstTen;
  const stages = ['ยังไม่เหวี่ยงเบ็ด', 'เหวี่ยงแล้ว', 'ปลากินเบ็ด', 'ตวัดติด', 'จับปลาได้', 'ขายปลาแล้ว'];
  const fishing = ten ? `<div class="secT">🎣 10 นาทีแรกหลังสมัคร · ${ten.n} คน</div>
    <div class="sub">เฉพาะบัญชีใหม่หลังเริ่มแยกยอดขายปลาจากสินค้าอื่น ย้อนหลัง 30 วัน รอครบ 10 นาที นับขั้นที่ไปได้ไกลที่สุดคนละหนึ่งครั้ง</div>
    ${ten.n ? stages.map((label, i) => bar(label, ten.counts[i], ten.n, '#65b4da')).join('') +
    `<div class="sub">เคยแตะก่อนปลากินเบ็ด ${ten.early} คน (นับซ้ำกับขั้นด้านบนได้)</div>` : ''}` : '';
  return `${fishing}<div class="secT">🌱 ผู้เล่นใหม่ติดอยู่ตรงไหน (คนที่ได้ภารกิจมือใหม่: ${S.nbN} คน)</div><div class="sub">แต่ละข้อทำข้ามลำดับได้ · สมัครใน 30 วันทั้งหมด ${S.allN ?? S.nbN} คน พบการเล่นวันเดียว <b>${S.once}</b> คน (${(S.allN ?? S.nbN) ? Math.round(S.once / (S.allN ?? S.nbN) * 100) : 0}%)</div>${nb}
    ${S.ftue?.n ? `<div class="secT">🧭 มือใหม่รุ่นใหม่ (v2) ทีละขั้น: ${S.ftue.n} คน</div><div class="sub">กลับมาวันที่ 2 ขึ้นไป <b>${S.ftue.back}</b> คน (${Math.round(S.ftue.back / S.ftue.n * 100)}%)</div>${S.ftue.rows.map(([l, n]) => bar(l, n, S.ftue.n, '#9b86e0')).join('')}` : ''}
    ${S.next?.n ? asNext(S.next, bar) : ''}
    <div class="secT">🧭 ระบบไหนมีคนใช้ (คนที่เล่นใน 7 วัน: ${S.wN} คน)</div>${ft}
    <div class="secT">⏱️ เวลาเล่น</div><div class="sub">เข้าเล่นเฉลี่ย (ค่ากลาง) <b>${S.daysMed}</b> วันต่อคน · เวลาเล่นสะสม (ค่ากลาง) <b>${S.playMed}</b> นาที${S.playN ? ` จาก ${S.playN} คน` : ''} (เริ่มนับตั้งแต่อัปเดตนี้)</div>`;
}
// 🪧 the three signs for newcomers (server/nextgoal.js stats)
const asNext = (N, bar) => `<div class="secT">🪧 ป้าย 3 ทางของผู้เล่นใหม่: ${N.n} คน</div>${bar('เลือกป้ายเองอย่างน้อย 1 ครั้ง', N.pick, N.n, '#8fb3ff')}${bar('ทำเสร็จอย่างน้อย 1 อย่าง', N.one, N.n, '#7fd38a')}${bar('ทำเสร็จครบ 4 อย่าง', N.four, N.n, '#ffd34d')}${bar('ปิดป้ายในตั้งค่า', N.off, N.n, '#e58f8f')}
    <div class="sub">ป้ายขึ้นเอง <b>${N.pop}</b> ครั้ง · กด ✕ <b>${N.x}</b> · ปล่อยให้พับเอง <b>${N.idle}</b> (กด ✕ เกินครึ่ง = เลิกขึ้นเองทั้งเมือง)</div>
    <div class="sub">เลือกทาง: ใกล้สุด <b>${N.lanes[0]}</b> · เงินเยอะสุด <b>${N.lanes[1]}</b> · ของใหม่ <b>${N.lanes[2]}</b></div>
    ${N.top.length ? `<div class="sub">ทำเสร็จบ่อยสุด: ${N.top.map(([t, n]) => `${esc(t)} <b>${n}</b>`).join(' · ')}</div>` : ''}`;
// 🎰 casino panels: the cashier (rules + today's tally) and four games. Results come from the server; the client only animates.
let czBetV = 100, czLast = {}, czAnim = 0;
const CZ_ICON = { cherry: 'ci_cherry', lemon: 'ci_lemon', bell: 'ci_bell', bar: 'ci_bar', seven: 'ci_seven', diamond: 'ci_diamond', star: 'ci_star' };
const DICE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'], CARD = c => ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][c] || '?';
function czMsg(m) {
  czLast[m.g] = m; if (m.g === 'bj') { if (m.bj?.done) FX.play(m.bj.win > m.bj.bet ? 'levelup' : m.bj.win ? 'click' : 'chime'); return refreshPanel(true); }
  czAnim = performance.now() + (m.g === 'roul' ? 1600 : 1000); FX.play('click');
  const iv = setInterval(() => { refreshPanel(true); if (performance.now() > czAnim) { clearInterval(iv); FX.play(m.win > m.bet ? 'levelup' : m.win ? 'click' : 'chime'); if (m.win) toast(`🎉 ได้ ${money(m.win)}!`, '🎰'); refreshPanel(true); } }, 90);
}
function czBets() {
  const C = G.casino; return `<div class="czBets">${[10, 50, 100, 500, 1000, 5000].filter(v => v >= C.min && v <= C.max).map(v => B(money(v), { fn: 'czBet', v }, czBetV === v ? 'primary' : me.money < v ? 'czPoor' : '')).join('')}</div>${me.money < czBetV ? `<div class="sub" style="text-align:center">💵 คาสิโนใช้เงินสดเท่านั้น · มีเงินสด ${money(me.money)} · ถอนจากธนาคารก่อนนะ</div>` : ''}<div class="czOwn"><input id="czOwn" type="number" inputmode="numeric" min="${C.min}" max="${C.max}" placeholder="ใส่จำนวนเอง ${money(C.min)}–${money(C.max)}">${B('ตั้งเดิมพัน', { fn: 'czOwn' })}</div>`;   // 🐞 bug report 18 Dec: "can only pick 100" → type any amount too   // 🐞 bets above your cash were greyed out with no reason (bug report 15 Dec): tap tells why
}
function czHtml(k, st) {
  const C = G.casino, net = me.czNet || 0, spin = performance.now() < czAnim, L = czLast[k];
  const tally = `<div class="sub">เงินในมือ <b>${money(me.money)}</b> · วันนี้${net >= 0 ? 'ได้' : 'เสีย'} <b style="color:${net >= 0 ? 'var(--ok)' : 'var(--bad)'}">${money(Math.abs(net))}</b> (เสียได้ไม่เกิน ${money(C.dayLoss)}/วัน)</div>`;
  if (k === 'casino') {
    const go = (id, l) => B(l, { fn: 'czGo', st: id }, 'primary');
    return `<h2>🎰 คาสิโน Lifetown</h2>${tally}<div class="jobbox">เล่นด้วยเงินในเกมเท่านั้น (ไม่ใช้เพชร ไม่แลกเป็นเงินจริง) · แทงครั้งละ ${money(C.min)}–${money(C.max)} · ได้เกิน ${money(C.announce)} ประกาศทั้งเมือง!</div>
      <div class="grid2">${go('cz_slots', '🎰 สล็อต')}${go('cz_hilot', '🎲 ไฮโล')}${go('cz_roul', '🎡 รูเล็ต')}${go('cz_bjt', '🃏 แบล็กแจ็ก')}</div>
      <div class="sub" style="margin-top:8px">เดินไปที่โต๊ะ/ตู้แล้วกดปุ่มใช้งานก็เล่นได้เหมือนกัน · เล่นแต่พอดี เจ้ามือได้เปรียบเสมอนะ 😉</div>`;
  }
  if (k === 'slot') {
    const r = spin ? [0, 1, 2].map(() => C.sym[Math.floor(Math.random() * C.sym.length)][0]) : L?.r || ['seven', 'seven', 'seven'];
    const res = !spin && L ? (L.win ? `<div class="czWin">🎉 ${L.mul}x · ได้ ${money(L.win)}</div>` : '<div class="czLose">ไม่เข้า ลองอีกที!</div>') : '<div class="czLose">&nbsp;</div>';
    const pays = Object.entries(C.P3).reverse().map(([k3, v]) => `<span><canvas class="fspr" data-spr="${CZ_ICON[k3]}" width="18" height="18"></canvas>x3 = ${v}x · x2 = ${C.P2[k3]}x</span>`).join('');
    return `<h2>🎰 สล็อตแมชชีน</h2>${tally}<div class="czReels">${r.map(x => `<div><canvas class="fspr" data-spr="${CZ_ICON[x]}" width="64" height="64"></canvas></div>`).join('')}</div>${res}
      ${czBets()}${B(spin ? '⏳ กำลังหมุน...' : `🎰 หมุน (${money(czBetV)})`, { t: 'act', st, a: 'spin', bet: czBetV }, 'primary big', spin || me.money < czBetV)}
      <details class="sub"><summary>อัตราจ่าย (คิดจากเงินที่แทง)</summary><div class="czPays">${pays}</div><small>สองช่องแรกเหมือนกัน = x2 · สามช่องเหมือนกัน = x3</small></details>`;
  }
  if (k === 'hilo') {
    const d = spin ? [1, 2, 3].map(() => 1 + Math.floor(Math.random() * 6)) : L?.d || [6, 6, 6], sum = d.reduce((t, x) => t + x, 0);
    const res = !spin && L ? (L.win ? `<div class="czWin">🎉 ${L.sum} แต้ม · ได้ ${money(L.win)}</div>` : `<div class="czLose">${L.sum} แต้ม${L.d[0] === L.d[1] && L.d[1] === L.d[2] ? ' (ตอง!)' : ''} · ไม่เข้า</div>`) : '<div class="czLose">&nbsp;</div>';
    const P = (pick, l) => B(l, { t: 'act', st, a: 'roll', bet: czBetV, pick }, '', spin || me.money < czBetV);
    return `<h2>🎲 ไฮโล</h2>${tally}<div class="czDice">${d.map(x => `<span>${DICE[x]}</span>`).join('')}</div>${spin ? '<div class="czLose">เขย่า...</div>' : res}${czBets()}
      <div class="grid2">${P('hi', `⬆️ สูง 11–17 (x${C.hilo.hl})`)}${P('lo', `⬇️ ต่ำ 4–10 (x${C.hilo.hl})`)}${P('eleven', `🎯 11 ไฮโล (x${C.hilo.eleven})`)}${P('triple', `🔥 ตอง (x${C.hilo.triple})`)}</div>
      <div class="czNums">${[1, 2, 3, 4, 5, 6].map(n => P('n' + n, `${DICE[n]} ${n}`)).join('')}</div><div class="sub">ทายเลข: ออก 1 ลูก x2 · 2 ลูก x3 · 3 ลูก x4 · ออกตองแทงสูง/ต่ำเสีย</div>`;
  }
  if (k === 'roul') {
    const n = spin ? Math.floor(Math.random() * 37) : L?.n ?? 0, red = C.red.includes(n);
    const res = !spin && L ? (L.win ? `<div class="czWin">🎉 ออก ${L.n} · ได้ ${money(L.win)}</div>` : `<div class="czLose">ออก ${L.n} · ไม่เข้า</div>`) : '<div class="czLose">&nbsp;</div>';
    const P = (pick, l, c = '') => B(l, { t: 'act', st, a: 'spin', bet: czBetV, pick: String(pick) }, c, spin || me.money < czBetV);
    return `<h2>🎡 รูเล็ต</h2>${tally}<div class="czBall ${n === 0 ? 'g' : red ? 'r' : 'b'}">${n}</div>${spin ? '<div class="czLose">ลูกกำลังหมุน...</div>' : res}${czBets()}
      <div class="grid2">${P('red', '🔴 แดง (x2)')}${P('black', '⚫ ดำ (x2)')}${P('odd', 'คี่ (x2)')}${P('even', 'คู่ (x2)')}${P('low', '1–18 (x2)')}${P('high', '19–36 (x2)')}</div>
      <details class="prefGroup"><summary>แทงเลขเดี่ยว (x36)</summary><div class="czGrid">${Array.from({ length: 37 }, (_, i) => P(i, i, i === 0 ? 'czG' : C.red.includes(i) ? 'czR' : 'czK')).join('')}</div></details>`;
  }
  if (k === 'bj') {
    const b = L?.bj, hand = (cs, v, lab) => `<div class="czHand"><small>${lab}${v != null ? ` · ${v} แต้ม` : ''}</small><div>${cs.map((c, i) => c ? `<span class="czCard ${(c + i) % 2 ? 'r' : ''}">${CARD(c)}${'♠♥♦♣'[(c + i) % 4]}</span>` : '<span class="czCard back">🂠</span>').join('')}</div></div>`;
    const R = { bj: '🎉 แบล็กแจ็ก! (x2.5)', win: '🎉 ชนะ!', push: '🤝 เสมอ ได้เงินคืน', lose: '😢 เจ้ามือชนะ', bust: '💥 เกิน 21 แพ้' };
    let body = '';
    if (b) body = hand(b.d, b.dv, '🧑‍💼 เจ้ามือ') + hand(b.p, b.pv, '🙋 คุณ') + (b.done ? `<div class="${b.win > 0 ? 'czWin' : 'czLose'}">${R[b.res] || ''}${b.win ? ` · ได้ ${money(b.win)}` : ''}</div>` : '');
    const acts = b && !b.done ? `<div class="grid2">${B('➕ จั่ว', { t: 'act', st, a: 'hit' }, 'primary')}${B('✋ พอ', { t: 'act', st, a: 'stand' }, 'good')}${b.p.length === 2 ? B(`💰 ดับเบิล (+${money(b.bet)})`, { t: 'act', st, a: 'double' }, '', me.money < b.bet) : ''}</div>`
      : `${czBets()}${B(`🃏 แจกไพ่ (${money(czBetV)})`, { t: 'act', st, a: 'deal', bet: czBetV }, 'primary big', me.money < czBetV)}`;
    return `<h2>🃏 แบล็กแจ็ก</h2>${tally}${body || '<div class="sub">ได้แต้มใกล้ 21 ที่สุดโดยไม่เกิน ชนะเจ้ามือได้ x2 · ไพ่ 2 ใบแรกได้ 21 (แบล็กแจ็ก) x2.5 · เจ้ามือจั่วจนถึง 17</div>'}${acts}`;
  }
  return '';
}
// 🎄 Christmas limited items: the showcase in the square (a reindeer in front of the sleigh), its panel, and a once-a-day popup
const XMAS_DEER = { id: 'reindeer', x: 53.4, y: 23.7, hop: -1e9, hopDur: 1, big: 1, moving: false, view: 'side', flip: true, owner: 0 };
function xmasSign(X, Y, t) {   // 🎄 a sign over the showcase: players did not know it is for sale here
  const cx = (XMAS_DEER.x + 1.4) * TS + X, cy = (XMAS_DEER.y - 2.3) * TS + Y + Math.sin(t / 400) * TS * .06, fs = Math.max(11, Math.round(TS * .3)), tx = '🎄 ขายที่นี่! เดินมาแตะซื้อได้เลย';
  ctx.save(); ctx.font = `600 ${fs}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(tx).width + fs * 1.4, h = fs * 1.9;
  ctx.fillStyle = '#c62f2f'; ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - fs * .4, cy + h / 2); ctx.lineTo(cx, cy + h / 2 + fs * .5); ctx.lineTo(cx + fs * .4, cy + h / 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(tx, cx, cy + 1); ctx.restore();
}
const xmasLeft = () => Math.max(0, Math.ceil(((G?.xmasEnd || 0) - Date.now() - clockOff) / 864e5));
function xmasHtml() {
  const left = xmasLeft(); if (!left) return '<h2>🎄 ของรุ่นจำกัดคริสต์มาส</h2><div class="sub">หมดเขตขายแล้ว แล้วพบกันใหม่เทศกาลหน้า!</div>';
  const pt = G.pets.reindeer, v = G.shop.vehicles.sleigh, hasP = (me.pets || []).includes('reindeer'), hasV = (me.vehicles || []).includes('sleigh');
  const sh = G.stations.find(x => x.id === 'xmas_show'), near = sh && areaOf(me.x, me.y)?.id === sh.area && Math.hypot(me.x - sh.x, me.y - sh.y) < sh.r + .8;
  const card = (cv, name, gem, has, go) => `<div class="look fcard ${has ? 'on' : ''}">${cv}<small>${name}</small><em>💎${gem}</em>${has ? '<span class="tag">มีแล้ว ✓</span>' : near ? B(`💎${gem} ซื้อเลย`, { t: 'act', st: 'xmas_show', a: 'buy', ...go }, 'primary', !me.gemInf && (me.gems || 0) < gem) : B('📍 พาไปซื้อที่มุมโชว์', { fn: 'xmasGo', key: 'xmas_show' }, 'primary')}</div>`;
  return `<h2>🎄 ของรุ่นจำกัดคริสต์มาส</h2><div class="jobbox" style="text-align:center">⏰ ขายถึง <b>31 ธ.ค.</b> เท่านั้น · เหลืออีก <b>${left} วัน</b><br><small>หลังจากนั้นเลิกขายถาวร (คนที่ซื้อไปแล้วได้เก็บไว้ตลอด)</small></div>
    <div class="looks rshop">${card(`<canvas data-pet="reindeer" width="84" height="84"></canvas>`, `${pt.icon} ${esc(pt.name)}`, pt.gem, hasP, { pet: 'reindeer' })}${card(`<canvas class="vfit" data-spr="w_sleigh_s" width="150" height="84"></canvas>`, `${v.icon} ${esc(v.name)} · ไม่ต้องมีใบขับขี่`, v.gem, hasV, { v: 'sleigh' })}</div>
    <div class="sub">💡 ใส่ 🎅 ชุดซานต้า (ของขวัญปีใหม่ในจดหมาย) ขี่รถเลื่อน จูงเรนเดียร์ ครบชุดเท่สุดในเมือง!${(me.gems || 0) < pt.gem ? ' · เพชรไม่พอ? 💳 บัตรรายเดือนคุ้มสุด' : ''}</div>`;
}
setTimeout(function xmasDaily() {
  setTimeout(xmasDaily, 30000);
  if (!me || !G || tutPending || nbActive() || ngOn() && me.nx.k < 4 || obPopupBlocked() || hgIn() || !xmasLeft()) return;
  if ((me.pets || []).includes('reindeer') && (me.vehicles || []).includes('sleigh')) return;
  const d = new Date(Date.now() + clockOff + 7 * 3600e3).toISOString().slice(0, 10);
  try { if (localStorage.getItem('ltXmasDay') === d || autoPop) return; localStorage.setItem('ltXmasDay', d); } catch { return; }   // something else already popped up: try again next visit
  autoPop = 1;
  FX.play('chime'); openPanel({ kind: 'xmasshow' });
}, 12000);
// 🕹️ game centre panels: the prize counter (tickets -> plush toys, the toy collection), the arcade machines and the claw machine
function arcHtml(k, st) {
  mgLoad();
  const A = G.arcade, tix = me.tix || 0, got = me.pyd || [];
  if (k === 'arcade') {
    const rows = Object.entries(A.prizes).map(([id, c]) => `<div class="row"><div class="ic">${itemIco(id, 44, 38)}</div><div class="grow"><b>${esc(G.items[id].name)}</b>${got.includes(id) ? ' <small>✔ เคยได้</small>' : ''}<br><small>🎟️ ${c} ตั๋ว</small></div>${B('แลก', { t: 'act', st, a: 'buy', id }, 'good', tix < c)}</div>`).join('');
    return `<h2>🎟️ เคาน์เตอร์แลกรางวัล</h2><div class="sub">ตั๋วของคุณ <b>🎟️ ${tix}</b> · เล่นตู้เกม (ครั้งละ ${money(20)}) ได้ตั๋วตามคะแนน แล้วเอามาแลกตุ๊กตา<br>🧸 สะสมตุ๊กตาครบ 9 ตัว (${got.length}/9) รับ 💎${A.setGems}${me.pydSet ? '' : ''}</div><div class="list">${rows}</div>`;
  }
  if (k === 'claw') {
    const C = A.claw;
    return `<h2>🧸 ตู้คีบตุ๊กตา</h2><div class="sub">ก้ามคีบจะเลื่อนไปมา กดปล่อยตอนอยู่เหนือตุ๊กตา · ถ้าก้ามจับแน่นก็ได้ตุ๊กตาไปเลย!<br>มีลุ้น 🏅 ตุ๊กตาหมีทองคำ (หายากมาก) · สะสมแล้ว ${got.length}/9</div>
      <div class="czPays">${Object.keys(A.prizes).map(id => `<span>${itemIco(id, 34, 30)}</span>`).join('')}</div>${B(`🕹️ หยอดเหรียญ (${money(C.price)})`, { t: 'act', st, a: 'start' }, 'primary big', me.money < C.price)}`;
  }
  const g = A.games[STN(st)?.k]; if (!g) return '';
  const how = { hoop: 'เข็มพลังจะวิ่งไปมา กดตอนอยู่ในช่องเขียวเพื่อชู้ตลงห่วง · 6 ลูก', mole: 'ตัวตุ่นโผล่จากรู แตะให้ทันก่อนมันมุดหนี · 15 วินาที',
    dance: 'ลูกศรเลื่อนลงมา แตะช่องของลูกศรนั้นตอนถึงเส้นเรืองแสง · 20 วินาที', race: 'แตะซ้าย/ขวาเพื่อเปลี่ยนเลน หลบรถคันอื่น ยิ่งหลบได้มากยิ่งได้ตั๋วเยอะ · ชนแล้วจบ',
    hockey: 'ลากไม้ตีรับลูกพัคไม่ให้ผ่านไปได้ · พลาด 3 ครั้งจบเกม' }[STN(st).k];
  return `<h2>${g.icon} ${esc(g.name)}</h2><div class="sub">🕹️ เกมเซ็นเตอร์ · เล่นครั้งละ ${money(g.price)}<br>${how}<br>🎟️ ได้ตั๋วตามคะแนน เอาไปแลกตุ๊กตาที่เคาน์เตอร์ · ตอนนี้มี 🎟️ ${me.tix || 0}</div>
    ${B(`🎮 เล่นเลย (${money(g.price)})`, { t: 'act', st, a: 'start' }, 'primary big', me.money < g.price)}`;
}
// 🍸 the night bar: the counter (drinks, the police button in a fight, the bartender's mini-game) and the karaoke stage
function barHtml(k, st) {
  const B0 = G.bar, v = me.bar || {}, n0 = Date.now() + clockOff, dk = me.dk || 0;
  const meter = `<div class="sub">🥴 ความเมา <span class="dgbar" style="display:inline-block;width:110px;height:8px;border-radius:4px;background:#0002;vertical-align:middle;overflow:hidden"><span style="display:block;height:100%;width:${Math.min(100, dk)}%;background:${dk >= B0.drunk ? '#e05555' : dk >= B0.tipsy ? '#f0a030' : '#3bb36b'}"></span></span> ${dk >= B0.brawl ? 'เมาหนักมาก!' : dk >= B0.drunk ? 'เดินเซแล้ว' : dk >= B0.tipsy ? 'กรึ่มๆ' : 'ยังไม่เมา'}</div>`;
  if (k === 'bstage') {
    const sg = v.sg && v.sg.until > n0 ? v.sg : null, left = sg ? Math.ceil((sg.until - n0) / 1000) : 0;
    if (sg) return `<h2>🎤 เวทีคาราโอเกะ</h2><div class="jobbox">🎶 <b>${esc(sg.n)}</b> กำลังร้องเพลง <b>"${esc(sg.song)}"</b><br><small>เหลืออีก ${left} วินาที · ได้ทิปแล้ว ${money(sg.tips)}</small></div>
      ${sg.id === myId ? '<div class="sub">ร้องให้สุดเสียงเลย! คนในบาร์ให้ทิปคุณได้ 🎶</div>' : `<div class="sub">ชอบไหม? ให้ทิปนักร้องเลย</div><div class="grid2">${B0.tips.map(a => B(`💵 ทิป ${money(a)}`, { t: 'act', st, a: 'tip', amt: a }, 'good', me.money < a)).join('')}</div>`}`;
    return `<h2>🎤 เวทีคาราโอเกะ</h2><div class="sub">ขึ้นร้องเพลงได้ครั้งละ ${B0.sing} วินาที ความสุขเพิ่ม (กรึ่มๆ ร้องมันกว่า!) · คนในบาร์ให้ทิปได้ · เลือกเพลง:</div>
      <div class="list">${B0.songs.map((x, i) => itemRowRaw('🎵', esc(x), '', B('🎤 ร้อง', { t: 'act', st, a: 'sing', i }, 'primary'))).join('')}</div>`;
  }
  const br = v.br && v.br.until > n0 ? v.br : null;
  const fight = br ? `<div class="jobbox">🚨 <b>${esc(br.n)}</b> เมาอาละวาดอยู่ในบาร์!${job('police') ? `<div style="margin-top:6px">${B('🚓 ระงับเหตุ', { t: 'act', st, a: 'calm' }, 'primary big')}</div>` : '<br><small>แจ้งตำรวจแล้ว รอเจ้าหน้าที่มาระงับเหตุ</small>'}</div>` : '';
  const mix = job('bartender') ? jgBox('mix', 'ดูออเดอร์ แล้วหยิบส่วนผสมตามสูตรให้ถูกลำดับ') : '';
  const rows = Object.entries(B0.drinks).map(([id, d]) => itemRowRaw(d.icon, esc(d.name), `${money(d.price)}${d.health ? ` · ❤️${d.health}` : ''}${d.drunk > 0 ? ` · 🥴+${d.drunk}` : ' · ช่วยสร่างเมา'}`, B('สั่ง', { t: 'act', st, a: 'drink', id }, 'good', me.money < d.price))).join('');
  return `${fight}${mix}<h2>🍸 บาร์ชิลล์ราตรี</h2><div class="sub">${hoursTxt('bar')} · แอลกอฮอล์ลดสุขภาพนิดหน่อย · เมามากจะเดินเซ และอาจหาเรื่องคนอื่นจนตำรวจมา! · น้ำเปล่า/กาแฟดำช่วยสร่างเมา</div>${meter}<div class="list">${rows}</div>`;
}
// 📕 the developer's story (public/story.html), a flip book shown over the game; it posts {story:'close'} to close
function storyOpen() {
  if ($('#storyBox')) return; closePanel(); FX.play('click');
  const el = document.createElement('div'); el.id = 'storyBox';
  el.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#2a1d16';
  el.innerHTML = '<iframe src="story.html?game=1" title="เรื่องเล่าคนทำเกม" style="border:0;width:100%;height:100%;display:block"></iframe>';
  document.body.appendChild(el);
  const close = e => { if (e.data?.story === 'close') { el.remove(); removeEventListener('message', close); } };
  addEventListener('message', close);
}
// 🐠 the home tank: put fish from the bag in (they swim there for visitors and add comfort), take them back out
function aqBox() {
  const n = me.aqSlots || 0, aq = me.aq || [], cf = [0, 0, 1, 2, 3, 5];
  if (!n) return `<div class="secT" style="margin-top:10px">🐠 ตู้ปลาที่บ้าน</div><div class="sub">ซื้อ 🐠 ตู้ปลา (4 ช่อง) หรือตู้ปลาพร้อมฐาน (6 ช่อง) ที่ร้านเฟอร์นิเจอร์ แล้วเอาปลามาเลี้ยงโชว์เพื่อนได้ · ปลาหายากเพิ่มความสบายบ้าน</div>`;
  const inTank = aq.map((id, i) => itemRow(id, B('เอาออก', { t: 'aq', op: 'take', i }), i >= n ? 'ตู้ไม่พอ (ไม่โชว์)' : cf[G.items[id]?.rar || 1] ? `ความสบาย +${cf[G.items[id].rar]}` : '')).join('');
  const bag = Object.entries(me.inv).filter(([id, q]) => q > 0 && G.items[id]?.kind === 'fish').sort((a, b) => G.items[b[0]].base - G.items[a[0]].base)
    .map(([id, q]) => itemRow(id, B('ใส่ตู้', { t: 'aq', op: 'put', item: id }, 'good', aq.length >= n), `มี ${q}${cf[G.items[id].rar || 1] ? ` · ความสบาย +${cf[G.items[id].rar]}` : ''}`)).join('');
  return `<div class="secT" style="margin-top:10px">🐠 ตู้ปลาที่บ้าน ${Math.min(aq.length, n)}/${n}</div><div class="sub">ปลาในตู้ว่ายโชว์ในบ้าน · ปลาไม่ธรรมดาขึ้นไปเพิ่มความสบาย (รวมสูงสุด +10 เกินเพดานเฟอร์นิเจอร์ได้)</div>
    ${inTank ? `<div class="list">${inTank}</div>` : ''}${bag ? `<details class="sub"><summary><b>➕ เลือกปลาจากกระเป๋าใส่ตู้</b></summary><div class="list">${bag}</div></details>` : ''}`;
}
// 📖 collection goals under the fish book: tick off species counts and full sets for gems
function fishGoals(all, dex) {
  const got = all.filter(([id]) => dex[id]).length, claimed = me.fcol || [];
  return (G.fishCol || []).map(g => {
    const set = g.n ? null : all.filter(([, it]) => g.temple ? it.temple : it.rar === g.rar), have = g.n ? got : set.filter(([id]) => dex[id]).length, need = g.n || set.length, done = have >= need, own = claimed.includes(g.id);
    return itemRowRaw(own ? '✅' : done ? '🎁' : '📖', esc(g.name), `${Math.min(have, need)}/${need} · รางวัล 💎${g.gems}`, own ? '<span class="tag">รับแล้ว</span>' : B(done ? `รับ 💎${g.gems}` : 'ยังไม่ครบ', { t: 'fishcol', id: g.id }, done ? 'primary' : '', !done));
  }).join('');
}
// 🙏 merit: at the temple pond, let fish go for luck; anywhere else just show how long the blessing lasts
function meritBox(s, st, open) {
  const left = Math.max(0, Math.ceil(((me.merit || 0) - (Date.now() + clockOff)) / 60e3));
  const on = left ? `<div class="jobbox">🙏 <b>บุญหนุนนำ</b> โชคปลาหายาก x1.3 · ขยะน้อยลง · เหลืออีก ${left} นาที</div>` : '';
  if (s.pool !== 'temple') return on;
  const fish = Object.entries(me.inv).filter(([id, q]) => q > 0 && G.items[id]?.kind === 'fish').sort((a, b) => G.items[a[0]].base - G.items[b[0]].base);
  const rows = fish.map(([id, q]) => { const mins = Math.min(60, Math.max(2, Math.round(G.items[id].base / 10))); return itemRow(id, B(`🙏 ปล่อย (+${mins} น.)`, { t: 'act', st, a: 'release', item: id }, 'good'), `มี ${q}`); }).join('');
  return `${on}<details class="sub" style="margin:8px 0" ${open ? 'open' : ''}><summary><b>🙏 ปล่อยปลาทำบุญ</b> · ปลายิ่งแพงยิ่งได้บุญนาน (สูงสุด 3 ชม.)</summary>${rows ? `<div class="list">${rows}</div>` : 'ยังไม่มีปลาในกระเป๋า'}</details>`;
}
// rods: the shop list at the fishing club (st) or the bag list (no st): stats, buy, hold
function rodRows(st) {
  const have = me.rods || [];
  return G.rodOrder.filter(k => st || have.includes(k)).map(k => {
    const r = G.rods[k], own = have.includes(k), on = me.rodEq === k;
    const stats = `กรอบเขียว ${Math.round((r.bar || .25) * 100)}% · โชคปลาหายาก x${r.luck} · ขยะ ${Math.round(r.junk * 100)}%`;
    const btn = own ? B(on ? 'ถืออยู่ ✓' : 'ถือเบ็ดนี้', { t: 'rod', id: k }, on ? 'primary' : 'good', on) : B(money(r.price), { t: 'act', st, a: 'rod', rod: k }, 'good', me.money < r.price);
    return itemRowRaw(rodIco(k, 44), `${!own && !have.length && k === G.rodOrder[0] ? '<i class="rib">แนะนำ</i>' : ''}${esc(r.name)}${on ? ' <span class="tag">ในมือ</span>' : ''}`, `${esc(r.desc)} · ${stats}`, btn);
  }).join('') || '<div class="sub">ยังไม่มีเบ็ด · ซื้อได้กับน้าเล็กที่สมาคมประมง</div>';
}
// fishing anywhere: standing at the water's edge with a rod makes a fishing spot right where you are
function waterPoolAt(x, y) {
  let best = null, bd = 1.7;
  for (let j = Math.floor(y) - 2; j <= Math.floor(y) + 2; j++) for (let i = Math.floor(x) - 2; i <= Math.floor(x) + 2; i++) {
    if (tileAt(i, j) !== 'w') continue;
    const d = Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - y, 0, y - j - 1));
    if (d < bd) { bd = d; best = [i, j]; }
  }
  if (!best) return null;
  const a = areaOf(best[0] + .5, best[1] + .5); if (!a || a.kind !== 'map') return null;
  return a.id === 'farm' ? 'river' : a.id === 'temple' ? 'temple' : a.id === 'town' && best[0] >= 100 ? 'sea' : 'lake';
}
let waterNear = null;
const POOL_NAME = { sea: '🌊 ทะเล', lake: '🏞️ น้ำจืด (ทะเลสาบ/บ่อ)', river: '🐟 แม่น้ำ', temple: '🪷 สระบัววัด' };
// draws atlas sprites into <canvas data-spr> (furniture/vehicles stand on the bottom edge, fish (.fspr) are centred and can scale up)
// 🪪 profile showcase: the car at the back, the character always in front of it, the pet beside
function drawShow(c) {
  const d = JSON.parse(c.dataset.show || '{}'), cs = d.car && `w_${d.car}_s`;
  const g = c.getContext('2d'), W = c.width, H = c.height; g.clearRect(0, 0, W, H);
  if (!d.spic) { const w = Math.min(SC_W, SC_H * W / H), h = w * H / W; g.imageSmoothingEnabled = false; g.drawImage(sceneArt(d.bg), (SC_W - w) / 2, SC_H - h, w, h, 0, 0, W, H); }   // the scene (scenes.js); your own picture is the box's background
  if (d.no) return;   // only the scene (its button in ✏️ แก้ไขหน้าโชว์)
  if (!chImg || (cs && (!atlas || !atlasImg)) || (d.pet && (!PET_AT || !petGet()))) return setTimeout(() => drawShow(c), 300);
  const sp = cs && atlas.sprites[cs];
  if (sp) { const k = Math.min(W * .78 / sp[2], H * .62 / sp[3]); g.imageSmoothingEnabled = k < 1; g.drawImage(atlasImg, sp[0], sp[1], sp[2], sp[3], (W - sp[2] * k) / 2 - (d.pet ? 10 : 0), H - 8 - sp[3] * k, sp[2] * k, sp[3] * k); }
  const meta = d.pet && PET_AT.pets[d.pet];
  if (meta) { const C = PET_AT.cell, [bx, by, bw, bh] = petBox(meta.row), k = Math.min(H * .34 / bh, W * .2 / bw); g.imageSmoothingEnabled = true; petDraw(g, bx, meta.row * C + by, bw, bh, W * .74 - bw * k / 2, H - 6 - bh * k, bw * k, bh * k); }
  const x0 = sp || meta ? W * .42 : W / 2;
  if (d.wg) { if (!wingsReady()) return setTimeout(() => drawShow(c), 300); const oc = ctx, ot = TS; ctx = g; TS = H * .5; try { const w = wingAt({ id: 0 }, x0, H - 6, H * .78, 'front', 'down', true, 210); g.imageSmoothingEnabled = false; wingGlow({ id: 0 }, w, 900); drawWings({ id: 0 }, w, 1500); } finally { ctx = oc; TS = ot; } }   // 🕊️
  drawCharTo(g, { g: d.g, lk: d.lk || {}, of: d.of || '' }, x0, H - 6, H * .78 / CH_REF, 'front', 0);
}
// 🖼️ showcase backdrops (free): sky over a floor, picked in ✏️ แก้ไขหน้าโชว์
const SHOW_BG = [['ท้องฟ้า', '#cfe8f7', '#eaf5dc', '#c9b48a'], ['สวนดอกไม้', '#ffe0ef', '#fff4f9', '#7fc27a'], ['ทะเล', '#7fd3ff', '#d8f4ff', '#f2dc9b'], ['หิมะ', '#b9d3ef', '#eef5ff', '#ffffff'],
  ['พระอาทิตย์ตก', '#ff9a6b', '#ffd59a', '#8a5a3c'], ['กลางคืน', '#151a3d', '#3b3f7a', '#2b2b3a'], ['อวกาศ', '#05030f', '#3a1d6e', '#23183d'], ['ป่า', '#9fd9a0', '#d9f2c4', '#5e8a3a'],
  ['ทะเลทราย', '#ffd68a', '#fff0c9', '#e0b25c'], ['ลาวา', '#3a0a0a', '#c0391b', '#2a1414'], ['ซากุระ', '#ffc9de', '#fff0f5', '#e7a3bd'], ['ทอง', '#fff1a8', '#ffe066', '#c9962e']];
const showBg = i => { const b = SHOW_BG[i] || SHOW_BG[0]; return `background:linear-gradient(${b[1]},${b[2]} 70%,${b[3]} 70%)`; };
// 🖼️ place the album picture in the showcase frame: drag to slide it, the slider (or two fingers) zooms, then it is cut to 520x300
function spicCrop(im) {
  const W = 520, H = 300, base = Math.max(W / im.width, H / im.height); let z = 1, ox = 0, oy = 0;
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.75);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px';
  box.innerHTML = `<b style="color:#fff">👆 ลากเพื่อเลื่อนรูป · ปรับซูมด้านล่าง</b><canvas width="${W}" height="${H}" style="width:min(92vw,520px);aspect-ratio:${W}/${H};border-radius:12px;touch-action:none;cursor:grab;background:#000"></canvas>
    <input type="range" min="1" max="4" step="0.01" value="1" style="width:min(80vw,400px)"><div style="display:flex;gap:10px"><button type="button" class="sc-no">ยกเลิก</button><button type="button" class="primary sc-ok">✅ ใช้รูปนี้</button></div>`;
  document.body.appendChild(box);
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), rg = box.querySelector('input');
  const clamp = () => { const k = base * z, mx = Math.max(0, (im.width * k - W) / 2), my = Math.max(0, (im.height * k - H) / 2); ox = Math.max(-mx, Math.min(mx, ox)); oy = Math.max(-my, Math.min(my, oy)); };
  const draw = () => { clamp(); const k = base * z; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(im, (W - im.width * k) / 2 + ox, (H - im.height * k) / 2 + oy, im.width * k, im.height * k); };
  const pts = new Map(); let pinch = 0;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); };
  cv.onpointermove = e => {
    const p = pts.get(e.pointerId); if (!p) return; const sc = W / cv.getBoundingClientRect().width;
    if (pts.size === 1) { ox += (e.clientX - p[0]) * sc; oy += (e.clientY - p[1]) * sc; }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { z = Math.max(1, Math.min(4, z * d / pinch)); rg.value = z; } pinch = d; }
    draw(); };
  cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); pinch = 0; };
  rg.oninput = () => { z = +rg.value; draw(); };
  box.querySelector('.sc-no').onclick = () => box.remove();
  box.querySelector('.sc-ok').onclick = () => { draw(); let q = .8, d = cv.toDataURL('image/jpeg', q); while (d.length > 110000 && q > .3) { q -= .1; d = cv.toDataURL('image/jpeg', q); } send({ t: 'spic', data: d }); box.remove(); };
  draw();
}
const showCv = (sh, w = 260, h = 150) => `<div class="showBox" style="${/^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+|\/u\/[\w.-]+)$/.test(sh.spic || '') ? `background:url(${sh.spic}) center/cover` : showBg(sh.bg)}"><canvas data-show="${esc(JSON.stringify(sh))}" width="${w}" height="${h}"></canvas></div>`;
// 🐣 the egg wobbles, cracks, splits and falls apart (4 pictures), then the pet is shown
function eggCrack(tier, done) {
  const d = document.createElement('div'); d.className = 'hatchPop'; d.innerHTML = `<div><small>🐣 กำลังฟัก...</small><img src="assets/it/petegg${tier > 1 ? tier : ''}.webp" width="120" height="120" alt="" style="image-rendering:pixelated"><canvas class="fspr" data-spr="egg_h1" width="120" height="120" style="display:none"></canvas></div>`;   // the egg from the bag (the old drawing of the epic one had a hole in it)
  document.body.appendChild(d); const c = d.querySelector('canvas'); FX.play('pop');
  [1, 2, 3, 4].forEach((n, i) => setTimeout(() => { d.querySelector('img')?.remove(); c.style.display = ''; c.dataset.spr = 'egg_h' + n; bindSpr(d); FX.play(n === 4 ? 'chime' : 'pop'); }, 450 + i * 450));
  setTimeout(() => { d.remove(); done(); }, 2500);
}
// 📐 while arranging: a faint grid round the piece in hand (fades out 3 tiles away), like the build grid in cozy decorating games
function decoGrid(wx, wy, X, Y, bad) {
  const cx = Math.floor(wx), cy = Math.floor(wy), R = 3; ctx.save(); ctx.lineWidth = 1;
  for (let i = -R; i <= R + 1; i++) for (const v of [0, 1]) {
    const a = .65 * (1 - Math.abs(i - .5) / (R + 1)); if (a <= 0) continue; ctx.strokeStyle = bad ? `rgba(255,90,90,${a})` : `rgba(214,160,40,${a})`; ctx.beginPath();
    if (v) { const x = (cx + i) * TS + X; ctx.moveTo(x, (cy - R) * TS + Y); ctx.lineTo(x, (cy + R + 1) * TS + Y); } else { const y = (cy + i) * TS + Y; ctx.moveTo((cx - R) * TS + X, y); ctx.lineTo((cx + R + 1) * TS + X, y); }
    ctx.stroke();
  }
  ctx.restore();
}
function bindSpr(root) {
  const R = Math.min(2, Math.round(devicePixelRatio || 1)), cvs = [...root.querySelectorAll('[data-spr]')], cw = cvs.map(c => { if (c._lw) return 0; const s = getComputedStyle(c); return [parseFloat(s.width), parseFloat(s.height)]; });   // 🔍 sharp on phones: draw at screen pixels (reads first, then writes: no layout thrash)
  cvs.forEach((c, i) => { if (!c._lw) { c._lw = c.width; c._lh = c.height; if (R > 1) { const [w, h] = cw[i] || [], z = w / c._lw; if (!w || (z > .5 && z < 1.05 && Math.abs(h / c._lh - z) < .03)) { /* 🐞 its own size (maybe shrunk by a zoomed menu): pin it, or the 2x canvas shows 2x big */ c.style.width = c._lw + 'px'; c.style.height = c._lh + 'px'; } c.width = c._lw * R; c.height = c._lh * R; } } });
  cvs.forEach(c => { const draw = () => { const n = c.dataset.spr, sp = atlas?.sprites?.[n]; if (!sp || !atlasImg) return setTimeout(draw, 300);
    let src = atlasImg, r = sp; if (HALF_ATLAS && SHARP_OK(n, sp)) { const b = bldImg(n); if (b) { src = b; r = [0, 0, b.naturalWidth, b.naturalHeight]; } else if (!BLDI.get(n)?.bad) return setTimeout(draw, 150); }   // 📱 phones: the sprite's own sharp file (some Androids drew garbage from the big half atlas: crop icons showed bits of furniture)
    let W = c._lw || c.width, H = c._lh || c.height, q = c.width / W, fish = c.classList.contains('fspr'), fit = c.classList.contains('vfit'), g = c.getContext('2d'), k = fish ? Math.min((W - 2) / sp[2], (H - 2) / sp[3]) : fit ? Math.min((W - 20) / sp[2], (H - 14) / sp[3]) : Math.min((W - 8) / sp[2], (H - 6) / sp[3], 1.6);
    if (fish && k * q >= 2) k = Math.floor(k * q) / q;   // 🐟 whole screen pixels per sprite pixel: even, crisp blocks (an uneven ×2.3 looked broken)
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(q, 0, 0, q, 0, 0); g.imageSmoothingEnabled = !fish || k * q < 1; g.imageSmoothingQuality = 'high';
    g.drawImage(src, r[0], r[1], r[2], r[3], (W - sp[2] * k) / 2, fish ? (H - sp[3] * k) / 2 : H - 3 - sp[3] * k, sp[2] * k, sp[3] * k); if (+c.dataset.hue) hueRot(g, +c.dataset.hue); }; draw(); });
}
// 🔔 browser push: opt in from ⚙️ / lifebook / a one-time card; the subscription is refreshed on every login
const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushState = () => !pushOK() ? 'no' : Notification.permission === 'granted' && (me?.pushN || 0) > 0 ? 'on' : Notification.permission === 'denied' ? 'denied' : 'off';
const b64u = s => { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushSub(first) {
  const reg = await navigator.serviceWorker.ready, key = b64u(G.vapid); let sub = await reg.pushManager.getSubscription();
  const same = sub?.options?.applicationServerKey && new Uint8Array(sub.options.applicationServerKey).every((v, i) => v === key[i]);
  if (sub && !same) { await sub.unsubscribe().catch(() => { }); sub = null; }   // the server's key changed: subscribe again
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  send({ t: 'pushsub', sub: sub.toJSON(), first: first ? 1 : 0 });
}
async function pushOn(first) {
  if (!pushOK()) return toast(/iP(hone|ad|od)/.test(navigator.userAgent) ? 'บน iPhone: กดปุ่มแชร์ ⬆️ → "เพิ่มไปยังหน้าจอโฮม" แล้วเปิดเกมจากไอคอนนั้น จึงเปิดแจ้งเตือนได้' : 'เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน', '🔔', false);
  if (!G?.vapid) return toast('เซิร์ฟเวอร์ยังไม่เปิดระบบแจ้งเตือน', '🔔', false);
  try { localStorage.setItem('ltPushAsk', '1'); } catch { }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return toast('ยังไม่ได้อนุญาตแจ้งเตือน · เปิดได้ที่การตั้งค่าเว็บไซต์ของเบราว์เซอร์', '🔕', false);
  try { await pushSub(first); toast('เปิดแจ้งเตือนแล้ว 🔔', '🔔'); } catch (e) { toast('เปิดแจ้งเตือนไม่สำเร็จ ลองใหม่อีกครั้ง', '🔔', false); }
}
function pushRefresh() { if (pushOK() && G?.vapid && Notification.permission === 'granted') pushSub(false).catch(() => { }); }
let pushAskAt = Infinity;   // once per device, a few minutes into the first session: invite to turn notifications on
setInterval(() => {
  if (Date.now() < pushAskAt || panel || !me || !pushOK() || Notification.permission !== 'default') return;
  try { if (localStorage.getItem('ltPushAsk')) return; localStorage.setItem('ltPushAsk', '1'); } catch { return; }
  pushAskAt = Infinity;
  dialog({ name: '🔔 แจ้งเตือน', face: null, lines: ['อยากให้เกมเตือนไหม? ตอนซอมบี้/หมาป่ากำลังบุก เพื่อนคอมเมนต์โพสต์ หรือสตรีคโบนัสใกล้หาย (ไม่เกินวันละ 4 ครั้ง)'],
    choices: [{ label: '🔔 เปิดแจ้งเตือน', fn: () => { dialogClose(); pushOn(true); }, cls: 'primary' }, { label: 'ไว้ก่อน', fn: dialogClose }] });
}, 5000);
// 💳 monthly card: a chip on screen while today's 💎20 is waiting to be claimed
setInterval(() => {
  const want = me?.card && !me.card.got && !panel, el = $('#cardChip');
  if (!want) { el?.remove(); return; }
  if (el) return;
  const d = document.createElement('button'); d.id = 'cardChip'; d.className = 'shareChip cardChip'; d.innerHTML = '💳 รับ 💎20 วันนี้<small>บัตรรายเดือน</small>';
  d.onclick = () => { FX.play('coin'); send({ t: 'cardclaim' }); d.remove(); };
  document.body.appendChild(d); chipSync();
}, 1500);
// 📤 share card: after a big moment a chip floats for 30 s; tapping it draws a square picture with your invite link to post anywhere
let shareCur = null, shareChipEl = null;
function shareOffer(o) {
  shareCur = o; if (!window.__ref) send({ t: 'refcode' });
  shareChipEl?.remove(); const d = shareChipEl = document.createElement('button'); d.id = 'shareChip'; d.className = 'shareChip';
  d.innerHTML = `📤 แชร์ความเท่!<small>${esc(shareText(o).title)}</small>`; d.onclick = () => { FX.play('click'); d.remove(); shareOpen(); };
  document.body.appendChild(d); chipSync(); setTimeout(() => { if (shareChipEl === d) d.remove(); }, 30000);
}
function shareText(o) {
  const it = o.item && G.items[o.item];
  return o.k === 'fish' ? { title: `ตกได้ ${it.name}!`, sub: `ปลาระดับ${G.fishRarity[it.rar] || ''}${it.temple ? ' · หาได้เฉพาะในวัด' : ''}${o.kg ? ` · ${o.kg.toFixed(2)} กก.` : ''} · ราคา ~${money(it.base)}`, bg: ['#0b4f7a', '#16a3c9'], pill: ['', '#6e6e6e', '#2e8a3a', '#1d6fc0', '#8a3cc4', '#c86a00'][it.rar], em: '🎣' }
    : o.k === 'zn' ? { title: 'รอดชีวิตคืนปล่อยผี!', sub: 'หนีซอมบี้ทั้งเมืองจนฟ้าสาง', bg: ['#2a0f2e', '#6b1d3a'], em: '🧟' }
    : o.k === 'ww' ? { title: 'รอดคืนจันทร์เต็มดวง!', sub: 'ไม่โดนหมาป่ากัดจนถึงเช้า', bg: ['#0e1636', '#3a3f8f'], em: '🐺' }
    : o.k === 'profile' ? { title: me?.name || 'ชาวเมือง Lifetown', sub: `${G.careers?.[me?.career]?.name || 'ชาวเมืองอิสระ'} · ทรัพย์สิน ${money(me?.worth || 0)}`, bg: ['#3b2412', '#c97b2e'], em: me?.pet && G.pets?.[me.pet]?.icon || '🏙️' }
    : { title: `ซื้อ${o.name || 'บ้าน'}หลังใหม่!`, sub: 'มีบ้านเป็นของตัวเองในเมืองแล้ว', bg: ['#6b3a12', '#e0a040'], em: '🏡' };
}
const shareLink = () => window.__ref?.code ? inviteLink(window.__ref.code) : location.origin + '/?utm_source=share';
async function shareCard(o) {
  try { await document.fonts.ready; } catch { }
  const c = document.createElement('canvas'); c.width = c.height = 1080; const g = c.getContext('2d'), T = shareText(o);
  const gr = g.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, T.bg[0]); gr.addColorStop(1, T.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1080);
  const rg = g.createRadialGradient(540, 520, 40, 540, 520, 460); rg.addColorStop(0, 'rgba(255,240,180,.55)'); rg.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = rg; g.fillRect(0, 0, 1080, 1080);
  if (o.k === 'fish') {   // under water: slanted light from above, square bubbles
    g.fillStyle = 'rgba(255,255,255,.07)'; for (const [x, w] of [[150, 130], [430, 70], [640, 190], [940, 90]]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 1.5 - 260, 920); g.lineTo(x - 260, 920); g.fill(); }
    [[118, 420, 5], [170, 330, 3], [140, 760, 4], [905, 360, 4], [960, 450, 6], [930, 740, 5], [860, 820, 3], [240, 830, 3], [980, 610, 3]].forEach(([x, y, r]) => { const q = 6; g.fillStyle = 'rgba(214,244,255,.5)'; for (const [a, b, w, h] of [[-r + 1, -r, 2 * r - 2, 1], [-r + 1, r - 1, 2 * r - 2, 1], [-r, -r + 1, 1, 2 * r - 2], [r - 1, -r + 1, 1, 2 * r - 2]]) g.fillRect(x + a * q, y + b * q, w * q, h * q); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x - (r - 2) * q, y - (r - 2) * q, q, q); });
  }
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = "600 40px Kodchasan, 'Noto Sans Thai', sans-serif"; g.globalAlpha = .85; g.fillText('Lifetown ชีวิตนี้เลือกได้', 540, 106); g.globalAlpha = 1;
  g.font = "700 78px Kodchasan, 'Noto Sans Thai', sans-serif"; g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeText(T.title, 540, 210, 920); g.fillText(T.title, 540, 210, 920);
  g.font = "400 38px Kodchasan, 'Noto Sans Thai', sans-serif"; const sw = g.measureText(T.sub).width, sf = Math.min(1, 860 / sw); g.font = g.font.replace('38px', Math.floor(38 * sf) + 'px');   // a long line gets smaller letters, it stays inside the frame
  if (T.pill) { const w = sw * sf + 56; g.fillStyle = T.pill; g.beginPath(); g.roundRect(540 - w / 2, 236, w, 58, 29); g.fill(); } g.fillStyle = T.pill ? '#fff' : '#ffeec2'; g.fillText(T.sub, 540, 276 - (1 - sf) * 12, 900);
  const sp = o.k === 'fish' && atlas?.sprites[G.items[o.item].spr], big = o.k === 'fish' && await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = fishBig(o.item); });
  if (big) { const k = Math.min(860 / big.width, 490 / big.height), w = big.width * k, h = big.height * k; g.imageSmoothingQuality = 'high'; g.shadowColor = 'rgba(0,20,50,.45)'; g.shadowBlur = 24; g.shadowOffsetY = 18; g.drawImage(big, 540 - w / 2, 562 - h / 2, w, h); g.shadowColor = 'transparent'; }
  else if (sp && atlasImg) { const k = Math.min(760 / sp[2], 440 / sp[3]); g.imageSmoothingEnabled = false; g.drawImage(atlasImg, sp[0], sp[1], sp[2], sp[3], 540 - sp[2] * k / 2, 540 - sp[3] * k / 2, sp[2] * k, sp[3] * k); }
  else {
    const pi = pxAt(T.em); if (pi !== undefined) { g.imageSmoothingEnabled = false; pxDraw(g, pi, 735, 600, 320); } else { g.font = '260px serif'; g.fillText(T.em, 735, 690); }   // the game's own pixel picture, not the phone's emoji
    const p = P.get(myId); if (p && CH_ATLAS?.h) try { g.imageSmoothingEnabled = false; drawCharTo(g, p, 385, 800, 430 / CH_REF, 'front', 0); } catch { }
  }
  if (o.k === 'profile' && me?.aura) {
    const au = (me.auraDefs || []).find(x => x.id === me.aura);
    if (au) {
      g.font = '56px serif'; [[260, 440], [580, 410], [230, 640], [590, 660], [320, 760]].forEach(([ax, ay]) => g.fillText(au.p || au.icon, ax, ay));
      g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect(300, 800, 480, 52, 26); g.fill();
      g.font = "600 30px Kodchasan, 'Noto Sans Thai', sans-serif"; g.fillStyle = au.col || '#ffe875'; g.fillText(`${au.icon} ออร่าเดิน: ${au.name}`, 540, 836, 450);
    }
  }
  g.font = "600 44px Kodchasan, 'Noto Sans Thai', sans-serif"; g.fillStyle = '#fff'; g.fillText(`— ${me?.name || ''} —`, 540, 866, 900);
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 892, 1080, 188);
  g.fillStyle = '#ffd34d'; g.font = "700 42px Kodchasan, 'Noto Sans Thai', sans-serif"; g.fillText(window.__ref?.code ? `ใส่โค้ด ${window.__ref.code} รับไข่สัตว์เลี้ยงฟรี!` : 'มาเล่นด้วยกันสิ!', 540, 952, 920);
  g.fillStyle = '#fff'; g.font = "400 34px Kodchasan, 'Noto Sans Thai', sans-serif"; g.fillText(`เล่นฟรีบนเว็บ ไม่ต้องโหลด · ${location.host}`, 540, 1008, 920);
  [[12, 24, '#2a1d14'], [30, 20, '#8a5a34'], [22, 4, '#c98d55'], [43, 6, '#2a1d14']].forEach(([at, w, c]) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(at, at, 1080 - at * 2, 1080 - at * 2); });   // the game's wooden frame
  return c;
}
async function shareOpen() {
  const o = shareCur; if (!o) return;
  const c = await shareCard(o), url = c.toDataURL('image/png'), blob = await new Promise(r => c.toBlob(r, 'image/png')), T = shareText(o), link = shareLink();
  const file = blob && new File([blob], 'lifetown.png', { type: 'image/png' }), text = `${T.title} ${T.sub} · มาเล่น Lifetown ชีวิตนี้เลือกได้ด้วยกัน`;
  const canFile = !!(file && navigator.canShare?.({ files: [file] }));
  document.querySelector('.shareBox')?.remove();
  const d = document.createElement('div'); d.className = 'shareBox';
  d.innerHTML = `<div class="in"><img src="${url}" alt=""><button class="reqX" data-s="x" aria-label="ปิด">✕</button><div class="row">${canFile ? '<button class="primary" data-s="native">📤 แชร์รูป</button>' : ''}<button data-s="save">💾 บันทึกรูป</button><button data-s="fb">📘 Facebook</button><button data-s="copy">📋 คัดลอกลิงก์</button></div><small>ลิงก์มีโค้ดชวนเพื่อนของคุณ เพื่อนเล่นครบ 30 นาที คุณได้ 💎</small></div>`;
  d.onclick = async e => {
    const b = e.target.closest('[data-s]'); if (e.target === d) return d.remove(); if (!b) return;
    const k = b.dataset.s;
    if (k === 'x') d.remove();
    else if (k === 'save') Object.assign(document.createElement('a'), { download: 'lifetown.png', href: url }).click();
    else if (k === 'native') navigator.share({ files: [file], text, url: link }).catch(() => { });
    else if (k === 'fb') window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link), '_blank', 'noopener');
    else if (k === 'copy') { try { await navigator.clipboard.writeText(`${text} ${link}`); toast('คัดลอกลิงก์แล้ว วางในแชท/โพสต์ได้เลย', '📋'); } catch { prompt('คัดลอกลิงก์นี้', link); } }
  };
  document.body.appendChild(d);
}
// 🏆 fishing contest: a chip at the top while it runs (time left, my rank); tap for the leaderboard
let FCS = { on: 0 }, FRECS = null, FOLKS = null;
// 📖 townsfolk stories: the current step of each arc (from the server's 'folks' message)
let STORIES = [], STORYLOG = null, PROJ = null;
const projHides = p => PROJ?.done?.some(d => { const h = G.projPlace?.[d.id]?.hide; return h && p.x >= h[0] && p.x <= h[2] && p.y >= h[1] && p.y <= h[3]; });   // a built project replaced what stood there
// 🏗️ art for the finished town projects (tools/add_projects.py): parts + anchors measured from the art
// 📦 only a project that is finished loads its pictures, the first time it is near (all of them cost ~1.5 MB at every start)
const PART = { img: {}, m: null, ok: {} };
fetch('assets/proj/proj.json?v=1').then(r => r.json()).then(m => { PART.m = m; }).catch(() => { });
function projArt(id) {   // true once every piece of this project's art is in
  if (PART.ok[id] === true) return true; const parts = PART.m?.[id]; if (!parts) return false;
  if (!PART.ok[id]) { PART.ok[id] = 1; const ks = Object.keys(parts); let n = 0; for (const k of ks) { const im = new Image(); im.onload = () => { if (++n === ks.length) PART.ok[id] = true; }; im.src = `assets/proj/${id}_${k}.webp?v=1`; PART.img[id + '_' + k] = im; } }
  return false;
}
function drawProj(e, X, Y, t) {
  const { id, L } = e, M = PART.m[id], I = k => PART.img[id + '_' + k];
  const main = id === 'bridge13' ? 'deck' : id === 'clock' ? 'tower' : id === 'wheel' ? 'stand' : 'main', sc = L.w * TS / M[main].w;   // px per art pixel
  const draw = (k, x, y) => ctx.drawImage(I(k), x, y, M[k].w * sc, M[k].h * sc);
  const left = L.cx * TS + X - M[main].w * sc / 2, top = L.by * TS + Y - M[main].h * sc;
  ctx.imageSmoothingEnabled = false;
  if (id === 'bridge13') { if (e.part === 'deck') draw('deck', left, top); else draw('rail', L.cx * TS + X - M.rail.w * sc / 2, L.by * TS + Y - M.rail.h * sc - TS * .35); return; }
  if (id === 'wheel') {   // the ring turns slowly; the cabins hang straight down from its hooks; the stand is drawn last (in front)
    const hx = left + M.stand.hub[0] * M.stand.w * sc, hy = top + M.stand.hub[1] * M.stand.h * sc, rs = sc * .8, R = M.ring.w * rs / 2, a0 = t / 9000;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(a0); ctx.drawImage(I('ring'), -R, -M.ring.h * rs / 2, M.ring.w * rs, M.ring.h * rs); ctx.restore();
    const cw = M.cabin.w * rs, ch = M.cabin.h * rs;
    for (let i = 0; i < 12; i++) { const a = a0 + i * Math.PI / 6 - Math.PI / 2, x = hx + Math.cos(a) * R * .93, y = hy + Math.sin(a) * R * .93; ctx.drawImage(I('cabin'), x - cw / 2, y - ch * .12, cw, ch); }
    draw('stand', left, top); return;
  }
  if (id === 'clock') {   // the hands follow the town clock (game time)
    const m0 = P.get(myId), w0 = M.tower.w * sc / TS, h0 = M.tower.h * sc / TS;   // see-through while you stand behind it
    const behind = L.fade && m0 && m0.x > L.cx - w0 / 2 && m0.x < L.cx + w0 / 2 && m0.y < L.by - .4 && m0.y > L.by - h0;
    ctx.save(); if (behind) ctx.globalAlpha = .4;
    draw('tower', left, top);
    const f = M.tower.face, cx = left + f[0] * M.tower.w * sc, cy = top + f[1] * M.tower.h * sc, r = f[2] * M.tower.w * sc, h = hourNow();
    for (const [k, ang, len] of [['hour', (h % 12) / 12, .55], ['min', h % 1, .85]]) {
      const hh = r * len * 1.15, ww = M[k].w * hh / M[k].h;   // the hand art: pivot ring at the bottom
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang * Math.PI * 2); ctx.drawImage(I(k), -ww / 2, -hh + ww / 2, ww, hh); ctx.restore();
    }
    ctx.restore(); return;
  }
  draw('main', left, top);
}
const PROJ_DOES = { memorial: 'วางพวงมาลัยวันละครั้ง ได้รับพร 30 นาที + ผู้โดยสารสาย 99 สนิทขึ้น', bridge13: 'ทั้งเมืองตกปลาหายากง่ายขึ้นตลอดไป + เดินเล่นวันละครั้ง พลังงาน +25',
  wheel: 'ขึ้นชิงช้าสวรรค์ได้ทุกเมื่อ (500 LC) ความสุข +30 ขึ้นกับเพื่อนได้เพิ่ม', clock: 'ตีระฆังวันละครั้ง ได้ 💎2 และทั้งเมืองอารมณ์ดีขึ้น' };
function projPanel(p) {   // 🏗️ the town's donation box
  if (!p.asked) { p.asked = 1; send({ t: 'proj' }); }
  const P = PROJ; if (!P) return '<h2>🏗️ สร้างเมืองด้วยกัน</h2><div class="sub">กำลังโหลด...</div>';
  const c = P.cur, pct = c ? Math.min(100, c.got / c.goal * 100) : 100;
  const bar = c ? `<div style="background:#0002;border-radius:9px;height:16px;overflow:hidden;margin:6px 0"><div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#ffb84d,#ff7a3d)"></div></div><div class="sub" style="margin:0"><b>${money(c.got)}</b> / ${money(c.goal)} (${pct.toFixed(pct < 1 ? 2 : 1)}%)</div>` : '';
  const give = c ? `<div class="rowf" style="margin:8px 0;flex-wrap:wrap;gap:6px">${[10000, 100000, 1000000, 10000000].map(v => B(`ลงขัน ${money(v)}`, { t: 'proj', op: 'give', amt: v }, v >= 1000000 ? 'primary' : '', me.money < v)).join('')}</div><div class="sub">คุณลงขันโปรเจกต์นี้แล้ว <b>${money(P.mine)}</b> · ลงขันรวมได้ฉายา: 100,000 LC "ผู้ร่วมสร้างเมือง" · 1 LC ล้าน "เสาหลักของเมือง" · 10 LC ล้าน "ผู้สร้างตำนานเมือง"</div>` : '';
  const top = P.top.length ? `<h3 style="margin:8px 0 4px">🏅 ผู้ให้มากที่สุด (ชื่อจะสลักบนป้าย)</h3>${P.top.map(([n, v], i) => `<div class="sub" style="margin:2px 0">${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} ${esc(n)} · ${money(v)}</div>`).join('')}` : '<div class="sub">ยังไม่มีใครลงขัน เป็นคนแรกเลย!</div>';
  const use = P.use?.length ? `<h3 style="margin:10px 0 4px">🎮 ใช้งานสิ่งก่อสร้าง</h3><div class="rowf" style="flex-wrap:wrap;gap:6px">${P.use.map(u => B(u.used ? `${u.label} ✅` : u.label, { t: 'proj', op: 'use', id: u.id }, u.used ? '' : 'good', !!u.used)).join('')}</div>` : '';
  const done = P.done.length ? `<h3 style="margin:10px 0 4px">✅ สร้างเสร็จแล้ว</h3>${P.done.map(d => `<div class="sub" style="margin:2px 0">${d.icon} <b>${esc(d.name)}</b> · ผู้สร้างหลัก: ${d.top.map(esc).join(', ')}</div>`).join('')}` : '';
  return `<h2>🏗️ สร้างเมืองด้วยกัน${c ? ` · ${P.n + 1}/${P.total}` : ''}</h2>${c ? `<div class="item"><div class="em" style="font-size:34px">${c.icon}</div><div class="nm"><b>${esc(c.name)}</b><small>${esc(c.desc)}</small><small>🎁 สร้างเสร็จแล้ว: ${esc(PROJ_DOES[c.id] || '')}</small></div></div>${bar}${give}` : '<div class="sub">🎉 เมืองสร้างครบทุกโปรเจกต์แล้ว ขอบคุณทุกคน!</div>'}${use}${top}${done}`;
}
function storyLogPanel(p) {   // 📜 read a story back from the start
  const L = STORYLOG && STORYLOG.o === p.o ? STORYLOG : null;
  const back = B('← กลับแท็บเนื้อเรื่อง', { fn: 'openStories' });
  if (!L) return `<h2>📜 อ่านย้อนหลัง</h2>${back}<div class="sub">กำลังโหลด...</div>`;
  if (!L.chs.length) return `<h2>📜 ${esc(L.name)}</h2>${back}<div class="sub">ยังไม่ได้เล่นเรื่องนี้เลย</div>`;
  return `<h2>📜 ${esc(L.name)}</h2>${back}` + L.chs.map((c, i) => `<details class="sub" style="margin:6px 0" ${i === L.chs.length - 1 ? 'open' : ''}><summary><b>บท ${i + 1} "${esc(c.t)}"</b>${c.done ? ' ✅' : ' · กำลังเล่น'}</summary>${c.lines.map(l => `<div style="margin:3px 0">${esc(stTxt(l))}</div>`).join('')}</details>`).join('');
}
const stTxt = l => String(l).replace(/<\/?b>/g, '').replace(/\{n\}/g, me?.name || '');
const folkById = id => FOLKS?.find(f => f.id === id);
const folkFace = (f, px = 66) => dlgFace((picOf(f.name) ? 'pic:' + picOf(f.name) : f.face) || (NPC_FACE[STAFF.find(n => n.name.replace(/\s*\(.*$/, '') === f.name.replace(/\s*\(.*$/, ''))?.id]), null, px);   // a whole face in a list cell
function itemWhere(id) {
  const it = G?.items?.[id]; if (!it) return 'ตลาดกลาง / แผงลอย';
  if ((G.cstore?.items || []).includes(id)) return 'ร้านสะดวกซื้อ 24 ชม. / ตลาดกลาง';
  if (it.kind === 'fish') return it.temple ? 'ตกปลาสระวัด / ตลาดกลาง' : 'ตกปลาทะเลสาบ / ตลาดกลาง';
  if (G.crops?.[id] || it.kind === 'crop') return 'ปลูกในสวน / ตลาดกลาง';
  if (it.kind === 'meal' || it.menu || (Array.isArray(G.recipes) ? G.recipes.some(r => r.out === id || r.id === id) : !!G.recipes?.[id])) return 'ครัวใหญ่ / ร้านอาหาร / ตลาดกลาง';
  if (Array.isArray(G.crafts) ? G.crafts.some(c => c.out === id || c.id === id) : !!G.crafts?.[id]) return 'โรงช่างคราฟต์ / ตลาดกลาง';
  if (it.temple || ['offering', 'malai', 'khaotom', 'kanomthai', 'amulet', 'namlamyai'].includes(id)) return 'ร้านของไหว้ในวัด / ตลาดกลาง';
  if (it.park || ['popcorn', 'meatball', 'sausage', 'coconutice', 'kanomkrok', 'quaileggs', 'thaitea', 'luukchup', 'cottoncandy', 'soda', 'hotdog', 'balloon', 'parkplush', 'icecream'].includes(id)) return 'ร้านขนมสวนสนุก / ตลาดกลาง';
  return 'ตลาดกลาง / แผงลอย';
}
function storyHint(s) {
  const st = s.step; if (s.state === 'done') return '✅ จบเรื่องแล้ว';
  if (s.state === 'locked') return `🔒 บทต่อไปเปิดเมื่อความสนิท ${s.p}/${s.need}`;
  if (s.state === 'wait') return '🌙 บทต่อไปเปิดพรุ่งนี้';
  if (!st) return '';
  const who = folkById(st.npc)?.name || '', it = st.item && G.items[st.item];
  const hr = st.h ? ` (ช่วง ${String(st.h[0]).padStart(2, '0')}:00–${String(st.h[1] % 24).padStart(2, '0')}:00 · ${waitTxt(st.h)})` : '';
  const need = st.items || (st.item ? [[st.item, st.n]] : []), list = need.map(([id, n]) => `${G.items[id]?.icon || ''}${G.items[id]?.name || id} ${Math.min(me.inv?.[id] || 0, n)}/${n}`).join(', ');
  const wh = st.k === 'give' && need.length ? ` · 🛒 หาที่: ${[...new Set(need.map(([id]) => itemWhere(id)))].join(', ')}` : '';
  return st.k === 'talk' ? `💬 ไปคุยกับ${who}` : st.k === 'give' ? `🎁 เอา ${list} ไปให้${who}${wh}` : st.k === 'pay' ? `💰 จ่าย ${money(st.cost)} ให้${who}`
    : st.k === 'do' ? `🎯 ${st.label} ${st.prog || 0}/${st.n}${who ? ` แล้วไปบอก${who}` : ''}`
    : st.k === 'go' ? `📍 ไปที่${st.label}${hr}` : `❓ ไปตอบคำถามของ${who}${st.hard ? ' (⚠️ ตอบผิดเริ่มบทใหม่)' : ''}`;
}
function storyChoices(o) {   // buttons for the story steps that happen with this townsperson
  const ms = MSV?.step, main = ms && !MSV.end && ms.npc === o.fid && ms.k !== 'scene' ? [{ label: `📕 เรื่องหลัก: ${{ choice: '❓ ตัดสินใจ', give: '🎁 ให้ของ', do: '✅ รายงานผล' }[ms.k] || '💬 คุย'}`, cls: 'good', hot: 1, fn: () => { dialogClose(); ms.k === 'choice' ? FN.msAsk() : FN.msAdv(); } }] : [];
  return [...main, ...STORIES.filter(s => s.state === 'on' && s.step?.npc === o.fid).map(s => {
    const st = s.step, need = st.items || (st.item ? [[st.item, st.n]] : []), miss = need.find(([id, n]) => (me.inv?.[id] || 0) < n);
    const label = st.k === 'give' ? `📖 ${s.name}: ให้ ${need.map(([id, n]) => `${G.items[id]?.icon || ''}x${n}`).join(' ')}${miss ? ' (ยังไม่ครบ)' : ''}` : st.k === 'choice' ? `📖 ${s.name}: ❓ ตอบคำถาม${st.hard ? ' ⚠️' : ''}`
      : st.k === 'pay' ? `📖 ${s.name}: 💰 จ่าย ${money(st.cost)}` : st.k === 'do' ? `📖 ${s.name}: 🎯 ${st.prog || 0}/${st.n}` : `📖 ${s.name} · บท ${s.n + 1}`;
    return { label, cls: 'good', hot: 1, ready: need.length > 0 && !miss, fn: () => {
      if (st.k === 'give' && miss) return toast(`ยังมี ${G.items[miss[0]]?.name || ''} ไม่ครบ (${me.inv?.[miss[0]] || 0}/${miss[1]}) · ${whereGet(miss[0])}`, '📖', false);
      if (st.k === 'choice') return dialog({ name: o.name, face: o.face || null, npc: o.id, lines: [stTxt(st.q)], choices: st.opts.map((t, c) => ({ label: t, fn: () => { dialogClose(); send({ t: 'story', o: s.o, c }); } })) });
      dialogClose(); send({ t: 'story', o: s.o });
    } };
  })];
}
function storySay(m) {
  const f = m.npc && folkById(m.npc), lines = (m.lines || []).map(stTxt);
  if (m.end) lines.push(`📖 จบบท "${m.end.t}" · ได้ ${money(m.end.pay)}${m.end.last ? ' · 🏅 จบเรื่องนี้แล้ว!' : ' · บทต่อไปเปิดพรุ่งนี้'}`);
  if (!lines.length) return;
  FX.play(m.end ? 'chime' : 'click');
  dialog({ name: f?.name || m.label || '📖 เรื่องราว', face: f?.face || null, bg: m.bg, lines, choices: [{ label: '👌 ต่อ', fn: dialogClose }, { label: '📖 ดูเนื้อเรื่อง', fn: () => { dialogClose(); FN.openStories(); } }] });
}
// 📕 main story "สาย 99 ไม่เคยถึงปลายทาง" (server/mainstory.js): panel, full-screen cutscenes, ending collection
let MSV = null;
const msHtml = x => esc(x).replace(/&lt;(\/?)(b|i)&gt;/g, '<$1$2>').replace(/\{n\}/g, () => `<b>${esc(me?.name || 'คุณ')}</b>`).replace(/\{q([1-7])\}/g, (_, i) => esc(s3q(i)));   // {qN}: season 3 answers, from this browser only
const msNm = id => (folkById(id)?.name || '').replace(/\s*\(.*$/, '');
// 🛏️ lying down in bed: the screen slowly goes dark for a moment, then wakes back up (like really falling asleep)
function sleepFade() {
  const mp = P.get(myId); if (document.getElementById('sleepFade') || mp && areaOf(mp.x, mp.y)?.rk === 'hospital') return;   // hospital bed: stay awake to accept the doctor's offer
  const d = document.createElement('div'); d.id = 'sleepFade'; d.innerHTML = '<span>💤 Zzz…</span>';
  document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
}
function msHint(st) {
  if (!st) return '';
  const it = st.item && G.items[st.item], f0 = st.npc && folkById(st.npc), who = f0 ? f0.name : (st.npc ? msNm(st.npc) || 'คนในเรื่อง' : '');
  return ({ scene: '🎬 มีฉากใหม่รอดูอยู่', talk: `💬 ไปคุยกับ${who}`, go: `${st.h ? `⏳ ${waitTxt(st.h)} · ` : ''}📍 ไปที่${st.label}`, give: `🎁 นำ ${it ? it.icon + it.name : ''} ×${st.n} ไปให้${who} (มี ${Math.min(me?.inv?.[st.item] ?? st.have ?? 0, st.n)}/${st.n}) · 🛒 หาที่: ${itemWhere(st.item)}`,
    do: `✅ ${st.label} (${Math.min(st.prog || 0, st.n)}/${st.n})`, choice: `❓ ${st.q}` })[st.k] || '';
}
// 🔮 14-Type Viral Personality Wrapped Card (9:16 PNG for IG Story / TikTok)
const PERSONA_TYPES = {
  legend:   { icon: '🏆', title: 'ตำนานผู้พิทักษ์ Lifetown', tag: 'SECRET RARE · 1%', bg1: '#1e1b4b', bg2: '#78350f', acc: '#fbbf24', q1: 'คุณไม่ได้แค่ผ่านมาเล่น แต่กลายเป็นส่วนหนึ่งของหัวใจเมืองนี้ไปแล้ว', q2: 'ทุกความทรงจำและคู่หูข้างกายคือหลักฐานว่าคุณไม่เคยยอมแพ้', traits: ['#ตำนานเมือง', '#ใจแกร่ง', '#ผู้นำแสง'] },
  newbie:   { icon: '🌱', title: 'นักเดินทางหน้าใหม่', tag: 'DAY 1 · ยินดีต้อนรับ', bg1: '#064e3b', bg2: '#0f766e', acc: '#34d399', q1: 'ก้าวแรกในเมืองที่ชีวิตเลือกได้ อาจยังงงๆ แต่เต็มไปด้วยความหวัง', q2: 'เรื่องราวดีๆ และมิตรภาพใหม่กำลังรอคุณอยู่ข้างหน้า', traits: ['#มือใหม่ไฟแรง', '#พร้อมเริ่มต้น', '#ชีวิตนี้เลือกได้'] },
  dawn:     { icon: '🌅', title: 'ผู้โอบกอดรุ่งอรุณ', tag: 'สายจิตใจ · 8%', bg1: '#4c1d95', bg2: '#9a3412', acc: '#fb923c', q1: 'คุณรู้ดีว่าความเศร้าไม่ได้น่ากลัวเท่าการลืมคนที่เรารัก', q2: 'ต่อให้ร้องไห้เมื่อคืน เช้านี้คุณก็ยังลุกมายิ้มได้เสมอ', traits: ['#เติบโตจากน้ำตา', '#ใจอ่อนโยน', '#รุ่งอรุณ03:18'] },
  shadow:   { icon: '🕊️', title: 'ผู้แบกรับเงาเงียบๆ', tag: 'สายเสียสละ · 7%', bg1: '#0f172a', bg2: '#312e81', acc: '#a78bfa', q1: 'คุณคือคนที่ใจดีกับทุกคนบนโลก... ยกเว้นตัวเองเสมอ', q2: 'ชอบเก็บความเหนื่อยไว้คนเดียว ขอแค่เห็นคนรอบข้างยิ้มได้ก็พอ', traits: ['#ฮีโร่เงียบ', '#ใจดีเกินไป', '#กอดตัวเองบ้างนะ'] },
  clock317: { icon: '🌌', title: 'คนตื่นตีสามสิบเจ็ด', tag: 'สายลึก · 6%', bg1: '#09090b', bg2: '#3b0764', acc: '#c084fc', q1: 'ยิ่งดึกความคิดยิ่งดัง ชอบเดินคนเดียวเงียบๆ เพื่อฟังเสียงหัวใจตัวเอง', q2: 'เมืองนี้คือพื้นที่ปลอดภัยในคืนที่โลกข้างนอกใจร้ายเกินไป', traits: ['#นกฮูกตีสาม', '#คิดลึก', '#ความลับ03:17'] },
  bus99:    { icon: '🚌', title: 'ผู้โดยสารที่ยังไม่ลืม', tag: 'สายเรื่องราว · 9%', bg1: '#1e293b', bg2: '#1e3a8a', acc: '#60a5fa', q1: 'คุณชอบเก็บรายละเอียดเล็กๆ ที่คนอื่นมองข้ามเสมอ', q2: 'ทุกการพบเจอบนรถสาย 99 คือความทรงจำที่คุณไม่เคยทิ้งไว้ข้างหลัง', traits: ['#นักสะสมเรื่องราว', '#ความจำดี', '#สาย99'] },
  tycoon:   { icon: '👑', title: 'เศรษฐีใจป้ำประจำเมือง', tag: 'สายเปย์ · 5%', bg1: '#451a03', bg2: '#713f12', acc: '#facc15', q1: 'เงินหามาได้ก็ต้องใช้ให้ทุกคนมีความสุขไปด้วยกัน', q2: 'เดินไปไหนมีแต่คนทัก เพราะความใจกว้างของคุณสว่างกว่าพลุกลางเมือง', traits: ['#สายเปย์ตัวจริง', '#ใจใหญ่', '#เศรษฐีLifetown'] },
  angler:   { icon: '🎣', title: 'ปราชญ์ริมทะเลสาบ', tag: 'สายชิล · 11%', bg1: '#0c4a6e', bg2: '#134e4a', acc: '#38bdf8', q1: 'ไม่รีบ ไม่แข่งกับใคร ขอแค่นั่งฟังเสียงน้ำกับเบ็ดคู่ใจก็พอใจแล้ว', q2: 'ความสงบของคุณคือพลังพิเศษที่คนเร่งรีบอิจฉาที่สุด', traits: ['#สโลว์ไลฟ์', '#เซียนตกปลา', '#ใจนิ่ง'] },
  farmer:   { icon: '🌾', title: 'หัวใจอบอุ่นแห่งฟาร์ม', tag: 'สายอบอุ่น · 10%', bg1: '#14532d', bg2: '#713f12', acc: '#86efac', q1: 'ความสุขของคุณเรียบง่าย แค่ปลูกผักโต ทำกับข้าวอุ่นๆ แบ่งคนรอบข้าง', q2: 'อยู่ใกล้คุณทีไร โลกทั้งใบก็ดูนุ่มนวลและปลอดภัยขึ้นมาทันที', traits: ['#สายฟาร์ม', '#อบอุ่นเหมือนบ้าน', '#เชฟประจำเมือง'] },
  hunter:   { icon: '⛏️', title: 'นักล่าสมบัติไร้ความกลัว', tag: 'สายลุย · 8%', bg1: '#3b0764', bg2: '#7c2d12', acc: '#f97316', q1: 'ยิ่งมืด ยิ่งลึก ยิ่งท้าทาย คุณไม่เคยถอยให้ปัญหาไหนง่ายๆ', q2: 'เมื่อเมืองต้องการคนกล้า คุณคือคนแรกที่วิ่งเข้าใส่รอยแยกเสมอ', traits: ['#สายลุยถ้ำ', '#ใจถึง', '#นักผจญภัย'] },
  petlover: { icon: '🐾', title: 'ทาสสัตว์เลี้ยงตัวจริง', tag: 'สายรักสัตว์ · 10%', bg1: '#7c2d12', bg2: '#831843', acc: '#f472b6', q1: 'ลืมกินข้าวตัวเองได้ แต่ไม่เคยลืมลูบหัวกับให้อาหารคู่หูตัวโปรด', q2: 'หัวใจของคุณอ่อนโยนเป็นพิเศษกับสิ่งมีชีวิตตัวเล็กๆ เสมอ', traits: ['#ทาสหมาแมว', '#คู่หูLvสูง', '#ใจฟู'] },
  merit:    { icon: '🙏', title: 'สายบุญประจำวัด Lifetown', tag: 'สายใจบุญ · 9%', bg1: '#78350f', bg2: '#4c1d95', acc: '#fde047', q1: 'เชื่อในพลังของการให้และคำอธิษฐานดีๆ ที่ส่งต่อให้กัน', q2: 'ความใจเย็นและเมตตาของคุณทำให้เมืองนี้น่าอยู่ขึ้นทุกวัน', traits: ['#สายบุญ', '#จิตใจดี', '#ออร่าความสุข'] },
  gangster: { icon: '🔥', title: 'ขาใหญ่ประจำแก๊ง', tag: 'สายสังคม · 9%', bg1: '#7f1d1d', bg2: '#1e1b4b', acc: '#f87171', q1: 'เพื่อนเดือดร้อนเมื่อไหร่ คุณพร้อมลุยเคียงข้างโดยไม่ถามเหตุผล', q2: 'ภายนอกอาจดูขี้บ่นสายลุย แต่ลึกๆ แล้วรักพวกพ้องยิ่งกว่าใคร', traits: ['#รักพวกพ้อง', '#สายลุยแก๊ง', '#พึ่งพาได้'] },
  rogue:    { icon: '🕶️', title: 'เงาแห่งตรอกมืด', tag: 'สายแสบ · 7%', bg1: '#18181b', bg2: '#450a0a', acc: '#ef4444', q1: 'กฎมีไว้ให้ลองแหก ชีวิตต้องมีสีสันและความตื่นเต้นถึงจะสนุก', q2: 'ถึงจะดูแสบซ่าไม่กลัวใคร แต่จริงๆ แล้วก็มีมุมใจอ่อนซ่อนอยู่', traits: ['#สายแสบ', '#ไม่ตามใคร', '#ตัวจี๊ดประจำเมือง'] }
};
function personaOf(m) {
  const st = m?.stats || {}, s2 = m?.s2 || {}, pb = m?.petBond || {};
  const maxPetLv = Math.max(0, ...Object.values(pb).map(x => Math.min(10, Math.floor((x?.xp || 0) / 100) + 1)));
  const worth = Number(m?.worth || (m?.money || 0) + (m?.bank || 0)) || 0;
  const ends = Object.keys(m?.endings || {}).length || (MSV?.endings || []).filter(e => e.name).length;
  const totalAct = (st.fish || 0) + (st.harvest || 0) + (st.jobDone || 0) + (st.dungeon || 0) + (st.cooked || 0) + (st.merit || 0);
  if (s2.done && ends >= 1 && maxPetLv >= 10) return { id: 'legend', ...PERSONA_TYPES.legend };
  if (totalAct < 5 && !s2.done && !s2.ch && worth < 5000) return { id: 'newbie', ...PERSONA_TYPES.newbie };
  if (s2.done === 'shadow_bearer' || (s2.sac || 0) >= 3) return { id: 'shadow', ...PERSONA_TYPES.shadow };
  if (s2.done === 'dawn_tears' || (s2.mem || 0) >= 3) return { id: 'dawn', ...PERSONA_TYPES.dawn };
  if (s2.done === 'rift_walker' || (s2.shards || 0) >= 10 || (s2.ch || 0) >= 3) return { id: 'clock317', ...PERSONA_TYPES.clock317 };
  if (worth >= 150000 || (st.fireworks || 0) >= 5) return { id: 'tycoon', ...PERSONA_TYPES.tycoon };
  if (maxPetLv >= 5 || (m?.pets || []).length >= 5) return { id: 'petlover', ...PERSONA_TYPES.petlover };
  if ((st.crime || 0) >= 3 || (st.jailwork || 0) >= 2) return { id: 'rogue', ...PERSONA_TYPES.rogue };
  if ((st.fish || 0) >= 20 && (st.fish || 0) >= (st.harvest || 0) && (st.fish || 0) >= (st.dungeon || 0)) return { id: 'angler', ...PERSONA_TYPES.angler };
  if ((st.harvest || 0) + (st.cooked || 0) >= 20) return { id: 'farmer', ...PERSONA_TYPES.farmer };
  if ((st.dungeon || 0) >= 5) return { id: 'hunter', ...PERSONA_TYPES.hunter };
  if ((st.merit || 0) + (st.alms || 0) >= 10) return { id: 'merit', ...PERSONA_TYPES.merit };
  if (m?.gang || (st.jobDone || 0) >= 15) return { id: 'gangster', ...PERSONA_TYPES.gangster };
  if (ends >= 1) return { id: 'bus99', ...PERSONA_TYPES.bus99 };
  return { id: 'dawn', ...PERSONA_TYPES.dawn };
}
const PERSONA_ART = {"legend":"s2_rift_boss","newbie":"s2_pier_friends","dawn":"s2_ch14","shadow":"s2_end_shadow","clock317":"s2_screen_reflect","bus99":"s2_watch","tycoon":"s2_fountain_gear","angler":"s2_pier_friends","farmer":"s2_somjai_home","hunter":"s2_ch12","petlover":"s2_joe_coffee","merit":"s2_ch11","gangster":"s2_ch13","rogue":"s2_shadow_self"};
function drawPersonaCard(cv, m, pr, bgImg) {
  if (!cv || !m || !pr) return;
  const artKey = PERSONA_ART[pr.id] || 's2_ch14';
  if (bgImg === undefined) {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => { if ($('#personaCv') === cv) drawPersonaCard(cv, m, pr, img); };
    img.onerror = () => {};
    img.src = `/assets/ms/${artKey}.webp`;
  }
  const W = 540, H = 960; cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  // 1. Full-bleed manhwa artwork with balanced cinematic gradient
  const bg = c.createLinearGradient(0, 0, W, H); bg.addColorStop(0, pr.bg1); bg.addColorStop(1, pr.bg2);
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  if (bgImg && bgImg.naturalWidth) {
    c.save();
    const sc = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
    const dw = bgImg.naturalWidth * sc, dh = bgImg.naturalHeight * sc;
    c.globalAlpha = 0.50;
    c.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    c.restore();
    const vig = c.createLinearGradient(0, 0, 0, H);
    vig.addColorStop(0, pr.bg1 + 'dd');
    vig.addColorStop(0.28, pr.bg1 + '55');
    vig.addColorStop(0.62, pr.bg2 + 'cc');
    vig.addColorStop(1, '#09090bf5');
    c.fillStyle = vig; c.fillRect(0, 0, W, H);
  }
  // 2. Crisp double gold frame + corner diamonds
  c.strokeStyle = pr.acc + 'cc'; c.lineWidth = 2.5;
  c.beginPath(); c.roundRect(18, 18, W - 36, H - 36, 26); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.20)'; c.lineWidth = 1;
  c.beginPath(); c.roundRect(27, 27, W - 54, H - 54, 20); c.stroke();
  [[34, 34], [W - 34, 34], [34, H - 34], [W - 34, H - 34]].forEach(([cx, cy]) => {
    c.fillStyle = pr.acc; c.beginPath(); c.moveTo(cx, cy - 5); c.lineTo(cx + 5, cy); c.lineTo(cx, cy + 5); c.lineTo(cx - 5, cy); c.closePath(); c.fill();
  });
  // 3. Top Brand + Rarity Pill + Clean Title (NO giant emoji!)
  c.textAlign = 'center';
  c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '600 15px "Kodchasan","Noto Sans Thai",sans-serif';
  c.fillText('✦  LIFETOWN · ชีวิตนี้เลือกได้  ✦', W / 2, 64);
  c.fillStyle = 'rgba(0,0,0,.52)'; c.beginPath(); c.roundRect(W / 2 - 120, 82, 240, 32, 16); c.fill();
  c.strokeStyle = pr.acc; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = pr.acc; c.font = '600 13px "Kodchasan","Noto Sans Thai",sans-serif';
  c.fillText(`${pr.icon}  ${pr.tag}`, W / 2, 103);
  c.save(); c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 14;
  c.fillStyle = '#ffffff'; c.font = '400 30px "Kodchasan","Kodchasan","Noto Sans Thai",sans-serif';
  c.fillText(pr.title, W / 2, 162, W - 72);
  c.restore();
  // Thin gold divider under title
  c.strokeStyle = pr.acc + '88'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(W / 2 - 90, 182); c.lineTo(W / 2 + 90, 182); c.stroke();
  // 4. Spacious Avatar + Pet Showcase Frame (y=205..445 — ZERO text overlap!)
  const spot = c.createRadialGradient(W / 2, 325, 10, W / 2, 325, 145);
  spot.addColorStop(0, pr.acc + '40'); spot.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = spot; c.beginPath(); c.arc(W / 2, 325, 145, 0, 7); c.fill();
  c.save();
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(W / 2 - 115, 206, 230, 224, 28); c.fill();
  c.strokeStyle = pr.acc + 'aa'; c.lineWidth = 2; c.stroke();
  // Ground pedestal shadow inside showcase
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(W / 2, 404, 72, 14, 0, 0, 7); c.fill();
  try {
    const pObj = P.get(myId) || { g: m.gender, lk: m.look || {}, of: m.wearing || '' };
    const hasPet = !!(m.pet && PET_AT?.pets?.[m.pet] && petGet());
    // Scale 1.48 fits character + tall ears/tails cleanly inside y=206..430!
    drawCharTo(c, pObj, hasPet ? W / 2 - 24 : W / 2, 400, 1.48, 'front', 0, 0);
    if (hasPet) {
      const pm = PET_AT.pets[m.pet], C0 = PET_AT.cell;
      petDraw(c, 0, pm.row * C0, C0, C0, W / 2 + 16, 336, 68, 68);
    }
  } catch {}
  c.restore();
  // 5. Player Name & Career cleanly BELOW the showcase (y=466..502)
  const jobNm = G.careers?.[m.career]?.name || 'ชาวเมืองอิสระ';
  c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 8;
  c.fillStyle = pr.acc; c.font = '700 24px "Kodchasan","Noto Sans Thai",sans-serif';
  c.fillText(`« ${m.name || 'ผู้เล่น'} »`, W / 2, 468);
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.82)'; c.font = '400 15px "Kodchasan","Noto Sans Thai",sans-serif';
  c.fillText(`อาชีพ: ${jobNm}`, W / 2, 496);
  // 6. Clean Quote Card (comfortable font, NO horizontal squishing)
  c.fillStyle = 'rgba(10,10,22,.68)'; c.beginPath(); c.roundRect(38, 520, W - 76, 128, 18); c.fill();
  c.strokeStyle = pr.acc + '66'; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = '#ffffff'; c.font = '500 16px "Kodchasan","Noto Sans Thai",sans-serif';
  c.fillText(`"${pr.q1}`, W / 2, 570, W - 104);
  c.fillText(`${pr.q2}"`, W / 2, 608, W - 104);
  // 7. 3 Trait Pills
  c.font = '600 13.5px "Kodchasan","Noto Sans Thai",sans-serif';
  pr.traits.forEach((tr, i) => {
    const bx = 46 + i * 152;
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.roundRect(bx, 670, 142, 34, 17); c.fill();
    c.strokeStyle = pr.acc + '99'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = pr.acc; c.fillText(tr, bx + 71, 692, 128);
  });
  // 8. 3 Live Stat Cards (compact number formatting for big wealth)
  const st = m.stats || {}, maxPetLv = Math.max(0, ...Object.values(m.petBond || {}).map(x => Math.min(10, Math.floor((x?.xp || 0) / 100) + 1)));
  const wVal = Number(m.worth || (m.money || 0) + (m.bank || 0)) || 0;
  const wTxt = wVal >= 1e9 ? `${(wVal / 1e9).toFixed(1)}B LC` : wVal >= 1e6 ? `${(wVal / 1e6).toFixed(1)}M LC` : money(wVal);
  const stats3 = [
    ['💰 ทรัพย์สิน', wTxt],
    [maxPetLv ? '🐾 คู่หูสูงสุด' : '🐟 ตกปลา', maxPetLv ? `Lv.${maxPetLv}/10` : `${st.fish || 0} ตัว`],
    [(m.s2?.shards || 0) > 0 ? '🧩 ความทรงจำ' : '💼 ทำงาน', (m.s2?.shards || 0) > 0 ? `${m.s2.shards} ชิ้น` : `${st.jobDone || 0} รอบ`]
  ];
  stats3.forEach(([lb, val], i) => {
    const bx = 38 + i * 158;
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.roundRect(bx, 726, 148, 80, 14); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.78)'; c.font = '400 13px "Kodchasan","Noto Sans Thai",sans-serif'; c.fillText(lb, bx + 74, 754);
    c.fillStyle = '#fff'; c.font = '600 17px "Kodchasan","Noto Sans Thai",sans-serif'; c.fillText(val, bx + 74, 786, 134);
  });
  // 9. Gold CTA Footer Banner
  const cta = c.createLinearGradient(54, 844, W - 54, 892); cta.addColorStop(0, pr.acc); cta.addColorStop(1, '#fef08a');
  c.fillStyle = cta; c.beginPath(); c.roundRect(54, 844, W - 108, 48, 24); c.fill();
  c.fillStyle = '#111827'; c.font = '600 16px "Kodchasan","Noto Sans Thai",sans-serif';
  c.fillText('ลองเช็กตัวตนของคุณที่ lifetown.asia', W / 2, 874);
}
function personaPanel() {
  const pr = personaOf(me);
  setTimeout(() => drawPersonaCard($('#personaCv'), me, pr), 40);
  return `<h2>🔮 การ์ดตัวตนของคุณใน Lifetown</h2><div class="sub">วิเคราะห์จากตัวเลือกเนื้อเรื่องและสไตล์การใช้ชีวิตจริงของคุณ · มีทั้งหมด 14 แบบ (12 หลัก + 2 ลับ)</div>
    <div style="display:flex;justify-content:center;margin:8px 0"><canvas id="personaCv" width="540" height="960" style="width:270px;height:480px;border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.35)"></canvas></div>
    <div class="grid2" style="margin-top:8px">${B('📸 เซฟรูปการ์ด (9:16)', { fn: 'savePersona' }, 'primary')}${B('📋 คัดลอกข้อความแชร์', { fn: 'copyPersona' }, 'good')}</div>`;
}
function storyTabs() {
  return `<div class="storyTabs">${B('💞 ชาวเมือง', { fn: 'openFolks' }, panel.kind === 'folks' && panel.tab !== 'story' ? 'primary' : '')}${B(`📖 เนื้อเรื่อง${STORIES.some(x => x.state === 'on') ? ' •' : ''}`, { fn: 'openStories' }, panel?.tab === 'story' ? 'primary' : '')}${B('📕 เรื่องหลัก', { fn: 'openMain' }, panel.kind === 'ms' ? 'primary' : '')}</div>`;
}
function msPanel() {
  const v = MSV; if (!v) return `<h2>📕 เรื่องหลัก</h2><div class="sub">กำลังโหลด...</div>`;
  const st = v.step, f = st?.npc && folkById(st.npc);
  const chs = v.chs.map((t, i) => { const done = i < v.ch || v.end; return `<div class="msCh ${done ? 'done' : i === v.ch ? 'on' : ''}" style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span>${done ? '✅' : i === v.ch ? '▶' : '🔒'} บทที่ ${i + 1} · ${esc(t)}</span>${(done || me.admin) ? B('🎬 ดูย้อนหลัง', { t: 'ms', a: 'replay', ch: i }) : ''}</div>`; }).join('');
  const npcCard = f ? `<div style="display:flex;align-items:center;gap:8px;margin:6px 0;padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.55)">${folkFace(f, 44)}<div><b>${esc(f.name)}</b>${f.about ? `<small style="display:block">${esc(f.about)}</small>` : ''}${f.doing ? `<small style="display:block">📌 ตอนนี้อยู่ที่: ${esc(f.doing)}</small>` : ''}</div></div>` : '';
  const act = !st ? '' : st.k === 'choice' ? B('💬 ตัดสินใจ', { fn: 'msAsk' }, 'primary') : st.k === 'scene' ? B('🎬 ดูฉากต่อ', { fn: 'msAdv' }, 'primary')
    : `${st.nav ? B('📍 นำทาง', { fn: 'storyGuide', at: st.nav }) : (f && f.npc != null ? B('📍 หาตัว', { fn: 'folkGo', id: f.npc, fid: f.id, x: f.x, y: f.y, area: f.area, name: f.name }) : '')}${B({ talk: '💬 คุยตอนนี้', go: '🔍 สำรวจตรงนี้', give: '🎁 ให้ตอนนี้', do: '✅ รายงานผล' }[st.k] || '▶ ต่อ', { fn: 'msAdv' }, 'primary')}`;
  const cur = v.end ? `<div class="msNow"><b>🏁 จบรอบที่ ${v.run} แล้ว</b><small>อยากรู้ว่าถ้าเลือกต่างไปจะเป็นยังไง? เริ่มรอบใหม่ได้เลย เงิน บ้าน อาชีพ ไอเทม และความสนิทยังอยู่ครบ</small>${B(`🔁 เริ่มเนื้อเรื่องรอบที่ ${v.run + 1}`, { fn: 'msNew' }, 'primary')}</div>`
    : `<div class="msNow"><b>บทที่ ${v.ch + 1} "${esc(v.chs[v.ch])}" · ขั้น ${v.si + 1}/${v.sn}</b><small>${esc(msHint(st))}</small>${npcCard}<div class="rowf" style="margin-top:6px">${act}</div></div>`;
  const ends = v.endings.map(e => `<div class="msEnd ${e.name ? 'got' : ''}">${e.name ? `<img src="/assets/end/${e.k}.webp" alt="" loading="lazy">` : '<i>❔</i>'}<b>${e.tag}</b><small>${e.name ? esc(e.name) + ` · รอบ ${e.run}` : esc('คำใบ้: ' + e.hint)}</small></div>`).join('');
  const bonds = v.b.filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([id, n]) => `<span class="msBond">${esc(msNm(id) || id)} ${n > 0 ? '❤️'.repeat(Math.min(5, Math.ceil(n / 2))) : '💔'}${v.love === id ? ' 💘' : ''}</span>`).join('');
  const mem = v.log.length ? v.log.map(([c, t]) => `<div class="msMem">บท ${c + 1}: ${esc(t)}</div>`).join('') : '<small>ยังไม่ได้ตัดสินใจอะไร</small>';
  return `<h2>📕 สาย 99 ไม่เคยถึงปลายทาง</h2>${storyTabs()}<div class="sub">เรื่องหลักของคุณเอง · รอบที่ ${v.run} · 🧩 ความจริง ${v.clues}/5 · ทุกการเลือกมีผลกับคนในเมืองและฉากจบ</div>
    ${cur}<details class="storyGroup"><summary>📖 ${window.LT_LANG === 'en' ? 'Chapters' : 'รายชื่อบท'} · ${v.chs.length}</summary><div class="msChs">${chs}</div></details>
    <div class="grid2" style="margin:8px 0">${B(`🕵️ ความลับเมือง (${(me.eggsFound || []).length}/18)`, { fn: 'openEggBook' }, 'primary')}${B('🔍 ถอดรหัสความทรงจำ', { fn: 'openMemLock' }, 'good')}</div>
    ${(v.endings.some(e => e.name) || me.admin) ? `<div class="jobbox ok" style="margin:8px 0"><b>🌟 ภาคต่อ: หลังเที่ยวสุดท้าย (บทที่ 9–10)</b><br><small>${me.ep?.done ? '🏆 จบบทที่ 10 «ผู้พิทักษ์เมือง» แล้ว!' : (me.ep?.st || 0) >= 1 ? '✅ ผ่านบทที่ 9 แล้ว! เลือกชะตาของเมืองในบทที่ 10 ด้านล่าง' : 'บทที่ 9 «สถานีที่หายไป»: ไขมินิเกม 🔍 ถอดรหัสความทรงจำ เพื่อเปิดบันทึกผู้สร้างเมือง (รับ 6,000 LC + 💎20)'}</small>${(me.ep?.st || 0) >= 1 && !me.ep?.done ? `<div class="grid2" style="margin-top:6px">${B('🌟 เป็นผู้พิทักษ์เมือง', { t: 'epilogue', op: 'choose', id: 'guardian' }, 'primary')}${B('🏗️ เปิดประตูเมือง', { t: 'epilogue', op: 'choose', id: 'architect' }, 'good')}</div>` : ''}</div>
    ${G.s2 ? (() => {
      const s2 = me.s2 || { ch: 0, st: 0, mem: 0, sac: 0, done: '', shards: 0, dDay: '' };
      const ci = Math.min(s2.ch || 0, G.s2.length - 1), curC = G.s2[ci], st0 = !s2.done && curC ? curC.steps?.[s2.st || 0] : null;
      const atFinale = !s2.done && curC?.choices && (s2.st || 0) >= (curC.steps?.length || 0);
      const GL = { shards: '🧩 เศษความทรงจำ', fish: '🐟 ตกปลา', harvest: '🌾 เก็บเกี่ยวผัก', dungeon: '⛏️ ลงถ้ำสมบัติ', jobDone: '💼 ทำงานสำเร็จ', cooked: '🍳 ทำอาหาร', merit: '🙏 ทำบุญ/ใส่บาตร', missions: '📋 ภารกิจรายวัน' };
      const gRows = (!s2.done && (s2.st || 0) === 0 && curC?.gate) ? Object.entries(curC.gate).map(([k, need]) => { const cur = k === 'shards' ? (s2.shards || 0) : (me.stats?.[k] || 0); return { k, need, cur, ok: cur >= need }; }) : [];
      const gated = !me.admin && gRows.some(r => !r.ok);
      const dToday = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      const dRead = s2.dDay === dToday;
      const dailyBox = `<div class="msNow" style="background:#fff7e6;border-color:#f59e0b;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div><b>💌 จดหมายประจำวันจากชาวเมือง</b><small style="display:block">สะสม 🧩 เศษความทรงจำแล้ว <b>${s2.shards || 0}</b> ชิ้น · อ่านได้วันละ 1 ฉบับ (+1 🧩 +250 LC)</small></div>${(!dRead || me.admin) ? B('💌 อ่านจดหมายวันนี้', { t: 's2', op: 'daily' }, 'good') : '<span class="tag">อ่านของวันนี้แล้ว ✓</span>'}</div>`;
      const nowBox = s2.done
        ? `<div class="msNow" style="background:#efe8ff;border-color:#7c4dff"><b>🏆 จบเนื้อเรื่องหลัก ซีซัน 2 «เงาใต้เมือง» แล้ว!</b><small>คุณปลดล็อกฉากจบแล้ว · แตะ 🎬 ดูย้อนหลัง ได้ทุกบท</small></div>`
        : atFinale
          ? `<div class="msNow" style="background:#efe8ff;border-color:#7c4dff"><b>🌅 บทที่ 18 · เลือกบทสรุปซีซัน 2</b><small>ทุกการตัดสินใจพาคุณมาถึงตรงนี้แล้ว เลือกตอนจบด้วยหัวใจของคุณเอง</small><div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">${curC.choices.map(ch => B(ch.t, { t: 's2', op: 'choose', id: ch.id }, 'primary')).join('')}</div></div>`
          : gated
            ? `<div class="msNow" style="background:#f3efff;border-color:#a78bfa"><b>🔒 ปลดล็อกบทที่ ${curC.ch} "${esc(curC.t)}"</b><small>ทำกิจกรรมในเมืองและอ่านจดหมายรายวันเพื่อปลดล็อกบทถัดไป:</small><div style="margin-top:6px;display:flex;flex-direction:column;gap:4px">${gRows.map(r => `<div style="font-size:12px">${r.ok ? '✅' : '⏳'} ${GL[r.k] || r.k}: <b>${Math.min(r.cur, r.need)}/${r.need}</b></div>`).join('')}</div></div>`
            : st0 ? `<div class="msNow" style="background:#efe8ff;border-color:#7c4dff"><b>${curC.icon} บทที่ ${curC.ch} "${esc(curC.t)}" · ขั้น ${(s2.st || 0) + 1}/${curC.steps.length}</b><small>${esc(st0.label || '')}${st0.k === 'give' ? ` (มี ${(me.inv?.[st0.item] || 0)}/${st0.n || 1})` : ''}</small><div class="rowf" style="margin-top:6px">${st0.at ? B('📍 นำทาง', { fn: 'storyGuide', at: st0.at }) : ''}${B(st0.k === 'choice' ? '💬 ตัดสินใจ' : st0.k === 'give' ? '🎁 มอบของ' : st0.k === 'go' ? '🔍 สำรวจตรงนี้' : '🎬 เล่นฉากนี้', { t: 's2', op: 'adv' }, 'primary')}</div></div>` : '';
      return `<div class="jobbox" style="margin:8px 0;border-color:#7c4dff;background:linear-gradient(180deg,#f5f0ff,#fff)"><b>🌌 เนื้อเรื่องหลัก ซีซัน 2 «เงาใต้เมือง · เสียงเรียกตอน 03:17» (บทที่ 11–18)</b>${me.admin ? `<div style="margin:6px 0">${B('🌑 เปิดอีเวนต์ทั้งเมือง: เงา 03:17 บุกน้ำพุ (Admin)', { t: 'rift', op: 'start' }, 'primary')}</div>` : ''}<div class="sub" style="margin:2px 0 6px">8 บทเต็ม · ผูกพันชาวเมืองระยะยาว · 3 ฉากจบระดับตำนาน · รางวัลรวม 114,000 LC + 💎290</div>${dailyBox}${nowBox}${G.s2.map((c, i) => { const dn = i < (s2.ch || 0) || !!s2.done, on = !s2.done && i === (s2.ch || 0); return `<div class="msCh ${dn ? 'done' : on ? 'on' : ''}" style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:4px"><span>${dn ? '✅' : on ? c.icon : '🔒'} บทที่ ${c.ch} · ${esc(c.t)}</span>${(dn || me.admin) ? B('🎬 ดูย้อนหลัง', { t: 's2', op: 'replay', i }) : ''}</div>`; }).join('')}</div>`;
    })() : ''}` : ''}
    ${G.s3 && (me.admin || G.s3.open && me.s2?.done) ? s3Box() : ''}
    <div style="margin:8px 0">${B('🔮 ดูการ์ดตัวตนของฉัน (14 แบบ · แชร์ลง Story/TikTok)', { fn: 'openPersona' }, 'good')}</div>
    <details class="storyGroup"><summary>🏆 สมุดฉากจบ ${v.endings.filter(e => e.name).length}/${v.endings.length}</summary><div class="msEnds">${ends}</div></details>
    ${bonds ? `<h3>💞 ความผูกพันในรอบนี้</h3><div class="msBonds">${bonds}</div>` : ''}<h3>📝 ความทรงจำรอบนี้</h3>${mem}`;
}
Object.assign(FN, {
  postPaperAd(m) { const gold = !!m?.gold; const txt = prompt(gold ? '🌟 เขียนพาดหัวกรอบทองหน้าหนึ่ง (ไม่เกิน 80 ตัวอักษร · ใช้ 💎20):' : '📝 เขียนข่าว/ประกาศลงหนังสือพิมพ์ (ไม่เกิน 80 ตัวอักษร · ใช้ 2,000 LC):'); if (txt && txt.trim()) send({ t: 'paperad', text: txt.trim(), gold }); },
  openPersona() { openPanel({ kind: 'persona' }); },
  savePersona() {
    const cv = $('#personaCv'); if (!cv) return;
    cv.toBlob(async blob => {
      if (!blob) return toast('สร้างรูปไม่สำเร็จ ลองใหม่อีกครั้ง', '⚠️', false);
      const file = new File([blob], 'lifetown-persona.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'การ์ดตัวตน Lifetown', text: 'ลองเช็กตัวตนของคุณใน Lifetown ได้ที่ https://lifetown.asia/' }); return; } catch {}
      }
      const u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = 'lifetown-persona.png'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 3000);
      toast('📸 บันทึกรูปการ์ด 9:16 เรียบร้อย! เอาไปลง Story / TikTok ได้เลย!', '🔮');
    }, 'image/png');
  },
  copyPersona() {
    const pr = personaOf(me);
    const txt = `🔮 ตัวตนของฉันใน Lifetown คือ «${pr.icon} ${pr.title}» (${pr.tag})\n"${pr.q1}"\nลองเข้ามาเล่นแล้วเช็กการ์ดตัวตนของตัวเองได้ที่ 👉 https://lifetown.asia/ #LifetownTH`;
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(() => toast('📋 คัดลอกข้อความแชร์เรียบร้อย!', '🔮')).catch(() => prompt('คัดลอกข้อความนี้ได้เลย:', txt));
    else prompt('คัดลอกข้อความนี้ได้เลย:', txt);
  },
  openMain() { send({ t: 'folks' }); send({ t: 'ms', a: 'view' }); openPanel({ kind: 'ms' }); },
  msAdv() { send({ t: 'ms', a: 'adv' }); },
  msAsk() { const st = MSV?.step; if (st?.k === 'choice') msShow({ title: MSV.chs[MSV.ch], lines: [{ s: st.npc, nm: msNm(st.npc), x: st.q }], opts: st.opts }); },
  msNew() { if (confirm('เริ่มเนื้อเรื่องรอบใหม่?\nรีเซ็ตแค่ความคืบหน้าเรื่องหลัก · เงิน บ้าน อาชีพ ไอเทม ความสนิท และสมุดฉากจบยังอยู่ครบ')) send({ t: 'ms', a: 'new' }); },
});
// 🎬 cutscene: letterbox, the speaker's face, typed text, tap to go on; choices / chapter end / ending card at the end
let msQ = null, msCam = null;
// 💬 story as phone chat: a short bubble from the next story person; red dot until opened
const chatCliff = () => !lsGet('lt_hoodMet') && (!!me?.nb?.egg && !me.nb.egg.h || hoodOn());   // day-1 cliffhanger (egg waiting) until you meet the stranger
const chatKey = () => (MSV?.step && !MSV.end ? `${MSV.run}.${MSV.ch}.${MSV.si}` : '') + (chatCliff() ? hoodOn() ? 'h' : 'c' : '');
const chatNew = () => { const k = chatKey(); try { return !!k && localStorage.getItem('lt_chatSeen') !== k; } catch { return false; } };
function chatSeen() { if (chatCliff() && !lsGet('lt_hoodDue')) lsSet('lt_hoodDue', hoodDay()); try { localStorage.setItem('lt_chatSeen', chatKey()); } catch { } $('#phoneBtn')?.classList.toggle('has', false); }
function chatBody() {
  const v = MSV, cl = chatCliff() ? `<div class="chRow"><small>🔒 ไม่ระบุชื่อ</small><div class="chBub"><b>ไม่ระบุชื่อ</b>${hoodOn() ? 'ฉันรออยู่แล้ว ที่วัด ตรงทางเข้า 🕯️<br>มาคนเดียวนะ' : 'ฉันรู้แล้วว่าใครอยู่เบื้องหลังเรื่องนี้... แต่ตอนนี้คุยไม่ได้<br>พรุ่งนี้มาเจอฉันที่วัด ตรงทางเข้า 🥚 ไข่ก็จะฟักพอดี'}</div></div>` : '';
  if (!v?.step || v.end) return cl || '<div class="sub">ยังไม่มีข้อความใหม่</div>';
  const st = v.step, who = st.npc ? msNm(st.npc) || 'ไม่ระบุชื่อ' : 'ไม่ระบุชื่อ';
  return `<div class="chRow"><small>📖 บทที่ ${v.ch + 1}: ${esc(v.chs[v.ch] || '')}</small><div class="chBub"><b>${esc(who)}</b>${esc(msHint(st))}</div></div>${cl}`;
}
// 📕 one line under today's quests: where the main story is at; tap opens it
function msHud() {
  const el = $('#msLine'), v = MSV; if (!el) return;
  const qb = $('#qBox'); if (qb && el.parentElement === qb && qb.parentElement) qb.parentElement.insertBefore(el, qb.nextSibling);   // 📖 under today's quests
  el.classList.toggle('hidden', !v);
  if (v && (v.end || !v.step)) el.innerHTML = `<i>📕</i><span><b>สาย 99 · จบรอบที่ ${v.run || 1} แล้ว</b><em>แตะดูย้อนหลัง · สมุดฉากจบ · เล่นรอบใหม่</em></span><u class="msFold">‹</u>`;
  if (chatNew()) { $('#phoneBtn')?.classList.add('has'); if (msHud.k !== chatKey()) { msHud.k = chatKey(); toast('💬 มีข้อความใหม่ในมือถือ', '💬', false); try { FX.play('chime'); navigator.vibrate?.(60); } catch { } } }
  if (v?.step && !v.end) {
    el.innerHTML = `<i>📖</i><span><b>บทที่ ${v.ch + 1}: ${esc(v.chs[v.ch] || '')}</b><em>${esc(msHint(v.step))}</em></span><u class="msFold">‹</u>`;
    if (v.ch === 0 && v.si === 0 && !nbActive() && !ngOn() && !obPopupBlocked()) {
      let seenI = ''; try { seenI = localStorage.getItem('lt_ms_intro') || ''; } catch { }
      if (!seenI && popOnce()) {
        try { localStorage.setItem('lt_ms_intro', '1'); } catch { }
        popup('📕 <b>เมืองนี้มีเนื้อเรื่องหลักด้วยนะ!</b><br>«สาย 99 ไม่เคยถึงปลายทาง» มี 8 บท 6 ฉากจบ พร้อมรางวัลเงินและเพชร', [['📕 เริ่มบทที่ 1 เลย', 'primary', () => FN.openMain()], ['ไว้ทีหลัง', '', () => { }]], 15000, 'soft');
      }
    }
  }
}
$('#msLine')?.addEventListener('click', e => {
  e.stopPropagation(); FX.play('click'); const el = $('#msLine');
  if ((!document.body.classList.contains('hw') || document.body.classList.contains('farm')) && (e.target.closest('.msFold') || el.classList.contains('fold'))) { const f = el.classList.toggle('fold'); try { localStorage.setItem('lt_ms_fold', f ? '1' : ''); } catch { } return; }   // ‹ หุบ / แตะ 📖 เพื่อขยาย
  msGo();
});
// the next step of the main story (also a sign: public/nextgoal.js)
function msGo() {
  const st = MSV?.step, f = st?.npc && folkById(st.npc);   // 📍 a step with a place/person: walk there by itself (the panel only when there's nowhere to go)
  if (st && !MSV.end && st.k !== 'scene' && st.k !== 'choice') {
    const g0 = guide; if (st.nav) setGuide(st.nav, false, true); else if (f && f.npc != null) FN.folkGo({ id: f.npc, fid: f.id, x: f.x, y: f.y, area: f.area, name: f.name });
    if (guide && guide !== g0 && !guide.here) return;
  }
  if (st && !MSV.end && st.k === 'choice') return FN.msAsk();   // ❓ a decision: straight to the choice screen
  FN.openMain();
}
try { if (localStorage.getItem('lt_ms_fold')) $('#msLine')?.classList.add('fold'); } catch { }
// 📜 today's quests box: as wide as the chat box
// 🤝 today's town co-op goal: everyone's progress together, and your share
let COOPV = null;
function coopHud(m) {
  COOPV = m; const el = $('#coopLine'); if (!el) return; el.classList.remove('hidden');
  el.innerHTML = `<i>🤝</i><span><b>ทั้งเมือง: ${m.icon} ${esc(m.name)} ${m.got.toLocaleString()}/${m.n.toLocaleString()}${m.done ? ' ✅' : ''}</b><em>${m.done ? (m.me >= m.min ? `สำเร็จแล้ว! คุณช่วย ${m.me} ${m.unit} ได้ 💎${m.gems}` : 'สำเร็จแล้ว! พรุ่งนี้มาช่วยกันใหม่') : `คุณช่วยแล้ว ${m.me} ${m.unit} · ช่วยครบ ${m.min} ได้ 💎${m.gems}`}</em><s><u style="width:${Math.round(m.got / m.n * 100)}%"></u></s></span>`;
}
$('#coopLine')?.addEventListener('click', e => { e.stopPropagation(); FX.play('click'); const m = COOPV; if (m) toast(`🤝 เป้าหมายวันนี้ของทั้งเมือง: ${m.name} ให้ครบ ${m.n.toLocaleString()} ${m.unit} · ใครช่วย ${m.min} ${m.unit}ขึ้นไป ได้ 💎${m.gems} ตอนครบ · เปลี่ยนเป้าทุกวัน`, '🤝'); });
// 💼 first job: unemployed players who finished the starter path get a line under the quests + a once-a-day nudge from พี่ฟ้า
const FIRST_JOBS = ['police', 'courier', 'chef', 'mechanic', 'photographer'];
function jobPick() {
  try { localStorage.setItem('jobNudge_' + new Date().toDateString(), 1); } catch { }
  const picks = FIRST_JOBS.filter(id => G.careers[id] && !(G.careers[id].need || []).length).slice(0, 4);
  dialog({ name: 'พี่ฟ้า', face: 'office_f', lines: ['[h]มีงานทำแล้วได้เงินทุกวัน เลเวลอาชีพขึ้นยิ่งได้เยอะ!', 'งานพวกนี้สมัครได้เลย ไม่ต้องมีใบอะไร เลือกมาสักงานสิจ๊ะ พี่พาเดินไปหาคนรับสมัคร'],
    choices: [...picks.map(id => { const c = G.careers[id], stf = STAFF.find(x => x.career === id && !x.keeper);
      return { label: `${c.icon} ${c.name}`, cls: 'good', fn: () => { dialogClose(); FN.guide({ key: stf ? stf.st : c.where }); toast(`เดินตามลูกศร แล้วคุยกับ${stf?.short || 'เจ้าหน้าที่'}เพื่อสมัครเป็น${c.name}`, '💼'); } }; }),
      { label: '📋 ดูงานทั้งหมด', fn: () => { dialogClose(); openPanel({ kind: 'career' }); } }, { label: '👋 ไว้ทีหลัง', fn: dialogClose }] });
}
$('#jobLine')?.addEventListener('click', e => { e.stopPropagation(); FX.play('click'); me?.career === 'none' ? jobPick() : openPanel({ kind: 'career' }); });
const resignAsk = () => { const c = G.careers[me?.career]; if (c && confirm(`ลาออกจาก${c.name}?\nเลเวลอาชีพยังเก็บไว้ · สมัครงานใหม่ได้หลังรอ 5 นาที`)) send({ t: 'resign' }); };
setInterval(() => {
  const el = $('#jobLine'), on = !!(G && me && me.career === 'none' && !nbActive()), c = G && me && G.careers[me.career]; if (!el) return;
  el.classList.toggle('hidden', !(on || (c && me.career !== 'none' && !nbActive()))); el.classList.toggle('emp', !on);   // (farm HUD: the job shortcut lives on the 📈 EXP bar)
  const h = on ? '<i>💼</i><span><b>ยังว่างงาน</b><em>แตะเลือกงานแรก พี่ฟ้าพาไปสมัคร</em></span>' : c ? `<i>${c.icon}</i><span><b>${esc(c.name)} Lv.${me.lv || 1}</b><em>แตะดูงานของฉัน · เปลี่ยนงาน · ลาออก</em></span>` : '';
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
  if (!on || ngOn() || obPopupBlocked()) return;
  const k = 'jobNudge_' + new Date().toDateString(); let seen = 1; try { seen = localStorage.getItem(k); } catch { }
  if (!seen && performance.now() - lastInput > 3000 && (window.__jobT = (window.__jobT || 0) + 1) > 20) { try { localStorage.setItem(k, 1); } catch { } jobPick(); }   // ~40 s into the session, while idle
}, 2000);
// a speaker standing in the same map as you: the cutscene plays over the real town (camera on them) instead of a painted backdrop
const msWho = id => { const m = id && P.get(myId), a = m && areaOf(m.x, m.y)?.id; return a ? [...P.values()].find(p => p.fid === id && areaOf(p.x, p.y)?.id === a) : null; };
function msBgOf(ch, st) {   // season 1 pictures per chapter/step (n_* = the drawn scenes made per story line)
  if (ch === 0) return (st === 0 || st === 6) ? 'n_ticket_wake' : st <= 2 ? 'ch1_hosp' : st === 3 ? 'n_ticket_somjai' : st === 4 ? 'ch1' : 'n_sign';   // 5: พี่ดำ hooks the 99 sign
  if (ch === 1) return st === 1 ? 'n_joe_cafe' : (st === 3 || st === 4) ? 'ch2_pier' : st === 5 ? 'n_bbq' : 'ch2';
  if (ch === 2) return (st === 0 || st === 5) ? 'ch3_choei' : (st === 3 || st === 4) ? 'n_flashlight' : 'ch3';
  if (ch === 3) return st <= 2 ? 'n_detective' : 'ch4';
  if (ch === 4) return st === 0 ? 'n_fortune' : (st === 1 || st === 2) ? 'ch5_temple' : 'ch5';
  if (ch === 5) return st >= 4 ? 'ch6_merit' : st >= 1 ? 'n_porch_cry' : 'ch6';
  if (ch === 6) return st <= 1 ? 'n_sign' : st === 3 ? 'n_underwater' : (st === 2 || st === 5) ? 'ch7_pier' : 'ch7';
  if (ch === 7) return st <= 1 ? 'n_choei_bus' : st === 2 ? 'ch8_talk' : st === 3 ? 'n_bus_night' : 'n_drive_bus';
  return 'n_welcome';
}
function msCut(m) {
  const lines = [...(m.lines || [])];
  if (m.fin) lines.push({ x: `📕 จบบทที่ ${m.fin.n} "${m.fin.t}" · ได้ ${money(m.fin.pay)}`, sys: 1 });
  if (m.end) lines.push({ x: `— ${m.end.icon} ฉากจบ —`, sys: 1 }, ...m.end.lines);
  FX.play(m.end ? 'levelup' : m.fin ? 'chime' : 'click');
  msShow({ title: m.title, lines, end: m.end, ch: m.ch, st: m.st, bg: m.bg, replay: m.replay });
}
function msShow(q) {
  closePanel(); dialogClose();
  let ov = $('#msCut');
  if (!ov) {
    ov = document.createElement('div'); ov.id = 'msCut';
    ov.innerHTML = '<i class="msBar"></i><div class="msTitle"></div><div class="msBox"><div class="msFace"></div><div class="msTxt"><b class="msName"></b><p></p><div class="msOpts"></div></div></div><button type="button" class="msSkip">ข้าม ⏭</button><i class="msBar b"></i>';
    document.body.appendChild(ov);
    ov.onclick = e => { if (e.target.closest('.msOpts button')) return; if (e.target.closest('.msSkip')) { msQ.i = msQ.lines.length - 1; msQ.typed = 1; return msLine(); } msTap(); };
  }
  ov.classList.remove('hidden'); ov.dataset.ch = q.bus99 ? '99' : q.side ? 'ev' : MSV?.ch ?? 0; if (q.bus99) bus99Bg(ov);
  const msBg = !q.end && !q.bus99 && !q.side ? (q.bg ? `/assets/ms/${q.bg}.webp` : (q.ch == null && (MSV?.end || String(q.title || '').includes('บทส่งท้าย'))) ? '/assets/ms/epilogue.webp' : `/assets/ms/${msBgOf(q.ch ?? MSV?.ch ?? 0, q.st ?? MSV?.si ?? 0)}.webp`) : '';
  ov.style.backgroundImage = q.end ? `url(/assets/end/${q.end.k}.webp)` : msBg ? `url(${msBg})` : ''; ov.classList.toggle('endBg', !!(q.end || msBg)); ov.classList.toggle('msArt', !!msBg);
  const w = !q.end && !msBg && q.lines.some(l => msWho(l.s)), m = P.get(myId); ov.classList.toggle('world', w); document.body.classList.toggle('msw', w);
  msCam = w && m ? { cx: camS.x || m.rx, cy: camS.y || m.ry, x: m.rx, y: m.ry } : null;
  msVid(q.end ? 'end/' + q.end.k : msBg && msBg.match(/ms\/(\w+)\.webp/)?.[1]);
  msQ = { ...q, i: 0 }; ov.querySelector('.msTitle').textContent = q.title ? `${q.side ? '' : '📕 '}${q.title}` : ''; msLine();
}
const MS_VID = new Set(['n_porch_cry', 'n_shadow_hug', 's3_spirit', 'end/true']);   // (end/<k> = an ending's picture in assets/end)   // 🎬 story scenes that move: assets/ms/<key>.mp4 plays once over its still picture (muted), then rests on its last frame
function msVid(k) {
  const ov = $('#msCut'); let v = ov.querySelector('.msVid');
  if (!k || !MS_VID.has(k)) { if (v) { v.pause(); v.remove(); } return; }
  if (v?.dataset.k === k) return;
  if (!v) { v = document.createElement('video'); v.className = 'msVid'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); ov.prepend(v); }
  v.dataset.k = k; v.src = `/assets/${k.includes('/') ? k : 'ms/' + k}.mp4`; v.play().catch(() => { });
}
function msLine() {
  const ov = $('#msCut'), l = msQ.lines[msQ.i] || { x: '' }, f = l.s && folkById(l.s), p = ov.querySelector('.msTxt p'), last = msQ.i >= msQ.lines.length - 1;
  if (l.bg && !msQ.end) { ov.style.backgroundImage = `url(/assets/ms/${l.bg}.webp)`; ov.classList.add('endBg', 'msArt'); msVid(l.bg); }
  ov.querySelector('.msFace').innerHTML = l.pf || (f ? folkFace(f, 72) : '');   // pf: a ready-made face (bus 99 passengers)
  if (msCam) { const w = msWho(l.s) || P.get(myId); if (w) { msCam.x = w.rx; msCam.y = w.ry + VH * .16 / TS; } }
  ov.querySelector('.msName').textContent = l.s ? l.nm || msNm(l.s) : '';
  ov.classList.toggle('narr', !l.s); ov.classList.toggle('sys', !!l.sys);
  const html = msHtml(l.x), plain = html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  clearInterval(msQ.tm); let n = 0; msQ.typed = 0; p.textContent = '';
  const done = () => { clearInterval(msQ.tm); msQ.typed = 1; p.innerHTML = html; if (last) msTail(); };
  if (msQ.fast) done(); else msQ.tm = setInterval(() => { n += 2; if (n >= plain.length) done(); else p.textContent = plain.slice(0, n); }, 28);
  msQ.done = done; ov.querySelector('.msOpts').innerHTML = '';
}
function msTail() {   // what comes after the last line: choices, the ending card, or nothing (tap closes)
  const box = $('#msCut .msOpts');
  if (msQ.s2opts) { box.innerHTML = msQ.s2opts.map(o => `<button type="button" data-s2="${esc(o.id)}">${esc(o.t)}</button>`).join(''); box.querySelectorAll('[data-s2]').forEach(b => b.onclick = () => { FX.play('click'); const id = b.dataset.s2; msClose(); send({ t: 's2', op: 'pick', id }); }); }
  if (msQ.s3opts) { box.innerHTML = msQ.s3opts.map(o => `<button type="button" data-s3="${esc(o.id)}">${esc(o.t)}</button>`).join(''); box.querySelectorAll('[data-s3]').forEach(b => b.onclick = () => { FX.play('click'); const id = b.dataset.s3; msClose(); send({ t: 's3', op: 'pick', id }); }); }
  if (msQ.opts) box.innerHTML = msQ.opts.map(o => `<button type="button" data-i="${o.i}">${esc(o.t)}</button>`).join('');
  else if (msQ.end) { const e = msQ.end; box.innerHTML = `<div class="msCard"><i>${e.icon}</i><b>${e.tag} Ending</b><span>"${esc(e.name)}"</span><small>${e.isNew ? '✨ ปลดล็อกฉากจบใหม่! ' : ''}สะสมแล้ว ${e.n}/${e.total}</small></div><button type="button" data-go="1">📕 ดูสมุดฉากจบ</button>`; }
  box.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => { msClose(); send({ t: 'ms', a: 'adv', c: +b.dataset.i }); });   // too far from the npc: a toast says so, and the panel button asks again
  box.querySelector('[data-go]')?.addEventListener('click', () => { msClose(); FN.openMain(); });
}
function msTap() {
  if (!msQ) return;
  if (!msQ.typed) return msQ.done();
  if (msQ.i < msQ.lines.length - 1) { msQ.i++; return msLine(); }
  if (msQ.opts || msQ.s2opts || msQ.s3opts || msQ.end) return;   // wait for a button
  if (msQ.s3) { const q = msQ; msClose(); return q.s3quiz ? s3Quiz() : q.s3mg ? s3Mg(q.s3mg) : q.more ? send({ t: 's3', op: 'adv' }) : FN.openMain(); }
  const side = msQ.side, s2 = msQ.s2; msClose(); if (s2) return FN.openMain(); if (side) return;   // s2 / townsfolk scene: do not advance S1
  const st = MSV?.step; if (st?.k === 'scene') FN.msAdv(); else if (st) toast(msHint(st), '📕');   // scenes play on by themselves; otherwise a toast says what's next (no panel to close)
}
// 🎭 townsfolk scenes: walk into a place and sometimes catch the locals living their lives (once per scene per game day)
const NEV = [
  // 📕 rumours about the secret tomes: only for players who have not found one yet (nt)
  { id: 'tome_lib', rk: 'inn', nt: 1, t: 'ชั้นหนังสือที่ว่างเปล่า', L: [[0, 'ชั้นหนังสือแถวหลังมีช่องว่างเรียงกันสิบช่อง ฝุ่นยังไม่ทันจับ'], ['d_detective', 'ผมสืบมาสามคืนแล้ว ตำราสิบเล่มหายไปพร้อมกันในคืนเดียว'], ['d_detective', 'แปลกตรงที่... ยามบอกว่าเห็นแสงวิบวับหน้าประตูหอสมุด ตอนดึกๆ'], ['d_detective', '{n} ถ้าคุณนอนดึก ลองไปยืนดูหน้าประตูหอสมุดสิ']] },
  { id: 'tome_bar', rk: 'bar', nt: 1, h: [18, 4], t: 'หนังสือลอยได้', L: [['d_bartender', 'เมื่อคืนมีลูกค้าเมามาเล่าว่าเห็นหนังสือลอยได้หน้าหอสมุด'], ['d_thug', 'ฮ่าๆ หนังสือลอยได้ เจ๊แอนเชื่อเหรอ'], ['d_bartender', 'ก็เขาจ่ายค่าเหล้าเป็นหน้ากระดาษเก่าๆ มีรูปตาวาดอยู่น่ะสิ'], ['d_bartender', '{n} อยากดูไหม... อ้าว มันหายไปตั้งแต่เช้าแล้วนี่']] },
  { id: 'tome_bake', rk: 'bakery', nt: 1, h: [6, 12], t: 'พี่ภูมิหน้าซีด', L: [['d_cstore2', 'หาว... เมื่อคืนผมไปอ่านหนังสือที่หอสมุดจนเขาปิด'], ['mprang', 'พี่ภูมิเจออะไรมาหรือเปล่า หน้าซีดเชียว'], ['d_cstore2', 'ตอนเดินกลับดึกๆ มีประกายวิบวับข้างประตูหอสมุด... ผมกลัวเลยวิ่งหนี'], ['d_cstore2', '{n} อย่าบอกใครนะ ผมว่ามันเหมือนรอใครสักคนอยู่']] },
  { id: 'bar1', rk: 'bar', h: [18, 4], t: 'คืนนี้ที่บาร์', L: [[0, 'แสงไฟสลัว เพลงลูกทุ่งเปิดเบาๆ กลิ่นมะนาวกับน้ำแข็ง'], ['dam', 'เจ๊แอน ขออีกแก้วนะ วันนี้โดนลูกค้าด่าทั้งวันเลย'], ['d_bartender', 'แก้วที่สามแล้วนะดำ... เอาน้ำเปล่าไปก่อน แล้วเล่ามาซิ'], ['dam', 'เฮ้อ... อ้าว {n} มาพอดี! นั่งๆ วันนี้พี่เลี้ยงน้ำอัดลม 555']] },
  { id: 'bar2', rk: 'bar', h: [20, 3], t: 'ไมค์ทองคำ', L: [['d_thug', 'เจ๊แอน! เปิดคาราโอเกะหน่อย คืนนี้เสี่ยจะร้อง!'], ['d_bartender', 'เสี่ยร้องทีไรลูกค้าหนีทุกที...'], ['d_thug', '♪ ตะวันลับฟ้า~ ♪'], [0, 'ทั้งร้านเงียบกริบ มีแค่เสียงจิ้งหรีดกับเสียงเสี่ย'], ['d_bartender', '{n} ช่วยตบมือหน่อยเถอะ ไม่งั้นเขาร้องอีกสิบเพลง']] },
  { id: 'rest1', rk: 'restaurant', h: [11, 14], t: 'ศึกน้ำพริก', L: [['d_restaurant', 'เชฟหมี! น้ำพริกตาแดงของฉันเผ็ดกำลังดีย่ะ!'], ['d_chef', 'ป้าแดงครับ ลูกค้าน้ำตาไหลไปสามโต๊ะแล้ว'], ['d_restaurant', 'นั่นน้ำตาแห่งความอร่อย!'], ['d_chef', '...งั้นให้ {n} ชิมตัดสินเลยครับ'], [0, 'ทั้งสองหันมามองคุณพร้อมกัน ช้อนในมือสั่นนิดๆ']] },
  { id: 'bake1', rk: 'bakery', h: [6, 11], t: 'เค้กก้อนแรก', L: [['d_cstore2', 'เสร็จแล้ว! เค้กส้มสูตรที่ผมคิดเองครั้งแรก'], ['mprang', 'ว้าว หอมจัง! ขอชิมได้ไหมพี่ภูมิ'], ['d_cstore2', 'ได้เลย แต่อย่าบอกป้านะว่าผมแอบใช้เนยของร้าน'], ['mprang', 'อร่อยมาก! พี่ {n} มาชิมด้วยกันสิ!']] },
  { id: 'hosp1', rk: 'hospital', t: 'คนไข้ประจำ', L: [['d_doctor', 'คุณโจ้ มาอีกแล้วเหรอคะ อาทิตย์นี้ครั้งที่สามแล้วนะ'], ['joe', 'หมอครับ ผมแค่ปวดหลัง... นั่งทำงานวันละ 14 ชั่วโมงเอง'], ['d_doctor', '"เอง"? ยานี้ช่วยได้ไม่เท่าการลาพักร้อนหรอกค่ะ'], ['joe', '{n} ช่วยบอกหัวหน้าผมหน่อยได้ไหม...']] },
  { id: 'pol1', rk: 'police', t: 'สองผู้กอง', L: [['d_police', 'ผู้กองเดช คดีขโมยไก่ชนเมื่อวาน ตำรวจปิดคดีได้แล้วนะ'], ['d_detective', 'ไก่ตัวนั้นเดินกลับบ้านเองครับผู้กอง ผมเห็นกับตา'], ['d_policedesk', '(กระซิบ) สองคนนี้เถียงกันเรื่องไก่มาสามวันแล้วค่ะ'], ['d_police', 'แฟ้มคดีเขียนว่าจับได้! {n} เป็นพยานให้ผมด้วย!']] },
  { id: 'cas1', rk: 'casino', t: 'ตาเดียวเท่านั้น', L: [['d_thug', 'ตาเดียว! อีกตาเดียวเสี่ยถอนทุนคืนแน่นอน!'], ['choei', '...'], ['d_thug', 'ตาเฉย ทำไมมองแบบนั้น'], ['choei', 'ได้ยินประโยคนี้มาสามสิบปีแล้วไอ้หนู'], [0, 'วงล้อหมุน... เสี่ยเสือหน้าซีด ตาเฉยจิบชาต่ออย่างสงบ']] },
  { id: 'sch1', rk: 'school', h: [7, 12], t: 'มาสายอีกแล้ว', L: [['d_school', 'เจมส์! เก้าโมงครึ่งแล้ว! วันนี้ข้ออ้างอะไร'], ['james', 'รถเมล์สาย 99 มันไม่มาครับ ผอ.!'], ['d_school', '...สาย 99 ไม่มีมาตั้งแต่ปีที่แล้ว'], ['james', 'นั่นแหละครับ ผมถึงรอนานไง! ใช่ไหมพี่ {n}!']] },
  { id: 'bank1', rk: 'bank', t: 'ลูกค้าวีไอพี', L: [['d_merchant', 'คุณนิด ฝากเงินครับ วันนี้ประมูลได้กำไรงาม'], ['d_bank', 'ยินดีด้วยค่ะเฮียชัย... เหรียญหนึ่งบาท 4,000 เหรียญเลยเหรอคะ'], ['d_merchant', 'เงินก็คือเงินครับ นับเลยๆ'], ['d_bank', '{n} คะ ถ้ารีบ ใช้ตู้อีกช่องนะคะ วันนี้อีกนาน...']] },
  { id: 'barb1', rk: 'barber', t: 'ทรงใหม่', L: [['may', 'ช่างโอ๋ ขอทรงแบบดาราเกาหลีนะ เอาให้ปังเลย'], ['d_barber', 'จัดไปครับคุณเมย์! ...อุ๊ย'], ['may', '"อุ๊ย" อะไร ช่างโอ๋ "อุ๊ย" อะไร!'], ['d_barber', 'เปล่าครับ! ทรงนี้กำลังฮิตที่เกาหลี... ใช่ไหมครับ {n}'], [0, 'ช่างโอ๋ส่งสายตาขอความช่วยเหลือมาที่คุณ']] },
  { id: 'arc1', rk: 'arcade', t: 'สถิติใหม่', L: [['tonkla', 'อีกนิด... อีกนิดเดียว!'], ['james', 'พี่ต้นกล้า! สถิติผมจะโดนทำลายแล้ว!'], [0, '💥 NEW RECORD! 💥'], ['tonkla', 'เย่! ชื่อพี่อยู่อันดับหนึ่งแล้ว!'], ['james', '{n} ครับ มาล้างแค้นให้ผมที!']] },
  { id: 'fash1', rk: 'fashion', t: 'ชุดออกงาน', L: [['d_fashion', 'คุณเมย์ ชุดนี้สวยที่สุดในร้านแล้วค่ะ'], ['may', 'แต่มุกบอกแบบนี้กับชุดที่แล้วด้วย'], ['d_fashion', 'ก็...ทุกชุดในร้านสวยที่สุดไงคะ!'], ['may', '{n} ว่าตัวไหนดี ช่วยเลือกหน่อย']] },
  { id: 'off1', rk: 'office', h: [8, 18], t: 'ประชุมด่วน', L: [['d_office', 'คุณโจ้ รายงานที่ส่งเมื่อคืน มีแต่ตัว "ก" ทั้งหน้าเลยนะคะ'], ['joe', 'ผมหลับคาคีย์บอร์ดครับคุณนภา...'], ['d_office', 'งั้นวันนี้กลับบ้านตรงเวลา ห้ามโอทีเด็ดขาด'], ['joe', 'นี่คือ... การลงโทษที่ดีที่สุดในชีวิตผม! ได้ยินไหม {n}!']] },
  { id: 'pet1', rk: 'petshop', t: 'แมวหนีบ้าน', L: [['d_pet1', 'เจ้าส้ม! ลงมาจากชั้นอาหารเดี๋ยวนี้!'], [0, 'แมวส้มตัวอ้วนนั่งมองลงมาอย่างผู้ชนะ'], ['d_pet1', '{n} ช่วยหน่อยค่ะ มันชอบคนแปลกหน้า...'], [0, 'เจ้าส้มกระโดดลงมาเกาะไหล่คุณทันที แล้วครางครืดๆ']] },
];
const NEV_PARTY = ['bar', 'restaurant', 'bakery'], NEV_HOST = { bar: 'd_bartender', restaurant: 'd_restaurant', bakery: 'd_cstore2' };
let nevRoom = null, nevT = 0;
const nevSeen = k => { try { return localStorage.getItem('nev_' + k); } catch { return 1; } }, nevMark = k => { try { localStorage.setItem('nev_' + k, 1); } catch {} };
const nevHourOk = h => { if (!h) return true; const x = hourNow(); return h[0] < h[1] ? x >= h[0] && x < h[1] : x >= h[0] || x < h[1]; };
function nevParty(rk, dt) {   // 🎂 a townsperson's birthday today: the place throws them a party
  const b = FOLKS?.find(f => f.bday && f.bday[0] === dt.month + 1 && f.bday[1] === dt.day && f.id !== NEV_HOST[rk]); if (!b) return null;
  const nm = msNm(b.id), h = NEV_HOST[rk], g = ['dam', 'may', 'joe', 'mprang', 'tonkla'].filter(x => x !== b.id).slice(0, 2);
  return { id: 'bd_' + b.id, t: `🎂 วันเกิด${nm}`, L: [[0, 'ไฟในร้านดับวูบ... แล้วเทียนบนเค้กก็ค่อยๆ สว่างขึ้น'], [g[0], '♪ แฮปปี้เบิร์ธเดย์ ทู ยู~ ♪'], [g[1], `♪ สุขสันต์วันเกิด${nm}~ ♪`], [b.id, 'ทุกคน... นี่เตรียมเซอร์ไพรส์กันตั้งแต่เมื่อไหร่!'], [h, `ตั้งแต่เมื่อวานแล้วจ้ะ อธิษฐานแล้วเป่าเทียนเลย!`], [b.id, `{n} มาพอดีเลย! มากินเค้กด้วยกันสิ วันนี้ฉลองกันยาวๆ`]] };
}
function nevTick() {
  const m = G && me && P.get(myId), r = m && roomOf(m.x, m.y), rk = r?.rk || null;
  if (rk === nevRoom) return; nevRoom = rk;
  if (!rk || !me.date || msQ || panel || dlgQ || !$('#tut')?.classList.contains('hidden') || Date.now() - nevT < 25 * 60000) return;   // at most one scene every 25 real minutes
  if (!FOLKS) return send({ t: 'folks' }), nevRoom = null;   // load the townsfolk first, try again next tick
  const dt = me.date, day = new Date().toDateString();   // each scene once per real day (a game day is only a few hours)
  const ev = (NEV_PARTY.includes(rk) && nevParty(rk, dt)) || NEV.filter(e => e.rk === rk && (!e.nt || !me.tome?.length) && nevHourOk(e.h) && !nevSeen(e.id + '_' + day)).sort(() => Math.random() - .5)[0];
  if (!ev || nevSeen(ev.id + '_' + day) || (!ev.id.startsWith('bd_') && Math.random() > .3)) return;
  nevMark(ev.id + '_' + day); nevT = Date.now(); if (ev.id.startsWith('bd_')) try { localStorage.setItem('nevbd_' + ev.id.slice(3), 1); } catch { }
  setTimeout(() => { if (msQ || panel || dlgQ) return; FX.play('chime'); msShow({ title: ev.t, side: 1, lines: ev.L.map(([s, x]) => s ? { s, nm: msNm(s), x } : { x }) }); }, 900);
}
// setInterval(() => { try { nevTick(); } catch (e) { console.error('nev', e); } }, 1000);   // off (user-set 10 Dec): scenes popped up by themselves when walking into a shop
// 🎫 Season 3 «คนที่คุณยังไม่ได้บอก»: panel, the 7 questions (answers stay in this browser only) and the story minigames
const S3Q_FB = { 1: 'ใครสักคน', 2: 'ใครสักคน', 3: '(ซองเปล่า... ไม่มีคำไหนเขียนไว้)', 5: 'ใครสักคน', 7: 'พรุ่งนี้' };
function s3ans() { try { return JSON.parse(localStorage.getItem('lt_s3q') || '{}') || {}; } catch { return {}; } }
function s3q(i) { return String(s3ans()[i] || '').trim() || S3Q_FB[i] || ''; }
function s3Box() {
  const s = me.s3 || { ch: 0, st: 0, f: {}, cday: -1, dead: {}, lt: {} }, CH = G.s3.ch, c = CH[s.ch], f = s.f || {};
  const today = Math.floor((Date.now() + 7 * 3600e3) / 864e5), ok = x => !x || (x[0] === '!' ? !f[x.slice(1)] : !!f[x]);
  let i = s.st || 0; while (c && c.steps[i] && !ok(c.steps[i].if)) i++;
  const st = c?.steps[i], locked = c && !me.admin && (s.st || 0) === 0 && s.ch > 0 && today <= s.cday;
  const nm = x => `${Number.isInteger(x.ch) ? `บทที่ ${x.ch} · ` : ''}${esc(x.t)}`;
  const letters = Object.entries(G.s3.letter).filter(([w]) => s.dead?.[w] != null && !s.lt?.[w]).map(([w, t]) => { const left = G.s3.ld - (today - s.dead[w]); return left <= 0 || me.admin ? B(`💌 ${esc(t)}`, { t: 's3', op: 'letter', who: w }, 'good') : `<small>💌 มีจดหมายบางฉบับกำลังเดินทางมา... (อีก ${left} วัน)</small>`; }).join('');
  const prog = st?.k === 'stat' && s.sb != null ? ` (${Math.max(0, (me.stats?.[st.stat] || 0) - s.sb)}/${st.n})` : '';
  const btn = st?.k === 'go' ? '🔍 สำรวจตรงนี้' : st?.k === 'stat' && s.sb != null ? '✅ รายงานผล' : '🎬 เล่นฉากนี้';
  const now = !c ? '<div class="msNow"><b>🎫 จบภาคแรกของซีซัน 3 แล้ว</b><small>บทต่อไปกำลังมา</small></div>'
    : locked ? `<div class="msNow"><b>🌙 ${nm(c)}</b><small>เปิดพรุ่งนี้ · วันละ 1 บท</small></div>`
    : `<div class="msNow" style="background:#fff1f2;border-color:#9f1239"><b>${c.icon} ${nm(c)}</b><small>${esc(st?.label || '')}${prog}</small><div class="rowf" style="margin-top:6px">${st?.at ? B('📍 นำทาง', { fn: 'storyGuide', at: st.at }) : ''}${B(btn, { t: 's3', op: 'adv' }, 'primary')}</div></div>`;
  const list = CH.map((x, k) => `<div class="msCh ${k < s.ch ? 'done' : k === s.ch ? 'on' : ''}" style="margin-top:4px;display:flex;justify-content:space-between;align-items:center;gap:6px"><span>${k < s.ch ? '✅' : k === s.ch ? x.icon : '🔒'} ${nm(x)}</span>${k < s.ch || me.admin ? B('🎬 ดูย้อนหลัง', { t: 's3', op: 'replay', i: k }) : ''}</div>`).join('');
  return `<div class="jobbox" style="margin:8px 0;border-color:#9f1239;background:linear-gradient(180deg,#fff1f2,#fff)"><b>🎫 ซีซัน 3 «คนที่คุณยังไม่ได้บอก»</b><div class="sub" style="margin:2px 0 6px">วันละ 1 บท · มีมินิเกม · คำตอบส่วนตัวเก็บไว้ในเครื่องคุณเท่านั้น</div>${letters ? `<div style="margin:4px 0">${letters}</div>` : ''}${now}${list}</div>`;
}
function s3Ov(h) {
  let ov = $('#s3ov');
  if (!ov) {
    ov = document.createElement('div'); ov.id = 's3ov'; document.body.appendChild(ov);
    const css = document.createElement('style'); css.textContent = '#s3ov{position:fixed;inset:0;z-index:9999;background:rgba(12,8,24,.94);display:flex;align-items:center;justify-content:center;padding:16px;color:#fff;font-size:17px;text-align:center;user-select:none;touch-action:manipulation}#s3ov .c{max-width:420px;width:100%;display:flex;flex-direction:column;gap:10px}#s3ov button{padding:12px;border-radius:12px;border:0;font-size:16px;background:#3b2f5c;color:#fff}#s3ov button.p{background:#be123c}#s3ov textarea{width:100%;box-sizing:border-box;border-radius:10px;padding:10px;font-size:16px}#s3ov small{opacity:.7}#s3ov .g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#s3ov .g button{font-size:30px;aspect-ratio:1}';
    document.head.appendChild(css);
  }
  ov.innerHTML = `<div class="c">${h}</div>`; return ov;
}
function s3Quiz() {
  const Q = G.s3.q, ans = s3ans(); let i = 0;
  const keep = () => { try { localStorage.setItem('lt_s3q', JSON.stringify(ans)); } catch { } };
  const none = v => /^(ไม่มี|ไม่มีใคร|ไม่มีเลย|ไม่มีสักคน|ไม่มีอะไร|nobody|noone|none|no)$/i.test(v.replace(/\s|\.|!/g, ''));
  const fill = x => esc(x).replace(/\{q([1-7])\}/g, (_, k) => esc(s3q(k)));
  const done = () => { $('#s3ov')?.remove(); send({ t: 's3', op: 'quiz' }); };
  const say = (txt, next) => { const ov = s3Ov(`<p><b>ตาเฉย</b><br>${txt}</p><button class="p" data-n>ต่อ ▶</button>`); ov.querySelector('[data-n]').onclick = () => { FX.play('click'); next(); }; };
  const care = next => { const ov = s3Ov(G.s3.care.map(x => `<p>${esc(x)}</p>`).join('') + '<button class="p" data-n>ขอบคุณนะ ▶</button>'); ov.querySelector('[data-n]').onclick = next; };
  const ask = () => {
    if (i >= Q.length) return done();
    const q = Q[i];
    const ov = s3Ov(`<small>คำถามที่ ${i + 1}/${Q.length} · ข้ามได้ทุกข้อ</small><p><b>ตาเฉย</b><br>${esc(q.q)}</p>`
      + (q.opts ? q.opts.map((o, k) => `<button data-o="${k}">${esc(o)}</button>`).join('') : `<textarea maxlength="300" rows="${q.long ? 4 : 1}" placeholder="${esc(q.ph || '')}">${esc(ans[i + 1] || '')}</textarea><button class="p" data-ok>ตอบ</button>`)
      + '<button data-sk>ข้าม</button>' + (i === 0 ? '<button data-sm>ใช้คำตอบตัวอย่างทั้งหมด</button>' : ''));
    const go = (v, reply, after) => { ans[i + 1] = v; keep(); i++; say(fill(reply), after ? () => care(ask) : ask); };
    ov.querySelectorAll('[data-o]').forEach(b => b.onclick = () => go(q.opts[+b.dataset.o], q.rs[+b.dataset.o]));
    ov.querySelector('[data-ok]')?.addEventListener('click', () => {
      const v = ov.querySelector('textarea').value.trim(); if (!v) return;
      if (none(v)) go('', q.none || '(ตาเฉยเงียบไป แล้วหันมามองคุณนานกว่าทุกครั้ง)', q.care); else go(v, q.r);
    });
    ov.querySelector('[data-sk]').onclick = () => go('', q.none || (q.opts ? '...' : q.r));
    ov.querySelector('[data-sm]')?.addEventListener('click', () => { G.s3.sample.forEach((v, k) => ans[k + 1] = v); keep(); done(); });
  };
  ask();
}
// story minigames: each ends with 0–3 stars sent to the server (stars only unlock extra lines, never block the story)
function s3Mg(id) {
  let over = 0; const end = n => { if (over) return; over = 1; cancelAnimationFrame(raf); clearInterval(tm); removeEventListener('keydown', key); $('#s3ov')?.remove(); FX.play(n >= 3 ? 'levelup' : 'click'); send({ t: 's3', op: 'mg', n }); };
  let raf = 0, tm = 0, key = () => { };
  const skip = '<button data-skip>ข้าม</button>', bindSkip = ov => ov.querySelector('[data-skip]').onclick = e => { e.stopPropagation(); end(0); };
  if (id === 'heart' || id === 'dough') {   // a ring closes on the heart: tap when it lands
    const P = id === 'heart' ? 1100 : 1300, N = 8, word = ['หนึ่ง', 'สอง', 'สาม'];
    const ov = s3Ov(`<small>${id === 'heart' ? '💓 แตะตอนวงแสงทับหัวใจพอดี' : '🍲 แตะตอนวงแสงทับแป้งพอดี ตามป้านับ'}</small><div data-z style="position:relative;height:240px;display:flex;align-items:center;justify-content:center"><i data-r style="position:absolute;width:90px;height:90px;border:4px solid #fda4af;border-radius:50%"></i><b data-h style="font-size:70px">${id === 'heart' ? '💗' : '🫓'}</b></div><p data-t>&nbsp;</p><small data-s>0/${N}</small>${skip}`);
    bindSkip(ov);
    let beat = 0, hits = 0, t0 = performance.now() + 600, hit = 0;
    const R = ov.querySelector('[data-r]'), H = ov.querySelector('[data-h]'), T = ov.querySelector('[data-t]'), S = ov.querySelector('[data-s]');
    const next = () => { beat++; S.textContent = `${hits}/${N}`; if (beat >= N) return end(hits >= 7 ? 3 : hits >= 5 ? 2 : hits >= 3 ? 1 : 0); t0 = performance.now() + 250; hit = 0; };
    const tap = () => { const d = performance.now() - (t0 + P); if (hit || d < -220) return; if (Math.abs(d) <= 220) { hit = 1; hits++; FX.play('ding'); H.style.transform = 'scale(1.35)'; setTimeout(() => H.style.transform = '', 150); T.textContent = id === 'dough' ? word[beat % 3] : 'ตึก'; } };
    ov.querySelector('[data-z]').onpointerdown = tap; key = e => { if (e.code === 'Space') tap(); }; addEventListener('keydown', key);
    const loop = () => { const k = (performance.now() - t0) / P; R.style.transform = `scale(${Math.max(1, 3 - 2 * Math.max(0, k))})`; R.style.opacity = k < 0 ? 0 : 1; if (k > 1.25) { if (!hit) T.textContent = '...'; next(); } if (!over) raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); return;
  }
  if (id === 'star') {   // fold the star: tap the dots in order, 12 s
    const N = 6, ov = s3Ov(`<small>⭐ แตะจุดตามเลข 1 → ${N} ภายใน 12 วิ</small><div data-z style="position:relative;height:300px;background:#2a2145;border-radius:16px"></div><small data-s></small>${skip}`);
    bindSkip(ov); const Z = ov.querySelector('[data-z]'), S = ov.querySelector('[data-s]'); let n = 1, miss = 0, left = 12;
    const cell = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - .5);   // 3×2 cells, a little jitter, never overlapping
    for (let k = 1; k <= N; k++) { const b = document.createElement('button'), c = cell[k - 1]; b.textContent = k; b.style.cssText = `position:absolute;left:${6 + (c % 3) * 32 + Math.random() * 14}%;top:${8 + Math.floor(c / 3) * 48 + Math.random() * 22}%;width:48px;height:48px;border-radius:50%;padding:0;background:#7c3aed`; b.onpointerdown = () => { if (+b.textContent === n) { b.style.visibility = 'hidden'; FX.play('ding'); if (++n > N) end(miss === 0 ? 3 : miss <= 2 ? 2 : 1); } else { miss++; FX.play('click'); } }; Z.appendChild(b); }
    const tick = () => { S.textContent = `เหลือ ${left} วิ · พลาด ${miss}`; if (left-- <= 0) end(0); }; tick(); tm = setInterval(tick, 1000); return;
  }
  if (id === 'match') {   // memory cards, 40 s
    const icons = ['🍡', '🎣', '⭐', '🎫'], deck = [...icons, ...icons].sort(() => Math.random() - .5);
    const ov = s3Ov(`<small>🃏 จับคู่ของที่ระลึก ภายใน 40 วิ</small><div class="g">${deck.map((_, k) => `<button data-k="${k}">❔</button>`).join('')}</div><small data-s></small>${skip}`);
    bindSkip(ov); const S = ov.querySelector('[data-s]'); let open = [], got = 0, miss = 0, left = 40, busy = 0;
    ov.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {   // state lives in data-up: the game swaps emoji for pixel icons, so textContent can't be trusted
      if (busy || b.dataset.up) return; b.dataset.up = 1; b.textContent = deck[+b.dataset.k]; open.push(b); FX.play('click');
      if (open.length < 2) return;
      const [x, y] = open; open = [];
      if (deck[+x.dataset.k] === deck[+y.dataset.k]) { got++; FX.play('ding'); if (got === icons.length) end(miss <= 4 ? 3 : miss <= 8 ? 2 : 1); }
      else { miss++; busy = 1; setTimeout(() => { x.textContent = y.textContent = '❔'; delete x.dataset.up; delete y.dataset.up; busy = 0; }, 600); }
    });
    const tick = () => { S.textContent = `เหลือ ${left} วิ · พลาด ${miss}`; if (left-- <= 0) end(got >= 2 ? 1 : 0); }; tick(); tm = setInterval(tick, 1000); return;
  }
  if (id === 'pull') {   // hold on: press the arrow shown, faster and faster
    const N = 12, ov = s3Ov(`<small>🎣 กดลูกศรตามที่ขึ้นให้ทัน!</small><b data-a style="font-size:90px;height:120px">⬅️</b><div style="display:flex;gap:10px"><button data-d="0" style="flex:1;font-size:40px">⬅️</button><button data-d="1" style="flex:1;font-size:40px">➡️</button></div><small data-s></small>${skip}`);
    bindSkip(ov); const A = ov.querySelector('[data-a]'), S = ov.querySelector('[data-s]'); let k = 0, hits = 0, want = 0, t0 = 0, done1 = 0;
    const show = () => { if (k >= N) return end(hits >= 11 ? 3 : hits >= 8 ? 2 : hits >= 5 ? 1 : 0); want = Math.random() < .5 ? 0 : 1; A.textContent = want ? '➡️' : '⬅️'; t0 = performance.now(); done1 = 0; S.textContent = `${hits}/${N}`; };
    const press = d => { if (done1) return; done1 = 1; if (d === want) { hits++; FX.play('ding'); } else FX.play('click'); k++; setTimeout(show, 120); };
    ov.querySelectorAll('[data-d]').forEach(b => b.onpointerdown = () => press(+b.dataset.d)); key = e => { if (e.key === 'ArrowLeft') press(0); if (e.key === 'ArrowRight') press(1); }; addEventListener('keydown', key);
    const loop = () => { if (!done1 && performance.now() - t0 > 1100 - k * 40) { done1 = 1; k++; FX.play('click'); setTimeout(show, 120); } if (!over) raf = requestAnimationFrame(loop); };
    show(); raf = requestAnimationFrame(loop); return;
  }
  // breath: hold to breathe in (4 s), let go to breathe out (6 s), 3 times
  const ov = s3Ov('<small>🫁 กดค้างไว้ = หายใจเข้า · ปล่อย = หายใจออก</small><div data-z style="height:260px;display:flex;align-items:center;justify-content:center"><i data-c style="width:80px;height:80px;border-radius:50%;background:#93c5fd;transition:transform .1s"></i></div><p data-t>กดค้างไว้ แล้วหายใจเข้า...</p><small data-s>1/3</small>' + skip);
  bindSkip(ov); const Z = ov.querySelector('[data-z]'), C = ov.querySelector('[data-c]'), T = ov.querySelector('[data-t]'), S = ov.querySelector('[data-s]');
  let hold = 0, ph = 0, p = 0, round = 0, last = performance.now();
  Z.onpointerdown = () => hold = 1; Z.onpointerup = Z.onpointerleave = () => hold = 0;
  const loop = t => {
    const dt = (t - last) / 1000; last = t;
    if (ph === 0 && hold) { p += dt / 4; if (p >= 1) { ph = 1; p = 1; T.textContent = 'ปล่อย แล้วหายใจออกช้า ๆ...'; } }
    if (ph === 1 && !hold) { p -= dt / 6; if (p <= 0) { p = 0; ph = 0; round++; S.textContent = `${Math.min(3, round + 1)}/3`; T.textContent = 'กดค้างไว้ แล้วหายใจเข้า...'; if (round >= 3) return end(3); } }
    C.style.transform = `scale(${1 + p * 2})`; if (!over) raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}
function msClose() { msVid(null); clearInterval(msQ?.tm); msQ = null; msCam = null; document.body.classList.remove('msw'); $('#msCut')?.classList.add('hidden'); }
function storiesBox() {
  if (!STORIES.length) return '';
  return STORIES.map(s => {
    const f = folkById(s.o), st = s.step, go = s.state === 'on' && st?.k === 'go', rep = s.state === 'on' && st && !st.npc && st.k !== 'go';   // a step with nobody to talk to: report from here
    const target = s.state === 'on' && st?.npc && folkById(st.npc);
    const find = target && (target.npc != null || target.x != null) ? B('📍 หาตัว', { fn: 'folkGo', id: target.npc, fid: target.id, name: target.name }) : '';
    return `<div class="item folkRow story-${esc(s.state)}"><div class="em">${(f && folkFace(f)) || '📖'}</div><div class="nm"><b>${esc(s.name)}</b> <small style="display:inline">· ${esc(f?.name || '')} · ${esc(s.tone)}</small>
      <small>บท ${Math.min(s.n + 1, s.total)}/${s.total}${s.t ? ` "${esc(s.t)}"` : ''}${s.state === 'on' && s.sn ? ` · ขั้น ${s.si + 1}/${s.sn}` : ''}</small><small><b>${esc(storyHint(s))}</b></small>${find}
      ${go ? `<div class="rowf" style="margin-top:4px">${B('📍 นำทาง', { fn: 'storyGuide', at: st.at })}${B('🔍 สำรวจตรงนี้', { fn: 'storyGo', o: s.o }, 'primary')}</div>` : ''}${s.n > 0 || s.si > 0 ? `<div class="rowf" style="margin-top:4px">${B('📜 อ่านย้อนหลัง', { fn: 'storyRead', o: s.o })}</div>` : ''}${rep ? `<div class="rowf" style="margin-top:4px">${B(st.k === 'pay' ? `💰 จ่าย ${money(st.cost)}` : '✅ ส่งรายงาน', { fn: 'storyGo', o: s.o }, 'primary')}</div>` : ''}</div></div>`;
  }).join('');
}
const heartBar = p => { const h = Math.min(10, Math.floor((p || 0) / 10)); return '💗'.repeat(h) + '🤍'.repeat(10 - h) + (p >= 100 ? ' <small>เต็ม 10 ดวง!</small>' : ` <small>${p || 0}/100</small>`); };   // 10 hearts, 10 points each
const FOLK_LVN = ['คนแปลกหน้า', 'คนรู้จัก', 'เพื่อน', 'เพื่อนสนิท', 'เหมือนครอบครัว', 'คนพิเศษ', 'คนสำคัญที่สุด'];
function folksPanel() {
  if (!FOLKS) return `<h2>💞 ชาวเมือง</h2><div class="sub">กำลังโหลด...</div>`;
  const row = f => `<div class="item folkRow${f.talked ? '' : ' noTalk'}${f.gave ? '' : ' noGift'}"><div class="em">${folkFace(f) || '🙂'}</div><div class="nm"><b>${esc(f.name)}</b> ${f.today ? '🎂' : ''}<small>${FOLK_LVN[f.lv]} · ${heartBar(f.p, f.lv)}</small>
    <details class="folkInfo"><summary>${window.LT_LANG === 'en' ? 'Daily life' : 'ชีวิตประจำวัน'} · ${esc(f.name)}</summary><small>${esc(tr(f.doing || ''))}${f.bday ? ` · 🎂 ${f.bday[1]} ${G.months?.[f.bday[0] - 1] || ''}` : ''}</small>${f.plan ? `<small>🕒 ${tr('แผนถัดไป')} ${esc(f.plan.time)} · ${esc(tr(f.plan.activity))}</small>` : ''}<small>${f.love ? `💛 ชอบที่สุด: ${G.items[f.love]?.icon || ''}${esc(G.items[f.love]?.name || '')} · ` : ''}${f.likes.length ? `❤️ ชอบ: ${f.likes.map(i => G.items[i]?.icon || '').join(' ')}` : '❔ ลองให้ของดูว่าชอบอะไร'}</small>
    ${f.rel?.length ? `<small>🔗 ${f.rel.filter(r => r.w).map(r => `${r.ic} ${esc(r.n)}: ${esc(r.d)}`).join(' · ')}${f.rel.some(r => !r.w) ? `${f.rel.some(r => r.w) ? ' · ' : ''}🔒 ความลับอีก ${f.rel.filter(r => !r.w).length} เรื่อง (สนิทถึง "เพื่อนสนิท" ถึงจะรู้)` : ''}</small>` : ''}
    <small>${f.talked ? '✅ คุยแล้ววันนี้' : '💬 ยังไม่ได้คุยวันนี้'} · ${f.gave ? '✅ ให้ของแล้ว' : '🎁 ยังไม่ได้ให้ของ'}</small>${f.req ? `<small>📋 ${f.req.done ? 'ช่วยแล้ววันนี้ ✅' : `ขอ ${reqTxt(f.req)} · ได้ ${money(f.req.pay)}`}</small>` : ''}</details></div></div>`;
  const open = FOLKS.filter(f => f.req && !f.req.done).length;
  const tabs = storyTabs();
  if (panel?.tab === 'story') return `<h2>📖 เนื้อเรื่อง</h2>${tabs}<div class="sub">เรื่องราวของแต่ละคน ปลดล็อกตามความสนิท วันละบท · คุยกับคนในเรื่องเพื่อเล่นต่อ (มีปุ่ม 📖 ในหน้าคุย)</div>${storiesBox()}`;
  return `<h2>💞 ชาวเมือง</h2>${tabs}${B(open ? `📋 คำขอวันนี้ ${open} เรื่อง` : '📋 คำขอวันนี้ ครบแล้ว 🎉', { fn: 'openJournal' }, 'primary')}<div class="sub">คุยวันละครั้ง +1 · ให้ของวันละครั้ง (ของที่ชอบ +3 ของโปรด +6 วันเกิด x2) · สนิทขึ้นได้เงินรางวัล</div><div class="list">${FOLKS.map(row).join('')}</div>`;
}
// ⭐ starred bag items (this device): always listed first in the bag and in the gift list, so a gift is found before the NPC walks off
const STARS = new Set((() => { try { return JSON.parse(localStorage.getItem('lt_star') || '[]'); } catch { return []; } })());
// 🎒 bag slots: hold = info card · drag onto 📦 กล่อง (at home) = put into the box
let bagTipEl = null;
const bagTipOff = () => { bagTipEl?.remove(); bagTipEl = null; };
function bagTip(s, id) {
  const it = G.items[id]; if (!it) return; bagTipOff(); FX.play('click');
  const d = bagTipEl = document.createElement('div'); d.className = 'bagTip';
  d.innerHTML = `<div class="bdHead">${itemIco(id, 48, 40)}<div><b>${esc(it.name)}</b>${rarTag(id)}<small>มี ${(me.inv[id] || 0).toLocaleString()} ชิ้น · ${money(it.base)}/ชิ้น${LOCKS.has(id) ? ' · 🔒' : ''}</small></div></div>${it.eat ? `<small>เมื่อกิน: ${eatText(it.eat)}</small>` : ''}${it.desc ? `<small>${esc(it.desc)}</small>` : ''}${s.dataset.tip ? `<small class="tipMk">${esc(s.dataset.tip)}</small>` : ''}`;
  document.body.appendChild(d); bindSpr(d); const r = s.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight;
  d.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; d.style.top = (r.top - h - 8 < 6 ? r.bottom + 8 : r.top - h - 8) + 'px';
}
function bagDrag(root) {
  const boxEl = () => root.querySelector('.bagCats .bhome[data-m*="hbox"]'), over = (el, e) => { const r = el?.getBoundingClientRect(); return r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  root.querySelectorAll('.bagSlots .bslot[data-m]').forEach(s => {
    let id; try { const S = JSON.parse(s.dataset.m).set || {}; id = S.gsel || S.msel || S.sel; } catch { } if (!G.items[id]) return;   // 🎒 bag + 🛒 market grids
    let st = null;   // { x, y, held, ghost }
    s.addEventListener('touchmove', e => { if (st && (st.held || st.ghost)) e.preventDefault(); }, { passive: false });   // a hold or a drag must not scroll the grid
    s.onpointerdown = e => {
      if (e.button) return; st = { x: e.clientX, y: e.clientY };
      const t = setTimeout(() => { if (st && !st.ghost) { st.held = 1; bagTip(s, id); } }, 450);
      const mv = e2 => {
        if (!st || (!st.ghost && Math.hypot(e2.clientX - st.x, e2.clientY - st.y) < 10)) return;
        clearTimeout(t); bagTipOff(); const b = boxEl(); if (!b) return;
        if (!st.ghost) { const g = st.ghost = s.cloneNode(true); g.removeAttribute('data-m'); g.className = 'bslot bghost'; g.style.width = s.offsetWidth + 'px'; g.style.height = s.offsetHeight + 'px'; document.body.appendChild(g); bindSpr(g); }
        st.ghost.style.left = e2.clientX - s.offsetWidth / 2 + 'px'; st.ghost.style.top = e2.clientY - s.offsetHeight / 2 + 'px'; b.classList.toggle('drop', over(b, e2));
      };
      const up = e2 => {
        clearTimeout(t); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); bagTipOff();
        if (st?.ghost) { st.ghost.remove(); const b = boxEl(); b?.classList.remove('drop'); if (e2.type === 'pointerup' && over(b, e2)) FN.boxPut({ item: id }); }
        if (st?.ghost || st?.held) hamDragged = Date.now();   // the click after a hold/drag must not also select
        st = null;
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    };
  });
}
// 🃏 compact shop cards (pets / outfits / furniture): hold a card = its full details in a pop-up
function cardHold(root) {
  root.querySelectorAll('.looks.cmp > .look,.list.shopg > .item').forEach(c => {
    c.addEventListener('touchmove', e => { if (c._held) e.preventDefault(); }, { passive: false });
    c.addEventListener('pointerdown', e => {
      if (e.button) return; const x0 = e.clientX, y0 = e.clientY; c._held = 0;
      const t = setTimeout(() => { c._held = 1; FX.play('click'); bagTipOff();
        const d = bagTipEl = document.createElement('div'); d.className = 'bagTip cardTip'; const k = c.cloneNode(true); k.classList.add('full'); k.querySelectorAll('button').forEach(b => b.remove());
        const src = c.querySelectorAll('canvas'); k.querySelectorAll('canvas').forEach((cv, i) => { try { cv.getContext('2d').drawImage(src[i], 0, 0); } catch { } });
        d.appendChild(k); document.body.appendChild(d); const r = c.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight;
        d.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; d.style.top = Math.max(6, r.top - h - 8 < 6 ? Math.min(innerHeight - h - 6, r.bottom + 8) : r.top - h - 8) + 'px'; }, 450);
      const mv = e2 => { if (Math.hypot(e2.clientX - x0, e2.clientY - y0) > 10) clearTimeout(t); };
      const up = () => { clearTimeout(t); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (c._held) { hamDragged = Date.now(); bagTipOff(); } c._held = 0; };   // the tap after a hold must not buy
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  });
}
const LOCKS = new Set((() => { try { return JSON.parse(localStorage.getItem('lt_lock') || '[]'); } catch { return []; } })());
const starFirst = (a, b) => (STARS.has(b[0]) ? 1 : 0) - (STARS.has(a[0]) ? 1 : 0);
function folkGiftPanel(p) {
  const f = FOLKS?.find(x => x.id === p.fid), skip = new Set(['petegg', 'fcbait']);
  const inv = Object.entries(me.inv || {}).filter(([id, n]) => n > 0 && G.items[id] && G.items[id].kind !== 'gear' && !skip.has(id)).sort((a, b) => starFirst(a, b) || (G.items[b[0]].base || 0) - (G.items[a[0]].base || 0));
  const rows = inv.map(([id, n]) => { const tag = (STARS.has(id) ? ' ⭐' : '') + (f?.love === id ? ' 💛+6' : f?.likes?.includes(id) ? ' ❤️+3' : ''); return `<div class="item"><div class="em">${itemIco(id)}</div><div class="nm">${esc(G.items[id].name)}${tag}<small>มี ${n}</small></div>${B('ให้', { fn: 'folkGive', npc: p.npc, item: id }, 'good')}</div>`; }).join('') || '<div class="sub">กระเป๋าว่าง ลองซื้อขนมหรือของฝากมาให้ดูนะ</div>';
  return `<h2>🎁 ให้ของขวัญ${f ? ' · ' + esc(f.name) : ''}</h2><div class="sub">ให้ได้วันละ 1 ชิ้น · ❤️ ของที่ชอบ +3 · 💛 ของโปรด +6 · อย่างอื่น +1${f?.today ? ' · 🎂 วันนี้วันเกิด แต้ม x2!' : ''}</div><div class="list">${rows}</div>`;
}
const openRecs = () => { send({ t: 'frecs' }); openPanel({ kind: 'fishrecs' }); };
let EGGBOOK = null, MEMLOCK = null, mlPick = [];
function eggBookPanel() {
  const book = EGGBOOK?.book || G.eggBook || [], found = new Set(EGGBOOK?.found || me.eggsFound || []), counts = EGGBOOK?.counts || {};
  const rows = book.map(b => {
    const ok = found.has(b.id), cnt = counts[b.id] || 0;
    return `<div class="item ${ok ? 'done' : ''}"><div class="em">${ok ? b.icon : '❓'}</div><div class="nm"><b>${ok ? esc(b.title) : '??? ความลับที่ยังไม่ถูกค้นพบ'}</b><small>${ok ? `✅ ค้นพบแล้ว${cnt ? ` · มีผู้ค้นพบทั้งเมือง ${cnt} คน` : ''}` : `💡 คำใบ้: ${esc(b.hint)}`}</small></div></div>`;
  }).join('');
  return `<h2>🕵️ สมุดล่าความลับเมือง (${found.size}/${book.length})</h2><div class="sub">สำรวจเมือง ทดลองโทรเบอร์แปลก ๆ พิมพ์รหัสลับ หรือมาตามเวลาพิเศษเพื่อปลดล็อกให้ครบทั้ง 18 ความลับ!</div><div class="list">${rows}</div>`;
}
function memLockPanel() {
  const M = MEMLOCK; if (!M) { send({ t: 'memlock', op: 'start' }); return '<h2>🔍 ถอดรหัสความทรงจำ</h2><div class="sub">กำลังเตรียมรหัส...</div>'; }
  const syms = M.syms || ['🌊', '🚌', '🕯️', '🔑', '🐟', '🌸'];
  const slots = [0, 1, 2, 3].map(i => `<span style="display:inline-grid;place-items:center;width:44px;height:44px;border-radius:10px;background:#fff8eb;border:2px solid #8a4a12;font-size:24px">${mlPick[i] != null ? syms[mlPick[i]] : '❔'}</span>`).join('');
  const keys = syms.map((s, i) => B(s, { fn: 'mlTap', i }, 'big')).join('');
  const hist = (M.tries || []).map((tr, idx) => `<div class="item"><div class="nm">#${idx + 1} ${tr.g.map(i => syms[i]).join(' ')}</div><b>🟢 ${tr.bull} · 🟡 ${tr.cow}</b></div>`).join('');
  const status = M.won ? '<div class="jobbox ok">🔓 <b>ปลดล็อกสำเร็จ!</b> ความทรงจำถูกเปิดเผยแล้ว</div>'
    : !M.left ? `<div class="jobbox">❌ หมดรอบ! รหัสที่ถูกต้องคือ ${(M.ans || []).map(i => syms[i]).join(' ')}</div>`
    : `<div class="sub">🟢 ถูกทั้งสัญลักษณ์และตำแหน่ง · 🟡 มีสัญลักษณ์นี้แต่ผิดตำแหน่ง · เหลือ <b>${M.left}</b> ครั้ง</div>`;
  return `<h2>🔍 ถอดรหัสความทรงจำ</h2><div class="sub">ไขรหัส 4 สัญลักษณ์เพื่อรับรางวัลรายวัน (1,500 LC + 💎5) และปลดล็อกเนื้อเรื่องบทที่ 9!</div>${status}
    <div style="display:flex;justify-content:center;gap:8px;margin:10px 0">${slots}</div>
    ${M.won || !M.left ? B('🔄 เล่นรอบใหม่', { fn: 'mlReset' }, 'primary big') : `<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:8px 0">${keys}</div><div class="grid2">${B('⌫ ลบ', { fn: 'mlBack' })}${B('🔓 ตรวจรหัส', { fn: 'mlSubmit' }, 'primary', mlPick.length < 4)}</div>`}
    ${hist ? `<div class="secT" style="margin-top:10px">ประวัติการลอง</div><div class="list">${hist}</div>` : ''}`;
}
function fishRecsPanel() {
  if (!FRECS) return `<h2>📜 สถิติปลาของเมือง</h2><div class="sub">กำลังโหลด...</div>`;
  const rows = FRECS.map((r, i) => `<div class="item"><div class="em">${itemIco(r.f)}</div><div class="nm">${esc(G.items[r.f]?.name || r.f)}${rarTag(r.f)}<small>${i < 3 ? ['🥇', '🥈', '🥉'][i] + ' ' : ''}${esc(r.n)}</small></div><b>${r.kg.toFixed(2)} กก.</b></div>`).join('') || '<div class="sub">ยังไม่มีใครทำสถิติ ตกตัวแรกเลย!</div>';
  return `<h2>📜 สถิติปลาของเมือง</h2><div class="sub">ปลาตัวที่หนักที่สุดของแต่ละชนิดตลอดกาล ใครตกได้หนักกว่าจะขึ้นชื่อแทนและประกาศทั้งเมือง</div><div class="list">${rows}</div>`;
}
function fcMsg(m) {
  const was = FCS.on; FCS = m;
  if (m.last && !m.on) toast(`🏆 แข่งตกปลาจบแล้ว ผู้ชนะ ${m.last.n} ${G.items[m.last.f]?.icon || '🐟'} ${m.last.kg.toFixed(2)} กก.`, '🏆');
  if (!was && m.on) FX.play('notice');
  fcChip(); if (panel?.kind === 'fishcomp') refreshPanel(true);
}
function fcChip() {
  let c = $('#fcChip');
  if (!c) { c = document.createElement('button'); c.id = 'fcChip'; c.onclick = () => openPanel({ kind: 'fishcomp' }); document.body.appendChild(c); makeDrag(c, 'lt_fcchip'); }
  if (!FCS.on) { c.classList.add('hidden'); return; }
  const left = Math.max(0, FCS.end - (Date.now() + clockOff) - (G?.toff || 0)), mm = Math.floor(left / 60000), ss = Math.floor(left / 1000) % 60;
  const t = `🏆🎣 แข่งตกปลา ${mm}:${String(ss).padStart(2, '0')}${FCS.me ? ` · อันดับ ${FCS.me.rank} (${FCS.me.kg.toFixed(2)} กก.)` : ' · ไปตกปลาเลย!'}`;
  if (c.textContent !== t) c.textContent = t; c.classList.remove('hidden'); c._fit?.();
}
setInterval(() => { if (FCS.on) fcChip(); }, 1000);
function fishCompPanel() {
  if (!FCS.on) return `<h2>🏆 แข่งตกปลา</h2><div class="sub">จัดทุกวัน 20:00–20:15 · ปลาตัวที่หนักที่สุดตัวเดียวของคุณคือคะแนน · รางวัล 🥇 ${money(5000)} + ฉายา 🎣 ราชาตกปลา 1 วัน 🥈 ${money(3000)} 🥉 ${money(1500)} · ร่วมสนุก ${money(200)} (ส่งทางจดหมาย) · เหยื่อแข่ง 🪱 ขายเฉพาะช่วงแข่ง</div>${B('📜 สถิติปลาของเมือง', { fn: 'fishRecs' })}`;
  const left = Math.max(0, FCS.end - (Date.now() + clockOff) - (G?.toff || 0)), medal = ['🥇', '🥈', '🥉'];
  const rows = (FCS.top || []).map((e, i) => `<div class="item"><div class="em">${medal[i] || `<b>${i + 1}</b>`}</div><div class="nm">${esc(e.n)}<small>${G.items[e.f]?.icon || '🐟'} ${esc(G.items[e.f]?.name || '')}</small></div><b>${e.kg.toFixed(2)} กก.</b></div>`).join('') || '<div class="sub">ยังไม่มีใครตกได้ ตัวแรกของคุณขึ้นอันดับ 1 ทันที!</div>';
  return `<h2>🏆 แข่งตกปลา</h2><div class="sub">เหลือ ${Math.ceil(left / 60000)} นาที · ผู้ร่วมแข่ง ${FCS.n || 0} คน · ปลาตัวที่หนักที่สุดตัวเดียวของคุณคือคะแนน</div>
    ${FCS.me ? `<div class="sub" style="font-weight:700">ของคุณ: อันดับ ${FCS.me.rank} · ${G.items[FCS.me.f]?.icon || '🐟'} ${FCS.me.kg.toFixed(2)} กก.</div>` : ''}
    <div class="list">${rows}</div>
    <div class="sub">รางวัล 🥇 ${money(FCS.prizes?.[0] || 5000)} 🥈 ${money(FCS.prizes?.[1] || 3000)} 🥉 ${money(FCS.prizes?.[2] || 1500)} · คนอื่นที่ตกได้ ${money(FCS.join || 200)} · ส่งทางจดหมาย ✉️ หลังจบ</div>
    <div class="grid2">${B(`🪱 เหยื่อแข่ง x5 ${money(250)}`, { fn: 'fcBait' }, 'good', (me.money || 0) < 250)}${B('📍 ไปท่าตกปลา', { fn: 'guidePt', x: 26, y: 67, area: 'town', label: 'ท่าตกปลา' }, 'primary')}</div>
    <div class="sub">🪱 มีเหยื่อแข่ง ${me.inv?.fcbait || 0} ชิ้น · ใช้อัตโนมัติตอนแข่ง ปลาที่ตกได้หนักขึ้น 20–50%</div>
    ${B('📜 สถิติปลาของเมือง', { fn: 'fishRecs' })}`;
}
function catchPop({ item: id, first, kg, clubPrice, pb, daily, achievements = [], quests = [], bonuses = [], note }) {
  const it = G.items[id]; if (!it) return;
  const old = $('.catchPop'); if (old) stgEnd();
  const modal = $('.nbFishPop .nbCatchNotes'), en = window.LT_LANG === 'en';
  const d = document.createElement('div');
  d.className = modal ? 'catchDetails' : `catchPop r${it.rar}`;
  d.setAttribute('role', 'status');
  const low = !modal && innerHeight <= 600, bits = [];   // low / tiny screens: three short lines, so it finds a place beside the buttons
  if (!modal) d.innerHTML = `${fishBig(id) ? `<img class="cBig" src="${fishBig(id)}" alt="">` : itemIco(id, 96, 64)}<b>${esc(it.name)}${low ? ' ' + rarTag(id) : ''}</b>`;
  const line = text => {
    const el = document.createElement('small'); el.textContent = text; d.appendChild(el);
  };
  if (!low) d.insertAdjacentHTML('beforeend', rarTag(id));
  const badge = (text, short = text) => low ? bits.push(short) : line(text);
  const weight = kg ? kg.toFixed(2) + (en ? ' kg' : ' กก.') : '';
  const price = Number.isFinite(clubPrice) ? (en ? 'Club ~' : 'สมาคมรับซื้อ ~') + money(clubPrice) : '';
  if (weight || price) line([weight, low && price ? '~' + money(clubPrice) : price].filter(Boolean).join(' · '));
  if (first) badge(en ? '📖 Added to fish collection' : '📖 บันทึกปลาชนิดใหม่แล้ว', en ? '📖 New!' : '📖 ชนิดใหม่');
  if (pb) badge(en ? '🏅 Personal best!' : '🏅 สถิติใหม่!');
  if (note) line(tr(note.replace(/^ · /, '')));
  if (daily) badge(`🎣 ${en ? 'Daily' : 'รายวัน'} ${daily.p}/${daily.n}${daily.done ? ' ✅ +' + daily.reward + ' LC' : ''}`);
  if (bits.length) { line(''); for (const b of bits) { const s = document.createElement('span'); s.textContent = b; d.lastChild.append(s, ' '); } }
  for (const q of quests) {
    if (daily?.done && q.kind === 'done' && q.type === 'fish') continue;
    const label = q.text || (q.kind === 'wall' ? (en ? 'Weekly bonus' : 'โบนัสรายสัปดาห์') : (en ? 'Daily bonus' : 'โบนัสรายวัน'));
    line(`✅ ${tr(label)} +${money(q.reward)}${q.gems ? ' +💎' + q.gems : ''}${q.streak ? ' 🔥 ' + q.streak : ''}`);
  }
  for (const key of achievements) {
    const ac = G.ach?.find(x => x.id === key);
    if (ac) line(`🏅 ${tr(ac.title)} · ${ac.nt ? (en ? 'Claim in Achievements' : 'รับที่หน้าความสำเร็จ') + ' 💎' + ac.g : (en ? 'New title' : 'ฉายาใหม่')}`);
  }
  for (const b of bonuses) line(b.icon + ' ' + tr(b.msg));
  if (modal) { modal.before(d); return; }
  if (achievements.length) FX.play('medal'); else if (quests.length) FX.play('quest');
  stage(d, Math.min(6500, Math.max(3000, d.childElementCount * 620)), { now: true });
}
// item icon: fish have their own pixel sprite; everything else is an emoji. Fish also carry a rarity tag.
const buffTxt = id => (G.items[id]?.buff || []).map(k => G.buffs?.[k] ? G.buffs[k].icon + G.buffs[k].name : '').join(' ');   // 🍳 a chef dish's buffs
// 🖼️ items that have no drawing of their own yet borrow one from the town art (no emoji on screen); meals show their fish
const ITEM_ART = { carrot: 'bld/cr_carrot_4', strawberry: 'bld/cr_strawberry_4', tomato: 'bld/cr_tomato_4', sunflower: 'bld/cr_sunflower_4', pumpkin: 'bld/cr_pumpkin_4', watermelon: 'bld/cr_watermelon_4', r_egg: 'kit/i_egg', r_milk: 'bld/i_milk',
  n_jasmine: 'cem/n_jasmine', n_moonshroom: 'cem/n_moonshroom', n_firefly: 'cem/n_firefly', n_moonstone: 'cem/n_moonstone', n_spiritpearl: 'cem/n_spiritpearl', c_saisin: 'cem/c_saisin', c_lamp: 'cem/c_lamp',
  chest: 'phapp/rewards', kaengsom: 'bld/i_pot', wood: 'bld/firewood', crystal: 'kit/i_gem', gshard: 'kit/i_gem' };
const ITEM_FISH = { mackerel_fry: 'mackerel', goong_tomyum: 'shrimp', squid_grill: 'squid', crab_rice: 'crab', eel_grill: 'eel', salmon_steak: 'salmon', tuna_yum: 'tuna' };
const itemIco = (id, w = 40, h = 30) => { if (ITEM_ART[id] && !G.items[id]?.img) return `<img class="rodI" src="assets/${ITEM_ART[id]}.webp" width="${h}" height="${h}" alt="" style="object-fit:contain">`;
  if (ITEM_FISH[id] && G.items[ITEM_FISH[id]]?.spr && !G.items[id]?.spr) return `<canvas class="fspr" data-spr="${G.items[ITEM_FISH[id]].spr}" width="${w}" height="${h}"></canvas>`;
  const it = G.items[id]; if (it?.pa !== undefined) return `<i class="ptA ptA-${id.slice(-1)}" style="width:${h}px;height:${h}px;background-size:${28 * h}px ${h}px;background-position:-${it.pa * h}px 0"></i>`;   // 🧩 the job's own part picture, glow = rarity colour
  if (it?.img) return `<img class="rodI" src="assets/${it.img}.webp" width="${h}" height="${h}" alt="">`; const c = it?.spr ? `<canvas class="fspr" data-spr="${it.spr}" width="${w}" height="${h}"></canvas>` : it?.icon ? `<span class="keepEmo">${it.icon}</span>` : ''; return it?.tic ? `<span class="ptI">${c}<b>${it.tic}</b></span>` : c; };
// 🎒 item grade 1–5: its own rarity (fish, pets…), else by value
const itemGrade = id => { const it = G.items[id] || {}, b = it.base || 0; return it.rar || it.pr || (b >= 500000 ? 5 : b >= 50000 ? 4 : b >= 2000 ? 3 : b >= 200 ? 2 : 1); };
const rarTag = id => { const r = G.items[id]?.rar || G.items[id]?.pr; return r ? `<span class="rtag r${r}">${G.fishRarity?.[r] || ''}</span>` : ''; };
const atMyHome = () => { const m0 = P.get(myId), r0 = m0 && areaOf(m0.x, m0.y); return !!(r0 && r0.rk === 'house' && r0.house === me.house && me.hown); };
const itemRow = (id, right, sub = '', eat) => { const it = G.items[id], et = eat && it.eat ? '🍚' + eatText(it.eat) : '', tg = [et, it.buff ? buffTxt(id) : ''].filter(Boolean).join(' '); return `<div class="item rr${itemGrade(id)}"><div class="em">${itemIco(id)}</div><div class="nm">${esc(it.name)}${rarTag(id)}${tg ? ` <span class="tag">${tg}</span>` : ''}${sub ? `<small>${sub}</small>` : ''}</div>${right}</div>`; };
const toolIco = (c, t, w = 36) => `<img class="rodI" src="assets/tools/${c}${Math.min(3, Math.max(1, t))}.webp" width="${w}" height="${w}" alt="">`;   // 🛠️ career tool per level (public/assets/tools/)
const rodIco = (k, w = 36) => `<img class="rodI" src="assets/rods/${k}.webp" width="${w}" height="${w}" alt="">`;   // 🎣 rod icons (public/assets/rods/)
function itemRowRaw(icon, name, sub, right) { return `<div class="item"><div class="em">${icon}</div><div class="nm">${name}${sub ? `<small>${sub}</small>` : ''}</div>${right}</div>`; }
const foodE = e => (e?.energy || 0) + Math.round((e?.hunger || 0) * (G?.foodE || 0));   // 🍗 hunger off: food gives energy (server/vitals.js)
const eatText = e => [!G?.foodE && e.hunger && `🍗+${e.hunger}`, foodE(e) && `⚡+${foodE(e)}`, e.health && `❤️+${e.health}`].filter(Boolean).join(' ');
let chatTab = 'all', worldAt = 0, godTab = 'quick';
// world chat: one line every 3 seconds. Too soon -> say so and keep what was typed, so nothing is lost
function worldOk(ch) {
  if (ch !== 'world') return true;
  const left = Math.ceil((worldAt + 3000 - Date.now()) / 1000);
  if (left > 0) { toast(`แชทโลกส่งได้ทุก 3 วินาที · รออีก ${left} วินาที แล้วกดส่งใหม่ได้เลย (ข้อความยังอยู่ในช่องพิมพ์)`, '💬', false); return false; }
  worldAt = Date.now(); return true;
}
const chatHtml = () => chatLog.filter(m => !blkd(m)).filter(m => chatTab === 'all' ? true : m.sys || (chatTab === 'world' ? m.w : !m.w)).map(m => m.sys ? `<div class="sys">${esc(m.text)}</div>` : `<div class="${m.w ? 'w' : ''}">${m.vl ? `<span class="vipC v${Math.min(5, m.vl)}${m.vg ? ' vg' : ''}">${m.vl | 0}</span>` : ''}<b${m.adm ? ' class="admN"' : m.vl ? ` class="vipN v${Math.min(5, m.vl)}"` : ''}>${m.adm ? '👑 ' : ''}${esc(m.name)}</b>: ${esc(m.text)}</div>`).join('');
