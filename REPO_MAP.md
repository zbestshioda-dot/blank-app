# แผนที่โครงสร้างเกม Lifetown (ชีวิตนี้ปั้นได้)

> **repo นี้มี 2 เกม ดูก่อนว่าเจ้าของสั่งเกมไหน** · เกมที่ 1 **Lifetown** (เปิดเล่นจริง) = `server/` `public/` ใช้ไฟล์นี้ · เกมที่ 2 **LifeTown Origins ตำนานบ้านไทรทอง** (กำลังออกแบบ) = `origins/` อ่าน [origins/README.md](origins/README.md) · เจ้าของพูดว่า "เกมใหม่ / Origins / บ้านไทรทอง / เกมล่าง" = เกมที่ 2 นอกนั้น = เกมที่ 1

ไฟล์กลางสำหรับทุกคนและทุกโปรแกรม (Claude, Codex, Gemini, Cursor, Copilot ฯลฯ) เปิดไฟล์นี้ก่อน แล้วค่อยเปิดเฉพาะไฟล์ที่เกี่ยวกับงาน
- เกมนี้คืออะไร ระบบไหนมีไว้ทำไม ตัวเลขหลัก: [docs/GDD.md](docs/GDD.md) (แบบเกมรวมเล่ม)
- รายละเอียดเชิงลึกของแต่ละไฟล์: [CLAUDE.md](CLAUDE.md) (ค้นด้วยชื่อไฟล์) · งานล่าสุด: [docs/CURRENT_STATUS.md](docs/CURRENT_STATUS.md)
- `node tools/repo_map.test.js` จะเตือนถ้ามีไฟล์ใหม่ที่ยังไม่อยู่ในแผนที่ หรือไฟล์ในแผนที่ถูกลบไปแล้ว

## 1. ภาพรวม

เกมเมืองออนไลน์หลายคน เล่นบนเบราว์เซอร์ ไม่มี framework: Node.js + WebSocket ฝั่งเซิร์ฟเวอร์, Canvas 2D (โลก) + HTML/CSS (หน้าต่าง) ฝั่งผู้เล่น

```
ผู้เล่นกด → public/*.js  send({ t: 'ชื่อคำสั่ง', … })
          → /ws → server/index.js  รับข้อความ เช็กว่าใครส่ง
          → server/cmd_<เรื่อง>.js  ตรวจสิทธิ์ ระยะ เงิน พลังงาน
            (กดตึกหรือจุดในเมือง = act() ใน index.js ตรวจก่อน แล้ว server/act_<เรื่อง>.js ทำ)
          → กฎใน server/<ระบบ>.js  คืนผล
          → index.js เปลี่ยนข้อมูล a แล้ว markMe(a)
          → ส่ง { t: 'me' } กลับ → public/network.js → วาดหน้าต่างใหม่
```

| ชั้น | อยู่ที่ | หน้าที่ |
|---|---|---|
| ข้อมูลเกม | `server/data.js` + `server/data_<เรื่อง>.js` | แผนที่ ตึก ไอเทม ราคา อาชีพ ปลา สัตว์ ชุด เวลาเปิดปิด |
| กฎ | `server/<ระบบ>.js` | คำนวณล้วนๆ ไม่ส่งข้อความ ไม่บันทึก แต่ละตัวมี `.test.js` คู่กัน |
| ตัวเชื่อม | `server/index.js` + `server/town_<เรื่อง>.js` | รับคำสั่ง ตรวจ เรียกกฎ แจ้งเตือน บันทึก (ใหญ่มาก ห้ามอ่านทั้งไฟล์) |
| หน้าเกม | `public/<ส่วน>.js` | วาดและส่งคำสั่ง ห้ามตัดสินเงินหรือของรางวัลเอง |
| หน้าตา | `public/css/*.css` | หนึ่งไฟล์ต่อหนึ่งหน้าต่าง รายชื่อและลำดับอยู่ใน `public/style.css` (ข้อ 6) |
| รูป | `public/assets/` | ตัดจากต้นฉบับใน `tools/sheets/` ด้วยสคริปต์ `tools/cut_*.py`, `add_*.py` |

**ต้องรู้ก่อนแก้**
- คำสั่งใหม่ = เพิ่มหนึ่งรายการใน `server/cmd_<เรื่อง>.js` ปุ่มใหม่ของตึก = หนึ่งรายการ `'ชนิดจุด.ปุ่ม'` ใน `server/act_<เรื่อง>.js` ของที่ต้องใช้จาก index.js ใส่ในรายชื่อ `TOWN` ท้าย `server/index.js` ค่าที่ index.js เปลี่ยนใหม่ได้ (`let`) เขียนเป็น `town.ชื่อ` · `node server/cmd.test.js` บอกถ้าขาด
- เรื่องใหญ่ 54 เรื่องแยกจาก index.js เป็น `server/town_<เรื่อง>.js` (แก๊ง ภารกิจ ชาวเมือง บ้านผีสิง ฯลฯ) ของที่ต้องใช้มาจากรายการ `TOWN` ท้าย index.js ค่าที่ index.js เปลี่ยนได้เขียน `town.ชื่อ` · หาฟังก์ชัน: `grep -n "function ชื่อ" server/*.js`
- `node tools/names.test.js` บอกถ้าย้ายโค้ดแล้วมีชื่อหายหรือฟังก์ชันซ้ำ
- `public/game.js` เป็นโครง ไฟล์ส่วนใหญ่ใน `public/` ถูกแทรกเข้าไปตรงบรรทัด `//#part ชื่อ.js` จึงใช้ตัวแปรร่วมกันหมด **ชื่อห้ามซ้ำกัน** (รวมไฟล์โดย `server/static.js` ตอนพัฒนา และ `server/join_parts.js` ตอนขึ้นเว็บ)
- ผู้เล่นหนึ่งคน = object `a` ในเซิร์ฟเวอร์, `me` ในหน้าเกม ช่องที่บันทึกถาวรต้องอยู่ใน `SAVE_KEYS` (index.js) และห้ามลบออก
- ข้อมูลรวมของเมือง (แก๊ง นายก สถิติ) อยู่ในระเบียน `__meta`
- ราคาหุ้นเก็บแยกที่ `stock_state.json` ใน `DATA_DIR`

