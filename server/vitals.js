'use strict';
// 🍗😊 hunger and happiness are off (user ask 12 Dec): both stay full for everyone, so nothing in the game can starve,
// get sad or be blocked by them; the saved numbers stay in the save (turn a stat back on = set it false here).
const OFF = { hunger: false, happy: true };   // 🍗 hunger is back (12 Dec): no bar, the character grumbles instead (client hud.js)
function pin(a) {
  if (!a) return a;
  if (OFF.hunger) { a.hunger = 100; a.lowFood = 0; a.starve = 0; }
  if (OFF.happy) a.happy = 100;
  return a;
}
// food: with hunger off, what used to fill you up gives energy instead (user ask 12 Dec), half as much (1 hunger = 0.5 energy)
const FOOD_E = 0.5;
const foodEnergy = e => OFF.hunger ? Math.round((e?.hunger || 0) * FOOD_E) : 0;
// what eating gave, for the toast: only the stats that still exist
function eatTxt(e) {
  if (!e) return '';
  return [!OFF.hunger && e.hunger && `อิ่ม +${e.hunger}`, ((e.energy || 0) + foodEnergy(e)) && `พลัง +${(e.energy || 0) + foodEnergy(e)}`, e.health && `เลือด +${e.health}`, !OFF.happy && e.happy && `สุข +${e.happy}`].filter(Boolean).join(' · ');
}
module.exports = { OFF, FOOD_E, foodEnergy, pin, eatTxt };
