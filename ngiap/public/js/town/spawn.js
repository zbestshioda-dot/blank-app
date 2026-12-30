// สุ่มบ้านเกิด (เจ้าของสั่ง 30 ธ.ค. · GDD 14.1): เมืองใหม่แต่ละเมืองเริ่มคนละบ้าน เพื่อนในห้องเดียวกันเกิดบ้านเดียวกัน
// บ้านเราเดิม (เลข 16) ยังเป็นค่าตั้งต้น: เซฟเก่ากับเทสต์ที่ไม่สั่งสุ่มจึงอยู่ที่เดิม · เก็บเลขบ้านใน g.hm
(root => {
const N = typeof module !== 'undefined', FL = () => N ? require('./flood.js') : root.FLOOD, hyp = Math.hypot, NEED = ['c', 'k', 'f', 's'], C = { food: 12, near: 40, hosp: 60, low: 1.3 }, OLD = 16;
const h = (n, s) => { let v = Math.imul(n * 7919 ^ s * 6151, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
const mid = b => [b.x + b.w / 2, b.y + b.h / 2], front = (m, b) => m.doors.find(d => d.b === b.id && d.front && !d.win), out = (m, b) => front(m, b).y > mid(b)[1] ? b.y + b.h + 1.5 : b.y - 1.5;
// หลังที่เริ่มเกมได้: มีตู้ครบสี่แบบ มีน้ำ มีเตียง · รอบๆ มีครัวให้ค้น ไม่ติดโรงพยาบาล ไม่อยู่ที่ต่ำ
function pool(m) {
  const hs = mid(m.builds[m.hosp]), F = m.boxes.filter(q => q.b >= 0 && !m.builds[q.b].top && 'kf'.includes(q.loot));
  return m.builds.filter(b => { if (b.id === OLD) return true; if (b.loot !== 'home' || b.top || b.story || !['บ้าน', 'บ้านไม้'].includes(b.n) || !front(m, b)) return false; const [x, y] = mid(b), B = m.boxes.filter(q => q.b === b.id).map(q => q.loot);
    return NEED.every(k => B.includes(k)) && m.taps.some(t => t.b === b.id && t.k === 'tap') && m.beds.some(q => q.b === b.id) && hyp(x - hs[0], y - hs[1]) > C.hosp && FL().at(m, 3, x, b.y + b.h + 1) <= C.low && F.filter(q => q.b !== b.id && hyp(q.x - x, q.y - y) < C.near).length >= C.food; }).map(b => b.id);
}
// ยืนตรงไหนในบ้าน: ช่องที่โล่งรอบตัวและใกล้กลางบ้านที่สุด
function stand(m, b) { const [cx, cy] = mid(b); let r = null, best = 1e9; for (let y = b.y + 1; y < b.y + b.h - 1; y++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) { let n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) n += m.solid[(y + j) * m.W + x + i] ? 1 : 0; if (m.solid[y * m.W + x] || m.doors.some(d => d.x === x && d.y === y)) continue; const q = n * 4 + hyp(x + .5 - cx, y + .5 - cy); if (q < best) { best = q; r = { x: x + .5, y: y + .5 }; } } return r; }
// [เลขบ้าน, จุดยืน x, y] = ผลของ pool กับ stand ในผังชุดใหม่ (lay 2) จดไว้เพราะตอนสร้างเมือง ย่านใหม่ยังไม่ลงดิน (เทสต์ "บ้านเกิด" คิดใหม่แล้วเทียบให้)
const HOMES = [[3,54.5,59.5], [5,70.5,54.5], [10,126.5,59.5], [12,142.5,58.5], [13,150.5,58.5], [14,53.5,83.5], [16,70.5,80.5], [17,78.5,80.5], [19,94.5,85.5], [21,53.5,130.5], [22,62.5,128.5], [24,77.5,134.5], [25,86.5,131.5], [30,54.5,153.5], [31,62.5,153.5], [67,142.5,260.5], [69,159.5,266.5], [81,196.5,314.5], [86,239.5,289.5], [121,282.5,51.5], [135,426.5,59.5], [136,434.5,59.5], [137,442.5,54.5], [148,385.5,81.5], [150,402.5,83.5], [151,409.5,77.5], [153,426.5,80.5], [154,434.5,81.5], [155,386.5,130.5], [157,403.5,128.5], [159,418.5,131.5], [160,426.5,131.5], [161,434.5,126.5], [162,391.5,104.5], [163,406.5,106.5], [164,435.5,107.5], [167,264.5,153.5], [169,279.5,155.5], [170,288.5,149.5], [175,265.5,172.5], [176,284.5,175.5], [185,463.5,157.5], [186,485.5,155.5], [190,284.5,221.5], [191,263.5,263.5], [192,313.5,222.5], [193,331.5,221.5], [194,349.5,219.5], [196,313.5,241.5], [197,335.5,246.5], [198,357.5,241.5], [199,321.5,263.5], [200,341.5,264.5], [201,360.5,263.5], [205,262.5,287.5], [207,279.5,284.5], [208,287.5,284.5], [209,264.5,306.5], [210,284.5,319.5], [211,263.5,321.5], [212,310.5,289.5], [213,317.5,285.5], [215,334.5,287.5], [217,349.5,281.5], [218,358.5,284.5], [219,310.5,318.5], [220,318.5,318.5], [222,335.5,316.5], [223,342.5,319.5], [225,358.5,319.5]];
// ย้ายบ้านเราไปหลังนี้ · หลังที่ยังไม่ลงดินได้ -9 ไปก่อน (ไม่ใช่ -1 เพราะ -1 = ตู้กลางแจ้ง) แล้วเรียกซ้ำเมื่อลงแล้ว
function at(m, id) { const q = HOMES.find(q => q[0] === id), b = m.builds[id]; if (!q) return m; m.builds[OLD].n = 'บ้าน'; if (b) b.n = 'บ้านเรา'; m.home = b ? id : -9; m.start = { x: q[1], y: q[2] }; m.glow = null; return m; }
// สองฝั่งเมืองโอกาสเท่ากัน ฝั่งตะวันออกมีบ้านให้เลือกมากกว่า
const pick = seed => { const L = HOMES.filter(q => (q[1] > 256) === (h(9, seed >>> 0) < .5)); return L[Math.floor(h(5, seed >>> 0) * L.length)][0]; };
// ตายแล้วเริ่มใหม่ตรงไหนได้บ้าง: จุดเดิมห้าจุด กับหน้าบ้านทุกหลังในตาราง
const spots = m => m.starts.concat(HOMES.map(q => m.builds[q[0]]).filter(Boolean).map(b => [front(m, b).x + .5, out(m, b)]));
// ผู้ติดเชื้อของย่านที่ลงดินทีหลังยังไม่รู้จักบ้านใหม่: ทำแถวบ้านให้เบาบางเท่าที่บ้านเดิมเคยเป็น · n = เลขตัวสุดท้ายที่คัดไปแล้ว
function calm(g, n) { const s = g.m.start; g.z = g.z.filter(z => { if (z.bag || z.me) return true; const d = hyp(z.x - s.x, z.y - s.y); return z.id <= n || d > (g.inside(z.x, z.y) < 0 ? 14 : 8) && h(z.id, g.sd) > .6 * Math.max(0, Math.min(1, 1 - (d - 20) / 80)); }); }
// จักรยานคันที่ซ่อมง่ายจอดหน้าบ้านเสมอ
function ride(g, spot) { const m = g.m, d = front(m, m.builds[m.home]), q = g.piles.find(q => q.bike === 1), a = d && spot(g, d.x + 2.5, out(m, m.builds[m.home]), .45); if (q && a) [q.x, q.y] = a; }
// บอกทางไปที่หนึ่งจากบ้านเรา
const way = (g, id) => { const [x, y] = mid(g.m.builds[id]), b = g.base >= 0 ? mid(g.m.builds[g.base]) : [g.m.start.x, g.m.start.y], X = x - b[0], Y = y - b[1], ew = X < 0 ? 'ตะวันตก' : 'ตะวันออก', ns = Y < 0 ? 'เหนือ' : 'ใต้'; return Math.abs(X) < Math.abs(Y) * .4 ? 'ทิศ' + ns : Math.abs(Y) < Math.abs(X) * .4 ? 'ทิศ' + ew : 'ทิศ' + ew + 'เฉียง' + ns; };
const SPAWN = { OLD, HOMES, pool, stand, at, pick, spots, calm, ride, way }; if (N) module.exports = SPAWN; else root.SPAWN = SPAWN;
})(typeof window !== 'undefined' ? window : globalThis);
