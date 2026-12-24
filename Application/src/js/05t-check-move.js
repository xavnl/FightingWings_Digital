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
  // position finale entre parenthèses (« (2646/2746) ») ; pas un compte de FPs (« (1/4 TTL) »)
  function cmStripPos(t) { return t.replace(/\s*\(([^()]*)\)\s*$/, (x, a) => /(^|\D)\d{1,2}\/\d{1,2}(\D|$)/.test(a) ? x : "").trim(); }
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
    return v === "idle" ? "Idle" : v === "emer" ? "Emergency" : v === "boost" ? "Emergency with boost" : v === "max" ? "Military, max" : "Military / Cruise " + num(+v);
  }
  // une ligne peut tenir plusieurs actions à la suite (« RR 2/2 to IR EZ 3/3 R30 to W ») : on les retrouve une à une, chacune
  //  avec son propre total de FPs (le 2e nombre de « x/y », ou le 1er si l'action n'est pas finie sur cette ligne)
  //  ctx = { roll: { dir, n }, turn: { rate, n } } : roulis et virage laissés en cours par les lignes d'avant (ou reportés du tour
  //  précédent). « x/y » compte depuis le DÉBUT de la manœuvre : « RL 1/3 » puis « RL 3/3 to IL » = 1 FP, puis 2 (pas 3).
  function cmActions(rest, lineFPs, ctx) {
    const out = []; let s = (rest || "").trim(), guard = 0;
    while (s && guard++ < 20) {
      let m;
        // « REV 180L » / « REV 180R » (LV / IV, 6.4.1) : direction au choix, sans effet sur le cap mais sur le décalage
        //  de côté d'hex (05d-manoeuvre.js, face()) — lue et posée sur la ligne (L.dir) ; sans lettre, « R » par défaut.
      if ((m = /^REV\s+(\d+)([LR])?\s+to\s+\S+(?:,\s*bank\s+\S+)?/i.exec(s))) { const a = { act: "rv", fac: Math.round(+m[1] / 30) }; if (m[2]) a.dir = m[2].toUpperCase(); out.push(a); }
      else if ((m = /^TIFF?\s+[LR]\s*30\s+to\s+\S+/i.exec(s))) out.push({ act: "free" });
      else if ((m = /^TS\b(?:\((NG )?(EZ|TT|HT|BT|ET)( transition)?\))?(?:\s+D5\s*=\s*([1-5])\s+([LR])\s+D5\s*=\s*([1-5]))?.*$/i.exec(s))) {   // turn stall (4.6), jets écrits ou à faire ici
        const a = { act: "tstall", need: lineFPs }; if (m[2]) a.rate = m[2].toUpperCase(); if (m[1]) a.ng = true; if (m[3]) a.tr = true;
        if (m[4]) a.ts = { d5: +m[4], dir: m[5].toUpperCase(), rf: +m[6] };
        out.push(a);
      }
      else if ((m = /^X(SS|Sk)([LR])(?:\s+30[LR]\s+to\s+\S+|\s+0[LR])?/i.exec(s))) {
        const a = { act: "exec", fac: /\s+30[LR]\s+to\b/i.test(m[0]) ? 1 : 0 }, d = /^\s*,?\s*[-−]\s*100\s*(?:ft|feet|')?/i.exec(s.slice(m[0].length));
        if (d) { a.drop = true; m[0] += d[0]; }                          // slip avec perte de 100 ft (5.4)
        out.push(a);
      }
      else if ((m = /^(SS|Sk)([LR])(\s*\(facing\))?\s+(\d+)\/(\d+)/i.exec(s))) {
        const code = m[1].toUpperCase(), side = m[2].toUpperCase(), facing = !!m[3], n1 = +m[4], n2 = +m[5];
        out.push({ act: code === "SS" ? (side === "L" ? "slipL" : "slipR") : (facing ? "skidturn" : "skid"), need: n1 === n2 ? n2 : n1 });
      } else if ((m = /^(?:undo\s+R[LR]\s+\d+\s*FPs?,\s*)?(S)?R([LR])\s+(\d+)\/(\d+)(?:\s+to\s+(\S+))?(?:,\s*VR\s*[LR]\s*(\d+)\s+to\s+\S+)?(?:,\s*bank\s+back\s+to\s+\S+)?/i.exec(s))) {
        const n1 = +m[3], n2 = +m[4], a = { act: (m[1] ? "snap" : "roll") + m[2].toUpperCase(), need: n1, n1, n2 };
        if (m[5] !== undefined && parseBank(m[5]) !== undefined) a.toBank = parseBank(m[5]);
        if (m[6]) a.fac = Math.round(+m[6] / 30);
        if (/bank\s+back/i.test(m[0])) a.keep = "back";
        out.push(a);
      } else if ((m = /^undo\s+R([LR])\s+(\d+)\s*FPs?/i.exec(s))) {   // roulis défait, seul sur sa ligne : roulis dans l'autre sens, bank inchangé (5.1)
        out.push({ act: "roll" + (m[1].toUpperCase() === "L" ? "R" : "L"), need: +m[2], n1: 0, n2: 1, part: true });
        // préfixe « s » / « g » (5.5, collé devant le code de rythme sans espace : « sBT », « gTT ») : lu et ignoré — le moteur
        //  retrouve le bonus lui-même (chartS, 05d-manoeuvre.js) d'après la transition et l'attitude réelles de l'avion, pas
        //  d'après ce que le joueur a écrit ; accepté pour que la ligne ne soit pas rejetée comme « non comprise ».
      } else if ((m = new RegExp("^(?:(TIFF?)\\s+)?(NG\\s+)?([sg])?" + CM_RATE_RX + "([LR])?\\s+(?:turn\\s+)?(\\d+)/(\\d+)(?:\\s+([LR])\\s*(\\d+)\\s+to\\s+\\S+)?", "i").exec(s))) {
        const n1 = +m[6], n2 = +m[7];
        const a = { act: m[2] ? "ngturn" : "turn", rate: m[4].toUpperCase(), need: n1, n1, n2, fac: m[9] ? Math.round(+m[9] / 30) : 0 };
        if (m[1]) a.tiff = true;                    // « TIFF » / « TIF » posé sur le virage lui-même (6.6), pas sur une ligne à part
        out.push(a);
      } else break;
      s = s.slice(m[0].length).trim();
    }
    // 5.2 : un roulis (RR/RL, pas un snap) et un virage l'un directement après l'autre sur la même ligne, DANS N'IMPORTE
    //  QUEL ORDRE — « RR 2/2 to IR EZ 3/3 R30 to W » (Moves.txt tour 3, roulis puis virage) ou « HT 3/3 L30 to SSW RR 3/3
    //  to LB » (Oscars over Darwin, virage puis roulis) — ces FPs sont les MÊMES, pas deux blocs séparés qui s'additionnent.
    //  Le roulis porte toujours le rythme du virage (seul un roulis change le bank, 05d-manoeuvre.js) :
    //   - le virage a besoin de PLUS de FPs que le roulis : une seule ligne quand même, L.rn dit quels FPs sont aussi du
    //     roulis (une manœuvre = une ligne, convention de l'utilisateur, 12/12/2026) ;
    //   - le virage a besoin d'AUTANT ou MOINS : pas de ligne à part pour porter un éventuel facing (plus de FPs
    //     disponibles) — le roulis l'exécute lui-même (L.tfac, 05d-manoeuvre.js), puis continue seul, sans rythme, s'il
    //     lui reste des FPs à jouer pour finir son propre changement de bank (2e exemple : virage fini avant le roulis).
    //  Le total ainsi obtenu (plus grand des deux besoins) doit retomber sur les FPs DÉCLARÉS de cette ligne (lineFPs,
    //  « nH »/« mV » de tête) ; sinon, le roulis puise forcément sur des FPs d'une ligne PRÉCÉDENTE de ce même mouvement,
    //  pas écrits dessus (« 1V BT 1/1 L30 to SW RL 3/3 to IL », Oscars over Darwin : la ligne ne déclare qu'1 FP, le
    //  roulis en réclame 3 au total) — retrouver quelles lignes précédentes seraient concernées n'est pas fait (trop
    //  risqué à deviner sans un vrai cas qui échoue à corriger) : pas de fusion dans ce cas, gardé tel quel (deux actions
    //  séparées, comme avant), à corriger à la main dans le tableau si besoin.
    //  Roulis étalé sur plusieurs lignes (12/12/2026, « 1H/1V RL 1/3 BTL 2/2 L30 to N » puis « 1H/1V RL 3/3 to IL BTL 2/2 L30
    //  to NNW ») : on retire d'abord ce qui a déjà été joué (ctx). Un roulis qui COMMENCE ici sans finir occupe les DERNIERS
    //  FPs de la ligne (sinon il serait abandonné, 5.1), un roulis en cours les premiers ; pareil pour un virage qui commence.
    const oldRoll = a => ctx && ctx.roll && /^roll/.test(a.act) && a.act.slice(-1) === ctx.roll.dir && ctx.roll.n < a.n1 ? ctx.roll.n : 0;
    const oldTurn = a => ctx && ctx.turn && a.act === "turn" && a.rate === ctx.turn.rate && ctx.turn.n < a.n1 ? ctx.turn.n : 0;
    const acts = [], merged = [];
    for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[i + 1];
      const rollFirst = b && /^roll[LR]$/.test(a.act) && b.act === "turn", turnFirst = b && a.act === "turn" && /^roll[LR]$/.test(b.act);
      const roll = rollFirst ? a : turnFirst ? b : null, turn = rollFirst ? b : turnFirst ? a : null;
      // FPs de CETTE ligne : le compte écrit moins ce qui est déjà joué, si cela retombe sur les FPs déclarés ; sinon le compte écrit
      let nr = roll ? roll.need - oldRoll(roll) : 0, nt = roll ? turn.need - oldTurn(turn) : 0;
      if (roll && lineFPs !== undefined && Math.max(nr, nt) !== lineFPs) { nr = roll.need; nt = turn.need; }
      if (roll && lineFPs !== undefined && Math.max(nr, nt) !== lineFPs) { acts.push(a); continue; }
      if (roll) {
        const rollOpen = roll.n1 < roll.n2, turnOpen = turn.n1 < turn.n2;
        if (nt > nr) {
          // une seule ligne du tableau (L.rn, 05d) : le roulis qui commence ici prend les derniers FPs du virage, sinon les premiers
          acts.push(Object.assign({}, roll, { rate: turn.rate, need: nt, tfac: turn.fac || 0, tiff: turn.tiff, rn: rollOpen && nr === roll.n1 ? nr : -nr }));
        } else if (nr > nt) {
          const bare = { act: roll.act, need: nr - nt }, rated = { act: roll.act, rate: turn.rate, need: nt, tfac: turn.fac || 0, tiff: turn.tiff };
          const pair = turnOpen && nt === turn.n1 ? [bare, rated] : [rated, bare];
          pair[0].part = true; if (rollOpen) pair[1].part = true;
          if (roll.toBank !== undefined) pair[1].toBank = roll.toBank;
          if (roll.keep) pair[1].keep = roll.keep;
          acts.push(...pair);
        } else acts.push(Object.assign({}, roll, { rate: turn.rate, need: nt, tfac: turn.fac || 0, tiff: turn.tiff }));
        merged.push(Math.min(nr, nt)); i++;
      } else acts.push(a);
    }
    acts.forEach(a => { if (/^(roll|snap)/.test(a.act) && a.n1 < a.n2) a.part = true; });     // roulis pas fini : le bank ne change pas encore
    return { acts, leftover: s, merged, written: out };
  }
  // ---- écritures plus libres des joueurs (tour 1 de Vicious Bees, 12/12/2026) : ramenées à l'écriture ci-dessus quand la
  //  lecture stricte ne comprend pas la ligne. « 3H,1V (4/4 TTL) Face N », « 3H HT(3/3) 30L to NE in 2238 »,
  //  « 3H 2133 E 3/3 RL to LB », « 3H 2136 E 3/6 TTL / 1t (…) », « 2H 2/2 HTL-30L to W in 3542 », « BR2/2 to IR » (BR = bank right),
  //  « 2H HTL (2/2) to 3540. HTL30 to W », « 1V 2627/2527. Option down to 100 feet. »
  const CM_HDG = "(?:NNE|NNW|SSE|SSW|NE|NW|SE|SW|N|E|S|W)";
  const CM_INTO = "(?:(?:falls?|falling|moves?)\\s+)?(?:into|in|onto|on|to|at)";
  //  FPs écrits sans chiffre, un par ligne : « H, BTL (1/1) … », « V, RL (1/1) … » = « 1H … », « 1V … » (« HH, … » = 2H)
  const cmCount = t => t.replace(/^[SE]-\d{1,2}\s+(?=[A-Za-z].*\b\d{4}\b)/, "").replace(/^([HV]{1,8})(?=\s*(?:,|$)|\s+(?:S?R[LR]|(?:NG\s*)?(?:EZ|TT|HT|BT|ET|SS|Sk)[LR]?)\b)/, x => { const h = x.replace(/V/g, "").length, v = x.length - h; return (h ? h + "H" : "") + (h && v ? "/" : "") + (v ? v + "V" : ""); });
  //  bloc de tir écrit après le mouvement : « Firing at C2 », « Tracking, Long Burst … », « In Range 3 », « Combat Odds 1 : 4 », « Final Odds 1 : 1 », « Mod 0 »
  function cmShot(text) {
    const t = String(text || ""), at = /^\s*Firing at\s+(.+?)\s*$/im.exec(t); if (!at) return null;
    const s = t.slice(at.index), g = re => (re.exec(s) || [])[1], n = re => { const x = g(re); return x === undefined ? undefined : +x.replace(/[−–]/, "-"); }, od = re => (x => x && x.replace(/\s*[:-]\s*/, "-"))(g(re));
    return { at: at[1].replace(/[.,:]+$/, ""), ts: /^\s*Tracking\b(?!\s*:?\s*no\b)|,\s*tracking\b/im.test(s), burst: /\blong burst\b/i.test(s) ? "long" : /\bhalf[ -]burst\b/i.test(s) ? "half" : "normal", tail: /^\s*Tailing\b/im.test(t),
      range: n(/\bRange\s*:?\s*(\d+)/i), fin: n(/\bFinal deflection\s*:?\s*(\d+)/i), odds: od(/\b(?:Combat|Initial) odds\s*:?\s*(\d+\s*[:-]\s*\d+)/i), fo: od(/\bFinal odds\s*:?\s*(\d+\s*[:-]\s*\d+)/i), mod: n(/^\s*(?:Final\s+)?Mod\s*[:=]?\s*([+−–-]?\d+)/im) };
  }
  //  cible écrite en abrégé (« C2 » = le seul ennemi n° 2 dont le type, le constructeur ou le surnom commence par C)
  function cmTarget(p, name) {
    const E = state.planes.filter(q => q.side !== p.side && canFire(q)), L = E.filter(q => sameAircraft(name, q)); if (L.length === 1) return L[0];
    const m = /^([A-Za-z]+)[\s#-]*0*(\d{1,2})$/.exec(name); if (!m) return null;
    const N = E.filter(q => { const nb = (/#\s*0*(\d+)/.exec(q.name) || /0*(\d{1,2})\s*$/.exec(q.name) || [])[1];
      return nb === m[2] && (q.name + " " + (adcOf(q) || { name: "" }).name).split(/[^A-Za-z0-9]+/).some(w => w.toLowerCase().startsWith(m[1].toLowerCase())); });
    return N.length === 1 ? N[0] : null;
  }
  //  tir lu → réglages de l'onglet Combat (rien n'est tiré) ; les chiffres écrits y sont comparés à ceux de la page (o.wr)
  function cmSetShot(p, W) {
    const q = cmTarget(p, W.at); if (!q) return "";
    Object.assign(optOf(p), { tgt: q.id, ts: W.ts, burst: W.burst, tail: W.tail, wr: Object.assign({ turn: state.turn, tgt: q.id }, W) });
    return "at " + callsign(q) + (W.ts ? ", tracking" : "") + (W.burst !== "normal" ? ", " + W.burst + " burst" : "");
  }
  function cmLoose(raw) {
    const RT = "(?:NG\\s*)?(?:EZ|TT|HT|BT|ET)[LR]?", ROLL = "S?R[LR]", re = (s, f) => new RegExp(s, f || "gi");
    let m, pre = "", s = raw.replace(/\bOption(al)?\b.*$/i, "").replace(/\s(?:and|then|&)\s/gi, " ").replace(/[\s,;]*\bTrack(?:s|ing)?\b.*$/i, "").replace(/\s\/\s*\d*\.?\d*\s*t\b.*$/i, "").replace(/\bBR?([LR])(?=\s*\(?\s*\d+\/)/g, "R$1");
    if ((m = /^\s*(\d+)\s*H(?:\s*[,\/+&]?\s*(\d+)\s*V)?(?![A-Za-z])/i.exec(s))) pre = m[1] + "H" + (m[2] ? "/" + m[2] + "V" : "");
    else if ((m = /^\s*(\d+)\s*V(?:\s*[,\/+&]?\s*(\d+)\s*H)?(?![A-Za-z])/i.exec(s))) pre = (m[2] ? m[2] + "H/" : "") + m[1] + "V";
    if (m) s = s.slice(m[0].length);
    //  « 30L fall into 3725 NNW », « 30L onto 3825 NW » (Ki.27, 21/12/2026) : l'hex d'arrivée est écrit avant le cap
    s = s.replace(re("\\b((?:30|60|90)\\s*[LR])\\s*,?\\s*" + CM_INTO + "\\s*\\d{4}(?:\\s*[\\/|]\\s*\\d{4})?\\s*,?\\s*(" + CM_HDG + ")\\b"), "$1 to $2");
    s = " " + s.replace(/[().;,|]|-+>/g, x => /^-+>$/.test(x) ? " to " : " ") + " ";
    s = s.replace(re("(?:\\b" + CM_INTO + "\\s+)?\\b\\d{4}(?:\\s*\\/\\s*\\d{4})?\\b(?:\\s+" + CM_HDG + "(?=\\s+\\d+\\s*\\/|\\s*$))?"), " ");   // hexes, et le cap écrit après
    s = s.replace(/\bfrom\s+[A-Z]{2}(?=\s+to\b)/gi, " ");
    s = s.replace(re("\\b(" + RT + "|" + ROLL + ")\\s*(\\d+)\\s*\\/\\s*(\\d+)"), " $1 $2/$3 ");                     // « HT(3/3) » → « HT 3/3 »
    s = s.replace(re("(?<!\\b(?:" + RT + "|" + ROLL + ")\\s+)\\b(\\d+)\\s*\\/\\s*(\\d+)\\s*(" + RT + "|" + ROLL + ")(?![A-Za-z])"), " $3 $1/$2 ");   // « 2/2 HTL » → « HTL 2/2 »
    s = s.replace(re("\\b(?:" + RT + "|-)?\\s*-?\\s*(30|60|90)\\s*([LR])?\\s+to\\s+(" + CM_HDG + ")\\b"), (x, d, lr, hd) => " L" + d + " to " + hd + " ");
    s = s.replace(re("\\b(?:Face|facing)\\s+(" + CM_HDG + ")\\b"), " L30 to $1 ");
    s = s.replace(re("(\\b" + RT + "\\s+(\\d+)\\/\\2)\\s+to\\s+(" + CM_HDG + ")\\b"), "$1 L30 to $3");             // « HTL 2/2 to W » : 30° par virage fini
    return cmTerse((pre + " " + s).replace(/\s+/g, " ").trim());
  }
  // écritures abrégées (journaux de l'utilisateur, 16/12/2026) : « BT R1/2 », « HTs 2/2 », « stBT », « RL to IR » ou « TT L30 to N » sans
  //  compte (toute la ligne), « SkR », « XSkL R30 to E », « RV to SE », « L30 to » sans cap
  function cmTerse(t) {
    const m = /^(?:(\d+)H)?\/?(?:(\d+)V)?/i.exec(t), n = (+m[1] || 0) + (+m[2] || 0), RT = "(EZ|TT|HT|BT|ET)", re = s => new RegExp(s, "gi");
    let s = t.replace(re("\\bst" + RT), "$1").replace(re("\\b[sg]?" + RT + "s\\b"), "$1").replace(re("\\b" + RT + "\\s+([LR])\\s*(\\d+)\\s*[\\/-]\\s*(\\d+)"), "$1$2 $3/$4");
    s = s.replace(re("\\bRV\\s+to\\s+(" + CM_HDG + ")\\b(?:\\s+(?:bank\\s+)?(LV|RB|IR|IV|IL|LB)\\b)?"), (x, h, b) => "REV 150 to " + h + "");
    s = s.replace(/\bX(SS|Sk)([LR])\s+([LR])30\s+to\b/gi, "X$1$2 30$3 to").replace(/\bB([LR])(?=\s+to\b)/g, "R$1").replace(/\b([LR](?:30|60|90)) to$/i, "$1 to ?");
    if (n) s = s.replace(/\b(S?R[LR])\s+(?=to\b)/gi, "$1 " + n + "/" + n + " ").replace(re("\\b(" + RT + "[LR]?)\\s+(?=[LR](?:30|60|90)\\b)"), "$1 " + n + "/" + n + " ").replace(/\b(SS|Sk)([LR])\b(?!\s*\d)/gi, "$1$2 " + n + "/" + n);
    return s.trim();
  }
  //  roulis écrit seulement là où il finit (« 2H BT 2/2 L30 to W » puis « 1V BT 1/1 L30 to SW RL 3/3 to IL ») : ses premiers FPs sont les
  //  derniers des lignes d'avant, si ce sont des virages ou du vol droit (5.2) ; sinon rien n'est changé. Renvoie les FPs repris.
  function cmBackRoll(lines, r, ctx) {
    const W = r.written || [], a = W.find(x => /^roll/.test(x.act)), t = W.find(x => x !== a), n = r.h + r.v;
    if (!a || W.length > 2 || (t && t.act !== "turn") || !n || a.n1 !== a.n2 || a.n2 <= n || ctx.roll) return 0;
    if (t && t.n1 - (ctx.turn && ctx.turn.rate === t.rate && ctx.turn.n < t.n1 ? ctx.turn.n : 0) !== n) return 0;
    const T = []; let left = a.n2 - n;
    for (let k = lines.length - 1; left > 0; k--) { const L = lines[k], q = L ? L.h + L.v : 0; if (!q || !/^(turn|fly)$/.test(L.act)) return 0; T.push([k, Math.min(left, q)]); left -= q; }
    T.forEach(([k, x]) => {
      const L = lines[k], q = L.h + L.v;
      if (L.act === "turn") { const N = { h: L.h, v: L.v, act: a.act, rate: L.rate, tfac: L.fac || 0, part: true }; if (L.tiff) N.tiff = true; if (x < q) N.rn = x; lines[k] = N; }
      else if (x === q) lines[k] = { h: L.h, v: L.v, act: a.act, part: true };
      else { const v = Math.min(L.v, x), h = x - v; lines.splice(k, 1, { h: L.h - h, v: L.v - v, act: "fly" }, { h, v, act: a.act, part: true }); }
    });
    const N = { h: r.h, v: r.v, act: a.act }; if (a.toBank !== undefined) N.toBank = a.toBank; if (a.keep) N.keep = a.keep;
    if (t) { N.rate = t.rate; N.tfac = t.fac || 0; if (t.tiff) N.tiff = true; }
    r.Ls = [N]; r.merged = null; r.split = false;
    return a.n2 - n;
  }
  // transition et total de FPs (« 3H1V », « 4FP (3H/1V) ») d'une ligne de puissance écrite librement
  function cmTransLoose(line) {
    const s = line.replace(/[().]/g, " ");
    let m = new RegExp("\\b(pull|push)\\s+(NG\\s*)?" + CM_RATE_RX + "\\s*x?\\s*(\\d)?(?!\\d)", "i").exec(s);
    if (m) return m[1].toLowerCase() + ":" + (m[2] ? "NG" : "") + cmRateTok(m[3]) + ":" + (m[4] || 1);
    m = new RegExp("\\b(NG\\s*)?" + CM_RATE_RX + "\\s*x?\\s*(\\d)?\\s+(pull|push)\\b", "i").exec(s);
    if (m) return m[4].toLowerCase() + ":" + (m[1] ? "NG" : "") + cmRateTok(m[2]) + ":" + (m[3] || 1);
    return /\b(?:no(?:ne)?|remains?|stays?)\b/i.test(s) ? "keep" : undefined;   // « Remain in CL »
  }
  // puissance : « Throttle = Cruise (0.0) », « P=EMG (4) », « E(6) », « M(5) », « Emerg-6 » ; undefined si ce n'est pas une ligne de puissance
  function cmPowerLoose(line) {
    const m = /^(?:(?:P|Pwr|Power|Throttle)\s*[=:]\s*)?(Military|Mil|M|Emergency|Emerg|Emer|EMG|E|Cruise|CRS|C|Idle|IDL|I)\b\.?\s*[-(:]?\s*(\d+(?:[.,]\d+)?)?\s*\)?/i.exec(line);
    if (!m || (m[2] === undefined && !/^(?:(?:P|Pwr|Power|Throttle)\s*[=:]|Idle\b|IDL\b)/i.test(line))) return undefined;   // « Idle to 4.5, Free pull to ISTD »
    return cmPower({ e: "emer", m: "mil", c: "cruise", i: "idle" }[m[1].toLowerCase()] || m[1], m[2]);
  }
  const cmHV = line => { const m = /(\d+)\s*H\s*[,\/+]?\s*(\d+)\s*V/i.exec(line); if (m) return { h: +m[1], v: +m[2] };
    const w = /(\d+)\s*V\s*[,\/+]?\s*(\d+)\s*H(?![A-Za-z])/i.exec(line); return w ? { h: +w[2], v: +w[1] } : null; };
  // un roulis fini avant la fin des FPs de la ligne (« 3H 1V BR2/2 to IR ») : le reste des FPs est du vol droit
  function cmSplitRoll(r, needs) {
    const L = r.Ls[0], need = needs[0];
    if (r.Ls.length !== 1 || L.rn || !/^(roll|snap)/.test(L.act) || !need || need.n1 !== need.n2 || L.h + L.v <= need.n2) return r;
    const h = Math.min(L.h, need.n2), v = need.n2 - h;
    r.Ls = [Object.assign({}, L, { h, v }), { h: L.h - h, v: L.v - v, act: "fly" }];
    return r;
  }
  function cmLine(raw, ctx) {
    const a = cmLineStrict(raw, ctx); if (!a || a.understood) return a;
    const t = cmLoose(raw), b = cmLineStrict(t, ctx);
    if (!b || (!b.understood && b.Ls.every(L => L.act === "fly"))) return a;
    const f = /(\d+)\/(\d+)/.exec(t);
    return cmSplitRoll(b, f ? [{ n1: +f[1], n2: +f[2] }] : []);
  }
  // une ligne de manœuvre (préfixe « nH », « nV » ou « nH/mV » retiré, position finale entre parenthèses retirée) →
  //  { Ls: [{h, v, act, rate, fac, keep}, …], understood, split, extra }
  function cmLineStrict(raw, ctx) {
    const t0 = cmStripPos(raw);
    if (!t0) return null;
    let m, h = 0, v = 0, rest = t0;
    if ((m = /^(\d+)\s*H\s*\/\s*(\d+)\s*V\b\s*(.*)$/i.exec(t0))) { h = +m[1]; v = +m[2]; rest = m[3]; }
    else if ((m = /^(\d+)\s*H\b\s*(.*)$/i.exec(t0))) { h = +m[1]; rest = m[2]; }
    else if ((m = /^(\d+)\s*V\b\s*(.*)$/i.exec(t0))) { v = +m[1]; rest = m[2]; }
    rest = rest.trim();
    if (!rest) return { h, v, Ls: [{ h, v, act: "fly" }], understood: true };
    const { acts, leftover, merged, written } = cmActions(rest, h + v, ctx);
    if (!acts.length) return { h, v, Ls: [{ h, v, act: "fly" }], understood: false };
    if (h + v && acts.every(a => a.act === "rv" || a.act === "free")) acts.unshift({ act: "fly", need: h + v });   // « 1V TIFF R30 to W » : le FP, puis le facing gratuit
    const build = a => { const L = { act: a.act }; if (a.rate) L.rate = a.rate; if (a.fac !== undefined) L.fac = a.fac; if (a.tfac) L.tfac = a.tfac; if (a.tiff) L.tiff = true; if (a.keep) L.keep = a.keep; if (a.toBank !== undefined) L.toBank = a.toBank; if (a.part) L.part = true; if (a.rn) L.rn = a.rn; if (a.dir) L.dir = a.dir; if (a.drop) L.drop = true; if (a.ts) L.ts = a.ts; if (a.act === "tstall") { if (a.ng) L.ng = true; if (a.tr) L.tr = true; L.slip = !!a.rate; } return L; };
    // plusieurs actions : les HFPs et VFPs déclarés sont répartis dans l'ordre (HFPs d'abord) quand le total retombe juste
    const exact = acts.reduce((t, a) => t + (a.need || 0), 0) === h + v; let hl = h;
    const Ls = acts.length === 1 ? [Object.assign({ h, v }, build(acts[0]))] : acts.map(a => {
      const n = a.need || 0, x = exact ? Math.min(hl, n) : n; hl -= x; return Object.assign({ h: x, v: n - x }, build(a));
    });
    return { h, v, written, Ls, understood: !leftover, split: acts.length > 1, merged: merged && merged.length ? merged : null, extra: leftover };
  }
  // 5.1 : un roulis écrit en une seule ligne compacte mais franchissant plusieurs crans de bank (« RR 2/2 to IR » depuis IL,
  //  2 crans par IV ; Training Game de l'utilisateur, 12/12/2026) — le moteur (05d-manoeuvre.js) ne fait avancer le bank que
  //  d'UN cran par ligne (« one line per maneuver ») : une ligne qui déclare la banque d'ARRIVÉE est coupée en autant de
  //  lignes d'un cran chacune, FPs répartis également entre les crans (seulement si le total se divise exactement : sinon
  //  laissé tel quel, l'erreur habituelle du moteur le signalera). bank suivi cran par cran à travers les lignes non coupées
  //  aussi (roulis sans « to », déjà comptés comme un seul cran avant ce correctif) pour rester cohérent d'une ligne à l'autre.
  function splitRollSteps(lines, startBank) {
    if (startBank === undefined) { lines.forEach(L => { delete L.part; }); return; }
    let bank = startBank;
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i];
      if (!/^(roll|snap)[LR]$/.test(L.act)) continue;
      const dir = L.act.endsWith("L") ? -1 : 1;
      if (L.rn && L.toBank !== undefined) { bank = L.toBank; delete L.toBank; delete L.part; continue; }   // ligne virage + roulis : un seul cran
      if (L.part) { delete L.part; delete L.toBank; continue; }            // roulis pas encore fini sur cette ligne : bank inchangé
      if (L.toBank !== undefined && !L.v) {
        let steps = 0, b = bank;
        do { b = norm6(b + dir); steps++; } while (b !== L.toBank && steps < 6);
        if (steps > 1 && steps < 6 && L.h % steps === 0) {
          const per = L.h / steps;
          L.h = per; delete L.toBank;
          const extra = []; for (let k = 1; k < steps; k++) extra.push(Object.assign({}, L));
          lines.splice(i + 1, 0, ...extra); i += extra.length;
        } else delete L.toBank;
        bank = b;
      } else bank = norm6(bank + dir);
    }
  }
  // roulis et virage encore en cours après une ligne (ctx de cmActions) ; une ligne sans roulis (sans virage) les abandonne, mais un
  //  roulis seul continue de compter pour le virage en cours (5.2)
  function cmNextCtx(ctx, r) {
    const W = r.written || [], n = r.Ls.reduce((t, L) => t + (L.h || 0) + (L.v || 0), 0);
    const a = W.filter(x => /^roll/.test(x.act)).pop(), b = W.filter(x => x.act === "turn").pop();
    return { roll: a && a.n1 < a.n2 ? { dir: a.act.slice(-1), n: a.n1 } : null,
      turn: b ? (b.n1 < b.n2 || !b.fac ? { rate: b.rate, n: b.n1 } : null) : a && ctx.turn ? { rate: ctx.turn.rate, n: ctx.turn.n + n } : null };
  }
  // tout le texte collé (en-tête, lignes de position et formule tolérées et ignorées) → { power, trans, lines, declaredEnd, notes, unread }
  // configuration (16.3.1) : « gear down », « Configuration: gear up, flaps landing », « lowers gear »
  function cmConfig(line, out) {
    let m = /\b(?:gear\s*(?:[:=]|is|to)?\s*(down|extended|lowered|up|retracted|raised)|(lower|extend|raise|retract)(?:s|ing|ed)?\s+(?:the\s+|its\s+)?(?:landing\s+)?gear)\b/i.exec(line);
    if (m) out.gear = /down|ext|low/i.test(m[1] || m[2]) ? "down" : "";
    m = /\bflaps?\s*(?:[:=]|to|at|in)?\s*(land|full|down|mane|mano|mvr|combat|up|retract|raised)/i.exec(line);
    if (m) out.flaps = /land|full|down/i.test(m[1]) ? "land" : /up|ret|rai/i.test(m[1]) ? "" : "mvr";
  }
  const CM_CFG = /^(?:config(?:uration)?\s*[:=]|(?:landing\s+)?gear\s*(?:[:=]|is|to)?\s*(?:down|up|ext|retr|low|rais)|flaps?\s*(?:[:=]|to|at|in)?\s*(?:land|full|down|man|mvr|combat|up|retr|rais)|(?:lower|extend|raise|retract)(?:s|ing)?\s+(?:the\s+|its\s+)?(?:landing\s+)?(?:gear|flaps?))/i;
  // poser (16.3) : « Touch-down after FP 2 at 2244, prepared runway », « Lands at 2244 on grass », « 2H touch-down » ; f = FPs déjà joués
  const CM_LAND = /(?:\btouch(?:es)?[\s-]*down\b|\bland(?:s|ing)?\s+(?:after|at|in|on)\b).*$/i;
  function cmLandFrom(t, f) {
    const n = /\bFP\s*#?\s*(\d+)/i.exec(t), h = /\b(\d{4})(?:\s*[\/|]\s*(\d{4}))?\b/.exec(t);
    const ship = /carrier|\bdeck\b|\bCV\b/i.test(t) && (cvs().find(s => t.toLowerCase().includes(s.name.toLowerCase())) || cvs()[0]);
    return { n: n ? +n[1] : 0, hex: h ? [h[1], h[2]].filter(Boolean).sort().join("/") : "", f,
      sf: ship ? "cv:" + ship.id : /\brough\b/i.test(t) && /water|sea/i.test(t) ? "rough" : /water|\bsea\b|ditch/i.test(t) ? "calm" : /grass|dirt/i.test(t) ? "grass" : /open country|\bfield\b(?<!air field)|meadow/i.test(t) ? "open" : /runway|strip|airfield|aerodrome/i.test(t) ? "run" : "" };
  }
  //  numéro du FP du poser, cherché sur le trajet rejoué : écrit, sinon l'hex, sinon la place de la phrase dans le texte
  function cmLand(p, mv, X) {
    //  « Mil. (0) », « MIL(4) » : réglage militaire au maximum, pas la croisière, si c'est bien la puissance maxi de ce tour
    if (X.mil && !p.gnd) { const r = simulate(Object.assign({}, p, { mv: Object.assign({}, mv, { power: "max", land: "" }) })), w = /^MIL\((-?[\d.]+)\)/.exec(r.powerTxt || ""); if (w && +w[1] === +X.power) mv.power = "max";
      else if (w && +X.power > +w[1]) { const e = /\((-?[\d.]+)\)/.exec(simulate(Object.assign({}, p, { mv: Object.assign({}, mv, { power: "emer", land: "" }) })).powerTxt || ""); if (e && +e[1] === +X.power) mv.power = "emer"; } }
    const t = X.land; if (!t || p.gnd) return;
    const q = Object.assign({}, p, { mv: Object.assign({}, mv, { land: "" }) }), R = simulate(q), F = (R.track || []).filter(x => x.fp), at = x => posName(x).split("/").sort().join("/") === t.hex;
    const k = landPts(q, R).find(x => at(x.q)), i = F.findIndex(at);
    mv.land = String(t.n || (t.hex ? (k ? k.n : i + 1) : 0) || t.f || F.length); mv.landS = t.sf;
  }
  const cmGa = t => /catapult/i.test(t) ? "cat" : /take-?\s?off|deck run/i.test(t) ? "run" : /taxi.*left/i.test(t) ? "taxiL" : /taxi.*right/i.test(t) ? "taxiR" : /taxis?\b(?!,)/i.test(t.replace(/^Power\s*=\s*taxi\s*,/i, "")) ? "taxi" : /engine start|starts?\s+(?:the\s+|its\s+)?engine/i.test(t) ? "start" : "hold";
  const CM_MAN = /^\d{1,2}\s*[HV](?![A-Za-z])/i;                       // ligne de manœuvre : « nH », « nV », « nH/mV », « nHmV »
  function parseCheckMove(text, startBank, carry) {
    const out = { lines: [], notes: [], unread: [], declaredEnd: null, oc: 0 };
    const cs = parseCarry(carry || "");
    let hv = null, ctx = { roll: cs.roll && !cs.roll.snap ? { dir: cs.roll.dir, n: cs.roll.fps } : null, turn: cs.turn && !cs.turn.ng ? { rate: cs.turn.rate, n: cs.turn.fps } : null };
    String(text || "").split(/\r?\n/).map(l => cmCount(l.trim())).forEach((line, i) => {
      if (!line || /^TURN\s*\d+$/i.test(line)) return;
      const man = CM_MAN.test(line), flown = () => out.lines.reduce((t, L) => t + (L.h || 0) + (L.v || 0), 0);
      let tdl = "";
      if (CM_LAND.test(line) && (man || !/^\W*(?:Power|incident|locale)/i.test(line))) {
        tdl = CM_LAND.exec(line)[0];
        if (!man) { const t = cmLandFrom(line, flown()); if (!out.land || (!out.land.n && t.n)) out.land = t; return; }
        line = line.slice(0, line.length - tdl.length).replace(/[\s,;:-]+$/, "");
      }
      if (!man) {
        if (CM_CFG.test(line)) { cmConfig(line, out); return; }
        if (/^(?:Power\s*=.*\bon the ground\b|takes?[\s-]?off\b|catapult|deck run|taxi|engine start|starts?\s+(?:the\s+|its\s+)?engine)/i.test(line)) { out.ga = cmGa(line); if (!/^Power/i.test(line)) return; }
        //  altitude obligatoire étalée (6.1.3) : « MC=-0.4 (continuous) », « MC taken continuously, 200 ft per FP », « MC=-0.4, 0.1/FP »
        if (/^\(?\s*MC?\b/i.test(line)) {
          const m = /(\d*\.?\d+)\s*(?:ft|feet|')?\s*(?:per|\/)\s*FP\b/i.exec(line), k = m ? (+m[1] >= 50 ? +m[1] / 100 : +m[1] < 1 ? +m[1] * 10 : +m[1]) : 0;
          if (m || /\bcont(?:inuous(?:ly)?|\.)/i.test(line)) out.mcc = k ? clamp(Math.round(k), 1, 2) : 1;
        }
      }
      // altitude : « MC=+0.2, VC=+0.3, OC=-0.1 », « MC: 0.0 V: -0.3 OC: -0.2 », « M : 0.0  V : -0.3 O : -0.1 = -0.4 », « (MC=-0.2,
      //  V=0.0, OC=0.0) = -0.2 » (parenthèse ouvrante, Training Game de l'utilisateur, 12/12/2026) ; seul l'OC est un choix
      if (/^\(?\s*(?:MC?|VC?|OC)\s*[=:]/i.test(line)) {               // aussi sans MC : « V = 0.3, OC = +0.0 »
        const m = /\bOC?\s*[=:]\s*([+-]?\d*\.?\d+)/i.exec(line);
        if (m) out.oc = Math.round((Math.abs(+m[1]) >= 50 ? +m[1] : +m[1] * 1000) / 100) * 100;
        return;
      }
      if (!man && /\bsimplified flight\b|^Power\s*=\s*SFR\b/i.test(line)) {   // vol simplifié (16.5)
        const d = (re, a, b) => (m => m ? (new RegExp("^" + a, "i").test(m[1]) ? 1 : new RegExp("^" + b, "i").test(m[1]) ? -1 : 0) : 0)(re.exec(line));
        out.sfr = { sfSlow: /speed\s*[-−]\s*0?\.5/i.test(line), sfAtt: d(/\bnose\s+(up|down)/i, "up", "down"), sfBank: d(/\bbank\s+(right|left)/i, "right", "left") }; hv = cmHV(line); cmConfig(line, out); return;
      }
      if (!man) {
        let pw = cmPowerFrom(line), tr = cmTransFrom(line); if (typeof pw === "number" && /^Power\s*=\s*mil/i.test(line)) out.mil = true;
        if (pw === undefined) pw = cmPowerLoose(line);
        if (pw === undefined) { const m = /^(?:P|Pwr|Power|Throttle)\s*[=:]\s*(\d+(?:[.,]\d+)?)(?![\d.])/i.exec(line); if (m) { pw = cmPower("mil", m[1]); out.mil = true; } }   // « Power = 7 » sans le réglage : cmLand le retrouve
    if (pw === "emer" && /\b(MW-?50|GM-?1|C-3|boost)\b/i.test(line)) pw = "boost";       // surpuissance (17.5)
        if (pw !== undefined || /^Power\s*=/i.test(line)) {
          if (tr === undefined) tr = cmTransLoose(line);
          if (pw !== undefined) out.power = pw;
          if (tr !== undefined) out.trans = tr;
          hv = cmHV(line); cmConfig(line, out);
          return;
        }
        const pl = parseLine(line);
        if (!pl.err) { out.declaredEnd = pl.data; return; }
      }
      // une ligne de manœuvre commence toujours par « nH », « nV » ou « nH/mV », ou (0 FP) par REV / TIF : tout le reste
      //  (formule, « Excess speed decel… », « X speed Y carry », notes de fin de tour…) est ignoré sans le signaler
      if (!man && !/^(REV|TIF)\b/i.test(line)) return;
      const r = cmLine(line, ctx);
      if (!r) return;
      const back = cmBackRoll(out.lines, r, ctx); if (back) out.notes.push("line " + (i + 1) + ": the roll needs " + back + " more FP" + (back > 1 ? "s" : "") + " than its line has: taken from the line" + (back > 1 ? "s" : "") + " before (5.1, 5.2) — « " + line + " »");
      ctx = cmNextCtx(ctx, r);
      r.Ls.forEach(L => { if (L.ts) { out.ts = L.ts; delete L.ts; } });
      out.lines.push(...r.Ls); if (tdl) out.land = cmLandFrom(tdl, flown());
      if (r.merged) out.notes.push("line " + (i + 1) + ": roll + turn share the same " + r.merged.join("+") + " FP(s) (5.2) — « " + line + " »");
      else if (r.split) out.notes.push("line " + (i + 1) + ": read as " + r.Ls.length + " actions, FPs taken from each action's own total — « " + line + " »");
      if (!r.understood) {
        const why = r.extra ? "trailing text not understood and ignored (« " + r.extra + " »)" : "not understood, kept as plain flying (" + r.Ls[0].h + "H" + (r.Ls[0].v ? "/" + r.Ls[0].v + "V" : "") + ")";
        out.unread.push("line " + (i + 1) + ": " + why + " — « " + line + " »");
      }
    });
    // « 2H … / 2H » alors que le joueur annonce « 3H1V » : même nombre de FPs, les derniers HFPs sont des VFPs
    const H = out.lines.reduce((t, L) => t + (L.h || 0), 0), V = out.lines.reduce((t, L) => t + (L.v || 0), 0);
    if (hv && H + V === hv.h + hv.v && V < hv.v) {
      let n = hv.v - V;
      for (let k = out.lines.length - 1; k >= 0 && n; k--) { const L = out.lines[k], x = Math.min(n, L.h || 0); L.h -= x; L.v = (L.v || 0) + x; n -= x; }
      out.notes.push("the move announces " + hv.h + "H/" + hv.v + "V: the last FP" + (hv.v - V > 1 ? "s" : "") + " read as VFP");
    }
    splitRollSteps(out.lines, startBank);
    return out;
  }
  const planFrom = (X, p) => Object.assign(defaultPlan(p), { lines: X.lines, oc: X.oc || 0 }, X.power === undefined || X.power === null ? {} : { power: X.power }, X.trans === undefined ? {} : { trans: X.trans }, X.ts ? { ts: X.ts } : {}, cmExtra(X, p));
  //  MC étalé, volets, train, action au sol : seulement s'ils sont écrits et possibles pour cet avion
  const cmExtra = (X, p) => Object.assign({}, X.mcc ? { mcc: X.mcc } : {}, X.gear !== undefined && hasGear(p) && !p.gnd ? { gear: X.gear } : {}, X.flaps !== undefined && (X.flaps === "mvr" ? hasMvrFlaps(p) : hasFlaps(p)) ? { flaps: X.flaps } : {}, X.ga && p.gnd ? { ga: X.ga, lines: [] } : {}, X.sfr || { sfSlow: false, sfAtt: 0, sfBank: 0 });
  const cmGearUp = p => hasGear(p) && !gearDown(p) ? "lands with the gear up (" + (planOf(p).gear === "down" ? "lowered only this turn" : "nothing says it is down") + "): forced landing" : "";
  function runCheckMove() {
    const REP = readReport($("cmText").value);
    if (REP.recs.length > 1) { showReport(REP); return; }
    const p = selected, X = parseCheckMove($("cmText").value, p.bank, p.mcarry), mv = planOf(p);
    if (!X.lines.length && !(p.gnd && X.ga)) { $("cmMsg").innerHTML = '<p class="neg">No maneuver line found (e.g. « 2H TT 2/2 R30 to NNW », « 3H », « 1H RR 2/2 to IR »).</p>'; return; }
    p.sfr = !!X.sfr; if (X.power !== undefined) mv.power = X.power === null ? mv.power : X.power;
    if (X.trans !== undefined) mv.trans = X.trans;
    mv.lines = X.lines; mv.oc = X.oc; mv.mcc = 0; mv.land = ""; if (X.ts && !mv.ts) mv.ts = X.ts;
    Object.assign(mv, cmExtra(X, p)); cmLand(p, mv, X);
    mvChanged();
    const R = lastR || simulate(p);
    let h = '<p class="note">Read: power <b>' + esc(cmPowerLabel(mv.power)) + "</b> · transition <b>" + esc(cmTransLabel(mv.trans)) + "</b></p>";
    const more = [X.sfr ? "simplified flight" + (X.sfr.sfSlow ? ", speed −0.5 at the start" : "") + (X.sfr.sfAtt ? ", nose " + (X.sfr.sfAtt > 0 ? "up" : "down") : "") + (X.sfr.sfBank ? ", bank " + (X.sfr.sfBank > 0 ? "right" : "left") : "") : "", X.mcc ? "mandatory altitude change " + X.mcc * 100 + " ft per FP" : "", X.gear !== undefined && mv.gear === X.gear ? "gear " + (X.gear || "up") : "", X.flaps !== undefined && mv.flaps === X.flaps ? "flaps " + ({ mvr: "maneuver", land: "landing" }[X.flaps] || "up") : "", mv.land ? "touch-down after FP " + mv.land : "", mv.ga && p.gnd ? "on the ground: " + ({ cat: "catapult launch", run: "take-off run", taxi: "taxi", taxiL: "taxi left", taxiR: "taxi right", start: "engine start" }[mv.ga] || "stays in place") : ""].filter(Boolean);
    if (more.length) h += '<p class="note">Also read: <b>' + esc(more.join(" · ")) + "</b></p>"; if (mv.land && cmGearUp(p)) h += '<p class="note warn">' + esc(cmGearUp(p)) + "</p>";
    if (X.notes.length) h += '<p class="note">' + X.notes.map(esc).join("<br>") + "</p>";
    if (X.unread.length) h += '<p class="note warn">' + X.unread.map(esc).join("<br>") + " (edit that line in the table below if it matters)</p>";
    if (R.errs.length) h += '<p class="neg"><b>Not legal:</b> ' + R.errs.map(esc).join(" · ") + "</p>";
    else {
      const gw = R.warns.filter(t => /turn with gravity/.test(t));   // bonus 5.5 écrit (« gHT ») mais perdu
      h += gw.length ? '<p class="neg">⚠ ' + gw.map(esc).join(" · ") + "</p>" : '<p class="pos">No rule problem found.</p>';
      if (R.touch) h += '<p class="note">Landing: the roll and the incident check, if any, are rolled with « Apply end of turn ». The end line you pasted is not compared.</p>';
      else if (X.declaredEnd) {
        const got = endLineOf(mergeNotes(p, X.declaredEnd), parseCarry(X.declaredEnd.mcarry).cyc ? R : Object.assign({}, R, { carry: noCyc(R.carry) })), want = lineOf(mergeLine(p, X.declaredEnd));
        h += got === want ? '<p class="pos">✓ Matches the end line you pasted.</p>' :
          '<p class="neg">⚠ Differs from the end line you pasted:<br>yours: ' + esc(want) + "<br>page: " + esc(got) + "</p>";
      }
    }
    // munitions, hits, charge écrits dans la ligne de fin : comptés sur demande (l'avion n'est pas encore bougé)
    const W = cmShot($("cmText").value);
    if (W) { const t = cmSetShot(p, W); h += t ? '<p class="note">Shot read: <b>' + esc(t) + "</b>. It is set in the Combat tab; once this move is applied, the page's calculation there is compared with yours.</p>" : '<p class="note warn">Shot read, but the target « ' + esc(W.at) + " » was not recognized: choose it in the Combat tab.</p>"; renderLog(); renderCombat(); }
    NOTES = X.declaredEnd && noteChange(p, X.declaredEnd) ? { p, d: X.declaredEnd } : null;
    if (NOTES) h += '<p class="note">Written in the brackets of your end line: <b>' + esc(noteChange(p, X.declaredEnd)) + '</b>. <button type="button" class="mini" id="cmNotes">Count it on this page</button></p>';
    $("cmMsg").innerHTML = h;
  }
  let NOTES = null;
  // l'avion p avec seulement les notes (munitions, hits, charge) de la ligne d : sa position et ses reports ne changent pas
  function mergeNotes(p, d) {
    const q = mergeLine(p, d), o = Object.assign({}, p);
    LINE_KEYS.forEach(k => { if (k !== "mcarry") o[k] = q[k]; });
    return o;
  }
  // ---- un tour entier collé d'un coup (mouvements de tous les avions, puis récapitulatif) ----
  //  Chaque ligne de position qui nomme un avion ouvre son bloc ; la DERNIÈRE ligne de position lue pour un avion fait foi (le
  //  récapitulatif corrige les fautes de frappe des mouvements). Une ligne sans nom continue l'avion en cours. Ligne courte du
  //  récapitulatif (« Nell #2 2937 [left] (In Formation) ») : le reste vient de la dernière ligne complète du même type.
  //  Les mouvements sont rejoués par le moteur pour le trajet et le combat, mais c'est la fin écrite qui est appliquée.
  const SHORT_POS = /^([A-Za-z].*?\d)\s+(\d{4}(?:\s*[\/|]\s*\d{4})?)\s*((?:[\[(][^\])]*[\])]\s*)*)$/;
  function planeNamed(id) {
    const L = state.planes.filter(q => sameAircraft(id, q));
    return L.find(q => sameName(q.name, id)) || (L.length === 1 ? L[0] : null);
  }
  function readReport(text) {
    const recs = [], unknown = []; let cur = null, full = null, turn = null;
    const recOf = p => { let r = recs.find(x => x.p === p); if (!r) recs.push(r = { p, pos: [], raw: [], body: [], tail: [], remarks: [] }); return r; };
    String(text || "").split(/\r?\n/).map(l => cmCount(l.trim())).forEach(line => {
      if (!line) return;
      let m;
      if ((m = /^T(?:URN)?\s*0*(\d+)\b/i.exec(line))) { turn = +m[1]; cur = null; return; }
      const rem = /<<<\s*(.*?)\s*(?:>>>|$)/.exec(line);
      if (!CM_MAN.test(line)) {
        const r = parseLine(line);
        if (!r.err) {
          let p = r.id ? planeNamed(r.id) : cur && cur.p;
          if (!p) { if (r.id) unknown.push(r.id); cur = null; return; }
          const rc = recOf(p); rc.pos.push(r.data); if (rc.closed) rc.tail.push(line); full = { p, d: r.data };
          if (rem) rc.remarks.push(rem[1]);
          if (!rc.closed) rc.raw.push(line);
          if (rc.body.length) rc.closed = true;                        // fin du mouvement lue : la suite (récapitulatif) n'entre pas dans le Log
          cur = rc; return;
        }
        if ((m = SHORT_POS.exec(line)) && full) {
          const p = planeNamed(m[1]), hx = m[2].replace(/\s+/g, "").split(/[\/|]/).map(parseHex);
          if (p && !hx.some(h => h.err) && p.adc === full.p.adc) {
            const x = parseLine("X, " + m[2] + ", N, 1, 1 " + m[3]).data || {}, rc = recOf(p);
            rc.pos.push(Object.assign({}, full.d, { c: hx[0].c, r: hx[0].r, hex2: hx[1] ? { c: hx[1].c, r: hx[1].r } : null, hand: x.hand, owner: undefined }));
            rc.like = full.p; cur = null; return;
          }
        }
      }
      if (cur && !cur.closed) { cur.raw.push(line); cur.body.push(line); } else if (cur) cur.tail.push(line);
    });
    recs.forEach(rc => {
      const X = parseCheckMove(rc.body.join("\n"), rc.p.bank, rc.p.mcarry);
      rc.shot = cmShot(rc.body.concat(rc.tail).join("\n"));
      rc.moves = X.lines.length || (rc.p.gnd && X.ga) ? X : null;
      const td = rc.moves && !X.land && rc.tail.find(t => CM_LAND.test(t) && !/incident/i.test(t)); if (td) X.land = cmLandFrom(td, X.lines.reduce((t, L) => t + (L.h || 0) + (L.v || 0), 0));   // poser écrit après la position finale
      //  jets déjà faits par le joueur ou l'arbitre, écrits dans le texte : pas refaits ici
      const all = rc.raw.concat(rc.tail, rc.remarks).filter(t => !/check.*at « Apply »/i.test(t)).join("\n");   // l'annonce du jet par la page n'est pas le jet
      rc.diced = { os: /over-?\s?stress.*(?:%|\d|no damage|safe|passed)/i.test(all), gloc: /(?:black|red)-?\s?out.*(?:%|\d|no effect|safe|passed)|\bGLOC\s*\d/i.test(all), oil: /oil starvation/i.test(all), dis: /≥ \d+: disoriented/i.test(all) ? "on" : /(?:dis|re)orient/i.test(all), low: /night (?:low level )?flight at.*crashes/i.test(all) ? "crash" : /night (?:low level )?flight at/i.test(all), land: /Landing Incident Table|Carrier landing: %|\bRolls \d+ hex|Slides one hex/i.test(all) };
      rc.left = (m => m ? +m[1] - (m[2] ? +m[2] : +m[1]) : 0)(/\bRolls (\d+) hex(?:es)?(?:.*?, (\d+) this turn)?/i.exec(all)); rc.slide = /Slides one hex/i.test(all); rc.ready = (m => m ? +m[1] : 0)(/ready on turn (\d+)/i.exec(all)); if (rc.roll === undefined) rc.roll = true;
      rc.unread = X.unread.map(t => t.replace(/^line \d+: /, ""));
      rc.notes = X.notes.map(t => t.replace(/^line \d+: /, ""));
      // une seule position avant un mouvement : c'est le départ, la fin sera celle du moteur
      rc.end = rc.pos.length > 1 || !rc.moves ? rc.pos[rc.pos.length - 1] : null;
      rc.start = rc.moves && rc.pos.length ? rc.pos[0] : null;
    });
    // membre d'une formation sans mouvement écrit : le mouvement de celui dont il reprend la ligne
    recs.forEach(rc => { if (!rc.moves && rc.like) { const l = recs.find(x => x.p === rc.like); if (l && l.moves) { rc.moves = l.moves; rc.copied = l.p; } } });
    return { recs, unknown, turn };
  }
  // rejoue un mouvement du rapport sur l'avion tel qu'il est : { R, d (fin à appliquer), diffs [texte] }
  function playRec(rc) {
    const p = rc.p, old = p.mv, oldS = p.sfr, done = p.moved === state.turn;
    if (done) return { done, d: rc.end, diffs: rc.end && lineOf(Object.assign(mergeLine(p, rc.end), { mcarry: p.mcarry })) !== lineOf(p) ? ["already moved: its position will be changed to the one in the report"] : [] };
    p.mv = rc.moves ? planFrom(rc.moves, p) : defaultPlan(p); if (rc.moves) p.sfr = !!rc.moves.sfr;
    if (rc.moves) cmLand(p, p.mv, rc.moves); const gu = p.mv.land ? cmGearUp(p) : "";
    p.mv.rndPlan = true;                                            // mouvement déjà joué par son joueur : jamais refait au hasard (5.7.1)
    const plan = p.mv, R = simulate(p); p.mv = old; p.sfr = oldS;
    const diffs = [], q = Object.assign({}, p, { c: R.endPos && R.endPos.c, r: R.endPos && R.endPos.r, hex2: R.endPos && R.endPos.hex2, head: R.endHead, alt: R.endAlt, speed: R.end, half: R.newHalf, acc: R.rem, pitch: R.endPitch, bank: R.endBank, mcarry: R.carry });
    const played = !!rc.moves && !!R.endPos && R.end !== undefined;
    if (rc.start && posName(rc.start) !== posName(p)) diffs.push("starts at " + posName(rc.start) + " in the report, at " + posName(p) + " in this game");
    let samePath = played; if (gu) diffs.push(gu);
    if (played && ((R.osN && rc.diced.os) || (R.glocN && rc.diced.gloc) || (R.oilStarve && rc.diced.oil))) diffs.push("dice already in the text, not rolled again: enter any damage they gave in the Aircraft tab");
    const due = played ? [R.osN && !rc.diced.os ? "os" : "", R.glocN && !rc.diced.gloc ? "gloc" : "", R.oilStarve && !rc.diced.oil ? "oil" : "", R.touch && !rc.diced.land ? "land" : "", !rc.diced.dis && cloudCheck(p, R, parseCarry(p.mcarry), true) ? "dis" : "", !rc.diced.low && nightLow(p, R, true) ? "low" : ""].filter(Boolean) : [];
    if (due.includes("land")) return { R, plan, played, samePath, d: q, diffs: diffs.concat(R.errs.map(e => "page: " + e)), due };   // poser : fin calculée, puis les dés
    if (rc.moves && played && rc.end) {
      const d = rc.end, cmp = (t, a, b) => { if (a !== b) diffs.push(t + ": report " + a + ", page " + b); };
      samePath = posName(d) === posName(q);
      cmp("hex", posName(d), posName(q)); cmp("heading", HEADINGS[d.head], HEADINGS[q.head]); cmp("altitude", altName(d.alt), altName(q.alt));
      cmp("speed", speedText(d), speedText(q)); cmp("bank", BANKS[d.bank], BANKS[q.bank]); cmp("attitude", pitchName(d.pitch, d.bank), pitchName(q.pitch, q.bank));
      cmp("carry", signed(d.acc), signed(q.acc)); cmp("turn / roll carry", carryOnly(d.mcarry) || "none", carryOnly(q.mcarry) || "none");
    }
    if (rc.moves && !rc.copied) R.errs.forEach(e => diffs.push("page: " + e));
    if (!rc.moves) diffs.push("no move in the report: only the end position is used");
    //  cycle du « split » (5.2) : un joueur ne l'écrit pas, la page le garde quand la fin écrite est bien celle du mouvement rejoué
    let d = rc.end || q; const cr = parseCarry(R.carry).cyc, cd = parseCarry(d.mcarry);
    if (rc.end && samePath && cr && !cd.turn && !cd.cyc && d.head === q.head && d.bank === q.bank) { cd.cyc = cr; d = Object.assign({}, d, { mcarry: carryText(cd) }); }
    return { R, plan, played, samePath, d, diffs, due };
  }
  const carryOnly = t => { const cs = parseCarry(t); cs.notes = []; cs.cyc = null; return carryText(cs); };
  const noCyc = t => { const cs = parseCarry(t); cs.cyc = null; return carryText(cs); };   // sans le cycle du « split », que les joueurs n'écrivent pas
  const CM_DUE = { os: "overstress (5.6)", gloc: "black-out (5.7)", oil: "oil starvation, one power step lost (3.6)", land: "landing roll and incident (16.3)", dis: "disorientation (16.2, 32.3)", low: "low level flight at night (32.3)" };
  const cmDue = P => (P.due || []).map(k => k === "gloc" && P.R.redOut ? "red-out (5.7)" : CM_DUE[k]).join(", ");
  let REPORT = null;
  function showReport(REP) {
    REPORT = REP;
    const wrongTurn = REP.turn !== null && REP.turn !== state.turn, lock = mpOn() && !isRef();
    const rows = REP.recs.map(rc => {
      const P = playRec(rc), cnt = P.d && rc.end ? noteChange(rc.p, rc.end) : "", notes = (cnt ? ["counted from the brackets: " + cnt] : []).concat(P.diffs, rc.unread, rc.notes);
      return "<tr><td>" + esc(callsign(rc.p)) + '</td><td style="text-align:left">' + esc(P.done && !P.diffs.length ? "already moved, same position" : lineOf(P.d ? mergeLine(rc.p, P.d) : rc.p).replace(/^.*? = /, "")) +
        (notes.length ? '<br><small class="warn">' + notes.map(esc).join("<br>") + "</small>" : "") +
        (cmDue(P) ? '<br><label><input type="checkbox" data-cmroll="' + esc(rc.p.id) + '"' + (rc.roll ? " checked" : "") + "> roll here: " + esc(cmDue(P)) + "</label>" : "") + "</td></tr>";
    });
    $("cmMsg").innerHTML = '<p class="note"><b>' + REP.recs.length + " aircraft read</b>" + (REP.turn !== null ? " (turn " + REP.turn + ")" : "") +
      ". The end positions written in the report are applied as they are; a difference with this page's own calculation is only shown. Untick « roll here » if the dice were already thrown.</p>" +
      (REP.unknown.length ? '<p class="neg">Not found in this game: ' + esc([...new Set(REP.unknown)].join(", ")) + "</p>" : "") +
      (wrongTurn ? '<p class="neg">This report is for turn ' + REP.turn + ", the game is at turn " + state.turn + ".</p>" : "") +
      (lock ? '<p class="neg">Multiplayer: only the referee applies a whole turn.</p>' : "") +
      '<div class="table-wrap"><table class="adct"><thead><tr><th>Aircraft</th><th style="text-align:left">End of move</th></tr></thead><tbody>' + rows.join("") + "</tbody></table></div>" +
      '<div class="actions"><button type="button" id="cmApplyAll"' + (wrongTurn || lock ? " disabled" : "") + ">Apply these moves</button></div>";
  }
  function applyReport(REP) {
    const L = REP.recs.map(rc => ({ rc, P: playRec(rc) })), bad = [], rolled = []; let n = 0;   // tout rejouer avant de bouger quoi que ce soit
    // ordre d'arrivée (tracking, même hex) : l'ordre d'initiative s'il a été jeté ici, sinon l'ordre du texte
    const O = orderOf(), rank = p => { const i = O ? O.list.indexOf(p) : -1; return i < 0 ? 999 : i; };
    L.sort((a, b) => rank(a.rc.p) - rank(b.rc.p));
    L.forEach(({ rc, P }) => {
      const p = rc.p, d = P.d; if (!d || p.status) return;
      const end = Object.assign({}, p, d);
      if (!sideHeadingOk(end)) { bad.push(callsign(p) + ": on a hex side the counter must be parallel to the side (2.7)"); return; }
      const keep = { hand: d.hand, owner: d.owner };
      if (P.done) { applyParsed(p, Object.assign({}, d, keep)); n++; return; }
      const R = P.R, bm = beforeMove(p), s0 = p.speed, from = { c: p.c, r: p.r, hex2: p.hex2, alt: p.alt, head: p.head, b: p.bank }, to = { c: d.c, r: d.r, hex2: d.hex2, alt: d.alt, head: d.head, b: d.bank };
      const undo = JSON.stringify(UNDO_KEYS.concat(noteChange(p, d) ? LINE_KEYS : []).reduce((o, k) => (o[k] = p[k] === undefined ? null : p[k], o), {}));
      if (P.samePath) R.track[R.track.length - 1].alt = d.alt;             // altitude de fin du rapport
      const pts = P.samePath ? R.track.map(q => ({ c: q.c, r: q.r, hex2: q.hex2, alt: q.alt, head: q.head, b: q.b })) : [from, to];
      const text = ["TURN" + pad2(state.turn)].concat(rc.copied ? ["Moved as " + callsign(rc.copied)] : rc.raw, rc.remarks.map(t => "<<<" + t + ">>>"),
        lineOf(mergeLine(p, d))).join("\n");
      const on = k => rc.roll && (P.due || []).includes(k), low = on("low") ? nightLow(p, R) : "", cl = on("dis") ? cloudCheck(p, R, parseCarry(p.mcarry)) : null;   // avant de bouger l'avion : lus sur son départ
      applyParsed(p, Object.assign({}, d, keep));
      p.undo = undo; if (rc.moves) p.sfr = !!rc.moves.sfr;
      p.logs = (p.logs || []).filter(x => x.turn !== state.turn).concat({ turn: state.turn, text });
      p.trail = (p.trail || []).filter(e => e.turn !== state.turn && e.turn > state.turn - 3).concat({ turn: state.turn, pts });
      const noExc = (R.trans && R.trans.e.rv) || R.stall || R.recovered || R.fixNeed || R.spin || !P.played;
      state.seq = (state.seq || 0) + 1;
      Object.assign(p, { mv: null, moved: state.turn, lastV: noExc || R.tsDone ? null : R.vTot, flaps: P.plan.flaps || "", gear: P.plan.gear || "", brakes: +P.plan.brakes || 0 });
      //  jets du mouvement (5.6, 5.7), avant p.mvT du tour : le nombre de tours de suite aux rythmes de black-out s'y lit
      const ck = P.played ? moveChecks(p, R, p.mcarry, { os: on("os"), gloc: on("gloc") }) : { text: "", glocRun: 0 };
      if (ck.text) { p.logs[p.logs.length - 1].text += ck.text; p.mcarry = ck.carry; }
      if (low) { p.logs[p.logs.length - 1].text += "\n" + low; if (R.crash) p.status = "crashed"; }
      if (cl) { p.logs[p.logs.length - 1].text += "\n" + cl.text; if (cl.on && !parseCarry(p.mcarry).dis) p.mcarry = (p.mcarry ? p.mcarry + " " : "") + "DISO"; }
      if (rc.diced && rc.diced.dis === "on" && !parseCarry(p.mcarry).dis) p.mcarry = (p.mcarry ? p.mcarry + " " : "") + "DISO";   // jets déjà écrits dans le texte
      if (rc.diced && rc.diced.low === "crash") p.status = "crashed";
      if (on("oil")) { p.crits = (p.crits || []).concat("Power loss"); p.logs[p.logs.length - 1].text += "\nOil starvation: one step power loss critical hit (3.6)"; }
      if (R.destroyed) { p.status = "destroyed"; p.downT = state.turn; p.downWhy = "wing or tail lost in its move"; if (p.bail) p.bail = Object.assign({}, p.bail, { n0: p.bail.n || 0 }); }
      const cs = parseCarry(p.mcarry), fps = P.samePath ? R.track.filter(q => q.fp) : [];
      p.mvT = { turn: state.turn, seq: state.seq, fps: R.fps, rateMax: R.rateMax, snaps: R.snaps, slip: R.slipKind, et: !!R.et, ng: !!R.ng, fof: cs.turn ? cs.turn.dir : R.lastFaceDir || "",
        setting: R.setting || "", emer: R.setting === "emer", pw: P.plan.power, glocRun: ck.glocRun, anyInv: !!R.anyInv || isInv(p.bank), giftedLow: !!R.giftedLow, jink: (R.gUse || []).filter(u => RATES.indexOf(u.rate) >= 2).reduce((t, u) => t + u.n, 0),
        ooc: !!(R.stall || R.spin || R.comp), ts: parseCarry(p.mcarry).ts, rnd: false, s0, skf: (R.lines || []).some(x => x.act === "skidturn"), pts: fps.length ? fps.map(q => ({ c: q.c, r: q.r, hex2: q.hex2, alt: q.alt, head: q.head, trn: q.trn || "", b: q.b })) : [Object.assign({}, to, { head: p.head, trn: "" })],
        before: state.planes.filter(q => q !== p && q.moved === state.turn).map(q => q.id) };
      const le = moveEnd(p, P.samePath ? R : Object.assign({}, R, { track: pts }), P.plan); if (le) p.logs[p.logs.length - 1].text += "\n" + le;
      if (R.ground === "start" && rc.ready) p.gnd = cleanGnd(Object.assign({}, p.gnd, { on: rc.ready }));   // dés déjà jetés
      else if (R.ground || on("land")) gndApply(p, R.touch && !on("land") ? Object.assign({}, R, { touch: null }) : R);
      else if (R.touch && p.alt <= groundAt(p) + 100) { p.alt = groundAt(p); p.gnd = cleanGnd({ left: rc.left, t: state.turn, off: rc.slide, inc: rc.diced.land }); }   // posé, dés jetés ailleurs
      afterMove(p, bm); if (ck.text || low || cl || on("oil") || on("land")) rolled.push(callsign(p)); n++;
    });
    const noT = L.filter(x => x.rc.shot && !cmSetShot(x.rc.p, x.rc.shot)).map(x => callsign(x.rc.p) + ": target of its shot (« " + x.rc.shot.at + " ») not recognized, choose it in the Combat tab"); bad.push(...noT);
    REPORT = null; refresh(); centerOn(selected);
    $("cmMsg").innerHTML = '<p class="pos">' + n + " aircraft moved.</p>" + (rolled.length ? '<p class="note">Dice rolled for ' + esc(rolled.join(", ")) + ": results in their Log.</p>" : "") + (bad.length ? '<p class="neg">' + bad.map(esc).join("<br>") + "</p>" : "");
  }
  $("cmMsg").addEventListener("click", e => { if (e.target.id === "cmApplyAll" && REPORT) applyReport(REPORT);
    if (e.target.id === "cmNotes" && NOTES) { const { p, d } = NOTES, t = noteChange(p, d), q = mergeNotes(p, d); LINE_KEYS.forEach(k => { if (k !== "mcarry") p[k] = q[k]; }); NOTES = null; refresh(); e.target.closest("p").textContent = "Counted: " + t + "."; } });
  $("cmMsg").addEventListener("change", e => { const id = e.target.dataset && e.target.dataset.cmroll; if (id && REPORT) REPORT.recs.filter(rc => rc.p.id === id).forEach(rc => { rc.roll = e.target.checked; }); });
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
