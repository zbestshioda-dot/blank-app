'use strict';
// 🐟 dishes that take any common fish (28 Dec): a recipe may ask for a group (`any_fish: 2`) instead of one kind. The cheapest in the bag goes first,
// what the player keeps back (`no`) is never touched, dear and special fish are in no group. Rules only; the groups themselves = ANY in data_craft.js.
module.exports = ANY => {
  const kinds = (k, inv, no, ITEMS) => ANY[k].ids.filter(id => (inv[id] || 0) > 0 && !no.includes(id)).sort((x, y) => ITEMS[x].base - ITEMS[y].base);
  const has = (k, inv, no, ITEMS) => ANY[k] ? kinds(k, inv, no, ITEMS).reduce((s, id) => s + inv[id], 0) : inv[k] || 0;
  // n plates of r out of this bag → { used: { id: how many }, comps: [[what is seen on the stove, its steps, the group it came from]] }, or null when something is missing
  function take(r, inv, n, ITEMS, no = []) {
    const used = {}, comps = [];
    for (const [k, q] of Object.entries(r.in)) {
      let left = q * n; if (has(k, inv, no, ITEMS) < left) return null;
      const L = ANY[k] ? kinds(k, inv, no, ITEMS) : [k]; comps.push([L[0], r.ops[k] || [], ANY[k] ? k : '']);
      for (const id of L) { const x = Math.min(left, inv[id]); if (x > 0) { used[id] = (used[id] || 0) + x; left -= x; } }
    }
    return { used, comps };
  }
  const base = (k, ITEMS) => (ANY[k] || ITEMS[k]).base;
  return {
    take, spare: (k, inv, no, ITEMS) => ANY[k] ? kinds(k, inv, no, ITEMS)[0] : undefined,
    can: (r, inv, ITEMS) => Object.entries(r.in).every(([k, q]) => has(k, inv, [], ITEMS) >= q),
    cost: (r, ITEMS) => Object.entries(r.in).reduce((s, [k, q]) => s + Math.ceil(base(k, ITEMS) * 1.3) * q, 0),   // what the kitchen counts for the ingredients: a group has one price, so a cheap fish is no gold mine
    back: (c, r) => c.used || Object.fromEntries(Object.entries(r?.in || {}).filter(([k]) => !ANY[k]).map(([k, q]) => [k, q * (c.n || 1)])),   // an order broken off by a restart: what goes back into the bag
    no: v => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string').slice(0, 80),
  };
};
