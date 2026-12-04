/* ============================================================
 * vesper_league_cloud.js — Leaderboard REAL de la liga (vía el Worker).
 *
 * Convierte la liga semanal de rivales simulados (vesper_league.js) en una
 * tabla con usuarios REALES cuando el alumno tiene sesión verificada.
 * Desde la remediación de seguridad (2026-11-30) la colección
 * leagues/{week}/members ya no se lee ni se escribe desde el navegador
 * (reglas: read, write: if false). Todo pasa por el Worker:
 *   POST /league/board { idToken } -> { week, division, tier, rows: [{ rank,
 *        alias, xp, isMe, real, zone }], me, place: { status, tier, div,
 *        week, last } }   (solo la división actual, sin uid ni correo)
 *   POST /league/xp    { idToken, add, alias } -> { week, xp, accepted,
 *        aliasRejected? }  (add = lo que se SUMA; semana ISO y topes del
 *        servidor: 3000 la primera suma de la semana, 600 después, 20000)
 * La colocación también llega en /league/board: ya no se lee league_place.
 * Privacidad: se publica un ALIAS (editable en Configuración) o un código
 * anónimo derivado del uid; NUNCA el correo.
 *
 * Degrada en silencio: sin Firebase, sin sesión o si el Worker falla, el
 * llamador (liga.html / vesper_league.js) usa la liga simulada.
 *
 * window.VESPER_LEAGUE_CLOUD:
 *   available()            -> ¿hay Firebase configurado?
 *   signedIn()             -> ¿hay sesión verificada?
 *   aliasOf()              -> alias público actual (o código anónimo)
 *   uid()                  -> uid de la sesión ("" sin sesión)
 *   fetchPlacement()       -> Promise<{status,tier,div,week,last}> (ver abajo)
 *   pushScore(weekId, xp)  -> sube tu XP semanal (PATCH, con rebote)
 *   fetchBoard(weekId[, div]) -> Promise<[{uid,alias,xp,rank,isMe,real}]|null>
 *                            (uid: el tuyo en tu fila; en las demás un id
 *                            opaco por puesto, solo para desempates locales)
 *   aliasProblem(texto)    -> "" si el alias se puede usar; si no, el motivo
 * ============================================================ */
