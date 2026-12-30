// ข้อดีข้อเสียที่เลือกเอง (GDD 11): ข้อเสีย 1 แลกข้อดี 1 อย่างละไม่เกิน 2 เลือกได้ครั้งเดียวต่อหนึ่งชีวิต · ไม่มี DOM
// ผลของแต่ละข้ออยู่ที่จุดที่ใช้: ถามด้วย TRAIT.has(p, 'ชื่อ') · v = ตัวเลขที่จุดนั้นใช้ ที่เดียวกับที่บอกผู้เล่น
(root => {
const BAD = {
  near: { n: 'สายตาสั้น', d: 'มองเห็นแค่ 7 ก้าว', v: 7 }, deep: { n: 'หลับลึก', d: 'ตอนนอน รู้ตัวเมื่อมันมาถึงตัวแล้ว', v: 3 }, blood: { n: 'กลัวเลือด', d: 'ล้มมันแล้วใจเสียมากกว่าคนอื่น เลือดติดตัวยิ่งแย่', v: 3 },
  belly: { n: 'ท้องร้องดัง', d: 'พอหิว ท้องร้องดังไป 8 ก้าว', v: 8 }, hungry: { n: 'หิวเร็ว', d: 'อาหารหมดเร็วกว่าคนอื่น 1 ใน 3', v: 1.35 }, dark: { n: 'กลัวความมืด', d: 'อยู่ข้างนอกมืดๆ ไม่มีไฟ ใจเสียเร็ว 3 เท่า', v: 3 },
}, GOOD = {
  strong: { n: 'แรงเยอะ', d: 'ฟาดแรงขึ้น 15% แบกได้อีก 3 กก.', v: 1.15 }, light: { n: 'ตัวเบา', d: 'เสียงเดินเบาลง 1 ใน 5', v: .8 }, lungs: { n: 'ปอดดี', d: 'วิ่งเหนื่อยช้าลง 1 ใน 5', v: .8 },
  small: { n: 'กินน้อย', d: 'อาหารหมดช้ากว่าคนอื่น 1 ใน 4', v: .75 }, hands: { n: 'มือไว', d: 'ค้นตู้เร็วขึ้นครึ่งเท่า', v: 1.5 }, heal: { n: 'แผลหายเร็ว', d: 'เลือดและขาฟื้นเร็วขึ้นครึ่งเท่า', v: 1.5 },
}, ALL = { ...BAD, ...GOOD }, MAX = 2, CLASH = [['hungry', 'small']];
const has = (p, k) => !!p.tr && p.tr.includes(k), val = (p, k) => has(p, k) ? ALL[k].v : 1;
const clash = (L, k) => CLASH.some(c => c.includes(k) && c.some(x => x !== k && L.includes(x)));
const ok = L => { if (!Array.isArray(L) || !L.length || L.length > MAX * 2 || new Set(L).size !== L.length || !L.every(k => typeof k === 'string' && Object.hasOwn(ALL, k))) return false; const b = L.filter(k => Object.hasOwn(BAD, k)).length, g = L.length - b; return b <= MAX && g <= b && !L.some(k => clash(L, k)); };
// กดเลือกหรือเอาออกหนึ่งข้อ: ข้อดีเกินข้อเสียไม่ได้ เอาข้อเสียออกแล้วข้อดีที่เกินหลุดตาม
function flip(L, k) { if (L.includes(k)) { L = L.filter(x => x !== k); while (L.filter(x => GOOD[x]).length > L.filter(x => BAD[x]).length) { const g = L.filter(x => GOOD[x]).pop(); L = L.filter(x => x !== g); } return L; } return can(L, k) ? [...L, k] : L; }
const can = (L, k) => { const b = L.filter(x => BAD[x]).length, g = L.length - b; return !clash(L, k) && (BAD[k] ? b < MAX : g < Math.min(b, MAX)); };
const TRAIT = { BAD, GOOD, ALL, MAX, has, val, ok, flip, can }; if (typeof module !== 'undefined') module.exports = TRAIT; else root.TRAIT = TRAIT;
})(typeof window !== 'undefined' ? window : globalThis);
