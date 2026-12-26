'use strict';
// 🖼️ which picture stands behind each scene. A part of server/mainstory.js: runs once, at its place in the list there (the order matters).
module.exports = ({ CH, S2, or }) => {

// 🖼️ which picture stands behind each scene (or = the drawing we wait for, else the one shown until then: storyscene.js)
const NUM = or('x_ticket', 'n_ticket_wake');   // the ticket filling up
// season 1: chapter → step; [step, option 1, option 2 …] where the choice leads somewhere else (null = stays)
const S1_ART = [
  ['n_ticket_wake', 'ch1_hosp', 'ch1_hosp', 'n_ticket_somjai', 'ch1', 'n_sign', NUM],
  ['t_joe_48', 'n_joe_cafe', 'n_joe_cafe', 'n_sign', 'ch2_pier', or('x_rain_room', 'n_ticket_wake')],
  ['t_choei_12', 't_mprang_27', or('x_mprang_sweet', 't_mprang_27'), 'ch3', ['n_flashlight', or('x_seat13', 'n_bus_night'), or('x_mprang_hug', 't_mprang_56')], 'ch3_choei'],
  ['n_detective', 'n_detective', ['n_detective', null, 't_detective_30', 'n_tonkla_night'], or('x_library', 'ch4'), 't_may_19', NUM],
  ['n_fortune', 'ch5_temple', ['ch5_temple', 't_may_46', 't_joe_48', 't_tonkla_32', 't_doctor_24'], ['ch5', 't_fortune_18', or('x_fountain_two', 'ch5'), 'n_bbq'], or('x_reflection', 'ch5')],
  ['t_somjai_18', 'n_porch_cry', 'n_porch_cry', ['n_porch_cry', 'ch6', null, 't_detective_39'], 'ch6_merit', or('x_choei_house', 't_mprang_41')],
  ['t_dam_37', 't_dam_12', 'ch7', 'n_underwater', ['ch7', or('x_save_dam', 'ch7'), null, 't_dam_62'], 'ch7_pier'],
  ['n_bakery_star', 't_choei_60', 'n_town', 'n_bus_night', ['n_bus_night', null, null, null, 'n_choei_bus', 'n_drive_bus']],
];
S1_ART.forEach((c, i) => c.forEach((p, k) => { const [b, ...o] = [].concat(p), st = CH[i].steps[k]; st.bg = b; o.forEach((x, n) => { if (x) st.opts[n].bg = x; }); }));
const bgOf = (ch, st) => CH[ch]?.steps[st]?.bg || 'n_welcome';
// season 2, in step order (null = the picture written on the step)
const S2_ART = { 11: ['n_choei_shelter', 'n_watch', 'n_fortune_letter', 's2_watch'], 12: ['n_doctor', 'n_bakery_star', 'n_joe_bench', 'n_joe_bench'],
  13: [or('x_dam_bar', 't_dam_1'), 'n_cave_runes', 'n_crystal_gear', 's2_ch12'], 14: ['n_tonkla_night', 'n_tv_317', null, null], 15: [or('x_market_crack', 's2_rift_boss'), or('x_somjai_gate', 't_somjai_18'), null, 'n_somjai_hug'],
  16: ['n_fair_star', null, 's2_end_shadow', null], 17: ['n_all_pier', 'n_all_pier', 's2_ch14'], 18: ['n_pier_dawn'] };
for (const c of S2) (S2_ART[c.ch] || []).forEach((b, i) => { if (b && c.steps?.[i]) c.steps[i].bg = b; });
{ const c18 = S2.find(c => c.ch === 18); if (c18) { c18.bg = 'n_pier_dawn'; c18.choices.find(x => x.id === 'dawn_tears').bg = 'n_stars'; } }   // the season's last sunrise
{ const o = S2.find(c => c.ch === 16)?.steps[3]?.opts?.find(x => x.id === 'embrace'); if (o) o.bg = 'n_shadow_hug'; }   // 🎬 hugging your own shadow (moving scene)

return { bgOf };
};
