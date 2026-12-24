'use strict';
// 🍂 outfits sold in one season only (OUTFITS[id].sea): h hot · r rains · a orange leaves · w snow, by the month of the game's calendar.
// The page shows the same thing with seaOf() / seaWait() in public/season.js (server/outfitsea.test.js keeps the two alike)
const NAME = { h: 'หน้าร้อน', r: 'หน้าฝน', a: 'ช่วงใบไม้เปลี่ยนสี', w: 'หน้าหนาว' };
const lookOf = month => month >= 1 && month <= 4 ? 'h' : month >= 5 && month <= 8 ? 'r' : month === 9 ? 'a' : 'w';   // month 0–11
const closed = (outfit, date) => outfit.sea && outfit.sea !== lookOf(date.month) ? `ชุดนี้ขายเฉพาะ${NAME[outfit.sea]} รอฤดูหน้ามาถึงก่อนนะ` : '';
module.exports = { NAME, lookOf, closed };
