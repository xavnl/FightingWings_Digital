  // ---- sélection / placement à la souris ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  function castAt(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  }
  renderer.domElement.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener("pointerup", e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    castAt(e);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (hit) select(hit.object.userData.plane);
  });
  // Placement direct (onglet Map) : double-clic dans un hex ; près d'un côté d'hex, le pion va sur ce côté (2.7),
  //  avec le cap parallèle au côté, le plus proche du cap actuel
  renderer.domElement.addEventListener("dblclick", e => {
    if (currentTab !== "map" || levelOn) return;
    castAt(e); if (ray.intersectObjects(pickables, false).length) return;
    const hit = ray.intersectObject(mapMesh, false)[0]; if (!hit) return;
    const h = hexAt(hit.point.x, hit.point.z); if (!h) return;
    const o = hexCenter(h.c, h.r), dx = hit.point.x - o.x, dz = hit.point.z - o.z, p = selected;
    p.c = h.c; p.r = h.r; p.hex2 = null;
    if (Math.hypot(dx, dz) > 0.62) {
      const a = norm360(Math.round(deg(Math.atan2(dx, -dz)) / 60) * 60), n = neighbour(h, a);
      if (n) {
        p.hex2 = n;
        if (!sideHeadingOk(p)) {
          const cands = [a + 90, a + 270].map(s => ((Math.round(norm360(s - state.scen.north) / 30) % 12) + 12) % 12);
          const turn = k => Math.min((k - p.head + 12) % 12, (p.head - k + 12) % 12);
          p.head = turn(cands[0]) <= turn(cands[1]) ? cands[0] : cands[1];
        }
      }
    }
    refresh();
  });

  // ================= Caméra =================
  let tween = null;
  const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function goTo(pos, target) { tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, k: 0 }; }
  function groupCenter() {
    const c = new THREE.Vector3(); state.planes.forEach(p => { const h = planeXZ(p); c.x += h.x; c.z += h.z; });
    c.divideScalar(state.planes.length); c.y = 0; return c;
  }
  // Vues orientées par le Nord de la partie (state.scen.north) : le Nord est en haut de l'écran (FW : carte « Blue N is UP »)
  //  back = vers le Sud (la caméra se place au Sud du point visé), side = vers l'Est
  const camAxes = () => { const n = mapVec(state.scen.north), e = mapVec(state.scen.north + 90); return { bx: -n.x, bz: -n.z, ex: e.x, ez: e.z }; };
  const camOff = (c, back, side, y) => { const A = camAxes(); return new THREE.Vector3(c.x + A.bx * back + A.ex * side, y, c.z + A.bz * back + A.ez * side); };
  const view3d = () => { const c = groupCenter(), y = Math.max(...state.planes.filter(p => !p.status).map(planeY).concat([0.6])) / 2; return [camOff(c, 36, -8, y + 30), new THREE.Vector3(c.x, y, c.z)]; };
  // ---- Vue « Level » (comme Warbirds Digital) : le monde (carte, avions, traces) tourne autour de l'avion sélectionné, mis à plat au
  //  centre, nez vers le fond ; on tourne autour de lui à la souris (pas de limite verticale). Disque = plan des ailes (au-dessus /
  //  au-dessous), traits = axe nez-queue (devant : orange) et axe des ailes (devant / derrière). Suit la sélection ; les autres
  //  boutons de caméra en sortent (leaveLevel).
  let levelOn = false;
  const levelRef = new THREE.Group(); levelRef.visible = false; scene.add(levelRef);
  //  Réglages « Compass » (vue Level seulement) : un bouton de la barre de caméra ouvre une ligne de réglages : Disc H (plan des
  //  ailes), Disc V (plan vertical nez / dessus), chacun off / plain / arcs ; Map solid / faint / off ; Labels on / small / off.
  //  localStorage « fwd-level3d ».
  const LV3 = { h: "off", v: "off", on: "", map: "faint", lab: "on" };
  try { const o = JSON.parse(localStorage.getItem("fwd-level3d") || "null"); if (o) Object.assign(LV3, o); } catch (e) {}
  const lv3Save = () => { try { localStorage.setItem("fwd-level3d", JSON.stringify(LV3)); } catch (e) {} };
  //  Un disque : plan + bord + axes (plain) et lignes d'arc tous les 15° nommées tous les 30° (arcs). Construit dans le plan des ailes
  //  (nez −Z, droite +X) ; le disque V est le même tourné de 90° autour de l'axe nez-queue (droite → dessus). Vraie géométrie.
  const LR = 15, lvAmber = 0xc98316;
  const lvLine = (pts, color, opacity) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(a => new THREE.Vector3(...a))),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  function levelDisc(color, name) {
    const g = new THREE.Group(), plain = new THREE.Group(), arcs = new THREE.Group(); g.add(plain, arcs);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(LR, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; plain.add(disc);
    const rim = []; for (let i = 0; i <= 48; i++) rim.push([LR * Math.cos(i / 24 * Math.PI), 0, LR * Math.sin(i / 24 * Math.PI)]);
    plain.add(lvLine(rim, color, 0.6), lvLine([[0, 0, 0], [0, 0, -LR]], lvAmber, 0.95), lvLine([[0, 0, 0], [0, 0, LR]], 0x55606a, 0.6),
      lvLine([[-LR, 0, 0], [LR, 0, 0]], 0x55606a, 0.6));
    for (let a = 15; a < 360; a += 15) {
      if (a === 90 || a === 180 || a === 270) continue;              // déjà tracées (axes)
      const s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180), main = a % 30 === 0;
      arcs.add(lvLine([[0, 0, 0], [LR * s, 0, LR * c]], main ? 0x2b3a48 : 0x55606a, main ? 0.5 : 0.22));
    }
    for (let a = 0; a < 360; a += 30) {
      const s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180), k = LR + 1.1;
      const sp = textSprite(name(a), { w: 128, h: 64, scale: 1.6, plain: true, color: a === 0 ? "#b06e0f" : "#2b3a48", font: "700 40px 'Barlow Condensed', sans-serif" });
      sp.position.set(k * s, 0, k * c); arcs.add(sp);
    }
    return { g, plain, arcs };
  }
  const discH = levelDisc(lvAmber, a => a === 0 ? "0" : a === 180 ? "180" : a < 180 ? "R" + a : "L" + (360 - a));
  const discV = levelDisc(0x2d5fae, a => a === 0 ? "0" : a === 180 ? "180" : a < 180 ? a + "C" : (360 - a) + "D");
  discV.g.rotation.z = Math.PI / 2;                                  // droite (+X) → dessus (+Y) : 90C en haut, 90D en bas
  levelRef.add(discH.g, discV.g);
  function discShow() {
    levelRef.visible = levelOn;
    [[discH, LV3.h], [discV, LV3.v]].forEach(([D, m]) => { D.g.visible = m !== "off"; D.arcs.visible = m === "arcs"; });
    $("lv3dOnL").hidden = LV3.v === "off";
  }
  //  Disque V aligné sur un avion cible : reste VERTICAL (perpendiculaire au plan des ailes) et tourne autour de l'axe « dessus » de
  //  l'avion sélectionné jusqu'à contenir la cible ; son « 0 » pointe vers la cible, la hauteur de la cible se lit sur ses arcs C / D ;
  //  l'angle de rotation (= arc horizontal de la cible, vraie géométrie) est écrit à côté. Cible choisie par id (LV3.on).
  let lvOnSig = "";
  const LVT = new THREE.Vector3();
  function discVAlign() {
    const others = selected ? bySide(state.planes).filter(p => p !== selected) : [];
    const sig = others.map(p => p.id + ":" + p.name).join("|");
    if (sig !== lvOnSig) { lvOnSig = sig;
      $("lv3dOn").innerHTML = '<option value="">nose / top</option>' + others.map(p => '<option value="' + esc(p.id) + '">' + esc(p.name) + "</option>").join("");
    }
    const t = levelOn && LV3.v !== "off" && others.find(p => p.id === LV3.on);
    const want = t ? t.id : ""; if ($("lv3dOn").value !== want) $("lv3dOn").value = want;
    let yaw = 0, txt = "";
    if (t && t.obj) {
      LVT.set(t.obj.root.position.x, t.obj.body.position.y, t.obj.root.position.z).applyMatrix4(world.matrix);
      if (Math.hypot(LVT.x, LVT.z) > 1e-6) {
        yaw = Math.atan2(-LVT.x, -LVT.z);                                   // « 0 » du disque (−Z) tourné vers la cible
        const d = Math.round(Math.atan2(LVT.x, -LVT.z) * 180 / Math.PI);    // arc horizontal : + = à droite
        txt = d === 0 ? "disc V on the nose" : "disc V turned " + (d > 0 ? "R" : "L") + Math.abs(d) + "° from the nose";
      } else txt = "target straight " + (LVT.y > 0 ? "above" : "below");
    }
    discV.g.rotation.set(0, yaw, Math.PI / 2);                             // vertical (Z), puis autour de l'axe « dessus » (Y)
    if ($("lv3dTilt").textContent !== txt) $("lv3dTilt").textContent = txt;
  }
  //  Carte en vue « Level » (elle cache les avions) : solid / faint / off
  const MAP_FADE = { solid: 1, faint: 0.25, off: 0 };
  let mapFadeNow = 1;
  function mapFade() {
    const op = levelOn ? (MAP_FADE[LV3.map] !== undefined ? MAP_FADE[LV3.map] : 0.25) : 1;
    if (op === mapFadeNow && mapMesh && mapMesh.material.opacity === op) return;   // rien à changer (carte refaite : reprise)
    mapFadeNow = op;
    [mapMesh, slab].forEach(m => { if (!m) return; const t = m.material; t.transparent = op < 1; t.opacity = op; t.depthWrite = op >= 1; t.needsUpdate = true; });
    if (mapMesh) mapMesh.visible = op > 0;
    slab.visible = op > 0; compass.visible = op > 0;
  }
  //  Étiquettes des avions en vue « Level » : on (taille normale 3) / small (1.8) / off ; hors vue Level : normales ;
  //  menu « Labels » de la barre (04-scene labelMode) sur « off » : cachées partout
  function labelSize() {
    const lab = levelOn ? LV3.lab : "on", s = lab === "small" ? 1.8 : 3;
    state.planes.forEach(p => { const L = p.obj && p.obj.label; if (!L) return;
      L.visible = lab !== "off" && labelMode !== "off"; const cv = L.userData.cv; L.scale.set(s, s * cv.height / cv.width, 1); });
  }
  const ORBIT = { maxPolar: controls.maxPolarAngle, minDist: controls.minDistance };
  const LV = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), one: new THREE.Vector3(1, 1, 1) };
  function levelUpdate() {                                        // appelé à chaque image (suit la sélection)
    if (levelOn && selected && selected.obj) {
      const { root, body } = selected.obj;
      LV.v.set(root.position.x, body.position.y, root.position.z); LV.q.setFromEuler(body.rotation);
      world.matrix.copy(LV.m.compose(LV.v, LV.q, LV.one).invert());
    } else world.matrix.identity();
    world.matrixWorldNeedsUpdate = true;
    mapFade(); labelSize(); discVAlign();
  }
  const levelSeat = () => { tween = null; camera.position.set(0, 2.2, 8); controls.target.set(0, 0, 0); };
  const lv3Open = open => { $("lv3dPanel").hidden = !open; $("camLevel3d").setAttribute("aria-expanded", open ? "true" : "false"); };
  function setLevel(on) {
    levelOn = on; discShow();
    $("camLevel").classList.toggle("on", on); $("camLevel").setAttribute("aria-pressed", on ? "true" : "false");
    $("camLevel3d").hidden = !on; if (!on) lv3Open(false);
    controls.maxPolarAngle = on ? Math.PI : ORBIT.maxPolar; controls.minDistance = on ? 1 : ORBIT.minDist;
    levelUpdate();
    if (on) levelSeat();
    else { const h = planeXZ(selected), y = planeY(selected); tween = null;
      camera.position.copy(camOff(h, 5.5, -4, y + 3.5)); controls.target.set(h.x, y, h.z); }
  }
  $("camLevel").onclick = () => setLevel(!levelOn);
  $("camLevel3d").onclick = () => lv3Open($("lv3dPanel").hidden);
  [["lv3dH", "h"], ["lv3dV", "v"], ["lv3dOn", "on"], ["lv3dMap", "map"], ["lv3dLab", "lab"]].forEach(([id, k]) => {
    if (k !== "on") $(id).value = LV3[k];
    $(id).onchange = e => { LV3[k] = e.target.value; lv3Save(); discShow(); mapFade(); labelSize(); };
  });
  const leaveLevel = f => () => { if (levelOn) setLevel(false); f(); };
  $("camAll").onclick = leaveLevel(() => {
    const ns = state.scen.north % 180 === 0, wScr = ns ? MAP_W : MAP_H, hScr = ns ? MAP_H : MAP_W;   // largeur / hauteur de la carte à l'écran
    const d = Math.max(wScr / Math.max(camera.aspect, 0.6), hScr) * 1.4; goTo(camOff({ x: 0, z: 0 }, d * 0.6, 0, d), new THREE.Vector3(0, 0, 0));
  });
  $("cam3d").onclick = leaveLevel(() => goTo(...view3d()));
  $("camTop").onclick = leaveLevel(() => { const c = groupCenter(); goTo(camOff(c, 0.01, 0, 90), new THREE.Vector3(c.x, 0, c.z)); });
  $("camTrails").value = trailMode;
  $("camTrails").onchange = e => setTrailMode(e.target.value);
  $("camStems").value = stemMode;
  $("camStems").onchange = e => setStemMode(e.target.value);
  $("camModel").value = modelMode;
  $("camModel").onchange = e => { modelMode = e.target.value; try { localStorage.setItem("fwd-model", modelMode); } catch (err) {} refresh(); };
  $("camLabel").value = labelMode;
  $("camLabel").onchange = e => { labelMode = e.target.value; try { localStorage.setItem("fwd-label", labelMode); } catch (err) {} refresh(); };
  $("camFollow").onclick = () => {
    if (levelOn) return levelSeat();                              // vue « Level » : retour derrière l'avion
    const h = planeXZ(selected), y = planeY(selected);
    goTo(camOff(h, 5.5, -4, y + 3.5), new THREE.Vector3(h.x, y, h.z));
  };
  // Avion sélectionné : la vue glisse jusqu'à lui en gardant l'angle et la distance (point visé à mi-hauteur de sa tige)
  function centerOn(p) {
    if (levelOn) return;                                          // vue « Level » : le monde suit la sélection
    const h = planeXZ(p), t = new THREE.Vector3(h.x, planeY(p) / 2, h.z), d = t.clone().sub(controls.target);
    goTo(camera.position.clone().add(d), t);
  }
  { const [p, t] = view3d(); camera.position.copy(p); controls.target.copy(t); }

  // Flèches du clavier : déplacement de la vue (souris sur la carte, ou aucun champ actif) ; Maj = pas ×4
  let overMap = false;
  view.addEventListener("pointerenter", () => (overMap = true));
  view.addEventListener("pointerleave", () => (overMap = false));
  document.addEventListener("keydown", e => {
    const dirs = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }, d = dirs[e.key];
    if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
    const a = document.activeElement;
    if (a && a.closest && a.closest("input, textarea, select")) return;
    if (!overMap && a && a !== document.body && a !== renderer.domElement) return;
    if (levelOn) return;                                          // vue « Level » : pas de déplacement au clavier
    e.preventDefault();
    const fwd = controls.target.clone().sub(camera.position); fwd.y = 0;
    if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1); fwd.normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x), stepLen = (e.shiftKey ? 16 : 4) * Math.max(1, camera.position.distanceTo(controls.target) / 40);
    const mv = fwd.multiplyScalar(d[1] * stepLen).add(right.multiplyScalar(d[0] * stepLen));
    const nt = controls.target.clone().add(mv);
    nt.x = clamp(nt.x, -MAP_W / 2, MAP_W / 2); nt.z = clamp(nt.z, -MAP_H / 2, MAP_H / 2);
    const real = nt.sub(controls.target);
    tween = null; controls.target.add(real); camera.position.add(real);
  });
  function resize() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(view); resize();
  function loop() {
    if (tween) {
      tween.k = instant ? 1 : Math.min(1, tween.k + 0.05);
      const s = tween.k * tween.k * (3 - 2 * tween.k);
      camera.position.lerpVectors(tween.p0, tween.p1, s); controls.target.lerpVectors(tween.t0, tween.t1, s);
      if (tween.k >= 1) tween = null;
    }
    levelUpdate();                                                // vue « Level »
    fireTick(performance.now());                                  // avions en feu (04b)
    controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop);
  }
  showTab(currentTab);
  refresh(); loop();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { buildCompass(); refresh(); });
  window.__twd = { state, hexName, parseHex, hexDist, rangeHex, parseLine, lineOf, bandOf, ADC_LIB, COUNTERS, simulate, logText, endLineOf, parseCarry, cleanGame, shotOf, fire, deflection, oddsOf, inHArc, endChecks, mpOf, ordersData, importOrders, resolveDeclared, initOf, orderOf, tailCheck, formationCheck, blindTo, isUnsighted, relBearing, defOf, defFire, sugFor, sugPlan, declReview, rollAllChecks, repText, defGunOn, arcSlices, critCount, baseLH, hitsAt, hitChance, doCheck };
