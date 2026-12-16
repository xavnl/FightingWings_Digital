  // ================= Combat air-air Fighting Wings (ch. 9 à 11 ; Combat Tables pages 1 à 5) =================
  //  Lot 4 (15/11/2026) : repris du combat Tiger Wings et mis aux règles FW. Tir aux armes fixes (shotOf / fire), tir défensif
  //  (defOf / defFire), coups critiques FW (zones et 7 tables d'effets), contrôles de fin de tour (feux, fuites, collisions).

  // ---- champs de tir horizontaux (9.2, Combat Tables page 3, mêmes dessins qu'en Tiger Wings), sur la grille régulière (idealPt) ----
  //  Sans virage : la rangée d'hex dans l'axe du nez ; en virage : secteur de 30° entre la ligne 12:00 et la ligne 11:00 / 01:00.
  function inHArc(from, head, trn, to) {
    const A = idealPt(from), T = idealPt(to), a = rad(norm360(state.scen.north + 30 * head)), u = { x: Math.sin(a), z: -Math.cos(a) };
    const vx = T.x - A.x, vz = T.z - A.z; if (vx * vx + vz * vz < 1e-6) return true;
    if (!trn) { const f = vx * u.x + vz * u.z, d = Math.abs(vx * u.z - vz * u.x); return f > 0.01 && d <= 0.87; }
    let b = norm360(deg(Math.atan2(vx, -vz)) - deg(a)); if (b > 180) b -= 360;
    return trn === "L" ? b >= -30 - 0.01 && b <= 0.01 : b <= 30 + 0.01 && b >= -0.01;
  }
  // ---- champ de tir vertical (Combat Tables page 4, « Flight Attitude Fixed Gun Field-of-Fire Limits ») : par 100 ft (incréments) ----
  //  palier : même hex même altitude, ± 1 incr. par 2 hex ; shallow : même hex 0-1, de 1 incr. par 3 hex à 2 par hex ; steep : 1-3,
  //  de 2 à 6 par hex ; vertical : 1 à tout, au moins 6 par hex. Sens : celui du nez (attitude inversée : même chose, ISTC = nez en haut).
  function inVArc(pitch, h, dAlt) {
    const up = pitch >= 0 ? dAlt : -dAlt, ad = Math.abs(dAlt);
    if (pitch === 0) return h === 0 ? dAlt === 0 : ad <= 100 * Math.ceil(h / 2);
    if (Math.abs(pitch) === 1) return h === 0 ? up >= 0 && up <= 100 : up >= 100 * Math.ceil(h / 3) && up <= 200 * h;
    if (Math.abs(pitch) === 2) return h === 0 ? up >= 100 && up <= 300 : up >= 200 * h && up <= 600 * h;
    return h === 0 ? up >= 100 : up >= 600 * h;
  }
  const vArcTxt = (pitch, h) => {
    const dir = pitch > 0 ? "higher" : "lower";
    if (pitch === 0) return h === 0 ? "same altitude" : "±" + 100 * Math.ceil(h / 2) + " ft";
    if (Math.abs(pitch) === 1) return h === 0 ? "0 to 100 ft " + dir : 100 * Math.ceil(h / 3) + " to " + 200 * h + " ft " + dir;
    if (Math.abs(pitch) === 2) return h === 0 ? "100 to 300 ft " + dir : 200 * h + " to " + 600 * h + " ft " + dir;
    return h === 0 ? "100 ft or more " + dir : 600 * h + " ft or more " + dir;
  };

  // ---- déflexion (Fixed Gunfire Deflection Determination Play Aid, Combat Tables page 4) ----
  //  Départ : différence de cap (0 à 180°) ; on déplace le repère selon les attitudes (pas de nez : 0 palier … 3 vertical) ;
  //  les déplacements traversent 0° et 180° (rebond). Facteurs : 0° ×1, 30° ×2, 60° ×3, 90° ×5, 120° ×6, 150° ×4, 180° ×3.
  const DEFL_MULT = { 0: 1, 30: 2, 60: 3, 90: 5, 120: 6, 150: 4, 180: 3 };
  const isSpin = p => !!parseCarry(p.mcarry).spin;
  function deflection(sh, tg) {
    const k = Math.min((sh.head - tg.head + 12) % 12, (tg.head - sh.head + 12) % 12), init = 30 * k;
    if (isSpin(tg)) return { init, fin: 60, how: "spinning target: 60° ×3", mult: 3 };
    const a = sh.pitch, b = tg.pitch, sa = Math.abs(a), sb = Math.abs(b), diff = Math.abs(a - b);
    let mv = 0, to90 = 0, how;
    if (!a && !b) how = "both level: no adjustment";
    else if ((a > 0 && b > 0) || (a < 0 && b < 0)) {
      if (k === 0) { mv = diff; how = "both " + (a > 0 ? "climbing" : "diving") + ", " + diff + " step difference: away from 0°"; }
      else if (k <= 2) { mv = Math.floor(diff / 2); how = "both " + (a > 0 ? "climbing" : "diving") + ": one move away from 0° per two steps of difference (" + diff + ")"; }
      else if (k === 3) { mv = -Math.floor((sa + sb) / 3); how = "both " + (a > 0 ? "climbing" : "diving") + ": toward 0° per three steps from level (sum " + (sa + sb) + ")"; }
      else if (k <= 5) { mv = -Math.floor((sa + sb) / 2); how = "both " + (a > 0 ? "climbing" : "diving") + ": toward 0° per two steps from level (sum " + (sa + sb) + ")"; }
      else { mv = -(sa + sb); how = "both " + (a > 0 ? "climbing" : "diving") + ": toward 0° per step from level (sum " + (sa + sb) + ")"; }
    } else if (!a || !b) {
      if (k === 0) { mv = diff; how = "one level: away from 0° per step of difference (" + diff + ")"; }
      else if (k === 3) how = "one level, 90°: no adjustment";
      else if (k === 6) { mv = -diff; how = "one level, 180°: toward 0° per step of difference (" + diff + ")"; }
      else { to90 = Math.floor(diff / 2); how = "one level: toward 90° per two steps of difference (" + diff + ")"; }
    } else {
      const d2 = Math.abs(sa - sb);
      if (k === 0) { mv = diff; how = "climber and diver: away from 0° per step of difference (" + diff + ")"; }
      else if (k <= 2) { mv = Math.max(0, diff - 1); how = "climber and diver: away from 0° per step of difference beyond one (" + diff + ")"; }
      else if (k <= 4) { mv = Math.floor(diff / 2); how = "climber and diver: away from 0° per two steps of difference (" + diff + ")"; }
      else if (k === 5) { mv = -Math.max(0, d2 - 1); how = "climber and diver, 150°: toward 0° per step beyond one between their steps from level (" + d2 + ")"; }
      else { mv = -d2; how = "climber and diver, 180°: toward 0° per step between their steps from level (" + d2 + ")"; }
    }
    let pos = k;
    if (to90) pos = k < 3 ? Math.min(3, k + to90) : Math.max(3, k - to90);
    else { pos = k + mv; for (let i = 0; i < 4 && (pos < 0 || pos > 6); i++) pos = pos < 0 ? -pos : 12 - pos; }
    const fin = 30 * pos;
    return { init, fin, how, mult: DEFL_MULT[fin] };
  }

  // ---- Base LH Table (1.8, Combat Tables page 1) : % → LH de base ; 00 : D10 pair +130, impair −130 ----
  const LH_HI = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27, 29, 30, 32, 33, 35, 36, 38, 40, 41, 43, 45, 48, 50, 52, 55, 58, 61, 65, 69, 74, 79, 87, 97, 115];   // % 51 à 99
  const baseLH = (r, odd) => r === 100 ? (odd ? -130 : 130) : r === 50 ? 0 : r > 50 ? LH_HI[r - 51] : -LH_HI[49 - r];
  // ---- Combat Odds Table (9.4) : colonnes 1-6 … 10-1 ; lignes de LH final (plus bas = mieux) ----
  const ODDS_COLS = ["1-6", "1-4", "1-2", "1-1", "2-1", "3-1", "4-1", "5-1", "6-1", "7-1", "8-1", "9-1", "10-1"];
  const HIT_ROWS = [[-91, [4, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20]], [-71, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18]], [-51, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16]],
    [-31, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14]], [-11, [0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12]], [9, [0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
    [29, [0, 0, 0, 0, 1, 2, 3, 5, 5, 6, 7, 8, 9]], [49, [0, 0, 0, 0, 0, 1, 3, 4, 5, 5, 6, 7, 8]], [69, [0, 0, 0, 0, 0, 0, 2, 3, 4, 5, 5, 6, 7]],
    [89, [0, 0, 0, 0, 0, 0, 0, 2, 3, 4, 4, 5, 6]], [109, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 4, 5]], [Infinity, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]];
  const hitsAt = (lh, col) => HIT_ROWS.find(r => lh <= r[0])[1][col];
  // chance de toucher : sur les 100 résultats du % (00 compté moitié +130, moitié −130)
  const hitChance = (mod, col) => { let n = 0; for (let r = 1; r <= 99; r++) if (hitsAt(baseLH(r) + mod, col) > 0) n++; return n + (hitsAt(-130 + mod, col) > 0 ? 0.5 : 0) + (hitsAt(130 + mod, col) > 0 ? 0.5 : 0); };
  // odds (9.4) : fractions arrondies vers le bas (37:10 = 3-1 ; 1:3 → 1-4 ; 1:5 → 1-6) ; au-delà de 10-1 : −10 LH par odds ; sous 1-6 : +5 par odds
  function oddsOf(af, ds) {
    if (af <= 0 || ds <= 0) return null;
    const r = af / ds;
    if (r >= 1 - 1e-9) { const n = Math.floor(r + 1e-9); return { col: 3 + Math.min(n, 10) - 1, n, over: Math.max(0, n - 10), excess: af - n * ds }; }
    const k = Math.ceil(ds / af - 1e-9); return { col: k <= 2 ? 2 : k <= 4 ? 1 : 0, under: Math.max(0, k - 6), k };
  }
  const gunCount = w => { const m = /^\s*(one|two|three|four|five|six|twin|quad|\d+)\b/i.exec(w); return m ? ({ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, twin: 2, quad: 4 }[m[1].toLowerCase()] || +m[1] || 1) : 1; };
  const engines = a => { const m = /^\s*(one|two|three|four|\d+)\b/i.exec((a && a.engine) || ""); return m ? ({ one: 1, two: 2, three: 3, four: 4 }[m[1].toLowerCase()] || +m[1] || 1) : 1; };
  const ammoLeft = (p, g) => p.ammo && p.ammo[g.id] !== undefined ? p.ammo[g.id] : g.ammo;
  const gunOut = (p, g) => (p.gunsOut || []).includes(g.id);
  const DEF_IDS = /^(FG|DG|VG|TG|RG|LG|WG|WT|FT|TT|BT|RT|TS)\d?/;
  const isDefGun = g => DEF_IDS.test(g.id), isStinger = g => /^TS/.test(g.id);   // TS : arme fixe vers l'arrière, non pointée (10.5, 05pz)
  const hitsBefore = p => (p.hitsLog || []).filter(x => x.turn < state.turn).reduce((t, x) => t + x.n, 0);
  const severeBefore = p => { const a = adcOf(p); return !!(a && a.dmg && hitsBefore(p) > a.dmg[0]); };
  const thisMove = p => p.mvT && p.mvT.turn === state.turn ? p.mvT : null;
  const canFire = p => !p.status || p.killedTurn === state.turn;           // encore une cible, encore là pour les tirs simultanés de son étape
  //  8.3 : les dégâts d'une étape comptent avant la suivante ; abattu par le tir défensif → plus de tir aux armes fixes ce tour
  const canShoot = p => canFire(p) && !(p.status && p.killedStep === "def");
  const pad2s = v => (v < 0 ? "-" : "") + pad2(Math.abs(v));
  const modsSumC = L => L.reduce((t, m) => t + m.v, 0);
  const modsTxt = S => S.mods.length ? S.mods.map(m => (m.v > 0 ? "+" : "") + pad2s(m.v) + "(" + m.t + ")").join(", ") + " = " + (S.mod > 0 ? "+" : "") + pad2s(S.mod) : "none";
  // anneau des banks (10.2, LVMM) : LV, RB, IR, IV, IL, LB ; écart maxi 3 pas
  const BANK_RING = { 0: 0, 1: 1, 2: 2, 3: 3, "-2": 4, "-1": 5 };
  const bankDist = (x, y) => { const d = Math.abs(BANK_RING[norm6(x)] - BANK_RING[norm6(y)]); return Math.min(d, 6 - d); };
  const bankSide = b => { b = norm6(b); return b === 1 || b === 2 ? "R" : b === -1 || b === -2 ? "L" : ""; };
  function lvMatch(sb, tb, fin) {
    sb = norm6(sb); tb = norm6(tb);
    if (fin <= 60) return sb === tb;
    if (fin === 90) return (bankSide(sb) && bankSide(sb) === bankSide(tb)) || (sb === 0 && tb === 0) || (sb === 3 && tb === 3);
    const si = isInv(sb), ti = isInv(tb);
    if (sb === 0 && tb === 0) return true; if (sb === 3 && tb === 3) return true;
    if (si === ti) return !!bankSide(sb) && !!bankSide(tb) && bankSide(sb) !== bankSide(tb);
    return !!bankSide(sb) && bankSide(sb) === bankSide(tb);
  }
  // vitesse combinée (10.2) / vitesse relative (10.5) selon la déflexion finale
  function combSpeed(fin, ss, ts) {
    const f = Math.max(ss, ts), sl = Math.min(ss, ts);
    return fin >= 150 ? ss + ts : fin === 120 ? f + sl / 2 : fin === 90 ? f : fin === 60 ? f - sl / 2 : ts - ss;
  }
  // rythme G le plus haut utilisé ou reporté ce tour (index RATES, −1 = aucun)
  function rateUsed(p, ov) {
    const mvt = thisMove(p), cs = parseCarry(p.mcarry);
    const m = ov !== undefined ? +ov : mvt ? mvt.rateMax : -1;
    return Math.max(m, cs.turn ? RATES.indexOf(cs.turn.rate) : -1);
  }
  const heavy = p => ["M", "H"].includes(clsOf(p));
  const gMod = (p, r) => r < 1 || r > 3 ? 0 : heavy(p) ? [10, 20, 30][r - 1] : [0, 10, 20][r - 1];
  // viseur (Combat Tables page 1) : télescope / simple +15 si déflexion > 30°, anneau et guidon +20, gyroscopique (tracking : facteur −1)
  function sightOf(p) {
    const n = ((adcOf(p) || {}).notes || "");
    if ((p.crits || []).some(c => c === "Gunsight lost" || c === "Oil on canopy")) return "none";
    if (/gyro/i.test(n)) return "gyro";
    if (/ring\s*(&|and)\s*bead/i.test(n) && !/backup/i.test(n)) return "ring";
    if (/telescop|simple gun ?sight/i.test(n)) return "telescope";
    return "reflector";
  }

  // ---- modificateurs universels (Combat Tables page 1) de l'avion qui tire (tireur ou mitrailleur principal) ----
  function universalMods(p, M, ov) {
    const mvt = thisMove(p), a = adcOf(p) || {};
    if (mvt && mvt.ng) M(30, "negative-G used");
    if (isInv(p.bank)) M(20, "inverted");
    const slip = ov && ov.slip !== undefined ? ov.slip : mvt ? mvt.slip : "";
    M(slip === "slip" ? 15 : slip === "skid" ? 30 : 0, slip);
    M(severeBefore(p) ? 15 : 0, "severely damaged");
    // « at < min. speed or used slats = +15 » : un seul +15 ; becs et volets ensemble : annulé (5.8.1)
    const mn = perfVal(p, bandOf(p.alt), "min"), low = mn !== null && p.speed < mn && !(flapsBenefit(p) && p.speed >= stallMin(p, bandOf(p.alt)));
    if (low) M(15, "below the adjusted min speed");
    else if (mvt && mvt.giftedLow) M(15, (hasSlats(p) ? "slats used" : "gifted pilot") + " below the adjusted minimum speed this turn (5.8, 13.3)");
    const snaps = ov && ov.snaps !== undefined ? +ov.snaps : mvt ? mvt.snaps : 0; M(10 * snaps, snaps + " snap roll" + (snaps > 1 ? "s" : ""));
    M({ Recruit: 30, Green: 15, Veteran: -5 }[p.pq] || 0, p.pq.toLowerCase() + " crew");
    M(p.hero ? -5 : 0, "hero"); M(p.ace ? -10 : 0, "ace"); M(p.crack ? -10 : 0, (p.crack === 2 ? "double " : "") + "crack shot");
  }

  // ---- interdits communs aux tirs du pilote (armes fixes, roquettes) ----
  function attackBans(sh, tg, errs) {
    if (sh.gnd || tg.gnd) errs.push(callsign(sh.gnd ? sh : tg) + " is on the ground" + (sh.gnd ? "" : ": attack it as a ground target (Combat tab, Attacks on ground targets)"));
    const mvt = thisMove(sh), I = initOf();
    if (!canFire(sh)) errs.push(callsign(sh) + " is out of play");
    else if (!canShoot(sh)) errs.push(callsign(sh) + " was shot down by defensive fire, resolved before the fixed gun attacks (8.3)");
    if (tg.status && tg.killedTurn !== state.turn) errs.push(callsign(tg) + " is out of play");
    if (mvt && mvt.et) errs.push("ET rate used this turn: no gun fire (5.2)");
    if (mvt && mvt.ooc) errs.push("stalled, spinning or in compressibility: no attacks (4.5, 4.7)");
    if (parseCarry(sh.mcarry).hh && sh.moved === state.turn) errs.push("hammerhead declared this turn: no gun fire or stores (7.0)");
    if (I.fixed && I.fixed[sh.id]) errs.push("started the turn in fixed formation: no fixed gun fire (8.5.1)");
    if (I.unsighted && I.unsighted[tg.id]) errs.push(callsign(tg) + " started the turn unsighted: no attack (8.1.2)");
    if (brkOn(sh)) errs.push("breaking off: no attacks (8.4)");
    if (surprised(sh) === "night") errs.push("surprised at night: no gun fire until attacked or until it sees an attacker (32.3)");
    if (activePilot(sh) === undefined) errs.push("pilot out of action");
    else if (pilotOutNow(sh)) errs.push("pilot unconscious: no combat action (5.7)");
    else if (leavingNow(sh)) errs.push("pilot bailing out this turn: no attacks (13.5)");
    if (parseCarry(sh.mcarry).dis) errs.push("pilot disoriented: no attacks (16.2, 32.3)");
    if (unseenWhy(sh, tg)) errs.push(callsign(tg) + " is " + unseenWhy(sh, tg));
    if (sh.pq === "Recruit" && sh.wia) errs.push("a wounded recruit may not attack (13.1)");
  }

  // ---- le tir aux armes fixes préparé : tout ce qui se calcule avant le jet ----
  //  Gros canons (37 mm et plus, 10.4) : jamais avec les autres armes ; s'ils sont choisis ensemble, deux attaques (S.second = les gros
  //  canons, après les petites armes) dans le même tir.
  function shotOf(sh, opt) {
    const a = adcOf(sh), tg = state.planes.find(q => q.id === opt.tgt);
    if (!a || !tg) return shotPart(sh, opt);
    if (opt.mid) return midShot(sh, opt);                         // tir frontal pendant le mouvement (10.3, 05rc)
    const use = a.guns.filter(g => !isDefGun(g) && (!opt.groups || opt.groups.includes(g.id)) && !gunOut(sh, g) && ammoLeft(sh, g) > 0);
    const big = use.filter(isBig), small = use.filter(g => !isBig(g));
    if (!big.length || !small.length) return shotPart(sh, opt);
    const ids = L => Object.assign({}, opt, { groups: L.map(g => g.id) }), A = shotPart(sh, ids(small)), B = shotPart(sh, Object.assign(ids(big), { sight: false }));
    if (!A.af && B.af) return B; if (!B.af) return A;
    B.errs.filter(e => !A.errs.includes(e)).forEach(e => A.errs.push(BIG_TXT + e));
    A.second = B;
    return A;
  }
  const BIG_TXT = "37mm or larger guns: ";
  //  opt = { tgt, groups, burst ("normal" | "half" | "long" ; lb = long, compatibilité), ts, rate, slip, snaps, fof, ovr, crack, area, tail }
  function shotPart(sh, opt) {
    const a = adcOf(sh), tg = state.planes.find(q => q.id === opt.tgt), S = { errs: [], warns: [], mods: [], sh, tg, notes: [] };
    if (!a) { S.errs.push("no data card for " + callsign(sh)); return S; }
    if (!tg) { S.errs.push("choose a target"); return S; }
    const ta = adcOf(tg); if (!ta) { S.errs.push("no data card for the target"); return S; }
    const mvt = thisMove(sh), burst = opt.burst || (opt.lb ? "long" : "normal");
    attackBans(sh, tg, S.errs);
    // ---- position : même hex → l'avion arrivé en dernier est reculé d'un hex le long de son cap (8.2, 10.2) ----
    const h0 = rangeHex(sh, tg);
    let from = { c: sh.c, r: sh.r, hex2: sh.hex2 }, to = { c: tg.c, r: tg.r, hex2: tg.hex2 };
    const sSeq = mvt ? mvt.seq : 0, tSeq = thisMove(tg) ? thisMove(tg).seq : 0;
    if (h0 === 0) {
      const back = q => stepFrom(q, norm360(scr(q.head) + 180)) || q;
      if (sSeq >= tSeq) from = back(sh); else to = back(tg);
      S.shifted = sSeq >= tSeq ? callsign(sh) : callsign(tg);
    }
    S.fof = mvt && mvt.ng ? "" : opt.fof !== undefined ? opt.fof : (mvt ? mvt.fof : "");      // NG : arc sans virage (5.9)
    S.hOk = inHArc(from, sh.head, S.fof, to);
    S.h = h0; S.dAlt = tg.alt - sh.alt; 
    const obl = clamp(sh.pitch + obliqueOf(sh, tg, a.guns.filter(g => !isDefGun(g) && (!opt.groups || opt.groups.includes(g.id)) && !gunOut(sh, g) && ammoLeft(sh, g) > 0), S.errs), -3, 3);   // armes obliques (10.2)
    S.vOk = inVArc(obl, h0, S.dAlt); S.vTxt = vArcTxt(obl, h0);
    S.v = vertRange(S.dAlt); S.range = Math.max(S.h, S.v) + Math.floor(Math.min(S.h, S.v) / 2);
    if (!S.hOk) S.errs.push("target not in the horizontal field of fire (" + (S.fof ? "turning " + (S.fof === "L" ? "left" : "right") : "not turning") + ", 9.2)");
    if (!S.vOk) S.errs.push("target not in the vertical field of fire (" + pitchName(sh.pitch, sh.bank) + ": " + S.vTxt + "; it is " + Math.abs(S.dAlt) + " ft " + (S.dAlt >= 0 ? "higher" : "lower") + ", 9.2)");
    if (S.range === 0) {                                                  // 10.2 : range 0
      if (!(sSeq > tSeq)) S.errs.push("range 0 attack: the shooter must have entered the position after the target (10.2)");
      if (Math.abs(S.dAlt) > 200 && h0 === 0) S.errs.push("range 0 attack: within 200 ft of the target (10.2)");
    }
    // ---- armes fixes ----
    const want = opt.groups || a.guns.filter(g => !isDefGun(g)).map(x => x.id);
    const use = a.guns.filter(g => !isDefGun(g) && want.includes(g.id) && !gunOut(sh, g) && ammoLeft(sh, g) > 0);
    S.use = use;
    if (!use.length) S.errs.push("no fixed gun group with ammunition selected");
    S.af = use.reduce((t, g) => t + (((a.gunAF[g.id] || [])[S.range]) || 0), 0);
    if (use.length && !S.af) S.errs.push("no attack factor at range " + S.range + " (9.1)");
    // ---- déflexion, défense ----
    const b1 = relBearing(sh, tg), b2 = relBearing(tg, sh), spin = isSpin(tg);
    S.defl = deflection(sh, tg);
    if (opt.wd && opt.wd.mult > S.defl.mult) S.defl = Object.assign({}, S.defl, { fin: opt.wd.fin, mult: opt.wd.mult, how: S.defl.how + "; both fire head-on: the worse of the two deflections (10.3)" });
    if (S.defl.fin === 0 && !inHArc(from, sh.head, "", to)) { S.defl = Object.assign({}, S.defl, { fin: 30, mult: 2, how: S.defl.how + "; 0° only in the non-turning arc: 30°" }); }
    S.headOnLine = !spin && b1 !== null && Math.abs(b1) < 0.01 && b2 !== null && Math.abs(b2) < 0.01 && S.defl.fin >= 150;
    S.mult = Math.max(1, S.defl.mult - (S.headOnLine ? 1 : 0));
    S.ds = ta.def * S.mult;
    S.on12 = b2 !== null && Math.abs(b2) < 0.01;                            // tireur sur la ligne 12:00 de la cible (critiques)
    S.beam = !spin && S.defl.fin === 90 && b2 !== null && Math.abs(Math.abs(b2) - 90) < 0.01;
    S.headOn = S.defl.fin >= 150 && b2 !== null && Math.abs(b2) <= 30.01;
    if (S.headOn && S.range === 0) S.errs.push("head-on attacks at range 0 are not allowed (10.3)");
    // ---- tracking shot et long burst (10.1) : la cible a bougé avant le tireur ; points du mouvement dans le champ horizontal ----
    const tMv = thisMove(tg), movedBefore = !!(mvt && tMv && tMv.seq < mvt.seq);
    S.lbAmmo = use.every(g => ammoLeft(sh, g) >= 2);
    if (mvt && mvt.pts && mvt.pts.length) {
      const inF = mvt.pts.map(q => inHArc(q, q.head, mvt.ng ? "" : q.trn, to)), n = inF.length, need = Math.ceil(fvt(mvt.fps || n, 3) - 1e-9);
      let tail = 0; for (let i = n - 1; i >= 0 && inF[i]; i--) tail++;
      S.fpIn = inF.filter(Boolean).length; S.fpTail = tail; S.fpNeed = need; S.fpN = n;
      S.lbOk = movedBefore && S.lbAmmo && S.fpIn >= need;
      S.tsOk = movedBefore && tail >= need && S.defl.fin <= 60;
    } else { S.lbOk = !!opt.ovr && S.lbAmmo; S.tsOk = !!opt.ovr && S.defl.fin <= 60; S.paper = true; }
    if (mvt && mvt.ng) { S.lbOk = false; S.tsOk = false; }
    if (spin) S.tsOk = false;
    S.movedBefore = movedBefore;
    // 10.1 : 2.0 munitions par arme suffisent pour DÉCLARER un long burst (hors NG) ; S.lbOk (cible bougée avant, FOV 2/3)
    //  ne conditionne QUE le bonus de colonne (plus bas) — distinction nécessaire pour la recrue (13.1, ci-dessous), qui
    //  tire toujours en rafale longue même sans ce bonus
    S.lbCan = S.lbAmmo && !(mvt && mvt.ng);
    if (burst === "long" && !S.lbCan) S.errs.push("long burst not allowed (10.1: 2 ammo points in every group fired; not with NG rates)");
    if (opt.ts && !S.tsOk) S.errs.push("tracking shot not allowed (10.1: target moved first, in the field of fire for the last 2/3 of the FPs, final deflection 60° or less; not with NG rates or against a spinning aircraft)");
    // 13.1 : recrue = toujours rafale longue, même sans le bonus ; green = pas de demi-rafale DÉLIBÉRÉE (la bascule
    //  automatique vers une demi-rafale par manque de munitions, plus bas, n'est pas un choix et reste permise)
    if (sh.pq === "Recruit" && burst !== "long") S.errs.push("recruits always fire long bursts, even without the bonus (13.1): choose long burst");
    if (sh.pq === "Green" && burst === "half") S.errs.push("green pilots may not deliberately use half bursts (13.1)");
    // rafale de réglage (10.2.1) : mitrailleuses de nez avec 2 munitions, canons de 20 à 35 mm, portée 7 au plus
    if (opt.sight && canSight(sh)) {
      const mg = use.filter(isNoseMg), cn = use.filter(isCannon);
      if (!mg.length || !cn.length) S.errs.push("sighting burst: select the nose machine guns and the cannons (10.2.1)");
      else if (mg.some(g => ammoLeft(sh, g) < 2)) S.errs.push("sighting burst: 2 ammo points needed in the nose machine guns (10.2.1)");
      else if (S.range > 7) S.errs.push("sighting burst: range 7 at most (10.2.1)");
      else { S.sighting = true; S.notes.push("Sighting burst (10.2.1): nose machine guns use 2 ammo; on a miss the cannons use only " + (burst === "long" ? "1" : "0.5")); }
    }
    // gyro : tracking → facteur −1
    S.sight = sightOf(sh);
    if (opt.ts && S.tsOk && S.sight === "gyro") { S.mult = Math.max(1, S.mult - 1); S.ds = ta.def * S.mult; S.notes.push("gyro gunsight with tracking shot: deflection factor −1"); }
    // demi-point de munitions (10.1) : normal à −1 colonne si au moins la moitié des armes ont un point ; sinon demi-burst
    const nAll = use.reduce((t, g) => t + gunCount(g.weapon), 0), nHalf = use.filter(g => ammoLeft(sh, g) < 1).reduce((t, g) => t + gunCount(g.weapon), 0);
    S.burst = burst; S.ammoShift = 0;
    if (burst === "normal" && nHalf) { if (nHalf * 2 > nAll) { S.burst = "half"; S.notes.push("more than half the guns have only 0.5 ammo: half burst (10.1)"); } else if (!sh.crack) { S.ammoShift = -1; S.notes.push("some groups have only 0.5 ammo: one column left (10.1)"); } }
    S.odds = oddsOf(S.af, S.ds);
    // ---- modificateurs du LH (Combat Tables page 1 ; un LH plus BAS est meilleur) ----
    const M = (v, t) => { if (v) S.mods.push({ v, t }); };
    universalMods(sh, M, opt);
    M(wiaMod(sh), "pilot wounded" + (wiaMod(sh) > 20 ? " twice (doubled, 11.3)" : ""));
    if (syncRisk(sh, use)) S.warns.push("gun synchronization failed: after this shot, D10 ≤ 3 = propeller shot off, engine out (Combat Tables page 2)");
    M(-5 * (ta.size || 0), "target size " + (ta.size > 0 ? "+" : "") + ta.size);
    if (S.odds && S.odds.col >= 3) { const e = S.odds.excess, d = S.ds; M(e >= 2 / 3 * d ? -15 : e >= d / 2 ? -10 : e >= d / 3 ? -5 : 0, "excess firepower " + num(e) + " of " + d); }
    if (S.odds && S.odds.under) M(5 * S.odds.under, "odds under 1-6");
    const rate = rateUsed(sh, opt.rate); M(gMod(sh, rate), rate >= 1 ? RATES[rate] + " rate" : "");
    M(S.sight === "none" ? 40 : S.sight === "ring" ? 20 : (S.sight === "telescope" && S.defl.fin > 30) ? 15 : 0, S.sight === "none" ? "no gunsight" : S.sight + " gunsight");
    // harmonisation (10.2) : armes réelles dans les ailes
    wingHarmony(a, use, S.range, M);
    // armes d'aile déséquilibrées (10.2) : feu à portée 0 d'une aile ≥ 2 × l'autre (sauf fiche déséquilibrée d'origine)
    const af0 = (L, side) => L.filter(g => /^W/.test(g.id) && g.id.endsWith("-" + side)).reduce((t, g) => t + ((a.gunAF[g.id] || [])[0] || 0), 0);
    const uL = af0(use, "L"), uR = af0(use, "R"), dL = af0(a.guns, "L"), dR = af0(a.guns, "R");
    if ((uL || uR) && Math.max(uL, uR) >= 2 * Math.min(uL, uR) && !(Math.max(dL, dR) >= 2 * Math.min(dL, dR))) M(15, "unbalanced wing guns");
    // déflexion presque nulle (10.2) : ligne 12:00 du tireur sur la ligne 6:00 de la cible, déflexion ≤ 30°
    if (!spin && b1 !== null && Math.abs(b1) < 0.01 && b2 !== null && Math.abs(b2) >= 179.99 && S.defl.fin <= 30) M(-20, "near zero deflection (12:00 on the 6:00 line)");
    // lift-vector mismatch (10.2) : +5 par pas d'écart de bank et par avion ayant utilisé HT+
    if (!spin && !lvMatch(sh.bank, tg.bank, S.defl.fin)) {
      const n = (rate >= 2 ? 1 : 0) + (rateUsed(tg) >= 2 ? 1 : 0), d = bankDist(sh.bank, tg.bank);
      M(5 * n * d, "lift-vector mismatch " + BANKS[norm6(sh.bank)] + " / " + BANKS[norm6(tg.bank)] + " (" + d + " step" + (d > 1 ? "s" : "") + " × " + n + " aircraft at HT+)");
    }
    // vitesses combinées > 6.0 (10.2) : +5 par point (ou fraction) au-delà
    S.cs = combSpeed(S.defl.fin, sh.speed, tg.speed);
    if (S.cs > 6) M(5 * Math.ceil(S.cs - 6 - 1e-9), "combined speed " + fmt1(S.cs));
    S.mod = S.mods.reduce((t, m) => t + m.v, 0);
    // ---- colonne : tracking +1, long burst +1, demi-burst −2 (crack shot −1), beam −1, demi-point de munitions −1 ----
    if (S.odds) {
      const sh2 = (opt.ts && S.tsOk ? 1 : 0) + (S.burst === "long" && S.lbOk ? 1 : 0) - (S.burst === "half" ? (sh.crack ? 1 : 2) : 0) - (S.beam ? 1 : 0) + S.ammoShift;
      let col = S.odds.col + sh2;
      const over = (S.odds.over || 0) + Math.max(0, col - 12), under = Math.max(0, -col);
      col = clamp(col, 0, 12);
      if (over) { S.mods.push({ v: -10 * over, t: "odds over 10-1" }); S.mod -= 10 * over; }
      if (under) { S.mods.push({ v: 5 * under, t: "odds under 1-6" }); S.mod += 5 * under; }
      S.col = col; S.shift = sh2;
    }
    S.ts = !!(opt.ts && S.tsOk);
    // tir frontal (10.3) : distance dans le CRR (1/3 de la vitesse combinée, arrondi au-dessus) → jet de détermination
    if (S.headOn) {
      S.crr = Math.ceil((sh.speed + tg.speed) / 3 - 1e-9); S.inside = S.crr + 1 - S.range;
      if (S.inside >= 1) {
        S.detNeed = [90, 80, 70, 50, 30][Math.min(5, S.inside) - 1];
        S.detMods = ({ Recruit: 10, Green: 5, Veteran: -5 }[sh.pq] || 0) + (sh.hero || sh.ace ? -5 : 0);
        S.warns.push("head-on attack inside the collision risk range (CRR " + S.crr + ", " + S.inside + " hex" + (S.inside > 1 ? "es" : "") + " inside): pilot determination % roll" + modTxt(S.detMods) + " ≤ " + S.detNeed + " to fire; danger zone: collision check if either enters 1 hex / ±300 ft of the other (10.3)");
      }
    }
    if (S.range === 0 && !opt.tail && !tailDeclared(sh.id, tg.id)) S.warns.push("range 0 attack: collision check at the end of the turn unless the shooter tails the target (10.2)");
    return S;
  }
  function wingHarmony(a, use, r, M) {                                  // armes d'aile synchronisées = armes de nez ici (10.2)
    const nb = L => L.reduce((t, g) => t + gunCount(g.weapon), 0), nAll = nb(use), nW = nb(use.filter(g => /^W/.test(g.id) && !syncWing(a, g)));
    if (nW && nW * 2 >= nAll) M(r === 2 ? -15 : r === 3 ? -10 : r > 3 ? 10 * (r - 3) : 0, "wing gun harmony A, range " + r);
    else if (nW) M(r === 2 || r === 3 ? -5 : r > 3 ? 5 * (r - 3) : 0, "wing gun harmony B, range " + r);
  }
  function shotText(S) {
    const L = [];
    L.push(callsign(S.sh) + " firing at " + callsign(S.tg));
    L.push(lineOf(S.tg)); L.push(lineOf(S.sh));
    if (S.shifted) L.push("Same hex: " + S.shifted + " entered last, moved back one hex for the field of fire (10.2)");
    L.push("Range: " + S.h + "H + " + S.v + "V = " + Math.max(S.h, S.v) + " + " + Math.floor(Math.min(S.h, S.v) / 2) + " (smaller halved, rounded down) = " + S.range);
    L.push("Initial Deflection: " + S.defl.init + "° (x" + DEFL_MULT[S.defl.init] + "), " + S.defl.how);
    L.push("Final Deflection: " + S.defl.fin + "° (x" + S.defl.mult + ")" + (S.mult !== S.defl.mult ? ", factor x" + S.mult + (S.headOnLine ? " (12:00 on the 12:00 line)" : "") : "") + (S.beam ? ", beam attack" : "") + (S.headOn ? ", head-on" : ""));
    const base = S.odds ? ODDS_COLS[S.odds.col] : "–";
    L.push("Attack: " + num(S.af) + ":(" + adcOf(S.tg).def + "x" + S.mult + ") = " + num(S.af) + ":" + S.ds + " = " + base + (S.shift ? ", " + (S.shift > 0 ? "+" : "") + S.shift + " column" + (Math.abs(S.shift) > 1 ? "s" : "") + " (" +
      [S.ts ? "tracking" : "", S.burst === "long" ? "long burst" : "", S.burst === "half" ? "half burst" : "", S.beam ? "beam" : "", S.ammoShift ? "0.5 ammo" : ""].filter(Boolean).join(", ") + ")" : "") + " Mods: " + modsTxt(S));
    S.notes.forEach(n => L.push(n));
    L.push("Final: " + (S.col !== undefined ? ODDS_COLS[S.col] : "–") + "; " + (S.mod > 0 ? "+" : "") + pad2s(S.mod));
    if (S.second) { const B = S.second; L.push("Then " + B.use.map(g => g.id + " " + g.weapon).join(", ") + ", resolved separately (10.4): " + num(B.af) + ":" + B.ds + ", final " + (B.col !== undefined ? ODDS_COLS[B.col] : "–") + "; " + (B.mod > 0 ? "+" : "") + pad2s(B.mod) + ", −5 per hit of the smaller guns. Mods: " + modsTxt(B)); }
    return L.join("\n");
  }

  // ---- coups critiques (11.2, Combat Tables page 2) ----
  //  nombre : une critique par multiple de la note des groupes ; notes différentes : hits distribués en cycle, de la note la plus basse
  //  renvoie l'arme à l'origine de chaque critique (les canons de 30 à 35 mm en font de doubles)
  function critList(hits, guns) {
    const R = guns.filter(g => g.crit > 0).sort((x, y) => x.crit - y.crit), out = []; if (!R.length) return out;
    for (let left = hits; left > 1e-9;) for (const g of R) { if (left + 1e-9 >= g.crit) { out.push(g); left -= g.crit; } else { left = 0; break; } }
    return out;
  }
  const critCount = (hits, ratings) => critList(hits, ratings.map(crit => ({ crit }))).length;
  const AREA = d => d <= 2 ? "Engine" : d <= 4 ? "Fuel tanks" : d === 5 ? "Hollow space" : d === 6 ? "Cockpit" : d <= 8 ? "Wings" : d === 9 ? "Equipment" : "Flight controls";
  //  équipage de la fiche, un nom par membre ; « Two pilots » = pilot, co-pilot ; « 3 x gunners » = trois gunners (G3M)
  const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
  const crewNames = p => String((adcOf(p) || {}).crew || "Pilot").split(/,|\band\b/).map(x => x.trim().replace(/\.$/, "")).filter(Boolean).flatMap(x => {
    const m = /^(one|two|three|four|five|six|\d)\s*(?:x\s+)?(.+?)s?$/i.exec(x); if (!m) return [x];
    const n = NUMW[m[1].toLowerCase()] || +m[1], w = m[2];
    return Array.from({ length: n }, (_, i) => /^pilot$/i.test(w) ? (i ? "co-pilot" : "pilot") : w + " " + (i + 1));
  });
  //  membre d'équipage qui sert l'arme défensive g : nom marqué « (FG) », sinon les « gunner » dans l'ordre des armes non marquées
  function gunnerIdx(p, g) {
    const N = crewNames(p), tag = i => (/\(([A-Z]{2}\d?)\)/.exec(N[i]) || [])[1], defs = ((adcOf(p) || {}).guns || []).filter(isDefGun).map(x => x.id);
    const t = N.findIndex((x, i) => tag(i) === g.id); if (t >= 0) return t;
    const free = defs.filter(id => !N.some((x, i) => tag(i) === id)), gun = N.map((x, i) => i).filter(i => i > 0 && !tag(i) && /gunner/i.test(N[i]));
    const k = free.indexOf(g.id); return k >= 0 && k < gun.length ? gun[k] : -1;
  }
  const crewSt = p => { const n = crewNames(p).length; p.crew = Array.from({ length: n }, (_, i) => (p.crew || [])[i] || (i === 0 && p.wia ? "WIA" : "")); return p.crew; };
  //  indices d'équipage « pilote » (pilot / co-pilote) : un avion « Two pilots » (G3M2, H6K4…) a deux pilotes, chacun capable
  //  de voler l'avion seul (note finale de 13.1, « In A/C with no pilots left… ») ; l'avion n'est abattu que si AUCUN pilote
  //  (ni le pilote, ni un éventuel co-pilote) ne peut plus voler, pas dès que le PREMIER meurt.
  const pilotIdxs = p => crewNames(p).map((n, i) => i).filter(i => /^(co-)?pilot$/i.test(crewNames(p)[i]));
  const flyable = (C, i) => C[i] !== "KIA" && C[i] !== "OUT" && C[i] !== "BAIL";   // BAIL : sauté en parachute (05ra)
  const activePilot = p => { const C = crewSt(p); return pilotIdxs(p).find(i => flyable(C, i)); };          // undefined : plus aucun pilote
  //  un bombardier ou navigateur vivant (indemne), s'il y en a un, pour la prise de commande de secours (11.3)
  const bombNavIdx = p => { const C = crewSt(p), N = crewNames(p); return N.map((n, i) => i).filter(i => /bomb|nav/i.test(N[i])).find(i => flyable(C, i)); };
  //  qualité du pilote à l'indice donné : le pilote principal garde p.pq ; un co-pilote a sa propre qualité (p.pq2, un
  //  niveau de moins que le pilote par défaut, 13.2) — utilisée dès qu'il devient le seul pilote capable de voler (11.3)
  const pilotQty = (p, idx) => idx === 0 ? (PQ.includes(p.pq) ? p.pq : "Regular") : (PQ.includes(p.pq2) ? p.pq2 : PQ[Math.max(0, PQ.indexOf(PQ.includes(p.pq) ? p.pq : "Regular") - 1)]);
  //  modificateur du pilote aux commandes : blessé +20, doublé après la 2e blessure tant qu'il tient encore (p.dis { indice: dernier tour }, 11.3)
  const wiaMod = p => { const i = activePilot(p); return i === undefined ? (p.wia ? 20 : 0) : crewSt(p)[i] === "WIA" ? ((p.dis || {})[i] ? 40 : 20) : 0; };
  //  évanouis (5.7) : outN { indice: nombre de tours }, à partir du tour suivant ; plus aucun pilote conscient → report « GLOCn » dans
  //  la ligne de position (vol au hasard, 5.7.1), n = le premier pilote qui revient à lui. Renvoie les reports.
  function knockOut(p, outN, carry) {
    p.glocC = Object.assign({}, p.glocC);
    Object.keys(outN).forEach(i => { p.glocC[i] = Math.max(p.glocC[i] || 0, state.turn + outN[i]); });
    const P = livePilots(p), left = P.filter(i => !(p.o2out || []).includes(i)).map(i => (p.glocC[i] || 0) - state.turn);
    if (!left.length || left.some(n => n <= 0)) return carry;
    const cs = parseCarry(carry); cs.gloc = Math.max(cs.gloc || 0, Math.min(...left)); return carryText(cs);
  }
  //  synchronisation des armes perdue (monomoteur, armes de nez) : risque à chaque tir
  const syncRisk = (p, use) => count(p, "Gun synchronization failed") > 0 && engCount(p) === 1 && !dmgOf(p).allOut && use.some(g => propGun(adcOf(p), g));
  //  un moteur (numéro i sur un multimoteur) se grippe (11.3)
  const engTag = (p, i) => engCount(p) > 1 ? " (E" + i + ")" : "";
  function seize(p, i) {
    const n = engCount(p), e = engState(p)[(i || 1) - 1]; if (!e || e.seized) return false;
    p.crits = (p.crits || []).concat("Engine seizes" + engTag(p, e.i));
    if (n === 1) ((adcOf(p) || {}).guns || []).filter(g => propGun(adcOf(p), g) && !gunOut(p, g)).forEach(g => { p.gunsOut = (p.gunsOut || []).concat(g.id); });
    return true;
  }
  //  oxygène (11.3) : classe H, le premier coup est sans effet (circuit de secours) ; délai compté à partir de p.o2turn
  function loseO2(p) { p.crits = (p.crits || []).concat("Oxygen out"); const ok = count(p, "Oxygen out") >= (clsOf(p) === "H" ? 2 : 1); if (ok && !p.o2turn) p.o2turn = state.turn; return ok; }
  const o2Limit = p => 15 - 5 * Math.max(0, bandIdx(bandOf(p.alt)) - 2);
  //  trop de fuites sur le même moteur (Combat Tables page 2) : 2 (refroidi par liquide), 3 (à air) → grippé
  const leaksOut = (p, e) => radial(adcOf(p)) ? e.oil + e.cool >= 3 : e.oil + e.cool >= 2;
  const radial = a => /radial/i.test((a && a.enginePower) || "");
  const destroysAt = (p, k) => ["M", "H"].includes(clsOf(p)) ? 3 : 2;            // deux longerons / queues : F, L ; trois : M et plus
  function shotDown(tg, sh, why, L) {
    if (tg.status) return;
    tg.status = "destroyed"; tg.killedTurn = state.turn; tg.killedStep = ""; tg.downT = state.turn; tg.downWhy = why; if (tg.bail) tg.bail = Object.assign({}, tg.bail, { n0: tg.bail.n || 0 }); L.push(callsign(tg) + (/abandon/.test(why) ? " is lost (" : " is shot down (") + why + ")");
    if (sh && sh.side !== tg.side) { state.boost = Object.assign({}, state.boost, { [sh.side]: state.turn + 2 }); L.push(SIDES[sh.side].name + " side: +2 to initiative rolls for the next two game turns (8.1)"); }
  }
  // un critique : zone (D10 + mods), puis effet (times fois : critiques doubles ou triples des gros calibres, 11.2) ; ctx = { sh, defl, on12, beam, range, crack, area, dc (double crack), def (tir défensif), frontArc, rearArc }
  function applyCrit(tg, ctx, L, i, times) {
    const ta = adcOf(tg), sh = ctx.sh;
    let am = 0; const why = [];
    // moteur au milieu du fuselage : pas de modificateur ; moteur à l'arrière : inversés ; Do 335 : −1 des deux côtés (17.4)
    const pl = engPlace(ta), am1 = (v, t) => { am += v; why.push((v > 0 ? "+" : "−") + Math.abs(v) + " " + t); };
    if (pl === "both") { if (ctx.front || ctx.rear) am1(-1, "engine at each end (17.4)"); }
    else if (pl === "push") { if (ctx.front) am1(1, "front, pusher (17.4)"); if (ctx.rear) am1(-1, "rear, pusher (17.4)"); }
    else if (pl === "mid") { if (ctx.front || ctx.rear) why.push("no front / rear modifier, mid-fuselage engine (17.4)"); }
    else { if (ctx.front) { am1(-1, "front"); if (ctx.on12) am1(-1, "12:00 line"); } if (ctx.rear) am1(1, "rear"); }
    if (engines(ta) > 1) { am--; why.push("−1 multi-engine"); }
    const ad = dieRoll(10, "critical area", sh), cr = ctx.range <= 2 && sh && sh.crack ? (+ctx.crack || 0) : 0;
    let area = AREA(ad + am + cr);
    if (ctx.area && sh && sh.crack === 2 && ctx.range <= 2) area = ctx.area;
    L.push("  Crit " + i + ": area D10 " + ad + (why.length ? " " + why.join(" ") : "") + (cr ? " " + (cr > 0 ? "+" : "") + cr + " crack shot" : "") + " → " + area + (times > 1 ? " (" + (times === 2 ? "double" : "triple") + " critical)" : ""));
    for (let k = 0; k < (times || 1); k++) critEffect(tg, area, ctx, L, 0);
  }
  function critEffect(tg, area, ctx, L, depth) {
    const ta = adcOf(tg), sh = ctx.sh, add = c => { tg.crits = (tg.crits || []).concat(c); if (/fire/i.test(c)) tg.fireNew = Object.assign({}, tg.fireNew, { [c]: state.turn }); }, has = c => count(tg, c);
    const d10 = what => dieRoll(10, what, sh), out = t => L.push("    " + t);
    if (isGlider(ta)) { if (area === "Engine") area = "Cockpit"; else if (area === "Fuel tanks" || area === "Equipment") { out("cargo bay hit: no effect on the flight (17.6)"); return; } }
    const kill = why => shotDown(tg, sh, why, L), wreck = why => { if (!tg.status) tg.wreck = true; kill(why); };   // wreck : épave, risque de collision (3.3)
    if (area === "Hollow space") { out("no effect"); return; }
    if (area === "Engine") {
      // multimoteur : quel moteur (au hasard, 11.2 ; un critique d'aile : un moteur d'aile) ; mods et effets propres à ce moteur
      const all = engState(tg), pool = ctx.wingEng ? all.filter(e => e.side !== "C") : all;
      const pick = pool.length > 1 ? pool[dieRoll(pool.length, "which engine (random, 11.2)", sh) - 1] : pool[0], ei = pick.i, tag = engTag(tg, ei), S = () => engState(tg)[ei - 1], multi = all.length > 1;
      if (multi) out(engName(tg, pick));
      const prior = multi ? ((tg.eng || {})[ei] || {}).hits || 0 : tg.engHits || 0, m = (radial(ta) ? 2 : 0) + (ta.prot.engine || 0) - (prior ? 2 : 0) - ((thisMove(tg) || {}).emer ? 1 : 0);
      const d = d10("critical effect (engine)"), r = d + m; tg.engHits = (tg.engHits || 0) + 1;
      if (multi) tg.eng = Object.assign({}, tg.eng, { [ei]: Object.assign({}, (tg.eng || {})[ei], { hits: prior + 1 }) });
      const lose = k => { for (let j = 0; j < k; j++) add("Power loss" + tag); };
      const fire = () => { if (count(tg, "Major fire") && tg.crits.includes("Major fire" + tag)) return "already a major fire on this engine"; if (!tg.crits || !tg.crits.includes("Minor fire" + tag)) { add("Minor fire" + tag); return "minor fire breaks out"; }
        tg.crits = tg.crits.filter(c => c !== "Minor fire" + tag); add("Major fire" + tag); return "second minor fire on this engine: major fire"; };
      out("engine D10 " + d + modTxt(m) + " = " + r);
      const leak = () => { const liq = !radial(ta); add((liq ? "Coolant leak" : "Oil leak") + tag); out(liq ? "coolant leak (white smoke)" : "oil leak (white smoke)");
        if (leaksOut(tg, S()) && seize(tg, ei)) out("too many leaks: engine seized"); };
      if (r <= 1) { if (seize(tg, ei)) out("engine seized: no power, windmilling propeller (2 decel per turn), synchronized guns lost"); else out("engine already out: no more effect"); }
      else if (r <= 3) leak();
      else if (r === 4) out(fire());
      else if (r <= 6) { lose(1); out("lose 1 step of power"); }
      else if (r === 7) { const e = d10("engine: odd minor fire, even 2 power steps"); if (e % 2) out("D10 " + e + ": " + fire()); else { lose(2); out("D10 " + e + ": lose 2 steps of power"); } }
      else if (r === 8) { add("Oil leak" + tag); const e = d10("oil leak: odd oil on canopy, even smoldering oil"); if (e % 2 && (!multi || pick.side === "C")) { add("Oil on canopy"); out("oil leak, D10 " + e + ": oil on canopy (no tailing, gunsight useless, −2 initiative)"); } else if (e % 2) out("oil leak, D10 " + e + ": no oil on the canopy (wing engine)"); else { add("Smoldering oil" + tag); out("oil leak, D10 " + e + ": smoldering oil"); }
        if (leaksOut(tg, S()) && seize(tg, ei)) out("too many leaks: engine seized"); }
      else { const e = d10("engine: odd 1 power step, even no effect"); if (e % 2) { lose(1); out("D10 " + e + ": lose 1 step of power"); } else out("D10 " + e + ": no effect"); }
      if (S().loss >= 5 && all[ei - 1].loss < 5) { if (multi) out("five power steps lost: engine disabled, windmilling propeller"); else if (seize(tg)) out("five power steps lost: engine disabled"); }
      return;
    }
    if (area === "Fuel tanks") {
      const prior = tg.fuelHits || 0, m = (ta.prot.fuel || 0) - (prior ? 2 : 0) - has("Major fuel leak") - (tanksN(tg) ? 1 : 0) - (isRkt(ta) ? 3 : 0);
      const d = d10("critical effect (fuel)"), r = d + m; tg.fuelHits = prior + 1;
      out("fuel D10 " + d + modTxt(m) + " = " + r);
      if (r <= 1) { out("the aircraft explodes"); explode(tg, sh, "fuel tank explosion", false, L); }
      else if (r === 2 || (r === 3 && (ta.prot.fuel || 0) <= 0)) { add("Fuel fire"); out("fuel fed fire (major fire, large flames)"); }
      else if (r <= 4) { add("Major fuel leak"); out("major fuel leak"); }
      else if (r <= 8) { add("Fuel leak"); out("steady fuel leak"); }
      else out("minor fuel loss: no effect at combat scale");
      return;
    }
    if (area === "Cockpit") {
      const m = ctx.noProt ? 0 : Math.max(0, (ta.prot.cockpit || 0) - (ctx.beam ? 1 : 0));
      const d = d10("critical effect (cockpit)"), r = d + m;
      out("cockpit D10 " + d + modTxt(m) + " = " + r);
      // 8 hommes ou plus : un deuxième jet, 7 ou plus = vide (Combat Tables page 2)
      if (!ctx.second && crewNames(tg).length >= 8) { const d2 = d10("critical effect (cockpit, crew of 8 or more)"), r2 = d2 + m;
        out("crew of 8 or more, second D10 " + d2 + modTxt(m) + " = " + r2 + (r2 >= 7 ? ": hollow space" : "")); if (r2 <= 6) crewHit(tg, r2 <= 3 ? "KIA" : "WIA", ctx, L); }
      if (r <= 3) crewHit(tg, "KIA", ctx, L);
      else if (r <= 6) crewHit(tg, "WIA", ctx, L);
      else if (r <= 8) { out("equipment and flight controls:"); if (depth < 2) { critEffect(tg, "Equipment", ctx, L, depth + 1); critEffect(tg, "Flight controls", ctx, L, depth + 1); } }
      else { out("equipment:"); if (depth < 2) critEffect(tg, "Equipment", ctx, L, depth + 1); }
      return;
    }
    if (area === "Wings") {
      const m = (clsOf(tg) === "H" ? 1 : 0) - (isSevere(tg) ? 1 : 0), d = d10("critical effect (wing)"), r = d + m;
      out("wing D10 " + d + modTxt(m) + " = " + r);
      const wingGuns = n => { const G = ta.guns.filter(g => /^W/.test(g.id) && !gunOut(tg, g)).slice(0, n); if (!G.length) { out("no wing weapon left: hollow space"); return; } G.forEach(g => { tg.gunsOut = (tg.gunsOut || []).concat(g.id); }); out(G.map(g => g.id).join(", ") + " disabled"); };
      if (r <= 1) { out("wing spar fails: the wing rips off"); wreck("wing ripped off"); }
      else if (r <= 3) { add("Wing spar"); out("wing spar damaged (−1.0 safe dive speed, BT+ overstress risk)"); if (has("Wing spar") >= destroysAt(tg)) wreck(has("Wing spar") + " wing spar hits"); }
      else if (r === 4) { add("+1 Bank / Slip"); out("ailerons hit: +1 bank and slip / skid FPs, no snap rolls"); }
      else if (r === 5) wingGuns(2);
      else if (r === 6) { const e = d10("wing: odd gear, even flaps"); add(e % 2 ? "Landing gear damaged" : "Flaps jammed"); out("D10 " + e + ": " + (e % 2 ? "landing gear damaged" : "flaps jammed")); }
      else if (r === 7) { const e = d10("wing: odd wing engine, even fuel"); if (e % 2) { if (engines(ta) > 1) { out("D10 " + e + ": wing engine critical"); critEffect(tg, "Engine", Object.assign({}, ctx, { wingEng: true }), L, depth + 1); } else out("D10 " + e + ": no wing engine, no effect"); } else { out("D10 " + e + ": fuel critical"); critEffect(tg, "Fuel tanks", ctx, L, depth + 1); } }
      else if (r === 8) { if (tg.bomb || rktN(tg)) { const e = d10("bombs or rockets carried: explosion ≥ 6"); out("bombs or rockets carried, D10 " + e + (e >= 6 ? ": the aircraft explodes" : ": no explosion")); if (e >= 6) explode(tg, sh, "carried weapons explode", true, L); } else out("no bombs or rockets carried: no effect"); }
      else if (r === 9) wingGuns(1);
      else { add("+1 Decel"); out("torn surface skin: +1 decel per game turn"); }
      return;
    }
    if (area === "Equipment") {
      const d = d10("critical effect (equipment)");
      out("equipment D10 " + d);
      if (d === 1) crewHit(tg, "WIA", ctx, L);
      else if (d === 2) { add("Landing gear damaged"); out("landing gear jammed / damaged"); }
      else if (d === 3) { if (!hasGear(tg)) add("Landing gear damaged"); add("Gear / flap systems hit");
        out("gear / flap systems hit: " + (!hasGear(tg) ? "fixed gear damaged" : gearTrail(tg) ? "landing gear trails down (−1/3 max attainable speed, 1/2 start speed in decel)" : "landing gear already jammed") + (hasFlaps(tg) ? ", flaps jam in place" : "")); }
      else if (d === 4) { add("Gunsight lost"); out("fixed gunsight lost (+40 to its shots)"); }
      else if (d === 5) { const e = d10("equipment: odd oxygen, even radios"); if (e % 2) out("D10 " + e + ": oxygen out" + (loseO2(tg) ? "" : " (back-up system: no effect)"));  else { add("Radio out"); tg.noRadio = true; out("D10 " + e + ": radios and radar lost"); } }
      else if (d === 6) { if (engines(ta) === 1 && ta.guns.some(g => propGun(ta, g))) { add("Gun synchronization failed"); out("gun synchronization fails: if the nose guns are fired, D10 ≤ 3 = propeller shot off, engine out"); } else crewHit(tg, "WIA", Object.assign({}, ctx, { nonPilot: true }), L); }
      else if (d === 7) { add("Flight instruments out"); out("flight instruments out"); }
      else if (d === 8) { const g = ta.guns.find(x => !gunOut(tg, x)); if (g) { tg.gunsOut = (tg.gunsOut || []).concat(g.id); out(g.id + " disabled"); } else out("no weapon: oxygen out" + (loseO2(tg) ? "" : " (back-up system: no effect)")); }
      else if (d === 9) { add("Radio out"); tg.noRadio = true; out("navigation instruments, radios and radar knocked out"); }
      else { add("Exit jammed"); out("one exit / canopy jammed (+30 to bail out)"); }
      return;
    }
    if (area === "Flight controls") {
      const big = ["M", "H"].includes(clsOf(tg)); let d, r; do { d = d10("critical effect (flight controls)"); r = d + (big ? 1 : 0); } while (ctx.reroll && (r === 7 || r === 10));   // reroll : hélice dans la queue (23.2)
      out("flight controls D10 " + d + (big ? " + 1" : "") + " = " + r);
      const tail = () => { add("Tail structure"); out("tail structure hit (−1.0 safe dive speed)"); if (has("Tail structure") >= destroysAt(tg)) wreck(has("Tail structure") + " tail structure hits"); };
      if (r <= 2) tail();
      else if (r === 3) { if (big && !has("Cables severed")) { add("Cables severed"); out("key control cables severed: no effect on the first hit for M class and larger"); } else { out("key control cables severed: aircraft permanently out of control"); kill("control cables severed"); } }
      else if (r === 4) { if (has("Rudder out") || has("Elevators")) tail(); else { add("Rudder out"); out("rudder knocked out: no snap rolls, slips, skids or spin recovery"); } }
      else if (r === 5) { if (has("Rudder out") || has("Elevators")) tail(); else { add("Elevators"); out("elevators hit: TT rates or less"); } }
      else if (r === 6) { add("+1 Bank / Slip"); out("ailerons hit: +1 bank and slip / skid FPs, no snap rolls"); }
      else if (r === 7) { const e = d10("throttle: odd cruise, even jammed"), c = e % 2 ? "Throttle: cruise max" : "Throttle jammed", n = engCount(tg), hit = [];
        const next = () => { const P = engState(tg).filter(x => !hit.includes(x.i)), x = P.length > 1 ? P[dieRoll(P.length, "throttle: which engine (11.3)", sh) - 1] : P[0]; hit.push(x.i); add(c + engTag(tg, x.i)); return n > 1 ? " (" + engName(tg, x) + ")" : ""; };
        const who = next(); out("D10 " + e + ": " + (e % 2 ? "engine limited to cruise power or less" : "throttle jammed in place") + who);
        for (let k = 1; k < n; k++) { const f = d10("throttle: odd = another engine too (11.3)"); if (f % 2 === 0) { out("D10 " + f + ": no other engine affected"); break; } out("D10 " + f + ": another engine, same effect" + next()); } }
      else if (r === 8) { add("Cables jamming"); out("control cables jamming: D10 at the start of each move, odd = TT rates or less"); }
      else if (r === 9) { add("Sluggish controls"); out("controls sluggish: allowed rates reduced by one (EZ always)"); }
      else { const g = ta.guns.find(x => !gunOut(tg, x) && (isDefGun(x) || /^W/.test(x.id))); if (g) { tg.gunsOut = (tg.gunsOut || []).concat(g.id); out(g.id + " disabled"); } else out("no defensive or wing gun: no effect"); }
    }
  }
  // membre d'équipage touché : au hasard parmi les vivants ; 1re blessure d'un pilote = blessé (+20…), 2e = hors de combat (D10 : ≤ 5,
  //  encore 2 × D10 tours, sinon tué) ; non-pilote blessé = hors de combat ; deux blessures tuent ; avion abattu seulement quand
  //  PLUS AUCUN pilote (ni le pilote, ni un éventuel co-pilote) ne peut plus voler (13.1 ; pas de tour de rôle, cf. pilotIdxs) —
  //  SAUF si un bombardier ou navigateur encore valide tente alors de prendre les commandes (11.3, jet unique ≤ 40, une seule
  //  fois par avion, « bnRoll ») : succès = vole désormais comme un pilote recrue déjà blessé (pq Recruit + wia, pour de bon —
  //  toutes les restrictions 13.1 du recrue et le +20 blessé s'appliquent alors via p.pq / p.wia, sans code séparé) ; les
  //  qualités propres au PILOTE d'origine (as, héros, crack shot, gifted) ne s'appliquent plus à lui ; échec = abattu comme
  //  si personne n'avait tenté. Un avion sans bombardier ni navigateur vivant, ou qui a déjà tenté et raté, est abattu direct.
  function noPilotLeft(tg, sh, why, L) {
    const names = crewNames(tg), act = activePilot(tg);
    if (act !== undefined) {
      const q = pilotQty(tg, act);
      if (act > 0 && !tg.pilot0) tg.pilot0 = { pq: tg.pq, ace: tg.ace, hero: tg.hero, crack: tg.crack, gifted: tg.gifted };   // qualités du pilote d'origine (PV, 13.2)
      if (act > 0 && tg.pq !== q) { tg.pq = q; tg.ace = tg.hero = tg.gifted = false; tg.crack = 0; L.push("    " + (names[act] || "co-pilot") + " takes the controls (" + q.toLowerCase() + ", 13.2)"); }
      return;
    }
    if (tg.bnRoll) { shotDown(tg, sh, why, L); return; }
    const bn = bombNavIdx(tg);
    if (bn === undefined) { shotDown(tg, sh, why, L); return; }
    tg.bnRoll = true;
    const d = dieRoll(100, "bombardier/navigator takes over (11.3)", sh);
    if (!tg.pilot0) tg.pilot0 = { pq: tg.pq, ace: tg.ace, hero: tg.hero, crack: tg.crack, gifted: tg.gifted };
    if (d <= 40) { tg.pq = "Recruit"; tg.wia = true; tg.ace = tg.hero = tg.gifted = false; tg.crack = 0;
      L.push("    " + (names[bn] || "crew " + (bn + 1)) + " takes over the controls: % " + pad2(d) + " ≤ 40, flies the rest of the game as a WIA recruit pilot (11.3)"); }
    else { L.push("    no pilot left: % " + pad2(d) + " > 40, " + (names[bn] || "crew " + (bn + 1)) + " fails to take over"); shotDown(tg, sh, why, L); }
  }
  // ---- passage au tour suivant (tous les boutons « Next game turn ») : pilotes blessés deux fois au bout de leur délai (11.3),
  //  retour à la conscience sous la bande ML des hommes privés d'oxygène (1 + D5 tours, 5.7, 11.3) ; texte dans Combat › contrôles ----
  function advanceTurn() {
    const L = [];
    alive().forEach(p => {
      const C = crewSt(p), N = crewNames(p), D = p.dis || {};
      Object.keys(D).filter(i => D[i] <= state.turn).forEach(i => {
        p.dis = Object.assign({}, p.dis); delete p.dis[i];
        if (C[i] !== "WIA" || p.status) return;
        C[i] = "OUT"; L.push(callsign(p) + ": " + (N[i] || "pilot") + ", wounded twice, is now disabled (11.3)");
        noPilotLeft(p, planeById(((p.hitsLog || []).slice(-1)[0] || {}).by) || null, "pilot disabled", L);
      });
      if (!p.status && (p.o2out || []).length && bandIdx(bandOf(p.alt)) < 2) {
        const out = {}; p.o2out.forEach(i => { out[i] = Math.ceil(dieRoll(10, "recovery from oxygen loss, D5 (11.3)", p) / 2); L.push(callsign(p) + ": " + (N[i] || "crewman") + " below the ML band, recovers after " + (1 + out[i]) + " turns (11.3)"); out[i]++; });
        p.o2out = []; p.mcarry = knockOut(p, out, p.mcarry);
      }
    });
    bailTurn(L); hiddenTurn(L); surpTurn(L); breakTurn(L); slTurn(L); loadTurn(L); gndTurn(L); cvTurn(L); groundTurn(L); dzTurn();
    state.turn++; nightTurn(L);
    // moteur arrêté ce tour (11.3) : son feu s'éteint en D10 tours ; les contrôles de progression continuent jusque-là
    alive().forEach(p => Object.keys(p.eng || {}).forEach(i => {
      const g = p.eng[i], tag = engTag(p, i), burning = () => (p.crits || []).some(c => c === "Minor fire" + tag || c === "Major fire" + tag), nm = callsign(p) + " " + engName(p, engState(p)[i - 1] || { i, side: "C" });
      if (g.off === state.turn) {
        let t = nm + " is shut down";
        if (burning()) { const d = dieRoll(10, "engine shut down: fire out in D10 turns", p); p.eng = Object.assign({}, p.eng, { [i]: Object.assign({}, g, { fo: state.turn + d }) }); t += ": its fire goes out in " + d + " turn" + (d > 1 ? "s" : "") + " (D10)"; }
        L.push(t + " (11.3)");
      }
      if (g.fe === state.turn) L.push(nm + ": propeller feathered (11.3)");
      if (g.fo && state.turn >= g.fo) { if (burning()) L.push(nm + ": the fire goes out, engine shut down (Combat Tables page 2)"); p.crits = (p.crits || []).filter(c => c !== "Minor fire" + tag && c !== "Major fire" + tag); const q = Object.assign({}, g); delete q.fo; p.eng = Object.assign({}, p.eng, { [i]: q }); }
    }));
    if (L.length) state.checks = (state.checks || []).concat({ turn: state.turn, key: "turn:" + state.turn, text: L.join("\n") });
  }
  function crewHit(tg, kind, ctx, L) {
    const C = crewSt(tg), names = crewNames(tg), pilots = pilotIdxs(tg);
    const alive = C.map((s, i) => i).filter(i => C[i] !== "KIA" && C[i] !== "BAIL" && !(ctx.nonPilot && pilots.includes(i)));
    if (!alive.length) { L.push("    no living crew member: no effect"); return; }
    const i = alive.length > 1 ? alive[dieRoll(alive.length, "which crew member", ctx.sh) - 1] : alive[0], who = names[i] || "crew " + (i + 1);
    const isPilot = pilots.includes(i);
    const downIfNoPilot = why => noPilotLeft(tg, ctx.sh, why, L);
    if (kind === "KIA" || (!isPilot && C[i]) || (isPilot && (C[i] === "OUT" || (tg.dis || {})[i]))) {
      C[i] = "KIA"; L.push("    " + who + " killed" + (kind === "WIA" ? " (" + (isPilot ? "third" : "second") + " wound)" : ""));
      if (isPilot) downIfNoPilot("pilot killed");
      else if (i === tailManIdx(tg) && /none/i.test((adcOf(tg) || {}).blind || "")) L.push("    Rearmost crewman killed: blind to the rear except where another manned defensive gun covers (8.1.2)");
      return;
    }
    if (isPilot) {
      if (C[i] === "") { C[i] = "WIA"; tg.wia = true; L.push("    " + who + " wounded (+20 to his shots and stall / spin rolls)"); return; }
      const d = dieRoll(10, "disabled pilot", ctx.sh);
      if (d <= 5) { tg.dis = Object.assign({}, tg.dis, { [i]: state.turn + 2 * d }); L.push("    " + who + " wounded again: D10 " + d + " → functions " + 2 * d + " more combat turns (until the end of turn " + (state.turn + 2 * d) + "), wound modifiers doubled, then disabled (11.3)"); }
      else { C[i] = "KIA"; L.push("    " + who + " wounded again: D10 " + d + " ≥ 6, killed"); downIfNoPilot("pilot killed"); }
      return;
    }
    C[i] = "OUT"; L.push("    " + who + " wounded: out of action");
  }
  // dégâts d'un tir réussi (11.1, 11.2) : hits, critiques, sévère / détruit ; L reçoit le texte
  //  guns : armes du tir (note de critique, calibre) ; ctx.raw = % brut. 37 mm et plus : dégâts et critiques × 2 (× 3 dès 50 mm) ;
  //  30 à 35 mm : une critique sur deux est double, la première si le % brut est pair (11.2)
  function applyHits(tg, sh, hits, guns, ctx, L) {
    const ta = adcOf(tg), mult = guns.length && guns.every(g => bigMult(g) > 1) ? Math.max(...guns.map(bigMult)) : 1, list = critList(hits, guns), nc = list.length;
    const dmg = hits * mult; if (mult > 1) L.push("Big guns: " + hits + " × " + mult + " = " + dmg + " points of damage, " + (mult === 2 ? "double" : "triple") + " critical hits (11.2)");
    tg.hits = (tg.hits || 0) + dmg;
    tg.hitsLog = (tg.hitsLog || []).concat({ turn: state.turn, n: dmg, by: sh ? sh.id : "" });
    if (nc) L.push("Critical hits: " + hits + " hits, ratings " + guns.map(g => g.crit).join(" / ") + " → " + nc);
    let mid = ctx.raw % 2 ? 1 : 0;
    list.forEach((g, i) => applyCrit(tg, ctx, L, i + 1, mult > 1 ? mult : g.dbl ? 2 : isMid(g) && mid++ % 2 === 0 ? 2 : 1));   // toutes jouées, même si l'avion est déjà abattu (11.2)
    if (!tg.status && tg.hits > ta.dmg[1]) tg.wreck = true;
    if (!tg.status && tg.hits > ta.dmg[1]) shotDown(tg, sh, tg.hits + " hits > " + ta.dmg[1], L);
    else if (!tg.status && tg.hits > ta.dmg[0]) L.push(callsign(tg) + ": " + tg.hits + " hits > " + ta.dmg[0] + ", severely damaged (11.1)");
  }
  function rollLH(p, what) {
    const r = dieRoll(100, what, p), odd = r === 100 ? dieRoll(10, "00: even +130, odd −130", p) % 2 === 1 : false;
    return { r, base: baseLH(r, odd), txt: r === 100 ? "00 (" + (odd ? "odd" : "even") + ")" : pad2(r) };
  }
  function logShot(sh, rec) {
    state.shots = (state.shots || []).concat(rec);
    const lg = (sh.logs || []).find(x => x.turn === state.turn);
    if (lg) lg.text += "\n\n" + rec.text; else sh.logs = (sh.logs || []).concat({ turn: state.turn, text: "TURN" + pad2(state.turn) + "\n" + rec.text });
  }
  function fire(sh, opt) {
    const S = shotOf(sh, opt); if (S.errs.length) return null;
    const a = adcOf(sh), tg = S.tg, L = [shotText(S)];
    // détermination du tir frontal (10.3)
    if (S.detNeed) {
      const d = dieRoll(100, "head-on pilot determination", sh), r = d + S.detMods;
      L.push("Head-on determination: % " + pad2(d) + modTxt(S.detMods) + " = " + r + (r <= S.detNeed ? " ≤ " + S.detNeed + ": fires" : " > " + S.detNeed + ": the pilot aborts the shot"));
      // zone de danger (10.3) : activée dès la déclaration dans le CRR, que le tir parte ou non ; une seule tentative de collision
      //  (voir endChecks), expire sinon au tour suivant si jamais déclenchée (simplification : pas la géométrie exacte des lignes 3:00/9:00)
      state.dz = (state.dz || []).concat({ a: sh.id, b: tg.id, turn: state.turn, inside: S.inside, pq: sh.pq, hero: !!(sh.hero || sh.ace), gifted: !!sh.gifted });
      if (r > S.detNeed) { const rec = { turn: state.turn, sh: sh.id, tg: tg.id, text: L.join("\n"), range: S.range, tail: !!opt.tail, ts: false, aborted: true }; logShot(sh, rec); return rec; }
    }
    const h1 = shootPart(sh, S, opt, L, 0);
    if (S.second) { L.push("37mm or larger guns (10.4):"); shootPart(sh, S.second, opt, L, h1); }
    L.push("Ammo after the shot: " + a.guns.filter(g => !isDefGun(g)).map(g => g.id + " " + num(ammoLeft(sh, g)) + (gunOut(sh, g) ? " (out)" : "")).join(", "));
    const rec = { turn: state.turn, sh: sh.id, tg: tg.id, text: L.join("\n"), range: S.range, tail: !!opt.tail, ts: S.ts };
    logShot(sh, rec);
    return rec;
  }
  //  une attaque (un jet) ; prior = hits des petites armes juste avant, −5 chacun au jet des gros canons (10.4). Renvoie les hits.
  function shootPart(sh, S, opt, L, prior) {
    const a = adcOf(sh), tg = S.tg, R = rollLH(sh, "gun attack % vs " + callsign(tg)), fin = R.base + S.mod - 5 * prior;
    let hits = hitsAt(fin, S.col);
    const nNose = S.use.filter(g => noseLike(a, g) && ((a.gunAF[g.id] || [])[S.range] || 0) > 0).reduce((t, g) => t + gunCount(g.weapon), 0);
    if (hits > 1 && nNose >= 4) { const b = Math.floor(nNose / 4); hits += b; L.push("Concentrated nose guns: +" + b + " hit" + (b > 1 ? "s" : "") + " (10.2)"); }
    L.push("Roll: " + R.txt + " → base LH " + (R.base > 0 ? "+" : "") + R.base + (S.mod ? " " + (S.mod > 0 ? "+ " : "- ") + Math.abs(S.mod) : "") + (prior ? " - " + 5 * prior + " (hits of the smaller guns)" : "") + " = " + (fin > 0 ? "+" : "") + fin + " → " + (hits ? hits + " hit" + (hits > 1 ? "s" : "") : "miss"));
    // munitions : normal 1, demi 0.5, long 2 ; enrayage : % brut ≥ 85 en long burst, ≥ 98 sinon (10.1)
    sh.ammo = Object.assign({}, sh.ammo);
    const use1 = S.burst === "long" ? 2 : S.burst === "half" ? 0.5 : 1;
    //  rafale de réglage (10.2.1) : mitrailleuses de nez 2 ; canons 0.5 (1 en rafale longue) si le tir manque
    S.use.forEach(g => { sh.ammo[g.id] = Math.max(0, ammoLeft(sh, g) - (S.sighting && isNoseMg(g) ? 2 : S.sighting && isCannon(g) && !hits ? (S.burst === "long" ? 1 : 0.5) : use1)); });
    //  MK 108 et ShKAS : une de ces armes s'enraye dès 85, quelle que soit la rafale, en plus de l'enrayage normal (10.1)
    const jam = (G, why) => { if (!G.length) return; const g = G[G.length > 1 ? dieRoll(G.length, "gun jam: which group", sh) - 1 : 0]; sh.gunsOut = (sh.gunsOut || []).concat(g.id); sh.jamDef = Object.assign({}, sh.jamDef, { [g.id]: state.turn });
      L.push("Gun jam (roll " + R.txt + "): " + g.id + " jammed" + why + (g.rc ? "; recharge D10 ≤ 7 at the end of a turn" : g.rc === undefined ? "; if it is underlined on the data card, tick Recharge in the ADC tab" : "") + " (10.1)"); };
    if (R.r !== 100 && R.r >= 85) jam(S.use.filter(jamProne), ", unreliable type");
    if (R.r !== 100 && R.r >= (S.burst === "long" ? 85 : 98)) jam(S.use.filter(g => !gunOut(sh, g)), "");
    if (syncRisk(sh, S.use)) {
      const d = dieRoll(10, "gun synchronization failed: propeller shot off ≤ 3", sh);
      L.push("Gun synchronization failed: D10 " + d + (d <= 3 ? " ≤ 3: " + callsign(sh) + " shoots off its own propeller, engine out" : ": the propeller holds"));
      if (d <= 3) { seize(sh); sh.crits = sh.crits.concat("Propeller shot off"); }
    }
    if (hits) applyHits(tg, sh, hits, S.use.filter(g => (a.gunAF[g.id] || [])[S.range] > 0), { sh, front: S.defl.fin >= 150, rear: S.defl.fin <= 30, on12: S.on12, beam: S.beam, range: S.range, crack: opt.crack, area: opt.area, raw: R.r }, L);
    return hits;
  }

  // ---- tir défensif (10.5, Combat Tables page 5) ----
  //  Champs de tir des armes défensives (10.5) : codes FW 3.0, recopiés des fiches.
  //   arcs : secteurs [de, à, de exclu, à exclu] en clock lines, dans le sens horaire (« (05) - (07) » = [5, 7, true, true] ; [0, 12] = 360°) ;
  //   hi / lo : limites verticales par hex (« 6+ » = 6, « 9– » = −9, « A/C » = 0, U = illimité ; > 9 = U) ;
  //   ex : exceptions par secteur (autres limites, ou blind: true = angle mort entre ces limites) ;
  //   sides : arme à main tirée d'un côté au choix (G3M FG : désigné au début du combat, changer de côté = 3 tours sans tirer).
  //  Fiche D3A2 « Rear +30, high to low » convertie par le scénario Jolly Rogers : « 04 - 08 ; 6+ to -6, except 6 line U+ to (1/2)+ ».
  //  Fiche G3M2 m22 (dgCover) : FG 10 - 11 (left) or 01 - 02 (right), 3+ to 3– ; TT 360°, 6+ to A/C except 05 - 07 = 6+ to 3+ ;
  //  DG (05) - (07), 12+ to A/C ; LG 07 - 11, 9+ to 9–, except blind 10 - 11, 1+ to 1– ; RG 01 - 05, 9+ to 9–, except blind 01 - 02, 1+ to 1–.
  const U = Infinity;
  const DEF_ARCS = {
    "d3a2-val": { DG: { arcs: [[4, 8]], hi: 6, lo: -6, ex: [{ arc: [6, 6], hi: U, lo: 0.5 }] } },
    "g3m-m22-nell": {
      FG: { sides: { L: [10, 11], R: [1, 2] }, hi: 3, lo: -3, swap: 3 },
      TT: { arcs: [[0, 12]], hi: 6, lo: 0, ex: [{ arc: [5, 7], hi: 6, lo: 3 }] },
      DG: { arcs: [[5, 7, true, true]], hi: U, lo: 0 },
      LG: { arcs: [[7, 11]], hi: 9, lo: -9, ex: [{ arc: [10, 11], hi: 1, lo: -1, blind: true }] },
      RG: { arcs: [[1, 5]], hi: 9, lo: -9, ex: [{ arc: [1, 2], hi: 1, lo: -1, blind: true }] },
    },
  };
  const VZERO = { 1: 100, 2: 100, 3: 200, 4: 200, 5: 300, 6: 300, 7: 400, 8: 400, 9: 500, U: 600 };
  // ---- tir défensif dérivé automatiquement de la fiche (pour tout bombardier SANS entrée DEF_ARCS écrite à la main) ----
  //  Ne couvre que les fiches « DEFENSIVE GUN ARCS » (format « TW », dgCover déjà en grammaire clock-lines du 10.5 : une
  //  ligne « CODE: arc[, arc2 (side)], hi+ to lo- [except [blind] arc2b (=|,) hi2+ to lo2-] » par arme, séparées par « / »,
  //  comme G3M2 m22 — PAS les fiches « DEFENSIVE GUN COVERAGE » officielles en texte libre (D3A2 : « Rear +30, high to low,
  //  except… ») : ce texte n'a pas de grammaire fixe, et reste donc à transcrire à la main dans DEF_ARCS comme aujourd'hui.
  //  Un groupe non reconnu (grammaire différente) n'a simplement pas de champ de tir connu, comme pour TOUT avion sans
  //  entrée DEF_ARCS avant ce lot ; aucune régression possible. « Switching sides takes N turns » (notes) donne le swap.
  const numSide = (n, sign) => { if (/^U$/i.test(n)) return sign === "-" ? -U : U; if (/^A\/C$/i.test(n)) return 0; const v = /1\/2/.test(n) ? 0.5 : parseFloat(n.replace(/[()]/g, "")); return sign === "-" ? -v : v; };
  function parseVlim(s) {
    const m = /^\s*(U|A\/C|\(?\d+(?:\.\d+)?\)?|\(?1\/2\)?)\s*([+\-]?)\s*to\s*(U|A\/C|\(?\d+(?:\.\d+)?\)?|\(?1\/2\)?)\s*([+\-]?)\s*$/i.exec((s || "").trim());
    return m ? { hi: numSide(m[1], m[2] || "+"), lo: numSide(m[3], m[4] || "-") } : null;
  }
  function parseArcSpec(s) {
    s = (s || "").trim();
    if (/^360/.test(s)) return [0, 12];
    const m = /^\(?\s*(\d{1,2})\s*\)?\s*-\s*\(?\s*(\d{1,2})\s*\)?\s*$/.exec(s); if (!m) return null;
    return [(+m[1]) % 12, (+m[2]) % 12, s.startsWith("("), /\)\s*$/.test(s)];
  }
  function parseGunBody(body) {
    const hw = /^(.+?)\(left\)\s*,?\s*or\s*(.+?)\(right\)\s*,\s*(.+)$/i.exec(body);
    if (hw) {
      const L = parseArcSpec(hw[1]), R = parseArcSpec(hw[2]), V = parseVlim(hw[3]);
      return L && R && V ? { sides: { L, R }, hi: V.hi, lo: V.lo } : null;
    }
    const [main, ...rest] = body.split(/\bexcept\b/i);
    const mm = /^(.+?),\s*(.+)$/.exec(main.trim().replace(/,\s*$/, "")); if (!mm) return null;
    const arcs0 = parseArcSpec(mm[1]), V = parseVlim(mm[2]); if (!arcs0 || !V) return null;
    const out = { arcs: [arcs0], hi: V.hi, lo: V.lo };
    if (rest.length) {
      const ex = rest.join("except").trim(), blind = /^blind\b/i.test(ex), body2 = ex.replace(/^blind\s+/i, "");
      const em = /^(.+?)\s*(?:=|,)\s*(.+)$/.exec(body2);
      const a2 = em && parseArcSpec(em[1]), V2 = em && parseVlim(em[2]);
      if (a2 && V2) out.ex = [Object.assign({ arc: a2, hi: V2.hi, lo: V2.lo }, blind ? { blind: true } : {})];
    }
    return out;
  }
  function autoDefArcs(a) {
    if (!a || !a.dgCover) return null;
    const out = {}, swapM = /switching sides takes (\d+)/i.exec(a.notes || "");
    a.dgCover.split("/").forEach(part => {
      const m = /^\s*([A-Z]{2}\d?)\s*:\s*(.+)$/.exec(part); if (!m) return;
      const g = parseGunBody(m[2].trim());
      if (g) out[m[1]] = swapM && g.sides ? Object.assign(g, { swap: +swapM[1] }) : g;
    });
    return Object.keys(out).length ? out : null;
  }
  function defArcOf(p, g) {
    const a = adcOf(p) || {}, A = DEF_ARCS[a.id] || autoDefArcs(a);
    return A && A[g.id.replace(/-.*/, "")] || null;
  }
  //  b (relèvement, −180 à 180) dans le secteur a ? Lignes comprises, sauf celles entre ( ) ; à portée 0 (b null) : oui
  function inArc(b, a) {
    if (b === null) return true;
    const e = 0.01 / 30, c = ((b / 30) % 12 + 12) % 12, span = a[1] - a[0] >= 12 ? 12 : ((a[1] - a[0]) % 12 + 12) % 12;
    if (span === 12) return true;
    let pos = ((c - a[0]) % 12 + 12) % 12; if (12 - pos < e) pos = 0;
    if (pos > span + e) return false;
    if (a[2] && pos < e) return false;
    if (a[3] && Math.abs(pos - span) < e) return false;
    return true;
  }
  const arcTxt = a => a[1] - a[0] >= 12 ? "360°" : a[0] === a[1] ? pad2(a[0] || 12) + ":00 line" : (a[2] ? "(" : "") + pad2(a[0] || 12) + (a[2] ? ")" : "") + " - " + (a[3] ? "(" : "") + pad2(a[1] % 12 || 12) + (a[3] ? ")" : "");
  //  limite verticale (ft) d'un code à h hex ; à portée 0 : table des codes (Combat Tables page 5 ; U = 600)
  const vLim = (n, h) => n === 0 ? 0 : Math.sign(n) * (h === 0 ? (isFinite(n) ? VZERO[Math.min(9, Math.ceil(Math.abs(n)))] : VZERO.U) : isFinite(n) ? 100 * Math.ceil(Math.abs(n) * h - 1e-9) : U);
  //  décalage en attitude steep ou vertical (Combat Tables page 5) : secteur avant (09) à (03), secteur arrière 03 à 09 ; en montée, +5 (A/C : +3)
  //  devant et −5 (−3) derrière, l'inverse en piqué ; U+ / U− : illimité ou ramené à 6 selon le sens
  function vShift(p, b) {
    if (Math.abs(p.pitch) < 2 || b === null) return n => n;
    const up = (p.pitch > 0) === (Math.abs(b) < 89.99) ? 1 : -1;
    return n => { if (!isFinite(n)) return (n > 0) === (up > 0) ? n : Math.sign(n) * 6; const x = n + up * (n === 0 ? 3 : 5); return Math.abs(x) > 9 ? Math.sign(x) * U : x; };
  }
  const vTxt = n => n === 0 ? "A/C" : (isFinite(n) ? (Math.abs(n) === 0.5 ? "(1/2)" : Math.abs(n)) : "U") + (n > 0 ? "+" : "−");
  //  côté d'une arme à main : p.hhSide[g] = { side: "L" | "R", ready: tour où elle peut de nouveau tirer }
  const hhSideOf = (p, g) => (p.hhSide || {})[g.id] || null;
  function hhSwitch(p, g, want) {
    const A = defArcOf(p, g), cur = hhSideOf(p, g); if (!A || !A.sides) return;
    const side = want || (cur ? (cur.side === "L" ? "R" : "L") : "R");
    p.hhSide = Object.assign({}, p.hhSide, { [g.id]: { side, ready: cur ? state.turn + (A.swap || 0) : 0 } });
  }
  //  membre d'équipage de l'arme (gunnerIdx) hors de combat ?
  function gunnerOut(p, g) {
    const C = crewSt(p), i = gunnerIdx(p, g), off = k => C[k] === "KIA" || C[k] === "OUT" || C[k] === "BAIL" || asleep(p, k);
    if (i > 0) return off(i) ? crewNames(p)[i] : null;
    return C.length > 1 && C.slice(1).every((s, k) => off(k + 1)) ? "gunner" : null;
  }
  // ---- mitrailleur de queue tué (8.1.2) : « None » redevient « Rear », sauf là où une autre arme défensive encore servie couvre ----
  //  homme le plus en arrière : celui du « TG », sinon de l'arme au secteur le plus étroit parmi celles qui couvrent la ligne 6:00
  function tailManIdx(p) {
    const defs = ((adcOf(p) || {}).guns || []).filter(g => isDefGun(g) && !isStinger(g)), n = crewNames(p).length; if (!defs.length || n < 2) return -1;
    const span = g => { const A = defArcOf(p, g), x = A && (A.arcs || []).find(q => inArc(180, q)); return x ? (x[1] - x[0] >= 12 ? 12 : ((x[1] - x[0]) % 12 + 12) % 12) : 99; };
    const g = defs.find(x => /^TG/.test(x.id)) || defs.slice().sort((x, y) => span(x) - span(y))[0], i = g ? gunnerIdx(p, g) : -1;
    return i > 0 ? i : n - 1;
  }
  const tailManDead = p => { const i = tailManIdx(p); return i > 0 && ["KIA", "BAIL"].includes(crewSt(p)[i]); };
  //  t est-il dans le champ de tir (lignes d'horloge et hauteur, sans limite de portée) de l'arme g, servie par un homme valide ?
  function gunCovers(p, g, t) {
    const A = defArcOf(p, g); if (!A || gunnerOut(p, g)) return false;
    const b = relBearing(p, t), h = rangeHex(p, t), dAlt = t.alt - p.alt, hs = A.sides && hhSideOf(p, g), sf = vShift(p, b);
    if (!(A.sides ? (hs ? [A.sides[hs.side]] : Object.values(A.sides)) : A.arcs).some(x => inArc(b, x))) return false;
    const within = x => dAlt <= vLim(sf(x.hi), h) && dAlt >= vLim(sf(x.lo), h), E = (A.ex || []).filter(x => b !== null && inArc(b, x.arc));
    return within(E.filter(x => !x.blind).slice(-1)[0] || A) && !E.some(x => x.blind && within(x));
  }
  const rearCovered = (p, t) => ((adcOf(p) || {}).guns || []).some(g => isDefGun(g) && gunCovers(p, g, t));
  const gunnerWia = (p, g) => { const C = crewSt(p), i = gunnerIdx(p, g); return i > 0 ? C[i] === "WIA" : C.slice(1).some(s => s === "WIA"); };
  const firedDef = (p, g) => (state.shots || []).some(s => s.turn === state.turn && s.def && (s.guns || []).includes(p.id + ":" + g.id));
  // facteur selon la ligne d'horloge de la CIBLE par laquelle le tir arrive (Defensive Firepower Strength Modifiers)
  const defMult = b => { if (b === null) return 1 / 2; const x = Math.abs(b); return x < 0.01 ? 1 : x <= 30.01 ? 2 / 3 : x <= 90.01 ? 1 / 2 : x < 149.99 ? 1 / 3 : 1 / 2; };
  const defMultTxt = m => m === 1 ? "full" : m > 0.6 ? "2/3" : m === 0.5 ? "1/2" : "1/3";
  // un avion peut-il tirer avec ses armes défensives ce tour-ci (10.5) ?
  //  (tourelles FT, TT, BT, RT, WT : jusqu'à HT ; armes à main : TT, ou EZ pour un bombardier H ou M)
  const isTurret = g => /^(FT|TT|BT|RT|WT)/.test(g.id);
  function defFireWhy(p, g) {
    const mvt = thisMove(p), cls = (adcOf(p) || {}).cls || "F", fmd = /^(F|MF)/.test(cls) || /D/.test(cls), why = [];
    if (!canFire(p)) why.push("out of play"); if (p.gnd) why.push("on the ground");
    if (surprised(p) === "night") why.push("surprised at night: no gun fire yet (32.3)");
    if (mvt && mvt.ng) why.push("negative-G this turn");
    if (mvt && mvt.snaps) why.push("snap roll this turn");
    if ((mvt && mvt.anyInv) || isInv(p.bank)) why.push("inverted during the turn");
    if (Math.abs(p.pitch) === 3 && !fmd) why.push("ended in a vertical attitude");
    if (mvt && mvt.ooc) why.push("out of control");
    const r = rateUsed(p), tur = g && isTurret(g), lim = tur || fmd ? 2 : heavy(p) ? 0 : 1;
    if (r > lim) why.push(RATES[r] + " rate used (" + (tur ? "turrets: " : "manual guns: ") + RATES[lim] + " at most)");
    return why;
  }
  // un mitrailleur g de l'avion p peut-il tirer sur t ? { ok, why, range, af, mult }
  function defGunOn(p, g, t) {
    const A = defArcOf(p, g), a = adcOf(p), why = [];
    const go = gunnerOut(p, g); if (go) why.push(go + " out of action");
    if (gunOut(p, g)) why.push(g.id + " out of action");
    if (ammoLeft(p, g) <= 0) why.push("no ammunition");
    if ((p.reload || {})[g.id] >= state.turn) why.push("reloading until the end of turn " + p.reload[g.id]);
    if (firedDef(p, g)) why.push(g.id + " already fired this turn (10.5)");
    if (!A) { why.push("no field of fire known for " + g.id); return { ok: false, why }; }
    if (unseenWhy(p, t) && !nightReply(p, t) && !fcrOn(p, g, t)) why.push("target " + unseenWhy(p, t) + (nightHides(p, t) ? "; may be fired at after its own attack" : ""));
    if (parseCarry(p.mcarry).dis && !nightOn()) why.push("aircraft disoriented in clouds: no attacks (16.2)");
    const b = relBearing(p, t), h = rangeHex(p, t), dAlt = t.alt - p.alt;
    // arme à main : côté désigné (sinon le premier tir le désigne) ; changement de côté en cours
    const hs = A.sides && hhSideOf(p, g);
    if (hs && hs.ready > state.turn) why.push(g.id + " switching to the " + (hs.side === "L" ? "left" : "right") + " side: fires again on turn " + hs.ready);
    const arcs = A.sides ? (hs ? [A.sides[hs.side]] : Object.values(A.sides)) : A.arcs;
    const side = A.sides ? (hs ? hs.side : Object.keys(A.sides).find(k => inArc(b, A.sides[k]))) : null;
    if (!arcs.some(x => inArc(b, x))) why.push("not in the " + arcs.map(arcTxt).join(" or ") + " clock lines (" + clockOf(b) + ")");
    // limites verticales : celles du secteur d'exception où se trouve la cible, sinon celles de l'arme ; angles morts
    //  angle mort d'une seule ligne : seul l'avion le plus proche est gêné (« If on a line, only one is blind », 10.5)
    const line = (A.ex || []).some(x => x.arc[0] === x.arc[1] && b !== null && inArc(b, x.arc)) ? lineBlind(t) : null, spared = line && !line.tie && line.who !== p.id;
    const inEx = x => b !== null && inArc(b, x.arc) && !(spared && x.arc[0] === x.arc[1]), sf = vShift(p, b);
    const X = (A.ex || []).filter(x => !x.blind && inEx(x)).slice(-1)[0] || A, hi = vLim(sf(X.hi), h), lo = vLim(sf(X.lo), h);
    const howAlt = "it is " + Math.abs(dAlt) + " ft " + (dAlt >= 0 ? "higher" : "lower");
    if (dAlt > hi || dAlt < lo) why.push("not in the vertical field of fire (" + (X !== A ? arcTxt(X.arc) + ": " : "") + vTxt(sf(X.hi)) + " to " + vTxt(sf(X.lo)) + " per hex" + (Math.abs(p.pitch) >= 2 ? ", shifted by the " + pitchName(p.pitch, p.bank) + " attitude" : "") + "; " + howAlt + ")" + (line && line.tie && X !== A ? " unless another aircraft on the same line is the blind one (draw it below)" : ""));
    (A.ex || []).filter(x => x.blind && inEx(x)).forEach(x => {
      if (dAlt <= vLim(sf(x.hi), h) && dAlt >= vLim(sf(x.lo), h)) why.push("blind area " + arcTxt(x.arc) + ", " + vTxt(sf(x.hi)) + " to " + vTxt(sf(x.lo)) + " per hex (" + howAlt + ")");
    });
    const cr = crossedArcs(p, t); if (cr) why.push("no time to acquire: it moved after the gunner's aircraft and crossed from the " + cr + " arc with more HFPs than VFPs (10.5)");
    const range = totalRange(p, t), af = ((a.gunAF[g.id] || [])[range]) || 0;
    if (!af) why.push("range " + range + ": out of range");
    const mult = defMult(relBearing(t, p));
    return { ok: !why.length, why, range, af, mult, fp: Math.round(af * mult * 100) / 100, side };
  }
  // tir défensif combiné : gunners = [{ p, g }] ; règles de formation et de portée (8.5.3, 10.5)
  function defOf(target, gunners, o) {
    const S = { errs: [], warns: [], mods: [], notes: [], tg: target, parts: [] };
    if (!target) { S.errs.push("choose a target"); return S; }
    const ta = adcOf(target); if (!ta) { S.errs.push("no data card for the target"); return S; } if (target.gnd) S.errs.push(callsign(target) + " is on the ground");
    if (!(o && o.frat) && (initOf().unsighted || {})[target.id]) S.errs.push(callsign(target) + " started the turn unsighted (8.1.2)");
    gunners.forEach(({ p, g }) => {
      const w = defFireWhy(p, g), d = defGunOn(p, g, target);
      if (w.length || !d.ok) S.errs.push(callsign(p) + " " + g.id + ": " + w.concat(d.why).join("; "));
      else S.parts.push(Object.assign({ p, g }, d));
    });
    const planes = [...new Set(S.parts.map(x => x.p))];
    if (!planes.length) { if (!S.errs.length) S.errs.push("no defensive gun selected"); return S; }
    // formations : 2 hors formation, 3 en flexible, 6 en fixe (même formation)
    const I = initOf(), root = p => chainUp(p).slice(-1)[0], sameForm = planes.every(q => root(q) === root(planes[0]));
    const fixed = sameForm && planes.every(q => I.fixed ? I.fixed[q.id] : inFixed(q)), flex = sameForm && !fixed && planes.every(q => formTypeOf(q) === "flexible" && (!leaderOf(q) || formationCheck(q, leaderOf(q)).ok));
    const maxN = fixed ? 6 : flex ? 3 : 2;
    if (planes.length > maxN) S.errs.push(planes.length + " aircraft combining: at most " + maxN + (fixed ? " in the same fixed formation" : flex ? " in the same flexible formation" : " not in the same formation") + " (8.5.3)");
    const near = Math.min(...planes.map(q => totalRange(q, target)));
    S.parts.forEach(x => { if (x.range > near + 1 && planes.length > 1) S.errs.push(callsign(x.p) + ": range " + x.range + " > shortest formation range " + near + " + 1 (10.5)"); });
    // une seule attaque par note de critique (10.5)
    const crits = [...new Set(S.parts.map(x => x.g.crit))]; if (crits.length > 1) S.errs.push("combine only guns with the same critical rating (10.5)");
    const prev = (state.shots || []).filter(s => s.turn === state.turn && s.def && !s.mid && s.tg === target.id && crits.includes(s.crit));     // la réponse à un tir frontal en cours de mouvement n'empêche pas une autre attaque
    const turretF = planes.every(q => /^M?F/.test(cardCls(q)) && adcOf(q).guns.every(isDefGun));   // chasseur armé de sa seule tourelle : exempté (10.5)
    if (prev.length && !turretF && !(o && o.mid)) S.errs.push(callsign(target) + " already attacked this turn by defensive fire of critical rating " + crits.join(" / ") + " (10.5)");
    S.fp = Math.round(S.parts.reduce((t, x) => t + x.fp, 0) * 100) / 100;
    const byPlane = planes.map(q => ({ q, fp: S.parts.filter(x => x.p === q).reduce((t, x) => t + x.fp, 0), r: totalRange(q, target) })).sort((x, y) => y.fp - x.fp || x.r - y.r);
    const ps = byPlane[0].q; S.prime = ps; S.range = byPlane[0].r;
    S.ds = ta.def; S.odds = oddsOf(S.fp, S.ds);
    const M = (v, t) => { if (v) S.mods.push({ v, t }); };
    universalMods(ps, M);
    M(S.parts.some(x => x.p === ps && gunnerWia(ps, x.g)) ? 20 : 0, "gunner wounded");
    M(-5 * (ta.size || 0), "target size " + (ta.size > 0 ? "+" : "") + ta.size);
    if (S.odds && S.odds.col >= 3) { const e = S.odds.excess, d = S.ds; M(e >= 2 / 3 * d ? -15 : e >= d / 2 ? -10 : e >= d / 3 ? -5 : 0, "excess firepower " + num(e) + " of " + d); }
    if (S.odds && S.odds.under) M(5 * S.odds.under, "odds under 1-6");
    const r = rateUsed(ps); M(gMod(ps, r), r >= 1 ? RATES[r] + " rate (gunner's aircraft)" : "");
    const D = deflection(ps, target), rel = combSpeed(D.fin, ps.speed, target.speed);
    S.rel = rel; M(rel < 2 ? -10 : Math.max(0, Math.round(2 * (rel - 2))), "relative speed " + fmt1(rel) + (rel < 2 ? " (target hanging)" : ""));
    const tm = thisMove(target); M(tm && tm.jink ? 5 * tm.jink : 0, "target jinks (" + (tm ? tm.jink : 0) + " × 30° at HT+)");
    M((state.shots || []).some(s => s.turn === state.turn && s.sh === target.id && s.tg === ps.id && s.ts) ? -10 : 0, "target used a tracking shot against the prime shooter");
    // tir à fort angle : cible qui s'éloigne en altitude et attitudes à 2 pas ou plus
    const dAlt = target.alt - ps.alt, away = (dAlt > 0 && target.pitch > 0) || (dAlt < 0 && target.pitch < 0) || (target.pitch === 0 && ((dAlt > 0 && ps.pitch < 0) || (dAlt < 0 && ps.pitch > 0)));
    if (away && Math.abs(target.pitch - ps.pitch) >= 2) { const hft = rangeHex(ps, target) * 300, vft = Math.abs(dAlt); M(vft - hft >= 100 ? 20 : 10, "high aspect shot"); }
    S.mod = S.mods.reduce((t, m) => t + m.v, 0);
    if (S.odds) { let col = S.odds.col; if (S.odds.over) { S.mods.push({ v: -10 * S.odds.over, t: "odds over 10-1" }); S.mod -= 10 * S.odds.over; } S.col = clamp(col, 0, 12); }
    const bT = relBearing(target, ps); S.front = bT !== null && Math.abs(bT) <= 30.01; S.rear = bT !== null && Math.abs(bT) >= 149.99; S.on12 = bT !== null && Math.abs(bT) < 0.01;
    S.crit = crits[0];
    // tir défensif frontal (10.3, 10.5 : « Defensive fire may occur... in response to a head-on attack ») : même zone de
    // danger et jet de détermination que le tir aux armes fixes (fire(), ligne ~276), mais déclenché par une arme
    // DÉFENSIVE de face — utile à un bombardier sans arme fixe vers l'avant. Pilote = celui de l'avion qui tire (ps),
    // pas le mitrailleur (10.3 : « Roll ... for each involved pilot »).
    S.headOn = !(o && o.frat) && D.fin >= 150 && bT !== null && Math.abs(bT) <= 30.01;
    if (S.headOn) {
      if (S.range === 0) S.errs.push("head-on attacks at range 0 are not allowed (10.3)");
      S.crr = Math.ceil((ps.speed + target.speed) / 3 - 1e-9); S.inside = S.crr + 1 - S.range;
      if (S.inside >= 1) {
        S.detNeed = [90, 80, 70, 50, 30][Math.min(5, S.inside) - 1];
        S.detMods = ({ Recruit: 10, Green: 5, Veteran: -5 }[ps.pq] || 0) + (ps.hero || ps.ace ? -5 : 0);
        S.warns.push("head-on defensive fire inside the collision risk range (CRR " + S.crr + ", " + S.inside + " hex" + (S.inside > 1 ? "es" : "") + " inside): pilot determination % roll" + modTxt(S.detMods) + " ≤ " + S.detNeed + " to fire; danger zone: collision check if either enters 1 hex / ±300 ft of the other (10.3)");
      }
    }
    return S;
  }
  function defText(S) {
    const L = ["Defensive fire at " + callsign(S.tg) + (S.prime ? " (prime shooter " + callsign(S.prime) + ")" : "")];
    L.push(lineOf(S.tg));
    S.parts.forEach(x => L.push("  " + callsign(x.p) + " " + x.g.id + (x.side ? " (" + (x.side === "L" ? "left" : "right") + " side)" : "") + ": range " + x.range + ", AF " + num(x.af) + " × " + defMultTxt(x.mult) + " = " + num(x.fp)));
    L.push("Attack: " + num(S.fp) + ":" + S.ds + " = " + (S.odds ? ODDS_COLS[S.odds.col] : "–") + " Mods: " + modsTxt(S));
    L.push("Final: " + (S.col !== undefined ? ODDS_COLS[S.col] : "–") + "; " + (S.mod > 0 ? "+" : "") + pad2s(S.mod));
    return L.join("\n");
  }
  function defFire(target, gunners, o) {
    const S = defOf(target, gunners, o); if (S.errs.length) return null;
    const ps = S.prime, L = [defText(S)];
    // zone de danger (10.3) : activée dès la déclaration dans le CRR, que le tir parte ou non ; une seule tentative de
    // collision (endChecks/doCheck) — même mécanisme que fire(), ligne ~487, pour un tir défensif frontal.
    if (S.detNeed) {
      const d = dieRoll(100, "head-on pilot determination (defensive fire)", ps), r = d + S.detMods;
      L.push("Head-on determination: % " + pad2(d) + modTxt(S.detMods) + " = " + r + (r <= S.detNeed ? " ≤ " + S.detNeed + ": fires" : " > " + S.detNeed + ": the pilot aborts the shot"));
      state.dz = (state.dz || []).concat({ a: ps.id, b: target.id, turn: state.turn, inside: S.inside, pq: ps.pq, hero: !!(ps.hero || ps.ace), gifted: !!ps.gifted });
      if (r > S.detNeed) { const rec = { turn: state.turn, sh: ps.id, tg: target.id, text: L.join("\n"), range: S.range, def: true, crit: S.crit, aborted: true }; logShot(ps, rec); return rec; }
    }
    const R = rollLH(ps, "defensive fire % vs " + callsign(target)), fin = R.base + S.mod;
    let hits = hitsAt(fin, S.col);
    const quad = S.parts.filter(x => x.p === ps && isTurret(x.g) && gunCount(x.g.weapon) >= 4).reduce((t, x) => t + Math.floor(gunCount(x.g.weapon) / 4), 0);
    if (hits > 1 && quad) { hits += quad; L.push("Four-gun turret of the prime shooter: +" + quad + " hit" + (quad > 1 ? "s" : "") + " (10.5)"); }
    L.push("Roll: " + R.txt + " → base LH " + (R.base > 0 ? "+" : "") + R.base + (S.mod ? " " + (S.mod > 0 ? "+ " : "- ") + Math.abs(S.mod) : "") + " = " + (fin > 0 ? "+" : "") + fin + " → " + (hits ? hits + " hit" + (hits > 1 ? "s" : "") : "miss"));
    S.parts.forEach(x => {
      const p = x.p, g = x.g; p.ammo = Object.assign({}, p.ammo); p.ammo[g.id] = Math.max(0, ammoLeft(p, g) - 1);
      if (x.side && !hhSideOf(p, g)) { p.hhSide = Object.assign({}, p.hhSide, { [g.id]: { side: x.side, ready: 0 } }); L.push(callsign(p) + " " + g.id + ": " + (x.side === "L" ? "left" : "right") + " side designated"); }
      // chargeurs « (D x N) » (10.6) : chargeur vide → rechargement D5 tours
      if (g.mags && p.ammo[g.id] > 0 && (g.ammo - p.ammo[g.id]) % g.mags[1] === 0) { const d = Math.ceil(dieRoll(10, "reload time D5 (" + g.id + ")", p) / 2); p.reload = Object.assign({}, p.reload, { [g.id]: state.turn + d }); L.push(callsign(p) + " " + g.id + ": drum empty, reloading " + d + " turn" + (d > 1 ? "s" : "") + " (10.6)"); }
    });
    if (R.r !== 100 && R.r >= 98) { const x = S.parts[dieRoll(S.parts.length, "defensive gun jam: which gun", ps) - 1]; x.p.gunsOut = (x.p.gunsOut || []).concat(x.g.id); x.p.jamDef = Object.assign({}, x.p.jamDef, { [x.g.id]: state.turn }); L.push("Gun jam (roll " + R.txt + "): " + callsign(x.p) + " " + x.g.id + " jammed; recharge D10 ≤ 7 at the end of the turn (10.1)"); }
    const up = alive();
    if (hits) applyHits(target, ps, hits, S.parts.map(x => x.g), { sh: ps, raw: R.r, front: S.front, rear: S.rear, on12: S.on12, beam: false, range: S.range, def: true }, L);
    up.filter(q => q.status).forEach(q => { q.killedStep = "def"; L.push(callsign(q) + " is out before the fixed gun attacks of this turn (8.3)"); });
    const rec = { turn: state.turn, sh: ps.id, tg: target.id, text: L.join("\n"), range: S.range, def: true, crit: S.crit, guns: S.parts.map(x => x.p.id + ":" + x.g.id) };
    logShot(ps, rec);
    return rec;
  }

  // ---- fin du tour : feux, fuites, recharge des armes défensives, collisions (3.2, 3.3, 10.1, Combat Tables page 2) ----
  //  armes enrayées à recharger (10.1) : défensives, ou fixes soulignées sur la fiche (g.rc) ; un seul essai par enrayage, à la fin d'un tour
  //  sans rythme > HT, G négatifs, tonneau rapide, vol vertical ou inversé ; un groupe par homme et par tour (le pilote pour les armes fixes)
  function rechargeList(p) {
    const J = p.jamDef || {}, m = thisMove(p), tried = g => (state.checks || []).some(c => c.turn === state.turn && c.key === "recharge:" + p.id + ":" + g.id);
    if (rateUsed(p) > 2 || (m && (m.ng || m.snaps || m.anyInv || m.ooc || m.rnd)) || isInv(p.bank) || Math.abs(p.pitch) === 3) return [];
    const G = ((adcOf(p) || {}).guns || []), man = g => isDefGun(g) && !isStinger(g) ? gunnerIdx(p, g) : 0, busy = new Set(G.filter(tried).map(man));
    return G.filter(g => J[g.id] > 0 && J[g.id] <= state.turn && gunOut(p, g) && (isDefGun(g) || g.rc) && !busy.has(man(g)) &&
      (isDefGun(g) && !isStinger(g) ? !gunnerOut(p, g) : activePilot(p) !== undefined && !pilotOutNow(p)) &&
      !(propGun(adcOf(p), g) && engCount(p) === 1 && dmgOf(p).allOut));      // moteur unique grippé : armes de nez perdues
  }
  function endChecks() {
    const out = [];
    alive().forEach(p => {
      // feux : contrôle à partir du tour qui suit celui où le feu a pris
      [...new Set(p.crits || [])].filter(f => ["Minor fire", "Major fire", "Fuel fire"].includes(critBase(f))).forEach(f => { if ((p.fireNew || {})[f] !== state.turn) out.push({ kind: "fire", p, f }); });
      const mvt = thisMove(p);
      if (count(p, "Oil leak") + count(p, "Coolant leak") && adcOf(p) && !(mvt && ["cruise", "idle"].includes(mvt.setting)))
        engState(p).filter(e => e.oil + e.cool && !e.out && !["cruise", "idle"].includes(e.choice)).forEach(e => out.push({ kind: "leak", p, f: "leak" + engTag(p, e.i), e: e.i }));
      if (p.o2turn && bandIdx(bandOf(p.alt)) >= 2 && state.turn > p.o2turn + o2Limit(p) && crewSt(p).some((s, i) => flyable(p.crew, i) && !asleep(p, i))) out.push({ kind: "o2", p, f: "oxygen" });
      rechargeList(p).forEach(g => out.push({ kind: "recharge", p, f: g.id }));
    });
    // empilements (3.2) : même position, même altitude ; limites sûres selon la formation et la classe
    ramChecks(out);                                              // éperonnages (ch. 23, 05rc)
    const A = alive().filter(p => !p.gnd && !tugOf(p) && !(p.towU && p.moved === state.turn)), seen = new Set(), I = initOf();
    A.forEach(p => {
      const key = posName(p) + "@" + p.alt; if (seen.has(key)) return; seen.add(key);
      const st = A.filter(q => posName(q) + "@" + q.alt === key); if (st.length < 2) return;
      const enemy = st.some(q => q.side !== st[0].side), FL = st.every(q => ["F", "L"].includes(clsOf(q))), root = q => chainUp(q).slice(-1)[0];
      const sameF = st.every(q => root(q) === root(st[0])), fixed = sameF && st.every(q => I.fixed ? I.fixed[q.id] : inFixed(q));
      const facing = st.length === 2 && Math.min((st[0].head - st[1].head + 12) % 12, (st[1].head - st[0].head + 12) % 12) <= 2;
      const safe = !enemy && (fixed ? st.length <= (FL ? 3 : 2) : FL && st.length <= 2 && (sameF || facing));
      if (safe) return;
      if (st.length === 2 && (tailDeclared(st[0].id, st[1].id) || tailDeclared(st[1].id, st[0].id))) return;   // tailing déclaré : pas de collision (3.3)
      const last = st.slice().sort((x, y) => ((thisMove(y) || {}).seq || 0) - ((thisMove(x) || {}).seq || 0))[0];
      const pool = st.filter(q => q !== last && !ramClears(last, q)); if (!pool.length) return;
      out.push({ kind: "stack", p: last, pool, why: enemy ? "enemy in the stack" : "over the safe stacking limit (" + st.length + ")" });
    });
    // à portée 0 d'un avion hors de contrôle (3.3) : vol au hasard ou turn stall, ou décroché / en vrille à la même altitude ou au-dessus
    A.forEach(p => {
      const m = thisMove(p); if (!m) return;
      const txt = m.rnd ? "flying randomly" : m.ts ? "turn stalled" : m.ooc ? "out of control" : ""; if (!txt) return;
      const near = A.filter(q => q !== p && rangeHex(p, q) === 0 && vertRange(Math.abs(p.alt - q.alt)) === 0 && !(posName(q) === posName(p) && q.alt === p.alt) &&
        (m.rnd || m.ts || p.alt >= q.alt) && !tailDeclared(p.id, q.id) && !tailDeclared(q.id, p.id));
      if (near.length) out.push({ kind: "ooc", p, pool: near, why: txt + ", range 0 to another aircraft" });
    });
    (state.shots || []).filter(s => s.turn === state.turn && s.range === 0 && !s.tail && !tailDeclared(s.sh, s.tg) && !s.def && !s.jett && !s.aborted).forEach(s => {
      const p = state.planes.find(q => q.id === s.sh), t = state.planes.find(q => q.id === s.tg);
      if (p && !p.status && t && t.boom !== state.turn) out.push({ kind: "shot0", p, pool: [t], why: "range 0 attack on " + callsign(t) });
    });
    // épave (3.3) : détruit ce tour par les hits ou par la perte d'une aile ou de la queue, à portée 0 d'un autre (pas après une explosion)
    state.planes.filter(p => p.status && p.wreck && p.killedTurn === state.turn && p.boom !== state.turn).forEach(p => {
      const near = A.filter(q => totalRange(p, q) === 0 && !tailDeclared(p.id, q.id) && !tailDeclared(q.id, p.id) && !out.some(c => c.kind === "shot0" && c.p === q && c.pool.includes(p)));
      if (near.length) out.push({ kind: "wreck", p, pool: near, why: "destroyed at range 0 of another aircraft" });
    });
    // zones de danger du head-on (10.3) : collision si l'un entre dans 1 hex / ± 300 ft de l'autre pendant le mouvement qui suit la
    //  déclaration, point par point (dzRun, 05re), jusqu'à ce qu'ils se soient croisés ; la zone n'est retirée qu'à sa résolution
    //  (doCheck), pas ici (endChecks est appelée à chaque rendu, juste pour lister les contrôles encore à faire) — seul le nettoyage
    //  des zones trop vieilles (plus aucune chance d'être déclenchées) est fait ici, sans effet sur celles encore actives
    state.dz = (state.dz || []).filter(z => state.turn <= z.turn + 1);
    state.dz.forEach(z => {
      const p = state.planes.find(q => q.id === z.a), t = state.planes.find(q => q.id === z.b);
      if (!p || !t || p.status || t.status) return;
      const x = dzRun(z).hit; if (x) out.push(x.first === t.id ? { kind: "dz", p: t, pool: [p], why: "head-on danger zone (10.3)", dz: z, at: x } : { kind: "dz", p, pool: [t], why: "head-on danger zone (10.3)", dz: z, at: x });
    });
    return out;
  }
  function collideDamage(p, q, L) {
    const D = deflection(p, q), ang = D.fin;
    [p, q].forEach(x => {
      const n = ang >= 150 ? 4 : ang >= 60 ? 3 : 2, rolls = Array.from({ length: n }, () => dieRoll(10, "collision damage", x));
      let hits = rolls.reduce((t, v) => t + v, 0); if (n === 2) hits += Math.round(Math.abs(p.speed - q.speed) * 2);
      L.push("  " + callsign(x) + ": " + n + "D10 (" + rolls.join("+") + ")" + (n === 2 ? " + " + Math.round(Math.abs(p.speed - q.speed) * 2) + " for the speed difference" : "") + " = " + hits + " hits (angle " + ang + "°)");
      const ta = adcOf(x); x.hits = (x.hits || 0) + hits; x.hitsLog = (x.hitsLog || []).concat({ turn: state.turn, n: hits, by: "collision" });
      const nc = Math.floor(hits / 3); for (let i = 0; i < nc; i++) applyCrit(x, { sh: null, range: 9 }, L, i + 1);
      if (!x.status && ta && x.hits > ta.dmg[1]) { x.status = "destroyed"; x.killedTurn = x.downT = state.turn; x.downWhy = "collision"; L.push("  " + callsign(x) + " destroyed (" + x.hits + " hits)"); }
    });
  }
  function doCheck(c) {
    const L = [], p = c.p;
    if (c.kind === "fire") {
      const base = critBase(c.f), tag = c.f.slice(base.length), major = base !== "Minor fire", fuel = c.f === "Fuel fire", mvt = thisMove(p) || {};
      const m = fuel ? 0 : (mvt.emer ? -1 : 0) + (!major && p.crits.includes("Smoldering oil" + tag) ? -1 : 0) + (mvt.setting === "idle" || (tag && engState(p)[+tag[3] - 1].choice === "idle") ? 1 : 0);
      const ms = (!major ? p.speed >= 6 : p.speed >= 8) ? 1 : 0, d = dieRoll(10, c.f.toLowerCase() + " progress", p), r = d + m + ms;
      L.push(callsign(p) + " " + c.f.toLowerCase() + ": D10 " + d + modTxt(m + ms) + " = " + r);
      const drop = f => { const i = p.crits.indexOf(f); if (i >= 0) p.crits.splice(i, 1); }, put = f => { p.crits.push(f); p.fireNew = Object.assign({}, p.fireNew, { [f]: state.turn }); };
      if (!major) { if (r <= 2) { drop(c.f); put("Major fire" + tag); L.push("  → becomes a major fire"); } else if (r >= 10) { drop(c.f); L.push("  → fire goes out"); } else L.push("  → fire continues"); }
      else {
        if (r <= 2) { L.push("  → the aircraft explodes"); explode(p, null, c.f.toLowerCase(), false, L); }
        else if (r === 3) { L.push("  → one flight controls critical"); critEffect(p, "Flight controls", { sh: null }, L, 0); }
        else if (r <= 5) { const n = ["F", "L"].includes(clsOf(p)) ? 1 : 2; p.hits = (p.hits || 0) + n; L.push("  → " + n + " hit" + (n > 1 ? "s" : "")); const ta = adcOf(p); if (ta && p.hits > ta.dmg[1]) shotDown(p, null, "fire damage", L); }
        else if (r <= 9) L.push("  → fire continues");
        else { drop(c.f); if (!fuel) put("Minor fire" + tag); L.push("  → " + (fuel ? "fire goes out (fuel fed fire diminishes)" : "diminishes to a minor fire")); if (fuel) p.crits.push("Major fuel leak"); }
      }
      // réservoir devant le pilote (17.1) : 2e D10 ≤ 3 (−1 par cockpit déjà touché ainsi) → critique de cockpit sans protection
      if (fuel && !p.status && pitFire(p)) {
        const n = 3 - (p.pitHits || 0), e = dieRoll(10, "cockpit fire vulnerability (17.1)", p);
        L.push("  Cockpit fire vulnerability: D10 " + e + (e <= n ? " ≤ " : " > ") + n + (e <= n ? ": cockpit critical, no protection" : ": no effect") + " (17.1)");
        if (e <= n) { p.pitHits = (p.pitHits || 0) + 1; critEffect(p, "Cockpit", { sh: null, noProt: true }, L, 0); }
      }
    } else if (c.kind === "leak") {
      const d = dieRoll(10, "extra leakage", p);
      L.push(callsign(p) + " leak check: D10 " + d + (d <= 2 ? " ≤ 2: another leak" : ": no change"));
      if (d <= 2) { const i = c.e || 1, liq = !radial(adcOf(p)); p.crits.push((liq ? "Coolant leak" : "Oil leak") + engTag(p, i)); if (leaksOut(p, engState(p)[i - 1]) && seize(p, i)) L.push("  → engine seized"); }
    } else if (c.kind === "o2") {
      // sans oxygène (11.3) : D5 (+1 par bande au-dessus de ML) > D10 → la différence = membres tirés au sort, D10 impair = évanoui
      const a5 = Math.ceil(dieRoll(10, "oxygen loss, D5", p) / 2), up = bandIdx(bandOf(p.alt)) - 2, d = dieRoll(10, "oxygen loss, D10", p), N = crewNames(p);
      let n = a5 + up - d;
      L.push(callsign(p) + " without oxygen: D5 " + a5 + modTxt(up) + " against D10 " + d + (n > 0 ? ": " + n + " crew to test" : ": no effect"));
      const A = crewSt(p).map((s, i) => i).filter(i => flyable(p.crew, i) && !asleep(p, i));
      for (; n > 0 && A.length; n--) {
        const i = A.splice(A.length > 1 ? dieRoll(A.length, "oxygen loss: which crew member", p) - 1 : 0, 1)[0], e = dieRoll(10, "oxygen loss: odd unconscious (" + N[i] + ")", p);
        L.push("  " + N[i] + ": D10 " + e + (e % 2 ? ", unconscious until the aircraft is below the ML band" : ", holds on"));
        if (e % 2) p.o2out = (p.o2out || []).concat(i);
      }
    } else if (c.kind === "recharge") {
      const d = dieRoll(10, "recharge " + c.f, p);
      L.push(callsign(p) + " recharge " + c.f + ": D10 " + d + (d <= 7 ? " ≤ 7: back in action" : ": jammed until landing"));
      if (d <= 7) p.gunsOut = (p.gunsOut || []).filter(g => g !== c.f);
      p.jamDef = Object.assign({}, p.jamDef, { [c.f]: -1 });
    } else if (c.kind === "ram" && !ramTry(c, L)) {             // le pilote renonce : rien d'autre ici
    } else {
      // collision (3.3) : % ≥ 85 ; mods : taille la plus grande ×5, qualité du pilote, entrée par l'arrière / l'avant, plus lent
      const pool = c.pool.filter(q => !q.status || q.killedTurn === state.turn), all = [p].concat(pool), M = [];
      const big = Math.max(...all.map(q => (adcOf(q) && adcOf(q).size) || 0)); if (big) M.push([5 * big, "size"]);
      const pq = { Recruit: 10, Green: 5, Veteran: -5 }[p.pq] || 0; if (pq) M.push([pq, p.pq.toLowerCase()]); if (p.hero || p.ace) M.push([-5, "hero / ace"]);
      if (c.kind === "shot0") M.push([5, "range 0 shot"]); if (c.kind === "ram") M.push([c.ram === "t1" ? 15 : 30, RAM[c.ram]]);
      const t0 = pool[0], put = q => c.at && q && c.at[q.id] ? Object.assign({}, q, c.at[q.id], { bank: c.at[q.id].b || 0 }) : q, pv = put(p), tv = put(t0), b = t0 ? relBearing(tv, pv) : null;   // zone de danger : positions au moment de l'entrée
      if (b !== null && Math.abs(b) > 90.01) M.push([-5, "entered from aft of the 3 / 9 line"]);
      else if (b !== null && t0) M.push([Math.round(combSpeed(deflection(pv, tv).fin, p.speed, t0.speed)), "entered from the front: combined speed"]);
      if (pool.length && pool.every(q => p.speed < q.speed)) M.push([-5, "slower than all others"]);
      if (c.kind === "dz" && t0) {
        // modificateurs propres à la zone de danger du head-on (10.3, Combat Tables page 1)
        const crrM = [0, 5, 10, 20, 30][Math.min(5, c.dz.inside) - 1]; if (crrM) M.push([crrM, "head-on shot CRR range"]);
        const turning = q => q.bank !== 0 && q.bank !== 3;
        if (turning(pv)) M.push([-5, callsign(p) + " turning"]); if (turning(tv)) M.push([-5, callsign(t0) + " turning"]);
        const firedAt = (x, y) => (state.shots || []).some(s => s.turn === c.dz.turn && s.sh === x.id && s.tg === y.id && !s.def && !s.jett && !s.rkt && !s.aborted);
        if (!firedAt(p, t0)) M.push([-5, callsign(p) + " did not fire fixed guns at " + callsign(t0)]);
        if (!firedAt(t0, p)) M.push([-5, callsign(t0) + " did not fire fixed guns at " + callsign(p)]);
        const ipq = { Recruit: 10, Green: 5, Veteran: -5 }[c.dz.pq] || 0; const ipqMod = ipq + (c.dz.hero ? -5 : 0) + (c.dz.gifted ? -5 : 0); if (ipqMod) M.push([ipqMod, "instigating pilot quality"]);
      }
      const m = M.reduce((t, x) => t + x[0], 0), d = dieRoll(100, "collision check", p), r = d + m;
      L.push(callsign(p) + " collision check (" + c.why + "): % " + pad2(d % 100) + (M.length ? " " + M.map(x => (x[0] > 0 ? "+" : "") + x[0] + " " + x[1]).join(", ") : "") + " = " + r + (r >= 85 ? " ≥ 85: collision" : ": no collision"));
      if (r >= 85 && pool.length) {
        const v = pool.length > 1 ? pool[dieRoll(pool.length, "collision: which aircraft", p) - 1] : pool[0];
        L.push("  → collides with " + callsign(v));
        if (c.kind === "ram" && /t1|t2/.test(c.ram)) ramDamage(c.ram, p, v, L); else collideDamage(p, v, L);
      }
      // la zone de danger ne donne droit qu'à une tentative : retirée dès qu'elle est contrôlée, collision ou non (10.3)
      if (c.kind === "dz") state.dz = (state.dz || []).filter(z => z !== c.dz);
    }
    state.checks = (state.checks || []).concat({ turn: state.turn, key: c.kind + ":" + p.id + ":" + (c.f || c.why), text: L.join("\n") });
  }
