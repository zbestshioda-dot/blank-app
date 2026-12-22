'use strict';
// 🔐 Shadow Letters panel (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- 🔐 Shadow Letters: the coded letter, then the mind palace (who / why / how, each pinned to evidence). Rules: server/shadow.js
let SHP = null;   // this letter's draft: { id, who, why, how, pins: { who: [], why: [], how: [] }, sel }
const shDraft = k => { const id = k.code.join(''); if (SHP?.id !== id) SHP = { id, who: null, why: null, how: null, pins: { who: [], why: [], how: [] }, sel: null }; return SHP; };
const shDist = s => { const m = P.get(myId); return s && m && areaOf(m.x, m.y)?.id === s.area ? Math.hypot(s.x - m.x, s.y - m.y) : 999; };   // how far the named place is
function shadowPanel() {
  const k = me.sh; if (!k) return `<h2>🔐 จดหมายจากเงา</h2><div class="sub">ยังไม่มีจดหมาย · รับได้ที่ผู้กองเดชในหอสมุดเมือง</div>`;
  const P = shDraft(k), L = k.letter || [], cell = e => `<span style="display:inline-flex;flex-direction:column;align-items:center;margin:2px;padding:4px 6px;border-radius:8px;background:#f5ead2;min-width:34px"><span style="font-size:22px">${e}</span><b style="min-height:20px">${k.decoded ? '' : esc(k.known[e] || '_')}</b></span>`;
  const paper = `<div style="background:url(assets/shadow_paper.webp?v=1) center/100% 100% no-repeat;padding:26px 30px 30%;font-family:serif;color:#3b2a1a;margin:6px 0"><img src="assets/shadow_face.webp?v=1" alt="" style="float:left;width:56px;height:56px;border-radius:50%;margin:0 8px 4px 0;box-shadow:0 0 0 2px #5a1a1a">${L.map(l => esc(l)).join('<br>').replace(/⟨[^⟩]*⟩/, '')}<div style="margin-top:6px;text-align:center">${k.code.map(cell).join('')}</div>${k.decoded ? `<div style="text-align:center"><b>= ${esc(k.place)}</b></div>` : ''}</div>`;
  const head = `<h2>🔐 จดหมายจากเงา</h2><div class="sub">เหลือเวลา <b class="miscd"></b>${k.wrongs ? ` · 🎭 เงาจำความผิดพลาดของคุณได้ ${k.wrongs} ครั้ง (ค่าจ้างคดีนี้สูงขึ้น)` : ''}</div>`;
  if (!k.decoded) {
    const lock = Math.max(0, k.lockUntil - Date.now() - clockOff);
    return `${head}${paper}<div class="jobbox">🧩 อีโมจิ 1 ตัว = ตัวอักษรไทย 1 ตัว (สระ วรรณยุกต์ก็นับ) · ตัวเดียวกันใช้อีโมจิเดียวกัน · ดูรูปคำแล้วเลือกสถานที่${lock ? `<br>🧠 สมองตื้อ... รออีก ${Math.ceil(lock / 1000)} วินาที` : ''}</div>
      <div class="grid2">${k.places.map(n => B(esc(n), { t: 'shadow', op: 'guess', name: n }, '', !!lock)).join('')}</div>${B('🏳️ ทิ้งจดหมาย', { t: 'shadow', op: 'quit' }, 'warn')}`;
  }
  if (!k.ev.length) {
    const s = G.stations.find(q => q.id === k.st);
    const d = shDist(s);
    return `${head}${paper}<div class="jobbox">🏃 ไปที่ <b>${esc(k.place)}</b> ให้ทัน แล้วกดปุ่มใหญ่เพื่อตรวจที่เกิดเหตุ</div>${d <= 3.8 || !s ? B('🔎 ตรวจที่เกิดเหตุ', { t: 'shadow', op: 'look' }, 'primary big') : `<button class="primary big" data-detnav="${s.x},${s.y}" data-label="${esc(k.place)}">📍 นำทางไป${esc(k.place)}</button>`}${B('🏳️ ทิ้งจดหมาย', { t: 'shadow', op: 'quit' }, 'warn')}`;
  }
  const evOf = id => k.ev.find(e => e.id === id), sel = P.sel;
  const cards = k.ev.map(e => `<div class="item" style="display:block;${sel === e.id ? 'outline:3px solid #c0392b' : ''}">${esc(e.text)}<div style="text-align:right">${B(sel === e.id ? '📌 กำลังถือ · แตะช่องด้านล่าง' : '📌 หยิบไปปัก', { fn: 'shSel', id: e.id }, 'mini')}</div></div>`).join('');
  const slot = (key, title, opts) => `<div class="jobbox"><b>${title}</b><div class="grid2" style="margin:4px 0">${opts.map((o, i) => B(esc(o), { fn: 'shPick', key, i }, P[key] === i ? 'primary' : '')).join('')}</div>
    ${P.pins[key].map(id => `<div style="color:#c0392b">🧵 ${esc((evOf(id)?.text || '').slice(0, 60))}…</div>`).join('') || '<small>ยังไม่ได้ปักหลักฐาน</small>'}${sel ? `<div>${B(P.pins[key].includes(sel) ? '✂️ ดึงหลักฐานออก' : '🧵 ปักหลักฐานที่ถืออยู่ที่นี่', { fn: 'shPin', key }, 'mini good')}</div>` : ''}</div>`;
  const ready = ['who', 'why', 'how'].every(q => P[q] != null && P.pins[q].length);
  return `${head}<img src="assets/shadow_board.webp?v=1" alt="" style="display:block;width:100%;max-height:110px;object-fit:cover;border-radius:10px;margin:4px 0"><div class="jobbox">🧠 <b>วังความทรงจำ</b> · หยิบหลักฐานไปปักใต้ข้อสรุปแต่ละช่อง แล้วยื่นสรุป · เกมจะไม่บอกว่าถูกจนกว่าจะยื่น (สรุปผิดก็ปิดคดีได้... แต่เงาจะจำ)</div>
    <h3>🗂️ หลักฐานจาก${esc(k.place)} · ${esc(k.loot)}หาย</h3><div class="list">${cards}</div>
    ${slot('who', '👤 ใครทำ?', k.sus.map(q => `${q.name} · ถนัด${q.hand} · ${q.job}`))}${slot('why', '💭 ทำไม?', k.motives)}${slot('how', '🚪 อย่างไร?', k.methods)}
    ${B('📜 ยื่นสรุปคดี', { fn: 'shSolve' }, 'primary big', !ready)}${B('🏳️ ทิ้งจดหมาย', { t: 'shadow', op: 'quit' }, 'warn')}`;
}
// 🔎 a case is closed (a letter or "who did it?"): every answer, what you said, and the evidence that showed it
function caseEndHtml(d) {
  return `<h2>${esc(d.icon)} ${d.ok ? 'ปิดคดีสำเร็จ!' : 'เฉลยคดี'}</h2><div class="sub">${esc(d.title)}</div><div class="caseEnd">${d.rows.map(r => `<div class="ceR ${r.ok ? 'ok' : 'no'}"><b>${r.q}</b><div><strong>${r.ok ? '✅' : '❌'} ${esc(r.ans)}</strong>${r.ok ? '' : `<small>คุณตอบ: ${esc(r.you)}</small>`}<small>${esc(r.why)}</small></div></div>`).join('')}</div>
    ${d.pay ? `<div class="cePay">+${d.pay.toLocaleString()} LC</div>` : ''}${d.note ? `<div class="sub">${esc(d.note)}</div>` : ''}${B('👌 เข้าใจแล้ว', { fn: 'ceOk' }, 'primary big')}`;
}
Object.assign(FN, {
  ceOk: () => closePanel(),
  shSel: m => { SHP.sel = SHP.sel === m.id ? null : m.id; FX.play('click'); refreshPanel(); },
  shPick: m => { SHP[m.key] = m.i; FX.play('click'); refreshPanel(); },
  shPin: m => { const a = SHP.pins[m.key], i = a.indexOf(SHP.sel); i < 0 ? a.push(SHP.sel) : a.splice(i, 1); SHP.sel = null; FX.play('click'); refreshPanel(); },
  shSolve: () => popup('📜 ยื่นสรุปคดีนี้?<br><small>ยื่นแล้วแก้ไม่ได้</small>', [['📜 ยื่นเลย', 'good', () => send({ t: 'shadow', op: 'solve', who: SHP.who, why: SHP.why, how: SHP.how, pins: SHP.pins })], ['ยังก่อน', '', () => { }]]),
});
// 📣 the latest updates as a plain-text Facebook post (Facebook no longer lets apps post to groups, so the admin pastes it)
const fbClean = h => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
function fbNewCount() { let v = ''; try { v = localStorage.getItem('lt_fbpost') || ''; } catch { } const i = NEWS.findIndex(n => n.v === v); return i < 0 ? 1 : Math.max(1, i); }
function fbText(n) {
  const L = NEWS.slice(0, n);
  return [`🆕 อัปเดตเกม Lifetown ชีวิตนี้เลือกได้! (${L[0].d.replace(/\s*\(.*\)/, '')})`, '',
    ...L.flatMap(x => x.items.map(t => '• ' + fbClean(t))), '', `🎮 เล่นฟรีบนมือถือ/คอม ไม่ต้องโหลด: ${location.origin}`, '#Lifetown #เกมมือถือ #เกมออนไลน์'].join('\n');
}
// the pop-up after an update shows only the top 3 lines (put the big ones first in NEWS); ⚙️ → 🆕 shows everything
function newsHtml(p) {
  if (p?.brief) {
    const i = NEWS.findIndex(n => n.v === p.since), L = NEWS.slice(0, i < 1 ? 1 : i).flatMap(n => n.items), more = L.length - 3;
    return `<h2>🆕 มีอะไรใหม่</h2><ul style="margin:4px 0 0;padding-left:20px;line-height:1.7;font-size:15px">${L.slice(0, 3).map(t => `<li>${t}</li>`).join('')}</ul>`
      + (more > 0 ? `<div class="sub" style="margin-top:8px">และอีก ${more} อย่าง</div>` : '') + `<div style="margin-top:10px">${B('📜 ดูอัปเดตทั้งหมด', { fn: 'open', kind: 'news' })}</div>`;
  }
  const count = p.n || 5;
  const cards = NEWS.slice(0, count).map(n => {
    const [first, ...rest] = n.items;
    const cover = '<img class="newsCover" src="assets/hud/news.webp" alt="">';
    const title = first.replace(/<[^>]*>/g, '');
    const headline = Array.from(title).slice(0, 52).join('') + (Array.from(title).length > 52 ? '…' : '');
    if (title === headline && !rest.length) return `<div class="newsStory">${cover}<span>📅 ${n.d}</span> ${first}</div>`;
    return `<details class="newsStory"><summary>${cover}<span>📅 ${n.d}</span> ${esc(headline)}</summary>
      <ul>${(title === headline ? rest : n.items).map(t => `<li>${t}</li>`).join('')}</ul></details>`;
  }).join('');
  const more = NEWS.length - count;
  return `<h2>🆕 อัปเดตล่าสุด</h2>${cards}` + (more > 0 ? B(`📜 ดูย้อนหลังเพิ่ม (เหลืออีก ${more} ครั้ง)`, { fn:'qtab', set:{n:count + 5} }) : '');
}
// the news pops up only while the player is idle: it used to open the moment a farm/shop panel closed and swallow the next tap
let newsDone = false, lastTapT = 0;
addEventListener('pointerdown', () => { lastTapT = Date.now(); }, true);
function checkNews() {
  if (newsDone || me && nbQuiet()) return;   // a newcomer sees the news from tomorrow on
  let seen = ''; try { seen = localStorage.getItem('lt_news') || ''; } catch { }
  if (seen === NEWS[0].v || !me) return;
  const dw = $('#dailyWrap'), busy = panel || $('#payBan') || (dw && dw.offsetParent) || $('#tut')?.offsetParent && !$('#tut').classList.contains('hidden') || !$('#mg')?.classList.contains('hidden');
  if (busy || Date.now() - lastTapT < 8000) return void setTimeout(checkNews, 2500);   // wait until nothing else is on screen (daily reward, top-up banner, a panel...) and the player has stopped tapping
  if (!popOnce()) return;   // another pop-up had this visit: the news waits for the next one
  newsDone = true; try { localStorage.setItem('lt_news', NEWS[0].v); } catch { }
  openPanel({ kind: 'news', brief: 1, since: seen });
}