## 2. จะแก้เรื่องไหน เริ่มที่ไหน

| อยากแก้ | เริ่มที่ |
|---|---|
| ราคา ค่าจ้าง ของ อาชีพ เวลาเปิดร้าน | `server/data_items.js` `data_careers.js` `data_hours.js` `town_hours.js` (หาตาราง: `grep -n "const ชื่อ" server/data*.js`) |
| ปุ่มกดแล้วเกิดอะไร | หา `t: '…'` ใน `public/` แล้วค้น `…: (a, m)` ใน `server/cmd_*.js` (เติมเงิน ล็อกอิน เดิน กดจุดในเมือง อยู่ที่ `onMessage0` ใน `server/index.js`) |
| กดตึกหรือจุดในเมือง | ค้น `'ชนิดจุด.ปุ่ม'` เช่น `'bed.lie` ใน `server/act_*.js` · ตรวจระยะ เวลาเปิด คุก อยู่ที่ `function act(` ใน `server/index.js` · ชนิดจุดอยู่ใน `STATIONS` ของ `server/data.js` |
| หน้าต่าง | `openPanel({ kind })` ใน `public/panels.js` แล้วไปไฟล์ `*view.js` ของเรื่องนั้น |
| ปุ่มในหน้าต่าง | `FN` ใน `public/loginevent.js` และไฟล์ของหน้าต่างนั้น |
| ตำแหน่งตึก ต้นไม้ ทางเดิน | `server/townplan.js` และแผนที่อื่นในหมวดโลก |
| เงินเข้าออก | `earn` `pay` `credit` ใน `server/index.js` |
| คำแปลอังกฤษ | `public/lang_en.js` ตรวจด้วย `node tools/lang_missing.js` |
| ประกาศอัปเดต | `public/news.js` |

## 3. ระบบทั้งหมด

ช่อง "เซิร์ฟเวอร์" = ไฟล์ใน `server/` · ช่อง "หน้าเกม" = ไฟล์ใน `public/`

### แกนเกม
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| ตัวหลัก | รับคำสั่ง ข้อมูลเกม บันทึก ส่งไฟล์ | `index.js` `data.js` `store.js` `savewatch.js` `netlimit.js` `bigsend.js` (ข้อมูลเมืองก้อนแรก บีบอัดก่อนส่ง) `journal.js` `static.js` `join_parts.js` `pack_site.js` (ย่อโค้ดทั้งเว็บตอนขึ้นเว็บ) `aibots.js` (กันบอท AI) `data_items.js` `data_time.js` `data_hours.js` `data_titles.js` | `game.js` `network.js` `mainloop.js` `sw.js` |
| คำสั่งจากหน้าเกม | 207 คำสั่งแยกตามเรื่อง: เดิน/รถ หน้าตา สังคม บ้าน เงิน งาน เนื้อเรื่อง กิจกรรม ผู้เล่นใหม่ แอดมิน | `cmd.js` `cmd_move.js` `cmd_looks.js` `cmd_social.js` `cmd_home.js` `cmd_money.js` `cmd_jobs.js` `cmd_story.js` `cmd_events.js` `cmd_start.js` `cmd_admin.js` | – |
| กดตึกหรือจุดในเมือง | 157 ปุ่มแยกตามเรื่อง: ตลาด ร้านค้า อาหาร/ครัว โรงพยาบาล ตกปลา ที่เที่ยว วัด/แต่งงาน บ้าน งาน/เรียน | `act.js` `act_market.js` `act_shop.js` `act_food.js` `act_health.js` `act_fish.js` `act_fun.js` `act_temple.js` `act_home.js` `act_work.js` | – |
| เดินและตำแหน่ง | ก้าวเดิน แตะเพื่อเดิน ใครเห็นใคร | `steps.js` `posts.js` `posnet.js` `town_rooms.js` `town_ride.js` | `input.js` `tapwalk.js` `posts.js` `interaction.js` |
| หน้าต่างและแจ้งเตือน | เปิดหน้าต่าง กล่องคุย ป้ายเด้งไม่ทับกัน | – | `panels.js` `dialogbox.js` `toasts.js` `popstage.js` `gainfeed.js` `people.js` `portraits.js` `dialogrun.js` `guidetalk.js` `renderpanel.js` `panelhome.js` `paneltown.js` `panelwork.js` `panelhelp.js` |
| ปุ่มบนจอ | แถบบน ปุ่มกลม ช่องของ ปรับตามขนาดจอ | – | `hud.js` `hudpins.js` `hudclean.js` `farmhud.js` `uifit.js` `rowdrag.js` `smooth.js` |
| ภาษา เสียง ข่าวอัปเดต | ไทย/อังกฤษ เพลง เอฟเฟกต์ เสียงพูด | `tts.js` | `lang.js` `lang_en.js` `noemoji.js` `news.js` `news_old.js` `fx.js` `music.js` `sfxglue.js` |
| แจ้งเตือนนอกเกม | ส่งถึงมือถือ และเตือนเมื่อเซิร์ฟเวอร์มีปัญหา | `push.js` `alert.js` `town_ideas.js` | – |

