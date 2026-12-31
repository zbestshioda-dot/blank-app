'use strict';
// 🐾 pets following owners + 🍳 cooking battle view (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- pets: a pet follows its owner along the owner's own trail (so it never walks through walls), hops while it trots,
// hops by itself now and then, and hops + sends hearts when you tap it
const PETST = new Map();
const petDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// the animals living in a pet shop: they stay put, breathe, hop now and then, and hop for a tap
const SHOP_PETS = { r_pet1: [['shiba', 3.4, 5.2], ['tabby', 10.6, 5.3], ['rabbit', 5.2, 7.6], ['hamster', 8.8, 7.6], ['poodle', 7, 6.4], ['duck', 2.4, 8], ['chick', 11.7, 8], ['corgi', 4.6, 4.7]],
  r_pet2: [['golden', 3.4, 5.2], ['whitecat', 10.6, 5.3], ['lop', 5.2, 7.6], ['guinea', 8.8, 7.6], ['pom', 7, 6.4], ['hedgehog', 2.4, 8], ['penguin', 11.7, 8], ['husky', 9.6, 4.7]] };
const SHOPPETS = new Map();
function shopPets(room) {
  let a = SHOPPETS.get(room.id);
  if (!a) {
    a = (SHOP_PETS[room.id] || []).map(([id, dx, dy], i) => ({ id, x: room.x + dx, y: room.y + dy, view: 'down', flip: false, phase: 0, moving: false, hop: 0, big: 1, hopDur: 420, idleAt: performance.now() + 400 + i * 700, shop: 1 }));
    SHOPPETS.set(room.id, a);
  }
  const now0 = performance.now();
  for (const q of a) if (now0 > q.idleAt) { q.idleAt = now0 + 2200 + Math.random() * 4500; petPlay(q, false); q.big = .7 + Math.random() * .6; if (Math.random() < .5) q.flip = !q.flip; }
  return a;
}
const PET_VOICE = { shiba: 'dog', golden: 'bigdog', corgi: 'dog', pug: 'dog', husky: 'bigdog', dalmatian: 'bigdog', poodle: 'dog', pom: 'dog', chihuahua: 'dog', tabby: 'cat', blackcat: 'cat', whitecat: 'cat', siamese: 'cat', calico: 'cat', britcat: 'cat', oddeye: 'cat',
  chick: 'bird', duck: 'duck', penguin: 'duck', rabbit: 'squeak', lop: 'squeak', hamster: 'squeak', guinea: 'squeak', hedgehog: 'squeak', squirrel: 'squeak', fox: 'dog', redpanda: 'squeak', panda: 'low', capybara: 'low', turtle: 'low', dragon: 'roar', unicorn: 'magic',
  starpanda: 'squeak', nebulapanda: 'squeak', moonpanda: 'low', galaxypanda: 'low', crystalfox: 'dog', featherfox: 'dog', holopeng: 'duck', opalpeng: 'duck', runeturtle: 'low', jadeturtle: 'low', goldcapy: 'low', gemcapy: 'low', skydragon: 'roar', icedragon: 'roar', starunicorn: 'magic', rainbowunicorn: 'magic' ,
  doberman: 'bigdog', samoyed: 'bigdog', frenchie: 'dog', beagle: 'dog', bangkaew: 'dog', mainecoon: 'cat', sphynx: 'cat', scotfold: 'cat', korat: 'cat', khaomanee: 'cat', babyele: 'low', buffalo: 'low', piglet: 'squeak', goat: 'squeak', luckygoat: 'squeak', lamb: 'squeak', rooster: 'bird',
  koala: 'squeak', sloth: 'low', raccoon: 'squeak', otter: 'squeak', tigercub: 'roar', lioncub: 'roar', fawn: 'squeak', tanuki: 'squeak', parrot: 'bird', snowowl: 'bird', flamingo: 'duck', seal: 'squeak', axolotl: 'squeak', frog: 'low', croc: 'low', chameleon: 'squeak',
  phoenix: 'magic', griffin: 'roar', kitsune: 'magic', slime: 'squeak', cloudsheep: 'magic', ghostcat: 'magic', mushpup: 'dog', kirin: 'magic', pumpcat: 'cat', snowpup: 'dog', waterele: 'low', kratong: 'low', sakurabun: 'squeak', luckycat: 'cat', candycorn: 'magic', liondance: 'roar',
  mechacat: 'cat', cyberfox: 'dog', ufo: 'magic', golem: 'low', lavasala: 'roar', thunderwolf: 'bigdog', diamondham: 'squeak', shadowcat: 'cat' };
