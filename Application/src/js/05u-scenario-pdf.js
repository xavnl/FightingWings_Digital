  // ================= Onglet Scenario : « Open scenario (PDF) » (12/12/2026, demande de l'utilisateur) =================
  //  Même principe que Warbirds Digital : la page lit elle-même le PDF du scénario (src/lire/scenario-reader.js, PDF.js),
  //  rien n'est envoyé ni gardé côté serveur, le scénario reste la propriété de son auteur — AUCUNE valeur de scénario
  //  n'est plus écrite en dur dans la page construite (c'était le cas de scenarios/*/*.json, lu par build.py : lot encore
  //  présent pour Jolly Rogers / Vicious Bees, à retirer dans un lot séparé si l'utilisateur le demande).
  //  Plusieurs fichiers choisis à la fois (un scénario peut commencer ou finir sur une AUTRE page du pack, ex. « Six-Pack
  //  #5 Scenario Set » : « Round and Round » commence en page 3, finit en page 4) : on concatène leurs lignes dans
  //  l'ordre des fichiers avant de découper en scénarios. Position « SR #N » (donnée par une règle spéciale du scénario,
  //  pas un hex) : avion créé au centre de la carte, avec une note dessus (p.notes) — pas de position devinée.
  //  Camp (Blue / Red) deviné par NATION du premier mot du type (constructeur) : tous les blocs d'avions de la MÊME
  //  nation que le premier avion du tableau = Blue (repère interne seulement, sans rapport avec Allié/Axe), les autres
  //  = Red ; à vérifier (bouton Side de l'onglet Aircraft, un avion à la fois) — LA PAGE NE DEVINE RIEN D'AUTRE : qualité
  //  de pilote, formation, emport… restent à régler soi-même dans l'onglet Aircraft, après lecture des Special Rules.
  let scPdfScenarios = [], scPdfCur = null;
  const SCPDF_NATION = [
    [/^(Bf|Fw|Me|Ju|Do|He)\b/i, "DE"], [/^(Ki\.?\s*\d|A6M|G3M|G4M|D3A|B5N|B6N|N1K|J2M|H6K|H8K|Mxy|P1Y)/i, "JP"],
    [/^(Lav\.?|La-?\d|Lagg|Yak|Il-?2|Tu-?2|Tupolev|Pe-?2|MiG|Po-?2)/i, "SU"],
    [/^(MC\.?\s*\d|G\.?\s*50|CR-?42|Re\.?\s*2001|SM\.?\d)/i, "IT"],
    [/^(Hurricane|Spitfire|Tempest|Temp\.|Typhoon|Mosquito|Wellington|Beaufort|Blenheim|Hampden|Hudson|Gladiator|Defiant|Swordfish|Lysander|Whirlwind)/i, "UK"],
    [/^(F4U|F6F|F4F|F8F|F2A|F7F|P-?38|P-?39|P-?40|P-?47|P-?51|B-?17|B-?24|B-?25|B-?26|SBD|TBF|PBY)/i, "US"]
  ];
  function scPdfNation(type) {
    const t = (type || "").replace(/^[A-Z]{2,4}\s+(?=[A-Za-z])/, "");   // « PAF Temp. II » : code d'opérateur à part, pas un constructeur
    for (const [rx, nat] of SCPDF_NATION) if (rx.test(t)) return nat;
    return null;
  }
  // camp = même « clé de camp » que le 1er groupe → Blue, sinon Red. Clé = code d'opérateur en tête du type (« PAF »,
  // « IAF »…) s'il y en a — l'AVION peut être le MÊME des deux côtés (« Battle Over Kashmir » : Temp. II des deux
  // camps, seul « PAF » / « IAF » les distingue) — sinon la nation du constructeur, sinon le type lui-même.
  function scPdfFactionKey(type) {
    const m = /^([A-Z]{2,4})\s+(?=[A-Za-z])/.exec(type || "");
    return (m && m[1]) || scPdfNation(type) || type;
  }
  // groupe les lignes contiguës de même type exact (étoile incluse) ; camp = Blue si même camp que le 1er groupe, sinon Red
  function scPdfGuessSides(rows) {
    const groups = []; let g = null;
    rows.forEach(r => { const key = r.type + (r.star ? "*" : ""); if (!g || g.key !== key) { g = { key, type: r.type, rows: [] }; groups.push(g); } g.rows.push(r); });
    const firstKey = groups.length ? scPdfFactionKey(groups[0].type) : null;
    groups.forEach(g => { g.side = scPdfFactionKey(g.type) === firstKey ? "blue" : "red"; g.rows.forEach(r => r.side = g.side); });
    return rows;
  }
  function scPdfLineFor(row, num) {
    // tableau « Set Up: » (Jolly Rogers.pdf, 11/12/2026) : chaque avion a déjà son propre nom et sa qualité de
    // pilote (row.name/row.pilot, scenario-reader.js setupRow) — pas besoin de numéroter, et l'accel (row.accel,
    // colonne « Accel » du tableau) rejoint le format FW normal (hex, cap, alt, vitesse, bank, accel, attitude).
    const name = row.name || (row.type + " #" + num), hex = row.sr ? hexName(Math.floor(COLS / 2), Math.floor(ROWS / 2)) : row.hex.replace(/\s+/g, "");
    const fields = [name, hex, row.facing, row.alt, row.speed, row.bank];
    if (row.accel !== undefined) fields.push(row.accel);
    fields.push(row.pitch);
    // fiche ADC (05w, 11/12/2026) : juste un commentaire ici, l'avion la reçoit pour de bon à la création (scPdfApply) —
    // même recherche par nom dans les deux cas (fiche déjà connue d'abord, sinon celle du dossier sélectionné si lu).
    const adcCard = adcFolderPreview(row.type);
    return { name, side: row.side, sr: row.sr, pilot: row.pilot, adcCard, line: fields.join(", ") };
  }
  function scPdfRows(sc) {
    scPdfGuessSides(sc.rows);
    const flat = [], perType = {};
    sc.rows.forEach(r => { for (let i = 0; i < r.count; i++) { perType[r.type] = (perType[r.type] || 0) + 1; flat.push(scPdfLineFor(r, perType[r.type])); } });
    return flat;
  }
  function scPdfRender() {
    const sc = scPdfScenarios[+$("scPdfSel").value];
    scPdfCur = sc || null;
    if (!sc) { $("scPdfBody").hidden = true; return; }
    $("scPdfBody").hidden = false;
    $("scPdfBack").textContent = sc.background || "(no background text read)";
    $("scPdfMap").textContent = sc.map ? "Map: " + sc.map : "";
    $("scPdfNotes").textContent = sc.notes || "";
    const flat = sc.incomplete ? [] : scPdfRows(sc);
    const bySide = { blue: [], red: [] };
    flat.forEach(f => bySide[f.side].push(f));
    // qualité de pilote (f.pilot, tableau « Set Up: », 11/12/2026) : donnée aussi fiable que la position, mais pas
    // réglée toute seule (comme tout le reste) — juste un commentaire, à reporter à la main dans l'onglet Aircraft.
    $("scPdfLines").value = ["blue", "red"].filter(s => bySide[s].length).map(s =>
      "# " + s + "\n" + bySide[s].map(f => f.line + (f.sr ? "   # position per special rule " + f.sr + " — move by hand" : "") +
        (f.pilot ? "   # pilot quality: " + f.pilot : "") +
        (f.adcCard ? "   # data card: " + f.adcCard.name : "")).join("\n")).join("\n\n");
    $("scPdfApplyMsg").textContent = sc.incomplete ? "This scenario's title and background are on a page not given (open the PDF that comes before this one too)." : "";
  }
  let scPdfBlobUrl = null;
  async function scPdfReadFiles(files) {
    $("scPdfMsg").textContent = "Reading…";
    try {
      let lines = [];
      for (const f of files) lines = lines.concat(await window.FWD_SCENARIO_READER.linesOfFile(new Uint8Array(await f.arrayBuffer())));
      scPdfScenarios = window.FWD_SCENARIO_READER.splitScenarios(lines);
      const sel = $("scPdfSel");
      sel.innerHTML = scPdfScenarios.map((sc, i) => '<option value="' + i + '">' + esc(sc.title) + (sc.incomplete ? " (incomplete)" : "") + "</option>").join("");
      $("scPdfMsg").textContent = scPdfScenarios.length + " scenario(s) found in " + files.length + " file(s).";
      sel.selectedIndex = scPdfScenarios.findIndex(sc => !sc.incomplete); if (sel.selectedIndex < 0) sel.selectedIndex = 0;
      $("scPdfSelWrap").hidden = false;
      if (scPdfBlobUrl) URL.revokeObjectURL(scPdfBlobUrl);   // le PDF lui-même (même s'il tient en plusieurs fichiers, le 1er) : pour le relire pendant la mise en place
      // type forcé à "application/pdf" (celui du fichier, selon l'association Windows, peut être vide ou faux : le
      // navigateur enregistrerait alors le fichier au lieu de l'afficher dans son propre lecteur, dans le nouvel onglet)
      scPdfBlobUrl = URL.createObjectURL(new Blob([await files[0].arrayBuffer()], { type: "application/pdf" }));
      const open = $("scPdfOpen"); open.href = scPdfBlobUrl; open.hidden = false;
      scPdfRender();
    } catch (e) { $("scPdfMsg").textContent = "Could not read: " + (e && e.message ? e.message : e); }
  }
  $("scPdfBtn").addEventListener("click", () => $("scPdfFile").click());
  $("scPdfFile").addEventListener("change", () => { const files = Array.from($("scPdfFile").files || []); $("scPdfFile").value = ""; if (files.length) scPdfReadFiles(files); });
  $("scPdfSel").addEventListener("change", scPdfRender);
  $("scPdfApply").addEventListener("click", () => {
    if (!scPdfCur) return;
    if ($("scPdfClear").checked) while (state.planes.length) { destroyPlane(state.planes[0]); state.planes.shift(); }
    const taken = new Set(state.planes.map(q => callsign(q).toLowerCase())), rows = $("scPdfLines").value.split(/\n/);
    let side = "blue", made = 0, withAdc = 0; const errs = [];
    for (const raw of rows) {
      const trimmed = raw.trim();
      const mk = /^#\s*(blue|red)\s*$/i.exec(trimmed); if (mk) { side = mk[1].toLowerCase(); continue; }
      // un « #1 » fait partie du NOM de l'avion (« Tempest Mk.V #1 ») : ne retirer qu'un commentaire séparé par
      // plusieurs espaces, celui ajouté par scPdfRender pour une position « SR #N » (position per special rule…).
      const row = trimmed.replace(/\s{3,}#.*$/, "").trim();
      if (!row) continue;
      const r = parseLine(row);
      if (r.err) { errs.push(row + ": " + r.err); continue; }
      let name = r.id, n = 1; while (taken.has(name.toLowerCase())) name = r.id + " (" + (++n) + ")";
      taken.add(name.toLowerCase());
      const sr = /special rule\s+(.+?)\s+—/i.exec(raw);
      // fiche ADC (05w) : par nom, comme à l'aperçu (scPdfLineFor) — null si rien ne correspond, l'avion reste alors
      // sans fiche comme avant (pion / Minibox à choisir à la main).
      const adc = adcFolderCommit(r.id); if (adc) withAdc++;
      const p = cleanGame({ planes: [Object.assign({ id: "p" + Date.now() + "_" + made, name, adc, side,
        notes: sr ? "Position set by special rule " + sr[1] + " — move by hand (scenario PDF)." : "" }, r.data)], adcLib: state.adcLib }).planes[0];
      state.planes.push(p); buildPlane(p); made++;
    }
    $("scPdfApplyMsg").textContent = (made ? made + " aircraft created. " : "") + (errs.length ? errs.join(" · ") : "") +
      " Check each aircraft's Side" + (withAdc ? " and data card (" + withAdc + " matched by name)" : "") +
      ", and set pilot quality / loads / formation per the Special Rules above.";
    if (made) select(state.planes[state.planes.length - 1]);
  });
