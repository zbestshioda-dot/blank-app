// 🔥 admin flying: passes through walls, water and everything, but stays on the current map
const flying = (a, isAdmin) => !!(isAdmin(a) && a.god?.fly);
const toggle = a => { a.god = a.god || {}; a.god.fly = !a.god.fly; return a.god.fly; };
module.exports = { flying, toggle };
