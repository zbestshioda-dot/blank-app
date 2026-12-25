'use strict';
// 🗨️ dialog box (talking to people) (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ dialog box (talking to people)
// A box at the bottom of the screen: portrait, name, the line typing itself out. Tap = finish the line / next line;
// the last line shows the choices. Portraits: painted faces where the townsperson has one, else their pixel sprite.
const NPC_FACE = { staff_rancher: 'rancher_m', keep_gym: 'folk_m5', keep_condo: 'folk_f2', staff_detective: 'detective_m', staff_monk: 'monk_m', staff_office: 'office_f', staff_fishing: 'fisher_m', staff_chef: 'chef_m', staff_rider: 'rider_m', staff_merchant: 'grocer_m', staff_police: 'police_m',
  staff_doctor: 'doctor_f', staff_bartender: 'shop_f', staff_beggar: 'beggar_m', keep_restaurant: 'shop_f', keep_barber: 'barber_m', keep_furnshop: 'thief_m', keep_plantshop: 'farmer_f', keep_police: 'police_f', keep_school: 'elder_m',
  keep_workshop: 'worker_m', keep_petshop1: 'girl', keep_petshop2: 'folk_m1', keep_cstore: 'sad_f', keep_bakery: 'student_m', keep_cstore3: 'nurse_f', keep_cstore4: 'grandma', keep_market: 'market_f', keep_fishclub2: 'fisher_m', keep_sweets: 'market_f', keep_estate: 'teacher_f', keep_toolshop: 'worker_m', keep_bank: 'banker_f', keep_office: 'folk_f1', keep_fashion: 'girl', keep_rider: 'folk_m2', keep_dealer: 'folk_m3' };
