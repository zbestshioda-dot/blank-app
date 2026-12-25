// 🎫 Season 3 «คนที่คุณยังไม่ได้บอก» (chapters 19–21 + 3 ordinary days). Plain data + pure rules; server/index.js `case 's3'` is the glue.
// Save: a.s3 = { ch, st, f: flags, cday (day number a chapter last ended), sb (stat baseline), mg: { [ch]: stars }, dead: { npc: day }, lt: { npc: 1 } }
// {q1}…{q7} = the player's own answers: they live only in the player's browser (localStorage), the client fills them in. The server never sees them.
// step k: scene (lines) · go (walk to `at`) · choice (opts → flag f) · quiz (client asks 7 questions) · mg (client minigame, sends 0–3 stars) · stat (do `n` more of stats[stat])
// step `if`: 'flag' / '!flag' → step only plays when true. Chapter `silent`: the reward is paid with no pop-up (death scenes).

const Q = [   // asked on the bus by ตาเฉย; `r` = his reply, `opts` = buttons instead of a text box
  { q: 'ถ้าตีสามแล้วเอ็งไม่ไหว เอ็งจะโทรหาใครก่อน', ph: 'ชื่อคนนั้น', r: '{q1}... ชื่อดีนะ ตาจะจำไว้', none: 'อืม... งั้นตาจะเป็นคนนั้นให้ก่อนแล้วกัน' },
  { q: 'ใครที่เอ็งคิดถึง แต่ไม่ได้คุยกันนานแล้ว', ph: 'ชื่อคนนั้น', r: 'นานแค่ไหนแล้วล่ะ... ไม่ต้องตอบ ตาเห็นหน้าเอ็งแล้ว' },
  { q: 'มีคำไหนที่อยากบอกเขา แต่ยังไม่เคยพูด', ph: 'พิมพ์ได้ยาวเท่าที่อยากพูด', long: 1, r: 'ตาไม่อ่านหรอก แค่พับเก็บไว้ให้', none: 'ยังพูดไม่ออก... ตาเข้าใจ ตาเงียบมาสามสิบปีเหมือนกัน' },
  { q: 'ครั้งสุดท้ายที่เอ็งกอดใครสักคน... เมื่อไหร่', opts: ['ไม่นานนี้', 'นานมากแล้ว', 'จำไม่ได้'], rs: ['ดีแล้ว อย่าให้มันนานกว่านี้นะ', '...ตาก็เหมือนกัน', '(ตาเฉยเงียบไปนาน มือกำพวงมาลัยแน่นขึ้น)'] },
  { q: 'ถ้าพรุ่งนี้เอ็งไม่ตื่น ใครจะเสียใจที่สุด', ph: 'ชื่อคนนั้น', r: '{q5}... งั้นเอ็งยังมีที่ให้กลับนะ', care: 1 },
  { q: 'มีใครที่เอ็งยังให้อภัยไม่ได้ไหม... นับตัวเองด้วยนะ', ph: 'ไม่ต้องตอบก็ได้', r: 'ตาเองก็ยังให้อภัยตัวเองไม่ได้... คืนนั้นตาหลับใน' },
  { q: 'ข้อสุดท้าย อะไรที่ทำให้เอ็งยังอยากอยู่ต่อ', ph: 'อะไรก็ได้ เล็กแค่ไหนก็ได้', r: '{q7}... จำไว้นะ วันไหนลืม ตาจะเตือน', care: 1 }
];
const SAMPLE = ['แม่', 'เพื่อนสมัยเรียน', 'ขอบคุณที่ไม่เคยทิ้งกันนะ', 'นานมากแล้ว', 'แม่', 'ตัวเอง', 'ข้าวมันไก่ร้านประจำ'];   // "use sample answers"
// typed "nobody" to Q5/Q7 → ป้าสมใจ knocks on the window + the helpline (client shows it)
const CARE = ['ก๊อก ก๊อก... ป้าสมใจยืนอยู่นอกรถ ถือขนมอุ่น ๆ', 'ลูก ป้าได้ยินนะ ป้าจะเสียใจ นับป้าเป็นหนึ่งคนได้ไหมลูก', 'ถ้าตอนนี้หนักจริง ๆ คุยกับคนข้างนอกได้นะลูก', '📞 สายด่วนสุขภาพจิต 1323 · โทรฟรี 24 ชั่วโมง'];

