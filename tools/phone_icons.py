"""Cut the 22 phone-app icons sheet (12 Dec) into public/assets/phapp/<id>.webp (160px max side, transparent).
Run: python3 tools/phone_icons.py <sheet.jpg>   Labels under each icon are left out (icon bands only)."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, 'tools'); from matte import matte, bbox
ROWS = [  # (y0, y1) of the icon band in the 1500x2000 layout, names left to right
    ((285, 528), ['quest', 'call', 'mail', 'friends', 'lifebook']),
    ((630, 870), ['stall', 'bill', 'stock', 'events', 'vote']),
    ((975, 1226), ['town', 'couple', 'gang', 'wardrobe']),
    ((1330, 1570), ['aquarium', 'pets', 'rewards', 'bus99']),
    ((1665, 1898), ['ads', 'settings', 'landscape', 'god'])]
src = Image.open(sys.argv[1]).convert('RGB'); k = src.width / 1500
im = np.asarray(src)
bg = np.median(im[:10].reshape(-1, 3), 0)
for (y0, y1), names in ROWS:
    Y0, Y1 = int(y0 * k), int(y1 * k); band = im[Y0:Y1]
    d = np.abs(band.astype(int) - bg).sum(2) > 45
    cl, cn = nd.label(d); H = band.shape[0]   # bits of the Thai labels (tone marks) poking into the band: small blobs at its bottom
    for i, sl in enumerate(nd.find_objects(cl), 1):
        if sl[0].start > H * .78 and (cl[sl] == i).sum() < 2500 * k * k and sl[1].stop - sl[1].start < 45 * k: band = band.copy() if not band.flags.writeable else band; band[sl][cl[sl] == i] = bg; d[sl][cl[sl] == i] = False
    lab, n = nd.label(nd.binary_dilation(d, iterations=int(12 * k)))
    objs = sorted([s for s in nd.find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 20000 * k * k], key=lambda s: s[1].start)
    assert len(objs) == len(names), (names, len(objs))
    for name, s in zip(names, objs):
        pad = 6; ys, xs = slice(max(s[0].start - pad, 0), s[0].stop + pad), slice(max(s[1].start - pad, 0), s[1].stop + pad)
        a = matte(band[ys, xs], bg=bg, holes=9000 if name == 'settings' else 0)
        al, an = nd.label(a[..., 3] > 6); h = a.shape[0]   # last label crumbs: tiny specks in the bottom strip
        for i, sl in enumerate(nd.find_objects(al), 1):
            if sl[0].start > h * .8 and (al[sl] == i).sum() < a[..., 3].size * .004: a[sl][al[sl] == i] = 0
        b = bbox(a); a = a[b[1]:b[3], b[0]:b[2]]
        o = Image.fromarray(a); o.thumbnail((160, 160), Image.LANCZOS)
        o.save(f'public/assets/phapp/{name}.webp', quality=90, method=6); print(name, o.size)
