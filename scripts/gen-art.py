#!/usr/bin/env python3
"""Generate Signal Pin pixel art: item texture, particle texture, pixel logo."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BP = ROOT / "packs" / "BP"
RP = ROOT / "packs" / "RP"
ART = ROOT / "art"
ITEM_DIR = RP / "textures" / "items"
PARTICLE_DIR = RP / "textures" / "particle"

CLEAR = (0, 0, 0, 0)
OUTLINE = (8, 15, 24, 255)
BG_DARK = (14, 29, 45, 255)
BG_MID = (19, 39, 59, 255)
BORDER = (39, 92, 116, 255)
BORDER_DARK = (27, 65, 85, 255)
CYAN = (88, 220, 244, 255)
CYAN_MID = (42, 154, 188, 255)
CYAN_DIM = (28, 95, 122, 255)
BROWN = (72, 38, 15, 255)
BROWN_DARK = (43, 22, 10, 255)
GOLD = (246, 184, 64, 255)
GOLD_HI = (255, 224, 114, 255)
ORANGE = (214, 116, 37, 255)
ORANGE_DARK = (164, 78, 24, 255)
WHITE = (244, 252, 255, 255)


def make_pin_sprite(size: int = 64) -> Image.Image:
    """Signal pin sprite drawn at 4x then nearest-downsampled to 16x16."""
    scale = size / 64.0
    img = Image.new("RGBA", (size, size), CLEAR)
    d = ImageDraw.Draw(img)

    def s(v: float) -> int:
        return int(round(v * scale))

    # Signal waves (left and right arcs)
    d.arc((s(3), s(4), s(31), s(32)), 205, 325, fill=CYAN, width=s(4.0))
    d.arc((s(33), s(4), s(61), s(32)), 215, 335, fill=CYAN, width=s(4.0))
    d.arc((s(-3), s(0), s(25), s(28)), 215, 310, fill=CYAN_MID, width=s(3.4))
    d.arc((s(39), s(0), s(67), s(28)), 230, 325, fill=CYAN_MID, width=s(3.4))

    # Pin body (map marker silhouette)
    d.ellipse((s(18), s(9), s(46), s(37)), fill=BROWN_DARK)
    d.polygon([(s(21), s(29)), (s(43), s(29)), (s(32), s(61))], fill=BROWN_DARK)
    d.ellipse((s(21), s(12), s(43), s(34)), fill=GOLD)
    d.polygon([(s(23), s(28)), (s(41), s(28)), (s(32), s(56))], fill=GOLD)
    d.arc((s(21), s(12), s(43), s(34)), 20, 160, fill=GOLD_HI, width=s(4.0))
    d.polygon([(s(34), s(31)), (s(41), s(29)), (s(32), s(56))], fill=ORANGE)
    d.line([(s(23), s(28)), (s(41), s(28))], fill=GOLD, width=s(3.0))
    d.ellipse((s(27), s(18), s(37), s(28)), fill=WHITE)
    d.ellipse((s(29), s(20), s(35), s(26)), fill=CYAN)
    d.ellipse((s(30), s(21), s(32), s(23)), fill=WHITE)

    return img.resize((16, 16), Image.NEAREST)


def make_spark_texture() -> Image.Image:
    """16x16 flat pixel spark texture (white; tinted in particle JSON)."""
    img = Image.new("RGBA", (16, 16), CLEAR)
    px = img.load()
    # Soft cross without anti-aliased blur: stepped alpha pixels.
    for y in range(16):
        for x in range(16):
            dx = abs(x - 7.5)
            dy = abs(y - 7.5)
            manhattan = dx + dy
            if manhattan < 1.5:
                px[x, y] = (255, 255, 255, 255)
            elif manhattan < 3.0:
                px[x, y] = (255, 255, 255, 200)
            elif manhattan < 4.8:
                px[x, y] = (255, 255, 255, 90)
    return img


def make_logo_32() -> Image.Image:
    """Hand-built 32x32 pixel-art logo. Upscaled with NEAREST only."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    px = img.load()

    def setp(x: int, y: int, color) -> None:
        if 0 <= x < 32 and 0 <= y < 32:
            px[x, y] = color

    def rect(x0: int, y0: int, x1: int, y1: int, color) -> None:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                setp(x, y, color)

    # Rounded pixel background frame.
    rect(2, 1, 29, 30, OUTLINE)
    rect(1, 2, 30, 29, OUTLINE)
    rect(3, 2, 28, 29, BG_DARK)
    rect(2, 3, 29, 28, BG_DARK)
    for x in range(4, 28):
        setp(x, 2, BORDER_DARK)
        setp(x, 29, BORDER_DARK)
    for y in range(4, 28):
        setp(2, y, BORDER_DARK)
        setp(29, y, BORDER_DARK)
    rect(2, 2, 2, 2, (0, 0, 0, 0))
    rect(29, 2, 29, 2, (0, 0, 0, 0))
    rect(2, 29, 2, 29, (0, 0, 0, 0))
    rect(29, 29, 29, 29, (0, 0, 0, 0))

    # Inner panel plate with stepped corners.
    rect(4, 4, 27, 27, BG_MID)
    for x, y in ((4, 4), (27, 4), (4, 27), (27, 27)):
        setp(x, y, BG_DARK)
    # Subtle pixel-stripe texture (flat, no gradients).
    for i in range(5):
        for j in range(5):
            if (i + j) % 2 == 0:
                setp(5 + i * 5, 5 + j * 5, (22, 48, 69, 255))
    # Corner rivets.
    for x, y in ((4, 4), (26, 4), (4, 26), (26, 26)):
        setp(x, y, CYAN_MID)
        setp(x + 1 if x < 16 else x - 1, y, BORDER)

    # Signal arcs: chunky flat cyan pixels around the pin head.
    for cx, direction in ((16, 1), (16, -1)):
        for r, color in ((13.8, CYAN), (11.4, CYAN_MID)):
            for deg in range(-46, 47, 2):
                a = math.radians(deg)
                x = int(round(cx + direction * r * math.cos(a)))
                y = int(round(11 + r * math.sin(a)))
                setp(x, y, color)
                setp(x, y + 1, color)

    # Pin (flat pixel shapes with dark outline).
    # Draw both outlines first, then both fills, so the neck stays connected.
    for y in range(15, 30):
        half = max(0, (29 - y) * 0.52)
        x0 = int(round(16 - half))
        x1 = int(round(16 + half))
        for x in range(x0 - 1, x1 + 2):
            if 0 <= x < 32:
                setp(x, y, BROWN_DARK)
    for y in range(0, 32):
        for x in range(0, 32):
            d = math.hypot(x - 16, y - 11)
            if d <= 8.2:
                setp(x, y, BROWN_DARK)

    for y in range(15, 27):
        half = max(0, (27 - y) * 0.52)
        x0 = int(round(16 - half))
        x1 = int(round(16 + half))
        for x in range(x0, x1 + 1):
            setp(x, y, GOLD if x <= 16 else ORANGE)
    for y in range(0, 32):
        for x in range(0, 32):
            d = math.hypot(x - 16, y - 11)
            if d <= 7.0:
                if x >= 17 and y >= 13:
                    setp(x, y, ORANGE)
                elif x >= 19 and y >= 10:
                    setp(x, y, ORANGE_DARK)
                else:
                    setp(x, y, GOLD)
    # Shaft highlight column / deep shade.
    for y in range(17, 24):
        setp(15, y, GOLD_HI)
    for y in range(19, 26):
        setp(18, y, ORANGE_DARK)
    # Flat highlights (top-left).
    for x, y in ((12, 6), (13, 5), (14, 5), (15, 4), (16, 4), (11, 7), (11, 8)):
        setp(x, y, GOLD_HI)
    # Ring / glowing center.
    for y in range(0, 32):
        for x in range(0, 32):
            d = math.hypot(x - 16, y - 11)
            if d <= 3.3:
                setp(x, y, WHITE)
            if d <= 2.3:
                setp(x, y, CYAN)
            if d <= 1.0:
                setp(x, y, WHITE)

    # Pixel sparkles.
    for x, y in ((6, 7), (25, 8), (7, 23)):
        setp(x, y, WHITE)
        setp(x - 1, y, CYAN)
        setp(x + 1, y, CYAN)
        setp(x, y - 1, CYAN)
        setp(x, y + 1, CYAN)

    return img


def main() -> None:
    ITEM_DIR.mkdir(parents=True, exist_ok=True)
    PARTICLE_DIR.mkdir(parents=True, exist_ok=True)
    ART.mkdir(parents=True, exist_ok=True)

    sprite = make_pin_sprite(64)
    sprite.save(ITEM_DIR / "sp_pin.png")
    make_spark_texture().save(PARTICLE_DIR / "signal_pin_spark.png")

    logo = make_logo_32().convert("RGB")
    logo.resize((512, 512), Image.NEAREST).save(ART / "logo_512.png")
    logo.resize((512, 512), Image.NEAREST).save(ART / "pack_icon_512.png")
    logo.resize((1024, 1024), Image.NEAREST).save(ART / "pack_icon_1024.png")
    logo.resize((256, 256), Image.NEAREST).save(BP / "pack_icon.png")
    logo.resize((256, 256), Image.NEAREST).save(RP / "pack_icon.png")
    print("signal-pin art generated")


if __name__ == "__main__":
    main()
