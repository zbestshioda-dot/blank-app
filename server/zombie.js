'use strict';
// 🧟 คืนปล่อยผี: how many zombies come and how fast it ramps up. Wave 1 is a warm-up (few, slow, no edge guards),
// then it gets harder each wave. Pure so zombie.test.js can check it.
const waveN = (wave, players) => Math.min(14, wave * 3 - 2 + Math.ceil(players / 2));   // per map: wave 1 = 1 + half the survivors
const runP = (wave, trickle) => wave <= 1 ? .1 : (trickle ? .4 : .45);                    // runners: rare in wave 1
const nearWant = wave => Math.min(8, 1 + wave * 2);                                     // keep this many close to each survivor between waves (wave 1 = 3)
const guardsOn = wave => wave >= 2;                                                     // edge guards from wave 2
const SPAWN_R = [10, 15];                                                               // new ones crawl out this far from a survivor (tiles)
module.exports = { waveN, runP, nearWant, guardsOn, SPAWN_R };
