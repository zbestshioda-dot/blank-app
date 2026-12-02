'use strict';
// ↩️ admin refunds of things bought by mistake: outfits and pets. Plain rules; index.js does the mail/toast/save.
// "pet:<id>" is a pet, anything else an outfit. Returns { name, gems, price } after taking the thing back, or an error string.
function refund(x, key, OUTFITS, PETS) {
  const pet = key.startsWith('pet:'), id = pet ? key.slice(4) : key, it = (pet ? PETS : OUTFITS)[id], own = pet ? x.pets : x.outfits;
  if (!it || !(own || []).includes(id)) return pet ? 'ผู้เล่นไม่มีสัตว์ตัวนี้' : 'ผู้เล่นไม่มีชุดนี้';
  const gems = (pet ? it.gem : it.gems) || 0, price = gems ? 0 : it.price || 0;
  if (!gems && !price) return 'ของนี้ไม่ได้ซื้อมา (ได้ฟรี/รางวัล) คืนเงินไม่ได้';
  if (pet) { x.pets = x.pets.filter(k => k !== id); if (x.pet === id) x.pet = ''; if (x.pnames) delete x.pnames[id]; }
  else { x.outfits = x.outfits.filter(k => k !== id); if (x.outfit === id) x.outfit = ''; }
  x.gems = (x.gems || 0) + gems;
  return { name: it.name, gems, price };
}
// what the god-mode list offers to refund: [key, name, price, gems]
const buys = (x, OUTFITS, PETS) => [
  ...(x.outfits || []).filter(k => OUTFITS[k] && (OUTFITS[k].price || OUTFITS[k].gems)).map(k => [k, OUTFITS[k].name, OUTFITS[k].price || 0, OUTFITS[k].gems || 0]),
  ...(x.pets || []).filter(k => PETS[k] && (PETS[k].price || PETS[k].gem)).map(k => ['pet:' + k, '🐾 ' + PETS[k].name, PETS[k].gem ? 0 : PETS[k].price || 0, PETS[k].gem || 0]),
];
module.exports = { refund, buys };
