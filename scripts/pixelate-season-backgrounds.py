#!/usr/bin/env python3
"""Convert generated seasonal landscape sources into clean pixel-art wallpapers."""

from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIR = ROOT / "design" / "source-art" / "seasons"
OUTPUT_DIR = ROOT / "public" / "assets" / "seasons"
PIXEL_SIZE = (504, 216)
OUTPUT_SIZE = (2016, 864)
PALETTE_COLORS = 112
SEASONS = ("spring", "summer", "autumn", "winter")


def crop_to_21_9(image: Image.Image) -> Image.Image:
    width, height = image.size
    target_ratio = 21 / 9
    ratio = width / height
    if ratio > target_ratio:
        crop_width = round(height * target_ratio)
        left = (width - crop_width) // 2
        return image.crop((left, 0, left + crop_width, height))
    crop_height = round(width / target_ratio)
    top = (height - crop_height) // 2
    return image.crop((0, top, width, top + crop_height))


def pixelate(source: Path, destination: Path) -> None:
    with Image.open(source) as image:
        rgb = crop_to_21_9(image.convert("RGB"))
        small = rgb.resize(PIXEL_SIZE, Image.Resampling.LANCZOS)
        indexed = small.quantize(colors=PALETTE_COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        pixel_art = indexed.convert("RGB").resize(OUTPUT_SIZE, Image.Resampling.NEAREST)
        destination.parent.mkdir(parents=True, exist_ok=True)
        pixel_art.save(destination, format="PNG", optimize=True)
    print(f"Created {destination.relative_to(ROOT)}")


def main() -> None:
    missing = [SOURCE_DIR / f"{season}-source.png" for season in SEASONS if not (SOURCE_DIR / f"{season}-source.png").is_file()]
    if missing:
        names = ", ".join(path.name for path in missing)
        raise SystemExit(f"Missing generated source image(s) in {SOURCE_DIR}: {names}")
    for season in SEASONS:
        pixelate(SOURCE_DIR / f"{season}-source.png", OUTPUT_DIR / f"{season}.png")


if __name__ == "__main__":
    main()
