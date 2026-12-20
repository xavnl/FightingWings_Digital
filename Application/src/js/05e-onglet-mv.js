  // ================= Onglet Maneuver : le tour de l'avion sélectionné (règles FW 3.5 à 7.0) =================
  //  En haut : puissance, transition (FATT), changement d'altitude optionnel (OC), fin du mouvement ; au milieu : les lignes
  //  (HFPs, VFPs, action) ; en bas : accel / decel, ligne de fin, « Apply end of turn » (barre collée en bas du panneau).
  const ACTS = [["fly", "Fly straight"], ["rollL", "Roll left"], ["rollR", "Roll right"], ["snapL", "Snap roll left"], ["snapR", "Snap roll right"],
    ["turn", "Turn (bank side)"], ["ngturn", "NG turn (away from bank)"], ["slipL", "Slip left (set-up)"], ["slipR", "Slip right (set-up)"],
    ["skid", "Skid (set-up)"], ["skidturn", "Skid with facing (set-up)"], ["exec", "Execute slip / skid"], ["rv", "Reversal (FATT « RV », 0 FP)"],
    ["free", "Free facing (6.6, 0 FP)"], ["tstall", "Turn stall (4.6)"]];
  let lastR = null;
  const opt = (v, t, sel, dis) => '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? " selected" : "") + (dis ? " disabled" : "") + ">" + esc(t) + "</option>";
  const isVertEnd = R => R && (R.endAtt === 3 || R.endAtt === 9);
  function facOpts(L, R) {
    if (L.act === "turn" || L.act === "ngturn") return [[0, "no facing (extend)"], [1, "30°"], [2, "60°"], [3, "90°"]];
    if (L.act === "rv") return [[5, "150° (banked)"], [4, "120° (banked)"], [6, "180° (LV / IV)"]];
    if (L.act === "exec") return [[1, "with facing change (skid)"], [0, "no facing change"]];
    if (/^(roll|snap)/.test(L.act || "") && isVertEnd(R)) return [[0, "no vertical roll facing"], [1, "VR 30°"], [2, "VR 60°"], [3, "VR 90°"]];
    return null;
  }
  function lineRow(L, i, R) {
    const fo = facOpts(L, R), vr = /^(roll|snap)/.test(L.act || "") && isVertEnd(R);
    const rates = L.act === "ngturn" ? RATES.slice(0, 4) : RATES;
    const rollTurn = L.act === "rollL" || L.act === "rollR";    // 5.2 : ces FPs de roulis peuvent aussi démarrer / continuer un virage
    const ts = L.act === "tstall", off = ts ? ' disabled data-auto="1" title="Computed by the page (4.6.1)"' : "";
    return '<tr data-i="' + i + '"><td>' + (i + 1) + '</td><td><input data-k="h" type="number" min="0" step="1" value="' + (L.h || 0) + '"' + off + "></td>" +
      '<td><input data-k="v" type="number" min="0" step="1" value="' + (L.v || 0) + '"' + off + "></td>" +
      '<td><select data-k="act">' + ACTS.map(([v, t]) => opt(v, t, L.act || "fly")).join("") + "</select>" +
      (L.act === "turn" || L.act === "ngturn" ? ' <select data-k="rate">' + rates.map(r => opt(r, (L.act === "ngturn" ? "NG " : "") + r, L.rate || "EZ")).join("") + "</select>" :
       rollTurn ? ' <select data-k="rate" title="Rolling between LB/IL or RB/IR: these FPs may also start or continue a turn in the direction of the bank (5.2)">' +
         opt("", "no turn", L.rate || "") + RATES.map(r => opt(r, "+ " + r + " turn", L.rate || "")).join("") + "</select>" : "") + "</td>" +
      "<td>" + (ts && !L.slip && !R.tsNeed && !parseCarry(selected.mcarry).ts ? '<select data-k="rate" title="The illegal turn that starts the turn stall: its first decel is paid, the turn is lost (4.6)">' + (R.tsRates || []).map(r => opt(r, "by a " + r + " turn", L.rate || "")).join("") + "</select>" : "") +
      (L.act === "exec" ? '<select data-k="drop" title="Slip with the wings banked: you may lose 100 ft, with normal dive accel (5.4)">' + opt("", "same altitude", L.drop ? "1" : "") + opt("1", "slip: lose 100 ft", L.drop ? "1" : "") + "</select> " : "") +
      (fo ? '<select data-k="fac">' + fo.map(([v, t]) => opt(v, t, L.fac === undefined ? fo[0][0] : L.fac)).join("") + "</select>" : "") +
      (L.act === "rv" && (selected.bank === 0 || selected.bank === 3) ? ' <select data-k="dir" title="LV / IV: either rotation direction, no effect on heading but may shift which side of a hex side the aircraft ends on (6.4.1)">' +
        opt("R", "turn right", L.dir === "L" ? "L" : "R") + opt("L", "turn left", L.dir === "L" ? "L" : "R") + "</select>" : "") +
      (L.act === "turn" || L.act === "ngturn" || (rollTurn && L.rate) ? ' <select data-k="tiff" title="Transition of 2+ steps into/through/out of steep or vertical: one 30° of this turn is free, no decel (6.6)">' +
        opt("", "normal", L.tiff ? "1" : "") + opt("1", "TIFF: 30° free (6.6)", L.tiff ? "1" : "") + "</select>" : "") +
      (rollTurn && L.rate && !vr ? '<select data-k="tfac" title="Facing change of the turn made while rolling (5.2)">' + [[0, "no facing (extend)"], [1, "30°"], [2, "60°"], [3, "90°"]].map(([v, t]) => opt(v, t, L.tfac || 0)).join("") + "</select>" +
        ' <select data-k="rn" title="FPs of this line that also count for the roll (5.2)">' + [[0, "roll: all FPs"], [1, "roll: last FP"], [2, "roll: last 2 FPs"], [3, "roll: last 3 FPs"], [-1, "roll: first FP"], [-2, "roll: first 2 FPs"], [-3, "roll: first 3 FPs"]].map(([v, t]) => opt(v, t, L.rn || 0)).join("") + "</select>" : "") +
      (vr ? ' <select data-k="keep">' + opt("", "keep new bank", L.keep || "") + opt("back", "back to old bank", L.keep || "") + "</select>" : "") + "</td>" +
      '<td class="mvtxt" data-txt></td><td><button type="button" class="mini" data-del="' + i + '" title="Remove this line">✕</button></td></tr>';
  }
  const ruleTxt = (R) => {
    const r = R.rule || { vLo: 0, vHi: 0 };
    return (r.vLo === r.vHi ? r.vLo + " VFP" + (r.vLo === 1 ? "" : "s") : r.vLo + " to " + r.vHi + " VFPs") + (R.vDir > 0 ? " up" : R.vDir < 0 ? " down" : "") +
      (r.first && r.first.n ? ", first " + r.first.n + " FP" + (r.first.n > 1 ? "s" : "") + " as " + (r.first.type === "H" ? "HFPs" : "VFPs") : "");
  };
  // moteurs (4.1, 11.3) : arrêt (D10 ≤ 7, un essai par tour), hélice en drapeau (multimoteur, un essai par moteur, une hélice par tour),
  //  réglage à part d'un moteur (multimoteur) ; p.eng[i] = { off, so, fe, ft }, jamais annulé par Undo (dés déjà jetés)
  const canFeather = p => engCount(p) > 1 && !/fixed[- ]pitch|(?:2|two)[- ]pitch|non[- ]?feather/i.test((adcOf(p) || {}).notes || "");
  let engOpen = false;
  function engPanel(p, mv) {
    const E = engState(p), n = E.length, hurt = (p.crits || []).some(c => /fire|leak|Power loss|Engine seizes|Smoldering/i.test(c)), G = p.eng || {};
    if (n === 1 && !hurt && !G[1]) return "";
    const busy = p.moved === state.turn || pilotGone(p), tried = Object.keys(G).some(i => G[i].so && G[i].so.turn === state.turn), fed = Object.keys(G).some(i => G[i].ft && G[i].ft.turn === state.turn && G[i].ft.d <= 7);
    const btn = (k, i, t, off) => ' <button type="button" data-eng="' + k + ":" + i + '"' + (off ? ' disabled data-auto="1"' : "") + ">" + t + "</button>";
    const rows = E.map(e => {
      const g = G[e.i] || {}, crits = (p.crits || []).filter(c => n === 1 ? /fire|leak|Smoldering/i.test(c) && !/fuel/i.test(c) : c.endsWith("(E" + e.i + ")") && !/Power loss|Engine seizes/.test(c)).map(critBase);
      const st = e.seized ? "seized" : e.loss >= 5 ? "disabled" : e.shut ? "shut down" : g.off ? "running, stops next turn" : "running" + (e.loss ? ", " + e.loss + " power step" + (e.loss > 1 ? "s" : "") + " lost" : "");
      const prop = e.out ? (e.feath ? ", propeller feathered" : e.wind ? ", windmilling (2 decel)" + (g.fe ? ", feathered next turn" : g.ft ? " for good" : "") : "") : "";
      let s = "<p><b>" + esc(engName(p, e).replace(/^e/, "E")) + "</b>: " + st + prop + (crits.length ? " · " + esc(crits.join(", ")) : "");
      if (n > 1 && !e.out) s += ' <select data-x="eng" data-e="' + e.i + '"' + (e.jam ? ' disabled data-auto="1"' : "") + ">" + opt("", "power as chosen above", e.choice) + opt("cruise", "this engine at cruise", e.choice) + opt("idle", "this engine at idle", e.choice) + "</select>";
      if (!e.out && !g.off) s += btn("off", e.i, "Shut off (D10 ≤ 7)", busy || tried);
      if (e.out && e.wind && canFeather(p) && !e.seized && !g.ft) s += btn("fe", e.i, "Feather propeller (D10 ≤ 7)", busy || fed);
      return s + "</p>";
    }).join("");
    return '<details data-engbox' + (engOpen || hurt || engText(p) ? " open" : "") + "><summary>Engines (11.3)" + (unbAdd(p) ? ": unbalanced power, minimum speeds +" + fmt1(unbAdd(p)) : "") + "</summary>" + rows +
      "<small>A shut off engine never restarts. One shut off attempt per turn." + (n > 1 ? " One feathering attempt per engine. With an engine out on one wing, idling an engine on the other wing balances the power." : "") + "</small></details>";
  }
  const autoNow = R => R.stall || R.spin || R.comp || R.hh || R.random || R.ground || R.oocNeed;
  function renderMv() {
    const p = selected, a = adcOf(p); let R = simulate(p);
    // turn stall reporté ou forcé : toujours la première ligne du mouvement (4.6.1)
    if (R.tsFirst && p.moved !== state.turn) { const o = planOf(p); o.lines = [{ h: 0, v: 0, act: "tstall" }].concat(o.lines.filter(L => L.act !== "tstall")); R = simulate(p); }
    const mv = R.random ? R.mvUsed : R.powerLock !== undefined ? Object.assign({}, planOf(p), { power: R.powerLock }) : planOf(p);   // vol au hasard, manette bloquée
    lastR = R;
    $("mvTurn").textContent = "Game turn " + state.turn + (state.scen.len ? " / " + state.scen.len : "") + " · moved " +
      alive().filter(q => q.moved === state.turn).length + " / " + alive().length;
    $("mvStart").textContent = lineOf(p);
    const sp = R.s, info = [];
    info.push("<b>" + R.fps + " FP" + (R.fps > 1 ? "s" : "") + "</b> to play (speed " + fmt1(sp) + (p.half ? ", half FP carried" : "") + ")" + (ldSt(p) ? " · " + ldSt(p) : ""));
    info.push("band <b>" + R.band + "</b> · max attainable " + (R.maxL === null || R.maxL === undefined ? "–" : fmt1(R.maxL)) + " · adj. min " + (R.minS === null || R.minS === undefined ? "–" : fmt1(R.minS) + (a && slatLevel(p) ? " (" + fmt1(stallMin(p, R.band)) + " on the slats)" : "")) +
      " · safe dive " + (R.maxD === null || R.maxD === undefined ? "–" : fmt1(R.maxD)));
    if (!R.spin) info.push("attitude <b>" + attLabel(R.sPos, R.sInv) + "</b>" + (R.trans ? " → <b>" + esc(attLabel(R.trans.endPos, invSide(R.trans.endPos) || ((R.trans.endPos === 3 || R.trans.endPos === 9) && R.sInv !== !!R.trans.e.rv))) + "</b>" : "") +
      ": " + ruleTxt(R) + (R.mc ? " · MC " + (R.mc > 0 ? "+" : "−") + Math.abs(R.mc) + " ft" : "") + (R.pureV ? " · pure vertical flight" : ""));
    if (a && !R.spin) info.push("banking FPs " + bankNeed(p, sp, "L") + (a.bankFPsR && bankSides(a) ? " L / " + bankNeed(p, sp, "R") + " R" : "") + " per bank step · side slip FPs " + slipNeed(p, sp));
    // tableau des virages à la vitesse de départ (5.2) : FPs par 30°, total pour 60° / 90°, decel par 30°
    $("mvTurnsWrap").hidden = !a || !!R.spin;
    if (a && !R.spin) {
      $("mvTurnsCap").textContent = "Turns at start speed " + fmt1(sp) + (R.chartS !== sp ? " (Turn Chart read at speed " + fmt1(R.chartS) + ": " + R.steepBonus + ")" : "") +
        " · a turn starts once the aircraft is banked toward it";
      const fpsFor = (E, n) => E.deg ? Math.ceil(n * 30 / E.deg) : Math.ceil(n / 2) * E.req[0] + Math.floor(n / 2) * E.req[E.req.length - 1];   // « 2-1 » : 2, 1, 2, 1… (5.2)
      $("mvTurns").innerHTML = RATES.map(r => {
        const E = chartEntry(R.chartS, r), m = r === "EZ" ? 0 : rateMin(p, R.band, r, false);
        const ok = E && m !== null && sp >= m, dr = decelRate(r, sp), d = turnDecel(p, dr) + lowExtra(p, R.band, r, sp, false);
        const per = !E ? "NA" : E.deg ? "1 FP = up to " + E.deg + "°" : E.req.length > 1 ? E.req[0] + ", then " + E.req[1] + ", then " + E.req[0] + "…" : String(E.req[0]);
        const why = m === null ? "not listed" : !E ? "NA at this speed" : "below min speed";
        return '<tr' + (ok ? "" : ' class="dim"') + "><td>" + r + "</td><td>" + (m === null ? "–" : fmt1(m)) + "</td>" +
          (ok ? "<td>" + per + "</td><td>" + fpsFor(E, 2) + "</td><td>" + fpsFor(E, 3) + "</td><td>" + num(d) + (dr !== r ? " <small>(" + dr + ")</small>" : "") + "</td>"
            : '<td colspan="4" style="text-align:left">' + why + "</td>") + "</tr>";
      }).join("");
    }
    const cs = parseCarry(p.mcarry);
    if (cs.turn || cs.cyc || cs.roll || cs.slip) info.push("carried: " + carryText(Object.assign({}, cs, { notes: [], idle: false, ng: 0, dd: 0, comp: 0, gloc: 0, ts: 0, conf: false })));
    if (a && engText(p)) info.push(esc(engText(p)));
    if (cs.ts) info.push("turn stall: <b>" + cs.ts + " FP" + (cs.ts > 1 ? "s" : "") + "</b> left to play first");
    $("mvInfo").innerHTML = info.join("<br>");
    // puissance (4.1) : Military (> 1/3 à toute), Emergency, Cruise (0 à 1/3), Idle
    const pm = R.pmax === null || R.pmax === undefined ? 0 : R.pmax, third = R.cruiseMax || 0;
    const pw = [opt("max", "Military, max (" + num(pm) + ")", mv.power)];
    if (R.pemer !== null && R.pemer !== undefined) pw.push(opt("emer", "Emergency (" + num(R.pemer) + ")", mv.power));
    if (R.boostInfo) pw.push(opt("boost", "Emergency with " + R.boostInfo.kind + (R.boostInfo.ok ? " (" + num(R.boostInfo.v) + ")" : ": " + R.boostInfo.why), mv.power, !R.boostInfo.ok && mv.power !== "boost"));
    for (let v = pm - 0.5; v > third + 1e-9; v -= 0.5) pw.push(opt(String(v), "Military " + num(v), mv.power));
    for (let v = third; v >= 0; v -= 0.5) pw.push(opt(String(v), "Cruise " + num(v), mv.power));
    pw.push(opt("idle", noProp(a) ? "Idle" : "Idle (speed −0.5)", mv.power));
    $("mvPower").innerHTML = pw.join("");
    $("mvPower").disabled = !!R.sfr || R.powerLock !== undefined || (!!R.ground && R.ground !== "run");
    if (R.powerLock !== undefined) $("mvPower").value = String(R.powerLock);
    // transitions (FATT) depuis l'attitude de départ
    const tr = [opt("keep", "None (stay " + attLabel(R.sPos || 0, R.sInv) + ")", mv.trans || "keep")];
    ["pull", "push"].forEach(d => {
      const L = (R.opts || []).filter(o => o.dir === d);
      if (L.length) tr.push('<optgroup label="' + (d === "pull" ? "Pull (FATT 1, nose up)" : "Push (FATT 2, nose down)") + '">' + L.map(o =>
        opt(o.id, (d === "pull" ? "Pull " : "Push ") + o.e.label + " → " + attLabel(o.endPos, invSide(o.endPos) || ((o.endPos === 3 || o.endPos === 9) && R.sInv !== !!o.e.rv)) + ": " + o.e.code + (o.ok ? "" : " — " + (o.slow ? "turn stall: " : "") + o.why), mv.trans, !o.ok && !o.slow && mv.trans !== o.id)).join("") + "</optgroup>");
    });
    $("mvPitch").innerHTML = tr.join("");
    $("mvPitch").disabled = !!(R.ground || R.stall || R.spin || R.comp || R.recovered || R.hammerhead || R.random || R.sfr);
    // OC (6.1.3)
    const ocs = []; for (let v = R.ocUp || 0; v >= -(R.ocDn || 0); v -= 100) ocs.push(v);
    $("mvOc").innerHTML = ocs.map(v => opt(String(v), v ? (v > 0 ? "+" : "−") + Math.abs(v) + " ft" : "None", String(R.ocForced ? -(R.ocDn || 0) : (mv.oc || 0)))).join("");
    $("mvOc").disabled = !!R.ocForced || !!R.random || !!R.ground; $("mvEndM").disabled = !!R.random || !!R.ground || !!R.sfr;
    const ends = [["", "None"], ["or180", "Optional reverse 180° (LV / IV)"], ["or150", "Optional reverse 150° (banked)"], ["or120", "Optional reverse 120° (banked)"], ["fh", "Free HFP (pure vertical)"]];
    $("mvEndM").innerHTML = ends.map(([v, t]) => opt(v, t, mv.freeH ? "fh" : (mv.end || ""))).join("");
    // réglages en plus : correction après virage NG / inversé, aérofreins, attitude de sortie de vrille
    const ex = [];
    if (a && !p.status && !p.gnd && p.moved !== state.turn) { const bd = p.bailDecl && p.bailDecl.turn === state.turn ? (p.bailDecl.all ? "all" : "crew") : "", multi = crewNames(p).length > pilotIdxs(p).length;
      ex.push('<label title="13.5: announced at the start of the move, rolled in the Combat Phase; if the pilot leaves, the aircraft flies randomly">Bail out <select data-x="bail">' + opt("", "no", bd) + (multi ? opt("crew", "crew, pilots stay", bd) : "") + opt("all", multi ? "everybody" : "yes", bd) + "</select></label>"); }
    if (R.fixNeed) ex.push('<label title="5.5, 5.9">After ' + esc(R.fixNeed) + ' <select data-x="fix">' + opt("nose", "nose one step toward the earth", mv.fix || "nose") + opt("alt", "lose 100 ft per 30°", mv.fix || "nose") + "</select></label>");
    if (a && /dive brakes/i.test(a.notes || "")) ex.push('<label title="4.2: 5 to 10 decel, declared at the start of the move">Dive brakes (kept until you close them) <select data-x="brakes">' +
      [0, 5, 6, 7, 8, 9, 10].map(v => opt(String(v), v ? v + " decel" : "closed", String(mv.brakes || 0))).join("") + "</select></label>");
    if (R.mc && !autoNow(R) && Math.abs(p.pitch) > 0) ex.push('<label title="6.1.3: all at once, or 1 or 2 increments per FP from the first FP">Mandatory altitude change <select data-x="mcc">' + opt("0", "all at the start", String(mv.mcc || 0)) + opt("1", "100 ft per FP", String(mv.mcc || 0)) + opt("2", "200 ft per FP", String(mv.mcc || 0)) + "</select></label>");
    if (a) { const ep = engPanel(p, mv); if (ep) ex.push(ep); }
    if (p.load === "loaded") ex.push('<label title="12.0: +1 to bank and slip / skid FPs"><input type="checkbox" data-x="wingLoad"' + (p.wingLoad ? " checked" : "") + "> At least half the load is under the wings (+1 bank / slip FP)</label>");
    if (R.oocNeed === "stall" && !mv.ooc && mayForceSpin(p)) ex.push('<label title="4.5: pilot modifiers reversed, +20 to the roll"><input type="checkbox" data-x="dspin"' + (mv.dspin ? " checked" : "") + "> Deliberate spin: try to enter a spin</label>");
    if (cs.spin) ex.push('<label title="4.5.2">On spin recovery <select data-x="rec">' + opt("STD", "steep dive", mv.rec || "STD") + opt("VD", "vertical dive", mv.rec || "STD") + "</select></label>");
    if (a && hasFlaps(p) && !R.random) {
      const fOpts = [["", "up / retracted"]];
      if (hasMvrFlaps(p)) fOpts.push(["mvr", "maneuver (combat)"]);
      fOpts.push(["land", "landing"]);
      ex.push('<label title="5.8.1, 16.3.1">Flaps <select data-x="flaps">' + fOpts.map(([v, t]) => opt(v, t, mv.flaps || "")).join("") +
        '</select> (raising a setting: benefit from next turn; lowering: benefit lost now; decel while deployed or transiting, more in landing setting)</label>');
    }
    if (a && gearTrail(p)) ex.push("<span>Landing gear trailing (gear / flap systems hit): −1/3 max attainable speed, 1/2 start speed in decel</span>");
    else if (a && gearJammed(p)) ex.push("<span>Landing gear jammed " + (p.gear === "down" ? "down" : "up") + "</span>");
    else if (a && hasGear(p) && !R.random && !R.ground) ex.push('<label title="16.3.1">Landing gear <select data-x="gear">' + [["", "up"], ["down", "down"]].map(([v, t]) => opt(v, t, mv.gear || "")).join("") +
      '</select> (−1/3 max attainable speed and heavy decel while down or transiting; only flaps or gear may transit the same turn)</label>');
    if (cs.hh && !mv.hhRoll) ex.push('<label title="7.0">Hammerhead: bank on success <select data-x="hhBank">' + [0, 1, 2, 3, -2, -1].map(b => opt(String(b), BANKS[b], String(mv.hhBank === undefined ? 0 : mv.hhBank))).join("") + "</select></label>");
    if (R.hhOk) ex.push('<label title="7.0"><input type="checkbox" data-x="hh"' + (mv.hh ? " checked" : "") + '> Declare Hammerhead at end of this move (vertical climb at adjusted min speed ± 0.5)</label>');
    if (mv.end === "or180") ex.push('<label title="6.4.1: LV / IV, either rotation direction, no effect on heading but may shift which side of a hex side the aircraft ends on">Reversal direction <select data-x="endDir">' +
      opt("R", "turn right", mv.endDir === "L" ? "L" : "R") + opt("L", "turn left", mv.endDir === "L" ? "L" : "R") + "</select></label>");
    ex.push(...moreExtra(p));                                    // rupture du combat, éperonnage (05rc)
    $("mvExtra").innerHTML = ex.join(""); $("mvExtra").hidden = !ex.length;
    // lignes : refaites seulement si leur nombre ou leurs actions changent (sinon la saisie en cours garde le curseur)
    const sig = mv.lines.map(L => (L.act || "fly") + (L.rate || "") + (L.tfac || "") + (L.rn || "")).join("|") + (isVertEnd(R) ? "v" : "");
    const tb = $("mvLines");
    if (tb.dataset.sig !== sig || tb.dataset.pid !== p.id) { tb.innerHTML = mv.lines.map((L, i) => lineRow(L, i, R)).join(""); tb.dataset.sig = sig; tb.dataset.pid = p.id; }
    Array.from(tb.rows).forEach((tr2, i) => {
      const x = R.lines[i], L = mv.lines[i];
      tr2.querySelectorAll("input[data-k]").forEach(inp => { if (document.activeElement !== inp) inp.value = (L.act === "tstall" && x ? x : L)[inp.dataset.k] || 0; });
      tr2.querySelector("[data-txt]").innerHTML = x ? esc(x.note) + x.errs.map(e => '<span class="neg"><br>' + esc(e) + "</span>").join("") : "";
    });
    const autoMove = !!(R.stall || R.spin || R.comp || R.hh || R.random || R.ground);
    $("mvNoLines").hidden = mv.lines.length > 0 || autoMove;
    // décrochage / vrille / piqué dangereux / compressibilité : jets au percentile, mouvement joué par la page
    const btn = (id, t) => '<button type="button" data-ooc="' + id + '">' + t + "</button>";
    const M = (L) => modTxt(modsSum(L)) + modsTxt2(L);
    const oo = [];
    if (p.status) oo.push('<p class="warnline">' + esc(callsign(p)) + " is " + p.status + ": removed from play.</p>");
    oo.push(...moreOoc(p, btn));
    if (R.oocNeed === "stall" && !mv.ooc) oo.push('<p class="warnline">Start speed below the adjusted minimum: stall, % dice' + esc(M(stallMods(p, mv, cs, false))) + " (≥ 60: spin, 4.5).</p>" + btn("stall", "Stall / spin check (%)"));
    if (R.wallowNeed && !mv.wallow) oo.push('<p class="warnline">Flying on the slats below the adjusted minimum speed: D5 extra decel (5.8).</p>' + btn("wallow", "Wallowing (D5)"));
    if (R.cabNeed && !mv.cab) oo.push('<p class="warnline">Control cables jamming: D10 before moving, odd = TT rates or less, even = no effect.</p>' + btn("cab", "Cables (D10)"));
    if (R.tsOffer && !mv.ts && !R.tsRoll && !autoNow(R)) oo.push('<p class="warnline">' + (R.tsOffer.ng ? "NG " : "") + R.tsOffer.rate + (R.tsOffer.tr ? " transition" : " turn") + " below its minimum speed. Correct the move, or fly the mistake: the action is lost, its first decel is kept, and the aircraft turn stalls (4.6).</p>" + btn("tsgo", "Fly it as a turn stall (rolls the dice)"));
    if (R.tsRoll) oo.push('<p class="warnline">Turn stall' + (R.tsNeed ? " (" + esc(R.tsNeed) + ")" : ", deliberate") + ": D5" + modTxt(tsMod(p)) + " FPs out of control, D10 odd = roll left, even = right, D5 FPs of stall-rolling (4.6.1). Choose the power first.</p>" + btn("ts", "Turn stall (D5, D10, D5)"));
    if (R.rndNeed) oo.push('<p class="warnline">' + (t => t[0].toUpperCase() + t.slice(1))(rndWho(p)) + ': the page flies the aircraft with the Random Flight Table, one D10 each for attitude, bank' + (p.bank && p.bank !== 3 ? " and turn" : "") + " (5.7.1).</p>" + btn("rnd", "Random flight (D10)"));
    if (R.oocNeed === "recover" && !mv.ooc && pilotGone(p)) oo.push('<p class="warnline">Spinning, pilot unconscious: no recovery attempt (4.5.2, 5.7).</p>' + btn("recover", "Continue the spin"));
    else if (R.oocNeed === "recover" && !mv.ooc) oo.push('<p class="warnline">Spinning: spin recovery, % dice' + esc(M(stallMods(p, mv, cs, true))) + " (≤ 50: recovered, 4.5.2). Choose the power first.</p>" + btn("recover", "Spin recovery (%)"));
    if (R.ddNeed && !mv.dd) oo.push('<p class="warnline">Start speed above the adjusted safe dive speed: % dice' + esc(M(R.ddMods || [])) + " (≥ 95: destroyed, 4.7).</p>" + btn("dd", "Dangerous dive (%)"));
    if (R.compNeed && !mv.comp) oo.push('<p class="warnline">' + (R.compNeed === "recover" ? "Compressibility: recovery, % dice" : "Transonic above the max level speed: compressibility, % dice") + esc(M(R.compMods || [])) +
      (R.compNeed === "recover" ? " (≤ 50: recovered, 4.7)" : " (≥ 60: loss of control, 4.7)") + ".</p>" + btn("comp", "Compressibility (%)"));
    if (R.oocNeed === "hammerhead" && !mv.hhRoll) oo.push('<p class="warnline">Hammerhead: choose power and a bank angle, then % dice' + esc(M(stallMods(p, mv, cs, false))) +
      " (≤ 60: success — reverse facing, vertical dive, speed to adjusted min; > 60: failure — speed −0.5, stall / spin procedure, 7.0).</p>" + btn("hh", "Hammerhead check (%)"));
    $("mvOoc").innerHTML = oo.join("");
    $("mvLinesWrap").hidden = autoMove;
    $("mvAuto").hidden = !autoMove;
    $("mvAuto").innerHTML = autoMove ? '<p class="note">' + (R.ground ? "The page moves the aircraft " + esc(R.transTxt.replace("on the ground:", "on the ground (16.3):")) + "." : R.spin ? "Spin move: no FPs, the page turns and drops the aircraft (4.5.2)." : R.hh ? esc(R.transTxt || "") : R.random && !R.stall && !R.comp ? "Random flight: " + (R.rndNeed ? "roll first." : "the page flies the move (5.7.1).") :
      esc(R.transTxt || "") + " — the page flies the move: max diving VFPs first, then HFPs; no turns, rolls or maneuvers.") + "</p>" + '<pre class="lines">' + esc(R.lines.map(x => x.note).join("\n")) + "</pre>" : "";
    // messages, accel / decel
    $("mvMsgs").innerHTML = R.errs.map(e => '<p class="warnline">' + esc(e) + "</p>").join("") + R.warns.map(e => '<p class="note warn">' + esc(e) + "</p>").join("") +
      R.notes.map(e => '<p class="note">' + esc(e) + "</p>").join("");
    const row = (x, s) => "<tr><td>" + s + num(x.v) + "</td><td>" + PBEM_KEY(x.k) + "</td><td>" + esc(x.t) + "</td></tr>";
    $("mvAD").innerHTML = R.acc.map(x => row(x, "+")).join("") + R.dec.map(x => row(x, "−")).join("") +
      '<tr><td colspan="3"><b>' + esc(formula(R)).replace(/\n/g, "<br>") + "</b></td></tr>";
    if (p.moved === state.turn) $("pfEnd").innerHTML = esc(lineOf(p)) + "<small>moved this game turn (Undo apply to change it; Next game turn to plan the next move)</small>";
    else $("pfEnd").innerHTML = esc(endLineOf(p, R)) + "<small>" + (R.errs.length ? R.errs.length + " problem" + (R.errs.length > 1 ? "s" : "") + " to fix before applying" : "speed " + fmt1(R.s) + " → " + fmt1(R.end) + ", altitude " + altName(p.alt) + " → " + altName(R.endAlt)) + "</small>";
    $("pfApply").disabled = !!R.errs.length || p.moved === state.turn || !!p.status;
    $("pfApply").textContent = p.moved === state.turn ? "Moved this turn" : "Apply end of turn";
    $("pfUndo").disabled = !p.undo;
  }
  // ---- saisie ----
  function mvChanged() { refresh(); }
  $("mvPower").addEventListener("change", e => { planOf(selected).power = e.target.value; mvChanged(); });
  $("mvPitch").addEventListener("change", e => { planOf(selected).trans = e.target.value; mvChanged(); });
  $("mvOc").addEventListener("change", e => { planOf(selected).oc = +e.target.value; mvChanged(); });
  $("mvEndM").addEventListener("change", e => { const mv = planOf(selected); mv.freeH = e.target.value === "fh"; mv.end = mv.freeH ? "" : e.target.value; mvChanged(); });
  $("mvExtra").addEventListener("change", e => {
    const k = e.target.dataset.x; if (!k) return;
    if (moreChange(k, e.target.value)) { refresh(); return; }
    if (k === "bail") { selected.bailDecl = e.target.value ? { turn: state.turn, all: e.target.value === "all" } : null; mvChanged(); return; }
    if (k === "wingLoad") { selected.wingLoad = e.target.checked; mvChanged(); return; }   // propre à l'avion, pas au tour
    if (k === "eng") { const mv = planOf(selected); mv.eng = Object.assign({}, mv.eng || selected.eth); if (e.target.value) mv.eng[e.target.dataset.e] = e.target.value; else delete mv.eng[e.target.dataset.e]; mvChanged(); return; }
    planOf(selected)[k] = e.target.type === "checkbox" ? e.target.checked : (k === "brakes" || k === "hhBank" ? +e.target.value : e.target.value);
    mvChanged();
  });
  $("mvExtra").addEventListener("toggle", e => { if (e.target.matches("[data-engbox]")) engOpen = e.target.open; }, true);
  $("mvExtra").addEventListener("click", e => {
    const b = e.target.closest("[data-eng]"); if (!b) return;
    const p = selected, [k, i] = b.dataset.eng.split(":"), x = engState(p)[i - 1], g = Object.assign({}, (p.eng || {})[i]); if (!x || p.moved === state.turn) return;
    const d = dieRoll(10, (k === "off" ? "shut off " : "feather propeller, ") + engName(p, x) + " (11.3)", p);
    if (k === "off") { g.so = { turn: state.turn, d }; if (d <= 7) g.off = state.turn + 1; }
    else { g.ft = { turn: state.turn, d }; if (d <= 7) g.fe = state.turn + 1; }
    p.eng = Object.assign({}, p.eng, { [i]: g }); mvChanged();
  });
  $("mvLines").addEventListener("input", e => {
    const tr = e.target.closest("tr[data-i]"), k = e.target.dataset.k; if (!tr || !k || e.target.tagName !== "INPUT") return;
    planOf(selected).lines[+tr.dataset.i][k] = Math.max(0, Math.round(+e.target.value || 0)); mvChanged();
  });
  $("mvLines").addEventListener("change", e => {
    const tr = e.target.closest("tr[data-i]"), k = e.target.dataset.k; if (!tr || !k || e.target.tagName !== "SELECT") return;
    const L = planOf(selected).lines[+tr.dataset.i];
    L[k] = ["fac", "tfac", "rn"].includes(k) ? +e.target.value : k === "tiff" || k === "drop" ? e.target.value === "1" : e.target.value;
    if (k === "rate" && !L.rate && /^roll[LR]$/.test(L.act)) { delete L.tfac; delete L.rn; delete L.tiff; }   // « no turn » choisi
    if (k === "act") {
      delete L.fac; delete L.keep; delete L.tiff; delete L.drop; delete L.ng; delete L.tr; delete L.slip; if (!/^roll[LR]$/.test(L.act)) { delete L.tfac; delete L.rn; }
      if ((L.act === "turn" || L.act === "ngturn") && !L.rate) L.rate = "EZ";
      else if (!["turn", "ngturn", "rollL", "rollR"].includes(L.act)) delete L.rate;   // garde le rythme en passant rollL ↔ rollR (5.2)
      if (L.act === "ngturn" && L.rate === "ET") L.rate = "BT";
      if (L.act === "turn" || L.act === "ngturn") L.fac = 1;
      if (L.act === "tstall") { L.h = 0; L.v = 0; L.rate = ((lastR && lastR.tsRates) || [])[0]; }
      if (L.act === "rv") { L.h = 0; L.v = 0; L.fac = selected.bank && selected.bank !== 3 ? 5 : 6; L.dir = "R"; }
      if (L.act === "free") { L.h = 0; L.v = 0; }
      if (L.act === "exec") { L.h = 1; L.v = 0; L.fac = 1; }
    }
    mvChanged();
  });
  $("mvLines").addEventListener("click", e => { const b = e.target.closest("[data-del]"); if (!b) return; planOf(selected).lines.splice(+b.dataset.del, 1); mvChanged(); });
  // nouvelle ligne : les FPs qui restent ; la première ligne reçoit les HFPs et les VFPs les plus bas permis
  $("mvAdd").addEventListener("click", () => {
    const mv = planOf(selected), R = lastR || simulate(selected);
    const fp = (L, i, k) => +(L.act === "tstall" && R.lines[i] ? R.lines[i] : L)[k] || 0;                  // turn stall : FPs comptés par la page
    const usedH = mv.lines.reduce((t, L, i) => t + fp(L, i, "h"), 0), usedV = mv.lines.reduce((t, L, i) => t + fp(L, i, "v"), 0);
    const left = Math.max(0, R.fps - usedH - usedV);
    let h, v;
    if (!mv.lines.length) { v = Math.min(left, R.vLo || 0); h = left - v; }
    else { h = Math.min(1, Math.max(0, R.hMax - usedH)); v = h ? 0 : Math.min(1, left); }
    mv.lines.push({ h: Math.max(0, h), v: Math.max(0, v), act: "fly" }); mvChanged();
  });
  // « Clear » garde les jets déjà faits (décrochage, vrille, piqué dangereux, compressibilité)
  $("mvClear").addEventListener("click", () => { const o = planOf(selected); selected.mv = Object.assign(defaultPlan(selected), { ooc: o.ooc, dd: o.dd, comp: o.comp, power: o.power, rec: o.rec, hhRoll: o.hhRoll, hhBank: o.hhBank, wallow: o.wallow, cab: o.cab, rnd: o.rnd, ts: o.ts, dspin: o.dspin }); mvChanged(); });
  $("mvOoc").addEventListener("click", e => {
    const k = e.target.dataset.ooc, p = selected, mv = planOf(p), mvP = powerLock(p) === null ? mv : Object.assign({}, mv, { power: powerLock(p) }), cs = parseCarry(p.mcarry); if (!k) return;
    if (moreRoll(k, p)) { refresh(); return; }
    const spinRolls = o => Object.assign(o, { fac: dieRoll(10, "spin facing changes (4.5.2)", p), fall: dieRoll(10, "spin altitude loss D5 (4.5.2)", p) });
    if (k === "stall" && !mv.ooc) {
      const d = dieRoll(100, "stall into spin check (4.5)", p), mod = modsSum(stallMods(p, mvP, cs, false));
      if (d + mod >= 60) { const dr = dieRoll(10, "spin direction (odd left, even right)", p); mv.ooc = spinRolls({ kind: "spin", d, mod, dirRoll: dr, dir: dr % 2 ? "L" : "R" }); }
      else mv.ooc = { kind: "stall", d, mod, bankRoll: dieRoll(10, "stall bank change (4.5.1)", p) };
    }
    if (k === "wallow" && !mv.wallow) mv.wallow = Math.ceil(dieRoll(10, "slats, wallowing D5 (5.8)", p) / 2);
    // erreur de rythme jouée en turn stall (4.6) : la ligne fautive devient « Turn stall », les suivantes sont à refaire
    if (k === "tsgo" && !mv.ts && (lastR || {}).tsOffer) {
      const o = lastR.tsOffer, rv = lastR.trans && lastR.trans.e.rv;
      if (o.tr || rv) mv.trans = "keep";                           // transition ratée, ou qui demanderait un reversal (pas de manœuvre, 4.6.1)
      mv.lines = (o.tr ? [] : mv.lines.slice(0, o.i)).concat({ h: 0, v: 0, act: "tstall", rate: o.rate, ng: o.ng, tr: !!o.tr, slip: true });
      mv.end = ""; mv.freeH = false; mv.ts = rollTs(p);
    }
    if (k === "ts" && !mv.ts) mv.ts = rollTs(p);
    if (k === "cab" && !mv.cab) mv.cab = dieRoll(10, "control cables jamming (odd: TT or less)", p);
    if (k === "rnd" && !mv.rnd) mv.rnd = { att: dieRoll(10, "random flight: attitude (5.7.1)", p), bank: dieRoll(10, "random flight: bank (5.7.1)", p), turn: p.bank && p.bank !== 3 ? dieRoll(10, "random flight: turn (5.7.1)", p) : 0 };
    if (k === "recover" && !mv.ooc && pilotGone(p)) mv.ooc = spinRolls({ kind: "spin", d: 0, mod: 0, noPilot: true });
    else if (k === "recover" && !mv.ooc) {
      const d = dieRoll(100, "spin recovery (4.5.2)", p), mod = modsSum(stallMods(p, mvP, cs, true));
      mv.ooc = d + mod <= 50 ? { kind: "recover", d, mod } : spinRolls({ kind: "spin", d, mod });
    }
    if (k === "dd" && !mv.dd) {
      const R = lastR || simulate(p), d = dieRoll(100, "dangerous dive (4.7)", p), mod = modsSum(R.ddMods || []);
      mv.dd = { d, mod, destroyed: d + mod >= 95 };
    }
    if (k === "comp" && !mv.comp) {
      const R = lastR || simulate(p), d = dieRoll(100, cs.comp ? "compressibility recovery (4.7)" : "compressibility (4.7)", p), mod = modsSum(R.compMods || []);
      mv.comp = { d, mod, yes: cs.comp ? d + mod > 50 : d + mod >= 60 };
    }
    if (k === "hh" && !mv.hhRoll) {
      const d = dieRoll(100, "hammerhead (7.0)", p), mod = modsSum(stallMods(p, mvP, cs, false));
      mv.hhRoll = { d, mod, success: d + mod <= 60, bank: +(mv.hhBank === undefined ? 0 : mv.hhBank) };
    }
    mvChanged();
  });

  // ---- fin du tour de l'avion : position, vitesse, reports ; contrôles d'overstress et de black / red out ; Log et trace ; Undo ----
  const UNDO_KEYS = ["c", "r", "hex2", "head", "alt", "speed", "half", "acc", "pitch", "bank", "mcarry", "mv", "logs", "trail", "moved", "status", "crits", "mvT", "lastV", "fixOut", "form", "flaps", "gear", "brakes", "eth", "glocC", "downT", "downWhy", "bst", "brk", "ram", "rk", "bayS", "bayT", "cable", "gnd", "aim", "tow", "towU"];
  //  jets d'overstress et de black / red out du mouvement R (aussi pour un tour entier collé, 05t) ; on : les jets à faire
  function moveChecks(p, R, carry, on) {
    let text = "";
    // overstress (5.6) : % ≥ 95 → D10 (−2 par longeron, +2 par queue déjà touchés) ≤ 7 longeron, ≥ 8 structure de queue
    if (R.osN && !R.destroyed && on.os) {
      const M = [], add = (v, t) => { if (v) M.push({ v, t }); };
      add(5 * Math.max(0, R.osN - 1), "facings and steps at overstress rates beyond the first");
      add(10 * (sparHits(p) + tailHits(p)), "wing spar / tail structure hits");
      if (isSevere(p)) add(20, "severe damage");
      const d = dieRoll(100, "overstress check (5.6)", p), mod = modsSum(M), res = d + mod;
      let t = "Overstress check: % " + d + modTxt(mod) + modsTxt2(M) + " = " + res;
      if (res >= 95) {
        const d2 = dieRoll(10, "overstress damage (5.6)", p), m2 = 2 * tailHits(p) - 2 * sparHits(p), hit = d2 + m2 <= 7 ? "Wing spar" : "Tail structure";
        p.crits = (p.crits || []).concat(hit);
        t += " ≥ 95: damage, D10 " + d2 + modTxt(m2) + " = " + (d2 + m2) + ": " + hit.toLowerCase() + " hit";
        if (count(p, hit) >= 2) { R.destroyed = true; t += " — second " + hit.toLowerCase() + " hit: aircraft destroyed"; }
      } else t += ": no damage";
      text += "\n" + t;
    }
    // black out / red out (5.7) : % ≥ 95 par membre d'équipage encore valide ; 1 + D5 tours (red out : 2 tours). Pilotes : report
    //  « GLOCn » (vol au hasard) seulement si AUCUN pilote ne reste conscient ; chacun : p.glocC (dernier tour de combat sans lui)
    const prevT = p.mvT && p.mvT.turn === state.turn - 1 ? p.mvT : null, glocRun = R.glocN ? ((prevT && prevT.glocRun) || 0) + 1 : 0;
    if (R.glocN && !R.destroyed && on.gloc) {
      const C = crewSt(p), N = crewNames(p), M = [], add = (v, t) => { if (v) M.push({ v, t }); }, outN = {}, parts = [];
      if (!R.redOut && /\bG-?\s?suit/i.test((adcOf(p) || {}).notes || "")) add(-10, "G-suit");
      add(2 * Math.max(0, R.glocN - 1), "facings and steps at GLOC rates beyond the first");
      add(10 * (glocRun - 1), "continuous turns at GLOC rates after the first");
      N.forEach((nm, c) => {
        if (!flyable(C, c)) return;
        const w = C[c] === "WIA" ? ((p.dis || {})[c] ? 40 : 20) : 0;
        const d = dieRoll(100, (R.redOut ? "red-out" : "black-out") + " check, " + nm + " (5.7)", p), res = d + modsSum(M) + w, wt = w ? " (+" + w + " wounded)" : "";
        if (res >= 95) { outN[c] = R.redOut ? 2 : 1 + Math.ceil(dieRoll(10, "black-out duration D5 (5.7)", p) / 2); parts.push(nm + ": % " + res + wt + " ≥ 95, out " + outN[c] + " turns"); }
        else parts.push(nm + ": % " + res + wt + ", no effect");
      });
      text += "\n" + (R.redOut ? "Red-out" : "Black-out") + " check" + modsTxt2(M) + ": " + parts.join("; ");
      carry = knockOut(p, outN, carry);
    }
    return { text, carry, glocRun };
  }
  function applyPlane(p) {                                        // applique le mouvement prévu de l'avion p ; vrai si c'est fait
    const R = simulate(p), mv = R.mvUsed || planOf(p); if (R.errs.length || p.moved === state.turn || p.status) return false;
    p.undo = JSON.stringify(UNDO_KEYS.reduce((o, k) => (o[k] = p[k] === undefined ? null : p[k], o), {}));
    let text = logText(p, R), carry = R.carry; const bm = beforeMove(p), undo0 = JSON.parse(p.undo), cs0 = parseCarry(p.mcarry);
    const ck = moveChecks(p, R, carry, { os: true, gloc: true }), glocRun = ck.glocRun; text += ck.text; carry = ck.carry;
    if (R.fixViol) { p.fixOut = state.turn + 1; if (wingmenOf(p).length) p.form = "flexible"; text += "\nFixed formation limits exceeded (" + R.fixViol.join(", ") + "): out of formation (8.5.1)"; }
    if (R.oilStarve) { p.crits = (p.crits || []).concat("Power loss"); text += "\nOil starvation: one step power loss critical hit (3.6)"; }
    if (R.flapsOverspeed) { p.crits = (p.crits || []).concat("Flaps jammed"); text += "\nOverspeed: flaps damaged, jam in place, no more benefit (16.3.1)"; }
    // train endommagé : D10 à chaque manœuvre du train, ≤ 3 = il ne bouge pas et reste bloqué (16.3.1)
    let gear = mv.gear || "";
    if (hasGear(p) && gear !== (p.gear || "") && count(p, "Landing gear damaged") && !gearTrail(p) && !gearJammed(p)) {
      const d = dieRoll(10, "moving a damaged landing gear (16.3.1)", p); text += "\nDamaged landing gear: D10 " + d + (d <= 3 ? " ≤ 3: does not move, jammed" : ": moves") + " (16.3.1)";
      if (d <= 3) { gear = p.gear || ""; p.crits = (p.crits || []).concat("Landing gear jammed"); }
    } else if (gearJammed(p)) gear = p.gear || "";
    const low = nightLow(p, R); if (low) text += "\n" + low;
    const cl = cloudCheck(p, R, cs0); if (cl) { text += "\n" + cl.text; if (cl.on) carry = (carry ? carry + " " : "") + "DISO"; }
    if (R.gearOverspeed) { p.crits = (p.crits || []).concat("Landing gear damaged"); text += "\nOverspeed: landing gear damaged (landing incident, 16.3.1)"; }
    p.logs = (p.logs || []).filter(x => x.turn !== state.turn).concat({ turn: state.turn, text });
    p.trail = (p.trail || []).filter(e => e.turn !== state.turn && e.turn > state.turn - 3).concat({ turn: state.turn, pts: R.track.map(q => ({ c: q.c, r: q.r, hex2: q.hex2, alt: q.alt, head: q.head, b: q.b })) });
    // VFPs joués (exception VFP de la transition suivante, 6.1.4) ; pas d'exception après un reversal, un décrochage, une sortie de vrille ou une correction NG
    const noExc = (R.trans && R.trans.e.rv) || R.stall || R.recovered || R.fixNeed || R.spin || R.tsDone;
    Object.assign(p, { c: R.endPos.c, r: R.endPos.r, hex2: R.endPos.hex2, head: R.endHead, alt: R.endAlt, speed: R.end, half: R.newHalf, acc: R.rem,
      pitch: R.endPitch, bank: R.endBank, mcarry: carry, mv: null, moved: state.turn, lastV: noExc ? null : R.vTot, flaps: mv.flaps || "", gear, brakes: +mv.brakes || 0, eth: Object.assign({}, mv.eng || p.eth) });
    if (R.destroyed) { p.status = "destroyed"; p.downT = state.turn; p.downWhy = "wing or tail lost in its move"; if (p.bail) p.bail = Object.assign({}, p.bail, { n0: p.bail.n || 0 }); } else if (R.crash) p.status = "crashed";
    // ce que le combat doit savoir du mouvement : un point par FP (cap, virage en cours), rythme le plus haut, snap rolls,
    //  slip / skid, ET, NG, arc de fin, rang d'arrivée (le dernier entré dans un hex est décalé en arrière)
    state.seq = (state.seq || 0) + 1;
    const pw = cs0.idle && powerLock(Object.assign({}, p, { mcarry: undo0.mcarry, mv: null })) !== null && p.mvT ? p.mvT.pw : mv.power;   // réglage gardé si la manette se bloque ou si le pilote s'évanouit
    p.mvT = { turn: state.turn, seq: state.seq, fps: R.fps, rateMax: R.rateMax, snaps: R.snaps, slip: R.slipKind, et: !!R.et, ng: !!R.ng, fof: R.fofDir || "", setting: R.setting || "", emer: R.setting === "emer", pw: R.powerLock !== undefined && !cs0.idle ? R.powerLock : pw, glocRun, anyInv: !!R.anyInv, giftedLow: !!R.giftedLow,
      jink: (R.gUse || []).filter(u => RATES.indexOf(u.rate) >= 2).reduce((t, u) => t + u.n, 0),
      ooc: !!(R.stall || R.spin || R.comp), ts: R.tsLeft || 0, rnd: !!R.random, s0: undo0.speed, skf: (R.lines || []).some(x => x.act === "skidturn"), pts: R.track.filter(q => q.fp).map(q => ({ c: q.c, r: q.r, hex2: q.hex2, alt: q.alt, head: q.head, trn: q.trn || "", b: q.b })),
      before: state.planes.filter(q => q !== p && q.moved === state.turn).map(q => q.id) };
    const le = moveEnd(p, R, mv); if (le) p.logs[p.logs.length - 1].text += "\n" + le;      // soute, Me 163, câbles de ballon (05rd)
    const bt = boostEnd(p, R); if (bt) p.logs[p.logs.length - 1].text += "\n" + bt;      // après p.mvT : la puissance d'urgence compte pour le critique de moteur
    gndApply(p, R);                                              // sol et atterrissage (05re)
    afterMove(p, bm);                                            // rupture du combat, éperonnage (05rc)
    return true;
  }
  function applyMove() {
    if (!applyPlane(selected)) return; const p = selected;
    const O = orderOf(), next = O && O.list.find(q => q.moved !== state.turn && !q.status);
    if (next) select(next); else { refresh(); centerOn(p); }
  }
  function undoPlane(p) {
    if (!p.undo) return; towUndo(p); cvUndo(p);
    const u = JSON.parse(p.undo); Object.keys(u).forEach(k => { p[k] = u[k] === null && k !== "hex2" && k !== "lastV" && k !== "form" ? undefined : u[k]; });
    if (p.balU) { state.scen.bal = p.balU; p.balU = undefined; }
    if (!p.logs) p.logs = []; if (!p.trail) p.trail = [];
    absorbNotes(p, adcOf(p), false, state.turn - 1);
    p.undo = null;
  }
  function undoMove() { if (!selected.undo) return; const t = selected.towU && selected.moved === state.turn && planeById(selected.towU); undoPlane(t && t.undo ? t : selected); refresh(); centerOn(selected); }   // planeur remorqué : avec son remorqueur
  $("pfApply").addEventListener("click", applyMove);
  $("pfUndo").addEventListener("click", undoMove);
  $("mvNextTurn").addEventListener("click", () => {
    const left = alive().filter(q => q.moved !== state.turn).length;
    if (left && !$("mvNextTurn").dataset.armed) { $("mvNextTurn").dataset.armed = "1"; $("mvNextTurn").textContent = left + " not moved: click again"; setTimeout(() => { delete $("mvNextTurn").dataset.armed; $("mvNextTurn").textContent = "Next game turn"; }, 6000); return; }
    delete $("mvNextTurn").dataset.armed; $("mvNextTurn").textContent = "Next game turn";
    advanceTurn(); resetPhStep(); state.planes.forEach(q => { q.undo = null; }); refresh();
  });
