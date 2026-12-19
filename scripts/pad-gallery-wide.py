"""Create 21:9 references with the original 16:9 frame centered for outpainting."""

from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
GALLERY = ROOT / "docs" / "public" / "gallery"
WIDTH, HEIGHT = 2346, 1005

ITEMS = [
    ("v5-garden.jpg", ".pad-garden.jpg"),
    ("v6-cathedral.jpg", ".pad-cathedral.jpg"),
    ("v4-dome.jpg", ".pad-dome.jpg"),
    ("gate-sky.webp", ".pad-gate.jpg"),
    ("v6-library.jpg", ".pad-library.jpg"),
]

for source, target in ITEMS:
    original = Image.open(GALLERY / source).convert("RGB")
    center_width = round(original.width * HEIGHT / original.height)
    center = original.resize((center_width, HEIGHT), Image.Resampling.LANCZOS)

    # A heavily blurred edge fill avoids pure-black ambiguity while the image
    # model replaces the side regions with coherent architecture.
    background = original.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
    background = background.filter(ImageFilter.GaussianBlur(42))
    canvas = background.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
    x = (WIDTH - center_width) // 2
    canvas.paste(center, (x, 0))
    canvas.save(GALLERY / target, quality=94)
    print(target, x, center_width)
