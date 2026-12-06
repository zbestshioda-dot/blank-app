'use strict';
// 🎨 car paint at ช่างเปี๊ยก's garage: each owned vehicle keeps a hue (degrees, 0 = factory colour); others see it on the road
const COST = 1500;
const HUES = [0, 30, 60, 120, 180, 210, 270, 320];
function paint(a, k, h, pay) {   // -> error text, or '' when painted
  h = +h;
  if (!(a.vehicles || []).includes(k)) return 'ยังไม่มีรถคันนี้';
  if (!HUES.includes(h)) return 'ไม่มีสีนี้';
  if ((a.vpaint?.[k] || 0) === h) return 'รถเป็นสีนี้อยู่แล้ว';
  if (!pay(a, COST)) return 'เงินไม่พอทำสี';
  a.vpaint = { ...(a.vpaint || {}) };
  if (h) a.vpaint[k] = h; else delete a.vpaint[k];
  return '';
}
const hueOf = a => (a.ride && a.vpaint?.[a.ride]) || 0;
module.exports = { COST, HUES, paint, hueOf };
