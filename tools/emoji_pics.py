#!/usr/bin/env python3
"""🖼️ Every emoji the game writes becomes one of the game's own pictures (user 25 Dec: "no emoji").
   python3 tools/emoji_pics.py          adds the pictures of MAP (+ items, pets and fish by their emoji) below the 240 drawn icons of
                                        assets/icons.webp and writes their places in assets/icons.json. Then bump the ?v= of both (game.js, atlaspics.js, public/css/).
   python3 tools/emoji_pics.py --left   which emoji have no picture yet, most used first (exit 1 when one is used 3 times or more)
   A new emoji = one entry here: a picture under public/assets/ · pet:<id> · emo:<n> hnt:<n> (cells of those sheets) · ic:<emoji> (an icon we have) · sft:<name> (a thing of the work shifts, shift.json)
   · own:<name> (the owner's 100 icons, own_icons.py)
   · ic:<emoji>#rrggbb (in another colour) · no:<emoji> (with a red bar across)."""
import collections, glob, json, os, re, subprocess, sys
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = ROOT + '/public/assets/'; BASE = 240; C = 64
sys.path.insert(0, ROOT + '/tools'); from own_icons import fit as own_ic; import cut_icons
MAP = {
 '👻': 'pet:ghostcat', '🥚': 'kit/i_egg', '💞': 'phapp2/town', '💍': 'bld/ring_diamond', '🎟': 'nlt/act/ticket', '🎫': 'nlt/act/ticket', '🐺': 'pet:husky', '🕯': 'hnt:7', '✉': 'hud/mail', '🕵': 'folk/det_h',
 '🛒': 'nlt/act/cart', '🌿': 'sft:mint', '🗄': 'bld/f_filing_grey', '👶': 'baby:0', '🏃': 'nlt/act/run', '🗂': 'nlt/act/clipboard', '🖼': 'bld/i_painting', '🎮': 'nlt/act/joystick', '🧩': 'phapp2/spare',
 '💘': 'phapp2/couple', '😅': 'emo:16', '⏱': 'ic:⏰', '🗳': 'phapp/vote', '🔧': 'nlt/act/tools', '👀': 'hud/eye', '👁': 'hud/eye', '🧱': 'nlt/act/hammer', '⛲': 'nlt/act/fountain', '✏': 'ic:📝', '✍': 'ic:📝', '🔇': 'no:🔊',
 '⛏': 'tools/pick1', '📄': 'kit/i_note', '🥛': 'bld/i_milk', '💌': 'kit/i_mail', '🌕': 'hud/moon', '🐉': 'pet:dragon', '🐲': 'pet:dragon', '📢': 'nlt/act/horn', '📣': 'nlt/act/horn', '📯': 'nlt/act/horn', '🪵': 'bld/firewood', '✋': 'hud/hand',
 '💕': 'phapp2/town', '☂': 'it/umbrella', '🧪': 'it/med_flu', '🌌': 'ic:🌃', '🧿': 'tools/shaman1', '📬': 'nlt/act/mailbox', '📭': 'nlt/act/mailbox', '📫': 'nlt/act/mailbox', '📮': 'bld/postbox', '👵': 'folk/nuan_h', '👴': 'folk/choei_h', '🧓': 'folk/phon_h',
 '🤫': 'emo:5', '🌑': 'ic:⚫', '🌸': 'nlt/act/lotus', '🌼': 'bld/l_daisy', '🌷': 'bld/o_tulips', '🌹': 'bld/o_roses', '💐': 'bld/x_bouquets', '🌻': 'bld/cr_sunflower_4', '🌺': 'nlt/act/lotus', '🥀': 'bld/o_roses', '🕊': 'phapp/god', '🪽': 'phapp/god', '🪞': 'bld/f_mirror',
 '📰': 'bld/i_news', '💗': 'ic:❤️#f58ab5', '💓': 'ic:❤️#f58ab5', '💚': 'ic:❤️#5bbf58', '💛': 'ic:❤️#f5c842', '💙': 'ic:❤️#5a9be8', '💜': 'ic:❤️#a46ae0', '🤍': 'ic:❤️#e9e6e2', '🖤': 'ic:❤️#4a4550', '❤‍🩹': 'ic:❤️', '🧘': 'nlt/act/yoga', '🔱': 'tools/brahmin1',
 '🚩': 'bld/gg24', '🏳': 'bld/gg24', '🏁': 'nlt/act/gang', '🐣': 'pet:chick', '🐤': 'pet:chick', '🐥': 'pet:chick', '💦': 'ic:💧', '🚔': 'bld/v_police_front', '🚓': 'bld/v_police_front', '👛': 'phapp2/money', '💺': 'nlt/act/chair', '🧽': 'bld/x_bucket', '🧊': 'sft:ice',
 '🧶': 'hnt:4', '🧵': 'hnt:4', '📔': 'kit/i_book', '📒': 'kit/i_book', '📕': 'hud/book', '📖': 'nlt/act/book', '🦹': 'folk/hooded_h', '🪟': 'bld/f_window', '🎬': 'phapp/ads', '🎞': 'phapp/ads', '🕰': 'bld/mh_clock', '⚖': 'nlt/act/hall', '👩‍🏫': 'folk/deansomsri_h',
 '🚿': 'bld/f_shower', '🩸': 'ic:💧#d63a3a', '😳': 'emo:5', '🎱': 'bld/gi05', '📇': 'phapp2/friends', '🔦': 'ic:💡', '🍋': 'sft:lemon', '🍂': 'bld/l_leaves', '🍁': 'bld/l_leaves', '⚽': 'bld/i_ball', '🥴': 'emo:9', '🎽': 'nlt/act/shirt', '🧒': 'folk/khaohom_h', '👦': 'folk/khaohom_h', '👧': 'folk/mprang_h',
 '🎭': 'hnt:6', '🔩': 'nlt/act/tools', '🪛': 'nlt/act/tools', '👣': 'nlt/act/walk', '👢': 'nlt/act/walk', '🚶': 'nlt/act/walk', '🎆': 'nb/firework', '🎇': 'nb/firework', '😇': 'emo:19', '🪱': 'it/fcbait', '📵': 'no:📱', '📨': 'hud/mail', '📧': 'hud/mail', '🐚': 'fish:nautilus', '🍊': 'bld/x_fruit',
 '🍷': 'sft:stem#b3253c', '🍾': 'sft:soda', '🍺': 'sft:mug#eba92e', '🥃': 'sft:tall#cc7d2a', '🥂': 'sft:stem#f0d27a', '🔀': 'nlt/act/rot', '🔁': 'nlt/act/rot', '👨‍🍳': 'folk/mee_h', '🧑‍🍳': 'folk/mee_h', '🎪': 'nlt/act/carousel', '😵': 'emo:9', '😏': 'emo:17', '🌀': 'fish:whirlfish',
 '😋': 'emo:2', '📡': 'bld/x_radio', '📻': 'bld/x_radio', '🎸': 'bld/f_guitar', '💇': 'nlt/act/barber', '🧤': 'nlt/act/grab', '🖥': 'bld/f_laptop_desk', '💻': 'bld/i_laptop', '🍄': 'kit/i_mushroom', '🍃': 'bld/hb_leaves', '📺': 'bld/f_tv', '🚰': 'bld/faucet', '🙅': 'no:🙋', '💨': 'ic:☁️', '🕗': 'ic:⏰',
 '🛁': 'bld/f_bath', '🖐': 'hud/hand', '🤚': 'hud/hand', '🎩': 'bld/x_hats', '🧢': 'bld/x_hats2', '👒': 'bld/x_hats', '⛅': 'ic:☁️', '🧍': 'folk/om_n', '🤸': 'nlt/act/yoga', '🧼': 'bld/c_soap', '💠': 'kit/i_gem', '🧥': 'bld/f_clothes_rack', '🗃': 'bld/f_drawer', '🚽': 'bld/f_toilet',
 '⚔': 'phapp/gang', '🎀': 'nlt/act/gift', '😩': 'emo:6', '🥺': 'emo:6', '🥲': 'emo:6', '🥹': 'emo:6', '😣': 'emo:6', '😖': 'emo:9', '🍀': 'kit/i_clover', '🍨': 'it/icecream', '🍦': 'it/icecream', '🥢': 'nlt/act/noodle', '⛓': 'bld/x_cuffs', '📐': 'nlt/act/tools', '📏': 'nlt/act/tools', '🔋': 'kit/i_bolt', '🔌': 'kit/i_bolt',
 '😜': 'emo:2', '🙈': 'emo:5', '☺': 'emo:5', '🧮': 'nlt/act/register', '✂': 'kit/i_scissors', '🫰': 'emo:22', '🦺': 'nlt/act/vest', '🍵': 'bld/i_teapot', '🫖': 'bld/i_teapot', '🍭': 'it/cottoncandy', '🍬': 'it/cottoncandy', '🍫': 'it/choco', '🌉': 'bld/gg21', '🛷': 'bld/cart', '🏺': 'bld/i_vase', '🖍': 'nlt/act/palette',
 '🖌': 'nlt/act/palette', '🎨': 'nlt/act/palette', '🪨': 'bld/rock', '🛞': 'bld/gr_tires', '🟣': 'ic:🔴#9a5be0', '🟠': 'ic:🔴#f08a2c', '🟤': 'ic:🔴#8a5a36', '🔗': 'bld/x_cuffs', '🎅': 'nlt/act/xmas', '👉': 'nlt/act/tap', '👆': 'nlt/act/tap', '🫵': 'nlt/act/tap', '🫴': 'nlt/act/grab', '💣': 'ic:⚫', '⛶': 'phapp2/landscape', '🖱': 'nlt/act/tap',
 '🍼': 'family/bottle', '📑': 'nlt/act/clipboard', '📁': 'nlt/act/clipboard', '📎': 'kit/d25', '🖇': 'kit/i_scissors', '🏟': 'nlt/act/stadium', '🚴': 'nlt/act/bike', '🖨': 'bld/x_pos', '📹': 'ic:📷', '👫': 'phapp/couple', '👪': 'phapp/town', '👨‍👩‍👧': 'phapp/town', '😘': 'emo:4', '🤩': 'emo:13', '🤗': 'emo:20', '🤭': 'emo:5', '🤓': 'emo:15',
 '🚏': 'bld/busstop', '🚘': 'nlt/act/car', '🚐': 'nlt/act/car', '👩': 'folk/fon_h', '🧔': 'folk/juk_h', '🧕': 'folk/sri_h', '👱': 'folk/joe_h', '🥒': 'fish:seacuke', '🥥': 'bld/d_coconut', '🌽': 'bld/ic_corn', '🌶': 'bld/ic_chili', '🍈': 'bld/ic_durian', '🎃': 'bld/cr_pumpkin_4', '🍅': 'bld/cr_tomato_4', '🍓': 'bld/cr_strawberry_4', '🍉': 'bld/cr_watermelon_4',
 '🧴': 'bld/c_toiletry', '🚚': 'bld/v_booth', '🛻': 'nlt/act/car', '🛺': 'bld/v_taxi_side', '🥊': 'ic:👊', '🥞': 'it/kanomkrok', '🎏': 'fish:koi', '⛄': 'pet:snowpup', '🌵': 'bld/f_cactus', '🧣': 'bld/x_fabric', '🔬': 'ic:🔍', '🔭': 'ic:🔍', '🛢': 'bld/tx_barrel', '🔢': 'nlt/act/register', '🗣': 'nlt/act/talk', '😈': 'emo:11',
 '😲': 'emo:8', '😮': 'emo:8', '😬': 'emo:16', '🤯': 'emo:8', '🫣': 'emo:5', '🥱': 'emo:12', '🥶': 'emo:16', '🤕': 'emo:6', '🧐': 'emo:14', '🤷': 'emo:14', '🕸': 'bld/mon_spider', '🕷': 'bld/mon_spider', '👷': 'folk/piak_h', '🧑‍💼': 'folk/kengoff_h', '👩‍💼': 'folk/napa_h', '🤵': 'folk/kengoff_h', '👔': 'nlt/act/shirt', '🏞': 'nlt/act/village', '🎾': 'nlt/act/basketball',
 '👩‍⚕': 'folk/prae_h', '👨‍⚕': 'folk/prae_h', '⚕': 'bld/x_firstaid', '🪤': 'bld/crate', '💅': 'nlt/act/palette', '💄': 'nlt/act/palette', '🎧': 'bld/gi33', '🌐': 'bld/x_globe', '🌍': 'bld/x_globe', '🍌': 'bld/x_fruit', '🍎': 'kit/i_apple', '🍍': 'bld/x_fruit', '🍇': 'bld/x_fruit', '🍑': 'bld/x_fruit', '🍆': 'bld/x_fruit', '🥦': 'ic:🥬',
 '🧻': 'bld/c_napkin', '🏰': 'nlt/act/city', '🏯': 'nlt/act/temple', '🍤': 'it/grilled_fish', '🪶': 'phapp/god', '🫧': 'ic:💧', '🧙': 'folk/shaman_h', '⛱': 'bld/parasol', '🏖': 'bld/deckchair', '🛝': 'bld/o_slide', '🎹': 'bld/x_piano', '🎻': 'bld/f_guitar', '🧖': 'bld/f_bath', '♨': 'bld/f_bath', '🥖': 'bld/i_bread',
 '💹': 'phapp2/stock', '💱': 'phapp2/money', '🏧': 'bld/x_atm', '🚦': 'bld/trafficlight', '🛑': 'no:🔴', '🛟': 'bld/s_buoy', '🪬': 'it/amulet', '🪝': 'nlt/act/rod_idle', '🪖': 'bld/x_helmets', '👂': 'nlt/act/talk', '👚': 'nlt/act/shirt', '👘': 'nlt/act/shirt', '💢': 'emo:10', '🙇': 'emo:19', '🪄': 'nlt/act/sparkle', '🥨': 'bld/i_bread', '🪥': 'bld/c_mop', '🧹': 'nlt/act/broom', '☕': 'nlt/act/coffee', '🧃': 'it/thaitea', '🍹': 'nlt/act/cocktail',
 '🧑‍🎓': 'folk/tonkla_h', '👸': 'folk/chantra_h', '👲': 'folk/oh_h', '💂': 'folk/daengcop_h', '🤠': 'folk/thung_h', '🥟': 'it/meatball', '🥓': 'it/r_pork', '🍖': 'it/steak', '🥩': 'it/r_beef', '🥪': 'bld/i_bread', '🧂': 'it/med_ors', '🚀': 'nb/firework', '🐿': 'pet:squirrel', '🚜': 'bld/x_barrow', '🫘': 'kit/i_seeds', '🎐': 'cem/skylamp', '🗼': 'nlt/act/city',
 '⛩': 'nlt/act/temple', '☸': 'nlt/act/temple', '⚗': 'it/med_flu', '📟': 'bld/x_radio', '🖋': 'ic:📝', '🧦': 'bld/x_fabric', '💯': 'ic:⭐', '🚻': 'bld/f_toilet', '🥅': 'nlt/act/stadium', '🤳': 'ic:📱', '🩻': 'bld/x_xray', '🌫': 'ic:☁️', '⌚': 'ic:⏰', '🫂': 'phapp/couple', '⚓': 'bld/s_boat', '🌡': 'it/med_fever', '💆': 'nlt/act/yoga', '🛌': 'nlt/act/bed',
 '🫀': 'kit/i_heart', '🪚': 'nlt/act/tools', '🥄': 'nlt/act/plate', '🍴': 'nlt/act/plate', '🫙': 'bld/d_jar', '⚰': 'bld/hf_coffin', '🏔': 'bld/s_rocks', '🗿': 'bld/st_lion', '🌇': 'nlt/act/city', '👠': 'bld/x_shoes', '🩴': 'bld/x_shoes', '💑': 'phapp/couple', '👎': 'no:👍', '🟩': 'ic:🟢', '🟦': 'ic:🔴#5a9be8', '🟥': 'ic:🔴', '⬛': 'ic:⚫', '⬜': 'ic:⚪', '🔷': 'kit/i_gem',
 '🐴': 'bld/st_horse', '🐎': 'bld/st_horse', '🐒': 'bld/st_machanu', '🐘': 'bld/st_elephant', '🦢': 'bld/d_swan', '🦀': 'fish:crab', '🐍': 'fish:serpent', '🦑': 'fish:squid', '🐙': 'fish:octopus', '🦐': 'fish:shrimp', '🐋': 'fish:moonwhale', '🪼': 'fish:jellyfish', '🦞': 'fish:lobster', '🦇': 'bld/mon_bat', '🐀': 'bld/mon_rat', '🐂': 'pet:buffalo', '🛸': 'pet:ufo', '🤖': 'pet:mechacat',
 '🐼': 'pet:panda', '🦊': 'pet:fox', '🦉': 'pet:snowowl', '🦌': 'pet:fawn', '🐰': 'pet:rabbit', '🐦': 'pet:parrot', '🧚': 'cem/n_firefly', '🎂': 'it/bk_bday', '📿': 'tools/thug1', '🔪': 'nlt/act/knife', '🌎': 'bld/x_globe', '🧞': 'pet:golem', '🧜': 'fish:seaemperor', '🎳': 'bld/ad_claw', '🦴': 'bld/tx_bones', '🥧': 'it/bk_cheese', '🏴‍☠': 'phapp2/gang', '👾': 'pet:alienblob',
 '⛵': 'bld/s_sail', '🐛': 'phapp2/bug', '🔤': 'nlt/act/talk', '🛣': 'nlt/act/map', '🔘': 'ic:⚪', '🕛': 'ic:⏰', '🕑': 'ic:⏰', '🪓': 'kit/i_axe', '🎛': 'hud/settings', '🤬': 'emo:11', '👨‍🏫': 'folk/prasert_h', '🧑‍⚕': 'folk/prae_h', '🤐': 'emo:14', '🔻': 'ic:📉', '🔺': 'ic:📈',
}
MAP.update({e: 'own:' + n for n, s in dict(cart='🛒', paper='📄', rename='✏ ✍', bike='🚲', extinguisher='🧯', chatlove='💌', mail='✉ 📨 📩', naga='🐉 🐲', stew='🍲', scissors='✂', hook='🪝', virus='🦠 🫁', pulse='💓 🫀', biohazard='☣', zombie='🧟', brain='🧠',
  run='🏃', thread='🧵 🧶', walk='🚶 👣', book='📔 📕', hall='🏛', horn='📢 📣 📯', film='🎬 🎞', angel='😇 👼', leaves='🍂 🍁', plant='🪴', ticket='🎟 🎫', durian='🍈', cave='🕳', tarot='🎴', claw='🪅', bus99='🚍', e2='😜', e4='😘', e5='☺', e6='😢 🥺 🥲 🥹', e9='😵', e10='😠', e13='🤩', e16='😅', e22='🫰').items() for e in s.split()})
