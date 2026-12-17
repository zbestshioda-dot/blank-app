'use strict';
// 💞 closeness, rings, proposals, wedding + away-from-keyboard check (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// 💞 closeness, rings, proposals and the wedding (the arch in the temple) · the same data drives the phone's couple app
let WEDI = null, WEDDIV = false;
function familyBookHtml(s) {
  const book = s.book;
  if (!book) return '';
  const chapters = [
    ['เราเจอรถเข็นไม้เก่าหลังบ้าน จะซ่อมเป็นอะไรดี?', ['ร้านขนม', 'ร้านดอกไม้'],
      ['กลิ่นขนมครกลอยไปถึงปากซอยตั้งแต่เช้า', 'ลูกค้าคนแรกได้ขนมครกกับดอกมะลิหนึ่งช่อ', 'รถเข็นบานสะพรั่งจนผีเสื้อมาเกาะ']],
    ['ยายข้างบ้านเอารูปเก่าของรถเข็นมาให้ จะเก็บเรื่องราวนี้อย่างไร?', ['ทำอัลบั้ม', 'วาดป้ายร้าน'],
      ['เราแปะรูปคู่หน้าแรก เว้นหน้าถัดไปให้ลูกค้า', 'เราเปิดอัลบั้มให้เด็ก ๆ ช่วยวาดป้ายจากรูปเก่า', 'ยายเห็นป้ายแล้วจำลายมือของตาได้']],
    ['คืนงานวัด ฝนตกจนไฟดับ เราจะทำอย่างไร?', ['จุดโคม', 'ร้องเพลง'],
      ['แสงโคมเรียงจากรถเข็นถึงบ้าน คืนนี้เราไม่หลงทางแล้ว', 'เราร้องเพลงใต้โคม ยายฮัมท่อนที่เราลืมไป', 'เสียงเพลงนำเพื่อนบ้านมารวมกันจนไฟกลับมา']]
  ];
  let html = '<div class="jobbox"><b>📖 ' + tr('รถเข็นของเรา') + ' · ' + book.chapter + '/3</b>';
  book.results.forEach((result, i) => { html += '<p>' + (i + 1) + '. ' + tr(chapters[i][2][result]) + '</p>'; });
  if (book.meals) {
    const [visited, hosted] = book.meals;
    html += '<p>🍽️ ' + tr('ผลัดกันเลี้ยงข้าววันนี้') + ' · ' + (Number(visited) + Number(hosted)) + '/2</p>';
    html += '<small>' + (visited ? '✅ ' : '○ ') + tr('กินข้าวที่บ้านคู่') + '<br>' +
      (hosted ? '✅ ' : '○ ') + tr('คู่มากินข้าวที่บ้านเรา') + '</small>';
    if (visited && hosted) {
      const notes = ['วันนี้บ้านทั้งสองหลังหอมกลิ่นขนมครก', 'กล่องข้าวที่ส่งคืนมีดอกมะลิอยู่ข้างใน', 'เราเก็บดอกไม้จากรถเข็นมาประดับโต๊ะอาหาร'];
      html += '<p>' + tr(book.chapter ? notes[book.results[0]] : 'มื้อแรกที่บ้านเธอ มื้อถัดไปที่บ้านเรา') + '</p>';
    }
  }
  if (book.chapter < chapters.length) {
    const [question, choices] = chapters[book.chapter];
    html += '<p>' + tr(question) + '</p>';
    if (book.waiting) html += tr('รอคู่ของคุณเลือกในแอปคู่รัก');
    else html += '<small>' + tr('เลือกได้ครั้งเดียวต่อบท เปิดผลเมื่อทั้งสองคนเลือกแล้ว') + '</small><div class="grid2">' +
      choices.map((label, pick) => B(tr(label), { t: 'familyPage', since: s.since, chapter: book.chapter, pick })).join('') + '</div>';
  }
  return html + '</div>';
}
function wedHtml(st, phone) {
  const W = WEDI; if (!W || Date.now() - W._t > 3000) send({ t: 'wedinfo' }); if (!W) return '<h2>💒 ซุ้มแต่งงาน</h2><div class="sub">กำลังโหลด...</div>';
  G.rings = W.rings;
  const bar = v => `<span style="display:inline-block;width:70px;height:7px;border-radius:4px;background:#f3d0dc;vertical-align:middle;overflow:hidden"><span style="display:block;height:100%;width:${Math.min(100, v / W.need * 100)}%;background:#e0508a"></span></span> ${Math.min(v, W.need)}/${W.need}`;
  let h = `<h2>${phone ? '💞 คู่รัก' : '💒 ซุ้มแต่งงาน'}</h2>`;
  if (W.wed) h += `<div class="jobbox">💒 ${esc(W.wed.an)} กับ ${esc(W.wed.bn)} ${W.wed.began ? 'กำลังทำพิธีอยู่!' : 'กำลังจะแต่งงาน (รอทั้งคู่มาที่ซุ้ม)'}${!phone && W.wed.began && !W.wed.me ? '<br>' + B('🎉 อวยพร รับขนมแต่งงาน', { t: 'act', st, a: 'bless' }, 'primary') : ''}</div>`;
  if (W.spouse) {
    const S = W.spouse, R = W.rings[S.ring];
    h += `<div class="item"><div class="em">${R ? `<canvas data-spr="ring_${S.ring}" width="40" height="40"></canvas>` : '💞'}</div><div class="nm"><b>คู่ของ ${esc(S.name)}</b><small>${R?.name || ''} · แต่งเมื่อ ${new Date(S.since).toLocaleDateString('th-TH')} · ${S.on ? '🟢 ออนไลน์' : 'ออฟไลน์'}</small></div></div>
      <div class="jobbox">💗 ความรัก <b>${S.lp || 0}</b> · ขั้น <b>${S.tier.name}</b>${S.tier.next ? ` (อีก ${S.tier.next - (S.lp || 0)} ถึงขั้นถัดไป)` : ' (ขั้นสูงสุด)'}<br>
        วันนี้ ${S.today}/${W.loveDay} · สัปดาห์นี้ ${S.wn} 💗<br>${S.near ? '✅ อยู่ใกล้คู่ตอนนี้: ความรักเพิ่ม และรายได้ +10%' : 'อยู่ใกล้คู่ (ไม่เกิน 6 ช่อง) ความรักจะเพิ่มทุก 2 นาที และทำงานได้เงิน +10%'}</div>
      <div class="grid2">${B('💞 ไปหาคู่', { fn: 'spGo' }, 'primary', !S.on)}${B('🏡 ไปบ้านคู่', { fn: 'spHome' }, '', !S.on)}</div>
      ${familyBookHtml(S)}
      ${WEDDIV ? `<div class="jobbox">หย่าแล้วต้องรอ 7 วันถึงแต่งใหม่ได้ และแหวนไม่คืน ${B('💔 ยืนยันหย่า', { fn: 'spDiv' }, 'warn')}</div>` : B('💔 หย่า', { fn: 'spDivAsk' })}`;
  } else if (!phone) {
    h += W.ring ? `<div class="sub">มี ${W.rings[W.ring].icon} ${W.rings[W.ring].name} แล้ว · เลือกเพื่อนสนิทที่ออนไลน์อยู่แล้วกดขอแต่งงาน</div>`
      : `<div class="sub">ซื้อแหวนก่อน แล้วขอเพื่อนสนิทแต่งงาน (ความสนิทครบ ${W.need} ❤️)</div><div class="list">${Object.entries(W.rings).map(([k, R]) => `<div class="item"><div class="em"><canvas data-spr="ring_${k}" width="40" height="40"></canvas></div><div class="nm"><b>${R.name}</b><small>${k === 'diamond' ? 'ชื่อคู่เรืองแสงระดับตำนาน · พลุมหาพลุตอนแต่ง' : k === 'gold' ? 'ชื่อคู่สีทอง' : 'แหวนคู่เรียบหรู'}</small></div>${B(R.gems ? `💎${R.gems}` : money(R.price), { t: 'act', st, a: 'buy', tier: k }, 'primary')}</div>`).join('')}</div>`;
  }
  if (phone) h += `<div class="secT" style="margin-top:8px">👑 คู่รักประจำสัปดาห์</div><div class="sub">สิ้นสัปดาห์: ที่ 1 ได้ฉายา 👑 คู่รักแห่งเมือง 7 วัน + 💎30 คนละ · ที่ 2 💎20 · ที่ 3 💎10</div>
    <div class="list">${W.top.length ? W.top.map((x, i) => `<div class="item"><div class="em">${['🥇', '🥈', '🥉'][i] || '💞'}</div><div class="nm"><b>${esc(x.an)} 💞 ${esc(x.bn)}</b><small>${x.n} 💗 สัปดาห์นี้</small></div></div>`).join('') : '<div class="sub">ยังไม่มีคู่ไหนสะสมความรักสัปดาห์นี้</div>'}</div>`;
  const list = W.list.filter(x => x.mut);
  h += `<div class="secT" style="margin-top:8px">❤️ ความสนิทกับเพื่อน</div><div class="sub">ได้ +1 ทุก 2 นาทีที่อยู่ใกล้กัน (ทั้งคู่ต้องบันทึกเบอร์กันและกัน) · วันละไม่เกิน ${W.day}</div>
    <div class="list">${list.length ? list.map(x => `<div class="item"><div class="em">${x.v >= W.need ? '💞' : '🤝'}</div><div class="nm"><b>${esc(x.n)}</b><small>${bar(x.v)}${x.sp ? ' · แต่งงานแล้ว' : ''}${x.id ? '' : ' · ออฟไลน์'}</small></div>${!phone && W.ring && !W.spouse && x.v >= W.need && x.id && !x.sp ? B('💍 ขอแต่งงาน', { t: 'act', st, a: 'propose', id: x.id }, 'primary') : ''}</div>`).join('') : '<div class="sub">ยังไม่มีเพื่อนที่บันทึกเบอร์กันทั้งสองฝ่าย</div>'}</div>`;
  return h;
}
// 📅 events calendar: every timed event in one place, each row opens the event
let CAL = null;
function calHtml() {
  const C = CAL; if (!C) return '<h2>📅 กิจกรรม</h2><div class="sub">กำลังโหลด...</div>';
  const left = t => { const m = Math.max(0, Math.round((t - (Date.now() + clockOff)) / 60000)); return m < 60 ? `อีก ${m} นาที` : m < 1440 ? `อีก ${Math.floor(m / 60)} ชม. ${m % 60} นาที` : `อีก ${Math.floor(m / 1440)} วัน ${Math.floor(m % 1440 / 60)} ชม.`; };
  const row = (ic, title, sub, btn) => `<div class="item"><div class="em">${ic}</div><div class="nm"><b>${title}</b><small>${sub}</small></div>${btn || ''}</div>`;
  const day = 864e5, soon = C.fc.end || C.fc.at - (Date.now() + clockOff) < 3600e3, wk = C.weekEnd - (Date.now() + clockOff) < day;   // "now" = running, or starting / closing within the hour / day
    const rows = [[soon, row('🎣', C.fc.end ? '<span style="color:#e05555">กำลังแข่งตกปลา!</span>' : 'แข่งตกปลา ทุกวัน 20:00', C.fc.end ? `จบ${left(C.fc.end)} · ไปที่ท่าตกปลาเลย` : `เริ่ม${left(C.fc.at)} · ปลาตัวหนักสุดชนะ ${money(C.prize)}`)],
    [wk, row('🏆', 'ประมูลประจำสัปดาห์', C.auc ? `${esc(C.auc.name)} · ${C.auc.bid ? `${money(C.auc.bid)} โดย ${esc(C.auc.by)}` : 'ยังไม่มีคนเสนอ'} · ปิด${left(C.weekEnd)}` : 'ของชุดนี้ขายหมดแล้ว', B('ดู', { fn: 'openAuc' }))],
    [wk, row('🏡', 'ประกวดบ้านสวย', `${C.home ? `นำอยู่: ${esc(C.home.n)} ❤️ ${C.home.hearts}` : 'ยังไม่มีใครได้หัวใจ'} · ตัดสิน${left(C.weekEnd)}`, B('ดู', { fn: 'openHomes' }))],
    [C.lotto - (Date.now() + clockOff) < 3600e3, row('🎟️', 'หวยเมือง', `ออก${left(C.lotto)}`)],
    [C.xmas, row('🔨', 'โรงช่างคราฟ', C.xmas ? '🎄 เดือนนี้มีเกล็ดหิมะ ❄️ + สูตรคริสต์มาส!' : 'ลานหญ้าตรงข้ามธนาคาร · 🎄 สูตรคริสต์มาสเปิด 1 ธ.ค.')],
  ];
  const now = rows.filter(r => r[0]).map(r => r[1]).join(''), rest = rows.filter(r => !r[0]).map(r => r[1]).join('');
  return `<h2>📅 กิจกรรม</h2>${evBanners()}<div class="secT">🔥 ตอนนี้</div><div class="list">${now || '<div class="sub">ตอนนี้ยังไม่มีกิจกรรมที่กำลังจะเริ่ม ดูด้านล่าง</div>'}</div>
    ${rest ? `<details style="margin-top:6px"><summary class="secT" style="cursor:pointer">📅 กิจกรรมอื่น (${rows.filter(r => !r[0]).length})</summary><div class="list">${rest}</div></details>` : ''}`;
}

