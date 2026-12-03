"""Write sharp WebP siblings next to the JPEG art. Scenes stay full size."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
QUALITY = 82
CARD_MAX_WIDTH = 1600


def save(src: Path, limit_width: bool) -> None:
    image = Image.open(src).convert("RGB")
    if limit_width and image.width > CARD_MAX_WIDTH:
        height = round(image.height * CARD_MAX_WIDTH / image.width)
        image = image.resize((CARD_MAX_WIDTH, height), Image.Resampling.LANCZOS)
    dest = src.with_suffix(".webp")
    image.save(dest, "WEBP", quality=QUALITY, method=6)


def main() -> None:
    for path in sorted((ROOT / "public/scenes").glob("*.jpg")):
        save(path, limit_width=False)
    for path in sorted((ROOT / "public/illustrations").glob("*.jpg")):
        save(path, limit_width=True)


if __name__ == "__main__":
    main()
