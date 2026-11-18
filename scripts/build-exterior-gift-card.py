from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "gift-cards"
OUT.mkdir(parents=True, exist_ok=True)

EXTERIOR = Path("/var/folders/7s/vpcn5dts4fxgwbd_w3wm1d_80000gn/T/codex-clipboard-574aee1a-9214-4353-903d-6e8d6e4dcc5d.png")
LOGO = Path("/Users/alexwilliams/Downloads/redbricknobg.png")

W, H = 1088, 713  # 3.625 x 2.375 inches at 300 DPI, rounded to pixels
CREAM = (239, 232, 218, 255)
BURGUNDY = (103, 25, 25, 255)
CHARCOAL = (31, 31, 29, 255)

card = Image.new("RGBA", (W, H), CREAM)
draw = ImageDraw.Draw(card)

# Strong asymmetrical brand panel.
panel_x = 590
panel_center = (panel_x + W) // 2
draw.rectangle((panel_x, 0, W, H), fill=BURGUNDY)
draw.polygon([(530, 0), (panel_x, 0), (panel_x, H), (500, H)], fill=BURGUNDY)

# Restrained brick coursing on the brand panel.
for y in range(26, H, 42):
    draw.line((panel_x + 24, y, W - 18, y), fill=(139, 63, 58, 150), width=2)
    offset = 0 if (y // 42) % 2 else 42
    for x in range(panel_x + 24 + offset, W, 84):
        draw.line((x, y - 16, x, y), fill=(139, 63, 58, 130), width=2)

# Use the supplied transparent exterior exactly, with modest print-oriented
# contrast and color tuning rather than redrawing it.
building = Image.open(EXTERIOR).convert("RGBA")
rgb = building.convert("RGB")
rgb = ImageEnhance.Color(rgb).enhance(0.80)
rgb = ImageEnhance.Contrast(rgb).enhance(1.10)
rgb = ImageEnhance.Brightness(rgb).enhance(0.96)
building = Image.merge("RGBA", (*rgb.split(), building.getchannel("A")))
building.thumbnail((470, 390), Image.Resampling.LANCZOS)

# Subtle offset silhouette separates the façade from the flat background.
shadow_alpha = building.getchannel("A").filter(ImageFilter.GaussianBlur(8))
shadow = Image.new("RGBA", building.size, CHARCOAL)
shadow.putalpha(shadow_alpha.point(lambda a: int(a * 0.28)))
building_pos = (24, H - building.height - 24)
card.alpha_composite(shadow, (building_pos[0] + 8, building_pos[1] + 8))
card.alpha_composite(building, building_pos)

# Convert the supplied logo artwork to a warm-cream knockout, preserving its
# exact shapes while removing the white background.
source_logo = Image.open(LOGO).convert("RGBA")
alpha = Image.new("L", source_logo.size)
src = source_logo.load()
mask = alpha.load()
for y in range(source_logo.height):
    for x in range(source_logo.width):
        r, g, b, _ = src[x, y]
        mask[x, y] = max(0, min(255, (255 - min(r, g, b)) * 9))
logo = Image.new("RGBA", source_logo.size, CREAM)
logo.putalpha(alpha)
logo.thumbnail((320, 320), Image.Resampling.LANCZOS)
card.alpha_composite(logo, (panel_center - logo.width // 2, 105))

draw = ImageDraw.Draw(card)
font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 38)
label = "G I F T  C A R D"
bbox = draw.textbbox((0, 0), label, font=font)
label_x = panel_center - (bbox[2] - bbox[0]) // 2
draw.text((label_x, 458), label, font=font, fill=CREAM)
draw.line((panel_x + 65, 529, W - 45, 529), fill=(207, 176, 153, 255), width=3)

preview = card.convert("RGB")
preview.save(OUT / "redbrick-gift-card-front-v3.png", dpi=(300, 300), optimize=True)
preview.convert("CMYK").save(
    OUT / "redbrick-gift-card-front-v3-cmyk.jpg",
    dpi=(300, 300), quality=96, subsampling=0,
)

print(OUT / "redbrick-gift-card-front-v3.png")
print(OUT / "redbrick-gift-card-front-v3-cmyk.jpg")
