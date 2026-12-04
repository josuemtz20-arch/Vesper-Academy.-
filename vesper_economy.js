/* ============================================================
 * vesper_economy.js — Vidas (corazones) + gemas + tienda.
 *
 * Vidas (2026-11-30, remediación de seguridad, punto 11): OBLIGATORIAS para
 * invitados y cuentas gratuitas (5 corazones, uno cada 30 min o recarga con
 * gemas). Solo inscritos, profesores y staff pueden apagarlas («modo
 * desafío»). Quién es quién lo pregunta al Worker (/me/entitlements);
 * vesper_student_ok y vesper_is_admin ya NO cuentan.
 * Dicho con honestidad: esto corre en el navegador y es editable. La
 * respuesta del Worker se guarda en sessionStorage (15 min) y la última
 * positiva en localStorage (24 h, ver ENT_GRACE), y los corazones viven en
 * localStorage["vesper_economy"]: quien edite cualquiera de los dos se da
 * vidas infinitas EN SU dispositivo. El servidor no lleva los corazones ni
 * las gemas; las vidas son un empujón de la app, no una barrera de seguridad.
 * Sin sesión o sin respuesta positiva, la cuenta se trata como gratuita.
 * Todo en localStorage["vesper_economy"]; al leerlo se acotan valores
 * absurdos (corazones > 5, gemas negativas o enormes, fechas futuras).
 *
 * window.VESPER_ECONOMY:
 * Economía C (2026-12-03): croquetas (día a día: siesta, mantas, boost) y gemas
 * (mejoras que se quedan: cama, rascador, canasta). Ver _propuestas/arena-2026-12-03-economia.
 *   croq() / awardCroq(n) / spendCroq(n) / owns(id) / maxMantas()
 *   gems()                  -> nº de gemas
 *   award(n)                -> suma gemas (devuelve total)
 *   spend(n)                -> resta si alcanza (bool)
 *   hearts()                -> corazones actuales (aplica regeneración)
 *   maxHearts()             -> tope (5)
 *   loseHeart()             -> resta 1 corazón
 *   refillHearts()          -> llena corazones
 *   secsToNextHeart()       -> segundos hasta el próximo corazón (0 si lleno)
 *   livesActive()           -> ¿cuentan las vidas? (siempre true si no es ilimitada)
 *   canToggleLives()        -> ¿puede apagarlas? (inscrito, profesor o staff)
 *   setChallenge(bool)      -> activa/desactiva modo desafío (ignorado si no puede)
 *   refreshEntitlements()   -> Promise<bool>: vuelve a preguntar al Worker
 *   forgetEntitlements()    -> borra la caché (lo llama el cierre de sesión)
 *   buy(itemId)             -> compra de tienda -> { ok, msg }
 *   STORE                   -> catálogo [{ id, name, icon, cost, desc }]
 * Evento "vesper:entitlements" en window cuando cambia la respuesta.
 * ============================================================ */