// what each person talks about: a few short conversations (each a list of lines), picked at random with 💬 คุยต่อ
const TALK = {
  staff_templeboy: [['พี่อยู่วัดนี้มาตั้งแต่เด็ก หลวงพ่อเลี้ยงมาเหมือนลูก', 'เลยอยากตอบแทน กวาดลานวัดตั้งแต่ตีห้าทุกวัน ฟึ่บ ฟึ่บ'], ['จริงนะ! ต้นโพธิ์ข้างโบสถ์ตอนดึกๆ มีเสียงกระซิบ', 'ลุงสัปบอกว่าเป็นเสียงลม...', 'แต่ลุงสัปพูดแล้วยิ้ม พี่เลยยิ่งกลัว!'], ['หมาวัดคาบรองเท้าพี่ไปอีกแล้ว!', 'ข้างละตัว... ตอนนี้พี่ใส่รองเท้าคนละสีอยู่ อย่ามองนะ'], ['หลวงพ่อจับได้ว่าพี่แอบงีบใต้ต้นโพธิ์', 'ท่านไม่ดุ แค่บอกว่า \'ตุ๋ย ฝันดีไหม\'', '...พี่ละอายมากกว่าโดนดุอีก'], ['งานวัดคืนนี้ไปปาลูกโป่งด้วยกันไหม', 'พี่ปาแม่นนะ ได้ตุ๊กตามาสามตัว เอาไปให้เด็กที่ศาลาหมดเลย']],
  staff_undertaker: [['ลุงจัดงานศพมาเป็นพันงานแล้ว', 'ยังไม่เคยได้ยินใครบ่นว่าตอนอยู่ทำงานน้อยไปสักคน', 'ตอนยังหายใจอยู่ ไปเที่ยวบ้าง กินของอร่อยบ้างนะหลาน'], ['หลานเห็นอะไรข้างหลังลุงหรือเปล่า?', '...', 'ฮ่าๆ ล้อเล่น! หน้าซีดเลยนะเนี่ย'], ['ทุกเย็นลุงจุดเทียนให้คนที่ไม่มีญาติมาไหว้', 'จะได้ไม่เหงา... ลุงเองก็ไม่เหงาเหมือนกัน มีเพื่อนคุยเยอะ'], ['ลุงชอบกาแฟดำ ไม่ใส่น้ำตาล', 'ขมเหมือนชีวิต แต่หอมจนติดใจ'], ['ไอ้ตุ๋ยมันกลัวต้นโพธิ์', 'ลุงบอกว่าเสียงลม มันก็ไม่เชื่อ', '...ลุงก็ไม่ได้บอกว่าลมของใครนี่นา หึๆ']],
  staff_mechanic: [['พี่ฟังเสียงเครื่องก็รู้แล้วว่าเสียตรงไหน', 'ติ๊กๆ คือวาล์ว แกร๊กๆ คือลูกปืน', '...ครอกๆ คือพี่ดำหลับอยู่เบาะหลัง'], ['มือเปื้อนน้ำมันอีกแล้ว!', 'อาบน้ำสามรอบก็ไม่ออก', 'ใครจะรักพี่ ต้องรักกลิ่นน้ำมันด้วยนะ'], ['ซ่อมรถได้ทุกยี่ห้อ', 'ยกเว้นซ่อมใจคน... อันนั้นพี่ยังฝึกอยู่'], ['พี่ดำชอบมาอู่ตอนเย็น', 'อ้างว่ามาช่วย แต่จริงๆ มาเล่าเรื่องปลาที่ตกได้', 'ตัวเท่าแขน... เมื่อวานเท่าขา... พรุ่งนี้คงเท่าคน']],
  staff_thug: [['ป้าๆ แม่ค้าในตลาดนี่ พี่ดูแลทุกคน', 'ใครมารังแกป้าแก้วร้านส้มตำ เจอพี่แน่!'], ['เมื่อคืนพี่ดูละครหลังข่าว', 'ไม่ได้ร้องไห้นะเว้ย!', '...ฝุ่นเข้าตา สองข้าง พร้อมกัน'], ['เสื้อลายดอกตัวนี้ แม่พี่ซื้อให้', 'ใส่ทุกวัน เวลาคิดถึงแม่จะได้อุ่นใจ'], ['เจ๊ศรีชอบเรียกพี่ว่า \'ไอ้เสือน้อย\'', 'ต่อหน้าลูกน้องด้วย!', '...แต่เจ๊เลี้ยงข้าวพี่มาตั้งแต่เด็ก พี่เลยเถียงไม่ได้']],
  staff_detective: [['ผมแค่ก้มดูพื้นบ่อยกว่าคนอื่น', 'เมื่อวานเจอข้าวเหนียวตกเป็นทาง เดินตามไปเจอแมวคาบหมูปิ้งอยู่หลังร้านป้าแดง'], ['ผมสังเกตว่าคุณกินอะไรหวานๆ มาเมื่อกี้', 'ไม่ได้ใช้เวทมนตร์หรอก... มีน้ำตาลติดมุมปากอยู่'], ['รู้ไหม ของหายครึ่งหนึ่งไม่ได้ถูกขโมย', 'แค่เจ้าของลืมไว้เอง', 'ผมเองก็หากุญแจรถมาสามวันแล้ว... อย่าบอกใครนะ'], ['อย่าเชื่อคำให้การแรกเสมอไป', 'ฟังให้ครบทุกคนก่อนค่อยชี้ตัว'], ['คราบกาแฟบนเสื้อนี่ไม่ใช่ความสกปรก', 'มันคือแผนที่ของคดีที่ผ่านมา', '...ก็ได้ ซักไม่ออกจริงๆ']],
  staff_photographer: [['รูปที่พี่ชอบที่สุดเบลอนิดๆ นะ', 'ถ่ายตอนป้าแดงหัวเราะจนตัวโยก พี่ก็ขำจนมือสั่นตาม'], ['เดี๋ยว! อย่าขยับ!', '...', 'แค่อยากจำมุมนี้ไว้ คุณขึ้นกล้องกว่าที่คิดนะ'], ['พี่เคยรอถ่ายพระอาทิตย์ตกริมหาดสามวันติด', 'ฝนตกทั้งสามวัน!', 'วันที่สี่สวยจนลืมเหนื่อยเลย'], ['พี่มีรูปทุกคนในเมืองนะ', 'รูปเฮียชัยยิ้มก็มี หายากกว่าปลาทองคำอีก', 'เก็บไว้ในลิ้นชักลับ เผื่อวันไหนเฮียโกรธพี่ 📸']],
  staff_courier: [['วันๆ พี่เดินสองหมื่นก้าว', 'ไม่ต้องเข้ายิมเลยครับ ได้ทั้งเงินทั้งหุ่น 💪'], ['กล่องนี้ขยับได้!?', 'อ๋อ ลูกแมวที่ลูกค้าสั่งจากร้านน้องมะลินี่เอง น่ารักมาก'], ['เมื่อวานมีหมาไล่พี่สามซอย!', '...แต่พี่วิ่งชนะนะ ด่วนสมชื่อ'], ['พี่ต่อชอบแซวว่าเดินส่งของช้า', 'พี่เลยท้าแข่งส่งของในจัตุรัส', 'พี่ชนะ! ...เพราะรถพี่ต่อติดไฟแดง แต่ชนะก็คือชนะ']],
  staff_office: [['บริษัทเราส่งเอกสารไปทั่วเมืองทุกวันเลยค่ะ', 'ยิ่งส่งไกล ค่าส่งยิ่งเยอะนะคะ', 'หลังห้าโมงเย็นยังทำโอทีได้ถึงสามทุ่ม ได้เงินเพิ่มด้วย'], ['ที่นี่ไม่ถามวุฒินะคะ มีแล็ปท็อปก็เริ่มงานได้เลย', 'แต่ใครไปเรียนที่มหาวิทยาลัยเพิ่ม เลเวลอาชีพขึ้นไวกว่าเพื่อนค่ะ'], ['นภาขอเบิกเก้าอี้ใหม่ไปสามรอบแล้ว', 'ยังไม่อนุมัติ!', 'นภางอนแล้ว... งอนจริงๆ ด้วย 😤'], ['เอ๊ะ! มาตอนนภาแอบกินขนมพอดีเลย', '...อย่าบอกหัวหน้านะคะ แบ่งให้ครึ่งนึงก็ได้ 🍪'], ['คุณแพรวที่เคาน์เตอร์มาทำงานเจ็ดโมงทุกวันเลยค่ะ', 'นภามาเจ็ดโมงห้าสิบเก้า', 'ไม่สายนะคะ! ...เกือบ']],
  staff_fishing: [['ตกปลาได้ทุกที่ที่มีน้ำนะไอ้หนู ทะเลสาบ บ่อ ชายหาด', 'ทะเลกับน้ำจืดมีปลาไม่เหมือนกัน ลองไปทั้งสองแบบสิ'], ['เบ็ดดีขึ้น แถบเขียวก็กว้างขึ้น', 'ปลาหายากอย่างปลาทองคำกับโลมาก็กินเบ็ดบ่อยขึ้นด้วยนะ!'], ['สมัยหนุ่มๆ น้าเคยตกปลาตัวเท่าแขนได้นะ', 'เอ้ย... เท่าขา', '...เท่าเรือ! ฮ่าๆ ไม่ต้องจดนะ น้าเล่าทีไรมันโตทุกที'], ['สมุดภาพปลาเปิดดูในมือถือได้นะ', 'ลองตกให้ครบทุกชนิดดูสิ ได้ฉายาด้วย'], ['สองทุ่มทุกคืนมีแข่งตกปลาที่ท่าน้ำ', 'ใครได้ปลาหนักสุดได้เงินรางวัล', 'ไอ้ดำมันพลาดที่หนึ่งไปสามคืนติด บ่นจนน้าหูชา'], ['ป้าเขาบ่นทุกวันว่าน้าตกปลาไม่ยอมกลับบ้าน', 'แต่พอได้ปลาตัวโตกลับไป ป้าก็ทำต้มยำรอทุกที ❤️']],
  staff_chef: [['ปลาพี่รับจากน้าเล็กทุกเช้า ผักรับจากพี่ข้าวหอม', 'พวกเธอคือที่รักของพี่ทั้งนั้น... หมายถึงวัตถุดิบนะ'], ['อยากเป็นเชฟ มีมีดดีๆ สักเล่มก็เริ่มได้เลย', 'ซื้อที่ร้านช่างเปี๊ยก แล้วมาหาพี่'], ['ต้มยำหม้อนี้ใส่พริกไปสามกำมือ', 'ความเผ็ดคือความรัก! 🌶️', 'ใครกินไม่ไหว... แปลว่ายังรักไม่พอ'], ['ป้าแดงร้านอาหารบอกว่าต้มยำป้าอร่อยกว่าพี่', 'พี่ไม่โกรธนะ', '...พรุ่งนี้พี่จะใส่พริกเพิ่มเป็นสี่กำมือ'], ['ทำไมชื่อเชฟหมี?', 'เพราะพี่กอดลูกน้องทุกคนตอนทำอาหารอร่อย', 'แล้วก็... ชอบน้ำผึ้งด้วยแหละ']],
  staff_rider: [['ออเดอร์เข้ามาเรื่อยๆ ดูในแอพมือถือนะ', 'ไปรับอาหารที่ร้าน แล้วไปส่งถึงตัวลูกค้า'], ['ยังไม่มีใบขับขี่ รับออเดอร์ไม่ได้นะ', 'สอบที่โชว์รูมรถแค่ 3 ข้อ สอบครั้งเดียวใช้ได้ตลอดชีพ'], ['ฝนตกก็ต้องวิ่งนะ ลูกค้ารออยู่', 'แต่ระวังเป็นหวัดด้วย... ซื้อร่มกับลุงชัยไว้สักคัน'], ['พี่ส่งเงินให้แม่ที่ต่างจังหวัดทุกเดือน', 'แม่บอกไม่ต้องส่งเยอะ ขอแค่โทรหาทุกวันก็พอ'], ['ไอ้แบงค์ที่เคาน์เตอร์มันพูด \'เปลี่ยน\' ทุกประโยค', 'เมื่อวานมันบอกแฟนว่า \'รักนะ เปลี่ยน\'', 'แฟนมันเลยขอเปลี่ยนจริงๆ 😂']],
  staff_merchant: [['ที่นี่เป็นโรงประมูลแล้ว ล็อตขึ้นเวทีทีละล็อต', 'ยื่นซองเดาราคาแข่งกับเสี่ยเฮง เจ๊หมวย พวกนั้น'], ['ซื้อได้ต่ำกว่ามูลค่าจริงก็กำไร', 'แต่ถ้าใจร้อนเสนอสูงเกินก็ขาดทุนนะลื้อ!'], ['ฟังผู้ประเมินไว้บ้าง', 'แต่สภาพของก็สำคัญ ของมีตำหนิราคาตกเยอะ'], ['สมัยเฮียเริ่มค้าขาย มีแค่แผงผ้าใบกับใจสู้ๆ', 'ทุกวันนี้ก็ยังใจสู้เหมือนเดิม แค่แผงใหญ่ขึ้น... กับค้อนอันนี้ ป๊อก!'], ['อะไรนะ ลื้อยังไม่ได้กินข้าว?!', 'ไปๆ กินก่อน หิวแล้วตาลาย ประมูลพลาดนะเว้ย', 'เฮียเลี้ยงเอง... ป๊อก! ตกลงตามนี้']],
  staff_police: [['ตามหาหมาที่หายไปได้ที่นี่ ค่าตอบแทนดี', 'รับเคสได้ตั้งแต่เช้าจนถึงสี่ทุ่ม'], ['อยากเป็นตำรวจ มีวิทยุกับใจรักก็พอ', 'อยากเก่งไว ไปลงหลักสูตรนายสิบที่มหาวิทยาลัยได้'], ['ภายนอกผมอาจดูดุ', '...แต่เวลาตามหาหมาหลงทีไร ใจอ่อนยวบทุกที', 'เห็นน้องหมากลับถึงอ้อมกอดเจ้าของ คุ้มกว่าเงินเดือนอีก'], ['ใครขับรถเร็วในเขตชุมชน ผมไม่ปล่อยแน่!', '...ยกเว้นรถไอติม อันนั้นผมวิ่งตามไปซื้อเอง 🍦'], ['ดาบสมศรีจดทุกอย่างลงสมุด', 'รวมถึงจำนวนไอติมที่ผมกินด้วย', 'เดือนนี้สี่สิบเจ็ดแท่ง... เธอบอกว่าจะรายงานหมอแพร']],
  staff_doctor: [['ป่วยแล้วอย่าฝืน มาโรงพยาบาลนะคะ', 'บอกอาการให้ชัดๆ หมอจะได้รักษาถูก'], ['หมอสั่ง: กินให้ครบ นอนให้พอ ดื่มน้ำเยอะๆ', 'ภูมิคุ้มกันจะดีขึ้นเองค่ะ'], ['เมื่อคืนหมอได้นอนแค่สองชั่วโมงเองค่ะ', 'แต่พอเห็นคนไข้ยิ้มกลับบ้านได้ ก็หายเหนื่อยเลย'], ['หน้าคุณดูเหนื่อยๆ นะคะ', 'พักบ้างนะ ร่างกายเป็นของเรา... แต่ความเป็นห่วงเป็นของหมอค่ะ'], ['หมอบอกทุกคนให้ลดของหวาน...', 'แต่ในลิ้นชักหมอมีลูกอมสามถุง', 'เป็นยาค่ะ! ยาสำหรับใจ... ห้ามฟ้องผู้กองเอกนะ']],
  staff_beggar: [['ลุงไม่มีบ้าน ไม่มีเงิน', 'แต่เมื่อวานป้าแดงเอาข้าวมาให้ วันนี้น้องฝนให้ซาลาเปา ลุงเลยไม่ค่อยหิวหรอก'], ['นั่งตรงที่คนพลุกพล่าน', 'ได้เศษเงินบ่อยกว่า... เคล็ดลับวิชาชีพ อย่าบอกต่อ'], ['เมื่อก่อนลุงเคยมีร้านข้าวมันไก่นะ', 'น้ำจิ้มสูตรลับ คนต่อคิวยาวถึงหัวถนน!', 'วันนึงลุงจะกลับไปเปิดใหม่ แล้วเลี้ยงหลานฟรีเลย'], ['เมื่อเช้ามีคนเอาขยะมาทิ้งใส่ถ้วยลุง!', '...แต่อีกคนเอาขนมปังมาให้', 'โลกมันก็สมดุลดีนะหลาน'], ['กุญแจพวงนี้น่ะเหรอ', 'กุญแจร้านข้าวมันไก่เก่าของลุง', 'ไม่มีร้านให้ไขแล้ว แต่ลุงยังพกไว้... เผื่อฝันเป็นจริง']],
  keep_market: [['ตลาดเปิดตีสี่ ปิดสี่ทุ่มจ้า!', 'ซื้อจากผู้เล่นถูกกว่าร้าน NPC นะ ลองดูก่อน เจ๊ไม่หวง'], ['วางขายของได้นะ ตั้งราคาเองเลย', 'แต่อย่าตั้งแพงเกิน เดี๋ยวไม่มีคนซื้อ... เจ๊บอกด้วยความหวังดี'], ['ทุเรียนวันนี้หอมมาก', 'เจ๊แอบกินไปลูกนึงแล้ว 🤫', 'สองลูก... ก็ได้ สามลูก'], ['ไอ้เสือน้อยมันทำตัวเป็นนักเลง', 'สมัยเด็กมันร้องไห้เพราะไก่จิกยังมีเลย!', 'บอกมันว่าเจ๊เล่าให้ฟังนะ ฮ่าๆๆ']],
  keep_sweets: [['ป้าปั้นลูกชุบตั้งแต่ตีสี่', 'ลูกหนึ่งต้องปั้นให้เหมือนของจริง ไม่งั้นคนกินไม่ยิ้ม'], ['ตาเฉยมาซื้อลูกชุบทุกอาทิตย์', 'ไม่เคยพูดสักคำ แค่ชี้... แต่ป้ารู้ว่าแกเอาลูกสีแดงเสมอ'], ['หนูมะปรางเรียกลูกชุบว่าขนมกล้าหาญ', 'ป้าเลยแอบใส่เพิ่มให้ทุกครั้งแหละ'], ['เย็นๆ ป้าก็ปิดร้านกลับบ้านนะลูก', 'ขนมไทยต้องทำสดใหม่ คนทำก็ต้องนอนให้พอ']],
  keep_fishclub2: [['พี่เล็กเขาดูร้านใหญ่ที่ทะเลสาบ น้าดูสาขานี้', 'ราคารับซื้อเท่ากันเป๊ะ ไม่มีใครได้เปรียบใคร'], ['ตอนเด็กๆ แม่ยังเรียกเราสองคนผิดเลย', 'วิธีแยกง่ายๆ... คนที่หล่อกว่าคือน้า 😎'], ['บ่อนี้น้ำนิ่ง ปลากินเบ็ดดีตอนเช้ามืด', 'ตกได้แล้วเดินมาขายได้เลย ไม่ถึงสิบก้าว'], ['เบ็ดน้าก็มีขายนะ ดูในร้านได้เลย', 'เบ็ดดีขึ้น แถบเขียวก็กว้างขึ้น']],
  keep_bank: [['ฝากเงินได้ดอกเบี้ยทุกวันเกมนะคะ', 'นิดคำนวณในหัวให้ได้ทันทีเลยค่ะ'], ['ที่นี่มีตลาดการ์ดด้วยนะคะ', 'ซื้อตอนถูก ขายตอนแพง... พูดง่ายทำยากค่ะ 😅'], ['กู้เงินได้ค่ะ', 'แต่ระหว่างเป็นหนี้ รายได้ส่วนหนึ่งจะถูกหักไปใช้หนี้นะคะ'], ['นิดสอนทุกคนให้ออมเงิน...', 'แต่เงินเดือนนิดหมดตั้งแต่วันที่ห้า', 'ร้านน้องมุกขายของน่ารักเกินไปค่ะ ไม่ใช่ความผิดนิด!']],
  keep_restaurant: [['หิวไหมลูก วันนี้มีกะเพราไข่ดาว', 'ซื้อตุนใส่กระเป๋าไว้กินทีหลังก็ได้นะ'], ['ถ้าตัวละครอยากกินอะไร รีบมากินนะ', 'ความสุขเพิ่มเยอะเลย ป้าการันตี'], ['เชฟหมีน่ะเหรอ', 'ใส่พริกเยอะไม่ได้แปลว่าอร่อยนะ!', 'ต้มยำป้าใส่ใจ... เยอะกว่าพริก'], ['ทัพพีอันนี้ป้าใช้มาสามสิบปี', 'ตักข้าวให้คนทั้งเมือง', 'ตีมือเด็กที่แอบหยิบไข่เจียวด้วย ฮ่าๆ']],
  keep_toolshop: [['อัปเกรดอุปกรณ์อาชีพได้ที่นี่', 'อุปกรณ์ดีขึ้นขั้นนึง ทำงานแต่ละรอบก็ได้เงินเพิ่ม'], ['ร้านนี้ไม่ขายเบ็ดแล้วนะ', 'ไปซื้อกับน้าเล็กที่สมาคมประมง ...ฟังเรื่องปลาเท่าเรือด้วยล่ะ'], ['พี่เคาะประแจทุกอันก่อนขาย', 'เสียงดี แปลว่าเหล็กดี', 'คนผ่านไปมาคิดว่าพี่ตีกลองอยู่']],
  keep_school: [['เรียนจบ ม.6 ก่อน แล้วค่อยต่อปริญญาตรี', 'ทุกคาบที่เรียนได้ EXP อาชีพ เลเวลขึ้นไวกว่าทำงานอย่างเดียวอีกนะ'], ['นั่งโต๊ะเรียนครบหนึ่งชั่วโมงในเกม ได้หนึ่งคาบ', 'อย่าโดดเรียนล่ะ ครูเห็นนะ 👀'], ['สอบนายสิบก็ที่นี่', 'ส่วนใบขับขี่ ไปสอบที่โชว์รูมรถนะ'], ['ครูมีคำถาม! ปลาอะไรอยู่บนบก?', '...ปลาทู ในกระทะป้าแดงไง', 'ไม่ขำเหรอ ครูใช้มุกนี้มาสามสิบปีแล้ว'], ['ต้นกล้าลูกศิษย์ครูหลับในคาบทุกวัน', 'ครูไม่ปลุกหรอก', 'ครูแค่เขียนการบ้านเพิ่มไว้ข้างแก้มเขา ฮ่าๆ']],
  keep_police: [['มีอะไรให้ช่วยไหมคะ', 'ของหาย โดนขโมย มาแจ้งได้เลย ดาบจดให้'], ['อย่าพกเงินสดเยอะนะคะ', 'ฝากธนาคารไว้กับคุณนิด ปลอดภัยกว่า'], ['ผู้กองเอกน่ะเหรอ', 'ดุแต่หน้า ใจเป็นไอติมละลาย', 'ดาบรู้เพราะดาบจดจำนวนไอติมเขาไว้ทุกแท่ง 📒'], ['ดาบอยู่เวรมายี่สิบปี', 'คดีที่ยากที่สุดคือหาว่าใครแอบกินขนมในตู้เย็นสถานี', '...ยังปิดคดีไม่ได้ แต่สงสัยผู้กองเดช']],
  keep_barber: [['ทุกคนเริ่มด้วยผมสีน้ำตาลเหมือนกัน', 'มาย้อมสีใหม่ ให้ตัวเองดูโดดเด่นสิครับ'], ['สีที่เคยทำไปแล้ว เปลี่ยนกลับได้ฟรีนะครับ', 'สีผิวก็เลือกได้ฟรีที่นี่ด้วย'], ['ทำผมใหม่แล้วความสุขเพิ่มด้วยนะ', 'วิทยาศาสตร์ยืนยัน... มั้งครับ 😆'], ['น้องมุกร้านแฟชั่นชอบส่งลูกค้ามาที่นี่', 'เธอบอกว่า \'ชุดปังแล้ว ผมต้องปังด้วย\'', 'ผมเลยส่งกลับไปว่า \'ผมปังแล้ว ชุดต้องปังด้วย\' ...วนไปค่ะ เอ้ย ครับ']],
  keep_estate: [['หมู่บ้านเราพิเศษนะคะ บ้านที่เห็นคือบ้านของคนที่อยู่ในเกมตอนนี้', 'ใครออฟไลน์ บ้านก็หลบไปก่อน กลับมาเมื่อไหร่ก็มาตั้งใหม่ค่ะ'], ['บ้านทุกหลังมีสวนไว้ปลูกผักด้วยนะคะ', 'ต่อเติมชั้นสองชั้นสามได้ที่บันไดในบ้านค่ะ'], ['จิ๋มขายบ้านมาร้อยหลังแล้ว', 'ทุกหลังเป็นทำเลทองค่ะ!', '...ข้างวัดก็ทำเลทองนะคะ ลุงสัปเป็นเพื่อนบ้านที่เงียบที่สุดในเมือง']],
  keep_bakery: [['ผมเรียนอยู่มหาวิทยาลัยครับ ทำงานพิเศษตอนเย็น', 'มาเมืองนี้ใหม่ๆ ยังไม่ค่อยรู้จักใครเลย... เป็นเพื่อนกันได้ไหมครับ'], ['เช้าๆ แวะมานะครับ ขนมปังออกจากเตาใหม่ๆ', 'ผมตื่นตีห้ามานวดแป้ง ...ถ้าไม่หลับคาเตาอบก่อน'], ['ผอ.ประเสริฐถามผมว่า \'ปลาอะไรอยู่บนบก\'', 'ผมตอบไม่ได้ ท่านเลยหัวเราะคนเดียวห้านาที', 'ผมว่ามุกนั้นเก่ากว่าตึกมหาลัยอีกครับ']],
  keep_petshop1: [['น้องๆ ที่นี่ฉีดวัคซีนครบทุกตัวค่ะ', 'อยากได้ตัวไหน บอกได้เลยนะคะ'], ['สัตว์เลี้ยงเดินตามเราได้ทุกที่เลยค่ะ', 'แตะที่ตัวเขาดู จะกระโดดดีใจด้วยนะ'], ['น้องเทาตัวนี้บอกว่า... เหมียว', 'แปลว่า \'เธอน่ารักจัง\' ค่ะ มะลิแปลเอง 🐱'], ['พี่ภูผาร้านสาขาสองชอบบอกว่าหมาดีที่สุด', 'มะลิไม่เถียงค่ะ', '...แค่แมวดีกว่านิดนึง นิดเดียว เท่าโลก']],
  keep_petshop2: [['ผมเลี้ยงหมามาตั้งแต่เด็กครับ', 'เลยมาเปิดร้านนี้เลย'], ['ตัวหายากอย่างมังกรกับยูนิคอร์นก็มีนะครับ', 'ต้องเก็บเงินหน่อย แต่คุ้มครับ'], ['เจ้าทองตัวนี้ชอบนั่งบนไหล่ผม', 'มันคิดว่าตัวเองเป็นนกแก้ว... ผมไม่กล้าบอกความจริง'], ['น้องมะลิบอกว่าแมวดีกว่า', 'ผมไม่เถียงครับ', 'แค่ชวนเธอมาดูหมากระดิกหาง... เธอยิ้มทุกที 🐶']],
  keep_cstore4: [['ยายเปิดร้านนี้มาตั้งแต่หมู่บ้านเพิ่งสร้าง', 'เห็นเด็กๆ โตกันมาทุกคนเลย'], ['ผอมลงนะหลาน กินข้าวกินปลาบ้างสิ', 'ข้าวกล่องในตู้อร่อยนะ ยายชิมแล้ว... ชิมทุกกล่องเลย'], ['ไอ้เจมส์ข้างบ้านมาซื้อขนมทุกวัน', 'ยายแถมลูกอมให้ทุกที', 'แม่มันมาบ่นว่าฟันผุ ยายก็แถมลูกอมให้แม่มันด้วย ฮิๆ'], ['ตาเฉยมานั่งหน้าร้านยายทุกบ่าย', 'ไม่พูดสักคำ นั่งมองถนนเฉย ๆ', 'ยายก็เล่าเรื่องให้ฟังทุกวัน... คนฟังเก่งแบบนี้หายาก']],
  keep_plantshop: [['ต้นไม้ที่นี่ป้าดูแลเองทุกต้นเลยจ้ะ', 'อยากได้ร่มเงา พุ่มไม้ หรือดอกไม้ บอกป้าได้นะ'], ['ต้นนี้ชื่อน้องเขียว ต้นนั้นชื่อพี่ใบเตย', 'ป้าตั้งชื่อทุกต้น ขายไปแล้วป้ายังคิดถึงเลย', 'ถ้าซื้อไป ช่วยรดน้ำให้ป้าด้วยนะจ๊ะ 🌿'], ['อยากปลูกผักกินเอง ไปดูแปลงดินที่ร้านเฟอร์นิเจอร์นะ', 'ป้าเอาเมล็ดมาเองไม่ได้ แต่เอาใจช่วยจ้ะ 🌱']],
  keep_furnshop: [['ซื้อเฟอร์นิเจอร์แล้วส่งถึงบ้านเลยครับ', 'จัดวางเองได้ด้วยปุ่ม 🛋️ จัดบ้าน'], ['นอนเตียงดีๆ ตื่นมาความสุขเพิ่มนะครับ', 'ผมลองเองแล้ว... ตื่นสายด้วย'], ['ดินสอที่หูนี่ผมเหน็บมาสามปีแล้ว', 'วัดอะไรก็จดทันที', '...วัดคุณด้วยนะเมื่อกี้ สูงพอดีเตียงเดี่ยวครับ 📏'], ['ผมต่อโต๊ะตัวแรกตอนสิบขวบ', 'ขาไม่เท่ากันสักขา', 'แม่ยังใช้อยู่ทุกวัน... รองขาด้วยหนังสือสามเล่ม']],
  keep_cstore: [['ส-สวัสดีค่ะ... ฝนยังไม่ค่อยชินกับการทักลูกค้า', 'แต่พี่แนนบอกว่ายิ้มก็พอ... แบบนี้ได้ไหมคะ 😊'], ['เปิดยี่สิบสี่ชั่วโมงทุกวันค่ะ', 'น้ำ ขนม ข้าวกล่อง ยา มีครบ'], ['ซาลาเปาไส้ครีมเป็นของโปรดฝนค่ะ', 'ถ้าเหลือตอนเลิกงาน... ฝนจะช่วยกินเองค่ะ ไม่ให้เสียของ'], ['รับถุงไหมคะ... อ๋อ ไม่รับ', 'ช่วยโลกด้วย ดีมากเลยค่ะ 🌱']],
  keep_cstore3: [['รู้อะไรไหมคะ~', 'เมื่อคืนผู้กองเดชมาซื้อกาแฟห้าแก้ว!', 'แพรว่าคดีใหญ่แน่ๆ ...หรือไม่ก็หลับไม่ลง'], ['แพรอยู่กะดึกค่ะ ลูกค้าตอนตีสองแปลกๆ ทุกคน', 'เมื่อวานมีคนซื้อลูกโป่งกับไข่ต้ม', 'ลุงโป่งเองนั่นแหละค่ะ ฮ่าๆ'], ['ลอตเตอรี่งวดนี้มาแล้วค่ะ', 'แพรรู้สึกว่าเลขสวย... แพรรู้สึกแบบนี้ทุกงวด แต่ยังไม่เคยถูกค่ะ 😅']],
  cstore: [['เปิดยี่สิบสี่ชั่วโมงทุกวันค่ะ', 'น้ำ ขนม ข้าวกล่อง ยา มีครบ'], ['ดึกๆ หิวก็แวะมาได้นะคะ'], ['รับถุงไหมคะ... อ๋อ ไม่รับ ช่วยโลกด้วย ดีมากค่ะ 🌱']],
  keep_balloon: [['ลูกโป่งมีหลายสีนะหลาน', 'ถือเดินเล่นสวยๆ ลอยตามตัวไปทั้งเมือง 🎈'], ['รู้ไหมทำไมลุงชื่อลุงโป่ง', 'เพราะตอนเด็กลุงเป่าลูกโป่งจนแก้มโป่งค้าง', '...ล้อเล่น! พ่อแม่ตั้งให้ ปุ้ง!'], ['ลูกโป่งลูกแรกที่ลุงขายได้', 'คนซื้อคือน้องมะปราง', 'ทุกวันนี้หนูยังมาซื้อสีชมพูทุกเย็นเลย'], ['ลมแรงวันไหน ลุงต้องถือแน่นๆ', 'เคยเกือบลอยไปกับลูกโป่งแล้วนะ', 'ดีที่ป้าแดงคว้าขาลุงไว้ทัน ฮ่าๆ']],
  keep_fortune: [['แม่หมอเห็น... เห็นอะไรบางอย่างในตัวเธอ', 'เธอ... กำลังจะหิวในอีกสิบนาที', 'ไปกินข้าวร้านป้าแดงนะลูก ดวงบอก 🔮'], ['ไพ่ใบนี้คือพระจันทร์', 'แปลว่ามีเรื่องที่ยังไม่ชัดเจน', '...หรือแปลว่าแม่หมอลืมใส่แว่น อย่างใดอย่างหนึ่ง'], ['ทุกคนถามเรื่องความรัก', 'แม่หมอตอบได้หมด ยกเว้นเรื่องของแม่หมอเอง', 'ไพ่มันไม่ยอมบอก... ขี้อายเหมือนเจ้าของ']],
  keep_fashion: [['ลุคนี้... ขอมุกดูแป๊บ', 'สีเสื้อโอเค กางเกงพอได้', 'แต่ทั้งหมดรวมกัน... ปังค่ะ! ให้ 8 เต็ม 10 💅'], ['ชุดไทยทองคำราคาล้านนะคะ', 'แพงแต่ใส่แล้วทั้งเมืองหันมอง', 'มุกเคยลองใส่หน้ากระจก... แล้วถอดคืนก่อนเจ้านายมาค่ะ'], ['ช่างโอ๋ชอบบอกว่าผมสำคัญกว่าชุด', 'มุกบอกว่าชุดสำคัญกว่าผม', 'เถียงกันมาสองปี ลูกค้าได้ทั้งผมทั้งชุด... วินๆ']],
  keep_dealer: [['รุ่นนี้ขายดีที่สุดครับ!', '...รุ่นนั้นก็ขายดีที่สุด', 'ทุกรุ่นขายดีที่สุดครับ เพราะผมขายเอง 😎'], ['มีรถแล้วไปไหนก็ไว', 'ใบขับขี่สอบที่นี่ได้เลยครับ สอบครั้งเดียวใช้ได้ตลอดชีพ'], ['ช่างเปี๊ยกอู่ข้างๆ ชอบมาฟังเสียงเครื่องรถใหม่', 'แล้วหลับตายิ้ม', 'ผมว่าเขาอินกว่าลูกค้าอีกครับ']],
  keep_office: [['สวัสดีค่ะ ไทยเทคยินดีต้อนรับค่ะ', 'สมัครงานติดต่อคุณนภาฝ่ายบุคคลได้เลยค่ะ'], ['แพรวมาถึงออฟฟิศเจ็ดโมงทุกวันค่ะ', 'คุณนภามาเจ็ดโมงห้าสิบเก้า', 'แพรวไม่ได้นับนะคะ... แค่บังเอิญเห็นทุกวัน ✨'], ['พี่โจ้ฝ่ายเอกสารสั่งกาแฟวันละห้าแก้ว', 'แพรวเลยแอบเปลี่ยนแก้วสุดท้ายเป็นนมอุ่น', 'เขายังไม่รู้ตัวเลยค่ะ 🤫']],
  keep_rider: [['ศูนย์ไรเดอร์ สวัสดีครับ เปลี่ยน', 'อยากเป็นไรเดอร์ต้องมีใบขับขี่ คุยกับพี่ต่อได้เลยครับ เปลี่ยน'], ['ทำไมผมพูดเปลี่ยนทุกประโยค?', 'ใส่หูฟังวิทยุทั้งวันจนติดครับ เปลี่ยน', '...แม่ผมก็บ่น เปลี่ยน'], ['ฝนตกออเดอร์เข้าเยอะครับ', 'แต่ขับช้าๆ นะครับ ผมอยากได้ยินเสียงทุกคนกลับมาครบ เปลี่ยน... และจบ 🎧']],
  town: [['ได้ยินว่าเที่ยงคืนที่มุมทะเลสาบฝั่งตะวันออก มีอะไรแปลกๆ ว่ายวนอยู่', 'ใครจะไปรู้... อาจเป็นแค่ข่าวลือก็ได้'], ['เคยลองโยนเหรียญที่น้ำพุกลางเมืองไหม', 'เขาว่าน้ำพุทำนายดวงได้ บางทีก็คืนเงินให้ด้วยนะ'], ['มีคนบอกว่าเจอป้ายเล็กๆ ซ่อนอยู่ตามมุมเมืองที่ไม่ค่อยมีใครเดินไป', 'หลังตึกใหญ่ ริมขอบเมือง... ใครจะไปรู้มีกี่ป้าย'], ['ได้ยินว่ามีคนตกปลาทองคำได้ด้วยนะ', 'ฉันลองมาทั้งเดือนยังไม่เคยเห็นเลย'], ['เคยไปทะเลฝั่งตะวันออกหรือยัง', 'ตอนเย็นสวยมาก พี่โฟกัสไปนั่งรอถ่ายทุกวัน'], ['รู้ไหม ผู้กองเอกกินไอติมเดือนละสี่สิบกว่าแท่ง', 'ดาบสมศรีจดไว้หมดเลย 📒'], ['ต้มยำร้านไหนอร่อยกว่า ป้าแดงหรือเชฟหมี?', 'ทั้งเมืองเถียงกันมาสามปียังไม่จบ ลองไปชิมเองสิ'], ['ค่าไฟเดือนนี้แพงจัง', 'คงต้องเปิดแอร์น้อยลงหน่อย']],
};
let dlgQ = null;
function dlgFace(face, npc, px) {   // px: draw at this size (small list icons) instead of the dialog size
  const z = px || (innerWidth <= 600 ? 96 : 120);
  if (typeof face === 'string' && face.startsWith('pic:')) { const b = px || (innerWidth <= 600 ? 160 : 200); return `<i class="dlgPic dlgImg" style="width:${b}px;height:${b}px;background-image:url(assets/pics.webp?v=${PICS_V});${picPos(face.slice(4), b)}"></i>`; }
  if (typeof face === 'string' && face.startsWith('tc:')) { const [, k, m] = face.split(':'); return px ? dlgFace('pic:' + k, npc, px) : `<img class="dlgPic dlgTc" data-m="${m}" style="${tcFit(k)}" src="${tcSrc(k, m)}" alt="" draggable="false">`; }
  if (typeof face === 'string' && face.startsWith('an:') && ANI) { const [, k, m] = face.split(':'), b = px || (innerWidth <= 600 ? 190 : 240); return `<i class="dlgPic dlgAni" style="width:${b}px;height:${b}px;${aniBg(k, m, b)}"></i>`; }
  if (face && FACES?.faces?.[face] !== undefined) { const i = FACES.faces[face], n = Object.keys(FACES.faces).length; return `<i class="qface dlgPic" style="width:${z}px;height:${z}px;background-size:${n * z}px ${z}px;background-position:-${i * z}px 0"></i>`; }
  return npc ? `<canvas class="dlgPic dlgPix" data-dlg="${esc(npc)}" width="84" height="84"></canvas>` : '';
}
// opts: { name, face (painted face id), npc (staff id or player id for the pixel portrait), lines: [], choices: [{ label, fn, cls }] }
const MOOD = /^\[([nhsa])\]\s*/;
const unmood = t => String(t || '').replace(MOOD, '');
// 🎨 painted manhwa portraits, one picture per character (assets/pic_<key>.webp), found by the name before the brackets
const PICS = { 'พี่โจ้': 'joe', 'คุณเมย์': 'may', 'ป้าสมใจ': 'somjai', 'พี่ดำ': 'dam', 'ต้นกล้า': 'tonkla', 'น้องมะปราง': 'mprang', 'ป้านวล': 'nuan', 'ตาเฉย': 'choei', 'น้องเจมส์': 'james',
  'คุณนภา': 'napa', 'คุณแพรว': 'praew', 'คุณนิด': 'nid', 'ผอ.ประเสริฐ': 'prasert', 'คุณจิ๋ม': 'jim', 'คุณโอม': 'om', 'พี่ฟ้า': 'fah',
  'ผู้กองเอก': 'ek', 'ดาบหญิงสมศรี': 'somsri', 'ผู้กองเดช': 'det', 'หมอแพร': 'prae', 'หลวงพ่อเย็น': 'yen', 'พี่ตุ๋ย': 'tui', 'ลุงสัป': 'sap', 'แม่หมอจันทรา': 'chantra', 'พี่แนน': 'nan', 'น้องฝน': 'fon',
  'น้องภูมิ': 'poom', 'น้องแพร': 'praeshop', 'ยายบุญ': 'boon', 'เจ๊ศรี': 'sri', 'เสี่ยเสือ': 'suea', 'เฮียชัย': 'chai', 'น้องมุก': 'muk', 'ช่างโอ๋': 'oh', 'ป้าสายใจ': 'saijai', 'น้องเก่ง': 'keng',
  'ป้าแดง': 'daeng', 'ป้าละมุน': 'lamun', 'เชฟหมี': 'mee', 'พี่ต่อ': 'tor', 'พี่แบงค์': 'bank', 'พี่ด่วน': 'duan', 'พี่ข้าวหอม': 'khaohom', 'น้าเล็ก': 'lek', 'น้าน้อย': 'lek', 'พี่โฟกัส': 'focus', 'ลุงจุก': 'juk', 'ลุงชัย': 'umbrella',
  'น้องมะลิ': 'mali', 'พี่ภูผา': 'phupha', 'ลุงโป่ง': 'pong', 'ช่างเปี๊ยก': 'piak', 'คุณแพรว (นิติบุคคลคอนโด)': 'praewcondo', 'ลุงสมชาย': 'somchai', 'เจ๊แอน': 'ann', 'ช่างโต': 'to', 'ลุงทุ่ง': 'thung', 'อาจารย์ใหญ่สมศรี': 'deansomsri', 'โค้ชบิ๊ก': 'big',
  '👩‍⚕️ พยาบาลแก้ว': 'kaew', 'คุณเก่ง': 'kengoff', 'พี่บอย': 'boy', 'ตาผล': 'phon', 'ดาบชัย': 'chaicop', 'จ่าแดง': 'daengcop', 'จ่าต้น': 'toncop', 'พี่คลื่น': 'klun', 'น้องฝน (เด็กเสิร์ฟ)': 'fonserve', 'คนขายลอตเตอรี่': 'lotto', 'หมอผีสายดำ': 'shaman', '❓ ไม่ระบุชื่อ': 'hooded' };
