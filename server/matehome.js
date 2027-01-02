'use strict';
// 🌱🏡 the home of a player of the town itself (town_mates.js): sowing, watering, picking and selling vegetables, and doing the place up. Goals of the same kind as mategoals.js (which joins them in); rules of the garden = farm.js, of the house = act_shop.js / cmd_home.js.
const D = require('./data'), FARM = require('./farm'), HU = require('./homeup');
const rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[Math.floor(Math.random() * L.length)], MIN = 60e3, YARD = 9, ROWS = [18, 20, 22];
const base = k => k.split('#')[0], ripe = (pl, t = Date.now()) => !!pl && pl[1] <= t, inHouse = b => b.a.house >= 0 && b.area() === 'r_house' + b.a.house, inYard = b => b.a.house >= 0 && b.area() === 'yard' + b.a.house;
const beds = a => (a.furniture || []).filter(k => D.FURNITURE[base(k)]?.field && a.fpos?.[k]?.[0] === YARD), crops = a => Object.keys(a.inv || {}).filter(k => a.inv[k] > 0 && D.ITEMS[k]?.kind === 'crop' && !D.ITEMS[k].nosell);
const need = k => D.FURNITURE[base(k)].tile ? 1 : FARM.FIELD_SEEDS, seed = (a, n) => pick(Object.keys(D.CROPS).filter(c => FARM.seedsOf(a, c) >= n));
// which seeds to buy: of this season mostly, and what they can pay
const wantSeed = (a, month) => { const se = FARM.gardenSeason(month), L = Object.keys(D.CROPS).filter(c => D.ITEMS[FARM.seedId(c)] && FARM.seedPrice(D.CROPS[c].seed) * 12 <= a.money * .2), S = L.filter(c => D.CROPS[c].season === se); return pick(S.length && Math.random() < .8 ? S : L); };
// a good place for a piece: away from the others, the big ones along the walls, a carpet in the middle
function place(a, k, R) {
  const rug = /พรม|เสื่อ/.test(D.FURNITURE[base(k)]?.name || ''), P = Object.entries(a.fpos || {}).filter(([o, p]) => o !== k && p[0] === 1 && p.length > 1); let best = null, top = -99;
  for (let i = 0; i < 24; i++) { const x = rnd(R.x0 + 1, R.x1 - 1), y = rnd(R.y0 + 1.4, 9), d = Math.min(3, ...P.map(([, p]) => Math.hypot(p[1] - x, p[2] - y))), wall = Math.min(x - R.x0, R.x1 - x, y - R.y0), s = d + (rug ? wall * .6 : -wall * .5) - (Math.abs(x - 7) < 1.4 && y > 7.4 ? 3 : 0); if (s > top) { top = s; best = [x, y]; } }   // (the way in stays free)
  return best;
}
module.exports = () => {
  // home by the bus, or out of the own front door. true = standing in the yard
  function* toYard(b) {
    const a = b.a; if (inYard(b)) return true; if (inHouse(b)) { const y = D.YARDS[a.house]; yield { go: ['yard' + a.house, y.x + y.fx + 16, y.y + y.fy + 13] }; return inYard(b); }
    const bus = b.nearest(D.STATIONS.filter(s => s.type === 'transit' && s.area === 'town')); yield { st: bus.id }; yield { wait: rnd(1, 4) }; b.say({ t: 'transit', from: bus.id, to: 'home' }); yield { wait: 2 }; return inYard(b);
  }
  function* inside(b) { const a = b.a; if (inHouse(b)) return true; if (!(yield* toYard(b))) return false; const d = 'ydoor' + a.house; yield { st: d }; b.say({ t: 'enter', st: d }); yield { wait: 2 }; if (!inHouse(b)) b.fail('home', 'กลับถึงบ้านแล้วเข้าประตูบ้านไม่ได้'); return inHouse(b); }
  const at = (a, x, y) => { const Y = D.YARDS[a.house]; return ['yard' + a.house, Y.x + Y.fx + x, Y.y + Y.fy + y]; };
  function* shopping(b) {   // seeds, and with some money the hoe and the can
    const a = b.a, c = wantSeed(a, b.month()), s = D.STATIONS.find(s => s.type === 'plantshop'); if (!c || !b.open(s.area)) return; yield { st: s.id }; if (b.area() !== s.area) return; yield { wait: rnd(4, 15) };
    for (const t of ['hoe', 'wcan']) if (!a.inv?.[t] && a.money > FARM.TOOL_PRICE[t] * 4) { b.act(s.id, 'seed', { item: t }); yield { wait: rnd(1, 3) }; }
    const id = FARM.seedId(c), had = a.inv?.[id] || 0; b.act(s.id, 'seed', { item: id, qty: 6 + Math.floor(Math.random() * 7) }); yield { wait: rnd(1, 3) }; if ((a.inv?.[id] || 0) <= had) b.fail('seed', `ซื้อ${D.ITEMS[id].name}ที่ร้านต้นไม้ไม่ได้`);
  }
  return { toYard, GOALS: {
    // 🌱 pick what is ripe, dig a little, sow what is empty, water it
    farm: { ready: a => !!a.hown && !(a.ai.fm > Date.now()) && a.energy > 25, *run(b) {
      const a = b.a; a.ai.fm = Date.now() + rnd(15, 40) * MIN; if (!seed(a, 3) && !beds(a).some(k => ripe(a.ycrops?.[k]))) yield* shopping(b);
      if (!(yield* toYard(b))) return; yield { wait: rnd(1, 4) };
      const dug = beds(a).filter(FARM.isDug).length; if (a.inv?.hoe > 0 && dug < 10 && a.energy > 50) { const y = pick(ROWS); for (let i = 0, x = 12 + Math.floor(Math.random() * 2); i < 3 && a.energy > 40; i++, x++) { yield { go: at(a, x + .5, y - .5), close: .25, max: 15 }; yield { wait: rnd(.5, 1.5) }; b.say({ t: 'yfarm', op: 'dig', dir: 'down' }); yield { wait: rnd(.5, 1) }; } }
      for (const k of beds(a)) {
        const p = a.fpos[k]; if (a.energy < 12 || !inYard(b)) break; const pl = a.ycrops?.[k], s = !pl && seed(a, need(k)), dry = pl && !ripe(pl) && pl[2] === 0 && a.inv?.wcan > 0; if (!ripe(pl) && !s && !dry) continue;
        yield { go: at(a, p[1] + (Math.random() - .5), p[2] + .3), close: .6, max: 20 }; yield { wait: rnd(.4, 1.5) };
        if (ripe(pl)) { b.say({ t: 'yfarm', op: 'harvest', k }); yield { wait: rnd(.6, 1.5) }; if (a.ycrops?.[k] === pl) { b.fail('pick', 'ผักสุกแล้วเก็บไม่ได้'); continue; } }
        const c = !a.ycrops?.[k] && seed(a, need(k)); if (c) { b.say({ t: 'yfarm', op: 'plant', k, crop: c }); yield { wait: rnd(.6, 1.5) }; if (!a.ycrops?.[k]) b.fail('plant', `ปลูก${D.ITEMS[c]?.name || c}ในแปลงไม่ได้`); }
        if (a.inv?.wcan > 0 && a.ycrops?.[k]?.[2] === 0) { b.say({ t: 'yfarm', op: 'water', k }); yield { wait: rnd(.5, 1.2) }; }
      }
      const T = Object.values(a.ycrops || {}).map(c => c[1]).filter(t => t > Date.now()); if (T.length) a.ai.fm = Math.min(...T) + rnd(0, 25) * MIN;   // back when the first is ripe, or a while later
    } },
    // 🧺 the harvest to the town's market. What is picked there is sold to the stall keeper: no listing, no bids, and the price of the day does not move for the others
    crops: { ready: a => crops(a).reduce((n, k) => n + a.inv[k], 0) >= 3, *run(b) { const a = b.a; yield { st: 'market' }; yield { wait: rnd(2, 8) }; for (const k of crops(a).slice(0, 6)) { b.act('market', 'sell', { item: k, qty: 'all' }); yield { wait: rnd(.8, 2) }; } } },
    // 🛋️ new things find their place, a wall gets its paper, now and then something is moved about
    home: { ready: a => !!a.hown && ((a.ai.put || []).length > 0 || !!a.ai.wp), *run(b) {
      const a = b.a; if ((a.ai.put || []).some(k => D.FURNITURE[base(k)]?.cat === 'garden') && (yield* toYard(b))) for (const k of a.ai.put.filter(k => D.FURNITURE[base(k)]?.cat === 'garden')) { a.ai.put = a.ai.put.filter(o => o !== k); for (let i = 0; i < 6 && !(a.fpos?.[k]?.length > 1); i++) { b.say({ t: 'hplace', k, fl: YARD, x: rnd(18, 19.5), y: rnd(18.5, 23) }); yield { wait: rnd(.8, 2) }; } }
      if (!(yield* inside(b))) return; const R = D.houseRect(HU.lvOf(a, D.HOME_LV)); if (a.ai.wp) { yield { wait: rnd(2, 6) }; b.say({ t: 'hstyle', fl: 1, ...a.ai.wp }); a.ai.wp = null; }
      const L = (a.ai.put || []).splice(0), old = Object.keys(a.fpos || {}).filter(k => a.fpos[k][0] === 1 && a.fpos[k].length > 1 && (a.furniture || []).includes(k)); if (old.length > 3 && Math.random() < .3) L.push(pick(old));
      for (const k of L) { const was = JSON.stringify(a.fpos?.[k]); for (let i = 0; i < 6; i++) { const [x, y] = place(a, k, R); b.say({ t: 'hplace', k, fl: 1, x, y }); yield { wait: rnd(.8, 2.5) }; if (JSON.stringify(a.fpos?.[k]) !== was) break; } if (!(a.fpos?.[k]?.length > 1)) b.fail('place:' + base(k), `วาง${D.FURNITURE[base(k)]?.name || k}ในบ้านไม่ได้`); }
      yield { wait: rnd(10, 120) }; yield { go: ['town', ...b.spot()] }; } },
  } };
};
Object.assign(module.exports, { place, crops, beds, wantSeed });
