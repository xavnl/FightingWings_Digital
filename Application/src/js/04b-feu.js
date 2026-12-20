  // ================= Avions en feu (demande de l'utilisateur, 20/12/2026) =================
  // Flammes et fumée tant qu'un feu est dans p.crits (11.3) : feu mineur = petites flammes, fumée grise ; feu majeur ou de
  //  carburant = grandes flammes, longue fumée noire. Tout est déduit de p.crits, rien de plus à sauvegarder.
  const FIRE_KIND = {
    "Minor fire": { n: 6, len: 0.9, size: 0.45, sn: 7, slen: 2.0, ssize: 0.4, sop: 0.4, scol: 0x6f7377 },
    "Major fire": { n: 10, len: 1.7, size: 0.75, sn: 14, slen: 4.2, ssize: 0.75, sop: 0.6, scol: 0x1d1f22 }
  };
  FIRE_KIND["Fuel fire"] = Object.assign({}, FIRE_KIND["Major fire"], { n: 13, len: 2.3, size: 0.95 });
  //  Feu seulement écrit dans la ligne de position (« Minor engine fire » entre crochets, partie jouée sur papier) : dessiné aussi,
  //  mais ses effets de jeu ne sont pas appliqués (comme tout critique écrit, p.critW)
  function firesOf(p) {
    if (p.status) return [];
    const F = [...new Set(p.crits || [])].filter(c => FIRE_KIND[critBase(c)]); if (F.length) return F;
    const t = String(p.mcarry || ""); if (/\bfires?\s+(is\s+|goes\s+)?out\b|\bno\s+fire\b/i.test(t)) return [];
    const m = /\b(minor|major|fuel)(?:\s+[a-z-]+){0,2}\s+fire\b|\bon\s+fire\b/i.exec(t); if (!m) return [];
    return [/fuel/i.test(m[0]) ? "Fuel fire" : /major/i.test(m[0]) ? "Major fire" : "Minor fire"];
  }
  function puffTexture(stops) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64;
    const ctx = cv.getContext("2d"), g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    stops.forEach(([k, c]) => g.addColorStop(k, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  }
  const flameTex = puffTexture([[0, "rgba(255,246,190,1)"], [0.3, "rgba(255,190,50,0.95)"], [0.6, "rgba(240,90,15,0.7)"], [1, "rgba(200,30,0,0)"]]);
  const smokeTex = puffTexture([[0, "rgba(255,255,255,0.95)"], [0.5, "rgba(255,255,255,0.55)"], [1, "rgba(255,255,255,0)"]]);
  // Départ du feu sur la maquette : nez (monomoteur), aile du moteur touché (multimoteur), milieu du fuselage (carburant)
  function fireSpot(p, c) {
    const { ow, oh, ol } = p.obj.size, m = / \(E(\d)\)$/.exec(c), n = engCount(p), y = oh * 0.35;
    if (critBase(c) === "Fuel fire") return [0, y, 0];
    if (!m || n < 2) return [0, y, -ol * 0.36];
    return [(2 * (m[1] - 1) / (n - 1) - 1) * ow * (n === 2 ? 0.16 : 0.27), y, -ol * 0.2];
  }
  function updateFire(p) {                         // appelé par updatePlane : refait seulement si les feux ont changé
    const F = firesOf(p), sig = F.join("|"), o = p.obj;
    if (o.fireSig === sig) return;
    o.fireSig = sig;
    if (o.fire) { o.fire.children.forEach(s => s.material.dispose()); o.body.remove(o.fire); o.fire = null; }
    if (!F.length) return;
    o.fire = new THREE.Group(); o.body.add(o.fire);
    F.forEach(c => {
      const K = FIRE_KIND[critBase(c)], at = fireSpot(p, c);
      const add = (smoke, i, n) => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smoke ? smokeTex : flameTex, color: smoke ? K.scol : 0xffffff, transparent: true, depthWrite: false, depthTest: smoke }));   // flammes visibles même à travers la Minibox
        s.renderOrder = smoke ? 3 : 4; s.userData = { K, at, smoke, k: i / n, r: i * 2.4 }; o.fire.add(s);
      };
      for (let i = 0; i < K.sn; i++) add(true, i, K.sn);
      for (let i = 0; i < K.n; i++) add(false, i, K.n);
    });
    fireTick(performance.now());
  }
  // À chaque image (06, loop) : les bouffées partent vers la queue ; image fixe si l'ordinateur demande moins d'animations
  function fireTick(now) {
    const t = instant ? 0 : now / 1000;
    state.planes.forEach(p => {
      const G = p.obj && p.obj.fire; if (!G || !p.obj.root.visible) return;
      G.children.forEach(s => {
        const { K, at, smoke, k, r } = s.userData, u = (k + t * (smoke ? 0.3 : 0.9)) % 1, w = Math.sin(r * 7 + t * 5) * 0.06;
        if (smoke) {
          s.position.set(at[0] + w * (1 + 3 * u), at[1] + 0.12 + 0.3 * u, at[2] + K.len * 0.45 + u * K.slen);
          s.scale.setScalar(K.ssize * (0.6 + 1.5 * u)); s.material.opacity = K.sop * Math.min(1, u * 6) * (1 - u);
        } else {
          s.position.set(at[0] + w, at[1] + 0.05 + 0.08 * Math.sin(r + t * 9), at[2] + u * K.len);
          s.scale.setScalar(K.size * (1 - 0.65 * u) * (0.85 + 0.15 * Math.sin(r * 3 + t * 14))); s.material.opacity = 0.95 * (1 - u * u);
        }
      });
    });
  }
