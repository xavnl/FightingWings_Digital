  // ================= Attaques au sol et DCA (lot 42) : chapitres 18 à 21 et 24, Combat Tables pages 6 à 10 =================
  //  Les valeurs des unités au sol, des bombes et des canons de DCA sont dans le livret de scénarios (absent du dossier) : le joueur les saisit.
  //  state.scen.tg [{ id, name, side, c, r, def, cap, hard, kind ("" | pin | arm | veh), ter (GTER), ent (1, 2, 4), head, hits, dis, st ("" | heavy | dead),
  //    aaa: { mm, n, fp ("0-5:12, 6-10:8"), radar ("" | early | late | jun45), rof ("1/2"), f: cap, fT, sup: dernier tour supprimé, tgt, tT, at, fo, eT, fh } }]
  //  state.gb : bombes en l'air ; state.bz : souffles ; state.fo : ordres de tir de la DCA lourde ; scen.pall : hexes en fumée.
  //  p.bg { hard, lb, kind, fz, dt, sight } : le détail des bombes (nombre et force « soft » : p.bomb, p.bombSoft) ; p.aim : derniers
  //  mouvements, pour la visée ; p.gs { t, k, tg, fp, n } : dernière attaque au sol ; p.gd { turn, o } : attaque déclarée (multijoueur).
  //  Pas fait : navires, torpilles, ricochet (21.1), canons de 75 mm et plus, armes défensives en mitraillage, unités dans un bâtiment.
  const GTER = {                                                          // modificateurs : bombes, feu, roquettes, mitraillage ; retranche l'infanterie
    open: ["open ground", 0, 0, 0, 0], woods: ["woods", 20, 10, 20, 20], orchard: ["orchard", 10, 0, 10, 10], rough: ["rough", 10, 0, 10, 10], swamp: ["swamp", 30, 30, 20, 10],
    water: ["water", 0, 0, 0, 0], pwater: ["partial water", 0, 10, 0, 0], wood: ["light wooden housing", 0, 0, 0, 10], shed: ["sheds", 0, 0, 0, 0], brick: ["large brick building", 10, 0, 10, 10], stone: ["large stone, concrete or steel building", 10, 0, 10, 30],
  };
  const GKIND = { "": "unit", veh: "unarmored vehicle", arm: "armored vehicle", pin: "pin-point target" };
  const BKIND = { he: "high explosive", sap: "semi armor piercing", ap: "armor piercing", frag: "cluster", para: "parafrag", cb: "CB dispenser", fire: "fire or napalm" };
  const BSIGHT = { "": "no bombardier", early: "bombardier, early sight", norm: "bombardier, normal sight", adv: "bombardier, advanced sight", norden: "bombardier, Norden" };
  const RADAR = { "": "not radar aimed", early: "radar, before Oct. 1944", late: "radar, Oct. 1944 or later", jun45: "radar, June 1945 or later" };
  //  tables des points de largage (Combat Tables page 9) : [altitude maxi, min-max par colonne de vitesse, modificateur RP, TOF ≤ 4.5, ≤ 7.5, plus]
  const rpT = t => t.trim().split("\n").map(l => { const [a, x, m, f] = l.trim().split("|"); return { a: +a, x: x.trim().split(" ").map(s => { const v = s.split("-").map(Number); return [v[0], v.length > 1 ? v[1] : v[0]]; }), m: +m, f: f.trim().split(" ").map(Number) }; });
  const RP = {
    level: rpT(`8500|10-13 14-18 19-23 24-28 29-33 33-38 37-42 41-47 45-51|30|6 6 6
      7000|9-12 13-17 18-21 22-26 26-30 30-35 34-39 37-43 41-47|25|5 5 5
      6000|8-11 12-16 17-20 21-24 24-28 28-32 31-36 35-40 38-44|20|5 5 5
      5000|8-10 11-14 15-18 19-22 22-26 25-30 29-33 32-37 34-40|15|4 4 4
      4000|7-9 10-13 14-16 17-20 20-23 23-27 25-30 28-33 31-36|15|4 4 4
      3200|6-8 9-12 12-15 15-18 18-21 20-24 23-27 25-30 27-33|10|3 3 3
      2500|5-7 8-10 11-13 13-16 15-19 18-21 20-24 22-27 24-29|10|3 3 3
      2000|5-7 7-9 9-12 12-14 14-17 16-19 17-22 19-24 21-26|5|2 2 2
      1500|4-6 6-8 8-10 10-12 12-15 13-17 15-19 16-21 18-23|5|2 2 2
      1000|3-5 5-7 6-8 8-10 9-12 10-14 12-16 13-17 14-19|5|2 2 2
      600|2-4 4-5 5-7 6-8 7-9 8-11 9-12 9-14 10-15|0|1 1 1
      300|1-3 2-4 3-5 4-6 4-7 5-8 5-9 6-10 6-11|0|1 1 1`),
    glide: rpT(`6500|8-11 11-16 14-20 17-23 20-27 22-31 24-34 26-38 28-41|15|4 4 4
      5500|7-10 10-14 13-18 15-22 18-25 20-28 22-31 23-34 25-37|15|4 3 3
      4500|6-9 9-13 11-16 14-20 16-23 17-26 19-28 21-31 22-34|10|3 3 3
      3500|5-8 8-11 10-14 12-17 13-20 15-22 16-25 17-27 18-29|5|3 2 2
      2700|5-7 7-10 8-13 10-15 11-17 12-20 13-22 14-24 15-26|5|2 2 2
      2000|4-6 5-9 7-11 8-13 9-15 10-17 11-18 11-20 12-22|0|2 2 1
      1400|3-5 4-7 5-9 6-11 7-12 8-14 8-15 8-16 9-18|0|2 1 1
      900|2-4 3-6 4-7 5-9 5-10 6-11 6-12 6-13 6-14|0|1 1 1
      600|2-4 3-5 3-6 4-7 4-8 4-9 4-10 5-11 5-11|-5|1 1 0
      400|1-3 2-4 2-5 3-6 3-7 3-7 3-8 3-9 3-9|-5|1 0 0
      300|1-2 1-3 1-4 2-4 2-5 2-5 2-6 2-6 2-6|-5|0 0 0
      200|1-2 1-2 1-3 1-3 1-4 1-4 1-4 1-4 1-5|-5|0 0 0`),
    steep: rpT(`6500|3-10 5-13 6-16 7-19 8-21 8-23 9-25 9-27 10-29|10|3 3 2
      5500|3-9 4-12 5-14 6-17 7-19 7-21 8-23 8-24 8-26|10|3 2 2
      4500|3-8 4-11 5-13 5-15 6-17 6-18 7-20 7-21 7-22|5|3 2 2
      3700|2-7 3-9 4-11 4-13 5-15 5-16 5-17 6-18 6-19|0|2 2 1
      3000|2-6 3-8 3-10 4-12 4-13 4-14 4-15 5-16 5-17|0|2 1 1
      2500|2-6 2-7 3-9 3-10 3-11 4-12 4-13 4-14 4-14|0|2 1 1
      2000|1-5 2-7 2-8 3-9 3-10 3-10 3-11 3-12 3-12|-5|1 1 1
      1600|1-4 2-6 2-7 2-8 2-8 2-9 2-9 2-10 2-10|-10|1 1 1
      1200|1-4 1-5 1-6 2-6 2-7 2-7 2-7 2-8 2-8|-15|1 1 0
      900|1-3 1-4 1-4 1-5 1-5 1-6 1-6 1-6 1-6|-20|1 0 0
      600|0-2 0-3 1-3 1-4 1-4 1-4 1-4 1-4 1-4|-25|0 0 0
      300|0-1 0-2 0-2 0-2 0-2 0-2 0-2 0-2 0-2|-30|0 0 0`),
    vert: rpT(`8000|1-5 1-7 1-8 2-9 2-10 2-10 2-11 2-12 0-2|10|3 3 2
      6500|1-5 1-6 1-7 1-8 2-8 2-9 2-9 2-10 0-1|5|3 2 2
      5000|0-4 1-5 1-6 1-6 1-7 1-7 1-7 1-8 0-1|0|3 2 2
      4000|0-3 1-4 1-5 1-5 1-6 1-6 1-6 1-7 0-1|0|2 2 1
      3000|0-3 0-3 1-4 1-4 1-4 1-5 1-5 1-5 0|-5|2 1 1
      2000|0-2 0-3 0-3 0-3 0-3 0-3 0-3 0-3 0|-10|1 1 1
      1500|0-2 0-2 0-2 0-2 0-2 0-3 0-3 0-3 0|-20|1 1 0
      1000|0-1 0-1 0-2 0-2 0-2 0-2 0-2 0-2 0|-30|0 0 0`),
  };
  const RPNAME = { level: "Level bombing (20.2)", glide: "Glide bombing (20.3)", steep: "Steep dive bombing (20.4)", vert: "Vertical dive bombing (20.5)" };
  //  dispersion (Combat Tables page 8) : LH jusqu'à … → [heure, distance]
  const SCAT = [[-29, 12, 1], [-23, 6, 1], [-17, 1, 1], [-11, 7, 1], [-5, 11, 1], [1, 5, 1], [7, 2, 1], [13, 8, 1], [19, 10, 1], [25, 4, 1], [31, 3, 1], [37, 9, 1], [43, 12, 2], [49, 6, 2], [55, 1, 2], [61, 7, 2], [67, 11, 2], [73, 5, 2],
    [76, 2, 2], [79, 8, 2], [82, 10, 2], [85, 4, 2], [88, 3, 2], [91, 9, 2], [94, 12, 3], [97, 6, 3], [100, 1, 3], [103, 7, 3], [106, 11, 3], [109, 5, 3], [110, 2, 3], [111, 8, 3], [112, 10, 3], [113, 4, 3], [114, 3, 3], [115, 9, 3]];
  //  roquettes air-sol (Combat Tables page 10) : portées mini et maxi, multiple, LH par portée (1, 2, 3, 4, 5, 6-7, 8-9, 10-12, 13-20), force soft / hard
  const ATG = {
    tiny: { name: "11.75\" Tiny Tim", min: 3, max: 15, m: 1, lh: [null, null, 0, 10, 20, 40, 60, 80, 100], s: 30, h: 30 }, m10: { min: 2, max: 20, m: 3, lh: [null, 0, 10, 15, 20, 30, 40, 50, 70], s: 12, h: 30 },
    hvar: { min: 2, max: 10, m: 2, lh: [null, 0, 5, 10, 15, 30, 45, 60, null], s: 10, h: 20 }, raf25: { min: 2, max: 15, m: 2, lh: [null, -10, 0, 5, 10, 15, 25, 35, 50], s: 2, h: 6 }, raf60: { min: 2, max: 12, m: 2, lh: [null, 0, 10, 20, 30, 40, 50, 60, null], s: 10, h: 15 },
    rs82: { min: 1, max: 8, m: 2, lh: [-5, 0, 10, 20, 30, 40, 45, null, null], s: 6, h: 3, ap: [2, 10] }, rs132: { min: 1, max: 12, m: 2, lh: [-5, 0, 10, 20, 30, 40, 50, 60, null], s: 10, h: 20, ap: [3, 40] },
    jp55: { min: 1, max: 10, m: 2, lh: [0, 5, 10, 15, 25, 35, 45, 55, null], s: 3, h: 1 }, jp120: { min: 1, max: 12, m: 2, lh: [0, 5, 15, 20, 30, 40, 50, 60, null], s: 10, h: 3 }, wgr21: { min: 2, max: 10, m: 1, lh: [null, 15, 25, 30, 40, 50, 60, 70, null], s: 15, h: 5 },
    r4m: { min: 1, max: 10, m: 4, lh: [0, 5, 10, 15, 20, 30, 40, 50, null], s: 8, h: 4 }, pzs: { name: "Panzerschreck", min: 1, max: 3, m: 2, lh: [10, 30, 60, null, null, null, null, null, null], s: 2, h: 15 }, pzb: { name: "Panzerblitz", min: 1, max: 6, m: 3, lh: [0, 10, 20, 35, 55, 75, null, null, null], s: 3, h: 20 },
  };
  ["tiny", "pzs", "pzb"].forEach(k => { const T = ATG[k]; RKT[k] = { name: T.name, min: T.min, max: T.max, mult: T.m, sr: null, d: [0, 0], crit: 3, am: T.m, soft: T.s }; $("sRkt").insertAdjacentHTML("beforeend", '<option value="' + k + '">' + esc(T.name) + " (ground targets only)</option>"); });
  const atgCol = r => r <= 5 ? Math.max(0, r - 1) : r <= 7 ? 5 : r <= 9 ? 6 : r <= 12 ? 7 : 8;

  // ---- cibles ----
  const tgts = () => state.scen.tg || [], tgById = id => gUnits().find(t => String(t.id) === String(id));
  //  les avions posés sont aussi des cibles (cibles « soft », 20.1)
  const gUnits = () => tgts().concat(state.planes.filter(p => p.gnd && !p.status && adcOf(p)).map(p => ({ id: "ac:" + p.id, ac: p, name: callsign(p), side: p.side, c: p.c, r: p.r, def: adcOf(p).def, cap: adcOf(p).dmg[1], hard: false, kind: "", ter: "open", ent: 1, hits: p.hits || 0, st: "" })));
  const gLive = () => gUnits().filter(t => t.st !== "dead"), gName = t => t.name + (t.ac ? "" : " (" + hexName(t.c, t.r) + ")");
  const entOf = t => Math.max(t.ent || 1, !t.ac && !t.kind && ["brick", "stone"].includes(t.ter) ? 2 : 1), gDef = t => t.def * entOf(t), gHard = t => !!(t.hard || t.kind === "arm" || entOf(t) === 4 || t.ter === "stone");
  const inHex = (c, r) => gLive().filter(t => t.c === c && t.r === r), gPos = t => ({ c: t.c, r: t.r, hex2: null }), gAlt = t => groundAt(gPos(t));
  const smoky = t => (state.scen.pall || []).some(h => h.c === t.c && h.r === t.r);
  function gRange(p, t) { const d = gAlt(t) - p.alt, h = rangeHex(p, gPos(t)), v = vertRange(d); return { h, v, d, r: Math.max(h, v) + Math.floor(Math.min(h, v) / 2) }; }
  //  hits sur une unité : détruite au-delà de sa capacité, gravement touchée au-delà de la moitié ; blindé : pas de cumul, hors de combat au-delà de
  //  la moitié en une attaque, détruit la 2e fois (18.2) ; canon de DCA : supprimé D5 tours, ou hors de combat (24.1)
  function gHits(t, n, L, guns, p) {
    if (t.ac) { if (n) applyHits(t.ac, null, n, guns, { sh: null, range: 9, raw: 1 }, L); return; }
    if (!n) return; const was = t.st, half = t.cap / 2;
    if (t.kind === "arm") { if (n > t.cap) t.st = "dead"; else if (n > half) { t.dis = (t.dis || 0) + 1; t.st = t.dis > 1 ? "dead" : "heavy"; } }
    else { t.hits = (t.hits || 0) + n; t.st = t.hits > t.cap ? "dead" : t.hits > half ? "heavy" : ""; }
    L.push("    " + t.name + ": " + n + " hit" + (n > 1 ? "s" : "") + (t.kind === "arm" ? " in this attack, capacity " + t.cap : ", " + t.hits + " / " + t.cap) + (t.st === "dead" ? ", destroyed" : t.st === "heavy" ? (t.kind === "arm" ? ", disabled" : ", heavily damaged") : t.kind === "arm" ? "" : ", damaged") + (was === t.st && t.kind === "arm" && n <= half ? ": no effect" : "") + " (18.2)");
    if (t.aaa && t.st !== "dead" && !(t.kind === "arm" && n <= half)) {
      if (t.st === "heavy") L.push("    out of action (24.1)");
      else { const d = Math.ceil(dieRoll(10, "anti-aircraft gun suppressed, D5 turns (24.1)", p) / 2); if (!((t.aaa.sup || 0) >= state.turn)) t.aaa.sup0 = state.turn; t.aaa.sup = Math.max(t.aaa.sup || 0, state.turn) + d; L.push("    suppressed for " + d + " turn" + (d > 1 ? "s" : "") + ", until the end of turn " + t.aaa.sup + " (24.1)"); }
    }
  }
  const gKill = (t, why, L, p) => { if (t.ac) shotDown(t.ac, null, why, L); else { t.st = "dead"; t.hits = Math.max(t.hits || 0, t.cap + 1); L.push("    " + t.name + " destroyed: " + why); } };
  //  un jet d'attaque contre une unité ; o { sh, mods, tcol, mult, half, big, guns } ; tcol : colonne de GTER. Renvoie { hits, oddsTxt }
  function gRoll(t, A, o, L) {
    const D = gDef(t), odds = oddsOf(A, D), M = (o.mods || []).slice(), add = (v, x) => { if (v) M.push({ v, t: x }); };
    if (!odds) { L.push("  " + t.name + ": no effect, attack strength 0" + (gHard(t) ? " against a hard target" : "")); return 0; }
    const tr = GTER[t.ter] || GTER.open; add(tr[o.tcol], tr[0]);
    if (o.smoke && smoky(t)) add(10, "smoke pall");
    let col = odds.col + (o.shift || 0), over = (odds.over || 0) + Math.max(0, col - 12), under = (odds.under || 0) + Math.max(0, -col); col = clamp(col, 0, 12);
    add(-10 * over, "odds over 10-1"); add(5 * under, "odds under 1-6");
    const mod = modsSumC(M), R = rollLH(o.sh || null, "attack on " + t.name), fin = R.base + mod, raw = hitsAt(fin, col); if (o.rolls) o.rolls.push(R.r); let n = raw * (o.mult || 1); if (o.half) n = Math.ceil(n / 2);
    L.push("  " + t.name + (o.sec ? " (secondary)" : "") + ": " + num(A) + ":" + D + " = " + ODDS_COLS[odds.col] + (o.shift ? " → " + ODDS_COLS[col] : "") + ". Mods: " + modsTxt({ mods: M, mod }) + ". Roll " + R.txt + " → LH " + R.base + ", final " + fin + " → " + (n ? n + " hit" + (n > 1 ? "s" : "") : "no damage") + (raw && (o.mult || 1) > 1 ? " (×" + o.mult + ")" : "") + (raw && o.half ? " (halved, small guns against a hard target)" : ""));
    if (o.pinKill && R.r === 100 && R.base < 0) { const P = inHex(t.c, t.r).filter(x => x.kind === "pin"); if (P.length) { const x = P[P.length > 1 ? dieRoll(P.length, "which pin-point target", o.sh) - 1 : 0]; gKill(x, "direct hit, 00 odd (20.1)", L, o.sh); if (x === t) return 0; } }
    if (!o.dry) gHits(t, n, L, o.guns || [{ crit: 3 }], o.sh); return n;
  }

  // ---- visée (18.2, 19.1, 20.1) : p.aim, un relevé par tour, écrit à « Apply » et par un tour collé (moveEnd, 05rd) ----
  function aimNote(p, R) {
    const u = p.undo ? JSON.parse(p.undo) : {}, T = (R.track || []), F = T.filter(q => q.fp), Q = F.length ? F : T.slice(1), hd = q => q.head;
    let fc = 0, prev = u.head === undefined ? p.head : u.head; T.forEach(q => { const d = Math.min((hd(q) - prev + 12) % 12, (prev - hd(q) + 12) % 12); fc += d; prev = hd(q); });
    const nv = (R.lines || []).filter(x => /\bVR\b/.test(x.txt || "")).length, p0 = u.pitch || 0;
    p.aim = (p.aim || []).filter(x => x.turn !== state.turn && x.turn > state.turn - 3).concat({ turn: state.turn, p0, p1: p.pitch, b0: u.bank || 0, s0: u.speed === undefined ? p.speed : u.speed, sk: R.slipKind === "skid", hf: R.hTot === undefined ? Q.length : R.hTot,
      fc, ts: R.trans && R.trans.e ? R.trans.e.steps || 0 : Math.abs(p.pitch - p0), vr: nv, drop: (u.alt === undefined ? p.alt : u.alt) - p.alt, pts: Q.map(q => ({ c: q.c, r: q.r, hex2: q.hex2, alt: q.alt, head: q.head, trn: q.trn || "", b: q.b === undefined ? p.bank : q.b })) });
  }
  const aimNow = p => (p.aim || []).find(x => x.turn === state.turn) || null;
  //  la ligne 12:00 passe par le centre de l'hex visé, ou le long d'un de ses côtés (18.2)
  function onLoa(q, t) {
    const A = posPoint(q), T = hexCenter(t.c, t.r), a = scr(q.head), u = mapVec(a), x = T.x - A.x, z = T.z - A.z, f = x * u.x + z * u.z, d = Math.abs(x * u.z - z * u.x);
    return f > -0.9 && (d < 0.03 || (!isSideDir(a) && Math.abs(d - SQ3 / 2) < 0.03));
  }
  //  FPs de visée de suite jusqu'au largage (ou jusqu'au FP fp) ; kind : strafe, ou une façon de bombarder
  const AIMP = { strafe: [0, -1, -2, -3], level: [0], glide: [0, -1, -2], steep: [-1, -2, -3], vert: [-2, -3] };
  function aimFps(p, t, kind, fp) {
    const ok = AIMP[kind], gun = kind === "strafe"; let n = 0, w = 0; const tails = (initOf().tails || {})[p.id];
    const L = (p.aim || []).slice().sort((x, y) => y.turn - x.turn); let want = state.turn;
    for (const x of L) {
      if (x.turn !== want--) break;
      if (p.gs && p.gs.t === x.turn && x.turn !== state.turn && !(gun && p.gs.k === "strafe" && p.gs.tg === String(t.id))) break;
      if (!ok.includes(x.p0) || !ok.includes(x.p1) || (!gun && x.sk)) break;
      const Q = x.turn === state.turn && fp ? x.pts.slice(0, fp) : x.pts; let i = Q.length - 1;
      for (; i >= 0; i--) {
        const q = Q[i], nx = Q[i + 1]; if (isInv(q.b)) break;
        if (gun) { const G = gRange(q, t); if (G.r > 40 || !(onLoa(q, t) || inHArc(q, q.head, q.trn, gPos(t)))) break; }
        else if (q.trn || !onLoa(q, t) || (nx && nx.head !== q.head)) break;
        n++;
      }
      if (i >= 0 || (tails && x.turn === state.turn)) break; if (Q === x.pts) w++;
    }
    return { n, w };
  }
  //  niveau de visée : 0 aucune, 1 minimale, 2 pleine ; ex : visées en plus (2 au plus) ; force : choix du joueur
  function aimLv(p, t, kind, fp, force) {
    const gun = kind === "strafe", s = Math.max(0.5, (aimNow(p) || { s0: p.speed }).s0), F = aimFps(p, t, kind, fp), n = F.n, u = Math.max(n / s, F.w) + 1e-9, min = gun ? 0.5 : 1, full = gun ? 1 : 2;
    if (force) return { n, lv: { none: 0, min: 1 }[force] === undefined ? 2 : { none: 0, min: 1 }[force], ex: force === "full2" ? 2 : force === "full1" ? 1 : 0, txt: "aiming set by hand" };
    const lv = u >= full ? 2 : u >= min ? 1 : 0; return { n, lv, ex: lv === 2 ? Math.min(2, Math.floor(u - full)) : 0, txt: n + " FP" + (n === 1 ? "" : "s") + " of aiming (minimal " + Math.ceil(min * s) + ", full " + Math.ceil(full * s) + (gun ? "" : ", or 1 and 2 whole turns") + ")" };
  }
  const AIMTXT = ["no aiming", "minimal aiming", "full aiming"];

  // ---- interdits communs (18.2) ----
  function gBans(p, S) {
    const m = thisMove(p), e = x => S.errs.push(x);
    if (p.status) e("out of play"); else if (p.gnd) e("on the ground"); if (!m) e("after its move");
    if (m && m.et) e("ET rate used this turn (5.2)"); if (m && m.ooc) e("stalled, spinning or in compressibility (4.5)"); if (parseCarry(p.mcarry).hh && p.moved === state.turn) e("hammerhead declared this turn (7.0)");
    if (activePilot(p) === undefined) e("pilot out of action"); else if (pilotOutNow(p)) e("pilot unconscious (5.7)"); else if (leavingNow(p)) e("pilot bailing out (13.5)");
    if (brkOn(p)) e("breaking off (8.4)"); if (parseCarry(p.mcarry).dis) e("pilot disoriented (16.2)"); if (p.pq === "Recruit" && p.wia) e("a wounded recruit may not attack (13.1)");
    if (firedFixed(p)) e("already made its attack this turn: one ground attack per turn, and no air-to-air attack the same turn (18.2)");
    if ((initOf().fixed || {})[p.id] && S.k !== "bomb") e("started the turn in fixed formation (8.5.1)");
    if (isInv(p.bank)) e("inverted (18.2)");
  }
  const hexSeen = (p, t) => !(state.scen.clouds || []).some(c => (p.alt > c.b && p.alt < c.t) || (gAlt(t) <= c.b && p.alt >= c.t));
  const gMods = (p, rate) => { const K = [], M = (v, t) => { if (v) K.push({ v, t }); }; universalMods(p, M); M(wiaMod(p), "pilot wounded"); if (rate) { const r = rateUsed(p); M(gMod(p, r), r >= 1 ? RATES[r] + " rate" : ""); } return K; };
  //  blindé : côté +2 colonnes, arrière +3, dessus (piqué prononcé ou vertical) +3 et −10 (19.1)
  function armSide(p, t) {
    if (t.kind !== "arm") return { s: 0, m: 0, txt: "" }; if (p.pitch <= -2) return { s: 3, m: -10, txt: "top attack" };
    const b = Math.abs(relBearing({ c: t.c, r: t.r, hex2: null, head: t.head || 0 }, p) || 0); return b <= 30.01 ? { s: 0, m: 0, txt: "front attack" } : b >= 149.99 ? { s: 3, m: 0, txt: "rear attack" } : { s: 2, m: 0, txt: "side attack" };
  }

  // ---- mitraillage (19.1) ; o { tgt, groups, burst, fp, aim, area, mg } ----
  function strafeOf(p, o) { return +o.fp && !o.inFp ? atMid(p, +o.fp, () => strafeOf(p, Object.assign({}, o, { inFp: true }))) : strafeNow(p, o); }
  function strafeNow(p, o) {
    const S = { k: "strafe", errs: [], warns: [], mods: [], notes: [], p }, t = S.t = tgById(o.tgt), a = adcOf(p), m = thisMove(p); if (!t) { S.errs.push("choose a target"); return S; } if (!a) { S.errs.push("no data card"); return S; }
    gBans(p, S); if (!m) return S; const G = S.G = gRange(p, t), x = aimNow(p), fp = +o.fp || 0, nFp = x ? x.pts.length : 0;
    if (fp && fp >= nFp) S.errs.push("on the last FP, strafe in the Combat Phase (19.1)");
    if (m.ng) S.errs.push("negative-G rates used (5.9)"); if (p.pitch > 0) S.errs.push("level or diving flight only (19.1)"); if (!hexSeen(p, t)) S.errs.push("target hidden by clouds (16.2)");
    if (!inHArc(p, p.head, m.fof, gPos(t))) S.errs.push("target not in the horizontal field of fire (9.2)");
    if (!inVArc(p.pitch, G.h, G.d)) S.errs.push("target not in the vertical field of fire (" + vArcTxt(p.pitch, G.h) + "; it is " + Math.abs(G.d) + " ft " + (G.d > 0 ? "higher" : "lower") + ")");
    if (p.gs && p.gs.k === "strafe" && p.gs.tg === String(t.id) && p.gs.t === state.turn - 1) { const since = p.gs.n - p.gs.fp + (fp || nFp), need = Math.ceil((x ? x.s0 : p.speed) / 2 - 1e-9); if (since < need) S.errs.push("only " + since + " FPs since its last strafe, " + need + " needed (19.1)"); }
    if (x && !x.p0 && !x.p1 && p.alt > gAlt(t) && x.drop < 100) S.warns.push("level flight toward a lower target: it must lose 100 ft per turn of aiming (19.1)");
    const burst = o.burst || "normal"; S.burst = p.pq === "Recruit" || o.area ? "long" : burst; if (p.pq === "Green" && S.burst === "half") S.errs.push("green pilots may not use half bursts (13.1)");
    const need = S.burst === "long" ? 2 : S.burst === "half" ? 0.5 : 1, idx = G.r === 0 ? 0 : Math.ceil(G.r / 2), af = (L, r) => L.reduce((s, g) => s + (((a.gunAF[g.id] || [])[r]) || 0), 0);
    const use = a.guns.filter(g => !isDefGun(g) && !isOblique(g) && !gunOut(p, g) && ammoLeft(p, g) > 0 && (!o.groups || o.groups.includes(g.id)));
    if (use.some(g => calib(g) >= 75)) S.warns.push("cannon of 75 mm or more (19.2): not covered by the page");
    S.use = use.filter(g => calib(g) < 75); if (S.use.some(g => ammoLeft(p, g) < need)) { if (S.burst === "long") S.errs.push("long burst: 2 ammunition points needed in every group (10.1)"); else S.burst = "half"; }
    const hard = gHard(t); S.big = S.use.filter(isBig); S.small = S.use.filter(g => !isBig(g)); S.hard = hard;
    const eff = S.small.filter(g => !hard || calib(g) >= 12.7); S.af = af(eff, idx); S.afAll = af(S.small, idx); S.afBig = af(S.big, idx) * (hard ? 2 : 1); S.half = hard && eff.some(g => calib(g) < 30 || /MK ?108/i.test(g.weapon || ""));
    if (o.area && S.big.length) { S.notes.push("area strafing: guns of 30 mm or less only (19.1.1)"); S.afBig = 0; S.big = []; }
    if (!S.use.length) S.errs.push("no fixed gun with ammunition"); else if (!S.af && !S.afBig) S.errs.push(hard && S.afAll ? "guns of less than 12.7 mm cannot damage a hard target (19.1)" : "no attack factor at range " + G.r + " (twice the range of the data card)");
    S.A = aimLv(p, t, "strafe", fp, o.aim); S.mods = gMods(p, true); const M = (v, w) => { if (v) S.mods.push({ v, t: w }); };
    M([40, 20, 0][S.A.lv], AIMTXT[S.A.lv]); if (!o.area) M(-10 * S.A.ex, "extra aiming");
    const si = sightOf(p); M(si === "none" || si === "ring" ? 20 : 0, si === "none" ? "no gunsight" : si + " gunsight");
    S.harm = L => { const K = [], H = (v, w) => { if (v) K.push({ v, t: w }); }; wingHarmony(a, L, G.r, H); if (!L.some(g => /^W/.test(g.id) && !syncWing(a, g)) && G.r > 6) H(2 * (G.r - 6), "bullet dispersion, range " + G.r); return K; };
    const T = o.area ? inHex(t.c, t.r).slice(0, 4) : [t]; S.T = T.includes(t) ? T : [t].concat(T.slice(0, 3)); if (o.area) M(10 * S.T.length, "area strafing, " + S.T.length + " targets");
    S.arm = armSide(p, t); S.lb = 0;
    if (S.burst === "long" && x) { const inF = x.pts.slice(0, fp || nFp).filter(q => inHArc(q, q.head, q.trn, gPos(t))).length; if (inF >= Math.ceil(fvt(nFp, 3) - 1e-9)) S.lb = 1; }
    S.shift = S.lb - (S.burst === "half" ? (p.crack ? 1 : 2) : 0); S.mg = !!o.mg && S.big.length > 0 && S.small.length > 0 && S.small.every(g => ammoLeft(p, g) >= 2); S.fp = fp; S.n = nFp; return S;
  }
  function strafe(p, o) {
    const S = strafeOf(p, o); if (S.errs.length) return null; const t = S.t, L = [gHead(S)];
    const body = () => {
      const base = (t2, guns) => ({ sh: p, mods: S.mods.concat(S.harm(guns), t2.kind === "arm" && armSide(p, t2).m ? [{ v: -10, t: "top attack" }] : []), shift: S.shift + armSide(p, t2).s, tcol: 4, smoke: true, guns, rolls }), rolls = [];
      let hit = 0;
      const round = (A, guns, opt) => {
        S.T.forEach(x => { hit += gRoll(x, A(x), Object.assign(base(x, guns), opt), L); });
        if (S.T.length === 1) inHex(t.c, t.r).filter(x => x !== t && String(x.id) !== String(t.id)).forEach(x => { const b = base(x, guns); b.mods = b.mods.concat({ v: 40, t: "secondary target" }); gRoll(x, Math.ceil(A(x) / 2), Object.assign(b, opt, { sec: true }), L); });
      };
      if (S.af) round(() => S.af, S.small, { half: S.half }); else if (S.mg) { const b = base(t, S.small); L.push("Sighting with the machine guns (19.1):"); hit += gRoll(t, S.afAll / 2, Object.assign(b, { dry: true }), L); }
      if (S.afBig) { const c = Math.max(...S.big.map(calib)); L.push("37mm or larger guns, resolved separately (19.1):"); if (S.mg && hit) S.mods = S.mods.concat({ v: -20, t: "machine gun sighting" }); round(() => S.afBig, S.big, { mult: t.ac ? 1 : c > 40 ? 3 : 2, half: false }); }
      p.ammo = Object.assign({}, p.ammo); const amt = S.burst === "long" ? 2 : S.burst === "half" ? 0.5 : 1; S.use.forEach(g => { p.ammo[g.id] = Math.max(0, ammoLeft(p, g) - (S.mg && !isBig(g) ? 2 : amt)); });
      const j = rolls[0] || 0, lim = S.burst === "long" ? 85 : 98; if (j >= lim && j !== 100) { const g = S.use[S.use.length > 1 ? dieRoll(S.use.length, "gun jam: which group", p) - 1 : 0]; p.gunsOut = (p.gunsOut || []).concat(g.id); p.jamDef = Object.assign({}, p.jamDef, { [g.id]: state.turn }); L.push("Gun jam: % " + pad2(j) + ", " + g.id + " (10.1)"); }
      L.push("Ammo after the shot: " + S.use.map(g => g.id + " " + num(ammoLeft(p, g))).join(", "));
    };
    if (S.fp) atMid(p, S.fp, body); else body();
    return gDone(p, "strafe", t, L, S.fp || S.n, S.n);
  }
  function gHead(S) {
    const t = S.t, p = S.p, G = S.G, how = { strafe: "strafes", rkt: "fires rockets at", bomb: "bombs" }[S.k];
    return callsign(p) + " " + how + " " + gName(t) + (S.fp ? " after FP " + S.fp : "") + " (" + { strafe: "19.1", rkt: "19.3", bomb: "20.1" }[S.k] + ")\n" + lineOf(p) + (G ? "\nRange: " + G.h + "H + " + G.v + "V = " + G.r : "") + "; " + AIMTXT[S.A.lv] + ", " + S.A.txt + (S.arm && S.arm.txt ? "; " + S.arm.txt : "") + (S.notes.length ? "\n" + S.notes.join("\n") : "");
  }
  function gDone(p, k, t, L, fp, n) { p.gs = { t: state.turn, k, tg: String(t.id), fp: fp || 0, n: n || 0 }; p.gd = null; const rec = { turn: state.turn, sh: p.id, tg: "", text: L.join("\n"), range: 9, chute: true, gatk: k }; logShot(p, rec); return rec; }

  // ---- roquettes air-sol (19.3), à la Combat Phase ; o { tgt, n, ap, aim } ----
  function grktOf(p, o) {
    const S = { k: "rkt", errs: [], warns: [], mods: [], notes: [], p }, t = S.t = tgById(o.tgt), T = S.R = p.rkt && ATG[p.rkt.t], m = thisMove(p); if (!t) { S.errs.push("choose a target"); return S; } if (!T || !rktN(p)) { S.errs.push("no rockets carried"); return S; }
    gBans(p, S); if (!m) return S; const G = S.G = gRange(p, t), x = aimNow(p), Q = x ? x.pts : [], l = Q[Q.length - 1], l2 = Q[Q.length - 2]; S.n = Math.min(Math.round(+o.n || 0) || rktN(p), rktN(p)); S.mul = Math.floor(S.n / T.m);
    if (S.n % T.m || !S.mul) S.errs.push("fired in multiples of " + T.m + " (19.3)"); if (Q.length > 1 && l2.head !== l.head) S.errs.push("needs one FP since its last facing change (19.3)");
    const cs = parseCarry(p.mcarry); if (cs.turn || cs.roll || cs.slip) S.errs.push("no carried turn or maneuver (19.3)"); if (p.pitch > 0) S.errs.push("level or diving flight only (19.3)"); if (!hexSeen(p, t)) S.errs.push("target hidden by clouds (16.2)");
    if (!inHArc(p, p.head, m.ng ? "" : m.fof, gPos(t))) S.errs.push("target not in the horizontal field of fire (9.2)"); if (!inVArc(p.pitch, G.h, G.d)) S.errs.push("target not in the vertical field of fire (" + vArcTxt(p.pitch, G.h) + ")");
    const lh = G.r >= T.min && G.r <= T.max ? T.lh[atgCol(G.r)] : null; if (lh === null || lh === undefined) S.errs.push("range " + G.r + ": these rockets fire from " + T.min + " to " + T.max);
    if (x && !x.p0 && !x.p1 && p.alt > gAlt(t) && x.drop < 100) S.warns.push("level flight toward a lower target: it must lose 100 ft per turn of aiming (19.3)");
    S.hard = gHard(t); S.str = S.hard ? (o.ap && T.ap ? T.ap[1] : T.h) : o.ap && T.ap ? T.ap[0] : T.s; S.soft = (o.ap && T.ap ? T.ap[0] : T.s) * S.mul; S.A = aimLv(p, t, "strafe", 0, o.aim);
    S.mods = gMods(p, true); const M = (v, w) => { if (v) S.mods.push({ v, t: w }); }; M(lh || 0, "range " + G.r); M([40, 20, 0][S.A.lv], AIMTXT[S.A.lv]); M(-10 * S.A.ex, "extra aiming"); M(p.pitch ? 0 : 10, "level attack"); M(norm6(p.bank) ? 10 : 0, "in a bank");
    const si = sightOf(p); M(si === "none" || si === "ring" ? 20 : 0, si === "none" ? "no gunsight" : si + " gunsight"); S.arm = armSide(p, t); return S;
  }
  function grkt(p, o) {
    const S = grktOf(p, o); if (S.errs.length) return null; const t = S.t, L = [gHead(S), S.n + " × " + RKT[p.rkt.t].name + ", strength " + S.str + " per " + S.R.m]; let k = S.mul;
    if (t.kind === "pin") { const D = Array.from({ length: S.mul }, () => dieRoll(10, "rockets on a pin-point target, on target ≤ 3 (19.3)", p)); k = D.filter(d => d <= 3).length; L.push("Pin-point target: D10 " + D.join(", ") + " → " + k + " on target (≤ 3)"); }
    const arm = x => { const A = armSide(p, x); return { shift: A.s, mods: S.mods.concat(A.m ? [{ v: -10, t: "top attack" }] : []) }; }, G = [{ crit: 3 }];
    const str = x => gHard(x) ? (o.ap && S.R.ap ? S.R.ap[1] : S.R.h) : S.soft / S.mul;
    if (k) gRoll(t, S.str * k, Object.assign({ sh: p, tcol: 3, mult: 2, smoke: true, guns: G }, arm(t)), L);
    inHex(t.c, t.r).filter(x => String(x.id) !== String(t.id)).forEach(x => { const A = arm(x); gRoll(x, Math.floor(str(x) * S.mul / 2), { sh: p, tcol: 3, mult: 2, smoke: true, sec: true, guns: G, shift: A.shift, mods: A.mods.concat({ v: 30, t: "secondary target" }) }, L); });
    p.rkt = { t: p.rkt.t, n: rktN(p) - S.n }; unloaded(p, L); blast(t, 0, S.soft, L); return gDone(p, "rkt", t, L, S.n && aimNow(p) ? aimNow(p).pts.length : 0, aimNow(p) ? aimNow(p).pts.length : 0);
  }

  // ---- bombes (20.1 à 20.6, 21.2) ; o { tgt, n, str (chapelet), side, cl, aim } ----
  const bgOf = p => Object.assign({ hard: 0, lb: 0, kind: "he", fz: "", dt: 1, sight: "" }, p.bg), lowBomb = B => B.kind === "para" || B.kind === "cb";
  const bombWay = p => p.pitch === 0 ? "level" : p.pitch === -1 ? "glide" : p.pitch === -2 ? "steep" : p.pitch === -3 ? "vert" : "";
  function bombOf(p, o) {
    const S = { k: "bomb", errs: [], warns: [], mods: [], notes: [], p }, t = S.t = tgById(o.tgt), B = S.B = bgOf(p), x = aimNow(p); if (!t) { S.errs.push("choose a target"); return S; } if (!p.bomb) { S.errs.push("no bombs carried"); return S; }
    gBans(p, S); if (p.fuse) S.errs.push("air-to-air fused bombs may not be used against the ground (20.7)"); const bw = bayWhy(p); if (bw) S.errs.push(bw); if (!x) { S.errs.push("no record of its move"); return S; }
    const way = S.way = bombWay(p), low = lowBomb(B), cls = cardCls(p), h = S.h = rangeHex(p, gPos(t)), alt = S.alt = p.alt - gAlt(t), pure = x.hf === 0; if (!way) { S.errs.push("not while climbing (20.2 to 20.5)"); return S; }
    if (way === "steep" && !/[FLD]/.test(cls)) S.errs.push("only F, L and D class aircraft may steep dive bomb (20.4)"); if (way === "vert" && !/D/.test(cls)) S.errs.push("only dive bombers (D class) may bomb in a vertical dive (20.5)");
    if (thisMove(p) && thisMove(p).ng) S.errs.push("negative-G this turn (12.0)");
    if (low) { if (way !== "level") S.errs.push("level flight only (21.2)"); if (alt > 1500) S.errs.push("from 1,500 ft above the target at most (21.2)"); if (norm6(p.bank)) S.errs.push("wings level (21.2)"); if (p.speed > 6) S.errs.push("faster than 6.0: the bomblets would all be duds (21.2)"); }
    const N = bombN(p); S.N = N; S.n = clamp(Math.round(+o.n || N), 1, N); const row = RP[way].filter(r => alt <= r.a).slice(-1)[0]; S.hf = Math.max(1, x.hf || 0);
    if (alt <= 0) S.errs.push("below the target"); if (!row) { S.errs.push("higher than " + RP[way][0].a.toLocaleString("en-US") + " ft above the target: no release point (Combat Tables page 9)"); return S; }
    const sp = p.speed, ci = way === "vert" ? (pure ? 8 : sp > 9.5 ? 7 : sp > 7.5 ? 6 : sp <= 2.5 ? 0 : Math.ceil(sp - 2.5 - 1e-9)) : sp > 9.5 ? 8 : sp <= 2.5 ? 0 : Math.ceil(sp - 2.5 - 1e-9);
    S.rp = row.x[ci].map(v => low ? Math.max(0, v - 2) : v); S.tof = row.f[sp <= 4.5 ? 0 : sp <= 7.5 ? 1 : 2]; S.A = aimLv(p, t, low ? "strafe" : way, 0, o.aim); S.off = h < S.rp[0] || h > S.rp[1];
    S.random = S.off || (S.A.lv === 0 && !low); if (S.random) S.warns.push((S.off ? "not at a proper release point (" + S.rp.join(" to ") + " hexes, it is " + h + ")" : "no aiming") + ": random bombs (20.1.1)");
    S.mods = gMods(p, false); const M = (v, w) => { if (v) S.mods.push({ v, t: w }); }; M(h, "horizontal range"); M(row.m, "release point"); M(5 * S.tof, "time of fall " + S.tof); M(norm6(p.bank) || parseCarry(p.mcarry).roll ? 20 : 0, "wings not level"); M([low ? 40 : 80, 20, 0][S.A.lv], AIMTXT[S.A.lv]);
    const bs = { early: -10, norm: -20, adv: -30, norden: -40 }[B.sight]; if (bs && way === "level" && !low) { if (S.A.lv === 2) M(bs, BSIGHT[B.sight]); else S.warns.push("bombardier: full aiming needed for his bomb sight"); } M(-10 * S.A.ex, "extra aiming");
    if (B.kind === "fire" && alt > 300) M(10 * Math.ceil((alt - 300) / 100), "fire bomb above 300 ft"); M(B.kind === "para" ? -30 : B.kind === "cb" ? -60 : 0, BKIND[B.kind]);
    S.per = !o.str && !low ? S.n : low ? Math.min(S.n, 3 * clamp(Math.round(+o.cl || 1), 1, 4)) : Math.max(1, Math.ceil(S.n / Math.max(1, x.hf || 0))); S.len = Math.ceil(S.n / S.per);
    if (!+p.bombSoft && !B.hard) S.errs.push("enter the strength of the bombs in the Aircraft tab (scenario booklet)"); if (!B.lb) S.warns.push("weight of the bombs not entered (Aircraft tab): large bomb effects ignored");
    S.mod = modsSumC(S.mods); S.at = S.tof * S.hf >= h ? state.turn + S.tof : state.turn + S.tof + 1; S.early = S.tof * S.hf < h; if (B.fz === "del") { S.at += Math.max(1, B.dt || 1); S.early = false; }
    let c = 0; for (let r = 1; r <= 99; r++) if (baseLH(r) + S.mod <= -35) c++; S.chance = S.random ? 0 : c + (S.mod - 130 <= -35 ? 0.5 : 0) + (S.mod + 130 <= -35 ? 0.5 : 0); return S;
  }
  const bombWhen = S => S.at === state.turn ? "this Combat Phase" : (S.early ? "at the start of" : "in") + " the Combat Phase of turn " + S.at;
  function bombTxt(S) { return gHead(S) + "\n" + RPNAME[S.way] + ", " + S.alt.toLocaleString("en-US") + " ft above the target, " + S.h + " hexes away; release point " + S.rp.join(" to ") + ", time of fall " + S.tof + "\n" + S.n + " of " + S.N + " bombs (" + BKIND[S.B.kind] + "), " + S.per + " per hex" + (S.len > 1 ? " over " + S.len + " hexes" : "") + "; accuracy mods: " + modsTxt(S) + "\nThey explode " + bombWhen(S); }
  function dropBombs(p, o) {
    const S = bombOf(p, o); if (S.errs.length) return null; const L = [bombTxt(S)].concat(S.warns), q = S.N, f = S.n / q, soft = +p.bombSoft || 0, B = S.B;
    state.gb = (state.gb || []).concat({ id: 1 + Math.max(0, ...(state.gb || []).map(b => b.id)), by: p.id, t: state.turn, at: S.at, early: S.early, way: S.way, low: lowBomb(B), tg: String(S.t.id), tc: S.t.c, tr: S.t.r, n: S.n, per: S.per, len: S.len, soft: soft / q, hard: (+B.hard || 0) / q, lb: +B.lb || 0, kind: B.kind, fz: B.fz,
      c: p.c, r: p.r, hex2: p.hex2, head: p.head, alt: p.alt, hf: S.hf, dist: S.h, tof: S.tof, mod: S.mod, random: S.random, side: o.side === "L" ? "L" : "R", mates: null });
    if (S.n >= q) { p.bomb = ""; p.bombSoft = 0; if (p.bg) p.bg = Object.assign({}, p.bg, { hard: 0 }); } else { p.bomb = p.bomb.replace(/^\s*\d+/, String(q - S.n)); p.bombSoft = Math.round(soft * (1 - f)); p.bg = Object.assign({}, p.bg, { hard: Math.round((+B.hard || 0) * (1 - f)) }); }
    unloaded(p, L); return gDone(p, "bomb", S.t, L, 0, 0);
  }
  //  hex à n pas dans la direction « heure » h du cap de largage ; sur un côté d'hex : un des deux hexes, au hasard
  function scatPos(b, hr, n) { let q = { c: b.tc, r: b.tr, hex2: null }; const d = scr((b.head + hr) % 12); for (let i = 0; i < n && q; i++) q = stepFrom(q, d); return q; }
  const oneHex = (q, p) => q && q.hex2 ? (dieRoll(10, "bombs on a hexside: which hex", p) <= 5 ? { c: q.c, r: q.r } : { c: q.hex2.c, r: q.hex2.r }) : q && { c: q.c, r: q.r };
  //  précision et dispersion (20.1.1) : avant les mouvements du tour si l'explosion est pour ce tour, sinon juste avant l'attaque ; place le souffle
  function aimRoll(b) {
    const p = planeById(b.by), L = []; if (b.imp) return L; let hex = null, mult = 0, txt = "";
    const behind = q => { const A = posPoint(b), P = hexCenter(q.c, q.r), u = mapVec(scr(b.head)); return (P.x - A.x) * u.x + (P.z - A.z) * u.z < -0.01; }, fwd = b.way === "level" || b.way === "glide" || b.low, lim = Math.ceil((b.hf + b.tof) / 2);
    let rnd = b.random;
    if (!rnd) {
      const R = rollLH(p, "bomb accuracy"), f = R.base + b.mod; L.push("Accuracy: roll " + R.txt + " → LH " + R.base + modTxt(b.mod) + " = " + f);
      if (f <= -35) { hex = { c: b.tc, r: b.tr }; mult = f <= -75 ? 3 : f <= -55 ? 2 : 1; txt = "on target" + (mult > 1 ? ", strength ×" + mult + " against the primary target" : ""); }
      else if (f >= 116) rnd = true;
      else { let F = f, i = 0; for (; !hex && i < 60; i++) { const s = F > -35 && F < 116 ? SCAT.find(x => F <= x[0]) : null, q = s && oneHex(scatPos(b, s[1], Math.min(s[2], lim)), p); if (s && !q) { txt = "off the map"; hex = { off: 1 }; } else if (q && !(fwd && behind(q))) { hex = q; txt = "scatter " + s[1] + ":00, " + Math.min(s[2], lim) + " hex" + (Math.min(s[2], lim) > 1 ? "es" : "") + (s[2] > lim ? " (limit)" : ""); } else F = rollLH(p, "bomb scatter again (behind the 3-9 line)").base; } if (!hex) { hex = { c: b.tc, r: b.tr }; txt = "scatter limit"; } }
    }
    if (!hex) { const d = dieRoll(100, "random bombs (20.1.1)", p) + 20, F = d >= 100 ? 130 : baseLH(d), s = F > 115 ? [0, 12, 3] : SCAT.find(x => F <= x[0]), n = s[2] + Math.ceil(b.tof / 2), q = oneHex(scatPos(b, s[1], n), p); hex = q || { off: 1 }; txt = "random bombs, " + (d - 20) + " + 20 = " + d + " → LH " + F + ": " + s[1] + ":00, " + n + " hexes"; }
    if (hex.off) { b.imp = []; L.push("Bombs: " + txt + ", off the map"); return L; }
    b.mult = mult; const out = [hex]; let q = { c: hex.c, r: hex.r, hex2: null };
    for (let i = 1; i < b.len && q; i++) { q = stepFrom(q, scr(b.head)); if (!q) break; let h = { c: q.c, r: q.r }; if (q.hex2) { const u = mapVec(scr(b.head)), A = hexCenter(q.c, q.r), Z = hexCenter(q.hex2.c, q.hex2.r), right = (A.x - Z.x) * -u.z + (A.z - Z.z) * u.x > 0; h = right === (b.side === "R") ? h : { c: q.hex2.c, r: q.hex2.r }; } out.push(h); }
    b.imp = out; L.push("Bombs of " + (p ? callsign(p) : "?") + ": " + txt + " → " + out.map(h => hexName(h.c, h.r)).join(", "));
    if (b.kind !== "cb" && b.kind !== "fire") { let left = b.n; out.forEach(h => { const k = Math.min(left, b.per); left -= k; blast(h, b.lb >= 16000 ? 3 : b.lb >= 4000 ? 2 : b.lb >= 1000 ? 1 : 0, b.soft * k, L); }); }
    return L;
  }
  //  force d'une bombe contre une unité, selon son type et sa fusée (20.6) ; perforante : force « soft » contre blindés et cibles ponctuelles
  const bStr = (b, t) => !gHard(t) || (b.kind === "ap" && (t.kind === "arm" || t.kind === "pin" || !b.fz)) ? b.soft : b.hard;
  const fzMod = (b, t) => b.fz === "pen" ? (gHard(t) ? 0 : 30) : b.fz === "ext" ? (gHard(t) ? 30 : -30) : b.fz === "del" ? (gHard(t) ? 0 : 60) : 0, FZN = { pen: "penetration fuse", ext: "fuse extenders", del: "delayed action fuse" };
  function explodeBombs(b) {
    const p = planeById(b.by), L = aimRoll(b); let left = b.n; state.gb = (state.gb || []).filter(x => x !== b); if (b.seen) L.unshift("Bombs of " + (p ? callsign(p) : "?") + " explode");
    (b.imp || []).forEach((h, i) => {
      const k = Math.min(left, b.per); left -= k; const all = b.kind === "frag" || b.low, on = b.mult > 0, T = inHex(h.c, h.r); L.push("Hex " + hexName(h.c, h.r) + ": " + k + " bomb" + (k > 1 ? "s" : "") + (T.length ? "" : ", no target"));
      let prim = null; if (on && T.length) prim = i === 0 && (b.way === "steep" || b.way === "vert") ? T.find(t => String(t.id) === b.tg) || T[0] : T[T.length > 1 ? dieRoll(T.length, "which target is the primary one", p) - 1 : 0];
      const done = new Set(), atk = (t, f, sec, m) => { if (done.has(String(t.id))) return; done.add(String(t.id)); const A = Math.ceil(bStr(b, t) * k * f - 1e-9) * (m || 1), ac = t.ac ? [{ crit: b.lb >= 100 && !all ? 2 : 3 }] : null; gRoll(t, A * (b.kind === "fire" && t.ter === "water" ? 0.5 : 1), { sh: p, tcol: b.kind === "fire" ? 2 : 1, sec, mods: fzMod(b, t) ? [{ v: fzMod(b, t), t: FZN[b.fz] }] : [], pinKill: b.lb > 22 || all, guns: ac }, L); };
      const ring = d => gLive().filter(t => hexDist(t, h) === d), kill = d => ring(d).forEach(t => { done.add(String(t.id)); gKill(t, "obliterated (20.1)", L, p); });
      if (b.lb >= 8000) { kill(0); if (b.lb >= 16000) { kill(1); ring(2).forEach(t => atk(t, 1, false)); ring(3).forEach(t => atk(t, 0.5, true)); } else { ring(1).forEach(t => atk(t, 1, false)); ring(2).forEach(t => atk(t, 0.5, true)); } }
      else {
        T.forEach(t => b.lb >= 4000 ? atk(t, 1, false, t === prim && i === 0 ? b.mult : 1) : all && on ? atk(t, 1, false, i === 0 ? b.mult : 1) : t === prim ? atk(t, 1, false, i === 0 ? b.mult : 1) : atk(t, 0.5, true));
        if (b.lb >= 4000) { ring(1).forEach(t => atk(t, 0.5, true)); ring(2).forEach(t => atk(t, 0.25, true)); } else if (b.lb >= 1000) ring(1).forEach(t => atk(t, 0.25, true));
      }
      const F = b.soft * k, burn = b.kind === "fire" && gUnits().some(t => t.c === h.c && t.r === h.r && (t.ter === "woods" || (["wood", "shed"].includes(t.ter) && F >= 2 * gDef(t)) || (["brick", "stone"].includes(t.ter) && F >= 3 * gDef(t))));
      if ((burn || b.lb >= 2000) && !(state.scen.pall || []).some(x => x.c === h.c && x.r === h.r)) { state.scen.pall = (state.scen.pall || []).concat({ c: h.c, r: h.r }); L.push("  " + (burn ? "Fire started: " : "") + "permanent smoke pall in " + hexName(h.c, h.r) + " (+10 to strafes and rockets into it and to guns firing out of it, 20.8)"); }
    });
    gNote("bomb:" + b.id + ":" + b.t, L); return L.join("\n");
  }
  const gNote = (key, L) => { state.checks = (state.checks || []).concat({ turn: state.turn, key: key + ":" + state.turn + ":" + (state.checks || []).length, text: L.join("\n") }); };

  // ---- souffles (20.8) : 1,000 ft au-dessus du sol le tour de l'explosion, 2,000 le suivant, 1,000 le 2e, puis plus rien ----
  function blast(h, rad, soft, L) { if (soft < 50) return; state.bz = (state.bz || []).concat({ id: 1 + Math.max(0, ...(state.bz || []).map(z => z.id)), c: h.c, r: h.r, rad, soft: Math.round(soft), t: state.turn, seq: state.seq || 0, done: 0 }); if (L) L.push("  Blast zone in " + hexName(h.c, h.r) + (rad ? ", radius " + rad : "") + ", up to 1,000 ft (20.8)"); }
  const bzTop = z => groundAt({ c: z.c, r: z.r, hex2: null }) + (state.turn === z.t + 1 ? 2000 : 1000), bzIn = (z, q) => rangeHex({ c: z.c, r: z.r, hex2: null }, q) <= z.rad && q.alt <= bzTop(z);
  function bzVictims(z) {
    return alive().filter(p => !p.gnd && adcOf(p)).map(p => {
      const m = thisMove(p); if (z.t === state.turn && bzIn(z, p)) return { p, col: 3, n: 0 };
      const n = m && (z.t < state.turn || m.seq > z.seq) ? (m.pts || []).filter(q => bzIn(z, q)).length : 0; return n || (z.t < state.turn && bzIn(z, p)) ? { p, col: 1, n } : null;
    }).filter(Boolean);
  }
  const bzDue = () => (state.bz || []).filter(z => z.done !== state.turn && bzVictims(z).length);
  function bzFire() {
    const L = []; bzDue().forEach(z => { z.done = state.turn; bzVictims(z).forEach(v => {
      const m = -5 * v.n - 10 * Math.floor(z.soft / 100), R = rollLH(v.p, "blast zone (20.8)"), f = R.base + m, n = hitsAt(f, v.col); L.push(callsign(v.p) + " in the blast zone of " + hexName(z.c, z.r) + ": " + ODDS_COLS[v.col] + ", roll " + R.txt + " → LH " + R.base + modTxt(m) + " = " + f + " → " + (n ? n + " hit" + (n > 1 ? "s" : "") : "no damage") + " (20.8)"); if (n) applyHits(v.p, null, n, [{ crit: 3 }], { sh: null, range: 9, raw: R.r }, L);
    }); }); if (L.length) gNote("bz", L); return L.join("\n");
  }

  // ---- DCA (chapitre 24) ----
  const gunsAA = () => tgts().filter(t => t.aaa), isHvy = t => t.aaa.mm > 57;
  const aaFp = t => String(t.aaa.fp || "").split(/[,;]/).map(s => /(\d+)\s*(?:-|–|to)\s*(\d+)\s*[:=]\s*(\d+(?:\.\d+)?)/.exec(s)).filter(Boolean).map(m => ({ a: +m[1], b: +m[2], f: +m[3] })), aaPow = (t, r) => (aaFp(t).find(x => r >= x.a && r <= x.b) || { f: 0 }).f;
  const AAC = [[8, 4], [15, 3], [25, 2], [35, 1.5, 1, true], [40, 1, 2, false, "40 mm"], [57, 1, 3, false, "57 mm"], [102, 3], [Infinity, 2]], aaC = t => AAC.find(x => t.aaa.mm <= x[0]);
  //  l'arme fictive donnée aux dégâts : note de critique, calibre (× 2, × 3) ou critiques doubles
  const aaGun = t => { const x = aaC(t); return { crit: x[1], dbl: !!x[3], weapon: x[4] || "" }; };
  const aaDown = t => t.st === "dead" || t.st === "heavy" ? "out of action" : (t.aaa.sup || 0) >= state.turn && (t.aaa.sup0 || 0) < state.turn ? "suppressed until the end of turn " + t.aaa.sup : "";
  function aaArc(t, f, q) { const h = rangeHex(gPos(t), q); if (!h) return true; const b = relBearing({ c: t.c, r: t.r, hex2: null, head: f }, q); return b === null || Math.abs(b) <= 60.01; }
  //  pivot le plus court (60° par Combat Phase pour les canons lourds, 120° pour les autres), vers un côté d'hex
  function aaTurn(t, q) { if (aaArc(t, t.aaa.f || 0, q)) return t.aaa.f || 0; if (t.aaa.fT === state.turn) return null; const st = isHvy(t) ? [2, -2] : [2, -2, 4, -4], f = st.map(s => ((t.aaa.f || 0) + s + 12) % 12).find(x => aaArc(t, x, q)); return f === undefined ? null : f; }
  const aaHid = (t, q) => inCloud(q.alt) || (state.scen.clouds || []).some(c => gAlt(t) <= c.b && q.alt >= c.t);
  function aaWhy(t, q, fp) {
    const w = [], d = aaDown(t), A = t.aaa; if (d) w.push(d); if (A.tT === state.turn) w.push("already fired this turn"); if (isHvy(t)) w.push("heavy gun: barrage fire only (24.3)"); if (!q || q.status) { w.push("choose an aircraft"); return w; }
    if (q.gnd) w.push("on the ground"); if (A.tgt && A.tgt !== q.id && A.tT === state.turn - 1) w.push("must spend a turn without firing to change target (24.2)");
    const test = () => { const G = gRange(q, t); if (!aaPow(t, G.r)) w.push("range " + G.r + ": no firepower"); if (fp ? !aaArc(t, A.f || 0, q) : aaTurn(t, q) === null) w.push("not in its field of fire (24.1)"); if (aaHid(t, q) && !A.radar) w.push("hidden by clouds (16.2)"); }; if (fp) atMid(q, fp, test); else test(); return w;
  }
  const aaJink = q => { const x = aimNow(q); return x ? { fc: x.fc || 0, ts: x.ts || 0, vr: Math.max(0, (x.vr || 0) - 1) } : { fc: 0, ts: 0, vr: 0 }; };
  function aaMods(q, G) {
    const K = [], M = (v, t) => { if (v) K.push({ v, t }); }, a = adcOf(q), J = aaJink(q), tot = G.reduce((s, x) => s + x.f, 0), rad = G.filter(x => x.t.aaa.radar).length * 2 >= G.length && G.length ? G.find(x => x.t.aaa.radar).t.aaa.radar : "";
    M(-tot, "firepower"); M(-5 * (a.size || 0), "size"); M(Math.round(2 * q.speed), "speed " + fmt1(q.speed)); M(Math.abs(q.pitch) === 3 ? 10 : Math.abs(q.pitch) === 2 ? 5 : 0, Math.abs(q.pitch) === 3 ? "vertical" : "steep"); M(5 * J.fc, J.fc + " × 30° of facing changes"); M(5 * J.ts, J.ts + " transition step" + (J.ts > 1 ? "s" : "")); M(5 * J.vr, "vertical rolls");
    M(G.some(x => smoky(x.t)) ? 10 : 0, "firing out of a smoke pall"); M({ late: -10, jun45: -20 }[rad] || 0, "radar aimed"); if (nightOn() && !rad) M(isLit(q) ? 20 : 60, "night, " + (isLit(q) ? "illuminated" : "hidden")); M(G.some(x => x.t.aaa.mv === state.turn) ? 20 : 0, "moving vehicle"); return K;
  }
  //  jets à 1-1 sans modificateur ; tous les hits avant les critiques, sans modificateur d'angle (24.2.1)
  function aaDamage(q, k, g, L) { let n = 0; const T = []; for (let i = 0; i < k; i++) { const R = rollLH(q, "anti-aircraft damage roll"), h = hitsAt(R.base, 3); T.push(R.txt + " → " + h); n += h; } L.push("    1-1: " + T.join(", ") + (n ? " = " + n + " hit" + (n > 1 ? "s" : "") : ": no damage")); if (n) applyHits(q, null, n, [g], { sh: null, range: 9, raw: 1 }, L); }
  const aaRolls = f => f <= -70 ? 3 : f <= -50 ? 2 : f <= -30 ? 1 : 0;
  //  tir visé (24.2.1) : canons de même note de critique et même cible (même FP pour un tir de réaction) ensemble
  function aaGroups() { const M = {}; gunsAA().filter(t => t.aaa.at && t.aaa.at.turn === state.turn && t.aaa.tT !== state.turn).forEach(t => { const q = planeById(t.aaa.at.id), k = [t.side, t.aaa.at.id, aaC(t)[1], aaC(t)[4] || "", t.aaa.at.fp || 0].join("|"); (M[k] = M[k] || { q, fp: t.aaa.at.fp || 0, T: [] }).T.push(t); }); return Object.values(M); }
  function aaShoot(g) {
    const L = [], q = g.q, run = () => {
      const G = g.T.map(t => { const w = aaWhy(t, q, 0).filter(x => !/field of fire/.test(x) || !g.fp); if (w.length) { L.push(t.name + ": no fire (" + w.join("; ") + ")"); t.aaa.at = null; return null; } const f = g.fp ? t.aaa.f || 0 : aaTurn(t, q); if (f !== (t.aaa.f || 0)) { t.aaa.f = f; t.aaa.fT = state.turn; } return { t, f: aaPow(t, gRange(q, t).r), r: gRange(q, t).r }; }).filter(Boolean); if (!G.length) return;
      const tot = G.reduce((s, x) => s + x.f, 0), K = aaMods(q, G), reach = tot >= 100 ? 2 : tot >= 50 ? 1 : 0, gun = aaGun(G[0].t), shoot = (x, mods, inc) => {
        const m = modsSumC(mods), R = rollLH(x, "anti-aircraft fire on " + callsign(x)), f = R.base + m, k = aaRolls(f); L.push("  " + callsign(x) + (inc ? " (incidental)" : "") + ": mods " + modsTxt({ mods, mod: m }) + ". Roll " + R.txt + " → LH " + R.base + ", final " + f + " → " + (k ? k + " damage roll" + (k > 1 ? "s" : "") : "no effect")); if (k) aaDamage(x, k, gun, L); };
      L.push("Anti-aircraft fire at " + callsign(q) + (g.fp ? ", reaction at FP " + g.fp : "") + ": " + G.map(x => x.t.name + " " + num(x.f) + " at range " + x.r).join(", ") + " (24.2)");
      const inc = state.planes.filter(x => x !== q && !x.status && !x.gnd && adcOf(x)).map(x => ({ x, d: Math.abs(x.alt - q.alt) <= 200 && rangeHex(x, q) === 0 ? 0 : totalRange(x, q) })).filter(v => v.d === 0 ? rangeHex(v.x, q) === 0 && Math.abs(v.x.alt - q.alt) <= 200 : v.d <= reach);
      shoot(q, K, false); inc.forEach(v => { const F = Math.floor(tot / Math.pow(2, v.d)); shoot(v.x, [{ v: -F, t: "firepower" }].concat(K.filter(y => y.t !== "firepower"), { v: 10, t: "incidental target" }), true); });
      G.forEach(x => { Object.assign(x.t.aaa, { tT: state.turn, tgt: q.id, at: null }); });
    }; if (g.fp) atMid(q, g.fp, run); else run(); gNote("aa", L); return L.join("\n");
  }
  // ---- DCA lourde (24.3) : ordres de tir, barrages ----
  const foGuns = o => gunsAA().filter(t => isHvy(t) && t.aaa.fo === o.id), foAlt = o => ({ c: o.c, r: o.r, hex2: null, alt: o.alt }), foMax = sd => Math.ceil(gunsAA().filter(t => isHvy(t) && t.side === sd && t.st !== "dead").reduce((s, t) => s + (t.aaa.n || 1), 0) / 6);
  const rofOf = t => { const m = /(\d+)\s*\/\s*(\d+)/.exec(t.aaa.rof || "") || [0, 1, 1]; return { s: +m[1] || 1, g: +m[2] || 1 }; }, rofOk = t => { const R = rofOf(t); return (t.aaa.fh || []).filter(x => x > state.turn - R.g).length < R.s; };
  function foWhy(t, P) {
    const w = [], d = aaDown(t), A = t.aaa; if (d) w.push(d); if (A.eT >= state.turn) w.push("engaged this turn: fires from the next one (24.3)"); if (A.tT === state.turn) w.push("already fired"); if (!rofOk(t)) w.push("reloading (" + (A.rof || "1/1") + ")");
    if (P) { const r = gRange(P, t).r; if (!aaPow(t, r)) w.push("range " + r + ": out of reach"); if (aaTurn(t, P) === null) w.push("not in its field of fire"); } return w;
  }
  function foNew(sd, ids) { const L = state.fo || []; state.fo = L.concat({ id: 1 + Math.max(0, ...L.map(o => o.id)), side: sd, c: null, r: null, alt: 0, act: false, last: 0 }); const o = state.fo[state.fo.length - 1]; gunsAA().filter(t => ids.includes(String(t.id))).forEach(t => { t.aaa.fo = o.id; t.aaa.eT = state.turn; }); return o; }
  function foFire(o, P, opt) {
    const L = [], sh0 = o.act ? hexDist(o, P) + Math.abs(P.alt - o.alt) / 500 : 0; if (P.alt % 500 || P.alt <= 0) return "The target altitude must be a full or half level (24.3.1)."; if (sh0 > 10) return "The barrage may shift 10 hexes or 500 ft steps per turn at most (it would be " + sh0 + ").";
    const all = foGuns(o), G = all.filter(t => !foWhy(t, P).length); if (!G.length) return "No gun of this fire order can fire: " + all.map(t => t.name + ": " + foWhy(t, P).join(", ")).join("; ") + ".";
    const first = !o.act || state.turn - o.last > 4, radar = G.filter(t => t.aaa.radar).length * 2 >= G.length ? G.find(t => t.aaa.radar).aaa.radar : "", R = Math.max(...G.map(t => gRange(P, t).r)), n = G.reduce((s, t) => s + (t.aaa.n || 1), 0), conc = !!opt.conc && R <= 30, long = R > 60; let z = (n <= 2 ? 1 : n <= 6 ? 2 : n <= 12 ? 3 : 4) + (conc ? -1 : long ? 1 : 0), Q = Object.assign({ hex2: null }, P);
    const inZ = C => state.planes.filter(q => !q.status && !q.gnd && adcOf(q) && rangeHex({ c: C.c, r: C.r, hex2: null }, q) <= z && Math.abs(q.alt - C.alt) <= 500 && G.some(t => gRange(q, t).r >= aaFp(t)[0].a));
    L.push("Heavy anti-aircraft barrage, fire order " + o.id + ": " + G.map(t => t.name).join(", ") + ", " + n + " gun" + (n > 1 ? "s" : "") + ", at " + hexName(P.c, P.r) + ", " + altName(P.alt) + " (24.3.1)");
    if (first) {
      const a = dieRoll(10, "first shot scatter, target side (24.3.1)"), ta = radar ? Math.ceil(a / 2) : a, b = Math.ceil(dieRoll(10, "first shot scatter, gunners' D5 (24.3.1)") / 2), d = ta - b; L.push("First shot scatter: target side " + ta + ", gunners " + b + (d > 0 ? ": " + d + " shift" + (d > 1 ? "s" : "") : ": no scatter"));
      //  le camp visé choisit : la page prend le décalage qui laisse le moins d'avions de ce camp dans la zone
      if (d > 0) { const val = C => inZ(C).reduce((s, q) => s + (q.side === o.side ? -1 : 1), 0), C0 = []; for (let v = -(radar ? 1 : 2); v <= (radar ? 1 : 2); v++) if (Math.abs(v) <= d && P.alt + 500 * v > 0) for (let dir = -1; dir < 6; dir++) for (let k = dir < 0 ? 0 : 1; k <= (dir < 0 ? 0 : d - Math.abs(v)); k++) { let q = { c: P.c, r: P.r, hex2: null }; for (let i = 0; i < k && q; i++) q = stepFrom(q, 60 * dir); if (q) { const C = { c: q.c, r: q.r, hex2: null, alt: P.alt + 500 * v }; if (G.every(t => aaPow(t, gRange(C, t).r))) C0.push({ C, k: k + Math.abs(v), v: val(C) }); } }
        C0.sort((x, y) => x.v - y.v || x.k - y.k); if (C0[0] && C0[0].k) { Q = C0[0].C; L.push("The target side moves the barrage to " + hexName(Q.c, Q.r) + ", " + altName(Q.alt) + " (chosen by the page: fewest of its aircraft inside)"); } }
    }
    const shifts = first ? 0 : sh0, Z = inZ(Q), sets = {}; G.forEach(t => { const c = aaC(t)[1]; (sets[c] = sets[c] || []).push(t); }); const over = (state.fo || []).some(x => x !== o && x.last === state.turn && x.c !== null && hexDist(x, Q) <= z + (x.z || 0) && Math.abs(x.alt - Q.alt) <= 1000);
    Object.assign(o, { c: Q.c, r: Q.r, alt: Q.alt, act: true, last: state.turn, z }); L.push("Barrage zone: radius " + z + (conc ? ", concentrated" : long ? ", long range" : "") + ", ± 500 ft; " + (Z.length ? Z.map(callsign).join(", ") : "no aircraft in it"));
    Object.keys(sets).forEach(c => {
      const T = sets[c], F = T.reduce((s, t) => s + aaPow(t, gRange(Q, t).r), 0), ng = T.reduce((s, t) => s + (t.aaa.n || 1), 0), K = [], M = (v, t) => { if (v) K.push({ v, t }); }; M(-F, "firepower"); M(-Z.reduce((s, q) => s + (heavy(q) ? 2 : 1), 0), "aircraft in the zone"); M(radar ? (radar === "early" ? -10 : -20) : 0, "radar aimed"); M(opt.prox ? -15 : 0, "proximity fuses"); M(conc ? 30 : long ? 50 : 40, conc ? "concentrated" : long ? "long range" : "barrage"); M(nightOn() && !radar ? 30 : 0, "night"); M(over ? 20 : 0, "overlapping zones"); M(5 * shifts, shifts + " shifts"); M(T.some(smoky) ? 10 : 0, "firing out of a smoke pall");
      if (!Z.length) return; const m = modsSumC(K), B = rollLH(null, "heavy anti-aircraft barrage"), f = B.base + m, k = f <= -20 ? Math.min(2 * ng, Math.floor(-f / 20)) : 0, N = Math.max(Z.length, z), got = Z.map(() => 0); L.push("  Mods: " + modsTxt({ mods: K, mod: m }) + ". Roll " + B.txt + " → LH " + B.base + ", final " + f + " → " + (k ? k + " damage roll" + (k > 1 ? "s" : "") : "no effect"));
      for (let i = 0; i < k; i++) { const x = N > 1 ? dieRoll(N, "barrage: which target (" + Z.length + " of " + N + " real)") - 1 : 0; if (x < Z.length) got[x] = Math.min(3, got[x] + 1); }
      Z.forEach((q, i) => {
        if (!got[i] || q.status) return; let h = 0, direct = false; const X = []; for (let j = 0; j < got[i]; j++) { const R = rollLH(q, "barrage damage roll"); if (R.r === 100 && R.base < 0) { direct = true; X.push("00 odd"); } else { const y = hitsAt(R.base, 3); X.push(R.txt + " → " + y); h += y; } } L.push("  " + callsign(q) + ", 1-1: " + X.join(", "));
        if (h) applyHits(q, null, h, [{ crit: +c }], { sh: null, range: 9, raw: 1 }, L); if (direct && !q.status) { const d = dieRoll(10, "direct hit: odd explodes", q); if (d % 2) { L.push("    Direct hit, D10 " + d + ": explodes"); explode(q, null, "direct hit of a heavy shell", false, L); if (!q.status) shotDown(q, null, "direct hit of a heavy shell", L); } else shotDown(q, null, "direct hit of a heavy shell", L); }
      });
    });
    G.forEach(t => { const f = aaTurn(t, Q) === null ? aaTurn(t, P) : aaTurn(t, Q); if (f !== null && f !== (t.aaa.f || 0)) { t.aaa.f = f; t.aaa.fT = state.turn; } t.aaa.tT = state.turn; t.aaa.fh = (t.aaa.fh || []).filter(x => x > state.turn - 12).concat(state.turn); }); gNote("fo" + o.id, L); return L.join("\n");
  }
  //  fin de tour (advanceTurn) : souffles finis ; les bombes pas encore explosées restent dans la liste
  function groundTurn(L) { state.bz = (state.bz || []).filter(z => z.t + 2 > state.turn); (state.gb || []).filter(b => b.at <= state.turn && !b.imp).length && L.push("Bombs of an earlier turn are still to be resolved (Combat tab, 20.1)"); }

  // ---- onglet Combat ----
  const gO = {}, gOf = p => (gO[p.id] = gO[p.id] || { k: "", tgt: "", burst: "normal", n: 0, cl: 1 }), aO = { hex: {}, alt: {} };
  const gCalc = (p, o) => o.k === "rkt" ? grktOf(p, o) : o.k === "bomb" ? bombOf(p, o) : strafeOf(p, o), gGo = (p, o) => o.k === "rkt" ? grkt(p, o) : o.k === "bomb" ? dropBombs(p, o) : strafe(p, o);
  const gChance = (S, o) => { const t = S.t, A = o.k === "rkt" ? S.str * (t.kind === "pin" ? Math.ceil(0.3 * S.mul) : S.mul) : S.af || S.afBig, od = oddsOf(A, gDef(t)); if (!od) return ""; const L = [], tr = GTER[t.ter] || GTER.open, arm = S.arm || { s: 0, m: 0 }; let col = od.col + arm.s + (S.shift || 0); const m = modsSumC(S.mods) + (S.harm ? modsSumC(S.harm(S.af ? S.small : S.big)) : 0) + tr[o.k === "rkt" ? 3 : 4] + (smoky(t) ? 10 : 0) + arm.m - 10 * ((od.over || 0) + Math.max(0, col - 12)) + 5 * ((od.under || 0) + Math.max(0, -col)); col = clamp(col, 0, 12); return num(A) + ":" + gDef(t) + " = " + ODDS_COLS[col] + ", about " + num(hitChance(m, col)) + " % to hit"; };
  function gPanel(p) {
    const o = gOf(p), T = gLive(), has = { strafe: adcOf(p) && adcOf(p).guns.some(g => !isDefGun(g)), rkt: rktN(p) && ATG[p.rkt.t], bomb: !!p.bomb }, K = Object.keys(has).filter(k => has[k]); if (!T.length || p.status || p.gnd || !K.length) return ""; if (!K.includes(o.k)) o.k = K[K.length - 1]; if (!T.some(t => String(t.id) === o.tgt)) o.tgt = String((T.find(t => t.side !== p.side) || T[0]).id);
    const sel = (k, list, cur, lab, tip) => '<label title="' + esc(tip || "") + '">' + lab + ' <select data-g="' + k + '" style="width:auto">' + list.map(([v, x]) => selOpt(v, x, String(cur === undefined ? "" : cur))).join("") + "</select></label> ", chk = (k, lab, tip) => '<label title="' + esc(tip || "") + '"><input type="checkbox" data-g="' + k + '"' + (o[k] ? " checked" : "") + "> " + lab + "</label> ", inp = (k, v, max, lab) => "<label>" + lab + ' <input type="number" class="short" min="1" max="' + max + '" data-g="' + k + '" value="' + v + '"></label> ';
    let h = sel("k", K.map(k => [k, { strafe: "Strafe", rkt: "Rockets", bomb: "Bombs" }[k]]), o.k, "Weapon") + sel("tgt", T.map(t => [t.id, gName(t)]), o.tgt, "Target");
    h += sel("aim", [["", "from its moves"], ["none", "none"], ["min", "minimal"], ["full", "full"], ["full1", "full + 1 extra"], ["full2", "full + 2 extra"]], o.aim || "", "Aiming", "Worked out from the last moves; change it if the page did not follow them");
    if (o.k === "strafe") { const x = aimNow(p); h += sel("burst", [["normal", "normal"], ["half", "half"], ["long", "long"]], o.burst, "Burst") + sel("fp", [["", "in the Combat Phase"]].concat(x ? x.pts.slice(0, -1).map((q, i) => [i + 1, "during the move, after FP " + (i + 1)]) : []), o.fp || "", "When", "19.1: any FP but the last, or in the Combat Phase") + chk("area", "area strafing", "19.1.1: up to four targets in the hex, long burst") + (adcOf(p).guns.some(g => !isDefGun(g) && isBig(g)) ? chk("mg", "sight the big guns with the machine guns", "19.1") : ""); }
    else if (o.k === "rkt") h += inp("n", o.n || rktN(p), rktN(p), "Rockets") + (ATG[p.rkt.t].ap ? chk("ap", "armor piercing (BRS)") : "");
    else { const B = bgOf(p); h += inp("n", Math.min(o.n || bombN(p), bombN(p)), bombN(p), "Bombs") + (lowBomb(B) ? inp("cl", o.cl || 1, 4, "Clusters of 3 per hex") : chk("str", "in a string", "20.1: bombs divided by the HFPs of the move; always for a bomb bay")) + (isSideDir(scr(p.head)) ? "" : sel("side", [["R", "right"], ["L", "left"]], o.side || "R", "String on the", "Flying along hexsides: the hexes left or right of them")); }
    const S = gCalc(p, o), ok = !S.errs.length, d = p.gd && p.gd.turn === state.turn;
    h = '<div class="inl" style="display:flex;flex-wrap:wrap;gap:6px 12px">' + h + '</div><pre class="lines pbem" style="margin-top:8px;white-space:pre-wrap">' + (S.A ? esc(o.k === "bomb" && S.rp ? bombTxt(S) + (S.random ? "" : "\nAbout " + num(S.chance) + " % on target") : gHead(S) + (ok ? "\nMods: " + modsTxt({ mods: S.mods, mod: modsSumC(S.mods) }) + "\n" + gChance(S, o) : "")) : esc(callsign(p))) + "</pre>";
    if (S.errs.length) h += '<p class="neg">' + S.errs.map(esc).join("<br>") + "</p>"; if (S.warns.length) h += '<p class="note">' + S.warns.map(esc).join("<br>") + "</p>";
    return h + '<div class="actions"><button type="button" class="ref" data-gb="go"' + (ok ? "" : " disabled") + ">" + (o.k === "bomb" ? "Release the bombs" : "Attack (%)") + "</button>" + (mpOn() ? '<button type="button" data-gb="dec"' + (ok && ownsP(p) ? "" : " disabled") + ">Declare attack</button>" + (d ? '<button type="button" data-gb="undec">Cancel the declared attack</button>' : "") : "") + "</div>" + (d ? '<p class="pos">Declared: the referee resolves it.</p>' : "");
  }
  const gStatus = t => t.st === "dead" ? "destroyed" : (t.st === "heavy" ? (t.kind === "arm" ? "disabled" : "heavily damaged") : t.hits ? "damaged" : "intact") + (t.kind === "arm" ? "" : ", " + (t.hits || 0) + " / " + t.cap + " hits");
  function renderGround() {
    const p = selected, U = gUnits(), GB = state.gb || [], Z = state.bz || [], b = (k, t) => ' <button type="button" class="mini ref" data-gb="' + k + '">' + t + "</button>", note = t => '<p class="note">' + t + "</p>"; $("cbGrSec").hidden = !U.length && !GB.length && !Z.length; $("cbAaSec").hidden = !gunsAA().length; if ($("cbGrSec").hidden && $("cbAaSec").hidden) return;
    const act = document.activeElement, busy = act && act.matches && act.matches("#cbAa input, #cbGr input[type=number]") ? act.dataset : null;
    let h = gPanel(p) || note(esc(callsign(p)) + ": " + (p.status || p.gnd ? "cannot attack." : "nothing to attack the ground with, or no target left."));
    GB.forEach(x => { const q = planeById(x.by), due = state.turn >= x.at; h += note((q ? esc(callsign(q)) : "?") + "'s " + (x.n > 1 ? x.n + " bombs" : "bomb") + " on " + hexName(x.tc, x.tr) + (x.imp ? ", falling on " + x.imp.map(k => hexName(k.c, k.r)).join(", ") : "") + (due ? (x.imp ? "" : b("aimr|" + x.id, "Accuracy roll")) + b("boom|" + x.id, "Explode (%)") + (x.early ? " <small>first action of the Combat Phase, before the anti-aircraft guns; accuracy roll before the moves</small>" : "") : ": " + (x.n > 1 ? "explode " : "explodes ") + (x.early ? "at the start of" : "in") + " the Combat Phase of turn " + x.at)); });
    if (Z.length) h += note("Blast zones: " + Z.map(z => hexName(z.c, z.r) + (z.rad ? " (radius " + z.rad + ")" : "") + " up to " + bzTop(z).toLocaleString("en-US") + " ft").join(", ") + (bzDue().length ? "; " + bzDue().reduce((s, z) => s + bzVictims(z).length, 0) + " aircraft attack" + b("bz", "Roll (%)") : ""));
    if (U.length) h += '<p class="note">' + U.map(t => dotHtml({ side: t.side }) + esc(gName(t)) + ": " + gStatus(t) + (t.aaa && aaDown(t) && t.st !== "dead" ? ", " + aaDown(t) : "")).join("<br>") + "</p>"; $("cbGr").innerHTML = h; renderAA(b, note);
    if (busy) { const e = [...document.querySelectorAll("#cbAa input, #cbGr input")].find(x => Object.keys(busy).every(k => x.dataset[k] === busy[k])); if (e) e.focus(); }
  }
  function renderAA(b, note) {
    const L = gunsAA().filter(t => t.st !== "dead"), light = L.filter(t => !isHvy(t)), hv = L.filter(isHvy); let h = "";
    light.forEach(t => {
      const A = t.aaa, Q = alive().filter(q => q.side !== t.side && !q.gnd), at = A.at && A.at.turn === state.turn ? A.at : null, q = at && planeById(at.id), w = q ? aaWhy(t, q, at.fp) : aaDown(t) ? [aaDown(t)] : [];
      h += '<p class="note">' + dotHtml({ side: t.side }) + "<b>" + esc(t.name) + "</b> " + num(A.mm) + " mm, facing " + HEADINGS[A.f || 0] + (A.tT === state.turn ? ": fired this turn" : ' at <select class="ref" data-aat="' + t.id + '">' + selOpt("", "—", at ? at.id : "") + Q.map(x => selOpt(x.id, callsign(x) + (aaWhy(t, x, 0).length ? " ✕" : ", range " + gRange(x, t).r), at ? at.id : "")).join("") + "</select>" + (q && aimNow(q) ? ' <select class="ref" data-aafp="' + t.id + '" title="24.1: reaction to a strafe or a release during the move, at this FP">' + selOpt("", "Combat Phase", String(at.fp || "")) + aimNow(q).pts.slice(0, -1).map((x, i) => selOpt(i + 1, "reaction at FP " + (i + 1), String(at.fp || ""))).join("") + "</select>" : "")) + (w.length ? ' <span class="warn">' + esc(w.join("; ")) + "</span>" : "") + "</p>";
    });
    if (aaGroups().length) h += '<div class="actions"><button type="button" class="ref" data-gb="aa">Fire the light and medium guns (%)</button></div>';
    hv.forEach(t => { const A = t.aaa, o = (state.fo || []).find(x => x.id === A.fo); h += '<p class="note">' + dotHtml({ side: t.side }) + "<b>" + esc(t.name) + "</b> " + num(A.mm) + " mm, " + (A.n || 1) + " gun" + (A.n > 1 ? "s" : "") + ", facing " + HEADINGS[A.f || 0] + ": " + (o ? "fire order " + o.id + (foWhy(t).length ? ", " + esc(foWhy(t).join(", ")) : ", ready") + (A.tT !== state.turn ? b("cease|" + t.id, "Cease fire") : "") : (aaDown(t) || (A.ce === state.turn ? "ceased fire this turn" : "free")) + (A.ce === state.turn || aaDown(t) ? "" : (state.fo || []).filter(x => x.side === t.side).map(x => b("join|" + t.id + "|" + x.id, "Join fire order " + x.id)).join("") + ((state.fo || []).filter(x => x.side === t.side).length < foMax(t.side) ? b("new|" + t.id, "New fire order") : ""))) + "</p>"; });
    (state.fo || []).filter(o => foGuns(o).length).forEach(o => { const v = aO.hex[o.id] !== undefined ? aO.hex[o.id] : o.c === null ? "" : hexName(o.c, o.r), al = aO.alt[o.id] !== undefined ? aO.alt[o.id] : o.alt || ""; h += '<p class="note"><b>Fire order ' + o.id + "</b>" + (o.act ? ", barrage at " + hexName(o.c, o.r) + ", " + altName(o.alt) : ", not yet firing") + (o.last === state.turn ? ": fired this turn" : ' : hex <input class="mini ref" data-foh="' + o.id + '" value="' + esc(v) + '" aria-label="Barrage hex"> at <input type="number" step="500" min="500" class="short ref" style="width:80px" data-foa="' + o.id + '" value="' + al + '" aria-label="Barrage altitude in ft"> ft <label><input type="checkbox" data-foc="' + o.id + '"' + (o.conc ? " checked" : "") + '> concentrated</label> <label><input type="checkbox" data-fop="' + o.id + '"' + (o.prox ? " checked" : "") + "> proximity fuses</label>" + b("fire|" + o.id, "Fire the barrage (%)")) + "</p>"; });
    $("cbAa").innerHTML = h || note("No gun left.");
  }
  $("cbGr").addEventListener("change", e => { const k = e.target.dataset.g; if (!k) return; const o = gOf(selected); o[k] = e.target.type === "checkbox" ? e.target.checked : e.target.type === "number" ? Math.max(1, Math.round(+e.target.value || 1)) : e.target.value; if (k === "k") { o.n = 0; o.fp = ""; } refresh(); });
  $("cbAa").addEventListener("change", e => {
    const d = e.target.dataset, t = tgts().find(x => String(x.id) === (d.aat || d.aafp)); if (t) { if (d.aat) t.aaa.at = e.target.value ? { turn: state.turn, id: e.target.value, fp: 0 } : null; else if (t.aaa.at) t.aaa.at.fp = +e.target.value || 0; }
    const id = d.foc || d.fop, o = id && (state.fo || []).find(x => String(x.id) === id); if (o) o[d.foc ? "conc" : "prox"] = e.target.checked; if (d.foh) aO.hex[d.foh] = e.target.value; if (d.foa) aO.alt[d.foa] = e.target.value; refresh();
  });
  function gClick(e) {
    const t = e.target.closest("[data-gb]"); if (!t) return; const [k, x, y] = t.dataset.gb.split("|"), p = selected; let s = ""; const u = tgts().find(z => String(z.id) === x);
    if (k === "go") { const r = gGo(p, gOf(p)); s = r ? r.text : ""; } else if (k === "dec") p.gd = { turn: state.turn, o: Object.assign({}, gOf(p)) }; else if (k === "undec") p.gd = null;
    else if (k === "aimr" || k === "boom") { const b = state.gb.find(z => String(z.id) === x); if (k === "boom") s = explodeBombs(b); else { const L = aimRoll(b); b.seen = true; gNote("aim:" + b.id, L); s = L.join("\n"); } }
    else if (k === "bz") s = bzFire(); else if (k === "aa") s = aaGroups().map(aaShoot).join("\n\n"); else if (k === "new") foNew(u.side, [x]); else if (k === "join") { u.aaa.fo = +y; u.aaa.eT = state.turn; } else if (k === "cease") { u.aaa.fo = 0; u.aaa.ce = state.turn; state.fo = state.fo.filter(foGunsAny); }
    else if (k === "fire") { const o = state.fo.find(z => String(z.id) === x), hx = aO.hex[x] !== undefined ? aO.hex[x] : o.c === null ? "" : hexName(o.c, o.r), h = parseHex(hx), alt = Math.round(+(aO.alt[x] !== undefined ? aO.alt[x] : o.alt) || 0); s = h.err ? "Fire order " + x + ": " + h.err + "." : foFire(o, { c: h.c, r: h.r, alt, hex2: null }, { conc: o.conc, prox: o.prox }); if (o.last === state.turn) { delete aO.hex[x]; delete aO.alt[x]; } }
    refresh(); if (s) $("cbResult").textContent = s;
  }
  const foGunsAny = o => foGuns(o).length > 0; $("cbGr").addEventListener("click", gClick); $("cbAa").addEventListener("click", gClick);
  //  attaques déclarées par les joueurs : résolues par l'arbitre, après les largages (8.3)
  const declaredGround = () => state.planes.filter(p => p.gd && p.gd.turn === state.turn && !p.status);
  function resolveGround(msgs) { declaredGround().forEach(p => { const o = p.gd.o, S = gCalc(p, o), r = S.errs.length ? null : gGo(p, o); p.gd = null; msgs.push(callsign(p) + ": " + (r ? { strafe: "strafes ", rkt: "fires rockets at ", bomb: "drops bombs on " }[S.k] + S.t.name : "no ground attack (" + S.errs[0] + ")")); }); }
  const groundDue = () => (state.gb || []).filter(b => state.turn >= b.at).length + (bzDue().length ? 1 : 0);

  // ---- onglets Scenario (cibles) et Aircraft (bombes) ----
  let gEd = 0; const gV = id => $(id).value;
  $("scTgSide").innerHTML = Object.keys(SIDES).map(s => selOpt(s, SIDES[s].name, "")).join(""); $("scTgTer").innerHTML = Object.keys(GTER).map(k => selOpt(k, GTER[k][0], "open")).join(""); $("scTgKind").innerHTML = Object.keys(GKIND).map(k => selOpt(k, GKIND[k], "")).join("");
  let tgNorth = null; $("scTgRad").innerHTML = Object.keys(RADAR).map(k => selOpt(k, RADAR[k], "")).join(""); $("sBgKind").innerHTML = Object.keys(BKIND).map(k => selOpt(k, BKIND[k], "he")).join(""); $("sBgSight").innerHTML = Object.keys(BSIGHT).map(k => selOpt(k, BSIGHT[k], "")).join("");
  $("scTgAdd").addEventListener("click", () => {
    const h = parseHex(gV("scTgHex")), L = tgts(), old = L.find(t => t.id === gEd), mm = +gV("scTgMm") || 0, fp = gV("scTgFp").trim(); let m = h.err ? "Target: " + h.err + "." : !(+gV("scTgDef") > 0) || !(+gV("scTgCap") > 0) ? "Enter the defense strength and the hit capacity (on the counter, scenario booklet)." : "";
    const A = mm ? Object.assign({}, old && old.aaa, { mm, n: Math.max(1, Math.round(+gV("scTgGuns") || 1)), fp, radar: gV("scTgRad"), rof: gV("scTgRof").trim() }) : null; if (A && !aaFp({ aaa: A }).length) m = m || "Firepower by range: write 0-5:12, 6-10:8 (a heavy gun: 10-60:24)."; if (A && !(old && old.aaa)) A.f = +gV("scTgHead"); else if (A && old.head !== +gV("scTgHead")) A.f = +gV("scTgHead");
    if (!m) { const t = Object.assign({ hits: 0, dis: 0, st: "" }, old, { id: old ? old.id : 1 + Math.max(0, ...L.map(x => x.id)), name: gV("scTgName").trim() || "Target " + (L.length + 1), side: gV("scTgSide"), c: h.c, r: h.r, def: +gV("scTgDef"), cap: +gV("scTgCap"), hard: $("scTgHard").checked, kind: gV("scTgKind"), ter: gV("scTgTer"), ent: +gV("scTgEnt"), head: +gV("scTgHead"), aaa: A }); if (A && old && (old.c !== t.c || old.r !== t.r)) A.mv = state.turn;
      state.scen.tg = old ? L.map(x => x === old ? t : x) : L.concat(t); gEd = 0; m = t.name + (old ? " changed." : " added."); $("scTgName").value = ""; $("scTgHex").value = ""; } refresh(); $("scTgMsg").textContent = m;
  });
  $("scTgTxt").addEventListener("click", e => {
    const d = e.target.dataset, t = tgts().find(x => String(x.id) === (d.tgdel || d.tged || d.tgfix)); if (!t) return;
    if (d.tgdel) { state.scen.tg = tgts().filter(x => x !== t); if (gEd === t.id) gEd = 0; } else if (d.tgfix) { t.hits = 0; t.dis = 0; t.st = ""; if (t.aaa) t.aaa.sup = 0; }
    else { gEd = t.id; const set = (i, v) => { $(i).value = v; }, A = t.aaa || {}; set("scTgName", t.name); set("scTgHex", hexName(t.c, t.r)); set("scTgSide", t.side); set("scTgDef", t.def); set("scTgCap", t.cap); $("scTgHard").checked = !!t.hard; set("scTgKind", t.kind || ""); set("scTgTer", t.ter); set("scTgEnt", String(t.ent || 1)); set("scTgHead", String(t.head || 0)); set("scTgMm", A.mm || ""); set("scTgGuns", A.n || ""); set("scTgFp", A.fp || ""); set("scTgRad", A.radar || ""); set("scTgRof", A.rof || ""); }
    refresh();
  });
  const bgSet = (k, f) => (t, p) => { p.bg = Object.assign(bgOf(p), { [k]: f(t.value) }); };
  onCh("sBgHard", bgSet("hard", v => Math.max(0, +v || 0))); onCh("sBgLb", bgSet("lb", v => Math.max(0, Math.round(+v || 0)))); onCh("sBgKind", bgSet("kind", v => v)); onCh("sBgSight", bgSet("sight", v => v)); onCh("sBgFz", (t, p) => { const [f, d] = t.value.split(":"); p.bg = Object.assign(bgOf(p), { fz: f, dt: +d || 1 }); });
  const tgGroup = new THREE.Group(); world.add(tgGroup); let tgKey = "";
  function renderGroundSet() {
    if (tgNorth !== state.scen.north) { tgNorth = state.scen.north; $("scTgHead").innerHTML = HEADINGS.map((n, i) => isSideDir(scr(i)) ? selOpt(i, "facing " + n, "") : "").join(""); }
    const p = selected, B = bgOf(p), act = document.activeElement, set = (i, v) => { if (act !== $(i)) $(i).value = v; }; set("sBgHard", B.hard || ""); set("sBgLb", B.lb || ""); $("sBgKind").value = B.kind; $("sBgSight").value = B.sight; $("sBgFz").value = B.fz === "del" ? "del:" + (B.dt || 1) : B.fz;
    $("scTgAdd").textContent = gEd ? "Change it" : "Add"; $("scTgTxt").innerHTML = tgts().map(t => dotHtml({ side: t.side }) + esc(gName(t)) + " " + (gHard(t) ? "<u>" + num(gDef(t)) + "</u>" : num(gDef(t))) + " / " + num(t.cap) + ", " + gStatus(t) + ' <button type="button" class="mini" data-tged="' + t.id + '">Edit</button> ' + (t.hits || t.dis ? '<button type="button" class="mini" data-tgfix="' + t.id + '">Repair</button> ' : "") + '<button type="button" class="mini" data-tgdel="' + t.id + '">Remove</button>').join("<br>"); drawGround();
  }
  function drawGround() {
    const base = state.scen.base, T = tgts(), GB = state.gb || [], Z = state.bz || [], F = (state.fo || []).filter(o => o.act), P = state.scen.pall || [], key = JSON.stringify([base, state.scen.north, T.map(t => [t.id, t.c, t.r, t.side, t.st, t.name, t.aaa && t.aaa.f]), GB, Z, F, P, state.turn]); if (key === tgKey) return; tgKey = key;
    tgGroup.children.forEach(s => { if (s.material && s.material.map) s.material.map.dispose(); }); clearGroup(tgGroup); const y = a => Math.max(0.02, (a - base) * ftUnit), put = (g, col, op, x, yy, z) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op, depthWrite: op === 1 })); m.position.set(x, yy, z); tgGroup.add(m); return m; }, seen = {};
    T.forEach(t => { const k = t.c + "," + t.r, i = seen[k] = (seen[k] || 0) + 1, o = hexCenter(t.c, t.r), x = o.x + (i > 1 ? 0.35 * Math.cos(2 * i) : 0), z = o.z + (i > 1 ? 0.35 * Math.sin(2 * i) : 0), g = y(gAlt(t)), col = t.st === "dead" ? 0x3a3a3a : t.side === Object.keys(SIDES)[0] ? 0x2d5fae : 0xb8402e;
      put(t.aaa ? new THREE.ConeGeometry(0.2, 0.36, 4) : new THREE.BoxGeometry(0.42, 0.24, 0.42), col, 1, x, g + 0.15, z); if (t.aaa && t.st !== "dead") { const v = mapVec(scr(t.aaa.f || 0)); tgGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, g + 0.2, z), new THREE.Vector3(x + 0.8 * v.x, g + 0.2, z + 0.8 * v.z)]), new THREE.LineBasicMaterial({ color: col }))); }
      const s = textSprite(t.name, { scale: 2 }); s.position.set(x, g + 0.55 + 0.35 * (i - 1), z); tgGroup.add(s); });
    GB.forEach(b => { let q = { c: b.c, r: b.r, hex2: b.hex2 }; const k = Math.max(0, Math.min(b.dist, (state.turn - b.t) * b.hf)); for (let i = 0; i < k && q; i++) q = stepFrom(q, scr(b.head)); const o = q && posPoint(q); if (o) put(new THREE.SphereGeometry(0.12, 10, 8), 0x222222, 1, o.x, y(b.alt * (1 - Math.min(0.9, (state.turn - b.t) / (b.tof + 1)))), o.z); });
    Z.forEach(z => { const o = hexCenter(z.c, z.r), hh = Math.max(0.1, y(bzTop(z)) - y(groundAt({ c: z.c, r: z.r, hex2: null }))); put(new THREE.CylinderGeometry(0.9 + SQ3 * z.rad, 0.9 + SQ3 * z.rad, hh, 24), 0xd9822b, 0.3, o.x, y(bzTop(z)) - hh / 2, o.z); });
    P.forEach(h => { const o = hexCenter(h.c, h.r); put(new THREE.CylinderGeometry(0.7, 0.4, 1.2, 12), 0x555555, 0.35, o.x, y(groundAt({ c: h.c, r: h.r, hex2: null })) + 0.6, o.z); });
    F.forEach(f => { const o = hexCenter(f.c, f.r); put(new THREE.CylinderGeometry(0.9 + SQ3 * (f.z || 0), 0.9 + SQ3 * (f.z || 0), 1000 * ftUnit, 24), 0x444444, f.last === state.turn ? 0.3 : 0.12, o.x, y(f.alt), o.z); });
  }
