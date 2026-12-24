"""The two ways out at the west cliff (user 25 Dec: "blend them in, make them real cave ways") and the colours of the town for the pictures of that day.
cave(sheet lifter) -> {'tx_way': (everyday, snow), 'o_tunnel': (…)}: only the rock stands (with the town's line), its ground is trodden dirt that thins out over the pavement.
The toxic way = the rock of the tunnel sheet (greyer, mossy) with the haunted gate of the other sheet in its mouth. Used by cut_dec25.py; the numbers are places in a 1120 x 1100 piece of each half sheet."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import cut_season as S
W, H = 1120, 1100
ROCK = [(45, 235), (120, 190), (165, 200), (240, 185), (330, 185), (345, 150), (400, 103), (520, 93), (585, 108), (600, 68), (700, 57), (725, 30), (779, 28), (808, 62), (820, 125), (835, 190), (860, 222), (866, 310), (920, 348), (936, 420), (972, 480), (995, 565),
        (1000, 640), (880, 735), (800, 765), (770, 800), (690, 850), (560, 885), (430, 860), (330, 835), (290, 870), (245, 935), (170, 955), (45, 955)]
FENCE = [(292, 828), (312, 824), (556, 884), (558, 925), (572, 1003), (530, 1012), (522, 1052), (468, 1052), (452, 1000), (330, 962), (296, 992), (282, 990), (304, 868)]
CONE = [(622, 890), (646, 890), (662, 965), (692, 985), (640, 1016), (578, 988), (608, 965)]
LAMP = [(802, 706), (848, 706), (862, 745), (868, 772), (866, 838), (850, 848), (796, 848), (782, 838), (780, 772), (790, 745)]
SIGN = [(864, 572), (922, 575), (930, 560), (965, 560), (968, 585), (1028, 605), (1028, 712), (966, 712), (966, 785), (926, 785), (926, 705), (862, 692)]
GATE = [(230, 445), (232, 372), (345, 306), (368, 296), (590, 200), (770, 134), (808, 148), (810, 222), (830, 228), (824, 292), (846, 360), (848, 412), (868, 515), (862, 560), (872, 690), (910, 706), (905, 772), (822, 816), (700, 786), (640, 800), (520, 850), (497, 892), (497, 930), (392, 1006), (294, 962), (308, 885), (276, 760), (284, 625), (256, 592), (268, 520), (228, 470)]
SHROOM = [[(878, 760), (900, 728), (940, 728), (966, 765), (950, 785), (938, 818), (902, 818), (892, 785)], [(462, 950), (490, 912), (535, 912), (562, 955), (582, 995), (575, 1012), (560, 1036), (538, 1036), (524, 1016), (490, 1018), (484, 980)]]

def mask(*polys):
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); [d.polygon(p, fill=255) for p in polys]; return np.asarray(im) > 0
def tone(rgb, tint, much, light=1.):
    """towards one colour, light and dark kept: the way a painted rock is brought into the town's palette"""
    l = rgb @ np.array((.35, .5, .15)); t = np.array(tint, float); t /= t @ np.array((.35, .5, .15)); return np.clip((rgb * (1 - much) + l[..., None] * t * much) * light, 0, 255)
def trail(cx, cy, rx, ry, seed):
    """how much of the dirt shows: all of it at the mouth, then crumbs, then nothing"""
    rng = np.random.default_rng(seed); yy, xx = np.mgrid[:H, :W]; n = nd.gaussian_filter(rng.random((H, W)), 26); n = (n - n.min()) / np.ptp(n); m = nd.gaussian_filter(rng.random((H, W)), 7); m = (m - m.min()) / np.ptp(m)
    d = np.hypot((xx - cx) / rx, (yy - cy - (xx - cx) * .24) / ry); return np.clip((1.12 - d - (n - .5) * .7 - (m - .5) * .5) * 2.4, 0, 1)

