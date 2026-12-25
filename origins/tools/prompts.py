#!/usr/bin/env python3
"""Every picture prompt of LifeTown Origins, phase 1. Words live here only.
Run: python3 origins/tools/prompts.py -> origins/docs/PICTURES.md + origins/docs/prompts/data.js (page: prompts/index.html)"""
import json, os
D = os.path.join(os.path.dirname(__file__), '..', 'docs')
INK = '''STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. {who}Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.'''
CHIBI = 'Chibi proportions: head about 40% of the height, short body, big hands and feet. '
GRID = '''LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.'''
REF = 'I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).'
EMPTY = 'HANDS: always EMPTY. Do not draw any weapon, tool or item. When a pose says "grip", the fist is closed around an invisible handle; the game puts the weapon there later. Keep that fist clearly visible, never hidden behind the body.'

HERO = {'ชาย': 'a young Thai village adventurer, a cheerful brave young man: spiky dark brown hair, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals',
        'หญิง': 'a young Thai village adventurer, a cheerful brave young woman: long dark brown hair in a high ponytail, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals'}
CAT = {'ส้ม': 'a small chubby orange tabby cat with white belly, white muzzle and white paws, dark orange stripes, big round dark eyes, pink inner ears, a long thick striped tail with a white tip, red collar with a round golden bell',
       'วิเชียรมาศ': 'a small chubby Siamese cat with cream fur, dark brown face mask, ears, paws and tail, big round bright blue eyes, a long thick dark brown tail, red collar with a round golden bell',
       'ดำ': 'a small chubby black cat with blue-grey highlights so its shape stays readable, big round yellow eyes, pink inner ears, a long thick black tail, red collar with a round golden bell'}
DOG = {'หลังอาน': 'a small sturdy red-brown Thai Ridgeback puppy with a darker ridge of fur along its back, black muzzle, pointed upright ears, big round dark eyes, a curved sickle tail, blue collar with a round golden bell',
       'บางแก้ว': 'a small fluffy Bangkaew puppy, white with large brown patches, thick mane around the neck, small pointed ears, big round dark eyes, a bushy plumed tail, blue collar with a round golden bell',
       'ด่าง': 'a small white puppy with black spots and one black ear, floppy ears, big round dark eyes, a thin lively tail, blue collar with a round golden bell'}
S = []
def add(id, group, th, who, rows, extra='', note='', var=None, first=0): S.append(dict(id=id, group=group, th=th, who=who, rows=rows, extra=extra, note=note, var=var, first=first))

# --- hero
add('hero_1_idle', 'hero', 'ยืนและเดิน', HERO, [
 ('ยืนหายใจ', 'Idle breathing: chest down, chest rising, chest up, chest falling; the headband tails sway a little more each frame.'),
 ('กระพริบตา', 'Idle blink, the body does not move at all: eyes open, eyes half closed, eyes fully closed, eyes half open.'),
 ('เดิน', 'Walk cycle: right foot forward, feet passing, left foot forward, feet passing; arms swing opposite to the legs.'),
 ('ยืนนานๆ', 'Bored idle: looks over the shoulder, scratches the head, big yawn with closed eyes, shakes it off and smiles.')], EMPTY)
add('hero_2_run', 'hero', 'วิ่งและหลบ', HERO, [
 ('วิ่ง 1–4', 'Run cycle, first half of 8 frames: right foot lands, body sinks, push off, both feet in the air.'),
 ('วิ่ง 5–8', 'Run cycle, second half of the same 8 frames: left foot lands, body sinks, push off, both feet in the air. Body leans forward, headband tails stream straight back.'),
 ('กลิ้งหลบ', 'Dodge roll to the right: dives low, curled in a ball upside down, curled in a ball the right way up, comes up on one knee.'),
 ('เบรก หันกลับ', 'Skid and stop: heels dig in leaning back, slides low with one hand down, body starts to turn, stands ready.')], EMPTY)
