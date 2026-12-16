  // ================= Emports (12.0) et points de victoire =================
  //  Largage (« jettison ») : déclaré et fait à la Combat Phase, après les tirs air-air (8.3, étape 6) ; interdit si l'avion finit
  //  le tour sur le dos (attitude inversée) ou a subi des G négatifs ; les bombes larguées tombent sans dégâts (12.0).
  //  L'avion n'est plus « loaded » (Jolly Rogers : chaque Val est chargé par sa seule bombe T-99 No.25).
  const isFixedShot = s => !s.def && !s.jett;                       // tir aux armes fixes (pas un tir défensif, pas un largage)
  function jettWhy(p) {
    const why = [], mvt = thisMove(p);
    if (!loadTxt(p)) why.push("no stores carried");
    else if (!dropsStores(p) && !dropsTanks(p)) why.push("the tanks left are permanently stuck");
    if (bayWhy(p) && dropsStores(p) && !rktN(p) && !dropsTanks(p)) why.push(bayWhy(p));
    if (p.status) why.push("out of play");
    else if (p.gnd) why.push("on the ground"); else if (pilotOutNow(p)) why.push("pilot unconscious (5.7)");
    if (isInv(p.bank)) why.push("inverted attitude at the end of the move");
    if (mvt && mvt.ng) why.push("negative-G this turn");
    if (parseCarry(p.mcarry).hh && p.moved === state.turn) why.push("hammerhead declared this turn (7.0)");
    if ((state.shots || []).some(s => s.turn === state.turn && s.sh === p.id && s.jett)) why.push("already jettisoned this turn");
    return why;
  }
  function jettison(p) {
    if (jettWhy(p).length) return null;
    const st = dropsStores(p), tk = dropsTanks(p), held = st && bayWhy(p), what = [st ? (held ? (rktN(p) ? storesTxt(Object.assign({}, p, { bomb: "" })) : "") : storesTxt(p)) : "", tk ? tankTxt(p) : ""].filter(Boolean).join(" + ");
    const L = [callsign(p) + " jettisons " + what + " (12.0): unaimed, no damage"]; if (held) L.push("  " + p.bomb + " kept: " + held);
    if (st) { if (!held) p.bomb = ""; if (p.rkt) p.rkt = { t: p.rkt.t, n: 0 }; } if (tk) dropTanks(p, L);
    unloaded(p, L); p.jettDecl = 0; p.jettWhat = "";
    const rec = { turn: state.turn, sh: p.id, tg: "", text: L.join("\n"), jett: true };
    logShot(p, rec);
    return rec;
  }
  // ---- points de victoire (livret de scénarios absent du dossier : HYPOTHÈSE à confirmer) ----
  //  avion abattu : 2e nombre « Victory Points » de sa fiche à l'adversaire ; sévèrement endommagé (non abattu) : 1er nombre ;
  //  équipage perdu ou revenu (13.2, crewVP, 05ra) ; bonus du scénario par avion qui garde sa bombe.
  function vpOf() {
    const out = {}; Object.keys(SIDES).forEach(sd => { out[sd] = { total: 0, lines: [] }; });
    const other = sd => Object.keys(SIDES).find(x => x !== sd);
    state.planes.forEach(p => {
      const a = adcOf(p), m = /(\d+)\s*-\s*(\d+)/.exec((a && a.vp) || ""), to = out[other(p.side)];
      if (!m) return;
      if (p.status && p.status !== LEFT) { to.total += +m[2]; to.lines.push(callsign(p) + " " + p.status + ": " + m[2]); }
      else if (isSevere(p)) { to.total += +m[1]; to.lines.push(callsign(p) + " severely damaged: " + m[1]); }
      crewNames(p).forEach((nm, i) => {                              // chaque homme perdu ou revenu (13.2)
        const x = crewVP(p, i); if (!x || !x.v) return; const o = x.back ? out[p.side] : to;
        o.total += x.v; o.lines.push(callsign(p) + " " + nm + " " + x.t + ": " + x.v);
      });
    });
    const B = state.scen.bombVP;
    if (B) {
      const n = state.planes.filter(p => p.side === B.side && (!p.status || p.status === LEFT) && p.bomb).length;
      if (n) { out[B.side].total += n * B.per; out[B.side].lines.push(n + " aircraft still carrying their bomb × " + B.per + " (scenario special rule): " + n * B.per); }
    }
    return out;
  }
  function renderVP() {
    const V = vpOf();
    $("vpBox").innerHTML = Object.keys(SIDES).map(sd => '<p class="note"><b>' + dotHtml({ side: sd }) + SIDES[sd].name + ": " + V[sd].total + " VP</b>" +
      (V[sd].lines.length ? "<br>" + V[sd].lines.map(esc).join("<br>") : "") + "</p>").join("") +
      '<p class="note">Assumed from the data cards (the scenario booklet is not in the game folder): an aircraft shot down gives the second « Victory Points » number of its card,' +
      " a severely damaged one the first; a pilot lost (killed, missing, prisoner) gives his crew VP to the enemy (13.2: veteran 5, regular 3, green 1, recruit 0, +2 per ace or hero, +1 per crack shot or gifted); a crewman rescued or escaped after bailing out gives his to his own side (10, 5, 2, 1, +5 per ace or hero; 1 for a non-pilot).</p>";
  }
