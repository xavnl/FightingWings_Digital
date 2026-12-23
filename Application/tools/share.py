#!/usr/bin/env python3
"""
Prépare un dossier de partie à partager avec les joueurs (comme Warbirds Digital) :
  build/partage/<scénario>/flight-table.html   la page en UN fichier : partie de départ (window.TWD_START), image de la carte,
                                               pions et Minibox du scénario inclus (window.TWD_INLINE) ; aucun fichier .js à
                                               côté (Gmail refuse les .js, même zippés)
  build/partage/<scénario>/ADC/...             les fiches PDF des avions du scénario (lien « Open the data card » de l'onglet ADC)
  build/partage/<scénario>/Manuals/            manuels du joueur et de l'arbitre
  build/partage/<scénario>/README.txt          mode d'emploi (anglais)
  build/partage/<scénario>.zip                 le tout, prêt à envoyer

Avec --sans-fiches (23/12/2026) : ni valeurs de fiche dans la page, ni dossier ADC ; chaque joueur montre à la page le dossier de ses
propres PDF (Scenario > Select ADC folder), et les avions reçoivent leur fiche par leur nom. Les Minibox s'affichent quand même.
Avec --avec-pdf en plus : dossier ADC/ avec les PDF des avions, à montrer à la page (versions lisibles de build/ADC lisibles/ d'abord,
tools/readable_pdf.py, sinon Documents originaux/ADC) ; la page reste sans valeurs.

Utilisation (depuis Application\\) :  python tools/share.py "scenarios/Vicious Bees/Vicious Bees.json"
Le JSON est un fichier de partie (comme Game › Export) ; lance d'abord tools/build.py. build/ n'est pas dans le dépôt Git.
"""
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(os.path.dirname(ROOT), "Documents originaux")
DIST = os.path.join(ROOT, "build", "dist")

README = """Fighting Wings Digital - {name}
================================

Open flight-table.html in a web browser (Chrome, Edge or Firefox). No internet connection is needed: the 3D library,
the map and the counters are inside the page. {keep}

The game starts with the {n} aircraft of the scenario:
{lines}

Multiplayer: in the Game tab, choose who plays this copy of the page (the referee chooses himself as referee and turns
multiplayer on). Game > Export saves the game to a file, Game > Import reads it back: this is how the game file is
passed between the players and the referee. Game > New game returns to the starting position.

The game is saved in the browser, one game per folder: keep the page in this folder.

Manuals/Player manual.html and Manuals/Referee manual.html explain each step of a game turn.
"""

CARDS = """
The page contains no aircraft data card. Before the first move, open the Scenario tab, click "Select ADC folder..." and
choose {folder}; its subfolders are read too. Each aircraft gets its card by its
name. Nothing is sent anywhere. A data card that is only a scanned image cannot be read: the page names the files it skips.
"""


def js_const(path, name):
    """build/data/<fichier>.js = « const NAME = [...]; » → la liste."""
    with open(path, encoding="utf-8") as f:
        m = re.search(r"const " + name + r" = (.*?);\s*(?:\nconst |\Z)", f.read(), re.S)
    return json.loads(m.group(1))


def pdf_by_id():
    """identifiant de fiche (nom du fichier, comme adc-reader.js) → chemin du PDF ; les versions lisibles l'emportent."""
    out = {}
    for top in (os.path.join(DOCS, "ADC"), os.path.join(ROOT, "build", "ADC lisibles")):
        for base, _, files in os.walk(top):
            for fn in files:
                if fn.lower().endswith(".pdf"):
                    out[re.sub(r"[^a-z0-9]+", "-", fn[:-4].lower()).strip("-")] = os.path.join(base, fn)
    return out


def data_url(path, mime):
    with open(path, "rb") as f:
        return "data:" + mime + ";base64," + base64.b64encode(f.read()).decode("ascii")


