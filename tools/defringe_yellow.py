"""Remove the yellow / red glow some AI sheets leave round each piece (fake 'transparent' fringe): yellowish pixels near the
transparent area go transparent, then the edge is pulled in 1 px.   python3 tools/defringe_yellow.py in.png out.webp"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
a = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).copy(); r, g, b, al = [a[..., i].astype(int) for i in range(4)]
clear = al < 40; near = ndimage.binary_dilation(clear, iterations=8)
yel = ((r > 150) & (g > 130) & (b < 140) & (r - b > 70) & (np.abs(r - g) < 70)) | ((r > 140) & (g < 90) & (b < 90))   # yellow or red glow
for _ in range(3):   # peel the glow from the outside in
    kill = yel & ndimage.binary_dilation(clear, iterations=2) & near; clear = clear | kill
a[clear, 3] = 0; a[..., 3] = np.minimum(a[..., 3], (ndimage.binary_erosion(a[..., 3] > 40, iterations=1) * 255).astype(np.uint8))
lab, n = ndimage.label(a[..., 3] > 40); sz = ndimage.sum(np.ones(lab.shape), lab, range(1, n + 1))
a[np.isin(lab, np.where(sz < 400)[0] + 1), 3] = 0   # stray specks (red / yellow dots the AI leaves)
Image.fromarray(a).save(sys.argv[2], 'WEBP', quality=90, method=6); print('saved', sys.argv[2])
