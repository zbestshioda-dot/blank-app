'use strict';
/* 🚨 the emergency room's window: the call (a heart line), what the case asks step by step, pay. The hands-on games = icu.js. Rules: icu.* in server/index.js + server/icugame.js.
   (part of game.js: `//#part icuview.js`) Look = the "🚨 ICU" block at the end of style.css */
const icLine = c => `<svg class="icL ${c}" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 34${Array.from({ length: 5 }, (_, i) => { const x = i * 80; return ` L${x + 22} 34 L${x + 28} 28 L${x + 34} 34 L${x + 39} 40 L${x + 45} 5 L${x + 52} 54 L${x + 57} 34 L${x + 80} 34`; }).join('')}"/></svg>`;
function icuHtml(p) {
  const st = p.st, m = me.mis?.kind === 'icu' ? me.mis : null, w = poSecs(me.icuNext), pay = G.icu.pay[Math.min(me.lv, G.icu.pay.length) - 1] * 2.2, doc = job('doctor');
  if (!SFT.at?.steth) sftLoad('doctor').then(() => { if (panel?.st === st) refreshPanel(true); });
  const top = `<div class="icT${m ? ' on' : ''}">${icLine(m ? 'fast' : '')}<div>${m ? `<small>${esc(m.who || '')}</small><b>${esc(m.title)}</b>` : `<small>ห้องฉุกเฉิน</small><b>${w > 0 && doc ? 'กำลังรอเคสใหม่' : 'พร้อมรับคนไข้'}</b>`}</div>${m ? '<strong class="miscd"></strong>' : ''}</div>`;
  if (!doc) return `<div class="fk pol icu">${fkName('ห้องฉุกเฉิน')}${top}<div class="poJ hoJ">${sftPic('steth', 4)}<p><b>เฉพาะคุณหมอเท่านั้น</b>หมอรับเคสด่วนที่นี่ แล้วลงมือรักษาเองทุกขั้น ปั๊มหัวใจ ผ่าตัด อ่านฟิล์ม</p></div></div>`;
  if (m) return `<div class="fk pol icu">${fkName('ห้องฉุกเฉิน')}${top}<p class="icS">${esc(m.story.replace(/^.*? · /, ''))}</p><ol class="icW">${m.steps.map((s, i) => `<li class="${s.done ? 'ok' : i === m.i ? 'cu' : ''}"><i>${s.done ? '✓' : i + 1}</i><b>${esc(s.label)}</b><small>${s.done ? 'เสร็จแล้ว' : i === m.i ? s.k === 'go' ? 'เดินไปหยิบเลย' : 'เดินไปแล้วลงมือได้เลย' : ''}</small></li>`).join('')}</ol><div class="fkBt">${B('ส่งต่อให้หมอคนอื่น', { t: 'act', st, a: 'quit' })}${B('ไปรักษา', { fn: 'poGo' }, 'primary')}</div></div>`;
  const skill = [['steth', 'ปั๊มหัวใจตามจังหวะ'], ['bandage', 'ผ่าตัด เย็บ ห้ามเลือด'], ['card', 'หารอยร้าวในฟิล์ม'], ['drip', 'ตวงยาให้พอดี']];
  return `<div class="fk pol icu">${fkName('ห้องฉุกเฉิน')}${top}<div class="icG">${B(me.mis ? 'มีงานอื่นค้างอยู่' : w > 0 ? `เคสต่อไปในอีก ${w} วิ` : `รับเคสฉุกเฉิน ${poE(G.icu.energy)}`, { t: 'act', st, a: 'start' }, 'primary big', !!me.mis || w > 0)}<p>ได้ราว <b>${money(pay)}</b> ต่อเคส เร็วกว่าครึ่งเวลาได้เพิ่ม 25% ลงมือแม่นๆ ได้โบนัสอีก</p></div><h4>ในเคสต้องทำอะไรบ้าง</h4><div class="icK">${skill.map(([k, t]) => `<div>${sftPic(k, 3.4)}<b>${t}</b></div>`).join('')}</div></div>`;
}