def main():
    empty = "--sans-fiches" in sys.argv
    if empty:
        sys.argv.remove("--sans-fiches")
    with_pdf = "--avec-pdf" in sys.argv
    if with_pdf:
        sys.argv.remove("--avec-pdf")
        if not empty:
            sys.exit("--avec-pdf va avec --sans-fiches (sinon les PDF sont toujours joints)")
    if len(sys.argv) != 2:
        sys.exit('utilisation : python tools/share.py "scenarios/Vicious Bees/Vicious Bees.json" [--sans-fiches [--avec-pdf]]')
    src = os.path.join(ROOT, sys.argv[1])
    with open(src, encoding="utf-8") as f:
        G = json.load(f)
    G = G.get("game", G)
    subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build.py")], check=True)
    name = G["scen"]["name"]
    folder = os.path.splitext(os.path.basename(src))[0]
    lib = {a["id"]: a for a in js_const(os.path.join(ROOT, "build", "data", "adc.js"), "ADC_LIB")}
    for a in G.get("adcLib") or []:                   # fiches gardées dans la partie : pour celles absentes de build/data/adc.js
        lib.setdefault(a["id"], a)
    adcs = sorted({p["adc"] for p in G["planes"]})
    box_of = {p["ctr"]: p["adc"] for p in G["planes"] if empty and p.get("ctr")}      # pion → Minibox, avant d'avoir la fiche
    pdfs = {}
    if with_pdf:
        known = pdf_by_id()
        for a in adcs:
            if a not in known:
                sys.exit("PDF introuvable pour la fiche : " + a)
            pdfs[a] = known[a]
    if empty:
        G["adcLib"] = []
        for p in G["planes"]:
            p["adc"] = None
    for a in [] if empty else adcs:
        if a not in lib:
            sys.exit("fiche inconnue : " + a)
    have = {a["id"] for a in G.get("adcLib") or []}   # la page ne contient aucune fiche (lot 8) : celles qui manquent à la partie y sont ajoutées
    G["adcLib"] = (G.get("adcLib") or []) + [lib[a] for a in adcs if a not in have and not empty]

    # armes fixes rechargeables (nom souligné sur la fiche, 10.1) : build/data/recharge.json { id de fiche : true / false } ; la page
    # les lit elle-même dans le PDF, mais les fiches déjà gardées dans une partie ne l'ont pas
    rpath = os.path.join(ROOT, "build", "data", "recharge.json")
    if os.path.exists(rpath):
        with open(rpath, encoding="utf-8") as f:
            rc = json.load(f)
        for a in G["adcLib"]:
            for g in a.get("guns") or []:
                if a["id"] in rc and g.get("rc") is None:
                    g["rc"] = rc[a["id"]]

    out = os.path.join(ROOT, "build", "partage", folder)
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(out)

    # carte, pions et Minibox du scénario inclus dans la page (window.TWD_INLINE, lu par 04-scene.js)
    inline = {"maps": {}, "counters": {}, "boxes": {}}
    board = G["scen"].get("board", "blue")
    inline["maps"][board] = data_url(os.path.join(ROOT, "build", "maps", board + ".jpg"), "image/jpeg")
    ctrs = {p.get("ctr") for p in G["planes"] if p.get("ctr")}
    for a in adcs:                                    # pion de la fiche (« counter ») quand l'avion n'en a pas choisi
        if lib.get(a, {}).get("counter"):
            ctrs.add(lib[a]["counter"])
    for cid in sorted(ctrs):
        path = os.path.join(ROOT, "build", "counters", cid + ".png")
        if os.path.exists(path):
            inline["counters"][cid] = data_url(path, "image/png")
        else:
            print("attention : pion absent : " + cid)
    for a in adcs:
        path = os.path.join(ROOT, "build", "boxes", a + ".json")
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                inline["boxes"][a] = json.load(f)

    head = ("<script>window.TWD_START = " + json.dumps(G, ensure_ascii=False) + ';\nwindow.TWD_ADC_ROOT = "ADC/";\n'
            "window.TWD_ADC_FILES = " + json.dumps([os.path.basename(f) for f in pdfs.values()] if empty else [lib[a]["file"] for a in adcs if os.path.exists(os.path.join(DOCS, "ADC", lib[a]["file"]))]) + ";\n"
            "window.TWD_BOX_OF = " + json.dumps(box_of) + ";\n"
            "window.TWD_INLINE = " + json.dumps(inline) + ";</script>\n")
    with open(os.path.join(DIST, "flight-table.html"), encoding="utf-8") as f:
        page = f.read()
    if "<body>\n" not in page:
        sys.exit("balise <body> introuvable dans build/dist/flight-table.html")
    with open(os.path.join(out, "flight-table.html"), "w", encoding="utf-8") as f:
        f.write(page.replace("<body>\n", "<body>\n" + head, 1))

    for f in pdfs.values():                           # --avec-pdf : tous dans ADC/, sans sous-dossier
        os.makedirs(os.path.join(out, "ADC"), exist_ok=True)
        shutil.copy(f, os.path.join(out, "ADC", os.path.basename(f)))
    for a in [] if empty else adcs:                   # fiches PDF (ou images) des avions, même chemin que sous ADC/
        dst = os.path.join(out, "ADC", lib[a]["file"])
        pdf = os.path.join(DOCS, "ADC", lib[a]["file"])
        if not os.path.exists(pdf):                   # les valeurs restent dans la partie ; seul le PDF manque au dossier
            print("attention : PDF absent de Documents originaux/ADC : " + lib[a]["file"])
            continue
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy(pdf, dst)
    if os.path.isdir(os.path.join(DIST, "Manuals")):
        shutil.copytree(os.path.join(DIST, "Manuals"), os.path.join(out, "Manuals"))

    lines = "\n".join("  " + p["name"] + (" (" + p["owner"] + ")" if p.get("owner") else "") for p in G["planes"])
    with open(os.path.join(out, "README.txt"), "w", encoding="utf-8") as f:
        f.write((README.replace("\nMultiplayer:", CARDS + "\nMultiplayer:") if empty else README).format(name=name, n=len(G["planes"]), lines=lines, folder=(
            "the ADC folder of this game (next to the page)" if pdfs else "the folder where you keep your data cards (PDF)"), keep=(
            "Keep the ADC folder (data cards in PDF) and the Manuals\nfolder next to the page." if os.path.isdir(os.path.join(out, "ADC"))
            else "Keep the Manuals folder next to the page.")))

    zpath = os.path.join(ROOT, "build", "partage", folder + ".zip")
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        for base, _, files in os.walk(out):
            for fn in files:
                full = os.path.join(base, fn)
                z.write(full, os.path.join(folder, os.path.relpath(full, out)))
    print("écrit : build/partage/" + folder + "/ (" + str(len(G["planes"])) + " avions, " + str(len(inline["counters"])) + " pions, "
          + str(len(inline["boxes"])) + " Minibox, " + (("aucune fiche dans la page, " + str(len(pdfs)) + " PDF)") if empty else str(len(adcs)) + " fiches)"))
    print("zip : build/partage/" + folder + ".zip (" + str(os.path.getsize(zpath) // 1024) + " Ko)")


if __name__ == "__main__":
    main()
