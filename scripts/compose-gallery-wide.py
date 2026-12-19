"""Compose outpainted gallery backgrounds with the untouched original center.

The image model generates side extensions, but it may slightly reinterpret the
central painting. Pasting the original 16:9 frame back guarantees that hotspot
coordinates and artwork remain exact. A small edge feather hides the seam.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
GALLERY = ROOT / "docs" / "public" / "gallery"
EDGE_FEATHER_PX = 72

ITEMS = [
    ("v5-garden.jpg", ".wide-garden.jpg", "v5-garden-wide.jpg"),
    ("v6-cathedral.jpg", ".wide-cathedral.jpg", "v6-cathedral-wide.jpg"),
    ("v4-dome.jpg", ".wide-dome.jpg", "v4-dome-wide.jpg"),
    ("gate-sky.webp", ".wide-gate.jpg", "gate-sky-wide.jpg"),
    ("v6-library.jpg", ".wide-library.jpg", "v6-library-wide.jpg"),
]


def edge_mask(size: tuple[int, int], feather: int) -> Image.Image:
    width, height = size
    mask = Image.new("L", (width, height), 255)
    if feather <= 0:
        return mask

    for x in range(feather):
        alpha = round(255 * (x + 1) / feather)
        for y in range(height):
            mask.putpixel((x, y), alpha)
            mask.putpixel((width - 1 - x, y), alpha)
    return mask


def compose(original_name: str, generated_name: str, output_name: str) -> None:
    generated = Image.open(GALLERY / generated_name).convert("RGB")
    original = Image.open(GALLERY / original_name).convert("RGB")

    target_height = generated.height
    target_width = round(original.width * target_height / original.height)
    original_resized = original.resize(
        (target_width, target_height), Image.Resampling.LANCZOS
    )

    x = (generated.width - target_width) // 2
    mask = edge_mask((target_width, target_height), EDGE_FEATHER_PX)
    generated.paste(original_resized, (x, 0), mask)

    output_path = GALLERY / output_name
    generated.save(output_path, quality=92, optimize=True)
    print(f"{output_name}: {generated.width}x{generated.height}, center={target_width}x{target_height}")


if __name__ == "__main__":
    for item in ITEMS:
        compose(*item)
