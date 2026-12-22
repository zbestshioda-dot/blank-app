"""Cut the seven sheets of tools/sheets/town_prompts_4.md (village, temple, poisoned forest, sea, lawns) into the world atlas with the town's edge, the way tools/cut_town4.py does.
Sizes in tiles: a person is ~1.55 tall, so every front door is ~1.5-1.6 (the castle's and the palace's a little more) and a house one level up looks bigger.
    python3 tools/cut_town5.py            (then bump AV in public/game.js)
    python3 tools/cut_town5.py look DIR   (only writes the pieces to DIR/pieces.png)
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_town3 import T, edge, key, lift, piece, shrink
from cut_town4 import joined, lift_pink, world

HOUSE_W = [5, 6.2, 6.1, 6.4, 7.2, 7.9, 8, 8, 8, 8.5]   # level 1-10 (the plots are 9 apart: server/villageplan.js)

def boxes(px, cols, rows):
    """cells() for a sheet with empty cells"""
    H, W, _ = px.shape; out = []
    for i in range(cols * rows):
        r, c = divmod(i, cols); y0, x0 = r * H // rows, c * W // cols; m = px[y0:(r + 1) * H // rows, x0:(c + 1) * W // cols, 3] > 128
        ys, xs = np.where(m.sum(1) > 2)[0], np.where(m.sum(0) > 2)[0]
        if len(ys) > 9: out.append((x0 + xs[0], y0 + ys[0], x0 + xs[-1] + 1, y0 + ys[-1] + 1))
    return out

def houses():
    o = {}
    for k, f, wine in ((0, 'house_new1.jpg', (832, 832, 1664, 1664)), (5, 'house_new2.jpg', (0, 832, 832, 1664))):   # the wine-red roofs keep their red
        px, _ = lift_pink(f, [wine])
        for i, b in enumerate(boxes(px, 3, 2)):
            if k + i == 7: r, g, u = (px[b[1]:b[3], b[0]:b[2], j] for j in range(3)); red = (r > g * 1.6) & (r > u * 1.6) & (r > 70) & (np.arange(b[3] - b[1])[:, None] < 300) & (px[b[1]:b[3], b[0]:b[2], 3] > 0); px[b[1]:b[3], b[0]:b[2]][red, :3] = (62, 84, 116)   # the chateau: two red scraps of roof behind its towers are blue as the rest
            o[f'hu_{k + i + 1}'] = piece(px, b, HOUSE_W[k + i])
    return o

def seam(p, lo, hi, axis=1, n=4):
    """the crop of p (from, length) whose two ends fit each other best: it can be laid end to end"""
    q = np.moveaxis(p[..., :3], axis, 0); L = len(q); best = min(((np.abs(q[x:x + n] - q[x + d:x + d + n]).mean(), x, d) for d in range(lo, hi) for x in range(2, L - d - n - 2)), key=lambda t: t[0]); return best[1], best[2]

def flat(px, b, tiles):
    """something lying on the ground or in the water: its own soft edge, no line round it"""
    p = px[b[1]:b[3], b[0]:b[2]]; w = round(tiles * T); q = shrink(p, w, round(p.shape[0] * w / p.shape[1])); q[..., 3] = np.where(q[..., 3] < 24, 0, q[..., 3]); q[q[..., 3] == 0] = 0; return Image.fromarray(q.astype(np.uint8))

def tidy(p, least):
    """loose specks smaller than `least` pixels off"""
    n, k = ndimage.label(p[..., 3] > 0); size = ndimage.sum(p[..., 3] > 0, n, range(k + 1)); p[size[n] < least, 3] = 0

def brown(p, solid=0):
    """thin rope the pink backdrop shone through: rope-brown again"""
    r, g, u = (p[..., i] for i in range(3)); m = (np.minimum(r, u) - g > 4) & (p[..., 3] > solid); p[m, 1] = r[m] * .72; p[m, 2] = r[m] * .5

def village():
    px, _ = lift('village.jpg', 'm'); B = boxes(px, 4, 2); o = {}
    # the plot: only the bare earth, posts, rope and board, the game's own lawn shows round them (its grass had a cut-out edge)
    x0, y0, x1, y1 = B[0]; p = px[y0:y1, x0:x1]; r, g, u = (p[..., i] for i in range(3)); near = lambda m, n: ndimage.binary_dilation(m, iterations=n)
    bg = p[..., 3] == 0; green = ~bg & (g > r * .97) & (g > u * 1.15); rest = ~bg & ~green; thick = near(ndimage.binary_opening(rest, iterations=5), 2); p[green | rest & ~thick & near(bg, 9) & near(green, 9), 3] = 0
    tidy(p, 400); brown(p); o['v_plot'] = flat(px, B[0], 6.2)
    x0, y0, x1, y1 = B[1]; g = px[y0:y1, x0:x1].copy(); h, w = g.shape[:2]; g[int(h * .55):, :int(w * .085)] = 0; g[int(h * .55):, int(w * .915):] = 0   # the wall stubs off: the estate's own wall runs up to its pillars
    xs = np.where((g[..., 3] > 128).any(0))[0]; g = g[:, xs[0]:xs[-1] + 1]; o['v_gate'] = edge(shrink(g, round(7.1 * T) - 4, round((7.1 * T - 4) * g.shape[0] / g.shape[1])))
    x0, y0, x1, y1 = B[2]; p = px[y0:y1, x0:x1]; at, d = seam(p, 535, 556); o['fence_white'] = joined(p[:, at:at + d], 3 * T, round(1.27 * T), 1)   # eight pickets = 3 tiles, as wide as the old one (players' own fences stay joined)
    top = p[int(p.shape[0] * .12), :, 3] > 128; gap = np.where(top[:-1] & ~top[1:])[0][0]; end = gap + np.where(top[gap + 1:])[0][0] + 1; at = (gap + end) // 2; o['v_fence'] = joined(p[:, at:at + round(d * 5 / 8)], 90, round(1.27 * T), 1)   # five pickets, from gap to gap: two between a home and the next
    x0, y0, x1, y1 = B[3]; p = px[y0 + 34:y0 + 260, x0:x1]; at, d = seam(p, 160, 172, 0); o['v_side'] = joined(np.concatenate([p[at:at + d]] * 7), 9, 7 * T, 0)   # the same fence along its length: 7 tiles between two gardens
    o['v_booth'] = piece(px, B[6], 3.4); o['v_clothes'] = piece(px, B[7], 3.2, thin=True); o['o_mailbox'] = piece(px, B[5], .62); o['v_wicket'] = piece(px, B[4], 1.75)
    return o

def temple():
    px, _ = lift('temple_new.jpg', 'm'); B = boxes(px, 4, 2); o = {}
    x0, y0, x1, y1 = B[0]; p = px[y0:y1, x0 + 2:x1 - 2]; at, d = seam(p, 396, 410); o['wt_wall'] = joined(p[:, at:at + d], round(2.5 * T), round(1.7 * T), 1)
    x0, y0, x1, y1 = B[1]; p = px[y0:y1, x0:x1]; at, d = seam(p[60:240], 152, 162, 0); tile = np.asarray(joined(p[60 + at:60 + at + d], 36, T, 0)); o['wt_side'] = Image.fromarray(np.concatenate([tile] * 6)); o['wt_side2'] = Image.fromarray(np.concatenate([tile] * 2))   # the wall seen along its length: six and two tiles of its roof
    o['wt_post'] = piece(px, B[2], .95); o['wt_gate'] = piece(px, B[3], 5.4); o['wt_chedi'] = piece(px, B[4], 1.9); o['wt_ash'] = piece(px, B[4], 1.2); o['wt_naga'] = piece(px, B[5], 2.3); o['wt_bodhi'] = piece(px, B[6], 5.2); o['wt_bowls'] = piece(px, B[7], 2.6)
    o['wt_naga_l'] = o['wt_naga'].transpose(Image.FLIP_LEFT_RIGHT)
    return o

def toxic():
    px, _ = lift('toxic_new.jpg', 'c'); teal = np.minimum(px[..., 1], px[..., 2]) - px[..., 0]; px[teal > 12, 3] = 0; px[:640, :640][teal[:640, :640] > 2, 3] = 0; tidy(px[:640, :640], 900); B = boxes(px, 4, 2)   # (the shadows under the roots are backdrop colour)
    return {**{n: piece(px, b, w, thin=t) for b, n, w, t in [(B[0], 'tx_big', 4.6, 1), (B[1], 'tx_shroom', 2.3, 0), (B[3], 'tx_arch', 4.3, 0), (B[4], 'tx_thorn', 2.7, 1), (B[5], 'tx_barrel', 2, 0), (B[6], 'tx_bones', 3, 1), (B[7], 'tx_log', 2.8, 0)]}, 'tx_puddle': flat(px, B[2], 4.5)}

def sea():
    im, bg, back, mix = key('sea_far.jpg', 'm'); m = np.where(back, 1, np.clip((mix - .03) / .97, 0, 1)); a = 1 - m; rgb = np.clip((im - bg * m[..., None]) / np.maximum(a, .05)[..., None], 0, 255); px = np.dstack([np.where((a < .03)[..., None], 0, rgb), np.where(a < .03, 0, a) * 255]); r, g, u = (px[..., i] for i in range(3)); foam = (np.minimum(r, u) - g > 4) & (u > r - 15) | (px[..., 3] > 0) & (px[..., 3] <= 190); px[foam, :3] = px[foam, :3] * .25 + np.array([232, 244, 250]) * .75; brown(px, 190); B = boxes(px, 3, 2)   # nothing here is pink: all of it is backdrop showing through the foam and the ropes
    return {n: flat(px, b, w) for b, (n, w) in zip(B, [('s_island', 6.8), ('s_sail', 5.8), ('s_boat', 6), ('s_raft', 6.2), ('s_rocks', 3.6), ('s_buoy', 1.5)])}

def lawn():
    px, _ = lift('lawn_flat.jpg', 'c'); B = boxes(px, 3, 2)
    return {n: flat(px, b, w) for b, (n, w) in zip(B, [('l_petals', 2.2), ('l_leaves', 2.2), ('l_daisy', 1.9), ('l_clover', 1.9), ('l_steps', 2.6), ('l_pebbles', 1.3)])}

if __name__ == '__main__': world(sys.argv[2] if sys.argv[1:2] == ['look'] else None, (houses, village, temple, toxic, sea, lawn), 3552, 3300)
