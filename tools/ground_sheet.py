"""Cells of the pastel ground sheet (tools/sheets/ground_cozy.jpg, 1752x2336, 15 Dec): 6 bands (grass, dirt/sand, stone, wood, cliff, water) x 2 rows x 10."""
import os
from PIL import Image
G = Image.open(os.path.join(os.path.dirname(__file__), 'sheets', 'ground_cozy.jpg')).convert('RGB')
CX = [54, 220, 386, 552, 719, 885, 1051, 1217, 1383, 1549]; BY = [55, 436, 817, 1197, 1577, 1958]; RY = [0, 171]; CW = CH = 141
def cell(band, c, r, size=96):   # inset a few px so the cell's soft border is left out
    x, y = CX[c] + 4, BY[band] + RY[r] + 6; return G.crop((x, y, x + CW, y + CH)).resize((size, size), Image.LANCZOS)