add('hero_3_combo', 'hero', 'ตีดาบ 3 จังหวะ', HERO, [
 ('ตีที่ 1 ฟันลง', 'Attack one, downward cut, right fist grips: fist raised high behind the head, arm swinging down fast, fist low in front with the body lunging, short recovery.'),
 ('ตีที่ 2 ฟันกลับ', 'Attack two, rising backhand cut, right fist grips: fist low by the left hip, arm sweeping up across the body, fist high in front with the chest open, short recovery.'),
 ('ตีที่ 3 ปิดท้าย', 'Attack three, heavy finisher, both fists grip together: leaps up with both fists overhead, body arched in the air, slams down with both fists at knee height and a shouting face, kneeling recovery.'),
 ('ตั้งท่าสู้ ปัดอาวุธ', 'Fight stance and parry, right fist grips in front of the chest: ready stance knees bent, ready stance bobbing lower, fist raised across the face to block with gritted teeth, pushes forward and away.')], EMPTY)
add('hero_4_skill', 'hero', 'ท่าพิเศษและดีใจ', HERO, [
 ('ฟันหมุน', 'Spinning slash, right fist grips, arm stretched straight out: twists back to wind up, spinning with the back to the viewer, spinning to face the viewer, finishes facing right on wide feet.'),
 ('พุ่งแทง', 'Lunge thrust, right fist grips: crouches low with the fist pulled back to the hip, launches forward, body stretched flat like an arrow with the arm fully straight, lands sliding on the front foot.'),
 ('รวมพลัง', 'Charging power, both fists grip in front of the chest: feet planted, trembling with teeth gritted, hair and headband blown upward, eyes wide and roaring.'),
 ('ชนะ', 'Victory: small jump, fist punched to the sky at the top of the jump with a huge grin, lands, proud pose with fists on the hips.')], EMPTY)
add('hero_5_hurt', 'hero', 'โดนตีและล้ม', HERO, [
 ('โดนตีเบา', 'Light hit: head snaps back with one eye shut, body bent backwards, wobbles, regains balance.'),
 ('โดนตีหนัก', 'Heavy hit: folded in half with a shocked open mouth, thrown up and backwards in the air, flying flat on the back, crashes down.'),
 ('ลุกขึ้น', 'Getting up: lying on the back, sits up holding the head, pushes up from one knee, stands and shakes the head.'),
 ('หมดแรง รอเพื่อนช่วย', 'Out of strength: falls to the knees, falls forward, lies face down, lies face down raising one weak hand for help.')], EMPTY)
add('hero_6_eat', 'hero', 'เก็บ กิน ทำกับข้าว', HERO, [
 ('เก็บของ', 'Picking up: bends down, hand touches the ground, rises with a cupped hand, holds the hand up high with sparkling happy eyes.'),
 ('กิน', 'Eating: both cupped hands held at the chest, hands to the open mouth, cheeks stuffed and chewing, blissful face with closed eyes.'),
 ('ดื่มยา', 'Drinking: right fist grips at the chest, head thrown back with the fist at the mouth, gulping, wipes the mouth and flexes one arm.'),
 ('ผัดกับข้าว', 'Cooking, seen as standing at a stove that is not drawn, both fists grip: stirs left, stirs right, tosses upward looking up, tastes from one finger and nods.')], EMPTY)
add('hero_7_work', 'hero', 'ทำสวนและสร้างบ้าน', HERO, [
 ('ขุดดิน', 'Digging, both fists grip one above the other as on a long handle: fists raised over the head, swinging down, fists at shin height with the back bent, pulls back.'),
 ('หว่านเมล็ด', 'Sowing: scoops from a waist pouch, arm swings out, open hand scattering low, straightens up.'),
 ('รดน้ำ', 'Watering, right fist grips at waist height, left hand supports: lifts, tilts forward, leans further forward looking down, tilts back.'),
 ('ตอกบ้าน', 'Hammering, right fist grips: fist raised by the ear, swinging down, fist hits at chest height with squinting eyes, wipes the brow.')], EMPTY)
add('hero_8_life', 'hero', 'นั่ง นอน ทักทาย', HERO, [
 ('นั่ง', 'Sitting on the ground: sits cross-legged calm, blinks with closed eyes, looks up at the sky, stretches both arms.'),
 ('นอน', 'Sleeping lying on one side with the head to the right, eyes closed in all four frames: breathing in, chest full with the mouth a little open, breathing out, small twitch and a smile.'),
 ('ทักทาย คุย', 'Talking: waves one open hand high, waves it the other way, talks with one palm out, laughs with closed eyes.'),
 ('ลูบสัตว์เลี้ยง', 'Petting a small animal that is not drawn: crouches, reaches a hand out low to the right, strokes left, strokes right with a warm smile.')], EMPTY)

