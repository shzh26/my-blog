"""Extend the water-gate image by mirroring its clean water/sky edges.

The generated outpaint added rocks and distant buildings that the user did not
want. The source plate already has calm water and misty sky, so mirrored edge
strips fill the 21:9 canvas without introducing new objects.
"""

from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
GALLERY = ROOT / "docs" / "public" / "gallery"
SOURCE = GALLERY / "gate-sky.webp"
OUTPUT = GALLERY / "gate-sky-wide.jpg"
TARGET_WIDTH = 2346
TARGET_HEIGHT = 1005

image = Image.open(SOURCE).convert("RGB")
center_width = round(image.width * TARGET_HEIGHT / image.height)
center = image.resize((center_width, TARGET_HEIGHT), Image.Resampling.LANCZOS)

left_width = (TARGET_WIDTH - center_width) // 2
right_width = TARGET_WIDTH - center_width - left_width

left_edge = center.crop((0, 0, left_width, TARGET_HEIGHT))
right_edge = center.crop((center_width - right_width, 0, center_width, TARGET_HEIGHT))

canvas = Image.new("RGB", (TARGET_WIDTH, TARGET_HEIGHT))
canvas.paste(ImageOps.mirror(left_edge), (0, 0))
canvas.paste(center, (left_width, 0))
canvas.paste(ImageOps.mirror(right_edge), (left_width + center_width, 0))
canvas.save(OUTPUT, quality=92, optimize=True)
print(f"{OUTPUT.name}: {TARGET_WIDTH}x{TARGET_HEIGHT}, center={center_width}")
