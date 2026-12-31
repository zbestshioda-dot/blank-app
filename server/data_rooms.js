'use strict';
// 🚪 every room inside the buildings, laid out in slots. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ ATLAS, B, BUILDINGS, HOUSE_PRICES, HOUSE_RENT, HOUSE_SPRITES, RX0, SPR, STATIONS, TEMPLE, get, rect, set }) => {
// ================================================================= interiors
// Every enterable building has a room. Furniture is real: solid pieces block movement
// (on the server too). Layout entries: [sprite, x, y(bottom), solid?] relative to the room.
// 🏋️ gym machines (per real second while working out). cap: +1 to the energy ceiling every `cap` seconds, up to 100 + max.
// The extra ceiling fades back to 100 when you stop training (index.js gymDecay)
const GYM = {
  tread: { name: 'ลู่วิ่ง', icon: '🏃', energy: -.25, health: .06, happy: .02, cap: 40, max: 15, desc: 'วิ่งเพิ่มเพดานพลังงานถึง 115 + สุขภาพ' },
  bike:  { name: 'จักรยานออกกำลัง', icon: '🚴', energy: -.18, health: .03, happy: .02, cap: 30, max: 60, desc: 'ปั่นเพิ่มเพดานพลังงานได้สูงสุด 160' },
  bench: { name: 'ม้านั่งยกน้ำหนัก', icon: '🏋️', energy: -.3, health: .14, happy: .04, desc: 'ยกเวทเพิ่มสุขภาพเร็ว (ไม่เพิ่มเพดาน)' },
  yoga:  { name: 'เสื่อโยคะ', icon: '🧘', energy: .12, health: .03, happy: .12, desc: 'โยคะผ่อนคลาย ฟื้นพลังงานและความสุข' },
};
// 🎟️ Town Pass: one season per Thai calendar month. 1 point per minute of real play; every `pts` points = 1 tier.
// outfit: { '2026-12': '<outfit id>' } = the premium tier-30 outfit of that month (missing → 💎200 instead)
const PASS = { from: Date.parse('2026-12-01T00:00:00+07:00'), thb: 59, tiers: 30, pts: 40, refund: 200, ofGems: 200, outfit: { '2026-12': 'passdec', '2027-01': 'passjan' },
  pet: { '2027-01': 'luckygoat' }, petT: 20, ofPet: 100,   // 🐐 a pet of the month beside the premium tier-20 reward (owned already → 💎100)
  free: Array.from({ length: 30 }, (_, i) => { const t = i + 1; return t % 10 === 0 ? { eggs: 1 } : t % 5 === 0 ? { gems: 5 } : { money: 500 * Math.ceil(t / 3) }; }),
  prem: Array.from({ length: 30 }, (_, i) => { const t = i + 1; return t === 30 ? { outfit: 1, gems: 100 } : t % 10 === 0 ? { eggs: 2, gems: 20 } : t % 5 === 0 ? { gems: 30 } : t % 2 ? { gems: 10 } : { money: 3000 * Math.ceil(t / 5) }; }) };