const CH = [
  { ch: 19, t: 'เที่ยวกลับ', icon: '🚌', bg: 'ch3_choei', reward: { money: 3000, gems: 10 }, steps: [
    { k: 'go', at: 'bus_market', label: 'ไปป้ายรถเมล์ตลาดตอนรุ่งสาง', lines: [
      'ตีห้า หมอกหนาจนมองไม่เห็นปลายถนน',
      'เสียงแตรสั้น ๆ สองที รถสาย 99 จอดนิ่งตรงหน้าคุณ',
      'ไฟในรถเปิดอยู่ แต่ไม่มีผู้โดยสารสักคน',
      '@choei:ขึ้นมาสิ {n}',
      '@choei:ยังไม่ไปไหนหรอก ตาแค่อยากคุยด้วย'] },
    { k: 'mg', mg: 'heart', label: '💓 ระลึกใจ: กดตามจังหวะหัวใจ', lines: [
      'คุณนั่งที่ 13 ตามความเคยชิน',
      'พอหลับตา ภาพคืนฝนตกก็ลอยกลับมา... ใจเต้นแรงขึ้นเรื่อย ๆ'],
      win: ['ภาพชัดขึ้น: ผู้ชายเบาะข้าง ๆ ถือห่อขนม ยิ้มให้คุณ', 'แล้วภาพก็ดับไป'],
      lose: ['ภาพเลือนเกินจะจำได้ มีแค่เสียงฝนกับกลิ่นขนมอุ่น ๆ'] },
    { k: 'quiz', label: '🎫 ตอบคำถามของตาเฉย 7 ข้อ', lines: [
      '<i>ซีซันนี้จะถามถึงคนใกล้ตัวคุณ อาจทำให้นึกถึงคนที่จากไปแล้ว</i>',
      '<i>คำตอบเก็บไว้ในเครื่องคุณเท่านั้น ไม่มีใครเห็น แม้แต่แอดมิน</i>',
      '@choei:เมืองนี้ใกล้ปิดแล้วนะ',
      '@choei:ก่อนปิด ตาต้องถามเอ็งเจ็ดข้อ',
      '@choei:ตอบตามจริง ไม่มีใครได้ยินนอกจากรถคันนี้'] },
    { k: 'choice', id: 'told', label: 'ตั๋วห้าใบ: บอกใครดี', lines: [
      'ตาเฉยยื่นซองสีน้ำตาลให้ ข้างในมีตั๋วห้าใบ',
      '@choei:ตั๋วกลับไปมีชีวิต มีแค่ห้าใบ',
      '@choei:คนในเมืองนี้มีมากกว่าห้า',
      '@choei:เอ็งเป็นคนเลือก',
      'ตั๋วใบแรกมีชื่อเขียนไว้แล้ว ลายมือเอียง ๆ: <b>{q1}</b>',
      '@choei:คนที่เอ็งจะโทรหาตอนตีสาม ก็กำลังรอเอ็งโทรอยู่เหมือนกัน'],
      q: 'จะทำยังไงกับตั๋วห้าใบนี้',
      opts: [
        { id: 'keep', t: '🔒 เก็บไว้ ไม่บอกใคร', lines: ['@choei:หนักนะ แบกคนเดียว', '@choei:แต่ตาเข้าใจ'] },
        { id: 'tell', t: '📢 บอกทุกคนในเมือง', f: 'told', lines: ['@choei:กล้าดี...', '@choei:แต่คนจะเริ่มมองเอ็งเปลี่ยนไปนะ'] }] }
  ] },
  { ch: 19.1, t: 'วันธรรมดา · กาแฟตีห้า', icon: '☕', bg: 's2_pier_friends', reward: { money: 1500, gems: 3 }, steps: [
    { k: 'go', at: 'pier_s1', label: 'ไปสะพานปลาตอนเช้า', lines: [
      '@dam:มาสายห้านาที! ค่าเหยื่อสามสิบ ยังไม่คืนนะเว้ย',
      '@dam:เอ้า กาแฟ ข้าซื้อเผื่อ ไม่ต้องคืน',
      '@dam:...แต่ค่าเหยื่อต้องคืน'] },
    { k: 'stat', stat: 'fish', n: 1, label: '🎣 ตกปลาข้างพี่ดำ 1 ตัว', lines: [
      '@dam:ดูนะ ข้าจะสอนเทคนิคลับ ห้ามบอกใคร',
      '@dam:...เทคนิคคือ รอ',
      '@dam:รอจนกว่าปลาจะสงสาร'] },
    { k: 'scene', label: 'นั่งคุยกับพี่ดำ', lines: [
      '@dam:เออ {n} วันนี้โทรหา {q1} ยังวะ',
      '@dam:ข้าไม่ได้ยุ่งนะ แค่ถาม',
      '@dam:ข้าน่ะ ไม่มีใครให้โทรหาตอนตีสามหรอก',
      '@dam:มีแต่ปลา... ปลาไม่รับสาย 555',
      '@dam:ตั้งแต่เอ็งมา ข้าไม่ได้ตกปลาคนเดียวอีกเลยว่ะ',
      '@dam:...อย่าเอาไปเล่าให้ใครฟังนะ'] }
  ] },
  { ch: 19.2, t: 'วันธรรมดา · ขนมสูตรใหม่', icon: '🍡', bg: 's2_somjai_home', reward: { money: 1500, gems: 3 }, steps: [
    { k: 'go', at: 'bus_temple', label: 'ไปรับขนมที่ป้ายรถเมล์หน้าวัด', lines: [
      'บนม้านั่งป้ายรถเมล์มีห่อขนมสองห่อ ห่อหนึ่งเขียนว่า "{n}"',
      '@somjai:มาแล้วเหรอลูก กินข้าวยัง',
      '@somjai:วันนี้ป้าจะคิดสูตรใหม่ ช่วยป้านวดแป้งหน่อยสิ'] },
    { k: 'mg', mg: 'dough', label: '🍲 นวดแป้งกับป้า: กดตามป้านับ', lines: [
      '@somjai:ป้านับนะลูก หนึ่ง... สอง... สาม...',
      '@somjai:ช้า ๆ ก็ได้ แป้งมันไม่หนีไปไหน'],
      win: ['@somjai:มือเบาเหมือนลูกป้าเลย...', '@somjai:...ป้าพูดอะไรไปน่ะ ช่างเถอะ'],
      lose: ['@somjai:แป้งเละหมดแล้วลูก 555', '@somjai:ไม่เป็นไร ป้าก็เคยทำเละทุกวันตอนเริ่ม'] },
    { k: 'choice', id: 'cake', label: 'ตั้งชื่อขนมสูตรใหม่', lines: [
      '@somjai:ไส้ถั่ว ไม่ใส่งา... สูตรนี้ป้าทำมาสามสิบปี',
      '@somjai:แต่ยังไม่เคยตั้งชื่อเลย ช่วยป้าตั้งหน่อย'],
      q: 'ตั้งชื่อขนมว่าอะไรดี',
      opts: [
        { id: 'n1', t: '🍡 ขนมรอลูก', f: 'cake_wait', lines: ['@somjai:...ชื่อนี้ดีนะลูก', '@somjai:ดีจนป้าพูดไม่ออกเลย'] },
        { id: 'n2', t: '🍡 ขนม {n}', lines: ['@somjai:ตั้งชื่อตัวเองเลยเหรอ 555 ได้ ๆ', '@somjai:ป้าจะเขียนป้ายติดหน้าร้านเลย'] },
        { id: 'n3', t: '🍡 ขนมตีห้า', lines: ['@somjai:ตีห้า... เวลาที่ป้าวางขนมที่ป้ายทุกวัน', '@somjai:ใช่ ชื่อนี้แหละ'] }] },
    { k: 'scene', label: 'ป้าถามถึงคนข้างนอก', lines: [
      '@somjai:ลูก... {q2} สบายดีไหม',
      '@somjai:ป้าไม่รู้จักหรอก แต่ป้าเห็นหน้าลูกตอนพูดชื่อนี้',
      '@somjai:อย่ารอนานนะลูก ป้ารอมาสามสิบปี มันนานจริง ๆ'] }
  ] },
  { ch: 19.3, t: 'วันธรรมดา · ดาวดวงที่เจ็ด', icon: '⭐', bg: 's2_ch11', reward: { money: 1500, gems: 3 }, steps: [
    { k: 'go', at: 'square', label: 'มะปรางรออยู่ที่ศาลาประชาคม', lines: [
      '@mprang:พี่ {n}! วันนี้หนูพับดาวสีม่วงให้',
      '@mprang:พี่เงาบอกว่าพี่ชอบสีม่วง จริงไหม',
      '@mprang:วันนี้พี่ต้องพับเองบ้างนะ หนูจะสอน'] },
    { k: 'mg', mg: 'star', label: '⭐ พับดาวกระดาษ: แตะตามลำดับ', lines: [
      '@mprang:พับตรงนี้ก่อน แล้วก็ตรงนี้ แล้วก็...',
      '@mprang:ไม่ใช่! ตรงนั้นพี่! 555'],
      win: ['@mprang:สวยกว่าของหนูอีก!', '@mprang:พี่เก็บไว้นะ ห้ามทำหาย สัญญา'],
      lose: ['@mprang:ดาวพี่บู้บี้เหมือนขนมจีบเลย 555', '@mprang:ไม่เป็นไร หนูเก็บไว้เอง ดวงนี้หนูชอบที่สุด'] },
    { k: 'go', at: 'bus_market', label: 'ไปนั่งเงียบ ๆ กับตาเฉย', lines: [
      'ตาเฉยนั่งอยู่บนม้านั่งป้ายรถเมล์ คุณนั่งลงข้าง ๆ',
      'ไม่มีใครพูดอะไรเลย ลมพัดเบา ๆ',
      'ผ่านไปนาน ตาเฉยพยักหน้าครั้งเดียว',
      '@choei:...ขอบใจ',
      '@choei:บางทีเงียบด้วยกันก็พอ'] }
  ] },
  { ch: 20, t: 'เมืองที่เริ่มลืม', icon: '🌫️', bg: 'ch2', reward: { money: 5000, gems: 12 }, steps: [
    { k: 'scene', label: 'เช้านี้มีอะไรแปลกไป', lines: [
      'เช้านี้ร้านหนังสือหายไปทั้งร้าน เหลือแค่ที่ดินโล่ง ๆ',
      'ไม่มีใครถามว่ามันไปไหน',
      '@tonkla:พี่! พี่เห็นใช่ไหม ร้านหนังสือหายไป!',
      '@tonkla:ผมจดไว้ในสมุด แต่พอเปิดดู ลายมือมันจางไปแล้ว',
      '@may:สวัสดีค่ะ... เอ่อ เราเคยเจอกันไหมนะ',
      '@may:ขอโทษนะ หน้าคุ้นมาก แต่นึกชื่อไม่ออก'] },
    { k: 'mg', mg: 'match', label: '🃏 จับคู่ของที่ระลึก ก่อนเมืองลืม', lines: [
      '@tonkla:พี่ ช่วยผมจำหน่อย ของพวกนี้เป็นของใคร',
      '@tonkla:ถ้าเราจับคู่ได้ เมืองอาจจะจำได้อีกนิด'],
      win: ['@tonkla:ครบ! ผมจดใหม่แล้ว ลายมือยังอยู่!', '@tonkla:...อย่างน้อยวันนี้นะ'],
      lose: ['@tonkla:บางคู่ผมนึกไม่ออกแล้ว...', '@tonkla:มันหายไปจากหัวผมจริง ๆ พี่'] },
    { k: 'stat', stat: 'fish', n: 3, label: '🎣 ตกปลา 3 ตัว เตรียมไปงานเลี้ยง', lines: [
      '@dam:เฮ้ย {n} คืนนี้เลี้ยงที่สะพาน! ป้าทำต้มยำ ข้าหาปลา',
      '@dam:เอ็งช่วยข้าตกอีกสามตัวนะ ข้าได้ศูนย์ตัวมาสามวันแล้ว'] },
    { k: 'go', at: 'pier_s1', label: 'ไปงานเลี้ยงที่สะพานปลาตอนค่ำ', lines: [
      'คืนนั้นทุกคนมาที่สะพาน ป้าสมใจยกต้มยำหม้อใหญ่มา',
      'มะปรางวิ่งแจกดาวกระดาษคนละดวง ต้นกล้าพยายามจดชื่อทุกคน',
      'พี่ดำร้องเพลงเพี้ยนจนตาเฉยหลุดหัวเราะออกมาครั้งแรก',
      'ทุกคนหันไปมอง แล้วก็หัวเราะตามกันทั้งสะพาน',
      'คุณคิดว่า ถ้าทุกวันเป็นแบบนี้ได้ก็ดี'] },
    { k: 'choice', id: 'date', label: 'พี่ดำชวนตกปลาพรุ่งนี้', lines: [
      'งานเลี้ยงเลิกตอนดึก พี่ดำเดินมาส่งคุณ',
      '@dam:เฮ้ย {n}',
      '@dam:ถ้าพรุ่งนี้ข้าไม่ตื่น ใครจะเสียใจวะ',
      '@dam:...ล้อเล่น ถามเล่น ๆ'],
      q: 'ตอบพี่ดำว่า',
      opts: [
        { id: 'me', t: '🙋 ผมเอง', lines: ['@dam:...', '@dam:เออ ข้าจำไว้ละ', '@dam:พรุ่งนี้ตีห้าที่สะพานนะเว้ย อย่าสาย'] }] },
    { k: 'choice', id: 'late', label: 'นัดตีห้าพรุ่งนี้', lines: ['@dam:ตีห้าตรงนะ ข้าจะซื้อกาแฟรอ'], q: 'พรุ่งนี้จะไปกี่โมง',
      opts: [
        { id: 'early', t: '⏰ ตีห้าตรง', lines: ['@dam:เออ! นั่นแหละน้องข้า'] },
        { id: 'sleep', t: '😴 ขอนอนเพิ่มอีกหน่อย', f: 'late', lines: ['@dam:ขี้เกียจ!', '@dam:...งั้นข้ารอนะ รอได้'] }] },
    { k: 'scene', label: 'ก่อนนอน', lines: [
      'คืนนั้นตั๋วในกระเป๋าเสื้อของคุณอุ่นขึ้นมาใบหนึ่ง',
      'ตัวหนังสือบนตั๋วใบนั้นจางลงนิดหนึ่ง เหมือนโดนน้ำ',
      'คุณคิดว่าคงไม่มีอะไร แล้วก็หลับไป'] }
  ] },
  { ch: 21, t: 'สะพานปลาพัง', icon: '🌊', bg: 'ch7_pier', silent: 1, reward: { money: 8000, gems: 20 }, steps: [
    { k: 'go', at: 'pier_s1', label: 'ไปสะพานปลาตามนัด', if: '!late', lines: [
      'ตีห้า ฝนพรำ พี่ดำนั่งรออยู่แล้ว มีกาแฟสองแก้ว',
      '@dam:มาตรงเวลาด้วย! ไม่ต้องหักค่าเหยื่อ',
      'ทะเลนิ่งผิดปกติ'] },
    { k: 'go', at: 'pier_s1', label: 'ไปสะพานปลา (สายไปแล้ว)', if: 'late', lines: [
      'ตีห้าครึ่ง คุณวิ่งมาถึงสะพาน ฝนพรำ',
      'พี่ดำนั่งรออยู่คนเดียว กาแฟแก้วหนึ่งหมดไปแล้ว อีกแก้วเย็นชืด',
      '@dam:มาแล้วเหรอ ข้านึกว่าเอ็งไม่มาแล้ว',
      '@dam:ไม่เป็นไร ข้ารอได้ ข้ารอเก่ง'] },
    { k: 'choice', id: 'letter', label: 'พี่ดำมีเรื่องจะถาม', lines: [
      '@dam:{n}... ข้าถามอะไรหน่อยดิ',
      '@dam:ถ้าคนเราเขียนจดหมายรักไม่ลงชื่อมาสามปี',
      '@dam:...มันโง่ไหมวะ'],
      q: 'ตอบพี่ดำว่า',
      opts: [
        { id: 'sign', t: '💬 ไม่โง่ แต่ลงชื่อได้แล้วนะ', lines: ['@dam:พูดง่ายเว้ย'] },
        { id: 'may', t: '🤭 พี่หมายถึงคุณเมย์ใช่ไหม', lines: ['พี่ดำทำกาแฟหก', '@dam:ห...หา ไม่ใช่! ใครบอก!'] }] },
    { k: 'scene', label: 'ซองจดหมายเปียก', lines: [
      'พี่ดำล้วงซองออกมาจากเสื้อกันฝน ซองเปียกนิดหน่อย',
      '@dam:ฉบับวันพุธนี้ ข้าจะลงชื่อ',
      '@dam:ถ้าข้าเปลี่ยนใจ เอ็งเอาไปให้เขาแทนนะ',
      '@dam:เพราะข้าขี้ขลาดไง... ถามแปลก',
      '<b>ครืน</b>',
      'ไม้ใต้เท้าคุณแตกเป็นเส้นยาว สะพานทั้งแถบเริ่มเอียงลงทะเล'] },
    { k: 'mg', mg: 'pull', label: '🎣 ดึงสะพาน: กดลูกศรให้ทัน', lines: [
      'พี่ดำคว้าคอเสื้อคุณไว้',
      '@dam:จับไว้! อย่าปล่อย!'],
      win: ['พี่ดำเหวี่ยงคุณขึ้นไปบนฝั่งเต็มแรง', 'คุณกลิ้งไปบนพื้นปูน หันกลับไปทันที'],
      lose: ['มือคุณหลุด แต่พี่ดำยังผลักคุณขึ้นฝั่งได้', 'คุณกลิ้งไปบนพื้นปูน หันกลับไปทันที'] },
    { k: 'scene', label: 'แผ่นไม้แผ่นสุดท้าย', lines: [
      'พี่ดำยังยืนอยู่บนแผ่นไม้แผ่นสุดท้าย น้ำถึงเอว',
      'เงาดำขนาดใหญ่ลอยขึ้นมาข้างตัวเขา',
      '<b>ปลาบึกยักษ์</b> ตัวที่เขาตามหามาทั้งชีวิต',
      '@dam:...เฮ้ย',
      '@dam:มีจริงด้วยว่ะ {n}',
      '@dam:ข้าบอกแล้ว ข้าไม่ได้บ้า'] },
    { k: 'choice', id: 'run', label: 'จะทำยังไง', lines: ['ไม้ใต้ตัวพี่ดำเริ่มจมลงช้า ๆ'], q: 'คุณจะ...',
      opts: [
        { id: 'go', t: '🏃 วิ่งกลับไปช่วย', lines: ['ก้าวที่สาม ไม้ก็หักใต้เท้า', 'คุณไปไม่ถึง'] },
        { id: 'stay', t: '🧍 ยืนนิ่ง', f: 'dam_watch', lines: ['คุณขยับขาไม่ได้เลย'] }] },
    { k: 'scene', label: 'คำสุดท้าย', lines: [
      '@dam:อย่ามา! ข้าโอเค',
      '@dam:บอกเมย์ด้วยนะ...',
      '@dam:จดหมายวันพุธ ข้าเขียนเอง',
      'พี่ดำยิ้ม แบบที่เคยยิ้มตอนตกปลาไม่ได้ แล้วบอกว่า "พรุ่งนี้ได้แน่"',
      'แสงสีเงินค่อย ๆ ห่อตัวเขาไว้ จนเหลือแค่ผิวน้ำเรียบ ๆ',
      'กาแฟแก้วที่สองยังวางอยู่บนพื้นปูน',
      '<i>🕯️ พี่ดำ จากไปแล้ว</i>',
      '<i>ซองจดหมายเปียก ๆ หนึ่งซอง อยู่ในกระเป๋าคุณ</i>'], dead: 'dam' },
    { k: 'mg', mg: 'breath', label: '🫁 หายใจ', lines: ['ฝนยังตกอยู่', 'หายใจก่อนนะ ช้า ๆ'], win: ['...'], lose: ['...'] }
  ] }
];

