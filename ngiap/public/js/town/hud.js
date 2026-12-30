// แถบร่างกายซ้ายบน กับการใส่ของติดตัวลงช่องด่วนให้เอง (main.js เรียก) · กติกาไม่เปลี่ยน แค่ช่วยให้เห็นและกดง่าย
(root => {
const N = typeof module !== 'undefined', { I } = N ? require('./items.js') : root.ITEMS;
// [ค่าในตัว, ชื่อ, รูป]
const VIT = [['hp', 'เลือด', 'M12 21C5 15.500 2.500 12 2.500 8.300 2.500 5.300 4.800 3.500 7.300 3.500c2 0 3.700 1 4.700 2.900 1-1.900 2.700-2.900 4.700-2.900 2.500 0 4.800 1.800 4.800 4.800 0 3.700-2.500 7.200-9.500 12.700z'], ['food', 'อิ่ม', 'M2.500 11h19c0 4.500-2.300 7.600-5.500 9v1.500H8V20c-3.200-1.400-5.500-4.500-5.500-9zM8 2.500c1.800 1.600-1.200 3 .4 6H6.600c-1.500-3 1.600-4 0-6zm5 0c1.800 1.600-1.200 3 .4 6h-1.800c-1.500-3 1.600-4 0-6zm5 0c1.800 1.600-1.200 3 .4 6h-1.800c-1.500-3 1.600-4 0-6z'], ['water', 'น้ำ', 'M12 2.500c4.200 5.300 6.500 8.700 6.500 12A6.500 6.500 0 0 1 12 21a6.500 6.500 0 0 1-6.500-6.500c0-3.300 2.300-6.700 6.500-12z'], ['wake', 'ตื่น', 'M14.500 3A9.500 9.500 0 1 0 21 15.500 8 8 0 0 1 14.500 3z'], ['mind', 'ใจ', 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM8.500 8a1.600 1.900 0 1 1 0 3.800 1.600 1.900 0 0 1 0-3.800zm7 0a1.600 1.900 0 1 1 0 3.800 1.600 1.900 0 0 1 0-3.800zM7 14h10c-.6 2.800-2.500 4.200-5 4.200S7.600 16.800 7 14z']];
const lv = v => v > 45 ? 0 : v > 25 ? 1 : 2, html = () => VIT.map(([k, n, d]) => `<span data-v="${k}"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${d}"/></svg><i><b></b></i></span>`).join('');
let was = '';
function vit(el, p) {
  if (!el.firstElementChild) { el.innerHTML = html(); was = ''; }
  const V = VIT.map(([k]) => Math.max(0, Math.min(100, Math.round(p[k] / 4) * 4))), s = V.join(); if (s === was) return; was = s;
  VIT.forEach(([, n], i) => { const e = el.children[i]; e.className = ['', 'mid', 'low'][lv(V[i])]; e.lastElementChild.firstElementChild.style.width = V[i] + '%'; }); el.setAttribute('aria-label', 'ร่างกาย ' + VIT.map(([, n], i) => n + ' ' + V[i]).join(' '));
}
// อาการที่แถบบอกอยู่แล้ว ขึ้นข้อความซ้ำเฉพาะตอนมีของแก้ให้กด
const chip = c => !!c.v || !['hp', 'food', 'water', 'wake', 'mind'].includes(c.id);
// ---------- ช่องด่วนใส่ให้เอง: น้ำ อาหาร ของทำแผล อย่างละช่อง · ช่องที่เหลือเป็นของผู้เล่น ----------
const GROUP = { water: e => I[e.k].g === 'drink' && I[e.k].water > 0 && e.k !== 'dirty', food: e => I[e.k].g === 'food' && !I[e.k].raw && I[e.k].food > 0, med: e => ['aid', 'kit'].includes(e.k) }, of = k => Object.keys(GROUP).find(q => GROUP[q]({ k }));
const val = e => I[e.k].g === 'med' ? (e.k === 'aid' ? 2 : 1) : I[e.k].g === 'drink' ? I[e.k].water + (e.k === 'water' ? 100 : 0) : I[e.k].food;
// คืนของที่ควรใส่กับช่อง หรือ null · au = ที่ใส่ให้เองไว้ nb = ที่ผู้เล่นเอาออกเอง ห้ามใส่ซ้ำ
function auto(g, p, au, nb) {
  for (const k in au) if (!p.belt.includes(k)) { delete au[k]; nb[k] = 1; }
  for (const q in GROUP) {
    if (p.belt.some(k => k && of(k) === q && (g.has(p, k) || !au[k]))) continue; const e = p.inv.filter(e => GROUP[q](e) && !nb[e.k] && g.rot(e) < 2).sort((a, b) => val(b) - val(a))[0]; if (!e || p.belt.includes(e.k)) continue;
    const old = p.belt.findIndex(k => k && of(k) === q), s = old >= 0 ? old : p.belt.findIndex(k => !k); if (s >= 0) return { k: e.k, s, old: old >= 0 ? p.belt[old] : '' };
  }
  return null;
}
// เรียกราววินาทีละครั้ง · S = { id, au, nb, pd } เก็บในเครื่อง · id เปลี่ยน (คนใหม่ เมืองใหม่) = เริ่มนับใหม่ · รอเห็นของลงช่องจริงก่อนค่อยจด เพราะออนไลน์มาช้ากว่าคำสั่ง
function fill(g, p, S, id) {
  if (S.id !== id) { Object.assign(S, { id, au: {}, nb: {}, pd: null }); for (const k of ['aid', 'water', 'can']) if (p.belt.includes(k)) S.au[k] = 1; } /* เซฟเดิม: สามอย่างนี้เกมเป็นคนใส่ */ const d = S.pd; if (d) { if (p.belt[d.s] === d.k) { delete S.au[d.old]; S.au[d.k] = 1; } else if (--d.t > 0) return 0; S.pd = null; }
  const a = auto(g, p, S.au, S.nb); if (!a || !g.do({ c: 'belt', s: a.s, k: a.k })) return 0; S.pd = { ...a, t: 4 }; return 1;
}
const HUDS = { VIT, lv, vit, chip, auto, fill, of }; if (N) module.exports = HUDS; else root.HUDS = HUDS;
})(typeof window !== 'undefined' ? window : globalThis);
