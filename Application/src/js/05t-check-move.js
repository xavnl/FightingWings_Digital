  // ================= Onglet Maneuver : « Moved on paper instead? » — Check move (utilisateur, 11-12/12/2026) =================
  //  Un joueur qui a fait son mouvement à la main colle le texte de son mouvement : la page relit la ligne de puissance /
  //  transition et une ligne par manœuvre, en refait mv.power / mv.trans / mv.lines, puis laisse l'onglet Maneuver habituel
  //  (simulate(), erreurs, ligne de fin) faire le contrôle : rien de neuf à vérifier, on remplit juste les mêmes champs
  //  qu'une saisie à la main dans le tableau. Deux écritures reconnues pour la puissance / la transition / les virages
  //  (l'utilisateur, 12/12/2026 : « c'est le style de format accepté par tous ») :
  //   - celle de cette page (onglet Log) : « Power=MIL(4.5), pull TT(2)Transition to STC (FATT 1a) », « EZL 2/2 L30 to NNW » ;
  //   - l'écriture courante « PBEM move and firing formats » (Docs\Exemples de mouvement\Moves.txt) : « Power = Emerg. (9),
  //     EZx1 push -> SHC (FATT = 1/3V to 1V) », « EZ 3/3 R30 to W ». Le roulis (« RR 2/2 to IR ») s'écrit pareil des deux côtés.
  //  Ligne de départ : toujours l'avion tel qu'il est maintenant (comme pour une saisie normale) ; une ligne de position
  //  dans le texte collé n'est utilisée que pour comparer la fin attendue par le joueur à la fin calculée par la page.
  //  Une ligne qui tient plusieurs actions (« RR 2/2 to IR EZ 3/3 R30 to W ») est coupée en plusieurs lignes du tableau ;
  //  ses FPs viennent alors du total de chaque action (pas du « nH/mV » de tête, ambigu à plusieurs actions) : si le total
  //  ne correspond pas aux FPs à jouer, l'erreur habituelle du moteur (« the lines use… ») le signale, comme toute autre erreur.
  //  Pas fait (ligne gardée telle quelle, « non comprise ») : rattrapage d'un roulis défait par un autre en cours (« undo R… »
  //  est ignoré sans dommage, la page refait ce calcul elle-même), renversement optionnel de fin de mouvement (6.4, un réglage
  //  à part, pas une ligne), hammerhead (pas dans Fighting Wings).
  const CM_RATE_RX = "(EZ|TT|HT|BT|ET|Free)";
  const cmRateTok = r => /^free$/i.test(r) ? "Free" : r.toUpperCase();
  function cmStripPos(t) { return t.replace(/\s*\([^()]*\)\s*$/, "").trim(); }
  function cmPower(word, numStr) {
    const w = word.toLowerCase();
    if (w.startsWith("idl")) return "idle";
    if (w.startsWith("emer") || w === "emg") return "emer";
    return numStr !== undefined ? +String(numStr).replace(",", ".") : null;
  }
  // puissance : « Power=MIL(4.5) » (cette page) ou « Power = Mil. (8) » / « Power = Emerg. (9) » / « Power = Idle » (PBEM courant)
  function cmPowerFrom(line) {
    const m = /^Power\s*=\s*(Military|Mil\.?|MIL|Emergency|Emerg\.?|EMG|Cruise|CRS|Idle|IDL)\.?\s*(?:\(\s*(-?[\d.,]+)\s*\))?/i.exec(line);
    return m ? cmPower(m[1], m[2]) : undefined;
  }
  // transition : « pull TT(2)Transition » (cette page) ou « EZx1 push -> SHC » / « NG HTx2 push -> VD » (PBEM courant)
  function cmTransFrom(line) {
    if (/,\s*None\s*,/i.test(line)) return "keep";
    let t = new RegExp(",\\s*(pull|push)\\s+(NG\\s+)?" + CM_RATE_RX + "\\(\\s*(\\d+)\\s*\\)\\s*Transition", "i").exec(line);
    if (t) return t[1].toLowerCase() + ":" + (t[2] ? "NG" : "") + cmRateTok(t[3]) + ":" + t[4];
    t = new RegExp(",\\s*(NG\\s*)?" + CM_RATE_RX + "\\s*x\\s*(\\d+)\\s+(pull|push)\\s*->", "i").exec(line);
    if (t) return t[4].toLowerCase() + ":" + (t[1] ? "NG" : "") + cmRateTok(t[2]) + ":" + t[3];
    return undefined;
  }
  function cmTransLabel(t) {
    if (!t || t === "keep") return "None";
    const m = /^(pull|push):(NG)?([A-Za-z]+):(\d+)$/.exec(t);
    return m ? (m[1] === "pull" ? "Pull " : "Push ") + (m[2] ? "NG " : "") + m[3] + " (" + m[4] + ")" : t;
  }
  function cmPowerLabel(v) {
    return v === "idle" ? "Idle" : v === "emer" ? "Emergency" : v === "max" ? "Military, max" : "Military / Cruise " + num(+v);
  }
  // une ligne peut tenir plusieurs actions à la suite (« RR 2/2 to IR EZ 3/3 R30 to W ») : on les retrouve une à une, chacune
  //  avec son propre total de FPs (le 2e nombre de « x/y », ou le 1er si l'action n'est pas finie sur cette ligne)
  function cmActions(rest) {
    const out = []; let s = (rest || "").trim(), guard = 0;
    while (s && guard++ < 20) {
      let m;
      if ((m = /^REV\s+(\d+)[LR]?\s+to\s+\S+(?:,\s*bank\s+\S+)?/i.exec(s))) out.push({ act: "rv", fac: Math.round(+m[1] / 30) });
      else if ((m = /^TIF\s+[LR]\s*30\s+to\s+\S+/i.exec(s))) out.push({ act: "free" });
      else if ((m = /^X(SS|Sk)([LR])(?:\s+30[LR]\s+to\s+\S+|\s+0[LR])?/i.exec(s))) out.push({ act: "exec", fac: /\s+30[LR]\s+to\b/i.test(m[0]) ? 1 : 0 });
      else if ((m = /^(SS|Sk)([LR])(\s*\(facing\))?\s+(\d+)\/(\d+)/i.exec(s))) {
        const code = m[1].toUpperCase(), side = m[2].toUpperCase(), facing = !!m[3], n1 = +m[4], n2 = +m[5];
        out.push({ act: code === "SS" ? (side === "L" ? "slipL" : "slipR") : (facing ? "skidturn" : "skid"), need: n1 === n2 ? n2 : n1 });
      } else if ((m = /^(?:undo\s+R[LR]\s+\d+\s*FPs?,\s*)?(S)?R([LR])\s+(\d+)\/(\d+)(?:\s+to\s+\S+)?(?:,\s*VR\s*[LR]\s*(\d+)\s+to\s+\S+)?(?:,\s*bank\s+back\s+to\s+\S+)?/i.exec(s))) {
        const n1 = +m[3], n2 = +m[4], a = { act: (m[1] ? "snap" : "roll") + m[2].toUpperCase(), need: n1 === n2 ? n2 : n1 };
        if (m[5]) a.fac = Math.round(+m[5] / 30);
        if (/bank\s+back/i.test(m[0])) a.keep = "back";
        out.push(a);
      } else if ((m = new RegExp("^(NG\\s+)?" + CM_RATE_RX + "([LR])?\\s+(\\d+)/(\\d+)(?:\\s+([LR])\\s*(\\d+)\\s+to\\s+\\S+)?", "i").exec(s))) {
        const n1 = +m[4], n2 = +m[5];
        out.push({ act: m[1] ? "ngturn" : "turn", rate: m[2].toUpperCase(), need: n1 === n2 ? n2 : n1, fac: m[7] ? Math.round(+m[7] / 30) : 0 });
      } else break;
      s = s.slice(m[0].length).trim();
    }
    return { acts: out, leftover: s };
  }
  // une ligne de manœuvre (préfixe « nH », « nV » ou « nH/mV » retiré, position finale entre parenthèses retirée) →
  //  { Ls: [{h, v, act, rate, fac, keep}, …], understood, split, extra }
  function cmLine(raw) {
    const t0 = cmStripPos(raw);
    if (!t0) return null;
    let m, h = 0, v = 0, rest = t0;
    if ((m = /^(\d+)\s*H\s*\/\s*(\d+)\s*V\b\s*(.*)$/i.exec(t0))) { h = +m[1]; v = +m[2]; rest = m[3]; }
    else if ((m = /^(\d+)\s*H\b\s*(.*)$/i.exec(t0))) { h = +m[1]; rest = m[2]; }
    else if ((m = /^(\d+)\s*V\b\s*(.*)$/i.exec(t0))) { v = +m[1]; rest = m[2]; }
    rest = rest.trim();
    if (!rest) return { Ls: [{ h, v, act: "fly" }], understood: true };
    const { acts, leftover } = cmActions(rest);
    if (!acts.length) return { Ls: [{ h, v, act: "fly" }], understood: false };
    const build = a => { const L = { act: a.act }; if (a.rate) L.rate = a.rate; if (a.fac !== undefined) L.fac = a.fac; if (a.keep) L.keep = a.keep; return L; };
    const Ls = acts.length === 1 ? [Object.assign({ h, v }, build(acts[0]))] : acts.map(a => Object.assign({ h: a.need || 0, v: 0 }, build(a)));
    return { Ls, understood: !leftover, split: acts.length > 1, extra: leftover };
  }
  // tout le texte collé (en-tête, lignes de position et formule tolérées et ignorées) → { power, trans, lines, declaredEnd, notes, unread }
  function parseCheckMove(text) {
    const out = { lines: [], notes: [], unread: [], declaredEnd: null };
    String(text || "").split(/\r?\n/).map(l => l.trim()).forEach((line, i) => {
      if (!line || /^TURN\s*\d+$/i.test(line)) return;
      if (/^Power\s*=/i.test(line)) {
        const pw = cmPowerFrom(line), tr = cmTransFrom(line);
        if (pw !== undefined) out.power = pw;
        if (tr !== undefined) out.trans = tr;
        return;
      }
      if (/^MC\s*=/i.test(line)) return;
      const pl = parseLine(line);
      if (!pl.err) { out.declaredEnd = pl.data; return; }
      // une ligne de manœuvre commence toujours par « nH », « nV » ou « nH/mV », ou (0 FP) par REV / TIF : tout le reste
      //  (formule, « Excess speed decel… », « X speed Y carry », notes de fin de tour…) est ignoré sans le signaler
      if (!/^\d+\s*[HV]\b/i.test(line) && !/^(REV|TIF)\b/i.test(line)) return;
      const r = cmLine(line);
      if (!r) return;
      out.lines.push(...r.Ls);
      if (r.split) out.notes.push("line " + (i + 1) + ": read as " + r.Ls.length + " actions, FPs taken from each action's own total — « " + line + " »");
      if (!r.understood) {
        const why = r.extra ? "trailing text not understood and ignored (« " + r.extra + " »)" : "not understood, kept as plain flying (" + r.Ls[0].h + "H" + (r.Ls[0].v ? "/" + r.Ls[0].v + "V" : "") + ")";
        out.unread.push("line " + (i + 1) + ": " + why + " — « " + line + " »");
      }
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
    let h = '<p class="note">Read: power <b>' + esc(cmPowerLabel(mv.power)) + "</b> · transition <b>" + esc(cmTransLabel(mv.trans)) + "</b></p>";
    if (X.notes.length) h += '<p class="note">' + X.notes.map(esc).join("<br>") + "</p>";
    if (X.unread.length) h += '<p class="note warn">' + X.unread.map(esc).join("<br>") + " (edit that line in the table below if it matters)</p>";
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
  // « ? » : affiche / cache l'explication sans (dé)plier le <details> qui le contient (preventDefault sur le clic du résumé)
  $("cmHelpBtn").addEventListener("click", e => {
    e.preventDefault();
    const show = $("cmHelp").hidden;
    $("cmHelp").hidden = !show;
    $("cmHelpBtn").setAttribute("aria-expanded", String(show));
  });
  // changer d'avion sélectionné vide le résultat du contrôle précédent (sinon il resterait affiché pour le mauvais avion)
  function select(p) { selected = p; $("cmMsg").innerHTML = ""; refresh(); centerOn(p); }
