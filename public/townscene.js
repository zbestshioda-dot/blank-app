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
  const b = FOLKS?.find(f => f.bday && f.bday[0] === dt.month + 1 && f.bday[1] === dt.day && f.id !== NEV_HOST[rk] && !f.gone); if (!b) return null;
  const nm = msNm(b.id), h = NEV_HOST[rk], g = ['dam', 'may', 'joe', 'mprang', 'tonkla', 'james'].filter(x => x !== b.id && !me.gone?.includes(x)).slice(0, 2);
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