# 🎨 1 Jan: the game's bright pictures take the place of the older, duller ones (user: one set). Codex's emoji sheets (cut_icons.py) win over this list, the owner's 100 icons over both
NEW = dict(x.split('=') for x in '''👗=lbi/outfit 🏦=nlt/act/bank 🧺=nlt/act/basket 🏀=nlt/act/basketball 📚=nlt/act/books 🚗=nlt/act/car 🏙=nlt/act/city 📋=nlt/act/clipboard 🍸=nlt/act/cocktail 🧁=nlt/act/cupcake 🎲=nlt/act/dice 🚪=nlt/act/door
 🏡=nlt/act/estate 🎡=nlt/act/ferris 🎓=nlt/act/grad 🏋=nlt/act/gym 🔨=nlt/act/hammer 🏒=nlt/act/hockey 🏥=nlt/act/hospital 🏠=nlt/act/house 🕹=nlt/act/joystick 🪔=nlt/act/lamp 🏮=nlt/act/lantern
 🛗=nlt/act/lift 🪷=nlt/act/lotus 🎤=nlt/act/mic 🍜=nlt/act/noodle 🏢=nlt/act/office 🍳=nlt/act/pan 🐾=nlt/act/paw 🍽=nlt/act/plate 🐶=nlt/act/puppy 🏎=nlt/act/racecar 🎣=nlt/act/rod_idle 🏬=nlt/act/shop
 🪧=nlt/act/sign 🚨=nlt/act/siren 🎰=nlt/act/slot 🛋=nlt/act/sofa 🪜=nlt/act/stair 🧸=nlt/act/teddy 🛕=nlt/act/temple 🌳=nlt/act/tree 🏆=nlt/act/trophy 💒=nlt/act/wedding 🎄=nlt/act/xmas
 🎠=nlt/act/carousel 👕=nlt/act/shirt 🥬=items2/veg_lettuce 🌾=items2/rice 🥕=items2/carrot 🍛=items2/kaprao 🍱=items2/bento 🥤=items2/thaitea 🍞=items2/bk_bread 🥐=items2/bk_croissant
 🍰=items2/bk_coconut 🎂=items2/bk_bday 🥛=items2/r_milk 🥚=items2/r_egg 🍋=items2/veg_lime 🍊=items2/veg_orange 🍖=items2/steak 🍨=items2/icecream 💊=items2/painkiller ☂=items2/umbrella 🪵=items2/wood
 🍡=items2/luukchup 🍿=items2/popcorn 🎈=items2/balloon 🧧=items2/amulet 🐚=items2/shell 🍯=items2/namlamyai 🐟=items2/koi 🍩=items2/bk_donut 📿=items2/malai 🍫=items2/choco 🌽=items2/corn
 🌶=items2/chili 🍅=items2/tomato 🍓=items2/strawberry 🍉=items2/watermelon 🎃=items2/pumpkin 🌻=items2/sunflower 🪙=hud/coin 💎=hud/gem ⚡=hud/energy ❤=hud/heart 🌙=hud/moon ⚙=hud/settings 🗑=hud/trash
 🎒=hud/bag 💼=hud/work 📱=hud/phone 🚌=hud/bus ⭐=hud/exp 🔍=prof/g_detective ✨=prof/i_aura 🔮=prof/i_persona ⚱=prof/g_undertaker 📤=prof/i_share 📘=prof/i_album 🏴=prof/i_gang 👮=prof/c_police
 🐄=prof/c_rancher 🩺=prof/g_doctor 🛠=prof/g_workshop 🌠=prof/i_dream 📝=prof/i_rename 🏅=prof/i_title 💰=prof/i_money 🛵=prof/c_rider 🕵=prof/c_detective 👨‍🍳=prof/c_chef 🧑‍🍳=prof/c_chef
 👩‍🏫=prof/g_teacher 👨‍🏫=prof/g_teacher 🧹=prof/g_templeboy 📸=prof/g_photographer 💻=prof/g_office
 🍎=items2/veg_apple 🍍=items2/veg_pineapple 🍇=items2/veg_grape 🍑=items2/veg_peach 🍆=items2/veg_eggplant 🥒=items2/veg_cucumber 🥥=items2/veg_coconut 🦐=items2/shrimp 🦑=items2/squid 🐙=items2/octopus
 🦞=items2/lobster 🐬=items2/dolphin 🪲=items2/isopod 🍣=items2/salmon_steak 🍢=items2/meatball 🍥=items2/bk_coconut 🫐=items2/bk_cheese 🎋=items2/rod_bamboo 💃=nlt/act/dance 🚏=hud/home 🧍=hud/walk'''.split())
