'use strict';
// 🎨 car paint at ช่างเปี๊ยก's garage: each owned vehicle keeps a hue (degrees, 0 = factory colour); others see it on the road
const COST = 1500;
const HUES = [0, 30, 60, 120, 180, 210, 270, 320];   // turns the factory colour round (does nothing to a white or black car)
// 🎨 30 Dec, user ask: real paints. [number kept in the save, never reused · name · colour]; the page paints the body with it (public/carpaint.js)
const COLS = [[1001, 'ขาวมุก', '#f4f1e8'], [1002, 'เงิน', '#c2c8d0'], [1003, 'เทาควัน', '#858c96'], [1004, 'ดำเงา', '#2b2c33'], [1005, 'ครีม', '#f0dfb4'], [1006, 'ทอง', '#d9a733'],
  [1007, 'แดงเพลิง', '#d3222a'], [1008, 'เลือดหมู', '#7c1824'], [1009, 'ส้มแสด', '#f0741e'], [1010, 'เหลืองสด', '#f7d21f'], [1011, 'น้ำตาลช็อกโกแลต', '#6a4028'], [1012, 'ชมพูบานเย็น', '#e7358f'],
  [1013, 'เขียวมะนาว', '#a4d233'], [1014, 'เขียวป่า', '#2f7a3a'], [1015, 'เขียวขี้ม้า', '#6b7344'], [1016, 'เขียวน้ำทะเล', '#1fa79b'], [1017, 'ฟ้าสด', '#2b9be8'], [1018, 'น้ำเงิน', '#2447b8'],
  [1019, 'กรมท่า', '#1f2f66'], [1020, 'ม่วงเข้ม', '#6a35b5'], [1021, 'ชมพูพาสเทล', '#f7b8cf'], [1022, 'ม่วงลาเวนเดอร์', '#cbb5ee'], [1023, 'ฟ้าพาสเทล', '#a9d8f5'], [1024, 'เขียวมิ้นต์', '#a5e5cb']];
function paint(a, k, h, pay) {   // -> error text, or '' when painted
  h = +h;
  if (!(a.vehicles || []).includes(k)) return 'ยังไม่มีรถคันนี้';
  if (!HUES.includes(h) && !COLS.some(c => c[0] === h)) return 'ไม่มีสีนี้';
  if ((a.vpaint?.[k] || 0) === h) return 'รถเป็นสีนี้อยู่แล้ว';
  if (!pay(a, COST)) return 'เงินไม่พอทำสี';
  a.vpaint = { ...(a.vpaint || {}) };
  if (h) a.vpaint[k] = h; else delete a.vpaint[k];
  return '';
}
const hueOf = a => (a.ride && a.vpaint?.[a.ride]) || 0;
module.exports = { COST, HUES, COLS, paint, hueOf };
