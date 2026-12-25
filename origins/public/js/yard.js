// The yard at home: walk up to a thing, press the big button. Garden of six plots, care for the pet, ways to the fire, the bench, the chest, the market.
// Numbers in data.js (YARD, CROPS, CARE), rules in rules.js, the windows in home.js.
const Yard = (() => {
  const $ = i => document.getElementById(i), M = D.YARD, Y = { M }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let go = null, work = null, care = 0, t = 0;
  const S = () => Game.s, day = () => new Date().toLocaleDateString('en-CA'), plotAt = i => ({ x: M.plots.x + i % 3 * M.plots.dx + (i > 2 ? 16 : 0), z: M.plots.z + (i / 3 | 0) * M.plots.dz });
  const left = q => Math.ceil(Rules.growLeft(q, Date.now()) / 60000), short = m => m > 60 ? `${Math.ceil(m / 60)} ชม.` : `${m} นาที`;
  Y.today = p => p.care?.day === day() ? p.care.done : {}; Y.happy = p => D.CARE.every(c => Y.today(p)[c.k]);
  const crop = p => D.CROPS[p.seed] && p.lv >= D.CROPS[p.seed].lv ? p.seed : Object.keys(D.CROPS)[0];
  // what the big button does here: { name, go to x z, run }
  const JOB = { pick: 'เก็บ', dig: 'ขุด', sow: 'หยอด', water: 'รดน้ำ' }, ORDER = Object.keys(JOB);
  function spot() {
    const p = S().p, G = M.plots; if (p.x > G.x - 70 && p.x < G.x + 3 * G.dx + 10) {
      if (p.lv < G.lv) return { name: `เลเวล ${G.lv}`, off: 1 };
      const L = p.plots.map((q, i) => [Rules.plotJob(q, Date.now()), i, plotAt(i)]).filter(a => a[0]).sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]) || Math.hypot(a[2].x - p.x, a[2].z - p.z) - Math.hypot(b[2].x - p.x, b[2].z - p.z))[0];
      if (!L) return { name: 'รอโต', off: 1, plot: 1 }; const [k, i, at] = L; return { name: JOB[k], plot: 1, at: i, x: at.x - 34, z: at.z + 2, run: () => tend(k, i) };
    }
    const s = M.spots.find(s => Math.abs(s.x - p.x) < 52); return s && { name: s.act, k: s.k, run: () => enter(s.k) };
  }
  function enter(k) { if (k === 'out') return Game.begin(); if (k === 'hut') return Game.swap(); Home.show(k); }
  function tend(k, i) {
    const p = S().p, c = crop(p); if (k === 'sow' && p.coins < D.CROPS[c].seed) return Game.say(p.x, p.z - 104, 'เบี้ยไม่พอซื้อเมล็ด', { ms: 900 });
    p.dir = 1; work = { k, i, c, left: { dig: 780, sow: 800, water: 1100, pick: 620 }[k] }; Game.act(p, k); Sound.play(k === 'dig' ? 'heavy' : k === 'water' ? 'roll' : 'part');
  }
  function done(w) {
    const p = S().p, at = plotAt(w.i), now = Date.now(); if (w.k === 'dig') p.plots[w.i] = {}; else if (w.k === 'sow') { p.coins -= D.CROPS[w.c].seed; p.plots[w.i] = { c: w.c, g: 0, at: now, wet: 0 }; }
    else if (w.k === 'water') Rules.water(p.plots[w.i], now); else { const c = p.plots[w.i].c, n = D.CROPS[c].n; p.plots[w.i] = {}; p.box[c] = (p.box[c] || 0) + n; Rules.grow(p, Rules.exp(p.lv)); Sound.play('up'); Game.say(at.x, at.z - 50, `${c} +${n} เข้าหีบ`, { ms: 1300, c: '#ffd23f' }); }
    Game.keep();
  }
  // ---- the pet: four small things a day; all four = quicker skill in the fight that day
  Y.care = k => {
    const { p, pet } = S(), c = D.CARE.find(c => c.k === k), T = Y.today(p); if (T[k]) return; if (c.cost && p.coins < c.cost) return Game.say(p.x, p.z - 104, 'เบี้ยไม่พอ', { ms: 800 });
    p.coins -= c.cost || 0; p.care = { day: day(), done: { ...T, [k]: 1 } }; p.heart = { ...p.heart, [pet.k]: (p.heart?.[pet.k] || 0) + 1 }; pet.care = 2300; pet.x = clamp(p.x + 50, 30, M.length - 40); pet.z = p.z + 2; pet.dir = -1; p.dir = 1; Game.act(pet, k); if (k === 'love') Game.act(p, 'pet'); Sound.play(pet.k); go = null;
    Game.say(pet.x, pet.z - 62, Y.happy(p) ? 'อารมณ์ดีสุดๆ! วันนี้ท่าพร้อมเร็วขึ้น' : c.say, { ms: 1700, c: '#ffd23f' }); Game.keep(); side();
  };
  function side() {      // the row above the bar: seeds beside the garden, or the pet's four wishes
    const p = S().p, s = spot(), T = Y.today(p), h = care ? D.CARE.map(c => `<button data-care="${c.k}" ${T[c.k] ? 'disabled' : ''}>${Game.pic(c.pic)}<span>${c.name}<small>${T[c.k] ? 'วันนี้ทำแล้ว' : c.cost ? c.cost + ' เบี้ย' : 'ฟรี'}</small></span></button>`).join('')
      : s?.plot ? Object.entries(D.CROPS).map(([k, c]) => `<button data-seed="${k}" class="${crop(p) === k ? 'in' : ''}" ${p.lv < c.lv ? 'disabled' : ''}>${Game.icon(k)}<span>${k} ${c.seed}<small>${p.lv < c.lv ? 'เลเวล ' + c.lv : short(c.min) + ' ได้ ' + c.n}</small></span></button>`).join('') : '';
    const e = $('side'); if (e.was !== h) e.innerHTML = e.was = h; e.hidden = !h;
  }
  Y.label = () => { const p = S().p, s = spot(); return work ? JOB[work.k] : p.hold ? 'กิน' : s ? s.name : ''; };
  Y.off = () => { const s = spot(); return !S().p.hold && (!s || s.off); };
  Y.enter = () => { go = work = null; care = 0; t = 0; const p = S().p; p.plots ||= Array(M.plots.n).fill(null); side(); };
  Y.leave = () => { $('side').hidden = true; go = work = null; };
  Y.step = dt => {
    const { p, pet } = S(); t += dt; p.t += dt; if (pet.care > 0) pet.care -= dt;
    if (work) { if ((work.left -= dt) <= 0) { const w = work; work = null; done(w); Game.act(p, 'stand'); if (In.hit) { const s = spot(); if (s?.plot && s.run) go = s; } } side(); return; }
    if (In.tap('pet')) { care = !care; Sound.play('part'); } for (const k of ['roll', 'spin', 'lunge']) In.tap(k);
    if (p.act === 'eat' || p.act === 'drink' || p.act === 'pet') { if (p.t < (p.act === 'pet' ? 1700 : Art.time(p.who, p.act))) return; Game.act(p, 'stand'); }
    if (In.tap('hit')) { if (p.hold) { const k = p.hold; if (Game.use(k)) { Game.act(p, Rules.thing(k).kind === 'med' ? 'drink' : 'eat'); return; } } else { const s = spot(); if (s?.run) { care = 0; if (s.x) go = s; else return s.run(); } } }
    if (p.want) { const k = p.want.k; p.want = null; if (Game.use(k)) { Game.act(p, Rules.thing(k).kind === 'med' ? 'drink' : 'eat'); return; } }
    let x = In.x, y = In.y; if (Math.hypot(x, y) > .15) { go = null; care = 0; }
    else if (go) { const dx = go.x - p.x, dz = go.z - p.z, d = Math.hypot(dx, dz); if (d < 5) { const g = go; go = null; side(); if (g.run) return g.run(); } else { x = dx / d; y = dz / d / .62; const m = Math.max(1, Math.hypot(x, y)); x /= m; y /= m; } }
    if (Math.hypot(x, y) > .15) { p.x = clamp(p.x + x * D.HERO.speed * dt / 1000, 34, M.length - 34); p.z = clamp(p.z + y * D.HERO.speed * .62 * dt / 1000, ...D.GROUND); if (Math.abs(x) > .15) p.dir = Math.sign(x); Game.act(p, 'run', 1); p.rest = 0; } else { p.rest = (p.rest || 0) + dt; Game.act(p, p.rest > 2500 && p.rest % 5000 < 1540 ? 'blink' : 'stand', 1); }
    side();
  };
  // a tap on the picture: walk there, and do what stands there
  Y.tap = (x, z) => { const s = M.spots.find(s => Math.abs(s.x - x) < 58 && z > 130); care = 0; if (s) go = { x: s.x, z: clamp(s.z + 16, ...D.GROUND), run: () => enter(s.k) }; else { const i = [...Array(M.plots.n).keys()].find(i => Math.hypot(plotAt(i).x - x, plotAt(i).z - z) < 36), k = i !== undefined && S().p.lv >= M.plots.lv && Rules.plotJob(S().p.plots[i], Date.now()); go = i === undefined ? { x: clamp(x, 40, M.length - 40), z: clamp(z, ...D.GROUND) } : { x: plotAt(i).x - 34, z: plotAt(i).z + 2, run: k ? () => tend(k, i) : null }; } };
  // ---- drawing
  function soil(g, i) {
    const q = S().p.plots[i], { x, z } = plotAt(i); g.lineWidth = 2.5; g.strokeStyle = Art.INK; g.fillStyle = !q ? 'rgba(120,150,60,.55)' : q.wet ? '#6b4128' : '#a06a3c'; g.beginPath(); g.ellipse(x, z, 34, 13, 0, 0, 7); g.fill(); if (!q) g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
    if (q) { g.strokeStyle = q.wet ? '#4a2a1a' : '#7d4d29'; g.lineWidth = 2; for (const s of [-5, 0, 5]) { g.beginPath(); g.moveTo(x - 25 + Math.abs(s), z + s); g.quadraticCurveTo(x, z + s + 3, x + 25 - Math.abs(s), z + s); g.stroke(); } }
  }
  function plant(g, i) {
    const q = S().p.plots[i]; if (!q?.c) return; const { x, z } = plotAt(i), c = D.CROPS[q.c], k = Math.min(1, Rules.grown(q, Date.now()) / (c.min * 60000)), sway = Math.sin(t / 500 + i) * .03;
    if (k < .34) for (const s of [-14, 0, 14]) { g.strokeStyle = Art.INK; g.fillStyle = '#7cc24a'; g.lineWidth = 2; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x + s, z); g.quadraticCurveTo(x + s + d * 9, z - 5 - k * 16, x + s + d * 8, z - 11 - k * 20); g.quadraticCurveTo(x + s + d, z - 9 - k * 12, x + s, z); g.fill(); g.stroke(); } }
    else if (q.c === 'ข้าว') Art.prop(g, 5, x, z + 4, .16 + k * .16, 1, sway * 20); else Art.prop(g, 12, x, z + 4, .14 + k * .14, 1, sway * 20);
    if (k === 1) { if (q.c !== 'ข้าว') for (const s of [-12, 11]) Art.pic(g, 'items', Rules.thing(q.c).pic, x + s, z - 24 - (s > 0 ? 8 : 0), 24); Art.pic(g, 'fx', 20 + Math.floor(t / 150 + i) % 4, x + 14, z - 44, 26); }
    else if (!q.wet) Art.pic(g, 'items', 37, x, z - 54 - Math.abs(Math.sin(t / 300)) * 4, 26); else Game.text(short(left(q)), x, z - 48, 12, '#fff');
  }
  Y.ground = g => { for (let i = 0; i < M.plots.n; i++) soil(g, i); };
  Y.list = g => {
    const { p, pet } = S(), here = spot(), L = M.spots.map(s => [s.z, () => { for (const [k, i, dx, dy, size] of s.pics) k === 'prop' ? Art.prop(g, i, s.x + dx, s.z + dy, size) : Art.pic(g, 'items', i, s.x + dx, s.z + dy, size); const on = here?.k === s.k; Game.text(s.name, s.x, s.top - (on ? Math.abs(Math.sin(t / 260)) * 5 : 0), on ? 18 : 14, on ? '#ffd23f' : '#fff'); if (s.k === 'make' && Game.ready()) Art.pic(g, 'fx', 30, s.x + 34, s.top - 18, 26); }]);
    for (let i = 0; i < M.plots.n; i++) L.push([plotAt(i).z, () => plant(g, i)]);
    const w = !Y.happy(p) && !(pet.care > 0) && D.CARE.find(c => !Y.today(p)[c.k]);
    if (w) L.push([999, () => { const x = pet.x + 20, y = pet.z - 72 + Math.sin(t / 400) * 2; g.fillStyle = '#fff'; g.strokeStyle = Art.INK; g.lineWidth = 2.5; for (const [a, b, r] of [[-12, 25, 4], [0, 0, 18]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); g.stroke(); } Art.pic(g, 'items', w.pic, x, y, 26); }]);
    const G = M.plots; L.push([0, () => Game.text(p.lv < G.lv ? `แปลงผัก เลเวล ${G.lv}` : 'แปลงผัก', G.x + G.dx + 8, 226, here?.plot ? 18 : 14, here?.plot ? '#ffd23f' : '#fff')]); return L;
  };
  Y.start = () => { $('side').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; Sound.wake(); if (b.dataset.seed) { S().p.seed = b.dataset.seed; Sound.play('part'); Game.keep(); } else Y.care(b.dataset.care); side(); }; };
  return Y;
})();
