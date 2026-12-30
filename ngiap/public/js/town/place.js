// วางของ (GDD 12.1, 12.3): ช่องไหนวางอะไรได้ กับของแต่งบ้าน · กติกาเดียวกันทั้งตอนวางจริงและเงาเขียวหรือแดงบนจอ · ไม่มี DOM
// spot ไม่แก้อะไรในเกม เรียกได้ทุกเฟรม · no = เหตุผลที่วางไม่ได้
(root => {
const N = typeof module !== 'undefined', BU = N ? require('./build.js') : root.BUILD, EL = N ? require('./elec.js') : root.ELEC, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v, HOLD = 300, APART = 8, CHESTS = 12;
const DECO = { rug: 'เสื่อ', vase: 'ต้นไม้', pic: 'รูป', desk: 'โต๊ะ', rack: 'ชั้นวางของ', lantern: 'โมบาย' }, OLD = ['barrel', 'bedroll', 'lamp', 'line', 'spikes', 'plot', 'light', 'gen', 'coop', 'sun', 'stool', 'rug', 'vase', 'pic', 'desk', 'rack', 'lantern', 'irons'], NEW = ['fence', 'wood', 'clock', 'ftrap', 'brazier', 'cracker', 'gate', 'floor', 'roof', 'jar', 'bench', 'forge', 'sewer', 'steel', 'chest', 'locker', 'pump'], ALL = [...OLD, ...NEW];
const OUT = ['barrel', 'plot', 'coop', 'sun', 'fence', 'floor', 'roof', 'forge', 'pump'], SOFT = ['plot', 'coop', 'sun', 'pump'], INN = { light: 'ต้องติดในอาคาร', pic: 'ต้องแขวนในอาคาร' };
const gap = (o, x, y) => hyp(cl(o.x, x, x + 1) - o.x, cl(o.y, y, y + 1) - o.y);
// ผนังข้างช่องนี้: [dx, dy] ใช้แขวนรูป
const side = (g, x, y) => [[0, -1], [-1, 0], [1, 0], [0, 1]].find(([i, j]) => g.m.solid[(y + j) * g.m.W + x + i] === 1 && !g.doorAt(x + i, y + j));
function spot(g, p, k) {
  const wet = k === 'ftrap', far = wet ? 1.5 : 1.1, x = Math.floor(p.x + Math.cos(p.a) * far), y = Math.floor(p.y + Math.sin(p.a) * far), i = y * g.m.W + x, r = no => ({ x, y, no }), inn = g.inside(x, y) >= 0;
  if (g.things.length > HOLD) return r('ในเมืองมีของวางเต็มแล้ว'); if (p.bike) return r('ลงมาก่อน');
  const used = g.things.some(t => (k === 'floor' ? t.k !== 'roof' : !BU.flat(t.k)) && Math.floor(t.x) === x && Math.floor(t.y) === y) || k !== 'floor' && k !== 'roof' && g.piles.some(q => q.ch && Math.floor(q.x) === x && Math.floor(q.y) === y);
  if (wet) return r(g.m.solid[i] !== 5 || used ? 'หันหน้าลงน้ำที่ริมตลิ่งก่อน' : g.things.some(t => t.k === 'ftrap' && hyp(t.x - x - .5, t.y - y - .5) < APART) ? 'ใกล้ไซอันอื่นเกินไป' : '');
  if (k === 'roof') return r(g.block(x, y) || g.doorAt(x, y) ? 'ตรงนี้วางไม่ได้' : inn ? 'ต้องวางกลางแจ้ง' : g.things.some(t => t.k === 'roof' && Math.max(Math.abs(t.x - x - .5), Math.abs(t.y - y - .5)) < 2) ? 'ใกล้หลังคาอันอื่นเกินไป' : g.things.some(t => t.k === 'sun' && Math.max(Math.abs(t.x - x - .5), Math.abs(t.y - y - .5)) <= BU.R) ? 'จะบังแดดแผงโซลาร์' : '');
  if (k === 'sun' && BU.over(g, x + .5, y + .5)) return r('ใต้หลังคาไม่มีแดด');
  if (used || g.block(x, y) || NEW.includes(k) && g.doorAt(x, y)) return r('ตรงนี้วางไม่ได้');
  if (OUT.includes(k) && inn) return r('ต้องวางกลางแจ้ง'); if (SOFT.includes(k) && g.m.floor[i] === 'road' && !BU.floor(g, x, y)) return r('วางบนถนนไม่ได้'); if (INN[k] && !inn) return r(INN[k]);
  if ((k === 'chest' || k === 'locker') && g.piles.filter(q => q.ch).length >= CHESTS) return r(`ทั้งเมืองวางลังกับตู้ได้ ${CHESTS} ใบ`); if (k === 'pump' && !EL.house(g, { x: x + .5, y: y + .5 })) return r('ต้องอยู่ห่างบ้านไม่เกิน 12 ก้าว สายไฟจะได้ถึง');
  if (k === 'pic' && !side(g, x, y)) return r('ต้องอยู่ชิดผนัง');
  if (['fence', 'wood', 'gate', 'steel'].includes(k)) {
    if ((g.m.steps || []).some(s => gap(s, x, y) < 1.6)) return r('ใกล้บันไดเกินไป'); if (g.piles.some(q => q.bike && gap(q, x, y) < 1)) return r('มีรถขวางอยู่');
    if (g.ps.some(q => q !== p && !q.away && q.st !== 'dead' && gap(q, x, y) < .31) || g.z.some(z => z.st !== 'dead' && gap(z, x, y) < .29) || g.dog && gap(g.dog, x, y) < .3) return r('มีใครยืนขวางอยู่');
  }
  return r('');
}
// ของแต่งบ้านในอาคาร b นับชนิดละครั้ง: [ชื่อ, ...]
function deco(g, b) { if (b < 0) return []; const B = g.m.builds[b], S = new Set(); for (const t of g.things) if (DECO[t.k] && t.x >= B.x && t.x < B.x + B.w && t.y >= B.y && t.y < B.y + B.h) S.add(t.k); return Object.keys(DECO).filter(k => S.has(k)).map(k => DECO[k]); }
const PLACE = { CHESTS, ALL, OLD, DECO, HOLD, gap, side, spot, deco, is: k => ALL.includes(k) }; if (N) module.exports = PLACE; else root.PLACE = PLACE;
})(typeof window !== 'undefined' ? window : globalThis);
