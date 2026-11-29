---
name: sound-fx
description: Add or tune sound effects, music and visual juice (particles, rings, floating text, screen feedback) for เมืองชีวิตนี้เลือกได้. All sound is synthesised in `public/fx.js` (Web Audio, no files). Use when the user says "เสียง", "เพลง", "เอฟเฟกต์", "ฟีลดี", "juice", "เสียงดังไป/เบาไป".
---

# Sound + effects

1. Look first: `grep -n "^    [a-z]\w*(" public/fx.js` lists SFX names; reuse/tweak before adding. Calls are `FX.play('name', arg)`; visuals `FX.burst/ring/float/sparkle/column/dust`.
2. New sound = one entry in the `SFX` object built from `tone(freq, dur, {type, vol, slide, at})`, `ranat(...)`, `roll(...)`, noise. Keep it ≤ 0.4 s, vol ≤ ~0.2, Thai-flavoured (ระนาด/pentatonic) to match.
3. Rules: no audio files; respect `st.sfx`/`st.music` toggles (go through buses); don't fire the same sound > ~8×/s (throttle steps/coins); audio starts only after a gesture (already handled by `ensure`).
4. Juice per action: small = click/pop; reward = coin + `FX.float('+฿…')` + sparkle; big win = coin(big) + burst + ring. Fail = `fail` only, no shake spam.
5. Test: `node tools/play.js --out <scratchpad>/fx.png`, check no console errors; ship via skill `update` (NEWS line), bump nothing else.
