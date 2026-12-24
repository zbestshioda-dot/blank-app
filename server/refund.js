'use strict';
// ↩️ admin refunds of things bought by mistake: outfits and pets. Plain rules; index.js does the mail/toast/save.
// "pet:<id>" is a pet, "car:<id>" a vehicle, anything else an outfit. Returns { name, gems, price } after taking the thing back, or an error string.
const won = (x, key) => { const [k, id] = key.startsWith('pet:') ? ['p', key.slice(4)] : key.startsWith('car:') ? ['v', key.slice(4)] : ['o', key]; return (x.gc?.w || []).includes(`${k}:${id}`); };   // 🎱 won from the gacha machine (server/gacha.js): never paid for, so no 💎 back
function refund(x, key, OUTFITS, PETS, VEH = {}) {
  const pet = key.startsWith('pet:'), car = key.startsWith('car:'), id = pet || car ? key.slice(4) : key;
  const it = (pet ? PETS : car ? VEH : OUTFITS)[id], own = pet ? x.pets : car ? x.vehicles : x.outfits;
  if (!it || !(own || []).includes(id)) return pet ? 'ผู้เล่นไม่มีสัตว์ตัวนี้' : car ? 'ผู้เล่นไม่มีรถคันนี้' : 'ผู้เล่นไม่มีชุดนี้';
  const gems = (pet || car ? it.gem : it.gems) || 0, price = gems ? 0 : it.price || 0;
  if (won(x, key)) return 'ของนี้ได้จากตู้กาชา คืนเพชรไม่ได้';
  if (!gems && !price) return 'ของนี้ไม่ได้ซื้อมา (ได้ฟรี/รางวัล) คืนเงินไม่ได้';
  if (pet) { x.pets = x.pets.filter(k => k !== id); if (x.pet === id) x.pet = ''; if (x.pnames) delete x.pnames[id]; }
  else if (car) { x.vehicles = x.vehicles.filter(k => k !== id); if (x.ride === id) x.ride = ''; }
  else { x.outfits = x.outfits.filter(k => k !== id); if (x.outfit === id) x.outfit = ''; }
  x.gems = (x.gems || 0) + gems;
  return { name: it.name, gems, price };
}
// what the god-mode list offers to refund: [key, name, price, gems]
const buys = (x, OUTFITS, PETS, VEH = {}) => [
  ...(x.outfits || []).filter(k => OUTFITS[k] && (OUTFITS[k].price || OUTFITS[k].gems)).map(k => [k, OUTFITS[k].name, OUTFITS[k].price || 0, OUTFITS[k].gems || 0]),
  ...(x.pets || []).filter(k => PETS[k] && (PETS[k].price || PETS[k].gem)).map(k => ['pet:' + k, '🐾 ' + PETS[k].name, PETS[k].gem ? 0 : PETS[k].price || 0, PETS[k].gem || 0]),
  ...(x.vehicles || []).filter(k => VEH[k] && (VEH[k].price || VEH[k].gem)).map(k => ['car:' + k, '🚗 ' + VEH[k].name, VEH[k].gem ? 0 : VEH[k].price || 0, VEH[k].gem || 0]),
].filter(b => !won(x, b[0]));
// 🌾 the farm map is gone: whoever still has a lot there in the save gets all of it back (the lot + every bed added, n = beds)
const gardenBack = g => 2500 + [0, 0, 900, 1600, 2600, 4000].slice(0, g.n).reduce((x, y) => x + y, 0);
// 🕒 24 Dec, the first hour of the work shifts: "buy a helper?" opened behind the window, so tapping again bought the next, dearer ones too.
// Back = every 2nd / 3rd helper, except one the money log shows was bought on its own (first of a run: more than 90 s after the last one) or after the fix.
// Helpers stay with the player. What was paid from the bank card is not in the log, so it counts as not wanted (in the player's favour).
function shiftBack(a, UP, label, fix) {
  const runs = [], ok = new Set(), sum = L => L.reduce((x, y) => x + y, 0);
  for (const [t, d, what, , n = 1] of a.ledger || []) if (what === label && d < 0) { const r = runs[runs.length - 1]; if (r && t - r.t < 90e3 && t < fix) { r.t = t; r.d -= d; r.n += n; } else runs.push({ t, d: -d, n }); }
  for (const r of runs) { const i = UP.findIndex((_, i) => i + r.n <= UP.length && sum(UP.slice(i, i + r.n)) === r.d); if (i >= 0) for (let j = 0; j < (r.t >= fix ? r.n : 1); j++) ok.add(i + j); }
  return sum(Object.values(a.shift?.up || {}).flatMap(l => UP.slice(1, l).filter((_, i) => !ok.has(i + 1))));
}
module.exports = { refund, buys, gardenBack, shiftBack };