window.VESPER_ECONOMY = (function () {
  var KEY = "vesper_economy";
  var MAX_HEARTS = 5;
  var REGEN_MS = 30 * 60 * 1000;   /* 1 corazón cada 30 min */
  var MAX_GEMS = 100000;           /* tope de cordura: más que esto es una edición a mano */

  var MAX_CROQ = 999;              /* croquetas: moneda del día a día */
  var MAX_MANTAS = 3;              /* 4 con la canasta */

  /* cur: "croq" = croquetas (se gastan), "gem" = gemas (mejoras que se quedan).
     Las mejoras con gemas son únicas: se compran una vez (once). */
  var STORE = [
    { id: "hearts", name: "Siesta larga", icon: "❤️", cur: "croq", cost: 30, desc: "Vesper descansa y recuperas toda tu energía." },
    { id: "manta", name: "Manta para la fogata", icon: "🛡️", cur: "croq", cost: 80, desc: "Cubre un día que no puedas practicar y la racha sigue." },
    { id: "xpboost", name: "Boost de XP (×2)", icon: "⚡", cur: "croq", cost: 50, desc: "Doble XP en tu próxima lección." },
    { id: "cama", name: "Cama de lana", icon: "🛏️", cur: "gem", once: true, cost: 120, desc: "Vesper duerme ahí. Energía máxima: 6." },
    { id: "rascador", name: "Rascador", icon: "🪵", cur: "gem", once: true, cost: 90, desc: "+10 % de croquetas en cada lección." },
    { id: "canasta", name: "Canasta de mantas", icon: "🧺", cur: "gem", once: true, cost: 70, desc: "Guarda hasta 4 mantas en vez de 3." }
  ];
  var OWNABLE = { cama: 1, rascador: 1, canasta: 1 };

  function defaults() { return { gems: 0, croq: 0, owned: {}, hearts: MAX_HEARTS, lastRefill: Date.now(), challenge: false, xpBoost: 0 }; }
  function int(v, lo, hi, d) {
    var n = Math.floor(Number(v));
    if (!isFinite(n)) return d;
    return Math.max(lo, Math.min(hi, n));
  }
  /* localStorage lo edita cualquiera: se acota al leer */
  function sane(s) {
    var d = defaults(), now = Date.now();
    if (!s || typeof s !== "object") return d;
    var lr = Number(s.lastRefill);
    var own = {};
    for (var ok in OWNABLE) if (s.owned && s.owned[ok] === true) own[ok] = true;
    return {
      gems: int(s.gems, 0, MAX_GEMS, 0),
      croq: int(s.croq, 0, MAX_CROQ, 0),
      owned: own,
      hearts: int(s.hearts, 0, MAX_HEARTS + 1, MAX_HEARTS),
      lastRefill: (isFinite(lr) && lr > 0 && lr <= now) ? lr : now,
      challenge: s.challenge === true,
      xpBoost: s.xpBoost === 2 ? 2 : 0
    };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      return sane(JSON.parse(raw));
    } catch (e) { return defaults(); }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  /* energía máxima: 5, o 6 con la cama de lana */
  function capOf(s) { return MAX_HEARTS + (s.owned && s.owned.cama ? 1 : 0); }
  function maxMantas(s) { return MAX_MANTAS + (s.owned && s.owned.canasta ? 1 : 0); }

  /* aplica la regeneración de corazones por tiempo transcurrido */
  function regen(s) {
    var cap = capOf(s);
    if (s.hearts >= cap) { s.hearts = cap; s.lastRefill = Date.now(); return s; }
    var now = Date.now();
    var gained = Math.floor((now - (s.lastRefill || now)) / REGEN_MS);
    if (gained > 0) {
      s.hearts = Math.min(cap, s.hearts + gained);
      s.lastRefill = (s.hearts >= cap) ? now : (s.lastRefill + gained * REGEN_MS);
    }
    return s;
  }

  function gems() { return load().gems || 0; }
  function award(n) { var s = load(); s.gems = Math.max(0, (s.gems || 0) + (n || 0)); save(s); return s.gems; }
  function spend(n) { var s = load(); if ((s.gems || 0) < n) return false; s.gems -= n; save(s); return true; }

  /* croquetas: 10 por lección, +5 la primera del día, +10 % con el rascador */
  function croq() { return load().croq || 0; }
  function awardCroq(n) {
    var s = load(); n = n || 0;
    if (n > 0 && s.owned && s.owned.rascador) n = Math.ceil(n * 1.1);
    s.croq = Math.max(0, Math.min(MAX_CROQ, (s.croq || 0) + n)); save(s); return s.croq;
  }
  function spendCroq(n) { var s = load(); if ((s.croq || 0) < n) return false; s.croq -= n; save(s); return true; }
  function owns(id) { return !!load().owned[id]; }

  function maxHearts() { return capOf(load()); }
  function hearts() { var s = regen(load()); save(s); return s.hearts; }
  function loseHeart() { var s = regen(load()); if (s.hearts >= capOf(s)) s.lastRefill = Date.now(); s.hearts = Math.max(0, s.hearts - 1); save(s); return s.hearts; }
  function refillHearts() { var s = load(); s.hearts = capOf(s); s.lastRefill = Date.now(); save(s); return s.hearts; }
  function secsToNextHeart() {
    var s = regen(load()); save(s);
    if (s.hearts >= capOf(s)) return 0;
    var elapsed = Date.now() - (s.lastRefill || Date.now());
    return Math.max(0, Math.ceil((REGEN_MS - elapsed) / 1000));
  }

  /* ---- ¿vidas ilimitadas? (POST /me/entitlements del Worker) ----
     Caché por uid en memoria y en sessionStorage (por pestaña) con TTL
     corto. Solo vale para el registro activo de vesper_cuenta.js. */
  var ENT_KEY = "vesper_entitlements";
  var ENT_TTL = 15 * 60 * 1000;
  /* Última respuesta POSITIVA por uid (localStorage, 24 h). Un salón entero
     detrás de una IP puede topar el límite del Worker (429) o el Worker
     puede fallar: entonces un inscrito no pierde sus vidas ilimitadas a
     media clase. Un 200 negativo la borra. */
  var ENT_GRACE = "vesper_entitlements_ok";
  var ENT_GRACE_MS = 24 * 60 * 60 * 1000;
  var WORKER_FALLBACK = "https://patient-feather-4364.josuemtz20.workers.dev";
  var entMem = null, entInflight = null;

  function curUid() {
    try { if (window.VesperCuenta && VesperCuenta.ns) return VesperCuenta.ns() || ""; } catch (e) {}
    return "";
  }
  function entFresh(c) {
    if (!c || typeof c.uid !== "string" || !c.uid || c.uid !== curUid() || typeof c.t !== "number") return false;
    var age = Date.now() - c.t;
    return age >= 0 && age < ENT_TTL;
  }
  function cachedEnt() {
    if (entFresh(entMem)) return entMem;
    try {
      var c = JSON.parse(sessionStorage.getItem(ENT_KEY) || "null");
      if (entFresh(c)) { entMem = c; return c; }
    } catch (e) {}
    return null;
  }
  function announce() {
    try { window.dispatchEvent(new CustomEvent("vesper:entitlements", { detail: { unlimitedLives: unlimitedLives() } })); } catch (e) {}
  }
  function forgetEntitlements() {
    var had = !!cachedEnt();
    entMem = null;
    try { sessionStorage.removeItem(ENT_KEY); } catch (e) {}
    try { localStorage.removeItem(ENT_GRACE); } catch (e) {}
    if (had) announce();
  }
  /* fromServer: true = respuesta 200 del Worker (actualiza o borra la
     gracia); false = se conserva la positiva reciente tras un fallo */
  function storeEnt(uid, unlimited, fromServer) {
    var before = unlimitedLives();
    entMem = { uid: uid, unlimited: unlimited === true, t: Date.now() };
    try { sessionStorage.setItem(ENT_KEY, JSON.stringify(entMem)); } catch (e) {}
    if (fromServer) {
      try {
        if (unlimited === true) localStorage.setItem(ENT_GRACE, JSON.stringify({ uid: uid, t: Date.now() }));
        else localStorage.removeItem(ENT_GRACE);
      } catch (e) {}
    }
    if (before !== unlimitedLives()) announce();
  }
  function graceFor(uid) {
    try {
      var g = JSON.parse(localStorage.getItem(ENT_GRACE) || "null");
      if (!g || g.uid !== uid || typeof g.t !== "number") return false;
      var age = Date.now() - g.t;
      return age >= 0 && age < ENT_GRACE_MS;
    } catch (e) { return false; }
  }
  function unlimitedLives() {
    var c = cachedEnt();
    if (c && Date.now() - c.t > ENT_TTL / 2) refreshEntitlements();   /* renueva antes de caducar */
    return !!(c && c.unlimited === true);
  }
  function workerBase() {
    var u = "";
    try { u = (window.VesperAuth && VesperAuth.config && VesperAuth.config.workerUrl) || ""; } catch (e) {}
    return String(u || WORKER_FALLBACK).replace(/\/+$/, "");
  }
  function firstUser(auth) {
    return new Promise(function (resolve) {
      var off = null, done = false;
      off = auth.onAuthStateChanged(function (u) {
        if (done) return;
        done = true;
        if (off) off();
        resolve({ auth: auth, user: u || null });
      });
    });
  }
  function refreshEntitlements() {
    if (entInflight) return entInflight;
    var A = window.VesperAuth;
    if (!A || !A.isConfigured || !A.initFirebase) return Promise.resolve(false);
    entInflight = A.initFirebase().then(firstUser).then(function (st) {
      var user = st.user;
      if (!user || !user.emailVerified) { forgetEntitlements(); return false; }
      var uid = user.uid;
      /* red caída, 429 o 5xx: se conserva la última positiva (< 24 h) de
         ESTE uid; cualquier otro error, no */
      var keepGrace = function () {
        var cur = st.auth.currentUser;
        if (cur && cur.uid === uid && graceFor(uid)) storeEnt(uid, true, false);
        return unlimitedLives();
      };
      return user.getIdToken().then(function (tk) {
        return fetch(workerBase() + "/me/entitlements", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken: tk })
        }).then(null, function () { return { transient: true }; });
      }).then(function (r) {
        if (r.transient || r.status === 429 || r.status >= 500) return keepGrace();
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json().then(function (j) {
          var cur = st.auth.currentUser;
          if (!cur || cur.uid !== uid) return false;   /* cambió la sesión mientras tanto */
          storeEnt(uid, !!(j && j.unlimitedLives === true), true);
          return unlimitedLives();
        });
      });
    }).then(function (v) { entInflight = null; return v; },
            function () { entInflight = null; return unlimitedLives(); });   /* fallo: lo que haya en caché, o gratuito */
    return entInflight;
  }

  function canToggleLives() { return unlimitedLives(); }
  function livesActive() {
    if (!unlimitedLives()) return true;
    return !!load().challenge;
  }
  function setChallenge(on) {
    if (!unlimitedLives()) return true;    /* gratuito: las vidas no se apagan */
    var s = load(); s.challenge = !!on;
    if (on) { s.hearts = capOf(s); s.lastRefill = Date.now(); }
    save(s);
    return s.challenge;
  }

  /* boost de XP de un solo uso (lo consume leccion.html al terminar) */
  function xpBoost() { return load().xpBoost || 0; }
  function consumeXpBoost() { var s = load(); var b = s.xpBoost || 0; if (b > 0) { s.xpBoost = 0; save(s); } return b; }

  function itemById(id) { for (var i = 0; i < STORE.length; i++) if (STORE[i].id === id) return STORE[i]; return null; }
  function balanceOf(it) { return it.cur === "gem" ? gems() : croq(); }
  function buy(id) {
    var it = itemById(id);
    if (!it) return { ok: false, msg: "Artículo no disponible." };
    var unit = it.cur === "gem" ? "gemas" : "croquetas";
    if (balanceOf(it) < it.cost) return { ok: false, msg: "Te faltan " + unit + "." };
    if (it.once && owns(id)) return { ok: false, msg: "Ya lo tienes en el rincón de Vesper." };
    if (id === "hearts" && hearts() >= maxHearts()) return { ok: false, msg: "Vesper ya está descansado." };
    if (id === "xpboost" && xpBoost() > 0) return { ok: false, msg: "El boost ya está listo para tu próxima lección." };
    var P = window.VesperProgress;
    if (id === "manta" && !(P && P.addManta)) return { ok: false, msg: "Las mantas no están disponibles ahora." };
    if (id === "manta" && !P.addManta(maxMantas(load()), true)) return { ok: false, msg: "Ya tienes el máximo de mantas." };   /* true = solo comprobar */
    if (!(it.cur === "gem" ? spend(it.cost) : spendCroq(it.cost))) return { ok: false, msg: "Te faltan " + unit + "." };
    if (id === "hearts") refillHearts();
    else if (id === "manta") P.addManta(maxMantas(load()));
    else if (id === "xpboost") { var s = load(); s.xpBoost = 2; save(s); }
    else if (OWNABLE[id]) { var s2 = load(); s2.owned[id] = true; save(s2); }
    return { ok: true, msg: it.name + (it.once ? " ya está en el rincón." : " conseguido.") };
  }

  /* en leccion.html vesper_auth.js es defer y va después: al llegar
     DOMContentLoaded ya corrió */
  function boot() { setTimeout(refreshEntitlements, 0); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  return { gems: gems, award: award, spend: spend, croq: croq, awardCroq: awardCroq, spendCroq: spendCroq, owns: owns,
    maxMantas: function () { return maxMantas(load()); }, hearts: hearts, maxHearts: maxHearts,
    loseHeart: loseHeart, refillHearts: refillHearts, secsToNextHeart: secsToNextHeart,
    livesActive: livesActive, setChallenge: setChallenge, canToggleLives: canToggleLives,
    unlimitedLives: unlimitedLives, refreshEntitlements: refreshEntitlements,
    forgetEntitlements: forgetEntitlements, xpBoost: xpBoost, consumeXpBoost: consumeXpBoost,
    buy: buy, STORE: STORE };
})();
