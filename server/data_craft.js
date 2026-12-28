'use strict';
// 🍳 recipes, workshop, treasure cave. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = () => {
// ops: what each ingredient goes through in the cooking battle before it goes on the plate (chop / fry need you standing
// at the board or the pan; boil / grill cook by themselves and must be taken off in time or they are ruined)
const RECIPES = [
  { id: 'fried_rice',   in: { rice: 2 }, ops: { rice: ['fry'] } },
  { id: 'corn_soup',    in: { corn: 2, rice: 1 }, ops: { corn: ['chop', 'boil'], rice: ['boil'] } },
  { id: 'grilled_fish', in: { catfish: 1, chili: 1 }, ops: { catfish: ['chop', 'grill'], chili: ['chop'] } },
  { id: 'tomyum',       in: { tilapia: 1, chili: 1, corn: 1 }, ops: { tilapia: ['chop', 'boil'], chili: ['chop'], corn: ['chop', 'boil'] } },
  { id: 'durian_sweet', in: { durian: 1, rice: 1 }, ops: { durian: ['chop'], rice: ['boil'] } },
  { id: 'omelet',       in: { r_egg: 2, rice: 1 }, ops: { r_egg: ['fry'], rice: ['boil'] } },
  { id: 'kaprao_moo',   in: { r_pork: 1, chili: 1, r_egg: 1, rice: 1 }, ops: { r_pork: ['chop', 'fry'], chili: ['chop'], r_egg: ['fry'], rice: ['boil'] } },
  { id: 'milk_pudding', in: { r_milk: 2, r_egg: 1 }, ops: { r_milk: ['boil'], r_egg: ['boil'] } },
  { id: 'steak',        in: { r_beef: 1, corn: 1, tomato: 1 }, ops: { r_beef: ['grill'], corn: ['boil'], tomato: ['chop'] } },
  { id: 'beef_salad',   in: { r_beef: 1, chili: 1, rice: 1 }, ops: { r_beef: ['chop', 'grill'], chili: ['chop'], rice: ['boil'] } },
  { id: 'pork_rice',    in: { r_pork: 1, r_egg: 1, rice: 2 }, ops: { r_pork: ['chop', 'fry'], r_egg: ['fry'], rice: ['fry'] } },
  // 🥕 garden crops
  { id: 'pumpkin_soup',   in: { pumpkin: 1, r_milk: 1 }, ops: { pumpkin: ['chop', 'boil'], r_milk: ['boil'] } },
  { id: 'melon_smoothie', in: { watermelon: 1 }, ops: { watermelon: ['chop'] } },
  { id: 'berry_pudding',  in: { strawberry: 1, r_milk: 1, r_egg: 1 }, ops: { strawberry: ['chop'], r_milk: ['boil'], r_egg: ['boil'] } },
  { id: 'carrot_salad',   in: { carrot: 3, chili: 1, tomato: 1 }, ops: { carrot: ['chop'], chili: ['chop'], tomato: ['chop'] } },
  // 🎣 catch: 1 = the fish must be caught (the kitchen pantry doesn't sell it)
  { id: 'mackerel_fry', catch: 1, in: { mackerel: 2, chili: 1 }, ops: { mackerel: ['fry'], chili: ['chop'] } },
  { id: 'goong_tomyum', catch: 1, in: { shrimp: 3, chili: 1 }, ops: { shrimp: ['boil'], chili: ['chop'] } },
  { id: 'squid_grill',  catch: 1, in: { squid: 2 }, ops: { squid: ['chop', 'grill'] } },
  { id: 'crab_rice',    catch: 1, in: { crab: 1, rice: 2, r_egg: 1 }, ops: { crab: ['chop', 'fry'], rice: ['fry'], r_egg: ['fry'] } },
  { id: 'kaengsom',     catch: 1, in: { snakehead: 2, tomato: 1, chili: 1 }, ops: { snakehead: ['chop', 'boil'], tomato: ['chop'], chili: ['chop'] } },
  { id: 'eel_grill',    catch: 1, in: { eel: 1, rice: 1 }, ops: { eel: ['chop', 'grill'], rice: ['boil'] } },
  { id: 'salmon_steak', catch: 1, in: { salmon: 1, corn: 1 }, ops: { salmon: ['grill'], corn: ['boil'] } },
  { id: 'tuna_yum',     catch: 1, in: { tuna: 1, tomato: 1, chili: 1 }, ops: { tuna: ['chop'], tomato: ['chop'], chili: ['chop'] } },
  { id: 'tilapia_salt', catch: 1, in: { tilapia: 2, chili: 1 }, ops: { tilapia: ['grill'], chili: ['chop'] } },
  { id: 'catfish_grill', catch: 1, in: { catfish: 2, rice: 1 }, ops: { catfish: ['chop', 'grill'], rice: ['boil'] } },
  { id: 'seabass_lime', catch: 1, in: { seabass: 1, chili: 2 }, ops: { seabass: ['boil'], chili: ['chop'] } },
  { id: 'snapper_sauce', catch: 1, in: { snapper: 1, chili: 1, tomato: 1 }, ops: { snapper: ['fry'], chili: ['chop'], tomato: ['chop', 'boil'] } },
  { id: 'grouper_soy', catch: 1, in: { grouper: 1, carrot: 2, rice: 1 }, ops: { grouper: ['boil'], carrot: ['chop'], rice: ['boil'] } },
  { id: 'octopus_grill', catch: 1, in: { octopus: 1, chili: 1 }, ops: { octopus: ['chop', 'grill'], chili: ['chop'] } },
  { id: 'ray_curry', catch: 1, in: { stingray: 1, chili: 2 }, ops: { stingray: ['chop', 'fry'], chili: ['chop'] } },
  { id: 'marlin_pepper', catch: 1, in: { sailfish: 1, chili: 1 }, ops: { sailfish: ['grill'], chili: ['chop'] } },
  { id: 'trout_butter', catch: 1, in: { trout: 1, r_milk: 1, carrot: 1 }, ops: { trout: ['fry'], r_milk: ['boil'], carrot: ['chop'] } },
  { id: 'suai_herb', catch: 1, in: { pangasius: 1, chili: 1, carrot: 2 }, ops: { pangasius: ['chop', 'fry'], chili: ['chop'], carrot: ['chop'] } },
  { id: 'sardine_tomato', catch: 1, in: { sardine: 3, tomato: 1 }, ops: { sardine: ['fry'], tomato: ['chop', 'boil'] } },
  { id: 'minnow_fry', catch: 1, in: { sfish: 4 }, ops: { sfish: ['fry'] } },
  { id: 'carp_soup', catch: 1, in: { carp: 2, tomato: 1, chili: 1 }, ops: { carp: ['chop', 'boil'], tomato: ['chop'], chili: ['chop'] } },
  { id: 'homok', catch: 1, in: { featherback: 1, chili: 1, r_egg: 1 }, ops: { featherback: ['chop', 'boil'], chili: ['chop'], r_egg: ['boil'] } },
  { id: 'silverbarb_sweet', catch: 1, in: { rudd: 3, carrot: 1 }, ops: { rudd: ['boil'], carrot: ['chop'] } },
  { id: 'herring_grill', catch: 1, in: { herring: 3 }, ops: { herring: ['grill'] } },
  // 🐟 any common fish will do (server/anyfish.js): `any_…` = a group of ANY below; pictures tools/cut_anyfish.py
  { id: 'fish_congee', catch: 1, in: { any_fish: 1, rice: 2 }, ops: { any_fish: ['chop', 'boil'], rice: ['boil'] } },
  { id: 'fish_garlic', catch: 1, in: { any_fish: 2, rice: 1 }, ops: { any_fish: ['chop', 'fry'], rice: ['boil'] } },
  { id: 'fish_ball', catch: 1, in: { any_fish: 3, r_egg: 1 }, ops: { any_fish: ['chop', 'fry'], r_egg: ['fry'] } },
  { id: 'fish_yum', catch: 1, in: { any_fish: 2, r_egg: 1, tomato: 1, chili: 1 }, ops: { any_fish: ['fry'], r_egg: ['fry'], tomato: ['chop'], chili: ['chop'] } },
  { id: 'sea_grill', catch: 1, in: { any_sea: 3, chili: 1 }, ops: { any_sea: ['chop', 'grill'], chili: ['chop'] } },
  { id: 'moo_ping', in: { r_pork: 1, rice: 2 }, ops: { r_pork: ['chop', 'grill'], rice: ['boil'] } },
  { id: 'pork_garlic', in: { r_pork: 1, rice: 1, carrot: 1 }, ops: { r_pork: ['chop', 'fry'], rice: ['boil'], carrot: ['chop'] } },
  { id: 'tomjued', in: { r_pork: 1, carrot: 3 }, ops: { r_pork: ['chop', 'boil'], carrot: ['chop', 'boil'] } },
  { id: 'larb_moo', in: { r_pork: 1, chili: 1, rice: 1 }, ops: { r_pork: ['chop', 'fry'], chili: ['chop'], rice: ['fry'] } },
  { id: 'green_curry', in: { r_beef: 1, chili: 1, r_milk: 1 }, ops: { r_beef: ['chop', 'boil'], chili: ['chop'], r_milk: ['boil'] } },
  { id: 'beef_jerky', in: { r_beef: 1, chili: 1 }, ops: { r_beef: ['chop', 'fry'], chili: ['chop'] } },
  { id: 'pumpkin_egg', in: { pumpkin: 1, r_egg: 2 }, ops: { pumpkin: ['chop', 'fry'], r_egg: ['fry'] } },
  { id: 'palo', in: { r_egg: 3, r_pork: 1 }, ops: { r_egg: ['boil'], r_pork: ['chop', 'boil'] } },
  { id: 'corn_butter', in: { corn: 2, r_milk: 1 }, ops: { corn: ['grill'], r_milk: ['boil'] } },
  { id: 'egg_yum', in: { r_egg: 2, chili: 1, tomato: 1 }, ops: { r_egg: ['fry'], chili: ['chop'], tomato: ['chop'] } },
  { id: 'durian_rice', in: { durian: 1, rice: 2, r_milk: 1 }, ops: { durian: ['chop'], rice: ['boil'], r_milk: ['boil'] } },
  { id: 'berry_pancake', in: { strawberry: 1, r_egg: 1, r_milk: 1, rice: 1 }, ops: { strawberry: ['chop'], r_egg: ['fry'], r_milk: ['fry'], rice: ['fry'] } },
];
// 🔨 crafting at the town workshop: in = items used up; out = the craft-only furniture of the same id
const CRAFTS = [
  { id: 'cr_rocker', in: { wood: 8, cloth: 2 } },
  { id: 'cr_quilt',  in: { cloth: 10, sunflower: 3 } },
  { id: 'cr_shelf',  in: { wood: 6, shell: 8 } },
  { id: 'cr_bonsai', in: { wood: 5, crystal: 2, tomato: 5 } },
  { id: 'cr_tank',   in: { shell: 10, crystal: 4, koi: 1 } },
  { id: 'cr_arch',   in: { wood: 20, crystal: 6, gshard: 3 } },   // legend: glows
  // 🧵 30 Nov: cloth-and-wood pieces (art: tools/sheets/living_furn.jpg, tools/add_living_furn.py craft)
  { id: 'cr_box',     in: { wood: 8 } },   // 📦 home storage box (bag ⇄ box, server/box.js)
  { id: 'cr_cushion', in: { cloth: 4 } },
  { id: 'cr_stool',   in: { wood: 3, cloth: 3 } },
  { id: 'cr_rtable',  in: { wood: 4, cloth: 6 } },
  { id: 'cr_gchair',  in: { wood: 4, cloth: 5 } },
  { id: 'cr_woodart', in: { wood: 6, crystal: 1 } },
  { id: 'cr_stable',  in: { wood: 10 } },
  { id: 'cr_curtain', in: { cloth: 12, wood: 4, crystal: 1 } },
  { id: 'cr_cabinet', in: { wood: 14, shell: 4 } },
  { id: 'cr_redarm',  in: { wood: 6, cloth: 14, crystal: 2 } },
  // 🎄 Christmas: December only (season = Thai calendar month)
  { id: 'xm_tree',    in: { snow: 15, wood: 6 }, season: 12 },
  { id: 'xm_snowman', in: { snow: 25, cloth: 3 }, season: 12 },
  { id: 'xm_wreath',  in: { snow: 10, sunflower: 4 }, season: 12 },
  { id: 'xm_sleigh',  in: { snow: 10, wood: 12, cloth: 4 }, season: 12 },
  { id: 'xm_candy',   in: { snow: 12, crystal: 1, sunflower: 2 }, season: 12 },
  { id: 'xm_globe',   in: { snow: 30, crystal: 4, gshard: 2 }, season: 12 },   // legend: glows
];
// chance per stat event (one roll per material)
const MAT_DROPS = { fish: [['shell', .12], ['crystal', .03], ['snow', .15, 12]], harvest: [['wood', .25], ['crystal', .03], ['snow', .15, 12]], shifts: [['wood', .3], ['cloth', .25], ['crystal', .03], ['snow', .2, 12]], jobmis: [['cloth', .35], ['wood', .3], ['crystal', .02], ['snow', .15, 12]] };   // jobmis: any job's mission done (shifts = office only)   // [id, chance, only in this month]
const SHARD_GEMS = 20;
// 🗝️ treasure cave: a ticket per run, a few runs a day; ancient coins 🪙 buy help for the next run
const DUNGEON = { ticket: 300, perDay: 4, prize: [30, 20, 10],
  shop: { torch: { name: 'คบเพลิงสำรอง', icon: '🔥', coin: 3, desc: 'ลงถ้ำเพิ่มได้อีก 1 รอบ (เกินโควตาวันนี้)' },
          potion: { name: 'ยาติดตัว', icon: '🧪', coin: 2, desc: 'รอบหน้าเริ่มด้วยยาเพิ่ม 1 ขวด (สะสมได้ 3)' },
          charm: { name: 'เครื่องรางนักสำรวจ', icon: '🧿', coin: 5, desc: 'รอบหน้าเริ่มพร้อมของวิเศษ 1 ชิ้น' } } };

// 🐟 what counts as "any fish" / "any seafood": common ones people eat (never aquarium, temple, toxic, season or record fish); base = the one price the kitchen counts
const ANY = {
  any_fish: { name: 'ปลาอะไรก็ได้', icon: '🐟', base: 40, ids: 'anchovy sfish dace sardine goby roach herring bluegill rudd shad morkor mudskipper carp bream mullet slid catfish mackerel perch chub whiting pomfret n_dusk_goby needlefish n_pearl_barb tilapia n_night_catfish sunfish whitefish threadfin snakehead saithe tench haddock n_indigo_perch seabass pangasius hake seabream eel barbel flounder spinyeel n_moon_snakehead grayling gourami trout sole tunny flyfish yisok n_silver_feather btrout cod pike featherback n_crimson_snapper snapper bonito'.split(' ') },
  any_sea: { name: 'ของทะเลอะไรก็ได้', icon: '🦐', base: 60, ids: 'ricecrab seacuke bluecrab shrimp urchin fiddler crab squid redurchin redcrab cuttlefish mantis prawn'.split(' ') },
};
return { ANY, CRAFTS, DUNGEON, MAT_DROPS, RECIPES, SHARD_GEMS };
};
