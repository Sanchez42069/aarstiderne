"""Generate app icons. Run: python3 -I tools/make_icons.py"""
import os
from PIL import Image, ImageDraw, ImageFont
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'icons')
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
for size in (180, 192, 512):
    im = Image.new('RGB', (size, size), '#24432c')
    d = ImageDraw.Draw(im)
    r = size * 0.30
    cx, cy = size / 2, size * 0.46
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill='#4c9a16')
    f = ImageFont.truetype(FONT, int(size * 0.34))
    d.text((cx, cy), 'L', fill='#ffffff', font=f, anchor='mm')
    f2 = ImageFont.truetype(FONT, int(size * 0.1))
    d.text((cx, size * 0.88), 'LAGER', fill='#b9d3a8', font=f2, anchor='mm')
    im.save(os.path.join(OUT, f'icon-{size}.png'))
print('ok')
