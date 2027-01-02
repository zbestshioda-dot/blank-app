# 💥 จอสั่นและจังหวะหยุด (2 Jan): where the town answers a press

Code `public/juice.js` (`juHit(w)` = how shaken, 0–1; the jolt = w² × 9 px, gone in under half a second, 5 px at most; `juStop(ms)` = how long my own moment holds). Test `server/juice.test.js`.
Only the drawn town moves. Buttons, words and windows stand still. Only what **I** did: never an event of somebody else, never an event off my screen.
Off: ⚙️ → จอ → จอสั่น · the phone's "reduce motion" · a window is open. No flashing light is part of it (TASTE.md).

| Moment | Strength | Why |
|---|---|---|
| ได้ของภารกิจ (picked up) | .3 | many in a row: a nudge |
| เป้าหมายมือใหม่ / ป้าย 3 ทาง เสร็จ | .35 | with the coins and the ring |
| ตอกเสางานก่อสร้างของเมือง | .35 | every blow |
| วางของแต่งบ้าน | .38 | it gets weight, with a soft thud |
| ส่งเอกสาร ตราประทับลง | .45 | the stamp |
| งานจบ | .4, three stars .55 | |
| ตวัดเบ็ดติดปลา | .55 + the bar holds 90 ms | the line snaps tight; nothing is caught up afterwards (`FG.hold`) |
| ได้ปลา | .4 · .4 · .5 · .6 · .75 by rarity | the rarer, the heavier |
| เลเวลอัป | .65 | |
| ขุดดิน | its own 2 px (`digShake`) | was there before |

Left out on purpose: windows and minigames on their own canvas (they have their own movement) · walking, doors, buying, chat (too often) · a lost fish, a failed job (no slap on top of bad luck) · haunted house and zombies (they have their own scares) · riding (makes people sick).
A new moment: call `juHit` once where **my own** confirmed action lands, pick the strength from the table, never above .75.
