# tools/logo/sharpen_login.py: login_town_src.webp -> public/assets/ui/login_town.webp
# the login picture looked hazy and soft next to the loading one: 1.5x upscale, more colour and contrast, then sharpen
from PIL import Image, ImageEnhance, ImageFilter
im = Image.open('tools/logo/login_town_src.webp').convert('RGB')
im = im.resize((im.width * 3 // 2, im.height * 3 // 2), Image.LANCZOS)
im = ImageEnhance.Color(im).enhance(1.45); im = ImageEnhance.Contrast(im).enhance(1.12)
im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=120, threshold=2))
im.save('public/assets/ui/login_town.webp', quality=88, method=6); print(im.size)
