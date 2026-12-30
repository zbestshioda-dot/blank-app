// ภาพเพิ่มของย่านแรก วาดด้วยโค้ดชุดเดียวกับ ../art.js · K = เครื่องมือวาด
(() => {
const { limb, HELD, FLOOR } = ART, WALL = ['#c9b48a', '#9fb0a0', '#b99a86', '#a9a3b5', '#c2b9a0', '#8fa9ac'], ROOF = [['#7d4a3c', '#6b3d32'], ['#5f6f72', '#526063'], ['#8a6a48', '#775a3c'], ['#6d675b', '#5d584d'], ['#4f6b60', '#445c53'], ['#7a5a62', '#694d54']];
ART.face = [null, ...WALL, '#7d5c3e', '#d8cfae']; Object.assign(FLOOR, { tileP: '#8d6c4a', tileC: '#8f918a', slab: '#84867c', void: '#0b1011' });
// Last Life street atlas: four ground rows, then the four props.
const sheet = new Image();
const rows = new Map(['road', 'walk', 'grass', 'dirt'].map((key, i) => [key, i]));
sheet.onload = () => {
  if (sheet.naturalWidth !== 512 || sheet.naturalHeight !== 640) return;
  ART.street = {
    floor(c, key, x, y) {
      const row = rows.get(key);
      if (row === undefined) return false;
      // Keep adjacent quarters together across a 2x2 patch, including after a rebake.
      const variant = Math.floor(ART.hash(x >> 1, y >> 1, 73) * 4);
      c.drawImage(sheet, variant * 128 + (x % 2) * 64, row * 128 + (y % 2) * 64, 64, 64, x, y, 1, 1);
      return true;
    }
  };
  const sprite = (c, i, x, y, size) => c.drawImage(sheet, i * 128, 512, 128, 128, x, y, size, size);
  Object.assign(ART.more, {
    bin: (p, { c }) => sprite(c, 0, p.x, p.y, 1),
    crate(p, { c }) {
      for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) sprite(c, 1, p.x + i, p.y + j, 1);
    },
    jar: (p, { c }) => sprite(c, 2, p.x, p.y, 1),
    pots(p, { c }) {
      for (let i = 0; i < 3; i++) sprite(c, 3, p.x + i * .65, p.y + .13, .7);
    }
  });
};
sheet.src = 'art/street.png';

// Parked props are baked into chunks. Drivable vehicles use the same art in local coordinates.
const fleet = new Image();
fleet.onload = () => {
  if (fleet.naturalWidth !== 512 || fleet.naturalHeight !== 512) return;
  const draw = (c, i, x, y, w, h) =>
    c.drawImage(fleet, (i % 2) * 256, (i >> 1) * 128, 256, 128, x, y, w, h);
  ART.fleet = draw;
  Object.assign(ART.more, {
    car: (p, { c }) => draw(c, ['#a8402e', '#7d5a94', '#a39a80'].includes(p.c) ? 1 : 0, p.x, p.y, p.w, p.h),
    pickup: (p, { c }) => draw(c, ['#7a3a30', '#8a8f86'].includes(p.c) ? 3 : 2, p.x, p.y, p.w, p.h),
    bike: (p, { c }) => draw(c, 4 + (p.x % 2), p.x, p.y, p.w, p.h),
    tuk: (p, { c }) => draw(c, 6, p.x, p.y, p.w, p.h),
    pole: (p, { c }) => draw(c, 7, p.x - .3, p.y + .1, 1.6, .8)
  });
};
fleet.src = 'art/fleet.png';

const market = new Image();
market.onload = () => {
  if (market.naturalWidth !== 320 || market.naturalHeight !== 400) return;
  ART.more.stall = (p, { c, R }) => {
    R('rgba(0,0,0,.35)', p.x, p.y + .15, p.w, 1);
    c.drawImage(market, 0, p.i * 80, 320, 80, p.x - .08, p.y - .1, p.w + .16, 1.14);
  };
};
market.src = 'art/market.png';

// Facing columns: south, west, north, east. A bed faces its foot end.
const furniture = ['cab','fridge','rack','altar','counter','shelf','bench','chair','bed','sofa','table','sink'];
const sides = ['S','W','N','E'];
function facing(p, m) {
  const explicit = sides.indexOf(p.facing);
  if (explicit >= 0) return explicit;
  const { x, y, w, h } = p;
  const free = (i, j) => i >= 0 && j >= 0 && i < m.W && j < m.H && !m.solid[j * m.W + i];
  const scores = [0, 0, 0, 0];
  for (let i = x; i < x + w; i++) {
    scores[0] += free(i, y + h) / w;
    scores[2] += free(i, y - 1) / w;
  }
  for (let j = y; j < y + h; j++) {
    scores[1] += free(x - 1, j) / h;
    scores[3] += free(x + w, j) / h;
  }
  // Prefer the long edge unless both long edges are blocked.
  const order = p.fx ? [0, 1, 2, 3] : [0, 3, 2, 1];
  const aligned = order.filter(i => w === h || Boolean(i % 2) === (h > w));
  const choices = aligned.some(i => scores[i]) ? aligned : order;
  return choices.reduce((a, b) => scores[b] > scores[a] ? b : a);
}
const facingSheet = new Image();
facingSheet.onload = () => {
  if (facingSheet.naturalWidth !== 512 || facingSheet.naturalHeight !== 1536) return;
  ART.facing = facingSheet;
  furniture.forEach((key, row) => {
    ART.more[key] = (p, { c, m }) => {
      const col = facing(p, m);
      const count = key === 'shelf' && p.w >= 4 ? 2 : 1;
      const width = p.w / count;
      for (let i = 0; i < count; i++)
        c.drawImage(facingSheet, col * 128, row * 128, 128, 128, p.x + i * width, p.y, width, p.h);
    };
  });
};
facingSheet.src = 'art/facing.png';

const rooms = new Image();
rooms.onload = () => {
  if (rooms.naturalWidth !== 512 || rooms.naturalHeight !== 512) return;
  const draw = (c, i, x, y, w, h) =>
    c.drawImage(rooms, i % 4 * 128, (i >> 2) * 128, 128, 128, x, y, w, h);
  const objects = ['bed', 'cab', 'sofa', 'chair', 'table', 'bench', 'counter', 'shelf', 'sink', 'fridge', 'rack', 'altar'];
  if (!ART.facing) objects.forEach((key, i) => {
    ART.more[key] = (p, { c }) => {
      c.save();
      c.translate(p.x + p.w / 2, p.y + p.h / 2);
      if (key === 'sofa' && p.fx) c.scale(-1, 1);
      const turn = (key === 'rack' && p.w > p.h) || (key === 'shelf' && p.h > p.w);
      if (turn) c.rotate(Math.PI / 2);
      const w = turn ? p.h : p.w, h = turn ? p.w : p.h;
      const count = key === 'shelf' && w >= 4 ? 2 : 1;
      for (let n = 0; n < count; n++) draw(c, i, -w / 2 + n * w / count, -h / 2, w / count, h);
      c.restore();
    };
  });
  ART.rooms = draw;
};
rooms.src = 'art/rooms.png';

// Preserve the half-cell border for doors and signs. TownView handles visibility.
const roofs = new Image();
const styles = {
  row1: [0, 1, 3], row2: [4, 3, 8], food: [1, 5, 0], shop: [3, 4, 1],
  wood1: [0, 2], wood2: [2, 1], kuti: [2, 0], store: [5, 8, 8],
  big: [0], vihara: [6], clinic: [7], police: [7], school: [0], mart: [7], garage: [8],
  hall: [0], pump: [5], barber: [4], raft: [1]
};
roofs.onload = () => {
  if (roofs.naturalWidth !== 768 || roofs.naturalHeight !== 768) return;
  ART.roofTiles = roofs;
};
roofs.src = 'art/roofs.png';
Object.assign(ART.more, {
  bed: (p, { RR, R }) => { RR('#4a3524', p.x + .05, p.y, p.w - .1, p.h, .08); RR('#d9d3bd', p.x + .12, p.y + .08, p.w - .24, p.h - .2, .12); RR('#8fa5a8', p.x + .12, p.y + .8, p.w - .24, p.h - .95, .1); R('rgba(0,0,0,.12)', p.x + .12, p.y + .8, p.w - .24, .08); for (let i = 0; i < p.w; i++) RR('#efe9d4', p.x + i + .2, p.y + .16, .62, .46, .12); },
  jar: (p, { O }) => { O('rgba(0,0,0,.3)', p.x + .56, p.y + .6, .46); O('#6b4630', p.x + .5, p.y + .5, .44); O('#8a5d40', p.x + .47, p.y + .46, .36); O('#3f6468', p.x + .5, p.y + .48, .25); O('#8fb3ae', p.x + .42, p.y + .42, .08, .04); },
  chair: (p, { RR, O }) => { O('rgba(0,0,0,.3)', p.x + .55, p.y + .58, .42); RR('#5a2a22', p.x + .12, p.y + .12, .76, .76, .2); RR('#8f3d30', p.x + .22, p.y + .3, .56, .5, .12); RR('#c9c1a4', p.x + .3, p.y + .1, .4, .18, .06); },
  bench: (p, { R, O, L, hash }) => { R('#33251b', p.x + .04, p.y + .06, p.w - .08, .92); R('#9a7a50', p.x + .06, p.y + .04, p.w - .12, .74); for (let i = 0; i < p.w * 2; i++) { const h = hash(p.x + i, p.y, 7); if (h > .4) L(h > .7 ? '#c9d2ce' : '#5d4126', .08, p.x + .3 + i * .5, p.y + .2, p.x + .45 + i * .5, p.y + .55); } O('#4e5a58', p.x + p.w - .4, p.y + .4, .18); },
  pew: (p, { R }) => { R('rgba(0,0,0,.3)', p.x + .06, p.y + .3, p.w - .06, .6); R('#6b4a2e', p.x + .05, p.y + .2, p.w - .1, .6); R('#94714a', p.x + .05, p.y + .2, p.w - .1, .2); R('#94714a', p.x + .05, p.y + .46, p.w - .1, .2); },
  // บันไดลิงพิงผนัง ฝาพื้นชั้นบน และหน้าต่างบานยาวฝั่งถนน (upper.js)
  ladder: (p, { R }) => { R('rgba(0,0,0,.35)', p.x + .26, p.y + .1, .62, 1.55); R('#6b4a2e', p.x + .18, p.y - .05, .1, 1.62); R('#6b4a2e', p.x + .72, p.y - .05, .1, 1.62); for (let i = 0; i < 6; i++) { R('#4a3222', p.x + .18, p.y + .12 + i * .26, .64, .1); R('#b08a58', p.x + .18, p.y + .09 + i * .26, .64, .08); } },
  hatch: (p, { R }) => { R('#3b2a1d', p.x + .04, p.y + .04, .92, .92); R('#12100d', p.x + .12, p.y + .12, .76, .76); R('#6b4a2e', p.x + .24, p.y + .12, .08, .76); R('#6b4a2e', p.x + .68, p.y + .12, .08, .76); for (let i = 0; i < 3; i++) R('#a07c4e', p.x + .24, p.y + .2 + i * .24, .52, .08); R('#8a6a44', p.x + .04, p.y + .84, .92, .12); },
  pane: (p, { R }) => { R('#33251b', p.x + .06, p.y + .2, p.w - .12, .6); for (let i = 0; i < p.w; i++) { R('#7fa3a6', p.x + i + .14, p.y + .3, .72, .4); R('#b9d0cd', p.x + i + .2, p.y + .34, .2, .3); } R('#94714a', p.x + .06, p.y + .76, p.w - .12, .1); },
  rail: (p, { R }) => { R('#8d938b', p.x, p.y + .4, p.w, .2); for (let i = 0; i <= p.w; i++) { R('#5d635c', p.x + i - .1, p.y + .28, .2, .44); R('#c9c1a4', p.x + i - .1, p.y + .28, .2, .12); } },
  chedi: (p, { O, L, c }) => { const x = p.x + p.w / 2, y = p.y + p.h / 2; c.globalAlpha = .35; O('#000', x + .6, y + .8, 2.7); c.globalAlpha = 1; for (const [r, k] of [[2.6, '#a59c84'], [2.25, '#d8cfae'], [1.85, '#c2b790'], [1.5, '#e6ddbd'], [1.05, '#cfa94a'], [.7, '#e7c66a'], [.32, '#fbe9b0']]) O(k, x, y, r); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L('rgba(120,100,60,.4)', .05, x + Math.cos(a) * 1.05, y + Math.sin(a) * 1.05, x + Math.cos(a) * 2.5, y + Math.sin(a) * 2.5); } },
  well: (p, { O }) => { const x = p.x + 1, y = p.y + 1; O('rgba(0,0,0,.35)', x + .12, y + .16, 1); O('#8d918a', x, y, .96); O('#a9ada4', x, y - .04, .84); O('#1d2b2d', x, y, .64); O('#4a7478', x + .1, y + .1, .42); },
  bell: (p, { O, R }) => { R('#5a3a26', p.x - .1, p.y + .1, .16, .9); R('#5a3a26', p.x + .94, p.y + .1, .16, .9); R('#7a4f33', p.x - .2, p.y + .02, 1.4, .18); O('#6b5222', p.x + .5, p.y + .56, .34); O('#b38a38', p.x + .48, p.y + .52, .26); O('#e2c06a', p.x + .43, p.y + .46, .09); },
  shrine: (p, { R, O }) => { O('rgba(0,0,0,.3)', p.x + .6, p.y + .7, .45); R('#d8cfae', p.x + .4, p.y + .4, .2, .55); R('#a83a26', p.x + .12, p.y + .1, .76, .5); R('#e0b04e', p.x + .12, p.y + .1, .76, .1); R('#e0b04e', p.x + .45, p.y - .1, .1, .3); O('#d98a2f', p.x + .2, p.y + .82, .08); O('#d98a2f', p.x + .8, p.y + .82, .08); },
  herb: (p, { R, O, hash }) => { R('#5d4a34', p.x, p.y + .1, p.w, .82); for (let i = 0; i < 10; i++) { const x = p.x + .15 + hash(p.x, i) * 1.7, y = p.y + .25 + hash(p.y, i, 2) * .5; O('#3f5f2e', x, y + .05, .17); O(['#6f9a45', '#86ad54', '#5d8a3e'][i % 3], x, y, .13); } },
  drum: (p, { O, R }) => { O('rgba(0,0,0,.35)', p.x + .58, p.y + .6, .46); O('#5a1f18', p.x + .5, p.y + .5, .45); O(p.y % 2 ? '#a8402e' : '#34608a', p.x + .5, p.y + .48, .39); O('rgba(255,255,255,.14)', p.x + .42, p.y + .4, .22); O('#1b2222', p.x + .68, p.y + .58, .07); O('#c9d2ce', p.x + .36, p.y + .34, .04); },
  barge: (p, { c, L }) => { const { x, y, w, h } = p, m = y + h / 2; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(x + 2, y + .5); c.quadraticCurveTo(x - .2, m, x + 2, y + h - .1); c.lineTo(x + w - 1.6, y + h - .1); c.quadraticCurveTo(x + w + .4, m, x + w - 1.6, y + .5); c.fill(); c.strokeStyle = '#4a3220'; c.lineWidth = .42; c.beginPath(); c.moveTo(x + 2, y + .8); c.quadraticCurveTo(x + .3, m, x + 2, y + h - .8); c.lineTo(x + w - 1.8, y + h - .8); c.quadraticCurveTo(x + w - .1, m, x + w - 1.8, y + .8); c.closePath(); c.stroke(); c.fillStyle = '#7a5c3f'; for (const s of [0, 1]) { c.beginPath(); c.moveTo(s ? x + w - 2 : x + 2, y + 1); c.quadraticCurveTo(s ? x + w - .5 : x + .6, m, s ? x + w - 2 : x + 2, y + h - 1); c.fill(); } for (let i = 3; i < w - 2; i += 3) L('rgba(40,26,16,.45)', .06, x + i, y + 1, x + i, y + h - 1); },
  palm: (p, { O, c, hash }) => { const x = p.x + .5, y = p.y + .5; c.globalAlpha = .3; O('#000', x + .3, y + .5, 1.5, 1.2); c.globalAlpha = 1; for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + hash(p.x, p.y) * 2; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = i % 2 ? '#5f8a3e' : '#4c7434'; c.beginPath(); c.ellipse(.95, 0, .95, .24, 0, 0, TAU); c.fill(); c.strokeStyle = '#8fb15a'; c.lineWidth = .04; c.beginPath(); c.moveTo(.1, 0); c.lineTo(1.8, 0); c.stroke(); c.restore(); } O('#7a5a38', x, y, .2); O('#c9a83f', x + .2, y + .16, .1); },
  block: (p, { R }) => { const v = p.h > p.w, n = Math.max(p.w, p.h); for (let i = 0; i < n; i++) { const x = p.x + (v ? 0 : i), y = p.y + (v ? i : 0); R('#6d6f68', x + .05, y + .05, .95, .95); R('#b9b6a6', x + .05, y + .05, .85, .8); R(i % 2 ? '#c0482e' : '#e9dfc6', x + .05, y + .32, .85, .26); } },
});

