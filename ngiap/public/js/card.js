// รูปตอนจบไว้แชร์: วาดหน้าจอจบ (วันที่ ประโยค รายชื่อ) เป็นรูปแนวตั้ง 1080×1350 · แชร์ได้ก็แชร์ ไม่ได้ก็บันทึกลงเครื่อง
(() => {
const W = 1080, H = 1350, F = '"Chakra Petch",sans-serif', SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
function wrap(c, s, w) { const L = []; let q = ''; for (const t of SEG ? [...SEG.segment(s)].map(o => o.segment) : s.split(/(\s+)/)) { if (q && c.measureText(q + t).width > w) { L.push(q.trim()); q = t; } else q += t; } if (q.trim()) L.push(q.trim()); return L; }
// t = { top, title, sub, rows: [[ป้าย, ข้อความ, ตายแล้ว]], end } · rows ยาวเกินหน้า เก็บคนท้ายๆ ไว้
function draw(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b2a30'); g.addColorStop(.55, '#182022'); g.addColorStop(1, '#0d1213'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (BG) { c.imageSmoothingEnabled = false; c.drawImage(BG, -94, 0, 1267, H); const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(10,13,18,.74)'); q.addColorStop(.3, 'rgba(10,13,18,.86)'); q.addColorStop(1, 'rgba(9,12,15,.8)'); c.fillStyle = q; c.fillRect(0, 0, W, H); c.imageSmoothingEnabled = true; } else {
  // เมืองตอนพลบค่ำ มีหน้าต่างสว่างบานเดียว กับเสาลำโพง
  c.fillStyle = '#0b1011'; let x = 0, at = [0, 0]; for (let i = 0; x < W; i++) { const w = 70 + (i * 53 % 80), h = 60 + (i * 97 % 120); c.fillRect(x, H - 90 - h, w + 1, h + 90); if (i % 3 === 1) { c.beginPath(); c.moveTo(x - 10, H - 90 - h); c.lineTo(x + w / 2, H - 130 - h); c.lineTo(x + w + 10, H - 90 - h); c.fill(); } if (i === 5) { c.fillStyle = '#f0a84a'; c.fillRect(x + w / 2 - 9, H - 62 - h, 18, 24); c.fillStyle = '#0b1011'; at = [x + w / 2, H - 50 - h]; } x += w; } c.fillStyle = 'rgba(240,168,74,.11)'; for (const r of [36, 66, 104]) { c.beginPath(); c.arc(at[0], at[1], r, 0, 7); c.fill(); }
  c.fillRect(W - 170, H - 470, 9, 470); for (const [a, b] of [[-1, 0], [1, 22]]) { c.beginPath(); c.moveTo(W - 166, H - 440 + b); c.lineTo(W - 166 + a * 62, H - 466 + b); c.lineTo(W - 166 + a * 62, H - 404 + b); c.fill(); } }
  const X = 84, M = W - X * 2; let y = 130; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = '#f0a84a'; c.font = `600 34px ${F}`; c.fillText(t.top, X, y); y += 26; c.fillStyle = '#ece8d4'; let z = 66; for (; z > 40; z -= 4) { c.font = `700 ${z}px ${F}`; if (wrap(c, t.title, M).length < 5) break; } for (const l of wrap(c, t.title, M).slice(0, 6)) { y += z * 1.28; c.fillText(l, X, y); } y += 20;
  if (t.sub) { c.fillStyle = '#b9b6a6'; c.font = `400 34px ${F}`; for (const l of wrap(c, t.sub, M).slice(0, 4)) { y += 48; c.fillText(l, X, y); } } y += 44; c.fillStyle = 'rgba(236,232,212,.22)'; c.fillRect(X, y, M, 2); y += 14;
  const end = H - 330, R = t.rows.map(([a, b, bad]) => { c.font = `400 32px ${F}`; return [a, wrap(c, b, M - 210), bad]; }), hh = r => r[1].length * 42 + 20; let k = R.length, sum = 0; while (k > 0 && y + sum + hh(R[k - 1]) < end - (k > 1 ? 46 : 0)) sum += hh(R[--k]); if (k) { y += 42; c.fillStyle = '#8d8f86'; c.font = `400 28px ${F}`; c.fillText(`และอีก ${k} รายชื่อก่อนหน้า`, X, y); y += 6; }
  for (const [a, L, bad] of R.slice(k)) { c.fillStyle = bad ? '#ff8a6a' : '#8fc3a0'; c.font = `600 30px ${F}`; c.fillText(a, X, y + 42); c.fillStyle = '#ece8d4'; c.font = `400 32px ${F}`; for (const l of L) { y += 42; c.fillText(l, X + 210, y); } y += 20; }
  if (LG) c.drawImage(LG, X - 12, H - 214, 340, 108); else { c.fillStyle = '#ece8d4'; c.font = `700 44px ${F}`; c.fillText('Last life', X, H - 96); } c.fillStyle = '#b9b6a6'; c.font = `400 28px ${F}`; c.fillText(t.end || '', X, H - 52); return { y, k };
}
// ฉากกับชื่อเกมจากภาพปก โหลดไม่ได้ก็วาดเมืองพลบค่ำแบบเดิม
let BG = null, LG = null; const pic = async u => { const i = new Image(); i.src = u; try { await i.decode(); return i; } catch { return null; } };
async function make(t) { if (!BG) [BG, LG] = await Promise.all([pic('art/scene_tall.webp'), pic('art/logo.webp')]); if (document.fonts) await Promise.all(['400', '600', '700'].map(w => document.fonts.load(`${w} 32px ${F}`, 'ก').catch(() => 0))); const e = Object.assign(document.createElement('canvas'), { width: W, height: H }); draw(e.getContext('2d'), t); return e; }
// คืน 'share' แชร์แล้ว · 'save' บันทึกแล้ว · '' ยกเลิก
async function give(t) {
  const e = await make(t), b = await new Promise(r => e.toBlob(r, 'image/png')), f = new File([b], 'lastlife.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ files: [f], title: 'Last life' }); return 'share'; } catch (x) { if (x.name === 'AbortError') return ''; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); return 'save';
}
const rows = ol => [...ol.children].map(li => [li.firstChild.textContent, li.lastChild.textContent, li.classList.contains('bad')]);
window.CARD = { draw, make, give, rows, wrap };
})();
