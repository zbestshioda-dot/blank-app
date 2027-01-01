// 📖 fish book: every species with its sprite; ones you have not caught yet are dark silhouettes
// 🎰 casino: what a game answers (the windows = winscene.js). Results come from the server; the client only animates.
let czBetV = 100, czLast = {}, czAnim = 0;
const CZ_ICON = { cherry: 'ci_cherry', lemon: 'ci_lemon', bell: 'ci_bell', bar: 'ci_bar', seven: 'ci_seven', diamond: 'ci_diamond', star: 'ci_star' };
const CARD = c => ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][c] || '?';
function czMsg(m) {
  czLast[m.g] = m; if (m.g === 'bj') { if (m.bj?.done) FX.play(m.bj.win > m.bj.bet ? 'levelup' : m.bj.win ? 'click' : 'chime'); return refreshPanel(true); }
  czAnim = performance.now() + (m.g === 'roul' ? 1600 : 1000); FX.play('click');
  const iv = setInterval(() => { refreshPanel(true); if (performance.now() > czAnim) { clearInterval(iv); FX.play(m.win > m.bet ? 'levelup' : m.win ? 'click' : 'chime'); if (m.win) toast(`🎉 ได้ ${money(m.win)}!`, '🎰'); refreshPanel(true); } }, 90);
}
