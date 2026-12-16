"""Cells of the ground sheet (tools/sheets/ground_cozy.jpg, 1254x1254, 16 Dec): 4 x 4 textures, no gaps.
row 0 grass, tuft grass, flower grass, dark grass · 1 orange dirt, red dirt, grey flagstones, red brick
row 2 planks, cream flagstones, sand, gravel · 3 water, dark soil, mossy flagstones, grass with leaves"""
import os
from PIL import Image
G = Image.open(os.path.join(os.path.dirname(__file__), 'sheets', 'ground_cozy.jpg')).convert('RGB')
N = 4; C = G.width / N; IN = 8   # inset: the seams between cells stay out
def cell(row, col, size=96):
    x, y = round(col * C) + IN, round(row * C) + IN; s = round(C) - 2 * IN
    return G.crop((x, y, x + s, y + s)).resize((size, size), Image.LANCZOS)
