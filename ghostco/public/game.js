// ลำดับหน้าจอ: ออฟฟิศ → สายเข้า → คุยกับลูกค้า → จัดของ → ค้นบ้าน → สมุดคดี → เผชิญหน้า → ตัดสินใจ → ผลงาน
{
  const app = document.getElementById('app'), $ = q => app.querySelector(q), $$ = q => [...app.querySelectorAll(q)], KEY = 'ghostco1', wait = MINI.wait, rand = R.rng(Date.now() | 0);
  const calmFx = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S; try { S = R.loadSave(JSON.parse(localStorage.getItem(KEY))); } catch { S = R.newSave(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
  let J = null, F = null, G = {}, room = '', busy = false, tickT = 0, glimpse = null, seen = false, offers = null;
  const CAT = { k: ['ผีชนิดไหน', '#ff5a78'], w: ['เป็นใคร', '#ffb21a'], y: ['ค้างใจอะไร', '#25c4a8'] }, HOW = { catch: 'จับ', send: 'ส่งไปเกิด', hire: 'จ้าง' }, money = n => n.toLocaleString('en-US');
  SND.mute(S.mute);

  const show = (name, html) => { clearInterval(tickT); app.dataset.s = name; app.innerHTML = `<main class="s-${name}">${html}</main>`; app.scrollTop = 0; };
  const tap = (q, fn, snd = 'tap') => $$(q).forEach(e => e.onclick = ev => { if (snd) SND.play(snd); fn(e, ev); });
  // กล่องคำพูด: แตะเพื่อไปต่อ
  const say = (who, text, mood = 'calm') => new Promise(res => {
    const z = D.STAFF[who], name = who === 'ghost' ? (F && F.right.w ? c().ghost : 'ผี') : z ? c0(who).ghost : D.TEAM[who].name + (J && J.team && !J.team.includes(who) ? ' (วิทยุ)' : '');
    const w = document.createElement('div'); w.className = 'say'; w.innerHTML = `<div class="sayb"><span class="fc">${who === 'ghost' ? ART.ghost(c().kind, J.team && F ? c().id : '') : z ? ART.ghost(c0(who).kind, who) : ART.person(who, mood)}</span><p><b>${name}</b>${text}</p></div>`;
    app.append(w); const at = performance.now(); w.onclick = () => { if (performance.now() - at < 250) return; SND.play('tap'); w.remove(); res(); };
  });
  const toast = t => { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; app.append(e); setTimeout(() => e.remove(), 2300); };
  const c0 = R.caseOf, c = () => c0(J.caseId);
  const trio = (mood = 'calm') => `<span class="mini3">${J.team.map(t => ART.person(t, mood)).join('')}</span>`;
  // เปิดมินิเกมพร้อมแต้มช่วยจากทีม ห้องลงยันต์ และผีที่พาไป
  const mg = (k, o) => MINI.play(k, { ...o, more: (o.more || 0) + J.fx.easy + (k === 'trace' ? J.fx.trace : 0), need: o.need && Math.max(6, o.need - J.fx.mash - Math.round(J.fx.easy / 4)) });
  // หน้าต่างลอย
  const sheet = (html, cls = '') => { const w = document.createElement('div'); w.className = 'sheet ' + cls; w.innerHTML = `<div class="shb"><button class="x" aria-label="ปิด">ปิด</button>${html}</div>`; app.append(w); const shut = () => w.remove(); w.querySelector('.x').onclick = () => { SND.play('tap'); shut(); }; w.onclick = e => { if (e.target === w) shut(); }; return { w, shut }; };

  // เรื่องเล่าทีละหน้า: ตอนจบ ความลับ ความทรงจำ
  const story = (pic, T, cls = '') => new Promise(res => { let i = 0; const d = () => { show('end', `<div class="pic ${cls}">${pic}</div><p class="tx">${T[i]}</p><small>แตะเพื่ออ่านต่อ</small>`); $('main').onclick = () => { SND.play('tap'); if (++i < T.length) d(); else res(); }; }; d(); });

  // ---------- 1 ออฟฟิศ (ภาพ + ห้อง + ผีพนักงาน + ลูกทีม = officeview.js) ----------
  const office = OFFICE({ S, app, $, $$, show, tap, say, sheet, toast, save, money, story, calls: () => calls(), album: () => album(), shop: () => shop(), setup: () => setup() });
  function home() { J = F = null; offers = offers && offers.length ? offers : null; SND.drone(false); office.home(); }
  function setup() {
    const q = sheet('<h2>ตั้งค่า</h2><div class="gears" style="margin-top:12px"></div>'), draw = () => {
      q.w.querySelector('.gears').innerHTML = [['mute', 'เสียง', 'เพลงหลอนและเสียงกด', !S.mute], ['soft', 'ลดความน่ากลัว', 'ไม่มีผีพุ่งใส่จอ ไม่มีไฟกะพริบ', S.soft]].map(x => `<button data-t="${x[0]}" class="${x[3] ? 'on' : ''}"><span><b>${x[1]}</b>${x[2]}</span><em>${x[3] ? 'เปิด' : 'ปิด'}</em></button>`).join('');
      q.w.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S[b.dataset.t] = !S[b.dataset.t]; SND.mute(S.mute); save(); SND.play('tap'); draw(); });
    }; draw();
  }
  const flick = on => app.classList.toggle('flick', on && !S.soft);
  function album() {
    sheet(`<h2>สมุดผี</h2><p class="sub">ผีหนึ่งตนมีสามตอนจบ · งานด่วนปิดไปแล้ว ${S.quick} งาน</p><div class="alb">${D.CASES.map(x => { const e = S.ends[x.id]; return `<article class="${e ? '' : 'no'}">${ART.ghost(x.kind, x.id)}<div><b>${e ? x.ghost : 'ยังไม่เคยเจอ'}</b><small>${e ? x.title : D.KINDS[x.kind].name + (S.ran[x.id] ? ' · เคยหนีมาแล้ว' : '')}</small><span>${Object.keys(HOW).map(h => `<i class="${e && e[h] ? 'on' : ''}">${HOW[h]}</i>`).join('')}</span>${e && e.send ? `<small>ของที่ระลึก: ${x.gift}</small>` : ''}</div></article>`; }).join('')}</div>`);
  }
  function shop() {
    const q = sheet(`<h2>ซื้ออุปกรณ์</h2><p class="sub">มีเงิน ${money(S.money)} บาท ซื้อครั้งเดียวใช้ได้ตลอด</p><div class="gears">${Object.entries(D.GEAR).map(([id, g]) => `<button data-g="${id}" ${S.gear.includes(id) || S.money < g.price ? 'disabled' : ''}>${ART.gear(id)}<span><b>${g.name}</b>${g.text}</span><em>${S.gear.includes(id) ? 'มีแล้ว' : money(g.price)}</em></button>`).join('')}</div>`);
    q.w.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { if (R.buy(S, b.dataset.g)) { SND.play('coin'); save(); q.shut(); home(); shop(); } });
  }

  // ---------- 2 สายเข้า ----------
  function calls() {
    offers = offers || R.offers(S, rand);
    show('calls', `<header><h1>สายเข้า</h1><p>${offers.length > 1 ? 'เลือกรับได้หนึ่งงาน' : 'ลูกค้ารายแรกของคืนนี้'}</p></header><div class="cards ${offers.length > 2 ? 'tight' : ''}">${offers.map((o, i) => { const x = R.caseOf(o.caseId), u = D.RULES[o.rule]; return `<button class="cc" data-i="${i}">${ART.person(x.client, S.ran[x.id] ? 'sad' : 'scare')}<span><b>${x.clientName}</b><q>${x.call[0]}</q><i class="rule r-${o.rule}">${u.name}${u.pay ? ' · จ่ายเพิ่ม 20%' : ''}</i>${S.ran[x.id] ? '<small>ผีตนนี้เคยไล่ทีมเราออกมา</small>' : x.quick ? '<small>งานด่วน จบในบ้านเดียว</small>' : S.ends[x.id] ? '<small>เคยรับงานนี้ ลองตอนจบอื่นได้</small>' : ''}</span></button>`; }).join('')}</div><button class="back" id="bk">กลับออฟฟิศ</button>`);
    tap('.cc', e => talk(offers[+e.dataset.i])); tap('#bk', home);
  }
  function talk(o) {
    const x = R.caseOf(o.caseId); G = { offer: o, lie: false }; J = { caseId: o.caseId };
    show('talk', `<header><h1>${x.clientName}</h1><p>มีหนึ่งประโยคที่ไม่จริง แตะประโยคที่คิดว่าโกหก</p></header><div class="cli">${ART.person(x.client, 'scare')}</div><div class="lines">${x.call.map((t, i) => `<button data-i="${i}">${t}</button>`).join('')}</div>`);
    tap('.lines button', async e => { if (G.done) return; G.done = true; const ok = +e.dataset.i === x.lie; G.lie = ok; e.classList.add(ok ? 'y' : 'n'); SND.play(ok ? 'ok' : 'bad'); $('.cli').innerHTML = ART.person(x.client, ok ? 'sad' : 'calm');
      await wait(500); await say(ok ? 'noi' : 'boss', ok ? `จับได้แล้ว ${x.truth}` : 'ผมว่าประโยคนั้นเขาพูดจริงนะพี่ ช่างมัน ไปดูที่บ้านกัน', ok ? 'sly' : 'calm'); prep(); }, null);
  }

  // ---------- 3 จัดของ ----------
  function prep() {
    const o = G.offer, u = D.RULES[o.rule], room = S.rooms.yant >= 3 ? 3 : 2; let sel = S.gear.slice(0, room);
    const draw = () => {
      const many = S.staff.length > 3, T = S.staff.map(id => { const t = D.TEAM[id]; return many ? `<button data-t="${id}" class="${S.team.includes(id) ? 'on' : ''}">${ART.person(id, S.team.includes(id) ? 'happy' : 'calm')}<b>${t.name}</b></button>` : `<div>${ART.person(id, id === 'boss' ? 'happy' : 'calm')}<b>${t.name}</b><small>${t.good}</small><small class="bad">${t.bad}</small></div>`; }).join('');
      show('prep', `<header><h1>เตรียมทีม</h1><p>${u.name}: ${u.text}</p></header>${many ? '<h2>ไปกันสามคน</h2>' : ''}<div class="team ${many ? 'many' : ''}">${T}</div>${many ? `<ul class="can">${S.team.map(id => `<li><b>${D.TEAM[id].name}</b> ${D.TEAM[id].good} <i>${D.TEAM[id].bad}</i></li>`).join('')}</ul>` : ''}
      ${S.hired.length ? `<h2>พาผีไปช่วยได้หนึ่งตน</h2><div class="team many gt">${S.hired.map(id => `<button data-d="${id}" class="${S.duty === id ? 'on' : ''}">${ART.ghost(c0(id).kind, id)}<b>${c0(id).ghost}</b></button>`).join('')}</div>${S.duty ? `<ul class="can"><li><b>${c0(S.duty).ghost}</b> ${D.STAFF[S.duty].duty}</li></ul>` : ''}` : ''}
      <h2>อุปกรณ์ ${room} ชิ้น</h2><div class="gears two">${S.gear.map(id => `<button data-g="${id}" class="${sel.includes(id) ? 'on' : ''}">${ART.gear(id)}<span><b>${D.GEAR[id].name}</b>${D.GEAR[id].text}</span></button>`).join('')}</div>
      <div class="foot"><button class="go" id="drive"><span>ออกรถ</span></button></div>`);
      const re = f => e => { const y = $('main').scrollTop; f(e.dataset); save(); draw(); $('main').scrollTop = y; };
      tap('[data-t]', re(d => { if (!S.team.includes(d.t)) S.team = [...S.team, d.t].slice(-3); })); tap('[data-d]', re(d => { S.duty = S.duty === d.d ? '' : d.d; }));
      tap('[data-g]', re(d => { sel = sel.includes(d.g) ? sel.filter(x => x !== d.g) : [...sel, d.g].slice(-room); })); tap('#drive', () => start(sel));
    }; draw();
  }
  async function start(gear) {
    J = R.makeJob(Date.now() | 0, G.offer.caseId, G.offer.rule, gear, S); J.lieFound = G.lie; G.guess = {}; seen = false; room = ''; offers = null; busy = false;
    show('drive', `<div class="road">${ART.van}</div><p>${R.pick(rand, ['ลุงคนขับบอกว่ารู้ทาง ผ่านไปสามซอยแล้วยังไม่ถึง', 'เจ๊หน่อยจดเลขไมล์ทุกหนึ่งกิโล', 'อาจารย์เข้มขอแวะเข้าห้องน้ำก่อนเจอผี', 'น้องบอสตั้งกล้องไลฟ์แล้ว คนดูสองคน คนหนึ่งคือแม่', ...(J.team.includes('chai') ? ['ลุงชัยขับผ่านสี่แยกเดิมรอบที่สาม แล้วบอกว่า ลุงแวะทักคนรู้จัก'] : []), ...(J.duty ? [`${c0(J.duty).ghost}นั่งเบาะหลัง เข็มขัดนิรภัยทะลุตัว เจ๊หน่อยยังบังคับให้คาด`] : [])])}</p>`); SND.play('step'); await wait(1900);
    SND.drone(true); house(); if (J.duty === 'seek') await say('seek', 'หนูเห็นแล้วว่าเขาซ่อนของไว้ไหน จะทำให้มันเรืองแสงสองที่นะ'); if (S.ran[J.caseId]) await say('ghost', 'มาอีกแล้วเหรอ คราวก่อนยังวิ่งไม่เหนื่อยใช่ไหม');
    if (!S.jobs) { await say('khem', 'แตะห้องเพื่อเข้าไป แล้วแตะของในห้องเพื่อค้น ต้องรู้ให้ได้ว่าเป็นผีอะไร เป็นใคร ค้างใจอะไร', 'calm'); await say('noi', 'ยิ่งค้นนาน ผียิ่งเฮี้ยน รู้ครบเมื่อไหร่กดสมุดคดีได้เลย เวลาเป็นเงินเป็นทอง', 'sly'); }
  }

  // ---------- 4 ค้นบ้าน ----------
  const hud = () => `<div class="hud"><button id="out">${room ? 'ดูทั้งบ้าน' : 'ถอนตัว'}</button><div class="hb"><small>ความเฮี้ยน</small><div class="haunt"><i style="width:${J.haunt}%"></i></div></div><small class="rl r-${J.rule}">${D.RULES[J.rule].name}</small></div>`;
  const found = k => J.found.filter(s => J.at[s].cat === k).length;
  const dock = () => `<div class="dock"><div class="ev">${R.CATS.map(k => `<span style="--c:${CAT[k][1]}"><b>${found(k)}</b>${CAT[k][0]}</span>`).join('')}</div><div class="row">${J.gear.includes('incense') ? `<button id="inc" ${J.incense ? '' : 'disabled'}>${ART.gear('incense')}จุดธูป</button>` : ''}<button class="go" id="nb"><span>เปิดสมุดคดี</span></button></div></div>`;
  function house(from = '') {
    room = '';
    show('house', `${hud()}<div class="hs">${ART.roof}<div class="grid">${D.ROOMS.map(q => { const left = Object.keys(q.spots).filter(s => !J.searched.includes(s)).length; return `<button class="cell ${J.rule === 'dark' ? 'dk' : ''} ${left ? '' : 'dn'}" data-r="${q.id}">${ART.room(q.id)}<b>${q.name}</b><em>${left ? 'ค้นได้ ' + left : 'ค้นครบ'}</em>${q.id === (from || 'living') ? trio() : ''}${J.fx.lamp && Object.keys(q.spots).some(s => J.at[s] && !J.searched.includes(s)) ? '<i class="lm">ยังมีเบาะแส</i>' : ''}</button>`; }).join('')}</div></div>${dock()}`);
    tap('.cell', e => { if (busy) return; if (glimpse && glimpse.parentNode === e) return spotGhost(); enter(e.dataset.r); }, 'step'); bind();
  }
  function bind() {
    tap('#out', async () => { if (busy) return; if (room) return house(room); const q = sheet('<h2>ถอนตัวไหม</h2><p class="sub">ได้แค่ค่าเสียเวลา และผีจะจำเราได้</p><button class="go" id="ry"><span>วิ่ง!</span></button>'); q.w.querySelector('#ry').onclick = () => { q.shut(); end('run'); }; });
    tap('#nb', () => { if (!busy) notebook(); }); tap('#inc', () => { if (R.burn(J)) { SND.play('soul'); bars(); toast('กลิ่นลาเวนเดอร์ลอยทั่วบ้าน ผีเริ่มใจเย็น'); $('#inc').disabled = true; } }, null);
    let n = 0; tickT = setInterval(() => { if (busy || document.hidden || $('.say') || $('.sheet') || $('.mini') || !J) return; if (++n % J.fx.tick === 0) { R.addHaunt(J, 1); bars(); } if (n % 9 === 5 && !room) peek(); if (J.haunt >= R.MAXH) forced(); }, 1000); bars();
  }
  const bars = () => { const i = $('.haunt i'); if (i) i.style.width = J.haunt + '%'; app.style.setProperty('--h', J.haunt / 100); };
  function peek() {   // เงาผีโผล่ในห้องอื่น: แตะทัน = รู้ชนิดผี
    if (glimpse) glimpse.remove(); const L = $$('.cell'); if (!L.length) return; const e = document.createElement('span'); e.className = 'glim'; e.innerHTML = ART.ghost(c().kind, ''); R.pick(rand, L).append(e); glimpse = e; setTimeout(() => { e.remove(); if (glimpse === e) glimpse = null; }, 2000);
  }
  async function spotGhost() { glimpse.remove(); glimpse = null; if (busy) return; busy = true; SND.play('scare'); if (!seen) { seen = true; await say('boss', `เห็นแล้วพี่! ${D.KINDS[c().kind].trait}`, 'scare'); } else await say('khem', 'มันรู้แล้วว่าเรารู้ว่ามันรู้', 'scare'); busy = false; }
  function enter(id) {
    room = id; const q = D.ROOMS.find(x => x.id === id);
    show('room', `${hud()}<div class="rs">${ART.room(id, '', 'xMidYMid meet')}<div class="lite ${J.rule === 'dark' ? 'on' : ''} ${J.fx.lamp ? 'wide' : ''}"></div>${trio(J.rule === 'dark' ? 'scare' : 'calm')}<b class="nm">${q.name}</b></div>${dock()}`);
    const rs = $('.rs'), light = e => { const b = rs.getBoundingClientRect(); rs.style.setProperty('--x', e.clientX - b.left + 'px'); rs.style.setProperty('--y', e.clientY - b.top + 'px'); }; rs.addEventListener('pointermove', light); rs.addEventListener('pointerdown', light);
    $$('.spot').forEach(e => { const s = e.dataset.s; e.setAttribute('role', 'button'); e.setAttribute('aria-label', q.spots[s]); if (J.searched.includes(s)) e.classList.add('done'); else if ((J.gear.includes('glass') && J.at[s]) || J.hint.includes(s)) e.classList.add('glow'); e.onclick = () => dig(e, s, q.spots[s]); }); bind();
  }
  const LOCK = { mash: n => ({ say: n + 'ติดแน่น ช่วยกันงัด', need: 13 }), trace: n => ({ say: n + 'ลงอาคมไว้ วาดยันต์แก้', more: 6 }), hold: n => ({ say: 'มีอะไรอยู่หลัง' + n + ' กลั้นหายใจไว้' }) };
  async function dig(e, s, name) {
    if (busy) return; if (J.searched.includes(s)) return toast('ค้นไปแล้ว'); busy = true; SND.play('creak'); e.classList.add('wig'); await wait(350);
    if (D.LOCKED[s] && !J.fx.open) {
      const k = D.LOCKED[s], ok = await mg(k, { ...LOCK[k](name), art: k === 'hold' ? ART.eyes : ART.person('khem', 'scare') });
      if (!ok) { R.addHaunt(J, 8); bars(); e.classList.remove('wig'); toast('ยังเปิดไม่ได้ ลองใหม่ได้'); busy = false; if (J.haunt >= R.MAXH) forced(); return; }
    }
    const q = R.search(J, s); e.classList.remove('wig', 'glow'); e.classList.add('done'); bars();
    if (q.clue) { SND.play('clue'); await clue(q.clue, name); $$('.ev span').forEach((x, i) => { x.firstChild.textContent = found(R.CATS[i]); }); } else { SND.play('empty'); let [w, t] = D.EMPTY[s]; if (!J.team.includes(w) || rand() < .35) { w = R.pick(rand, J.team); t = R.pick(rand, D.EMPTY2[w]); } await say(w, t, w === 'noi' ? 'sly' : w === 'yak' ? 'scare' : 'calm'); }
    if (q.full) { busy = false; return forced(); } if (q.scare) await scare(); busy = false;
    if (J.found.filter(x => !J.at[x].fake).length === 6 && !G.all) { G.all = true; await say('noi', 'หลักฐานน่าจะครบแล้วนะ เปิดสมุดคดีเถอะ ค่าล่วงเวลาเริ่มเดิน', 'sly'); }
  }
  const clue = (q, name) => new Promise(res => { const w = document.createElement('div'); w.className = 'sheet'; w.innerHTML = `<div class="clue" style="--c:${CAT[q.cat][1]}"><small>${name}</small><p>${q.text}</p>${q.fake ? '<p class="ink">หมึกยังไม่แห้งเลย</p>' : ''}<b>${CAT[q.cat][0]}</b></div>`; app.append(w); w.onclick = () => { SND.play('tap'); w.remove(); res(); }; });
  async function scare() {
    const n = J.stage, v = J.team[0]; SND.play('scare'); if (J.fx.scare) { R.addHaunt(J, J.fx.scare); bars(); } flick(true); if (n >= 2 && !S.soft) { const g = document.createElement('div'); g.className = 'jump'; g.innerHTML = ART.ghost(c().kind, '', 'mad'); app.append(g); setTimeout(() => g.remove(), calmFx ? 400 : 800); } await wait(900); flick(false);
    if (n === 1) return J.team.includes('khem') ? say('khem', R.pick(rand, D.SCARE), 'scare') : say(v, R.pick(rand, D.EMPTY2[v]), 'scare');
    const ok = n === 2 ? await mg('mash', { say: D.TEAM[v].name + 'โดนลากเข้าใต้เตียง ดึงไว้', need: 15, art: ART.person(v, 'scare') }) : await mg('hold', { say: 'มันยืนอยู่ข้างหลัง อย่าหายใจ', art: ART.ghost(c().kind, '', 'mad') });
    if (!ok) { R.addHaunt(J, 6); bars(); } await say(ok ? v : 'noi', ok ? v === 'khem' ? 'ข้าไม่ได้กลัว ข้าแค่ลงไปดูลาดเลา' : 'รอดแล้ว... เมื่อกี้ใครจับขา บอกทีว่าเป็นพวกเรา' : 'กางเกงขาดหนึ่งตัว จดลงบิลแล้ว', ok ? 'scare' : 'sly');
  }
  async function forced() { if (busy) return; busy = true; SND.play('scare'); await say('boss', 'ผีไม่รอแล้วพี่! มันมาหาเราเอง ต้องตอบเดี๋ยวนี้', 'scare'); busy = false; notebook(true); }

  // ---------- 5 สมุดคดี ----------
  function notebook(force) {
    const g = G.guess, back = room;
    const draw = () => {
      show('note', `<header><h1>สมุดคดี</h1><p>${J.found.length ? 'อ่านเบาะแส แล้วเลือกคำตอบ' : 'ยังไม่มีเบาะแส เดาล้วนๆ'}</p></header>${R.CATS.map(k => `<section style="--c:${CAT[k][1]}"><h2>${CAT[k][0]}</h2>${J.found.filter(s => J.at[s].cat === k).map(s => `<p class="cl">${J.at[s].text}${J.at[s].fake ? ' <i>(หมึกยังไม่แห้ง)</i>' : ''}</p>`).join('')}${k === 'k' && seen ? `<p class="cl">บอสเห็นกับตา: ${D.KINDS[c().kind].trait}</p>` : ''}${k === 'w' && J.lieFound ? `<p class="cl">จากในสาย: ${c().truth}</p>` : ''}<div class="opts">${J.opt[k].map((o, i) => `<button data-k="${k}" data-i="${i}" class="${g[k] === o ? 'on' : ''}" ${J.cut[k] === o ? 'disabled' : ''}>${k === 'k' ? D.KINDS[o].name : o}</button>`).join('')}</div></section>`).join('')}<div class="foot">${force ? '' : '<button class="back" id="bk">ค้นต่อ</button>'}<button class="go" id="face" ${R.CATS.every(k => g[k]) ? '' : 'disabled'}><span>เผชิญหน้า</span></button></div>`);
      tap('[data-k]', e => { const y = $('main').scrollTop; g[e.dataset.k] = J.opt[e.dataset.k][+e.dataset.i]; draw(); $('main').scrollTop = y; }); tap('#bk', () => back ? enter(back) : house()); tap('#face', faceOff);
    }; draw();
  }

  // ---------- 6 เผชิญหน้า ----------
  const more = n => ({ more: (F.right.k ? 6 : 0) + n });
  const calm = () => { const i = $('.calm i'); if (!i) return; i.style.width = F.calm + '%'; $('.lv').innerHTML = '<i></i>'.repeat(Math.max(0, F.lives)); $('.big3').classList.toggle('mad', F.calm < 45); };
  async function faceOff() {
    F = R.face(J, R.judge(J, G.guess)); busy = true; SND.play('scare'); const x = c(), kind = D.KINDS[x.kind];
    show('face', `<div class="fh"><div><small>ใจผี สงบถึงขีดแล้วคุยได้</small><div class="calm"><i></i><em></em></div></div><div class="lv" aria-label="พลาดได้อีก"></div></div><div class="big3">${ART.ghost(x.kind, x.id)}</div><div class="front">${J.team.map(t => ART.person(t, 'scare')).join('')}</div><div class="ans"></div>`); calm(); await wait(700);
    await say('khem', F.right.k ? `เจ้าคือ${kind.name}! ข้าเตรียมของมาถูกอย่าง` : `เจ้าคือ${D.KINDS[G.guess.k].name}! ...อ้าว ไม่ใช่เหรอ`, F.right.k ? 'sly' : 'scare');
    await say('ghost', F.right.w ? `...รู้ได้ยังไงว่าข้าเป็น${x.who}` : 'จำคนผิดแล้ว ข้าไม่ใช่คนนั้น');
    if (!F.right.y) await say('ghost', `ข้าไม่ได้ค้างใจเรื่องนั้น ไม่มีใครเข้าใจข้าเลย`);
    const WORD = { hide: 'จับให้ทัน ก่อนมันซ่อนไปอีก', beat: 'ตีกลองให้ตรงจังหวะรำ', pour: 'กรวดน้ำให้ หยุดให้ตรงขีด', light: 'ส่องไฟตามให้ทัน กระสือแพ้แสง', sway: 'โดนทับแล้ว! ดิ้นข้างที่ไฟติด' };
    const beats = [() => mini(kind.game, WORD[kind.game]), () => ask(x.talk[0]), () => mini('trace', 'วาดยันต์กันพลังผี', 6), () => ask(x.talk[1])];
    for (const b of beats) { await b(); if (F.lost) return run(); }
    for (let i = 0; !F.won; i++) { await say('khem', 'ใจมันยังไม่สงบ อีกยก!', 'scare'); await mini(i % 2 ? 'trace' : kind.game, i % 2 ? 'วาดยันต์อีกผืน' : WORD[kind.game], 6); if (F.lost) return run(); }
    decide();
  }
  async function hit(ok, n) { R.hit(F, ok, n); calm(); const g = $('.big3'); g.classList.remove('ouch', 'soft'); void g.offsetWidth; g.classList.add(ok ? 'soft' : 'ouch'); SND.play(ok ? 'gong' : 'scare'); if (!ok) { flick(true); setTimeout(() => flick(false), 500); } await wait(650); }
  const mini = async (k, t, m = 0) => hit(await mg(k, { say: t, ...more(m) }));
  const ask = async t => {
    await say('ghost', t.g); const a = await new Promise(res => { const L = R.shuffle(rand, t.a); $('.ans').innerHTML = L.map((q, i) => `<button data-i="${i}">${q[0]}</button>`).join(''); tap('.ans button', e => { $('.ans').innerHTML = ''; res(L[+e.dataset.i]); }); });
    await say('ghost', a[2]); if (!a[1] && J.fx.kind && !F.kind) { F.kind = 1; return say('muay', 'ขอโทษแทนเพื่อนนะคะ เขาไม่ได้หมายความอย่างนั้น... ไม่เป็นไรจริงไหมคะ', 'sad'); } await hit(!!a[1], 14);
  };
  async function run() { await say('boss', 'วิ่งงงงงง!', 'scare'); end('run'); }

  // ---------- 7 ตัดสินใจ + ผลงาน ----------
  function decide() {
    const x = c(), ok = R.choices(F); busy = false; SND.drone(false);
    const L = [['catch', 'จับใส่ขวด', 'ได้เงินเต็ม งานจบเร็ว', ''], ['send', 'ช่วยให้ไปเกิด', 'ได้เงิน 70% กับบุญ 10', 'ต้องไขคดีถูกทั้งสามข้อ'], ['hire', x.quick ? 'หางานให้ทำ' : 'ชวนมาทำงานด้วย', x.quick ? 'ได้เงิน 50% ผีในออฟฟิศอารมณ์ดีขึ้น' : S.hired.includes(x.id) ? 'เป็นพนักงานเราแล้ว มาเซ็นสัญญาใหม่' : 'ได้เงิน 50% กับพนักงานใหม่', 'ต้องรู้ว่าเขาเป็นใคร']];
    show('decide', `<header><h1>${ok.hire ? x.ghost : 'ผีไม่ทราบชื่อ'}</h1><p>ยอมฟังเราแล้ว จะเอายังไงดี</p></header><div class="big3 calm3">${ART.ghost(x.kind, x.id)}</div><div class="three">${L.map(q => `<button data-h="${q[0]}" ${ok[q[0]] ? '' : 'disabled'}><b>${q[1]}</b><span>${ok[q[0]] ? q[2] : q[3]}</span></button>`).join('')}</div>`);
    tap('[data-h]', e => end(e.dataset.h));
  }
  async function end(how) {
    const x = c(), ran = how === 'run', fresh = how === 'hire' && !x.quick && !S.hired.includes(x.id); if (!R.working(S).length) R.settle(S, Date.now()); const p = R.finish(S, J, how); save(); SND.drone(false); busy = false;
    if (!ran) { SND.play(how === 'catch' ? 'gong' : 'soul'); await story(`${how === 'send' ? ART.person(x.client, x.mood === 'sad' ? 'sad' : 'happy') : ''}${ART.ghost(x.kind, x.id)}${how === 'hire' ? `<b class="tag">${x.quick ? 'ได้งานแล้ว' : 'พนักงานใหม่'}</b>` : ''}`, x.end[how], 'e-' + how); }
    const rv = ran ? [1, 'วิ่งเร็วมากค่ะ เร็วกว่าที่คิดค่าบริการไว้'] : x.review[how], a = R.answer(x.id); SND.play('coin');
    show('bill', `<header><h1>${ran ? 'หนีรอดครบทุกคน' : 'ปิดงาน: ' + x.title}</h1></header><div class="slip"><h2>ใบเบิกโดยเจ๊หน่อย</h2>${p.rows.map(q => `<div><span>${q[0]}</span><b class="${q[1] < 0 ? 'neg' : ''}">${q[1] > 0 ? '+' : ''}${money(q[1])}</b></div>`).join('')}<div class="sum"><span>เข้าบริษัท</span><b>${money(p.total)} บาท</b></div>${p.merit ? `<div class="mer"><span>บุญ</span><b>+${p.merit}</b></div>` : ''}</div>
      <div class="rev">${ART.person(x.client, ran ? 'scare' : rv[0] > 3 ? 'happy' : rv[0] > 1 ? 'calm' : 'sad')}<p><span class="st" aria-label="${rv[0]} ดาว">${Array.from({ length: 5 }, (_, i) => `<svg class="o" viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.400 4.700 1.700 7.200-6.300-4-6.300 4 1.700-7.200-5.400-4.700 7-.6z" fill="${i < rv[0] ? '#ffc21a' : '#fff'}"/></svg>`).join('')}</span>${rv[1]}</p></div>
      ${!ran && F && !R.CATS.every(k => F.right[k]) ? `<p class="sol">เฉลย: ${D.KINDS[a.k].name} · ${a.w} · ${a.y}</p>` : fresh ? `<p class="sol">${S.rooms.ghost ? x.ghost + 'ย้ายเข้าห้องผีแล้ว ไปคุยด้วยได้ที่ออฟฟิศ' : 'สร้างห้องผีที่ออฟฟิศ แล้ว' + x.ghost + 'จะเริ่มทำงานหาเงิน'}</p>` : how === 'send' && x.gift ? `<p class="sol">ได้ของที่ระลึก: ${x.gift}</p>` : ''}<button class="go" id="nx">${ART.phone}<span>รับสายต่อไป</span></button><button class="back" id="hm">กลับออฟฟิศ</button>`);
    tap('#nx', () => office.news() ? home() : calls(), 'ring'); tap('#hm', home);
  }
  window.__gc = { get job() { return J; }, get face() { return F; }, get save() { return S; }, office, force: (id, rule) => { offers = [{ caseId: id, rule }]; calls(); } };   // (ใช้ตอนเทสต์)
  home();
}
