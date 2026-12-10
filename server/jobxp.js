'use strict';
// 📈 job levels: each level needs more experience than the last, and each action gives less the higher you are.
// Office keeps its own ladder (3 office-XP per level) so old office levels stay, but since 9 Dec its game / mission XP
// is converted so it climbs at the same speed as every other job; the daily 4-document shift still gives a full 1.
const JOB_MAX = 50;
const xpNeed = L => Math.round(8 + 3 * Math.pow(L - 1, 1.25));   // 10 Dec: eased (Lv21 ~1,900 actions, was ~4,700)
function jobXp(xp) { let L = 1; xp = +xp || 0; while (L < JOB_MAX && xp >= xpNeed(L)) { xp -= xpNeed(L); L++; } return { L, cur: xp, need: xpNeed(L) }; }
const lvXp = (c, xp) => c === 'office' ? Math.min(JOB_MAX, 1 + Math.floor((+xp || 0) / 3)) : jobXp(xp).L;   // the level players see; ranks use this too
const xpGain = L => 1 / (1 + 0.04 * (L - 1));          // Lv1 100% · Lv10 74% · Lv20 57%
// XP added for n units of work at level L (before buffs). raw: office shift (whole office-XP, as before)
const gain = (c, L, n, raw) => c !== 'office' ? n * xpGain(L) : raw ? n : n * xpGain(L) * 3 / xpNeed(L);
// careers whose only repeatable work is missions get more per mission (no mini-game / patients / kitchen of their own)
const MIS_ONLY = new Set(['undertaker', 'mechanic', 'thug', 'photographer', 'courier', 'templeboy', 'monk', 'detective']);
const misXp = c => MIS_ONLY.has(c) ? 2.5 : 1.5;
module.exports = { JOB_MAX, xpNeed, jobXp, lvXp, xpGain, gain, MIS_ONLY, misXp };
