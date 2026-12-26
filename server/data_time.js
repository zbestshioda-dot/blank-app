'use strict';
// 🕐 the game's clock and calendar. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = () => {
// ================================================================= time
// One in-game day lasts 42 real minutes: day 07:00–19:00 and night 19:00–07:00 both take 21 (was 24: night in 3).
// The switch from the old 24-minute clock happens at CLK.sw (a dawn, chosen once and saved in __meta), keeping day numbers unbroken.
const TIME_OFF0 = +process.env.TIME_OFFSET_MS || 0;           // testing aid: shift the in-game clock
const C_OLD = { dawn: 7, dusk: 19, dayMin: 21, ms: 24 * 60000 }, CLOCK = { dawn: 7, dusk: 19, dayMin: 21 };   // the client gets the same numbers
const C_NEW = { ...CLOCK, ms: 42 * 60000 };
const CLK = { sw: Infinity, off: 0 };
const clkAt = t => t < CLK.sw ? [C_OLD, t + TIME_OFF0] : [C_NEW, t + CLK.off];
const midOf = c => (c.dayMin + (24 - c.dusk) * (c.ms / 60000 - c.dayMin) / (24 - (c.dusk - c.dawn))) * 60000;   // midnight, ms into a cycle
// the first dawn of the new clock: the dawn just passed (the hour stays the same in daytime), or the next one if the old date already turned
function clockSwitchAt(t) {
  const x = t + TIME_OFF0, st = Math.floor(x / C_OLD.ms) * C_OLD.ms;
  return (x - st < midOf(C_OLD) ? st : st + C_OLD.ms) - TIME_OFF0;
}
function setClockSwitch(sw) { CLK.sw = sw; CLK.off = Math.round((sw + TIME_OFF0) / C_OLD.ms) * C_NEW.ms - sw; }
const hourOfPhase = (c, m) => {                               // m = real minutes into the cycle
  const dayH = c.dusk - c.dawn, nightMin = c.ms / 60000 - c.dayMin;
  return m < c.dayMin ? c.dawn + m * dayH / c.dayMin : (c.dusk + (m - c.dayMin) * (24 - dayH) / nightMin) % 24;
};
const hourAt = t => { const [c, x] = clkAt(t); return hourOfPhase(c, ((x % c.ms) + c.ms) % c.ms / 60000); };
// real minutes until the game clock shows hour h
const minsTo = (h, t = Date.now()) => {
  const [c, x] = clkAt(t), all = c.ms / 60000, dayH = c.dusk - c.dawn, H = (h % 24 + 24) % 24;
  const at = H >= c.dawn && H < c.dusk ? (H - c.dawn) * c.dayMin / dayH : c.dayMin + (H - c.dusk + 24) % 24 * (all - c.dayMin) / (24 - dayH);
  return ((at - ((x % c.ms) + c.ms) % c.ms / 60000) % all + all) % all;
};
const dayAt = t => { const [c, x] = clkAt(t); return Math.floor((x + c.ms - midOf(c)) / c.ms); };
// game hours that pass per real second at hour h
const gameRate = h => { const c = clkAt(Date.now())[0]; return (h >= c.dawn && h < c.dusk) ? (c.dusk - c.dawn) / (c.dayMin * 60) : (24 - (c.dusk - c.dawn)) / ((c.ms / 60000 - c.dayMin) * 60); };

return { CLK, CLOCK, clkAt, clockSwitchAt, dayAt, gameRate, hourAt, minsTo, setClockSwitch };
};
