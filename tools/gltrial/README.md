# หน้าทดลอง: ลานน้ำพุ วาดสองแบบ (canvas 2D เทียบ WebGL)
ไม่ใช่ส่วนของเกม ไม่ขึ้นเว็บไปกับเกม ใช้ตอบคำถามเดียว: มือถือของเจ้าของเกมลื่นขึ้นไหมถ้าให้การ์ดจอวาด (1 ม.ค. 2027)
- `index.html` + `trial.js` = หน้าเว็บ ภาพ (page*.webp, ground*.webp, scene.json) ไม่เก็บใน repo สร้างใหม่ได้
- สร้างภาพ (`GLT` = โฟลเดอร์ชั่วคราว): `GLT=.. TAG=cA node tools/play.js --phone --size 1500x1500 --phase 0.78 --set 'x=30,y=33.5,...' --hook tools/gltrial/cap.js` (อีกสองจุด: `c1` ที่ 53,33.5 · `cC` ที่ 55.5,59), `--hook tools/gltrial/people.js` แล้ว `GLT=.. python3 tools/gltrial/build.py <โฟลเดอร์ของหน้าเว็บ>`
- ในเครื่องที่ไม่มีการ์ดจอ ฝั่ง WebGL จะช้ากว่าเสมอ ดูผลได้จากเครื่องจริงเท่านั้น
