#!/usr/bin/env python3
"""Procedural PS1-style OpenGraph images for DISC-09.

Renders at 400x210, applies 4x4 Bayer ordered dithering to a muted palette,
adds subtle CRT scanlines, then upscales 3x (nearest) to 1200x630.
Usage: python3 scripts/gen_og.py
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

W, H, SCALE = 400, 210, 3
OUT = Path(__file__).resolve().parent.parent / "assets"

BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

# Muted earthy palette (no neon).
PAL = [
    (8, 8, 10), (20, 18, 16), (34, 30, 24), (52, 46, 34), (72, 66, 44),
    (96, 94, 58), (120, 118, 74), (150, 142, 104), (186, 176, 142), (216, 206, 176),
    (236, 228, 204), (92, 36, 28), (138, 54, 36), (176, 88, 48), (156, 120, 50),
    (200, 160, 70), (40, 52, 54), (62, 78, 76), (94, 110, 102), (212, 208, 200),
]


def lerp(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def dither(img, spread=26):
    """4x4 Bayer ordered dither to PAL."""
    src = img.convert("RGB")
    px = src.load()
    out = Image.new("RGB", src.size)
    op = out.load()
    cache = {}
    for y in range(src.height):
        for x in range(src.width):
            r, g, b = px[x, y]
            t = (BAYER4[y & 3][x & 3] / 16.0 - 0.5) * spread
            key = (max(0, min(255, int(r + t))) >> 2, max(0, min(255, int(g + t))) >> 2,
                   max(0, min(255, int(b + t))) >> 2)
            c = cache.get(key)
            if c is None:
                kr, kg, kb = key[0] << 2, key[1] << 2, key[2] << 2
                c = min(PAL, key=lambda p: (p[0] - kr) ** 2 + (p[1] - kg) ** 2 + (p[2] - kb) ** 2)
                cache[key] = c
            op[x, y] = c
    return out


def scanlines(img, strength=0.82):
    """Darken the last output row of every source pixel (subtle CRT lines)."""
    px = img.load()
    for y in range(SCALE - 1, img.height, SCALE):
        for x in range(img.width):
            r, g, b = px[x, y]
            px[x, y] = (int(r * strength), int(g * strength), int(b * strength))
    return img


def finish(img, name):
    big = img.resize((W * SCALE, H * SCALE), Image.NEAREST)
    scanlines(big)
    big.save(OUT / name, optimize=True)
    print("wrote", OUT / name, big.size)


def font(size):
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def text_px(img, xy, s, size, fill, shadow=(8, 8, 10), anchor="la"):
    """Crisp pixel text: 1-bit mask, no antialiasing, with hard drop shadow."""
    mask = Image.new("1", img.size, 0)
    d = ImageDraw.Draw(mask)
    d.fontmode = "1"
    d.text(xy, s, font=font(size), fill=1, anchor=anchor)
    sh = Image.new("1", img.size, 0)
    sh.paste(mask, (1, 1))
    img.paste(shadow, mask=sh)
    img.paste(fill, mask=mask)


def banner(img, title, sub, accent):
    d = ImageDraw.Draw(img)
    y0 = 140
    d.rectangle([0, y0, W, H], fill=(18, 16, 14))
    d.rectangle([0, y0, W, y0 + 1], fill=accent)
    text_px(img, (W // 2, y0 + 24), title, 34, (236, 228, 204), anchor="mm")
    text_px(img, (W // 2, y0 + 49), sub, 11, (186, 176, 142), anchor="mm")
    text_px(img, (W // 2, H - 8), "DISC-09 // PS1 WEB ARCHIVE", 9, (120, 118, 74), anchor="mm")


def sky(img, top=(26, 24, 18), bottom=(92, 90, 56), h=140):
    d = ImageDraw.Draw(img)
    for y in range(h):
        d.line([0, y, W, y], fill=tuple(int(v) for v in lerp(top, bottom, y / h)))


def paint_board(img, box):
    """Perspective-ish olive/bone chessboard filling box (x0,y0,x1,y1)."""
    x0, y0, x1, y1 = box
    px = img.load()
    for y in range(y0, y1):
        t = (y - y0) / max(1, (y1 - y0))
        depth = 1.0 / (0.25 + t * 1.2)
        half = (x1 - x0) / 2 * (0.35 + 0.65 * t)
        cx = (x0 + x1) / 2
        for x in range(x0, x1):
            u = (x - cx) / max(1, half)
            if abs(u) > 1.0:
                continue
            gx = int(math.floor((u + 1) * 4))
            gy = int(math.floor(depth * 3.2))
            base = (88, 90, 52) if (gx + gy) & 1 else (206, 194, 160)
            fog = max(0.0, 1.0 - t) * 0.6
            px[x, y] = tuple(int(v) for v in lerp(base, (52, 46, 34), fog))


def draw_pawn(img, cx, base, h, col, rim):
    d = ImageDraw.Draw(img)
    r = h * 0.18
    d.ellipse([cx - h * 0.28, base - h * 0.14, cx + h * 0.28, base + h * 0.02], fill=col)
    d.polygon([(cx - h * 0.2, base - h * 0.1), (cx + h * 0.2, base - h * 0.1),
               (cx + h * 0.07, base - h * 0.62), (cx - h * 0.07, base - h * 0.62)], fill=col)
    d.ellipse([cx - h * 0.14, base - h * 0.66, cx + h * 0.14, base - h * 0.54], fill=col)
    d.ellipse([cx - r * 0.8, base - h * 0.95, cx + r * 0.8, base - h * 0.95 + r * 1.6], fill=col)
    d.line([cx - h * 0.1, base - h * 0.85, cx - h * 0.1, base - h * 0.5], fill=rim, width=1)


def draw_rook(img, cx, base, h, col, rim):
    d = ImageDraw.Draw(img)
    w = h * 0.34
    d.rectangle([cx - w * 1.1, base - h * 0.1, cx + w * 1.1, base], fill=col)
    d.polygon([(cx - w, base - h * 0.1), (cx + w, base - h * 0.1),
               (cx + w * 0.7, base - h * 0.72), (cx - w * 0.7, base - h * 0.72)], fill=col)
    top = base - h * 0.95
    d.rectangle([cx - w * 0.95, top + h * 0.12, cx + w * 0.95, base - h * 0.7], fill=col)
    for i in range(3):
        bx = cx - w * 0.95 + i * (w * 0.95)
        d.rectangle([bx, top, bx + w * 0.45, top + h * 0.15], fill=col)
    d.line([cx - w * 0.5, base - h * 0.7, cx - w * 0.35, base - h * 0.15], fill=rim, width=1)


def blood_drips(img, x0, x1, y, seed, n=7):
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img)
    for _ in range(n):
        x = rnd.randint(x0, x1)
        d.line([x, y, x, y + rnd.randint(4, 16)], fill=(120, 40, 30), width=1)
        d.rectangle([x - 1, y, x + 1, y + 1], fill=(138, 54, 36))


def paint_well(img, box, seed=9, beam_x=0.18, beam_ang=-32):
    """Dark wet stone shaft, warm dynamo flashlight cone, pale blind stalker."""
    x0, y0, x1, y1 = box
    px = img.load()
    rnd = random.Random(seed)
    cx = (x0 + x1) / 2
    for y in range(y0, y1):
        for x in range(x0, x1):
            u = (x - cx) / ((x1 - x0) / 2)
            brick = ((y // 8) + (x // 14 + ((y // 8) % 2) * 7 // 14)) & 1
            shade = 0.5 + 0.5 * (1 - abs(u) ** 1.6)
            base = (34, 38, 38) if brick else (28, 30, 30)
            vign = max(0.0, 1.0 - abs(u) * 0.9) * 0.7 + 0.3
            px[x, y] = tuple(int(c * shade * vign) for c in base)
    for _ in range(18):  # wet streaks
        sx = rnd.randint(x0, x1 - 1)
        sy = rnd.randint(y0, y1 - 20)
        for k in range(rnd.randint(8, 30)):
            if sy + k < y1:
                r, g, b = px[sx, sy + k]
                px[sx, sy + k] = (r + 10, g + 16, b + 16)
    ox, oy = x0 + (x1 - x0) * beam_x, y1 - 6  # warm flashlight cone
    ang = math.radians(beam_ang)
    spread = math.radians(24)
    for y in range(y0, y1):
        for x in range(x0, x1):
            dx, dy = x - ox, y - oy
            dist = math.hypot(dx, dy)
            if dist < 2:
                continue
            da = abs(math.atan2(dy, dx) - ang)
            if da < spread:
                f = (1 - da / spread) ** 1.4 * max(0.0, 1 - dist / 210.0)
                r, g, b = px[x, y]
                px[x, y] = (min(255, int(r + 190 * f)), min(255, int(g + 150 * f)),
                            min(255, int(b + 80 * f)))
    sx, sy = int(x0 + (x1 - x0) * 0.68), y1 - 8  # pale blind stalker
    d = ImageDraw.Draw(img)
    pale = (196, 192, 178)
    d.ellipse([sx - 5, sy - 58, sx + 5, sy - 46], fill=pale)
    d.polygon([(sx - 7, sy - 46), (sx + 7, sy - 46), (sx + 5, sy - 22), (sx - 5, sy - 22)], fill=pale)
    d.line([sx - 7, sy - 44, sx - 14, sy - 14], fill=pale, width=2)
    d.line([sx + 7, sy - 44, sx + 13, sy - 12], fill=pale, width=2)
    d.line([sx - 3, sy - 22, sx - 4, sy], fill=pale, width=2)
    d.line([sx + 3, sy - 22, sx + 4, sy], fill=pale, width=2)
    d.rectangle([sx - 3, sy - 55, sx - 2, sy - 54], fill=(40, 36, 32))
    d.rectangle([sx + 2, sy - 55, sx + 3, sy - 54], fill=(40, 36, 32))


def og_pawn():
    img = Image.new("RGB", (W, H), (30, 26, 20))
    d = ImageDraw.Draw(img)
    sky(img)
    paint_board(img, (0, 40, W, 140))
    draw_rook(img, 300, 118, 62, (30, 26, 22), (150, 142, 104))
    draw_pawn(img, 110, 128, 56, (226, 216, 186), (150, 142, 104))
    draw_pawn(img, 200, 104, 34, (48, 40, 32), (120, 118, 74))
    draw_pawn(img, 252, 100, 26, (210, 200, 170), (150, 142, 104))
    d.ellipse([160, 22, 180, 42], fill=(200, 160, 70))
    blood_drips(img, 20, 380, 0, 4, 9)
    d.rectangle([108, 129, 140, 131], fill=(120, 40, 30))
    img = dither(img)
    banner(img, "PAWN DRIFT", "SURREAL CHESS ROGUELIKE // 320x240", (156, 120, 50))
    return img


def og_well():
    img = Image.new("RGB", (W, H), (10, 10, 10))
    paint_well(img, (0, 0, W, 140))
    img = dither(img, spread=22)
    banner(img, "WELL-09", "SUBTERRANEAN SURVIVAL HORROR // 320x240", (92, 36, 28))
    return img


def og_hub():
    left = Image.new("RGB", (W, H), (30, 26, 20))
    sky(left)
    paint_board(left, (0, 40, W, 140))
    draw_rook(left, 150, 118, 58, (30, 26, 22), (150, 142, 104))
    draw_pawn(left, 70, 128, 52, (226, 216, 186), (150, 142, 104))
    draw_pawn(left, 112, 104, 30, (48, 40, 32), (120, 118, 74))
    img = Image.new("RGB", (W, H), (10, 10, 10))
    paint_well(img, (0, 0, W, 140), seed=3, beam_x=0.49, beam_ang=-38)
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).polygon([(0, 0), (215, 0), (185, 140), (0, 140)], fill=255)
    img.paste(left, (0, 0), mask)
    ImageDraw.Draw(img).line([(215, 0), (185, 140)], fill=(200, 160, 70), width=2)
    img = dither(img)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 140, W, H], fill=(18, 16, 14))
    d.rectangle([0, 140, W, 141], fill=(156, 120, 50))
    text_px(img, (W // 2, 164), "DISC-09", 34, (236, 228, 204), anchor="mm")
    text_px(img, (W // 2, 189), "PS1 WEB ARCHIVE  //  PAWN DRIFT + WELL-09", 11, (186, 176, 142), anchor="mm")
    text_px(img, (W // 2, H - 8), "FREE IN YOUR BROWSER // NO ADS // NO PAYWALLS", 9, (120, 118, 74), anchor="mm")
    text_px(img, (8, 6), "PAWN DRIFT", 11, (236, 228, 204))
    text_px(img, (W - 8, 6), "WELL-09", 11, (212, 208, 200), anchor="ra")
    return img


def main():
    OUT.mkdir(exist_ok=True)
    finish(og_hub(), "og-hub.png")
    finish(og_pawn(), "og-pawn-drift.png")
    finish(og_well(), "og-well-09.png")


if __name__ == "__main__":
    main()
