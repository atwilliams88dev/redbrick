from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "gift-cards"
OUT.mkdir(parents=True, exist_ok=True)

LOGO_PATH = Path("/Users/alexwilliams/Downloads/redbricknobg.png")
SIZE = (1088, 713)  # 3.625 x 2.375 inches at 300 DPI, rounded to pixels
MAROON = (103, 25, 25, 255)
CREAM = (239, 232, 218, 255)
GRAY = (201, 202, 200, 255)


def logo_mask():
    """Extract only the exact supplied burgundy artwork from its white field."""
    source = Image.open(LOGO_PATH).convert("RGBA")
    mask = Image.new("L", source.size)
    source_pixels = source.load()
    mask_pixels = mask.load()
    for y in range(source.height):
        for x in range(source.width):
            r, g, b, _ = source_pixels[x, y]
            mask_pixels[x, y] = max(0, min(255, (255 - min(r, g, b)) * 9))
    return source, mask


def centered_logo(color=None, max_size=390):
    source, mask = logo_mask()
    if color is None:
        logo = source.copy()
        logo.putalpha(mask)
    else:
        logo = Image.new("RGBA", source.size, color)
        logo.putalpha(mask)
    logo.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
    return logo


def place_center(card, logo):
    x = (SIZE[0] - logo.width) // 2
    y = (SIZE[1] - logo.height) // 2
    card.alpha_composite(logo, (x, y))


def save_pair(card, stem):
    rgb = card.convert("RGB")
    png_path = OUT / f"{stem}.png"
    jpg_path = OUT / f"{stem}-cmyk.jpg"
    rgb.save(png_path, dpi=(300, 300), optimize=True)
    rgb.convert("CMYK").save(jpg_path, dpi=(300, 300), quality=96, subsampling=0)
    print(png_path)
    print(jpg_path)


# Concept A: simple neutral gray with the exact original burgundy logo.
gray_card = Image.new("RGBA", SIZE, GRAY)
place_center(gray_card, centered_logo(max_size=450))
save_pair(gray_card, "redbrick-gift-card-gray")


# Concept B: maroon field with quiet cream brickwork and a cream logo.
maroon_card = Image.new("RGBA", SIZE, MAROON)
draw = ImageDraw.Draw(maroon_card)
brick_color = (204, 170, 148, 150)
mortar_y = 58
brick_w = 136
brick_h = 74

for row, y in enumerate(range(-16, SIZE[1] + brick_h, brick_h)):
    draw.line((0, y, SIZE[0], y), fill=brick_color, width=2)
    offset = -(brick_w // 2) if row % 2 else 0
    for x in range(offset, SIZE[0] + brick_w, brick_w):
        draw.line((x, y, x, y + brick_h), fill=brick_color, width=2)

# A maroon disc quiets the pattern behind the mark while remaining seamless.
disc_box = (314, 122, 774, 582)
draw.ellipse(disc_box, fill=MAROON)
place_center(maroon_card, centered_logo(color=CREAM, max_size=430))
save_pair(maroon_card, "redbrick-gift-card-maroon-brick")
