  // ================= Bandeau de phase (partie solo) : tour + phase, texte officiel de la Combat Scale Sequence of Play =================
  //  (8.0, dernière page des Play Aids « ...-385 »). Simplifié le 11/12/2026 (utilisateur : « le bandeau me semble compliqué ») :
  //  le bandeau du haut ne garde que les 3 phases numérotées des règles (Initiative Phase 8.1, Movement Phase 8.2, Combat Phase
  //  8.3, affichées avec ce nom + numéro) ; le détail (chaque point de la Sequence of Play, y compris ceux que la page ne gère
  //  pas — grisés, avec le pourquoi en info-bulle) est un rappel repliable dans l'onglet concerné (Initiative / Maneuver /
  //  Combat), pas dans le bandeau. En multijoueur, la barre PBEM (05h-mp.js) remplace le bandeau (mêmes noms de phase).
  const PH_ORDER = ["I", "M", "C"];
  const GROUPS = {
    I: {
      name: "Initiative Phase", num: "8.1", tab: "init", hint: "Declare tailing, roll initiative, then move in agility order (Initiative tab).", steps: [
        { text: "Declare tailing if in parameters and desired (8.1.1)." },
        { text: "Roll D10 for each A/C, or formation set requiring initiative." },
        { text: "Agility order = X, H+, M, F and L by load, unsighted A/C (U class and gliders move first within their class)." }
      ]
    },
    M: {
      name: "Movement Phase", num: "8.2", tab: "mv", hint: "Move each aircraft in turn, checking dives, stalls, overstress and GLOC (Maneuver tab).", steps: [
        { text: "Move ground and naval units (18.1 & 26.3).", empty: "no ground or naval units on this page" },
        { text: "Dangerous dive, compressibility, stall & spin checks." },
        { text: "Move A/C in order of agility & initiative no. or rank. Resolve ties at initiative number's time to move." },
        { text: "Head-on attacks allowed during movement (10.3)." },
        { text: "Defensive fire, return head-on shots allowed." },
        { text: "Strafing, skip bombs, parafrags, CB dispenser drops and torpedo bombing allowed during movement (19 & 21).", empty: "ground attack and torpedo bombing are not handled by the page" },
        { text: "Reactive AAA fire allowed.", empty: "ground anti-aircraft fire is not handled by the page (by hand, if any)" },
        { text: "Roll for overstress, GLOC and red out checks.", note: "rolled by the page at « Apply end of turn »; an unconscious pilot then flies at random (5.7.1)" },
        { text: "Check for pilot disorientation for cloud or night flying.", empty: "cloud / night disorientation is not handled by the page" }
      ]
    },
    C: {
      name: "Combat Phase", num: "8.3", tab: "cb", hint: "Fire, resolve defensive fire and jettisons, then check fires, fuel and collisions (Combat tab).", steps: [
        { text: "Resolve bombs whose TOF expired the previous turn.", empty: "no timed bombs: Combat › Stores only handles jettison" },
        { text: "Resolve searchlight actions (evasions, then new captures).", empty: "searchlights are not handled by the page" },
        { text: "Resolve air-to-ground blast zone, then AAA attacks.", empty: "air-to-ground and AAA attacks are not handled by the page" },
        { text: "Resolve defensive gunfire from X, H+, M class A/C.", note: "the page does not yet order defensive fire by class" },
        { text: "Resolve defensive gunfire from L, F class A/C.", note: "the page does not yet order defensive fire by class" },
        { text: "Resolve air-to-air gun and rocket attacks.", note: "rockets are not handled by the page" },
        { text: "Launch weapons, jettison stores from A/C." },
        { text: "Resolve air-to-ground attacks: strafes, rockets, TOF expiring bombs, torpedoes.", empty: "air-to-ground attacks are not handled by the page" },
        { text: "Resolve fires, explosions or other progressive damage." },
        { text: "Check for air-to-air collisions." },
        { text: "Resolve combat scale forced landings or ditchings.", empty: "forced landings and ditchings are not handled by the page" },
        { text: "Resolve aircrew bail out attempts (13.6).", empty: "parachute bail-out is not handled by the page" }
      ]
    }
  };
  const nextPh = (k, d) => PH_ORDER[clamp(PH_ORDER.indexOf(k) + d, 0, PH_ORDER.length - 1)];
  function phStep() { if (!GROUPS[state.phase]) state.phase = PH_ORDER[0]; return state.phase; }
  function resetPhStep() { state.phase = PH_ORDER[0]; }
  // rappel repliable des points de la SOP, posé une fois dans chaque onglet concerné (toujours à jour, que l'onglet soit ouvert ou non)
  function sopList(k) {
    const g = GROUPS[k];
    return '<details><summary>Sequence of Play — ' + esc(g.name) + " (" + g.num + ")</summary><ol>" + g.steps.map(s =>
      "<li" + (s.empty ? ' class="empty" title="' + esc(s.empty + ": not handled by the page.") + '"' : "") + ">" + esc(s.text) +
      (s.note ? " <small>(" + esc(s.note) + ")</small>" : "") + "</li>").join("") + "</ol></details>";
  }
  // rangée des phases : cur = phase en cours (bandeau solo et barre multijoueur)
  function sopStrip(cur) {
    const ci = PH_ORDER.indexOf(cur);
    return '<div class="sop">' + PH_ORDER.map((k, i) => {
      const G = GROUPS[k];
      return '<span class="' + (i < ci ? "done" : i === ci ? "cur" : "") + '" title="' + esc(G.name + " (" + G.num + ")") + '">' + G.name + (i < ci ? " ✓" : "") + "</span>";
    }).join("") + "</div>";
  }
  // ordre de mouvement : pastilles (grisées = déjà passées, orange = à jouer) ; un clic sélectionne l'avion
  const orderStrip = (L, cur, done) => '<div class="mporder">' + L.map(p => '<button type="button" class="mpchip' + (p === cur ? " cur" : done(p) ? " done" : "") + '" data-up="' + p.id + '">' +
    esc(callsign(p)) + (p.owner ? " <small>" + esc(p.owner) + "</small>" : "") + "</button>").join('<span class="mpsep">›</span>') + "</div>";
  ["phBar", "mpBar"].forEach(id => $(id).addEventListener("click", e => {
    const b = e.target.closest("[data-up]"); if (b) select(state.planes.find(p => p.id === b.dataset.up));
  }));
  const MP_PHASE = { DEC: "I", MPH: "M", END: "C", CPO: "C" };   // étape PBEM → phase des règles
  function renderPhBar() {
    const bar = $("phBar"), solo = !mpOn();
    bar.hidden = !solo;
    ["init", "mv", "cb"].forEach(t => { const b = $("tabbtn-" + t); if (b) b.classList.remove("phase"); });
    PH_ORDER.forEach(k => { const el = $("sop" + (k === "I" ? "Init" : k === "M" ? "Mv" : "Cb")); if (el) el.innerHTML = sopList(k); });
    if (!solo) { $("tabbtn-" + GROUPS[MP_PHASE[mpOf().step] || "I"].tab).classList.add("phase"); return; }
    const k = phStep(), g = GROUPS[k], last = k === PH_ORDER[PH_ORDER.length - 1];
    $("tabbtn-" + g.tab).classList.add("phase");
    const O = k === "M" ? orderOf() : null, isDone = p => p.moved === state.turn, up = O && O.list.find(p => !isDone(p));
    bar.innerHTML = "<div>" + sopStrip(k) + "<b>GT " + state.turn + " · " + g.name + " (" + g.num + ")</b>" + (O ? " · " + O.list.filter(isDone).length + " / " + O.list.length + " moved" : "") +
      "<br><small>" + esc(g.hint) + "</small>" + (O ? orderStrip(O.list, up, isDone) + "<div>" + (up ? "Moving: <b>" + esc(callsign(up)) + "</b>" : "All aircraft have moved this turn.") + "</div>" :
        k === "M" ? '<div class="warn">Initiative not rolled yet for this turn (Initiative tab).</div>' : "") + "</div>" +
      '<div class="actions" style="margin:0"><button type="button" data-ph="back"' + (k === PH_ORDER[0] ? " disabled" : "") + '>◀</button>' +
      (last ? '<button type="button" data-ph="next">Next game turn ▶</button>' : '<button type="button" data-ph="next">Next: ' + GROUPS[nextPh(k, 1)].name + " ▶</button>") + "</div>";
  }
  $("phBar").addEventListener("click", e => {
    if (!e.target.dataset.ph) return;
    if (e.target.dataset.ph === "back") state.phase = nextPh(phStep(), -1);
    else if (phStep() === PH_ORDER[PH_ORDER.length - 1]) { advanceTurn(); resetPhStep(); }
    else state.phase = nextPh(phStep(), 1);
    showTab(GROUPS[phStep()].tab);
    const O = e.target.dataset.ph === "next" && state.phase === "M" ? orderOf() : null, up = O && O.list.find(p => p.moved !== state.turn);
    if (up) select(up); else refresh();                          // Movement Phase : premier avion à bouger
  });
