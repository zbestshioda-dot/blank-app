'use strict';
/* 🔗 links to friends outside the game (29 Dec, user ask): the shabu link (?pot=CODE: the friend starts beside the pot) and the postcard to somebody who has been away for a week (?card=ID).
   Here: the invitation over the login page, the window where a postcard is written, the box to send a link. Server = invite.js postcard.js town_card.js
   (part of game.js: the server puts this file back at its `//#part inviteview.js` line) Look = public/css/inviteview.css, design docs/design/invites.md */
const PCD = { v: null, n: '' }, PCD_BG = [1, 2, 5, 3];   // the four fronts: backdrops of scenes.js
const pcdFront = (b, f, n) => pplPic({ c: 'pdP', bg: PCD_BG[b] ?? 0, h: .74, L: [{ f: f || {}, n, x: 50 }] });
// ---- the invitation: who sent this link, over the login box
const INV = signupEntry.source === 'pot' ? { k: 'pot', v: signupEntry.code } : signupEntry.card ? { k: 'card', v: signupEntry.card } : null;
function invFace(g, W, H, R, d) {   // the friend, once the character pictures are here (clothes bought in the game come later, with the town)
  const im = INV.k === 'pot' ? nghImg('pot_bg') : null, a = im || sceneArt(PCD_BG[d?.p] ?? 0), w0 = im ? im.naturalWidth : SC_W, h0 = im ? im.naturalHeight : SC_H, k = w0 ? Math.max(W / w0, H / h0) * (im ? 1.63 : 1) : 0;   // (of the pot's picture only the stalls at the top: it has a pot of its own further down)
  g.imageSmoothingEnabled = !!im; if (k) g.drawImage(a, (W - w0 * k) / 2, im ? 0 : H - h0 * k, w0 * k, h0 * k);
  const pot = im && nghImg('nbpot_3'); if (pot && nghOk(pot)) { const h = H * .74, w = h * pot.naturalWidth / pot.naturalHeight; g.drawImage(pot, W * .5 - w / 2, H * .97 - h, w, h); }
  if (chImg && CH_ATLAS && d?.f) { const x = W * (im ? .17 : .5), y = H - 9 * R, t = H * (im ? .52 : .74); svShade(g, x, y, t * .22); drawCharTo(g, { g: d.f.g, lk: d.f.lk || {} }, x, y, t / CH_REF, im ? 'side' : 'front', 0); }
}
if (INV && $('#login').classList.contains('inv')) (async () => {
  const box = $('#lgInv'), b = box.querySelector('b'), p = box.querySelector('p'), go = box.querySelector('.lvGo'), no = box.querySelector('.lvNo'), pot = INV.k === 'pot', T = (e, s) => { (e.querySelector('span') || e).textContent = tr(s); };
  const shut = () => { $('#login').classList.remove('inv', 'inv-pot', 'inv-card'); dispatchEvent(new Event('resize')); };
  T(b, pot ? 'เพื่อนชวนไปกินชาบูด้วยกัน' : 'มีโปสการ์ดถึงคุณ'); T(p, pot ? 'วงชาบูที่ลานน้ำพุ ทุกคืน 20:30 ถึง 21:00' : 'กำลังเปิดอ่าน...'); T(go, pot ? 'ไปที่หม้อเลย ไม่ต้องสมัคร' : 'กลับเข้าเมือง'); T(no, pot ? 'มี ID อยู่แล้ว' : 'จำ ID หรือ PIN ไม่ได้');
  go.onclick = () => { shut(); if (pot) { nsPre(1); $('#guestBtn').click(); } else $('#inName').focus(); };
  no.onclick = () => { shut(); if (!pot) $('#lhBtn').click(); else $('#inName').focus(); };
  let d = null; try { const r = await fetch(`api/invite?${INV.k}=${INV.v}`); d = r.ok ? await r.json() : null; } catch { }
  if (d && pot) { b.innerHTML = `<span data-raw>${esc(d.n)}</span> ${esc(tr('ชวนไปกินชาบู'))}`; T(p, d.ny && d.ph !== 'shut' ? d.ph === 'eat' ? 'หม้อข้ามปีเปิดอยู่ตอนนี้ เที่ยงคืนดูพลุ แล้วถ่ายรูปหมู่ด้วยกัน' : 'คืนนี้ห้าทุ่มกินหม้อข้ามปี เที่ยงคืนดูพลุ แล้วถ่ายรูปหมู่ด้วยกัน' : d.ph === 'eat' ? 'หม้อเดือดอยู่ตอนนี้เลย กินกันถึงสามทุ่ม' : d.at - Date.now() < 12 * 36e5 ? 'คืนนี้ 20:30 ที่ลานน้ำพุ ไปใส่ของลงหม้อรอได้เลย' : 'ทุกคืน 20:30 ที่ลานน้ำพุ ไปเดินเล่นรอก่อนได้เลย'); }
  else if (d) { b.innerHTML = `${esc(tr('ถึง'))} <span data-raw>${esc(d.to)}</span>`; p.innerHTML = `<q>${esc(tr(d.m))}</q><small>${esc(tr('จาก'))} <span data-raw>${esc(d.n)}</span></small>`; }
  else if (!pot) T(p, 'โปสการ์ดใบนี้เก่าแล้ว แต่บ้านของคุณยังอยู่ที่เดิมนะ');
  chSheet('_base'); chSheet('f'); let n = 0; const cv = $('#liPic'), draw = () => { if (!$('#login').classList.contains('inv')) return; const R = Math.min(3, Math.max(1, devicePixelRatio || 1)), w = cv.clientWidth, h = cv.clientHeight; if (w) { cv.width = Math.round(w * R); cv.height = Math.round(h * R); invFace(cv.getContext('2d'), cv.width, cv.height, R, d); } if (n++ < 14) setTimeout(draw, n < 6 ? 250 : 1200); }; draw(); addEventListener('resize', draw);
})();
// somebody who plays already tapped the shabu link: the arrow shows the way
if (INV?.k === 'pot') { const go = setInterval(() => { if (!me || !G) return; clearInterval(go); if (!nbQuiet()) setTimeout(() => { if (!panel) setGuide('nbpot', false, true); }, 2500); }, 1000); }
// ---- a box to send a link: LINE first, then whatever the phone can share to
function linkBox({ h, s, text, link }) {
  const own = link + (link.includes('?') ? '&' : '?') + 'openExternalBrowser=1';   // LINE opens it in the real browser, where the friend's saved login is
  document.querySelector('.shareBox')?.remove(); const d = document.createElement('div'); d.className = 'shareBox ivBox';
  d.innerHTML = `<div class="in"><button class="reqX" data-s="x" aria-label="ปิด">✕</button><b>${h}</b><p>${s}</p><div class="row"><button class="primary" data-s="line">ส่งทาง LINE</button>${navigator.share ? '<button data-s="native">ส่งทางอื่น</button>' : ''}<button data-s="fb">Facebook</button><button data-s="copy">คัดลอกลิงก์</button></div><code data-raw>${esc(link)}</code></div>`;
  d.onclick = async e => {
    const b = e.target.closest('[data-s]'), k = b?.dataset.s; if (e.target === d || k === 'x') return d.remove(); if (!k) return; FX.play('click');
    if (k === 'line') window.open('https://line.me/R/share?text=' + encodeURIComponent(`${text}\n${own}`), '_blank', 'noopener');
    else if (k === 'native') navigator.share({ text, url: own }).catch(() => { });
    else if (k === 'fb') window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link), '_blank', 'noopener');
    else try { await navigator.clipboard.writeText(`${text} ${own}`); toast('คัดลอกแล้ว ไปวางในแชทได้เลย', '📋'); } catch { prompt(tr('คัดลอกลิงก์นี้'), own); }
  };
  document.body.appendChild(d);
}
// ---- 💌 the window
function pcdPanel(p) {
  const v = PCD.v, box = h => `<h2>โปสการ์ด</h2><div class="fk fr pd">${fkName('โปสการ์ด')}${h}</div>`; if (!p.asked) { p.asked = 1; send({ t: 'pcd' }); } if (!v) return box('<p class="fkNo">กำลังโหลด…</p>');
  const nw = v.I.filter(c => !c.seen), to = v.P.find(o => o.p === p.to), card = (f, n, b, m, foot) => `<div class="pdC">${pcdFront(b, f, n)}<p>${m}</p>${foot}</div>`;
  if (nw.length) return box(`${nw.map(c => card(c.f, c.n, c.p, c.m, `<small>จาก <span data-raw>${esc(c.n)}</span></small>`)).join('')}<p class="fkTip">ชาบูคนละชุดอยู่ในจดหมายแล้ว ชวนกันมากินได้เลย</p><div class="fkBt">${B('เก็บไว้', { t: 'pcd', op: 'seen' }, 'primary')}${B('ไปหาเพื่อน', { fn: 'open', kind: 'friends' })}</div>`);
  if (to) { const m = v.w.some(w => w[0] === p.m) ? p.m : v.w[0][0], b = p.b || 0;
    return box(`${card(pplMe(), '', b, v.w.find(w => w[0] === m)[1], `<small>ถึง <span data-raw>${esc(to.n)}</span></small>`)}<div class="fkHd"><b>เลือกภาพ</b></div><div class="pdB">${PCD_BG.slice(0, v.n).map((_, i) => `<button class="${i === b ? 'on' : ''}" data-m="${svJ({ fn: 'pcdSet', b: i })}" aria-label="ภาพที่ ${i + 1}">${pplPic({ bg: PCD_BG[i], L: [] })}</button>`).join('')}</div>
      <div class="fkHd"><b>เลือกคำ</b></div><div class="pdW">${v.w.map(([i, t]) => `<button class="${i === m ? 'on' : ''}" data-m="${svJ({ fn: 'pcdSet', m: i })}">${t}</button>`).join('')}</div><div class="fkBt pdG">${B('กลับ', { fn: 'pcdSet', to: '' })}${B('ส่งโปสการ์ด', { t: 'pcd', op: 'send', p: to.p, m, b }, 'primary', !v.left || to.no)}</div>`); }
  const row = o => `<button class="frO pdO" data-m="${svJ({ fn: 'pcdSet', to: o.p })}" ${o.no ? 'disabled' : ''}>${pplFace(o.f, o.n, 'off')}<span><b data-raw>${esc(o.n)}</b><small>${o.no ? 'ส่งไปแล้ว รอเขากลับมา' : `ไม่อยู่มา ${o.d} วัน`}</small></span></button>`;
  return box(`<div class="pdH"><b>ส่งหาเพื่อนที่หายไป</b><p>เลือกภาพกับคำ ได้ลิงก์ไปส่งทาง LINE เขากลับมาเมื่อไร ได้ชาบูกันคนละชุด</p><small>${v.left ? `สัปดาห์นี้ส่งได้อีก ${v.left} ใบ` : 'สัปดาห์นี้ส่งครบแล้ว'}</small></div>
    ${v.P.length ? `<div class="pdN">${v.P.map(row).join('')}</div>` : `<p class="fkNo">ยังไม่มีเพื่อนในสมุดเบอร์ที่หายไปเกิน 7 วัน</p><div class="fkBt">${B('ชวนเพื่อนใหม่ไปกินชาบู', { fn: 'potInv' }, 'primary')}</div>`}
    ${v.L.length ? `<div class="fkHd"><b>ใบที่ส่งไปแล้ว</b></div><div class="pdL">${v.L.map(c => `<div class="${c.back ? 'ok' : ''}">${pplFace(c.f, c.n)}<span><b data-raw>${esc(c.n)}</b><small>${c.back ? 'กลับมาแล้ว' : c.m}</small></span>${c.back ? '' : B('ส่งลิงก์', { fn: 'pcdLink', id: c.id })}</div>`).join('')}</div>` : ''}`);
}
function pcdNew(m) { PCD.v = m; if (panel?.kind === 'pcard') refreshPanel(true); }
const pcdShare = (id, n) => linkBox({ h: 'โปสการ์ดพร้อมส่งแล้ว', s: n ? `ส่งลิงก์นี้ให้ <span data-raw>${esc(n)}</span> เขากดแล้วเห็นโปสการ์ดของคุณเลย` : 'เพื่อนกดแล้วเห็นโปสการ์ดของคุณเลย', text: tr('มีโปสการ์ดถึงเธอจากเมือง Lifetown'), link: `${location.origin}/?card=${id}` });
function pcdSent(m) { if (panel?.kind === 'pcard') panel.to = ''; FX.play('chime'); pcdShare(m.id, m.n); }
Object.assign(FN, {
  pcdOpen(m) { openPanel({ kind: 'pcard', to: m.p || '' }); },
  pcdSet(m) { FX.play('pop'); for (const k of ['to', 'b', 'm']) if (k in m) panel[k] = m[k]; refreshPanel(true); },
  pcdLink(m) { pcdShare(m.id, PCD.v?.L.find(c => c.id === m.id)?.n); },
  potInv() { if (!window.__ref) { PCD.n = 'pot'; return send({ t: 'refcode' }); } linkBox({ h: 'ลิงก์นัดกินชาบู', s: 'เพื่อนกดแล้วโผล่ข้างหม้อเลย ไม่ต้องสมัคร เล่นครบ 30 นาทีคุณได้ไข่กับเพชรด้วย', text: tr('มากินชาบูด้วยกันที่เมือง Lifetown ทุกคืน 20:30 กดแล้วเข้าไปนั่งข้างหม้อได้เลย'), link: `${location.origin}/?pot=${window.__ref.code}` }); },
});
