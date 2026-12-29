// Where the sky was at one minute: rising sign and planets, sidereal (Lahiri). No network, no library.
// Within 0.2° for 1941–2027; checked against astronomy-engine in astro.test.js.
(root => {
  const R = Math.PI / 180, mod = x => ((x % 360) + 360) % 360, sin = d => Math.sin(d * R), cos = d => Math.cos(d * R), AY = 23.857;
  // a, e, i, mean longitude, perihelion, node: J2000 value, then change per century (JPL, Standish)
  const EL = {
    me: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
    ve: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
    ea: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
    ma: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
    ju: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
    sa: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
    ur: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  };
  const helio = (k, T) => {
    const v = EL[k], [a, e, i, L, w, N] = [0, 1, 2, 3, 4, 5].map(n => v[n] + v[n + 6] * T), M = mod(L - w);
    let E = M + e / R * sin(M);
    for (let n = 0; n < 6; n++) E -= (E - e / R * sin(E) - M) / (1 - e * cos(E));
    const x = a * (cos(E) - e), y = a * Math.sqrt(1 - e * e) * sin(E), o = w - N;
    const p = x * cos(o) - y * sin(o), q = x * sin(o) + y * cos(o);
    return [p * cos(N) - q * sin(N) * cos(i), p * sin(N) + q * cos(N) * cos(i)];
  };
  const moon = T => {
    const L = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, S = 357.5291092 + 35999.0502909 * T, M = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T;
    return L + 6.288774 * sin(M) + 1.274027 * sin(2 * D - M) + 0.658314 * sin(2 * D) + 0.213618 * sin(2 * M) - 0.185116 * sin(S) - 0.114332 * sin(2 * F) + 0.058793 * sin(2 * D - 2 * M) + 0.057066 * sin(2 * D - S - M) + 0.053322 * sin(2 * D + M) + 0.045758 * sin(2 * D - S) - 0.040923 * sin(S - M) - 0.03472 * sin(D) - 0.030383 * sin(S + M);
  };
  // date = the instant, lat / lon in degrees (east +)
  function sky(date, lat, lon) {
    const jd = date / 864e5 + 2440587.5, T = (jd + 70 / 86400 - 2451545) / 36525, ay = AY + 1.39697 * T, eps = 23.4393 - 0.013 * T;
    const th = mod(280.46061837 + 360.98564736629 * (jd - 2451545) + lon);
    const asc = Math.atan2(cos(th), -(sin(th) * cos(eps) + Math.tan(lat * R) * sin(eps))) / R;
    const [ex, ey] = helio('ea', T), at = k => { const [x, y] = helio(k, T); return mod(Math.atan2(y - ey, x - ex) / R - AY); };
    return { asc: mod(asc - ay), pl: [mod(Math.atan2(-ey, -ex) / R - AY), mod(moon(T) - ay), at('ma'), at('me'), at('ju'), at('ve'), at('sa'), mod(125.04452 - 1934.136261 * T - ay), at('ur')] };
  }
  // a fixed star (J2000 hours, degrees) → [sidereal longitude, latitude]
  const star = (h, d) => { const a = h * 15, e = 23.4393; return [mod(Math.atan2(sin(a) * cos(e) + Math.tan(d * R) * sin(e), cos(a)) / R - AY), Math.asin(sin(d) * cos(e) - cos(d) * sin(e) * sin(a)) / R]; };
  root.ASTRO = { sky, star, mod };
  if (typeof module !== 'undefined') module.exports = root.ASTRO;
})(typeof window === 'undefined' ? {} : window);
