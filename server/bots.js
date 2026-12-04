// 🤖 town AI players: how many to keep around and what each one is like (rules only; index.js moves them)
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const FEW = 8;   // fewer real players than this: the town gets 3–6 AI players
// how many AI players the town wants now (want = the number rolled last time, kept while it still fits)
function want(real, cur) {
  if (real >= FEW) return 0;
  return cur >= 3 && cur <= 6 ? cur : rint(3, 6);
}
// one bot's habits: some ride a vehicle outdoors, some like to stand around away from the screen
function style(vehs) {
  const r = Math.random();
  return { veh: r < .35 && vehs.length ? pick(vehs) : '', afky: r > .75 };
}
module.exports = { FEW, want, style };
