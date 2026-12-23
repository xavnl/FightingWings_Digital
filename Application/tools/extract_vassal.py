#!/usr/bin/env python3
r"""
Carte et pions du module Vassal « Fighting Wings » (Vassal\fw V60b.vmod, fichier zip lu tel quel, jamais modifié) :
  build/maps/blue.jpg            carte « Blue » (fond bleu uni du module + grille d'hex numérotée, dessinée ici)
  build/counters/<id>.png        pions des avions (images du module, vue de dessus)
  build/data/counters.js         const COUNTERS = [{ name, imgs: [id, …] }, …]

Utilisation :  python tools/extract_vassal.py            (carte et pions)
               python tools/extract_vassal.py counters   (pions seulement : pas besoin de Pillow)
               python tools/extract_vassal.py map        (carte seulement)
Il faut Pillow (pip install pillow) pour la carte.
Pions en plus : extensions Vassal (Vassal\*.vmdx ou *.vdmx, ex. « airpower40.vdmx » : G3M2, Hurricane II…, ex. « MC200Glad.vmdx » : Mc.200, Gladiator), images de dessus « …t.png ». Tout build/ reste hors dépôt (images protégées par le droit d'auteur).

La carte « Blue N is UP » du module n'a pas d'image : c'est une couleur (153, 205, 255) de 10907 × 7170 pixels sur laquelle
Vassal dessine la grille (dx 173.205, dy 200, « sideways », numéros « CCRR »). C'est la même grille que la carte « Blue Sky »
de Tiger Wings : colonnes 10 à 50 (41) × lignes 01 à 54, colonnes impaires décalées d'un demi-hex vers le SUD... dans
l'orientation Tiger Wings (Nord vers la DROITE de l'image). L'image est donc dessinée dans cette orientation (7170 × 10907,
hex à côté plat en haut), et la page tourne la caméra pour mettre le Nord en haut. Vérifié avec les positions du scénario
Jolly Rogers (côtés d'hex 3130/3231, 4012/3911 : colonnes impaires décalées vers le bas ; les Val volent SE de 3425 à 2735).
Agrandie le 23/12/2026 (demande de l'utilisateur) : colonnes 05 à 60 au lieu de 10 à 50, lignes 01 à 80 au lieu de 54, même grille et mêmes numéros.
Valeurs recopiées dans src/js/02-carte.js (BOARDS.blue), en pixels de l'image d'ORIGINE (avant réduction).
"""
import glob
import json
import math
import os
import re
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(os.path.dirname(ROOT), "Documents originaux")   # documents du jeu, à côté du dossier Application
VMOD = os.path.join(DOCS, "Vassal", "fw V60b.vmod")
BUILD = os.path.join(ROOT, "build")
SCALE = 0.5
# x0, y0 = centre de l'hex 1001 ; cols = première et dernière colonnes
BLUE = {"w": 9768, "h": 16107, "dx": 173.20508075688772, "dy": 200.0, "x0": 986.0254037844386, "y0": 104.0, "cols": (5, 60), "rows": 80}
COLOR = (153, 205, 255)

