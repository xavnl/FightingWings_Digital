  // ================= Onglet Log : les coups de l'avion sélectionné au format PBEM de l'utilisateur (Docs\Moves.txt) =================
  //  Tour en cours (pas encore appliqué) puis tours passés (p.logs, gardés par « Apply end of turn »). Bouton Copy.
  function renderLog() {
    const p = selected, R = lastR || simulate(p);
    const cur = p.moved === state.turn ? "" : (R.errs.length ? "TURN" + pad2(state.turn) + " — not ready:\n" + R.errs.map(e => "  " + e).join("\n") : logText(p, R));
    // aperçu du tir aux armes fixes en préparation dans l'onglet Combat (cbOpt), sans jet de dé : mêmes modificateurs que
    //  $("cbPreview") ; affiché tant que le tir n'a pas été résolu ce tour-ci (après, le tir résolu, jet compris, est dans p.logs)
    const o = cbOpt[p.id], fired = (state.shots || []).some(s => s.turn === state.turn && s.sh === p.id && isFixedShot(s));
    const S = !fired && o && o.tgt ? shotOf(p, o) : null, shotPrev = S && S.tg && S.defl ? "Planned shot (not yet rolled):\n" + shotText(S) : "";
    const past = (p.logs || []).slice().sort((a, b) => b.turn - a.turn).map(x => x.text);
    $("logCur").textContent = [cur, shotPrev].filter(Boolean).join("\n\n") || "Moved this turn (see below).";
    $("logPast").textContent = past.length ? past.join("\n\n\n") : "No turn applied yet.";
    $("logWho").textContent = callsign(p);
  }
  $("logCopy").addEventListener("click", () => copyText($("logCur").textContent, $("logCopy"), "Copy this turn"));
  $("logCopyAll").addEventListener("click", () => copyText($("logPast").textContent, $("logCopyAll"), "Copy previous turns"));