AFTER = {'👦': 'cx:🧒', '🤵': 'cx:🧑‍💼', '👨‍⚕': 'cx:👩‍⚕', '🧑‍⚕': 'cx:👩‍⚕', '🪣': 'cx:🧽', '🌍': 'cx:🌐', '🌎': 'cx:🌐', '🫂': 'cx:👫', '💑': 'cx:👫', '👨‍👩‍👧': 'cx:👪', '⬇': 'rot:180', '⬅': 'rot:90', '➡': 'rot:270', '🟢': 'ic:🔴#4fbf4a', '⚫': 'ic:🔴#5a5560', '🟡': 'ic:🔴#f5c02c', '⚪': 'ic:🔴#e9e6e2', '🎶': 'cx:🎵', '🕐': 'cx:⏰', '❔': 'cx:❓', '🏵': 'prof/i_frame', '🍊': 'items2/veg_orange', '🍌': 'cx:🍊'}   # made from the new ones: turned arrows, dots in other colours; the sheet's 🍊 is a bowl of fruit
OWN = {e: n for n, s in dict(sun='☀️', bell='🔔', lock='🔒', cycle='🔄', mappin='📍', chat='💬', shake='🤝', scroll='📜', key0='🔑', scissors='💈', shoe='👟', gift='🎁', camera='📷', e0='😊', e5='🙂', e1='😂', e7='😭', e11='😡', e12='😴', e8='😱', e3='😍', e17='😎', e14='🤔', e20='👋', e18='👍', e19='🙏',
  e23='👏', e21='✌️', e15='💡', rain='🌧️', snow='❄️', night='🌃', sunset='🌅', haunted='🏚️', skull='💀', skullblood='☠️', vaccine='💉', chair='🪑', chest='🧳').items() for e in s.split()}   # drawn over their old cells among the first 240
