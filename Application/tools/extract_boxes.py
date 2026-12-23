#!/usr/bin/env python3
r"""
Minibox (façon Birds of Prey, comme dans Warbirds Digital) de chaque avion, fabriquées d'après les « 3 vues » des ADC.

Utilisation :  python tools/extract_boxes.py [id …]      (sans id : toutes les fiches de build/data/adc.js)
Il faut pdftoppm (poppler) et build/data/adc.js (python tools/extract_adc.py).
Sortie : build/boxes/<id>.json = { dims: [longueur, envergure, hauteur] (pixels), faces: { face, arriere, dessus, dessous,
         droite, gauche : data URL PNG } } ; tools/build.py → build/dist/boxes/<id>.js. Hors dépôt (dessins des fiches).

Repris de WarbirdsDigital\tools\extract_boxes.py, avec deux différences pour les fiches Tiger Wings / Fighting Wings :
  - la zone des 3 vues est en haut à droite de la page (vue de dessus à gauche, profil en haut à droite, face en dessous) ;
  - les dessins sont AU TRAIT, en noir et blanc : l'intérieur est peint (mode « produit ») avec une couleur de camouflage
    selon le pays (table PAINT), les traits restent noirs ; le dessous est la silhouette du dessus remplie de la couleur
    de dessous du pays.
Découpage (repris tel quel) : fond = blanc relié au bord de la zone ; blanc enfermé > BIG_WHITE pixels (entre deux mâts,
un fil d'antenne et le fuselage…) = fond aussi ; taches de pixels → dessus = la plus grande, profil = la plus haute des
autres, face = la plus large du reste. Les fiches dessinent le profil côté GAUCHE nez à gauche et le dessus nez à gauche.

Dessus en vraie couleur (11/12/2026, demande de l'utilisateur après avoir comparé au Minibox de WarbirdsDigital, bien
plus joli : ses fiches ADC sont en COULEUR (vraies illustrations, cocardes et motif de camouflage compris), lues telles
quelles — rien à peindre. Les fiches Fighting Wings sont au trait, en noir et blanc (voir ci-dessus) : impossible de
leur faire la même chose. Mais le module Vassal a, pour la plupart des avions, un pion vu de dessus en vraie couleur
(tools/extract_vassal.py → build/counters/<id>.png, déjà utilisé par la page en mode « Models: counters » et pour
assigner un pion à une fiche, counterFor() de src/js/02b-adc.js) : repris ici pour la face « dessus » de la Minibox,
par le même appariement par nom (counter_for(), copie Python de counterFor()), quand le pion existe sur le disque et
que Pillow est installé ; sinon (pas de pion trouvé, ou Pillow absent) le dessus reste peint à deux tons comme avant.
Les 5 autres faces restent peintes : le module Vassal n'a qu'une vue de dessus par pion, pas de profil ni de face.
"""
import base64
import io
import json
import math
import os
import re
import struct
import subprocess
import sys
import tempfile
import zlib
from collections import deque

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "build", "boxes")
DPI = 150
ZONE = (3.75, 0.95, 8.35, 3.6)           # zone des 3 vues sur la page (pouces : gauche, haut, droite, bas)
BG = (233, 243, 250)                     # fond bleu très clair des box BoP
PAD = 0.05
MIN_H = 0.45
BIG_WHITE = 9000                        # dessins au trait : les ailes sont de grandes zones blanches enfermées (gardées)
# couleurs (dessus A, dessus B, dessous) par pays : camouflages 1937-1942 en Extrême-Orient (approximatifs, pour la
# lisibilité). Allemagne et Royaume-Uni (11/12/2026, demande de l'utilisateur après avoir trouvé les Bf 109G-6/U3 et
# Tempest Mk.V « tous bruns ») : dessus A mesuré sur de vrais pions libres de droits (Documents originaux/Pions,
# composition_Me-109_45.pdf et Composition_UK_Chasse_45.pdf) plutôt que choisi à l'œil — teinte la plus fréquente sur
# plusieurs pions Me-109G-6 (gris-bleu RLM74/75) et Tempest (vert sombre RAF). Deux tons (11/12/2026, demande de
# l'utilisateur, « essaie à deux tons » : le dessus était peint d'une seule couleur plate, pas comme un vrai
# camouflage disruptif) : dessus B ajouté pour chaque pays — Allemagne (RLM75 gris-violet, le 2e ton du camouflage
# réel de la Luftwaffe à cette époque) et Royaume-Uni (Dark Earth, le 2e ton réel du « Temperate Land Scheme » RAF
# Dark Green / Dark Earth) sont historiques ; les autres pays n'ont pas de 2e ton mesuré dans Documents originaux/
# Pions : approximé par une teinte plus sombre de dessus A (mouchetures), à vérifier si l'utilisateur trouve une
# vraie référence un jour.
# France (12/12/2026, dossier « C:\Users\xhard\Documents\Air War\Fighting Wings\ADCs », manquait tout court) : dessus A
# (khaki clair) et dessus B (terre de Sienne foncée) mesurés sur le pion H-75 Hawk #1 de Documents originaux/Pions/
# composition_France_45.pdf (camouflage disruptif réel de l'Armée de l'Air 1939-40) ; dessous (gris bleu clair) mesuré
# sur le même pion, aux extrémités d'aile/empennage où la vue de dessus laisse voir la teinte du dessous.
PAINT = {"Russia": ((112, 132, 82), (86, 102, 64), (150, 182, 204)), "Japan": ((200, 200, 172), (158, 164, 132), (206, 206, 184)),
         "U.S.A.": ((122, 116, 82), (96, 92, 66), (178, 180, 182)), "United Kingdom": ((75, 80, 58), (101, 74, 48), (160, 170, 181)),
         "China": ((150, 158, 128), (118, 128, 98), (186, 192, 196)), "Netherlands": ((112, 118, 86), (90, 96, 68), (190, 196, 186)),
         "Germany": ((62, 67, 72), (88, 85, 97), (159, 157, 173)), "France": ((105, 100, 68), (88, 78, 48), (179, 186, 188))}
