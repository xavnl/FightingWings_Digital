// ================= Lecteur de fiche ADC dans le navigateur (11/12/2026, demande de l'utilisateur) =================
//  Même principe que scenario-reader.js : la page lit elle-même le PDF de la fiche ADC choisie par le joueur (qui la
//  possède) ; rien n'est envoyé ni gardé côté serveur ; les valeurs de la fiche restent la propriété de leur auteur —
//  la page construite ne les contient JAMAIS, seulement le code qui sait les lire. Portage de tools/extract_adc.py
//  (Python, pdftotext -layout) vers JS (PDF.js) : la fiche est bien plus dense qu'un scénario (page 1 = plusieurs
//  tableaux côte à côte : performance / puissance par bande d'altitude à gauche, puissance / vitesse à droite ; armes
//  à gauche, facteurs d'attaque, puis notes encore plus à droite) ; pdftotext -layout aligne ça par ESPACES (colonnes
//  de caractères), ce que PDF.js ne fait pas : on garde donc chaque ligne comme un tableau de mots POSITIONNÉS (x, y)
//  et on découpe par position (x) plutôt que par numéro de colonne de texte, plus fiable qu'une approximation de la
//  largeur de caractère de poppler.
(function () {
  "use strict";

  // ------------------------------------------------------------ page 1 en lignes de mots positionnés (x, y)
  async function rowsOfPage(page) {
    const tc = await page.getTextContent({ normalizeWhitespace: false, disableCombineTextItems: false });
    const words = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const x = it.transform[4], y = it.transform[5];
      words.push({ s: it.str, x, y, w: it.width || 0 });
    }
    const rows = [];
    for (const w of words) {
      const r = rows.find(r => Math.abs(r.y - w.y) < 3);
      if (r) { r.words.push(w); r.y = (r.y * r.n + w.y) / (r.n + 1); r.n++; } else rows.push({ y: w.y, n: 1, words: [w] });
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) r.words.sort((a, b) => a.x - b.x);
    return rows;
  }
  // traits horizontaux fins de la page (soulignements) : [{ x, x2, y }], dans le repère des mots ; lus dans les tracés du PDF
  async function underlinesOfPage(page) {
    const O = window.pdfjsLib.OPS, L = await page.getOperatorList(), out = [], stack = [];
    let m = [1, 0, 0, 1, 0, 0];
    const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
    const pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    const add = (p, q) => { if (Math.abs(p[1] - q[1]) < 1.6 && Math.abs(p[0] - q[0]) > 1) out.push({ x: Math.min(p[0], q[0]), x2: Math.max(p[0], q[0]), y: (p[1] + q[1]) / 2 }); };
    L.fnArray.forEach((fn, i) => {
      const a = L.argsArray[i];
      if (fn === O.save || fn === O.paintFormXObjectBegin) { stack.push(m); if (fn !== O.save && a && a[0]) m = mul(m, a[0]); }
      else if (fn === O.restore || fn === O.paintFormXObjectEnd) m = stack.pop() || m;
      else if (fn === O.transform) m = mul(m, a);
      else if (fn === O.constructPath) {
        const ops = a[0], c = a[1]; let k = 0, cur = null;
        ops.forEach(op => {
          if (op === O.rectangle) { add(pt(c[k], c[k + 1]), pt(c[k] + c[k + 2], c[k + 1] + c[k + 3])); k += 4; }
          else if (op === O.moveTo) { cur = pt(c[k], c[k + 1]); k += 2; }
          else if (op === O.lineTo) { const q = pt(c[k], c[k + 1]); if (cur) add(cur, q); cur = q; k += 2; }
          else if (op === O.curveTo) { cur = pt(c[k + 4], c[k + 5]); k += 6; }
          else if (op === O.curveTo2 || op === O.curveTo3) { cur = pt(c[k + 2], c[k + 3]); k += 4; }
        });
      }
    });
    //  certaines fiches tracent un petit trait par lettre : on recolle ceux qui se suivent
    out.sort((p, q) => Math.abs(p.y - q.y) > 0.3 ? q.y - p.y : p.x - q.x);
    return out.reduce((R, u) => {
      const l = R[R.length - 1];
      if (l && Math.abs(l.y - u.y) <= 0.3 && u.x - l.x2 < 1.5) l.x2 = Math.max(l.x2, u.x2); else R.push(Object.assign({}, u));
      return R;
    }, []).filter(u => u.x2 - u.x > 8);
  }
  async function rowsOfFile(bytes) {
    const pdfjs = window.pdfjsLib;
    if (!pdfjs) throw new Error("PDF reader not loaded");
    const doc = await pdfjs.getDocument({ data: bytes, disableFontFace: true, isEvalSupported: false }).promise;
    const page = await doc.getPage(1), rows = await rowsOfPage(page);
    if (!rows.length) throw new Error("this PDF is a scanned image without any text");
    try { rows.under = await underlinesOfPage(page); } catch (e) { rows.under = null; }   // illisible : case à cocher dans l'onglet ADC
    return rows;   // tout est sur la page 1 (comme tools/extract_adc.py, -f 1 -l 1)
  }

  // mots d'une ligne entre deux x (bornes incluses/exclues comme Array.filter)
  const between = (row, xMin, xMax) => row.words.filter(w => w.x >= xMin && w.x < xMax);
  // texte joint en REMETTANT le nombre d'espaces d'origine (grand espace entre deux morceaux PDF.js = plusieurs champs
  // d'une même ligne, comme pdftotext -layout) : sans ça, « Country: Japon      Service Entry Date: … » perdrait la
  // frontière entre les deux champs une fois réduit à un seul espace. Largeur d'un caractère : estimée par morceau
  // (it.width / nb de caractères), pour s'adapter à la taille de police de CE morceau plutôt qu'une constante globale.
  function txt(words) {
    const ws = words.filter(w => w.s.trim());
    let out = "";
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i];
      if (i > 0) {
        const prev = ws[i - 1], cpw = (prev.w / Math.max(1, prev.s.length) + w.w / Math.max(1, w.s.length)) / 2 || 4.3;
        const gap = w.x - (prev.x + prev.w);
        out += " ".repeat(Math.max(1, Math.round(gap / (cpw || 4.3))));
      }
      out += w.s.trim();
    }
    return out;
  }
  // lineText : comme txt(), mais garde aussi l'indentation de GAUCHE (x du 1er mot vs le bord de la page) — certaines
  // regex portées de extract_adc.py s'y fient (ex. la suite de l'équipage du G3M, en retrait sous « A/C Crew: »).
  function lineText(row) {
    const ws = row.words.filter(w => w.s.trim());
    if (!ws.length) return "";
    const first = ws[0], cpw = first.w / Math.max(1, first.s.length) || 4.3;
    return " ".repeat(Math.max(0, Math.round(first.x / cpw))) + txt(ws);
  }
  // largeur moyenne d'un caractère sur CETTE ligne (pour convertir une position x en colonne de caractère ailleurs,
  // ex. choisir où couper deux tableaux côte à côte) : moyenne des largeurs/longueur de tous ses mots.
  function charWidth(row) {
    const ws = row.words.filter(w => w.s.trim());
    if (!ws.length) return 4.3;
    return ws.reduce((s, w) => s + w.w / Math.max(1, w.s.length), 0) / ws.length;
  }

  // ------------------------------------------------------------ constantes et utilitaires (tools/extract_adc.py)
  const BANDS = ["UH", "EH", "VH", "HI", "MH", "ML", "LO", "VL"];
  const D = "–—\\-";   // – — -
  const DASH = new RegExp("^[" + D + "]{1,}$");
  const NUM = "\\d[\\d,]*(?:\\.\\d+)?";
  //  « 8 / 9 (11) », « 7 / 8 [10] », « (– / 3) [4] » : 3e valeur = surpuissance (MW-50, GM-1, C-3, 17.5), champ bst ; « 7.0 [7.5] » : alt + sq
  const SLASH = "(?:" + NUM + "|[" + D + "])\\s*/\\s*(?:" + NUM + "|[" + D + "]+)", BST = "(?:\\s{0,2}[\\[(]\\s*" + NUM + "\\s*[\\])])?";
  const CELL_SRC = "\\(\\s*" + SLASH + "\\s*\\)" + BST + "|" + SLASH + BST + "|\\(" + NUM + "\\)|" + NUM + "(?:\\s*[\\[(]" + NUM + "[\\])])?|[" + D + "]{2,}";
  const num = s => parseFloat(String(s).replace(/,/g, ""));
  const sint = s => parseInt(String(s).replace(/ /g, "").replace(/[–—]/g, "-"), 10);
  function cell(tok, slash) {
    slash = slash || "emer";
    tok = (tok || "").trim();
    if (!tok || DASH.test(tok)) return null;
    let par = false, bst, m = /^\(([^()]*\/[^()]*)\)(.*)$/.exec(tok);
    if (m) { par = true; tok = (m[1].trim() + " " + m[2].trim()).trim(); }
    m = new RegExp("^(.*\\/.*?)\\s*[\\[(]\\s*(" + NUM + ")\\s*[\\])]$").exec(tok);
    if (m) { bst = num(m[2]); tok = m[1].trim(); }
    m = /^(\S+)\s*\/\s*(\S+)$/.exec(tok);
    if (m) {
      const a = DASH.test(m[1]) ? null : num(m[1]), b = DASH.test(m[2]) ? null : num(m[2]);
      if (a === null && b === null && bst === undefined) return null;
      const out = { v: a };
      if (b !== null) out[slash] = b;
      if (bst !== undefined) out.bst = bst;
      if (par) out.par = true;
      return out;
    }
    m = new RegExp("^(" + NUM + ")?\\s*(?:[\\[(](" + NUM + ")[\\])])?$").exec(tok);
    if (!m || (m[1] === undefined && m[2] === undefined)) return { v: null, txt: tok };
    const out = { v: m[1] ? num(m[1]) : null };
    if (m[2]) { out.alt = num(m[2]); if (/\[/.test(tok)) out.sq = true; }
    return out;
  }
  function field(t, pat, conv, def) {
    conv = conv || (s => s.trim());
    const m = new RegExp(pat, "m").exec(t);
    return m ? conv(m[1]) : (def === undefined ? null : def);
  }

  // ------------------------------------------------------------ champs simples (en-tête de la fiche)
  function parseHeader(rows, lines, t) {
    const card = {};
    let name = "";
    for (const l of lines.slice(0, 4)) {
      let s = l.trim().split(/\s{2,}Country:|^\s*Country:/)[0].trim();
      s = s.split(/\s{3,}/)[0].trim();
      if (s && !/Service Entry|A\/C Type/.test(s)) { name = s; break; }
    }
    card.name = name.replace(/“/g, '"').replace(/”/g, '"');
    card.country = field(t, "Country:\\s*(.+?)(?:\\s{2,}|$)", s => s.trim(), "");
    card.entry = field(t, "Service Entry Date:[ ]*(.+?)[ ]*$", s => s.trim(), "");
    [["type", "A/C Type"], ["engine", "Engine\\(s\\)"], ["enginePower", "Eng\\. Pwr"], ["crew", "A/C Crew"],
      ["maxSpeed", "Max(?:imum)? Speed"], ["ceiling", "Max(?:imum)? Ceiling"]].forEach(([k, lab]) => {
      card[k] = field(t, lab + ":\\s*(.+?)(?:\\s{3,}|\\n)", s => s.trim(), "");
    });
    // équipage sur deux lignes (G3M : « Two pilots, bombardier-nav. (FG), » puis « radioman (TT), 3 x gunners. »)
    let m = /A\/C Crew:[^\n]*,[ \t]*\n[ ]{6,}([^:\r\n]+?)(?:\s{3,}|\r?\n)/.exec(t);
    if (m) card.crew = (card.crew + " " + m[1].trim()).trim();
    card.def = field(t, "Defense Factor:\\s*(\\d+)", Number, null);
    card.size = field(t, "Size Modifier:\\s*([+\\-–]?\\s*\\d+)", sint, 0);
    m = /Damage Factor:\s*(\d+)\s*\/\s*(\d+)/.exec(t);
    card.dmg = m ? [+m[1], +m[2]] : null;
    card.endurance = field(t, "Endurance:\\s*([\\d /]+?)(?:\\s{2,}|\\n)", s => s.trim(), "");
    card.view = field(t, "Cockpit View:\\s*(\\w+)", s => s.trim(), "");
    card.blind = field(t, "Blind Area:[ ]*([^\\n]*?)(?:\\s{3,}|\\s*\\n)", s => s.trim(), "");
    m = /Protection:\s*(?:\w\s*=\s*)?Cockpit\s*([+\-–]\s*\d)\s*Fuel\s*([+\-–]\s*\d|\(Var\.?\))\s*Engine\s*([+\-–]\s*\d)/.exec(t);
    card.prot = m ? { cockpit: sint(m[1]), fuel: /Var/.test(m[2]) ? 0 : sint(m[2]), engine: sint(m[3]) } : { cockpit: 0, fuel: 0, engine: 0 };
    if (m && /Var/.test(m[2])) {
      const mm = /Normal\s*≤\s*\d+\s+([+\-–]\s*\d)\s+(\d+)/.exec(t);
      card.prot.fuel = mm ? sint(mm[1]) : 0;
      card.protFuelVar = "fuel protection varies with mission range (Short / Normal / Long): Normal used" +
        (mm ? " (" + mm[1].replace(/–/g, "-") + ", added load " + mm[2] + ")" : "");
    }
    m = /Climb Decel \/ Dive Accel:\s*(\d+(?:\.\d+)?)(?:\s*\((\d+(?:\.\d+)?)\))?\s*\/\s*(\d+(?:\.\d+)?)(?:\s*\((\d+(?:\.\d+)?)\))?/.exec(t);
    card.climbDecel = m ? +m[1] : null; card.diveAccel = m ? +m[3] : null;
    if (m && m[2]) card.climbDecelB = +m[2]; if (m && m[4]) card.diveAccelB = +m[4];      // avec surpuissance (17.5)
    m = /Weight and Load Limit:\s*([\d,]+)\s*\/\s*(\S+\s*-\s*\S+)/.exec(t);
    card.weight = m ? num(m[1]) : null; card.load = m ? m[2].replace(/\s+/g, "") : "";
    card.cls = field(t, "Class:\\s*([A-Z]+)", s => s.trim(), "F");
    card.vp = field(t, "Victory Points:\\s*(\\d+\\s*[–\\-]\\s*\\d+)", s => s.replace(/–/g, "-").replace(/ /g, ""), "");
    m = /TT\s*\((\d+(?:\.\d+)?)\)\s*HT\s*\((\d+(?:\.\d+)?)\)\s*BT(?:\s*\((\d+(?:\.\d+)?)\))?\s*ET(?:\s*\((\d+(?:\.\d+)?)\))?/.exec(t);
    if (m) {
      card.turnDecel = {};
      ["TT", "HT", "BT", "ET"].forEach((k, i) => { if (m[i + 1]) card.turnDecel[k] = +m[i + 1]; });
    } else card.turnDecel = null;
    m = /((?:TW|FW)\s*[–\-]\s*.*?ADC\s+\d+\.\d+|JDW\s+\w+\d\d)\s*$/m.exec(t);
    card.edition = m ? m[1].replace(/–/g, "-") : "";
    return card;
  }

  // ------------------------------------------------------------ performances, puissance, Banking/Slip FPs
  function parsePerfPower(lines, t) {
    const LV = "(?:43\\+|\\d{1,2}\\s*-\\s*\\d{1,2})", BD = BANDS.join("|");
    const CELL = new RegExp(CELL_SRC, "g");
    const perfRe = new RegExp("^\\s*" + LV + "\\s+(" + BD + ")\\s+(.*?)\\s+\\1\\s+" + LV + "\\s+(\\S.*?)\\s*$");
    const powerRe = new RegExp(LV + "\\s+(" + BD + ")\\s+(.*?)\\s+\\1\\s*$");
    const perf = {}, power = {};
    for (const l of lines) {
      let m = perfRe.exec(l);
      if (m) {
        const toks = [...m[2].matchAll(CELL)].map(x => x[0]);
        if (toks.length >= 7) {
          const c = toks.slice(0, 7).map(x => cell(x));
          const roc = m[3].trim();
          perf[m[1]] = { min: c[0], max: c[1], dive: c[2], TT: c[3], HT: c[4], BT: c[5], ET: c[6], roc: DASH.test(roc) ? null : roc };
        }
        continue;
      }
      m = powerRe.exec(l);
      if (m) power[m[1]] = [...m[2].matchAll(CELL)].map(x => cell(x[0])).slice(0, 4);
    }
    let m = /Levels\s+Band\s+(\d+\.\d\s*-\s*\d+\.\d.*?)\s+Band\s*$/m.exec(t);
    const powerCols = m ? [...m[1].matchAll(/\d+\.\d\s*(?:-\s*\d+\.\d|\+)/g)].map(x => x[0].replace(/\s+/g, " ")) : [];
    const out = { perf, power, powerCols };
    for (const [k, lab] of [["bankFPs", "Banking FPs:"], ["slipFPs", "(?:Side Slip|Slip\\s*/\\s*Skid) FPs:"]]) {
      const mm = new RegExp(lab + "\\s*((?:\\d+(?:\\s*/\\s*\\d+)?\\s*){1,4})").exec(t);
      const vals = mm ? [...mm[1].matchAll(/\d+(?:\s*\/\s*\d+)?/g)].map(x => x[0]) : [];
      out[k] = vals.map(v => +v.split("/")[0]);
      if (k === "bankFPs" && vals.some(v => v.includes("/"))) out.bankFPsR = vals.map(v => +v.split("/").pop());
    }
    return out;
  }

  // ------------------------------------------------------------ armes (liste), en-tête de portée, facteurs d'attaque
  function parseGuns(rows, lines) {
    const GID = "[A-Z]{1,2}\\d?(?:-[LR])?";
    const gunRe = new RegExp("^\\s*(" + GID + "\\*?(?:\\s*,\\s*" + GID + ")*)\\s+(One|Two|Three|Four|Five|Six|Twin|Quad|\\d)\\s+(\\S.*?)\\s+" +
      "(\\(\\d+x\\d+\\)\\*?|\\d+(?:\\.\\d+)?(?:\\s*\\(\\s*\\d+(?:\\.\\d+)?(?:x\\d+)?\\)\\*?)?)\\s+(\\d+(?:\\.\\d+)?)\\s*$");      // critique « 1.5 » (MK-108)
    const guns = [], varGuns = [];
    //  arme d'une variante : « (N3) (One 30mm MK-108) 3 1.5 », « (W1-L) One 20mm MG-151 pod 5 2 », « R1=W1 One 15mm MG-151 pod 6 3 »
    const varRe = new RegExp("^\\s*(?:\\((" + GID + ")\\)|R\\d\\s*=\\s*(" + GID + "))\\s+\\(?(One|Two|Three|Four|Five|Six|Twin|Quad|\\d)\\s+(\\S.*?)\\)?\\s+(\\d+(?:\\.\\d+)?)\\s+(\\d+(?:\\.\\d+)?)\\s*$");
    //  arme soulignée = « rechargeable » (désenrayable en vol, 2.4 et 10.1) : trait sous la ligne, sous le nom de l'arme
    const underlined = (row, word) => {
      const w = row.words.find(x => x.s.trim().startsWith(word) || new RegExp("\\s" + word + "\\b").test(x.s)); if (!w) return false;
      const x0 = w.s.trim().startsWith(word) ? w.x : w.x + w.w * w.s.indexOf(word) / w.s.length;
      return rows.under.some(u => u.y < w.y + 0.5 && u.y > w.y - 4.5 && u.x < x0 + 12 && u.x2 > x0 + 25 && u.x2 - u.x < 200);
    };
    for (let li = 0; li < lines.length; li++) {
      const l = lines[li];
      const lft = l.replace(/\s{3,}(?:43\+|\d{1,2}\s*-\s*\d{1,2})\s+(?:UH|EH|VH|HI|MH|ML|LO|VL)\b.*$/, "");
      const m = gunRe.exec(lft);
      if (!m) {
        const v = varRe.exec(lft); if (!v) continue; let id = v[1] || v[2]; if (/^W[1-4]$/.test(id)) id += +id[1] % 2 ? "-L" : "-R";
        if (!varGuns.some(x => x.id === id)) varGuns.push({ id, weapon: (v[3] + " " + v[4]).trim(), crit: +v[6], ammo: num(v[5]) });
        continue;
      }
      for (const i of m[1].split(/\s*,\s*/)) {
        const g = { id: i.replace(/\*$/, ""), weapon: (m[2] + " " + m[3]).trim(), crit: +m[5] };
        if (i.endsWith("*")) g.handheld = true;
        if (rows.under) g.rc = underlined(rows[li], m[2]);
        const a = m[4];
        const mm = /\(\s*(\d+)x(\d+)\)/.exec(a);
        if (mm) {
          g.mags = [+mm[1], +mm[2]];
          g.ammo = +mm[1] * +mm[2];
          const n0 = /^(\d+)\s*\(/.exec(a);
          if (n0 && +n0[1] !== g.ammo) g.weapon += " " + n0[1];
        } else {
          g.ammo = num(/^\d[\d,]*(?:\.\d+)?/.exec(a)[0]);
          const mm2 = new RegExp("\\((" + NUM + ")\\)").exec(a);
          if (mm2) g.ammoAlt = num(mm2[1]);
        }
        guns.push(g);
      }
    }
    const D_ = "–—\\-";
    const TOK = "(?:" + GID + "\\*?|\\(" + GID + "\\)|[" + D_ + "]{2,})";      // « (N3) » : arme d'une variante (varGuns) ; « N4* »
    let gunHdr = null, hdrIdx = -1, hdrRow = null;
    for (let i = 0; i < rows.length; i++) {
      const m = new RegExp("^\\s*Range\\s+((?:" + TOK + "\\s+)*" + TOK + ")(?=\\s*(?:\\(?Totals?\\)?|NOTES\\b|$))").exec(lines[i]);
      if (m) {
        gunHdr = m[1].trim().split(/\s+/).map(h0 => { const h = h0.replace(/\*$/, ""), b = h.replace(/[()]/g, "").split("-")[0], g = h[0] !== "(" && guns.find(g => g.id.split("-")[0] === h), v = !g && varGuns.find(x => x.id.split("-")[0] === b); return g ? g.id : v ? "(" + v.id + ")" : h; });
        hdrIdx = i; hdrRow = rows[i];
        break;
      }
    }
    // bord droit du tableau (dernière colonne « Total » ou dernier groupe), pour ne jamais lire les Notes à sa suite
    //  comme des facteurs d'attaque (une fiche bombardier TW met Notes sur la MÊME ligne que les rangées 0-7)
    let tableRightEdge = Infinity;
    if (hdrRow) {
      const colWords = hdrRow.words.filter(w => /^[A-Z]{1,2}\d?(-[LR])?\*?$|^\(?Totals?\)?$/.test(w.s.trim()));
      if (colWords.length) tableRightEdge = Math.max(...colWords.map(w => w.x + w.w)) + 15;
    }
    const af = {}, total = [];
    if (gunHdr) {
      const CELL = new RegExp(CELL_SRC, "g");
      for (let i = hdrIdx + 1; i < rows.length; i++) {
        const leftText = txt(between(rows[i], 0, tableRightEdge));
        const m = /^\s*([0-7])\s+(\S.*)$/.exec(leftText);
        if (m && +m[1] === total.length) {
          const toks = [...m[2].matchAll(CELL)].map(x => x[0]).slice(0, gunHdr.length + 1);
          gunHdr.forEach((g, gi) => { if (!DASH.test(g) && g[0] !== "(") { (af[g] = af[g] || []).push(toks[gi] !== undefined ? cell(toks[gi], "alt") : null); }
            else if (g[0] === "(") { const v = varGuns.find(x => "(" + x.id + ")" === g); if (v) (v.af = v.af || []).push(toks[gi] !== undefined ? (cell(toks[gi], "alt") || {}).v ?? null : null); } });
          total.push(toks.length > gunHdr.length ? cell(toks[gunHdr.length], "alt") : null);
        }
      }
    }
    const gunAF = {}, gunAFalt = {};
    for (const g in af) {
      gunAF[g] = af[g].map(c => (c || {}).v ?? null);
      if (af[g].some(c => (c || {}).alt !== undefined)) gunAFalt[g] = af[g].map(c => (c || {}).alt ?? null);
    }
    return { guns, gunHdr, hdrIdx, hdrRow, tableRightEdge, gunAF, gunAFalt: Object.keys(gunAFalt).length ? gunAFalt : null, gunTotal: total.map(c => (c || {}).v ?? null),
      varGuns: varGuns.filter(v => v.af && v.af.some(x => x)), gunTotalAlt: total.some(c => (c || {}).alt !== undefined) ? total.map(c => (c || {}).alt ?? null) : null };
  }

  const squash = s => s.replace(/\s+/g, "").toUpperCase();
  // notes & variantes (colonne de droite) et couverture des armes défensives (bombardiers) : trois mises en page vues
  //  dans les fiches FW/TW — fiche simple (Notes seule, à droite de Range/Total) ; bombardier « DEFENSIVE GUN COVERAGE
  //  / NOTES & VARIANTS » combinés sur une ligne (D3A2) ; bombardier TW avec « DEFENSIVE GUN ARCS » à part (G3M).
  function parseNotesAndCoverage(rows, lines, hdrIdx, hdrRow, tableRightEdge) {
    const clean = arr => arr.join(" ").replace(/(\w)- (\w)/g, "$1$2").replace(/\s+/g, " ").trim();
    const endRe = /((ADC\s+\d+\.\d+)|(JDW\s+\w+\d\d)|((?:TW|FW)\s*[–-]\s*.*?ADC\s+\d+\.\d+))\s*$/;
    const dgcIdx = lines.findIndex(l => squash(l).includes("DEFENSIVEGUNCOVERAGE") && squash(l).includes("NOTES&VARIANTS"));
    if (dgcIdx >= 0) {
      const hw = rows[dgcIdx].words, dgw = hw.find(w => /DEFENSIVE/.test(w.s)), ntw = hw.find(w => /NOTES/.test(w.s));
      const leftEnd = Math.max(0, ...hw.filter(w => w.x < dgw.x).map(w => w.x + w.w));
      const lc = (leftEnd + dgw.x) / 2, rc = ntw.x - 40;
      const cov = [], left = [], right = [], full = [];
      let c0 = null, fullActive = false;
      for (let i = dgcIdx + 1; i < rows.length; i++) {
        if (endRe.test(lines[i])) break;
        for (const w of rows[i].words) {
          const s = w.x, txt = w.s.trim();
          if (!txt) continue;
          if (s >= rc) right.push(txt);
          else if (s >= lc) {
            if (fullActive || txt.length > 50) { full.push(txt); fullActive = true; }
            else if (/^[A-Z]{1,2}\d?:/.test(txt)) { cov.push(txt); c0 = s; }
            else if (cov.length && c0 !== null && s > c0 && left.length === 0) cov.push(txt);
            else left.push(txt);
          }
        }
      }
      return { dgCover: clean(cov).replace(/–/g, "-"), notes: clean([...right, ...left, ...full]) };
    }
    // TW bombardier : « DEFENSIVE GUN ARCS » à part, lignes « FG: … » / « TT: … » (cherchées sur toute la page) —
    //  sur les MOTS directement (pas le texte à espaces reconstruits) : le Mission Fuel Table est juste à côté, à un
    //  écart trop petit pour être sûr de retomber sur 3+ espaces une fois reconstruit en texte.
    const arcsIdx = lines.findIndex(l => squash(l).includes("DEFENSIVEGUNARCS"));
    let dgCover = "";
    if (arcsIdx >= 0) {
      const cov = [];
      for (let i = arcsIdx + 1; i < rows.length; i++) {
        const ws = rows[i].words.filter(w => w.s.trim());
        if (!ws.length || !/^[A-Z]{1,2}\d?:$/.test(ws[0].s.trim())) continue;
        // la valeur est toujours un seul morceau PDF.js (vérifié sur FG/TT/DG/LG/RG) ; au-delà, c'est la colonne
        // Mission Fuel voisine (Range/End./Prot./Load), pas la portée de l'arc — à ignorer
        if (ws.length > 1) cov.push(ws[0].s.trim() + " " + ws[1].s.trim().replace(/–/g, "-"));
      }
      dgCover = cov.join(" / ");
    }
    // notes : à droite du tableau d'armes (gunHdr / tableRightEdge, bord mesuré sur les positions réelles plutôt que
    //  sur le texte du mot « NOTES » lui-même — certaines fiches le coupent bizarrement, ex. « NOTE s & VARIANT s »,
    //  un artefact de crénage de cette police) ; jusqu'à « DEFENSIVE GUN ARCS »/« WEAPON STATIONS »/l'édition
    let notes = "";
    const rc = Number.isFinite(tableRightEdge) ? tableRightEdge : null;
    if (hdrIdx >= 0 && rc !== null) {
      const notesWords = [];
      for (let i = hdrIdx + 1; i < rows.length; i++) {
        if (endRe.test(lines[i])) break;   // ligne de l'édition (JDW Jan06…) : jamais des notes, on arrête avant de lire
        const ws = between(rows[i], rc, Infinity);
        const rightSquash = squash(txt(ws));
        if (rightSquash.includes("DEFENSIVEGUNARCS")) break;
        // « Banking FPs: 2/2… »/« Side Slip FPs: 3 4 6 8 » (déjà lus à part, parsePerfPower) peuvent tomber dans la
        // zone des notes sur certaines fiches (Hurricane, F4U, A6M2) : repérés par un CONTENU uniquement numérique
        // après le libellé — une vraie note qui commence par ces mots (« Banking FPs: Zero rolled better… ») a des
        // lettres ensuite, donc n'est PAS filtrée. L'en-tête « NOTES & VARIANTS » lui-même est filtré pareil. Le
        // libellé « WEAPON STATIONS » (schéma des emports), lui, n'arrête PAS les notes : sur une fiche simple il
        // reste à gauche pendant que les notes continuent de s'enrouler à droite (vérifié : A6M3, Hurricane, A6M2).
        const isLabel = /^(BANKINGFPS|SIDESLIPFPS|SLIP\/SKIDFPS):?[\d/.\s]*$/.test(rightSquash) || /^NOTE.?S?&VARIANTS?$/.test(rightSquash);
        if (ws.length && !isLabel) notesWords.push(txt(ws));
      }
      notes = clean(notesWords);
    }
    if (!notes && arcsIdx < 0) {
      // repli : pas de tableau d'armes repéré, chercher un header « NOTES & VARIANTS » isolé (même déformé)
      const idx = lines.findIndex(l => squash(l).includes("NOTES&VARIANTS"));
      if (idx >= 0) {
        const hw = rows[idx].words.find(w => /NOTES/i.test(w.s));
        const rc2 = hw ? hw.x - 100 : 0;
        const nw = [];
        for (let i = idx + 1; i < rows.length; i++) {
          if (endRe.test(lines[i])) break;
          const ws = between(rows[i], rc2, Infinity);
          if (ws.length) nw.push(txt(ws));
        }
        notes = clean(nw);
      }
    }
    return { dgCover, notes };
  }

  // ------------------------------------------------------------ assemble une fiche complète à partir des lignes lues
  function parseCard(rows) {
    const lines = rows.map(lineText), t = lines.join("\n");
    const card = parseHeader(rows, lines, t);
    Object.assign(card, parsePerfPower(lines, t));
    const g = parseGuns(rows, lines);
    card.guns = g.guns; card.gunAF = g.gunAF; card.gunTotal = g.gunTotal;
    if (g.gunAFalt) card.gunAFalt = g.gunAFalt;
    if (g.varGuns.length) card.varGuns = g.varGuns;
    if (g.gunTotalAlt && (g.varGuns.length || g.gunAFalt)) card.gunTotalAlt = g.gunTotalAlt;
    const nc = parseNotesAndCoverage(rows, lines, g.hdrIdx, g.hdrRow, g.tableRightEdge);
    if (nc.dgCover) card.dgCover = nc.dgCover;
    card.notes = nc.notes;
    return card;
  }

  window.FWD_ADC_READER = {
    rowsOfFile, between, txt, lineText, BANDS, DASH, NUM, CELL_SRC, num, sint, cell, field,
    parseHeader, parsePerfPower, parseGuns, parseNotesAndCoverage, parseCard
  };
})();
