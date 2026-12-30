// node astro.test.js  (needs `npm i astronomy-engine` somewhere on NODE_PATH; skipped without it)
const { sky, mod } = require('./astro'); let A; try { A = require('astronomy-engine'); } catch { console.log('skipped: no astronomy-engine'); process.exit(0); }
const near = (a, b) => Math.abs(((a - b + 540) % 360) - 180), names = [, , 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', , 'Uranus'], worst = {}; let n = 0;
for (let y = 1941; y <= 2027; y += 1.37) {
  const d = new Date(Date.UTC(Math.floor(y), (n * 5) % 12, 1 + (n * 7) % 28, (n * 11) % 24, (n * 13) % 60)), lat = 6 + n % 14, lon = 98 + n % 7, s = sky(+d, lat, lon), t = A.MakeTime(d), T = t.tt / 36525, ay = 23.857 + 1.39697 * T; n++;
  const see = (k, e) => { worst[k] = Math.max(worst[k] || 0, e); };
  names.forEach((b, i) => { if (b) see(b, near(s.pl[i], mod(A.Ecliptic(A.GeoVector(b, t, true)).elon - ay))); });
  see('Sun', near(s.pl[0], mod(A.SunPosition(t).elon - ay))); see('Moon', near(s.pl[1], mod(A.EclipticGeoMoon(t).lon - ay)));
  // the point we call rising must stand on the horizon, in the east
  const l = (s.asc + ay) * Math.PI / 180, v = A.RotateVector(A.Rotation_ECT_EQD(t), new A.Vector(Math.cos(l), Math.sin(l), 0, t)), q = A.EquatorFromVector(v), h = A.Horizon(t, new A.Observer(lat, lon, 0), q.ra, q.dec);
  see('Asc', Math.abs(h.altitude)); if (h.azimuth > 180) { console.log('not east', h.azimuth); process.exit(1); }
}
console.log(n, 'moments, worst error in degrees', worst); if (Object.values(worst).some(x => x > .35)) process.exit(1); console.log('ok');
