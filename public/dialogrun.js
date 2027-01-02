// 🎨 warm ink for every portrait: black lines → deep brown, bright skin/clothes → warm muted (CSS filter:url(#ltWarm))
function warmFilter() { if (document.getElementById('ltWarmSvg')) return; document.body.insertAdjacentHTML('beforeend', '<svg id="ltWarmSvg" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ltWarm" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".79 .02 0 0 .184  .01 .78 .01 0 .129  0 .02 .72 0 .098  0 0 0 1 0"/></filter></svg>'); }
function dialog(opts) {
  warmFilter();
  if (me?.crook && opts.lines?.length && !opts.hg) opts = { ...opts, lines: [SARC_OPEN[Math.random() * SARC_OPEN.length | 0], ...opts.lines.map(l => `${l} ${SARC_TAIL[Math.random() * SARC_TAIL.length | 0]}`)] };
  if (hgIn() && !opts.hg) return void setTimeout(() => dialog(opts), 4000);   // 🏚️ nothing pops up in the haunted house: it waits until you are out
  closePanel();
  if (!dlgQ && opts.name && !opts.hg) {
    const line = String(opts.lines?.[0] || '');
    FX.play('greet', /😢|เศร้า|เสียใจ/.test(line) ? 'sad' : /[?？]/.test(line) ? 'ask' : /[!😊🎉]/.test(line) ? 'happy' : '');
  }
  const pk = picOf(opts.name), sfk = !pk && sfKey(opts.name); if (sfk) { const fs = (opts.lines || ['']).map(l => `sf:${sfk}:${tcMood(l) === 'h' ? 'h' : 'n'}`); opts = { ...opts, face: fs[0], faces: fs }; }   // 🐚 two moods each (seafolk.js)
  if (pk && TACHIE.has(pk)) { const fs = (opts.lines || ['']).map(l => 'tc:' + pk + ':' + tcMood(l)); opts = { ...opts, face: fs[0], faces: fs, ani: null, lines: opts.lines && opts.lines.map(unmood) }; new Set(fs).forEach(f => { new Image().src = tcSrc(pk, f.slice(-1)); }); }   // half-body picture, mood per line (preloaded)
  else if (pk) opts = { ...opts, face: 'pic:' + pk, faces: null, ani: null, lines: opts.lines && opts.lines.map(unmood) };   // a painted picture replaces the anime / pixel face
  if (opts.lines && !pk) {   // lines may start with a mood: [n] normal [h] happy [s] surprised [a] angry — the anime portrait follows it
    const k = opts.ani || ANI_OF[opts.npc] || ANI_FACE[opts.face], moods = opts.lines.map(l => (String(l).match(MOOD) || [])[1]);
    opts = { ...opts, lines: opts.lines.map(unmood) };
    if (k && aniCell(k, 'n') !== undefined) { let cur = 'n'; opts.faces = moods.map(m => 'an:' + k + ':' + (cur = m || cur)); opts.face = opts.faces[0]; }
  }
  opts = eerDlg(opts);   // 🌙 eerie.js
  dlgQ = { ...opts, lines: opts.lines?.map(l => tr(l)), i: 0, shown: 0, t0: performance.now() };   // 🌐 English first, then typed out (the half-typed Thai was never recognised)
  dlgScene(opts.bg);
  let d = $('#dlg');
  if (!d) { d = document.createElement('div'); d.id = 'dlg'; document.body.appendChild(d); d.onclick = e => { if (e.target.closest('button')) return; dlgTap(); }; }
  d.innerHTML = `${opts.icon && !opts.face ? `<i class="dlgPic dlgIco">${esc(opts.icon)}</i>` : dlgFace(opts.face, opts.npc)}<div class="dlgBody"><b class="dlgName">${esc(opts.name)}</b><p class="dlgText"></p><div class="dlgCh"></div><i class="dlgNext">▼</i></div>${TTS_ON && FX.opts.voice ? '<button class="dlgTts" aria-label="ฟังเสียง"><img src="assets/hud/voice.webp?v=d3" alt=""></button>' : ''}<button class="dlgX">✕</button>`;
  d.querySelector('.dlgX').onclick = () => dialogClose();
  const tb = d.querySelector('.dlgTts'); if (tb) tb.onclick = e => { e.stopPropagation(); FX.play('click'); dlgSay(); };
  d.classList.remove('hasCh');
  d.classList.remove('hidden'); document.body.classList.add('dlgOn');
  const c = d.querySelector('[data-dlg]');
  if (c && !fmDlg(c) && !gzDlg(c)) whenChars(() => { const n = STAFF.find(x => x.id === c.dataset.dlg) || (c.dataset.dlg === 'misnpc' ? MISNPC : null) || P.get(+c.dataset.dlg) || fmFig(c.dataset.dlg) || gstFig(c.dataset.dlg) || (c.dataset.dlg === 'picker' ? PKR.fig : c.dataset.dlg === 'hhand' ? HHD.fig : null); if (!n) return; const g = c.getContext('2d'); g.clearRect(0, 0, 84, 84); drawCharTo(g, n, 42, 150, 150 / CH_REF, 'front', 0); });
  dlgRender();
}
// 👽 the admin's secret room: the green alien admin (and pet) leaves the desk and walks up to you, then talks (client only)
const ADM_NPC = -777, admIn = () => { const o = P.get(myId); return !!o && areaOf(o.x, o.y)?.id === 'r_admin'; };
function adminScene(desk) {
  const a = { id: ADM_NPC, x: desk.x, y: desk.y, rx: desk.x, ry: desk.y, ox: 0, oy: 0, f: 6, bubble: '❗', bt: performance.now() + 1600, name: 'แอดมิน', lv: 99, dz: [], of: 'alien', pt: 'alienblob', pn: 'น้องเขียว', adm: 1 };
  P.set(ADM_NPC, a); const t0 = performance.now() + 1200;
  const walk = () => {
    const o = P.get(myId); if (P.get(ADM_NPC) !== a || !o) return;
    if (!admIn()) return void P.delete(ADM_NPC);
    const now = performance.now(); if (now < t0) return requestAnimationFrame(walk);
    const dx = o.x - a.x, dy = o.y - 1.1 - a.y, d = Math.hypot(dx, dy);
    if (d > .12 && now - t0 < 9000) { const st = Math.min(d, .055); a.x += dx / d * st; a.y += dy / d * st; a.f = Math.round((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4)) % 8; return requestAnimationFrame(walk); }
    a.f = 6; FX.play('chime');
    dialog({ name: '👽 แอดมิน', npc: String(ADM_NPC), lines: ['[h]ได้เจอตัวจริงกันสักทีนะ', 'รู้มั้ยว่าฉันลำบากแค่ไหนในการทำเกมนี้ขึ้นมาด้วยมือถือเครื่องเดียว', 'ห้องนี้ก็เป็นที่ลับของฉัน เก่งมากนะที่หาจนเจอ', '[h]ขอบคุณที่ร่วมเติบโตไปกับเกมฉันนะ', '[h]เล่นให้สนุกให้ความทุกข์ในการทำเกมเป็นของฉันพอ55555'] });
  };
  requestAnimationFrame(walk);
}
// 🔀 a mission twist: the choice box (again if it got hidden: a stuck dlgQ blocked it forever, the mission stood still)
function twistDlg(icon, text, ch) { if (dlgQ?.npc === 'mistw' && !$('#dlg')?.classList.contains('hidden')) return; dialog({ name: 'เหตุการณ์ไม่คาดคิด!', icon, npc: 'mistw', lines: [text], choices: ch.map((label, i) => ({ label, fn: () => { dialogClose(); send({ t: 'mission', op: 'twist', i }); } })) }); setTimeout(() => { if (dlgQ?.npc === 'mistw') dialogClose(); }, 30500); }   // the server lets it pass after 30 s
// 🖼️ a scene picture behind the dialog (townsfolk stories: step `bg` → /assets/ms/<bg>.webp)
function dlgScene(k) {
  let e = $('#dlgScene');
  if (!k) return void e?.classList.add('hidden');
  if (!e) { e = document.createElement('img'); e.id = 'dlgScene'; e.alt = ''; document.body.appendChild(e); e.onclick = () => dlgTap(); }
  e.src = `/assets/ms/${k}.webp`; e.classList.remove('hidden');
}
function dialogClose() { ttsAu?.pause(); dlgScene(null); dlgQ = null; $('#dlg')?.classList.add('hidden'); document.body.classList.remove('dlgOn'); }
// tap anywhere outside the talk box = leave the conversation (long choice lists hid the ✕); that tap does nothing else
addEventListener('pointerdown', e => { const d = $('#dlg'); if (!dlgQ || !d || d.classList.contains('hidden') || e.target.closest?.('#dlg,#reqs,#toast,#toasts,.hatchPop')) return; e.preventDefault(); e.stopPropagation(); const mq = dlgQ.npc === 'misnpc' && dlgQ.choices; dialogClose(); if (mq) send({ t: 'mission', op: 'unask' }); }, true);   // closed a mission question without answering: the person asks again in a moment
function dlgRender() {
  const d = $('#dlg'); if (!d || !dlgQ) return;
  const line = dlgQ.lines[dlgQ.i] || '', last = dlgQ.i >= dlgQ.lines.length - 1, done = dlgQ.shown >= line.length;
  if (TTS_ON && FX.opts.voice && FX.opts.sfx && dlgQ.said !== dlgQ.i && line.trim()) { dlgQ.said = dlgQ.i; dlgSay(1); }   // 🔊 each new line speaks by itself (⚙️ can turn it off)
  const fc = dlgQ.faces?.[dlgQ.i];   // a different expression for this line
  if (fc && fc !== dlgQ.curFace) { dlgQ.curFace = fc; const old = d.querySelector('.dlgPic'); if (old?.classList.contains('dlgTc') && fc.startsWith('tc:')) { const [, k, m] = fc.split(':'); old.src = tcSrc(k, m); old.dataset.m = m; old.style.animation = 'none'; void old.offsetWidth; old.style.animation = ''; } else if (old) old.outerHTML = dlgFace(fc); }
  d.querySelector('.dlgText').textContent = eerDlgText(line.slice(0, Math.floor(dlgQ.shown)));
  const next = d.querySelector('.dlgNext');
  next.textContent = window.LT_LANG === 'en' ? 'Next ▼' : 'ต่อ ▼';
  next.style.display = done && (!last || !dlgQ.choices?.length) ? '' : 'none';
  const ch = d.querySelector('.dlgCh');
  if (dlgQ.choices?.length && (dlgQ.instant || done && last) && !ch.dataset.on) {   // 22 Dec: the answers come by themselves, under the words they belong to (the question used to vanish; one tap more at every desk). instant = from the first line
    ch.dataset.on = 1; d.classList.add('hasCh'); dlgQ.chAt ??= performance.now();   // old iPhones have no :has(): the class makes the room
    const list = dlgQ.choices; setTimeout(() => d.style.setProperty('--dlgH', d.offsetHeight + 'px'));   // the portrait takes the room that is left
    ch.innerHTML = list.map((c, k) => `<button data-k="${k}" class="${c.cls || ''}">${esc(c.label)}</button>`).join('');
    const current = dlgQ;
    ch.querySelectorAll('button').forEach(b => {
      const choice = list[+b.dataset.k];
      b.onclick = e => {
        e.stopPropagation();
        if (dlgQ !== current || performance.now() - current.chAt < 250) return;   // a double tap on the words must not pick an answer
        if (!choice.fn || choice.fn === dialogClose) dialogClose();
        else choice.fn();
        FX.play('click');
      };
      // Touch browsers may cancel a click if the scrollable choice list moves slightly (🐞 bug report 19 Dec: quest answers 'hard to tap' → every choice, not only bye).
      {
        let start;
        b.ontouchstart = e => { start = e.touches.length === 1 ? e.touches[0] : null; };
        b.ontouchcancel = () => { start = null; };
        b.ontouchend = e => {
          const s = start, t = e.changedTouches[0]; start = null;
          if (s && t && s.identifier === t.identifier && Math.hypot(t.clientX - s.clientX, t.clientY - s.clientY) < 9 && dlgQ === current && e.cancelable) {
            e.preventDefault(); e.stopPropagation(); b.click();
          }
        };
      }
    });
  }
}
function dlgTick() {   // called every frame: types the current line out
  if (!dlgQ) return;
  $('#dlg')?.querySelectorAll('.dlgCh button[data-k]').forEach(b => {   // live labels (a countdown): tick() gives the text, or null when it is over
    const c = dlgQ.choices?.[+b.dataset.k]; if (!c?.tick) return;
    const l = c.tick();
    if (l == null) { dlgQ.choices[+b.dataset.k] = c.next; const ch = b.parentNode; delete ch.dataset.on; dlgRender(); }
    else if (b.textContent !== l) b.textContent = l;
  });
  const line = dlgQ.lines[dlgQ.i] || '';
  if (dlgQ.shown < line.length) { dlgQ.shown = Math.min(line.length, dlgQ.shown + 0.9); dlgRender(); }
}
function dlgTap(key) {   // key: E / Space on a computer → at a desk it presses the big button
  if (!dlgQ) return;
  if (key && dlgQ.main && performance.now() - dlgQ.chAt > 250) return $('#dlg .dlgCh .big')?.click();
  const line = dlgQ.lines[dlgQ.i] || '';
  if (dlgQ.shown < line.length) { dlgQ.shown = line.length; return dlgRender(); }
  if (dlgQ.i < dlgQ.lines.length - 1) { dlgQ.i++; dlgQ.shown = 0; FX.play('click'); dlgRender(); }
  else if (!dlgQ.choices?.length) dialogClose();
}
// talking to a shop or job NPC: greeting, then choose: use the place / chat more / bye. Quick repeat visits skip the chat.
const talkedAt = {};