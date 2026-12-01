# tools/logo/make_icon.py: app icons (192/512) from icon_src.jpg (AI picture: the tile on a purple backdrop)
# cut the tile with its navy outline; the purple backdrop in the round corners becomes see-through
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
im = Image.open('tools/logo/icon_src.jpg').convert('RGB').crop((309, 309, 1739, 1739)); a = np.asarray(im).astype(int)
purple = (abs(a[..., 0] - 133) < 30) & (abs(a[..., 1] - 133) < 30) & (abs(a[..., 2] - 172) < 30)
lab, _ = ndimage.label(purple); e = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
al = Image.fromarray(((~np.isin(lab, list(e))) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
t = im.convert('RGBA'); t.putalpha(al)
for n in (512, 192): t.resize((n, n), Image.LANCZOS).save(f'public/assets/ui/icon{n}.png')
