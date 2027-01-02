'use strict';
// 🌐 network: socket, messages from the server (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ network
let lastMsgT = 0;
let connT = 0;
function connect() {
  if (ws && ws.readyState === 1) { sendLogin(); return; }
  if (ws && ws.readyState === 0) { if (Date.now() - connT < 6000) return; try { ws.onclose = null; ws.close(); } catch { } }
  if (ws && ws.readyState === 2) { try { ws.onclose = null; } catch { } ws = null; }   // a socket stuck "connecting" (phone woke from sleep): drop it and dial again
  connT = Date.now();
  const s = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => { if (s === ws && wantLogin) sendLogin(); };
  // 📦 the town itself (the first message) comes packed (server/bigsend.js); what arrives while it is being unpacked waits in line behind it
  let line = null; const read = d => { try { handle(JSON.parse(d)); } catch (err) { console.error('ws handle', err); } };
  s.binaryType = 'arraybuffer';
  ws.onmessage = e => {
    if (s !== ws) return; lastMsgT = Date.now(); LD.note = ''; if (line) return line.push(e.data); if (typeof e.data === 'string') return read(e.data);
    line = []; (async () => new Response(new Blob([e.data]).stream().pipeThrough(new DecompressionStream('gzip'))).text())()
      .then(t => { const q = line; line = null; if (s !== ws) return; read(t); for (const d of q) read(d); }, () => { UNZ = 0; s.close(); });   // (can't unpack after all: dial again and ask for it plain)
  };
  ws.onclose = e => {
    if (s !== ws) return;
    $('.nbFishPop')?.remove();
    const many = e?.code === 1008;   // this internet address has as many players as the server allows (server/netlimit.js)
    const why = 'มีคนเล่นจากเน็ตนี้เต็มแล้ว ปิดแท็บเกมที่เปิดซ้ำ หรือสลับไปใช้เน็ตมือถือ เกมจะลองเข้าให้เองเรื่อยๆ';
    if (many && LD.on) LD.note = why;   // (the loading screen lies over the toasts: it says so itself)
    else if (many) toast(why, '📶', false);
    else if (G && !restartAt) toast('การเชื่อมต่อหลุด กำลังเชื่อมต่อใหม่...', '📡', false);
    setTimeout(() => { if (wantLogin) connect(); }, many ? 10000 : 2000);
  };
}
// 🔧 the server is restarting for an update: a calm banner instead of "connection lost", gone once we are back in
let restartAt = 0;
function restartBar(on) {
  let b = $('#rsBar'); if (!on) { b?.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'rsBar'; b.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 8px);transform:translateX(-50%);z-index:10020;background:#2b1d14e8;color:#ffe7b0;border:2px solid #f0c25a;border-radius:12px;padding:8px 14px;font-size:14px;text-align:center;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;pointer-events:none'; document.body.appendChild(b); }
  b.innerHTML = '🔧 <b>กำลังอัปเดตเกม</b> กลับมาใน ~20 วินาที<br><small>ไม่ต้องทำอะไร ข้อมูลไม่หาย เกมจะต่อใหม่เอง</small>';
}
setInterval(() => { if (restartAt && Date.now() - restartAt > 120000) { restartAt = 0; restartBar(false); } }, 5000);   // never stuck on screen
// a random id for this phone/browser (kept in localStorage): lets admins see accounts played from the same device
const DEVID = (() => { try { let d = localStorage.getItem('lt_dev'); if (!d) { d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('lt_dev', d); } return d; } catch { return ''; } })();
let UNZ = typeof DecompressionStream === 'function' ? 1 : 0;
function sendLogin() { if (creds?.guest) return send({ t: 'guest', dev: DEVID, z: UNZ }); send({ t: 'login', ...creds, dev: DEVID, z: UNZ, source: signupEntry.source, clip: signupEntry.clip, code: signupEntry.code }); }
// a socket that stopped talking while the game is on screen (the phone switched networks): the world froze for players. The server
// sends the world every second, so 8 quiet seconds means the line is dead: drop it and reconnect.
setInterval(() => {
  if (!wantLogin || document.hidden || !ws) return;
  if (G && ws.readyState === 1 && lastMsgT && Date.now() - lastMsgT > 15000) { lastMsgT = Date.now(); try { ws.close(); } catch { } }
  else if (ws.readyState === 0 && Date.now() - connT > 8000 || ws.readyState === 3 && Date.now() - connT > 5000) connect();   // stuck dialling, or closed and the retry timer was lost while asleep
}, 2000);
function send(o) { if (o.item && LOCKS.has(o.item) && (o.t === 'toss' || o.a === 'sell' || o.a === 'list')) return toast('ของนี้ล็อกอยู่ ปลดล็อกในกระเป๋าก่อน', '🔒', false);   // 🔒 locked items can't be thrown away or sold
  if (o.t === 'act' && panel?.kind === 'market') { if (!o.st) o.st = panel.st || 'market'; if (panel.ph || o.st === 'market') o.ph = 1; } else if (o.t === 'act' && (panel?.ph || o.st === 'market')) o.ph = 1;
  if (o.t === 'yfarm' && o.op === 'plant' && o.crop) { farmLast = o.crop; try { localStorage.setItem('lt_fcrop', o.crop); } catch { } } if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; }
  if (G && (o.t === 'act' || o.t !== 'p' && Date.now() - pressT < 700) && !send.warn) { send.warn = 1; setTimeout(() => send.warn = 0, 3000); toast('เน็ตหลุดอยู่ คำสั่งนี้ยังไม่ถูกส่ง รอต่อได้แล้วลองอีกครั้ง', '📡', false); }   // 📡 what the player just pressed never disappears without a word; what the game asks by itself does
  return false; }
let pressT = 0; for (const k of ['pointerup', 'keydown', 'submit']) addEventListener(k, e => { if (k !== 'keydown' || e.key === 'Enter') pressT = Date.now(); }, true);
let fixId = 0;                          // the server's last position correction we have applied
const doAct = (st, a, extra = {}) => send({ t: 'act', st, a, ...extra });

