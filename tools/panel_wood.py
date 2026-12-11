"""Panel pieces from the wooden window sheet (login style; 1752x2336, boxes on a 1500-wide view) -> public/assets/hudw/.
frame.webp = corners + beams + posts JOINED into one 9-slice picture (corners as drawn, edges = one beam/post, repeated by CSS).
Usage: python3 -I tools/panel_wood.py <panel_sheet.jpg>   (prints the border-image slice numbers)"""
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from matte import matte, bbox
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'hudw'); os.makedirs(OUT, exist_ok=True)
S = Image.open(sys.argv[1]).convert('RGB'); k = S.width / 1500

def piece(box):   # matted piece at 1500-view scale, same top-left as box
    x0, y0, x1, y1 = box; p = 8
    c = np.array(S.crop((int(x0 * k) - p, int(y0 * k) - p, int(x1 * k) + p, int(y1 * k) + p)))
    im = Image.fromarray(matte(c, holes=60), 'RGBA').resize((x1 - x0 + 2 * round(p / k), y1 - y0 + 2 * round(p / k)), Image.LANCZOS)
    return im, round(p / k)

def save(name, im, scale):
    b = bbox(np.array(im)); im = im.crop(b)
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=88, method=6); print(name, im.size)

# --- frame: wood outer box is x 145..1355, y 115..1005 on the sheet; pieces are pasted edge to edge
M, L, T, R, B, BEAM, POST = 50, 307, 249, 308, 250, 509, 301
W, H = M * 2 + L + BEAM + R, M * 2 + T + POST + B
cv = Image.new('RGBA', (W, H))
def put(box, x, y):  # x,y = where the box's top-left goes in canvas coords
    im, p = piece(box); cv.alpha_composite(im, (x - p, y - p))
put((495, 114, 1004, 196), M + L, M - 1)                      # top beam
put((495, 924, 1004, 1005), M + L, M + T + POST + B - 81)      # bottom beam
put((144, 409, 223, 710), M - 1, M + T)                        # left post
put((1276, 409, 1355, 710), M + L + BEAM + R - 79, M + T)      # right post
put((100, 72, 452, 364), M + (100 - 145), M + (72 - 115))      # corners last, over the beam ends
put((1047, 115, 1355, 364), M + L + BEAM, M)
put((145, 755, 453, 1005), M, M + T + POST)
put((1046, 755, 1402, 1051), M + L + BEAM + R - (1355 - 1046), M + T + POST)
Z = .39
cv = cv.resize((round(W * Z), round(H * Z)), Image.LANCZOS); cv.save(os.path.join(OUT, 'frame.webp'), quality=90, method=6)
print('frame', cv.size, 'slice T R B L =', round((M + T) * Z), round((M + R) * Z), round((M + B) * Z), round((M + L) * Z), 'margin', round(M * Z))
# --- other pieces
save('title', piece((143, 1097, 1100, 1290))[0], .3)
save('x', piece((1171, 1101, 1355, 1285))[0], .4)
save('tab_on', piece((144, 1359, 717, 1498))[0], .3)
save('tab_off', piece((781, 1358, 1356, 1498))[0], .3)
save('slot', piece((143, 1565, 491, 1913))[0], .3)
save('slot_on', piece((576, 1565, 923, 1913))[0], .3)
save('paper', piece((1010, 1567, 1354, 1911))[0], .6)