for a, b in (("USSR", "Russia"), ("Soviet", "Russia"), ("USA", "U.S.A."), ("United States", "U.S.A."), ("UK", "United Kingdom"),
             ("Britain", "United Kingdom"), ("Australia", "United Kingdom"), ("Imperial Japan", "Japan"), ("Thailand", "Japan"),
             ("Luftwaffe", "Germany"), ("Deutschland", "Germany"), ("French", "France"), ("Vichy France", "France")):
    PAINT[a] = PAINT[b]
PAINT_OTHER = ((160, 164, 146), (130, 134, 118), (190, 194, 194))
# couleurs propres à une fiche (id) : Pacifique 1943 (scénario Jolly Rogers)
PAINT_ID = {
            # A6M3 (a6m3bvillet, 12/12/2026, même correctif que les autres ci-dessous) : vert mesuré directement sur le
            # pion (moyenne des pixels de camouflage, hors contour noir / cocardes / chevron / verrière : (70, 96, 70)),
            # très proche du D3A2 (même famille de vert IJN) ; dessous inchangé (pas de vraie vue de dessous à mesurer).
            # Chevron orange de fuselage arrière : voir STRIPE_ID plus bas (demande explicite de l'utilisateur).
            # ÉCLAIRCI le 12/12/2026 (demande de l'utilisateur, « faire les côtés du même vert que le dessus ») : la
            # couleur mesurée ci-dessus, bonne sur le papier, ressortait beaucoup plus sombre une fois peinte sur le
            # dessin au trait des profils (paint2() multiplie chaque pixel par la couleur : tout le noir du dessin —
            # rivets, lignes de capot, verrière — assombrit fortement la moyenne, en plus du 2e ton déjà plus sombre)
            # — comparé en décodant les images (dessus vs côté) plutôt qu'en se fiant aux seules valeurs RGB.
            # Éclairci jusqu'à ce que le côté peint se lise visuellement comme le même vert que le dessus réel.
            "a6m3": ((120, 160, 120), (100, 135, 100), (196, 196, 176)),
            # D3A2 Val (d3a2coral1942top, 12/12/2026, même correctif que l'A6M2 : les côtés en vert deux tons ne
            # correspondaient pas au dessus réel, un vert foncé quasi UNI, pas un camouflage moucheté comme le Zero ou
            # le Nell) : vert mesuré directement sur le pion (moyenne des pixels, hors contour noir / cocardes /
            # verrière : (69, 96, 81)), 2e ton = la même teinte assombrie (pas de 2e ton réel mesurable, comme pour
            # l'A6M2) pour garder un peu de relief sans inventer un motif absent du vrai pion. Dessous inchangé (déjà
            # vérifié, pas de plainte dessus).
            "d3a2-val": ((69, 96, 81), (54, 76, 64), (196, 196, 176)),
            # F4U-1D (f4u1dtop, 12/12/2026, même correctif) : le bleu marine vif inventé (58,76,112) ne correspondait
            # pas au dessus réel, un bleu-gris sombre et désaturé (« Glossy Sea Blue » du Corsair, qui rend très foncé
            # à cette échelle) — mesuré sur les pixels les plus clairs du pion (hors ombres et contour noir, pour ne
            # pas sous-estimer la teinte réelle) : (87, 92, 92). Dessous blanc inchangé (US Navy, déjà vérifié).
            "f4u-1d": ((85, 90, 92), (61, 65, 66), (226, 228, 230)),        # US Navy : bleu de mer, dessous blanc
            # Nell (g3m2mt, 12/12/2026, même correctif que l'A6M2 ci-dessous : côtés et arrière peints en vert uni ne
            # correspondaient pas au dessus réel, qui est un camouflage vert foncé moucheté SUR UNE BASE BRUN/OLIVE, pas
            # un vert uni) : brun et vert mesurés directement sur le pion Vassal (moyenne des pixels de chaque ton, hors
            # contour noir / cocardes) ; dessous couleur métal naturel (demande explicite, au lieu du gris-tan générique
            # du pays) ; arrière en brun uni (4e couleur `rear`, demande explicite : « le même brun que le camouflage 2
            # tons », pas de bandes).
            "g3m-m22-nell": ((78, 68, 40), (44, 61, 56), (197, 199, 201), (78, 68, 40)),
            # Hurricane Mk.IIB (Trop.) : théâtre désertique, PAS le vert « United Kingdom » (théâtre européen, ci-dessus).
            # Dark Earth / Mid Stone mesurés sur le pion Vassal réel du dessus (12/12/2026) remplacés le même jour par
            # les 2 couleurs mesurées sur une image de référence envoyée par l'utilisateur (profil Hurricane IIB Trop.,
            # juste les couleurs, pas les marquages/cocardes) : (123, 95, 66) brun foncé / (174, 143, 99) brun clair —
            # très proches des valeurs précédentes, préférées car désignées explicitement par l'utilisateur. Azure Blue
            # dessous inchangé (pas demandé) ; arrière en brun clair uni (4e couleur `rear`, demande du 12/12/2026 :
            # « le même brun clair que le camouflage 2 tons »).
            "hurricane-mk-iib-trop": ((123, 95, 66), (174, 143, 99), (150, 184, 196), (174, 143, 99)),
            # A6M2 Zero (12/12/2026, demande de l'utilisateur : « un peu bizarre », les côtés / l'arrière peints ne
            # correspondaient pas au dessus, qui utilise le vrai pion Vassal couleur a6m2ak1941t) : gris-olive mesuré
            # directement sur ce pion (moyenne des pixels du camouflage, hors contour noir / cocarde / verrière :
            # (143, 139, 123)). PUIS (toujours 12/12/2026, demande explicite après avoir vu le rendu 3D réel : « les
            # côtés et l'arrière devraient être de couleur unie, la même que le dessus ») : même couleur deux fois de
            # suite (up_a == up_b) pour que paint2()/underside() restent flats, sans tache ni bande — le vrai pion est
            # un gris-vert uni, pas un camouflage à deux tons. Dessous gris clair uni (demande explicite du 12/12/2026 :
            # oublier le ton ambre réel du Zero, trop fin pour cette échelle). Bandes rouges de fuselage arrière : voir
            # STRIPE_ID plus bas (même demande que pour le chevron de l'A6M3).
            "a6m2-zero": ((150, 145, 125), (150, 145, 125), (205, 205, 205)),
            # Scrap over Malta (20/12/2026) : Hurricane Mk.IA (Trop.) = camouflage désertique du Mk.IIB (Trop.) ; Gladiator =
            # Dark Green / Dark Earth de la RAF (la fiche dit « Finland (U.K.) ») ; MC.200 = sable tacheté de vert sombre.
            "hurricane-mk-ia-trop": ((123, 95, 66), (174, 143, 99), (150, 184, 196), (174, 143, 99)),
            "gladiator-mk-ii": ((85, 92, 62), (125, 92, 58), (160, 170, 181)),
            "mc-200-saetta": ((214, 188, 122), (120, 108, 62), (178, 184, 188), (214, 188, 122)),
            # A6M5 et Spitfire Mk.VC (Trop., RAAF) (23/12/2026) : tons choisis d'après leurs pions (vert sombre ; vert et gris)
            "a6m5-zero": ((92, 110, 78), (78, 94, 66), (196, 196, 176)),
            "spitfire-mk-vc-trop-raaf": ((86, 94, 78), (112, 116, 114), (160, 170, 181))}
