#!/usr/bin/env python3
"""A shiba walking / running / resting in 8 directions, 64 px cells, painted in code (no image model).
Gait = the CC0 dog rig of the skill nb3-pixel-character-craft; markings sit on the 3D surface, so they agree in every direction.
  python3 tools/pixel_chars/shiba/make.py [out folder]     rows S SE E NE N NW W SW, 8 frames each"""
import math, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(HERE, '../../../.claude/skills/nb3-pixel-character-craft/tools'))
import build_quad_mannequins as Q

LINE = (84, 34, 30)
RAMP = {  # light, base, shade, deep
    'fur':   [(250, 194, 112), (237, 161, 76), (211, 124, 52), (164, 84, 42)],
    'cream': [(255, 247, 226), (252, 232, 198), (231, 195, 150), (190, 140, 104)],
    'ear':   [(247, 190, 160), (232, 160, 132), (205, 126, 104), (160, 90, 76)],
    'scarf': [(112, 200, 122), (66, 160, 92), (40, 122, 78), (28, 86, 64)],
}
MATS = list(RAMP)
FUR, CREAM, EAR, SCARF = range(4)
P_SCARF = 14
LEGS = (Q.PID_RF_LEG, Q.PID_LF_LEG, Q.PID_RR_LEG, Q.PID_LR_LEG)
FAR = (Q.PID_LF_LEG, Q.PID_LR_LEG)
LIGHT = np.array([0.0, 0.86, 0.51])          # from above and the front: a mirrored row keeps its light

SP = Q.apply_anatomy_sliders(Q.SPECIES_PRESETS['dog_shiba'], head_scale=1.2, body_length=0.92, body_chub=1.06, leg_length=0.9)
SP['muzzle_len'] *= 0.92
SP.update(ear_ra=3.3, ear_rb=0.7, ear_x_base=4.4, ear_x_tip=5.9, ear_y_base=5.0, ear_y_tip=12.0, ear_z_base=-0.6, ear_z_tip=-1.2)
r = SP['rump_z'] - 3.6
SP['tail_pts'] = [[0, 2.5, r], [0, 6.5, r - 3.0], [0, 10.6, r - 2.4], [0, 12.6, r + 1.0], [0, 10.6, r + 3.8], [0, 7.8, r + 3.0]]
SP['tail_r'] = [2.5, 2.9, 3.0, 2.8, 2.4, 1.7]
SP['tail_wag_amp'] = 2.2


class Paint(Q.QuadPixelZCanvas):
    def __init__(s, *a, **k):
        super().__init__(*a, **k)
        s.mat = np.zeros((s.h, s.w), int); s.lit = np.zeros((s.h, s.w)); s.neck = None; s.tail = []

    def draw_ellipsoid(s, c, rx, ry, rz, yaw, pid, col, z_bias=0.0):
        old = s.zbuf.copy()
        super().draw_ellipsoid(c, rx, ry, rz, yaw, pid, col, z_bias)
        ys, xs = np.where(s.zbuf != old)
        if not len(ys): return
        wx, wy, wz = Q.local_to_world(*c, yaw)
        sx, sy, d0 = s.project(wx, wy, wz)
        dx, dy, t = xs + .5 - sx, ys + .5 - sy, s.zbuf[ys, xs] - z_bias - d0
        gx, gy, gz = dx, -dy * s.pcos + t * s.psin, dy * s.psin + t * s.pcos
        S, C = math.sin(yaw), math.cos(yaw)
        ox, oz = gx * C - gz * S, gx * S + gz * C                        # back into the dog's own axes
        n = np.stack([ox / rx**2, gy / ry**2, oz / rz**2]); n /= np.linalg.norm(n, axis=0) + 1e-9
        s.mat[ys, xs] = s.skin(pid, n, ox / rx, gy / ry, oz / rz, c[1] + gy, c[2] + oz)
        s.lit[ys, xs] = (n[0] * C + n[2] * S) * LIGHT[0] + n[1] * LIGHT[1] + (n[2] * C - n[0] * S) * LIGHT[2]

    def draw_capsule(s, a, b, ra, rb, yaw, pid, col, z_bias=0.0, steps=12):
        if pid == Q.PID_NECK: s.neck = (a, b)
        if pid == Q.PID_TAIL: s.tail.append(a)
        super().draw_capsule(a, b, ra, rb, yaw, pid, col, z_bias, steps)

    def skin(s, pid, n, ux, uy, uz, y, z):
        m = np.zeros(len(y), int)
        if pid == Q.PID_HEAD:   m[(uy < .06 - .1 * (np.abs(ux) < .25)) & (uz > -.05 + .35 * (uy > -.2))] = CREAM
        elif pid == Q.PID_MUZZLE: m[:] = CREAM; m[(uy > .62) & (uz < .45)] = FUR
        elif pid in (Q.PID_R_EAR, Q.PID_L_EAR): m[(n[2] > .62) & (np.abs(n[0]) < .62)] = EAR
        elif pid in (Q.PID_CHEST, Q.PID_NECK): m[((n[2] > .35) & (n[1] < .5)) | (n[1] < -.4)] = CREAM
        elif pid == Q.PID_WAIST: m[n[1] < -.35] = CREAM
        elif pid == Q.PID_RUMP: m[(n[1] < -.4) | ((n[2] < -.72) & (n[1] < .1) & (np.abs(n[0]) < .5))] = CREAM
        elif pid in LEGS: m[y < 5.2] = CREAM
        elif pid == Q.PID_TAIL:
            k = len(s.tail); m[:] = CREAM if k >= 5 else FUR
            if k == 4: m[n[2] < .2] = CREAM
            if k in (2, 3, 4): m[(y - (SP['rump_y'] + 9.0)) * n[1] + (z - (r + .4)) * n[2] < -1.2] = CREAM
        elif pid == P_SCARF: m[:] = SCARF
        return m

    def finalize_pixel_art(s, d, head, yaw):
        a, b = (np.array(p, float) for p in s.neck)
        ax = (b - a) / np.linalg.norm(b - a); side = np.array([1., 0, 0]); up = np.cross(side, ax); mid = a + (b - a) * .30
        for i in range(28):                                              # the scarf round the neck
            t = 2 * math.pi * i / 28
            s.draw_ellipsoid(tuple(mid + 4.7 * (math.cos(t) * side + math.sin(t) * up)), 1.7, 1.9, 1.7, yaw, P_SCARF, (1, 1, 1, 255), .5)
        fz = SP['chest_z'] + SP['chest_r'][2]
        for i in range(6):                                               # its corner on the chest
            u = i / 5; w = 4.2 * (1 - u)
            for x in np.linspace(-w, w, 7): s.draw_ellipsoid((x, a[1] + 1.4 - 6.4 * u, fz - .5 + .5 * u), 1.0, 1.0, .9, yaw, P_SCARF, (1, 1, 1, 255), .9)
        shade = np.digitize(s.lit, [-.28, .22, .80])                     # 0 deep … 3 light
        shade = np.where(np.isin(s.pbuf, FAR) & (d in (1, 2, 3)), np.maximum(shade - 1, 0), shade)
        for i, m in enumerate(MATS):
            for k in range(4): s.cbuf[(s.mat == i) & (shade == k) & (s.pbuf > 0)] = (*RAMP[m][3 - k], 255)
        im = np.array(super().finalize_pixel_art(4 if d in (0, 4) else 3, head, yaw))   # 3 and 4 = the rig draws no face
        dark = (im == Q.COL_OUTLINE).all(2)
        im[dark & (s.pbuf == 0)] = (*LINE, 255)
        for i, m in enumerate(MATS): im[dark & (s.pbuf > 0) & (s.mat == i)] = (*RAMP[m][3], 255)
        hx, hy, _ = s.project(*Q.local_to_world(*head, yaw)); hx, hy = int(round(hx - .5)), int(round(hy - .5))
        face(im, s.pbuf, d, hx, hy)
        return Image.fromarray(im, 'RGBA')