const GYM_PASS = { price: 150, hours: 24 };   // 🎫 day pass: bought on the first machine you step on, good for 24 real hours
const GYM_SPR = { x_treadmill: 'tread', x_ebike: 'bike', x_wbench: 'bench', x_yoga: 'yoga' };
const GYM_GRACE = 2 * 3600e3, GYM_FADE = 20 * 60e3;   // the extra ceiling holds 2 hours after the last workout, then loses 1 every 20 minutes back to 100
const ROOM_SIZE = { mayorhome: [16, 11], gym: [16, 12], condo: [16, 12], condounit: [16, 11], inn: [16, 12], office: [16, 12], hospital: [16, 11], house: [14, 10], casino: [16, 12], arcade: [16, 12], bar: [16, 12] };
// Mount static decorations on the back wall. Reserve the door and plaque first.
const wallItems = new Set(('i_lantern i_clock x_keys x_wclock f_window x_board x_clock i_calendar f_pictures f_firstaid f_corkboard x_aircon x_cuffs x_alarm i_hanging x_hood x_mirror x_curtain i_poster c_clock c_cctv c_fan c_notice f_mirror cz_sign ad_neon l_board br_neon br_shelf br_dart bk_sign cl_board gr_neon mh_portrait mh_map hf_photos hf_clock hf_wreath hy_lantern hf_portrait f_extinguisher x_ext mh_clock').split(' '));
function mountDecor(items, kind) {
  if (['house', 'ghq', 'condounit'].includes(kind)) return items;
  return items.map(item => {
    const [key, x] = item;
    if (!wallItems.has(key) && !(item[2] < 1.3 && /^(x_tools|x_helmets)$/.test(key))) return item;
    let anchor = x;
    if (key === 'ad_neon') anchor = 4;
    if (key === 'l_board') anchor = 9.5;
    if (key === 'br_dart') anchor = 8.35;
    if (kind === 'bar' && key === 'i_lantern' && x < 4) anchor = 2.3;
    if (kind === 'barber' && key === 'i_poster' && x < 6) anchor = 5.65;
    return [key, anchor, .95, false, 'wall'];
  });
}
function roomProp([key, x, y, , mount], rx, ry) {
  return mount ? [key, rx + x, ry + y, mount] : [key, rx + x, ry + y];
}
const SOFT = /rug|window|pictures|clock|welcome|bed|chair|beanbag|curtains|picture/;
const LAYOUT = {
  // 🎨 Piak's paint garage (14x10, art: tools/add_garage.py): spray-can shelf, tyre rack, the neon counter (paint here), tool chest and
  // compressor along the back; a car up on the two-post lift, the engine bench and paint tins in front
  // 🏛️ the mayor's residence: desk between the flags at the top, lounge on the right, reception + meeting table on the left, a red carpet from the door between two pillars
  mayorhome: [['mh_portrait', 4.2, 1.85, false], ['mh_map', 12.0, 1.85, false], ['mh_clock', 6.4, 1.85, false], ['mh_podium', 3.0, 3.5], ['mh_flag', 5.7, 3.6], ['mh_chair', 8, 3.0],
    ['mh_desk', 8, 4.1], ['mh_flag', 10.3, 3.6], ['mh_shelf', 12.2, 3.3], ['mh_safe', 14.2, 3.4], ['mh_reception', 3.3, 6.3], ['mh_sofa', 12.3, 6.4], ['mh_tea', 12.3, 7.7],
    ['mh_meet', 3.3, 8.9], ['mh_carpet', 8, 9.1, false], ['mh_pillar', 5.9, 9.7], ['mh_pillar', 10.1, 9.7], ['mh_box', 11.1, 9.6], ['mh_palm', 12.7, 9.8], ['mh_lamp', 14.4, 9.7]],
  garage: [['gr_spray', 1.7, 2.8], ['gr_tires', 3.5, 2.9], ['gr_neon', 7, 2.2], ['gr_chest', 10.2, 2.7], ['gr_compressor', 12.3, 3.3],
    ['gr_lift', 3.4, 7.3], ['w_sedan_s', 5.2, 6.5, false], ['gr_lift', 7.0, 7.3], ['gr_bench', 11.4, 6.9], ['gr_buckets', 9.4, 8.6, false], ['gr_buckets', 1.6, 8.6, false]],
  // 🏋️ gym (16x12): lockers, mirrors, clock and water along the back wall; treadmills and bikes in the front row, weight benches
  // and yoga mats behind; the machines are not solid (players stand on them to work out, see GYM)
  gym: [['x_lockers', 1.9, 2.8], ['x_mirror', 4.2, 2.6, false], ['x_mirror', 5.4, 2.6, false], ['x_wclock', 8, 1.0, false], ['x_mirror', 10.6, 2.6, false], ['x_mirror', 11.8, 2.6, false],
    ['f_water', 14.4, 2.6], ['x_treadmill', 3.0, 5.8, false], ['x_treadmill', 5.6, 5.8, false], ['x_ebike', 10.4, 5.8, false], ['x_ebike', 13.0, 5.8, false],
    ['x_wbench', 3.0, 8.9, false], ['x_wbench', 5.6, 8.9, false], ['x_yoga', 10.4, 8.9, false], ['x_yoga', 13.0, 8.9, false], ['x_plant', 1.5, 11.0], ['x_plant', 14.5, 11.0]],
  // 🏢 condo lobby (16x12): mailboxes, the reception counter and a notice board along the back wall, two lifts and the parcel
  // shelf on the right behind the key-card gates, a lounge (sofa, rug, lamp, plant) on the left, a water dispenser, plants by the door
  condo: [['cl_mail', 1.9, 2.5], ['cl_counter', 4.7, 2.75], ['cl_board', 7.6, 1.5, false], ['cl_elev', 10.4, 2.35], ['cl_elev', 12.3, 2.35], ['cl_parcel', 14.05, 2.65],
    ['cl_gate', 11.35, 5.3, false], ['cs_rug_loft', 3.6, 9.5, false], ['cl_sofa', 3.6, 7.7], ['cl_table', 3.6, 9.1, false], ['cl_lamp', 1.5, 7.6], ['x_plant', 6.0, 7.7],
    ['cl_water', 14.3, 7.9], ['x_plant', 5.9, 11.0], ['x_plant', 10.1, 11.0]],
  // 🏢 a condo room (16x11), studio style: bathroom door, kitchenette, fridge, air-con, the city window, the balcony door and the
  // wardrobe along the back wall; TV corner and dining table on the left, sofa on a rug in the middle, the bed and a desk on the
  // right, shoe rack by the door. cs_*_min are swapped for the renter's style (bed, sofa, rug) by the client
  condounit: [['cu_bathdoor', 1.9, 2.45, false], ['cu_kitchen', 4.1, 2.75], ['cu_fridge', 5.95, 2.6], ['cu_ac', 7.3, 1.3, false], ['cu_window', 9.1, 2.2, false],
    ['cu_balcony', 11.35, 2.55, false], ['cu_wardrobe', 13.95, 2.75], ['cs_rug_min', 8.6, 8.4, false], ['cs_sofa_min', 8.6, 6.6], ['cs_bed_min', 13.45, 6.9],
    ['cl_lamp', 11.55, 6.0], ['cu_desk', 13.55, 9.95], ['cu_tv', 3.9, 6.7], ['cu_dining', 3.3, 9.7], ['cu_shoes', 5.6, 10.05], ['x_plant', 11.0, 10.0]],
  office: [['f_window', 12, 1.1], ['f_reception', 8, 2.4], ['f_filing_grey', 1.6, 2.6], ['x_vending', 14.2, 2.7], ['x_drinkfridge', 12.6, 2.6], ['x_plant', 1.6, 10.7], ['f_water', 14.4, 10.7], ['x_wclock', 10.2, 1.0, false], ['f_corkboard', 5.5, 1.15, false], ['x_aircon', 8, 0.18, false], ['f_extinguisher', 3.2, 2.4], ['x_coatrack', 12.6, 10.8], ['x_magrack', 3.6, 10.8], ['x_fern', 9.6, 10.8]],
  warehouse: [['x_storage', 2.4, 2.7], ['x_mshelf2', 4.6, 2.7], ['f_cabinet', 7, 2.3], ['x_storage', 9.6, 2.7], ['x_water', 9.3, 5.6], ['x_crate', 2.0, 5.6], ['crate', 3.4, 5.6], ['x_fruit', 11.4, 5.6], ['x_eggs', 2.2, 8.7], ['x_cart2', 4.4, 8.7], ['barrel', 9.6, 8.6], ['x_drum', 10.6, 8.7], ['i_rice_sack', 11.6, 8.6, false], ['x_tires2', 12.5, 8.7]],
  fashion: [['x_shoes', 2.4, 2.7], ['x_bags', 4.6, 2.7], ['x_cashdesk', 7, 2.5], ['x_mirror', 9.4, 2.6], ['x_curtain', 11.6, 2.7], ['x_clothes', 3, 5.8], ['x_clothes', 11, 5.8], ['f_rug_round', 7, 6.6], ['x_mannequin2', 5.0, 6.6], ['x_mannequin3', 9.0, 6.6], ['x_hats', 1.6, 8.8], ['x_jewelcase', 3.6, 8.7], ['x_hats2', 12.4, 8.8], ['x_fabric', 10.6, 8.8], ['i_poster', 5, 1.05, false], ['x_wclock', 9.4, 0.95, false], ['x_pos', 7.6, 1.75, false]],
  rider: [['f_window', 10.5, 1.1], ['x_pcdesk2', 7, 2.5], ['x_lockers', 2.4, 2.6], ['x_water', 4.5, 2.6], ['f_coffee', 10.4, 2.6], ['x_vending', 12.2, 2.8], ['x_helmets', 4.4, 1.0, false], ['x_moto', 3.2, 6.2], ['f_rug_round', 7, 6.4], ['x_tirerack2', 11.6, 6.0], ['f_bench_back', 9.4, 8.95, false], ['f_plant', 1.6, 8.7], ['i_bike', 4, 8.6, false], ['x_airpump', 12.4, 8.8], ['x_wclock', 7, 0.95, false]],
  dealer: [['x_cardesk', 7, 2.4], ['w_sports_s', 3.2, 5.6], ['w_suv_s', 10.8, 5.6], ['w_cruiser_s', 2.6, 8.7], ['w_sport_s', 11.4, 8.7], ['x_plant', 1.5, 2.7], ['x_keys', 9.6, 1.1, false], ['x_tirerack2', 12.0, 2.7], ['x_tools', 8.8, 5.85, false], ['x_aboard2', 9.0, 8.8, false], ['x_wclock', 4.6, 1.0, false]],
  toolshop: [['x_toolbox', 2.2, 2.6], ['x_mshelf', 4.3, 2.7], ['x_cashdesk', 7, 2.5], ['x_workbench', 9.6, 2.6], ['f_shelf_c', 11.9, 2.8], ['x_storage', 2.4, 5.7], ['x_ladder2', 4.5, 5.7], ['x_barrow', 11.6, 5.7], ['x_seeds', 9.6, 5.7, false], ['x_bucket2', 12.2, 8.45], ['x_jack', 3.6, 8.4], ['x_ghose', 10.5, 8.45], ['x_tools', 1.9, 8.4], ['i_lantern', 5.45, 0.65, false], ['i_clock', 9.4, 1.0, false]],
  restaurant: [['x_coffeebar', 3.9, 2.5], ['x_counter', 7, 2.4], ['x_cakecase', 9.9, 2.5], ['x_drinkfridge', 12.1, 2.7], ['x_wclock', 5.4, 0.95, false], ['i_hanging', 12.6, 1.25, false], ['x_cafeset', 3.4, 5.7], ['x_cafeset', 10.6, 5.7], ['x_cafeset', 3.4, 8.6], ['x_cafeset', 10.6, 8.6], ['x_menu', 5.4, 9.15, false], ['x_bell', 7.9, 1.75, false]],
  kitchen: [['x_oven', 1.9, 2.6], ['x_hood', 3.5, 1.45, false], ['x_souppot', 3.5, 2.6], ['f_stove', 5.0, 2.6], ['x_prep', 7.0, 2.5], ['i_clock', 7.0, 1.0, false], ['x_sink', 10.2, 2.5], ['x_dishrack', 9.7, 1.95, false], ['f_fridge', 12.4, 2.6], ['x_breadrack', 1.8, 5.6], ['f_bench', 12.0, 5.8], ['x_tray', 12.0, 4.95, false], ['x_freezer', 2.0, 8.7], ['x_ice', 3.6, 8.8], ['i_rice_sack', 4.7, 8.7], ['x_ext', 12.6, 8.7]],   // everything along the walls, the middle stays free to run through
  hospital: [['f_reception2', 3.5, 2.5], ['x_medcab', 1.6, 2.7], ['f_window', 6.4, 1.1], ['f_firstaid', 9.2, 1.1, false], ['x_medfridge', 5.6, 2.8], ['x_waitseats', 2.75, 6.15], ['x_waitseats', 2.75, 8.35], ['x_plant', 5.2, 9.8], ['x_wheelchair2', 14.3, 9.85], ['x_iv', 14.5, 6.3], ['x_monitor', 9.75, 3.0], ['x_monitor', 12.25, 3.0], ['x_stretcher', 5.35, 5.85, false], ['f_water', 5.25, 8.35, false], ['x_xray', 14.4, 2.7], ['x_clock', 4.0, 1.0, false], ['i_bin_blue', 1.6, 9.85, false], ['x_magrack', 1.6, 4.6]],
  school: [['x_board', 7, 1.15, false], ['x_tdesk', 7, 2.6], ['f_books', 1.8, 2.6], ['f_bookshelf_wide', 3.8, 2.6], ['x_globe', 12.6, 5.0], ['x_cubby', 12.0, 2.7], ['x_locker', 1.6, 5.4], ['x_locker', 1.6, 7.6], ['x_clock', 11.0, 1.0, false], ['i_calendar', 5.34, 0.7, false], ['x_plant', 12.6, 8.8]],
  police: [['x_pdesk', 7, 2.4], ['x_lockers', 2.2, 2.6], ['f_filing_grey', 4.2, 2.6], ['x_radio', 9.4, 2.7], ['f_corkboard', 10.4, 1.15, false], ['x_cuffs', 5.4, 1.15, false], ['x_alarm', 12.4, 1.2, false], ['x_pcdesk2', 3.0, 5.6], ['f_bunk', 11.5, 7.4], ['f_bunk2', 9.5, 7.4], ['x_metaldoor', 12.2, 4.6], ['x_cones', 2.2, 8.8], ['x_barricade', 4.4, 8.8], ['f_plant', 12.6, 8.7], ['x_wclock', 7, 0.95, false]],
  bank: [['x_safe', 1.6, 2.7], ['x_bankcounter', 4.5, 2.4], ['x_bankcounter', 7, 2.4], ['x_bankcounter', 9.5, 2.4], ['x_vault', 12.0, 2.6], ['x_clock', 7, 0.95, false], ['f_rug_blue', 7, 6.6], ['x_waitseats', 2.6, 6.2], ['x_waitseats', 11.4, 6.2], ['x_atm', 1.6, 8.8], ['x_atm', 2.8, 8.8], ['x_plant', 12.4, 8.8], ['x_magrack', 10.6, 8.8], ['f_pictures', 4.7, 1.05], ['f_pictures', 10, 1.05]],
  // the four convenience-store branches (the counter is always top centre, where the till station stands)
  cstore: [['c_cashier', 7, 2.5], ['c_hotdog', 3.6, 2.6], ['c_coffee', 9.6, 2.3], ['c_fridge', 12.05, 2.9], ['c_icebox', 1.9, 2.6], ['c_chips', 2.6, 5.7], ['c_noodles', 11.4, 5.7],
    ['c_bread', 2.9, 8.4], ['c_cans', 11.1, 8.4], ['c_atm', 4.8, 8.8], ['c_umbrella', 9.3, 9.0], ['c_rug1', 7, 9.45, false], ['c_clock', 7, 0.57, false], ['c_cctv', 1.3, 1.2, false]],
  cstore2: [['c_cashier', 7, 2.5], ['c_fridge', 1.6, 2.9], ['c_fridge', 3.6, 2.9], ['c_deli', 10.6, 2.7], ['c_toiletry', 2.8, 5.8], ['c_freezer', 11.2, 5.8],
    ['c_cans', 2.9, 8.4], ['c_fruit', 5.0, 8.6], ['c_cart', 10.2, 8.9], ['c_water', 12.6, 8.7], ['c_rug2', 7, 9.45, false], ['c_clock', 7, 0.57, false], ['c_cctv', 12.8, 1.2, false]],
  cstore3: [['c_cashier', 7, 2.5], ['c_lottery', 3.5, 2.7], ['c_safe', 1.5, 2.6], ['c_giftcards', 9.1, 2.4], ['c_shelfred', 11.4, 2.7], ['c_chips', 2.6, 5.8], ['c_bread', 11.4, 5.8],
    ['c_noodles', 2.6, 8.4], ['c_hotdog2', 11.0, 8.6], ['c_icecream', 12.5, 8.7], ['c_stool', 4.8, 8.9], ['c_rug1', 7, 9.45, false], ['c_clock', 4.6, 1.0, false], ['c_fan', 12.6, 1.3, false]],
  cstore4: [['c_cashier', 7, 2.5], ['c_cups', 9.4, 2.4], ['c_coffee', 10.5, 2.3], ['c_fridge', 12.05, 2.9], ['c_atm', 1.4, 2.8], ['c_bags', 2.8, 2.8], ['c_chips', 2.6, 5.8], ['c_boxes', 11.6, 6.0],
    ['c_toiletry', 2.8, 8.4], ['c_freezer', 11.2, 8.4], ['c_mop', 5.0, 8.9], ['c_bin', 8.9, 9.0], ['c_rug2', 7, 9.45, false], ['c_clock', 7, 0.57, false], ['c_notice', 4.6, 1.6, false]],
  // pet shop: aquarium and shelves along the back, baskets and a rug on the floor (the live pets are drawn by the client); sales desk top centre
  petshop: [['x_cashdesk', 7, 2.5], ['f_window', 3.6, 1.1], ['f_window', 10.4, 1.1], ['x_wclock', 7, 0.95, false], ['f_aquarium', 2.05, 2.7], ['x_aquarium', 12.0, 2.7],
    ['f_rug_round', 7, 7.2, false], ['x_shelf_s', 1.6, 8.8], ['x_shelf_s', 12.4, 8.8], ['f_plant', 4.6, 9.0], ['f_plant2', 9.4, 9.0],
    ['i_pricestand', 5.2, 5.2, false], ['i_pricestand', 8.8, 5.2, false]],
  // pet shop branch 2: its own look (blue rug, aquariums swapped, cat statue and ferns)
  petshop2: [['x_cashdesk', 7, 2.5], ['f_window', 3.6, 1.1], ['f_window', 10.4, 1.1], ['x_wclock', 7, 0.95, false], ['x_aquarium', 2.0, 2.7], ['f_aquarium', 11.95, 2.7],
    ['x_fern', 4.2, 2.7], ['x_plant', 9.8, 2.7], ['f_rug_blue', 7, 7.2, false], ['x_mshelf', 1.9, 8.8], ['x_shelf_s', 12.4, 8.8], ['o_catstatue', 4.6, 9.0], ['x_fern', 9.4, 9.0],
    ['i_pricestand', 5.2, 5.2, false], ['i_pricestand', 8.8, 5.2, false]],
  // plant nursery: cooler and flower stand behind the desk, shelves of pots down both walls, two display beds in the middle, trees and palms in the corners
  plantshop: [['x_cashdesk', 7, 2.5], ['f_window', 3.6, 1.1], ['f_window', 10.4, 1.1], ['x_wclock', 7, 0.95, false],
    ['x_flowerfridge', 1.9, 2.8], ['x_flowers', 12.2, 2.8], ['x_fern', 4.6, 2.8], ['x_plant', 9.4, 2.8],
    ['f_shelf_pots', 1.9, 5.3], ['x_vases', 1.7, 7.3], ['f_shelf_pots', 12.1, 5.3], ['x_ferns', 12.0, 7.3],
    ['flowerbed', 4.9, 6.8, false], ['flowerbed2', 9.1, 6.8, false],
    ['x_tree', 2.0, 9.1], ['o_potpalm', 12.2, 9.2], ['x_hosereel', 4.4, 9.1], ['x_bucket2', 9.6, 9.2], ['i_pricestand', 5.9, 9.0, false], ['i_pricestand', 8.1, 9.0, false], ['f_welcome', 7, 9.55, false]],
  // furniture showroom: sofa corner, bedroom set, dining set and lamps on display; the sales desk is top centre
  furnshop: [['x_cashdesk', 7, 2.5], ['f_window', 3.4, 1.1], ['f_window', 10.6, 1.1], ['x_wclock', 7, 0.95, false], ['f_bookshelf_wide', 2.2, 2.7], ['x_sideboard', 12.2, 2.6],
    ['f_rug_red', 3.4, 6.3], ['f_sofa_red', 3.4, 5.6], ['f_armchair', 5.4, 6.2], ['f_floorlamp', 1.4, 6.0], ['f_bed_pink', 11.4, 5.9], ['f_drawer', 12.4, 5.6], ['x_flamp', 9.6, 5.8],
    ['f_table_chairs', 3.4, 8.9], ['x_lsofa', 10.8, 8.9], ['f_plant', 1.6, 8.8], ['f_plant2', 12.5, 8.8], ['i_pricestand', 5.6, 8.9, false], ['i_pricestand', 8.8, 8.9, false]],
  // hair salon: three styling chairs with mirrors along the left, wash basin and dryer on the right, waiting sofa by the door
  barber: [['x_cashdesk', 7, 2.5], ['x_wclock', 7, 0.95, false], ['f_mirror', 1.4, 2.6], ['f_mirror', 3.0, 2.6], ['f_mirror', 4.6, 2.6], ['x_shelf_s', 10.2, 2.7], ['f_shelf_jars', 11.95, 2.4],
    ['x_barstool', 1.4, 4.4], ['x_barstool', 3.0, 4.4], ['x_barstool', 4.6, 4.4], ['x_sink', 11.1, 5.6], ['x_dryer', 12.6, 7.6], ['x_fan', 9.6, 7.8], ['x_bonsai', 1.4, 8.8],
    ['x_sofa2', 4.6, 8.9], ['f_plant', 12.4, 8.8], ['i_poster', 5, 1.05, false], ['i_poster', 9.6, 1.05, false], ['x_magrack', 9.4, 8.9]],
  // a small home: bedroom (top left), living room (middle), bathroom (top right), kitchen (bottom left); bought furniture fills its own spots (client FURN_POS)
  // a new home comes empty: only the bed (plus windows and the doormat) — everything else is bought and placed by the owner
  house: [['f_window', 6.9, 1.1], ['f_window_flower', 11.2, 1.15, false], ['f_welcome', 7, 9.25]],
  // 🎰 casino: cashier top centre under the jackpot sign, slot machines top left, bar top right, roulette / blackjack in the middle,
  // hi-lo and poker at the bottom, a red carpet up the middle from the door (kept clear)
  // 🕹️ game centre: claw machines top left, prize counter top centre, racing seats top right; hoops, dance pad, pinball,
  // whack-a-mole and air hockey across the middle; a ball pit, slide and play mat for kids at the bottom; the aisle from the door is kept clear
  arcade: [['ad_claw', 1.5, 3.2], ['ad_claw', 3.0, 3.2], ['ad_claw', 4.5, 3.2], ['ad_counter', 8, 3.0], ['ad_token', 10.4, 2.8], ['ad_race', 12.4, 3.6], ['ad_race', 14.2, 3.6],
    ['ad_neon', 8, 6.2, false], ['ad_hoop', 1.6, 7.2], ['ad_hoop', 2.7, 7.2], ['ad_dance', 4.9, 7.0], ['ad_pinball', 10.0, 7.2], ['ad_mole', 11.3, 7.0], ['ad_hockey', 13.4, 7.0],
    ['ad_ballpit', 2.9, 10.9], ['ad_slide', 5.4, 10.8], ['ad_mat', 12.2, 11.0, false], ['ad_blocks', 11.6, 10.5, false], ['ad_cannon', 10.0, 10.8, false], ['ad_bench', 13.9, 11.0]],
  // 📚 town library: the librarian's desk top centre between tall bookcases, bookcase rows down the left, two reading tables on a red rug,
  // a reading corner with armchairs and a sofa at the bottom; the private detective's office in the right half (desk, files, notice board, coat rack)
  library: [['f_window', 3.4, 1.1], ['f_window', 12.6, 1.1], ['x_wclock', 8, 0.95, false], ['x_cashdesk', 8, 2.5],
    ['f_bookshelf_wide', 2.2, 2.7], ['l_ladder', 4.6, 2.75], ['l_catalog', 10.2, 2.7], ['l_board', 12.6, 2.75], ['l_safe', 14.35, 2.75],
    ['f_bookshelf', 1.75, 5.6], ['x_bookshelf', 1.7, 8.4], ['l_rug', 5.0, 9.4, false], ['f_table_chairs', 5.0, 8.9],
    ['l_typedesk', 13.0, 5.0], ['x_coatrack', 14.7, 5.1], ['f_rug_blue', 13.0, 7.2, false], ['l_case', 13.2, 9.0], ['l_news', 9.9, 8.6],
    ['x_alamp', 1.4, 11.2], ['f_armchair', 2.6, 11.2, false], ['l_books', 4.3, 11.25, false], ['f_plant', 6.0, 11.2], ['l_gramo', 10.2, 11.1],
    ['x_lsofa', 12.8, 11.2, false], ['x_plant', 14.35, 11.0], ['f_welcome', 8, 11.55, false]],
  // 🍸 night bar: the counter top left with stools in front (bottles and a drinks fridge behind), the karaoke stage top right,
  // round tables and a pool table at the bottom, a sofa corner; the aisle from the door is kept clear.
  // br_* pictures come from tools/add_bar.py; until then older furniture stands in (BRS below)
  bar: [['br_neon', 12.7, 1.75, false], ['br_shelf', 3.8, 1.49, false], ['br_counter', 4.6, 3.3], ['br_fridge', 1.6, 2.8], ['br_tap', 6.0, 2.24, false], ['br_dart', 9.4, 1.6, false],
    ['br_stool', 3.0, 4.7, false], ['br_stool', 4.6, 4.7, false], ['br_stool', 6.2, 4.7, false],
    ['br_stage', 12.7, 4.6, false], ['br_speaker', 10.9, 3.0], ['br_speaker', 14.5, 3.0], ['br_mic', 12.7, 3.9, false],
    ['br_table', 3.2, 8.0], ['br_table', 12.8, 8.0], ['br_pool', 3.6, 11.0], ['br_sofa', 12.4, 11.0, false], ['br_lamp', 1.3, 6.4], ['br_lamp', 14.8, 6.4], ['br_barrel', 6.0, 11.0], ['br_barrel2', 14.6, 11.0]],
  // 🧁 bakery (14x10): oven and bread rack behind the counter, the cake case beside it, two café tables, plants by the door.
  // bk_* pictures come from tools/add_bakery.py; until then older furniture stands in (BKS below)
  bakery: [['bk_sign', 7, 0.85, false], ['bk_breadrack', 2.2, 2.7], ['bk_oven', 4.4, 2.6], ['bk_counter', 7, 2.4], ['bk_cakecase', 9.8, 2.6], ['bk_fridge', 12.2, 2.7],
    ['bk_table', 3.4, 6.0], ['bk_table', 10.6, 6.0], ['bk_display', 2.6, 8.4], ['bk_display2', 4.4, 8.4], ['bk_plant', 1.4, 8.6], ['bk_plant', 12.6, 8.6], ['bk_menu', 10.2, 9.1, false]],
  casino: [['cz_sign', 8, 0.77, false], ['cz_cashier', 8, 2.7], ['cz_slot1', 1.7, 3.3], ['cz_slot3', 3.2, 3.4], ['cz_slot2', 4.7, 3.3], ['cz_bar', 12.9, 3.2],
    ['cz_carpet', 8, 10.2, false], ['cz_roulette', 4.0, 6.8], ['cz_bj', 12.0, 6.8], ['cz_hilo', 4.0, 9.9], ['cz_poker', 12.2, 9.9],
    ['cz_palm', 1.3, 7.2], ['cz_palm', 14.7, 7.2], ['cz_armchair', 1.4, 11.0], ['cz_armchair', 14.6, 11.0], ['cz_rope', 6.3, 11.4, false], ['cz_rope', 9.7, 11.4, false], ['cz_chips', 6.6, 3.0, false]],
};
// 🪴 extra decor so rooms feel lived-in (all walk-through: never blocks a path or a job spot)
const DECO = {
  school: [['f_window', 9.0, 1.1, false], ['f_rug_red', 7, 6.4, false], ['f_plant2', 1.6, 9.0, false], ['x_bonsai', 12.45, 7.05, false], ['x_fern', 9.05, 2.8, false]],
  hospital: [['f_window', 12.6, 1.1, false], ['x_fern', 3.5, 4.45, false], ['f_plant2', 14.4, 8.5, false]],
  police: [['f_window', 3.4, 1.1, false], ['f_rug_red', 7, 6.2, false], ['f_plant2', 5.85, 8.9, false], ['f_plant2', 8.65, 8.9, false]],
  toolshop: [['f_plant2', 5.25, 8.85, false], ['f_plant2', 8.75, 8.85, false], ['f_window', 3, 1.04, false], ['f_window', 7.95, 1.04, false]],
  dealer: [['f_rug_red', 7, 6.9, false], ['f_window', 2.8, 1.1, false], ['f_plant2', 12.5, 6.0, false], ['x_aboard2', 5.1, 5.65, false], ['x_bonsai', 9.25, 2.65, false], ['i_poster', 11.25, 1.02, false]],
  restaurant: [['f_rug_red', 7, 7.2, false], ['o_potpalm', 12.35, 8.85, false], ['o_potpalm', 1.65, 8.85, false], ['bk_plant', 1.6, 5.65, false], ['bk_plant', 12.4, 5.65, false]],
  warehouse: [['f_window', 7, 0.9, false], ['x_ladder2', 11.05, 2.95, false], ['x_clock', 5.85, 0.98, false], ['i_rice_sack', 4.75, 5.6, false], ['x_eggs', 12.35, 3.55, false]],
  bank: [['o_potpalm', 5.1, 8.8, false], ['o_potpalm', 8.9, 8.8, false], ['x_bonsai', 2.5, 4.15, false], ['x_bonsai', 11.5, 4.15, false]],
  bakery: [['f_window', 3.35, 1.05, false], ['f_window', 10.65, 1.05, false], ['x_flowers', 1.65, 5.9, false], ['x_flowers', 12.35, 5.9, false]],
  barber: [['f_rug_round', 7, 7.3, false], ['x_fern', 5.15, 6.8, false], ['x_fern', 8.85, 6.8, false]],
  fashion: [['x_flowers', 1.45, 5.8, false], ['x_flowers', 12.55, 5.8, false]],
  kitchen: [['f_window', 1.95, 1.05, false], ['f_window', 11.1, 1.05, false]],
  gym: [['f_window', 3.2, 1.05, false], ['f_window', 12.8, 1.05, false]],
  office: [['x_fern', 5.85, 2.7, false], ['x_fern', 10.15, 2.7, false], ['f_filing_grey', 4.25, 3.32, false], ['f_rug_blue', 8, 10.85, false]],
  rider: [['i_poster', 2.3, 1.05, false], ['x_helmets', 9.4, 5.9, false], ['x_tools', 5.25, 6.1, false], ['x_fern', 11.05, 8.8, false]],
  cstore: [['c_notice', 5.3, 1.25, false], ['c_cups', 8.85, 2.85, false], ['x_fruit', 4.75, 5.85, false], ['x_eggs', 9.25, 5.85, false]],
  cstore3: [['c_cctv', 1.55, 1.15, false], ['c_giftcards', 4.9, 5.8, false], ['c_coffee', 9.05, 5.8, false], ['c_cups', 9.1, 8.6, false]],
  cstore4: [['c_cctv', 10.65, 0.87, false], ['c_shelfred', 4.75, 5.85, false], ['c_bags', 9.45, 5.85, false], ['c_fan', 2.15, 1.05, false]],
  furnshop: [['f_rug_blue', 11.05, 6.5, false], ['x_bonsai', 4.35, 2.7, false], ['f_vase', 9.6, 2.7, false]],
  petshop: [['o_catstatue', 4.35, 2.65, false], ['x_fern', 9.65, 2.65, false], ['f_welcome', 7, 8.95, false]],
  petshop2: [['i_poster', 1.8, 1.05, false], ['i_poster', 12, 1.05, false], ['f_welcome', 7, 8.95, false]],
  plantshop: [['x_bonsai', 4.2, 4.7, false], ['x_flowers', 9.8, 4.7, false], ['i_hanging', 2.05, 0.58, false], ['i_hanging', 11.95, 1.1, false]],
  casino: [['cz_palm', 5.85, 4.25, false], ['cz_palm', 10.15, 4.25, false], ['i_lantern', 2.45, 1.05, false], ['i_lantern', 13.55, 1.05, false]],
  arcade: [['x_wclock', 8, 0.8, false], ['i_poster', 2.95, 1.1, false], ['i_poster', 10.8, 0.95, false], ['ad_token', 6.1, 3.25, false]],
  library: [['l_books', 4.5, 5.35, false], ['x_alamp', 5.95, 5.35, false], ['x_fern', 10.15, 5.35, false]],
  bar: [['i_lantern', 3.25, 0.65, false], ['i_lantern', 7.3, 0.65, false], ['f_rug_round', 3.2, 8.38, false], ['f_rug_round', 12.8, 8.38, false], ['x_fern', 8.95, 3.4, false]],
  condo: [['f_window', 3.65, 1.05, false], ['x_bonsai', 5.9, 5.2, false], ['cl_table', 3.55, 5.25, false], ['cl_lamp', 1.8, 5.25, false], ['cl_sofa', 12.55, 9.85, false], ['f_rug_blue', 12.55, 10.4, false]],
  garage: [['x_tools', 4, 1.05, false], ['x_wclock', 10.35, 1.05, false], ['x_tires2', 12.55, 8.85, false], ['x_toolbox', 9.35, 6.95, false]],
  mayorhome: [['mh_lamp', 1.45, 7.15, false], ['mh_lamp', 5.1, 6.6, false], ['mh_palm', 14.4, 6.6, false], ['f_rug_red', 3.45, 9.5, false], ['f_rug_red', 12.55, 8.25, false]],
};
for (const k in DECO) LAYOUT[k].push(...DECO[k]);
const BRS = { br_neon: 'ad_neon', br_shelf: 'f_wine_rack', br_counter: 'cz_bar', br_fridge: 'x_drinkfridge', br_tap: 'i_bottles', br_stool: 'x_barstool', br_stage: 'cz_carpet', br_speaker: 'x_flamp',
  br_mic: 'f_guitar', br_table: 'f_round_table', br_pool: 'x_pool', br_dart: 'x_dart', br_sofa: 'f_sofa_red', br_lamp: 'f_floorlamp', br_barrel: 'barrel', br_barrel2: 'barrel' };
