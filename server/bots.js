// 🤖 town AI players: how many to keep around and what each one is like (rules only; index.js moves them)
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const FEW = 8;   // fewer real players than this: the town gets 3–6 AI players
// how many AI players the town wants now (want = the number rolled last time, kept while it still fits)
function want(real, cur) {
  if (real >= FEW) return 0;
  return cur >= 3 && cur <= 6 ? cur : rint(3, 6);
}
// walk speed like a real player on foot (speed = the player's tiles/second)
const walkSpeed = speed => speed * (.95 + Math.random() * .1);
// a bot's story like a real player's: days played → level, money and what they can afford
// a regular earns about 2,500–6,000 LC a day and spends some of it
function profile() {
  const days = Math.random() < .6 ? rint(1, 7) : rint(8, 30);
  const lv = Math.max(1, Math.min(15, Math.round(1 + days * (.5 + Math.random() * .6))));
  const worth = Math.round(days * rint(2500, 6000) * (.4 + Math.random() * .4) / 10) * 10;
  return { days, lv, worth };
}
// one bot's habits: rides only what its money could buy; wears a shop outfit it could afford (else the job uniform)
// vehs: [[id, price]], outfits: [[id, price]]
function style(worth, vehs, outfits) {
  const v = vehs.filter(([, p]) => p <= worth * .6), o = outfits.filter(([, p]) => p <= worth * .3);
  return { veh: v.length && Math.random() < .45 ? pick(v)[0] : '', fit: o.length && Math.random() < .6 ? pick(o)[0] : '' };
}
module.exports = { FEW, want, walkSpeed, profile, style };
