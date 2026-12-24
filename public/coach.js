'use strict';
// 🧭 the new starter coach ("คู่มือเมืองใหม่", 18 Dec): new players wake up in hospital and are walked through the first minutes
// one small step at a time, with a spotlight on the thing to tap (the rest of the screen dims; taps still go through).
// part of game.js (server/static.js puts it back at `//#part coach.js`). Server side: server/coach.js (a.nb.cs = saved step).
// Steps: hospital (status, nurse, buy + use medicine) → 1 minimart (map, buy + eat) → 2 lake (fish, sell, egg: name + 6 pats) → 3 job.
const CO = { i: -1, entered: -1, root: null, sig: '', d: {} };
try { CO.d = JSON.parse(localStorage.getItem('lt_coach') || '{}') || {}; } catch { }
const coachOn = () => false;   // 🙈 coach taken off (user-set 19 Dec; server GUIDES_OFF). Was: (me?.nb?.cs || 0) > 0
// what the player sent since the step began (a sure sign a button worked: deposit, post, plant, chat...)
CO.sent = [];
{ const _send = send; send = o => { try { CO.sent.push([performance.now(), o]); if (CO.sent.length > 40) CO.sent.shift(); } catch { } return _send(o); }; }
const coSent = f => CO.sent.some(([t, o]) => t >= (CO.t0 || 0) && (() => { try { return f(o); } catch { return false; } })());
const coText = (re, scope = '#panelBody') => { for (const b of document.querySelectorAll(scope + ' button')) if (re.test(b.textContent) && coVis(b)) return b; return null; };
const coRect = (x, y, w, h) => ({ getBoundingClientRect: () => ({ left: x - w / 2, top: y - h / 2, right: x + w / 2, bottom: y + h / 2, width: w, height: h }) });
const coSelf = () => { try { const p = window.__lt.meXY(); return p && coRect(p[0], p[1] - TS * .5, TS * 1.6, TS * 2.4); } catch { return null; } };
const coHome = () => !!me?.hown && me.house >= 0 && !me.guest;
const coInHome = () => { const b = STN('hbed' + me.house), m = coMe(); return !!(b && m && areaOf(m.x, m.y)?.id === areaOf(b.x, b.y)?.id); };
const coSanta = () => (me?.outfits || []).includes('santa') || Date.now() + clockOff < Date.parse('2027-01-01T00:00:00+07:00');
const coSave = () => { try { localStorage.setItem('lt_coach', JSON.stringify(CO.d)); } catch { } };
const coVis = e => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth ? e : null; };
// a phone app: lit when it is on screen; on another page, slide there by itself after a moment (shows the swipe)
const coApp = n => { const e = $(`.phApp[data-n="${n}"]`); if (!e) return coQ('#panelBody .phPages'); if (coVis(e)) return e; if (performance.now() - CO.t0 > 2200) e.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); return coQ('#panelBody .phDots') || coQ('#panelBody .phPages'); };
const coPhone = () => coQ('#fmPhone') || coQ('#phoneBtn') || coQ('#hamBtn');
const coQ = s => { for (const e of document.querySelectorAll(s)) if (coVis(e)) return e; return null; };
const coBtn = sub => { let off = null; for (const b of document.querySelectorAll('#panelBody button[data-m],#fkPop button[data-m]')) if (b.dataset.m.includes(sub)) { if (coVis(b) && coInView(b)) return b; off = off || b; }
  if (off && CO.scr !== CO.i + sub) { CO.scr = CO.i + sub; off.scrollIntoView({ block: 'center', behavior: 'smooth' }); }   // in the panel but scrolled out of sight: bring it in
  return off && coVis(off) ? off : null; };