### เข้าเกมและผู้เล่นใหม่
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| ล็อกอิน | สมัคร รหัส ลืมรหัส หน้าโหลด | `auth.js` `loginhelp.js` `town_login.js` `bangrachan.js` (เกมที่ 3 ที่ `/bangrachan/` + วัดผล) `ngiap.js` (เกมที่ 4 Last life ที่ `/ngiap/` + วัดผล) `rerkdee.js` (เว็บดูดวง ฤกษ์ดี ที่ `/rerkdee/`) | `loginform.js` `loginscreen.js` `loginfolk.js` `logincat.js` `loadscr.js` `loadwalk.js` `promovideo.js` `gamepick.js` (เลือกเกมจากแบนเนอร์) |
| โบนัสเข้าเกม | ล็อกอินรายวัน กิจกรรม 7 วัน จดหมายของขวัญสิ้นปี | `yeargift.js` | `intro.js` `loginevent.js` `pickgift.js` |
| สอนผู้เล่นใหม่ | ฉากเปิด เป้าหมายแรก ป้าย 3 ทาง คำใบ้ | `newbie.js` `coach.js` `onboard.js` `nextgoal.js` `tguide.js` `freehome.js` | `newscene.js` `coach.js` `onboard.js` `nextgoal.js` `firststeps.js` (🗣️ คนสอน) `stuck.js` (🧭 จับคนติด) `homeway.js` `knowhow.js` |
| ป้ายอีกนิดเดียว | สิ่งที่ใกล้เสร็จที่สุด 1 อย่าง สำหรับคนเล่นเก่า | | `nearly.js` |
| ที่มาของผู้เล่น | วัดว่ามาจากลิงก์ไหน | `acquisition.js` | – |

### โลกและภาพ
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| ข้อมูลแผนที่ | เมือง หมู่บ้าน ต้นไม้ ห้อง สวนสนุก วัด ถนน เรียงทับกันตามลำดับใน `data.js` | `data_town.js` `data_green.js` `data_rooms.js` `data_park.js` `data_temple.js` `data_streets.js` `data_south.js` `data_fair.js` `data_areas.js` `data_finish.js` `data_sizes.js` (ขนาดของเทียบกับคน) | – |
| ผังแผนที่ | เมือง หมู่บ้าน วัด ป่าพิษ หมู่บ้านกลางน้ำ (ปิดไว้) | `townplan.js` `villageplan.js` `templeplan.js` `toxicplan.js` `seaplan.js` `plankit.js` | `maptiles.js` `ground.js` `interiors.js` `watgate.js` `statues.js` `atlaspics.js` `groundbake.js` `drawtile.js` `nametag.js` `minimap.js` `seaview.js` |
| วาดโลก | ลำดับการวาด เงา แสง น้ำ ของเล็กในเมือง | – | `drawing.js` `shadows.js` `atmosphere.js` `waterlife.js` `townart.js` `bigsign.js` |
| ฤดูและเทศกาล | ร้อน ฝน ใบไม้ร่วง หิมะ ปีใหม่ ลอยกระทง ปฏิทิน | `fest.js` `calendar.js` `lk.js` | `season.js` `newyear.js` `fireworks.js` `loykrathong.js` `calendar.js` |
| นำทาง | แผนที่ใหญ่ ลูกศร ชื่อย่าน ค่ารถ | – | `navmaps.js` `bigmap.js` `placesign.js` `transitview.js` `rounds.js` |
| รถ | ขับ ซ้อนท้าย ทำสี การจราจร | `hop.js` `vpaint.js` (24 สีใหม่ + เฉดเดิม) | `vehicles.js` `carpaint.js` (🎨 ลงสีตัวถัง) `traffic.js` `garage.js` |
| โฆษณา | โฆษณาแลกรางวัล | – | `ads.js` |

### ตัวละครและของติดตัว
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| ตัวละคร | วาดตัว ท่านั่ง ท่านอน ถือของ | `looks.js` `hold.js` | `pchar.js` `sitpose.js` `handheld.js` `toolgrip.js` |
| ชุดและเอฟเฟกต์ | ตู้เสื้อผ้า ชุดตามฤดู ออร่า ปีก | `outfitsea.js` `outfitdrop.js` (รอบขายทุกศุกร์) `town_drop.js` `aura.js` `fxplace.js` `fly.js` `data_outfits.js` | `dropview.js` `wardrobe.js` `itemuse.js` (ของในกระเป๋าเอาไปทำอะไรได้) `fxplace.js` `maskfx.js` `fairfx.js` (แสงชุดพาส ม.ค.) `pixfx.js` (เอฟเฟกต์พิกเซล 7 แบบ: กระดาษสี หัวใจ Zzz ดาวหมุน น้ำกระเซ็น ประกายทอง ควันปุ๊ง) `wings.js` `auraview.js` `drawplayer.js` |
| หน้าผู้เล่น | การ์ด ฉากโชว์ หัวใจ ตราผู้เล่นรุ่นแรก | `show.js` `plike.js` `avpick.js` `seal.js` | `profile.js` `profcard.js` `scenes.js` `founder.js` |
| อุปกรณ์และคราฟต์ | อัปเกรดอุปกรณ์ (เงินออกจากเมืองทางหลัก) โรงช่าง | `gear.js` `craft.js` | `craftview.js` `partswap.js` (แลกชิ้นส่วน) |
| พลังงานและสุขภาพ | บัฟอาหาร โรค ความหิว (ปิดไว้) | `buffs.js` `disease.js` `vitals.js` | – |

