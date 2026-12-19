# Prompt ชุดหุ่นใหม่ (101 ดีไซน์)

**วิธีใช้:** แนบชีทหุ่นเปล่า (`tools/art_src/newchar/body.jpg`) ทุกครั้ง → copy prompt หลัก → แทน `{OUTFIT}` ด้วยคำอธิบายชุด และ `{HEAD}` ด้วยบรรทัดหัวตามตัวอักษรท้ายชื่อชุด

- ไม่มีตัวอักษร = หัวล้าน หน้าว่าง (เกมใส่หน้า+ผมเอง)
- **H** = มีหมวก/ฮู้ด (เกมไม่ใส่ผม แต่ใส่หน้า)
- **M** = ปิดทั้งหัว/หน้า (เกมไม่ใส่หน้าและผม)

ส่งมาทีละชุด ตั้งชื่อไฟล์ตามรหัส เช่น `police.jpg`

## Prompt หลัก

```
Use the attached sprite sheet as the EXACT body template: the same chibi body, same size and proportions, same poses, same 6x3 layout (row 1 walk down, row 2 walk up, row 3 walk left, row 4 arms raised walking down, row 5 arms raised walking up, row 6 arms raised walking left; 3 frames per row). Only dress it.
Outfit: {OUTFIT}
{HEAD}
Pixel art, cozy top-down life-sim RPG style, 1px dark outline, soft warm muted colours, flat solid magenta background (#C51658), no text, no labels, no shadow, nothing touching the cell edges.
```

## บรรทัดหัว ({HEAD})

**ไม่มีตัวอักษร**
```
Keep the head BALD and the face BLANK (no eyes, no mouth, no hair): the face and hair are added in the game.
```

**H**
```
Keep the face BLANK (no eyes, no mouth) and draw NO hair; draw the hat/hood/headwear on the bald head as described.
```

**M**
```
This outfit covers the whole head and face: draw it fully, no separate face.
```

## 1. ชุดอาชีพ (ทำก่อน: ผู้เล่นใส่ทำงานทุกวัน)

- `police` ชุดตำรวจ · **H**
  ```
  Thai police uniform: navy short-sleeve shirt with badge, dark trousers, black shoes, navy peaked police cap
  ```
- `doctor` ชุดหมอ
  ```
  white doctor coat over light blue shirt, stethoscope around the neck, grey trousers
  ```
- `scrubs` ชุดหมอผ่าตัดสีเขียว · **H**
  ```
  green surgical scrubs, green surgical cap, white face mask over the mouth
  ```
- `chef` ชุดเชฟ · **H**
  ```
  white chef jacket with double buttons, white apron, tall white chef hat
  ```
- `mchef` ชุดเชฟมิชลิน · **H**
  ```
  Michelin chef: white chef jacket, red neckerchief, checked trousers, tall white toque
  ```
- `office` ชุดพนักงานออฟฟิศ
  ```
  office worker: white shirt, red tie, navy trousers, black shoes
  ```
- `farmer` ชุดชาวนา · **H**
  ```
  farmer: plaid shirt, green dungarees, rubber boots, straw hat
  ```
- `fisher` ชุดนักตกปลา · **H**
  ```
  angler: khaki fishing vest with pockets over a light shirt, green trousers, bucket hat
  ```
- `merchant` ชุดพ่อค้า
  ```
  market merchant: green apron over a cream shirt, brown trousers, small coin pouch
  ```
- `rider` ชุดไรเดอร์
  ```
  delivery rider: light blue jacket with stripes, black trousers, helmet held under one arm
  ```
- `beggar` ชุดขอทาน
  ```
  ragged patched brown clothes, torn shorts, barefoot
  ```
- `detective` ชุดนักสืบ · **H**
  ```
  detective: beige trench coat, red tie, deerstalker hat, magnifying glass in hand
  ```
- `thief` ชุดโจร · **M**
  ```
  black hoodie with the hood up, black mask over the face, dark trousers
  ```
- `bus99` ชุดคนขับรถเมล์สาย 99 · **H**
  ```
  bus driver: light blue short-sleeve shirt with badge, navy trousers, navy cap
  ```
- `barista` ชุดบาริสต้าคาเฟ่ · **H**
  ```
  barista: cream shirt, brown apron, brown flat cap
  ```
- `fireman` ชุดนักดับเพลิงฮีโร่ · **H**
  ```
  firefighter: black and yellow fire suit with reflective stripes, red helmet
  ```
