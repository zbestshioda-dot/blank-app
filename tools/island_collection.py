"""Pack Agent Sprite Forge RGBA exports into the LifeTown WebP atlas.
Source art in tools/art_src/island is model-painted. Only registration and
packing happen here. The player's hair and face use existing summer anchors.
"""
from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path('public/assets/pchar')
SOURCE = Path('tools/art_src/island')
# LifeTown mirrors the other rear step and the right-facing direction.
POSES = (1,0,2,4,3,7,6,8,10,9,11,13,12,16,15,17)


def pack(path, templates):
    src = Image.open(path).convert('RGBA')
    size = src.width // 3
    assert src.size == (size*3, size*6)
    base = Image.new('RGBA', (126,1920))
    for row, index in enumerate(POSES):
        x, y = index % 3 * size, index // 3 * size
        tile = src.crop((x,y,x+size,y+size))
        bounds = tile.getbbox()
        assert bounds and bounds[1] > 0 and bounds[3] < size, (path,index)
        tile = tile.crop(bounds)
        # Anchor the neckline to the game face box, keeping the feet planted.
        height = 79 if row%8 in (0,3,5) else 78
        width = round(tile.width * height / tile.height)
        assert width <= 110
        neck = round(tile.height * (.53 if path.stem == "001" else .485))
        x = (126-width)//2
        y = 120*row+119-height
        upper = tile.crop((0,0,tile.width,neck))
        lower = tile.crop((0,neck,tile.width,tile.height))
        base.paste(upper.resize((width,height-33),Image.Resampling.LANCZOS),(x,y))
        base.paste(lower.resize((width,33),Image.Resampling.LANCZOS),(x,120*row+86))
    pixels = np.asarray(base).astype(int)
    r,g,b,a = pixels.transpose(2,0,1)
    skin = (r>175)&(g>110)&(r-g>20)&(r-g<85)&(g-b>8)&(g-b<60)&(b>88)
    mask = Image.fromarray(np.where(skin,a,0).astype('uint8'))
    for pf, template in templates.items():
        sheet = template.copy()
        sheet.paste(base,(0,0))
        sheet.paste((0,0,0,0),(756,0,882,1920))
        sheet.paste((255,255,255,255),(756,0,882,1920),mask)
        name = f'{pf}island{path.stem}.webp'
        sheet.save(ROOT/name,lossless=True,method=0)
        sheet.crop((0,0,1008,120)).save(ROOT/'s'/name,lossless=True,method=0)


if __name__=='__main__':
    templates = {p:Image.open(ROOT/(p+'ssummer.webp')).convert('RGBA') for p in ('','f')}
    for i in range(1,121):
        pack(SOURCE/f'{i:03}.png',templates)
