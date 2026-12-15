#!/usr/bin/env python3
"""
Extraction reproductible des ressources graphiques du catalogue PDF
« CATALOGUE JEFF DE BRUGES à jour sd.pdf » (catalogue cadeaux entreprise 2026/2027).

Prérequis : poppler-utils (pdfimages, pdftoppm) et Pillow.
Usage     : python3 -I scripts/assets/build_catalogue_assets.py chemin/vers/catalogue.pdf

Produit :
  public/media/catalogue/*.webp    photographies produits / ambiance (aucune retouche
                                   de l'apparence : recadrage et compression uniquement)
  public/media/chocolats/*.webp    chocolats individuels du guide de dégustation (p.3-4)
  public/brand/*.png               logo officiel isolé depuis la 4e de couverture
  data/catalogue/media-manifest.json  inventaire (fichier, source, page, dimensions, alt)

Les photographies sont extraites à leur résolution native (≈150 ppi dans le PDF),
jamais agrandies, jamais déformées (proportions conservées).
"""
import json
import os
import subprocess
import sys
import tempfile
from collections import deque

from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_CAT = os.path.join(ROOT, "public", "media", "catalogue")
OUT_CHOC = os.path.join(ROOT, "public", "media", "chocolats")
OUT_BRAND = os.path.join(ROOT, "public", "brand")
MANIFEST = os.path.join(ROOT, "data", "catalogue", "media-manifest.json")
MAX_SIDE = 1800
QUALITY = 84

