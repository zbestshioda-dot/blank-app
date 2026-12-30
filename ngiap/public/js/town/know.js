// หนังสือฝีมือและสูตรที่ต้องหา (GDD 9.2, 11): หนังสือไม่ให้ขั้นฟรี แค่ทำให้ 2 ขั้นถัดไปเร็วขึ้นเท่าตัว · ไม่มี DOM
// สูตรที่มี by = ยังไม่รู้แต่แรก รู้ได้จาก lv ฝีมือถึง · paper โน้ตที่มีคนจดไว้ (อยู่อาคารแบบไหน) · tear แกะของแบบนั้นครบกี่ชิ้น · as รู้พร้อมสูตรไหน
// อ่านแล้วของไม่หาย ส่งให้เพื่อนอ่านต่อได้ · จดลงสมุดวิชาที่ที่พักแล้วคนใหม่ได้ครบทุกสูตร
(root => {
const N = typeof module !== 'undefined', { I, RCP } = N ? require('./items.js') : root.ITEMS, SK = N ? require('./skills.js') : root.SKILL, GN = N ? require('./gun.js') : root.GUN, LF = N ? require('./life.js') : root.LIFE, AT = Object.fromEntries(SK.LINE.map((l, i) => [l.id, i]));
// หนังสือสายละเล่ม โน้ตสูตรละแผ่น · [ของ จำนวน อาคาร ตู้] · บ้านไกลจากจุดเริ่มเกิน 30 ช่อง
const PUT = [['b_str', 1, 'home', 'c'], ['b_sneak', 1, 'home', 'cs'], ['b_hit', 1, 'temple', 'cx'], ['b_craft', 1, 'tools', 'hro'], ['b_cook', 1, 'food', 'ko'], ['b_med', 1, 'clinic', 'cro'], ['b_fish', 1, 'home', 'cs'], ['b_farm', 1, 'mill', 'xr'], ['b_elec', 1, 'garage', 'eho'], ['b_gun', 1, 'home', 'c'], ...RCP.filter(r => r.by && r.by.paper).map(r => ['p_' + r.id, 1, r.by.paper, { home: 'cs', temple: 'cxk', drug: 'ohr', cloth: 'hro', garage: 'eor', hall: 'ck' }[r.by.paper]])], FAR = 30;
const seed = (g, s) => { g.shelf = GN.place(g, s + 77, PUT, FAR); }, stock = (g, b) => GN.stock(g, b, g.shelf);
// ใช้ได้ทั้งเซิร์ฟเวอร์และหน้าเว็บ (หน้าเว็บรู้แค่ขั้นที่โชว์)
const reach = (g, p, r) => !!r.by.lv && Math.floor((g.skills(p)[AT[r.by.lv[0]]] || 0) + 1e-6) >= r.by.lv[1];
function known(g, p, r) { if (r.as) r = RCP.find(q => q.id === r.as); return !r.by || p.know.includes(r.id) || reach(g, p, r); }
const all = (g, p) => RCP.filter(r => r.by && known(g, p, r)).map(r => r.id);
// อ่านไปแล้วหรือยัง
const spent = (p, k) => !!I[k].line && Object.hasOwn(p.bks, I[k].line);
function open(g, p, e) { const d = I[e.k]; if (spent(p, e.k)) return g.no('อ่านเล่มนี้จบแล้ว'); if (d.line && SK.lv(p, d.line) > 9) return g.no('เก่งเรื่องนี้ที่สุดแล้ว'); p.act = { k: 'study', t: 0, d: d.line ? 12 : 2, i: e.k }; return 1; }
function done(g, p, k) {
  const d = I[k]; if (!g.has(p, k)) return; if (d.line) { if (spent(p, k)) return; const n = Math.min(10, SK.lv(p, d.line) + 2); p.bks[d.line] = n; LF.feel(p, 4); return g.emit({ k: 'learnt', s: AT[d.line], n }); }
  const r = RCP.find(r => r.id === d.rec), nw = known(g, p, r) ? 0 : 1; if (!p.know.includes(r.id)) p.know.push(r.id); g.emit({ k: 'paper', r: r.id, nw });
}
// แกะของครบ = เข้าใจเองว่าเขาทำกันยังไง
function torn(g, p, k) { p.tore[k] = (p.tore[k] || 0) + 1; for (const r of RCP) if (r.by && r.by.tear && r.by.tear[0] === k && p.tore[k] >= r.by.tear[1] && !known(g, p, r)) { p.know.push(r.id); g.emit({ k: 'know', r: r.id }); } }
// สมุดวิชาที่ที่พัก: 1 จดเพิ่มได้ 2 มีสูตรที่ยังไม่รู้
const book = (g, p) => { const L = all(g, p); return (L.some(k => !g.rec.includes(k)) ? 1 : 0) | (g.rec.some(k => !L.includes(k)) ? 2 : 0); };
function write(g, p) { for (const k of all(g, p)) if (!g.rec.includes(k)) g.rec.push(k); } function read(g, p) { for (const k of g.rec) if (!p.know.includes(k)) p.know.push(k); }
const KNOW = { PUT, seed, stock, known, spent, open, done, torn, book, write, read }; if (N) module.exports = KNOW; else root.KNOW = KNOW;
})(typeof window !== 'undefined' ? window : globalThis);