for (const e of LAYOUT.bar) if (!ATLAS.sprites[e[0]]) e[0] = BRS[e[0]];
const BKS = { bk_sign: 'i_shopsign', bk_breadrack: 'x_breadrack', bk_oven: 'x_oven', bk_counter: 'x_counter', bk_cakecase: 'x_cakecase', bk_fridge: 'x_drinkfridge',
  bk_table: 'x_cafeset', bk_display: 'f_display', bk_display2: 'f_display', bk_plant: 'x_plant', bk_menu: 'x_menu' };
for (const e of LAYOUT.bakery) if (!ATLAS.sprites[e[0]]) e[0] = BKS[e[0]];
// office: 8 work desks with a chair in front of each
for (const cx of [2.5, 5.5, 10.5, 13.5]) for (const by of [5.2, 8.3]) LAYOUT.office.push(['f_laptop_desk', cx, by], ['f_office_chair', cx, by + 1.25]);
// university classroom: 4 desks, two students each
const SCHOOL_DESKS = [[3.6, 4.6], [10.4, 4.6], [3.6, 7.0], [10.4, 7.0]];
for (const [cx, by] of SCHOOL_DESKS) LAYOUT.school.push(['f_desk', cx, by], ['f_chair', cx - .45, by + 1.25], ['f_chair', cx + .45, by + 1.25]);
// 🏘️ the village west wing (where the old farm was): 12 more home plots, houses 12-23, same layout as the first wing.
// Created here so they get room slots after every existing room (late: 7); their tiles and decor are laid out after the farm wipe.
const VX = 114;   // the wing's left edge (the first wing starts at HOUSING.x = 184)
for (let i = 12; i < 24; i++) {
  const j = i - 12, row = j < 6 ? 0 : 1, col = j % 6, front = row ? 37 : 20, x = VX + 10 + col * 9 + (row ? 1 : 0);
  const price = Math.round((28000 + col * 7000 + row * 10000) / 1000) * 1000;
  HOUSE_PRICES.push(price); HOUSE_RENT.push(Math.round(price / 160 / 10) * 10);
  B('house' + i, HOUSE_SPRITES[(j + row + 3) % 6], x, front, { label: 'บ้าน', icon: '🏠', st: 'house' + i, house: i, area: 'housing', late: 7, vx: 1 });
}
// 🏘️ the north row (5 Dec): 14 more plots along a new street behind the back gardens, across both wings (houses 24-37).
// They take no room slot (their rooms live in the big rows), so every other room keeps its place.
const NORTH_N = 14, NORTH_FRONT = 10;
for (let k = 0; k < NORTH_N; k++) {
  const i = 24 + k, x = 121 + k * 9;
  HOUSE_PRICES.push(30000); HOUSE_RENT.push(190);
  B('house' + i, HOUSE_SPRITES[k % 6], x, NORTH_FRONT, { label: 'บ้าน', icon: '🏠', st: 'house' + i, house: i, area: 'housing', late: 7, vn: 1 });
}
const ROOMS = [];
let slot = 0;
// house expansions: every house owns rooms for floors 2 and 3 (unlocked by buying them), reached by stairs
const HOUSE_FLOORS = 3, STAIR_UP = [12.6, 8.2], STAIR_DOWN = [12.6, 8.2], STAIR_UP2 = [1.4, 8.2];
const FLOOR_PRICE = [0, 0, 60000, 150000];   // [floor] -> price to build it
// 🏡 house ground floors are built at the biggest size (HROOM) in their own rows under everything; the home level decides how much of
// it is open (HOUSE_LV_SIZE, grows out from the front door). Furniture keeps its old 14x10 frame: origin at (fx, fy) inside the room.
const HROOM = { w: 26, h: 16, y0: 215, fx: 6, fy: 6 };
// big-room slot s -> top-left tile: 6 per row of 28 x 18. Slots 0-23 ground floors of houses 0-23, 24-71 their floors 2-3,
// then each newer house gets 3 slots in a row (ground, 2, 3)
const bigAt = s => [RX0 + (s % 6) * 28 + 1, HROOM.y0 + Math.floor(s / 6) * 18 + 1];
const bigSlot = (house, fl) => house < 24 ? (fl === 1 ? house : 24 + house * 2 + fl - 2) : 72 + (house - 24) * 3 + fl - 1;
const HOUSE_LV_SIZE = [[14, 10], [16, 10], [16, 11], [18, 11], [18, 12], [20, 12], [20, 13], [22, 14], [24, 15], [26, 16]];
// open part of a ground floor at this level, in the old frame (same numbers the furniture uses): x0..x1, y0..y1 are the walls
const houseRect = lv => { const [w, h] = HOUSE_LV_SIZE[Math.max(0, Math.min(HOUSE_LV_SIZE.length - 1, (lv || 1) - 1))]; return { x0: 7 - w / 2, x1: 7 + w / 2, y0: 10 - h, y1: 10 }; };
function mkRoom(b) {   // one building's room (and its stations), in the next free slot
  if (!b.st) return;
  if (b.noSlot) {                       // a street counter added later: takes no room slot, so every other room keeps its place
    STATIONS.push({ id: b.st, type: b.stype || b.st, label: b.label, icon: b.icon, x: b.x + b.w / 2, y: b.y + b.h + .45, r: 1.9, area: b.area || 'town' });
    return;
  }
  const kind = b.rk || (b.house !== undefined ? 'house' : b.id);
  const big = kind === 'house';        // 🏡 ground floors: their own big rows (the old slot stays used so other rooms keep their place)
  const [RW, RH] = big ? [HROOM.w, HROOM.h] : ROOM_SIZE[kind] || [14, 10];
  if (b.id === 'cstore3') slot++;      // the removed cstore2's slot (between cstore and cstore3)
  let rx = RX0 + (slot % 6) * 18, ry = 1 + Math.floor(slot / 6) * 14; if (!b.vn) slot++;
  if (big) [rx, ry] = bigAt(bigSlot(b.house, 1));
  const ox = big ? HROOM.fx : 0, oy = big ? HROOM.fy : 0;   // furniture frame
  if (b.outdoor) {                     // served from the street: the counter is in front of the building (its room slot stays unused so other rooms keep their place)
    STATIONS.push({ id: b.st, type: b.st, label: b.label, icon: b.icon, x: b.x + b.w / 2, y: b.y + b.h + .45, r: 1.9, area: b.area || 'town' });
    return;
  }
  rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i');
  const mx = Math.floor(RW / 2);
  rect(rx + mx - 1, ry + RH - 1, 2, 1, 'D');
  const front = { x: b.x + b.w / 2 + (b.dx || 0), y: b.y + b.h };   // dx: the door sits off-centre in the picture
  const room = {
    id: 'r_' + b.id, kind: 'room', bld: b.id, rk: kind, house: b.house, label: b.label, icon: b.icon, area: b.area || 'town',
    x: rx, y: ry, w: RW, h: RH, spawn: { x: rx + mx, y: ry + RH - 2.3 }, exit: { x: rx + mx, y: ry + RH - 0.5 }, ...(big ? { fx: ox, fy: oy } : {}),
    outside: { x: front.x, y: front.y + 1.2 }, doorPt: { x: front.x, y: front.y + 0.32 }, hours: null,
  };
  ROOMS.push(room); b.room = room.id;
  const items = mountDecor(LAYOUT[b.layout || kind] || [], kind);
  room.furniture = items.map(item => roomProp(item, rx + ox, ry + oy));
  for (const [s, x, y, solid] of items) {
    if (solid === false || SOFT.test(s) || y < 1.3 || !ATLAS.sprites[s]) continue;
    const w = SPR(s).w, row = ry + oy + Math.floor(y - 0.45);
    for (let i = Math.floor(rx + ox + x - w / 2 + 0.3); i <= Math.floor(rx + ox + x + w / 2 - 0.3); i++) if (get(i, row) === 'i') set(i, row, 'o');
  }
  STATIONS.push({ id: 'exit_' + b.id, type: 'exit', room: room.id, label: 'ออกนอกอาคาร', icon: '🚪', x: rx + mx, y: ry + RH - 0.55, r: 1.2 });
  STATIONS.push({ id: 'door_' + b.id, type: 'door', to: room.id, label: b.label, icon: b.icon, x: front.x, y: front.y + 0.6, r: 1.5, area: b.area || 'town', bld: b.id, house: b.house, renov: b.renov || undefined });
  if (kind === 'house') {
    STATIONS.push({ id: 'hbed' + b.house, type: 'hbed', idx: b.house, room: room.id, label: 'เตียงนอน', icon: '🛏️', x: rx + ox + 3.4, y: ry + oy + 3.7, r: 1.4 });
    STATIONS.push({ id: `hstair${b.house}_1`, type: 'hstair', idx: b.house, fl: 1, room: room.id, label: 'บันไดขึ้นชั้น 2', icon: '🪜', x: rx + ox + STAIR_UP[0], y: ry + oy + STAIR_UP[1] + .4, r: 1.1 });
    room.furniture.push(['~stairs', rx + ox + STAIR_UP[0], ry + oy + STAIR_UP[1]]);
    return;
  }
  const s = { id: b.st, type: b.stype || b.st, label: b.label, icon: b.icon, room: room.id, x: rx + mx, y: ry + 2.6, r: 1.8 };
  if (kind === 'office') { s.x = rx + 8; s.label = 'ฝ่ายบุคคล (สมัครงาน)'; }
  if (kind === 'mayorhome') { s.x = rx + 8; s.y = ry + 5.1; s.r = 1.5; s.label = 'โต๊ะทำงานนายก'; }
  if (kind === 'condo') {               // 🏢 the counter (rent a room, pick its style) and the lifts up to the rooms
    s.x = rx + 4.7; s.y = ry + 3.6; s.r = 1.6; s.label = 'เคาน์เตอร์นิติบุคคล';
    STATIONS.push({ id: 'celev', type: 'celev', label: 'ลิฟต์ขึ้นห้องพัก', icon: '🛗', room: room.id, x: rx + 11.35, y: ry + 3.6, r: 1.7 });
  }
  if (kind === 'gym') {                 // 🏋️ each machine is its own station: the player stands (or lies) on it while working out
    s.type = 'gymdesk'; s.x = rx + 8; s.y = ry + 3.4; s.r = 1.4; s.label = 'บอร์ดฟิตเนส';
    let n = 0; for (const [sp, x, y] of LAYOUT.gym) { const k = GYM_SPR[sp]; if (k) STATIONS.push({ id: 'gym' + n, type: 'gym', idx: n++, k, room: room.id, label: GYM[k].name, icon: GYM[k].icon, x: rx + x, y: ry + y + .05, r: .85 }); }
  }
  // the rider hub's waiting bench seats two side by side
  if (kind === 'rider') for (const [i, dx] of [[1, -.45], [2, .45]]) STATIONS.push({ id: 'seat_rider' + i, type: 'seat', label: 'ม้านั่งรอออเดอร์', icon: '🪑', room: room.id, x: rx + 9.4 + dx, y: ry + 8.7, r: .55 });
  if (kind === 'kitchen') {             // cooking: work stations around the kitchen (anyone can cook; the counter at the top takes orders)
    for (const [id, type, label, icon, dx, dy] of [['k_pantry', 'kpantry', 'ตู้วัตถุดิบ', '🧺', 12.4, 3.6], ['k_grill', 'kgrill', 'เตาย่าง', '🔥', 1.9, 3.6], ['k_pot', 'kpot', 'หม้อต้ม', '🍲', 3.5, 3.6],
      ['k_board', 'kboard', 'เขียงสับ', '🔪', 10.2, 3.6], ['k_pan', 'kpan', 'กระทะผัด', '🍳', 5.0, 3.6], ['k_plate', 'kplate', 'โต๊ะจัดจาน', '🍽️', 11.9, 6.8]])
      STATIONS.push({ id, type, label, icon, room: room.id, x: rx + dx, y: ry + dy, r: 1.1 });
  }
  if (kind === 'hospital') {
    s.x = rx + 3.5;
    [[8.5, 3.6], [11, 3.6], [13.5, 3.6], [8.5, 7.4], [11, 7.4], [13.5, 7.4]].forEach(([dx, dy], i) => {
      room.furniture.push(['f_bed_hosp', rx + dx, ry + dy - .2]);
      STATIONS.push({ id: 'bed' + i, type: 'bed', idx: i, room: room.id, label: 'เตียงคนไข้', icon: '🛏️', x: rx + dx, y: ry + dy, r: 1.2 });
    });
    // ICU: emergency cases for doctors (CPR or surgery mini-games)
    room.furniture.push(['f_bed_hosp', rx + 12.5, ry + 9.3], ['x_monitor', rx + 10.9, ry + 9.5]);
    STATIONS.push({ id: 'icu', type: 'icu', room: room.id, label: 'ICU · เคสฉุกเฉิน', icon: '🚨', x: rx + 12.5, y: ry + 9.6, r: 1.3 });
  }
  STATIONS.push(s);
  if (kind === 'school') {
    let n = 0;
    for (const [cx, by] of SCHOOL_DESKS) for (const dx of [-.45, .45]) STATIONS.push({ id: 'sdesk' + n, type: 'sdesk', idx: n++, room: room.id, label: 'โต๊ะเรียน', icon: '📖', x: rx + cx + dx, y: ry + by + .95, r: .7 });
  }
  if (kind === 'arcade') {             // every machine is its own station; the main counter (prize exchange) stands below the prize shelf
    s.y = ry + 3.9; s.r = 1.4; s.label = 'เคาน์เตอร์แลกรางวัล';
    for (const [id, type, k, label, icon, dx, dy, r] of [['ad_clawm', 'claw', '', 'ตู้คีบตุ๊กตา', '🧸', 3.0, 4.1, 1.9], ['ad_racem', 'arcm', 'race', 'เกมแข่งรถซิ่ง', '🏎️', 13.3, 4.4, 1.7], ['ad_hoopm', 'arcm', 'hoop', 'ชู้ตบาสเกตบอล', '🏀', 2.0, 7.9, 1.3], ['ad_dancem', 'arcm', 'dance', 'เต้นตามลูกศร', '💃', 4.9, 7.9, 1.1],
      ['ad_molem', 'arcm', 'mole', 'ทุบตัวตุ่น', '🔨', 11.0, 7.8, 1.0], ['ad_hockeym', 'arcm', 'hockey', 'แอร์ฮอกกี้', '🏒', 13.6, 7.9, 1.3]])
      STATIONS.push({ id, type, k, label, icon, room: room.id, x: rx + dx, y: ry + dy, r });
  }
  if (kind === 'bar') {                // the counter (drinks, the bartender's shift), the karaoke stage, seats at the tables and on the sofa
    s.x = rx + 4.6; s.y = ry + 5.2; s.r = 1.9; s.label = 'เคาน์เตอร์บาร์';
    STATIONS.push({ id: 'bstage', type: 'bstage', label: 'เวทีคาราโอเกะ', icon: '🎤', room: room.id, x: rx + 12.7, y: ry + 5.0, r: 1.6 });
    for (const [i, dx, dy] of [[1, 2.0, 8.6], [2, 4.4, 8.6], [3, 11.6, 8.6], [4, 14.0, 8.6], [5, 11.8, 10.9], [6, 13.0, 10.9]])
      STATIONS.push({ id: 'seat_bar' + i, type: 'seat', label: 'ที่นั่งในบาร์', icon: '🪑', room: room.id, x: rx + dx, y: ry + dy, r: .7 });
  }
  if (kind === 'casino') {             // the games: each table / the slot row is its own station
    for (const [id, type, label, icon, dx, dy] of [['cz_slots', 'slot', 'สล็อตแมชชีน', '🎰', 3.2, 4.3], ['cz_roul', 'roul', 'รูเล็ต', '🎡', 4.0, 7.7],
      ['cz_bjt', 'bj', 'แบล็กแจ็ก', '🃏', 12.0, 7.7], ['cz_hilot', 'hilo', 'ไฮโล', '🎲', 4.0, 10.8]])
      STATIONS.push({ id, type, label, icon, room: room.id, x: rx + dx, y: ry + dy, r: 1.6 });
  }
  if (kind === 'office') {
    let n = 0;
    for (const cx of [2.5, 5.5, 10.5, 13.5]) for (const by of [5.2, 8.3]) STATIONS.push({ id: 'chair' + n, type: 'chair', idx: n++, room: room.id, label: 'โต๊ะทำงาน', icon: '💺', x: rx + cx, y: ry + by + .95, r: .9 });
  }
}
for (const b of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap(L => BUILDINGS.filter(b => +(b.late || 0) === L))) mkRoom(b);   // late buildings take room slots after all the older ones, so existing rooms keep their place
// 🏢 the condo's 12 rooms: the lift brings a renter up to one of them; the door leads back down to the lobby (by the lifts)
const CONDO_UNITS = 12;
{ const lobby = ROOMS.find(r => r.rk === 'condo');
  if (lobby) for (let u = 0; u < CONDO_UNITS; u++) {
    const [RW, RH] = ROOM_SIZE.condounit, rx = RX0 + (slot % 6) * 18, ry = 1 + Math.floor(slot / 6) * 14, mx = Math.floor(RW / 2); slot++;
    rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i'); rect(rx + mx - 1, ry + RH - 1, 2, 1, 'D');
    const room = { id: 'r_condo' + u, kind: 'room', bld: 'condo', rk: 'condounit', unit: u, label: 'ห้องพักคอนโด', icon: '🏢', area: 'town',
      x: rx, y: ry, w: RW, h: RH, spawn: { x: rx + mx, y: ry + RH - 2.3 }, exit: { x: rx + mx, y: ry + RH - 0.5 },
      outside: { x: lobby.x + 11.35, y: lobby.y + 4.4 }, doorPt: null, hours: null };
    ROOMS.push(room);
    room.furniture = LAYOUT.condounit.map(([s, x, y]) => [s, rx + x, ry + y]);
    for (const [s, x, y, solid] of LAYOUT.condounit) {
      if (solid === false || SOFT.test(s) || y < 1.3 || !ATLAS.sprites[s]) continue;
      const w = SPR(s).w, row = ry + Math.floor(y - 0.45);
      for (let i = Math.floor(rx + x - w / 2 + 0.3); i <= Math.floor(rx + x + w / 2 - 0.3); i++) if (get(i, row) === 'i') set(i, row, 'o');
    }
    STATIONS.push({ id: 'exit_condo' + u, type: 'exit', room: room.id, label: 'ลงลิฟต์ไปล็อบบี้', icon: '🛗', x: rx + mx, y: ry + RH - 0.55, r: 1.2 });
    STATIONS.push({ id: 'cbed' + u, type: 'cbed', idx: u, room: room.id, label: 'เตียงนอน', icon: '🛏️', x: rx + 13.45, y: ry + 7.3, r: 1.5 });
  }
}
for (const b of BUILDINGS.filter(b => +b.late === 11)) mkRoom(b);   // 🏋️ the gym: after the condo's units so they keep their slots
// 🔒 the jail cell (police station): no door from the street, you only get in by being arrested; laid out after the gym so every other room keeps its slot
{ const pol = ROOMS.find(r => r.rk === 'police'), RW = 14, RH = 10, rx = RX0 + (slot % 6) * 18, ry = 1 + Math.floor(slot / 6) * 14, mx = Math.floor(RW / 2); slot++;
  rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i');
  const room = { id: 'r_jail', kind: 'room', bld: 'police', rk: 'jail', label: 'ห้องขัง', icon: '🔒', area: 'town', x: rx, y: ry, w: RW, h: RH,
    spawn: { x: rx + mx, y: ry + RH - 2.3 }, exit: { x: -99, y: -99 }, outside: pol ? pol.outside : { x: 50, y: 20 }, doorPt: null, hours: null };
  ROOMS.push(room);
  const items = mountDecor([['x_cot', 2.6, 3], ['f_toilet', 11.8, 2.2], ['x_laundry', 7, 2.4], ['x_basket', 8.8, 2.8, false], ['x_iron', 5.2, 2.8, false],
    ['x_metaldoor', 2.6, 1.1, false], ['x_wclock', 7, 1.04, false], ['i_bin_blue', 10.25, 2.65, false], ['x_bucket2', 12.2, 5.45, false], ['x_basket', 1.8, 5.45, false],
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ['fence_iron', 1.75 + i * 1.5, 9.1, false])], 'jail');
  room.furniture = items.map(item => roomProp(item, rx, ry));
  for (const [s, x, y, solid] of items) {
    if (solid === false || SOFT.test(s) || y < 1.3 || !ATLAS.sprites[s]) continue;
    const w = SPR(s).w, row = ry + Math.floor(y - 0.45);
    for (let i = Math.floor(rx + x - w / 2 + 0.3); i <= Math.floor(rx + x + w / 2 - 0.3); i++) if (get(i, row) === 'i') set(i, row, 'o');
  }
  STATIONS.push({ id: 'jailwork', type: 'jailwork', room: room.id, label: 'พับผ้า (ลดโทษ)', icon: '👕', x: rx + 7, y: ry + 3.7, r: 1.7 });
}
for (const b of BUILDINGS.filter(b => +b.late === 12)) mkRoom(b);   // 🎨 the paint garage: after the jail so every older room keeps its slot
for (const b of BUILDINGS.filter(b => +b.late === 13)) mkRoom(b);   // 🏛️ the mayor's residence: after the paint garage
{
  for (const g of ROOMS.filter(r => r.rk === 'house')) for (let fl = 2; fl <= HOUSE_FLOORS; fl++) {
    // 🏡 upper floors grow with the home level too: built big (HROOM) in their own rows under the ground floors, the old 14x10 frame at (fx, fy)
    const RW = HROOM.w, RH = HROOM.h, [X0, Y0] = bigAt(bigSlot(g.house, fl));
    rect(X0, Y0, RW, RH, '#'); rect(X0 + 1, Y0 + 1, RW - 2, RH - 2, 'i');
    const rx = X0 + HROOM.fx, ry = Y0 + HROOM.fy;   // the furniture frame (stairs, windows, saved positions)
    const room = { ...g, id: `${g.id}_f${fl}`, floor: fl, x: X0, y: Y0, w: RW, h: RH, fx: HROOM.fx, fy: HROOM.fy,
      spawn: { x: rx + STAIR_DOWN[0] - 1.4, y: ry + STAIR_DOWN[1] + .3 }, exit: { x: -99, y: -99 },
      furniture: [['f_window', rx + 4, ry + 1.1], ['f_window', rx + 10, ry + 1.1], ['~stairs_d', rx + STAIR_DOWN[0], ry + STAIR_DOWN[1]]] };
    ROOMS.push(room);
    STATIONS.push({ id: `hstair${g.house}_${fl}d`, type: 'hstair', idx: g.house, fl, down: 1, room: room.id, label: `บันไดลงชั้น ${fl - 1}`, icon: '🪜', x: rx + STAIR_DOWN[0], y: ry + STAIR_DOWN[1] + .4, r: 1.1 });
    if (fl < HOUSE_FLOORS) {
      room.furniture.push(['~stairs', rx + STAIR_UP2[0], ry + STAIR_UP2[1]]);
      STATIONS.push({ id: `hstair${g.house}_${fl}`, type: 'hstair', idx: g.house, fl, room: room.id, label: `บันไดขึ้นชั้น ${fl + 1}`, icon: '🪜', x: rx + STAIR_UP2[0], y: ry + STAIR_UP2[1] + .4, r: 1.1 });
    }
  }
}
// 🏚️ บ้านผีสิง: 3 copies of the house (one per team), each a row of 6 rooms under everything else; you only get in and
// between rooms through the house's own doors (stations), never by walking. Rules: server/haunt.js
const HAUNT = { n: 3, y0: 173, rooms: [], entry: { x: TEMPLE.x + 8.3, y: TEMPLE.y + 26.5 } };
{ const HR = require('./haunt');
  const FURN = [
    [['hy_lantern', 3.45, 1.1, false], ['hb_leaves', 4.85, 7.95, false], ['hf_candle', 9, 2.5, false], ['f_mirror', 2.2, 2.4], ['hf_photos', 4.6, 1.5, false], ['hf_clock', 9.5, 1.3, false], ['xt_jar', 11.8, 2.4], ['f_rug_red', 7, 6, false], ['hf_wreath', 10.2, 2.6], ['hy_jar', 1.8, 7.9], ['hy_lantern', 12.2, 7.9, false]],
    [['xt_cushion', 4.45, 5.75, false], ['hf_photos', 2.1, 1.25, false], ['hy_lantern', 8.95, 2.35, false], ['xt_daybed', 2.5, 5.6], ['xt_cabinet', 10.5, 2.4], ['f_pictures', 7, 1.2, false], ['f_rug_round', 7.5, 5.8, false], ['xt_cushion', 5.5, 5.2, false], ['hf_wreath', 12.1, 7.9, false], ['hf_lotus', 12.1, 2.3], ['xt_jar', 1.8, 7.9]],
    [['firewood', 4.65, 2.5, false], ['i_rice_sack', 3.5, 7.65, false], ['hy_jar2', 11.95, 7.85, false], ['f_shelf_jars', 2.5, 2.2], ['f_stove', 6.5, 2.4], ['f_stove_pot', 7.9, 2.4], ['o_woodtable', 9.2, 5.6], ['xt_jar', 2, 7.6], ['hy_jar', 12.3, 5.7], ['x_souppot', 9.2, 5.1, false]],
    [['hf_candle', 4.55, 2.8, false], ['xt_cushion', 3.85, 7.65, false], ['hf_portrait', 9.7, 1.2, false], ['cs_bed_thai', 3, 3], ['xt_cabinet', 8.5, 2.4], ['xt_jar', 12, 5.4], ['f_rug_blue', 7.5, 6.4, false], ['f_mirror', 12.2, 2.4], ['hf_wreath', 12.3, 8.2, false], ['hf_photos', 6, 1.4, false]],
    [['hb_leaves', 4.4, 4.05, false], ['hy_lantern', 7, 1.1, false], ['firewood', 10.75, 5.65, false], ['barrel', 5, 2.4], ['crate', 9, 2.4], ['hy_jar2', 12.2, 5.4], ['x_crate', 5, 6.2], ['hb_leaves', 9.5, 6.3, false], ['firewood', 2.2, 5.6], ['hy_puddle', 5, 7.9, false]],
    [['hf_candle', 9.85, 3.85, false], ['hf_candle', 4.2, 3.85, false], ['hf_photos', 7, 1.05, false], ['hf_coffin', 7, 2.9], ['hf_altar', 3.2, 3], ['hf_portrait', 10.6, 2.8], ['hf_lotus', 12.2, 2.5], ['hf_lotus', 1.7, 6.5], ['hf_incense', 5.2, 3.8, false], ['hf_rice', 8.9, 3.8, false], ['hf_mat', 7, 6.5, false], ['hf_bench', 11.4, 7.6], ['hf_wreath', 12.4, 5.7], ['hf_candle', 1.7, 3.1, false]]];
  for (let h = 0; h < HAUNT.n; h++) {
    const set6 = [];
    for (let k = 0; k < 6; k++) {
      const RW = 14, RH = 10, rx = RX0 + k * 18, ry = HAUNT.y0 + h * 14;
      rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i');
      const room = { id: `r_haunt${h}_${k}`, kind: 'room', bld: 'haunt', rk: 'haunt', hi: h, hk: k, label: `บ้านผีสิง · ${HR.ROOMS[k]}`, icon: '🏚️', area: 'temple',
        x: rx, y: ry, w: RW, h: RH, spawn: { x: rx + 7, y: ry + 7.4 }, exit: { x: -99, y: -99 }, outside: HAUNT.entry, doorPt: null, hours: null };
      const props = mountDecor(FURN[k], 'haunt');
      room.furniture = props.map(item => roomProp(item, rx, ry));
      for (const [s, x, y, solid] of props) {
        if (solid === false || SOFT.test(s) || !ATLAS.sprites[s]) continue;
        const w = SPR(s).w, row = ry + Math.floor(y - 0.45);
        for (let i = Math.floor(rx + x - w / 2 + 0.3); i <= Math.floor(rx + x + w / 2 - 0.3); i++) if (get(i, row) === 'i') set(i, row, 'o');
      }
      ROOMS.push(room); set6.push(room);
    }
    HR.SLOTS.forEach(([k, x, y], i) => STATIONS.push({ id: `hs${h}_${i}`, type: 'hdoor', i, label: 'ประตู', icon: '🚪', x: set6[k].x + x, y: set6[k].y + y, r: 1.3, area: set6[k].id }));   // which slots are doors (and where they lead) changes every round
    STATIONS.push({ id: `hx${h}`, type: 'hexit', label: 'ประตูหน้าบ้าน', icon: '🚪', x: set6[0].x + HR.EXIT[1], y: set6[0].y + HR.EXIT[2], r: 1.3, area: set6[0].id });
    HAUNT.rooms.push(set6);
  }
}
// 👽 secret: the admin's hideout (arcade colours). No street door: knock 10 times on the old pinball in the game centre. Rules: server/adminroom.js
const ADMINROOM = { id: 'r_admin', desk: null };
{ const arc = ROOMS.find(r => r.id === 'r_arcade'), RW = 16, RH = 12, rx = 366, ry = 176, mx = 8;
  rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i'); rect(rx + mx - 1, ry + RH - 1, 2, 1, 'D');
  const room = { id: 'r_admin', kind: 'room', bld: 'admin', rk: 'adminroom', label: 'ห้องลับแอดมิน', icon: '👽', area: 'town', x: rx, y: ry, w: RW, h: RH,
    spawn: { x: rx + mx, y: ry + RH - 2.3 }, exit: { x: rx + mx, y: ry + RH - 0.5 }, outside: { x: arc.x + 10, y: arc.y + 8.7 }, doorPt: null, hours: null };
  ROOMS.push(room);
  const items = mountDecor([['br_neon', 8, 1.2, false], ['x_wclock', 12.5, 0.95, false], ['x_pcdesk', 8, 3.0], ['x_monitor', 6.1, 2.8], ['cl_lamp', 10.3, 2.8], ['x_gchair', 8, 4.3, false],
    ['ad_race', 1.9, 3.6], ['ad_claw', 3.7, 3.2], ['ad_pinball', 12.6, 3.4], ['ad_claw', 14.1, 3.2], ['f_rug_round', 8, 7.4, false], ['ad_neon', 8, 7.0, false],
    ['xl_sofab', 3.2, 8.4], ['x_beanbag', 5.4, 7.4, false], ['ad_hockey', 12.4, 7.8], ['ad_dance', 2.0, 6.0], ['x_plant', 1.6, 10.4], ['x_plant', 14.4, 10.4],
    ['br_speaker', 5.05, 3.1, false], ['br_speaker', 11.15, 3.1, false], ['x_beanbag', 4.85, 9.95, false], ['f_rug_blue', 3.45, 9.2, false], ['ad_token', 14.1, 5.75, false]], 'adminroom');
  room.furniture = items.map(item => roomProp(item, rx, ry));
  for (const [s, x, y, solid] of items) {
    if (solid === false || SOFT.test(s) || y < 1.3 || !ATLAS.sprites[s]) continue;
    const w = SPR(s).w, row = ry + Math.floor(y - 0.45);
    for (let i = Math.floor(rx + x - w / 2 + 0.3); i <= Math.floor(rx + x + w / 2 - 0.3); i++) if (get(i, row) === 'i') set(i, row, 'o');
  }
  ADMINROOM.desk = { x: rx + mx, y: ry + 4.4 };
  STATIONS.push({ id: 'exit_admin', type: 'exit', room: room.id, label: 'ออกนอกอาคาร', icon: '🚪', x: rx + mx, y: ry + RH - 0.55, r: 1.2 });
  STATIONS.push({ id: 'ad_pinm', type: 'apin', room: arc.id, label: 'ตู้พินบอลเก่า', icon: '🕹️', x: arc.x + 9.8, y: arc.y + 7.9, r: .7 });
}

return {
  ADMINROOM, FLOOR_PRICE, GYM, GYM_FADE, GYM_GRACE, GYM_PASS, HAUNT, HOUSE_FLOORS, HOUSE_LV_SIZE, HROOM, NORTH_FRONT, PASS, ROOMS, VX, houseRect,
};
};