// 🏆 weekly auction: one-of-a-kind furniture, bid in baht (money is held while you lead, handed back if outbid)
let AUC = null;
function aucWHtml() {
  const A = AUC; if (!A) return '<h2>🏆 ประมูลประจำสัปดาห์</h2><div class="sub">กำลังโหลด...</div>';
  if (!A.lot) return '<h2>🏆 ประมูลประจำสัปดาห์</h2><div class="sub">ของประมูลชุดนี้ขายหมดแล้ว รอชุดใหม่นะ</div>';
  const end = new Date(A.ends).toLocaleString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return `<h2>🏆 ประมูลประจำสัปดาห์</h2><div class="sub">ของชิ้นนี้มี<b>ชิ้นเดียวในเมือง</b> เรืองแสง ✨ · ปิดประมูล ${end} · เงินถูกหักตอนเสนอราคา ถ้ามีคนแซงได้เงินคืนทันที</div>
    <div class="look fcard on" style="margin:8px auto;max-width:200px"><canvas data-spr="${A.spr}" width="96" height="80"></canvas><small>${esc(A.name)}</small><em>ความสบาย +${A.comfort}</em></div>
    <div class="sub">ราคาตอนนี้ <b>${A.bid ? money(A.bid) : 'ยังไม่มีคนเสนอ'}</b>${A.by ? ` โดย <b>${esc(A.by)}</b>${A.mine ? ' (คุณ)' : ''}` : ''}</div>
    ${A.mine ? '<div class="jobbox">👑 คุณนำการประมูลอยู่</div>' : `<div class="grid2"><input id="aucWAmt" type="number" inputmode="numeric" min="${A.min}" step="100" value="${A.min}">${B('🏆 เสนอราคา', { fn: 'aucWBid' }, 'primary', me.money < A.min)}</div><div class="sub">ขั้นต่ำ ${money(A.min)} · มีเงิน ${money(me.money)}</div>`}`;
}
// 🤖 person-check: a button at a random spot; tapping it with a real finger lets work go on
function hcShow(m) {
  document.getElementById('hcBox')?.remove();
  const d = document.createElement('div'); d.id = 'hcBox';
  d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(20,10,30,.55);touch-action:none';
  d.innerHTML = `<div style="position:absolute;left:50%;top:10%;transform:translateX(-50%);color:#fff;font-weight:bold;text-align:center;font-size:15px;text-shadow:0 2px 3px #000">🤖 ป้องกันโปรแกรมช่วยเล่น<br>แตะปุ่มด้านล่างเพื่อยืนยันว่าเป็นคนจริง${m.sec ? ` (${m.sec} วิ)` : ''}</div>
    <button style="position:absolute;left:${(m.x * 100).toFixed(1)}%;top:${(m.y * 100).toFixed(1)}%;transform:translate(-50%,-50%);padding:14px 22px;border-radius:18px;border:3px solid #fff;background:#3ecf6a;color:#fff;font-size:18px;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,.4)">🙋 ฉันเป็นคนจริง</button>`;
  d.querySelector('button').onclick = e => { if (!e.isTrusted) return; send({ t: 'hc', tok: m.tok }); d.remove(); };
  document.body.appendChild(d);
}
// clicks and taps made by a script (not a finger) are dropped; the code's own .click() calls happen inside a real tap, so they pass
let lastReal = 0, untrSent = 0;
for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'keydown', 'keyup']) addEventListener(ev, e => { if (e.isTrusted) lastReal = Date.now(); }, { capture: true, passive: true });
for (const ev of ['click', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'keydown']) addEventListener(ev, e => {
  if (e.isTrusted || Date.now() - lastReal < 800) return;
  e.stopImmediatePropagation(); e.preventDefault?.();
  if (Date.now() - untrSent > 60000) { untrSent = Date.now(); send({ t: 'untr' }); }
}, { capture: true });
// 🎆 fireworks over the fountain square (bursts scheduled when the message arrives; drawn only while you are in town)
const FW_AT = { x: 50, y: 33.6 }; let FWB = [];
function fwShow(m) {
  const f = G.fireworks?.[m.k]; if (!f) return;
  toast(`🎆 ${m.n} จุดพลุ${f.name}ที่ลานน้ำพุ!`, '🎆');
  const t0 = performance.now();
  for (let i = 0; i < f.n; i++) FWB.push({ t: t0 + Math.random() * f.dur * 1000, x: FW_AT.x + (Math.random() - .5) * 9, y: FW_AT.y - 5 - Math.random() * 4, h: Math.floor(Math.random() * 360), big: m.k === 'l' && Math.random() < .3 });
}
function drawFw(X, Y) {
  if (!FWB.length) return; const now = performance.now(); FWB = FWB.filter(b => now - b.t < 2000);
  if (areaOf(me.x, me.y)?.id !== 'town') return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const b of FWB) {
    const e = (now - b.t) / 1000; if (e < 0) continue;
    const bx = b.x * TS + X, by = b.y * TS + Y, up = Math.min(1, e / .6);
    if (e < .6) { ctx.fillStyle = `hsl(${b.h},100%,75%)`; ctx.fillRect(bx - 2, by + (1 - up) * TS * 5 - 2, 4, 6); continue; }   // the rocket going up
    const k = (e - .6) / 1.4, r = TS * (b.big ? 3.4 : 2) * Math.sqrt(k), a = 1 - k;
    for (let i = 0; i < 28; i++) { const ang = i / 28 * Math.PI * 2; ctx.fillStyle = `hsla(${(b.h + i * 4) % 360},100%,65%,${a})`; ctx.beginPath(); ctx.arc(bx + Math.cos(ang) * r, by + Math.sin(ang) * r + k * k * TS, Math.max(1, 3 * a), 0, 7); ctx.fill(); }
  }
  ctx.restore();
}
// 🏡 house contest: the ❤️ button shows while you stand in someone else's home or yard
let HOMES = null;
// World snapshots carry yard crops at index 10 and the owner ID at index 13.
const dryPlots = house => Object.values(house?.[10] || {}).filter(c => c?.[2] === 0).length;
// Owner-only history. Visitors can send one preset with their existing daily heart.
function homeBookHtml(H) {
  if (!H.book) return '';
  const en = window.LT_LANG === 'en';
  const compliments = en
    ? { heart: 'Loved your home', cozy: 'So cozy!', style: 'Love the decor!', garden: 'Beautiful garden!' }
    : { heart: 'ถูกใจบ้านนี้', cozy: 'บ้านอบอุ่นจัง', style: 'แต่งบ้านสวยมาก', garden: 'สวนสวยจัง' };
  const actions = H.host ? `<div class="homePraise"><b>❤️ ${en ? 'Send a heart with a compliment to' : 'ส่งหัวใจพร้อมคำชมให้'} ${esc(H.host.name)}</b>
    <small>${en ? 'Uses your daily like for this home.' : 'ใช้สิทธิ์ถูกใจบ้านนี้ของวันนี้'}</small>
    <div>${Object.entries(compliments).slice(1).map(([note, text]) => B(text, { t: 'homelike', host: H.host.id, note })).join('')}</div></div>` : '';
  const groups = [
    ['visits', en ? 'Guestbook' : 'สมุดเยี่ยม', '❤️'],
    ['neighbors', en ? 'Town friendships' : 'มิตรภาพกับชาวเมือง', '💞'],
    ['pets', en ? 'Pet milestones' : 'การเติบโตของคู่หู', '🐾']
  ];
  const levels = en ? ['Stranger', 'Acquaintance', 'Friend', 'Close friend', 'Like family', 'Special someone', 'Dearest friend']
    : ['คนแปลกหน้า', 'คนรู้จัก', 'เพื่อน', 'เพื่อนสนิท', 'เหมือนครอบครัว', 'คนพิเศษ', 'คนสำคัญที่สุด'];
  const sections = groups.map(([key, title, icon]) => {
    const entries = H.book[key];
    if (!entries?.length) return '';
    const rows = entries.map(e => {
      const text = key === 'visits' ? compliments[e.label] + (e.count > 1 ? ' ×' + e.count : '')
        : key === 'neighbors' ? tr(e.label) + ' · ' + levels[e.level] : e.label + ' · Lv.' + e.level;
      return `<li><time>${esc(e.day)}</time><span>${esc(text)}</span></li>`;
    }).join('');
    return `<strong>${icon} ${title}</strong><ul>${rows}</ul>`;
  }).join('');
  return `${actions}<details class="homeBook"><summary>📔 ${en ? 'My home memories' : 'ความทรงจำที่บ้านของฉัน'}</summary>
    <p>${en ? 'Only you can see these entries. The latest six per category are saved.' : 'คุณเห็นบันทึกนี้คนเดียว เก็บ 6 รายการล่าสุดต่อหมวด'}</p>
    ${sections || (en ? 'Collect hearts from guests, grow closer to locals or level up a pet to start your collection.' : 'รับหัวใจจากผู้มาเยือน เพิ่มระดับมิตรภาพกับชาวเมือง หรือเลื่อนระดับคู่หูเพื่อเริ่มบันทึก')}
    <div class="homeLinks">${B(en ? 'Meet locals' : 'พบชาวเมือง', { fn: 'openFolks' })}${B(en ? 'Care for pets' : 'ดูแลคู่หู', { fn: 'openPets' })}</div></details>`;
}
function homesPanel() {
  const H = HOMES; if (!H) return '<h2>🏡 บ้านสวย</h2><div class="sub">กำลังโหลด...</div>';
  const pz = H.prizes.map((p, i) => `${['🥇', '🥈', '🥉'][i]} ${money(p.money)} + 💎x${p.gshard}`).join(' · ');
  const gardens = new Map();
  if (!me.guest && me.waterLeft !== 0) {
    for (const house of wd?.houses || []) if (house?.[13]) gardens.set(house[13], dryPlots(house));
  }
  const open = H.open.length ? H.open.map(o => `<div class="item"><div class="em">🏠</div><div class="nm"><b>${esc(o.n)}</b><small>❤️ ${o.h} สัปดาห์นี้ · ความสบาย ${o.c}</small>${!o.me && gardens.get(o.id) ? `<small>${tr('💧 ต้องการน้ำ')} ×${gardens.get(o.id)}</small>` : ''}</div>${o.me ? '<small>บ้านฉัน</small>' : B('ไปเยี่ยม', { fn: 'homeVisit', id: o.id }, 'primary')}</div>`).join('') : '<div class="sub">ตอนนี้ยังไม่มีบ้านเปิดอยู่</div>';
  const top = H.board.length ? H.board.map((x, i) => `<div class="item"><div class="em">${['🥇', '🥈', '🥉'][i] || i + 1}</div><div class="nm"><b>${esc(x.n)}</b></div><small>❤️ ${x.hearts}</small></div>`).join('') : '<div class="sub">ยังไม่มีใครได้หัวใจสัปดาห์นี้</div>';
  return `<h2>🏡 ประกวดบ้านสวย</h2><div class="sub">เข้าไปเยี่ยมบ้านคนอื่นแล้วกด ❤️ ได้บ้านละ 1 ครั้งต่อวัน (ไอดีอายุ 3 วันขึ้นไปถึงนับคะแนน) · รีเซ็ตทุกวันจันทร์ · รางวัล ${pz} · อันดับ 1 ได้ฉายา 🏡 บ้านสวยที่สุดในเมือง 7 วัน · บ้านคุณสัปดาห์นี้ ❤️ ${H.mine}</div>
    ${homeBookHtml(H)}
    <div class="secT">🏆 อันดับสัปดาห์นี้</div><div class="list">${top}</div><div class="secT" style="margin-top:10px">🏠 บ้านที่เปิดอยู่ตอนนี้</div><div class="list">${open}</div>`;
}
let homeActionUntil = 0;
function updateHomeActions(i) {
  const water = $('#hWaterBtn'), meal = $('#hDineBtn');
  const dry = dryPlots(wd.houses[i]);
  const wait = performance.now() < homeActionUntil;
  const done = me.dinedAt === i;
  water.disabled = wait || !dry || me.waterLeft === 0;
  meal.disabled = wait || done;
  const label = me.waterLeft === 0 ? tr('💧 วันนี้ช่วยครบแล้ว') : dry
    ? tr('💧 รดน้ำสวนเพื่อน') + ' ×' + dry : tr('💧 ไม่มีแปลงแห้ง');
  if (water.textContent !== label) water.textContent = label;
  const mealLabel = tr(done ? '🍽️ วันนี้กินแล้ว' : '🍽️ กินข้าวบ้านเพื่อน');
  if (meal.textContent !== mealLabel) meal.textContent = mealLabel;
}
const homeHere = () => { const A = me && areaOf(me.x, me.y); if (!A) return null; const y = /^yard(\d+)$/.exec(A.id || ''); return y ? +y[1] : A.house ?? null; };
setInterval(() => {
  const i = homeHere(), host = i != null && wd?.houses?.[i]?.[0];
  const vis = !!host && i !== me?.house;
  $('#likeBtn')?.classList.toggle('hidden', !vis);
  let sb = $('#homeSocBar');
  if (!sb && $('#likeBtn')) {
    sb = document.createElement('div'); sb.id = 'homeSocBar'; sb.className = 'hidden';
    sb.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:25;display:flex;gap:6px;pointer-events:auto';
    sb.innerHTML = '<button type="button" id="hWaterBtn" style="padding:6px 11px;border-radius:999px;border:2px solid #3a8ad8;background:#e8f4ff;color:#154a80;font:700 12px Kodchasan,sans-serif;box-shadow:0 3px 8px rgba(0,0,0,.25);cursor:pointer">💧 รดน้ำสวนเพื่อน</button><button type="button" id="hDineBtn" style="padding:6px 11px;border-radius:999px;border:2px solid #d4892a;background:#fff4df;color:#6b3c08;font:700 12px Kodchasan,sans-serif;box-shadow:0 3px 8px rgba(0,0,0,.25);cursor:pointer">🍽️ กินข้าวบ้านเพื่อน</button>';
    document.body.appendChild(sb);
    for (const [id, op] of [['#hWaterBtn', 'water'], ['#hDineBtn', 'dine']]) {
      $(id).onclick = () => {
        if (performance.now() < homeActionUntil) return;
        homeActionUntil = performance.now() + 3000;
        $('#hWaterBtn').disabled = $('#hDineBtn').disabled = true;
        FX.play('click');
        send({ t: 'homeact', op });
      };
    }
  }
  sb?.classList.toggle('hidden', !vis || !!me?.guest);
  if (sb && vis && !me.guest) updateHomeActions(i);
}, 1000);
$('#likeBtn').onclick = () => { FX.play('click'); send({ t: 'homelike' }); };
$('#restBtn').onclick = () => { if (!me || me.down) return; FX.play('click'); send({ t: 'rest', on: me.pose !== 'rest' }); };
// running: toggle with the 🏃 button, or hold Shift on a keyboard
let running = false, shiftRun = false, runSetT = 0;
const canRun = () => !!me && me.energy > G.run.minEnergy && !me.down;
function setRun(on) { if (on && wwIsWolf()) on = false; if (on && !canRun()) { if (me) toast('เหนื่อยเกินไป วิ่งไม่ไหว พักหรือกินอะไรก่อน', '🥵', false); on = false; } if (on === running) return; running = on; runSetT = performance.now(); send({ t: 'run', on }); $('#actBtn').classList.toggle('run', on); $('#runBtn').classList.toggle('on', on); }
$('#runBtn').onclick = () => { FX.play('click'); setRun(!running); };
$('#bagBtn').onclick = () => { FX.play('click'); panel?.kind === 'bag' ? closePanel() : openPanel({ kind: 'bag' }); };
$('#begBtn').onclick = () => { if (!me || me.down) return; FX.play('click'); send({ t: 'beg', on: me.pose !== 'beg' }); };
$('#talkBtn').onclick = () => talk();
$('#updBtn').onclick = () => location.reload();
$('#updLater').onclick = () => { $('#updBar').classList.add('hidden'); window._updLater = 1; setTimeout(() => { window._updLater = 0; $('#updBar').classList.remove('hidden'); }, 15 * 60e3); };   // ⏰ later: ask again in 15 minutes
// emoji over your head
// 😊 painted emotes (tools/cut_emotes.py -> assets/emotes.webp, 6 x 4 cells of 96px); the key is still an emoji so old messages / AI players keep working
const EMO_KEYS = ['😊', '😂', '😜', '😍', '😘', '☺️', '😢', '😭', '😱', '😵', '😠', '😡', '😴', '🤩', '🤔', '💡', '😅', '😎', '👍', '🙏', '👋', '✌️', '🫰', '👏'];
const EMO_ALIAS = { '😀': '😊', '💤': '😴', '❤️': '🫰', '🎉': '👏', '❓': '🤔', '🔥': '😡' };
const EMOJIS = EMO_KEYS;
const EMO_SHEET = new Image(); EMO_SHEET.src = 'assets/emotes.webp?v=1';
function drawEmo(e, x, y, sz) {   // a painted emote centred on x, y (falls back to the emoji when it has no picture)
  const i = EMO_KEYS.indexOf(EMO_ALIAS[e] || e);
  if (i >= 0 && EMO_SHEET.complete && EMO_SHEET.naturalWidth) { ctx.drawImage(EMO_SHEET, (i % 6) * 96, (i / 6 | 0) * 96, 96, 96, x - sz / 2, y - sz / 2, sz, sz); return; }
  ctx.font = `${Math.round(sz * .8)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y);
}
$('#emoPick').innerHTML = EMO_KEYS.map((e, i) => `<button data-e="${e}" aria-label="emote ${i + 1}"><i class="emoI" style="background-position:${(i % 6) * 20}% ${(i / 6 | 0) * 100 / 3}%"></i></button>`).join('');
$('#emoPick').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { send({ t: 'emo', e: b.dataset.e }); $('#emoPick').classList.add('hidden'); });
$('#emoBtn').onclick = () => { FX.play('click'); $('#emoPick').classList.toggle('hidden'); };
// the admin's announcement scrolls across the top now and then (nothing to show = no ticker)
const TICKER_DEFAULT = '';
let tickerAnn = '';
function setTicker(text) { if ((text || '') !== tickerAnn) showTicker.n = 0; tickerAnn = text || ''; const t = [...tickerAnn]; $('#ticker').firstElementChild.textContent = tickerAnn ? '📢 ' + (t.length > 40 ? t.slice(0, 38).join('') + '… แตะอ่าน' : tickerAnn) : TICKER_DEFAULT; }   // short: a long line was cut mid-sentence
$('#ticker').onclick = () => { if (tickerAnn) popup(`📢 ${esc(tickerAnn)}`, [['👌 โอเค', 'primary', () => { }]]); };
function showTicker() { const t = $('#ticker'); if (!G || !tickerAnn || (showTicker.n = (showTicker.n || 0) + 1) > 2) return; /* each announcement runs twice, then stays quiet */ t.classList.remove('hidden'); const sp = t.firstElementChild; sp.style.animation = 'none'; void sp.offsetWidth; sp.style.animation = ''; setTimeout(() => t.classList.add('hidden'), 16500); }
setTimeout(showTicker, 8000); setInterval(showTicker, 180000);
// away from the keyboard: no touch / key for 2 minutes = "ไม่อยู่"
let lastInput = performance.now(), afkSent = false;
const poke = () => { lastInput = performance.now(); if (afkSent) { afkSent = false; send({ t: 'afk', on: false }); } };
['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(e => addEventListener(e, poke, { passive: true, capture: true }));
setInterval(() => { if (G && me && !afkSent && performance.now() - lastInput > 120000) { afkSent = true; send({ t: 'afk', on: true }); } }, 5000);