EM = re.compile('(?:[\U0001F1E6-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u23E9-\u23FF\u231A\u231B]\ufe0f?[\U0001F3FB-\U0001F3FF]?(?:\u200d[\U0001F1E6-\U0001FAFF\u2600-\u27BF]\ufe0f?)*)')
SIGNS = set('✓✕✗✔✖★☆✦✧➜➤☐☑❯❮♀♂♪♫⚀⚁⚂⚃⚄⚅♠♦♣♥♟⚥⚛☰⚠⏸⏹⏭⏵▶➡')   # letters of the font, not pictures
bare = lambda e: e.replace('\ufe0f', '')

def hud_words():   # the emoji public/noemoji.js already turns into HUD pictures
    s = open(ROOT + '/public/noemoji.js').read(); return set(re.findall(r"'([^']{1,4})': '[\w/]+'", s[s.index('const ICO'):s.index('const IRE')]))

def left(have):
    c = collections.Counter()
    for f in glob.glob(ROOT + '/public/*.js') + [f for f in glob.glob(ROOT + '/server/*.js') if '.test.' not in f]:
        if re.search(r'/(lang\w*|news|godview|possess|noemoji)\.js', f): continue
        for l in open(f):
            for e in EM.findall(re.sub(r'(^|\s)//.*', '', l)):
                e = bare(e)
                if e not in have and e[0] not in SIGNS and not re.search('[\U0001F1E6-\U0001F1FF\U0001F3FB-\U0001F3FF]', e): c[e] += 1
    return c

