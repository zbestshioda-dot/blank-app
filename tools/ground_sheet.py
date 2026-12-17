"""Cells of the ground sheet (tools/sheets/ground_cozy.jpg, 1752x2336): 6 bands (grass, dirt/sand, stone, wood, cliff, water) x 2 rows x 10.
5th sheet (16 Dec): rustic medieval pixel art on a dark-taupe background (prompt: sheets/ground_prompt_rustic.md); older ones in git history."""
import os
from PIL import Image
G = Image.open(os.path.join(os.path.dirname(__file__), 'sheets', 'ground_cozy.jpg')).convert('RGB')
CX = [36, 206, 376, 546, 715, 885, 1055, 1225, 1394, 1564]; BY = [37, 423, 809, 1195, 1581, 1968]; RY = [0, 175]; CW = CH = 140
def cell(band, c, r, size=96):   # inset a few px so the cell's soft border is left out
    x, y = CX[c] + 6, BY[band] + RY[r] + 8; return G.crop((x, y, x + CW, y + CH)).resize((size, size), Image.LANCZOS)
