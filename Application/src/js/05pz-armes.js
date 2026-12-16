  // ================= Armes et cas particuliers du combat air-air (lot 31) =================
  //  Calibres (10.4, 11.2), rafale de réglage (10.2.1), explosions (11.3), roquettes air-air (10.7), tir fratricide (10.5),
  //  temps d'acquisition (10.5), angle mort d'une ligne (10.5). Le tir lui-même est dans 05p-combat.js.

  // ---- calibres : mm lus dans le nom de l'arme (« One 37mm M-4 », « Two .50 Calibre M2 ») ----
  const calib = g => { const w = g.weapon || "", m = /(\d+(?:\.\d+)?)\s*mm/i.exec(w); if (m) return +m[1]; const c = /(^|\s)(\.\d+)/.exec(w); return c ? +c[2] * 25.4 : 0; };
  const isBig = g => calib(g) >= 37, isMid = g => calib(g) >= 30 && calib(g) < 37;
  const bigMult = g => calib(g) >= 50 ? 3 : calib(g) >= 37 ? 2 : 1;     // 37 à 45 mm : double ; 50 mm et plus : triple (11.2)
  const jamProne = g => /MK\s*-?\s*108|ShKAS/i.test(g.weapon || "");    // MK 108 et ShKAS : enrayage dès 85, quelle que soit la rafale (10.1)
  //  rafale de réglage : mitrailleuses de nez (moins de 20 mm) avec 2 munitions, pour des canons de 20 à 35 mm
  const isNoseMg = g => /^N/.test(g.id) && !isDefGun(g) && calib(g) > 0 && calib(g) < 20, isCannon = g => !isDefGun(g) && calib(g) >= 20 && calib(g) < 37;
  const canSight = p => { const G = (adcOf(p) || {}).guns || []; return G.some(isNoseMg) && G.some(isCannon); };

  // ---- explosions (11.3) : portée 0 = attaque à 1-1, portée 1 = 1-4, une critique pour 2 hits ; amis et ennemis ----
  //  arms = explosion des armes emportées : équipage tué, −10 % (arrondi au-dessus) de leur force « soft » au LH des attaques
  const rktN = p => p.rkt && RKT[p.rkt.t] ? Math.max(0, p.rkt.n || 0) : 0;
  const softLoad = p => (+p.bombSoft || 0) + (rktN(p) ? Math.floor(rktN(p) / RKT[p.rkt.t].am) * RKT[p.rkt.t].soft : 0);
  const storesTxt = p => [p.bomb, rktN(p) ? rktN(p) + " × " + RKT[p.rkt.t].name : ""].filter(Boolean).join(" + ");
  function explode(tg, sh, why, arms, L) {
    if (tg.boom === state.turn) return;
    tg.boom = state.turn;
    if (arms) { const C = crewSt(tg); C.forEach((s, i) => { C[i] = "KIA"; }); L.push("    carried weapons detonate: the crew is killed (11.3)"); }
    shotDown(tg, sh, why, L);
    const soft = arms ? softLoad(tg) : 0, mod = soft ? -Math.ceil(soft / 10) : 0;
    state.planes.filter(q => q !== tg && !q.status && adcOf(q) && totalRange(tg, q) <= 1).forEach(q => {
      const r = totalRange(tg, q), col = r === 0 ? 3 : 1, R = rollLH(q, "explosion of " + callsign(tg) + ": attack on " + callsign(q)), fin = R.base + mod, hits = hitsAt(fin, col);
      L.push("  Explosion, range " + r + " to " + callsign(q) + ": " + ODDS_COLS[col] + ", roll " + R.txt + " → LH " + R.base + (mod ? " " + mod + " (weapons)" : "") + " = " + fin + " → " + (hits ? hits + " hit" + (hits > 1 ? "s" : "") : "no damage") + " (11.3)");
      if (hits) applyHits(q, null, hits, [{ crit: 2 }], { sh: null, range: 9 }, L);
    });
  }

  // ---- roquettes air-air (10.7, Combat Tables page 10, lue en image) ----
  //  sr : modificateur de portée (0-1, 2, 3, 4, 5-6, 7-9, 10-12 ; null = hors de portée) ; mult : roquettes par « multiple » ;
  //  d : dégâts (base + n D10) ; am / soft : multiple et force « soft » de la table air-sol (pour l'explosion des armes emportées)
  const RKT = {
    r4m: { name: "55mm R4M", min: 1, max: 12, mult: 2, sr: [-10, -5, 0, 10, 20, 30, 40], d: [5, 1], crit: 3, am: 4, soft: 8 },
    wgr21: { name: "210mm WGr.21", min: 2, max: 12, mult: 1, sr: [-10, 0, 10, 20, 30, 40, 50], d: [10, 2], crit: 2, am: 1, soft: 15, burst: true },
    rs82: { name: "RS-82 / BRS-82", min: 1, max: 10, mult: 2, sr: [-10, 0, 5, 20, 30, 50, 70], d: [5, 1], crit: 3, am: 2, soft: 6 },
    rs132: { name: "RS-132 / BRS-132", min: 1, max: 10, mult: 2, sr: [-10, 0, 10, 20, 40, 60, 80], d: [5, 2], crit: 2, am: 2, soft: 10 },
    jp55: { name: "Japanese 55mm", min: 1, max: 10, mult: 2, sr: [-10, 0, 5, 15, 25, 45, 55], d: [5, 1], crit: 3, am: 2, soft: 3 },
    jp120: { name: "Japanese 120mm", min: 2, max: 12, mult: 1, sr: [-10, 0, 10, 20, 30, 50, 60], d: [5, 2], crit: 3, am: 2, soft: 10 },
    raf25: { name: "RAF 3\" / 25 lb.", min: 2, max: 8, mult: 2, sr: [-10, 0, 10, 20, 30, 40, null], d: [2, 1], crit: 3, am: 2, soft: 2 },
    raf60: { name: "RAF 3\" / 60 lb.", min: 3, max: 6, mult: 2, sr: [-5, 0, 15, 30, 50, null, null], d: [2, 2], crit: 2, am: 2, soft: 10 },
    m10: { name: "US 4.5\" M10", min: 2, max: 12, mult: 1, sr: [0, 0, 5, 15, 25, 35, 50], d: [5, 2], crit: 2, am: 3, soft: 12 },
    hvar: { name: "US 5\" HVAR", min: 3, max: 8, mult: 1, sr: [0, 5, 10, 25, 40, 60, null], d: [5, 2], crit: 2, am: 2, soft: 10 },
  };
  const srCol = r => r <= 1 ? 0 : r <= 4 ? r - 1 : r <= 6 ? 4 : r <= 9 ? 5 : 6;
  //  rapport distance / altitude (en pas de 100 ft), réduit comme un rapport de combat
  function altRatio(p, q) {
    const h = 3 * rangeHex(p, q), d = q.alt - p.alt, v = Math.abs(d) / 100;
    if (!v) return "level"; if (!h) return "vertical " + (d > 0 ? "up" : "down");
    return (h >= v ? Math.floor(h / v + 1e-9) + " to 1" : "1 to " + Math.ceil(v / h - 1e-9)) + (d > 0 ? " higher" : " lower");
  }
  //  champ de tir d'une salve : sans virage, élargi d'un demi-hex de chaque côté de 7 à 12 hexes
  function inVolley(sh, q) {
    const h = rangeHex(sh, q), A = idealPt(sh), T = idealPt(q), a = rad(norm360(state.scen.north + 30 * sh.head)), u = { x: Math.sin(a), z: -Math.cos(a) };
    const vx = T.x - A.x, vz = T.z - A.z, f = vx * u.x + vz * u.z, d = Math.abs(vx * u.z - vz * u.x);
    return { h: h === 0 || (f > 0.01 && d <= (h >= 7 ? 0.87 + SQ3 / 2 : 0.87)), v: inVArc(sh.pitch, h, q.alt - sh.alt) };
  }
  const firedFixed = p => (state.shots || []).some(s => s.turn === state.turn && s.sh === p.id && isFixedShot(s));
  //  avions empilés avec le tireur qui peuvent joindre leurs roquettes à la même salve (mêmes roquettes, position, cap et attitude)
  const rktMates = p => state.planes.filter(q => q !== p && q.side === p.side && !q.status && rktN(q) && rktN(p) && q.rkt.t === p.rkt.t && posName(q) === posName(p) && q.alt === p.alt && q.head === p.head && q.pitch === p.pitch && q.bank === p.bank && !firedFixed(q));
  //  interdits propres à un tireur (en plus de ceux du tir aux armes fixes, attackBans)
  function rktBans(p) {
    const why = [], m = thisMove(p);
    if (Math.abs(p.pitch) > 1) why.push("must end in level or shallow flight");
    if (isInv(p.bank) || (m && m.anyInv)) why.push("must be in an upright bank");
    if (rateUsed(p) > 1) why.push(RATES[rateUsed(p)] + " rate used (TT at most)");
    if (m && m.snaps) why.push("snap roll this turn"); if (m && m.slip === "skid") why.push("skid this turn (slips only)");
    if (m && m.ng) why.push("negative-G this turn");
    if (firedFixed(p)) why.push("already fired its fixed guns or rockets this turn");
    return why;
  }
  //  opt = { tgt, rk: nombre de roquettes par avion, mates: true = les avions empilés tirent aussi }
  function rocketOf(sh, opt) {
    const S = { errs: [], warns: [], notes: [], mods: [], sh, tg: planeById(opt.tgt), rkt: true }, T = sh.rkt && RKT[sh.rkt.t];
    if (!S.tg) { S.errs.push("choose a target"); return S; }
    if (!T || !rktN(sh)) { S.errs.push("no rockets carried"); return S; }
    if (!adcOf(sh) || !adcOf(S.tg)) { S.errs.push("no data card for the shooter or the target"); return S; }
    S.T = T; S.conc = !!opt.conc;
    S.team = [sh].concat(opt.mates ? rktMates(sh) : []);
    S.team.forEach(p => { attackBans(p, S.tg, S.errs); rktBans(p).forEach(w => S.errs.push(callsign(p) + ": " + w + " (10.7)")); });
    const each = Math.round(+opt.rk || 0);
    S.part = S.team.map(p => ({ p, n: Math.min(each, rktN(p)) })); S.n = S.part.reduce((t, x) => t + x.n, 0); S.mult = Math.floor(S.n / T.mult);
    if (each < 1) S.errs.push("choose how many rockets to fire");
    else if (S.n % T.mult) S.errs.push(T.name + ": fired in multiples of " + T.mult + " (10.7)");
    S.h = rangeHex(sh, S.tg); S.dAlt = S.tg.alt - sh.alt; S.range = totalRange(sh, S.tg);
    const F = inVolley(sh, S.tg);
    if (!F.h) S.errs.push("target not in the non-turning horizontal field of fire (10.7)");
    if (!F.v) S.errs.push("target not in the vertical field of fire (" + pitchName(sh.pitch, sh.bank) + ": " + vArcTxt(sh.pitch, S.h) + ", 9.2)");
    if (!T.sr) { S.errs.push(T.name + ": air-to-ground rockets only"); return S; }
    S.sr = S.range <= T.max ? T.sr[srCol(S.range)] : null;
    if (S.sr === null || S.sr === undefined) { S.errs.push("range " + S.range + ": beyond the rockets' reach (" + T.max + ")"); return S; }
    S.unarmed = S.range < T.min; if (S.unarmed) S.warns.push("below the minimum range " + T.min + ": unarmed rockets, a hit is only one 1-1 attack, critical rating 3 (10.7)");
    // zone de danger (RDZ) : dans le champ de la salve, cap à 30° près, vitesse à 2.0 près, même rapport distance / altitude que la cible
    S.ratio = altRatio(sh, S.tg);
    S.rdz = [S.tg].concat(state.planes.filter(q => q !== S.tg && !S.team.includes(q) && !q.status && adcOf(q) && totalRange(sh, q) <= T.max && (f => f.h && f.v)(inVolley(sh, q)) &&
      Math.min((q.head - S.tg.head + 12) % 12, (S.tg.head - q.head + 12) % 12) <= 1 && Math.abs(q.speed - S.tg.speed) <= 2 && altRatio(sh, q) === S.ratio));
    const fr = S.rdz.filter(q => q.side === sh.side); if (fr.length) S.warns.push("friendly aircraft in the rocket danger zone: " + fr.map(callsign).join(", "));
    // modificateurs : pilote du leader si les avions empilés sont de la même formation, sinon le plus mauvais (10.7)
    const pm = p => { const K = [], M = (v, t) => { if (v) K.push({ v, t }); }; universalMods(p, M); M(wiaMod(p), "pilot wounded"); return K; };
    const root = p => chainUp(p).slice(-1)[0], sameF = S.team.every(p => root(p) === root(sh));
    const lead = sameF ? S.team.slice().sort((a, b) => chainUp(a).length - chainUp(b).length)[0] : S.team.slice().sort((a, b) => modsSumC(pm(b)) - modsSumC(pm(a)))[0];
    S.mods = pm(lead); if (S.team.length > 1) S.notes.push("Pilot modifiers: " + callsign(lead) + (sameF ? " (leads the formation)" : " (worst of the stack)"));
    const M = (v, t) => { if (v) S.mods.push({ v, t }); };
    M(S.sr, "range " + S.range); M(-S.n, S.n + " rocket" + (S.n > 1 ? "s" : ""));
    const b1 = relBearing(sh, S.tg), b2 = relBearing(S.tg, sh);
    if (b1 !== null && Math.abs(b1) < 0.01 && b2 !== null && Math.abs(b2) >= 179.99) M(-20, "12:00 on the 6:00 line");
    const turning = !!(thisMove(sh) || {}).fof || !!parseCarry(sh.mcarry).turn; M(turning ? 30 : norm6(sh.bank) ? 15 : 0, turning ? "turning" : "in a bank");
    const big = S.rdz.filter(heavy).length; M(-(S.rdz.length - big) - 2 * big, S.rdz.length + " aircraft in the rocket danger zone");
    const sz = Math.max(...S.rdz.map(q => adcOf(q).size || 0)); M(-5 * sz, "largest size " + (sz > 0 ? "+" : "") + sz);
    S.mod = modsSumC(S.mods);
    let n = 0; for (let r = 1; r <= 99; r++) if (baseLH(r) + S.mod <= -20) n++; S.chance = n + (S.mod - 130 <= -20 ? 0.5 : 0) + (S.mod + 130 <= -20 ? 0.5 : 0);
    return S;
  }
  function rocketText(S) {
    const L = [S.team.map(callsign).join(" + ") + " firing " + S.n + " × " + S.T.name + " at " + callsign(S.tg) + " (10.7)", lineOf(S.tg), lineOf(S.sh)];
    L.push("Range: " + S.range + "; distance to altitude ratio: " + S.ratio);
    L.push("Rocket danger zone: " + S.rdz.map(callsign).join(", "));
    S.notes.forEach(n => L.push(n));
    if (S.T.burst) L.push("Rockets that do not hit burst at range 7 + D5: " + (S.conc ? "concentrated " : "") + "barrage zone, radius up to " + burstR(S.n, S.conc) + ", friends included");
    L.push("Mods: " + modsTxt(S) + "; one hit at LH −20, one more per −20 below, " + S.mult + " at most");
    return L.join("\n");
  }
  //  éclatement des WGr.21 (10.7, 24.3.1, Combat Tables page 6) : les n roquettes restantes explosent ensemble à la portée last, sur la ligne
  //  tireur → cible : zone de barrage (n canons lourds, 15 de puissance chacun), amis et ennemis, ± 500 ft ; rayon réduit d'un hex si concentrée
  const burstR = (n, conc) => (n <= 2 ? 1 : n <= 6 ? 2 : n <= 12 ? 3 : 4) - (conc ? 1 : 0);
  function burstZone(S, n, last, conc, L) {
    const f = last / Math.max(1, S.range), A = posPoint(S.sh), T = posPoint(S.tg), h = hexAt(A.x + (T.x - A.x) * f, A.z + (T.z - A.z) * f), alt = Math.round((S.sh.alt + S.dAlt * f) / 100) * 100, R = burstR(n, conc);
    const where = n + " rocket" + (n > 1 ? "s" : "") + " burst at range " + last + (h ? ", hex " + hexName(h.c, h.r) : ", off the map") + ", " + altName(alt) + ": " + (conc ? "concentrated " : "") + "barrage zone, radius " + R + ", ± 500 ft (10.7, 24.3.1)";
    const Z = h ? state.planes.filter(q => !q.status && adcOf(q) && rangeHex({ c: h.c, r: h.r }, q) <= R && Math.abs(q.alt - alt) <= 500) : [];
    if (!Z.length) { L.push(where + "; no aircraft in it"); return; }
    L.push(where + "; in it: " + Z.map(callsign).join(", "));
    const pen = Z.reduce((t, q) => t + (heavy(q) ? 2 : 1), 0), mod = -15 * n + (conc ? 30 : 40) - pen, B = rollLH(S.sh, "WGr.21 burst: damage rolls"), fin = B.base + mod;
    const k = fin <= -20 ? Math.min(2 * n, Math.floor(-fin / 20)) : 0, N = Math.max(Z.length, R), got = Z.map(() => 0);
    L.push("  Roll " + B.txt + " → LH " + (B.base > 0 ? "+" : "") + B.base + " - " + 15 * n + " firepower + " + (conc ? 30 : 40) + " barrage - " + pen + " aircraft = " + fin + " → " + (k ? k + " damage roll" + (k > 1 ? "s" : "") + " at 1-1" : "no damage roll"));
    for (let i = 0; i < k; i++) {
      const d = N > 1 ? dieRoll(N, "WGr.21 burst: which target" + (N > Z.length ? " (above " + Z.length + " = none)" : ""), S.sh) - 1 : 0;
      if (d >= Z.length) L.push("  Damage roll " + (i + 1) + ": phantom target, no effect"); else if (got[d] >= 3) L.push("  Damage roll " + (i + 1) + ": " + callsign(Z[d]) + " already had three, miss"); else got[d]++;
    }
    Z.forEach((q, j) => {
      let hits = 0;
      for (let i = 0; i < got[j] && !q.status; i++) {
        const U = rollLH(S.sh, "WGr.21 burst, 1-1 on " + callsign(q)), x = hitsAt(U.base, 3);
        L.push("  " + callsign(q) + ": 1-1, roll " + U.txt + " → " + (x ? x + " hit" + (x > 1 ? "s" : "") : "no damage"));
        if (U.r === 100 && U.base < 0) {                                // « 00 » impair : coup direct
          const d = dieRoll(10, "direct hit: even destroyed, odd explodes", S.sh); L.push("  Direct hit, D10 " + d + (d % 2 ? ", odd: explodes" : ", even: major structural loss") + " (24.3.1)");
          if (d % 2) explode(q, S.sh, "direct hit of a rocket", false, L); else { q.wreck = true; shotDown(q, S.sh, "direct hit of a rocket", L); }
        }
        hits += x;
      }
      if (hits && !q.status) applyHits(q, S.sh, hits, [{ crit: 2 }], { sh: null, range: 9 }, L);
    });
  }

  // ---- « tail stinger » (10.5) : arme fixe vers l'arrière, seulement contre un avion qui déclare un tir depuis la ligne 6:00 ----
  const stingers = p => ((adcOf(p) || {}).guns || []).filter(isStinger);
  function stingOf(p, g, t) {
    const S = { errs: [], mods: [], tg: t }, e = w => S.errs.push(w), ta = adcOf(t), b = relBearing(p, t);
    if (!canFire(p)) e("out of play"); if (gunOut(p, g)) e(g.id + " out of action"); if (ammoLeft(p, g) <= 0) e("no ammunition");
    if ((state.shots || []).some(s => s.turn === state.turn && s.sting && s.sh === p.id && s.tg === t.id && s.gun === g.id)) e("already tried against this attacker this turn");
    if (b === null || Math.abs(b) < 180 - EPS) e("the attacker is not on the 6:00 line (" + (b === null ? "same position" : clockOf(b)) + ")");
    S.range = totalRange(p, t);
    if (!inVArc(-p.pitch, rangeHex(p, t), t.alt - p.alt)) e("not in the vertical field of fire opposite the aircraft's attitude");
    if (!ta) { e("no data card for the attacker"); return S; }
    const af = ((adcOf(p).gunAF[g.id] || [])[S.range]) || 0; if (!af) e("range " + S.range + ": out of range");
    const bT = relBearing(t, p), m = defMult(bT); S.fp = Math.round(af * m * 100) / 100; S.odds = oddsOf(S.fp, ta.def);
    if (S.range > 1) S.mods.push({ v: 10 * (S.range - 1), t: "unaimed, range " + S.range });
    if (S.odds && S.odds.over) S.mods.push({ v: -10 * S.odds.over, t: "odds over 10-1" }); if (S.odds && S.odds.under) S.mods.push({ v: 5 * S.odds.under, t: "odds under 1-6" });
    S.mod = modsSumC(S.mods); S.af = af; S.mult = m; S.front = bT !== null && Math.abs(bT) <= 30.01; S.rear = bT !== null && Math.abs(bT) >= 149.99; S.on12 = bT !== null && Math.abs(bT) < 0.01;
    return S;
  }
  function stingFire(p, g, t) {
    const S = stingOf(p, g, t); if (S.errs.length) return null;
    const L = [callsign(p) + " tail stinger " + g.id + " against " + callsign(t) + ", attacking from the 6:00 line at range " + S.range + " (10.5)"], d = dieRoll(10, "tail stinger: 1 = a shot", p);
    p.ammo = Object.assign({}, p.ammo, { [g.id]: Math.max(0, ammoLeft(p, g) - 1) });
    L.push("D10 " + d + (d === 1 ? ": the stinger bears" : ": no shot") + " (one shot of ammunition used)");
    if (d === 1) {
      const R = rollLH(p, "tail stinger % vs " + callsign(t)), fin = R.base + S.mod, hits = hitsAt(fin, S.odds.col), up = alive();
      L.push("Attack: AF " + num(S.af) + " × " + defMultTxt(S.mult) + " = " + num(S.fp) + ":" + adcOf(t).def + " = " + ODDS_COLS[S.odds.col] + " Mods: " + modsTxt(S));
      L.push("Roll: " + R.txt + " → base LH " + (R.base > 0 ? "+" : "") + R.base + modTxt(S.mod) + " = " + fin + " → " + (hits ? hits + " hit" + (hits > 1 ? "s" : "") : "miss"));
      if (R.r !== 100 && R.r >= 98) { p.gunsOut = (p.gunsOut || []).concat(g.id); p.jamDef = Object.assign({}, p.jamDef, { [g.id]: state.turn }); L.push("Gun jam (roll " + R.txt + "): " + g.id + " jammed (10.1)"); }
      if (hits) applyHits(t, p, hits, [g], { sh: p, raw: R.r, front: S.front, rear: S.rear, on12: S.on12, beam: false, range: S.range, def: true }, L);
      up.filter(q => q.status).forEach(q => { q.killedStep = "def"; L.push(callsign(q) + " is out before the fixed gun attacks of this turn (8.3)"); });
    }
    const rec = { turn: state.turn, sh: p.id, tg: t.id, text: L.join("\n"), range: S.range, def: true, sting: true, gun: g.id, crit: null };
    logShot(p, rec); return rec;
  }
  function fireRockets(sh, opt) {
    const S = rocketOf(sh, opt); if (S.errs.length) return null;
    const L = [rocketText(S)], T = S.T, R = rollLH(sh, "rocket attack % vs " + callsign(S.tg)), fin = R.base + S.mod;
    S.part.forEach(x => { x.p.rkt = { t: x.p.rkt.t, n: rktN(x.p) - x.n }; });
    let hits = fin <= -20 ? Math.min(S.mult, 1 + Math.floor((-20 - fin) / 20)) : 0;
    L.push("Roll: " + R.txt + " → base LH " + (R.base > 0 ? "+" : "") + R.base + " " + (S.mod < 0 ? "- " : "+ ") + Math.abs(S.mod) + " = " + fin + " → " + (hits ? hits + " rocket hit" + (hits > 1 ? "s" : "") : "miss"));
    let last = 0;
    if (T.burst) {                                                       // WGr.21 : explosent à 7 + D5 hexes
      last = 7 + Math.ceil(dieRoll(10, "WGr.21 fuze, 7 + D5 hexes", sh) / 2);
      if (S.range > last) { hits = 0; L.push("The rockets burst at range " + last + ", short of the target"); }
    }
    const pre = state.planes.filter(q => q.status).map(q => q.id);
    for (let i = 0; i < hits; i++) {
      const tg = i && S.rdz.length > 1 ? S.rdz[dieRoll(S.rdz.length, "rocket hit " + (i + 1) + ": which aircraft in the danger zone", sh) - 1] : S.tg;
      const front = (b => b !== null && Math.abs(b) <= 30.01)(relBearing(tg, sh)), rear = (b => b !== null && Math.abs(b) >= 149.99)(relBearing(tg, sh)), ctx = { sh, front, rear, range: S.range };
      let dmg, crit = T.crit;
      if (S.unarmed) { const U = rollLH(sh, "unarmed rocket, 1-1 attack on " + callsign(tg)); dmg = hitsAt(U.base, 3); crit = 3; L.push("Hit " + (i + 1) + " on " + callsign(tg) + ", unarmed: 1-1, roll " + U.txt + " → " + dmg + " hits"); }
      else { const D = Array.from({ length: T.d[1] }, () => dieRoll(10, "rocket damage", sh)); dmg = T.d[0] + D.reduce((t, v) => t + v, 0); L.push("Hit " + (i + 1) + " on " + callsign(tg) + ": " + T.d[0] + " + D10 " + D.join(" + ") + " = " + dmg + " hits"); }
      if (dmg) applyHits(tg, sh, dmg, [{ crit }], ctx, L);
      if (S.unarmed) break;
    }
    if (T.burst && S.n - hits > 0) burstZone(S, S.n - hits, last, !!opt.conc, L);
    S.part.forEach(x => { if (!rktN(x.p) && !x.p.bomb && x.p.load === "loaded") { x.p.load = ""; L.push(callsign(x.p) + " is no longer loaded"); } });
    const rec = { turn: state.turn, sh: sh.id, tg: S.tg.id, text: L.join("\n"), range: S.range, rkt: true, ts: false };
    logShot(sh, rec);
    S.team.slice(1).forEach(p => logShot(p, { turn: state.turn, sh: p.id, tg: S.tg.id, text: callsign(p) + ": rockets fired with " + callsign(sh), range: S.range, rkt: true, tail: true }));
    return rec;
  }
  //  attaque déclarée (multijoueur) : roquettes (rk) ou armes fixes
  const attackOf = (p, opt) => opt.rk ? rocketOf(p, opt) : shotOf(p, opt), attack = (p, opt) => opt.rk ? fireRockets(p, opt) : fire(p, opt);

  // ---- temps d'acquisition (10.5) : avion du mitrailleur déjà bougé, cible passée ensuite d'un secteur de 60° au secteur opposé ----
  //  avec plus de HFPs que de VFPs → pas de tir. Secteurs centrés sur 12, 2, 4, 6, 8 et 10 heures, lignes frontières dans les deux.
  function crossedArcs(p, t) {
    const m = thisMove(p), q = thisMove(t); if (!m || !q || m.seq >= q.seq || !q.pts || q.pts.length < 2) return null;
    const e = (t.trail || []).find(x => x.turn === state.turn), P = (e && e.pts.length ? [e.pts[0]] : []).concat(q.pts);
    const secs = x => { const b = relBearing(p, x); if (b === null) return []; const c = norm360(b) / 60; return [0, 1, 2, 3, 4, 5].filter(k => Math.min(Math.abs(c - k), 6 - Math.abs(c - k)) <= 0.5 + EPS / 60); };
    const Z = P.map(secs), NAME = ["front", "right front", "right rear", "rear", "left rear", "left front"];
    const horiz = i => { const a = idealPt(P[i - 1]), b = idealPt(P[i]); return Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 1e-3; };
    for (let j = 1; j < P.length; j++) for (const k of Z[j]) {
      let i = j - 1; while (i >= 0 && !Z[i].includes((k + 3) % 6)) i--;
      if (i < 0) continue;
      let h = 0; for (let n = i + 1; n <= j; n++) if (horiz(n)) h++;
      if (h > j - i - h) return NAME[(k + 3) % 6] + " to " + NAME[k];
    }
    return null;
  }

  // ---- « If on a line, only one is blind » (10.5) : angle mort limité d'une arme sur une seule ligne (6:00 du D3A2…) ----
  //  seul l'avion le plus proche est gêné ; à égalité, celui que la cible vise, sinon tirage au sort (« aucun » compris).
  //  Renvoie { who: id | "none" } ou { tie: [avions] } tant que le tirage n'est pas fait (state.lineDraw).
  const lineEx = (p, b) => b === null ? null : ((adcOf(p) || {}).guns || []).filter(isDefGun).some(g => { const A = defArcOf(p, g); return A && (A.ex || []).some(x => x.arc[0] === x.arc[1] && inArc(b, x.arc)); });
  function lineBlind(t) {
    const E = alive().filter(q => q.side !== t.side && lineEx(q, relBearing(q, t))).map(q => ({ q, r: totalRange(q, t) })), lo = Math.min(...E.map(x => x.r)), N = E.filter(x => x.r === lo).map(x => x.q);
    if (N.length <= 1) return { who: N.length ? N[0].id : "none" };
    const aim = t.decl && t.decl.turn === state.turn && N.find(q => q.id === t.decl.tgt); if (aim) return { who: aim.id };
    const D = (state.lineDraw || {})[t.id], k = N.map(q => q.id).sort().join(" ");
    return D && D.turn === state.turn && D.k === k ? { who: D.who } : { tie: N, k };
  }
  function drawLine(t) {
    const B = lineBlind(t); if (!B.tie) return;
    const d = dieRoll(B.tie.length + 1, "same clock line as " + callsign(t) + ": which gunner is blind (last = none, 10.5)", t);
    state.lineDraw = Object.assign({}, state.lineDraw, { [t.id]: { turn: state.turn, k: B.k, who: d > B.tie.length ? "none" : B.tie[d - 1].id } });
  }

  // ---- tir fratricide (10.5) : chasseur ami qui semble menacer un bombardier, en présence de chasseurs ennemis du même genre ----
  const DISTINCT = /\bP-?38|F4U|Corsair|\bP-?82|Ju[\s.-]*87|Stuka|Me[\s.-]*262|Me[\s.-]*163|He[\s.-]*162/i;
  const distinct = p => DISTINCT.test(p.name + " " + ((adcOf(p) || {}).name || ""));
  const isFighter = p => /^M?F/.test(cardCls(p)), hasDefGuns = p => ((adcOf(p) || {}).guns || []).some(isDefGun);
  const enemyNear = (b, f) => alive().some(e => e.side !== b.side && isFighter(e) && !distinct(e) && engines(adcOf(e)) === engines(adcOf(f)) && totalRange(b, e) <= 10);
  //  bombardiers « menacés » par le chasseur ami f
  const threatens = f => !isFighter(f) || distinct(f) || !adcOf(f) ? [] : alive().filter(b => b !== f && b.side === f.side && !isFighter(b) && hasDefGuns(b) && totalRange(f, b) <= 6 && inFront(relBearing(f, b)) &&
    inVArc(f.pitch, rangeHex(f, b), b.alt - f.alt) && enemyNear(b, f));
  const fratKey = f => "frat:" + f.id, fratRec = f => (state.checks || []).find(c => c.turn === state.turn && c.key === fratKey(f));
  //  contrôle au début de la Combat Phase : tous ont bougé, aucun tir encore résolu (sauf fratricide)
  const fratTime = () => alive().length && alive().every(p => p.moved === state.turn) && !(state.shots || []).some(s => s.turn === state.turn && !s.frat);
  const fratList = () => fratTime() ? alive().map(f => ({ f, B: threatens(f) })).filter(x => x.B.length) : [];
  function fratRoll(f) {
    const B = threatens(f); if (!B.length || fratRec(f)) return;
    const near = B.slice().sort((a, b) => totalRange(f, a) - totalRange(f, b))[0], r = totalRange(f, near), d = dieRoll(10, "mistaken identity (10.5)", f), hit = d - 3 > r;
    state.checks = (state.checks || []).concat({ turn: state.turn, key: fratKey(f), frat: hit,
      text: callsign(f) + " threatens " + B.map(callsign).join(", ") + ": mistaken identity D10 " + d + " − 3 = " + (d - 3) + (hit ? " > " : " ≤ ") + r + " (range to " + callsign(near) + "): " + (hit ? "a bomber may fire at it, gun chosen by the enemy player" : "recognized as a friend") + " (10.5)" });
  }
  //  armes qui peuvent tirer sur le chasseur ami, après un contrôle positif
  const fratGuns = f => threatens(f).flatMap(p => ((adcOf(p) || {}).guns || []).filter(g => isDefGun(g) && !isStinger(g)).map(g => ({ p, g }))).filter(x => !defFireWhy(x.p, x.g).length && defGunOn(x.p, x.g, f).ok);
  //  ennemi plus proche, dans l'arc de l'arme, qui tire (déclaré) ou peut tirer sur le bombardier
  const fratRival = (f, p, g) => alive().find(e => e.side !== p.side && totalRange(p, e) < totalRange(p, f) && defGunOn(p, g, e).ok &&
    (e.decl && e.decl.turn === state.turn ? e.decl.tgt === p.id : !mpOn() && (S => S.hOk && S.vOk && S.af > 0)(shotOf(e, { tgt: p.id }))));
  function fratFire(f, p, g, rival) {
    const c = fratRec(f); if (!c || !c.frat) return null;
    c.frat = false;
    if (rival) {
      const d = dieRoll(10, "fratricide: odd = the gunner fires at the real enemy instead (10.5)", p);
      c.text += "\n" + callsign(rival) + " is closer in the arc of " + callsign(p) + " " + g.id + ": D10 " + d + (d % 2 ? ", odd: fratricide attack cancelled" : ", even: the gunner is mistaken");
      if (d % 2) return null;
    }
    const rec = defFire(f, [{ p, g }], { frat: true }); if (rec) { rec.frat = true; rec.text = "FRATRICIDE — " + rec.text; }
    return rec;
  }
  $("sRkt").innerHTML = '<option value="">no rockets</option>' + Object.keys(RKT).map(k => '<option value="' + k + '">' + esc(RKT[k].name) + "</option>").join("");   // onglet Aircraft
