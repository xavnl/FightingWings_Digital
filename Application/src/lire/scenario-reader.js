// ================= Lecteur de scénario dans le navigateur (12/12/2026, demande de l'utilisateur) =================
//  Même principe que Warbirds Digital (src/lire/scenario-reader.js, PDF.js) : la page lit elle-même le PDF du scénario
//  choisi par le joueur (qui le possède) ; rien n'est envoyé ni gardé côté serveur ; les valeurs du scénario (positions,
//  avions) restent la propriété de leur auteur — la page construite ne les contient JAMAIS, seulement le code qui sait
//  les lire. Même raison pour les fiches ADC (une étape plus tard).
//  Mise en page « Six-Pack » (Air Power Publications, magazine deux colonnes, PLUSIEURS scénarios par page, un scénario
//  pouvant commencer ou finir sur une AUTRE page ou un AUTRE fichier du pack) : contrairement à un scénario Warbirds
//  (un bloc = tout un camp), ICI chaque ligne du texte ET du tableau d'avions peut appartenir à l'une ou l'autre des
//  deux colonnes, entrelacées PAR HAUTEUR sur la page : impossible de lire ligne à ligne, il faut reconstituer chaque
//  colonne mot par mot (position x, y de PDF.js). Vérifié le 12/12/2026 (prototype Python sur pdftotext -bbox) : les
//  10 scénarios de « Six-Pack #5 Scenario Set 1-4.pdf » et leurs tableaux d'avions se reconstituent correctement.
(function () {
  "use strict";

  // ------------------------------------------------------------ mots d'une page, en lignes, colonne par colonne
  //  colonne = moitié gauche / droite de la page (x du milieu du mot) ; dans chaque colonne, les mots sont groupés en
  //  lignes par y (tolérance 3 pt) puis triés par x : reconstitue une ligne de tableau même quand le flux du PDF ne
  //  donne pas ses cases dans l'ordre (trouvé le 12/12/2026 : « Hex Facing » puis, après tout le texte d'arrière-plan
  //  du scénario suivant, « Alt. Speed Bank Pitch » de la MÊME ligne du tableau).
  async function linesOfPage(page) {
    const vp = page.getViewport({ scale: 1 });
    // disableCombineTextItems:true glue des mots de lignes DIFFÉRENTES dans une seule chaîne sur ce PDF (bogue trouvé le
    // 12/12/2026 : « SHD » (fin d'une ligne du tableau) collé à « Bf 109G-6 » (type de la ligne SUIVANTE), sans espace) ;
    // le découpage par défaut de PDF.js (false) n'a pas ce bogue et donne déjà des morceaux correctement espacés.
    const tc = await page.getTextContent({ normalizeWhitespace: false, disableCombineTextItems: false });
    const words = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const x = it.transform[4], y = it.transform[5], w = it.width || 0;
      words.push({ s: it.str.trim(), cx: x + w / 2, cy: y });
    }
    const midX = vp.width / 2, topMargin = vp.height - 44;   // en-tête de page (« Air Power Publications »…) : tout en haut
    const cols = [[], []];
    for (const w of words) if (w.cy < topMargin) cols[w.cx < midX ? 0 : 1].push(w);
    const lines = [];
    for (const colWords of cols) {
      const rows = [];
      for (const w of colWords) {
        const r = rows.find(r => Math.abs(r.cy - w.cy) < 3);
        if (r) { r.words.push(w); r.cy = (r.cy * r.n + w.cy) / (r.n + 1); r.n++; } else rows.push({ cy: w.cy, n: 1, words: [w] });
      }
      rows.sort((a, b) => b.cy - a.cy);
      for (const r of rows) lines.push(r.words.sort((a, b) => a.cx - b.cx).map(w => w.s).join(" ").replace(/\s+/g, " ").trim());
    }
    return lines.filter(Boolean);
  }

  // en-têtes / pieds de page du magazine : à ignorer partout où ils apparaissent (haut de page, mais parfois coupés en
  // deux mots par la reconstitution de colonne puisqu'ils sont centrés sur toute la largeur de la page)
  const isJunk = s => /^Air Power$|^Publications$|^Air Power Publications$/i.test(s) || /^FW Six-Pack\s*#?\d*\s*Expansion Set$/i.test(s) ||
    /^Six-Pack\s*#?\d*\s*Scenario Set$/i.test(s) || /^\d{1,3}$/.test(s) || /^J\.?D\.?\s*Webster$/i.test(s);

  async function linesOfFile(bytes) {
    const pdfjs = window.pdfjsLib;
    if (!pdfjs) throw new Error("PDF reader not loaded");
    const doc = await pdfjs.getDocument({ data: bytes, disableFontFace: true, isEvalSupported: false }).promise;
    let lines = [];
    for (let p = 1; p <= doc.numPages; p++) lines = lines.concat(await linesOfPage(await doc.getPage(p)));
    return lines.filter(s => !isJunk(s));
  }

  // ------------------------------------------------------------ une ligne du tableau « Aircraft: » → un avion
  //  « 4 x Ki.43IIb SR #1 SW 0.2 2.5 LV LVL » (N exemplaires, position donnée par une règle spéciale, pas un hex) ou
  //  « Bf 109G-6/U3* 1847 NW 2.0 5.5 LV LVL » (type, hex, cap, alt, vitesse, bank, pitch — même ordre qu'une ligne FW)
  const FACING_RX = "NNW|NNE|SSW|SSE|NW|NE|SW|SE|N|S|E|W";
  const BANK_RX = "LV|LB|RB|IR|IV|IL";
  const PITCH_RX = "I?(?:LVL|SHC|STC|VTC|SHD|STD|VTD|LEVEL)";
  const ROW_RX = new RegExp("^(?:(\\d+)\\s*x\\s+)?(.+?)\\s+(SR\\s*#\\s*\\d+|[\\d\\-]{4,9})\\s+(" + FACING_RX + ")\\s+" +
    "([\\d.]+)\\s+([\\d.]+)\\+?\\s+(" + BANK_RX + ")\\s+(" + PITCH_RX + ")\\s*$", "i");
  function aircraftRow(line) {
    const m = ROW_RX.exec((line || "").trim());
    if (!m) return null;
    const count = m[1] ? +m[1] : 1, star = /\*\s*$/.test(m[2]);
    const type = m[2].replace(/\*\s*$/, "").trim();
    const sr = /^SR/i.test(m[3]) ? m[3].replace(/\s+/g, " ").toUpperCase() : null;
    return { count, type, star, sr, hex: sr ? null : m[3], facing: m[4].toUpperCase(), alt: m[5], speed: m[6], bank: m[7].toUpperCase(), pitch: m[8].toUpperCase() };
  }

  // ------------------------------------------------------------ texte → scénarios (titre, fond, carte, avions, reste)
  //  un nouveau scénario commence à chaque ligne « Background: » (ou « Background (solitaire): »…) : sa ligne PRÉCÉDENTE
  //  est le titre (vérifié exact sur les 10 scénarios des 4 fichiers Six-Pack, 12/12/2026) ; au tout début du texte, un
  //  scénario sans titre (ni Background) commencé sur une page qu'on n'a pas : incomplete = true, à ignorer.
  const BG_RX = /^Background\s*(\([^)]*\))?\s*:\s*/i;
  const MAP_RX = /^Map\s*:\s*/i;
  const AC_RX = /^Aircraft\s*:\s*/i;
  const AC_HEAD_RX = /^Hex\s+Facing(\s+Alt\.?\s+Speed\s+Bank\s+Pitch)?\s*$/i;
  function parseChunk(title, lines, incomplete) {
    const sc = { title: title || "(continued from an earlier page — not read)", incomplete: !!incomplete, background: [], map: "", notes: [], rows: [] };
    let mode = "background";
    for (let line of lines) {
      if (BG_RX.test(line)) { line = line.replace(BG_RX, ""); mode = "background"; }
      else if (MAP_RX.test(line)) { sc.map = line.replace(MAP_RX, "").trim(); mode = "notes"; continue; }
      else if (AC_RX.test(line)) { mode = "aircraft"; line = line.replace(AC_RX, "").trim(); if (!line) continue; }
      if (mode === "aircraft") {
        if (AC_HEAD_RX.test(line)) continue;
        const r = aircraftRow(line);
        if (r) { sc.rows.push(r); continue; }
        mode = "notes";   // la table est finie (Game Length, Special Rules…) : la suite va dans les notes
      }
      if (mode === "background") { sc.background.push(line); continue; }
      sc.notes.push(line);
    }
    sc.background = sc.background.join(" ").replace(/\s+/g, " ").trim();
    sc.notes = sc.notes.filter(Boolean).join("\n");
    return sc;
  }
  function splitScenarios(lines) {
    const titleAt = [];
    for (let i = 1; i < lines.length; i++) if (BG_RX.test(lines[i])) titleAt.push(i - 1);
    const scenarios = [];
    const leadEnd = titleAt.length ? titleAt[0] : lines.length;
    if (leadEnd > 0) scenarios.push(parseChunk(null, lines.slice(0, leadEnd), true));
    for (let k = 0; k < titleAt.length; k++) {
      const start = titleAt[k], end = k + 1 < titleAt.length ? titleAt[k + 1] : lines.length;
      scenarios.push(parseChunk(lines[start], lines.slice(start + 1, end), false));
    }
    return scenarios;
  }

  window.FWD_SCENARIO_READER = { linesOfFile, splitScenarios, aircraftRow };
})();
