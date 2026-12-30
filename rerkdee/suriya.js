// คัมภีร์สุริยยาตร์: where the Thai almanac puts the ten planets and the rising sign (ลัคนา) at one minute.
// Everything is in ลิปดา (1/60°) from ราศีเมษ and cut to whole numbers at each step, the way the almanac does it.
// Order of the steps follows thai-astrology by Kongesque (MIT, github.com/kongesque/thai-astrology). Checked against printed almanac times in suriya.test.js.
(root => {
  const C = 21600, F = Math.floor, mod = (x, m = C) => ((x % m) + m) % m, R = Math.PI / 180;
  const CHAYA = [0, 244, 427, 488], SUN = [0, 35, 67, 94, 116, 129, 134], MOON = [0, 77, 148, 209, 256, 286, 296];
  const read = (t, step, x) => { const i = F(x / step); return i >= t.length - 1 ? t[t.length - 1] : (t[i] * step + (x - i * step) * (t[i + 1] - t[i])) / step; };
  // a quarter of the circle: distance to the nearest end, its complement, and which way each correction pulls
  const quarter = a => { a = mod(a); const q = F(a / 5400), k = [a, 10800 - a, a - 10800, C - a][q]; return [k, 5400 - k, q < 2 ? -1 : 1, q % 3 ? -1 : 1]; };
  const light = (mean, far, t) => { const [k, , way] = quarter(mean - far); return mod(mean + way * F(read(t, 900, k))); };
  // mean, what it circles, far point, size; then either a ratio of that size or, for พุธ and ศุกร์, a fixed one
  function planet(mean, ravi, far, size, ratio, fixed) {
    const base = fixed ? ravi : mean, [k, co, way, cway] = quarter(base - far), big = size + cway * F(F(read(CHAYA, 1800, co) + .5) / 2);
    const slow = base + way * F(F(read(CHAYA, 1800, k) * 60) * 60 / big), [k2, co2, way2, cway2] = quarter(slow - (fixed ? mean : ravi)), s = F(read(CHAYA, 1800, k2) * 60);
    return mod(slow + way2 * F(s * 60 / (F(F(s / 60 + .5) / 3) + (fixed || F(big * ratio)) + cway2 * F(read(CHAYA, 1800, co2) + .5))));
  }
  const LMT = 402;   // the almanac's clock is Bangkok's own noon: UTC+6:42, 18 minutes behind the clock on the wall
  function stars(t) {
    const min = t / 6e4 + LMT, day = F(min / 1440), m = min - day * 1440, hd = day + 486421 - 1;   // whole days of จุลศักราช before today (หรคุณ − 1)
    const k = hd * 800 - 373, part = mod(k, 292207) + F(m * 5 / 9), rest = part % 24350, sun0 = mod(F(part / 24350) * 1800 + F(rest / 811) * 60 + F(rest % 811 / 14) - 3), ravi = mod(sun0 - 23);
    const cycle = F((k + F(m * 5 / 9)) / 292207), e = (cycle - (mod(k + F(m * 5 / 9), 292207) >= 364 ? 610 : 611)) * C + ravi;
    const av = mod(hd * 703 + 650 + F(m * 703 / 1440), 20760), moon0 = mod(F(av / 692) * 720 + F(1.04 * (av % 692)) - 40 + sun0), far = F((mod(hd - 621, 3232) * 1440 + m) * 15 / 3232) + 2;
    return [
      light(sun0, 4800, SUN), light(moon0, far, MOON),
      planet(mod(F(e / 2) + F(e * 16 / 505) + 5420), ravi, 7620, 2700, 4 / 15),
      planet(mod(F(e * 7 / 46) + e * 4 + 10642), ravi, 13200, 6000, 0, 1260),
      planet(mod(F(e / 12) + F(e / 1032) + 14297), ravi, 10320, 5520, 3 / 7),
      planet(mod(F(e * 5 / 3) - F(e * 10 / 243) + 10944), ravi, 4800, 19200, 0, 660),
      planet(mod(F(e / 30) + F(e * 6 / 10000) + 11944), ravi, 14820, 3780, 7 / 6),
      mod(15150 - mod(F(e / 20) + F(e / 265))), mod(-F((mod(hd - 344, 679) + m / 1440) * C / 679)),
      planet(mod(F(e / 84) + F(e / 7224) + 16277), ravi, 7440, 38640, 3 / 7),
    ].map(x => x / 60);
  }
  // sunrise of the birth day at the birth place, minutes of UTC+7 (upper edge of the sun, normal refraction)
  function sunrise(t, lat, lon) {
    const noon = F((t + 252e5) / 864e5) * 864e5 + 432e5 - 252e5; let up = 360;
    for (let i = 0; i < 3; i++) {
      const T = ((noon - 432e5 + up * 6e4) / 864e5 + 2440587.5 - 2451545) / 36525, L = 280.46646 + 36000.76983 * T, M = (357.52911 + 35999.05029 * T) * R, e = .016708634 - .000042037 * T;
      const lam = (L + (1.914602 - .004817 * T) * Math.sin(M) + .019993 * Math.sin(2 * M) - .00569) * R, ob = (23.43929 - .013 * T) * R, dec = Math.asin(Math.sin(ob) * Math.sin(lam)), y = Math.tan(ob / 2) ** 2, l2 = 2 * L * R;
      const eq = 4 / R * (y * Math.sin(l2) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(l2) - y * y / 2 * Math.sin(2 * l2) - 1.25 * e * e * Math.sin(2 * M));
      up = 720 - 4 * lon - eq + 420 - 4 / R * Math.acos(Math.cos(90.833 * R) / (Math.cos(lat * R) * Math.cos(dec)) - Math.tan(lat * R) * Math.tan(dec));
    }
    return up;
  }
  const ANTO = [120, 96, 72, 120, 144, 168, 168, 144, 120, 72, 96, 120];   // อันโตนาทีสามัญ: minutes each sign takes to rise
  // ลัคนา: at sunrise it stands on the sun, then moves on by the table. six = the older way: the sun always rises at 06:00 local time
  function lagna(t, lat, lon, six) {
    const clock = mod(t / 6e4 + 420, 1440), up = six ? 780 - 4 * lon : sunrise(t, lat, lon), sun = stars(t + (up - clock) * 6e4)[0] / 30;
    let s = F(sun), left = mod(clock - up, 1440), at = (sun - s) * ANTO[s];
    while (at + left >= ANTO[s]) { left -= ANTO[s] - at; at = 0; s = (s + 1) % 12; }
    return (s + (at + left) / ANTO[s]) * 30;
  }
  root.SURIYA = { stars, sunrise, lagna };
  if (typeof module !== 'undefined') module.exports = root.SURIYA;
})(typeof window === 'undefined' ? {} : window);