let freeRn = '';   // 🤬 the server swapped a rude name for "ชาวเมือง…": the next rename is free (holds that name)
function handle(m) {
  switch (m.t) {
    case 'bar99': toast('บาร์เทนเดอร์: เมื่อ 30 ปีก่อน ก็มีคนมานั่งสั่งแบบนี้ทุกคืน... ก่อนจะเงียบไปเลย', '🍸', true, true); break;
    case 'nameReset': freeRn = me?.name || ' '; alert(`ชื่อเดิมของคุณมีคำไม่สุภาพ ระบบเปลี่ยนเป็น "${me?.name || ''}" ให้ก่อน · ตั้งชื่อใหม่ได้ฟรี 1 ครั้ง`); FN.rename(); break;
    case 'loginfail': if (G) { toast(m.msg, '⚠️', false); setTimeout(() => location.reload(), 2500); }   // in town already (a reconnect was refused): back to the login screen, never a frozen town
      if ((creds?.tok || creds?.google) && !m.create) { try { localStorage.removeItem('lt_creds'); } catch { } creds = null; } loginBusy(false); loginShake(); promo.open(); lgErr(m.msg, m.why); $('#createErr').textContent = m.msg; wantLogin = false; break;
    case 'newchar':     // new ID: pick gender + first shirt once
      loginBusy(false); wantLogin = false; $('#loginForm').classList.add('hidden');
      $('#createName').textContent = m.quick ? 'เล่นได้เลย ผูกบัญชีทีหลังในตั้งค่า' : 'ID: ' + m.name; $('#inCname').value = ''; $('#createErr').textContent = ''; introPlay(); break;
    case 'kicked': wantLogin = false; toast(m.msg, '⚠️', false); if (G) setTimeout(() => location.reload(), 2500); break;
    case 'init': lateGo(); setTimeout(choSend, 1200, 1);
      try { localStorage.setItem('lt_been', 1); } catch { }   // (played on this device before: the login page shows the ID fields first, index.html)
      if (!G) { OBX.egg = false; OBX.rewardAt = 0; }
      if (m.relog) {
        try { sessionStorage.removeItem('ltSignupTag'); } catch {}
        if (pendingInvite) send({ t: 'refcode' });
      }
      if (G && G.build && m.build !== G.build && !window._updLater) $('#updBar').classList.remove('hidden');   // 🔄 a new version is live: the player picks 'refresh now' or 'later' (user 17 Dec; it used to reload by itself)
      if (restartAt) { restartAt = 0; restartBar(false); toast('อัปเดตเสร็จแล้ว เล่นต่อได้เลย', '✨'); }     // a new version was deployed
      if (!G) setTimeout(() => FX.play('jingle', .8), 400);   // 🎵 town hook once per visit
      const stale = !G && PAGE_B && PAGE_B !== m.build; window._pgB ??= PAGE_B || m.build; window.trDeep?.(m); G = m; myId = m.id; dropInit(); { const T = G.map.tiles, d = G.map.dirt || []; for (let i = 0; i < d.length; i += 2) { const r = T[d[i + 1]]; if (r?.[d[i]] === 'c') T[d[i + 1]] = r.slice(0, d[i]) + 'm' + r.slice(d[i] + 1); } const L = G.map.look || []; for (let i = 0; i < L.length; i += 3) { const r = T[L[i + 1]]; if (r?.[L[i]] === '.') T[L[i + 1]] = r.slice(0, L[i]) + L[i + 2] + r.slice(L[i] + 1); } } /* 🟫 winding park paths: dirt ('m' draws as g_dirt); 🌷 look-only paving (server/decor.js) */ setTimeout(joyFixShow, 0); if (isPwa()) setTimeout(() => me?.nb?.done && send({ t: 'nb.pwa', on: 1 }), 5000); /* 📲 home-screen 💎50 */ setTimeout(pushRefresh, 4000); pushAskAt = Date.now() + 4 * 60e3; adsInit(); P.clear(); buildAreas(); chCache.clear(); buildStaff(); fixId = 0; afkSent = false; running = false; $('#actBtn').classList.remove('run'); $('#runBtn').classList.remove('on'); lastInput = performance.now();
      if (!creds?.guest) { creds = m.relog ? { name: m.relog.name, tok: m.relog.tok } : creds.tok ? { name: creds.name, tok: creds.tok } : { name: creds.name, pin: creds.pin }; if (creds.tok) localStorage.setItem('lt_creds', JSON.stringify({ name: creds.name, tok: creds.tok })); } if (gPendLink) { const gc = gPendLink; gPendLink = null; setTimeout(() => send({ t: 'glink', google: gc }), 500); } promo.stop(); gMode = 'link'; if (stale && pageOld(m.build)) return;
      $('#login').classList.add('hidden'); $('#hud').classList.remove('hidden'); document.body.classList.add('inGame');
      chatLog.length = 0; m.chat.forEach(c => chatLog.push(c)); setTimeout(() => paintChatBox(), 0);
      { let tutDone = false; try { tutDone = !!localStorage.getItem('lt_tut2'); } catch { } tutPending = !!(m.isNew || !tutDone); }
      $('#topupBtn').classList.remove('hidden'); $('#topupBtn').onclick = () => { FX.play('click'); openPanel({ kind: 'gems' }); }; $('#passBtn').onclick = () => FN.openPass(); $('#meGems').onclick = e => { e.stopPropagation(); FX.play('click'); openPanel({ kind: 'gems' }); };
      if (m.isNew) { const go = () => me && !LD.on ? nsLife() : setTimeout(go, 30); go(); }   // 🎬 a brand-new character: the opening goes on under the loading screen (public/newscene.js)
      else if (tutPending) setTimeout(() => { if (!me) return; if (coachOn()) { tutPending = false; return; } endTut(); }, 400);
      else if (!creds?.guest) { setTimeout(() => { if (!me || panel || dlgQ || msQ) return; const prevN = localStorage.getItem('lt_news'); checkNews(); if (prevN === NEWS[0]?.v) { setTimeout(() => { if (!panel && !dlgQ && !msQ) { if (m.pay?.on && !payBackRef) payBanner(); else lkBanner(); } }, 2200); } }, 1100); } setTimeout(() => { send({ t: 'ms', a: 'view' }); send({ t: 'coop' }); send({ t: 'folks' }); send({ t: 'xtra' }); if (nbActive() && G.nbSteps && $('#tut').classList.contains('hidden') && !panel) nbAutoGuide(); }, 1500);   // 📕 know the main-story step so townsfolk can offer it
      if (payBackRef) { const r = payBackRef; payBackRef = ''; setTimeout(() => { send({ t: 'pay', op: 'check', ref: r }); payOpenRef = r; openPanel({ kind: 'topup' }); }, 1200); }
      break;
    case 'me': {
      const prev = me; me = m.d && prev ? { ...prev, ...m } : m; if ('bbLeft' in m) me._bbAt = Date.now(); if (!prev || prev.frame !== me.frame) setTimeout(paintPortrait, 0); $('#meName').textContent = me.name; $('#meName').dataset.len = String(me.name || '').length > 8 ? 'l' : ''; paintHud(); refreshPanel(); if (prev && (me.sh && (!prev.sh || !prev.sh.ev.length && me.sh.ev.length))) openPanel({ kind: 'shadow' }); if (prev && me.case && !prev.case) openPanel({ kind: 'detcase' });   /* 🔐 a new letter / the evidence / a new case opens by itself */
      if (prev && prev.pose !== 'bed' && me.pose === 'bed') sleepFade(); if (m.inv && MSV?.step?.k === 'give') { try { msHud(); } catch { } } if (me.gone?.length) for (const [id, p] of P) if (p.fid && me.gone.includes(p.fid)) P.delete(id); if (prev && prev.id === me.id) onMeDiff(prev, me); if (!prev || prev.misAt !== me.misAt) misReadyWatch(); if (m.inv) mkWant(); break; }   // d: only the fields that changed
    case 'announce': setTicker(m.text); showTicker(); break;
    case 'wd': {   // the full snapshot on login, then only the parts that changed (d: 1)
      if ('ann' in m && (m.ann || '') !== tickerAnn) setTicker(m.ann);
      wd = m.d && wd ? { ...wd, ...m } : m; if (m.mkd) wd.mk = { ...wd.mk, ...m.mkd }; if (G) mkWant(); clockOff = m.now - Date.now(); if (m.dayMs) G.dayMs = m.dayMs; paintEvent(); if (wd.fest) festCardSoon();
      if (!m.d || Object.keys(m).some(k => k !== 't' && k !== 'd' && k !== 'now' && k !== 'on')) refreshPanel();
      if (m.houses) { const hs = JSON.stringify(m.houses.map(h => [h[2], h[7], h[8], h[9], h[15]])); if (G && hs !== lastHouses) { lastHouses = hs; layoutFurniture(); } }
      if (m.condo) { const cs = JSON.stringify(m.condo); if (G && cs !== lastCondo) { lastCondo = cs; layoutFurniture(); } }   // 🏢 who is in which condo room, in what style
      break; }
    case 'roster': {
      const ids = new Set();
      for (const p of m.players) {
        if (p.fid && me?.gone?.includes(p.fid)) continue;   // 🕯️ season 3: they have left the town for you
        ids.add(p.id);
        let s = P.get(p.id);
        if (!s) { s = { x: p.x, y: p.y, rx: p.x, ry: p.y, ox: 0, oy: 0, f: p.f, bubble: '', bt: 0 }; P.set(p.id, s); }
        if (p.fn && p.fn !== s.fn && String(p.fn).startsWith('pool:') && s.name) setTimeout(() => { const q = s.fn && funPos(s); if (!q) return; FX.burst(q.x, q.y - .5, '#d8f2ff', 22); FX.ring(q.x, q.y - .4, '#ffffff', 900, 1.4); FX.play('splash'); }, 60);   // jumping into the pool: a big splash
        Object.assign(s, { ai: p.ai || 0, dk: p.dk || 0, gk: p.gk || '', mc: p.mc || 0, vl: p.vl || 0, vg: p.vg || 0, um: p.um || 0, farmKit: p.farmKit, hd: p.hd || '', hh: p.hh || 0, og: p.og || '', umb: p.umb || 0, kl: p.kl || 0, id: p.id, name: p.name, av: p.av, c: p.c, utR: p.utR || 0, lv: p.lv, dz: p.dz || [], pose: p.pose, title: p.title, tr: p.tr, g: p.g, lk: p.lk, npc: p.npc, crowd: p.cw || 0, pic: p.pic || 0, avp: p.avp || '', zb: p.zb || '', hg: p.hg || '', ap: p.ap || 0, nn: p.nn || 0, np: p.np || 0, adm: p.adm, w: p.w, sad: p.sad, of: p.of || '', face: p.face || '', th: p.th, afk: p.afk, wk: p.wk, desc: p.desc, tf: p.tf, fn: p.fn || '', veh: p.veh || '', vc: p.vc || 0, ps: p.ps || 0, fl: p.fl || 0, wg: p.wg || 0, pt: p.pt || '', pn: p.pn || '', plv: p.plv || 0, pl: p.pl || 0, gg: p.gg || 0, bl: p.bl || '', au: p.au || '', wwm: p.wwm || 0, fid: p.fid || '', sf: p.sf || '', small: p.sm || undefined, mayo: p.mayo || 0, fx: p.fx || '' });
        if (p.id !== myId) { if (p.fc && !s.fc) { s.fcB = findWater(p.x, p.y); s.fcT = performance.now(); } s.fc = p.fc || 0; if (!s.fc) s.fcB = null; }
        if (p.id === myId && !s.init) { s.init = true; s.x = s.rx = p.x; s.y = s.ry = p.y; }
      }
      for (const id of [...P.keys()]) if (!ids.has(id) && !(id === ADM_NPC && admIn())) P.delete(id);
      break;
    }
    case 'ball': fbMsg(m); break;
    case 'ps':
      for (const [id, x, y, f] of m.p) {
        const s = P.get(id);
        if (!s || id === myId) continue;
        if (Math.hypot(x - s.x, y - s.y) > 4) {
          s.rx = x; s.ry = y; s.moveLeft = 0;
        } else if (x !== s.x || y !== s.y) {
          s.moveLeft = .125;   // 100 ms server tick plus a small allowance for jitter
        }
        s.x = x; s.y = y; s.f = f;
      }
      break;
    case 'whl': { const o = P.get(m.id); if (o) { o.whlT = performance.now() + 1400; if (Math.hypot(o.x - (P.get(myId)?.x || 0), o.y - (P.get(myId)?.y || 0)) < 12) FX.play('rev', (o.x - (P.get(myId)?.x || 0)) / 12); } break; }
    case 'jg': jgOpen(m.k, m.seed); break;
    case 'jgr': jgPaid(m); break;
    case 'sh': sftMsg(m); break;
    case 'needlic': FX.play('fail'); needLic(m.why); break;
    case 'caught': FX.play('radio'); { const s0 = P.get(myId); if (s0) { FX.burst(s0.x, s0.y - .6, '#ff4a4a', 18); FX.float(s0.x, s0.y - 1, '🚓 จับได้!', '#ffe14d', .6); } } break;
    case 'taxi': {
      const t0 = performance.now();
      if (m.phase === 'come') { taxiFx = { k: 'taxi', dx: 1, dy: 0, x: m.x - 5, y: m.y + .2, fx: m.x - 5, tx: m.x - 1.3, t0, dur: m.wait - 900 }; FX.play('notice'); setTimeout(() => FX.play('pop'), m.wait - 1000); }
      else { taxiFx = { k: 'taxi', dx: 1, dy: 0, x: m.x - 1.3, y: m.y + .2, fx: m.x - 1.3, tx: m.x + 9, t0: t0 + 700, dur: 1800, ease: 1 }; }
      break;
    }
    case 'fix': {
      if (m.fx) fixId = m.fx;
      const s = P.get(myId);
      if (s) {
        // small corrections are blended in over a few frames instead of snapping (no jitter against walls)
        if (!m.tp && Math.hypot(m.x - s.x, m.y - s.y) < 1.2) { s.ox += s.x - m.x; s.oy += s.y - m.y; }
        else { s.ox = s.oy = 0; }
        s.x = s.rx = m.x; s.y = s.ry = m.y; lastSent = '';
      }
      if (m.tp) { setTimeout(() => { const s1 = P.get(myId), id = s1 && areaOf(s1.x, s1.y)?.id; if (id === 'temple' || id === 'park') adFull('enter_' + id); }, 1500); closePanel(); const dest = areaOf(m.x, m.y); FX.play(dest?.kind === 'room' ? 'door' : 'arrive', dest?.id); holdAfterTp = true; fadeT = performance.now(); }
      break;
    }
    case 'toast': if (m.sfx === 'auc' && panel?.kind === 'warehouse') { toastSfx(m); break; } toast(m.msg, m.icon, m.ok); toastSfx(m); if (m.ok !== false && /ตำนาน|สวมออร่าเดิน|ระดับ 5 ดาว|อวกาศ/.test(m.msg || '')) { FX.play('legend'); const p0 = P.get(myId); if (p0) { FX.burst(p0.x, p0.y - .6, '#ffd34d', 22); FX.sparkle(p0.x, p0.y - .8, '#fff3c4', 14); } } break;
    case 'recap': bkRecap(m); break;
    case 'soon': BKS = m.L; if (panel?.kind === 'quests') refreshPanel(); break;
    case 'tfx':   // temple effects
      if (m.kind === 'bell') { bellT = performance.now(); FX.play('bell'); FX.ring(m.x, m.y, '#ffd34d', 1400, 1.6); if (navigator.vibrate) navigator.vibrate(30); }
      else if (m.kind === 'pray') { FX.play('pray'); const p0 = P.get(myId); if (p0) { FX.float(p0.x, p0.y - 1.6, '✨', '#ffe9a0', .6); FX.burst(p0.x, p0.y - 1, '#ffd34d', 14); } }
      else if (m.kind === 'alms') { FX.play('chime'); FX.burst(m.x, m.y - .8, '#ffd34d', 18); FX.float(m.x, m.y - 1.4, '🙏', '#ffe9a0', .6); }
      else if (m.kind === 'coin') { FX.float(m.x, m.y - 1.5, '🪙 สู้ๆ นะ', '#ffe28a', .42); const p0 = P.get(myId); if (p0) for (let i = 1; i < 6; i++) setTimeout(() => FX.sparkle(m.x + (p0.x - m.x) * i / 5, m.y + (p0.y - m.y) * i / 5 - .6 - Math.sin(i / 5 * 3.14) * .8, '#ffd34d', 3, .15), i * 70); }   // 🥣 a passer-by tosses a coin
      if (panel?.kind === 'wpray') refreshPanel(true);
      break;
    case 'siamsi': FX.play('chime'); siamsiPop(m); break;
    case 'nbegg': if (me.nb) me.nb.egg = { at: m.at }; setTimeout(() => { try { msHud(); } catch { } }, 2500); OBX.egg = !me.ob || !!me.nx?.q || !!me.nx?.off; break;   // 🪧 newcomers: the egg is one of the signs
    case 'nbdone': setTimeout(function pw() { if (coachOn() || panel) return setTimeout(pw, 4000); nbPwaCard(); }, 2600); break;   // 🧭 waits until the coach is over (the card covered its last step)
    case 'tgfin': FX.play('levelup'); setTimeout(() => { const T = me?.tg, ch = T && !T.done && G.tguide?.ch[T.c], k = ch && !(ch.lv && (me.lv || 1) < ch.lv) && tgGo(ch.steps.find(st => !T.s?.[st.id])); if (k && targetOf(k) && !panel) setGuide(k, true); }, 2500); break;   // 📘 next chapter: arrow to its first step
    case 'ob': obMsg(m); break;   // 🎓 onboarding goal done (public/onboard.js)
    case 'brd': brMsg(m); break;   // 🥚 the nest at the ranch (public/breedview.js)
    case 'tour': tbMsg(m); break;   // 📔 the town book (public/tour.js)
    case 'way': wayMsg(m); break;   // 🌱 the life picked at the start
    case 'next': ngMsg(m); break;   // 🪧 the three signs (public/nextgoal.js)
    case 'fishReceipt':
      if (panel?.kind === 'fishclub') { panel.receipt = m; refreshPanel(true); }
      break;
    case 'nbfish': nbFirstFish(m.id); break;
    case 'nbstep': nbHintOff();
      // The first catch card owns the next move, including the choice to stay at the water.
      if (m.i === 1 && $('.nbFishPop')) break;
      if (m.i === 2 && !coachOn()) setTimeout(btnTourOnce, 6000); if (m.i === 1 && TOUCH_UI && !nbMoved) setTimeout(nbStickHint, 3000); if (nbDay1() && !coachOn()) { nbStepCard(m.i); if (m.i === 2) { const shown = +($('#meMoney').textContent || '0').replace(/[^\d]/g, '') || 0; nbMoneyUp(shown < me.money ? shown : nbMoneyPrev ?? shown); } } FX.play('levelup'); if (pendingDaily && !dailyWait()) { const d = pendingDaily; pendingDaily = null; setTimeout(() => showDaily(d), 2500); } setTimeout(() => { const S = G.nbSteps, p = me?.nb?.p || [], i = S ? S.findIndex((st, j) => (p[j] || 0) < st.n) : -1; if (i >= 0 && nbGo(i)) setGuide(nbGo(i), true); }, 900); break;
    case 'cz': czMsg(m); break;
    case 'catch': juHit([.4, .4, .5, .6, .75][(G.items[m.item]?.rar || 1) - 1] || .75); fishUp = { t0: performance.now(), id: m.item }; catchPop(m); if ($('.nbFishPop')) break; if ((G.items[m.item]?.rar || 0) >= 4 || G.items[m.item]?.temple) shareOffer({ k: 'fish', item: m.item, kg: m.kg }); break;
    case 'share': shareOffer(m); break;
    case 'fc': fcMsg(m); break;
    case 'hc': hcShow(m); break;
    case 'pong': lagPong(); break;
    case 'dg': dgIn(m); break;   // 🗝️ treasure cave (cave.js)
    case 'wedinfo': WEDI = m; m._t = Date.now(); if (['wed', 'couple'].includes(panel?.kind)) refreshPanel(true); break;
    case 'wedask': openPanel({ kind: 'wedask', ...m }); FX.play('coin'); break;
    case 'fw': fwShow(m); break;
    case 'cal': CAL = m; if (panel?.kind === 'cal') refreshPanel(true); break;
    case 'auc': AUC = m; if (panel?.kind === 'auc') refreshPanel(true); break;
    case 'homeSigned':
      if (HOMES) HOMES.host = null;
      if (panel?.kind === 'homes') refreshPanel(true);
      break;
    case 'homes': HOMES = m; if (panel?.kind === 'homes') refreshPanel(true); break;
    case 'folks': FOLKS = m.list || []; LOVEV = { id: m.mylove || '', dated: m.dated || 0 }; if (m.stories) STORIES = m.stories; if (panel?.kind === 'folks' || ['folkgift', 'journal', 'achv', 'quests', 'bag'].includes(panel?.kind)) refreshPanel(true); break;
    case 'storysay': storySay(m); break;
    case 'coop': coopHud(m); break;
    case 'meet': mtNew(m); break;   // 📅 meetview.js
    case 'lw': case 'lwd': case 'lwn': lwNew(m); break;   // 🧰 lifework.js
    case 'plot': plNew(m); break;   // 🃏 plotview.js
    case 'cap': cpNew(m); break;   // 📮 capsuleview.js
    case 'hen': henNew(m); break;   // 🐔 henview.js
    case 'nyp': NYP.v = m; if (panel?.kind === 'nyphoto') refreshPanel(true); break;   // 📸 nyphoto.js
    case 'nysnap': nypSnap(m); break;
    case 'pcd': pcdNew(m); break;   // 💌 inviteview.js
    case 'pcdok': pcdSent(m); break;
    case 'ngb': nghNew(m); break;   // 🍱 neighview.js
    case 'ngbl': nghLite(m); break;
    case 'ngbtale': nghAns(m); break;
    case 'ngbplop': nghPlop(m); break;
    case 'henopen': henOpened(m); break;
    case 'gst': gstNew(m); break;   // 🌼 guestview.js
    case 'seabond': case 'seahome': sbNew(m); break;   // 🐚 seabond.js
    case 'hboat': hbNew(m); break;   // ⛵ boatview.js
    case 'seacase': scNew(m); break;   // 🕯️ seacase.js
    case 'seamk': sbtNew(m); break;   // 🐚 seaboat.js
    case 'sea': svNew(m); break;   // 🛖 seafix.js
    case 'seado': case 'seasay': case 'seatalk': sfMsg(m); break;   // 🐚 seafolk.js
    case 'week': wkNew(m); break;   // 🎬 weekview.js
    case 'cab': cabNew(m); break;   // 🕹️ cabview.js
    case 'cabgo': closePanel(); cabPlay(m); break;   // 🕹️ cabgames.js
    case 'cabend': cabEnd(m); break;
    case 'weekgive': FX.play('coin'); break;
    case 'n3': N3V = m; xtraQueue(); if (panel?.kind === 'n3') refreshPanel(true); break;
    case 'paper': PAPER = m; npPrinted(); xtraQueue(); if (panel?.kind === 'paper') refreshPanel(true); break;
    case 'hqs': HQS = m.list || []; if (G) layoutFurniture(); break;
    case 'gdcat': window.__gdc = m; if (panel?.kind === 'gang') refreshPanel(true); break;
    case 'dist': DIST = m.list || []; PB.id = null; turfReady(); break;   // the next place check is silent
    case 'nm': NMV = m; $('#nmBtn')?.classList.toggle('hidden', !m.open); if (panel?.kind === 'nightmkt') refreshPanel(true); break;
    case 'spon': SPONV = m; if (panel?.kind === 'spon') refreshPanel(true); break;
    case 'ghosts': GHOSTS = m.list || []; if (panel?.kind === 'ghostw' && !GHOSTS.some(g => g.id === panel.gid)) closePanel(); break;   // 👻 it has gone to rest: no empty window left behind
    case 'ghost': BUS = m; $('#busBtn')?.classList.toggle('hidden', !m.on); break;
    case 'ghostride': busRide(m); break;
    case 'moment': msShow({ title: m.title, side: 1, lines: m.lines }); FX.play('chime'); break;   // ☔🌌 server/moments.js
    case 'folklove': loveScene(m); break;
    case 'fam': fmMsg(m); break;   // 💍 family.js
    case 'ms': MSV = m; msHud(); if (panel?.kind === 'ms' || panel?.kind === 'quests' || panel?.kind === 'lbook' || panel?.kind === 'shelf') refreshPanel(true); break;
    case 'mscut': case 'msplay': msShow(m); break;   // 🎬 a story scene (public/storyscene.js, shapes: server/storyscene.js)
    case 'proj': PROJ = m; if (panel?.kind === 'proj') refreshPanel(true); break;
    case 'tiles': for (const [x, y, c] of m.set || []) { postLaid(x, y); const r = G.map.tiles[y]; if (r) G.map.tiles[y] = r.slice(0, x) + c + r.slice(x + 1); } clearGroundCache(); GAT.clear(); PCACHE.clear(); buildMini(); break;   // 🏗️ the map changed (a town project was built)
    case 'storylog': STORYLOG = m; if (panel?.kind === 'storylog') refreshPanel(true); break;
    case 'folksay': { const o = m.id != null && P.get(m.id); if (o) { o.bubble = m.text; o.bt = performance.now() + 4500; } else toast(m.text, '💞'); FX.play(m.mood === 'ok' ? 'click' : 'chime'); if (m.mood !== 'ok' && o) FX.float(o.x, o.y - 1.6, m.mood === 'love' ? '💖' : '💗', '#ff8fc0', .6); break; }
    case 'frecs': FRECS = m.list || []; if (panel?.kind === 'fishrecs') refreshPanel(true); break;
    case 'egg': eggFx(m); break;
    case 'amb': ambStart(m); break;
    case 'tox': TOX = m.n; break;   // ☠️ this visit's rocks / ore / dead trees in the toxic forest
    case 'tnode': { const n = TOX?.[m.i]; if (n) { n.hp = m.hp; n.hitT = performance.now(); FX.play(m.hp > 0 ? 'chop' : 'bang'); } break; }
    case 'tbite': FX.play('zbite'); toast(`🧟 โดนซอมบี้กัด! สุขภาพ -${m.d}`, '🩸', false); break;
    case 'hg': case 'hglob': case 'hgend': hgMsg(m); break;
    case 'hgscare': hgScare(); break;
    case 'hgcall': hgCall(m); break;
    case 'adminroom': adminScene(m.desk); break;
    case 'hgqc': { FX.play('notice'); toast(`💬 ${m.name} (${m.room}): ${m.text}`, '👻'); const s0 = P.get(m.id); if (s0) { s0.bubble = m.text; s0.bt = performance.now() + 4500; } break; }
    case 'sleepfx': sleepFade(); break;
    case 'ctc': ctcFaces(m); break;
    case 'mkbook': MKB = { ...m, sig: mkSig(m.id) }; fkPopDraw(); break;   // 🏪 market.js
    case 'wkrank': RKW = m; if (panel?.kind === 'rank') refreshPanel(true); break;   // 🗓️ rankview.js
    case 'diary': ldMsg(m); break;   // 📔 lifediary.js
    case 'eggbook': EGGBOOK = m; if (panel?.kind === 'eggbook' || panel?.kind === 'lbook' || panel?.kind === 'shelf') refreshPanel(true); break;
    case 'memlock': mlkMsg(m); break;
    case 'hginv': popup(`👻 <b>${esc(m.from)}</b> ชวนคุณเข้าตี้บ้านผีสิง (ห้อง ${esc(m.code)} · ${m.n}/3)`, [['✅ เข้าตี้เลย', 'primary', () => send({ t: 'haunt', op: 'pjoin', code: m.code })], ['ปฏิเสธ', '', () => {}]], 25000, true); FX.play('giggle'); break;
    case 'hgdash': if (Date.now() > hgDashT) { hgDashT = Date.now() + 1500; hgSnd('sting', .7) || FX.play('groan'); } if (navigator.vibrate) navigator.vibrate(70); hgStaticT = Date.now() + 220; hgStaticA = .25; break;   // 💨 a ghost lunges at you
    case 'mypic': myPic = m.pic || ''; myAvp = m.avp || ''; paintPortrait(); if (panel?.kind === 'profile') refreshPanel(true); break;
    case 'myspic': mySPic = m.pic || ''; if (panel?.kind === 'profile') refreshPanel(true); break;
    case 'lotto': window.__lotto = m; if (panel?.kind === 'lotto') refreshPanel(true); break;
    case 'ideas': window.__ideas = m; if (panel?.kind === 'ideas' || panel?.kind === 'gidea') refreshPanel(true); break;
    case 'mayor': window.__mayor = m; if (panel?.kind === 'mayor') refreshPanel(true); break;
    case 'gangs': window.__gangs = m; if (panel?.kind === 'gang') refreshPanel(true); break;
    case 'stockhist': stockHist[m.id] = { i: m.i, c: m.c }; if (panel?.kind === 'bank') document.querySelectorAll('#panel canvas[data-chart]').forEach(drawStockChart); break;
    case 'mailsent': { const ta = $('#mailText'); if (ta) ta.value = ''; FX.play('chime'); if (panel?.kind === 'mail') { panel.sent = m.to; panel.to = m.to; panel.sentT = Date.now(); refreshPanel(true); setTimeout(() => { if (panel?.kind === 'mail' && Date.now() - panel.sentT >= 3900) { panel.sent = ''; refreshPanel(true); } }, 4000); } break; }
    case 'lkv': LKV = m; lkUi(); if (panel?.kind === 'lkev' || panel?.kind === 'lk') refreshPanel(true); break;
    case 'lkf': lkSpawn(m, 0); break;
    case 'lkfl': for (const f of m.list || []) if (!LKF.some(k => k.key === f.k)) lkSpawn(f, 0); break;   // floats already on the water when we arrived
    case 'stalls': stallsNew(m); break;
    case 'grev': window.GREV = m; if (panel?.kind === 'grev') refreshPanel(true); break;
    case 'fairgo': closePanel(); fairPlay(m); break;
    case 'clawgrab': clawHold = m; break;   // 🧸 the server says whether the toy under the claw holds
    case 'lks': lkSky(m); break;
    case 'ev7': EV7 = m; ev7Ui(); if (panel?.kind === 'ev7') refreshPanel(true); break;
    case 'picked': pgDone(m.outfit); break;
    case 'mail': mailList = m.list || []; if (panel?.kind === 'mail') refreshPanel(true); break;
    case 'hatch': { if (m.egg && !m.anim && atlas?.sprites?.egg_h1) { eggCrack(m.brd ? 'brd' : m.egg, () => handle({ ...m, anim: 1 })); break; } const pt = G.pets[m.id], q = P.get(myId); FX.play(m.rar >= 5 ? 'legend' : 'prize', m.rar); if (q) { FX.burst(q.x, q.y - .6, '#fff3c4', 24); FX.sparkle(q.x, q.y - .8, '#ffe27a', 18); FX.column(q.x, q.y, m.rar >= 4 ? '#ffd34d' : '#bfe8ff'); } flashScreen(m.rar >= 4 ? '255,220,120' : '255,255,255', .3); if (pt) { const d = document.createElement('div'); d.className = 'hatchPop' + (m.brd ? ' brBorn' : ''); d.innerHTML = `<div><small class="pcT">ไข่ฟักแล้ว!</small><canvas data-pet="${m.id}" width="${m.brd ? 300 : 120}" height="${m.brd ? 300 : 120}"></canvas><b>${esc(pt.name)}</b><span class="rtag r${pt.rar}">${G.fishRarity[pt.rar]}</span>${m.mix ? '<small>ลูกผสมลับ! หาซื้อที่ไหนไม่ได้</small>' : m.near ? '<small>ลุงทุ่งว่าคู่นี้ยังมีความลับอยู่ ลองอีกครั้งนะ</small>' : m.brd ? '<small>เกิดมาก็สนิทกับคุณเลเวล 3 แล้ว</small>' : ''}<small>ตั้งชื่อได้ในแอพสัตว์เลี้ยง</small><button type="button" class="primary">เยี่ยมเลย</button></div>`; d.onclick = () => d.remove(); document.body.appendChild(d); try { drawPetIcon(d.querySelector('canvas'), m.id); } catch { } setTimeout(() => d.remove(), 7000); } break; }
    case 'mentor': mtoMsg(m); break;   // 🤝
    case 'gacha': gachaMsg(m); break;   // 🎱
    case 'restart': restartAt = Date.now(); restartBar(true); break;
    case 'refcode': window.__ref = m; applyInvite(m); if (PCD.n) { PCD.n = ''; FN.potInv(); } if (panel?.kind === 'invite') refreshPanel(true); break;
    case 'fbinfo': if (m.shut) { if (panel?.kind === 'fbprof') FN.social({ k: 'ideas' }); break; } fbInfo.set(m.iid, m); if (panel?.kind === 'fbprof' && panel.iid === m.iid) refreshPanel(true); break;
    case 'phlook': window.PHL = m; if (panel?.kind === 'camera') refreshPanel(true); break;   // 📸 shots at this spot
    case 'phreq': phReq(m); break;
    case 'kboard': window.KB = { ...m, at: performance.now() }; if (panel?.kind === 'kitchen') refreshPanel(true); break;
    case 'shabu': window.SHB = m; if (panel?.kind === 'shabu') refreshPanel(true); break;   // 🍲 the pot in the home you are in
    case 'info': infoCache.set(m.id, m); if (panel?.kind === 'player' && panel.pid === m.id) refreshPanel(true); break;
    case 'tchat': tradeChat.push(m); if (tradeChat.length > 30) tradeChat.shift(); paintTradeChat(); if (!m.mine) FX.play('notice'); break;
    case 'cgot': choGot(m.cid); break;   // 📮 chatbox.js
    case 'sim': { const s = P.get(m.id); if (s) { s.emo = m.text; s.emoT = performance.now() + 3500; } break; }   // 🍜💬 what a passer-by or a townsperson has in mind: over the head only, not in the chat
    case 'chat': {
      if (blkd(m)) break;
      m = eerChat(m);   // 🌙 eerie.js
      chatLog.push(m); if (chatLog.length > 60) chatLog.shift();
      paintChatBox(m);
      const s = P.get(m.id); if (s && !m.sys && !m.g) {   // world chat floats over the head too
        const em = (m.text.match(/\p{Extended_Pictographic}(\u200d\p{Extended_Pictographic}|\ufe0f)*/gu) || []).slice(0, 3).join('');   // emoji in a chat line float big over your head
        const only = em && !m.text.replace(/[\p{Extended_Pictographic}\ufe0f\u200d\s]/gu, '');
        if (em) { s.emo = em; s.emoT = performance.now() + 4500; }
        if (!only) { s.bubble = m.text; s.bt = performance.now() + 6500; }
      }
      if (m.sys) { if (/🦈|💎|🎊|🏅|🎓/.test(m.text)) FX.play('notice'); } else if (m.g && m.id !== myId) FX.play('notice');   // 🔇 town chat is silent (user-set 10 Dec), gang chat still pops
      crLive();
      break;
    }
    case 'poss': posGot(m.v); break;   // 👻 possess.js
    case 'possbook': posBook = m.list; if (panel?.kind === 'god') refreshPanel(true); break;
    case 'ledger': ledgerRes = m; if (panel?.kind === 'ledger') refreshPanel(true); break;
    case 'pay': payRes = m; if (panel?.kind === 'topup' || panel?.kind === 'gems' || panel?.kind === 'vip') refreshPanel(true); break;
    case 'tpass': passRes = m; if (panel?.kind === 'tpass') refreshPanel(true); break;
    case 'offer': offerPop(m); break;
    case 'gwin': gcNews(m); break;
    case 'payadmin': payAdm = m; if (panel?.kind === 'payadmin') refreshPanel(true); break;
    case 'payqr': payOpenRef = m.ref; if (panel?.kind === 'topup') { refreshPanel(true); $('#panelBody').parentElement.scrollTop = 0; } else openPanel({ kind: 'topup' }); break;
    case 'payredir': toast('กำลังไปหน้าชำระเงิน…', '💳'); setTimeout(() => { location.href = m.url; }, 300); break;
    case 'godfind': godFindRes = m; if (panel?.kind === 'god') if ($('#gvQ') && GV.q.trim()) gvShow(); else refreshPanel(true); break;
    case 'godhome': GVH = m; if (panel?.kind === 'god' && !GV.q) refreshPanel(true); break;
    case 'study': klMsg(m); break;   // 🎓 classroom.js
    case 'bite': fishBiteT = performance.now(); FX.play('fishbite'); if (navigator.vibrate) navigator.vibrate([60, 40, 90]); if (bobber) { FX.ring(bobber.x, bobber.y, '#fff', 600, 1.1); FX.burst(bobber.x, bobber.y, '#dff4ff', 10); } break;
    case 'hooked': fightStart(m.fight); break;
    case 'mt': misLive = m; break;
    case 'ct': chaseMsg(m); break;
    case 'mini': miniOpen(m); break;
    case 'mtw': twistDlg(m.icon, m.text, m.ch); FX.play('notice'); break;
    case 'mstar': starPop(m); break;
    case 'homeup': homeGrew(m); break;   // 🏡 a better house / one more floor / more yard
    case 'caseend': FX.play(m.ok ? 'levelup' : 'ding'); openPanel({ kind: 'caseend', d: m }); break;   // 🔎 the answer card
    case 'bigj': BIGJ = m.bj; break;
    case 'ck': ckLive = { prog: m.prog, t: performance.now() }; break;
    case 'kfx': cookFx(m.kind); break;
    case 'trashrun': runStart(m.seed); break;
    case 'afx': if (m.kind === 'gavel') { FX.play('ding'); } else if (m.kind === 'bid') FX.play('pop'); else if (m.kind === 'win') { FX.play('coin', true); FX.play('levelup'); } else if (m.kind === 'lose') FX.play('lose'); else FX.play('notice'); if (panel?.kind === 'warehouse') refreshPanel(true); break;
    case 'mq': misAsk(m); break;
    case 'exam': if (EXAM && EXAM.bed === m.bed) { EXAM.ready = m.ready; refreshPanel(); } break;
    case 'ftool': if (m.k === 2 && m.id === myId) toolPlanted(); if (!toolEcho(m)) FTOOL.set(m.id, [m.k, performance.now()]); break;
    case 'hvst': hvstAdd(m); break;
    case 'bbdone': bbDone(m); break;
    case 'utsay': utSay(m); break;
    case 'utrite': utRite(m); break;
    case 'utbye': utBye(m); break;
    case 'detlook': DETP['dets' + m.i] && (MISNPC = DETP['dets' + m.i]); dialog({ name: `🔍 สังเกต${m.name}`, npc: 'misnpc', lines: [m.sign, 'ร่องรอยนี้มาจากที่ไหน... ตรงกับคำให้การไหม?'], choices: [{ label: '🗂️ เปิดกระดานสืบสวน', fn: () => { dialogClose(); openPanel({ kind: 'detcase' }); } }, { label: '👋 ปิด', fn: dialogClose }] }); break;
    case 'detsay': DETP['dets' + m.i] && (MISNPC = DETP['dets' + m.i]); dialog({ name: `${m.name} (ผู้ต้องสงสัย)`, npc: 'misnpc', lines: [m.say], choices: [{ label: '🔍 สังเกตแบบเชอร์ล็อก (⚡1)', cls: 'good', fn: () => { dialogClose(); send({ t: 'det', op: 'look', i: m.i }); } }, { label: '🗂️ เปิดกระดานสืบสวน', fn: () => { dialogClose(); openPanel({ kind: 'detcase' }); } }, { label: '👋 ขอบคุณ', fn: dialogClose }] }); break;
    case 'mfx': if (m.kind === 'play') { mpGot(m); break; } if (m.kind === 'promo') { FX.play('levelup'); break; } if (m.kind === 'star') { starGot(m); break; } if (m.kind === 'doc') { docStamp(); break; } if (m.kind === 'slip') { const c = misLive || me.mis?.cur; if (c) chaseSay(c.cx, c.cy, 'หลุดมือ! อีกครั้งเดียว', '#ffd873'); break; } if (m.kind === 'pick') { FX.play('pop'); juHit(.3); } else if (m.kind === 'catch') { FX.play('pet', ['squeak', 1]); FX.play('chime'); } else FX.play('ding'); if (navigator.vibrate) navigator.vibrate(25); break;
    case 'req': showReq(m); break;
    case 'ring': showRing(m); break;
    case 'call': {
      if (m.open) { call = { with: m.with, phone: m.phone, fee: m.fee || 0, payer: !!m.payer, paid: 0, mins: 0, unread: 0 }; callLog.length = 0; FX.play('chime'); openPanel({ kind: 'phone', tab: 'call' }); }
      else { if (call) toast(`📞 ${m.why || 'วางสายแล้ว'}`, '📵', false); call = null; if (panel?.kind === 'phone') refreshPanel(true); }
      paintCallChip(); break;
    }
    case 'call_msg': {
      callLog.push(m); if (callLog.length > 50) callLog.shift();
      if (!m.me) {
        const c = { call: 1, name: m.name, text: m.text }; chatLog.push(c); paintChatBox(c); FX.play('notice');
        // call window minimised: count it on the chip and show the line over your head
        if (call && !(panel?.kind === 'phone' && panel.tab === 'call')) { call.unread = (call.unread || 0) + 1; toast(`📞 ${m.name}: ${m.text}`, '📞'); if (navigator.vibrate) navigator.vibrate(60); paintCallChip(); }
      }
      if (panel?.kind === 'phone') refreshPanel(true);
      break;
    }
    case 'call_fee': if (call) { call.mins = m.mins; call.paid = m.paid; if (panel?.kind === 'phone') refreshPanel(true); } break;
    case 'dtest': showDriveTest(m); break;
    case 'emo': { const s = P.get(m.id); if (s) { s.emo = m.e; s.emoT = performance.now() + 4200; } if (m.id !== myId) FX.play('pop'); break; }
    case 'modreps': modReps = m.list; if (panel?.kind === 'mod') refreshPanel(true); break;
    case 'review':
      if (m.op === 'list') { revList = m.list; if (panel?.kind === 'god') refreshPanel(true); }
      else if (m.op === 'ask') revAsk(m.p);
      else if (m.op === 'res') revShow(m.p);
      break;
    case 'bugs': bugList = m.list; bugErrs = m.errs || bugErrs; if (GVH) GVH.todo.bug = bugList.filter(b => !b.done && !b.rep).length; if (panel?.kind === 'god') refreshPanel(true); break;
    case 'astats': aStats = m.s; if (panel?.kind === 'astats') refreshPanel(true); else openPanel({ kind: 'astats' }); break;
    case 'reset': try { localStorage.removeItem('lt_tut2'); } catch { } guide = null; break;   // (no tutorial cards after a reset: user-set 19 Dec)
    case 'crave': FX.play('ding'); break;
    case 'ach': FX.play('medal'); { const a = G.ach?.find(x => x.id === m.id); if (a) kBanner('🏅 ' + a.title, 'ปลดล็อกความสำเร็จ', 'gold'); }
    { const s = P.get(myId); if (s) { FX.burst(s.x, s.y, '#ffd34d', 24); FX.ring(s.x, s.y, '#ffd34d', 900, 1.6); } } break;
    case 'daily': BKD = bkOn() ? 1 : 0; if (dailyWait()) pendingDaily = m; else setTimeout(() => showDaily(m), 700); break;
    case 'quest': {
      const s = P.get(myId);
      if ((m.kind === 'done' || m.kind === 'wdone') && !(QUEST_GIVER[m.type] && questPop(m.type, m.text, QUEST_GIVER[m.type].thx, m.reward))) kBanner('เควสต์สำเร็จ!', `${m.text} · +${money(m.reward)}`, 'gold');
      if (m.kind === 'wdone') { FX.play('levelup'); break; }
      if (m.kind === 'wall') { toast(`ทำเควสต์รายสัปดาห์ครบทั้งหมด! โบนัส ${money(m.reward)} 🎉`, '🗓️'); FX.play('chime'); if (s) FX.burst(s.x, s.y, '#7fd3ff', 30); break; }
      if (m.kind === 'done') { FX.play('quest'); if (s) { FX.ring(s.x, s.y, '#ffd34d', 900, 1.4); FX.float(s.x, s.y - .7, 'เควสต์สำเร็จ!', '#ffd34d', .5); } }
      else { toast(`ทำเควสต์ครบทั้ง 3 ข้อ! โบนัส ${money(m.reward)} · ติดต่อกัน ${m.streak} วัน 🔥`, '🏆'); setTimeout(() => FX.play('chime'), 500); if (s) { FX.burst(s.x, s.y, '#ffd34d', 30); FX.ring(s.x, s.y, '#ffffff', 1100, 2.2); } }
      break;
    }
    case 'trade': {
      if (m.open && !trade) FX.play('pop');
      trade = m.open ? m : null;
      if (!m.open && m.reason) { const ok = m.reason.startsWith('✅'); toast(m.reason, '🤝', ok); if (ok) FX.play('chime'); else FX.play('fail'); }
      renderTrade(); break;
    }
  }
}
