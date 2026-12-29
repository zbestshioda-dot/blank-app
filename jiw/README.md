# จิ๋วบ้านยาย

> เกมใหม่ คนละเกมกับ Lifetown, Origins และเปรตแบกบ้าน ทุกอย่างอยู่ใน `jiw/` เท่านั้น ห้ามใช้โค้ดหรือเซฟร่วมกัน

- แบบเกม: `docs/GDD.md` (ลำดับการเหลา = ข้อ 12) · งานล่าสุด: `STATUS.md`
- จอจำลอง: `mock/screen.html` (แก้ที่ `screen.src.html` แล้ว `node jiw/mock/build.js <node_modules ที่มี @fontsource/k2d และ mali>`)
- จำลองกติกา: `node jiw/tools/round.js` ตัวเลข `R` ต้องตรงกับ `R` ในจอจำลองและแบบเกมข้อ 2 · ห้องนอน `node jiw/tools/bedroom.js` ตัวเลข `B` = แบบเกมข้อ 7 · รัง `node jiw/tools/nest.js` ตัวเลข `H` = แบบเกมข้อ 8 · ตกปลา `fish.js` (`F`) และอาหาร `meal.js` (`M`) = แบบเกมข้อ 9 · อารมณ์ยาย `mood.js` (`MOOD`) = แบบเกมข้อ 11 ต้องตรงกับ `MOODS` ในจอจำลอง
- เนื้อเรื่อง: `story/story.js` แก้แล้วรัน `node jiw/tools/story.js` และ build จอจำลองใหม่
- จบงาน: `node tools/done.js --game jiw --by <ใคร> "ทำอะไรไป" "ต่อไปทำอะไร"`
