// 📌 HUD buttons as brass pins (part of game.js, see server/static.js): look = the "HUD pins" block in style.css, pictures by tools/bake_hudpins.py
// a tap: a light tick in the hand (Android) and the icon hops when the finger lifts
{
  const PINS = '#thumbs button,#mailFab,#eyeBtn', still = matchMedia('(prefers-reduced-motion:reduce)');
  const hop = [{ transform: 'translate(-50%,-50%) scale(.92)' }, { transform: 'translate(-50%,-62%) scale(1.2) rotate(-7deg)', offset: .4 }, { transform: 'translate(-50%,-47%) scale(.97) rotate(3deg)', offset: .72 }, { transform: 'translate(-50%,-50%)' }];
  const hopAct = [{ transform: 'scale(.93)' }, { transform: 'translateY(-9%) scale(1.14) rotate(-5deg)', offset: .4 }, { transform: 'scale(.98)', offset: .72 }, { transform: 'none' }];
  document.addEventListener('pointerdown', e => { const b = e.target.closest?.(PINS); if (b && !FG) try { navigator.vibrate?.(8); } catch { } }, { capture: true, passive: true });
  document.addEventListener('pointerup', e => {
    const b = e.target.closest?.(PINS); if (!b || FG || still.matches || !b.animate) return;
    try { b.id === 'actBtn' ? $('#actIcon').animate(hopAct, { duration: 300, easing: 'ease-out' }) : b.animate(hop, { duration: 300, easing: 'ease-out', pseudoElement: '::after' }); } catch { }   // (old browsers have no pseudoElement here)
  }, { capture: true, passive: true });
}
