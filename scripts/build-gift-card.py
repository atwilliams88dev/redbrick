from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "gift-cards"
OUT.mkdir(parents=True, exist_ok=True)

background_path = Path("/Users/alexwilliams/.codex/generated_images/01a12c31-cdb7-72e2-8c35-d44c12ff890f/exec-788448a5-e23c-4512-acdd-5fea5210da57.png")
logo_path = Path("/Users/alexwilliams/Downloads/redbricknobg.png")

# 3.625 x 2.375 inches at 300 dpi, rounded to whole pixels.
size = (1088, 713)
card = Image.open(background_path).convert("RGB")
card = ImageOps.fit(card, size, method=Image.Resampling.LANCZOS)

# Turn the supplied white logo background transparent while preserving its
# original burgundy artwork exactly.
logo = Image.open(logo_path).convert("RGBA")
pixels = logo.load()
for y in range(logo.height):
    for x in range(logo.width):
        r, g, b, _ = pixels[x, y]
        whiteness = min(r, g, b)
        alpha = max(0, min(255, (255 - whiteness) * 9))
        pixels[x, y] = (r, g, b, alpha)

logo_size = 350
logo.thumbnail((logo_size, logo_size), Image.Resampling.LANCZOS)
logo_x = (size[0] - logo.width) // 2
logo_y = 145
card_rgba = card.convert("RGBA")
card_rgba.alpha_composite(logo, (logo_x, logo_y))

draw = ImageDraw.Draw(card_rgba)
font_path = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
font = ImageFont.truetype(font_path, 38)
label = "G I F T   C A R D"
bbox = draw.textbbox((0, 0), label, font=font)
label_x = (size[0] - (bbox[2] - bbox[0])) // 2
label_y = 535
draw.text((label_x, label_y), label, font=font, fill=(109, 26, 25, 255))

preview = card_rgba.convert("RGB")
preview.save(OUT / "redbrick-gift-card-front-v2.png", dpi=(300, 300), optimize=True)
preview.convert("CMYK").save(
    OUT / "redbrick-gift-card-front-v2-cmyk.jpg",
    dpi=(300, 300),
    quality=96,
    subsampling=0,
)

print(OUT / "redbrick-gift-card-front-v2.png")
print(OUT / "redbrick-gift-card-front-v2-cmyk.jpg")
