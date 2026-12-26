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
function busRide(m) {
  if (m.mine) BUS = { ...(BUS || {}), mine: m.mine };
  const P = PAX99[m.seat] || PAX99[1], n = (m.mine || []).length;
  FX.play('creak'); new Image().src = paxSrc(m.seat); msShow({ title: '🚌 รถเมล์สาย 99', side: 1, bg: 'bus99_door', seat: m.seat, lines: [{ x: 'ประตูรถเปิดเอง... ไม่มีคนขับ' }, { x: 'ในรถเย็นเฉียบ นาฬิกาบนรถหยุดอยู่ที่ 03:17', bg: 'bus99_inside' },
    { pax: 1, x: m.isNew ? `ผู้โดยสาร${P.st || `เบาะที่ ${m.seat + 1}`} หันมามองคุณ... <b>${P.n}</b>` : `${P.n} พยักหน้าให้คุณเหมือนคนรู้จักกันมานาน` },
    ...(m.isNew ? P.l : [P.l[P.l.length - 1]]).map(x => x.startsWith('"') ? { s: 'pax', nm: P.n, pax: 1, x } : { x, pax: 1 }),
    { bg: 'bus99_gone', x: 'พริบตาเดียว คุณยืนอยู่ที่ป้ายคนเดียว รถเมล์หายไปแล้ว' },
    { x: (m.isNew ? `🎫 ได้ตั๋วของ${P.n} (${n}/12) · ` : '') + `🎁 💎${m.gems} + 🧧 ผ้ายันต์นำโชค` + (m.full ? `<br>🎉 ครบ 12 ใบ! ได้อีก 💎${m.full} + ฉายา "ผู้โดยสารคนที่ 13" + 👮 ชุดคนขับรถเมล์สาย 99 (ใส่ให้แล้ว)` : '') }] });
}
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
    ov.id = 'dream99';
    ov.innerHTML = '<b>สาย 99</b><canvas width="320" height="320"></canvas><strong></strong>';
    ov.lastChild.textContent = wakeLine99;
    document.body.appendChild(ov);
    d.timer = setTimeout(endDream99, 2000);
    const g = ov.querySelector('canvas').getContext('2d');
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

// 👻 inside bus 99, on the picture (it slides and grows with it): the lamp fails now and then, the clock stopped at 03:17, rain and lights pass behind the windows, tonight's passenger in the aisle
const PAX_V = 1, paxSrc = i => `assets/ms/pax99_${i}.webp?v=${PAX_V}`;   // tools/cut_bus99.py
const bus99Set = seat => `<i class="b9w l"></i><i class="b9w r"></i><svg class="b9c" viewBox="0 0 2000 1125" preserveAspectRatio="none" aria-hidden="true"><text x="1001" y="323" data-raw>03:17</text></svg><img class="b9p" src="${paxSrc(seat)}" alt=""><i class="b9d"></i>`;