# --- pets
def pet(k, sp, V, tail, idle4, move4, f1, f2, f3, food, groom, love, sulk, play, baby):
    g = k; A = f'It is a normal four-legged {sp}: it never stands like a person and never holds things in its paws.'
    add(k+'_1_idle', g, 'นั่ง กระพริบตา ส่ายหาง', V, [
     ('กระพริบตา', 'Sitting and blinking, body and tail do not move at all: eyes open, eyes half closed, eyes fully closed, eyes half open.'),
     ('ส่ายหาง', tail), ('ยืนหายใจ', 'Standing on four legs, breathing very gently, eyes open, same size in all frames: chest low, chest rising, chest full, chest falling; the tail is up and its tip moves a little each frame.'),
     idle4], A, first=1)
    add(k+'_2_move', g, 'เดิน วิ่ง กระโดด', V, [
     ('เดิน', 'Walk cycle on four legs, big clear steps: (1) near front leg reaching far forward and near back leg far back, (2) all legs under the body with the far front paw lifted, (3) near front leg far back and near back leg reaching far forward, (4) all legs under the body with the near front paw lifted; the head bobs and the tail sways.'),
     ('วิ่ง', 'Gallop cycle: all four legs gathered under the belly, back legs push off, fully stretched in the air, front paws land.'),
     ('กระโดด', 'Jump: crouches with the rear up, springs up, top of the jump with paws tucked, lands softly with bent legs.'), move4], A)
    add(k+'_3_fight', g, 'ท่าต่อสู้', V, [f1, f2, f3,
     ('โดนตี ล้ม ลุก', 'Hurt: flinches with eyes squeezed shut, tumbles backwards, lies on its side with dizzy eyes, gets back up shaking its head.')], A+' It looks fierce but still cute. No blood.')
    add(k+'_4_life', g, 'กิน อาบน้ำ นอน อ้อน', V, [('กิน', food), groom,
     ('นอน', 'Sleeping curled up, eyes closed in all four frames: breathing in, body round and full, breathing out, an ear and a paw twitch in a dream.'), love], A)
    add(k+'_5_mood', g, 'อารมณ์และเล่น', V, [('คาบของกลับมา', 'Trotting proudly with one golden coin in its mouth, head high: four frames of a walk cycle.'),
     sulk, ('หิว อ้อนขอกิน', 'Hungry: looks up with huge shiny eyes, opens the mouth to cry, lowers a drooping head with a sad face, looks up again hopefully.'), play], A+' The coin and the ball are the only items allowed.')
    add(k+'_6_baby', g, 'ตอนแรกเกิด', V, [('กระพริบตา ส่ายหาง', 'Sitting: eyes open tail left, eyes half closed tail middle, eyes closed tail right, eyes open tail middle.'),
     ('เดินเตาะแตะ', 'Wobbly first steps: steps forward, tips to one side, steps forward, sits down by surprise.'), ('กินนม', 'Drinks from a small white bowl of milk: looks at it, laps, laps with eyes closed, looks up with milk on its nose.'), baby],
     A+f' BABY VERSION: a newborn {sp}, half the usual body length, an extra big head, tiny legs, fluffy fur, the bell is almost as big as its chin.')
pet('cat', 'cat', CAT, 'Sitting, only the tail moves, slow and wide: tail curved far to the left, tail straight up, tail curved far to the right, tail straight up with a curled tip.',
 ('มองรอบๆ หาว', 'Curious idle: one ear twitches, looks back over its shoulder, huge yawn showing small teeth, stretches with the front down and the rear up.'),
 ('ย่องเบาๆ', 'Sneaking low: belly near the ground front right paw forward, freezes with wide eyes, front left paw forward, wiggles its rear ready to pounce.'),
 ('ตั้งท่าสู้ พองขน', 'Fight stance: back arched with fur puffed up, hissing with ears flat, tail thick like a brush, rocks back ready to strike.'),
 ('พุ่งข่วน', 'Pounce attack: crouches with the rear wiggling, launches with claws out, stretched flat in the air with both front paws forward, slams down with claws.'),
 ('ตบรัว', 'Fast paw swipes, standing on three legs: right paw raised, right paw slashes down, left paw raised, left paw slashes down.'),
 'Eats a small grilled fish from a wooden bowl: sniffs it, bites, chews with full cheeks, licks its lips with closed eyes.',
 ('เลียขน', 'Washing itself: licks a raised front paw, rubs the paw over its ear, licks its shoulder, sits fresh and proud.'),
 ('ให้ลูบ', 'Being loved: rubs its cheek forward with closed eyes, falls on its back, shows its belly with paws in the air, purrs with a big smile.'),
 ('งอน', 'Sulking: turns its back, sits with its back to the viewer and the tail thumping left, tail thumping right, peeks over its shoulder with half-closed eyes.'),
 ('เล่นลูกบอล', 'Playing with a small red ball: taps it, chases it, jumps on it, rolls on its back hugging it.'),
 ('นอนขดหลับ', 'Asleep in a tiny ball: breathing in, round and full, breathing out, a tiny yawn with closed eyes.'))
