  // ================= Multijoueur PBEM (arbitre + joueurs ; repris de Warbirds Digital, simplifié pour Tiger Wings) =================
  //  Déroulé d'un tour :
  //   DEC (joueurs : déclarations d'initiative de leurs avions — tailing 8.4, wingman qui suit son leader 8.5 — renvoyées à
  //        l'arbitre dans un fichier d'ORDRES) → arbitre : import des ordres, « Roll initiative » →
  //   MPH (le fichier de partie passe de joueur en joueur dans l'ordre de mouvement ; chaque joueur joue son avion (Maneuver ›
  //        Apply end of turn) et peut déclarer son tir (Combat › Declare attack), puis « Done: pass to next aircraft ») →
  //   END (arbitre : Combat Phase — « Request combat orders » si besoin (→ CPO), « Resolve declared attacks », contrôles de fin
  //        de tour, « Next game turn » → DEC du tour suivant) ;
  //   CPO (joueurs : confirment, changent ou ajoutent le tir de leurs avions, renvoient leurs ordres) → arbitre : import, résolution → END.
  //  Tir frontal déclaré PENDANT le mouvement (10.3) : « Done: pass » envoie le fichier à l'arbitre (M.hold), qui le résout aussitôt,
  //        avec la réponse de la cible, puis fait repartir le fichier vers le joueur suivant.
  //  Sauvegarde : envoyer / garder le fichier de partie à la fin de chaque phase (règle de l'utilisateur dans Warbirds).
  const MP_ME_KEY = "fwd-me:" + PAGE_DIR;
  // intitulés alignés sur la Combat Scale Sequence of Play (8.0, dernière page des Play Aids) : même nom + numéro de phase
  //  que le bandeau solo (05s-tour.js), avec le sous-pas PBEM après un tiret quand la phase recouvre plusieurs étapes de jeu.
  const STEPS = { DEC: "Initiative Phase (8.1) — declarations", MPH: "Movement Phase (8.2)", END: "Combat Phase (8.3)", CPO: "Combat Phase (8.3) — combat orders" };
  const ORD_NAME = { DEC: "declarations", CPO: "combat orders" };
  function mpOf() {                                       // complète l'objet EN PLACE (toujours la même référence)
    if (!state.mp) state.mp = {};
    const d = { on: false, players: [], referee: "", gid: "g" + Date.now(), step: "DEC", got: {}, order: [], idx: 0, sent: "", fileSent: "", hold: "" };
    Object.keys(d).forEach(k => { if (state.mp[k] === undefined) state.mp[k] = d[k]; });
    return state.mp;
  }
  const mpOn = () => !!(state.mp && state.mp.on);
  function meName() { try { return localStorage.getItem(MP_ME_KEY) || ""; } catch (e) { return ""; } }
  const isRef = () => !mpOn() || meName() === state.mp.referee;
  const ownsP = p => !mpOn() || isRef() || p.owner === meName();
  const players = () => mpOf().players.filter(Boolean);
  const curMover = () => { const M = mpOf(); return M.step === "MPH" ? state.planes.find(p => p.id === M.order[M.idx]) : null; };
  function download(obj, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([typeof obj === "string" ? obj : JSON.stringify(obj, null, 1)], { type: typeof obj === "string" ? "text/plain;charset=utf-8" : "application/json" }));
    a.download = name.replace(/[\\\/:*?"<>|]+/g, " "); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const scenName = () => state.scen.name || "FW game";
  function sendGame(to) {
    download(Object.assign({ app: "Fighting Wings Digital", exported: new Date().toISOString() }, gameData()),
      scenName() + " - GT" + state.turn + " - " + mpOf().step + " - to " + (to || "players") + ".json");
    mpOf().fileSent = state.turn + "|" + mpOf().step;             // « What to do now? » (05x) : fichier de l'étape envoyé
    $("gmMsg").textContent = "Game file saved to your downloads: send it" + (to ? " to " + to : "") + ".";
  }
  // ---- ordres d'un joueur (ses avions seulement) : déclarations d'initiative ou tirs déclarés ----
  function ordersData() {
    const M = mpOf(), me = meName(), I = initOf(), planes = {};
    state.planes.filter(p => p.owner === me && !p.status).forEach(p => {
      planes[p.id] = M.step === "DEC" ? { tail: I.tails[p.id] || "", follow: I.follow[p.id] !== false, sfr: !!p.sfr } :
        { decl: p.decl && p.decl.turn === state.turn ? p.decl : null, defDecl: p.defDecl && p.defDecl.turn === state.turn ? p.defDecl : null, jett: p.jettDecl === state.turn, jettWhat: p.jettWhat || "", gd: p.gd && p.gd.turn === state.turn ? p.gd : null };
    });
    return { app: "Fighting Wings Digital orders", gid: M.gid, turn: state.turn, step: M.step, player: me, planes };
  }
  function sendOrders() {
    const M = mpOf(), me = meName();
    download(ordersData(), scenName() + " - GT" + state.turn + " - " + ORD_NAME[M.step] + " - " + me + ".json");
    M.sent = M.step + state.turn; save(); renderMP();
  }
  function importOrders(o) {
    const M = mpOf(), I = initOf();
    if (!o || o.app !== "Fighting Wings Digital orders") return "not an orders file";
    if (o.gid !== M.gid) return "orders from another game";
    if (o.turn !== state.turn || o.step !== M.step) return "orders for GT" + o.turn + " " + o.step + " (now GT" + state.turn + " " + M.step + ")";
    let n = 0;
    Object.keys(o.planes || {}).forEach(id => {
      const p = state.planes.find(x => x.id === id), d = o.planes[id];
      if (!p || p.owner !== o.player) return;                   // un joueur ne donne d'ordres qu'à ses avions
      n++;
      if (o.step === "DEC") { if (d.tail) I.tails[id] = d.tail; else delete I.tails[id]; I.follow[id] = d.follow !== false; if (d.sfr !== undefined && !!d.sfr !== !!p.sfr) { p.sfr = !!d.sfr; p.mv = null; } }
      else {                                                      // tir déjà résolu : pas touché
        if (!(state.shots || []).some(s => s.turn === state.turn && s.sh === id && isFixedShot(s))) { p.decl = d.decl || null; if (d.gd !== undefined) p.gd = d.gd; }
        if (!(state.shots || []).some(s => s.turn === state.turn && s.sh === id && s.def && !s.frat && !s.sting)) p.defDecl = d.defDecl || null;
        if (!(state.shots || []).some(s => s.turn === state.turn && s.sh === id && s.jett)) { p.jettDecl = d.jett ? state.turn : 0; p.jettWhat = ["tanks", "stores"].includes(d.jettWhat) ? d.jettWhat : ""; }
      }
    });
    M.got[o.player] = true;
    return o.player + ": orders for " + n + " aircraft merged";
  }
  function mpAdvance(step) { const M = mpOf(); M.step = step; M.got = {}; M.sent = ""; }
  //  tir frontal en cours de mouvement déclaré par l'avion qui vient de bouger et pas encore résolu
  const midPend = () => { const p = curMover(); return p && p.decl && p.decl.turn === state.turn && +p.decl.mid && p.moved === state.turn && !firedFixed(p) ? p : null; };
  function resolveMid() {
    const p = midPend(); if (!p) return; const S = shotOf(p, p.decl), r = S.errs.length ? null : midFire(p, p.decl);
    $("cbResult").textContent = r ? r.text : callsign(p) + ": no attack (" + S.errs.join("; ") + ")"; p.decl = null; p.undo = null; if (cbOpt[p.id]) delete cbOpt[p.id].mid; select(p); showTab("cb");
  }
  function passMover() {
    const M = mpOf(), cur = curMover(); if (!cur) return;
    if (midPend()) { if (!isRef()) { M.hold = cur.id; sendGame(M.referee + " (referee)"); } return; }
    const held = M.hold; M.hold = ""; M.idx++;
    while (M.idx < M.order.length && (() => { const p = state.planes.find(x => x.id === M.order[M.idx]); return !p || p.status; })()) M.idx++;
    if (M.idx >= M.order.length) { mpAdvance("END"); if (!held) sendGame(M.referee + " (referee)"); return; }
    const nx = curMover();
    if (held ? nx.owner && nx.owner !== M.referee : nx.owner !== cur.owner) sendGame(nx.owner || M.referee);   // même joueur : pas de changement de fichier, sauf si l'arbitre le tient
  }
  // ---- tirs déclarés (Combat › Declare attack) : résolus par l'arbitre, dans l'ordre de mouvement ----
  const declaredAttacks = () => state.planes.filter(p => p.decl && p.decl.turn === state.turn && canFire(p) && !(state.shots || []).some(s => s.turn === state.turn && s.sh === p.id && isFixedShot(s)));
  const declaredDef = () => state.planes.filter(p => p.defDecl && p.defDecl.turn === state.turn && canFire(p));
  const declaredJett = () => state.planes.filter(p => p.jettDecl === state.turn && !p.status && loadTxt(p));
  const defRank = p => (initOf().fixed || {})[p.id] ? 0 : /^H/.test(cardCls(p)) ? 1 : heavy(p) ? 2 : 3;
  function resolveDeclared() {
    const O = orderOf(), ord = O ? O.list : state.planes, msgs = [];
    const fr = fratList().filter(x => !fratRec(x.f) || fratRec(x.f).frat); if (fr.length) return ["Mistaken identity checks first (Combat tab, 10.5): " + fr.map(x => callsign(x.f)).join(", ") + "."];
    // 8.3 : tir défensif d'abord (formations fixes, puis classe H, M, puis les autres), puis tirs air-air, puis largages
    declaredDef().sort((a, b) => defRank(a) - defRank(b) || ord.indexOf(a) - ord.indexOf(b)).forEach(p => {
      const d = p.defDecl, tg = state.planes.find(q => q.id === d.tgt);
      if (tg) drawLine(tg);                                             // même ligne aveugle à portée égale : tirage au sort (10.5)
      const G = tg ? defGunners(p).filter(x => (d.sel || {})[x.p.id + ":" + x.g.id] && defGunOn(x.p, x.g, tg).ok && !defFireWhy(x.p, x.g).length) : [];
      const S = defOf(tg, G); p.defDecl = null;
      if (!G.length || S.errs.length) { msgs.push(callsign(p) + ": no defensive fire (" + (S.errs[0] || "no gun can fire") + ")"); return; }
      defFire(tg, G); msgs.push(callsign(p) + ": defensive fire at " + callsign(tg));
    });
    //  tail stingers (10.5) : contre chaque tir déclaré depuis la ligne 6:00, avant les tirs aux armes fixes
    declaredAttacks().forEach(p => { const t = planeById(p.decl.tgt); if (t && !attackOf(p, p.decl).errs.length) stingers(t).forEach(g => { if (stingFire(t, g, p)) msgs.push(callsign(t) + ": tail stinger against " + callsign(p)); }); });
    declaredAttacks().sort((a, b) => ord.indexOf(a) - ord.indexOf(b)).forEach(p => {
      const S = attackOf(p, p.decl);
      if (S.errs.length) { msgs.push(callsign(p) + ": no attack (" + S.errs[0] + ")"); p.decl = null; return; }
      attack(p, p.decl); p.decl = null; msgs.push(callsign(p) + " fired");
    });
    declaredJett().forEach(p => { const r = jettison(p); msgs.push(callsign(p) + (r ? " jettisons its stores" : ": no jettison (" + jettWhy(p).join("; ") + ")")); p.jettDecl = 0; });
    resolveGround(msgs);
    return msgs.length ? msgs : ["No declared attack to resolve."];
  }

  // joueurs (sauf l'arbitre) dont les ordres de l'étape manquent encore
  const waitingFor = () => { const M = mpOf(); return players().filter(n => n !== M.referee && !M.got[n] && state.planes.some(p => p.owner === n && !p.status)); };

  // ---- barre multijoueur (sous les onglets) ----
  function renderMP() {
    const bar = $("mpBar"), M = mpOf();
    bar.hidden = !M.on;
    if (!M.on) return;
    const me = meName(), ref = isRef(), step = M.step, mover = curMover();
    let h = sopStrip(MP_PHASE[step] || "I") + '<div class="mpline"><b>GT ' + state.turn + " · " + STEPS[step] + "</b> · this copy: " + (me ? esc(me) + (ref ? " (referee)" : "") +
      (players().includes(me) ? "" : ' <span class="warn">— not a player of this game (' + players().map(esc).join(", ") + "): choose who plays this copy (Game tab)</span>") : '<span class="warn">choose who plays this copy (Game tab)</span>') + "</div>";
    const btn = (id, t) => '<button type="button" data-mp="' + id + '">' + t + "</button>";
    const wait = waitingFor();
    const acts = [];
    if (step === "DEC" || step === "CPO") {
      const what = step === "DEC" ? "declare tailing and formations for your aircraft (Initiative tab)" : "declare, change or cancel the attacks of your aircraft (Combat tab: fixed guns, defensive fire, jettison)";
      h += '<div class="mpline">' + (ref ? "Orders received from: " + (Object.keys(M.got).map(esc).join(", ") || "nobody yet") + (wait.length ? ' · <span class="warn">waiting for ' + wait.map(esc).join(", ") + "</span>" : "") :
        what[0].toUpperCase() + what.slice(1) + ", then send your orders to the referee." + (M.sent === step + state.turn ? ' <span class="ok">Orders sent.</span>' : "")) + "</div>";
      if (ref) acts.push(btn("orders", "Import orders…"), step === "DEC" ? btn("init", "Roll initiative and start the moves") : btn("cbres", "Resolve declared attacks"), btn("send", "Send game file to players"));
      else if (players().includes(me)) acts.push(btn("myorders", "Send my orders"));
    }
    if (step === "MPH") {
      h += orderStrip(M.order.map(id => state.planes.find(x => x.id === id)).filter(Boolean), mover, p => M.order.indexOf(p.id) < M.idx);
      if (mover) {
        // « Done: pass » seulement quand l'avion a bougé (ou est hors jeu) : sinon un clic de trop le sautait (comme Warbirds)
        const mine = ref || mover.owner === me, moved = mover.moved === state.turn || !!mover.status, mid = midPend();
        if (mid) {
          const S = shotOf(mid, mid.decl), tn = esc(callsign(planeById(mid.decl.tgt)));
          h += '<div class="mpline"><b>Head-on attack during the move</b> (10.3): ' + esc(callsign(mid)) + " at " + tn + ", after FP " + mid.decl.mid + ". " + (ref ? (S.errs.length ? '<span class="warn">Not allowed: ' + esc(S.errs.join("; ")) + ".</span> " : midHtml(mid, mid.decl) + " ") + "Resolve it now, before the next aircraft moves." :
            mine ? (M.hold ? '<span class="ok">File sent.</span> Waiting for the referee, who resolves it now and passes the game on.' : "The referee must resolve it before the next aircraft moves: send him the game file now.") : "Waiting for the referee to resolve it.") + "</div>";
          if (ref) acts.push(btn("midres", S.errs.length ? "Cancel this attack" : "Resolve the head-on attack (%)")); else if (mine) acts.push(btn("pass", M.hold ? "Send it to the referee again" : "Send to the referee: head-on attack"));
        } else {
        h += '<div class="mpline">Moving: <b>' + esc(callsign(mover)) + "</b> (" + esc(mover.owner || "?") + ")" + (moved && mine ? ' — <span class="ok">moved.</span> Declare its attack if you wish (Combat tab), then pass on.' : mine ? " — plot the move (Maneuver › Apply end of turn), declare its attack if you wish (Combat tab), then pass on: the game file goes to the next player." : " — waiting.") + "</div>";
        if (mine) acts.push(btn("mv", "Maneuver tab"), moved ? btn("pass", "Done: pass to next aircraft") : '<button type="button" disabled title="Apply end of turn first (Maneuver tab)">Done: pass to next aircraft (move first)</button>');
        }
      }
    }
    if (ref && ["MPH", "END", "CPO"].includes(step)) { h += oomTable(); acts.push(btn("oom", "OOM file for all players")); }
    if (ref && ["END", "CPO"].includes(step)) h += declTable();   // contrôle avant résolution (05ia)
    if (step === "END") {
      const nd = declaredAttacks().length + declaredDef().length + declaredJett().length;
      h += '<div class="mpline">' + (ref ? "Combat Phase: request the players' combat orders if needed, resolve the declared attacks" + (nd ? " (" + nd + " to resolve)" : "") + ", roll the end of turn checks (Combat tab), then start the next game turn." : "Waiting for the referee (Combat Phase, end of turn).") + "</div>";
      if (ref) acts.push(btn("cpo", "Request combat orders"), btn("cbres", "Resolve declared attacks"), btn("cbtab", "Combat tab"), btn("rep", "Turn report for all players"), btn("next", "Next game turn"));
    }
    acts.push(btn("import", "Import game file…"));
    bar.innerHTML = h + '<div class="actions">' + acts.join("") + "</div>";
  }
  let mpMsg = "";
  $("mpBar").addEventListener("click", e => {
    const k = e.target.dataset.mp; if (!k) return;
    const M = mpOf();
    if (k === "send") sendGame("players");
    if (k === "oom") sendOom(); if (k === "rep") sendReport();
    if (k === "orders") $("mpOrdersFile").click();
    if (k === "myorders") sendOrders();
    if (k === "init") {
      rollInitiative(); const O = orderOf(); M.order = O ? O.list.map(p => p.id) : []; M.idx = 0; mpAdvance("MPH");
      const first = curMover(); sendGame(first ? first.owner || M.referee : "players"); sendOom(); if (first) select(first);   // OOM (05i) : pour tous les joueurs
    }
    if (k === "pass") passMover();
    if (k === "midres") resolveMid();
    if (k === "mv") showTab("mv");
    if (k === "cpo") { mpAdvance("CPO"); sendGame("players"); }
    if (k === "cbres") { mpMsg = resolveDeclared().join("\n"); if (M.step === "CPO") mpAdvance("END"); showTab("cb"); $("cbResult").textContent = mpMsg; }
    if (k === "cbtab") showTab("cb");
    if (k === "next") { sendReport(); advanceTurn(); state.planes.forEach(q => { q.undo = null; }); mpAdvance("DEC"); sendGame("players"); }
    if (k === "import") $("gmFile").click();
    refresh();
  });
  $("mpOrdersFile").addEventListener("change", e => {
    const fs = [...e.target.files]; e.target.value = "";
    Promise.all(fs.map(f => f.text().then(t => { try { return importOrders(JSON.parse(t)); } catch (err) { return f.name + ": unreadable"; } })))
      .then(msgs => { $("gmMsg").textContent = msgs.join(" · "); alert(msgs.join("\n")); refresh(); });
  });

  // ---- réglages (onglet Game) ----
  function renderMPSetup() {
    const M = mpOf(), me = meName();
    $("mpOn").checked = M.on;
    $("mpSetup").hidden = !M.on;
    if (document.activeElement !== $("mpPlayers")) $("mpPlayers").value = M.players.join(", ");
    const opts = cur => '<option value="">—</option>' + players().map(n => "<option" + (n === cur ? " selected" : "") + ">" + esc(n) + "</option>").join("");
    $("mpRef").innerHTML = opts(M.referee); $("mpMe").innerHTML = opts(me);
    $("mpOwners").innerHTML = bySide(state.planes).map(p => "<label>" + dotHtml(p) + esc(callsign(p)) + ' <select data-own="' + p.id + '">' + opts(p.owner) + "</select></label>").join("");
  }
  $("mpOn").addEventListener("change", e => { mpOf().on = e.target.checked; refresh(); });
  $("mpPlayers").addEventListener("change", e => { mpOf().players = e.target.value.split(",").map(s => s.trim()).filter(Boolean); refresh(); });
  $("mpRef").addEventListener("change", e => { mpOf().referee = e.target.value; refresh(); });
  $("mpMe").addEventListener("change", e => { try { localStorage.setItem(MP_ME_KEY, e.target.value); } catch (err) {} refresh(); });
  $("mpOwners").addEventListener("change", e => { const id = e.target.dataset.own; if (!id) return; state.planes.find(p => p.id === id).owner = e.target.value; refresh(); });

  // ---- verrous : un joueur ne touche qu'à ses avions, à son tour ; les boutons de l'arbitre sont cachés ----
  function applyLocks() {
    const lock = mpOn() && !isRef(), p = selected, mine = ownsP(p), mover = curMover(), M = mpOf();
    ["inRoll", "addPlane", "delPlane", "mvNextTurn", "gmPrev", "gmNext", "gmNew", "cbFire", "cbDFire", "cbRkFire", "cbJett", "sStatus"].forEach(id => { $(id).hidden = lock; });
    document.querySelectorAll("#cbFrat button, #cbLine button, #cbBail button, #cbNl button, #cbNl select, #cbLd button, #cbGr .ref, #cbAa .ref").forEach(el => { el.hidden = lock; });      // dés jetés par l'arbitre (10.5)
    $("inDecl").querySelectorAll("select, input").forEach(el => {
      const id = el.dataset.tail || el.dataset.follow || el.dataset.sfr, q = id && state.planes.find(x => x.id === id);
      if (lock && q && (q.owner !== meName() || M.step !== "DEC")) el.disabled = true;
    });
    // mouvement : à l'étape MPH, seulement l'avion dont c'est le tour (le joueur qui le pilote, ou l'arbitre)
    const canMove = !mpOn() || (isRef() ? true : (M.step === "MPH" && mover === p && mine && !M.hold));
    $("pfApply").disabled = $("pfApply").disabled || !canMove; if (mpOn() && M.hold && !isRef()) $("pfUndo").disabled = true;
    $("tab-mv").querySelectorAll("#mvLines input, #mvLines select, #mvLines button, #mvAdd, #mvClear, #mvOoc button, #mvExtra button").forEach(el => { el.disabled = !canMove || el.dataset.auto === "1"; });
    if (!canMove) $("tab-mv").querySelectorAll(".mvtop select").forEach(el => { el.disabled = true; });   // sinon : réglé par renderMv (vol au hasard, décrochage, manette bloquée)
    // combat : un joueur DÉCLARE le tir de ses avions (pendant son mouvement ou à l'étape CPO) ; l'arbitre tire
    const canDecl = mpOn() && mine && (isRef() || (M.step === "MPH" && mover === p && !M.hold) || M.step === "CPO");
    $("cbDeclare").hidden = !mpOn(); $("cbDeclare").disabled = !canDecl || !!$("cbFire").dataset.bad;
    $("cbUndecl").hidden = !(mpOn() && p.decl && p.decl.turn === state.turn); $("cbUndecl").disabled = !canDecl;
    $("cbDDecl").hidden = !mpOn(); $("cbDDecl").disabled = !canDecl;
    $("cbJettDecl").hidden = !mpOn() || !loadTxt(p); $("cbJettW").disabled = mpOn() && !canDecl;
    $("cbRkDecl").hidden = !mpOn(); $("cbRkDecl").disabled = !canDecl || !!$("cbRkFire").dataset.bad; $("cbJettDecl").disabled = !canDecl;
    $("cbGr").querySelectorAll("select, input").forEach(el => { if (!mine) el.disabled = true; }); $("cbGr").querySelectorAll('[data-gb="dec"], [data-gb="undec"]').forEach(el => { if (!canDecl) el.disabled = true; }); if (lock) $("cbAa").querySelectorAll("input").forEach(el => { el.disabled = true; });
    $("cbDGuns").querySelectorAll("input").forEach(el => { if (!mine) el.disabled = true; }); $("cbDTgt").disabled = !mine;
    $("tab-cb").querySelectorAll("#cbTgt, #cbFof, #cbRate, #cbSlip, #cbSnaps, #cbTs, #cbBurst, #cbOvr, #cbTail, #cbCrack, #cbArea, #cbSight, #cbMid, #cbRkN, #cbRkMates").forEach(el => { el.disabled = !mine; });
    if (!mine) $("cbGuns").querySelectorAll("input").forEach(el => { el.disabled = true; });
    $("sLine").disabled = lock && !mine;
  }
