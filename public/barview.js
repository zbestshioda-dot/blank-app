// 🎄 Christmas limited items: the showcase in the square (a reindeer in front of the sleigh), its panel, and a once-a-day popup
const XMAS_DEER = { id: 'reindeer', x: 58.7, y: 36.1, hop: -1e9, hopDur: 1, big: 1, moving: false, view: 'side', flip: true, owner: 0 };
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
// 🍸 the night bar: the counter (drinks, the police button in a fight, the bartender's mini-game) and the karaoke stage