pet('dog', 'dog', DOG, 'Sitting, only the tail and tongue move, fast and happy: tail far to the left, tail in the middle with the tongue out, tail far to the right, tail in the middle with the mouth closed.',
 ('มองรอบๆ เกาหู', 'Curious idle: tilts its head to one side, tilts it to the other side, scratches its ear with a back leg, shakes its whole body.'),
 ('ดมกลิ่น', 'Sniffing a trail: nose to the ground front right paw forward, nose to the ground front left paw forward, lifts its head with ears up, points forward with one front paw raised and the tail stiff.'),
 ('ตั้งท่าสู้ เห่าเตือน', 'Fight stance and warning bark: growls low with teeth showing, front legs spread, barks with the mouth wide open and the body jerked forward, mouth closes with ears up.'),
 ('พุ่งกัด', 'Bite attack: crouches with teeth showing, leaps forward, jaws wide open in the air, jaws snap shut on landing.'),
 ('กัดขวางไว้', 'Holding an enemy that is not drawn: jaws clenched and leaning back, pulls left with paws digging in, pulls right with paws digging in, lets go and jumps back.'),
 'Eats a meaty bone from a wooden bowl: sniffs it with the tail up, bites, gnaws with full cheeks, licks its nose with closed eyes.',
 ('สะบัดน้ำ', 'After a bath: stands dripping with flat wet fur, shakes to the left, shakes to the right, stands extra fluffy and proud.'),
 ('ให้ลูบ', 'Being loved: leans forward with closed eyes and ears back, falls on its back, shows its belly with one leg kicking, sits up with a big smile and the tongue out.'),
 ('งอน', 'Sulking: turns its back, lies down with its back to the viewer, ears drooping and a big sigh, peeks over its shoulder with sad eyes.'),
 ('เล่นลูกบอล', 'Playing with a small red ball: play bow with the rear up, chases it, catches it in its mouth, drops it and waits with the tail up.'),
 ('นอนหงายหลับ', 'Asleep on its back with paws in the air: breathing in, belly round and full, breathing out, a tiny leg kick.'))

# --- monsters
def mon(id, th, who, idle, walk, atk, end, extra='', note=''): add(id, 'monster', th, {'': who}, [idle, walk, atk, end], 'It is a funny grumpy comic villain, not scary, no blood. '+extra, note)
mon('mon_rat', 'หนูนา', 'an angry little field rat walking on two legs, grey-brown fur, cream belly, big round ears, two big front teeth, long pink-brown tail, a torn straw farmer hat and a rope belt',
 ('ยืน กระพริบตา ส่ายหาง', 'Idle: eyes open tail left, eyes half closed tail middle, eyes closed tail right, eyes open whiskers twitching.'),
 ('เดิน', 'Sneaky walk cycle: right foot forward, passing, left foot forward, passing; hands held in front like claws.'),
 ('เตือนแล้วกัด', 'Bite attack with a very clear warning: leans far back with the mouth opening, freezes shaking with the mouth huge and eyes glaring, lunges forward biting, stumbles after the bite.'),
 ('โดนตี มึน แพ้', 'Hit with a squashed face, thrown backwards with the hat flying off, sits dizzy with swirly eyes, lies flat on its back with X-shaped eyes and the tongue out.'))
