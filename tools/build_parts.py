"""Upgrade-part pictures, one per job (lifetown-job-parts-pack zip, transparent 256 px; kept out of the repo).
    python3 tools/build_parts.py <folder with items_256/>
Out: public/assets/parts.webp — 18 cells of 96 px in a row, in the pack's order (index = `pa` in server/gear.js PART_ART).
The rarity colour (grey/yellow/purple/red) is a glow added by CSS (.ptA-y …), so one picture serves all 4 colours."""
import glob, os, sys
from PIL import Image
N = 96
files = sorted(glob.glob(os.path.join(sys.argv[1], 'items_256', 'part_*.png')))
assert len(files) == 18, files
out = Image.new('RGBA', (N * len(files), N))
for i, f in enumerate(files):
    im = Image.open(f).convert('RGBA'); im = im.crop(im.getbbox()); im.thumbnail((N - 6, N - 6), Image.LANCZOS)
    out.paste(im, (i * N + (N - im.width) // 2, (N - im.height) // 2), im)
p = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'parts.webp')
out.save(p, 'WEBP', quality=88, alpha_quality=90, method=6)
print(len(files), 'parts', os.path.getsize(p) // 1024, 'KB')
