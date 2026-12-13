"""🗜️ python3 tools/img_opt.py [--apply] — shrink game pictures without changing how they look.
Lossless .webp files over 30 KB are re-saved as high-quality lossy webp (quality 90, full alpha) when that is at least
35% smaller; pchar.webp and pchar/ (recoloured by exact pixel colour) are skipped. Without --apply it only prints what it would save.
URLs stay the same, so no code changes are needed."""
import glob, io, os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets')
SKIP = {'pchar.webp', 'gang_hq.webp'}   # gang_hq: the magenta flag is swapped for the gang colour by exact colour
apply = '--apply' in sys.argv
saved = n = 0
for f in sorted(glob.glob(os.path.join(ROOT, '**', '*.webp'), recursive=True)):
    rel = os.path.relpath(f, ROOT)
    if rel in SKIP or rel.startswith('pchar' + os.sep): continue   # character sheets: skin/hair/outfit recolouring reads exact pixel colours
    s = os.path.getsize(f)
    if s < 30 * 1024: continue
    head = open(f, 'rb').read(4096)
    if b'VP8L' not in head[:64] and not (head[12:16] == b'VP8X' and b'VP8L' in head and b'VP8 ' not in head): continue
    im = Image.open(f)
    if getattr(im, 'n_frames', 1) > 1: continue   # animated: leave alone
    im.load(); b = io.BytesIO()
    im.save(b, 'WEBP', quality=90, alpha_quality=100, method=6)
    if b.tell() > s * .65: continue
    n += 1; saved += s - b.tell()
    print(f'{rel}: {s // 1024}K -> {b.tell() // 1024}K')
    if apply: open(f, 'wb').write(b.getvalue())
print(f'{n} files, {saved / 1e6:.1f} MB smaller' + ('' if apply else ' (dry run: add --apply)'))
