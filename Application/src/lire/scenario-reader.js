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

  // ------------------------------------------------------------ mots d'une page, en lignes
  //  Deux familles de PDF de scénario : magazine « Six-Pack » (Air Power Publications, deux colonnes, PLUSIEURS
  //  scénarios par page, chaque ligne de texte ET du tableau d'avions pouvant appartenir à l'une ou l'autre colonne,
  //  entrelacées par hauteur) ; fiche de scénario seule (Jolly Rogers, Vicious Bees : une pleine largeur, un seul
  //  scénario par page, trouvé le 11/12/2026 en voulant relire Jolly Rogers.pdf — le tableau « Aircraft: » restait
  //  vide, sans erreur). Décidé pour TOUT LE FICHIER (jamais mélangé dans un même PDF), PAS page par page : une ligne
  //  de texte plein format peut très bien, par hasard, avoir des mots des deux côtés du milieu de la page (grille
  //  d'alignement du magazine, qui aligne les deux colonnes à la même hauteur), donc regarder une seule page ne suffit
  //  pas à coup sûr (trouvé le 11/12/2026 : certaines pages de « Six-Pack #5 Scenario Set 2/4.pdf » prises à tort pour
  //  une fiche seule, tableau d'avions mélangé). Repère fiable : l'en-tête du magazine (« Air Power Publications »,
  //  « Six-Pack #N … Set ») — cherché sur le texte de la page ENTIÈRE sans espaces (peu importe comment PDF.js l'a
  //  coupé en mots) plutôt que sur un seul morceau de texte, jamais présent sur une fiche seule.
  const isMagazine = squashed => /airpower|six-?pack/i.test(squashed);
  // colonne = moitié gauche / droite de la page (x du milieu du mot) ; dans chaque colonne (ou sur la pleine largeur),
  // les mots sont groupés en lignes par y (tolérance 3 pt) puis triés par x : reconstitue une ligne de tableau même
  // quand le flux du PDF ne donne pas ses cases dans l'ordre (trouvé le 12/12/2026 : « Hex Facing » puis, après tout
  // le texte d'arrière-plan du scénario suivant, « Alt. Speed Bank Pitch » de la MÊME ligne du tableau).
  function rowsOf(ws) {
    const rows = [];
    for (const w of ws) {
      const r = rows.find(r => Math.abs(r.cy - w.cy) < 3);
      if (r) { r.words.push(w); r.cy = (r.cy * r.n + w.cy) / (r.n + 1); r.n++; } else rows.push({ cy: w.cy, n: 1, words: [w] });
    }
    rows.sort((a, b) => b.cy - a.cy);
    return rows;
  }
  const lineOfRow = r => r.words.sort((a, b) => a.cx - b.cx).map(w => w.s).join(" ").replace(/\s+/g, " ").trim();
  function linesOfPage(page, tc, magazine) {
    const vp = page.getViewport({ scale: 1 });
    const words = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const x = it.transform[4], y = it.transform[5], w = it.width || 0;
      words.push({ s: it.str.trim(), cx: x + w / 2, cy: y });
    }
    const midX = vp.width / 2, topMargin = vp.height - 44;   // en-tête de page (« Air Power Publications »…) : tout en haut
    const visible = words.filter(w => w.cy < topMargin);
    const lines = [];
    if (magazine) {
      const cols = [[], []];
      for (const w of visible) cols[w.cx < midX ? 0 : 1].push(w);
      for (const colWords of cols) for (const r of rowsOf(colWords)) lines.push(lineOfRow(r));
    } else {
      for (const r of rowsOf(visible)) lines.push(lineOfRow(r));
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
    const pages = [];
    let magazine = false;
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      // disableCombineTextItems:true glue des mots de lignes DIFFÉRENTES dans une seule chaîne sur ce PDF (bogue
      // trouvé le 12/12/2026 : « SHD » (fin d'une ligne du tableau) collé à « Bf 109G-6 » (type de la ligne
      // SUIVANTE), sans espace) ; le découpage par défaut de PDF.js (false) n'a pas ce bogue et donne déjà des
      // morceaux correctement espacés.
      const tc = await page.getTextContent({ normalizeWhitespace: false, disableCombineTextItems: false });
      pages.push({ page, tc });
      if (isMagazine(tc.items.map(it => it.str || "").join("").replace(/\s+/g, ""))) magazine = true;
    }
    let lines = [];
    for (const { page, tc } of pages) lines = lines.concat(linesOfPage(page, tc, magazine));
    return lines.filter(s => !isJunk(s));
  }

  // ------------------------------------------------------------ une ligne du tableau « Aircraft: » → un avion
  //  « 4 x Ki.43IIb SR #1 SW 0.2 2.5 LV LVL » (N exemplaires, position donnée par une règle spéciale, pas un hex) ou
  //  « Bf 109G-6/U3* 1847 NW 2.0 5.5 LV LVL » (type, hex, cap, alt, vitesse, bank, pitch — même ordre qu'une ligne FW)
  //  « G3M m22 x 9 SR-2 W 18.6 3.5 LV LVL » (Vicious Bees.pdf, 11/12/2026) : compte APRÈS le type (pas avant), et
  //  séparateur « - » (pas « # ») pour la règle spéciale — gérés en plus du format Six-Pack d'origine.
  const FACING_RX = "NNW|NNE|SSW|SSE|NW|NE|SW|SE|N|S|E|W";
  const BANK_RX = "LV|LB|RB|IR|IV|IL";
  const PITCH_RX = "I?(?:LVL|SHC|STC|VTC|SHD|STD|VTD|LEVEL)";
  const SR_RX = "SR\\s*[#-]\\s*\\d+";
  // « SR #1 » ou « SR-2 » (Vicious Bees.pdf, séparateur « - », parfois espacé par le crénage : « SR - 2 ») → normalisé
  // sans les espaces superflus, séparateur gardé tel quel (le format « SR #N » reste celui déjà vérifié, 12/12/2026)
  const normSr = raw => { const m = /^SR\s*([#-])\s*(\d+)$/i.exec(raw.replace(/\s+/g, " ").trim()); return m ? (m[1] === "#" ? "SR #" + m[2] : "SR-" + m[2]) : raw.toUpperCase(); };
  const ROW_RX = new RegExp("^(?:(\\d+)\\s*x\\s+)?(.+?)\\s+(" + SR_RX + "|[\\d\\-]{4,9})\\s+(" + FACING_RX + ")\\s+" +
    "([\\d.]+)\\s+([\\d.]+)\\+?\\s+(" + BANK_RX + ")\\s+(" + PITCH_RX + ")\\s*$", "i");
  function aircraftRow(line) {
    const m = ROW_RX.exec((line || "").trim());
    if (!m) return null;
    let count = m[1] ? +m[1] : 1, type = m[2].replace(/\*\s*$/, "").trim();
    const star = /\*\s*$/.test(m[2]);
    const trail = !m[1] && /^(.+?)\s+x\s+(\d+)$/i.exec(type);
    if (trail) { type = trail[1].trim(); count = +trail[2]; }
    const sr = /^SR/i.test(m[3]) ? normSr(m[3]) : null;
    return { count, type, star, sr, hex: sr ? null : m[3], facing: m[4].toUpperCase(), alt: m[5], speed: m[6], bank: m[7].toUpperCase(), pitch: m[8].toUpperCase() };
  }

  // ------------------------------------------------------------ une ligne du tableau « Set Up: » → un avion
  //  Jolly Rogers.pdf (« Whistling Death », 11/12/2026, demande de l'utilisateur) : contrairement au tableau
  //  « Aircraft: » (Six-Pack / Vicious Bees : une ligne de position par groupe), ici « Aircraft: » ne donne qu'un
  //  résumé par camp (« Japanese = 9 x D3A2 Val ») et les vraies positions sont dans une section à part, « Set Up: »,
  //  une ligne PAR AVION (déjà nommé, pas besoin de numéroter) : « D3A2 m22 Val #1  reg  3425 SE 14.0 4.0 LV 0.0 LVL »
  //  (nom complet avec son numéro, qualité de pilote, hex, cap, altitude, vitesse, bank, accel, attitude).
  const SU_RX = /^Set\s*Up\s*:?\s*$/i;
  const SU_HEAD_RX = /^Pilot\s+Hex\s+Facing\b/i;
  const SETUP_TAIL_RX = new RegExp("(" + SR_RX + "|[\\d\\-]{4,9})\\s+(" + FACING_RX + ")\\s+([\\d.]+)\\s+([\\d.]+)\\+?\\s+(" +
    BANK_RX + ")\\s+([+-]?[\\d.]+)\\s+(" + PITCH_RX + ")\\s*$", "i");
  function setupRow(line) {
    const t = (line || "").trim(), numIdx = t.search(/#\s*\d+/);
    if (numIdx < 0) return null;
    const nameEnd = numIdx + /^#\s*\d+/.exec(t.slice(numIdx))[0].length;
    const name = t.slice(0, nameEnd).trim(), rest = t.slice(nameEnd).trim();
    const m = SETUP_TAIL_RX.exec(rest);
    if (!m) return null;
    const pilot = rest.slice(0, m.index).trim().toLowerCase();
    const sr = /^SR/i.test(m[1]) ? normSr(m[1]) : null;
    return { count: 1, name, type: name.replace(/\s*#\s*\d+\s*$/, "").trim(), pilot, sr, hex: sr ? null : m[1],
      facing: m[2].toUpperCase(), alt: m[3], speed: m[4], bank: m[5].toUpperCase(), accel: m[6], pitch: m[7].toUpperCase() };
  }

  // ------------------------------------------------------------ texte → scénarios (titre, fond, carte, avions, reste)
  //  un nouveau scénario commence à chaque ligne « Background: » (ou « Background (solitaire): »…) : sa ligne PRÉCÉDENTE
  //  est le titre (vérifié exact sur les 10 scénarios des 4 fichiers Six-Pack, 12/12/2026) ; au tout début du texte, un
  //  scénario sans titre (ni Background) commencé sur une page qu'on n'a pas : incomplete = true, à ignorer.
  const BG_RX = /^Background\s*(\([^)]*\))?\s*:\s*/i;
  const MAP_RX = /^Map\s*:\s*/i;
  const AC_RX = /^Aircraft\s*:\s*/i;
  // comparaison sans espaces (crénage de certaines polices : « Facin g », trouvé le 11/12/2026 sur Vicious Bees.pdf,
  // comme « NOTE s & VARIANT s » du lecteur de fiche ADC) : plus sûr que de les attendre collés par une regex normale
  const squash = s => s.replace(/\s+/g, "").toLowerCase();
  const AC_HEAD_RX = /^hexfacing(alt\.?speedbankpitch)?$/;
  // une ligne du tableau Aircraft:/Set Up: illisible (crénage qui colle un hex en deux morceaux, p. ex.) n'arrête plus
  // la lecture de TOUT le reste du tableau (trouvé le 11/12/2026 : une seule ligne illisible de Vicious Bees.pdf
  // perdait les 6 avions suivants) — gardée telle quelle en note, le tableau continue ; seule une ligne « Game
  // Length: »/« Special Rules: » (toujours après le tableau, dans les 3 mises en page vues) le termine pour de bon.
  const AC_END_RX = /^(Game\s*Length|Special\s*Rules)\s*:/i;
  function parseChunk(title, lines, incomplete) {
    const sc = { title: title || "(continued from an earlier page — not read)", incomplete: !!incomplete, background: [], map: "", notes: [], rows: [] };
    let mode = "background";
    for (let line of lines) {
      if (BG_RX.test(line)) { line = line.replace(BG_RX, ""); mode = "background"; }
      else if (MAP_RX.test(line)) { sc.map = line.replace(MAP_RX, "").trim(); mode = "notes"; continue; }
      else if (AC_RX.test(line)) { mode = "aircraft"; line = line.replace(AC_RX, "").trim(); if (!line) continue; }
      else if (SU_RX.test(line)) { mode = "setup"; continue; }
      if (mode === "aircraft" || mode === "setup") {
        if (mode === "aircraft" && AC_HEAD_RX.test(squash(line))) continue;
        if (mode === "setup" && SU_HEAD_RX.test(line)) continue;
        const r = mode === "aircraft" ? aircraftRow(line) : setupRow(line);
        if (r) { sc.rows.push(r); continue; }
        if (AC_END_RX.test(line)) mode = "notes";
        else { sc.notes.push(line); continue; }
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

  window.FWD_SCENARIO_READER = { linesOfFile, splitScenarios, aircraftRow, setupRow };
})();
