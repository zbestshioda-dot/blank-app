"""The 7 pictures of the opening (user, 22 Dec 2026): tools/sheets/intro/1..7.jpg (2048 px)
    python3 tools/cut_intro.py     -> public/assets/intro/s1..s7.webp (the scenes, public/newscene.js)
                                      public/assets/intro/mirror.webp (picture 4's mirror alone: the character maker, style.css)
                                      and prints the 7 tiny copies (NS_TINY in public/newscene.js: seen, blurred, until the picture is there)
Then bump NS_V in public/newscene.js and the ?v= of assets/intro/ in public/style.css.
"""
import base64, io, os
import numpy as np
from PIL import Image

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SRC = os.path.join(R, 'tools/sheets/intro'); OUT = os.path.join(R, 'public/assets/intro')
SIZE, Q = 1280, 78

def scenes():
    tiny = []
    for n in range(1, 8):
        im = Image.open(f'{SRC}/{n}.jpg').convert('RGB'); im.resize((SIZE, SIZE), Image.LANCZOS).save(f'{OUT}/s{n}.webp', quality=Q, method=6)
        b = io.BytesIO(); im.resize((20, 20), Image.BOX).save(b, 'webp', quality=60, method=6); tiny.append(base64.b64encode(b.getvalue()).decode())
    return tiny

def mirror():
    """everything inside the frame's own dark outline; the tap in front of its foot is painted over with the plank beside it"""
    a = np.asarray(Image.open(f'{SRC}/4.jpg').convert('RGB')).copy(); x0, y0, x1, y1 = 728, 336, 1320, 1146
    a[1080:1146, 985:1062] = a[1080:1146, 905:982]
    c = a[y0:y1, x0:x1]; dark = c.astype(int).sum(2) / 3 < 118; dark[1132 - y0:] = False   # (under the frame: only its shadow on the wall)
    inside = np.zeros(dark.shape, bool)
    for y in np.where(dark.any(1))[0]:   # the frame bulges outwards everywhere: in each row all between its first and last dark dot
        x = np.where(dark[y])[0]; inside[y, x[0]:x[-1] + 1] = True
    ys, xs = np.where(inside); o = Image.fromarray(np.dstack([c, (inside * 255).astype('uint8')])).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); o.save(f'{OUT}/mirror.webp', quality=88, method=6, exact=False)
    return o.size, (xs.min() + x0, ys.min() + y0)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); t = scenes(); print('mirror', *mirror())
    print('const NS_TINY = [' + ', '.join(f"'{x}'" for x in t) + '];')
    for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(f'{OUT}/{f}') // 1024, 'KB')