window.VESPER_LEAGUE_CLOUD = (function () {

  function available() { return !!(window.VesperAuth && window.VesperAuth.isConfigured); }
  var WORKER_FALLBACK = "https://patient-feather-4364.josuemtz20.workers.dev";
  function workerUrl(path) {
    var u = "";
    try { u = (window.VesperAuth && VesperAuth.config && VesperAuth.config.workerUrl) || ""; } catch (e) {}
    return String(u || WORKER_FALLBACK).replace(/\/+$/, "") + path;
  }
  function postWorker(path, body) {
    return fetch(workerUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
  }
  /* configuracion.html carga este archivo solo por aliasProblem() */
  var SOLO_FILTRO = false;
  try { SOLO_FILTRO = !!(document.currentScript && document.currentScript.getAttribute("data-solo-filtro") === "1"); } catch (e) {}

  var authInst = null, currentUser = null, pushTimer = null, started = false;

  function start() {
    if (started || SOLO_FILTRO || !available()) return;
    started = true;
    try {
      window.VesperAuth.initFirebase().then(function (auth) {
        authInst = auth;
        auth.onAuthStateChanged(function (user) {
          currentUser = (user && user.emailVerified) ? user : null;
          placeMem = null;
          /* una lectura por sesión (luego sale de sessionStorage): así el
             tier del chip del mapa ya es el de la nube */
          if (currentUser) fetchPlacement();
        });
      }).catch(function () { /* sin red a Firebase: queda solo simulado */ });
    } catch (e) {}
  }

  function signedIn() { return !!currentUser; }
  function uid() { return currentUser ? currentUser.uid : ""; }

  /* ---- colocación (la escribe _scripts/league_admin.py; llega en /league/board) ----
     Resuelve { status, tier, div, week, last }:
       "ok"    la colocación de la nube.
       "none"  aún sin colocar -> bronce-1, tier 0.
       "error" sin red, sin sesión o el Worker falló: no se cachea.
     Se cachea en la sesión del navegador (sessionStorage, por uid y semana,
     3 h) para no llamar al Worker en cada página. */
  var PLACE_TTL = 3 * 3600000;
  var placeMem = null, placeInflight = null;
  function placeKey() { return "vesper_league_place:" + uid(); }
  function curWeek() {
    try { if (window.VESPER_LEAGUE && VESPER_LEAGUE.weekId) return VESPER_LEAGUE.weekId(); } catch (e) {}
    return "";
  }
  function placeFresh(c) {
    return !!c && c.uid === uid() && c.wk === curWeek() && (Date.now() - (c.at || 0)) < PLACE_TTL;
  }
  function cachedPlacement() {
    if (placeFresh(placeMem)) return placeMem.p;
    try {
      var c = JSON.parse(sessionStorage.getItem(placeKey()) || "null");
      if (placeFresh(c)) { placeMem = c; return c.p; }
    } catch (e) {}
    return null;
  }
  function storePlacement(p) {
    placeMem = { uid: uid(), wk: curWeek(), at: Date.now(), p: p };
    try { sessionStorage.setItem(placeKey(), JSON.stringify(placeMem)); } catch (e) {}
    /* vesper_league.js sincroniza el tier local con esto */
    try { window.dispatchEvent(new CustomEvent("vesper-league-place", { detail: p })); } catch (e) {}
  }
  function invalidatePlacement() {
    placeMem = null;
    try { sessionStorage.removeItem(placeKey()); } catch (e) {}
  }
  var NO_PLACE = { status: "none", tier: 0, div: "bronce-1", week: "", last: null };
  function intOrNull(v) { var n = parseInt(v, 10); return isNaN(n) ? null : n; }
  /* place de /league/board -> la forma de siempre { status, tier, div, week, last } */
  function readPlacement(pl) {
    if (!pl || typeof pl !== "object") return NO_PLACE;
    var tier = intOrNull(pl.tier), div = typeof pl.div === "string" ? pl.div : "";
    /* 0..5 (Bronce..Soberana) */
    if (tier == null || tier < 0 || tier > 5 || !div) return NO_PLACE;
    var last = null, L = pl.last;
    if (L && typeof L.week === "string" && (L.result === "up" || L.result === "down" || L.result === "stay")) {
      last = { week: L.week, rank: intOrNull(L.rank), fromTier: intOrNull(L.fromTier), result: L.result };
    }
    return { status: pl.status === "ok" ? "ok" : "none", tier: tier, div: div,
             week: typeof pl.week === "string" ? pl.week : "", last: last };
  }

  /* Una sola llamada a /league/board sirve a fetchPlacement() y a
     fetchBoard() (vesper_league.js pide las dos seguidas): se guarda la
     respuesta unos segundos en memoria. */
  var BOARD_TTL = 30000;
  var boardMem = null, boardInflight = null;
  function loadBoard() {
    if (!signedIn()) return Promise.resolve(null);
    var me = currentUser;
    if (boardMem && boardMem.uid === me.uid && Date.now() - boardMem.at < BOARD_TTL) return Promise.resolve(boardMem.j);
    if (boardInflight) return boardInflight;
    boardInflight = me.getIdToken().then(function (token) {
      return postWorker("/league/board", { idToken: token });
    }).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (j) {
      boardInflight = null;
      if (!j || !Array.isArray(j.rows) || !currentUser || currentUser.uid !== me.uid) return null;
      boardMem = { uid: me.uid, at: Date.now(), j: j };
      return j;
    }, function () { boardInflight = null; return null; });
    return boardInflight;
  }

  function fetchPlacement() {
    if (!signedIn()) return Promise.resolve({ status: "error" });
    var c = cachedPlacement();
    if (c) return Promise.resolve(c);
    if (placeInflight) return placeInflight;
    var me = uid();
    placeInflight = loadBoard().then(function (j) {
      placeInflight = null;
      if (!j) return { status: "error" };
      var p = readPlacement(j.place);
      if (uid() === me) storePlacement(p);
      return p;
    }, function () { placeInflight = null; return { status: "error" }; });
    return placeInflight;
  }

  /* ---- filtro del alias (auditoría O2) ----
     El alias es texto libre que ven los demás alumnos. Se rechazan:
       - groserías e insultos comunes (español de México e inglés), también
         escritos con números o símbolos (p3nd3j0, put@) o con letras repetidas;
       - datos de contacto: correos, links, teléfonos, @usuario.
     Palabras cortas (puta, joto, culo…) solo cuentan como palabra suelta,
     para no bloquear nombres como Maricarmen o Computadora; las raíces
     largas (pendej, chingad…) cuentan aunque vayan pegadas.
     Se aplica al SUBIR el alias y también al PINTAR la tabla, así que un
     alias feo que alguien haya escrito antes tampoco se ve. */
  var BAD_WORDS = ["puta", "puto", "putas", "putos", "joto", "jotos", "culo", "culos", "marica", "maricon",
    "perra", "zorra", "naco", "pito", "nalgas", "ojete", "mamon", "mamona", "idiota", "baboso",
    "sexo", "sexy", "porn", "fag", "dick", "cock", "slut", "ass", "nazi", "kkk"];
  var BAD_STEMS = ["pendej", "verga", "chingad", "chingon", "chingar", "chinga", "cabron", "culer",
    "mierda", "pinche", "malparid", "panocha", "mamada", "estupid", "imbecil", "huevon", "putito",
    "putit", "prostitut", "fuck", "shit", "bitch", "cunt", "pussy", "nigg", "whore", "asshole",
    "bastard", "porno", "hitler", "rapist", "violador", "suicid"];
  var LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };
  function squeeze(s) { return s.replace(/(.)\1+/g, "$1"); }   /* puuuta -> puta */
  function plain(s) {
    s = String(s || "").toLowerCase();
    try { s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) {}   /* sin acentos */
    return s.replace(/[013457@$!]/g, function (c) { return LEET[c]; });
  }
  function aliasProblem(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (/@[a-z]|https?:|www\.|\.(com|mx|net|org|me|io|gg|ly)\b|wa\.me|t\.me/i.test(s)) return "Sin correos, links ni @usuarios.";
    if ((s.match(/\d/g) || []).length >= 7) return "Sin números de teléfono.";
    /* palabras: separa por espacios/símbolos y por mayúsculas (ElPutoAmo) */
    var words = s.replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, "$1 $2").split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9@$!]+/);
    for (var i = 0; i < words.length; i++) {
      var w = plain(words[i]).replace(/[^a-z]/g, "");
      if (w && (BAD_WORDS.indexOf(w) !== -1 || BAD_WORDS.indexOf(squeeze(w)) !== -1)) return "Ese alias no se puede usar.";
    }
    var all = plain(s).replace(/[^a-z]/g, "");
    var sq = squeeze(all);
    for (var j = 0; j < BAD_STEMS.length; j++) {
      if (all.indexOf(BAD_STEMS[j]) !== -1 || sq.indexOf(squeeze(BAD_STEMS[j])) !== -1) return "Ese alias no se puede usar.";
    }
    return "";
  }

  /* alias público: el que el alumno puso en Configuración (si pasa el
     filtro), o un código estable derivado del uid (sin exponer el correo). */
  function aliasOf() {
    var alias = "";
    try {
      var prof = JSON.parse(localStorage.getItem("vesper_profile") || "null");
      alias = (prof && prof.vesper && prof.vesper.leagueAlias) ? ("" + prof.vesper.leagueAlias).trim() : "";
    } catch (e) {}
    if (alias && !aliasProblem(alias)) return alias.slice(0, 24);
    var uid = (currentUser && currentUser.uid) ? currentUser.uid : "";
    return "Estudiante#" + (uid ? uid.slice(-4) : "0000");
  }

  /* Topes del cliente por petición (los mismos del Worker, que manda).
     Lo que el Worker no acepta queda para la siguiente suma, sin bucles. */
  var LEAGUE_FIRST_MAX = 3000, LEAGUE_STEP = 600, LEAGUE_WEEK_MAX = 20000;
  function sentKey(weekId) { return "vesper_league_sent_" + weekId; }
  function lastSent(weekId) {
    try { var v = parseInt(localStorage.getItem(sentKey(weekId)) || "", 10); return isNaN(v) ? -1 : v; }
    catch (e) { return -1; }
  }

  /* POST /league/xp con rebote (~1.2 s) para no llamar en cada ejercicio.
     Se manda el AUMENTO desde lo que el Worker ya aceptó de este dispositivo. */
  function pushScore(weekId, xp, again) {
    if (!signedIn() || !weekId) return;
    /* página aún en el registro de otra cuenta (vesper_cuenta.js): no subir su XP */
    if (window.VesperCuenta && VesperCuenta.ns() !== currentUser.uid) return;
    clearTimeout(pushTimer);
    var alias = aliasOf();
    pushTimer = setTimeout(function () {
      var me = currentUser;
      if (!me) return;
      var target = Math.max(0, Math.min(Math.round(xp || 0), LEAGUE_WEEK_MAX));
      var last = lastSent(weekId), base0 = Math.max(0, last);
      var add = Math.min(target - base0, last < 0 ? LEAGUE_FIRST_MAX : LEAGUE_STEP);
      if (add <= 0) return;
      me.getIdToken().then(function (token) {
        return postWorker("/league/xp", { idToken: token, add: add, alias: alias });
      }).then(function (res) {
        if (!res.ok) return null;   /* 429 / sin verificar / caído: se reintenta con el próximo XP */
        return res.json();
      }).then(function (j) {
        if (!j) return;
        /* el servidor decide la semana: si no es la de este dispositivo
           (cambio de semana justo ahora) no se anota nada */
        if (j.week && j.week !== weekId) return;
        var acc = Math.max(0, Math.min(add, parseInt(j.accepted, 10) || 0));
        try { localStorage.setItem(sentKey(weekId), String(base0 + acc)); } catch (e) {}
        boardMem = null;
        /* primer XP de una cuenta sin colocación: el Worker ya le asignó sala
           (bronce-100+); se descarta la colocación en caché (3 h) para que la
           siguiente carga la tome de inmediato */
        if (acc > 0) {
          var cp = cachedPlacement();
          if (cp && cp.status === "none") invalidatePlacement();
        }
        /* solo se encadena si se aceptó todo y aún falta (p. ej. más de 3000 al entrar) */
        if (acc === add && base0 + acc < target) pushScore(weekId, xp, true);
      }).catch(function () { /* nunca bloquees el progreso local por un fallo de red */ });
    }, again ? 300 : 1200);
  }

  /* Tabla de TU división esta semana, armada por el Worker. weekId y div se
     aceptan por compatibilidad: la semana y la división las decide el
     servidor. Si la semana del servidor no es la pedida, resuelve null (el
     llamador cae a la liga simulada). Las filas de práctica (real === false)
     se quitan: vesper_league.js las genera igual en el dispositivo.
     Cada fila lleva un uid: el tuyo en tu fila (vesper_league.js la
     reconoce así) y en las demás uno opaco por puesto, que solo sirve para
     desempatar de forma estable. */
  function fetchBoard(weekId, div) {
    if (!signedIn()) return Promise.resolve(null);
    var me = currentUser;
    return loadBoard().then(function (j) {
      if (!j) return null;
      if (weekId && j.week && j.week !== weekId) return null;
      var rows = [];
      j.rows.forEach(function (x, i) {
        if (!x || x.real === false) return;
        var alias = String(x.alias || "");
        if (!alias || aliasProblem(alias)) alias = "Estudiante";
        var isMe = x.isMe === true;
        rows.push({ uid: isMe ? me.uid : ("~" + (parseInt(x.rank, 10) || (i + 1))),
                    alias: alias.slice(0, 24),
                    xp: Math.max(0, parseInt(x.xp, 10) || 0),
                    isMe: isMe, real: true,
                    div: String(j.division || div || ""), tier: intOrNull(j.tier) });
      });
      rows.sort(function (a, b) { return b.xp - a.xp; });
      for (var k = 0; k < rows.length; k++) rows[k].rank = k + 1;
      rows.week = j.week || weekId || "";
      rows.division = j.division || "";
      return rows;
    }).catch(function () { return null; });
  }

  start();
  return { available: available, signedIn: signedIn, uid: uid, aliasOf: aliasOf, pushScore: pushScore,
           fetchBoard: fetchBoard, fetchPlacement: fetchPlacement, invalidatePlacement: invalidatePlacement,
           aliasProblem: aliasProblem };
})();