### อาชีพ (21 อาชีพ)
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| เลเวลและค่าจ้าง | EXP งาน ตำแหน่ง เงินเดือน ค่างานของแต่ละอาชีพ | `jobxp.js` `rank.js` `workpay.js` `town_levels.js` `town_jobs.js` `data_careers.js` `data_gear.js` | `jobview.js` `staffview.js` `jobstaff.js` `gearview.js` |
| เข้ากะ | เกมสั้น 90 วินาที ได้เกรด S–C ทุกอาชีพ | `shift.js` `town_shift.js` | `shift.js` `shiftpolice.js` `shiftchef.js` `shiftmech.js` `shiftdoctor.js` `shiftcashier.js` `shiftbartender.js` `shiftteacher.js` `shiftmerchant.js` `shiftshaman.js` `shiftdetective.js` `shiftrider.js` `shiftrancher.js` `shiftphotographer.js` `shiftundertaker.js` `shiftcourier.js` `shiftoffice.js` `shiftbeggar.js` `shiftthug.js` `shifttempleboy.js` `shiftmonk.js` `shiftbrahmin.js` |
| ภารกิจอาชีพ | เลือก 1 จาก 3 งาน (จบงานแล้วรับงานต่อได้จากที่ยืนอยู่ 3 นาที, มินิเกมกดข้ามได้) เดิน คุย ไล่จับ ส่งของ | `missions.js` `misoffer.js` `misplay.js` `misfun.js` `misboost.js` `misstory.js` `chase.js` `town_missions.js` `missions_jobs.js` `missions_more.js` `missions_detective.js` `missions_monk.js` `missions_cashier.js` `missions_games.js` | `missions.js` `misplay.js` `chaseview.js` |
| เกมในภารกิจ | มินิเกมของแต่ละขั้น | – | `misgames.js` `jobminis.js` `careergames.js` `careergames2.js` `careergames3.js` `ranchgames.js` `armgame.js` `workgames.js` `jobgames.js` |
| ตำรวจ นักสืบ โจร | คดี ผู้ต้องสงสัย คุก หมายจับ | `detective.js` `sherlock.js` `crime.js` `town_detective.js` `town_crime.js` | `policeview.js` `policegames.js` `detnote.js` |
| หมอ | ตรวจ ค่ารักษา ICU | `doc.js` `docfee.js` `icugame.js` `town_health.js` | `hospitalview.js` `icu.js` `icuview.js` |
| เวลาปิดร้าน | ถึงเวลาปิด คนข้างในออกมาหน้าร้าน | `town_hours.js` | |
| เชฟ | ทำอาหาร ออเดอร์ ศึกทำอาหาร | `chef.js` `kitchen.js` `anyfish.js` `town_kitchen.js` `data_craft.js` | `cookview.js` `petscook.js` |
| ไรเดอร์ | ส่งอาหาร | `delivery.js` `town_delivery.js` | `riderview.js` |
| ออฟฟิศ | เอกสาร พิมพ์งาน | `docrun.js` `town_office.js` | `officeview.js` `officegames.js` `typegame.js` |
| พ่อค้าและแคชเชียร์ | ประมูลโกดัง ร้านสะดวกซื้อ | `wauc.js` `town_auction.js` | `auctionview.js` `storegames.js` |
| ช่างภาพ | ถ่ายรูป อัลบั้มเมือง รับจ้าง | `photo.js` | `photogame.js` `albumview.js` |
| วัดและพิธี | พระ เด็กวัด สัปเหร่อ พ่อหมอแม่หมอ | `monk.js` `templeboy.js` `undertaker.js` `fortune.js` | `temple.js` `watbells.js` `undertaker.js` `wanderers.js` `duang.js` |
| คนเลี้ยงสัตว์ ขอทาน | ฟาร์ม วิ่งเก็บขยะ | `trashrun.js` | `ranch.js` `trashrun.js` |

### เงินและร้านค้า
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| เงินและสถิติ | จ่ายเงิน สมุดบัญชี เงินเกิดใหม่/หายไป ทรัพย์สิน | `money.js` `ledger.js` `econ.js` `ecostat.js` `goodscount.js` (ของในเมือง) `usage.js` (ระบบไหนมีคนใช้) `worth.js` `worthach.js` `town_money.js` `town_stats.js` | `moneyview.js` |
| การ์ดบริษัท (หุ้น) | ราคาสุ่ม ภาษีกำไรขั้นบันได จำลองด้วย `tools/stock_sim.js` | `stocks.js` `town_bank.js` | `stockpanel.js` |
| ร้านค้า | ทุกร้านใช้หน้าต่างเดียวกัน | – | `shopview.js` `shoppics.js` |
| ซื้อขายระหว่างผู้เล่น | ตลาดกลาง แผงลอย รับซื้อ แลกของ | `market.js` `stalls.js` `bids.js` `town_market.js` `town_stalls.js` `town_people.js` | `market.js` `marketlink.js` `stallview.js` `trade.js` |
| ประมูลและเสี่ยงโชค | ประมูลสัปดาห์ หวย คาสิโน ตู้คีบ กาชา วงล้อธรรมดา | `auction.js` `lotto.js` `casino.js` `arcade.js` `gacha.js` `wheel.js` `town_casino.js` `town_gacha.js` `town_arcade.js` | `couple.js` (ชื่อไม่ตรง: ข้างในคือประมูลสัปดาห์ ตรวจคน พักหน้าจอ) `gacha.js` `gwheel.js` |
| ตุ๊กตาตู้คีบที่บ้าน | วางโชว์ในบ้าน เก็บเข้ากระเป๋า 3 ตัวเย็บเป็นตุ๊กตายักษ์ | `plush.js` `data_plush.js` | `plushview.js` |
| เติมเงินจริง | PromptPay บัตร VIP พาสเมือง คืนของ **ห้ามแก้โดยไม่รัน `npm run test:pay`** | `pay.js` `beam.js` `paddle.js` `vip.js` `refund.js` `town_pay.js` `town_pass.js` | `topup.js` `passview.js` |

