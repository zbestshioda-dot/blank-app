'use strict';
// 🏴 gang / club panel (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- gang / club panel (phone app 🏴)
let fbImg = '', bugImg = '';   // 📸 the photo waiting in the LifeBook composer / the bug report
// 🔍 tap a bug-report picture: it opens big over the game (it used to open a new tab, which threw phones out of the game)
function ttsSay(t, v, quiet) { ttsAu?.pause(); if (!FX.opts.voice || !FX.opts.sfx) return;   // 🔇 voice off in ⚙️ = NPCs never speak, not even from a stray tap on 🔊 (bug 10 Dec)
  const au = ttsAu = new Audio('api/tts?g=' + v.g + '&c=' + (v.c || '') + '&n=' + (v.n || 0) + '&t=' + encodeURIComponent(t)); au.preservesPitch = au.webkitPreservesPitch = au.mozPreservesPitch = false; au.playbackRate = v.r || 1; au.volume = Math.max(0, Math.min(1, +(FX.opts.vol ?? .9))); au.play().catch(() => quiet || toast('เล่นเสียงไม่ได้ ลองใหม่อีกครั้ง', '🔊')); }
document.addEventListener('click', e => { const b = e.target.closest?.('.ttsBtn'); if (b) ttsSay(b.dataset.tts, ttsVoice(STAFF.find(x => x.id === b.dataset.who))); });
function dlgSay(quiet) {   // 🔊 in a talk box: the current line in the speaker's own voice
  const q = dlgQ; if (!q) return; const line = unmood(q.lines[q.i] || '').trim(); if (!line) return;
  const who = STAFF.find(x => x.id === q.npc) || (q.npc === 'misnpc' ? MISNPC : null) || WATM.find(x => x.id === q.npc) || P.get(+q.npc);
  ttsSay(line, ttsVoice(who, q.name), quiet);
}

document.addEventListener('click', e => { const im = e.target.closest?.('img.zoomImg'); if (!im) return; e.preventDefault(); e.stopPropagation();
  const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;cursor:zoom-out';
  o.innerHTML = `<img src="${im.src}" alt="" style="max-width:96vw;max-height:92vh;border-radius:8px">`; o.onclick = () => o.remove(); document.body.appendChild(o); }, true);
const setBugPrev = () => { const e = $('#bugPrev'); if (!e) return; e.innerHTML = bugPrev(); const x = e.querySelector('button'); if (x) x.onclick = () => { bugImg = ''; setBugPrev(); }; };
const bugPrev = () => bugImg ? `<div class="fbPrev"><img src="${bugImg}" alt="">${B('✖', { fn: 'bugClr' })}</div>` : '';
function fbShrink(src, done) {   // any picture → a small JPEG/WebP (≤ ~68 KB) the server accepts
  const W = Math.min(560, src.width), H = Math.round(src.height * W / src.width), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(src, 0, 0, W, H);
  const fmt = c.toDataURL('image/webp', .5).startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
  let q = .85, d = c.toDataURL(fmt, q); while (d.length > 68000 && q > .25) { q -= .08; d = c.toDataURL(fmt, q); }
  if (d.length > 68000) return toast('รูปใหญ่เกินไป ลองรูปอื่นนะ', '📸', false);
  done(d);
}
function fbSnap() {   // hide the phone, count down, then photograph the town around you
  const pn = $('#panel'); pn.style.visibility = 'hidden'; let n = 3;
  const tick = () => {
    if (n > 0) { toast(`📸 จัดท่าให้พร้อม… ${n}`, '📸'); n--; return setTimeout(tick, 900); }
    const c = $('#cv'), W = c.width, H = c.height, k = W / (c.clientWidth || W), s = Math.min(W, H * 4 / 3, 640 * k), cw = s, ch = s * 3 / 4, o = document.createElement('canvas'); o.width = cw; o.height = ch;
    const m = P.get(myId), cam = camera(), px = m ? (m.rx * TS - cam.x) * k : W / 2, py = m ? ((m.ry - .8) * TS - cam.y) * k : H / 2;   // the shot is framed on you
    const sx = Math.max(0, Math.min(W - cw, px - cw / 2)), sy = Math.max(0, Math.min(H - ch, py - ch / 2));
    o.getContext('2d').drawImage(c, sx, sy, cw, ch, 0, 0, cw, ch);
    FX.play('click'); pn.style.visibility = '';
    try { fbShrink(o, d => { fbImg = d; refreshPanel(true); }); } catch { toast('ถ่ายรูปไม่สำเร็จ', '📸', false); }
  };
  tick();
}
function fbAlbum(cb) {
  let inp = document.getElementById('fbIn');
  if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'fbIn'; inp.style.display = 'none'; document.body.appendChild(inp); }
  inp.value = '';
  inp.onchange = () => {
    const f = inp.files?.[0]; if (!f) return;
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); fbShrink(im, cb || (d => { fbImg = d; refreshPanel(true); })); };
    im.onerror = () => toast('เปิดรูปนี้ไม่ได้', '🖼️', false);
    im.src = url;
  };
  inp.click();
}
// (the lifebook feed, ideas, reviews, notices, job board: social.js)
// (function mayorPanel(): the town election, election.js)
// 👥 'last online' for gang members (ms ago from the server; null = unknown)
const agoTxt = (ms, d) => ms == null ? (d == null ? 'ยังไม่เคยออนไลน์' : d ? `ออนไลน์ล่าสุด ${d} วันที่แล้ว` : 'ออนไลน์ล่าสุดวันนี้') : ms < 3600e3 ? 'ออนไลน์ล่าสุด ไม่ถึง 1 ชม.ที่แล้ว' : ms < 864e5 ? `ออนไลน์ล่าสุด ${Math.floor(ms / 3600e3)} ชม.ที่แล้ว` : `ออนไลน์ล่าสุด ${Math.floor(ms / 864e5)} วันที่แล้ว`;