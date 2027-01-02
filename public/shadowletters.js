'use strict';
// 🔐 Shadow Letters panel (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- 🔐 Shadow Letters: the coded letter, then the mind palace (who / why / how, each pinned to evidence). Rules: server/shadow.js
let SHP = null;   // this letter's draft: { id, who, why, how, pins: { who: [], why: [], how: [] } }
const shDraft = k => { const id = k.code.join(''); if (SHP?.id !== id) SHP = { id, who: null, why: null, how: null, pins: { who: [], why: [], how: [] } }; return SHP; };
const shDist = s => { const m = P.get(myId); return s && m && areaOf(m.x, m.y)?.id === s.area ? Math.hypot(s.x - m.x, s.y - m.y) : 999; };   // how far the named place is
function shadowPanel() {
  const k = me.sh; if (!k) return `<h2>🔐 จดหมายจากเงา</h2><div class="sub">ยังไม่มีจดหมาย · รับได้ที่ผู้กองเดชในหอสมุดเมือง</div>${B('พาไปหาผู้กองเดช', { fn: 'guide', key: 'staff_detective' }, 'primary')}`;
  const P = shDraft(k), L = k.letter || [], quit = B('ทิ้งจดหมาย', { t: 'shadow', op: 'quit' }, 'rwQ');
  const paper = `<div class="rwLt"><img src="assets/shadow_face.webp?v=1" alt="" draggable="false"><p>${L.map(l => esc(l)).join('<br>').replace(/⟨[^⟩]*⟩/, '')}</p><div>${k.code.map(e => `<span>${e}<b>${k.decoded ? '' : esc(k.known[e] || '?')}</b></span>`).join('')}</div>${k.decoded ? `<strong>${esc(k.place)}</strong>` : ''}</div>`;
  const head = `<h2>🔐 จดหมายจากเงา</h2>${rwFacts([['เหลือเวลา', '<span class="miscd"></span>'], k.wrongs && ['เงาจำความผิดพลาด', `${k.wrongs} ครั้ง ค่าจ้างสูงขึ้น`]])}`;
  if (!k.decoded) {
    const lock = Math.max(0, k.lockUntil - Date.now() - clockOff);
    return `${head}${paper}<div class="secT">ที่ไหนกันนะ</div><div class="rwO two">${k.places.map(n => B(esc(n), { t: 'shadow', op: 'guess', name: n }, '', !!lock)).join('')}</div><div class="sub">${lock ? `สมองตื้อ รออีก ${Math.ceil(lock / 1000)} วินาที` : 'รูป 1 รูปแทนตัวอักษร 1 ตัว สระกับวรรณยุกต์ก็นับ รูปเดียวกันคือตัวเดียวกัน'}</div>${quit}`;
  }
  if (!k.ev.length) {
    const s = G.stations.find(q => q.id === k.st), d = shDist(s);
    return `${head}${paper}${d <= 3.8 || !s ? B('🔎 ตรวจที่เกิดเหตุ', { t: 'shadow', op: 'look' }, 'primary big') : `<button class="primary big" data-detnav="${s.x},${s.y}" data-label="${esc(k.place)}">นำทางไป${esc(k.place)}</button><div class="sub">ไปให้ทันเวลา แล้วตรวจที่เกิดเหตุ</div>`}${quit}`;
  }
  const slot = (key, title, opts) => `<div class="rwQs${P[key] != null && P.pins[key].length ? ' ok' : ''}"><b>${title}</b><div class="rwO">${opts.map((o, i) => B(o, { fn: 'shPick', key, i }, P[key] === i ? 'on' : '')).join('')}</div>
    <div class="rwE"><small>หลักฐานข้อไหนบอก</small>${k.ev.map((e, i) => B(i + 1, { fn: 'shPin', key, id: e.id }, P.pins[key].includes(e.id) ? 'on' : '')).join('')}</div></div>`;
  const miss = ['who', 'why', 'how'].filter(q => P[q] == null || !P.pins[q].length).length;
  return `${head}<div class="secT">หลักฐานจาก${esc(k.place)} · ${esc(k.loot)}หาย</div><div class="rwB">${k.ev.map((e, i) => `<div class="rwN"><em>${i + 1}</em><p>${esc(e.text)}</p></div>`).join('')}</div>
    ${slot('who', '👤 ใครทำ', k.sus.map(q => `${esc(q.name)}<small>ถนัด${esc(q.hand)} · ${esc(q.job)}</small>`))}${slot('why', '💭 ทำไปทำไม', k.motives.map(esc))}${slot('how', '🚪 เข้ามาอย่างไร', k.methods.map(esc))}
    ${B(miss ? `ยังขาดอีก ${miss} ข้อ` : '📜 ยื่นสรุปคดี', { fn: 'shSolve' }, 'primary big', !!miss)}<div class="sub">ยื่นแล้วถึงจะรู้ว่าถูกไหม สรุปผิดก็ปิดคดีได้ แต่เงาจะจำ</div>${quit}`;
}
// 🔎 a case is closed (a letter or "who did it?"): every answer, what you said, and the evidence that showed it
function caseEndHtml(d) {
  return `<h2>${esc(d.icon)} ${esc(d.title)}</h2><div class="rwEd${d.ok ? '' : ' no'}"><b>${d.ok ? 'ปิดคดีสำเร็จ' : 'ยังไม่ใช่'}</b>${d.pay ? `<span>${fkCoin(d.pay)}</span>` : ''}</div>${d.rows.map(r => `<div class="rwA ${r.ok ? 'ok' : 'no'}"><small>${r.q}</small><b>${esc(r.ans)}</b>${r.ok ? '' : `<p>คุณตอบ ${esc(r.you)}</p>`}<p>${esc(r.why)}</p></div>`).join('')}
    ${d.note ? `<div class="sub">${esc(d.note)}</div>` : ''}${B('เข้าใจแล้ว', { fn: 'ceOk' }, 'primary big')}`;
}
Object.assign(FN, {
  ceOk: () => closePanel(),
  shPick: m => { SHP[m.key] = m.i; FX.play('click'); refreshPanel(); },
  shPin: m => { const a = SHP.pins[m.key], i = a.indexOf(m.id); i < 0 ? a.push(m.id) : a.splice(i, 1); FX.play('click'); refreshPanel(); },
  shSolve: () => popup('📜 ยื่นสรุปคดีนี้?<br><small>ยื่นแล้วแก้ไม่ได้</small>', [['📜 ยื่นเลย', 'good', () => send({ t: 'shadow', op: 'solve', who: SHP.who, why: SHP.why, how: SHP.how, pins: SHP.pins })], ['ยังก่อน', '', () => { }]]),
});
// 📣 the latest updates as a plain-text Facebook post (Facebook no longer lets apps post to groups, so the admin pastes it)
const fbClean = h => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
function fbNewCount() { let v = ''; try { v = localStorage.getItem('lt_fbpost') || ''; } catch { } const i = NEWS.findIndex(n => n.v === v); return i < 0 ? 1 : Math.max(1, i); }
function fbText(n) {
  const L = NEWS.slice(0, n);
  return [`🆕 อัปเดตเกม Lifetown ชีวิตนี้ปั้นได้! (${L[0].d.replace(/\s*\(.*\)/, '')})`, '',
    ...L.flatMap(x => x.items.map(t => '• ' + fbClean(t))), '', `🎮 เล่นฟรีบนมือถือ/คอม ไม่ต้องโหลด: ${location.origin}`, '#Lifetown #เกมมือถือ #เกมออนไลน์'].join('\n');
}
// the news pops up only while the player is idle: it used to open the moment a farm/shop panel closed and swallow the next tap
let newsDone = false, lastTapT = 0;
addEventListener('pointerdown', () => { lastTapT = Date.now(); }, true);
function checkNews() {
  if (newsDone || me && (nbQuiet() || newDay())) return;   // a newcomer sees the news from tomorrow on
  let seen = ''; try { seen = localStorage.getItem('lt_news') || ''; } catch { }
  if (seen === NEWS[0].v || !me) return;
  const dw = $('#dailyWrap'), busy = panel || $('.hatchPop') || $('#reqs .req') || $('#payBan') || (dw && dw.offsetParent) || $('#tut')?.offsetParent && !$('#tut').classList.contains('hidden') || !$('#mg')?.classList.contains('hidden');
  if (busy || Date.now() - lastTapT < 8000) return void setTimeout(checkNews, 2500);   // wait until nothing else is on screen (daily reward, top-up banner, a panel...) and the player has stopped tapping
  if (!popOnce()) return;   // another pop-up had this visit: the news waits for the next one
  newsDone = true; try { localStorage.setItem('lt_news', NEWS[0].v); } catch { }
  openPanel({ kind: 'news', brief: 1, since: seen });
}