const PICS_V = 37;
// 🧍 half-body pictures, 4 moods each, no frame (assets/tachie/<key>_<n|h|s|a>.webp, tools/build_tachie.py)
const TC_V = 29, TACHIE = new Set(['joe', 'may', 'somjai', 'dam', 'tonkla', 'mprang', 'nuan', 'choei', 'james', 'yen', 'tui', 'sap', 'piak', 'suea', 'det', 'focus', 'duan', 'napa', 'lek', 'chai',
  'prae', 'mee', 'tor', 'ek', 'ann', 'nan', 'juk', 'fah', 'to', 'pong', 'chantra', 'mali', 'phupha', 'daeng', 'oh', 'saijai', 'keng', 'somsri', 'prasert', 'fon', 'poom', 'praeshop', 'boon', 'sri',
  'jim', 'praew', 'praewcondo', 'muk', 'bank', 'om', 'nid', 'khaohom', 'umbrella', 'somchai', 'thung', 'deansomsri', 'big',
  'kaew', 'kengoff', 'boy', 'phon', 'chaicop', 'daengcop', 'fonserve', 'lotto', 'shaman', 'hooded', 'toncop', 'klun', 'lamun']);
// 📏 same head size for everyone (user 17 Dec): each picture is zoomed by its measured head width, the extra hides behind the box (1 = smallest crop)
const TC_FIT = {ann:1.13,bank:1.29,big:1.35,chai:1.47,chantra:1.12,choei:1.27,daeng:1.08,dam:1.32,deansomsri:1.14,det:1.41,duan:1.41,ek:1.53,fah:1.12,focus:1.4,fon:1.13,jim:1.15,juk:1.27,keng:1.15,khaohom:1.13,lek:1.44,mali:1.12,mee:1.41,muk:1.13,nan:1.26,napa:1.15,nid:1.12,nuan:1.14,om:1.33,phupha:1.31,piak:1.42,pong:1.34,poom:1.4,prae:1.16,praeshop:1.15,praew:1.15,praewcondo:1.18,prasert:1.2,saijai:1.13,sap:1.39,somchai:1.15,somsri:1.18,sri:1.02,suea:1.53,thung:1.38,to:1.33,tonkla:1.41,tor:1.38,tui:1.53,umbrella:1.21,yen:1.04,
  kaew:1.3,kengoff:1.4,boy:1.3,phon:1.25,chaicop:1.5,daengcop:1.45,fonserve:1.35,lotto:1.2,shaman:1.4,hooded:1.15,toncop:1.4,klun:1.45,lamun:1.13};
