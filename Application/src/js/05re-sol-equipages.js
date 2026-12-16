
  // ==== Décollage et atterrissage (16.3, 15.12), planeurs (17.6), zone de danger du head-on pas à pas (10.3), tirage des équipages (13.2),
  //  dispersion des formations (14.7), survie des blessés (11.3) — lot 39 ====

  // ---- avion au sol (16.3) : p.gnd { run: course de décollage commencée, left: hexes de roulage à l'atterrissage, on: tour où les moteurs
  //  tournent (0 : déjà, -1 : arrêtés), tx: tours de roulage au sol dans le même cap, t: tour du poser, off: posé hors d'un terrain, inc: incident déjà jeté } ----
  //  action du tour : mv.ga = "hold" | "start" | "taxi" | "taxiL" | "taxiR" | "run"
  const cleanGnd = g => g && typeof g === "object" ? { run: !!g.run, left: Math.max(0, Math.round(+g.left || 0)), on: Math.round(+g.on || 0), tx: Math.max(0, Math.round(+g.tx || 0)), t: Math.round(+g.t || 0), off: !!g.off, inc: !!g.inc, cv: Math.round(+g.cv || 0), dk: Math.max(-1, Math.round(+g.dk || 0)), cat: !!g.cat, wire: Math.round(+g.wire || 0), ab: !!g.ab } : null;
  const D5 = (what, p) => Math.ceil(dieRoll(10, what, p) / 2);
  const gndReady = p => p.gnd.on >= 0 && p.gnd.on <= state.turn && p.gnd.wire < state.turn;                   // wire : encore pris dans les brins (porte-avions)
  const gndOwn = p => !!p.gnd && !p.status && !(p.gnd.cv && p.gnd.dk < 0) && activePilot(p) !== undefined;                 // quelqu'un aux commandes
  const gndAct = p => { const g = p.gnd, a = p.mv && p.mv.ga; return g.left ? "roll" : !gndOwn(p) || g.off ? "hold" : g.run ? "run" : !gndReady(p) ? (g.on < 0 && a === "start" ? "start" : "hold") : (g.cv ? ["taxi", "run", "cat"] : ["taxi", "taxiL", "taxiR", "run"]).includes(a) ? a : "hold"; };
  const isFloat = p => /\bfloats?\b|float ?plane|sea ?plane|flying boat/i.test(((adcOf(p) || {}).notes || "") + " " + ((adcOf(p) || {}).type || "") + " " + ((adcOf(p) || {}).name || ""));
  const isGlider = a => !!a && /\bglider\b|sailplane/i.test((a.name || "") + " " + (a.type || "") + " " + (a.engine || ""));
  const liftOff = p => perfVal(p, bandOf(p.alt), "min");                                    // en l'air dès que la vitesse de départ atteint la mini ajustée
  const gndWhy = { cat: "catapult launch", run: "take-off run", roll: "landing roll", hold: "stays in place", start: "engine start", taxi: "taxis", taxiL: "taxis, then turns 30° left", taxiR: "taxis, then turns 30° right" };
  function setGnd(p, v) {                                                                   // onglet Aircraft : "" en vol, "on" moteurs tournants, "off" moteurs arrêtés
    if (!v) { p.gnd = null; p.alt = Math.max(p.alt, groundAt(p) + 100); } else {
      p.gnd = cleanGnd({ on: v === "off" ? -1 : 0 }); Object.assign(p, { alt: groundAt(p), speed: 0, half: false, acc: 0, pitch: 0, bank: 0, mcarry: "", lastV: null }); if (hasGear(p)) p.gear = "down";
    }
    p.mv = null;
  }
  //  mouvement au sol : joué par simulate() sur une copie de l'avion à 100 ft, ailes à plat, sans charge (p.onG : ni mini ni décrochage), puis ramené au sol
  function groundSim(p) {
    const g = p.gnd, act = gndAct(p), mv = planOf(p), alt = groundAt(p), run = act === "run", tx = /^taxi/.test(act);
    const n = act === "roll" ? Math.min(g.left, Math.max(1, Math.floor(p.speed + 1e-9))) : tx && g.tx >= 2 ? 1 : 0;
    const base = { gnd: null, onG: true, load: "", gear: "", alt: alt + 100, pitch: 0, bank: 0, mcarry: "", surp: null, lastV: null, lead: "", mvT: run ? p.mvT : null };
    const play = lines => simulate(Object.assign({}, p, base, run ? {} : { speed: n, half: false, acc: 0, crits: [], eng: {}, flaps: "" },
      { mv: Object.assign({}, mv, { trans: "keep", oc: 0, end: "", freeH: false, gear: "", lines, rndPlan: true, land: "", bay: undefined }, run ? {} : { power: "0", flaps: "", eng: {} }) }));
    let R = play([]); if (R.fps) R = play([{ h: R.fps, v: 0, act: "fly" }]);
    if (g.cv) cvWhy(p, act).forEach(t => R.errs.push(t));                                  // pont d'envol (29.2, 05rh)
    R.ground = act; R.track.forEach(q => { q.alt = alt; });
    if (R.endPos === undefined) return R;                                                   // fiche illisible à cette bande : l'erreur est déjà dite
    R.endAlt = alt; R.vChange = 0; R.carry = ""; R.hhOk = false; R.minS = liftOff(p); R.transTxt = "on the ground: " + gndWhy[act];
    if (!run) {
      const left = act === "roll" ? g.left - n : 0;
      Object.assign(R, { acc: [], dec: [], A: 0, D: 0, net: 0, rem: 0, end: left ? p.speed : 0, newHalf: false, s: p.speed, forfeit: 0, powerTxt: g.on < 0 || g.on > state.turn ? "engines off" : "taxi", setting: "idle" }); R.dSpeed = R.end - p.speed;
      if (act === "taxiL" || act === "taxiR") { R.endHead = (p.head + (act === "taxiL" ? 11 : 1)) % 12; if (!sideHeadingOk(Object.assign({}, R.endPos, { head: R.endHead }))) R.endPos = { c: R.endPos.c, r: R.endPos.r, hex2: null }; R.track.push(Object.assign({}, R.endPos, { alt, head: R.endHead, b: 0 })); }
      R.notes = [act === "roll" ? "Landing roll: " + n + " hex" + (n > 1 ? "es" : "") + (left ? ", " + left + " left" : ", then stops") + " (16.3)" :
        tx ? "Taxi (16.3): " + (n ? "one hex forward" : "turn " + (g.tx + 1) + " of 3 before the next hex") + (act === "taxi" ? "" : "; facing " + HEADINGS[R.endHead]) :
        act === "cat" ? "Catapult launch (16.3): airborne in front of the bow at the adjusted minimum speed + 0.5; aborted on % ≥ 96" : g.wire >= state.turn ? "In the arresting wires until the end of turn " + g.wire + " (16.3)" :
        act === "start" ? "Engine start: 10 + D10 turns per engine, one at a time (16.3)" : g.on > state.turn ? "Engines starting: ready on turn " + g.on + " (16.3)" : "Stays in place on the ground (16.3)"];
    } else {
      const m = R.minS;
      R.notes.push("Take-off run (16.3): no bank, level pitch, load ignored for the power; airborne at 100 ft on the turn it starts at " + (m === null ? "its minimum speed" : fmt1(m) + " or more") + (m !== null && R.end >= m ? ": next turn" : "") + (g.cv && !g.run ? "; carrier: +0.5 speed at the start, aborted on % ≥ 96" : ""));
    }
    return R;
  }
  function gndChoices(p) {
    const mv = planOf(p), g = p.gnd, act = gndAct(p), o = (v, t) => selOpt(v, t, act);
    if (g.left || g.run) return "<span>" + (g.left ? "Landing roll: " + g.left + " hex" + (g.left > 1 ? "es" : "") + " to go, " + Math.min(g.left, Math.max(1, Math.floor(p.speed))) + " this turn" : "Take-off run in progress, airborne at speed " + (liftOff(p) === null ? "?" : fmt1(liftOff(p)))) + " (16.3)</span>";
    if (g.cv && g.dk < 0) return "<span>Below deck (Aircraft tab, On a carrier)</span>"; if (!gndOwn(p)) return "<span>On the ground, nobody at the controls</span>"; if (g.off) return "<span>On the ground after a forced landing</span>";
    if (g.wire >= state.turn) return "<span>In the arresting wires until the end of turn " + g.wire + " (16.3)</span>";
    if (!gndReady(p) && g.on > 0) return "<span>Engines starting, ready on turn " + g.on + " (16.3)</span>";
    return '<label title="16.3: taxi 1 hex on each third turn in the same facing, 30° of facing at the end of a turn">On the ground <select data-x="ga">' + o("hold", "stay in place") + (g.on < 0 ? o("start", "start the engines (10 + D10 turns each)") : g.cv ? cvChoices(p, o) : o("taxi", "taxi straight ahead" + (g.tx ? " (" + g.tx + " of 3 turns done)" : "")) + o("taxiL", "taxi, then 30° left") + o("taxiR", "taxi, then 30° right") + o("run", "start the take-off run")) + "</select></label>";
  }
  //  Apply d'un mouvement au sol
  function gndEnd(p, R) {
    const g = p.gnd = cleanGnd(p.gnd), was = clone(g), L = [], act = R.ground; if (hasGear(p)) p.gear = "down"; if (p.status) { p.gnd = null; return ""; }
    if (act === "roll") g.left = Math.max(0, g.left - R.fps); if (act === "run") g.run = true; g.tx = act === "taxi" ? (g.tx + 1) % 3 : 0;
    if (act === "start") { const n = engCount(p), T = Array.from({ length: n }, (_, i) => 10 + dieRoll(10, "engine start" + (n > 1 ? " " + (i + 1) : "") + ", 10 + D10 turns (16.3)", p)); g.on = state.turn + T.reduce((t, v) => t + v, 0); L.push("Engine start: " + T.join(" + ") + " turns, ready on turn " + g.on + " (16.3)"); }
    if (g.cv) cvGo(p, act, was, L); if (g.cv && act === "run" && !was.run && !p.status) L.push(lineOf(p));
    return L.join("\n");
  }
  //  changement de tour : décollage
  function gndTurn(L) {
    alive().filter(p => p.gnd && p.gnd.run && p.moved === state.turn && !tugOf(p)).forEach(p => {
      const m = liftOff(p); if (m === null || p.speed < m) return;
      p.gnd = null; p.alt = groundAt(p) + 100; p.lastV = null; towedBy(p).forEach(q => { Object.assign(q, { gnd: null, alt: p.alt, lastV: null }); }); L.push(callsign(p) + " is airborne: speed " + fmt1(p.speed) + " ≥ " + fmt1(m) + ", altitude " + altName(p.alt) + (hasGear(p) ? ", landing gear still down" : "") + " (16.3)");
    });
  }

  // ---- atterrissage (16.3) : mv.land = numéro du FP du poser, mv.landS = surface ----
  const SURF = { run: "prepared runway", grass: "grass or dirt landing area", open: "open country", calm: "water, calm", rough: "water, rough" }, isWater = s => s === "calm" || s === "rough";
  const surfTxt = sf => SURF[sf] || "carrier " + (cvOf(sf) || {}).name;
  const landSurf = (p, mv) => SURF[mv.landS] || cvOf(mv.landS) ? mv.landS : isFloat(p) ? "calm" : "run";
  //  FPs où le poser est possible : 100 ft au-dessus du sol, palier, ailes à plat, et tout droit ensuite
  function landPts(p, R) {
    if (p.gnd || R.sfr || p.pitch || R.endPitch || R.trans || R.stall || R.spin || R.comp || R.random || R.tsLeft || R.crash || R.destroyed || !R.track) return [];
    const F = R.track.map((q, i) => ({ q, i })).filter(x => x.q.fp), ok = x => x.q.alt === groundAt(x.q) + 100 && !x.q.b && R.track.slice(x.i).every(y => y.alt === x.q.alt && !y.b && y.head === x.q.head);
    return F.map((x, k) => ({ n: k + 1, q: x.q, i: x.i, ok: ok(x) })).filter(x => x.ok);
  }
  const gearDown = p => !hasGear(p) || p.gear === "down" || gearTrail(p);
  function landWhy(p, sf) {                                                                 // raisons d'un atterrissage forcé
    const w = [], a = adcOf(p);
    if (isWater(sf) ? !isFloat(p) : isFloat(p) && !/amphib/i.test((a || {}).notes || "")) w.push(isWater(sf) ? "ditching" : "seaplane on land");
    if (sf === "open") w.push("not a landing area"); if (hasGear(p) && !gearDown(p)) w.push("gear up"); if (isRkt(a)) w.push("Me 163 skid (17.3)");
    return w;
  }
  function landSig(p) {                                                                     // dégâts importants (15.12) et leurs modificateurs au D10
    const D = dmgOf(p), M = [], add = (v, t) => M.push({ v, t }), c = k => count(p, k), any = k => (p.crits || []).some(x => critBase(x) === k);
    if (D.sev) add(1, "severely damaged"); if (isGlider(adcOf(p)) || D.engOff >= D.n) add(1, "gliding"); else if (D.engOff) add(0, "engine out");
    if (hasGear(p) && (c("Landing gear damaged") || c("Landing gear jammed") || gearTrail(p))) add(0, "landing gear damaged"); if (D.cables) add(0, "controls jamming"); if (c("Flight instruments out")) add(0, "instruments out");
    if (wiaMod(p)) add(2, "pilot wounded"); if (D.jammed) add(0, "throttles jammed"); if (D.rudder) add(0, "rudder out"); if (c("+1 Bank / Slip")) add(0, "ailerons damaged"); if (c("Elevators")) add(0, "elevators damaged");
    if (any("Major fire") || any("Fuel fire")) add(2, "major fire"); else if (any("Minor fire")) add(1, "minor fire");
    return M;
  }
  function landLimits(p, R, mv, err) {
    const n = +mv.land; if (!n) return; const x = landPts(p, R).find(y => y.n === n);
    if (!x) { err("touch-down after FP " + n + ": 100 ft above the ground, level attitude, wings level, then straight ahead without climbing or descending (16.3)"); return; }
    const sf = landSurf(p, mv), w = landWhy(p, sf), m = R.minS, cv = cvOf(sf); if (cv) cvLandWhy(p, cv, x.q).forEach(t => err("carrier landing: " + t + " (16.3)"));
    R.touch = { n, i: x.i, sf, forced: w };
    R.notes.push("Touch-down after FP " + n + " at " + posName(x.q) + ", " + surfTxt(sf) + (cv ? " (roll: incident on % ≥ 96" + (m !== null && Math.abs(R.s - m) > 0.01 ? ", +10 because the speed is not exactly " + fmt1(m) : "") + ")" : "") + (w.length ? ": forced landing (" + w.join(", ") + "), landing incident roll" : m !== null && R.s > m + 1 ? ": speed above " + fmt1(m + 1) + ", landing incident roll" : landSig(p).length ? ": significant damage, D10 > 5 = landing incident roll" : "") + " (16.3)");
  }
  function landExtra(p) {
    const mv = planOf(p), R = lastR; if (!R || !R.track) return []; const T = landPts(p, R); if (!T.length && !mv.land) return []; const sf = landSurf(p, mv);
    return ['<label title="16.3: in any hex of the move, 100 ft above the ground, wings level, level attitude, gear down">Touch-down <select data-x="land">' + selOpt("", "no", mv.land || "") + T.map(x => selOpt(x.n, "after FP " + x.n + ", " + posName(x.q), mv.land || "")).join("") + (mv.land && !T.some(x => x.n === +mv.land) ? selOpt(mv.land, "after FP " + mv.land + " (not possible)", mv.land) : "") + "</select></label>" +
      (mv.land ? ' <label>on <select data-x="landS">' + Object.keys(SURF).map(k => selOpt(k, SURF[k], sf)).join("") + cvs().map(s => selOpt("cv:" + s.id, "carrier " + esc(s.name), sf)).join("") + "</select></label>" : "")];
  }
  //  survie de l'équipage (15.12) après un incident qui détruit l'avion, l'incendie, le fait exploser, ou un amerrissage ; leave : ils quittent l'avion
  function crashCrew(p, L, water, fatal) {
    const any = k => (p.crits || []).some(x => critBase(x) === k), M = []; if (p.boom === state.turn) M.push({ v: 5, t: "exploded" }); else if (any("Major fire") || any("Fuel fire")) M.push({ v: 2, t: "major fire" }); else if (any("Minor fire")) M.push({ v: 1, t: "minor fire" });
    if (water && !isFloat(p)) M.push({ v: 1, t: "ditched" });
    aboard(p).forEach(i => {
      if (fatal) { setCrew(p, i, "KIA"); L.push("  " + manTxt(p, i) + " killed"); return; }
      const d = dieRoll(10, "crash survival, " + manTxt(p, i) + " (15.12)", p), r = d + modsSum(M), was = p.crew[i] === "WIA" || p.crew[i] === "OUT", dead = r >= 10 || (r >= 7 && was);
      L.push("  " + manTxt(p, i) + ": D10 " + d + modTxt(modsSum(M)) + modsTxt2(M) + " = " + r + (dead ? (r < 10 ? ", second wound: killed" : " ≥ 10: killed") : r >= 7 ? ": wounded" : " ≤ 6: unhurt"));
      if (dead) setCrew(p, i, "KIA"); else if (r >= 7) { setCrew(p, i, pilotIdxs(p).includes(i) ? "WIA" : "OUT"); if (i === 0) p.wia = true; }
    });
  }
  function leaveCrew(p) {                                                                   // à pied : même sort qu'après un saut (13.6), onglet Combat
    const b = p.bail = Object.assign({ n: 0, n0: 0, fails: {}, men: {} }, clone(p.bail || {})), A = aboard(p);
    A.forEach(i => { b.men[i] = { st: "safe", alt: 0, wnd: p.crew[i] === "WIA" || p.crew[i] === "OUT", grp: A.length > 1 }; }); A.forEach(i => setCrew(p, i, "BAIL"));
  }
  function landIncident(p, o, L) {                                                          // o { sf, forced: [], cv: porte-avions }
    const cv = o.cv || null, D = dmgOf(p), E = D.E, M = [], add = (v, t) => { if (v) M.push({ v, t }); }, c = k => count(p, k), F = o.forced.length > 0, water = isWater(o.sf), gl = isGlider(adcOf(p)), dead0 = !!p.status;
    if (!gl) { add(10 * E.filter(e => e.out).length, "engine out"); add(5 * E.filter(e => !e.out && e.loss).length, "engine damaged"); }
    add(D.sev ? 15 : 0, "severely damaged"); add(c("Flight instruments out") ? 5 : 0, "instruments out"); add(p.load === "overloaded" ? 10 : p.load ? 5 : 0, p.load);
    add({ Recruit: 20, Green: 10, Veteran: -5 }[p.pq] || 0, p.pq.toLowerCase() + " pilot"); add(p.gifted ? -10 : 0, "gifted"); add(wiaMod(p) ? 20 : 0, "pilot wounded");
    add(p.bnRoll && activePilot(p) === undefined ? 30 : 0, "not a pilot"); add(D.rudder ? 5 : 0, "rudder out"); add(flapsJammed(p) ? 5 : 0, "flaps disabled"); add(5 * (c("Elevators") + c("+1 Bank / Slip")), "elevators, ailerons");
    add(hasGear(p) && gearDown(p) && c("Landing gear damaged") ? 10 : 0, "gear damaged but down"); add(p.flaps === "land" && !flapsJammed(p) ? -5 : 0, "flaps in landing position");
    if (F) {
      add(gearDown(p) && !isFloat(p) && !isRkt(adcOf(p)) ? (water ? 25 : 15) : 0, "gear down"); add({ run: -10, grass: -5, calm: -10, rough: 5 }[o.sf] || 0, SURF[o.sf]);
      if (o.sf === "open") {
        const m = ({ Recruit: 2, Green: 1, Veteran: -1 }[p.pq] || 0) - (p.gifted ? 1 : 0), d = dieRoll(10, "forced landing locale (15.12)", p), r = d + m;
        L.push("  Locale: D10 " + d + modTxt(m) + " = " + r + (r <= 5 ? ": clear, flat" : r <= 8 ? ": rough" : ": undesirable") + " terrain"); add(r <= 5 ? 0 : r <= 8 ? 15 : 30, r <= 8 ? "rough terrain" : "undesirable terrain");
      }
    }
    let d, r, n = 0; do { d = dieRoll(100, "landing incident (15.12)", p); r = d + modsSum(M); if (r > 40 && r <= 60) L.push("  Incident: % " + d + modTxt(modsSum(M)) + " = " + r + (gl ? ": gliding, rolled again" : ": poor approach, goes around and rolls again")); } while (r > 40 && r <= 60 && ++n < 60);
    const say = t => L.push("  Incident: % " + d + modTxt(modsSum(M)) + modsTxt2(M) + " = " + r + ": " + t + " (Landing Incident Table)"), ctx = { sh: null, range: 9 }, C0 = (p.crits || []).length;
    const hit = k => { const ta = adcOf(p); p.hits = (p.hits || 0) + k; p.hitsLog = (p.hitsLog || []).concat({ turn: state.turn, n: k, by: "landing" }); if (!p.status && p.hits > ta.dmg[1]) { p.status = "crashed"; L.push("  " + p.hits + " hits > " + ta.dmg[1] + ": destroyed"); } else if (p.hits > ta.dmg[0]) L.push("  " + p.hits + " hits > " + ta.dmg[0] + ": severely damaged"); };
    const crits = k => { for (let i = 1; i <= k; i++) applyCrit(p, ctx, L, i); }; let fatal = false;
    if (r <= 40) { if (F) { const k = D5("landing incident: hits, D5", p); say("clumsy but safe, " + k + " hit" + (k > 1 ? "s" : "")); hit(k); } else say("clumsy but safe landing"); }
    else if (r <= 80) { const k = D5("landing incident: hits, D5", p); say("heavy landing, " + k + " hit" + (k > 1 ? "s" : "")); hit(k); }
    else if (r <= 90) { const k = dieRoll(10, "landing incident: hits", p) + (r > 85 ? dieRoll(10, "landing incident: hits", p) : 0), q = Math.floor(k / 3); say((cv ? (r > 85 ? "barrier flip crash, " : "barrier engagement, ") : r > 85 ? "skidding crash landing, " : "ground loop, ") + k + " hits, " + q + " critical" + (q === 1 ? "" : "s")); hit(k); crits(q); }
    else if (r < 100) { const k = r <= 96 ? D5("landing incident: criticals, D5", p) : dieRoll(10, "landing incident: criticals", p); say((cv ? (r <= 96 ? "bad bounce, crashes over the side" : "crashes beyond the barrier") : r <= 96 ? "stalls and crashes" : "severe crash") + ", destroyed, " + k + " critical" + (k > 1 ? "s" : "")); p.status = "crashed"; crits(k); }
    else { say("fatal crash and explosion"); p.status = "crashed"; p.boom = state.turn; fatal = true; }
    if (cv) cvCrash(p, cv, r, L); const wet = water || (cv && r > 90 && r < 97);
    const fire = (p.crits || []).slice(C0).some(x => /fire/i.test(x));
    if (!dead0 && (p.status || fire || p.boom === state.turn || (water && !isFloat(p)))) crashCrew(p, L, wet, fatal);
    if (p.status) { p.status = "crashed"; p.downT = 0; p.killedTurn = state.turn; }
  }
  const landUndo = p => { if (!p.undo) return; const u = JSON.parse(p.undo); ["hits", "hitsLog", "engHits", "fuelHits", "fireNew", "crew", "wia", "dis", "pq", "pilot0", "ace", "hero", "crack", "gifted", "bnRoll", "gunsOut", "boom", "bomb", "bail", "killedTurn", "noRadio", "o2turn", "pitHits", "eng"].forEach(k => { if (u[k] === undefined) u[k] = p[k] === undefined ? null : p[k]; }); p.undo = JSON.stringify(u); };
  //  poser à Apply, après le mouvement : R.touch ; le trajet s'arrête au poser, puis l'avion roule tout droit
  function landEnd(p, R) {
    const ship = cvOf(R.touch.sf); if (ship) return cvLandEnd(p, R, ship);
    const t = R.touch, L = [], q = R.track[t.i], s = R.s, F = t.forced.length > 0, gl = isGlider(adcOf(p)), m = R.minS, g = groundAt(q); landUndo(p);
    const adj = (p.pq === "Veteran" ? 1 : 0) + (p.gifted ? 1 : 0), d = F ? 0 : gl ? 1 : D5("landing roll, D5 (16.3)", p) - adj, all = F ? 1 : Math.max(0, d + Math.floor(s + 1e-9)), can = F ? 1 : Math.max(0, R.fps - t.n), now = Math.min(all, can);
    Object.assign(p, { alt: g, pitch: 0, bank: 0, acc: 0, half: false, mcarry: "", lastV: null }); let pos = { c: q.c, r: q.r, hex2: q.hex2 || null }; const pts = [Object.assign({}, pos, { alt: g, head: q.head, b: 0 })];
    L.push("Touch-down at " + posName(q) + ", speed " + fmt1(s) + ", " + SURF[t.sf] + (F ? ": forced landing (" + t.forced.join(", ") + ")" : "") + " (16.3)");
    const sig = landSig(p), fast = !F && m !== null && s > m + 1 + 1e-9; let inc = F || fast; if (fast) L.push("  Speed above the adjusted minimum + 1.0 (" + fmt1(m + 1) + "): landing incident");
    if (!inc && sig.length) { const e = dieRoll(10, "significantly damaged landing, incident if > 5 (15.12)", p), x = modsSum(sig); inc = e + x > 5; L.push("  Significant damage (" + sig.map(y => y.t + (y.v ? " +" + y.v : "")).join(", ") + "): D10 " + e + modTxt(x) + " = " + (e + x) + (inc ? " > 5: landing incident" : " ≤ 5: safe")); }
    if (inc) landIncident(p, { sf: t.sf, forced: t.forced }, L);
    const go = p.status ? Math.min(1, can) : now; for (let i = 0; i < go; i++) { const nx = stepFrom(pos, scr(q.head)); if (!nx) break; pos = nx; pts.push(Object.assign({}, pos, { alt: g, head: q.head, b: 0 })); }
    const left = p.status ? 0 : all - now; Object.assign(p, pos, { head: q.head, speed: left ? s : 0 });
    const e = p.trail.find(x => x.turn === state.turn); if (e) e.pts = e.pts.slice(0, t.i + 1).concat(pts); if (p.mvT) { p.mvT.pts = p.mvT.pts.slice(0, t.n); p.mvT.fof = ""; }
    const ditched = isWater(t.sf) && !isFloat(p);
    if (!p.status && ditched) { p.status = "crashed"; p.killedTurn = state.turn; L.push("  The aircraft sinks"); }
    if (!p.status) { p.gnd = cleanGnd({ left, t: state.turn, off: F, inc }); L.push(F ? "  Slides one hex and stops" : "  Rolls " + all + " hex" + (all === 1 ? "" : "es") + " (" + (gl ? "speed + 1" : "D5 " + (d + adj) + (adj ? " − " + adj : "") + " + speed " + Math.floor(s)) + ")" + (left ? ", " + now + " this turn" : " and stops")); }
    if ((p.status || t.sf === "open") && aboard(p).length) { leaveCrew(p); L.push("  The crew " + (isWater(t.sf) ? "takes to the water" : "is on the ground") + ": fate after the game in Combat › Bail outs (13.6)"); }
    L.push(lineOf(p)); return L.join("\n");
  }
  //  sortie du terrain pendant le roulage : jet d'incident au choix des joueurs (la page ne connaît pas la taille du terrain)
  function gndOoc(p) {
    const g = p.gnd, out = []; if (!g || p.status) return out;
    out.push('<p class="note">On the ground' + (g.left ? ", rolling: " + g.left + " hex" + (g.left > 1 ? "es" : "") + " to go" : g.run ? ", take-off run" : g.on > state.turn ? ", engines starting" : g.on < 0 ? ", engines off" : "") + " (16.3).</p>");
    const s = cvById(g.cv); if (s && g.run && !cvDeck(s).some(q => posName(q) === posName(p))) out.push('<p class="note">Past the deck of ' + esc(s.name) + " before its flying speed: the rules do not say what happens, the page lets the run go on. If the players decide otherwise:</p>" + '<button type="button" data-gnd="sea">It falls into the sea</button>');
    if (!g.cv && g.t && !g.inc && !g.off && (g.left || g.t >= state.turn - 1)) out.push('<button type="button" data-gnd="out">Leaves the landing area: incident roll (%)</button>');
    return out;
  }
  $("mvOoc").addEventListener("click", e => {
    const gb = e.target.closest("[data-gnd]"); if (!gb) return; const p = selected, g = p.gnd; if (!g) return;
    if (gb.dataset.gnd === "sea") { const T = [callsign(p) + " falls into the sea off the bow"]; p.undo = null; Object.assign(p, { mv: null, status: "crashed", downT: 0, killedTurn: state.turn, speed: 0, gnd: null }); crashCrew(p, T, true, false); if (aboard(p).length) leaveCrew(p); bailNote(p, T, "land"); refresh(); return; }
    if (g.inc) return; const L = [callsign(p) + " leaves the landing area while rolling (16.3)"];
    p.gnd = Object.assign({}, g, { inc: true }); p.undo = null; p.mv = null; landIncident(p, { sf: "run", forced: [] }, L); if (p.status) { p.gnd = null; p.speed = 0; if (aboard(p).length) leaveCrew(p); } bailNote(p, L, "land"); refresh();
  });
  function gndApply(p, R) { const t = [R.ground ? gndEnd(p, R) : "", R.touch && !p.status ? landEnd(p, R) : ""].filter(Boolean).join("\n"); if (t) p.logs[p.logs.length - 1].text += "\n" + t; }

  // ---- zone de danger du head-on (10.3), pas à pas : chaque point des mouvements qui suivent l'attaque, jusqu'à ce que chacun ait passé la ligne
  //  3:00 / 9:00 de l'autre. z.mid : FP du tir pendant le mouvement de z.by (le reste de ce mouvement compte). → { hit: { [id]: position } } | { past } | {} ----
  function dzRun(z) {
    const a = planeById(z.a), b = planeById(z.b); if (!a || !b) return { past: true };
    const now = p => ({ c: p.c, r: p.r, hex2: p.hex2, alt: p.alt, head: p.head, b: p.bank }), ent = p => (p.trail || []).find(e => e.turn === state.turn), did = p => p.moved === state.turn && !!thisMove(p), seq = p => thisMove(p).seq || 0;
    const M = []; if (state.turn === z.turn) { if (!z.mid) return {}; const s = z.by === z.b ? b : a, o = s === a ? b : a; if (!did(s)) return {}; M.push([s, (thisMove(s).pts || []).slice(z.mid), o]); if (did(o) && seq(o) > seq(s)) M.push([o, ((ent(o) || {}).pts || []).slice(1), s]); }
    else if (state.turn === z.turn + 1) [a, b].filter(did).sort((x, y) => seq(x) - seq(y)).forEach(p => M.push([p, ((ent(p) || {}).pts || [now(p)]).slice(1), p === a ? b : a]));
    else return { past: true };
    for (const [p, T, o] of M) {
      const E = did(o) && seq(o) > seq(p) ? ent(o) : null, q = E && E.pts.length ? E.pts[0] : now(o);              // l'autre avion, là où il était à ce moment
      for (const x of T) {
        if (rangeHex(x, q) <= 1 && Math.abs(x.alt - q.alt) <= 300.01) return { hit: { [p.id]: x, [o.id]: q, first: p.id } };
        const u = relBearing(x, q), v = relBearing(q, x); if (u !== null && v !== null && Math.abs(u) > 90.01 && Math.abs(v) > 90.01) return { past: true };
      }
    }
    return {};
  }
  const dzTurn = () => { state.dz = (state.dz || []).filter(z => { const r = dzRun(z); return !r.past && !r.hit; }); };   // changement de tour

  // ---- tirage des équipages (13.2) ----
  const TRAIN = { ex: ["Excellent", [0, 2, 8]], good: ["Good", [1, 3, 8]], avg: ["Average", [1, 4, 9]], lim: ["Limited", [2, 6, 9]], poor: ["Poor", [3, 6, 10]] };
  const TRAITS = { Recruit: [0, 0, 0, 0], Green: [0, 0, 1, 0], Regular: [1, 1, 1, 1], Veteran: [3, 2, 2, 2] };                                  // as, héros, crack shot, gifted : D10 ≤
  function genCrew(p, k) {
    const d = dieRoll(10, "crew quality, " + TRAIN[k][0] + " training (13.2)", p), T = TRAIN[k][1], q = PQ[d <= T[0] ? 0 : d <= T[1] ? 1 : d <= T[2] ? 2 : 3], N = TRAITS[q], F = /^(F|L|MF)/.test(cardCls(p));
    const roll = (n, t, on) => !!n && on !== false && dieRoll(10, t + ", ≤ " + n + " (13.2)", p) <= n, ace = roll(N[0], "ace", F), hero = roll(N[1], "hero"); let cr = 0; for (let i = 0; i < (ace ? 2 : 1); i++) if (roll(N[2], "crack shot", F)) cr++;
    const gifted = roll(N[3], "gifted"); let kills = 0;
    if (ace) { kills = 4 + D5("ace's prior kills, 4 + D5 (13.2)", p); if (q === "Veteran" || /^ger|jap/i.test((adcOf(p) || {}).country || "")) kills *= 2; } else if (N[0] && F) kills = Math.max(0, dieRoll(10, "prior kills, D10 − 6 (13.2)", p) - 6);
    Object.assign(p, { pq: q, ace, hero: hero || kills >= 20, crack: cr, gifted, pq2: PQ[Math.max(0, PQ.indexOf(q) - 1)] });
    p.notes = [String(p.notes || "").replace(/(^|, )\d+ prior kills?/i, "").replace(/^, /, ""), kills ? kills + " prior kill" + (kills > 1 ? "s" : "") : ""].filter(Boolean).join(", ");
    return callsign(p) + ": D10 " + d + " " + [q.toLowerCase(), ace && "ace", p.hero && "hero", cr && (cr > 1 ? "double " : "") + "crack shot", gifted && "gifted", kills && kills + " prior kills"].filter(Boolean).join(", ");
  }
  const arm = (b, t) => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.t; return true; } b.dataset.t = b.textContent; b.dataset.armed = "1"; b.textContent = t; setTimeout(() => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.t; } }, 8000); return false; };

  // ---- dispersion (14.7) : nombre de décalages permis contre une formation ----
  const formOf = l => alive().filter(q => q === l || chainUp(q).includes(l));
  function scatter(l, o) {
    const n = formOf(l).length, b = bandOf(l.alt), hi = ["HI", "VH"].includes(b) ? 1 : ["EH", "UH"].includes(b) ? 2 : 0, k = Math.ceil(n / 4) + (o.strag ? 1 : 0) + hi + o.h, m = Math.ceil(n / 9);
    const roll = (c, t) => Array.from({ length: c }, () => dieRoll(10, t + " (14.7)", l)), A = roll(k, "scatter " + callsign(l) + "'s formation"), D = roll(m, "counter-roll of " + callsign(l) + "'s formation"), x = Math.max(0, A.reduce((t, v) => t + v, 0) - D.reduce((t, v) => t + v, 0)), cap = 3 + o.h + (hi ? Math.ceil((BANDS.findIndex(z => z[0] === b) - 3) / 2) : 0);
    return callsign(l) + "'s formation, " + n + " aircraft: " + A.join(" + ") + " − (" + D.join(" + ") + ") = " + x + " scatter" + (x === 1 ? "" : "s") + " (14.7)." + (x ? " The other side moves its aircraft, not " + callsign(l) + ": one hex, up to 300 ft, or 30° of facing for each; at most " + cap + " per aircraft" + (hi ? " (pressure cabin: " + (3 + (o.h ? 1 : 0)) + ")" : "") + ", facing once and only after another one, never in a fixed formation; a wingman stays behind his leader's nose and within 30° of his facing. Change them with the position lines (Aircraft tab)." : "");
  }

  // ---- blessés (11.3) : hommes hors de combat à bord, D10 × 3 Op-turns (10 minutes chacun) à vivre sans atterrir ----
  function woundRoll(p, i) { const d = dieRoll(10, "wounds of " + manTxt(p, i) + ", D10 × 3 Op-turns to live (11.3)", p); p.live = Object.assign({}, p.live, { [i]: 3 * d }); }
  const woundTxt = n => Math.floor(n / 6) + " h " + pad2(n % 6 * 10) + " min";
  function renderWounds() {
    const out = [], btn = (k, p, i, t) => ' <button type="button" class="mini" data-wnd="' + k + ":" + i + ":" + esc(p.id) + '">' + t + "</button>";
    state.planes.filter(p => adcOf(p) && (!p.status || p.status === LEFT)).forEach(p => crewSt(p).forEach((s, i) => { if (s !== "OUT") return; const n = (p.live || {})[i];
      out.push(NOTE(esc(callsign(p) + " " + manTxt(p, i)) + ": " + (n ? "must be landed within " + n + " Op-turns (" + woundTxt(n) + ")" + btn("dead", p, i, "Not landed in time: he dies") : "disabled by his wounds" + btn("roll", p, i, "Time left (D10 × 3)")))); }));
    $("gmWndSec").hidden = !out.length; $("gmWnd").innerHTML = out.join("");
  }
  $("gmWnd").addEventListener("click", e => { const b = e.target.closest("[data-wnd]"); if (!b) return; const [k, i, ...id] = b.dataset.wnd.split(":"), p = planeById(id.join(":")); if (!p) return; if (k === "roll") woundRoll(p, +i); else setCrew(p, +i, "KIA"); refresh(); });

  // ---- réglages : onglets Aircraft et Scenario ----
  function renderSetup() {
    $("sGnd").value = selected.gnd ? (selected.gnd.on < 0 ? "off" : "on") : ""; const c = $("scScat").value, L = alive().filter(p => !leaderOf(p) && wingmenOf(p).length);
    $("scScat").innerHTML = L.map(p => selOpt(p.id, esc(callsign(p)) + " (" + formOf(p).length + ")", c)).join("") || selOpt("", "no formation", ""); $("scScatGo").disabled = !L.length; renderWounds();
  }
  onCh("sGnd", (t, p) => { const k = p.gnd; setGnd(p, t.value); if (p.gnd && k && k.cv && !k.run) { Object.assign(p.gnd, { cv: k.cv, dk: k.dk, cat: k.cat }); cvCarry(cvById(k.cv)); } });
  $("scGenSide").innerHTML = Object.keys(SIDES).map(k => selOpt(k, SIDES[k].name, "")).join(""); $("scGenStd").innerHTML = Object.keys(TRAIN).map(k => selOpt(k, TRAIN[k][0], "avg")).join("");
  $("scGenGo").addEventListener("click", e => {
    const L = alive().filter(p => p.side === $("scGenSide").value && adcOf(p)), m = $("scGenMsg"); if (!L.length) { m.textContent = "No aircraft with a data card on this side."; return; }
    if (!arm(e.target, "Replace " + L.length + " pilots: click again")) return; const T = L.map(p => genCrew(p, $("scGenStd").value)); refresh(); m.innerHTML = T.map(esc).join("<br>");
  });
  $("scScatGo").addEventListener("click", () => { const l = planeById($("scScat").value); if (!l) return; $("scGenMsg").textContent = scatter(l, { strag: $("scScatStr").checked, h: +$("scScatH").value }); refresh(); });
