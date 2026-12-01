"""Cut the painting out of each bundled scan so the table can show it inside our own frame."""

import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CARDS = ROOT / "public" / "cards"
OUT = ROOT / "public" / "illustrations"
TYPES = json.loads(Path("/tmp/card-types.json").read_text())
BY_ID = {row["id"]: row["type"] for row in TYPES}


def box_for(kind: str, wide: bool) -> tuple[float, float, float, float]:
    if kind == "investigator":
        return (0.04, 0.18, 0.52, 0.82)
    if kind == "skill":
        return (0.12, 0.15, 0.86, 0.56)
    if kind == "agenda":
        return (0.04, 0.08, 0.44, 0.90) if wide else (0.08, 0.12, 0.92, 0.46)
    if kind == "act":
        return (0.56, 0.08, 0.97, 0.90) if wide else (0.08, 0.12, 0.92, 0.46)
    if kind == "enemy":
        return (0.07, 0.60, 0.93, 0.96)
    if kind == "location":
        return (0.05, 0.11, 0.95, 0.47)
    if kind in {"treachery", "event"}:
        return (0.10, 0.06, 0.90, 0.44)
    if kind == "scenario":
        return (0.06, 0.10, 0.94, 0.48)
    return (0.12, 0.16, 0.88, 0.52)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    written = 0
    for path in sorted(CARDS.iterdir()):
        if path.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
            continue
        stem = path.stem
        if stem.endswith("b"):
            continue
        kind = BY_ID.get(stem, "asset")
        image = Image.open(path).convert("RGB")
        width, height = image.size
        left, top, right, bottom = box_for(kind, width > height)
        crop = image.crop((int(width * left), int(height * top), int(width * right), int(height * bottom)))
        crop.save(OUT / f"{stem}.jpg", quality=86)
        written += 1
    print(written)


if __name__ == "__main__":
    main()