### เนื้อเรื่องและชาวเมือง
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| เรื่องหลักสาย 99 | ภาค 1–3 ฉาก ตอนจบ เกมในเรื่อง | `mainstory.js` `season3.js` `storyscene.js` `memlock.js` `town_story.js` `mainstory_season1.js` `mainstory_rules.js` `mainstory_epilogue.js` `mainstory_season2.js` `mainstory_pictures.js` | `route99.js` `storyscene.js` `storygames.js` `memlock.js` `bus99.js` `storyhud.js` `projart.js` |
| เรื่องของชาวเมือง | เรื่องละ 10 บท ปลดล็อกด้วยความสนิท | `stories.js` `stories_more.js` `stories_desk1.js` `stories_desk2.js` `stories_desk3.js` `stories_desk4.js` `stories_desk5.js` `folkstory.js` | `folks.js` |
| ความสนิท | ของขวัญ คำขอ ความสัมพันธ์ จดหมาย | `befriend.js` `deskfolk.js` `folkreq.js` `relations.js` `moments.js` `town_folk.js` `data_folk.js` | `journal.js` |
| ชีวิตประจำวันของชาวเมือง | เดินเอง ไปหากัน คนพิเศษ | `folklife.js` `npclook.js` `quiet.js` `klun.js` `town_npcs.js` | `npclooks.js` `stranger.js` |
| แต่งงานและครอบครัว | แต่งกับชาวเมืองหรือผู้เล่น ลูก | `family.js` `marry.js` | `family.js` `famtalk.js` `coupleview.js` |
| ความลับ | ไข่ลับ ตำราลับ จดหมายเงา ห้องลับ | `eggs.js` `tomes.js` `shadow.js` `eerie.js` `adminroom.js` `town_eggs.js` | `eerie.js` `shadowletters.js` `libraryview.js` |

### บ้าน สวน สัตว์ ปลา
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| บ้าน | ขยายบ้าน จัดของ คลัง ประกวดบ้าน ชาบู | `homeup.js` `furnrot.js` `box.js` `homes.js` `shabu.js` `town_home.js` `data_homes.js` `data_yards.js` `data_furniture.js` | `myhome.js` `homedeco.js` `decoview.js` `homesview.js` `aquarium.js` |
| สวน | ขุด หว่าน รดน้ำ เก็บทีละช่อง | `farm.js` `dig.js` `town_picker.js` | `garden.js` `digfx.js` `juice.js` (💥 จอสั่น ใช้ทั้งเกม) `toolbtn.js` `soilview.js` (หน้าต่างแปลงดิน 3 แท็บ) `gardzombie.js` (🧟 พี่เปื่อย คนสวนที่จ้างมา) `picker.js` (🧺 ป้าสอย คนเก็บผัก) |
| สัตว์เลี้ยง | ดูแล ผสมพันธุ์ที่ลุงทุ่ง | `breed.js` `town_breed.js` `data_pets.js` | `petview.js` `petpic.js` (รูปในหน้าต่าง) `homepets.js` (🏠 เดินเล่นในบ้าน) `breedview.js` |
| ตกปลา | จังหวะตวัด สู้ปลา ปลาหายาก 54 ชนิด | `fishfight.js` `rarefish.js` `town_fishing.js` `data_fish.js` `data_play.js` | `fishing.js` `fishart.js` |

### คนกับคน
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| มือถือและแชท | แอป รายชื่อ แชท จดหมาย โซเชียล | `contacts.js` `safety.js` `town_mail.js` | `phone.js` `wallpaper.js` `contacts.js` `friends.js` `chatbox.js` `chatroom.js` `mailview.js` `social.js` |
| LifeWork | ผู้เล่นจ้างกันเอง ต่อราคาในแชท เงินล็อกไว้จนงานเสร็จ ให้ดาว | `lifework.js` (กฎ) `town_lifework.js` | `lifework.js` |
| แก๊ง | ฐาน ย่าน ธนาคารแก๊ง ยุบแก๊ง | `district.js` `ghq.js` `gdecor.js` `gstyle.js` `gdisband.js` `town_gangs.js` | `gang.js` `gangview.js` |
| นายกและเมือง | เลือกตั้ง สร้างเมือง เป้าหมายร่วม | `mayor.js` `mayorperk.js` `vote.js` `coop.js` `town_mayor.js` `town_square.js` `data_projects.js` | `election.js` `projview.js` |
| กระดานและข่าว | คำขอประจำวัน หนังสือพิมพ์ | `board.js` `paper.js` `town_events.js` | `bboard.js` `paper.js` |
| อันดับ | เศรษฐี ปลา อาชีพ คู่แข่งในอันดับ | `ranks.js` `rivals.js` `town_weekly.js` `weekranks.js` `town_ranks.js` (แท็บสัปดาห์นี้) | `rankview.js` |
| ผู้เล่นที่เมืองเล่นเอง (บอท) | บัญชีจริง `a.ai` เริ่มจากศูนย์ เล่นเองผ่านคำสั่งเดียวกับมือถือ | `town_mates.js` (ใคร เข้าออก เดิน ตัดสินใจ) `mategoals.js` (ทำอะไรได้ ทำยังไง) `matequests.js` (เควสมือใหม่ ป้าย 3 ทาง เนื้อเรื่อง ทักคน กินยา) `matehome.js` (ปลูกผัก ขายผัก แต่งบ้าน) `matelearn.js` (เรียนจากผู้เล่นจริง) `matenames.js` (ตั้งชื่อ) | – |
| คนเดินในเมือง | คนไม่มีชื่อที่ใช้ชีวิตตามความหิว ง่วง เหงา อยากสนุก (แบบเดอะซิม) | `sims.js` `simwalk.js` | – |

