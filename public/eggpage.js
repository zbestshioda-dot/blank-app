// 📕 secret tomes (public/assets/tomes.webp: 10 covers 96x112, then 6 open pages 192x120)
const tomeImg = (k, i, z = 1) => { const c = k === 'c', w = (c ? 96 : 192) * z, h = (c ? 112 : 120) * z;
  return `<span style="display:inline-block;vertical-align:middle;width:${w}px;height:${h}px;background:url(assets/tomes.webp?v=1) no-repeat ${-(c ? i * 96 : (i % 6) * 192) * z}px ${c ? 0 : -112 * z}px/${1152 * z}px ${232 * z}px;image-rendering:pixelated"></span>`; };
const tomePage = T => `<div style="text-align:center;margin-top:4px">${tomeImg('p', T.n, Math.max(.8, Math.min(1.3, (innerWidth - 110) / 192)))}</div><div class="jobbox">📜 <i>"${esc(T.clue)}"</i><br><small>มุมกระดาษมีคำเขียนจางๆ: <b>${esc(T.code)}</b></small></div>`;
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
    const hood = m.hood ? `<span class="hoodDark" style="display:block;margin:0 auto 6px;width:84px"><img src="${tcSrc('hooded', 'n')}" alt="" draggable="false" style="width:84px"></span>` : '';
    const rk = m.rank ? `<div style="margin:6px 0;padding:4px 8px;border-radius:8px;background:${m.rank <= 10 ? '#3a2208' : '#2a2238'};color:#ffd86b;font-weight:700;font-size:13px">${m.rank === 1 ? '🥇' : m.rank <= 10 ? '🌟' : '🥚'} คุณคือคนที่ #${m.rank} ของทั้งเมืองที่เจอความลับนี้!</div>` : '';
    pop(`${hood}${esc(m.ic || '🥚')} <b>${esc(m.title || 'อีสเตอร์เอ้ก!')}</b><br>${esc(m.text || '')}${rk}${rw ? `<div style="margin-top:6px"><b>${rw}</b></div>` : ''}<small>🥚 ค้นพบอีสเตอร์เอ้กแล้ว ${m.got || 0}/${m.total || 18}</small>`, [['✨ เยี่ยม!', 'good', () => { }]], 14000);
  } else if (m.k === 'legend') {
    FX.play(m.him ? 'legend' : 'levelup'); const hue = i => m.him ? 6 + i * 9 : i * 60;   // 🔱 a หิมพานต์ = red to gold, else a rainbow
    for (let i = 0; i < 6; i++) setTimeout(() => { FX.burst(x + (Math.random() - .5) * 2, y - .8, `hsl(${hue(i)},95%,65%)`, 26); FX.ring(x, y, `hsl(${hue(i) + 30},95%,70%)`, 1100, 2.6); }, i * 200);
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