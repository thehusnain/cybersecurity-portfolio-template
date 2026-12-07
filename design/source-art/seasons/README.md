# Seasonal desktop scenery

Keep the four generated, full-resolution landscape sources here as `spring-source.png`, `summer-source.png`, `autumn-source.png`, and `winter-source.png`. They are designed as realistic ultrawide scenery first, with a calm, low-detail middle for the desktop text and icons. The finished, palette-reduced nearest-neighbor versions are created in `public/assets/seasons/` by running `python3 scripts/pixelate-season-backgrounds.py`.

The pixel conversion crops to 21:9, downsamples to 504 × 216, quantizes to 112 colors without dithering, then scales up to 2016 × 864 with nearest-neighbor interpolation. This matches the desktop viewport while keeping the scenery crisp without adding a texture overlay.
