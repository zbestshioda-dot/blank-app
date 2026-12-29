'use strict';
/* ✉️ the letter box (24 Dec, user-set: pretty and fun to use; was a case in gang.js): every letter is an envelope with its sender's stamp. One you have not opened yet has a red seal; a tap opens it: the letter on its own sheet of paper, with the present inside.
   Second tab: writing one, on paper too, with the faces of your friends and the people in town to send it to. Look = public/css/sixteen_windows.css
   (part of game.js: the server puts this file back at its `//#part mailview.js` line, inside game.js's wrapper) */
const mlDay = t => { const d = new Date(t), n = new Date(), k = x => x.toLocaleDateString('en-CA'), h = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }); return k(d) === k(n) ? `วันนี้ ${h}` : k(d) === k(new Date(n - 864e5)) ? `เมื่อวาน ${h}` : d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) + ' ' + h; };
const mlName = n => String(n || '').replace(/^[^\p{L}\p{N}]+/u, '');   // the town's own letters start with an emoji: it is on the stamp
// the stamp: a player's face, a townsperson's portrait, or the town's own mark
function mlStamp(from) {
  const f = (me.friends || []).find(f => f.n === from), face = pplIn(from) || f && CTC_FACE?.get(f.p);
  if (!face && !f && picOf(from)) return `<span class="mlS">${folkFace({ name: from }, 54)}</span>`;
  if (!face && !f && /Lifetown|เทศบาล|ทีมงาน/.test(from)) return '<span class="mlS town"><img src="assets/ui/icon192.png" alt=""></span>';
  const ic = !face && !f && /^[^\p{L}\p{N}]+/u.exec(from); if (ic) return `<span class="mlS"><i>${esc(ic[0].trim())}</i></span>`;
  return `<span class="mlS">${pplFace(face || f?.p || '', from)}</span>`;
}
const mlGift = x => x.gift && !x.got, mlGo = x => x.go === 'gacha' && gcOn(), mlPk = x => mlGift(x) && x.gift.pick, mlLate = x => mlPk(x) && Date.now() + clockOff >= x.gift.end;   // mlPk: pick one of three (pickgift.js)
// what is in the box: [picture or emoji, words]
const mlIn = g => [g.pick && ['🎽', 'เลือก 1 จาก 3 ตัวละคร'], g.outfit && G.outfitDefs[g.outfit] && ['🎽', ofName(G.outfitDefs[g.outfit])], g.vehicle && G.shop?.vehicles?.[g.vehicle] && [G.shop.vehicles[g.vehicle].icon || '🚗', G.shop.vehicles[g.vehicle].name], g.gems && ['<img src="assets/hud/gem.webp?v=d1" alt="">', `${g.gems} เพชร`], g.money && ['<img src="assets/hud/coin.webp?v=d1" alt="">', money(g.money)], g.eggs && ['🥚', `ไข่สัตว์เลี้ยง x${g.eggs}`],
  ...Object.entries(g.items || {}).map(([k, q]) => G.items[k] && [itemIco(k, 34, 30), `${esc(G.items[k].name)} x${q}`])].filter(Boolean);
