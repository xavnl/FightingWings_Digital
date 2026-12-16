
  // ==== Sauts en parachute et sort des équipages (13.5, 13.6), nuages et désorientation (16.2) — lot 34 ====

  // ---- sauts en parachute ----
  //  p.crew[i] = "BAIL" : l'homme a quitté l'avion. p.bail { n: essais faits, n0: essais faits avant la perte de l'avion, last: tour du
  //  dernier essai, fails { i: n }, men { i: { st, wnd, n, alt, prev, fate } } } ; st : "pending" (bande VL : ouvrir ou tomber), "free", "chute",
  //  "safe" (sorti du combat ou posé), "dead". Annonce en vol : p.bailDecl { turn, all } (all : les pilotes aussi, donc vol au hasard).
  //  Avion perdu : p.downT (tour), p.downWhy (cause, choisit la ligne de la table).
  const leavingNow = p => !!(p.bailDecl && p.bailDecl.turn === state.turn && p.bailDecl.all);
  const setCrew = (p, i, v) => { crewSt(p)[i] = v; };                    // crewSt refait le tableau à chaque appel : ne pas garder l'ancien
  const aboard = p => crewSt(p).map((s, i) => i).filter(i => p.crew[i] !== "KIA" && p.crew[i] !== "BAIL");
  const bailLost = p => p.status === "destroyed" && !!p.downT;
  function bailCond(p) {
    if (!p.status) return parseCarry(p.mcarry).spin ? { need: 40, t: "spinning" } : { need: 80, t: "still flying", fly: true };
    const w = p.downWhy || "";
    if (p.boom) return { need: 30, t: "exploded" };
    if (/wing|spar|tail|spin|structure/i.test(w) || parseCarry(p.mcarry).spin) return { need: 40, t: "wing or tail lost, or spinning" };
    if (/pilot|cables|abandon/i.test(w)) return { need: 80, t: "flying without control", fly: true };
    return { need: 60, t: "shot down intact" };
  }
  //  essais permis après la perte de l'avion : un par 3 000 ft ou fraction ; aucun à 300 ft ou moins ; un seul après une explosion
  const bailMax = p => p.boom ? (p.alt <= 300 ? 0 : 1) : p.alt <= 300 ? 0 : Math.ceil(p.alt / 3000);
  const bailLeft = p => bailLost(p) ? Math.max(0, bailMax(p) - ((p.bail || {}).n || 0) + ((p.bail || {}).n0 || 0)) : 0;
  function bailExits(p) {
    const n = crewNames(p).length, e = engCount(p);
    return n <= 1 ? 1 : n === 2 ? 2 : e === 1 ? 2 : Math.min(3, e) + (/^S?H$/.test(clsOf(p)) && (!p.bay || p.bay === "snap" || p.bayS === "open") ? 1 : 0);   // classe H : soute ouverte = une sortie de plus
  }
  //  hommes qui tentent de sauter cette fois-ci (une sortie chacun ; au hasard s'il n'y a pas assez de sorties)
  function bailMen(p) {
    const P = pilotIdxs(p), all = p.status || !p.bailDecl || p.bailDecl.all;
    const A = aboard(p).filter(i => !asleep(p, i) && (all || !P.includes(i))), n = crewNames(p).length, ex = bailExits(p);
    const draw = (L, k) => { const R = [], Q = L.slice(); while (R.length < k && Q.length) R.push(Q.splice(Q.length > 1 ? dieRoll(Q.length, "bail out: who reaches the exit", p) - 1 : 0, 1)[0]); return R; };
    if (n > 2 && engCount(p) === 1) return A.filter(i => P.includes(i)).slice(0, 1).concat(draw(A.filter(i => !P.includes(i)), 1));
    return A.length <= ex ? A : draw(A, ex);
  }
  const openPit = p => /open[- ](style |air )?(cockpit|canopy)|no canopy/i.test((adcOf(p) || {}).notes || "");
  function bailMods(p, i, first, cond, exitNo) {
    const M = [], add = (v, t) => { if (v) M.push({ v, t }); }, a = adcOf(p) || {}, spin = !!parseCarry(p.mcarry).spin;
    if (first || cond.fly) {
      if (!spin) { add(-5 * Math.max(0, Math.floor(5 - p.speed)), "speed below 5.0"); add(10 * Math.max(0, Math.floor(p.speed - 6)), "speed above 6.0"); }
      if (p.alt <= 300) add(40, "altitude ≤ 300 ft"); else if (p.alt <= 1000) add(10, "altitude ≤ 1,000 ft");
      if (isInv(p.bank) && ["F", "L"].includes(clsOf(p))) add(-10, "inverted");
      if (/ejection seat/i.test(a.notes || "")) add(-20, "ejection seat");
      const c = /\(\s*\+\s*(\d+)\s+to\s+(?:the\s+)?(?:initial\s+)?bail/i.exec(a.notes || ""); if (c && first) add(+c[1], "canopy (data card)");
    }
    if (exitNo < count(p, "Exit jammed") && !openPit(p)) add(30, "exit jammed");
    if (p.crew[i] === "WIA" || p.crew[i] === "OUT") add(15, "wounded");
    if (count(p, "Major fire") + count(p, "Fuel fire")) add(20, "major fire"); else if (count(p, "Minor fire")) add(10, "minor fire");
    add(5 * (((p.bail || {}).fails || {})[i] || 0), "prior failed tries");
    return M;
  }
  const manTxt = (p, i) => crewNames(p)[i] || "crew " + (i + 1);
  const bailNote = (p, L, k) => { state.checks = (state.checks || []).concat({ turn: state.turn, key: "bail:" + p.id + ":" + k + ":" + (state.checks || []).length, text: L.join("\n") }); };
  function bailTry(p) {
    if (!bailDue(p)) return null;
    const cond = bailCond(p), b = p.bail = Object.assign({ n: 0, n0: 0, fails: {}, men: {} }, clone(p.bail || {})), first = b.n === b.n0, mvt = p.mvT || {};
    const L = [callsign(p) + " bail out, " + cond.t + " (required % ≤ " + cond.need + ", 13.6), attempt " + (b.n - b.n0 + 1) + (p.status ? " of " + bailMax(p) : "")];
    const bad = first ? (mvt.rateMax >= 3 ? "BT or ET rate used in the final move" : p.speed >= 10 ? "speed " + fmt1(p.speed) + " ≥ 10.0" : "") : "";
    const men = bailMen(p), P = pilotIdxs(p); let out = 0;
    b.n++; b.last = state.turn;
    if (!men.length) L.push("  nobody able to bail out");
    men.forEach((i, k) => {
      const M = bailMods(p, i, first, cond, k), m = modsSum(M), d = bad ? 0 : dieRoll(100, "bail out, " + manTxt(p, i) + " (13.6)", p), ok = !bad && d + m <= cond.need;
      L.push("  " + manTxt(p, i) + ": " + (bad ? "first attempt fails automatically (" + bad + ")" : "% " + d + modTxt(m) + modsTxt2(M) + " = " + (d + m) + (ok ? " ≤ " : " > ") + cond.need + (ok ? ": out of the aircraft" : ": still aboard")));
      if (!ok) { b.fails[i] = (b.fails[i] || 0) + 1; if (p.boom) { setCrew(p, i, "KIA"); L.push("    dies in the explosion"); } return; }
      out++;
      const low = bandOf(p.alt) === "VL"; b.men[i] = { st: low ? "pending" : "safe", wnd: p.crew[i] === "WIA" || p.crew[i] === "OUT", n: b.n, alt: p.alt, prev: 0, c: p.c, r: p.r, hex2: p.hex2 };
      setCrew(p, i, "BAIL"); L.push(low ? "    VL band: open the parachute now, or fall free first" : "    falls clear of the battle before opening the parachute: removed from play");
    });
    if (out > 1) Object.values(b.men).forEach(x => { if (x.n === b.n) x.grp = true; });      // sautés ensemble : −10 à la table du sort
    p.bailDecl = null;
    if (!p.status && out && activePilot(p) === undefined && men.some(i => P.includes(i) && p.crew[i] === "BAIL")) { shotDown(p, null, "abandoned by its pilot", L); }
    if (p.status && !bailLeft(p)) aboard(p).forEach(i => { setCrew(p, i, "KIA"); L.push("  " + manTxt(p, i) + " goes down with the aircraft"); });
    bailNote(p, L, "try");
    return L;
  }
  //  peut-on jeter les dés maintenant ? avion perdu : essais restants ; avion en vol : annoncé, mouvement joué, un essai par tour
  const bailDue = p => !!adcOf(p) && (p.status ? bailLeft(p) > 0 && aboard(p).length > 0 : !!(p.bailDecl && p.bailDecl.turn === state.turn) && p.moved === state.turn && (p.bail || {}).last !== state.turn);
  const manOf = (p, i) => ((p.bail || {}).men || {})[i];
  function setMan(p, i, o) { p.bail = clone(p.bail); Object.assign(p.bail.men[i], o); }
  function openChute(p, i) {
    const x = manOf(p, i); if (!x || !["pending", "free"].includes(x.st)) return;
    const L = [callsign(p) + " " + manTxt(p, i) + " opens the parachute at " + altName(x.alt)];
    if (x.st === "free") setMan(p, i, { st: "chute" });
    else {
      const d = dieRoll(10, "parachute opened without free fall (13.6)", p);
      if (d === 10) { setMan(p, i, { st: "dead" }); L.push("  D10 10: entangled on the aircraft, killed"); }
      else { const alt = x.alt - 100 <= groundAt(p) ? 0 : x.alt - 100; setMan(p, i, { st: alt <= 0 ? "safe" : "chute", alt: Math.max(0, alt) }); L.push("  D10 " + d + ": clear of the aircraft, falls 100 ft while it opens"); }
    }
    bailNote(p, L, "chute");
  }
  //  fin de tour : chute libre (D5 + 3 fois 100 ft, jamais moins que le tour d'avant), descente en parachute (100 ft par tour)
  function bailTurn(L) {
    state.planes.forEach(p => Object.keys((p.bail || {}).men || {}).forEach(i => {
      const x = manOf(p, i), who = callsign(p) + " " + manTxt(p, i);
      if (x.st === "pending") { setMan(p, i, { st: "free" }); }
      const y = manOf(p, i);
      if (y.st === "free") {
        const f = Math.max(y.prev || 0, 3 + Math.ceil(dieRoll(10, "free fall, 3 + D5 (13.6)", p) / 2)), alt = y.alt - 100 * f <= groundAt(y.c === undefined ? p : y) ? 0 : y.alt - 100 * f;
        setMan(p, i, alt <= 0 ? { st: "dead", alt: 0 } : { alt, prev: f }); L.push(who + " falls free " + 100 * f + " ft" + (alt <= 0 ? " and hits the ground: killed (13.5)" : " to " + altName(alt)));
      } else if (y.st === "chute") { const alt = y.alt - 100 <= groundAt(y.c === undefined ? p : y) ? 0 : y.alt - 100; setMan(p, i, alt <= 0 ? { st: "safe", alt: 0 } : { alt }); if (alt <= 0) L.push(who + " lands by parachute (13.5)"); }
    }));
  }
  // ---- sort de l'équipage après la partie (Operational Tables page 3) ; territoire sous le combat : state.scen.terr ----
  const TERR = { "": "not chosen", blue: "held by Blue", red: "held by Red", neutral: "neutral", sea: "at sea" };
  const FATE = [[20, ["Rescued", "Rescued", "E & E", "Rescued"]], [40, ["Rescued", "Rescued", "POW", "Rescued"]], [60, ["Rescued", "E & E", "POW", "E & E"]],
    [80, ["Rescued", "POW", "POW", "POW"]], [90, ["Rescued", "MIA", "MIA", "MIA"]], [9999, ["MIA", "MIA", "MIA", "MIA"]]];
  function fateRoll(p, i) {
    const x = manOf(p, i), T = state.scen.terr; if (!x || x.st !== "safe" || x.fate || !T) return;
    const col = T === "sea" ? 3 : T === "neutral" ? 1 : T === p.side ? 0 : 2, M = [], add = (v, t) => { if (v) M.push({ v, t }); };
    add(x.wnd ? 15 : 0, "wounded"); add(x.grp ? -10 : 0, "left with other crewmen"); add(+state.scen.fateMod || 0, "scenario");
    const d = dieRoll(100, "fate of " + manTxt(p, i) + " (13.6)", p), r = d + modsSum(M), fate = FATE.find(f => r <= f[0])[1][col];
    setMan(p, i, { fate }); bailNote(p, [callsign(p) + " " + manTxt(p, i) + ", " + TERR[T] + ": % " + d + modTxt(modsSum(M)) + modsTxt2(M) + " = " + r + ": " + fate + " (13.6)"], "fate");
  }
  //  PV de l'équipage (13.2) : perdu (tué, disparu, prisonnier) → au camp adverse ; revenu (récupéré, évadé) → à son camp
  function crewVP(p, i) {
    const x = manOf(p, i), C = crewSt(p), isP = pilotIdxs(p).includes(i), q = i === 0 && p.pilot0 ? p.pilot0 : p;
    const lost = C[i] === "KIA" || (x && (x.st === "dead" || ["MIA", "POW"].includes(x.fate))) || ((p.status === "crashed" || (bailLost(p) && !bailLeft(p))) && C[i] !== "BAIL");
    const back = !!x && ["Rescued", "E & E"].includes(x.fate);
    if (!lost && !back) return null;
    const why = lost ? (x && x.fate ? x.fate : x || C[i] === "KIA" ? "killed" : "lost with the aircraft") : x.fate === "E & E" ? "escaped" : "rescued", k = lost ? 0 : 1;
    if (!isP) return lost ? null : { back, v: 1, t: why };
    const ql = i === 0 ? q.pq : pilotQty(p, i), T = { Veteran: [5, 10], Regular: [3, 5], Green: [1, 2], Recruit: [0, 1] }[ql] || [0, 0], plus = i === 0 ? [q.ace && "ace", q.hero && "hero"].filter(Boolean) : [], one = i === 0 && lost ? [q.crack && "crack shot", q.gifted && "gifted"].filter(Boolean) : [];
    return { back, v: T[k] + plus.length * [2, 5][k] + one.length, t: why + " (" + [ql.toLowerCase()].concat(plus, one).join(", ") + ")" };
  }
  function renderBail() {
    const out = [], btn = (k, p, i, t) => '<button type="button" class="mini" data-bail="' + k + ":" + i + ":" + esc(p.id) + '">' + t + "</button>";
    state.planes.filter(adcOf).forEach(p => {
      if (bailDue(p)) { const c = bailCond(p); out.push('<p class="note">' + esc(callsign(p)) + ": " + esc(c.t) + ", " + aboard(p).length + " aboard, " + (p.status ? bailLeft(p) + " attempt" + (bailLeft(p) > 1 ? "s" : "") + " left" : "one attempt this turn") + " — % ≤ " + c.need + " with modifiers " + btn("try", p, 0, "Bail out (%)") + "</p>"); }
      else if (!p.status && p.bailDecl && p.bailDecl.turn === state.turn) out.push('<p class="note">' + esc(callsign(p)) + ": bail out announced, rolled after its move.</p>");
      Object.keys((p.bail || {}).men || {}).map(Number).forEach(i => {
        const x = manOf(p, i), w = esc(callsign(p) + " " + manTxt(p, i)) + ": ";
        if (x.st === "pending") out.push('<p class="note">' + w + "out at " + altName(x.alt) + ". " + btn("open", p, i, "Open the parachute (D10)") + " or fall free until the next turn</p>");
        else if (x.st === "free") out.push('<p class="note">' + w + "free fall, " + altName(x.alt) + " " + btn("open", p, i, "Open the parachute") + "</p>");
        else if (x.st === "chute") out.push('<p class="note">' + w + "under his parachute, " + altName(x.alt) + (x.hits ? ", " + x.hits + " / 5 hits" : "") + (selected && chuteShot(selected, p, i) ? " " + btn("shoot", p, i, esc(callsign(selected)) + " fires at him") : "") + "</p>");
        else if (x.st === "safe") out.push('<p class="note">' + w + (x.fate ? esc(x.fate) : "bailed out. After the game: " + (state.scen.terr ? btn("fate", p, i, "Fate (%)") : "choose the territory below (Scenario tab), then roll his fate")) + "</p>");
        else out.push('<p class="note">' + w + "killed while bailing out</p>");
      });
    });
    $("cbBailSec").hidden = !out.length; $("cbBail").innerHTML = out.join("");
  }
  $("cbBail").addEventListener("click", e => {
    const b = e.target.closest("[data-bail]"); if (!b) return; const [k, i, ...id] = b.dataset.bail.split(":"), p = planeById(id.join(":")); if (!p) return;
    if (k === "try") bailTry(p); else if (k === "open") openChute(p, +i); else if (k === "shoot") fireChute(selected, p, +i); else fateRoll(p, +i);
    refresh();
  });

  // ---- nuages (16.2) : state.scen.clouds [{ b, t }] en ft, sur toute la carte ; au ras de la base ou du sommet = en dehors ----
  function mergeClouds(L) {
    const S = L.map(c => ({ b: Math.max(0, Math.round(Math.min(c.b, c.t) / 100) * 100), t: Math.round(Math.max(c.b, c.t) / 100) * 100 })).filter(c => c.t > c.b).sort((x, y) => x.b - y.b), out = [];
    S.forEach(c => { const l = out[out.length - 1]; if (l && c.b <= l.t) l.t = Math.max(l.t, c.t); else out.push(c); });
    return out;
  }
  const cloudsTxt = () => (state.scen.clouds || []).map(c => c.b + "-" + c.t).join(", ");
  const readClouds = t => mergeClouds([...String(t).matchAll(/(\d[\d ]*)\s*(?:-|–|to)\s*(\d[\d ]*)/g)].map(m => ({ b: +m[1].replace(/ /g, ""), t: +m[2].replace(/ /g, "") })));
  const inCloud = alt => (state.scen.clouds || []).some(c => alt > c.b && alt < c.t);
  const burning = p => (p.crits || []).some(c => ["Minor fire", "Major fire", "Fuel fire"].includes(critBase(c)));
  //  v ne voit pas q : un nuage entre les deux, ou l'un des deux dans un nuage à plus de 1 de portée (2 si q est en feu)
  function cloudHides(v, q) {
    if (!(state.scen.clouds || []).length) return false;
    if (inCloud(v.alt) || inCloud(q.alt)) return totalRange(v, q) > (burning(q) ? 2 : 1);
    const lo = Math.min(v.alt, q.alt), hi = Math.max(v.alt, q.alt); return state.scen.clouds.some(c => lo <= c.b && hi >= c.t);
  }
  const lostInCloud = p => !!parseCarry(p.mcarry).dis && (inCloud(p.alt) || nightOn());   // désorienté, encore dans un nuage ou de nuit : vol au hasard
  const rndWho = p => pilotGone(p) ? "pilot unconscious" : leavingNow(p) ? "pilot bailing out" : lostInCloud(p) ? "pilot disoriented" : "recruit confused after a turn stall";
  //  jets d'orientation (16.2) : modificateurs du pilote au décrochage, plusieurs pilotes, pas d'entraînement aux instruments, instruments perdus
  const inForm = p => { const l = leaderOf(p); return !!(l && formationCheck(p, l).ok); };
  function orientMods(p, blind) {                                        // blind : dans un nuage, ou nuit sans lune
    const M = [], add = (v, t) => { if (v) M.push({ v, t }); };
    add({ Recruit: 10, Green: 5, Veteran: -10 }[p.pq] || 0, p.pq.toLowerCase() + " pilot"); add(p.gifted ? -10 : 0, "gifted pilot"); add(wiaMod(p), "pilot wounded");
    add(pilotIdxs(p).length > 1 ? -10 : 0, "several pilots"); add(p.noInst || (nightOn() && p.pq === "Recruit") ? 20 : 0, "no instrument or night training");
    add(blind && count(p, "Flight instruments out") && !inForm(p) ? 50 : 0, "flight instruments lost");
    return M;
  }
  //  à la fin du mouvement (avant de changer l'avion) : { text, on } ; on = désorienté (report « DISO »)
  function cloudCheck(p, R, cs0, dry) {                           // dry : seulement dire s'il y a un contrôle à faire
    const nt = nightOn(); if ((!(state.scen.clouds || []).length && !nt) || R.crash || R.destroyed || pilotGone(p)) return null;
    const inEnd = inCloud(R.endAlt), touch = R.track.some((q, i) => (q.fp || i === R.track.length - 1) && inCloud(q.alt)), blind = touch || state.scen.night === "none";
    const M = orientMods(p, blind), m = modsSum(M), rule = nt ? "32.3" : "16.2", roll = t => dieRoll(100, t + " (" + rule + ")", p);
    if (cs0.dis && (nt || inCloud(p.alt))) {
      if (dry) return true;
      if (!inEnd && !nt) return { on: true, text: "Disoriented pilot out of the clouds: normal flight from the next turn (16.2)" };
      const d = roll("reorientation"), r = d + m, lim = inEnd ? 20 : 40; return { on: r > lim, text: "Reorientation: % " + d + modTxt(m) + modsTxt2(M) + " = " + r + (r > lim ? " > " + lim + ": still disoriented" : " ≤ " + lim + ": reoriented") + " (" + rule + ")" };
    }
    //  de nuit : seuil 51 pour les manœuvres de nuit, sinon 80 comme dans un nuage ; instruments perdus : jet même sans manœuvre
    const noIns = count(p, "Flight instruments out") && !inForm(p) && (inEnd || state.scen.night === "none") ? ["flight instruments lost"] : [];
    const nw = nt ? nightRisks(p, R).concat(state.scen.night === "none" ? noIns : []) : [], need = nw.length ? 51 : 80;
    const why = nw.length ? nw : !touch ? [] : [R.anyInv && "inverted", Math.max(Math.abs(p.pitch), Math.abs(R.endPitch)) >= 2 && "steep or vertical attitude", R.slipKind, R.rateMax >= 2 && RATES[R.rateMax] + " rate"].concat(noIns).filter(Boolean);
    if (!why.length) return null; if (dry) return true;
    const d = roll("disorientation"), r = d + m;
    return { on: r >= need, text: (nw.length ? "Night flight (" : "In clouds (") + why.join(", ") + "): % " + d + modTxt(m) + modsTxt2(M) + " = " + r + (r >= need ? " ≥ " + need + ": disoriented, no attacks, no tailing, random flight " + (nt ? "until reoriented" : "while in clouds") : ": no disorientation") + " (" + rule + ")" };
  }
  //  table du temps (Operational Tables page 3) ; bandes touchées : de lo à hi (indices de BANDS)
  function rollWeather(lo, hi, mod) {
    const d = dieRoll(10, "combat scale weather (16.2)"), r = d + mod, out = [], all = []; for (let b = lo; b <= hi; b++) all.push(b);
    const add = (b, deck) => {
      const base = (b ? BANDS[b][1] - 1 : 0) + Math.ceil(dieRoll(10, "cloud base, D5 (" + BANDS[b][0] + ")") / 2), th = deck ? 1000 * Math.ceil(dieRoll(10, "deck thickness, D5") / 2) : 100 * dieRoll(10, "layer thickness, D10");
      out.push({ b: 1000 * base, t: 1000 * base + th });
    };
    const layer = b => add(b, false), deck = b => add(b, true);
    if (r === 2) layer(hi); else if (r === 3) { layer(hi); deck(lo); } else if (r === 4) { layer(hi); layer(lo); deck(lo); } else if (r === 5) layer(lo);
    else if (r === 6) { deck(lo); all.forEach(layer); } else if (r === 7) { deck(lo); layer(hi); } else if (r === 8) { all.forEach(deck); layer(hi); } else if (r >= 9) { deck(lo); deck(lo); layer(hi); deck(hi); }
    state.scen.clouds = mergeClouds(out);
    return "D10 " + d + modTxt(mod) + " = " + r + ": " + (out.length ? state.scen.clouds.map(c => c.b + " to " + c.t + " ft").join(", ") : "no clouds");
  }
  const cloudGroup = new THREE.Group(); world.add(cloudGroup); let cloudKey = "";
  function drawClouds() {
    const key = cloudsTxt() + "|" + state.scen.base + "|" + state.scen.board; if (key === cloudKey) return; cloudKey = key; clearGroup(cloudGroup);
    (state.scen.clouds || []).filter(c => c.t > state.scen.base).forEach(c => {
      // gris, dessus et dessous plus marqués que les côtés ; pas de dessous quand il touche le niveau de la carte
      const b = Math.max(c.b, state.scen.base), h = (c.t - b) * ftUnit, mat = o => new THREE.MeshBasicMaterial({ color: 0x7d8b9b, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
      const side = mat(0.16), top = mat(0.3), low = mat(b > state.scen.base ? 0.3 : 0), m = new THREE.Mesh(new THREE.BoxGeometry(MAP_W, h, MAP_H), [side, side, top, low, side, side]); low.visible = b > state.scen.base;
      m.position.y = (b - state.scen.base) * ftUnit + h / 2 + 0.6; cloudGroup.add(m);
    });
  }
  function renderClouds() {
    if (document.activeElement !== $("scClouds")) $("scClouds").value = cloudsTxt();
    $("scTerr").value = state.scen.terr || ""; if (document.activeElement !== $("scFate")) $("scFate").value = state.scen.fateMod || 0;
    const I = alive().filter(p => inCloud(p.alt)); $("scCloudNote").textContent = I.length ? "In clouds now: " + I.map(callsign).join(", ") : "";
    drawClouds(); renderNight();
  }
  $("scTerr").innerHTML = Object.keys(TERR).map(k => '<option value="' + k + '">' + TERR[k] + "</option>").join("");
  ["scWxLo", "scWxHi"].forEach((id, k) => { $(id).innerHTML = BANDS.map(([b], i) => '<option value="' + i + '"' + (i === (k ? 3 : 1) ? " selected" : "") + ">" + b + "</option>").join(""); });
  $("scClouds").addEventListener("change", e => { state.scen.clouds = readClouds(e.target.value); e.target.value = cloudsTxt(); refresh(); });
  $("scWxRoll").addEventListener("click", () => { const a = +$("scWxLo").value, b = +$("scWxHi").value; $("scWxMsg").textContent = rollWeather(Math.min(a, b), Math.max(a, b), +$("scWxMod").value); refresh(); });
  $("scTerr").addEventListener("change", e => { state.scen.terr = e.target.value; refresh(); });
  $("scFate").addEventListener("input", e => { state.scen.fateMod = Math.round(+e.target.value || 0); refresh(); });
  $("sNoInst").addEventListener("change", e => { selected.noInst = e.target.checked; refresh(); });
  //  cinq tours de suite hors de vue de l'ennemi : sort du combat (16.2) ; signalé, décidé par les joueurs
  function hiddenTurn(L) {
    const nt = nightOn(), lim = nt ? 3 : 5; if (!(state.scen.clouds || []).length && !nt) return;      // de nuit : trois tours (32.3)
    alive().forEach(p => { const V = alive().filter(v => enemies(v, p)); p.hid = V.length && V.every(v => unseenWhy(v, p)) ? (p.hid || 0) + 1 : 0; if (p.hid === lim) L.push(callsign(p) + (nt ? ": out of sight of every enemy three night turns in a row, may disengage (32.3)" : ": hidden by clouds five turns in a row, disengaged: remove it from play (16.2)")); });
  }

  // ---- incendie de cockpit (17.1) ----
  const pitFire = p => { const a = adcOf(p) || {}; return /cockpit fire vulnerab/i.test(a.notes || "") || /spitfire|hurricane|\bI-?15\b|\bI-?15bis|\bI-?153\b|\bI-?16\b/i.test(a.name || ""); };
  // ---- moteurs au milieu ou à l'arrière (17.4) : "both" Do 335, "mid" pas de modificateur avant / arrière, "push" inversés ----
  const engPlace = a => { const n = (a && a.name) || "", t = n + " " + ((a && a.notes) || "");
    return /do[ .-]*335/i.test(n) ? "both" : /pusher/i.test(t) || /me[ .-]*163|J7W|saab[ -]*21|XP-5[456]/i.test(n) ? "push" :
      /P-39|P-400|airacobra|P-63|king ?cobra/i.test(n) || /mid[- ]?(mounted|fuselage)/i.test(t) || (engines(a) === 1 && /\bjet\b|turbojet/i.test((a && a.engine) || "")) ? "mid" : ""; };
