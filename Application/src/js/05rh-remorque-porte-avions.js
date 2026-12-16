
  // ==== Planeurs remorqués (17.6), porte-avions à l'échelle du combat (16.3, 29.2), choix de l'armement d'une fiche — lot 43 ====

  // ---- remorquage : sur le planeur, p.tow = id du remorqueur, p.towMax = vitesse maxi de remorquage, p.light = peu chargé ----
  //  ldSt : état de charge du remorqueur, un cran de plus (12.0) ; pas au sol pendant la course de décollage (16.3, p.onG)
  const tugOf = p => { if (!p.tow) return null; const t = planeById(p.tow); return t && !t.status && t.side === p.side ? t : null; };
  const towedBy = t => t.status ? [] : state.planes.filter(q => q.tow === t.id && !q.status && q.side === t.side);
  const ldSt = p => p.onG || !towedBy(p).length ? p.load : p.load ? "overloaded" : "loaded";
  const LO_TOP = 12000;                                                                     // haut de la bande LO (17.6 : pas d'oxygène)
  function towLimits(p, R, mv, err) {
    const t = tugOf(p); if (t) err("towed by " + callsign(t) + ": it moves with it (17.6); release it to fly on its own");
    if ((isGlider(adcOf(p)) || towedBy(p).length) && (R.track || []).some(q => q.alt > Math.max(LO_TOP, p.alt))) err("gliders fly in the LO band or lower, towed or not (17.6)");
  }
  //  après le mouvement du remorqueur (Apply, texte collé) : même trajet pour le planeur, puis le câble
  function towFollow(t) {
    const G = towedBy(t), T = []; if (!G.length) return;
    const tr = (t.trail || []).find(e => e.turn === state.turn);
    G.forEach(g => {
      g.undo = JSON.stringify(UNDO_KEYS.reduce((o, k) => (o[k] = g[k] === undefined ? null : g[k], o), {}));
      Object.assign(g, { c: t.c, r: t.r, hex2: t.hex2 ? Object.assign({}, t.hex2) : null, head: t.head, alt: t.alt, speed: t.speed, half: t.half, acc: 0, pitch: t.pitch, bank: t.bank, mcarry: "", lastV: null, mv: null, moved: state.turn,
        gnd: t.gnd ? clone(t.gnd) : null, towU: t.id, mvT: t.mvT ? Object.assign(clone(t.mvT), { ram: undefined }) : null });
      g.trail = (g.trail || []).filter(e => e.turn !== state.turn && e.turn > state.turn - 3); if (tr) g.trail.push(clone(tr));
      const L = ["TURN" + pad2(state.turn), "Towed by " + callsign(t) + " (17.6)"], s = t.mvT && t.mvT.s0 !== undefined ? t.mvT.s0 : t.speed;
      if (t.status) { g.tow = ""; L.push("The tow plane is lost: in free flight"); }
      else if (g.towMax && s > g.towMax + 1e-9) { const d = dieRoll(10, "towing speed exceeded, the line breaks on ≤ 3 (17.6)", g); L.push("Speed " + fmt1(s) + " above its towing limit " + fmt1(g.towMax) + ": D10 " + d + (d <= 3 ? " ≤ 3, the tow line breaks" : ", the line holds")); if (d <= 3) g.tow = ""; }
      L.push(lineOf(g)); g.logs = (g.logs || []).filter(x => x.turn !== state.turn).concat({ turn: state.turn, text: L.join("\n") });
      T.push("Tows " + callsign(g) + (g.tow ? "" : ", tow line gone: in free flight") + " (17.6)");
    });
    if ((t.logs || []).length) t.logs[t.logs.length - 1].text += "\n" + T.join("\n");
  }
  const towUndo = t => state.planes.filter(g => g.towU === t.id && g.moved === state.turn && g.undo).forEach(undoPlane);
  function towOoc(p) {
    const t = tugOf(p), G = towedBy(p), out = [], b = (g, dis) => '<button type="button" data-tow="' + esc(g.id) + '"' + (dis ? " disabled" : "") + ">Release " + esc(callsign(g)) + "</button>";
    const late = q => q.moved === state.turn;                                               // seulement au début du tour, avant le mouvement
    if (t) out.push('<p class="note">Towed by ' + esc(callsign(t)) + ": follows its exact path (17.6)" + (late(t) ? "; it may be released at the start of the next turn" : "") + ".</p>", b(p, late(t)));
    if (G.length) out.push('<p class="note">Tows ' + esc(G.map(callsign).join(", ")) + ": counts as " + ldSt(p) + " (17.6).</p>", ...G.map(g => b(g, late(p))));
    return out;
  }
  $("mvOoc").addEventListener("click", e => {
    const b = e.target.closest("[data-tow]"), g = b && planeById(b.dataset.tow), t = g && tugOf(g); if (!t || t.moved === state.turn) return;
    g.tow = ""; g.towU = ""; g.mv = null; t.mv = t.mv || null; refresh();
  });

  // ---- porte-avions : scen.cv [{ id, name, c, r, hex2: hex arrière, head, n: hexes de pont, sp: vitesse « H/T », k: compteur, cat: catapulte,
  //  shut: [hexes de pont hors service], act: { t, id } (un seul avion par tour : 29.2) }] ; avion : p.gnd.cv, p.gnd.dk (0 = arrière) ----
  const CVSP = { "": "stopped", "1/6": "1 hex in 6 turns", "1/4": "1 hex in 4 turns", "1/3": "1 hex in 3 turns", "1/2": "1 hex in 2 turns", "2/3": "2 hexes in 3 turns" };
  const cvs = () => state.scen.cv || [], cvById = id => cvs().find(s => s.id === +id) || null, cvOf = sf => /^cv:/.test(sf || "") ? cvById(sf.slice(3)) : null;
  const cvDeck = s => { const D = [{ c: s.c, r: s.r, hex2: s.hex2 || null }]; while (D.length < s.n) { const q = stepFrom(D[D.length - 1], scr(s.head)); if (!q) break; D.push({ c: q.c, r: q.r, hex2: q.hex2 || null }); } return D; };
  const dkName = (s, i) => i < 0 ? "below deck," : i === 0 ? "stern" : i === s.n - 1 ? "bow" : "middle";
  const cvShut = (s, i) => (s.shut || []).includes(i);
  //  avions sur l'hex i du pont (p exclu), y compris en course de décollage
  const cvAt = (s, i, p) => { const q = cvDeck(s)[i]; return !q ? [] : state.planes.filter(x => x !== p && x.id !== (p || {}).id && !x.status && x.gnd && x.gnd.cv === s.id && (x.gnd.run ? posName(x) === posName(q) : x.gnd.dk === i)); };
  const cvBusy = (s, p) => s.act && s.act.t === state.turn && s.act.id !== p.id ? callsign(planeById(s.act.id) || p) : "";
  //  pourquoi l'action de pont est impossible ce tour (29.2 : un avion par tour, dans ou par des hexes vides)
  function cvWhy(p, act) {
    const s = cvById(p.gnd.cv), g = p.gnd, w = []; if (!s || g.run) return w;
    const enter = act === "taxi" && g.tx >= 2, go = act === "run" || act === "cat"; if (!enter && !go) return w;
    const b = cvBusy(s, p); if (b) w.push("one aircraft per turn may taxi a hex, land or take off on " + s.name + ": " + b + " did (29.2)");
    if (go && g.ab) w.push("its take-off was aborted: out of service (Take-off Abort Fate Table)");
    if (act === "cat") { if (g.dk !== s.n - 1 || !s.cat) w.push("not on the catapult"); if (!stepFrom(cvDeck(s)[s.n - 1] || s, scr(s.head))) w.push("map edge"); }
    const to = act === "cat" ? 0 : act === "taxi" ? g.dk + 1 : s.n - 1; if (enter && to >= s.n && !g.ab) w.push("already in the bow hex");
    for (let i = act === "run" ? g.dk : g.dk + 1; i <= Math.min(to, s.n - 1); i++) {
      if (cvShut(s, i)) w.push("the " + dkName(s, i) + " deck hex is shut down by damage"); else if (i > g.dk && cvAt(s, i, p).length) w.push("the " + dkName(s, i) + " deck hex is occupied (29.2)");
    }
    return w;
  }
  function cvChoices(p, o) {
    const g = p.gnd, s = cvById(g.cv); if (!s) return "";
    return g.ab && !g.run ? o("taxi", (g.dk === s.n - 1 ? "out of the way, below deck" : "taxi one hex forward") + (g.tx ? " (" + g.tx + " of 3 turns done)" : "")) : o("taxi", "taxi one hex forward" + (g.tx ? " (" + g.tx + " of 3 turns done)" : "")) + o("run", "start the deck run") + (g.cat && s.cat ? o("cat", "catapult launch") : "");
  }
  //  décollage raté (Take-off Abort Fate Table, Operational Tables page 1)
  function cvFate(p, L) {
    const M = [], add = (v, t) => { if (v) M.push({ v, t }); }; add({ Recruit: 15, Green: 5, Veteran: -5 }[p.pq] || 0, p.pq.toLowerCase() + " pilot"); add(p.gifted ? -10 : 0, "gifted");
    add(p.load === "overloaded" ? 10 : p.load ? 5 : 0, p.load); add(isSevere(p) ? 10 : p.hits ? 5 : 0, isSevere(p) ? "severe damage" : "damaged");
    const d = dieRoll(100, "take-off abort fate", p), r = d + modsSum(M), say = t => L.push("  Abort fate: % " + d + modTxt(modsSum(M)) + modsTxt2(M) + " = " + r + ": " + t);
    if (r <= 80) { p.gnd.ab = true; p.gnd.run = false; p.speed = 0; p.acc = 0; say("mechanical " + (r <= 50 ? "problem" : "failure") + ", out of service; it must taxi out of the way"); return; }
    say(r <= 95 ? "ditches and is lost" : r < 100 ? "crashes on take-off" : "fatal stall and crash after take-off"); Object.assign(p, { status: "crashed", downT: 0, killedTurn: state.turn, speed: 0, gnd: null });
    crashCrew(p, L, true, r >= 100); if (aboard(p).length) { leaveCrew(p); L.push("  The crew takes to the water: fate after the game in Combat › Bail outs (13.6)"); }
  }
  //  Apply d'une action de pont : course (+0.5 au départ, % ≥ 96 = raté) ou catapulte (en l'air tout de suite, mini ajustée + 0.5)
  function cvGo(p, act, was, L) {
    const g = p.gnd, s = cvById(g.cv); if (!s) return;
    if (act === "taxi" && was.tx >= 2) { g.dk = was.ab && was.dk === s.n - 1 ? -1 : Math.min(s.n - 1, was.dk + 1); g.cat = false; s.act = { t: state.turn, id: p.id, sh: (s.shut || []).slice() }; L.push(g.dk < 0 ? "Out of the way, below the deck of " + s.name : "On " + s.name + ", " + dkName(s, g.dk) + " deck hex"); cvCarry(s); }
    if (act !== "cat" && (act !== "run" || was.run)) return;
    s.act = { t: state.turn, id: p.id, sh: (s.shut || []).slice() }; landUndo(p); const d = dieRoll(100, "carrier take-off, aborted on ≥ 96 (16.3)", p);
    L.push((act === "cat" ? "Catapult launch" : "Deck run") + " from " + s.name + ": % " + d + (d >= 96 ? " ≥ 96, aborted" : ", good") + " (16.3)"); if (d >= 96) { cvFate(p, L); return; }
    if (act === "run") { p.speed += 0.5; L.push("  Into the wind: speed +0.5, now " + fmt1(p.speed)); return; }
    const B = cvDeck(s)[s.n - 1], q = stepFrom(B, scr(s.head)), m = liftOff(p); Object.assign(p, { c: q.c, r: q.r, hex2: q.hex2 || null, head: s.head, speed: (m === null ? p.speed : m) + 0.5, half: false, acc: 0, alt: groundAt(q) + 100, gnd: null, lastV: null });
    const e = p.trail.find(x => x.turn === state.turn); if (e) e.pts.push({ c: p.c, r: p.r, hex2: p.hex2, alt: p.alt, head: p.head, b: 0 }); L.push("  Airborne in front of the bow at speed " + fmt1(p.speed) + ", altitude " + altName(p.alt) + (hasGear(p) ? ", landing gear still down" : ""), lineOf(p));
  }
  //  avions garés : ils avancent et tournent avec le navire
  const cvCarry = s => { const D = cvDeck(s); state.planes.forEach(p => { const g = p.gnd; if (!g || g.cv !== s.id || g.run || p.status) return; const q = D[g.dk < 0 ? D.length - 1 : Math.min(g.dk, D.length - 1)]; Object.assign(p, { c: q.c, r: q.r, hex2: q.hex2 ? Object.assign({}, q.hex2) : null, head: s.head, alt: groundAt(q) }); }); };
  function cvTurn(L) {                                                                      // les navires avancent avant les avions (26.3)
    cvs().forEach(s => {
      const m = /^(\d)\/(\d)$/.exec(s.sp || ""); if (!m) return; const T = +m[2], k = (s.k || 0) % T; s.k = k + 1; if (+m[1] === 1 ? k !== T - 1 : k < 1) return;
      const q = stepFrom({ c: s.c, r: s.r, hex2: s.hex2 || null }, scr(s.head)), old = { c: s.c, r: s.r, hex2: s.hex2 }; if (!q) return;
      Object.assign(s, { c: q.c, r: q.r, hex2: q.hex2 || null }); if (cvDeck(s).length < s.n) { Object.assign(s, old, { sp: "" }); L.push(s.name + " stops at the map edge"); return; }
      cvCarry(s); L.push(s.name + " moves one hex, stern at " + posName(s));
    });
  }
  //  appontage (16.3) : poser dans l'hex arrière, au cap du navire ; % ≥ 96 (+10 si la vitesse n'est pas la mini ajustée exacte) = incident
  function cvLandWhy(p, s, q) {
    const w = [], b = cvBusy(s, p); if (posName(q) !== posName(cvDeck(s)[0])) w.push("touch down in the stern hex of " + s.name + ", " + posName(s)); if (q.head !== s.head) w.push("face " + HEADINGS[s.head] + " like " + s.name);
    if (cvAt(s, 0, p).length) w.push("the stern deck hex is occupied"); if (cvShut(s, 0)) w.push("the stern deck hex is shut down by damage"); if (b) w.push("one aircraft per turn on the deck: " + b + " used it (29.2)");
    return w;
  }
  function cvLandEnd(p, R, s) {
    const t = R.touch, q = R.track[t.i], v = R.s, m = R.minS, L = [], D = cvDeck(s), M = [], sig = landSig(p); landUndo(p); s.act = { t: state.turn, id: p.id, sh: (s.shut || []).slice() };
    Object.assign(p, { c: D[0].c, r: D[0].r, hex2: D[0].hex2, head: s.head, alt: groundAt(q), pitch: 0, bank: 0, acc: 0, half: false, mcarry: "", lastV: null, speed: 0 });
    L.push("Touch-down at " + posName(q) + ", speed " + fmt1(v) + ", carrier " + s.name + (t.forced.length ? ": forced landing (" + t.forced.join(", ") + ")" : "") + " (16.3)");
    if (m === null || Math.abs(v - m) > 0.01) M.push({ v: 10, t: "not at exactly " + fmt1(m) });
    const d = dieRoll(100, "carrier landing, incident on ≥ 96 (16.3)", p), r = d + modsSum(M); L.push("  Carrier landing: % " + d + modTxt(modsSum(M)) + modsTxt2(M) + " = " + r + (r >= 96 ? " ≥ 96: landing incident" : ", catches a wire"));
    let inc = r >= 96 || t.forced.length > 0; if (m !== null && v > m + 1 + 1e-9) { inc = true; L.push("  Speed above the adjusted minimum + 1.0 (" + fmt1(m + 1) + "): landing incident"); }
    if (!inc && sig.length) { const e = dieRoll(10, "significantly damaged landing, incident if > 5 (15.12)", p), x = modsSum(sig); inc = e + x > 5; L.push("  Significant damage (" + sig.map(y => y.t + (y.v ? " +" + y.v : "")).join(", ") + "): D10 " + e + modTxt(x) + " = " + (e + x) + (inc ? " > 5: landing incident" : " ≤ 5: safe")); }
    if (inc) landIncident(p, { sf: "run", forced: t.forced, cv: s }, L);
    const e = p.trail.find(x => x.turn === state.turn); if (e) e.pts = e.pts.slice(0, t.i + 1).concat({ c: p.c, r: p.r, hex2: p.hex2, alt: p.alt, head: p.head, b: 0 }); if (p.mvT) { p.mvT.pts = p.mvT.pts.slice(0, t.n); p.mvT.fof = ""; }
    if (!p.status) { const w = D5("carrier landing: turns before the wires are released, D5 (16.3)", p); p.gnd = cleanGnd({ cv: s.id, dk: 0, t: state.turn, inc, wire: state.turn + w }); L.push("  Stopped in the stern deck hex, free of the wires after " + w + " turn" + (w > 1 ? "s" : "")); }
    else { p.gnd = null; if (aboard(p).length) { leaveCrew(p); L.push("  The crew leaves the aircraft: fate after the game in Combat › Bail outs (13.6)"); } }
    L.push(lineOf(p)); return L.join("\n");
  }
  //  accident à l'appontage : pont hors service pour le combat (29.2) ; au-delà de la barrière, D5 avions de l'hex suivant touchés
  function cvCrash(p, s, r, L) {
    const sh = new Set(s.shut || []); if (r > 85) { sh.add(0); L.push("  The stern deck hex is shut down for the rest of the combat (29.2)"); }
    if (r >= 97 && r < 100) {
      sh.add(1); L.push("  Flight deck: " + dieRoll(10, "flight deck damage", p) + " hits in the " + dkName(s, 1) + " deck hex, shut down as well"); const A = cvAt(s, 1, p), n = Math.min(A.length, D5("parked aircraft hit, D5", p)); p.undo = null;
      for (let i = 0; i < n; i++) {
        const q = A.splice(dieRoll(A.length, "which parked aircraft", p) - 1, 1)[0], k = dieRoll(10, "deck crash: hits", q) + dieRoll(10, "deck crash: hits", q), a = adcOf(q); if (!q || !a) continue; q.undo = null;
        q.hits = (q.hits || 0) + k; q.hitsLog = (q.hitsLog || []).concat({ turn: state.turn, n: k, by: "deck crash" }); L.push("  " + callsign(q) + ", parked: " + k + " hits"); for (let j = 1; j <= Math.floor(k / 3); j++) applyCrit(q, { sh: null, range: 9 }, L, j);
        if (q.hits > a.dmg[1] && !q.status) { q.status = "crashed"; q.downT = 0; q.killedTurn = state.turn; L.push("  " + callsign(q) + " destroyed on the deck"); }
        if (q.status) { q.gnd = null; L.push("  Crew of " + callsign(q) + ":"); crashCrew(q, L, false, false); if (aboard(q).length) leaveCrew(q); }
      }
    } else if (r >= 100) L.push("  For the ship: a kamikaze hit on the stern hex (23.1), damage with the ship rules of the scenario");
    s.shut = [...sh];
  }
  const cvUndo = p => cvs().forEach(s => { if (s.act && s.act.id === p.id && s.act.t === state.turn) { s.shut = s.act.sh || []; s.act = null; } });

  // ---- réglages : Aircraft (armement, pont, remorque) et Scenario (porte-avions) ----
  const armTxt = a => [(a.varGuns || []).map(g => g.id + " " + g.weapon + ", ammo " + g.ammo).join("; "), !(a.varGuns || []).length && a.gunAFalt ? "attack factors after the slash for " + Object.keys(a.gunAFalt).join(", ") : "",
    a.guns.filter(g => g.ammoAlt !== undefined).map(g => g.id + " ammo " + g.ammoAlt).join(", "), (armFx(a) || []).join(", ")].filter(Boolean).join(" · ");
  function renderTowCv() {
    const p = selected, a = p.adc && adcById(p.adc), arm1 = !!a && hasArm(a), gl = isGlider(adcOf(p)), act = document.activeElement;
    $("sArmLbl").hidden = $("sArmRow").hidden = !arm1; if (arm1) { $("sArm").checked = !!p.arm; $("sArmTxt").textContent = armTxt(a); }
    $("sTowLbl").hidden = $("sTowRow").hidden = !gl;
    if (gl) { $("sTow").innerHTML = selOpt("", "free flight", p.tow || "") + state.planes.filter(q => q !== p && !q.status && q.side === p.side && adcOf(q) && !isGlider(adcOf(q))).map(q => selOpt(q.id, "towed by " + callsign(q), p.tow || "")).join(""); if (act !== $("sTowMax")) $("sTowMax").value = p.towMax || ""; $("sLight").checked = !!p.light; }
    $("sDeckLbl").hidden = $("sDeckRow").hidden = !cvs().length; const g = p.gnd, v = g && g.cv && !g.run ? g.cv + ":" + (g.cat ? "cat" : g.dk) : "";
    $("sDeck").innerHTML = selOpt("", "not on a carrier", v) + cvs().map(s => Array.from({ length: s.n }, (_, i) => selOpt(s.id + ":" + i, esc(s.name) + ", " + dkName(s, i) + " hex", v)).join("") + (s.cat ? selOpt(s.id + ":cat", esc(s.name) + ", on the catapult", v) : "") + selOpt(s.id + ":-1", esc(s.name) + ", below deck", v)).join("");
    if (!$("scCvHead").options.length) { $("scCvHead").innerHTML = HEADINGS.map((n, i) => selOpt(i, "facing " + n, "0")).join(""); $("scCvSp").innerHTML = Object.keys(CVSP).map(k => selOpt(k, CVSP[k], "1/3")).join(""); }
    const b = (s, k, t, x) => ' <button type="button" class="mini" data-cv="' + k + ":" + s.id + '"' + (x || "") + ">" + t + "</button>";
    $("scCvTxt").innerHTML = cvs().map(s => esc(s.name) + ", stern " + posName(s) + ", facing " + HEADINGS[s.head] + ", " + s.n + " deck hexes, " + CVSP[s.sp || ""] + (s.cat ? ", catapult" : "") + ((s.shut || []).length ? ", shut down: " + s.shut.map(i => dkName(s, i)).join(", ") : "") +
      b(s, "L", "Turn 30° left") + b(s, "R", "Turn 30° right") + ((s.shut || []).length ? b(s, "ok", "Deck cleared") : "") + b(s, "del", "Remove")).join("<br>");
  }
  onCh("sArm", (t, p) => {                                                                  // munitions des armes qui changent : pleines
    const b = adcOf(p), was = {}; ((b || {}).guns || []).forEach(g => { was[g.id] = g.weapon + g.ammo; }); p.arm = t.checked; p.ammo = Object.assign({}, p.ammo);
    const now = {}; ((adcOf(p) || {}).guns || []).forEach(g => { now[g.id] = g.weapon + g.ammo; }); Object.keys(p.ammo).forEach(k => { if (was[k] !== now[k]) delete p.ammo[k]; });
  });
  onCh("sTow", (t, p) => { p.tow = t.value; p.towU = ""; p.mv = null; const q = tugOf(p); if (q) Object.assign(p, { c: q.c, r: q.r, hex2: q.hex2 ? Object.assign({}, q.hex2) : null, head: q.head, alt: q.alt, speed: q.speed, pitch: q.pitch, bank: q.bank, half: q.half, acc: 0, mcarry: "", gnd: q.gnd ? clone(q.gnd) : null }); });
  onCh("sTowMax", (t, p) => { p.towMax = clamp(Math.round((+t.value || 0) * 2) / 2, 0, 15); }); onCh("sLight", (t, p) => { p.light = t.checked; });
  onCh("sDeck", (t, p) => {
    const [id, k] = t.value.split(":"), s = cvById(id), on = p.gnd ? p.gnd.on : 0; if (!s) { if (p.gnd) setGnd(p, ""); return; }
    setGnd(p, on < 0 ? "off" : "on"); Object.assign(p.gnd, { on, cv: s.id, dk: k === "cat" ? s.n - 1 : +k, cat: k === "cat" }); cvCarry(s);
  });
  $("scCvAdd").addEventListener("click", () => {
    const h = parseHex($("scCvHex").value), m = $("scCvMsg"); if (h.err) { m.textContent = h.err; return; }
    const s = { id: 1 + Math.max(0, ...cvs().map(x => x.id)), name: $("scCvName").value.trim() || "Carrier", c: h.c, r: h.r, hex2: null, head: +$("scCvHead").value, n: +$("scCvN").value, sp: $("scCvSp").value, k: 0, cat: $("scCvCat").checked, shut: [], act: null };
    if (cvDeck(s).length < s.n) { m.textContent = "The ship does not fit on the map there."; return; } state.scen.cv = cvs().concat(s); $("scCvHex").value = $("scCvName").value = ""; m.textContent = s.name + " added."; refresh();
  });
  $("scCvTxt").addEventListener("click", e => {
    const k = (e.target.dataset.cv || "").split(":"), s = cvById(k[1]); if (!s) return;
    if (k[0] === "del") { state.scen.cv = cvs().filter(x => x !== s); state.planes.forEach(p => { if (p.gnd && p.gnd.cv === s.id) p.gnd = Object.assign({}, p.gnd, { cv: 0, cat: false }); }); } else if (k[0] === "ok") s.shut = [];
    else { const h = s.head, x2 = s.hex2; s.head = (s.head + (k[0] === "L" ? 11 : 1)) % 12; if (s.hex2 && !sideHeadingOk(s)) s.hex2 = null; if (cvDeck(s).length < s.n) { s.head = h; s.hex2 = x2; $("scCvMsg").textContent = "No room to turn: map edge."; return; } cvCarry(s); }
    refresh();
  });
  const cvGroup = new THREE.Group(); world.add(cvGroup); let cvKey = "";
  function drawCv() {
    const base = state.scen.base, key = JSON.stringify([base, state.scen.ground, cvs().map(s => [s.c, s.r, s.hex2, s.head, s.n, s.shut])]); if (key === cvKey) return; cvKey = key; clearGroup(cvGroup);
    cvs().forEach(s => { const D = cvDeck(s).map(posPoint), y = Math.max(0.03, (groundAt(s) - base) * ftUnit); if (D.length < 2) return; const u = { x: D[1].x - D[0].x, z: D[1].z - D[0].z }, w = Math.hypot(u.x, u.z);
      D.forEach((q, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.06, 0.5), new THREE.MeshBasicMaterial({ color: cvShut(s, i) ? 0x8c4a3a : i ? 0x5d666e : 0x6f7880 })); m.position.set(q.x, y, q.z); m.rotation.y = -Math.atan2(u.z, u.x); cvGroup.add(m); });
      const b = D[D.length - 1], k = new THREE.Mesh(new THREE.ConeGeometry(0.25, w * 0.4, 3), new THREE.MeshBasicMaterial({ color: 0x5d666e })); k.position.set(b.x + u.x * 0.68, y, b.z + u.z * 0.68); k.rotation.set(0, -Math.atan2(u.z, u.x), -Math.PI / 2, "YXZ"); cvGroup.add(k); });
  }
