
  // ==== Combat de nuit (32.3), surpuissances allemandes (17.5), armes d'aile synchronisées et obliques (10.2), tir sur un parachutiste (13.5) — lot 35 ====

  // ---- surpuissances MW-50, GM-1, C-3 (17.5) ----
  //  Reconnues par les notes de la fiche ET une 3e valeur de puissance « 8 / 9 (11) » ou « 7 / 8 [10] » (cellule.bst, lire/adc-reader.js).
  //  Réglage mv.power = "boost" (compté comme puissance d'urgence, R.boost = nom du système). p.bst { n : tours d'urgence comptés (Fw 190A-8),
  //  str : moteur fatigué (D-9), min : tranches de 15 tours où le produit a servi (une minute chacune) }.
  const boostCache = new WeakMap();
  function boostCard(a) {
    if (!a) return null; if (boostCache.has(a)) return boostCache.get(a);
    const n = a.notes || "", has = Object.values(a.power || {}).some(r => (r || []).some(x => x && x.bst !== undefined));
    const kind = !has ? "" : /MW\s*-?\s*50/i.test(n) ? "MW-50" : /GM\s*-?\s*1\b/i.test(n) ? "GM-1" : /C\s*-\s*3\b/.test(n) ? "C-3" : "";
    const sf = /safe\s+for\s+(\d+)\s+turns\s+of\s+em/i.exec(n), sup = /(\d+)\s*min\w*\s*(?:capacity|of\s+GM)/i.exec(n);
    const ct = /limited\s+to\s+(\d+)\s+min\w*\s+or\s+less\s+of\s+continuous/i.exec(n);   // Bf 109F-4/Z : 10 minutes de suite, puis 1 minute de repos pour 2
    const c = kind ? { kind, cont: ct ? +ct[1] : 0, safe: sf ? +sf[1] : 0, mh: kind === "MW-50" && /used\s+in\s+the\s+MH\s+band\s+at\s+combat/i.test(n), sup: kind === "C-3" ? 0 : sup ? +sup[1] : 40,
      // vitesses entre ( ) permises aussi en simple puissance d'urgence (Fw 190A-8, D-9)
      emMax: /speeds?\s+in\s+\(\s*\)\s+available\s+only\s+in\s+emergency|\(\s*\)\W{0,3}and\W{0,3}\[\s*\]\W{0,3}speeds\s+allowed\s+only/i.test(n) } : null;
    boostCache.set(a, c); return c;
  }
  const boostCell = (c, x) => x.bst !== undefined ? x.bst : c && c.kind === "GM-1" && x.par ? x.emer : undefined;   // « (1 / 3) » : tout est avec GM-1
  const boostMin = p => ((p.bst || {}).min || []).length;
  //  { kind, ok, why, v : accel } à cette bande et à cette vitesse ; null si l'avion n'a pas de surpuissance
  function boostInfo(p, band, speed) {
    const a = adcOf(p), c = boostCard(a); if (!c) return null;
    const i = powerCol(a, speed), x = i >= 0 && a.power[band] ? a.power[band][i] : null, b = bandIdx(band), mh = bandIdx("MH"), E = engState(p);
    const why = c.kind === "MW-50" && b > mh ? "only in the MH band or less" : c.kind === "GM-1" && b < mh ? "only in the MH band or higher" : !x || boostCell(c, x) === undefined ? "no boosted power at this speed and band" :
      2 * E.filter(e => e.out || e.loss > 1).length > E.length ? "most engines cannot use emergency power" : (p.bst || {}).dead ? "lost for the rest of the flight" : c.sup && boostMin(p) >= c.sup ? "supply exhausted" : "";
    return { kind: c.kind, ok: !why, why, v: why ? 0 : powerMax(p, band, speed, "boost") };
  }
  //  « Speeds in ( ) allowed only if emergency power used » sur une fiche sans surpuissance (Spitfire Mk.VC, 23/12/2026)
  const emParen = a => /speeds?\s+in\s+\(\s*\)\s+(?:allowed|available)\s+only\s+(?:if|in|with)\s+emergency/i.test((a && a.notes) || "");
  //  vitesse maxi listée selon le réglage : ( ) ou [ ] avec la surpuissance, ( ) en urgence si la fiche le dit
  function maxRaw(p, band, setting, boost) {
    const a = adcOf(p), c = boostCard(a), x = (c || emParen(a)) && a.perf[band] && a.perf[band].max;
    return x && x.alt !== undefined && (boost || (setting === "emer" && (c ? c.emMax : true) && !x.sq)) ? x.alt : perfRaw(p, band, "max");
  }
  //  fin du mouvement : produit consommé, risque pour le moteur (conditions propres à chaque fiche)
  function boostEnd(p, R) {
    const c = boostCard(adcOf(p)); if (!c || R.destroyed || p.status || R.setting !== "emer") return "";
    const b = p.bst = Object.assign({ n: 0, str: 0, min: [] }, clone(p.bst || {})), L = []; let crit = false;
    if (R.boost && c.sup) { const k = Math.floor((state.turn - 1) / 15); if (!b.min.includes(k)) b.min.push(k); L.push(c.kind + " boost: " + b.min.length + " of " + c.sup + " minutes used (17.5)"); }
    if (R.boost && c.cont) {                                     // 15 tours = 1 minute
      if (b.run && state.turn - (b.last || 0) - 1 >= 15 * Math.ceil(b.run / 30)) b.run = 0; b.run = (b.run || 0) + 1; b.last = state.turn;
      if (b.run > 15 * c.cont) { crit = b.dead = true; L.push(c.kind + " used more than " + c.cont + " minutes in a row: engine critical hit, " + c.kind + " lost for the rest of the flight (data card)"); }
    }
    if (c.safe) {
      b.n += R.boost ? 2 : 1; let t = "Emergency power: " + b.n + " of " + c.safe + " safe turns used" + (R.boost ? " (C-3 counts as 2)" : "");
      if (b.n > c.safe) { const m = 2 * Math.max(0, b.n - c.safe - 1), d = dieRoll(100, "emergency power limit exceeded (data card)", p); crit = d + m >= 98; t += "; % " + d + modTxt(m) + " = " + (d + m) + (crit ? " ≥ 98: engine critical hit" : ": the engine holds"); }
      L.push(t);
    }
    if (c.mh && R.boost && R.band === "MH") {
      const d = dieRoll(100, "MW-50 in the MH band (data card)", p), hit = d >= 99; crit = crit || (hit && b.str > 0);
      L.push("MW-50 in the MH band: % " + d + (!hit ? ": the engine holds" : b.str ? " ≥ 99: engine critical hit" : " ≥ 99: engine stressed, no effect this time")); if (hit) b.str++;
    }
    if (crit) critEffect(p, "Engine", { sh: null, range: 9 }, L, 0);
    return L.join("\n");
  }

  // ---- armes d'aile synchronisées (2.4, 10.2) : tirent à travers l'hélice (Fw 190 « * ») ou sur l'axe de l'avion (F-82) ----
  //  comptées comme armes de nez pour l'harmonisation et le tir concentré, perdues avec le moteur ; armes d'aile pour les dégâts
  function syncWing(a, g) {
    if (!a || !/^W/.test(g.id)) return false; const n = a.notes || "", m = /treat\s+(W\d[\w\s,&-]*?)\s*guns?\s+as\s+nose/i.exec(n);
    if (m) return (m[1].match(/W\d/g) || []).includes(g.id.slice(0, 2));
    return (/\*\s*$/.test(g.weapon || "") && /\b(Fw|Ta|Focke[- ]?Wulf)\b.*\b1[59][029]/i.test(a.name || "")) || /\b[FP]-?82\b/.test(a.name || "");
  }
  const noseLike = (a, g) => /^N/.test(g.id) || syncWing(a, g), propGun = (a, g) => /^N/.test(g.id) || (syncWing(a, g) && !/82/.test(a.name || ""));
  // ---- armes obliques (10.2) : OU vers le haut (champ vertical de deux attitudes plus raide), OD vers le bas (une attitude de moins) ----
  const isOblique = g => /^O[UD]/.test(g.id);
  function obliqueOf(sh, tg, use, errs) {
    const O = use.filter(isOblique); if (!O.length) return 0;
    const up = /^OU/.test(O[0].id);
    if (O.length < use.length || O.some(g => /^OU/.test(g.id) !== up)) errs.push("oblique guns fire alone: select only the upward or only the downward guns (10.2)");
    if (rateUsed(sh) > 1) errs.push("oblique guns: TT rates or less (10.2)");
    if (isInv(sh.bank)) errs.push("oblique guns: not while inverted (10.2)");
    if (sh.head !== tg.head) errs.push("oblique guns: same facing as the target needed (10.2)");
    if (Math.abs(sh.speed - tg.speed) > 1) errs.push("oblique guns: end speed within 1.0 of the target's (10.2)");
    if (Math.abs(sh.pitch) > 1) errs.push("oblique guns: level or shallow attitude only (10.2)");
    return up ? 2 : -1;
  }

  // ---- nuit (32.3) : state.scen.night "" (jour) | "full" | "partial" | "none" ; scen.nv { s : somme des D5, t : tour du jet } ----
  //  Portée de vue jetée au début, puis au début des tours 5, 10, 15… ; les moteurs de l'avion CIBLE s'y ajoutent (échappements).
  //  p.nt : "" | "shroud" (échappements masqués) | "N" (type de nuit : masqués et équipage entraîné) ; p.lit : éclairé (fusée, projecteur).
  const NIGHT = { full: { t: "full moon", d: 4, k: 2 }, partial: { t: "partial moon", d: 2, k: 1 }, none: { t: "no moon", d: 1, k: 0.5 } };
  const nightOn = () => !!NIGHT[state.scen.night];
  const nightType = p => { const a = adcOf(p) || {}; return p.nt === "N" || /\(N\)|night[- ]?fighter/i.test((a.name || "") + " " + (a.type || "")); };
  const isLit = q => !!q.lit || burning(q) || flareLit(q) || slOn(q).length > 0;   // fusées et projecteurs : 05rc
  const nightRange = q => { const N = NIGHT[state.scen.night]; return state.scen.nv.s + Math.floor(N.k * engCount(q) * (p => p.nt === "shroud" || nightType(p) ? 1 : 2)(q) + 1e-9); };
  const nightHides = (v, q) => nightOn() && !!state.scen.nv && !isLit(q) && totalRange(v, q) > nightRange(q);
  //  v ne voit pas q : "" ou la raison
  const unseenWhy = (v, q) => cloudHides(v, q) ? "hidden by clouds (16.2)" : nightHides(v, q) && !sensorSees(v, q) ? "in the dark, range " + totalRange(v, q) + " beyond visual range " + nightRange(q) + " (32.3)" : "";
  //  10.5, 32.3 : les armes défensives peuvent répondre à un attaquant non vu, après son tir
  const nightReply = (p, t) => nightHides(p, t) && !cloudHides(p, t) && (state.shots || []).some(s => s.turn === state.turn && s.sh === t.id && s.tg === p.id && !s.aborted && isFixedShot(s));
  function rollNight() {
    const N = NIGHT[state.scen.night]; if (!N) { state.scen.nv = null; return ""; }
    let s = 0; for (let i = 0; i < N.d; i++) s += Math.ceil(dieRoll(10, "night visual range, D5 (32.3)") / 2);
    state.scen.nv = { s, t: state.turn }; return "Night visual range, " + N.t + ": " + s + " hexes + the target's engines (32.3)";
  }
  const nightTurn = L => { if (nightOn() && (!state.scen.nv || state.turn % 5 === 0)) L.push(rollNight()); };
  //  entraînement au vol de nuit : rythme et attitude à ne pas dépasser
  const nightLimits = p => p.pq === "Recruit" ? { r: 0, a: 1, t: "no" } : nightType(p) || /^(M(?!F)|H|SH)/.test(cardCls(p)) ? { r: 2, a: 2, t: "full" } : { r: 1, a: 1, t: "limited" };
  function nightRisks(p, R) {
    const lim = nightLimits(p), rt = Math.max(R.rateMax === undefined ? -1 : R.rateMax, ...(R.gUse || []).map(u => RATES.indexOf(u.rate))), at = Math.max(Math.abs(p.pitch), Math.abs(R.endPitch));
    return [R.anyInv && "inverted", Math.abs(R.endPitch) === 3 && "vertical attitude", rt >= 3 && RATES[rt] + " rate", (R.lines || []).some(x => x.act === "skidturn") && "skid with a facing change",
      rt > lim.r && rt < 3 && RATES[rt] + " rate with " + lim.t + " night training", at > lim.a && Math.abs(R.endPitch) !== 3 && "attitude too steep for " + lim.t + " night training"].filter(Boolean);
  }
  //  vol à 200 ft ou moins la nuit : % ≥ 98 = l'avion percute le sol (R.crash)
  function nightLow(p, R, dry) {
    if (!nightOn() || R.crash || R.destroyed || R.ground || R.touch || R.endAlt - groundAt(R.endPos) > 200) return ""; if (dry) return "due";
    const M = [], add = (v, t) => { if (v) M.push({ v, t }); }, T = R.track || []; let n = R.trans ? R.trans.e.steps : 0;
    T.forEach((q, i) => { const o = i ? T[i - 1].head : p.head; n += Math.min((q.head - o + 12) % 12, (o - q.head + 12) % 12); });
    add(2 * Math.max(0, n - 1), n + " facing / pitch changes"); add(2 * Math.max(0, Math.floor(p.speed - 4 + 1e-9)), "speed above 4.0");
    add(pilotIdxs(p).length > 1 ? 0 : 5, "one pilot"); add(state.scen.night === "none" ? 5 : 0, "no moon"); add(p.pq === "Veteran" ? -5 : 0, "veteran");
    add(state.scen.night === "full" || p.lit || flareLit({ c: R.endPos.c, r: R.endPos.r, hex2: R.endPos.hex2, alt: R.endAlt, crits: [] }) ? -5 : 0, "full moon or flare light"); add(/radar altimeter/i.test((adcOf(p) || {}).notes || "") ? -5 : 0, "radar altimeter");
    const d = dieRoll(100, "night low level flight (32.3)", p), r = d + modsSum(M); if (r >= 98) R.crash = true;
    return "Night flight at " + R.endAlt + " ft: % " + d + modTxt(modsSum(M)) + modsTxt2(M) + " = " + r + (r >= 98 ? " ≥ 98: crashes into the ground, crew killed" : ": no accident") + " (32.3)";
  }
  function renderNight() {
    $("scNight").value = nightOn() ? state.scen.night : ""; const nv = state.scen.nv; $("scNightRoll").hidden = !nightOn();
    $("scNightTxt").textContent = nightOn() && nv ? "range " + nv.s + " + target's engines (turn " + nv.t + "; next roll turn " + (5 * Math.floor(state.turn / 5) + 5) + ")" : "";
  }
  $("scNight").addEventListener("change", e => { state.scen.night = e.target.value; rollNight(); refresh(); });
  $("scNightRoll").addEventListener("click", () => { rollNight(); refresh(); });
  $("sNt").addEventListener("change", e => { selected.nt = e.target.value; refresh(); });
  $("sLit").addEventListener("change", e => { selected.lit = e.target.checked; refresh(); });

  // ---- tir sur un parachutiste (13.5) : défense 20, 5 hits, pas de déflexion ; D10 = 1 sur une touche : tué ----
  //  Non japonais : D10 ≥ 7 une seule fois pour s'y résoudre (p.chuteOk 1 / −1). Armes fixes, à la place du tir du tour.
  function chuteShot(sh, p, i) {
    const x = manOf(p, i), a = adcOf(sh), S = { errs: [], mods: [], sh }, M = (v, t) => { if (v) S.mods.push({ v, t }); }, mvt = thisMove(sh); if (!x || x.st !== "chute" || !a) return null;
    const t = x.c === undefined ? { c: p.c, r: p.r, hex2: p.hex2 } : { c: x.c, r: x.r, hex2: x.hex2 }, long = sh.pq === "Recruit", need = long ? 2 : 0.5;
    if (sh.status || sh.side === p.side || !mvt || firedFixed(sh) || brkOn(sh) || surprised(sh) === "night" || sh.chuteOk === -1 || mvt.et || mvt.ooc || (initOf().fixed || {})[sh.id] || activePilot(sh) === undefined || pilotOutNow(sh) || leavingNow(sh) || parseCarry(sh.mcarry).dis || (long && sh.wia)) return null;
    const h = rangeHex(sh, t), dAlt = x.alt - sh.alt, v = vertRange(dAlt); S.range = Math.max(h, v) + Math.floor(Math.min(h, v) / 2);
    if (!inHArc(sh, sh.head, mvt.ng ? "" : mvt.fof, t) || !inVArc(sh.pitch, h, dAlt)) return null;
    S.use = a.guns.filter(g => !isDefGun(g) && !isOblique(g) && !gunOut(sh, g) && ammoLeft(sh, g) >= need && ((a.gunAF[g.id] || [])[S.range] || 0) > 0);
    S.af = S.use.reduce((n, g) => n + a.gunAF[g.id][S.range], 0); S.odds = oddsOf(S.af, 20); if (!S.odds) return null;
    universalMods(sh, M); M(wiaMod(sh), "pilot wounded"); const r = rateUsed(sh), si = sightOf(sh); M(gMod(sh, r), r >= 1 ? RATES[r] + " rate" : ""); M(si === "none" ? 40 : si === "ring" ? 20 : 0, si + " gunsight");
    wingHarmony(a, S.use, S.range, M); if (S.odds.under) M(5 * S.odds.under, "odds under 1-6"); S.mod = modsSumC(S.mods); S.long = long; return S;
  }
  function fireChute(sh, p, i) {
    const S = chuteShot(sh, p, i); if (!S) return; const x = manOf(p, i), L = [callsign(sh) + " firing at the parachute of " + callsign(p) + " " + manTxt(p, i) + ", range " + S.range + " (13.5)"];
    const end = () => logShot(sh, { turn: state.turn, sh: sh.id, tg: p.id, text: L.join("\n"), range: Math.max(1, S.range), tail: false, ts: false, chute: true });
    if (!sh.chuteOk && !/jap/i.test((adcOf(sh) || {}).country || "")) {
      const d = dieRoll(10, "shooting a parachutist, ≥ 7 to go through with it (13.5)", sh); sh.chuteOk = d >= 7 ? 1 : -1; L.push("D10 " + d + (d >= 7 ? " ≥ 7: goes through with it" : ": the pilot refuses, no further attempts"));
      if (d < 7) { bailNote(p, L, "shot"); return; }
    }
    const R = rollLH(sh, "gun attack % vs a parachute"), fin = R.base + S.mod, n = hitsAt(fin, S.odds.col);
    L.push("Attack: " + num(S.af) + ":20 = " + ODDS_COLS[S.odds.col] + ". Mods: " + modsTxt(S), "Roll: " + R.txt + " → base LH " + R.base + ", final " + fin + " → " + (n ? n + " hit" + (n > 1 ? "s" : "") : "miss"));
    sh.ammo = Object.assign({}, sh.ammo); S.use.forEach(g => { sh.ammo[g.id] = Math.max(0, ammoLeft(sh, g) - (S.long ? 2 : 1)); });
    if (R.r !== 100 && R.r >= (S.long ? 85 : 98)) { const g = S.use[S.use.length > 1 ? dieRoll(S.use.length, "gun jam: which group", sh) - 1 : 0]; sh.gunsOut = (sh.gunsOut || []).concat(g.id); sh.jamDef = Object.assign({}, sh.jamDef, { [g.id]: state.turn }); L.push("Gun jam: " + g.id + " (10.1)"); }
    if (n) {
      const hits = (x.hits || 0) + n, d = dieRoll(10, "parachutist hit on 1 (13.5)", sh), dead = d === 1 || hits > 5; setMan(p, i, dead ? { hits, st: "dead" } : { hits });
      L.push("D10 " + d + (d === 1 ? ": the parachutist is killed" : ": the man is not hit") + "; parachute " + hits + " / 5 hits" + (hits > 5 ? ", destroyed: he falls to his death" : ""));
    }
    end(); bailNote(p, L, "shot");
  }
