'use strict';
// Job missions: at least 20 per career, picked at random. Each is a short story played out in the town itself (no pop-up
// mini-games): walk somewhere, search for something, pick things up, hand something over, work on the spot,
// catch a runaway animal, walk someone somewhere, or talk to someone and give the right answer.
//
// steps (where = a place name below, 'far' = somewhere 30–90 steps from the previous point, 'near' = 6–18 steps away):
//   ['go', where, text]                              walk there
//   ['find', where, icon, text]                      something hidden around there (you only see it up close; a ring on the map)
//   ['collect', where, n, icon, text]                n things scattered around there
//   ['deliver', where, who, text]                    a person waits there; walk up to them
//   ['work', where, seconds, icon, text]             stay on the spot until the job is done (stepping away pauses it)
//   ['chase', where, animal, text]                   an animal (pet sprite) that runs away from you; corner it and grab it
//   ['escort', where, to, who, text]                 pick someone up and walk them to `to` (they follow you, and wait if you run off)
//   ['talk', where, who, question, [answers], right] a person asks you something; the wrong answer costs time
// who = 'm:name' (man) | 'f:name' (woman) | 'o:name' (old) | 'k:name' (kid)
const PLACES = {
  hospital: 'door_hospital', bank: 'door_bank', school: 'door_school', office: 'door_office', police: 'door_police', market: 'market',
  warehouse: 'door_warehouse', restaurant: 'door_restaurant', kitchen: 'door_kitchen', rider: 'door_rider', fashion: 'door_fashion',
  cstore: 'door_cstore', cstore3: 'door_cstore3', furnshop: 'door_furnshop', barber: 'door_barber',
  toolshop: 'door_toolshop', dealer: 'door_dealer', pet: 'door_pet1', pet2: 'door_pet2', square: 'square', fishclub: 'fishclub', housing: 'gate_housing', temple: 'gate_temple', flower: 'door_flower', park: 'ride_ferris', farm: 'ranch', bar: 'door_bar', bakery: 'door_bakery',
};
const PAY = { templeboy: .8, undertaker: 1.05, mechanic: 1.05, thug: .95, photographer: 1.5, courier: 1, teacher: 1.05, detective: 1.25, office: 1.1, merchant: 1, chef: 1, doctor: 1.3, police: 1.05, beggar: .65, rider: 1, bartender: 1.2 };

const { M } = require('./missions_jobs')();   // 📋 the missions of each job: steps, words, pay
require('./missions_more')({ M });   // ➕ more missions for each job
require('./missions_detective')({ M });   // 🕵️ the private detective
require('./missions_monk')({ M, PAY });   // 🙏 the monk and the rancher
require('./missions_cashier')({ M, PAY });   // 🧾 missions that were only walk and wait, the cashier
require('./missions_games')({ M });   // 🎮 which step has a game or a chase
// a 'go' step to a building's door is done already when you stand inside that building (out = the room's door point outside)
const insideTarget = (c, out) => !!(c && c.k === 'go' && (c.area || 'town') === 'town' && out && Math.hypot(out.x - c.x, out.y - c.y) < 2.5);
// where a step at a station really is: the nearest tile you can walk to. A gate that takes you through as you walk in (gate_housing) keeps its people 3 tiles down the path, or you are in the village before you can talk (bug 25 Dec)
const WALK_IN = ['gate_housing'], GATE_FREE = 3.4;
function spotAt(st, tiles) {
  const gate = WALK_IN.includes(st.id), y0 = st.y + (gate ? GATE_FREE : 0); let bd = 1e9, nb = null;
  for (const [tx, ty] of tiles) { const d = Math.hypot(tx + .5 - st.x, ty + .5 - y0); if (d < bd) { bd = d; nb = [tx + .5, ty + .5]; } }
  return nb && (gate || bd > 1) ? nb : [st.x, st.y];
}
module.exports = { M, PLACES, PAY, insideTarget, spotAt, WALK_IN };