mon('mon_crab', 'ปูโกรธ', 'a grumpy round rice-field crab, dark purple-brown shell, orange belly, angry eyebrows above two eyes on short stalks, one huge red-orange claw on its right and one small claw, six short legs',
 ('ยืน กระพริบตา', 'Idle: eyes open, eyes half closed, eyes closed, eyes open with little bubbles at its mouth; the small claw snaps.'),
 ('เดิน', 'Sideways scuttle cycle: legs spread wide, legs gathered, legs spread the other way, legs gathered; the body bobs.'),
 ('เตือนแล้วทุบ', 'Claw smash with a very clear warning: lifts the huge claw overhead, freezes shaking with the claw at its highest and wide open, smashes the claw down in front, claw stuck low and pulling it free.'),
 ('โดนตี มึน แพ้', 'Hit with its eyes popping out, flips up into the air, spins on its shell with swirly eyes, lies upside down with curled legs and X-shaped eyes.'))
mon('mon_scarecrow', 'หุ่นไล่กาผีสิง', 'a haunted scarecrow, a burlap sack head with stitched angry mouth and two glowing pale-blue eyes, torn indigo farmer shirt stuffed with straw, wide old straw hat, straw hands, one single wooden pole instead of legs',
 ('ยืน กระพริบแสงตา', 'Idle: eyes glowing bright, eyes dim, eyes dark, eyes bright again; straw sways left and right.'),
 ('กระโดดขาเดียว', 'Hopping on its pole: pole bent low, springs up, top of the hop leaning forward with loose arms, lands tilting.'),
 ('เตือนแล้วหมุน', 'Spin attack with a very clear warning: twists its arms far back around its body, freezes shaking with eyes at their brightest, spins with arms straight out and the hat brim flying, stops dizzy leaning on one side.'),
 ('โดนตี มึน แพ้', 'Hit with straw bursting from its chest, bent backwards with the hat flying, head hanging upside down on its neck, collapsed into a heap of straw, shirt and hat with the light in its eyes gone.'))
RAT = {'': 'the Rat King, a giant very fat rat, dark grey fur, huge cream belly, big torn ears, two giant front teeth, one gold tooth, small golden Thai crown with a pointed top, a royal red Thai cloth over one shoulder, golden arm rings, a big bulging rice sack in his left hand. He is three times as big as a normal rat and very heavy'}
BX = 'Comic boss: proud, greedy and funny, not scary, no blood. In this sheet the body may fill 75% of the cell height.'
add('boss_1_move', 'boss', 'ยืน เดิน คำราม', RAT, [('ยืน หายใจ', 'Idle breathing: huge belly down, belly rising, belly full, belly falling; the tail sways left to right.'),
 ('กระพริบตา กินข้าว', 'Idle blink and snack: eyes open, eyes closed, throws a handful of rice into his mouth, chews with full cheeks.'),
 ('เดินหนักๆ', 'Heavy walk cycle: right foot stomps, passing, left foot stomps, passing; the belly bounces and the crown slips.'),
 ('คำราม', 'Entrance roar: breathes in with the belly growing, throws his arms wide, roars with the mouth enormous, straightens his crown proudly.')], BX)
add('boss_2_attack', 'boss', 'ท่าโจมตี', RAT, [('กระโดดทับ', 'Belly slam with a clear warning: crouches very low looking up, jumps high with arms spread, falls belly first, flat on his belly on the ground.'),
 ('เหวี่ยงกระสอบ', 'Rice sack swing with a clear warning: pulls the sack far behind him, freezes shaking with glaring eyes, swings the sack forward at full stretch, spins a little off balance.'),
 ('วิ่งชน', 'Charge with a clear warning: scrapes one foot backwards with his head down, runs with his head down right foot forward, runs left foot forward, skids to a stop.'),
 ('เป่าปากเรียกลูกน้อง', 'Calls his gang: puts two fingers in his mouth, whistles with puffed cheeks, points forward, laughs holding his belly.')], BX)
add('boss_3_end', 'boss', 'โดนตี โมโห ยอมแพ้', RAT, [('โดนตี', 'Hit: face squashed sideways, belly wobbling, stumbles back on one foot, shakes it off angrily.'),
 ('โมโห เลือดน้อย', 'Rage: face turning red, stamps his feet, tears the red cloth from his shoulder, fists up with fiery eyes.'),
 ('มึน', 'Dizzy, open to attack: sits down hard, head circling left with swirly eyes, head circling right, tries to stand up.'),
 ('ยอมแพ้', 'Defeat: falls on his bottom with the crown over his eyes, cries with big comic tears, hugs his rice sack trembling and looking fearfully down at the ground, bows with both hands together.')], BX)

