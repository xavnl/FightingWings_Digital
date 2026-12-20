  // ==== Vol simplifié (16.5) : p.sfr, gardé d'un tour à l'autre — lot 41 ====
  //  Pas de calcul d'accel / decel : vitesse −0.5 au choix au début, ± 0.5 par 500 ft changés, +0.5 sans ralentir, virer ni glisser ; virages EZ / TT,
  //  slip ou skid sans facing exécuté au dernier HFP ; attitude et bank changés d'un pas au plus, à la fin du mouvement. Plan : mv.sfSlow, mv.sfAtt, mv.sfBank.
  function sfrWhy(p) {                                            // pourquoi cet avion doit voler normalement ce tour
    const a = adcOf(p); if (!a) return "no data card"; if (p.gnd) return "on the ground"; const cs = parseCarry(p.mcarry), m = perfVal(p, bandOf(p.alt), "min");
    if (flyRandom(p)) return "random flight"; if (cs.spin || cs.hh || cs.ts || cs.comp) return "out of control or special maneuver in progress";
    if (isInv(p.bank)) return "inverted"; if (p.pitch === 3) return "vertical climb"; if (cs.roll && cs.roll.snap) return "snap roll in progress";
    if (cs.idle || powerLock(p) !== null || dmgOf(p).allOut) return "engine power not free"; if (isGlider(a)) return "glider";
    return m !== null && p.speed < m ? "below its adjusted minimum speed" : "";
  }
  const sfrOn = p => !!p.sfr && !sfrWhy(p);
  const sfStep = v => clamp(Math.round(+v || 0), -1, 1);
  function sfrSim(p) {
    const mv = planOf(p), m0 = perfVal(p, bandOf(p.alt), "min"), low = !!mv.sfSlow && m0 !== null && p.speed - 0.5 < m0, slow = !!mv.sfSlow && !low, da = sfStep(mv.sfAtt), db = sfStep(mv.sfBank);
    const R = simulate(Object.assign({}, p, { sfr: false, speed: p.speed - (slow ? 0.5 : 0), acc: 0, mv: Object.assign({}, mv, { power: dmgOf(p).cruiseOnly ? "0" : "max", trans: "keep", end: "", freeH: false, hh: false, land: "", forceStall: false }) }));
    R.sfr = true; delete R.tsOffer; delete R.tsRoll; if (R.endPos === undefined || R.endAlt === undefined || R.stall || R.spin || R.comp || R.destroyed) return R;
    const err = t => R.errs.push(t + " (16.5)"), L = mv.lines, n = (x, k) => Math.max(0, Math.round(+x[k] || 0)), act = x => x.act || "fly";
    if (low) err("simplified flight: no 0.5 speed reduction below the adjusted minimum speed " + fmt1(m0));
    L.forEach((x, i) => {
      const k = act(x), w = "line " + (i + 1) + ": simplified flight, ";
      if (k === "turn" ? !["EZ", "TT"].includes(x.rate || "EZ") : !["fly", "slipL", "slipR", "skid", "exec"].includes(k)) err(w + "only EZ or TT turns, slips and skids without facing change; the bank changes one step at the end of the move");
      if (k === "exec" && L.slice(i + 1).some(y => n(y, "h"))) err(w + "a slip or skid is executed on the last HFP of the move");
    });
    const pitch = p.pitch + da, bank = p.bank + db;
    if (pitch > 2 || pitch < -3) err("simplified flight: " + (pitch > 2 ? "no vertical climb" : "already in a vertical dive")); if (Math.abs(bank) > 1) err("simplified flight: no inverted bank");
    if ((da || db) && surprised(p)) err("surprised: no change of attitude or bank (14.6, 32.3)");
    R.endPitch = clamp(pitch, -3, 2); R.endAtt = attOf(R.endPitch, 0); R.endBank = clamp(bank, -1, 1);
    const cs = parseCarry(R.carry); cs.roll = cs.cyc = null; if (cs.turn && (cs.turn.ng || !["EZ", "TT"].includes(cs.turn.rate) || !R.endBank || (R.endBank < 0 ? "L" : "R") !== cs.turn.dir)) cs.turn = null; R.carry = carryText(cs);
    if (R.track.length) R.track[R.track.length - 1].b = R.endBank;
    // vitesse : pas d'accel ni de decel
    const ch = R.endAlt - p.alt, k5 = Math.floor(Math.abs(ch) / 500) * 0.5, busy = L.some(x => act(x) !== "fly"), dive = p.pitch < 0 || R.endPitch < 0, T = [], s0 = p.speed, max = R.maxL; let v = s0;
    const add = (d, t) => { if (d) { v += d; T.push((d > 0 ? "+" : "−") + fmt1(Math.abs(d)) + " " + t); } };
    add(slow ? -0.5 : 0, "at the start"); add(ch < 0 ? k5 : -k5, (ch < 0 ? "dived " : "climbed ") + Math.abs(ch) + " ft"); add(!slow && !busy ? 0.5 : 0, "no reduction, turn, slip or skid");
    if (!dive && max !== null && max !== undefined) {
      const top = s0 > max ? Math.max(max, s0 - 1) : Math.max(s0 - (slow ? 0.5 : 0), max - 0.5);
      if (v > top) { v = top; T.push(s0 > max ? "above the max attainable speed " + fmt1(max) + ", not diving: −1.0 per turn" : "kept below the max attainable speed " + fmt1(max)); }
    }
    R.end = Math.max(0, v); R.acc = []; R.dec = []; R.A = R.D = R.net = 0; R.rem = p.acc; R.forfeit = 0; R.hhOk = false; R.dSpeed = R.end - s0;
    R.sfrTxt = "Speed " + fmt1(s0) + (T.length ? " (" + T.join(", ") + ")" : "") + " = " + fmt1(R.end);
    R.notes = R.notes.filter(t => !/^(Excess speed decel|Accel past the max)/.test(t)); R.powerTxt = "SFR";
    R.transTxt = "simplified flight (16.5)" + (slow ? ", speed -0.5 at the start" : "") + (da ? ", nose " + (da > 0 ? "up" : "down") + " one step" : "") + (db ? ", bank " + (db > 0 ? "right" : "left") + " one step" : "");
    // formation fixe : limites relues avec l'attitude et le bank de fin
    delete R.fixViol; R.warns = R.warns.filter(t => !/^fixed formation limits/.test(t));
    if (inFixed(p, initOf())) { const w = fixedLimits(p, R); if (w.length) { R.fixViol = w; R.warns.push("fixed formation limits exceeded (" + w.join(", ") + "): out of formation this turn and the next (8.5.1)"); } }
    return R;
  }
  // ---- onglet Maneuver ----
  const underP = p => { const o = []; const go = l => wingmenOf(l).forEach(q => { if (q !== p && !o.includes(q)) { o.push(q); go(q); } }); go(p); return o; };   // tous les avions menés par p
  let sfGroup = { turn: 0, ids: [], left: [] };
  function sfrExtra(p) {
    const mv = planOf(p), w = sfrWhy(p), U = underP(p), I = initOf(), ex = [], at = sfStep(mv.sfAtt), bk = sfStep(mv.sfBank); if (w && !p.sfr && !U.length) return ex;
    ex.push('<label title="16.5: no accel or decel count, EZ and TT turns only; attitude and bank change one step at the end of the move. These aircraft move first in their class">Simplified flight <select data-x="sfr">' + selOpt("", "no", p.sfr ? "1" : "") + selOpt("1", "yes", p.sfr ? "1" : "") +
      (U.length ? selOpt("f", "yes, with the " + U.length + " aircraft it leads", "") + selOpt("n", "no, nor the " + U.length + " aircraft it leads", "") : "") + "</select></label>");
    if (p.sfr && w) ex.push("<span>Simplified flight not possible this turn (" + esc(w) + "): normal flight</span>");
    if (!sfrOn(p)) return ex;
    ex.push('<label><input type="checkbox" data-x="sfSlow"' + (mv.sfSlow ? " checked" : "") + "> Start speed −0.5</label>",
      '<label>At the end, nose <select data-x="sfAtt">' + [[0, "unchanged"]].concat(p.pitch < 2 ? [[1, "up, to " + pitchName(p.pitch + 1, 0)]] : [], p.pitch > -3 ? [[-1, "down, to " + pitchName(p.pitch - 1, 0)]] : []).map(([v, t]) => selOpt(v, t, at)).join("") + "</select></label>",
      '<label>and bank <select data-x="sfBank">' + [[0, "unchanged"]].concat(p.bank > -1 ? [[-1, "left, to " + BANKS[p.bank - 1]]] : [], p.bank < 1 ? [[1, "right, to " + BANKS[p.bank + 1]]] : []).map(([v, t]) => selOpt(v, t, bk)).join("") + "</select></label>");
    if (Object.keys(I.rolls).length && !(I.sfr || {})[p.id]) ex.push("<span>Chosen after the initiative roll: simplified aircraft should have moved first in their class</span>");
    return ex;
  }
  function setSfr(p, v) { (v === "f" || v === "n" ? [p].concat(underP(p)) : [p]).filter(q => q.moved !== state.turn && (!mpOn() || isRef() || ownsP(q))).forEach(q => { q.sfr = v === "1" || v === "f"; q.mv = null; }); }
  const sfMay = () => !mpOn() || isRef();
  function sfrOoc(p, btn) {
    const out = [], G = sfGroup.turn === state.turn ? sfGroup : { ids: [], left: [] };
    if (p.moved !== state.turn && sfMay() && sfrOn(p)) { const n = underP(p).filter(q => q.sfr && q.moved !== state.turn).length;
      if (n) out.push('<p class="note">The ' + n + " simplified aircraft led by " + esc(callsign(p)) + " can fly this same move: plan it below, then</p>" + btn("sfall", "Apply to the whole formation")); }
    if (G.ids.includes(p.id) && p.moved === state.turn) out.push('<p class="note">' + G.ids.length + " aircraft moved together." + (G.left.length ? " Not moved, to do one by one: " + G.left.map(esc).join("; ") + "." : "") + "</p>" + (sfMay() && G.ids.some(id => (planeById(id) || {}).undo) ? btn("sfundo", "Undo the move of the formation") : ""));
    return out;
  }
  function sfrRoll(k, p) {
    if (k === "sfundo") { sfGroup.ids.slice().reverse().map(planeById).filter(q => q && q.undo && q.moved === state.turn).forEach(undoPlane); sfGroup = { turn: 0, ids: [], left: [] }; return true; }
    if (k !== "sfall") return false; if (!sfMay()) return true;
    const src = clone(planOf(p)), s = ["speed", "half", "pitch", "bank", "head", "mcarry"].map(x => p[x]), M = underP(p).filter(q => q.sfr && q.moved !== state.turn), G = { turn: state.turn, ids: [], left: [] };
    if (!applyPlane(p)) return true; G.ids.push(p.id);
    M.forEach(q => {
      const no = t => G.left.push(callsign(q) + " (" + t + ")"), w = sfrWhy(q); if (w) return no(w);
      const df = ["speed", "half FP", "attitude", "bank", "heading", "carry"].filter((t, i) => (q[["speed", "half", "pitch", "bank", "head", "mcarry"][i]] || "") !== (s[i] || "")); if (df.length) return no("different " + df.join(", "));
      q.mv = Object.assign(defaultPlan(q), { lines: clone(src.lines), oc: src.oc, mcc: src.mcc, sfSlow: src.sfSlow, sfAtt: src.sfAtt, sfBank: src.sfBank });
      const R = simulate(q); if (R.errs.length) return no(R.errs[0]); applyPlane(q); G.ids.push(q.id);
    });
    sfGroup = G; return true;
  }
