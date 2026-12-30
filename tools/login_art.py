#!/usr/bin/env python3
"""🏡 login page pieces made from the art already in public/assets/login (22 Dec):
  Every piece is drawn at 1 art pixel = 1 css px of the login page, 3 times bigger in the file, with the colours of tools/palette_login.png (skill pixel-art, "a set of pieces"; colours learnt again: --learn)
  frame3.webp  tools/sheets/login_frame3.webp (wood + bougainvillea, cream paper) cut off its cyan ground
  street_p.webp tools/sheets/login_street_p.jpg at 1080x1920
  tab_on/off, i_pad/i_key/i_eye, field.webp, stage.webp: the sheets login_tabs / login_icons / login_stage (30 Dec)
  btn_go/btn_cream(_s).webp: the sheet login_buttons (30 Dec); the logo is tools/logo/logo_thai.py
  field2.webp  the wooden text field without its icon slot (PIN + PIN again share one row on the sign-up tab)
  gifts.webp   what a new player really gets, 3 icons in a row: log cabin, coin, tools (28 px each)
  street_l_soft.webp, street_p_soft.webp   the dusk street out of focus and a bit darker, small: the loading screen's background (no blur filter while the phone is busy loading)
Run: python3 tools/login_art.py"""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from matte import matte
from pixel_set import learn, reduce, load_pal, save_pal
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets')
L = os.path.join(A, 'login')
S = os.path.join(A, '..', '..', 'tools', 'sheets')