# --- things and effects
FXR = '''LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. Each row is one effect, played left to right, frame 1 to frame 4. Every shape is centred in its own cell and stays fully inside it.
BACKGROUND: one flat solid magenta #FF00FF. Solid shapes with hard edges only: no glow, no transparency, no fading, because the game cuts them out.
DO NOT DRAW: text, letters, numbers, grid lines, characters, weapons.'''
add('fx_1_hit', 'thing', 'เอฟเฟกต์การตี', None, [('รอยฟันดาบ', 'A curved crescent sword slash, white with a pale yellow inner edge: thin start, wide full crescent, crescent breaking into pieces, last thin scraps.'),
 ('แรงกระแทก', 'Comic impact burst: small white star, big jagged yellow and white star burst with an ink outline, burst splitting into spikes, a few loose spikes.'),
 ('ฝุ่น', 'Cream-coloured cartoon dust puff: one small ball, three round balls, balls drifting apart, tiny last balls.'),
 ('วงฟันหมุน', 'A flat ring-shaped slash seen from the side, white and pale yellow: quarter ring, full oval ring, ring breaking up, last scraps.')], FXR)
add('fx_2_world', 'thing', 'เอฟเฟกต์ของรางวัลและเตือน', None, [('เหรียญหมุน', 'A golden coin with a square hole, turning: front, three-quarter, thin edge, three-quarter from the other side.'),
 ('ประกายของดี', 'A golden four-point sparkle: dot, small star, big star, small star turned a little.'),
 ('ใบไม้ฟื้นเลือด', 'Healing: one green leaf rising, three green leaves in a swirl, five leaves in a wide swirl, leaves scattering.'),
 ('อารมณ์เหนือหัว', 'Comic mood marks, one per cell: jagged red and white alarm starburst, two blue sweat drops, dark red anger vein mark, plump red heart.')], FXR)
ICO = '''LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells, one item per cell, 16 items in total, in the order given, left to right and top to bottom. Every item is centred, seen from a slight angle, about the same size, filling 70% of its cell.
BACKGROUND: one flat solid magenta #FF00FF. No magenta or hot pink on the items.
DO NOT DRAW: text, letters, numbers, grid lines, boxes around the items, hands, shadows.'''
add('item_1_food', 'thing', 'วัตถุดิบ กับข้าว ยา', None, [('วัตถุดิบ 1', 'Sheaf of golden rice, red chilli, lemongrass stalks, river prawn.'), ('วัตถุดิบ 2', 'Brown egg, bunch of small bananas, piece of raw pork on a leaf, bundle of green herbs.'),
 ('กับข้าว', 'Clay bowl of red tom yum soup with a prawn, grilled pork skewers with sticky rice on a banana leaf, bowl of bananas in coconut milk, plate of fried rice with an egg.'), ('ยาและน้ำ', 'Small brown herbal pills in a paper twist, clay medicine jar with a cloth lid, glass of green herbal drink, bamboo cup of sugarcane juice.')], ICO)
add('item_2_drop', 'thing', 'ของดรอปและชิ้นส่วน', None, [('จากหนู', 'Big white rat tooth, folded grey rat hide, white rat tail tied with a string, small golden Thai rat crown.'), ('จากปูและหุ่น', 'Brown crab claw, bright red crab claw, bundle of straw with a pale-blue glow painted as solid colour, a heart shape woven from straw.'),
 ('วัสดุ', 'Wooden log, bamboo pieces, grey iron ore, roll of indigo cloth.'), ('ของล้ำค่า', 'Golden rice grains in a small bag, pile of golden coins with square holes, wooden treasure chest closed, the same treasure chest open and full of gold.')], ICO)
add('item_3_gear', 'thing', 'อาวุธและของที่ใส่มือ', None, [('ดาบ', 'Plain wooden practice sword, simple curved Thai farm sword with a wooden handle, fine curved Thai sword with a golden guard, the Rat King sword with a tooth-shaped blade and a crown-shaped guard.'),
 ('เครื่องมือ', 'Farm hoe, metal watering can, wooden hammer, iron wok spatula.'), ('ของแต่งตัว', 'Red headband, navy farmer shirt, pair of leather sandals, round amulet on a string.'), ('ของสัตว์เลี้ยง', 'Red collar with a golden bell, small red ball, wooden food bowl, round cushion bed.')],
 ICO + '\nIMPORTANT for rows 1 and 2: draw each weapon and tool perfectly flat and horizontal, handle at the LEFT, tip or head at the RIGHT, seen exactly from the side, because the game puts it into the character\'s fist and turns it.')