const coInView = e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; };
const coMe = () => P.get(myId);
const coNear = (key, r = 2.3) => { const t = targetOf(key), m = coMe(); return !!(t && m && t.x != null && areaOf(m.x, m.y)?.id === areaOf(t.x, t.y)?.id && Math.hypot(t.x - m.x, t.y - m.y) < r); };
const coPanel = k => panel?.kind === k;
const coInv = id => me?.inv?.[id] || 0;
const coAct = () => coQ('#actBtn');
// shop grids: tap the card first, then the buy button in the bar at the bottom
const coShop = sub => coQ(`#panelBody .pDock button[data-m*='${sub}']`) || coVis([...document.querySelectorAll('#panelBody .list .item')].find(it => it.querySelector(`[data-m*='${sub}']`))) || coBtn(sub);
const coMap = () => coQ('#fmMap') || coQ('#miniWrap');
const coMapOpen = () => !$('#mapView')?.classList.contains('hidden');
const coEgg = () => me?.nb?.egg;
const coGear = c => { const gT = G.gear?.types?.[c]; return !gT || Object.keys(me.inv || {}).some(k => (me.inv[k] || 0) > 0 && G.items[k]?.kind === 'gear' && G.items[k].gt === c) || (me.gup || []).some(u => u && u.t === c); };
const coApplyAt = c => ['staff_' + c, G.careers?.[c]?.where].find(k => k && STN(k));
// careers a newcomer can take today: a place to apply and no licence needed
const coCareers = () => Object.entries(G.careers || {}).filter(([k, c]) => k !== 'none' && !(c.need || []).length && coApplyAt(k)).map(([k]) => k);
// a step: ch = chapter, t = text (or fn), el = what to light up, pk = the panel it lives in (else the action button is lit),
// go = guide arrow target, enter = once on arrival, done = move on, manual = a "next" button, soft = ring only (no dim)
const coUse = id => [
  { t: 'แตะปุ่ม 🎒 กระเป๋า', enter: () => { if (panel && !coPanel('bag')) closePanel(); }, el: () => coQ('#bagBtn'), done: () => coPanel('bag') },
  { t: `แตะ ${G.items[id]?.icon || ''} ${G.items[id]?.name || ''} ในกระเป๋า`, pk: 'bag', el: () => coBtn(`"k":"bgIt","id":"${id}"`), done: () => coPanel('bag') && panel.pop?.id === id || !!coBtn(`"t":"use","item":"${id}"`) },
  { t: id === 'bento' ? 'กด กิน เลย!' : 'กด ใช้ เพื่อกินยา', pk: 'bag', el: () => coBtn(`"t":"use","item":"${id}"`), enter: () => { CO.d.n0 = coInv(id); coSave(); }, done: () => coInv(id) < (CO.d.n0 ?? 1) },
];
const COACH = () => [
  // 🏥 waking up
  { ch: '🏥 ตื่นที่โรงพยาบาล', t: 'คุณเพิ่งฟื้นที่โรงพยาบาล ดูแถบสถานะตรงนี้: <b>เลือดเหลือ 50</b> และ<b>ความอิ่มเหลือ 0</b> ต้องฟื้นฟูร่างกายก่อนนะ', el: () => [coQ('.bar[data-bar="health"]'), coQ('.bar[data-bar="hunger"]')].filter(Boolean), manual: 1 },
  { ch: '🏥 ตื่นที่โรงพยาบาล', dlg: 1, enter: () => dialog({ name: '👩‍⚕️ พยาบาลแก้ว', lines: ['ฟื้นแล้วเหรอ! โล่งอกไปที...', 'เมื่อคืนรถเมล์สาย 99 เกิดอุบัติเหตุ คุณหมดสติไปทั้งคืนเลยนะ', 'ร่างกายยังอ่อนแรงอยู่ เลือดเหลือแค่ครึ่งเดียว ท้องก็ว่าง', 'เดินมาที่เคาน์เตอร์พยาบาลตรงโน้น มาซื้อยาบำรุงก่อนนะ'] }), done: () => !dlgQ },
  { ch: '🏥 ตื่นที่โรงพยาบาล', t: 'เดินตามลูกศรไปที่<b>เคาน์เตอร์พยาบาล</b> (ลากจอยสติ๊ก หรือแตะพื้นที่อยากไป)', go: 'hospital', el: () => coNear('hospital') ? coAct() : null, soft: 1, done: () => coNear('hospital') },
  { ch: '🏥 ตื่นที่โรงพยาบาล', t: 'นี่คือ<b>ปุ่มแอคชั่น</b> ใช้คุย ซื้อของ ทำงาน กดเลย!', el: coAct, done: () => coPanel('hospital') },
  { ch: '🏥 ตื่นที่โรงพยาบาล', t: 'แตะแท็บ <b>ซื้อยา</b>', pk: 'hospital', el: () => coBtn('"care":"meds"'), done: () => coPanel('hospital') && panel.care === 'meds' },
  { ch: '🏥 ตื่นที่โรงพยาบาล', t: 'ซื้อ 💊 <b>ยาแก้ปวด/ยาบำรุง</b> (เลือด +20)', pk: 'hospital', el: () => coBtn('"a":"medbuy","item":"painkiller"'), done: () => coInv('painkiller') > 0 },
  ...coUse('painkiller').map(s => ({ ch: '🏥 ตื่นที่โรงพยาบาล', ...s })),
  // 🏪 mission 1: food
  { ch: '🏪 ภารกิจ 1: หาอะไรกิน', t: 'ดีขึ้นแล้ว! แต่<b>ท้องยังว่าง</b> ไปหาของกินที่มินิมาร์ทกัน แตะ<b>แผนที่</b>เพื่อดูทั้งเมือง', el: coMap, done: coMapOpen },
  { ch: '🏪 ภารกิจ 1: หาอะไรกิน', t: 'เลื่อนรายการ แล้วแตะ <b>🏪 ร้านสะดวกซื้อ</b> ระบบจะพาเดินไปเอง', el: () => coMapOpen() ? coQ('#mapLegend .mCard[data-q*="สะดวกซื้อ"]:not([hidden])') : coMap(),
    enter: () => setTimeout(() => $('#mapLegend .mCard[data-q*="สะดวกซื้อ"]:not([hidden])')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300), done: () => !coMapOpen() && (setGuide('cstore', true, true), 1) },
  { ch: '🏪 ภารกิจ 1: หาอะไรกิน', t: 'เดินตาม<b>ลูกศรสีเหลือง</b>ไปมินิมาร์ท ถึงแล้วกดปุ่มแอคชั่นที่เคาน์เตอร์', go: 'cstore', el: () => coNear('cstore') ? coAct() : null, soft: 1, done: () => coPanel('cstore') },
  { ch: '🏪 ภารกิจ 1: หาอะไรกิน', t: 'ซื้อ 🍱 <b>ข้าวกล่องเวฟ</b>', pk: 'cstore', el: () => coShop('"item":"bento"'), done: () => coInv('bento') > 0 },
  ...coUse('bento').map(s => ({ ch: '🏪 ภารกิจ 1: หาอะไรกิน', ...s })),
  // 🎣 mission 2: fish, sell, egg → pet
  { ch: '🎣 ภารกิจ 2: ตกปลา', t: '✅ ผ่านบทที่ 1! อิ่มแล้วก็ต้องหาเงิน ไป<b>ตกปลาที่ทะเลสาบ</b>กัน เดินตามลูกศร', go: 'nbwater', soft: 1, done: () => coNear('nbwater', 3.2) || (me.nb?.p?.[1] || 0) >= 1 },
  { ch: '🎣 ภารกิจ 2: ตกปลา', t: 'นี่คือ<b>เบ็ด</b>ของคุณ 🎣 กดปุ่มนี้เหวี่ยงเบ็ด รอปลากิน แล้วกดอีกทีตอน<b>เข็มอยู่ในแถบเขียว</b>', el: coAct, soft: 1, done: () => !!me.nb?.f1 || (me.nb?.p?.[1] || 0) >= 1 },
  { ch: '🎣 ภารกิจ 2: ตกปลา', t: 'ได้ปลาแล้ว! เอาไปขายที่<b>สมาคมประมง</b> ถึงแล้วกดปุ่มแอคชั่น', go: 'fishclub', el: () => coNear('fishclub') ? coAct() : null, soft: 1, done: () => coPanel('fishclub') || (me.nb?.p?.[2] || 0) >= 1 },
  { ch: '🎣 ภารกิจ 2: ตกปลา', t: 'กด <b>💰 ขาย</b> ปลาของคุณ', pk: 'fishclub', el: () => coBtn('"a":"sell"'), done: () => (me.nb?.p?.[2] || 0) >= 1 },
  { ch: '🥚 ภารกิจ 2: ไข่ปริศนา', t: () => coEgg() ? 'ได้<b>ไข่สัตว์เลี้ยง</b>! ตั้งชื่อให้มันหน่อย แล้วกด ✏️ ตั้งชื่อ' : 'รอสักครู่ มีของขวัญกำลังมา...', enter: () => { closePanel?.(); },
    el: () => { if (coEgg() && !coEgg().h && !$('.nbEgg')) nbEggCard(); return coQ('.nbEgg .nbEggForm'); }, done: () => !!coEgg()?.n || !!coEgg()?.h },
  { ch: '🥚 ภารกิจ 2: ไข่ปริศนา', t: () => `<b>ลูบไข่</b> 6 ครั้ง แล้วไข่จะฟัก! (${Math.min(6, coEgg()?.pat || 0)}/6)`, el: () => { if (coEgg() && !coEgg().h && !$('.nbEgg')) nbEggCard(); return coQ('.nbEgg .nbEggPat'); },
    done: () => !!coEgg()?.h || !!me.pet && !coEgg(), leave: () => { $('.nbEgg')?.remove(); toast('🐣 ไข่ฟักแล้ว! ได้สัตว์เลี้ยงคู่ใจ เปิดดูได้ที่ 🎒 กระเป๋า', '🐾'); } },
  // 💼 mission 3: a job
  { ch: '💼 ภารกิจ 3: หางานทำ', pick: 1, t: '👩‍💼 <b>พี่ฟ้า (พนักงานบริษัท):</b> "เก่งมาก! ทีนี้อยากทำงานอะไรดี?" เลือกได้เลย เดี๋ยวพาไปสมัคร', done: () => !!CO.d.car || me.career !== 'none' },
  { ch: '💼 ภารกิจ 3: หางานทำ', t: () => `ต้องมี<b>อุปกรณ์อาชีพ</b>ก่อน เดินตามลูกศรไป<b>ร้านอุปกรณ์</b> แล้วซื้อ ${G.gear?.types?.[CO.d.car]?.icon || '🛠️'} ${esc(G.gear?.types?.[CO.d.car]?.name || '')}`,
    go: 'toolshop', arrive: 'toolshop', pk: 'toolshop', el: () => coPanel('toolshop') ? coBtn(`"a":"gbuy","g":"${CO.d.car}"`) : null, soft: 1, done: () => !CO.d.car || me.career !== 'none' || coGear(CO.d.car) },
  { ch: '💼 ภารกิจ 3: หางานทำ', t: () => `เดินตามลูกศรไปสมัครงาน<b>${esc(G.careers?.[CO.d.car]?.name || '')}</b> ถึงแล้วหน้าสมัครจะเด้งขึ้นมาเอง`,
    go: () => coApplyAt(CO.d.car), arrive: () => coApplyAt(CO.d.car), el: () => coBtn(`"a":"apply","career":"${CO.d.car}"`), soft: 1, done: () => me.career !== 'none' },
  // 🎅 mission 4: a gift by mail, then get dressed
  ...[
    { t: 'มี<b>จดหมาย</b>ถึงคุณ! แตะ ✉️ เพื่อเปิดอ่าน', el: () => coQ('#mailFab') || coQ('#fmMail'), enter: () => { if (!coQ('#mailFab') && !coQ('#fmMail')) openPanel({ kind: 'mail' }); }, done: () => coPanel('mail') || (me.outfits || []).includes('santa') },
    { t: 'กด <b>🎁 รับของขวัญ</b> ชุดซานต้าจากเมือง', pk: 'mail', el: () => coBtn('"t":"mailclaim"'), done: () => (me.outfits || []).includes('santa') },
    { t: 'ปิดจดหมาย แล้วแตะ <b>📱 มือถือ</b> ทุกเมนูของเมืองอยู่ในนี้', enter: () => {}, el: () => coPanel('mail') ? coQ('#panelX') : coPhone(), done: () => coPanel('phone') || coPanel('bag') && panel.gtab === 'wear' },
    { t: 'ปัดไปหน้า <b>บ้านและเมือง</b> แล้วแตะ <b>👗 ตู้เสื้อผ้า</b>', pk: 'phone', el: () => coApp('ตู้เสื้อผ้า'), done: () => coPanel('bag') && panel.gtab === 'wear' },
    { t: 'กด <b>ใส่</b> ชุดซานต้า 🎅', pk: 'bag', el: () => coBtn('"outfit":"santa"'), done: () => me.outfit === 'santa' || !(me.outfits || []).includes('santa') },
  ].map(s => ({ ch: '🎅 ภารกิจ 4: ของขวัญ & แต่งตัว', skip: () => !coSanta(), ...s })),
  // 🏦 mission 5: the bank
  ...[
    { t: 'พกเงินสดเยอะเสี่ยงโดนขโมย! ไป<b>ธนาคาร</b>ฝากเงินกัน ถึงแล้วเมนูธนาคารจะเปิดเอง', go: 'bank', arrive: 'bank', soft: 1, done: () => coPanel('bank') },
    { t: 'นี่คือ<b>เมนูธนาคาร</b>: ⬇️ ฝาก · ⬆️ ถอน · กู้เงิน/ผ่อนคืน · เงินฝากได้<b>ดอกเบี้ย</b>ทุกวัน และกดฝาก/ถอนจากมือถือได้ด้วย', pk: 'bank', el: () => coQ('#panelBody'), soft: 1, manual: 1 },
    { t: 'ลองกด <b>⬇️ ฝาก</b> เงินดู (ฝากครั้งแรกได้ของขวัญ!)', pk: 'bank', el: () => coBtn('"op":"deposit"'), done: () => coSent(o => o.a === 'deposit' || o.op === 'deposit') },
  ].map(s => ({ ch: '🏦 ภารกิจ 5: ธนาคาร', ...s })),
  // 🏠 mission 6: going home, the house, sleeping, the garden
  ...[
    { t: 'แตะที่<b>ตัวละครของคุณ</b> เพื่อเลือก ไปทำงาน หรือ กลับบ้าน', enter: () => closePanel?.(), el: coSelf, done: () => !!$('#selfMenu') },
    { t: 'เลือก <b>🏠 กลับบ้าน</b>', el: () => coQ('#selfMenu [data-a="h"]'), done: () => !$('#selfMenu') },
    { t: 'เดินตามลูกศรไป<b>วินมอไซค์/ป้ายรถเมล์</b> แล้วกดปุ่มแอคชั่น', el: () => (G.stations || []).some(s => s.type === 'transit' && coNear(s.id)) ? coAct() : null, soft: 1, done: () => coPanel('transit') || coInHome() },
    { t: 'นี่คือ<b>เมนูวิน/รถเมล์</b>: แตะที่หมายเพื่อไปถึงทันที กด <b>🏠 ส่งกลับบ้าน</b>', pk: 'transit', el: () => coQ('#panelBody .trHome'), done: () => coSent(o => o.t === 'transit') || coInHome() },
    { t: 'ถึงบ้านแล้ว! เดินตามลูกศร<b>เข้าบ้าน</b> ไปที่เตียง แล้วกดปุ่มแอคชั่น', go: () => areaOf(coMe().x, coMe().y)?.id === 'yard' + me.house ? 'ydoor' + me.house : 'hbed' + me.house, el: () => coNear('hbed' + me.house) || !coInHome() && (G.stations || []).some(s => s.type === 'door' && s.house === me.house && coNear(s.id, 2.6)) ? coAct() : null, soft: 1, done: () => coPanel('hbed') },
    { t: 'เหนื่อยก็<b>นอน</b>! นอนที่บ้านเติมพลังงาน (นอนได้ทุก 2 นาที)', pk: 'hbed', el: () => coText(/นอน/), done: () => coSent(o => /^hbed/.test(o.st || '') || o.a === 'sleep') },
    { t: 'มา<b>จัดบ้าน</b>กัน! ต้นไม้ที่ได้จากธนาคารอยู่ในคลังบ้าน แตะปุ่ม <b>🛋️ จัดบ้าน</b>', enter: () => { if (panel && !coPanel('homedeco')) closePanel(); }, el: () => coQ('#homeBtn'), done: () => coPanel('homedeco') || !!$('#plStore') },
    { t: '<b>จัดบ้าน</b>: เลือกของ แตะวางบนพื้น ลากเพื่อย้าย หมุนได้ เก็บคืนได้ ยิ่งแต่งสวย บ้านยิ่ง<b>สบาย</b> นอนแล้วได้พลังเพิ่ม', el: () => coQ('#panelBody') || coQ('#plStore'), soft: 1, manual: 1 },
    { t: '<b>ปลูกผัก</b>ที่สวนหน้าบ้าน: ซื้อ<b>จอบกับเมล็ด</b>ที่ร้านต้นไม้ → ถือจอบ<b>ขุดหญ้า</b> → ถือเมล็ดแล้วกด<b>หว่าน</b>ทีละช่อง · รดน้ำ · ผักโตแล้วกด<b>เก็บเกี่ยว</b> ไปขายหรือทำอาหารได้', soft: 1, manual: 1, done: () => coSent(o => o.t === 'yfarm' && o.op === 'plant') },
  ].map(s => ({ ch: '🏠 ภารกิจ 6: กลับบ้าน', skip: () => !coHome(), ...s })),
  // 📱 mission 7: the phone + LifeBook
  ...[
    { t: 'แตะ <b>📱 มือถือ</b> ทุกแอปของเมืองอยู่ในนี้', enter: () => closePanel?.(), el: coPhone, done: () => coPanel('phone') },
    { t: '<b>ปัดจอซ้าย-ขวา</b> เพื่อเลื่อนดูแอปหน้าอื่น (แอปแบ่งเป็นหมวด)', pk: 'phone', el: () => coQ('#panelBody .phPages') || coQ('#panelBody .phApps'), soft: 1, manual: 1 },
    { t: 'แตะ <b>จัดแอป</b> หรือกดค้างที่แอปแล้วลาก เพื่อจัดเรียงแอปตามใจ', pk: 'phone', el: () => coQ('#panelBody .phApp'), soft: 1, manual: 1 },
    { t: 'หาแอป <b>📘 lifebook</b> (กล่อง ผู้คน) แล้วแตะ', pk: 'phone', el: () => coApp('lifebook'), done: () => coPanel('ideas') },
    { t: 'เขียนอะไรสักอย่าง (หรือ 📸 ถ่ายรูป) แล้วกด <b>โพสต์</b> ให้ทั้งเมืองเห็น!', pk: 'ideas', el: () => coBtn('"op":"post"'), done: () => coSent(o => o.t === 'idea' && /post|add/.test(o.op || '')) },
  ].map(s => ({ ch: '📱 ภารกิจ 7: มือถือ & LifeBook', ...s })),
  // 📜 mission 8: quests
  ...[
    { t: 'เปิด 📱 มือถือ แล้วแตะ <b>📜 เควสต์</b> ทำเควสต์รายวันได้เงิน+เพชรทุกวัน', enter: () => closePanel?.(), el: () => coQ('#fmQuest') || (coPanel('phone') ? coApp('เควสต์') : coPhone()), done: () => coPanel('quests') },
    { t: '<b>เควสต์</b>: รายวัน/รายสัปดาห์ + เรื่องหลักของเมือง แตะเควสต์ = มีลูกศรพาไป ทำเสร็จกดรับรางวัล', pk: 'quests', el: () => coQ('#panelBody'), soft: 1, manual: 1 },
  ].map(s => ({ ch: '📜 ภารกิจ 8: เควสต์', ...s })),
  // 🛒 mission 9: the market
  ...[
    { t: 'เปิด 📱 มือถือ แล้วแตะแอป <b>ตลาดกลาง</b> (กล่อง เงินและร้าน)', enter: () => closePanel?.(), el: () => coPanel('phone') ? coApp('ตลาดกลาง') : coQ('#fmPhone') || coQ('#phoneBtn'), done: () => coPanel('market') },
    { t: '<b>ตลาดกลาง</b>: ซื้อของที่ผู้เล่นวางขาย หรือ<b>ลงขาย</b>ของของคุณเอง (ปลา ผัก ของคราฟ) ราคาขึ้นลงตามตลาด', pk: 'market', el: () => coQ('#panelBody'), soft: 1, manual: 1 },
  ].map(s => ({ ch: '🛒 ภารกิจ 9: ตลาด', ...s })),
  // 💬 mission 10: chat
  ...[
    { t: 'ทักทายชาวเมือง! แตะช่อง<b>แชท</b> พิมพ์ "สวัสดี" แล้วส่ง', enter: () => { closePanel?.(); try { openChatBox(); } catch { } }, el: () => coQ('#cbIn') || coQ('#cbOpen'), soft: 1, done: () => coSent(o => o.t === 'chat') },
    { t: 'แตะ<b>ชื่อหรือตัวผู้เล่น</b>คนอื่น = ดูโปรไฟล์ เพิ่มเพื่อน แลกของ ชวนซ้อนรถ · ชาวเมือง NPC แตะคุยได้ ให้ของขวัญได้วันละชิ้น', manual: 1 },
  ].map(s => ({ ch: '💬 ภารกิจ 10: เพื่อน & แชท', ...s })),
  // ⚙️ mission 11: settings + what's next
  ...[
    { t: 'เปิด 📱 มือถือ แล้วแตะ <b>⚙️ ตั้งค่า</b>: เสียง ภาษา โหมดประหยัดแบต ปุ่มบนจอ', enter: () => closePanel?.(), el: () => coQ('#fmSet') || (coPanel('phone') ? coApp('ตั้งค่า') : coPhone()), done: () => coPanel('settings') },
    { t: 'จบคู่มือแล้ว! ต่อไปทำ<b>📘 คู่มือเมือง</b>ในรายการเควสต์ ทีละบท มีรางวัลทุกบท · หลงทางแตะแผนที่ได้เสมอ ขอให้สนุกกับชีวิตใหม่ 🎉', soft: 1, manual: 1 },
  ].map(s => ({ ch: '⚙️ ภารกิจ 11: ตั้งค่า & ต่อจากนี้', ...s })),
];
function coachSkip() {
  popup('ข้ามบทสอนทั้งหมด? (ทำต่อเองได้ ภารกิจมือใหม่ยังอยู่)', [['ข้ามเลย', 'warn', () => coachEnd(false)], ['สอนต่อ', 'primary', () => { }]]);
}
var coEndAt = 0;
function coachEnd(win) {
  if (me?.nb) me.nb.cs = -1; send({ t: 'nb.cs', s: -1 }); CO.root?.remove(); CO.root = null; CO.d = {}; coSave();
  try { localStorage.setItem('lt_tut2', '1'); } catch { }
  document.body.classList.remove('coachOn'); guide = null; try { paintNav(); } catch { } coEndAt = Date.now();   // 🧭 no auto-walk to the next starter step right after the end
  if (win) { closePanel?.(); FX.play('levelup'); try { kBanner('🎉 จบบทสอนแล้ว!', 'ยินดีต้อนรับสู่ Lifetown ชีวิตนี้ปั้นได้'); } catch { toast('🎉 จบบทสอนแล้ว! ยินดีต้อนรับสู่เมือง', '🎉'); } }
}
function coGo(s) { const k = typeof s.go === 'function' ? s.go() : s.go; CO.gk = k; if (k && targetOf(k)) setGuide(k, true, true); }
function coachTick() {
  document.body.classList.toggle('coachOn', !!(me && G && coachOn()));   // 🧭 one guide at a time: starter list + story line hide while coaching
  if (!me || !G || !coachOn()) { if (CO.root) { CO.root.remove(); CO.root = null; } return; }
  const S = COACH(); if (CO.i < 0) CO.i = Math.min(S.length - 1, Math.max(0, me.nb.cs - 1));
  if (S[CO.i]?.ch?.startsWith('💼') && !S[CO.i].pick && !CO.d.car && me.career === 'none') CO.i = S.findIndex(s => s.pick);   // the picked job lives on this phone only
  while (S[CO.i]?.skip?.()) CO.i++;   // a step that can't apply to this player (no house, gift over): pass it
  let s = S[CO.i];
  if (!s) return coachEnd(true);
  if (CO.entered !== CO.i) { CO.entered = CO.i; CO.arr = 0; CO.t0 = performance.now(); try { s.enter?.(); } catch (e) { console.error(e); } coGo(s); }
  if (typeof s.go === 'function') { let k; try { k = s.go(); } catch { } if (k !== CO.gk) coGo(s); }   // the way there changed (yard → house door)
  let ok = false; try { ok = !!s.done(); } catch { }
  if (ok) { try { s.leave?.(); } catch { } CO.i++; FX.play('pop'); if (CO.i < S.length) send({ t: 'nb.cs', s: CO.i + 1 }); else return coachEnd(true); return; }
  // arrived: open the shop / apply page by itself (once per step)
  const ar = typeof s.arrive === 'function' ? s.arrive() : s.arrive;
  if (ar && !panel && !dlgQ && performance.now() - (CO.arr || 0) > 4000 && coNear(ar, (STN(ar)?.r || 1.3) + .3)) { CO.arr = performance.now(); const st = STN(ar); if (st) openPanel({ kind: st.type, st: st.id }); }   // in reach of the counter: open it (again, if it was shut)
  const busy = !$('#tut')?.classList.contains('hidden') || $('.nbFishPop') || !$('#dailyWrap')?.classList.contains('hidden') || (dlgQ && !s.dlg) || s.dlg || $('#popup:not(.hidden)');
  coDraw(S, s, busy);
}
// put the tip where it does not cover the lit thing: below → above → beside it → the side with most room (smaller, scrolls)
function coPlace(R) {
  const tip = CO.root.querySelector('.coTip'), ar = CO.root.querySelector('.coArrow'); if (!tip) return;
  const W = innerWidth, H = innerHeight, g = 22, st = tip.style;
  st.left = '50%'; st.right = ''; st.transform = 'translateX(-50%)'; st.maxHeight = ''; st.width = '';
  const h = () => tip.getBoundingClientRect().height, w = () => tip.getBoundingClientRect().width;
  const show = () => { st.visibility = ''; };
  if (!R) { st.top = Math.max(8, H * .22) + 'px'; return show(); }
  const cx = clamp((R.l + R.r) / 2, 24, W - 24), arrow = (cls, x, y) => { if (!ar) return; ar.className = 'coArrow ' + cls; ar.style.left = x + 'px'; ar.style.top = y + 'px'; };
  const below = H - R.b - g - 8, above = R.t - g - 8;
  if (h() <= below) { st.top = (R.b + g) + 'px'; arrow('up', cx, R.b + 4); return show(); }
  if (h() <= above) { st.top = (R.t - g - h()) + 'px'; arrow('down', cx, R.t - 22); return show(); }
  // beside the lit thing (landscape, or a tall thing in the middle)
  const left = R.l - g - 8, right = W - R.r - g - 8, side = Math.max(left, right);
  if (side >= 200) { const tw = Math.min(side, 380); st.width = tw + 'px'; st.transform = ''; st.maxHeight = (H - 16) + 'px';
    if (right >= left) st.left = (R.r + g) + 'px'; else st.left = (R.l - g - tw) + 'px';
    st.top = clamp((R.t + R.b) / 2 - h() / 2, 8, Math.max(8, H - h() - 8)) + 'px';
    const cy = clamp((R.t + R.b) / 2, 20, H - 20); arrow(right >= left ? 'left' : 'right', right >= left ? R.r + 6 : R.l - 24, cy - 13); return show(); }
  // no room anywhere: the bigger side, shorter and scrolling, so the lit thing stays tappable
  if (below >= above) { st.top = (R.b + g) + 'px'; st.maxHeight = Math.max(90, below) + 'px'; arrow('up', cx, R.b + 4); }
  else { st.maxHeight = Math.max(90, above) + 'px'; st.top = Math.max(8, R.t - g - h()) + 'px'; arrow('down', cx, R.t - 22); }
  show();
}
function coDraw(S, s, busy) {
  if (!CO.root) { CO.root = document.createElement('div'); CO.root.id = 'coach'; document.body.appendChild(CO.root);
    CO.root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; FX.play('click');
      if (b.dataset.co === 'skip') coachSkip(); else if (b.dataset.co === 'next') { CO.i++; send({ t: 'nb.cs', s: CO.i + 1 }); } else if (b.dataset.car) { CO.d.car = b.dataset.car; coSave(); } }); }
  if (busy) { CO.root.style.display = 'none'; return; } CO.root.style.display = '';
  // what to light: in a step that lives in a panel, with the panel shut, light the action button again
  let el = null; try { el = s.pk && !coPanel(s.pk) && !s.arrive ? coAct() : s.el?.(); } catch { }
  CO.el = Array.isArray(el) ? el[0] : el;
  if (panel && !s.pk && CO.el?.nodeType === 1 && !CO.el.closest('#panel') && performance.now() - (CO.t0 || 0) > 600) closePanel();   // the thing to tap is on the HUD under an open panel: shut the panel
  const L = (Array.isArray(el) ? el : [el]).filter(Boolean).map(e => e.getBoundingClientRect());
  const R = L.length ? { l: Math.min(...L.map(r => r.left)) - 8, t: Math.min(...L.map(r => r.top)) - 8, r: Math.max(...L.map(r => r.right)) + 8, b: Math.max(...L.map(r => r.bottom)) + 8 } : null;
  const txt = (typeof s.t === 'function' ? s.t() : s.t) || '', reopen = s.pk && !coPanel(s.pk) && !s.arrive ? '<br><small>(กดปุ่มแอคชั่นเปิดร้านอีกครั้ง)</small>' : '';
  const picks = s.pick ? `<div class="coPick">${coCareers().map(k => `<button type="button" data-car="${k}">${G.careers[k].icon} ${esc(G.careers[k].name)}</button>`).join('')}</div>` : '';
  const sig = [CO.i, txt, R && [R.l, R.t, R.r, R.b].map(Math.round).join(), s.soft, innerWidth, innerHeight].join('|');
  if (sig === CO.sig) return; CO.sig = sig;
  CO.root.className = s.soft || !R ? 'soft' : '';
  CO.root.innerHTML = (R ? `<i class="coRing" style="left:${R.l}px;top:${R.t}px;width:${R.r - R.l}px;height:${R.b - R.t}px"></i><b class="coArrow"></b>` : '')
    + `<div class="coTip" style="top:0;visibility:hidden"><div class="coHead"><span><small>${esc(tr(s.ch || ''))}</small></span><button type="button" data-co="skip">${esc(tr('ข้ามบทสอน'))}</button></div>`
    + `<p>${tr(txt)}${reopen}</p>${picks}${s.manual ? `<button type="button" class="coNext" data-co="next">${esc(tr('ต่อ →'))}</button>` : ''}</div>`;
  coPlace(R);
}
setInterval(coachTick, 300);
window.__ltCoachEl = () => CO.el?.nodeType === 1 ? CO.el : null;
window.__ltCoach = () => { const s = COACH()[CO.i] || {}, ar = typeof s.arrive === 'function' ? s.arrive() : s.arrive, t = ar && targetOf(ar), m = coMe(); return { i: CO.i, car: CO.d.car, ar, t: t && [t.x, t.y, areaOf(t.x, t.y)?.id], me: m && [m.x, m.y, areaOf(m.x, m.y)?.id], panel: panel?.kind };   // 🧪 for tools/play.js checks
};
