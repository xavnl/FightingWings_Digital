
  // ==== Charges et soutes (12.0), avions à réaction et Me 163 (4.3.1, 17.3), bombes air-air (20.7), relief (16.1), ballons (16.4) — lot 37 ====

  // ---- réservoirs largables (12.0) : p.tanks { n: à bord, st: coincés (à réessayer), pm: coincés pour de bon } ----
  const tanksN = p => (p.tanks && +p.tanks.n) || 0, tanksFree = p => tanksN(p) - ((p.tanks || {}).pm || 0);
  const tankTxt = p => { const n = tanksN(p), t = p.tanks || {}; return n ? n + " drop tank" + (n > 1 ? "s" : "") + (t.st || t.pm ? " (" + [t.st ? t.st + " stuck" : "", t.pm ? t.pm + " stuck for good" : ""].filter(Boolean).join(", ") + ")" : "") : ""; };
  const loadTxt = p => [storesTxt(p), tankTxt(p)].filter(Boolean).join(" + ");
  const dropsTanks = p => p.jettWhat !== "stores" && tanksFree(p) > 0, dropsStores = p => p.jettWhat !== "tanks" && !!storesTxt(p);
  //  D10 par réservoir, +1 au-dessus de la vitesse maxi listée en palier : ≥ 10 coincé ; déjà coincé : ≥ 7 pour de bon, sinon il tombe
  function dropTanks(p, L) {
    const t = Object.assign({ n: 0, st: 0, pm: 0 }, p.tanks), mx = adcOf(p) ? maxRaw(p, bandOf(p.alt), "mil") : null, m = mx !== null && p.speed > mx ? 1 : 0, N = { n: t.pm, st: 0, pm: t.pm };
    for (let i = 0; i < t.n - t.pm; i++) {
      const old = i < t.st, d = dieRoll(10, "drop tank " + (old ? "still stuck, ≥ 7 for good" : "stuck, ≥ 10") + " (12.0)", p), r = d + m, bad = r >= (old ? 7 : 10);
      if (bad) { N.n++; N[old ? "pm" : "st"]++; }
      L.push("  " + (old ? "stuck tank" : "drop tank") + ": D10 " + d + (m ? " + 1 (above max level speed)" : "") + " = " + r + (bad ? (old ? " ≥ 7: stuck for good" : " ≥ 10: stuck, may be tried again on a later turn") : ": drops"));
    }
    p.tanks = N.n ? N : null;
  }

  // ---- soute à bombes (12.0) : p.bay "" (charges externes) | "doors" | "snap" ; p.bayS "open" ; p.bayT tour où l'ouverture a été déclarée ----
  const bayTarget = p => p.mv && p.mv.bay !== undefined ? p.mv.bay : p.bayS || "";
  const bayReady = p => p.bay !== "doors" || (p.bayS === "open" && (p.bayT || 0) < state.turn);
  const bayWhy = p => p.bomb && !bayReady(p) ? (p.bayS === "open" ? "the bomb bay doors are still opening: next turn (12.0)" : "bomb bay doors closed: open them first, in Maneuver (12.0)") : "";
  const bayDecel = p => p.bay === "doors" && (p.bayS === "open" || bayTarget(p) === "open") ? 1 : 0;

  // ---- réacteurs (4.3.1) et Me 163 (17.3) ----
  const isRkt = a => !!a && (/komet|\bme[ .-]*163/i.test(a.name || "") || /\brocket\s+(engine|motor)/i.test(a.engine || ""));
  const isJet = a => !!a && !isRkt(a) && /turbo-?\s?jet|\bjets?\b/i.test((a.engine || "") + " " + (a.enginePower || ""));
  const noProp = a => isJet(a) || isRkt(a) || isGlider(a), PW = ["idle", "cruise", "mil", "emer"], PWN = { idle: "idle", cruise: "cruise", mil: "military", emer: "emergency" };
  const lastSet = p => p.mvT && p.mvT.turn === state.turn - 1 && PW.includes(p.mvT.setting) ? p.mvT.setting : "";
  function startPower(p) { const v = surpPower(p); return v === "max" && adcOf(p) && isJet(adcOf(p)) && lastSet(p) === "idle" ? String(fvt(powerMax(p, bandOf(p.alt), p.speed) || 0, 1)) : v; }
  //  Komet : 8 minutes de carburant (p.rk.min), une par 100 points d'accel ou moins ; G négatifs : idle pendant 30 tours
  const rkLeft = p => { const k = p.rk || {}; return Math.max(0, (k.min === undefined ? 8 : k.min) - Math.ceil((k.acc || 0) / 100 - 1e-9)); };
  const rkFull = p => ((p.rk || {}).acc || 0) < 100 * ((p.rk || {}).min === undefined ? 8 : p.rk.min);
  const rkOut = p => !isRkt(adcOf(p)) ? "" : (p.rk || {}).cut >= state.turn ? "engine cut out by negative-G: idle until turn " + p.rk.cut : !rkFull(p) ? "out of rocket fuel" : "";

  // ---- limites vérifiées en fin de simulate() ----
  function loadLimits(p, R, mv, err) {
    const a = adcOf(p); if (!a) return;
    if (R.stall || R.spin || R.comp || R.recovered || mv.rndPlan) return;
    const prev = lastSet(p);
    if (isJet(a) && prev && !powerLock(p) && !dmgOf(p).allOut && !parseCarry(p.mcarry).idle && Math.abs(PW.indexOf(R.setting) - PW.indexOf(prev)) > 1) err("jet engine: power changes one setting per turn, last turn " + PWN[prev] + " (4.3.1)");
    if (p.bay && p.bomb && !/^F|D/.test(a.cls || "F")) {
      if (R.trans && R.trans.e.ng) err("bombs in the bay: no negative-G transition (12.0)");
      if (!isInv(p.bank) && (R.track || []).some(q => isInv(q.b))) err("bombs in the bay: no inverted bank (12.0)");
    }
  }

  // ---- relief (16.1) : scen.ground (ft) et collines scen.hills [{ c, r, a }] ; toucher le sol = écrasé ----
  const groundAt = q => { const H = state.scen.hills || [], on = x => x ? H.filter(h => h.c === x.c && h.r === x.r).map(h => h.a) : []; return Math.max(state.scen.ground || 0, ...on(q), ...on(q.hex2)); };
  const hitGround = T => (T || []).slice(1).find(q => q.alt <= groundAt(q)) || null;

  // ---- ballons de barrage (16.4) : scen.bal [{ id, c, r, alt, hits, st: "up" | "fall" | "free", t, cut }] ----
  const balAlt = (b, t) => { const n = Math.max(0, (t === undefined ? state.turn : t) - (b.t || 0)); return b.st === "fall" ? Math.max(0, b.alt - 500 * n) : b.st === "free" ? b.alt + 100 * n : b.alt; };
  const balCut = b => b.st === "free" ? b.cut + 100 * Math.max(0, state.turn - b.t) : 0, balName = b => "Balloon " + b.id + " (" + hexName(b.c, b.r) + ")";
  const setBal = (b, o) => { state.scen.bal = o ? state.scen.bal.map(x => x.id === b.id ? Object.assign({}, x, o) : x) : state.scen.bal.filter(x => x.id !== b.id); };
  const inBal = (q, b) => (q.c === b.c && q.r === b.r) || !!(q.hex2 && q.hex2.c === b.c && q.hex2.r === b.r);
  function cableHit(p, b, alt, L) {
    const d5 = p.cutter, n = dieRoll(10, "balloon cable: damage" + (d5 ? ", D5" : "") + " (16.4)", p), h = d5 ? Math.ceil(n / 2) : n, R = Array.from({ length: d5 ? 1 : 3 }, () => dieRoll(10, "balloon cable: decel (16.4)", p)), dec = R.reduce((t, v) => t + v, 0);
    if (p.undo) {                                                        // annulable : dégâts et ballon rendus par Undo
      const u = JSON.parse(p.undo); ["hits", "hitsLog", "engHits", "crew", "wia", "gunsOut", "boom", "bomb"].forEach(k => { if (u[k] === undefined) u[k] = p[k] === undefined ? null : p[k]; }); if (!u.balU) u.balU = state.scen.bal; p.undo = JSON.stringify(u);
    }
    p.hits = (p.hits || 0) + h; p.hitsLog = (p.hitsLog || []).concat({ turn: state.turn, n: h, by: "cable" }); p.acc = (p.acc || 0) - dec;
    L.push("  " + h + " hit" + (h > 1 ? "s" : "") + ", decel " + R.join("+") + " = " + dec + " (counted in the carry)");
    if (d5 !== "ext") critEffect(p, h % 2 ? "Wings" : "Engine", { sh: null, range: 9 }, L, 0);
    const ta = adcOf(p); if (!p.status && ta && p.hits > ta.dmg[1]) shotDown(p, null, p.hits + " hits > " + ta.dmg[1] + ", balloon cable", L);
    if (d5) { setBal(b, { st: "free", alt: balAlt(b), t: state.turn, cut: alt }); L.push("  the cable is cut at " + altName(alt) + ": the balloon drifts up with the rest of it"); }
    else { setBal(b, null); L.push("  the balloon is destroyed"); if (!p.status) { p.cable = state.turn; L.push("  cables caught on the aircraft: rolled at the end of the turn"); } }
  }
  //  fin du mouvement : soute, carburant du Komet, câbles rencontrés ; renvoie le texte pour le Log
  function moveEnd(p, R, mv) {
    const L = [], a = adcOf(p); aimNote(p, R);                              // visée des attaques au sol (05rg)
    if (p.bay === "doors") { const o = mv && mv.bay !== undefined ? mv.bay : p.bayS || ""; if (o !== (p.bayS || "")) { p.bayS = o; p.bayT = state.turn; L.push("Bomb bay doors " + (o ? "opening" : "closing") + " (12.0)"); } }
    if (isRkt(a)) {
      const was = rkLeft(p), k = p.rk = Object.assign({ min: 8, acc: 0 }, p.rk); k.acc += (R.acc || []).filter(x => x.k === "p").reduce((t, x) => t + x.v, 0);
      if (R.ng && !(k.cut >= state.turn)) { k.cut = state.turn + 30; L.push("Negative-G: the rocket engine cuts out, idle until turn " + k.cut + " (17.3)"); }
      if (rkLeft(p) !== was || !rkFull(p)) L.push("Rocket fuel: " + (rkFull(p) ? rkLeft(p) + " min left" : "exhausted, idle from now on") + " (17.3)");
    }
    const T = R.track || [];
    if (!p.status) (state.scen.bal || []).slice().forEach(b => {
      for (let i = 1; i < T.length && !p.status; i++) {
        const q = T[i], top = balAlt(b); if (!inBal(q, b) || inBal(T[i - 1], b) || top <= 0 || q.alt > top || q.alt < balCut(b)) continue;
        const n = p.cutter && mv && mv.cutTry ? 9 : 5, d = dieRoll(10, "balloon cables, collision on ≤ " + n + " (16.4)", p);
        L.push(balName(b) + " at " + altName(top) + ": cables, D10 " + d + (d <= n ? " ≤ " : " > ") + n + (d <= n ? ", collision" : ", missed") + " (16.4)"); if (d <= n) { cableHit(p, b, q.alt, L); break; }
      }
    });
    return L.join("\n");
  }
  //  fin de tour : avion pris dans les câbles ; ballons tombés au sol
  function loadTurn(L) {
    alive().filter(p => p.cable === state.turn).forEach(p => {
      const d = dieRoll(10, "balloon cables slip off on ≥ 8 (16.4)", p); p.cable = 0;
      if (d >= 8) { const R = [1, 2, 3].map(() => dieRoll(10, "balloon cables slip off: decel (16.4)", p)), n = R.reduce((t, v) => t + v, 0); p.acc = (p.acc || 0) - n; L.push(callsign(p) + ": D10 " + d + ", the balloon cables slip off, decel " + R.join("+") + " = " + n + " (16.4)"); }
      else { const T = []; shotDown(p, null, "tangled in balloon cables, out of control", T); L.push(callsign(p) + ": D10 " + d + " ≤ 7, entangled for good (16.4)", ...T); }
    });
    state.scen.bal = (state.scen.bal || []).filter(b => b.st !== "fall" || balAlt(b, state.turn + 1) > 0);
  }
  //  tir aux armes fixes sur un ballon : défense 6, plus de 20 hits pour le détruire, en feu si D10 ≤ hits du tir ; pas de déflexion (il est immobile)
  function balShot(sh, b) {
    const a = adcOf(sh), mvt = thisMove(sh), S = { errs: [], mods: [], sh }, M = (v, t) => { if (v) S.mods.push({ v, t }); }, long = sh.pq === "Recruit"; if (!a || !mvt || b.st === "fall") return null;
    if (sh.status || firedFixed(sh) || brkOn(sh) || surprised(sh) === "night" || mvt.et || mvt.ooc || (initOf().fixed || {})[sh.id] || activePilot(sh) === undefined || pilotOutNow(sh) || leavingNow(sh) || parseCarry(sh.mcarry).dis || parseCarry(sh.mcarry).hh || (long && sh.wia)) return null;
    const t = { c: b.c, r: b.r, hex2: null }, h = rangeHex(sh, t), dAlt = balAlt(b) - sh.alt, v = vertRange(dAlt); S.range = Math.max(h, v) + Math.floor(Math.min(h, v) / 2);
    if (!inHArc(sh, sh.head, mvt.ng ? "" : mvt.fof, t) || !inVArc(sh.pitch, h, dAlt)) return null;
    S.use = a.guns.filter(g => !isDefGun(g) && !isOblique(g) && !gunOut(sh, g) && ammoLeft(sh, g) >= (long ? 2 : 0.5) && ((a.gunAF[g.id] || [])[S.range] || 0) > 0);
    S.af = S.use.reduce((n, g) => n + a.gunAF[g.id][S.range], 0); if (!S.af) return null; S.odds = oddsOf(S.af, 6); if (!S.odds) return null;
    universalMods(sh, M); M(wiaMod(sh), "pilot wounded"); const r = rateUsed(sh), si = sightOf(sh); M(gMod(sh, r), r >= 1 ? RATES[r] + " rate" : ""); M(si === "none" ? 40 : si === "ring" ? 20 : 0, si + " gunsight");
    wingHarmony(a, S.use, S.range, M); if (S.odds.under) M(5 * S.odds.under, "odds under 1-6"); S.mod = modsSumC(S.mods); S.long = long; return S;
  }
  function fireBalloon(sh, b) {
    const S = balShot(sh, b); if (!S) return; const R = rollLH(sh, "gun attack % vs a balloon"), fin = R.base + S.mod, n = hitsAt(fin, S.odds.col), L = [callsign(sh) + " firing at " + balName(b) + " at " + altName(balAlt(b)) + ", range " + S.range + " (16.4)"];
    L.push("Attack: " + num(S.af) + ":6 = " + ODDS_COLS[S.odds.col] + ". Mods: " + modsTxt(S), "Roll: " + R.txt + " → base LH " + R.base + ", final " + fin + " → " + (n ? n + " hit" + (n > 1 ? "s" : "") : "miss"));
    sh.ammo = Object.assign({}, sh.ammo); S.use.forEach(g => { sh.ammo[g.id] = Math.max(0, ammoLeft(sh, g) - (S.long ? 2 : 1)); });
    if (R.r !== 100 && R.r >= (S.long ? 85 : 98)) { const g = S.use[S.use.length > 1 ? dieRoll(S.use.length, "gun jam: which group", sh) - 1 : 0]; sh.gunsOut = (sh.gunsOut || []).concat(g.id); sh.jamDef = Object.assign({}, sh.jamDef, { [g.id]: state.turn }); L.push("Gun jam: " + g.id + " (10.1)"); }
    if (n) {
      const hits = (b.hits || 0) + n, d = dieRoll(10, "balloon on fire if ≤ " + n + " hits (16.4)", sh), dead = d <= n || hits > 20; setBal(b, dead ? { hits, st: "fall", alt: balAlt(b), t: state.turn } : { hits });
      L.push("D10 " + d + (d <= n ? " ≤ " + n + ": bursts into flames, destroyed" : ": no fire") + "; " + hits + " / 20 hits" + (hits > 20 && d > n ? ", destroyed" : "") + (dead ? ". It falls 500 ft per turn with its cables" : ""));
    }
    logShot(sh, { turn: state.turn, sh: sh.id, tg: "", text: L.join("\n"), range: Math.max(1, S.range), tail: false, ts: false, chute: true });
  }

  // ---- bombes air-air à retard (20.7) : p.fuse 2 ou 3 tours ; state.aab [{ id, by, n, soft, c, r, hex2, head, alt, spd, fuse, t }] ----
  const bombN = p => { const m = /^\s*(\d+)\s*[x×*]/i.exec(p.bomb || ""); return m ? Math.max(1, +m[1]) : 1; };
  function aabWhy(p) {
    const w = jettWhy(p).filter(x => !/permanently/.test(x)); if (!p.bomb) w.push("no bomb"); const b = bayWhy(p); if (b && !w.includes(b)) w.push(b);
    if (!thisMove(p)) w.push("after its move"); if (p.pitch || p.bank) w.push("must end in level flight, wings level"); return w;
  }
  const aabTargets = p => alive().filter(q => q !== p && posName(q) === posName(p) && q.head === p.head && q.alt < p.alt);
  function aabRelease(p, q) {
    const n = bombN(p), name = p.bomb, x = { id: 1 + Math.max(0, ...(state.aab || []).map(b => b.id)), by: p.id, n, soft: Math.round((+p.bombSoft || 0) / n), c: p.c, r: p.r, hex2: p.hex2, head: p.head, alt: p.alt, spd: Math.floor(p.speed), fuse: p.fuse, t: state.turn + p.fuse };
    state.aab = (state.aab || []).concat(x); p.bomb = ""; p.bombSoft = 0; const L = [callsign(p) + " releases " + name + " over " + callsign(q) + ", " + p.fuse + " turn fuse: explodes in the Combat Phase of turn " + x.t + " (20.7)"]; unloaded(p, L);
    logShot(p, { turn: state.turn, sh: p.id, tg: "", text: L.join("\n"), jett: true });
  }
  function aabPoint(b) {                                                  // avance de sa vitesse à chaque tour ; tombe de 1 000 ft (2 tours) ou 2 200 ft (3 tours)
    let q = { c: b.c, r: b.r, hex2: b.hex2 }; for (let i = 0; i < b.spd * b.fuse && q; i++) q = stepFrom(q, scr(b.head)); return q && Object.assign({}, q, { alt: b.alt - (b.fuse === 3 ? 2200 : 1000) });
  }
  function aabBurst(b) {
    const P = aabPoint(b), sh = planeById(b.by), L = []; state.aab = state.aab.filter(x => x !== b);
    if (!P) L.push("The air-to-air bomb" + (b.n > 1 ? "s leave" : " leaves") + " the map (20.7)");
    else for (let i = 0; i < b.n; i++) {
      const [x, y] = ["bomber", "target"].map(w => Math.ceil(dieRoll(10, "air-to-air bomb, " + w + " side's D5 (20.7)", sh) / 2)), alt = P.alt + 100 * (x - y), q0 = Object.assign({}, P, { alt, crits: [] });
      L.push("Air-to-air bomb " + (b.n > 1 ? i + 1 + " " : "") + "explodes at " + posName(P) + ", " + altName(alt) + " (D5 " + x + " − " + y + ") (20.7)"); if (alt <= groundAt(P)) { L.push("  on the ground: no effect on aircraft"); continue; }
      const T = alive().filter(q => adcOf(q) && totalRange(q0, q) <= 2); if (!T.length) L.push("  no aircraft within range 2");
      T.forEach(q => { const h = rangeHex(q0, q), dz = Math.round(Math.abs(q.alt - alt) / 100), m = 20 * (dz + 3 * h) - b.soft, R = rollLH(q, "air-to-air bomb: attack on " + callsign(q)), fin = R.base + m, hits = hitsAt(fin, 3);
        L.push("  " + callsign(q) + ", " + h + " hex" + (h > 1 ? "es" : "") + " and " + 100 * dz + " ft away: 1-1, roll " + R.txt + " → LH " + R.base + (m < 0 ? " − " : " + ") + Math.abs(m) + " = " + fin + " → " + (hits ? hits + " hit" + (hits > 1 ? "s" : "") : "no damage")); if (hits) applyHits(q, sh && sh.side !== q.side ? sh : null, hits, [{ crit: 2 }], { sh: null, range: 9 }, L); });
    }
    if (sh) logShot(sh, { turn: state.turn, sh: sh.id, tg: "", text: L.join("\n"), jett: true, aab: true }); return L.join("\n");
  }
  //  plus rien à bord : plus chargé ; s'il reste quelque chose, la page ne connaît pas les points de charge : au joueur de régler
  function unloaded(p, L) {
    if (!p.load) return; if (!loadTxt(p)) { L.push(callsign(p) + " is no longer " + p.load + ": normal speeds and power from next turn"); p.load = ""; }
    else L.push(callsign(p) + " still carries " + loadTxt(p) + ": it stays " + p.load + " (change it in the Aircraft tab if the load left is light enough)");
  }

  // ---- réglages : Maneuver, Combat › Bombs and balloons, Aircraft, Scenario ----
  function loadExtra(p) {
    if (p.status || p.moved === state.turn || !adcOf(p)) return []; const ex = [], mv = planOf(p), a = adcOf(p);
    if (p.bay === "doors") ex.push('<label title="12.0: opening or closing takes the whole turn; 1 decel on every turn the doors open, are open or close">Bomb bay doors <select data-x="bay">' + selOpt("", p.bayS ? "close" : "closed", bayTarget(p)) + selOpt("open", p.bayS ? "open" : "open (1 decel)", bayTarget(p)) + "</select></label>");
    if (p.cutter && (state.scen.bal || []).length) ex.push('<label title="16.4: collision on D10 ≤ 9 instead of ≤ 5">Balloon cables <select data-x="cutTry">' + selOpt("", "avoid", mv.cutTry ? "1" : "") + selOpt("1", "try to hit them", mv.cutTry ? "1" : "") + "</select></label>");
    if (isRkt(a)) ex.push('<span title="17.3: one minute per 100 points of accel or less">Rocket fuel: ' + rkLeft(p) + " min" + (rkOut(p) ? ", <b>" + rkOut(p) + "</b>" : "") + "</span>");
    if (p.gnd) ex.push(gndChoices(p)); else ex.push(...landExtra(p));   // sol (16.3, 05re)
    return ex;
  }
  function renderLoads() {
    const out = [], b = (k, t) => ' <button type="button" class="mini" data-ld="' + k + '">' + t + "</button>", p = selected, note = t => '<p class="note">' + t + "</p>";
    if (p.fuse && p.bomb && !p.status) { const w = aabWhy(p), T = aabTargets(p); out.push(note(esc(callsign(p)) + ", " + esc(p.bomb) + ", " + p.fuse + " turn fuse: " + (w.length ? esc(w.join("; ")) : T.length ? T.map(q => b("rel|" + p.id + "|" + q.id, "Release over " + esc(callsign(q)))).join("") : "no aircraft below in the same hex with the same facing"))); }
    (state.aab || []).forEach(x => { const q = planeById(x.by); out.push(note((q ? esc(callsign(q)) : "?") + "'s air-to-air bomb" + (x.n > 1 ? "s" : "") + (state.turn >= x.t ? b("burst|" + x.id, "Explode (D5s, %)") : ": explodes in the Combat Phase of turn " + x.t))); });
    (state.scen.bal || []).forEach(x => { const S = balShot(p, x); out.push(note(balName(x) + (x.st === "fall" ? ", falling, " : x.st === "free" ? ", cable cut, " : ", ") + altName(balAlt(x)) + (x.hits ? ", " + x.hits + " hits" : "") + (S ? b("bal|" + x.id, esc(callsign(p)) + " fires, range " + S.range + ", " + num(hitChance(S.mod, S.odds.col)) + " %") : ""))); });
    $("cbLdSec").hidden = !out.length; $("cbLd").innerHTML = out.join("");
    const two = !!storesTxt(p) && tanksFree(p) > 0; $("cbJettW").hidden = !two; $("cbJettW").value = two ? p.jettWhat || "" : "";
  }
  $("cbJettW").addEventListener("change", e => { selected.jettWhat = e.target.value; refresh(); });
  $("cbLd").addEventListener("click", e => {
    const t = e.target.closest("[data-ld]"); if (!t) return; const [k, x, y] = t.dataset.ld.split("|"); let s = "";
    if (k === "rel") aabRelease(planeById(x), planeById(y)); else if (k === "burst") s = aabBurst(state.aab.find(z => String(z.id) === x)); else fireBalloon(selected, state.scen.bal.find(z => String(z.id) === x));
    if (s) state.checks = (state.checks || []).concat({ turn: state.turn, key: "aab:" + x + ":" + state.turn, text: s }); refresh();
  });
  const landGroup = new THREE.Group(); world.add(landGroup); let landKey = "";
  function drawLand() {
    const base = state.scen.base, H = (state.scen.hills || []).filter(h => h.a > base), B = state.scen.bal || [], y = a => Math.max(0.02, (a - base) * ftUnit), key = JSON.stringify([base, H, B, B.length ? state.turn : 0]); if (key === landKey) return; landKey = key; clearGroup(landGroup);
    H.forEach(h => { const c = hexCenter(h.c, h.r), k = y(h.a), m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.57, k, 6), new THREE.MeshBasicMaterial({ color: 0x8a9a6a, transparent: true, opacity: 0.75 })); m.position.set(c.x, k / 2, c.z); landGroup.add(m); });
    B.forEach(b => { const c = hexCenter(b.c, b.r), top = balAlt(b); if (top < base) return; const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), new THREE.MeshBasicMaterial({ color: b.st === "fall" ? 0x8c4a3a : 0xaab4bd }));
      m.scale.set(1.5, 0.8, 0.8); m.position.set(c.x, y(top), c.z); landGroup.add(m); landGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(c.x, y(balCut(b)), c.z), new THREE.Vector3(c.x, y(top), c.z)]), new THREE.LineBasicMaterial({ color: 0x556070 }))); });
  }
  function renderLoadSet() {
    const p = selected, act = document.activeElement, set = (id, v) => { if (act !== $(id)) $(id).value = v; };
    $("sLoad").value = p.load || ""; set("sTanks", tanksN(p) || ""); $("sBay").value = p.bay || ""; $("sFuse").value = String(p.fuse || 0); $("sCutter").value = p.cutter || ""; $("sRkBox").hidden = !isRkt(adcOf(p)); set("sRkMin", (p.rk || {}).min === undefined ? 8 : p.rk.min);
    renderGroundSet(); renderSetup(); renderTowCv(); drawCv(); set("scGround", state.scen.ground || ""); set("scHills", (state.scen.hills || []).map(h => hexName(h.c, h.r) + ":" + h.a).join(", "));
    $("scBalTxt").innerHTML = (state.scen.bal || []).map(b => esc(balName(b)) + " " + altName(balAlt(b)) + ' <button type="button" class="mini" data-baldel="' + b.id + '">Remove</button>').join(" "); drawLand();
  }
  onCh("sLoad", (t, p) => { p.load = t.value; }); onCh("sTanks", (t, p) => { const n = clamp(Math.round(+t.value || 0), 0, 6); p.tanks = n ? { n, st: 0, pm: 0 } : null; });
  onCh("sBay", (t, p) => { p.bay = t.value; p.bayS = ""; p.bayT = 0; }); onCh("sFuse", (t, p) => { p.fuse = +t.value; }); onCh("sCutter", (t, p) => { p.cutter = t.value; });
  onCh("sRkMin", (t, p) => { p.rk = Object.assign({}, p.rk, { min: clamp(Math.round(+t.value || 0), 0, 8), acc: 0 }); });
  onCh("scGround", t => { state.scen.ground = Math.max(0, Math.round((+t.value || 0) / 100) * 100); });
  onCh("scHills", t => {
    const bad = [], H = t.value.split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).map(x => { const m = /^(\d{4})\s*[:= ]\s*(\d+)$/.exec(x), h = m && parseHex(m[1]); if (!h || h.err) { bad.push(x); return null; } return { c: h.c, r: h.r, a: Math.round(+m[2] / 100) * 100 }; }).filter(h => h && h.a > 0);
    state.scen.hills = H; $("scMoreMsg").textContent = bad.length ? "Not understood: " + bad.join(", ") + " (write 3030:1500)" : H.length + " hill hex" + (H.length === 1 ? "" : "es") + ".";
  });
  $("scBalAdd").addEventListener("click", () => {
    const h = parseHex($("scBalHex").value), alt = Math.round(+$("scBalAlt").value || 0), L = state.scen.bal || []; let m = !h ? "Which hex?" : h.err || "";
    if (!m && (alt < 500 || alt > 5000 || alt % 500)) m = "Balloons: 500 to 5,000 ft, in steps of 500 ft (16.4)."; if (!m && L.some(b => hexDist(b, h) < 5)) m = "Balloons must be at least 5 hexes apart (16.4).";
    if (!m) { state.scen.bal = L.concat({ id: 1 + Math.max(0, ...L.map(b => b.id)), c: h.c, r: h.r, alt, hits: 0, st: "up", t: 0, cut: 0 }); $("scBalHex").value = ""; m = "Balloon added."; } refresh(); $("scMoreMsg").textContent = m;
  });
  $("scBalTxt").addEventListener("click", e => { const k = e.target.dataset.baldel; if (k) { setBal({ id: +k }, null); refresh(); } });
