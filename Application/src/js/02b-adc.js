  // ================= Fiches ADC (tools/extract_adc.py → ADC_LIB) et pions Vassal (tools/extract_vassal.py → COUNTERS) =================
  const ADC_BY_ID = {}; ADC_LIB.forEach(a => { ADC_BY_ID[a.id] = a; });
  // fiches lues dans le navigateur (onglet ADC, src/lire/adc-reader.js, 11/12/2026) : gardées dans la partie
  // (state.adcLib, demande de l'utilisateur) plutôt que rebakées dans la page — jamais de valeur de fiche en dur.
  const adcLibOf = () => (typeof state !== "undefined" && state && state.adcLib) || [];
  const adcById = id => !id ? null : adcLibOf().find(a => a.id === id) || ADC_BY_ID[id] || null;
  const adcOf = p => { const a = (p && p.adc && adcById(p.adc)) || null; return a && p.arm && hasArm(a) ? armCard(a) : a; };
  // ---- armement d'une variante (p.arm, lot 43) : armes entre parenthèses de la fiche (varGuns, avec leurs facteurs af), facteurs après la
  //  barre (gunAFalt), munitions entre parenthèses (ammoAlt). La fiche rendue est une copie ; l'originale n'est jamais modifiée ----
  let ARM = new WeakMap();
  const hasArm = a => !!((a.varGuns || []).length || a.gunAFalt || (a.guns || []).some(g => g.ammoAlt !== undefined));
  //  « 2 / 3 » des Banking FPs : roulis à gauche / à droite (Zero), sauf si les notes parlent d'une variante (Bf 109K-4/R5)
  const bankSides = a => /left\s*(?:\/|than|and|or)\s*right/i.test(a.notes || "");
  //  effets écrits dans les notes pour une variante qui AJOUTE des armes (« Add W1 and W2 weapon data … Reduce all power nos. by 1 … »)
  function armNums(a) {
    if (!(a.varGuns || []).some(v => !a.guns.some(g => g.id === v.id))) return { pw: 0, sp: 0, bank: false };
    const m = /\bAdd (?:gun data for )?W1.*?(?=\bAll else\b|$)/i.exec(a.notes || ""), t = m ? m[0] : "", n = r => { const x = r.exec(t); return x ? +x[1] : 0; };
    return { pw: n(/reduce all power (?:nos?\.?|numbers) by (\d)/i), sp: n(/reduce max level and dive speeds by (\d\.\d)/i), bank: !!a.bankFPsR && !bankSides(a) };
  }
  const armFx = a => { const n = armNums(a); return [n.pw && "power −" + n.pw, n.sp && "max level and dive speeds −" + n.sp, n.bank && "banking FPs after the slash"].filter(Boolean); };
  function armCard(a) {
    if (ARM.has(a)) return ARM.get(a);
    const V = a.varGuns || [], N = armNums(a), af = Object.assign({}, a.gunAF), T = a.gunTotal || [], TA = a.gunTotalAlt || [];
    Object.keys(a.gunAFalt || {}).forEach(k => { af[k] = a.gunAFalt[k].map((x, i) => x === null || x === undefined ? (a.gunAF[k] || [])[i] : x); }); V.forEach(v => { af[v.id] = v.af || []; });
    const guns = a.guns.map(g => V.find(v => v.id === g.id) || (g.ammoAlt !== undefined ? Object.assign({}, g, { ammo: g.ammoAlt, ammoAlt: undefined }) : g)).concat(V.filter(v => !a.guns.some(g => g.id === v.id)));
    const out = Object.assign({}, a, { guns, gunAF: af, gunTotal: T.map((x, i) => TA[i] === null || TA[i] === undefined ? (TA.length ? null : x) : TA[i]) }), less = (c, d, f) => { if (!c) return c; const q = Object.assign({}, c); ["v", "alt", "sq", "emer", "bst"].forEach(k => { if (typeof q[k] === "number") q[k] = f(q[k] - d, q[k]); }); return q; };
    if (N.pw) out.power = Object.fromEntries(Object.entries(a.power).map(([b, L]) => [b, (L || []).map(c => less(c, N.pw, (x, o) => Math.max(Math.min(1, o), x)))]));
    if (N.sp) out.perf = Object.fromEntries(Object.entries(a.perf).map(([b, r]) => [b, Object.assign({}, r, { max: less(r.max, N.sp, x => x), dive: less(r.dive, N.sp, x => x) })]));
    if (N.bank) { out.bankFPs = a.bankFPsR; delete out.bankFPsR; }
    ARM.set(a, out); return out;
  }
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
