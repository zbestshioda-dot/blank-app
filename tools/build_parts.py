"""Upgrade-part pictures, one per job (lifetown-job-parts-pack zip, transparent 256 px; kept out of the repo).
    python3 tools/build_parts.py <folder with items_256/> [more folders…]   (all packs: part_01..part_28)
Out: public/assets/parts.webp — one 96 px cell per part of 96 px in a row, in the pack's order (index = `pa` in server/gear.js PART_ART).
The rarity colour (grey/yellow/purple/red) is a glow added by CSS (.ptA-y …), so one picture serves all 4 colours."""
import glob, os, sys
from PIL import Image
N = 96
files = sorted((f for d in sys.argv[1:] for f in glob.glob(os.path.join(d, 'items_256', 'part_*.png'))), key=os.path.basename)
assert [int(os.path.basename(f)[5:7]) for f in files] == list(range(1, len(files) + 1)), files   # no gaps: the index is the cell
out = Image.new('RGBA', (N * len(files), N))
for i, f in enumerate(files):
    im = Image.open(f).convert('RGBA'); im = im.crop(im.getbbox()); im.thumbnail((N - 6, N - 6), Image.LANCZOS)
    out.paste(im, (i * N + (N - im.width) // 2, (N - im.height) // 2), im)
p = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'parts.webp')
out.save(p, 'WEBP', quality=88, alpha_quality=90, method=6)
print(len(files), 'parts', os.path.getsize(p) // 1024, 'KB')
