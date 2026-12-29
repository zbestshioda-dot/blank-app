#!/usr/bin/env python3
"""🏡 login page pieces made from the art already in public/assets/login (22 Dec):
  frame3.webp  tools/sheets/login_frame3.webp (wood + bougainvillea, cream paper) cut off its cyan ground
  street_p.webp tools/sheets/login_street_p.jpg at 1080x1920
  tab_on/off, i_pad/i_key/i_eye, field.webp, stage.webp: the sheets login_tabs / login_icons / login_stage (30 Dec)
  logo.webp, btn_go/btn_cream(_s).webp: the sheets login_logo + login_thai / login_buttons (30 Dec)
  field2.webp  the wooden text field without its icon slot (PIN + PIN again share one row on the sign-up tab)
  gifts.webp   what a new player really gets, 3 icons in a row: log cabin, coin, tools (56 px each, shown at 24-28)
  street_l_soft.webp, street_p_soft.webp   the dusk street out of focus and a bit darker, small: the loading screen's background (no blur filter while the phone is busy loading)
Run: python3 tools/login_art.py"""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from matte import matte
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets')
L = os.path.join(A, 'login')
S = os.path.join(A, '..', '..', 'tools', 'sheets')

def frame():   # tools/sheets/login_frame3.webp: the user's picture on flat cyan (30 Dec); beams stay plain between the corner flowers, so 9-slice 230 all round
    rgb = np.asarray(Image.open(os.path.join(S, 'login_frame3.webp')).convert('RGB'))
    im = Image.fromarray(matte(rgb, choke=1, holes=4000)).resize((799, 1065), Image.LANCZOS)
    im.save(f'{L}/frame3.webp', quality=88, alpha_quality=95, method=6); print('frame3', os.path.getsize(f'{L}/frame3.webp') // 1024, 'KB')

def street():  # tools/sheets/login_street_p.jpg: the user's dusk street for tall screens (30 Dec)
    Image.open(os.path.join(S, 'login_street_p.jpg')).convert('RGB').resize((1080, 1920), Image.LANCZOS).save(f'{L}/street_p.webp', quality=86, method=6)
    print('street_p', os.path.getsize(f'{L}/street_p.webp') // 1024, 'KB')

def cut(name):   # a sheet of pieces on flat cyan -> the pieces, top-left first
    rgba = matte(np.asarray(Image.open(os.path.join(S, name)).convert('RGB')), choke=1)
    lab, n = ndimage.label(rgba[..., 3] > 128); boxes = [b for b in ndimage.find_objects(lab) if (b[0].stop - b[0].start) > 100]
    boxes.sort(key=lambda b: (b[0].start // 300, b[1].start))
    return [Image.fromarray(rgba[b]) for b in boxes]

def tabs():    # tools/sheets/login_tabs.webp: the chosen tab on top, the other below (30 Dec)
    for n, im, size in zip(('tab_on', 'tab_off'), cut('login_tabs.webp'), ((243, 74), (245, 76))):
        im.resize(size, Image.BOX).save(f'{L}/{n}.webp', quality=92, method=6); print(n, size)

def icons():   # tools/sheets/login_icons.webp: pad, key, eye, empty box; the box also makes the text field with its icon slot (CSS cuts it 14 14 14 82)
    pad, key, eye, box = cut('login_icons.webp')
    for n, im in (('i_pad', pad), ('i_key', key), ('i_eye', eye)):
        im.resize((76, 76), Image.BOX).save(f'{L}/{n}.webp', quality=92, method=6); print(n)
    b = box.resize((97, 97), Image.BOX); o = Image.new('RGBA', (934, 97)); e = 24
    o.paste(b.crop((0, 0, e, 97)), (80, 0)); o.paste(b.crop((e, 0, 97 - e, 97)).resize((934 - 80 - 2 * e, 97), Image.BOX), (80 + e, 0)); o.paste(b.crop((97 - e, 0, 97, 97)), (934 - e, 0))
    wood = box.copy(); w, h = wood.size; face = pad.getpixel((pad.width // 2, pad.height * 9 // 10 - 20))
    wood.paste(Image.new('RGBA', (w * 74 // 100, h * 74 // 100), face), (w * 13 // 100, h * 13 // 100))
    o.paste(wood.resize((82, 97), Image.BOX), (0, 0))
    o.save(f'{L}/field.webp', quality=92, method=6); print('field', o.size)

def stage():   # tools/sheets/login_stage.jpg: the shop street behind the little people above the tabs (30 Dec)
    im = Image.open(os.path.join(S, 'login_stage.jpg')).convert('RGB'); w, h = im.size
    im.crop((0, round(h * .19), w, round(h * .87))).resize((1440, round(1440 * h * .68 / w)), Image.LANCZOS).save(f'{L}/stage.webp', quality=88, method=6)
    print('stage', os.path.getsize(f'{L}/stage.webp') // 1024, 'KB')

def logo():    # tools/sheets/login_logo.webp (the owner's wordmark, 30 Dec) + the Thai name from the logo before it (login_thai.webp, spelled right) on its empty ribbon
    art = Image.fromarray(matte(np.asarray(Image.open(os.path.join(S, 'login_logo.webp')).convert('RGB')), choke=1, holes=10**7))
    th = Image.open(os.path.join(S, 'login_thai.webp')).convert('RGBA'); th = th.resize((860, round(th.height * 860 / th.width)), Image.LANCZOS)
    art.alpha_composite(th, ((art.width - th.width) // 2, 720))
    art = art.crop(art.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()); k = min(1000 / art.width, 612 / art.height)
    art = art.resize((round(art.width * k), round(art.height * k)), Image.LANCZOS); o = Image.new('RGBA', (1000, 612)); o.alpha_composite(art, ((1000 - art.width) // 2, (612 - art.height) // 2))
    o.save(f'{L}/logo.webp', quality=90, alpha_quality=95, method=6); print('logo', art.size, os.path.getsize(f'{L}/logo.webp') // 1024, 'KB')

def buttons(): # tools/sheets/login_buttons.webp: the main plank (orange) over the other (cream), a flower at each end; _s = the same without flowers (half width, small buttons)
    for n, im in zip(('btn_go', 'btn_cream'), cut('login_buttons.webp')):
        a = np.asarray(im).copy(); h, w = a.shape[:2]; clean = np.median(a[:, 300:w - 300], axis=1).astype(np.uint8)[:, None]
        b = a.copy(); b[40:h - 46, 25:275] = clean[40:h - 46]; b[40:h - 46, w - 275:w - 25] = clean[40:h - 46]
        for name, x in ((n, a), (n + '_s', b)):
            Image.fromarray(x).resize((round(w * 108 / h), 108), Image.BOX).save(f'{L}/{name}.webp', quality=92, method=6); print(name, round(w * 108 / h), 108)

def field():
    im = Image.open(f'{L}/field.webp').convert('RGBA'); w, h = im.size; r = im.crop((w - 60, 0, w, h))
    o = Image.new('RGBA', (120, h)); o.paste(ImageOps.mirror(r), (0, 0)); o.paste(r, (60, 0))
    o.save(f'{L}/field2.webp', quality=92, method=6); print('field2', o.size, os.path.getsize(f'{L}/field2.webp'), 'B')

def gifts():
    o = Image.new('RGBA', (168, 56))
    for i, p in enumerate(['bld/hu_1.webp', 'nb/coin.webp', 'bld/x_toolbox.webp']):
        im = Image.open(f'{A}/{p}').convert('RGBA'); im = im.crop(im.getbbox()); k = 52 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        o.alpha_composite(im, (i * 56 + (56 - im.width) // 2, 54 - im.height))
    o.save(f'{L}/gifts.webp', quality=90, method=6); print('gifts', os.path.getsize(f'{L}/gifts.webp'), 'B')

def soft():
    for n, blur, w in (('street_l', 4.5, 640), ('street_p', 6.5, 400)):
        im = Image.open(f'{L}/{n}.webp').convert('RGB').filter(ImageFilter.GaussianBlur(blur))
        ImageEnhance.Brightness(im).enhance(.85).resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{L}/{n}_soft.webp', quality=94, method=6); print(n + '_soft', os.path.getsize(f'{L}/{n}_soft.webp') // 1024, 'KB')
if __name__ == '__main__': frame(); street(); tabs(); icons(); stage(); logo(); buttons(); field(); gifts(); soft()