// Keep a revision per view so late textures also replace already baked chunks.
ART.natureRevision = 0;
function natureImage(name, w, h, ready) {
  const image = new Image();
  image.onload = () => {
    if (image.naturalWidth !== w || image.naturalHeight !== h) return;
    ready(image);
    ART.natureRevision++;
  };
  image.src = 'art/' + name + '.png';
}
natureImage('grove', 480, 480, image => {
  const plant = (c, i, x, y, size) => c.drawImage(image, i % 3 * 160, Math.floor(i / 3) * 160, 160, 160,
    x - size / 2, y - size / 2, size, size);
  const canopy = (p, { c, hash, O }) => {
    const x = p.x + .5, y = p.y + .5, palm = p.k === 'palm';
    const size = (palm ? 2.88 : 2.55) + hash(p.x, p.y, 47) * .54;
    const i = palm ? 3 + Math.floor(hash(p.x, p.y, 51) * 2) : [0, 1, 1, 2, 5][Math.floor(hash(p.x, p.y, 51) * 5)];
    O('rgba(0,0,0,.26)', x + .2, y + .32, size * .46, size * .39);
    plant(c, i, x, y, size);
  };
  ART.more.tree = ART.more.palm = canopy;
  ART.more.herb = (p, { c, R, hash }) => {
    R('#5d4a34', p.x, p.y + .1, p.w, .82);
    const start = Math.floor(hash(p.x, p.y, 56) * 3);
    for (let j = 0; j < 3; j++) plant(c, 6 + (start + j) % 3, p.x + .36 + j * .64, p.y + .5, .88);
  };
});
natureImage('river', 384, 384, image => {
  ART.river = (c, x, y) => c.drawImage(image, x % 8 * 48, y % 8 * 48, 48, 48, x, y, 1, 1);
});
natureImage('boats', 640, 352, image => {
  ART.more.barge = (p, { c }) => c.drawImage(image, 0, 160, 640, 192, p.x, p.y, p.w, p.h);
  ART.boats = image;
});
const TAU = Math.PI * 2, cut = (c, w) => { c.fillStyle = '#c9d2ce'; c.fillRect(.14, -.04, w, .1); c.fillStyle = '#eef2ec'; c.fillRect(.14, .04, w, .03); };
// อาวุธยิง: หันตรงแนวเล็งเสมอ (มือปกติเอียง .25)

