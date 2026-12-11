"""Split hudw/board.webp into a vine-free 9-slice board (edges tile, never stretched)
plus two corner vine overlays. Run: python3 tools/board_split.py"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
D = 'public/assets/hudw/'
a = np.asarray(Image.open(D + 'board.webp').convert('RGBA')).astype(np.int16)
H, W = a.shape[:2]
r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
green = (g > r + 8) & (g > b + 8) & (al > 40)
white = (r > 235) & (g > 225) & (b > 215) & (al > 40)
near = nd.binary_dilation(green, iterations=6)
pink = (r > 225) & (b > 150) & (g < 215) & (r - b < 90)
vine = green.copy()   # leaves (flowers come from the circles below; loose white specks were wood highlights)
vine = nd.binary_closing(vine, iterations=2)
yy, xx = np.mgrid[:H, :W]
bright = (r + g + b > 600) | (r > 238)
for cx, cy in ((49, 44), (564, 171)):   # the two flowers: petals + centre (+ their ink line), not the wood behind
    disc = (xx - cx) ** 2 + (yy - cy) ** 2 < 14 ** 2
    fl = nd.binary_fill_holes(nd.binary_closing(bright & disc, iterations=2))
    vine |= nd.binary_dilation(fl, iterations=1) & disc
vine = nd.binary_dilation(vine, iterations=1) & (al > 10)
# clean board: the vine-free bottom-left corner (bottom 70 rows, left 300 cols) mirrored into all four corners
q = a[H - 70:, :300]
top = np.concatenate([q[::-1], q[::-1, ::-1]], 1)
bot = np.concatenate([q, q[:, ::-1]], 1)
clean = np.concatenate([top, bot], 0)
Image.fromarray(clean.astype(np.uint8)).save(D + 'board2.webp', quality=92)
# vines: original pixels where vine mask, transparent elsewhere
v = a.copy(); v[..., 3] = np.where(vine, a[..., 3], 0)
for name, box in (('vine_tl', (0, 0, 200, 150)), ('vine_br', (440, 80, W, H))):
    im = Image.fromarray(v.astype(np.uint8)).crop(box)
    bb = im.getbbox(); im = im.crop(bb); im.save(D + name + '.webp', quality=92)
    print(name, 'box', box, 'bbox', bb, 'size', im.size)
