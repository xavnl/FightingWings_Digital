  // ================= Scène 3D =================
  const view = $("view");
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#dfe8ee");
  // Tout ce qui est sur la carte est dans « world » : la vue « Level » (06) le fait tourner pour mettre l'avion sélectionné à plat au centre
  const world = new THREE.Group(); world.matrixAutoUpdate = false; scene.add(world);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 3000);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.maxPolarAngle = Math.PI / 2 - 0.03; controls.minDistance = 3; controls.maxDistance = 600;
  // Molette fine : 2,5 % par cran, Shift = 0,8 % (écoutée sur #view en capture, avant OrbitControls)
  view.addEventListener("wheel", e => {
    if (e.target !== renderer.domElement) return;
    const d = e.deltaY || e.deltaX; if (!d) return;
    e.preventDefault(); e.stopPropagation();
    const px = e.deltaMode === 1 ? d * 33 : e.deltaMode === 2 ? d * 400 : d;
    const f = Math.pow(e.shiftKey ? 1.008 : 1.025, Math.max(-4, Math.min(4, px / 100)));
    const off = camera.position.clone().sub(controls.target);
    const len = Math.max(controls.minDistance, Math.min(controls.maxDistance, off.length() * f));
    camera.position.copy(controls.target).add(off.setLength(len)); controls.update();
  }, { capture: true, passive: false });
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa4ad, 0.85));
  const sunLight = new THREE.DirectionalLight(0xffffff, 0.45); sunLight.position.set(-20, 40, 25); scene.add(sunLight);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  // carte ou pion ouvert par la page en un seul fichier (plus tard : partage) : images incluses dans window.TWD_INLINE
  const INLINE = window.TWD_INLINE || { maps: {}, counters: {} };

  // ---- carte : image du module Vassal (maps/<id>.js à côté de la page, chargé à la demande), sinon grille dessinée ----
  const gridCanvas = {};
  function drawnBoard(id) {                        // grille de remplacement (mêmes hex et numéros que la carte Vassal)
    if (gridCanvas[id]) return gridCanvas[id];
    const Bd = BOARDS[id], k = 0.25, cv = document.createElement("canvas");
    cv.width = Math.round(Bd.w * k); cv.height = Math.round(Bd.h * k);
    const ctx = cv.getContext("2d"), R = Bd.dx / 1.5 * k;
    ctx.fillStyle = Bd.bg; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = Bd.line; ctx.lineWidth = 1; ctx.fillStyle = Bd.text;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "500 " + (0.3 * R).toFixed(1) + "px Arial, Helvetica, sans-serif";
    for (let c = COL_MIN - 1; c <= COL_MAX + 1; c++) for (let r = -1; r <= ROWS; r++) {
      const cx = (Bd.x0 + Bd.dx * c) * k, cy = (Bd.y0 + Bd.dy * r + ((c & 1) ? Bd.dy / 2 : 0)) * k;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; i ? ctx.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)) : ctx.moveTo(cx + R, cy); }
      ctx.closePath(); ctx.stroke();
      if (onBoard({ c, r })) ctx.fillText(hexName(c, r), cx, cy - 0.68 * R);
    }
    ctx.font = "700 " + (1.2 * R).toFixed(0) + "px Arial, sans-serif"; ctx.textAlign = "left"; ctx.globalAlpha = 0.35;
    ctx.fillText(Bd.label + " (grid only)", 0.6 * R, cv.height - 1.2 * R); ctx.globalAlpha = 1;
    return (gridCanvas[id] = cv);
  }
  const texCache = {}, mapState = {};
  let mapMat = null, mapMesh = null;
  window.TWD_MAP = (id, url) => {
    new THREE.TextureLoader().load(url, t => {
      t.anisotropy = maxAniso; texCache[id] = t; mapState[id] = "ok";
      if (mapMat && state.scen.board === id) { mapMat.map = t; mapMat.needsUpdate = true; }
    });
  };
  function requestBoard(id) {
    if (mapState[id]) return;
    if (INLINE.maps[id]) { mapState[id] = "loading"; window.TWD_MAP(id, INLINE.maps[id]); return; }
    if (!MAPS.includes(id)) { mapState[id] = "missing"; return; }
    mapState[id] = "loading";
    const s = document.createElement("script"); s.src = "maps/" + id + ".js";
    s.onerror = () => { mapState[id] = "missing"; s.remove(); renderScenario(); };
    document.head.appendChild(s);
  }
  function boardTexture(id) {
    if (texCache[id]) return texCache[id];
    if (!texCache["grid:" + id]) { const g = new THREE.CanvasTexture(drawnBoard(id)); g.anisotropy = maxAniso; texCache["grid:" + id] = g; }
    requestBoard(id);
    return texCache["grid:" + id];
  }
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 1), new THREE.MeshLambertMaterial({ color: 0x55606a })); world.add(slab);
  const compass = new THREE.Group(); world.add(compass);
  function buildMap() {
    if (mapMesh) { mapMesh.geometry.dispose(); mapMat.dispose(); world.remove(mapMesh); }
    mapMat = new THREE.MeshBasicMaterial({ map: boardTexture(state.scen.board) });
    mapMesh = new THREE.Mesh(new THREE.PlaneGeometry(MAP_W, MAP_H), mapMat);
    mapMesh.rotation.x = -Math.PI / 2; world.add(mapMesh);
    slab.scale.set(MAP_W + 0.4, 1, MAP_H + 0.4); slab.position.y = -0.4;   // assez bas : de loin, il passait devant la carte (23/12/2026)
    buildCompass();
  }
  // Rose des caps autour de la carte, orientée par la partie (Nord = state.scen.north)
  function buildCompass() {
    compass.children.slice().forEach(s => { s.material.map.dispose(); s.material.dispose(); compass.remove(s); });
    [["N", 0], ["E", 90], ["S", 180], ["W", 270]].forEach(([t, a]) => {
      const v = mapVec(state.scen.north + a);
      const sp = textSprite(t === "N" ? "N ▲" : t, { w: 128, h: 64, scale: 4, plain: true, color: t === "N" ? "#b8402e" : "#2d5fae", font: "700 44px 'Barlow Condensed', sans-serif" });
      const ex = MAP_W / 2 + 3, ez = MAP_H / 2 + 2.5, k = Math.min(ex / Math.max(Math.abs(v.x), 1e-6), ez / Math.max(Math.abs(v.z), 1e-6));
      sp.position.set(v.x * k, 0.6, v.z * k); compass.add(sp);
    });
  }

  // ---- sprites texte ----
  function textSprite(text, o) {
    o = o || {};
    const cv = document.createElement("canvas"); cv.width = o.w || 320; cv.height = o.h || 72;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true }));
    sp.renderOrder = 10; sp.userData = { cv, o };
    drawLabel(sp, text); const s = o.scale || 2.4; sp.scale.set(s, s * cv.height / cv.width, 1);
    return sp;
  }
  function drawLabel(sp, text, accent) {
    const { cv, o } = sp.userData, ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.font = o.font || "700 30px 'Barlow Condensed', 'Arial Narrow', sans-serif";
    const tw = Math.min(ctx.measureText(text).width, cv.width - 36), bw = tw + 28, bh = cv.height - 16, x0 = (cv.width - bw) / 2, y0 = 8;
    if (!o.plain) {
      ctx.fillStyle = o.bg || "rgba(246,246,242,0.94)"; ctx.strokeStyle = accent || "rgba(28,38,49,0.45)"; ctx.lineWidth = accent ? 5 : 2;
      ctx.beginPath(); ctx.moveTo(x0 + 8, y0); ctx.arcTo(x0 + bw, y0, x0 + bw, y0 + bh, 8); ctx.arcTo(x0 + bw, y0 + bh, x0, y0 + bh, 8);
      ctx.arcTo(x0, y0 + bh, x0, y0, 8); ctx.arcTo(x0, y0, x0 + bw, y0, 8); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = o.color || "#1c2631"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, cv.width / 2, cv.height / 2 + 1, cv.width - 36);
    sp.material.map.needsUpdate = true;
  }

  // ---- pions des avions (counters/<id>.js à côté de la page, chargé à la demande ; tools/extract_vassal.py) ----
  //  Image du pion : losange, nez de l'avion vers le haut de l'image ; posée à plat, nez vers −Z.
  const ctrTex = {}, ctrState = {};
  window.TWD_CTR = (id, url) => {
    new THREE.TextureLoader().load(url, t => { t.anisotropy = maxAniso; ctrTex[id] = t; ctrState[id] = "ok"; state.planes.forEach(updatePlane); });
  };
  function requestCounter(id) {
    if (!id || ctrState[id]) return;
    if (INLINE.counters[id]) { ctrState[id] = "loading"; window.TWD_CTR(id, INLINE.counters[id]); return; }
    if (!COUNTER_IMGS.includes(id)) { ctrState[id] = "missing"; return; }
    ctrState[id] = "loading";
    const s = document.createElement("script"); s.src = "counters/" + id + ".js";
    s.onerror = () => { ctrState[id] = "missing"; s.remove(); };
    document.head.appendChild(s);
  }
  const CTR_SIZE = 1.9;                              // côté du pion (un hex fait √3 ≈ 1,73 d'un côté à l'autre)

  // ---- Minibox façon Birds of Prey (boxes/<fiche>.js, chargé à la demande ; tools/extract_boxes.py, comme Warbirds Digital) ----
  //  b = { dims: [longueur, envergure, hauteur], faces: { face, arriere, dessus, dessous, droite, gauche } } ;
  //  faces de BoxGeometry dans l'ordre +X (aile droite), −X, +Y (dessus), −Y, +Z (queue), −Z (nez)
  const boxData = {}, boxState = {}, boxMats = {};
  window.TWD_BOX = (id, b) => { boxData[id] = b; boxState[id] = "ok"; state.planes.forEach(updatePlane); };
  function requestBox(id) {
    if (!id || boxState[id]) return;
    if ((INLINE.boxes || {})[id]) { boxState[id] = "loading"; setTimeout(() => window.TWD_BOX(id, INLINE.boxes[id])); return; }
    if (!BOXES.includes(id)) { boxState[id] = "missing"; return; }
    boxState[id] = "loading";
    const s = document.createElement("script"); s.src = "boxes/" + id + ".js";
    s.onerror = () => { boxState[id] = "missing"; s.remove(); };
    document.head.appendChild(s);
  }
  const BOX_FACES = ["droite", "gauche", "dessus", "dessous", "arriere", "face"];
  const matsOf = id => boxMats[id] || (boxMats[id] = BOX_FACES.map(f => {
    const t = new THREE.TextureLoader().load(boxData[id].faces[f]); t.anisotropy = maxAniso;
    return new THREE.MeshLambertMaterial({ map: t });
  }));
  const BOX_LEN = 1.6;
  // modèle des avions (barre de la caméra, gardé dans ce navigateur) : « box » = Minibox si la fiche en a une, sinon le pion ;
  //  « counter » = pion Vassal si l'image existe, sinon la Minibox
  let modelMode = "box"; try { if (localStorage.getItem("fwd-model") === "counter") modelMode = "counter"; } catch (e) {}
  // étiquette (nom · altitude · vitesse) au-dessus de chaque avion : en zoomant dessus elle peut gêner la Minibox
  //  (demande de l'utilisateur, 11/12/2026) ; « dim » = translucide, « off » = cachée (gardé dans ce navigateur)
  let labelMode = "on"; try { const v = localStorage.getItem("fwd-label"); if (v === "dim" || v === "off") labelMode = v; } catch (e) {}
  //  Avion sans fiche (dossier partagé vide de fiches) : Minibox donnée par son pion (window.TWD_BOX_OF, tools/share.py)
  const BOX_OF = window.TWD_BOX_OF || {}, boxIds = p => [p.adc, BOX_OF[p.ctr]].filter(Boolean);
  function modelOf(p) {
    const bi = boxIds(p).find(id => boxData[id]), bx = bi ? "box:" + bi : null, ct = p.ctr && ctrTex[p.ctr] ? "ctr:" + p.ctr : null;
    return modelMode === "counter" ? (ct || bx) : (bx || ct);
  }

  // ---- avions : pion du module si l'image est là, sinon maquette simple (nez vers −Z, dessus +Y, aile droite +X) ----
  const pickables = [];
  function buildPlane(p) {
    const col = new THREE.Color(SIDES[p.side].color), mat = new THREE.MeshLambertMaterial({ color: col });
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body); world.add(root);
    const model = modelOf(p), tex = model && model.startsWith("ctr:") ? ctrTex[p.ctr] : null, bx = model && model.startsWith("box:") ? model.slice(4) : null;
    let ow = 1.75, oh = 0.45, ol = 1.6;
    if (bx) {
      const [L, S, H] = boxData[bx].dims, k = BOX_LEN / L;
      const m = new THREE.Mesh(new THREE.BoxGeometry(S * k, H * k, BOX_LEN), matsOf(bx));
      m.userData.plane = p; pickables.push(m); body.add(m);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(S * k, H * k, BOX_LEN)), new THREE.LineBasicMaterial({ color: col }));
      body.add(edge);                                                         // arêtes de la couleur du camp
      ow = S * k * 1.08; oh = H * k * 1.2; ol = BOX_LEN * 1.06;
    } else if (tex) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(CTR_SIZE, CTR_SIZE), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.userData.plane = p; pickables.push(m); body.add(m);
      const edge = new THREE.Mesh(new THREE.RingGeometry(CTR_SIZE * 0.49, CTR_SIZE * 0.55, 4, 1), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
      edge.rotation.x = -Math.PI / 2; edge.position.y = -0.01; body.add(edge);       // liseré du camp autour du losange
      ow = CTR_SIZE * 0.8; oh = 0.2; ol = CTR_SIZE * 0.8;
    } else {
      const parts = [[0.24, 0.22, 1.4, 0, 0, 0], [1.6, 0.05, 0.36, 0, 0, -0.12], [0.62, 0.04, 0.2, 0, 0, 0.6], [0.04, 0.3, 0.24, 0, 0.15, 0.6]];
      parts.forEach(([w, h, d, x, y, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.userData.plane = p; pickables.push(m); body.add(m); });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.3), new THREE.MeshLambertMaterial({ color: 0xc98316 })); canopy.position.set(0, 0.15, -0.2); body.add(canopy);
    }
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(ow, oh, ol)), new THREE.LineBasicMaterial({ color: 0xc98316 }));
    if (tex) outline.rotation.y = Math.PI / 4;
    body.add(outline);
    // trait avion → hex : « rod » (tube épais) ou « stem » (simple trait, comme Warbirds Digital) selon le réglage Stems
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55 }));
    const stem = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0)]),
      new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.45 }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.9, 6, 1), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.16), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    bar.rotation.x = -Math.PI / 2; bar.position.y = 0.02;
    const barPivot = new THREE.Group(); barPivot.add(bar);
    const track = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.1), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    track.rotation.x = -Math.PI / 2; track.position.set(1.15, 0.025, 0);
    const trackPivot = new THREE.Group(); trackPivot.add(track);
    const label = textSprite(p.name, { w: 400, scale: 3 });
    root.add(rod, stem, ring, barPivot, trackPivot, label);
    p.obj = { root, body, rod, stem, ring, barPivot, trackPivot, outline, label, model, size: { ow, oh, ol } };
  }
  function destroyPlane(p) {
    world.remove(p.obj.root);
    p.obj.root.traverse(o => { const i = pickables.indexOf(o); if (i >= 0) pickables.splice(i, 1); if (o.geometry) o.geometry.dispose(); });
  }
  const planeY = p => Math.max(0, p.alt - state.scen.base) * ftUnit + 0.6;
  const planeXZ = p => posPoint(p);
  const PITCH_DEG = [-80, -55, -25, 0, 25, 55, 80];      // angle montré en 3D pour chaque pitch (le vertical reste lisible)
  const BANK_DEG = { "-2": -135, "-1": -40, "0": 0, "1": 40, "2": 135, "3": 180 };   // FW 5.1 : LB / RB, IL / IR, IV (sur le dos)
  // trait avion → hex et fin de trace (barre caméra « Stems », comme Warbirds Digital, gardé dans ce navigateur) :
  //  « on » = tube épais, « thin » = simple trait, « off » = rien
  const STEMS_KEY = "fwd-stems";
  let stemMode = "thin"; try { const v = localStorage.getItem(STEMS_KEY); if (["on", "thin", "off"].includes(v)) stemMode = v; } catch (e) {}
  function setStemMode(v) { stemMode = v; try { localStorage.setItem(STEMS_KEY, v); } catch (e) {} state.planes.forEach(updatePlane); drawTrails(); }
  function updatePlane(p) {
    requestCounter(p.ctr); boxIds(p).forEach(requestBox);
    if (p.obj.model !== modelOf(p)) { destroyPlane(p); buildPlane(p); }   // fiche, pion ou modèle changé, ou image arrivée
    const { root, body, rod, stem, ring, barPivot, trackPivot, outline, label } = p.obj;
    root.visible = !p.status;                                                  // détruit / écrasé : retiré de la carte
    const pos = planeXZ(p), y = planeY(p), s = screenHead(p);
    root.position.set(pos.x, 0, pos.z);
    body.rotation.set(rad(PITCH_DEG[p.pitch + 3]), -rad(s), -rad(BANK_DEG[norm6(p.bank)]), "YXZ");   // cap, puis pitch, puis bank (droite = aile droite en bas)
    body.position.y = y;
    rod.scale.y = y; rod.position.y = y / 2; rod.visible = stemMode === "on";
    stem.scale.y = Math.max(y, 0.01); stem.visible = stemMode === "thin";
    ring.visible = !p.hex2; barPivot.visible = !!p.hex2;
    if (p.hex2) barPivot.rotation.y = -rad(dirBetween(p, p.hex2));            // trait le long du côté d'hex
    trackPivot.visible = Math.abs(p.pitch) !== 3; trackPivot.rotation.y = rad(90 - s);
    label.position.y = y + 1.5;
    drawLabel(label, p.name + "  ·  " + altName(p.alt) + "  ·  " + speedText(p) + (firesOf(p).length ? "  ·  FIRE" : ""), p === selected ? "#c98316" : null);
    label.visible = labelMode !== "off"; label.material.opacity = labelMode === "dim" ? 0.35 : 1;
    outline.visible = p === selected;
    updateFire(p);                                                             // flammes et fumée (04b)
  }
  // ---- trajet prévu du tour (onglet Maneuver) : dans l'air, un point par FP, trait vers le sol et flèche du cap à la fin ----
  const trackGroup = new THREE.Group(); world.add(trackGroup);
  const altY = alt => Math.max(0, alt - state.scen.base) * ftUnit + 0.6;
  const clearGroup = g => g.children.slice().forEach(o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => m.dispose()); g.remove(o); });
  function drawTrack(track, color) {
    clearGroup(trackGroup);
    if (!track || track.length < 2) return;
    const col = new THREE.Color(color);
    const pts = track.map(t => { const P = posPoint(t); return new THREE.Vector3(P.x, altY(t.alt), P.z); });
    trackGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: col, dashSize: 0.3, gapSize: 0.15 })));
    trackGroup.children[0].computeLineDistances();
    const dotGeo = new THREE.SphereGeometry(0.12, 10, 8), dotMat = new THREE.MeshBasicMaterial({ color: col });
    pts.slice(1).forEach(v => { const d = new THREE.Mesh(dotGeo, dotMat); d.position.copy(v); trackGroup.add(d); });
    const last = track[track.length - 1], end = pts[pts.length - 1], vv = mapVec(norm360(state.scen.north + 30 * last.head));
    trackGroup.add(new THREE.ArrowHelper(new THREE.Vector3(vv.x, 0, vv.z), end, 1.4, col, 0.45, 0.3));
    trackGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([end, new THREE.Vector3(end.x, 0.03, end.z)]), new THREE.LineDashedMaterial({ color: col, dashSize: 0.2, gapSize: 0.2 })));
    trackGroup.children[trackGroup.children.length - 1].computeLineDistances();
  }
  // ---- traces des derniers tours joués (p.trail, « Apply end of turn ») : ruban dans l'air, incliné selon le bank (comme
  //  Warbirds Digital), plus pâle quand le tour est ancien. Réglage « Trails » de la barre caméra (gardé dans ce navigateur) :
  //  0 = off, 1 à 3 tours, « s3 » = 3 tours de l'avion sélectionné seulement (p.trail n'en garde de toute façon jamais plus de
  //  3, 05e-onglet-mv.js/05t-check-move.js). Bank de chaque point : « b » (ajouté par 05d-manoeuvre.js), interpolé entre les
  //  points connus (trailFill) ; pas de pitch par point (moteur FW : attitude calculée seulement en fin de tour) — la pente du
  //  ruban fait foi à la place, comme le fait déjà Warbirds quand son propre pitch par point manque.
  const TRAILS_KEY = "fwd-trails";
  let trailMode = "3"; try { const v = localStorage.getItem(TRAILS_KEY); if (["0", "1", "2", "3", "s3"].includes(v)) trailMode = v; } catch (e) {}
  const trailGroup = new THREE.Group(); world.add(trailGroup);
  const RIB_W = 0.25, RIB_SUB = 8, bankDeg = b => BANK_DEG[norm6(b)] || 0;
  function trailFill(e, get, circ) {                                   // valeur de chaque point, interpolée entre les points connus
    const n = e.pts.length, out = new Array(n).fill(null), known = [];
    e.pts.forEach((q, i) => { const v = get(q); if (v !== null) { out[i] = v; known.push(i); } });
    if (!known.length) return null;
    for (let i = 0; i < n; i++) {
      if (out[i] !== null) continue;
      const a = known.filter(k => k < i).pop(), b = known.find(k => k > i);
      if (a === undefined) out[i] = out[b]; else if (b === undefined) out[i] = out[a];
      else { let d = out[b] - out[a]; if (circ) { if (d > 180) d -= 360; if (d < -180) d += 360; } out[i] = out[a] + d * (i - a) / (b - a); }
    }
    return out;
  }
  // Arrondit les coins d'une polyligne (Chaikin, coupe de coin) en gardant ses deux extrémités exactes : un changement
  //  d'altitude (MC) se fait d'un coup, sur un seul point, à hex inchangé — juste à côté de FPs horizontaux à plat, le
  //  ruban en sortait presque à angle droit (demande de l'utilisateur, 13/12/2026, esthétique seulement). N'affecte QUE
  //  la courbe affichée (G.curve) : G.P (bank/altitude/cap par point, pions des tirs, Stems) garde les vraies positions.
  function chaikin(pts, iters) {
    let P = pts;
    for (let it = 0; it < iters && P.length > 2; it++) {
      const Q = [P[0]];
      for (let i = 0; i < P.length - 1; i++) Q.push(P[i].clone().lerp(P[i + 1], 0.25), P[i].clone().lerp(P[i + 1], 0.75));
      Q.push(P[P.length - 1]); P = Q;
    }
    return P;
  }
  // Géométrie d'une trace : points (sans doublons), courbe lissée, bank / altitude / cap de chaque point
  function trailGeo(e) {
    const banks = trailFill(e, q => Number.isInteger(q.b) ? bankDeg(q.b) : null, true) || e.pts.map(() => 0);
    const G = { P: [], B: [], A: [], H: [] };
    e.pts.forEach((q, i) => {                                           // points confondus (FP vertical sans changement d'altitude) : un seul
      const P = posPoint(q), v = new THREE.Vector3(P.x, altY(q.alt), P.z), h = Number.isInteger(q.head) ? q.head : null, n = G.P.length;
      if (n && v.distanceTo(G.P[n - 1]) < 1e-6) { G.B[n - 1] = banks[i]; if (h !== null) G.H[n - 1] = h; return; }
      G.P.push(v); G.B.push(banks[i]); G.A.push(q.alt); G.H.push(h);
    });
    G.curve = G.P.length >= 2 ? new THREE.CatmullRomCurve3(chaikin(G.P, 3), false, "centripetal") : null;
    return G;
  }
  // Position et attitude sur la trace à la fraction t du tour (0 = départ, 1 = arrivée ; un FP = une part égale du tour)
  const RIB_UP = new THREE.Vector3(0, 1, 0);
  function trailPose(G, t) {
    const n = G.P.length;
    if (!G.curve) return { pos: G.P[0].clone(), f: null, bank: G.B[0], h: G.H[0] };
    t = clamp(t, 0, 1);
    const u = t * (n - 1), i0 = Math.min(Math.floor(u), n - 2), w = u - i0;
    let db = G.B[i0 + 1] - G.B[i0]; if (db > 180) db -= 360; if (db < -180) db += 360;
    const f = G.curve.getTangent(t).normalize();
    const h = G.H[w < 0.5 ? i0 : i0 + 1] !== null ? G.H[w < 0.5 ? i0 : i0 + 1] : G.H.find(x => x !== null);
    return { pos: G.curve.getPoint(t), f, bank: G.B[i0] + db * w, h };
  }
  function ribbon(G, col, op) {
    if (!G.curve) return;
    const N = (G.P.length - 1) * RIB_SUB, ts = []; for (let i = 0; i <= N; i++) ts.push(i / N);
    const pos = [], left = [], rightE = []; let prevR = null;
    ts.forEach(t => {
      const Q = trailPose(G, t), c = Q.pos, f = Q.f, bk = rad(Q.bank);
      let r = new THREE.Vector3().crossVectors(f, RIB_UP);
      if (r.length() < 0.25) {                                          // montée / piqué à la verticale : côté d'après le cap
        if (Q.h !== null && Q.h !== undefined) { const m = mapVec(norm360(state.scen.north + 30 * Q.h)); r = new THREE.Vector3(m.x, 0, m.z).cross(RIB_UP); }
        else if (prevR) r = prevR.clone();
      }
      r.normalize(); prevR = r.clone();
      const nn = new THREE.Vector3().crossVectors(r, f).normalize();
      const side = r.multiplyScalar(Math.cos(bk)).addScaledVector(nn, -Math.sin(bk)).multiplyScalar(RIB_W);   // aile droite en bas si bank à droite
      const a = c.clone().sub(side), b = c.clone().add(side);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z); left.push(a); rightE.push(b);
    });
    const idx = [];
    for (let i = 0; i < ts.length - 1; i++) { const k = 2 * i; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op * 0.5, side: THREE.DoubleSide, depthWrite: false }));
    mesh.renderOrder = 2; trailGroup.add(mesh);
    [left, rightE].forEach(E => trailGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(E),
      new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op }))));
  }
  // Trou dans une trace (position saisie à la main, tour sans mouvement enregistré) : trait pointillé droit, trajet réel inconnu
  function trailGap(a, b, col) {
    if (a.distanceTo(b) < 0.05) return;
    const L = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineDashedMaterial({ color: col, dashSize: 0.35, gapSize: 0.25, transparent: true, opacity: 0.7 }));
    L.computeLineDistances(); L.name = "gap"; trailGroup.add(L);
  }
  function drawTrails() {
    clearGroup(trailGroup);
    const n = trailMode === "s3" ? 3 : +trailMode; if (!n) return;
    const at = q => { const P = posPoint(q); return new THREE.Vector3(P.x, altY(q.alt), P.z); };
    state.planes.filter(p => trailMode !== "s3" || p === selected).forEach(p => {
      const col = new THREE.Color(SIDES[p.side].color);
      const T = (p.trail || []).filter(e => e.turn > state.turn - n - 1 && e.pts.length).slice(-n);
      T.forEach((e, i) => trailGap(at(e.pts[e.pts.length - 1]), at(T[i + 1] ? T[i + 1].pts[0] : p), col));
      T.forEach(e => {
        const age = state.turn - e.turn, op = [0.95, 0.65, 0.4][age] || 0.4, G = trailGeo(e);
        if (!G.curve) return;
        ribbon(G, col, op);
        if (stemMode === "off") return;
        (stemMode === "on" ? [G.P[0], G.P[G.P.length - 1]] : [G.P[G.P.length - 1]]).forEach(v => {
          trailGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([v, new THREE.Vector3(v.x, 0.02, v.z)]),
            new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op * (stemMode === "on" ? 0.45 : 0.2) })));
        });
      });
    });
  }
  function setTrailMode(v) { trailMode = v; try { localStorage.setItem(TRAILS_KEY, v); } catch (e) {} drawTrails(); }
  buildMap();
  state.planes.forEach(buildPlane);
