#!/usr/bin/env python3
"""Generate SkyLite PWA icons with Pillow.

Usage:
    python3 tools/make_icons.py

Requires Pillow (pip install Pillow).
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

BASE = 1024
OUT_DIR = Path(__file__).resolve().parent.parent / "icons"


def lerp(start: int, end: int, t: float) -> int:
    return int(start + (end - start) * t)


def make_gradient(size: int) -> Image.Image:
    """Sky blue -> indigo gradient, built small and upscaled."""
    small = Image.new("RGB", (256, 256))
    pixels = small.load()
    for y in range(256):
        for x in range(256):
            t = (x + y) / 510
            pixels[x, y] = (
                lerp(14, 99, t),
                lerp(165, 102, t),
                lerp(233, 241, t),
            )
    return small.resize((size, size), Image.BICUBIC).convert("RGBA")


def draw_cloud(draw, project, size, scale, fill, dy=0.0):
    def circle(x, y, radius):
        cx, cy = project(x, y + dy)
        r = radius * size * scale
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill)

    circle(0.31, 0.600, 0.105)
    circle(0.44, 0.525, 0.135)
    circle(0.57, 0.605, 0.090)

    x0, y0 = project(0.24, 0.600 + dy)
    x1, y1 = project(0.63, 0.705 + dy)
    draw.rounded_rectangle(
        [x0, y0, x1, y1], radius=0.05 * size * scale, fill=fill
    )


def draw_icon(size: int = BASE, maskable: bool = False) -> Image.Image:
    img = make_gradient(size)
    scale = 0.82 if maskable else 1.0

    def project(x, y):
        return (
            ((x - 0.5) * scale + 0.5) * size,
            ((y - 0.5) * scale + 0.5) * size,
        )

    # Soft highlight in the upper-right corner.
    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    cx, cy = project(0.78, 0.18)
    radius = 0.30 * size * scale
    draw.ellipse(
        [cx - radius, cy - radius, cx + radius, cy + radius],
        fill=(255, 255, 255, 70),
    )
    overlay = overlay.filter(ImageFilter.GaussianBlur(0.12 * size))
    img = Image.alpha_composite(img, overlay)

    # Sun glow + sun.
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(glow)
    sun_x, sun_y = project(0.67, 0.30)
    sun_r = 0.13 * size * scale
    draw.ellipse(
        [
            sun_x - sun_r * 1.7,
            sun_y - sun_r * 1.7,
            sun_x + sun_r * 1.7,
            sun_y + sun_r * 1.7,
        ],
        fill=(253, 224, 71, 60),
    )
    glow = glow.filter(ImageFilter.GaussianBlur(0.06 * size))
    img = Image.alpha_composite(img, glow)

    draw = ImageDraw.Draw(img)
    draw.ellipse(
        [sun_x - sun_r, sun_y - sun_r, sun_x + sun_r, sun_y + sun_r],
        fill=(253, 224, 71, 255),
    )

    # Cloud shadow.
    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw_cloud(
        ImageDraw.Draw(shadow),
        project,
        size,
        scale,
        fill=(8, 20, 45, 60),
        dy=0.018,
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(0.02 * size))
    img = Image.alpha_composite(img, shadow)

    # Cloud.
    draw_cloud(
        ImageDraw.Draw(img),
        project,
        size,
        scale,
        fill=(255, 255, 255, 238),
    )

    return img


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    base = draw_icon(BASE, maskable=False)
    base.resize((512, 512), Image.LANCZOS).save(
        OUT_DIR / "icon-512.png", optimize=True
    )
    base.resize((192, 192), Image.LANCZOS).save(
        OUT_DIR / "icon-192.png", optimize=True
    )
    base.resize((180, 180), Image.LANCZOS).save(
        OUT_DIR / "apple-touch-icon.png", optimize=True
    )

    maskable = draw_icon(BASE, maskable=True)
    maskable.resize((512, 512), Image.LANCZOS).save(
        OUT_DIR / "icon-maskable-512.png", optimize=True
    )

    print(f"Wrote icons to {OUT_DIR}")


if __name__ == "__main__":
    main()
