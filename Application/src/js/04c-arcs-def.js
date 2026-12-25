  // ================= Champs de tir des armes défensives (10.5) dessinés sur la carte : bouton « Def Arc » (25/12/2026) =================
  //  Mêmes données que le combat (defArcOf, vLim, vShift, 05p) : secteur en clock lines autour du CAP (ni le bank ni le nez ne
  //  comptent, sauf le décalage steep / vertical), limites verticales par hex, portée totale (3.1.2) de l'arme.
  //  Avion montré : le sélectionné ; s'il n'a pas d'arme défensive, le dernier montré reste (pour voir le champ de tir d'un
  //  bombardier depuis le chasseur qui l'attaque). Gardé dans ce navigateur (« fwd-defarc ») ; armes cachées à la main : non gardées.
  const arcGroup = new THREE.Group(); world.add(arcGroup);
  //  Bleu, ambre, noir, blanc, rouge sombre, rose, bleu nuit : choisies par calcul pour rester distinctes entre elles et du bleu de la carte,
  //  aussi en vision daltonienne (protan, deutan, tritan) ; elles diffèrent par la clarté autant que par la teinte.
  const ARC_COL = [0x1f4fd8, 0xffb000, 0x000000, 0xffffff, 0x8b0000, 0xff4fa0, 0x10206e];
  const arcHide = new Set();
  let arcOn = false, arcId = null; try { arcOn = localStorage.getItem("fwd-defarc") === "1"; } catch (e) {}
  const arcGuns = p => ((adcOf(p) || {}).guns || []).filter(g => isDefGun(g) && !isStinger(g));
  //  portée maxi (dernière colonne avec un facteur d'attaque), −1 = aucune
  const arcRange = (p, g) => (((adcOf(p) || {}).gunAF || {})[g.id] || []).reduce((m, x, i) => x > 0 ? i : m, -1);
  //  écart d'altitude maxi (ft) à h hex pour rester à la portée totale R ; −1 = trop loin
  function arcTop(h, R) { for (let ft = 300 * R + 100; ft >= 0; ft -= 100) { const v = vertRange(ft); if (Math.max(h, v) + Math.floor(Math.min(h, v) / 2) <= R) return ft; } return -1; }
  //  pourquoi l'arme ne tire pas : out = elle n'est pas dessinée, why = elle l'est, mais ne tire pas ce tour-ci
  function arcState(p, g) {
    const go = gunnerOut(p, g), hs = hhSideOf(p, g);
    const out = !defArcOf(p, g) ? "field of fire not readable on the data card" : arcRange(p, g) < 0 ? "no attack factor on the data card" : go ? go + " out of action" : gunOut(p, g) ? "gun out of action" : ammoLeft(p, g) <= 0 ? "no ammunition" : "";
    const why = out ? [] : defFireWhy(p, g).concat((p.reload || {})[g.id] >= state.turn ? ["reloading"] : [], hs && hs.ready > state.turn ? ["switching sides"] : [], firedDef(p, g) ? ["already fired"] : []);
    return { out, why };
  }
  //  Tranches du champ de tir : { x0, x1 (degrés depuis le nez, sens horaire), w0, w1 (bord de secteur), rows [{ h, lo, hi }] } (ft)
  function arcSlices(p, g) {
    const A = defArcOf(p, g), R = arcRange(p, g), out = []; if (!A || R < 0) return out;
    const hs = A.sides && hhSideOf(p, g), S = A.sides ? (hs ? [A.sides[hs.side]] : Object.values(A.sides)) : A.arcs, E = A.ex || [], LINE = 2.5;
    S.forEach(a => {
      const span = a[1] - a[0] >= 12 ? 12 : ((a[1] - a[0]) % 12 + 12) % 12, from = 30 * a[0] + (a[2] ? LINE : 0), to = 30 * (a[0] + span) - (a[3] ? LINE : 0);   // « (05) » : la ligne elle-même est exclue
      const cuts = new Set([from, to]), cut = x => { for (let k = x - 720; k <= to; k += 360) if (k > from && k < to) cuts.add(k); };
      E.forEach(x => x.arc[0] === x.arc[1] ? (cut(30 * x.arc[0] - LINE), cut(30 * x.arc[0] + LINE)) : (cut(30 * x.arc[0]), cut(30 * x.arc[1])));   // exception d'une seule ligne : tranche fine
      if (Math.abs(p.pitch) >= 2) { cut(90); cut(270); }
      const C = [...cuts].sort((x, y) => x - y);
      C.slice(1).forEach((x1, i) => {
        const x0 = C[i], mid = (x0 + x1) / 2, b = ((mid + 180) % 360 + 360) % 360 - 180, sf = vShift(p, b);
        const hit = E.filter(x => x.arc[0] === x.arc[1] ? Math.abs((((b - 30 * x.arc[0]) % 360) + 540) % 360 - 180) <= LINE : inArc(b, x.arc));
        const M = hit.filter(x => !x.blind).slice(-1)[0] || A, B = hit.find(x => x.blind);
        const bands = B ? [[B.hi, M.hi, 1], [M.lo, B.lo, -1]] : [[M.lo, M.hi, 0]];                   // angle mort : ce qui reste au-dessus et au-dessous
        bands.forEach(([lo, hi]) => {
          const rows = [];
          for (let h = 1; h <= R; h++) { const T = arcTop(h, R), l = Math.max(-T, vLim(sf(lo), h)), u = Math.min(T, vLim(sf(hi), h)); if (T < 0 || l > u) { if (rows.length) break; continue; } rows.push({ h, lo: l, hi: u }); }
          if (rows.length) out.push({ x0, x1, rows, full: x1 - x0 >= 360 });
        });
      });
    });
    return out;
  }
  function arcMesh(p, g, color) {
    const pos = [], ln = [], y0 = planeY(p), hd = screenHead(p), Y = ft => Math.max(0.04 - y0, ft * ftUnit);     // pas sous la carte
    //  h hex dans la direction x : le contour à h hex est un hexagone, comme la portée sur la carte
    const pt = (x, h, ft) => { const s = hd + x, f = ((s % 60) + 60) % 60 - 30, d = 1.5 * h / Math.cos(rad(f)), v = mapVec(s); return [v.x * d, Y(ft), v.z * d]; };
    const tri = (...P) => P.forEach(q => pos.push(...q)), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }, line = (a, b) => ln.push(...a, ...b);
    let tag = null;
    arcSlices(p, g).forEach(s => {
      const last = s.rows[s.rows.length - 1], first = s.rows[0];
      const K = [{ h: first.h - 1, lo: first.h > 1 ? first.lo : 0, hi: first.h > 1 ? first.hi : 0 }].concat(s.rows, [{ h: last.h + 0.45, lo: last.lo, hi: last.hi }]);   // jusqu'au bord du dernier hex
      const X = [s.x0]; for (let x = Math.floor(s.x0 / 30 + 1) * 30; x < s.x1 - 1e-6; x += 30) X.push(x); X.push(s.x1);
      X.slice(1).forEach((xb, i) => { const xa = X[i];
        K.slice(1).forEach((k, j) => { const q = K[j]; quad(pt(xa, q.h, q.hi), pt(xb, q.h, q.hi), pt(xb, k.h, k.hi), pt(xa, k.h, k.hi)); if (k.hi > k.lo || q.hi > q.lo) quad(pt(xa, q.h, q.lo), pt(xb, q.h, q.lo), pt(xb, k.h, k.lo), pt(xa, k.h, k.lo)); });
        const e = K[K.length - 1]; quad(pt(xa, e.h, e.lo), pt(xb, e.h, e.lo), pt(xb, e.h, e.hi), pt(xa, e.h, e.hi));
        line(pt(xa, e.h, e.hi), pt(xb, e.h, e.hi)); line(pt(xa, e.h, e.lo), pt(xb, e.h, e.lo)); });
      if (!s.full) [s.x0, s.x1].forEach(x => { K.slice(1).forEach((k, j) => { const q = K[j]; quad(pt(x, q.h, q.lo), pt(x, k.h, k.lo), pt(x, k.h, k.hi), pt(x, q.h, q.hi)); line(pt(x, q.h, q.hi), pt(x, k.h, k.hi)); line(pt(x, q.h, q.lo), pt(x, k.h, k.lo)); });
        const e = K[K.length - 1]; line(pt(x, e.h, e.lo), pt(x, e.h, e.hi)); });
      if (!tag || s.x1 - s.x0 > tag.w) tag = { w: s.x1 - s.x0, at: pt((s.x0 + s.x1) / 2, last.h + 0.6, (last.lo + last.hi) / 2) };
    });
    if (!pos.length) return null;
    const G = new THREE.Group(), geo = a => { const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); return b; };
    G.add(new THREE.Mesh(geo(pos), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })),
      new THREE.LineSegments(geo(ln), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 })));
    const sp = textSprite(g.id, { w: 128, h: 64, scale: 1.5, bg: "#" + color.toString(16).padStart(6, "0"), color: color === 0xffb000 || color === 0xffffff || color === 0xff4fa0 ? "#000" : "#fff", font: "700 38px 'Barlow Condensed', sans-serif" });
    sp.position.set(...tag.at); G.add(sp);
    const P = planeXZ(p); G.position.set(P.x, y0, P.z);
    return G;
  }
  function drawDefArcs() {
    arcGroup.children.slice().forEach(G => { G.children.forEach(o => { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); }); arcGroup.remove(G); });
    const btn = $("camDefArc"), leg = $("defArcLeg"); btn.textContent = "Def Arc: " + (arcOn ? "ON" : "OFF"); btn.classList.toggle("on", arcOn); btn.setAttribute("aria-pressed", arcOn ? "true" : "false");
    leg.hidden = !arcOn; if (!arcOn) return;
    const old = state.planes.find(q => q.id === arcId), p = selected && !selected.status && arcGuns(selected).length ? selected : old && !old.status && arcGuns(old).length ? old : null;
    if (!p) { arcId = null; leg.innerHTML = "<span>" + (adcOf(selected) ? esc(callsign(selected)) + " has no defensive guns" : "No data card for " + esc(callsign(selected))) + ": select a bomber.</span>"; return; }
    if (arcId !== p.id) { arcId = p.id; arcHide.clear(); }
    const whys = new Set(), dead = [];
    leg.innerHTML = "<b>" + esc(callsign(p)) + "</b>" + arcGuns(p).map((g, i) => {
      const s = arcState(p, g), color = ARC_COL[i % ARC_COL.length], on = !s.out && !arcHide.has(g.id); s.why.forEach(w => whys.add(w)); if (s.out) dead.push(g.id + ": " + s.out);
      if (on) { const G = arcMesh(p, g, color); if (G) arcGroup.add(G); }
      return '<button type="button" data-arc="' + esc(g.id) + '" aria-pressed="' + on + '"' + (s.out ? " disabled" : "") + ' title="' + esc(g.weapon + (s.out ? ": " + s.out : ", range " + arcRange(p, g) + ". Click to show or hide its field of fire")) + '"><i style="background:#' + color.toString(16).padStart(6, "0") + '"></i>' + esc(g.id) + "</button>";
    }).join("") + (whys.size || dead.length ? '<span class="lv3dtilt">' + esc((whys.size ? "This turn: " + [...whys].join("; ") + ". " : "") + dead.join("; ")) + "</span>" : "");
  }
  $("camDefArc").onclick = () => { arcOn = !arcOn; try { localStorage.setItem("fwd-defarc", arcOn ? "1" : "0"); } catch (e) {} drawDefArcs(); };
  $("defArcLeg").onclick = e => { const b = e.target.closest("[data-arc]"); if (!b) return; const k = b.dataset.arc; if (!arcHide.delete(k)) arcHide.add(k); drawDefArcs(); const n = $("defArcLeg").querySelector('[data-arc="' + k + '"]'); if (n) n.focus(); };
