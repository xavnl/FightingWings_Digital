
  // ==== Surprise (14.6, 32.3.2), rupture du combat (8.4), éperonnage (ch. 23), capteurs de nuit, fusées et projecteurs (32.3, 32.4), tir frontal
  //  pendant le mouvement (10.3) — lot 36 ====
  const NOTE = t => '<p class="note">' + t + "</p>", selOpt = (v, t, cur, dis) => '<option value="' + v + '"' + (String(v) === String(cur) ? " selected" : "") + (dis ? " disabled" : "") + ">" + t + "</option>";
  const oneShot = s => !s.jett && !s.aborted && !s.chute;                // une attaque réellement tirée

  // ---- surprise (14.6) : p.surp { k: "day" | "night", t: premier tour } ; de jour un tour (deux sans radio, sauf si attaqué au premier) ----
  //  de nuit : jusqu'à ce qu'on lui tire dessus, qu'il voie l'attaquant ou qu'un radar arrière le détecte
  const shotAtIn = (p, f) => (state.shots || []).some(s => s.tg === p.id && oneShot(s) && f(s.turn) && (x => x && enemies(x, p))(planeById(s.sh)));
  function surprised(p) {
    const S = p.surp; if (!S || p.status || state.turn < S.t) return "";
    if (S.k === "night") return shotAtIn(p, t => t >= S.t) ? "" : "night";
    return state.turn === S.t || (state.turn === S.t + 1 && p.noRadio && !shotAtIn(p, t => t === S.t)) ? "day" : "";
  }
  function setSurprise(p) {
    p.surp = { k: nightOn() ? "night" : "day", t: state.turn + (p.moved === state.turn ? 1 : 0) }; p.mv = null;
    if (p.moved !== state.turn) { p.bank = 0; if (nightOn()) p.pitch = 0; }
  }
  const surpPower = p => surprised(p) && adcOf(p) ? String(fvt(powerMax(p, bandOf(p.alt), p.speed) || 0, 1)) : "max";
  function surpLimits(p, R, mv, err) {
    const k = surprised(p); if (!k || R.stall || R.spin || R.comp || R.recovered || mv.rndPlan) return;
    const w = [], rule = k === "night" ? " (32.3)" : " (14.6)";
    if (mv.trans && mv.trans !== "keep") w.push("no change of attitude");
    if (mv.lines.some(L => L.act && L.act !== "fly") || mv.end || mv.freeH) w.push("straight ahead only, no maneuver");
    if (!["cruise", "idle"].includes(R.setting)) w.push("cruise power or less");
    if (R.oc) w.push("no optional altitude change"); if (R.vTot > R.vLo) w.push("only the minimum VFPs (" + R.vLo + ")");
    if (w.length) err("surprised: " + w.join("; ") + rule); else R.notes.push("Surprised: flies straight ahead this turn" + rule);
  }
  //  silhouette : avion entre l'observateur et une couche de nuages éclairée par derrière (pleine lune, fusée à 30 hexes et 9 000 ft au plus)
  function silhouetted(v, q) {
    const C = state.scen.clouds || [], lo = Math.min(v.alt, q.alt), hi = Math.max(v.alt, q.alt); if (!C.length || C.some(c => lo < c.t && hi > c.b)) return false;
    const up = C.filter(c => c.b >= q.alt)[0], dn = C.filter(c => c.t <= q.alt).slice(-1)[0], top = C[C.length - 1];
    const back = c => liveFlares().some(f => { const A = flareAlt(f), u = C.filter(x => x.b >= A)[0], d = C.filter(x => x.t <= A).slice(-1)[0]; return (c === u || c === d || (A > c.b && A < c.t)) && rangeHex({ c: f.c, r: f.r }, q) <= 30 && Math.min(Math.abs(A - c.b), Math.abs(A - c.t)) <= 9000; });
    return (v.alt > q.alt && !!dn && ((state.scen.night === "full" && dn === top) || back(dn))) || (v.alt < q.alt && !!up && back(up));
  }
  //  fin du tour (32.3.2) : l'attaquant éclairé est vu ; sinon deux D5 (D10 si silhouette) > portée, dans la portée de vue et hors des angles morts
  function surpTurn(L) {
    alive().forEach(p => {
      if (surprised(p) !== "night") { if (p.surp && (p.surp.k === "night" || state.turn > p.surp.t)) p.surp = null; return; }
      for (const q of alive().filter(x => enemies(x, p) && !blindTo(p, x)).sort((x, y) => totalRange(p, x) - totalRange(p, y))) {
        const r = totalRange(p, q), big = silhouetted(p, q), lit = isLit(q);
        const D = lit ? [] : [1, 2].map(() => { const d = dieRoll(10, "night surprise, sighting " + callsign(q) + (big ? "" : ", D5") + " (32.3)", p); return big ? d : Math.ceil(d / 2); }), n = D.reduce((t, v) => t + v, 0);
        if (lit || n > r) { p.surp = null; L.push(callsign(p) + " sights " + callsign(q) + (lit ? " (illuminated)" : ": " + D.join(" + ") + " = " + n + " > range " + r) + ", no longer surprised (32.3)"); return; }
        L.push(callsign(p) + " does not see " + callsign(q) + ": " + D.join(" + ") + " = " + n + ", range " + r + ", still surprised (32.3)");
      }
    });
  }

  // ---- rupture du combat (8.4) : p.brk { t: tour de l'annonce, n: mouvements réussis, bad: tour manqué, end: tour où il y renonce } ----
  const LEFT = "broke off", brkOn = p => !!(p.brk && !p.brk.end) && !p.status;
  //  classe d'agilité : L au-dessous de F pour la rupture automatique ; pour la poursuite, L non chargé = F
  const agiB = (p, soft) => ({ H: 1, M: 2, L: soft && !loadRank(p) ? 4 : 3 })[clsOf(p)] || 4;
  const maxLevel = p => adcOf(p) ? maxAttain(p, bandOf(p.alt), "mil") || 0 : 0;
  const foes = p => alive().filter(q => enemies(p, q) && !q.gnd);
  //  avions qui doivent rompre ensemble : formation fixe, ou classes H et M en formation flexible au début du tour
  function brkUnit(p) {
    const I = initOf(), fx = q => I.fixed ? !!I.fixed[q.id] : inFixed(q), inF = q => I.inForm ? !!I.inForm[q.id] : inForm(q);
    const tie = q => { const l = leaderOf(q); return l && ((fx(q) && fx(l)) || (heavy(q) && heavy(l) && inF(q))) ? l : null; };
    const out = [p]; for (let i = 0; i < out.length; i++) alive().forEach(q => { if (!out.includes(q) && (tie(q) === out[i] || tie(out[i]) === q)) out.push(q); });
    return out;
  }
  //  rupture automatique : "" si elle est acquise, sinon la raison
  function autoBreakWhy(p) {
    const E = foes(p); if (!E.length) return "";
    const r = Math.min(...E.map(q => totalRange(p, q))), N = E.filter(q => totalRange(p, q) === r);
    if (r >= 20 && E.every(q => agiB(q) < agiB(p))) return "";
    if (r >= 10 && N.every(q => inRear(relBearing(p, q)) && p.speed > q.speed && maxLevel(p) > maxLevel(q))) return "";
    return "nearest enemy at range " + r;
  }
  const autoBreak = p => { for (const q of brkUnit(p)) { const w = autoBreakWhy(q); if (w) return (q === p ? "" : callsign(q) + ": ") + w; } return ""; };
  const brkWhy = p => state.turn < 6 ? "from turn 6" : (q => q ? callsign(q) + " already moved without breaking off" : "")(brkUnit(p).find(q => q !== p && q.moved === state.turn && !brkOn(q)));
  function setBreak(p, on) {
    brkUnit(p).forEach(q => {
      if (on) { if (q.brk && q.brk.end === state.turn) { q.brk = Object.assign({}, q.brk); delete q.brk.end; } else if (!brkOn(q)) q.brk = { t: state.turn, n: 0 }; }
      else if (q.brk) q.brk = q.brk.t === state.turn ? null : Object.assign({}, q.brk, { end: state.turn });
    });
  }
  function leaveBattle(p, why) { const U = brkUnit(p); U.forEach(q => { q.status = LEFT; q.brk = null; }); return U.map(callsign).join(", ") + " break" + (U.length > 1 ? "" : "s") + " off and leave" + (U.length > 1 ? "" : "s") + " the battle: " + why + " (8.4)"; }
  //  portée de poursuite qui annule la rupture : arme la plus longue avec munitions, agilité, vitesse de fin, vitesse maxi
  function nullRange(v, p) {
    const a = adcOf(v); if (!a) return null;
    const G = a.guns.filter(g => !gunOut(v, g) && ammoLeft(v, g) > 0).map(g => (a.gunAF[g.id] || []).reduce((m, x, i) => x > 0 ? i : m, -1)), far = Math.max(-1, ...G); if (far < 0) return null;
    const top = (q, lvl) => q.pitch < 0 && !lvl ? perfVal(q, bandOf(q.alt), "dive") || 0 : maxLevel(q);
    return far + (agiB(p, true) < agiB(v, true) ? 10 : 5) + 2 * (v.speed - p.speed) + 2 * Math.max(0, top(v, v.pitch < 0 && v.alt < p.alt && p.pitch >= 0) - top(p));
  }
  const pursuer = p => foes(p).find(v => { const n = nullRange(v, p), b = relBearing(v, p); return n !== null && (b === null || inFront(b)) && totalRange(v, p) <= n; });
  function breakTurn(L) {
    const seen = new Set();
    alive().filter(brkOn).forEach(p => {
      if (seen.has(p.id) || p.status) return; const U = brkUnit(p).filter(brkOn); U.forEach(q => seen.add(q.id));
      const nm = U.map(callsign).join(", "), bad = U.find(q => q.brk.bad === state.turn), hit = U.find(q => shotAtIn(q, t => t === state.turn)), ch = U.map(q => [q, pursuer(q)]).find(x => x[1]);
      if (hit || bad || ch) {
        U.forEach(q => { q.brk = null; });
        L.push(nm + ": break-off nullified, " + (hit ? callsign(hit) + " was attacked" : bad ? callsign(bad) + " did not end its move further from the nearest enemy" : callsign(ch[1]) + " pursues " + callsign(ch[0]) + " at range " + totalRange(ch[1], ch[0]) + " (nullifying range " + num(nullRange(ch[1], ch[0])) + ")") + "; a new attempt may start next turn (8.4)");
      } else if (U.every(q => q.brk.n >= 5)) L.push(leaveBattle(p, "five moves away from the nearest enemy"));
      else L.push(nm + ": breaking off, " + U.map(q => q.brk.n).join(" / ") + " of 5 moves (8.4)");
    });
  }

  // ---- éperonnage (ch. 23) : p.kami "" | "vol" (volontaire) | "self" (sacrifice décidé) | "no" (jet raté) ; p.ram { turn, k } annoncé ----
  //  k : "kami", "t1" (hélice contre la queue), "t2" (aile contre aile), "t3" (de plein fouet)
  const RAM = { kami: "kamikaze", t1: "Taran 1, propeller against the tail", t2: "Taran 2, wing to wing", t3: "Taran 3, head-on ram" };
  const isJap = p => /jap/i.test((adcOf(p) || {}).country || ""), isRus = p => /^ru|russ|ussr|sov/i.test((adcOf(p) || {}).country || "");
  const isSturm = p => /190\s*A-?[78][\/ -]*R8/i.test((adcOf(p) || {}).name || "");
  const noAttack = p => !rktN(p) && !((adcOf(p) || {}).guns || []).some(g => !isDefGun(g) && !gunOut(p, g) && ammoLeft(p, g) > 0);
  const pilotMods = p => [[{ Recruit: 10, Green: 5, Veteran: -5 }[p.pq] || 0, p.pq.toLowerCase()], [p.gifted ? -5 : 0, "gifted"], [p.hero || p.ace ? -5 : 0, "hero / ace"]].filter(x => x[0]).map(([v, t]) => ({ v, t }));
  function kamiWhy(p) {                                                  // motif d'un jet de sacrifice (un seul par partie)
    if (p.kami || p.status || activePilot(p) === undefined || pilotOutNow(p)) return "";
    const W = [isSevere(p) && "severely damaged", burning(p) && "on fire"].filter(Boolean), pw = dmgOf(p).allOut ? ["no power"] : [], dis = (p.dis || {})[activePilot(p)] ? ["pilot disabled but still flying"] : [];
    return (isJap(p) ? W.concat(pw, dis) : dis.length && W.concat(pw).length ? dis.concat(W, pw) : []).join(", ");
  }
  function kamiRoll(p) {
    const M = pilotMods(p), d = dieRoll(100, "self-sacrifice (23.1)", p), r = d + modsSum(M); p.kami = r <= 40 ? "self" : "no";
    bailNote(p, [callsign(p) + ", self-sacrifice (" + kamiWhy(Object.assign({}, p, { kami: "" })) + "): % " + d + modTxt(modsSum(M)) + modsTxt2(M) + " = " + r + (r <= 40 ? " ≤ 40: becomes a kamikaze" : " > 40: no, and no other attempt") + " (23.1)"], "kami");
  }
  //  sortes d'éperonnage permises : [clé, motif d'interdiction]
  function ramKinds(p) {
    const y = state.scen.year || 0, out = [], no = noAttack(p), rus = isRus(p) && no && (!y || y <= 1943), st = isSturm(p) && (!y || y >= 1944);
    if (["vol", "self"].includes(p.kami)) out.push("kami");
    if (no || isSevere(p) || st) out.push("t1"); if (rus || st) out.push("t2", "t3");
    return out;
  }
  const ramTarget = (p, q, k) => k === "kami" || (k === "t1" && (noAttack(p) || isSevere(p))) || (isSturm(p) ? heavy(q) && !/^MF/.test(cardCls(q)) : engCount(q) > 1);
  const ramming = p => p.ram && p.ram.turn === state.turn ? p.ram.k : "";
  const samePos = (a, b) => posName(a) === posName(b) && a.alt === b.alt;
  //  avions ennemis atteints : empilés à la fin, ou (kamikaze, type 3) traversés s'ils ont déjà bougé
  function ramMeet(p, k) {
    const P = ((p.trail || []).find(e => e.turn === state.turn) || { pts: [] }).pts.slice(1);
    return foes(p).filter(q => ramTarget(p, q, k) && (k === "kami" || q.moved === state.turn) && (samePos(p, q) || (/kami|t3/.test(k) && q.moved === state.turn && P.some(x => samePos(x, q)))) &&
      (k !== "t1" || (q.head === p.head && q.speed === p.speed)) && (k !== "t2" || (q.head === p.head && p.speed - q.speed >= 0.5 && p.speed - q.speed <= 1)));
  }
  const ramClears = (a, b) => [[a, b], [b, a]].some(([p, t]) => { const m = thisMove(p); return !!(m && m.ram && m.ram.ids.includes(t.id) && (m.ram.det || {})[t.id] !== false); });   // pas de second contrôle
  const ramChecks = out => alive().forEach(p => { const m = thisMove(p); if (m && m.ram) m.ram.ids.map(planeById).filter(t => t && !t.status).forEach(t => out.push({ kind: "ram", p, pool: [t], ram: m.ram.k, why: RAM[m.ram.k] + " into " + callsign(t) })); });
  function ramTry(c, L) {                                                // détermination (23.2) ; le kamikaze n'en a pas besoin
    const p = c.p, t = c.pool[0], set = v => { p.mvT = Object.assign({}, p.mvT, { ram: Object.assign({}, p.mvT.ram, { det: Object.assign({}, p.mvT.ram.det, { [t.id]: v }) }) }); };
    if (c.ram === "kami") { set(true); return true; }
    const y = state.scen.year || 0, need = isRus(p) && y && y <= 1942 ? 60 : 40, M = pilotMods(p), d = dieRoll(100, "Taran determination (23.2)", p), r = d + modsSum(M), ok = r <= need; set(ok);
    L.push(callsign(p) + ", " + RAM[c.ram] + ", determination: % " + d + modTxt(modsSum(M)) + modsTxt2(M) + " = " + r + (ok ? " ≤ " + need + ": goes on" : " > " + need + ": gives up" + (samePos(p, t) ? "; normal collision check, still stacked" : "")) + " (23.2)");
    return ok;
  }
  function ramDamage(k, p, q, L) {                                        // types 1 et 2 (23.2) ; kamikaze et type 3 : collideDamage
    const D = [k === "t1" ? [p, 1, "Engine", 3] : [p, 2, "Wings", 2], k === "t1" ? [q, 2, "Flight controls", 3] : [q, 2, "Wings", 2]];
    D.forEach(([x, n, area, per]) => {
      const R = Array.from({ length: n }, () => dieRoll(10, "ramming damage (23.2)", x)), h = R.reduce((t, v) => t + v, 0), nc = per === 3 ? Math.ceil(h / 3) : Math.floor(h / 2), ta = adcOf(x);
      L.push("  " + callsign(x) + ": " + n + "D10 (" + R.join("+") + ") = " + h + " hits, " + nc + " " + area.toLowerCase().replace(/s$/, "") + " critical" + (nc > 1 ? "s" : ""));
      x.hits = (x.hits || 0) + h; x.hitsLog = (x.hitsLog || []).concat({ turn: state.turn, n: h, by: "ramming" });
      for (let i = 0; i < nc && !x.status; i++) critEffect(x, area, { sh: null, range: 9, reroll: area === "Flight controls" }, L, 0);
      if (!x.status && ta && x.hits > ta.dmg[1]) { x.status = "destroyed"; x.killedTurn = x.downT = state.turn; x.downWhy = "collision"; L.push("  " + callsign(x) + " destroyed (" + x.hits + " hits)"); }
    });
  }

  // ---- au début et à la fin d'un mouvement (Apply, texte collé) : ennemi le plus proche, éperonnage ----
  function beforeMove(p) { if (!brkOn(p)) return null; const E = foes(p), r = Math.min(...E.map(q => totalRange(p, q))); return { r, ids: E.filter(q => totalRange(p, q) === r).map(q => q.id) }; }
  function afterMove(p, b) {
    const T = [];
    if (b && brkOn(p)) {
      const N = b.ids.map(planeById), ok = N.every(q => totalRange(p, q) > b.r), n = p.brk.n + (ok ? 1 : 0); p.brk = Object.assign({}, p.brk, { n, bad: ok ? 0 : state.turn });
      T.push("Breaking off: " + (N.length ? "range to " + N.map(callsign).join(", ") + " " + b.r + " → " + Math.min(...N.map(q => totalRange(p, q))) : "no enemy left") + (ok ? ", move " + n + " of 5" : ", not further away: the attempt fails") + " (8.4)");
    }
    const k = ramming(p); if (k && !p.status) { const ids = ramMeet(p, k).map(q => q.id); p.mvT.ram = { k, ids }; T.push("Ramming (" + RAM[k] + "): " + (ids.length ? ids.map(i => callsign(planeById(i))).join(", ") + " reached, roll it now in Combat › End of turn checks" : "no target reached") + " (23)"); }
    if (T.length && (p.logs || []).length) p.logs[p.logs.length - 1].text += "\n" + T.join("\n");
    towFollow(p);                                                // planeur remorqué (17.6, 05rh)
  }

  // ---- réglages de l'onglet Maneuver ----
  function moreExtra(p) {
    if (p.status || p.moved === state.turn || !adcOf(p) || p.gnd || flyRandom(p)) return loadExtra(p);
    const ex = loadExtra(p), on = brkOn(p), w = brkWhy(p), U = brkUnit(p), K = ramKinds(p), k = ramming(p);
    if (foes(p).length && (on || state.turn > 5 || p.brk)) ex.push('<label title="8.4: declared at the start of the move, from turn 6. Five moves ending further from the nearest enemy, with no attack on it and no pursuit. No attacks meanwhile (defensive fire and jettison allowed)">Breaking off <select data-x="brk">' +
      selOpt("", "no", on ? "1" : "") + selOpt("1", on ? "yes, " + p.brk.n + " of 5 moves done" : "start" + (U.length > 1 ? ", " + U.length + " aircraft together" : "") + (w ? " — " + w : ""), on ? "1" : "", !on && !!w) + "</select></label>");
    ex.push(...sfrExtra(p));
    if (K.length && !on) ex.push('<label title="Chapter 23: declared at the start of the move; a Taran needs a target that has already moved. Check the date and the pilots allowed by the scenario">Ramming <select data-x="ram">' + selOpt("", "no", k) + K.map(x => selOpt(x, RAM[x], k)).join("") + "</select></label>");
    return ex;
  }
  function moreChange(k, v) {
    if (k === "brk") setBreak(selected, !!v); else if (k === "ram") selected.ram = v ? { turn: state.turn, k: v } : null; else if (k === "sfr") setSfr(selected, v); else return false;
    return true;
  }
  function moreOoc(p, btn) {
    if (p.status || !adcOf(p)) return []; if (p.gnd) return gndOoc(p).concat(towOoc(p));
    const out = towOoc(p).concat(sfrOoc(p, btn)), w = p.moved !== state.turn && kamiWhy(p), s = surprised(p);
    if (s && p.moved !== state.turn) out.push('<p class="warnline">Surprised: ' + (s === "night" ? "straight and level, no gun fire, until attacked or until it sees an attacker (32.3)" : "straight ahead at cruise power or less, no change of attitude or bank, minimum VFPs, this turn" + (p.noRadio && state.turn === p.surp.t ? " and the next one if not attacked (no radio)" : "") + " (14.6)") + ".</p>");
    if (w) out.push('<p class="warnline">Optional: self-sacrifice, ' + esc(w) + " — % ≤ 40, only one roll in the game (23.1).</p>" + btn("kami", "Self-sacrifice (%)"));
    if (foes(p).length && (p.moved !== state.turn || alive().every(q => q.moved === state.turn)) && !autoBreak(p)) out.push('<p class="note">The conditions of an automatic break-off are met (8.4).</p>' + btn("leave", "Leave the battle"));
    return out;
  }
  function moreRoll(k, p) {
    if (sfrRoll(k, p)) return true;
    if (k === "kami" && kamiWhy(p)) kamiRoll(p); else if (k === "leave" && !autoBreak(p)) bailNote(p, [leaveBattle(p, "automatic break-off")], "leave"); else return false;
    return true;
  }

  // ---- capteurs de nuit (32.4) : p.nf { min, max, arc (30, 60, 90), v (0 palier, 1 shallow, 2 steep), ir, twr, fcr: "TT, TG" } ----
  const radarOut = p => count(p, "Radio out") > 0;                       // critique « radios and radar lost »
  const nfSteady = v => { const m = thisMove(v); return rateUsed(v) <= 1 && !(m && m.skf) && !isInv(v.bank) && !parseCarry(v.mcarry).dis && !pilotOutNow(v); };
  const radarIn = (v, q) => { const n = v.nf, r = totalRange(v, q), b = relBearing(v, q), h = rangeHex(v, q), d = Math.abs(q.alt - v.alt);
    return r >= n.min && r <= n.max && (b === null || Math.abs(b) <= n.arc + EPS) && d <= (n.v === 0 ? 100 * Math.ceil(h / 2) : n.v === 1 ? Math.max(100, 200 * h) : Math.max(300, 600 * h)); };
  function sensorSees(v, q) {
    const n = v.nf; if (!n || (!n.max && !n.ir) || !enemies(v, q) || !nfSteady(v)) return "";
    if (n.max && !radarOut(v) && radarIn(v, q) && !foes(v).some(x => x !== q && radarIn(v, x) && totalRange(v, x) < totalRange(v, q))) return "radar";
    return n.ir && !cloudHides(v, q) && totalRange(v, q) <= 6 && inHArc(v, v.head, (thisMove(v) || {}).fof || "", q) && inVArc(v.pitch, rangeHex(v, q), q.alt - v.alt) ? "infrared scanner" : "";
  }
  //  radar arrière : 2 à 30 hexes, lignes 04 à 08, limites verticales doublées, nez inversé ; 3D10 ≥ portée. FCR : 2D10 ≥ portée, 20 au plus
  const twrIn = (v, q) => { const b = relBearing(v, q), r = totalRange(v, q); return r >= 2 && r <= 30 && b !== null && Math.abs(b) >= 120 - EPS && inVArc(-v.pitch, rangeHex(v, q), (q.alt - v.alt) / 2); };
  const detRec = (k, v, q) => (state.det || []).find(x => x.turn === state.turn && x.k === k && x.by === v.id && x.tg === q.id);
  const fcrGuns = p => p.nf && p.nf.fcr && !radarOut(p) ? ((adcOf(p) || {}).guns || []).filter(g => isDefGun(g) && p.nf.fcr.toUpperCase().split(/[^A-Z0-9-]+/).includes(g.id.toUpperCase())) : [];
  const fcrOn = (p, g, t) => fcrGuns(p).includes(g) && !!(detRec("fcr:" + g.id, p, t) || {}).ok;
  const detected = q => (state.det || []).some(d => d.ok && d.tg === q.id && d.turn === state.turn - 1 && (v => v && !v.status && enemies(v, q))(planeById(d.by)));
  function detRoll(k, v, q) {
    if (detRec(k, v, q)) return; const n = k === "twr" ? 3 : 2, r = totalRange(v, q), D = Array.from({ length: n }, () => dieRoll(10, (n === 3 ? "tail warning radar" : "fire control radar") + " on " + callsign(q) + " (32.4)", v)), s = D.reduce((t, x) => t + x, 0), ok = s >= r;
    state.det = (state.det || []).filter(x => x.turn >= state.turn - 1).concat({ turn: state.turn, k, by: v.id, tg: q.id, ok });
    const free = ok && v.surp && v.surp.k === "night"; if (free) v.surp = null;
    bailNote(v, [callsign(v) + (n === 3 ? " tail warning radar" : " " + k.slice(4) + " fire control radar") + ": " + D.join(" + ") + " = " + s + (ok ? " ≥ " : " < ") + "range " + r + ", " + callsign(q) + (ok ? " detected" + (n === 2 ? ", may be fired on" : "") : " not detected") + (free ? "; no longer surprised" : "") + " (32.4)"], "det");
  }

  // ---- fusées éclairantes (32.3) : scen.flares [{ c, r, alt, t: tour d'allumage }] ; −100 ft par tour, 15 tours, portée 10 ----
  const flareAlt = f => f.alt - 100 * (state.turn - f.t), liveFlares = () => (state.scen.flares || []).filter(f => state.turn >= f.t && state.turn < f.t + 15 && flareAlt(f) > 0);
  const flareLit = q => liveFlares().some(f => { const x = { c: f.c, r: f.r, alt: flareAlt(f), crits: [] }; return q.alt <= x.alt && totalRange(x, q) <= 10 && !cloudHides(x, q); });
  const addFlare = (c, r, alt) => { state.scen.flares = (state.scen.flares || []).filter(f => state.turn < f.t + 15).concat({ c, r, alt, t: state.turn + 1 }); };
  const flareWhy = p => { const m = thisMove(p); return !(p.flr > 0) ? "none" : !m || p.status ? "after its move" : p.flrT === state.turn ? "one per turn" : rateUsed(p) > 2 || m.ng || m.snaps || m.anyInv || m.ooc || m.rnd || isInv(p.bank) || Math.abs(p.pitch) === 3 ? "not after these maneuvers" : ""; };
  const pathOf = p => ((p.trail || []).find(e => e.turn === state.turn) || { pts: [] }).pts.filter((x, i, A) => !i || posName(x) !== posName(A[i - 1]) || x.alt !== A[i - 1].alt);
  function dropFlare(p, i) {
    const x = pathOf(p)[i]; if (flareWhy(p) || !x) return; const f = 100 * Math.ceil(dieRoll(10, "flare fall before igniting, D5 (32.3)", p) / 2);
    p.flr--; p.flrT = state.turn; if (x.alt - f > 0) addFlare(x.c, x.r, x.alt - f);
    bailNote(p, [callsign(p) + " drops an illumination flare at " + posName(x) + (x.alt - f > 0 ? ": ignites next turn at " + altName(x.alt - f) : ": hits the ground before igniting") + " (32.3)"], "flare");
  }
  function groundFlare(h, head) {                                        // fusée tirée du sol ou d'un navire : 2D10 hexes, 2D10 + 10 centaines de ft
    const a = norm360(state.scen.north + 30 * head), n = dieRoll(10, "ground flare, range (32.3)") + dieRoll(10, "ground flare, range (32.3)"), alt = 100 * (dieRoll(10, "ground flare, height (32.3)") + dieRoll(10, "ground flare, height (32.3)") + 10);
    let x = { c: h.c, r: h.r, hex2: null }, k = 0; const o = { c: h.c, r: h.r }; while (k < 60 && hexDist(o, x) < n) { const y = stepFrom(x, a); if (!y) break; x = y; k++; }
    addFlare(x.c, x.r, alt); return "Flare: " + n + " hexes toward " + HEADINGS[head] + ", ignites next turn over " + hexName(x.c, x.r) + " at " + altName(alt);
  }

  // ---- projecteurs (32.3) : scen.sl [{ id, c, r, radar, on, t: tour d'allumage ou d'extinction, last: dernier essai, tries, tgt }] ----
  const slPos = s => ({ c: s.c, r: s.r, hex2: null, alt: 0, crits: [] }), slOn = q => (state.scen.sl || []).filter(s => s.on && s.tgt === q.id);
  const slName = s => "Searchlight " + s.id + " (" + hexName(s.c, s.r) + ")", setSl = (s, o) => { state.scen.sl = state.scen.sl.map(x => x === s ? Object.assign({}, x, o) : x); };
  function slSwitch(s) {
    if (!s.on) { setSl(s, { on: true, t: state.turn }); return slName(s) + " switched on"; }
    const d = dieRoll(10, "searchlight off, ≤ 5 (32.3)"); if (d <= 5) setSl(s, { on: false, t: state.turn, tgt: "" }); else setSl(s, { offT: state.turn }); return slName(s) + " off: D10 " + d + (d <= 5 ? " ≤ 5, dark" : ", stays lit");
  }
  function slCapture(s, q) {
    const r = totalRange(slPos(s), q), n = (s.tries || {})[q.id] || 0, M = [], add = (v, t) => { if (v) M.push({ v, t }); }; if (cloudHides(slPos(s), q)) return slName(s) + ": " + callsign(q) + " is behind the clouds";
    let t = slName(s) + " on " + callsign(q) + ": ", ok = isLit(q);
    if (ok) t += "already illuminated, captured";
    else {
      add(r > 30 ? 1 : 0, "range > 30"); add(q.speed > 5 ? 1 : 0, "speed > 5.0"); add(-n, "earlier attempts"); add(-((adcOf(q) || {}).size || 0), "size"); add(s.radar ? -2 : 0, "radar");
      const d = dieRoll(10, "searchlight capture, ≤ 2 (32.3)", q), z = d + modsSum(M); ok = z <= 2; t += "D10 " + d + modTxt(modsSum(M)) + modsTxt2(M) + " = " + z + (ok ? " ≤ 2, captured" : ", missed");
    }
    setSl(s, { last: state.turn, tries: Object.assign({}, s.tries, { [q.id]: n + 1 }), tgt: ok ? q.id : "" }); return t + " (32.3)";
  }
  const eludeWhy = q => { const m = thisMove(q); return !m ? "after its move" : q.eluT === state.turn ? "already tried" : m.jink || q.speed > 5 ? "" : "needs HT+ rates or an end speed above 5.0"; };
  function slElude(q) {
    const S = slOn(q), m = thisMove(q), M = [], add = (v, t) => { if (v) M.push({ v, t }); }; if (!S.length || eludeWhy(q)) return "";
    add(S.length - 1, "more lights"); add(q.speed > 6 ? -1 : 0, "speed > 6.0"); add(Math.min(...S.map(s => totalRange(slPos(s), q))) > 30 ? -1 : 0, "range > 30");
    const d = dieRoll(10, "eluding the searchlights (32.3)", q), z = d + modsSum(M), n = 1 + (m.jink || 0); q.eluT = state.turn; if (z <= n) S.forEach(s => setSl(s, { tgt: "" }));
    return callsign(q) + " eludes the lights: D10 " + d + modTxt(modsSum(M)) + modsTxt2(M) + " = " + z + (z <= n ? " ≤ " + n + ": back in the dark" : " > " + n + ": still captured") + " (32.3)";
  }
  const slTurn = L => (state.scen.sl || []).forEach(s => { const q = s.tgt && planeById(s.tgt); if (s.tgt && (!q || q.status || cloudHides(slPos(s), q))) { setSl(s, { tgt: "" }); if (q) L.push(slName(s) + " loses " + callsign(q)); } });

  // ---- panneau Combat › Night sensors and lights ----
  const slSel = {};
  function renderLights() {
    const out = [], b = (k, t, dis) => ' <button type="button" class="mini" data-nl="' + esc(k) + '"' + (dis ? " disabled" : "") + ">" + t + "</button>", A = alive();
    if (nightOn()) A.forEach(v => {
      const n = v.nf || {}, R = foes(v).map(q => [q, sensorSees(v, q)]).filter(x => x[1]);
      if (n.max || n.ir) out.push(NOTE(esc(callsign(v)) + " tracks: " + (R.map(x => esc(callsign(x[0])) + " (" + x[1] + ", range " + totalRange(v, x[0]) + ")").join(", ") || "nobody")));
      if (n.twr && !radarOut(v) && v.moved === state.turn) foes(v).filter(q => q.moved === state.turn && twrIn(v, q) && !detRec("twr", v, q)).forEach(q => out.push(NOTE(esc(callsign(v)) + " tail warning radar, " + esc(callsign(q)) + " at range " + totalRange(v, q) + b("twr|" + v.id + "|" + q.id, "3D10"))));
      fcrGuns(v).forEach(g => foes(v).filter(q => totalRange(v, q) <= 20 && unseenWhy(v, q) && gunCovers(v, g, q) && !detRec("fcr:" + g.id, v, q)).forEach(q => out.push(NOTE(esc(callsign(v)) + " " + g.id + " fire control radar, " + esc(callsign(q)) + " at range " + totalRange(v, q) + b("fcr:" + g.id + "|" + v.id + "|" + q.id, "2D10")))));
    });
    A.filter(p => p.flr > 0 && p === selected).forEach(p => { const w = flareWhy(p), P = pathOf(p); out.push(NOTE(esc(callsign(p)) + ", " + p.flr + " flare" + (p.flr > 1 ? "s" : "") + (w ? ": " + w : ' <select data-fl="1">' + P.map((x, i) => selOpt(i, posName(x) + " " + altName(x.alt), P.length - 1)).join("") + "</select>" + b("drop|" + p.id, "Drop a flare")))); });
    (state.scen.flares || []).filter(f => state.turn < f.t + 15 && flareAlt(f) > 0).forEach(f => out.push(NOTE("Flare over " + hexName(f.c, f.r) + (state.turn < f.t ? ", ignites next turn at " + altName(f.alt) : " at " + altName(flareAlt(f)) + ", until turn " + (f.t + 14)))));
    (state.scen.sl || []).forEach(s => { const q = s.tgt && planeById(s.tgt), can = s.on && s.t !== state.turn && s.last !== state.turn, off = s.on && state.turn > s.t + 2 && s.offT !== state.turn;
      out.push(NOTE(esc(slName(s)) + (s.radar ? ", radar" : "") + (s.on ? ", lit" : ", off") + (q ? ", holds " + esc(callsign(q)) + b("rel|" + s.id, "Release") : "") + (!s.on ? (s.t === state.turn ? "" : b("sw|" + s.id, "Switch on")) : off ? b("sw|" + s.id, "Switch off (D10)") : "") +
        (can && !q && A.length ? ' <select data-sl="' + s.id + '">' + A.map(x => selOpt(x.id, esc(callsign(x)), slSel[s.id])).join("") + "</select>" + b("cap|" + s.id, "Capture (D10)") : ""))); });
    A.filter(q => slOn(q).length).forEach(q => { const w = eludeWhy(q); out.push(NOTE(esc(callsign(q)) + " held by " + slOn(q).length + " searchlight" + (slOn(q).length > 1 ? "s" : "") + (w ? " (" + w + ")" : b("elu|" + q.id, "Elude (D10)")))); });
    $("cbNlSec").hidden = !out.length; $("cbNl").innerHTML = out.join(""); drawLights();
  }
  $("cbNl").addEventListener("change", e => { if (e.target.dataset.sl) slSel[e.target.dataset.sl] = e.target.value; });
  $("cbNl").addEventListener("click", e => {
    const b = e.target.closest("[data-nl]"); if (!b) return; const [k, x, y] = b.dataset.nl.split("|"), s = (state.scen.sl || []).find(z => String(z.id) === x), p = planeById(x); let t = "";
    if (k === "drop") dropFlare(p, +$("cbNl").querySelector("[data-fl]").value); else if (k === "sw") t = slSwitch(s); else if (k === "rel") setSl(s, { tgt: "" });
    else if (k === "cap") { const q = planeById($("cbNl").querySelector('[data-sl="' + x + '"]').value); if (q) t = slCapture(s, q); } else if (k === "elu") t = slElude(p); else detRoll(k, p, planeById(y));
    if (t) state.checks = (state.checks || []).concat({ turn: state.turn, key: "light:" + x + ":" + (state.checks || []).length, text: t });
    refresh();
  });
  const lightGroup = new THREE.Group(); world.add(lightGroup); let lightKey = "";
  function drawLights() {
    const F = liveFlares(), S = state.scen.sl || [], base = state.scen.base, y = a => Math.max(0.05, (a - base) * ftUnit), key = JSON.stringify([state.turn, base, F, S, S.map(s => { const q = planeById(s.tgt); return q ? [q.c, q.r, q.hex2, q.alt] : 0; })]);
    if (key === lightKey) return; lightKey = key; clearGroup(lightGroup);
    F.filter(f => flareAlt(f) >= base).forEach(f => { const c = hexCenter(f.c, f.r), m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); m.position.set(c.x, y(flareAlt(f)), c.z); lightGroup.add(m); });
    S.forEach(s => { const c = hexCenter(s.c, s.r), m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12), new THREE.MeshBasicMaterial({ color: s.on ? 0xfff2b0 : 0x556070 })); m.position.set(c.x, 0.06, c.z); lightGroup.add(m);
      const q = s.on && planeById(s.tgt); if (q && !q.status) { const P = posPoint(q); lightGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(c.x, 0.1, c.z), new THREE.Vector3(P.x, y(q.alt), P.z)]), new THREE.LineBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.8 }))); } });
  }

  // ---- tir frontal pendant le mouvement (10.3) : après le FP n du mouvement (opt.mid), sauf le dernier, à la vitesse de départ ----
  //  au moins une demi-vitesse de FPs depuis le dernier tir ; la cible est là où elle est (à résoudre avant qu'elle ne bouge)
  function midShot(sh, opt) {
    const m = thisMove(sh), P = (m && m.pts) || [], i = +opt.mid, x = P[i - 1], O = Object.assign({}, opt, { mid: 0 }), bad = [];
    const prev = (state.shots || []).some(s => s.turn === state.turn - 1 && s.sh === sh.id && isFixedShot(s) && oneShot(s)), need = prev ? Math.ceil((m ? m.s0 || sh.speed : 0) / 2) : 1, tm = thisMove(planeById(opt.tgt) || {});
    if (!x || i >= P.length) bad.push("head-on during the move: after any FP of the move except its last (10.3)"); else if (i < need) bad.push("head-on during the move: " + need + " FPs needed since its last shot (10.3)");
    if (m && tm && tm.seq > m.seq) bad.push("head-on during the move: the target has moved since, too late (10.3)");
    const v = x ? Object.assign({}, sh, { c: x.c, r: x.r, hex2: x.hex2, alt: x.alt, head: x.head, bank: x.b === undefined ? sh.bank : x.b, speed: m.s0 || sh.speed, mvT: Object.assign({}, m, { pts: P.slice(0, i), fof: x.trn || "" }) }) : sh;
    if (x) delete O.fof; const S = shotOf(v, O); if (x && S.tg && !S.headOn) bad.push("only head-on attacks during the move (10.3)");
    S.errs.push(...bad); if (S.notes) S.notes.push("Fired during its move, after FP " + i + ", at its start speed (10.3)"); return S;
  }
  const midList = (sh, opt) => { const m = thisMove(sh), n = ((m && m.pts) || []).length, out = []; if (!opt.tgt || !adcOf(sh)) return out; for (let i = 1; i < n; i++) { const S = shotOf(sh, Object.assign({}, opt, { mid: i, burst: sh.pq === "Recruit" ? "long" : "normal", ts: false, sight: false })); if (!S.errs.length) out.push([i, S.range]); } return out; };

  //  Réponse de la cible (10.3) : armes défensives d'abord (une attaque par note de critique, formation comprise), puis armes fixes en même
  //  temps que l'attaquant, déflexion la plus défavorable pour les deux. Tout est cochable (midNo = réponses refusées).
  const midNo = new Set(), midKey = (sh, k) => sh.id + ":" + state.turn + ":" + k;
  //  fn jouée avec l'avion sh replacé à son FP n, à sa vitesse de départ
  function atMid(sh, i, fn) {
    const m = thisMove(sh), x = m && (m.pts || [])[i - 1]; if (!x) return fn();
    const keep = {}; ["c", "r", "hex2", "alt", "head", "bank", "speed", "mvT"].forEach(k => { keep[k] = sh[k]; });
    Object.assign(sh, { c: x.c, r: x.r, hex2: x.hex2, alt: x.alt, head: x.head, bank: x.b === undefined ? sh.bank : x.b, speed: m.s0 || sh.speed, mvT: Object.assign({}, m, { pts: m.pts.slice(0, i), fof: x.trn || "" }) });
    try { return fn(); } finally { Object.assign(sh, keep); }
  }
  const midRetOpt = (sh, t, wd) => ({ tgt: sh.id, burst: t.pq === "Recruit" ? "long" : "normal", wd });
  function midResp(sh, opt) {
    const t = planeById(opt.tgt); if (!t || t.status) return [];
    return atMid(sh, +opt.mid, () => {
      const out = [], G = defGunners(t).filter(x => !defFireWhy(x.p, x.g).length && defGunOn(x.p, x.g, sh).ok);
      [...new Set(G.filter(x => x.p === t).map(x => x.g.crit))].forEach(c => {
        let sel = G.filter(x => x.p === t && x.g.crit === c); if (defOf(sh, sel, { mid: true }).errs.length) return;
        G.filter(x => x.p !== t && x.g.crit === c).forEach(x => { if (!defOf(sh, sel.concat(x), { mid: true }).errs.length) sel = sel.concat(x); });
        out.push({ k: "def" + c, sel, t: "defensive fire, " + sel.map(x => (x.p === t ? "" : callsign(x.p) + " ") + x.g.id).join(" + ") });
      });
      if (!firedFixed(t)) { const R = shotOf(t, midRetOpt(sh, t)); if (!R.errs.length) out.push({ k: "fix", t: "fixed guns, " + R.use.map(g => g.id).join(" ") + ", range " + R.range, defl: R.defl }); }
      return out.map(x => Object.assign(x, { on: !midNo.has(midKey(sh, x.k)) }));
    });
  }
  const midHtml = (sh, opt) => {
    const t = planeById(opt.tgt), L = midResp(sh, opt);
    return "Response of " + esc(callsign(t)) + " (10.3): " + (L.length ? L.map(x => '<label><input type="checkbox" data-mresp="' + esc(midKey(sh, x.k)) + '"' + (x.on ? " checked" : "") + "> " + esc(x.t) + "</label>").join(" ") : "no gun can answer") + ".";
  };
  document.addEventListener("change", e => { const k = e.target.dataset && e.target.dataset.mresp; if (!k) return; if (e.target.checked) midNo.delete(k); else midNo.add(k); refresh(); });
  function midFire(sh, opt) {
    const S0 = shotOf(sh, opt); if (S0.errs.length) return null;
    const t = S0.tg, i = +opt.mid, RL = midResp(sh, opt).filter(x => x.on), T = [], dz0 = state.dz || [];
    RL.filter(x => x.sel).forEach(x => { const rec = atMid(sh, i, () => canFire(sh) && !sh.status ? defFire(sh, x.sel, { mid: true }) : null); if (rec) { rec.mid = true; T.push(rec.text); } });
    const ret = RL.find(x => x.k === "fix"), wd = ret && (ret.defl.mult > S0.defl.mult ? ret.defl : S0.defl);      // la plus défavorable des deux
    if (!canShoot(sh)) T.push(callsign(sh) + " is shot down before it can fire (8.3)");
    else {
      //  tirs simultanés : la cible répond dans l'état où elle était avant de recevoir le tir
      const K = ["status", "killedTurn", "killedStep", "crew", "wia", "dis", "pq", "crits", "gunsOut", "jamDef", "hits", "ammo"], get = () => K.reduce((o, k) => (o[k] = t[k] === undefined ? undefined : clone(t[k]), o), {}), pre = get();
      const a = fire(sh, Object.assign({}, opt, { wd })); if (a) { a.mid = true; T.push(a.text); }
      if (ret) {
        const post = get(); Object.assign(t, clone(pre)); K.forEach(k => { if (pre[k] === undefined) t[k] = undefined; });
        const b = atMid(sh, i, () => fire(t, midRetOpt(sh, t, wd))), now = get(); Object.assign(t, post);
        const more = (x, y, z) => (z || []).concat((y || []).slice((x || []).length));
        t.gunsOut = more(pre.gunsOut, now.gunsOut, post.gunsOut); t.crits = more(pre.crits, now.crits, post.crits); t.jamDef = Object.assign({}, post.jamDef, now.jamDef); t.ammo = now.ammo;
        if (b) { b.mid = true; T.push(b.text); }
      }
    }
    const Z = (state.dz || []).filter(z => !dz0.includes(z)); Z.forEach(z => { z.mid = i; z.by = sh.id; }); if (Z.length > 1) state.dz = dz0.concat(Z[0]);                   // une seule zone de danger pour la paire
    return { text: T.join("\n\n") };
  }

  // ---- réglages : onglets Aircraft et Scenario ----
  function renderMore() {
    const p = selected, n = p.nf || {}, act = document.activeElement, set = (id, v) => { if (act !== $(id)) $(id).value = v; }, s = surprised(p);
    $("sSurp").textContent = p.surp ? "No longer surprised" : "Surprised"; $("sSurpTxt").textContent = p.surp ? (s ? "surprised, " + (s === "night" ? "until attacked or until it sees an attacker" : "turn " + p.surp.t + (p.noRadio ? " (and " + (p.surp.t + 1) + ", no radio)" : "")) : "from turn " + p.surp.t) : "";
    $("sKami").value = p.kami || ""; set("sFlr", p.flr || ""); set("sNfMin", n.min || ""); set("sNfMax", n.max || ""); $("sNfArc").value = String(n.arc || 30); $("sNfV").value = String(n.v || 0); $("sNfIr").checked = !!n.ir; $("sNfTwr").checked = !!n.twr; set("sNfFcr", n.fcr || "");
    $("sLeave").hidden = !!p.status || (mpOn() && !isRef()); set("scYear", state.scen.year || "");
    $("scSlTxt").innerHTML = (state.scen.sl || []).map(x => esc(slName(x)) + ' <button type="button" class="mini" data-sldel="' + x.id + '">Remove</button>').join(" ");
  }
  const onCh = (id, f) => $(id).addEventListener("change", e => { f(e.target, selected); refresh(); }), setNf = (p, o) => { p.nf = Object.assign({ min: 0, max: 0, arc: 30, v: 0, ir: false, twr: false, fcr: "" }, p.nf, o); };
  $("sSurp").addEventListener("click", () => { if (selected.surp) { selected.surp = null; selected.mv = null; } else setSurprise(selected); refresh(); });
  $("sLeave").addEventListener("click", () => { const p = selected; bailNote(p, [leaveBattle(p, "no pursuit by the enemy")], "leave"); refresh(); });
  onCh("sKami", (t, p) => { p.kami = t.value; }); onCh("sFlr", (t, p) => { p.flr = Math.max(0, Math.round(+t.value || 0)); });
  onCh("sNfMin", (t, p) => setNf(p, { min: Math.max(0, Math.round(+t.value || 0)) })); onCh("sNfMax", (t, p) => setNf(p, { max: Math.max(0, Math.round(+t.value || 0)) }));
  onCh("sNfArc", (t, p) => setNf(p, { arc: +t.value })); onCh("sNfV", (t, p) => setNf(p, { v: +t.value })); onCh("sNfIr", (t, p) => setNf(p, { ir: t.checked })); onCh("sNfTwr", (t, p) => setNf(p, { twr: t.checked })); onCh("sNfFcr", (t, p) => setNf(p, { fcr: t.value.trim() }));
  onCh("scYear", t => { state.scen.year = Math.max(0, Math.round(+t.value || 0)); });
  $("scSurpGo").addEventListener("click", () => { const sd = $("scSurpSide").value, L = alive().filter(p => p.side === sd); L.forEach(setSurprise); $("scMoreMsg").textContent = L.length + " aircraft surprised from turn " + Math.min(...L.map(p => p.surp.t)) + ": wings level" + (nightOn() ? ", level flight" : "") + "."; refresh(); });
  $("scSlAdd").addEventListener("click", () => { const h = parseHex($("scSlHex").value); if (h.err) { $("scMoreMsg").textContent = h.err; return; } const L = state.scen.sl || []; state.scen.sl = L.concat({ id: 1 + Math.max(0, ...L.map(s => s.id)), c: h.c, r: h.r, radar: $("scSlRad").checked, on: false, t: 0, tgt: "" }); $("scSlHex").value = ""; $("scMoreMsg").textContent = "Searchlight added: switch it on in Combat › Night sensors and lights."; refresh(); });
  $("scSlTxt").addEventListener("click", e => { const k = e.target.dataset.sldel; if (k) { state.scen.sl = state.scen.sl.filter(s => String(s.id) !== k); refresh(); } });
  $("scFlGo").addEventListener("click", () => { const h = parseHex($("scFlHex").value); $("scMoreMsg").textContent = h.err || groundFlare(h, +$("scFlDir").value); refresh(); });
  $("scFlDir").innerHTML = HEADINGS.map((h, i) => selOpt(i, h, 0)).join(""); $("scSurpSide").innerHTML = Object.keys(SIDES).map(k => selOpt(k, SIDES[k].name, "")).join("");