### กิจกรรมและของสะสม
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| เควสต์และความสำเร็จ | เควสต์รายวัน พาสปอร์ตเมือง ฉายา | `quests.js` `back.js` `passport.js` `town_titles.js` `town_mood.js` | `today.js` (แท็บ วันนี้) `backview.js` (มีอะไรรออยู่) `questbook.js` `medals.js` |
| หมู่บ้านกลางน้ำ (ปิดไว้) | ทั้งเมืองซ่อม 5 ขั้น · กิจวัตรชาวเล 4 คน · ภาพจาก `tools/sea_art.py` · ตลาดเรือ แลกของเป็นเบี้ย · ความสนิทกับของช่วยงานที่บ้าน · เรื่องชายฮู้ด | `seavillage.js` (กฎซ่อม) `seafolk.js` (นิสัย) `town_sea.js` `seamarket.js` (กฎตลาดเรือ) `seabond.js` (กฎความสนิท) `town_seabond.js` `seacase.js` (บทกับกติกาชายฮู้ด) `town_seacase.js` `boat.js` (กฎซ่อมเรือชายฮู้ด) `town_boat.js` | `seafix.js` `seafolk.js` `seaboat.js` `seabond.js` `seacase.js` `boatview.js` |
| เรื่องของเมืองสัปดาห์นี้ | บทของฉัน ของที่เมืองช่วยกัน โหวต งานวันเสาร์ รถเข็นป้าแดง | `weekstories.js` (เนื้อเรื่อง) `townweek.js` (กฎ) `town_week.js` | `weekview.js` |
| ตู้เกมของต้นกล้า | ตู้หน้าเกมเซ็นเตอร์ เกม 2 เกมสลับสัปดาห์ กระดานคะแนน PLAYER 0 | `cab.js` (กฎ) `town_cab.js` | `cabview.js` `cabgames.js` |
| แคปซูลเวลา | จดหมายถึงตัวเองหรือเพื่อน ฝัง 31 ธ.ค. เปิด 31 ม.ค. | `capsule.js` (กฎ) `town_capsule.js` | `capsuleview.js` |
| แขกที่มาสวน | ชาวเมืองแวะมาตอนไม่อยู่ ทิ้งของไว้ สมุดแขก | `guests.js` (กฎ คำพูด) `town_guests.js` | `guestview.js` |
| ไก่กับโอ่งดอง | เล้าไก่ในสวนบ้าน ไข่ตอนเช้า โอ่งดองกับสูตรลับ | `hens.js` (กฎ ราคา สูตร) `town_hens.js` | `henview.js` `henhand.js` (ลุงขัน คนเลี้ยงไก่) (หน้าต่างฉากไก่ + ไก่เดินในสวน) |
| ลานเพื่อนบ้าน | ปิ่นโตส่งต่อ จริงสองหลอกหนึ่ง ให้อาหารไก่แทนเพื่อน วงชาบูสองทุ่มครึ่ง (หม้อข้างลานน้ำพุ) | `pinto.js` `tales.js` `townpot.js` (กฎ) `town_neigh.js` | `neighview.js` |
| ลิงก์ชวนเพื่อนนอกเกม | ลิงก์นัดกินชาบู โปสการ์ดหาเพื่อนที่หายไป หน้าคำเชิญบนหน้าล็อกอิน รูปตัวอย่างในแชท | `invite.js` `postcard.js` (กฎ) `town_card.js` | `inviteview.js` |
| คืนข้ามปี รูปหมู่ | หม้อข้ามปี (กฎอยู่ใน townpot.js) ถ่ายรูปหมู่หลังพลุ หน้าต่างรูป แชร์รูป | `nyphoto.js` (กฎ) `town_nyphoto.js` | `nyphoto.js` |
| พรุ่งนี้มีนัด | ชาวเมืองชวนไปทำอะไรด้วยกันวันพรุ่งนี้ ยืนรอที่จุดนัด | `meet.js` (กฎ คำพูด) `town_meet.js` | `meetview.js` |
| แผนซ้อนแผน | เรื่องสั้น 7 ตอน วันละตอน 3 ฉากจบ | `plot.js` (กฎ) `plotstory.js` (คำพูด) `town_plot.js` | `plotview.js` |
| ของประจำวัน | 3 วันแรก หนังสือพิมพ์เช้า ตลาดนัดกลางคืน รถเมล์ผี | `town_guide.js` | `daily.js` `townfolk.js` `eggpage.js` `folktalk.js` `casinoview.js` `winscene.js` `barview.js` `merit.js` `showcase.js` `sharecard.js` `persona.js` `townscene.js` `baginfo.js` |
| พี่เลี้ยงมือใหม่ | สมุดคู่ของคนที่มาด้วยโค้ดเพื่อน | `mentor.js` `town_mentor.js` | `mentorview.js` |
| สมุดสะสม | สมุดชีวิต สมุดเที่ยวเมือง | `lbook.js` `tour.js` | `lbook.js` `fishbook.js` `fishcompview.js` `tour.js` `bookshelf.js` (ชั้นหนังสือ 4 เล่ม) |
| เรื่องของฉัน (หน้าในสมุดชีวิต) | รูปวันสำคัญของผู้เล่น จดให้เอง แชร์หรือซ่อนได้ อยู่ในหน้าเรื่องราวของสมุดชีวิต | `diary.js` (กฎ) `town_diary.js` | `lifediary.js` |
| มหาวิทยาลัย | 13 คาบเรียนเป็นเกม | `uni.js` `study.js` | `schoolview.js` `classroom.js` `classgames.js` `classgames2.js` `classgames3.js` |
| สวนสนุกและกีฬา | เครื่องเล่น งานวัด ฟุตบอล ยิม สระน้ำ | `keeper.js` `gymbeat.js` `pool.js` `town_football.js` `town_bar.js` | `amusement.js` `fair.js` `football.js` `gymgame.js` |
| ผจญภัย | ถ้ำสมบัติ ป่าพิษ บ้านผีสิง | `dungeon.js` `toxic.js` `town_toxic.js` `haunt.js` `town_haunt.js` | `cave.js` `haunted.js` `zombie.js` (ซอมบี้ป่าพิษ การ์ดกลางจอ `znCard`) |
| คืนพิเศษ | ลอยกระทง | `town_lk.js` | |

### แอดมินและความปลอดภัย
| ระบบ | ทำอะไร | เซิร์ฟเวอร์ | หน้าเกม |
|---|---|---|---|
| God mode | สิ่งที่รอแอดมิน หาผู้เล่น วัดผล สิงดูผู้เล่น | `godhome.js` `dayrows.js` `possess.js` `town_god.js` `town_view.js` `town_backup.js` `lagstat.js` `town_lag.js` | `godview.js` `goddata.js` `possess.js` `lagmeter.js` |
| ความเห็นและบั๊ก | ถามผู้เล่น รายงานบั๊ก ตั้งค่า | `review.js` `bugapi.js` `town_reports.js` | `setview.js` |
| กันโกง | ตรวจบอทเล่นแทนคน | `guard.js` `town_guard.js` | – |

