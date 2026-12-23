#!/usr/bin/env python3
r"""
Rend lisible par la page une fiche ADC scannée (23/12/2026) : même image, avec le texte de la fiche ajouté, invisible, dessous.

Utilisation (depuis Application\) :  python tools/readable_pdf.py "chemin de la fiche.pdf" [autre.pdf …]
Texte lu dans adc_manual/pdf/<même nom>.txt (hors dépôt, valeurs de la fiche recopiées à la main) : une ligne de texte = une
ligne de la fiche, colonnes alignées par des espaces. Sortie : build/ADC lisibles/<même nom>.pdf (le nom
du fichier est gardé : la Minibox le suppose). Il faut pdftoppm (poppler). Le PDF d'origine n'est jamais modifié.
"""
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
X0, TOP = 4, 780


def esc(s):
    return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def make(src):
    name = os.path.splitext(os.path.basename(src))[0]
    with open(os.path.join(ROOT, "adc_manual", "pdf", name + ".txt"), encoding="ascii") as f:
        lines = f.read().rstrip("\n").split("\n")
    cw = min(4.8, 604 / max(map(len, lines)))              # Courier : largeur d'un caractère = 0,6 × taille
    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, "p")
        subprocess.run(["pdftoppm", "-f", "1", "-l", "1", "-r", "200", "-gray", "-jpeg", "-singlefile", src, base], check=True)
        with open(base + ".jpg", "rb") as f:
            jpg = f.read()
    m = re.search(rb"\xff[\xc0\xc2]..\x08(..)(..)", jpg, re.S)
    h, w = (int.from_bytes(v, "big") for v in m.groups())
    lh = (TOP - 20) / len(lines)
    out = ["q 612 0 0 792 0 0 cm /I Do Q", "BT /F %.3f Tf 3 Tr" % (cw / 0.6)]
    for i, line in enumerate(lines):
        for c in re.finditer(r"\S+(?: \S+)*", line):      # un morceau par champ (deux espaces ou plus = nouveau champ)
            out.append("1 0 0 1 %.2f %.2f Tm (%s) Tj" % (X0 + cw * c.start(), TOP - lh * i, esc(c.group(0))))
    content = "\n".join(out + ["ET"]).encode("ascii")
    objs = [b"<< /Type /Catalog /Pages 2 0 R >>", b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F 5 0 R >> /XObject << /I 6 0 R >> >> >>",
            b"<< /Length %d >>\nstream\n" % len(content) + content + b"\nendstream",
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>",
            b"<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /DCTDecode /Length %d >>\nstream\n"
            % (w, h, len(jpg)) + jpg + b"\nendstream"]
    pdf, pos = b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", []
    for i, o in enumerate(objs, 1):
        pos.append(len(pdf)); pdf += b"%d 0 obj\n" % i + o + b"\nendobj\n"
    x = len(pdf)
    pdf += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objs) + 1) + b"".join(b"%010d 00000 n \n" % p for p in pos)
    pdf += b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(objs) + 1, x)
    dst = os.path.join(ROOT, "build", "ADC lisibles", name + ".pdf")
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst, "wb") as f:
        f.write(pdf)
    print("écrit : build/ADC lisibles/" + name + ".pdf (" + str(len(pdf) // 1024) + " Ko)")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for a in sys.argv[1:]:
        make(a)
