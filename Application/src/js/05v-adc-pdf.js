  // ================= Onglet ADC : « Read a data card (PDF) » (11/12/2026, demande de l'utilisateur) =================
  //  Même principe que le lecteur de scénario (05u) et Warbirds Digital : la page lit elle-même le PDF d'une fiche ADC
  //  (src/lire/adc-reader.js, PDF.js), rien n'est envoyé ni gardé côté serveur ; la fiche reste la propriété de son
  //  auteur — AUCUNE valeur de fiche n'est rebakée dans la page construite. La fiche lue est gardée dans la partie
  //  (state.adcLib, 03-partie.js cleanGame/gameData) : décision de l'utilisateur, pour ne pas la relire à chaque fois.
  let adcPdfCard = null, adcPdfBlobUrl = null;
  // identifiant : même règle que tools/extract_adc.py — à PARTIR DU NOM DU FICHIER (sans dossier ni extension), PAS du
  // nom imprimé sur la fiche (card.name), qui diffère souvent de celui-ci (surnom entre guillemets, « / », abréviation
  // du constructeur : « BF 109G-6U3.pdf » lu donne card.name = « Bf 109G-6/U3 "Gustav" », slug différent du fichier).
  // En gardant la même règle que le script Python, une fiche lue ici pour un avion déjà extrait par moi reçoit le MÊME
  // identifiant, et retrouve donc directement sa Minibox déjà faite (build/boxes/<id>.json) sans qu'elle soit refaite.
  function adcPdfSlug(fileName, cardName) {
    const stem = String(fileName || "").split(/[\\/]/).pop().replace(/\.[^.]+$/, "");
    const base = (stem || String(cardName || "aircraft")).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "aircraft";
    let id = base, n = 1;
    while (ADC_BY_ID[id] || (state.adcLib || []).some(a => a.id === id)) id = base + "-" + (++n);
    return id;
  }
  function adcPdfPreview(card) {
    const bits = [esc(card.name), esc(card.country), esc(card.type)].filter(Boolean).join(" · ");
    const g = (card.guns || []).map(g => g.id).join(", ") || "(none read)";
    const warn = !card.perf || Object.keys(card.perf).length < 4 ? " ⚠ performance chart looks incomplete — check the PDF." : "";
    return "<b>" + bits + "</b><br>Guns: " + g + (card.dgCover ? " · has defensive gun coverage" : "") + warn;
  }
  function adcPdfRender() {
    const box = $("adcPdfBody");
    if (!adcPdfCard) { box.hidden = true; return; }
    box.hidden = false;
    $("adcPdfPreview").innerHTML = adcPdfPreview(adcPdfCard);
    $("adcPdfWho").textContent = callsign(selected);
  }
  async function adcPdfReadFile(file) {
    $("adcPdfMsg").textContent = "Reading…";
    $("adcPdfApplyMsg").textContent = "";
    try {
      const rows = await window.FWD_ADC_READER.rowsOfFile(new Uint8Array(await file.arrayBuffer()));
      adcPdfCard = window.FWD_ADC_READER.parseCard(rows);
      adcPdfCard.file = file.name; adcPdfKeep(file); const rc = rcFill(adcPdfCard); if (rc) refresh(); else renderAdc();
      $("adcPdfMsg").textContent = "Read " + file.name + "." + (rc ? " Rechargeable and variant guns added to the same card already in this game." : "");
      if (adcPdfBlobUrl) URL.revokeObjectURL(adcPdfBlobUrl);
      // type forcé à "application/pdf" (celui du fichier, selon l'association Windows, peut être vide ou faux : le
      // navigateur enregistrerait alors le fichier au lieu de l'afficher dans son propre lecteur, dans le nouvel onglet)
      adcPdfBlobUrl = URL.createObjectURL(new Blob([await file.arrayBuffer()], { type: "application/pdf" }));
      const open = $("adcPdfOpen"); open.href = adcPdfBlobUrl; open.hidden = false;
      adcPdfRender();
    } catch (e) { adcPdfCard = null; $("adcPdfMsg").textContent = "Could not read: " + (e && e.message ? e.message : e); adcPdfRender(); }
  }
  $("adcPdfBtn").addEventListener("click", () => $("adcPdfFile").click());
  $("adcPdfFile").addEventListener("change", () => {
    const f = ($("adcPdfFile").files || [])[0]; $("adcPdfFile").value = "";
    if (f) adcPdfReadFile(f);
  });
  $("adcPdfApply").addEventListener("click", () => {
    if (!adcPdfCard) return;
    const card = Object.assign({}, adcPdfCard, { id: adcPdfSlug(adcPdfCard.file, adcPdfCard.name), pdf: true });
    state.adcLib = (state.adcLib || []).concat([card]);
    if ($("adcPdfAssign").checked) { selected.adc = card.id; const k = counterFor(card); if (k) selected.ctr = k; }
    refreshAdcOptions();
    $("adcPdfApplyMsg").textContent = '"' + card.name + '" added to this game’s data cards' + ($("adcPdfAssign").checked ? " and assigned to " + callsign(selected) + "." : ".");
    adcPdfCard = null; adcPdfRender();
    refresh();
  });
