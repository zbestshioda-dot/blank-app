function wwHud(el) {
  if ((WW.ph === 'warn' && wwSkip && !WW.joined) || (WW.ph === 'on' && WW.me === 'out' && !specId)) { el.classList.add('hidden'); return; }
  const left = Math.max(0, Math.ceil(((WW.endT || 0) - performance.now()) / 1000)), mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const nw = (WW.wolves || []).length;
  const title = WW.ph === 'warn' ? `🌕 หมาป่าออกล่าใน ${mm}` : WW.me === 'wolf' ? `🐺 ${WW.boss ? 'คุณคือโฮสหมาป่า' : 'คุณคือหมาป่าลูกน้อง'} · ${mm}` : `🌕 รอดอีก ${mm}`;
  const sub = WW.ph === 'warn' ? (WW.joined ? '✅ เข้าร่วมแล้ว · เตรียมวิ่ง!' : '⏳ กดเลือกเข้าร่วมหรือไม่เข้าร่วม') : WW.me === 'wolf' ? `กัดมนุษย์ให้หมด · เหลือ ${WW.alive} คน${WW.boss ? ' · ห้ามยืนนิ่ง!' : ''}` : `หมาป่า ${nw} ตัว · มนุษย์ ${WW.alive} คน · แผนที่ไม่เห็นใคร ระวัง!`;
  el.classList.remove('hidden'); el.classList.toggle('warn', WW.ph === 'warn' || WW.me === 'wolf'); el.classList.toggle('dead', false);
  el.innerHTML = `<span style="font-size:24px">🐺</span><div><b><span class="bN">${title}</span><span class="bT">${mm}</span></b><small class="bL">${esc(sub + (WW.ph === 'on' ? watchTxt(WW) : ''))}</small></div>`;
}
const wwIsWolf = () => WW.ph === 'on' && WW.me === 'wolf';
const wwNow = () => Date.now() + clockOff;
const wwSniffing = () => wwIsWolf() && (WW.sk?.sniff || 0) > wwNow();
// while you are a wolf the bag / run / action buttons become 👃 sniff, ⚡ sprint and 📯 summon
const WW_BTN = { bagBtn: ['sniff', '🩸', 'ตามทางเลือด'], runBtn: ['sprint', '⚡', 'วิ่งไวมาก'], actBtn: ['summon', '📯', 'เรียกสมุน'] };
const wwHuman = () => WW.ph === 'on' && WW.me === 'alive';
const wwHidden = id => (WW.hid || []).some(([i, u]) => i === id && u > wwNow());
const wwBtnOf = id => wwIsWolf() ? WW_BTN[id] : wwHuman() && id === 'bagBtn' ? ['hide', '🎭', 'ปลอมตัว'] : null;   // humans: 🎭 pass for a nameless townsperson
function wwCdLeft(k) { return Math.max(0, Math.ceil(((WW.sk?.[k + 'Cd'] || 0) - wwNow()) / 1000)); }
function wwBtns() {
  if (WW.ph !== 'on' && !$('#bagBtn')?.dataset.ww) return;
  for (const id of Object.keys(WW_BTN)) {
    const b = $('#' + id); if (!b) continue;
    if (id === 'actBtn') continue;   // (the action button is relabelled in the frame loop)
    const sk = wwBtnOf(id), on = !!sk, [k, ic, lb] = sk || [];
    if (on) {
      const cd = wwCdLeft(k), label = cd ? cd + ' วิ' : lb;
      if (!b.dataset.ww) { b.dataset.ww = b.innerHTML; b.dataset.wwTitle = b.title; }
      if (b.dataset.skill !== k) {
        b.dataset.skill = k; b.title = lb;
        b.innerHTML = '<span aria-hidden="true"></span><small></small>';
        b.firstChild.textContent = ic;
      }
      if (b.lastChild.textContent !== label) b.lastChild.textContent = label;
      b.classList.toggle('wwCd', cd > 0); b.classList.add('wwSk');
    }
    else if (b.dataset.ww) { b.innerHTML = b.dataset.ww; b.title = b.dataset.wwTitle; delete b.dataset.wwTitle; delete b.dataset.skill; delete b.dataset.ww; b.classList.remove('wwCd', 'wwSk'); }
  }
}
setInterval(wwBtns, 250);
for (const id of Object.keys(WW_BTN)) {
  const b = $('#' + id);
  const stop = e => { if (!wwBtnOf(id)) return false; e.stopImmediatePropagation(); e.preventDefault(); return true; };
  b.addEventListener('pointerdown', e => { const sk = wwBtnOf(id); if (stop(e)) { FX.play('click'); if (running && wwIsWolf()) setRun(false); send({ t: 'wwskill', k: sk[0] }); } }, true);
  const up = e => { if (joy && joy.id === e.pointerId) joyEnd(); stop(e); };   // the finger on the stick may lift over a wolf button: still let go of the stick
  b.addEventListener('pointerup', up, true); b.addEventListener('pointercancel', up, true); b.addEventListener('click', stop, true);
}
// 🩸 Blood Trail skill + ⚡ Super-Sprint visual aura for wolves
function drawSniff(X, Y, t) {
  if (!wwIsWolf()) return;
  const m = P.get(myId); if (!m) return;
  // ⚡ Super-Sprint aura ring around wolf while sprinting
  if ((WW.sk?.sprint || 0) > wwNow()) {
    const cx = m.rx * TS + X, cy = m.ry * TS + Y, k = (t % 380) / 380;
    ctx.save();
    ctx.strokeStyle = `rgba(255,60,90,${.9 - k * .7})`; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, TS * (.55 + k * .65), 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(255,220,60,${.8 - k * .6})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, TS * (.35 + k * .5), 0, 7); ctx.stroke();
    ctx.restore();
  }
  if (!wwSniffing()) return;
  // 🩸 Draw glowing crimson blood trails left by every non-disguised human
  const trails = WW.trails || [];
  if (trails.length) {
    ctx.save();
    const pul = .75 + Math.sin(t / 160) * .25;
    for (const tr of trails) {
      if (tr.length >= 2) {
        ctx.beginPath();
        for (let i = 0; i < tr.length; i++) {
          const sx = tr[i][0] * TS + X, sy = tr[i][1] * TS + Y;
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = `rgba(180,10,20,${.45 * pul})`; ctx.lineWidth = Math.max(4, TS * .16); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      }
      for (let i = 0; i < tr.length; i++) {
        const frac = (i + 1) / tr.length, sx = tr[i][0] * TS + X, sy = tr[i][1] * TS + Y;
        const r = Math.max(2.5, TS * (.08 + frac * .1));
        ctx.fillStyle = `rgba(220,18,28,${(.25 + frac * .7) * pul})`;
        ctx.beginPath(); ctx.ellipse(sx, sy, r * 1.2, r * .8, (i * 1.3) % 3, 0, 7); ctx.fill();
        if (i % 2 === 0) {
          ctx.fillStyle = `rgba(255,60,70,${(.2 + frac * .6) * pul})`;
          ctx.beginPath(); ctx.arc(sx + r * .9, sy - r * .5, r * .42, 0, 7); ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  // 🩸 Blood-red pointer arrow to nearest human
  let best = null, bd = 1e9; for (const id of WW.humans || []) { const o = P.get(id); if (!o || wwHidden(id)) continue; const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < bd) { bd = d; best = o; } }
  if (!best) return;
  const a = Math.atan2(best.ry - m.ry, best.rx - m.rx), cx = m.rx * TS + X, cy = m.ry * TS + Y, r = TS * 1.3 + Math.sin(t / 140) * 5;
  ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a);
  ctx.fillStyle = '#dc1428'; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(TS * .5, 0); ctx.lineTo(-TS * .28, -TS * .34); ctx.lineTo(-TS * .12, 0); ctx.lineTo(-TS * .28, TS * .34); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  sign(`🩸 ${best.name || ''} · ${Math.round(bd)} ม.`, cx, cy + TS * 1.05, { size: TS * .3, bg: 'rgba(175,14,24,.94)' });
}
const znNewbie = () => !!me?.created && Date.now() + (clockOff || 0) - me.created < 10 * 60e3;   // first 10 minutes: no zombie warning (fishing tutorial first)
function znHud() {
  if (ZN.ph === 'off' && WW.ph === 'off') { const el = $('#znBar'); if (el && !el.classList.contains('hidden')) el.classList.add('hidden'); return; }
  const el = $('#znBar'); if (!el) return;
  znList();
  if (ZN.ph === 'off' && (WW.ph === 'warn' || WW.ph === 'on')) return wwHud(el);
  if (ZN.ph !== 'warn' && ZN.ph !== 'on') { el.classList.add('hidden'); return; }
  if ((ZN.ph === 'warn' && (znSkip || znNewbie()) && !ZN.joined) || (ZN.ph === 'on' && ZN.me === 'out' && !specId)) { el.classList.add('hidden'); return; }
  const left = Math.max(0, Math.ceil(((ZN.endT || 0) - performance.now()) / 1000)), mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  let title, sub;
  if (ZN.ph === 'warn') { title = `ซอมบี้บุกใน ${mm}`; sub = ZN.joined ? (me && roomOf(me.x, me.y) ? '✅ เข้าร่วมแล้ว · ⚠️ ออกจากอาคารด่วน!' : '✅ เข้าร่วมแล้ว · เตรียมวิ่งหนี!') : '⏳ กดเลือกเข้าร่วมหรือไม่เข้าร่วม'; }
  else { title = `เอาตัวรอดอีก ${mm}`; sub = ZN.me === 'alive' ? `ระลอก ${ZN.wave || 1} · ผู้รอด ${ZN.alive} คน · ห้ามให้ซอมบี้ถึงตัว!` : `คุณสลบแล้ว · ผู้รอด ${ZN.alive} คน`; }
  el.classList.remove('hidden'); el.classList.toggle('warn', ZN.ph === 'warn'); el.classList.toggle('dead', ZN.me === 'dead');
  if (ZN.ph === 'on') sub += watchTxt(ZN);
  el.innerHTML = `${zIcon(ZN.ph === 'warn' ? 0 : ZN.me === 'dead' ? 6 : 1, 24)}<div><b><span class="bN">${title}</span><span class="bT">${mm}</span></b><small class="bL">${sub}</small></div>`;
}
setInterval(znHud, 250);
function znCard(html, cls, ms) {
  const d = document.createElement('div'); d.className = 'znCard ' + (cls || ''); d.innerHTML = html; document.body.appendChild(d);
  if (ZN.ph === 'on' || ZN.ph === 'warn') ms = Math.min(ms, 2600);   // short while you need to run
  d.onclick = () => d.remove(); setTimeout(() => d.classList.add('out'), ms); setTimeout(() => d.remove(), ms + 600);
}
function znMsg(m) {
  if (m.t === 'zn') {
    const was = ZN.ph, wasIn = ZN.me === 'alive' || ZN.me === 'dead';
    if (m.ph === 'end') {
      ZN = { ph: 'off' }; znSkip = 0; znHud();
      if (!wasIn && !m.won) return;
      FX.play(m.won ? 'levelup' : 'chime');
      znWinner(m);
      return;
    }
    ZN = { ...m, endT: performance.now() + Math.max(0, m.end - (Date.now() + clockOff)) };
    if (m.ph === 'warn' && was !== 'warn') { znSkip = 0; FX.play('eventBell'); if (!me?.guest && !me?.mis && !znNewbie()) popup('🧟 <b>คืนปล่อยผีกำลังจะเริ่ม!</b><br><small><span class="bL">ต้องการเข้าร่วมเอาตัวรอดจากซอมบี้รอบนี้ไหม? (ถ้าเข้าร่วมต้องออกมานอกอาคาร)</span><span class="bS">เข้าร่วมรอบนี้ไหม? ต้องออกมานอกอาคาร</span></small>', [['✅ เข้าร่วม', 'primary', () => { znSkip = 0; send({ t: 'znjoin', ok: 1 }); }], ['ไม่เข้าร่วม', '', () => { znSkip = 1; send({ t: 'znjoin', ok: 0 }); znHud(); }]], 30000, true); }
    if (m.ph === 'on' && was === 'warn' && m.me === 'alive') znCard(`${zIcon(1, 40)}<b>พวกมันมาแล้ว!</b><p>วิ่งหนี อย่าให้ซอมบี้เข้าใกล้ · ห้ามเข้าอาคาร</p>`, '', 2600);
    znHud();
  } else if (m.t === 'zspawn') {
    const t0 = performance.now();
    for (const [area, x, y] of m.p) { zDecals.push({ area, x, y, t: t0 + Math.random() * 300, i: Math.random() < .5 ? 0 : 3 }); if (Math.random() < .3) zDecals.push({ area, x: x + .4, y: y + .2, t: t0, i: Math.random() < .5 ? 1 : 4 }); }
  } else if (m.t === 'zdie') {
    FX.play('zbite');
    if (m.why === 'in') znCard(`<img src="assets/zoverrun.webp?v=1" alt=""><b>ซอมบี้ทะลักเข้ามาในอาคาร!</b><p>คุณโดนรุมจนสลบ ฟื้นขึ้นมาที่จัตุรัส</p>`, 'overrun', 4200);
    else znCard(`${zIcon(6, 40)}<b>โดนกัด!</b><p>คุณสลบไป ฟื้นขึ้นมาที่จัตุรัส · รอบนี้อดรางวัลผู้รอด</p>`, 'bite', 3600);
  }
}
// 👁 spectating: bitten on zombie night, or sitting out werewolf night, you can watch the players still running and flip to the next one
var specId = 0, specEl = null;
function specList() {
  const ids = ZN.ph === 'on' && ZN.me === 'dead' ? ZN.ids : null;
  return ids ? ids.filter(id => id !== myId && P.has(id)) : null;
}
function specGo(d) {
  const L = specList() || []; if (!L.length) return;
  const i = L.indexOf(specId); specId = L[i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length]; FX.play('click'); specTick();
}
let specSent = 0;
function specTick() {
  if (ZN.ph !== 'on' && !specEl && !specId) return;
  const L = specList();
  { const want = specId && L?.includes(specId) ? specId : 0; if (want !== specSent && ws?.readyState === 1) { specSent = want; send({ t: 'spec', id: want }); } }   // tell the server who we watch (survivors see 👁 counts)
  if (!L?.length) { specId = 0; specEl?.remove(); specEl = null; return; }
  if (specId && !L.includes(specId)) specId = L[0];   // the one you watched got caught: on to the next
  if (!specEl) {
    specEl = document.createElement('div'); specEl.id = 'specBar';
    specEl.innerHTML = '<button data-d="-1">◀</button><button class="nm" data-d="1"></button><button data-d="1">▶</button><button class="x" data-d="0">✖</button>';
    specEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d === '0') { specId = 0; FX.play('click'); specTick(); } else specGo(+b.dataset.d); });
    document.body.appendChild(specEl);
  }
  const p = specId && P.get(specId);
  specEl.querySelector('.nm').textContent = p ? `👁 ${p.name || 'ผู้เล่น'} (${L.indexOf(specId) + 1}/${L.length})` : `👁 ดูผู้เล่นที่ยังรอด (${L.length})`;
  specEl.querySelector('.x').style.display = specId ? '' : 'none';
}
setInterval(specTick, 300);