const tcFit = k => `--tcK:${TC_FIT[k] || 1}`;
const tcSrc = (k, m) => `assets/tachie/${k}_${m}.webp?v=${TC_V}`;
// a line's mood: its [n|h|s|a] tag, else a guess from the words (laugh → happy, shock → surprised)
const TC_H = /ฮ่า|555|หึๆ|เย้|ดีใจ|ขอบใจ|ขอบคุณ|ยินดี|แหม|ล้อเล่น|อิอิ|คิคิ|หุหุ|ไม่มีอยู่จริง|~|😄|😆|😂|😉|😊|😁|😳/;
const TC_S = /[!?]{2}|เอ๊ะ|ห๊ะ|หา[?!]|ตายแล้ว|อุ๊ย|ว้าย|จริงเหรอ|หืม|😱|😲/;
const TC_A = /หึ!|ชิ!|เฮ้อ|โธ่|โมโห|อย่ามา|ไม่ได้นะ|งอน|😠|😤|💢/;
const tcMood = l => (String(l).match(MOOD) || [])[1] || (TC_H.test(l) ? 'h' : TC_S.test(l) ? 's' : TC_A.test(l) ? 'a' : 'n');
const PICS_ORDER = ['joe', 'may', 'somjai', 'dam', 'tonkla', 'mprang', 'nuan', 'choei', 'james', 'napa', 'praew', 'nid', 'prasert', 'jim', 'om', 'fah', 'ek', 'somsri', 'det', 'prae', 'yen', 'tui', 'sap', 'chantra', 'nan', 'fon', 'poom', 'praeshop', 'boon', 'sri', 'suea', 'chai', 'muk', 'oh', 'saijai', 'keng', 'daeng', 'mee', 'tor', 'bank', 'duan', 'khaohom', 'lek', 'focus', 'juk', 'umbrella', 'mali', 'phupha', 'pong', 'piak', 'praewcondo', 'somchai', 'ann', 'to', 'thung', 'deansomsri', 'big',
  'kaew', 'kengoff', 'boy', 'phon', 'chaicop', 'daengcop', 'fonserve', 'lotto', 'shaman', 'hooded', 'toncop', 'klun', 'lamun'];