# ---------------------------------------------------------------------------
# Correspondance image PDF -> ressource. Les identifiants « i-PPP-NNN » sont ceux
# de `pdfimages -p` (PPP = page/planche du PDF, NNN = numéro d'image).
# crop = (x0, y0, x1, y1) en fractions de l'image ; square = élargit au carré.
# mask = identifiant du masque de transparence (smask) associé.
# ---------------------------------------------------------------------------
PHOTOS = [
    # key, image, page, alt, options
    ("couverture-cuillere", "i-001-000", 1, "Couverture du catalogue : cuillère nappée de chocolat Jeff de Bruges", {}),
    ("plantation-cacao", "i-002-001", 2, "Récolte de cabosses de cacao dans une plantation", {}),
    ("ballotin-ouvert", "i-002-002", 2, "Ballotin Jeff de Bruges ouvert, rempli de chocolats assortis", {"mask": "i-002-003"}),
    ("boite-assortiment-turquoise", "i-004-008", 4, "Grande boîte turquoise de chocolats assortis nouée d'un ruban Jeff de Bruges", {"mask": "i-004-009"}),
    ("ballotins-pile", "i-005-010", 5, "Pile de ballotins Jeff de Bruges et ballotin ouvert sur fond turquoise", {}),
    ("boites-cacao-bleu-marron", "i-005-011", 5, "Boîtes cacao bleu et marron : rectangle, rondes et carrées", {"mask": "i-005-012"}),
    ("boites-specialites", "i-006-013", 6, "Trois boîtes spécialités nouées d'un ruban turquoise", {}),
    ("macao-bambou-bonbons", "i-007-018", 7, "Boîtes Macao bambou garnies de bonbons de chocolat", {}),
    ("macao-bambou-carres", "i-007-019", 7, "Boîte Macao bambou de carrés de chocolat, ouverte et fermée", {"mask": "i-007-020"}),
    ("macao-bambou-carres-gamme", "i-007-021", 7, "Gamme de boîtes Macao bambou de carrés de chocolat", {"mask": "i-007-022"}),
    ("giandujas-boite-metal", "i-008-082", 8, "Boîte métal Giandujas aux deux noisettes", {"mask": "i-008-083"}),
    ("giandujas-ouverte", "i-008-023", 8, "Boîte métal Giandujas ouverte, giandujas emballés", {"mask": "i-008-024"}),
    ("giandujas-joyeux", "i-008-026", 8, "Boîte métal Joyeux Giandujas rose", {}),
    ("giandujas-gamme", "i-008-085", 8, "Gamme de boîtes Giandujas", {"mask": "i-008-086"}),
    ("gianduja-detail", "i-008-089", 8, "Gianduja aux deux noisettes, emballé et coupé", {"mask": "i-008-090"}),
    ("divins-desserts-boite", "i-009-152", 9, "Boîtes pâtissières Les Divins Desserts", {}),
    ("divins-desserts-ouverte", "i-009-095", 9, "Boîte Les Divins Desserts ouverte", {}),
    ("juliettes-boites", "i-010-157", 10, "Boîtes Les Juliettes, rectangle et carrée, ruban framboise", {"mask": "i-010-158"}),
    ("juliettes-ouverte", "i-010-156", 10, "Boîte Les Juliettes ouverte", {}),
    ("juliettes-detail", "i-010-160", 10, "Juliettes : chocolats garnis de fruits secs", {"mask": "i-010-161"}),
    ("juliettes-eventail", "i-010-154", 10, "Éventail de Juliettes garnies de fruits secs et de graines", {"mask": "i-010-155"}),
    ("ceramique-blanche-ambiance", "i-011-162", 11, "Présentoir en céramique blanche garni de chocolats dans un intérieur", {}),
    ("presentoirs-coquillage", "i-012-163", 12, "Présentoirs coquillage T1 et T2 en céramique blanche et métal martelé", {}),
    ("bols-textures", "i-013-164", 13, "Bols texturés en céramique garnis de chocolats", {"crop": (0.05, 0.0, 0.47, 0.42), "square": True}),
    ("bonbonniere-ceramique-cuivre", "i-013-164", 13, "Bonbonnière céramique et cuivre garnie de chocolats", {"crop": (0.04, 0.5, 0.47, 1.0), "square": True}),
    ("coupes-ajourees", "i-013-164", 13, "Coupes ajourées sur pied en céramique blanche", {"crop": (0.5, 0.1, 1.0, 1.0), "square": True}),
    ("pots-ajoures", "i-014-165", 14, "Pots ajourés en céramique blanche garnis de chocolats", {"crop": (0.05, 0.08, 0.45, 0.82), "square": True}),
    ("bols-ajoures", "i-014-165", 14, "Bols ajourés en céramique blanche garnis de chocolats", {"crop": (0.55, 0.1, 0.98, 0.76), "square": True}),
    ("coupelle-feuille", "i-015-166", 15, "Coupelle feuille en céramique blanche garnie de chocolats", {"crop": (0.22, 0.0, 0.66, 0.42), "square": True}),
    ("pots-vague", "i-015-166", 15, "Pots vague en céramique blanche garnis de chocolats", {"crop": (0.06, 0.28, 0.44, 0.92), "square": True}),
    ("coupe-coquillage", "i-015-166", 15, "Coupe coquillage en céramique blanche garnie de chocolats", {"crop": (0.52, 0.6, 0.78, 1.0), "square": True}),
    ("ceramique-blanche-planche-15", "i-015-166", 15, "Planche céramique blanche : coupelle feuille, pots vague, coupes coquillage", {}),
    ("ceramique-bleue-ambiance", "i-016-167", 16, "Pièces en céramique bleue Pinia garnies de chocolats", {}),
    ("vide-poche-pinia", "i-016-167", 16, "Vide-poche Pinia en céramique bleue garni de chocolats", {"crop": (0.25, 0.45, 1.0, 1.0), "square": True}),
    ("coupe-pinia", "i-016-168", 16, "Coupe Pinia en céramique bleue garnie de chocolats", {}),
    ("pot-ondule", "i-017-169", 17, "Pot ondulé en céramique bleue garni de chocolats", {"crop": (0.18, 0.04, 0.46, 0.68), "square": True}),
    ("bonbonniere-cylindre", "i-017-169", 17, "Bonbonnière cylindre en céramique bleue garnie de chocolats", {"crop": (0.36, 0.24, 0.92, 0.92), "square": True}),
    ("coupe-baroque", "i-018-170", 18, "Coupe Baroque en céramique bleue garnie de chocolats", {}),
    ("bougeoir-oursin", "i-018-171", 18, "Bougeoir oursin en céramique bleue garni de chocolats", {}),
    ("verre-souffle-ambiance", "i-019-172", 19, "Coupe en verre soufflé garnie de chocolats dans un intérieur", {}),
    ("coupe-feuille-verre", "i-019-173", 19, "Coupe feuille en verre soufflé garnie de chocolats", {}),
    ("coupe-syngria", "i-020-174", 20, "Coupe Syngria en verre soufflé garnie de chocolats", {}),
    ("bonbonniere-verre", "i-020-175", 20, "Bonbonnière en verre soufflé garnie de chocolats", {}),
    ("chopes", "i-021-176", 21, "Chopes en verre soufflé garnies de chocolats", {}),
    ("bonbonniere-sougui", "i-021-177", 21, "Bonbonnière Sougui en verre soufflé garnie de chocolats", {}),
    ("raviers", "i-022-178", 22, "Raviers en verre soufflé garnis de chocolats", {}),
    ("coupe-sur-pied", "i-023-179", 23, "Coupe sur pied GM en verre soufflé garnie de chocolats", {"crop": (0.05, 0.06, 0.62, 0.98), "square": True}),
    ("coupe-nelson", "i-023-179", 23, "Coupe Nelson en verre soufflé garnie de chocolats", {"crop": (0.56, 0.04, 0.86, 0.76), "square": True}),
    ("assiette-trois-boules", "i-024-180", 24, "Assiette trois boules en verre soufflé garnie de chocolats", {"crop": (0.03, 0.3, 0.46, 0.86), "square": True}),
    ("coupe-fruits-ondulee", "i-024-180", 24, "Coupe à fruits ondulée en verre soufflé garnie de chocolats", {"crop": (0.5, 0.1, 1.0, 0.86), "square": True}),
    ("cuivre-ambiance", "i-025-181", 25, "Coupe en cuivre garnie de chocolats sur un guéridon", {}),
    ("coupe-cuivre", "i-025-182", 25, "Coupe en cuivre martelé garnie de chocolats", {}),
    ("plateau-bois-perspective", "i-026-183", 26, "Plateau en bois garni de chocolats, vue en perspective", {}),
    ("plateau-bois-dessus", "i-026-184", 26, "Plateau en bois garni de chocolats, vue de dessus", {}),
    ("chocolat-fondu", "i-027-185", 27, "Chocolat fondu en mouvement", {}),
]