# --- places
BGS = 'STYLE: 32-bit era comic pixel art background for a side-scrolling game, matching the attached banner but SOFTER: colours about 35% paler and less saturated than the banner, getting paler with distance, NO black outlines, flat cel-shaded shapes with 3 tones, crisp square pixels, no blur, no gradients. The bright characters must stand out in front of it. Do not use strong red or bright gold on large areas.'
def bg(id, th, text, note=''): S.append(dict(id=id, group='place', th=th, who=None, rows=[], extra='', note=note, var=None, first=0, full=BGS+'\n\n'+text))
bg('bg_1_far', 'ฉากไกล: ฟ้า ภูเขา', 'PICTURE: one very wide image, 3:1. Pale morning sky with big comic clouds in the top half, three layers of pale blue-green limestone mountains, a tiny Thai temple with a pointed roof on one hill, a thin line of misty trees along the bottom. The left and right edges must match exactly so the picture can repeat forever.\nDO NOT DRAW: characters, animals, text, any ground path in front.')
bg('bg_2_mid', 'ฉากกลาง: ทุ่งนา บ้าน', 'PICTURE: one very wide image, 3:1. The lower half shows a rice field in strips of soft green and pale straw yellow, low earth dykes, two wooden Thai stilt houses, a hay stack, four sugar palms, a resting water buffalo far away. The upper half above the roofs and trees is one flat solid magenta #FF00FF (the game shows the sky there). The left and right edges must match exactly so the picture can repeat forever.\nDO NOT DRAW: people, text, a path in front.')
bg('bg_3_ground', 'พื้นทางเดิน', 'PICTURE: one very wide image, 4:1, seen from the side and slightly from above. A flat light-brown earth path fills the whole width with small stones, dry grass and faint cart tracks, a thin green grass edge along the top and a thicker grass edge along the bottom. Calm and even, because characters walk on it. The left and right edges must match exactly so it can repeat forever. Above the top grass edge: flat solid magenta #FF00FF.\nDO NOT DRAW: characters, objects, big plants, text, red spots.')
add('bg_4_props', 'place', 'ของวางในฉาก', None, [('ของตีแตกได้', 'Clay water jar, the same jar broken, wooden crate, the same crate broken.'), ('ของในทุ่ง', 'Hay pile, clump of ripe rice, bamboo fence piece, blank wooden signpost.'),
 ('จุดพักและทาง', 'Small camp fire with a clay pot, bamboo resting hut without walls, wooden gate closed, the same gate open.'), ('ของหน้าจอ', 'Tall tropical bush, hibiscus bush with red flowers, big rock with moss, banana tree.')],
 ICO.replace('about the same size, filling 70% of its cell', 'standing on the same bottom line, filling up to 85% of its cell'), note='ชุดนี้มีขอบดำ เพราะเป็นของที่กดหรือตีได้')

GROUPS = [('cat', 'แมว'), ('dog', 'หมา'), ('hero', 'ผู้เล่น'), ('monster', 'มอนสเตอร์'), ('boss', 'บอสพญาหนู'), ('thing', 'ของและเอฟเฟกต์'), ('place', 'ฉากทุ่งนา')]
# one approved design per character, made before its sheets
def ref(id, group, th, V, chibi): S.insert(0, dict(id=id, group=group, th=th, who=V, rows=[], extra='', note='รูปนี้คือแบบหลัก ชอบแล้วค่อยทำแผ่นอื่น และแนบรูปนี้ทุกครั้ง', var=None, first=1, ref=1, chibi=chibi))
ref('hero_0_design', 'hero', 'แบบตัวละคร', HERO, 1); ref('dog_0_design', 'dog', 'แบบตัวละคร', DOG, 0); ref('cat_0_design', 'cat', 'แบบตัวละคร', CAT, 0)
ref('boss_0_design', 'boss', 'แบบตัวละคร', RAT, 0)