const PICS_COLS = 10, PICS_ROWS = 7;

const picPos = (k, b) => { const i = Math.max(0, PICS_ORDER.indexOf(k)); return `background-size:${PICS_COLS * b}px ${PICS_ROWS * b}px;background-position:-${(i % PICS_COLS) * b}px -${Math.floor(i / PICS_COLS) * b}px`; };
const picOf = name => PICS[String(name || '').trim()] || PICS[String(name || '').replace(/\s*\(.*$/, '').trim()];
// 🦹 a crook (red name): every townsperson talks down to them for the whole conversation
const SARC_OPEN = ['[a]อ้าว... โจรประจำเมืองมาแล้ว กระเป๋าตังค์ใครหายอีกล่ะวันนี้?', '[a]ยืนห่างๆ หน่อยนะ ไม่อยากให้มือไวมาแถวนี้', '[a]หน้าแบบนี้ทั้งเมืองจำได้หมดแล้วนะ คนชื่อแดง', '[a]มีธุระอะไร? เร็วๆ หน่อย ฉันต้องเฝ้ากระเป๋าตัวเอง'];
const SARC_TAIL = ['...ว่าแต่เอามือออกจากกระเป๋าฉันก่อนได้ไหม', '(พูดไปก็จับกระเป๋าแน่น)', '...ทำความดีบ้างเถอะนะ สถานีตำรวจมีงานให้ทำ', '(มองด้วยสายตาไม่ไว้ใจ)', '...แต่อย่าคิดว่าฉันลืมนะว่าเธอทำอะไรไว้'];
// 🎨 warm ink for every portrait: black lines → deep brown, bright skin/clothes → warm muted (CSS filter:url(#ltWarm))
function warmFilter() { if (document.getElementById('ltWarmSvg')) return; document.body.insertAdjacentHTML('beforeend', '<svg id="ltWarmSvg" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ltWarm" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".79 .02 0 0 .184  .01 .78 .01 0 .129  0 .02 .72 0 .098  0 0 0 1 0"/></filter></svg>'); }
function dialog(opts) {
  warmFilter();
  if (me?.crook && opts.lines?.length && !opts.hg) opts = { ...opts, lines: [SARC_OPEN[Math.random() * SARC_OPEN.length | 0], ...opts.lines.map(l => `${l} ${SARC_TAIL[Math.random() * SARC_TAIL.length | 0]}`)] };
  if (hgIn() && !opts.hg) return void setTimeout(() => dialog(opts), 4000);   // 🏚️ nothing pops up in the haunted house: it waits until you are out
  closePanel();
  if (!dlgQ && opts.name && !opts.hg) {
    const line = String(opts.lines?.[0] || '');
    FX.play('greet', /😢|เศร้า|เสียใจ/.test(line) ? 'sad' : /[?？]/.test(line) ? 'ask' : /[!😊🎉]/.test(line) ? 'happy' : '');
  }
  const pk = picOf(opts.name);
  if (pk && TACHIE.has(pk)) { const fs = (opts.lines || ['']).map(l => 'tc:' + pk + ':' + tcMood(l)); opts = { ...opts, face: fs[0], faces: fs, ani: null, lines: opts.lines && opts.lines.map(unmood) }; new Set(fs).forEach(f => { new Image().src = tcSrc(pk, f.slice(-1)); }); }   // half-body picture, mood per line (preloaded)
  else if (pk) opts = { ...opts, face: 'pic:' + pk, faces: null, ani: null, lines: opts.lines && opts.lines.map(unmood) };   // a painted picture replaces the anime / pixel face
  if (opts.lines && !pk) {   // lines may start with a mood: [n] normal [h] happy [s] surprised [a] angry — the anime portrait follows it
    const k = opts.ani || ANI_OF[opts.npc] || ANI_FACE[opts.face], moods = opts.lines.map(l => (String(l).match(MOOD) || [])[1]);
    opts = { ...opts, lines: opts.lines.map(unmood) };
    if (k && aniCell(k, 'n') !== undefined) { let cur = 'n'; opts.faces = moods.map(m => 'an:' + k + ':' + (cur = m || cur)); opts.face = opts.faces[0]; }
  }
  opts = eerDlg(opts);   // 🌙 eerie.js
  dlgQ = { ...opts, lines: opts.lines?.map(l => tr(l)), i: 0, shown: 0, t0: performance.now() };   // 🌐 English first, then typed out (the half-typed Thai was never recognised)
  dlgScene(opts.bg);
  let d = $('#dlg');
  if (!d) { d = document.createElement('div'); d.id = 'dlg'; document.body.appendChild(d); d.onclick = e => { if (e.target.closest('button')) return; dlgTap(); }; }
  d.innerHTML = `${opts.icon && !opts.face ? `<i class="dlgPic dlgIco">${esc(opts.icon)}</i>` : dlgFace(opts.face, opts.npc)}<div class="dlgBody"><b class="dlgName">${esc(opts.name)}</b><p class="dlgText"></p><div class="dlgCh"></div><i class="dlgNext">▼</i></div>${TTS_ON && FX.opts.voice ? '<button class="dlgTts" aria-label="ฟังเสียง"><img src="assets/hud/voice.webp?v=d1" alt=""></button>' : ''}<button class="dlgX">✕</button>`;
  d.querySelector('.dlgX').onclick = () => dialogClose();
  const tb = d.querySelector('.dlgTts'); if (tb) tb.onclick = e => { e.stopPropagation(); FX.play('click'); dlgSay(); };
  d.classList.remove('hasCh');
  d.classList.remove('hidden'); document.body.classList.add('dlgOn');
  const c = d.querySelector('[data-dlg]');
  if (c && !fmDlg(c)) whenChars(() => { const n = STAFF.find(x => x.id === c.dataset.dlg) || (c.dataset.dlg === 'misnpc' ? MISNPC : null) || P.get(+c.dataset.dlg) || fmFig(c.dataset.dlg); if (!n) return; const g = c.getContext('2d'); g.clearRect(0, 0, 84, 84); drawCharTo(g, n, 42, 150, 150 / CH_REF, 'front', 0); });
  dlgRender();
}
// 👽 the admin's secret room: the green alien admin (and pet) leaves the desk and walks up to you, then talks (client only)
const ADM_NPC = -777, admIn = () => { const o = P.get(myId); return !!o && areaOf(o.x, o.y)?.id === 'r_admin'; };
function adminScene(desk) {
  const a = { id: ADM_NPC, x: desk.x, y: desk.y, rx: desk.x, ry: desk.y, ox: 0, oy: 0, f: 6, bubble: '❗', bt: performance.now() + 1600, name: 'แอดมิน', lv: 99, dz: [], of: 'alien', pt: 'alienblob', pn: 'น้องเขียว', adm: 1 };
  P.set(ADM_NPC, a); const t0 = performance.now() + 1200;
  const walk = () => {
    const o = P.get(myId); if (P.get(ADM_NPC) !== a || !o) return;
    if (!admIn()) return void P.delete(ADM_NPC);
    const now = performance.now(); if (now < t0) return requestAnimationFrame(walk);
    const dx = o.x - a.x, dy = o.y - 1.1 - a.y, d = Math.hypot(dx, dy);
    if (d > .12 && now - t0 < 9000) { const st = Math.min(d, .055); a.x += dx / d * st; a.y += dy / d * st; a.f = Math.round((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4)) % 8; return requestAnimationFrame(walk); }
    a.f = 6; FX.play('chime');
    dialog({ name: '👽 แอดมิน', npc: String(ADM_NPC), lines: ['[h]ได้เจอตัวจริงกันสักทีนะ', 'รู้มั้ยว่าฉันลำบากแค่ไหนในการทำเกมนี้ขึ้นมาด้วยมือถือเครื่องเดียว', 'ห้องนี้ก็เป็นที่ลับของฉัน เก่งมากนะที่หาจนเจอ', '[h]ขอบคุณที่ร่วมเติบโตไปกับเกมฉันนะ', '[h]เล่นให้สนุกให้ความทุกข์ในการทำเกมเป็นของฉันพอ55555'] });
  };
  requestAnimationFrame(walk);
}
// 🔀 a mission twist: the choice box (again if it got hidden: a stuck dlgQ blocked it forever, the mission stood still)
function twistDlg(icon, text, ch) { if (dlgQ?.npc === 'mistw' && !$('#dlg')?.classList.contains('hidden')) return; dialog({ name: 'เหตุการณ์ไม่คาดคิด!', icon, npc: 'mistw', lines: [text], choices: ch.map((label, i) => ({ label, fn: () => { dialogClose(); send({ t: 'mission', op: 'twist', i }); } })) }); setTimeout(() => { if (dlgQ?.npc === 'mistw') dialogClose(); }, 30500); }   // the server lets it pass after 30 s
// 🖼️ a scene picture behind the dialog (townsfolk stories: step `bg` → /assets/ms/<bg>.webp)
function dlgScene(k) {
  let e = $('#dlgScene');
  if (!k) return void e?.classList.add('hidden');
  if (!e) { e = document.createElement('img'); e.id = 'dlgScene'; e.alt = ''; document.body.appendChild(e); e.onclick = () => dlgTap(); }
  e.src = `/assets/ms/${k}.webp`; e.classList.remove('hidden');
}
function dialogClose() { ttsAu?.pause(); dlgScene(null); dlgQ = null; $('#dlg')?.classList.add('hidden'); document.body.classList.remove('dlgOn'); }
// tap anywhere outside the talk box = leave the conversation (long choice lists hid the ✕); that tap does nothing else
addEventListener('pointerdown', e => { const d = $('#dlg'); if (!dlgQ || !d || d.classList.contains('hidden') || e.target.closest?.('#dlg,#reqs,#toast,#toasts')) return; e.preventDefault(); e.stopPropagation(); const mq = dlgQ.npc === 'misnpc' && dlgQ.choices; dialogClose(); if (mq) send({ t: 'mission', op: 'unask' }); }, true);   // closed a mission question without answering: the person asks again in a moment
function dlgRender() {
  const d = $('#dlg'); if (!d || !dlgQ) return;
  const line = dlgQ.lines[dlgQ.i] || '', last = dlgQ.i >= dlgQ.lines.length - 1, done = dlgQ.shown >= line.length;
  if (TTS_ON && FX.opts.voice && FX.opts.sfx && dlgQ.said !== dlgQ.i && line.trim()) { dlgQ.said = dlgQ.i; dlgSay(1); }   // 🔊 each new line speaks by itself (⚙️ can turn it off)
  const fc = dlgQ.faces?.[dlgQ.i];   // a different expression for this line
  if (fc && fc !== dlgQ.curFace) { dlgQ.curFace = fc; const old = d.querySelector('.dlgPic'); if (old?.classList.contains('dlgTc') && fc.startsWith('tc:')) { const [, k, m] = fc.split(':'); old.src = tcSrc(k, m); old.dataset.m = m; old.style.animation = 'none'; void old.offsetWidth; old.style.animation = ''; } else if (old) old.outerHTML = dlgFace(fc); }
  d.querySelector('.dlgText').textContent = eerDlgText(line.slice(0, Math.floor(dlgQ.shown)));
  const next = d.querySelector('.dlgNext');
  next.textContent = window.LT_LANG === 'en' ? 'Next ▼' : 'ต่อ ▼';
  next.style.display = done && (!last || !dlgQ.choices?.length) ? '' : 'none';
  const ch = d.querySelector('.dlgCh');
  if (dlgQ.choices?.length && (dlgQ.instant || done && last) && !ch.dataset.on) {   // 22 Dec: the answers come by themselves, under the words they belong to (the question used to vanish; one tap more at every desk). instant = from the first line
    ch.dataset.on = 1; d.classList.add('hasCh'); dlgQ.chAt ??= performance.now();   // old iPhones have no :has(): the class makes the room
    const list = dlgQ.choices; setTimeout(() => d.style.setProperty('--dlgH', d.offsetHeight + 'px'));   // the portrait takes the room that is left
    ch.innerHTML = list.map((c, k) => `<button data-k="${k}" class="${c.cls || ''}">${esc(c.label)}</button>`).join('');
    const current = dlgQ;
    ch.querySelectorAll('button').forEach(b => {
      const choice = list[+b.dataset.k];
      b.onclick = e => {
        e.stopPropagation();
        if (dlgQ !== current || performance.now() - current.chAt < 250) return;   // a double tap on the words must not pick an answer
        if (!choice.fn || choice.fn === dialogClose) dialogClose();
        else choice.fn();
        FX.play('click');
      };
      // Touch browsers may cancel a click if the scrollable choice list moves slightly (🐞 bug report 19 Dec: quest answers 'hard to tap' → every choice, not only bye).
      {
        let start;
        b.ontouchstart = e => { start = e.touches.length === 1 ? e.touches[0] : null; };
        b.ontouchcancel = () => { start = null; };
        b.ontouchend = e => {
          const s = start, t = e.changedTouches[0]; start = null;
          if (s && t && s.identifier === t.identifier && Math.hypot(t.clientX - s.clientX, t.clientY - s.clientY) < 9 && dlgQ === current && e.cancelable) {
            e.preventDefault(); e.stopPropagation(); b.click();
          }
        };
      }
    });
  }
}
function dlgTick() {   // called every frame: types the current line out
  if (!dlgQ) return;
  $('#dlg')?.querySelectorAll('.dlgCh button[data-k]').forEach(b => {   // live labels (a countdown): tick() gives the text, or null when it is over
    const c = dlgQ.choices?.[+b.dataset.k]; if (!c?.tick) return;
    const l = c.tick();
    if (l == null) { dlgQ.choices[+b.dataset.k] = c.next; const ch = b.parentNode; delete ch.dataset.on; dlgRender(); }
    else if (b.textContent !== l) b.textContent = l;
  });
  const line = dlgQ.lines[dlgQ.i] || '';
  if (dlgQ.shown < line.length) { dlgQ.shown = Math.min(line.length, dlgQ.shown + 0.9); dlgRender(); }
}
function dlgTap(key) {   // key: E / Space on a computer → at a desk it presses the big button
  if (!dlgQ) return;
  if (key && dlgQ.main && performance.now() - dlgQ.chAt > 250) return $('#dlg .dlgCh .big')?.click();
  const line = dlgQ.lines[dlgQ.i] || '';
  if (dlgQ.shown < line.length) { dlgQ.shown = line.length; return dlgRender(); }
  if (dlgQ.i < dlgQ.lines.length - 1) { dlgQ.i++; dlgQ.shown = 0; FX.play('click'); dlgRender(); }
  else if (!dlgQ.choices?.length) dialogClose();
}
// talking to a shop or job NPC: greeting, then choose: use the place / chat more / bye. Quick repeat visits skip the chat.
const talkedAt = {};
// 💁 พี่ฟ้า, the town guide: what to do next, how things work, and a walk-you-there arrow
const GUIDE_NEW = 'สงสัยอะไร ถามพี่ได้นะ';   // while the first goals are still open
const GUIDE_HI = ['สวัสดีจ้า! มาใหม่ใช่ไหม ถามพี่ฟ้าได้ทุกเรื่อง ...ยกเว้นเรื่องแฟน อันนั้นพี่ก็ยังไม่มี', 'งงตรงไหน ถามพี่ฟ้าได้นะ ☀️', 'อยากรู้วิธีหาเงิน หางาน หรือที่เที่ยว ถามพี่ได้เลย พี่ตอบช้าแต่ตอบแน่!'];
const GUIDE_TOPICS = [
  ['💰 หาเงินยังไงดี', ['เริ่มง่ายสุดคือตกปลาจ้า ซื้อเบ็ด 150 LC ที่สมาคมประมงกับน้าเล็ก แล้วไปตกที่ท่าน้ำ', 'ได้ปลาแล้วเอาไปขายที่สมาคมประมง ปลาหายากราคาดีมาก', 'มีเงิน 300 LC ก็ซื้ออุปกรณ์อาชีพที่ร้านช่างเปี๊ยก แล้วสมัครงานได้เลย ทำภารกิจได้เงินไวกว่าตกปลาอีก']],
  ['💼 มีอาชีพอะไรบ้าง', ['มีกว่า 20 อาชีพเลยจ้า ตำรวจ หมอ เชฟ ช่างภาพ นักสืบ ไรเดอร์...', 'ใช้อุปกรณ์แค่ชิ้นเดียว 300 LC ซื้อที่ร้านช่างเปี๊ยก แล้วคุยกับเจ้าหน้าที่ของที่ทำงานนั้นได้เลย', 'เปลี่ยนงานบ่อยๆ ต้องรอคูลดาวน์นะ เลือกให้ดีล่ะ']],
  ['⚡ พลังงาน / เลือด', ['ทำงาน ทำเควส ตกปลา ล้วนใช้พลังงาน ⚡ ถ้าหมดจะทำอะไรไม่ได้', 'นอนพักที่บ้านหรือนั่งม้านั่งก็ได้พลังคืน', 'ที่ฟื้นไวสุดคือสวนสนุก! เล่นเครื่องเล่นแล้วได้พลังงานและเลือดทุกวินาที']],
  ['🎡 ที่เที่ยว / เดินทาง', ['สวนสนุกอยู่สุดถนนเส้นหลักด้านใต้ หมู่บ้านจัดสรรอยู่สุดถนนด้านเหนือ', 'ขี้เกียจเดิน? โทรเรียกแท็กซี่ 888-888 หรือกดแอพแท็กซี่ในมือถือ ไปส่งถึงหน้าประตู', 'มีเงินแล้วซื้อมอไซค์หรือรถที่โชว์รูมรถ ให้เพื่อนซ้อนท้ายได้ด้วยนะ']],
  ['📱 มือถือทำอะไรได้', ['มือถือมีทุกอย่าง: โทรหาเพื่อน แชท สั่งอาหาร ซื้อการ์ดบริษัท จ่ายบิล ดูเควส', 'ขอเบอร์เพื่อนได้โดยแตะที่ตัวเพื่อนแล้วกด "ขอเบอร์"', 'เควสประจำวันทำครบได้รางวัลด้วยนะ ดูได้มุมซ้ายบน']],
];
const GUIDE_GO = [['🎣 น้าเล็ก (ซื้อเบ็ด)', 'staff_fishing'], ['🎓 มหาวิทยาลัย', 'door_school'], ['🍜 ร้านอาหาร', 'door_restaurant'], ['🏦 ธนาคาร', 'door_bank'], ['🚗 โชว์รูมรถ', 'door_dealer'], ['🎡 สวนสนุก', 'ride_carousel'], ['⚽ สนามฟุตบอล', 'seat_fb8_0']];
// 🧓 ลุงสมชาย (server/stories_desk5.js): woke after 30 years, a folded paper in his pocket
const SOM_HI = ['มือถือสมัยนี้ไม่มีปุ่มเลยนะ ลุงกดไม่ถูก 😅', 'ข้าวต้มโรงพยาบาลอร่อยกว่าน้ำเกลือเยอะเลย', 'ลุงยังเก็บกระดาษพับไว้ในกระเป๋านะ รอเจ้าของมาเอาคืน'];
// 🌙 who is asleep: a counter in the open goes home with its shop; indoors the people go through the door in the back wall (jobstaff.js npcStep).
// (newcomers on their first day are still served; a mission you already have can still be handed in)
const shutOf = s => { if (!s || me?.np) return ''; const r = roomOf(s.x, s.y); if (r && s.type !== 'staff') return ''; const k = s.type === 'staff' ? G.deskOf?.[s.career] || r?.rk : s.type; return k && k !== 'door' && !isOpen(k) ? k : ''; };   // -> its hours' key
const somOff = n => { if (n.som) return !FOLKS?.some(f => f.id === 'somchai'); const s = STN(n.st), r = n.keeper && s && roomOf(s.x, s.y), o = r && G.hours[r.rk]; return r ? !me?.np && !isOpen(o && o[1] - o[0] < 24 ? r.rk : 'desk') : !!shutOf(s); };
NPC_FACE.somchai = 'pic:somchai';
function somTalk(n) {
  const fd = staffFolk(n); if (fd) send({ t: 'folktalk', fid: fd.id });
  dialog({ name: n.name, face: NPC_FACE[n.id], npc: n.id, instant: true, lines: [SOM_HI[Math.floor(Math.random() * SOM_HI.length)]], choices: [...(fd ? staffFolkChoices(n, fd) : []), { label: '👋 ไว้คุยกันใหม่นะลุง', fn: dialogClose, cls: 'primary' }] });
}
function guideTalk(n) {
  const base = { name: n.name, npc: n.id };
  const fd = staffFolk(n), sf = fd ? staffFolkChoices(n, fd) : []; if (fd) send({ t: 'folktalk', fid: fd.id });   // 💞 พี่ฟ้า can be befriended too
  const back = { label: '↩️ กลับ', fn: () => menu(['มีอะไรอยากถามอีกไหมจ๊ะ']) };
  const menu = lines => dialog({ ...base, lines, instant: true, main: 1, choices: [
    { label: '🧭 พาไปที่...', cls: 'big primary', fn: () => dialog({ ...base, instant: true, lines: ['อยากไปไหนจ๊ะ เดี๋ยวพี่ชี้ทางให้ เดินตามลูกศรสีเหลืองไปได้เลย'], choices: [...GUIDE_GO.map(([l, k]) => ({ label: l, fn: () => { dialogClose(); setGuide(k); } })), back] }) },
    ...goalsOf(sf).map(g => ({ ...g, cls: 'goal' })), { label: '📔 ในเมืองมีอะไรเล่นบ้าง', fn: () => { dialogClose(); FN.openTour(); } }, { label: '🎬 สอนเล่นหน่อย', fn: () => { dialogClose(); nsHow(true); } }, ...GUIDE_TOPICS.map(([l, ls]) => ({ label: l, fn: () => menu(ls) })),
    ...(chatOf(sf).length ? [{ label: '💞 คุยเล่นกับพี่ฟ้า', fn: () => dialog({ ...base, instant: true, lines: [GUIDE_HI[Math.floor(Math.random() * GUIDE_HI.length)]], choices: [...chatOf(sf), back] }) }] : []),
    { label: '👋 ขอบคุณนะ', fn: dialogClose }] });
  const tip = !me.vehicles?.length && (me.money || 0) < 2000 ? 'ยังไม่มีเงินใช่ไหม ลองไปตกปลาก่อนเลย พี่พาไปหาน้าเล็กได้นะ' : me.career === 'none' ? 'ยังไม่มีงานทำเหรอ ลองดูว่ามีอาชีพอะไรบ้างสิ' : 'วันนี้อยากรู้อะไรจ๊ะ';
  menu([`สวัสดีจ้า ${me.name || ''}! พี่ฟ้าประจำจุดแนะนำเมืองจ้า`, tip]);
}
// job missions: seconds until the next one can be taken, and a heads-up when it is ready
const misWait = () => Math.max(0, Math.ceil(((me?.misAt || 0) - (Date.now() + clockOff)) / 1000));
let misReadyT = 0;
function misReadyWatch() {
  clearTimeout(misReadyT); const w = misWait(); if (!w || me.mis) return;
  misReadyT = setTimeout(() => { if (me && !me.mis && !misWait()) { FX.play('chime'); toast('มีภารกิจใหม่แล้ว! ไปรับได้ที่ NPC อาชีพของคุณ', '📋'); } }, w * 1000 + 300);
}
const MAYOR_HI = ['สวัสดีท่านนายก! 🙇', 'ท่านนายกมาแล้ว! ยินดีต้อนรับ 🏛️', 'ขอบคุณที่ดูแลเมืองนะท่านนายก 🙏', 'ท่านนายกแวะมาเยี่ยม ดีใจจัง ✨'];
// 💁 a desk: ONE big button for what the place is for, the goals waiting here beside it, everything else under 💬 (it was 9–10 equal buttons, 2–3 taps deep)
const goalsOf = L => L.filter(c => c.hot), chatOf = L => L.filter(c => !c.hot);
function deskMenu(base, lines, main, goals, chat, talk) {   // chat: the quiet choices · talk() → a few lines of small talk
  const top = () => dialog({ ...base, instant: true, main: 1, lines, choices: [{ ...main, cls: `big ${main.cls || 'primary'}` }, ...goals.map(g => ({ ...g, cls: g.cls === 'good' ? 'goal' : g.cls })), ...(chat.length || talk ? [{ label: '💬 คุย / อื่นๆ', fn: sub }] : []), { label: '👋 ลาก่อน', fn: dialogClose }] });
  const sub = () => dialog({ ...base, instant: true, lines: talk ? talk() : lines, choices: [...chat, ...(talk ? [{ label: '💬 คุยต่อ', fn: sub }] : []), { label: '↩️ กลับ', fn: top }] });
  top();
}
function talkTo(n, st, tapped) {   // tapped: a tap on the person (the big button skips the talk when you were just here)
  if (obOn()) send({ t: 'ob.talk', st });   // 🎓 onboarding goal 1 (the server checks you stand at the desk)
  if (me?.nb?.v === 2) send({ t: 'nbev', k: 'talk' });
  const now = performance.now(), quick = !tapped && now - (talkedAt[n.id] || -1e9) < 90000; talkedAt[n.id] = now;
  const openIt = () => { dialogClose(); openPanel({ kind: STN(st)?.type || 'staff', st }); };
  if (coachOn() && n.keeper) return openIt();   // 🧭 the starter coach goes straight to the shop
  const fd = staffFolk(n), sf = fd ? staffFolkChoices(n, fd) : [], mine = !n.keeper && !!n.career && me.career === n.career, misOk = !n.keeper && MIS_CAREERS.includes(n.career) && job(n.career);
  const shop = n.keeper || mine || n.career === 'fishing', hot = goalsOf(sf);
  const kl = n.career === 'bartender' && klunHere();   // 🌊 you followed the stranger in
  if (!kl && quick && shop && !sf.some(c => c.ready) && !misOk && !(n.career === 'rancher' && brReady())) return openIt();   // back within 90 s with nothing to hand over: straight to the counter (mission givers always ask, so 📋 รับภารกิจ shows again right after a mission). Never at the desk of a job that isn't yours: that showed only the application form, and the quest waiting there was gone (bug 23 Dec)
  if (fd) send({ t: 'folktalk', fid: fd.id });   // 💞 staff and shopkeepers can be befriended too
  const key = TALK[n.id] ? n.id : n.id.startsWith('keep_cstore') ? 'cstore' : n.id, topics = TALK[key] || TALK.town;
  const base = { name: n.name, face: NPC_FACE[n.id], npc: n.id }, talk = () => [...topics[Math.floor(Math.random() * topics.length)]];
  const shd = n.career === 'detective' ? [me.sh ? { label: '🔐 เปิดจดหมายจากเงา', fn: () => { dialogClose(); openPanel({ kind: 'shadow' }); }, cls: 'good' } : { label: `🔐 จดหมายจากเงา (⚡6)${(me.shNext || 0) > Date.now() + clockOff ? ' · ยังไม่มา' : ''}`, fn: () => { dialogClose(); send({ t: 'shadow', op: 'start' }); } }] : [];
  const det = n.career === 'detective' && job('detective') ? [me.case ? { label: '🗂️ กระดานสืบสวน', fn: () => { dialogClose(); openPanel({ kind: 'detcase' }); }, cls: 'good' } : { label: '🕵️ รับคดี "ใครคือคนร้าย?" (⚡8)', fn: () => { dialogClose(); send({ t: 'det', op: 'start' }); }, cls: 'good' }] : [];
  const start = mode => () => { dialogClose(); send({ t: 'mission', op: 'start', car: n.career, st, ...(mode ? { mode } : {}) }); };
  const take = me.career === n.career ? { label: '📋 เลือกภารกิจ', fn: openIt } : { label: '📋 รับภารกิจ (⚡5)', fn: start() }, rk = me.rank;
  const exam = misOk && !me.mis && rk?.exam && rk.next ? [{ label: `🎖️ สอบเลื่อนขั้นเป็น${rk.next.t} (⚡5)`, fn: start('exam'), cls: 'good' }] : [];
  const arc = misOk && !me.mis && (me.arcEp || 0) < 3 && misWait() <= 0 ? [{ label: `📖 เนื้อเรื่องอาชีพ ตอนที่ ${(me.arcEp || 0) + 1} (⚡5)`, fn: start('arc'), cls: 'good' }] : [];
  const desk = { label: n.keeper ? '🛒 ดูร้าน / ใช้บริการ' : n.career === 'fishing' ? '🎣 ดูเบ็ด' : me.career === n.career ? '📋 ดูงาน' : '📝 สมัครงาน', fn: openIt };
  const wait = { label: `⏳ งานใหม่ในอีก ${misWait()} วินาที`, tick: () => misWait() > 0 ? `⏳ งานใหม่ในอีก ${misWait()} วินาที` : null, next: { ...take, cls: 'primary' }, fn: () => toast(`ยังไม่มีงานใหม่ รออีก ${misWait()} วินาที (จะแจ้งเตือนเมื่อพร้อม)`, '⏳', false) };
  let main = desk, goals = [];
  const shift = misOk && !me.mis && sftGo(n.career);   // 🕒 a work shift comes first, the walking missions stay beside it
  if (misOk) { main = me.mis ? { label: '📋 ภารกิจที่ทำอยู่', fn: () => { dialogClose(); openPanel({ kind: 'career' }); } } : misWait() > 0 ? desk : take; goals = [...(me.mis ? [] : ownGo(n.career)), ...(main === desk ? [] : [desk]), ...(!me.mis && misWait() > 0 ? [wait] : []), ...exam, ...arc]; if (shift) { goals = [...(main === take ? [take] : []), ...goals]; if (main === desk) goals.push(desk); main = shift; } }   // 🧹 the job's own game is there while the next mission is on its way
  else if (!shop && me.career !== 'none' && hot.length) { main = { ...hot.shift(), cls: 'primary' }; goals = [desk]; }   // 📖 you have a job already: your quest here is the big button, not the application
  if (n.career === 'rancher') { const br = brTalk(); if (brReady()) { goals.unshift(main); main = br; } else goals.unshift(br); }   // 🥚 the nest at the ranch
  if (n.career === 'fishing' && nbDay1() && !me.rod && !(me.rods || []).length) main = { label: `🎣 ซื้อเบ็ดแรก ${money(G.rods?.bamboo?.price || 150)}`, fn: () => { dialogClose(); send({ t: 'act', st, a: 'rod', rod: 'bamboo' }); } };   // 🌱 a newcomer's first rod: one tap
  const quit = mine ? [{ label: '📦 ลาออก', fn: () => { dialogClose(); resignAsk(); }, cls: 'warn' }] : [];
  if (kl) return dialog({ ...base, lines: [KLUN_OWNER], choices: [{ label: '🍸 ' + desk.label.replace(/^\S+ /, ''), fn: openIt }, { label: '👋 ลาก่อน', fn: dialogClose }] });
  const hi = String((n.lineRaw ? n.lineRaw(me) : n.line ? n.line(me) : '') || '').trim() || 'สวัสดี';   // never crash on a missing line
  deskMenu(base, [hi], main, [...hot, ...goals, ...(mine ? [...det, ...shd] : [])], [...chatOf(sf), ...(mine ? [] : [...det, ...shd]), ...quit], talk);
}
// 💘 dating a townsperson (server: folkLove): confess at lv 4+, one date a day, break up any time
let LOVEV = { id: '', dated: 0 };
const loveOkC = fd => !['mprang', 'james', 'd_templeboy', 'd_monk'].includes(fd.id);   // same as the server's loveOk
function loveChoices(o, fd) {
  if (!fd) return [];
  if (LOVEV.id === fd.id) return [
    { label: LOVEV.dated ? '💕 เดทแล้ววันนี้' : '💘 ไปเดทกัน', cls: LOVEV.dated ? '' : 'primary', fn: () => { dialogClose(); if (!LOVEV.dated) send({ t: 'folklove', op: 'date', fid: fd.id }); } }, ...fmAsk(o, fd),
    { label: me.fam?.since ? '💔 หย่า' : '💔 เลิกกัน', fn: () => { dialogClose(); if (confirm(`เลิกกับ${msNm(fd.id) || fd.name}?\n${me.fam?.since ? 'แหวนไม่คืน ลูกอยู่กับคุณ แต่งใหม่ได้หลังครบ 7 วัน' : 'ความสนิทยังอยู่ แต่ความสุขลดนิดหน่อย'}`)) send({ t: 'folklove', op: 'end', fid: fd.id }); } }];
  if (!LOVEV.id && fd.lv >= 4 && loveOkC(fd)) return [{ label: '💘 สารภาพรัก', cls: 'good', fn: () => { dialogClose(); if (confirm(`สารภาพรักกับ${msNm(fd.id) || fd.name} จริงไหม?\nถ้าเขาตอบตกลงจะเป็นแฟนกัน (มีแฟนได้ทีละคน)`)) send({ t: 'folklove', op: 'ask', fid: fd.id }); } }];   // ask first: an accidental tap made unwanted couples
  return [];
}
const LOVE_DATES = [['☕ คาเฟ่ริมทะเลสาบ', 'นั่งจิบกาแฟดูพระอาทิตย์ตก ลมเย็นสบาย'], ['🎡 สวนสนุก', 'ขึ้นชิงช้าสวรรค์ด้วยกัน มองเห็นทั้งเมืองจากข้างบน'], ['🍜 ร้านอาหาร', 'แบ่งกันกินคนละคำ ป้าแดงแอบยิ้มให้'], ['🌙 ริมน้ำตอนกลางคืน', 'นอนดูดาวด้วยกัน ไม่ต้องพูดอะไรก็สบายใจ'], ['🎤 คาราโอเกะ', 'ร้องเพลงคู่กันเสียงเพี้ยนทั้งคู่ แต่หัวเราะไม่หยุด']];
function loveScene(m) {
  const id = m.fid, nm = msNm(id);
  if (m.op === 'ask') { FX.play('affection'); msShow({ title: `💘 สารภาพรักกับ${nm}`, side: 1, lines: [{ x: 'หัวใจเต้นแรง... มือเย็นเฉียบ' }, { x: 'สิ่งที่อยากพูดมานาน... ในที่สุดก็พูดออกไป' }, { s: id, x: '...' }, { s: id, x: 'จริงเหรอ... ฉันก็แอบคิดแบบเดียวกันมานานแล้ว' }, { s: id, x: 'งั้น... เราลองคบกันดูนะ {n} 💕' }, { x: `💘 คุณกับ${nm}เป็นแฟนกันแล้ว! คุยกันทุกวันแล้วชวนไปเดทได้วันละครั้ง` }] }); }
  else if (m.op === 'date') { const [where, what] = LOVE_DATES[Math.floor(Math.random() * LOVE_DATES.length)]; FX.play('chime'); msShow({ title: `💕 เดทกับ${nm} · ${where}`, side: 1, lines: [{ x: what }, { s: id, x: 'วันนี้มีความสุขจัง ขอบคุณที่ชวนออกมานะ' }, { x: '😊 ความสุข +12 · 💞 สนิทกันมากขึ้น' }] }); }
}