# Pions de l'extension « airpower40.vdmx », perdue (constaté le 16/12/2026) : les images restent dans build/counters/, les noms sont ceux
#  imprimés sur chaque pion. Servent seulement aux images présentes sur le disque et absentes du module et des extensions.
KNOWN = """
A-20A: a20a1940t a20atunisiat
A5M2: a5m2t a5m2chinat a5m21939t
A6M7: a6m7t
Beaufort Mk IA: beaufortiafrt
Beaufort Mk I: beaufortit
Bf 109D: bf109dt
Bf 109E: bf109et bf109efrt bf109egert bf109enort
Bf 109E-4: bf10e4t bf10e4netht bf10e4trt
Bf 109E-7: bf109e7france1941t bf109e7libya1941t bf109e7apr1944t
Bf 109G-6: bf109g6t
Bf 109K-4: bf109k4t
BF 110C: bf110cfrancet bf110clibyat bf110cnort
Bf 110D: bf110dfrancet bf110dnorwayt bf110dfinland1941t bf110dsicily1941t
Blenheim Mk I: blenheimit blenheim1t
Boston Mk III: bostonmkiiit bostonmkiiitript
BR.20: br20t
BR.20M: br20mt
BR.20 bis: br20bist
CR.42: cr-42belgium1940t cr-42flavenna1942t cr-42palermo1942t cr-42sicily1941t cr-42ssoviet1942t
DB-3: db3t db3whitet
F2A: f2at
F2A-2: f2a2t
F2A-3: f2a3t
F7F-3: f7f3t
F8F-1: f8f1t
F8F-1B: f8f1bt
Fw 190A-3: fw190a3t fw190a3rust
Fw 190A-8: fw190a8t
Fw 190D-9: fw190d9t
G3M2m: g3m2mt g3m2mmalt g3m2m1943t
Hampden: hampdent hampdenlatet
He 111H: he111ht he111hukrt
Hudson: hudsonmkit hudsonmki1940t hudsonmkiiit hudsonmkiii1942t
Hurricane Mk I: hurricanemkit hurricanemki2t hurricanemkinorfolkt hurricanemkiwestdt
Hurricane Mk IIc: hurriit hurrii1942t hurriiegyptt
I-153: i153t
I-15 bis: i15bist
I-16 type 4: i16t4t
I-16 type 5: i16t5gent i16t5t
I-16 type 6: i16t6t
I-16 type 10: i16t10t
I-16 type 17: i16t17t
IAR 80: iar90gent iar90grent
IL-2: il2t il2wint il2win42t
Il-2M3: il2mt il2m43t
IL-4: il4t
Ju 87A: ju87at ju87a1937t
Ju 87B: ju87bgent ju87begyptt ju87blibya1941t
Ju 88A: ju88a1941t ju88anafricat ju88asicily1942t
Ju 88C: ju88cfrancet
Ki.100: ki100t5t
Ki.21 I: ki211942t ki211939t ki211ct
Ki.21 II: ki2111943t
Ki.27: ki27t
Ki.44 I: ki441941t ki441942t ki441944t
Ki.44 II: ki441943t
Ki.61 II: ki61t
LaGG-3: lagg3t lagg31942t lagg3s34t
Lysander: lysandert lysander1939t lysander1945t
M.S.406: ms406t
M.S.410: ms410t
Mustang Mk I: mustangmkit
P-24: p24greecet p24rumt
P-40: p40t
P-40B: p40bt
Tomahawk: p40libt
P-51A: p51amedt
P-51B: p51bt
P-63: p63uasft p63silvert p63russiat
Re.2001: re20011943t re2001alt1943t re2001unk1943t re2001yelspinnert
Sea Gladiator: seagladiatort
Spitfire Mk I: spitmki602t spitmkifowlt spitmkispeket
Spitfire Mk II: spitfirmkiit spitfirmkiidremt spitfirmkiitangt
Swordfish Mk I: swordfishmkit
Swordfish Mk II: swordfishmkiit
Tempest Mk II: tempestmkiit
Tempest Mk V: tempestmkvt
Wellington Mk I: wellingtonmkit
Wellington Mk IA: wellingtonmkait
Yak-9: yak9greygreyt yak9greygreyaltt
"""

# images françaises de la même extension perdue, de même nom que celles (finlandaises) du module : gardées si elles sont là
KEEP = {"hawk75at", "hawk75a1941t"}


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def blue_map():
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        sys.exit("Il faut Pillow : python -m pip install pillow")
    g = BLUE
    s = SCALE
    w, h = round(g["w"] * s), round(g["h"] * s)
    im = Image.new("RGB", (w, h), COLOR)
    d = ImageDraw.Draw(im)
    R = g["dx"] / 1.5 * s                            # rayon de l'hex (centre → sommet)
    try:
        font = ImageFont.truetype("arial.ttf", round(30 * s))
    except OSError:
        font = ImageFont.load_default()
    line = (40, 70, 110)
    for c in range(g["cols"][0] - 10, g["cols"][1] - 9):
        for r in range(g["rows"]):
            cx = (g["x0"] + g["dx"] * c) * s
            cy = (g["y0"] + g["dy"] * r + (g["dy"] / 2 if c & 1 else 0)) * s
            pts = [(cx + R * math.cos(math.radians(60 * k)), cy + R * math.sin(math.radians(60 * k))) for k in range(7)]
            d.line(pts, fill=line, width=2)
            d.ellipse((cx - 3, cy - 3, cx + 3, cy + 3), fill=line)
            # numéro écrit pour être lu Nord en haut (l'image sera vue tournée de 90° : on écrit le texte tourné)
            txt = "%02d%02d" % (10 + c, r + 1)
            tw, th = d.textbbox((0, 0), txt, font=font)[2:]
            t = Image.new("RGBA", (tw + 4, th + 6), (0, 0, 0, 0))
            ImageDraw.Draw(t).text((2, 0), txt, font=font, fill=(20, 40, 70, 255))
            t = t.rotate(-90, expand=True)           # lisible quand le Nord (droite de l'image) est en haut
            im.paste(t, (round(cx + R * 0.30), round(cy - t.height / 2)), t)   # côté Nord de l'hex, comme dans Vassal
    out = os.path.join(BUILD, "maps")
    os.makedirs(out, exist_ok=True)
    im.save(os.path.join(out, "blue.jpg"), quality=86, optimize=True)
    print("écrit : build/maps/blue.jpg (%d × %d)" % (w, h))


