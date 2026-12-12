'use strict';
// 🌾 farm HUD (user ask 12 Dec, from a cozy farming-game reference + a wood UI kit in assets/farm/): part of game.js (server/static.js puts it back)
// Moves the existing buttons into a wood hotbar + a row of wood buttons at the bottom, and money/gems onto a sign hanging under the clock.
// The buttons keep their ids and handlers (only their place changes); the look is the "🌾 Farm HUD" block at the end of style.css.
// Off = take "farm" out of <body class> in index.html.
function farmHud() {
  if (!document.body.classList.contains('farm') || $('#fmBar')) return;
  const mk = (id, label, title, fn) => { const b = document.createElement('button'); b.id = id; b.className = 'round sm'; b.title = title; b.innerHTML = `<span></span><small>${label}</small>`; b.onclick = () => { FX.play('click'); fn(); }; return b; };
  // hotbar (5 slots): emoji · rest · run · settings · phone (the phone takes every app of the old ☰ menu)
  const bar = document.createElement('div'); bar.id = 'fmBar';
  bar.append($('#emoBtn'), $('#restBtn'), $('#runBtn'),
    mk('fmSet', 'ตั้งค่า', 'ตั้งค่า', () => panel?.kind === 'settings' ? closePanel() : openPanel({ kind: 'settings' })),
    mk('fmPhone', 'มือถือ', 'มือถือ · ทุกแอปของเมือง', () => panel?.kind === 'phone' ? closePanel() : openPanel({ kind: 'phone' })));
  // the wood row under it: bag · quests · ride · map
  const row = document.createElement('div'); row.id = 'fmRow';
  row.append($('#bagBtn'), mk('fmQuest', 'เควสต์', 'เควสต์', () => panel?.kind === 'quests' ? closePanel() : openPanel({ kind: 'quests' })),
    $('#rideBtn'), mk('fmMap', 'แผนที่', 'แผนที่เมือง', () => openMap()));
  const floor = document.createElement('div'); floor.id = 'fmFloor';   // the wood floor under the hotbar, the dock and the big disc
  $('#hud').prepend(floor); $('#hud').append(bar, row);
  // money + gems on a sign hanging under the clock
  // who's online sits under the name, above the mail button (user ask 12 Dec)
  { const on = $('#cbOn'), mf = $('#mailFab'); if (on && mf) mf.before(on); }
  // buffs / status chips sit under the stats board (user ask 12 Dec)
  $('.sTop')?.after($('#statusBox'));
  const sign = document.createElement('div'); sign.id = 'fmCash'; sign.append($('#meMoney'), $('#meGems'));
  $('#mClock').after(sign);
  // the quest board hangs under the money sign (user ask 12 Dec): every quest line moves with it
  sign.after($('#msLine'), $('#qBox'));
  $('#qBox .qHead').addEventListener('click', () => { if ($('#qBox').classList.contains('nb')) return; FX.play('click'); openPanel({ kind: 'quests' }); });   // the note shows what is left; the title opens every quest (starter list: the title unfolds it, music.js)
  // fold the quest note into a small book icon (user ask 12 Dec); tap the icon to open it again (remembered on this device)
  const qb = $('#qBox'), fold = v => { qb.classList.toggle('fold', v); try { localStorage.lt_qfold = v ? '1' : ''; } catch (e) {} };
  const fb = document.createElement('button'); fb.id = 'fmQFold'; fb.type = 'button'; fb.title = 'พับเควสต์'; fb.textContent = '–';
  fb.onclick = e => { e.stopPropagation(); FX.play('click'); fold(true); }; qb.querySelector('.qHead').append(fb);
  qb.addEventListener('click', e => { if (!qb.classList.contains('fold')) return; e.stopPropagation(); e.preventDefault(); FX.play('click'); fold(false); }, true);
  try { fold(!!localStorage.lt_qfold); } catch (e) {}
}
farmHud();
$('#cWx')?.classList.add('keepEmo');   // the weather emoji is the sun in the clock's round window
