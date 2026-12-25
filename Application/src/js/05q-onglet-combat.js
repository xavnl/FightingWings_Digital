  // ================= Onglet Combat : tir aux armes fixes et tir défensif de l'avion sélectionné, tirs du tour, contrôles de fin de tour =================
  const cbOpt = {};                                             // réglages du tir en préparation, par tireur (non gardés)
  const optOf = p => (cbOpt[p.id] = cbOpt[p.id] || {});
  const dfOpt = {};                                             // tir défensif en préparation, par avion
  const crewTxt = p => { const C = crewSt(p), N = crewNames(p); return C.map((s, i) => { const z = flyable(C, i) && asleep(p, i) ? "unconscious" : "", w = (p.dis || {})[i] ? "(disabled after turn " + p.dis[i] + ")" : ""; return s || z ? [N[i] || "crew " + (i + 1), s === "BAIL" ? "bailed out" : s, w, z].filter(Boolean).join(" ") : ""; }).filter(Boolean).join(", "); };
  // contrôles de fin de tour : déjà jetés ce tour ? encore à jeter (aussi pour « What to do now? », 05x)
  const checkDone = c => (state.checks || []).some(x => x.turn === state.turn && x.key === c.kind + ":" + c.p.id + ":" + (c.f || c.why));
  const pendingChecks = () => endChecks().filter(c => !checkDone(c));
  const fired0 = p => (state.shots || []).some(s => s.turn === state.turn && s.sh === p.id && isFixedShot(s));
  function renderCombat() {
    const p = selected, o = optOf(p), a = adcOf(p), mvt = thisMove(p);
    $("cbWho").textContent = callsign(p);
    // cibles : ennemis en jeu (ou abattus pendant ce combat), du plus proche au plus loin ; ✓ = dans les champs de tir
    const T = state.planes.filter(q => q.side !== p.side && canFire(q)).map(q => ({ q, S: shotOf(p, Object.assign({}, o, { tgt: q.id, burst: "normal", ts: false })) }))
      .sort((x, y) => (x.S.range === undefined ? 99 : x.S.range) - (y.S.range === undefined ? 99 : y.S.range));
    if (!o.tgt || !T.some(t => t.q.id === o.tgt)) o.tgt = (T.find(t => t.S.hOk && t.S.vOk && t.S.af) || T[0] || { q: {} }).q.id;
    $("cbTgt").innerHTML = T.map(t => '<option value="' + t.q.id + '"' + (t.q.id === o.tgt ? " selected" : "") + ">" + esc(callsign(t.q)) + " — range " + t.S.range +
      (t.S.hOk && t.S.vOk && t.S.af ? " ✓ in the fields of fire" : "") + "</option>").join("") || "<option>(no enemy)</option>";
    // armes fixes
    $("cbGuns").innerHTML = a ? a.guns.filter(g => !isDefGun(g)).map(g => {
      const out = gunOut(p, g), am = ammoLeft(p, g), on = !out && am > 0 && (!o.groups || o.groups.includes(g.id));
      return '<label title="' + esc(g.weapon) + '"><input type="checkbox" data-g="' + g.id + '"' + (on ? " checked" : "") + (out || am <= 0 ? " disabled" : "") + "> " + g.id +
        " <small>" + esc(g.weapon) + (isBig(g) ? " · separate attack (10.4)" : "") + " · ammo " + num(am) + (out ? ((p.jamDef || {})[g.id] > 0 ? " · JAMMED" + (g.rc ? " (recharge at the end of a turn)" : "") : " · OUT") : "") + " · crit " + g.crit + "</small></label>";
    }).join("") || '<small class="note">no fixed gun</small>' : "";
    // le mouvement du tireur ce tour-ci (rempli d'après Maneuver, modifiable ; à régler à la main pour un mouvement sur papier)
    const fof = o.fof !== undefined ? o.fof : (mvt ? mvt.fof : ""), rate = o.rate !== undefined ? +o.rate : (mvt ? mvt.rateMax : -1);
    const slip = o.slip !== undefined ? o.slip : (mvt ? mvt.slip : ""), snaps = o.snaps !== undefined ? +o.snaps : (mvt ? mvt.snaps : 0);
    $("cbFof").value = fof; $("cbRate").value = String(rate < 1 ? -1 : Math.min(3, rate)); $("cbSlip").value = slip; if (document.activeElement !== $("cbSnaps")) $("cbSnaps").value = snaps;
    $("cbMvNote").textContent = mvt ? "From this turn's move (Maneuver tab); change only if needed." : "Not moved with the Maneuver tab this turn (moved on paper?): set these by hand.";
    const ML = fired0(p) ? [] : midList(p, o); $("cbMidRow").hidden = !ML.length && !o.mid;     // tir frontal pendant le mouvement (10.3, 05rc)
    $("cbMid").innerHTML = selOpt(0, "at the end of its move", o.mid || 0) + ML.map(([i, r]) => selOpt(i, "head-on after FP " + i + " of its move, range " + r, o.mid)).join("") + (o.mid && !ML.some(x => x[0] === +o.mid) ? selOpt(o.mid, "after FP " + o.mid, o.mid) : "");
    $("cbOvrRow").hidden = !!mvt; $("cbOvr").checked = !!o.ovr;
    if (o.burst === undefined && p.pq === "Recruit") o.burst = "long";  // 13.1 : recrue = toujours rafale longue (défaut seulement, un autre choix reste une erreur bloquante)
    const S = shotOf(p, o);
    $("cbBurst").value = o.burst || "normal"; $("cbTs").checked = !!o.ts; $("cbTail").checked = !!o.tail;
    $("cbSightRow").hidden = !canSight(p); $("cbSight").checked = !!o.sight;
    $("cbLbNote").textContent = S.tg ? (S.paper ? (S.lbOk ? "tracking / long burst allowed (checked on paper)" : "tick « checked on paper » if the move allows a tracking shot or a long burst") :
      "target " + (S.movedBefore ? "moved before you" : "has NOT moved before you") + "; in your horizontal field of fire on " + S.fpIn + " of " + S.fpN + " FPs (2/3 = " + S.fpNeed + "), the last " + S.fpTail + " in a row" +
      (S.lbAmmo ? "" : "; not 2 ammo points in every group (no long burst)")) : "";
    $("cbCrackRow").hidden = !(p.crack && S.range <= 2);
    $("cbArea").hidden = p.crack !== 2;
    const fired = (state.shots || []).some(s => s.turn === state.turn && s.sh === p.id && isFixedShot(s));
    $("cbPreview").textContent = S.tg && S.defl ? shotText(S) : "";
    $("cbErrs").innerHTML = S.errs.map(e => '<p class="warnline">' + esc(e) + "</p>").join("") + S.warns.map(e => '<p class="note warn">' + esc(e) + "</p>").join("") +
      (fired ? '<p class="note">' + esc(callsign(p)) + " has already fired its fixed guns this turn.</p>" : "");
    //  tir écrit par le joueur (texte collé, 05t) : ses chiffres comparés à ceux de la page
    if (o.wr && o.wr.turn === state.turn && o.wr.tgt === o.tgt && S.odds && S.defl && mvt && !fired) {
      const W = o.wr, D = [["range", W.range, S.range], ["final deflection", W.fin, S.defl.fin], ["odds", W.odds, ODDS_COLS[S.odds.col]], ["final odds", W.fo, S.col === undefined ? undefined : ODDS_COLS[S.col]], ["modifiers", W.mod, S.mod]].filter(x => x[1] !== undefined), B = D.filter(x => x[1] !== x[2]);
      if (D.length) $("cbErrs").innerHTML += B.length ? '<p class="note warn">Differs from the shot written by the player: ' + esc(B.map(x => x[0] + " " + x[1] + " (page " + x[2] + ")").join(", ")) + "</p>" : '<p class="note">✓ Same as the shot written by the player (' + esc(D.map(x => x[0] + " " + x[1]).join(", ")) + ")</p>";
    }
    $("cbMidResp").hidden = !(o.mid && !S.errs.length && !fired && isRef()); $("cbMidResp").innerHTML = $("cbMidResp").hidden ? "" : midHtml(p, o);
    $("cbFire").disabled = !!S.errs.length || fired;
    $("cbFire").dataset.bad = S.errs.length || fired ? "1" : "";
    // tir déclaré (multijoueur) : résolu par l'arbitre à la Combat Phase
    const dc = p.decl && p.decl.turn === state.turn ? p.decl : null, dt = dc && state.planes.find(q => q.id === dc.tgt);
    const allDecl = state.planes.filter(q => q.decl && q.decl.turn === state.turn && !(state.shots || []).some(s => s.turn === state.turn && s.sh === q.id && isFixedShot(s)));
    $("cbDecl").textContent = (dc ? "Declared: " + callsign(p) + " at " + (dt ? callsign(dt) : "?") + (dc.rk ? ", " + dc.rk + " rockets" + (dc.mates ? " per stacked aircraft" : "") : "") + (dc.sight && !dc.rk ? ", sighting burst" : "") + (dc.mid ? ", head-on after FP " + dc.mid + " of its move" : "") + (dc.ts ? ", tracking shot" : "") + (dc.burst && dc.burst !== "normal" ? ", " + dc.burst + " burst" : "") + (dc.groups ? ", guns " + dc.groups.join(" ") : "") + ". " : "") +
      (mpOn() && allDecl.length ? "Declared attacks waiting for the referee: " + allDecl.map(q => callsign(q)).join(", ") + "." : "");
    if (S.col !== undefined && !S.errs.length) {
      const c = hitChance(S.mod, S.col);
      $("cbChance").textContent = (c ? "Chance to hit: " + num(c) + " % (" + ODDS_COLS[S.col] + ", LH mods " + (S.mod > 0 ? "+" : "") + S.mod + ")" : "No chance to hit at these odds.") + (S.second ? " 37mm or larger guns: " + num(hitChance(S.second.mod, S.second.col)) + " % or more." : "");
    } else $("cbChance").textContent = "";
    renderFrat(); renderDefFire(); renderSug(); renderSting(); renderRockets(); renderStores(); renderLoads(); renderGround(); renderBail(); renderLights();
    // tirs du tour, contrôles de fin de tour
    const shots = (state.shots || []).filter(s => s.turn === state.turn);
    $("cbShots").textContent = shots.length ? shots.map(s => s.text).join("\n\n") : "No shot this turn.";
    const done = (state.checks || []).filter(c => c.turn === state.turn), C = endChecks();
    const todo = C.map((c, i) => {
      if (checkDone(c)) return "";
      const what = c.kind === "fire" ? c.f.toLowerCase() + " — D10 fire progress (Combat Tables page 2)" : c.kind === "leak" ? "oil / coolant leak — D10 ≤ 2: another leak" :
        c.kind === "o2" ? "no oxygen, " + bandOf(c.p.alt) + " band — D5 against D10, crew unconscious (11.3)" : c.kind === "ram" ? "ramming: " + c.why + " (23)" : c.kind === "recharge" ? c.f + " jammed — recharge D10 ≤ 7" : "collision check (" + c.why + ") — % ≥ 85 (3.3)";
      return '<p class="note">' + esc(callsign(c.p)) + ": " + esc(what) + ' <button type="button" class="mini" data-chk="' + i + '">Roll</button></p>';
    }).join("");
    $("cbChecks").innerHTML = rollAllHtml() + (todo || '<p class="note">Nothing (more) to check now.</p>') + done.map(d => '<pre class="lines">' + esc(d.text) + "</pre>").join("");
    renderReport();
    const hb = p.hits || 0, dm = a && a.dmg, ct = crewTxt(p);
    $("cbState").textContent = "Hits " + hb + (dm ? " (severe above " + dm[0] + ", destroyed above " + dm[1] + ")" : "") + (isSevere(p) ? " — SEVERELY DAMAGED" : "") +
      " · critical hits: " + ((p.crits || []).join(", ") || (p.critW ? "" : "none")) + critWTxt(p) + (ct ? " · crew: " + ct : "") + (p.status ? " · " + p.status.toUpperCase() : "");
  }
  // ---- roquettes (10.7) : même cible que les armes fixes ----
  const rkOpt = p => { const o = optOf(p); return { tgt: o.tgt, rk: o.rkN === undefined ? (rktN(p) ? rktN(p) - rktN(p) % RKT[p.rkt.t].mult : 0) : o.rkN, mates: !!o.rkMates, conc: !!o.rkConc }; };
  function renderRockets() {
    const p = selected; $("cbRkSec").hidden = !rktN(p); if (!rktN(p)) { $("cbRkFire").dataset.bad = "1"; return; }
    const o = rkOpt(p), S = rocketOf(p, o), N = rktMates(p);
    if (document.activeElement !== $("cbRkN")) $("cbRkN").value = o.rk; $("cbRkN").max = rktN(p); $("cbRkN").step = RKT[p.rkt.t].mult; $("cbRkN").min = RKT[p.rkt.t].mult;
    $("cbRkConcRow").hidden = !RKT[p.rkt.t].burst; $("cbRkConc").checked = o.conc;
    $("cbRkMatesRow").hidden = !N.length; $("cbRkMates").checked = o.mates; $("cbRkMatesTxt").textContent = "same volley from " + N.map(callsign).join(", ");
    $("cbRkPreview").textContent = S.chance !== undefined ? rocketText(S) : rktN(p) + " × " + RKT[p.rkt.t].name + " carried";
    $("cbRkErrs").innerHTML = S.errs.map(e => '<p class="warnline">' + esc(e) + "</p>").join("") + S.warns.map(e => '<p class="note warn">' + esc(e) + "</p>").join("");
    $("cbRkFire").disabled = !!S.errs.length; $("cbRkFire").dataset.bad = S.errs.length ? "1" : "";
    $("cbRkChance").textContent = S.errs.length ? "" : "Chance of at least one hit: " + num(S.chance) + " %";
  }
  $("cbRkN").addEventListener("input", e => { optOf(selected).rkN = Math.max(0, Math.round(+e.target.value || 0)); refresh(); });
  $("cbRkMates").addEventListener("change", e => { optOf(selected).rkMates = e.target.checked; refresh(); });
  $("cbRkConc").addEventListener("change", e => { optOf(selected).rkConc = e.target.checked; refresh(); });
  $("cbRkFire").addEventListener("click", () => { const p = selected, rec = fireRockets(p, rkOpt(p)); if (!rec) return; delete cbOpt[p.id].rkN; $("cbResult").textContent = rec.text; refresh(); });
  $("cbRkDecl").addEventListener("click", () => { const p = selected; p.decl = Object.assign(rkOpt(p), { turn: state.turn }); refresh(); });
  // ---- tir fratricide (10.5) : un contrôle par chasseur ami, puis l'arme choisie par le joueur adverse ----
  function renderFrat() {
    const L = fratList(), old = (state.checks || []).filter(c => c.turn === state.turn && /^frat:/.test(c.key)); $("cbFratSec").hidden = !L.length && !old.length;
    $("cbFrat").innerHTML = L.filter(x => !fratRec(x.f)).map(x => '<p class="note">' + esc(callsign(x.f)) + " seems to threaten " + esc(x.B.map(callsign).join(", ")) + ': <button type="button" class="mini" data-frat="' + x.f.id + '">Roll D10</button></p>').join("") +
      old.map(c => '<pre class="lines">' + esc(c.text) + "</pre>").join("") +
      L.filter(x => (fratRec(x.f) || {}).frat).map(x => { const G = fratGuns(x.f); return '<p class="note">At ' + esc(callsign(x.f)) + ", gun chosen by the enemy player: " + (G.length ? G.map(y => { const r = fratRival(x.f, y.p, y.g);
        return '<button type="button" class="mini" data-fg="' + x.f.id + ":" + y.p.id + ":" + y.g.id + '"' + (r ? ' title="' + esc(callsign(r)) + ' is closer in its arc: an odd D10 cancels"' : "") + ">" + esc(callsign(y.p)) + " " + y.g.id + (r ? " (odd D10 cancels)" : "") + "</button>"; }).join(" ") : "no gun can fire at it") +
        ' <button type="button" class="mini" data-fgno="' + x.f.id + '">No shot</button></p>'; }).join("");
  }
  $("cbFrat").addEventListener("click", e => {
    const d = e.target.dataset || {}; if (e.target.disabled) return;
    if (d.frat) fratRoll(planeById(d.frat));
    else if (d.fgno) { const c = fratRec(planeById(d.fgno)); if (c) { c.frat = false; c.text += "\nNo fratricide shot"; } }
    else if (d.fg) { const [f, b, k] = d.fg.split(":").map((x, i) => i < 2 ? planeById(x) : x), g = adcOf(b).guns.find(x => x.id === k), rec = fratFire(f, b, g, fratRival(f, b, g)); if (rec) $("cbResult").textContent = rec.text; }
    else return;
    refresh();
  });
  // ---- tir défensif : armes défensives de l'avion sélectionné et des avions de sa formation (FW, 10.5) ----
  function defGunners(p) {
    const root = q => chainUp(q).slice(-1)[0], mates = alive().filter(q => q.side === p.side && root(q) === root(p));
    return [p].concat(mates.filter(q => q !== p)).flatMap(q => ((adcOf(q) || {}).guns || []).filter(g => isDefGun(g) && !isStinger(g)).map(g => ({ p: q, g })));
  }
  // ---- tail stinger (10.5) : seulement contre un avion sur la ligne 6:00 qui annonce un tir ; en multijoueur, joué par « Resolve declared attacks » ----
  function renderSting() {
    const p = selected, G = stingers(p); $("cbStSec").hidden = !G.length; if (!G.length) return;
    const T = alive().filter(t => enemies(p, t) && Math.abs(relBearing(p, t) || 0) >= 180 - EPS);
    $("cbSt").innerHTML = G.map(g => '<p class="note">' + g.id + " <small>ammo " + num(ammoLeft(p, g)) + (gunOut(p, g) ? " · OUT" : "") + "</small> " + (T.length ? T.map(t => { const w = stingOf(p, g, t).errs;
      return '<button type="button" class="mini" data-st="' + g.id + ":" + t.id + '"' + (w.length || (mpOn() && !isRef()) ? " disabled" : "") + ">At " + esc(callsign(t)) + "</button>" + (w.length ? " <small>" + esc(w.join("; ")) + "</small>" : ""); }).join(" ") : "no enemy on the 6:00 line") + "</p>").join("") +
      '<p class="note">Only against an aircraft that declares a shot from the 6:00 line: one ammunition point, D10 = 1 gives a shot.' + (mpOn() ? " The referee’s « Resolve declared attacks » plays it automatically." : "") + "</p>";
  }
  $("cbSt").addEventListener("click", e => {
    const k = e.target.dataset && e.target.dataset.st; if (!k || e.target.disabled) return;
    const i = k.indexOf(":"), g = stingers(selected).find(x => x.id === k.slice(0, i)), t = planeById(k.slice(i + 1)), rec = g && t && stingFire(selected, g, t); if (rec) { $("cbResult").textContent = rec.text; refresh(); }
  });
  function renderDefFire() {
    const p = selected, G = defGunners(p), sec = $("cbDefSec");
    sec.hidden = !G.length; if (!G.length) return;
    const o = dfOpt[p.id] = dfOpt[p.id] || {};
    const E = state.planes.filter(q => q.side !== p.side && canFire(q)).sort((x, y) => totalRange(p, x) - totalRange(p, y));
    if (!o.tgt || !E.some(q => q.id === o.tgt)) o.tgt = (E[0] || {}).id;
    const tg = E.find(q => q.id === o.tgt);
    $("cbDTgt").innerHTML = E.map(q => '<option value="' + q.id + '"' + (q.id === o.tgt ? " selected" : "") + ">" + esc(callsign(q)) + " — range " + totalRange(p, q) + "</option>").join("") || "<option>(no enemy)</option>";
    const key = x => x.p.id + ":" + x.g.id;
    if (!o.sel) o.sel = {};
    $("cbDGuns").innerHTML = G.map(x => {
      const d = tg ? defGunOn(x.p, x.g, tg) : { ok: false, why: [] }, w = defFireWhy(x.p, x.g), ok = d.ok && !w.length;
      if (o.sel[key(x)] === undefined) o.sel[key(x)] = x.p === p;
      // arme à main (G3M FG) : côté de tir, et changement de côté (3 tours sans tirer)
      const A = defArcOf(x.p, x.g), hs = A && A.sides && hhSideOf(x.p, x.g), sideN = s => s === "L" ? "left" : "right";
      const sw = A && A.sides ? ' <button type="button" class="mini" data-sw="' + key(x) + '" title="' + (hs ? "Switching sides takes " + A.swap + " turns during which the gun may not fire" : "Side designated at the start of combat (otherwise by its first shot)") + '">' +
        (hs ? sideN(hs.side) + " side → " + sideN(hs.side === "L" ? "R" : "L") : "designate: right side") + "</button>" : "";
      return '<label><input type="checkbox" data-dg="' + key(x) + '"' + (o.sel[key(x)] && ok ? " checked" : "") + (ok ? "" : " disabled") + "> " + esc(callsign(x.p)) + " " + x.g.id +
        (ok && d.side && !hs ? " (" + sideN(d.side) + " side)" : "") +
        " <small>ammo " + num(ammoLeft(x.p, x.g)) + (ok ? " · range " + d.range + ", AF " + num(d.af) + " × " + defMultTxt(d.mult) : " · " + esc(w.concat(d.why).join("; "))) + "</small></label>" + sw;
    }).join("");
    const chosen = G.filter(x => o.sel[key(x)] && tg && defGunOn(x.p, x.g, tg).ok && !defFireWhy(x.p, x.g).length);
    const tie = tg && G.some(x => lineEx(x.p, relBearing(x.p, tg))) ? lineBlind(tg).tie : null;
    $("cbLine").innerHTML = tie ? "On the same blind clock line of " + esc(tie.map(callsign).join(", ")) + ", at equal range: only one is blind (10.5) <button type=\"button\" class=\"mini\" id=\"cbLineDraw\">Draw which one</button>" : "";
    const S = defOf(tg, chosen);
    $("cbDPreview").textContent = S.parts && S.parts.length ? defText(S) : "";
    $("cbDErrs").innerHTML = (chosen.length ? S.errs : []).map(e => '<p class="warnline">' + esc(e) + "</p>").join("") + (chosen.length ? S.warns : []).map(e => '<p class="note warn">' + esc(e) + "</p>").join("");
    $("cbDFire").disabled = !chosen.length || !!S.errs.length;
    const dd = p.defDecl && p.defDecl.turn === state.turn ? p.defDecl : null, ddt = dd && state.planes.find(q => q.id === dd.tgt);
    $("cbDDecl").textContent = dd ? "Cancel defensive fire" : "Declare defensive fire";
    $("cbDDeclTxt").textContent = dd ? "Declared: defensive fire at " + (ddt ? callsign(ddt) : "?") + " with " + Object.keys(dd.sel || {}).filter(k => dd.sel[k]).map(k => { const q = state.planes.find(x => x.id === k.split(":")[0]); return (q ? callsign(q) : "?") + " " + k.split(":")[1]; }).join(", ") + "." : "";
    $("cbDChance").textContent = S.col !== undefined && !S.errs.length && chosen.length ? "Chance to hit: " + num(hitChance(S.mod, S.col)) + " %" : "";
  }
  // ---- emports : largage (immédiat hors multijoueur ; déclaré en multijoueur, fait par l'arbitre à la Combat Phase) ----
  function renderStores() {
    const p = selected, done = (state.shots || []).find(s => s.turn === state.turn && s.sh === p.id && s.jett), w = jettWhy(p);
    $("cbStoreSec").hidden = !loadTxt(p) && !done;
    $("cbStore").textContent = done ? done.text : callsign(p) + " carries " + loadTxt(p) + (p.load ? " (" + p.load + ")" : "") + (w.length ? " — no jettison now: " + w.join("; ") : "") +
      (p.jettDecl === state.turn ? " — jettison declared for this Combat Phase" : "");
    $("cbJett").disabled = !!w.length;
    $("cbJettDecl").textContent = p.jettDecl === state.turn ? "Cancel jettison" : "Declare jettison";
  }
  $("cbJett").addEventListener("click", () => { const rec = jettison(selected); if (rec) { $("cbResult").textContent = rec.text; refresh(); } });
  $("cbJettDecl").addEventListener("click", () => { const p = selected; p.jettDecl = p.jettDecl === state.turn ? 0 : state.turn; refresh(); });
  $("cbDDecl").addEventListener("click", () => {
    const p = selected, o = dfOpt[p.id] || {};
    if (p.defDecl && p.defDecl.turn === state.turn) { p.defDecl = null; }
    else { p.defDecl = { turn: state.turn, tgt: o.tgt, sel: Object.assign({}, o.sel) }; }
    refresh();
  });
  $("cbLine").addEventListener("click", e => { const tg = e.target.id === "cbLineDraw" && planeById((dfOpt[selected.id] || {}).tgt); if (tg) { drawLine(tg); refresh(); } });
  $("cbDTgt").addEventListener("change", e => { (dfOpt[selected.id] = dfOpt[selected.id] || {}).tgt = e.target.value; refresh(); });
  $("cbDGuns").addEventListener("click", e => {
    const k = e.target.dataset && e.target.dataset.sw; if (!k) return;
    const [pid, gid] = k.split(":"), q = state.planes.find(x => x.id === pid), g = q && ((adcOf(q) || {}).guns || []).find(x => x.id === gid);
    if (g) { hhSwitch(q, g); refresh(); }
  });
  $("cbDGuns").addEventListener("change", e => {
    const o = dfOpt[selected.id] = dfOpt[selected.id] || {}, k1 = e.target.dataset.dg;
    if (!k1) return;
    (o.sel = o.sel || {})[k1] = e.target.checked;
    refresh();
  });
  $("cbDFire").addEventListener("click", () => {
    const p = selected, o = dfOpt[p.id] || {}, tg = state.planes.find(q => q.id === o.tgt); if (!tg) return;
    const G = defGunners(p).filter(x => (o.sel || {})[x.p.id + ":" + x.g.id] && defGunOn(x.p, x.g, tg).ok && !defFireWhy(x.p, x.g).length);
    const rec = defFire(tg, G);
    if (!rec) return;
    $("cbDResult").textContent = rec.text; refresh();
  });
  $("cbTgt").addEventListener("change", e => { optOf(selected).tgt = e.target.value; refresh(); });
  $("cbGuns").addEventListener("change", e => {
    const a = adcOf(selected), o = optOf(selected), all = a.guns.filter(g => !isDefGun(g));
    o.groups = [...$("cbGuns").querySelectorAll("input[data-g]")].filter(i => i.checked).map(i => i.dataset.g); if (o.groups.length === all.length) delete o.groups;
    refresh();
  });
  [["cbFof", "fof", v => v], ["cbRate", "rate", v => +v], ["cbSlip", "slip", v => v], ["cbCrack", "crack", v => +v], ["cbArea", "area", v => v], ["cbBurst", "burst", v => v], ["cbMid", "mid", v => +v]]
    .forEach(([id, k, f]) => $(id).addEventListener("change", e => { optOf(selected)[k] = f(e.target.value); refresh(); }));
  $("cbSnaps").addEventListener("input", e => { optOf(selected).snaps = Math.max(0, Math.round(+e.target.value || 0)); refresh(); });
  [["cbTs", "ts"], ["cbSight", "sight"], ["cbTail", "tail"], ["cbOvr", "ovr"]].forEach(([id, k]) => $(id).addEventListener("change", e => { optOf(selected)[k] = e.target.checked; refresh(); }));
  $("cbFire").addEventListener("click", () => {
    const p = selected, rec = optOf(p).mid ? midFire(p, optOf(p)) : fire(p, optOf(p)); if (!rec) return;
    delete cbOpt[p.id].burst; delete cbOpt[p.id].ts; delete cbOpt[p.id].mid;
    $("cbResult").textContent = rec.text; refresh();
  });
  $("cbDeclare").addEventListener("click", () => { const p = selected; p.decl = Object.assign({}, optOf(p), { turn: state.turn }); refresh(); });
  $("cbUndecl").addEventListener("click", () => { selected.decl = null; refresh(); });
  $("cbChecks").addEventListener("click", e => { const b = e.target.closest("[data-chk]"); if (!b) return; const c = endChecks()[+b.dataset.chk]; if (c) { doCheck(c); refresh(); } });
  $("cbCopy").addEventListener("click", () => copyText($("cbShots").textContent, $("cbCopy"), "Copy the shots"));
