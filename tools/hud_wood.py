"""Cut the wooden HUD sheet (same style as the login: honey wood, vines, cream paper; 1752x2336, boxes on a 1500-wide view)
-> public/assets/hudw/*.webp.   Usage: python3 -I tools/hud_wood.py <hud_sheet.jpg>"""
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from matte import matte, bbox
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'hudw'); os.makedirs(OUT, exist_ok=True)
S = Image.open(sys.argv[1]).convert('RGB'); k = S.width / 1500

def cut(box, pad=6):
    x0, y0, x1, y1 = box
    c = S.crop((int(x0 * k) - pad, int(y0 * k) - pad, int(x1 * k) + pad, int(y1 * k) + pad))
    a = matte(np.array(c), holes=60); b = bbox(a); return a[b[1]:b[3], b[0]:b[2]]

def hollow(a, cy):
    # make the paper inside a ring see-through (cy = centre height as a share of the piece)
    from scipy import ndimage
    h, w = a.shape[:2]; rgb = a[..., :3].astype(np.float32); c = rgb[int(h * cy), w // 2]
    lab, _ = ndimage.label(np.abs(rgb - c).sum(2) < 60); m = lab == lab[int(h * cy), w // 2]
    soft = ndimage.gaussian_filter(ndimage.binary_dilation(m, iterations=2).astype(np.float32), 1)
    a = a.copy(); a[..., 3] = (a[..., 3] * (1 - soft)).astype(np.uint8); return a

def save(name, a, scale):
    im = Image.fromarray(a, 'RGBA'); w, h = im.size
    im = im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=88, method=6); print(name, im.size)

save('board', cut((100, 72, 1399, 531)), .4)      # status / quest boxes (border-image)
save('ring', hollow(cut((177, 565, 617, 1057)), .4), .4)      # portrait ring + name plank
save('bar', cut((749, 580, 1356, 673)), .4)       # empty bar trough
save('square', cut((101, 1108, 690, 1700)), .4)   # minimap frame
save('plaque', cut((750, 1155, 1081, 1360)), .4)  # clock
save('big', cut((1130, 1144, 1357, 1371)), .6)    # action button
save('knob', cut((1134, 1474, 1263, 1603)), .7)   # joystick knob
save('disc', cut((142, 1735, 310, 1903)), .6)     # round buttons
