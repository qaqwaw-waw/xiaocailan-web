# -*- coding: utf-8 -*-
"""Build PWA icon sizes from the pixel-pot master icon (nearest-neighbour only).

The master icon.png is a 32x32 pixel-art grid enlarged 8x to 256x256.
We recover the 32x32 grid, then enlarge it by integer factors so every
output keeps hard pixel edges (no anti-aliasing, no blur).
"""
import os
import sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(HERE)
MASTER = os.environ.get("PIXEL_POT_ICON") or os.path.join(
    os.path.dirname(WEB), "ai-virtual-phone-main", "custom-apps", "dinner", "icon.png"
)
OUT_DIR = os.path.join(WEB, "icons")

im = Image.open(MASTER).convert("RGBA")
assert im.size == (256, 256), im.size
master_colors = len(set(im.convert("RGB").getdata()))

grid = im.resize((32, 32), Image.Resampling.NEAREST)
os.makedirs(OUT_DIR, exist_ok=True)
for size in (32, 192, 512):
    assert size % 32 == 0
    out = grid.resize((size, size), Image.Resampling.NEAREST)
    path = os.path.join(OUT_DIR, f"icon-{size}.png")
    out.save(path, optimize=True)
    print("saved", path, out.size, "colors", len(set(out.convert("RGB").getdata())))
print("master colors", master_colors)
