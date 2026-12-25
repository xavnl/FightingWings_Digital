  // ================= « What to do now? » (repris de Warbirds Digital, 05v-quoi-faire.js ; 15/12/2026, demande de l'utilisateur) =================
  //  Bouton de l'en-tête → liste des actions de CETTE copie (arbitre ou joueur) pour l'étape en cours, dans l'ordre ; chaque action a
  //  un bouton (onglet, avion, ou bouton de la barre) et ✓ quand elle est faite ; dernière ligne : garder une copie de la partie.
  //  done : true = faite, false = à faire, null = facultative. Ouverte d'office à l'ouverture de la page (donc après chaque import
  //  de fichier) quand cette copie a quelque chose à faire et que la liste n'a pas déjà été fermée pour cette étape (localStorage).
  const WTD_SEEN = "fwd-wtd-seen:" + PAGE_DIR;
  let wtdOpen = false;
  const isMine = p => !!p && !!p.owner && p.owner === meName();
  const hasMoved = p => p.moved === state.turn;
  const cardsMissing = () => alive().some(p => !adcOf(p));       // la page construite ne contient aucune fiche (lot 8)
  const fileTo = (to, step) => esc(scenName() + " - GT" + state.turn + " - " + (step || mpOf().step) + " - to " + to + ".json");
  const sentNow = () => mpOf().fileSent === state.turn + "|" + mpOf().step;
  const wtdName = p => "<b>" + esc(callsign(p)) + "</b>";
  function wtdMove(p) {
    const moved = hasMoved(p), I = [];
    if (p !== selected) I.push({ t: "Select " + wtdName(p) + ".", go: "sel:" + p.id, done: false });
    I.push({ t: "Maneuver tab: plot the move of " + wtdName(p) + " (power, transition, one line per maneuver; first the stall, spin or dive roll if the page asks for one), then « <b>Apply end of turn</b> ».", go: "tab:mv", done: moved });
    if (!moved) I.push({ t: "Moved on paper? Same tab: « <b>Moved on paper instead?</b> », paste the move, « Check move », then « Apply end of turn ».", go: "tab:mv", done: null });
    return I;
  }
  // contrôles de fin de tour (Combat › End of turn checks) : encore à jeter
  const wtdChecks = () => {
    const n = pendingChecks().length;
    return { t: "Combat tab › <b>End of turn checks</b>: " + (n ? n + " to roll (fires, leaks, gun recharge, collisions)." : "nothing to roll now."), go: "tab:cb", done: !n };
  };
  const WTD_SAVE = { t: "Keep a copy: Game tab › « <b>Export game file</b> » at the end of every phase, and keep every file you receive or send.", go: "tab:game", done: null, save: true };

  function wtdSolo() {
    const k = phStep(), R = { head: "GT " + state.turn + " · " + GROUPS[k].name, who: "", items: [], wait: "", act: false }, I = R.items, O = orderOf();
    const roll = { t: "Initiative tab: « <b>Roll initiative</b> »; it gives the order of movement.", go: "tab:init", done: !!O };
    if (k === "I") {
      I.push({ t: "Initiative tab: declare tailing and check the formations, before rolling.", go: "tab:init", done: O ? true : null });
      I.push(roll, { t: "« <b>Next</b> » in the phase bar: Movement Phase.", go: "ph:next", done: false });
    } else if (k === "M") {
      const up = O && O.list.find(p => !hasMoved(p));
      if (!O) I.push(roll);
      else if (up) I.push(...wtdMove(up));
      else {
        I.push({ t: "All aircraft have moved. Initiative tab: declare tailing for the next turn now, if desired (8.1.1).", go: "tab:init", done: null });
        I.push({ t: "« <b>Next</b> » in the phase bar: Combat Phase.", go: "ph:next", done: false });
      }
    } else {
      if (fratList().length) I.push({ t: "Combat tab › <b>Mistaken identity</b> (10.5): roll it before any defensive fire.", go: "tab:cb", done: fratList().every(x => fratRec(x.f)) });
    if (gunsAA().length || groundDue()) I.push({ t: "Combat tab: bombs of an earlier turn and blast zones, then the <b>Anti-aircraft guns</b> (8.3), before any other fire.", go: "tab:cb", done: null });
    I.push({ t: "Combat tab: for each aircraft that can, defensive fire first, then the fixed gun attacks, then the jettisons" + (gLive().length ? ", then the attacks on ground targets" : "") + ".", go: "tab:cb", done: null });
      I.push(wtdChecks(), { t: "« <b>Next game turn</b> » in the phase bar.", go: "ph:next", done: false });
    }
    return R;
  }
  function wtdMulti() {
    const M = mpOf(), me = meName(), ref = isRef(), step = M.step, my = alive().filter(isMine);
    const R = { head: "GT " + state.turn + " · " + STEPS[step], who: me ? esc(me) + (ref ? " (referee)" : "") : "", items: [], wait: "", act: false }, I = R.items;
    if (!me || !players().includes(me)) {
      I.push({ t: "Tell the page who plays this copy: Game tab › Multiplayer › « <b>This copy is played by</b> » › your name. Without it your aircraft are locked.", go: "tab:game", done: false });
      R.act = true; return R;
    }
    if (step === "DEC" || step === "CPO") {
      const dec = step === "DEC", wait = waitingFor();
      const own = p => ({ t: wtdName(p) + (dec ? ": Initiative tab › tailing, and « follow » for a wingman." : ": Combat tab › declare, change or cancel its attacks (fixed guns, defensive fire, jettison)."),
        go: "selt:" + p.id + ":" + (dec ? "init" : "cb"), done: null });
      if (ref) {
        const others = players().filter(n => n !== me);
        if (others.length) {
          I.push({ t: "Send the game file to the players: the button downloads <i>" + fileTo("players") + "</i>; email it to " + esc(others.join(", ")) + ".", go: "mp:send", done: sentNow() });
          I.push({ t: "Wait for the players' " + ORD_NAME[step] + " files" + (wait.length ? ': <span class="warn">waiting for ' + wait.map(esc).join(", ") + "</span>" : ': <span class="ok">all received</span>') + ". Open them with « <b>Import orders…</b> ».", go: "mp:orders", done: !wait.length });
        }
        I.push(...my.map(own));
        I.push(dec ? { t: "« <b>Roll initiative and start the moves</b> »: it also downloads the game file for the player who moves first, and the order of movement (<b>OOM</b>, a text file) for all the players.", go: "mp:init", done: false } :
          { t: "« <b>Resolve declared attacks</b> ».", go: "mp:cbres", done: false });
        R.act = true;
      } else if (!my.length) R.wait = "Nothing to do: you have no aircraft in play. Wait for the referee's next file.";
      else if (M.sent === step + state.turn) R.wait = "Your " + ORD_NAME[step] + " are sent. Email the file to the referee (" + esc(M.referee) + ") if not done yet, then wait for the next game file and open it with « Import game file… ».";
      else {
        I.push(...my.map(own));
        I.push({ t: "« <b>Send my orders</b> » downloads your " + ORD_NAME[step] + " file; email it to the referee (" + esc(M.referee) + ").", go: "mp:myorders", done: false });
        R.act = true;
      }
    }
    if (step === "MPH") {
      const p = curMover(), later = M.order.slice(M.idx + 1).map(id => state.planes.find(x => x.id === id)).filter(q => q && !q.status), nx = later[0];
      if (ref && p) I.push({ t: "Send the order of movement to all the players: the button downloads <i>" + esc(scenName() + " - GT" + state.turn + " - OOM - to all players.txt") + "</i>. Send it again later to show who has moved.", go: "mp:oom", done: null });
      if (!p) R.wait = "Movement Phase: no aircraft to move.";
      else if (ref && (midPend() || mpOf().hold)) {
        const md = !midPend();
        I.push({ t: "« <b>Resolve the head-on attack (%)</b> » of " + esc(callsign(p)) + ", before any other aircraft moves (10.3). Ask the target's player first how it responds, and untick what it refuses.", go: md ? "" : "mp:midres", done: md });
        I.push({ t: "Then « <b>Done: pass to next aircraft</b> »" + (nx && nx.owner && nx.owner !== M.referee ? ": it downloads <i>" + fileTo(nx.owner) + "</i>; email it to " + esc(nx.owner) + "." : "."), go: md ? "mp:pass" : "", done: false }); R.act = true;
      } else if (midPend() && isMine(p)) {
        const t = "« <b>Send to the referee: head-on attack</b> »: it downloads <i>" + fileTo(M.referee + " (referee)") + "</i>; email it to " + esc(M.referee) + ", who resolves it at once and passes the game on (10.3).";
        if (M.hold) R.wait = "Email the file to " + esc(M.referee) + " if not done yet. The referee resolves your head-on attack now and passes the game on."; else { I.push({ t, go: "mp:pass", done: false }); R.act = true; }
      }
      else if (isMine(p) || (ref && !p.owner)) {
        const moved = hasMoved(p) || !!p.status, to = nx ? nx.owner || M.referee : M.referee + " (referee)";
        I.push(...wtdMove(p));
        I.push({ t: "If " + esc(callsign(p)) + " fires: Combat tab, choose the target and the guns, then « <b>Declare attack</b> » <small>(optional; the referee resolves it)</small>.", go: "selt:" + p.id + ":cb", done: p.decl && p.decl.turn === state.turn ? true : null });
        I.push({ t: "« <b>Done: pass to next aircraft</b> »" + (nx && nx.owner === p.owner ? ": your next aircraft, " + esc(callsign(nx)) + ", moves next (no file to send)." :
          ": it downloads <i>" + fileTo(to, nx ? "MPH" : "END") + "</i>; email it to " + esc(nx ? to : M.referee) + "."), go: moved ? "mp:pass" : "", done: false });
        R.act = true;
      } else {
        const L = later.filter(isMine);
        if (ref) I.push({ t: "Only if " + esc(p.owner) + " does not have the game file: the button downloads <i>" + fileTo(p.owner) + "</i>; email it.", go: "send:" + p.owner, done: null });
        R.wait = "Waiting for <b>" + esc(p.owner || "?") + "</b> to move " + esc(callsign(p)) + "." + (L.length ? " Your next aircraft: " + L.map(q => esc(callsign(q))).join(", ") + ". The file will come back to you." :
          ref ? " The file comes back to you after the last aircraft." : " You have no other aircraft to move this turn.");
      }
    }
    if (step === "END") {
      if (ref) {
        const nd = declaredAttacks().length + declaredDef().length + declaredJett().length + declaredGround().length;
        I.push({ t: "Optional: « <b>Request combat orders</b> » if the players may change their attacks after seeing the final positions.", go: "mp:cpo", done: null });
        if (fratList().length) I.push({ t: "Combat tab › <b>Mistaken identity</b> (10.5): roll it before resolving the attacks.", go: "tab:cb", done: fratList().every(x => fratRec(x.f)) });
        if (gunsAA().length || groundDue()) I.push({ t: "Combat tab: bombs of an earlier turn and blast zones, then the <b>Anti-aircraft guns</b> (8.3), before resolving the attacks.", go: "tab:cb", done: null });
        { const B = declBad(declReview()); if (B.length) I.push({ t: "<b>Declared attacks</b>, table in the bar: " + B.length + " cannot be fired as declared. Tell the players, or go on: what is not possible is cancelled.", done: null }); }
        if (sugBombers("blue").concat(sugBombers("red")).some(q => refFlies(q) && !liveDecl(q))) I.push({ t: "Bombers you fly: select one, Combat tab › Defensive fire › <b>Suggested targets</b>, then declare the attacks you want (optional).", go: "tab:cb", done: null });
        I.push({ t: "« <b>Resolve declared attacks</b> »" + (nd ? " (" + nd + " to resolve)." : ": no declared attack left."), go: "mp:cbres", done: !nd });
        I.push(wtdChecks(), { t: "« <b>Next game turn</b> »: it also downloads the <b>turn report</b> (a text file for all the players) and the game file for the players.", go: "mp:next", done: false });
        R.act = true;
      } else R.wait = "Nothing to do: the referee resolves the combat and starts the next turn. Wait for the referee's file.";
    }
    return R;
  }
  function wtdModel() {
    const R = mpOn() ? wtdMulti() : wtdSolo();
    if (cardsMissing()) {
      const L = alive().filter(p => !adcOf(p));
      R.items.unshift({ t: "<b>Load the data cards first</b>: « <b>Choose folder…</b> », then the folder where you keep your data cards in PDF (same as Scenario tab › « Select ADC folder… »). Without them the page cannot check moves or attacks (no card: " +
        L.slice(0, 4).map(p => esc(callsign(p))).join(", ") + (L.length > 4 ? "… " + L.length + " aircraft" : "") + "). A card not found by its name: ADC tab, one PDF at a time.", go: "adc:folder", done: false });
      R.act = true;
    }
    R.items.push(WTD_SAVE);
    return R;
  }
  const WTD_LBL = { send: "Send", orders: "Import…", myorders: "Send", init: "Roll", oom: "Send", pass: "Pass on", cbres: "Resolve", cpo: "Request", next: "Next turn", midres: "Resolve" };
  const wtdLabel = g => { const [k, a] = g.split(":"); return k === "mp" ? WTD_LBL[a] : k === "send" ? "Send" : k === "ph" ? "Next" : k === "sel" ? "Select" : k === "adc" ? "Choose folder…" : "Open"; };
  const wtdKey = () => { const M = mpOf(); return (mpOn() ? [M.gid, state.turn, M.step, M.idx, M.hold || "", meName()] : ["solo", state.turn, phStep()]).join("|"); };
  function renderWtd() {
    const R = wtdModel(), b = $("wtdBtn"), box = $("wtdPanel");
    b.classList.toggle("go", R.act); b.setAttribute("aria-expanded", String(wtdOpen));
    b.title = R.act ? "Something to do for this copy now" : "What to do in this phase";
    box.hidden = !wtdOpen; if (!wtdOpen) return;
    const n = R.items.findIndex(x => x.done === false);          // prochaine action obligatoire : en gras
    box.innerHTML = '<div class="wtdhead"><b>What to do now</b>' + (R.who ? "<span>" + R.who + "</span>" : "") + " <small>" + esc(R.head) + '</small><button type="button" class="mini" data-wtd="close" title="Close" aria-label="Close">✕</button></div>' +
      (adcFolderNote ? '<p class="wtdwait" role="status">' + esc(adcFolderNote) + "</p>" : "") +
      (R.wait ? '<p class="wtdwait">' + R.wait + "</p>" : "") +
      '<ol class="wtdlist">' + R.items.map((x, i) => '<li class="' + (x.done === true ? "done" : "") + (i === n ? " next" : "") + (x.save ? " save" : "") + '">' +
        '<span class="wtdmark">' + (x.done === true ? "✓" : x.done === false ? "○" : "·") + "</span><span>" + x.t + "</span>" +
        (x.go ? '<button type="button" class="mini" data-wtd="' + esc(x.go) + '">' + wtdLabel(x.go) + "</button>" : "") + "</li>").join("") + "</ol>";
  }
  function wtdShow(on) {
    wtdOpen = on; if (!on) adcFolderNote = "";
    if (!on) try { localStorage.setItem(WTD_SEEN, wtdKey()); } catch (e) {}
    renderWtd();
  }
  $("wtdBtn").addEventListener("click", () => wtdShow(!wtdOpen));
  $("wtdPanel").addEventListener("click", e => {
    const b = e.target.closest("[data-wtd]"); if (!b) return;
    const g = b.dataset.wtd, [kind, a, t] = g.split(":");
    if (kind === "close") wtdShow(false);
    else if (kind === "tab") showTab(a);
    else if (kind === "adc") $("scAdcBtn").click();   // ouvre tout de suite le choix du dossier, sans changer d'onglet
    else if (kind === "sel" || kind === "selt") { if (t) showTab(t); const p = state.planes.find(q => q.id === a); if (p) select(p); }
    else if (kind === "send") { sendGame(g.slice(5)); refresh(); }
    // boutons des barres : le même clic, donc la même action (sauvegarde et rafraîchissement compris)
    else { const x = $(kind === "mp" ? "mpBar" : "phBar").querySelector("[data-" + kind + '="' + a + '"]'); if (x) x.click(); }
  });
  { let seen = ""; try { seen = localStorage.getItem(WTD_SEEN) || ""; } catch (e) {} wtdOpen = wtdModel().act && seen !== wtdKey(); }