def cut(name, tall=100):   # a sheet of pieces on flat cyan -> the pieces, top-left first
    im = Image.open(os.path.join(S, name)); rgba = np.asarray(im) if im.mode == 'RGBA' else matte(np.asarray(im.convert('RGB')), choke=1)   # (RGBA = its ground is cut off already)
    lab, n = ndimage.label(rgba[..., 3] > 128); boxes = [b for b in ndimage.find_objects(lab) if (b[0].stop - b[0].start) > tall]
    boxes.sort(key=lambda b: (b[0].start // 300, b[1].start))
    return [Image.fromarray(rgba[b]) for b in boxes]

def put(n, im):   # a finished piece
    im.save(f'{L}/{n}.webp', lossless=True, method=6); print(n, im.size, os.path.getsize(f'{L}/{n}.webp') // 1024, 'KB')

def slices(im, x, w, cap):   # a wide piece out of a small one: its two ends (cap px of the source, x px in the result) and the middle stretched between
    o = Image.new('RGBA', (w * 8, im.height)); e = im.crop((0, 0, cap, im.height)).resize((x * 8, im.height), Image.BOX); r = im.crop((im.width - cap, 0, im.width, im.height)).resize((x * 8, im.height), Image.BOX)
    o.paste(im.crop((cap, 0, im.width - cap, im.height)).resize(((w - 2 * x) * 8, im.height), Image.BOX), (x * 8, 0)); o.paste(e, (0, 0)); o.paste(r, ((w - x) * 8, 0)); return o

def pieces():   # name -> (source picture, size on the login page in css px)
    p = {}
    # tools/sheets/login_frame3.webp: the user's picture on flat cyan (30 Dec); beams stay plain between the corner flowers, so 9-slice 76 (228 in the file) all round
    p['frame3'] = Image.fromarray(matte(np.asarray(Image.open(os.path.join(S, 'login_frame3.webp')).convert('RGB')), choke=3, holes=4000)), (264, 352)
    for n, im in zip(('tab_on', 'tab_off'), cut('login_tabs.webp')): p[n] = im, (152, 39)   # the chosen tab on top, the other below
    pad, key, eye, box = cut('login_icons.webp'); p['i_pad'] = pad, (26, 26); p['i_key'] = key, (26, 26); p['i_eye'] = eye, (34, 34)
    # the text field: the empty box made wide, with a wooden slot for its icon on the left (CSS cuts it 7 7 7 44); field2 = the same without the slot (PIN + PIN again share one row)
    face = pad.getpixel((pad.width // 2, pad.height * 9 // 10 - 20)); wood = box.copy(); w, h = wood.size
    wood.paste(Image.new('RGBA', (w * 74 // 100, h * 74 // 100), face), (w * 13 // 100, h * 13 // 100))
    f = slices(box, 12, 264, box.width // 4); o = Image.new('RGBA', (304 * 8, h)); o.paste(f, (40 * 8, 0)); o.paste(wood.resize((41 * 8, h), Image.BOX), (0, 0))
    p['field'] = o, (304, 42); p['field2'] = slices(box, 12, 60, box.width // 4), (60, 42)
    # tools/sheets/login_stage.jpg: the shop street behind the little people above the tabs
    im = Image.open(os.path.join(S, 'login_stage.jpg')).convert('RGB'); w, h = im.size; p['stage'] = im.crop((0, round(h * .19), w, round(h * .87))), (328, 96)
    # tools/sheets/login_buttons.webp: the main plank (orange) over the other (cream), a flower at each end; _s = the same without flowers (half width, small buttons)
    for n, im in zip(('btn_go', 'btn_cream'), cut('login_buttons.webp')):
        a = np.asarray(im).copy(); h, w = a.shape[:2]; clean = np.median(a[:, 300:w - 300], axis=1).astype(np.uint8)[:, None]
        b = a.copy(); b[40:h - 46, 25:275] = clean[40:h - 46]; b[40:h - 46, w - 275:w - 25] = clean[40:h - 46]
        p[n] = im, (266, 45); p[n + '_s'] = Image.fromarray(b), (266, 45)
    o = Image.new('RGBA', (168, 56))
    for i, q in enumerate(['bld/hu_1.webp', 'nb/coin.webp', 'bld/x_toolbox.webp']):
        im = Image.open(f'{A}/{q}').convert('RGBA'); im = im.crop(im.getbbox()); k = 52 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        o.alpha_composite(im, (i * 56 + (56 - im.width) // 2, 54 - im.height))
    p['gifts'] = o, (84, 28)
    # tools/sheets/login_loadbar.webp (cut off its cyan by agent-sprite-forge's soft_matte): the loading screen's bar (CSS cuts 56 at each end) and its gold (3 at each end)
    bar, gold = sorted(cut('login_loadbar.webp', 20), key=lambda i: -i.height); p['loadbar'] = slices(bar, 56, 160, 196), (160, 46); p['loadfill'] = slices(gold, 3, 40, 9), (40, 14)
    return p

def street():  # tools/sheets/login_street_p.jpg: the user's dusk street for tall screens (30 Dec)
    Image.open(os.path.join(S, 'login_street_p.jpg')).convert('RGB').resize((1080, 1920), Image.LANCZOS).save(f'{L}/street_p.webp', quality=86, method=6)
    print('street_p', os.path.getsize(f'{L}/street_p.webp') // 1024, 'KB')

def soft():
    for n, blur, w in (('street_l', 4.5, 640), ('street_p', 6.5, 400)):
        im = Image.open(f'{L}/{n}.webp').convert('RGB').filter(ImageFilter.GaussianBlur(blur))
        ImageEnhance.Brightness(im).enhance(.85).resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{L}/{n}_soft.webp', quality=94, method=6); print(n + '_soft', os.path.getsize(f'{L}/{n}_soft.webp') // 1024, 'KB')
if __name__ == '__main__':
    p = pieces(); P = os.path.join(S, '..', 'palette_login.png')
    if '--learn' in sys.argv or not os.path.exists(P): save_pal(learn([im for im, _ in p.values()] + [Image.open(os.path.join(S, '..', 'logo', 'logo_base.webp'))] * 3), P)
    pal = load_pal(P)
    for n, (im, size) in p.items(): put(n, reduce(im, size, pal))
    street(); soft()
