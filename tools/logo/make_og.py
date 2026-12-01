# tools/logo/make_og.py: public/og.jpg (1200x630 link preview): the town picture + new logo + Thai name
from PIL import Image, ImageDraw, ImageFont
bg = Image.open('public/assets/ui/login_town.webp').convert('RGBA')
bg = bg.resize((1200, int(bg.height * 1200 / bg.width)), Image.LANCZOS).crop((0, 0, 1200, 630))
l = Image.open('public/assets/ui/logo.webp').convert('RGBA'); lw = 720; l = l.resize((lw, int(l.height * lw / l.width)), Image.LANCZOS)
bg.alpha_composite(l, ((1200 - lw) // 2, 20))
d = ImageDraw.Draw(bg); f = ImageFont.truetype('tools/logo/Chonburi-Regular.ttf', 80)   # the game's title font (Google Fonts, OFL)
x, y = 600, 20 + l.height + 2
d.text((x, y + 7), 'ชีวิตนี้เลือกได้', font=f, anchor='mt', fill='#1d2340', stroke_width=7, stroke_fill='#1d2340')   # the drop under it, like in the game
d.text((x, y), 'ชีวิตนี้เลือกได้', font=f, anchor='mt', fill='#ffd54a', stroke_width=7, stroke_fill='#1d2340')
bg.convert('RGB').save('public/og.jpg', quality=88)
