// 🔥 admin flying: passes through walls, water and everything, but stays on the current map
const flying = (a, isAdmin) => !!(isAdmin(a) && a.god?.fly);
const toggle = a => { a.god = a.god || {}; a.god.fly = !a.god.fly; return a.god.fly; };
// 🕊️ angel wings: always out in the air, on the ground too when switched on (God mode). Drawn by public/wings.js
const winged = (a, isAdmin) => !!(isAdmin(a) && (a.god?.fly || a.god?.wings));
const wear = a => { a.god = a.god || {}; a.god.wings = !a.god.wings; return a.god.wings; };
module.exports = { flying, toggle, winged, wear };