# dessus (face « dessus » seulement) : pion Vassal à utiliser, quand counter_for() choisirait mal tout seul.
# A6M3, D3A2 : build/data/counters.js n'a que des variantes datées « A6M3 1943 », « D3A2 1942 »…, jamais une entrée
# « A6M3 » / « D3A2 » toute seule comme pour A6M2 ou F4U-1D (counter_for() ne trouve rien) — mêmes pions déjà utilisés
# par le scénario Jolly Rogers (voir CLAUDE.md, section Scénario Jolly Rogers). Hurricane Mk.IIB (Trop.) : counter_for()
# trouve bien un pion (« Hurricane Mk. II » est un préfixe de son nom normalisé), mais le premier de la liste
# (hurriit) est le camouflage EUROPÉEN, faux pour cette variante désertique — hurriiegyptt (même groupe de pions,
# théâtre Égypte/désert) choisi à la place.
COUNTER_ID = {"a6m3": "a6m3bvillet", "d3a2-val": "d3a2coral1942top", "hurricane-mk-iib-trop": "hurriiegyptt",
              "hurricane-mk-ia-trop": "hurricanemki2t", "gladiator-mk-ii": "gladiatormkiit", "mc-200-saetta": "mc200africat",
              "a6m5-zero": "a6m5top", "spitfire-mk-vc-trop-raaf": "spitmkvctop"}
# fiches en image (PNG) ou scannées, dont la zone des 3 vues n'est pas celle de ZONE (20/12/2026) : zone en fractions de la
# page (gauche, haut, droite, bas), choisie pour ne contenir ni texte ni cadre ; image ramenée à 8,5 pouces de large à DPI
ZONE_ID = {"mc-200-saetta": (0.428, 0.035, 0.97, 0.302), "hurricane-mk-ia-trop": (0.430, 0.046, 0.965, 0.312),
           "gladiator-mk-ii": (0.432, 0.048, 0.968, 0.322)}

