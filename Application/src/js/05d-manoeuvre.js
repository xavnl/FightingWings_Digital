  // ================= Mouvement Fighting Wings (règles 3.5 à 7.0 ; Flight Tables pages 1 à 4) : moteur =================
  //  Repris du moteur Tiger Wings et mis aux règles FW (lot 2, 15/11/2026). Le tour d'un avion = un plan
  //  p.mv = { power, trans, oc, end, fix, brakes, rec, freeH, lines: [{ h, v, act, rate, fac, keep }], ooc, dd, comp } ;
  //  simulate(p) rejoue le tour FP par FP depuis la ligne de position et les reports (p.half, p.acc, p.mcarry) et donne la
  //  position et la vitesse de fin, les accel / decel, les erreurs et le texte du Log.

  // ---- A/C Turn Rate Chart (5.2, Flight Tables page 3) : [vitesse mini de la ligne, EZ, TT, HT, BT, ET] ----
  const RATES = ["EZ", "TT", "HT", "BT", "ET"];
  const TURN_CHART = [[0, "1", "60", "90", "NA", "NA"], [2, "2", "1", "60", "90", "NA"], [3, "3", "2", "1", "60", "90"], [4, "4", "3", "2", "1", "60"],
    [5, "6", "4", "3-2", "2-1", "1"], [6, "8", "6", "3", "2", "2-1"], [7, "10", "7", "4", "3-2", "2"], [8, "12", "8", "5", "3", "3-2"],
    [9, "15", "9", "6", "4", "3"], [10, "18", "10", "8", "5", "3"], [11, "22", "12", "9", "6", "4"], [12, "26", "14", "11", "7", "5"],
    [13, "30", "16", "13", "8", "6"], [14, "34", "18", "14", "10", "7"], [15, "38", "20", "15", "11", "8"]];
  //  entrée : null (NA) ; { deg: 60 | 90 } (de 30° à deg par FP joué) ; { req: [n] } ou { req: [a, b] } (« split » 3-2)
  function chartEntry(speed, rate) {
    let row = TURN_CHART[0]; TURN_CHART.forEach(r => { if (speed >= r[0]) row = r; });
    const t = row[1 + RATES.indexOf(rate)];
    if (t === "NA") return null;
    if (t === "60" || t === "90") return { deg: +t, txt: t };
    return { req: t.split("-").map(Number), txt: t };
  }
  //  « split » 3-2 (5.2) : le grand nombre une ou plusieurs fois, puis UNE fois le petit, et le cycle recommence. t.second = le petit
  //  est permis pour ce facing ; s'il reçoit quand même autant de FPs que le grand, c'est le grand qui est joué.
  const splitReq = (E, t) => E.deg ? 1 : E.req.length > 1 && t.second && t.prog < E.req[0] ? E.req[1] : E.req[0];
  const splitNext = (E, t) => !E.deg && E.req.length > 1 && splitReq(E, t) === E.req[0];   // après ce facing : petit nombre permis au suivant ?
  // ---- Fractional Values Table (3.5.1, Flight Tables page 3) : nombre → [1/4, 1/3, 1/2, 2/3] ----
  const FVT = { 0.5: [0, 0, 0, 0.5], 1: [0, 0.5, 0.5, 0.5], 1.5: [0.5, 0.5, 0.5, 1], 2: [0.5, 0.5, 1, 1.5], 2.5: [0.5, 1, 1, 1.5], 3: [0.5, 1, 1.5, 2],
    3.5: [1, 1, 1.5, 2.5], 4: [1, 1.5, 2, 2.5], 4.5: [1, 1.5, 2, 3], 5: [1, 1.5, 2.5, 3.5], 5.5: [1.5, 2, 2.5, 3.5], 6: [1.5, 2, 3, 4], 6.5: [1.5, 2, 3, 4.5],
    7: [1.5, 2.5, 3.5, 4.5], 7.5: [2, 2.5, 3.5, 5], 8: [2, 2.5, 4, 5.5], 8.5: [2, 3, 4, 5.5], 9: [2, 3, 4.5, 6], 9.5: [2.5, 3, 4.5, 6.5], 10: [2.5, 3.5, 5, 6.5],
    10.5: [2.5, 3.5, 5, 7], 11: [2.5, 3.5, 5.5, 7.5], 11.5: [3, 4, 5.5, 7.5], 12: [3, 4, 6, 8], 12.5: [3, 4, 6, 8.5], 13: [3, 4.5, 6.5, 8.5],
    13.5: [3.5, 4.5, 6.5, 9], 14: [3.5, 4.5, 7, 9.5], 14.5: [3.5, 5, 7, 9.5], 15: [3.5, 5, 7.5, 10] };
  function fvt(x, k) {                                      // k : 0 = 1/4, 1 = 1/3, 2 = 1/2, 3 = 2/3
    const v = Math.round(x * 2) / 2; if (v <= 0) return 0;
    if (FVT[v]) return FVT[v][k];
    return Math.round(v * [0.25, 1 / 3, 0.5, 2 / 3][k] * 2) / 2;
  }
  const up1 = x => Math.ceil(x - 1e-9), dn1 = x => Math.floor(x + 1e-9);
  // ---- données de la fiche à la bande d'altitude de départ (valeurs entre parenthèses si p.var : variante des notes) ----
  //  une valeur donnée seulement entre parenthèses est lue telle quelle sur une fiche à surpuissance (Bf 109F-4/Z au-dessus de HI, 17.5)
  const cellVal = (p, x) => !x ? null : x.alt !== undefined && (p.var || (x.v === null && boostCard(adcOf(p)))) ? x.alt : (x.v === undefined ? null : x.v);
  // ---- charge (12.0) et dégâts (11.0) : Flight Tables page 1 (A/C Load Effects, Severe Damage Effects) ----
  const critBase = c => String(c).replace(/ \(E\d\)$/, "");                      // « Power loss (E2) » : critique du moteur 2 (multimoteur)
  const count = (p, c) => (p.crits || []).filter(x => critBase(x) === c).length;
  // ---- moteurs (4.1, 11.3) ---- un état par moteur : côté (L / C / R), pas de puissance perdus, fuites, grippé, arrêté (p.eng[i].off :
  //  tour à partir duquel il est arrêté), hélice en drapeau (p.eng[i].fe), manette touchée (cruise, jam), réglage choisi à part
  //  (p.mv.eng / p.eth : « cruise », « idle »). Critiques sans numéro (monomoteur, anciennes parties) : au premier moteur possible.
  function engState(p) {
    const n = engCount(p), G = p.eng || {}, th = (p.mv && p.mv.eng) || p.eth || {};
    const E = Array.from({ length: n }, (_, k) => ({ i: k + 1, side: n % 2 && k === (n - 1) / 2 ? "C" : k < n / 2 ? "L" : "R", loss: 0, cool: 0, oil: 0, seized: false, cruise: false, jam: false, noProp: false }));
    const put = (e, c) => { if (!e) return; if (c === "Power loss") e.loss++; else if (c === "Engine seizes") e.seized = true; else if (c === "Coolant leak") e.cool++; else if (c === "Oil leak") e.oil++;
      else if (c === "Throttle: cruise max") e.cruise = true; else if (c === "Throttle jammed") e.jam = true; else if (c === "Propeller shot off") e.noProp = true; };
    const free = [];
    (p.crits || []).forEach(x => { const m = / \(E(\d)\)$/.exec(x); if (m) put(E[m[1] - 1], critBase(x)); else free.push(x); });
    const out = e => e.seized || e.loss >= 5, first = f => E.find(f);
    free.filter(c => c === "Engine seizes").forEach(c => put(first(e => !e.seized), c));
    const hurt = first(e => !out(e));
    free.forEach(c => { if (c === "Engine seizes") return; put(c === "Throttle: cruise max" ? first(e => !out(e) && !e.cruise) : c === "Throttle jammed" ? first(e => !out(e) && !e.jam) : c === "Propeller shot off" ? first(e => e.seized) : hurt, c); });
    E.forEach(e => {
      const g = G[e.i] || {};
      e.shut = !!(g.off && state.turn >= g.off); e.out = out(e) || e.shut; e.feath = !!(g.fe && state.turn >= g.fe && !e.seized);
      e.wind = e.out && !e.noProp && !e.feath;                       // hélice en moulinet : 2 decel par tour
      e.choice = n > 1 && !e.out ? (e.jam ? (p.eth || {})[e.i] : th[e.i]) || "" : "";
    });
    return E;
  }
  const engName = (p, e) => "engine" + (engCount(p) > 1 ? " " + e.i + " (" + ({ L: "left", C: "center", R: "right" })[e.side] + ")" : "");
  //  texte court des moteurs touchés ou réglés à part ("" si tout va bien)
  function engText(p) {
    return engState(p).map(e => {
      const g = (p.eng || {})[e.i] || {}, t = [];
      if (e.seized) t.push("seized"); else if (e.loss >= 5) t.push("disabled"); else if (e.shut) t.push("shut down"); else if (g.off) t.push("stops next turn");
      if (e.out) t.push(e.feath ? "propeller feathered" : e.wind ? "windmilling" + (g.fe ? ", feathered next turn" : "") : "propeller lost");
      if (!e.out && e.loss) t.push(e.loss + " power step" + (e.loss > 1 ? "s" : "") + " lost");
      if (e.choice) t.push("at " + e.choice);
      return t.length ? engName(p, e) + ": " + t.join(", ") : "";
    }).filter(Boolean).join(" · ");
  }
  //  puissance dissymétrique (11.3) : une aile a un moteur de plus qui tourne au-dessus de l'idle → minis +0.5, deux ou plus → +1.0 ;
  //  +1.0 encore si le gouvernail est hors d'usage. Sous la mini : turn stall au lieu du décrochage. Réglage : celui du plan, sinon du dernier mouvement.
  function unbAdd(p) {
    if (engCount(p) < 2) return 0;
    const m = p.mvT || {}, lock = p.mv ? powerLock(p) : null, pw = p.mv ? (lock !== null ? lock : p.mv.power) : m.pw !== undefined && m.pw !== null ? m.pw : m.setting;
    if (pw === "idle") return 0;
    const E = engState(p).filter(e => !e.out && e.choice !== "idle"), k = Math.abs(E.filter(e => e.side === "L").length - E.filter(e => e.side === "R").length);
    return k ? (k > 1 ? 1 : 0.5) + (count(p, "Rudder out") ? 1 : 0) : 0;
  }
  const isSevere = p => { const a = adcOf(p); return !!(a && a.dmg && (p.hits || 0) > a.dmg[0]); };
  //  chargé : maxi et piqué −0.5, mini (palier et virages) +0.5, puissance 2/3 ; surchargé : −1.0, +1.0, +1 bank / slip, puissance 1/2
  //  (chargé : +1 bank / slip aussi si la moitié de la charge ou plus est sous les ailes, p.wingLoad, case de l'onglet Maneuver)
  const loadOf = p => ldSt(p) === "overloaded" ? { k: "overloaded", max: -1, min: 1, dive: -1, bank: 1, pw: 2, ceil: 2 } :
    ldSt(p) === "loaded" ? { k: "loaded", max: -0.5, min: 0.5, dive: -0.5, bank: p.wingLoad ? 1 : 0, pw: 3, ceil: 1 } : { k: "", max: 0, min: 0, dive: 0, bank: 0, pw: -1, ceil: 0 };
  //  critiques (Combat Tables page 2) : longeron / queue −1.0 au piqué sûr chacun ; ailerons « +1 Bank / Slip » (pas de snap) ;
  //  gouvernail (pas de snap, slip, skid, sortie de vrille) ; profondeur (TT au plus) ; commandes molles (un rythme de moins) ;
  //  manette des gaz (cruise au plus) ; peau déchirée « +1 Decel » ; plus d'un pas de puissance perdu : pas d'urgence (11.3)
  function dmgOf(p) {
    const sev = isSevere(p), L = loadOf(p), bs = count(p, "+1 Bank / Slip"), rud = count(p, "Rudder out") > 0;
    // moteurs (11.3) : arrêté = 5 pas perdus, à l'idle = 4, en cruise quand les autres sont au-dessus = 2 ; vitesse maxi −0.5 par pas
    //  (monomoteur) ou par groupe de « 2 à N » pas (N moteurs) ; slowCr : sans les moteurs en cruise (réglage général cruise)
    const E = engState(p), n = E.length, run = E.filter(e => !e.out), up = run.filter(e => e.choice !== "idle"), atCr = e => e.cruise || e.choice === "cruise";
    const steps = cr => E.reduce((t, e) => t + (e.out ? 5 : Math.max(e.loss, e.choice === "idle" ? 4 : cr && n > 1 && atCr(e) ? 2 : 0)), 0);
    const slowOf = st => n === 1 ? (run.length ? st : 0) : Math.floor(st / n) + (st % n >= 2 ? 1 : 0);
    const cruiseOnly = up.length > 0 && up.every(atCr), slow = slowOf(steps(!cruiseOnly)), slowCr = slowOf(steps(false));
    // plafond (11.3) : 1/3 ou 1/2 des pas de puissance perdus = un ou deux crans de charge de plus ; au-delà de surchargé : plafond ÷ 2
    const lost = E.reduce((t, e) => t + (e.out ? 5 : e.loss), 0), ceil = L.ceil + (lost >= Math.floor(5 * n / 2) ? 2 : lost >= Math.floor(5 * n / 3) ? 1 : 0);
    return { sev, L, n, E, up, atCr, slow, slowCr, ceil, engOff: n - run.length, allOut: !up.length, windmill: E.filter(e => e.wind).length,
      jammed: run.length > 0 && run.every(e => e.jam), cables: count(p, "Cables jamming") > 0,
      minAdd: (sev ? 0.5 : 0) + L.min, maxAdd: (sev ? -1 : 0) - 0.5 * slow + L.max,
      diveAdd: (sev ? -1 : 0) + L.dive - count(p, "Wing spar") - count(p, "Tail structure"),
      bankAdd: bs + (sev ? 1 : 0) + L.bank, slipAdd: bs + (sev ? 1 : 0) + L.bank, decel: count(p, "+1 Decel"),
      noBT: count(p, "No BTs, ETs") > 0,
      noSnap: bs > 0 || rud, noSlip: rud, rudder: rud, maxRate: count(p, "Elevators") ? 1 : 4, sluggish: count(p, "Sluggish controls") > 0,
      cruiseOnly };
  }
  //  dans l'ordre de réception : « Gear / flap systems hit » (Combat Tables page 2) coince les volets et laisse pendre le train
  //  rentrant (traînée du train sorti, 16.3.1), sauf si un résultat précédent l'avait déjà bloqué
  const gearTrail = p => { const C = p.crits || [], i = C.indexOf("Gear / flap systems hit"), k = C.indexOf("Landing gear damaged"); return i >= 0 && hasGear(p) && (k < 0 || k > i); };
  // ---- pilote évanoui (5.7) ou sans oxygène (11.3) : personne ne tient l'avion → vol au hasard (5.7.1), aucune action de combat ----
  //  par membre d'équipage : p.o2out [indices] (sans oxygène), p.glocC { indice: dernier tour sans lui } (black / red out)
  const asleep = (p, i) => (p.o2out || []).includes(i) || ((p.glocC || {})[i] || 0) >= state.turn;
  const livePilots = p => { const C = crewSt(p); return pilotIdxs(p).filter(i => flyable(C, i)); };
  const pilotGone = p => {
    if (parseCarry(p.mcarry).gloc > 0) return true;
    const P = livePilots(p); return P.some(i => (p.o2out || []).includes(i)) && P.every(i => asleep(p, i));
  };
  //  pour le combat de ce tour : le report « GLOCn » est déjà compté par le mouvement, p.glocC dit si le tour est encore perdu
  const pilotOutNow = p => { const P = livePilots(p); return pilotGone(p) || (P.length > 0 && P.every(i => asleep(p, i))); };
  // recrue sortie d'un turn stall au tour précédent : vole ce tour au hasard (« Turn Stall Confusion », 4.6.1) ; l'équipage, lui, est valide
  const confused = p => parseCarry(p.mcarry).conf;
  const flyRandom = p => pilotGone(p) || confused(p) || leavingNow(p) || lostInCloud(p);   // aussi : pilote qui saute (13.5), désorienté dans un nuage (16.2)
  // puissance imposée (celle du dernier mouvement) : manette bloquée (Combat Tables page 2) ou pilotes hors de combat (5.7.1) ; null = libre
  function powerLock(p) {
    if (isGlider(adcOf(p))) return "idle";                        // planeur (17.6)
    if (rkOut(p)) return "idle";                                  // Me 163 sans poussée (17.3)
    const D = dmgOf(p); if (!D.jammed && !flyRandom(p)) return null;
    if (parseCarry(p.mcarry).idle) return "idle";
    const m = p.mvT || {}, third = String(fvt(powerMax(p, bandOf(p.alt), p.speed) || 0, 1));
    const v = m.pw !== undefined && m.pw !== null ? m.pw : ({ idle: "idle", emer: "emer", cruise: third })[m.setting] || "max";
    return D.cruiseOnly && v !== "idle" && !(+v <= +third) ? third : v;
  }
  // valeur de la fiche à la bande, ajustée de la charge et des dégâts (4.3.1) : mini et virages, maxi, piqué maxi
  const perfRaw = (p, band, k) => { const a = adcOf(p); return a && a.perf[band] ? cellVal(p, a.perf[band][k]) : null; };
  const lightMin = (p, v) => p.light && isGlider(adcOf(p)) ? Math.max(Math.min(v, 1), v - 0.5) : v;   // planeur chargé à moins d'un tiers (17.6)
  function perfVal(p, band, k) {
    const v = perfRaw(p, band, k); if (v === null) return null;
    const D = dmgOf(p);
    if (k === "max") return v + D.maxAdd;
    if (k === "dive") return v + D.diveAdd;
    if (k === "min") {                                           // 16.3.1 : volets en réglage atterrissage, −0.5 vitesse mini ajustée
      const r = lightMin(p, v + D.minAdd + unbAdd(p));
      if (p.flaps !== "land" || flapsJammed(p)) return r;
      const floor = flapMinFloor(p);
      return floor === null ? r - 0.5 : Math.max(floor, r - 0.5);
    }
    if (RATES.includes(k)) return lightMin(p, v + D.minAdd + unbAdd(p));
    return v;
  }
  // puissance (4.1) : militaire = nombre à gauche de la barre, urgence (emer) = à droite ; pertes de puissance (11.3, FVT),
  //  puis dommages sévères (−1/4), puis charge (2/3, 1/2) : « step loss first, then severe damage and load status in that order »
  function powerMax(p, band, speed, emer) {
    const a = adcOf(p); if (!a || !a.power[band]) return null;
    const i = powerCol(a, speed); if (i < 0) return null;
    const x = a.power[band][i];
    let mil = cellVal(p, x); if (mil === null && x && (x.emer !== undefined || x.bst !== undefined)) mil = 0;   // « – / 3 » : rien en militaire, 3 en urgence
    if (mil === null) return null;
    const bc = boostCard(a), top = emer === "boost" ? boostCell(bc, x) : p.var && !bc && x.bst !== undefined ? x.bst : x.emer;
    if (x.par && bc && bc.kind === "GM-1" && emer !== "boost") return 0;        // « (1 / 3) » : seulement avec le GM-1
    const D = dmgOf(p);
    // multimoteur (4.1) : accel listée PAR MOTEUR, chacun avec ses pertes (plus d'un pas perdu : plus d'urgence, 11.3) ; un moteur en cruise
    //  pendant que les autres sont au-dessus donne 1/3 (tous en cruise : c'est le réglage général qui est limité, simulate)
    let v = D.up.reduce((t, e) => {
      const cr = D.n > 1 && !D.cruiseOnly && D.atCr(e), full = emer && !cr && top !== undefined && e.loss <= 1 ? top : mil, w = e.loss ? fvt(full, [3, 2, 1, 0][e.loss - 1]) : full;
      return t + (cr ? Math.min(w, fvt(mil, 1)) : w);
    }, 0);
    if (!v) return 0;
    if (D.sev) v = v - fvt(v, 0);
    if (D.L.pw >= 0) v = fvt(v, D.L.pw);
    return v;
  }
  // vitesse de palier maxi atteignable (4.3.1) selon le réglage : idle = 1/2 maxi listée ; cruise F / MF : −1.0 (HI et au-dessus) ou
  //  −1.5 (MH et au-dessous) ; cruise autres : le plus petit de maxi atteignable −0.5 ou maxi listée −1.0
  function maxAttain(p, band, setting, boost) {
    const listed = maxRaw(p, band, setting, boost); if (listed === null) return null;
    const D = dmgOf(p), att = listed + D.maxAdd + (setting === "cruise" ? 0.5 * (D.slow - D.slowCr) : 0), cls = (adcOf(p) || {}).cls || "F";
    let v = isGlider(adcOf(p)) ? att : setting === "idle" || dmgOf(p).allOut ? fvt(listed, 2) :
      setting === "cruise" ? (/^(F|MF)/.test(cls) ? att - (["HI", "VH", "EH", "UH"].includes(band) ? 1 : 1.5) : Math.min(att - 0.5, listed - 1)) : att;
    if (gearActive(p)) v -= fvt(v, 1);   // 16.3.1 : train sorti ou en transit, −1/3 vitesse maxi atteignable
    return v;
  }
  const bankNeed = (p, s, dir) => { const a = adcOf(p); return (fpsOf(a && (dir === "R" && a.bankFPsR && bankSides(a) ? a.bankFPsR : a.bankFPs), s) || 1) + dmgOf(p).bankAdd; };   // « 2/2 » : roulis gauche / droite (Zero)
  const slipNeed = (p, s) => (fpsOf(adcOf(p) && adcOf(p).slipFPs, s) || 1) + dmgOf(p).slipAdd;
  const fpsOf = (L, speed) => L && L.length ? L[Math.max(0, Math.min(L.length - 1, speedCol(speed)))] : null;
  const speedCol = speed => speed < 5 ? 0 : speed < 8 ? 1 : speed < 10 ? 2 : 3;   // colonnes 1.0-4.5, 5.0-7.5, 8.0-9.5, 10.0+
  const turnDecel = (p, rate) => {                          // decel par 30° (4.2) ; EZ = moitié du TT (FVT)
    const a = adcOf(p), td = (a && a.turnDecel) || { TT: 1, HT: 2, BT: 2, ET: 3 };
    const v = rate === "EZ" ? fvt(td.TT, 2) : td[rate]; return v === undefined || v === null ? v : v + flapTurn(p);
  };
  // volets sortis (5.8.1, 16.3.1) : +1 decel par 30° ou pas de nez, en plus de leur decel du tour ; jamais pour un pilote Gifted
  const flapTurn = p => !p.gifted && flapEffLv(p) >= 1 ? 1 : 0;
  // 5.5.1 : à grande vitesse, decel d'un rythme plus bas (5.0+ : un cran, 8.0+ : deux, 10.0+ : trois ; jamais sous EZ)
  const decelRate = (rate, s) => RATES[Math.max(0, RATES.indexOf(rate) - (s >= 10 ? 3 : s >= 8 ? 2 : s >= 5 ? 1 : 0))];
  // accel / decel par 100 ft gagnés ou perdus (4.1, 4.2), selon la vitesse de départ
  const per100Of = s => s >= 9 ? 0.5 : s >= 5 ? 1 : s >= 3.5 ? 1.5 : s >= 3 ? 2 : s >= 2.5 ? 2.5 : s >= 2 ? 3 : s >= 1.5 ? 4 : 6;
  const signedAlt = ft => (ft < 0 ? "-" : "+") + (Math.abs(ft) / 1000).toFixed(1);
  const num = v => Number.isInteger(v) ? String(v) : fmt1(v);                       // « 4 » plutôt que « 4.0 » dans les formules
  const flipBank = b => ({ 0: 3, 3: 0, 1: 2, 2: 1, "-1": -2, "-2": -1 })[norm6(b)];   // reversal (6.4.1) : LB ↔ IL, RB ↔ IR, LV ↔ IV
  // ---- volets et train (5.8.1, 16.3.1) : volets « » (relevés) / « mvr » (manœuvre) / « land » (atterrissage) ; train
  //  « » (rentré) / « down » (sorti) ; déclarés en début de mouvement (mv.flaps / mv.gear) comme la puissance, un seul des
  //  deux systèmes par tour (vérifié plus bas) ; bénéfice d'un réglage PLUS GRAND retardé d'un tour (min de l'ancien et du
  //  nouveau niveau, simplifié à la vitesse mini de virage uniquement, sans effet retenu en combat/initiative — rare,
  //  16.3.1) ; bénéfice d'un réglage PLUS PETIT perdu tout de suite. Détection par le texte de la fiche (pas de champ
  //  structuré) : « flap » dans les notes = au moins le réglage atterrissage (« No Flaps » exclu, I-15bis / I-16) ; réglage
  //  manœuvre exclu si « only have up or landing setting » (Gladiator Mk.II) ou « no maneuver setting » ; train fixe détecté
  //  par « fixed landing gear » (D3A2 Val, Gladiator Mk.II, I-15bis) ou « floats ».
  const hasFlaps = p => { const n = (adcOf(p) || {}).notes || ""; return /flap/i.test(n) && !/\bno\s+flaps?\b/i.test(n); };
  const hasMvrFlaps = p => hasFlaps(p) && !/(?:only\s+have|have\s+only)\s+up\s+or\s+landing|no\s+maneuver\s+setting/i.test((adcOf(p) || {}).notes || "");
  const hasGear = p => !/fixed\s+(landing\s+)?gear|\bfloats?\b/i.test((adcOf(p) || {}).notes || "");
  const flapLv = f => f === "land" ? 2 : f === "mvr" ? 1 : 0;
  const flapTarget = p => hasFlaps(p) ? (p.mv && p.mv.flaps) || "" : "";
  const flapEffLv = p => Math.min(flapLv(p.flaps || ""), flapLv(flapTarget(p)));
  //  volets endommagés par survitesse (16.3.1, dégâts « Flaps jammed », posés plus bas dans simulate() ou par un critique de
  //  combat, 05p-combat.js) : coincés tels quels, PLUS AUCUN bénéfice (virage ni palier), mais le decel normal reste dû
  const flapsJammed = p => count(p, "Flaps jammed") + count(p, "Gear / flap systems hit") > 0;
  const flapsBenefit = p => flapEffLv(p) >= 1 && !flapsJammed(p);        // −0.5 vitesse mini de virage (5.8.1 ; mvr OU land)
  const gearJammed = p => count(p, "Landing gear jammed") > 0;            // train endommagé resté bloqué (16.3.1, D10 ≤ 3)
  const combatFlaps = p => /combat[- ]flaps?/i.test((adcOf(p) || {}).notes || "");
  const gearTarget = p => gearTrail(p) || gearJammed(p) ? p.gear || "" : hasGear(p) ? (p.mv && p.mv.gear) || "" : "";
  const gearActive = p => !!(p.gear === "down" || gearTarget(p) === "down" || gearTrail(p));   // sorti, en transit (16.3.1) ou pendant (critique)
  // plancher propre à une fiche (texte libre, ex. Gladiator Mk.II : « landing setting cannot reduce minimum speed to < 1.0 »)
  const flapMinFloor = p => { const m = /landing setting cannot reduce (?:adjusted )?minimum speed to\s*<\s*(\d+(?:\.\d+)?)/i.exec((adcOf(p) || {}).notes || ""); return m ? +m[1] : null; };
  const noFI = p => /No\s*F\.?\s*I/i.test((adcOf(p) || {}).engine || "");
  const engCount = p => { const m = /^(One|Two|Three|Four|Six)\b/i.exec((adcOf(p) || {}).engine || ""); return m ? ({ one: 1, two: 2, three: 3, four: 4, six: 6 })[m[1].toLowerCase()] : 1; };

  // ---- FATT (6.1, Flight Tables page 4) : cercle des 12 attitudes dans le sens « pull » (nez vers le haut pour le pilote) ----
  //  0 LVL, 1 SHC, 2 STC, 3 VC / (VC), 4 (STC), 5 (SHC), 6 (INV), 7 (SHD), 8 (STD), 9 VD / (VD), 10 STD, 11 SHD ; « ( ) » = inversé.
  //  Pull : on avance dans ce sens ; push : en arrière. Vertical : deux jeux de codes, selon le bank (à l'endroit / inversé).
  //  Codes recopiés des diagrammes (page lue en image, 15/11/2026) ; « V+ » / « V- » = VFPs en montée / en descente ;
  //  « RV … 2/3+ » = reversal, la fraction est arrondie au-dessus (+) ou au-dessous (−).
  const ATT = ["LVL", "SHC", "STC", "VC", "(STC)", "(SHC)", "(INV)", "(SHD)", "(STD)", "VD", "STD", "SHD"];
  const ATT_PITCH = [0, 1, 2, 3, 2, 1, 0, -1, -2, -3, -2, -1];
  const invSide = i => i >= 4 && i <= 8;
  const attOf = (pitch, bank) => { const inv = isInv(bank); return ({ 0: inv ? 6 : 0, 1: inv ? 5 : 1, 2: inv ? 4 : 2, 3: 3, "-1": inv ? 7 : 11, "-2": inv ? 8 : 10, "-3": 9 })[pitch]; };
  const attKey = (i, inv) => i === 3 ? (inv ? "(VC)" : "VC") : i === 9 ? (inv ? "(VD)" : "VD") : ATT[i];
  const attLabel = (i, inv) => pitchName(ATT_PITCH[i], (i === 3 || i === 9) ? (inv ? 3 : 0) : invSide(i) ? 3 : 0);
  const FATT = {
    pull: {
      LVL: "EZ 1: All H | TT 1: 2/3H, 1V | HT 1: 1/2H, 1V to 1/4V | HT 2: 1/2H, 1V to 1/3V | BT 2: 1/3H, 1V to 1/2V | ET 3: 1H, 1/3V to 1/2V",
      SHC: "EZ 1: 1V | TT 1: 1V to 1/3V | HT 1: 1/3V to 1/2V | HT 2: 1/2V | BT 2: 1/2V to 2/3V | ET 3: 1/2V to 2/3V RV after 1/2+",
      STC: "EZ 1: 1/2V | TT 1: 1/2V to 2/3V | HT 2: 2/3V to All -1V RV after 2/3- | BT 2: 2/3V RV from 1/2+ | BT 3: 1/2V to 2/3V RV by 1/3+ | ET 3: 1/2V RV by 1/3+",
      VC: "EZ 1: 2/3V RV at end | TT 1: 2/3V to 1/2V RV after 2/3- | HT 2: 2/3V to 1/2V RV after 1/2+ | BT 2: 1/2V RV by 1/2+ | BT 3: 1/2V to 1/3V RV by 1/3+ | ET 4: 1/3V RV at start",
      "(VC)": "Free 1: 2/3V | EZ 1: 1/2V to 2/3V | TT 2: 1/3V to 1/2V | HT 2: 1V to 1/3V | BT 3: 1V to 1/3V | ET 4: 1V",
      "(STC)": "Free 1: 1/2V to 1/3V | EZ 1: 1/3V to 1V | TT 2: 1V | HT 3: All H | BT 3: All -1H, 1V- | ET 4: 1/2H, 1V- to 1/3V-",
      "(SHC)": "Free 1: 1V | EZ 1: All H | TT 2: All -1H, 0V to 1V- | HT 3: 2/3H, 1V- to 1/3V- | BT 3: 1/2H, 1/3V- to 1/2V- | ET 4: 1/3H, 1/2V- to 2/3V-",
      "(INV)": "Free 1: All H | EZ 1: 2/3H, 1V | TT 2: 1/2H, 1V to 1/2V | HT 3: 1/2H, 1/3V to 1/2V | BT 3: 1/4H, 1/2V to 2/3V | ET 4: 1H, 2/3V RV at end",
      "(SHD)": "Free 1: 1V | EZ 1: 1V to 1/2V | TT 2: 1/3V to 2/3V | HT 2: 1/2V to All -1V | BT 3: 2/3V to All -1V RV after 2/3+ | ET 4: 2/3V to 1/2V RV after 1/2+",
      "(STD)": "Free 1: 1/3V to 1/2V | EZ 1: 1/2V to 2/3V | TT 2: 2/3V to All -1V RV from 2/3+ | HT 2: 2/3V to All V RV from 1/2+ | BT 2: 2/3V RV after 1/3+ | BT 3: 2/3V to 1/2V RV by 1/3+ | ET 3: 1/2V RV at start",
      "(VD)": "EZ 1: All V RV at end | TT 1: 2/3V to All -1V RV after 1/2+ | HT 2: 2/3V to 1/2V RV from 1/2+ | BT 2: 1/2V to 1/3V RV by 1/3+ | ET 3: 1/3V to 1V RV at start",
      VD: "EZ 1: All V to All -1V | TT 1: All -1V to 2/3V | HT 1: 2/3V to 1/2V | HT 2: 1/2V | BT 2: 1/2V to 1/3V | ET 2: 1/3V to 1V | ET 3: 1V",
      STD: "EZ 1: 1/2V | TT 1: 1/2V to 1/3V | HT 1: 1/3V to 1V | HT 2: 1/3V to 1V, no OC+ | BT 2: 1/4V to 1V | ET 3: All H",
      SHD: "EZ 1: 1V, no OC+ | TT 1: 1V to 0V | HT 2: All H | BT 2: 2/3H, 0V to 1V+ | ET 3: 1/2H, 1V+ to 1/3V+" },
    push: {
      LVL: "Free 1: All H | EZ 1: All -1H, 1V | NG TT 2: 1/2H, 1V to 1/3V | NG HT 2: 1/3H, 1/3V to 1/2V | NG BT 3: 1/3H, 1/2V to 2/3V",
      SHD: "Free 1: 1V | EZ 1: 1V to 1/2V | NG TT 2: 1/3V to 2/3V | NG HT 2: 1/2V to All -1V | NG BT 3: 2/3V RV after 1/2+",
      STD: "Free 1: 1/2V | EZ 1: 1/2V to 2/3V | TT 1: 2/3V to All -1V | NG HT 2: 2/3V to All -1V RV from 1/2- | NG BT 2: 2/3V to 1/2V RV by 1/2- | NG BT 3: 1/2V RV by 1/3-",
      VD: "NG EZ 1: All -1V to All V RV by 2/3+ | NG TT 1: 2/3V to All V RV by 1/2+ | NG HT 1: 2/3V to 1/2V RV by 1/3+ | NG BT 2: 1/2V RV after 1",
      "(VD)": "NG EZ 1: All V to 2/3V | NG TT 1: 2/3V | NG HT 1: 2/3V to 1/2V | NG BT 2: 1/2V to 1/3V",
      "(STD)": "NG EZ 1: 1/2V, +Max OC- | NG TT 1: 1/2V | NG HT 1: 1/2V to 1/3V | NG BT 1: 1/3V | NG BT 2: 1/3V to 1V, no OC+",
      "(SHD)": "NG EZ 1: 1V or >1 to 1/4V, Max OC- | NG TT 1: 1V, no OC+ | NG HT 1: 0V to 1V, no OC+ | NG BT 1: All H | NG BT 2: All -1H, 1V+",
      "(INV)": "NG TT 1: All H, no OC+ | NG HT 1: 2/3H, 0V to 1V | NG BT 1: 2/3H, 1V or >1 to 1/4V | NG BT 2: 1/2H, 1V to 1/3V",
      "(SHC)": "NG TT 1: 0V to 1V | NG HT 1: 1V to 1/3V | NG BT 1: 1/3V to 1/2V | NG BT 2: 1/2V",
      "(STC)": "NG TT 1: 1/2V | NG HT 1: 1/2V to 2/3V | NG BT 1: 2/3V to All V | NG BT 2: 2/3V to All V RV after 1/2+",
      "(VC)": "NG TT 1: 2/3V to All V RV after 2/3- | NG HT 1: 2/3V RV after 1/2- | NG BT 1: 1/2V to 2/3V RV from 1/3- | NG BT 2: 1/2V RV by 1/3+",
      VC: "EZ 1: 2/3V to All V | TT 1: 2/3V to 1/2V | NG TT 2: 2/3V to 1/2V | NG HT 2: 1/2V to 1/3V | NG BT 3: 1/3V",
      STC: "Free 1: 1/2V to 1/3V | EZ 1: 1/3V to 1V | NG TT 2: 1/3V to 1V | NG HT 2: 1V | NG BT 3: All H",
      SHC: "Free 1: 1V+, All -1H | EZ 1: All H | NG TT 2: All H | NG HT 2: All -1H, 0V to 1V- | NG BT 3: 1/2H, 1V- to 1/3V-" } };
  const FRACS = { "1/4": 0, "1/3": 1, "1/2": 2, "2/3": 3 };
  // montant d'un code : « All », « All -1 », « 1 », « 1/3 »… ; fractions par la FVT, arrondies (6.1.2) : départ en palier ou
  //  shallow = VFPs arrondis au-dessous, HFPs au-dessus ; départ steep ou vertical = l'inverse
  function fattAmt(term, fps, type, low) {
    const t = term.replace(/\s+/g, ""); let m;
    if ((m = /^All-(\d+)$/.exec(t))) return Math.max(0, fps - +m[1]);
    if (t === "All") return fps;
    if (/^\d+$/.test(t)) return +t;
    if (FRACS[t] !== undefined) { const x = fvt(fps, FRACS[t]); return (type === "V" ? low : !low) ? dn1(x) : up1(x); }
    return NaN;
  }
  // une entrée « NG HT 2: 1/2H, 1V to 1/3V RV after 1/2+ » → { ng, rate, steps, code, rv, noOcUp, maxOcDown, parts }
  function parseFatt(txt) {
    const t = txt.replace(/[–—]/g, "-").trim(), m = /^(NG\s+)?(Free|EZ|TT|HT|BT|ET)\s+(\d):\s*(.*)$/.exec(t);
    if (!m) return null;
    const e = { ng: !!m[1], rate: m[2], steps: +m[3], code: m[4].trim(), rv: null, noOcUp: false, maxOcDown: false };
    let c = e.code;
    const rv = /\s*RV\s+(at start|at end|by|from|after)\s*([\d/]+[+-]?)?\s*$/.exec(c);
    if (rv) { e.rv = { when: rv[1], f: rv[2] || "" }; c = c.slice(0, rv.index); }
    if (/no OC\+/i.test(c)) { e.noOcUp = true; c = c.replace(/,?\s*no OC\+/i, ""); }
    if (/Max OC-/i.test(c)) { e.maxOcDown = true; c = c.replace(/,?\s*\+?\s*Max OC-/i, ""); }
    e.parts = c.split(/\s*,\s*/).filter(Boolean);
    e.label = (e.ng ? "NG " : "") + e.rate + " " + e.steps;
    return e;
  }
  // FPs permis par une entrée : { vLo, vHi, first: { type, n } | null, sign } ; low = départ en palier ou shallow ; fps = FPs à jouer
  function fattRule(e, fps, low) {
    const one = part => {
      let t = part.trim(); const atLeast1 = /\bor\s*>\s*1/.test(t);
      t = t.replace(/\s+or\s+>\s*1V?\s+to\s+/, " to ");
      const type = /H/.test(t) ? "H" : "V", sign = /V\+/.test(t) ? 1 : /V-/.test(t) ? -1 : 0;
      const terms = t.split(/\s+to\s+/).map(x => x.replace(/[HV][+-]?/g, "").trim());
      let vals = terms.map(x => fattAmt(x, fps, type, low));
      if (fps < 2 && low && type === "V") vals = vals.map((v, i) => terms[i] === "1" ? 0 : v);   // « If total FPs < 2.0 »
      let lo = Math.min(...vals), hi = Math.max(...vals);
      if (atLeast1) { lo = Math.min(1, fps); hi = Math.max(lo, hi); }
      return { type, sign, lo: Math.max(0, Math.min(fps, lo)), hi: Math.max(0, Math.min(fps, hi)) };
    };
    const P = e.parts.map(one), last = P[P.length - 1];
    const r = { first: P.length > 1 ? { type: P[0].type, n: P[0].lo } : null, sign: (P.find(x => x.type === "V" && x.sign) || {}).sign || 0 };
    if (last.type === "V") { r.vLo = last.lo; r.vHi = last.hi; } else { r.vLo = fps - last.hi; r.vHi = fps - last.lo; }
    if (r.first && r.first.type === "V") { r.vLo = Math.max(r.vLo, r.first.n); r.vHi = Math.max(r.vHi, r.first.n); }
    return r;
  }
  // FP d'un reversal obligatoire : « at start » (avant le 1er FP), « at end », « by f » (≤), « from f » (≥), « after f » (>)
  function rvLimit(rv, fps) {
    if (!rv.f) return null;
    const m = /^([\d/]+)([+-]?)$/.exec(rv.f); if (!m) return null;
    if (FRACS[m[1]] === undefined) return +m[1];
    const x = fvt(fps, FRACS[m[1]]); return m[2] === "-" ? dn1(x) : up1(x);
  }
  const rvText = rv => "RV " + rv.when + (rv.f ? " " + rv.f : "");
  // ---- becs de bord d'attaque (« Slatted wings » dans les notes de la fiche, 5.8) et pilote Gifted (13.3) ----
  //  Vitesse mini des rythmes −0.5, virages et transitions « pull » en G positifs (jamais NG, 5.9) : avec becs, regular et veteran
  //  en HT+, gifted en TT+ ; sans becs, gifted en HT+. Coût : +1 decel par 30° ou pas de transition, +15 au tir ; les volets
  //  sortis suffisent seuls (jamais plus de −0.5, ni ce decel ni ce +15, 5.8.1).
  //  Vitesse de palier : veteran, ou gifted de toute qualité, avec becs → vole jusqu'à 0.5 sous la mini ajustée sans décrocher ;
  //  +1 au decel EZ par 30° / pas, +15 au tir, D5 decel (« wallowing ») sauf veteran ET gifted ; volets d'atterrissage d'abord.
  const hasSlats = p => /\bslat/i.test((adcOf(p) || {}).notes || "");
  const lowBenefit = (p, rate, push) => { const i = RATES.indexOf(rate); return hasSlats(p) ? !push && (p.gifted ? i >= 1 : i >= 2 && (p.pq === "Regular" || p.pq === "Veteran")) : !!p.gifted && i >= 2; };
  const slatLevel = p => hasSlats(p) && (p.pq === "Veteran" || !!p.gifted) && !(p.flaps === "land" && !flapsJammed(p));
  const stallMin = (p, band) => { const v = perfVal(p, band, "min"); return v === null ? null : v - (slatLevel(p) ? 0.5 : 0); };
  // decel en plus par 30° / pas à ce rythme et cette vitesse de départ : 0 ou 1
  function lowExtra(p, band, rate, s, push) {
    const v = perfVal(p, band, rate === "EZ" ? "min" : rate); if (v === null || s >= v) return 0;
    if (rate === "EZ") return slatLevel(p) && !push && s >= stallMin(p, band) && !(p.gifted && flapsBenefit(p)) ? 1 : 0;
    return !flapsBenefit(p) && lowBenefit(p, rate, push) ? 1 : 0;
  }
  // vitesse mini d'un rythme (4.4, 5.2) ; NG : celle du rythme au-dessus (sinon le plus haut listé + 1.0, 6.5) ; Free et EZ : toujours
  function rateMin(p, band, rate, ng, push) {
    if (rate === "Free" || (rate === "EZ" && !ng)) return 0;
    if (!ng) { const v = perfVal(p, band, rate); return v === null ? null : Math.max(0, v - (flapsBenefit(p) || lowBenefit(p, rate, push) ? 0.5 : 0)); }
    const i = RATES.indexOf(rate), up = RATES[i + 1], v = up ? perfVal(p, band, up) : null;
    if (v !== null) return v;
    const hi = RATES.slice(1).reverse().map(r => perfVal(p, band, r)).find(x => x !== null);
    return hi === undefined || hi === null ? null : hi + 1;
  }
  // transitions possibles depuis l'attitude de départ : [{ id, dir, e, endPos, rule, ok, why }]
  // rythme le plus haut permis par les dégâts (index de RATES) : profondeur TT ; commandes molles : un de moins que la vitesse permet
  function rateCap(p, band, s) {
    const D = dmgOf(p); let cap = D.maxRate;
    if (D.sluggish) { let hi = 0; RATES.forEach((r, i) => { const m = i ? rateMin(p, band, r, false) : 0; if (m !== null && s >= m) hi = i; }); cap = Math.min(cap, Math.max(0, hi - 1)); }
    if (D.cables && p.mv && p.mv.cab % 2 === 1) cap = Math.min(cap, 1);   // câbles qui coincent : D10 impair au début du mouvement = TT au plus
    return cap;
  }
  function fattOptions(p, s, fps, band) {
    const sPos = attOf(p.pitch, p.bank), sInv = isInv(p.bank), low = Math.abs(p.pitch) <= 1, cls = ((adcOf(p) || {}).cls || "F");
    const out = [];
    ["pull", "push"].forEach(dir => {
      String(FATT[dir][attKey(sPos, sInv)] || "").split("|").map(x => parseFatt(x)).filter(Boolean).forEach(e => {
        const endPos = dir === "pull" ? (sPos + e.steps) % 12 : (sPos - e.steps + 12) % 12;
        const o = { id: dir + ":" + (e.ng ? "NG" : "") + e.rate + ":" + e.steps, dir, e, endPos, rule: fattRule(e, fps, low), ok: true, why: "" };
        const m = rateMin(p, band, e.rate, e.ng, dir === "push");
        if (m === null) { o.ok = false; o.why = (e.ng ? "NG " : "") + e.rate + " rate: none on the data card at this band"; }
        else if (s < m) { o.ok = false; o.slow = true; o.why = (e.ng ? "NG " : "") + e.rate + " transition needs speed " + fmt1(m) + " (start speed " + fmt1(s) + ", " + (e.ng ? "6.5" : "6.1") + ")"; }
        else if (e.rate === "ET" && p.pq === "Recruit") { o.ok = false; o.why = "recruits may not use the ET rate (13.1)"; }
        else if ((e.rate === "BT" || e.rate === "ET") && dmgOf(p).noBT) { o.ok = false; o.why = "critical hit « No BTs, ETs »"; }
        else if (e.rate !== "Free" && RATES.indexOf(e.rate) + (e.ng ? 1 : 0) > rateCap(p, band, s)) { o.ok = false; o.why = (e.ng ? "NG " : "") + e.rate + " rate: not allowed by the damage (elevators or jamming cables: TT at most; sluggish controls: one rate less)"; }
        else if (/^(M|H)/.test(cls) && !/^MF/.test(cls) && (invSide(endPos) || endPos === 3 || (endPos === 9 && !/^MD/.test(cls)))) { o.ok = false; o.why = "M and H class: no inverted or vertical attitudes (6.1.4)"; }
        else if (/^MF/.test(cls) && (endPos === 3 || endPos === 9) && !(p.pq === "Veteran" || p.gifted)) { o.ok = false; o.why = "MF class: vertical attitudes need a veteran or gifted pilot (6.1.4, 13.3)"; }
        out.push(o);
      });
    });
    return out;
  }

  // ---- reports écrits entre crochets dans la ligne de position (p.mcarry) ----
  //  virage « 2HTR » (FPs, rythme, sens ; « 2NHTR » = virage NG, 5.9), roulis « 1RL » / « 1SRL » (snap), slip « 3SSR », skid « 3SKL »,
  //  skidding turn « 3STL » ; vrille « SPIN2L » ; idle forcé « IDLE » (4.3.1) ; tours d'effets NG « NG2 » (3.6) ; tours de piqué
  //  dangereux « DD1 » (4.7) ; compressibilité « COMP1 » (4.7) ; black / red out « GLOC3 » (5.7) ; hammerhead déclaré « HH »
  //  (7.0, résolu au début du tour suivant) ; « 0BTR* » = pas de virage en cours, mais le petit nombre du « split » (2-1, 3-2) est permis
  //  au premier facing (cs.cyc, 5.2 ; à part de cs.turn : ni decel payé, ni virage reporté pour le tir, le décrochage…) ; turn stall « TS3 » = FPs encore à jouer, « TSC » = recrue désorientée (4.6.1) ; le reste (« MF », « SD ») est gardé.
  function parseCarry(t) {
    const cs = { turn: null, cyc: null, roll: null, slip: null, spin: null, idle: false, ng: 0, dd: 0, comp: 0, gloc: 0, hh: false, ts: 0, conf: false, dis: false, notes: [] };
    String(t || "").replace(/\b(S[SKT])([LR])\s+(\d+)\s*\/\s*\d+/gi, "$3$1$2").split(/[\s,]+/).filter(Boolean).forEach(tok => {
      let m;
      if ((m = /^SPIN(\d+)([LR])$/i.exec(tok))) cs.spin = { n: +m[1], dir: m[2].toUpperCase() };
      else if ((m = /^0(N)?(HT|BT|ET)([LR])\*$/i.exec(tok))) cs.cyc = { ng: !!m[1], rate: m[2].toUpperCase(), dir: m[3].toUpperCase() };
      else if ((m = /^(\d+)(N)?(EZ|TT|HT|BT|ET)([LR])(\*)?$/i.exec(tok))) cs.turn = { fps: +m[1], ng: !!m[2], rate: m[3].toUpperCase(), dir: m[4].toUpperCase(), second: !!m[5] };
      else if ((m = /^(\d+)(S)?R([LR])$/i.exec(tok))) cs.roll = { fps: +m[1], snap: !!m[2], dir: m[3].toUpperCase() };
      else if ((m = /^(\d+)(SS|SK|ST)([LR])$/i.exec(tok))) cs.slip = { fps: +m[1], kind: { SS: "slip", SK: "skid", ST: "skidturn" }[m[2].toUpperCase()], side: m[3].toUpperCase() };
      else if (/^IDLE$/i.test(tok)) cs.idle = true;
      else if (/^HH$/i.test(tok)) cs.hh = true;
      else if (/^TSC$/i.test(tok)) cs.conf = true;
      else if (/^DISO$/i.test(tok)) cs.dis = true;                   // désorienté dans les nuages (16.2)
      else if ((m = /^TS(\d+)$/i.exec(tok))) cs.ts = +m[1];
      else if ((m = /^(NG|DD|COMP|GLOC)(\d+)$/i.exec(tok))) cs[m[1].toLowerCase()] = +m[2];
      else cs.notes.push(tok);
    });
    return cs;
  }
  const SLIP_CODE = { slip: "SS", skid: "Sk", skidturn: "ST" };
  const SLIP_PBEM = { slip: "SS", skid: "Sk", skidturn: "Sk" };            // acronymes du PDF PBEM (SSL, SkL, XSSL, XSkL)
  function carryText(cs) {
    const out = [];
    if (cs.spin) out.push("SPIN" + cs.spin.n + cs.spin.dir);
    if (cs.turn) out.push(cs.turn.fps + (cs.turn.ng ? "N" : "") + cs.turn.rate + cs.turn.dir + (cs.turn.second ? "*" : ""));
    else if (cs.cyc) out.push("0" + (cs.cyc.ng ? "N" : "") + cs.cyc.rate + cs.cyc.dir + "*");
    if (cs.roll) out.push(cs.roll.fps + (cs.roll.snap ? "S" : "") + "R" + cs.roll.dir);
    if (cs.slip) out.push(cs.slip.fps + SLIP_CODE[cs.slip.kind] + cs.slip.side);
    if (cs.idle) out.push("IDLE");
    if (cs.hh) out.push("HH");
    if (cs.ts) out.push("TS" + cs.ts);
    if (cs.conf) out.push("TSC");
    if (cs.dis) out.push("DISO");
    ["ng", "dd", "comp", "gloc"].forEach(k => { if (cs[k]) out.push(k.toUpperCase() + cs[k]); });
    return out.concat(cs.notes || []).join(" ");
  }

  // ---- position sur la carte ----
  const scr = head => norm360(state.scen.north + 30 * head);
  const parallelAt = (pos, head) => !pos.hex2 || [90, 270].includes(norm360(scr(head) - dirBetween(pos, pos.hex2)));
  // facing sur un côté d'hex : le pion passe d'abord dans l'hex du côté du virage (5.2 ; side −1 gauche, +1 droite)
  function shiftToSide(pos, a, side) {
    if (!pos.hex2) return pos;
    const P = posPoint(pos), v = mapVec(a), right = { x: -v.z, z: v.x };
    const A = hexCenter(pos.c, pos.r), sA = Math.sign((A.x - P.x) * right.x + (A.z - P.z) * right.z);
    return sA === side ? { c: pos.c, r: pos.r, hex2: null } : { c: pos.hex2.c, r: pos.hex2.r, hex2: null };
  }
  // slip / skid (5.4, diagramme 5.4) : l'HFP d'exécution déplace le pion d'un hex en avant, du côté du slip, cap inchangé
  function slipStep(pos, a, side) {
    const P = posPoint(pos), v = mapVec(norm360(a + (isSideDir(a) ? 60 : 30) * side));
    return posAt(P.x + SQ3 * v.x, P.z + SQ3 * v.z);
  }
  const pName = pos => posName(pos);

  // ---- plan par défaut : puissance militaire maxi, pas de transition, pas de ligne ----
  //  volets, train et aérofreins : comme au tour précédent tant que le joueur n'y touche pas (4.2, 16.3.1) ; turn stall en cours : 1re ligne
  function defaultPlan(p) {
    return { power: startPower(p), trans: "keep", oc: 0, end: "", fix: "nose", brakes: p.brakes || 0, flaps: p.flaps || "", gear: p.gear || "", eng: Object.assign({}, p.eth), lines: parseCarry(p.mcarry).ts ? [{ h: 0, v: 0, act: "tstall" }] : [] };
  }
  const planOf = p => (p.mv = p.mv && Array.isArray(p.mv.lines) ? p.mv : defaultPlan(p));

  const modTxt = m => m ? (m > 0 ? " + " : " − ") + Math.abs(m) : "";
  const sparHits = p => (p.crits || []).filter(c => c === "Wing spar").length;
  const tailHits = p => (p.crits || []).filter(c => c === "Tail structure").length;
  // modificateurs des jets de décrochage en vrille et de sortie de vrille (4.5, Flight Tables page 2), en points de percentile
  function stallMods(p, mv, cs, spinning) {
    const M = [], add = (v, t) => { if (v) M.push({ v, t }); }, a = adcOf(p) || {}, multi = engCount(p) > 1;
    if (!spinning && (cs.turn || (p.mvT && p.mvT.turn === state.turn - 1 && p.mvT.fof))) add(5, cs.turn ? "turn carry" : "just faced");
    if (hasSlats(p)) add(-15, "slatted wings");
    if (/contra/i.test(a.notes || "")) add(-15, "contra-rotating props");
    const pw = mv.power === "emer" || mv.power === "boost" ? "emer" : mv.power === "idle" ? "idle" : mv.power === "max" || +mv.power > fvt(powerMax(p, bandOf(p.alt), p.speed) || 0, 1) ? "mil" : "cruise";
    if (pw === "mil") add(multi ? 5 : 10, (multi ? "multi" : "single") + "-engine, military power");
    if (pw === "emer") add(multi ? 10 : 15, (multi ? "multi" : "single") + "-engine, emergency power");
    if (unbAdd(p)) add(20, "unbalanced power");
    // vrille volontaire (4.5) : modificateurs négatifs du pilote inversés, +20
    const ds = !spinning && mv.dspin && mayForceSpin(p);
    add({ Recruit: 10, Green: 5, Veteran: ds ? 10 : -10 }[p.pq] || 0, p.pq.toLowerCase() + " pilot");
    if (p.gifted) add(ds ? 10 : -10, "gifted pilot");
    if (ds) add(20, "deliberate spin");
    if (!spinning && pilotGone(p)) add(30, "no pilot flying");
    add(wiaMod(p), "pilot wounded" + (wiaMod(p) > 20 ? " twice (doubled, 11.3)" : ""));
    if (spinning && dmgOf(p).rudder) add(30, "rudder knocked out");
    if (isSevere(p)) add(10, "severe damage");
    if (nightOn() || inCloud(p.alt)) add(30, nightOn() ? "night" : "in clouds");
    return M;
  }
  const mayForceSpin = p => (p.pq === "Regular" || p.pq === "Veteran" || !!p.gifted) && !pilotGone(p);
  // ---- turn stall (4.6.1) : jets (D5 de durée, D10 sens, D5 FPs de roulis) et durée en FPs ----
  //  durée = D5 + 1 veteran, 2 regular, 3 green, 6 recruit, −1 gifted ; jamais plus de 2 × la vitesse
  const rollTs = p => { const a = dieRoll(10, "turn stall duration, D5 (4.6.1)", p), b = dieRoll(10, "turn stall roll (odd left, even right, 4.6.1)", p), c = dieRoll(10, "turn stall, FPs of stall-rolling, D5 (4.6.1)", p);
    return { d5: Math.ceil(a / 2), dir: b % 2 ? "L" : "R", rf: Math.ceil(c / 2) }; };
  const tsMod = p => ({ Veteran: 1, Regular: 2, Green: 3, Recruit: 6 }[p.pq] || 2) - (p.gifted ? 1 : 0);
  const tsDur = (p, t, s) => Math.max(1, Math.min(Math.floor(2 * s + 1e-9), t.d5 + tsMod(p)));
  const modsSum = M => M.reduce((t, m) => t + m.v, 0);
  const modsTxt2 = M => M.length ? " (" + M.map(m => (m.v > 0 ? "+" : "−") + Math.abs(m.v) + " " + m.t).join(", ") + ")" : "";
  // modificateurs du piqué dangereux (4.7) : +5 par 0.5 au-dessus, +5 par tour de suite après le premier, +20 sévère, +10 par longeron / queue
  function ddMods(p, s, maxD, cs) {
    const M = [], add = (v, t) => { if (v) M.push({ v, t }); };
    add(5 * Math.round((s - maxD) * 2), "each 0.5 above the safe dive speed");
    add(5 * (cs.dd || 0), "continuous turns of dangerous dive");
    if (isSevere(p)) add(20, "severe damage"); if (isGlider(adcOf(p))) add(20, "glider");
    add(10 * (sparHits(p) + tailHits(p)), "wing spar / tail structure hits");
    return M;
  }
  // compressibilité (4.7) : vitesse transsonique (Turn Chart : 10.0 si ≥ ML, 11.0 si ≥ LO, 12.0 partout) et au-dessus de la maxi listée
  const bandIdx = b => BANDS.findIndex(x => x[0] === b);
  const swept = p => /swept[- ]wing/i.test((adcOf(p) || {}).notes || "");     // ailes en flèche : compressibilité 1.0 plus tard (17.3)
  const transonic = (s, band) => s >= 12 || (s >= 11 && bandIdx(band) >= 1) || (s >= 10 && bandIdx(band) >= 2);
  function compMods(p, mv, cs, band, recovery) {
    const M = [], add = (v, t) => { if (v) M.push({ v, t }); };
    add(5 * (cs.comp || 0), "turns at compressibility speed after the first");
    if (+mv.brakes) add(-20, "dive brakes");
    if (recovery) add(5 * bandIdx(band), "altitude bands above VL");
    return M;
  }

  // ---- mouvement en vrille (4.5.2) : vitesse 0, pas de FP, accel / decel à 0, reports perdus ; D10 facings dans le sens de la vrille ;
  //  chute = (tours de vrille × vitesse mini listée arrondie au-dessus + D5) × 100 ft ; bank LB ou RB du côté de la vrille ----
  function spinMove(p, R, ooc, cs) {
    const band = R.band, minL = perfRaw(p, band, "min") || 0;
    let pos = { c: p.c, r: p.r, hex2: p.hex2 ? { c: p.hex2.c, r: p.hex2.r } : null }, head = p.head, alt = p.alt;
    Object.assign(R, { s: 0, fps: 0, newHalf: false, power: 0, pmax: powerMax(p, band, p.speed), pemer: null, maxL: perfVal(p, band, "max"), minS: perfVal(p, band, "min"),
      vLo: 0, vHi: 0, hTot: 0, vTot: 0, oc: 0, mc: 0, A: 0, D: 0, net: 0, dSpeed: 0, rem: 0, end: 0, spin: true, transTxt: "Spin" });
    R.track.push({ c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, b: p.bank });
    const keep = () => Object.assign(R, { endPos: pos, endHead: head, endAlt: alt, endPitch: p.pitch, endBank: p.bank, vChange: 0, carry: carryText(cs), powerTxt: "-" });
    R.oocNeed = cs.spin ? "recover" : "stall";
    if (!ooc || ooc.kind !== "spin") { R.errs.push(cs.spin ? "spinning: roll for spin recovery before moving (4.5.2)" : "roll the stall / spin check before moving (4.5)"); return keep(); }
    const n = cs.spin ? cs.spin.n + 1 : 1, dir = cs.spin ? cs.spin.dir : ooc.dir, d5 = Math.ceil(ooc.fall / 2), fall = (n * Math.ceil(minL) + d5) * 100;
    const old = scr(head), side = dir === "L" ? -1 : 1;
    head = ((head + side * ooc.fac) % 12 + 12) % 12;
    if (pos.hex2 && !parallelAt(pos, head)) pos = shiftToSide(pos, old, side);
    alt -= fall;
    R.track.push({ c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, b: p.bank });
    const ncs = { spin: { n, dir }, notes: cs.notes.slice(), gloc: cs.gloc ? cs.gloc - 1 : 0 };
    Object.assign(R, { endPos: pos, endHead: head, endAlt: alt, endPitch: -3, endBank: side, vChange: -fall, carry: carryText(ncs), powerTxt: "-", transTxt: "Spin, turn " + n + " of spin" });
    if (!cs.spin) R.notes.push("Stall: spin check % " + ooc.d + modTxt(ooc.mod) + " = " + (ooc.d + ooc.mod) + " ≥ 60: spin (4.5); direction D10 " + ooc.dirRoll + " = " + (dir === "L" ? "left (odd)" : "right (even)"));
    else if (ooc.noPilot) R.notes.push("Pilot unconscious: no spin recovery attempt, still spinning (5.7, 4.5.2)");
    else R.notes.push("Spin recovery: % " + ooc.d + modTxt(ooc.mod) + " = " + (ooc.d + ooc.mod) + " > 50: still spinning (4.5.2)");
    R.lines.push({ h: 0, v: 0, act: "spin", errs: [], txt: "", pos, head, alt,
      note: "Spin " + dir + " " + (30 * ooc.fac) + " (D10 " + ooc.fac + ") to " + HEADINGS[head] + ", fall " + n + "×" + Math.ceil(minL) + " + " + d5 + " (D5) = " + fall + " ft (" + posName(pos) + ")" });
    if (alt <= groundAt(pos)) { R.crash = true; R.notes.push("Ground level reached: crashed (16.1)"); }
    return R;
  }

  // ---- vol au hasard (5.7.1, Random Flight Table, Flight Tables page 2) ----
  //  p.mv.rnd = { att, bank, turn } (un D10 chacun ; turn seulement si l'avion commence banké). La page bâtit le plan : transition EZ
  //  ou Free d'un pas par rapport au sol, roulis d'un pas au rythme normal, un virage de 30°, VFPs maxi, OC maxi (vers le bas en
  //  palier) ; un élément impossible est laissé de côté (« if not able, then no change »). Puissance, volets et train : inchangés.
  function randomSim(p) {
    const o = planOf(p), lock = powerLock(p), r = o.rnd, cs = parseCarry(p.mcarry);
    const base = Object.assign(defaultPlan(p), { ooc: o.ooc, dd: o.dd, comp: o.comp, wallow: o.wallow, cab: o.cab, hhRoll: o.hhRoll, hhBank: o.hhBank, rec: o.rec, ts: o.ts, lines: [],
      power: lock === null ? "max" : lock, flaps: p.flaps || "", gear: p.gear || "", rndPlan: true });
    const run = m => { const q = Object.assign({}, base, m), R = simulate(Object.assign({}, p, { mv: q })); R.mvUsed = q; R.random = true; return R; };
    const R0 = run({});
    if (cs.spin || cs.hh || R0.oocNeed || R0.comp || (R0.compNeed && !base.comp)) return R0;   // décrochage, vrille, compressibilité : joués comme d'habitude
    if (cs.ts || R0.tsNeed) {                                      // turn stall reporté ou forcé : joué d'abord, le reste droit devant
      if (!cs.ts && !o.ts) return R0;
      const R1 = run({ lines: [{ act: "tstall" }] }), x = R1.lines[0] || { h: 0, v: 0 }, n = R1.fps - x.h - x.v, v = Math.min(n, Math.max(0, (R1.vLo || 0) - x.v));
      return run({ lines: [{ act: "tstall" }].concat(v ? { h: 0, v, act: "fly" } : [], n - v ? { h: n - v, v: 0, act: "fly" } : []) });
    }
    const others = R0.errs.filter(e => !/^the lines use|FPs, the lines have/.test(e));
    if (!r) { R0.rndNeed = true; R0.errs = others.concat(rndWho(p) + ": roll on the Random Flight Table before moving (5.7.1)"); return R0; }
    const inv = isInv(p.bank), vert = Math.abs(p.pitch) === 3, up = r.att >= 8, down = r.att <= 5, rate = r.att === 4 || r.att === 5 ? "Free" : "EZ";
    let tr = null;
    if ((up && p.pitch < 3) || (down && p.pitch > -3)) {
      const dir = vert ? "pull" : up === inv ? "push" : "pull";
      tr = (R0.opts || []).find(x => x.ok && x.dir === dir && x.e.rate === rate && x.e.steps === 1) || null;
    }
    const snap = !!(cs.roll && cs.roll.snap), rdir = snap ? cs.roll.dir : r.bank <= 3 ? "L" : r.bank >= 8 ? "R" : "";   // un snap roll commencé se finit (7.0)
    const target = rdir ? norm6(p.bank + (rdir === "L" ? -1 : 1)) : p.bank, side = p.bank < 0 ? "L" : p.bank > 0 && p.bank < 3 ? "R" : "", level = target === 0 || target === 3;
    const trate = side && !level && r.turn ? (r.turn <= 3 ? "EZ" : r.turn <= 5 ? "TT" : "") : "";
    const plan = (t, roll, rt) => {
      const T = t ? t.id : "keep", R1 = run({ trans: T }), n = R1.fps, vHi = R1.rule ? R1.rule.vHi : 0, first = R1.rule && R1.rule.first && R1.rule.first.type === "V" ? R1.rule.first.n : 0;
      let H = n - vHi, V = vHi; const lines = [], pureV = vert && Math.abs(R1.endPitch) === 3 && !H;
      const take = (k, L) => { k = Math.min(k, H + V); const h = Math.min(H, k), v = k - h; H -= h; V -= v; if (k) lines.push(Object.assign({ h, v }, L)); };
      if (first) { V -= first; lines.push({ h: 0, v: first, act: "fly" }); }
      const left = () => H + V, carr = !first;
      const nr = roll ? Math.max(1, bankNeed(p, R1.s, rdir) - (snap ? 1 : 0) - (carr && cs.roll && cs.roll.dir === rdir ? cs.roll.fps : 0)) : 0;
      const E = rt && !pureV ? chartEntry(R1.chartS, rt) : null, same = carr && cs.turn && !cs.turn.ng && cs.turn.rate === rt && cs.turn.dir === side, cyc = carr && cs.cyc && !cs.cyc.ng && cs.cyc.rate === rt && cs.cyc.dir === side;
      const nt = E ? Math.max(1, (E.deg ? 1 : E.req[((same && cs.turn.second) || cyc) && E.req.length > 1 ? 1 : 0]) - (same ? cs.turn.fps : 0)) : 0;
      const act = (snap ? "snap" : "roll") + rdir;
      if (nr && nt && !snap) {                                      // 5.2 : roulis et virage sur les mêmes FPs
        if (nr >= nt) take(nr, { act, rate: rt, tfac: left() >= nt ? 1 : 0 });
        else if (left() > nr) take(nt, { act, rate: rt, rn: -nr, tfac: left() >= nt ? 1 : 0 });
        else take(nr, { act, rate: rt });
      } else {
        if (nr) take(nr, Object.assign({ act }, pureV && left() >= nr && !(cs.roll && carr) ? { fac: 2 } : {}));
        if (nt && left()) take(nt, { act: "turn", rate: rt, fac: left() >= nt ? 1 : 0 });
      }
      if (left()) take(left(), { act: "fly" });
      if (t && t.e.rv) lines.push({ h: 0, v: 0, act: "rv", fac: level ? 6 : 5 });
      const m = { trans: T, lines }, R2 = run(m);
      return run(Object.assign(m, { oc: R2.endPitch > 0 ? R2.ocUp : -R2.ocDn }));
    };
    const tries = [];
    [tr, null].forEach(t => [rdir, ""].forEach(b => { if (trate) { tries.push([t, b, trate]); if (trate !== "EZ") tries.push([t, b, "EZ"]); } tries.push([t, b, ""]); }));
    let R = null, used = null;
    for (const x of tries) { R = plan(...x); used = x; if (R.errs.every(e => others.includes(e))) break; }
    const did = [];
    did.push("attitude D10 " + r.att + " = " + (up ? "raise nose, EZ rate" : down ? "lower nose, " + (rate === "Free" ? "free" : "EZ") + " rate" : "no change") + ((up || down) && !used[0] ? " (not able: no change)" : ""));
    did.push("bank D10 " + r.bank + " = " + (r.bank <= 3 ? "roll left" : r.bank >= 8 ? "roll right" : "no change") + (snap ? " (the snap roll in progress is finished first, 7.0)" : rdir && !used[1] ? " (not able)" : ""));
    if (side) did.push("turn D10 " + r.turn + " = " + (r.turn <= 3 ? "EZ" : r.turn <= 5 ? "TT" : "no turn") + (r.turn <= 5 && level ? " (rolling toward LV / IV: no turn)" : trate && !used[2] ? " (not able)" : trate && vert && !R.hTot ? " (pure vertical flight: no turn)" : trate && used[2] !== trate ? " (TT not possible: EZ)" : ""));
    R.notes.unshift("Random flight, " + rndWho(p) + " (5.7.1): " + did.join("; ") + "; max VFPs and OC, power setting unchanged");
    return R;
  }

  function simulate(p, noGrav) {                                 // noGrav : 2e passe, bonus « with gravity » perdu (5.5, plus bas)
    if (p.gnd && adcOf(p)) return groundSim(p);                  // au sol (16.3, 05re)
    if (adcOf(p) && flyRandom(p) && !planOf(p).rndPlan) return randomSim(p);
    if (sfrOn(p)) return sfrSim(p);                              // vol simplifié (16.5, 05rf)
    const a = adcOf(p), R = { errs: [], warns: [], lines: [], acc: [], dec: [], notes: [], track: [], gUse: [] };
    let mv = planOf(p);
    const err = t => R.errs.push(t), warn = t => R.warns.push(t);
    const addA = (v, k, t) => { if (v) R.acc.push({ v, k, t }); }, addD = (v, k, t) => { if (v) R.dec.push({ v, k, t }); };
    const band = bandOf(p.alt), cs = parseCarry(p.mcarry), ooc = mv.ooc || null;
    R.band = band;
    if (!a) err("no data card: choose one in the Aircraft tab");
    if (a && pilotGone(p)) warn("pilot unconscious (" + (cs.gloc ? "black / red out, " + cs.gloc + " turn" + (cs.gloc > 1 ? "s" : "") + " left" : "no oxygen") + "): random flight (5.7.1), no combat action");
    const lockPw = a ? powerLock(p) : null;
    if (lockPw !== null) { mv = Object.assign({}, mv, { power: lockPw }); R.powerLock = lockPw; if (rkOut(p)) R.notes.push("Me 163: " + rkOut(p) + " (17.3)"); if (dmgOf(p).jammed) R.notes.push("Throttle jammed in place: same power setting as the last move"); }
    // ---- vrille en cours (4.5.2) : jet de sortie ; sorti → STD ou VD au choix, bank LV, vitesse mini ajustée + 0.5, puis vol normal ----
    if (cs.spin) {
      if (ooc && ooc.kind === "recover") {
        const m0 = perfVal(p, band, "min") || 0;
        const p0 = Object.assign({}, p, { pitch: mv.rec === "VD" ? -3 : -2, bank: 0, speed: m0 + 0.5, acc: 0, half: false, lastV: null,
          mcarry: carryText({ notes: cs.notes, gloc: cs.gloc }), mv: Object.assign({}, mv, { ooc: null, trans: "keep" }) });
        const R0 = simulate(p0);
        R0.notes.unshift("Spin recovery: % " + ooc.d + modTxt(ooc.mod) + " = " + (ooc.d + ooc.mod) + " ≤ 50: recovered — " + (mv.rec === "VD" ? "VD" : "STD") +
          ", wings LV, speed " + fmt1(m0 + (mv.power === "idle" ? 0 : 0.5)) + " (4.5.2)");
        if (mv.trans && mv.trans !== "keep") R0.errs.push("the spin recovery counts as the transition this turn (4.5.2)");
        R0.recovered = true; R0.transTxt = "Spin recovery to " + (mv.rec === "VD" ? "VD" : "STD");
        return R0;
      }
      return spinMove(p, R, ooc, cs);
    }
    // ---- hammerhead en cours (7.0) : jet de réussite au début du tour suivant la déclaration (mv.hhRoll, pas mv.ooc : le
    //  décrochage en cascade d'un échec a besoin de mv.ooc intact) ; réussite → demi-tour, piqué vertical, bank au choix,
    //  vitesse mini ajustée, vol normal ensuite (MC = 0, compte comme la transition) ; échec → vitesse mini − 0.5, inchangé
    //  sinon, procédure de décrochage / vrille pour le tour (enchaîne sur le mécanisme existant via le mv.ooc normal) ----
    if (cs.hh) {
      if (mv.hhRoll) {
        const r = mv.hhRoll, m0 = perfVal(p, band, "min") || 0;
        if (r.success) {
          const p0 = Object.assign({}, p, { pitch: -3, bank: r.bank, head: (p.head + 6) % 12, speed: m0, acc: 0, half: false, lastV: null,
            mcarry: carryText({ notes: cs.notes, gloc: cs.gloc }), mv: Object.assign({}, mv, { trans: "keep" }) });
          const R0 = simulate(p0);
          R0.notes.unshift("Hammerhead: % " + r.d + modTxt(r.mod) + " = " + (r.d + r.mod) + " ≤ 60: success — facing reversed 180°, vertical dive, bank " + BANKS[r.bank] + ", speed " + fmt1(m0) + " (7.0)");
          R0.hammerhead = "success";
          return R0;
        }
        const m1 = Math.max(0, m0 - 0.5);
        const p0 = Object.assign({}, p, { speed: m1, acc: 0, half: false, mcarry: carryText({ notes: cs.notes, gloc: cs.gloc }), mv: Object.assign({}, mv, { forceStall: true }) });
        const R0 = simulate(p0);
        R0.notes.unshift("Hammerhead: % " + r.d + modTxt(r.mod) + " = " + (r.d + r.mod) + " > 60: failure — facing and attitude kept, speed " + fmt1(m1) + ", stall / spin procedure (7.0)");
        R0.hammerhead = "failure";
        return R0;
      }
      const m0 = perfVal(p, band, "min") || 0, pmil = powerMax(p, band, p.speed), pemer = powerMax(p, band, p.speed, true);
      Object.assign(R, { s: p.speed, fps: 0, newHalf: p.half, power: 0, pmax: pmil, pemer: pemer !== pmil ? pemer : null, cruiseMax: pmil === null ? 0 : fvt(pmil, 1),
        maxL: null, minS: m0, maxD: null, vLo: 0, vHi: 0, hTot: 0, vTot: 0, oc: 0, mc: 0, A: 0, D: 0, net: 0, dSpeed: 0, rem: 0, end: p.speed,
        endPos: { c: p.c, r: p.r, hex2: p.hex2 }, endHead: p.head, endAlt: p.alt, endPitch: p.pitch, endBank: p.bank,
        vChange: 0, carry: p.mcarry, powerTxt: "-", transTxt: "Hammerhead: select power and bank, then roll for success (7.0)",
        hh: true, sPos: attOf(p.pitch, p.bank), sInv: isInv(p.bank) });
      R.track.push({ c: p.c, r: p.r, hex2: p.hex2, alt: p.alt, head: p.head, b: p.bank });
      R.oocNeed = "hammerhead";
      err("hammerhead: select power and bank, then roll for success before moving (7.0)");
      return R;
    }
    // ---- A. puissance (4.1, 4.3.1) : Idle, Cruise (0 à 1/3 de la militaire), Military (> 1/3 à toute), Emergency (toute l'urgence) ----
    const allOut = dmgOf(p).allOut, idle = mv.power === "idle" || allOut;   // 11.3 : plus aucun moteur → vitesse maxi et effets de l'idle
    if (allOut) R.notes.push("No engine running" + (dmgOf(p).engOff < dmgOf(p).n ? " above idle" : "") + ": idle power effects and max attainable speed (11.3)");
    if (!idle && dmgOf(p).cruiseOnly && (["max", "emer", "boost"].includes(mv.power) || (+mv.power > fvt(powerMax(p, bandOf(p.alt), p.speed) || 0, 1)))) err("every running engine is limited to cruise: cruise power or less (11.3, Combat Tables page 2)");
    if (cs.idle && !idle) err("No F.I. engine: idle power is forced this turn (negative-G effects last turn, 4.3.1)");
    const s = Math.max(0, p.speed - (idle && !noProp(a) ? 0.5 : 0));        // vitesse de départ pour tout le tour (idle : −0.5 avant de bouger)
    R.s = s;
    const pmil = powerMax(p, band, p.speed), pemer = powerMax(p, band, p.speed, true);
    R.pmax = pmil; R.pemer = pemer !== pmil ? pemer : null;
    const BI = R.boostInfo = boostInfo(p, band, p.speed); let boost = mv.power === "boost" && !idle;
    if (boost && !(BI && BI.ok)) { warn("no boost: " + (BI ? BI.kind + ", " + BI.why : "none on this aircraft") + "; emergency power used (17.5)"); boost = false; }
    R.boost = boost ? BI.kind : "";
    const third = pmil === null ? 0 : fvt(pmil, 1);
    R.cruiseMax = third;
    let setting = idle ? "idle" : mv.power === "emer" || mv.power === "boost" ? "emer" : mv.power === "max" ? "mil" : +mv.power <= third + 1e-9 ? "cruise" : "mil";
    if (setting === "emer" && !boost && R.pemer === null) { warn("no emergency power listed at this speed and band: military power used"); setting = "mil"; }
    R.setting = setting;
    const maxL = maxAttain(p, band, setting, boost), listedMax = maxRaw(p, band, setting, boost), minS = p.onG ? null : perfVal(p, band, "min"), maxD = perfVal(p, band, "dive");
    R.maxL = maxL; R.minS = minS; R.maxD = maxD;
    if (a && listedMax === null) err("the data card has no performance at this altitude band (" + band + ")");
    // plafond (6.3) : chargé / surchargé = 2e / 3e plafond de la fiche ; au-dessus : puissance ÷ 2, decel de montée, virages, manœuvres × 2
    const ceils = String((a && a.ceiling) || "").replace(/,/g, "").match(/\d{4,6}/g) || [];
    const cI = dmgOf(p).ceil, ceil = ceils.length ? (cI > 2 ? (ceils[2] || ceils[ceils.length - 1]) / 2 : +(ceils[cI] || ceils[ceils.length - 1])) : null, above = ceil !== null && p.alt > ceil;
    const k2 = above ? 2 : 1;
    if (above) warn("above the " + (["normal", "loaded", "overload"][cI] || "halved overload") + " ceiling (" + ceil + " ft" + (cI > dmgOf(p).L.ceil ? ", lowered by the power losses, 11.3" : "") + "): power " + (p.alt > ceil + 3000 ? "zero (more than 3,000 ft above, 12.0)" : "halved") + ", climb / turn / maneuver decel doubled (6.3)");
    // ---- B. contrôle : décrochage (4.5), piqué dangereux et compressibilité (4.7) ----
    let stall = false, comp = 0;
    const stallS = stallMin(p, band);                          // becs (5.8) : 0.5 sous la mini ajustée sans décrocher
    // puissance dissymétrique (11.3) : sous la mini, turn stall au lieu du décrochage (sauf s'il ne reste pas un FP entier)
    const unb = unbAdd(p);
    if (unb) R.notes.push("Unbalanced power" + (count(p, "Rudder out") ? ", rudder out" : "") + ": all minimum speeds +" + fmt1(unb) + "; below the minimum, turn stall instead of a stall (11.3)");
    const unbLow = unb && !mv.forceStall && minS !== null && s < stallS && s >= 1;
    if (minS !== null && !unbLow && (s < stallS || mv.forceStall)) {
      R.oocNeed = "stall";
      if (!ooc || !["stall", "spin"].includes(ooc.kind)) err("start speed " + fmt1(s) + " below the adjusted minimum speed " + fmt1(minS) + ": roll the stall / spin check before moving (4.5)");
      else if (ooc.kind === "spin") return spinMove(p, R, ooc, cs);
      else stall = true;
    }
    const slatLow = !R.oocNeed && !unbLow && minS !== null && s < minS;
    if (slatLow) {
      R.slatLow = true;
      const free = p.pq === "Veteran" && p.gifted;
      R.notes.push("Slatted wings: level flight at 0.5 below the adjusted minimum speed, +1 to EZ decel, +15 to shots this turn" + (free ? "" : ", D5 wallowing decel") + " (5.8)");
      if (!free) { R.wallowNeed = true; if (mv.wallow) addD(mv.wallow, "wa", "wallowing at low speed on the slats, D5 (5.8)"); else err("slats used below the adjusted minimum speed: roll the D5 wallowing decel (5.8)"); }
    }
    if (dmgOf(p).cables && !R.oocNeed) {
      R.cabNeed = true;
      if (!mv.cab) err("control cables jamming: roll D10 before moving (odd = TT rates or less, Combat Tables page 2)");
      else R.notes.push("Control cables jamming: D10 " + mv.cab + (mv.cab % 2 ? ", odd: TT rates or less this move" : ", even: no effect this move"));
    }
    const rkt = isRkt(a);                                        // Me 163 (17.3) : compressibilité d'office au-dessus de la vitesse de piqué sûre, jet de piqué dangereux 1.0 plus haut
    if (maxD !== null && (rkt ? s >= maxD + 1 - 1e-9 : s > maxD)) {
      R.ddNeed = true; R.ddMods = ddMods(p, s, maxD, cs);
      if (!mv.dd) err("start speed " + fmt1(s) + " above the adjusted safe dive speed " + fmt1(maxD) + ": roll for dangerous dive (4.7)");
      else if (mv.dd.destroyed) { R.destroyed = true; R.notes.push("Dangerous dive: % " + mv.dd.d + modTxt(mv.dd.mod) + " = " + (mv.dd.d + mv.dd.mod) + " ≥ 95: aircraft destroyed (4.7)"); }
      else R.notes.push("Dangerous dive: % " + mv.dd.d + modTxt(mv.dd.mod) + " = " + (mv.dd.d + mv.dd.mod) + ", no structural failure (4.7)");
    }
    if (rkt) { if (maxD !== null && s > maxD) { comp = (cs.comp || 0) + 1; R.notes.push("Me 163 above its safe dive speed: compressibility, turn " + comp + " (17.3)"); } else if (cs.comp) R.notes.push("Compressibility ends: back to the safe dive speed (17.3)"); }
    else if (listedMax !== null && transonic(s - (swept(p) ? 1 : 0), band) && s > listedMax) {
      R.compNeed = cs.comp ? "recover" : "check"; R.compMods = compMods(p, mv, cs, band, !!cs.comp);
      if (!mv.comp) err(cs.comp ? "compressibility: roll for recovery before moving (4.7)" : "transonic speed above the max level speed: roll for compressibility (4.7)");
      else if (mv.comp.yes) { comp = (cs.comp || 0) + 1; R.notes.push((cs.comp ? "Compressibility recovery: % " : "Compressibility: % ") + mv.comp.d + modTxt(mv.comp.mod) + " = " + (mv.comp.d + mv.comp.mod) + (cs.comp ? " > 50: no recovery" : " ≥ 60: loss of control") + ", turn " + comp + " (4.7)"); }
      else R.notes.push((cs.comp ? "Compressibility recovery: % " + mv.comp.d + modTxt(mv.comp.mod) + " = " + (mv.comp.d + mv.comp.mod) + " ≤ 50: recovered" : "Compressibility: % " + mv.comp.d + modTxt(mv.comp.mod) + " = " + (mv.comp.d + mv.comp.mod) + " < 60: no effect") + " (4.7)");
    } else if (cs.comp) R.notes.push("Compressibility ends: speed no longer transonic above the max level speed (4.7)");
    // ---- C. accel du moteur (4.1, 4.4) : 0 si la vitesse de départ dépasse la maxi atteignable ; excès de vitesse = 2 × l'écart ----
    let power = 0;
    const startOver = idle ? s : p.speed;
    if (maxL !== null && startOver > maxL + 1e-9) {
      const v = 2 * (startOver - maxL);
      addD(v, idle ? "iovs" : "os", (idle ? "idle " : "") + "excess speed 2 × (" + fmt1(startOver) + " − " + fmt1(maxL) + " max attainable) (4.2)");
      R.notes.push("Excess speed decel = 2*(" + fmt1(startOver) + "-" + fmt1(maxL) + ") = " + num(v));
    }
    if (idle) R.powerTxt = "IDL";
    else if (maxL !== null && startOver > maxL + 1e-9) R.powerTxt = { mil: "MIL", emer: "EMG", cruise: "CRS" }[setting] + "(0) (start speed above max attainable)";
    else {
      power = setting === "emer" ? (boost ? BI.v : pemer || 0) : setting === "mil" ? (isNaN(+mv.power) ? (pmil || 0) : Math.min(+mv.power, pmil || 0)) : Math.min(+mv.power || 0, third);
      if (above) power = p.alt > ceil + 3000 ? 0 : fvt(power, 2);
      addA(power, "p", { mil: "military", emer: "emergency", cruise: "cruise" }[setting] + " power" + (boost ? " with " + R.boost + " boost (17.5)" : " (4.1)") + (above ? ", halved above ceiling" : ""));
      R.powerTxt = { mil: "MIL", emer: "EMG", cruise: "CRS" }[setting] + "(" + num(power) + ")" + (boost ? " " + R.boost : "");
    }
    R.power = power;
    // ---- D. FPs à jouer (3.5) : demi-FP reporté + nouveau demi-FP = un FP de plus ; décroché : demi-FP reporté perdu (4.5.1) ----
    const full = Math.floor(s + 1e-9), hasHalf = Math.abs(s - full - 0.5) < 1e-9, half = stall ? false : p.half;
    let fps = full + (hasHalf && half ? 1 : 0);
    const newHalf = hasHalf ? !half : half;
    if (stall && s < 1) fps = Math.max(fps, 1);
    R.fps = fps; R.newHalf = newHalf;
    // ---- E. attitude : transition (FATT, 6.1) ou vol standard (6.2) ; décrochage et compressibilité joués par la page ----
    const sPos = attOf(p.pitch, p.bank), sInv = isInv(p.bank), low = Math.abs(p.pitch) <= 1;
    R.sPos = sPos; R.sInv = sInv;
    const opts = a ? fattOptions(p, s, fps, band) : [];
    R.opts = opts;
    let endPos = sPos, trans = null, auto = null, rule = null;
    if (stall) {                                                 // 4.5.1 : nez 3 pas vers VD (push à l'endroit, pull inversé), sans decel
      for (let k = 0; k < 3 && endPos !== 9; k++) endPos = sInv ? (endPos + 1) % 12 : (endPos + 11) % 12;
      auto = { why: "Stalled (% " + ooc.d + modTxt(ooc.mod) + " = " + (ooc.d + ooc.mod) + " < 60): nose 3 steps toward VD, no decel (4.5.1)" };
    } else if (comp) {                                           // 4.7 : 1er tour, attitude gardée ; ensuite un pas vers VD (EZ, sans decel)
      if (comp > 1 && endPos !== 9) endPos = (9 - endPos + 12) % 12 <= (endPos - 9 + 12) % 12 ? (endPos + 1) % 12 : (endPos + 11) % 12;   // le plus court vers VD
      auto = { why: "Compressibility: controls useless" + (comp > 1 ? ", nose one step toward VD" : ", attitude kept") + "; max VFPs and OC (4.7)" };
    } else if (mv.trans && mv.trans !== "keep") {
      trans = opts.find(o => o.id === mv.trans) || null;
      if (!trans) err("this transition is not possible from " + attLabel(sPos, sInv) + ": choose again (6.1)");
      else { if (!trans.ok) { err(trans.why); if (trans.slow) R.tsOffer = { tr: true, rate: trans.e.rate, ng: trans.e.ng }; } endPos = trans.endPos; }
    }
    const endPitch0 = ATT_PITCH[endPos];
    const ng = !!(trans && trans.e.ng), pull = !!(trans && trans.dir === "pull");
    R.trans = trans; R.ngTrans = ng;
    if (trans) {
      const e = trans.e;
      rule = Object.assign({}, trans.rule);
      // 6.1.4 : vers une attitude moins raide, pas besoin de plus de VFPs qu'au tour précédent
      if (Math.abs(endPitch0) < Math.abs(p.pitch) && p.lastV !== null && p.lastV !== undefined && rule.vLo > p.lastV) { R.notes.push("Transition VFP exception: " + p.lastV + " VFP" + (p.lastV > 1 ? "s" : "") + " last turn (6.1.4)"); rule.vLo = p.lastV; }
      if (e.rate !== "Free") {
        const x1 = e.ng ? 0 : lowExtra(p, band, e.rate, s, !pull); if (x1) R.giftedLow = true;
        const r2 = decelRate(e.rate, s), d = (turnDecel(p, r2) + x1) * e.steps * k2;
        addD(d, pull ? "pt" : "pu", (e.ng ? "NG " : "") + e.rate + " transition, " + e.steps + " step" + (e.steps > 1 ? "s" : "") + " × " + num(turnDecel(p, r2) + x1) + (x1 ? " (+1 below the minimum speed, 5.8)" : "") + (r2 !== e.rate ? " (" + r2 + " decel at speed " + fmt1(s) + ", 5.5.1)" : "") + " (4.2, 6.1.4)");
        R.transDecel = d;
      }
      R.gUse.push({ rate: e.rate === "Free" ? "EZ" : e.rate, ng: e.ng, n: e.steps });
      R.transTxt = (pull ? "pull " : "push ") + (e.ng ? "NG " : "") + e.rate + "(" + e.steps + ")Transition to " + attLabel(endPos, invSide(endPos) || ((endPos === 3 || endPos === 9) && (sInv !== !!e.rv))) + " (FATT " + e.code + ")";
    } else if (auto) R.transTxt = auto.why;
    else R.transTxt = "None, " + attLabel(sPos, sInv);
    R.stall = stall; R.comp = comp;
    // FPs permis sans transition : Standard Altitude Change Table (6.2)
    if (!rule) {
      const st = Math.abs(auto ? endPitch0 : p.pitch);
      if (st === 0) rule = { vLo: 0, vHi: 0 };
      else if (st === 1) rule = { vLo: 0, vHi: Math.min(fps - 1, Math.max(1, dn1(fvt(fps, 0)))) };   // shallow : 0, 1 ou >1 à 1/4, au moins un HFP
      else if (st === 2) rule = { vLo: Math.min(1, fps), vHi: up1(fvt(fps, 2)) };
      else rule = { vLo: Math.floor(fps / 2) + 1, vHi: fps };
      rule.vLo = Math.max(0, Math.min(fps, rule.vLo)); rule.vHi = Math.max(rule.vLo, Math.min(fps, rule.vHi)); rule.first = null; rule.sign = 0;
      if (auto) { const dive = (auto ? endPitch0 : p.pitch) < 0; rule.vLo = rule.vHi = dive ? rule.vHi : 0; }   // décroché : piqué maxi, pas de VFP en montée
    }
    R.vLo = rule.vLo; R.vHi = rule.vHi; R.rule = rule;
    R.hMin = fps - rule.vHi; R.hMax = fps - rule.vLo;
    const vDir = rule.sign || Math.sign(endPitch0) || Math.sign(p.pitch);
    R.vDir = vDir;
    if (auto) mv = Object.assign({}, mv, { trans: "keep", end: "", lines: [rule.vHi ? { h: 0, v: rule.vHi, act: "fly" } : null, fps - rule.vHi ? { h: fps - rule.vHi, v: 0, act: "fly" } : null].filter(Boolean) });
    // ---- turn stall (4.6, 4.6.1) ---- volontaire (une ligne « tstall »), forcé (rythme d'un virage reporté trop élevé pour la nouvelle
    //  vitesse : dès le début) ou reporté (cs.ts FPs restants). La page calcule les FPs de la ligne : VFPs d'abord (mini en montée, maxi en
    //  piqué), puis HFPs. Erreur de rythme (virage ou transition trop lent : R.tsOffer, bouton de l'onglet) ou volontaire : le 1er FP est celui du virage illégal, perdu, avec le decel et les contrôles de ce rythme.
    let TS = null;
    const tsIdx = mv.lines.findIndex(L => L.act === "tstall");
    R.tsRates = RATES.slice(1).filter(r => { const m = rateMin(p, band, r, false); return m === null || s < m; });
    if (!auto) {
      const need = cs.turn && !cs.ts ? rateMin(p, band, cs.turn.rate, cs.turn.ng) : null;
      if (cs.ts) TS = { carried: true, total: cs.ts, skip: 0 };
      else if (unbLow || (need !== null && s < need)) {
        R.tsNeed = unbLow ? "unbalanced power, start speed " + fmt1(s) + " below the minimum speed " + fmt1(stallS) : "carried " + (cs.turn.ng ? "NG " : "") + cs.turn.rate + " turn needs speed " + fmt1(need) + ", start speed " + fmt1(s);
        if (!mv.ts) { R.tsRoll = true; err("turn stall: " + R.tsNeed + " — roll before moving (4.6)"); }
        else TS = { fresh: true, skip: 0 };
      } else if (tsIdx >= 0) {
        if (!R.tsRates.length && !mv.lines[tsIdx].slip) err("turn stall: fast enough for every turn rate, no deliberate turn stall (4.6)");
        else if (!mv.ts) { R.tsRoll = true; err("turn stall: roll its duration and stall-rolling before going on (4.6.1)"); }
        else TS = { fresh: true, deliberate: true, skip: 1 };
      } else if (mv.ts) err("turn stall declared and rolled: add its « Turn stall » line (4.6)");
      if (TS) {
        const tl = mv.lines[tsIdx] || {}, start = !TS.deliberate || tl.tr;   // en turn stall dès le départ, ou transition ratée
        if (tsIdx < 0 || (!TS.deliberate && tsIdx > 0)) { err("turn stall: it must be the first line of this move (4.6.1)"); R.tsFirst = true; TS = null; }
        else if (mv.lines.filter(L => L.act === "tstall").length > 1) { err("only one « Turn stall » line"); TS = null; }
        else {
          if (start && trans) err("no transition in a move that starts in a turn stall (4.6.1)");
          else if (trans && trans.e.rv) err("turn stall: not with a transition that needs a reversal (no maneuvers, 4.6.1)");
          if (TS.fresh) TS.total = tsDur(p, mv.ts, s);
          const prev = mv.lines.slice(0, tsIdx), sum = k => prev.reduce((t, L) => t + Math.max(0, Math.round(+L[k] || 0)), 0), v0 = sum("v"), left = fps - sum("h") - v0;
          TS.n = Math.max(0, Math.min(left, TS.skip + TS.total)); TS.left = TS.total - Math.max(0, TS.n - TS.skip);
          const v = vDir ? Math.min(TS.n, Math.max(0, (vDir > 0 ? rule.vLo : rule.vHi) - v0)) : 0;
          mv = Object.assign({}, mv, { lines: mv.lines.map((L, i) => i === tsIdx ? Object.assign({}, L, { v, h: TS.n - v }) : L) });
        }
      }
    } else if (cs.ts) R.notes.push("Turn stall ended by the " + (stall ? "stall" : "loss of control") + " (4.5.1)");
    R.tsLeft = TS ? TS.left : 0; R.tsDone = !!TS;
    // ---- attitude de départ : decel de montée / accel de piqué de la fiche (4.1, 4.2) ----
    if (p.pitch > 0 && a) addD((boost && a.climbDecelB != null ? a.climbDecelB : a.climbDecel) * k2, "ca", "start attitude is a climb: ADC climb decel (4.2)");
    if (p.pitch < 0 && a) addA(boost && a.diveAccelB != null ? a.diveAccelB : a.diveAccel, "da", "start attitude is a dive: ADC dive accel (4.1)");
    const wm = dmgOf(p).windmill;
    Object.keys(p.eng || {}).forEach(i => { const g = p.eng[i], nm = engName(p, engState(p)[i - 1] || { i, side: "C" });
      if (g.so && g.so.turn === state.turn) R.notes.push("Shutting off " + nm + ": D10 " + g.so.d + (g.so.d <= 7 ? " ≤ 7, stopped from the start of next turn" : " > 7, no effect, try again next turn") + " (11.3)");
      if (g.ft && g.ft.turn === state.turn) R.notes.push("Feathering the propeller of " + nm + ": D10 " + g.ft.d + (g.ft.d <= 7 ? " ≤ 7, feathered from the start of next turn" : " > 7, windmilling for good") + " (11.3)"); });
    if (wm) addD(2 * wm, "wm", "engine out: windmilling propeller" + (wm > 1 ? "s, 2 × " + wm : "") + " (11.3)");
    if (+mv.brakes && /dive brakes/i.test((a && a.notes) || "")) addD(clamp(+mv.brakes, 5, 10), "db", "dive brakes (4.2)");
    // ---- configuration (16.3.1) : un seul des deux systèmes par tour ; decel selon le changement de réglage des volets
    //  (manœuvre : 1 ; atterrissage, en gardant ou en sortant : 1 + 1/2 vitesse de départ ; en y entrant : 1) et du train
    //  (sorti ou en transit : 1/2 vitesse de départ, − 1/3 vitesse maxi atteignable déjà fait dans maxAttain) ; pilote
    //  Gifted : decel des volets annulé (pas celui du train, non listé dans cette exception, 16.3.1)
    if (flapTarget(p) !== (p.flaps || "") && gearTarget(p) !== (p.gear || "")) err("only flaps or gear may transit in the same turn, not both (16.3.1)");
    if (hasFlaps(p)) {
      const oldF = p.flaps || "", newF = flapTarget(p);
      if (flapsJammed(p) && newF !== oldF) err("flaps are jammed: stuck in the current setting (16.3.1)");
      let fd = 0, why = "";
      if (oldF === "land") { fd = 1 + fvt(s, 2); why = "landing flaps staying in, or transiting out of, the landing setting: 1 + 1/2 start speed in decel (16.3.1)"; }
      else if (newF === "land") { fd = 1; why = "flaps transiting to the landing setting: 1 decel (16.3.1)"; }
      else if (oldF === "mvr" || newF === "mvr") { fd = 1; why = "wing flaps, maneuver setting: in, transiting to, or out of (5.8.1, 16.3.1)"; }
      if (fd && p.gifted) { R.notes.push("Gifted pilot: flap decel waived (16.3.1)"); fd = 0; }
      if (fd) addD(fd * k2, "fl", why);
      // ---- survitesse (16.3.1) : volets endommagés si la vitesse de DÉPART dépasse la vitesse mini LISTÉE (non ajustée)
      //  + 2.0 (réglage atterrissage) ou + 3.0 (réglage manœuvre / combat) ; une seule fois (pas de cumul, jam in place).
      //  Comme R.oilStarve (3.6) : simulate() ne pose qu'un drapeau de résultat, posé en vrai (p.crits) seulement à
      //  l'Apply (05e-onglet-mv.js) — simulate() tourne aussi en aperçu, avant toute décision du joueur.
      if (!flapsJammed(p)) {
        const rawMin = perfRaw(p, band, "min"), over = oldF === "land" || newF === "land" ? 2 : oldF === "mvr" || newF === "mvr" ? 3 : null;
        // volets de combat au réglage manœuvre : seulement au-delà de la vitesse maxi listée en palier (pas de limite à part sur les fiches)
        const cf = over === 3 && combatFlaps(p), lim = cf ? perfRaw(p, band, "max") : rawMin === null ? null : rawMin + over;
        if (lim !== null && over !== null && s > lim) { R.flapsOverspeed = over; R.notes.push("Speed " + fmt1(s) + (cf ? " > max listed level speed " + fmt1(lim) + " (combat flaps):" : " > listed min. +" + fmt1(over) + ":") + " flaps damaged, jam in place, no more benefit, normal decel still applies (16.3.1)"); }
      }
    }
    if (gearActive(p)) {
      const gd = fvt(s, 2); if (gd) addD(gd * k2, "gr", "landing gear " + (gearTrail(p) ? "trailing (gear / flap systems hit)" : "down or in transit") + ": 1/2 start speed in decel (16.3.1)");
      // ---- survitesse (16.3.1) : train endommagé si la vitesse de départ dépasse la vitesse mini listée + 3.0 (landing
      //  incident, pas modélisé) ; même principe que R.flapsOverspeed ci-dessus, posé en vrai seulement à l'Apply.
      if (!count(p, "Landing gear damaged")) {
        const rawMin = perfRaw(p, band, "min");
        if (rawMin !== null && s > rawMin + 3) { R.gearOverspeed = true; R.notes.push("Speed " + fmt1(s) + " > listed min. +3.0: landing gear damaged (landing incident, 16.3.1)"); }
      }
    }

    // ---- F. vol standard pur vertical (6.2) et MC (6.1.3) : changement imposé par l'attitude de DÉPART, appliqué au début ----
    const planV = mv.lines.reduce((t, L) => t + Math.max(0, Math.round(+L.v || 0)), 0), planH = mv.lines.reduce((t, L) => t + Math.max(0, Math.round(+L.h || 0)), 0);
    const pureV = !auto && Math.abs(p.pitch) === 3 && Math.abs(endPitch0) === 3 && fps > 0 && planV === fps && planH === 0;
    R.pureV = pureV;
    let mc = 0;
    const sSt = Math.abs(p.pitch);
    if (stall && s < 1) mc = -3;
    else if (sSt === 1) mc = up1(fvt(fps, 1)); else if (sSt === 2) mc = up1(fvt(fps, 2)); else if (sSt === 3 && !pureV) mc = up1(fvt(fps, 1));
    if (sSt && !(stall && s < 1)) mc *= Math.sign(p.pitch);
    R.mc = mc * 100;
    let pos = { c: p.c, r: p.r, hex2: p.hex2 ? { c: p.hex2.c, r: p.hex2.r } : null }, head = p.head, bank = p.bank, alt = p.alt;
    R.track.push({ c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, b: bank });
    // MC tout de suite, ou « continu » (6.1.3) : 1 ou 2 incréments par FP à partir du premier (mv.mcc)
    const mcRate = !auto && mc && fps ? clamp(Math.round(+mv.mcc || 0), 0, 2) : 0;
    let mcLeft = mcRate ? mc : 0;
    const mcStep = k => { const d = Math.sign(mcLeft) * Math.min(Math.abs(mcLeft), k); mcLeft -= d; alt += d * 100; };
    R.mcRate = mcRate;
    if (mcRate) R.notes.push("MC taken continuously, " + mcRate * 100 + " ft per FP from the first FP (6.1.3)");
    if (mc && !mcRate) { alt += mc * 100; R.track.push({ c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, b: bank }); }

    // ---- G. les lignes du mouvement ----
    let roll = cs.roll ? Object.assign({}, cs.roll, { carried: true, cf: cs.roll.fps, h: 0, v: 0 }) : null;
    let turn = cs.turn ? Object.assign({}, cs.turn, { prog: cs.turn.fps, paid: true, carried: true }) : null;
    let slip = cs.slip ? Object.assign({}, cs.slip, { prog: cs.slip.fps, paid: true, carried: true, ready: cs.slip.fps >= slipNeed(p, s) }) : null;
    if (TS && !TS.deliberate && (turn || slip || (roll && TS.fresh))) { R.notes.push("Turn stall: carried turn" + (slip ? ", slip" : "") + (roll && TS.fresh ? " and roll" : "") + " lost (4.6.1)"); turn = slip = null; if (TS.fresh) roll = null; }
    if ((auto) && (roll || turn || slip)) { R.notes.push((stall ? "Stalled" : "Compressibility") + ": carried roll / turn / slip lost (4.5.1)"); roll = turn = slip = null; }
    if (ng && turn && !turn.ng) { R.notes.push("NG transition: positive-G turn carry lost (6.5)"); turn = null; }
    if (pull && turn && turn.ng) { R.notes.push("pull transition: NG turn carry lost (6.1.4)"); turn = null; }
    //  cycle du « split » repris du tour précédent (5.2) : rien n'est en cours ni payé ; perdu si autre chose qu'un virage vient d'abord
    if (!turn && cs.cyc && !TS && !auto && !(cs.cyc.ng ? pull : ng)) turn = { rate: cs.cyc.rate, dir: cs.cyc.dir, ng: cs.cyc.ng, prog: 0, paid: false, second: true, cyc: true };
    // stall : bank D10 (≤ 6 : LV ou IV ; 7+ : un pas à gauche si impair, à droite si pair)
    if (stall) {
      const b0 = bank; bank = ooc.bankRoll <= 6 ? (isInv(bank) ? 3 : 0) : norm6(bank + (ooc.bankRoll % 2 ? -1 : 1));
      R.notes.push("Stall bank D10 " + ooc.bankRoll + ": " + BANKS[b0] + " to " + BANKS[bank] + " (4.5.1)");
    }
    R.etFac = 0; R.snaps = 0; R.slipKind = cs.slip && !auto ? (cs.slip.kind === "slip" ? "slip" : "skid") : "";
    R.rateMax = Math.max(turn ? RATES.indexOf(turn.rate) : -1, trans ? Math.max(0, RATES.indexOf(trans.e.rate)) : -1);
    const vertical = Math.abs(endPitch0) === 3, intoVertBad = trans && vertical && Math.abs(p.pitch) !== 3 && (trans.e.rate === "Free" || trans.e.rate === "EZ" || trans.e.steps > 1);
    const halfUp = up1(fvt(fps, 2));
    let undo = null, anyInv = false, abandons = 0, used = 0, hTot = 0, vTot = 0, maneuvers = 0, lastFace = false, rvDone = false, freeDone = false;
    let everUpright = !sInv, sameSide = bank === 1 || bank === 2 ? 1 : bank === -1 || bank === -2 ? -1 : 0, posTurns = 0, ngTurns = 0, ngUprightFac = 0, invPosFac = 0;
    const startSide = sameSide;
    const turnTot = { pos: 0, ng: 0 };
    const seq = [];
    const chartS = (() => {                                     // 5.5 : steep / vertical tout le tour, ou pull inversé ≥ 2 pas → vitesse −1.0
      if (s < 2) return s;
      const path = []; if (trans) for (let k = 0; k <= trans.e.steps; k++) path.push(trans.dir === "pull" ? (sPos + k) % 12 : (sPos - k + 12) % 12); else path.push(sPos);
      if (path.every(i => Math.abs(ATT_PITCH[i]) >= 2)) { R.steepBonus = "steep / vertical attitudes all turn"; R.chartPfx = "s"; return s - 1; }
      if (!noGrav && pull && trans.e.steps >= 2 && sInv && (invSide(trans.endPos) || ((trans.endPos === 3 || trans.endPos === 9) && !trans.e.rv))) { R.steepBonus = "inverted pull transition with gravity, all turn FPs with the wings inverted"; R.chartPfx = "g"; return s - 1; }
      return s;
    })();
    R.chartS = chartS;
    const grav = R.chartPfx === "g"; let upTurn = false;           // 5.5 : un FP de virage ailes à l'endroit (ou un facing fait une fois le roulis fini à l'endroit) = plus de bonus
    // notation « s » / « g » (5.5, demande de l'utilisateur 13/12/2026, « notation utilisée pour que tout le monde comprenne ») :
    //  préfixe collé devant le code de rythme (« sBT », « gTT ») partout où ce rythme de VIRAGE est écrit — signale que son
    //  nombre de FPs requis vient de la lecture au TURN_CHART à vitesse −1.0 (chartS), pas de la vitesse réelle du tour.
    const chartPfx = R.chartPfx || "";
    const cap = rateCap(p, band, s);
    const capped = (r, ngT) => RATES.indexOf(r) + (ngT ? 1 : 0) > cap && !(r === "EZ" && !ngT);
    const capTxt = r => r + " rate not allowed: flight controls damaged, " + RATES[cap] + " at most this move (Combat Tables page 2)";
    const legalRate = (r, ngT) => {
      if (capped(r, ngT)) return false;
      if (r === "EZ" && !ngT) return true;
      if ((r === "BT" || r === "ET") && dmgOf(p).noBT) return false;
      const m = rateMin(p, band, r, ngT); return m !== null && s >= m && !!chartEntry(chartS, r);
    };
    if (turn && turn.cyc && !legalRate(turn.rate, turn.ng)) turn = null;        // cycle seul, aucun virage en cours : rien à continuer
    if (turn && !R.tsNeed && !legalRate(turn.rate, turn.ng)) {                // vitesse changée : rythme permis le plus proche au-dessous
      const lower = RATES.slice(0, RATES.indexOf(turn.rate)).reverse().find(r => legalRate(r, turn.ng)) || "EZ";
      R.notes.push("Carried " + turn.rate + " turn: rate not allowed at the new speed, continued at " + lower); turn.rate = lower;
    }
    // virage trop lent : l'erreur reste affichée, mais la page propose de le jouer en turn stall (4.6, « Oops ») ; renvoie toujours false
    const offerTs = (i, rate, isNG) => { const m = rateMin(p, band, rate, isNG); if (!R.tsOffer && (m === null || s < m)) R.tsOffer = { i, rate, ng: !!isNG }; return false; };
    const sideOf = d => d === "L" ? -1 : 1;
    const lowX = r => { const x = lowExtra(p, band, r, s, false); if (x) R.giftedLow = true; return x; };   // +1 decel par 30° sous la mini (5.8, 13.3)
    const lowTxt = r => lowExtra(p, band, r, s, false) ? " +1 below the minimum speed (5.8, 13.3)" : "";
    const bankDir = () => bank < 0 ? "L" : bank > 0 && bank < 3 ? "R" : "";   // 5.1 : IL / LB à gauche, RB / IR à droite, LV / IV : pas de virage
    function abandonTurn(why) {
      if (!turn || (!turn.prog && !turn.paid)) { turn = null; return; }
      abandons++; if (abandons > 1) err("only one declared or carried turn may be abandoned per game turn (5.2)");
      R.notes.push((turn.carried ? "Carried " : "") + (turn.ng ? "NG " : "") + turn.rate + turn.dir + " turn abandoned" + (why ? " (" + why + ")" : "") + ", " + turn.prog + " FP lost (5.2)");
      turn = null;
    }
    function face(n, dir) {
      const old = scr(head);
      head = ((head + n * sideOf(dir)) % 12 + 12) % 12;
      if (pos.hex2 && !parallelAt(pos, head)) pos = shiftToSide(pos, old, sideOf(dir));
      lastFace = dir;
    }
    // 5.2, virage ET roulis sur une même ligne (« 1H/1V RL 1/3 BTL 2/2 L30 to N », une manœuvre = une ligne) quand le roulis prend
    //  moins de FPs que le virage : L.rn = FPs du roulis, > 0 les derniers de la ligne, < 0 les premiers ; la ligne est jouée en
    //  deux parties, réunies ensuite en une seule ligne du tableau et du Log
    const parts = [];
    mv.lines.forEach((L, i) => {
      const h = Math.max(0, Math.round(+L.h || 0)), v = Math.max(0, Math.round(+L.v || 0)), k = Math.abs(Math.round(+L.rn || 0)), n = h + v;
      if (!/^roll[LR]$/.test(L.act || "") || !L.rate || !k || k >= n) { parts.push([L, i, ""]); return; }
      const n1 = L.rn > 0 ? n - k : k, h1 = Math.min(h, n1), A = { h: h1, v: n1 - h1 }, B = { h: h - h1, v: v - (n1 - h1) };
      const R1 = { act: L.act, rate: L.rate }, T1 = { act: "turn", rate: L.rate };
      // 6.6 : « TIFF » posé sur une ligne de virage + roulis fusionnée — porté par la partie qui paie RÉELLEMENT le 1er
      //  30° du virage (celle qui le déclenche), pas forcément celle qui termine le facing ; rn>0 : c'est la partie
      //  « turn » (A, en tête) ; rn<0 : c'est la partie « roll » (A aussi, en tête, puisqu'elle porte L.rate et déclenche
      //  le virage dans la branche « rolling », 05d, avant même que la partie « turn » (B) ne s'exécute)
      if (L.rn > 0) parts.push([Object.assign(A, T1, { fac: 0, tiff: L.tiff, mid: 1 }), i, ""], [Object.assign(B, R1, { tfac: L.tfac || 0 }), i, "end"]);
      else parts.push([Object.assign(A, R1, { tiff: L.tiff, mid: 1 }), i, ""], [Object.assign(B, T1, { fac: L.tfac || 0 }), i, "start"]);
    });
    // virage arrivé au bout de ses FPs sans facing choisi (5.2) : écrit « HT 3/3 — no facing taken » (et non « 5/3 ») ; averti
    //  à la fin seulement si aucun facing ne suit (une ligne fusionnée fait son facing dans sa 2e partie, L.mid)
    let noFac = null;
    parts.forEach(([L, i, join]) => {
      const h = Math.max(0, Math.round(+L.h || 0)), v = Math.max(0, Math.round(+L.v || 0)), n = h + v, act = L.act || "fly";
      const out = { h, v, act, txt: "", errs: [] };
      const lerr = t => { out.errs.push(t); err("line " + (i + 1) + ": " + t); };
      const noFacTxt = x => L.mid ? "" : " — no facing taken" + (x ? " (" + x + " FP" + (x > 1 ? "s" : "") + " beyond)" : "") + ": choose the facing (5.2)";
      const noFacWarn = (j, r) => { if (!noFac) noFac = { i: j, rate: r }; };
      const zero = act === "rv" || act === "free";
      lastFace = false;
      if (!n && !zero) lerr("no FP on this line");
      if (n && zero) lerr("this action uses no FP: put the FPs on other lines");
      const turning = act === "turn" ? bankDir() : act === "ngturn" ? (bankDir() ? (bankDir() === "L" ? "R" : "L") : "") : "";
      const playH = () => { for (let k = 0; k < h; k++) {
        const nx = stepFrom(pos, scr(head));
        if (!nx) { lerr("off the map" + (flyRandom(p) ? " (random flight: bring all aircraft back first, Map tab, Shift)" : "")); break; }
        mcStep(mcRate); pos = nx; seq.push("H"); R.track.push({ c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, fp: true, trn: turning, b: bank });
      } };
      if (act !== "tstall") playH();
      if (v) {
        if (!vDir) lerr("VFPs are not allowed in level flight without a transition (3.6)");
        if (mcLeft && vDir * mcLeft < 0 && v) lerr("VFPs opposite to the mandatory change: only once the whole MC is taken (6.1.3)");
        for (let k = 0; k < v; k++) { mcStep(mcRate); alt += vDir * 300; seq.push("V"); R.track.push({ c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, fp: true, trn: turning, b: bank }); }
      }
      if (act === "tstall") playH();                             // turn stall : les VFPs d'abord (4.6.1)
      const before = used;
      used += n; hTot += h; vTot += v;
      const rolling = ["rollL", "rollR", "snapL", "snapR"].includes(act);
      if (auto && act !== "fly") lerr("no turns, rolls or maneuvers while " + (stall ? "stalled (4.5.1)" : "in compressibility (4.7)"));
      // 5.1 : un roulis (même reporté) peut être abandonné à tout moment, sauf un snap roll (7.0) ; le roulis partiel doit être
      //  « défait » (autant de FPs à faire autre chose, ou à rouler en sens inverse) avant un roulis dans l'autre sens
      const dropRoll = why => { R.notes.push((roll.carried ? "Carried " : "") + (roll.snap ? "snap " : "") + "roll " + roll.dir + " abandoned after " + roll.fps + " FP" + (roll.fps > 1 ? "s" : "") + why + " (5.1): " + roll.fps + " FP" + (roll.fps > 1 ? "s" : "") + " of other actions or of rolling back undo it"); undo = { dir: roll.dir, left: roll.fps }; roll = null; };
      if (act === "tstall" && TS && TS.deliberate) {
        if (roll || turn || slip) R.notes.push("Turn stall: " + [turn && "turn", roll && "roll", slip && "slip / skid"].filter(Boolean).join(", ") + " in progress lost (4.6.1)");
        roll = turn = slip = undo = null;
      }
      if (roll && !rolling && act !== "tstall") { if (roll.snap) lerr("a snap roll may not be abandoned: finish it first (7.0)"); else dropRoll(""); }
      if (undo && !rolling) { undo.left -= n; if (undo.left <= 0) undo = null; }
      if (slip && !slip.ready && !["slipL", "slipR", "skid", "skidturn"].includes(act)) { R.notes.push((slip.carried ? "Carried " : "") + "slip / skid set-up abandoned (5.4)"); slip = null; }
      if (turn && !["turn", "ngturn", "rv", "free"].includes(act) && !rolling) abandonTurn("");
      let txt = "";
      // 6.6 : signale, une fois la ligne traitée (out.tiff plus bas), qu'un facing gratuit a été consommé ICI — sert à
      //  réafficher « TIFF » sur l'autre moitié d'une ligne fusionnée virage + roulis (5.2) quand ce moteur-ci les sépare
      //  en deux parties (parts, plus haut) et que celle qui a payé le decel n'est pas celle gardée dans le texte final
      let tiffUsedThisLine = false;
      if (act === "tstall") {
        if (!TS) txt = "TS";
        else if (TS.carried) txt = "TS " + n + " FP" + (n > 1 ? "s" : "") + " (continued" + (TS.left ? ", " + TS.left + " more next turn" : ", ended") + ")";
        else {
          const t = mv.ts, rate = L.rate || "";
          txt = "TS" + (TS.deliberate && rate ? "(" + (L.ng ? "NG " : "") + rate + (L.tr ? " transition" : "") + ")" : "") + " D5=" + t.d5 + " " + t.dir + " D5=" + t.rf;
          if (TS.deliberate) {
            if (!bankDir() && !L.tr) lerr("turn stall: it starts with an illegal turn, bank first (4.6)");
            else if (L.ng ? !(s < (rateMin(p, band, rate, true) === null ? 99 : rateMin(p, band, rate, true))) : !R.tsRates.includes(rate)) lerr("turn stall: choose a turn rate that is illegal at this speed (" + R.tsRates.join(", ") + ", 4.6)");
            else {
              const dr = decelRate(rate, s), td = turnDecel(p, dr);
              addD((td === undefined || td === null ? turnDecel(p, RATES.slice().reverse().find(r => { const q = turnDecel(p, r); return q !== undefined && q !== null; })) + 1 : td) * k2, rate.toLowerCase(), (L.ng ? "NG " : "") + rate + (L.tr ? " transition" : " turn") + " tried: action lost, its first decel kept (4.6)");
              R.tsUse = [{ rate, ng: !!L.ng, n: 1 }];              // contrôles d'overstress / GLOC de l'action illégale
              if (rate === "ET") R.et = true;
            }
          }
          if (!n) lerr("turn stall: no FP left for it in this move, put it earlier");
          const rf = Math.min(t.rf, TS.total), need = Math.max(1, bankNeed(p, s, t.dir) - 1), b0 = bank, steps = Math.floor(rf / need);
          addD(5, "ts", "turn stall (4.6.1)"); addD(rf, "ts", "stall-rolling, " + rf + " FP" + (rf > 1 ? "s" : "") + " (4.6.1)");
          for (let k = 0; k < steps; k++) {                       // roulis de décrochage au rythme du snap ; en vertical, 90° de facing chacun
            bank = norm6(bank + sideOf(t.dir));
            if (vertical) { face(3, endPitch0 > 0 ? (t.dir === "L" ? "R" : "L") : t.dir); lastFace = "N"; }
          }
          if (rf % need) roll = { dir: t.dir, snap: false, fps: rf % need, h: 0, v: 0, start: used, carried: true };
          if (b0 !== bank) txt += ", stall-roll " + BANKS[b0] + " to " + BANKS[bank] + (vertical ? ", facing " + HEADINGS[head] : "");
          R.notes.push((TS.deliberate ? (L.slip ? "Turn stall (" + (L.ng ? "NG " : "") + rate + (L.tr ? " transition" : " turn") + " below its minimum speed): " : "Deliberate turn stall: ") : "Turn stall (" + R.tsNeed + "): ") + "D5 " + t.d5 + modTxt(tsMod(p)) + " (pilot) = " + TS.total + " FP" + (TS.total > 1 ? "s" : "") + (t.d5 + tsMod(p) > TS.total ? " (at most twice the speed)" : "") +
            "; stall-rolling " + (t.dir === "L" ? "left" : "right") + " " + rf + " FP" + (rf > 1 ? "s" : "") + " at " + need + " per bank step" + (TS.left ? "; " + TS.left + " FP" + (TS.left > 1 ? "s" : "") + " of turn stall next turn" : "") + " (4.6.1)");
        }
      } else if (rolling) {
        const dir = act.endsWith("L") ? "L" : "R", snap = act.startsWith("snap"), target = norm6(bank + sideOf(dir));
        const sameSideRoll = target !== 0 && target !== 3 && Math.sign(target) === Math.sign(bank) && bank !== 3;
        // 6.6 : « TIFF » posé directement sur une ligne de roulis qui déclenche ET termine un virage EN ELLE-MÊME (pas de
        //  ligne « Turn » à part pour le facing, 5.2) — même conditions et même sens que sur une ligne « Turn » normale ;
        //  sert les deux points de charge de CETTE branche (30° de départ plus bas, 30° « extra » du tfac plus loin).
        let tiffLeft = 0;
        if (L.tiff && sameSideRoll && !snap) {
          const steepPath = trans && (() => { for (let k = 0; k <= trans.e.steps; k++) { const q = trans.dir === "pull" ? (sPos + k) % 12 : (sPos - k + 12) % 12; if (Math.abs(ATT_PITCH[q]) >= 2) return true; } return false; })();
          const tiffDir = pull ? bankDir() : (bankDir() === "L" ? "R" : "L");
          if (freeDone) lerr("one free facing only (6.6)");
          else if (!trans || trans.e.steps < 2 || !steepPath) lerr("TIFF: transition of 2 or more steps into, through or out of steep or vertical attitudes (6.6)");
          else if (!startSide || Math.sign(bank) !== startSide) lerr("TIFF: banked left or right to the same side all the move (6.6)");
          else if (used <= halfUp) lerr("TIFF: only after an FP in the second half of the move (after FP " + halfUp + ", 6.6)");
          else if (tiffDir !== bankDir()) lerr("TIFF: this transition's free facing is to the " + (tiffDir === "L" ? "left" : "right") + " here, not combinable with this turn (6.6)");
          else tiffLeft = 1;
        }
        const chargeTurn = (amt, key2, msg) => {
          if (tiffLeft > 0) { tiffLeft--; freeDone = true; tiffUsedThisLine = true; return 0; }
          addD(amt, key2, msg); return amt;
        };
        // 5.2 : roulis entre LB et IL (ou RB et IR) : ces FPs peuvent AUSSI déclencher un nouveau virage dans le sens du
        //  bank (pas seulement continuer un virage déjà en cours) ; rythme choisi sur la ligne elle-même (L.rate)
        if (turn && !turn.prog && !turn.paid && !turn.carried && sameSideRoll && !snap && L.rate && L.rate !== turn.rate) turn = null;   // virage fini : le suivant prend son propre rythme
        if (turn && turn.cyc && !turn.prog && !turn.paid && !L.rate) turn = null;   // cycle repris seul : un roulis sans rythme choisi ne commence pas de virage
        if (grav && turn && !turn.prog && !turn.paid && !L.rate) turn = null;       // 5.5 : virage fini sur le dos, puis roulis vers l'endroit sans nouveau virage
        const upBefore = !isInv(bank);
        if (!turn && sameSideRoll && !snap && L.rate) {
          if (pureV) lerr("pure vertical flight: no turning, only vertical rolls (5.3)");
          else if (ng) lerr("positive-G turns are not allowed with an NG transition (6.5)");
          else if (L.rate === "ET" && p.pq === "Recruit") lerr("recruits may not use the ET rate (13.1)");
          else if (capped(L.rate, false)) lerr(capTxt(L.rate));
          else if (!legalRate(L.rate, false)) offerTs(i, L.rate, false) || lerr(L.rate + " rate not allowed at speed " + fmt1(s) + " in band " + band + (L.rate === "EZ" ? "" : " (minimum " + (rateMin(p, band, L.rate, false) === null ? "–" : fmt1(rateMin(p, band, L.rate, false))) + ", 5.2)"));
          else turn = { rate: L.rate, dir: bankDir(), ng: false, prog: 0, paid: false, second: false };
        }
        if (turn && !(sameSideRoll && !snap && !turn.ng && turn.dir === bankDir())) abandonTurn(target === 0 || target === 3 ? "rolling toward " + BANKS[target] : "rolled");
        else if (turn) {
          if (!turn.paid) {                                        // virage déclenché par ce roulis : payer son decel maintenant
            const dr = decelRate(turn.rate, s), dd = (turnDecel(p, dr) + lowX(turn.rate)) * k2, key = turn.rate.toLowerCase();
            turnTot.pos += chargeTurn(dd, key, turn.rate + " turn, 30°, started by rolling" + (dr !== turn.rate ? " (" + dr + " decel at speed " + fmt1(s) + ", 5.5.1)" : "") + lowTxt(turn.rate) + " (4.2, 5.2)");
            turn.paid = true; posTurns++; R.rateMax = Math.max(R.rateMax, RATES.indexOf(turn.rate));
          }
          turn.prog += n;                                          // 5.2 : roulis entre LB et IL (ou RB et IR) compté pour le virage
        }
        if (roll && roll.dir !== dir) { if (roll.snap) lerr("a snap roll to the " + (roll.dir === "L" ? "left" : "right") + " is in progress: it may not be abandoned (7.0)"); else dropRoll(", rolling back"); }
        // roulis en sens inverse d'un roulis abandonné : ses premiers FPs le défont
        let nr = n, undoTxt = "";
        if (!roll && undo && undo.dir !== dir) { const u = Math.min(nr, undo.left); undo.left -= u; nr -= u; undoTxt = "undo R" + undo.dir + " " + u + " FP" + (u > 1 ? "s" : ""); if (undo.left <= 0) undo = null; }
        else if (!roll && undo && undo.dir === dir) undo = null;
        if (roll && roll.dir !== dir) { /* snap roll en cours : erreur déjà signalée */ }
        else if (!nr) txt = undoTxt;
        else {
          if (!roll) {
            roll = { dir, snap, fps: 0, h: 0, v: 0, start: before };
            if (snap && dmgOf(p).noSnap) lerr("no snap rolls: ailerons or rudder hit");
            if (snap) {
              const cls = (a && a.cls) || "F";
              if (p.pq === "Recruit") lerr("recruits may not snap roll (13.1)");
              if (/^H/.test(cls)) lerr("H class may not snap roll (7.0)");
              else if (/^M/.test(cls) && !/^MF/.test(cls) && !p.gifted) lerr("M class may not snap roll unless the pilot is gifted (7.0, 13.3)");
              if (bankNeed(p, s, dir) <= 1) lerr("snap roll: banking FPs already 1 (7.0)");
              addD(3 * k2, "sn", "snap roll (7.0)"); maneuvers++;
            }
          } else if (snap !== roll.snap) lerr("a roll started may not be changed into a snap roll (7.0)");
          const need = Math.max(1, bankNeed(p, s, roll.dir) - (roll.snap ? 1 : 0));
          roll.fps += nr; roll.h += Math.min(h, nr); roll.v += Math.max(0, nr - h);
          //  roulis reporté qui a déjà assez de FPs (vitesse plus basse ce tour) : encore un FP à jouer, comme un virage (5.2)
          if (roll.fps > Math.max(need, (roll.cf || 0) + 1)) lerr("the roll needs " + need + " FP" + (need > 1 ? "s" : "") + " (Banking FPs" + (roll.snap ? " − 1, snap roll" : "") + "): put the other FPs on another line");
          const done = roll.fps >= need;
          txt = (undoTxt ? undoTxt + ", " : "") + (roll.snap ? "S" : "") + "R" + roll.dir + " " + Math.min(roll.fps, need) + "/" + need;
          if (done) {
            const b0 = bank; bank = norm6(bank + sideOf(roll.dir)); txt += " to " + BANKS[bank];
            // roll vertical (5.3) : en vertical, le roulis change le facing (montée : sens opposé au roulis ; piqué : même sens)
            const vf = Math.max(0, Math.round(+L.fac || 0));
            if (vertical && vf) {
              const maxF = roll.v === 0 ? 1 : roll.h === 0 ? 3 : 2, fdir = endPitch0 > 0 ? (roll.dir === "L" ? "R" : "L") : roll.dir;
              if (p.pq === "Recruit" && !mv.rndPlan) lerr("recruits may not do vertical rolls (13.1)");
              else if (roll.carried) lerr("normal roll carry may not be used for a vertical roll (5.3)");
              else if (vf > maxF) lerr("vertical roll: " + (maxF * 30) + "° at most (" + (maxF === 1 ? "only HFPs" : maxF === 2 ? "HFPs and VFPs" : "only VFPs") + " in the roll, 5.3)");
              else if (intoVertBad && roll.start < halfUp) lerr("transitioned to vertical at Free / EZ rate or with more than one step: no vertical roll FPs in the first half of the move (first " + halfUp + " FPs, 5.3)");
              else {
                face(vf, fdir); txt += ", VR " + fdir + (30 * vf) + " to " + HEADINGS[head];
                if (L.keep === "back") { bank = b0; txt += ", bank back to " + BANKS[bank]; }
                maneuvers++;
              }
            }
            roll = null;
          }
        }
        if (grav && turn && (upBefore || !isInv(bank))) upTurn = true;
        if (turn && sameSideRoll && !snap) {    // virage déclenché ou continué par ce roulis (5.2) ; turn n'a survécu à
          // l'abandon ci-dessus que si turn.dir === bankDir() — vrai aussi bien en "entrant" (LB→IL) qu'en "sortant"
          // (IL→LB) d'un même côté, alors que le roulis LUI-MÊME change de lettre (RL puis RR) entre les deux (5.1) : ne
          // plus comparer à `dir` (lettre de CE roulis), sans rapport avec le sens du virage en cours (bankDir()).
          const E = chartEntry(chartS, turn.rate), req = E ? splitReq(E, turn) : null;
          // un virage ET un roulis écrits sur la même ligne d'un texte collé (« HT 3/3 L30 to SSW RR 3/3 to LB ») : pas de ligne
          //  « Turn » à part pour porter le facing (le roulis a déjà pris tous les FPs disponibles) — exécuté ici à la place,
          //  dès que le virage est terminé (L.tfac, posé par la fusion du texte collé, 05t-check-move.js, ou choisi dans l'onglet
          //  Maneuver)
          const td = turn.dir, tfac = Math.max(0, Math.round(+L.tfac || 0));   // td : sens du virage, pas la lettre du roulis (IL → LB se roule à droite, en virage à gauche)
          if (tfac && E && req !== null && turn.prog >= req) {
            const maxFac = E.deg ? E.deg / 30 : 1, dr2 = decelRate(turn.rate, s), dd2 = (turnDecel(p, dr2) + lowX(turn.rate)) * k2, key2 = turn.rate.toLowerCase();
            if (tfac > maxFac) lerr(E.deg ? "at most " + E.deg + "° per FP at this rate and speed (5.2)" : "one 30° facing per " + req + " FP" + (req > 1 ? "s" : "") + ": put the next one on another line (5.2)");
            else {
              for (let k = 1; k < tfac; k++) turnTot.pos += chargeTurn(dd2, key2, turn.rate + " turn, extra 30°" + lowTxt(turn.rate) + " (4.2)");
              if (isInv(bank)) invPosFac += tfac;
              face(tfac, td); noFac = null;
              R.gUse.push({ rate: turn.rate, ng: false, n: tfac });
              if (turn.rate === "ET") R.etFac += tfac;
              txt += (txt ? ", " : "") + (tiffUsedThisLine ? "TIFF " : "") + chartPfx + turn.rate + td + " " + req + "/" + req + " " + td + (30 * tfac) + " to " + HEADINGS[head] + (tiffUsedThisLine ? " (6.6)" : "");
              turn = { rate: turn.rate, dir: td, ng: false, prog: 0, paid: false, second: splitNext(E, turn) };
              maneuvers++;
            }
          } else if (req !== null && turn.prog >= req) {
            txt += (txt ? ", " : "") + chartPfx + turn.rate + td + " turn " + req + "/" + req + noFacTxt(turn.prog - req);
            noFacWarn(i, turn.rate);
          } else {
            txt += (txt ? ", " : "") + chartPfx + turn.rate + td + " turn " + turn.prog + "/" + (req === null ? "?" : req) +
              (tfac ? " — turn in progress, facing after " + (req === null ? "?" : req) + " FP" + (req > 1 ? "s" : "") + " (carried if the move ends, 5.2)" : "");
          }
        }
      } else if (act === "turn" || act === "ngturn") {
        const isNG = act === "ngturn", rate = L.rate || "EZ", fac = Math.max(0, Math.round(+L.fac || 0));
        const dir = isNG ? (bankDir() === "L" ? "R" : bankDir() === "R" ? "L" : "") : bankDir();
        const cls = (a && a.cls) || "F";
        R.rateMax = Math.max(R.rateMax, RATES.indexOf(rate));
        if (!dir) lerr("wings LV or IV: bank first (5.1)");
        else if (pureV) lerr("pure vertical flight: no turning, only vertical rolls (5.3)");
        else if (isNG && pull) lerr("NG turns are not allowed with a pull transition (5.9)");
        else if (!isNG && ng) lerr("positive-G turns are not allowed with an NG transition (6.5)");
        else if (isNG && (p.pq === "Recruit" || p.pq === "Green")) lerr("only regular or veteran pilots may do NG turns (5.9, 13.1)");
        else if (isNG && !/^(F|L|MF)/.test(cls)) lerr("NG turns: F, L or MF class only (5.9)");
        else if (isNG && rate === "ET") lerr("NG turns: up to the BT rate (5.9)");
        else if (capped(rate, isNG)) lerr(capTxt(rate));
        else if (!legalRate(rate, isNG)) offerTs(i, rate, isNG) || lerr((isNG ? "NG " : "") + rate + " rate not allowed at speed " + fmt1(s) + " in band " + band + (rate === "EZ" && !isNG ? "" : " (minimum " + (rateMin(p, band, rate, isNG) === null ? "–" : fmt1(rateMin(p, band, rate, isNG))) + (isNG ? ", one rate higher for NG" : "") + ", 5.2)"));
        else if (p.pq === "Recruit" && rate === "ET") lerr("recruits may not use the ET rate (13.1)");
        else {
          if (turn && (turn.dir !== dir || turn.rate !== rate || !!turn.ng !== isNG)) {
            if (turn.prog || turn.paid) abandonTurn(turn.dir !== dir ? "other direction" : "new rate " + rate); else turn = null;
          }
          if (isNG && slip) { R.notes.push("NG turn started: slip / skid carry lost (5.9)"); slip = null; }
          if (!turn) turn = { rate, dir, ng: isNG, prog: 0, paid: false, second: false };
          // 6.6 : « TIFF » posé sur une ligne de virage normale (pas sur une ligne « free » à part) — un des 30° de
          //  CE virage ne coûte pas de decel, combiné au virage plutôt que pris seul ; même conditions et même sens
          //  (pull → sens du virage normal « turn » ; push → sens du virage NG « ngturn ») que l'action « free » plus bas.
          let tiffLeft = 0;
          if (L.tiff) {
            const steepPath = trans && (() => { for (let k = 0; k <= trans.e.steps; k++) { const q = trans.dir === "pull" ? (sPos + k) % 12 : (sPos - k + 12) % 12; if (Math.abs(ATT_PITCH[q]) >= 2) return true; } return false; })();
            const tiffDir = pull ? bankDir() : (bankDir() === "L" ? "R" : "L");
            if (freeDone) lerr("one free facing only (6.6)");
            else if (!trans || trans.e.steps < 2 || !steepPath) lerr("TIFF: transition of 2 or more steps into, through or out of steep or vertical attitudes (6.6)");
            else if (!startSide || Math.sign(bank) !== startSide) lerr("TIFF: banked left or right to the same side all the move (6.6)");
            else if (used <= halfUp) lerr("TIFF: only after an FP in the second half of the move (after FP " + halfUp + ", 6.6)");
            else if (tiffDir !== dir) lerr("TIFF: this transition's free facing is to the " + (tiffDir === "L" ? "left" : "right") + " here, not combinable with this " + (isNG ? "NG " : "") + "turn (6.6)");
            else tiffLeft = 1;
          }
          const chargeTurn = (amt, key2, msg) => {
            if (tiffLeft > 0) { tiffLeft--; freeDone = true; tiffUsedThisLine = true; return 0; }
            addD(amt, key2, msg); return amt;
          };
          const E = chartEntry(chartS, rate), dr = decelRate(rate, s), dd = (turnDecel(p, dr) + (isNG ? 0 : lowX(rate))) * k2, key = (isNG ? "n" : "") + rate.toLowerCase();
          const dtxt = (isNG ? "NG " : "") + rate + " turn" + (dr !== rate ? " (" + dr + " decel at speed " + fmt1(s) + ", 5.5.1)" : "") + (isNG ? "" : lowTxt(rate));
          if (!turn.paid) { turnTot[isNG ? "ng" : "pos"] += chargeTurn(dd, key, dtxt + ", 30° (4.2)"); turn.paid = true; }
          turn.prog += n; if (grav && !isInv(bank)) upTurn = true;
          const req = splitReq(E, turn);
          txt = (isNG ? "NG " : "") + chartPfx + rate + dir + " " + Math.min(turn.prog, req) + "/" + req;
          if (!fac && turn.prog >= req) { txt += noFacTxt(turn.prog - req); noFacWarn(i, (isNG ? "NG " : "") + rate); }
          if (fac) {
            const maxFac = E.deg ? E.deg / 30 : 1;
            if (turn.prog < req) txt += " — turn in progress, facing after " + req + " FP" + (req > 1 ? "s" : "") + " (carried if the move ends, 5.2)";
            else if (fac > maxFac) lerr(E.deg ? "at most " + E.deg + "° per FP at this rate and speed (5.2)" : "one 30° facing per " + req + " FP" + (req > 1 ? "s" : "") + ": put the next one on another line (5.2)");
            else {
              for (let k = 1; k < fac; k++) turnTot[isNG ? "ng" : "pos"] += chargeTurn(dd, key, dtxt + ", extra 30° (4.2)");
              if (!isNG && isInv(bank)) invPosFac += fac;
              if (isNG && !isInv(bank)) ngUprightFac += fac;
              face(fac, dir); noFac = null;
              R.gUse.push({ rate, ng: isNG, n: fac });
              if (rate === "ET") R.etFac += fac;
              txt = (tiffUsedThisLine ? "TIFF " : "") + (isNG ? "NG " : "") + chartPfx + rate + dir + " " + req + "/" + req + " " + dir + (30 * fac) + " to " + HEADINGS[head] + (tiffUsedThisLine ? " (6.6)" : "");
              turn = { rate, dir, ng: isNG, prog: 0, paid: false, second: splitNext(E, turn) };
              maneuvers++;
            }
          }
          if (isNG) ngTurns++; else posTurns++;
          if (rate === "ET") R.et = true;
        }
      } else if (["slipL", "slipR", "skid", "skidturn"].includes(act)) {
        const kind = act.startsWith("slip") ? "slip" : act;
        const side = kind === "slip" ? (act === "slipL" ? "L" : "R") : (bank < 0 ? "R" : "L");
        if (ng) lerr("no slips or skids with an NG transition (5.4)");
        else if (dmgOf(p).noSlip) lerr("rudder knocked out: no slips or skids");
        else if (isInv(bank)) lerr("slips need an upright bank (LV, LB or RB), skids LB or RB (5.4)");
        else if (kind !== "slip" && !bank) lerr("wings level: only slips (5.4)");
        else if (kind === "slip" && bank && sideOf(side) !== Math.sign(bank)) lerr("banked: slip toward the bank, or skid away from it (5.4)");
        else {
          if (slip && (slip.kind !== kind || slip.side !== side)) { R.notes.push("slip / skid set-up changed: the first one is abandoned (5.4)"); slip = null; }
          if (!slip) {
            slip = { kind, side, prog: 0 };
            const base = kind === "skidturn" ? "BT" : "HT";
            let d = legalRate(base, false) ? turnDecel(p, base) : null;
            if (d === null) { const hi = RATES.slice().reverse().find(r => legalRate(r, false)) || "EZ"; d = turnDecel(p, hi) + 1; }
            addD(d * k2, kind === "slip" ? "ss" : kind === "skid" ? "sk" : "st", (kind === "slip" ? "slip" : kind === "skid" ? "skid" : "skid with facing change") + " started (5.4)");
            maneuvers++;
          }
          const need = slipNeed(p, s);
          slip.prog += n; slip.ready = slip.prog >= need;
          txt = SLIP_PBEM[kind] + side + (kind === "skidturn" ? " (facing)" : "") + " " + Math.min(slip.prog, need) + "/" + need;
        }
      } else if (act === "exec") {
        if (!slip || !slip.ready) lerr("no slip or skid ready to execute (set-up FPs not met, 5.4)");
        else if (h !== 1 || v !== 0) lerr("the slip or skid is executed with one HFP (5.4): 1H on this line");
        else {
          const back = R.track[R.track.length - 2], from = back && { c: back.c, r: back.r, hex2: back.hex2 };
          const nx = back && slipStep(from, scr(head), sideOf(slip.side));
          if (!nx) lerr("off the map");
          else { pos = nx; R.track[R.track.length - 1] = { c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, fp: true, trn: "", b: bank }; }
          txt = "X" + SLIP_PBEM[slip.kind] + slip.side;
          if (L.drop) {                                          // 5.4 : slip du côté du bank, 100 ft au choix (accel de piqué normal)
            if (slip.kind !== "slip" || !bank) lerr("losing 100 ft: only when executing a slip with the wings banked (5.4)");
            else { alt -= 100; R.track[R.track.length - 1].alt = alt; txt += ", -100 ft"; }
          }
          if (slip.kind === "skidturn") { if (+L.fac !== 0) { face(1, bankDir()); txt += " 30" + bankDir() + " to " + HEADINGS[head]; } else txt += " 0" + slip.side; }
          slip = null;
        }
      } else if (act === "rv") {                                // reversal obligatoire du code FATT (6.4)
        const rv = trans && trans.e.rv;
        if (!rv) lerr("no mandatory reversal in this transition (optional reverse: « End of move »)");
        else if (rvDone) lerr("only one reversal");
        else {
          const lim = rvLimit(rv, fps), k = used;
          const okT = rv.when === "at start" ? k === 0 : rv.when === "at end" ? k === fps : rv.when === "by" ? k >= 1 && k <= lim : rv.when === "from" ? k >= lim : k > lim;
          if (!okT) lerr(rvText(rv) + (lim !== null ? " (FP " + lim + " of " + fps + ")" : "") + ": this reversal comes after FP " + k + " (6.4)");
          const banked = bank !== 0 && bank !== 3, fac = banked ? (+L.fac === 4 ? 4 : 5) : 6;
          // LV / IV (6.4.1) : « may rotate either way » — le joueur choisit (L.dir), sans effet sur le cap (180°) mais sur
          //  le décalage de côté d'hex (face(), shiftToSide) si l'avion est sur un côté d'hex
          const dir = banked ? (pull ? bankDir() : (bankDir() === "L" ? "R" : "L")) : (L.dir === "L" ? "L" : "R");
          face(fac, dir); bank = flipBank(bank); rvDone = true; maneuvers++;
          if (!banked) lastFace = "N";
          txt = "REV " + (30 * fac) + dir + " to " + HEADINGS[head] + ", bank " + BANKS[bank];
        }
      } else if (act === "free") {                              // facing induit par la transition (6.6)
        const steepPath = trans && (() => { for (let k = 0; k <= trans.e.steps; k++) { const q = trans.dir === "pull" ? (sPos + k) % 12 : (sPos - k + 12) % 12; if (Math.abs(ATT_PITCH[q]) >= 2) return true; } return false; })();
        const dir = pull ? bankDir() : (bankDir() === "L" ? "R" : "L");
        if (freeDone) lerr("one free facing only (6.6)");
        else if (!trans || trans.e.steps < 2 || !steepPath) lerr("free facing: transition of 2 or more steps into, through or out of steep or vertical attitudes (6.6)");
        else if (!startSide || !bankDir() || Math.sign(bank) !== startSide) lerr("free facing: banked left or right to the same side all the move (6.6)");
        else if (used <= halfUp) lerr("free facing: only after an FP in the second half of the move (after FP " + halfUp + ", 6.6)");
        else { face(1, dir); freeDone = true; txt = "TIF " + dir + "30 to " + HEADINGS[head] + " (6.6)"; }
      }
      // bank pendant le tour : vol inversé tout le tour (3.6), même côté pour le facing gratuit (6.6)
      if (!isInv(bank)) everUpright = true; else anyInv = true;
      if (bank === 0 || bank === 3 || Math.sign(bank) !== startSide) sameSide = 0;
      if (lastFace) { const t = R.track[R.track.length - 1]; Object.assign(t, { c: pos.c, r: pos.r, hex2: pos.hex2, head, trn: lastFace === "N" ? "" : lastFace, b: bank }); }
      if (act === "snapL" || act === "snapR") R.snaps++;
      if (["slipL", "slipR", "skid", "skidturn", "exec"].includes(act)) R.slipKind = act.startsWith("slip") || (act === "exec" && !/^XSk/.test(txt)) ? (R.slipKind === "skid" ? "skid" : "slip") : "skid";
      R.lastFaceDir = lastFace && lastFace !== "N" ? lastFace : "";
      out.txt = txt; out.pos = { c: pos.c, r: pos.r, hex2: pos.hex2 }; out.head = head; out.alt = alt; out.tiff = tiffUsedThisLine;
      if (join) {                                                // 2e partie : réunie à la ligne commencée (roulis écrit d'abord)
        const o = R.lines.pop();
        out.h += o.h; out.v += o.v; out.act = mv.lines[i].act; out.errs = o.errs.concat(out.errs);
        // 6.6 : si « TIFF » a été payé sur la 1re partie (dont le texte complet n'est pas forcément gardé) et que c'est
        //  la 2e qui termine le facing, lui reporter le préfixe/suffixe ici ; les deux sens de fusion sont concernés :
        //  rn>0 (join="end", 1re = virage fac:0, 2e = roulis + tfac, texte de la 2e gardé en entier) et rn<0
        //  (join="start", 1re = roulis + rate, 2e = virage + fac, texte de la 1re nettoyé puis celui de la 2e ajouté)
        if (o.tiff && !tiffUsedThisLine) txt = "TIFF " + txt.replace(/ \(6\.6\)$/, "") + " (6.6)";
        out.txt = txt = join === "end" ? txt : o.txt.replace(/, [sg]?(?:EZ|TT|HT|BT|ET)[LR] turn .*$/, "") + (txt ? ", " + txt : "");
      }
      out.note = (zero ? "" : (out.h && out.v ? out.h + "H/" + out.v + "V" : out.h ? out.h + "H" : out.v + "V") + (txt ? " " : "")) + txt + " (" + pName(pos) + ")";
      R.lines.push(out);
    });
    if (noFac) warn("line " + (noFac.i + 1) + ": the " + noFac.rate + " turn has its FPs but no facing was taken: choose the facing on that line, otherwise the aircraft does not change heading (5.2)");
    if (mcLeft) mcStep(99);                                          // FPs encore à placer : le reste du MC
    // ---- H. contrôles de fin : FPs, VFPs du code, ordre en deux parties, reversal ----
    if (used !== fps) err("the lines use " + used + " FP" + (used > 1 ? "s" : "") + ", " + fps + " to play: all full FPs must be expended (3.5)");
    else {
      if (vTot < rule.vLo || vTot > rule.vHi) err((trans ? trans.e.label + " transition (" + trans.e.code + ")" : "Standard Altitude Change Table, " + attLabel(sPos, sInv)) + ": " +
        (rule.vLo === rule.vHi ? rule.vLo + " VFP" + (rule.vLo > 1 ? "s" : "") : rule.vLo + " to " + rule.vHi + " VFPs") + " with " + fps + " FPs, the lines have " + vTot + " (6.1, 6.2)");
      if (rule.first && rule.first.n && !TS) {
        const T = rule.first.type, idx = seq.findIndex(x => x !== T);
        if (idx >= 0 && idx < rule.first.n) err("two-part code: the first " + rule.first.n + " FP" + (rule.first.n > 1 ? "s" : "") + " must be " + (T === "H" ? "HFPs" : "VFPs") + " (6.1.1)");
      }
    }
    if (trans && trans.e.rv && !rvDone) err("this transition needs a mandatory reversal (" + rvText(trans.e.rv) + "): add a « Reversal » line (6.4)");
    // ---- I. fin du mouvement : corrections NG / inversé (5.5, 5.9), OC (6.1.3), reverse optionnel (6.4), HFP gratuit (6.2) ----
    let endPos2 = endPos, fixFt = 0;
    // nez un pas vers la terre, d'après le bank de FIN (un roulis a pu passer à l'endroit / à l'envers) : push à l'endroit, pull inversé
    const earthStep = i => { const q = attOf(ATT_PITCH[i], bank); return q === 9 ? 9 : isInv(bank) ? (q + 1) % 12 : (q + 11) % 12; };
    const invLevelTurn = !trans && !auto && p.pitch === 0 && invPosFac > 0;
    const fixFac = ngUprightFac + (invLevelTurn ? invPosFac : 0);
    R.fixNeed = fixFac ? (ngUprightFac ? "upright NG turns (5.9)" : "inverted level turns (5.5)") : "";
    if (fixFac) {
      if (mv.fix === "alt") { fixFt = -Math.min(fixFac, up1(fvt(fps, 1))) * 100; R.fixTxt = "lose " + (-fixFt) + " ft (100 ft per 30°, at most 1/3 of the FPs)"; }
      else {
        endPos2 = earthStep(endPos2);
        R.fixTxt = "nose one step toward the earth, to " + attLabel(endPos2, isInv(bank)) + " (no cost)";
      }
      R.notes.push("After " + R.fixNeed + ": " + R.fixTxt);
      alt += fixFt;
      if (fixFt) R.track.push({ c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, b: bank });
    }
    if (TS && TS.fresh) { endPos2 = earthStep(endPos2); R.notes.push("End of the move in which the turn stall started: nose one step toward the earth, to " + attLabel(endPos2, isInv(bank)) + ", no decel (4.6.1)"); }
    const endPitch = ATT_PITCH[endPos2];
    // OC permis par l'attitude de fin (Standard Altitude Change Table) ; « no OC+ », « Max OC– » des codes FATT
    const eSt = Math.abs(endPitch);
    let ocUp = 0, ocDn = 0;
    if (pureV || (eSt === 0)) { const q = up1(fvt(fps, 0)); ocUp = q; ocDn = q; }
    else { const q = dn1(fvt(fps, [0, 1, 2, 1][eSt])); if (endPitch > 0) ocUp = q; else ocDn = q; }
    if ((trans && trans.e.noOcUp) || invLevelTurn || auto || R.tsLeft) ocUp = 0;   // encore en turn stall à la fin : pas d'OC en montée, maxi vers le bas sinon (4.6.1)
    const ocForced = (trans && trans.e.maxOcDown) || ((auto || R.tsLeft) && endPitch <= 0);
    R.ocUp = ocUp * 100; R.ocDn = ocDn * 100; R.ocForced = ocForced;
    let oc = Math.round(+mv.oc || 0);
    if (ocForced) oc = -ocDn * 100;
    if (oc > ocUp * 100) err("optional altitude change: up to " + (ocUp ? "+" + ocUp * 100 + " ft" : "no climb") + " (6.1.3)");
    if (oc < -ocDn * 100) err("optional altitude change: down to " + (ocDn ? "−" + ocDn * 100 + " ft" : "no descent") + " (6.1.3)");
    alt += oc;
    // reverse optionnel (6.4) : fin en vertical, plus de VFPs que d'HFPs, pas de reversal obligatoire ; 180° (LV, IV) ou 120 / 150° ;
    //  vers le bank (pull, ou sans transition) ou à l'opposé (push) ; le bank passe à l'envers
    const endM = mv.end || "";
    if (pureV && mv.freeH) {
      if (s < 3) err("free HFP in pure vertical flight: speed 3.0 or more (6.2)");
      else { const nx = stepFrom(pos, scr(head)); if (nx) { pos = nx; R.track.push({ c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, b: bank }); R.endTxt = "Free HFP (pure vertical, 6.2)"; } }
    } else if (mv.freeH) err("free HFP: only in pure vertical flight (all FPs as VFPs, 6.2)");
    if (/^or/.test(endM)) {
      const deg = +endM.slice(2), banked = bank !== 0 && bank !== 3;
      if (Math.abs(endPitch) !== 3) err("optional reverse: end attitude must be vertical (6.4)");
      if (vTot <= hTot) err("optional reverse: more VFPs than HFPs needed (6.4)");
      if (trans && trans.e.rv) err("optional reverse: not with a mandatory reversal (6.4)");
      if (auto || R.tsLeft) err("optional reverse: not while out of control (6.4)");
      if (!banked && deg !== 180) err("bank " + BANKS[bank] + ": the reverse is 180° (6.4.1)");
      if (banked && deg === 180) err("banked: the reverse is 120° or 150° (6.4.1)");
      // LV / IV (6.4.1) : sens au choix du joueur (mv.endDir), onglet Maneuver
      const dir = banked ? ((trans && !pull) ? (bankDir() === "L" ? "R" : "L") : bankDir()) : (mv.endDir === "L" ? "L" : "R");
      face(deg / 30, dir); bank = flipBank(bank);
      R.endTxt = (R.endTxt ? R.endTxt + ", " : "") + "Optional reverse " + deg + dir + " to " + HEADINGS[head] + ", bank " + BANKS[bank];
      R.track.push({ c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, b: bank });
    }
    if (oc) R.track.push({ c: pos.c, r: pos.r, hex2: pos.hex2, alt, head, b: bank });
    if (R.track.length) R.track[R.track.length - 1].b = bank;   // le dernier point du tour reflète toujours le bank final (ruban, 04-scene.js)
    const vChange = alt - p.alt - oc - mc * 100 - fixFt;
    const gr = alt <= groundAt(pos) ? Object.assign({}, pos, { alt }) : hitGround(R.track);
    if (gr) { R.crash = true; warn("ground level reached at " + posName(gr) + ", " + altName(gr.alt) + ": the aircraft crashes (16.1)"); R.notes.push("Ground level reached at " + posName(gr) + ": crashed (16.1)"); }
    if (pureV && mv.lines.some(L => L.act === "turn" || L.act === "ngturn")) err("pure vertical flight: no turning, only vertical rolls (5.3)");
    // ---- J. vol inversé tout le tour (3.6), effets NG (4.3.1, 6.5) ----
    const invAll = sInv && !everUpright && isInv(bank);
    let ngEff = ng || ngTurns > 0;
    if (invAll && !pull && !posTurns) {
      ngEff = true;
      if (p.pitch === 0 && !trans) addD(3, "inv", "inverted level flight all the turn without pull transition or positive-G turn (3.6)");
      R.notes.push("Inverted all the turn without a pull transition or positive-G turn: negative-G effects (3.6)");
    }
    R.ng = ngEff; R.anyInv = anyInv || sInv || isInv(bank);
    // ---- K. reports pour le tour suivant ----
    const ncs = { turn: null, roll: null, slip: null, notes: cs.notes.slice(), idle: false, ng: 0, dd: 0, comp: comp, gloc: cs.gloc ? cs.gloc - 1 : 0 };
    if (turn && (turn.prog || turn.paid)) {
      const E = chartEntry(chartS, turn.rate), req = E ? splitReq(E, turn) : 99;
      if (turn.carried && turn.prog >= req && !parts.some(([L]) => L.act === "turn" || L.act === "ngturn")) warn("carried turn met its FP requirement: it must face or be abandoned this move (5.2)");
      if (turn.prog) ncs.turn = { fps: turn.prog, ng: turn.ng, rate: turn.rate, dir: turn.dir, second: turn.second };
    }
    //  écriture (convention des joueurs, 21/12/2026) : « HT 2/2 L30 to W » ; la lettre du côté (« HTL 1/2 ») seulement pour le virage reporté au tour suivant
    let side1 = !!ncs.turn;
    R.lines.slice().reverse().forEach(L => {
      const t0 = L.txt || "", M = [...t0.matchAll(/(^|[ ,])([sg]?(?:EZ|TT|HT|BT|ET))[LR](?= (?:turn )?\d+\/[\d?])/g)]; let t = t0;
      M.reverse().forEach(m => { if (side1) { side1 = false; return; } const i = m.index + m[0].length - 1; t = t.slice(0, i) + t.slice(i + 1); });
      if (t !== t0) { L.txt = t; if (L.note) L.note = L.note.split(t0).join(t); }
    });
    const sideNow = !bank || bank === 3 ? "" : bank < 0 ? "L" : "R";
    if (turn && !turn.prog && !turn.paid && turn.second && sideNow && (turn.dir === sideNow) === !turn.ng) {   // facing fini avec le mouvement : le cycle continue au tour suivant (5.2)
      ncs.cyc = { ng: !!turn.ng, rate: turn.rate, dir: turn.dir };
      R.notes.push("Split FP turn cycle carried: the smaller number may be used for the first " + (turn.ng ? "NG " : "") + turn.rate + turn.dir + " facing of the next move (5.2)");
    }
    if (TS) { ncs.ts = TS.left; if (!TS.left && p.pq === "Recruit") { ncs.conf = true; R.notes.push("Recruit confused by the turn stall: random flight next turn (4.6.1)"); } }
    if (roll) ncs.roll = { fps: roll.fps, dir: roll.dir, snap: roll.snap };
    if (slip) ncs.slip = { fps: slip.prog, kind: slip.kind, side: slip.side };
    if (ngEff) {
      ncs.ng = (cs.ng || 0) + 1;
      if (noFI(p)) { ncs.idle = true; R.notes.push("No F.I. engine and negative-G effects: idle power forced next turn (4.3.1)"); }
      if (ncs.ng > 3) { R.oilStarve = true; R.notes.push("Negative-G effects " + ncs.ng + " turns in a row: engine oil starvation, one step power loss critical hit (3.6)"); }
    }
    if (R.ddNeed && mv.dd && !mv.dd.destroyed) ncs.dd = (cs.dd || 0) + 1;
    R.carry = carryText(ncs);
    // arc de tir à la fin du mouvement (Combat Tables) : en virage si le dernier FP a changé le facing ou si un virage est reporté
    if (/^or/.test(endM)) R.fofDir = bank && bank !== 3 ? (bank < 0 ? "L" : "R") : "";
    else R.fofDir = R.lastFaceDir || (ncs.turn ? ncs.turn.dir : "");
    // ---- L. contrôles après le mouvement (5.6, 5.7) : overstress, black / red out ; faits à « Apply » ----
    const D0 = dmgOf(p), weak = D0.sev || sparHits(p) || tailHits(p);
    const osRate = u => u.rate === "ET" || (u.ng && u.rate === "BT") || (weak && (u.rate === "BT" || (u.ng && ["HT", "BT"].includes(u.rate))));
    const glocRate = u => u.rate === "ET" || (u.ng && u.rate === "BT") || ((p.pq === "Recruit" || p.wia) && (u.rate === "BT" || (u.ng && u.rate === "HT")));
    const gAll = R.gUse.concat(R.tsUse || []);
    R.osN = gAll.filter(osRate).reduce((t, u) => t + u.n, 0);
    R.glocN = gAll.filter(glocRate).reduce((t, u) => t + u.n, 0);
    R.redOut = R.gUse.some(u => u.ng && (u.rate === "BT" || ((p.pq === "Recruit" || p.wia) && u.rate === "HT")));
    if (D0.sev && gAll.some(u => u.rate === "ET" || (u.ng && u.rate === "BT"))) { R.destroyed = true; R.notes.push("Severely damaged and ET or NG-BT rate used: aircraft destroyed (5.6)"); }
    else if (R.osN) R.notes.push("Overstress check at « Apply » (% ≥ 95: damage, 5.6)");
    if (R.glocN) R.notes.push((R.redOut ? "Red-out" : "Black-out") + " check for each crewman at « Apply » (% ≥ 95, 5.7)");
    if (R.et) R.notes.push("ET rate used: no gun fire or stores release this turn (5.2)");
    if (ngEff && (ng || ngTurns)) R.notes.push("NG rates used: no tracking shots, long bursts or defensive fire; fixed guns +30 (5.9, 6.5)");
    // becs (5.8) ou pilote Gifted (13.3) : vitesse réduite utilisée (palier, virage, transition) → +15 au tir ce tour (universalMods) ;
    //  un virage reporté du tour précédent (decel déjà payé) compte aussi ; annulé par les volets (lowExtra, 5.8.1)
    R.giftedLow = !!(R.giftedLow || (slatLow && !flapsBenefit(p)) || R.gUse.some(u => !u.ng && u.rate !== "EZ" && lowExtra(p, band, u.rate, s, false)));
    if (R.giftedLow && !slatLow) R.notes.push((hasSlats(p) ? "Slats" : "Gifted pilot") + " used below the adjusted minimum turn speed: +15 to shots this turn (5.8, 13.3)");
    // ---- M. transition : crédit de decel (6.1.4) — la moitié du pull (push) compte pour les virages positifs (NG) ----
    if (R.transDecel && (pull ? turnTot.pos : turnTot.ng)) {
      const cr = Math.min(fvt(R.transDecel, 2), pull ? turnTot.pos : turnTot.ng);
      addA(cr, "tc", "transition decel credit: half the " + (pull ? "pull" : "push") + " decel toward " + (pull ? "turn" : "NG turn") + " decel (6.1.4)");
    }
    // ---- N. altitude : accel de piqué / decel de montée par 100 ft (4.1, 4.2), sur le changement net (MC, VFPs, OC) ----
    const per100 = per100Of(s), upFt = Math.max(0, alt - p.alt), downFt = Math.max(0, p.alt - alt);
    if (upFt) addD(upFt / 100 * per100 * k2, "cl", "climb " + upFt + " ft × " + per100 + " per 100 ft at speed " + fmt1(s) + " (4.2)");
    if (downFt) addA(downFt / 100 * per100, "d", "dive " + downFt + " ft × " + per100 + " per 100 ft at speed " + fmt1(s) + " (4.1)");
    // ---- O. vitesse de fin (4.3, 4.4) ----
    if (isGlider(a)) addD(1.5, "m", "glider (17.6)");
    if (bayDecel(p)) addD(1, "bb", "bomb bay doors open or moving (12.0)");
    if (D0.decel) addD(D0.decel, "dm", D0.decel + " × « +1 Decel » critical hit");
    if (p.acc > 0) addA(p.acc, "c", "accel carry (4.3)");
    if (p.acc < 0) addD(-p.acc, "c", "decel carry (4.3)");
    const A = R.acc.reduce((t, x) => t + x.v, 0), Dd = R.dec.reduce((t, x) => t + x.v, 0), net = A - Dd;
    let steps5 = net >= 0 ? Math.floor(net / 5 + 1e-9) : -Math.floor(-net / 5 + 1e-9), rem = Math.round((net - steps5 * 5) * 10) / 10;
    let end = s + steps5 * 0.5;
    const diving = p.pitch < 0 || endPitch < 0;
    R.forfeit = 0;
    if (!diving && maxL !== null && s <= maxL + 1e-9) {           // 4.4 : pas au-delà de la maxi atteignable sans piqué au départ ou à la fin
      if (end > maxL) { R.forfeit = Math.round(((end - maxL) * 10 + Math.max(0, rem)) * 10) / 10; end = maxL; rem = 0; }
      else if (Math.abs(end - maxL) < 1e-9 && rem > 0) { R.forfeit = rem; rem = 0; }
    }
    if (end < 0) { end = 0; rem = 0; }
    Object.assign(R, { A, D: Dd, net, dSpeed: end - s, rem, end, endAlt: alt, endHead: head, endBank: bank, endPos: pos, endPitch, endAtt: endPos2, vChange, oc, hTot, vTot });
    // formation fixe (8.5.1) : limites de vol ; dépassées → hors de formation ce tour et le suivant (et vol flexible pour de bon si leader)
    if (typeof inFixed === "function" && inFixed(p, initOf())) {
      const w = fixedLimits(p, R);
      if (w.length) { R.fixViol = w; warn("fixed formation limits exceeded (" + w.join(", ") + "): out of formation this turn and the next" + (wingmenOf(p).length ? "; as a leader, his flight becomes a flexible formation for good" : "") + " (8.5.1)"); }
    }
    if (R.forfeit) R.notes.push("Accel past the max attainable speed " + fmt1(maxL) + " forfeit (" + num(R.forfeit) + "): no dive at the start or end of the move (4.4)");
    // ---- hammerhead (7.0) : déclarable si le tour finit en montée verticale à la vitesse mini ajustée ± 0.5 ----
    const hhMinS = perfVal(p, bandOf(R.endAlt), "min");
    R.hhOk = !R.stall && !R.tsLeft && !R.spin && !R.comp && !R.recovered && !R.crash && !R.destroyed && R.endPitch === 3 && hhMinS !== null && Math.abs(R.end - hhMinS) <= 0.5 + 1e-9 && !dmgOf(p).rudder;
    if (R.hhOk && mv.hh) R.carry = (R.carry ? R.carry + " " : "") + "HH";
    loadLimits(p, R, mv, err);                                   // réacteurs, bombes en soute (05rd)
    landLimits(p, R, mv, err);                                   // poser (16.3, 05re)
    towLimits(p, R, mv, err);                                    // remorquage (17.6, 05rh)
    surpLimits(p, R, mv, err);                                   // avion surpris (14.6, 32.3.2)
    if (upTurn) {                                                // 5.5 : « must start and end all turning FPs with the wings in an inverted bank »
      const R2 = simulate(p, true);
      R2.warns.unshift("no « turn with gravity » bonus: a turn FP or its facing is made with the wings upright. Finish the turn inverted, before the FP that completes the roll (5.5)");
      return R2;
    }
    return R;
  }

  // ---- ligne de position de fin, texte du Log ----
  function endLineOf(p, R) {
    const q = Object.assign({}, p, { c: R.endPos.c, r: R.endPos.r, hex2: R.endPos.hex2, head: R.endHead, alt: R.endAlt, speed: R.end, half: R.newHalf,
      acc: R.rem, pitch: R.endPitch, bank: R.endBank, mcarry: R.carry });
    return lineOf(q);
  }
  // Formule au format « PBEM move and firing formats » : (0.0p+0.0d+0.0c+0.0da)-(0.0cl+0.0c+0.0os+0.0tr-0.0TrCr)= 0.0-0.0= 0.0
  //  puis « 0.0 speed 0.0 carry ». Abréviations du PDF : accel p, d, c, da ; decel c, tr, ca, cl, m (inversé et divers), t (virages),
  //  mv (manœuvres : slip, skid, snap), os (overspeed) ; le crédit de transition (6.1.4) est retranché des decels (« -TrCr »).
  const PBEM_KEY = k => /^n?(ez|tt|ht|bt|et)$/.test(k) ? "t" : ({ pt: "tr", pu: "tr", iovs: "os", ss: "mv", sk: "mv", st: "mv", sn: "mv", wm: "m", wa: "m", ts: "m", inv: "m", db: "m", dm: "m", tc: "TrCr" })[k] || k;
  const PBEM_ACC = ["p", "d", "c", "da"], PBEM_DEC = ["cl", "c", "os", "tr", "ca", "t", "mv", "m"];
  function formula(R) {
    if (R.sfr && R.sfrTxt) return R.sfrTxt;
    const group = (L, order) => {
      const G = []; L.forEach(x => { const k = PBEM_KEY(x.k), g = G.find(y => y.k === k); if (g) g.v += x.v; else G.push({ k, v: x.v }); });
      return G.sort((a, b) => (order.indexOf(a.k) + 99) % 99 - (order.indexOf(b.k) + 99) % 99);
    };
    const turns = [...new Set(R.dec.filter(x => PBEM_KEY(x.k) === "t").map(x => (x.k[0] === "n" ? "NG " : "") + x.k.replace(/^n/, "").toUpperCase()))];
    const acc = group(R.acc.filter(x => x.k !== "tc"), PBEM_ACC), dec = group(R.dec, PBEM_DEC);
    const cr = R.acc.filter(x => x.k === "tc").reduce((t, x) => t + x.v, 0);
    const txt = (G, extra) => (G.map(x => num(x.v) + x.k + (x.k === "t" && turns.length ? "(" + turns.join("/") + ")" : "")).join("+") || "0") + extra;
    const A = R.A - cr, D = R.D - cr;
    return "(" + txt(acc, "") + ")-(" + txt(dec, cr ? "-" + num(cr) + "TrCr" : "") + ")= " + num(A) + "-" + num(D) + "= " + num(R.net) +
      "\n" + fmt1(R.dSpeed || 0) + " speed " + fmt1(R.rem || 0) + " carry";
  }
  function logText(p, R) {
    const L = [];
    L.push("TURN" + pad2(state.turn));
    L.push(lineOf(p));
    const fpTxt = R.hTot + "H/" + R.vTot + "V";
    L.push("Power=" + R.powerTxt + ", " + (R.transTxt || "") + ", " + fpTxt);
    L.push("MC=" + signedAlt(R.mc || 0) + ", VC=" + signedAlt(R.vChange) + ", OC=" + signedAlt(R.oc) + ", Total=" + signedAlt((R.endAlt !== undefined ? R.endAlt : p.alt) - p.alt));
    const mv = R.mvUsed || planOf(p), cfg = [(mv.gear || "") !== (p.gear || "") && !R.ground ? "gear " + (mv.gear === "down" ? "down" : "up") : "", (mv.flaps || "") !== (p.flaps || "") ? "flaps " + ({ mvr: "maneuver", land: "landing" }[mv.flaps] || "up") : ""].filter(Boolean);
    if (cfg.length) L.push("Configuration: " + cfg.join(", "));      // relu dans un texte collé (05t)
    L.push("");
    R.lines.forEach(x => L.push(x.note));
    if (R.endTxt) L.push(R.endTxt + " (" + pName(R.endPos) + ")");
    L.push("");
    R.notes.forEach(n => L.push(n));
    L.push(formula(R));
    L.push(endLineOf(p, R));
    return L.join("\n");
  }
