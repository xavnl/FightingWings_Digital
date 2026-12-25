  // ================= Cibles suggérées pour les armes défensives (10.5 ; 25/12/2026, demande de l'utilisateur : l'arbitre joue les bombardiers) =================
  //  Rien n'est tiré ni déclaré tout seul. Toutes les règles viennent de defFireWhy / defGunOn / defOf (05p) : une suggestion est toujours un tir permis.
  //  Valeur d'une attaque = part moyenne des dégâts qui manquent à la cible pour être gravement endommagée (ou détruite si elle l'est déjà),
  //  × chance que le pilote accepte un tir frontal (10.3), × (1 + meilleure chance de la cible de toucher un des bombardiers).
  //  Le danger est jugé sur les POSITIONS seulement : les tirs déclarés par les joueurs sont secrets et ne sont jamais lus ici.
  const sugKey = x => x.p.id + ":" + x.g.id;
  const sugRoot = p => chainUp(p).slice(-1)[0];
  const sugBombers = side => alive().filter(q => q.side === side && !q.gnd && ((adcOf(q) || {}).guns || []).some(g => isDefGun(g) && !isStinger(g)));
  const liveDecl = q => q.defDecl && q.defDecl.turn === state.turn && !q.status ? q.defDecl : null;
  //  armes déjà promises par les tirs défensifs déclarés (sauf celui de l'avion « but »), et couples cible / note de critique déjà pris
  function sugTaken(but) {
    const guns = new Set(), hits = new Set();
    alive().forEach(q => { const d = q !== but && liveDecl(q), t = d && planeById(d.tgt); if (!t) return;
      defGunners(q).filter(x => (d.sel || {})[sugKey(x)] && !defFireWhy(x.p, x.g).length && defGunOn(x.p, x.g, t).ok).forEach(x => { guns.add(sugKey(x)); hits.add(t.id + "|" + x.g.crit); }); });
    return { guns, hits };
  }
  //  meilleure chance (%) de la cible e de toucher un des bombardiers aux armes fixes, d'où elle est
  function sugThreat(e, bombers) {
    let best = { c: 0, q: null }; if (!canShoot(e) || firedFixed(e)) return best;
    bombers.forEach(q => { const S = shotOf(e, { tgt: q.id, burst: e.pq === "Recruit" ? "long" : "normal" }); if (S.errs.length || S.col === undefined) return;
      const c = hitChance(S.mod, S.col); if (c > best.c) best = { c, q }; });
    return best;
  }
  //  valeur d'une attaque : tous les résultats du % (00 : moitié +130, moitié −130, comme hitChance)
  function sugEval(t, sel, threat) {
    const S = defOf(t, sel); if (S.errs.length || S.col === undefined) return null;
    const quad = S.parts.filter(x => x.p === S.prime && isTurret(x.g) && gunCount(x.g.weapon) >= 4).reduce((n, x) => n + Math.floor(gunCount(x.g.weapon) / 4), 0);
    const D = (adcOf(t) || {}).dmg || [8, 16], h0 = t.hits || 0, sev = isSevere(t), need = Math.max(1, Math.floor((sev ? D[1] : D[0]) - h0) + 1);
    let any = 0, sum = 0, part = 0, full = 0;
    const add = (lh, w) => { let h = hitsAt(lh + S.mod, S.col); if (h > 1) h += quad; if (h > 0) any += w; sum += h * w; part += Math.min(1, h / need) * w; if (h >= need) full += w; };
    for (let r = 1; r <= 99; r++) add(baseLH(r), 1); add(-130, 0.5); add(130, 0.5);
    const det = S.detNeed ? clamp(S.detNeed - S.detMods, 0, 100) / 100 : 1;
    return { t, sel, S, any, avg: sum / 100, full, sev, det, threat, v: part / 100 * det * (1 + threat.c / 100) };
  }
  //  meilleure attaque permise contre t avec les armes L (déjà utilisables contre t) ; must : avion qui doit y prendre part.
  //  Par note de critique : on ajoute les avions tant que defOf l'accepte (formation, portée), puis on retire les armes qui n'apportent presque rien.
  function sugBest(t, L, threat, must, taken) {
    let best = null;
    [...new Set(L.map(x => x.g.crit))].filter(c => !taken.hits.has(t.id + "|" + c)).forEach(c => {
      const by = new Map(); L.filter(x => x.g.crit === c).forEach(x => by.set(x.p, (by.get(x.p) || []).concat(x)));
      if (must && !by.has(must)) return;
      const fp = q => by.get(q).reduce((n, x) => n + x.fp, 0), P = [...by.keys()], first = (a, b) => (b === must) - (a === must);
      //  ordres d'essai : les plus forts d'abord, les plus proches d'abord, puis sans l'un des avions (le tireur principal donne ses modificateurs à tous)
      const near = (a, b) => first(a, b) || totalRange(a, t) - totalRange(b, t) || fp(b) - fp(a), strong = (a, b) => first(a, b) || fp(b) - fp(a);
      [[strong, null], [near, null]].concat(P.length > 1 ? P.filter(q => q !== must).map(q => [strong, q]) : []).forEach(([order, but]) => {
        let sel = []; P.filter(q => q !== but).sort(order).forEach(q => { const n = sel.concat(by.get(q)); if (!defOf(t, n).errs.length) sel = n; });
        let E = sel.length ? sugEval(t, sel, threat) : null; if (!E || E.v <= 0) return;
        const floor = E.v * 0.98;
        sel.slice().sort((a, b) => a.fp - b.fp).forEach(x => { const n = E.sel.filter(y => y !== x); if (!n.length || (must && !n.some(y => y.p === must))) return; const F = sugEval(t, n, threat); if (F && F.v >= Math.min(E.v, floor)) E = F; });
        if (!best || E.v > best.v + 1e-9 || (Math.abs(E.v - best.v) < 1e-9 && E.sel.length < best.sel.length)) best = E;
      });
    });
    return best;
  }
  //  armes de la liste G utilisables contre chaque ennemi : [{ t, L, threat }]
  function sugField(G, side) {
    const ok = G.filter(x => !defFireWhy(x.p, x.g).length), B = sugBombers(side);
    return alive().filter(t => t.side !== side && adcOf(t)).map(t => ({ t, L: ok.map(x => { const d = defGunOn(x.p, x.g, t); return d.ok ? { p: x.p, g: x.g, fp: d.fp, side: d.side } : null; }).filter(Boolean) }))
      .filter(f => f.L.length).map(f => Object.assign(f, { threat: sugThreat(f.t, B) }));
  }
  const SUG_MIN = 5;                                            // % de toucher au-dessous duquel le plan général garde les munitions
  const sugSort = (a, b) => b.v - a.v || b.any - a.any;
  //  cibles classées pour UN avion (ses armes, plus celles de sa formation qui aident)
  function sugFor(p) {
    const T = sugTaken(p), G = defGunners(p).filter(x => !T.guns.has(sugKey(x)));
    return sugField(G, p.side).filter(f => f.L.some(x => x.p === p)).map(f => sugBest(f.t, f.L, f.threat, p, T)).filter(Boolean).sort(sugSort);
  }
  //  plan pour TOUS les bombardiers du camp : la meilleure attaque, puis la meilleure avec les armes qui restent, etc.
  //  « by » = avion qui annonce l'attaque : un seul tir défensif annoncé par avion.
  function sugPlan(side) {
    const T = sugTaken(null), out = [], B = sugBombers(side), busy = new Set(B.filter(liveDecl));
    [...new Set(B.map(sugRoot))].forEach(root => {
      const mates = B.filter(q => sugRoot(q) === root); let F = sugField(defGunners(mates[0]).filter(x => !T.guns.has(sugKey(x))), side);
      for (let k = 0; k < 40; k++) {
        //  des armes ne font que disparaître : la meilleure attaque d'une cible reste la même tant que ses propres armes sont libres
        F.forEach(f => { if (f.E === undefined || (f.E && (T.hits.has(f.t.id + "|" + f.E.S.crit) || f.E.sel.some(x => T.guns.has(sugKey(x)))))) f.E = sugBest(f.t, f.L, f.threat, null, T); });
        const E = F.map(f => f.E).filter(E => E && E.any >= SUG_MIN).sort(sugSort)[0]; if (!E) break;
        const own = [...new Set(E.sel.map(x => x.p))].filter(q => ownsP(q) && !busy.has(q)), by = own.includes(E.S.prime) ? E.S.prime : own[0] || mates.find(q => ownsP(q) && !busy.has(q)); if (!by) break;
        busy.add(by); E.by = by; out.push(E); E.sel.forEach(x => T.guns.add(sugKey(x))); T.hits.add(E.t.id + "|" + E.S.crit);
        F = F.map(f => Object.assign({}, f, { L: f.L.filter(x => !T.guns.has(sugKey(x))) })).filter(f => f.L.length);
      }
    });
    return out;
  }
  //  la sélection complète pour dfOpt / defDecl : toutes les armes possibles, cochées ou non
  function sugSel(by, sel) { const on = new Set(sel.map(sugKey)), o = {}; defGunners(by).forEach(x => { o[sugKey(x)] = on.has(sugKey(x)); }); return o; }
  // ---- affichage : Combat › Defensive fire › Suggested targets ----
  //  avion joué par l'arbitre (à lui, ou sans joueur) : les seuls que « Declare these attacks » engage ; un joueur garde le choix de ses tirs
  const refFlies = q => isRef() && (!q.owner || isMine(q));
  let sugOpen = true, sugShown = { one: [], plan: [] };
  const pct = v => v > 0 && v < 1 ? "< 1 %" : Math.round(v) + " %";
  const sugGuns = E => [...new Set(E.sel.map(x => x.p))].map(q => callsign(q) + " " + E.sel.filter(x => x.p === q).map(x => x.g.id + (x.side && !hhSideOf(q, x.g) ? " (" + (x.side === "L" ? "left" : "right") + " side)" : "")).join(" + ")).join(", ");
  function sugLine(E, k, i, btn) {
    const hd = E.S.headOn && E.S.detNeed;
    return "<li><span><b>" + esc(callsign(E.t)) + "</b> · range " + E.S.range + " · hit <b>" + pct(E.any) + "</b>, " + fmt1(E.avg) + " hits on average" + (E.full >= 1 ? " · " + (E.sev ? "destroyed" : "severe damage") + " " + pct(E.full) : "") +
      "<br><small>" + esc(sugGuns(E)) + (E.by && !E.sel.some(x => x.p === E.by) ? " (declared under " + esc(callsign(E.by)) + ": one attack per aircraft)" : "") + (E.threat.q ? " · it can fire at " + esc(callsign(E.threat.q)) + " (" + pct(E.threat.c) + ")" : " · no shot at the bombers from there") + (hd ? ' · <span class="warn">head-on: pilot’s roll ≤ ' + (E.S.detNeed - E.S.detMods) + ", collision danger zone (10.3)</span>" : "") + "</small></span>" +
      '<button type="button" class="mini" data-sug="' + k + ":" + i + '">' + btn + "</button></li>";
  }
  function renderSug() {
    const box = $("cbSugBox"), p = selected, on = !!p && !$("cbDefSec").hidden && ownsP(p) && canFire(p); box.hidden = !on;
    if (!on || currentTab !== "cb" || !sugOpen) return;            // calcul seulement quand la liste est visible
    const one = sugFor(p), plan = sugPlan(p.side), all = mpOn() ? plan.filter(E => refFlies(E.by)) : [], late = alive().filter(q => q.moved !== state.turn).length, dec = alive().filter(q => q.side === p.side && liveDecl(q)); sugShown = { one, plan };
    $("cbSug").innerHTML = (late ? '<p class="note warn">' + late + " aircraft ha" + (late > 1 ? "ve" : "s") + " not moved yet this turn: this list will change.</p>" : "") +
      "<h3>Best targets of " + esc(callsign(p)) + "</h3>" + (one.length ? '<ol class="suglist">' + one.slice(0, 4).map((E, i) => sugLine(E, "one", i, "Use")).join("") + "</ol>" : '<p class="note">No enemy that its guns can hit now.</p>') +
      "<h3>All the bombers of this side <small>(each gun once; under 5 % to hit left out, to save ammunition)</small></h3>" + (plan.length ? '<ol class="suglist">' + plan.map((E, i) => sugLine(E, "plan", i, "Use")).join("") + "</ol>" : '<p class="note">No ' + (dec.length ? "other " : "") + "useful attack.</p>") +
      (dec.length ? '<p class="note">Already declared: ' + dec.map(q => { const t = planeById(q.defDecl.tgt); return esc(callsign(q) + " at " + (t ? callsign(t) : "?")) + ' <button type="button" class="mini" data-sug="cancel:' + q.id + '">Cancel</button>'; }).join(", ") + "</p>" : "") +
      (all.length ? '<div class="actions"><button type="button" data-sug="all:0">Declare ' + (all.length > 1 ? "the " + all.length + " attacks" : "the attack") + " of the bombers you fly" + "</button></div>" : "");
  }
  $("cbSugBox").addEventListener("toggle", () => { sugOpen = $("cbSugBox").open; renderSug(); });
  $("cbSug").addEventListener("click", e => {
    const d = e.target.dataset && e.target.dataset.sug; if (!d) return; const [k, i] = d.split(":");
    if (k === "cancel") { const q = planeById(i); if (q && ownsP(q)) q.defDecl = null; refresh(); return; }
    if (k === "all") { if (!mpOn() || !isRef()) return; sugShown.plan.filter(E => refFlies(E.by)).forEach(E => { E.by.defDecl = { turn: state.turn, tgt: E.t.id, sel: sugSel(E.by, E.sel) }; }); refresh(); return; }
    const E = sugShown[k][+i], by = E && (E.by || selected); if (!E) return;
    dfOpt[by.id] = { tgt: E.t.id, sel: sugSel(by, E.sel) };          // remplit la cible et les mitrailleurs ; le tir reste à lancer ou à déclarer
    if (by !== selected) select(by); else refresh();
    $("cbDTgt").scrollIntoView({ block: "center" });
  });