- `captain` ชุดกัปตันเรือสำราญ · **H**
  ```
  cruise ship captain: white uniform with gold buttons and epaulettes, white captain hat
  ```
- `pilot` ชุดนักบินขับไล่ · **H**
  ```
  fighter pilot: olive flight suit with patches, headset
  ```
- `flightatt` ชุดสจ๊วตสายการบิน
  ```
  flight steward: navy suit jacket, light shirt, tie, navy trousers
  ```
- `photog` ชุดช่างภาพสายลุย · **H**
  ```
  photographer: khaki utility vest, camera on a strap, brown cap, cargo trousers
  ```
- `admin` ชุดแอดมิน · **M**
  ```
  long black hooded cloak, face hidden in shadow
  ```

## 2. ชุดลำลอง / สตรีท / ทางการ

- `coat` ชุดโค้ทกันหนาว
  ```
  grey long winter coat over a dark shirt, dark trousers
  ```
- `denim` ชุดแจ็กเก็ตยีนส์โอเวอร์ไซส์
  ```
  oversized blue denim jacket, white tee, light jeans
  ```
- `hiphop` ชุดฮิปฮอปสตรีท · **H**
  ```
  street hip-hop: black and red oversized jacket, baggy cargo pants, black cap
  ```
- `hoodie` ชุดฮู้ดดี้สตรีท
  ```
  black street hoodie with white side stripes, black joggers
  ```
- `kstreet` ชุดสตรีทเกาหลีโอปป้า
  ```
  Korean street style: cream knit cardigan over a black tee, black trousers
  ```
- `skater` ชุดสเกตบอร์ดสตรีท · **H**
  ```
  skater: red graphic tee, black shorts, red cap worn backwards, sneakers
  ```
- `tanktop` ชุดเสื้อกล้ามยีนส์ขาสั้น
  ```
  black tank top, denim shorts
  ```
- `tracksuit` ชุดวอร์มสปอร์ต
  ```
  black sport tracksuit with red stripes
  ```
- `student` ชุดนักเรียนไทย
  ```
  Thai school uniform: white short-sleeve shirt, navy shorts, white socks, black shoes
  ```
- `swim` ชุดเล่นน้ำ กางเกงขาสั้น
  ```
  swim shorts only, sunglasses pushed up on the head
  ```
- `surf` ชุดสายเซิร์ฟฮาวาย
  ```
  Hawaiian shirt with tropical flowers, board shorts, rainbow sunglasses
  ```
- `raincoat` ชุดกันฝนสีเหลือง · **H**
  ```
  yellow raincoat with the hood up, yellow rain boots
  ```
- `winter` ชุดไหมพรมกันหนาว · **H**
  ```
  puffy dark winter jacket, cream scarf, red knitted beanie
  ```
- `pajama` ชุดนอนหมีน้อย
  ```
  light blue pyjamas with a little star pattern and a teddy bear patch
  ```
- `racer` ชุดเด็กแว้นสายซิ่ง
  ```
  pink racing tee with a logo, denim shorts, sneakers
  ```
- `rockstar` ชุดร็อกสตาร์แจ็กเก็ตหนัง
  ```
  black leather jacket over a red shirt, ripped black jeans
  ```
- `harajuku` ชุดฮาราจูกุพาสเทล
  ```
  pastel harajuku: lilac oversized hoodie, mint and pink layered skirt over leggings
  ```
- `explorer` ชุดนักสำรวจป่า · **H**
  ```
  jungle explorer: olive shirt with pockets, backpack, brown trousers, boots, safari hat
  ```
- `scout` ชุดลูกเสือ · **H**
  ```
  Thai boy scout: khaki uniform, yellow scarf, wide-brim scout hat
  ```
- `bball` ชุดนักบาสเกตบอล #23
  ```
  basketball player: orange jersey number 23, orange shorts, white headband
  ```
- `idol` ชุดไอดอลคอนเสิร์ต
  ```
  concert idol: sparkly blue jacket with gold trim, white trousers
  ```
- `gala` ชุดสูทกาล่าพรมแดง
  ```
  red carpet gala: burgundy velvet suit jacket, gold bow tie, black trousers
  ```
- `tuxedo` ชุดทักซิโด้หูกระต่าย
  ```
  formal black suit jacket with long coat tails at the back, crisp white dress shirt, small black ribbon bow at the collar, black trousers, shiny black shoes
  ```