def text(s, v):
    if s.get('full'): return s['full']
    if s.get('ref'):
        return '\n\n'.join(['I attached the game banner: follow its style.', INK.format(who=CHIBI if s['chibi'] else 'Cute rounded chibi shape: a big head and a short body. '), 'CHARACTER: '+s['who'][v]+'.',
          'PICTURE: one square image with this one character only, full body, standing relaxed, three-quarter side view facing RIGHT, eyes open, friendly confident face, hands or paws empty, filling 75% of the height. This is the master design for all later animation sheets, so every detail of face, clothes, fur pattern and colours must be clear.',
          'BACKGROUND: one flat solid magenta #FF00FF. No magenta or hot pink on the character.\nDO NOT DRAW: text, ground, shadow, weapon, extra views, extra characters.'])
    char = s['who'] is not None; p = []
    p.append((REF if s['group'] != 'monster' else 'I attached the game banner: follow its style.') if char else 'I attached the game banner: follow its style.')
    p.append(INK.format(who=(CHIBI if s['group'] in ('hero', 'monster', 'boss') else 'Cute rounded chibi shape: a big head and a short body. ') if char else ''))
    if char: p.append('CHARACTER: '+s['who'][v]+'.')
    p.append(('SPRITE SHEET, 16 frames of animation:' if char else 'SHEET, 16 pictures:')+'\n'+'\n'.join(f'Row {i+1}: {r[1]}' for i, r in enumerate(s['rows'])))
    if char: p += [s['extra'], GRID]
    else: p.append(s['extra'])
    return '\n\n'.join(p)

out = []; order = {g: i for i, (g, _) in enumerate(GROUPS)}
S.sort(key=lambda s: order[s['group']])
for s in S:
    assert not s['rows'] or len(s['rows']) == 4, s['id']
    vs = list(s['who']) if s['who'] else ['']
    out.append(dict(id=s['id'], g=s['group'], th=s['th'], rows=[r[0] for r in s['rows']], note=s['note'], first=s['first'], ref=s.get('ref', 0), v={v: text(s, v) for v in vs}))
assert len({o['id'] for o in out}) == len(out)
open(os.path.join(D, 'prompts', 'data.js'), 'w').write('const GROUPS='+json.dumps(GROUPS, ensure_ascii=False)+';\nconst SHEETS=[\n'+',\n'.join(json.dumps(o, ensure_ascii=False) for o in out)+'\n];\n')
md = ['# รูปที่ต้องใช้ในช่วงที่ 1 (ทุ่งนา)', '', 'ไฟล์นี้สร้างจาก `../tools/prompts.py` อย่าแก้ที่นี่ · หน้ากดคัดลอก: `prompts/index.html` · กติกาภาพ: `ART.md`', '',
 f'ทั้งหมด {len(out)} แผ่น ลายสีอื่นใช้ prompt เดิม เปลี่ยนแค่บรรทัด CHARACTER', '',
 '1. ทำ "แบบตัวละคร" ของตัวนั้นก่อน 1 รูป โดยแนบ `../art/banner.png`', '2. ชอบแล้ว ทำแผ่นท่า โดยแนบแบนเนอร์กับแบบตัวละครทุกครั้ง', '3. วางรูปใน `origins/art/` ชื่อไฟล์ตามหัวข้อ ลายอื่นต่อท้ายชื่อ เช่น `cat_1_idle_ดำ.png`', '']
for g, gt in GROUPS:
    md += [f'## {gt}', '']
    for o in out:
        if o['g'] != g: continue
        vs = list(o['v']); md += [f"### {o['id']}.png · {o['th']}"] + ([' · '.join(f'แถว {i+1} {r}' for i, r in enumerate(o['rows']))] if o['rows'] else []) + ([o['note']] if o['note'] else []) + ['```', o['v'][vs[0]], '```', '']
    vs = next(s['who'] for s in S if s['group'] == g)
    if vs and len(vs) > 1: md += ['**ลายอื่น** (เปลี่ยนบรรทัด CHARACTER)', ''] + [f'- {k}: `{v}`' for k, v in list(vs.items())[1:]] + ['']
open(os.path.join(D, 'PICTURES.md'), 'w').write('\n'.join(md))
print(len(out), 'sheets', sum(len(o['v']) for o in out), 'with every colour;', max(len(t) for o in out for t in o['v'].values()), 'letters the longest')
