# Grand Fable GP - livery atlases for the Formula family (job 1215-2231-a37f). Run with any python that has PIL:
#   python3 tools/cars3d/formula_livery.py            -> writes tools/cars3d/formula_livery_<id>.png (1024x1024 RGBA)
# build_formula.py maps these regions (Blender UV, v = 0 at the image bottom):
#   WING  v 0.78-1.00  opaque dark band, white "GRAND FABLE" + accent rule      (rear-wing main plane)
#   SIDE  v 0.60-0.78  white "GRAND FABLE" with a dark outline on transparent   (sidepods, over the paint)
#   SWAT  v 0.40-0.60  swatches: u 0-0.38 dark, u 0.38-0.62 accent, u 0.62-1 white   (wheel covers, flaps, fins)
#   NUM   v 0.00-0.40  u 0-0.5 number on transparent (white, dark outline); u 0.5-1 number on a dark plate
# Only invented words: "GRAND FABLE" and the car number. Plain bold sans (Arial Black/Bold) - no team or brand mark.
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = "/System/Library/Fonts/Supplemental/Arial Black.ttf"
if not os.path.exists(FONT): FONT = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
CARS = {"formula": ("1", "#f2dc12"), "ember": ("27", "#ffd21f"), "tide": ("9", "#ffffff"), "zest": ("44", "#1d2a6b")}
N = 1024

def fit(d, text, box_w, box_h, start):
    s = start
    while s > 8:
        f = ImageFont.truetype(FONT, s); l, t, r, b = d.textbbox((0, 0), text, font=f)
        if r - l <= box_w and b - t <= box_h: return f, (l, t, r, b)
        s -= 2
    return ImageFont.truetype(FONT, 8), d.textbbox((0, 0), "x", font=ImageFont.truetype(FONT, 8))

def centred(d, box, text, fill, start, stroke=0, stroke_fill=None, pad=0.9):
    x0, y0, x1, y1 = box; f, (l, t, r, b) = fit(d, text, (x1 - x0) * pad, (y1 - y0) * pad, start)
    x = (x0 + x1) / 2 - (r + l) / 2; y = (y0 + y1) / 2 - (b + t) / 2
    d.text((x, y), text, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)

def make(cid, num, acc):
    im = Image.new("RGBA", (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    Y = lambda v: int(round((1 - v) * N))                       # Blender v -> image row
    # WING: dark band + wordmark + accent rule along the trailing edge
    d.rectangle((0, Y(1.0), N, Y(0.78)), fill=(18, 20, 27, 255))
    d.rectangle((0, Y(0.795), N, Y(0.78)), fill=acc)
    centred(d, (40, Y(0.985), N - 40, Y(0.80)), "GRAND FABLE", (255, 255, 255, 255), 200, pad=0.92)
    # SIDE: outlined wordmark on transparent
    centred(d, (20, Y(0.775), N - 20, Y(0.605)), "GRAND FABLE", (255, 255, 255, 255), 200, stroke=9, stroke_fill=(16, 18, 24, 255), pad=0.86)
    # swatches
    d.rectangle((0, Y(0.60), int(0.38 * N), Y(0.40)), fill=(22, 24, 30, 255))
    d.rectangle((int(0.38 * N), Y(0.60), int(0.62 * N), Y(0.40)), fill=acc)
    d.rectangle((int(0.62 * N), Y(0.60), N, Y(0.40)), fill=(240, 242, 245, 255))
    # numbers
    centred(d, (16, Y(0.395), N // 2 - 16, Y(0.005)), num, (255, 255, 255, 255), 380, stroke=14, stroke_fill=(16, 18, 24, 255), pad=0.8)
    d.rounded_rectangle((N // 2 + 10, Y(0.395), N - 10, Y(0.005)), radius=60, fill=(18, 20, 27, 255))
    d.rounded_rectangle((N // 2 + 22, Y(0.385), N - 22, Y(0.015)), radius=50, outline=acc, width=10)
    centred(d, (N // 2 + 40, Y(0.37), N - 40, Y(0.03)), num, (255, 255, 255, 255), 380, pad=0.78)
    out = os.path.join(HERE, "formula_livery_%s.png" % cid); im.save(out); print("LIVERY", out)

for cid, (num, acc) in CARS.items(): make(cid, num, acc)