// the last letter, 7 days after someone dies ({q3} = the player's own words)
const LETTER = {
  dam: { t: 'จดหมายฉบับสุดท้าย · พี่ดำ', bg: 's2_pier_friends', lines: [
    '@dam:เฮ้ย {n}',
    '@dam:ข้าเขียนเก็บไว้ เผื่อไม่ได้พูด',
    '@dam:{q3}',
    '@dam:...ข้าไม่ทันได้พูดแบบนี้กับใคร',
    '@dam:เอ็งยังทันนะ อย่าขี้ขลาดเหมือนข้า',
    '@dam:ป.ล. ค่าเหยื่อสามสิบ ยกให้'] }
};
const LETTER_DAYS = 7;

const DAY = 86400000;
const dayNum = (t = Date.now()) => Math.floor((t + 7 * 3600e3) / DAY);   // Thai calendar day number
const fresh = () => ({ ch: 0, st: 0, f: {}, cday: -1, mg: {}, dead: {}, lt: {} });
function norm(s) {
  if (!s || typeof s !== 'object') return fresh();
  for (const [k, v] of Object.entries(fresh())) if (typeof s[k] !== typeof v || s[k] === null) s[k] = typeof v === 'object' ? {} : v;
  return s;
}
const ok = (cond, f) => !cond || (cond[0] === '!' ? !f[cond.slice(1)] : !!f[cond]);
// move st past steps whose `if` is false
function skip(s) { const c = CH[s.ch]; while (c && c.steps[s.st] && !ok(c.steps[s.st].if, s.f)) s.st++; }
const step = s => { skip(s); return CH[s.ch]?.steps[s.st] || null; };
// one chapter a day: a new chapter only starts on a later day than the last one ended
const locked = (s, today) => s.st === 0 && s.ch > 0 && today <= s.cday;
// step done: next step, or the chapter ends (returns the chapter)
function advance(s, today) {
  const c = CH[s.ch]; if (!c) return null;
  const st = c.steps[s.st]; if (st?.dead) s.dead[st.dead] = today;
  delete s.sb; s.st++; skip(s);
  if (s.st < c.steps.length) return null;
  s.ch++; s.st = 0; s.cday = today;
  return c;
}
function pick(s, id) {
  const st = step(s); if (!st || st.k !== 'choice') return null;
  const o = st.opts.find(x => x.id === id); if (!o) return null;
  if (o.f) s.f[o.f] = 1;
  return o;
}
const stars = x => Math.max(0, Math.min(3, Math.floor(+x) || 0));
const letterReady = (s, who, today) => s.dead[who] != null && !s.lt[who] && today - s.dead[who] >= LETTER_DAYS;

