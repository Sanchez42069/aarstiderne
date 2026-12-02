"""Generate app icons. Run: python3 -I tools/make_icons.py"""
import os
from PIL import Image, ImageDraw, ImageFont
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'icons')
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
for size in (180, 192, 512):
    im = Image.new('RGB', (size, size), '#1d2125')
    d = ImageDraw.Draw(im)
    m = size * 0.14
    d.rounded_rectangle([m, size * 0.27, size - m, size * 0.73], radius=size * 0.05, fill='#f2c230', outline='#000', width=max(2, size // 60))
    f = ImageFont.truetype(FONT, int(size * 0.3))
    d.text((size / 2, size / 2), 'H1', fill='#1d2125', font=f, anchor='mm')
    im.save(os.path.join(OUT, f'icon-{size}.png'))
print('ok')
