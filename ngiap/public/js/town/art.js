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
ART.furnitureAngle = (o,m) => (1+facing(o,m))*Math.PI/2;
const facingSheet = new Image();
facingSheet.onload = () => {
  if (facingSheet.naturalWidth !== 512 || facingSheet.naturalHeight !== 1536) return;
  ART.facing = facingSheet;
  furniture.forEach((key, row) => {
    ART.more[key] = (p, { c, m }) => {
      const col = facing(p, m);
      const count = key === 'shelf' && p.w >= 4 ? 2 : 1;
      const width = p.w / count, own = window.ROOMART && ROOMART.furn(facingSheet, row, col, key, p, m);
      for (let i = 0; i < count; i++)
        own ? c.drawImage(own, p.x + i * width, p.y, width, p.h) : c.drawImage(facingSheet, col * 128, row * 128, 128, 128, p.x + i * width, p.y, width, p.h);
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

// Each part points down in the atlas. Overlap the joint ends, keeping the
// palm on the same world-space anchor used for the weapon or flashlight.
const arms = new Image();
arms.onload = () => {
  if (arms.naturalWidth === 384 && arms.naturalHeight === 384) ART.arms = arms;
};
arms.src = 'art/arms.png';
function segment(c, i, side, x, y, angle, width, length, start) {
  c.save();
  c.translate(x, y);
  c.rotate(angle - Math.PI / 2);
  c.scale(-side, 1);
  c.drawImage(arms, i % 4 * 96, (i >> 2) * 96, 96, 96, -width / 2, start, width, length);
  c.restore();
}
function jointedArm(c, side, sleeve, forearm, hand, ex, ey, x, y) {
  const sy = side * .25, angle = Math.atan2(y - ey, x - ex);
  const length = Math.hypot(x - ex, y - ey);
  segment(c, forearm, side, ex, ey, angle, forearm === 9 ? .154 : .132, length + .055, -.055);
  segment(c, sleeve, side, 0, sy, Math.atan2(ey - sy, ex), .18, Math.hypot(ex, ey - sy) + .105, -.06);
  if (hand != null) palm(c, hand, side, x, y, angle);
  return angle;
}
function palm(c, i, side, x, y, angle) {
  const wide = i >= 14;
  segment(c, i, side, x, y, angle, wide ? .21 : .147, wide ? .226 : .176, -.075);
}
const infectedSleeves = [5, 6, 5, 2, 7, 5];
// A door timer stops ticking when the infected walks away.
const strikes = new WeakMap();
function striking(z) {
  if (!(z.bash > 0)) return false;
  const last = strikes.get(z), now = performance.now();
  if (!last || last.bash !== z.bash) strikes.set(z, { bash: z.bash, time: now });
  return z.bang > 0 || !!last && (last.bash !== z.bash || now - last.time < 100);
}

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
    const recoil = !fallen && z.kt>0 ? Math.min(1,z.kt/.22) : 0;
    const tug = grab ? Math.sin((z.grab||0)*18) : 0;
    const contact = grab && z.by && Number.isFinite(z.by.x)
      ? Math.max(.31,Math.min(.65,Math.hypot(z.x-z.by.x,z.y-z.by.y)/1.15-.15)) : .55;
    const bash = !fallen && !grab && ART.arms && striking(z);
    const chase = z.st === 'chase' || grab;
    const stride = Math.sin(z.walk * 3.4), sway = Math.sin(z.walk * 3.4 + z.id);
    const skin = look.k || '#9aa887', edge = '#242721';
    c.save();
    c.rotate(fallen ? z.id : grab ? tug*.045 : sway*.05 + recoil*.17);
    for (const side of [-1, 1]) {
      const foot = fallen ? -.62 : side * stride * .29;
      limb(c, edge, .195, -.1, side * .12, foot, side * .16);
      limb(c, look.p, .15, -.1, side * .12, foot, side * .16);
      limb(c, '#292521', .135, foot, side * .16, foot + (fallen ? -.09 : .13), side * .16);
      const ex = fallen ? .21 : chase ? .32 : .21 + side * stride * .04;
      const ey = side * (fallen ? .39 : grab ? .24 : .32);
      const x = fallen ? (side < 0 ? .1 : .6) : grab ? contact + side*tug*.035
        : (chase ? .84 : .51) - side * .025 - .60*recoil;
      const y = fallen ? side * .53 : side * (grab ? .21 : .21+.37*recoil) + (grab ? tug*.04 : sway*.07);
      if (ART.arms) {
        const reach = bash ? .54 + .28 * Math.cos(z.bash * TAU) : x;
        jointedArm(c, side, infectedSleeves[z.look] ?? 5, blood && side > 0 ? 11 : 10,
          grab || bash ? 15 : 14, bash ? reach * .46 : ex, ey, reach, y);
        continue;
      }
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
      if (!bash) limb(c, '#672b26', .057, chase ? .8 : .47, -.21 + sway * .07, chase ? .84 : .51, -.21 + sway * .07);
    }
    if (z.hit > 0 && !fallen) {
      c.globalAlpha *= .55;
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(.02, 0, .3, .38, 0, 0, TAU); c.fill();
    }
    c.restore();
  };
};
infected.src = 'art/infected.png';
const bladeLength = { knife: .45, cleaver: .55, machete: .87 };
const bluntLength = { bat: .86, nailbat: .86, hammer: .55, maul: .85, pan: .64, crowbar: .78, broom: 1.1 };
function swingTrail(c, weapon, t) {
  const blade = bladeLength[weapon], radius = blade || bluntLength[weapon];
  if (!radius && weapon !== 'spear') return;
  c.save();
  c.globalAlpha *= Math.sin(Math.PI * t);
  if (weapon === 'spear') {
    if (t < .55) {
      for (const side of [-1, 1]) {
        c.fillStyle = '#a4edff';
        c.beginPath(); c.moveTo(.64, side * .11);
        c.lineTo(1.42, side * .075); c.lineTo(1.42, side * .11); c.fill();
      }
    }
  } else {
    const sweep = Math.min(t * 2.4, blade ? 1.05 : .66);
    for (let i = 0; i < 2; i++) {
      const r = radius - i * .13;
      c.fillStyle = blade ? (i ? '#95dbff99' : '#efffffdd') : '#ffd08c99';
      c.beginPath(); c.arc(0,0,r,-sweep * (i ? .68 : 1),0);
      c.arc(0,0,r - (blade ? .055 : .035),0,-sweep * (i ? .68 : 1),true); c.fill();
    }
  }
  c.restore();
}
ART.meleeImpact = (c, hit) => {
  const t = hit.age / .22, thrust = hit.melee === 'spear', slash = bladeLength[hit.melee];
  c.save(); c.translate(hit.x,hit.y); c.rotate(hit.a);
  c.globalAlpha *= 1 - t * t;
  c.scale(1 + .3 * hit.q, 1 + .3 * hit.q);
  if (thrust || slash) {
    if (slash) c.rotate(1.12);
    c.fillStyle = thrust ? '#86eaff' : '#c4e4ff';
    for (const side of [-1,1]) {
      c.beginPath(); c.moveTo(-.36,0); c.lineTo(.07,side * .08);
      c.lineTo(.36 + t * .36,0); c.fill();
    }
    limb(c,'#ffffff',.034,-.29,0,.33 + t * .36,0);
  } else {
    c.strokeStyle = '#ffe1a2'; c.lineWidth = .055 * (1-t);
    c.beginPath(); c.arc(0,0,.08 + .34*t,0,Math.PI*2); c.stroke();
    for (let i=0;i<8;i++) {
      c.rotate(Math.PI/4);
      const r = .1 + .36*t;
      limb(c,i%2 ? '#ffa849' : '#fff4c3',.045,r,0,r+(i%2 ? .09 : .19),0);
    }
  }
  c.restore();
};
// Use the action clock so cancellation and individual shell loads need no timers.
function reloadPose(k, t) {
  const ease = n => {
    const u = Math.min(1, Math.max(0, n));
    return u*u*(3-2*u);
  };
  const lift = ease(t/.2) * ease((1-t)/.2);
  const bow = k === 'xbow', shell = k === 'shotgun';
  const draw = ease((t-.12)/.36);
  const insert = ease((t-(bow ? .57 : .3))/(bow ? .24 : .42));
  const gap = 1-insert;
  const ax = bow ? .08 : shell ? .17-.09*gap : .055;
  const ay = -(bow ? .24 : .29)*gap;
  const pulling = bow ? 1 - ease((t-.45)/.10) : 0;
  return {
    lift, draw, ax, ay,
    hx: pulling*(.26-.22*draw) + (1-pulling)*(ax + (bow ? .12 : 0)),
    hy: pulling*(-.04) + (1-pulling)*(ay-.06),
    show: t > (bow ? .55 : .16) && t < (bow ? .81 : .72)
  };
}
function reloadItem(c,k,r) {
  c.save(); c.translate(r.ax,r.ay);
  if (k === 'xbow') {
    limb(c,'#f0d7a0',.032,0,0,.58,0);
    limb(c,'#d3ebf4',.035,.5,-.04,.6,0,.5,.04);
    limb(c,'#ffbd48',.035,0,-.045,.09,0,0,.045);
  } else if (k === 'shotgun') {
    limb(c,'#381f18',.092,-.07,0,.07,0);
    limb(c,'#e5492d',.066,-.07,0,.07,0);
    limb(c,'#ffce60',.035,-.075,-.035,-.075,.035);
  } else {
    c.fillStyle='#151920'; c.fillRect(-.055,-.12,.11,.22);
    c.fillStyle='#60717f'; c.fillRect(-.034,-.1,.045,.17);
    limb(c,'#ffcb67',.034,-.023,.092,.024,.092);
  }
  c.restore();
}
const firing = new WeakMap();
ART.activeShot = p => firing.get(p);
const barrel = { pistol: .37, shotgun: .86, xbow: .70 };
function gunPose(p, k, age) {
  const brace = k !== 'pistol' && !p.arm && !p.light;
  const kick = k === 'shotgun' ? .105 : k === 'pistol' ? .074 : .032;
  const recoil = kick * Math.max(0, 1 - age / .16) ** 2;
  return { x: (brace ? .30 : .453) - recoil, y: brace ? .07 : .20 };
}
ART.startShot = (e,p) => {
  const shot = { ...e, t: 0, r: 7, warm: 1, origin: { arm: p.arm, light: p.light } };
  firing.set(p, shot);
  return shot;
};
ART.drawShot = (c,s) => {
  const bolt = s.w === 'xbow', spread = s.w === 'shotgun';
  const pose = gunPose(s.origin, s.w, bolt ? 0 : s.t);
  const x = (pose.x + barrel[s.w]) * 1.15, y = pose.y * 1.15;
  const distance = Math.max(0, s.d - x);
  c.save(); c.translate(s.x,s.y); c.rotate(s.a); c.translate(x,y);
  if (bolt) {
    const u = Math.min(1, s.t / .22);
    if (distance > 0) {
      c.translate(distance*u, -y*u); c.rotate(Math.atan2(-y,distance));
      c.globalAlpha *= Math.min(1,(1-u)*6);
      limb(c,'#30251e',.063,-.59,0,0,0);
      limb(c,'#e6c18a',.032,-.59,0,0,0);
      limb(c,'#f8d054',.04,-.6,-.06,-.48,0,-.6,.06);
      limb(c,'#e1faff',.04,-.11,-.05,0,0,-.11,.05);
    }
  } else {
    const fade = Math.max(0,1-s.t/.12);
    for (const a of spread ? [-.3,-.15,0,.15,.3] : [0]) {
      if (!distance) break;
      c.save(); c.globalAlpha *= fade * .65;
      const d = distance * (a ? .8 : 1);
      limb(c,'#ffdb86',spread ? .024 : .035,0,0,d*Math.cos(a),d*Math.sin(a)-y);
      c.restore();
    }
    if (s.t < .085) {
      const size = (spread ? 1.35 : .9) * (1 - s.t/.11);
      c.scale(size,size);
      const glow = c.createRadialGradient(.17,0,0,.17,0,.58);
      glow.addColorStop(0,'#ffb437ee'); glow.addColorStop(1,'#ff801000');
      c.fillStyle = glow; c.fillRect(-.42,-.6,1.2,1.2);
      for (const color of ['#ff952b','#fff6c2']) {
        c.fillStyle = color; c.beginPath(); c.moveTo(0,-.05);
        c.lineTo(.22,-.21); c.lineTo(.15,-.06); c.lineTo(.64,0);
        c.lineTo(.15,.06); c.lineTo(.22,.21);
        c.lineTo(0,.05); c.fill(); c.scale(.72,.65);
      }
    }
  }
  c.restore();
};
const building = new Set(['pry','board','brace','mend','unboard','tear','breach']);
ART.buildTarget = (a,p) => {
  if (!a?.o || !building.has(a.k)) return null;
  const o = a.o;
  if (a.k !== 'tear') return { x:o.x+.5, y:o.y+.5 };
  return {
    x:Math.min(o.x+(o.w||1),Math.max(o.x,p.x)),
    y:Math.min(o.y+(o.h||1),Math.max(o.y,p.y))
  };
};
function windowPose(c,p,arm,weapon) {
  if (!p.windowMove) return false;
  const { t, edge } = p.windowMove;
  if (p.act.k === 'climb') {
    for (const side of [-1,1]) {
      const x = Math.max(-.23,Math.min(.59,edge));
      const release = Math.max(0, (t-.7)*3.33);
      arm(side,x+(.36-x)*release,side*(.29+.06*Math.sin(t*Math.PI)),12);
    }
  } else {
    const swing = Math.min(1,Math.max(0,(t-.42)/.56));
    const wind = Math.sin(Math.min(1,t/.42)*Math.PI/2)*(1-swing*swing);
    const length = bladeLength[weapon] || bluntLength[weapon] || (weapon==='spear' ? 1.6 : 0);
    const x = Math.max(.31,Math.min(length ? .48 : .7, edge-.06))-.12*wind;
    const y = .1+.25*wind;
    arm(-1,.38,-.25,12);
    const grip = arm(1,x,y,null);
    if (length) {
      c.save(); c.translate(x,y); c.rotate(1.15*wind-.13);
      const scale = Math.min(1,Math.max(.35,(edge-x-.12*wind)/length));
      c.scale(scale,scale); HELD[weapon](c); c.restore();
    }
    if (ART.arms) palm(c,13,1,x,y,grip);
  }
  return true;
}
ART.glassBurst = (c,s) => {
  const u = s.age/.58;
  c.save(); c.translate(s.x,s.y);
  c.globalAlpha *= Math.min(1,(1-u)*3);
  for (let i=0;i<17;i++) {
    const a = i*2.4, d = (.18+(i*7%11)*.078)*(1-(1-u)**3);
    const h = 4*u*(1-u)*(.08+.05*(i%4));
    c.save(); c.translate(Math.cos(a)*d,Math.sin(a)*d-h);
    c.rotate(a+u*(i%2 ? 6 : -8));
    c.fillStyle = i%3 ? '#91d7e8bf' : '#e3ffffe6';
    c.beginPath(); c.moveTo(-.04,-.025); c.lineTo(.05+.02*(i%4),0);
    c.lineTo(-.02,.04); c.closePath(); c.fill();
    limb(c,'#efffff',.012,-.04,-.025,.05+.02*(i%4),0);
    c.restore();
  }
  c.restore();
};
function buildPose(c,p,arm) {
  const a = p.act;
  if (!building.has(a?.k) || !(a.d>0)) return false;
  const t = Math.min(1,a.t/a.d);
  const nail = a.k==='board' || a.k==='brace' || a.k==='mend' || a.k==='breach';
  const remove = a.k==='unboard' || a.k==='tear';
  const cycle = nail && a.k!=='breach' ? t*Math.round(a.d*1.6) : a.t/(remove ? 1.2 : 1.1);
  const pull = .5-.5*Math.cos(cycle*Math.PI*2);
  const hasBar = p.ws?.some(w=>w.k==='crowbar') || p.inv?.some(e=>e.k==='crowbar');
  const edge = p.workEdge ?? .74;
  const loose = remove ? Math.max(0,(t-.68)/.32) : 0;
  const tip = edge - .24*loose;
  if (a.k==='board' || a.k==='unboard' || a.k==='brace' || a.k==='tear') {
    c.save(); c.translate(tip,0); c.rotate(.32*loose);
    const plank = a.k==='tear' ? .26 : .39;
    c.fillStyle='#36251c'; c.fillRect(-.085,-plank,.17,2*plank);
    c.fillStyle='#b57540'; c.fillRect(-.07,-plank+.018,.14,2*plank-.036);
    limb(c,'#e5ae6d',.018,-.05,-plank+.04,-.05,plank-.04);
    limb(c,'#834521',.014,.025,-.14,.04,.18);
    for(const y of [-.18,.18]) {
      limb(c,'#422f27',.056,0,y,.001,y);
      limb(c,'#c3c4b9',.031,0,y,.001,y);
    }
    c.restore();
  }
  // รอยร้าวยาวขึ้นตามจังหวะทุบ
  if (a.k==='breach') for (let i=0;i<7;i++) { const r=(.1+.42*t)*(.6+.4*ART.hash(i,3)), q=-1.25+i*.42; limb(c,'#1d1a17',.025+.02*t,tip+.03,0,tip+.03+Math.cos(q)*r*.5,Math.sin(q)*r); limb(c,'#1d1a17',.02,tip+.03+Math.cos(q)*r*.5,Math.sin(q)*r,tip+.05+Math.cos(q+.5)*r*.8,Math.sin(q+.5)*r*1.35); }
  arm(-1,Math.min(.65,tip-.05),-.2,13);
  if (!nail && !hasBar) {
    arm(1,Math.min(.69,tip-.04)-pull*.16,.13+.075*pull,13);
    return true;
  }
  // Keep the hooked end planted while the handle pivots.
  const angle = nail ? -.24+1.38*pull : -.22-.58*pull;
  const x = nail ? tip-.31-.08*pull : tip-.38*Math.cos(angle);
  const y = nail ? .245+.05*pull : .015-.38*Math.sin(angle);
  const grip = arm(1,x,y,null);
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(.53,.53);
  HELD[a.k==='breach'&&HELD.maul?'maul':nail?'hammer':'crowbar'](c); c.restore();
  if (ART.arms) palm(c,13,1,x,y,grip);
  if (nail && cycle>.5 && pull<.08) {
    for (const angle of [-.95,.12,.93]) {
      c.save(); c.translate(tip,.18); c.rotate(angle);
      limb(c,'#ffdc92',.022,.075,0,.15+pull,0); c.restore();
    }
  }
  return true;
}
function workPose(c,p,arm) {
  const a = p.act;
  const work = p.handWork;
  const pick = a?.k === 'pick';
  const craft = a?.k === 'craft';
  if (!work && !pick && !craft) return false;
  const t = work ? work.t : Math.min(1,a.t/a.d);
  const phase = t*Math.PI*2;
  const item = (key,x,y,size,angle) => {
    c.save(); c.translate(x,y); c.rotate(angle);
    ICON.drawItem(c,key,size); c.restore();
  };
  if (work?.search) {
    for (const side of [-1,1]) {
      const reach = .51 + side*.16*Math.sin(phase);
      arm(side,reach,side*.17+.075*Math.cos(phase),reach>.55 ? 12 : 13);
    }
  } else if (craft) {
    const recipe = ITEMS.RCP.find(r=>r.id===a.r);
    if (!recipe) return false;
    const beat = Math.sin(a.t*Math.PI*4);
    const key = recipe.k === 'fix' ? p.ws?.[p.w]?.k : recipe.k;
    const parts = Object.keys(recipe.in || {});
    const piece = t>.76 ? key : parts[Math.floor(a.t*1.5)%parts.length] || key;
    arm(-1,.43,-.115+.035*beat,13);
    item(piece,.49,0,.44,.1*beat);
    const x = .48+.065*beat, y = .19+.08*beat;
    arm(1,x,y,13);
    if (recipe.loud) {
      c.save(); c.translate(x,y); c.rotate(-1.22+.44*beat); c.scale(.43,.43);
      HELD.hammer(c); c.restore();
    }
  } else {
    const u = pick ? Math.max(0,(t-.52)/.48) : t;
    const pull = u*u*(3-2*u);
    const x = .65-.53*pull, y = .06+.34*pull;
    arm(-1,.35,-.21,12);
    arm(1,x,y,t<.5 && pick ? 12 : 13);
    const key = work?.key || a?.o?.k;
    if (key && (!pick || t>=.5)) item(key,x+.055,y-.045,.42-.18*pull,-.35*pull);
  }
  return true;
}
function carePose(c,p,arm) {
  const a = p.act;
  if (!a || !(a.d > 0)) return false;
  const key = a.k === 'eat' ? a.i : a.k === 'tap' || a.k === 'barrel' ? 'water' : null;
  const group = ITEMS.I[key]?.g;
  const wrap = key === 'aid' || key === 'kit';
  if (!wrap && group !== 'food' && group !== 'drink') return false;
  const t = Math.min(1,Math.max(0,a.t/a.d));
  const lift = Math.sin(Math.min(1,t*4,(1-t)*4)*Math.PI/2);
  if (wrap) {
    const phase = t*Math.PI*6;
    if (p.arm) {
      const x = .48 - .22*lift;
      const y = .28 + .04*Math.sin(phase);
      arm(1,x,y,13);
      limb(c,'#d2c6aa',.12,x-.045,y,x+.035,y);
      limb(c,'#fff5da',.08,x-.045,y,x+.035,y);
      return true;
    }
    const y = -.16;
    const x = .34 + .10*t;
    arm(-1,.56,y,13);
    const hx = x + .075*Math.cos(phase);
    const hy = y + .14*Math.sin(phase) + .35*(1-lift);
    const wind = () => {
      limb(c,'#c4b69a',.068,x,y,hx,hy);
      limb(c,'#fff4d9',.045,x,y,hx,hy);
      arm(1,hx,hy,13);
      limb(c,'#e9e2cb',.104,hx+.045,hy,hx+.08,hy);
      limb(c,'#87684d',.045,hx+.08,hy,hx+.081,hy);
    };
    if (Math.sin(phase)<0) wind();
    for (let i=0;i<Math.floor(t*6);i++) {
      const bx=.31+i*.023;
      limb(c,i%2?'#fff6df':'#d4c8ac',.032,bx,y-.062,bx+.02,y+.062);
    }
    if (Math.sin(phase)>=0) wind();
    return true;
  }
  const drink = group === 'drink';
  const bite = drink ? 0 : .065*lift*Math.sin(t*Math.PI*5)**2;
  const x = .50 - (drink ? .11 : .16)*lift + bite, y = .23 - (drink ? .21 : .16)*lift;
  const angle = -.25 - lift*(drink ? 1.32 : .84);
  arm(-1,.39,-.23,12);
  const hx = x+.045, hy = y+.08;
  const grip = arm(1,hx,hy,null);
  c.save(); c.translate(x,y); c.rotate(angle);
  ICON.drawItem(c,key,drink ? .43 : .38);
  c.restore();
  if (ART.arms) palm(c,13,1,hx,hy,grip);
  return true;
}
const gripSpacing = { shotgun: .35, xbow: .23, spear: .36, maul: .28, bat: .18, nailbat: .18 };
const survivor = new Image();
const packs = { school: 5, sewn: 6, haver: 7, hike: 2, frame: 2 };
survivor.onload = () => {
  if (survivor.naturalWidth !== 256 || survivor.naturalHeight !== 512) return;
  ART.survivor = (c, p, weapon, run, ang) => {
    const rest = p.restPose, drag = p.dragPose;
    const sit = rest && !rest.sleep ? rest.ease : 0;
    const ride = p.ride;
    const fall = p.collapse || 0;
    const breath = rest ? .022*Math.sin(rest.time*2.6) : p.st === 'down' ? .026*Math.sin((p.dn || 0)*4) : 0;
    const limp = p.leg > 0 || p.hp < 35 || (p.wnds ? WOUND.legs(p) < 1 : p.wound);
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
      const tuck = p.windowMove && p.act.k === 'climb' ? Math.sin(p.windowMove.t*Math.PI) : 0;
      const stride = limp && side>0 ? .16 : .30;
      const x = ride ? (ride.kind===1 ? -side*.12*ride.pedal : ride.kind===2 ? -.12 : .28)
        : .055 + .39*sit - side*step*stride + side*.32*tuck - fall*(.68+side*.065);
      const y = ride ? side*(ride.kind===2 ? .255 : .18) : side * (.145+.08*tuck+.075*fall+.055*sit) + (drag?.passenger ? drag.sway*.065 : 0);
      limb(c, '#32323a', .17, -.08, y, x, y);
      const foot = x + (pants || shoes ? .075 : 0);
      part(shoes ? 2 : 3, foot, y, .17, .33, side * .07, shoes);
      if (pants) part(1, foot * .5, y, .205, Math.max(.2, Math.abs(foot) - .06), foot < 0 ? Math.PI : 0, pants);
    }
    const arm = (side, x, y, hand = 12) => {
      if (side < 0 && p.arm) return;
      const ex = x * .55, ey = .17 * side + .47 * y;
      if (ART.arms) return jointedArm(c, side, p.coat ? 4 : shirt || 0, p.guard > 0 ? 9 : 8, hand, ex, ey, x, y);
      limb(c, '#211c19', .16, 0, .25 * side, ex, ey, x, y);
      limb(c, trim, .14, 0, .25 * side, ex, ey);
      limb(c, skin, .11, ex, ey, x, y);
      if (p.guard > 0) {
        limb(c, '#25292b', .14, ex, ey, x * .72 + ex * .28, y * .72 + ey * .28);
        limb(c, '#878880', .027, ex, ey, (x + ex) / 2, (y + ey) / 2);
      }
    };
    if (ride) {
      for (const side of [-1,1]) {
        if (ride.kind===1) arm(side,.42,side*.30,13);
        else if (ride.kind===2) arm(side,ride.passenger ? .24 : .33,side*(ride.passenger ? .23 : .29),13);
        else if (ride.kind===4 && !ride.broken) arm(side,(.31-ride.stroke*.42)/1.15,side*.245,13);
        else if (ride.kind===5) arm(side,.26,side*.245,side>0 || p.arm ? 13 : 12);
        else arm(side,.27,side*.18,12);
      }
    } else if (drag) {
      for (const side of [-1,1]) {
        arm(side,drag.reach,side*.22 + (drag.passenger ? -1 : 1)*drag.sway*.026,drag.passenger ? 12 : 13);
      }
    } else if (rest) {
      for (const side of [-1,1]) {
        if (rest.sleep) arm(side,side<0 ? .25 : -.24,side*(.36+breath),12);
        else arm(side,.32+breath,side*(.22-.08*sit),13);
      }
    } else if (p.collapse != null) {
      for (const side of [-1,1]) {
        const clutch = p.hurtArm && side>0 && !p.arm;
        const reach = .37 - .11*p.pain - fall*(side>0 ? .66 : .17);
        const spread = .19 + fall*(side>0 ? .27 : .41) + breath;
        arm(side,reach,side*spread-(clutch ? .38 : .1)*p.pain,fall>.55 ? 12 : 13);
      }
    } else if (p.helping != null) {
      for (const side of [-1,1]) arm(side,.55+.10*Math.sin(p.helping*12+side),side*.16,13);
    } else if (p.fight) {
      const f = p.fight;
      for (const side of [-1,1]) {
        if (f.held) {
          const reach = Math.max(.28,Math.min(.54,f.gap-.21));
          arm(side,reach+side*.085*f.twist,side*.135-.045*f.twist,13);
        } else {
          arm(side,.30+.41*f.extend,side*(.26-.095*f.extend),12);
        }
      }
    } else if (p.pushT > .15) {
      arm(-1, .62, -.13); arm(1, .62, .13);
    } else if (!windowPose(c,p,arm,weapon) && !buildPose(c,p,arm) && !workPose(c,p,arm) && !carePose(c,p,arm)) {
      const reach = gripSpacing[weapon];
      const brace = !p.arm && !p.light && !!reach;
      const ranged = weapon === 'shotgun' || weapon === 'xbow';
      if (weapon === 'spear') ang = 0;
      const axis = ranged ? ang - .25 : ang;
      const dx = brace ? reach * Math.cos(axis) : 0;
      const dy = brace ? reach * Math.sin(axis) : 0;
      let x = Math.cos(ang * .7) * .46, y = Math.sin(ang * .7) * .46 + .12;
      if (weapon === 'spear') {
        // Drive the shaft along the aim line, then ease back to guard.
        let offset = -.12 * Math.min(1, Math.max(0, p.charge || 0));
        if (p.swing > 0) {
          const t = Math.max(0, 1 - p.swing / .22);
          const u = t < .32 ? t / .32 : (1 - t) / .68;
          const ease = u * u * (3 - 2 * u);
          offset = t < .32 ? -.12 + .29 * ease : .17 * ease;
        }
        x = (brace ? .31 : .40) + offset;
        y = brace ? .07 : .16;
      } else if (brace) {
        // Swing around the midpoint between palms so neither arm overextends.
        x = ranged ? .30 : .47 + .05 * Math.cos(ang) - dx / 2;
        y = ranged ? .07 : .03 + .21 * Math.sin(ang) - dy / 2;
      }
      const shot = p.activeShot || firing.get(p);
      if (barrel[weapon]) {
        const age = shot?.w === weapon ? shot.t : Infinity;
        ({ x, y } = gunPose(p, weapon, age));
      }
      const act = p.act;
      const loading = barrel[weapon] && act?.k === 'load' && act.i === weapon && act.d > 0;
      const t = loading ? act.t / act.d : 0;
      const reload = loading && reloadPose(weapon,t);
      const assist = loading && !p.arm && !p.light;
      if (loading) {
        x += (.36-x)*reload.lift;
        y += (.115-y)*reload.lift;
      }
      const sway = weapon === 'fist' && !p.light && !p.swing && !(p.charge >= 0) ? step * .09 : 0;
      const grip = arm(1, x + sway, y, null);
      let sx = brace ? x + dx : .34 - sway;
      let sy = brace ? y + dy : -.21;
      if (assist) {
        sx += (x + reload.hx - sx)*reload.lift;
        sy += (y + reload.hy - sy)*reload.lift;
      }
      const support = arm(-1, sx, sy, p.light || brace || assist ? null : 12);
      if (p.light && !p.arm) {
        if (gear.flashlight) { c.save(); c.translate(.34,-.21); c.scale(.01,.01); gear.flashlight.paint(c); c.restore(); } else {
        limb(c, '#202429', .11, .29, -.21, .52, -.18);
        limb(c, '#fff3c9', .07, .52, -.22, .52, -.14);
        }
        if (ART.arms) palm(c, 13, -1, .34, -.21, support);
      }
      c.save(); c.translate(x + sway, y); c.rotate(ang);
      if (p.swing > 0) swingTrail(c, weapon, Math.max(0, 1 - p.swing / .22));
      if (loading && weapon === 'xbow') {
        c.save(); c.rotate(-.25); c.scale(.01,.01);
        drawTool(c,weapon,t >= .81,reload.draw); c.restore();
      } else if (weapon === 'xbow' && (p.ws?.[p.w]?.hp === 0 || (shot?.w === weapon && shot.t < .22))) {
        c.rotate(-.25); c.scale(.01,.01); drawTool(c,weapon,false);
      } else HELD[weapon](c);
      if (assist && reload.show) {
        c.rotate(-.25); reloadItem(c,weapon,reload);
      }
      c.restore();
      if (brace || assist) {
        if (ART.arms) palm(c, 13, -1, sx, sy, support);
        else limb(c, skin, .13, sx - .02, sy, sx, sy);
      }
      if (ART.arms) palm(c, 13, 1, x + sway, y, grip);
      else limb(c, skin, .13, x + sway - .02, y, x + sway, y);
    }
    const bag = packs[p.bag];
    if (bag !== undefined) part(bag, -.215, -.025 * step, bag === 5 ? .40 : .5, .36, Math.PI);
    if (shirt && !p.coat) part(0, 0, 0, .76, .42, step * .075, shirt);
    else part(p.coat ? 4 : 1, p.coat ? .035 : 0, 0, .74, .38, step * .075);
    if (p.vest) p.vest > 1 ? WORKART.vest(c) : COPART.vest(c);
    if (p.radio) {
      c.fillStyle = '#2b2f30'; c.fillRect(-.31, -.14, .16, .28);
      limb(c, '#c9d2ce', .025, -.24, -.12, -.5, -.3);
    }
    part(0, .064 + Math.abs(step)*.024 + .29*fall + breath - .055*(p.pain||0),
      step*.015 + (limp ? .045*(1-fall) : 0), .4, .43, .18*fall);
    if (p.bit && ART.gore !== 0) limb(c, '#8a2c22', .1, .01, .26, .04, .27);
  };
};
survivor.src = 'art/survivor.png';
const gunHeld = f => c => { c.save(); c.rotate(-.25); f(c); c.restore(); };
Object.assign(HELD, { baton: c => { limb(c, '#15191a', .115, -.04, 0, .78, 0); limb(c, '#4b565a', .08, .2, -.012, .74, -.012); limb(c, '#b3bdb9', .026, .24, -.035, .7, -.035); for (const x of [.02, .09, .16]) limb(c, '#4a5457', .03, x, -.05, x, .05); limb(c, '#15191a', .07, .2, 0, .2, .15); }, sling: gunHeld(c => { limb(c, '#4a3220', .1, -.04, 0, .14, 0); limb(c, '#8f9a97', .065, .12, 0, .26, 0); for (const q of [-1, 1]) { limb(c, '#8f9a97', .06, .26, 0, .46, q * .19); limb(c, '#b8402e', .03, .46, q * .19, .04, q * .02); } limb(c, '#4a3220', .07, .02, -.03, .02, .03); }), sword: c => { limb(c, '#4a2a22', .085, -.06, 0, .2, 0); limb(c, '#c9a83f', .05, .2, -.11, .2, .11); c.fillStyle = '#8f9a97'; c.beginPath(); c.moveTo(.22, -.05); c.lineTo(1.02, -.07); c.lineTo(1.16, -.01); c.lineTo(1.02, .05); c.lineTo(.22, .05); c.fill(); c.fillStyle = '#eef2ec'; c.fillRect(.24, .02, .82, .03); limb(c, '#5a6562', .015, .28, -.015, .96, -.03); }, pistol: gunHeld(c => { limb(c, '#26292a', .1, -.02, 0, .08, 0); limb(c, '#3a4042', .085, .04, 0, .36, 0); limb(c, '#6d7a72', .03, .1, -.01, .34, -.01); }), shotgun: gunHeld(c => { limb(c, '#6b4630', .13, -.3, .03, -.06, 0); limb(c, '#2c3132', .085, -.04, 0, .86, 0); limb(c, '#8a6440', .12, .28, 0, .5, 0); limb(c, '#6d7a72', .025, 0, -.02, .84, -.02); }), machete: c => { limb(c, '#4a3220', .09, -.02, 0, .18, 0); c.fillStyle = '#8f9a97'; c.beginPath(); c.moveTo(.18, -.05); c.lineTo(.78, -.03); c.lineTo(.86, .07); c.lineTo(.76, .12); c.lineTo(.18, .05); c.fill(); c.fillStyle = '#dfe6e1'; c.fillRect(.2, .045, .56, .03); }, xbow: gunHeld(c => { limb(c, '#8a6440', .1, -.26, 0, .56, 0); limb(c, '#6d7a72', .06, .46, -.42, .56, 0); limb(c, '#6d7a72', .06, .46, .42, .56, 0); limb(c, '#d8d2bd', .02, .46, -.42, .12, 0); limb(c, '#d8d2bd', .02, .46, .42, .12, 0); limb(c, '#e9dfc6', .03, .12, 0, .7, 0); }), knife: c => { limb(c, '#4a3220', .08, 0, 0, .12, 0); cut(c, .3); }, pan: c => { limb(c, '#26292a', .08, 0, 0, .4, 0); c.fillStyle = '#3a3f40'; c.beginPath(); c.arc(.62, 0, .24, 0, TAU); c.fill(); c.fillStyle = '#5a6162'; c.beginPath(); c.arc(.62, 0, .18, 0, TAU); c.fill(); }, hammer: c => { limb(c, '#8a6440', .07, 0, 0, .46, 0); limb(c, '#8d9490', .14, .48, -.12, .48, .12); }, crowbar: c => { limb(c, '#a8402e', .07, -.1, 0, .7, 0); limb(c, '#a8402e', .07, .7, 0, .78, .12); }, nailbat: c => { HELD.bat(c); for (let i = 0; i < 5; i++) limb(c, '#d8dcd6', .03, .4 + i * .1, i % 2 ? -.14 : .14, .4 + i * .1, 0); }, spear: c => { limb(c, '#8a6440', .06, -.4, 0, 1.3, 0); c.save(); c.translate(1.2, 0); cut(c, .28); c.restore(); }, maul: c => { limb(c, '#8d9490', .08, -.1, 0, .8, 0); limb(c, '#4e5a58', .2, .82, -.16, .82, .16); } });
// Local coordinates in hundredths of a tile. The palm sits at (0,0).
const gear = Object.create(null);
function registerGear(k, bounds, paint, ranged = false) {
  gear[k] = {bounds, paint};
  const held = c => { c.save(); c.scale(.01,.01); paint(c); c.restore(); };
  if (k !== 'flashlight') HELD[k] = ranged ? gunHeld(held) : held;
}
ART.weaponIcon = k => {
  if (!gear[k]) return;
  const {bounds:[x,y,w,h], paint} = gear[k];
  return c => {
    c.save(); c.translate(12,12); c.rotate(-Math.PI/4);
    const scale = 31/(w+h);
    c.scale(scale,scale); c.translate(-x-w/2,-y-h/2); paint(c); c.restore();
  };
};
const weapons = new Image();
weapons.onload = () => {
  if (weapons.naturalWidth !== 512 || weapons.naturalHeight !== 512) return;
  Object.entries({
    knife:[-10,-5,55,12], cleaver:[-10,-6,65,21],
    machete:[-12,-10,99,21], pan:[-12,-26,99,52],
    hammer:[-10,-17,67,34], maul:[-13,-25,107,50],
    crowbar:[-12,-9,92,21], flashlight:[-8,-6,28,12]
  }).forEach(([k,b],i) => registerGear(k,b,c => c.drawImage(weapons,i%2*256,(i>>1)*128,256,128,...b)));
};
weapons.src = 'art/weapons.png';

function drawTool(c,k,loaded=true,draw=loaded ? 1 : 0) {
  const ink='#201b1c', steel='#788792', shine='#dde4dc', brass='#e7ac52';
  const line=(color,width,...pts)=>{
    c.beginPath(); c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.lineCap='round'; c.lineJoin='round'; c.strokeStyle=color; c.lineWidth=width; c.stroke();
  };
  const poly=(color,...pts)=>{
    line(ink,3,...pts,pts[0],pts[1]); c.fillStyle=color; c.fill();
  };
  const wood=c.createLinearGradient(0,-7,0,8);
  wood.addColorStop(0,'#764027'); wood.addColorStop(.3,'#ecb672');
  wood.addColorStop(.6,'#aa6234'); wood.addColorStop(1,'#54291c');
  const wrap=(x,n,r)=>{for(let i=0;i<n;i++,x+=4){
    line(ink,4,x,-r,x-2,r); line('#89786a',1,x,-r,x-2,r);
  }};
  if(k==='bat'||k==='nailbat'){
    if(k==='nailbat')for(const x of [48,58,69,79]){
      line(ink,4,x-4,-15,x+3,14); line(steel,2,x-4,-15,x+3,14);
      line(shine,2,x-6,-15,x-2,-15);
    }
    poly(wood,-11,-5,22,-4,57,-8,82,-8,86,-5,86,5,82,8,57,8,22,4,-11,5);
    line('#ffdb98',1,35,-3,76,-5); wrap(-6,7,4);
    line(ink,4,-11,-6,-11,6);
    if(k==='nailbat')wrap(35,2,6);
  }else if(k==='spear'||k==='broom'){
    const spear=k==='spear',end=spear?135:90;
    line(ink,9,-(spear?40:30),0,end,0); line(wood,6,-(spear?40:30),0,end,0);
    wrap(-7,5,4);
    if(spear){
      poly(steel,129,0,137,-7,163,0,137,7); line(shine,2,135,0,157,0);
      wrap(119,4,5);
    }else{
      poly('#b87934',82,-5,119,-14,121,13,82,5);
      for(let i=-3;i<=3;i++)line(i%2?brass:'#ffe197',2,88,i*1.6,119-i%3,i*4);
      wrap(84,3,6);
    }
  }else if(k==='xbow'){
    for(const side of [-1,1]){
      line('#342f2e',2,26,side*40,26-22*draw,0);
      line(ink,8,26,side*40,44,side*24,53,0);
      line(steel,4,26,side*40,44,side*24,53,0);
    }
    poly(wood,-26,-7,9,-5,56,-6,56,6,9,5,-26,7);
    line(ink,7,4,0,60,0); if (loaded) line(shine,2,6,0,63,0);
    if (loaded) poly(steel,59,-4,70,0,59,4); wrap(-11,3,6);
  }else{
    const long=k==='shotgun',end=long?86:37;
    if(long)poly(wood,-30,-6,-20,-6,5,-4,5,5,-30,11);
    else poly(wood,-5,0,7,0,3,15,-9,15);
    line(ink,12,0,0,end-5,0); line('#41474c',8,0,0,end-5,0);
    line(steel,3,0,-3,end-3,-3); line(shine,1,4,-4,end-6,-4);
    line(ink,3,end-5,-7,end-5,4); line(brass,2,9,0,15,0);
    if(long){
      line(ink,6,20,6,76,6); poly(wood,27,0,54,0,54,10,27,10);
      for(let i=30;i<54;i+=4)line('#62351e',2,i,2,i,9);
    }
  }
}
for(const [k,b] of Object.entries({
  bat:[-13,-10,101,20],nailbat:[-13,-17,101,34],spear:[-45,-9,210,18],
  broom:[-35,-16,158,32],pistol:[-11,-9,50,26],shotgun:[-32,-9,120,22],xbow:[-28,-44,100,88]
})) registerGear(k,b,c=>drawTool(c,k),['pistol','shotgun','xbow'].includes(k));
// พื้น: เส้นถนน ทางม้าลาย · บน: ป้ายร้าน
ART.deco = (K, m, X0, Y0, X1, Y1, top) => {
  const { R, L, txt, O } = K, hit = (x, y, w, h) => x < X1 + 1 && x + w > X0 - 1 && y < Y1 + 1 && y + h > Y0 - 1;
  if (!top) { for (const [x0, y0, x1, y1] of m.roads) { const h = x1 - x0 > y1 - y0; if (!hit(x0, y0, x1 - x0 + 1, y1 - y0 + 1)) continue; if (h) { const y = (y0 + y1 + 1) / 2; for (let x = x0; x < x1; x += 3) if (x > X0 - 3 && x < X1 && !m.roads.some(r => r[3] - r[1] > r[2] - r[0] && x > r[0] - 2 && x < r[2] + 1 && y > r[1] && y < r[3])) R('#c9b064', x, y - .06, 1.7, .12); } else { const x = (x0 + x1 + 1) / 2; for (let y = y0; y < y1; y += 3) if (y > Y0 - 3 && y < Y1 && !m.roads.some(r => r[2] - r[0] > r[3] - r[1] && y > r[1] - 2 && y < r[3] + 1)) R('#c9b064', x - .06, y, .12, 1.7); } }
    for (const v of m.roads) if (v[3] - v[1] > v[2] - v[0]) for (const h of m.roads) if (h[2] - h[0] > h[3] - h[1] && h[1] >= v[1] - 1) for (const x of [v[0] - 2.4, v[2] + 1.6]) if (hit(x, h[1], 2, 8)) for (let i = 0; i < 8; i++) R('rgba(214,208,188,.55)', x, h[1] + i + .25, 1.8, .5); return; }
  for (const s of m.signs) { const y = s.free ? s.y : s.up ? s.y - .42 : s.y + .82; if (!hit(s.x, y, s.w, 2)) continue; const [bg, fg] = [['#7a2c22', '#f0dfb0'], ['#2f4a43', '#e9dfc6'], ['#34506b', '#e9e4d0'], ['#c9a83f', '#2b2418'], ['#5a3d63', '#f0e4c8']][s.i % 5]; R('rgba(0,0,0,.35)', s.x + .08, y + .12, s.w, .72); R(bg, s.x, y, s.w, .72); R('rgba(255,255,255,.18)', s.x, y, s.w, .06); txt(s.t, s.x + s.w / 2, y + .4, .52, fg); } void L; void O;
};
// หลังคาหนึ่งหลัง
ART.roof = (b, S) => { const cv = document.createElement('canvas'); cv.width = b.w * S; cv.height = b.h * S; const c = cv.getContext('2d'); c.scale(S, S); if (window.FUELART && /^(station|bay|wc)$/.test(b.t)) { FUELART.roof(b, c); return cv; } if (window.EASTART && b.t === 'amphoe') { EASTART.roof(b, c); return cv; } if (window.ESART && /^villa|^guard/.test(b.t)) { ESART.roof(b, c); return cv; } const [a, d] = b.t === 'vihara' ? ['#a8532e', '#8d4426'] : b.wood ? [['#8a4a35', '#753e2c'], ['#6b7470', '#5b6460']][b.b % 2] : ROOF[b.col]; const v = b.wood || b.t === 'vihara', R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); }; const x0 = .5, y0 = .5, w = b.w - 1, h = b.h - 1; R(a, x0, y0, w, h);
  const choices = styles[b.t];
  if (ART.roofTiles && choices) {
    const i = choices[b.col % choices.length];
    c.drawImage(ART.roofTiles, i % 3 * 256, Math.floor(i / 3) * 256, 256, 256, x0, y0, w, h);
    return cv;
  }
  for (let i = 0; i < w * 3; i++) R(i % 2 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.05)', x0 + i / 3, y0, .17, h); for (let i = 0; i < 4; i++) { c.globalAlpha = .35; R(d, x0 + ART.hash(b.x, i) * (w - 2), y0 + ART.hash(b.y, i) * (h - 2), 1 + ART.hash(b.x, b.y, i) * 2, 1.4); c.globalAlpha = 1; } if (v) { R('rgba(0,0,0,.18)', x0, y0 + h / 2, w, h / 2); R('#e0c890', x0, y0 + h / 2 - .1, w, .2); if (b.t === 'vihara') { R('#e0b04e', x0, y0, w, .25); R('#e0b04e', x0, y0 + h - .25, w, .25); R('#4f7a5a', x0 + 1, y0 + 1, w - 2, .3); R('#4f7a5a', x0 + 1, y0 + h - 1.3, w - 2, .3); } } else { const O = (k, x, y, r) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }; O('#3a3f3c', x0 + w * .7, y0 + 2.1, .8); O('#8f9a98', x0 + w * .7, y0 + 2, .68); R('#4a4f4c', x0 + 1, y0 + h - 2.2, 1.3, .9); R('#7d857f', x0 + 1.05, y0 + h - 2.2, 1.2, .75); } c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = .1; c.strokeRect(x0, y0, w, h); return cv; };
})();