# Guide de dégustation : ordre de lecture (colonne par colonne, de haut en bas)
CHOCOLATE_SHEETS = [
    ("i-003-004", 3, ["blanc-maison-de-jeff", "blanc-eden", "blanc-rocher", "blanc-palet-jb-blanc", "blanc-biscuitine",
                      "blanc-manon-cafe-jeff", "blanc-manon", "blanc-vanillon", "blanc-palet-jb-ambre", "blanc-rocher-ambre"]),
    ("i-003-005", 3, ["lait-feuille", "lait-jeff", "lait-cornet-dore", "lait-cornet-bleu", "lait-bloc-gianduja", "lait-casse-noisette",
                      "lait-samali", "lait-palet-jb", "lait-eduardo", "lait-maison-de-jeff", "lait-rocher", "lait-buchette", "lait-trefle", "lait-nuttine",
                      "lait-ballotin", "lait-bruxelles", "lait-feuillantine", "lait-petite-meringue-mangue", "lait-pop-corn", "lait-ecuador",
                      "lait-petite-meringue-groseille"]),
    ("i-004-006", 4, ["noir-feuille", "noir-bruxelles", "noir-harvey", "noir-ballotin", "noir-palet-jb-noir-70", "noir-guayaquil",
                      "noir-rocher", "noir-pistachine", "noir-sevillana", "noir-trefle", "noir-ecuador", "noir-yuzu", "noir-maison-de-jeff",
                      "noir-bruges", "noir-orphee", "noir-dentelle", "noir-petite-meringue-chocolat", "noir-petite-meringue-cafe",
                      "noir-petite-meringue-citron", "noir-chistera"]),
    ("i-004-007", 4, ["noir-amandeus", "noir-gavroche", "noir-cabochon", "noir-bagatelle", "noir-velvet", "noir-satin"]),
]


def run(cmd):
    subprocess.run(cmd, check=True)


