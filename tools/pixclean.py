# clean an AI picture into real pixel art: flood-fill bg from edges, trim+center, downscale + hard alpha, few colours
# usage: python3 tools/pixclean.py in.jpg out.png [size=48] [colors=24] [palette.png]
# as lib: from pixclean import clean; clean(Image.open(p), 48, 24)
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

def unbg(im, tol=40):
    "transparent bg, flood-filled from the edges only (beige inside the item stays)"
    a = np.asarray(im.convert('RGB')).astype(int)
    edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(edge, axis=0)
    near = np.abs(a - bg).sum(2) < tol
    lab, _ = ndi.label(near)
    out = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bgm = np.isin(lab, out[out > 0])
    return Image.fromarray(np.dstack([a, np.where(bgm, 0, 255)]).astype(np.uint8), 'RGBA')

def fit(im, size, pad=1):
    "trim to the object, scale to fit, center in a square"
    im = im.crop(im.getbbox())
    k = (size - 2 * pad) / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.BOX)
    sq = Image.new('RGBA', (size, size))
    sq.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    return sq

def hard_alpha(im, cut=128):
    a = np.asarray(im).copy()
    a[..., 3] = np.where(a[..., 3] >= cut, 255, 0)
    return Image.fromarray(a, 'RGBA')

def quantize(im, colors=24, palette=None):
    "few colours (or snap to a palette image); alpha untouched"
    al = im.getchannel('A')
    rgb = im.convert('RGB')
    if palette:
        pal = Image.open(palette).convert('RGB').quantize(256)
        q = rgb.quantize(palette=pal, dither=Image.Dither.NONE)
    else:
        q = rgb.quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q = q.convert('RGBA'); q.putalpha(al)
    return q

def clean(im, size=48, colors=24, palette=None):
    return quantize(hard_alpha(fit(unbg(im), size)), colors, palette)

if __name__ == '__main__':
    a = sys.argv
    clean(Image.open(a[1]), int(a[3]) if len(a) > 3 else 48,
          int(a[4]) if len(a) > 4 else 24, a[5] if len(a) > 5 else None).save(a[2])
    print('ok', a[2])
