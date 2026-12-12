'use strict';
// 🍗😊 hunger and happiness are off (user ask 12 Dec): both stay full for everyone, so nothing in the game can starve,
// get sad or be blocked by them; the saved numbers stay in the save (turn a stat back on = set it false here).
const OFF = { hunger: true, happy: true };
function pin(a) {
  if (!a) return a;
  if (OFF.hunger) { a.hunger = 100; a.lowFood = 0; a.starve = 0; }
  if (OFF.happy) a.happy = 100;
  return a;
}
// what eating gave, for the toast: only the stats that still exist
function eatTxt(e) {
  if (!e) return '';
  return [!OFF.hunger && e.hunger && `อิ่ม +${e.hunger}`, e.energy && `พลัง +${e.energy}`, e.health && `เลือด +${e.health}`, !OFF.happy && e.happy && `สุข +${e.happy}`].filter(Boolean).join(' · ');
}
module.exports = { OFF, pin, eatTxt };