EYE, NOSE, WHITE, BLUSH, BROW = (52, 26, 30), (58, 30, 34), (255, 255, 255), (246, 158, 128), (255, 240, 206)
def face(im, part, d, x, y):
    ok = lambda i, j: part[j, i] in (Q.PID_HEAD, Q.PID_MUZZLE)
    def px(c, *at):
        for i, j in at:
            if ok(x + i, y + j): im[y + j, x + i] = (*c, 255)
    def eye(i, j, w=2):
        px(EYE, *[(i + a, j + b) for a in range(w) for b in range(3)]); px(WHITE, (i, j))
    if d == 0:
        eye(-5, 0); eye(3, 0); px(BROW, (-4, -3), (-3, -3), (2, -3), (3, -3))
        px(NOSE, (-1, 3), (0, 3), (-1, 4), (0, 4)); px(BLUSH, (-6, 4), (-5, 4), (4, 4), (5, 4))
    if d == 1:
        eye(-1, 0); eye(6, -1); px(BROW, (0, -3), (1, -3), (5, -4), (6, -4))
        px(NOSE, (5, 3), (6, 3), (5, 4), (6, 4)); px(BLUSH, (-2, 4), (-1, 4))
    if d == 2:
        eye(3, -1); px(BROW, (3, -4), (4, -4)); px(BLUSH, (1, 3), (2, 3))
        tip = max(i for i in range(64) if (part[:, i] == Q.PID_MUZZLE).any()) - x
        px(NOSE, (tip, 1), (tip, 2), (tip - 1, 1), (tip, 0), (tip - 1, 2))


def main(out):
    Q.QuadPixelZCanvas = Paint
    os.makedirs(out, exist_ok=True)
    for kind in ('idle', 'walk', 'run'):
        rows = [[Q.build_quad_frame(SP, kind, f, n, yaw) for f in range(8)] for n, _, yaw in Q.DIRS_8[:5]]
        rows += [[im.transpose(Image.FLIP_LEFT_RIGHT) for im in rows[k]] for k in (3, 2, 1)]
        sheet = Image.new('RGBA', (512, 512))
        for j, row in enumerate(rows):
            for i, im in enumerate(row): sheet.paste(im, (i * 64, j * 64))
        A = np.array(sheet)[..., 3].reshape(8, 64, 8, 64).transpose(0, 2, 1, 3)
        assert not (A[:, :, [0, -1]].any() or A[..., [0, -1]].any()), kind + ': a frame touches the edge of its cell'
        sheet.save(os.path.join(out, f'shiba_{kind}.png'), optimize=True)
    # the compass: every direction at its place, walking
    spot = [(1, 2), (2, 2), (2, 1), (2, 0), (1, 0), (0, 0), (0, 1), (0, 2)]
    sheet = Image.open(os.path.join(out, 'shiba_walk.png')); gif = []
    for f in range(8):
        c = Image.new('RGBA', (192, 192), (126, 176, 104, 255))
        for j, (cx, cy) in enumerate(spot): c.alpha_composite(sheet.crop((f * 64, j * 64, f * 64 + 64, j * 64 + 64)), (cx * 64, cy * 64))
        gif.append(c.convert('RGB').resize((768, 768), 0))
    pal = gif[0].quantize(64)
    gif = [g.quantize(palette=pal, dither=0) for g in gif]
    gif[0].save(os.path.join(out, 'shiba_walk_8dir.gif'), save_all=True, append_images=gif[1:], duration=110, loop=0)


if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 else HERE)
