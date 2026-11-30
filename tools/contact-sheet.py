#!/usr/bin/env python3
"""Contact sheet: python3 tools/contact-sheet.py <shotDir> <out.png> [filter] [scale=0.5]
One image with every PNG in shotDir (matching filter), scaled, captioned, 4 per row: cheap first look for critics."""
import sys, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
flt = sys.argv[3] if len(sys.argv) > 3 else ''
sc = float(sys.argv[4]) if len(sys.argv) > 4 else 0.5
fs = sorted(f for f in os.listdir(d) if f.endswith('.png') and flt in f)
ims = [Image.open(os.path.join(d, f)).convert('RGB') for f in fs]
w = int(390 * sc); h = int(844 * sc); cap = 18; cols = 4
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (w + 8) + 8, rows * (h + cap + 8) + 8), (40, 40, 40))
dr = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(fs, ims)):
    im.thumbnail((w, h))
    x = 8 + (i % cols) * (w + 8); y = 8 + (i // cols) * (h + cap + 8)
    sheet.paste(im, (x, y)); dr.text((x, y + h + 3), f[:34], fill=(220, 220, 220))
sheet.save(out); print(out, len(fs), sheet.size)
