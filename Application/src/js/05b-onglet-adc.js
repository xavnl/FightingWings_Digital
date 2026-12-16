  // ================= Onglet ADC : fiche de l'avion sélectionné (2.4), bande et colonne de vitesse actuelles surlignées =================
  const cellTxt = x => !x ? "–" : x.emer === undefined && x.bst === undefined && (x.v === null || x.v === undefined) ? (x.alt !== undefined ? "(" + x.alt + ")" : (x.txt || "–"))
    : x.v === null ? "–" + (x.emer !== undefined ? " / " + fmt1(x.emer) : "") + (x.bst !== undefined ? " (" + fmt1(x.bst) + ")" : "")
    : (Number.isInteger(x.v) && x.v >= 100 ? x.v.toLocaleString("en") : fmt1(x.v).replace(/\.0$/, x.v < 20 ? ".0" : "")) + (x.alt !== undefined ? " (" + fmt1(x.alt) + ")" : "") + (x.emer !== undefined ? " / " + fmt1(x.emer) : "") + (x.bst !== undefined ? " (" + fmt1(x.bst) + ")" : "");
  // colonne du tableau Power vs Speed pour une vitesse (« 1.0 - 4.5 », « 5.0 - 7.5 », …, « 10.0 + »)
  function powerCol(a, speed) {
    const i = a.powerCols.findIndex(t => { const m = /([\d.]+)\s*(?:-\s*([\d.]+)|\+)/.exec(t); return m && speed >= +m[1] - 1e-9 && (!m[2] || speed <= +m[2] + 1e-9); });
    return i >= 0 ? i : speed < 1 ? 0 : -1;
  }
  // lien vers le PDF d'une fiche (15/12/2026) : 1. PDF choisi par le joueur depuis l'ouverture de la page ; 2. dossier de partage
  // (TWD_ADC_FILES, la liste des PDF joints, écrite par tools/share.py) ; 3. page ouverte depuis le dossier du projet. Sinon "" (pas de lien mort).
  const adcPdfKey = f => String(f || "").split(/[\\/]/).pop().toLowerCase();
  const adcPdfSeen = new Map();   // nom du fichier → { file, url }
  function adcPdfKeep(file) {
    const k = adcPdfKey(file.name), old = adcPdfSeen.get(k);
    if (old && old.url) URL.revokeObjectURL(old.url);
    adcPdfSeen.set(k, { file, url: "" });
  }
  function adcPdfUrl(a) {
    const k = adcPdfKey(a.file), s = adcPdfSeen.get(k), path = f => f.split("/").map(encodeURIComponent).join("/");
    if (!k) return "";
    if (s) return s.url || (s.url = URL.createObjectURL(new Blob([s.file], { type: "application/pdf" })));
    if (window.TWD_ADC_ROOT) { const f = (window.TWD_ADC_FILES || []).find(x => adcPdfKey(x) === k); return f ? window.TWD_ADC_ROOT + path(f) : ""; }
    const seg = String(a.file).split(/[\\/]/);
    return seg.length > 1 && location.protocol === "file:" && /\/Application\/build\/dist\//.test(location.pathname)
      ? "../../../Documents%20originaux/ADC/" + path(seg.slice(-2).join("/")) : "";
  }
  //  armes rechargeables (soulignées) d'une fiche relue, reportées sur la même fiche déjà dans la partie
  function rcFill(card) {
    let n = 0;
    adcLibOf().filter(a => a.name === card.name && adcPdfKey(a.file) === adcPdfKey(card.file)).forEach(a => (a.guns || []).forEach(g => {
      const c = (card.guns || []).find(x => x.id === g.id); if (c && c.rc !== undefined && g.rc === undefined) { g.rc = c.rc; n++; }
    }));
    //  armes de variante et facteurs lus depuis le lot 43, ajoutés à la fiche déjà dans la partie
    adcLibOf().filter(a => a.name === card.name && adcPdfKey(a.file) === adcPdfKey(card.file)).forEach(a => { if (card.varGuns && !a.varGuns) { a.varGuns = clone(card.varGuns); a.gunTotalAlt = card.gunTotalAlt; n++; } if (card.gunAF && !Object.keys(a.gunAF || {}).length && Object.keys(card.gunAF).length) { a.gunAF = card.gunAF; a.gunTotal = card.gunTotal; n++; } });
    if (n) ARM = new WeakMap();
    return n;
  }
  $("adcBody").addEventListener("change", e => {
    const k = e.target.dataset && e.target.dataset.rc, g = k && ((adcOf(selected) || {}).guns || []).find(x => x.id === k); if (!g) return;
    g.rc = e.target.checked; const b = adcById(selected.adc); b.guns.concat(b.varGuns || []).forEach(x => { if (x.id === k && x.weapon === g.weapon) x.rc = g.rc; }); ARM = new WeakMap(); refresh();
  });
  const signedInt = v => (v > 0 ? "+" : "") + v;
  function renderAdc() {
    const p = selected, a = adcOf(p), box = $("adcBody");
    $("adcWho").textContent = callsign(p);
    if (!a) { box.innerHTML = '<p class="note">No data card for this aircraft: choose one in the Aircraft tab. Data cards are read from the ADC folder (python tools/extract_adc.py).</p>'; return; }
    const band = bandOf(p.alt), col = powerCol(a, p.speed), pdfUrl = adcPdfUrl(a);
    const kv = (k, v, t) => '<div' + (t ? ' title="' + esc(t) + '"' : "") + "><dt>" + k + "</dt><dd>" + v + "</dd></div>";
    const td = a.turnDecel || {};
    const perfRows = BANDS.slice().reverse().map(([b]) => {
      const r = a.perf[b] || {};
      return '<tr class="' + (b === band ? "cur" : "") + '"><td>' + b + "</td>" + ["min", "max", "dive", "TT", "HT", "BT", "ET"].map(k => "<td>" + cellTxt(r[k]) + "</td>").join("") +
        "<td>" + esc(r.roc || "–") + "</td></tr>";
    }).join("");
    const pwrRows = BANDS.slice().reverse().filter(([b]) => a.power[b]).map(([b]) =>
      '<tr class="' + (b === band ? "cur" : "") + '"><td>' + b + "</td>" + a.powerCols.map((c, i) => '<td class="' + (i === col ? "cur" : "") + '">' + cellTxt(a.power[b][i]) + "</td>").join("") + "</tr>").join("");
    const fpRow = (lab, L) => "<tr><td>" + lab + "</td>" + a.powerCols.map((c, i) => '<td class="' + (i === col ? "cur" : "") + '">' + (L[i] === undefined ? "–" : L[i]) + "</td>").join("") + "</tr>";
    const gIds = a.guns.map(g => g.id), ranges = [0, 1, 2, 3, 4, 5, 6, 7];
    const afRows = ranges.map(r => "<tr><td>" + r + "</td>" + gIds.map(g => "<td>" + ((a.gunAF[g] || [])[r] == null ? "–" : (a.gunAF[g] || [])[r]) + "</td>").join("") +
      "<td><b>" + (a.gunTotal[r] == null ? "–" : a.gunTotal[r]) + "</b></td></tr>").join("");
    box.innerHTML =
      '<section><h2>' + esc(a.name) + ' <small>' + esc(a.country) + " · " + esc(a.entry) + " · " + esc(a.edition) + "</small></h2>" +
      '<dl class="adc"><dt>Type</dt><dd>' + esc(a.type) + "</dd><dt>Engine</dt><dd>" + esc(a.engine) + "</dd><dt>Power</dt><dd>" + esc(a.enginePower || "") +
      "</dd><dt>Crew</dt><dd>" + esc(a.crew) + "</dd><dt>Max speed</dt><dd>" + esc(a.maxSpeed) + "</dd><dt>Max ceiling</dt><dd>" + esc(a.ceiling) + "</dd></dl>" +
      '<p class="note" style="margin-top:8px">' + (pdfUrl ? '<a id="adcCardPdf" href="' + esc(pdfUrl) + '" target="_blank" rel="noopener">Open the data card (PDF)</a> — the page reads the card; check it in case of doubt.'
        : "Read from " + esc(adcPdfKey(a.file) ? String(a.file).split(/[\\/]/).pop() : "a PDF") + " — check it in case of doubt. To open the PDF from here, choose it again above (Read a data card) or with Select ADC folder (Scenario tab).") + "</p>" + "</section>" +
      '<section><h2>Combat data</h2><dl class="kv">' +
      kv("Class", esc(a.cls), "Agility class (3.1.1): H, M, L or F") + kv("Defense factor", a.def + ' <small>size ' + signedInt(a.size) + "</small>") +
      kv("Damage factor", a.dmg ? a.dmg[0] + " / " + a.dmg[1] : "–", "More hits than the first number: severely damaged; more than the second: destroyed (7.4)") +
      kv("Victory points", esc(a.vp)) +
      kv("Protection", "C " + signedInt(a.prot.cockpit) + " · F " + signedInt(a.prot.fuel) + " · E " + signedInt(a.prot.engine), "Added to critical hit effect rolls in the area (8.2)") +
      kv("Climb decel / dive accel", fmt1(a.climbDecel) + (a.climbDecelB != null ? " (" + fmt1(a.climbDecelB) + ")" : "") + " / " + fmt1(a.diveAccel) + (a.diveAccelB != null ? " (" + fmt1(a.diveAccelB) + ")" : ""), "Start pitch climb / dive (6.2.4, 6.2.5)") +
      (boostCard(a) ? kv("Engine boost", boostCard(a).kind + (boostCard(a).sup ? " <small>" + boostMin(p) + " of " + boostCard(a).sup + " min used</small>" : ""), "17.5: choose it in Maneuver, Power; it uses the numbers in ( ) or [ ]") : "") +
      kv("Cockpit view", esc(a.view) + (a.blind ? ' <small>blind ' + esc(a.blind) + (/none/i.test(a.blind) && tailManDead(p) ? ", now Rear: rearmost crewman killed (8.1.2)" : "") + "</small>" : "")) + kv("Endurance", esc(a.endurance)) +
      "</dl></section>" +
      '<section><h2>Aircraft performance chart <small>current band ' + band + " (" + altName(p.alt) + ")</small></h2><div class=\"table-wrap\"><table class=\"adct\"><thead><tr><th>Band</th><th>Min speed</th><th>Max speed</th><th>Max dive</th>" +
      ["TT", "HT", "BT", "ET"].map(k => "<th>Min " + k + (td[k] === undefined ? "" : " (" + fmt1(td[k]).replace(/\.0$/, "") + ")") + "</th>").join("") + "<th>Rate of climb</th></tr></thead><tbody>" + perfRows + "</tbody></table></div>" +
      '<p class="note" style="margin-top:6px">Numbers in ( ) next to the turn rates: decel points per 30° of facing change started at that rate (6.2.10); EZ = half the TT decel. Numbers in ( ) in the cells: variant given in the notes. Power « 8 / 9 »: normal / emergency power; « 8 / 9 (11) »: with engine boost (17.5).</p></section>' +
      '<section><h2>Power versus speed chart <small>' + (/^\s*(two|three|four|six)/i.test(a.engine || "") ? "per engine (× " + ({ two: 2, three: 3, four: 4, six: 6 })[/^\s*(\w+)/.exec(a.engine)[1].toLowerCase()] + " engines, 4.1) · " : "") + "speed " + speedText(p) + "</small></h2><div class=\"table-wrap\"><table class=\"adct\"><thead><tr><th>Band</th>" +
      a.powerCols.map((c, i) => '<th class="' + (i === col ? "cur" : "") + '">' + esc(c) + "</th>").join("") + "</tr></thead><tbody>" + pwrRows +
      fpRow("Banking FPs" + (a.bankFPsR ? (bankSides(a) ? " (left / right)" : " (standard / variant)") : ""), a.bankFPsR ? a.bankFPs.map((v, i) => v + " / " + a.bankFPsR[i]) : a.bankFPs) + fpRow("Side slip FPs", a.slipFPs) + "</tbody></table></div></section>" +
      '<section><h2>Fire power chart' + (selected.arm && hasArm(adcById(selected.adc)) ? " <small>variant armament (Aircraft tab)</small>" : "") + '</h2><div class="table-wrap"><table class="adct arm"><thead><tr><th>Guns</th><th>Type weapons</th><th>Ammo</th><th>Criticals</th><th title="Guns that can be unjammed in flight (10.1): all defensive guns, and the fixed guns underlined on the card">Recharge</th></tr></thead><tbody>' +
      a.guns.map(g => "<tr><td>" + g.id + "</td><td>" + esc(g.weapon) + "</td><td>" + (g.mags ? "(" + g.mags[0] + "×" + g.mags[1] + ")" : g.ammo) + "</td><td>" + g.crit + "</td><td>" + (isDefGun(g) ? "yes" : '<label><input type="checkbox" data-rc="' + g.id + '"' + (g.rc ? " checked" : "") + ">" + (g.rc === undefined ? " ?" : "") + "</label>") + "</td></tr>").join("") + "</tbody></table></div>" +
      '<p class="note">Recharge: tick the fixed guns whose name is underlined on the card; they can be unjammed in flight (10.1).' + (a.guns.some(g => !isDefGun(g) && g.rc === undefined) ? " ? = not known for this card: tick them, or choose its PDF again above." : "") + "</p>" +
      '<div class="table-wrap" style="margin-top:10px"><table class="adct"><thead><tr><th>Range</th>' + gIds.map(g => "<th>" + g + "</th>").join("") + "<th>Total</th></tr></thead><tbody>" + afRows + "</tbody></table></div></section>" +
      (a.dgCover ? '<section><h2>Defensive gun coverage</h2><p class="adcnotes">' + esc(a.dgCover) + "</p></section>" : "") + '<section><h2>Notes &amp; variants</h2><p class="adcnotes">' + esc(a.notes) + "</p></section>";
  }
