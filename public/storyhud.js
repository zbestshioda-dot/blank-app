// 💬 story as phone chat: a short bubble from the next story person; red dot until opened
const chatCliff = () => !lsGet('lt_hoodMet') && (!!me?.nb?.egg && !me.nb.egg.h || hoodOn());   // day-1 cliffhanger (egg waiting) until you meet the stranger
const chatKey = () => (MSV?.step && !MSV.end ? `${MSV.run}.${MSV.ch}.${MSV.si}` : '') + (chatCliff() ? hoodOn() ? 'h' : 'c' : '');
const chatNew = () => { const k = chatKey(); try { return !!k && localStorage.getItem('lt_chatSeen') !== k; } catch { return false; } };
function chatSeen() { if (chatCliff() && !lsGet('lt_hoodDue')) lsSet('lt_hoodDue', hoodDay()); try { localStorage.setItem('lt_chatSeen', chatKey()); } catch { } $('#phoneBtn')?.classList.toggle('has', false); }
// 📕 one line under today's quests: where the main story is at; tap opens it
function msHud() {
  const el = $('#msLine'), v = MSV; if (!el) return;
  const qb = $('#qBox'); if (qb && el.parentElement === qb && qb.parentElement) qb.parentElement.insertBefore(el, qb.nextSibling);   // 📖 under today's quests
  el.classList.toggle('hidden', !v);
  if (v && (v.end || !v.step)) el.innerHTML = `<i>📕</i><span><b>สาย 99 · จบรอบที่ ${v.run || 1} แล้ว</b><em>แตะดูย้อนหลัง · สมุดฉากจบ · เล่นรอบใหม่</em></span><u class="msFold">‹</u>`;
  if (chatNew()) { $('#phoneBtn')?.classList.add('has'); if (msHud.k !== chatKey()) { msHud.k = chatKey(); toast('💬 มีข้อความใหม่ในมือถือ', '💬', false); try { FX.play('chime'); navigator.vibrate?.(60); } catch { } } }
  if (v?.step && !v.end) {
    el.innerHTML = `<i>📖</i><span><b>บทที่ ${v.ch + 1}: ${esc(v.chs[v.ch] || '')}</b><em>${esc(msHint(v.step))}</em></span><u class="msFold">‹</u>`;
    if (v.ch === 0 && v.si === 0 && !nbActive() && !ngOn() && !obPopupBlocked()) {
      let seenI = ''; try { seenI = localStorage.getItem('lt_ms_intro') || ''; } catch { }
      if (!seenI && popOnce()) {
        try { localStorage.setItem('lt_ms_intro', '1'); } catch { }
        popup('📕 <b>เมืองนี้มีเนื้อเรื่องหลักด้วยนะ!</b><br><span class="bL">«สาย 99 ไม่เคยถึงปลายทาง» มี 8 บท 6 ฉากจบ พร้อมรางวัลเงินและเพชร</span><span class="bS">«สาย 99 ไม่เคยถึงปลายทาง» มี 8 บท</span>', [['📕 เริ่มบทที่ 1 เลย', 'primary', () => FN.openMain()], ['ไว้ทีหลัง', '', () => { }]], 15000, 'soft');
      }
    }
  }
}
$('#msLine')?.addEventListener('click', e => {
  e.stopPropagation(); FX.play('click'); const el = $('#msLine');
  if ((!document.body.classList.contains('hw') || document.body.classList.contains('farm')) && (e.target.closest('.msFold') || el.classList.contains('fold'))) { const f = el.classList.toggle('fold'); try { localStorage.setItem('lt_ms_fold', f ? '1' : ''); } catch { } return; }   // ‹ หุบ / แตะ 📖 เพื่อขยาย
  msGo();
});
// the next step of the main story (also a sign: public/nextgoal.js)
function msGo() {
  const st = MSV?.step, f = st?.npc && folkById(st.npc);   // 📍 a step with a place/person: walk there by itself (the panel only when there's nowhere to go)
  if (st && !MSV.end && st.k !== 'scene' && st.k !== 'choice') {
    const g0 = guide; if (st.nav) setGuide(st.nav, false, true); else if (f && f.npc != null) FN.folkGo({ id: f.npc, fid: f.id, x: f.x, y: f.y, area: f.area, name: f.name });
    if (guide && guide !== g0 && !guide.here) return;
  }
  if (st && !MSV.end && st.k === 'choice') return FN.msAsk();   // ❓ a decision: straight to the choice screen
  FN.openMain(MSV?.end || !st ? { ss: 1 } : null);   // the run is over: the line promises the endings and a new run
}
try { if (localStorage.getItem('lt_ms_fold')) $('#msLine')?.classList.add('fold'); } catch { }
// 📜 today's quests box: as wide as the chat box
// 🤝 today's town co-op goal: everyone's progress together, and your share
let COOPV = null;
function coopHud(m) {
  COOPV = m; const el = $('#coopLine'); if (!el) return; el.classList.remove('hidden');
  el.innerHTML = `<i>🤝</i><span><b>ทั้งเมือง: ${m.icon} ${esc(m.name)} ${m.got.toLocaleString()}/${m.n.toLocaleString()}${m.done ? ' ✅' : ''}</b><em>${m.done ? (m.me >= m.min ? `สำเร็จแล้ว! คุณช่วย ${m.me} ${m.unit} ได้ 💎${m.gems}` : 'สำเร็จแล้ว! พรุ่งนี้มาช่วยกันใหม่') : `คุณช่วยแล้ว ${m.me} ${m.unit} · ช่วยครบ ${m.min} ได้ 💎${m.gems}`}</em><s><u style="width:${Math.round(m.got / m.n * 100)}%"></u></s></span>`;
}
$('#coopLine')?.addEventListener('click', e => { e.stopPropagation(); FX.play('click'); const m = COOPV; if (m) toast(`🤝 เป้าหมายวันนี้ของทั้งเมือง: ${m.name} ให้ครบ ${m.n.toLocaleString()} ${m.unit} · ใครช่วย ${m.min} ${m.unit}ขึ้นไป ได้ 💎${m.gems} ตอนครบ · เปลี่ยนเป้าทุกวัน`, '🤝'); });