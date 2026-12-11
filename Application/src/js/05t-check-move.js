  // ================= Onglet Maneuver : « Moved on paper instead? » — Check move (utilisateur, 11/12/2026) =================
  //  Un joueur qui a fait son mouvement à la main (format « PBEM move and firing formats ») colle le texte du Log : la page
  //  relit la ligne « Power=…, Transition…, hH/vV » et une ligne par manœuvre (mêmes codes que logText(), 05d-manoeuvre.js),
  //  en refait mv.power / mv.trans / mv.lines, puis laisse l'onglet Maneuver habituel (simulate(), erreurs, ligne de fin)
  //  faire le contrôle : rien de neuf à vérifier, on remplit juste les mêmes champs qu'une saisie à la main dans le tableau.
  //  Ligne de départ : toujours l'avion tel qu'il est maintenant (comme pour une saisie normale) ; une ligne de position
  //  dans le texte collé n'est utilisée que pour comparer la fin attendue par le joueur à la fin calculée par la page.
  //  Pas fait (ligne gardée telle quelle, « non comprise ») : rattrapage d'un roulis défait par un autre en cours (« undo R… »
  //  est ignoré sans dommage, la page refait ce calcul elle-même), renversement optionnel de fin de mouvement (6.4, un réglage
  //  à part, pas une ligne), hammerhead (pas dans Fighting Wings).
  const CM_RATE_RX = "(EZ|TT|HT|BT|ET)";
  function cmStripPos(t) { return t.replace(/\s*\([^()]*\)\s*$/, "").trim(); }
  // « Power=MIL(4.5), pull TT(2)Transition to STC (FATT 1a), 3H+2V » → { power, trans }
  function cmHeader(line) {
    const out = {};
    const p = /^Power\s*=\s*(IDL|MIL|EMG|CRS)\s*(?:\(\s*(-?[\d.,]+)\s*\))?/i.exec(line);
    if (p) { const code = p[1].toUpperCase(); out.power = code === "IDL" ? "idle" : code === "EMG" ? "emer" : (p[2] !== undefined ? +String(p[2]).replace(",", ".") : null); }
    if (/,\s*None\s*,/i.test(line)) out.trans = "keep";
    else { const t = new RegExp(",\\s*(pull|push)\\s+(NG\\s+)?" + CM_RATE_RX + "\\(\\s*(\\d+)\\s*\\)\\s*Transition", "i").exec(line);
      if (t) out.trans = t[1].toLowerCase() + ":" + (t[2] ? "NG" : "") + t[3].toUpperCase() + ":" + t[4]; }
    return out;
  }
  // une ligne de manœuvre (comme R.lines[i].note, position finale entre parenthèses retirée) → { h, v, act, rate, fac, keep } ; understood: false si pas reconnue
  function cmLine(raw) {
    const t0 = cmStripPos(raw);
    if (!t0) return null;
    let m, h = 0, v = 0, rest = t0;
    if ((m = /^(\d+)\s*H\s*\/\s*(\d+)\s*V\b\s*(.*)$/i.exec(t0))) { h = +m[1]; v = +m[2]; rest = m[3]; }
    else if ((m = /^(\d+)\s*H\b\s*(.*)$/i.exec(t0))) { h = +m[1]; rest = m[2]; }
    else if ((m = /^(\d+)\s*V\b\s*(.*)$/i.exec(t0))) { v = +m[1]; rest = m[2]; }
    rest = rest.trim();
    const L = { h, v, act: "fly" };
    if (!rest) return { L, understood: true };
    if ((m = /^REV\s+(\d+)/i.exec(rest))) return { L: Object.assign(L, { act: "rv", fac: Math.round(+m[1] / 30) }), understood: true };
    if (/^TIF\s+[LR]\s*30\b/i.test(rest)) return { L: Object.assign(L, { act: "free" }), understood: true };
    if ((m = /^X(SS|Sk)([LR])(\s+30[LR]\s+to\b|\s+0[LR]\b)?/i.exec(rest))) return { L: Object.assign(L, { act: "exec", fac: /\s+30[LR]\s+to\b/i.test(rest) ? 1 : 0 }), understood: true };
    if ((m = /^(SS|Sk)([LR])(\s*\(facing\))?\s+\d+\/\d+/i.exec(rest))) {
      const code = m[1].toUpperCase(), side = m[2].toUpperCase(), facing = !!m[3];
      return { L: Object.assign(L, { act: code === "SS" ? (side === "L" ? "slipL" : "slipR") : (facing ? "skidturn" : "skid") }), understood: true };
    }
    if ((m = /^(?:undo\s+R[LR]\s+\d+\s*FPs?,\s*)?(S)?R([LR])\s+\d+\/\d+(?:\s+to\b[^,]*)?(?:,\s*VR\s*[LR]\s*(\d+)\s+to\b[^,]*)?(?:,\s*bank\s+back\b)?/i.exec(rest))) {
      const out = Object.assign(L, { act: (m[1] ? "snap" : "roll") + m[2].toUpperCase() });
      if (m[3]) out.fac = Math.round(+m[3] / 30);
      if (/bank\s+back/i.test(rest)) out.keep = "back";
      return { L: out, understood: true };
    }
    if ((m = new RegExp("^(NG\\s+)?" + CM_RATE_RX + "[LR]\\s+\\d+/\\d+(?:\\s+[LR]\\s*(\\d+)\\s+to\\b)?", "i").exec(rest))) {
      return { L: Object.assign(L, { act: m[1] ? "ngturn" : "turn", rate: m[2].toUpperCase(), fac: m[3] ? Math.round(+m[3] / 30) : 0 }), understood: true };
    }
    return { L, understood: false };
  }
  // tout le texte collé (en-tête, lignes de position et formule tolérées et ignorées) → { power, trans, lines, declaredEnd, unread }
  function parseCheckMove(text) {
    const out = { lines: [], unread: [], declaredEnd: null };
    String(text || "").split(/\r?\n/).map(l => l.trim()).forEach((line, i) => {
      if (!line || /^TURN\s*\d+$/i.test(line)) return;
      if (/^Power\s*=/i.test(line)) { Object.assign(out, cmHeader(line)); return; }
      if (/^MC\s*=/i.test(line)) return;
      const pl = parseLine(line);
      if (!pl.err) { out.declaredEnd = pl.data; return; }
      // une ligne de manœuvre commence toujours par « nH », « nV » ou « nH/mV », ou (0 FP) par REV / TIF : tout le reste
      //  (formule, « Excess speed decel… », « X speed Y carry », notes de fin de tour…) est ignoré sans le signaler
      if (!/^\d+\s*[HV]\b/i.test(line) && !/^(REV|TIF)\b/i.test(line)) return;
      const r = cmLine(line);
      if (!r) return;
      out.lines.push(r.L);
      if (!r.understood) out.unread.push("line " + (i + 1) + ": not understood, kept as plain flying (" + r.L.h + "H" + (r.L.v ? "/" + r.L.v + "V" : "") + ") — « " + line + " »");
    });
    return out;
  }
  function runCheckMove() {
    const p = selected, X = parseCheckMove($("cmText").value), mv = planOf(p);
    if (!X.lines.length) { $("cmMsg").innerHTML = '<p class="neg">No maneuver line found (e.g. « 2H TT 2/2 R30 to NNW », « 3H », « 1H RR 2/2 to IR »).</p>'; return; }
    if (X.power !== undefined) mv.power = X.power === null ? mv.power : X.power;
    if (X.trans !== undefined) mv.trans = X.trans;
    mv.lines = X.lines;
    mvChanged();
    const R = lastR || simulate(p);
    let h = X.unread.length ? '<p class="note warn">' + X.unread.map(esc).join("<br>") + " (edit that line in the table below if it matters)</p>" : "";
    if (R.errs.length) h += '<p class="neg"><b>Not legal:</b> ' + R.errs.map(esc).join(" · ") + "</p>";
    else {
      h += '<p class="pos">No rule problem found.</p>';
      if (X.declaredEnd) {
        const got = endLineOf(p, R), want = lineOf(Object.assign({}, p, X.declaredEnd));
        h += got === want ? '<p class="pos">✓ Matches the end line you pasted.</p>' :
          '<p class="neg">⚠ Differs from the end line you pasted:<br>yours: ' + esc(want) + "<br>page: " + esc(got) + "</p>";
      }
    }
    $("cmMsg").innerHTML = h;
  }
  $("cmCheck").addEventListener("click", runCheckMove);
  // changer d'avion sélectionné vide le résultat du contrôle précédent (sinon il resterait affiché pour le mauvais avion)
  function select(p) { selected = p; $("cmMsg").innerHTML = ""; refresh(); centerOn(p); }
