# tools/logo/make_logo.py: logo_src.jpg (AI picture on white) -> public/assets/ui/logo.webp (transparent, trimmed)
# white that touches the border is flood-filled away; a soft edge keeps the outline smooth
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
src = Image.open('tools/logo/logo_src.jpg').convert('RGB'); a = np.asarray(src).astype(int)
white = (a.min(axis=2) > 228) & (a.max(axis=2) - a.min(axis=2) < 22)
lab, _ = ndimage.label(white); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
sizes = ndimage.sum(white, lab, range(1, lab.max() + 1))
big = {i + 1 for i, v in enumerate(sizes) if v > 5000}   # white pockets shut in between the palm, the sun and the letters
bg = np.isin(lab, list(edge | big))
bg = ndimage.binary_opening(bg, iterations=1)
alpha = (~bg).astype(np.uint8) * 255
al = Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(1.2))
out = src.convert('RGBA'); out.putalpha(al)
lab2, n2 = ndimage.label(alpha > 0); sz = ndimage.sum(alpha > 0, lab2, range(1, n2 + 1)); keep = np.isin(lab2, [i + 1 for i, v in enumerate(sz) if v > 3000])   # stray jpeg specks would stretch the box
alpha = np.where(keep, alpha, 0).astype(np.uint8); al = Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(1.2)); out.putalpha(al)
bb = Image.fromarray(alpha).getbbox(); out = out.crop((bb[0] - 8, bb[1] - 8, bb[2] + 8, bb[3] + 8))
out.thumbnail((1100, 1100), Image.LANCZOS)
out.save('public/assets/ui/logo.webp', quality=90, method=6)
print(out.size)
