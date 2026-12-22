// 🔥 admin flying: passes through walls, water and everything, but stays on the current map
const flying = (a, isAdmin) => !!(isAdmin(a) && a.god?.fly);
const toggle = a => { a.god = a.god || {}; a.god.fly = !a.god.fly; return a.god.fly; };
// 🕊️ wings a player can own (a.wgs) and wear (a.wgo): the top prize of the gacha machine. For show: nobody flies with them but admins, who have them on in the air, on the ground too when switched on (God mode). Drawn by public/wings.js
const WINGS = { angel: { name: 'ปีกนางฟ้า', icon: '🕊️' } };
const winged = (a, isAdmin) => !!((a.wgs || []).includes(a.wgo) || isAdmin(a) && (a.god?.fly || a.god?.wings));
const putOn = (a, id) => (a.wgo = id && (a.wgs || []).includes(id) && a.wgo !== id ? id : '');   // the same one again = off
const wear = a => { a.god = a.god || {}; a.god.wings = !a.god.wings; return a.god.wings; };
module.exports = { WINGS, flying, toggle, winged, wear, putOn };
