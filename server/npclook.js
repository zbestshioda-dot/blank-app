'use strict';
// 🧑 NPC faces (user 21 Dec: "NPCs all look the same"): townsfolk had no hair style, face or skin, so all got the defaults.
// Each NPC gets its own, picked from its id + name (the same every time), keeping any it already has.
const HS = { m: ['m_spiky', 'swept', 'm_wild', 'topknot', 'afro', 'wavy', 'm_spiky', 'swept'], f: ['f_bob', 'pony', 'f_bun', 'wavy', 'odango', 'swept', 'pony', 'f_bob'] };
const FACE = { m: ['f1', 'f2', 'f3', 'f4', 'f10', 'f14', 'f15', 'f16', 'f18', 'f20'], f: ['f5', 'f6', 'f7', 'f8', 'f9', 'f11', 'f13', 'f17', 'f19', 'f12'] };
const SKIN = ['warm', 'warm', 'warm', 'fair', 'light', 'light', 'brown', 'dark'];
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const { npcLookOf } = require('../public/npclooks.js');
// name: the NPC's name, so a townsperson with a painted portrait wears its hair, skin and clothes (public/npclooks.js)
function vary(look, seed, g, name) {
  if (look && name) Object.assign(look, npcLookOf(name));
  if (!look || look.hs && look.face && look.skin) return look;
  const h = hash(seed), k = g === 'f' ? 'f' : 'm';
  if (!look.hs) look.hs = HS[k][h % HS[k].length];
  if (!look.face) look.face = FACE[k][(h >>> 4) % FACE[k].length];
  if (!look.skin) look.skin = SKIN[(h >>> 9) % SKIN.length];
  return look;
}
module.exports = { vary, hash };