def counters():
    out = os.path.join(BUILD, "counters")
    os.makedirs(out, exist_ok=True)
    lst = []
    # extensions : « .vmdx » (nom normal) ou « .vdmx » (airpower40.vdmx de l'utilisateur, 5/12/2026)
    exts = sorted(glob.glob(os.path.join(DOCS, "Vassal", "*.vmdx")) + glob.glob(os.path.join(DOCS, "Vassal", "*.vdmx")))
    for path in [VMOD] + exts:
        ext = path.lower().endswith((".vmdx", ".vdmx"))
        pieces(zipfile.ZipFile(path), out, lst, r"t\.png$" if ext else r"(Top|T)\.png$", re.I if ext else 0)
        if ext:
            print("extension : " + os.path.basename(path))
    done = {i for x in lst for i in x["imgs"]}
    for name, ids in (l.split(": ") for l in KNOWN.strip().split("\n")):
        ids = [i for i in ids.split() if i not in done and os.path.exists(os.path.join(out, i + ".png"))]
        e = next((x for x in lst if x["name"] == name), None)
        if e:
            e["imgs"] += ids
        elif ids:
            lst.append({"name": name, "imgs": ids})
    done = {i for x in lst for i in x["imgs"]}
    lost = sorted(f[:-4] for f in os.listdir(out) if f.endswith(".png") and f[:-4] not in done)
    if lost:
        print("images sans nom, absentes de la liste : " + ", ".join(lost))
    os.makedirs(os.path.join(BUILD, "data"), exist_ok=True)
    with open(os.path.join(BUILD, "data", "counters.js"), "w", encoding="utf-8") as f:
        f.write("const COUNTERS = " + json.dumps(lst, ensure_ascii=False) + ";\n")
    print("écrit : build/counters/ (%d pions d'avions) et build/data/counters.js" % sum(len(x["imgs"]) for x in lst))


def pieces(z, out, lst, top_re, flags):
    """Pions d'un module ou d'une extension (zip) ajoutés à lst ; top_re = nom de l'image de dessus."""
    names = set(z.namelist())
    xml = z.read("buildFile.xml").decode("utf-8", "replace")

    def add(name, img):
        if "images/" + img not in names:
            return
        cid = slug(os.path.splitext(img)[0])
        if cid not in KEEP or not os.path.exists(os.path.join(out, cid + ".png")):
            with open(os.path.join(out, cid + ".png"), "wb") as f:
                f.write(z.read("images/" + img))
        e = next((x for x in lst if x["name"] == name), None)
        if e:
            if cid not in e["imgs"]:
                e["imgs"].append(cid)
        else:
            lst.append({"name": name, "imgs": [cid]})

    # autres avions : PieceSlot avec le prototype « AC DataLabel », image de dessus « …Top.png » ou « …T.png »
    for m in re.finditer(r'<VASSAL\.build\.widget\.PieceSlot[^>]*entryName="([^"]*)"[^>]*>([^<]*)', xml):
        name, body = m.group(1), m.group(2)
        if "AC DataLabel" not in body:
            continue
        tops = [i for i in dict.fromkeys(re.findall(r"[\w .#\-]+\.png", body)) if re.search(top_re, i, flags)]
        if tops:
            add(name.strip(), tops[0].strip())


if __name__ == "__main__":
    if sys.argv[1:] != ["counters"]:
        blue_map()
    if sys.argv[1:] != ["map"]:
        counters()
