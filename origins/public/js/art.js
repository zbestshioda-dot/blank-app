// Pictures: the cut sheets of art/, the sword in the fist, the monsters, effects and things, and the field.
const Art = (() => {
  const S = {}, INK = '#1b0f12';
  const load = src => new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
  async function sheet(n, unit) { const [im, m] = await Promise.all([load(`art/${n}.webp`), fetch(`art/${n}.json`).then(r => r.json())]); S[n] = { im, ...m, k: unit }; }
  const ready = async () => {
    await Promise.all([sheet('rat', .33), sheet('crab', .4), sheet('crow', .42), sheet('king', .47), ...['fx', 'items', 'swords', 'props', 'far', 'mid', 'road', 'build', 'crops'].map(n => load(`art/${n}.webp`).then(i => S[n] = i))]);
    for (const n of ['rat', 'crab', 'crow', 'king']) { const c = document.createElement('canvas'), i = S[n].im; c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.62)'; g.fillRect(0, 0, c.width, c.height); S[n].lit = c; }   // the flash of a blow
  };
  const UNIT = { hero: .44, girl: .44, cat: .3, dog: .33, kitten: .24, pup: .25 }, who = n => S[n] ? Promise.resolve() : sheet(n, UNIT[n]);        // only the ones you play are loaded
  const frame = (n, a, t) => { const m = S[n].anim[a], i = Math.floor(t / m.ms); return { m, f: m.seq[m.once ? Math.min(i, m.seq.length - 1) : i % m.seq.length], done: m.once && i >= m.seq.length }; };
  const done = (n, a, t) => frame(n, a, t).done;
  const time = (n, a) => S[n].anim[a].ms * S[n].anim[a].seq.length;
  // hoe and watering can: where the fist is in each picture and how the thing is turned
  const TOOL = { hero: { dig: [[78, 76, -125], [153, 176, 28], [148, 188, 38], [126, 176, 20]], water: [[176, 112, -5], [176, 158, 8], [152, 178, 28], [172, 150, 0]], hammer: [[70, 72, -100], [170, 165, 30], [175, 138, 5]] }, girl: { dig: [[138, 42, -115], [163, 178, 28], [149, 194, 38], [133, 172, 20]], water: [[166, 162, -5], [174, 162, 8], [163, 172, 28], [166, 162, 0]], hammer: [[76, 72, -100], [180, 160, 30], [175, 153, 8]] } };
  // feet at (x, y); sword = which one goes into the hand the sheet names (row of swords.webp)
  function draw(g, n, a, t, x, y, dir, { sword = -1, tool, lit, size = 1 } = {}) {
    const s = S[n], { m, f } = frame(n, a, t), Z = s.size, im = lit ? s.lit : s.im, k = s.k * size;
    g.save(); g.translate(x, y); g.scale(dir * k, k); g.translate(-Z / 2, -s.foot);
    g.drawImage(im, (m.col + f) * Z, m.row * Z, Z, Z, 0, 0, Z, Z);
    const h = sword >= 0 && m.hand && m.hand[f];
    if (h) {
      g.save(); g.translate(h[0], h[1]); g.rotate(h[2] * Math.PI / 180); g.drawImage(S.swords, 0, sword * 44, 140, 44, -18, -22, 140, 44); g.restore();
      g.beginPath(); g.arc(h[0], h[1], 12, 0, 7); g.clip(); g.drawImage(s.im, (m.col + f) * Z, m.row * Z, Z, Z, 0, 0, Z, Z);   // the fist closes over the handle
    }
    const q = tool && TOOL[n]?.[a]?.[f]; if (q) { g.save(); g.translate(q[0], q[1]); g.rotate(q[2] * Math.PI / 180); const [z, dx, dy] = { 36: [150, 34, 0], 37: [100, 26, 14], 38: [104, 26, 0] }[tool]; pic(g, 'items', tool, dx, dy, z); g.restore(); g.beginPath(); g.arc(q[0], q[1], 13, 0, 7); g.clip(); g.drawImage(s.im, (m.col + f) * Z, m.row * Z, Z, Z, 0, 0, Z, Z); }
    g.restore();
  }
  // ---- the field: [picture, its height on the screen, top, how fast it slides]
  const FIELD = [['far', 280, -50, .12], ['mid', 267, -22, .45], ['road', 200, 190, 1]];
  const strip = {}; let at = 0;            // cut once to the size of this screen: nothing is scaled while you play
  function back(g, cam, w, scale) {
    if (at !== scale) { at = scale; for (const [n, h] of FIELD) { const im = S[n], c = strip[n] = document.createElement('canvas'); c.height = Math.round(h * scale); c.width = Math.round(im.width * c.height / im.height); const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, c.width, c.height); } }
    for (const [n, h, y, k] of FIELD) { const im = strip[n], W = im.width / scale; for (let x = -((cam * k) % W + W) % W; x < w; x += W) g.drawImage(im, Math.round(x * scale) / scale, Math.round(y * scale) / scale, W + 1 / scale, im.height / scale); }
  }
  // things of the field, feet at (x, y); i = their place on bg_4
  function prop(g, i, x, y, k, flip = 1, lit = 0) { g.save(); g.translate(x, y); g.scale(flip * k, k); if (lit) g.rotate(Math.sin(lit) * .06); g.drawImage(S.props, i % 4 * 250, (i >> 2) * 250, 250, 250, -125, -250, 250, 250); g.restore(); }
  // a building (row, step 0-3) and a plant (row, age 0-3), feet at (x, y)
  const cell = (g, sheet, Z, r, c, x, y, k, rot = 0) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(k, k); g.drawImage(S[sheet], c * Z, r * Z, Z, Z, -Z / 2, -Z, Z, Z); g.restore(); };
  const build = (g, r, c, x, y, k) => cell(g, 'build', 300, r, c, x, y, k), crop = (g, r, c, x, y, k, rot) => cell(g, 'crops', 128, r, c, x, y, k, rot);
  // one picture of a 4-wide sheet, centred on (x, y): fx = 32 effects (200 px cells), items = 48 things (96 px cells)
  function pic(g, sheet, i, x, y, size, rot = 0, flip = 1) { const im = S[sheet], Z = im.width / 4; g.save(); g.translate(x, y); g.scale(flip, 1); if (rot) g.rotate(rot); g.drawImage(im, i % 4 * Z, (i >> 2) * Z, Z, Z, -size / 2, -size / 2, size, size); g.restore(); }
  // the same picture as a CSS background for the page's own boxes
  const css = i => `background:url(art/items.webp) ${i % 4 / 3 * 100}% ${(i >> 2) / 11 * 100}%/400% 1200%`;
  return { ready, who, has: n => !!S[n], build, crop, back, prop, draw, done, time, pic, css, INK };
})();
