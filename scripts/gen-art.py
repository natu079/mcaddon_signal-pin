#!/usr/bin/env python3
"""Generate Signal Pin pixel art: item texture, particle texture, pixel logo."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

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


def make_pin_sprite() -> Image.Image:
    """Hand-built 16x16 item icon (flat pixels, symmetric)."""
    img = Image.new("RGBA", (16, 16), CLEAR)
    px = img.load()

    def setp(x: int, y: int, color) -> None:
        if 0 <= x < 16 and 0 <= y < 16:
            px[x, y] = color

    # Signal arcs (left then mirrored right).
    for x, y, color in (
        (3, 2, CYAN), (2, 3, CYAN), (2, 4, CYAN), (2, 5, CYAN), (2, 6, CYAN), (3, 7, CYAN),
    ):
        setp(x, y, color)
        setp(15 - x, y, color)

    # (y, outline_left, outline_right, fill_left, fill_right)
    rows = [
        (1, 6, 9, 9, 6),
        (2, 4, 11, 5, 10),
        (3, 4, 11, 5, 10),
        (4, 4, 11, 5, 10),
        (5, 4, 11, 5, 10),
        (6, 5, 10, 6, 9),
        (7, 5, 10, 6, 9),
        (8, 6, 9, 7, 8),
        (9, 6, 9, 7, 8),
        (10, 6, 9, 7, 8),
        (11, 6, 9, 7, 8),
        (12, 6, 9, 7, 8),
        (13, 7, 8, 8, 7),
    ]
    for y, ox0, ox1, _, _ in rows:
        for x in range(ox0, ox1 + 1):
            setp(x, y, BROWN_DARK)
    for y, _, _, fx0, fx1 in rows:
        if fx0 > fx1:
            continue
        for x in range(fx0, fx1 + 1):
            if x >= 10:
                setp(x, y, ORANGE_DARK)
            elif x >= 8:
                setp(x, y, ORANGE)
            else:
                setp(x, y, GOLD)

    # Top-left highlight.
    for x, y in ((5, 2), (5, 3), (6, 2)):
        setp(x, y, GOLD_HI)
    # Shaft highlight.
    setp(7, 10, GOLD_HI)

    # Center glow ring (white ring, cyan center).
    for y in range(3, 7):
        for x in range(6, 10):
            border = x in (6, 9) or y in (3, 6)
            setp(x, y, WHITE if border else CYAN)

    return img


def make_marker_texture(sprite: Image.Image) -> Image.Image:
    """White, tintable floating pin marker (transparent center hole)."""
    img = Image.new("RGBA", (16, 16), CLEAR)
    src = sprite.convert("RGBA")
    for y in range(16):
        for x in range(16):
            if src.getpixel((x, y))[3] > 0:
                img.putpixel((x, y), (255, 255, 255, 255))
    # Center hole in the pin head.
    for x, y in ((7, 4), (8, 4), (7, 5), (8, 5)):
        img.putpixel((x, y), CLEAR)
    return img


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

    # Rounded pixel frame.
    rect(2, 1, 29, 30, OUTLINE)
    rect(1, 2, 30, 29, OUTLINE)
    rect(2, 2, 29, 29, BG_DARK)
    for x, y in ((1, 1), (30, 1), (1, 30), (30, 30)):
        setp(x, y, (0, 0, 0, 0))
    # Panel and thin inner border.
    rect(3, 3, 28, 28, BORDER_DARK)
    rect(4, 4, 27, 27, BG_MID)
    rect(5, 5, 26, 26, BG_MID)
    for x, y in ((4, 4), (27, 4), (4, 27), (27, 27)):
        setp(x, y, BG_DARK)

    # Signal wave parentheses (left arc mirrored to the right).
    left_arc = [
        (7, 4, CYAN), (8, 4, CYAN),
        (6, 5, CYAN), (7, 5, CYAN),
        (6, 6, CYAN_MID),
        (5, 7, CYAN), (6, 7, CYAN_MID),
        (5, 8, CYAN_MID), (5, 9, CYAN_MID),
        (4, 10, CYAN), (5, 10, CYAN_MID),
        (4, 11, CYAN), (5, 11, CYAN_MID),
        (4, 12, CYAN), (5, 12, CYAN_MID),
        (5, 13, CYAN_MID), (5, 14, CYAN_MID),
        (5, 15, CYAN), (6, 15, CYAN_MID),
        (6, 16, CYAN), (7, 16, CYAN_MID),
        (6, 17, CYAN), (7, 17, CYAN),
        (7, 18, CYAN), (8, 18, CYAN),
    ]
    for x, y, color in left_arc:
        setp(x, y, color)
        setp(31 - x, y, color)

    # Pin silhouette rows: (y, outline_left, outline_right, fill_left, fill_right)
    rows = [
        (4, 12, 19, 19, 12),
        (5, 10, 21, 12, 19),
        (6, 9, 22, 11, 20),
        (7, 8, 23, 10, 21),
        (8, 8, 23, 9, 22),
        (9, 7, 24, 9, 22),
        (10, 7, 24, 8, 23),
        (11, 7, 24, 8, 23),
        (12, 7, 24, 8, 23),
        (13, 8, 23, 9, 22),
        (14, 8, 23, 9, 22),
        (15, 9, 22, 10, 21),
        (16, 10, 21, 11, 20),
        (17, 11, 20, 12, 19),
        (18, 11, 20, 12, 19),
        (19, 12, 19, 13, 18),
        (20, 12, 19, 13, 18),
        (21, 13, 18, 14, 17),
        (22, 13, 18, 14, 17),
        (23, 14, 17, 15, 16),
        (24, 14, 17, 15, 16),
        (25, 14, 17, 15, 16),
        (26, 15, 16, 16, 15),
    ]
    for y, ox0, ox1, _, _ in rows:
        for x in range(ox0, ox1 + 1):
            setp(x, y, BROWN_DARK)
    for y, _, _, fx0, fx1 in rows:
        if fx0 > fx1:
            continue
        for x in range(fx0, fx1 + 1):
            if x >= 21:
                setp(x, y, ORANGE_DARK)
            elif x >= 18:
                setp(x, y, ORANGE)
            else:
                setp(x, y, GOLD)

    # Flat highlights (top-left of the head).
    for x, y in ((12, 6), (13, 6), (12, 7), (13, 7), (14, 8), (12, 8), (11, 8), (10, 9)):
        setp(x, y, GOLD_HI)
    # Shaft highlight column.
    for y in range(19, 24):
        setp(14, y, GOLD_HI)

    # Center ring / glowing dot.
    for y in range(0, 32):
        for x in range(0, 32):
            d = math.hypot((x + 0.5) - 16.0, (y + 0.5) - 11.0)
            if d <= 3.1:
                setp(x, y, WHITE)
            if d <= 2.2:
                setp(x, y, CYAN)
            if d <= 1.0:
                setp(x, y, WHITE)

    # Corner sparkles.
    for x, y in ((7, 23), (24, 23)):
        setp(x, y, WHITE)
        setp(x - 1, y, CYAN_MID)
        setp(x + 1, y, CYAN_MID)
        setp(x, y - 1, CYAN_MID)
        setp(x, y + 1, CYAN_MID)

    return img



FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def pixel_text(text: str, size: int, scale: int, color, shadow=(8, 16, 26, 255)):
    font = ImageFont.truetype(FONT_B, size)
    box = font.getbbox(text)
    w = box[2] - box[0] + 3
    h = box[3] - box[1] + 3
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).text((1 - box[0], 1 - box[1]), text, font=font, fill=255)
    mask = mask.point(lambda v: 255 if v >= 110 else 0)
    low = Image.new("RGBA", (w + 1, h + 1), (0, 0, 0, 0))
    shadow_mask = Image.new("L", (w + 1, h + 1), 0)
    shadow_mask.paste(mask, (1, 1))
    low.paste(shadow, (0, 0), shadow_mask)
    low.paste(color, (0, 0), mask)
    return low.resize(((w + 1) * scale, (h + 1) * scale), Image.NEAREST)


def draw_thumbnail(logo32: Image.Image) -> Image.Image:
    width, height = 720, 340
    img = Image.new("RGBA", (width, height), (16, 28, 42, 255))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, width - 1, height - 1), outline=(32, 72, 94, 255), width=4)
    d.rectangle((10, 10, width - 11, height - 11), outline=(23, 49, 68, 255), width=2)

    icon = logo32.resize((256, 256), Image.NEAREST)
    img.alpha_composite(icon, (36, 42))

    white = (240, 247, 252, 255)
    cyan = (126, 214, 236, 255)
    muted = (150, 176, 194, 255)
    dim = (100, 124, 142, 255)

    img.alpha_composite(pixel_text("SIGNAL", 20, 3, white), (332, 62))
    img.alpha_composite(pixel_text("PIN", 20, 3, cyan), (332, 122))
    img.alpha_composite(pixel_text("SHOW YOUR SPOT", 10, 2, cyan), (336, 194))
    img.alpha_composite(pixel_text("SHARE THE SIGNAL", 10, 2, muted), (336, 216))
    img.alpha_composite(pixel_text("MINECRAFT BEDROCK ADDON", 8, 2, dim), (336, 270))
    return img


def main() -> None:
    ITEM_DIR.mkdir(parents=True, exist_ok=True)
    PARTICLE_DIR.mkdir(parents=True, exist_ok=True)
    ART.mkdir(parents=True, exist_ok=True)

    sprite = make_pin_sprite()
    sprite.save(ITEM_DIR / "sp_pin.png")
    make_marker_texture(sprite).save(PARTICLE_DIR / "signal_pin_marker.png")
    make_spark_texture().save(PARTICLE_DIR / "signal_pin_spark.png")

    logo_rgba = make_logo_32()
    draw_thumbnail(logo_rgba).convert("RGB").save(ART / "mcpedl_thumbnail_720x340.png")
    logo = logo_rgba.convert("RGB")
    logo.resize((512, 512), Image.NEAREST).save(ART / "logo_512.png")
    logo.resize((512, 512), Image.NEAREST).save(ART / "pack_icon_512.png")
    logo.resize((1024, 1024), Image.NEAREST).save(ART / "pack_icon_1024.png")
    logo.resize((256, 256), Image.NEAREST).save(BP / "pack_icon.png")
    logo.resize((256, 256), Image.NEAREST).save(RP / "pack_icon.png")
    print("signal-pin art generated")


if __name__ == "__main__":
    main()
