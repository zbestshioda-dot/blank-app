# ภาพปกในเกมจากป้ายหน้าเลือกเกม (public/assets/login/pick_lastlife.webp): รันใหม่เมื่อป้ายเปลี่ยน
# python3 ngiap/tools/bake_cover.py -> art/logo.webp (ตัวชื่อเกม พื้นใส) scene.webp (ฉากแนวนอน ไม่มีชื่อ) scene_tall.webp (ฉากแนวตั้ง)
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
OUT = os.path.join(R, 'ngiap/public/art/')
src = Image.open(os.path.join(R, 'public/assets/login/pick_lastlife.webp')).convert('RGB')
# ชื่อเกม: เก็บเฉพาะสีของตัวอักษร (ส้ม เหลือง แดง ขาว) แล้วขยายออกให้ครอบขอบดำ
X0, Y0, X1, Y1 = 30, 145, 562, 330
a = np.asarray(src.crop((X0, Y0, X1, Y1))).astype(int)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
m = ((r > 120) & (r > b * 2) & (r > 60 + b)) | ((r > 190) & (g > 190) & (b > 180))
h, w = m.shape
yy, xx = np.mgrid[0:h, 0:w]
m &= ~((xx + X0 > 532) & (yy + Y0 > 204)) & ~((xx + X0 > 518) & (yy + Y0 > 258)) & ~((xx + X0 > 500) & (yy + Y0 > 285)) & ~((yy + Y0 > 280) & (xx + X0 < 58)) & ~((xx + X0 > 480) & (yy + Y0 < 157))
M = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.MinFilter(3))
F = Image.new('L', src.size); F.paste(M, (X0, Y0))
logo = src.crop((X0, Y0, X1, Y1)).convert('RGBA'); logo.putalpha(M); logo = logo.crop(M.getbbox())
logo.save(OUT + 'logo.webp', quality=90, method=6)
# ฉากเปล่าไม่มีชื่อเกม: เอาผนังตึกข้างบนกับพุ่มไม้ข้างล่างมาปิดรอยตัวอักษร ใช้เป็นพื้นหลังของหน้าอื่น
wall = Image.new('RGB', src.size); up = src.crop((0, 60, 1100, 150)); dn = src.crop((0, 332, 1100, 422))
wall.paste(up.transpose(Image.FLIP_TOP_BOTTOM), (0, 150)); wall.paste(dn.transpose(Image.FLIP_TOP_BOTTOM), (0, 242))
wall = wall.point(lambda v: int(v * .8)); G = F.filter(ImageFilter.MaxFilter(9)); q = np.asarray(G).copy(); q[212:, 536:] = np.asarray(F)[212:, 536:]
q[148:330, 34:496] = 255; scene = src.copy(); scene.paste(wall, (0, 0), Image.fromarray(q))
ImageDraw.Draw(scene).polygon([(496, 240), (538, 240), (536, 262), (528, 270), (523, 284), (518, 296), (512, 306), (496, 306)], fill=(13, 23, 33))   # เศษตัว E ข้างเป้
scene.save(OUT + 'scene.webp', quality=84, method=6)
# แนวตั้ง: คน ไฟฉาย วัด อยู่ล่าง ต่อฟ้าขึ้นไปให้ชื่อเกมอยู่บน
sc = scene.crop((490, 0, 1100, 450)); U = 200
tall = Image.new('RGB', (610, 450 + U))
sky = src.crop((490, 0, 1100, 84)); sky.paste(src.crop((790, 0, 860, 84)), (365, 0)); sky = sky.transpose(Image.FLIP_TOP_BOTTOM)
tall.paste(sky.resize((610, U), Image.NEAREST), (0, 0)); tall.paste(sc, (0, U))
tall.save(OUT + 'scene_tall.webp', quality=86, method=6)
for f in ('scene_tall', 'logo', 'scene'):
    print(f, Image.open(OUT + f + '.webp').size, os.path.getsize(OUT + f + '.webp') // 1024, 'KB')