function mailPanel(p) {
  if (!p.read) { p.read = 1; p.nu = new Set(mailList.filter(x => !x.read).map(x => x.id)); if ((me.mailN || 0) > 0) send({ t: 'mailread' }); }   // sealed until you tap them, though the server already counts them as read
  if ((me.friends || []).length) ctcAsk(me.friends.map(f => f.p).join());
  const mt = p.mt || (p.to ? 'w' : 'in'), L = [...mailList].sort((a, b) => !!mlGift(b) - !!mlGift(a)), nu = L.filter(x => p.nu.has(x.id)).length, gifts = L.filter(x => mlGift(x) && !mlGo(x) && !mlLate(x));
  const bar = fkTabBar([['in', '📬', 'จดหมาย', { fn: 'qtab', set: { mt: 'in', to: '' } }, nu > 0], ['w', '✍️', 'เขียนจดหมาย', { fn: 'qtab', set: { mt: 'w' } }]], mt);
  if (mt === 'w') return `<h2>จดหมาย</h2><div class="fk ml">${bar}${mlWrite(p)}</div>`;
  const env = x => { const nw = p.nu.has(x.id), g = mlGift(x) && !mlLate(x); return `<button class="mlE${nw ? ' new' : ''}${g ? ' mlGf' : ''}" data-m="${svJ({ fn: 'mlOpen', id: x.id })}">${mlStamp(x.from)}<span class="mlT"><small>${mlDay(x.t)}</small><b data-raw>${esc(mlName(x.from))}</b><em>${esc(String(x.text || '').replace(/\s+/g, ' ').slice(0, 90))}</em></span>${g ? '<strong>🎁 มีของขวัญ</strong>' : ''}${nw ? '<i class="mlW"></i>' : ''}</button>`; };
  return `<h2>จดหมาย</h2><div class="fk ml">${bar}<div class="mlH"><img src="assets/phapp2/mail.webp?v=1" alt=""><span><b>${nu ? `มี ${nu} ฉบับยังไม่ได้เปิด` : gifts.length ? `มีของขวัญรอรับ ${gifts.length} ฉบับ` : L.length ? 'อ่านครบทุกฉบับแล้ว' : 'กล่องยังว่างอยู่'}</b><small>${L.length ? `เก็บไว้ ${L.length} จาก 50 ฉบับล่าสุด` : 'ส่งหาเพื่อนก่อนก็ได้ แม้เขาจะออฟไลน์'}</small></span></div>
    ${gifts.length > 1 ? `<div class="mdC"><span><b>ของขวัญรอคุณอยู่ ${gifts.length} ฉบับ</b></span>${B('รับทั้งหมด', { fn: 'mlAll' }, 'primary')}</div>` : ''}
    ${L.length ? `<div class="mlL">${L.map(env).join('')}</div>` : `<div class="mlNo"><p>ยังไม่มีจดหมายถึงคุณ</p><div class="fkBt">${B('เขียนฉบับแรก', { fn: 'qtab', set: { mt: 'w' } }, 'primary')}</div></div>`}</div>`;
}
function mlWrite(p) {
  const fr = (me.friends || []).map(f => ({ n: f.n, f: pplIn(f.n) || CTC_FACE?.get(f.p) || f.p })), names = new Set(fr.map(x => x.n)), near = [...P.values()].filter(x => !x.npc && x.id !== myId && !names.has(x.name)).map(x => ({ n: x.name, f: { g: x.g, lk: x.lk || {}, of: x.of || '' } })), all = [...fr, ...near].slice(0, 24);
  return `${p.sent ? `<div class="mlOk"><i>📨</i><span><b>ส่งถึง <span data-raw>${esc(p.sent)}</span> แล้ว</b><small>เขาจะเห็นทันที หรือตอนเข้าเกมครั้งหน้า</small></span></div>` : ''}
    <div class="mlP"><label for="mailTo">ถึง</label><input id="mailTo" maxlength="16" list="mailNames" placeholder="ชื่อตัวละคร" value="${esc(p.to || '')}" autocomplete="off"><datalist id="mailNames">${all.map(x => `<option value="${esc(x.n)}">`).join('')}</datalist>
      <textarea id="mailText" maxlength="500" placeholder="เขียนข้อความของคุณที่นี่"></textarea><div class="mlSg"><small>จาก <b data-raw>${esc(me.name)}</b></small></div></div>
    ${all.length ? `<div class="mlTo"><small>แตะเพื่อเลือกคนรับ</small><div>${all.map(x => `<button data-m="${svJ({ fn: 'mlTo', to: x.n })}" class="${p.to === x.n ? 'on' : ''}">${pplFace(x.f, x.n)}<b data-raw>${esc(x.n)}</b></button>`).join('')}</div></div>` : ''}
    <div class="fkBt mlB">${B('📨 ส่งจดหมาย', { fn: 'mailSend' }, 'primary')}</div>`;
}
// 📜 the opened letter
FKPOP.letter = q => {
  const x = mailList.find(x => x.id === q.id); if (!x) return ''; const g = x.gift, L = g ? mlIn(g) : [], town = /^[^\p{L}\p{N}]|Lifetown/u.test(x.from) || picOf(x.from);
  return `<div class="mlR"><div class="mlRh">${mlStamp(x.from)}<span><small>จาก</small><b data-raw>${esc(mlName(x.from))}</b><small>${mlDay(x.t)}</small></span></div><p data-raw>${esc(x.text)}</p></div>
    ${g ? `<div class="mlG${x.got ? ' got' : ''}"><b>${x.got ? 'รับของขวัญแล้ว' : 'ของขวัญในซอง'}</b><div>${(L.length ? L : [['🎁', 'ของขวัญ']]).map(([i, t]) => `<span>${i[0] === '<' ? i : `<i>${i}</i>`}<em>${t}</em></span>`).join('')}</div>${mlGo(x) ? B(x.got ? 'ไปที่ตู้กาชา' : 'รับตั๋วแล้วไปหมุนเลย', { fn: 'mailGo', id: x.id }, 'primary') : x.got ? '' : mlLate(x) ? '<small>หมดเวลารับแล้ว</small>' : mlPk(x) ? B('รับของขวัญ', { fn: 'pgOpen', id: x.id }, 'primary') : B('รับของขวัญ', { t: 'mailclaim', id: x.id }, 'primary')}</div>` : ''}
    <div class="fkBt mlX">${x.go === 'mentor' ? B('เปิดสมุดคู่', { fn: 'mtoOpen' }, 'primary') : x.go === 'nyphoto' ? B('ดูรูปหมู่', { fn: 'nypOpen' }, 'primary') : x.go === 'week' ? B('ดูเรื่องของเมือง', { fn: 'open', kind: 'week' }, 'primary') : town ? '' : B('ตอบกลับ', { fn: 'mailReply', to: x.from }, 'primary')}${B(q.del ? 'แตะอีกครั้งเพื่อทิ้ง' : 'ทิ้งจดหมาย', q.del ? { t: 'maildel', id: x.id } : { fn: 'fkPopSet', set: { del: 1 } }, q.del ? 'bad' : 'flat')}</div>${q.del && mlGift(x) ? '<p class="fkTip mlD">ยังไม่ได้รับของขวัญในฉบับนี้ ถ้าทิ้งของจะหายไปด้วย</p>' : ''}`;
};
Object.assign(FN, {
  mlOpen(m) { if (!panel) return; panel.nu?.delete(m.id); FN.fkPop({ k: 'letter', id: m.id, c: 'mlPc' }); refreshPanel(true); },
  mlTo(m) { panel.to = m.to; FX.play('click'); refreshPanel(true); const e = $('#mailTo'); if (e) e.value = m.to; },
  mlAll() { FX.play('click'); mailList.filter(x => mlGift(x) && !mlGo(x) && !mlPk(x)).forEach((x, i) => setTimeout(() => send({ t: 'mailclaim', id: x.id }), i * 150)); },
  mailReply(m) { if (!panel) return; panel.pop = null; panel.to = m.to; panel.mt = 'w'; refreshPanel(true); const e = $('#mailTo'); if (e) e.value = m.to; $('#mailText')?.focus(); },
});