# Bande de couleur unie reprise d'une marque du pion Vassal réel (chevron, bande…) et reportée sur les côtés et le
# dessous (12/12/2026, demande de l'utilisateur sur l'A6M3 : « la ligne rouge à l'arrière du fuselage », un chevron
# orange juste derrière la verrière sur le pion a6m3bvillet — mesuré : couleur (213, 148, 69), entre 63 % et 75 % de
# la longueur du fuselage (nez → queue), repéré par la position des pixels de cette couleur dans l'image du pion,
# hors cocardes (rouges, pas oranges) et bande similaire juste derrière le capot (plus près du nez, pas « à l'arrière »)).
# SIMPLIFICATION DÉLIBÉRÉE (comme pour les autres couleurs de ce fichier) : une bande pleine largeur/hauteur à la bonne
# position le long du fuselage, pas la forme exacte du chevron (qui n'a de sens que vu de dessus) — pas de vraie vue
# de dessous sur la fiche pour savoir si la marque existe aussi sous l'avion ; demande explicite malgré tout.
# id -> (couleur, [(fraction de début, fraction de fin), …] le long du fuselage, 0 = nez, 1 = queue [,
# ranges_dessous]). Plusieurs fractions (12/12/2026, correctif : l'A6M2 n'a qu'UNE bande mesurée qui fusionnait
# les 2 vraies bandes du pion, rendu reproché par l'utilisateur, « ne font plus qu'une ») pour garder l'écart
# entre deux marques séparées. 4e élément optionnel (toujours 12/12/2026, 2e correctif, « le dessous est
# bizarre, une bande décalée ») : la vue de dessous (topU) et la vue de profil (prof) de la fiche ADC n'ont PAS
# les mêmes proportions longueur nez→queue (empennage sensiblement plus long, en proportion, sur le dessin du
# dessus que sur celui de profil) ; une même fraction mesurée sur le pion (qui ressemble au profil) tombe donc
# plus avant sur le dessous que prévu (bande 2 tombant dans l'évasement de l'empennage plutôt que dans le
# fuselage arrière droit) — fractions recalculées À PART pour le dessous, à la même position RELATIVE dans
# le fuselage arrière (entre le bord de fuite de l'aile et le début de l'empennage) que sur le profil.
STRIPE_ID = {"a6m3": ((213, 148, 69), [(0.63, 0.75)]),
             # A6M2 Zero (a6m2ak1941t, 12/12/2026, même demande que l'A6M3 ci-dessus) : deux bandes rouges rapprochées
             # juste derrière la verrière, mesurées séparément (couleur (127, 60, 55), hors cocardes des ailes) à
             # 65,5-69 % et 72,4-75,9 % de la longueur du fuselage, avec l'écart réel entre les deux conservé.
             "a6m2-zero": ((127, 60, 55), [(0.655, 0.690), (0.724, 0.759)],
                           [(0.555, 0.596), (0.635, 0.676)])}


def stripe_band(view, color, axis, frac0, frac1):
    """Peint `view` en `color`, uni, entre les fractions frac0..frac1 le long de l'axe donné (« x » : gauche→droite,
    « y » : haut→bas), seulement là où `view` est déjà peint (pas le fond) — pour reporter une marque du pion Vassal
    réel (mesurée en fraction de la longueur du fuselage) sur une vue peinte (profil, dessous)."""
    total = view.w if axis == "x" else view.h
    i0, i1 = frac0 * total, frac1 * total
    rows = []
    for y, row in enumerate(view.rgb):
        out = []
        for x, c in enumerate(row):
            if c is None:
                out.append(None); continue
            pos = x if axis == "x" else y
            out.append(color if i0 <= pos < i1 else c)
        rows.append(out)
    return view._new(view.w, view.h, rows)


def lib():
    t = open(os.path.join(ROOT, "build", "data", "adc.js"), encoding="utf-8").read()
    return {c["id"]: (c["file"], c["country"], c["name"]) for c in json.loads(t[t.index("["):t.rindex("]") + 1])}


def counters_list():
    """COUNTERS de build/data/counters.js (tools/extract_vassal.py), ou [] si absent (Pillow non installé, ou le
    script jamais lancé : le dessus reste peint à deux tons, voir box())."""
    try:
        t = open(os.path.join(ROOT, "build", "data", "counters.js"), encoding="utf-8").read()
    except FileNotFoundError:
        return []
    return json.loads(t[t.index("["):t.rindex("]") + 1])


_PREFIX_RE = re.compile(r"^(Polikarpov|Nakajima|Mitsubishi|Kawasaki|Curtiss|Brewster|Hawker|Bristol|Lockheed|Boeing|"
                        r"Seversky|Republic|Douglas|Vickers|Commonwealth|Tachikawa|Aichi)\s+")


def short_name(name):
    """Copie de shortName() (src/js/02b-adc.js) : enlève le constructeur et un surnom entre guillemets en fin de nom."""
    name = _PREFIX_RE.sub("", name)
    return re.sub(r'\s*["“][^"”]*["”]\s*$', "", name)


def norm_name(s):
    """Copie de normName() (02b-adc.js)."""
    return re.sub(r"[^a-z0-9]", "", re.sub(r"\btype\b", "tip", s.lower()))


def counter_for(name, counters):
    """Copie de counterFor() (02b-adc.js) : pion dont le nom commence le nom (normalisé) de la fiche, le plus long
    qui convient (évite qu'« A6M2 » morde sur une fiche « A6M2 1944 » si un pion « A6M2 1944 » existe aussi)."""
    n = norm_name(short_name(name))
    best = None
    for k in counters:
        m = norm_name(k["name"])
        if m and n.startswith(m) and not (m[-1].isdigit() and n[len(m):][:1].isdigit()) and (best is None or len(m) > len(norm_name(best["name"]))):
            best = k
    return best["imgs"][0] if best else None


