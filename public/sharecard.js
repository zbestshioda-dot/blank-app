// 🔔 browser push: opt in from ⚙️ / lifebook / a one-time card; the subscription is refreshed on every login
const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushState = () => !pushOK() ? 'no' : Notification.permission === 'granted' && (me?.pushN || 0) > 0 ? 'on' : Notification.permission === 'denied' ? 'denied' : 'off';
const b64u = s => { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushSub(first) {
  const reg = await navigator.serviceWorker.ready, key = b64u(G.vapid); let sub = await reg.pushManager.getSubscription();
  const same = sub?.options?.applicationServerKey && new Uint8Array(sub.options.applicationServerKey).every((v, i) => v === key[i]);
  if (sub && !same) { await sub.unsubscribe().catch(() => { }); sub = null; }   // the server's key changed: subscribe again
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  send({ t: 'pushsub', sub: sub.toJSON(), first: first ? 1 : 0 });
}
async function pushOn(first) {
  if (!pushOK()) return toast(/iP(hone|ad|od)/.test(navigator.userAgent) ? 'บน iPhone: กดปุ่มแชร์ ⬆️ → "เพิ่มไปยังหน้าจอโฮม" แล้วเปิดเกมจากไอคอนนั้น จึงเปิดแจ้งเตือนได้' : 'เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน', '🔔', false);
  if (!G?.vapid) return toast('เซิร์ฟเวอร์ยังไม่เปิดระบบแจ้งเตือน', '🔔', false);
  try { localStorage.setItem('ltPushAsk', '1'); } catch { }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return toast('ยังไม่ได้อนุญาตแจ้งเตือน · เปิดได้ที่การตั้งค่าเว็บไซต์ของเบราว์เซอร์', '🔕', false);
  try { await pushSub(first); toast('เปิดแจ้งเตือนแล้ว 🔔', '🔔'); } catch (e) { toast('เปิดแจ้งเตือนไม่สำเร็จ ลองใหม่อีกครั้ง', '🔔', false); }
}
function pushRefresh() { if (pushOK() && G?.vapid && Notification.permission === 'granted') pushSub(false).catch(() => { }); }
let pushAskAt = Infinity;   // once per device, a few minutes into the first session: invite to turn notifications on
setInterval(() => {
  if (Date.now() < pushAskAt || panel || !me || !pushOK() || Notification.permission !== 'default') return;
  try { if (localStorage.getItem('ltPushAsk')) return; localStorage.setItem('ltPushAsk', '1'); } catch { return; }
  pushAskAt = Infinity;
  dialog({ name: '🔔 แจ้งเตือน', face: null, lines: ['อยากให้เกมเตือนไหม? ตอนซอมบี้/หมาป่ากำลังบุก เพื่อนคอมเมนต์โพสต์ หรือสตรีคโบนัสใกล้หาย (ไม่เกินวันละ 4 ครั้ง)'],
    choices: [{ label: '🔔 เปิดแจ้งเตือน', fn: () => { dialogClose(); pushOn(true); }, cls: 'primary' }, { label: 'ไว้ก่อน', fn: dialogClose }] });
}, 5000);
// 💳 monthly card: a chip on screen while today's 💎20 is waiting to be claimed
setInterval(() => {
  const want = me?.card && !me.card.got && !panel, el = $('#cardChip');
  if (!want) { el?.remove(); return; }
  if (el) return;
  const d = document.createElement('button'); d.id = 'cardChip'; d.className = 'shareChip cardChip'; d.innerHTML = '💳 รับ 💎20 วันนี้<small>บัตรรายเดือน</small>';
  d.onclick = () => { FX.play('coin'); send({ t: 'cardclaim' }); d.remove(); };
  document.body.appendChild(d); popMoved();
}, 1500);
// 📤 share card: after a big moment a chip floats for 30 s; tapping it draws a square picture with your invite link to post anywhere
let shareCur = null, shareChipEl = null;
function shareOffer(o) {
  shareCur = o; if (!window.__ref) send({ t: 'refcode' });
  shareChipEl?.remove(); const d = shareChipEl = document.createElement('button'); d.id = 'shareChip'; d.className = 'shareChip';
  d.innerHTML = `📤 แชร์ความเท่!<small>${esc(shareText(o).title)}</small>`; d.onclick = () => { FX.play('click'); d.remove(); shareOpen(); };
  document.body.appendChild(d); popMoved(); setTimeout(() => { if (shareChipEl === d) d.remove(); }, 30000);
}
function shareText(o) {
  const it = o.item && G.items[o.item];
  return o.k === 'fish' ? { title: `ตกได้ ${it.name}!`, sub: `ปลาระดับ${G.fishRarity[it.rar] || ''}${it.temple ? ' · หาได้เฉพาะในวัด' : ''}${o.kg ? ` · ${o.kg.toFixed(2)} กก.` : ''} · ราคา ~${money(it.base)}`, bg: ['#0b4f7a', '#16a3c9'], pill: ['', '#6e6e6e', '#2e8a3a', '#1d6fc0', '#8a3cc4', '#c86a00', '#c22a3c'][it.rar], em: '🎣' }
    : o.k === 'zn' ? { title: 'รอดชีวิตคืนปล่อยผี!', sub: 'หนีซอมบี้ทั้งเมืองจนฟ้าสาง', bg: ['#2a0f2e', '#6b1d3a'], em: '🧟' }
    : o.k === 'ww' ? { title: 'รอดคืนจันทร์เต็มดวง!', sub: 'ไม่โดนหมาป่ากัดจนถึงเช้า', bg: ['#0e1636', '#3a3f8f'], em: '🐺' }
    : o.k === 'profile' ? { title: me?.name || 'ชาวเมือง Lifetown', sub: `${G.careers?.[me?.career]?.name || 'ชาวเมืองอิสระ'} · ทรัพย์สิน ${money(me?.worth || 0)}`, bg: ['#3b2412', '#c97b2e'], em: me?.pet && G.pets?.[me.pet]?.icon || '🏙️' }
    : { title: `ซื้อ${o.name || 'บ้าน'}หลังใหม่!`, sub: 'มีบ้านเป็นของตัวเองในเมืองแล้ว', bg: ['#6b3a12', '#e0a040'], em: '🏡' };
}
const shareLink = () => window.__ref?.code ? inviteLink(window.__ref.code) : location.origin + '/?utm_source=share';
async function shareCard(o) {
  try { await document.fonts.ready; } catch { }
  const c = document.createElement('canvas'); c.width = c.height = 1080; const g = c.getContext('2d'), T = shareText(o);
  const gr = g.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, T.bg[0]); gr.addColorStop(1, T.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1080);
  const rg = g.createRadialGradient(540, 520, 40, 540, 520, 460); rg.addColorStop(0, 'rgba(255,240,180,.55)'); rg.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = rg; g.fillRect(0, 0, 1080, 1080);
  if (o.k === 'fish') {   // under water: slanted light from above, square bubbles
    g.fillStyle = 'rgba(255,255,255,.07)'; for (const [x, w] of [[150, 130], [430, 70], [640, 190], [940, 90]]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 1.5 - 260, 920); g.lineTo(x - 260, 920); g.fill(); }
    [[118, 420, 5], [170, 330, 3], [140, 760, 4], [905, 360, 4], [960, 450, 6], [930, 740, 5], [860, 820, 3], [240, 830, 3], [980, 610, 3]].forEach(([x, y, r]) => { const q = 6; g.fillStyle = 'rgba(214,244,255,.5)'; for (const [a, b, w, h] of [[-r + 1, -r, 2 * r - 2, 1], [-r + 1, r - 1, 2 * r - 2, 1], [-r, -r + 1, 1, 2 * r - 2], [r - 1, -r + 1, 1, 2 * r - 2]]) g.fillRect(x + a * q, y + b * q, w * q, h * q); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x - (r - 2) * q, y - (r - 2) * q, q, q); });
  }
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = "600 40px Kodchasan, 'Noto Sans Thai', sans-serif"; g.globalAlpha = .85; g.fillText('Lifetown ชีวิตนี้ปั้นได้', 540, 106); g.globalAlpha = 1;
  g.font = "700 78px Kodchasan, 'Noto Sans Thai', sans-serif"; g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeText(T.title, 540, 210, 920); g.fillText(T.title, 540, 210, 920);
  g.font = "400 38px Kodchasan, 'Noto Sans Thai', sans-serif"; const sw = g.measureText(T.sub).width, sf = Math.min(1, 860 / sw); g.font = g.font.replace('38px', Math.floor(38 * sf) + 'px');   // a long line gets smaller letters, it stays inside the frame
  if (T.pill) { const w = sw * sf + 56; g.fillStyle = T.pill; g.beginPath(); g.roundRect(540 - w / 2, 236, w, 58, 29); g.fill(); } g.fillStyle = T.pill ? '#fff' : '#ffeec2'; g.fillText(T.sub, 540, 276 - (1 - sf) * 12, 900);
  const sp = o.k === 'fish' && atlas?.sprites[G.items[o.item].spr], big = o.k === 'fish' && await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = fishBig(o.item); });
  if (big) { const k = Math.min(860 / big.width, 490 / big.height), w = big.width * k, h = big.height * k; g.imageSmoothingQuality = 'high'; g.shadowColor = 'rgba(0,20,50,.45)'; g.shadowBlur = 24; g.shadowOffsetY = 18; g.drawImage(big, 540 - w / 2, 562 - h / 2, w, h); g.shadowColor = 'transparent'; }
  else if (sp && atlasImg) { const k = Math.min(760 / sp[2], 440 / sp[3]); g.imageSmoothingEnabled = false; g.drawImage(atlasImg, sp[0], sp[1], sp[2], sp[3], 540 - sp[2] * k / 2, 540 - sp[3] * k / 2, sp[2] * k, sp[3] * k); }
  else {
    const pi = pxAt(T.em); if (pi !== undefined) { g.imageSmoothingEnabled = false; pxDraw(g, pi, 735, 600, 320); } else { g.font = '260px serif'; g.fillText(T.em, 735, 690); }   // the game's own pixel picture, not the phone's emoji
    const p = P.get(myId); if (p && CH_ATLAS?.h) try { g.imageSmoothingEnabled = false; drawCharTo(g, p, 385, 800, 430 / CH_REF, 'front', 0); } catch { }
  }
  if (o.k === 'profile' && me?.aura) {
    const au = (me.auraDefs || []).find(x => x.id === me.aura);
    if (au) {
      g.font = '56px serif'; [[260, 440], [580, 410], [230, 640], [590, 660], [320, 760]].forEach(([ax, ay]) => g.fillText(au.p || au.icon, ax, ay));
      g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect(300, 800, 480, 52, 26); g.fill();
      g.font = "600 30px Kodchasan, 'Noto Sans Thai', sans-serif"; g.fillStyle = au.col || '#ffe875'; g.fillText(`${au.icon} ออร่าเดิน: ${au.name}`, 540, 836, 450);
    }
  }
  g.font = "600 44px Kodchasan, 'Noto Sans Thai', sans-serif"; g.fillStyle = '#fff'; g.fillText(`— ${me?.name || ''} —`, 540, 866, 900);
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 892, 1080, 188);
  g.fillStyle = '#ffd34d'; g.font = "700 42px Kodchasan, 'Noto Sans Thai', sans-serif"; g.fillText(window.__ref?.code ? `ใส่โค้ด ${window.__ref.code} รับไข่สัตว์เลี้ยงฟรี!` : 'มาเล่นด้วยกันสิ!', 540, 952, 920);
  g.fillStyle = '#fff'; g.font = "400 34px Kodchasan, 'Noto Sans Thai', sans-serif"; g.fillText(`เล่นฟรีบนเว็บ ไม่ต้องโหลด · ${location.host}`, 540, 1008, 920);
  [[12, 24, '#2a1d14'], [30, 20, '#8a5a34'], [22, 4, '#c98d55'], [43, 6, '#2a1d14']].forEach(([at, w, c]) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(at, at, 1080 - at * 2, 1080 - at * 2); });   // the game's wooden frame
  return c;
}
async function shareOpen() {
  const o = shareCur; if (!o) return;
  const c = await shareCard(o), url = c.toDataURL('image/png'), blob = await new Promise(r => c.toBlob(r, 'image/png')), T = shareText(o), link = shareLink();
  const file = blob && new File([blob], 'lifetown.png', { type: 'image/png' }), text = `${T.title} ${T.sub} · มาเล่น Lifetown ชีวิตนี้ปั้นได้ด้วยกัน`;
  const canFile = !!(file && navigator.canShare?.({ files: [file] }));
  document.querySelector('.shareBox')?.remove();
  const d = document.createElement('div'); d.className = 'shareBox';
  d.innerHTML = `<div class="in"><img src="${url}" alt=""><button class="reqX" data-s="x" aria-label="ปิด">✕</button><div class="row">${canFile ? '<button class="primary" data-s="native">📤 แชร์รูป</button>' : ''}<button data-s="save">💾 บันทึกรูป</button><button data-s="fb">📘 Facebook</button><button data-s="copy">📋 คัดลอกลิงก์</button></div><small>ลิงก์มีโค้ดชวนเพื่อนของคุณ เพื่อนเล่นครบ 30 นาที คุณได้ 💎</small></div>`;
  d.onclick = async e => {
    const b = e.target.closest('[data-s]'); if (e.target === d) return d.remove(); if (!b) return;
    const k = b.dataset.s;
    if (k === 'x') d.remove();
    else if (k === 'save') Object.assign(document.createElement('a'), { download: 'lifetown.png', href: url }).click();
    else if (k === 'native') navigator.share({ files: [file], text, url: link }).catch(() => { });
    else if (k === 'fb') window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link), '_blank', 'noopener');
    else if (k === 'copy') { try { await navigator.clipboard.writeText(`${text} ${link}`); toast('คัดลอกลิงก์แล้ว วางในแชท/โพสต์ได้เลย', '📋'); } catch { prompt('คัดลอกลิงก์นี้', link); } }
  };
  document.body.appendChild(d);
}