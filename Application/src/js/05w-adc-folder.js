  // ================= Onglet Scenario : « Select ADC folder » (11/12/2026, demande de l'utilisateur) =================
  //  Même principe que le lecteur de fiche ADC (05v) et le lecteur de scénario (05u) : la page lit elle-même les PDF du
  //  dossier choisi par le joueur (webkitdirectory : tout le dossier et ses sous-dossiers, comme ADC\<pays>\*.pdf), rien
  //  n'est envoyé ni gardé côté serveur ; les fiches restent la propriété de leur auteur. Les cartes lues ne rejoignent
  //  PAS tout de suite la partie (state.adcLib) : seules celles effectivement reconnues pour un avion créé depuis un
  //  scénario (par nom, comme le camp Blue/Red) y entrent, avec le pion Vassal / la Minibox déjà dans la page si un nom
  //  correspond (counterFor, 02b-adc.js) — aucune Minibox n'est fabriquée à la volée : seul tools/extract_boxes.py (hors
  //  du navigateur, avec poppler) sait le faire depuis les 3 vues d'une fiche.
  let adcFolderCards = [];
  // message de lecture : onglet Scenario et panneau « What to do now » (dont le bouton ouvre aussi le choix du dossier, 23/12/2026)
  let adcFolderNote = "";
  const adcFolderSay = (txt, more) => { adcFolderNote = txt; $("scAdcMsg").textContent = txt + (more || ""); renderWtd(); };
  async function adcFolderReadFiles(files) {
    const pdfs = Array.from(files).filter(f => /\.pdf$/i.test(f.name));
    adcFolderSay("Reading the folder…");
    adcFolderCards = [];
    const bad = []; let rc = 0;
    for (const [i, f] of pdfs.entries()) {
      adcFolderSay("Reading the folder… " + (i + 1) + " / " + pdfs.length);
      try {
        const rows = await window.FWD_ADC_READER.rowsOfFile(new Uint8Array(await f.arrayBuffer()));
        const card = window.FWD_ADC_READER.parseCard(rows);
        // fiche scannée dont le texte est absent ou troué (23/12/2026) : écartée, un avion volerait avec des valeurs manquantes
        if (!card.name || Object.keys(card.perf || {}).length < 4) throw new Error("incomplete");
        card.file = f.webkitRelativePath || f.name; adcPdfKeep(f);
        adcFolderCards.push(card); rc += rcFill(card);
      } catch (e) { bad.push(f.name); }
    }
    // avions déjà en jeu sans fiche (partie reçue ou créée sans les PDF) : la fiche de leur type, par nom
    const got = state.planes.filter(p => !adcOf(p)).filter(p => {
      const id = adcFolderCommit(p.name); if (!id) return false;
      p.adc = id; const k = !p.ctr && counterFor(adcById(id)); if (k) p.ctr = k;
      return true;
    });
    if (got.length) refreshAdcOptions(); refresh();   // liens vers les PDF (onglet ADC)
    adcFolderSay(adcFolderCards.length + " data card(s) read" +
      (bad.length ? " (" + bad.length + " file(s) skipped, scanned image or incomplete text: " + bad.slice(0, 5).join(", ") + (bad.length > 5 ? "…" : "") + ")" : "") + " from " + pdfs.length + " PDF(s) in the folder. " +
      (got.length ? got.length + " aircraft in play got their data card (matched by name: check them in the Aircraft tab). " : "") + (rc ? "Rechargeable guns added to the cards already in this game. " : ""), "Create aircraft below: a matching type gets its data card automatically.");
  }
  // avion → fiche, par nom (même principe que counterFor : la désignation de la fiche, sans son constructeur ni son
  // surnom — shortName, 02b-adc.js — doit être le DÉBUT du nom/type de l'avion, code d'opérateur en tête ignoré comme
  // pour le camp — 05u scPdfNation). Une abréviation de scénario trop différente du nom de la fiche (« PAF Temp. II »
  // contre une fiche « Tempest Mk.II ») n'est pas reconnue : cas rare laissé de côté, fiche à assigner à la main.
  function adcBestMatch(name, list) {
    const noOp = s => String(s || "").replace(/^[A-Z]{2,4}\s+(?=[A-Za-z])/, ""), n = normName(noOp(name));
    let best = null, bestLen = -1;
    list.forEach(card => {
      const m = normName(noOp(shortName(card)));   // « RAAF Spitfire Mk.VC / Trop. » : code d'opérateur ignoré aussi sur la fiche
      if (m && n.startsWith(m) && m.length > bestLen) { best = card; bestLen = m.length; }
    });
    return best;
  }
  // ADC_LIB avant state.adcLib : à égalité (même désignation), la fiche permanente de la page (pion / Minibox déjà
  // faits) l'emporte sur une fiche lue en PDF (par le dossier ou par l'onglet ADC) qui ferait doublon.
  const adcKnownList = () => ADC_LIB.concat(adcLibOf());
  // aperçu (scPdfLineFor, sans rien changer à la partie) : une fiche DÉJÀ CONNUE (ADC_LIB, state.adcLib) d'abord — garde
  // son pion / sa Minibox déjà faits, qu'une fiche fraîchement lue du dossier n'a jamais — sinon une du dossier, si lu.
  function adcFolderPreview(name) {
    return adcBestMatch(name, adcKnownList()) || adcBestMatch(name, adcFolderCards);
  }
  // pour de bon (création des avions, scPdfApply) : renvoie l'id à assigner ; une fiche du dossier ne rejoint la partie
  // (state.adcLib) que si elle sert vraiment (aucune fiche déjà connue ne correspond), et une seule fois (même fichier lu).
  function adcFolderCommit(name) {
    const known = adcBestMatch(name, adcKnownList());
    if (known) return known.id;
    const fresh = adcBestMatch(name, adcFolderCards);
    if (!fresh) return null;
    const existing = (state.adcLib || []).find(a => a.pdf && a.file === fresh.file);
    if (existing) return existing.id;
    const id = adcPdfSlug(fresh.file, fresh.name);
    state.adcLib = (state.adcLib || []).concat([Object.assign({}, fresh, { id, pdf: true })]);
    return id;
  }
  $("scAdcBtn").addEventListener("click", () => $("scAdcFolder").click());
  $("scAdcFolder").addEventListener("change", () => {
    const files = Array.from($("scAdcFolder").files || []); $("scAdcFolder").value = "";
    if (files.length) adcFolderReadFiles(files);
  });
