'use strict';
// 🌅 atmosphere: dusk/dawn grade, fireflies, morning mist, toxic tint
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part atmosphere.js` line, inside game.js's wrapper)
// ---- atmosphere: dusk/dawn colour grade, fireflies at night, morning mist, drifting leaves/petals, rain ripples
const ATM = { fly: null, leaf: null, rip: [] };
const gust = () => { const c = ((Date.now() + clockOff) / 1000) % 34; return c < 7 ? Math.sin(c / 7 * Math.PI) ** 2 : 0; };   // 0..1, a 7-second gust every 34 s
let cvGrade = null;
const CV_GRADE = on => { if (on === cvGrade) return; cvGrade = on; document.getElementById('cv')?.classList.toggle('grade', on); };
// ☁️ layer 4: soft cloud shadows sliding over the ground in the daytime (multiply ~9%, one cached blob drawn 3 times)
function drawCloudShade(t, night, A, rain) {
  const dayK = clamp(1 - night / 0.45, 0, 1);
  if (dayK < .05 || rain || FX_LOW || TOUCH_UI || !A || A.id === 'dungeon') return;
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; const im = glowImg('120,96,80', VW * .38, VH * .26, [[0, 1], [.55, .7], [1, 0]]);
  for (let i = 0; i < 3; i++) { const x = ((t / (70000 + i * 23000) + i * .37) % 1.5 - .25) * VW * 1.4, y = VH * (.2 + i * .3) + Math.sin(t / 9000 + i * 2) * 20; glowAt(im, x, y, .09 * dayK); }
  ctx.restore();
}
// 🌇 layer 2 (light build): golden-hour warmth + warm chocolate vignette, one cached picture redrawn only when the hour moves a step
let wgCv = null, wgKey = '';
function drawWarmGrade(night) {
  if (FX_LOW) return;
  const h = hourNow(), day = clamp(1 - night / 0.55, 0, 1), gold = wd?.ev?.id === 'rain' ? 0 : clamp(1 - Math.abs(h - 17.3) / 1.3, 0, 1), W = Math.ceil(VW * DPR), H = Math.ceil(VH * DPR);
  if (TOUCH_UI && gold <= .02) return;   // 📱 phones: only the golden hour; the vignette is already in shadows.js (lag 18 Dec)
  const key = [W, H, Math.round(day * 20), Math.round(gold * 20)].join();
  if (key !== wgKey || !wgCv) {
    wgKey = key; wgCv ||= document.createElement('canvas'); if (wgCv.width !== W || wgCv.height !== H) { wgCv.width = W; wgCv.height = H; }
    const g = wgCv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (gold > .02) { const gr = g.createLinearGradient(0, 0, VW * .4, VH); gr.addColorStop(0, `rgba(255,170,80,${.22 * gold})`); gr.addColorStop(.6, `rgba(255,140,70,${.10 * gold})`); gr.addColorStop(1, `rgba(120,60,90,${.14 * gold})`); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); }
    if (!TOUCH_UI) { const v = g.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .38, VW / 2, VH / 2, Math.hypot(VW, VH) * .62);
    v.addColorStop(0, 'rgba(38,22,12,0)'); v.addColorStop(1, `rgba(38,22,12,${.28 * Math.max(day, .4)})`); g.fillStyle = v; g.fillRect(0, 0, VW, VH); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(wgCv, 0, 0); ctx.restore();
}
function drawAtmos(t, night, A) {
  if (!A) return;
  const h = hourNow(), rain = wd?.ev?.id === 'rain';
  // (the dusk/dawn glow and the moonlit vignette are part of the sky picture: drawSky)
  CV_GRADE(!FX_LOW && !TOUCH_UI); drawCloudShade(t, night, A, rain);
  // morning mist: slow pale bands drifting across, gone by 8:30
  const mist = clamp(1 - Math.max(0, h - 5) / 3.4, 0, 1) * (h < 9 && h > 4.2 ? 1 : 0) + (rain ? .35 : 0);
  if (mist > .03 && !FX_LOW) {
    ctx.save(); const im = glowImg('235,240,250', VW * .54, VH * .22);
    for (let i = 0; i < 4; i++) {
      const x = ((t / (26000 + i * 7000) + i * .27) % 1.4 - .2) * VW * 1.4 - VW * .2, y = VH * (.18 + i * .22) + Math.sin(t / 5000 + i) * 14, w = VW * .9, hh = VH * .22;
      glowAt(im, x, y, .2 * mist);
    }
    ctx.restore();
  }
  // fireflies: off (user ask 12 Dec)
  if (false && night > .3 && !rain && !FX_LOW && (A.id === 'park' || A.id === 'temple' || A.id === 'farm' || A.id === 'housing' || A.id === 'town')) {
    if (!ATM.fly) ATM.fly = Array.from({ length: ECO ? 14 : 24 }, () => [Math.random(), Math.random(), Math.random() * 6.28, .4 + Math.random() * .8]);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const im = glowImg('210,255,140', 9);
    for (const f of ATM.fly) {
      const x = (f[0] + Math.sin(t / 3100 * f[3] + f[2]) * .06) * VW, y = (f[1] + Math.cos(t / 2300 * f[3] + f[2]) * .05) * VH, tw = .5 + .5 * Math.sin(t / 420 * f[3] + f[2]);
      glowAt(im, x, y, .8 * tw);
    }
    ctx.restore();
  }
  // a small flock crosses the sky now and then (daytime, open maps)
  if (night < .3 && !rain && !FX_LOW && (A.id === 'town' || A.id === 'park' || A.id === 'farm' || A.id === 'housing')) {
    const per = 38000, ph = (t % per) / per;
    if (ph < .32) {
      const q = ph / .32, fx = -60 + q * (VW + 120), fy = VH * (.12 + .06 * Math.sin(q * 3)), flap = t / 110;
      ctx.save(); ctx.strokeStyle = 'rgba(40,40,60,.7)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const bx = fx - Math.abs(i - 2) * 18 - (i > 2 ? 0 : 0), by = fy + (i - 2) * 9 + Math.abs(i - 2) * 6, w = Math.sin(flap + i * .8) * 4.5 + 1;
        ctx.beginPath(); ctx.moveTo(bx - 8, by - w); ctx.quadraticCurveTo(bx - 3, by - w * .2 + 2, bx, by); ctx.quadraticCurveTo(bx + 3, by - w * .2 + 2, bx + 8, by - w); ctx.stroke(); }
      ctx.restore();
    }
  }
  // 🍃 a gust every ~34 s (same moment for everyone): leaves are blown sideways, extra ones fly by, thin wind streaks, trees lean
  const gu = gust(), dt = Math.min(.1, (t - (ATM.lt || t)) / 1000); ATM.lt = t; ATM.wx = ((ATM.wx || 0) + dt * gu * .35) % 1;
  if (gu > .05 && !FX_LOW && A.kind === 'map') {
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,1)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const p = ((t / 1000) * (.55 + i * .07) + i * .23) % 1.3 - .15, y = VH * (.15 + i * .17 + Math.sin(i * 2.1) * .05), x = p * VW, L = VW * .12;
      ctx.globalAlpha = .28 * gu * Math.sin(Math.min(1, Math.max(0, p + .15) / 1.3) * Math.PI); ctx.beginPath(); ctx.moveTo(x - L, y); ctx.bezierCurveTo(x - L * .6, y - 6, x - L * .3, y + 6, x, y - 2); ctx.stroke(); }
    ctx.restore();
  }
  // leaves and petals: off (user ask 12 Dec)
  if (false && night < .3 && !rain && !FX_LOW && A.id !== 'temple') {
    if (!ATM.leaf) ATM.leaf = Array.from({ length: ECO ? 7 : 12 }, () => [Math.random(), Math.random(), Math.random() * 6.28, .5 + Math.random() * .7, Math.floor(Math.random() * 3)]);
    const cols = A.id === 'park' || A.id === 'housing' ? ['#ffc4d6', '#ffe0ea', '#fff3b0'] : ['#9ccc5c', '#c7d96a', '#e2b95c'];
    ctx.save();
    if (!ATM.gl) ATM.gl = Array.from({ length: ECO ? 10 : 18 }, () => [Math.random(), Math.random(), Math.random() * 6.28, .8 + Math.random() * .8, Math.floor(Math.random() * 3)]);
    const all = gu > .05 && !FX_LOW ? ATM.leaf.concat(ATM.gl) : ATM.leaf, nL = ATM.leaf.length;
    for (let i = 0; i < all.length; i++) {
      const f = all[i], sp = .018 * f[3], y = ((f[1] + t / 1000 * sp) % 1.1 - .05) * VH, x = ((f[0] + t / 1000 * .012 * f[3] + ATM.wx * f[3] * 3) % 1.1 - .05) * VW + Math.sin(t / 900 * f[3] + f[2]) * 18;
      if (i >= nL) { ctx.globalAlpha = .85 * gu; }   // the gust's own leaves fade in and out with it
      ctx.translate(x, y); ctx.rotate(t / 700 * f[3] + f[2]); ctx.scale(1, .5 + .5 * Math.abs(Math.sin(t / 500 * f[3] + f[2]))); ctx.fillStyle = cols[f[4]]; if (i < nL) ctx.globalAlpha = .85;
      ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 2.4, 0, 0, 7); ctx.fill(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    ctx.restore();
  }
  // rain: rings spread on the ground where drops land
  if (rain) {
    if (ATM.rip.length < (ECO ? 10 : 18) && Math.random() < .5) ATM.rip.push([Math.random() * VW, VH * .25 + Math.random() * VH * .75, t]);
    ctx.save(); ctx.strokeStyle = 'rgba(210,230,255,.55)'; ctx.lineWidth = 1;
    for (let i = ATM.rip.length - 1; i >= 0; i--) { const r = ATM.rip[i], p = (t - r[2]) / 650; if (p >= 1) { ATM.rip.splice(i, 1); continue; } ctx.globalAlpha = (1 - p) * .7; ctx.beginPath(); ctx.ellipse(r[0], r[1], 2 + p * 11, (2 + p * 11) * .42, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
}
let rainDrops = null;
// ☠️ toxic forest: the screen is tinted green and slow puffs of poison smoke drift across it
function drawToxFog(t) {
  ctx.fillStyle = 'rgba(70,170,40,.2)'; ctx.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 7; i++) {
    const r = Math.max(VW, VH) * (.25 + (i % 3) * .08), x = ((i * 397 + t * (.012 + i * .002)) % (VW + 2 * r)) - r, y = VH * ((i * .37) % 1) + Math.sin(t / 2400 + i) * TS;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(120,220,70,.22)'); g.addColorStop(1, 'rgba(120,220,70,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
function drawRain(t, force) {
  if (!force && wd?.ev?.id !== 'rain') return;
  if (!rainDrops) rainDrops = Array.from({ length: ECO ? 80 : 130 }, () => [Math.random(), Math.random(), .6 + Math.random() * .6]);
  ctx.strokeStyle = 'rgba(190,215,255,.45)'; ctx.lineWidth = 1.4; ctx.beginPath();
  for (const d of rainDrops) {
    const x = ((d[0] * VW + t * .12 * d[2]) % (VW + 40)) - 20, y = ((d[1] * VH + t * .9 * d[2]) % (VH + 40)) - 20;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16);
  }
  ctx.stroke(); ctx.fillStyle = 'rgba(40,60,90,.12)'; ctx.fillRect(0, 0, VW, VH);
}
function dzInfo(id) {
  if (id === '_fold') { lsSet('lt_stFold', lsGet('lt_stFold') === '1' ? '0' : '1'); return paintHud(); }
  if (id === '_spouse') return toast('อยู่ใกล้คู่สมรสในพื้นที่เดียวกันไม่เกิน 6 ช่อง เพิ่มรายได้จากงานที่เข้าเงื่อนไข 10%', '💞');
  if (id === '_gpty') return toast(`🍖 ปาร์ตี้หมูกระทะแก๊ง: เงินจากงาน +${Math.round(me.gpty[0] * 100)}% · เหลืออีก ${Math.ceil((me.gpty[1] - Date.now() - clockOff) / 60e3)} นาที`, '🍖');
  if (id === '_bless') return toast(`✨ ได้รับพรจากการไหว้พระ/ตักบาตร: รายได้ทุกอย่าง +${Math.round(((G.templeq?.blessMul) || 1.05) * 100 - 100)}% · เหลืออีก ${Math.ceil((me.bless - Date.now() - clockOff) / 60e3)} นาที`, '✨');
  if (id === '_merit') return toast(`🙏 บุญจากการปล่อยปลา: โชคตกปลาหายาก x1.3 ขยะน้อยลง · เหลืออีก ${Math.ceil((me.merit - Date.now() - clockOff) / 60e3)} นาที`, '🙏');
  if (id === '_sleepy') return toast('ไม่ได้นอนนานแล้ว นั่งพักหลับตา (😌) หรือนอนที่บ้าน ไม่งั้นจะป่วยเป็นอดนอน', '🥱', false);
  if (id === '_sad') return toast('ความสุขต่ำมาก ทำงานไม่ได้ · กินของที่อยากกิน นั่งเล่นที่จัตุรัส โทรหาเพื่อน บริจาคให้ขอทาน นอนในบ้านตัวเอง', '😞', false);
  if (id === '_drunk') return toast('🍸 ยังเมาอยู่: เดินเซ จอโยก สะอึกเป็นพักๆ · หายเองตามเวลา หรือดื่มน้ำเปล่า/กาแฟดำที่บาร์ให้สร่างเร็วขึ้น', '🥴');
  if (id === '_crave') return toast(`อยากกิน${G.items[me.craving.item].name} หาซื้อที่ตลาด/ร้านอาหาร แล้วกินภายในเวลาจะมีความสุขเพิ่มมาก`, '🤤');
  if (id === '_bills') return openPanel({ kind: 'phone', tab: 'bills' });
  if (id === '_nbegg') return nbEggCard();
  if (id === '_pray') return toast('ไปวัด 🛕 (ทางใต้ของเมือง ใต้บ่อน้ำ) แล้วไหว้พระขอพร: ครั้งแรกของวันได้ ⚡25 + เงิน · ทำบุญครบทุก 5 วันได้ 💎3', '🪷');
  if (id === '_bf') return toast((me.bf || []).map(([k]) => G.buffs?.[k] ? `${G.buffs[k].icon} ${G.buffs[k].name}: ${G.buffs[k].desc}` : '').join(' · ') + ' · ได้จากอาหารของเชฟ', '🍳');
  if (id === '_study') return toast('กำลังนั่งเรียน นั่งครบ 1 ชั่วโมงในเกมได้ 1 คาบ (เดินเพื่อลุก)', '📖');
  if (id === '_duty') return toast(`เข้าเวรอยู่ในโรงพยาบาล ได้เงินเดือนทุกชั่วโมงจนถึง ${hhmm(G.doctor.end)} (ออกจากโรงพยาบาล = หยุดนับ)`, '🩺');
  if (id === '_lic') return toast('ใบขับขี่หมดอายุ ต่ออายุได้ที่โชว์รูมรถ', '🪪', false);
  if (id === '_hungry') return toast('หิวมาก หิวนานๆ เลือดจะลด ถ้าหมดหลอดจะล้มนอนเป็นผัก รีบหาอะไรกิน', '🍗', false);
  const d = G.diseases[id];
  toast(`${d.name}: ${d.sym.join(', ')} · สาเหตุ: ${d.cause} · ${d.self}`, d.icon, false);
}

