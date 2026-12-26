// 🛏️ lying down in bed: the screen slowly goes dark for a moment, then wakes back up (like really falling asleep)
function sleepFade() {
  const mp = P.get(myId); if (document.getElementById('sleepFade') || mp && areaOf(mp.x, mp.y)?.rk === 'hospital') return;   // hospital bed: stay awake to accept the doctor's offer
  const d = document.createElement('div'); d.id = 'sleepFade'; d.innerHTML = '<span>💤 Zzz…</span>';
  document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
}
function msHint(st) {
  if (!st) return '';
  const it = st.item && G.items[st.item], f0 = st.npc && folkById(st.npc), who = f0 ? f0.name : (st.npc ? msNm(st.npc) || 'คนในเรื่อง' : '');
  return ({ scene: '🎬 มีฉากใหม่รอดูอยู่', talk: f0?.gone ? `🕯️ ความทรงจำกับ${who}` : `💬 ไปคุยกับ${who}`, go: `${st.h ? `⏳ ${waitTxt(st.h)} · ` : ''}📍 ไปที่${st.label}`, give: `🎁 นำ ${it ? it.icon + it.name : ''} ×${st.n} ไปให้${who} (มี ${Math.min(me?.inv?.[st.item] ?? st.have ?? 0, st.n)}/${st.n}) · 🛒 หาที่: ${itemWhere(st.item)}`,
    do: `✅ ${st.label} (${Math.min(st.prog || 0, st.n)}/${st.n})`, choice: `❓ ${st.q}` })[st.k] || '';
}
// 🔮 14-Type Viral Personality Wrapped Card (9:16 PNG for IG Story / TikTok)
const PERSONA_TYPES = {
  legend:   { icon: '🏆', title: 'ตำนานผู้พิทักษ์ Lifetown', tag: 'SECRET RARE · 1%', bg1: '#1e1b4b', bg2: '#78350f', acc: '#fbbf24', q1: 'คุณไม่ได้แค่ผ่านมาเล่น แต่กลายเป็นส่วนหนึ่งของหัวใจเมืองนี้ไปแล้ว', q2: 'ทุกความทรงจำและคู่หูข้างกายคือหลักฐานว่าคุณไม่เคยยอมแพ้', traits: ['#ตำนานเมือง', '#ใจแกร่ง', '#ผู้นำแสง'] },
  newbie:   { icon: '🌱', title: 'นักเดินทางหน้าใหม่', tag: 'DAY 1 · ยินดีต้อนรับ', bg1: '#064e3b', bg2: '#0f766e', acc: '#34d399', q1: 'ก้าวแรกในเมืองที่ชีวิตเลือกได้ อาจยังงงๆ แต่เต็มไปด้วยความหวัง', q2: 'เรื่องราวดีๆ และมิตรภาพใหม่กำลังรอคุณอยู่ข้างหน้า', traits: ['#มือใหม่ไฟแรง', '#พร้อมเริ่มต้น', '#ชีวิตนี้ปั้นได้'] },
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
  c.fillText('✦  LIFETOWN · ชีวิตนี้ปั้นได้  ✦', W / 2, 64);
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
Object.assign(FN, {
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
  openMain(m) { send({ t: 'folks' }); send({ t: 'ms', a: 'view' }); openPanel({ kind: 'ms', ss: m?.ss }); },   // ss = which season; none = the one with something to do
  msAdv() { send({ t: 'ms', a: 'adv' }); },
  msAsk() { const v = MSV, st = v?.step; if (st?.k === 'choice') msShow({ ss: 1, no: v.ch + 1, ti: v.chs[v.ch], si: v.si, sn: v.sn, bg: st.bg || v.bg, lines: [{ s: st.npc, nm: msNm(st.npc), x: st.q }], opts: st.opts }); },
  msNew() { if (confirm('เริ่มเนื้อเรื่องรอบใหม่?\nรีเซ็ตแค่ความคืบหน้าเรื่องหลัก · เงิน บ้าน อาชีพ ไอเทม ความสนิท และสมุดฉากจบยังอยู่ครบ')) send({ t: 'ms', a: 'new' }); },
});