# tools/logo/make_icon.py: app icons (192/512): the waving kid in front of the golden temple roof and the sunset (cut from logo_src.jpg)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
src = Image.open('tools/logo/logo_src.jpg').convert('RGB')
def cut(box, drop_sun=False):   # crop, and make the white (and the sun, if asked) that touches the crop's edge see-through
    im = src.crop(box); a = np.asarray(im).astype(int)
    bg = (a.min(axis=2) > 228) & (a.max(axis=2) - a.min(axis=2) < 22)
    if drop_sun: bg |= (a[..., 0] > 225) & (a[..., 1] > 130) & (a[..., 1] < 205) & (a[..., 2] > 60) & (a[..., 2] < 175) | (a.min(axis=2) > 190) & (a[..., 0] > 235)   # flat sunset orange and its pale rim
    lab, _ = ndimage.label(bg); e = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    al = Image.fromarray(((~np.isin(lab, list(e))) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))
    im = im.convert('RGBA'); im.putalpha(al); return im
N = 1024; t = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(t)
for y in range(N): f = y / N; d.line([(0, y), (N, y)], fill=(int(120 + 130 * f), int(190 + 10 * f), int(230 - 60 * f), 255))   # sky -> warm
d.ellipse((120, 170, 1260, 1310), fill=(250, 170, 100, 255))   # the sun
def put(im, w, x, y): im = im.resize((w, int(w * im.height / im.width)), Image.LANCZOS); t.alpha_composite(im, (x, y))
put(cut((1040, 150, 1720, 625), True), 640, 400, 60)   # temple roof
k = cut((300, 250, 800, 618), True); put(k, 760, -20, N - int(760 * k.height / k.width))   # the kid waving (cut above the letters)
m = Image.new('L', (N, N), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, N - 1, N - 1), 210, fill=255); t.putalpha(m)
for n in (512, 192): t.resize((n, n), Image.LANCZOS).save(f'public/assets/ui/icon{n}.png')
