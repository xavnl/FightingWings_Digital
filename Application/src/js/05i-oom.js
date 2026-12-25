  // ================= Ordre de mouvement publié par l'arbitre (« OOM », 22/12/2026, demande de l'utilisateur) =================
  //  Texte à envoyer à tous les joueurs (format habituel des arbitres PBEM) : notes, avions déjà bougés, avions à bouger, dans l'ordre :
  //   « 4.0 = Zero #4 = 3932 N, 9.8, 4.5, LB, -2.0, LVL / Regular - Xavier, wingman (ammo used N1 3/6, W2 jam) (2H/0C) <<< Up Next »
  //  et tableau récapitulatif dans la barre multijoueur de l'arbitre. Tout est déduit de la partie : rien à sauvegarder. Les tirs déclarés
  //  (secrets) n'y figurent jamais.
  const OOM_CLS = { X: "X", H: "H", M: "M", unsighted: "unsighted" };
  function oomData() {
    const O = orderOf(); if (!O) return null;
    const M = mpOf(), I = initOf(), mp = mpOn() && M.step !== "DEC";
    const list = mp && M.order.length ? M.order.map(planeById).filter(Boolean) : O.list;   // ordre figé au jet en multijoueur
    const up = mp ? curMover() : list.find(p => !p.status && p.moved !== state.turn);
    return { O, I, list, up: up && !up.status && up.moved !== state.turn ? up : null };
  }
  //  étiquette : « TR Zero #1 » (tailing), « with Zero #1 » (suit son leader), sinon classe particulière et initiative
  function oomInit(p, D) {
    const f = D.O.follows[p.id], to = f && planeById(f.to), r = D.I.rolls[p.id];
    if (to) return (/^tails/.test(f.why) ? "TR " : "with ") + callsign(to);
    const num = !r ? "?" : (D.I.sfr || {})[p.id] ? "SF" : fmt1(r.fin) + (r.tb.length ? " (tie " + r.tb.join(", ") + ")" : "");
    return [OOM_CLS[D.O.grp[p.id]], num, D.O.isO(p) ? "U" : ""].filter(Boolean).join(" ");
  }
  const oomRole = p => wingmenOf(p).length ? "leader" : leaderOf(p) ? "wingman" : "";
  const oomPos = p => posName(p) + " " + HEADINGS[p.head] + ", " + altName(p.alt) + ", " + speedText(p) + ", " + BANKS[p.bank] + ", " + signed(p.acc) + ", " + pitchName(p.pitch, p.bank);
  //  munitions CONSOMMÉES sur le total de départ, comme les crochets de la ligne de position (« 3MG » des arbitres = 3 tirées) ; arme pleine et
  //  en état : rien d'écrit ; ailes gauche et droite réunies si égales
  function oomGuns(p) {
    const a = adcOf(p), S = {};
    ((a && a.guns) || []).forEach(g => {
      const out = (p.gunsOut || []).includes(g.id), left = p.ammo && p.ammo[g.id] !== undefined ? p.ammo[g.id] : g.ammo, s = g.id.split("-")[0];
      const u = Math.round((g.ammo - left) * 10) / 10;
      (S[s] = S[s] || []).push([g.id, [u > 0 ? u + "/" + (g.mags ? g.mags[0] + "x" + g.mags[1] : g.ammo) : "", out ? ((p.jamDef || {})[g.id] > 0 ? "jam" : "out") : ""].filter(Boolean).join(" ")]);
    });
    const L = Object.keys(S).flatMap(s => S[s].every(x => x[1] === S[s][0][1]) ? [[s, S[s][0][1]]] : S[s]).filter(x => x[1]).map(x => x.join(" "));
    return L.length ? "ammo used " + L.join(", ") : "";
  }
  function oomState(p) {
    const s = [p.load, p.mcarry.trim(), firesOf(p).length ? "on fire" : "", isSevere(p) ? "severely damaged" : "", p.wia ? "pilot wounded" : ""];
    return s.filter(Boolean).join(", ");
  }
  const oomHits = p => p.hits || critNum(p) ? (p.hits || 0) + "H/" + critNum(p) + "C" : "";
  function oomNotes(D) {
    const L = D.list.filter(p => !p.status), N = [], names = P => P.map(callsign).join(", ");
    L.forEach(p => { const f = D.O.follows[p.id]; if (f && /^tails/.test(f.why)) N.push(callsign(p) + " tails " + callsign(planeById(f.to)) + "."); });
    const led = L.filter(leaderOf), inF = led.filter(p => (D.I.inForm || {})[p.id]);
    if (inF.length) N.push("In formation: " + [...new Set(inF.map(leaderOf))].map(l => names(inF.filter(p => leaderOf(p) === l)) + " with " + callsign(l)).join("; ") + ".");
    else if (led.length) N.push("Nobody in formation.");
    const uns = L.filter(p => D.O.uns(p)); if (uns.length) N.push("Unsighted at the start of the turn: " + names(uns) + ".");
    const ooc = L.filter(p => D.O.isO(p)); if (ooc.length) N.push("Out of control: " + names(ooc) + ".");
    const sf = L.filter(p => (D.I.sfr || {})[p.id]); if (sf.length) N.push("Simplified flight (SF): " + names(sf) + ".");
    Object.keys(D.I.sides || {}).forEach(c => N.push((c === "S" ? "Simplified flight" : "Class " + c) + " side roll: " + Object.keys(D.I.sides[c]).map(s => SIDES[s].name + " " + D.I.sides[c][s]).join(", ") + " (lower moves first)."));
    return N;
  }
  function oomText() {
    const D = oomData(); if (!D) return "";
    const line = p => oomInit(p, D) + " = " + callsign(p) + " = " + oomPos(p) + " / " + p.pq + (p.ace ? " ace" : "") + (p.hero ? " hero" : "") +
      (p.owner ? " - " + p.owner : "") + (oomRole(p) ? ", " + oomRole(p) : "") + [oomGuns(p), oomHits(p), oomState(p)].filter(Boolean).map(t => " (" + t + ")").join("") + (p === D.up ? " <<< Up Next" : "");
    const L = D.list.filter(p => !p.status), done = L.filter(p => p.moved === state.turn), todo = L.filter(p => p.moved !== state.turn), N = oomNotes(D), ref = mpOn() ? mpOf().referee : "";
    return ["T" + state.turn + " OOM", scenName() + " - game turn " + state.turn + (state.scen.len ? " / " + state.scen.len : ""), ""]
      .concat(N.length ? ["Notes:"].concat(N.map((t, i) => (i + 1) + ". " + t), "") : [])
      .concat("Already Moved:", done.length ? done.map(line) : "None", "", "Not Yet Moved:", todo.length ? todo.map(line) : "None")
      .concat(ref ? ["", ref] : []).join("\r\n") + "\r\n";
  }
  function sendOom() {
    const t = oomText(); if (!t) return;
    download(t, scenName() + " - GT" + state.turn + " - OOM - to all players.txt");
  }
  // ---- onglet Initiative : aperçu, copie, fichier ----
  function renderOom() {
    const t = oomText();
    $("inOom").textContent = t; $("inOomBox").hidden = !t;
  }
  $("inOomSave").addEventListener("click", sendOom);
  $("inOomCopy").addEventListener("click", () => copyText(oomText(), $("inOomCopy"), "Copy the OOM"));
  // ---- tableau récapitulatif de l'arbitre (barre multijoueur, 05h) ----
  let oomOpen = true;
  function oomTable() {
    const D = oomData(); if (!D) return "";
    const n = D.list.filter(p => p.moved === state.turn).length;
    const st = p => p.status ? '<span class="neg">' + esc(p.status) + "</span>" : p.moved === state.turn ? '<span class="ok">✓ moved</span>' : p === D.up ? '<b class="warn">Up next</b>' : "to move";
    return '<details class="oom"' + (oomOpen ? " open" : "") + "><summary>Order of movement (OOM) — " + n + " / " + D.list.length + ' moved</summary><div class="table-wrap"><table><thead><tr><th>#</th><th>Aircraft</th><th>Player</th><th>Init.</th><th>Status</th><th>Position</th><th>Notes</th></tr></thead><tbody>' +
      D.list.map((p, i) => '<tr class="row' + (p === D.up ? " cur" : p.status || p.moved === state.turn ? " done" : "") + '" data-up="' + p.id + '"><td>' + (i + 1) + "</td><td>" + dotHtml(p) + esc(callsign(p)) + "</td><td>" + esc(p.owner || "—") + "</td><td>" + esc(oomInit(p, D)) + "</td><td>" + st(p) +
        "</td><td>" + esc(oomPos(p)) + "</td><td>" + esc([oomHits(p), oomState(p)].filter(Boolean).join(" · ")) + "</td></tr>").join("") + "</tbody></table></div></details>";
  }
  $("mpBar").addEventListener("toggle", e => { if (e.target.classList.contains("oom") && !e.target.classList.contains("dchk")) oomOpen = e.target.open; }, true);
