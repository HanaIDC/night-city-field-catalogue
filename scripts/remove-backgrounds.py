import json
import os
from pathlib import Path
from PIL import Image
from rembg import remove, new_session

DATA_DIR = Path(r"Y:\Cyberpunk item list\data")
ITEMS_PATH = DATA_DIR / "items.json"
PIC_DIR = DATA_DIR / "pictures"

def has_transparent_background(img: Image.Image) -> bool:
    if img.mode != "RGBA":
        return False
    w, h = img.size
    if w < 10 or h < 10:
        return False
    alpha = img.getchannel("A")
    # Sample border pixels (top, bottom, left, right)
    border = []
    step_x = max(1, w // 40)
    step_y = max(1, h // 40)
    for x in range(0, w, step_x):
        border.append(alpha.getpixel((x, 0)))
        border.append(alpha.getpixel((x, h - 1)))
    for y in range(0, h, step_y):
        border.append(alpha.getpixel((0, y)))
        border.append(alpha.getpixel((w - 1, y)))
    transparent_border = sum(1 for a in border if a < 25)
    return (transparent_border / len(border)) >= 0.35

def trim_transparent(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    bbox = rgba.getbbox()
    if not bbox:
        return rgba
    cropped = rgba.crop(bbox)
    return cropped

def save_rgba_same_ext(img: Image.Image, target_path: Path):
    ext = target_path.suffix.lower()
    if ext == ".png":
        img.save(target_path, format="PNG", optimize=True)
    else:
        # Save as RGBA WebP (even if original was .jpg, rename? Better: keep exact filename, browsers render WebP/PNG regardless of ext, or convert .jpg -> .webp)
        if ext in (".jpg", ".jpeg"):
            # Electron/Chromium sniffs magic bytes, or we save as WebP with .webp extension
            # Check if user-state.json references exact filename; to be 100% safe with cp-pic, save PNG/WebP
            img.save(target_path, format="WEBP", quality=92, method=4)
        else:
            img.save(target_path, format="WEBP", quality=92, method=4)

def main():
    items_data = json.loads(ITEMS_PATH.read_text(encoding="utf-8"))
    active_ids = {
        it["id"]
        for it in items_data["items"]
        if it.get("category") not in ("Clothes", "Pets")
    }

    pic_files = []
    for p in sorted(PIC_DIR.iterdir()):
        if not p.is_file():
            continue
        if p.stem in active_ids and p.suffix.lower() in (".webp", ".png", ".jpg", ".jpeg"):
            pic_files.append(p)

    print(f"Found {len(pic_files)} active item pictures to process.", flush=True)
    session = None
    already_transparent = 0
    cutout_done = 0
    errors = 0

    for idx, p in enumerate(pic_files, 1):
        try:
            with Image.open(p) as im:
                im.load()
                if has_transparent_background(im):
                    trimmed = trim_transparent(im)
                    save_rgba_same_ext(trimmed, p)
                    already_transparent += 1
                else:
                    if session is None:
                        print("Initializing rembg u2net session...", flush=True)
                        session = new_session("u2net")
                    out = remove(im.convert("RGBA"), session=session)
                    trimmed = trim_transparent(out)
                    save_rgba_same_ext(trimmed, p)
                    cutout_done += 1
                    if cutout_done % 10 == 0:
                        print(f"Progress: {idx}/{len(pic_files)} (cutouts: {cutout_done}, already transparent: {already_transparent})", flush=True)
        except Exception as e:
            errors += 1
            print(f"ERROR on {p.name}: {e}", flush=True)

    print(f"FINISHED! Cutouts removed: {cutout_done}, Already transparent (trimmed): {already_transparent}, Errors: {errors}", flush=True)

if __name__ == "__main__":
    main()