## 4. ระบบที่ผูกกัน แก้ที่หนึ่งต้องดูอีกที่

- **ค่าจ้าง** = เลเวลงาน (`jobxp.js`) × อุปกรณ์ (`gear.js`) × โบนัสแก๊ง คู่รัก สัตว์เลี้ยง (`earn` ใน index.js) เทียบทุกอาชีพด้วย `node tools/career_balance.test.js`
- **ภาษีหุ้น** คิดทั้ง `server/stocks.js` และ `public/stockpanel.js` ต้องตรงกัน
- **ทางเดินช่างภาพ** คิดทั้ง `server/photo.js` และ `public/photogame.js`
- **ย้ายตึก** กระทบขอบเขตแก๊ง (`district.js`, `ghq.js`) จุดปลาหายาก (`rarefish.js`) ภารกิจและเนื้อเรื่อง
- **เวลาเปิดร้าน** `HOURS` กระทบภารกิจ การเดินของชาวเมือง และหน้าต่างร้าน
- **ตัวละครตายในภาค 3** หายเฉพาะผู้เล่นคนนั้น (`gone` ใน `season3.js`)

## 5. ทำงานร่วมกันหลายโปรแกรม

1. `git pull` แล้วอ่านบรรทัดสุดท้ายของ `.fluctlight/handoffs.jsonl` (สมุดส่งต่องาน) กับ `docs/CURRENT_STATUS.md`
2. แต่ละโปรแกรมใช้ branch ของตัวเอง **ห้าม push `main` จนกว่าเจ้าของจะสั่ง** เพราะ `main` ขึ้นเว็บจริงเองทันที
3. ก่อนแก้ `server/index.js`, `server/data.js`, `public/news.js`, `public/css/` ให้ดึงล่าสุดก่อน เพราะชนกันบ่อยที่สุด
4. ตรวจก่อนส่ง: `npm test` · แตะเงินจริงเพิ่ม `npm run test:pay` · ข้อความใหม่ `node tools/lang_missing.js`
5. เพิ่มไฟล์ใหม่ ให้ใส่ในตารางข้อ 3 ด้วย
6. **ทุกครั้งที่ทำงานเสร็จ ต้องเขียนอัปเดต** ด้วยคำสั่งเดียว แล้ว commit ไปพร้อมงาน:
   `node tools/done.js --by <ชื่อโปรแกรม> "ทำอะไรไป" "ต่อไปทำอะไร"` (ขึ้นเว็บแล้วเติม `--live`)
   คำสั่งนี้เขียนให้ทั้ง `docs/CURRENT_STATUS.md` และ `.fluctlight/handoffs.jsonl` ถ้ามีข่าวอัปเดตใหม่แต่ลืมเขียน `npm test` จะไม่ผ่าน

**ห้ามเด็ดขาด:** ลบหรือรีเซ็ตข้อมูลผู้เล่น · ใส่รหัส ชื่อ หรือข้อมูลผู้เล่นใน repo (repo นี้เปิดสาธารณะ) · แก้ข้อมูลบนเว็บจริง

กติกาของแต่ละโปรแกรม: `CLAUDE.md` (Claude และกติกากลาง) · `AGENTS.md` (Codex และตัวอื่น) · `GEMINI.md` (Gemini)
รายละเอียดของแต่ละระบบ: `docs/SYSTEMS.md` · วิธีทำภาพ ทดสอบ ขึ้นเว็บ: `docs/HOWTO.md` · เจ้าของชอบ / ไม่เอาอะไร: `docs/TASTE.md` (อ่านก่อนออกแบบ)

## 6. หน้าตา (CSS)

`public/style.css` เป็นแค่รายชื่อ เซิร์ฟเวอร์ต่อไฟล์ใน `public/css/` ตามลำดับแล้วส่งให้ผู้เล่นเป็นไฟล์เดียว (ตอน deploy ทำใน `join_parts.js`)

- **ลำดับสำคัญ** ไฟล์หลังทับไฟล์ก่อน กฎใหม่ของหน้าต่างไหนใส่ในไฟล์ของหน้าต่างนั้น ห้ามใส่ใน `style.css`
- ไฟล์ใหม่ = สร้างใน `public/css/` แล้วเพิ่มหนึ่งบรรทัด `/*#part css/ชื่อ.css*/` ท้าย `style.css` และใส่ชื่อที่นี่
- ใน `url()` เขียนเส้นทางเหมือนอยู่ใน `public/` เช่น `url(assets/…)`
- ชื่อเดียวกับไฟล์ `.js` ของมัน: `gacha.css` `auctionview.css` `mentorview.css` `fishbook.css` `bookshelf.css` `newscene.css` `loginform.css` `nextgoal.css` `nearly.css` `shopview.css` `paper.css` `lbook.css` `lifediary.css` `contacts.css` `phone.css` `gangbase.css` `tour.css` `breedview.css` `founder.css` `shift.css` `bboard.css` `possess.css` `godview.css` `cave.css` `memlock.css` `lifework.css` `passview.css` `libraryview.css` `projview.css` `craftview.css` `cookview.css` `soilview.css` `decoview.css` `goddata.css` `hospitalview.css` `policegames.css` `typegame.css` `officeview.css` `schoolview.css` `icu.css` `staffview.css` `gymgame.css` `albumview.css` `storegames.css` `pickgift.css` `gamepick.css`

ไฟล์ตั้งแต่ `base.css` ถึง `popups.css` คือชั้นเก่าไล่ตามเวลา เรื่องเดียวกันอาจอยู่หลายชั้น ชั้นหลังชนะ

