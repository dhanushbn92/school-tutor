"""Split the archer painting into the pieces the welcome page animates.

  archer.webp           bow drawn, exactly as painted (target made a little stronger)
  archer-released.webp  the same painting without the arrow and the bowstring
  archer-arrow.webp     the painted arrow on its own, on a transparent ground

Run from the repo root: python scripts/make_archer_plates.py   (needs pillow, numpy)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1] / "frontend"
OUT = ROOT / "src/assets/welcome"
SS = 4  # masks are drawn larger and scaled down, for smooth edges

# All in the painting's own 1536 x 1024 pixels.
STRING = [[(592, 50), (344, 431)], [(325, 474), (634, 832)]]
SHAFT = [(334, 450), (790, 411)]
FLETCHING = [(343, 429), (392, 427), (428, 441), (418, 449), (398, 457), (343, 464)]
HEAD = [(786, 409), (799, 408), (792, 399), (845, 407), (795, 424), (801, 415), (786, 414)]
ARROW_BOX = (330, 390, 850, 470)


def mask(size, lines=(), polys=()):
    im = Image.new("L", (size[0] * SS, size[1] * SS))
    d = ImageDraw.Draw(im)
    for pts, width in lines:
        d.line([(x * SS, y * SS) for x, y in pts], fill=255, width=int(width * SS))
    for pts in polys:
        d.polygon([(x * SS, y * SS) for x, y in pts], fill=255)
    return im.resize(size, Image.LANCZOS)


def fill(px, m, smooth):
    """Fill the masked pixels from the nearest colours, then smooth them."""
    ys, xs = np.where(m)
    y0, y1, x0, x1 = ys.min() - 3, ys.max() + 4, xs.min() - 3, xs.max() + 4
    a, hole = px[y0:y1, x0:x1].copy(), m[y0:y1, x0:x1]
    a[hole] = a[~hole].mean(0)
    # Start from the nearest known colours, then smooth.
    known = ~hole
    b = np.where(known[..., None], a, 0)
    k = known.astype(float)
    while not known.all():
        s = sum(np.roll(b, d, ax) for d, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)))
        n = sum(np.roll(k, d, ax) for d, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)))
        new = ~known & (n > 0)
        b[new], k[new] = s[new] / n[new][:, None], 1
        known = known | new
    for _ in range(smooth):
        s = sum(np.roll(b, d, ax) for d, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1))) / 4
        b[hole] = s[hole]
    px[y0:y1, x0:x1][hole] = b[hole]


src = Image.open(ROOT / "public/vidyarthi-hero.png").convert("RGB")
size = src.size
px = np.asarray(src).astype(float)

# The painted target is very faint; deepen it so hits can be read.
t = Image.new("L", size)
ImageDraw.Draw(t).ellipse((892, 470, 1050, 650), fill=255)
ImageDraw.Draw(t).polygon([(880, 730), (905, 620), (1040, 600), (1070, 730)], fill=150)
w = np.asarray(t.filter(ImageFilter.GaussianBlur(5))).astype(float)[..., None] / 255
px = px * (1 - w) + 255 * (px / 255) ** 2.3 * w
# A light blue wash, so the white sky has a clear edge inside its frame on a white page.
px = px * np.array([232, 242, 252]) / 255
drawn = Image.fromarray(px.clip(0, 255).astype("uint8"))
drawn.save(OUT / "archer.webp", quality=86, method=6)

clean = px.copy()
parts = [
    mask(size, lines=[(s, 7) for s in STRING]),
    mask(size, lines=[([SHAFT[0], SHAFT[1]], 13)]),
    mask(size, polys=[HEAD]).filter(ImageFilter.MaxFilter(7)),
    mask(size, polys=[FLETCHING]).filter(ImageFilter.MaxFilter(5)),
]
hole = np.max([np.asarray(p) for p in parts], 0) > 20
hole[:, :338] &= np.asarray(parts[0])[:, :338] > 20  # leave the fingers alone
# Thin gaps keep the edges they cross; the wide one over the jaw is blended.
feathers = np.asarray(parts[3]) > 20
feathers[:, 430:] = False
fill(clean, hole & ~feathers, 5)
# Under the feathers is only skin: keep the bright sky and cloth from spreading in.
bright = np.zeros(hole.shape, bool)
bright[405:475, 385:450] = clean[405:475, 385:450].min(2) > 165
kept = clean.copy()
fill(clean, (hole & feathers) | bright, 600)
back = bright & ~(hole & feathers)
clean[back] = kept[back]
released = Image.fromarray(clean.clip(0, 255).astype("uint8"))
# Skin and bow colours that spread a few pixels into the sky.
SKY = [
    [(714, 406), (737, 406), (737, 414), (732, 417), (723, 425), (714, 431)],
    [(759.5, 406), (784, 406), (784, 426), (777, 424), (773.5, 417.5), (766, 415), (759.5, 418)],
    [(428.5, 428), (440, 428), (440, 456), (424, 456), (428.5, 448)],
]
released.paste(Image.new("RGB", size, tuple(int(v) for v in px[395:400, 700:712].mean((0, 1)))), (0, 0), mask(size, polys=SKY))
# The arrow covered the jaw and the top of the hand, so draw those lines back in.
OUTLINES = [
    [(427, 436), (427, 447), (421, 454), (410, 457), (396, 455), (378, 448), (362, 438), (350, 426)],
    [(716, 432), (724, 424), (733, 417), (744, 413), (753, 415), (762, 421)],
    [(759, 419), (766, 416), (772, 418), (775, 424)],
]
ink = Image.new("L", (size[0] * SS, size[1] * SS))
for pts in OUTLINES:
    fine = []
    for i in range(len(pts) - 1):  # Catmull-Rom through the points
        p0, p1, p2, p3 = (np.array(pts[max(0, min(len(pts) - 1, i + j))], float) for j in (-1, 0, 1, 2))
        for u in np.linspace(0, 1, 12, endpoint=False):
            fine.append(tuple(SS * 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u**2 + (3 * p1 - p0 - 3 * p2 + p3) * u**3)))
    ImageDraw.Draw(ink).line(fine, fill=190, width=int(1.7 * SS), joint="curve")
released.paste(Image.new("RGB", size, (150, 92, 48)), (0, 0), ink.resize(size, Image.LANCZOS))
released.save(OUT / "archer-released.webp", quality=86, method=6)

arrow = drawn.convert("RGBA")
# Where the fingers overlapped the shaft, continue the wood.
ImageDraw.Draw(arrow).line([(738, 415.5), (772, 412.5)], fill=(126, 82, 46), width=6)
arrow.putalpha(mask(size, lines=[(SHAFT, 6.5)], polys=[HEAD, FLETCHING]))
arrow.crop(ARROW_BOX).save(OUT / "archer-arrow.webp", quality=92, method=6)
for f in ("archer", "archer-released", "archer-arrow"):
    print(f, (OUT / f"{f}.webp").stat().st_size // 1024, "kB")