// ---- cooking battle: what each station holds, the timers, what is in your hands, and the big button's hint
let ckLive = null;
const OPN = { chop: ['🔪', 'สับ'], fry: ['🍳', 'ผัด'], boil: ['🍲', 'ต้ม'], grill: ['🔥', 'ย่าง'] };
const AT_ST = { board: 'k_board', pan: 'k_pan', pot: 'k_pot', grill: 'k_grill', plate: 'k_plate', pantry: 'k_pantry' };
const cookSteps = r => '<span class="keepEmo">' + Object.keys(r.in).map(i => `${(G.items[i] || G.any[i]).icon}${(r.ops?.[i] || []).map(o => OPN[o][0]).join('')}`).join(' + ') + ' → 🍽️</span>';   // keepEmo: the steps are pictures only (noemoji.js would blank them)
function cookState(cp) {                      // 0..1 progress, and whether it is ready / ruined
  const c = me.cook; if (!c) return {};
  const op = cp.ops[cp.k], now0 = Date.now() + clockOff;
  if (cp.at === 'pot' || cp.at === 'grill') { const el = (now0 - cp.t) / 1000, need = G.cook[op], win = G.cook.window[op]; return { p: Math.min(1, el / need), ready: el >= need && el < need + win, burnt: cp.burnt || el >= need + win, warn: el >= need ? (el - need) / win : 0 }; }
  if (cp.at === 'board' || cp.at === 'pan') { const i = c.comps.indexOf(cp), pr = ckLive?.prog?.[i] ?? cp.prog; return { p: cp.ready ? 1 : Math.min(1, pr / G.cook[op]), ready: cp.ready }; }
  return {};
}
function drawCook(X, Y, t) {
  const c = me.cook; if (!c) return;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const by = {};
  c.comps.forEach(cp => { if (AT_ST[cp.at] && cp.at !== 'pantry') (by[cp.at] = by[cp.at] || []).push(cp); });
  for (const [at, list] of Object.entries(by)) {
    const st = STN(AT_ST[at]); if (!st) continue;
    list.forEach((cp, j) => {
      const px = (st.x + (j - (list.length - 1) / 2) * .7) * TS + X, py = (st.y - 1.25) * TS + Y, s0 = cookState(cp);
      if (at === 'plate') { ctx.font = `${Math.round(TS * .42)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(G.items[cp.ing].icon, px, py + TS * .35); return; }
      const col = s0.burnt ? '#5a3a2a' : s0.ready ? ((t / 200 | 0) % 2 ? '#7fe08a' : '#c9ffd0') : s0.warn ? '#ff8a3a' : '#ffd34d';
      ctx.fillStyle = 'rgba(20,16,12,.75)'; ctx.beginPath(); ctx.arc(px, py, TS * .36, 0, 7); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, py, TS * .36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (s0.burnt ? 1 : s0.p || 0)); ctx.stroke();
      ctx.font = `${Math.round(TS * .38)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(s0.burnt ? '💀' : G.items[cp.ing].icon, px, py + 1);
      if ((at === 'pot' || at === 'grill') && !s0.burnt && Math.random() < .05) FX.burst(st.x, st.y - 1, at === 'pot' ? '#ffffff' : '#777777', 2);
      if (s0.burnt && Math.random() < .08) FX.burst(st.x, st.y - 1.2, '#444', 3);
      if (s0.ready && !s0.burnt) { ctx.font = `700 ${Math.round(TS * .24)}px 'Kodchasan',sans-serif`; ctx.fillStyle = s0.warn > .5 ? '#ff6a4a' : '#7fe08a'; ctx.fillText(s0.warn > .5 ? 'รีบยก!' : 'พร้อม!', px, py - TS * .55); }
    });
  }
  const P0 = P.get(myId);                     // what you carry: above your head
  if (P0) {
    const hx = P0.rx * TS + X + TS * .95 /* beside the head, never over the name / gang / title (bug 12 Dec) */, hy = P0.ry * TS + Y - TS * 1.05, held = typeof c.hand === 'number' && c.hand >= 0 ? c.comps[c.hand] : null;
    if (held || c.hand === 'plate') {
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(hx, hy, TS * .42, TS * .3, 0, 0, 7); ctx.fill();
      ctx.font = `${Math.round(TS * .36)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(c.hand === 'plate' ? G.items[c.rid].icon : G.items[held.ing].icon, hx, hy + 1);
      if (held) { const nx = held.ops[held.k]; ctx.font = `${Math.round(TS * .22)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(nx ? OPN[nx][0] : '🍽️', hx + TS * .36, hy - TS * .2); }
    }
  }
  ctx.restore();
}
// the big button's label at a kitchen station
function cookCue(st) {
  const c = me.cook; if (!c) return ['🍳', st.label];
  const held = typeof c.hand === 'number' && c.hand >= 0 ? c.comps[c.hand] : null, where = st.type.slice(1), nx = held?.ops[held.k];
  const AT = { board: 'chop', pan: 'fry', pot: 'boil', grill: 'grill' };
  if (st.type === 'kitchen') return c.hand === 'plate' ? ['🛎️', 'เสิร์ฟ!'] : c.plated ? ['🍽️', 'ยกจานที่โต๊ะจัดจาน'] : ['📋', 'ยังไม่เสร็จ'];
  if (where === 'pantry') return held ? ['↩️', 'วางคืน'] : c.comps.some(x => x.at === 'pantry') ? ['🧺', 'หยิบวัตถุดิบ'] : ['🧺', 'หยิบครบแล้ว'];
  if (where === 'plate') return held ? (held.k >= held.ops.length ? ['🍽️', 'วางจัดจาน'] : ['⚠️', 'ยังไม่พร้อม']) : c.plated ? ['🍽️', 'ยกจาน'] : ['🍽️', 'โต๊ะจัดจาน'];
  if (held) return AT[where] === nx ? [OPN[nx][0], `วางเพื่อ${OPN[nx][1]}`] : ['⚠️', nx ? `ต้อง${OPN[nx][1]}ที่อื่น` : 'ไปจัดจาน'];
  const here = c.comps.filter(x => x.at === where); if (!here.length) return [st.icon, st.label];
  const r = here.map(cookState); if (r.some(x => x.burnt)) return ['🗑️', 'ทิ้งของเสีย'];
  if (r.some(x => x.ready)) return ['🫴', 'ยกขึ้น'];
  return where === 'board' || where === 'pan' ? [OPN[AT[where]][0], `กำลัง${OPN[AT[where]][1]}... ยืนอยู่`] : ['⏳', 'รอสุก...'];
}
let cookSnd = 0;
function cookFx(kind) {
  if (kind === 'pick' || kind === 'drop') FX.play('pop');
  else if (kind === 'ready') { FX.play('ding'); if (navigator.vibrate) navigator.vibrate(30); }
  else if (kind === 'burnt' || kind === 'fail') FX.play('fail');
  else if (kind === 'serve' || kind === 'plated') FX.play('chime');
  else if (kind === 'pot') FX.play('splash'); else if (kind === 'grill' || kind === 'pan') FX.play('sizzle'); else if (kind === 'board') FX.play('chop');
}
// sounds while you work: chopping knocks at the board, sizzling at the pan
setInterval(() => {
  const c = me?.cook, P0 = P.get(myId); if (!c || !P0 || roomOf(P0.x, P0.y)?.rk !== 'kitchen') return;
  for (const cp of c.comps) if ((cp.at === 'board' || cp.at === 'pan') && !cp.ready) { const st = STN(AT_ST[cp.at]); if (st && Math.hypot(P0.x - st.x, P0.y - st.y) < 1.5) { if (cp.at === 'board') FX.play('chop'); else if (++cookSnd % 4 === 0) FX.play('sizzle'); } }
}, 260);
// the order ticket: dish, time left, each ingredient's path
function cookChip() {
  const c = $('#misChip'); const k = me?.cook; if (!k || me?.mis) return false;
  const left = Math.max(0, Math.ceil((k.until - Date.now() - clockOff) / 1000));
  const parts = k.comps.map(cp => `<i>${G.items[cp.ing].icon}${cp.at === 'plate' ? '✅' : cp.ops.slice(cp.k).map(o => OPN[o][0]).join('') || '🍽️'}</i>`).join('');
  c.classList.remove('hidden'); c.classList.toggle('late', left < 20); c.classList.add('keepEmo', 'ck');   // cooking steps are emoji only
  const html = `<span class="mcL">${G.items[k.rid].icon} ${esc(G.items[k.rid].name)}</span><b class="mcT">⏱ ${left}s</b><span class="ckS">${k.plated ? (k.hand === 'plate' ? '🛎️ เสิร์ฟที่เคาน์เตอร์!' : '🍽️ ยกจานไปเสิร์ฟ') : parts}</span>`; if (c.innerHTML !== html) c.innerHTML = html;   // two lines: the name + time, then every step
  return true;
}