// Local +X follows the aim angle. Each source part points down.
const wardrobe = new Image();
wardrobe.onload = () => {
  if (wardrobe.naturalWidth === 384 && wardrobe.naturalHeight === 384) ART.wardrobe = wardrobe;
};
wardrobe.src = 'art/wear.png';

// Sheet rows 0–1 are heads, rows 2–3 are shirts, both in LOOK order.
// Keep the original renderer until the entire sheet is available.
// LOOK 6–7 (fresh, sealed suit) live on a second 2×2 sheet: heads, then shirts.
const infected = new Image(), infected2 = new Image();
infected2.src = 'art/infected2.png';
infected.onload = () => {
  if (infected.naturalWidth !== 288 || infected.naturalHeight !== 384) return;
  ART.infected = (c, z, blood, look) => {
    const extra = z.look > 5, img = extra ? infected2 : infected, cols = extra ? 2 : 3, own = extra ? z.look - 6 : z.look;
    const part = (index, x, y, width, height, tilt) => {
      c.save();
      c.translate(x, y);
      c.rotate(tilt - Math.PI / 2);
      if (img.naturalWidth) c.drawImage(img, index % cols * 96, Math.floor(index / cols) * 96, 96, 96,
        -width / 2, -height / 2, width, height);
      c.restore();
    };
    const fallen = z.st === 'dead' || z.down > 0, grab = z.st === 'grab';
    const chase = z.st === 'chase' || grab;
    const stride = Math.sin(z.walk * 3.4), sway = Math.sin(z.walk * 3.4 + z.id);
    const skin = look.k || '#9aa887', edge = '#242721';
    c.save();
    c.rotate(fallen ? z.id : sway * .05);
    for (const side of [-1, 1]) {
      const foot = fallen ? -.62 : side * stride * .29;
      limb(c, edge, .195, -.1, side * .12, foot, side * .16);
      limb(c, look.p, .15, -.1, side * .12, foot, side * .16);
      limb(c, '#292521', .135, foot, side * .16, foot + (fallen ? -.09 : .13), side * .16);
      const ex = fallen ? .21 : chase ? .32 : .21 + side * stride * .04;
      const ey = side * (fallen ? .39 : grab ? .24 : .32);
      const x = fallen ? (side < 0 ? .1 : .6) : (chase ? .84 : .51) - side * .025;
      const y = fallen ? side * .53 : side * (grab ? .13 : .21) + sway * .07;
      limb(c, edge, .165, 0, side * .23, ex, ey);
      limb(c, look.s, .13, 0, side * .23, ex, ey);
      limb(c, edge, .132, ex, ey, x, y);
      limb(c, skin, .092, ex, ey, x, y);
      limb(c, skin, .13, x - .03, y, x, y);
      if (!fallen) for (const finger of [-1, 0, 1]) {
        const reach = grab ? .055 : .09;
        limb(c, skin, .032, x, y + finger * .04, x + reach, y + finger * .066, x + reach + .016, y + finger * .06 - side * .02);
      }
    }
    if (look.x === 'school') {
      c.fillStyle = '#29384c'; c.fillRect(-.31, -.18, .2, .36);
    }
    part((extra ? 2 : 6) + own, fallen ? .09 : 0, 0, .73, fallen ? .68 : .46, 0);
    part(own, fallen ? .55 : .12, fallen ? .03 : sway * .035, .4, .43, fallen ? .33 : sway * .1);
    if (blood && !fallen) {
      limb(c, '#672b26', .086, .03, .23, .1, .25);
      limb(c, '#672b26', .057, chase ? .8 : .47, -.21 + sway * .07, chase ? .84 : .51, -.21 + sway * .07);
    }
    if (z.hit > 0 && !fallen) {
      c.globalAlpha *= .55;
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(.02, 0, .3, .38, 0, 0, TAU); c.fill();
    }
    c.restore();
  };
};
infected.src = 'art/infected.png';
const survivor = new Image();
const packs = { school: 5, sewn: 6, haver: 7, hike: 2 };
survivor.onload = () => {
  if (survivor.naturalWidth !== 256 || survivor.naturalHeight !== 512) return;
  ART.survivor = (c, p, weapon, run, ang) => {
    const step = p.mv === 'still' ? 0 : Math.sin((p.walk || 0) * 3.4) * run;
    const shirt = ART.wardrobe && (p.outfit & 3);
    const pants = ART.wardrobe && ((p.outfit >> 2) & 3);
    const shoes = ART.wardrobe && ((p.outfit >> 4) & 3);
    const skin = '#ce9067', trim = p.coat ? '#d79824' : [p.col || '#346961', '#b0352d', '#426386', '#ecd8b5'][shirt || 0];
    const part = (i, x, y, width, depth, tilt = 0, style = 0) => {
      c.save();
      c.translate(x, y);
      c.rotate(tilt - Math.PI / 2);
      if (style) c.drawImage(wardrobe, (style - 1) * 128, i * 128, 128, 128, -width / 2, -depth / 2, width, depth);
      else c.drawImage(survivor, i % 2 * 128, (i >> 1) * 128, 128, 128, -width / 2, -depth / 2, width, depth);
      c.restore();
    };
    for (const side of [-1, 1]) {
      const x = .055 - side * step * .30, y = side * .145;
      limb(c, '#32323a', .17, -.08, y, x, y);
      const foot = x + (pants || shoes ? .075 : 0);
      part(shoes ? 2 : 3, foot, y, .17, .33, side * .07, shoes);
      if (pants) part(1, foot * .5, y, .205, Math.max(.2, Math.abs(foot) - .06), foot < 0 ? Math.PI : 0, pants);
    }
    const arm = (side, x, y) => {
      const ex = x * .55, ey = .17 * side + .47 * y;
      limb(c, '#211c19', .16, 0, .25 * side, ex, ey, x, y);
      limb(c, trim, .14, 0, .25 * side, ex, ey);
      limb(c, skin, .11, ex, ey, x, y);
      if (p.guard > 0) {
        limb(c, '#25292b', .14, ex, ey, x * .72 + ex * .28, y * .72 + ey * .28);
        limb(c, '#878880', .027, ex, ey, (x + ex) / 2, (y + ey) / 2);
      }
    };
    if (p.pushT > .15) {
      arm(-1, .62, -.13); arm(1, .62, .13);
    } else {
      const x = Math.cos(ang * .7) * .46, y = Math.sin(ang * .7) * .46 + .12;
      const sway = weapon === 'fist' && !p.light && !p.swing && !(p.charge >= 0) ? step * .09 : 0;
      arm(1, x + sway, y);
      arm(-1, .34 - sway, -.21);
      if (p.light) {
        limb(c, '#202429', .11, .29, -.21, .52, -.18);
        limb(c, '#fff3c9', .07, .52, -.22, .52, -.14);
      }
      c.save(); c.translate(x + sway, y); c.rotate(ang); HELD[weapon](c); c.restore();
      limb(c, skin, .13, x + sway - .02, y, x + sway, y);
    }
    const bag = packs[p.bag];
    if (bag !== undefined) part(bag, -.215, -.025 * step, bag === 5 ? .40 : .5, .36, Math.PI);
    if (shirt && !p.coat) part(0, 0, 0, .76, .42, step * .075, shirt);
    else part(p.coat ? 4 : 1, p.coat ? .035 : 0, 0, .74, .38, step * .075);
    if (p.vest) COPART.vest(c);
    if (p.radio) {
      c.fillStyle = '#2b2f30'; c.fillRect(-.31, -.14, .16, .28);
      limb(c, '#c9d2ce', .025, -.24, -.12, -.5, -.3);
    }
    part(0, .064 + Math.abs(step) * .024, step * .015, .4, .43);
    if (p.bit) limb(c, '#8a2c22', .1, .01, .26, .04, .27);
  };
};
survivor.src = 'art/survivor.png';
const gunHeld = f => c => { c.save(); c.rotate(-.25); f(c); c.restore(); };
Object.assign(HELD, { baton: c => { limb(c, '#15191a', .115, -.04, 0, .78, 0); limb(c, '#4b565a', .08, .2, -.012, .74, -.012); limb(c, '#b3bdb9', .026, .24, -.035, .7, -.035); for (const x of [.02, .09, .16]) limb(c, '#4a5457', .03, x, -.05, x, .05); limb(c, '#15191a', .07, .2, 0, .2, .15); }, sling: gunHeld(c => { limb(c, '#4a3220', .1, -.04, 0, .14, 0); limb(c, '#8f9a97', .065, .12, 0, .26, 0); for (const q of [-1, 1]) { limb(c, '#8f9a97', .06, .26, 0, .46, q * .19); limb(c, '#b8402e', .03, .46, q * .19, .04, q * .02); } limb(c, '#4a3220', .07, .02, -.03, .02, .03); }), sword: c => { limb(c, '#4a2a22', .085, -.06, 0, .2, 0); limb(c, '#c9a83f', .05, .2, -.11, .2, .11); c.fillStyle = '#8f9a97'; c.beginPath(); c.moveTo(.22, -.05); c.lineTo(1.02, -.07); c.lineTo(1.16, -.01); c.lineTo(1.02, .05); c.lineTo(.22, .05); c.fill(); c.fillStyle = '#eef2ec'; c.fillRect(.24, .02, .82, .03); limb(c, '#5a6562', .015, .28, -.015, .96, -.03); }, pistol: gunHeld(c => { limb(c, '#26292a', .1, -.02, 0, .08, 0); limb(c, '#3a4042', .085, .04, 0, .36, 0); limb(c, '#6d7a72', .03, .1, -.01, .34, -.01); }), shotgun: gunHeld(c => { limb(c, '#6b4630', .13, -.3, .03, -.06, 0); limb(c, '#2c3132', .085, -.04, 0, .86, 0); limb(c, '#8a6440', .12, .28, 0, .5, 0); limb(c, '#6d7a72', .025, 0, -.02, .84, -.02); }), machete: c => { limb(c, '#4a3220', .09, -.02, 0, .18, 0); c.fillStyle = '#8f9a97'; c.beginPath(); c.moveTo(.18, -.05); c.lineTo(.78, -.03); c.lineTo(.86, .07); c.lineTo(.76, .12); c.lineTo(.18, .05); c.fill(); c.fillStyle = '#dfe6e1'; c.fillRect(.2, .045, .56, .03); }, xbow: gunHeld(c => { limb(c, '#8a6440', .1, -.26, 0, .56, 0); limb(c, '#6d7a72', .06, .46, -.42, .56, 0); limb(c, '#6d7a72', .06, .46, .42, .56, 0); limb(c, '#d8d2bd', .02, .46, -.42, .12, 0); limb(c, '#d8d2bd', .02, .46, .42, .12, 0); limb(c, '#e9dfc6', .03, .12, 0, .7, 0); }), knife: c => { limb(c, '#4a3220', .08, 0, 0, .12, 0); cut(c, .3); }, pan: c => { limb(c, '#26292a', .08, 0, 0, .4, 0); c.fillStyle = '#3a3f40'; c.beginPath(); c.arc(.62, 0, .24, 0, TAU); c.fill(); c.fillStyle = '#5a6162'; c.beginPath(); c.arc(.62, 0, .18, 0, TAU); c.fill(); }, hammer: c => { limb(c, '#8a6440', .07, 0, 0, .46, 0); limb(c, '#8d9490', .14, .48, -.12, .48, .12); }, crowbar: c => { limb(c, '#a8402e', .07, -.1, 0, .7, 0); limb(c, '#a8402e', .07, .7, 0, .78, .12); }, nailbat: c => { HELD.bat(c); for (let i = 0; i < 5; i++) limb(c, '#d8dcd6', .03, .4 + i * .1, i % 2 ? -.14 : .14, .4 + i * .1, 0); }, spear: c => { limb(c, '#8a6440', .06, -.4, 0, 1.3, 0); c.save(); c.translate(1.2, 0); cut(c, .28); c.restore(); }, maul: c => { limb(c, '#8d9490', .08, -.1, 0, .8, 0); limb(c, '#4e5a58', .2, .82, -.16, .82, .16); } });
// พื้น: เส้นถนน ทางม้าลาย · บน: ป้ายร้าน
ART.deco = (K, m, X0, Y0, X1, Y1, top) => {
  const { R, L, txt, O } = K, hit = (x, y, w, h) => x < X1 + 1 && x + w > X0 - 1 && y < Y1 + 1 && y + h > Y0 - 1;
  if (!top) { for (const [x0, y0, x1, y1] of m.roads) { const h = x1 - x0 > y1 - y0; if (!hit(x0, y0, x1 - x0 + 1, y1 - y0 + 1)) continue; if (h) { const y = (y0 + y1 + 1) / 2; for (let x = x0; x < x1; x += 3) if (x > X0 - 3 && x < X1 && !m.roads.some(r => r[3] - r[1] > r[2] - r[0] && x > r[0] - 2 && x < r[2] + 1 && y > r[1] && y < r[3])) R('#c9b064', x, y - .06, 1.7, .12); } else { const x = (x0 + x1 + 1) / 2; for (let y = y0; y < y1; y += 3) if (y > Y0 - 3 && y < Y1 && !m.roads.some(r => r[2] - r[0] > r[3] - r[1] && y > r[1] - 2 && y < r[3] + 1)) R('#c9b064', x - .06, y, .12, 1.7); } }
    for (const v of m.roads) if (v[3] - v[1] > v[2] - v[0]) for (const h of m.roads) if (h[2] - h[0] > h[3] - h[1] && h[1] >= v[1] - 1) for (const x of [v[0] - 2.4, v[2] + 1.6]) if (hit(x, h[1], 2, 8)) for (let i = 0; i < 8; i++) R('rgba(214,208,188,.55)', x, h[1] + i + .25, 1.8, .5); return; }
  for (const s of m.signs) { const y = s.free ? s.y : s.up ? s.y - .42 : s.y + .82; if (!hit(s.x, y, s.w, 2)) continue; const [bg, fg] = [['#7a2c22', '#f0dfb0'], ['#2f4a43', '#e9dfc6'], ['#34506b', '#e9e4d0'], ['#c9a83f', '#2b2418'], ['#5a3d63', '#f0e4c8']][s.i % 5]; R('rgba(0,0,0,.35)', s.x + .08, y + .12, s.w, .72); R(bg, s.x, y, s.w, .72); R('rgba(255,255,255,.18)', s.x, y, s.w, .06); txt(s.t, s.x + s.w / 2, y + .4, .52, fg); } void L; void O;
};
// หลังคาหนึ่งหลัง
ART.roof = (b, S) => { const cv = document.createElement('canvas'); cv.width = b.w * S; cv.height = b.h * S; const c = cv.getContext('2d'); c.scale(S, S); const [a, d] = b.t === 'vihara' ? ['#a8532e', '#8d4426'] : b.wood ? [['#8a4a35', '#753e2c'], ['#6b7470', '#5b6460']][b.b % 2] : ROOF[b.col]; const v = b.wood || b.t === 'vihara', R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); }; const x0 = .5, y0 = .5, w = b.w - 1, h = b.h - 1; R(a, x0, y0, w, h);
  const choices = styles[b.t];
  if (ART.roofTiles && choices) {
    const i = choices[b.col % choices.length];
    c.drawImage(ART.roofTiles, i % 3 * 256, Math.floor(i / 3) * 256, 256, 256, x0, y0, w, h);
    return cv;
  }
  for (let i = 0; i < w * 3; i++) R(i % 2 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.05)', x0 + i / 3, y0, .17, h); for (let i = 0; i < 4; i++) { c.globalAlpha = .35; R(d, x0 + ART.hash(b.x, i) * (w - 2), y0 + ART.hash(b.y, i) * (h - 2), 1 + ART.hash(b.x, b.y, i) * 2, 1.4); c.globalAlpha = 1; } if (v) { R('rgba(0,0,0,.18)', x0, y0 + h / 2, w, h / 2); R('#e0c890', x0, y0 + h / 2 - .1, w, .2); if (b.t === 'vihara') { R('#e0b04e', x0, y0, w, .25); R('#e0b04e', x0, y0 + h - .25, w, .25); R('#4f7a5a', x0 + 1, y0 + 1, w - 2, .3); R('#4f7a5a', x0 + 1, y0 + h - 1.3, w - 2, .3); } } else { const O = (k, x, y, r) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }; O('#3a3f3c', x0 + w * .7, y0 + 2.1, .8); O('#8f9a98', x0 + w * .7, y0 + 2, .68); R('#4a4f4c', x0 + 1, y0 + h - 2.2, 1.3, .9); R('#7d857f', x0 + 1.05, y0 + h - 2.2, 1.2, .75); } c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = .1; c.strokeRect(x0, y0, w, h); return cv; };
})();
