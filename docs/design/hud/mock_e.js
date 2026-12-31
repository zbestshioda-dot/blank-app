// draft E "โล่ง": one dark see-through material, no frames, few things on the screen (tools/play.js --hook). Pictures only, the game is not touched
const S = process.env.SHOT_DIR + '/';
module.exports = async p => {
  await require('./clr.js')(p); await p.waitForTimeout(3500); await p.evaluate(() => { try { __lt.closePanel(); } catch { } document.querySelectorAll('#toasts>*').forEach(e => e.remove()); });
  await p.waitForTimeout(400); await p.screenshot({ path: S + 'e_now.png' });
  await p.evaluate(() => {
    const st = document.createElement('style'); st.textContent = `#hud>*,#eyeBtn,#keyHint,#gainFeed,#notices,#godBtn,#rideBtn{visibility:hidden!important}#hud *{visibility:hidden!important}
.E{position:fixed;inset:0;z-index:99999;pointer-events:none;font-family:var(--f-ui),Kodchasan,sans-serif;color:#fff6e2}.E *{box-sizing:border-box}.E>*{position:absolute}.E img{display:block;object-fit:contain}
.E .g{background:rgba(38,25,16,.74);border-radius:14px}
.E .me{left:10px;top:28px;width:56px;height:56px;border-radius:50%;background:conic-gradient(#8fce55 42%,rgba(38,25,16,.8) 0);z-index:2}.E .me img{position:absolute;inset:3px;width:50px;height:50px;border-radius:50%;object-fit:cover;background:#bfe0e8}
.E .me b{position:absolute;right:-3px;bottom:-3px;min-width:20px;height:20px;border-radius:10px;background:#2a1b11;font:700 12px/20px var(--f-ui);text-align:center}
.E .st{left:44px;top:33px;width:158px;height:46px;padding:5px 11px 0 30px;border-radius:0 14px 14px 0}.E .st .m{display:flex;align-items:center;gap:4px;font-weight:700;font-size:15px;line-height:20px}.E .st .m i{flex:1}.E .st .m img{width:14px;height:14px}
.E .br{display:flex;gap:6px;margin-top:6px}.E .br s{flex:1;height:5px;border-radius:3px;background:rgba(255,246,226,.2);overflow:hidden}.E .br u{display:block;height:100%;border-radius:3px}
.E .go{left:16px;top:92px;height:28px;padding:0 11px 0 8px;display:flex;align-items:center;gap:6px;font-weight:600;font-size:14px;line-height:28px}.E .go img{width:18px;height:18px}.E .go em{font-style:normal;opacity:.72;font-size:13px;margin-left:3px}
.E .mp{right:10px;top:28px;width:76px;height:76px;border-radius:50%;overflow:hidden;border:3px solid rgba(38,25,16,.8)}.E .mp canvas{width:100%;height:100%;display:block}
.E .tm{right:20px;top:98px;width:56px;height:22px;border-radius:11px;text-align:center;font-weight:700;font-size:14px;line-height:22px;background:#2a1b11}
.E .b{border-radius:50%;background:rgba(38,25,16,.74);display:grid;place-items:center}.E .b>i{position:absolute;right:-2px;top:-3px;min-width:18px;height:18px;border-radius:9px;background:#cf3b2e;font:700 12px/18px var(--f-ui);text-align:center}
.E .act{right:14px;bottom:26px;width:78px;height:78px;background:#f3c04b;box-shadow:inset 0 -5px 0 #cf9527,0 2px 5px #0005}
.E .lb{right:14px;width:78px;bottom:8px;text-align:center;font-weight:700;font-size:13px;line-height:16px;text-shadow:0 0 3px #2a1b11,0 1px 2px #2a1b11,0 0 4px #2a1b11}
.E .mo{right:12px;bottom:172px;display:grid;grid-template-columns:repeat(3,62px);gap:8px 0;padding:11px 4px 8px;border-radius:18px;background:rgba(38,25,16,.88)}.E .mo div{display:grid;justify-items:center;gap:3px;font-weight:600;font-size:12px;line-height:16px}.E .mo img{width:32px;height:32px}`;
    document.head.append(st);
    const U = 'assets/ui/pi_', im = (s, w) => `<img src="${s}" style="width:${w}px;height:${w}px">`, d = document.createElement('div'); d.className = 'E';
    d.innerHTML = `<div class="st g"><div class="m">${im('assets/hud/coin.webp', 14)}1,050<i></i>${im('assets/nlt/ic_gem_d.webp', 14)}2</div><div class="br"><s><u style="width:82%;background:#f5c243"></u></s><s><u style="width:64%;background:#f08c48"></u></s><s><u style="width:100%;background:#ea6158"></u></s></div></div>
<div class="me"><img src="${document.querySelector('#mePortrait').src}"><b>1</b></div>
<div class="go g">${im('assets/hud/where.webp', 18)}เลือกทางต่อไป<em>0/5</em></div>
<div class="mp"></div><div class="tm">10:48</div>
<div class="b" style="right:12px;top:132px;width:44px;height:44px">${im(U + 'phone.webp', 27)}</div>
<div class="b" style="left:12px;top:132px;width:44px;height:44px">${im(U + 'mail.webp', 27)}<i>5</i></div>
<div class="b" style="left:12px;top:184px;width:44px;height:44px">${im('assets/hud/chat.webp', 27)}</div>
<div class="b" style="right:104px;bottom:26px;width:52px;height:52px">${im(U + 'bag.webp', 34)}</div>
<div class="b more" style="right:30px;bottom:116px;width:46px;height:46px">${im(U + 'dots.webp', 26)}</div>
<div class="b act">${im('assets/nlt/act/tap.webp?v=2', 50)}</div><div class="lb">ใช้งาน</div>`;
    document.body.append(d); const c = document.querySelector('#mini'), k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); d.querySelector('.mp').append(k);
  });
  await p.waitForTimeout(700); await p.screenshot({ path: S + 'e_new.png' });
  await p.evaluate(() => { const m = document.createElement('div'); m.className = 'mo'; m.innerHTML = [['ui/pi_sleep', 'พัก'], ['ui/pi_smile', 'อิโมจิ'], ['ui/pi_ride', 'ขี่รถ'], ['nlt/ic_gem_d', 'เติมเพชร'], ['ui/pi_camera', 'ถ่ายรูป'], ['ui/pi_eye', 'ซ่อนปุ่ม']].map(([i, t]) => `<div><img src="assets/${i}.webp">${t}</div>`).join(''); document.querySelector('.E').append(m); });
  await p.waitForTimeout(400); await p.screenshot({ path: S + 'e_more.png' });
};
