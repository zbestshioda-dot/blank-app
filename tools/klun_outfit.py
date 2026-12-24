"""พี่คลื่น's clothes (nobody can buy them): the open summer shirt without its flowers, bare chest in place of the vest, navy shorts, a whistle on a red cord.
Made from public/assets/pchar/ssummer.webp -> klun.webp (same frames, same masks); run again after ssummer changes, then bump CH_V."""
from PIL import Image
import numpy as np
from scipy import ndimage
P = 'public/assets/pchar/'; W, H = 126, 120
im = np.asarray(Image.open(P + 'ssummer.webp').convert('RGBA')).copy(); a = im.astype(int)
for r in range(im.shape[0] // H):
    c = a[r * H:r * H + H, :W]; R, G, B, A = (c[..., i] for i in range(4)); yy, xx = np.mgrid[:H, :W]; k = r % 8
    body = (A > 60) & (yy >= 76); lum = (R + G + B) / 3; skin = im[r * H:r * H + H, 6 * W:7 * W, 3] > 100
    vest = body & (yy < 104) & (np.abs(R - B) < 34) & (lum > 165) & ~skin
    khaki = body & (yy >= 102) & (yy < 112) & (G - B > 18) & (R - G < 46) & (R - B > 30) & (lum > 60) & (lum < 200)
    top = body & (yy >= (87 if k in (3, 4) else 84)) & (yy < 105) & ~khaki & ~vest
    cream = top & (G - B > 14) & (R - G < 34) & (lum > 185)
    cloth = ndimage.binary_closing(cream, iterations=3) & top & (lum > 95)   # the flowers inside the cream go with it
    flower = ndimage.binary_dilation(cream, iterations=4) & top & (R > 165) & (B < 128) & (R - G > 48)
    cloth |= ndimage.binary_dilation(flower, iterations=1) & top & (lum > 120) & ndimage.binary_dilation(cream, iterations=2); flower |= cloth & ~cream
    khaki |= ndimage.binary_closing(khaki, iterations=2) & body & (yy < 112) & (lum > 60)
    out = c.copy()
    fold = cloth & ~flower & (lum < 205)   # two flat tones, no speckles
    out[..., :3] = np.where(cloth[..., None], np.where(fold[..., None], (208, 190, 156), (238, 224, 194)), out[..., :3])
    out[..., :3] = np.where(khaki[..., None], np.array([62, 88, 140]) * np.clip(lum / 165, .6, 1.25)[..., None], out[..., :3])
    out[..., :3] = np.where(vest[..., None], np.array([250, 200, 166]) * np.clip(lum / 245, .82, 1)[..., None], out[..., :3])
    if k < 3 and vest.sum() > 12:   # chest and stomach: one line down, two across; the cord and the whistle
        ys, xs = np.nonzero(vest); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); cx = (x0 + x1) // 2
        def px(x, y, col):
            if vest[y, x]: out[y, x, :3] = col
        for x in range(x0, x1 + 1):
            for y in (y0 + 4, y0 + 7, y0 + 10): px(x, min(y, y1), (224, 160, 126)) if x != cx or y == y0 + 4 else None
        for y in range(y0 + 4, y1 + 1): px(cx, y, (214, 146, 114))
        for i in range(3): px(max(cx - 2 + i, x0), y0 + i, (196, 52, 48)); px(min(cx + 2 - i, x1), y0 + i, (196, 52, 48))
        px(cx, y0 + 3, (196, 204, 214)); px(cx, y0 + 4, (150, 160, 174))
    a[r * H:r * H + H, :W] = out
    m = a[r * H:r * H + H, 6 * W:7 * W]; m[cloth | khaki] = 0; m[vest] = (255, 255, 255, 255)   # the chest takes his skin colour
Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(P + 'klun.webp', 'WEBP', lossless=True, method=6)
Image.fromarray(np.clip(a[:H], 0, 255).astype('uint8')).save(P + 's/klun.webp', 'WEBP', lossless=True, method=6)   # standing still, for windows
