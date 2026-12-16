  // ================= Fiches ADC (tools/extract_adc.py → ADC_LIB) et pions Vassal (tools/extract_vassal.py → COUNTERS) =================
  const ADC_BY_ID = {}; ADC_LIB.forEach(a => { ADC_BY_ID[a.id] = a; });
  // fiches lues dans le navigateur (onglet ADC, src/lire/adc-reader.js, 11/12/2026) : gardées dans la partie
  // (state.adcLib, demande de l'utilisateur) plutôt que rebakées dans la page — jamais de valeur de fiche en dur.
  const adcLibOf = () => (typeof state !== "undefined" && state && state.adcLib) || [];
  const adcById = id => !id ? null : adcLibOf().find(a => a.id === id) || ADC_BY_ID[id] || null;
  const adcOf = p => (p && p.adc && adcById(p.adc)) || null;
  const shortName = a => a.name.replace(/^(Polikarpov|Nakajima|Mitsubishi|Kawasaki|Curtiss|Brewster|Hawker|Bristol|Lockheed|Boeing|Seversky|Republic|Douglas|Vickers|Commonwealth|Tachikawa|Aichi)\s+/, "").replace(/\s*["“][^"”]*["”]\s*$/, "");
  // préfixe des noms d'avions : « I-16 Type 5 #1 », « Ki.27 #1 »
  const prefixOf = a => shortName(a);
  function adcOptions(sel) {
    const all = adcLibOf().concat(ADC_LIB);
    return '<option value="">— no data card —</option>' + all.slice().sort((a, b) => shortName(a).localeCompare(shortName(b)))
      .map(a => '<option value="' + a.id + '"' + (a.id === sel ? " selected" : "") + ">" + esc(shortName(a)) + " · " + esc(a.country) + (a.pdf ? " (read from PDF)" : "") + "</option>").join("");
  }
  // Pions : COUNTERS = [{ name : « Ki-27 », imgs : [« ki-27-1 », …] }] ; un pion par image (variantes de peinture)
  const CTR_LIST = COUNTERS.flatMap(k => k.imgs.map((id, i) => ({ id, label: k.name + (k.imgs.length > 1 ? " (" + (i + 1) + ")" : "") })));
  const CTR_BY_ID = {}; CTR_LIST.forEach(k => { CTR_BY_ID[k.id] = k; });
  // pion d'une fiche : nom du pion qui commence le nom de la fiche (« Ki.27 Nate » → « Ki-27 », « I-16 Type 5 » → « I-16 tip 5 »)
  const normName = s => String(s).toLowerCase().replace(/\btype\b/g, "tip").replace(/[^a-z0-9]/g, "");
  function counterFor(a) {
    if (!a) return null;
    if (a.counter && CTR_BY_ID[a.counter]) return a.counter;      // pion choisi dans la fiche (adc_manual)
    const n = normName(shortName(a)); let best = null;
    COUNTERS.forEach(k => { const m = normName(k.name); if (m && n.startsWith(m) && !(/\d$/.test(m) && /^\d/.test(n.slice(m.length))) && (!best || m.length > normName(best.name).length)) best = k; });
    return best ? best.imgs[0] : null;
  }
  function counterOptions(sel) {
    return '<option value="">— simple model —</option>' + CTR_LIST.map(k => '<option value="' + k.id + '"' + (k.id === sel ? " selected" : "") + ">" + esc(k.label) + "</option>").join("");
  }
