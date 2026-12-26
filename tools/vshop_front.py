"""🚗 Dealer shop cards show the warm front-view pictures (user sheet furn_warm5, 18 Dec); in town the cars keep their side/front atlas sprites.
    python3 tools/vshop_front.py   -> public/assets/vshop/<key>.webp (list VSHOP_F in public/panelhome.js)
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from swap_furn_warm import cells, R
from PIL import Image
CELL = {8: 'sports', 9: 'sedan', 10: 'cafe', 11: 'sport', 12: 'vespa', 13: 'bicycle', 14: 'jag', 15: 'pickup'}
out = os.path.join(R, 'public', 'assets', 'vshop'); os.makedirs(out, exist_ok=True)
for k, pic in cells(os.path.join(R, 'tools', 'sheets', 'furn_warm5.jpg')):
    if k not in CELL or pic is None: continue
    f = 120 / pic.height; p = pic.resize((round(pic.width * f), 120), Image.LANCZOS)
    p.save(os.path.join(out, CELL[k] + '.webp'), 'WEBP', quality=88, method=6); print(CELL[k], p.size)
