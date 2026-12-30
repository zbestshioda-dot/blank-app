// บ้านที่มีคนค้นไปก่อนแล้ว (GDD 8.3): ในตู้เหลือแต่เศษ มีโน้ตบอกว่าเอาของดีไปซ่อนไว้ไหน อ่านแล้วของจึงมาอยู่ที่ซ่อน · ไม่มี DOM
// g.stash = [{ b บ้าน, x, y โน้ต, w ที่ซ่อน (ลำดับใน SPOT), o 0 ยังไม่อ่าน 1 อ่านแล้ว 2 เก็บของแล้ว, q กองของ }]
(root => {
const N = typeof module !== 'undefined', hyp = Math.hypot;
const SPOT = ['วิหาร', 'โรงสีข้าว', 'ศาลาประชาคม', 'โกดังตลาด', 'บ้านงานแต่ง', 'อู่ช่างหมึก'], FAR = 28;
const PAGE = [
  w => ({ n: 'กระดาษแปะหน้าตู้', p: ['"บ้านนี้เก็บหมดแล้ว ไม่ต้องเสียเวลารื้อ ขอโทษที่ทำรก"', `"ของกินที่แบกไม่ไหวซ่อนไว้ข้าง${w} ใครมาทีหลังเอาไปเถอะ รถพี่ต้อยเต็มแล้ว"`] }),
  w => ({ n: 'สมุดวาดเขียน', p: ['ลายมือเด็ก: "แม่ให้ช่วยนับยา นับได้ 9 อย่าง"', `หน้าต่อไป: "แม่เอาไปซ่อนข้าง${w} เผื่อมีคนไม่สบายผ่านมา หนูวาดแผนที่ไว้ให้ด้วย"`] }),
  w => ({ n: 'ตัวหนังสือบนผนัง', p: ['เขียนด้วยถ่าน: "ค้นแล้ว 14 หลัง"', `ใต้ลงมา: "เครื่องมือหนักเกิน ทิ้งไว้ข้าง${w} วันพุธจะกลับมาเอา" คำว่าวันพุธมีรอยขีดทับสามรอบ`] }),
];
const LOOT = [[['can', 5], ['noodle', 4], ['water', 3], ['rice', 2]], [['kit', 1], ['aid', 3], ['alcohol', 1], ['fever', 1], ['herbmed', 1]], [['crowbar', 1], ['nail', 20], ['tape', 2], ['wire', 2], ['guard', 1]]], JUNK = ['cloth', 'bottle', 'glass'];
const h = (n, s) => { let v = Math.imul(n * 4801 ^ s * 8887, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
// ช่องว่างข้างอาคาร ห่างประตู ไม่อยู่บนถนน
function spot(g, w) {
  const m = g.m, b = m.builds.find(b => b.n === SPOT[w]), D = m.doors.filter(d => d.b === b.id && !d.win); let best = null, s = -1;
  for (let y = b.y - 2; y < b.y + b.h + 2; y++) for (let x = b.x - 2; x < b.x + b.w + 2; x++) { const i = y * m.W + x, f = m.floor[i] || 't'; if (f[0] === 't' || f === 'road' || f === 'water' || !g.free(x + .5, y + .5, .45)) continue; const q = Math.min(9, ...D.map(d => hyp(d.x - x, d.y - y))); if (q > s) { s = q; best = [x + .5, y + .5]; } } return best;
}
// เลือก 3 หลัง: ยังไม่มีใครเปิดตู้ ไม่มีของสำคัญของเมืองอยู่ข้างใน
function seed(g, s) {
  const m = g.m, held = new Set([...Object.keys(g.arms || {}), ...Object.keys(g.shelf || {})].map(Number)); held.add(g.serum); g.stash = [];
  const L = m.builds.filter(b => { if (b.loot !== 'home' || b.story || b.id === m.home || b.id === g.base || b.id >= m.south || hyp(b.x + b.w / 2 - m.start.x, b.y + b.h / 2 - m.start.y) < FAR) return 0; const B = m.boxes.filter(q => q.b === b.id && q.loot !== 'pots'); return B.length > 1 && B.every(q => !q.items && !held.has(q.id)); }).sort((a, b) => h(a.id, s) - h(b.id, s)).slice(0, 3);
  const W = SPOT.map((_, i) => i).sort((a, b) => h(a + 90, s) - h(b + 90, s));
  L.forEach((b, i) => { let at = null; for (let r = 0; r < 6 && !at; r++) for (let y = b.y + 1; y < b.y + b.h - 1 && !at; y++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) if (Math.max(Math.abs(x - b.x - (b.w >> 1)), Math.abs(y - b.y - (b.h >> 1))) === r && g.free(x + .5, y + .5, .4) && !g.doorAt(x, y)) { at = [x + .5, y + .5]; break; } if (!at) return;
    g.stash.push({ b: b.id, x: at[0], y: at[1], w: W[i], o: 0, k: i }); m.boxes.filter(q => q.b === b.id && q.loot !== 'pots').forEach((q, j) => { q.items = j < 2 ? [g.mk(JUNK[Math.floor(h(q.id, s) * 3)])] : []; q.n = 0; }); });
  notes(g);
}
const notes = g => { g.notes = g.notes.filter(n => !n.hid).concat((g.stash || []).map((q, i) => ({ x: q.x, y: q.y, s: 'st' + i, hid: 1 }))); };
const page = (g, s) => { const q = /^st\d$/.test(s) && g.stash[+s[2]]; return q ? PAGE[q.k](SPOT[q.w]) : null; };
function read(g, s) { const q = /^st\d$/.test(s) && g.stash[+s[2]]; if (!q || q.o) return; const [x, y] = spot(g, q.w), o = g.pile(x, y, []); for (const [k, n] of LOOT[q.k]) g.put(o.items, g.mk(k, n)); o.keep = 1; q.o = 1; q.q = o.id; }
function run(g) { for (const q of g.stash) if (q.o === 1) { const o = g.piles.find(o => o.id === q.q); if (!o || !o.items.length) q.o = 2; else if (o.items.length < LOOT[q.k].length) o.keep = 0; } }
const STASH = { SPOT, LOOT, FAR, spot, seed, notes, page, read, run, row: g => g.stash.map(q => [q.b, q.x, q.y, q.w, q.o, q.k]), take: L => L.map(([b, x, y, w, o, k]) => ({ b, x, y, w, o, k })) }; if (N) module.exports = STASH; else root.STASH = STASH;
})(typeof window !== 'undefined' ? window : globalThis);
