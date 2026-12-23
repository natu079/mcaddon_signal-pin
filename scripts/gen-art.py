#!/usr/bin/env python3
"""Generate Signal Pin pixel art: item texture, particle texture, pack icons."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
BP = ROOT / "packs" / "BP"
RP = ROOT / "packs" / "RP"
ART = ROOT / "art"
ITEM_DIR = RP / "textures" / "items"
PARTICLE_DIR = RP / "textures" / "particle"
ART_DIR = ART

CLEAR = (0, 0, 0, 0)
NAVY = (10, 22, 38, 255)
NAVY_2 = (15, 37, 57, 255)
DEEP = (8, 17, 30, 255)
CYAN = (72, 214, 240, 255)
CYAN_DIM = (39, 138, 168, 255)
TEAL = (29, 86, 110, 255)
GOLD = (249, 190, 66, 255)
GOLD_HI = (255, 229, 130, 255)
ORANGE = (231, 125, 43, 255)
BROWN = (91, 48, 14, 255)
BROWN_DARK = (48, 27, 10, 255)
WHITE = (244, 252, 255, 255)
PINK = (255, 111, 181, 255)


def make_pin_sprite(size: int = 64) -> Image.Image:
    """Signal pin sprite drawn at 4x then nearest-downsampled to 16x16."""
    scale = size / 64.0
    img = Image.new("RGBA", (size, size), CLEAR)
    d = ImageDraw.Draw(img)

    def s(v: float) -> int:
        return int(round(v * scale))

    # Signal waves (left and right arcs)
    for width, radius, alpha in ((4.0, 25.0, 255), (3.4, 18.0, 255)):
        pass
    d.arc((s(3), s(4), s(31), s(32)), 205, 325, fill=CYAN, width=s(4.0))
    d.arc((s(33), s(4), s(61), s(32)), 215, 335, fill=CYAN, width=s(4.0))
    d.arc((s(-3), s(0), s(25), s(28)), 215, 310, fill=CYAN_DIM, width=s(3.4))
    d.arc((s(39), s(0), s(67), s(28)), 230, 325, fill=CYAN_DIM, width=s(3.4))

    # Pin body (map marker silhouette)
    # outer dark outline
    d.ellipse((s(18), s(9), s(46), s(37)), fill=BROWN_DARK)
    d.polygon([(s(21), s(29)), (s(43), s(29)), (s(32), s(61))], fill=BROWN_DARK)
    # gold body
    d.ellipse((s(21), s(12), s(43), s(34)), fill=GOLD)
    d.polygon([(s(23), s(28)), (s(41), s(28)), (s(32), s(56))], fill=GOLD)
    # lower shade and highlight
    d.arc((s(21), s(12), s(43), s(34)), 20, 160, fill=GOLD_HI, width=s(4.0))
    d.polygon([(s(34), s(31)), (s(41), s(29)), (s(32), s(56))], fill=ORANGE)
    d.line([(s(23), s(28)), (s(41), s(28))], fill=GOLD, width=s(3.0))
    # inner ring / glow dot
    d.ellipse((s(27), s(18), s(37), s(28)), fill=WHITE)
    d.ellipse((s(29), s(20), s(35), s(26)), fill=CYAN)
    d.ellipse((s(30), s(21), s(32), s(23)), fill=WHITE)

    return img.resize((16, 16), Image.NEAREST)


def make_spark_texture() -> Image.Image:
    """16x16 soft four-point spark texture (white; tinted in particle JSON)."""
    size = 16
    img = Image.new("RGBA", (size, size), CLEAR)
    px = img.load()
    for y in range(size):
        for x in range(size):
            dx = abs(x - 7.5)
            dy = abs(y - 7.5)
            if dx + dy < 5.5:
                t = max(0.0, 1.0 - (dx + dy) / 5.5)
                a = int(255 * (t ** 1.5))
                px[x, y] = (255, 255, 255, a)
    # bright core + soft halo
    d = ImageDraw.Draw(img)
    d.ellipse((6, 6, 9, 9), fill=(255, 255, 255, 255))
    d.line([(7, 2), (8, 2)], fill=(255, 255, 255, 140))
    d.line([(2, 7), (2, 8)], fill=(255, 255, 255, 140))
    d.line([(13, 7), (13, 8)], fill=(255, 255, 255, 140))
    d.line([(7, 13), (8, 13)], fill=(255, 255, 255, 140))
    glow = img.filter(ImageFilter.GaussianBlur(0.8))
    return Image.alpha_composite(glow, img)


def make_pack_icon(sprite: Image.Image, size: int = 512) -> Image.Image:
    """Square pack icon: radar rings, glowing pin, signal arcs."""
    img = Image.new("RGBA", (size, size), NAVY)
    d = ImageDraw.Draw(img)

    # vertical gradient background
    for y in range(size):
        t = y / (size - 1)
        r = int(9 + 10 * t)
        g = int(24 + 22 * t)
        b = int(42 + 32 * t)
        d.line([(0, y), (size, y)], fill=(r, g, b, 255))

    # radar rings
    cx, cy = size // 2, int(size * 0.46)
    for radius, color, width in (
        (int(size * 0.44), (31, 88, 111, 255), max(2, size // 180)),
        (int(size * 0.33), (40, 118, 146, 255), max(2, size // 200)),
        (int(size * 0.22), (55, 152, 181, 255), max(1, size // 220)),
    ):
        d.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), outline=color, width=width)

    # diagonal grid dots
    step = max(18, size // 22)
    for gy in range(0, size, step):
        for gx in range(0, size, step):
            if (gx // step + gy // step) % 2 == 0:
                d.rectangle((gx, gy, gx + 1, gy + 1), fill=(38, 92, 116, 110))

    # glow behind pin
    glow = Image.new("RGBA", (size, size), CLEAR)
    gd = ImageDraw.Draw(glow)
    gd.ellipse(
        (int(size * 0.27), int(size * 0.18), int(size * 0.73), int(size * 0.64)),
        fill=(39, 172, 210, 85),
    )
    glow = glow.filter(ImageFilter.GaussianBlur(size * 0.055))
    img = Image.alpha_composite(img, glow)
    d = ImageDraw.Draw(img)

    # signal arcs
    arc_box_l = (int(size * 0.12), int(size * 0.24), int(size * 0.48), int(size * 0.62))
    arc_box_r = (int(size * 0.52), int(size * 0.24), int(size * 0.88), int(size * 0.62))
    d.arc(arc_box_l, 205, 332, fill=CYAN, width=max(4, size // 66))
    d.arc(arc_box_r, 208, 335, fill=CYAN, width=max(4, size // 66))

    # pin sprite scaled up crisp
    pin_size = int(size * 0.5)
    pin = sprite.resize((pin_size, pin_size), Image.NEAREST)
    # shadow
    shadow = Image.new("RGBA", (size, size), CLEAR)
    sd = ImageDraw.Draw(shadow)
    sd.ellipse(
        (int(size * 0.36), int(size * 0.76), int(size * 0.64), int(size * 0.82)),
        fill=(0, 0, 0, 100),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(size * 0.02))
    img = Image.alpha_composite(img, shadow)
    img.alpha_composite(pin, (int((size - pin_size) / 2), int(size * 0.17)))

    # corner sparkles
    d = ImageDraw.Draw(img)
    for x, y, r in (
        (int(size * 0.18), int(size * 0.2), max(4, size // 64)),
        (int(size * 0.82), int(size * 0.7), max(3, size // 80)),
        (int(size * 0.14), int(size * 0.7), max(2, size // 110)),
    ):
        d.line([(x - r * 2, y), (x + r * 2, y)], fill=WHITE, width=max(1, size // 160))
        d.line([(x, y - r * 2), (x, y + r * 2)], fill=WHITE, width=max(1, size // 160))

    # rounded border
    border = Image.new("RGBA", (size, size), CLEAR)
    bd = ImageDraw.Draw(border)
    bd.rounded_rectangle(
        (int(size * 0.035), int(size * 0.035), int(size * 0.965), int(size * 0.965)),
        radius=int(size * 0.11),
        outline=(67, 167, 196, 255),
        width=max(2, size // 96),
    )
    img = Image.alpha_composite(img, border)
    return img


def main() -> None:
    ITEM_DIR.mkdir(parents=True, exist_ok=True)
    PARTICLE_DIR.mkdir(parents=True, exist_ok=True)
    ART_DIR.mkdir(parents=True, exist_ok=True)

    sprite = make_pin_sprite(64)
    sprite.save(ITEM_DIR / "sp_pin.png")
    make_spark_texture().save(PARTICLE_DIR / "signal_pin_spark.png")

    pack512 = make_pack_icon(sprite, 512).convert("RGB")
    pack512.save(ART_DIR / "pack_icon_512.png")
    make_pack_icon(sprite, 1024).convert("RGB").save(ART_DIR / "pack_icon_1024.png")
    make_pack_icon(sprite, 256).convert("RGB").save(BP / "pack_icon.png")
    make_pack_icon(sprite, 256).convert("RGB").save(RP / "pack_icon.png")
    print("signal-pin art generated")


if __name__ == "__main__":
    main()
