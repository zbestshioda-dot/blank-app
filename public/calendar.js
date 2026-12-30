'use strict';
/* 📅 the calendar of the town (23 Dec, user-set: pretty and fun to use): a wall calendar with the month's picture (you stand in it), festivals in colour, Sundays with a cup because the week closes that night.
   Tap a day = what happens on it, hour by hour; today also says what is on now and how long until the next. Below: what the town is racing for this week and who leads.
   (part of game.js: the server puts this file back at its `//#part calendar.js` line, inside game.js's wrapper) Look = public/css/calendar.css · festivals = server/calendar.js */
let CAL = null;
const CAL_M = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'], CAL_D = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'], CAL_DF = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];
const CAL_BG = [3, 10, 1, 2, 0, 7, 4, 1, 7, 4, 5, 3];   // the month's picture: a backdrop of scenes.js
const calNow = () => Date.now() + clockOff, calDn = t => Math.floor((t + 252e5) / 864e5), calDt = d => new Date(d * 864e5), calAt = d => d * 864e5 - 252e5;   // real time ↔ day number in Thailand
const calMs = m => ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][m];
const calF = d => CAL.fests.filter(f => f.from < calAt(d) + 864e5 && f.to > calAt(d));
function calDay(d) {   // everything with an hour on day d, in order: { at, end, ic, t, s, m: where a tap goes, b: its button }
  const C = CAL, b = calAt(d), h = x => b + x * 36e5, L = [];
  C.nm.forEach(([x, y], i) => L.push({ at: h(x), end: h(y), ic: '🏮', t: i ? 'ตลาดนัดรอบค่ำ' : 'ตลาดนัดรอบเที่ยง', s: 'ไข่สัตว์เลี้ยงกับของหายาก มีจำกัดทั้งเมือง', m: { fn: 'guide', key: 'square' }, b: 'พาไป' }));
  L.push({ at: h(20), end: C.fc.end && d === calDn(calNow()) ? C.fc.end : h(20 + C.min / 60), ic: '🎣', t: 'แข่งตกปลา', s: `ปลาตัวหนักสุดได้ ${money(C.prize)} แค่ร่วมก็ได้ ${money(C.join)}`, m: { fn: 'guide', key: 'fishclub' }, b: 'พาไป' });
  L.push({ at: h(20.5), end: h(21), ic: '🍲', t: 'วงชาบูที่ลานน้ำพุ', s: 'ใส่ของลงหม้อ 1 อย่าง แล้วกินด้วยกัน', m: { fn: 'guide', key: 'nbpot' }, b: 'พาไป' });
  if (calDt(d).getUTCMonth() === 11 && calDt(d).getUTCDate() === 31) L.push({ at: h(23), end: h(24.5), ic: '🍲', t: 'หม้อข้ามปีที่ลานน้ำพุ', s: 'ใส่ของได้ตั้งแต่สามทุ่ม กินด้วยกันห้าทุ่ม', m: { fn: 'guide', key: 'nbpot' }, b: 'พาไป' }, { at: h(24), end: h(24) + 6e4, ic: '🎆', t: 'พลุข้ามปี แล้วถ่ายรูปหมู่', s: 'ใครยืนใกล้ลานน้ำพุได้อยู่ในรูป', m: { fn: 'guide', key: 'nbpot' }, b: 'พาไป' });   // 🎆 docs/design/newyear.md
  L.push({ at: h(C.dist), ic: '🚩', t: 'นับคะแนนย่านแก๊ง', s: 'แก๊งที่คะแนนสูงสุดได้เป็นเจ้าของย่าน', m: { fn: 'openDist' }, b: 'ดู' });
  for (let t = C.lotto + Math.ceil((b - C.lotto) / C.lottoP) * C.lottoP; t < b + 864e5; t += C.lottoP) L.push({ at: t, ic: '🎟️', t: 'หวยเมืองออก', s: 'รางวัลที่ 1 ได้ 3 ล้าน LC', m: { fn: 'openLotto' }, b: 'ดู' });
  if (calDt(d).getUTCDay() === 0) L.push({ at: h(24), ic: '🏆', t: 'ปิดรายการประจำสัปดาห์', s: 'ประมูล ประกวดบ้านสวย และคู่รักประจำสัปดาห์' });
  if (calDn(C.elect.end - 1) === d) L.push({ at: h(24), ic: '🗳️', t: 'ปิดหีบเลือกตั้ง', s: 'คะแนนสูงสุดได้เป็นนายก', m: { fn: 'openMayor' }, b: 'ดู' });
  return L.sort((x, y) => x.at - y.at);
}
const calHm = t => { const d = new Date(t + 252e5); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
function calHtml(p) {
  const C = CAL; if (!C) return `<h2>ปฏิทิน</h2><div class="fk n5">${fkName('ปฏิทิน')}<p class="fkNo">กำลังเปิดปฏิทิน…</p></div>`;
  const t = calNow(), today = calDn(t), d0 = calDt(today), mo = clamp(p.mo || 0, 0, 3), first = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + mo, 1)), M = first.getUTCMonth(), f0 = first / 864e5, days = new Date(Date.UTC(first.getUTCFullYear(), M + 1, 0)).getUTCDate(), sel = p.d >= today ? p.d : today;
  const fNext = C.fests[0], fd = fNext && calDn(fNext.from) - today, note = fNext ? `<button class="calNote f-${esc(fNext.id)}" data-m="${svJ({ fn: 'calDay', d: Math.max(today, calDn(fNext.from)) })}"><small>${fd > 0 ? fd === 1 ? 'พรุ่งนี้' : `อีก ${fd} วัน` : 'ตอนนี้'}</small><i>${fNext.icon}</i><b>${esc(fNext.name)}</b></button>` : '';
  const cell = d => { const F = calF(d)[0], w = calDt(d).getUTCDay(), old = d < today; return `<button class="${d === today ? 'td ' : ''}${d === sel ? 'on ' : ''}${old ? 'old ' : ''}${F ? `f-${esc(F.id)}` : ''}" data-m="${svJ({ fn: 'calDay', d })}" ${old ? 'disabled' : ''}><b>${calDt(d).getUTCDate()}</b><u>${F ? F.icon : w === 0 ? '🏆' : ''}</u></button>`; };
  const nav = (n, ok, l) => `<button data-m="${svJ({ fn: 'fkSet', set: { mo: mo + n, d: 0 } })}" aria-label="${l}" ${ok ? '' : 'disabled'} class="${n < 0 ? 'l' : 'r'}"></button>`;
  const page = `<div class="calTop">${pplPic({ bg: CAL_BG[M], L: [{ f: pplMe(), x: 27 }], h: .78, d: .03, c: 'calPic' })}${note}</div><div class="calPg"><s></s><div class="calMo">${nav(-1, mo > 0, 'เดือนก่อน')}<b>${CAL_M[M]} <small>${first.getUTCFullYear() + (window.LT_LANG === 'en' ? 0 : 543)}</small></b>${nav(1, mo < 3, 'เดือนถัดไป')}</div>
    <div class="calG">${CAL_D.map(x => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(first.getUTCDay())}${Array.from({ length: days }, (_, i) => cell(f0 + i)).join('')}</div></div>`;
  const isT = sel === today, L = calDay(sel).sort((x, y) => isT ? ((x.end || x.at) <= t) - ((y.end || y.at) <= t) : 0), dt = calDt(sel), next = isT ? L.find(e => (e.end || e.at) > t) : null, F = calF(sel);
  const row = e => { const end = e.end || e.at, on = isT && e.at <= t && end > t, done = isT && end <= t, nx = e === next && !on, bt = e.b && !done ? `<button data-m="${svJ(e.m)}">${e.b}</button>` : '';
    return `<div class="calR ${on ? 'now' : nx ? 'nx' : done ? 'dn' : ''}"><time>${calDn(e.at) !== sel ? '24:00' : calHm(e.at)}</time><i>${e.ic}</i><span><b>${e.t}</b><small>${e.s}</small>${on ? `<em>เปิดอยู่ เหลือ <span class="qcd" data-t="${end}"></span></em>` : nx ? `<em>อีก <span class="qcd" data-t="${e.at}"></span></em>` : ''}</span>${done ? '<em>จบแล้ว</em>' : bt}</div>`; };
  const day = `<div class="fkHd"><span><b>${isT ? 'วันนี้' : sel === today + 1 ? 'พรุ่งนี้' : tr(CAL_DF[dt.getUTCDay()])}</b><small>${isT || sel === today + 1 ? CAL_DF[dt.getUTCDay()] + ' ' : ''}${dt.getUTCDate()} ${calMs(dt.getUTCMonth())}</small></span></div>${F.map(f => `<div class="calF f-${esc(f.id)}"><i>${f.icon}</i><span><b>${esc(f.name)}</b><small>${esc(f.text)}</small></span></div>`).join('')}<div class="calL">${L.map(row).join('')}</div>`;
  const card = (pic, b, s, em, m) => `<button data-m="${svJ(m)}">${pic}<b>${b}</b><small>${s}</small>${em ? `<em>${em}</em>` : ''}</button>`, evp = k => `<i style="background-image:url(assets/ev_${k}.webp?v=1)"></i>`;
  const cp = C.coup, el = C.elect;
  const week = `<div class="fkHd"><span><b>ลุ้นกันทั้งสัปดาห์</b><small>ปิดเที่ยงคืนวันอาทิตย์ อีก <span class="qcd" data-t="${C.weekEnd}"></span></small></span></div><div class="calW">
    ${card(C.auc?.spr ? `<i class="au"><canvas data-spr="${esc(C.auc.spr)}" width="120" height="96"></canvas></i>` : evp('auc'), 'ประมูลของหายาก', C.auc ? esc(C.auc.name) : 'ชุดนี้ขายหมดแล้ว รอชุดใหม่', C.auc ? C.auc.bid ? `${money(C.auc.bid)} <span data-raw>${esc(C.auc.by)}</span>` : 'ยังไม่มีคนเสนอ' : '', { fn: 'openAuc' })}
    ${card(evp('home'), 'ประกวดบ้านสวย', C.home ? `นำอยู่ <span data-raw>${esc(C.home.n)}</span>` : 'ยังไม่มีใครได้หัวใจ', C.home ? `❤️ ${C.home.hearts}` : '', { fn: 'openHomes' })}
    ${card(pplPic({ bg: 10, L: cp ? [{ f: cp.fa || {}, x: 34 }, { f: cp.fb || {}, x: 66 }] : [], h: .92, d: .12 }), 'คู่รักประจำสัปดาห์', cp ? `<span data-raw>${esc(cp.an)} กับ ${esc(cp.bn)}</span>` : 'ยังไม่มีคู่ไหนนำ', cp ? `💗 ${cp.n}` : '', { fn: 'openCouple' })}
    ${card(pplPic({ bg: 11, L: el.lead ? [{ f: el.lead.f || {}, x: 50 }] : [], h: .92, d: .12 }), 'เลือกตั้งนายก', el.lead ? `นำอยู่ <span data-raw>${esc(el.lead.n)}</span>` : 'ยังไม่มีผู้สมัคร', el.end > C.weekEnd ? `ปิดหีบ ${calDt(calDn(el.end - 1)).getUTCDate()} ${calMs(calDt(calDn(el.end - 1)).getUTCMonth())}` : `ผู้สมัคร ${el.n} คน`, { fn: 'openMayor' })}</div>`;
  const xmas = C.xmas && M === 11 ? `<button class="calX" data-m="${svJ({ fn: 'guide', key: 'workshop' })}">${evp('xmas')}<span><b>คราฟคริสต์มาส</b><small>เก็บเกล็ดหิมะไปคราฟที่โรงช่าง หมดเดือนนี้</small></span></button>` : '';
  return `<h2>ปฏิทิน</h2><div class="fk n5">${fkName('ปฏิทิน')}${page}${day}${week}${xmas}</div>`;
}
Object.assign(FN, {
  calDay(m) { if (!panel) return; const a = calDt(calDn(calNow())), b = calDt(m.d); panel.d = m.d; panel.mo = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth(); refreshPanel(true); $('.calPg + .fkHd')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
  fkSet(m) { if (!panel) return; Object.assign(panel, m.set); refreshPanel(true); },
});
