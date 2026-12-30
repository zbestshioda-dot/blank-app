// หมอกเช้ากับแดดจัด (GDD 15.1) · คิดจากวันที่กับเลขประจำเมือง (g.skyS) อย่างเดียว ไม่ต้องเซฟและเพื่อนเห็นตรงกัน · ไม่มี DOM
(root => {
const N = typeof module !== 'undefined', { DAY } = N ? require('./items.js') : root.ITEMS, FL = N ? require('./flood.js') : root.FLOOD, cl = (v, a, b) => v < a ? a : v > b ? b : v;
const SEE = 7, OFF = 480, HOT = [600, 1700], DRY = 1.5;
const h = (n, s) => { let v = Math.imul(n * 5903 ^ s * 7907, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
const wetS = g => FL.rainy(g), foggy = (g, d) => d > 1 && h(d, g.skyS) < (wetS(g) ? .5 : .3), sunny = (g, d) => d > 1 && h(d + 500, g.skyS) < (wetS(g) ? .2 : .6);
// หมอกหนาแค่ไหน 0–1: ลงก่อนสว่าง จางตอนสาย ฝนตกแล้วหาย
function fog(g) { const t = g.ck % DAY, late = t > DAY - 150; if (!late && t > OFF || !foggy(g, g.day + (late ? 1 : 0))) return 0; return (late ? (t - DAY + 150) / 150 : cl((OFF - t) / 150, 0, 1)) * (1 - g.rain); }
const at = (g, p) => { const f = fog(g); return f && g.inside(p.x, p.y) >= 0 ? f * .4 : f; };
const sight = (g, p, d) => { const f = d > SEE ? at(g, p) : 0; return f ? d + (SEE - d) * f : d; };
const sun = g => { const t = g.ck % DAY; return t > HOT[0] && t < HOT[1] && g.rain < .3 && sunny(g, g.day) ? 1 : 0; };
const thirst = (g, p) => sun(g) && g.inside(p.x, p.y) < 0 ? DRY : 1;
const word = g => fog(g) > .4 ? ' หมอกลง' : sun(g) ? ' แดดจัด' : '';
// บอกครั้งเดียวตอนเริ่ม
function run(g) { const a = fog(g) > .5 ? 'fog' : sun(g) ? 'sun' : ''; if (g.skyN != null && a && a !== g.skyN) g.emit({ k: 'sky', a }); g.skyN = a; }
const SKY = { SEE, OFF, HOT, DRY, foggy, sunny, fog, at, sight, sun, thirst, word, run }; if (N) module.exports = SKY; else root.SKY = SKY;
})(typeof window !== 'undefined' ? window : globalThis);
