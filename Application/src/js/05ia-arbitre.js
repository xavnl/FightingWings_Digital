  // ================= Aides à l'arbitre (25/12/2026, demande de l'utilisateur) =================
  //  1. contrôle des tirs déclarés AVANT de les résoudre (barre multijoueur) ; 2. « Roll all » des contrôles de fin de tour ;
  //  3. compte rendu du tour pour tous les joueurs. Aucune règle nouvelle, rien à sauvegarder : tout est déduit de la partie.

  // ---- 1. tirs déclarés : mêmes contrôles et même ordre que resolveDeclared (05h) ; ne tire rien et ne change rien ----
  //  renvoie [{ p, what, why: raisons de l'annulation, part: armes qui ne tireront pas, warn, c: chance de toucher }]
  function declReview() {
    const O = orderOf(), ord = O ? O.list : state.planes, out = [], used = new Set(), taken = new Set(), byOrd = (a, b) => ord.indexOf(a) - ord.indexOf(b);
    declaredDef().sort((a, b) => defRank(a) - defRank(b) || byOrd(a, b)).forEach(p => {
      const d = p.defDecl, t = planeById(d.tgt), R = { p, what: "defensive fire at " + (t ? callsign(t) : "?"), why: [], part: [], warn: [] }; out.push(R);
      if (!t) { R.why.push("target not found"); return; }
      const want = defGunners(p).filter(x => (d.sel || {})[x.p.id + ":" + x.g.id]), G = want.filter(x => {
        const w = defFireWhy(x.p, x.g).concat(defGunOn(x.p, x.g, t).why); if (used.has(x.p.id + ":" + x.g.id)) w.push("already used by another declared attack");
        if (w.length) R.part.push(callsign(x.p) + " " + x.g.id + ": " + w.join("; ")); return !w.length;
      });
      if (!want.length) R.why.push("no gun selected"); else if (!G.length) { R.why = R.part; R.part = []; }
      if (!G.length) return;
      const S = defOf(t, G); R.why = S.errs.slice(); G.forEach(x => { if (taken.has(t.id + "|" + x.g.crit)) R.why.push("another declared attack already fires at " + callsign(t) + " with the same critical rating (10.5)"); });
      R.why = [...new Set(R.why)]; if (R.why.length) return;
      if (lineBlind(t) && lineBlind(t).tie) R.warn.push("the draw for the blind clock line may change it (10.5)");
      R.warn.push(...S.warns); if (S.col !== undefined) R.c = hitChance(S.mod, S.col); G.forEach(x => { used.add(x.p.id + ":" + x.g.id); taken.add(t.id + "|" + x.g.crit); });
    });
    declaredAttacks().sort(byOrd).forEach(p => {
      const S = attackOf(p, p.decl), t = planeById(p.decl.tgt);
      out.push({ p, what: (p.decl.rk ? p.decl.rk + " rockets at " : "fixed guns at ") + (t ? callsign(t) : "?"), why: S.errs, part: [], warn: S.warns || [], c: S.errs.length ? undefined : p.decl.rk ? S.chance : S.col !== undefined ? hitChance(S.mod, S.col) : undefined });
    });
    declaredJett().forEach(p => out.push({ p, what: "jettison", why: jettWhy(p), part: [], warn: [] }));
    declaredGround().forEach(p => { const S = gCalc(p, p.gd.o); out.push({ p, what: "attack on " + (S.t ? S.t.name : "a ground target"), why: S.errs, part: [], warn: S.warns || [] }); });
    return out;
  }
  const declBad = L => L.filter(x => x.why.length || x.part.length);
  const declMsg = L => "GT" + state.turn + ", declared attacks to correct:\r\n" + L.map(x => "- " + callsign(x.p) + (x.p.owner ? " (" + x.p.owner + ")" : "") + ", " + x.what + ": " + (x.why.length ? "not possible: " + x.why.join("; ") : "these guns cannot fire: " + x.part.join("; "))).join("\r\n") + "\r\n";
  let declOpen = true;
  function declTable() {
    const L = declReview(); if (!L.length) return ""; const no = L.filter(x => x.why.length).length, B = declBad(L);
    return '<details class="oom dchk"' + (declOpen ? " open" : "") + "><summary>Declared attacks — " + L.length + (no ? ', <span class="neg">' + no + " not possible</span>" : B.length ? ', <span class="warn">' + B.length + " in part only</span>" : ', <span class="ok">all possible</span>') +
      '</summary><div class="table-wrap"><table><thead><tr><th>Aircraft</th><th>Attack and check</th><th>To hit</th></tr></thead><tbody>' +
      L.map(x => '<tr class="row" data-up="' + x.p.id + '"><td>' + dotHtml(x.p) + esc(callsign(x.p)) + (x.p.owner ? "<br><small>" + esc(x.p.owner) + "</small>" : "") + "</td><td>" + esc(x.what) + "<br>" +
        (x.why.length ? '<span class="neg">✗ ' + esc(x.why.join("; ")) + "</span>" : '<span class="ok">✓</span>' + (x.part.length ? ' <span class="warn">without ' + esc(x.part.join("; ")) + "</span>" : "") + (x.warn.length ? " <small>" + esc(x.warn.join("; ")) + "</small>" : "")) + "</td><td>" + (x.c === undefined ? "—" : num(x.c) + " %") + "</td></tr>").join("") +
      "</tbody></table></div>" + (B.length ? '<button type="button" class="mini" data-dchk="copy">Copy a message for the players</button> <small>The players can correct them with « Request combat orders ».</small>' : "") + "</details>";
  }
  $("mpBar").addEventListener("toggle", e => { if (e.target.classList.contains("dchk")) declOpen = e.target.open; }, true);
  $("mpBar").addEventListener("click", e => { if (e.target.dataset.dchk) copyText(declMsg(declBad(declReview())), e.target, "Copy a message for the players"); });

  // ---- 2. contrôles de fin de tour, tous d'un coup : dans l'ordre de la liste, refaite après chaque jet (un avion perdu n'a plus de contrôle) ----
  const rollAllWhy = () => mpOn() && declaredAttacks().length + declaredDef().length + declaredJett().length + declaredGround().length ? "resolve the declared attacks first" :
    alive().some(p => p.moved !== state.turn) ? "some aircraft have not moved yet: roll them one by one if needed" : "";
  function rollAllChecks() {
    if (rollAllWhy()) return 0;
    let n = 0; for (let c; n < 300 && (c = pendingChecks()[0]); n++) doCheck(c);
    return n;
  }
  function rollAllHtml() {
    const n = pendingChecks().length, w = rollAllWhy(); if (n < 2 || !isRef()) return "";
    return '<div class="actions"><button type="button" data-chkall="1"' + (w ? " disabled" : "") + ">Roll all (" + n + ")</button>" + (w ? '<span class="msg">' + esc(w) + "</span>" : "") + "</div>";
  }
  $("cbChecks").addEventListener("click", e => { if (e.target.dataset.chkall) { rollAllChecks(); refresh(); } });

  // ---- 3. compte rendu du tour : ce qui est RÉSOLU seulement (jamais une déclaration en attente) ----
  function repResult(s) {
    if (s.aborted) return "pilot aborts the shot"; if (s.jett) return "stores jettisoned";
    const H = [...s.text.matchAll(/^Roll:.*→ (?:(\d+) (?:rocket )?hits?\b|miss)/gm)]; if (!H.length) return "see the details";
    const n = H.reduce((t, m) => t + (+m[1] || 0), 0); return n ? n + " hit" + (n > 1 ? "s" : "") : "miss";
  }
  const repWho = p => callsign(p) + (p.owner ? " (" + p.owner + ")" : "");
  function repText() {
    const T = state.turn, shots = (state.shots || []).filter(s => s.turn === T), checks = (state.checks || []).filter(c => c.turn === T), L = [], sec = (t, A) => L.push(t + ":", ...(A.length ? A : ["None"]), "");
    const gone = p => p.status && (p.downT === T || p.killedTurn === T || p.moved === T), hitNow = p => (p.hitsLog || []).filter(x => x.turn === T).reduce((n, x) => n + x.n, 0);
    const crit = p => [(p.crits || []).join(", "), p.critW ? critWTxt(p).replace(/^[\s,;]+/, "") : ""].filter(Boolean).join(", ");
    L.push("T" + T + " REPORT", scenName() + " - end of game turn " + T + (state.scen.len ? " / " + state.scen.len : ""), "");
    sec("Out of play this turn", state.planes.filter(gone).map(p => repWho(p) + ": " + p.status + (p.downWhy ? ", " + p.downWhy : "")));
    sec("Damaged this turn", alive().filter(p => hitNow(p) > 0).map(p => repWho(p) + ": " + hitNow(p) + " hit" + (hitNow(p) > 1 ? "s" : "") + ", now " + oomHits(p) + (isSevere(p) ? ", severely damaged" : "") + (crit(p) ? " (all critical hits: " + crit(p) + ")" : "")));
    const fire = alive().filter(p => firesOf(p).length); if (fire.length) sec("On fire", fire.map(repWho));
    sec("Attacks", shots.map((s, i) => { const p = planeById(s.sh), t = s.tg && planeById(s.tg);
      return (i + 1) + ". " + (p ? repWho(p) : "?") + (t ? " at " + repWho(t) + (s.def ? ", defensive fire" : s.rkt ? ", rockets" : "") + (s.range !== undefined ? ", range " + s.range : "") : "") + ": " + repResult(s); }));
    sec("Checks", checks.map(c => c.text.replace(/\r?\n/g, "\r\n")));
    Object.keys(SIDES).forEach(sd => { const P = alive().filter(p => p.side === sd); if (P.length) sec("Positions, " + SIDES[sd].name, P.map(p => callsign(p) + " = " + oomPos(p) + (p.owner ? " - " + p.owner : "") + [oomGuns(p), oomHits(p), oomState(p)].filter(Boolean).map(t => " (" + t + ")").join(""))); });
    if (shots.length) L.push("Details of the attacks:", "", ...shots.map((s, i) => (i + 1) + ". " + s.text.replace(/\r?\n/g, "\r\n") + "\r\n"));
    if (mpOn() && mpOf().referee) L.push(mpOf().referee);
    return L.join("\r\n").trim() + "\r\n";
  }
  const repFile = () => scenName() + " - GT" + state.turn + " - Report - to all players.txt";
  const sendReport = () => download(repText(), repFile());
  function renderReport() { if (currentTab === "cb") $("cbRep").textContent = repText(); }
  $("cbRepSave").addEventListener("click", sendReport);
  $("cbRepCopy").addEventListener("click", () => copyText(repText(), $("cbRepCopy"), "Copy the report"));