def no_text(img):
    """Pion sans son nom imprimé (20/12/2026 : le texte rapetissait l'avion) : seule la plus grande tache opaque est gardée."""
    w, h = img.size
    a = img.getchannel("A").tobytes()
    seen, best = bytearray(w * h), []
    for s in range(w * h):
        if seen[s] or a[s] < 40:
            continue
        seen[s] = 1
        q, pts = deque([s]), []
        while q:
            k = q.popleft(); pts.append(k)
            x, y = k % w, k // w
            for xx, yy in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= xx < w and 0 <= yy < h and not seen[yy * w + xx] and a[yy * w + xx] >= 40:
                    seen[yy * w + xx] = 1; q.append(yy * w + xx)
        if len(pts) > len(best):
            best = pts
    keep = bytearray(w * h)
    for k in best:
        keep[k] = a[k]
    out = img.copy()
    out.putalpha(Image.frombytes("L", (w, h), bytes(keep)))
    return out


def face_img(img, fw, fh):
    """Face « dessus » en vraie couleur : image du pion (RGBA), recadrée sur son contenu opaque, mise à l'échelle
    (sans déformer) et centrée sur un fond BG de la taille cible — même convention que face() (marge PAD comprise)."""
    W, H = round(fw * (1 + 2 * PAD)), round(fh * (1 + 2 * PAD))
    img = no_text(img)
    bbox = img.getchannel("A").getbbox()
    if bbox:
        img = img.crop(bbox)
    scale = min(W / img.width, H / img.height) * 0.92
    w2, h2 = max(1, round(img.width * scale)), max(1, round(img.height * scale))
    img2 = img.resize((w2, h2), Image.LANCZOS)
    out = Image.new("RGB", (W, H), BG)
    out.paste(img2, ((W - w2) // 2, (H - h2) // 2), img2)
    buf = io.BytesIO()
    out.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


try:
    from PIL import Image
except ImportError:
    Image = None


def render_zone(src, zone):
    """Comme render(), pour une fiche de ZONE_ID (image, ou page 1 d'un PDF scanné)."""
    with tempfile.TemporaryDirectory() as tmp:
        if src.lower().endswith(".pdf"):
            base = os.path.join(tmp, "p")
            subprocess.run(["pdftoppm", "-f", "1", "-l", "1", "-r", str(DPI), "-singlefile", src, base], check=True)
            src = base + ".ppm"
        with Image.open(src) as f:
            im = f.convert("RGB")
    k = 8.5 * DPI / im.width
    im = im.crop(tuple(round(v * (im.width, im.height)[i % 2]) for i, v in enumerate(zone)))
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    return im.width, im.height, im.tobytes()


def render(pdf):
    x0, y0, x1, y1 = (round(v * DPI) for v in ZONE)
    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, "p")
        subprocess.run(["pdftoppm", "-f", "1", "-l", "1", "-r", str(DPI), "-x", str(x0), "-y", str(y0),
                        "-W", str(x1 - x0), "-H", str(y1 - y0), "-singlefile", pdf, base], check=True)
        data = open(base + ".ppm", "rb").read()
    parts, i = [], 0
    while len(parts) < 4:
        while data[i:i + 1].isspace(): i += 1
        j = i
        while not data[j:j + 1].isspace(): j += 1
        parts.append(data[i:j]); i = j
    return int(parts[1]), int(parts[2]), data[i + 1:]


def light(px, o):
    r, g, b = px[o], px[o + 1], px[o + 2]
    return min(r, g, b) >= 225 and max(r, g, b) - min(r, g, b) <= 20


def background(w, h, px):
    bg = bytearray(w * h)
    q = deque()
    for y in range(h):
        for x in range(w):
            if x < 4 or y < 4 or x >= w - 4 or y >= h - 4:
                bg[y * w + x] = 1
    for y in range(4, h - 4):
        for x in (4, w - 5):
            q.append(y * w + x)
    for x in range(4, w - 4):
        for y in (4, h - 5):
            q.append(y * w + x)
    while q:
        k = q.popleft()
        if bg[k] or not light(px, 3 * k):
            continue
        bg[k] = 2
        for n in (k - 1, k + 1, k - w, k + w):
            if 0 <= n < w * h and not bg[n] and 0 < n % w < w - 1:
                q.append(n)
    for s in range(w * h):
        if not bg[s] and light(px, 3 * s):
            pts = []
            q = deque([s])
            while q:
                k = q.popleft()
                if bg[k] or not light(px, 3 * k):
                    continue
                bg[k] = 3; pts.append(k)
                for n in (k - 1, k + 1, k - w, k + w):
                    if 0 <= n < w * h and not bg[n]:
                        q.append(n)
            for k in pts:
                bg[k] = 2 if len(pts) > BIG_WHITE else 4
    return bytes(1 if v in (1, 2) else 0 for v in bg)


def clusters(w, h, bg, gap=3):
    seen = bytearray(w * h)
    out = []
    for s in range(w * h):
        if bg[s] or seen[s]:
            continue
        seen[s] = 1
        q, pts = deque([s]), []
        while q:
            k = q.popleft(); pts.append(k)
            x, y = k % w, k // w
            for dy in range(-gap, gap + 1):
                yy = y + dy
                if not 0 <= yy < h: continue
                for dx in range(-gap, gap + 1):
                    xx = x + dx
                    if 0 <= xx < w:
                        n = yy * w + xx
                        if not bg[n] and not seen[n]:
                            seen[n] = 1; q.append(n)
        out.append(pts)
    return out


class View:
    def __init__(self, w, px, pts):
        xs = [k % w for k in pts]; ys = [k // w for k in pts]
        self.x0, self.y0 = min(xs), min(ys)
        self.w, self.h = max(xs) - self.x0 + 1, max(ys) - self.y0 + 1
        self.rgb = [[None] * self.w for _ in range(self.h)]
        for k in pts:
            o = 3 * k
            self.rgb[k // w - self.y0][k % w - self.x0] = (px[o], px[o + 1], px[o + 2])

    def _new(self, w, h, rgb):
        v = object.__new__(View); v.w, v.h, v.rgb = w, h, rgb; return v

    def mirror(self): return self._new(self.w, self.h, [row[::-1] for row in self.rgb])
    def flip(self): return self._new(self.w, self.h, self.rgb[::-1])
    def rot_cw(self): return self._new(self.h, self.w, [[self.rgb[self.h - 1 - x][y] for x in range(self.h)] for y in range(self.w)])

    def paint(self, col):
        """Dessin au trait peint : blanc → couleur, noir → noir, gris → couleur assombrie (mode « produit »)."""
        return self._new(self.w, self.h, [[None if c is None else tuple(int(col[i] * c[i] / 255) for i in range(3)) for c in row] for row in self.rgb])

    def paint2(self, col_a, col_b):
        """Comme paint(), mais en deux tons, répartis en taches irrégulières (_blotch(), voir plus bas) plutôt qu'en
        bandes diagonales régulières (12/12/2026, demande de l'utilisateur sur le Hurricane : « toujours hachuré »,
        les bandes à 45° de l'ancienne version — 11/12/2026 — ressemblaient à des hachures mécaniques, pas au vrai
        camouflage disruptif organique de l'image de référence qu'il a envoyée)."""
        rows = []
        for y, row in enumerate(self.rgb):
            out = []
            for x, c in enumerate(row):
                if c is None:
                    out.append(None); continue
                col = col_a if _blotch(x, y) else col_b
                out.append(tuple(int(col[i] * c[i] / 255) for i in range(3)))
            rows.append(out)
        return self._new(self.w, self.h, rows)


def _blotch(x, y):
    """Bruit déterministe (somme de sinusoïdes déphasées, pas de motif répétitif visible à cette échelle) : True/False
    en taches irrégulières, pour un camouflage à deux tons qui a l'air d'un vrai motif disruptif plutôt que de bandes
    mécaniques régulières. Partagé par paint2() et underside()."""
    v = (math.sin(x * 0.09 + y * 0.17 + 1.3) + math.sin(x * 0.05 - y * 0.11 + 4.1)
         + math.sin(-x * 0.13 + y * 0.06 + 2.7) + math.sin(x * 0.17 + y * 0.21 - 0.6))
    return v >= 0


def light_blobs(view, min_avg=160, blur=1):
    """Composantes connexes des pixels « clairs » (remplissage) d'une vue, séparées par les traits plus sombres
    (l'encre du dessin fait office de mur entre deux zones même toutes deux blanches à l'origine). Sert à repérer,
    dans un dessin au trait, les trous VRAIMENT vides (zone jamais remplie par le dessinateur, qui laisse voir le
    fond au travers — le ciel entre les mâts d'un biplan, par ex.) séparément des surfaces pleines (aile, fuselage),
    qui ont beau avoir la même couleur blanche d'origine, rien d'autre que la géométrie (quelle zone est entourée de
    quels traits) ne permet de les distinguer. Voir GAP_ID.
    La luminosité est lissée (fenêtre `blur`, moyenne des pixels voisins) avant de décider clair/sombre : un filet de
    crénage d'un ou deux pixels (le reste du scan), sinon considéré comme un mur, coupait un même trou en plusieurs
    petites taches, dont certaines restaient sous min_size et gardaient leur couleur de camouflage d'origine (trouvé
    sur le I-15bis, 12/12/2026 : un petit coin de vert restait visible côté gauche) ; un vrai mur (trait du dessin,
    large de plusieurs pixels et franchement noir) reste bien en-dessous du seuil même lissé, donc pas fusionné à
    tort avec une zone voisine (vérifié : le capot moteur, lui aussi une grande tache claire mais pas un trou, reste
    une tache séparée des deux trous de chaque côté, voir GAP_ID)."""
    W, H = view.w, view.h

    def bright(c):
        return sum(c) / 3 if c is not None else 0.0

    avg = [[0.0] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            s = n = 0
            for dy in range(-blur, blur + 1):
                yy = y + dy
                if not 0 <= yy < H:
                    continue
                for dx in range(-blur, blur + 1):
                    xx = x + dx
                    if 0 <= xx < W:
                        s += bright(view.rgb[yy][xx]); n += 1
            avg[y][x] = s / n

    def isfill(x, y):
        return view.rgb[y][x] is not None and avg[y][x] >= min_avg

    seen = [[False] * W for _ in range(H)]
    blobs = []
    for y in range(H):
        for x in range(W):
            if seen[y][x] or not isfill(x, y):
                continue
            q, pts = deque([(x, y)]), []
            seen[y][x] = True
            while q:
                cx, cy = q.popleft()
                pts.append((cx, cy))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < W and 0 <= ny < H and not seen[ny][nx] and isfill(nx, ny):
                        seen[ny][nx] = True
                        q.append((nx, ny))
            blobs.append(pts)
    return blobs


# avions pour lesquels le dessous doit reprendre le camouflage du dessus (deux tons) plutôt que la couleur « under »
# du pays. Essayé pour l'I-15bis (12/12/2026, demande de l'utilisateur) puis ANNULÉ le même jour : une vraie 3 vues
# en couleur envoyée par l'utilisateur montre un dessous gris-bleu clair, pas vert — exactement la couleur « under »
# générique de la Russie (150,182,204) déjà utilisée avant cette demande. Resterait utile pour un autre avion dont
# le dessous réel porte bien le même camouflage que le dessus.
CAMO_UNDERSIDE = set()

# avions pour lesquels les vues « face » / « arrière » ont une zone à repeindre en bleu ciel plutôt qu'en camouflage :
# un vrai trou du dessin (fond jamais rempli, entouré par les mâts d'entretoisement d'un biplan) que paint2() peint
# par erreur en camouflage, faute de savoir distinguer un trou d'un panneau d'aile (les deux sont blancs dans le
# dessin d'origine, seule la géométrie les distingue, voir light_blobs() ci-dessus). I-15bis (12/12/2026, demande de
# l'utilisateur, « la partie entre les deux ailes » en bleu ciel, croisillons gardés, PUIS « les espaces au niveau
# du cockpit » aussi, demande suivie d'une vraie 3 vues en couleur envoyée par l'utilisateur, « cela devrait aider » :
# confirme un dessous blanc et deux petits trous supplémentaires de chaque côté du poste de pilotage, entre les mâts
# de cabane, au-dessus du capot) : min_size (60) exclut les petites taches du dessin (hachures de l'aile) et garde
# les deux grands triangles entre les mâts PLUS ces deux petits trous du cockpit ; avoid exclut seulement le capot
# moteur / hélice au centre (lui aussi une grande tache claire, mais qui n'est pas un trou — distingué des deux
# petits trous du cockpit par sa position plus basse, y ≥ 40) ; trouvé en décodant la vue de face brute et en
# comparant visuellement avec une mise en couleurs aléatoire par tache.
GAP_ID = {"i-15bis": {"min_size": 60, "avoid": (140, 220, 40, 123)},
          # min_h : hauteur mini d'un trou (les ailes du Gladiator, claires et minces, ne sont pas des trous)
          "gladiator-mk-ii": {"min_size": 60, "min_h": 11, "avoid": (140, 200, 35, 123)}}
SKY = (152, 198, 232)


def gap_mask(view, gap):
    min_size, avoid = gap["min_size"], gap.get("avoid")
    mask = set()
    for b in light_blobs(view):
        if len(b) < min_size or max(p[1] for p in b) - min(p[1] for p in b) + 1 < gap.get("min_h", 0):
            continue
        if avoid:
            ax0, ax1, ay0, ay1 = avoid
            cx = sum(p[0] for p in b) / len(b)
            cy = sum(p[1] for p in b) / len(b)
            if ax0 <= cx <= ax1 and ay0 <= cy <= ay1:
                continue
        mask.update(b)
    return mask


def paint2_gaps(view, up_a, up_b, gap):
    """Comme paint2(), mais les pixels des trous repérés par gap_mask() sont peints en SKY plutôt qu'en camouflage."""
    mask = gap_mask(view, gap)
    rows = []
    for y, row in enumerate(view.rgb):
        out = []
        for x, c in enumerate(row):
            if c is None:
                out.append(None); continue
            col = SKY if (x, y) in mask else (up_a if _blotch(x, y) else up_b)
            out.append(tuple(int(col[i] * c[i] / 255) for i in range(3)))
        rows.append(out)
    return view._new(view.w, view.h, rows)


def underside(top, col, col_b=None):
    """Silhouette pleine de la couleur col (ou en deux tons par taches irrégulières si col_b fourni, comme paint2),
    contour foncé (dessous : un seul ton, le dessous réel d'un avion n'est pas disruptif ; arrière : deux tons,
    d'après la vue de face)."""
    v = object.__new__(View); v.w, v.h = top.w, top.h
    def dk(c): return tuple(int(x * 0.45) for x in c)
    v.rgb = []
    for y in range(top.h):
        row = []
        for x in range(top.w):
            c = top.rgb[y][x]
            if c is None:
                row.append(None); continue
            edge = any(not (0 <= x + dx < top.w and 0 <= y + dy < top.h) or top.rgb[y + dy][x + dx] is None
                       for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            base = col if (col_b is None or _blotch(x, y)) else col_b
            row.append(dk(base) if edge else base)
        v.rgb.append(row)
    return v


def png(w, h, rows):
    raw = b"".join(b"\x00" + bytes(v for c in row for v in c) for row in rows)
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def face(view, fw, fh):
    W, H = round(fw * (1 + 2 * PAD)), round(fh * (1 + 2 * PAD))
    ox, oy = (W - view.w) // 2, (H - view.h) // 2
    rows = [[BG] * W for _ in range(H)]
    for y in range(view.h):
        for x in range(view.w):
            c = view.rgb[y][x]
            if c and 0 <= oy + y < H and 0 <= ox + x < W:
                rows[oy + y][ox + x] = c
    return "data:image/png;base64," + base64.b64encode(png(W, H, rows)).decode("ascii")


def box(pdf, country, bid="", name=""):
    w, h, px = render_zone(pdf, ZONE_ID[bid]) if bid in ZONE_ID else render(pdf)
    bg = background(w, h, px)
    cl = sorted(clusters(w, h, bg), key=len, reverse=True)
    cl = [c for c in cl if len(c) >= 0.03 * len(cl[0])]
    views = [v for v in (View(w, px, c) for c in cl) if min(v.w, v.h) >= 20]   # traits du cadre de la fiche écartés
    if len(views) < 3:
        raise ValueError("moins de 3 vues trouvées")
    top = max(views, key=lambda v: v.w * v.h)                # vue de dessus : la plus grande surface
    rest = [v for v in views if v is not top]
    prof = min(rest, key=lambda v: v.y0)                     # profil : la plus haute des autres
    front = max((v for v in rest if v is not prof), key=lambda v: v.w)
    topU = top.rot_cw()
    L = max(prof.w, topU.h); S = max(topU.w, front.w); H = max(prof.h, front.h, round(MIN_H * L))
    entry = PAINT_ID.get(bid) or PAINT.get(country, PAINT_OTHER)
    up_a, up_b, under = entry[:3]
    # 4e couleur optionnelle (12/12/2026, demande de l'utilisateur pour le Nell et le Hurricane Mk.IIB (Trop.) : « derrière
    # brun/brun clair, le même que celui du camouflage 2 tons ») : un seul ton plat au lieu des bandes à deux tons habituelles
    # (par défaut rear = None, comportement inchangé pour les autres avions).
    rear = entry[3] if len(entry) > 3 else None
    warn = []
    if abs(prof.w - topU.h) > 0.12 * L: warn.append("longueur profil %d / dessus %d" % (prof.w, topU.h))
    if abs(topU.w - front.w) > 0.12 * S: warn.append("envergure dessus %d / face %d" % (topU.w, front.w))
    if prof.w < 1.8 * prof.h: warn.append("profil peu allongé %dx%d" % (prof.w, prof.h))
    if front.w < 1.8 * front.h: warn.append("face peu large %dx%d" % (front.w, front.h))
    ctr_id = Image and (COUNTER_ID.get(bid) or (name and counter_for(name, counters_list())))
    ctr_path = ctr_id and os.path.join(ROOT, "build", "counters", ctr_id + ".png")
    dessus = (face_img(Image.open(ctr_path).convert("RGBA"), S, L) if ctr_path and os.path.exists(ctr_path)
              else face(topU.paint2(up_a, up_b), S, L))
    gauche_v, droite_v = prof.paint2(up_a, up_b), prof.mirror().paint2(up_a, up_b)
    dessous_v = (underside(topU.flip(), up_a, up_b) if bid in CAMO_UNDERSIDE else underside(topU.flip(), under))
    gap = GAP_ID.get(bid)
    stripe = STRIPE_ID.get(bid)
    if stripe:
        # fraction le long du fuselage (0 = nez, 1 = queue) : « droite » est le profil MIROIR (nez à droite) et
        # « dessous » est topU RETOURNÉ (flip, nez en bas) — fractions inversées (1 - f) dans ces deux vues.
        col, ranges = stripe[0], stripe[1]
        ranges_dessous = stripe[2] if len(stripe) > 2 else ranges
        for f0, f1 in ranges:
            gauche_v = stripe_band(gauche_v, col, "x", f0, f1)
            droite_v = stripe_band(droite_v, col, "x", 1 - f1, 1 - f0)
        for f0, f1 in ranges_dessous:
            dessous_v = stripe_band(dessous_v, col, "y", 1 - f1, 1 - f0)
    return {
        "warn": warn, "dims": [L, S, H], "under": "#%02x%02x%02x" % under,
        "faces": {
            "gauche": face(gauche_v, L, H),
            "droite": face(droite_v, L, H),
            "dessus": dessus,
            "dessous": face(dessous_v, S, L),
            "face": face(paint2_gaps(front, up_a, up_b, gap) if gap else front.paint2(up_a, up_b), S, H),
            # pas de vue arrière sur les fiches : silhouette de la vue de face retournée, peinte sans les détails de l'avant
            #  (hélice, capot moteur, verrière vus de face), contour foncé (5/12/2026 : l'arrière montrait l'avant),
            #  deux tons comme le dessus / les profils (11/12/2026), ou un seul ton plat si `rear` est fourni (12/12/2026) ;
            #  PAS de trous bleu ciel ici même si `gap` est fourni (12/12/2026, I-15bis : l'utilisateur a trouvé cette vue
            #  « bizarre » — une vraie queue de biplan n'a pas de 2e aile ni de mâts, les montrer sur une silhouette déjà
            #  simplifiée/aplatie (sans détail du capot/hélice) jurait avec le reste de la vue ; gardé plat comme avant)
            "arriere": face(underside(front.mirror(), rear) if rear else underside(front.mirror(), up_a, up_b), S, H),
        },
    }


def main():
    files = lib()
    ids = sys.argv[1:] or sorted(files)
    os.makedirs(OUT, exist_ok=True)
    for i in ids:
        if i not in files:
            print("inconnu : " + i); continue
        try:
            b = box(os.path.join(os.path.dirname(ROOT), "Documents originaux", "ADC", files[i][0]), files[i][1], i, files[i][2])
        except Exception as e:
            print("ÉCHEC " + i + " : " + str(e)); continue
        if any(w.startswith(("longueur", "envergure")) for w in b["warn"]):
            if os.path.exists(os.path.join(OUT, i + ".json")): os.remove(os.path.join(OUT, i + ".json"))
            print(i + " : PAS DE MINIBOX (vues mal découpées : " + " ; ".join(b["warn"]) + ")"); continue
        with open(os.path.join(OUT, i + ".json"), "w", encoding="ascii") as f:
            json.dump(b, f)
        print(i + " : dims " + str(b["dims"]) + ("  À VÉRIFIER : " + " ; ".join(b["warn"]) if b["warn"] else ""))


if __name__ == "__main__":
    main()