def save_webp(im, path, max_side=MAX_SIDE):
    im = im.copy()
    if max(im.size) > max_side:
        im.thumbnail((max_side, max_side), Image.LANCZOS)  # réduction uniquement, jamais d'agrandissement
    im.save(path, "WEBP", quality=QUALITY, method=6)
    return im.size, os.path.getsize(path)


def square_box(box, w, h):
    x0, y0, x1, y1 = box
    bw, bh = x1 - x0, y1 - y0
    side = max(bw, bh)
    side = min(side, w, h)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    nx0 = min(max(0, cx - side / 2), w - side)
    ny0 = min(max(0, cy - side / 2), h - side)
    return (int(nx0), int(ny0), int(nx0 + side), int(ny0 + side))


def blobs(im, scale=3, thr=14, erode=5):
    """Détecte les photographies de chocolats (masses pleines) en ignorant le texte (traits fins)."""
    small = im.resize((im.width // scale, im.height // scale))
    px = small.load()
    w, h = small.size
    m = Image.new("L", (w, h), 0)
    mp = m.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y][:3]
            if 255 - min(r, g, b) > thr:
                mp[x, y] = 255
    m = m.filter(ImageFilter.MinFilter(erode)).filter(ImageFilter.MaxFilter(erode + 4))
    mp = m.load()
    seen, out = set(), []
    for y in range(h):
        for x in range(w):
            if mp[x, y] and (x, y) not in seen:
                q = deque([(x, y)]); seen.add((x, y)); xs, ys = [], []
                while q:
                    cx, cy = q.popleft(); xs.append(cx); ys.append(cy)
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and mp[nx, ny] and (nx, ny) not in seen:
                            seen.add((nx, ny)); q.append((nx, ny))
                box = (min(xs) * scale, min(ys) * scale, (max(xs) + 1) * scale, (max(ys) + 1) * scale)
                if box[2] - box[0] >= 85 and box[3] - box[1] >= 85:
                    out.append(box)
    cols = []
    for b in sorted(out, key=lambda b: (b[0] + b[2]) / 2):
        cx = (b[0] + b[2]) / 2
        if cols and abs(cols[-1][0] - cx) < 150:
            cols[-1][1].append(b)
        else:
            cols.append([cx, [b]])
    return [b for c in cols for b in sorted(c[1], key=lambda b: b[1])]


def keep_main_shape(crop, thr=14, scale=2):
    """Blanchit les petits éléments isolés (bouts de texte de la planche) : seule la plus grande forme est conservée.
    Le masque est dilaté largement pour ne jamais rogner le chocolat lui-même."""
    small = crop.resize((max(1, crop.width // scale), max(1, crop.height // scale)))
    px = small.load(); w, h = small.size
    m = Image.new("L", (w, h), 0); mp = m.load()
    for y in range(h):
        for x in range(w):
            if 255 - min(px[x, y][:3]) > thr:
                mp[x, y] = 255
    m = m.filter(ImageFilter.MaxFilter(5)); mp = m.load()
    seen, best = set(), []
    for y in range(h):
        for x in range(w):
            if mp[x, y] and (x, y) not in seen:
                q = deque([(x, y)]); seen.add((x, y)); comp = []
                while q:
                    cx, cy = q.popleft(); comp.append((cx, cy))
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and mp[nx, ny] and (nx, ny) not in seen:
                            seen.add((nx, ny)); q.append((nx, ny))
                if len(comp) > len(best):
                    best = comp
    keep = Image.new("L", (w, h), 0); kp = keep.load()
    for x, y in best:
        kp[x, y] = 255
    keep = keep.filter(ImageFilter.MaxFilter(9)).resize(crop.size).filter(ImageFilter.GaussianBlur(2))
    white = Image.new("RGB", crop.size, (255, 255, 255))
    return Image.composite(crop, white, keep)


def build_logo(pdf, tmp):
    """Logo officiel « Jeff de Bruges — Chocolatier Cacaoculteur » isolé de la 4e de couverture (p.28)."""
    base = os.path.join(tmp, "logo")
    run(["pdftoppm", "-r", "600", "-png", "-f", "28", "-l", "28", "-x", "1100", "-y", "400",
         "-W", "2500", "-H", "1000", pdf, base])
    gray = Image.open(base + "-28.png").convert("L")
    bbox = gray.point(lambda v: 255 if v > 120 else 0).getbbox()
    pad = 24
    gray = gray.crop((bbox[0] - pad, bbox[1] - pad, bbox[2] + pad, bbox[3] + pad))
    # luminance -> opacité : logo blanc sur fond sombre devient un tracé détouré
    alpha = gray.point(lambda v: 0 if v < 60 else min(255, int((v - 60) * 255 / 160)))
    results = []
    for name, color in (("logo-jeff-de-bruges-blanc", (255, 255, 255)), ("logo-jeff-de-bruges-chocolat", (68, 16, 3))):
        im = Image.new("RGBA", gray.size, color + (0,))
        im.putalpha(alpha)
        path = os.path.join(OUT_BRAND, name + ".png")
        im.save(path, optimize=True)
        results.append({"key": name, "file": f"/brand/{name}.png", "width": im.width, "height": im.height,
                        "source_page": 28, "alt": "Jeff de Bruges — Chocolatier Cacaoculteur",
                        "source": "Catalogue cadeaux entreprise 2026/2027 — 4e de couverture (p.28)"})
    return results


def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    pdf = os.path.abspath(sys.argv[1])
    for d in (OUT_CAT, OUT_CHOC, OUT_BRAND, os.path.dirname(MANIFEST)):
        os.makedirs(d, exist_ok=True)
    manifest = []
    with tempfile.TemporaryDirectory() as tmp:
        run(["pdfimages", "-all", "-p", pdf, os.path.join(tmp, "i")])
        files = {os.path.splitext(f)[0]: os.path.join(tmp, f) for f in os.listdir(tmp)}

        for key, img_id, page, alt, opt in PHOTOS:
            im = Image.open(files[img_id]).convert("RGB")
            if "mask" in opt:
                mask = Image.open(files[opt["mask"]]).convert("L").resize(im.size)
                im = im.convert("RGBA"); im.putalpha(mask)
            if "crop" in opt:
                w, h = im.size
                x0, y0, x1, y1 = opt["crop"]
                box = (int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))
                if opt.get("square"):
                    box = square_box(box, w, h)
                im = im.crop(box)
            path = os.path.join(OUT_CAT, key + ".webp")
            (w, h), size = save_webp(im, path)
            manifest.append({"key": key, "file": f"/media/catalogue/{key}.webp", "width": w, "height": h,
                             "size_bytes": size, "source_page": page, "pdf_image": img_id, "alt": alt,
                             "cropped": "crop" in opt, "transparent": "mask" in opt,
                             "source": f"Catalogue cadeaux entreprise 2026/2027 — p.{page}"})

        for img_id, page, slugs in CHOCOLATE_SHEETS:
            im = Image.open(files[img_id]).convert("RGB")
            boxes = blobs(im)
            if len(boxes) != len(slugs):
                raise SystemExit(f"{img_id}: {len(boxes)} chocolats détectés, {len(slugs)} attendus")
            for box, slug in zip(boxes, slugs):
                pad = 10
                b = (max(0, box[0] - pad), max(0, box[1] - pad), min(im.width, box[2] + pad), min(im.height, box[3] + pad))
                # Cadrage carré sur fond blanc : seule la zone du chocolat est copiée, sans le texte voisin de la planche.
                sq = square_box(b, im.width, im.height)
                crop = Image.new("RGB", (sq[2] - sq[0], sq[3] - sq[1]), (255, 255, 255))
                crop.paste(im.crop(b), (b[0] - sq[0], b[1] - sq[1]))
                crop = keep_main_shape(crop)
                path = os.path.join(OUT_CHOC, slug + ".webp")
                (w, h), size = save_webp(crop, path, max_side=400)
                manifest.append({"key": "chocolat-" + slug, "file": f"/media/chocolats/{slug}.webp", "width": w,
                                 "height": h, "size_bytes": size, "source_page": page, "pdf_image": img_id,
                                 "alt": "", "cropped": True, "transparent": False,
                                 "source": f"Catalogue cadeaux entreprise 2026/2027 — guide des chocolats p.{page}"})

        manifest.extend(build_logo(pdf, tmp))

    with open(MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"{len(manifest)} ressources générées -> {MANIFEST}")


if __name__ == "__main__":
    main()
