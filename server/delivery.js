'use strict';
// 🛵 delivery: what the ride to the customer costs (split out of index.js 23 Dec). The phone shows the same sum before you order: phFee() in public/phone.js
const FAR = 25;   // tiles added for the maps outside town
const BUSY = 1.3, MARKET = .9;   // the day the whole town orders food · goods from the central market
const GATE = { housing: { x: 50, y: 4 }, farm: { x: 3, y: 32 }, field: { x: 3, y: 32 }, park: { x: 55, y: 56.6 }, temple: { x: 74, y: 73.8 } };   // the road out to each of them
// from = where the rider starts (the restaurant), rider = D.RIDER, area = the map the customer is on (null = the town's streets)
function fee(from, rider, area, x, y) {
  let id = area?.id || 'town'; if (id.startsWith('yard')) id = 'housing';   // a home yard is reached through the estate street
  const gate = GATE[id], p = gate || area?.outside || { x, y };
  return Math.round(rider.baseFee + (Math.hypot(p.x - from.x, p.y - from.y) + (gate ? FAR : 0)) * rider.perTile);
}
const info = (from, rider) => ({ b: rider.baseFee, k: rider.perTile, far: FAR, gate: GATE, from: { x: from.x, y: from.y }, busy: BUSY, mk: MARKET });   // for the page
module.exports = { fee, info, FAR, GATE, BUSY, MARKET };