def main():
    J = json.load(open(A + 'icons.json')); old = {bare(k): v for k, v in J['map'].items() if v < BASE}
    if '--left' in sys.argv:
        c = left({bare(k) for k in J['map']} | {bare(k) for k in hud_words()}); print(len(c), 'without a picture:', ' '.join(f'{k}{n}' for k, n in c.most_common())); sys.exit(any(n > 2 for n in c.values()))
    own = json.loads(subprocess.check_output(['node', '-e', "const D=require('./server/data'),o={};for(const[k,p]of Object.entries(D.PETS))o[p.icon]??='pet:'+k;for(const i of Object.values(D.ITEMS))if(i.img)o[i.icon]??=i.img;else if(i.spr)o[i.icon]??=i.spr.replace(/^fish_/,'fish:');console.log(JSON.stringify(o))"], cwd=ROOT))
    want = {bare(k): v for k, v in own.items() if k}; want.update({bare(k): v for k, v in MAP.items()}); mine = {bare(e) for e in OWN} | {e for e, v in want.items() if v.startswith('own:')}
    want = {e: 'items2/' + v[3:] if v.startswith('it/') and os.path.exists(f'{A}items2/{v[3:]}.webp') else v for e, v in want.items()}   # the bag's own pictures
    codex = cut_icons.emoji(); new = {e: v for e, v in {**NEW, **{e: 'cx:' + e for e in codex}}.items() if e not in mine}; new = {**{e: v for e, v in new.items() if e not in AFTER}, **AFTER}; want.update({e: v for e, v in new.items() if e not in old})
    im = Image.open(ROOT + '/tools/sheets/icons_base.webp').convert('RGBA')   # the 240 drawn ones, as drawn
    for e, n in OWN.items(): i = old[bare(e)]; im.paste(own_ic(n, C, pad=1), (i % 16 * C, i // 16 * C))
    pets = Image.open(A + 'pets.webp').convert('RGBA'); pj = json.load(open(A + 'pets.json'))['pets']; sj = {**json.load(open(A + 'shift/shift.json')), 'mug': ['bartender', 708, 0, 190, 232]}
    cell = lambda i, s=im: s.crop((i % 16 * C, i // 16 * C, i % 16 * C + C, i // 16 * C + C))
    strip = {k: (Image.open(A + f).convert('RGBA'), s, w) for k, f, s, w in (('emo', 'emotes.webp', 96, 6), ('hnt', 'haunt_items.webp', 64, 9))}
    def pic(s):
        k, _, v = s.partition(':')
        if k == 'own': return own_ic(v, 128)
        if k == 'cx': return codex[v]
        if k == 'rot': return codex['⬆'].rotate(int(v), expand=True)
        if k == 'pet': return pets.crop((0, pj[v]['row'] * C, C, pj[v]['row'] * C + C))
        if k == 'baby': t = Image.open(A + 'family/baby.webp').convert('RGBA'); return t.crop((0, 0, t.width // 3, t.height // 4))
        if k == 'fish': return Image.open(f'{A}fish/{v}.webp').convert('RGBA')
        if k in strip: t, z, w = strip[k]; i = int(v); return t.crop((i % w * z + 1, i // w * z + 1, i % w * z + z - 1, i // w * z + z - 1))
        if k == 'no':
            b = cell(old[bare(v)]) if bare(v) in old else pic(want[bare(v)]); d = ImageDraw.Draw(b); d.line((10, 54, 54, 10), fill=(74, 16, 20, 255), width=11); d.line((11, 53, 53, 11), fill=(224, 52, 52, 255), width=6); return b
        if k in ('ic', 'sft'):
            e, _, c = v.partition('#')
            if k == 'sft': n, x, y, w, h = sj[e]; b = Image.open(f'{A}shift/{n}.webp').convert('RGBA').crop((x, y, x + w, y + h))
            else: b = cell(old[bare(e)])
            if c:   # the same shape in another colour: its light and dark kept
                r = [int(c[i:i + 2], 16) for i in (0, 2, 4)]; px = b.load()
                for y in range(b.height):
                    for x in range(b.width):
                        p = px[x, y]; hi, lo = max(p[:3]), min(p[:3])
                        if p[3] and hi - lo > (60 if k == 'ic' else 24): t = hi / 235; w = lo / 255 * (.55 if k == 'ic' else .25); px[x, y] = tuple(min(255, int(q * t * (1 - w) + 255 * w)) for q in r) + (p[3],)
            return b
        f = f'{A}{s}.webp'; return Image.open(f if os.path.exists(f) else f"{ROOT}/tools/sheets/emo_kit/{s.split('/')[-1]}.webp").convert('RGBA')   # emo_kit = pictures no page shows any more, only as an emoji
    def small(p): p = p.crop(p.getchannel('A').point(lambda a: 255 * (a > 24)).getbbox()); k = (C - 4) / max(p.size); return p.convert('RGBa').resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS).convert('RGBA')
    for e, v in new.items():   # over their old cells among the 240
        if e in old: p = small(pic(v)); q = Image.new('RGBA', (C, C)); q.paste(p, ((C - p.width) // 2, (C - p.height) // 2)); im.paste(q, (old[e] % 16 * C, old[e] // 16 * C))
    seen, out, bad = {}, dict(J['map']), []
    out = {k: v for k, v in out.items() if v < BASE}; cells = []
    for e, s in want.items():
        if e in old and e not in MAP or e[0] in SIGNS: continue
        if s.startswith('ic:') and '#' not in s and bare(s[3:]) in old: out[e] = old[bare(s[3:])]; continue
        if s not in seen:
            try: p = pic(s)
            except (FileNotFoundError, KeyError) as x: bad.append(f'{e} {s} {x}'); continue
            bb = p.getchannel('A').point(lambda a: 255 * (a > 24)).getbbox(); p = p.crop(bb); k = (C - 4) / max(p.size); p = p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS)
            q = Image.new('RGBA', (C, C)); q.paste(p, ((C - p.width) // 2, (C - p.height) // 2)); seen[s] = BASE + len(cells); cells.append(q)
        out[e] = seen[s]
    rows = -(-(BASE + len(cells)) // 16); big = Image.new('RGBA', (16 * C, rows * C)); big.paste(im, (0, 0))
    for i, q in enumerate(cells): i += BASE; big.paste(q, (i % 16 * C, i // 16 * C))
    big.save(A + 'icons.webp', quality=74, alpha_quality=80, method=6); J.update(rows=rows, map=out); json.dump(J, open(A + 'icons.json', 'w'), ensure_ascii=False)
    print(len(cells), 'pictures for', len(out) - len(old), 'emoji,', rows, 'rows,', os.path.getsize(A + 'icons.webp') // 1024, 'KB'); [print('!!', b) for b in bad]

if __name__ == '__main__': main()
