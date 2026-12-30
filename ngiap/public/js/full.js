// เต็มจอแนวนอน: ปุ่มเดียวบนหน้า "หมุนมือถือ" และตามให้เองตอนกดเริ่มหรือเล่นต่อบนมือถือ
// เบราว์เซอร์ยอมให้หมุนจอเองเฉพาะตอนเต็มจอ และต้องมาจากการกดของคน · ไอโฟนไม่ให้ทำทั้งสองอย่าง จึงบอกวิธีหมุนแทน
(() => {
const D = document, E = D.documentElement, KEY = 'ngiap_full', $ = id => D.getElementById(id), touch = matchMedia('(pointer:coarse)').matches;
const can = !!(E.requestFullscreen || E.webkitRequestFullscreen), on = () => !!(D.fullscreenElement || D.webkitFullscreenElement), want = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } }, keep = v => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* จำไม่ได้ก็ไม่เป็นไร */ } };
const msg = $('turn').querySelector('p'), b = D.createElement('button'); b.id = 'flat'; b.className = 'big'; b.textContent = 'เล่นเต็มจอแนวนอน'; b.hidden = !can; $('turn').insertBefore(b, $('anyway')); if (!can) msg.textContent = 'ปิดล็อกการหมุนจอ แล้วหมุนมือถือเป็นแนวนอน';
async function go() {
  try { if (!on()) await (E.requestFullscreen ? E.requestFullscreen({ navigationUI: 'hide' }) : E.webkitRequestFullscreen()); } catch { msg.textContent = 'เปิดเต็มจอจากหน้านี้ไม่ได้ หมุนมือถือเป็นแนวนอนได้เลย'; return; }
  if (touch) try { await screen.orientation.lock('landscape'); } catch { msg.textContent = 'เครื่องนี้หมุนให้เองไม่ได้ หมุนมือถือเป็นแนวนอนได้เลย'; }
}
const off = () => (D.exitFullscreen || D.webkitExitFullscreen).call(D);
b.onclick = () => { keep(1); go(); };
// กดเริ่มหรือเล่นต่อบนมือถือ = เต็มจอให้เลย เว้นคนที่เลือกแนวตั้งหรือปิดเต็มจอไว้
if (touch && can) for (const id of ['cont', 'go', 'co', 'old', 'resume']) if ($(id)) $(id).addEventListener('click', () => { if (!on() && want() && !D.body.classList.contains('anyway')) go(); });
// สวิตช์ในหน้าพัก
const row = $('sCalm').parentNode, s = D.createElement('button'), paint = () => s.setAttribute('aria-pressed', String(on())); s.id = 'sFull'; s.textContent = 'เต็มจอ'; s.hidden = !can; row.append(s);
s.onclick = () => { if (on()) { keep(0); off(); } else { keep(1); D.body.classList.remove('anyway'); go(); } }; for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, paint); paint();
})();
