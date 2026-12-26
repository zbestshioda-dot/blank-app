// 🎄 Christmas limited items: the showcase in the square (a reindeer in front of the sleigh), its panel, and a once-a-day popup
const XMAS_DEER = { id: 'reindeer', x: 44.4, y: 37.7, hop: -1e9, hopDur: 1, big: 1, moving: false, view: 'side', flip: true, owner: 0 };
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
    <div class="looks rshop x2">${card(`<canvas data-pet="reindeer" width="84" height="84"></canvas>`, `${pt.icon} ${esc(pt.name)}`, pt.gem, hasP, { pet: 'reindeer' })}${card(`<canvas class="vfit" data-spr="w_sleigh_s" width="150" height="84"></canvas>`, `${v.icon} ${esc(v.name)} · ไม่ต้องมีใบขับขี่`, v.gem, hasV, { v: 'sleigh' })}</div>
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
// 🕹️ game centre panels: the arcade machines and the claw machine (the prize counter = shopview.js)
function arcHtml(k, st) {
  mgLoad();
  const A = G.arcade, tix = me.tix || 0, got = me.pyd || [];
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