  // ================= Avions et partie =================
  const SIDES = { blue: { name: "Blue", color: "#2d5fae" }, red: { name: "Red", color: "#b8402e" } };
  // Attitude (FW 6.0) : angle du nez, -3 = vertical dive … 0 = level … +3 = vertical climb ; vol inversé = bank IR, IV ou IL.
  //  Codes FW (PDF PBEM) : LVL, SHC, STC, VC, SHD, STD, VD ; inversé : INV, ISHC, ISTC, IVC, ISHD, ISTD, IVD ; VTC / VTD lus aussi
  const PITCHES = { "-3": "VD", "-2": "STD", "-1": "SHD", "0": "LVL", "1": "SHC", "2": "STC", "3": "VC" };
  const PITCH_LONG = { "-3": "Vertical Dive", "-2": "Steep Dive", "-1": "Shallow Dive", "0": "Level", "1": "Shallow Climb", "2": "Steep Climb", "3": "Vertical Climb" };
  // Bank (FW 5.1) : six angles en cercle LV → RB → IR → IV → IL → LB → LV ; stockés 0, 1, 2, 3, -2, -1 (gauche négatif)
  const BANKS = { "-3": "IV", "-2": "IL", "-1": "LB", "0": "LV", "1": "RB", "2": "IR", "3": "IV" };
  const BANK_LONG = { "-2": "Inverted Left Bank", "-1": "Upright Left Bank", "0": "Upright Level", "1": "Upright Right Bank", "2": "Inverted Right Bank", "3": "Inverted Level" };
  const norm6 = b => { const x = ((Math.round(+b || 0) % 6) + 6) % 6; return x > 3 ? x - 6 : x; };
  const isInv = b => Math.abs(norm6(b)) >= 2;
  const parseBank = t => ({ LV: 0, LB: -1, RB: 1, L: -1, R: 1, IR: 2, IV: 3, IL: -2 })[String(t).trim().toUpperCase()];
  const pitchName = (pt, bank) => isInv(bank) ? (+pt === 0 ? "INV" : "I" + PITCHES[pt]) : PITCHES[pt];
  //  écritures acceptées : LVL ; SHC, CL, NC ; STC, SC ; VTC, VC ; SHD, DV, ND ; STD, SD ; VTD, VD ; inversé : INV, ISHD… ou (SHD)…
  const PITCH_ALIASES = { LVL: 0, LEVEL: 0, CL: 1, NC: 1, SHC: 1, CLIMB: 1, STC: 2, SC: 2, VC: 3, VTC: 3, DV: -1, ND: -1, SHD: -1, DIVE: -1, STD: -2, SD: -2, VD: -3, VTD: -3 };
  const INV_PITCH = { INV: 0, ISHC: 1, ISTC: 2, IVC: 3, IVTC: 3, ISHD: -1, ISTD: -2, IVD: -3, IVTD: -3 };
  const parsePitch = t => { const v = PITCH_ALIASES[String(t).trim().toUpperCase()]; return v === undefined ? null : v; };
  // Charge (FW 12) : "" normal, "loaded", "overloaded" (Flight Tables : vitesses maxi −0.5 / −1, mini +0.5 / +1…)
  const LOADS = ["", "loaded", "overloaded"];
  const PQ = ["Recruit", "Green", "Regular", "Veteran"];

  // Dossier de la page : une partie par dossier
  const PAGE_DIR = location.protocol === "file:" ? decodeURIComponent(location.pathname).replace(/\/[^\/]*$/, "")
    : location.origin + location.pathname.replace(/\/[^\/]*$/, "");
  const GAME_KEY = "fwd-game-v1:" + PAGE_DIR;

  // Partie de départ (sans partie gardée ni window.TWD_START, 12/12/2026 : la page construite ne contient plus de scénario) :
  // deux avions au milieu de la carte Blue ; le joueur choisit son scénario dans l'onglet Scenario (lecture de PDF) ou le
  // monte à la main (onglet Aircraft).
  const DEFAULT = {
    turn: 1,
    scen: { name: "", board: "blue", north: 90, base: 0, len: 30 },
    sel: "p1",
    planes: [
      { id: "p1", name: "F4U-1D #1", adc: "f4u-1d", side: "blue", c: 19, r: 27, head: 0, alt: 10000, speed: 6.0 },
      { id: "p2", name: "A6M3 #1", adc: "a6m3", side: "red", c: 25, r: 24, head: 6, alt: 10000, speed: 5.0 }
    ]
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  // Corrige une partie lue (fichier, navigateur ou scénario) : valeurs manquantes, avions hors carte
  // fiches ADC lues dans le navigateur (onglet ADC, 11/12/2026) : gardées dans la partie, jamais rebakées dans la page ;
  // validation minimale (il faut au moins un id et un nom — le reste vient du lecteur, déjà vérifié sur 6 fiches).
  function cleanAdcLib(lib) {
    if (!Array.isArray(lib)) return [];
    const out = [], ids = new Set();
    lib.forEach(a => {
      if (!a || typeof a !== "object" || !a.id || !a.name || ids.has(a.id)) return;
      ids.add(a.id);
      out.push(Object.assign({}, a, { pdf: true }));
    });
    return out;
  }
  // ---- munitions et impacts écrits entre crochets (« [loaded LG 1/5x5, W1 1/9 1H/0C] », 12/12/2026) ----
  //  « arme tirés/total » (total de la fiche, « 5x5 » = chargeurs ; W1 = W1-L) et « nH/mC » = hits / critiques reçus : comptés par
  //  la page (p.ammo, p.hits, p.critW) et retirés du texte ; lineOf les réécrit d'après le compte de la page, donc toujours à jour.
  //  Une arme ou un total qui n'est pas sur la fiche (« RR 1/2 », « HT 1/3 ») n'est pas touché.
  function readNotes(a, text) {
    const used = {}; let hits = null, crits = 0, n = 0;
    let rest = String(text || "").replace(/(^|[\s,;])([A-Z]{1,2}\d?(?:-[LR])?)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?:\s*x\s*(\d+))?(?![\w\/.])/gi, (x, pre, id, u, t, m) => {
      const ID = id.toUpperCase(), G = ((a && a.guns) || []).filter(g => g.id === ID || g.id.split("-")[0] === ID), g = G.length === 1 ? G[0] : null;
      const tot = m ? +t * +m : +t;
      if (!g || (tot !== g.ammo && tot !== g.ammoAlt) || +u > tot) return x;
      used[g.id] = +u; n++; return pre;
    });
    if (a) rest = rest.replace(/(^|[\s,;])(\d+)\s*H(?:ITS?)?\s*\/\s*(\d+)\s*C(?:RITS?)?(?![\w\/])/gi, (x, pre, h, c) => { hits = +h; crits = +c; n++; return pre; });
    return { used, hits, crits, n, rest: n ? rest.replace(/[\s,;]+/g, " ").trim() : String(text || "") };
  }
  //  exact = ligne corrigée à la main dans l'onglet Aircraft : le nombre écrit remplace celui de la page ; sinon (texte collé, qui
  //  peut dater d'avant un tir) les munitions ne remontent pas et les hits ne baissent pas. Une note absente ne change rien.
  function absorbNotes(q, a, exact, turn) {
    const N = readNotes(a, q.mcarry); if (!N.n) return q;
    q.mcarry = N.rest; q.ammo = Object.assign({}, q.ammo);
    Object.keys(N.used).forEach(id => {
      const g = a.guns.find(x => x.id === id), left = Math.max(0, g.ammo - N.used[id]), now = q.ammo[id] === undefined ? g.ammo : q.ammo[id];
      q.ammo[id] = exact ? left : Math.min(now, left);
    });
    if (N.hits !== null) {
      const h = exact ? N.hits : Math.max(q.hits || 0, N.hits), dif = h - (q.hits || 0), c = exact ? N.crits : Math.max(q.critW || 0, N.crits);
      if (dif) q.hitsLog = (q.hitsLog || []).concat({ turn, n: dif, by: "note" });
      q.hits = h; q.critW = c > (q.crits || []).length ? c : 0;        // critiques écrits dont la page ne connaît pas l'effet
    }
    return q;
  }
  const critNum = p => Math.max((p.crits || []).length, p.critW || 0);
  function notesText(p) {
    const a = adcOf(p), G = (a && a.guns) || [], out = [];
    G.forEach(g => {
      const left = p.ammo && p.ammo[g.id] !== undefined ? p.ammo[g.id] : g.ammo; if (!(left < g.ammo)) return;
      const s = g.id.split("-")[0], u = Math.round((g.ammo - left) * 10) / 10;
      out.push((G.filter(x => x.id.split("-")[0] === s).length === 1 ? s : g.id) + " " + u + "/" + (g.mags ? g.mags[0] + "x" + g.mags[1] : g.ammo));
    });
    if (p.hits || critNum(p)) out.push((p.hits || 0) + "H/" + critNum(p) + "C");
    return out.join(", ");
  }
  function cleanGame(g) {
    if (!g || !Array.isArray(g.planes) || !g.planes.length) return null;
    const adcLib = cleanAdcLib(g.adcLib);
    const adcLookup = id => ADC_BY_ID[id] || adcLib.find(a => a.id === id) || null;
    const s = g.scen || {};
    const out = { turn: Math.max(1, Math.round(+g.turn || 1)),
      scen: { name: String(s.name || ""), board: BOARDS[s.board] ? s.board : "blue", north: norm360(Math.round((s.north === undefined ? 90 : +s.north) / 30) * 30),
        base: Math.max(0, Math.round(+s.base || 0)), len: Math.max(0, Math.round(+s.len || 0)), notes: String(s.notes || ""),
        // formations de chaque camp (8.5) : "" (aucune), "basic", "advanced" ; portée de contrôle du leader (vide = 4 / 6)
        form: { blue: ["basic", "advanced"].includes((s.form || {}).blue) ? s.form.blue : "", red: ["basic", "advanced"].includes((s.form || {}).red) ? s.form.red : "" },
        // points de victoire du scénario : bonus par avion qui garde sa bombe (Jolly Rogers, règle spéciale 4)
        bombVP: s.bombVP && SIDES[s.bombVP.side] ? { side: s.bombVP.side, per: +s.bombVP.per || 1 } : null,
        // nuages (16.2, en ft), territoire sous le combat et modificateur propres à la table du sort des équipages (13.6)
        clouds: (Array.isArray(s.clouds) ? s.clouds : []).map(c => ({ b: Math.max(0, +(c || {}).b || 0), t: Math.max(0, +(c || {}).t || 0) })).filter(c => c.t > c.b),
        // année (0 : inconnue, éperonnage ch. 23), fusées éclairantes et projecteurs (32.3, 05rc)
        year: Math.max(0, Math.round(+s.year || 0)), ground: Math.max(0, Math.round(+s.ground || 0)), hills: (Array.isArray(s.hills) ? s.hills : []).filter(h => h && +h.a > 0), bal: (Array.isArray(s.bal) ? s.bal : []).filter(b => b && b.id), cv: (Array.isArray(s.cv) ? s.cv : []).filter(x => x && x.id && x.c >= 0 && x.n >= 2), tg: (Array.isArray(s.tg) ? s.tg : []).filter(t => t && t.id && +t.def > 0 && +t.cap > 0), pall: (Array.isArray(s.pall) ? s.pall : []).filter(h => h && h.c >= 0),   // relief et ballons (16.1, 16.4, 05rd)
        flares: Array.isArray(s.flares) ? s.flares.filter(f => f && +f.t) : [], sl: Array.isArray(s.sl) ? s.sl.filter(x => x && x.id) : [],
        night: ["full", "partial", "none"].includes(s.night) ? s.night : "", nv: s.nv && typeof s.nv === "object" ? { s: Math.round(+s.nv.s || 0), t: Math.round(+s.nv.t || 0) } : null,   // nuit (32.3, 05rb)
        terr: ["blue", "red", "neutral", "sea"].includes(s.terr) ? s.terr : "", fateMod: Math.round(+s.fateMod || 0),
        formRange: { blue: Math.max(0, Math.round(+((s.formRange || {}).blue) || 0)), red: Math.max(0, Math.round(+((s.formRange || {}).red) || 0)) } },
      sel: g.sel, planes: [] };
    g.planes.forEach((p, i) => {
      if (!p || typeof p !== "object") return;
      const q = { id: String(p.id || "p" + Date.now() + i), name: String(p.name || "Aircraft" + (i + 1)),
        adc: adcLookup(p.adc) ? p.adc : null, side: SIDES[p.side] ? p.side : "blue",
        c: clamp(Math.round(+p.c || 0), 0, COLS - 1), r: clamp(Math.round(+p.r || 0), 0, ROWS - 1), hex2: null,
        head: ((Math.round(+p.head || 0) % 12) + 12) % 12, alt: Math.max(0, Math.round((+p.alt || 0) / 100) * 100),
        speed: Math.max(0, Math.round((+p.speed || 0) * 2) / 2), half: !!p.half, acc: Math.round((+p.acc || 0) * 2) / 2,
        pitch: clamp(Math.round(+p.pitch || 0), -3, 3), bank: norm6(p.bank), mcarry: String(p.mcarry || ""), load: LOADS.includes(p.load) ? p.load : "",
        flaps: ["mvr", "land"].includes(p.flaps) ? p.flaps : "",   // volets déployés en fin de tour précédent (5.8.1, 16.3.1)
        gear: p.gear === "down" ? "down" : "",                      // train sorti en fin de tour précédent (16.3.1)
        brakes: clamp(Math.round(+p.brakes || 0), 0, 10), wingLoad: !!p.wingLoad, sfr: !!p.sfr,   // aérofreins ouverts (decel par tour, 4.2) ; charge sous les ailes (12.0)
        pq: PQ.includes(p.pq) ? p.pq : "Regular", ace: !!p.ace, hero: !!p.hero, gifted: !!p.gifted, crack: clamp(Math.round(+p.crack || 0), 0, 2),
        // qualité du co-pilote (13.2 : un niveau de moins que le pilote, pas < recrue) : défaut recalculé tant que rien n'a
        //  été choisi à la main ; utilisée dès que le co-pilote prend les commandes à la place du pilote (11.3, lot 23/25)
        pq2: PQ.includes(p.pq2) ? p.pq2 : PQ[Math.max(0, PQ.indexOf(PQ.includes(p.pq) ? p.pq : "Regular") - 1)],
        notes: String(p.notes || ""), var: !!p.var, arm: !!p.arm, tow: String(p.tow || ""), towU: String(p.towU || ""), towMax: Math.max(0, +p.towMax || 0), light: !!p.light,                   // var : valeurs entre parenthèses de la fiche (variante des notes)
        mv: p.mv && typeof p.mv === "object" && Array.isArray(p.mv.lines) ? p.mv : null,   // plan du tour (05d, 05e)
        logs: Array.isArray(p.logs) ? p.logs.filter(x => x && typeof x.text === "string") : [],   // tours passés au format PBEM (05l)
        trail: Array.isArray(p.trail) ? p.trail.filter(e => e && Array.isArray(e.pts)) : [],      // trajets des derniers tours
        moved: Math.round(+p.moved || 0), lastV: p.lastV === null || p.lastV === undefined || p.lastV === "" ? null : Math.max(0, Math.round(+p.lastV)), undo: typeof p.undo === "string" ? p.undo : null,
        lead: String(p.lead || ""), form: ["fixed", "flexible"].includes(p.form) ? p.form : "", noRadio: !!p.noRadio,   // formation menée (8.5), sans radio
        fixOut: Math.round(+p.fixOut || 0),                             // hors de la formation fixe jusqu'à ce tour inclus (limites dépassées, 8.5.1)                                     // leader de formation (8.5) : id d'un avion du même camp
        status: ["destroyed", "crashed", "broke off"].includes(p.status) ? p.status : "",   // hors jeu
        crits: Array.isArray(p.crits) ? p.crits.map(String) : [],        // coups critiques reçus (« Wing spar »… ; combat au lot 4)
        wia: !!p.wia, severe: !!p.severe, bnRoll: !!p.bnRoll,   // bnRoll : prise de commande d'un bombardier/navigateur déjà tentée (11.3)
        // combat FW (05p) : état de l'équipage ("", "WIA", "OUT", "KIA" par membre), critiques moteur / carburant déjà reçus,
        //  rechargement des armes défensives (fin au tour), armes défensives enrayées (tour de l'enrayage)
        // emports (12.0) : bombe portée (texte, "" = rien), tir défensif et largage déclarés (multijoueur)
        //  bombSoft : force « soft » totale des bombes (explosion, 11.3) ; rkt : roquettes { t: type (RKT, 05pz), n: nombre }
        bombSoft: Math.max(0, Math.round(+p.bombSoft || 0)), bg: p.bg && typeof p.bg === "object" ? p.bg : null, aim: Array.isArray(p.aim) ? p.aim : [], gs: p.gs && p.gs.t ? p.gs : null, gd: p.gd && p.gd.o ? p.gd : null,   // attaques au sol (05rg)
        rkt: p.rkt && typeof p.rkt === "object" && p.rkt.t ? { t: String(p.rkt.t), n: clamp(Math.round(+p.rkt.n || 0), 0, 48) } : null,
        boom: Math.round(+p.boom || 0), wreck: !!p.wreck,               // tour de son explosion ; épave entière (risque de collision, 3.3)
        bomb: String(p.bomb || ""), defDecl: p.defDecl && typeof p.defDecl === "object" ? p.defDecl : null, jettDecl: Math.round(+p.jettDecl || 0),
        crew: Array.isArray(p.crew) ? p.crew.map(String) : [], engHits: Math.round(+p.engHits || 0),
        // moteurs (11.3) : arrêt, hélice en drapeau, coups reçus par moteur ; réglages à part (multimoteur) ; feux commencés ce tour
        eng: p.eng && typeof p.eng === "object" ? p.eng : {}, eth: p.eth && typeof p.eth === "object" ? p.eth : {}, fireNew: p.fireNew && typeof p.fireNew === "object" ? p.fireNew : {}, fuelHits: Math.round(+p.fuelHits || 0),
        reload: p.reload && typeof p.reload === "object" ? p.reload : {}, jamDef: p.jamDef && typeof p.jamDef === "object" ? p.jamDef : {},
        hhSide: p.hhSide && typeof p.hhSide === "object" ? p.hhSide : {},   // arme à main (G3M FG) : côté de tir { side, ready } (05p)
        // combat (05p) : hits reçus, munitions restantes par groupe, groupes hors d'usage, tour où l'avion a été abattu
        hits: Math.max(0, Math.round(+p.hits || 0)), hitsLog: Array.isArray(p.hitsLog) ? p.hitsLog : [],
        ammo: p.ammo && typeof p.ammo === "object" ? p.ammo : {}, gunsOut: Array.isArray(p.gunsOut) ? p.gunsOut.map(String) : [],
        critW: Math.max(0, Math.round(+p.critW || 0)),                   // critiques écrits « nH/mC » dans une ligne collée (absorbNotes)
        // pilote blessé deux fois : dernier tour où il tient (dis) ; évanouis : dernier tour (glocC), sans oxygène (o2out, depuis o2turn)
        dis: p.dis && typeof p.dis === "object" ? p.dis : {}, glocC: p.glocC && typeof p.glocC === "object" ? p.glocC : {},
        o2turn: Math.round(+p.o2turn || 0), o2out: Array.isArray(p.o2out) ? p.o2out.map(Number) : [], killedStep: p.killedStep === "def" ? "def" : "",
        // avion perdu (tour, cause), sauts en parachute, pilote d'origine (PV), sans entraînement aux instruments, tours caché, cockpit brûlé (05ra)
        downT: Math.round(+p.downT || 0), downWhy: String(p.downWhy || ""), bail: p.bail && typeof p.bail === "object" ? p.bail : null, bailDecl: p.bailDecl && typeof p.bailDecl === "object" ? p.bailDecl : null,
        pilot0: p.pilot0 && typeof p.pilot0 === "object" ? p.pilot0 : null, noInst: !!p.noInst, nt: ["shroud", "N"].includes(p.nt) ? p.nt : "", lit: !!p.lit, bst: p.bst && typeof p.bst === "object" ? p.bst : null, chuteOk: Math.sign(+p.chuteOk || 0), hid: Math.round(+p.hid || 0), pitHits: Math.round(+p.pitHits || 0),
        // surprise (14.6), rupture du combat (8.4), éperonnage (23), fusées portées et capteurs de nuit (32.3, 32.4) : 05rc
        // réservoirs largables, soute, fusée à retard, coupe-câbles, pris dans des câbles, carburant du Me 163 (05rd)
        tanks: p.tanks && +p.tanks.n > 0 ? { n: Math.round(+p.tanks.n), st: Math.round(+p.tanks.st || 0), pm: Math.round(+p.tanks.pm || 0) } : null, jettWhat: ["tanks", "stores"].includes(p.jettWhat) ? p.jettWhat : "",
        bay: ["doors", "snap"].includes(p.bay) ? p.bay : "", bayS: p.bayS === "open" ? "open" : "", bayT: Math.round(+p.bayT || 0), fuse: [2, 3].includes(+p.fuse) ? +p.fuse : 0, cutter: ["ext", "built"].includes(p.cutter) ? p.cutter : "", cable: Math.round(+p.cable || 0), rk: p.rk && typeof p.rk === "object" ? p.rk : null,
        surp: p.surp && typeof p.surp === "object" ? { k: p.surp.k === "night" ? "night" : "day", t: Math.round(+p.surp.t || 0) } : null, brk: p.brk && typeof p.brk === "object" ? p.brk : null, ram: p.ram && typeof p.ram === "object" ? p.ram : null,
        gnd: p.gnd && typeof p.gnd === "object" ? p.gnd : null, live: p.live && typeof p.live === "object" ? p.live : {},   // au sol (16.3), temps laissé aux blessés (11.3) : 05re
        kami: ["vol", "self", "no"].includes(p.kami) ? p.kami : "", flr: Math.max(0, Math.round(+p.flr || 0)), flrT: Math.round(+p.flrT || 0), eluT: Math.round(+p.eluT || 0), nf: p.nf && typeof p.nf === "object" ? p.nf : null,
        killedTurn: Math.round(+p.killedTurn || 0), mvT: p.mvT && typeof p.mvT === "object" ? p.mvT : null,
        owner: String(p.owner || ""), decl: p.decl && typeof p.decl === "object" ? p.decl : null };   // multijoueur : joueur, tir déclaré (05h)
      q.ctr = p.ctr === "" ? "" : (CTR_BY_ID[p.ctr] ? p.ctr : counterFor(adcLookup(q.adc)) || "");
      absorbNotes(q, adcLookup(q.adc), false, out.turn - 1);           // parties d'avant le 12/12/2026 : notes restées en texte
      const h2 = p.hex2 && { c: Math.round(+p.hex2.c), r: Math.round(+p.hex2.r) };
      if (h2 && h2.c >= 0 && h2.c < COLS && h2.r >= 0 && h2.r < ROWS && hexDist(q, h2) === 1) q.hex2 = h2;
      out.planes.push(q);
    });
    out.dice = Array.isArray(g.dice) ? g.dice.filter(x => x && Array.isArray(x.v)) : [];
    out.init = g.init && typeof g.init === "object" && g.init.rolls ? g.init : null;   // jets d'initiative du tour (05g)
    out.boost = g.boost && typeof g.boost === "object" ? g.boost : {};                 // +2 d'initiative après une victoire (8.7)
    out.nextTails = g.nextTails && typeof g.nextTails === "object" && g.nextTails.tails ? g.nextTails : null;   // tailing déclaré en fin de mouvement (8.1.1, 05g)
    out.shots = Array.isArray(g.shots) ? g.shots.filter(s => s && s.text) : [];       // tirs (05p)
    out.checks = Array.isArray(g.checks) ? g.checks.filter(s => s && s.text) : [];    // feux, collisions de fin de tour
    out.dz = Array.isArray(g.dz) ? g.dz.filter(x => x && x.a && x.b) : [];            // zones de danger du head-on (10.3, 05p)
    ["gb", "bz", "fo"].forEach(k => { out[k] = Array.isArray(g[k]) ? g[k].filter(x => x && x.id) : []; });   // bombes, souffles, DCA lourde (05rg)
    out.aab = Array.isArray(g.aab) ? g.aab.filter(x => x && x.id) : [];                // bombes air-air en l'air (20.7, 05rd)
    out.det = Array.isArray(g.det) ? g.det.filter(x => x && x.by && x.tg) : [];        // détections radar (32.4, 05rc)
    out.lineDraw = g.lineDraw && typeof g.lineDraw === "object" ? g.lineDraw : {};       // « If on a line, only one is blind » (10.5, 05pz)
    out.mp = g.mp && typeof g.mp === "object" ? g.mp : null;                         // multijoueur (05h-mp.js)
    out.phase = ["I", "M", "C"].includes(g.phase) ? g.phase : "I";                    // phase du bandeau solo (05s-tour.js)
    out.seq = Math.round(+g.seq || 0);                                                // ordre d'arrivée des mouvements (7.1.5)
    out.adcLib = adcLib;
    return out.planes.length ? out : null;
  }
  let state = null;
  try { state = cleanGame(JSON.parse(localStorage.getItem(GAME_KEY))); } catch (e) { state = null; }
  // partie de départ : celle d'un dossier de partage (window.TWD_START, tools/share.py), sinon le premier scénario
  if (!state) state = cleanGame(clone(window.TWD_START || DEFAULT));
  setBoard(state.scen.board);
  let selected = state.planes.find(p => p.id === state.sel) || state.planes[0];
  const gameData = () => ({ v: 1, turn: state.turn, phase: state.phase, scen: state.scen, sel: selected.id, dice: state.dice || [], init: state.init || null, boost: state.boost || {}, nextTails: state.nextTails || null, shots: state.shots || [], checks: state.checks || [], dz: state.dz || [], det: state.det || [], aab: state.aab || [], gb: state.gb || [], bz: state.bz || [], fo: state.fo || [], lineDraw: state.lineDraw || {}, seq: state.seq || 0, mp: state.mp || null, adcLib: state.adcLib || [],
    planes: state.planes.map(p => { const q = Object.assign({}, p); delete q.obj; return q; }) });
  function save() { try { localStorage.setItem(GAME_KEY, JSON.stringify(gameData())); } catch (e) {} }

  // ---- position des pions ----
  const hexesOf = p => p.hex2 ? [{ c: p.c, r: p.r }, p.hex2] : [{ c: p.c, r: p.r }];
  // Portée horizontale (7.2.1) : nombre d'hex ; un pion sur un côté d'hex compte dans l'hex le plus proche de l'autre pion
  function rangeHex(p, q) {
    let best = Infinity;
    hexesOf(p).forEach(a => hexesOf(q).forEach(b => { best = Math.min(best, hexDist(a, b)); }));
    return best;
  }
  const screenHead = p => norm360(state.scen.north + 30 * p.head);      // angle écran du cap de l'avion
  // Pion sur un côté d'hex : seulement s'il est parallèle au côté (2.7), donc cap perpendiculaire à la direction hex → hex voisin
  function sideHeadingOk(p) {
    if (!p.hex2) return true;
    const d = norm360(screenHead(p) - dirBetween(p, p.hex2));
    return d === 90 || d === 270;
  }
  // côté d'hex écrit dans l'ordre des numéros (« 3631/3632 »), quel que soit l'hex gardé en premier
  const posName = p => !p.hex2 ? hexName(p.c, p.r) : [hexName(p.c, p.r), hexName(p.hex2.c, p.hex2.r)].sort().join("/");

  // ---- ligne de position, format PBEM Tiger Wings (« PBEM move and firing formats ») et exemple de jeu (10.0) ----
  //  « Ar196A-3 #1, 4424/4425, N, 0.6, 3.0, LB, -3.5, LVL, [1TTL] » :
  //  Avion, Hex, Cap, Altitude (milliers.centaines), Vitesse (« + » = demi-FP reporté, 4.2.1), Bank, Accel/Decel carry, Pitch,
  //  [manœuvres reportées]. Lu aussi : « Ki.51 = 2924, E, 3.3, 3.5 (+0.5 FP), LV, +0.0, LVL » (exemple 10.0) et la ligne
  //  d'un tableau de scénario sans virgules « 3237 NW 9.8 4.5 LB SHD ».
  const callsign = p => p.name.trim().replace(/\s+/g, " ") || "Unnamed";
  const sameName = (a, b) => a.trim().replace(/\s+/g, " ").toLowerCase() === b.trim().replace(/\s+/g, " ").toLowerCase();
  const signed = v => (v < 0 ? "-" : "+") + fmt1(Math.abs(v));
  const speedText = p => fmt1(p.speed) + (p.half ? "+" : "");
  const lineOf = p => callsign(p) + " = " + posName(p) + ", " + HEADINGS[p.head] + ", " + altName(p.alt) + ", " + speedText(p) + ", " +
    BANKS[p.bank] + ", " + signed(p.acc) + ", " + pitchName(p.pitch, p.bank) + ", [" + ([p.load, p.mcarry, notesText(p)].filter(Boolean).join(" ") || " ") + "]";
  // même avion malgré une autre écriture du nom (« I-16 Type 5 #01 » = « I-16 #1 ») : même numéro, début du nom commun
  function sameAircraft(name, p) {
    if (sameName(p.name, name)) return true;
    //  numéro avec ou sans « # » (« Hurricane-4 », « Hurricane 5 », « Zero#1 », « # 3 ») ; surnom ou constructeur de la fiche
    //  (« Zero #1 » = « A6M2 #1 », « Mitsubishi A6M2 # 3 », « Nell #1 » = « G3M2 #1 »)
    const NUM = /(?:#\s*|[-\s])0*(\d{1,2})\s*$/;
    const nn = t => String(t).toLowerCase().replace(/#.*$/, "").replace(NUM, "").replace(/[^a-z0-9]/g, ""), num = t => (/#\s*0*(\d+)/.exec(t) || NUM.exec(t) || [])[1];
    const a = nn(name), b = nn(callsign(p));
    if (!num(name) || num(name) !== num(callsign(p)) || !a || !b) return false;
    if (a.startsWith(b) || b.startsWith(a)) return true;
    const card = adcOf(p); if (!card) return false;
    const nick = (/["“]([^"”]+)["”]/.exec(card.name) || [])[1];
    return (!!nick && a === nn(nick)) || nn(card.name).startsWith(a);
  }
  const HEX_RE = /^(.*?)\s*[=,:]?\s*(\d{4}(?:\s*[\/|]\s*\d{4})?)(?:(?:[a-z]{1,4})?\s*[,\s]\s*|(?=[NESW]{1,3}\b))(NNE|NNW|SSE|SSW|NE|NW|SE|SW|N|E|S|W)(?![A-Za-z])\s*(.*)$/i;
  const CARRY_TOK = /^(\d+(N?(EZ|TT|HT|BT|ET)[LR]|S?R[LR]|SS[LR]|SK[LR]|ST[LR])\*?|SPIN\d+[LR]|IDLE|TSC|(NG|DD|COMP|GLOC|TS)\d+)$/i;   // reports écrits sans crochets (« CL, 3SSR »)
  //  Écritures des joueurs acceptées aussi (tour 1 de Vicious Bees, 12/12/2026) : « (0.0, 0) » / « (-1.0, 1TTL) » = report d'accel
  //  puis de virage ; « (IF) », « (OOF) » (dans / hors formation) et « (Reg) », « (Grn) », « (Vet Ace) » ignorés ; « <<<…>>> »
  //  (annonce de tir) et « / Bob K (Green) » en fin de ligne retirés ; « [Nav FG to left side, 10-11] » = côté de l'arme à main ;
  //  « 3444NW » sans espace ; « (ISHD) ».
  const PILOT_WORDS = /^(?:all\b.*|(?:recruit|rec|green|grn|regular|reg|veteran|vet|ace|hero)(?:[\s,\/]+(?:ace|hero))*)$/i;
  const FORM_WORDS = /^(?:in formation|out of formation|if|oof|in form\.?)$/i;
  function parseLine(line) {
    let s = line.replace(/<<<.*?(?:>>>|$)/g, " ").replace(/\s\/\s*[A-Za-z][^\/]*$/, "").trim().replace(/(^|[^\d])(\d{1,2}),(\d)(?!\d)/g, "$1$2.$3");   // virgule décimale (« 9,4 »), pas « #1,4424 »
    s = s.replace(/\s*\(\s*\+?\s*0?\.5\s*(?:FP)?\s*\)/i, "+");          // « 3.5 (+0.5 FP) » = « 3.5+ »
    s = s.replace(/\((I(?:SHC|SHD|STC|STD|VTC|VTD|VC|VD)|INV)\)/gi, "$1");
    s = s.replace(/\((SHC|SHD|STC|STD|VTC|VTD|VC|VD)\)/gi, "I$1");             // attitude inversée écrite « (SHD) » (FW 6.0) = « ISHD »
    const m = HEX_RE.exec(s);
    if (!m) return { err: "unreadable line, expected: Aircraft, Hex, Heading, Altitude, Speed, Bank, Carry, Pitch, [Maneuvers]" };
    // « D3A2 #1 (Tapper) » : le nom entre parenthèses est le joueur (lignes PBEM de l'utilisateur)
    const own = (m[1].match(/\(([^)]*)\)/g) || []).map(x => x.slice(1, -1).trim()).find(x => x && !PILOT_WORDS.test(x) && !FORM_WORDS.test(x));
    const id = m[1].replace(/\s*\([^)]*\)/g, "").replace(/[\s=,:]+$/, "").trim();
    const hx = m[2].replace(/\s+/g, "").split(/[\/|]/), a = parseHex(hx[0]);
    if (a.err) return { id, err: a.err };
    let b = null;
    if (hx[1]) { b = parseHex(hx[1]); if (b.err) return { id, err: "second hex: " + b.err }; if (hexDist(a, b) !== 1) return { id, err: "a hex side needs two adjacent hexes" }; }
    const head = HEADINGS.indexOf(m[3].toUpperCase());
    // reports et notes : entre crochets ou parenthèses (« [1TTL] », « (1MG) (SSR 3/3) »), ou jetons de report sans crochets
    const mcs = []; let accP, hand = "";
    const rest = m[4].replace(/\[([^\]]*)\]|\(([^)]*)\)/g, (x, b1, b2) => {
      const t = (b1 !== undefined ? b1 : b2).trim(); let q;
      if (!t || FORM_WORDS.test(t) || (b2 !== undefined && PILOT_WORDS.test(t))) return " ";
      if ((q = /^(?:.*\bFG\b.*\b)?(left|right)(?:\s+side)?\b[\s,\d-]*$/i.exec(t))) { hand = q[1][0].toUpperCase(); return " "; }
      if (b2 !== undefined && (q = /^([+-]?\d*\.?\d+)(?:[\s,]+(.*))?$/.exec(t))) { accP = q[1]; if (q[2] && !/^[0.\s-]*$/.test(q[2])) mcs.push(q[2].trim()); return " "; }
      mcs.push(t); return " ";
    });
    // report de virage / roulis écrit « BT L1/2 » (rythme, côté, fait/total ; Training Game de l'utilisateur, 12/12/2026) au
    //  lieu de la forme courte « 1BTL » : ramené à la forme courte avant la lecture jeton par jeton (comme SS/SK/ST, parseCarry).
    //  Roulis en cours écrit « RR 1/2 » / « RL1/2 » (générique « R » + côté collés, pas de rythme à part : Training Game,
    //  12/12/2026) : même principe, ramené à « 1RR » / « 1RL » (CARRY_TOK, S?R[LR]).
    const rest2b = rest
      .replace(/\b(N?(?:EZ|TT|HT|BT|ET)|S[SKT])\s+([LR])\s*(\d+)\s*\/\s*\d+\b/gi, "$3$1$2")
      .replace(/\b(S)?R([LR])\s*(\d+)\s*\/\s*\d+\b/gi, "$3$1R$2");
    const toks = rest2b.split(/[\s,]+/).filter(Boolean);
    const d = { c: a.c, r: a.r, hex2: b ? { c: b.c, r: b.r } : null, head };
    if (own) d.owner = own;
    if (hand) d.hand = hand;
    const nums = [];
    let invPitch = false;
    for (const t of toks) {
      const T = t.toUpperCase();
      if (CARRY_TOK.test(t)) { mcs.push(t); continue; }
      if (T in { LV: 1, LB: 1, RB: 1, IR: 1, IV: 1, IL: 1 } && d.bank === undefined) { d.bank = parseBank(T); continue; }
      if (PITCH_ALIASES[T] !== undefined && d.pitch === undefined) { d.pitch = PITCH_ALIASES[T]; continue; }
      if (INV_PITCH[T] !== undefined && d.pitch === undefined) { d.pitch = INV_PITCH[T]; invPitch = true; continue; }
      if (/^[+-]?\d*\.?\d+\+?$/.test(t)) { nums.push(t); continue; }
      return { id, err: "unknown value « " + t + " »" };
    }
    if (nums.length < 2) return { id, err: "altitude and speed are needed (e.g. 9.4, 4.0)" };
    // nombres dans l'ordre : altitude, vitesse, report d'accel / decel ; un nombre signé est toujours le report
    const sgn = nums.findIndex(t => /^[+-]/.test(t)), plain = nums.filter((t, i) => i !== sgn);
    const altT = plain[0], spT = plain[1], accT = accP !== undefined ? accP : sgn >= 0 ? nums[sgn] : plain[2];
    const altV = parseFloat(altT);
    if (!isFinite(altV) || altV < 0) return { id, err: "invalid altitude" };
    d.alt = altV >= 100 ? Math.round(altV / 100) * 100 : Math.round(altV * 10) * 100;   // « 9.4 » (milliers.centaines) ou « 9400 » (pieds)
    if (!spT) return { id, err: "speed missing" };
    d.half = /\+$/.test(spT);
    d.speed = Math.round(parseFloat(spT) * 2) / 2;
    if (!isFinite(d.speed)) return { id, err: "invalid speed" };
    d.acc = accT ? Math.round(parseFloat(accT) * 2) / 2 : 0;
    // charge (« [loaded] ») mise à part ; le reste des crochets = reports et notes (« MF », « SD », « 2HTR »…)
    d.load = "";
    // « [unloaded] », « [jettisoned] », « [no bombs] » : plus de charge ; sans rien d'écrit, la charge de l'avion est gardée (mergeLine)
    const rest2 = mcs.join(" ").replace(/\b(un-?loaded|jettisoned|no bombs?)\b/gi, () => { d.unl = true; return " "; }).replace(/\b(over-?loaded|loaded)\b/gi, x => { d.load = /over/i.test(x) ? "overloaded" : "loaded"; return " "; });
    d.mcarry = rest2.replace(/\s+/g, " ").trim();
    if (d.bank === undefined) d.bank = 0;
    if (d.pitch === undefined) d.pitch = 0;
    // attitude inversée (ISHD, INV…) avec un bank à l'endroit : le bank passe à l'envers (LV → IV, LB → IL, RB → IR)
    if (invPitch && !isInv(d.bank)) d.bank = d.bank === 0 ? 3 : d.bank * 2;
    return { id, data: d };
  }
  // avion p après la ligne lue d : charge gardée si la ligne n'en parle pas, munitions et hits écrits comptés (absorbNotes)
  function mergeLine(p, d, exact) {
    const q = Object.assign({}, p, d, { load: d.unl ? "" : d.load || p.load }); delete q.unl; delete q.hand;
    if (d.unl) { q.bomb = ""; if (q.rkt) q.rkt = { t: q.rkt.t, n: 0 }; }
    return absorbNotes(q, adcOf(p), exact, p.moved === state.turn ? state.turn : state.turn - 1);
  }
  const LINE_KEYS = ["load", "bomb", "rkt", "mcarry", "ammo", "hits", "hitsLog", "critW"];
  // ce que la ligne change au compte de la page, en clair (« LG 1/5x5, 1H/0C »), "" si rien
  function noteChange(p, d) {
    const q = mergeLine(p, d), out = [];
    if (notesText(q) !== notesText(p)) out.push(notesText(q));
    if (q.load !== p.load) out.push(q.load || "no longer loaded");
    return out.join(", ");
  }
  // Applique une ligne lue ; refusée (avion inchangé) si le pion est sur un côté d'hex sans lui être parallèle
  const applyParsed = (p, d, exact) => {
    if (!sideHeadingOk(Object.assign({}, p, d))) return "on a hex side the counter must be parallel to the side (rule 2.7): line not applied";
    const q = mergeLine(p, d, exact);
    d = Object.assign({}, d); delete d.unl;
    LINE_KEYS.forEach(k => { d[k] = q[k]; });
    // joueur : celui de la partie est gardé si le nom entre parenthèses n'est pas un joueur connu (« (Pat) » = « Splat »)
    if (!d.owner) delete d.owner;
    else if (p.owner && !((state.mp && state.mp.players) || []).includes(d.owner)) delete d.owner;
    if (d.hand) setHandSide(p, d.hand);
    delete d.hand;
    Object.assign(p, d);
    if (p.gnd && p.alt > groundAt(p)) p.gnd = null;              // replacé en vol (16.3)
    return "";
  };
  // arme à main (Nell : FG) : côté annoncé dans la ligne de position, si rien n'est encore choisi ou si le côté change
  function setHandSide(p, side) {
    const g = ((adcOf(p) || {}).guns || []).find(x => { const A = defArcOf(p, x); return A && A.sides; });
    if (g && (hhSideOf(p, g) || {}).side !== side) hhSwitch(p, g, side);
  }
  function applyLines(text) {
    const done = [], errs = [];
    text.split(/\n+/).map(s => s.trim()).filter(s => s && !/^[A-Za-z ]+:?$/.test(s)).forEach(line => {   // titres « Moved: », « UP: » ignorés
      const r = parseLine(line);
      if (r.err) { errs.push((r.id ? r.id + ": " : "") + r.err); return; }
      const L = state.planes.filter(q => sameAircraft(r.id, q)), p = L.find(q => sameName(q.name, r.id)) || (L.length === 1 ? L[0] : null);
      if (!p) { errs.push(r.id + " unknown"); return; }
      const w = applyParsed(p, r.data);
      if (w) errs.push(r.id + ": " + w); else done.push(r.id);
    });
    return (done.length ? done.length + " aircraft updated. " : "") + errs.join(" · ");
  }
