'use strict';
// 🛵 riding pillion / in a friend's car: hop on with no asking; the driver can fling passengers off (rest button).
// seats a vehicle has for passengers (k = vehicle id, V = D.VEHICLES)
const seatsOf = (V, k) => { const v = V[k]; return !v ? 0 : v.kind === 'moto' ? (k === 'escoot' || v.mount ? 0 : 1) : v.kind === 'car' ? (k === 'van' || k === 'limo' ? 5 : k === 'sports' || v.gem ? 1 : 3) : 0; };
const NEAR = 6;   // tiles: how close the rider must stand to hop on
// why a rider can't hop on now ('' = ok): seats = free seats total, taken = passengers already on, far = distance, busy = rider can't move (down, jail, haunted house, already a passenger)
function hopWhy({ seats, taken, far, busy, driverBusy }) {
  if (!seats) return 'noseat';
  if (busy) return 'busy';
  if (driverBusy) return 'gone';
  if (taken >= seats) return 'full';
  if (far > NEAR) return 'far';
  return '';
}
// where flung passengers land: spread to the sides and back of the driver, i = passenger number
const FLING = [[-1.4, .6], [1.4, .6], [0, 1.4], [-1.4, -.6], [1.4, -.6]];
const flingTo = (x, y, i) => { const [dx, dy] = FLING[i % FLING.length]; return { x: x + dx, y: y + dy }; };
module.exports = { seatsOf, hopWhy, flingTo, NEAR };