- `wedding` ชุดเจ้าบ่าว
  ```
  groom: white suit, pink bow tie, flower on the lapel
  ```

## 3. ชุดไทย / เทศกาล / วัฒนธรรม

- `thai` ชุดไทยทองคำ
  ```
  golden Thai traditional costume: gold sash and patterned chong kraben
  ```
- `thairoyal` ชุดไทยราชสำนัก
  ```
  Thai royal court costume: cream silk top, gold sabai sash, patterned chong kraben
  ```
- `fchakri` ชุดไทยจักรี
  ```
  Thai chakri dress: gold sabai over one shoulder, gold patterned long skirt
  ```
- `fphasin` ชุดผ้าซิ่นพื้นเมือง
  ```
  northern Thai phasin: light blouse, striped tube skirt, flower behind the ear
  ```
- `lanna` ชุดพื้นเมืองล้านนา
  ```
  Lanna northern Thai: cream shirt, purple sash, indigo trousers
  ```
- `loykrathong` ชุดไทยลอยกระทง
  ```
  Loy Krathong Thai outfit: cream raj pattern top, gold sash, blue trousers
  ```
- `songkran` ชุดสงกรานต์ฉ่ำน้ำ
  ```
  Songkran: white flower-pattern shirt, shorts, water gun
  ```
- `lukthung` ชุดนักร้องลูกทุ่งกากเพชร
  ```
  luk thung singer: sparkly white sequin suit, microphone
  ```
- `muaythai` ชุดนักมวยไทย · **H**
  ```
  Muay Thai boxer: red boxing shorts, hand wraps, mongkol headband, armbands
  ```
- `chinese` ชุดตรุษจีนมังกรทอง · **H**
  ```
  Chinese New Year: white and gold dragon pattern robe, small cap
  ```
- `hanbok` ชุดฮันบกเกาหลี
  ```
  Korean hanbok: light blue jeogori jacket, navy trousers
  ```
- `autumnkim` ชุดกิโมโนใบไม้เปลี่ยนสี
  ```
  autumn kimono: orange and red maple leaf kimono, brown obi
  ```
- `sakurasam` ชุดซามูไรซากุระ
  ```
  sakura samurai: pink haori with petals, dark hakama, katana at the waist
  ```
- `martial` ชุดจอมยุทธ์มังกรแดง · **H**
  ```
  martial artist: dark red wuxia robe, red headband, sash
  ```
- `kitsune` ชุดจิ้งจอกเก้าหาง · **H**
  ```
  nine-tail fox spirit: red and white shrine robe, fox ears, several fluffy fox tails
  ```
- `santa` ชุดซานต้า · **H**
  ```
  Santa suit: red coat with white fur trim, black belt, red Santa hat
  ```
- `passdec` ชุดเทศกาลหิมะ
  ```
  snow festival: navy coat with gold stars, red scarf, white boots
  ```

## 4. ชุดฮู้ด / สัตว์

- `bear` ชุดหมีน้ำตาลขนนุ่ม · **M**
  ```
  full brown teddy bear costume including the bear head
  ```
- `capyhood` ชุดฮู้ดคาปิบาร่า · **H**
  ```
  brown capybara onesie with the hood up, a small orange on top
  ```
- `cathood` ชุดฮู้ดแมวพาสเทล · **H**
  ```
  pastel lilac cat-ear hoodie with a paw print, grey trousers
  ```
- `catsuit` ชุดแมวขาวขนฟู · **H**
  ```
  white fluffy cat onesie with cat-ear hood and tail
  ```
- `chicken` ชุดไก่น้อยกุ๊กกุ๊ก · **H**
  ```
  white chicken onesie with red comb hood and orange feet
  ```
- `dino` ชุดไดโนเสาร์ · **H**
  ```
  green dinosaur onesie with spiky hood and tail
  ```
- `duckhood` ชุดฮู้ดเป็ดเหลือง · **H**
  ```
  yellow duck onesie with beak hood and orange feet
  ```
- `foxhood` ชุดฮู้ดจิ้งจอกส้ม · **H**
  ```
  orange fox onesie with fox-ear hood and white belly
  ```
- `froghood` ชุดฮู้ดกบเขียว · **H**
  ```
  green frog onesie with big frog-eye hood
  ```
- `fbunny` ชุดกระต่ายชมพู · **H**
  ```
  pink bunny onesie with long-ear hood
  ```