def caves(lift, tiles=5.3):
    T = {n: [lift(n)[180:180 + H, 100 + 1288 * i - o * i:][:, :W, :3] for i in (0, 1)] for n, o in (('toxgate', 13), ('tunnel', 9))}; L = {n: [lift(n)[180:180 + H, 100 + 1288 * i - o * i:][:, :W, 3] > 0 for i in (0, 1)] for n, o in (('toxgate', 13), ('tunnel', 9))}; out = {}
    w = round(tiles * S.T); h = round(H * w / W)
    def build(solid, rgb, ground, dirt):
        q0 = S.shrink(np.dstack([rgb, solid * 255.]), w, h); q = S.E.edge(q0, 4); a = np.asarray(Image.fromarray((dirt * 255).astype(np.uint8)).resize((w // 5, h // 5), Image.BOX).resize((w, h), Image.NEAREST)).astype(float)
        in_ = nd.binary_dilation((a > 190) & (q0[..., 3] == 0), iterations=9) & (q0[..., 3] > 0); q = q.copy(); q[in_] = q0[in_]   # no line where rock and trodden dirt meet
        g = np.asarray(Image.fromarray(ground.astype(np.uint8)).resize((w, h), Image.LANCZOS)); im = Image.fromarray(np.dstack([g, (a * .92).astype(np.uint8)])); im.alpha_composite(Image.fromarray(q)); return im
    for i in (0, 1):
        t, tx = T['tunnel'][i], T['toxgate'][i]; rock = mask(ROCK) & L['tunnel'][i]; thing = mask(FENCE, CONE, LAMP, SIGN) & L['tunnel'][i]; cold = .35 if i else .62
        a = tone(t, (106, 90, 70), cold, .86); a[thing] = tone(t, (150, 120, 80), .22, .95)[thing]; g = tone(t, (122, 106, 86), .55, .9)
        out.setdefault('o_tunnel', []).append(build(rock | thing, a, g, trail(640, 880, 350, 120, 4) * (nd.gaussian_filter((L['tunnel'][i]).astype(float), 3) > .9)))
        b = t.copy(); r = rock.copy(); p = t[490:795, 50:215].copy(); hole = mask(SIGN) | mask([(860, 560), (1100, 560), (1100, 900), (860, 900)]); r &= ~hole & ~(mask([(430, 700), (900, 700), (900, 900), (430, 900)]) & ~mask(GATE)); y, x = 470, 850   # the board goes, boulders of the same cliff lie there
        m = mask([(850, 480), (930, 474), (968, 482), (992, 545), (1012, 590), (1008, 660), (990, 700), (984, 748), (930, 768), (850, 772)])[y:y + 305, x:x + 165]; b[y:y + 305, x:x + 165][m] = p[m]; r[y:y + 305, x:x + 165] |= m
        b = tone(b, (92, 95, 78), .5 if i else .8, .8); moss = nd.gaussian_filter(np.random.default_rng(8).random((H, W)), 22); moss = (moss > np.quantile(moss, .74)) & (b.sum(-1) > 215); b[moss] = tone(b, (84, 108, 58), .0 if i else .6, 1.)[moss]
        k = mask(GATE, *SHROOM) & L['toxgate'][i]; b[k] = tone(tx, (110, 105, 88), .12)[k]
        out.setdefault('tx_way', []).append(build(r | k, b, tone(tx, (104, 96, 72), .45, 1.05), trail(660, 880, 330, 105, 9) * (nd.gaussian_filter(L['toxgate'][i].astype(float), 3) > .9)))
    return {n: [v.crop((round(45 * w / W), 0, w, h)) for v in V] for n, V in out.items()}

def stone(im):
    """the ritual ground: the blue slate of the sheet becomes the grey-green stone of the forest (tx_rock); fire, crystals and runes keep their light"""
    a = np.asarray(im).astype(float); c = a[..., :3]; mx, mn = c.max(-1), c.min(-1); sat = (mx - mn) / np.maximum(mx, 1); glow = np.clip((sat - .42) / .16, 0, 1) * np.clip((mx - 95) / 40, 0, 1); wood = (c[..., 0] - c[..., 2] > 14)
    q = tone(c, (100, 97, 80), .82, 1.22); k = np.maximum(glow, wood * .75)[..., None]; line = (mx < 48)[..., None]; a[..., :3] = np.where(line, c, q * (1 - k) + c * k).clip(0, 255); return Image.fromarray(a.astype(np.uint8))
def town(im):
    """the sweet shop: its loud orange wood goes to the brick and timber of the other shops, the awning and the sweets keep most of their colour"""
    a = np.asarray(im).astype(float); c = a[..., :3]; r, g, b = np.moveaxis(c, -1, 0); mx, mn = c.max(-1), c.min(-1); wood = np.clip((mx - mn) / np.maximum(mx, 1) * 2.4 - .5, 0, 1) * ((r > g) & (g > b * 1.05) & (g < r * .82) & (r < 236)); wood = nd.gaussian_filter(wood, 1.2)[..., None]
    q = tone(c, (158, 126, 98), .56, 1.04) * wood + tone(c, (150, 135, 118), .2) * (1 - wood); a[..., :3] = np.where((mx < 48)[..., None], c, q).clip(0, 255); return Image.fromarray(a.astype(np.uint8))
def clean(px):
    """the backdrop's pink left between legs and ropes"""
    m = (np.minimum(px[..., 0], px[..., 2]) - px[..., 1] > 62) & (px[..., 0] < px[..., 2] * 1.5); px = px.copy(); px[m, 3] = 0; return px
