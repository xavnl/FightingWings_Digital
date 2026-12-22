  // =====================================================================
  //  MODE DEBUG (demande utilisateur, 22/12/2026) — onglet Game › Debug mode, repris de Warbirds Digital (05n-debug.js)
  //   · Coché : chaque clic (bouton, onglet, hex de la carte), chaque valeur saisie, les touches hors champ de saisie et les
  //     erreurs JavaScript sont notés avec l'onglet, l'avion sélectionné et le tour ; une copie de la partie est gardée au
  //     début et à chaque nouveau tour (6 au plus).
  //   · Gardé par dossier (DBG_KEY), jamais dans la partie ; « Export debug log » = fichier .json (journal + copies + partie
  //     actuelle + navigateur) que le joueur envoie pour qu'on rejoue ses entrées.
  //   · Écouteurs sur window en phase de capture : les clics sont notés avant que la page n'agisse.
  //   · Taille limitée (DBG_CHARS) : le navigateur a une place limitée, qui doit rester à la partie elle-même.
  // =====================================================================
  const DBG_KEY = "fwd-debug:" + PAGE_DIR, DBG_MAX = 4000, DBG_SNAPS = 6, DBG_CHARS = 1500000;
  let dbg = null;
  try { dbg = JSON.parse(localStorage.getItem(DBG_KEY)); } catch (e) {}
  if (!dbg || !Array.isArray(dbg.ev) || !Array.isArray(dbg.snaps)) dbg = { on: false, ev: [], snaps: [] };
  let dbgTimer = null;
  function dbgWrite() {
    clearTimeout(dbgTimer); dbgTimer = null;
    let txt = JSON.stringify(dbg);
    while (txt.length > DBG_CHARS && (dbg.snaps.length > 2 || dbg.ev.length > 200)) {   // trop gros : copies du milieu, puis entrées les plus anciennes
      if (dbg.snaps.length > 2) dbg.snaps.splice(1, 1); else dbg.ev.splice(0, Math.ceil(dbg.ev.length / 2));
      txt = JSON.stringify(dbg);
    }
    try { localStorage.setItem(DBG_KEY, txt); } catch (e) { $("dbgMsg").textContent = "This browser has no room left to keep the debug log: export it now."; }
  }
  function dbgSave() { clearTimeout(dbgTimer); dbgTimer = setTimeout(dbgWrite, 400); }
  window.addEventListener("pagehide", () => { if (dbgTimer) dbgWrite(); });
  const dbgClip = (s, n) => { s = String(s === undefined || s === null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) + "…" : s; };
  function dbgSnap(why) {
    dbg.snaps.push({ at: new Date().toISOString(), turn: state.turn, why, game: clone(gameData()) });
    if (dbg.snaps.length > DBG_SNAPS) dbg.snaps.splice(1, 1);         // la première copie (début de l'enregistrement) est gardée
  }
  function dbgLog(kind, what, extra) {
    if (!dbg.on) return;
    const last = dbg.snaps[dbg.snaps.length - 1];
    if (!last || last.turn !== state.turn) dbgSnap("new turn");
    const e = { t: new Date().toISOString().slice(0, 22), k: kind, w: what, tab: currentTab, turn: state.turn };
    if (selected) e.sel = selected.name;
    if (extra) Object.assign(e, extra);
    dbg.ev.push(e);
    if (dbg.ev.length > DBG_MAX) dbg.ev.splice(0, dbg.ev.length - DBG_MAX);
    dbgSave();
    $("dbgMsg").textContent = "Recording: " + dbg.ev.length + " entries.";
  }
  // description lisible d'un élément : rubrique (titre h2), id, texte du bouton ou étiquette du champ, ligne du tableau de Maneuver
  function dbgDesc(el) {
    const parts = [], sec = el.closest("section"), h = sec && sec.querySelector("h2");
    if (h) parts.push("[" + dbgClip(h.textContent, 40) + "]");
    const idEl = el.closest("[id]"); if (idEl) parts.push("#" + idEl.id);
    const btn = el.closest("button, [role=tab], a, summary"), tr = el.closest("tr");
    if (btn) parts.push("“" + dbgClip(btn.textContent || btn.getAttribute("aria-label") || btn.title, 50) + "”");
    else if (el.labels && el.labels[0]) parts.push("“" + dbgClip(el.labels[0].textContent, 50) + "”");
    else if (tr && tr.dataset.i === undefined) parts.push("row “" + dbgClip(tr.textContent, 50) + "”");
    else if (!tr) parts.push("<" + el.tagName.toLowerCase() + "> " + dbgClip(el.getAttribute("aria-label") || el.textContent, 40));
    if (tr && tr.dataset.i !== undefined) parts.push("line " + (+tr.dataset.i + 1));
    const d = Object.keys((btn || el).dataset || {}).map(k => k + "=" + (btn || el).dataset[k]).join(" ");
    if (d) parts.push("{" + dbgClip(d, 80) + "}");
    return parts.join(" ");
  }
  function dbgHex(e) {
    try {
      castAt(e); const m = mapMesh && ray.intersectObject(mapMesh, false)[0]; if (!m) return "off map";
      const q = m.point.clone().applyMatrix4(world.matrixWorld.clone().invert()), hx = hexAt(q.x, q.z);   // vue « Level » : le monde est tourné
      return hx ? hexName(hx.c, hx.r) : "off map";
    } catch (err) { return "?"; }
  }
  let dbgDown = null;
  window.addEventListener("pointerdown", e => { dbgDown = { x: e.clientX, y: e.clientY }; }, true);
  window.addEventListener("pointerup", e => {
    if (!dbg.on || e.target !== renderer.domElement || !dbgDown || Math.hypot(e.clientX - dbgDown.x, e.clientY - dbgDown.y) > 5) return;
    dbgLog("map", "click hex " + dbgHex(e));
  }, true);
  window.addEventListener("dblclick", e => { if (dbg.on && e.target === renderer.domElement) dbgLog("map", "double-click hex " + dbgHex(e)); }, true);
  window.addEventListener("click", e => {
    const el = e.target; if (!dbg.on || !el || !el.closest || el === renderer.domElement) return;
    if (el.closest("input, select, textarea, label")) return;          // champs et cases : vus par « change »
    dbgLog("click", dbgDesc(el));
  }, true);
  window.addEventListener("change", e => {
    const el = e.target; if (!dbg.on || !el || !el.closest || el.id === "dbgOn") return;
    const F = el.type === "file" ? [...(el.files || [])] : null;
    const v = el.type === "checkbox" || el.type === "radio" ? (el.checked ? "on" : "off")
      : F ? F.slice(0, 5).map(f => f.name).join(", ") + (F.length > 5 ? " … (" + F.length + " files)" : "")
      : el.tagName === "SELECT" && el.selectedOptions[0] ? el.value + " (" + dbgClip(el.selectedOptions[0].textContent, 30) + ")"
      : el.tagName === "TEXTAREA" ? String(el.value).slice(0, 6000)    // mouvement collé : gardé avec ses lignes
      : dbgClip(el.value, 300);
    dbgLog("set", dbgDesc(el), { v });
  }, true);
  window.addEventListener("keydown", e => {
    const el = e.target; if (!dbg.on || e.repeat || /^(Shift|Control|Alt|Meta|Tab)$/.test(e.key)) return;
    if (el && el.closest && el.closest("input, select, textarea")) { if (e.key === "Enter" && el.tagName !== "TEXTAREA") dbgLog("key", "Enter in " + dbgDesc(el)); return; }
    dbgLog("key", (e.ctrlKey ? "Ctrl+" : "") + (e.shiftKey ? "Shift+" : "") + e.key);
  }, true);
  window.addEventListener("error", e => dbgLog("ERROR", dbgClip(e.message, 300), { at: (e.filename ? e.filename.replace(/^.*\//, "") : "") + ":" + e.lineno + ":" + e.colno, stack: e.error && e.error.stack ? dbgClip(e.error.stack, 1500) : "" }));
  window.addEventListener("unhandledrejection", e => dbgLog("ERROR", "promise: " + dbgClip(e.reason && (e.reason.stack || e.reason.message) || e.reason, 1500)));

  // ---- onglet Game › Debug mode : case, export, effacement ----
  function dbgRender() {
    $("dbgOn").checked = dbg.on;
    $("dbgMsg").textContent = dbg.ev.length ? (dbg.on ? "Recording: " : "Recorded (paused): ") + dbg.ev.length + " entries." : dbg.on ? "Recording." : "";
  }
  $("dbgOn").addEventListener("change", e => {
    if (e.target.checked) { dbg.on = true; if (!dbg.snaps.length) dbgSnap("start"); dbgLog("info", "debug mode on"); }
    else { dbgLog("info", "debug mode off"); dbg.on = false; }
    dbgSave(); dbgRender();
  });
  $("dbgExport").addEventListener("click", () => {
    const d = new Date(), pad = n => String(n).padStart(2, "0");
    const stamp = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + "h" + pad(d.getMinutes());
    const name = "FW debug - " + scenName().slice(0, 60) + " - turn " + state.turn + " - " + stamp + ".json";
    download({ app: "Fighting Wings Digital flight table - debug log", exported: d.toISOString(), page: decodeURIComponent(location.pathname), pageDate: document.lastModified,
      browser: navigator.userAgent, screen: innerWidth + "×" + innerHeight + " @" + devicePixelRatio, tab: currentTab, selected: selected ? selected.name : null, playedBy: meName(),
      loadErrors: window.__twdErrors || [], events: dbg.ev, snapshots: dbg.snaps, game: gameData() }, name);
    $("dbgMsg").textContent = "Exported to your downloads: “" + name.replace(/[\\\/:*?"<>|]+/g, " ") + "”. Send this file.";
  });
  let dbgClearPending = null;
  $("dbgClear").addEventListener("click", () => {
    const armed = dbgClearPending; clearTimeout(dbgClearPending); dbgClearPending = null; $("dbgClear").textContent = "Clear debug log";
    if (!armed) { $("dbgClear").textContent = "Click again to clear"; dbgClearPending = setTimeout(() => { dbgClearPending = null; $("dbgClear").textContent = "Clear debug log"; }, 8000); return; }
    dbg.ev = []; dbg.snaps = []; if (dbg.on) dbgSnap("start");
    dbgSave(); dbgRender();
  });
  if (dbg.on) {
    (window.__twdErrors || []).forEach(x => dbgLog("ERROR", "at load: " + dbgClip(x, 1500)));   // notées par le petit script de page.html avant ce module
    dbgLog("info", "page opened (" + decodeURIComponent(location.pathname).replace(/^.*\//, "") + ")");
  }
  dbgRender();
