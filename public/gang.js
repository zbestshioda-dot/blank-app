'use strict';
// 🏴 gang / club panel (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- gang / club panel (phone app 🏴)
function invitePanel() {
  const R = window.__ref; if (!R) return '<h2>🎟️ ชวนเพื่อน</h2><div class="sub">กำลังโหลด…</div>';
  const link = inviteLink(R.code);
  return `<h2>🎟️ ชวนเพื่อนมาเล่น</h2>
    <div class="jobbox">โค้ดของคุณ<div style="font:800 30px/1.3 monospace;letter-spacing:5px;color:var(--acc);margin:4px 0">${R.code}</div>
      <div class="grid2">${B('📤 แชร์ลิงก์', { fn: 'refShare' }, 'primary')}${B('📋 คัดลอกโค้ด', { fn: 'refCopy' })}</div></div>
    <div class="sub">เพื่อนที่เข้าเกมครั้งแรกผ่านลิงก์ หรือกรอกโค้ดนี้ภายใน 3 วันแรก<br>🥚 เพื่อนได้ <b>ไข่สัตว์เลี้ยงปริศนา 1 ใบ</b><br>🎁 เมื่อเพื่อนเล่นครบ <b>${R.need || 30} นาที</b> คุณได้ <b>ไข่สัตว์เลี้ยงสุ่ม 1 ใบ + 💎${R.gems}</b> (กดรับที่จดหมาย ✉️)<br>ชวนมาแล้ว <b>${R.n}</b> คน · ได้รางวัลแล้ว <b>${Math.min(R.paid || 0, R.max || 20)}/${R.max || 20}</b> คน</div>
    ${R.canUse ? `<div class="secT">มีโค้ดของเพื่อน?</div><div class="rowf"><input id="refIn" maxlength="8" placeholder="กรอกโค้ด 6 ตัว" style="text-transform:uppercase">${B('ใช้โค้ด', { fn: 'refUse' }, 'good')}</div>` : R.by ? '<div class="sub">✅ คุณใช้โค้ดเพื่อนไปแล้ว</div>' : ''}
    <small style="opacity:.7;word-break:break-all">${esc(link)}</small>`;
}
function lottoPanel() {
  const L = window.__lotto; if (!L) return '<h2>🎫 ลอตเตอรี่</h2><div class="sub">กำลังโหลด…</div>';
  const th = k => { const [y, m, d] = k.split('-').map(Number); return `${d} ${['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][m - 1]} ${y < 2400 ? y + 543 : y}`; };
  const left = Math.max(0, L.at - (Date.now() + clockOff)), dd = Math.floor(left / 864e5), hh = Math.floor(left / 36e5) % 24, mm = Math.floor(left / 6e4) % 60;
  const tk = n => `<span style="display:inline-block;margin:2px;padding:3px 7px;border-radius:7px;background:#fff;border:2px solid #e0404a;font:800 14px monospace;letter-spacing:2px;color:#b0202a">${n}</span>`;
  const last = L.last ? `<div class="jobbox"><b>ผลงวด ${th(L.last.key)}</b><br>🥇 รางวัลที่ 1: <b style="font:800 20px monospace;letter-spacing:3px">${L.last.first}</b><br>3 ตัวท้าย: <b>${L.last.l3.join(' , ')}</b> · 2 ตัวท้าย: <b>${L.last.l2}</b>${L.myLast && L.myLast.key === L.last.key ? `<br>คุณซื้อ ${L.myLast.n} ใบ · ${L.myLast.won ? `🎉 ถูกรางวัล ${money(L.myLast.won)} (รับที่จดหมาย ✉️)` : 'ไม่ถูกรางวัล'}` : ''}</div>` : '';
  return `<h2>🎫 ลอตเตอรี่</h2>
    <div class="sub">ออกวันที่ 1 และ 16 ของเดือนในเกม เวลา 16:00 น. (ทุก 6 ชม. จริง) · ใบละ ${money(L.price)} · งวดละไม่เกิน ${L.max} ใบ<br>🥇 รางวัลที่ 1 (ตรง 6 หลัก) <b>${money(L.prize.first)}</b> · 3 ตัวท้าย (2 รางวัล) ${money(L.prize.l3)} · 2 ตัวท้าย ${money(L.prize.l2)}</div>
    <div class="jobbox">งวดถัดไป <b>${th(L.key)}</b> · อีก ${dd ? dd + ' วัน ' : ''}${hh} ชม. ${mm} นาที</div>
    <div class="grid2">${B('🎲 สุ่ม 1 ใบ', { fn: 'lotto', qty: 1 }, 'primary')}${B('🎲 สุ่ม 5 ใบ', { fn: 'lotto', qty: 5 })}${B('🎲 สุ่ม 10 ใบ', { fn: 'lotto', qty: 10 })}</div>
    <div class="rowf" style="margin-top:6px"><input id="lottoIn" inputmode="numeric" maxlength="6" placeholder="เลือกเลขเอง 6 หลัก">${B('ซื้อเลขนี้', { fn: 'lotto', pick: 1 }, 'good')}</div>
    <div class="secT">ลอตเตอรี่ของฉันงวดนี้ (${L.my.length} ใบ)</div><div>${L.my.map(tk).join('') || '<small>ยังไม่ได้ซื้อ</small>'}</div>
    ${last}<small style="opacity:.7">เล่นแต่พอดี เงินในเกมเท่านั้น</small>`;
}
const VSHOP_F = new Set(['sports', 'sedan', 'cafe', 'sport', 'vespa', 'bicycle', 'jag', 'pickup']);   // 🚗 dealer cards with a warm front picture (assets/vshop, tools/vshop_front.py)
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
const fbAv = n => `<span class="fbAv" style="background:hsl(${[...String(n)].reduce((h, c) => h * 31 + c.charCodeAt(0) | 0, 7) % 360} 60% 52%)">${esc([...String(n)][0] || '?')}</span>`;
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
function ideasPanel(p) {
  const I = window.__ideas, ago = t => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'เมื่อกี้' : m < 60 ? m + ' นาที' : m < 1440 ? Math.floor(m / 60) + ' ชม.' : Math.floor(m / 1440) + ' วัน'; };
  const posts = !I ? '<div class="sub">กำลังโหลด…</div>' : I.list.map(i => `<div class="fbPost">
      <div class="fbTop"><span class="fbWho" data-m="${esc(JSON.stringify({ fn: 'fbWho', id: i.id }))}">${i.av ? `<img class="fbAv" src="fbav/${i.id}?v=${i.av}" alt="">` : fbAv(i.n)}<span><b>${esc(i.n)}</b><small>${ago(i.t)} · 🌐</small></span></span>${i.mine ? `<span style="margin-left:auto">${B('🗑️', { fn: 'idea', op: 'del', id: i.id })}</span>` : ''}</div>
      ${i.text ? `<p class="fbTxt">${esc(i.text)}</p>` : ''}${i.img ? `<img class="fbPic phZoom" src="fbimg/${i.id}?t=${i.t}" alt="" loading="lazy">` : ''}
      <div class="fbCnt"><span>${i.likes ? '👍 ' + i.likes : ''}${i.dislikes ? ' 👎 ' + i.dislikes : ''}</span><span>${i.cm.length ? i.cm.length + ' คอมเมนต์' : ''}</span></div>
      <div class="fbAct">${B(`👍 ${i.liked ? 'ถูกใจแล้ว' : 'ถูกใจ'}`, { fn: 'idea', op: 'like', id: i.id }, i.liked ? 'on' : '')}${B(`👎 ${i.disliked ? 'ไม่ถูกใจแล้ว' : 'ไม่ถูกใจ'}`, { fn: 'idea', op: 'unlike', id: i.id }, i.disliked ? 'onN' : '')}${B('💬 คอมเมนต์', { fn: 'idea', op: 'open', id: i.id })}</div>
      ${p.open === i.id ? `<div class="fbCms">${i.cm.map(c => `<div class="fbCm">${fbAv(c.n)}<div><b>${c.a ? '👑 ' : ''}${esc(c.n)}</b> <small>${ago(c.t)}</small><br>${esc(c.text)}</div></div>`).join('') || '<small>ยังไม่มีคอมเมนต์</small>'}
        <div class="rowf" style="margin-top:4px"><input id="ideaCm${i.id}" maxlength="150" placeholder="เขียนความคิดเห็น…">${B('ส่ง', { fn: 'idea', op: 'cm', id: i.id }, 'primary')}</div></div>` : ''}
    </div>`).join('') || '<div class="sub">ยังไม่มีโพสต์ มาเป็นคนแรกเลย!</div>';
  return `<h2>📰 ฟีด</h2><div class="fbPost fbNew"><div class="fbTop">${myPic ? `<img class="fbAv" src="${myPic}" alt="">` : fbAv(me.name)}<textarea id="ideaIn" maxlength="300" rows="2" placeholder="คุณคิดอะไรอยู่ ${esc(me.name)}? (อวดรูป เสนอไอเดียเมือง ได้หมด)"></textarea></div>
    ${fbImg ? `<div class="fbPrev"><img src="${fbImg}" alt="">${B('✖', { fn: 'fbClr' })}</div>` : ''}
    <div class="fbAct">${B('📸 ถ่ายรูป', { fn: 'fbSnap' })}${B('🖼️ รูปภาพ', { fn: 'fbAlbum' })}${B('โพสต์', { fn: 'idea', op: 'post' }, 'primary')}</div></div>
    <div class="tabs" style="margin-top:8px">${B('🆕 ล่าสุด', { fn: 'idea', op: 'sort', sort: 'new' }, p.sort !== 'top' ? 'primary' : '')}${B('🔥 ยอดนิยม', { fn: 'idea', op: 'sort', sort: 'top' }, p.sort === 'top' ? 'primary' : '')}</div>${posts}`;
}
// 💡 game ideas: players suggest what to add, vote with 👍 / 👎, the developer marks them 📋 planned / ✅ done
const IDEA_CAT = { job: '💼 อาชีพ', build: '🏠 สถานที่', event: '🎉 อีเวนต์', item: '🎁 ของ/ชุด', game: '🎮 มินิเกม', other: '✨ อื่นๆ' };
function gideaPanel(p) {
  const I = window.__ideas?.sort === 'gidea' ? window.__ideas : null, adm = !!I?.admin;
  const ST = { plan: '<span class="tag" style="background:#ffe9a8">📋 วางแผนจะทำ</span>', done: '<span class="tag" style="background:#c9f2c9">✅ ใส่ในเกมแล้ว</span>' };
  const cats = Object.entries(IDEA_CAT).map(([c, l]) => B(l, { fn: 'idea', op: 'cat', cat: c }, (p.cat || 'other') === c ? 'primary' : '')).join('');
  const body = ideasPanel(p).replace(/^[\s\S]*?(?=<div class="fbPost"><div class="fbTop">|<div class="sub">)/, '');
  const cards = !I ? '<div class="sub">กำลังโหลด…</div>' : body.replace(/<div class="fbPost">\s*<div class="fbTop">/g, '§').split('§').slice(1).map((html, n) => {
    const i = I.list[n]; if (!i) return '';
    const head = `<div class="sub" style="margin:0 0 4px">${IDEA_CAT[i.cat] || '✨ อื่นๆ'} ${ST[i.st] || ''} <b style="float:right">⭐ ${i.likes - i.dislikes} โหวต</b></div>`;
    const ad = adm ? `<div class="fbAct">${B('📋 จะทำ', { fn: 'idea', op: 'st', st: 'plan', id: i.id }, i.st === 'plan' ? 'on' : '')}${B('✅ ทำแล้ว', { fn: 'idea', op: 'st', st: 'done', id: i.id }, i.st === 'done' ? 'on' : '')}${B('↺', { fn: 'idea', op: 'st', st: '', id: i.id })}</div>` : '';
    return `<div class="fbPost">${head}<div class="fbTop">${html.replace(/<\/div>\s*$/, '')}${ad}</div>`;
  }).join('') || '<div class="sub">ยังไม่มีไอเดีย มาเป็นคนแรกเลย!</div>';
  return `<h2>💡 เสนอไอเดียทำเกม</h2><div class="fbPost fbNew"><div class="sub" style="margin:0 0 6px">อยากให้เมืองมีอะไรเพิ่ม? เขียนมาเลย ไอเดียที่คนโหวตเยอะ ผู้พัฒนาจะหยิบไปทำก่อน ✨<br>ได้ใส่ในเกมจริงจะมีแจ้งเตือนไปหาคุณ</div>
    <div class="tabs" style="flex-wrap:wrap">${cats}</div>
    <textarea id="ideaIn" maxlength="300" rows="3" placeholder="เช่น อยากให้มีอาชีพช่างภาพ ถ่ายรูปให้คนในเมืองแล้วได้เงิน…" style="width:100%;margin-top:6px"></textarea>
    <div class="fbAct">${B('💡 ส่งไอเดีย', { fn: 'idea', op: 'post' }, 'primary')}</div></div>
    <div class="sub" style="margin:8px 0 4px">🔥 เรียงตามคะแนนโหวต · ที่ใส่ในเกมแล้วอยู่ท้ายสุด</div>${cards}`;
}
function mayorPanel() {
  const M = window.__mayor; if (!M) return '<h2>🏛️ เลือกตั้งนายกเมือง</h2><div class="sub">กำลังโหลด…</div>';
  const K = M.K, c = M.cur, ok = v => v ? '✅' : '❌';
  const cur = c ? `<div class="item"><div class="nm">🏛️ นายกเมืองตอนนี้: <b>${esc(c.n)}</b><small>วาระที่ ${c.terms} · นโยบาย ${c.pol ? M.pol[c.pol].n + ' (' + M.pol[c.pol].d + ')' : 'ยังไม่ได้ประกาศนโยบาย'}${c.ann ? '<br>📢 ' + esc(c.ann) : ''}</small></div></div>` : '<div class="item"><div class="nm">🏛️ ยังไม่มีนายกเมือง<small>ผู้ที่ชนะเลือกตั้งรอบนี้จะได้เป็นคนแรก</small></div></div>';
  let mine = '';
  if (M.isMe) {
    mine = `<div class="secT">👑 หน้าที่นายกเมือง</div>
      ${B(M.salDone ? '💰 รับเงินเดือนแล้ววันนี้' : `💰 รับเงินเดือน ${money(K.salary)}`, { fn: 'mayor', op: 'sal' }, 'good', !!M.salDone)}
      <div class="sub" style="margin-top:6px">เลือกนโยบายของเมือง (เปลี่ยนได้ทุกเมื่อ)</div>
      <div class="grid2">${Object.entries(M.pol).map(([k, v]) => B(v.n, { fn: 'mayor', op: 'pol', k }, c.pol === k ? 'primary' : '')).join('')}</div>
      ${c.pol ? `<div class="sub">${M.pol[c.pol].d}</div>` : ''}
      <div class="rowf" style="margin-top:8px"><input id="mAnn" maxlength="70" placeholder="ประกาศถึงชาวเมือง (วันละครั้ง)"></div>
      ${B(M.annDone ? '📢 วันนี้ประกาศแล้ว' : '📢 ประกาศ', { fn: 'mayor', op: 'ann' }, 'primary', !!M.annDone)}`;
  }
  const care = c && c.pol === 'care' ? `<div class="secT">🎁 เบี้ยเมือง</div>${B(M.claimed ? '✅ รับแล้ววันนี้' : `🎁 รับเบี้ยเมือง ${money(K.care)}`, { fn: 'mayor', op: 'claim' }, 'good', !!M.claimed)}` : '';
  const runBox = M.run ? `<div class="item"><div class="nm">🗳️ คุณเป็นผู้สมัคร · ชื่อเสียง ${M.run.rep}<small>หาเสียงได้อีก ${M.run.left} ครั้งวันนี้ · ครั้งละ ${money(K.camp)}<br>🌟 ชื่อเสียงฟรีจากทำดีให้เมือง วันนี้ ${M.run.act || 0}/${M.run.actMax || 6}: เก็บขยะ · ให้ทาน · ทำบุญ · รักษา/ช่วยชีวิตคนไข้ · ส่งของ · ตั้งใจเรียน · รอดคืนปล่อยผี (+3)</small></div>${B('📣 หาเสียง ' + money(K.camp), { fn: 'mayor', op: 'camp' }, 'good', !M.run.left)}</div>`
    : `${B('🗳️ ลงสมัคร ' + money(K.fee), { fn: 'mayor', op: 'run' }, 'primary', M.lv < K.minLv || me.money < K.fee)}<div class="sub">ต้องเลเวล ${K.minLv}+ (คุณ Lv.${M.lv}) · เป็นนายกติดกันได้ไม่เกิน ${K.maxTerms} วาระ</div>`;
  const rows = M.cands.map((r, i) => `<div class="item"><div class="nm">${i === 0 ? '🥇' : '#' + (i + 1)} ${esc(r.n)}<small>${r.v} คะแนนเสียง · ชื่อเสียง ${r.rep} · คะแนนรวม ${r.s}</small></div>${M.voted === r.l ? '<small>✅ คุณโหวตให้</small>' : B('🗳️ โหวต', { fn: 'mayor', op: 'vote', l: r.l, n: r.n }, 'good', !!M.voted || M.lv < K.voteLv || r.l === M.my)}</div>`).join('') || '<div class="sub">ยังไม่มีผู้สมัครในรอบนี้ มาเป็นคนแรกสิ!</div>';
  return `<h2>🏛️ เลือกตั้งนายกเมือง</h2>${cur}${mine}${care}
    <div class="secT">🗳️ การเลือกตั้งรอบนี้ · เหลืออีก ${M.left} วัน</div>
    <div class="sub">คะแนนรวม = คะแนนเสียง×10 + ชื่อเสียง · ใครสูงสุดเมื่อครบรอบได้เป็นนายก 1 วาระ (4 สัปดาห์) · โหวตได้ 1 เครื่อง 1 เสียง · ต้องเลเวล ${K.voteLv}+ สมัครมาเกิน 7 วัน และเล่นจริงรวม 60 นาทีขึ้นไป ${M.voted ? '· ✅ คุณโหวตแล้ว' : ''}</div>
    ${runBox}${rows}`;
}
// 👥 'last online' for gang members (ms ago from the server; null = unknown)
const agoTxt = (ms, d) => ms == null ? (d == null ? 'ยังไม่เคยออนไลน์' : d ? `ออนไลน์ล่าสุด ${d} วันที่แล้ว` : 'ออนไลน์ล่าสุดวันนี้') : ms < 3600e3 ? 'ออนไลน์ล่าสุด ไม่ถึง 1 ชม.ที่แล้ว' : ms < 864e5 ? `ออนไลน์ล่าสุด ${Math.floor(ms / 3600e3)} ชม.ที่แล้ว` : `ออนไลน์ล่าสุด ${Math.floor(ms / 864e5)} วันที่แล้ว`;
function gangPanel(p) {
  const g = me.gang, gt = p.gtab || (g ? 'hq' : 'list'), GL = window.__gangs || { list: [], icons: ['🐉'], colors: ['#e0584a'], create: 20000 };
  const bar = (v, mx, col = 'var(--ok)') => `<div style="height:10px;border-radius:6px;background:rgba(0,0,0,.18);overflow:hidden;margin:4px 0"><i style="display:block;height:100%;width:${Math.min(100, mx ? v / mx * 100 : 0)}%;background:${col}"></i></div>`;
  const RL = { boss: '👑 หัวหน้า', vice: '⭐ รองหัวหน้า', mem: 'สมาชิก' };
  const tabs = (g ? [['hq', '🏠 บ้านแก๊ง'], ['dist', '🗺️ ย่าน'], ['deco', '🛋️ แต่งฐาน'], ['mem', '👥 สมาชิก'], ...(g.role !== 'mem' ? [['req', '📨 คำขอ' + (g.req.length ? ` (${g.req.length})` : '')]] : []), ['rank', '🏆 อันดับ']] : [['list', '🏴 แก๊งทั้งหมด'], ['new', '➕ ตั้งแก๊ง']])
    .map(([k, l]) => B(l, { fn: 'gangTab', tab: k }, gt === k ? 'primary' : '')).join('');
  const rows = GL.list.map(r => `<div class="item"><div class="nm"><span style="color:${r.color}">${r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : '#' + r.rank}</span> ${r.icon} ${esc(r.name)}<small>${r.ln} · ${r.n}/${r.cap} คน · หัวหน้า ${esc(r.boss)} · สัปดาห์นี้ ${r.wpts.toLocaleString()} แต้ม</small></div>${!g ? (r.asked ? '<small>รอตอบรับ…</small>' : r.n >= r.cap ? '<small>เต็ม</small>' : B('📨 ขอเข้า', { fn: 'gang', op: 'req', id: r.id }, 'good')) : g.id === r.id ? '<small>แก๊งของคุณ</small>' : ''}</div>`).join('') || '<div class="sub">ยังไม่มีแก๊งในเมือง ตั้งแก๊งแรกได้เลย!</div>';
  let body = '';
  if (!g && gt === 'new') {
    const ic = p.gic || GL.icons[0], co = p.gco || GL.colors[0], nm = p.gnm || '';
    body = `<div class="sub">ตั้งแก๊งใช้เงิน <b>${money(GL.create)}</b> · รับสมาชิกได้ 10 คน อัปเกรดบ้านแก๊งได้ถึง 30 คน · เงินสดของคุณ ${money(me.money)}</div>
      <div class="rowf" style="margin-top:8px"><input id="gName" maxlength="14" placeholder="ชื่อแก๊ง (2-14 ตัวอักษร)" value="${esc(nm)}"></div>
      <div class="secT">ตราประจำแก๊ง</div><div class="grid2">${GL.icons.map(i => B(i, { fn: 'gset', set: { gic: i } }, i === ic ? 'primary' : '')).join('')}</div>
      <div class="secT">สีแก๊ง</div><div class="grid2">${GL.colors.map(c => `<button class="${c === co ? 'primary' : ''}" data-m="${esc(JSON.stringify({ fn: 'gset', set: { gco: c } }))}" style="background:${c};min-height:34px">${c === co ? '✔' : ''}</button>`).join('')}</div>
      <div class="item"><div class="nm"><span style="background:${co};color:#fff;padding:2px 8px;border-radius:8px">${ic} ${esc(nm || 'ชื่อแก๊ง')}</span><small>ตัวอย่างป้ายที่จะขึ้นใต้ชื่อคุณ</small></div></div>
      ${B('🏴 ตั้งแก๊ง ' + money(GL.create), { fn: 'gang', op: 'create' }, 'primary', me.money < GL.create)}`;
  } else if (!g) {
    body = `<div class="sub">ยังไม่มีแก๊ง · เข้าแก๊งเพื่อสะสมแต้มด้วยกัน ทำภารกิจประจำวัน และมีบ้านแก๊งไว้พักฟื้น</div>${rows}`;
  } else if (gt === 'hq') {
    const N = g.next, pc = Math.round(g.inc * 100);
    const wm = g.wmsn, wHtml = wm ? `<div class="jobbox" style="margin:8px 0"><b>🏆 ภารกิจแก๊งประจำสัปดาห์</b> <small>(แต้มแก๊งสัปดาห์นี้ <b>${g.wpts.toLocaleString()}</b> · แต้มคุณ ${g.mine.toLocaleString()}/${wm.min})</small>${wm.tiers.map(tr => `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,0,0,.08)"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span><b>${tr.name}</b> · เป้า ${tr.goal.toLocaleString()} แต้ม<br><small>🎁 ${money(tr.money)} + 💎${tr.gems} (คลัง +${money(tr.bank)})</small></span>${tr.claimed ? '<span class="tag">รับแล้ว ✓</span>' : tr.done ? B('🎁 รับรางวัล', { t: 'gang', op: 'wclaim', i: tr.i }, 'good', g.mine < wm.min) : `<small>${Math.min(100, Math.round(g.wpts / tr.goal * 100))}%</small>`}</div>${bar(g.wpts, tr.goal, tr.done ? 'var(--ok)' : 'var(--acc)')}</div>`).join('')}</div>` : '';
    body = `<div class="item"><div class="nm">🎯 ภารกิจแก๊งวันนี้<small>ทำแต้มรวมให้ถึง ${g.msn.goal.toLocaleString()} (${g.msn.prog.toLocaleString()} แล้ว) · สำเร็จทุกคนได้ ${money(g.msn.pay)} ${g.msn.done ? '· ✅ สำเร็จแล้ว' : ''}</small>${bar(g.msn.prog, g.msn.goal, g.msn.done ? 'var(--ok)' : 'var(--acc)')}</div></div>${wHtml}
      <div class="grid2"><div class="item"><div class="nm">💰 คลังแก๊ง<small><b style="color:var(--acc);font-size:16px">${money(g.bank)}</b></small></div></div><div class="item"><div class="nm">⭐ แต้มรวม<small><b style="font-size:16px">${g.pts.toLocaleString()}</b> · สัปดาห์นี้ ${g.wpts.toLocaleString()} · ของฉัน ${g.mine.toLocaleString()}</small></div></div></div>
      <div class="sub">แต้มมาจากรายได้ของสมาชิกทุกคน (สูงสุด 300 แต้ม/วัน/คน) และจากการบริจาค (50 LC = 1 แต้ม เข้าแต้มแก๊ง ไม่นับเป็นแต้มส่วนตัว) · แก๊งอันดับ #${g.rank} ของสัปดาห์นี้</div>
      <div class="secT">🏠 ${g.ln} (Lv.${g.lvl})</div>
      <div class="sub">สิทธิพิเศษ: ${pc ? `รายได้ +${pc}% · ` : ''}พักฟื้นได้ +${g.rest} พลังงานทุก 30 นาที · รับสมาชิกได้ ${g.cap} คน</div>
      ${g.note ? `<div class="item"><div class="nm">📌 ประกาศแก๊ง<small>${esc(g.note)}</small></div></div>` : ''}
      ${gPartyBox(g)}
      ${B(g.restLeft ? `🛋️ พักได้อีก ${Math.ceil(g.restLeft / 60)} นาที` : `🛋️ พักที่บ้านแก๊ง +${g.rest}⚡`, { fn: 'gang', op: 'rest' }, 'good', !!g.restLeft)}
      <div class="rowf" style="margin-top:10px"><input id="gAmt" type="number" min="100" value="1000" inputmode="numeric"></div>
      ${B('💰 บริจาคเข้าคลังแก๊ง', { fn: 'gang', op: 'donate' }, 'primary')}
      ${N ? `<div class="item" style="margin-top:10px"><div class="nm">⬆️ อัปเกรดเป็น ${N.n}<small>ใช้เงินคลัง ${money(N.cost)} ${g.bank >= N.cost ? '✅' : '❌'} · แต้มรวม ${N.pts.toLocaleString()} ${g.pts >= N.pts ? '✅' : '❌'} · รับได้ ${N.cap} คน${N.inc ? ` · รายได้ +${Math.round(N.inc * 100)}%` : ''} · พัก +${N.rest} · สมาชิกพลังงานสูงสุด +${3 * (g.lvl + 1)} เลือดสูงสุด +${2 * (g.lvl + 1)}</small></div>${B('อัปเกรด', { fn: 'gang', op: 'upgrade' }, g.role === 'boss' ? 'good' : '', g.role !== 'boss')}</div>` : '<div class="sub">🏆 บ้านแก๊งอัปเกรดสูงสุดแล้ว</div>'}
      ${g.role === 'boss' ? `<div class="secT">✏️ เปลี่ยนชื่อแก๊ง</div><div class="rowf"><input id="gRename" maxlength="14" placeholder="ชื่อแก๊งใหม่"></div>${B('✏️ เปลี่ยนชื่อ 💎300', { fn: 'gang', op: 'rename' }, 'primary', !me.admin && (me.gems || 0) < 300)}` : ''}
      <div class="grid2" style="margin-top:14px">${B('🚪 ออกจากแก๊ง', { fn: 'gang', op: 'leave' })}${g.role === 'boss' ? (g.dis ? B('↩️ ยกเลิกยุบแก๊ง', { fn: 'gang', op: 'disundo' }) : B('💥 ยุบแก๊ง', { fn: 'gang', op: 'disband' })) : ''}</div>${g.dis ? `<div class="sub" style="margin-top:6px;color:#e57373">⏳ แก๊งจะถูกยุบในอีก ${Math.max(1, Math.ceil((g.dis - Date.now() - clockOff) / 36e5))} ชม.</div>` : ''}`;
  } else if (gt === 'dist') {   // 🗺️ who holds each district, the top 3, our influence
    const Dg = g.dist, st = Date.now() + clockOff < Dg.start;
    body = `<div class="sub">สมาชิกทำงาน/หาเงิน หรือเดินอยู่ในย่าน = ได้แต้มอิทธิพลให้แก๊ง (คนละไม่เกิน ${Dg.cap}/วัน · วันนี้เหลือ ${Dg.left}) · ทุกคืน 22:00 แก๊งแต้มสูงสุด (ขั้นต่ำ ${Dg.min}) ได้เป็นเจ้าถิ่น ยึดได้ไม่เกิน 2 ย่าน · หลังตัดสินแต้มลดครึ่ง · เจ้าถิ่นทำงานในย่านได้เงิน +5%${st ? '<br><b>เริ่มนับแต้ม 22:00 คืนนี้</b>' : ''}</div>`
      + gHqBox(g) + Dg.list.map(d => `<div class="item"><div class="nm">${d.g ? `<span style="color:${esc(d.g.color)}">${esc(d.g.icon)}</span>` : '🏳️'} ย่าน${esc(d.n)}<small>${d.g ? 'เจ้าถิ่น: ' + esc(d.g.name) : 'ยังไม่มีเจ้าถิ่น'} · แก๊งเรา ${d.mine} แต้ม</small>${d.top.map((x, i) => `<small>${i + 1}. ${esc(x.icon + ' ' + x.name)} ${x.p}</small>`).join('')}</div></div>`).join('');
  } else if (gt === 'deco') {   // 🛋️ HQ decor: bought only with the gang bank, put down where you stand inside the HQ / its garden
    const C = window.__gdc; if (!C) send({ t: 'gang', op: 'gdcat' });
    const staff = g.role !== 'mem', N = Object.fromEntries((C?.list || []).map(x => [x[0], x])), bk = k => k.split('#')[0], spr = k => k + (N[k]?.[3] === 'flat' ? '_rug' : ''), out = k => k[1] === 'g';
    const sub = p.gdt === 'out' ? 'out' : 'in', mine = g.gd.filter(k => out(k) === (sub === 'out'));
    const own = mine.map(k => { const d = N[bk(k)], at = g.gp[k];
      return `<div class="item"><canvas data-spr="${spr(bk(k))}" width="64" height="54"></canvas><div class="nm">${esc(d?.[1] || k)}<small>${at ? '✅ วางแล้ว' : '📦 ในคลัง'}</small></div>${staff ? `<div class="grid2">${B(at ? '📍 ย้ายมาตรงที่ยืน' : '📍 วางตรงที่ยืน', { fn: 'gang', op: 'gdput', k }, 'primary')}${at ? B('🔄 กลับด้าน', { fn: 'gang', op: 'gdflip', k }) + B('📦 เก็บ', { fn: 'gang', op: 'gdstore', k }) : ''}${g.role === 'boss' ? B('♻️ ขายคืน', { fn: 'gang', op: 'gdsell', k }) : ''}</div>` : ''}</div>`; }).join('');
    const shop = (C?.list || []).filter(x => out(x[0]) === (sub === 'out')).map(([k, n, pr]) => `<div class="look fcard"><canvas data-spr="${spr(k)}" width="96" height="80"></canvas><small>${esc(n)}</small>${B(money(pr), { fn: 'gang', op: 'gdbuy', k }, 'good', g.role !== 'boss' || g.bank < pr)}</div>`).join('');
    body = `<div class="sub">ของแต่งฐานซื้อได้ด้วย <b>เงินคลังแก๊ง</b> เท่านั้น (หัวหน้าซื้อ/ขาย · รองหัวหน้าช่วยจัดได้) · คลัง ${money(g.bank)} · มี ${g.gd.length} ชิ้น (ไม่จำกัด) · ${g.hq ? 'เข้าฐานแล้วยืนตรงที่อยากวาง แล้วกด 📍 · ของสวนวางได้ในสวนแก๊งเท่านั้น' : 'ยังไม่มีฐาน: ตั้งฐานบนแผนที่ก่อน (แท็บ 🗺️ ย่าน)'}</div>
      <div class="jobbox">✨ ความหรูฐาน <b>${g.lux || 0}/${g.luxMax || 30}</b>${bar(g.lux || 0, g.luxMax || 30, 'var(--acc)')}<small>ทุก 10,000 LC ของที่วางอยู่ = +1 · อยู่ในฐาน/สวนแก๊ง ความสุขค่อยๆ เพิ่มเหมือนอยู่บ้าน · กด 🛋️ พักแก๊งตอนอยู่ในฐาน ได้พลังงานเพิ่ม +${g.lux || 0} · กดใช้ของในฐาน เด้ง ⚡+${10 + (g.lux || 0)} ❤️+${5 + Math.round((g.lux || 0) / 2)} (นาทีละครั้ง) + บัพ 30 นาที (🛋️นั่ง/กิน = ใช้พลังงานน้อยลง 10% · 🥤ดื่ม/สนุก = ค่าจ้าง +5% · 🕹️เกม = XP +10%) · บ้านเลเวล ${g.lvl}: พลังงานสูงสุด +${3 * g.lvl} เลือดสูงสุด +${2 * g.lvl}</small></div>
      <div class="tabs">${B('🏠 ในห้อง', { fn: 'gset', set: { gdt: 'in' } }, sub === 'in' ? 'primary' : '')}${B('🌳 สวน', { fn: 'gset', set: { gdt: 'out' } }, sub === 'out' ? 'primary' : '')}${B('🎨 พื้น/ผนัง', { fn: 'gset', set: { gdt: 'sty' } }, p.gdt === 'sty' ? 'primary' : '')}</div>
      ${p.gdt === 'sty' ? gStyleBox(g) : `${staff && g.hq ? B('✋ แตะลากจัดฐาน (ต้องอยู่ในฐาน/สวนแก๊ง)', { fn: 'decoPick' }, 'primary big') : ''}${own ? `<div class="secT">ของของแก๊ง</div>${own}` : ''}<div class="secT">🛒 ร้านของแต่งแก๊ง</div><div class="looks rshop">${shop || '<div class="sub">กำลังโหลด...</div>'}</div>`}`;
  } else if (gt === 'mem') {
    body = g.mem.map(m => { const me0 = m.l === g.my, act = [];
      if (g.role !== 'mem' && m.r !== 'boss' && !me0 && !(m.r === 'vice' && g.role !== 'boss')) act.push(B('ไล่ออก', { fn: 'gang', op: 'kick', l: m.l }));
      if (g.role === 'boss' && m.r !== 'boss') act.push(B(m.r === 'vice' ? 'ปลดรอง' : '⭐ ตั้งรอง', { fn: 'gang', op: 'vice', l: m.l }), B('👑 ส่งต่อหัวหน้า', { fn: 'gang', op: 'boss', l: m.l }));
      return `<div class="item"><div class="nm">${m.on ? '🟢' : '⚪'} ${esc(m.n)}<small>${RL[m.r]} · สัปดาห์นี้ ${m.p.toLocaleString()} แต้ม${m.dn ? ` · 💰 บริจาค ${m.dn.toLocaleString()} LC` : ''} · ${m.on ? '<b style="color:var(--good)">ออนไลน์อยู่</b>' : agoTxt(m.ago, m.agd)}</small></div>${act.length ? `<div class="grid2">${act.join('')}</div>` : ''}</div>`; }).join('') + eerGangGhost();
  } else if (gt === 'req') {
    body = g.req.length ? g.req.map(r => `<div class="item"><div class="nm">📨 ${esc(r.n)}<small>ขอเข้าแก๊ง</small></div><div class="grid2">${B('✅ รับ', { fn: 'gang', op: 'accept', l: r.l }, 'good')}${B('ปฏิเสธ', { fn: 'gang', op: 'deny', l: r.l })}</div></div>`).join('') : '<div class="sub">ยังไม่มีคนขอเข้า</div>';
  } else {
    body = `<div class="sub">อันดับรายสัปดาห์ (รีเซ็ตทุกวันจันทร์) · แก๊งที่ 1 ได้ชื่อขึ้นป้ายเด่นตลอดสัปดาห์</div>${rows}`;
  }
  return `<h2>${g ? `<span style="color:${g.color}">${g.icon} ${esc(g.name)}</span>` : '🏴 แก๊ง / ชมรม'}</h2><div class="tabs">${tabs}</div>${body}`;
}
// 🔨 the crafting workshop: craft-only furniture from materials (dropped while fishing, harvesting, working)
// 🛠️ equipment at the workshop: buy a starter piece, send pieces to be upgraded (1/3/5/7 days), smelt ore chips
const GSTAR = lv => lv >= 10 ? '#ff4a3a' : lv >= 7 ? '#a46bff' : lv >= 4 ? '#ffc83a' : '';
function gearHtml(st, scope) {   // scope 'mine' (workshop: pickaxe, PPE, smelting) / 'tool' (tool shop: career tools, reel)
  const g = G.gear; if (!g) return '';
  const inv = me.inv || {}, T = g.types, nm = k => `${G.items[k]?.icon || ''}${esc(G.items[k]?.name || k)}`, my = scope === 'mine' ? ['pick', 'ppe'] : [T[me.career] ? me.career : '', 'reel'].filter(Boolean);
  const bon = (t, lv) => Math.round(100 * (T[t]?.career ? ((G.shop?.tools?.[t]?.up || [0, .15, .3, .5])[Math.min(3, lv)] || 0) + (g.extra?.[lv] || 0) : (g.bonus?.[lv] || 0)));   // same as the server's boost()
  const what = t => T[t]?.career ? 'ค่าจ้าง' : t === 'reel' ? 'ดึงปลาง่ายขึ้น' : t === 'pick' ? 'ตีแร่ได้มากขึ้น' : 'กันพิษและซอมบี้';
  const perk = (t, to) => T[t]?.career && [4, 7, 10].includes(to) ? `<small class="gPerk">✨ ถึง +${to} แล้วทำงานหน้างานเร็วขึ้น ${{ 4: 20, 7: 40, 10: 60 }[to]}%</small>` : '';
  const inScope = t => (t === 'pick' || t === 'ppe') === (scope === 'mine');
  const mine = Object.keys(inv).filter(k => inv[k] > 0 && G.items[k]?.kind === 'gear' && T[G.items[k].gt] && inScope(G.items[k].gt)).sort((x, y) => G.items[y].glv - G.items[x].glv);
  const top = my.map(t => mine.find(k => G.items[k].gt === t)).filter(Boolean);   // the piece you use now: first, with everything it needs
  const up = k => {
    const it = G.items[k], to = it.glv + 1, c = GSTAR(it.glv), big = top.includes(k);
    if (to > 12) return `<div class="item"><div class="em">${itemIco(k)}</div><div class="nm"><b style="color:${c}">${esc(it.name)}</b><small>${what(it.gt)} +${bon(it.gt, it.glv)}% · สูงสุดแล้ว 🔥</small></div></div>`;
    const need = Object.entries(g.mats?.[it.gt]?.[to] || {}), cost = g.cost?.[to] || 0, ok = me.money >= cost && need.every(([m, q]) => (inv[m] || 0) >= q);
    const chip = (txt, good) => `<span class="gNeed ${good ? 'ok' : 'no'}">${txt}</span>`;
    const ns = chip(`💰 ${cost.toLocaleString()} LC`, me.money >= cost) + need.map(([m, q]) => chip(`${nm(m)} ${inv[m] || 0}/${q}`, (inv[m] || 0) >= q)).join('');
    const btn = B(`ส่งอัปเกรด +${to}`, { t: 'act', st, a: 'gsend', k }, ok ? 'primary' : '', !ok);
    return `<div class="item gearRow ${big ? 'big' : ''}"><div class="em">${itemIco(k)}</div><div class="nm"><b style="color:${c}">${esc(it.name)}</b>${inv[k] > 1 ? ` x${inv[k]}` : ''}
      <span class="gBon">${what(it.gt)} <b>+${bon(it.gt, it.glv)}%</b> → <b class="up">+${bon(it.gt, to)}%</b></span>${perk(it.gt, to)}<span class="gNeeds">${ns}<span class="gNeed">⏳ รอ ${g.hours?.[to] || 0} ชม.</span></span></div>${btn}</div>`;
  };
  const wait = (me.gup || []).map((u, i) => u && T[u.t] && inScope(u.t) ? `<div class="item"><div class="em">⏳</div><div class="nm"><b>${T[u.t].icon}${esc(T[u.t].name)} → +${u.to}</b><small>เสร็จใน ${Math.max(0, Math.ceil((u.done - Date.now()) / 3600e3))} ชม. · ระหว่างนี้ร้านให้ยืมขั้น +${u.to - 1} ใช้ โบนัสไม่หาย</small></div>${B('↩️ ยกเลิก', { t: 'act', st, a: 'gcancel', i }, 'warn')}</div>` : '').join('');   // ↩️ wrong tap: get everything back
  const hasGear = k => mine.some(ik => G.items[ik].gt === k) || (me.gup || []).some(u => u && u.t === k);
  const shop = k => `<div class="look fcard petcard ${k === me.career ? 'on' : ''}">${toolIco(k, 1, 72)}<small>${esc(T[k].name)}</small>${G.careers[k] ? `<span class="tag">${G.careers[k].icon} ${esc(G.careers[k].name)}</span>` : ''}${B(money(T[k].price), { t: 'act', st, a: 'gbuy', g: k }, k === me.career ? 'primary' : 'good', me.money < T[k].price)}</div>`;   // 🐾 same round cards as the pet shop
  const buy = my.filter(k => !hasGear(k)).map(k => `<div class="item gearRow"><div class="em">${toolIco(k, 1, 32)}</div><div class="nm"><b>${esc(T[k].name)}</b><span class="gBon">${T[k].career ? 'ต้องมีก่อนทำงานอาชีพนี้' : what(k)}</span></div>${B(money(T[k].price), { t: 'act', st, a: 'gbuy', g: k }, k === me.career ? 'primary' : 'good', me.money < T[k].price)}</div>`).join(''), rest = mine.filter(k => !top.includes(k));
  const more = scope === 'mine' ? '' : Object.keys(T).filter(k => T[k].career && !my.includes(k) && !G.careers[k]?.secret && !hasGear(k)).map(shop).join('');
  const ores = Object.entries(g.ores || {}).map(([o, [n, ic, cost, fail]]) => `<div class="item"><div class="em">${itemIco('or_' + o)}</div><div class="nm"><b>ถลุงแร่${n}</b><small>เศษแร่ ${inv['or_' + o] || 0}/${g.smeltN} · ค่าถลุง ${cost} LC · ล้มเหลว ${Math.round(fail * 100)}% · มีแร่ถลุงแล้ว ${inv['in_' + o] || 0}</small></div>${B('ถลุง', { t: 'act', st, a: 'smelt', o }, '', (inv['or_' + o] || 0) < g.smeltN || me.money < cost)}</div>`).join('');
  const free = !T[me.career] && scope !== 'mine';   // no job yet: every career's tool is what they came for
  return `<div class="noFind">${scope === 'mine' ? `<h2>⛏️ อุปกรณ์เหมือง</h2><div class="sub">อีเต้อไว้ตีหิน/แร่ ชุด PPE กันอากาศพิษ ใช้ที่ ☠️ ป่าพิษ (สุดถนนฝั่งตะวันตก)</div>`
    : `<h2>🛠️ ร้านอุปกรณ์</h2><div class="sub">${hoursTxt('toolshop')} · อุปกรณ์ขั้นสูงขึ้น = ค่าจ้างต่องานมากขึ้น</div>`}
    <div class="list" style="margin-top:8px">${top.map(up).join('')}${wait}${buy}</div>
    ${scope === 'mine' ? `<h3>🔥 เตาถลุงแร่</h3><canvas class="fspr" data-spr="x_smelter" width="110" height="90" style="display:block;margin:0 auto"></canvas><div class="list">${ores}</div>` : ''}
    ${rest.length || more ? `<details style="margin-top:8px"${free ? ' open' : ''}><summary>${free ? '👇 มีอุปกรณ์ของอาชีพไหน ไปสมัครอาชีพนั้นได้เลย' : `🎒 อุปกรณ์ชิ้นอื่น (${rest.length})`}</summary><div class="list">${rest.map(up).join('')}</div>${more ? `<div class="looks rshop cmp" style="margin-top:8px">${more}</div>` : ''}</details>` : ''}
    <details style="margin-top:8px"><summary>❔ อัปเกรดยังไง</summary><div class="sub">+2 กับ +3 ใช้แค่เงิน · ⭐ +4–6, 🌟 +7–9 และ 🔥 +10–12 ใช้แร่ถลุงแล้วกับชิ้นส่วนด้วย · ${scope === 'mine' ? 'ชิ้นส่วนอุปกรณ์เหมืองได้จากการตีแร่' : 'ชิ้นส่วนได้จากการทำงาน ว่างงานได้จากการตกปลา'} · แร่ตีได้ที่ป่าพิษแล้วถลุงที่โรงช่างคราฟ · ขาดชิ้นไหนซื้อจากผู้เล่นอื่นได้ที่ตลาดกลาง</div></details></div>`;
}
function craftHtml(st) {
  const inv = me.inv || {}, own = [...(me.furniture || []), ...(me.keep || [])];
  const rows = (G.crafts || []).map(r => {
    const f = G.shop.furniture[r.id]; if (!f) return '';
    const off = r.season && r.season !== new Date(Date.now() + 7 * 3600e3).getUTCMonth() + 1;   // 🎄 December-only recipes show as a teaser
    const ok = !off && Object.entries(r.in).every(([k, q]) => (inv[k] || 0) >= q);
    const need = Object.entries(r.in).map(([k, q]) => `<span style="${(inv[k] || 0) >= q ? '' : 'color:#e05555'}">${G.items[k]?.icon || ''}${esc(G.items[k]?.name || k)} ${inv[k] || 0}/${q}</span>`).join(' · ');
    return `<div class="item"><div class="em"><canvas data-spr="${furnSpr(r.id)}" data-tryfurn="${r.id}" width="56" height="46" title="แตะดูตัวอย่าง"></canvas></div><div class="nm"><b>${esc(f.name)}</b>${f.glow ? ' ✨ <small>ตำนาน เรืองแสง</small>' : ''}${r.season ? ' <small>🎄 เฉพาะธันวาคม</small>' : ''}<small>ความสบาย +${f.comfort} · ${need}</small></div>${own.includes(r.id) ? '<small>✅ มีแล้ว</small>' : B('🔨 คราฟ', { t: 'act', st, a: 'make', rid: r.id }, 'primary', !ok)}</div>`;
  }).join('');
  const gear = panel.workshop === 'gear';
  const nav = `<div class="tabs">${B('🔨 คราฟของแต่งบ้าน', { fn:'qtab', set:{ workshop:'decor' } }, gear ? '' : 'primary')}${B('⛏️ อุปกรณ์เหมือง', { fn:'qtab', set:{ workshop:'gear' } }, gear ? 'primary' : '')}</div>`;
  if (gear) return nav + gearHtml(st, 'mine');
  return nav + `<h2 style="margin-top:14px">🔨 คราฟของแต่งบ้าน</h2><div class="sub">ของที่นี่ร้านไหนก็ไม่มีขาย · 🧵ผ้า 🪵ไม้ ได้ตอนทำภารกิจอาชีพเสร็จ (ทุกอาชีพ) · 🪵ไม้ได้ตอนเก็บผักด้วย · 🐚เปลือกหอยได้ตอนตกปลา · 💠คริสตัลได้ทุกทาง (ยาก) · 💎 ชิ้นส่วนเพชรซื้อที่นี่หรือได้จากอันดับ 1–3 แข่งตกปลา · ของที่คราฟส่งไปบ้าน (ยังไม่มีบ้านก็เก็บไว้ให้)</div><div class="list">${rows}</div>
    <div class="grid2" style="margin-top:8px">${B(`💎 ชิ้นส่วนเพชร x1 (💎${G.shardGems})`, { t: 'act', st, a: 'shard', n: 1 }, '', (me.gems || 0) < G.shardGems)}${B(`💎 x5 (💎${G.shardGems * 5})`, { t: 'act', st, a: 'shard', n: 5 }, '', (me.gems || 0) < G.shardGems * 5)}</div>`;
}
function stallBuyHtml(owner, x, pick) {
  const max = Math.min(x.qty, 50);
  const qty = pick?.id === x.id && Number.isInteger(pick.qty) && pick.qty >= 1 && pick.qty <= max ? pick.qty : 1;
  const total = qty * x.price;
  const funds = Math.max(0, Math.round(me.money)) + Math.floor(me.bank || 0);
  const payload = { t: 'stall', op: 'buy', owner, id: x.id, qty, price: x.price, item: x.item };
  const button = B(tr('ซื้อ') + ' ' + money(total), payload, 'good', funds < total);
  if (max === 1) return button;
  const options = Array.from({ length: max }, (_, i) =>
    `<option value="${i + 1}"${i + 1 === qty ? ' selected' : ''}>×${i + 1}</option>`).join('');
  return `<div class="stallBuy"><select data-stall-qty="${x.id}" aria-label="${esc(tr('จำนวน') + ' ' + tr(G.items[x.item].name))}">${options}</select>${button}</div>`;
}
function stallSalesHtml(book) {
  if (!book) return '';
  const rows = book.recent.map(r => {
    const name = G.items[r.item]?.name || r.item;
    return `<div class="sub">${esc(tr(name))} ×${r.qty} · ${money(r.gross)} → ${money(r.net)}</div>`;
  }).join('');
  return `<div class="jobbox">🧾 ${tr('ยอดขายตั้งแต่เปิดแผง')} · ${book.units} ${tr('ชิ้น')}
    <div>${tr('ยอดขายรวม')} ${money(book.gross)} · ${tr('ค่าธรรมเนียม')} ${money(book.gross - book.net)}</div>
    <b>${tr('รับสุทธิ')} ${money(book.net)}</b>
    <details><summary>${tr('รายการล่าสุดไม่เกินห้ารายการ')}</summary>${rows}</details>
    <small>${tr('ปิดแผงแล้วสรุปยอดจะเริ่มใหม่')}</small></div>`;
}
function renderPanel(p) {
  const k = p.kind, st = p.st;
  switch (k) {
    case 'news': return newsHtml(p);
    case 'xmasshow': return xmasHtml();
    case 'casino': case 'slot': case 'hilo': case 'roul': case 'bj': return czHtml(k, st);
    case 'arcade': case 'arcm': case 'claw': return arcHtml(k, st);
    case 'bar': case 'bstage': return barHtml(k, st);
    case 'craft': return craftHtml(st);
    case 'astats': return me.admin ? aStatsHtml() : '';
    case 'noti': return lbNotiHtml();
    case 'ev7': return ev7Html();
    case 'lkev': return lkEvHtml();
    case 'fairgame': { const g = G.fair.games[STN(st).k];
      const how = { darts: 'เป้าเล็งจะส่ายไปมา กดเพื่อปาลูกดอก มี 6 ดอก ยิ่งลูกโป่งแตกมากยิ่งได้มาก', ring: 'เข็มพลังจะวิ่งไปมา กดตอนเข็มอยู่ในช่องสีเขียว ห่วงจะลงขวด มี 3 ห่วง ยิ่งเล่นยิ่งยาก', fish: 'ลากเบ็ดไปเหนือเป็ด แล้วกดเพื่อเกี่ยว มีเวลา 20 วินาที ตกให้ได้มากที่สุด' }[STN(st).k];
      return `<h2>${STN(st).icon} ${esc(g.name)}</h2><div class="sub">🎪 เกมงานวัด · เล่นครั้งละ ${money(g.price)}<br>${how}<br>🏆 คะแนนเต็ม: เงินรางวัล ${money(g.pay[g.pay.length - 1])} + 💎1 + 🧸 ตุ๊กตารางวัลใหญ่</div>
        <div class="sub">รางวัลตามคะแนน: ${g.pay.map((v, i) => `${i}=${v ? money(v) : '-'}`).join(' · ')}</div>${B(`🎮 เล่นเลย (${money(g.price)})`, { t: 'act', st, a: 'start' }, 'primary big', me.money < g.price)}`; }
    case 'lk': {
      const v = LKV || {}, K = G.lk.kinds;
      return `<h2>🪷 ท่าลอยกระทง</h2><div class="sub">เลือกกระทง เขียนคำอธิษฐาน แล้วลอยลงทะเลสาบ · ทุกคนในเมืองเห็นกระทงของคุณ · ลอยพร้อมเพื่อนข้างๆ = ลอยคู่ 💕<br>
        วันนี้ได้รางวัลอีก <b>${v.left ?? 3}</b> ครั้ง${v.fest ? ' · <b>🌕 วันลอยกระทง รางวัล x2!</b>' : ''} · ความคืบหน้าชุดฟรี <b>${Math.min(v.days || 0, v.need || 3)}/${v.need || 3}</b> วัน</div>
        <input id="lkWish" maxlength="40" placeholder="คำอธิษฐาน (ไม่บังคับ)" style="width:100%;margin:6px 0 8px">
        <div class="looks rshop">${Object.entries(K).map(([k, o]) => `<div class="look"><canvas data-lk="${o.sp}" width="72" height="64"></canvas><small>${esc(o.name)}</small>${B(money(o.price), { fn: 'lkFloat', st, kind: k }, 'good', me.money < o.price)}</div>`).join('')}</div>`;
    }
    case 'lksky': return `<h2>🏮 ปล่อยโคมลอย</h2><div class="sub">ปล่อยโคมลอยขึ้นฟ้า ขอให้ทุกข์โศกลอยไปกับโคม · ทุกคนในวัดเห็นโคมของคุณ${LKV?.fest ? ' · <b>วันนี้วันลอยกระทง ปล่อยโคมแรกฟรี!</b>' : ''}</div>
      <div class="looks rshop"><div class="look"><canvas data-lk="skylantern" width="72" height="72"></canvas><small>โคมลอย</small>${B(money(G.lk.sky), { t: 'act', st, a: 'release' }, 'primary')}</div></div>`;
    case 'fbpost': {
      const n = Math.max(1, Math.min(NEWS.length, p.n || fbNewCount())), txt = fbText(n);
      return `<h2>📣 โพสต์ข่าวลงเฟส</h2><div class="sub">กดคัดลอก แล้วไปวางในกลุ่มเฟส · เลือกจำนวนรอบอัปเดตที่จะรวมในโพสต์ได้</div>
        <div class="tabs">${[1, 2, 3, 5].map(k => B(`${k} รอบ`, { fn: 'qtab', set: { n: k } }, n === k ? 'primary' : '')).join('')}</div>
        <textarea id="fbTxt" readonly style="width:100%;height:320px;font-size:14px;line-height:1.5;padding:8px;box-sizing:border-box;border-radius:8px">${esc(txt)}</textarea>
        <div style="margin-top:8px">${B('📋 คัดลอกข้อความ', { fn: 'fbCopy', n }, 'primary big')}</div>`;
    }
    case 'icu': {
      const wait = Math.max(0, Math.ceil(((me.icuNext || 0) - Date.now() - clockOff) / 1000));
      if (!job('doctor')) return `<h2>🚨 ICU · ห้องฉุกเฉิน</h2><div class="sub">เฉพาะแพทย์เท่านั้น · หมอรับเคสฉุกเฉินที่นี่ แล้วลงมือรักษาจริงในห้อง</div>`;
      const pay = G.icu.pay[Math.min(me.lv, G.icu.pay.length) - 1] * 2.2;
      const cur = me.mis?.kind === 'icu';
      return `<h2>🚨 ICU · ห้องฉุกเฉิน</h2><div class="sub">เคสฉุกเฉินสุ่ม 8 แบบ (หัวใจหยุดเต้น ผ่าตัดไส้ติ่ง หอบหืด กระดูกหัก เสียเลือดมาก แพ้รุนแรง ไข้เลือดออก แผลลึก) · เดินไปหยิบยา/อุปกรณ์ในห้อง แล้วยืนรักษาคนไข้ที่เตียง ICU จนเสร็จภายในเวลา · ~${money(pay)} ต่อเคส ทำเร็ว +25% · ⚡${G.icu.energy}</div>
        ${cur ? misBox() : me.mis ? '<div class="jobbox">มีภารกิจอื่นค้างอยู่ ทำให้เสร็จก่อน</div>' : wait ? `<div class="jobbox">⏳ เคสถัดไปจะเข้ามาในอีก <b>${wait}</b> วินาที</div>` : B('🚑 รับเคสฉุกเฉิน', { t: 'act', st, a: 'start' }, 'primary big')}`;
    }
    case 'office': {
      const l = Math.min(me.career === 'office' ? me.lv : 1, G.titles.length);
      const o = me.office, today = dayNow();
      let status = '';
      if (job('office')) {
        const state = o && o.day === today ? (o.closed === today ? '✅ เลิกงานแล้ว' : `🟢 ทำงานอยู่ · ส่งไปแล้ว ${o.n || 0} งาน`) : '⚪ ยังไม่ได้เริ่มงานวันนี้';
        status = `<div class="item" style="display:block">ตำแหน่ง <b>${G.titles[l - 1]}</b> · ${me.docjob ? tr('ค่าจ้างพื้นฐานก่อนปรับโบนัสและภาษี') + ' <b>' + money(me.docjob.pay) + '</b>' : tr('ค่าส่งขึ้นกับระยะทาง ดูยอดเมื่อรับงาน')}<br>วันนี้: ${state}</div>
          ${me.docjob ? `<div class="jobbox ok">📄 กำลังส่งเอกสารไปที่ <b>${esc(STN(me.docjob.dest)?.label || '')}</b> · ${tr('ค่าจ้างจริงคำนวณเมื่อส่งถึงที่')}${B('📍 นำทาง', { fn: 'guide', key: me.docjob.dest }, 'good')}</div>` : B('📄 รับงานส่งเอกสาร', { t: 'act', st, a: 'job' }, 'primary big')}
          <div class="sub" style="margin-top:8px">📄 รับซองเอกสารที่นี่ เดินไปส่งให้ถึงหน้าอาคารปลายทาง ได้เงินทันที (ไกลได้มาก) แล้วกลับมารับงานต่อ · เวลางาน ${hhmm(G.shift.start)}–${hhmm(G.shift.end)} เริ่มเมื่อไหร่ก็ได้ ไม่มีมาสาย · โอทีต่อได้ถึง ${hhmm(G.shift.ot)} (ค่าส่ง x${G.shift.otMul})</div>
          ${jgBox('type', 'นั่งโต๊ะคอม พิมพ์เอกสารตามต้นแบบให้ตรงทุกตัวอักษร 12 บรรทัด')}
          ${B('📦 ลาออก', { fn: 'resignAsk' }, 'warn')}`;
      }
      return `<h2>🏢 บริษัท ไทยเทค · ฝ่ายบุคคล</h2><div class="sub">${hoursTxt('office')} · เวลางาน ${hhmm(G.shift.start)}–${hhmm(G.shift.end)} + โอทีถึง ${hhmm(G.shift.ot)} (x${G.shift.otMul}) · ได้เงินตามจำนวนเอกสารที่ส่ง</div>${status}${job('office') ? '' : staffHint('office')}`;
    }
    case 'ranch': {   // 🐄 the ranch office board: what the job is and what the barns give
      const R = G.ranch, rows = R.barns.map(b => { const W = R.work[b.k], it = G.items[W.item]; return `<div class="item"><div><b>${b.icon} ${b.label}</b><small>${W.feed} → รอ ${W.sec} วิ → ${W.got} ${it.icon}${it.name} x${W.n}+${W.extra ? ` + ${G.items[W.extra[0]].icon}${G.items[W.extra[0]].name} x${W.extra[1]}` : ''}</small></div></div>`; }).join('');
      return `<h2>🐄 ฟาร์มปศุสัตว์</h2><div class="sub">อาชีพคนเลี้ยงสัตว์ ใช้พลังงาน 5 ต่อการให้อาหาร 1 ครั้ง · เลเวลยิ่งสูงยิ่งเก็บได้มากขึ้น · ของขายที่ตลาดกลาง (วางขายให้ผู้เล่นได้ราคาดีกว่า) เชฟเอาไปทำ 🍳ไข่เจียว 🍛กะเพราหมูไข่ดาว 🍚ข้าวผัดหมู 🥩สเต็กเนื้อ 🥗น้ำตกเนื้อ 🍮พุดดิ้งนม</div>
        ${me.career === 'rancher' ? '<div class="jobbox ok">✅ คุณเป็นคนเลี้ยงสัตว์แล้ว ไปที่หน้าโรงเรือนแล้วกดปุ่มเพื่อให้อาหาร</div>' : '<div class="jobbox">✍️ อยากทำงานนี้? คุยกับ <b>ลุงทุ่ง</b> ข้างป้ายนี้เพื่อสมัคร</div>'}<div class="list">${rows}</div>`;
    }
    case 'gymdesk': {   // 🏋️ the gym's notice board: what each machine does and your current ceiling
      const cap = me.eCap || 100, rows = Object.values(G.gym || {}).map(g => `<div class="item"><div><b>${g.icon} ${g.name}</b><small>${g.desc} · พลังงาน ${g.energy > 0 ? '+' : ''}${Math.round(g.energy * 60)}/นาที${g.cap ? ` · เพดาน +1 ทุก ${g.cap} วิ` : ''}</small></div></div>`).join('');
      return `<h2>🏋️ ฟิตเนส โรงยิม</h2><div class="sub">เดินไปยืนที่เครื่องแล้วกดปุ่มเพื่อเริ่ม เดินออกเพื่อหยุด</div>
        <div class="jobbox${me.gymPass > Date.now() + clockOff ? ' ok' : ''}">🎫 ${me.gymPass > Date.now() + clockOff ? `มีบัตรรายวันแล้ว ใช้ได้ถึง ${new Date(me.gymPass - clockOff).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}` : `บัตรรายวัน ${money(G.gymPass?.price || 0)} เล่นได้ทุกเครื่อง ${G.gymPass?.hours || 24} ชม. (จ่ายตอนขึ้นเครื่องแรก)`}</div>
        <div class="jobbox">⚡ เพดานพลังงานตอนนี้ <b>${cap}</b>${cap > 100 ? (() => { const g = (me.gymT || 0) + 2 * 3600e3 - Date.now() - clockOff; return g > 0 ? ` · เริ่มลดในอีก ${Math.floor(g / 3600e3)} ชม. ${Math.ceil(g % 3600e3 / 60e3)} นาที ถ้าไม่ออกกำลัง` : ' · 📉 กำลังลดลง 1 ทุก 20 นาที ออกกำลังเพื่อหยุดการลด'; })() : ' · วิ่งหรือปั่นจักรยานเพื่อเพิ่มได้ถึง 160'}</div><div class="list">${rows}</div>`;
    }
    case 'sdesk': {
      const L = me.enrolled && G.licenses[me.enrolled];
      if (me.career === 'teacher') return `<h2>📖 โต๊ะเรียน</h2><div class="sub">👩‍🏫 ถ้ามีผู้เล่นนั่งเรียนอยู่ กดสอนเพื่อช่วยให้จบคาบเร็วขึ้น ได้ค่าสอน (สอนคนเดิมซ้ำได้ทุก 1 นาที)</div>${B('👩‍🏫 สอนคนที่โต๊ะนี้', { t: 'act', st, a: 'teach' }, 'primary big')}${ownBox('teacher')}`;
      return `<h2>📖 โต๊ะเรียน</h2>${L ? `<div class="sub">กำลังเรียน${L.name} ${me.classes}/${L.classes} คาบ · นั่งครบ 1 ชั่วโมงในเกม = 1 คาบ</div>${B('📖 นั่งเรียน', { t: 'act', st, a: 'sit' }, 'primary big')}` : '<div class="sub">ลงทะเบียนเรียนที่เคาน์เตอร์มหาวิทยาลัยก่อน แล้วมานั่งโต๊ะไหนก็ได้ · ทุกคาบได้ <b>EXP อาชีพ</b></div>'}`;
    }
    case 'chair':
      return `<h2>💺 โต๊ะทำงาน</h2><div class="sub">สำหรับพนักงานบริษัท ตอนนี้งานบริษัทคือส่งเอกสาร 📄 รับงานที่ฝ่ายบุคคล (เคาน์เตอร์หน้าออฟฟิศ)</div>${needCareer('office')}`;
    case 'market': {
      const stM = st || 'market', tab = p.tab || 'buy', mk = wd?.mk || {}, cat = p.cat || 'all', q = (p.q || '').trim().toLowerCase();
      const tabs = `<div class="tabs">${[['buy', '🛍️ ซื้อ'], ['sell', '🏷️ ขาย'], ['bid', '📢 รับซื้อ'], ['mine', `📋 ของฉัน (${(me.listings || []).length + (me.bids || []).length})`]].map(([k, l]) => B(l, { fn: 'mtab', set: { tab: k } }, tab === k ? 'primary' : '')).join('')}</div>`;
      const cats = `<div class="tabs cats">${[['all', 'ทั้งหมด'], ...Object.entries(G.cats)].map(([k, l]) => B(l, { fn: 'mtab', set: { cat: k } }, cat === k ? 'good' : '')).join('')}</div>`;
      const search = `<input id="mSearch" placeholder="🔍 ค้นหาชื่อสินค้า หรือบัพอาหาร เช่น ปลา, วิ่งเร็ว" value="${esc(p.q || '')}" autocomplete="off"><div class="mkBuffs">${Object.values(G.buffs || {}).map(b => B(`${b.icon} ${b.name}`, { fn: 'mtab', set: { q: p.q === b.name ? '' : b.name } }, 'mkChip' + (p.q === b.name ? ' on' : ''))).join('')}</div>`;
      const match = id => { const it = G.items[id]; return (cat === 'all' || it.kind === cat) && (!q || it.name.toLowerCase().includes(q) || id.includes(q) || buffTxt(id).includes(q)); };
      // 🛒 bag-style layout (user, 14 Dec): categories down the left, an icon grid on the right, hold a slot for details
      const mkCats = `<div class="bagCats">${[['all', '🛒 ทั้งหมด'], ...Object.entries(G.cats)].map(([k, l]) => { const [ic, ...nm] = l.split(' '); return B(`<span>${ic}</span><small>${nm.join(' ')}</small>`, { fn: 'mtab', set: { cat: k, msel: '', sel: '' } }, 'bcat' + (cat === k ? ' on' : '')); }).join('')}</div>`;
      const mkGrid = (rows, key, cur) => `<div class="bagSlots mkSlots">${rows.map(([id, badge, tip, dim]) => B(`${itemIco(id, 44, 34)}<i>${badge}</i><s class="bnm">${esc(G.items[id].name)}</s>`, { fn: 'mtab', set: { [key]: cur === id ? '' : id } }, `bslot r${itemGrade(id)}${cur === id ? ' on' : ''}${dim ? ' dim' : ''}`).replace('<button ', `<button data-tip="${esc(tip)}" `)).join('') || '<div class="bagEmpty">ไม่พบสินค้า</div>'}</div>`;
      const mkWrap = (note, inner) => `${note}<div class="bagG mkG">${mkCats}<div class="bagMain">${search}${inner}</div></div>`;
      let body = '';
      const needTag = id => {
        const ms = MSV?.step && !MSV.end ? MSV.step : null;
        if (ms && (ms.item === id || (ms.items || []).some(x => x[0] === id))) return '<span class="needTag ms">📕 เนื้อเรื่อง</span>';
        if ((STORIES || []).some(s => s.state === 'on' && s.step && (s.step.item === id || (s.step.items || []).some(x => x[0] === id)))) return '<span class="needTag ms">📖 ชาวเมือง</span>';
        if ([...(Array.isArray(me?.quests) ? me.quests : me?.quests?.list || []), ...(Array.isArray(me?.wquests) ? me.wquests : me?.wquests?.list || [])].some(q => !q.done && q.item === id)) return '<span class="needTag">📌 เควส</span>';
        return '';
      };
      const hotBar = (wd?.hot || []).length ? `<div class="hotBar"><b>🔥 ขายดีวันนี้:</b>${wd.hot.map(h => { const it = G.items[h.id]; return it ? `<button class="hotChip" data-m='${JSON.stringify({ fn: 'hotPick', q: it.name })}'>${it.icon} ${esc(it.name)} <small>(${h.q})</small></button>` : ''; }).join('')}</div>` : '';
      if (tab === 'buy') {
        const famN = f => f === 'mine' ? '⛏️ เหมือง' : f === 'fish' ? '🎣 ตกปลา' : `${G.careers[f]?.icon || '🛠️'} ${G.careers[f]?.name || f}`;
        const grp = id => { const f = G.items[id].fam; return f ? (f === me.career ? 1 : 2) : 0; };   // 🧩 parts grouped by career, mine first
        const buyIds = Object.entries(G.items).filter(([id, it]) => it.base < 1000 && !it.menu && !it.egg && match(id) && ((mk[id]?.n || 0) > 0 || q)).sort(([x, X], [y, Y]) => grp(x) - grp(y) || (grp(x) ? String(X.fam).localeCompare(Y.fam) || (Y.pr - X.pr) : 0)).map(([id]) => id);
        const mkDet = id => { if (!id || !G.items[id]) return '<div class="sub mkHint">แตะช่องเพื่อเลือกซื้อ · กดค้างเพื่อดูรายละเอียด</div>';
          const it = G.items[id], m2 = { ...(mk[id] || {}) }, own = (me.listings || []).filter(L => L.item === id).reduce((t, L) => t + L.qty, 0), n = Math.max(0, (m2.n || 0) - own);
          return `<div class="mkDet"><div class="bdHead">${itemIco(id, 64, 48)}<div><b>${esc(it.name)}</b>${rarTag(id)}${needTag(id)}<small>${n ? `<b style="color:var(--ok)">ผู้เล่น ${money(m2.best)}</b> (${n} ชิ้น)` : 'ไม่มีผู้เล่นวางขาย'}${(it.rar || 0) >= 3 ? ' · ปลาหายาก ร้าน NPC ไม่มีขาย' : ` · ร้าน NPC ${money(m2.sell || 0)}`}${own ? ` · 🏷️ ของคุณวางขายอยู่ ${own} ชิ้น` : ''}</small></div></div>
            ${it.eat ? `<div class="sub">เมื่อกิน: ${eatText(it.eat)}</div>` : ''}${it.buff ? `<div class="sub">บัพ: ${buffTxt(id)}</div>` : ''}
            <div class="bdAct">${B(n ? `ซื้อ ${money(m2.best)}` : own ? 'ของคุณ' : 'ไม่มีของ', { t: 'act', st: stM, a: 'buy', item: id, qty: 1 }, 'good big', !n)}</div></div>`; };
        body = mkDet(p.msel) + mkGrid(buyIds.map(id => { const m2 = mk[id] || {}, own = (me.listings || []).filter(L => L.item === id).reduce((t, L) => t + L.qty, 0), n = Math.max(0, (m2.n || 0) - own);
          return [id, n ? kNum(m2.best) : '—', `${n ? `ผู้เล่นขาย ${money(m2.best)} (${n} ชิ้น)` : 'ไม่มีผู้เล่นวางขาย'}${own ? ` · ของคุณวางขาย ${own}` : ''}`, !n]; }), 'msel', p.msel);
        body = mkWrap(`<div class="sub">ซื้อจากผู้เล่นที่วางขาย (ถูกที่สุดก่อนเสมอ) · สั่งให้ไรเดอร์มาส่งได้ในแอพ 📱 เดลิเวอรี</div>`, hotBar + body);
      } else if (tab === 'sell') {
        const inv = Object.entries(me.inv).filter(([id, q]) => q > 0 && match(id) && !G.items[id].egg && G.items[id].base > 0);   // eggs and no-price things cannot be sold
        const ref = id => { const m2 = mk[id] || {}; return Math.round(m2.ref || G.items[id].base); }, npcOf = id => me.npcp?.[id] || mk[id]?.npc || 0;
        body = mkGrid(inv.sort((x, y) => ref(y[0]) * y[1] - ref(x[0]) * x[1]).map(([id, q]) => [id, q > 999 ? '999+' : q, `มี ${q} · ตลาด ~${money(ref(id))} · NPC ${money(npcOf(id))}`]), 'sel', p.sel);
        const npcEst = (id, n, half) => { let pr = npcOf(id) * (half ? .5 : 1), t = 0; for (let i = 0; i < n; i++) { t += pr; pr *= .985; } return Math.round(t); };   // 💰 the NPC pays 1.5% less for each next piece (server: sell), and half when a player is buying it
        const sid = p.sel && me.inv[p.sel] > 0 && G.items[p.sel] ? p.sel : '', sq = sid ? me.inv[sid] : 0, m3 = mk[sid] || {};
        const sug = sid ? (m3.n ? Math.max(1, m3.best - 1) : ref(sid)) : 0;
        const sheet = sid ? `<div class="sellSheet"><div class="ssHead">${itemIco(sid, 44, 34)} <b>${esc(G.items[sid].name)}</b> <small>มี ${sq} ชิ้น${m3.n ? ` · ผู้เล่นขายถูกสุด ${money(m3.best)}` : ''}</small>${B('✕', { fn: 'mtab', set: { sel: '' } }, 'ssX')}</div>
          <div class="ssRow"><span>ราคา/ชิ้น</span>${B('−10%', { fn: 'lpAdj', id: sid, k: .9 })}<input id="lp_${sid}" type="number" inputmode="numeric" min="1" value="${sug}">${B('+10%', { fn: 'lpAdj', id: sid, k: 1.1 })}${B('ราคาตลาด', { fn: 'lpAdj', id: sid, set: ref(sid) })}</div>
          <div class="ssRow"><span>จำนวน</span>${B('−', { fn: 'lqAdj', id: sid, d: -1, max: sq })}<input id="lq_${sid}" type="number" inputmode="numeric" min="1" max="${sq}" value="${sq}">${B('+', { fn: 'lqAdj', id: sid, d: 1, max: sq })}${B('ทั้งหมด', { fn: 'lqAdj', id: sid, set: sq, max: sq })}</div>
          <div class="ssGo">${m3.bp ? B(`📢 ขายให้คนรับซื้อ (ชิ้นละ ${money(m3.bp)} · ต้องการ ${m3.bn} ชิ้น)`, { t: 'act', st, a: 'fill', item: sid, qty: sq }, 'good big') : ''}${B('🏷️ วางขายให้ผู้เล่น', { fn: 'list', st, item: sid, qty: 0, max: sq }, 'good big')}${B(`💰 ขาย NPC ทันที (ชิ้นละ ${money(Math.round(npcOf(sid) * (m3.bp ? .5 : 1)))}${sq > 1 ? ` · ${sq} ชิ้นได้ราว ${money(npcEst(sid, sq, m3.bp))}` : ''})`, { fn: 'npcSell', st, item: sid, max: sq }, 'big')}</div></div>` : '';
        body = mkWrap('<div class="sub">💡 <b>วางขายให้ผู้เล่น</b>ได้ราคาดีกว่ามาก (ตลาดหัก 5% · ขายได้แม้ออฟไลน์) · ขาย NPC ได้เงินทันทีแต่ราคาต่ำมาก</div>', body) + sheet;
      } else if (tab === 'bid') {   // 📢 buy orders: sell into them, or post your own (the money is held until it fills)
        const open = Object.entries(mk).filter(([id, v]) => v.bp && G.items[id] && match(id)).sort((x, y) => y[1].bp * y[1].bn - x[1].bp * x[1].bn);
        const rows = open.map(([id, v]) => itemRow(id, (me.inv[id] || 0) > 0 ? B(`ขายให้ (มี ${me.inv[id]})`, { t: 'act', st, a: 'fill', item: id, qty: me.inv[id] }, 'good') : '', `📢 รับซื้อชิ้นละ <b>${money(v.bp)}</b> · ต้องการ ${v.bn} ชิ้น`)).join('');
        const bsel = p.bsel && G.items[p.bsel] ? p.bsel : '', ref = id => Math.max(1, Math.round(mk[id]?.ref || G.items[id].base));
        const picks = q ? Object.keys(G.items).filter(id => match(id) && !G.items[id].egg && !G.items[id].nosell && G.items[id].base > 0).slice(0, 12) : [];
        const form = bsel ? `<div class="sellSheet"><div class="ssHead">${itemIco(bsel, 44, 34)} <b>${esc(G.items[bsel].name)}</b> <small>ราคาตลาด ~${money(ref(bsel))}${mk[bsel]?.n ? ` · มีคนวางขายถูกสุด ${money(mk[bsel].best)}` : ''}</small>${B('✕', { fn: 'mtab', set: { bsel: '' } })}</div>
          <div class="ssRow"><span>ราคา/ชิ้น</span><input id="bp_${bsel}" type="number" inputmode="numeric" min="1" value="${ref(bsel)}"></div>
          <div class="ssRow"><span>จำนวน</span><input id="bq_${bsel}" type="number" inputmode="numeric" min="1" max="500" value="1"></div>
          <div class="ssGo">${B('📢 ประกาศรับซื้อ (กันเงินไว้ก่อน)', { fn: 'bidGo', st, item: bsel }, 'good big')}</div></div>`
          : `<div class="sub">อยากได้ของที่ไม่มีใครวางขาย? พิมพ์ชื่อในช่องค้นหา แล้วเลือกของที่จะประกาศรับซื้อ</div>${picks.length ? `<div class="tabs cats">${picks.map(id => B(`${G.items[id].icon} ${esc(G.items[id].name)}`, { fn: 'mtab', set: { bsel: id } })).join('')}</div>` : ''}`;
        body = `<div class="sub">📢 <b>ประกาศรับซื้อ</b>: เงินถูกกันไว้ คนที่มีของกดขายให้ได้ทันทีแม้คุณออฟไลน์ (ของเข้ากระเป๋าคุณเอง) · ไม่มีคนขายใน 3 วัน คืนเงิน · ถ้ามีคนรับซื้อ NPC จะให้แค่ครึ่งราคา</div>${search}${cats}${form}<h3>📢 คนกำลังรับซื้อ</h3><div class="list">${rows || '<div class="sub">ยังไม่มีใครประกาศรับซื้อ</div>'}</div>`;
      } else {
        body = (me.bids || []).map(b => itemRow(b.item, B('ยกเลิก', { t: 'act', st, a: 'unbid', id: b.id }, 'warn'), `📢 รับซื้อ ${b.qty} ชิ้น · ${money(b.price)}/ชิ้น · กันเงินไว้ ${money(b.qty * b.price)}`)).join('')
          + ((me.listings || []).map(L => itemRow(L.item, B('เก็บคืน', { t: 'act', st, a: 'unlist', id: L.id }, 'warn'), `${L.qty} ชิ้น · ${money(L.price)}/ชิ้น`)).join('') || ((me.bids || []).length ? '' : '<div class="sub">ยังไม่ได้วางขายอะไร</div>'));
        body = `<div class="list">${body}</div>`;
      }
      const pick = (me.jobs || []).some(j => j.mine && j.state === 'taken' && j.src === 'market') ? `<div class="jobbox ok">🛵 มีของต้องรับไปส่ง ${B('📦 รับของจากตลาด', { t: 'act', st, a: 'pickup' }, 'primary')}</div>` : '';
      return `<h2>🏪 ตลาดกลาง</h2><div class="sub">${hoursTxt('market')} · ของที่วางขายครบ 7 วันแล้วยังไม่มีคนซื้อ จะกลับเข้ากระเป๋าให้เอง (มีแต่ผู้เล่นซื้อขายกัน)</div>${pick}${tabs}${body}`;
    }
    case 'fortune': {   // 🔮 tarot tent: pick a topic (3 face-down cards), one card a day; the new card flips over once
      const F = G.fortuneCfg, T = G.tarot || {}, ids = Object.keys(T), f = me.fortune;
      const css = `<style>.tcd{width:96px;height:128px;border-radius:10px;border:3px solid #d9a521;box-shadow:0 4px 14px rgba(60,20,90,.35);margin:0 auto}
        .tbk{background:radial-gradient(circle at 50% 45%,#f6d36b 0 9%,transparent 10%),repeating-linear-gradient(45deg,#3b1f6e 0 8px,#4a2a85 8px 16px);display:flex;align-items:flex-end;justify-content:center}
        .tpk{flex:1;text-align:center;cursor:pointer;background:none;border:0;padding:4px;transition:transform .15s}.tpk:hover:not(:disabled){transform:translateY(-6px)}.tpk:disabled{opacity:.45;cursor:default}
        .tpk b{display:block;margin-top:6px}.tfl{animation:tfl .9s ease-out}@keyframes tfl{0%{transform:rotateY(90deg) scale(.8);filter:brightness(3)}60%{transform:rotateY(0) scale(1.08)}100%{transform:none}}
        .tglow{animation:tglow 2.4s ease-in-out infinite}@keyframes tglow{50%{box-shadow:0 0 22px #b07cff}}</style>`;
      const head = `<h2>🔮 เต็นท์แม่หมอจันทรา</h2>`;
      if (!f || !T[f.id]) {
        const poor = me.money + Math.max(0, me.bank || 0) < F.price; let bd = panel.bd; if (bd == null) try { bd = localStorage.lt_bd; } catch {} bd = bd == null || bd === '' ? -1 : +bd;
        const days = (window.LT_LANG === 'en' ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] : ['อา','จ','อ','พ','พฤ','ศ','ส']).map((n, i) => B(n, { fn: 'fbd', d: i }, bd === i ? 'primary' : '')).join('');
        const picks = Object.entries(F.topics).map(([k, [ic, nm]]) => `<button class="tpk" data-m="${esc(JSON.stringify({ t: 'act', st, a: 'read', topic: k, bd }))}" ${poor || bd < 0 ? 'disabled' : ''}>
          <div class="tcd tbk tglow"><span style="font-size:30px;margin-bottom:10px">${ic}</span></div><b>${nm}</b></button>`).join('');
        return `${css}${head}<div class="jobbox" style="font-style:italic">"ตั้งจิตให้มั่น นึกถึงเรื่องที่อยากรู้... แล้วเลือกไพ่ใบที่ใจเรียกหา"<br><small>— แม่หมอจันทรา</small></div>
          <div class="sub" style="text-align:center;margin-top:8px">🎂 คุณเกิดวันอะไร (ชีวิตจริง)? แม่หมอจะดูดวงชีวิตจริงให้</div><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap">${days}</div>
          <div style="display:flex;gap:6px;margin:10px 0">${picks}</div>
          <div class="sub" style="text-align:center">ค่าดูดวง ${money(F.price)} · วันละครั้ง · ถ้าได้ไพ่ดี แม่หมอแถมโชค ${money(F.bonus)}${poor ? '<br>⚠️ เงินไม่พอ' : ''}</div>`;
      }
      const t = T[f.id], tp = F.topics[f.topic] || ['🔮', ''], key = f.d + f.id + f.topic, fresh = key !== tarotSeen; tarotSeen = key;
      const omen = f.good ? ['✨ ดวงดี', '#2e9e5b'] : t.s[f.r] < 0 ? ['⚠️ ระวัง', '#c0482b'] : ['🌙 กลางๆ', '#8a6d3b'];
      return `${css}${head}<div style="text-align:center"><div class="sub">${tp[0]} ดวง${esc(tp[1])}ของคุณวันนี้</div>
        <div class="${fresh ? 'tfl' : ''}" style="perspective:600px;margin:10px auto"><div class="tcd" style="width:120px;height:152px;background:url(assets/tarot.webp) -${ids.indexOf(f.id) * 120}px 0/${ids.length * 120}px 152px;image-rendering:pixelated;${f.r ? 'transform:rotate(180deg)' : ''}"></div></div>
        <b style="font-size:15px">${esc(t.n)}</b>${f.r ? '<div class="sub">(ไพ่กลับหัว)</div>' : ''}
        <div style="display:inline-block;margin:6px 0;padding:2px 10px;border-radius:99px;background:${omen[1]};color:#fff;font-size:12px">${omen[0]}</div>
        ${f.sees?.length ? `<div class="jobbox" style="text-align:left;line-height:1.6"><b>🔮 แม่หมอมองเห็นชีวิตจริงของคุณ...</b>${f.sees.map(x => `<div style="margin-top:4px">• ${esc(x)}</div>`).join('')}</div>` : ''}
        <div class="jobbox" style="font-size:15px;line-height:1.6"><b>🃏 ไพ่บอกว่า</b><br>"${esc(t[f.r ? 'rev' : 'up'][f.topic] || '')}"<br><small>— แม่หมอจันทรา</small></div>
        ${f.luck ? `<div class="sub">🍀 เลขนำโชควันนี้ <b>${f.luck.num}</b> · สีมงคล <b>${esc(f.luck.col)}</b>${f.luck.avoid ? ` · เลี่ยงสี <b>${esc(f.luck.avoid)}</b>` : ''}</div>` : ''}</div>
        ${f.paid ? `<div class="jobbox ok">🍀 ไพ่ดี! แม่หมอแถมโชคให้ ${money(f.paid)}</div>` : ''}<div class="sub" style="text-align:center">พรุ่งนี้มาเปิดไพ่ใหม่ได้อีกนะ</div>`;
    }
    case 'pshop': {
      const rows = (STN(st)?.items || G.pshop?.items || []).map(id => { const it = G.items[id], u = Math.ceil(it.base * G.pshop.markup), e = it.eat || {};
        return itemRow(id, `<div>${B(money(u), { t: 'act', st, a: 'buy', item: id, qty: 1 }, 'good', me.money + Math.max(0, me.bank || 0) < u)}${B('x5', { t: 'act', st, a: 'buy', item: id, qty: 5 }, '', me.money < u * 5)}</div>`,
          [!G.foodE && e.hunger && `อิ่ม +${e.hunger}`, foodE(e) && `พลัง +${foodE(e)}`, !it.eat && 'ของฝาก ขายต่อได้', `มีอยู่ ${me.inv[id] || 0}`].filter(Boolean).join(' · ') + (MSV?.step && !MSV.end && (MSV.step.item === id || (MSV.step.items || []).some(x => x[0] === id)) ? ' <span class="needTag ms">📕 เนื้อเรื่อง</span>' : [...(Array.isArray(me?.quests) ? me.quests : me?.quests?.list || []), ...(Array.isArray(me?.wquests) ? me.wquests : me?.wquests?.list || [])].some(q => !q.done && q.item === id) ? ' <span class="needTag">📌 เควส</span>' : '')); }).join('');
      return `<h2>${STN(st).icon} ${STN(st).label}</h2><div class="sub">ป๊อปคอร์น สายไหม ฮอตดอก น้ำเย็นๆ ลูกโป่ง และตุ๊กตาของฝาก · ซื้อแล้วเก็บในกระเป๋า กดใช้ได้ทุกเมื่อ</div><div class="list rlist shopg">${rows}</div>`;
    }
    case 'tshop': {
      const rows = (G.tshop?.items || []).map(id => { const it = G.items[id], u = Math.ceil(it.base * G.tshop.markup), e = it.eat || {};
        return itemRow(id, `<div>${B(money(u), { t: 'act', st, a: 'buy', item: id, qty: 1 }, 'good', me.money + Math.max(0, me.bank || 0) < u)}${B('x5', { t: 'act', st, a: 'buy', item: id, qty: 5 }, '', me.money < u * 5)}</div>`,
          [id === 'offering' && 'ใช้ไหว้พระในโบสถ์', id === 'malai' && 'ของฝาก ขายต่อได้', id === 'amulet' && 'พกไว้ ไหว้พระแล้วได้พรนาน 2 เท่า', foodE(e) && `พลัง +${foodE(e)}`, `มีอยู่ ${me.inv[id] || 0}`].filter(Boolean).join(' · ')); }).join('');
      return `<h2>🪔 ร้านค้าวัด</h2><div class="sub">เปิดทุกวัน · ชุดไหว้พระ พวงมาลัย ขนมไทย ของใส่บาตร · ชุดธูปเทียนใช้ไหว้พระในโบสถ์แทนการจ่ายเงิน</div><div class="list rlist shopg">${rows}</div>`;
    }
    case 'ghostw': {
      const g = GHOSTS.find(x => x.id === p.gid); if (!g) return '<h2>👻</h2><div class="sub">ผีตนนี้ไปสู่สุคติแล้ว</div>';
      const it = G.items[g.item] || {}, has = (me.inv[g.item] || 0) > 0, pay = Math.round(G.ghost.pay * (me.career === 'shaman' ? G.ghost.shamanMul : 1));
      return `<h2>👻 ${esc(g.name)}</h2><div class="sub">"${esc(g.ask)}"</div><div class="jobbox">ต้องการ: ${it.icon || '🎁'} <b>${esc(it.name || g.item)}</b> (มี ${me.inv[g.item] || 0}) · ได้ ${money(pay)}${me.career === 'brahmin' ? ' · ความดี +5' : ''}</div>
        ${B(`🕯️ มอบให้ผี`, { t: 'ghostgive', id: g.id }, 'primary big', !has)}${has ? '' : `<div class="sub">ยังไม่มีของชิ้นนี้ · 🛒 หาที่: ${itemWhere(g.item)}</div>`}`;
    }
    case 'shamanjoin': return `<h2>🧿 หมอผีสายดำ</h2><div class="sub">"ฮึ... ความดีเจ้าติดลบถึงก้นบึ้งแล้ว ข้าเห็นแววเจ้า มาเป็นศิษย์ข้าไหม?"</div><div class="jobbox"><b>อาชีพลับ: หมอผี</b><div class="sub">${G.careers.shaman.desc}</div>${B('🧿 ยอมเป็นศิษย์', { t: 'shamanjoin' }, 'primary big', me.jobWait > 0)}</div>${me.career !== 'none' ? `<div class="sub">สมัคร = ลาออกจากงาน${G.careers[me.career]?.name || ''}</div>` : ''}`;
    case 'wpray': {
      const bl = (me.bless || 0) > Date.now() + clockOff ? `<div class="jobbox ok">✨ ได้รับพรอยู่ เหลืออีก ${Math.ceil((me.bless - Date.now() - clockOff) / 60000)} นาที · รายได้ทุกอย่าง +5%</div>` : '';
      const h = hourNow(), A = me.alms;
      let monk = '';
      if (job('monk')) {
        if (A) { const n = A.got.filter(Boolean).length; monk = `<div class="jobbox">🙏 <b>กำลังบิณฑบาต</b> รับบาตรแล้ว ${n}/${A.pts.length} จุด${n === A.pts.length ? ' · <b>ครบแล้ว! ยืนหน้าพระประธานแล้วจะได้ปัจจัยจากวัด</b>' : ' · เดินตามลูกศรไปจุดใกล้สุด'}</div>${B(n === A.pts.length ? '📍 พาเดินกลับโบสถ์' : '📍 พาเดินไปจุดต่อไป', { fn: 'roundGo' }, 'good')}`; }
        else if (me.almsDay === dayNow()) monk = '<div class="jobbox ok">🙏 วันนี้บิณฑบาตแล้ว · พรุ่งนี้เช้าตื่นมาออกใหม่นะ</div>';
        else monk = `<div class="jobbox">🌅 ออกบิณฑบาตได้ทุกเช้า 05:00–10:00 (เวลาในเกม) · <b>${waitTxt([5, 10])}</b></div>${B('🙏 ออกบิณฑบาต (⚡6)', { t: 'act', st, a: 'alms' }, 'primary big', !(h >= 5 && h < 10))}`;
        monk += `<div class="sub">🍚 ฉันอาหารได้ 05:00–12:00 · หลังเพลฉันได้เฉพาะน้ำปานะ${me.monkFull ? ' · ✅ วันนี้ฉันอิ่มก่อนเพลแล้ว (บ่าย–ค่ำหิวช้าลง 60%)' : ' · ฉันจนอิ่มก่อนเที่ยง = บ่าย–ค่ำหิวช้าลง 60%'}</div>
          <div class="sub">🗓️ บวชมาแล้ว ${me.monkD || 0} วันในเกม · ${me.tid ? 'มีฉายา "ทิด" แล้ว' : (me.monkD || 0) >= 3 ? '<b>ครบ 3 วันแล้ว!</b> ลาสิกขา (ลาออก) ได้ฉายาถาวร "ทิด" + 🧘 จิตใจสงบ' : 'ครบ 3 วันแล้วลาสิกขา ได้ฉายาถาวร "ทิด" + 🧘 จิตใจสงบ'}</div>`;
      }
      if ((me.virtue || 0) >= 1000 || me.career === 'brahmin') monk += me.career === 'brahmin' ? '<div class="jobbox ok">🔱 คุณเป็น<b>พราหมณ์</b> (อาชีพลับ) · มองเห็นผีเร่ร่อน ช่วยผีได้เงิน · โชคปลาหายากดีขึ้น</div>' : `<div class="jobbox">🔱 <b>อาชีพลับ: พราหมณ์</b> · ความดีของคุณถึง 1000 แล้ว เทวดาเปิดทางให้<div class="sub">${G.careers.brahmin.desc}</div>${B('🔱 รับเป็นพราหมณ์', { t: 'act', st, a: 'brahmin' }, 'primary big', me.jobWait > 0)}</div>`;
      return `<h2>🛕 พระอุโบสถ</h2><div class="sub">กราบพระประธาน ขอพรให้ทำงานรุ่ง · ใช้ชุดธูปเทียนดอกไม้จากร้านค้าวัด หรือจ่ายค่าธูปเทียนหน้าโบสถ์</div>${bl}${monk}
        ${B(`🙏 ไหว้พระขอพร ${(me.inv.offering || 0) > 0 ? '(ใช้ชุดธูปเทียน 1 ชุด)' : money(G.templeq?.pray || 20)}`, { t: 'act', st, a: 'pray' }, 'good big')}${job('monk') ? '' : staffHint('monk')}`;
    }
    case 'cstore': {
      const rows = (G.cstore?.items || []).map(id => { const it = G.items[id], u = Math.ceil(it.base * G.cstore.markup), e = it.eat || {};
        return itemRow(id, `<div>${B(money(u), { t: 'act', st, a: 'buy', item: id, qty: 1 }, 'good', me.money + Math.max(0, me.bank || 0) < u)}${B('x5', { t: 'act', st, a: 'buy', item: id, qty: 5 }, '', me.money < u * 5)}</div>`,
          [!G.foodE && e.hunger && `อิ่ม +${e.hunger}`, foodE(e) && `พลัง +${foodE(e)}`, e.health && `เลือด +${e.health}`].filter(Boolean).join(' · ') + ` · มีอยู่ ${me.inv[id] || 0}`, 1); }).join('');
      const cashier = job('cashier') ? jgBox('cash', 'เข้ากะแคชเชียร์ คิดเงินทอนลูกค้า 10 คน') + jgBox('stock', 'ของหมดชั้น! หยิบของจากลังไปเติมและจัดเรียงให้ตรงช่อง') : '';
      return cashier + `<h2>🏪 ร้านสะดวกซื้อ 24 ชม.</h2><div class="sub">เปิดตลอด 24 ชั่วโมง ของมีเสมอ ไม่ต้องรอใครวางขาย · ราคาสูงกว่าตลาดนิดหน่อย</div><div class="list rlist shopg">${rows}</div>`;
    }
    case 'warehouse': {
      const c = me.auc, head = `<h2>🔨 โรงประมูล</h2><div class="sub">${hoursTxt('warehouse')} · ล็อตละ 20 วินาที ยื่นซองประมูลได้ครั้งเดียว (แก้ราคาได้ก่อนหมดเวลา) แข่งกับคู่แข่ง 3 คน · ใครเสนอสูงสุดชนะและจ่ายตามที่เสนอ · ได้ของมาแล้วโรงประมูลรับซื้อคืนในราคาจริงทันที: <b>ต่ำกว่าราคาจริง = กำไร</b> สูงกว่า = ขาดทุน</div>`;
      if (!job('merchant')) return `${head}<div class="jobbox">เฉพาะ<b>พ่อค้า</b> · สมัครได้ที่นี่</div>`;
      const vend = jgBox('vend', 'ขนเครื่องดื่มขึ้นรถไปเติมตู้กดน้ำทั่วเมือง ใส่ให้ตรงช่อง เติมเต็มตู้ได้โบนัส');
      const lot = c ? `<div class="aucLot"><div class="aucIco">${c.icon}</div><div><b>${esc(c.name)}</b><div class="aucItems">${Object.entries(c.items).map(([id, q]) => `<span>${G.items[id].icon} ${esc(G.items[id].name)} ×${q}</span>`).join('')}</div><small>สภาพ: <b>${c.cond}</b> · 🧐 ผู้ประเมินว่าราวๆ <b>${money(c.lo)} – ${money(c.hi)}</b></small></div></div>` : '';
      const secretB = me.aucS ? '' : B('🎯 ล็อตลับวันนี้ · ของเยอะ ผู้ประเมินแม่น ±5% (วันละครั้ง)', { t: 'act', st, a: 'auction', secret: 1 }, 'warn');
      if (!c || c.stage === 'done' && !c.result) return `${head}<div class="jobbox">ยังไม่มีล็อตบนเวที · ถ้ามีพ่อค้าคนอื่นเปิดล็อตอยู่ กดเปิดล็อตจะได้แข่งล็อตเดียวกัน 👥</div>${B('🔨 เปิดล็อตถัดไป (⚡4)', { t: 'act', st, a: 'auction' }, 'primary big')}${secretB}${vend}`;
      if (c.stage === 'bid') {
        const bots = c.bots.map(b => `<div class="aucBot">${b.sent ? '✉️' : '🤔'} <b>${esc(b.name)}</b> <small>${esc(b.style)} · ${b.sent ? 'ยื่นซองแล้ว' : 'กำลังคิด...'}</small></div>`).join('');
        const top = Math.round((c.lo + c.hi) / 20) * 10, qv = [['🛡️ ไม่ขาดทุน', c.safe, 'good'], ['⚖️ ลุ้น', Math.round((c.safe + top) / 20) * 10, ''], ['🔥 เสี่ยงมาก', top, 'warn']];
        return `${head}${lot}<div class="aucTimer">⏱ เหลือเวลา <b class="auccd" data-t="${c.until}"></b></div><div class="aucBots">${bots}<div class="aucBot me">${c.my ? '✉️' : '✍️'} <b>คุณ</b> <small>${c.my ? `ยื่นแล้ว ${money(c.my)} (แก้ได้)` : 'ยังไม่ได้ยื่น'}</small></div></div>
          <div class="rowf" style="margin-top:8px"><input id="aucAmt" type="number" min="10" step="10" inputmode="numeric" placeholder="ราคาที่จะเสนอ (LC)" value="${c.my || ''}">${B(c.my ? '✉️ แก้ซอง' : '✉️ ยื่นซอง', { fn: 'aucBid', st }, 'primary')}</div>
          <div class="grid3" style="margin-top:6px">${qv.map(([l, v, k]) => B(`${c.my === v ? '✓ ' : ''}${l}<br><small>${money(v)}</small>`, { t: 'act', st, a: 'bid', amt: v }, k, v > me.money)).join('')}</div>
          <div class="sub"><b>เสนอไม่เกิน ${money(c.safe)} = ไม่มีทางขาดทุน</b> เกินกว่านี้ยิ่งชนะง่าย แต่เริ่มเสี่ยงจ่ายแพงกว่าของจริง</div>
          <div class="sub">เงินสดที่มี ${money(me.money)} · กำไรวันนี้ ${money(me.aucP || 0)} / ${money(me.aucCap || 30000)}</div>${vend}`;
      }
      const rows = c.result.map(([n, b, mine], i) => `<div class="aucRes ${i === 0 ? 'win' : ''} ${mine ? 'me' : ''}">${i === 0 ? '🏆' : `${i + 1}.`} <b>${esc(mine ? 'คุณ' : n)}</b><span>${money(b)}</span>${b <= c.real ? '<i class="up">ต่ำกว่าจริง</i>' : '<i class="dn">เกินราคาจริง</i>'}</div>`).join('');
      const iWon = c.result[0]?.[2], verdict = c.pend ? (c.paid > c.real ? `<div class="aucVerdict bad">😬 ชนะ แต่จ่ายเกินราคาจริง <b>${money(c.paid)}</b> · ขายคืนจะขาดทุน ${money(c.paid - c.real)} · ลองรับของไปตั้งราคาขายเองที่แผงลอย</div>` : `<div class="aucVerdict good">🎉 คุณชนะ! จ่ายไป <b>${money(c.paid)}</b> · ขายคืนได้กำไร ${money(c.real - c.paid)}</div>`) + `<div class="grid2">${B(`💰 ขายคืนโรงประมูล<br><small>${money(c.real)} · ได้เงินทันที</small>`, { t: 'act', st, a: 'claim', how: 'cash' }, 'good')}${B('📦 รับของไปขายเอง<br><small>วางขายให้ผู้เล่นที่แผงลอย/ตลาด</small>', { t: 'act', st, a: 'claim', how: 'items' }, 'primary')}</div>` : c.took ? '<div class="aucVerdict good">📦 รับของเข้ากระเป๋าแล้ว · ไปวางขายที่แผงลอยหน้าน้ำพุได้เลย</div>' : iWon ? (c.net >= 0 ? `<div class="aucVerdict good">🎉 คุณชนะ! กำไร <b>${money(c.net)}</b></div>` : `<div class="aucVerdict bad">😵 ชนะแต่จ่ายแพงไป ขาดทุน <b>${money(-c.net)}</b></div>`) : `<div class="aucVerdict">${esc(c.win)} ได้ไป${c.my ? ' · คุณไม่ได้เสียเงิน' : ''}</div>`;
      return `${head}${lot}<div class="aucReal">💎 มูลค่าจริง <b>${money(c.real)}</b></div><div class="aucResList">${rows}</div>${verdict}${B(c.pend ? '🔨 ล็อตถัดไป (ขายคืนให้อัตโนมัติ · ⚡4)' : '🔨 ล็อตถัดไป (⚡4)', { t: 'act', st, a: 'auction' }, 'primary big')}${secretB}<div class="sub">💰 กำไรวันนี้ ${money(me.aucP || 0)} / ${money(me.aucCap || 30000)}</div>${vend}`;
    }
    case 'rider': return `<h2>🛵 ศูนย์ไรเดอร์ส่งอาหาร</h2><div class="sub">${hoursTxt('rider')} · เข้าทำงานแล้วได้มอเตอร์ไซค์ขับฟรี · รับออเดอร์ผ่านแอพในมือถือ 📱</div>${staffHint('rider')}${job('rider') ? `<div class="jobbox">🧡 <b>แย่งลูกค้า!</b> ไรเดอร์ส้มคู่แข่งจะโผล่มาแย่งลูกค้าเป็นพักๆ (จุดสีส้มบนมินิแมพ) วิ่งไปชนแล้วสู้กันแบบผลัดกันเลือกท่า ชนะได้ค่าส่ง+ทิป · ${me.rival ? `ตอนนี้ ${esc(me.rival.name)} อยู่ในเมือง!` : B('🔎 ออกตามหาไรเดอร์ส้ม', { t: 'rbseek' }, 'primary')}</div>` + riderJobs() : ''}`;
    case 'bakery': {   // 🧁 ร้านเบเกอรี่หวานใจ: bread and cakes, eat here or take away (can't be resold)
      const rows = Object.entries(G.items).filter(([, it]) => it.bake).map(([id, it]) => itemRow(id, `<div class="col2">${B(`กินเลย ${money(it.base)}`, { t: 'act', st, a: 'eat', item: id }, 'good', me.money < it.base)}${B('🥡 ใส่กล่อง', { t: 'act', st, a: 'buy', item: id, qty: 1 }, '', me.money < it.base)}</div>`, `${eatText(it.eat)} · มีในกระเป๋า ${me.inv[id] || 0}`)).join('');
      return `<h2>🧁 ร้านเบเกอรี่หวานใจ</h2><div class="sub">${hoursTxt('bakery')} · ขนมอบใหม่ทุกเช้า กินแล้ว<b>ความสุขเพิ่ม</b> · ใส่กล่องไว้กินทีหลังหรือฝากให้เพื่อนได้ (ขายคืนร้านไม่ได้)</div><div class="list rlist shopg">${rows}</div>`;
    }
    case 'restaurant': {
      const rows = Object.entries(G.items).filter(([, it]) => it.menu).map(([id, it]) => itemRow(id, `<div class="col2">${B(`กินเลย ${money(it.base)}`, { t: 'act', st, a: 'eat', item: id }, 'good')}${B('🥡 ใส่กระเป๋า', { t: 'act', st, a: 'buy', item: id, qty: 1 })}</div>`, `${eatText(it.eat)} · มีในกระเป๋า ${me.inv[id] || 0}`)).join('');
      const pick = job('rider') ? (() => { const n = (me.jobs || []).filter(j => j.mine && j.state === 'taken').length; return `<div class="jobbox">${B(n ? `🥡 รับอาหาร ${n} ออเดอร์` : 'ยังไม่มีออเดอร์ให้รับ', { t: 'act', st, a: 'pickup' }, 'primary big', !n)}</div>`; })() : '';
      return `<h2>🍜 ร้านอาหาร</h2><div class="sub">${hoursTxt('restaurant')} · <b>ซื้อตุนใส่กระเป๋า</b>ไว้กินทีหลังได้ (กดใช้ในกระเป๋า 🎒) · สั่งให้มาส่งได้ผ่านแอพในมือถือ 📱 · ของราคาถูกอาจทำให้🤢อาหารเป็นพิษ</div>${pick}<div class="list rlist shopg">${rows}</div>`;
    }
    case 'kitchen': {
      const cq = [1, 2, 3, 5].includes(p.cq) ? p.cq : 1;   // 🍳 how many plates to cook in one go
      if (!window.KB || performance.now() - (KB.at || 0) > 15000) { window.KB = { ...(window.KB || {}), at: performance.now() }; send({ t: 'act', st, a: 'board' }); }   // 📋 orders + ⭐ weekly board
      const ords = (KB.ord || []).filter(o => o.until > Date.now() + clockOff), ordIds = new Set(ords.map(o => o.rid));
      const rows = G.recipes.map(r => {
        const out = G.items[r.id], mx = Math.min(5, ...Object.entries(r.in).map(([i, q]) => Math.floor((me.inv[i] || 0) / q))), n = r.catch ? Math.max(1, Math.min(cq, mx)) : cq, ok = mx >= n;   /* x5 picked but stock for 1: buy the rest first (it quietly cooked 1, user 21 Dec) */
        const ing = Object.entries(r.in).map(([i, q]) => { const it = G.items[i], hv = me.inv[i] || 0, lack = hv < q * n; return `<span class="keepEmo" style="${lack ? 'color:#d94040' : 'color:#247a35'}">${it.icon}${esc(it.name)} ${hv}/${q * n}</span>`; }).join(' + ');
        const miss = Object.entries(r.in).map(([i, q]) => [i, Math.max(0, q * n - (me.inv[i] || 0))]).filter(x => x[1] > 0), mc = miss.reduce((t, [i, q]) => t + Math.ceil(G.items[i].base * 1.3) * q, 0);   // 🛒 one tap buys what's missing
        const btn = !ok && !r.catch && !me.cook ? B(`🛒 ซื้อที่ขาด ${money(mc)}`, { fn: 'kBuy', st, l: miss }, '', me.money < mc) : B(me.cook ? 'กำลังทำ...' : `🔥 ทำ x${n} ⚡${12 + 6 * (n - 1)}`, { t: 'act', st, a: 'cook', rid: r.id, qty: n }, ok && !me.cook ? 'good' : '', !ok || !!me.cook);
        const type = r.catch || ['grilled_fish', 'tomyum'].includes(r.id) ? 'seaDish' : ['milk_pudding', 'durian_sweet'].includes(r.id) ? 'sweetDish' : 'mainDish';
        return itemRow(r.id, btn, `${r.catch ? '🎣 ปลาต้องตกเอง · ' : ''}วัตถุดิบ: ${ing}<br>${cookSteps(r)} · ขาย ~${money(out.base)} · ค่าฝีมือ ${money(Math.max(72, 36 * (Object.keys(r.in).length + Object.values(r.ops || {}).reduce((t, o) => t + o.length, 0))))}${ordIds.has(r.id) ? ' · <b style="color:#c0392b">📋 มีออเดอร์</b>' : ''}`).replace('class="item', `class="item ${type}${ok && !me.cook ? ' readyDish' : ''}`);
      }).join('');
      const cqTabs = `<div class="tabs"><span>ทำทีละ</span>${[1, 2, 3, 5].map(k => B(`x${k}`, { fn: 'qtab', set: { cq: k } }, cq === k ? 'primary' : '')).join('')}</div>`;
      const ings = [...new Set(G.recipes.filter(r => !r.catch).flatMap(r => Object.keys(r.in)))].map(i => { const it = G.items[i], c = Math.ceil(it.base * 1.3); return itemRow(i, `<div class="col2">${B(`ซื้อ ${money(c)}`, { t: 'act', st, a: 'buy', item: i, qty: 1 }, '', me.money < c)}${B('x5', { t: 'act', st, a: 'buy', item: i, qty: 5 }, '', me.money < c * 5)}</div>`, `${esc(it.name)} · มีในกระเป๋า ${me.inv[i] || 0}`); }).join('');
      const kt = ['cook', 'buy', 'slice'].includes(p.kt) ? p.kt : 'cook';   // 🍳 one tab at a time (user-set 17 Dec: the kitchen was too busy)
      const kTabs = `<div class="tabs">${[['cook', '🍲 ทำอาหาร'], ['buy', '🛒 วัตถุดิบ'], ['slice', '🔪 หั่นผัก']].map(([k, l]) => B(l, { fn: 'qtab', set: { kt: k } }, kt === k ? 'primary' : '')).join('')}</div>`;
      const body = kt === 'buy' ? `<div class="sub">🎣 ปลา กุ้ง หมึก ปู ไม่มีขายที่ครัว ต้องตกเอง · ที่ตลาดกลางถูกกว่า (ที่นี่แพงกว่า 30%)</div><div class="list">${ings}</div>`
        : kt === 'slice' ? jgBox('slice', 'ผักผลไม้ลอยขึ้นมา ปาดนิ้วฟันให้ขาด ฟันทีเดียวหลายลูกได้คอมโบ ระวังระเบิด 💣')
        : `${job('chef') ? `<div class="jobbox">📋 <b>ออเดอร์ลูกค้า</b> · ทำเมนูนี้แล้วเสิร์ฟ ได้ค่าฝีมืออีกเท่า<br>${ords.length ? ords.map(o => `<span class="tag">${G.items[o.rid]?.icon || ''} ${esc(G.items[o.rid]?.name || '')} · ⏱ ${Math.max(1, Math.ceil((o.until - Date.now() - clockOff) / 60e3))} นาที</span>`).join(' ') : '<small>กำลังโหลด...</small>'}</div>` : '<div class="sub">👨‍🍳 อาชีพเชฟ: รับออเดอร์ลูกค้าได้ค่าฝีมือเพิ่ม + ลุ้นเชฟประจำสัปดาห์</div>'}
          <div class="sub">ของไม่ครบ กด 🛒 ซื้อที่ขาด · ⚠️ ไหม้แล้วไม่มีสำรอง = ออเดอร์ล้ม · ยิ่งเมนูยาก ค่าฝีมือยิ่งสูง</div>${cqTabs}<div class="list">${rows}</div>
          <details class="prefGroup"><summary>⭐ เชฟประจำสัปดาห์</summary> · เสิร์ฟไว ไม่ไหม้ = 3 ดาว · อันดับ 1 ได้ฉายา + 💎60 (2: 💎30 · 3: 💎15)<br>${(KB.top || []).map(([n, v], i) => `${i + 1}. ${esc(n)} ${v}⭐`).join(' · ') || '<small>ยังไม่มีใครได้ดาวสัปดาห์นี้</small>'}${job('chef') ? `<br><small>ของคุณ: ${KB.me || 0} ⭐</small>` : ''}</details>`;
      return `<h2>🍲 ครัวใหญ่</h2><div class="sub">${hoursTxt('kitchen')} · ใครก็มาทำได้ ${B('❓ วิธีเล่น', { fn: 'kHelp' }, 'spill')}</div>${kTabs}${body}`;
    }
    case 'hospital': {
      const dz = me.dz || [], price = dz.length ? 1500 + 500 * (dz.length - 1) : 800, waiting = (wd?.beds || []).filter(Boolean).length;
      const mine = dz.map(d => itemRowRaw(G.diseases[d].icon, G.diseases[d].name, `${G.diseases[d].sym.join(' · ')}<br>${G.diseases[d].self}`, '')).join('');
      const shift = job('doctor') ? `<div class="jobbox ok">🚨 หมอไม่ต้องเข้าเวรแล้ว · ไปที่ <b>ICU</b> (มุมขวาล่างของโรงพยาบาล) รับเคสฉุกเฉิน แล้วลงมือรักษาในห้องจริง ได้ค่ารักษาทุกเคส</div>${B('📍 ไป ICU', { fn: 'guide', key: 'icu' }, 'good')}` : '';
      const section = p.care || 'care';
      const labels = window.LT_LANG === 'en' ? ['Treatment','Pharmacy','Medical jobs'] : ['รักษา','ซื้อยา','งานแพทย์'];
      const nav = ['care','meds','jobs'].map((care, i) => B(labels[i], { fn:'qtab', set:{ care } }, section === care ? 'primary' : '')).join('');
      const header = `<h2>🏥 โรงพยาบาล</h2><div class="tabs">${nav}</div>`;
      if (section === 'jobs') return header + shift + (job('doctor') ? '<div class="sub">🩺 เดินไปที่เตียงที่มีคนไข้ (ทั้งผู้เล่นและชาวเมือง) แล้ววินิจฉัยจากอาการ</div>' : staffHint('doctor'));
      if (section === 'meds') return header + `<h3>💊 ร้านขายยา</h3><div class="sub">ซื้อยาให้ตรงกับอาการ แล้วกดใช้ในกระเป๋า 🎒 (ถูกกว่าให้พยาบาลรักษา)</div><div class="list rlist">${Object.entries(G.items).filter(([, it]) => it.pharmacy).map(([id, it]) => itemRow(id, B(`ซื้อ ${money(it.base)}`, { t: 'act', st, a: 'medbuy', item: id }, it.cures?.some(d => dz.includes(d)) ? 'good pulse' : '', me.money < it.base), `${it.cures ? `รักษา <b>${it.cures.map(d => G.diseases[d].icon + G.diseases[d].name).join(', ')}</b>${it.cures.some(d => dz.includes(d)) ? ' ✅ ตรงอาการคุณ' : ''} · ` : ''}${eatText(it.eat)} · มีในกระเป๋า ${me.inv[id] || 0}`)).join('')}</div>`;
      return header + `<div class="sub">เปิด 24 ชม. · สุขภาพ ${Math.floor(me.health)}/${me.hCap || 100} · <b>ถูกกว่า:</b> นอนที่ <b>เตียงคนไข้</b> รอหมอรักษา (~300 LC) · ตอนนี้มีคนไข้ ${waiting} เตียง</div>
        ${mine ? `<div class="list">${mine}</div>` : '<div class="sub">✅ ตอนนี้คุณไม่ได้ป่วย</div>'}
        ${B(`💉 ให้พยาบาล NPC รักษาทันที ${money(price)}${dz.length ? ' (หายทุกโรค)' : ' (❤️ +40)'}`, { t: 'act', st, a: 'heal' }, 'big')}`;
    }
    case 'bed': {
      const s = STN(st), b = wd?.beds?.[s.idx];
      if (job('doctor') && b && b[1] !== myId) {
        const [name, , sym, hp, n, npc, dn] = b;
        const deal = b[7];
        if (!npc && !dn && !(deal && deal[0] === myId)) return `<h2>🛏️ ${esc(name)} · ❤️${hp}</h2><div class="sub">🤝 ตกลงค่ารักษากับคนไข้ก่อน คนไข้ต้องกดตกลง แล้วจึงเริ่มตรวจได้${deal ? ` · (ตกลงกับหมอคนอื่นไว้ ${money(deal[1])})` : ''}</div>
          <div class="rowf" style="margin-top:8px">ค่ารักษา/ครั้ง <input id="dfIn" type="number" value="300" min="0" max="1000" style="width:90px"> ${B('🤝 เสนอค่ารักษา', { fn: 'docfee', to: b[1] }, 'good')}</div>`;
        if (dn) return `<h2>🚨 ${esc(name)} หมดสติ!</h2><div class="sub">ต้องช่วยให้ฟื้นก่อน แล้วค่อยวินิจฉัยโรค</div>${B('💓 ปั๊มหัวใจ / ช่วยให้ฟื้น (⚡8)', { t: 'act', st, a: 'revive' }, 'primary big pulse')}`;
        if (n) {   // 🩺 examine first (the server times it): the symptoms and the treatments show when the exam is done
          if (!EXAM || EXAM.bed !== s.idx || EXAM.pid !== b[1] || EXAM.n !== n) { if (!EXAM || EXAM.sent + 1500 < performance.now() || EXAM.bed !== s.idx || EXAM.pid !== b[1]) { EXAM = { bed: s.idx, pid: b[1], n, sent: performance.now(), ready: 0 }; send({ t: 'act', st, a: 'exam' }); } }
          const left = EXAM.ready ? Math.ceil((EXAM.ready - Date.now() - clockOff) / 1000) : 3;
          if (left > 0) { clearTimeout(EXAM.tm); EXAM.tm = setTimeout(() => refreshPanel(), 400);
            return `<h2>🛏️ ${esc(name)}${npc ? ' <span class="tag">ชาวเมือง</span>' : ''} · ❤️${hp}</h2><div class="jobbox" style="text-align:center">🩺 <b>กำลังตรวจอาการ...</b> ${left} วิ<br><small>ฟังชีพจร วัดไข้ ดูอาการ (ยืนอยู่ข้างเตียงนะ)</small></div>`; }
        }
        const opts = n ? Object.entries(G.treatments).map(([k, tr]) => B(`${tr.icon} ${tr.name}`, { t: 'act', st, a: 'treat', tx: k }, 'good')).join('') : B('🩺 ตรวจร่างกาย + ให้ยาบำรุง', { t: 'act', st, a: 'treat', tx: 'checkup' }, 'good');
        return `<h2>🛏️ ${esc(name)}${npc ? ' <span class="tag">ชาวเมือง</span>' : ''} · ❤️${hp}</h2>
          <div class="item" style="display:block;font-size:13px"><b>อาการ:</b> ${sym.length ? sym.map(x => esc(x)).join(' · ') : 'ไม่มีอาการป่วย แค่อ่อนแรง'}${n > 1 ? ` <i>(ป่วย ${n} โรค รักษาทีละโรค)</i>` : ''}</div>
          ${n ? '<div class="sub" style="margin:4px 0 0">เลือกการรักษาที่ตรงกับอาการ (⚡8) ถูก = ได้ค่ารักษา · ผิด = คนไข้สุขภาพลด · ⚠️ คนไข้อาจบ่นอาการที่ไม่เกี่ยวกับโรคมา 1 อย่าง</div>' : ''}<div class="treat">${opts}</div>`;
      }
      if (b && b[1] === myId) return `<h2>🛏️ คุณนอนรอหมออยู่</h2><div class="sub">หมอออนไลน์จะได้รับแจ้งเตือน · เดินออกเพื่อลุกจากเตียง</div>${(me.dz || []).map(d => itemRowRaw(G.diseases[d].icon, G.diseases[d].name, G.diseases[d].sym.join(' · '), '')).join('')}`;
      if (b) return `<h2>🛏️ เตียงนี้มีคนไข้แล้ว</h2><div class="sub">${esc(b[0])} นอนรอหมออยู่</div>`;
      return `<h2>🛏️ เตียงคนไข้</h2><div class="sub">นอนรอให้หมอผู้เล่นมาวินิจฉัยและรักษา (ถูกกว่าเคาน์เตอร์มาก)</div>${B('🛏️ นอนรอหมอ', { t: 'act', st, a: 'lie' }, 'primary big')}`;
    }
    case 'haunt': return hgHtml(st);
    case 'hstair': {
      const s = STN(st), h = wd?.houses?.[s.idx], lv = h?.[8] || 0, to = s.down ? s.fl - 1 : s.fl + 1, mine = me.house === s.idx;
      if (s.down) return `<h2>🪜 ${esc(s.label)}</h2>${B(`⬇️ ลงไปชั้น ${to}`, { t: 'act', st, a: 'go' }, 'primary big')}${mine ? B('🛋️ จัดบ้าน', { fn: 'open', kind: 'homedeco' }) : ''}`;
      const built = to <= 1 + lv;
      return `<h2>🪜 ${esc(s.label)}</h2><div class="sub">บ้านหลังนี้มี ${1 + lv} ชั้น (สูงสุด ${G.shop.floors} ชั้น) · ชั้นใหม่เป็นห้องว่างขนาดเท่าชั้นล่าง จัดวางเฟอร์นิเจอร์ได้ตามใจ</div>
        ${built ? B(`⬆️ ขึ้นไปชั้น ${to}`, { t: 'act', st, a: 'go' }, 'primary big') : mine ? mhGrow(p) : `<div class="sub">🔒 ยังไม่มีชั้น ${to}</div>`}
        ${mine ? B('🛋️ จัดบ้าน', { fn: 'open', kind: 'homedeco' }) : ''}`;
    }
    case 'yzone': {
      const s = STN(st), mine = me.house === s.idx;
      if (!mine) return '<h2>🔒 พื้นที่สวน</h2><div class="sub">เฉพาะเจ้าของบ้านเท่านั้นที่ขยายสวนได้</div>';
      return myHomeHtml({ z: s.z, ...p });   // 🏡 the same page as everywhere, with this part of the yard picked
    }
    case 'yfield': {
      const k = st.slice(3), h = wd?.houses?.[me.house];
      if (near?.house !== me.house || !h) return '<h2>🌱 แปลงผัก</h2><div class="sub">แปลงผักของเจ้าของบ้าน</div>';
      const pl = (h[10] || {})[k], slow = false;
      if (G.shop.furniture[fbase(k)]?.tile) {
        const bed = soilBedOf(h, k), cr = h[10] || {}, empty = bed.filter(o => !cr[o]).length, ripe = bed.filter(o => cr[o] && cr[o][1] <= Date.now() + clockOff).length, dry = bed.filter(o => cr[o] && cr[o][2] === 0 && cr[o][1] > Date.now() + clockOff).length;
        const haveOf = id => (me.inv?.['sd_' + id] || 0) + (me.fseed?.[id] || 0), npc = id => wd?.mk?.[id]?.npc || Math.round(G.items[id].base * .5);   // 🎁 free seeds + 🌱 packets in the bag
        const info = (id, c, have) => `โต ~${Math.round(c.grow * (slow ? 1.25 : 1) / 60 * 10) / 10} นาที · ช่องละ 1-2 หน่วย · ขายได้ ~${money(npc(id))}/หน่วย${have ? ` · มีเมล็ด ${have}` : ''}`;
        const seeds = Object.entries(G.crops).map(([id, c]) => [id, c, haveOf(id)]), mine = seeds.filter(q => q[2]).sort((x, y) => npc(y[0]) - npc(x[0])), none = seeds.filter(q => !q[2]);
        const rows = mine.map(([id, c, have]) => itemRow(id, `<div>${B(`1 ช่อง`, { t: 'yfarm', k, op: 'plant', crop: id }, '', !!pl)}${B(`ทั้งแปลง (${Math.min(have, empty)})`, { t: 'yfarm', k, op: 'plant', crop: id, all: 1 }, 'good', !empty)}</div>`, info(id, c, have))).join('');   // the seeds you have come first
        const crops = Object.entries(me.inv || {}).filter(([id, q]) => q > 0 && G.crops[id]), nCrop = crops.reduce((t, x) => t + x[1], 0);
        return `<h2>🟫 แปลงดิน ${bed.length} ช่อง</h2><div class="sub">ว่าง ${empty} · กำลังโต ${bed.length - empty - ripe} · สุกแล้ว ${ripe}${pl ? ` · ช่องนี้: ${G.items[pl[0]].icon} <span class="cd" data-t="${pl[1]}"></span>` : ''}</div>
          ${ripe ? B(`🧺 เก็บเกี่ยวทั้งแปลง (${ripe} ช่อง)`, { t: 'yfarm', k, op: 'harvest', all: 1 }, 'primary big') : ''}${dry ? B(me.inv?.wcan > 0 ? `🚿 รดน้ำทั้งแปลง (${dry} ช่อง) โตเร็วขึ้นเท่าตัว` : `🚿 แห้ง ${dry} ช่อง · ต้องมีบัวรดน้ำก่อน`, { t: 'yfarm', k, op: 'water', all: 1 }, 'good big', !(me.inv?.wcan > 0)) : ''}
          ${rows ? `<div class="secT">🌱 เมล็ดที่มี</div><div class="list">${rows}</div>` : `<div class="jobbox">🌱 ยังไม่มีเมล็ดในกระเป๋า</div>${B('📍 ไปซื้อที่ร้านต้นไม้', { fn: 'guide', key: 'plantshop' }, 'primary big')}`}
          ${nCrop ? `<div class="secT">💰 ผักในกระเป๋า ${nCrop} ชิ้น</div>${B(`📍 ไปขายที่ตลาดกลาง (ได้ราว ${money(crops.reduce((t, [id, q]) => t + npc(id) * q, 0))})`, { fn: 'guide', key: 'market' }, 'big')}` : ''}
          <div class="sub">💡 ผักที่ไม่ได้รดน้ำโตช้าลงครึ่งหนึ่ง · วาง💦 สปริงเกลอร์ (ร้านเฟอร์นิเจอร์ › สวน) ไว้กลางแปลงแล้วจะรดน้ำรอบตัวให้เองทุกครั้งที่ปลูก · ฝนตกก็รดให้ · ชาวเมืองขอผักบ่อย ให้ราคาดีกว่าตลาด</div>
          ${B(FARM_TAGS ? '🏷️ ซ่อนป้ายเวลาเหนือผัก' : '🏷️ แสดงป้ายเวลาเหนือผัก', { fn: 'farmTags' })}${none.length ? `<div class="secT">🌳 เมล็ดอื่น ซื้อได้ที่ร้านต้นไม้</div><div class="list">${none.map(([id, c]) => itemRow(id, '', info(id, c, 0))).join('')}</div>` : ''}`;
      }
      if (!pl) {
        const haveOf3 = id => (me.inv?.['sd_' + id] || 0) + (me.fseed?.[id] || 0) >= 3 ? 1 : 0;
        const rows = Object.entries(G.crops).sort((x, y) => haveOf3(y[0]) - haveOf3(x[0])).map(([id, c]) => itemRow(id, B('ปลูก (🌱3)', { t: 'yfarm', k, op: 'plant', crop: id }, '', (me.inv?.['sd_' + id] || 0) + (me.fseed?.[id] || 0) < 3), `โต ~${Math.round(c.grow * (slow ? 1.25 : 1) / 60 * 10) / 10} นาที · ได้ ${c.min}-${c.max} · ราคาตลาด ~${money(wd?.mk?.[id]?.ref || G.items[id].base)}`)).join('');
        return `<h2>🌱 แปลงผักในสวน</h2><div class="sub">เลือกพืชที่จะปลูก · ใช้ 3 เมล็ด (⚡5) · ซื้อเมล็ดที่ร้านต้นไม้ · เก็บแล้วขายที่ตลาดกลาง</div><div class="list">${rows}</div>`;
      }
      const it = G.items[pl[0]];
      return `<h2>${it.icon} ${esc(it.name)}</h2><div class="sub"><span class="cd" data-t="${pl[1]}"></span></div>${B('🧺 เก็บเกี่ยว (⚡6)', { t: 'yfarm', k, op: 'harvest' }, 'primary big')}`;
    }
    case 'hbox': {   // 📦 the home storage box: take things back into the bag
      const bx = Object.entries(me.box || {}).filter(([id, q]) => G.items[id] && q > 0), used = bx.reduce((s0, [, q]) => s0 + q, 0);
      const rows = bx.sort((a, b) => itemGrade(b[0]) - itemGrade(a[0]) || G.items[b[0]].base * b[1] - G.items[a[0]].base * a[1]).map(([id, q]) => itemRow(id, `<div class="col2">${B('หยิบ 1', { t: 'box', a: 'take', item: id, n: 1 })}${B(`หยิบหมด ${q}`, { t: 'box', a: 'take', item: id, n: q }, 'good')}</div>`, `ในกล่อง ${q}`).replace('class="item"', `class="item ig${itemGrade(id)}"`)).join('');
      return `<h2>📦 กล่องเก็บของ <small>${used}/500</small></h2><div class="sub">เก็บของจากกระเป๋า: เปิด 🎒 กระเป๋า เลือกของ แล้วกด 📦 ใส่กล่อง (ต้องอยู่ในบ้านตัวเอง)</div><div class="list">${rows || '<div class="sub">กล่องยังว่าง</div>'}</div>${B('🎒 กลับไปกระเป๋า', { fn: 'open', kind: 'bag' })}`;
    }
    case 'myhome': return myHomeHtml(p);
    case 'mhparty': return mhPartyHtml(p.d);
    case 'homedeco': {
      if (me.house < 0) return '<h2>🛋️ จัดบ้าน</h2><div class="sub">ต้องมีบ้านของตัวเองก่อน</div>';
      const h = wd?.houses?.[me.house]; if (!h) return '';
      const m0 = P.get(myId), rr = m0 && areaOf(m0.x, m0.y), inHome = rr && (rr.rk === 'house' || rr.yard) && rr.house === me.house;
      const cats = [['basic', '⭐ พื้นฐาน'], ['live', '🛋️ นั่งเล่น'], ['bed', '🛏️ นอน'], ['kitchen', '🍳 ครัว'], ['bath', '🛁 ห้องน้ำ'], ['deco', '🌿 ของแต่ง'], ['fun', '🎮 บันเทิง'], ['wall', '🧱 กั้นห้อง'], ['garden', '🌳 สวน'], ['style', '🟫 พื้น/ผนัง']];
      const own = [...new Set(['sbed', ...(me.furniture || []), ...(me.keep || [])])].filter(k => G.shop.furniture[fbase(k)]);
      const catOf = k => ({ starter: 'bed' })[G.shop.furniture[fbase(k)].cat] || G.shop.furniture[fbase(k)].cat || 'basic';   // the home's own bed (cat 'starter') shows under 🛏️ นอน
      const tab = cats.some(c => c[0] === p.dtab) ? p.dtab : (cats.find(c => own.some(k => catOf(k) === c[0]))?.[0] || 'basic');
      const tabs = `<div class="tabs ftabs">${cats.map(([k, l]) => { const n = k === 'style' ? 0 : own.filter(o => catOf(o) === k).length; return B(l + (n ? ` <i class="tcnt">${n}</i>` : ''), { fn: 'qtab', set: { dtab: k } }, tab === k ? 'primary' : ''); }).join('')}</div>`;
      const head = `<h2>🛋️ จัดบ้าน</h2><div class="sub">${inHome ? 'แตะการ์ด → แตะพื้น → กด ✓' : '⚠️ เข้าไปในบ้านหรือสวนของคุณก่อน แล้วค่อยจัดวาง'} · พลังงานไม่ลดตอนจัด</div>
        <div class="tabs">${B('🛋️ จัดบ้าน', { fn: 'open', kind: 'homedeco' }, 'primary')}${B('🏗️ ขยายบ้าน', { fn: 'open', kind: 'myhome' })}</div>${B('✋ แตะของในห้องเพื่อย้าย', { fn: 'decoPick' }, 'primary big', !inHome)}${tabs}`;
      if (tab === 'style') {
        const fl = rr?.rk === 'house' ? rr.floor || 1 : 1, cur = houseStyle({ house: me.house, floor: fl });
        const sec = (isF, ids, defs) => ids.map(id => { const d = defs[id], on = cur[isF ? 0 : 1] === id;
          return `<div class="look fcard ${on ? 'on' : ''}">${styleThumb(isF, id)}<small>${esc(d.name)}</small>${on ? '<span class="tag">ใช้อยู่ ✓</span>' : B('ใช้กับชั้นนี้', { t: 'hstyle', fl, [isF ? 'floor' : 'wall']: id }, 'good', rr?.rk !== 'house' || rr.house !== me.house)}</div>`; }).join('');
        const fIds = Object.keys(G.shop.hfloors).filter(id => !G.shop.hfloors[id].price || (me.hfl || []).includes(id)), wIds = Object.keys(G.shop.hwalls).filter(id => !G.shop.hwalls[id].price || (me.hwl || []).includes(id));
        return head + `<div class="sub">${rr?.rk === 'house' && rr.house === me.house ? `กำลังแต่ง <b>ชั้น ${fl}</b> (ไปชั้นอื่นแล้วเปิดเมนูนี้ เพื่อแต่งชั้นนั้น)` : '⚠️ เข้าไปในบ้านก่อน แล้วเลือกพื้น/ผนังให้ชั้นที่ยืนอยู่'} · ซื้อแบบใหม่ได้ที่ร้านเฟอร์นิเจอร์ แท็บ 🟫 พื้น / 🎨 ผนัง</div>
          <div class="secT">🟫 พื้น (${fIds.length})</div><div class="looks rshop cmp">${sec(true, fIds, G.shop.hfloors)}</div><div class="secT">🎨 ผนัง (${wIds.length})</div><div class="looks rshop cmp">${sec(false, wIds, G.shop.hwalls)}</div>`;
      }
      // the same piece bought several times shows once, with how many you have and how many are still in storage
      const groups = new Map(); for (const k of own) if (catOf(k) === tab) { const b = fbase(k); (groups.get(b) || groups.set(b, []).get(b)).push(k); }
      const cards = [...groups].sort(([x], [y]) => furnGrade(G.shop.furniture[y] || {}) - furnGrade(G.shop.furniture[x] || {})).map(([b, ks]) => {
        const f = G.shop.furniture[b], g = furnGrade(f || {}), placed = ks.filter(k => furnPos(h, k)), store = ks.filter(k => !furnPos(h, k)), n = ks.length;
        const where = !store.length ? (n > 1 ? `วางครบ ${n} ชิ้น` : placed[0] && furnPos(h, placed[0])[0] === 9 ? 'วางในสวน' : `วางที่ชั้น ${furnPos(h, placed[0])[0]}`) : placed.length ? `วาง ${placed.length} · คลัง ${store.length}` : 'อยู่ในคลัง';
        let btns;
        if (f.tile) btns = B('🟫 วาง', { fn: 'place', k: nextSoil() || store[0] || ks[0] }, 'good', !store.length || !inHome) + (placed.length ? B('📦 เก็บหมด', { fn: 'soilStore' }) : '');
        else btns = (store.length ? B('📍 วาง', { fn: 'place', k: store[0] }, 'good', !inHome) : n === 1 ? B('✋ ย้าย', { fn: 'place', k: ks[0] }, 'good', !inHome) : '')
          + (placed.length ? B('📦 เก็บ', { t: 'hplace', k: placed[placed.length - 1], store: 1 }) : '')
          + (f.multi && store.length ? B('♻️', { t: 'hplace', k: store[store.length - 1], del: 1 }) : '');
        const selK = f.tile ? (nextSoil() || store[0] || ks[0]) : store[0] || (n === 1 ? ks[0] : '');
        return `<div class="look fcard dcard graded gr${g} ${store.length ? '' : 'on'}"${selK && inHome ? ` data-sel="${esc(selK)}"` : ''}><canvas data-spr="${furnSpr(ks[0])}" data-tryfurn="${ks[0]}" width="96" height="80"></canvas>${n > 1 ? `<b class="dcnt">x${n}</b>` : ''}<small><i class="ci">${f.icon} </i>${esc(f.name)}</small><span class="rtag r${g}">${FGRADE[g]}</span><em>${where}</em><div class="col2">${btns}</div></div>`;
      }).join('');
      return head + `<div class="looks rshop cmp">${cards || '<div class="sub">หมวดนี้ยังไม่มีของ ซื้อได้ที่ 🛋️ ร้านเฟอร์นิเจอร์ในเมือง</div>'}</div>`;
    }
    case 'condo': {   // 🏢 the lobby counter: rent a room by the week, pick its style
      const c = me.condo, ok = c && c.until > Date.now() + clockOff, d = ok ? Math.ceil((c.until - Date.now() - clockOff) / 864e5) : 0;
      const STY = [['min', '🤍 มินิมอลไม้ขาว'], ['pink', '🎀 พาสเทลชมพู'], ['loft', '🖤 ลอฟต์อินดัสเทรียล'], ['thai', '🪷 ไทยโมเดิร์น']];
      const rent = [1, 2, 4].map(w => B(`${ok ? 'ต่อ' : 'เช่า'} ${w} สัปดาห์ · ${money(2000 * w)}`, { t: 'act', st, a: 'rent', w }, w === 1 && !ok ? 'primary' : '', ok && d + w * 7 > 28)).join('');
      return `<h2>🏢 คอนโด Life Condo</h2><div class="sub">ห้องสตูดิโอพร้อมอยู่ วิวเมือง มีครัว เตียง ระเบียง · นอนพักได้พลังงาน +50⚡ (ทุก 2 นาที) · ไม่ต้องซื้อบ้าน</div>
        ${c ? `<div class="npItem">🔑 ห้อง <b>${esc(c.no)}</b> · ${ok ? `เหลือสัญญา <b>${d} วัน</b>` : '<b style="color:#e05555">สัญญาหมดแล้ว</b>'}</div>` : ''}
        <div class="secT">📝 สัญญาเช่า (สัปดาห์ละ ${money(2000)} · ล่วงหน้าได้สูงสุด 28 วัน)</div><div class="grid2">${rent}</div>
        ${c ? `<div class="secT">🛋️ สไตล์ห้อง (เปลี่ยนได้ฟรี)</div><div class="grid2">${STY.map(([k, n]) => B(n + (c.style === k ? ' ✓' : ''), { t: 'act', st, a: 'style', s: k }, c.style === k ? 'good' : '')).join('')}</div>` : ''}
        <div class="sub" style="margin-top:8px">ขึ้นห้องได้ที่ 🛗 ลิฟต์ด้านขวา</div>`;
    }
    case 'celev': {
      const c = me.condo, ok = c && c.until > Date.now() + clockOff;
      return `<h2>🛗 ลิฟต์ขึ้นห้องพัก</h2>${ok ? `<div class="sub">ห้อง ${esc(c.no)} ของคุณ</div>${B(`⬆️ ขึ้นห้อง ${esc(c.no)}`, { t: 'act', st, a: 'up' }, 'primary big')}` : `<div class="sub">${c ? 'สัญญาเช่าหมดแล้ว ต่อสัญญาที่เคาน์เตอร์นิติบุคคล' : 'ลิฟต์ใช้ได้เฉพาะผู้เช่า · เช่าห้องได้ที่เคาน์เตอร์นิติบุคคลทางซ้าย'}</div>`}`;
    }
    case 'cbed': {
      const s = STN(st), u = wd?.condo?.[s.idx], mine = u && u[0] === me.name;
      return mine ? `<h2>🛏️ เตียงนอน · ห้อง ${esc(u[2])}</h2><div class="sub">นอนแล้วได้พลังงาน หายง่วง หายอ่อนเพลีย (ทุก 2 นาที)</div>${B('😴 นอนพัก (+50⚡)', { t: 'act', st, a: 'sleep' }, 'primary big')}` : '<h2>🛏️ เตียงนอน</h2><div class="sub">นอนได้เฉพาะคนเช่าห้องนี้</div>';
    }
    case 'hbed': {
      const s = STN(st), h = wd?.houses?.[s.idx], own = me.house === s.idx && !(h && h[5]), rent = me.rent && me.rent.idx === s.idx;
      return own || rent ? `<h2>🛏️ เตียงนอน</h2><div class="sub">นอนแล้วได้พลังงาน หายง่วง หายอ่อนเพลีย (ทุก 2 นาที)</div>${B(`😴 นอนพัก (+${50 + (own ? me.comfort * 2 : 0)}⚡)`, { t: 'act', st, a: 'sleep' }, 'primary big')}` : '<h2>🛏️ เตียงนอน</h2><div class="sub">นอนได้เฉพาะเจ้าของบ้านหรือผู้เช่า</div>';
    }
    case 'shadow': return shadowPanel();
    case 'caseend': return caseEndHtml(p.d);
    case 'detcase': return detPanel();
    case 'utbook': case 'cem': return utPanel();
    case 'library': {
      return `<h2>📚 หอสมุดเมือง</h2>${tomeBoard()}<div class="sub">${hoursTxt('library')} · เงียบๆ หน่อยนะ มีคนอ่านหนังสืออยู่</div>
        <div class="jobbox">📖 <b>ยืมหนังสืออ่าน</b> นั่งอ่านเงียบๆ ช่วยให้ใจสงบ (สุข +6 · อ่านได้ทุก 10 นาที)<br>${B('📖 อ่านหนังสือ', { t: 'act', st, a: 'read' }, 'primary big')}</div>
        <div class="jobbox">🕵️ <b>สำนักงานนักสืบ</b> อยู่มุมขวาของหอสมุด · คุยกับ<b>ผู้กองเดช</b>เพื่อสมัครเป็นนักสืบเอกชนหรือรับคดี</div>
        <div class="sub">🪑 มุมอ่านหนังสือด้านล่าง: นั่งพักที่โซฟาหรืออาร์มแชร์ได้</div>`;
    }
    case 'school': {   // 🎓 every class = job EXP; no job needs a diploma any more
      const L = G.licenses, job0 = me.career === 'none', xp = l => `${l.xp?.[0] ? `คาบละ <b>+${l.xp[0]} EXP</b> · ` : ''}จบแล้วได้ <b>+${l.xp?.[1] || 0} EXP</b>`;
      const lock = l => l.need && !lic(l.need) ? ` · <span style="color:var(--bad)">ต้องจบ${L[l.need].name}ก่อน</span>` : '', done = l => itemRowRaw(l.icon, l.name, 'เรียนจบแล้ว ✓', '<span class="tag">จบแล้ว</span>');
      const course = id => {
        const l = L[id]; if (lic(id)) return done(l);
        if (me.enrolled === id) return itemRowRaw('📖', `${l.name} (เรียนแล้ว ${me.classes}/${l.classes} คาบ)`, `<div class="qbar"><i style="width:${(me.classes + (me.study || 0)) / l.classes * 100}%"></i></div>นั่งที่ <b>📖 โต๊ะเรียน</b> ครบ 1 ชั่วโมงในเกม = 1 คาบ · ${xp(l)}`, me.desk >= 0 ? '<span class="tag">กำลังเรียน</span>' : '');
        return itemRowRaw(l.icon, l.name, `เรียน ${l.classes} คาบ · ${xp(l)}${lock(l)}`, B(`ลงทะเบียน ${money(l.price)}`, { t: 'act', st, a: 'enroll', lic: id }, 'good', !!lock(l) || !!me.enrolled));
      };
      const once = (id, note, b) => lic(id) ? done(L[id]) : itemRowRaw(L[id].icon, L[id].name, `${note} · ${xp(L[id])}${lock(L[id])}`, b(L[id]));
      return `<h2>🎓 มหาวิทยาลัย</h2><div class="sub">${hoursTxt('school')} · ลงทะเบียนที่นี่ แล้ว<b>นั่งเรียนที่โต๊ะเรียน</b> · 🪪 ใบขับขี่สอบที่โชว์รูมรถ</div>
        <div class="jobbox">⭐ <b>เรียนแล้วเลเวลอาชีพขึ้นไวกว่าทำงานอย่างเดียว</b><div class="sub">${job0 ? `ยังไม่มีงานก็เรียนได้ EXP จะเก็บไว้ให้จนวันที่ได้งาน${me.uniX ? ` (เก็บไว้แล้ว <b>${me.uniX}</b>)` : ''}` : `EXP เข้าอาชีพที่ทำอยู่: ${G.careers[me.career].icon} <b>${G.careers[me.career].name}</b>`}</div>${me.uniOwed ? B(`🎁 รับ EXP จากวุฒิที่เรียนไว้แล้ว +${me.uniOwed}`, { t: 'act', st, a: 'claim' }, 'primary big', job0) : ''}</div>
        ${me.career === 'teacher' ? teachBox(st) : ''}
        <div class="list">${course('hs')}${course('degree')}${course('polAcad')}${once('policeExam', 'ตอบ 3 ข้อ ต้องถูกทุกข้อ', l => B(`📝 สอบ ${money(l.price)}`, { t: 'act', st, a: 'ptest' }, 'good', !!lock(l)))}${once('medicine', 'ได้ทันที ไม่ต้องนั่งเรียน', l => B(money(l.price), { t: 'act', st, a: 'learn', lic: 'medicine' }, 'good', !!lock(l) || me.money < l.price))}</div>`;
    }
    case 'pets': case 'petshop': {
      const shopMode = p.kind === 'petshop', have = me.pets || [], ids = Object.keys(G.pets).filter(id => (!G.pets[id].until || !shopMode && (me.pets || []).includes(id)) && (!G.pets[id].adm || (me.pets || []).includes(id))).sort((a, b) => shopMode * (have.includes(a) - have.includes(b)) || !!G.pets[a].gem - !!G.pets[b].gem || (G.pets[a].gem || G.pets[a].price) - (G.pets[b].gem || G.pets[b].price));   // 💎 aura pets last
      const card = id => { const pt = G.pets[id], own = have.includes(id), on = me.pet === id;
        const btn = own ? (!shopMode || on) ? B(on ? '📦 เก็บเข้า' : '🐾 เรียกออกมา', { t: 'pet.call', id: on ? '' : id }, on ? '' : 'good') : '<small>มีแล้ว ✓</small>' : pt.gem ? B(`💎${pt.gem}`, { t: 'act', st: p.st, a: 'buy', pet: id }, 'primary', !me.gemInf && (me.gems || 0) < pt.gem) : B(money(pt.price), { t: 'act', st: p.st, a: 'buy', pet: id }, 'good', me.money < pt.price);
        const nm = me.pnames?.[id], nameBtn = own && !shopMode ? favBtn('pet', id) + B(nm ? '✏️ เปลี่ยนชื่อ' : '✏️ ตั้งชื่อ', { fn: 'petName', id }) : B('👁️ ดูตัว', { fn: 'petPreview', id });
        const skR = pt.gem || pt.space ? 5 : (pt.rar || 1);
        const cLv = own ? Math.min(10, Math.floor((me.petBond?.[id]?.xp || 0) / 100) + 1) : 1;
        const cMul = 1 + (cLv - 1) * 0.055;
        const bPay = skR >= 5 ? 10 : skR === 4 ? 8 : skR === 3 ? 6 : skR === 2 ? 4 : 2;
        const bFish = skR >= 5 ? 15 : skR === 4 ? 10 : skR === 3 ? 8 : skR === 2 ? 6 : 3;
        const bDrop = skR >= 5 ? 20 : skR === 4 ? 15 : skR === 3 ? 12 : skR === 2 ? 6 : 2;
        const pPay = Math.min(20, Math.round(bPay * cMul)), pFish = Math.round(bFish * cMul), pDrop = Math.min(40, Math.round(bDrop * cMul));
        const skTxt = `${cLv >= 2 ? `${cLv >= 10 ? '👑 ' : '⭐ '}Lv.${cLv} · ` : ''}💰รายได้+${pPay}% · 🎣โชคปลา+${pFish}% · 🔨คราฟต์+${pDrop}%`;
        return `<div class="look fcard petcard graded gr${skR} ${on ? 'on' : ''}"><canvas class="pr${pt.rar}${pt.gem || pt.adm ? ' pgem' : ''}" data-pet="${id}" width="84" height="84"></canvas><small>${nm ? `<b>"${esc(nm)}"</b><br>` : ''}<i class="ci">${pt.icon} </i>${esc(pt.name)}</small>${nameBtn}<span class="rtag r${skR}">${G.fishRarity[skR]}</span><span class="tag" style="font-size:10px">${skTxt}</span><em>${esc(pt.desc)}</em>${pt.until && !own ? '<span class="tag">🎄 รุ่นจำกัด ถึง 31 ธ.ค.</span>' : ''}${btn}</div>`; };
      const pR = id => G.pets[id].gem || G.pets[id].space ? 5 : (G.pets[id].rar || 1), mine = favSort('pet', ids.filter(id => have.includes(id)).sort((a, b) => pR(b) - pR(a))), shop = ids.filter(id => !have.includes(id));
      const leashRow = shopMode ? itemRowRaw('🦮', 'สายจูงสัตว์เลี้ยง', 'ใส่ให้สัตว์เลี้ยงตัวไหนก็ได้ · ใส่/ถอดได้ในแอพ 🐾 สัตว์เลี้ยง', me.leash ? '<small>มีแล้ว ✓</small>' : B(money(me.leashPrice || 800), { t: 'act', st: p.st, a: 'leash' }, 'good', me.money < (me.leashPrice || 800)))
        : me.leash ? `<div class="setRow"><span><b>🦮 สายจูง</b><small>ใส่แล้วจะเห็นสายจูงจากมือคุณถึงสัตว์เลี้ยง</small></span>${B(me.leashOn ? 'ใส่อยู่ · ถอด' : 'ถอดอยู่ · ใส่', { t: 'pet.leash' }, me.leashOn ? 'good' : '')}</div>` : '<div class="sub">🦮 ซื้อสายจูงได้ที่ร้านสัตว์เลี้ยง</div>';
      if (shopMode) return `<h2>🐾 ${esc(STN(p.st)?.label || 'ร้านสัตว์เลี้ยง')}</h2>${leashRow}<div class="sub">${hoursTxt('petshop')} · รับเลี้ยงแล้วเรียกออกมาเดินตามได้ที่เมนู 🐾 สัตว์เลี้ยง · เลี้ยงได้ทีละ 1 ตัว · มี ${have.length}/${ids.length} ตัว</div>
        <div class="looks rshop cmp">${ids.filter(id => !have.includes(id)).map(card).join('') || '<div class="sub">มีครบทุกตัวแล้ว 🎉</div>'}</div>`;
      const pb = me.pet ? (me.petBond?.[me.pet] || { xp: 0, d: {} }) : null;
      const pLv = pb ? Math.min(10, Math.floor((pb.xp || 0) / 100) + 1) : 0;
      const pPct = pb ? (pLv >= 10 ? 100 : (pb.xp || 0) % 100) : 0;
      const dTodayP = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      const petCareBox = me.pet && G.pets[me.pet] ? `<div class="jobbox" style="margin:8px 0;background:linear-gradient(180deg,#fff7ed,#fff);border-color:#fb923c"><b>💖 ดูแลคู่หู: ${G.pets[me.pet].icon} ${esc(me.pnames?.[me.pet] || G.pets[me.pet].name)} · Lv.${pLv}/10</b><div class="sub" style="margin:2px 0 6px">โบนัสบัฟสัตว์เลี้ยงแรงขึ้น +${(pLv - 1) * 5}% · ความสนิท ${pLv >= 10 ? 'MAX 🏆' : `${pPct}/100`}</div><div class="wbar" style="margin-bottom:8px"><u style="width:${pPct}%"></u></div><div class="rowf" style="gap:5px;flex-wrap:wrap">${B(pb.d?.pat === dTodayP && !me.admin ? '🖐️ ลูบหัวแล้ว ✓' : '🖐️ ลูบหัว (+10 ฟรี)', { t: 'petcare', op: 'pat' }, pb.d?.pat === dTodayP && !me.admin ? '' : 'good', pb.d?.pat === dTodayP && !me.admin)}${B(pb.d?.feed === dTodayP && !me.admin ? '🍖 กินแล้ว ✓' : '🍖 อาหารโปรด (+25 · 300 LC)', { t: 'petcare', op: 'feed' }, pb.d?.feed === dTodayP && !me.admin ? '' : 'primary', pb.d?.feed === dTodayP && !me.admin)}${B(pb.d?.play === dTodayP && !me.admin ? '🎾 เล่นแล้ว ✓' : '🎾 วิ่งเล่น (+40 · 💎2)', { t: 'petcare', op: 'play' }, pb.d?.play === dTodayP && !me.admin ? '' : 'primary', pb.d?.play === dTodayP && !me.admin)}</div></div>` : '';
      return `<h2>🐾 สัตว์เลี้ยง</h2><div class="sub">${me.pet ? `ตอนนี้ ${G.pets[me.pet].icon} <b>${esc(G.pets[me.pet].name)}</b> เดินตามคุณอยู่ · แตะที่ตัวมันเพื่อเล่นด้วย` : 'เรียกสัตว์เลี้ยงออกมาเดินตามคุณได้ (รับเลี้ยงเพิ่มที่ร้านสัตว์เลี้ยง 🐾 ถนนเหนือ)'} · เลี้ยงได้ทีละ 1 ตัว</div>${petCareBox}
        ${mine.length ? leashRow : ''}
        ${mine.length ? `<div class="secT">💖 สัตว์เลี้ยงของฉัน (${mine.length})</div><div class="looks rshop">${mine.map(card).join('')}</div>` : ''}
        ${mine.length ? '' : '<div class="jobbox">ยังไม่มีสัตว์เลี้ยง · ไปรับเลี้ยงที่ร้านสัตว์เลี้ยง 🐾 (ถนนเหนือ) ได้เลย</div>'}`;
    }
    case 'bag': {
      const CATS = [['all', 'ทั้งหมด'], ['med', 'ยา'], ['raw', 'วัตถุดิบ'], ['food', 'ของกิน'], ['fish', 'ปลา'], ['use', 'ของใช้']];
      const catOf = id => { const it = G.items[id]; return it.pharmacy ? 'med' : it.kind === 'crop' ? 'raw' : it.kind === 'fish' ? 'fish' : it.eat && !it.egg ? 'food' : 'use'; };
      const ents = Object.entries(me.inv).filter(([id, q]) => G.items[id] && q > 0 && G.items[id].kind !== 'gear'), gcat = CATS.some(c => c[0] === p.gcat) ? p.gcat : 'all', gtab = p.gtab === 'wear' ? 'wear' : 'items';
      const gear = [...(me.rods || []).filter(k => G.rods?.[k]).map(k => 'rod:' + k), ...Object.entries(me.tools || {}).filter(([c, t]) => t > 0 && G.shop.tools[c]).map(([c]) => 'tool:' + c)];   // 🎣🛠️ rods + career tools sit in the bag as items
      const gInfo = g => { const [k, id] = g.split(':'); if (k === 'rod') return { icon: rodIco(id, 48), big: rodIco(id, 72), name: G.rods[id].name, n: me.rodEq === id ? '✋' : '' }; const d = G.shop.tools[id], t = me.tools[id]; return { icon: toolIco(id, t, 48), big: toolIco(id, t, 72), name: d.name, n: '★'.repeat(t), t, d }; };
      const ord = { med: 0, food: 1, raw: 2, fish: 3, use: 4 };
      const bq = (p.bq || '').trim().toLowerCase();
      const shown = ents.filter(([id]) => (gcat === 'all' || catOf(id) === gcat) && (!bq || (G.items[id]?.name || '').toLowerCase().includes(bq))).sort((a, b) => ord[catOf(a[0])] - ord[catOf(b[0])] || itemGrade(b[0]) - itemGrade(a[0]) || G.items[b[0]].base * b[1] - G.items[a[0]].base * a[1]);
      const ctabs = `<div class="tabs ftabs">${CATS.map(([k, l]) => { const n = k === 'all' ? ents.length : ents.filter(([id]) => catOf(id) === k).length; return B(l + (n ? ` <i class="tcnt">${n}</i>` : ''), { fn: 'qtab', set: { gcat: k } }, gcat === k ? 'primary' : ''); }).join('')}</div>`;
      const job = me.career !== 'none' && G.careers[me.career]?.where;
      const outfits = (me.outfits || []).length ? `<div class="looks rshop">${favSort('of', me.outfits).map(id => { const on = me.outfit === id, g = ofGrade(G.outfitDefs[id] || {}); return `<div class="look graded gr${g} ${on ? 'on' : ''}"><canvas data-of="${id}" width="72" height="96"></canvas><small>${esc(ofName(G.outfitDefs[id]) || id)}</small><span class="rtag r${g}">${RAR[g]}</span>${favBtn('of', id)}${B(on ? 'ถอด' : 'ใส่', { fn: 'look', set: { outfit: on ? '' : id } }, on ? '' : 'good')}</div>`; }).join('')}</div>` : '';
      if (gtab === 'items') {   // 🎒 a grid of slots (like a proper RPG bag): categories down the left, the picked item's card on the right
        const sort = ['cat', 'value', 'qty', 'name'].includes(p.gsort) ? p.gsort : 'cat';
        const list = [...shown].sort(sort === 'value' ? (a, b) => G.items[b[0]].base * b[1] - G.items[a[0]].base * a[1] : sort === 'qty' ? (a, b) => b[1] - a[1] : sort === 'name' ? (a, b) => G.items[a[0]].name.localeCompare(G.items[b[0]].name, 'th') : () => 0).sort(starFirst);
        const gl = [];   // 🛠️ tools/rods no longer sit in the bag: see ข้อมูลผู้เล่น → 🛠️ อุปกรณ์ (rods: fishing shop)
        const picked = list.some(([id]) => id === p.gsel) || gl.includes(p.gsel), sel = picked ? p.gsel : list[0]?.[0] || gl[0];   // 🎒 farm HUD: the detail card only pops up after a tap (user-set 12 Dec)
        const cats = `<div class="bagCats">${CATS.map(([k, l]) => { const n = (k === 'all' ? ents.length : ents.filter(([id]) => catOf(id) === k).length) , [ic, ...nm] = l.split(' ');
          return B(`<span>${ic}</span><small>${nm.join(' ')}</small>`, { fn: 'qtab', set: { gcat: k, gsel: '' } }, 'bcat' + (gcat === k ? ' on' : '')); }).join('')}</div>`;
        const slots = list.map(([id, q]) => { const it = G.items[id]; return B(`${itemIco(id, 44, 34)}<i>${q > 999 ? '999+' : q}</i>${STARS.has(id) ? '<b class="bstar">⭐</b>' : ''}${LOCKS.has(id) ? '<b class="block">🔒</b>' : ''}<s class="bnm">${esc(it.name)}</s>`, { fn: 'qtab', set: { gsel: id } }, `bslot r${itemGrade(id)}${picked && id === sel ? ' on' : ''}`); }).join('')
          + gl.map(g => { const o = gInfo(g); return B(`<b style="font-size:30px">${o.icon}</b><i>${o.n}</i><s class="bnm">${esc(o.name)}</s>`, { fn: 'qtab', set: { gsel: g } }, `bslot${picked && g === sel ? ' on' : ''}`); }).join('')
          + '<span class="bslot empty"></span>'.repeat((5 - (list.length + gl.length) % 5) % 5);
        const CATNM = { med: 'ยา', raw: 'วัตถุดิบ', food: 'ของกิน', fish: 'ปลา', use: 'ของใช้' };
        let det = '<div class="sub">เลือกของในช่องเพื่อดูรายละเอียด</div>';
        if (sel && gear.includes(sel)) { const o = gInfo(sel), rod = sel.startsWith('rod:') && G.rods[sel.slice(4)];
          det = `<div class="bdHead"><b style="font-size:56px">${o.big || o.icon}</b><div><b>${esc(o.name)}</b><small>${rod ? 'เบ็ดตกปลา' + (o.n ? ' · ถืออยู่' : '') : 'อุปกรณ์อาชีพ ' + '★'.repeat(o.t) + '☆'.repeat(3 - o.t)}</small></div></div>
            <div class="sub">${rod ? `${esc(rod.desc)} · กรอบเขียว ${Math.round((rod.bar || .25) * 100)}% · โชคปลาหายาก x${rod.luck} · ขยะ ${Math.round(rod.junk * 100)}%` : esc(o.d.fx[o.t - 1] || '')}</div>
            <div class="bdAct">${rod ? B(o.n ? 'ถืออยู่ ✓' : '🎣 ถือเบ็ดนี้', { t: 'rod', id: sel.slice(4) }, o.n ? 'primary big' : 'good big', !!o.n) : ''}</div>`; }
        else if (sel) { const it = G.items[sel], q = me.inv[sel];
          const act = it.egg ? B('🐣 เปิดไข่', { t: 'use', item: sel }, 'primary big') : it.eat ? B(`${it.kind === 'meal' || it.kind === 'crop' || it.kind === 'fish' ? 'กิน' : 'ใช้'}`, { t: 'use', item: sel }, 'primary big') : it.hold ? B(heldTool === sel ? '✋ เก็บเข้ากระเป๋า' : '✋ ถือ', { fn: 'holdTool', item: sel }, heldTool === sel ? 'big' : 'primary big') + (it.desc ? `<div class="sub">${esc(it.desc)}</div>` : '') : '';
          const hnow = heldTool === sel && !heldHead, onH = heldTool === sel && heldHead, holdB = it.hold || it.egg ? '' : B(hnow ? '✋ เก็บ' : '✋ ถือ', { fn: 'holdTool', item: sel }, hnow ? '' : 'good') + B(onH ? '🙌 เก็บ' : '🙌 ทูนหัว', { fn: 'holdTool', item: sel, head: 1 }, onH ? '' : 'good');   // 🙌 or carried on the head (arms raised)   // ✋ any item can be held in the hand (everyone sees it)
          const sellAt = it.kind === 'crop' ? ['market', 'ตลาดกลาง', wd?.mk?.[sel]?.npc || 0] : it.kind === 'fish' && !it.nosell ? ['fishclub', 'สมาคมประมง', wd?.mk?.[sel]?.farm || 0] : null;   // 💰 home-grown food and fish: where they sell
          det = `<div class="bdHead">${itemIco(sel, 84, 64)}<div><b>${esc(it.name)}</b>${rarTag(sel)}<small>${CATNM[catOf(sel)]} · มี ${q.toLocaleString()} ชิ้น</small></div></div>
            <div class="bdRows"><span>ราคากลาง</span><b>${money(it.base)} / ชิ้น</b><span>มูลค่ารวม</span><b>${money(it.base * q)}</b>${it.eat ? `<span>เมื่อกิน</span><b>${eatText(it.eat)}</b>` : ''}${it.buff ? `<span>บัพ 20 นาที</span><b>${buffTxt(sel)}</b>` : ''}${sellAt ? `<span>ขายได้ที่</span><b>${sellAt[1]} ~${money(sellAt[2])} / ชิ้น</b>` : ''}</div>
            ${it.desc ? `<div class="sub">${esc(it.desc)}</div>` : ''}${it.egg ? '<div class="sub">ฟักออกมาเป็นสัตว์เลี้ยงสุ่ม (ตัวที่ยังไม่มี)</div>' : ''}
            <div class="bdAct">${act}${holdB}${(me.furniture || []).includes('cr_box') && atMyHome() ? B('📦 ใส่กล่อง', { fn: 'boxPut', item: sel }) : ''}${B(STARS.has(sel) ? '★' : '☆', { fn: 'star', item: sel }, STARS.has(sel) ? 'favB on' : 'favB')}${B(LOCKS.has(sel) ? '🔓 ปลดล็อก' : '🔒 ล็อก', { fn: 'lock', item: sel }, LOCKS.has(sel) ? 'bdLocked' : '')}${B('🗑️ ทิ้ง', { fn: 'toss', item: sel }, 'bdDiscard', LOCKS.has(sel))}${sellAt ? B('📍 ไปขาย', { fn: 'guide', key: sellAt[0] }) : ''}</div>`; }
        const sorts = [['cat', 'หมวด'], ['value', 'มูลค่า'], ['qty', 'จำนวน'], ['name', 'ชื่อ']].map(([k, l]) => `<option value="${k}"${sort === k ? ' selected' : ''}>${l}</option>`).join('');
        const fu = (me.furniture || []).filter(k => k !== 'sbed' && G.shop.furniture[fbase(k)] && !G.shop.furniture[fbase(k)].field), fg = fu.filter(k => G.shop.furniture[fbase(k)].cat === 'garden').length;
        // home storage sits at the bottom of the category column, like a category of its own
        const hasBox = (me.furniture || []).includes('cr_box') && atMyHome(), boxBtn = hasBox ? B(`<span>📦</span><small>กล่อง</small><i>${Object.keys(me.box || {}).length || ''}</i>`, { fn: 'open', kind: 'hbox' }, 'bcat bhome') : '';
        const homeNote = boxBtn + (me.hown && fu.length ? B(`<span>🛋️</span><small>คลังบ้าน</small><i>${fu.length}</i>`, { fn: 'open', kind: 'homedeco', set: { dtab: fg ? 'garden' : 'basic' } }, 'bcat bhome') : '');
        setTimeout(() => { const g = document.querySelector('.bagSlots'), f = g?.querySelector('.bslot:not(.pfHide)'); if (f?.offsetHeight) g.style.maxHeight = (f.offsetHeight * 5 + 4 * 4 + 14) + 'px'; }, 0);   // the item grid shows 5 rows, scroll for more
        const eggNote = nbEggWaiting() ? (() => { const left = Math.max(0, nextThaiMidnight() - Date.now() - clockOff), h = Math.floor(left / 36e5), mm = Math.floor(left / 6e4) % 60; return `<div class="setRow nbEggRow"><span><b>ไข่รอฟัก</b><small>ฟักพรุ่งนี้ (อีก ${h}:${String(mm).padStart(2, '0')} ชม.) เข้าเกมพรุ่งนี้แล้วได้สัตว์เลี้ยงเลย</small></span>${nbImg(left < 3 * 36e5 ? 'egg_crack' : 'egg', 52)}</div>`; })() : '';
        return `<h2>🎒 กระเป๋า</h2><div class="bagCash"><b class="money" title="${money(me.money)}">${me.monInf ? '∞' : Math.round(me.money).toLocaleString('en-US')}</b><span class="bcG" data-m="${esc(JSON.stringify({ fn: 'open', kind: 'gems' }))}">${me.gemInf ? '∞' : (me.gems || 0).toLocaleString('en-US')}</span></div>${eggNote}
          <div class="bagG">${cats.replace(/<\/div>$/, homeNote + '</div>')}<div class="bagMain"><input id="bagSrch" placeholder="🔍 ค้นหาของในกระเป๋า..." value="${esc(p.bq || '')}" style="width:100%;box-sizing:border-box;margin-bottom:6px" ><div class="bagSlots">${slots || (panel.bq ? `<div class="bagEmpty">ไม่เจอของที่ค้นหา</div>` : `<div class="bagEmpty">🎒 กระเป๋ายังว่าง<br><small>ตกปลา ปลูกผัก หรือซื้อของในร้าน ของจะมาอยู่ตรงนี้</small></div>`)}</div><div class="bagBar"><select id="bagSort" aria-label="เรียง" title="เรียง">${sorts}</select></div></div><div class="bagDet${picked ? ' picked' : ''}">${picked ? B('✕', { fn: 'qtab', set: { gsel: '' } }, 'bdX') : ''}${det}</div></div>`;
      }
      return `<h2>👗 ตู้เสื้อผ้า</h2>
        <div class="secT">👕 ชุด</div>
        <div class="setRow"><span><b>ซ่อนชุดอาชีพ</b><small>${job ? `ใส่เสื้อผ้าของตัวเองแทนชุด${G.careers[me.career].name}` : 'ตอนนี้ยังไม่มีชุดอาชีพ'}</small></span>${B(me.hideJob ? 'ซ่อนอยู่' : 'แสดงอยู่', { fn: 'look', set: { hideJob: !me.hideJob } }, me.hideJob ? 'good' : '')}</div>${me.married ? `<div class="setRow"><span><b>ซ่อนฉายาคู่แต่งงาน</b><small>ไม่โชว์ "คู่ของ…" บนหัว (ยังแต่งงานอยู่เหมือนเดิม)</small></span>${B(me.hideSp ? 'ซ่อนอยู่' : 'แสดงอยู่', { fn: 'look', set: { hideSp: !me.hideSp } }, me.hideSp ? 'good' : '')}</div>` : ''}
        ${outfits || '<div class="sub">ชุดพิเศษ (รางวัล) จะมาอยู่ตรงนี้ เช่น 🎽 ชุดนักตกปลา (ตกปลาถึงเลเวลสูงสุด) · ชุดแฟชั่นจะมาเพิ่มในอนาคต</div>'}`;
    }
    case 'career': {
      const cur = G.careers[me.career];
      const rows = Object.entries(G.careers).filter(([id, c]) => id !== 'none' && (!c.secret || me.career === id)).map(([id, c]) => {
        const where = STN(c.where), stf = STAFF.find(x => x.career === id && !x.keeper);
        const miss = (c.need || []).filter(l => !lic(l)).map(l => G.licenses[l].name);
        if (p.licensedOnly && miss.length) return '';
        return itemRowRaw(c.icon, `${c.name}${me.career === id ? ' <span class="tag">ปัจจุบัน</span>' : ''}`, `สมัคร: คุยกับ <b>${esc(stf?.short || 'เจ้าหน้าที่')}</b> ที่${where?.label || '-'}${miss.length ? ` · <span style="color:var(--bad)">ต้องมี ${miss.join(', ')}</span>` : ''}<details class="jd"><summary>ดูรายละเอียด</summary>${c.desc}</details>`, B('🚶 เดินไปสมัคร', { fn: 'guide', key: stf ? stf.st : c.where }, 'good'));
      }).join('');
      const starter = `<div class="jobbox">💡 <b>เพิ่งเริ่มเล่น ยังไม่มีเงิน?</b> ไปซื้อเบ็ด ${money(G.fishing.rod)} กับน้าเล็กที่สมาคมประมง แล้ว<b>ตกปลาขาย</b> ทำได้ทุกคนทุกเวลาไม่ต้องสมัครงาน ${me.rod ? '' : B('🎣 ไปซื้อเบ็ด', { fn: 'guide', key: 'staff_fishing' }, 'good')}</div>`;
      return `<h2>💼 งานของฉัน</h2>
        <div class="jobbox ${me.career === 'none' ? '' : 'ok'}">${me.career === 'none' ? '🙂 ตอนนี้ยัง<b>ว่างงาน</b> — เดินเข้าไปสมัครงานในอาคารต่างๆ ได้เลย' : `${cur.icon} <b>${cur.name}</b> · Lv.${me.lv}${me.jx && me.career !== 'office' ? `<div class="sub">⭐ EXP ${(Math.floor(me.jx.cur * 10) / 10).toFixed(1)}/${me.jx.need} · ได้ EXP ${me.jx.gain}% ต่อครั้ง (เลเวลยิ่งสูงยิ่งได้น้อย) · รายได้จากงาน +${me.jx.pay}%${me.jx.tool ? ` · 🛠️ อุปกรณ์ +${me.jx.tool}%` : ''}${me.jx.pet ? ` · 🐾 สัตว์เลี้ยง +${me.jx.pet}%` : ''}</div>` : ''}`}${me.rank ? `<div class="sub">🎖️ ขั้น: <b>${me.rank.t}</b>${me.rank.sal ? ` · 💰 เงินเดือนฐาน ${money(me.rank.sal)}/วัน ${me.rank.paid ? '(รับแล้ววันนี้ ✔)' : '(ได้ตอนเริ่มทำงานครั้งแรกของวัน)'}` : ''}${me.rank.exam ? ' · <b class="tag">🎖️ พร้อมสอบเลื่อนขั้นแล้ว! คุยกับ NPC อาชีพ</b>' : ''}${(me.fans || 0) >= 3 ? ` · 😍 ลูกค้าประจำ ${me.fans} คน` : ''} · 📖 เนื้อเรื่อง ${me.arcEp || 0}/3${me.rank.next ? ` · ขั้นถัดไป <b>${me.rank.next.t}</b> ที่ Lv.${me.rank.next.L}${me.rank.next.sal ? ` (${money(me.rank.next.sal)}/วัน)` : ''}` : ' · ขั้นสูงสุดแล้ว'}</div>` : ''}
        ${me.jobWait > 0 ? `<div class="sub" style="color:var(--bad)">⏳ สมัครงานใหม่ได้ในอีก ${Math.ceil(me.jobWait / 60000)} นาที</div>` : ''}
        ${me.career !== 'none' ? B('📦 ลาออก', { fn: 'resignAsk' }, 'warn') : ''}</div>
        ${me.mis ? misBox() : ''}${ownRow()}${caseBook()}${starter}<div class="sub" style="margin-top:8px">⏳ เปลี่ยนงานแล้วต้องรอ 5 นาทีถึงจะสมัครงานใหม่ได้ · 🎣 ตกปลา ทำได้ทุกคน ไม่ต้องสมัคร</div><div class="secT">👤 สมัครงาน / เปลี่ยนอาชีพ</div><div class="sub">กด 🚶 แล้วตัวละครจะเดินไปหาเจ้าหน้าที่ให้เอง</div>${B(tr(p.licensedOnly ? 'ดูทุกอาชีพ' : 'เฉพาะงานที่มีใบอนุญาตครบ'), { fn: 'open', kind: 'career', set: { soc: p.soc, licensedOnly: !p.licensedOnly } })}<div class="list">${rows}</div>`;
    }
    case 'toolshop': return gearHtml(st, 'tool');
    case 'dealer': {
      const dl = G.licenses.driving, hasDL = (me.licenses || []).includes('driving');
      const drive = !hasDL ? itemRowRaw('🪪', 'สอบใบขับขี่', `ค่าสอบ ${money(dl.price)} · ตอบคำถามจราจร 3 ข้อ ต้องถูกทุกข้อ · ใช้ได้ตลอดชีพ`, B('📝 สอบ', { t: 'act', st, a: 'dtest' }, 'good'))
        : itemRowRaw('🪪', 'ใบขับขี่', 'ใช้ได้ตลอดชีพ ✓', '');
      const tab = ['car', 'gem', 'mount'].includes(p.vtab) ? p.vtab : 'moto', lic = (me.licenses || []).includes('driving'), mine = me.vehicles || [];
      const cards = Object.entries(G.shop.vehicles).filter(([k, v]) => (!v.hidden && (!v.admin || me.admin) && !v.until || (me.vehicles || []).includes(k)) && (tab === 'mount' ? !!v.mount : tab === 'gem' ? !!v.gem && !v.mount : v.kind === tab && !v.gem) && (!v.job || v.job === me.career)).sort((a, b) => (a[1].gem || a[1].price) - (b[1].gem || b[1].price)).map(([key, v]) => {
        const has = mine.includes(key), on = me.ride === key, need = v.license && !lic, cost = v.gem ? `💎${v.gem.toLocaleString()}` : money(v.price), afford = v.gem ? me.gemInf || (me.gems || 0) >= v.gem : me.money >= v.price;
        const btn = has ? `<div class="col2">${B(on ? '✓ ใช้อยู่' : `${v.icon} ขี่`, { t: 'ride', v: key, on: 1 }, on ? 'primary' : 'good', on)}${v.gem ? '' : B(`ขาย ${money(Math.round(v.price * .6))}`, { t: 'act', st, a: 'sell', v: key }, 'warn')}</div>` : v.locked ? B('🔒 เร็วๆ นี้', { t: 'act', st, a: 'buy', v: key }, '', true) : B(need ? '🪪 ต้องมีใบขับขี่' : cost, { t: 'act', st, a: 'buy', v: key }, need ? '' : v.gem ? 'primary' : 'good', need || !afford);
        return `<div class="look fcard vcard ${has ? 'on' : ''}">${VSHOP_F.has(key) ? `<img class="vfit vfront" src="assets/vshop/${key}.webp?v=1" data-trycar="${key}" alt="">` : `<canvas class="vfit" data-spr="w_${key}_s" data-trycar="${key}" width="150" height="80"></canvas>`}<small>${v.icon} ${esc(v.name)}</small><em>ความเร็ว ×${v.speed}${v.license ? '' : ' · ไม่ต้องมีใบขับขี่'}${v.job ? ' · เฉพาะตำรวจ' : ''}${v.aura ? ' · ✨ออร่า' : ''}${v.fly ? ' · บินข้ามทุกอย่าง' : ''}</em>${v.until && !has ? '<span class="tag">🎄 รุ่นจำกัด ถึง 31 ธ.ค.</span>' : ''}${btn}</div>`; }).join('');
      return `<h2>🚗 โชว์รูมรถ</h2><div class="sub">${hoursTxt('dealer')} · ขี่/ขับได้ทุกที่นอกอาคาร (เร็วกว่าวิ่ง ไม่เปลืองพลังงาน) · กดปุ่ม 🛵 มุมขวาล่างเพื่อขึ้น/ลงรถ · ขายคืนได้ 60%${lic ? '' : ' · <b>รถส่วนใหญ่ต้องมีใบขับขี่</b> สอบได้ที่นี่เลย'}</div>
        <div class="list" style="margin-bottom:8px">${drive}</div><div class="tabs">${B('🏍️ มอเตอร์ไซค์', { fn: 'qtab', set: { vtab: 'moto' } }, tab === 'moto' ? 'primary' : '')}${B('🚗 รถยนต์', { fn: 'qtab', set: { vtab: 'car' } }, tab === 'car' ? 'primary' : '')}${B('💎 รุ่นพิเศษ', { fn: 'qtab', set: { vtab: 'gem' } }, tab === 'gem' ? 'primary' : '')}${me.admin || Object.values(G.shop.vehicles).some(v => v.mount && !v.hidden) ? B('🪄 แฟชั่น', { fn: 'qtab', set: { vtab: 'mount' } }, tab === 'mount' ? 'primary' : '') : ''}</div>${tab === 'gem' ? `<div class="jobbox">💎 คุณมีเพชร <b>${me.gemInf ? '∞ (แอดมิน)' : (me.gems || 0).toLocaleString()}</b> · ได้เพชรจากเข้าเกมทุกวัน (+2, ครบสัปดาห์ +10, ครบ 30 วัน +50) ความสำเร็จ (+5–15 ตามความยาก) และทำเควสต์รายสัปดาห์ครบ (+20) · รุ่นพิเศษมีออร่าเรืองแสงตอนขับ ขายคืนไม่ได้</div>` : ''}<div class="looks rshop">${cards}</div>`;
    }
    case 'garage': {
      const pk0 = p.paint || (p.st === 'paintshop' && (me.ride || (me.vehicles || []).find(k => G.shop.vehicles[k])));   // 🎨 at the garage: paint opens for the car you came in
      const pk = (me.vehicles || []).includes(pk0) && G.shop.vehicles[pk0] && G.vpaint ? pk0 : '';
      const fav = favCar(), rows = (me.vehicles || []).filter(k => G.shop.vehicles[k]).map(k => { const v = G.shop.vehicles[k], on = me.ride === k;
        return `<div class="look fcard vcard ${on ? 'on' : ''}"><canvas data-spr="w_${k}_s" data-hue="${me.vpaint?.[k] || 0}" data-trycar="${k}" width="150" height="80"></canvas><small>${v.icon} ${esc(v.name)}</small>${B(on ? '🚶 ลงรถ' : `${v.icon} ขี่`, { t: 'ride', v: k, on: on ? 0 : 1 }, on ? '' : 'good')}${B('🎨 ทำสี', { fn: 'qtab', set: { paint: k } }, p.paint === k ? 'primary' : '')}${B(fav === k ? '📌 คันประจำ' : '📌 ตั้งเป็นคันประจำ', { fn: 'favCar', v: k }, fav === k ? 'primary' : '')}</div>`; }).join('');
      return `<h2>🔑 รถของฉัน</h2><div class="sub">เลือกคันที่จะขี่ · 📌 คันประจำ = กดปุ่ม 🛵 แล้วขึ้นคันนี้เลย (กดค้างปุ่ม 🛵 เพื่อเปิดหน้านี้) · ซื้อเพิ่มที่ 🚗 โชว์รูมรถ</div>${pk ? `<div class="jobbox">🎨 อู่ช่างเปี๊ยก · ทำสี ${esc(G.shop.vehicles[pk].name)} ครั้งละ ${money(G.vpaint.cost)} · แตะรูปเพื่อดูตัวอย่างก่อน · ทุกคนเห็นสีใหม่บนถนน<div class="looks">${G.vpaint.hues.map(h => { const cur = (me.vpaint?.[pk] || 0) === h; return `<div class="look fcard ${cur ? 'on' : ''}"><canvas data-spr="w_${pk}_s" data-hue="${h}" data-trycar="${pk}" width="90" height="50"></canvas><small>${h ? '' : 'สีเดิม'}</small>${cur ? '<span class="tag">ใช้อยู่ ✓</span>' : B('🎨 ทำสีนี้', { t: 'vpaint', v: pk, h }, 'good', me.money < G.vpaint.cost)}</div>`; }).join('')}</div></div>` : ''}<div class="looks rshop">${rows || '<div class="sub">ยังไม่มีรถ</div>'}</div>`;
    }
    case 'bank': {
      const bk = G.shop.bank, btab = p.btab || 'acct';
      const tabs = `<div class="tabs">${B('💰 บัญชี', { fn: 'qtab', set: { btab: 'acct' } }, btab === 'acct' ? 'primary' : '')}${B('📈 ตลาดการ์ด', { fn: 'qtab', set: { btab: 'stock' } }, btab === 'stock' ? 'primary' : '')}</div>`;
      if (btab === 'stock') return `<h2>🏦 ธนาคาร · ตลาดการ์ด</h2>${tabs}${stockPanel(p, st)}`;
      return `<h2>🏦 ธนาคาร</h2>${tabs}<div class="sub">${hoursTxt('bank')} · ดอกเบี้ยเงินฝาก <b>${+(bk.rate * 100).toFixed(2)}% ต่อวันเกม</b> (${Math.round(G.dayMs / 60000)} นาทีจริง · บนยอดไม่เกิน ${money(bk.cap)})</div>
        <div class="grid2"><div class="item"><div class="nm">💵 เงินสด<small><b style="color:var(--acc);font-size:16px">${money(me.money)}</b></small></div></div><div class="item"><div class="nm">🏦 เงินฝาก<small><b style="color:var(--ok);font-size:16px">${money(me.bank)}</b></small></div></div></div>
        <div class="rowf" style="margin-top:10px"><input id="bankAmt" type="number" min="1" value="1000" inputmode="numeric"></div>
        <div class="grid2" style="margin-top:8px">${B('⬇️ ฝาก', { fn: 'bank', st, op: 'deposit' }, 'good')}${B('⬆️ ถอน', { fn: 'bank', st, op: 'withdraw' })}${B('ฝากทั้งหมด', { fn: 'bank', st, op: 'deposit', all: Math.floor(me.money) })}${B('ถอนทั้งหมด', { fn: 'bank', st, op: 'withdraw', all: me.bank })}</div>
        <div class="sub" style="margin-top:14px"><b>💳 กู้เงิน</b> · สูงสุด ${money(bk.loanMax)} ค่าธรรมเนียม ${bk.loanFee * 100}% + ดอกเบี้ย ${bk.loanRate * 100}% ต่อวันเกมบนยอดหนี้ · ระหว่างเป็นหนี้ ${bk.repayShare * 100}% ของรายได้ถูกหักใช้หนี้อัตโนมัติ</div>
        <div class="item"><div class="nm">หนี้คงเหลือ<small><b style="color:${me.loan ? 'var(--bad)' : 'var(--ok)'};font-size:16px">${money(me.loan)}</b></small></div></div>
        <div class="grid2" style="margin-top:6px">${B('💳 กู้ตามจำนวนที่ใส่', { fn: 'bank', st, op: 'borrow' }, 'primary')}${B('✅ ใช้คืนตามจำนวนที่ใส่', { fn: 'bank', st, op: 'repay' }, me.loan ? 'good' : '', !me.loan)}</div>`;
    }
    case 'pier': {
      const s = STN(st) || waterNear; if (!s) return '<div class="sub">เดินไปริมน้ำก่อนนะ</div>';
      const c = me.cast, pool = G.fish[s.pool] || [];
      const here = pool.filter(([id]) => id && G.items[id].rar), got = here.filter(([id]) => me.fishdex?.[id]).length;
      const fishes = `${here.length} ชนิด (ตกได้แล้ว ${got}) ` + [1, 2, 3, 4, 5].map(r => [r, here.filter(([id]) => G.items[id].rar === r).length]).filter(([, n]) => n).map(([r, n]) => `<span class="rtag r${r}">${G.fishRarity[r]} ${n}</span>`).join('') + ' · ดูรายชื่อในแอปสมุดปลาในมือถือ';
      const rod = G.rods[me.rodEq];
      const head = `<h2>🎣 ${esc(s.label)}</h2><div class="sub">${rod ? `ในมือ: ${rodIco(me.rodEq, 22)} <b>${esc(rod.name)}</b> (เปลี่ยนได้ที่ร้านน้าเล็ก) · ` : ''}ปลาแถวนี้: ${fishes} · ตกปลา Lv.${me.fishLv}${me.fishLv >= G.fishing.maxLv ? ' (สูงสุด)' : ` (${me.fishXp % G.fishing.xpPerLv}/${G.fishing.xpPerLv})`}</div>`;
      if (!me.rod) return `${head}<div class="jobbox">🎣 ต้องมี<b>เบ็ดตกปลา</b>ก่อน ซื้อได้กับน้าเล็กที่สมาคมประมง (${money(G.fishing.rod)}) · ใครก็ตกปลาได้ ไม่ต้องสมัครงาน${B('📍 ไปซื้อเบ็ด', { fn: 'guide', key: 'staff_fishing' }, 'good big')}</div>`;
      let btn;
      if (!c) btn = B('🎣 เหวี่ยงเบ็ด (⚡8)', { t: 'act', st, a: 'cast' }, 'primary big');
      else if (c.state === 'wait') btn = `<div class="fishHelp" style="font-size:16px;margin:14px 0">⏳ รอปลากินเบ็ด... อย่าเพิ่งดึง!</div>${B('ดึงเบ็ด (เร็วไปปลาหนี)', { t: 'act', st, a: 'reel', pos: -1 }, 'big')}`;
      else btn = `<div class="fishHelp"><b>‼️ ปลากินเบ็ด!</b> กดตอนขีดขาวอยู่ใน<b style="color:var(--ok)">แถบเขียว</b></div><div class="fbar" id="fBar"><div class="zone" id="fZone"></div><div class="mark" id="fMark"></div></div>${B('🎣 ดึง!', { fn: 'reel' }, 'primary big pulse')}`;
      return `${head}${meritBox(s, st)}${btn}<div class="sub" style="margin-top:8px">ปุ่มใหญ่ใช้ดึงเบ็ดได้เหมือนกัน · ตกปลาจน Lv.${G.fishing.maxLv} ได้รางวัล 🎽 ชุดนักตกปลา</div>`;
    }
    case 'merit': return `<h2>🙏 ปล่อยปลาทำบุญ · สระบัววัด</h2><div class="sub">ปล่อยปลาจากกระเป๋าคืนสระ ได้ "บุญหนุนนำ" โชคปลาหายาก x1.3 ขยะน้อยลง ทุกที่ที่ตกปลา · ปลายิ่งแพงยิ่งได้บุญนาน (2–60 นาที/ตัว สะสมสูงสุด 3 ชม.) · ไม่ต้องมีเบ็ด</div>${meritBox(STN(st), st, true)}`;
    case 'fishclub': {
      const fish = Object.entries(me.inv).filter(([id, q]) => q > 0 && G.items[id]?.kind === 'fish').sort((a, b) => (G.items[b[0]].base || 0) * b[1] - (G.items[a[0]].base || 0) * a[1]);
      const fo = (wd?.fo || []).map(o => { const it = G.items[o.item], h = me.inv[o.item] || 0, left = Math.max(0, Math.ceil((o.until - (Date.now() + clockOff)) / 60e3));
        return itemRow(o.item, B(h >= o.qty ? 'ส่งเลย' : `มี ${h}/${o.qty}`, { t: 'act', st, a: 'order', id: o.id }, 'good', h < o.qty), `ต้องการ <b>${o.qty} ตัว</b> · ค่าจ้าง <b style="color:var(--acc)">${money(o.pay)}</b> · เหลือ ${left} น.`); }).join('');
      const foReady = (wd?.fo || []).filter(o => (me.inv[o.item] || 0) >= o.qty).length;
      const foBox = `<div class="sub">ส่งครบก่อนได้ก่อน! จ่ายแพงกว่ารับซื้อปกติหลายเท่า · ปลาไม่พอซื้อจากผู้เล่นที่ตลาดได้</div><div class="list">${fo}</div>`;
      const fSel = fish.some(([id]) => id === p.fsel) ? p.fsel : fish[0]?.[0] || '';
      const unlockFish = fish.filter(([id]) => !LOCKS.has(id) && !G.items[id].nosell);
      const unlockCnt = unlockFish.reduce((s, [, q]) => s + q, 0);
      const unitPrice = id => wd?.mk?.[id]?.farm ?? Math.round(G.items[id].base * .45);
      const unlockVal = unlockFish.reduce((s, [id, q]) => s + unitPrice(id) * q, 0);
      const en = window.LT_LANG === 'en';
      const receipt = p.receipt ? `<div class="jobbox ok" role="status">✅ ${en ? 'Last sale' : 'ขายปลาครั้งล่าสุด'} · ${p.receipt.qty} ${en ? 'fish · Received' : 'ตัว · ได้รับจริง'} <b>${money(p.receipt.got)}</b></div>` : '';
      const fSlots = fish.map(([id, q]) => {
        const it = G.items[id], lk = LOCKS.has(id);
        return B(`${itemIco(id, 44, 34)}<i>${q > 999 ? '999+' : q}</i>${lk ? '<b class="bstar" style="right:2px;left:auto">🔒</b>' : ''}<s class="bnm">${esc(it.name)}</s>`, { fn: 'qtab', set: { fsel: id } }, `bslot r${it.rar || 1}${fSel === id ? ' on' : ''}`);
      }).join('');
      let fDet = '';
      if (fSel) {
        const it = G.items[fSel], q = me.inv[fSel] || 0, unit = unitPrice(fSel), lk = LOCKS.has(fSel);
        fDet = `<div class="jobbox fcDet"><div class="bdHead">${itemIco(fSel, 60, 48)}<div><b>${esc(it.name)}</b> ${rarTag(fSel)}<small>มี ${q.toLocaleString()} ตัว · รับซื้อ ~${money(unit)}/ตัว · รวม <b>~${money(unit * q)}</b>${lk ? ' · 🔒 ล็อกอยู่' : ''}</small></div></div>
          <div class="grid2" style="margin-top:6px">${B(lk ? '🔓 ปลดล็อกปลา' : '🔒 ล็อกปลาไว้', { fn: 'lock', item: fSel }, lk ? 'primary' : '')}${B(`💰 ขายชนิดนี้ (~${money(unit * q)})`, { t: 'act', st, a: 'sell', item: fSel, qty: 'all' }, 'good', lk)}</div></div>`;
      }
      const sellAllBar = fish.length ? `<div class="fcAll">${B(`💰 ขายปลาทั้งหมดที่ไม่ได้ล็อก (${unlockCnt.toLocaleString()} ตัว · ~${money(unlockVal)})`, { fn: 'fishSellAll', st, cnt: unlockCnt, val: unlockVal }, 'warn', !unlockCnt)}</div>` : '';
      // two pages: sell what you caught (first) / the order board; a badge counts the orders you can hand in now
      const tab = fo && (p.ftab === 'order' || (!p.ftab && !fish.length && !p.receipt)) ? 'order' : 'sell';
      const tabs = fo ? `<div class="tabs">${B('🐟 ขายปลา', { fn: 'qtab', set: { ftab: 'sell' } }, tab === 'sell' ? 'primary' : '')}${B('📋 ออเดอร์ปลา' + (foReady ? ` <i class="tcnt">${foReady}</i>` : ''), { fn: 'qtab', set: { ftab: 'order' } }, tab === 'order' ? 'primary' : '')}</div>` : '';
      const sell = fish.length ? `<div class="fcSell">${sellAllBar}<div class="bagSlots">${fSlots}</div>${fDet}</div><div class="sub">${en ? 'Estimated prices change with the market and quantity sold.' : 'ราคาประเมินเปลี่ยนตามตลาดและจำนวนที่ขาย'}</div>` : '<div class="sub" style="margin-top:10px">ยังไม่มีปลาในกระเป๋า ไปตกปลาที่ริมน้ำกันก่อน!</div>';
      return `<h2>${st === 'fishclub2' ? '🐟 ร้านขายปลา สาขา 2' : '🎣 สมาคมประมง'}</h2>${receipt}${nbSaleOffer(unlockFish, st, fSel)}${tabs}${tab === 'order' ? foBox : sell}
        <div class="sub">${hoursTxt('fishclub')} · แหล่งตกปลา: 🏞️ ทะเลสาบ (ใต้เมือง) · 🌊 ทะเล (ฝั่งตะวันออก) · 🪷 สระบัววัด</div>${st === 'fishclub2' ? `<div class="secT" style="margin-top:10px">🎣 เบ็ดตกปลา</div><div class="list">${rodRows(st)}</div>` : '<div class="jobbox">💬 ซื้อเบ็ด/อัปเกรดเบ็ด คุยกับ <b>น้าเล็ก</b> ที่ยืนอยู่ข้างๆ</div>'}`;
    }
    case 'balloon': {
      const own = me.balloons || [], rows = Object.entries(G.balloons || {}).map(([k, b]) => {
        const has = own.includes(k), on = me.balloon === k;
        const btn = has ? B(on ? '✋ เก็บ' : '🎈 ถือ', { t: 'act', st, a: 'hold', id: on ? '' : k }, on ? '' : 'good') : B(b.gems ? `💎${b.gems}` : money(b.price), { t: 'act', st, a: 'buy', id: k }, 'primary', b.gems ? (me.gems || 0) < b.gems : me.money < b.price);
        return itemRowRaw(`<span style="color:${b.c};font-size:26px">${b.sh === 'h' ? '❤' : b.sh === 's' ? '★' : '●'}</span>`, `${esc(b.name)}${on ? ' <span class="tag">ถืออยู่</span>' : has ? ' <span class="tag">มีแล้ว</span>' : ''}`, b.sh ? 'รูปทรงพิเศษ' : 'ลูกโป่งกลม', btn);
      }).join('');
      return `<h2>🎈 ร้านลูกโป่งลุงโป่ง</h2><div class="sub">ซื้อครั้งเดียวได้ตลอด ถือเดินเล่นให้ทุกคนเห็น · ถือได้ทีละลูก กดเปลี่ยนสีได้ตลอด</div><div class="list rlist">${rows}</div>`;
    }
    case 'staff': {
      const S = STN(st), key = S.career;
      if (key === 'fishing') {
        const outfit = (me.outfits || []).includes('fisher') ? `<div class="jobbox ok">🎽 คุณได้ชุดนักตกปลาแล้ว! ใส่ได้ที่ ⚙️ ตั้งค่า</div>` : `<div class="sub">🏆 ตกปลาจนถึง Lv.${G.fishing.maxLv} ได้รางวัล <b>ชุดนักตกปลา</b></div>`;
        return `<h2>🎣 น้าเล็ก · ร้านเบ็ดสมาคมประมง</h2><div class="sub">ตกปลา Lv.${me.fishLv}/${G.fishing.maxLv} · เบ็ดที่ดีขึ้น = แถบเขียวกว้างขึ้น ขยะน้อยลง ปลาหายากกินเบ็ดบ่อยขึ้น · ซื้อแล้วเก็บในกระเป๋า เปลี่ยนเบ็ดได้ตลอด</div>
          <div class="list">${rodRows(st)}</div>${outfit}
          <div class="sub" style="margin-top:8px">วิธีตก: เดินไปยืน<b>ริมน้ำที่ไหนก็ได้</b> (ทะเลสาบ บ่อน้ำ ชายหาด สะพาน) → กด<b>ปุ่มใหญ่</b>เหวี่ยงเบ็ด → ทุ่นไหวเบาๆ คือปลาแตะเหยื่อ (อย่าเพิ่ง!) <b>ทุ่นจมเมื่อไหร่ กดตวัด</b> → <b>กดค้าง = กรอบเขียวไปขวา · ปล่อย = ไปซ้าย</b> <b>ให้ปลาอยู่ในกรอบเขียว หลอดด้านล่างจะเต็ม</b> · ทะเลกับน้ำจืดมีปลาคนละชนิด</div>`;
      }
      return `<h2>💬 ${esc(STAFF_AT[st]?.name || 'เจ้าหน้าที่')}</h2>${applyBox(key, st)}`;
    }
    case 'coop':
      return `<h2>🧑‍🌾 สหกรณ์การเกษตร</h2><div class="sub">${hoursTxt('coop')} · เกษตรกรต้องมี<b>สวนของตัวเอง</b> ซื้อได้ที่ป้ายหน้าสวนแต่ละแปลง (${money(G.garden.lotPrice)} ได้ ${G.garden.startPlots} แปลงปลูก ขยายได้ถึง ${G.garden.maxPlots})</div>${staffHint('farmer')}
        ${me.garden ? B('📍 ไปสวนของฉัน', { fn: 'guide', key: 'lot' + me.garden.lot }, 'good big') : ''}`;
    case 'farmbuy': {
      const crops = Object.entries(me.inv).filter(([id, q]) => q > 0 && G.items[id].kind === 'crop');
      const rows = crops.map(([id, q]) => itemRow(id, B(`ขาย ${money((wd?.mk?.[id]?.farm || 0) * q)}`, { t: 'act', st, a: 'sell', item: id, qty: 'all' }, 'good'), `มี ${q} · รับซื้อ ${money(wd?.mk?.[id]?.farm || 0)}/หน่วย · ราคาตลาด ~${money(wd?.mk?.[id]?.ref || 0)}`)).join('');
      return `<h2>⚖️ จุดรับซื้อผลผลิต</h2><div class="sub">${hoursTxt('farmbuy')} · ขายได้ทันทีในไร่ ไม่ต้องเข้าเมือง (วางขายให้ผู้เล่นที่ตลาดกลางได้ราคาดีกว่า)</div><div class="list">${rows || '<div class="sub">ไม่มีพืชผลในกระเป๋า</div>'}</div>`;
    }
    case 'lot': {
      const s = STN(st), lot = wd?.lots?.[s.lot], mine = me.garden && me.garden.lot === s.lot;
      if (mine) {
        const n = me.garden.n, next = G.garden.expand[n];
        return `<h2>🪧 สวนของคุณ (แปลงที่ ${s.lot + 1})</h2><div class="sub">มี ${n}/${G.garden.maxPlots} แปลงปลูก · เดินไปที่แปลงดินเพื่อปลูก/เก็บเกี่ยว</div>
          ${n < G.garden.maxPlots ? B(`🌱 ขยายแปลงปลูกที่ ${n + 1} (${money(next)})`, { t: 'act', st, a: 'expand' }, 'primary big') : '<div class="jobbox ok">ขยายครบแล้ว</div>'}
          <div style="margin-top:14px">${B('ขายสวนคืนสหกรณ์ (ได้คืน 60%)', { t: 'act', st, a: 'sell' }, 'warn')}</div>`;
      }
      if (lot) return `<h2>🪧 สวนของ ${esc(lot[0])}</h2><div class="sub">${lot[1]} แปลงปลูก</div>`;
      return `<h2>🪧 สวนแปลงที่ ${s.lot + 1} ว่าง</h2><div class="sub">ซื้อสวนเป็นของตัวเอง ปลูกได้คนเดียว ไม่มีใครมาเก็บตัดหน้า · เริ่ม ${G.garden.startPlots} แปลงปลูก ขยายได้ถึง ${G.garden.maxPlots}</div>
        ${me.garden ? '<div class="sub" style="color:var(--bad)">คุณมีสวนแล้ว</div>' : ''}${needCareer('farmer')}${B(`🌾 ซื้อสวน ${money(G.garden.lotPrice)}`, { t: 'act', st, a: 'buy' }, 'primary big', !!me.garden || me.career !== 'farmer')}`;
    }
    case 'gplot': {
      const s = STN(st), lot = wd?.lots?.[s.lot], mine = me.garden && me.garden.lot === s.lot;
      if (!mine) return `<h2>🌱 แปลงปลูก</h2><div class="sub">${lot ? `สวนของ ${esc(lot[0])}` : 'สวนนี้ยังไม่มีเจ้าของ — ซื้อได้ที่ป้ายหน้าสวน'}</div>`;
      if (s.n >= me.garden.n) return `<h2>🔒 แปลงปลูกที่ ${s.n + 1}</h2><div class="sub">ยังไม่ได้ขยาย — ขยายที่ป้ายหน้าสวน (${money(G.garden.expand[me.garden.n])})</div>`;
      const pl = me.garden.crops[s.n];
      if (!pl) {
        const rows = Object.entries(G.crops).map(([id, c]) => itemRow(id, B(`ปลูก ${money(c.seed)}`, { t: 'act', st, a: 'plant', crop: id }), `โต ${Math.round(c.grow / 60 * 10) / 10} นาที · ได้ ${c.min}-${c.max} · ราคาตลาด ~${money(wd?.mk?.[id]?.ref || G.items[id].base)}`)).join('');
        return `<h2>🌱 แปลงปลูกที่ ${s.n + 1}</h2><div class="sub">เลือกพืชที่จะปลูก (⚡5)</div>${needCareer('farmer')}<div class="list">${rows}</div>`;
      }
      const it = G.items[pl[0]];
      return `<h2>${it.icon} ${esc(it.name)}</h2><div class="sub"><span class="cd" data-t="${pl[1]}"></span></div>${B('🧺 เก็บเกี่ยว (⚡6)', { t: 'act', st, a: 'harvest' }, 'primary big')}`;
    }
    case 'estate': {
      const LV = G.homeLv || [], lv = Math.max(1, Math.min(LV.length, me.hown?.lv || 1)), nx = LV[lv];
      const mineSlot = me.house >= 0, friends = [...P.values()].filter(o => o.id !== myId && !o.npc && (me.contacts || []).some(c => c.n === o.name));
      const visit = friends.length ? `<div class="sub" style="margin-top:10px"><b>👥 ไปเยี่ยมบ้านเพื่อน</b> (เพื่อนต้องบันทึกเบอร์คุณไว้ด้วย)</div><div class="list">${friends.map(o => itemRowRaw('🏡', esc(o.name), 'ออนไลน์อยู่', B('ไปเยี่ยม', { t: 'act', st, a: 'visit', id: o.id }, 'good'))).join('')}</div>` : '';
      const card = (L, k, cls) => `<div class="look fcard ${cls}"><canvas data-spr="${L.spr}" width="96" height="80"></canvas><small>${k + 1}. ${esc(L.name)}</small><em>${k ? money(L.price) : 'ฟรี'}</em></div>`;
      const ladder = `<div class="sub" style="margin-top:10px"><b>🏗️ ขั้นบ้านทั้งหมด</b> · อัปเกรดทีละขั้น ราคาแพงขึ้นเรื่อยๆ</div><div class="looks rshop">${LV.map((L, k) => card(L, k, k < lv ? 'on' : '')).join('')}</div>`;
      if (me.hown) {
        const cur = LV[lv - 1];
        return `<h2>🏡 สำนักงานอสังหาฯ</h2><div class="sub">${hoursTxt('estate')} · คุณจิ๋มดูแลบ้านทุกหลังในหมู่บ้าน</div>
          <div class="jobbox ok">🏠 <b>บ้านของคุณ: ${esc(cur?.name || 'บ้าน')}</b> · ขั้น ${lv}/${LV.length}<br><small>${mineSlot ? '📍 ตอนนี้ตั้งอยู่ในหมู่บ้านแล้ว' : '📍 กด "พาไปบ้านฉัน" เพื่อเรียกตั้งบ้านในหมู่บ้าน'}</small>
          <div class="grid2" style="margin-top:6px">${B('🏠 พาไปบ้านฉัน', { t: 'act', st, a: 'home' }, 'primary')}${B('💰 ขายบ้านคืน', { fn: 'confirmSell', st }, 'warn')}</div></div>
          ${mhGrow(p)}
          <details class="prefGroup"><summary>🏗️ ขั้นบ้านทั้งหมด</summary>${ladder}</details>${visit}`;
      }
      return `<h2>🏡 สำนักงานอสังหาฯ</h2><div class="sub">${hoursTxt('estate')} · <b>ทุกคนรับบ้านกระท่อมได้ฟรี</b> แล้วค่อยอัปเกรดทีละขั้น · บ้านของคุณจะไปตั้งในหมู่บ้านตอนที่คุณออนไลน์</div>
        ${LV[0] ? card(LV[0], 0, 'on') : ''}${B('🏠 รับบ้านกระท่อมฟรี', { t: 'act', st, a: 'buy', tier: 0, style: 0 }, 'good big')}<details class="prefGroup"><summary>🏗️ ขั้นบ้านทั้งหมด</summary>${ladder}</details>${visit}`;
    }
    case 'door': return houseDoor(STN(st), st);
    case 'furnshop': {
      const own = !!me.hown, cats = [['basic', '⭐ พื้นฐาน'], ['live', '🛋️ นั่งเล่น'], ['bed', '🛏️ ห้องนอน'], ['kitchen', '🍳 ครัว'], ['bath', '🛁 ห้องน้ำ'], ['deco', '🌿 ของแต่ง'], ['fun', '🎮 บันเทิง'], ['wall', '🧱 กั้นห้อง'], ['garden', '🌳 สวน'], ['hfloor', '🟫 พื้น'], ['hwall', '🎨 ผนัง']];
      const tab = cats.some(c => c[0] === p.ftab) ? p.ftab : 'basic';
      if (tab === 'hfloor' || tab === 'hwall') {
        const fl = tab === 'hfloor', defs = fl ? G.shop.hfloors : G.shop.hwalls, mine = fl ? me.hfl || [] : me.hwl || [];
        const cards = Object.entries(defs).sort((a, b) => a[1].price - b[1].price).map(([id, d]) => { const has = !d.price || mine.includes(id);
          return `<div class="look fcard ${has ? 'on' : ''}">${styleThumb(fl, id)}<small>${esc(d.name)}</small><em>${fl ? '🟫 ปูพื้นได้ทุกชั้น' : '🎨 วอลเปเปอร์ผนังหลัง'}</em>${has ? `<span class="tag">${d.price ? 'มีแล้ว ✓' : 'ฟรี ✓'}</span>` : B(money(d.price), { t: 'act', st, a: 'buy', [fl ? 'hfloor' : 'hwall']: id }, own ? 'good' : '', !own || me.money < d.price)}</div>`; }).join('');
        return `<h2>🛋️ ร้านเฟอร์นิเจอร์</h2><div class="sub">${hoursTxt('furnshop')} · ${fl ? 'พื้นบ้าน' : 'วอลเปเปอร์'}ซื้อครั้งเดียว ใช้ได้ทุกชั้น · เปลี่ยนได้ที่ 🛋️ จัดบ้าน › แท็บ 🟫 พื้น/ผนัง</div>${own ? '' : '<div class="jobbox">🏡 ต้องมีบ้านของตัวเองก่อน</div>'}
          <div class="looks rshop cmp">${cards}</div><div class="tabs ftabs rtabs">${cats.map(([k, l]) => B(l, { fn: 'qtab', set: { ftab: k, fpick: '' } }, tab === k ? 'primary' : '')).join('')}</div>`;
      }
      const fown = ([k, f]) => !f.multi && me.furniture.some(x => fbase(x) === k);   // owned pieces sink to the end
      const list = Object.entries(G.shop.furniture).filter(([, f]) => !f.gift && !f.craft && (f.cat || 'basic') === tab).sort((a, b) => fown(a) - fown(b) || !!a[1].gem - !!b[1].gem || a[1].price - b[1].price);   // 💎 pieces last
      const cards = list.map(([k, f]) => { const cnt = me.furniture.filter(x => fbase(x) === k).length, has = !f.multi && cnt > 0, g = furnGrade(f);
        return `<div class="look fcard graded gr${g} ${has ? 'on' : ''}${p.fpick === k ? ' picked' : ''}"><canvas data-spr="${furnSpr(k)}" data-tryfurn="${k}" width="96" height="80"></canvas><small><i class="ci">${f.icon} </i>${esc(f.name)}</small><span class="rtag r${g}">${FGRADE[g]}</span><em>${furnShort(k, cnt)}</em>${B('ℹ️ รายละเอียด', { fn: 'qtab', set: { fpick: p.fpick === k ? '' : k } }, 'finfo-btn')}${has ? '<span class="tag">มีแล้ว ✓</span>' : f.gem ? B(`💎${f.gem}`, { t: 'act', st, a: 'buy', item: k }, own ? 'primary' : '', !own || (me.gems || 0) < f.gem && !me.gemInf) : B(money(f.price), { t: 'act', st, a: 'buy', item: k }, own ? 'good' : '', !own || me.money < f.price) + (f.multi && f.price * 10 <= 20000 ? B(`x10 ${money(f.price * 10)}`, { t: 'act', st, a: 'buy', item: k, qty: 10 }, '', !own || me.money < f.price * 10) : '')}</div>`; }).join('');
      return `<h2>🛋️ ร้านเฟอร์นิเจอร์</h2><div class="sub">${hoursTxt('furnshop')} · ซื้อแล้วส่งเข้าคลังที่บ้าน จัดวางเองด้วยปุ่ม 🛋️ จัดบ้าน · ความสบายรวมสูงสุด ⭐30${own ? ` · บ้านเลขที่ ${me.house + 1} ความสบาย ⭐ <b>${me.comfort}</b>` : ''} · กด ℹ️ เพื่อดูคุณสมบัติเต็ม</div>${own ? '' : '<div class="jobbox">🏡 ต้องมีบ้านของตัวเองก่อนถึงจะซื้อเฟอร์นิเจอร์ได้</div>'}${furnDetailBox(p.fpick, st, own)}
        <div class="looks rshop cmp">${cards}</div><div class="tabs ftabs rtabs">${cats.map(([k, l]) => B(l, { fn: 'qtab', set: { ftab: k, fpick: '' } }, tab === k ? 'primary' : '')).join('')}</div>`;
    }
    case 'plantshop': {
      const own = !!me.hown, cats = [['garden', '🌳 ต้นไม้ & สวน'], ['indoor', '🪴 ต้นไม้ในบ้าน'], ['seed', '🌱 เมล็ด & เครื่องมือ']];
      const tab = cats.some(c => c[0] === p.ptab) ? p.ptab : 'garden', tabs = `<div class="tabs ftabs rtabs">${cats.map(([k, l]) => B(l, { fn: 'qtab', set: { ptab: k, fpick: '' } }, tab === k ? 'primary' : '')).join('')}</div>`;
      if (tab === 'seed') {   // 🌱 seed packets + 🪓🚿 the tools, into the bag
        const ids = Object.keys(G.items).filter(id => G.items[id].shop).sort((a, b) => (G.items[a].seed ? 1 : 0) - (G.items[b].seed ? 1 : 0) || G.items[a].shop - G.items[b].shop);
        const rows = ids.map(id => { const it = G.items[id], u = it.shop, have = me.inv?.[id] || 0, c = it.seed && G.crops[it.seed];
          const btn = c ? `<div>${B(money(u), { t: 'act', st, a: 'seed', item: id, qty: 1 }, 'good', me.money < u)}${B('x10', { t: 'act', st, a: 'seed', item: id, qty: 10 }, '', me.money < u * 10)}</div>`
            : B(have ? 'มีแล้ว' : money(u), { t: 'act', st, a: 'seed', item: id }, 'good', !!have || me.money < u);
          return itemRow(id, btn, c ? `โต ~${Math.round(c.grow / 6) / 10} นาที · มี ${have}${me.fseed?.[it.seed] ? ` · 🎁ฟรี ${me.fseed[it.seed]}` : ''}` : esc(it.desc || '')); }).join('');
        return `<h2>🌳 ร้านต้นไม้</h2><div class="sub">${hoursTxt('flower')} · ซื้อแล้วเข้ากระเป๋า · 1 เมล็ด ปลูกได้ 1 ช่อง · ขุดดินต้องมี ⛏️ จอบ รดน้ำต้องมี 🚿 บัวรดน้ำ</div><div class="list">${rows}</div>${tabs}`;
      }
      const list = Object.entries(G.shop.furniture).filter(([k, f]) => !f.gift && !f.craft && (tab === 'garden' ? f.cat === 'garden' : G.shop.plantIndoor.includes(k))).sort((a, b) => a[1].price - b[1].price);
      const cards = list.map(([k, f]) => { const cnt = me.furniture.filter(x => fbase(x) === k).length, has = !f.multi && cnt > 0;
        const group = /^(gtree|gsakura|gpine|gpalm|gbush|ghedge|gtopiary|ghring|ghcube)/.test(k) ? 'tree'
          : /^(gfbed|gplanter|glplanter|groses|gtulips|gfbox|gpot|gfcart)/.test(k) ? 'flower' : 'decor';
        return `<div class="look fcard ${group} ${has ? 'on' : ''}${p.fpick === k ? ' picked' : ''}"><canvas data-spr="${furnSpr(k)}" data-tryfurn="${k}" width="96" height="80"></canvas><small><i class="ci">${f.icon} </i>${esc(f.name)}</small><em>${furnShort(k, cnt)}</em>${B('ℹ️ รายละเอียด', { fn: 'qtab', set: { fpick: p.fpick === k ? '' : k } }, 'finfo-btn')}${has ? '<span class="tag">มีแล้ว ✓</span>' : f.gem ? B(`💎${f.gem}`, { t: 'act', st, a: 'buy', item: k }, own ? 'primary' : '', !own || (me.gems || 0) < f.gem && !me.gemInf) : B(money(f.price), { t: 'act', st, a: 'buy', item: k }, own ? 'good' : '', !own || me.money < f.price) + (f.multi && f.price * 10 <= 20000 ? B(`x10 ${money(f.price * 10)}`, { t: 'act', st, a: 'buy', item: k, qty: 10 }, '', !own || me.money < f.price * 10) : '')}</div>`; }).join('');
      return `<h2>🌳 ร้านต้นไม้</h2><div class="sub">${hoursTxt('flower')} · ต้นไม้ใหญ่ พุ่มไม้ ดอกไม้ และไม้ประดับ ซื้อแล้วส่งเข้าคลังที่บ้าน วางเองด้วยปุ่ม 🛋️ จัดบ้าน · กด ℹ️ เพื่อดูคุณสมบัติเต็ม</div>${own ? '' : '<div class="jobbox">🏡 ต้องมีบ้านของตัวเองก่อนถึงจะซื้อต้นไม้ได้</div>'}${furnDetailBox(p.fpick, st, own)}
        <div class="looks rshop cmp">${cards}</div>${tabs}`;
    }
    case 'fishcomp': return fishCompPanel();
    case 'cal': return calHtml();
    case 'dg': return dgHtml(st);
    case 'wed': return wedHtml(st, false);
    case 'couple': return wedHtml(null, true);
    case 'wedask': return `<h2>💍 ขอแต่งงาน</h2><div class="sub" style="font-size:16px"><b>${esc(p.name)}</b> ขอคุณแต่งงานด้วย${G.rings?.[p.ring] ? ' ' + G.rings[p.ring].icon : ''} 💞<br>ถ้าตกลง ทั้งคู่ต้องไปที่ซุ้มแต่งงานในวัดภายใน 15 นาที</div><div class="grid2">${B('💞 ตกลง', { fn: 'wedAns', yes: 1 }, 'primary')}${B('ยังก่อน', { fn: 'wedAns', yes: 0 })}</div>`;
    case 'auc': return aucWHtml();
    case 'homes': return homesPanel();
    case 'folks': return folksPanel();
    case 'proj': return projPanel(p);
    case 'projsign': {   // 📜 the plaque on a finished building
      const d = PROJ?.done?.find(x => x.id === p.id); if (!d) return '<h2>📜 ป้าย</h2>';
      const u = PROJ.use?.find(x => x.id === d.id), when = d.t ? new Date(d.t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
      return `<h2>${d.icon} ${esc(d.name)}</h2><div class="sub">ชาวเมืองช่วยกันสร้าง${when ? ` · เสร็จ ${when}` : ''}</div>
        <h3 style="margin:10px 0 4px">🏅 ผู้สร้างหลัก (ชื่อสลักบนป้าย)</h3>${d.top.length ? d.top.map((n, i) => `<div class="sub" style="margin:3px 0;font-size:15px">${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} <b>${esc(n)}</b></div>`).join('') : '<div class="sub">-</div>'}
        <div class="rowf" style="margin-top:12px;gap:6px;flex-wrap:wrap">${u ? B(u.used ? `${u.label} ✅` : u.label, { t: 'proj', op: 'use', id: u.id }, u.used ? '' : 'good', !!u.used) : ''}${B('🏗️ ดูโปรเจกต์ทั้งหมด', { fn: 'open', kind: 'proj' })}</div>`;
    }
    case 'storylog': return storyLogPanel(p);
    case 'ms': return msPanel();
    case 'persona': return personaPanel();
    case 'n3': return n3Panel();
    case 'paper': return paperPanel();
    case 'nightmkt': return nmPanel();
    case 'bus99': return bus99Panel();
    case 'spon': return sponPanel();
    case 'journal': return journalPanel(p);
    case 'folkgift': return folkGiftPanel(p);
    case 'fishrecs': return fishRecsPanel();
    case 'eggbook': return eggBookPanel();
    case 'lbook': return lbookPanel(p);
    case 'memlock': return memLockPanel();
    case 'barber':
    case 'fashion': {
      const W = { hair: [], shirt: [], pants: [], face: [], hs: [], ...(me.wardrobe || {}), skin: Object.keys(G.looks.skin || {}) }, lk = { skin: 'warm', face: 'f0', hs: me.gender === 'f' ? 'f_bob' : 'm_spiky', ...(me.look || {}) };
      W.face = [...W.face, ...Object.keys(G.looks.face || {}).filter(k => !G.looks.face[k].price)]; W.hs = [...(W.hs || []), ...Object.keys(G.looks.hs || {}).filter(k => !G.looks.hs[k].price)];   // free faces (f0-f8)
      const sec = (cat, title) => `<div class="sub" style="margin-top:10px"><b>${title}</b></div><div class="looks rshop cmp">${Object.entries(G.looks[cat]).map(([id, it]) => {
        const has = W[cat].includes(id), on = lk[cat] === id;
        return `<div class="look ${on ? 'on' : ''}"><canvas data-look="${cat}:${id}" width="72" height="96"></canvas><small>${esc(it.name)}</small>${on ? `<span class="tag">${cat === 'skin' ? 'ใช้อยู่' : 'ใส่อยู่'}</span>` : has ? B(cat === 'skin' ? 'เลือก' : 'ใส่', { t: 'wear', cat, id }, 'good') : B(money(it.price), { t: 'act', st, a: 'buy', cat, id }, '')}</div>`;
      }).join('')}</div>`;
      if (p.kind === 'barber') return `<h2>💈 ร้านทำผม</h2><div class="sub">${hoursTxt('barber')} · ทุกคนเริ่มด้วยผมสีน้ำตาลเหมือนกัน มาย้อมสีผมได้ที่นี่ (ทำผมใหม่แล้วมีความสุขเพิ่ม) · สีที่เคยทำแล้วเปลี่ยนกลับได้ฟรี</div>${(() => { const BT = [G.looks.hs && ['hs', '💇 ทรงผม'], G.looks.face && ['face', '😊 หน้าตา'], ['hair', '🎨 สีผม']].filter(Boolean), bt = BT.some(c => c[0] === p.bt) ? p.bt : BT[0][0];   // 💈 one tab at a time: style / face (+ skin) / colour
        return `<div class="tabs ftabs">${BT.map(([k, l]) => B(l, { fn: 'qtab', set: { bt: k } }, bt === k ? 'primary' : '')).join('')}</div>` + (bt === 'hs' ? sec('hs', '💇 ทรงผม (ทรงที่ซื้อแล้วเปลี่ยนกลับได้ฟรี · ใส่หมวก/ฮู้ดแล้วผมซ่อนใต้หมวก)') : bt === 'face' ? sec('face', '😊 หน้าตา (หน้าที่ซื้อแล้วเปลี่ยนกลับได้ฟรี)') + (G.looks.skin ? sec('skin', '🎨 สีผิว (เปลี่ยนได้ฟรีตลอด)') : '') : sec('hair', '🎨 ย้อมสีผม')); })()}`;
      const ft = 'outfit';   // the shop sells whole outfits only (shirts and trousers are gone)
      return `<h2>👗 ร้านแฟชั่น</h2><div class="sub">${hoursTxt('fashion')} · ขายชุดพิเศษใส่ทั้งตัว แต่งตัวใหม่แล้วมีความสุขเพิ่ม · ชุดที่ซื้อแล้วถอด/ใส่ได้ฟรีตลอด · ย้อมผมที่ร้านทำผม 💈</div>
        ${ft !== 'outfit' ? sec(ft, ft === 'shirt' ? '👕 เสื้อ' : '👖 กางเกง') : `
        ${foxBox()}<div class="sub" style="margin-top:10px"><b>👗 ชุดพิเศษ</b> · ใส่ทับทั้งตัว (แทนชุดอาชีพด้วย) · ซื้อครั้งเดียว ถอด/ใส่ได้ตลอด</div>${(() => { const CT = [['casual', '👕 ลำลอง'], ['thai', '🇹🇭 ไทย & เทศกาล'], ['costume', '🎭 คอสตูม']], oc = CT.some(c => c[0] === p.oc) ? p.oc : 'casual';
          const ok = ([id, o]) => (o.price || o.gems) && !o.nosale && (!o.adm || me.admin);   // ♂ and ♀ both on sale (user 20 Dec): anyone wears either
          const tabs = `<div class="tabs ftabs">${CT.map(([k, l]) => { const n = Object.entries(G.outfitDefs).filter(e => ok(e) && e[1].cat === k && !(me.outfits || []).includes(e[0])).length; return B(`${l} <i class="tcnt">${n}</i>`, { fn: 'qtab', set: { oc: k } }, oc === k ? 'primary' : ''); }).join('')}</div>`;
          const cost = o => o.gems ? 1e12 + ofGems(o) : o.price;
          return `<div class="looks rshop cmp">${Object.entries(G.outfitDefs).filter(e => ok(e) && e[1].cat === oc).sort(([i, x], [j, y]) => (me.outfits || []).includes(i) - (me.outfits || []).includes(j) || (oc === 'dye' ? (x.base > y.base ? 1 : x.base < y.base ? -1 : x.hue - y.hue) : cost(x) - cost(y))).map(([id, o]) => {
          const has = (me.outfits || []).includes(id), g = ofGrade(o), sh = OUTFIT_SHEET[o.base || id];
          const vs = o.g ? [o.g] : ['m', 'f'].filter(v => CH_ATLAS.rows[`${v === 'f' ? 'f' : ''}${sh}:down0`] !== undefined);   // ♂/♀ versions that have a sheet
          const vv = vs.length ? vs : [me.gender], v = vv.includes(me.ofg || me.gender) ? (me.ofg || me.gender) : vv.includes(me.gender) ? me.gender : vv[0];   // one card per outfit (user 21 Dec): ♂♀ marks when both fit
          const on = me.outfit === id, nm = v === 'f' && o.nf ? o.nf : ofName(o), mk = vv.map(x => `<b style="font-size:1.25em;color:${x === 'f' ? '#e0559a' : '#3d7fd6'}">${x === 'f' ? '♀' : '♂'}</b>`).join('');
          return [0].map(() => {
            return `<div class="look graded gr${g} ${on ? 'on' : ''}${!has && o.gems && ofSale(o) ? ' sale' : ''}${TRYON && TRYON.of === id ? ' trying' : ''}"><canvas data-of="${id}" data-og="${v}" data-bald="1" data-try="${id}" width="72" height="96"></canvas><small>${mk} ${esc(nm)}</small><span class="rtag r${g}">${RAR[g]}</span>${has ? B(on ? 'ถอด' : 'ใส่', { t: 'act', st, a: 'outfit', id, v }, on ? '' : 'good') : B(o.gems ? (ofSale(o) ? `💎${o.gems} <s>${o.full}</s>` : `💎${ofGems(o)}`) : money(o.price), { t: 'act', st, a: 'outfit', id, v }, ofSale(o) ? 'primary' : '')}</div>`; }).join('');
        }).join('') || '<div class="sub">มีครบทุกชุดในหมวดนี้แล้ว 🎉</div>'}</div>` + tabs.replace('tabs ftabs', 'tabs ftabs rtabs'); })()}`}`;
    }
    case 'jailwork': return me.jail ? `<h2>👕 งานในคุก</h2><div class="sub">พับผ้าครั้งละ 20 วิ ลดโทษ · ความดี +5 · พ้นโทษใน ${jailLeft()}</div><div class="grid2">${B('👕 พับผ้า', { t: 'act', st, a: 'fold' }, 'primary')}${B(`💸 ประกันตัว ${money(me.jail.bail)}`, { t: 'bail' }, 'good')}</div>` : '<h2>👕 งานในคุก</h2><div class="sub">ไม่ได้ติดคุก</div>';
    case 'police': return `<h2>👮 สถานีตำรวจ</h2>${me.crook ? `<div class="jobbox" style="border-color:#e0332a">🦹 <b>เควสพิเศษ: ทำความดีชดเชย</b><br>ความดีของคุณ <b style="color:#e0332a">${me.virtue}</b> · เก็บขยะที่ถังขยะทั่วเมือง ถังละ +20 ความดี (ไม่ได้เงิน) จนกลับมาเป็น 0 แล้วชุดโจรกับชื่อแดงจะหายไป${me.redeem ? '<br>✅ รับเควสแล้ว · เดินไปที่ถังขยะแล้วกด 🧹 เก็บขยะ' : B('👮 รับเควส', { t: 'act', st, a: 'redeem' }, 'primary big')}</div>` : ''}<div class="sub">เปิด 24 ชม. · ตำรวจรับเคสตามจับโจร 🚨 เคสหมาหาย 🐕 เล่นจับผิดภาพหาโจร 🔍 และซ้อมยิงเป้า 🎯 · ได้รถสายตรวจขับฟรี</div>${staffHint('police')}${job('police') ? dogBox(st) : ''}${jailList()}`;
    case 'square': return `<h2>📋 ศาลาประชาคม</h2><div class="secT">📌 บอร์ดประกาศ</div><div class="grid2">${B('📰 หนังสือพิมพ์เมือง', { fn: 'paper' }, 'primary big')}${B('🏆 อันดับ', { fn: 'open', kind: 'rank' }, 'big')}${B('📜 สถิติปลาของเมือง', { fn: 'fishRecs' })}${B('🎣 แข่งตกปลา', { fn: 'open', kind: 'fishcomp' })}</div><div class="sub">${hoursTxt('square')} · สมัครเป็นขอทานได้ที่นี่ (ใครก็ได้ ไม่จำกัดเงิน) · หาเงินโดย<b>วิ่งเก็บขยะ</b>ที่ถังขยะ หรือนั่งขอทาน (ปุ่ม 🥣) · มีเงินเกิน 2,000 LC พ้นจากขอทานอัตโนมัติ</div>${staffHint('beggar')}`;
    case 'ride': {
      const S = STN(st), R = G.rides?.[S?.k]; if (!R) return '';
      const mine = P.get(myId), on = mine?.pose === 'fun' && String(mine.fn).startsWith(S.k + ':'), n = ridersOf(S.k).size;
      const g = R.gain, pm = v => `+${Math.round(v * 60)}/นาที`;
      return `<h2>${R.icon} ${esc(R.name)}</h2><div class="sub">${esc(R.desc)} · <b style="color:var(--ok)">เล่นฟรี!</b> ครั้งละ ${R.mins} นาที · ตอนนี้มีคนเล่น ${n}/${R.cap}</div>
        <div class="grid2"><div class="item"><div class="nm">⚡ พลังงาน<small><b style="color:var(--ok)">${pm(g.energy)}</b></small></div></div><div class="item"><div class="nm">❤️ เลือด<small><b style="color:var(--ok)">${pm(g.health)}</b></small></div></div><div class="item"><div class="nm">⏱️ เวลา<small><b>${R.mins} นาที/ตั๋ว</b></small></div></div></div>
        ${on ? B('🚶 ลงจากเครื่องเล่น', { t: 'rideoff' }, 'big') : B(R.price ? `🎟️ ซื้อตั๋ว ${money(R.price)} แล้วเล่นเลย` : '🎉 เล่นเลย (ฟรี)', { t: 'act', st, a: 'play' }, 'primary big', n >= R.cap || me.money < R.price)}
        <div class="sub" style="margin-top:8px">ระหว่างเล่นได้พลังงาน เลือด และความสุขทุกวินาที · เดินออกเมื่อไหร่ก็ลงจากเครื่องเล่น</div>`;
    }
    case 'gate': return `<h2>${STN(st).icon} ${STN(st).label}</h2>${B('เดินทาง', { t: 'act', st, a: 'go' }, 'primary big')}`;
    case 'seat': return `<h2>🪑 ที่นั่ง</h2>${B('นั่งพัก', { t: 'act', st, a: 'sit' }, 'primary big')}`;
    case 'quests': {
      const q = me.quests; if (!q) return '';
      const qtabs = `<div class="tabs">${B('📜 รายวัน', { fn: 'qtab', set: { tab: 'day' } }, p.tab !== 'week' ? 'primary' : '')}${B(`🗓️ รายสัปดาห์${me.wquests ? ` (${me.wquests.list.filter(x => x.done).length}/3)` : ''}`, { fn: 'qtab', set: { tab: 'week' } }, p.tab === 'week' ? 'primary' : '')}${B('🎁 รางวัล', { fn: 'open', kind: 'rewards' })}</div>`;
      if (p.tab === 'week' && me.wquests) {
        const w = me.wquests;
        const wr = w.list.map(x => { const c = x.career ? G.careers[x.career] : null, pc = Math.min(100, x.p / x.n * 100);
          const g = QUEST_GIVER[x.type];
          return `<div class="item qitem ${x.done ? 'done' : ''}"><div class="em">${faceHtml(x.type) || (x.done ? '✅' : x.type === 'dailyall' ? '📜' : c ? c.icon : { earn: '💰', fish: '🎣', eat: '🍛', chat: '💬', sell: '🏪' }[x.type] || '🗓️')}</div><div class="nm">${g ? `<span class="qgiver">${esc(g.name)}</span>` : ''}${x.done ? '✅ ' : ''}${esc(x.text)}<small>${x.p.toLocaleString()}/${x.n.toLocaleString()} · รางวัล <b style="color:var(--acc)">${money(x.reward)}</b>${c && me.career !== x.career ? ` · ต้องเป็น${c.name}` : ''}</small><div class="wbar"><u style="width:${pc}%"></u></div></div>${x.done ? '<span class="tag">สำเร็จ</span>' : ''}</div>`; }).join('');
        return `<h2>🗓️ เควสต์รายสัปดาห์</h2>${qtabs}<div class="sub">เป้าหมายระยะยาว นับจากสิ่งที่ทำทุกวัน (รวมเควสต์รายวัน) · รีเซ็ตทุกวันจันทร์ ในอีก <b class="qcd" data-t="${w.resetAt}"></b></div>
          <div class="list">${wr}</div>
          <div class="item ${w.bonus ? 'done' : ''}" style="margin-top:10px"><div class="em">🏆</div><div class="nm">ทำครบทั้ง 3 ข้อในสัปดาห์นี้<small>โบนัส <b style="color:var(--acc)">${money(w.bonusAmount)}</b> · นับรวมไปปลดล็อกฉายา "นักล่าเควสต์"</small></div>${w.bonus ? '<span class="tag">ได้แล้ว</span>' : ''}</div>`;
      }
      const rows = q.list.map((x, i) => {
        const c = x.career ? G.careers[x.career] : null, wrong = c && me.career !== x.career;
        const icon = x.done ? '✅' : c ? c.icon : { trade: '🤝', chat: '💬', eat: '🍛', sell: '🏪', earn: '💰', sit: '🪑' }[x.type] || '📜';
        const tgt = x.type === 'earn' ? workTarget(me.career) : questTgt(x.type);
        const btn = x.done ? '<span class="tag">สำเร็จ</span>' : `<div class="col2">${tgt ? B('📍 ไป', { fn: 'guide', key: tgt }, 'good') : ''}${B(window.LT_LANG === 'en' ? '🔄 Reroll' : '🔄 เปลี่ยนเควสต์', { t: 'quest_reroll', i }, '', q.rerolled)}</div>`;
        const g = QUEST_GIVER[x.type];
        return `<div class="item qitem ${x.done ? 'done' : ''}"><div class="em" ${QUEST_GIVER[x.type] ? `data-m='${JSON.stringify({ fn: 'qtalk', type: x.type })}'` : ''}>${faceHtml(x.type) || icon}</div><div class="nm">${g ? `<span class="qgiver">${esc(g.name)}</span><span class="qsay">“${esc(x.done ? g.thx : g.ask)}”</span>` : ''}${x.done ? '✅ ' : ''}${esc(x.text)}<small>${x.p.toLocaleString()}/${x.n.toLocaleString()} · รางวัล <b style="color:var(--acc)">${money(x.reward)}</b>${wrong ? ` · ต้องเป็น${c.name}` : ''}</small><div class="qbar"><i style="width:${Math.round(x.p / x.n * 100)}%"></i></div></div>${btn}</div>`;
      }).join('');
      const fish = q.fishing, en = window.LT_LANG === 'en';
      const fishingRow = fish ? `<div class="item qitem ${fish.done ? 'done' : ''}" style="margin-top:10px">
        <div class="em">🎣</div><div class="nm">${en ? 'Optional · Catch ' + fish.n + ' fish' : 'เควสต์เสริม · ตกปลาให้ได้ ' + fish.n + ' ตัว'}
        <small>${fish.p}/${fish.n} · ${en ? 'Reward' : 'รางวัล'} <b style="color:var(--acc)">${money(fish.reward)}</b></small>
        <div class="qbar"><i style="width:${Math.round(fish.p / fish.n * 100)}%"></i></div></div>
        ${fish.done ? '<span class="tag">✅ ' + (en ? 'Paid' : 'รับแล้ว') + '</span>' : B(en ? '📍 Go' : '📍 ไป', { fn: 'guidePt', x: 26, y: 67, area: 'town', label: en ? 'Fishing pier' : 'ท่าตกปลา' }, 'good')}</div>` : '';
      return `<h2>📜 เควสต์ประจำวัน</h2>${qtabs}<div class="sub">เควสต์ใหม่ในอีก <b class="qcd" data-t="${q.resetAt}"></b> (เที่ยงคืนเวลาไทย)${q.streak ? ` · 🔥 ทำครบติดต่อกัน ${q.streak} วัน` : ''}</div>
        <div class="list">${rows}</div>
        <div class="item ${q.bonus ? 'done' : ''}" style="margin-top:10px"><div class="em">🏆</div><div class="nm">ทำครบทั้ง 3 ข้อ<small>โบนัส <b style="color:var(--acc)">${money(q.bonusAmount)}</b> · ทำครบติดต่อกันทุกวัน โบนัส +10%/วัน</small></div>${q.bonus ? '<span class="tag">ได้แล้ว</span>' : ''}</div>${fishingRow}`;
    }
    case 'dreams': return dreamsPanel(p.from);
    case 'achv': return achvPanel();
    case 'rewards': return rewardsPanel();
    case 'tguide': return tguidePanel();
    case 'obhelp': return obHelpPanel();
    case 'bboard': return bbPanel();
    case 'ach':
    case 'ledger': return ledgerHtml(p);
    case 'tpass': return passHtml();
    case 'gems': {   // 💎 diamond shop (user layout 14 Dec): balance card · big top-up card · pass + support side by side
      const ic = (k, e) => `<span class="gsIc"><img src="assets/gemshop/${k}.webp?v=1" alt="" onerror="this.replaceWith(Object.assign(document.createElement('i'),{textContent:'${e}'}))"></span>`;
      const T = (m, c, k, e, nm, sm, bd) => `<button class="gsCard ${c}" data-m="${esc(JSON.stringify(m))}">${bd ? `<i class="bd">${bd}</i>` : ''}${ic(k, e)}<span class="nm"><b>${nm}</b><small>${sm}</small></span>${c === 'gs-top' ? '<span class="go">›</span>' : ''}</button>`;
      return `<h2>ร้านเพชร</h2><div class="gsHero">${ic('gem', '💎')}<span><small>เพชรของคุณ</small><b>${me.gemInf ? '∞' : (me.gems || 0).toLocaleString('en-US')}</b></span></div>
        ${T({ fn: 'openTopup' }, 'gs-top', 'topup', '💎', 'เติมเพชร', 'แพ็กเพชร · บัตรรายเดือน · ของพิเศษ', '')}
        <div class="gsRow">${T({ fn: 'openPass' }, 'gs-pass', 'pass', '🎟️', 'พาสเมือง', 'สะสมแต้ม รับรางวัล', me.tp > 0 ? me.tp : '')}${T({ fn: 'open', kind: 'phone', set: { tab: 'support' } }, 'gs-sup', 'support', '💖', 'สนับสนุน', 'ช่วยให้เมืองอยู่ต่อ', '')}</div>`; }
    case 'topup': return topupHtml();
    case 'payadmin': return me.admin ? payAdminHtml() : '';
    case 'profile': {
      const ti = G.ach.find(x => x.id === me.title) || (G.lux || []).find(x => x.id === me.title) || (me.title === 'vip' && me.vipT > Date.now() + clockOff ? G.payTitle : me.title === 'mod' && me.mod ? { id: 'mod', title: '🛡️ ผู้ดูแลหมู่บ้าน', r: 6 } : me.title === 'tid' && me.tid ? { id: 'tid', title: '🙏 ทิด', r: 4 } : null), got = (me.ach || []).length;
      // changing the title or the frame opens its own page with a back button
      if (p.titles) return `<h2>${B('‹ กลับ', { fn: 'titles' })} 🏅 เปลี่ยนฉายา</h2><div class="sub">สีบอกความหายาก: ${[1, 2, 3, 4, 5].map(r => `<span class="rtag r${r}">${RAR[r]}</span>`).join('')}</div>
        <div class="sub">ตั้งฉายาที่ปลดล็อกแล้วให้ลอยบนหัว ทุกคนในเมืองเห็น · แตะป้ายเพื่อดูวิธีได้</div>${achGrid()}${me.kings?.length ? `<div class="secT">🏆 ฉายาจากการแข่งขัน (เลือกอันที่จะโชว์)</div><div class="list">${[...me.kings, ['none', '🏅 ใช้ฉายาปกติของฉันแทน']].map(([k, t], i) => { const on = me.kpick === k || !me.kpick && i === 0 || me.kpick && me.kpick !== 'none' && k !== 'none' && !me.kings.some(([x]) => x === me.kpick) && i === 0;   // 'none' = my own title: only that row is on
          return `<div class="item ${on ? 'done' : ''}"><div class="nm">${esc(t)}</div>${on ? '<span class="tag">✅ ใช้อยู่</span>' : B('ใช้', { t: 'ktitle', k }, 'primary')}</div>`; }).join('')}</div>` : ''}${me.mod && !me.admin ? (() => { const on = me.title === 'mod'; return `<div class="secT">🛡️ ฉายาผู้ช่วยดูแล</div><div class="list"><div class="item done"><div class="em">🛡️</div><div class="nm">${titleHtml('🛡️ ผู้ดูแลหมู่บ้าน', 6)}<span class="rtag r6">${RAR[6]}</span><small>ใช้ได้ตลอดที่เป็นผู้ช่วยดูแล</small></div>${B(on ? 'ใช้อยู่ ✓' : 'ใช้', { t: 'title', id: on ? '' : 'mod' }, on ? 'primary' : 'good')}</div></div>`; })() : ''}${(() => { const on = me.title === 'tid'; return `<div class="secT">🙏 ฉายาทิด</div><div class="list"><div class="item ${me.tid ? 'done' : ''}"><div class="em">🙏</div><div class="nm">${titleHtml('🙏 ทิด', 4)}<span class="rtag r4">${RAR[4]}</span><small>${me.tid ? 'ถาวร · 🧘 จิตใจสงบ: หิวช้าลง 10%' : 'บวชพระครบ 3 วันในเกม แล้วลาสิกขา'}</small></div>${me.tid ? B(on ? 'ใช้อยู่ ✓' : 'ใช้', { t: 'title', id: on ? '' : 'tid' }, on ? 'primary' : 'good') : ''}</div></div>`; })()}${(() => { const T = G.payTitle; if (!T) return ''; const has = me.vipT > Date.now() + clockOff, on = me.title === T.id; const left = has ? Math.ceil((me.vipT - Date.now() - clockOff) / 86400e3) : 0;
          return `<div class="secT">💖 ฉายาผู้สนับสนุน</div><div class="list"><div class="item ${has ? 'done' : ''}"><div class="em">💖</div><div class="nm">${titleHtml(T.title, T.r)}<span class="rtag r8">${RAR[8]}</span><small>${has ? `เหลืออีก ${left} วัน` : 'ได้จากแพ็กเติมเงิน ฿49 (30 วัน)'}</small></div>${has ? B(on ? 'ใช้อยู่ ✓' : 'ใช้', { t: 'title', id: on ? '' : T.id }, on ? 'primary' : 'good') : G.pay ? B('ดูแพ็ก', { fn: 'openTopup' }) : ''}</div></div>`; })()}<div class="secT">👑 ฉายาเศรษฐี (ซื้อด้วยเงิน)</div><div class="list">${(G.lux || []).map(T => { const has = (me.luxT || []).includes(T.id), on = me.title === T.id;
          return `<div class="item ${has ? 'done' : ''}"><div class="em">👑</div><div class="nm">${titleHtml(T.title, T.r)}<span class="rtag r${T.r}">${RAR[T.r] || ''}</span><small>${has ? 'เป็นเจ้าของแล้ว' : money(T.price)}</small></div>${has ? B(on ? 'ใช้อยู่ ✓' : 'ใช้', { t: 'title', id: on ? '' : T.id }, on ? 'primary' : 'good') : B(`ซื้อ ${money(T.price)}`, { t: 'luxbuy', id: T.id }, '', me.money < T.price)}</div>`; }).join('')}</div>
        ${B('‹ กลับไปหน้าข้อมูลผู้เล่น', { fn: 'titles' })}`;
      if (p.avPick) {   // 🙂 pick a townsfolk picture + background colour (saved on the server, everyone sees it)
        const n = myPic || !avPk(myAvp) ? -1 : avIdx(me.name, me.gender, myAvp), b = avBgI(me.name, myAvp);
        return `<h2>${B('‹ กลับ', { fn: 'mtab', set: { avPick: '' } })} เลือกรูปตัวละคร</h2><div class="sub">แตะรูปเพื่อใส่ทันที · ทุกคนในเมืองเห็นรูปนี้${myPic ? ' · ⚠️ รูปจากอัลบั้มจะถูกแทนที่' : ''}</div>
          <div class="avGrid">${Array.from({ length: 16 }, (_, i) => `<button class="avT${i === n ? ' on' : ''}" data-m='${JSON.stringify({ t: 'avpick', n: i, b })}' style="background:${AV_BG[b]}!important"><img src="assets/avatar/a${i}.webp?v=1" alt=""></button>`).join('')}</div>
          <div class="secT">🎨 สีพื้นหลัง</div><div class="avBgs">${AV_BG.map((c, i) => `<button class="avC${i === b ? ' on' : ''}" data-m='${JSON.stringify({ t: 'avpick', n: Math.max(0, n === -1 ? avIdx(me.name, me.gender, myAvp) : n), b: i })}' style="background:${c}!important"></button>`).join('')}</div>
          ${B('🙂 ใช้หน้าตัวละครของฉัน', { t: 'avpick', reset: 1 }, 'good')}`;
      }
      if (p.frames) return `<h2>${B('‹ กลับ', { fn: 'frames' })} 🖼️ กรอบรูป</h2>${frameRows()}${B('‹ กลับไปหน้าข้อมูลผู้เล่น', { fn: 'frames' })}`;
      const sh = { of: '', pet: '', car: '', ach: [], ...(me.show || {}) }, shCv = { of: sh.of, pet: sh.pet, car: sh.car, bg: sh.bg || 0, spic: mySPic, g: me.gender, lk: me.look || {} };
      const myAch = G.ach.filter(a => !a.nt && (me.ach || []).includes(a.id)).sort((x, y) => (y.r || 1) - (x.r || 1));
      if (p.showEd) {
        // tabs (one category at a time), small tiles you tap directly, the preview stays on top while you pick
        const tab = p.shTab || 'of', tile = (on, inner, m) => `<div class="shTile ${on ? 'on' : ''}" data-m='${JSON.stringify({ t: 'show', ...m })}'>${inner}</div>`;
        const none = '<div class="shNone">🚫</div><small>ไม่โชว์</small>';
        const grid = tab === 'of' ? ['', ...(me.outfits || [])].map(id => tile(sh.of === id, `<canvas data-of="${id}" width="72" height="96"></canvas><small>${id ? esc(ofName(G.outfitDefs[id]) || id) : 'ชุดปกติ'}</small>`, { of: id }))
          : tab === 'pet' ? ['', ...(me.pets || []).filter(id => G.pets[id])].map(id => tile(sh.pet === id, id ? `<canvas data-pet="${id}" width="72" height="72"></canvas><small>${esc(me.pnames?.[id] || G.pets[id].name)}</small>` : none, { pet: id }))
          : tab === 'car' ? ['', ...(me.vehicles || []).filter(k => G.shop.vehicles[k])].map(k => tile(sh.car === k, k ? `<canvas class="vfit" data-spr="w_${k}_s" width="110" height="64"></canvas><small>${esc(G.shop.vehicles[k].name)}</small>` : none, { car: k }))
          : tab === 'bg' ? [`<div class="shTile ${mySPic ? 'on' : ''}" data-m='${JSON.stringify({ fn: 'spicPick' })}'><div class="shNone" style="${mySPic ? `background:url(${mySPic}) center/cover` : 'background:#fff'};width:64px;height:44px;border-radius:8px;line-height:44px">${mySPic ? '' : '📷'}</div><small>${mySPic ? 'เปลี่ยนรูป' : 'รูปของฉัน'}</small></div>`, ...(mySPic ? [`<div class="shTile" data-m='${JSON.stringify({ t: 'spic', data: '' })}'><div class="shNone">🗑️</div><small>ลบรูป</small></div>`] : []), ...SHOW_BG.map((b, i) => tile(!mySPic && (sh.bg || 0) === i, `<div class="shNone" style="${showBg(i)};width:64px;height:44px;border-radius:8px"></div><small>${b[0]}</small>`, { bg: i }))] : null;
        const achs = myAch.map(a => { const on = sh.ach.includes(a.id); return `<div class="item ${on ? 'done' : ''}"><div class="em">🏅</div><div class="nm">${titleHtml(a.title, a.r || 1)}</div>${B(on ? 'โชว์อยู่ ✓' : 'โชว์', { fn: 'showAch', id: a.id }, on ? 'primary' : 'good')}</div>`; }).join('');
        const tabs = [['of', '👕 ชุด'], ['pet', '🐾 สัตว์'], ['car', '🚗 รถ'], ['bg', '🖼️ พื้นหลัง'], ['ach', `🏅 ความสำเร็จ ${sh.ach.length}/3`]].map(([k, l]) => B(l, { fn: 'mtab', set: { shTab: k } }, tab === k ? 'primary' : '')).join('');
        return `<h2>${B('‹ กลับ', { fn: 'showEd' })} ✏️ แก้ไขหน้าโชว์</h2><div class="shTop">${showCv(shCv, 240, 120)}<div class="tabs shTabs">${tabs}</div></div>
          ${grid ? `<div class="sub">แตะเพื่อเลือก · อันที่มีกรอบทองคืออันที่โชว์อยู่</div><div class="shGrid">${grid.join('')}</div>` : `<div class="list">${achs || '<div class="sub">ยังไม่มีความสำเร็จ</div>'}</div>`}`;
      }
      const top3 = (sh.ach.length ? sh.ach.map(id => myAch.find(a => a.id === id)).filter(Boolean) : myAch).slice(0, 3);
      const ptabs = `<div class="tabs pTabs">${B('🪪 ข้อมูล', { fn: 'mtab', set: { ptab: '' } }, p.ptab ? '' : 'primary')}${B('🛠️ อุปกรณ์', { fn: 'mtab', set: { ptab: 'gear' } }, p.ptab === 'gear' ? 'primary' : '')}${B('💼 อาชีพ', { fn: 'mtab', set: { ptab: 'jobs', jinfo: '' } }, p.ptab === 'jobs' ? 'primary' : '')}</div>`;
      if (p.ptab === 'jobs') return `<h2>🪪 ข้อมูลผู้เล่น</h2>${ptabs}${jobLvHtml(p)}`;
      if (p.ptab === 'gear') {   // 🛠️ every tool as a level bar (grey = not reached yet), + walks to the tool shop
        const bestG = {}, MX = (G.gear?.cost?.length || 13) - 1;
        for (const [k, q] of Object.entries(me.inv || {})) if (q > 0 && G.items[k]?.kind === 'gear') { const gt = G.items[k].gt, glv = G.items[k].glv; if (!bestG[gt] || glv > bestG[gt]) bestG[gt] = glv; }
        for (const u of me.gup || []) if (u && u.t && !bestG[u.t]) bestG[u.t] = u.to - 1;
        const T = G.gear?.types || {}, ks = Object.keys(T).sort((a, b) => (b === me.career) - (a === me.career) || (bestG[b] || 0) - (bestG[a] || 0));
        const rows = ks.map(t => { const lv = bestG[t] || 0;
          return `<div class="gLv${lv ? '' : ' off'}"><i class="gi">${T[t].icon || '🛠️'}</i><span class="gn">${esc(T[t].name || t)}</span><span class="gPips">${Array.from({ length: MX }, (_, i) => `<i class="${i < lv ? 't' + (i >= 9 ? 4 : i >= 6 ? 3 : i >= 3 ? 2 : 1) : ''}${i % 3 === 2 ? ' big' : ''}"></i>`).join('')}</span><b class="gNum">${lv}</b>${lv < MX ? B('+', { fn: 'guide', key: 'toolshop' }, 'good gPlus') : '<span class="gPlus">✓</span>'}</div>`; }).join('');
        return `<h2>🪪 ข้อมูลผู้เล่น</h2>${ptabs}<div class="sub">ระดับอุปกรณ์ทุกชิ้น (สูงสุด +${MX}) · สีเทา = ยังอัปไม่ถึง · กด + เพื่อเดินไปอัปที่ร้านช่างเปี๊ยก</div><div class="gLvList">${rows}</div>`;
      }
      return `<h2>🪪 ข้อมูลผู้เล่น</h2>${ptabs}
        <div class="prof pf2"><div class="phCol"><span class="phWrap"><img class="ph phZoom" title="แตะเพื่อดูรูปใหญ่" src="${myPic || facePng()}"${avSt(myPic, me.name, myAvp)} alt="">${frameHtml(me.frame ?? -1, 124)}</span>${B('✏️', { fn: 'mtab', set: { pfEd: p.pfEd ? '' : 1 } }, 'pfPen')}</div><div class="pi"><div class="pfNm">${me.admin ? '👑 ' : ''}<b>${esc(me.name)}</b>${B('✏️', { fn: 'rename' }, 'pfPen')}</div><div class="pfJob">${CAREER_ICON(me.career)} ${G.careers[me.career]?.name || 'ว่างงาน'} : Lv.${me.lv}</div><div class="pfJob">🏴 แก๊ง : ${me.gang ? `<span style="color:${esc(me.gang.color || '')}">${esc(me.gang.icon || '')} ${esc(me.gang.name)}</span>` : 'ไม่มี'}</div>
          ${p.pfEd ? `<div class="pfBtns">${B('🙂 เลือกตัวละคร', { fn: 'mtab', set: { avPick: 1 } }, 'primary')}${B('🏅 เปลี่ยนฉายา', { fn: 'titles' }, 'good')}${B('🖼️ กรอบรูป', { fn: 'frames' })}${B('📷 รูปจากอัลบั้ม', { fn: 'photo' }, 'good')}${myPic ? B('ลบรูป', { fn: 'photoDel' }) : ''}</div>` : ''}</div></div>
        <div class="sub" style="text-align:center;margin:4px 0">❤️ <b>${me.plk || 0}</b> ไลค์จากชาวเมือง · แตะรูปคนอื่นแล้วกดหัวใจให้กันได้วันละครั้ง</div>
        ${showCv(shCv)}${top3.length ? `<div class="achRow pfRank">${top3.map(a => `<span class="achC" style="--rc:${RAR_COL[a.r || 1] || '#c9bfae'}">🏅<b class="rar${a.r || 1}">${esc(a.title)}</b></span>`).join('')}</div>` : '<div class="pEmpty pfRank">ยังไม่มียศโชว์ ลองทำงาน ตกปลา หรือเข้าเกมทุกวัน</div>'}<details class="prefGroup"><summary>✨ ${window.LT_LANG === 'en' ? 'Showcase & sharing' : 'หน้าโชว์และการแชร์'}</summary><div class="showEdBtn" style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">${B('✏️ แก้ไขหน้าโชว์', { fn: 'showEd' })}${B('📸 การ์ดอวดตัวละคร', { fn: 'shareProf' }, 'primary')}${B('🔮 การ์ดตัวตนของฉัน', { fn: 'openPersona' }, 'good')}${B('✨ ออร่าเดิน', { fn: 'open', kind: 'auras' }, 'primary')}</div></details>
        ${dreamLink('profile')}
        ${G.photo ? `<div class="grid2" style="margin:4px 0">${B(`📔 อัลบั้มเมือง ${Object.keys(me.alb || {}).length}/${G.photo.album.length}`, { fn: 'open', kind: 'album' })}${me.pph?.length ? B(`🖼️ รูปที่ช่างถ่ายให้ ${me.pph.length}`, { fn: 'mtab', set: { pfPh: p.pfPh ? 0 : 1 } }) : ''}</div>` : ''}
        ${p.pfPh && me.pph?.length ? `<div class="albG">${me.pph.map(x => `<div class="albC"><b>📷</b>${esc(x.by)}<i>${'⭐'.repeat(x.s)}</i></div>`).join('')}</div>` : ''}
        <div class="item"><div class="nm">💰 ทรัพย์สินรวม<small>${money(me.worth)}</small></div></div>`;
    }
    case 'mail': {
      if (!p.read) { p.read = 1; if ((me.mailN || 0) > 0) send({ t: 'mailread' }); }
      const rows = mailList.map(x => `<div class="mailItem ${x.read ? '' : 'new'}"><small>${x.read ? '' : '🆕 '}จาก <b>${esc(x.from)}</b> · ${new Date(x.t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}</small><p style="white-space:pre-wrap">${esc(x.text)}</p>${x.gift ? (x.got ? '<div class="sub">✅ รับของขวัญแล้ว</div>' : B(`🎁 รับของขวัญ${x.gift.eggs ? ` 🥚x${x.gift.eggs}` : ''}${x.gift.gems ? ` 💎${x.gift.gems}` : ''}${x.gift.outfit ? ` 🎽 ${ofName(G.outfitDefs[x.gift.outfit])}` : ''}`, { t: 'mailclaim', id: x.id }, 'primary')) : ''}
        <div class="rowf" style="margin-top:4px">${B('↩️ ตอบกลับ', { fn: 'mailReply', to: x.from })}${B('🗑️', { t: 'maildel', id: x.id }, 'warn')}</div></div>`).join('');
      const names = [...new Set([...(me.friends || []).map(f => f.n), ...[...P.values()].filter(x => !x.npc && x.id !== myId).map(x => x.name)])];
      return `<h2>📬 กล่องจดหมาย</h2><div class="sub">ส่งถึงผู้เล่นคนไหนก็ได้ด้วยชื่อตัวละคร แม้เขาจะออฟไลน์ เก็บได้ 50 ฉบับล่าสุด</div>
        <details class="prefGroup" ${p.to || p.sent || !mailList.length ? 'open' : ''}><summary>✍️ เขียนจดหมาย</summary>
        <input id="mailTo" maxlength="16" list="mailNames" placeholder="ชื่อผู้รับ" value="${esc(p.to || '')}"><datalist id="mailNames">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
        <textarea id="mailText" maxlength="500" placeholder="ข้อความ..."></textarea>${B('📨 ส่งจดหมาย', { fn: 'mailSend' }, 'primary big')}${p.sent ? `<div class="jobbox ok">✅ ส่งข้อความแล้ว (ถึง ${esc(p.sent)})</div>` : ''}
        </details><div class="secT">📥 จดหมายของคุณ (${mailList.length})</div>${rows || '<div class="sub">ยังไม่มีจดหมาย</div>'}`;
    }
    case 'phone': return phonePanel(p);
    case 'rank': {
      const R = G.rich || [], n0 = Date.now() + clockOff, d0 = new Date(n0 + 7 * 3600e3), end = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate()) - 7 * 3600e3 + (7 - (d0.getUTCDay() + 6) % 7) * 864e5;   // next Monday 00:00 (Thai time)
      const left = Math.max(0, end - n0), dd = Math.floor(left / 864e5), hh = Math.floor(left % 864e5 / 3600e3);
      const rt = p.rt || 'rich', T = (k, l, set) => B(l, { fn: 'open', kind: 'rank', set: { rt: k } }, rt === k ? 'primary' : '');
      const tabs = `<div class="rkTabs">${T('rich', '💰 เศรษฐี')}${T('fish', '🎣 สถิติปลา')}${T('job', '💼 แยกอาชีพ')}${B('🏴 แก๊ง', { fn: 'openGang' })}</div>`;
      const job = r => r.c && G.careers[r.c] ? `${CAREER_ICON(r.c)} ${esc(G.careers[r.c].name || r.c)}` : 'ว่างงาน';
      const gang = r => r.g ? `<span style="color:${esc(r.g.col || '')}">${esc(r.g.i || '🏴')}</span> ${esc(r.g.n)}` : '<i>ไม่มีแก๊ง</i>';
      const val = r => rt === 'rich' ? money(r.w) : rt === 'fish' ? `${r.fr ? `🏆 ${r.fr} สถิติ · ` : ''}${(r.fk || 0).toFixed(2)} กก.` : `Lv ${r.lv}`;
      const nm = r => `${esc(r.name)}${r.on ? ' <span class="rkOn">●</span>' : ''}`;
      const pod = L => { if (!L.length) return '<div class="sub">ยังไม่มีข้อมูล</div>';
        const card = (r, i) => r ? `<div class="rkPod p${i + 1}"><div class="rkMed">${['🥇', '🥈', '🥉'][i]}</div><div class="rkCard">${i ? '' : '<i class="rkSpk s1"></i><i class="rkSpk s2"></i><i class="rkSpk s3"></i>'}${r.ch ? `<canvas class="rkCh" data-rkch="${esc(JSON.stringify(r.ch))}" width="72" height="96"></canvas>` : ''}<b>${nm(r)}</b><small>${job(r)}</small><small>${gang(r)}</small>${r.ti ? `<small class="rkTi">«${esc(r.ti)}»</small>` : ''}<em>${val(r)}</em></div><div class="rkStep">${i + 1}</div></div>` : '<div class="rkPod"></div>';
        return `<div class="rkPodium">${card(L[1], 1)}${card(L[0], 0)}${card(L[2], 2)}</div><div class="rkList">${L.slice(3).map((r, i) => `<div class="rkRow"><span class="rkN">${i + 4}</span><div><b>${nm(r)}</b><small>${job(r)} · ${gang(r)}</small></div><em>${val(r)}</em></div>`).join('')}</div>`; };
      if (rt === 'job') { const C = wd?.lbc || {};
        return `<h2>🏆 อันดับ</h2>${tabs}<div class="sub">3 อันดับแรกของแต่ละอาชีพ · ดูจากเลเวลงาน</div>${Object.keys(G.careers).filter(c => C[c]?.length).map(c => `<div class="secT">${CAREER_ICON(c)} ${esc(G.careers[c].name || c)}</div><div class="rkList">${C[c].map((r, i) => `<div class="rkRow"><span class="rkN">${['🥇', '🥈', '🥉'][i]}</span><div><b>${nm(r)}</b><small>${gang(r)}</small></div><em>Lv ${r.lv}</em></div>`).join('')}</div>`).join('') || '<div class="sub">ยังไม่มีข้อมูล</div>'}`; }
      if (rt === 'fish') return `<h2>🏆 อันดับ</h2>${tabs}<div class="sub">🎣 นับจำนวนสถิติปลาของเมืองที่ถือครอง (ปลาหนักสุดของชนิดนั้น) ถ้าเท่ากันดูปลาตัวหนักสุดที่เคยตกได้</div>${pod(wd?.lbf || [])}<div class="rowf">${B('📜 ดูสถิติปลาแต่ละชนิด', { fn: 'fishRecs' })}</div>`;
      const prize = R.length ? `<div class="jobbox">🎁 <b>รางวัลประจำสัปดาห์</b> (แจกทุกวันจันทร์ 00:00 ทางจดหมาย ✉️ · อีก ${dd ? dd + ' วัน ' : ''}${hh} ชม.)<br>🥇 💎${R[0]} + ฉายา 💰 เศรษฐีอันดับ 1 ของเมือง 7 วัน · 🥈 💎${R[1]} · 🥉 💎${R[2]} · อันดับ 4–${R.length} 💎${R[3]}</div>` : '';
      return `<h2>🏆 อันดับ</h2>${tabs}${eerRank0()}${pod(wd?.lb || [])}${prize}<div class="sub">นับเงินสด + เงินฝาก + ทรัพย์สิน · วัดอันดับตอนแจกรางวัล</div>`;
    }
    case 'chat':
      return `<h2>💬 แชท</h2><div class="tabs">${B('💬 รวม', { fn: 'chatTab', tab: 'all' }, chatTab === 'all' ? 'primary' : '')}${B('🌐 แชทโลก', { fn: 'chatTab', tab: 'world' }, chatTab === 'world' ? 'primary' : '')}${B('👥 คนใกล้ๆ', { fn: 'chatTab', tab: 'near' }, chatTab === 'near' ? 'primary' : '')}</div>
        <div class="sub">${chatTab === 'all' ? 'แชทโลก + คนใกล้ๆ + ข้อความระบบ รวมกัน · พิมพ์ที่นี่ = ส่งเข้าแชทโลก' : chatTab === 'world' ? 'ทุกคนในเมืองอ่านได้ ไม่ขึ้นบนหัว (ส่งได้ทุก 3 วินาที)' : 'ข้อความจะลอยเป็นบับเบิ้ลบนหัว เฉพาะคนที่อยู่ใกล้คุณ (~14 ช่อง) เท่านั้นที่เห็น'}</div><div id="chatMsgs">${chatHtml()}</div><form id="chatForm" class="rowf"><input id="chatIn" maxlength="120" placeholder="${chatTab === 'world' || chatTab === 'all' ? 'พิมพ์ถึงทุกคน...' : 'พิมพ์ข้อความ...'}" autocomplete="off"><button class="primary" type="submit">ส่ง</button></form>`;
    case 'screen': {
      const fsOn = !!document.fullscreenElement, canFs = !!document.documentElement.requestFullscreen;
      return `<h2>⛶ หน้าจอ</h2><div class="sub">${canFs ? 'เต็มจอซ่อนแถบเบราว์เซอร์ · แนวนอนจะล็อกจอให้เป็นแนวนอน (มือถือ Android)' : 'iPhone/iPad ใช้เต็มจอจากเบราว์เซอร์ไม่ได้: กดปุ่มแชร์ ⬆️ → "เพิ่มไปยังหน้าจอโฮม" แล้วเปิดเกมจากไอคอนจะเต็มจอ · หมุนเครื่องเป็นแนวนอนได้เลย'}</div>
        <div class="grid2">${B(fsOn ? '↙️ ออกจากเต็มจอ' : '⛶ เต็มจอ', { fn: 'fs', mode: fsOn ? 'exit' : 'full' }, fsOn ? '' : 'primary', !canFs)}${B('🔄 เต็มจอ + แนวนอน', { fn: 'fs', mode: 'landscape' }, 'good', !canFs)}</div>
        ${fsOn ? B('📱 แนวตั้ง (ปลดล็อกการหมุน)', { fn: 'fs', mode: 'free' }, 'big') : ''}`;
    }
    case 'keys': {
      const K = (k, d) => `<div class="keyRow"><span>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}</span><em>${d}</em></div>`;
      return `<h2>⌨️ เล่นบนคอม</h2><div class="sub">ใช้ได้ทั้งคีย์บอร์ดและเมาส์ · กด <kbd>H</kbd> เพื่อเปิดหน้านี้อีกครั้ง</div><div class="keyGrid">
        ${K('W A S D', 'เดิน (หรือปุ่มลูกศร)')}${K('Shift', 'กดค้างเพื่อวิ่ง')}${K('E Space', 'ใช้งาน / เข้าอาคาร / ดึงเบ็ด')}${K('F', 'คุยกับคนใกล้ๆ')}
        ${K('R', 'นั่งพัก')}${K('Enter T', 'พิมพ์แชท')}${K('B I', 'กระเป๋า')}${K('P', 'มือถือ')}
        ${K('M', 'แผนที่')}${K('Q', 'เควสต์')}${K('Esc', 'ปิดหน้าต่าง')}${K('H', 'คีย์ลัด (หน้านี้)')}${K('V', '👁️ ซ่อน/แสดงปุ่มทั้งหมด (ถ่ายรูป)')}
        ${K('🖱️คลิก', 'คลิกพื้นเพื่อเดินไปตรงนั้น · คลิกคนเพื่อดูข้อมูล')}${K('🖱️กดค้าง', 'เดินตามเมาส์')}${K('🖱️ล้อ', 'ซูมเข้า/ออก')}</div>`;
    }
    case 'help':
      return `<h2>❔ วิธีเล่น</h2><div class="sub" style="font-size:14px;line-height:1.7">
        👣 <b>เดิน</b>: มือถือแตะค้างแล้วลาก · เปิด 🗺️ แผนที่แล้ว<b>แตะสถานที่</b> ตัวละครจะเดินไปเอง (มีเส้นนำทาง) · แตะตัวคนอื่นเพื่อดูข้อมูล · คอม WASD/ลูกศร<br>
        🟡 <b>ปุ่มใหญ่</b>: แตะ = เข้าอาคาร/ใช้งาน/ดึงเบ็ด (คอม: E) · <b>กดค้าง = วิ่ง</b> (คอม: Shift) · ออกจากอาคารแค่เดินลงไปที่พรมหน้าประตู · 💬 <b>คุย</b> กับคนใกล้ๆ (F) · 😌 <b>พัก</b> (R) · 😀 อิโมจิบนหัว<br>
        💰 <b>เริ่มต้นไม่มีเงิน?</b> ซื้อเบ็ดที่สมาคมประมงแล้ว<b>ตกปลาขาย</b> · ทุ่นจมแล้วกดตวัด เย่อปลาเข้าฝั่ง แล้วยกตอนมันโผล่<br>
        💼 <b>หางาน</b>: คุยกับ NPC เจ้าหน้าที่ (💬) ที่ยืนข้างเคาน์เตอร์ของแต่ละที่ · เปลี่ยนงานแล้วรอ 5 นาที<br>
        🎓 <b>เรียน</b>: ลงทะเบียนที่มหาวิทยาลัย แล้วนั่งที่โต๊ะเรียน 1 ชั่วโมงในเกม = 1 คาบ ได้ EXP อาชีพทุกคาบ · 🪪 ใบขับขี่สอบที่โชว์รูมรถ ใช้ได้ตลอดชีพ<br>
        🕐 <b>เวลา</b>: 1 วันในเกม = ${Math.round(G.dayMs / 60000)} นาทีจริง (1 ชั่วโมงในเกม ≈ 1 นาที 45 วิ) · ร้านต่างๆ มีเวลาเปิด-ปิด<br>
        😌 <b>พัก</b>: นั่งพักหลับตาแก้ง่วง · พลังงาน/เลือดคืนได้ที่ 🎡 สวนสนุก หรือ 🛏️ เตียงในบ้าน<br>
        ❤️ <b>สุขภาพ</b>: หิวนานเลือดลด · ป่วยต้องหาหมอ · แตะแถบสถานะเพื่อดูวิธีเพิ่ม<br>
        🍱 <b>ตุนอาหาร</b>: ซื้อใส่กระเป๋าที่ร้านอาหาร แล้วกด "ใช้" ในกระเป๋าตอนหิว<br>
        👥 <b>เพื่อน</b>: คุยกับคนอื่นแล้ว "📱 ขอเบอร์" (ปฏิเสธ 2 ครั้ง ต้องรอ 10 นาที) · ดูเพื่อนที่ออนไลน์ที่เมนู 👥<br>
        💤 ไม่ได้แตะจอ 2 นาที จะขึ้นว่า "ไม่อยู่"</div>
        <div class="grid2" style="margin-top:8px">${B('📖 ดูบทช่วยสอน', { fn: 'tut' })}${B('🗺️ เปิดแผนที่', { fn: 'map' })}</div>`;
    case 'fbprof': {   // 📘 a post writer's profile from the lifebook feed (works when they're offline too)
      const inf = fbInfo.get(p.iid), back = B('← กลับฟีด', { fn: 'social', k: 'ideas' });
      if (!inf) return `${back}<div class="sub">กำลังโหลด...</div>`;
      return `${back}<h2>${inf.adm ? '👑 ' : ''}${esc(inf.name)} <span class="tag">${inf.on ? '🟢 ออนไลน์' : '⚪ ออฟไลน์'}</span></h2>
        <div class="prof"><span class="phWrap"><img class="ph phZoom" src="${facePic(inf.pic, inf.name, inf.sh?.g, inf.avp, inf.sh)}"${avSt(inf.pic, inf.name, inf.avp)} alt="">${frameHtml(inf.fr ?? -1, 124)}</span><div class="pi">
        <div>${CAREER_ICON(inf.c)} ${G.careers[inf.c]?.name || 'ว่างงาน'} · Lv.${inf.lv || 1}</div><div>${titleHtml(inf.title, inf.tr)}</div>
        <small>💰 ${money(inf.worth)} · 🎣 Lv.${inf.fishLv} · อยู่ในเมือง ${inf.days} วัน${inf.home ? ' · 🏠 มีบ้าน' : ''}${inf.degree ? ' · 🎓' : ''}${inf.phone ? ` · 📱 ${inf.phone}` : ''}</small></div></div>
        ${inf.sh ? showCv(inf.sh) : ''}${inf.ach?.length ? `<div class="tchips">${inf.ach.map(([t, r]) => `<span class="rar${r}">🏅 ${esc(t)}</span>`).join('')}</div>` : ''}
        <div class="grid2" style="margin-top:8px">${inf.known ? B('✓ เพื่อนกันแล้ว', {}, 'good', true) : B('➕ เพิ่มเพื่อน', { t: 'fbadd', id: p.iid }, 'primary', !inf.on)}${B('✉️ ส่งจดหมาย', { fn: 'open', kind: 'mail', set: { to: inf.name } })}</div>
        ${inf.known || inf.on ? '' : '<div class="sub">เพิ่มเพื่อนได้ตอนเขาออนไลน์ (เขาต้องกดรับ) · ส่งจดหมายได้ตลอด</div>'}`;
    }
    case 'player': {
      const o = P.get(p.pid); if (!o) return '';
      const m = P.get(myId), d = m ? Math.hypot(o.x - m.x, o.y - m.y) : Infinity, far = d > 5.5;
      if (o.npc) {
        if (o.wk && o.desc) return `<h2>${esc(o.name)} <span class="tag">NPC</span></h2><div class="sub">${esc(o.desc)}</div>`;
        if (o.wk) return `<h2>${CAREER_ICON(o.c)} ${esc(o.name)} <span class="tag">NPC</span></h2><div class="sub">ทำงาน${G.careers[o.c]?.name || ''}แทน เพราะตอนนี้ไม่มีผู้เล่นทำงานนี้ออนไลน์${o.c === 'police' ? ' · สายตรวจจะวิ่งไล่จับคนที่ถูกแจ้งความ' : ''}</div>`;
        return `<h2>🏘️ ${esc(o.name)} <span class="tag">ชาวเมือง</span></h2><div class="sub">ชาวบ้านที่เดินไปมาในเมือง ทักทายกันได้ในแชท</div>`;
      }
      const fee = `<input id="feeIn" type="number" value="200" min="0" max="1000" style="width:90px">`;
      const known = (me.contacts || []).some(c => c.n === o.name);
      const inf = infoCache.get(o.id);
      const prof = `<div class="prof"><span class="phWrap"><img class="ph phZoom" title="แตะเพื่อดูรูปใหญ่" src="${facePic(inf?.pic, o.name, o.g, inf?.avp, o)}"${avSt(inf?.pic, o.name, inf?.avp)} alt="">${frameHtml(inf?.fr ?? -1, 124)}</span><div class="pi">
        <div class="pfJob">${CAREER_ICON(o.c)} ${G.careers[o.c]?.name || 'ว่างงาน'} · Lv.${o.lv || 1}${inf && inf.plk != null ? B(`${inf.plkT ? '💗' : '❤️'} ${inf.plk}`, { t: 'plike', id: o.id }, 'plkBadge' + (inf.plkT ? ' on' : '')) : ''}</div><div>${eerTitle(titleHtml(o.title, o.tr), o)}</div>
        ${inf ? `<small>💰 ${money(inf.worth)} · 🎣 Lv.${inf.fishLv} · อยู่ในเมือง ${inf.days} วัน${inf.home ? ` · 🏠 บ้าน #${inf.home}` : ''}${inf.degree ? ' · 🎓' : ''}${inf.phone ? ` · 📱 ${inf.phone}` : ''}</small>` : '<small>กำลังโหลด...</small>'}</div></div>
        ${inf?.gear?.length ? `<div class="tchips">${inf.gear.map(([t, lv]) => `<span style="color:${GSTAR(lv)}">${G.gear?.types[t]?.icon || ''} ${esc(G.gear?.types[t]?.name || t)} +${lv}</span>`).join('')}</div>` : ''}
        ${inf?.sh ? showCv(inf.sh) : ''}${inf?.ach?.length ? `<div class="tchips">${inf.ach.slice(0, 3).map(([t, r]) => `<span class="rar${r}">🏅 ${esc(t)}</span>`).join('')}</div>` : ''}`;
      const back = p.from === 'friends' ? B('← กลับรายชื่อ', { fn: 'open', kind: 'friends' }) : '';
      return `${back}<h2>${o.adm ? '👑 ' : ''}${esc(o.name)}${o.gg ? ` <span class="tag" style="background:${esc(o.gg[2])};color:${/e8c83a|e8913a/.test(o.gg[2]) ? '#2a1a05' : '#fff'}">${esc(o.gg[0])} ${esc(o.gg[1])}</span>` : ''}${o.afk ? ' <span class="tag">💤 ไม่อยู่</span>' : ''}</h2>${prof}
        <div class="grid2" style="margin-bottom:6px">${inf && inf.plk != null ? B(inf.plkT ? `💗 ${inf.plk} ไลค์ · ส่งแล้ววันนี้` : `❤️ กดหัวใจ · ${inf.plk} ไลค์`, { t: 'plike', id: o.id }, inf.plkT ? '' : 'good', !!inf.plkT) : ''}${B('✉️ ส่งจดหมาย', { fn: 'open', kind: 'mail', set: { to: o.name } })}</div>
        ${far ? '<div class="sub">⚠️ อยู่ไกลเกินไป เดินเข้าไปใกล้ๆ ก่อน</div>' : ''}
        <div class="grid2" style="margin-bottom:6px">${B('🤝 แลกเปลี่ยน', { fn: 'tradeReq', to: o.id }, 'primary', far)}${B(known ? '✓ เพื่อนกันแล้ว' : '➕ เพิ่มเพื่อน', { t: 'req', kind: 'phone', to: o.id }, 'good', far || known)}</div>
        ${o.c === 'photographer' ? `<div class="jobbox">📸 <b>จ้างถ่ายรูป</b> · ค่าจ้าง <input id="phFee" type="number" value="300" min="${G.photo?.fee[0] || 100}" max="${G.photo?.fee[1] || 5000}" style="width:90px"> ${B('📸 จ้าง', { fn: 'phHire', id: o.id }, 'good', far)}<br><small>ยืนใกล้กัน · เงินถูกหักเมื่อช่างภาพรับงาน · ภาพเบลอคืนเงิน · รูปไปอยู่ในโปรไฟล์คุณ</small></div>` : ''}
        ${o.jl ? `<div class="jobbox">🔒 ${esc(o.name)} ติดคุกอยู่${B('💸 ประกันตัวให้', { t: 'bail', id: o.id }, 'good', !!me.jail)}</div>` : o.wd && !me.crook ? `<div class="jobbox">🚨 ติดหมายจับ ${'⭐'.repeat(o.wd)}${B('🚔 จับกุม', { t: 'arrest', id: o.id }, 'primary', far)}</div>` : ''}
        ${me.mod && !o.adm ? `<div class="grid2" style="margin-bottom:6px">${B('🛡️🔇 ปิดเสียง', { fn: 'modMute', to: o.id, n: o.name }, 'warn')}${B('🛡️👢 เตะออก', { fn: 'modKick', to: o.id, n: o.name }, 'bad')}</div>` : ''}
        ${o.jl || me.jail ? '' : `<div class="grid2" style="margin-top:6px">${B('👛 ล้วงกระเป๋า', { t: 'crime', k: 'pick', id: o.id }, 'bad', far)}${B('👊 ทำร้าย', { t: 'crime', k: 'hit', id: o.id }, 'bad', far)}</div><div class="sub">😈 ทำผิด = ค่าความดีลด + ติดหมายจับ ⭐ ตำรวจจับเข้าคุก</div>`}
        ${o.veh && G.shop.vehicles[o.veh] && G.shop.vehicles[o.veh].kind !== 'heli' && !G.shop.vehicles[o.veh].mount && o.veh !== 'escoot' ? `<div class="jobbox">${G.shop.vehicles[o.veh].kind === 'moto' ? '🛵' : '🚗'} ${esc(o.name)} กำลังขี่${esc(G.shop.vehicles[o.veh].name)}${B(me.pass === o.id ? '🚶 ลงรถ' : G.shop.vehicles[o.veh].kind === 'moto' ? '🛵 ซ้อนท้าย' : '🚗 ขึ้นรถ', me.pass === o.id ? { t: 'hopoff' } : { t: 'req', kind: 'hop', to: o.id }, 'good', far && me.pass !== o.id)}</div>` : ''}
        ${job('doctor') ? `<div class="rowf" style="margin-top:8px">ค่ารักษา ${fee} ${B('💉 เสนอปฐมพยาบาล', { fn: 'heal', to: o.id }, 'good', far)}</div>` : ''}
        ${o.c === 'monk' ? `<div class="jobbox">🙏 ใส่บาตรพระ · เลือกอาหารในกระเป๋า ได้บุญ ความสุขเพิ่ม และได้รับพร 10 นาที<div class="rowf" style="margin-top:6px;flex-wrap:wrap;gap:4px">${Object.entries(me.inv).filter(([id, q]) => q > 0 && G.items[id]?.eat?.hunger > 0).slice(0, 6).map(([id]) => B(`${G.items[id].icon} ${G.items[id].name}`, { t: 'alms_give', to: o.id, item: id }, 'good', far)).join('') || '<small>ไม่มีอาหารในกระเป๋า · ซื้อข้าวต้มมัด/ขนมไทยที่ร้านค้าวัดได้</small>'}</div></div>` : ''}
        ${o.c === 'beggar' ? `<div class="jobbox">🥣 ขอทาน · บริจาคแล้วอิ่มบุญ ความสุขเพิ่ม<div class="rowf" style="margin-top:6px"><input id="donIn" type="number" value="20" min="1" style="width:90px"> ${B('🙏 บริจาค', { fn: 'donate', to: o.id }, 'good', far)}</div></div>` : ''}
        <div class="grid2" style="margin-top:10px">${B((me.blk || []).includes(o.name) ? '🔓 เลิกบล็อก' : '🔇 บล็อก', { fn: 'block', to: o.id, n: o.name })}${B('🚩 รายงาน', { fn: 'report', to: o.id, n: o.name }, 'bad')}</div>`;
    }
    case 'gang': return gangPanel(p);
    case 'mayor': return mayorPanel();
    case 'ideas': return ideasPanel(p);
    case 'gidea': return gideaPanel(p);
    case 'grev': {
      const V = window.GREV || { list: [], avg: 0, n: 0, mine: null };
      const curS = p.stars || V.mine?.stars || 5;
      const starsHtml = [1, 2, 3, 4, 5].map(s => `<button class="${s <= curS ? 'on' : ''}" data-m='{"fn":"grevStar","s":${s}}'>${s <= curS ? '⭐' : '☆'}</button>`).join('');
      const ago = t => { const m = Math.max(0, Math.round((Date.now() + (clockOff || 0) - t) / 60e3)); return m < 1 ? 'เมื่อกี้' : m < 60 ? `${m} นาทีที่แล้ว` : m < 1440 ? `${Math.floor(m / 60)} ชม.ที่แล้ว` : `${Math.floor(m / 1440)} วันที่แล้ว`; };
      const cards = (V.list || []).map(r => `<div class="grevCard">
        <div class="gTop"><b>${esc(r.name)} <span class="tag">${CAREER_ICON(r.c)} ${G.careers?.[r.c]?.name || ''}</span></b><span class="gStars">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</span></div>
        <div class="gTxt">${esc(r.text)}</div>
        <div class="gFoot"><span>${ago(r.t)}</span><div class="rowf">${B(`👍 ${r.likes || 0}`, { t: 'grev', op: 'like', id: r.id }, r.liked ? 'primary' : '')}${(r.mine || me.admin || me.mod) ? B('🗑️', { t: 'grev', op: 'del', id: r.id }) : ''}</div></div>
      </div>`).join('');
      return `<div class="grevAvg"><div><b>⭐ ${V.n ? V.avg.toFixed(1) : '—'}</b> <small>/ 5.0</small><div style="font-size:12px">จากรีวิวผู้เล่นทั้งหมด <b>${V.n}</b> คน</div></div><div style="font-size:26px">🎮</div></div>
        <div class="jobbox"><b>✍️ รีวิวเกม Lifetown ที่นี่</b><div class="sub">ให้คะแนนดาวและเขียนความรู้สึกหรือคำแนะนำให้ทีมงานและเพื่อนๆ อ่านได้เลย</div>
          <div class="grevPick">${starsHtml}</div>
          <textarea id="grevTxt" rows="2" maxlength="240" placeholder="ชอบอะไร อยากให้เพิ่มอะไร เขียนรีวิวได้เลย..." style="width:100%;box-sizing:border-box;border-radius:8px;padding:7px;border:1px solid #cbb68a;font-family:inherit">${esc(p.draft ?? V.mine?.text ?? '')}</textarea>
          <div class="rowf" style="margin-top:6px">${B(V.mine ? '💾 อัปเดตรีวิวของฉัน' : '⭐ ส่งรีวิวเกม', { fn: 'grevPost' }, 'primary')}</div>
        </div>
        ${cards || '<div class="sub" style="margin-top:10px">ยังไม่มีรีวิวเลย มาเขียนรีวิวคนแรกให้ Lifetown กันเถอะ!</div>'}`;
    }
    case 'lotto': return lottoPanel();
    case 'invite': return invitePanel();
    case 'friends': {
      const canMod = !!(me.mod || me.admin);
      const byN = canMod ? new Map([...P.values()].filter(x => !x.npc).map(x => [x.name, x])) : null;
      const fr = (me.friends || []).slice().sort((a, b) => (b.fav || 0) - (a.fav || 0) || b.on - a.on || (b.lastOff || 0) - (a.lastOff || 0));
      const rows = fr.filter(f => !p.availableOnly || (f.on && !f.afk)).map(f => { const po = f.on && canMod ? byN.get(f.n) : null; return itemRowRaw(f.on ? (f.afk ? '🌙' : '🟢') : '⚪', `${f.fav ? '⭐ ' : ''}${esc(f.n)}`, f.on ? `${f.afk ? 'ไม่อยู่หน้าจอ · ' : 'ออนไลน์ · '}${esc(f.where)}` : friendSeenTxt(f.lastOff), f.on ? `<div class="col2">${B('📞 โทร', { t: 'call', phone: f.p }, 'good', !!call)}${po ? B('👤 โปรไฟล์', { fn: 'modProf', pid: po.id }) : ''}${f.home === 1 ? B('🏡 ไปเที่ยวบ้าน', { t: 'visit', p: f.p }) : ''}</div>` : ''); }).join('');
      const names = new Set(fr.map(f => f.n));
      const others = [...P.values()].filter(x => !x.npc && x.id !== myId && !names.has(x.name));
      const orow = others.map(x => itemRowRaw(x.afk ? '🌙' : '🟢', `${x.adm ? '👑 ' : ''}${esc(x.name)} <span class="tag">${CAREER_ICON(x.c)} ${G.careers[x.c]?.name || ''}</span>`, `${AREA[areaOf(x.x, x.y)?.id]?.name || areaOf(x.x, x.y)?.label || ''}${x.afk ? ' · ไม่อยู่หน้าจอ' : ''}`, canMod ? B('👤 โปรไฟล์', { fn: 'modProf', pid: x.id }) : '')).join('');
      const onN = fr.filter(f => f.on).length;
      const goal = COOPV && !COOPV.done ? `<div class="jobbox">🤝 ${tr('เป้าหมายร่วมของเมือง')} · ${esc(tr(COOPV.name))} ${COOPV.got}/${COOPV.n}
        <div class="sub">${tr('อีกเท่าไรถึงขั้นต่ำส่วนตัว')} · ${Math.max(0, COOPV.min - COOPV.me)} ${esc(tr(COOPV.unit))}</div></div>` : '';
      return `<h2>👥 เพื่อน</h2><div class="sub">เพื่อนออนไลน์ ${onN}/${fr.length} คน · เพิ่มเพื่อนได้โดยกด 💬 คุย กับเขาแล้ว "📱 ขอเบอร์"</div>
        ${goal}${B(tr(p.availableOnly ? 'ดูเพื่อนทั้งหมด' : 'เฉพาะเพื่อนออนไลน์ที่ไม่ AFK'), { fn: 'open', kind: 'friends', set: { soc: p.soc, availableOnly: !p.availableOnly } })}
        <div class="list">${rows || '<div class="sub">' + tr(p.availableOnly ? 'ไม่มีเพื่อนที่พร้อมตอนนี้' : 'ยังไม่มีเพื่อนในรายชื่อ') + '</div>'}</div>
        <div class="secT">🌐 ผู้เล่นอื่นที่ออนไลน์ตอนนี้ (${others.length})</div><div class="list">${orow || '<div class="sub">ไม่มี</div>'}</div>`;
    }
    case 'bug':
      return `<h2>🐞 แจ้งบัค / ปัญหา</h2><div class="sub">เล่าว่าเกิดอะไรขึ้น ทำอะไรอยู่ตอนนั้น (ระบบจะแนบตำแหน่งและรุ่นเครื่องให้อัตโนมัติ)</div>
        <textarea id="bugIn" maxlength="600" placeholder="เช่น เดินเข้าโรงพยาบาลแล้วตัวละครติดผนัง..."></textarea><div id="bugPrev">${bugPrev()}</div>${B('📷 แนบรูป (ไม่บังคับ)', { fn: 'bugPic' })}${B('📨 ส่งรายงาน', { fn: 'bug' }, 'primary big')}
        <div class="jobbox" style="margin-top:10px">🆘 ตัวติด เดินไม่ได้ หรือกดอะไรก็ไม่ทำงาน? กดปุ่มนี้ พากลับจัตุรัสกลางเมือง (ใช้ได้ทุก 1 นาที)${B('🆘 ตัวติด พากลับเมือง', { t: 'rescue' }, 'warn')}</div>`;
    case 'god': {
      if (!me.admin) return '';
      const g = me.god || {};
      const bl = bugList ? (bugList.length ? bugList.map(b => `<div class="bugItem">${esc(b.text)}<small>${esc(b.by)} · ${esc(b.where)} · ${new Date(b.t).toLocaleString('th-TH')}${b.img ? `<br><img class="zoomImg" src="${b.img}" alt="" style="max-width:100%;max-height:220px;border-radius:8px;margin-top:4px;cursor:zoom-in">` : ''}${b.st ? `<br><code style="font-size:10px;opacity:.7">${esc(b.st)}</code>` : ''}</small>${b.done ? '<small style="color:var(--ok)">✅ แจ้งผู้เล่นแล้ว</small>' : B('✅ ตอบกลับว่าแก้แล้ว', { fn: 'bugReply', bt: b.t, login: b.login || '' }, 'good')}</div>`).join('') : '<div class="sub">ไม่มีรายงานบัค</div>') : '';
      const GT = [['quick', '⚡ ด่วน'], ['me', '🧍 ตัวฉัน'], ['look', '👀 หน้าตา'], ['event', '🎉 อีเวนต์'], ['admin', '📊 จัดการ'], ['review', '📝 รีวิว'], ['bug', `🐞 บัค${bugList?.length ? ` (${bugList.length})` : ''}`]];
      const tab = {
        quick: `<div class="grid2">${B('💯 สเตตัสเต็ม', { fn: 'god', op: 'fill' }, 'primary')}${B('💰 เงิน 999,999', { fn: 'god', op: 'money' }, 'primary')}</div><div class="grid2" style="margin-top:6px">${B('💎 เพชร +1,000', { fn: 'god', op: 'gems' }, 'primary')}</div>
          <div class="secT">🧍 ใช้บ่อย</div>
          <div class="setRow"><span><b>✨ วาร์ป</b><small>เปิดแล้วกด 🗺️ แผนที่ แตะตรงไหนก็วาร์ปไปที่นั่น</small></span>${B(g.warp ? 'เปิดอยู่' : 'ปิดอยู่', { fn: 'god', op: 'warp' }, g.warp ? 'good' : '')}</div>
          ${g.warp ? B('🗺️ เปิดแผนที่เพื่อวาร์ป', { fn: 'map' }, 'primary big') : ''}
          <div class="setRow"><span><b>👻 ล่องหน</b><small>คนอื่นมองไม่เห็นตัว ไม่ขึ้นในแผนที่/รายชื่อออนไลน์ (แชทใกล้ๆ ยังเห็นข้อความ)</small></span>${B(g.invis ? 'เปิดอยู่' : 'ปิดอยู่', { fn: 'god', op: 'invis' }, g.invis ? 'good' : '')}</div>
          <div class="setRow"><span><b>🛡️ ล็อกสเตตัสเต็ม</b><small>ไม่หิว ไม่ป่วย ไม่หมดสติ</small></span>${B(g.lock ? 'เปิดอยู่' : 'ปิดอยู่', { fn: 'god', op: 'lock' }, g.lock ? 'good' : '')}</div>
          <div class="setRow"><span><b>🏴 ทดสอบแก๊ง</b><small>แก๊งของคุณยึดย่านว่างที่ยืนอยู่ + คลัง 200,000 + จัดปาร์ตี้ได้อีก (กดซ้ำในย่านเดิม = ปล่อยย่าน)</small></span>${B('ยึด/ปล่อย', { fn: 'god', op: 'gangtest' })}</div>
          <div class="setRow"><span><b>⚡ ไม่มีคูลดาวน์</b><small>ทุกอย่างไม่ต้องรอ (เปลี่ยนงาน ตกปลา ฯลฯ)</small></span>${B(g.nocd ? 'เปิดอยู่' : 'ปิดอยู่', { fn: 'god', op: 'nocd' }, g.nocd ? 'good' : '')}</div>`,
        me: `<div class="setRow"><span><b>♾️ เงิน/เพชรไม่จำกัด</b><small>เปิดอยู่ = ซื้อได้ทุกอย่าง ปิด = กลับไปใช้เงินจริงของคุณ</small></span>${B(me.monInf ? 'เปิดอยู่' : 'ปิดอยู่', { fn: 'god', op: 'inf' }, me.monInf ? 'good' : '')}</div>
          <div class="secT">💰 ปรับเงินตัวเอง${me.monInf ? ' <small>(ปิดเงินไม่จำกัดก่อนจึงลด/ตั้งได้)</small>' : ''}</div><div class="rowf"><input id="godMoney" type="number" inputmode="numeric" min="0" placeholder="จำนวนเงิน เช่น 1000000"></div><div class="grid2">${B('➕ เพิ่ม', { fn: 'godMoney' }, 'primary')}${B('➖ ลด', { fn: 'godMoney', op: 'submoney' }, '', !!me.monInf)}${B('🎯 ตั้งเป็นจำนวนนี้', { fn: 'godMoney', op: 'setmoney' }, '', !!me.monInf)}</div>
          <div class="secT">🛠️ ความสามารถ</div><div class="setRow"><span><b>🏃 ความเร็ว x<span id="godSpdV">${(g.speed || 1).toFixed(1)}</span></b><small>เลื่อนปรับได้ 1–5 เท่า (กดค้างปุ่มวิ่งได้อีก)</small></span><input id="godSpd" type="range" min="1" max="5" step="0.5" value="${g.speed || 1}" style="width:130px"></div>
          <div class="setRow"><span><b>🚪 เข้าได้ทุกอาคาร</b><small>แม้ร้านปิด ปิดปรับปรุง หรือบ้านของคนอื่น · ไม่โดนไล่ออกตอนร้านปิด</small></span>${B(g.doors ? 'เปิดอยู่' : 'ปิดอยู่', { fn: 'god', op: 'doors' }, g.doors ? 'good' : '')}</div>
          <div class="setRow"><span><b>💼 ทำงานได้ทุกอาชีพ</b><small>ปิดแล้วจะทำได้เฉพาะงานของอาชีพตัวเองเหมือนผู้เล่นทั่วไป</small></span>${B(g.alljobs !== false ? 'เปิดอยู่' : 'ปิดอยู่', { fn: 'god', op: 'alljobs' }, g.alljobs !== false ? 'good' : '')}</div>`,
        look: `<div class="setRow"><span><b>🚻 เพศตัวละคร: ${me.gender === 'f' ? 'ผู้หญิง' : 'ผู้ชาย'}</b><small>แอดมินเท่านั้น · ชุดที่ใส่ได้เฉพาะอีกเพศจะถูกถอดออก</small></span>${B(me.gender === 'f' ? 'เปลี่ยนเป็นผู้ชาย' : 'เปลี่ยนเป็นผู้หญิง', { t: 'god', op: 'gender' })}</div><div class="secT">✏️ เปลี่ยนชื่อตัวเอง</div><div class="rowf"><input id="godName" maxlength="16" placeholder="ชื่อใหม่ 2–16 ตัว" value="${esc(me.name || '')}">${B('บันทึก', { fn: 'godName' }, 'good')}</div>
          <div class="setRow"><span><b>🌑 ชุดคลุมแอดมิน + ออร่า</b><small>ชุดเฉพาะแอดมิน ไม่มีขาย · ทุกคนเห็นออร่ารอบตัว</small></span>${B(g.cloak ? 'ใส่อยู่' : 'ซ่อนอยู่', { fn: 'god', op: 'cloak' }, g.cloak ? 'good' : '')}</div>
          <div class="setRow"><span><b>🕊️ ปีกนางฟ้า</b><small>ตอนบินปีกกระพือให้เอง · เปิดไว้ = มีปีกตอนเดินด้วย · ทุกคนเห็น</small></span>${B(g.wings ? 'ใส่อยู่' : 'ซ่อนอยู่', { fn: 'god', op: 'wings' }, g.wings ? 'good' : '')}</div>
          <div class="setRow"><span><b>🏛️ ลองชุดนายกเมือง</b><small>วงทอง เปลวไฟทอง และลิมูซีนนายก (ปกติได้เฉพาะนายกที่ชนะเลือกตั้ง)</small></span>${B(g.mayorTry ? 'เปิดอยู่' : 'ปิดอยู่', { fn: 'god', op: 'mayortry' }, g.mayorTry ? 'good' : '')}</div>
          <div class="setRow"><span><b>🏅 ฉายา «${esc(G.adminTitle || 'นายกเทศมนตรี')}»</b><small>ปิดแล้วบนหัวจะขึ้นฉายาจากความสำเร็จที่เลือกไว้แทน</small></span>${B(!g.notitle ? 'เปิดอยู่' : 'ปิดอยู่', { fn: 'god', op: 'notitle' }, !g.notitle ? 'good' : '')}</div>
          <div class="setRow"><span><b>🏷️ ซ่อนสีชื่อแอดมินบนหัว</b><small>ป้ายชื่อบนหัวเป็นแบบธรรมดา ไม่มีสีรุ้ง/มงกุฎ (คนอื่นก็เห็นแบบนี้) · ชื่อในแชทยังเป็นสีพิเศษ</small></span>${B(g.plain ? 'เปิดอยู่' : 'ปิดอยู่', { fn: 'god', op: 'plain' }, g.plain ? 'primary' : '')}</div>`,
        event: `<div class="secT">🧪 ทดสอบอีเวนต์</div><div class="setRow"><span><b>🏆 แข่งตกปลา</b><small>ปกติเริ่มเองทุกวัน 20:00 (15 นาที) · กดเพื่อเริ่มตอนนี้ หรือกดอีกครั้งเพื่อจบและส่งรางวัล</small></span>${B(FCS.on ? 'จบ' : 'เริ่ม', { fn: 'god', op: 'fishcomp' }, FCS.on ? 'bad' : 'primary')}</div>
          <div class="setRow"><span><b>🌧️ ให้ฝนตก</b><small>ฝนตก 4 นาที (ทดสอบร่ม/พืช) กดอีกครั้งเพื่อหยุด</small></span>${B(wd?.ev?.id === 'rain' ? 'หยุด' : 'เริ่ม', { fn: 'god', op: 'rain' }, wd?.ev?.id === 'rain' ? 'bad' : '')}</div>
          <div class="setRow"><span><b>🕵️ ทดสอบใครคือคนร้าย</b><small>เริ่มเลย (เตือน 20 วิ · รอบละ 1.5 นาที · 2 คนก็เล่นได้) กดอีกครั้งเพื่อหยุด</small></span>${B(CU.ph !== 'off' ? 'หยุด' : 'เริ่ม', { fn: 'god', op: 'culprit' }, CU.ph !== 'off' ? 'bad' : '')}</div>
          <div class="setRow"><span><b>🐺 ทดสอบคืนหมาป่า</b><small>เริ่มเลยตอนนี้ (เตือน 10 วิ · ยาว 2.5 นาที) กดอีกครั้งเพื่อหยุด</small></span>${B(WW.ph !== 'off' ? 'หยุด' : 'เริ่ม', { fn: 'god', op: 'werewolf' }, WW.ph !== 'off' ? 'bad' : '')}</div>
          <div class="setRow"><span><b>🎉 ทดสอบเทศกาล</b><small>เปิดให้ทุกคนเห็น 10 นาที (ของขวัญได้เฉพาะแอดมิน) กดอีกครั้งเพื่อปิด</small></span>${B('🎆 ปีใหม่', { fn: 'god', op: 'fest', id: 'newyear' }, wd?.fest?.id === 'newyear' ? 'good' : '')}${B('🧧 ตรุษจีน', { fn: 'god', op: 'fest', id: 'cny' }, wd?.fest?.id === 'cny' ? 'good' : '')}${B('💘 วาเลนไทน์', { fn: 'god', op: 'fest', id: 'valentine' }, wd?.fest?.id === 'valentine' ? 'good' : '')}</div>
          <div class="setRow"><span><b>🧟 ทดสอบคืนปล่อยผี</b><small>เริ่มเลยตอนนี้ (เตือน 15 วิ · ยาว 2.5 นาที) กดอีกครั้งเพื่อหยุด</small></span>${B(ZN.ph !== 'off' ? 'หยุด' : 'เริ่ม', { fn: 'god', op: 'zombie' }, ZN.ph !== 'off' ? 'bad' : '')}</div>
          <div class="secT">📣 ประกาศ</div><div class="setRow"><span><b>📣 โพสต์ข่าวลงเฟส</b><small>ได้ข้อความอัปเดตพร้อมลิงก์เกม ไปวางในกลุ่มเฟสได้เลย</small></span>${B('📋 เปิด', { fn: 'open', kind: 'fbpost' }, 'primary')}</div>`,
        review: revAdmin(),
        admin: `<div class="secT">📊 วัดผล</div>${B('📊 กราฟผู้เล่น / การกลับมาเล่น / รายได้', { fn: 'god', op: 'stats' }, 'primary')}
          <div class="secT">💎 เติมเงินจริง</div>${B('💎 ดูรายการเติมเงิน / ยอดขาย', { fn: 'openPayAdmin' }, 'primary')}
          <div class="secT">🔎 ค้นหาผู้เล่น ${B('🚩 ผู้เล่นน่าสงสัย', { fn: 'godSus' }, 'warn')}</div><div class="rowf"><input id="godFind" maxlength="20" placeholder="ไอดี / ชื่อในเกม / เบอร์">${B('ค้นหา', { fn: 'godFind' }, 'primary')}</div>${godFindHtml()}`,
        bug: `${bugErrs.length ? `<h3>🚨 error ของเซิร์ฟ (${bugErrs.length})</h3>` + bugErrs.map(r => `<div class="bugItem"><b>×${r.n}</b> [${esc(r.where)}] ${esc(r.msg)}<small>${esc(r.stack)}<br>ล่าสุด ${new Date(r.last).toLocaleString('th-TH')}</small></div>`).join('') : ''}<div class="grid2">${B('📥 โหลดรายงาน', { fn: 'god', op: 'bugs' })}${B('🗑️ ล้างทั้งหมด', { fn: 'god', op: 'bugclear' }, 'warn', !bugList?.length)}</div>${bl || '<div class="sub">กด 📥 โหลดรายงาน เพื่อดูรายการ</div>'}`,
      }[godTab] || '';
      return `<h2>👑 God mode</h2><div class="tabs" style="flex-wrap:wrap">${GT.map(([k, l]) => B(l, { fn: 'godTab', tab: k }, godTab === k ? 'primary' : '')).join('')}</div>
        ${tab}`;
    }
    case 'mod': {                                    // 🛡️ helpers: player reports, mute, kick (no money / god mode)
      if (!me.mod) return '';
      if (!modReps) send({ t: 'mod', op: 'reps' });
      const L = (modReps || []).map(b => `<div class="bugItem"${b.done ? ' style="opacity:.55"' : ''}><b>${esc(b.by)}</b> <small>${new Date(b.t).toLocaleString('th-TH')}${b.done ? ' · ✅ ดูแล้ว' + (b.by2 ? ' (' + esc(b.by2) + ')' : '') : ''}</small><div>${esc(b.text)}</div><small>📍 ${esc(b.where || '')}</small>
        <div class="grid2" style="margin-top:4px">${B('🔇 ปิดเสียง', { fn: 'modMute', login: b.rep, n: b.rep }, 'warn')}${B('👢 เตะ 10 นาที', { fn: 'modKick', login: b.rep, n: b.rep }, 'bad')}</div>${b.done ? '' : B('✅ ตรวจแล้ว', { fn: 'modDone', bt: b.t, login: b.login }, 'good')}</div>`).join('');
      return `<h2>🛡️ ผู้ช่วยดูแล</h2><div class="sub">ดูรายงานผู้เล่น · ปิดเสียง · เตะออก 10 นาที · เรื่องเงิน/เติมเพชร/แบนถาวร ส่งต่อแอดมิน</div>${B('🔄 โหลดใหม่', { fn: 'modReload' })}${L || '<div class="sub">ยังไม่มีรายงาน 🎉</div>'}`;
    }
    case 'transit': {
      const cur = STN(st), stops = (G.stations || []).filter(s => s.type === 'transit');
      const freeNb = nbActive(), fee = freeNb ? 0 : (cur?.fee || 5);
      const short = s => esc(s.label.replace(/^[^·]*·\s*/, ''));
      const tile = s => `<button class="trT k-${s.kind}" data-m="${esc(JSON.stringify({ fn: 'transitGo', from: st, to: s.id, kind: cur?.kind || s.kind }))}" ${!freeNb && me.money < fee ? 'disabled' : ''}><span class="ic">${s.icon}</span><b>${short(s)}</b><span class="pz">${fee ? money(fee) : 'ฟรี 🌱'}</span></button>`;
      const grp = (k, t) => { const L = stops.filter(s => s.id !== st && s.kind === k).sort((x, y) => x.label.localeCompare(y.label, 'th')); return L.length ? `<div class="secT">${t}</div><div class="grid2 trG">${L.map(tile).join('')}</div>` : ''; };
      const home = me.guest ? '' : `<button class="trHome" data-m="${esc(JSON.stringify({ fn: 'transitGo', from: st, to: 'home', kind: cur?.kind }))}" ${!me.hown || (!freeNb && me.money < fee) ? 'disabled' : ''}><span class="ic">🏠</span><span class="nm"><b>ส่งกลับบ้าน</b><small>${me.hown ? 'ถึงหน้าบ้านคุณทันที' : 'ยังไม่มีบ้าน · ซื้อ/เช่าที่สำนักงานอสังหาฯ ในหมู่บ้าน'}</small></span><span class="pz">${fee ? money(fee) : 'ฟรี 🌱'}</span></button>`;
      return `<h2>${cur?.icon || '🚌'} ${esc(cur?.label || 'จุดรับส่งรอบเมือง')}</h2><div class="sub">${cur?.kind === 'win' ? '🏍️ ซุ้มวินมอเตอร์ไซค์ · ถึงทันที' : '🚌 ป้ายรถเมล์สาย 99 · ถึงทันที'} ${freeNb ? '· <b>ฟรีสำหรับมือใหม่!</b>' : `· ค่าโดยสาร <b>${money(fee)}</b>`}</div>${home}${grp('win', '🏍️ วินมอไซค์')}${grp('bus', '🚌 รถเมล์สาย 99')}`;
    }
    case 'stalls': {
      const V = window.STALLSV || { list: [], mine: null, atSq: 0 };
      const mine = V.mine, inv = Object.entries(me.inv || {}).filter(([id, q]) => q > 0 && G.items[id] && !G.items[id].egg && !G.items[id].nosell);
      const ownedTh = me.stallThemes || ['classic'], curTh = me.stallTheme || 'classic';
      const thBar = `<div class="rowf" style="margin-top:6px;flex-wrap:wrap;gap:4px"><small style="opacity:.8">🎨 ธีมแผง:</small>${(me.stallThemeDefs || []).map(th => { const has = ownedTh.includes(th.id), on = curTh === th.id; const lbl = on ? `${th.icon} ${th.name} ✓` : has ? `${th.icon} ${th.name}` : `${th.icon} ${th.name} (${th.cur === 'gem' ? th.cost + '💎' : money(th.cost)})`; return B(lbl, { t: 'stalltheme', id: th.id }, on ? 'primary' : ''); }).join('')}</div>`;
      const hotBar = (wd?.hot || []).length ? `<div class="hotBar"><b>🔥 ขายดีวันนี้:</b>${wd.hot.map(h => { const it = G.items[h.id]; return it ? `<button class="hotChip" data-m='${JSON.stringify({ fn: 'hotPick', q: it.name })}'>${it.icon} ${esc(it.name)} <small>(${h.q})</small></button>` : ''; }).join('')}</div>` : '';
      const myBox = mine
        ? `<div class="jobbox ok"><b>🏮 แผงของคุณ: "${esc(mine.sign)}"</b> <span>(${mine.items.length}/3 รายการ)</span> ${B('ปิดแผง', { t: 'stall', op: 'close' })}
            ${stallSalesHtml(V.sales)}
            ${thBar}
            <div class="list" style="margin-top:6px">${mine.items.map(x => itemRow(x.item, B('เก็บคืน', { t: 'stall', op: 'rem', id: x.id }), `x${x.qty} · ชิ้นละ <b>${money(x.price)}</b> · ${tr('รับสุทธิต่อชิ้น')} ${money(Math.floor(x.price * .97))}`)).join('') || '<div class="sub">ยังไม่ได้วางของขาย</div>'}</div>
            ${mine.items.length < 3 && inv.length ? `<div class="rowf" style="margin-top:6px;flex-wrap:wrap;gap:4px"><select id="stItem" style="flex:1;min-width:120px">${inv.map(([id, q]) => `<option value="${id}">${esc(G.items[id].name)} (มี ${q} · สูงสุด ${G.items[id].base * 5})</option>`).join('')}</select><input id="stQty" type="number" min="1" value="1" style="width:54px" placeholder="จำนวน"><input id="stPrice" type="number" min="1" value="50" style="width:74px" placeholder="ราคา"><button id="stSubmit" class="good" data-m='{"fn":"stallAdd"}'>วางขาย</button></div><output class="sub" id="stNet"></output>` : ''}
          </div>`
        : `<div class="jobbox">${V.atSq ? `<div class="rowf"><input id="stSign" maxlength="24" placeholder="ตั้งชื่อป้ายแผงลอยของคุณ...">${B('🏮 ตั้งแผงลอย', { fn: 'stallOpen' }, 'primary')}</div>${thBar}` : '<div class="sub">📍 เดินไปที่ลานน้ำพุ/จัตุรัสกลางเมืองเพื่อตั้งแผงลอยขายของเอง (ค่าธรรมเนียมแค่ 3%!)</div>' + thBar}</div>`;
      const others = (V.list || []).filter(s => s.items.length > 0).map(s => `<div class="stallCard th-${esc(s.theme || 'classic')}"><div class="secT">🏮 ${esc(s.sign)} <small>โดย ${esc(s.name)}</small></div><div class="list">${s.items.map(x => itemRow(x.item, s.l === mine?.l ? '<small>แผงของคุณ</small>' : stallBuyHtml(s.l, x, p.stallPick), `เหลือ <b>${x.qty}</b> ชิ้น · ชิ้นละ ${money(x.price)}`)).join('')}</div></div>`).join('');
      return `<h2>🏮 ตลาดนัดแผงลอยชาวเมือง</h2><div class="sub">แผงขายของสดๆ จากผู้เล่นหน้าลานน้ำพุ ค่าธรรมเนียมแค่ 3% (ถูกกว่าตลาดกลาง)</div>${hotBar}${myBox}${others || '<div class="sub" style="margin-top:10px">ยังไม่มีแผงลอยเปิดขายตอนนี้ มาเปิดเป็นแผงแรกที่ลานน้ำพุเลย!</div>'}`;
    }
    case 'camera': return cameraHtml();   // 📸 public/jobgames.js
    case 'album': return albumHtml();
    case 'shabu': {   // 🍲 shabu pot at home: the owner sets it, everyone drops one ingredient, then eats together
      const V = window.SHB, pot = V?.pot, left = pot ? Math.max(0, Math.ceil((pot.until - Date.now() - clockOff) / 60e3)) : 0;
      const head = `<h2>🍲 หม้อชาบูกินด้วยกัน</h2><div class="sub">ทุกคนในบ้านใส่วัตถุดิบคนละ 1 อย่าง แล้วกินพร้อมกัน · กินแล้วเพดานพลังงานเพิ่ม 30 นาที ยิ่งคนใส่เยอะยิ่งเพิ่มเยอะ (1 คน +10 · 2 คน +15 … 5 คน +30)</div>`;
      if (!V) return head + '<div class="sub">กำลังโหลด…</div>';
      if (!pot) return head + (V.mine ? B('🍲 ตั้งหม้อ · ค่าน้ำซุป 300 LC', { t: 'shabu', op: 'start' }, 'primary big', me.money < 300) : '<div class="jobbox">รอเจ้าของบ้านตั้งหม้อก่อนนะ 🍲</div>');
      const names = Object.keys(pot.add), n = names.length, gain = 10 + 5 * Math.min(Math.max(n, 1) - 1, 4);
      const rows = names.map(nm => { const it = G.items[pot.add[nm]]; return `<div class="item"><div class="em">${it?.icon || '🥢'}</div><div class="nm">${esc(nm)}<small>ใส่${esc(it?.name || 'วัตถุดิบ')}${pot.ate.includes(nm) ? ' · กินแล้ว 😋' : ''}</small></div></div>`; }).join('');
      let act;
      if (!pot.add[me.name]) {
        const mine = Object.entries(me.inv || {}).filter(([k, q]) => q > 0 && /^(crop|fish|meal)$/.test(G.items[k]?.kind || '')).sort((x, y) => (G.items[x[0]].base || 0) - (G.items[y[0]].base || 0)).slice(0, 12);
        act = `<div class="secT">🥢 เลือกวัตถุดิบใส่หม้อ (คนละ 1 อย่าง)</div>` + (mine.length ? `<div class="list">${mine.map(([k, q]) => itemRowRaw(G.items[k].icon, esc(G.items[k].name), `มี ${q}`, B('ใส่', { t: 'shabu', op: 'add', id: k }, 'good'))).join('')}</div>` : '<div class="sub">ไม่มีผัก ปลา หรืออาหารในกระเป๋า · ไปเก็บผักหรือตกปลามาก่อนนะ</div>');
      } else act = pot.ate.includes(me.name) ? '<div class="jobbox">😋 อิ่มแล้ว! ชวนเพื่อนมากินด้วยกันรอบหน้านะ</div>' : B(`😋 กินเลย · เพดาน +${gain}⚡ 30 นาที`, { t: 'shabu', op: 'eat' }, 'primary big');
      return head + `<div class="npItem">🔥 หม้อของ <b>${esc(pot.by)}</b> · เดือดอีก ${left} นาที · ใส่แล้ว ${n} คน</div>${act}<div class="secT">👥 คนที่ใส่แล้ว</div><div class="list">${rows || '<div class="sub">ยังไม่มีใครใส่</div>'}</div>`;
    }
    case 'auras': {
      const owned = me.auras || [], cur = me.aura || '';
      const rows = (me.auraDefs || []).map(a => {
        const has = owned.includes(a.id), on = cur === a.id;
        const btn = on ? B('ถอดออก', { t: 'aura', id: 'off' }) : has ? B('✨ สวมใส่', { t: 'aura', id: a.id }, 'primary') : B(`ซื้อ ${a.cur === 'gem' ? a.cost + ' 💎' : money(a.cost)}`, { t: 'aura', id: a.id }, 'good', a.cur === 'gem' ? (me.gems || 0) < a.cost : me.money < a.cost);
        const tryB = on ? '' : B('👀 ลอง', { fn: 'tryAura', id: a.id });
        return itemRowRaw(a.icon, `<b>${esc(a.name)}</b>`, has ? (on ? 'กำลังสวมใส่อยู่' : 'มีในคลังแล้ว') : (a.cur === 'gem' ? `ราคา ${a.cost} เพชร` : `ราคา ${money(a.cost)}`), `<div class="col2">${tryB}${btn}</div>`);
      }).join('');
      return `<h2>✨ ออร่าเดิน (Walking Auras)</h2><div class="sub">เอฟเฟกต์พิเศษลอยตามตัวเวลาเดินรอบเมือง อวดเพื่อนได้ทั่วเมือง!</div><div class="list">${rows}</div>`;
    }
    case 'more': {                                   // everything that is not an everyday button
      const tile = (kind, icon, label, sub, badge) => `<button class="moreTile" data-m='${JSON.stringify({ fn: 'open', kind })}'><b>${icon}</b><span>${label}${badge ? ' <i class="dot"></i>' : ''}</span><small>${sub}</small></button>`;
      return `<h2>⋯ เมนูเพิ่มเติม</h2><div class="moreGrid">
        ${tile('profile', '🪪', 'โปรไฟล์', 'รูป · ฉายา · สถิติ')}
        ${tile('rewards', '🎁', 'รางวัล', 'เข้าเกมรายวัน · ความสำเร็จ', achTodo().length > 0)}
        ${tile('friends', '👥', 'เพื่อน', 'ใครออนไลน์อยู่')}
        ${tile('rank', '🏆', 'อันดับ', 'เศรษฐีของเมือง')}
        ${tile('help', '❔', 'วิธีเล่น', 'ปุ่มและระบบต่างๆ')}
        ${tile('settings', '⚙️', 'ตั้งค่า', 'เสียง · จอ · รีเซ็ต')}
        ${tile('bug', '🐞', 'แจ้งบัค', 'ส่งถึงทีมงาน')}
        ${me.mod ? tile('mod', '🛡️', 'ผู้ช่วยดูแล', 'รายงานผู้เล่น · ปิดเสียง · เตะ') : ''}
        ${me.admin ? tile('god', '👑', 'God mode', 'แอดมินเท่านั้น') : ''}
      </div>`;
    }
    case 'settings': {   // ⚙️ two cards: switches (pill toggles) on the left, account & links on the right
      const fsOn = !!document.fullscreenElement, canFs = !!document.documentElement.requestFullscreen;
      const tg = (label, on, m, sub = '') => `<div class="srow"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span>${B(on ? 'เปิด' : 'ปิด', m, 'tgl' + (on ? ' on' : ''))}</div>`;
      return `<h2>⚙️ ตั้งค่าเกม</h2><div style="text-align:center;margin:-2px 0 8px">${B('❓ ปุ่มต่างๆ ทำอะไร', { fn: 'obHelp' })}</div><div class="sgrid"><div class="scard">
        <details class="prefGroup"><summary>${window.LT_LANG === 'en' ? 'Audio & alerts' : 'เสียงและการแจ้งเตือน'}</summary>
        ${tg('🎵 ดนตรีประกอบ', FX.opts.music, { fn: 'toggle', k: 'music' })}${tg('🔋 ประหยัดเสียง', FX.opts.liteAudio, { fn: 'toggle', k: 'liteAudio' }, 'ลดจำนวนเสียงซ้อนและหน่วยความจำที่ใช้')}${tg('🌿 เสียงธรรมชาติ', FX.opts.ambience, { fn: 'toggle', k: 'ambience' })}${tg('🔊 เสียงประกอบ', FX.opts.sfx, { fn: 'toggle', k: 'sfx' })}${TTS_ON ? tg('🗣️ เสียงพูดอัตโนมัติ', FX.opts.voice, { fn: 'toggle', k: 'voice' }, 'คุยกับ NPC แล้วพูดเอง') : ''}
        <div class="srow"><span><b>🎚️ ระดับเสียง</b><small id="volLbl">${Math.round((FX.opts.vol ?? 0.9) * 100)}%</small></span><input id="volRange" type="range" min="0" max="100" value="${Math.round((FX.opts.vol ?? 0.9) * 100)}" style="width:120px;accent-color:#e9a92c"></div>
        ${tg('🔔 แจ้งเตือน', pushState() === 'on', { fn: 'pushOn' }, /iP(hone|ad|od)/.test(navigator.userAgent) ? 'iPhone: เพิ่มเกมไปหน้าจอโฮมก่อน' : 'ซอมบี้บุก คอมเมนต์ สตรีคใกล้หาย')}
        </details><details class="prefGroup"><summary>${window.LT_LANG === 'en' ? 'Display & controls' : 'ภาพและการควบคุม'}</summary>
        ${TOUCH_UI || IOS ? '' : tg('🖼️ ภาพเบา', LITE, { fn: 'lite' }, 'ลื่น กินการ์ดจอน้อย · ปิด = ภาพคมเต็ม แต่หนักเครื่อง (โหลดหน้าใหม่)')}${tg('🔋 ประหยัดแบต', ECO, { fn: 'eco' }, ECO && FX_LOW ? 'ขั้นสูงสุด' : 'เครื่องเย็น แบตอยู่นาน')}${tg('🕹️ จอยอยู่กับที่', JOYFIX, { fn: 'joyfix' }, JOYFIX ? '' : 'ปิด = ลอยตามนิ้ว')}
        <div class="srow"><span><b>📊 วัดความลื่น</b><small>เกมกระตุก? กดแล้วเดินไปมา 12 วิ ส่งผลให้ทีมได้</small></span>${B('วัดเลย', { fn: 'perf' }, 'tgl on')}</div>
        <div class="srow"><span><b>📐 ขนาดปุ่มและหน้าต่าง</b><small>ปรับตามจออัตโนมัติ · เลือกเพิ่มได้</small></span>${B({ s: 'เล็ก', m: 'อัตโนมัติ', l: 'ใหญ่' }[window.uiSize?.() || 'm'], { fn: 'uis' }, 'tgl on')}</div>
        ${TOUCH_UI ? `<div class="srow"><span><b>🕹️ ขนาดปุ่มเดิน</b><small>ปุ่มเดินมุมจอ</small></span>${B({ s: 'เล็ก', m: 'กลาง', l: 'ใหญ่' }[window.uiJoy?.() || 'm'], { fn: 'joys' }, 'tgl on')}</div>
        <div class="srow"><span><b>✋ ถนัดซ้าย</b><small>ปุ่มเดินไปขวา ปุ่มใช้งานมาซ้าย</small></span>${B(window.uiLefty?.() ? 'เปิด' : 'ปิด', { fn: 'lefty' }, window.uiLefty?.() ? 'tgl on' : 'tgl')}</div>` : ''}
        <div class="srow"><span><b>↺ คืนค่าหน้าจอ</b><small>ขนาดปุ่ม ตัวหนังสือ ปุ่มเดิน ที่วางแชท กลับเป็นค่าเริ่มต้น (ของในเกมไม่หาย)</small></span>${B('คืนค่า', { fn: 'uireset' })}</div>
        <div class="srow"><span><b>🔠 ขนาดตัวหนังสือ</b><small>หน้าต่าง บทพูด และแอปในมือถือ (HUD ขนาดเท่าเดิม)</small></span>${B(Math.round(txScale() * 100) + '%', { fn: 'txs' }, 'tgl on')}</div>
        </details><details class="prefGroup"><summary>${window.LT_LANG === 'en' ? 'Advanced' : 'ขั้นสูง'}</summary>
        <div class="srow"><span><b>🔒 ล็อกปุ่มให้อยู่กับที่</b><small>กันลากปุ่มลอยเลื่อนโดยไม่ตั้งใจ</small></span>${B(hudLocked() ? 'ล็อกอยู่' : 'ลากได้', { fn: 'hudlock' }, 'tgl' + (hudLocked() ? ' on' : ''))}</div>
        <div class="srow"><span><b>🎞️ ล็อกเฟรมเรท</b><small>30 = ลื่นสม่ำเสมอ เครื่องไม่ร้อน</small></span>${B(FPS_CAP ? FPS_CAP + ' FPS' : 'อัตโนมัติ', { fn: 'fps' }, 'tgl on')}</div>
        <div class="srow"><span><b>🏷️ ป้ายเหนือหัว</b></span>${B({ all: 'ทั้งหมด', name: 'แค่ชื่อ', none: 'ซ่อน' }[NAME_MODE], { fn: 'names' }, 'tgl on')}</div>
        </details><details class="prefGroup"><summary>${window.LT_LANG === 'en' ? 'HUD & orientation' : 'แถบสถานะและแนวจอ'}</summary>
        ${document.body.classList.contains('nlt') ? (() => { const v = hvGet(); return `<div class="secT">🧩 การตั้งค่า HUD</div><div class="sub">ซ่อนส่วนที่ไม่ใช้ได้ · ปุ่มเดิน ปุ่มใช้งาน ☰ มือถือ และ 👁️ ไม่ถูกซ่อน · กระเป๋า/ภารกิจยังเปิดจากเมนู ☰ ได้</div>`
          + [['status', '👤 กรอบสถานะผู้เล่น'], ['quests', '📜 กล่องภารกิจ'], ['map', '🗺️ แผนที่เล็ก + นาฬิกา'], ['chat', '💬 หน้าต่างแชท'], ['ticker', '📢 ข่าววิ่ง'], ['buttons', '🎒 ปุ่มลัด (กระเป๋า พัก ขี่รถ อิโมจิ)']].map(([k, l]) => tg(l, !!v[k], { fn: 'hudvis', k })).join('')
          + `<div class="srow"><span><b>↩️ คืนค่าเริ่มต้น</b><small>แสดง HUD ครบทุกส่วน</small></span>${B('คืนค่า', { fn: 'hudvisReset' }, 'tgl on')}</div>`; })() : ''}
        <div class="spills">${B(fsOn ? '↙️ ออกเต็มจอ' : '⛶ เต็มจอ', { fn: 'fs', mode: fsOn ? 'exit' : 'full' }, 'spill', !canFs)}${B('🔄 แนวนอน', { fn: 'fs', mode: 'landscape' }, 'spill', !canFs)}${B('🖼️ วอลเปเปอร์', { fn: 'open', kind: 'phone', set: { tab: 'wall' } }, 'spill')}</div>
        ${canFs ? '' : '<div class="sub">iPhone/iPad: กดแชร์ ⬆️ → "เพิ่มไปยังหน้าจอโฮม" แล้วเปิดเกมจากไอคอนจะเต็มจอ</div>'}
      </details></div><div class="scard">
        <div class="srow"><span><b>🪪 ชื่อในเกม</b></span><b>${esc(me.name || '')}</b></div>
        <div class="srow"><span><b>🌐 ภาษา / Language</b></span>${B(window.LT_LANG === 'en' ? 'English' : 'ไทย', { fn: 'lang' }, 'tgl on')}</div>
        ${me.quick ? `<div class="secT">⚠️ ยังไม่ได้ผูกบัญชี</div><div class="sub">ตอนนี้ตัวละครอยู่แค่ในเครื่องนี้ ถ้าล้างข้อมูลเบราว์เซอร์หรือเปลี่ยนเครื่อง จะเข้าไม่ได้ · ตั้ง PIN เพื่อเข้าด้วย ID <b>${esc(me.qid || '')}</b> หรือผูก Google</div><div class="srow"><input id="qPinIn" inputmode="numeric" maxlength="8" placeholder="ตั้ง PIN 4-8 หลัก" style="flex:1;min-width:0">${B('🔑 ผูกด้วย PIN', { fn: 'qPin' }, 'spill')}</div>` : ''}
        ${G.gid ? (me.gmail ? `<div class="srow"><span><b>🔑 Google</b></span>${B('ผูกแล้ว ✓ · ยกเลิก', { t: 'glink', off: 1 }, 'spill ok')}</div><div class="sub">${esc(me.gmail)}</div>` : `<div class="srow"><span><b>🔑 Google</b><small>ย้ายเครื่องก็เข้าได้</small></span>${B('ผูกบัญชี Google', { fn: 'gLink' }, 'spill')}</div>`) : ''}
        <div class="secT">🔇 คนที่บล็อก</div>${(me.blk || []).length ? me.blk.map((n, i) => `<div class="srow"><span>${esc(n)}</span>${B('🔓 เลิกบล็อก', { t: 'block', op: 'off', i }, 'spill')}</div>`).join('') : '<div class="sub">ยังไม่ได้บล็อกใคร · แตะที่ตัวผู้เล่นแล้วกด 🔇 บล็อก หรือ 🚩 รายงาน ได้</div>'}
        ${me.admin ? `<div class="secT">👑 แอดมิน</div>${B('👑 เปิด God mode', { fn: 'open', kind: 'god' }, 'primary big')}` : ''}
        <details class="sreset"><summary>♻️ รีเซ็ตตัวละคร (เริ่มใหม่)</summary>
        <div class="sub">ล้างเงิน ของ บ้าน สวน งาน วุฒิ และความสำเร็จทั้งหมด เริ่มใหม่ที่จัตุรัส (ID, PIN, ชื่อ, เบอร์โทร และรายชื่อเพื่อนยังอยู่)</div>
        <div class="grid2"><input id="resetPin" type="password" inputmode="numeric" maxlength="8" placeholder="PIN ของคุณ"><input id="resetOk" placeholder='พิมพ์ "รีเซ็ต"'></div>
        ${B('♻️ รีเซ็ตตัวละคร', { fn: 'reset' }, 'warn big')}</details>
        ${B(eerLogout(), { fn: 'logout' }, 'spill wide')}</div></div>`;
    }
  }
  return '';
}
function billsBox() {
  const bills = me.bills || [], due = bills.reduce((s, b) => s + b.water + b.elec, 0);
  const rows = bills.map(b => itemRowRaw(b.late ? '⚠️' : '🧾', `ค่าน้ำค่าไฟเดือน${G.months[b.m % 12]} · บ้าน #${b.home + 1}`, `💧 ค่าน้ำ ${money(b.water)} · ⚡ ค่าไฟ ${money(b.elec)}${b.late ? ' · <b style="color:var(--bad)">เกินกำหนด (รวมค่าปรับ)</b>' : ' · จ่ายภายในสิ้นเดือนหน้า'}`, '')).join('');
  const next = me.date ? `${G.monthDays - me.date.day + 1} วันในเกม (${G.months[(me.date.month + 1) % 12]})` : '';
  return `<div class="jobbox ${me.utilOff ? '' : due ? '' : 'ok'}"><b>🧾 ค่าน้ำค่าไฟ</b>${me.home >= 0 ? ` · บิลรอบถัดไปในอีก ${next}` : ' · ยังไม่มีบ้าน/บ้านเช่า ไม่ต้องจ่าย'}
    ${me.utilOff ? '<div class="sub" style="color:var(--bad)">🔌 ถูกตัดน้ำตัดไฟ — นอนที่บ้านไม่ได้จนกว่าจะจ่าย</div>' : ''}
    ${rows ? `<div class="list">${rows}</div>${B(`💳 จ่ายทั้งหมด ${money(due)}`, { t: 'paybills' }, 'primary big')}` : '<div class="sub">ไม่มีบิลค้างจ่าย ✅</div>'}</div>`;
}
function houseDoor(s, st) {
  const i = s.house, h = wd?.houses?.[i]; if (!h) return '';
  const [owner, cf, furn] = h, mine = me.house === i, friend = owner && !mine && (me.contacts || []).length >= 0;
  if (!owner) return `<h2>🌱 ที่ดินว่าง</h2><div class="sub">หมู่บ้านนี้เป็นบ้านของผู้เล่นที่ออนไลน์อยู่ · แปลงนี้ว่าง รอบ้านของผู้เล่นคนต่อไป</div><div class="jobbox">🏡 อยากมีบ้าน? ซื้อได้ที่ <b>คุณจิ๋ม สำนักงานอสังหาฯ</b> (ทางเข้าหมู่บ้าน) · ซื้อได้ทุกคน ไม่จำกัด${B('📍 พาไปหาคุณจิ๋ม', { fn: 'guide', key: 'estate' }, 'good')}</div>`;
  if (mine) {
    const T = G.homeLv?.[(me.hown?.lv || 1) - 1];
    return `<h2>🏠 บ้านของคุณ</h2><div class="sub">${T ? `🏠 ${T.name} · ` : ''}ความสบาย ⭐ <b>${me.comfort}</b> → พลังงานฟื้นเร็วขึ้น +${me.comfort * 3}% · บ้านจะตั้งอยู่ในหมู่บ้านตอนคุณออนไลน์ เพื่อนที่คุณบันทึกเบอร์ไว้เข้ามาเยี่ยมได้</div>
      ${B('🚪 เข้าบ้าน', { t: 'enter', st }, 'primary big')}
      <div class="sub" style="margin-top:10px">🛋️ ซื้อเฟอร์นิเจอร์ที่ร้านเฟอร์นิเจอร์ แล้วกดปุ่ม 🛋️ จัดบ้าน · 🏗️ ต่อเติมชั้นได้ที่บันไดในบ้าน · 🔓 ขยายสวนได้ที่ป้ายในสวน</div>
      ${(me.keep || []).length ? `<div class="sub" style="margin-top:8px"><b>🎁 ของพิเศษจากรางวัลเข้าเกม</b> ${me.keep.map(k => `${G.shop.furniture[k].icon} ${G.shop.furniture[k].name}`).join(' · ')}</div>` : ''}`;
  }
  return `<h2>🏠 บ้านของ ${esc(owner)}</h2><div class="sub">ความสบาย ⭐ ${cf} ${furn.length ? furn.slice(0, 20).map(k => G.shop.furniture[fbase(k)]?.icon || '').join('') : ''}</div>
    ${B('🚪 เข้าไปเยี่ยม', { t: 'enter', st }, 'primary big')}<div class="sub">เข้าได้ถ้าเจ้าของบ้านบันทึกเบอร์คุณไว้ (เป็นเพื่อนกัน) · ขอเบอร์ได้โดยแตะที่ตัวผู้เล่น</div>`;
}
// the lost-dog case: take it at the station, find the dog out in town before the time is up
function dogBox(st) {
  const c0 = me.dogq, tcd = Math.max(0, Math.ceil(((me.thiefNext || 0) - (Date.now() + clockOff)) / 1000));
  if (c0?.kind === 'thief') return `<div class="jobbox">🚨 <b>ตามจับโจร: <span style="color:#e0332a">${esc(c0.name)}</span></b> · ฉก${esc(c0.stole)}<br>📍 เห็นล่าสุดแถว <b>${esc(c0.hint)}</b> · เหลือเวลา <b class="dogcd"></b><br><small>ดู <b style="color:#e0332a">จุดแดง</b> บนมินิแมพ ขับรถสายตรวจไปให้ถึงตัว (ชื่อสีแดง) จับเร็วได้โบนัส</small>${B('ยกเลิกเคส', { t: 'act', st, a: 'dogquit' })}</div>`;
  const thief = `<div class="jobbox">🚨 <b>ตามจับโจร</b> · ขับรถตามจุดแดงบนแผนที่ไปจับโจรชื่อสีแดง · ค่าตอบแทนสูง${tcd > 0 ? `<br><small>แจ้งเหตุใหม่ในอีก ${tcd} วินาที</small>` : ''}${B(`🚓 รับแจ้งเหตุ (⚡${Math.ceil(6 * (G.energyMul || 1))})`, { t: 'act', st, a: 'thief' }, 'primary', tcd > 0 || !!c0)}</div>`;
  return (c0 ? '' : thief) + dogBox0(st) + jgBox('spot', 'หาคนร้ายที่ปลอมตัวในฝูงชน 8 ภาพ') + jgBox('shoot', 'ซ้อมยิงเป้า 30 วินาที อย่ายิงโดนพลเมือง');
}
function dogBox0(st) {
  const c = me.dogq, cd = Math.max(0, Math.ceil(((me.dogNext || 0) - (Date.now() + clockOff)) / 1000));
  if (c) return `<div class="jobbox">🐕 <b>เคสหมาหาย: น้อง${esc(c.name)}</b> (${G.pets[c.dog]?.name || ''}) · เจ้าของ ${esc(c.owner)}<br>📍 มีคนเห็นแถว <b>${esc(c.hint)}</b> · เหลือเวลา <b class="dogcd"></b><br><small>เดินไปให้ใกล้ตัวมันเพื่อพบ · ฟังเสียงเห่า และดูวงสีเหลืองบนแผนที่ · เจอเร็วได้โบนัส</small>${B('ยกเลิกเคส', { t: 'act', st, a: 'dogquit' })}</div>`;
  return `<div class="jobbox">🐕 <b>เคสหมาหาย</b> · ค่าตอบแทนตามเวลาที่ใช้ตามหา (ตามไกลได้มาก) · เวลาจำกัด ถ้าไม่เจอทันถือว่าล้มเหลว${cd > 0 ? `<br><small>เคสใหม่เข้าในอีก ${cd} วินาที</small>` : ''}${B('📋 รับเคสหมาหาย (⚡5)', { t: 'act', st, a: 'dog' }, 'primary', cd > 0)}</div>`;
}
function riderJobs() {
  const jobs = me.jobs || [];
  const eo = driveBox('ต้องมีใบขับขี่ก่อนรับออเดอร์') + eerRiderCard();   // 🌙 a late-night order out on the lake
  if (!jobs.length) return eo + '<div class="sub" style="margin-top:10px">ยังไม่มีออเดอร์ รอสักครู่... (ออเดอร์ใหม่จะแจ้งเตือน 🔔)</div>';
  return eo + `<div class="list rjL">${jobs.map(j => {
    const it = G.items[j.item], st = j.state;
    const where = j.npc ? `${AREA[j.area]?.name || ''}` : 'ลูกค้าผู้เล่น (ตำแหน่งสด)';
    let btn = '';
    if (st === 'open') btn = !lic('driving') ? B('🪪 ไปสอบก่อน', { fn: 'guide', key: 'dealer' }) : B(`รับออเดอร์ ⚡${Math.ceil(5 * (G.energyMul || 1))}`, { t: 'order_take', id: j.id }, 'good');
    else if (st === 'taken') btn = `<div class="col2">${j.src === 'market' ? B('📍 ไปตลาด', { fn: 'guide', key: 'market' }, 'good') : B('📍 ไปร้าน', { fn: 'guide', key: 'restaurant' }, 'good')}${B('คืน', { t: 'order_drop', id: j.id })}</div>`;
    else btn = j.npc ? B('📍 ไปส่ง', { fn: 'guidePt', x: j.dest.x, y: j.dest.y, area: j.area, label: `ส่งให้ ${j.cust}` }, 'primary') : B('📍 ไปส่ง', { fn: 'guide', key: 'p' + j.custId }, 'primary');
    const state = st === 'open' ? '🆕 รอไรเดอร์' : st === 'taken' ? (j.src === 'market' ? '🏃 ไปรับที่ตลาดกลาง' : '🏃 ไปรับที่ร้าน') : j.src === 'market' ? '📦 ไปส่งลูกค้า' : '🥡 ไปส่งลูกค้า';
    return itemRowRaw(it.icon, `${j.src === 'market' ? '🏪 ' : ''}${esc(it.name)}${j.qty > 1 ? ' x' + j.qty : ''} → ${esc(j.cust)}`, `<b style="color:var(--acc)">ได้ ~${money(j.pay || j.fee)}</b>${j.tip ? ' (รวมทิป)' : ''}<br>${state}<br>📍 ${where}`, btn);
  }).join('')}</div>`;
}
// 📱 the phone: a pixel handset with a home screen of apps; each app opens on the screen, or the matching menu
// [label, action, picture in the 4x4 app sheet, badge key]