| ไฟล์ | มีอะไร |
|---|---|
| `base.css` | theme, buttons, the first HUD, sheets, dialogs, map, status card v1–v2 |
| `base_login.css` | login v2–v4 of the early days, promo video |
| `base_windows.css` | pets, small sheets, auction, profile frames, phone, bag, notices, newcomer |
| `toybox.css` | toy-box look: cream, ink outline, shop grids, portraits; the opening bus |
| `hud_v3.css` | HUD v3, talk box, menus v3, town pass, settings, shop grids, story bar |
| `royal.css` | royal navy + gold HUD, sideways phones |
| `login_garden.css` | garden login, loading screen |
| `hud_wood.css` | wood HUD of 11–12 Dec |
| `hud_farm.css` | farm HUD (body.farm): hotbar, dock, clock, arcs |
| `warm.css` | warm theme: notched frames, stats, chat |
| `bag.css` | item details, bag categories |
| `hud_nlt.css` | NLT kit pictures: ribbons, gold frames, icons, market bag, map v3, home memories |
| `screens.css` | responsive core (uifit.js), phone book, wood finish, catch cards |
| `palette.css` | espresso + parchment colours, UI kit 2, work games sheet |
| `onboard.css` | starter coach, onboarding, HUD by step |
| `popups.css` | login frame, pop-ups and their shapes, gains on the left, end of a job, fish club, own-work games |
| `topup.css` | diamond shop, which effect shows where (fxplace.js) |
| `hudpins.css` `hudclean.css` | HUD pins, what is in your hand (toolbtn.js) |
| `folks.css` | townsfolk, their stories, the main story (route99.js), favours (journal.js), presents |
| `profcard.css` | name of the place you walk into (placesign.js), player page |
| `phone_windows.css` | what every phone window shares (people.js) |
| `questbook.css` | notice board |
| `today.css` | แท็บ วันนี้ ในหน้าต่างเควสต์ |
| `weekview.css` | เรื่องของเมืองสัปดาห์นี้: การ์ดในแท็บ วันนี้ และหน้าต่าง |
| `cabview.css` | ตู้เกมของเมือง: กระดานคะแนนในหน้าต่าง และจอเกม |
| `capsuleview.css` | แคปซูลเวลา: หน้าต่างหีบ กระดาษเขียน จดหมาย |
| `guestview.css` | แขกที่มาสวน: แถวในหน้า วันนี้ และสมุดแขก |
| `henview.css` | ไก่กับโอ่งดอง: ฉาก ช่องเลือกของ สมุดสูตรลับ |
| `neighview.css` | ลานเพื่อนบ้าน: ฉากปิ่นโต การ์ดทายเรื่อง บ้านไก่ ฉากหม้อชาบู |
| `inviteview.css` | หน้าคำเชิญบนหน้าล็อกอิน หน้าต่างโปสการ์ด กล่องส่งลิงก์ |
| `nyphoto.css` | รูปหมู่ข้ามปี แสงแฟลช กำหนดการคืนข้ามปี |
| `meetview.css` | นัดกับชาวเมือง และหน้าต่างแผนซ้อนแผน |
| `fishcomp.css` | แข่งตกปลา และสถิติปลาของเมือง |
| `plainwin.css` | หน้าต่างที่ไม่มีหน้าของตัวเอง: แถบไม้ รูปกลม การ์ดกระดาษ ปุ่ม (`owDress` ใน panels.js) |
| `popcards.css` | กล่องเด้งทุกแบบหน้าตาเดียวกัน (คำขอ ไข่ฟัก พรุ่งนี้ แชร์) หน้าแลกของ และหน้าสอบใบขับขี่ |
| `winscene.css` | ฉากสถานที่บนหัวหน้าต่าง และหน้าแบบการ์ด: คาสิโน บาร์ คาราโอเกะ ตู้เกม ออร่า ม้านั่ง รูปรอโหลด |
| `rolewin.css` | หน้าต่างอาชีพและสถานที่แบบการ์ด: กระดานนักสืบ จดหมายเงา บ้านผีสิง สมุดสุสาน เตียงหมอ วัด คอนโด ชาบู คู่มือเมือง ตกปลา จ่ายเงิน คุยโทรศัพท์ หน้าจบมินิเกม |
| `medals.css` | medal cabinet, life goals |
| `election.css` | election posters |
| `friends.css` | friends |
| `chatroom.css` | chat |
| `market.css` | central market |
| `stalls.css` | stalls |
| `calendar.css` | calendar |
| `couple.css` | couple |
| `social.css` | lifebook |
| `storyscene.css` | story scenes, season 3 games (storygames.js), inside bus 99 |
| `bars.css` | bars that stay on for a while (popstage.js POP_BARS) |
| `sixteen_windows.css` | letters |
| `gangview.css` | gang |
| `petview.css` | rarity colours, pets |
| `wardrobe.css` | bag, wardrobe, switch rows |
| `jobview.css` | jobs, job board |
| `rankview.css` | ranks |
| `moneyview.css` | lottery, bank, pass book, auction |
| `homesview.css` | pretty homes, bus 99 tickets |
| `setview.css` | invitation, updates, report, settings |
| `season_family.css` | season on the clock, family, words under the login box |
| `intro.css` | login bonus |
| `small_windows.css` | invitation, fish tank, rider app, garage, trips on the map, three shortcuts |
| `transitview.css` | rides, admin names in the chat, map cards |
| `profpaper.css` | player page in the paper of the other windows |
| `navmaps.css` | way signs |
| `policeview.css` | police station (hospital, office, job desk borrow its hero and cards) |
| `missions.css` | talks with a mood (misplay.js), the mission plate |
| `classroom.css` | the class desk, company cards (moneyview.js) |
| `seafix.css` | repair window of the village on the water |
| `seaboat.css` | boat market window of the village on the water |
| `seacase.css` | the hooded man's story window and the photo |
| `boatview.css` | the hooded man's boat being mended |
