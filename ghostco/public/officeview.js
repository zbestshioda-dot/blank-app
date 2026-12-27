// หน้าออฟฟิศ: ตึกผ่าครึ่ง 4 ชั้น · ต่อเติมห้อง · ดูแลผีพนักงาน · รับลูกทีม · เรื่องวุ่นประจำวัน (กติกาอยู่ใน rules.js)
window.OFFICE = ({ S, app, $, show, tap, say, sheet, toast, save, money, story, calls, album, shop, setup }) => {
  const c0 = R.caseOf, day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }, dayN = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  let told = false, busy = false, drawn = 0;
  const news = () => !!(R.dramaNow(S) || R.secret(S) || (R.applicant(S) && !S.told['ap_' + R.applicant(S).id]));
  const caring = id => { const q = R.cared(S, id, day()); return !q.talk || R.nextMem(S, id) >= 0; };
  const bubble = { ghost: () => { const n = R.waiting(S, Date.now()); return n > 0 ? `<i class="bub cash" data-cash>รับเงิน ${money(n)}</i>` : S.hired.some(caring) && S.rooms.ghost ? '<i class="bub">อยากคุยด้วย</i>' : ''; }, rest: () => R.applicant(S) && S.rooms.rest ? '<i class="bub">มีคนมาสมัครงาน</i>' : '' };
  function home() {
    clearInterval(drawn); const ends = Object.values(S.ends).reduce((a, x) => a + Object.keys(x).length, 0), work = R.working(S), y = $('.tower') ? $('.tower').scrollTop : -1;
    show('home', `<div class="tower"><div class="sky"></div>${ART.top}${Object.entries(D.OFFICE).map(([k, o]) => { const n = S.rooms[k] || 0, pr = R.roomPrice(S, k), can = pr && S.money >= pr; return `<button class="fl ${n ? '' : 'un'} ${can ? 'buy' : ''}" data-f="${k}">${ART.floor(k, n, { ghosts: S.hired.map(id => ({ kind: c0(id).kind, id, work: work.includes(id) })), team: S.staff.filter(t => t !== 'khem' && t !== 'noi') })}<b>${o.name}${n ? ' ' + n : ''}</b>${!pr ? '' : `<em>${n ? 'ขยาย' : 'ต่อเติม'} ${money(pr)}</em>`}${bubble[k] ? bubble[k]() : ''}</button>`; }).join('')}</div>
      <section class="desk"><div class="stat"><span><b>${money(S.money)}</b>บาท</span><span><b>${S.merit}</b>บุญ</span><span><b>${ends}/${D.CASES.length * 3}</b>ตอนจบ</span><button id="set">ตั้งค่า</button></div>
      <button class="go" id="call">${ART.phone}<span>${S.jobs ? 'รับสายงานต่อไป' : 'รับสายงานแรก'}</span></button>
      <div class="row"><button id="gh">ผีพนักงาน</button><button id="tm">ลูกทีม</button><button id="book">สมุดผี</button><button id="shop">อุปกรณ์</button></div></section>`);
    const t = $('.tower'); t.scrollTop = y < 0 ? t.scrollHeight : y;
    tap('#call', calls, 'ring'); tap('#book', album); tap('#shop', shop); tap('#set', setup); tap('#gh', ghosts); tap('#tm', staff);
    tap('.fl', (e, ev) => { if (busy) return; if (ev.target.closest('[data-cash]')) return cash(); floor(e.dataset.f); });
    drawn = setInterval(() => { const e = $('.s-home [data-cash]'); if (e) e.textContent = 'รับเงิน ' + money(R.waiting(S, Date.now())); else if (!$('.s-home')) clearInterval(drawn); }, 20000);
    events();
  }
  function cash() { const n = R.settle(S, Date.now()); save(); SND.play('coin'); home(); toast(`ผีพนักงานหาเงินมาให้ ${money(n)} บาท`); }
  // เรื่องที่เกิดเมื่อกลับมาถึงออฟฟิศ: ทีละเรื่อง
  async function events() {
    if (busy) return; busy = true;
    try {
      const s = R.secret(S), a = R.applicant(S);
      if (S.jobs === 1 && !told && Object.keys(S.rooms).length === 1) { told = true; await say('noi', 'ชั้นมืดๆ นั่นว่างอยู่ มีเงินเมื่อไหร่แตะเพื่อต่อเติมได้เลย ห้องผีคุ้มสุด ผีหาเงินให้ตอนเราหลับ', 'sly'); }
      else if (s) { S.told[s] = 1; save(); await story(ART.person(s, 'sad'), [`คืนนั้นหลังเลิกงาน ${D.TEAM[s].name}นั่งอยู่คนเดียวในรถ`, ...D.TEAM[s].secret], 'big1'); busy = false; return home(); }
      else if (R.dramaNow(S)) { await drama(); busy = false; return home(); }
      else if (a && !S.told['ap_' + a.id]) { S.told['ap_' + a.id] = 1; save(); busy = false; return apply(); }
    } finally { busy = false; }
  }
  const drama = () => new Promise(res => {
    const e = R.dramaNow(S), g = S.hired[S.drama % (S.hired.length || 1)], pic = `${ART.person('noi', 'sly')}${ART.person('boss', 'scare')}${g ? ART.ghost(c0(g).kind, g) : ART.person('khem', 'scare')}`;
    const gain = x => [x.money && `${x.money > 0 ? '+' : ''}${x.money} บาท`, x.merit && `บุญ +${x.merit}`, x.mood && S.hired.length && `ผีในออฟฟิศอารมณ์${x.mood > 0 ? 'ดีขึ้น' : 'เสียนิดหน่อย'}`].filter(Boolean).join(' · ');
    show('drama', `<header><h1>วุ่นอีกแล้ว</h1></header><div class="pic trio">${pic}</div><p class="tx">${e.t}</p><div class="three">${e.a.map((a, i) => `<button data-a="${i}"><b>${a[0]}</b></button>`).join('')}</div>`);
    tap('[data-a]', async b => { const a = R.drama(S, +b.dataset.a); if (!a) return; save(); SND.play((a[1].money || 0) > 0 ? 'coin' : 'ok'); await story(pic, [a[2] + (gain(a[1]) ? `<em>${gain(a[1])}</em>` : '')], 'trio'); res(); }, null);
  });
  // ---------- ห้อง ----------
  function floor(k) {
    const o = D.OFFICE[k], n = S.rooms[k] || 0, p = R.roomPrice(S, k), q = sheet(`<h2>${o.name}</h2><p class="sub">${n ? 'ขั้น ' + n + ' จาก ' + o.max : 'ยังไม่ได้ต่อเติม'}</p><div class="fpre">${ART.floor(k, n + (p ? 1 : 0), { ghosts: S.hired.map(id => ({ kind: c0(id).kind, id, work: 1 })), team: S.staff.slice(2) })}</div>${n ? `<p><b>ตอนนี้</b> ${o.text(n)}</p>` : ''}${p ? `<p><b>${n ? 'ขั้นต่อไป' : 'สร้างแล้วได้'}</b> ${o.text(n + 1)}</p><button class="go" id="bd" ${S.money < p ? 'disabled' : ''}><span>${n ? 'ขยาย' : 'ต่อเติม'} ${money(p)} บาท</span></button>${S.money < p ? `<p class="sub mid">ยังขาดอีก ${money(p - S.money)} บาท</p>` : ''}` : '<p class="mid">เต็มขั้นแล้ว สวยที่สุดในซอย</p>'}${n && k === 'ghost' ? '<button class="go alt" id="vis"><span>ไปหาผีพนักงาน</span></button>' : ''}${n && k === 'rest' ? '<button class="go alt" id="vis"><span>ดูลูกทีม</span></button>' : ''}`);
    const b = q.w.querySelector('#bd'), v = q.w.querySelector('#vis'); if (b) b.onclick = () => { if (!R.build(S, k, Date.now())) return; save(); SND.play('gong'); SND.play('coin'); q.shut(); home(); const f = $(`[data-f=${k}]`); f.classList.add('new'); toast(n ? 'ขยายห้องแล้ว' : 'ห้องใหม่เปิดใช้แล้ว'); };
    if (v) v.onclick = () => { SND.play('tap'); q.shut(); k === 'ghost' ? ghosts() : staff(); };
  }
  // ---------- ผีพนักงาน ----------
  const bar = (n, cls) => `<span class="mbar ${cls}"><i style="width:${n}%"></i></span>`;
  function ghosts() {
    const work = R.working(S), q = sheet(`<h2>ผีพนักงาน</h2><p class="sub">${!S.hired.length ? 'ยังไม่มีเลย ตอนจบงาน เลือก "ชวนมาทำงานด้วย"' : !S.rooms.ghost ? 'ต่อเติมห้องผีพนักงานก่อน แล้วจะเริ่มหาเงินให้' : `หาเงินได้ชั่วโมงละ ${money(R.perHour(S))} บาท เก็บไว้ให้นาน ${D.CAP} ชั่วโมง`}</p><div class="alb">${S.hired.map(id => `<button data-g="${id}">${ART.ghost(c0(id).kind, id)}<span><b>${c0(id).ghost}</b><small>แผนก${D.STAFF[id].job} · ${work.includes(id) ? 'กำลังทำงาน' : 'นอนเล่นอยู่'}</small>${bar(R.moodOf(S, id), 'md')}${caring(id) ? '<small class="red">วันนี้ยังไม่ได้คุยกัน</small>' : ''}</span></button>`).join('')}</div>`);
    q.w.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { SND.play('tap'); q.shut(); ghost(b.dataset.g); });
  }
  function ghost(id) {
    const z = D.STAFF[id], x = c0(id), q = sheet('<div class="gp"></div>'), box = q.w.querySelector('.gp'), chat = z.chat[(dayN() + id.length) % z.chat.length], back = q.w.querySelector('.x'); q.w.onclick = null; back.textContent = 'กลับ'; back.onclick = () => { SND.play('tap'); q.shut(); if ($('.s-home')) home(); ghosts(); };
    const draw = (line = '', ans = '') => {
      const cd = R.cared(S, id, day()), b = R.bondOf(S, id), m = S.mem[id] || 0, goal = [3, 8][m];
      box.innerHTML = `<h2>${x.ghost}</h2><p class="sub">แผนก${z.job}</p><div class="gpic">${ART.ghost(x.kind, id)}</div>${line ? `<p class="bal">${line}</p>` : ''}${ans || `<div class="two2"><div><small>อารมณ์</small>${bar(R.moodOf(S, id), 'md')}</div><div><small>${goal ? `สนิทกัน ${Math.min(b, goal)}/${goal}` : 'สนิทกันที่สุด'}</small>${bar(goal ? Math.min(100, b / goal * 100) : 100, 'bd')}</div></div><p class="sub">พาไปทำงาน: ${z.duty}</p>
        ${R.nextMem(S, id) >= 0 ? '<button class="go" data-m><span>ฟังเรื่องที่เขาอยากเล่า</span></button>' : ''}<button class="wd" data-t ${cd.talk ? 'disabled' : ''}>${cd.talk ? 'วันนี้คุยกันแล้ว' : 'คุยด้วย'}</button><button class="wd" data-f ${cd.food || S.money < 40 ? 'disabled' : ''}>${cd.food ? 'วันนี้ได้ของโปรดแล้ว' : `ให้${z.fav} 40 บาท`}</button>${m ? '<button class="wd" data-r>ฟังเรื่องเดิมอีกครั้ง</button>' : ''}`}`;
      const on = (s, f) => box.querySelectorAll(s).forEach(e => e.onclick = () => { SND.play('tap'); f(e); });
      on('[data-t]', () => { draw(chat[0], chat.slice(1).map((a, i) => `<button class="wd" data-i="${i}">${a[0]}</button>`).join('')); });
      on('[data-i]', e => { const a = chat[+e.dataset.i + 1]; R.care(S, id, 'talk', day(), !!a[1]); save(); SND.play(a[1] ? 'soul' : 'empty'); draw(a[1] ? R.pick(Math.random, ['(ลอยหมุนหนึ่งรอบ ดีใจมาก)', 'พูดแบบนี้ พรุ่งนี้มาคุยอีกนะ', '(ไฟในห้องสว่างขึ้นนิดหนึ่ง)']) : R.pick(Math.random, ['...', '(ค่อยๆ จมลงไปในพื้น)', 'อ๋อ... ครับ... ค่ะ'])); });
      on('[data-f]', () => { if (R.care(S, id, 'food', day())) { save(); SND.play('coin'); draw(`${z.fav}! จำได้ด้วยเหรอว่าชอบ`); } });
      const mem = async n => { q.shut(); await story(ART.ghost(x.kind, id), [`${x.ghost}นั่งลงข้างๆ เงียบอยู่ครู่หนึ่ง`, z.mem[n]], 'big1'); home(); ghost(id); };
      on('[data-m]', () => { const n = R.nextMem(S, id); if (n < 0) return; S.mem[id] = n + 1; save(); mem(n); }); on('[data-r]', () => mem((G = (G + 1) % m)));
    }; let G = -1; draw();
  }
  // ---------- ลูกทีม ----------
  function staff() {
    const a = R.applicant(S), nx = D.APPLY.find(x => !S.staff.includes(x[0])), q = sheet(`<h2>ลูกทีม</h2><p class="sub">ออกงานด้วยกันครบ ${D.WITH} งาน เขาจะเล่าความลับให้ฟัง</p><div class="alb">${a ? `<button data-ap>${ART.person(a.id, 'happy')}<span><b>${D.TEAM[a.id].name}มาสมัครงาน</b><small>แตะเพื่อสัมภาษณ์</small></span></button>` : ''}${S.staff.map(t => `<button data-s="${t}">${ART.person(t, 'calm')}<span><b>${D.TEAM[t].name}</b><small>${D.TEAM[t].good}</small><small class="bad">${D.TEAM[t].bad}</small><small>${S.told[t] ? 'แตะเพื่อฟังความลับอีกครั้ง' : `ออกงานด้วยกัน ${Math.min(D.WITH, S.with[t] || 0)}/${D.WITH}`}</small></span></button>`).join('')}</div>${nx && !a ? `<p class="sub mid">อีก ${nx[1] - S.jobs} งาน จะมีคนมาสมัครเพิ่ม</p>` : ''}`);
    const ap = q.w.querySelector('[data-ap]'); if (ap) ap.onclick = () => { SND.play('tap'); q.shut(); apply(); };
    q.w.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => { const t = b.dataset.s; if (!S.told[t]) return toast('ยังไม่สนิทพอจะเล่า'); SND.play('tap'); q.shut(); await story(ART.person(t, 'sad'), D.TEAM[t].secret, 'big1'); home(); });
  }
  function apply() {
    const a = R.applicant(S); if (!a) return; const t = D.TEAM[a.id];
    show('apply', `<header><h1>มีคนมาสมัครงาน</h1><p>${t.name} ตำแหน่ง${t.job}</p></header><div class="cli">${ART.person(a.id, 'happy')}</div><div class="cvb"><p>${t.cv}</p><p class="gd">${t.good}</p><p class="bad">${t.bad}</p></div><div class="lines"><button class="yes" ${S.money < a.price ? 'disabled' : ''}><b>รับเข้าทีม</b> ค่าเซ็นสัญญา ${money(a.price)} บาท${S.money < a.price ? ' (เงินยังไม่พอ เขารอได้)' : ''}</button><button class="later">ขอคิดดูก่อน</button></div>`);
    tap('.later', home); tap('.yes', async () => { if (!R.recruit(S)) return; save(); SND.play('coin'); home(); await say(a.id, R.pick(Math.random, D.EMPTY2[a.id]), 'happy'); toast(`${t.name}เข้าทีมแล้ว เลือกพาไปได้ตอนเตรียมทีม`); });
  }
  return { home, news, floor, ghosts, ghost, staff, apply };
};