- `panda` ชุดแพนด้าตัวกลม · **H**
  ```
  black and white panda onesie with panda-ear hood
  ```
- `penghood` ชุดฮู้ดเพนกวินน้อย · **H**
  ```
  grey penguin onesie with hood, white belly, orange feet
  ```
- `pigpj` ชุดนอนน้องหมู · **H**
  ```
  pink piglet pyjama onesie with snout hood
  ```
- `sharkhood` ชุดฮู้ดฉลามน้อย · **H**
  ```
  light blue shark onesie with shark-teeth hood and tail fin
  ```
- `tigerpj` ชุดนอนลายเสือ
  ```
  orange tiger-stripe pyjamas
  ```
- `unihood` ชุดฮู้ดยูนิคอร์นฟ้า · **H**
  ```
  pale blue unicorn onesie with horn and rainbow mane hood
  ```

## 5. ชุดแฟนตาซี / คอสเพลย์

- `alien` ชุดเอเลี่ยนเขียว · **M**
  ```
  green alien: big green alien head with antennae and black eyes, white jumpsuit
  ```
- `alien2` ชุดเอเลี่ยนม่วง · **M**
  ```
  purple alien: big purple alien head with antennae, white jumpsuit
  ```
- `angel` ชุดเทวดา · **H**
  ```
  angel: white robe with gold trim, small white wings, golden halo
  ```
- `astronaut` ชุดนักบินอวกาศ
  ```
  white astronaut suit with a control panel on the chest, boots
  ```
- `cowboy` ชุดคาวบอยนายอำเภอ · **H**
  ```
  sheriff cowboy: brown vest with star badge, plaid shirt, jeans with chaps, cowboy hat
  ```
- `cyber317` ชุดไซเบอร์พังก์ 03:17 · **H**
  ```
  cyberpunk: black jacket with neon purple and teal lines, purple visor glasses
  ```
- `darkknight` ชุดอัศวินมังกรดำ
  ```
  black dragon knight: dark purple spiked armour
  ```
- `devil` ชุดปีศาจน้อย · **H**
  ```
  little devil: dark red outfit, small horns, pointed tail
  ```
- `dragonemp` ชุดจักรพรรดิมังกรสวรรค์ · **H**
  ```
  heavenly dragon emperor: green and gold dragon robe, small gold crown
  ```
- `elf` ชุดเอลฟ์ป่าเวทมนตร์
  ```
  forest elf: green tunic with leaf collar, brown belt, boots
  ```
- `fortune` ชุดแม่หมอพยากรณ์ · **H**
  ```
  fortune teller: purple starry robe and hood, gold jewels, crystal ball
  ```
- `knight` ชุดอัศวินเกราะเงิน · **M**
  ```
  silver knight: full silver plate armour with closed helmet
  ```
- `magician` ชุดสุภาพบุรุษนักมายากล · **H**
  ```
  stage magician: black tailcoat, red bow tie, black top hat, wand
  ```
- `maid` ชุดเมดน่ารัก · **H**
  ```
  cute maid: black dress, white frilly apron, white headband
  ```
- `pharaoh` ชุดฟาโรห์อียิปต์ทองคำ · **H**
  ```
  golden pharaoh: blue and gold nemes headdress, gold collar, white kilt
  ```
- `pirate` ชุดกัปตันโจรสลัด · **H**
  ```
  pirate captain: red coat with gold trim, white shirt, black tricorn hat with skull
  ```
- `reaper` ชุดยมทูต · **M**
  ```
  grim reaper: black hooded robe, face hidden, scythe
  ```
- `royalking` ชุดราชาแห่ง Lifetown · **H**
  ```
  king of Lifetown: gold crown, red royal cape with white fur, gold tunic
  ```
- `starmage` ชุดจอมเวทแสงดาว
  ```
  star mage: navy robe with gold stars and moon trim
  ```
- `vampire` ชุดแวมไพร์ขุนนางราตรี · **H**
  ```
  vampire noble: black suit, red and black high-collar cape, small top hat
  ```
- `viking` ชุดนักรบไวกิ้งแดนเหนือ · **H**
  ```
  viking warrior: brown leather and fur tunic, horned helmet
  ```
- `windgod` ชุดเทพแห่งสายลม · **H**
  ```
  god of wind: white and light blue flowing robe, gold laurel
  ```
- `witch` ชุดพ่อมดรัตติกาล · **H**
  ```
  dark wizard: purple robe, pointed purple hat
  ```
