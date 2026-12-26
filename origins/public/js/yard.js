// The yard at home: walk up to a thing, press the big button. The house built piece by piece, the garden, the little one, the pet's day.
// Numbers in data.js (YARD, CROPS, CARE), rules in rules.js, the windows in home.js.
const Yard = (() => {
  const $ = i => document.getElementById(i), M = D.YARD, Y = { M }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let go = null, work = null, care = 0, t = 0, hits = 0, lotOf = '';
  const S = () => Game.s, day = () => new Date().toLocaleDateString('en-CA'), plotAt = i => ({ x: M.plots.x + (i / 3 | 0) * M.plots.dx + i % 3 * 12, z: M.plots.z + i % 3 * M.plots.dz }), cols = () => S().p.plots.length / 3;
  const left = q => Math.ceil(Rules.growLeft(q, Date.now()) / 60000), short = m => m > 60 ? `${Math.ceil(m / 60)} ชม.` : `${m} นาที`;
  Y.today = p => p.care?.day === day() ? p.care.done : {}; Y.happy = p => D.CARE.every(c => Y.today(p)[c.k]);
  const crop = p => D.CROPS[p.seed] && p.lv >= D.CROPS[p.seed].lv ? p.seed : Object.keys(D.CROPS)[0];
  // what the big button does here: { name, go to x z, run }
  const JOB = { pick: 'เก็บ', dig: 'ขุด', sow: 'หยอด', water: 'รดน้ำ' }, ORDER = Object.keys(JOB);
  function spot() {
    const p = S().p, G = M.plots; if (p.x > G.x - 70 && p.x < G.x + cols() * G.dx + 10) {
      if (p.lv < G.lv) return { name: `เลเวล ${G.lv}`, off: 1 };
      const L = p.plots.map((q, i) => [Rules.plotJob(q, Date.now()), i, plotAt(i)]).filter(a => a[0]).sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]) || Math.hypot(a[2].x - p.x, a[2].z - p.z) - Math.hypot(b[2].x - p.x, b[2].z - p.z))[0];
      if (!L) return { name: 'รอโต', off: 1, plot: 1 }; const [k, i, at] = L; return { name: JOB[k], plot: 1, at: i, x: at.x - 34, z: at.z + 2, run: () => tend(k, i) };
    }
    const l = M.lots.find(l => Math.abs(l.x - p.x) < 84); if (l) return lot(l);
    const s = spots().find(s => Math.abs(s.x - p.x) < 52); return s && { name: s.act, k: s.k, run: () => enter(s.k) };
  }
  const spots = () => M.spots.filter(s => !s.until || !Rules.built(S().p.house, s.until)), stores = () => [S().p.got, S().p.box], fed = b => b?.last === day();
  // a building: the next piece while it is unfinished, what it is for once it stands
  function lot(l) {
    const p = S().p, n = p.house[l.k] || 0, at = { lot: l, x: l.x - 34, z: l.z + 20 }; if (n < 4) { const no = Rules.lacks(l.need[n], ...stores()); return { ...at, name: no.length ? 'ของไม่พอ' : lotOf === l.k && hits ? `ตอก ${hits}/${D.HITS}` : 'สร้าง', off: no.length > 0, run: no.length ? null : () => knock(l) }; }
    if (l.k === 'room') return { ...at, name: l.act, run: rest }; if (l.k !== 'pet') return { lot: l, name: l.act, run: () => enter(l.k === 'kitchen' ? 'cook' : 'make') };
    const b = p.baby; return !b ? { ...at, name: 'เลือกก่อน', off: 1 } : b.days < D.BABY.days ? { ...at, name: fed(b) ? 'พรุ่งนี้มาใหม่' : `ป้อนนม ${D.BABY.milk}`, off: fed(b), run: fed(b) ? null : feed } : { ...at, name: fed(b) ? 'พรุ่งนี้มาใหม่' : 'รับของฝาก', off: fed(b), run: fed(b) ? null : gift };
  }
  function knock(l) { const p = S().p; if (lotOf !== l.k) { lotOf = l.k; hits = 0; } p.dir = 1; work = { k: 'hammer', l, left: 360 }; Game.act(p, 'hammer'); }
  function nailed(l) {
    const p = S().p, n = p.house[l.k] || 0; Sound.play('heavy'); Game.puff(l.x + 20, l.z + 6); if (++hits < D.HITS) return; hits = 0; if (!Rules.make(l.need[n], p.box, p.got)) return;
    p.house[l.k] = n + 1; Rules.grow(p, Rules.exp(p.lv) * 2); Game.boom(l.x, l.z - 60); Sound.play('up'); const all = n + 1 === 4; Game.say(l.x, l.z - (all ? 150 : 84), all ? `${l.name}เสร็จแล้ว!` : `${D.PIECE[n]}เสร็จแล้ว!`, { ms: all ? 2600 : 1300, big: 1, c: '#ffd23f' });
    if (all) { Game.say(l.x, l.z - 122, l.gives, { ms: 2600 }); if (l.room) { Game.say(l.x, l.z - 98, 'หีบ +20 ช่อง · แปลงผัก +3', { ms: 2600 }); more(); } } Game.keep();
  }
  const more = () => { const p = S().p; p.plots ||= []; while (p.plots.length < Rules.plots(p.house)) p.plots.push(null); };
  function rest() { const p = S().p; work = { k: 'sleep', left: 2400 }; Game.act(p, 'sleep'); Sound.play('part'); Game.say(p.x, p.z - 60, 'Zzz...', { ms: 2000 }); }
  function feed() { const p = S().p, b = p.baby; if (p.coins < D.BABY.milk) return Game.say(p.x, p.z - 104, 'เบี้ยไม่พอ', { ms: 800 }); p.coins -= D.BABY.milk; b.last = day(); b.days++; b.eat = 2600; const K = D.BABY.kinds[b.k]; Sound.play(K.big); Game.say(p.x + 40, p.z - 100, b.days < D.BABY.days ? `โตขึ้นอีกนิด ${b.days}/${D.BABY.days}` : 'โตเต็มวัยแล้ว!', { ms: 1800, c: '#ffd23f', big: b.days >= D.BABY.days }); Art.who(K.big).catch(() => 0); Game.keep(); }
  function gift() { const p = S().p, B = D.BABY, k = B.gift[Math.random() * B.gift.length | 0]; p.baby.last = day(); p.box[k] = (p.box[k] || 0) + B.n; Sound.play('up'); Game.say(p.x + 40, p.z - 100, `หา${k}มาให้ +${B.n}`, { ms: 1800, c: '#ffd23f' }); Game.keep(); }
  function enter(k) { if (k === 'out') return Game.begin(); Home.show(k); }
  function tend(k, i) {
    const p = S().p, c = crop(p); if (k === 'sow' && p.coins < D.CROPS[c].seed) return Game.say(p.x, p.z - 104, 'เบี้ยไม่พอซื้อเมล็ด', { ms: 900 });
    p.dir = 1; work = { k, i, c, left: { dig: 780, sow: 800, water: 1100, pick: 620 }[k] }; Game.act(p, k); Sound.play(k === 'dig' ? 'heavy' : k === 'water' ? 'roll' : 'part');
  }
  function done(w) {
    if (w.k === 'hammer') return nailed(w.l); if (w.k === 'sleep') { const p = S().p; p.buff['พัก'] = { k: 'พักผ่อน', left: D.REST.min * 60000 }; p.hp = Game.life(); Sound.play('heal'); Game.say(p.x, p.z - 104, `สดชื่น! เลือด +${D.REST.life} นาน ${D.REST.min} นาที`, { ms: 1800, c: '#ffd23f' }); return Game.keep(); }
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
  function about(l) {      // beside a building: what the next piece needs, one tap buys the rest
    const p = S().p, n = p.house[l.k] || 0, swap = l.k === 'room' ? '<button data-do="swap">เปลี่ยนตัวเอก<small>หรือคู่หู</small></button>' : ''; if (n >= 4) { const b = p.baby; return swap + (l.k !== 'pet' ? '' : !b ? Object.entries(D.BABY.kinds).map(([k, c]) => `<button data-baby="${k}">${c.name}<small>รับมาเลี้ยง</small></button>`).join('') : `<div class="card"><b>${D.BABY.kinds[b.k].name}${b.days < D.BABY.days ? ` โต ${b.days}/${D.BABY.days}` : 'โตแล้ว'}</b><small>${b.days < D.BABY.days ? 'ป้อนนมวันละครั้ง ลืมก็ไม่เป็นไร' : 'หาของมาฝากวันละครั้ง'}</small></div>`); }
    const no = Rules.lacks(l.need[n], ...stores()), c = Rules.priceOf(no); return `<div class="card"><b>${l.name}: ${D.PIECE[n]} ${n + 1}/4</b><span class="need">${Game.needHtml(l.need[n])}</span><small>ครบแล้ว${l.gives}</small></div>${no.length ? `<button data-do="fill" class="y" ${p.coins < c ? 'disabled' : ''}>${p.coins < c ? 'เบี้ยไม่พอ' : 'ซื้อที่ขาด'}<small>${c} เบี้ย</small></button>` : ''}${swap}`;
  }
  function side() {      // the row above the bar: seeds beside the garden, or the pet's four wishes
    const p = S().p, s = spot(), T = Y.today(p), h = care ? D.CARE.map(c => `<button data-care="${c.k}" ${T[c.k] ? 'disabled' : ''}>${Game.pic(c.pic)}<span>${c.name}<small>${T[c.k] ? 'วันนี้ทำแล้ว' : c.cost ? c.cost + ' เบี้ย' : 'ฟรี'}</small></span></button>`).join('')
      : s?.lot ? about(s.lot) : s?.plot ? Object.entries(D.CROPS).map(([k, c]) => `<button data-seed="${k}" class="${crop(p) === k ? 'in' : ''}" ${p.lv < c.lv ? 'disabled' : ''}>${Game.icon(k)}<span>${k} ${c.seed}<small>${p.lv < c.lv ? 'เลเวล ' + c.lv : short(c.min) + ' ได้ ' + c.n}</small></span></button>`).join('') : '';
    const e = $('side'); if (e.was !== h) e.innerHTML = e.was = h; e.hidden = !h;
  }
  Y.label = () => { const p = S().p, s = spot(); return work ? JOB[work.k] || (work.k === 'hammer' ? `ตอก ${hits}/${D.HITS}` : 'Zzz') : p.hold ? 'กิน' : s ? s.name : ''; };
  Y.off = () => { const s = spot(); return !S().p.hold && (!s || s.off); };
  Y.enter = () => { go = work = null; care = 0; t = 0; const p = S().p; more(); hits = 0; if (p.baby) { Art.who(p.baby.k).catch(() => 0); if (p.baby.days >= D.BABY.days) Art.who(D.BABY.kinds[p.baby.k].big).catch(() => 0); } side(); };
  Y.leave = () => { $('side').hidden = true; go = work = null; };
  Y.step = dt => {
    const { p, pet } = S(); t += dt; p.t += dt; if (pet.care > 0) pet.care -= dt; if (p.baby?.eat > 0) p.baby.eat -= dt; if (lotOf && spot()?.lot?.k !== lotOf) { lotOf = ''; hits = 0; }
    if (work) { if ((work.left -= dt) <= 0) { const w = work; work = null; done(w); Game.act(p, 'stand'); if (In.hit) { const s = spot(); if ((s?.plot || w.k === 'hammer' && s?.lot && !Rules.built(p.house, s.lot.k)) && s.run) go = s; } } side(); return; }
    if (In.tap('pet')) { care = !care; Sound.play('part'); } for (const k of ['roll', 'spin', 'lunge']) In.tap(k);
    if (p.act === 'eat' || p.act === 'drink' || p.act === 'pet') { if (p.t < (p.act === 'pet' ? 1700 : Art.time(p.who, p.act))) return; Game.act(p, 'stand'); }
    if (In.tap('hit')) { if (p.hold) { const k = p.hold; if (Game.use(k)) { Game.act(p, Rules.thing(k).kind === 'med' ? 'drink' : 'eat'); return; } } else { const s = spot(); if (s?.run) { care = 0; if (s.x) go = s; else return s.run(); } } }
    if (p.want) { const k = p.want.k; p.want = null; if (Game.use(k)) { Game.act(p, Rules.thing(k).kind === 'med' ? 'drink' : 'eat'); return; } }
    let x = In.x, y = In.y; if (Math.hypot(x, y) > .15) { go = null; care = 0; }
    else if (go) { const dx = go.x - p.x, dz = go.z - p.z, d = Math.hypot(dx, dz); if (d < 5) { const g = go; go = null; side(); if (g.run) return g.run(); } else { x = dx / d; y = dz / d / .62; const m = Math.max(1, Math.hypot(x, y)); x /= m; y /= m; } }
    if (Math.hypot(x, y) > .15) { p.x = clamp(p.x + x * M.speed * dt / 1000, 34, M.length - 34); p.z = clamp(p.z + y * M.speed * .62 * dt / 1000, ...D.GROUND); if (Math.abs(x) > .15) p.dir = Math.sign(x); Game.act(p, 'run', 1); p.rest = 0; } else { p.rest = (p.rest || 0) + dt; Game.act(p, p.rest > 2500 && p.rest % 5000 < 1540 ? 'blink' : 'stand', 1); }
    side();
  };
  // a tap on the picture: walk there, and do what stands there
  Y.tap = (x, z) => { const s = spots().find(s => Math.abs(s.x - x) < 58 && z > 130), l = M.lots.find(l => Math.abs(l.x - x) < 90 && z > 90 && z < l.z + 12); care = 0; if (l) go = { x: l.x - 34, z: l.z + 20, run: Rules.built(S().p.house, l.k) && l.k !== 'pet' && l.k !== 'room' ? () => lot(l).run() : null }; else if (s) go = { x: s.x, z: clamp(s.z + 16, ...D.GROUND), run: () => enter(s.k) }; else { const i = [...S().p.plots.keys()].find(i => Math.hypot(plotAt(i).x - x, (plotAt(i).z - z) * 1.8) < 36), k = i !== undefined && S().p.lv >= M.plots.lv && Rules.plotJob(S().p.plots[i], Date.now()); go = i === undefined ? { x: clamp(x, 40, M.length - 40), z: clamp(z, ...D.GROUND) } : { x: plotAt(i).x - 34, z: plotAt(i).z + 2, run: k ? () => tend(k, i) : null }; } };
  // ---- drawing
  function soil(g, i) {
    const q = S().p.plots[i], { x, z } = plotAt(i); g.lineWidth = 2.5; g.strokeStyle = Art.INK; g.fillStyle = !q ? 'rgba(120,150,60,.55)' : q.wet ? '#6b4128' : '#a06a3c'; g.beginPath(); g.ellipse(x, z, 34, 10.5, 0, 0, 7); g.fill(); if (!q) g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
    if (q) { g.strokeStyle = q.wet ? '#4a2a1a' : '#7d4d29'; g.lineWidth = 2; for (const s of [-4, 0, 4]) { g.beginPath(); g.moveTo(x - 25 + Math.abs(s), z + s); g.quadraticCurveTo(x, z + s + 3, x + 25 - Math.abs(s), z + s); g.stroke(); } }
  }
  function plant(g, i) {
    const q = S().p.plots[i]; if (!q?.c) return; const { x, z } = plotAt(i), c = D.CROPS[q.c], k = Math.min(1, Rules.grown(q, Date.now()) / (c.min * 60000)), sway = Math.sin(t / 500 + i) * .03;
    Art.crop(g, c.row, k === 1 ? 3 : k * 3 | 0, x, z + 4, .5, sway); if (k === 1) Art.pic(g, 'fx', 20 + Math.floor(t / 150 + i) % 4, x + 16, z - 48, 26);
    else if (!q.wet) Art.pic(g, 'items', 37, x, z - 54 - Math.abs(Math.sin(t / 300)) * 4, 26); else Game.text(short(left(q)), x, z - 48, 12, '#fff');
  }
  Y.ground = g => { for (const i of S().p.plots.keys()) soil(g, i); };
  Y.list = g => {
    const { p, pet } = S(), here = spot(), L = spots().map(s => [s.z, () => { for (const [k, i, dx, dy, size] of s.pics) k === 'prop' ? Art.prop(g, i, s.x + dx, s.z + dy, size) : Art.pic(g, 'items', i, s.x + dx, s.z + dy, size); const on = here?.k === s.k; Game.text(s.name, s.x, s.top - (on ? Math.abs(Math.sin(t / 260)) * 5 : 0), on ? 18 : 14, on ? '#ffd23f' : '#fff'); if (s.k === 'make' && Game.ready()) Art.pic(g, 'fx', 30, s.x + 34, s.top - 18, 26); }]);
    for (const i of p.plots.keys()) L.push([plotAt(i).z, () => plant(g, i)]);
    for (const l of M.lots) L.push([l.z, () => { const n = p.house[l.k] || 0, on = here?.lot === l; if (n < 4) { g.globalAlpha = on ? .34 + Math.sin(t / 300) * .08 : .22; Art.build(g, l.row, n, l.x, l.z + 4, l.k2); g.globalAlpha = 1; } if (n) Art.build(g, l.row, n - 1, l.x, l.z + 4, l.k2); if (!on || n >= 4 && l.k !== 'room') Game.text(n < 4 ? `${l.name} ${n}/4` : l.name, l.x, l.top, on ? 18 : 14, on ? '#ffd23f' : '#fff'); }]);
    const b = p.baby, H = M.lots.find(l => l.k === 'pet'); if (b && Rules.built(p.house, 'pet')) { const big = b.days >= D.BABY.days && !(b.eat > 0), n = big ? D.BABY.kinds[b.k].big : b.k; if (Art.has(n)) L.push([H.z + 12, () => Art.draw(g, n, b.eat > 0 ? 'eat' : (t / 7000 | 0) % 3 === 2 ? 'sleep' : big ? 'tail' : 'stand', t, H.x + 62, H.z + 12, -1)]); }
    const w = !Y.happy(p) && !(pet.care > 0) && D.CARE.find(c => !Y.today(p)[c.k]);
    if (w) L.push([999, () => { const x = pet.x + 20, y = pet.z - 72 + Math.sin(t / 400) * 2; g.fillStyle = '#fff'; g.strokeStyle = Art.INK; g.lineWidth = 2.5; for (const [a, b, r] of [[-12, 25, 4], [0, 0, 18]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); g.stroke(); } Art.pic(g, 'items', w.pic, x, y, 26); }]);
    const G = M.plots; L.push([0, () => Game.text(p.lv < G.lv ? `แปลงผัก เลเวล ${G.lv}` : 'แปลงผัก', G.x + (cols() - 1) * G.dx / 2 + 10, 214, here?.plot ? 18 : 14, here?.plot ? '#ffd23f' : '#fff')]); return L;
  };
  Y.start = () => { $('side').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; Sound.wake(); if (b.dataset.seed) { S().p.seed = b.dataset.seed; Sound.play('part'); Game.keep(); } else if (b.dataset.care) Y.care(b.dataset.care); else if (b.dataset.baby) { S().p.baby = { k: b.dataset.baby, days: 0 }; Art.who(b.dataset.baby).catch(() => 0); Sound.play('up'); Game.keep(); } else if (b.dataset.do === 'swap') Game.swap(); else { const p = S().p, l = spot()?.lot, no = l && Rules.lacks(l.need[p.house[l.k] || 0], ...stores()), c = no && Rules.priceOf(no); if (no?.length && p.coins >= c) { p.coins -= c; for (const [k, n] of no) p.box[k] = (p.box[k] || 0) + n; Sound.play('coin'); Game.keep(); } } side(); }; };
  return Y;
})();