// 🖼️ drawn scenes (assets/ms/s3_*.webp): chapter picture + one per step, in step order
const { or } = require('./storyscene');
const ART = { 19: ['s3_bus_fog', 's3_bus_fog', or('x_bridge', 's3_tickets'), 's3_tickets', 's3_tickets'], 19.1: ['s3_coffee', 's3_coffee', 's3_coffee', or('x_dam_fish', 's3_coffee')],
  19.2: ['s3_dough', 't_somjai_5', 's3_dough', 's3_dough', 's3_dough'], 19.3: ['s3_stars', 's3_stars', 's3_stars', 's3_choei_sunset'],
  20: ['s3_forget', 's3_forget', 's3_match', 's3_coffee', 's3_party', 's3_walk_night', 's3_walk_night', or('x_ticket', 's3_tickets')],
  21: ['s3_rain_pier', 's3_rain_pier', 's3_rain_pier', 's3_envelope', 's3_envelope', 's3_push', 's3_water', 's3_water', 's3_spirit', 's3_spirit'] };
for (const c of CH) { const a = ART[c.ch]; if (!a) continue; c.bg = a[0]; c.steps.forEach((st, i) => { if (a[i + 1]) st.bg = a[i + 1]; }); }
LETTER.dam.bg = 's3_letter';

// 🕯️ who has left the town for this player: gone from the streets, their unfinished story is read on as a memory. The one you married (or are dating) stays with you
const gone = (a, id) => a.s3?.dead?.[id] != null && a.npcLove?.id !== id && a.fam?.id !== id;
const goneList = a => Object.keys(a.s3?.dead || {}).filter(id => gone(a, id));
// your friendships without them: who writes, visits or misses you
const alive = a => a.s3?.dead ? Object.fromEntries(Object.entries(a.folk || {}).filter(([id]) => !gone(a, id))) : a.folk;

module.exports = { gone, goneList, alive, Q, SAMPLE, CARE, CH, LETTER, LETTER_DAYS, dayNum, fresh, norm, ok, step, locked, advance, pick, stars, letterReady };
