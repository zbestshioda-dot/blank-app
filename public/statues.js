'use strict';
// Northeast lawn between the casino ropes and seatbNE. Coordinates are the feet of the plinths.
const PLAZA_BASES = [
  { rank: 0, x: 55.5, y: 27.94, height: 1.56, stone: .62, metal: ['#57300e','#a96214','#e59c20','#ffd44e','#fff294','#fffada'] },
  { rank: 1, x: 54.43, y: 28, height: 1.27, stone: .5, metal: ['#283348','#52627a','#8498ad','#bdcfdf','#e1edf7','#ffffff'] },
  { rank: 2, x: 56.57, y: 28, height: 1.14, stone: .5, metal: ['#49231b','#7e3923','#b55c34','#da8848','#ffbd77','#ffe4ad'] }
];
const statueArt = new WeakMap();
function castMetal(person, metal, t) {
  if (!chImg) return null;
  const cached = statueArt.get(person);
  if (cached && t < cached.until) return cached.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = 160; canvas.height = 180;
  const g = canvas.getContext('2d');
  drawCharTo(g, person.ch, 80, 167, 1.25, 'front', 0);
  const pixels = g.getImageData(0, 0, 160, 180), data = pixels.data;
  let top = 180, bottom = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i+3]) continue;
    const x = (i / 4) % 160, y = Math.floor(i / 640);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
    const light = data[i] * .3 + data[i+1] * .6 + data[i+2] * .1;
    const shine = Math.abs((x + y * .48) % 62 - 18) < 5 && light > 65;
    const tone = metal[Math.min(5, Math.floor(light / 49) + (shine ? 1 : 0))];
    const rgb = parseInt(tone.slice(1), 16);
    data[i] = rgb >> 16; data[i+1] = (rgb >> 8) & 255; data[i+2] = rgb & 255;
  }
  if (bottom <= top) return null;
  g.putImageData(pixels, 0, 0);
  const crop = document.createElement('canvas');
  crop.width = 160; crop.height = bottom - top + 1;
  crop.getContext('2d').drawImage(canvas, 0, -top);
  // Repaint after lazy outfit and face sheets arrive.
  statueArt.set(person, { canvas: crop, until: t + (cached ? 30000 : 1600) });
  return crop;
}
function drawPlazaStatue(base, X, Y, t) {
  const { x,y,height,stone,rank,metal } = base, person = wd.statues.top[rank];
  const art = castMetal(person, metal, t);
  if (!art) return;
  ctx.save();
  ctx.translate(Math.round(x * TS + X), Math.round(y * TS + Y));
  const h = height * TS, w = art.width * h / art.height, foot = -stone * TS;
  ctx.fillStyle = '#34251f66'; ctx.beginPath(); ctx.ellipse(0,0,TS*.58,TS*.13,0,0,Math.PI*2); ctx.fill();
  const slab = (width, offset, tall, color) => {
    ctx.fillStyle = color; ctx.fillRect(-width*TS/2, offset*TS, width*TS, tall*TS);
  };
  slab(.95, -stone, stone, '#382923');
  slab(.87, -stone+.05, stone-.1, '#81614a');
  slab(1.02, -stone, .09, metal[2]);
  slab(1.02, -stone, .035, metal[4]);
  slab(1.01, -.09, .08, '#44332e');
  slab(.95, -.1, .035, metal[3]);
  slab(.88, -stone+.12, stone-.25, '#352820');
  ctx.fillStyle = metal[4]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + Math.max(10, Math.round(TS*.22)) + 'px sans-serif';
  const letters = Array.from(person.name);
  ctx.fillText(letters.length > 7 ? letters.slice(0,6).join('') + '…' : person.name, 0, foot/2, TS*.84);
  ctx.drawImage(art, -w/2, foot-h, w, h);
  if (!rank) {
    ctx.translate(0,foot-h); ctx.scale(TS/32,TS/32);
    ctx.fillStyle = '#ffcd36'; ctx.strokeStyle = '#743b10'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-6,2); ctx.lineTo(-8,-6); ctx.lineTo(-3,-2);
    ctx.lineTo(0,-9); ctx.lineTo(3,-2); ctx.lineTo(8,-6); ctx.lineTo(6,2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c63a23'; ctx.fillRect(-1,-2,2,3);
    if (!townMotion.matches && !ECO) {
      const r = 2 + 2 * Math.sin(t/270);
      ctx.fillStyle = '#fffbd0'; ctx.fillRect(11-r,1,r*2,1); ctx.fillRect(11,1-r,1,r*2);
    }
  }
  ctx.restore();
}
function tapPlazaStatue(x, y) {
  const b = PLAZA_BASES.find(s => Math.abs(x-s.x) <= .52 && y <= s.y && y >= s.y-s.stone-s.height-(s.rank ? 0 : .3));
  const person = b && wd?.statues?.top[b.rank];
  if (!person) return false;
  const en = window.LT_LANG === 'en';
  $('.statueInfo')?.remove();
  const info = popup(`<b>${['🥇','🥈','🥉'][b.rank]} ${en ? 'Wealth rank' : 'เศรษฐีอันดับ'} ${b.rank+1} · ${esc(person.name)}</b><br>${en ? 'Net worth' : 'ทรัพย์สินสุทธิ'} ${money(person.w)}<br><small>${wd.statues.day} · ${en ? 'Updates at midnight (Thailand)' : 'อัปเดตเที่ยงคืนเวลาไทย'}</small>`,
    [[en ? 'Close' : 'ปิด', 'primary', () => {}]]);
  info.classList.add('statueInfo');
  return true;
}
