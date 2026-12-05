/* leccion_app.js — la app de lecciones gratis (leccion.html).
 * Salio del <script> en linea el 2026-10-29 para que el navegador la
 * guarde en cache. Se carga con defer, despues de los bancos de
 * lecciones; examenes, Forja, tour y liga se piden bajo demanda (need()). */
(function () {
  var qs = new URLSearchParams(location.search);
  var id = qs.get("id");
  /* ---- bancos de lecciones ----
     El hub se pinta con el índice ligero (vesper_lessons_index.js: cada
     lección sin su explicación ni el contenido de sus ejercicios, solo los
     tipos). Los bancos completos llegan con need("content"): en reposo en el
     hub, y ANTES de despachar cualquier ?id= (lección, repaso, jefe, examen,
     Forja...). L y ORDER son siempre los mismos objetos: al llegar los bancos
     se rellenan en su sitio (adoptContent), así que quien ya los guardó ve el
     contenido completo. Si una copia vieja del HTML aún trae los bancos como
     <script>, se usan directamente, como antes. */
  function mergePacks() {
    if (window.VESPER_ACTIVITIES && VESPER_ACTIVITIES.merge) VESPER_ACTIVITIES.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_CONTENT_PACK && VESPER_CONTENT_PACK.merge) VESPER_CONTENT_PACK.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_EXPANSION && VESPER_EXPANSION.merge) VESPER_EXPANSION.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_EXPANSION2 && VESPER_EXPANSION2.merge) VESPER_EXPANSION2.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_EXPANSION3 && VESPER_EXPANSION3.merge) VESPER_EXPANSION3.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_TOEFL_PACK && VESPER_TOEFL_PACK.merge) VESPER_TOEFL_PACK.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_LEVELS_PACK && VESPER_LEVELS_PACK.merge) VESPER_LEVELS_PACK.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_THEMES_PACK && VESPER_THEMES_PACK.merge) VESPER_THEMES_PACK.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_THEMES_PACK2 && VESPER_THEMES_PACK2.merge) VESPER_THEMES_PACK2.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_THEMES_PACK3 && VESPER_THEMES_PACK3.merge) VESPER_THEMES_PACK3.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_ADVANCED_PACK && VESPER_ADVANCED_PACK.merge) VESPER_ADVANCED_PACK.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_EXPANSION4_A && VESPER_EXPANSION4_A.merge) VESPER_EXPANSION4_A.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_EXPANSION4_B && VESPER_EXPANSION4_B.merge) VESPER_EXPANSION4_B.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_EXPANSION4_C2 && VESPER_EXPANSION4_C2.merge) VESPER_EXPANSION4_C2.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
    if (window.VESPER_EXPANSION4_C1 && VESPER_EXPANSION4_C1.merge) VESPER_EXPANSION4_C1.merge(window.VESPER_LESSONS, window.VESPER_LESSONS_ORDER);
  }
  window.__leccionIdx = 1;   /* leccion.html: esta app ya sabe cargar los bancos sola */
  var _full = false, _contentSettled = false;
  var L, ORDER;
  if (window.VESPER_LESSONS) {
    mergePacks();
    L = window.VESPER_LESSONS || {};
    ORDER = window.VESPER_LESSONS_ORDER || Object.keys(L);
    _full = _contentSettled = true;
  } else {
    L = {}; ORDER = [];
    var IDX = window.VESPER_LESSONS_INDEX;
    if (IDX && IDX.lessons) {
      (IDX.order || []).forEach(function (k) { ORDER.push(k); });
      Object.keys(IDX.lessons).forEach(function (k) {
        var o = {}, src = IDX.lessons[k];
        for (var f in src) if (f !== "t") o[f] = src[f];
        o.exercises = (src.t || []).map(function (t) { return { type: t }; });
        o._stub = true;
        L[k] = o;
      });
    }
    window.VESPER_LESSONS = L; window.VESPER_LESSONS_ORDER = ORDER;   /* vesper_path.js (rev) los lee */
  }
  var A = window.VESPER_ADAPTIVE || null;
  var PATH = window.VESPER_PATH || null;
  var DENS = window.VESPER_VOCAB_DENS || null;
  var _denCache = null;
  function densData() { if (!_denCache && DENS && DENS.build) _denCache = DENS.build(L, ORDER); return _denCache || {}; }
  var PERS = window.VESPER_PERSONA || null;
  var M = window.VESPER_MASCOT;
  var P = window.VesperProgress;
  var app = document.getElementById("app");
  /* dentro de una lección no hay pestañas: sólo la lección (ver leccion.css, TACTO) */
  if (id) document.body.classList.add("in-lesson");

  /* ---- modulos bajo demanda ----
     Para pintar el inicio y el mapa no hacen falta los examenes, la Forja, el
     paseo guiado ni la liga, y entre todos pesan ~250 KB. Llegan cuando se usan
     (el enrutador del final los pide antes de despachar) o en reposo, tras pintar
     el mapa. Cada grupo se carga en orden: level_exams completa a boss_exams. */
  var LAZY = {
    /* preguntas SIN respuestas (las califica el Worker). Nombres nuevos a
       propósito: los viejos quedan vacíos para que una copia vieja de esta app
       nunca califique contra bancos sin claves. */
    exams: ["vesper_boss_questions.js", "vesper_level_questions.js"],
    forja: ["vesper_forja.js"],
    tour: ["vesper_tour.js"],
    league: ["vesper_league.js", "vesper_league_cloud.js", "vesper_league_ui.js"],
    /* verbos conjugados, salas avanzadas y frases de ejemplo del vocabulario */
    vocab: ["vesper_vocab_more.js"],
    /* la pantalla «Aprende» como pizarrón con las patas de Vesper */
    aprende: ["vesper_aprende_pizarron.js"],
    /* los bancos de lecciones (lista en leccion.html); bajan en paralelo y
       corren en orden (ver loadOrdered) */
    content: (window.VESPER_PACKS || []).slice(),
    /* piel opcional del mapa (Configuración > Estilo del mapa = Pixel) */
    mappx: ["vesper_map_pixel.js"]
  };
  var _lazy = {};
  function loadScript(src) {
    return new Promise(function (ok, ko) {
      var el = document.createElement("script");
      el.src = src; el.onload = ok; el.onerror = ko;
      document.head.appendChild(el);
    });
  }
  /* todos a la vez, ejecutados en el orden de la lista (async=false): para
     grupos grandes, sin pagar un viaje de ida y vuelta por archivo */
  function loadOrdered(list) {
    return Promise.all(list.map(function (src) {
      return new Promise(function (ok, ko) {
        var el = document.createElement("script");
        el.src = src; el.async = false; el.onload = ok;
        el.onerror = function () { el.remove(); ko(); };   /* sin dejarlo atascado para el reintento */
        document.head.appendChild(el);
      });
    }));
  }
  function need(name) {
    if (!_lazy[name]) {
      _lazy[name] = name === "content" ? loadOrdered(LAZY.content).then(adoptContent) : LAZY[name].reduce(function (p, src) {
        return p.then(function () { return loadScript(src); });
      }, Promise.resolve());
      _lazy[name].catch(function () {
        delete _lazy[name];   /* sin red: se reintenta luego */
        /* si alcanzó a correr vesper_lessons.js, window.VESPER_LESSONS apunta a un
           banco a medias: vuelve al índice (vesper_path.js lee de ahí) */
        if (name === "content" && !_full) { window.VESPER_LESSONS = L; window.VESPER_LESSONS_ORDER = ORDER; }
      });
    }
    return _lazy[name];
  }
  /* Llegaron los bancos: se fusionan como siempre y se vuelcan en L / ORDER
     (los mismos objetos que ya tiene todo el código). */
  function adoptContent() {
    if (_full) return;
    if (!window.VESPER_LESSONS || window.VESPER_LESSONS === L) throw new Error("bancos incompletos");
    var before = hubSig();
    mergePacks();
    var F = window.VESPER_LESSONS, FO = window.VESPER_LESSONS_ORDER || Object.keys(F);
    Object.keys(L).forEach(function (k) { delete L[k]; });
    Object.keys(F).forEach(function (k) { L[k] = F[k]; });
    ORDER.length = 0;
    FO.forEach(function (k) { ORDER.push(k); });
    window.VESPER_LESSONS = L; window.VESPER_LESSONS_ORDER = ORDER;
    _full = true; _denCache = null;
    _idxStale = hubSig() !== before;
  }
  /* promesa que se cumple cuando los bancos llegaron... o fallaron (sin red) */
  function contentSettled() {
    if (_contentSettled) return Promise.resolve();
    return need("content").then(null, function () {}).then(function () { _contentSettled = true; });
  }
  function whenIdle(fn) {
    if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 4000 }); else setTimeout(fn, 1200);
  }
  /* lo opcional espera a que termine la carga: no compite con el mapa por la red */
  function afterLoad(fn) {
    if (document.readyState === "complete") whenIdle(fn);
    else window.addEventListener("load", function () { whenIdle(fn); });
  }
  /* El vocabulario extra (vesper_vocab_more.js) llega bajo demanda. Cuando llega,
     el caché de recintos se rehace para que salgan la Sala de los verbos, las
     salas nuevas y los ejemplos. Con red lenta no se cuelga: a los `wait` ms
     sigue sin él (y lo usará la próxima vez). */
  function withVocab(fn, wait) {
    /* el recinto cosecha palabras de las lecciones: primero los bancos (sin
       tope de tiempo; si no hay red sigue con lo que haya) */
    if (!_contentSettled) { contentSettled().then(function () { withVocab(fn, wait); }); return; }
    if (window.VESPER_VOCAB_MORE) { fn(); return; }
    var done = false, go = function () { if (done) return; done = true; _denCache = null; fn(); };
    need("vocab").then(go, go);
    setTimeout(go, wait || 2500);
  }

  var lesson = null, baseLesson = null, profile = (A && A.getProfile) ? A.getProfile() : null;
  /* Inmersión: a partir de B1 la lección entera (contenido Y la interfaz del
     reproductor) va en inglés. El contenido B1+ de los packs ya está escrito en
     inglés; T(es, en) elige el texto de la interfaz según el nivel de la lección. */
  var EN_UI_LEVELS = { B1: 1, B2: 1, C1: 1, C2: 1 };
  function enUI() {
    if (!lesson) return false;
    return !!EN_UI_LEVELS[String(lesson.bossLevel || lesson.examLevel || lesson.level || "").toUpperCase()];
  }
  function T(es, en) { return enUI() ? en : es; }
  var MASCOT_EN = {
    welcome: ["Ready? Let's go!", "Good to see you. Let's start!", "One short lesson and you keep growing."],
    explaining: ["Read it calmly and look at the examples.", "This is easier than it looks.", "Notice the pattern in the rule."],
    correct: ["Perfect!", "Excellent, well done!", "You've got it!"],
    incorrect: ["Almost! Read the explanation.", "Mistakes help you learn too.", "You'll get the next one."],
    milestone: ["Amazing! That's a big step.", "Brilliant work. Keep shining!"]
  };
  function enLine(state) {
    var a = MASCOT_EN[state] || MASCOT_EN.explaining;
    return a[Math.floor(Math.random() * a.length)];
  }
  var exIdx = 0, results = [], earnedXp = 0;
  var combo = 0, maxCombo = 0;   /* aciertos consecutivos dentro de la lección (Fase A) */

  function esc(s) {
    return ("" + (s == null ? "" : s)).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  /* ---- anuncios para lectores de pantalla ----
     Región viva pequeña y dedicada. Se limpia antes de escribir para que dos
     mensajes iguales seguidos ("Correcto" dos veces) sí se vuelvan a anunciar. */
  var _srEl = null;
  function announce(msg) {
    if (!msg) return;
    if (!_srEl) _srEl = document.getElementById("sr-announce");
    if (!_srEl) return;
    _srEl.textContent = "";
    setTimeout(function () { if (_srEl) _srEl.textContent = msg; }, 60);
  }

  /* show(html) es el ÚNICO punto donde se escribe la pantalla.
     Al reemplazar innerHTML el foco caía a <body>: quien usa teclado volvía al
     principio del documento en cada paso y quien usa lector de pantalla no se
     enteraba de que la pantalla había cambiado. Ahora movemos el foco al título
     de la pantalla nueva, que es lo que la anuncia. */
  function show(html) {
    app.innerHTML = html;
    window.scrollTo(0, 0);
    focusScreen();
  }
  function focusScreen() {
    var h = app.querySelector("h1, h2, [data-screen-title]");
    if (!h) h = app.querySelector(".card, .wrap") || app;
    try {
      if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
      h.focus({ preventScroll: true });
    } catch (e) { try { h.focus(); } catch (e2) {} }
    window.scrollTo(0, 0);
  }

  /* tipo de lección: "aprende" (enseña con secciones ricas) o "practica"
     (ejercita). Campo opcional en los datos: sin campo = práctica, así las
     lecciones existentes no cambian. */
  function tipoOf(l) { return (l && l.tipo === "aprende") ? "aprende" : "practica"; }
  function tipoChip(l) {
    var ap = tipoOf(l) === "aprende";
    return '<span class="tipo-chip ' + (ap ? "t-aprende" : "t-practica") + '">' + (ap ? T("Aprende", "Learn") : T("Pr&aacute;ctica", "Practice")) + '</span>';
  }

  /* ---- Embudo: medición + CTA al examen de nivel (book_placement.html) ---- */
  function track(ev, props) { try { if (window.VA) VA.track(ev, props || {}); } catch (e) {} }
  function goLead(src) {
    if (window.VA) { VA.goPlacement(src); return; }
    location.href = "book_placement.html?src=" + encodeURIComponent(src || "leccion");
  }
  /* icono de birrete (clase real / nivel) — oscuro sobre el medallón dorado */
  var CTA_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 2.5 8.2 12 12.4l9.5-4.2z"/><path d="M5.5 10v4.2c0 1.5 2.9 2.8 6.5 2.8s6.5-1.3 6.5-2.8V10"/><path d="M21.5 8.2v5.1"/></svg>';
  function placementCard(src, opts) {
    opts = opts || {};
    var t = opts.title || "¿Listo para hablar inglés de verdad?";
    var s = opts.sub || "Haz tu examen de nivel gratis y un profesor te arma un plan.";
    var cls = opts.compact ? "pcta pcta--mini" : "pcta";
    return '<button class="' + cls + '" type="button" data-cta-src="' + esc(src) + '">'
      + '<span class="pcta__ic">' + CTA_ICON + '</span>'
      + '<span class="pcta__tx"><span class="pcta__t">' + esc(t) + '</span>'
      + '<span class="pcta__s">' + esc(s) + '</span></span>'
      + '<span class="pcta__go">&rarr;</span></button>';
  }
  function bindCta() {
    each("[data-cta-src]", function (b) {
      b.onclick = function () { goLead(b.getAttribute("data-cta-src")); };
    });
  }

  function mascot(state, line, size) {
    if (window.VESPER_MASCOT && VESPER_MASCOT.render) {
      return VESPER_MASCOT.render(state, { line: (line != null ? line : undefined), size: size || "md" });
    }
    return '<div class="mascot"><img class="mascot-img" src="assets/images/virtual_class_happy_cat.png" alt="Vesper Cat">'
      + (line ? '<div class="bubble">' + esc(line) + '</div>' : '') + '</div>';
  }
  function topbar(pct, extra) {
    /* la barra era un div decorativo: sin role ni valor, quien no la ve no
       sabía cuánto le falta. Y "Salir" no decía a dónde. */
    var back = id ? "Salir de la lección y volver al mapa" : "Volver al inicio";
    /* dentro de una lección se SALE (X), fuera se vuelve (flecha) */
    var glyph = id
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
      : '&#8592;';
    /* en la app de las tiendas no hay portada: la flecha vuelve al mapa */
    var home = (window.VesperApp && VesperApp.isApp) ? 'leccion.html' : 'index.html';
    if (!id && home === 'leccion.html') back = "Volver al mapa";
    return '<div class="topbar"><a class="back" href="' + (id ? 'leccion.html' : home) + '" aria-label="' + back + '">' + glyph + '</a>'
      + '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '"'
      + ' aria-label="Progreso de la lección">'
      + '<div class="bar" style="width:' + pct + '%"></div></div>' + (extra || '') + worldSeal() + '</div>';
  }
  /* feedbackBox(ok, explanation, wrongFallback)
     - explanation: el "por que" del ejercicio (se muestra al fallar siempre y
       al acertar si la persona pidio retro explicativa: explainOnCorrect).
     - wrongFallback: texto solo-al-fallar (p.ej. "Respuesta: ...").
     - la frase de la mascota sale en el TONO elegido (VESPER_PERSONA.line). */
  /* efecto de sonido de acierto/error. Ahora delega en el módulo compartido
     VESPER_SFX (sonidos más cálidos + haptics). Conserva la firma playFx(ok)
     para no tocar las llamadas existentes desde feedbackBox. Si el módulo no
     cargó, cae a un beep WebAudio local (degradación). */
  var _actx = null;
  function playFx(ok) {
    if (window.VESPER_SFX) { try { ok ? VESPER_SFX.correct() : VESPER_SFX.wrong(); return; } catch (e) {} }
    try {
      if (window.VESPER_PREFS && !VESPER_PREFS.soundEnabled()) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      _actx = _actx || new AC();
      if (_actx.state === "suspended") { try { _actx.resume(); } catch (e) {} }
      var t = _actx.currentTime;
      var notes = ok ? [660, 990] : [300, 200];
      notes.forEach(function (f, i) {
        var o = _actx.createOscillator(), g = _actx.createGain();
        o.type = "sine"; o.frequency.value = f;
        var t0 = t + i * 0.09;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
        o.connect(g); g.connect(_actx.destination);
        o.start(t0); o.stop(t0 + 0.18);
      });
    } catch (e) {}
  }
  /* atajo seguro para disparar un cue con nombre del módulo de sonido */
  function sfx(name, arg) { try { if (window.VESPER_SFX && VESPER_SFX[name]) VESPER_SFX[name](arg); } catch (e) {} }
  /* clic suave al elegir una opción (solo si el alumno lo activó en
     Configuración → Sonido; VESPER_SFX.tap lo comprueba). La columna derecha
     de "Emparejar" no cuenta: ahí suena pair()/miss(). */
  try {
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest
        && e.target.closest('.opt, .tf-btn, .chip, .match-item[data-side="l"]');
      if (!b || b.disabled || b.classList.contains("done")) return;
      sfx("tap");
    }, true);
  } catch (e) {}
  /* icono SVG de marca por nombre, en línea (envuelto en .ei para alinear y
     escalar con el texto). "" si el set no cargó. */
  function ic(name) {
    var s = (window.VESPER_ICN && VESPER_ICN[name]) ? VESPER_ICN[name] : "";
    return s ? '<span class="ei">' + s + '</span>' : "";
  }

  /* lluvia de confeti DOM, ligera y autolimpiable. Respeta prefers-reduced-motion
     (en ese caso el CSS la oculta). n = nº de piezas. */
  /* iconos de la tarjeta de racha (mismos trazos que VESPER_ICN; en línea para
     que la tarjeta no dependa de que el set haya cargado) */
  var RS_FLAME = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2c.4 2.9-1.1 4.4-2.6 5.9C9 9.3 8 10.9 8 13a4.5 4.5 0 0 0 9 0c0-1.4-.5-2.6-1.3-3.6-.3.9-1 1.5-1.9 1.7 1-2.3.3-4.9-1.8-7.1z"/></svg>';
  var RS_STAR = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0l2.9 9.1L24 12l-9.1 2.9L12 24l-2.9-9.1L0 12l9.1-2.9z"/></svg>';
  var RS_SHIELD = '<span class="rs-ei"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8l7 2.6v5.2c0 4.7-3.1 7.6-7 9.1-3.9-1.5-7-4.4-7-9.1V5.4z"/></svg></span>';
  var RS_GEM = '<span class="rs-ei"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3h10l4 6-9 12L3 9z"/></svg></span>';

  function burstConfetti(n) {
    try {
      /* el sistema O la opción "reducir movimiento" de la app (antes sólo el sistema) */
      if (reduceMotion()) return;
      n = n || 24;
      /* la paleta de la marca: oros y cremas del lucero, no arcoíris */
      var cols = ["#C9A84C", "#f3e2ab", "#dcc173", "#f5f2eb", "#a8843d", "#e9d39a"];
      var box = document.createElement("div"); box.className = "confetti";
      var html = "", i;
      for (i = 0; i < n; i++) {
        var left = Math.round(Math.random() * 100);
        var delay = Math.round(Math.random() * 240);
        var dur = 1500 + Math.round(Math.random() * 900);
        var col = cols[i % cols.length];
        html += '<i style="left:' + left + '%;background:' + col + ';--cf-dur:' + dur
          + 'ms;animation-delay:' + delay + 'ms"></i>';
      }
      box.innerHTML = html;
      document.body.appendChild(box);
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 2900);
    } catch (e) {}
  }

  function feedbackBox(ok, explanation, wrongFallback) {
    playFx(ok);
    var state = ok ? "correct" : "incorrect";
    var line = enUI() ? enLine(state) : ((PERS && PERS.line) ? PERS.line(state) : "");
    if (!line) line = (window.VESPER_MASCOT ? VESPER_MASCOT.get(state).line : (ok ? "Bien!" : "Casi..."));
    var showExp = (PERS && PERS.explainOnCorrect) ? (!ok || PERS.explainOnCorrect()) : !ok;
    var detail = ok ? (showExp ? (explanation || "") : "") : (explanation || wrongFallback || "");
    var cat = (window.VESPER_MASCOT && VESPER_MASCOT.render)
      ? VESPER_MASCOT.render(state, { size: "sm", line: false })
      : '<img class="fb-cat" src="assets/images/virtual_class_happy_cat.png" alt="">';
    return '<div class="fbbox ' + (ok ? "ok" : "no") + '">' + cat
      + '<div><b>' + (ok ? T("¡Correcto!", "Correct!") : T("Incorrecto", "Not quite")) + '</b><div class="muted">' + esc(line) + '</div>'
      + (detail ? '<div class="explain">' + esc(detail) + '</div>' : '') + '</div></div>';
  }
  function shuffle(arr, avoid) {
    for (var k = 0; k < 10; k++) {
      for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
      if (!avoid || arr.join(" ") !== avoid.join(" ")) break;
    }
    return arr;
  }
  /* Orden en pantalla de las opciones, barajado en cada intento: sin esto,
     "toca siempre la segunda" aprobaba lecciones. Cada botón conserva su
     índice original en data-i, así que calificar (correctIndex) y mostrar
     "Era: ..." no cambian. */
  function optOrder(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return shuffle(a); }

  /* ---------- INDEX / HUB progresivo (no ?id=) ---------- */
  function toast(msg) {
    var t = byId("toast"); if (!t) return;
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 1900);
  }

  /* ---------- Mapa de mundos (HUB estilo videojuego) ---------- */
  /* la liga semanal (tier + tu puesto), tappable. Se pinta en su hueco del HUD
     cuando vesper_league.js ya llegó (se pide en reposo, tras el mapa). */
  /* emblemas de las ligas (tier_<id>.webp). El diseño final del emblema aún
     no está elegido: se reemplaza el archivo con el mismo nombre. */
  var LIGA_ART = "assets/images/league/";
  /* modo del chip, síncrono y sin lecturas de Firestore:
       "local"    liga simulada (sin sesión, o reglas viejas: status "old")
       "division" con sesión y colocación de la nube (ok/none)
     El puesto real de la división sólo se sabe cuando el cajón ya cargó la
     tabla (board(): una consulta de la división); hasta entonces el chip no
     inventa uno. */
  var _ligaChip = { mode: "local", rank: null, tier: null };
  function leagueChipLabel() {
    var LG = window.VESPER_LEAGUE, t = LG.tier();
    /* en división, el tier de la colocación (si viene de la caché de la
       sesión, vesper_league.js aún puede tener el de antes) */
    if (_ligaChip.mode === "division" && _ligaChip.tier != null && LG.TIERS && LG.TIERS[_ligaChip.tier])
      t = { idx: _ligaChip.tier, id: LG.TIERS[_ligaChip.tier].id, name: LG.TIERS[_ligaChip.tier].name, icon: LG.TIERS[_ligaChip.tier].icon };
    var tn = t.name.replace(/^Liga\s+/, "");
    var C = window.VESPER_LEAGUE_CLOUD, signed = !!(C && C.signedIn && C.signedIn());
    if (_ligaChip.mode === "division") {
      var r = _ligaChip.rank;
      return { tier: t, name: tn, rank: r, sub: "alumnos y práctica",
        aria: "Liga " + tn + ": tu división con alumnos de Vesper y rivales de práctica. "
          + (r ? "Vas " + r + "º. Abrir la liga" : "Abrir para ver tu puesto") };
    }
    var lr = LG.myRank();
    return { tier: t, name: tn, rank: lr, sub: "práctica",
      aria: "Liga de práctica " + tn + (signed ? "" : ", sin sesión") + ": compites con rivales de práctica. Vas " + lr + "º. Abrir la liga" };
  }
  function paintLeagueChip() {
    var LG = window.VESPER_LEAGUE, UI = window.VESPER_LEAGUE_UI;
    if (!LG || !LG.tier) return;
    var L = leagueChipLabel();
    var art = UI ? UI.tierArt(L.tier, { tierArt: LIGA_ART }) : (window.VESPER_ICN ? VESPER_ICN.tier(L.tier.id) : (L.tier.icon || ""));
    try {
      var a = byId("leagueTile"), cvl = !!(a && a.hasAttribute("data-cv"));   /* camino vivo: dato suelto */
      if (a && a.tagName !== "A") {
        var slot = a;
        a = document.createElement("a");
        a.id = "leagueTile";
        if (cvl) a.setAttribute("data-cv", "1");
        a.className = cvl ? "cv-dato cv-dato--liga" : "hstat hstat--link hstat--liga"; a.href = "liga.html";   /* sin JS: la página aparte */
        a.setAttribute("aria-haspopup", "dialog");
        a.onclick = function (e) { e.preventDefault(); openDrawer("liga", headsPos().side, _hubLevel, a); };
        slot.replaceWith(a);
      }
      if (a && cvl) {
        a.setAttribute("aria-label", L.aria);
        a.title = L.aria;
        a.innerHTML = '<span class="cv-dato__liga" aria-hidden="true">' + art + '</span><span aria-hidden="true">' + esc(L.name)
          + (L.rank ? ' <small class="cv-dato__rk">' + L.rank + 'º</small>' : '') + '</span>';
      } else if (a) {
        a.setAttribute("aria-label", L.aria);
        a.title = L.aria;
        a.innerHTML = '<span class="hstat__ic hstat__ic--badge" aria-hidden="true">' + art + '</span>'
          + '<span class="hstat__tx" aria-hidden="true">' + (L.rank
              ? '<span class="hstat__v">' + L.rank + 'º</span><span class="hstat__l">' + esc(L.name) + '</span><span class="hstat__sub">' + L.sub + '</span>'
              : '<span class="hstat__v">' + esc(L.name) + '</span><span class="hstat__l">ver tu puesto</span><span class="hstat__sub">' + L.sub + '</span>')
          + '</span>';
      }
    } catch (e) {}
    /* la burbuja: el emblema de tu liga y tu puesto como globito */
    try {
      var hb = document.querySelector('#vheads [data-tab="liga"]');
      if (hb) {
        hb.setAttribute("aria-label", L.aria);
        var ic = hb.querySelector(".vhead__ic"); if (ic) ic.innerHTML = art;
        var em = hb.querySelector("em.vhead__rk");
        if (L.rank) {
          if (!em) { em = document.createElement("em"); em.className = "vhead__rk"; em.setAttribute("aria-hidden", "true"); hb.appendChild(em); }
          em.textContent = L.rank + "º";
        } else if (em) em.remove();
      }
    } catch (e) {}
  }
  function fillLeagueTile() {
    if (!window.VESPER_LEAGUE || !VESPER_LEAGUE.tier) return;
    paintLeagueChip();
    /* con sesión: ¿hay división en la nube? fetchPlacement sale de
       sessionStorage (3 h) o reusa la lectura que ya hizo vesper_league_cloud.js
       al iniciar sesión. La sesión de Firebase llega tarde: se espera un poco. */
    var C = window.VESPER_LEAGUE_CLOUD, tries = 0;
    if (!C || !C.available || !C.available()) return;
    (function attempt() {
      if (!C.signedIn()) { if (tries++ < 8) setTimeout(attempt, 500); return; }
      C.fetchPlacement().then(function (p) {
        if (!p || (p.status !== "ok" && p.status !== "none")) return;
        if (_ligaChip.mode !== "division" || _ligaChip.tier !== p.tier) { _ligaChip.mode = "division"; _ligaChip.tier = p.tier; paintLeagueChip(); }
      }, function () {});
    })();
  }
  /* croquetas en el mapa; tocarlas abre la tienda (antes solo se llegaba
     desde Configuración) */
  function croqLink(cv) {
    var E = window.VESPER_ECONOMY; if (!E || !E.croq) return "";
    var ICN = window.VESPER_ICN, n = E.croq(), g = E.gems ? E.gems() : 0;
    var lab = n + " croqueta" + (n === 1 ? "" : "s") + " y " + g + " gema" + (g === 1 ? "" : "s") + ". Abrir la tienda";
    var paw = ICN && ICN.paw ? ICN.paw : "";
    if (cv) return '<a class="cv-dato cv-dato--croq" href="tienda.html" title="' + esc(lab) + '" aria-label="' + esc(lab) + '">' + paw
      + '<span aria-hidden="true">' + n + ' <small>croquetas</small></span></a>';
    return '<a class="hstat hstat--link hstat--croq" href="tienda.html" title="' + esc(lab) + '" aria-label="' + esc(lab) + '"><span class="hstat__ic" aria-hidden="true">' + paw + '</span>'
      + '<span class="hstat__tx" aria-hidden="true"><span class="hstat__v">' + n + '</span><span class="hstat__l">Croquetas</span></span></a>';
  }
  function hudHtml(st, dg, hello, info) {
    info = info || {};
    /* tarjetas de estadística (icono de marca + valor + etiqueta) */
    var tiles = '<div class="hstat"><span class="hstat__ic">' + HUB_ICN.flame + '</span>'
      + '<span class="hstat__tx"><span class="hstat__v">' + (st.streak || 0) + '</span><span class="hstat__l">Racha</span></span></div>'
      + '<div class="hstat"><span class="hstat__ic">' + HUB_ICN.star + '</span>'
      + '<span class="hstat__tx"><span class="hstat__v">' + (st.xp || 0) + '</span><span class="hstat__l">XP</span></span></div>';
    tiles += croqLink(false);
    /* en lugar de la meta diaria: la liga semanal (tier + tu puesto), tappable */
    /* La liga compite contra rivales simulados: antes de la primera lección
       el "15º Bronce" solo confundía. Sale cuando ya hay XP. */
    if ((st.xp || 0) > 0) tiles += '<span id="leagueTile" hidden></span>';
    /* escudos DISPONIBLES (los gastados ya no cuentan; vesper_progress.js 2026-11-12) */
    var shLeft = (st.shieldsLeft != null) ? st.shieldsLeft : (st.shields || 0);
    if (shLeft) {
      tiles += '<div class="hstat"><span class="hstat__ic">' + HUB_ICN.shield + '</span>'
        + '<span class="hstat__tx"><span class="hstat__v">' + shLeft + '</span><span class="hstat__l">Escudos</span></span></div>';
    }
    var idLine = info.band
      ? '<span class="hub-lvl">Nivel ' + esc(info.band) + (info.bandTag ? ' · ' + esc(info.bandTag) : '') + '</span>'
      : '<p class="hub-sub">Elige tu aventura, paso a paso.</p>';
    var hv = currentLook();   /* su Vesper de verdad, para el botón del guardarropa */
    /* Cabecera ligera (2026-10-30). El dueño: "está muy cargada, la gente no
       va a entender cómo funciona". Tenía saludo + gato + cuatro botones +
       píldora de nivel + chip de nube + tres tarjetas: diez cosas antes de la
       lección. Ahora son tres renglones. Lo que se fue no se perdió:
       el chat ya flota abajo a la derecha, Ajustes vive en el dock, y el
       guardarropa ES el retrato (con su pincel, para que se lea que se toca).
       La nube calla cuando todo va bien: el chip sólo se ve si hay problema. */
    return '<header class="hub-hero hub-hero--lite">'
      + '<div class="hub-hero__top">'
      + '<a class="hub-me" href="configuracion.html#apariencia" aria-label="Vestir a Vesper" title="Vestir a Vesper">'
      + '<img src="' + hv.src + '" alt="" decoding="async"' + (hv.animal ? '' : ' class="is-tinted"') + '>'
      + '<span class="hub-me__pen" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg></span></a>'
      + '<div class="hub-hero__id"><h1 class="hub-hello">' + esc(hello) + '</h1>'
      + '<div class="hub-idrow">' + idLine + '<span class="hub-sync" id="syncSlot"></span></div></div>'
      + '<button class="hub-ic" id="searchToggle" type="button" aria-label="Buscar lecciones" aria-controls="hubSearch" aria-expanded="false" title="Buscar">' + HUB_ICN.search + '</button>'
      + '</div>'
      + '<div class="hub-stats3">' + tiles + '</div>'
      + '</header>';
  }

  /* cada mundo (nivel) = ilustración + nombre + identidad temática (acento, atmósfera, partículas)
     + jefe (Guardián del mundo: examen mixto que abre el siguiente nivel). */
  var WORLD_THEME = {
    A1: { file: "assets/images/map/banner_a1.jpg",           worldName: "El Hogar",             accent:"#C07A33", accentInk:"#8f5722", accentSoft:"rgba(192,122,51,.15)", glow:"rgba(192,122,51,.40)", ambientName:"hearth",    ambientN:7,  mapN:3, boss:{ name:"El Centinela del Hogar",  pass:85 }, biome:["cottage","bush","lantern","pine","bush"] },
    A2: { file: "assets/images/map/banner_a2.jpg",           worldName: "El Sendero",           accent:"#5E8A4E", accentInk:"#3f6234", accentSoft:"rgba(94,138,78,.15)",  glow:"rgba(94,138,78,.38)",  ambientName:"trail",     ambientN:7,  mapN:4, boss:{ name:"El Guardián del Sendero", pass:85 }, biome:["pine","pine","bush","mushroom","fern"] },
    B1: { file: "assets/images/map/banner_b1.jpg",           worldName: "El Horizonte",         accent:"#3D86B0", accentInk:"#2b607f", accentSoft:"rgba(61,134,176,.15)", glow:"rgba(61,134,176,.34)", ambientName:"skyline",   ambientN:9,  mapN:3, boss:{ name:"El Vigía del Horizonte",  pass:85 }, biome:["building","building","lamp","tower","rock"] },
    B2: { file: "assets/images/map/banner_b2.jpg",           worldName: "La Torre",             accent:"#A8762E", accentInk:"#7a5520", accentSoft:"rgba(168,118,46,.15)", glow:"rgba(168,118,46,.42)", ambientName:"ascent",    ambientN:6,  mapN:3, boss:{ name:"El Heraldo de la Torre",  pass:88 }, biome:["crag","rock","crag","banner","pine"] },
    C1: { file: "assets/images/map/banner_c1.jpg",           worldName: "El Firmamento",        accent:"#6A5FA8", accentInk:"#4c4383", accentSoft:"rgba(106,95,168,.16)", glow:"rgba(106,95,168,.40)", ambientName:"starfield", ambientN:10, mapN:6, boss:{ name:"El Custodio del Firmamento", pass:90 }, biome:["star4","planet","crystal","star4"] },
    C2: { file: "assets/images/map/banner_c2.jpg",           worldName: "El Castillo del Saber",accent:"#3FA08A", accentInk:"#2b7061", accentSoft:"rgba(63,160,138,.16)", glow:"rgba(63,160,138,.36)", ambientName:"aurora",    ambientN:7,  mapN:2, boss:{ name:"El Soberano del Saber",   pass:92 }, biome:["spire","banner","crystal","pine"] }
  };
  /* Fondo del relieve de la isla. Es la lámina de tema (una foto suave que sólo
     se ve al 20 % y enmascarada), NO el banner: si ambos comparten archivo, la
     misma imagen sale dos veces en la pantalla. */
  var WORLD_TERRAIN = {
    A1: "assets/images/lessons/theme_home.jpg",   A2: "assets/images/lessons/theme_nature.jpg",
    B1: "assets/images/lessons/theme_city.jpg",   B2: "assets/images/lessons/theme_business.jpg",
    C1: "assets/images/lessons/theme_space.jpg",  C2: "assets/images/lessons/theme_fantasy.jpg"
  };
  var WORLD_TAG = { A1: "Principiante", A2: "Básico", B1: "Intermedio", B2: "Intermedio alto", C1: "Avanzado", C2: "Maestría" };
  /* nombre corto de mundo para la cinta selectora (C2 abreviado para no desbordar) */
  var WORLD_SHORT = { A1: "El Hogar", A2: "El Sendero", B1: "El Horizonte", B2: "La Torre", C1: "El Firmamento", C2: "El Castillo" };
  /* iconos SVG de marca para el hero (estadísticas + acciones) — sin emojis */
  var HUB_ICN = {
    flame:  '<svg class="ic-flame" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2c.4 2.9-1.1 4.4-2.6 5.9C9 9.3 8 10.9 8 13a4.5 4.5 0 0 0 9 0c0-1.4-.5-2.6-1.3-3.6-.3.9-1 1.5-1.9 1.7 1-2.3.3-4.9-1.8-7.1z"/><path class="ic-flame__core" d="M12 12.4c-1 .6-1.5 1.5-1.5 2.5a1.8 1.8 0 0 0 3.6 0c0-.8-.4-1.5-1.1-2-.2.5-.6.8-1 .9.3-.5.3-.9 0-1.3z" fill="#fff" opacity=".5"/></svg>',
    star:   '<svg class="ic-star" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.4l2.5 5 5.5.6-4.1 3.7 1.1 5.4L12 16.9l-5 2.6 1.1-5.4-4.1-3.7 5.5-.6z"/><circle class="ic-star__tw" cx="18.6" cy="5.8" r="1.5" fill="#fff"/></svg>',
    shield: '<svg class="ic-shield" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l7 2.6v5.4c0 4.9-3.2 7.9-7 9.5-3.8-1.6-7-4.6-7-9.5V5.1z"/><path class="ic-shield__gl" d="M8.6 7.2l3-1.1M8.2 9.8l5-1.9" stroke="#fff" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="0"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    chat:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.2 7.7L3 21l1.9-5.6A8.5 8.5 0 1 1 21 11.5z"/></svg>',
    gear:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 13a7.7 7.7 0 0 0 0-2l2-1.5-2-3.4-2.3 1a7.7 7.7 0 0 0-1.7-1l-.4-2.5h-4l-.4 2.5a7.7 7.7 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7.7 7.7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7.7 7.7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.7 7.7 0 0 0 1.7-1l2.3 1 2-3.4z"/></svg>'
  };
  /* ===== Iconos de logros (2026-11) ==========================================
     Glifos propios de Vesper: el gato (huella, cabeza, ojo, garra, corbata),
     el lucero de la tarde (estrellas, luna) y los seis mundos del mapa. Van en
     color de tinta sobre el medallón (bronce/plata/oro) y en oro sobre el
     medallón legendario. Se arman con piezas reutilizables. */
  var ACH_ICON = (function () {
    var F = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">';
    var S = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    var E = '</svg>';
    var PAW = '<ellipse cx="6.6" cy="11" rx="1.7" ry="2.2"/><ellipse cx="10" cy="8" rx="1.8" ry="2.4"/><ellipse cx="14" cy="8" rx="1.8" ry="2.4"/><ellipse cx="17.4" cy="11" rx="1.7" ry="2.2"/><path d="M12 12.4c-2.5 0-4.4 1.9-4.4 3.9 0 1.5 1.1 2.5 2.6 2.5.9 0 1.4-.4 1.8-.4s.9.4 1.8.4c1.5 0 2.6-1 2.6-2.5 0-2-1.9-3.9-4.4-3.9z"/>';
    var HEAD = 'M4.6 3.2l4 3.6a8.6 8.6 0 0 1 6.8 0l4-3.6.7 6.6c.5.9.8 2 .8 3.2 0 4.3-3.9 7.6-8.9 7.6S3.1 17.3 3.1 13c0-1.2.3-2.3.8-3.2z';
    var FLAME = 'M13 2c.4 2.9-1.1 4.4-2.6 5.9C9 9.3 8 10.9 8 13a4.5 4.5 0 0 0 9 0c0-1.4-.5-2.6-1.3-3.6-.3.9-1 1.5-1.9 1.7 1-2.3.3-4.9-1.8-7.1z';
    var CATFLAME = 'M12 21c-3.6 0-6.2-2.6-6.2-6 0-2.3 1-4 2.1-5.6L7.4 3.6l3.4 2.9h2.4l3.4-2.9-.5 5.8c1.1 1.6 2.1 3.3 2.1 5.6 0 3.4-2.6 6-6.2 6zM12 18.6c-1.5 0-2.6-1-2.6-2.4 0-1.3.9-2.3 2.6-4 1.7 1.7 2.6 2.7 2.6 4 0 1.4-1.1 2.4-2.6 2.4z';
    var STAR5 = 'M12 3.4l2.5 5 5.5.6-4.1 3.7 1.1 5.4L12 16.9l-5 2.6 1.1-5.4-4.1-3.7 5.5-.6z';
    var ANVIL = 'M4 7h14c.3 1.8 1.6 2.8 3 3v1.3c-3 .2-4.8 1.6-5.3 3.7H9.3C8.8 13 7.5 11.7 5.6 11.3V9.2H4zM10 15h4v2h-4zM8 17h8l1.2 3.2H6.8z';
    var TROPHY = '<path d="M7 4.5h10v4a5 5 0 0 1-10 0z"/><path d="M7 6.2H4.6v1.4A3.4 3.4 0 0 0 8 11M17 6.2h2.4v1.4A3.4 3.4 0 0 1 16 11"/><path d="M12 13.5v2.7M9 20h6M10.2 20l.5-3.8h2.6l.5 3.8"/>';
    /* pieza colocada: translate + escala (+giro) alrededor de su centro (cx,cy) */
    function at(inner, x, y, sc, rot, cx, cy) {
      return '<g transform="translate(' + x + ' ' + y + ')' + (rot ? ' rotate(' + rot + ')' : '') + ' scale(' + sc + ') translate(' + (-(cx == null ? 12 : cx)) + ' ' + (-(cy == null ? 12.2 : cy)) + ')">' + inner + '</g>';
    }
    function paw(x, y, sc, rot) { return at(PAW, x, y, sc, rot); }
    function spark(x, y, r) {
      var k = r * 0.32;
      return '<path d="M' + x + ' ' + (y - r) + 'L' + (x + k) + ' ' + (y - k) + 'L' + (x + r) + ' ' + y + 'L' + (x + k) + ' ' + (y + k) + 'L' + x + ' ' + (y + r) + 'L' + (x - k) + ' ' + (y + k) + 'L' + (x - r) + ' ' + y + 'L' + (x - k) + ' ' + (y - k) + 'Z"/>';
    }
    var FILLED = ' fill="currentColor" stroke="none"';
    function leaf(x, y, rot) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="1.5" ry=".8" transform="rotate(' + rot + ' ' + x + ' ' + y + ')"/>'; }
    return {
      /* --- El sendero --- */
      "first-lesson": F + PAW + E,
      "lessons-5": F + paw(8.2, 16.2, .55, -18) + paw(15.6, 7.6, .55, 14) + E,
      "lessons-10": F + '<path fill-rule="evenodd" d="' + HEAD + 'M7.3 12.6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0zM13.3 12.6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0zM11 15.4h2l-1 1.1z"/><ellipse cx="9.2" cy="12.9" rx=".6" ry=".95"/><ellipse cx="15.2" cy="12.9" rx=".6" ry=".95"/>' + E,
      "lessons-25": S + '<path d="M4 20.6c4.2-.4 6.8-2.3 5.9-5.3-.9-3 2.4-4.6 5.3-5.1" stroke-dasharray="2.4 2.3"/><g' + FILLED + '>' + paw(17.8, 7, .52, 22) + '</g>' + E,
      "lessons-50": S + '<path d="M12 2.6c2.7 1.5 4.1 4.4 4.1 7.8 0 1.4-.3 2.6-.5 3.4H8.4c-.2-.8-.5-2-.5-3.4 0-3.4 1.4-6.3 4.1-7.8z"/><path d="M8.5 13.6 6.4 16.2l3 .3M15.5 13.6l2.1 2.6-3 .3M10.4 17.3v2.4M13.6 17.3v2.4"/><g' + FILLED + '>' + at('<path d="' + HEAD + '"/>', 12, 9.4, .25) + '</g>' + E,
      "lessons-100": F + '<path d="M7.2 19.8C3.9 17.4 2.9 12.8 4.9 8.4M16.8 19.8c3.3-2.4 4.3-7 2.3-11.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
        + leaf(5.4, 17.6, -55) + leaf(3.9, 14.4, -80) + leaf(3.7, 11.1, 75) + leaf(18.6, 17.6, 55) + leaf(20.1, 14.4, 80) + leaf(20.3, 11.1, -75)
        + paw(12, 12.6, .56) + E,
      "lessons-200": F + '<path d="M4.6 8.8l3 2.6L12 5.6l4.4 5.8 3-2.6-1.4 6.6H6z"/><circle cx="4.6" cy="7.9" r="1.2"/><circle cx="12" cy="4.6" r="1.2"/><circle cx="19.4" cy="7.9" r="1.2"/>' + paw(12, 19.1, .4) + E,
      /* --- La llama --- */
      "streak-3": F + at('<path d="' + FLAME + '"/>', 12, 13, 1.02, 0, 12.5, 10) + spark(5.4, 6.6, 2.2) + spark(18.8, 5.4, 1.7) + E,
      "streak-7": F + at('<path fill-rule="evenodd" d="' + CATFLAME + '"/>', 12, 12, 1.12, 0, 12, 12.3) + E,
      "streak-14": F + at('<path d="' + FLAME + '"/>', 7.4, 13.4, .84, 0, 12.5, 10) + at('<path d="' + FLAME + '"/>', 16.6, 11, .92, 0, 12.5, 10) + E,
      "streak-30": S + '<rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M4 9.6h16M8 3.4v4M16 3.4v4"/><g' + FILLED + '>' + paw(12, 15.2, .44) + '</g>' + E,
      "streak-100": F + at('<path fill-rule="evenodd" d="' + CATFLAME + '"/>', 12, 13.6, .82, 0, 12, 12.3) + spark(4.6, 5.6, 2.1) + spark(19.4, 5.6, 2.1) + spark(20, 15, 1.3) + spark(4, 15, 1.3) + E,
      "shield-3": S + '<path d="M12 2.8l7 2.6v5.3c0 4.7-3.1 7.7-7 9.4-3.9-1.7-7-4.7-7-9.4V5.4z"/><g' + FILLED + '>' + paw(12, 11.4, .5) + '</g>' + E,
      /* --- Garra precisa --- */
      "perfect": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.7"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>',
      "perfect-10": F + '<path fill-rule="evenodd" d="M2.5 12C5 7.6 8.3 5.5 12 5.5s7 2.1 9.5 6.5c-2.5 4.4-5.8 6.5-9.5 6.5S5 16.4 2.5 12zM7.9 12a4.1 4.1 0 1 0 8.2 0a4.1 4.1 0 1 0-8.2 0z"/><path d="M12 8.4c.9 1.1 1.3 2.3 1.3 3.6s-.4 2.5-1.3 3.6c-.9-1.1-1.3-2.3-1.3-3.6s.4-2.5 1.3-3.6z"/>' + E,
      "perfect-50": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M5.4 4.4c2.6 3.4 4 7.8 4.3 14.6"/><path d="M10.6 3.4c2.5 3.6 3.8 8.2 3.8 16.2"/><path d="M15.8 4.6c2.2 3.3 3.2 7.2 3 13.2"/></svg>',
      "combo-5": F + at('<path fill-rule="evenodd" d="' + HEAD + 'M7.3 12.6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0zM13.3 12.6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0z"/>', 9.4, 12.6, .7) + '<path d="M17.4 9.4a4.6 4.6 0 0 1 0 6.4M20 7.2a8 8 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' + E,
      "combo-10": F + '<path d="M13.8 2.5 5.6 13.6h5.3l-1.4 7.9 8.3-11.3h-5.3z"/>' + spark(19.2, 5, 1.8) + spark(5, 19.4, 1.4) + E,
      /* --- Constancia --- */
      "goal-met": S + '<path d="M6 21V3.5"/><path d="M6.6 4h11.2l-2.6 3.8 2.6 3.8H6.6z" fill="currentColor"/>' + E,
      "goal-7": F + '<circle cx="12" cy="3.8" r="1.3"/><circle cx="18.4" cy="6.9" r="1.3"/><circle cx="20" cy="13.8" r="1.3"/><circle cx="15.6" cy="19.4" r="1.3"/><circle cx="8.4" cy="19.4" r="1.3"/><circle cx="4" cy="13.8" r="1.3"/><circle cx="5.6" cy="6.9" r="1.3"/><path d="M8.4 12.2l2.5 2.5 4.7-5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>' + E,
      "goal-30": F + at('<path d="' + HEAD + '"/>', 12, 6.9, .5) + '<path d="M8.3 21c-.6-3.6.3-7.2 2.5-9.6h2.4c2.2 2.4 3.1 6 2.5 9.6z"/><path d="M15.2 20.4c2.8.3 4.4-1.3 3.9-3.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' + E,
      "day-5": S + '<circle cx="12" cy="13.6" r="7"/><path d="M10 2.8h4M12 2.8v3.8M18.2 6.6l1.4-1.4"/><path d="M12 13.6V9.6M12 13.6l2.6 1.6"/>' + E,
      "days-15": F + '<path fill-rule="evenodd" d="M4.5 11.2 12 4.6l7.5 6.6V20a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1zM10.3 21v-4.4a1.7 1.7 0 0 1 3.4 0V21z"/><path d="M5.3 9.9 5.5 5.2l3.4 2.6zM18.7 9.9l-.2-4.7-3.4 2.6z"/>' + E,
      /* --- Estrellas --- */
      "xp-100": F + '<path d="M11 3.5c.7 4.8 3.2 7.3 8 8-4.8.7-7.3 3.2-8 8-.7-4.8-3.2-7.3-8-8 4.8-.7 7.3-3.2 8-8z"/>' + spark(19.2, 18.8, 1.7) + spark(19.4, 4.6, 1.2) + E,
      "xp-1000": F + at('<path d="' + STAR5 + '"/>', 12, 9.4, .74, 0, 12, 11.5) + '<path d="M2.8 19.6c3-2.4 6.1-2.4 9.2 0s6.1 2.4 9.2 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' + E,
      "xp-5000": F + '<path d="M4.5 13 6 4l3.2 4h5.6L18 4l1.5 9-7.5 6.5z" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" opacity=".75"/><circle cx="6" cy="4" r="1.6"/><circle cx="18" cy="4" r="1.6"/><circle cx="9.2" cy="8" r="1.1"/><circle cx="14.8" cy="8" r="1.1"/><circle cx="4.5" cy="13" r="1.3"/><circle cx="19.5" cy="13" r="1.3"/><circle cx="12" cy="19.5" r="1.5"/>' + spark(9.6, 12.6, 1.3) + spark(14.4, 12.6, 1.3) + E,
      "xp-20000": F + '<path d="M19.6 15.2A8.4 8.4 0 1 1 9.4 3.6a6.8 6.8 0 0 0 10.2 11.6z"/>' + at('<path d="' + STAR5 + '"/>', 17.4, 6.4, .42, 0, 12, 11.5) + spark(21, 11, 1.2) + E,
      /* --- Mundos y exámenes --- */
      "boss-A1": F + '<path fill-rule="evenodd" d="M3.4 11.6 12 4l8.6 7.6h-2.2v8.9H5.6v-8.9zM12 18.3l-2.6-2.5a1.6 1.6 0 0 1 2.6-1.9 1.6 1.6 0 0 1 2.6 1.9z"/><path d="M15.4 5.2h2.4v3.6l-2.4-2.1z"/>' + E,
      "boss-A2": F + '<path d="M11 3h2v17.2h-2zM13 5h6.4l2 2.1-2 2.1H13zM11 10.6H4.6l-2 2.1 2 2.1H11zM7 20h10v1.7H7z"/>' + E,
      "boss-B1": F + '<path d="M6 16.2a6 6 0 0 1 12 0z"/><path d="M12 4.4V7M4.6 8.6l1.8 1.8M19.4 8.6l-1.8 1.8M2.5 16.2h2M19.5 16.2h2M3 19.6h18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' + E,
      "boss-B2": F + '<path fill-rule="evenodd" d="M6 3.6h2.4v1.8H10V3.6h4v1.8h1.6V3.6H18v4.2l-1.5 1.4V21h-9V9.2L6 7.8zM10.6 13.2a1.4 1.4 0 0 1 2.8 0v2.6h-2.8zM10.2 21v-2.4a1.8 1.8 0 0 1 3.6 0V21z"/>' + E,
      "boss-C1": F + '<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="9.6" ry="3" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(-18 12 12)"/>' + spark(19.2, 4.4, 1.8) + spark(4.6, 19.2, 1.3) + E,
      "boss-C2": F + '<path fill-rule="evenodd" d="M3 21V8.5h1.4V10h1.3V8.5h1.4V10h1.3V8.5h.4V12h.8V5.8h1v1.4h.8V5.8h1.2v1.4h.8V5.8h1V12h.8V8.5h.4V10h1.3V8.5h1.4V10h1.3V8.5H21V21zM10.3 21v-2.8a1.7 1.7 0 0 1 3.4 0V21zM5.2 13h1.4v2.4H5.2zM17.4 13h1.4v2.4h-1.4z"/><path d="M11.75 2h.5v3.8h-.5zM12.25 2.1h3.4l-1 1.15 1 1.15h-3.4z"/>' + E,
      "boss-perfect": S + '<path d="M4.5 3.5l9.8 9.8M19.5 3.5l-9.8 9.8M12.6 16.2l3.6-3.6M7.8 12.6l3.6 3.6M15.3 15.3 19 19M8.7 15.3 5 19"/><circle cx="19.5" cy="19.5" r="1.1" fill="currentColor"/><circle cx="4.5" cy="19.5" r="1.1" fill="currentColor"/>' + E,
      "exam-1": S + '<rect x="4" y="3.5" width="15" height="12.5" rx="1.6"/><path d="M7.5 7.4h8M7.5 10.4h5"/><g' + FILLED + '>' + at('<path d="' + HEAD + '"/>', 15.8, 16.6, .36) + '<path d="M13.6 19.2l-.7 2.6 2.1-1 2 1-.6-2.6z"/></g>' + E,
      "exam-3": S + '<circle cx="12" cy="12" r="8.4"/><ellipse cx="12" cy="12" rx="3.6" ry="8.4"/><path d="M3.6 12h16.8M5 7.6h14M5 16.4h14"/>' + E,
      "exam-adv": F + '<path d="M12 4 22 8.6 12 13.2 2 8.6z"/><path d="M6.4 10.9v3.9c0 1.7 2.5 3.1 5.6 3.1s5.6-1.4 5.6-3.1v-3.9L12 13.5z"/><path d="M20 9.4v5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="20" cy="15.4" r="1.1"/>' + E,
      /* --- Forja y maestría --- */
      "master-1": S + TROPHY + E,
      "master-5": S + TROPHY + '<g' + FILLED + '>' + at('<path d="' + STAR5 + '"/>', 12, 8.4, .3, 0, 12, 11.5) + '</g>' + spark(3, 3.6, 1.4).replace('<path', '<path' + FILLED) + spark(21, 3.6, 1.4).replace('<path', '<path' + FILLED) + E,
      "forja-1": F + '<path d="' + ANVIL + '"/>' + E,
      "forja-10": F + '<rect x="3.6" y="5.6" width="10.4" height="5.2" rx="1.1" transform="rotate(-45 8.8 8.2)"/><path d="M11 10.6l8.6 8.6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' + E,
      "forja-50": F + at('<path d="' + ANVIL + '"/>', 12, 14.8, .86, 0, 12.5, 13.6) + '<path d="M12 2.6v2.6M7 3.8l1.4 2M17 3.8l-1.4 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' + E,
      /* --- Secretos de Vesper --- */
      "night-owl": F + '<path fill-rule="evenodd" d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM6.6 12.6c.7-1.3 1.5-1.9 2.4-1.9s1.7.6 2.4 1.9c-.7 1.3-1.5 1.9-2.4 1.9s-1.7-.6-2.4-1.9zM12.6 12.6c.7-1.3 1.5-1.9 2.4-1.9s1.7.6 2.4 1.9c-.7 1.3-1.5 1.9-2.4 1.9s-1.7-.6-2.4-1.9zM8.5 6.6l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4zM15.5 5.6l.3.7.7.3-.7.3-.3.7-.3-.7-.7-.3.7-.3z"/><path d="M9 11.3c.25.4.35.8.35 1.3s-.1.9-.35 1.3c-.25-.4-.35-.8-.35-1.3s.1-.9.35-1.3zM15 11.3c.25.4.35.8.35 1.3s-.1.9-.35 1.3c-.25-.4-.35-.8-.35-1.3s.1-.9.35-1.3z"/>' + E,
      "early-bird": F + '<path d="M7 18.6a5 5 0 0 1 10 0z"/><path d="M3 18.6h18M12 9.6v1.8M6.6 11.8l1.2 1.2M17.4 11.8l-1.2 1.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' + spark(18.4, 5, 2.4) + E,
      "weekend": F + at('<path d="' + HEAD + '"/>', 9, 14.4, .62) + '<path d="M14.4 3.6h4.4l-4.4 4.8h4.4M18.6 10.2h2.6l-2.6 2.8h2.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' + E,
      "comeback": F + '<path d="M12 20.6 4.6 13.4C2.5 11.3 2.6 8.1 4.9 6.4c2-1.5 4.8-1 6.3 1l.8.9.8-.9c1.5-2 4.3-2.5 6.3-1 2.3 1.7 2.4 4.9.3 7z"/><path d="M4.3 7.6 4 2.9l3.7 2.5zM19.7 7.6l.3-4.7-3.7 2.5z"/>' + E,
      "styled": F + at('<path d="M10 3.4h4l-.6 2.7h-2.8zM10.6 6.1h2.8l1.8 10.4L12 20.6l-3.2-4.1z"/><path d="M6.6 3.2l3.2 2.8M17.4 3.2l-3.2 2.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>', 12, 12.2, 1.15, 0, 12, 12) + E,
      /* maestría dinámica y respaldo */
      "trophy": S + TROPHY + E,
      "secret": S + '<path d="M9.2 9a2.9 2.9 0 1 1 4.3 2.5c-.9.5-1.5 1.2-1.5 2.2v.6"/><circle cx="12" cy="17.6" r="1.1" fill="currentColor" stroke="none"/>' + E,
      "_default": F + '<path d="' + STAR5 + '"/>' + E
    };
  })();
  function achIcon(id) {
    if (id && id.indexOf("master:") === 0) return ACH_ICON.trophy;
    return ACH_ICON[id] || ACH_ICON._default;
  }
  var WORLD_UMBRAL = { A1: "Umbral del Hogar", A2: "Mojón del Sendero", B1: "Arco del Horizonte", B2: "Pórtico de la Torre", C1: "Portal del Firmamento", C2: "Sello del Castillo" };
  var BOSS_AVATAR = "assets/images/mascot/vesper_cat.png";
  /* ¿está desbloqueado este cosmético? (fail-open si no hay VESPER_COSMETICS) */
  function unlockedCos(kind, id) {
    try {
      if (window.VESPER_COSMETICS && VESPER_COSMETICS.isUnlocked) return !!VESPER_COSMETICS.isUnlocked(kind, id);
    } catch (e) {}
    return true;
  }
  /* Aspecto del gato del mapa: pelaje + accesorio en UNA sola imagen ya
     horneada (VESPER_THEME.look). Antes se superponía el SVG del accesorio
     sobre el PNG y, por bien calibrado que estuviera, se leía pegado encima:
     el sombrero flotaba sobre la melena del león en vez de hundirse en ella.
     Devuelve {src, svg, animal, pelaje}: animal=true cuando NO es el Vesper
     clásico, que es lo que decide si recibe el tinte de color (--vc-filter).
     Respeta los bloqueos: lo no desbloqueado no se pinta. */
  function currentLook() {
    try {
      if (window.VESPER_THEME && VESPER_THEME.get && VESPER_THEME.look) {
        var st = VESPER_THEME.get();
        var pel = (st.pelaje && st.pelaje !== "classic" && unlockedCos("pelaje", st.pelaje)) ? st.pelaje : "classic";
        var acc = (st.accessory && st.accessory !== "none" && unlockedCos("acc", st.accessory)) ? st.accessory : "none";
        var lk = VESPER_THEME.look(pel, acc);
        return { src: lk.img, svg: lk.svg, animal: pel !== "classic", pelaje: pel };
      }
    } catch (e) {}
    return { src: BOSS_AVATAR, svg: "", animal: false, pelaje: "classic" };
  }
  /* etiqueta visual para un cosmético recién desbloqueado {kind:"skin"|"acc"|"pelaje",id} */
  function cosmeticLabel(c) {
    try {
      if (c.kind === "skin" && window.VESPER_THEME && VESPER_THEME.skins) {
        var s = VESPER_THEME.skins[c.id];
        return { name: "Color: " + (s ? s.name : c.id),
          ic: '<span class="cos-dot" style="background:' + (s ? s.ring : "#C9A84C") + '"></span>' };
      }
      if (c.kind === "acc" && window.VESPER_THEME && VESPER_THEME.accessories) {
        var a = VESPER_THEME.accessories[c.id];
        return { name: (a ? a.name : c.id),
          ic: (a && a.svg) ? '<span class="cos-svg">' + a.svg + '</span>' : ic('sparkle') };
      }
      if (c.kind === "pelaje" && window.VESPER_THEME && VESPER_THEME.pelajes) {
        var pj = VESPER_THEME.pelajes[c.id];
        return { name: "Aspecto: " + (pj ? pj.name : c.id),
          ic: (pj && pj.img) ? '<span class="cos-pel"><img src="' + pj.img + '" alt=""></span>' : ic('paw') };
      }
    } catch (e) {}
    return { name: c.id, ic: "&#11088;" };
  }
  /* metadatos del jefe de un nivel, con defaults si el mundo no declara boss */
  function bossMeta(lv) { var t = WORLD_THEME[lv] || {}; var b = t.boss || {}; return { name: b.name || "El Guardián", subtitle: t.worldName || lv, pass: b.pass || 85 }; }

  /* ===== Iconos de marca =====================================================
     CONTRATO DEL SISTEMA DE DISEÑO (claude.ai/design › Componentes › Iconos):
     trazo y NO relleno, stroke-width 1.5, currentColor, viewBox 24, y el
     tamaño se pide en em para que escale con el texto.

     Antes cada icono del mapa iba por libre — 1.9, 2 y hasta 3 de grosor, y
     el "play" era un triángulo MACIZO — así que al lado de los iconos del
     resto del sitio se leían toscos y de otra familia. Ahora los cinco
     glifos comparten el mismo pulso de línea que el sprite del sistema.
     ========================================================================= */
  var SKILL_ICONS = {
    /* libro abierto (i-book del sistema) */
    grammar:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5.2A1.7 1.7 0 0 1 4.7 3.5h5.6A1.7 1.7 0 0 1 12 5.2v14a1.4 1.4 0 0 0-1.4-1.4H3z"/><path d="M21 5.2a1.7 1.7 0 0 0-1.7-1.7h-5.6A1.7 1.7 0 0 0 12 5.2v14a1.4 1.4 0 0 1 1.4-1.4H21z"/></svg>',
    /* fichas de vocabulario (i-grid del sistema) */
    vocab:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>',
    /* pliego con renglones */
    reading:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h7.6L18 7.9V20.5H6z"/><path d="M13.4 3.5v4.6H18"/><path d="M9 12.4h6M9 15.6h6"/></svg>',
    /* auriculares (i-audio del sistema) */
    listening: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13.5" width="4" height="7" rx="1.6"/><rect x="17.5" y="13.5" width="4" height="7" rx="1.6"/><path d="M9.5 9.5v5M12 7.5v9M14.5 10.5v3"/></svg>',
    /* dos bocadillos (i-speech del sistema) */
    use:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h7A2.5 2.5 0 0 1 15 6.5v3A2.5 2.5 0 0 1 12.5 12H8l-3.2 2.6a.4.4 0 0 1-.65-.31V12H5.5A2.5 2.5 0 0 1 3 9.5z"/><path d="M9 15.2a2.5 2.5 0 0 0 2.4 1.8h4.1l3.2 2.6a.4.4 0 0 0 .65-.31V17h.15A2.5 2.5 0 0 0 22 14.5v-3A2.5 2.5 0 0 0 19.5 9H18"/></svg>'
  };
  function skillIcon(sk) { return '<span class="skill-ic" aria-hidden="true">' + (SKILL_ICONS[sk] || "") + '</span>'; }
  /* glifo de estado del nodo de lección.
     - completada: la palomita entre dos ramas de laurel (sello de conquista,
       no un simple tic suelto perdido dentro del medallón);
     - disponible: el play EN CONTORNO (i-play), no macizo;
     - bloqueada: candado grabado, sin el punto relleno que lo emborronaba. */
  function nodeGlyph(state) {
    if (pxOn()) return VESPER_MAPPX.glyph(state);
    var o ='<svg class="wglyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    if (state === "completed") {
      /* Sólo la palomita, bien plantada. Probé a rodearla de dos ramas de
         laurel y a 28px las ramas se leían como un par de paréntesis: "(v)".
         El medallón ya es un aro, y el aro de oro con su velo es lo que dice
         "conquistada"; al glifo le basta con confirmarlo. */
      return o + '<path d="m6.6 12.3 3.5 3.6 7.3-7.8"/></svg>';
    }
    if (state === "locked") {
      return o + '<rect x="5.6" y="10.8" width="12.8" height="9" rx="2.2"/>'
        + '<path d="M8.8 10.8V8.2a3.2 3.2 0 0 1 6.4 0v2.6"/>'
        + '<path d="M12 14.2v2.2"/></svg>';
    }
    return o + '<path d="M8 5.4v13.2l11-6.6z"/></svg>';
  }
  /* escudo SVG (jefe) — reemplaza el emoji 🛡️ (i-shield del sistema) */
  function shieldSvg(cls) { return '<svg class="' + (cls || "") + '" viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8l8 3v6.2c0 4.5-3.3 8.5-8 9.8-4.7-1.3-8-5.3-8-9.8V5.8z"/><path d="m8.8 12.4 2.6 2.6 4.4-4.8"/></svg>'; }

  /* Retrato temático del guardián de cada mundo (SVG, hereda el color del
     acento del mundo via .boss-emblem). C2 es un caballero, como el resto
     evoca el tema de su mundo: hogar, sendero, horizonte, torre, firmamento. */
  var BOSS_ART = {
    /* A1 · El Centinela del Hogar — guardián con farol */
    A1: '<circle cx="60" cy="60" r="53" stroke-opacity=".18"/>'
      + '<circle cx="58" cy="44" r="13"/>'
      + '<path d="M32 99c2-19 11-29 26-29s24 10 26 29" stroke-opacity=".95"/>'
      + '<path d="M46 63q12 8 24 0" stroke-opacity=".45"/>'
      + '<path d="M72 86c6-1 11-4 14-9" stroke-opacity=".7"/>'
      + '<path d="M82 60h16M85 60v3M95 60v3"/>'
      + '<rect x="82" y="63" width="16" height="19" rx="2.5"/>'
      + '<line x1="90" y1="63" x2="90" y2="82" stroke-opacity=".4"/>'
      + '<circle cx="90" cy="73" r="4" fill="currentColor" stroke="none" fill-opacity=".85"/>',
    /* A2 · El Guardián del Sendero — encapuchado con bastón de hoja */
    A2: '<circle cx="60" cy="60" r="53" stroke-opacity=".18"/>'
      + '<path d="M44 50a15 14 0 0 1 30 0v4a15 16 0 0 1-30 0z"/>'
      + '<path d="M42 50c2-15 9-22 17-22s15 7 17 22" stroke-opacity=".7"/>'
      + '<path d="M34 100c2-20 11-30 25-30s23 10 25 30"/>'
      + '<path d="M86 26v64" stroke-opacity=".85"/>'
      + '<path d="M86 46c-10-1-16-8-16-16 10-1 16 6 16 16M86 40c9-1 14-7 14-15-9 1-14 7-14 15" fill="currentColor" stroke="none" fill-opacity=".22"/>'
      + '<path d="M86 46c-10-1-16-8-16-16 10-1 16 6 16 16M86 40c9-1 14-7 14-15-9 1-14 7-14 15"/>',
    /* B1 · El Vigía del Horizonte — vigía con catalejo */
    B1: '<circle cx="60" cy="60" r="53" stroke-opacity=".18"/>'
      + '<circle cx="50" cy="44" r="13"/>'
      + '<path d="M28 99c2-19 11-29 24-29 4 0 8 1 11 4" stroke-opacity=".95"/>'
      + '<path d="M68 80c6-2 11-5 14-10" stroke-opacity=".7"/>'
      + '<rect x="76" y="56" width="24" height="10" rx="5" transform="rotate(-30 88 61)"/>'
      + '<path d="M96 46l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="currentColor" stroke="none" fill-opacity=".85"/>',
    /* B2 · El Heraldo de la Torre — heraldo con estandarte */
    B2: '<circle cx="60" cy="60" r="53" stroke-opacity=".18"/>'
      + '<circle cx="54" cy="44" r="12"/>'
      + '<path d="M30 100c2-19 11-29 24-29s22 10 24 29"/>'
      + '<path d="M86 22v70" stroke-opacity=".85"/>'
      + '<circle cx="86" cy="20" r="3" fill="currentColor" stroke="none"/>'
      + '<path d="M86 28h24l-7 10 7 10H86z" fill="currentColor" stroke="none" fill-opacity=".22"/>'
      + '<path d="M86 28h24l-7 10 7 10H86"/>',
    /* C1 · El Custodio del Firmamento — figura astral con estrellas */
    C1: '<circle cx="60" cy="60" r="53" stroke-opacity=".18"/>'
      + '<circle cx="60" cy="48" r="12"/>'
      + '<path d="M34 100c2-20 11-30 26-30s24 10 26 30"/>'
      + '<path d="M28 46a32 20 0 0 1 64 0" stroke-opacity=".35"/>'
      + '<path d="M60 18l2.6 6.4 6.4 2.6-6.4 2.6L60 36l-2.6-6.4-6.4-2.6 6.4-2.6z" fill="currentColor" stroke="none"/>'
      + '<g fill="currentColor" stroke="none"><circle cx="32" cy="44" r="2"/><circle cx="88" cy="44" r="2"/><circle cx="42" cy="26" r="1.5"/><circle cx="78" cy="26" r="1.5"/></g>'
      + '<path d="M54 84l6 7 6-7" stroke-opacity=".45"/>',
    /* C2 · El Soberano del Saber — CABALLERO con yelmo (visera en cruz) y penacho */
    C2: '<circle cx="60" cy="60" r="53" stroke-opacity=".18"/>'
      + '<path d="M61 14c12 1 17 9 13 19" stroke-opacity=".75"/>'
      + '<path d="M61 14c-3 6-3 12 2 16" stroke-opacity=".5"/>'
      + '<path d="M43 44c0-9 8-15 17-15s17 6 17 15v9c0 7-6 12-17 12s-17-5-17-12z"/>'
      + '<path d="M60 33v28" stroke-width="3.2"/>'
      + '<path d="M47 48h26" stroke-width="3.2"/>'
      + '<g fill="currentColor" stroke="none"><circle cx="53" cy="60" r="1.5"/><circle cx="60" cy="61" r="1.5"/><circle cx="67" cy="60" r="1.5"/></g>'
      + '<path d="M30 101c2-16 14-23 30-23s28 7 30 23"/>'
      + '<path d="M38 88q22-10 44 0" stroke-opacity=".4"/>'
  };
  function bossArt(lv) {
    var inner = BOSS_ART[lv] || shieldSvg();
    if (inner === shieldSvg()) return inner;
    return '<svg class="boss-art" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  }
  /* retratos de guardianes (IA, uno por mundo); cae al SVG bossArt temático si falta el PNG */
  var BOSS_PORTRAIT = {
    A1: "assets/images/guardians/guardian_a1.webp", A2: "assets/images/guardians/guardian_a2.webp",
    B1: "assets/images/guardians/guardian_b1.webp", B2: "assets/images/guardians/guardian_b2.webp",
    C1: "assets/images/guardians/guardian_c1.webp", C2: "assets/images/guardians/guardian_c2.webp"
  };
  /* el onerror corre en scope global (este script es un IIFE): se expone en window; respaldo = bossArt */
  window.__vbossFallback = function (img, lv) { try { if (img) img.outerHTML = bossArt(lv); } catch (e) {} };
  /* guardianes animados (IA → WebP en assets/images/guardians/anim/): reposo en
     bucle; ataque/golpe/caída duran GUARD_CLIP_MS y luego vuelven al reposo (o
     al cuadro fijo "down" tras caer). Si el WebP falla, cae al PNG fijo. */
  var GUARD_ANIM = { A1: 1, A2: 1, B1: 1, B2: 1, C1: 1, C2: 1 };
  var GUARD_CLIP_MS = 1500;
  function guardSrc(lv, act) { return "assets/images/guardians/anim/" + lv.toLowerCase() + "_" + act + ".webp"; }
  function guardAnimated(lv) { return !!GUARD_ANIM[lv] && !reduceMotion(); }
  window.__vguardFallback = function (img, lv) {
    try { img.onerror = function () { window.__vbossFallback(img, lv); }; img.removeAttribute("data-anim"); img.src = BOSS_PORTRAIT[lv]; } catch (e) {}
  };
  /* Chrome comparte la animación entre todos los <img> con la misma URL, así
     que reasignar el src no la reinicia: cada clip se baja una vez como blob y
     se reproduce con un blob: URL nuevo, que siempre arranca en el cuadro 1. */
  var clipBlobs = {};
  function clipPreload(urls) {
    if (!window.fetch || !window.URL || !URL.createObjectURL) return;
    urls.forEach(function (u) {
      if (clipBlobs[u]) return;
      clipBlobs[u] = "pending";
      fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then(function (b) { clipBlobs[u] = b; })
        .catch(function () { delete clipBlobs[u]; });
    });
  }
  /* un "actor" por lado del duelo: cada uno lleva su timer y su blob: URL */
  function clipActor() { return { timer: 0, url: "" }; }
  function clipPlay(actor, img, src, rest, ms) {
    var blob = clipBlobs[src];
    if (!img || !img.hasAttribute("data-anim") || !blob || blob === "pending") return;
    clearTimeout(actor.timer);
    if (actor.url) URL.revokeObjectURL(actor.url);
    actor.url = URL.createObjectURL(blob);
    img.src = actor.url;
    actor.timer = setTimeout(function () { if (img.isConnected) img.src = rest; }, ms);
  }
  function guardPreload(lv) {
    if (!guardAnimated(lv)) return;
    clipPreload(["attack", "hurt", "fall"].map(function (act) { return guardSrc(lv, act); }));
  }
  var guardActor = clipActor();
  function guardPlay(img, lv, act) {
    clipPlay(guardActor, img, guardSrc(lv, act), guardSrc(lv, act === "fall" ? "down" : "idle"), GUARD_CLIP_MS);
  }
  /* el gato del alumno, animado igual (IA → WebP en assets/images/mascot/anim/):
     uno por PELAJE base; con accesorio también se usa el del pelaje (los 7
     accesorios × 6 pelajes × 4 clips no compensan). Fondo transparente y
     margen alrededor para que el zarpazo/la caída no se corten: el CSS lo
     agranda (.me-anim) para que el gato mida lo mismo que la foto fija. */
  var ME_ANIM = { classic: 1, gray: 1, calico: 1, lion: 1, cosmic: 1, flame: 1 };
  var ME_CLIP_MS = { attack: 1100, hurt: 1580, fall: 2000 };
  function meSrc(pel, act) { return "assets/images/mascot/anim/" + pel + "_" + act + ".webp"; }
  function meAnimated(me) { return !!(me && ME_ANIM[me.pelaje]) && !reduceMotion(); }
  function meImg(me) {
    var still = esc(me.src || BOSS_AVATAR);
    if (!meAnimated(me)) return '<img src="' + still + '" alt="" decoding="async" onerror="this.onerror=null;this.src=\'' + BOSS_AVATAR + '\'">';
    /* si el WebP falla: la foto fija de su look (con accesorio), sin la clase que la agranda */
    return '<img class="me-anim" data-anim src="' + meSrc(me.pelaje, "idle") + '" alt="" decoding="async"'
      + ' onerror="this.onerror=null;this.removeAttribute(\'data-anim\');this.className=\'\';this.src=\'' + still + '\'">';
  }
  function mePreload(me) {
    if (!meAnimated(me)) return;
    clipPreload(["attack", "hurt", "fall"].map(function (act) { return meSrc(me.pelaje, act); }));
  }
  var meActor = clipActor();
  function mePlay(img, pel, act) {
    clipPlay(meActor, img, meSrc(pel, act), meSrc(pel, act === "fall" ? "down" : "idle"), ME_CLIP_MS[act] || 1500);
  }
  /* Reacciones del gordito del mapa (su pelaje) en las pantallas de resultado:
     complete/perfect = lección superada, oops = no alcanzó el mínimo, sleepy =
     sin vidas. Clips de Grok sobre verde → _scripts/map_walk/key_react.py →
     assets/images/mascot/react/<pelaje>_<reacción>.webp; se reproducen UNA vez
     y se quedan en el último cuadro. Con «reducir movimiento», o si el WebP
     falla, queda la mascota de siempre. Va por blob (clipPlay explica por qué)
     para que la segunda vez en la misma página vuelva a empezar. */
  var REACT_KINDS = { complete: 1, perfect: 1, oops: 1, sleepy: 1 };
  function reactSrc(kind) { return "assets/images/mascot/react/" + (currentLook().pelaje || "classic") + "_" + kind + ".webp"; }
  function reactPreload(kinds) {
    if (reduceMotion()) return;
    clipPreload(kinds.map(reactSrc));
  }
  /* blob: URL nuevo si ya está en memoria (así el clip vuelve a empezar); si no, la ruta y se precarga */
  function reactUrl(src) {
    var blob = clipBlobs[src];
    if (blob && blob !== "pending") return URL.createObjectURL(blob);
    clipPreload([src]);
    return src;
  }
  function catReact(kind, state, line) {
    if (reduceMotion() || !REACT_KINDS[kind]) return mascot(state, line);
    var src = reactSrc(kind), url = reactUrl(src);
    return '<div class="vesper-mascot cat-react" data-kind="' + kind + '">'
      + '<img class="cr-img" src="' + url + '" alt="" decoding="async" data-state="' + esc(state) + '" data-line="' + esc(line || "") + '"'
      + ' onerror="window.__vreactFallback(this)">'
      + (line ? '<div class="vc-bubble">' + esc(line) + '</div>' : '') + '</div>';
  }
  /* racha: si el clip falla, el Vesper del puño dentro del disco */
  window.__vrsFallback = function (img) {
    try {
      var m = img.closest(".rs-medal"), d = m.querySelector(".rs-disc"), sp = m.querySelector(".rs-sparks");
      m.classList.remove("rs-medal--react");
      d.innerHTML = '<img src="assets/images/mascot/vesper_cat_streak.webp" width="128" height="128" alt="' + esc(img.getAttribute("alt") || "") + '">';
      img.remove(); if (sp) sp.remove();
    } catch (e) {}
  };
  window.__vreactFallback = function (img) {
    try { img.closest(".cat-react").outerHTML = mascot(img.getAttribute("data-state"), img.getAttribute("data-line")); } catch (e) {}
  };
  /* anim=true: el duelo y la portada VS usan el reposo animado; el mapa no */
  function bossPortrait(lv, anim) {
    var src = BOSS_PORTRAIT[lv];
    if (!src) return bossArt(lv);
    if (anim && guardAnimated(lv)) {
      return '<img class="boss-photo" data-anim src="' + guardSrc(lv, "idle") + '" alt="" decoding="async" onerror="window.__vguardFallback(this,\'' + lv + '\')">';
    }
    return '<img class="boss-photo" src="' + src + '" alt="" loading="lazy" decoding="async" onerror="window.__vbossFallback(this,\'' + lv + '\')">';
  }
  /* style inline con las 3 variables del mundo (acento/soft/glow) */
  /* accentInk = variante oscura del acento, legible como TEXTO o como fondo
     de chip con texto blanco (>=5.5:1). El acento normal solo vale para
     trazos, glows y superficies grandes. */
  function worldVars(t) { return '--w-accent:' + t.accent + ';--w-accent-soft:' + t.accentSoft + ';--w-glow:' + t.glow + ';--w-accent-ink:' + (t.accentInk || t.accent) + ';'; }
  /* capa ambiental reutilizable (N partículas <i>); mapMod=true para la del mapa */
  function ambLayer(n, mapMod) { var dots = ""; for (var i = 0; i < n; i++) dots += "<i></i>"; return '<div class="wamb' + (mapMod ? ' wamb--map' : '') + '" aria-hidden="true">' + dots + '</div>'; }

  /* ¿mapa en pixel art? (vesper_map_pixel.js; ?mapa=grabado vuelve al grabado) */
  function pxOn() { return !!(window.VESPER_MAPPX && VESPER_MAPPX.on()); }
  /* ¿mapa ilustrado? (vesper_map_illus.js: el estilo de los gatos) */
  function ilOn() { return !!(window.VESPER_MAPIL && VESPER_MAPIL.on()); }

  /* offset-x serpenteante por parada (da la curva al sendero) */
  function dxFor(k) { return Math.round(64 * Math.sin(k * 0.85)); }
  /* ¿reducir movimiento? (preferencia del SO o ajuste de Configuración) */
  function reduceMotion() {
    try {
      if (document.documentElement.classList.contains("vesper-reduce-motion")) return true;
      /* modo ligero (vesper_prefs.js): sin sprites animados ni confeti en equipos lentos */
      if (document.documentElement.classList.contains("vesper-lite")) return true;
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) { return false; }
  }
  /* pseudo-aleatorio determinista (estable entre re-medidas/resize) */
  function trnd(i) { var x = Math.sin(i * 127.1 + 17.3) * 43758.5453; return x - Math.floor(x); }
  /* aplica/quita la identidad del mundo (acento) al reproductor de lección, vía #app */
  function applyLessonTheme(level) {
    if (!app || !PATH) { return; }
    var lv = PATH.normLevel(level), th = WORLD_THEME[lv];
    if (!th) { clearLessonTheme(); return; }
    app.setAttribute("data-world", lv);
    app.style.setProperty("--w-accent", th.accent);
    app.style.setProperty("--w-accent-soft", th.accentSoft);
    app.style.setProperty("--w-glow", th.glow);
  }
  function clearLessonTheme() {
    if (!app) return;
    app.removeAttribute("data-world");
    app.removeAttribute("data-lw");
    app.style.removeProperty("--w-accent");
    app.style.removeProperty("--w-accent-soft");
    app.style.removeProperty("--w-glow");
  }
  /* LECCIÓN CON NIVEL (2026-11-30): «que las lecciones tengan un pequeño
     aspecto del nivel al que pertenecen». La portada lleva una lámina con el
     banner del mundo (el mismo arte que el mapa: pintado en Ilustrado, grabado
     en Grabado/Pixel) y el resto de pantallas un sello pequeño: una pieza del
     decorado del mundo en el topbar y el nombre como sello en los resultados.
     data-lw en #app = lección normal de un mundo (no duelo, examen ni Forja):
     el CSS de esta capa solo mira esa marca, así el duelo queda como estaba. */
  var WORLD_SEAL = { A1: "a1_1", A2: "a2_4", B1: "b1_2", B2: "b2_4", C1: "c1_5", C2: "c2_1" };
  function lwLevel() { return (app && app.getAttribute("data-lw")) ? (app.getAttribute("data-world") || "") : ""; }
  function worldSealArt(lv) {
    if (minOn()) return markEl((WORLD_MARKS[lv] || WORLD_MARKS.A1)[1], "lw-mk");
    return '<img src="assets/images/map/il/' + WORLD_SEAL[lv] + '.webp" alt="" width="40" height="48" decoding="async">';
  }
  function worldSeal() {
    var lv = lwLevel(), th = WORLD_THEME[lv]; if (!th || !PATH) return "";
    var lab = (EN_UI_LEVELS[lv] ? "World " : "Mundo ") + (PATH.LEVELS.indexOf(lv) + 1) + ": " + th.worldName;
    return '<span class="lw-seal" role="img" aria-label="' + esc(lab) + '" title="' + esc(lab) + '">' + worldSealArt(lv) + '</span>';
  }
  function worldStamp() {
    var lv = lwLevel(), th = WORLD_THEME[lv]; if (!th) return "";
    return '<p class="lw-stamp"><span class="lw-stamp__art" aria-hidden="true">' + worldSealArt(lv) + '</span>'
      + '<span>' + esc(th.worldName) + ' &middot; ' + lv + '</span></p>';
  }
  /* line: la frase de Vesper. En Ilustrado el banner ya trae a Vesper
     pintado en su mundo, así que la portada no repite al gato (renderCover
     omite el retrato) y él solo escribe una línea a mano bajo la lámina.
     CORRECCIÓN 2026-11-30: era un globo que repetía el título de la lección
     y tapaba el arte; el título ya está abajo. Desde B1 la interfaz va en
     inglés (EN_UI_LEVELS), también «World n». */
  function lessonWorldBanner(level, line) {
    if (!PATH) return "";
    var lv = PATH.normLevel(level), th = WORLD_THEME[lv];
    if (!th) return "";
    var n = PATH.LEVELS.indexOf(lv) + 1;
    /* el banner pintado trae a Vesper: sólo cuando él es el gato de la portada
       (line). Exámenes y repasos con retrato usan el banner sin gato (th.file):
       en ?id=exam:A1 salían dos gatos (corrección 2026-11-30). */
    var il = !pxOn() && ilOn() && !!line;
    var src = (il && window.VESPER_MAPIL) ? VESPER_MAPIL.banner(lv) : th.file;
    return '<figure class="lw-plate' + (il ? ' is-illus' : '') + '" style="' + worldVars(th) + '">'
      + '<img class="lw-plate__img" src="' + src + '"'
      + ((il && BANNER_800[lv]) ? ' srcset="' + BANNER_800[lv] + ' 800w, ' + src + ' 1376w" sizes="(min-width: 760px) 688px, 100vw"' : '')
      + ' alt="" width="1376" height="590" decoding="async" fetchpriority="high">'
      + '<figcaption class="lw-plate__tx"><span class="lw-ey">' + (EN_UI_LEVELS[lv] ? 'World ' : 'Mundo ') + n + ' &middot; ' + lv + '</span>'
      + '<span class="lw-nm">' + esc(th.worldName) + '</span></figcaption></figure>'
      + ((il && line) ? '<p class="lw-plate__say">' + esc(line) + '</p>' : '');
  }

  /* ----- Sendero 2D (medir-y-dibujar): tras pintar el mapa, mide el centro real
     de cada nodo [data-stop] dentro de #wmap, traza una curva suave que los une
     (SVG decorativo) + calzada + paisaje, y coloca al avatar (gato) sobre el nodo
     actual. El avatar "camina" al nuevo nodo con offset-path cuando data-prev != data-cur.
     Como mide el DOM real, queda alineado aunque cambien lecciones o ancho. ----- */
  /* El gato CAMINA de la lección que acaba de terminar a la siguiente.
     El arte es un busto (sin patas), así que el paso se cuenta con saltitos:
     cada brinco aplasta y estira el cuerpo (.is-walking en CSS), se inclina
     hacia donde va y deja huellas doradas que se apagan solas. La cámara lo
     sigue salvo que el alumno haga scroll por su cuenta. Lo mueve un rAF (no
     una transición) para poder leer la posición en cada cuadro. */
  var PAW_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="5.2" ry="4.4"/>'
    + '<circle cx="5.6" cy="10" r="2.3"/><circle cx="9.6" cy="6.3" r="2.3"/><circle cx="14.4" cy="6.3" r="2.3"/><circle cx="18.4" cy="10" r="2.3"/></svg>';
  /* El gordito de cada pelaje en vista 3/4 (la del mapa) caminando hacia la
     cámara: tira de 16 cuadros sacada de un clip de Grok sobre verde
     (_scripts/map_walk/key_walk.py). Va hacia abajo-izquierda; CSS lo voltea
     con --face. [ancho de un cuadro con alto 120, segundos por ciclo de paso]
     La tira se baja solo cuando el gato va a caminar (data-pel -> walkAvatar). */
  var WALK_ART = { classic: [88, .67], gray: [95, .67], calico: [88, .88], lion: [99, 1.17], cosmic: [98, 1], flame: [81, .96] };
  function walkerHtml(pelaje) {
    var a = WALK_ART[pelaje]; if (!a) return "";
    return '<span class="wwalker" aria-hidden="true" data-pel="' + pelaje + '" style="aspect-ratio:'
      + a[0] + '/120;animation-duration:' + a[1] + 's;--wk-cycle:' + (a[1] / 2) + 's"></span>';
  }
  /* El mismo gordito SENTADO junto a la lección donde descansa: respira,
     parpadea y mueve la cola (tira de 24 cuadros, clip de Grok). Se sienta al
     lado del círculo, no encima, para no tapar el botón. [ancho con alto 112, segundos] */
  var SIT_ART = { classic: [84, 2.79], gray: [103, 2.17], calico: [80, 2.38], lion: [88, 2.83], cosmic: [96, 2.67], flame: [79, 2.04] };
  function sitterHtml(pelaje) {
    var a = SIT_ART[pelaje]; if (!a) return "";
    return '<span class="wsitter" aria-hidden="true" style="background-image:url(\'assets/images/mascot/walk/' + pelaje
      + '_sit.webp\');aspect-ratio:' + a[0] + '/112;animation-duration:' + a[1] + 's"></span>';
  }
  function walkAvatar(map, avatar, line, lens, from, to) {
    var total = lens[lens.length - 1] || 1;
    var L0 = lens[Math.max(0, Math.min(lens.length - 1, from))] || 0;
    var L1 = lens[Math.max(0, Math.min(lens.length - 1, to))] || 0;
    var dist = Math.abs(L1 - L0);
    var dur = Math.max(1500, Math.min(4500, dist / 0.09));   // ~90 px/s: al paso de la tira, sin patinar
    var PAW_STEP = 30, WAIT = 550, raf = 0, timer = 0, follow = true, side = 1, lastPaw = L0, lastX = null, t0 = 0;
    var put = function (L) { avatar.style.setProperty("offset-distance", (L / total) * 100 + "%"); };
    var quit = function () { follow = false; };
    var evs = ["wheel", "touchstart", "keydown", "mousedown"];
    evs.forEach(function (e) { window.addEventListener(e, quit, { capture: true, passive: true }); });
    var cleanup = function () {
      cancelAnimationFrame(raf); clearTimeout(timer);
      evs.forEach(function (e) { window.removeEventListener(e, quit, true); });
      avatar.classList.remove("is-walking");
      map.classList.remove("is-catwalk");
      avatar.style.removeProperty("--lean");
      avatar._walkStop = null;
    };
    avatar._walkStop = function () { cleanup(); put(L1); };
    var paw = function (L) {
      var p = line.getPointAtLength(L), q = line.getPointAtLength(Math.min(total, L + 2));
      var ang = Math.atan2(q.y - p.y, q.x - p.x);
      var off = 6 * side; side = -side;                     // izquierda, derecha, izquierda…
      var el = document.createElement("span");
      el.className = "wpaw"; el.setAttribute("aria-hidden", "true");
      el.style.left = (p.x - Math.sin(ang) * off).toFixed(1) + "px";
      el.style.top = (p.y + Math.cos(ang) * off).toFixed(1) + "px";
      el.style.rotate = (ang * 180 / Math.PI + 90).toFixed(0) + "deg";
      el.innerHTML = PAW_SVG;
      map.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3400);
    };
    var cam = function () {
      if (!follow) return;
      var r = avatar.getBoundingClientRect(), vh = window.innerHeight || 700;
      var dy = r.top + r.height / 2 - vh * 0.5;
      if (Math.abs(dy) > vh * 0.04) window.scrollBy(0, dy * 0.14);   // lo mantiene al centro, sin tirones
    };
    var frame = function (ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;   // arranca y frena suave
      var L = L0 + (L1 - L0) * e;
      put(L);
      var x = line.getPointAtLength(L).x;
      if (lastX !== null && Math.abs(x - lastX) > 0.15) { avatar.style.setProperty("--lean", (x > lastX ? 7 : -7) + "deg"); avatar.style.setProperty("--face", x > lastX ? "-1" : "1"); }
      lastX = x;
      if (Math.abs(L - lastPaw) >= PAW_STEP) { paw(L); lastPaw = L; }
      cam();
      if (k < 1) { raf = requestAnimationFrame(frame); return; }
      cleanup();
      avatar.classList.add("is-arrived");
      var ring = document.createElement("span"), p = line.getPointAtLength(L1);
      ring.className = "wland"; ring.setAttribute("aria-hidden", "true");
      ring.style.left = p.x.toFixed(1) + "px"; ring.style.top = p.y.toFixed(1) + "px";
      map.appendChild(ring);
      setTimeout(function () { avatar.classList.remove("is-arrived"); if (ring.parentNode) ring.parentNode.removeChild(ring); }, 900);
    };
    avatar.style.setProperty("transition", "none");
    put(L0);
    var wk = avatar.querySelector(".wwalker");             // baja la tira ahora: hay ~0.5 s antes de echar a andar
    if (wk && wk.getAttribute("data-pel") && !wk.style.backgroundImage)
      wk.style.backgroundImage = "url(assets/images/mascot/walk/" + wk.getAttribute("data-pel") + "_walk.webp)";
    /* primero se ve al gato donde estaba; luego echa a andar */
    requestAnimationFrame(function () {
      var r = avatar.getBoundingClientRect(), vh = window.innerHeight || 700;
      if (r.top < vh * 0.15 || r.bottom > vh * 0.85) window.scrollBy(0, r.top + r.height / 2 - vh * 0.45);
    });
    timer = setTimeout(function () {
      avatar.classList.add("is-walking");
      map.classList.add("is-catwalk");               // apaga un poco los letreros para que el gato no se pierda
      raf = requestAnimationFrame(frame);
    }, WAIT);
  }
  function paintTrail() {
    var map = byId("wmap"); if (!map) return;
    var svg = map.querySelector(".wtrail");
    var avatar = map.querySelector(".wavatar");
    var stops = map.querySelectorAll("[data-stop]");
    if (!svg || !stops.length) return;
    var mb = map.getBoundingClientRect();
    var W = map.clientWidth || mb.width, H = map.clientHeight || mb.height, pts = [], i;
    if (W < 80) { requestAnimationFrame(paintTrail); return; }   // aún sin layout: reintenta
    for (i = 0; i < stops.length; i++) {
      var btn = stops[i].querySelector(".wbtn") || stops[i];
      var r = btn.getBoundingClientRect();
      pts.push([ r.left - mb.left + r.width / 2, r.top - mb.top + r.height / 2 ]);
    }
    function seg(a, b) {
      var my = ((a[1] + b[1]) / 2).toFixed(1);
      return " C" + a[0].toFixed(1) + " " + my + " " + b[0].toFixed(1) + " " + my + " " + b[0].toFixed(1) + " " + b[1].toFixed(1);
    }
    var d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
    for (i = 1; i < pts.length; i++) d += seg(pts[i - 1], pts[i]);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    var paths = svg.querySelectorAll("path");
    for (i = 0; i < paths.length; i++) paths[i].setAttribute("d", d);
    if (!avatar) return;

    /* longitud de arco acumulada en cada nodo => offset-distance exacto.
       OJO: mide la veta dorada (.wtrail-line), NO la última <path> — esa es
       ahora la cuenta-cometa y robaría la medición del avatar. */
    var line = svg.querySelector(".wtrail-line") || paths[paths.length - 1], lens = [0];
    if (line.getTotalLength) {
      var tmp = line.cloneNode(false), pre = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
      svg.appendChild(tmp);
      for (i = 1; i < pts.length; i++) { pre += seg(pts[i - 1], pts[i]); tmp.setAttribute("d", pre); lens.push(tmp.getTotalLength()); }
      svg.removeChild(tmp);
    } else { for (i = 1; i < pts.length; i++) lens.push(i); }
    var total = lens[lens.length - 1] || 1;
    function pctAt(idx) { idx = Math.max(0, Math.min(lens.length - 1, idx)); return (lens[idx] / total) * 100; }

    var cur = parseInt(map.getAttribute("data-cur"), 10); if (isNaN(cur)) cur = 0;
    /* el gato sentado se pone del lado con más espacio (lejos del borde) */
    var cp = pts[Math.max(0, Math.min(pts.length - 1, cur))];
    if (cp) avatar.setAttribute("data-side", cp[0] > W * 0.55 ? "l" : "r");
    var prev = parseInt(map.getAttribute("data-prev"), 10);
    /* trecho ANDADO en oro macizo: mismo "d" que el resto, pero el trazo se
       corta con dasharray a la longitud de arco del nodo actual. Antes la veta
       dorada cubría el camino entero y no distinguías lo hecho de lo que falta.
       Si el gato está en la primera parada no hay nada recorrido: se oculta
       (un dash de 0 con linecap:round pintaría un punto suelto). */
    var done = svg.querySelector(".wtrail-done");
    if (done) {
      var travelled = lens[Math.max(0, Math.min(lens.length - 1, cur))] || 0;
      done.setAttribute("stroke-dasharray", travelled.toFixed(1) + " 99999");
      done.style.display = travelled > 1 ? "" : "none";
    }
    var canOffset = !!(window.CSS && CSS.supports && CSS.supports("offset-path", 'path("M0 0")'));
    var animate = !isNaN(prev) && prev !== cur && !reduceMotion();

    if (avatar._walkStop) avatar._walkStop();          // re-medida a media caminata: llega de golpe
    if (canOffset) {
      avatar.style.setProperty("offset-path", 'path("' + d + '")');
      if (animate && line.getPointAtLength) {
        walkAvatar(map, avatar, line, lens, prev, cur);
      } else if (animate) {
        avatar.style.setProperty("transition", "none");
        avatar.style.setProperty("offset-distance", pctAt(prev) + "%");
        void avatar.offsetWidth;
        avatar.style.setProperty("transition", "offset-distance 1s ease-in-out");
        requestAnimationFrame(function () { avatar.style.setProperty("offset-distance", pctAt(cur) + "%"); });
      } else {
        avatar.style.setProperty("transition", "none");
        avatar.style.setProperty("offset-distance", pctAt(cur) + "%");
      }
    } else {
      /* fallback sin offset-path: centra con margen (deja libre transform para el bob) */
      avatar.style.margin = "-25px 0 0 -25px";
      var place = function (idx) { avatar.style.left = pts[idx][0] + "px"; avatar.style.top = pts[idx][1] + "px"; };
      if (animate) {
        place(prev); void avatar.offsetWidth;
        avatar.style.transition = "left 1s ease-in-out, top 1s ease-in-out";
        requestAnimationFrame(function () { place(cur); });
      } else { avatar.style.transition = "none"; place(cur); }
    }
    map.removeAttribute("data-prev");
    if (pxOn()) {
      VESPER_MAPPX.paintRoad(map, lens[Math.max(0, Math.min(lens.length - 1, cur))] || 0);
      VESPER_MAPPX.widen(map);
      VESPER_MAPPX.pixelate(avatar.querySelector(".wcat"), 22, { outline: true });
      var bimg = map.querySelector(".boss-node-photo");
      if (bimg) VESPER_MAPPX.pixelate(bimg, 24, { cover: true, levels: 6 });
      var ban = document.querySelector(".world-banner.is-pixel .world-banner__img");
      if (ban) VESPER_MAPPX.pixelate(ban, Math.max(120, Math.round((ban.clientWidth || 360) / VESPER_MAPPX.PX)), { aspect: (ban.clientWidth || 360) / (ban.clientHeight || 130), levels: 9 });
    }
    else if (ilOn()) VESPER_MAPIL.widen(map);
    placeProps(map);
    applyParallax();                                  // estado inicial de la profundidad por scroll
  }
  /* ---- el decorado no pisa rótulos ----
     Los huecos de PROP_SLOTS van en % del alto del mapa, y el mapa cambia de
     alto según cuántas lecciones se despliegan: con 15 paradas el pozo caía
     encima de "Listening 0/7" y el seto sobre "Vocabulario". Aquí, ya con el
     layout real, cada pieza que choca con un rótulo, un nodo o el gato se
     desliza arriba/abajo hasta un hueco libre; si no hay ninguno cerca, se
     retira. Mide cajas fijas (ver propsLayer), así que no espera a las imágenes. */
  var _propsFontsHooked = false;
  function placeProps(map) {
    var imgs = map.querySelectorAll(".wprops img");
    if (!imgs.length) return;
    /* Inter/Inria llegan después del primer pintado y los rótulos cambian
       de alto al llegar: se recoloca una vez más con las fuentes ya puestas. */
    if (!_propsFontsHooked && document.fonts && document.fonts.ready) {
      _propsFontsHooked = true;
      document.fonts.ready.then(function () { var m = byId("wmap"); if (m) placeProps(m); });
    }
    var mb = map.getBoundingClientRect(), H = map.clientHeight, PAD = 8, i, j;
    function rel(el) {
      var r = el.getBoundingClientRect();
      return { l: r.left - mb.left - PAD, t: r.top - mb.top - PAD, r: r.right - mb.left + PAD, b: r.bottom - mb.top + PAD };
    }
    function hit(a, b) { return a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t; }
    var obst = [];
    var els = map.querySelectorAll(".wtitle, .wlabel, .wcheck, .wbtn, .wstars, .wstart, .wavatar, .wavatar .wsitter");
    for (i = 0; i < els.length; i++) if (els[i].offsetParent) obst.push(rel(els[i]));
    var placed = [];
    var STEPS = [0, 14, -14, 28, -28, 42, -42, 56, -56, 70, -70, 84, -84, 100, -100, 120, -120, 140, -140];
    for (i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      im.style.display = "";
      if (im.dataset.top) im.style.top = im.dataset.top; else im.dataset.top = im.style.top;
      var base = rel(im), hgt = base.b - base.t, ok = false;
      for (j = 0; j < STEPS.length && !ok; j++) {
        var c = { l: base.l, r: base.r, t: base.t + STEPS[j], b: base.b + STEPS[j] };
        if (c.t + PAD < 0 || c.b - PAD > H) continue;
        var free = true, k;
        for (k = 0; k < obst.length && free; k++) if (hit(c, obst[k])) free = false;
        /* entre piezas, aire de sobra: dos planetas a 20px uno del otro
           se leían como un montón, no como paisaje */
        for (k = 0; k < placed.length && free; k++) if (hit({ l: c.l - 20, r: c.r + 20, t: c.t - 44, b: c.b + 44 }, placed[k])) free = false;
        if (free) {
          ok = true; placed.push(c);
          if (STEPS[j]) im.style.top = (c.t + PAD) + "px";
        }
      }
      if (!ok) im.style.display = "none";
    }
  }
  var _trailResizeBound = false;
  function bindTrailResize() {
    if (_trailResizeBound) return; _trailResizeBound = true;
    var t = null;
    window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(function () {
      var m = byId("wmap"); if (m) { m.removeAttribute("data-prev"); paintTrail(); }
    }, 160); });
  }
  /* ---- profundidad al hacer scroll: rezaga las masas laterales (.wsil) ~0.12x.
     rAF-gated, una lectura + una escritura de transform por frame; nulo bajo
     reduced-motion (y la CSS .wsil{transform:none!important} lo refuerza). ---- */
  var _parRaf = 0, _parallaxBound = false;
  function applyParallax() {
    var map = byId("wmap"); if (!map) return;
    var sil = map.querySelector(".wsil"); if (!sil) return;
    if (reduceMotion()) { sil.style.transform = ""; return; }
    var scrolled = -map.getBoundingClientRect().top; if (scrolled < 0) scrolled = 0;
    sil.style.transform = "translate3d(0," + (scrolled * 0.12).toFixed(1) + "px,0)";
  }
  function bindParallax() {
    if (_parallaxBound) return; _parallaxBound = true;
    window.addEventListener("scroll", function () {
      if (_parRaf) return;
      _parRaf = requestAnimationFrame(function () { _parRaf = 0; applyParallax(); });
    }, { passive: true });
  }

  /* el banner ilustrado mide 1376 px: en un teléfono x2 basta esta copia de 800 (~50 KB menos) */
  var BANNER_800 = {
    A1: "assets/images/map/il/banner_a1_800.jpg", A2: "assets/images/map/il/banner_a2_800.jpg",
    B1: "assets/images/map/il/banner_b1_800.jpg", B2: "assets/images/map/il/banner_b2_800.jpg",
    C1: "assets/images/map/il/banner_c1_800.jpg", C2: "assets/images/map/il/banner_c2_800.jpg"
  };
  function worldBanner(selLevel, built) {
    var t = WORLD_THEME[selLevel]; if (!t) return "";
    var pr = PATH.levelProgress(selLevel, built);
    var n = PATH.LEVELS.indexOf(selLevel) + 1;
    var il = !pxOn() && ilOn();
    return '<section class="world-banner' + (pxOn() ? ' is-pixel' : '') + (il ? ' is-illus' : '') + '" data-world="' + selLevel + '" style="' + worldVars(t) + '" aria-label="Mundo ' + n + ': ' + esc(t.worldName) + '">'
      + (minOn() ? worldBand(selLevel)
        : '<img class="world-banner__img" src="' + (il ? VESPER_MAPIL.banner(selLevel) : t.file) + '"'
          + (il && BANNER_800[selLevel] ? ' srcset="' + BANNER_800[selLevel] + ' 800w, ' + VESPER_MAPIL.banner(selLevel) + ' 1376w" sizes="(min-width: 760px) 688px, calc(100vw - 32px)"' : '')
          + ' alt="" aria-hidden="true" decoding="async" fetchpriority="high">'
          + ambLayer(t.ambientN))
      + '<div class="world-banner__body">'
      + '<span class="world-banner__eyebrow">Mundo ' + n + ' &middot; ' + selLevel + '</span>'
      + '<h2 class="world-banner__title">' + esc(t.worldName) + '</h2>'
      + '<div class="world-banner__meta">'
      + '<span class="world-banner__badge">' + selLevel + '</span>'
      + '<span>' + (WORLD_TAG[selLevel] || "") + '</span>'
      + '<span class="world-banner__bar"><i style="width:' + pr.pct + '%"></i></span>'
      + '<span>' + pr.done + '/' + pr.total + '</span>'
      + '</div></div>'
      + '<img class="world-banner__logo" src="assets/images/vesper_logo_inverted.png" alt="Vesper Academy" loading="lazy" decoding="async">'   /* oculto en el ilustrado: así no se baja */
      + '</section>';
  }

  /* Selector de mundos en UNA fila de seis fichas (2026-10-30). Antes era
     encabezado + subtítulo + contador + cinta con scroll lateral + botón
     "Ver los N mundos que faltan", y justo debajo el banner repetía el
     nombre del mundo. El dueño: "tiene demasiadas cosas, la gente se va a
     confundir". Ahora cada ficha es sólo su código y su avance; el nombre
     lo dice el banner, y los bloqueados son un candado pequeño, no una
     tarjeta que grita "Bloqueado" cinco veces. */
  function worldsRibbon(built, selLevel) {
    var lockSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.7" width="14" height="9" rx="2.2"/><path d="M8 10.7V7.7a4 4 0 0 1 8 0v3"/></svg>';
    var chkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.6l4.6 4.6L19 7.4"/></svg>';
    var html = PATH.LEVELS.map(function (lv) {
      var pr = PATH.levelProgress(lv, built), t = WORLD_THEME[lv] || {};
      var nm = WORLD_SHORT[lv] || t.worldName || lv, tag = WORLD_TAG[lv] || "";
      var done = pr.done, total = pr.total, pct = pr.pct, complete = total > 0 && done >= total;
      /* desbloqueado si: A1, ya venciste al jefe del mundo anterior, este mundo ya
         tiene avance propio (desbloqueo suave), o es el mundo seleccionado. */
      var reachable = PATH.regionUnlocked(lv, built) || lv === selLevel;
      var vars = '--w-accent:' + (t.accent || '#c5a059')
        + ';--w-accent-soft:' + (t.accentSoft || 'var(--gold-tint)')
        + ';--w-glow:' + (t.glow || 'rgba(197,160,89,.30)')
        + ';--pct:' + pct;
      var ring = '<span class="w-ring" aria-hidden="true"><span class="w-ring-hole"><span class="w-code">' + lv + '</span></span></span>';
      if (!reachable) {
        return '<button class="world locked" type="button" data-locked-world="1" style="' + vars + '"'
          + ' aria-label="Mundo ' + lv + ', ' + esc(nm) + ', ' + esc(tag) + '. Bloqueado: vence al guardián del mundo anterior para entrar.">'
          + ring + '<span class="w-lk">' + lockSvg + '</span></button>';
      }
      var sel = lv === selLevel;
      var stateTxt = complete ? 'Dominado, 100% completado'
        : (done > 0 ? done + ' de ' + total + ' lecciones, ' + pct + ' por ciento'
                    : total + ' lecciones, sin empezar');
      var pcLine = complete ? '<span class="w-done">' + chkSvg + '</span>' : '<span class="w-pc">' + done + '/' + total + '</span>';
      return '<button class="world' + (sel ? ' on' : '') + (complete ? ' complete' : '') + '" type="button" data-lvl="' + lv + '" style="' + vars + '"'
        + (sel ? ' aria-current="true"' : '')
        + ' aria-label="Mundo ' + lv + ', ' + esc(nm) + ', ' + esc(tag) + '. ' + stateTxt + (sel ? '. Seleccionado' : '') + '.">'
        + ring + pcLine + '</button>';
    }).join("");
    return '<div class="worlds worlds--lite" role="group" aria-label="Mundos: niveles A1 a C2">' + html + '</div>';
  }

  function worldsSection(built, selLevel) {
    return '<section class="worlds-sec worlds-sec--lite" aria-label="Selección de mundo">'
      + worldsRibbon(built, selLevel) + '</section>';
  }

  /* mapa: id de lección -> índice de parada en el render actual (para animar al avatar);
     AVATAR_LESSON = id de la lección donde descansa el gato (o "boss:NIVEL" si el mundo está listo). */
  var TRAIL_STOPS = {}, _indexFirst = true, AVATAR_LESSON = null;
  /* ¿el sendero muestra el mundo entero o sólo hasta donde llega la persona? */
  var _mapExpanded = false;

  function nodeHtml(lid, built, currentId, dx, stop) {
    var l = L[lid]; if (!l) return "";
    var stt = PATH.status(lid, built);
    var n = l.exercises ? l.exercises.length : 0;
    var glyph, attr, cls = "wbtn", wrapCls = "wnode", aria, label = "", stars = "", dis = "";
    if (stt === "completed") {
      cls += " completed"; wrapCls += " done"; glyph = nodeGlyph("completed"); attr = 'data-go="' + esc(lid) + '"';
      var sc = PATH.getScore(lid), s = PATH.stars(sc != null ? sc : 70), sh = '<span class="wstars" aria-hidden="true">';
      for (var i = 0; i < 3; i++) sh += (i < s ? '<i>&#9733;</i>' : '<span class="off">&#9733;</span>');
      stars = sh + "</span>";
      aria = l.title + " — completado" + (sc != null ? ", " + sc + " por ciento" : "");
    } else if (stt === "open") {
      cls += " open"; glyph = nodeGlyph("open"); attr = 'data-go="' + esc(lid) + '"';
      if (lid === currentId) {
        cls += " is-current";
        label = '<span class="wlabel">' + (Object.keys(built.completed).length ? "Continuar" : "Empieza") + '</span>';
      }
      aria = l.title + " — desbloqueado, " + n + " ejercicios, " + (l.xpReward || 0) + " XP";
    } else {
      cls += " locked"; wrapCls += " locked"; glyph = nodeGlyph("locked"); attr = 'data-locked="1"'; dis = ' aria-disabled="true"';
      aria = l.title + " — bloqueado, completa la lección anterior";
    }
    return '<div class="' + wrapCls + '" data-stop="' + stop + '" style="--dx:' + dx + 'px">' + label
      + '<button class="' + cls + '" ' + attr + ' aria-label="' + esc(aria) + '"' + dis + '>' + glyph + '</button>'
      + stars + '<span class="wtitle">' + esc(l.title) + '</span></div>';
  }

  /* mini-reto por destreza (repaso) — subordinado al Guardián del mundo */
  function castleHtml(selLevel, sk, built, dx, stop) {
    var meta = PATH.SKILLS[sk], rid = "review:" + selLevel + ":" + sk;
    var stt = P ? P.getState() : {};
    var mastered = !!((stt.achievements || {})["master:" + selLevel + ":" + sk]);
    var rsc = PATH.getScore(rid);
    var aria = "Mini-reto de " + meta.label + (mastered ? ", superado" + (rsc != null ? ", mejor " + rsc + " por ciento" : "") : ", desafío de destreza disponible");
    var crest = pxOn() ? VESPER_MAPPX.glyph("crest") : '<svg class="wcrest" viewBox="0 0 28 30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'
      + '<path d="M14 2.4l9.6 3.7v7.7c0 6.6-4.8 10.6-9.6 13.4-4.8-2.8-9.6-6.8-9.6-13.4V6.1z"/><path d="m10.2 14.4 3 3 5.6-5.8"/></svg>';
    return '<div class="wnode mini' + (mastered ? " done" : "") + '" data-stop="' + stop + '" style="--dx:' + dx + 'px">'
      + '<span class="wlabel mini-lb">Mini-reto</span>'
      + '<button class="wbtn castle mini' + (mastered ? " completed" : "") + '" data-go="' + esc(rid) + '" aria-label="' + esc(aria) + '">' + crest + '</button>'
      + '<span class="wtitle">' + esc(meta.label) + (rsc != null ? ' · ' + rsc + '%' : '') + '</span></div>';
  }

  /* Guardián del mundo: 3 estados — locked / ready / conquered */
  function bossNodeHtml(selLevel, built, dx, stop) {
    var bm = bossMeta(selLevel);
    var available = PATH.bossUnlocked(selLevel, built);   // el jefe siempre se puede enfrentar
    var passed = !!(P && P.bossPassed && P.bossPassed(selLevel));
    var bid = "boss:" + selLevel;
    var beacon = '<svg class="wbeacon" viewBox="0 0 32 34" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'
      + '<path class="beam" d="M16 5.6 18.8 1.4M16 5.6 13.2 1.4M16 5.6l5.6-1.2M16 5.6l-5.6-1.2"/>'
      + '<circle cx="16" cy="7.4" r="2.2"/>'
      + '<path d="M12 31h8M12.8 31l1.4-12h3.6l1.4 12M12 19h8l-1-4.4h-6z"/></svg>';
    var cls = "wbtn boss", attr, label, title, aria;
    if (passed) {
      cls += " conquered"; attr = 'data-go="' + bid + '"';
      label = '<span class="wlabel boss-lb">Umbral superado</span>';
      title = bm.name; aria = bm.name + ", guardián vencido. Repetir el examen.";
    } else if (available) {
      cls += " ready"; attr = 'data-go="' + bid + '"';
      label = '<span class="wlabel boss-lb">El Guardián</span>';
      title = bm.name; aria = bm.name + ", examen del mundo disponible. Véncelo para abrir el siguiente nivel (no hace falta terminar las lecciones).";
    } else {
      cls += " locked"; attr = 'data-locked-boss="1"';
      label = '<span class="wlabel boss-lb">Jefe del mundo</span>';
      title = bm.name; aria = bm.name + ", bloqueado.";
    }
    return '<div class="wnode wboss-node' + (passed ? " done" : "") + '" data-stop="' + stop + '" style="--dx:' + dx + 'px">'
      + label + '<button class="' + cls + '" ' + attr + ' aria-label="' + esc(aria) + '">'
      + (BOSS_PORTRAIT[selLevel] ? '<img class="boss-node-photo" src="' + BOSS_PORTRAIT[selLevel] + '" alt="" loading="lazy" decoding="async" onerror="window.__vbossFallback(this,\'' + selLevel + '\')">' : beacon)
      + '</button>'
      + '<span class="wtitle">' + esc(title) + '</span>'
      + (passed ? '<span class="wbridge" aria-hidden="true"></span>' : '') + '</div>';
  }

  /* ===== El decorado del mundo ==============================================
     Piezas ilustradas (casa, farol, pino, torre, cristal…) generadas en el
     estilo grabado de la marca —navy con filete de oro— y recortadas a WEBP
     transparente por _scripts/slice_map_props.py.

     Vienen a sustituir a las ~834 formas que el generador de terreno sembraba
     por los márgenes: aquéllas se pintaban al 20 % de opacidad y salían medio
     recortadas por el borde, así que no leían como paisaje sino como ruido.
     Éstas son DOCE, van a tamaño real y a plena opacidad, y están colocadas a
     mano para que no pisen ni el sendero ni los rótulos.
     ========================================================================= */
  var WORLD_PROPS = {
    A1: ["p_a1_1", "p_a1_2", "p_a1_3", "p_a1_4", "p_a1_5"],   /* casa, farol, seto, árbol, pozo */
    A2: ["p_a2_1", "p_a2_2", "p_a2_3", "p_a2_4", "p_a2_5"],   /* pino, setas, roca, poste, helecho */
    B1: ["p_b1_1", "p_b1_2", "p_b1_4", "p_b1_5"],             /* casa, reloj, torre, topiario */
    B2: ["p_b2_1", "p_b2_2", "p_b2_3", "p_b2_4"],             /* rascacielos, obelisco, cima, arco */
    C1: ["p_c1_1", "p_c1_2", "p_c1_4", "p_c1_5"],             /* planeta, cristales, estrella, rosa */
    C2: ["p_c2_1", "p_c2_2", "p_c2_3", "p_c2_4"]              /* torreón, arco, cristal, cofre */
  };
  /* Los huecos: alto en % del mapa, margen, sangrado en % y CAJA en px.
     La caja se da como máximo de ancho Y de alto, no como ancho a secas: las
     piezas van de 52x200 (el farol) a 200x110 (el banco), así que fijando sólo
     el ancho el farol salía de 220px de alto y se comía la pantalla. Con una
     caja, cada pieza se ajusta dentro conservando su proporción y todas pesan
     lo mismo en la composición.

     El mapa mide 340 y los nodos vagan ±64 desde el centro, así que a cada
     lado queda una franja de ~76px: de ahí que ninguna caja pase de 84. */
  var PROP_SLOTS = [
    { t:  7, s: "L", o: 0, w: 84, h: 78 }, { t: 14, s: "R", o: 1, w: 62, h: 88 },
    { t: 21, s: "L", o: 2, w: 58, h: 58 }, { t: 29, s: "R", o: 0, w: 78, h: 76 },
    { t: 37, s: "L", o: 1, w: 72, h: 82 }, { t: 45, s: "R", o: 3, w: 54, h: 56 },
    { t: 53, s: "L", o: 0, w: 82, h: 80 }, { t: 61, s: "R", o: 1, w: 66, h: 70 },
    { t: 69, s: "L", o: 3, w: 56, h: 58 }, { t: 77, s: "R", o: 0, w: 76, h: 78 },
    { t: 85, s: "L", o: 1, w: 62, h: 66 }, { t: 93, s: "R", o: 2, w: 58, h: 62 }
  ];
  /* Doce huecos fijos alcanzaban para un mapa corto, pero el sendero mide
     de 15 a 50 paradas: con el mundo desplegado quedaban tramos de una
     pantalla entera sin nada. Ahora los huecos salen del largo real —una
     pieza cada ~1,15 paradas, alternando lados— y las tallas recorren
     PROP_SLOTS. Las piezas repetidas se reflejan una sí y otra no para que
     el mismo farol no se lea como un sello. */
  function propsLayer(lv, nStops) {
    if (pxOn()) return VESPER_MAPPX.propsLayer(lv, nStops, trnd);
    if (ilOn()) return VESPER_MAPIL.propsLayer(lv, nStops, trnd);
    var set = WORLD_PROPS[lv];
    if (!set || !set.length) return "";
    var N = Math.max(PROP_SLOTS.length, Math.round((nStops || 0) * 1.15));
    var h = '<div class="wprops" aria-hidden="true">';
    for (var i = 0; i < N; i++) {
      var s = PROP_SLOTS[i % PROP_SLOTS.length];
      var side = (i % 2) ? "R" : "L";
      var top = ((i + 0.5) / N) * 100 + (trnd(i + 3) - 0.5) * (60 / N);
      top = Math.max(1, Math.min(95, top));
      /* el desfase evita que la misma pieza caiga siempre en el mismo lado */
      var f = set[(i + Math.floor(i / set.length)) % set.length];
      var flip = (Math.floor(i / set.length) % 2) ? "transform:scaleX(-1);" : "";
      /* La caja va FIJA (width/height + object-fit:contain), no como máximo:
         así mide lo mismo antes de que la imagen lazy llegue, el mapa no salta
         al cargar y placeProps() puede esquivar rótulos desde el primer pintado. */
      h += '<img src="assets/images/map/' + f + '.webp" alt="" loading="lazy" decoding="async"'
        + ' style="top:' + top.toFixed(2) + '%;' + (side === "L" ? "left" : "right") + ':' + s.o + '%;' + flip
        + 'width:' + s.w + 'px;height:' + s.h + 'px;object-position:' + (side === "L" ? "left" : "right") + ' center">';
    }
    return h + '</div>';
  }
  /* Vida entre las piezas: un polvo de estrellas que titila (dos capas de
     fondo, cero nodos) y luciérnagas del color del mundo, tantas como pida
     el largo del sendero, con posición determinista para que no bailen
     entre re-pintados. */
  function glowLayer(nStops) {
    var n = Math.max(6, Math.round((nStops || 0) * 0.7)), h = '<div class="wglow" aria-hidden="true"><b></b><b></b>';
    for (var i = 0; i < n; i++) {
      var side = trnd(i * 2 + 1) < 0.5, x = side ? 2 + trnd(i + 11) * 20 : 78 + trnd(i + 11) * 20;
      h += '<i style="top:' + (((i + trnd(i + 5)) / n) * 100).toFixed(1) + '%;left:' + x.toFixed(1) + '%;'
        + 'animation-delay:-' + (trnd(i + 7) * 9).toFixed(1) + 's;animation-duration:' + (7 + trnd(i + 9) * 6).toFixed(1) + 's"></i>';
    }
    return h + '</div>';
  }

  function worldMap(selLevel, built) {
    var g = built.levels[selLevel];
    var banner = worldBanner(selLevel, built);
    if (!g || !g.total) return banner + '<p class="muted" style="text-align:center;margin:24px 0">Próximamente más lecciones en este mundo.</p>';
    var worldNo = PATH.LEVELS.indexOf(selLevel) + 1;
    /* "continuar" LOCAL del mundo: primera lección abierta (desbloqueada y sin completar)
       en el orden de render — ahí descansa el gato (no el continue global, que puede
       apuntar a otro nivel). */
    var localCurId = null;
    PATH.SKILL_ORDER.forEach(function (sk) {
      var ids = g.bySkill[sk]; if (!ids) return;
      ids.forEach(function (id) { if (!localCurId && !built.completed[id] && PATH.status(id, built) === "open") localCurId = id; });
    });
    /* ---- pliegue del sendero ----------------------------------------
       Un mundo trae hasta 47 lecciones y para quien empieza 42 están
       bloqueadas: el mapa medía 7.300px y la única lección jugable caía
       fuera de pantalla. Por defecto dibujamos sólo hasta el grupo de
       destreza donde está la persona; el resto se ofrece con un botón.

       Se pliega ANTES de generar, no con CSS: paintTrail() mide el rect
       de cada [data-stop] y data-cur es un índice dentro de esa lista,
       así que ocultar nodos ya renderizados descuadraría sendero y gato.
       Al generar menos paradas, si/curStop/TRAIL_STOPS siguen cuadrando. */
    /* Dentro de cada destreza sólo dibujamos hasta un poco más allá de donde
       llega la persona: lo alcanzado + LOOKAHEAD candados como zanahoria. Una
       destreza totalmente bloqueada no se dibuja. Así el sendero pasa de 47
       paradas a ~15 sin dejar de ser continuo. */
    var LOOKAHEAD = 2, hiddenN = 0, nChecks = 0;
    var si = 0, curStop = -1, parts = "";
    TRAIL_STOPS = {};
    PATH.SKILL_ORDER.forEach(function (sk) {
      var ids = g.bySkill[sk]; if (!ids || !ids.length) return;
      var meta = PATH.SKILLS[sk];
      var doneN = ids.filter(function (id) { return built.completed[id]; }).length;

      var vis = ids;
      if (!_mapExpanded) {
        var lastReach = -1, k;
        for (k = 0; k < ids.length; k++) if (PATH.status(ids[k], built) !== "locked") lastReach = k;
        if (lastReach < 0) { hiddenN += ids.length; return; }   /* destreza aún fuera de alcance */
        vis = ids.slice(0, Math.min(ids.length, lastReach + 1 + LOOKAHEAD));
        hiddenN += ids.length - vis.length;
      }

      nChecks++;
      var ckPct = ids.length ? Math.round((doneN / ids.length) * 100) : 0;
      parts += '<div class="wcheck" role="separator" aria-label="' + esc(meta.label) + ', ' + doneN + ' de ' + ids.length + ' completadas">'
        + '<span class="ck-ic" aria-hidden="true">' + (SKILL_ICONS[sk] || "") + '</span>' + esc(meta.label)
        + '<span class="ct">' + doneN + '/' + ids.length + '</span>'
        + '<span class="ck-bar" aria-hidden="true"><i style="width:' + ckPct + '%"></i></span></div>';
      vis.forEach(function (id) {
        if (id === localCurId) curStop = si;
        TRAIL_STOPS[id] = si;
        parts += nodeHtml(id, built, localCurId, dxFor(si), si); si++;
      });
      if (ids.length >= 2 && doneN === ids.length) { parts += castleHtml(selLevel, sk, built, dxFor(si), si); si++; }
    });
    if (!parts) return banner + '<p class="muted" style="text-align:center;margin:24px 0">Próximamente más lecciones en este mundo.</p>';
    /* Guardián del mundo: siempre la última parada del sendero */
    var bossStop = si;
    parts += bossNodeHtml(selLevel, built, dxFor(si), si); si++;
    TRAIL_STOPS["boss:" + selLevel] = bossStop;
    if (curStop < 0) curStop = bossStop;            // mundo completo => el gato espera junto al jefe
    AVATAR_LESSON = localCurId || ("boss:" + selLevel);
    var t = WORLD_THEME[selLevel] || {};
    /* El terreno de la isla NO puede ser el mismo archivo que el banner: al
       repetir la misma lámina arriba (cabecera) y abajo (fondo de la isla) se
       veía como dos imágenes encimadas. Cada superficie lleva la suya. */
    var terrainSrc = WORLD_TERRAIN[selLevel] || "";
    /* absoluta: una url() dentro de una variable CSS se resuelve contra la hoja
       que la usa (assets/css/leccion.css), no contra la página */
    var terrain = terrainSrc ? (";--w-terrain:url(" + new URL(terrainSrc, location.href).href + ")") : "";
    var startPennant = '<div class="wstart" aria-hidden="true"><span>' + (WORLD_UMBRAL[selLevel] || ('Mundo ' + worldNo)) + '</span></div>';
    var pj = currentLook();
    /* worldVars también en .wsky: el resplandor del horizonte y el color de
       la noche viven ahí, y .wsky es PADRE de .wisland, así que no heredaba
       el acento del mundo (se quedaba en el oro por defecto en los 6). */
    var px = pxOn(), il = !px && ilOn();
    var scene = '<div class="wsky' + (px ? ' is-pixel' : '') + (il ? ' is-illus' : '') + '" style="' + worldVars(t) + (px ? VESPER_MAPPX.vars(selLevel, t) : '') + (il ? VESPER_MAPIL.vars(selLevel) : '') + '">'
      + '<div class="wisland" data-world="' + selLevel + '" style="' + worldVars(t) + terrain + '">'
      + (px ? '<div class="wpx-ground" aria-hidden="true"></div>' : '')
      + (il ? '<div class="wil-ground" aria-hidden="true"></div>' : '')
      + '<div class="watmo" aria-hidden="true"></div>'
      + '<div class="wmap" id="wmap" data-world="' + selLevel + '" data-cur="' + curStop + '" style="' + worldVars(t) + '">'
      /* El paisaje: TRES hitos grabados repartidos a lo largo del recorrido,
         sacados de las láminas que ya ilustran ese mundo y recortados a
         máscara alfa, así que el color lo pone el acento y no el archivo.
         Sustituye a las ~834 formas SVG que el generador sembraba por los
         márgenes: allí eran casitas a medio recortar, aquí son lugares por
         los que pasas. Tres elementos en lugar de ochocientos. */
      + '<div class="wscape" aria-hidden="true"><i></i><i></i><i></i></div>'
      + glowLayer(si + nChecks) + propsLayer(selLevel, si + nChecks)
      /* Sendero: tres trazos, no siete. .wtrail-bed es la calzada (le da
         cuerpo al camino), .wtrail-line la ruta que falta —y la que MIDE el
         avatar con offset-path—, .wtrail-done la pisa en oro hasta el nodo
         actual. Se fueron road/tex/glow (la misma "d" pintada tres veces más)
         y la cuenta-cometa, que animaba un drop-shadow en bucle infinito. */
      /* en el ilustrado, un trazo más DEBAJO de todo: el contorno navy del camino */
      + '<svg class="wtrail" aria-hidden="true" focusable="false" preserveAspectRatio="none">' + (il ? '<path class="wil-edge"/>' : '') + '<path class="wtrail-bed"/><path class="wtrail-line"/><path class="wtrail-done"/></svg>'
      + (px ? '<canvas class="wpx-road" aria-hidden="true"></canvas>' : '')
      + '<div class="wavatar' + (pj.animal ? ' has-pelaje' : '') + '" data-pelaje="' + pj.pelaje + '" aria-hidden="true">'
      + '<img class="wcat" src="' + pj.src + '" alt="" decoding="async">'
      + '<span class="wacc">' + pj.svg + '</span><span class="wfx" aria-hidden="true"></span>' + walkerHtml(pj.pelaje) + sitterHtml(pj.pelaje) + '</div>'
      + ambLayer(t.mapN || 3, true) + startPennant + parts
      + '</div></div></div>';
    /* el botón vive FUERA de .wmap: no lleva data-stop y no entra en la medición */
    var moreBtn = hiddenN > 0
      ? '<div class="wmore"><button class="wmore__btn" type="button" id="mapMore">'
        + 'Ver las ' + hiddenN + ' lecciones restantes de este mundo'
        + '<span class="wmore__sub">Se desbloquean conforme avanzas</span></button></div>'
      : "";
    return banner + scene + moreBtn;
  }

  /* ===== Estilo Minimalista (vesper_style.js): el mundo como LISTA ========
     Mismo contenido y mismo orden que worldMap() (destrezas en PATH.SKILL_ORDER,
     mini-reto al cerrar una destreza, Guardián al final) y el mismo pliegue
     (lo alcanzado + LOOKAHEAD candados), pero en renglones: estado, título,
     datos y flecha. Usa data-go / data-locked / data-locked-boss, así que
     renderIndex() lo cablea igual que al mapa. Sin sendero ni avatar: no hay
     #wmap, y paintTrail() / el gato se saltan solos. */
  function minOn() { return document.documentElement.getAttribute("data-vesper-style") === "minimal"; }
  var MROW_ICN = {
    completed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6.5 12.4 3.6 3.6 7.4-7.8"/></svg>',
    open: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 6.6v10.8l8.6-5.4z"/></svg>',
    locked: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.8" y="10.8" width="12.4" height="9" rx="2"/><path d="M8.8 10.8V8.3a3.2 3.2 0 0 1 6.4 0v2.5"/></svg>',
    go: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>'
  };

  /* ---- Láminas (2026-11-06) ------------------------------------------------
     El dueño: el minimalista "se ve demasiado blanco, demasiado vacío" y pidió
     usar las imágenes sencillas que ya hicimos para las lecciones. Son las
     láminas theme_*.jpg (grabado crema sobre lino navy). _scripts/minimal_marks/
     make_line_marks.py las recorta como MÁSCARA (assets/images/lessons/line/
     <tema>.webp) y aquí se pintan con el oro del tema sobre el tono más oscuro
     del tema (--m-plate en vesper_minimal.css): una sola imagen sirve para los
     ocho temas de color, claros u oscuros.
     Cada lección recibe la lámina de su tema leyendo el título: la primera
     regla que coincide gana; si ninguna, decide la pista (track). */
  var MARK_DIR = "assets/images/lessons/line/";
  var MARK_RULES = [
    [/caf(e|eteria)\b|coffee/, "morning"],
    [/restaurant|comida|\bfood|drink|bebida/, "food"],
    [/market|mercado|shopping|compras|comprar/, "shopping"],
    [/\bropa\b|cloth|fashion/, "fashion"],
    [/famil/, "family"],
    [/invit/, "celebration"],
    [/color/, "art"],
    [/artificial intelligence|inteligencia artificial/, "ai"],
    [/phone|telefon|llamar|voicemail|calls\b/, "phone"],
    [/technolog|tecnolog|internet|podcast/, "ai"],
    [/negotiat|negocia/, "negotiation"],
    [/meeting|presentation|business|pitch|team update|chairing/, "business"],
    [/e-?mail|correo/, "mail"],
    [/apolog|disculp|sorry|bad news/, "relationship"],
    [/psycholog|bias|power of habits|attention|neuroplastic|\bmind\b/, "mind"],
    [/trend/, "finance"],
    [/money|bank|banco|econom|financ|dinero|development aid/, "finance"],
    [/\bjob|trabaj|work\b|working|career|office|oficina|interview|entrevista|profession|remote|gig economy|four-day|customers|feedback/, "career"],
    [/casa\b|house|\bhome|hogar|household/, "home"],
    [/philosoph|happiness|ethic|trolley|paradox|progress and doubt/, "philosophy"],
    [/rutina|routine|dia a dia|a day with|normal day|good morning/, "morning"],
    [/hora\b|la hora|fechas|\bdias\b|days|calendar|numer|number/, "calendar"],
    [/viaj|travel|airport|aeropuerto|holiday|\btrip|abroad|vacacion/, "travel"],
    [/urbaniz/, "city"],
    [/garden|jardin|environment|planet|planeta|nature|naturaleza|renewable|photosynth|mountain|montana/, "nature"],
    [/direccion|direction|ciudad|\bcity|lugares|places/, "map"],
    [/clima|weather|estaciones|season/, "weather"],
    [/animal|\bzoo\b/, "animals"],
    [/\bsalud\b|medic|health|doctor|sleep|placebo|well-being|cuerpo|\bbody/, "medicine"],
    [/sport|deporte/, "sports"],
    [/hobbies|tiempo libre|free time|pasatiempo/, "leisure"],
    [/film|movie|pelicula/, "cinema"],
    [/news|noticia|media\b|report(ed|ing)? (speech|verbs)|passive/, "news"],
    [/debate|disagree|opinion|agree|counter|conced/, "debate"],
    [/complain|quej|diplomat|tact\b|polite|cortes/, "diplomacy"],
    [/siente|feeling|sentimiento|emotion|emocion|interjec|personality/, "relationship"],
    [/lecture|campus|study|estudi|academic/, "education"],
    [/histor/, "history"],
    [/lost|wallet|myster/, "mystery"],
    [/pais|countr|nacionalidad|nationalit/, "globe"],
    [/saludar|saludo|greet|presentar|introduc|small talk|despedir|conversation|verb "to be"|to be y presente|preguntas wh/, "conversation"],
    [/question|pregunta|clarification|repit|perdon/, "question"],
    [/writ|escrib|report|cohesion|register|style/, "writing"],
    [/imperativ|instruction/, "diagnostic"],
    [/deduc|guessing/, "mystery"],
    [/must|have to|should have|obligation/, "justice"],
    [/\bcan\b|ability|habilidad/, "fitness"],
    [/conditional|wish|if only/, "fantasy"],
    [/compar|superlat/, "achievement"],
    [/future|futuro|\bwill\b|going to/, "future"],
    [/perfect|continuous|continuo/, "time"],
    [/past|pasado|used to|regular/, "history"],
    [/preposicion.*tiempo|in \/ on \/ at/, "calendar"],
    [/preposi/, "map"],
    [/present simple|do \/ does/, "morning"],
    /* gramática pura: un tema por familia, para que la lista no repita
       la misma lámina diez veces */
    [/there is|there are|causative/, "home"],
    [/countable|contable|cuantific|quantif/, "food"],
    [/plural/, "animals"],
    [/relative|conjunc|participle|ellipsis|substitut|nominal|sentence|article|articulo/, "writing"],
    [/reflexiv/, "mind"],
    [/pronoun|pronombre|posesiv|possess|genitiv/, "family"],
    [/adjective|adjetivo/, "art"],
    [/frecuenc|frequency/, "calendar"],
    [/adverb|adverbio/, "sports"],
    [/demostrativ|demonstrativ/, "shopping"],
    [/like, love/, "relationship"],
    [/gerund|infinitive/, "leisure"],
    [/too y enough|too and enough/, "weather"],
    [/subjunct|formal struct/, "justice"],
    [/invers|cleft|emphas/, "literature"],
    [/idiom|phrasal|collocation|word formation|vocabul|nuance|connotation|precision|rhetoric|tone|language change/, "literature"]
  ];
  var MARK_TRACK = [
    [/listen|escucha/, "retro"], [/read|lectura/, "literature"], [/business/, "business"],
    [/vocab/, "literature"], [/functional|expresion|uso|use of|practic/, "conversation"]
  ];
  /* cinco láminas por mundo para la cabecera: el teléfono muestra las tres
     del centro (los mismos temas que el mapa grabado), la pantalla ancha
     suma las de los extremos */
  var WORLD_MARKS = {
    A1: ["food", "home", "family", "morning", "celebration"],
    A2: ["map", "weather", "nature", "animals", "leisure"],
    B1: ["city", "map", "globe", "travel", "phone"],
    B2: ["mail", "career", "business", "finance", "negotiation"],
    C1: ["science", "time", "future", "mind", "space"],
    C2: ["philosophy", "literature", "storybook", "fantasy", "history"]
  };
  function fold(s) {
    s = String(s || "").toLowerCase();
    return s.normalize ? s.normalize("NFD").replace(/[̀-ͯ]/g, "") : s;
  }
  var _marks = {};
  function markFor(lid) {
    if (_marks[lid]) return _marks[lid];
    var l = L[lid] || {}, t = fold(l.title), tr = fold(l.track), k = "", i;
    for (i = 0; i < MARK_RULES.length && !k; i++) if (MARK_RULES[i][0].test(t)) k = MARK_RULES[i][1];
    for (i = 0; i < MARK_TRACK.length && !k; i++) if (MARK_TRACK[i][0].test(tr)) k = MARK_TRACK[i][1];
    return (_marks[lid] = k || "education");
  }
  /* la máscara va EN LÍNEA (no en una variable CSS): un url() dentro de una
     custom property se resolvería contra assets/css/, no contra la página */
  function markEl(key, cls) {
    var u = MARK_DIR + key + ".webp";
    return '<i class="mk' + (cls ? " " + cls : "") + '" style="-webkit-mask-image:url(' + u + ');mask-image:url(' + u + ')"></i>';
  }
  function plate(key, cls) {
    return '<span class="mplate' + (cls ? " " + cls : "") + '" aria-hidden="true">' + markEl(key) + '</span>';
  }
  /* cabecera del mundo: tres grabados sobre una línea de horizonte */
  function worldBand(selLevel) {
    var k = WORLD_MARKS[selLevel] || WORLD_MARKS.A1;
    return '<div class="mband" aria-hidden="true">'
      + markEl(k[0], "mband__x") + markEl(k[1], "mband__a") + markEl(k[2], "mband__b")
      + markEl(k[3], "mband__c") + markEl(k[4], "mband__x")
      + '<span class="mband__rule"></span>'
      + '<span class="mband__st" style="left:9%;top:22%">&#10022;</span>'
      + '<span class="mband__st is-sm" style="left:31%;top:12%">&#10022;</span>'
      + '<span class="mband__st is-sm" style="right:27%;top:18%">&#10022;</span>'
      + '<span class="mband__st" style="right:8%;top:30%">&#10022;</span>'
      + '</div>';
  }

  function lessonRow(lid, built, currentId) {
    var l = L[lid]; if (!l) return "";
    var stt = PATH.status(lid, built);
    var n = l.exercises ? l.exercises.length : 0;
    var cls = "mrow", attr, dis = "", meta, aria, tag = "";
    if (stt === "completed") {
      var sc = PATH.getScore(lid), s = PATH.stars(sc != null ? sc : 70), st = "";
      for (var i = 0; i < 3; i++) st += i < s ? "&#9733;" : '<span class="off">&#9733;</span>';
      cls += " is-done"; attr = 'data-go="' + esc(lid) + '"';
      meta = '<span class="mrow__stars" aria-hidden="true">' + st + '</span>' + (sc != null ? ' · ' + sc + '%' : '') + ' · Repetir';
      aria = l.title + " — completado" + (sc != null ? ", " + sc + " por ciento" : "");
    } else if (stt === "open") {
      cls += " is-open"; attr = 'data-go="' + esc(lid) + '"';
      if (lid === currentId) {
        cls += " is-current";
        tag = '<span class="mrow__tag">' + (Object.keys(built.completed).length ? "Continuar" : "Empieza") + '</span>';
      }
      meta = n + ' ejercicios · +' + (l.xpReward || 0) + ' XP';
      aria = l.title + " — desbloqueado, " + n + " ejercicios, " + (l.xpReward || 0) + " XP";
    } else {
      cls += " is-locked"; attr = 'data-locked="1"'; dis = ' aria-disabled="true"';
      meta = 'Se abre al completar la anterior';
      aria = l.title + " — bloqueado, completa la lección anterior";
    }
    /* la lámina de la lección + una insignia de estado en su esquina: palomita
       (hecha), play (la de ahora) o candado; las abiertas no llevan insignia */
    var badge = stt === "completed" ? MROW_ICN.completed
      : stt === "locked" ? MROW_ICN.locked
      : (lid === currentId ? MROW_ICN.open : "");
    return '<li><button type="button" class="' + cls + '" ' + attr + dis + ' aria-label="' + esc(aria) + '">'
      + '<span class="mrow__pl">' + plate(markFor(lid)) + (badge ? '<span class="mrow__bd">' + badge + '</span>' : '') + '</span>'
      + '<span class="mrow__tx"><span class="mrow__t">' + esc(l.title) + '</span><span class="mrow__m">' + meta + '</span></span>'
      + tag + '<span class="mrow__go">' + (stt === "locked" ? "" : MROW_ICN.go) + '</span></button></li>';
  }
  function reviewRow(selLevel, sk) {
    var meta = PATH.SKILLS[sk], rid = "review:" + selLevel + ":" + sk;
    var stt = P ? P.getState() : {};
    var mastered = !!((stt.achievements || {})["master:" + selLevel + ":" + sk]);
    var rsc = PATH.getScore(rid);
    return '<li><button type="button" class="mrow mrow--review' + (mastered ? " is-done" : " is-open") + '" data-go="' + esc(rid) + '"'
      + ' aria-label="' + esc("Mini-reto de " + meta.label + (mastered ? ", superado" : ", disponible")) + '">'
      + '<span class="mrow__pl">' + plate("achievement") + '<span class="mrow__bd">' + (mastered ? MROW_ICN.completed : shieldSvg("")) + '</span></span>'
      + '<span class="mrow__tx"><span class="mrow__t">Mini-reto de ' + esc(meta.label) + '</span>'
      + '<span class="mrow__m">' + (mastered ? "Superado" + (rsc != null ? " · mejor " + rsc + "%" : "") : "Repaso de toda la destreza") + '</span></span>'
      + '<span class="mrow__go">' + MROW_ICN.go + '</span></button></li>';
  }
  function bossRow(selLevel, built) {
    var bm = bossMeta(selLevel);
    var available = PATH.bossUnlocked(selLevel, built);
    var passed = !!(P && P.bossPassed && P.bossPassed(selLevel));
    var bid = "boss:" + selLevel, cls = "mrow mrow--boss", attr, sub, aria;
    if (passed) { cls += " is-done"; attr = 'data-go="' + bid + '"'; sub = "Vencido · repetir el examen"; aria = bm.name + ", guardián vencido. Repetir el examen."; }
    else if (available) { cls += " is-open"; attr = 'data-go="' + bid + '"'; sub = "Examen del mundo · abre el siguiente nivel"; aria = bm.name + ", examen del mundo disponible."; }
    else { cls += " is-locked"; attr = 'data-locked-boss="1"'; sub = "Examen del mundo · bloqueado"; aria = bm.name + ", bloqueado."; }
    var face = BOSS_PORTRAIT[selLevel]
      ? '<img src="' + BOSS_PORTRAIT[selLevel] + '" alt="" loading="lazy" decoding="async" onerror="this.outerHTML=\'\'">' : shieldSvg("");
    return '<button type="button" class="' + cls + '" ' + attr + ' aria-label="' + esc(aria) + '">'
      + '<span class="mrow__st mrow__st--face">' + face + '</span>'
      + '<span class="mrow__tx"><span class="mrow__ey">El Guardián</span><span class="mrow__t">' + esc(bm.name) + '</span><span class="mrow__m">' + sub + '</span></span>'
      + '<span class="mrow__go">' + (passed || available ? MROW_ICN.go : "") + '</span></button>';
  }
  function worldList(selLevel, built) {
    var g = built.levels[selLevel];
    var banner = worldBanner(selLevel, built);
    var empty = banner + '<p class="muted" style="text-align:center;margin:24px 0">Próximamente más lecciones en este mundo.</p>';
    if (!g || !g.total) return empty;
    var localCurId = null;
    PATH.SKILL_ORDER.forEach(function (sk) {
      (g.bySkill[sk] || []).forEach(function (id) { if (!localCurId && !built.completed[id] && PATH.status(id, built) === "open") localCurId = id; });
    });
    var LOOKAHEAD = 2, hiddenN = 0, out = "";
    TRAIL_STOPS = {}; AVATAR_LESSON = localCurId || ("boss:" + selLevel);
    PATH.SKILL_ORDER.forEach(function (sk) {
      var ids = g.bySkill[sk]; if (!ids || !ids.length) return;
      var meta = PATH.SKILLS[sk];
      var doneN = ids.filter(function (id) { return built.completed[id]; }).length;
      var vis = ids;
      if (!_mapExpanded) {
        var lastReach = -1, k;
        for (k = 0; k < ids.length; k++) if (PATH.status(ids[k], built) !== "locked") lastReach = k;
        if (lastReach < 0) { hiddenN += ids.length; return; }
        vis = ids.slice(0, Math.min(ids.length, lastReach + 1 + LOOKAHEAD));
        hiddenN += ids.length - vis.length;
      }
      var pct = Math.round((doneN / ids.length) * 100);
      out += '<section class="mlist" aria-label="' + esc(meta.label + ", " + doneN + " de " + ids.length + " completadas") + '">'
        + '<header class="mlist__head"><span class="mlist__ic" aria-hidden="true">' + (SKILL_ICONS[sk] || "") + '</span>'
        + '<h2 class="mlist__h">' + esc(meta.label) + '</h2><span class="mlist__ct">' + doneN + '/' + ids.length + '</span></header>'
        + '<div class="mlist__bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>'
        + '<ol class="mlist__rows">';
      vis.forEach(function (id) { out += lessonRow(id, built, localCurId); });
      if (ids.length >= 2 && doneN === ids.length) out += reviewRow(selLevel, sk);
      out += '</ol></section>';
    });
    if (!out) return empty;
    var more = hiddenN > 0
      ? '<div class="wmore"><button class="wmore__btn" type="button" id="mapMore">Ver las ' + hiddenN + ' lecciones restantes de este mundo'
        + '<span class="wmore__sub">Se desbloquean conforme avanzas</span></button></div>' : "";
    return banner + '<div class="mworld" style="' + worldVars(WORLD_THEME[selLevel] || {}) + '">' + out + more + bossRow(selLevel, built) + '</div>';
  }
  /* Vocabulario, Forja y Liga vuelven a ser FICHAS del hub en minimalista
     (en el estilo con diseño son las burbujas flotantes de headsHtml). */
  function practiceCards(selLevel, st) {
    _hubLevel = selLevel;
    var d = densData()[selLevel], hasDen = !!(d && d.branches && d.branches.length);
    var FJ = window.VESPER_FORJA, due = FJ ? FJ.dueCount() : 0;
    var arrow = MROW_ICN.go, h = "";
    /* cada ficha lleva su lámina: libros y pluma (palabras), pesas (la Forja
       es entrenamiento sin final), copa (la Liga) */
    var PRAC_MARK = { vocab: "literature", forja: "fitness", liga: "sports" };
    function card(tab, ic, title, sub, badge) {
      return '<button class="mprac__card" type="button" data-mtab="' + tab + '">'
        + (PRAC_MARK[tab] ? plate(PRAC_MARK[tab], "mprac__pl") : '<span class="mprac__ic" aria-hidden="true">' + ic + '</span>')
        + '<span class="mprac__tx"><b>' + title + '</b><span>' + sub + '</span></span>'
        + (badge ? '<em class="mprac__badge">' + badge + '</em>' : '') + '<span class="mprac__go">' + arrow + '</span></button>';
    }
    if (hasDen) {
      var pr = denProgress(d);
      h += card("vocab", BRANCH_ICN.book, "Vocabulario", d.branches.length + " salas · " + pr.done + "/" + pr.total + " tarjetas", "");
    }
    h += card("forja", window.__vforjaGlyph, "La Forja", esc(forjaSubline()), due ? (due > 99 ? "99+" : String(due)) : "");
    if (st && (st.xp || 0) > 0) h += card("liga", LIGA_GLYPH, "Liga semanal", "Tu posición de esta semana", "");
    return '<section class="mprac" aria-label="Práctica extra">' + h + '</section>';
  }
  function bindPracticeCards(selLevel) {
    each(".mprac__card[data-mtab]", function (b) {
      b.onclick = function () {
        var tab = b.getAttribute("data-mtab");
        if (tab === "vocab") { renderDen(selLevel); return; }
        openDrawer(tab, "r", selLevel, b);
      };
    });
  }

  /* ============================================================
     RECINTO TEMÁTICO DE VOCABULARIO ("ramas")
     ============================================================ */
  /* ilustración SVG de la estructura por tipo (casa, cueva, torre…) */
  var DEN_STRUCT = {
    house: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 30 32 12l22 18"/><path d="M15 28v22h34V28"/><rect x="27" y="38" width="10" height="12"/><rect x="19" y="31" width="7" height="6"/><rect x="38" y="31" width="7" height="6"/></svg>',
    cave: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 52c0-20 12-34 26-34s26 14 26 34"/><path d="M22 52c0-9 4.5-15 10-15s10 6 10 15"/><path d="M14 33l5 3M50 33l-5 3M32 22v6"/></svg>',
    harbor: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 10v30"/><circle cx="32" cy="16" r="4"/><path d="M18 34c0 9 6 14 14 14s14-5 14-14"/><path d="M12 34h10M42 34h10M8 52h48"/></svg>',
    tower: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 22h20v30H22z"/><path d="M20 22l3-8 3 4 3-6 3 6 3-4 3 6 3-4 3 8"/><rect x="28" y="40" width="8" height="12"/><path d="M27 30h10"/></svg>',
    observatory: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 50a18 18 0 0 1 36 0z"/><path d="M40 22l10-6M44 24l8 2"/><circle cx="36" cy="24" r="3"/><path d="M8 50h48"/></svg>',
    castle: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 26v26h36V26"/><path d="M14 26v-6h6v4h6v-4h6v4h6v-4h6v6"/><rect x="27" y="38" width="10" height="14"/><path d="M22 32h6M36 32h6"/></svg>'
  };
  /* iconos SVG por rama (clave semántica -> glifo); respaldo genérico */
  var BRANCH_ICN = {
    pot:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16l-1.4 8.2a2 2 0 0 1-2 1.8H7.4a2 2 0 0 1-2-1.8z"/><path d="M3 10h18M9 6c0-1.2 1-1.6 1.5-2M14 6c0-1.2 1-1.6 1.5-2"/></svg>',
    /* taza con plato y vapor (El café, A2; 2026-11-09) */
    cup:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H15.5M3 21h16M9 3.5c-.8.8-.8 1.7 0 2.5M12.5 3.5c-.8.8-.8 1.7 0 2.5"/></svg>',
    sofa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M3 12a2 2 0 0 1 2 2v3h14v-3a2 2 0 0 1 2-2 2 2 0 0 1 0 4v3H3v-3a2 2 0 0 1 0-4z"/></svg>',
    bed:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18V8M3 13h18v5M21 18v-4a2 2 0 0 0-2-2H9v3"/><circle cx="6.5" cy="10.5" r="1.6"/></svg>',
    leaf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-9 6-14 15-14 0 9-6 14-15 14z"/><path d="M5 19c3-5 6-7 11-9"/></svg>',
    compass:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
    bag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l1 12H5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    drop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/></svg>',
    bolt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>',
    anchor:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.4"/><path d="M12 7.4V21M5 13a7 7 0 0 0 14 0M5 13H3m16 0h2"/></svg>',
    flame:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2c.4 2.9-1.1 4.4-2.6 5.9C9 9.3 8 10.9 8 13a4.5 4.5 0 0 0 9 0c0-1.4-.5-2.6-1.3-3.6-.3.9-1 1.5-1.9 1.7 1-2.3.3-4.9-1.8-7.1z"/></svg>',
    globe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18"/></svg>',
    chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.2 7.7L3 21l1.9-5.6A8.5 8.5 0 1 1 21 11.5z"/></svg>',
    briefcase:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7.5" width="18" height="12" rx="2"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3 12h18"/></svg>',
    book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2 2 0 0 1 6 4h13v15H6a2 2 0 0 0-2 2z"/><path d="M19 19v3H6a2 2 0 0 1-2-2"/></svg>',
    gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 13a7.7 7.7 0 0 0 0-2l2-1.5-2-3.4-2.3 1a7.7 7.7 0 0 0-1.7-1l-.4-2.5h-4l-.4 2.5a7.7 7.7 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7.7 7.7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7.7 7.7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.7 7.7 0 0 0 1.7-1l2.3 1 2-3.4z"/></svg>',
    link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15l6-6M10 6l1-1a4 4 0 0 1 6 6l-1 1M14 18l-1 1a4 4 0 0 1-6-6l1-1"/></svg>',
    star:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.4l2.5 5 5.5.6-4.1 3.7 1.1 5.4L12 16.9l-5 2.6 1.1-5.4-4.1-3.7 5.5-.6z"/></svg>',
    eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    scroll:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h11a2 2 0 0 1 2 2v11M6 4a2 2 0 0 0-2 2v2h4M8 20h9a2 2 0 0 0 2-2"/><path d="M8 4v14a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-2h4"/></svg>',
    spark:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z"/></svg>',
    crown:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8l3 9h10l3-9-5 4-3-6-3 6z"/><path d="M6 20h12"/></svg>',
    scepter:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 16L18 6"/><circle cx="19" cy="5" r="2.4"/><path d="M5 21l4-4M6 16l2 2"/></svg>',
    gem:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4l3 16M15 4l-3 16"/></svg>',
    feather:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 5a6 6 0 0 0-8 0L5 11v8M5 19l9-9M8 16h6"/></svg>',
    family:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="7" r="2.6"/><circle cx="16" cy="7" r="2.6"/><path d="M3.5 19v-1.5a4 4 0 0 1 4-4h1a4 4 0 0 1 4 4V19M12.5 19v-1.5a4 4 0 0 1 4-4h0a4 4 0 0 1 4 4V19"/></svg>'
  };
  function branchIcon(k) { return '<span aria-hidden="true">' + (BRANCH_ICN[k] || BRANCH_ICN.spark) + '</span>'; }
  var DEN_STRUCT_NAME = { house:"la casa", cave:"la cueva", harbor:"el puerto", tower:"la torre", observatory:"el observatorio", castle:"el castillo" };
  /* emblemas temáticos (IA, Higgsfield) — uno por mundo; cae al SVG de estructura si falta el archivo */
  var DEN_EMBLEM = {
    A1: "assets/images/vocab/den_a1.webp", A2: "assets/images/vocab/den_a2.webp",
    B1: "assets/images/vocab/den_b1.webp", B2: "assets/images/vocab/den_b2.webp",
    C1: "assets/images/vocab/den_c1.webp", C2: "assets/images/vocab/den_c2.webp"
  };
  /* las mismas láminas a 192 px, para la burbuja del hub (58 px): ~10 KB, no ~50 KB */
  var DEN_EMBLEM_SM = {
    A1: "assets/images/vocab/den_a1_192.webp", A2: "assets/images/vocab/den_a2_192.webp",
    B1: "assets/images/vocab/den_b1_192.webp", B2: "assets/images/vocab/den_b2_192.webp",
    C1: "assets/images/vocab/den_c1_192.webp", C2: "assets/images/vocab/den_c2_192.webp"
  };
  /* onerror en scope global (IIFE): respaldo = SVG de la estructura */
  window.__vdenFallback = function (img, structure) {
    try { if (img) { var p = img.parentNode; img.outerHTML = DEN_STRUCT[structure] || ""; if (p) p.classList.add("is-svg"); } } catch (e) {}
  };
  function denEmblemImg(level, structure, small) {
    var src = (small && DEN_EMBLEM_SM[level]) || DEN_EMBLEM[level];
    if (!src) return DEN_STRUCT[structure] || "";
    return '<img class="den-emblem__img" src="' + src + '" alt="" loading="lazy" decoding="async" onerror="window.__vdenFallback(this,\'' + structure + '\')">';
  }
  /* emblemas por SALA (gato de Vesper temático, generados con Higgsfield).
     clave = "NIVEL-idSala"; si falta el archivo, cae al glifo SVG de la rama. */
  var BRANCH_EMBLEM = {
    "A1-kitchen":1,"A1-living":1,"A1-bedroom":1,"A1-bathroom":1,"A1-garden":1,"A1-family":1,
    "A2-entrance":1,"A2-market":1,"A2-spring":1,"A2-depths":1,"A2-camp":1,"A2-echoes":1,"A2-cafe":1,
    "B1-dock":1,"B1-lighthouse":1,"B1-warehouse":1,"B1-deck":1,"B1-bridge":1,"B1-galley":1,
    "B2-hall":1,"B2-library":1,"B2-workshop":1,"B2-balcony":1,"B2-vault":1,"B2-studio":1,
    "C1-dome":1,"C1-telescope":1,"C1-archive":1,"C1-aurora":1,"C1-nebula":1,"C1-comet":1,
    "C2-gate":1,"C2-throne":1,"C2-vault":1,"C2-spire":1,"C2-sanctum":1,"C2-courtyard":1
  };
  /* emblemas de las salas de DESBORDE ("Más …", auto-generadas por cubo temático).
     El id de la sala es "more-<cubo>" o "more-<cubo>-<n>"; todos los trozos del mismo
     cubo comparten emblema. Dos capas: (1) por CUBO (uno por tema, reusado en todos los
     mundos — archivo more_<cubo>.webp); (2) override por NIVEL para los mundos más
     inmersivos (more_<nivel>_<cubo>.webp). Sin archivo -> glifo SVG. */
  var MORE_BUCKET_EMBLEM = {
    verbs:1, phrases:1, food:1, nature:1, travel:1, work:1,
    tech:1, people:1, body:1, time:1, other:1
  };
  var MORE_LEVEL_EMBLEM = { "C1-phrases":1, "C1-other":1, "A2-nature":1 };
  /* cubo temático de una sala de desborde: "more-other-2" -> "other" */
  function moreBucket(branchId) { return String(branchId).replace(/^more-/, "").replace(/-\d+$/, ""); }
  /* onerror en scope global (IIFE): respaldo = glifo SVG de la rama */
  window.__vbranchFallback = function (img, iconKey) {
    try { if (img) { var p = img.parentNode; img.outerHTML = (BRANCH_ICN[iconKey] || BRANCH_ICN.spark);
      if (p) { p.classList.remove("has-img"); p.classList.add("is-svg"); } } } catch (e) {}
  };
  /* archivo webp del emblema de una sala (curada o de desborde), o "" si no hay */
  function branchEmblemSrc(level, branchId) {
    /* la Sala de los verbos de cada mundo usa el emblema de "Más verbos" */
    if (branchId === "verbs") return "assets/images/vocab/more_verbs.webp";
    if (BRANCH_EMBLEM[level + "-" + branchId])
      return "assets/images/vocab/branch_" + String(level).toLowerCase() + "_" + branchId + ".webp";
    if (/^more-/.test(branchId)) {
      var b = moreBucket(branchId);
      if (MORE_LEVEL_EMBLEM[level + "-" + b])
        return "assets/images/vocab/more_" + String(level).toLowerCase() + "_" + b + ".webp";
      if (MORE_BUCKET_EMBLEM[b])
        return "assets/images/vocab/more_" + b + ".webp";
    }
    return "";
  }
  function branchHasImg(level, branchId) { return !!branchEmblemSrc(level, branchId); }
  function branchEmblemHtml(level, branchId, iconKey) {
    var src = branchEmblemSrc(level, branchId);
    if (!src) return branchIcon(iconKey);
    return '<img class="branch-emblem__img" src="' + src + '" alt="" loading="lazy" decoding="async"'
      + ' onerror="window.__vbranchFallback(this,\'' + iconKey + '\')">';
  }
  /* consejos que Vesper rota mientras explica cada tarjeta de vocabulario */
  var DECK_TIPS = [
    "Tócala para escucharla y repítela en voz alta.",
    "Imagina una escena con la palabra para recordarla.",
    "Cúbrela con el dedo y trata de recordar el significado.",
    "Úsala hoy en una frase tuya."
  ];
  /* B1+: Vesper explica en inglés (aprendizaje monolingüe) */
  var DECK_TIPS_EN = [
    "Say it aloud and picture when you'd use it.",
    "Try to use it in your own sentence today.",
    "Notice its tone and how formal it feels.",
    "Link it to a word you already know."
  ];
  /* a partir de B1 la tarjeta se explica en inglés en vez de traducirse */
  var ENG_LEVELS = { B1: 1, B2: 1, C1: 1, C2: 1 };
  /* en B1+ los mini-juegos del recinto preguntan por la definición en inglés
     (si la tarjeta la tiene) en lugar de la traducción */
  function cardMeaning(c, lv) { return (ENG_LEVELS[lv] && c.def) ? c.def : c.es; }
  /* etiqueta de categoría gramatical (cómo se usa la palabra) */
  var POS_LABEL = {
    noun:   { es: "sustantivo", en: "noun" },
    verb:   { es: "verbo",      en: "verb" },
    adj:    { es: "adjetivo",   en: "adjective" },
    adv:    { es: "adverbio",   en: "adverb" },
    prep:   { es: "preposición", en: "preposition" },
    conn:   { es: "conector",   en: "connector" },
    phrase: { es: "expresión",  en: "phrase" },
    idiom:  { es: "modismo",    en: "idiom" },
    phrasal: { es: "verbo frasal", en: "phrasal verb" },
    interj: { es: "interjección", en: "interjection" }
  };
  function posLabel(pos, eng) {
    var p = POS_LABEL[pos]; if (!p) return "";
    return eng ? p.en : p.es;
  }

  /* ===== Verbos conjugados y frases de ejemplo (2026-11-06) =================
     Con vesper_vocab_more.js cargado, cada tarjeta puede traer:
       c.f    = [3.ª persona, pasado, participio, -ing]  (formas alternas con "/")
       c.ex   = una frase de ejemplo que CONTIENE la palabra (o una de sus formas)
       c.exEs = su traducción (A1-A2)
     denFind() localiza la palabra en la frase igual que el validador de
     _scripts/build_vocab_more.py (find_in): la forma más larga como palabra
     completa; un sustantivo suelto admite plural en -s/-es. */
  function vAlts(form) { return String(form || "").split("/").map(function (x) { return x.trim(); }).filter(Boolean); }
  function vBase(c) { return String((c && c.en) || "").replace(/^to\s+/i, ""); }
  function reEsc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function denFind(sentence, c) {
    if (!sentence || !c) return null;
    var low = String(sentence).toLowerCase(), base = vBase(c).toLowerCase().trim();
    var cands = [{ s: base, fi: -1 }];
    (c.f || []).forEach(function (form, fi) {
      vAlts(form).forEach(function (a) {
        a = a.toLowerCase();
        if (!cands.some(function (x) { return x.s === a; })) cands.push({ s: a, fi: fi });
      });
    });
    cands.sort(function (a, b) { return b.s.length - a.s.length; });
    for (var i = 0; i < cands.length; i++) {
      var cd = cands[i];
      var pat = reEsc(cd.s).replace("one's", "(?:my|your|his|her|its|our|their|one's)");
      var plural = !c.f && cd.s.indexOf(" ") < 0;
      var m = new RegExp("(^|[^a-z])(" + pat + ")" + (plural ? "((?:e?s)?)" : "()") + "(?=$|[^a-z])").exec(low);
      if (m) {
        var start = m.index + m[1].length;
        return { start: start, len: m[2].length, suffix: m[3] || "", cand: cd.s, fi: cd.fi,
                 word: String(sentence).substr(start, m[2].length) };
      }
    }
    return null;
  }
  /* la frase con la palabra resaltada (o con un hueco, si blank) */
  function exMarked(sentence, m, blank) {
    var s = String(sentence);
    if (!m) return esc(s);
    var end = m.start + m.len + (blank ? 0 : m.suffix.length);
    return esc(s.slice(0, m.start))
      + (blank ? '<span class="dq-gap" aria-label="hueco">_____</span>' : '<mark>' + esc(s.slice(m.start, end)) + '</mark>')
      + esc(s.slice(end));
  }
  /* EJERCICIOS QUE NO REGALAN LA RESPUESTA (2026-12-04). Si la frase usa la
     forma base, la pista "(remember)" ya es la respuesta: esa frase no sirve
     para "ponlo en su forma". Y una tarjeta cuyo significado es la misma
     palabra (hospital = hospital, sofa = sofá) se responde sola en las
     pruebas de la sala. */
  function baseIsAnswer(c, m) {
    return !!m && String(m.cand).toLowerCase() === vBase(c).toLowerCase();
  }
  function denCognate(c, lv) {
    var f = function (s) {
      return " " + String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
        .replace(/[^a-z0-9']+/g, " ").trim() + " ";
    };
    var w = f(vBase(c)), mean = f(cardMeaning(c, lv));
    return w.trim().length > 1 && (w === mean || mean.indexOf(w) >= 0);
  }
  /* "goed", "taked", "buyed": el error típico de regularizar un irregular */
  function regPast(base) {
    var p = String(base).split(" "), h = p[0].toLowerCase();
    p[0] = /e$/.test(h) ? h + "d" : /[^aeiou]y$/.test(h) ? h.slice(0, -1) + "ied" : h + "ed";
    return p.join(" ");
  }
  function isIrregular(base, f) {
    var h = String(base).split(" ")[0].toLowerCase(), stem = h.replace(/[ey]$/, "");
    if (h === "be") return true;
    return [f[1], f[2]].some(function (form) {
      return vAlts(form).some(function (a) { var x = a.split(" ")[0].toLowerCase(); return !/ed$/.test(x) || x.indexOf(stem) !== 0; });
    });
  }
  /* tabla de conjugación de la tarjeta: cada forma se toca para escucharla */
  function conjHtml(c, eng) {
    var f = c.f, base = vBase(c), be = base.toLowerCase() === "be";
    var K = eng ? ["Present", "He / she / it", "Past", "Past participle", "-ing form"]
                : ["Presente", "Él / ella", "Pasado", "Participio", "Gerundio (-ing)"];
    var slash = function (x) { return esc(String(x).replace(/\//g, " / ")); };
    var cells = [
      [K[0], be ? "I <b>am</b> · you <b>are</b>" : "I · you · we · they <b>" + esc(base) + "</b>", be ? "I am. You are." : base],
      [K[1], "he · she · it <b>" + esc(f[0]) + "</b>", f[0]],
      [K[2], "<b>" + slash(f[1]) + "</b>", vAlts(f[1]).join(", ")],
      [K[3], "(have) <b>" + slash(f[2]) + "</b>", vAlts(f[2]).join(", ")],
      [K[4], "<b>" + esc(f[3]) + "</b>", f[3]]
    ];
    var irr = isIrregular(base, f);
    return '<div class="dcj-head"><span class="dcj-ttl">' + (eng ? "Conjugation" : "Conjugación") + '</span>'
      + '<span class="dcj-tag' + (irr ? " is-irr" : "") + '">' + (irr ? "irregular" : "regular") + '</span></div>'
      + '<div class="dcj-grid">' + cells.map(function (x) {
          return '<button class="dcj-cell" type="button" data-say="' + esc(x[2]) + '" aria-label="' + esc(x[0] + ": " + x[2].replace(/<[^>]+>/g, "")) + '">'
            + '<span class="dcj-k">' + esc(x[0]) + '</span><span class="dcj-v" lang="en">' + x[1] + '</span></button>';
        }).join("") + '</div>';
  }

  /* tarjetas "ya las sé": persistencia local por nivel|palabra */
  var DEN_KNOWN_KEY = "vesper_vocab_known";
  function knownMap() { try { return JSON.parse(localStorage.getItem(DEN_KNOWN_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function saveKnown(m) { try { localStorage.setItem(DEN_KNOWN_KEY, JSON.stringify(m)); } catch (e) {} }
  function cardKey(lv, en) { return lv + "|" + ("" + en).toLowerCase().replace(/^to\s+/, ""); }
  function branchProgress(lv, br) {
    var m = knownMap(), n = 0;
    br.cards.forEach(function (c) { if (m[cardKey(lv, c.en)]) n++; });
    return { done: n, total: br.cards.length };
  }
  function denProgress(den) {
    var done = 0, total = 0;
    den.branches.forEach(function (br) { var p = branchProgress(den.level, br); done += p.done; total += p.total; });
    return { done: done, total: total, pct: total ? Math.round(100 * done / total) : 0 };
  }

  /* ===== Burbujas flotantes de Vocabulario y Forja (2026-10-30) ===========
     Primero fueron botones fijos del dock; luego pestañas ancladas a las
     curvas del sendero. El dueño: que "vayan junto con el scrolleo", como
     las burbujas de chat de Messenger. Así que son dos burbujas fijas a un
     borde de la pantalla: salen con un pop cuando el mapa entra a la vista
     y se esconden al volver arriba (no tapan el saludo ni la lección).
     Se arrastran y, al soltarlas, se pegan al borde más cercano; la posición
     se recuerda en este dispositivo. La Forja lleva su contador de
     pendientes como globito rojo. Al tocarlas abren el cajón desde su lado. */
  var TAB_ART = { forja: "assets/images/map/tab_forja.webp", forjaSm: "assets/images/map/tab_forja_192.webp" };
  var HEADS_KEY = "vesper_heads";
  window.__vforjaGlyph = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h11l3-2h2v4h-2l-3 1v2a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-1H4z"/><path d="M8 20h8M12 17v3"/></svg>';
  var _hubLevel = null;   /* mundo del hub pintado; el chip de la liga abre el cajón con su tema */
  var LIGA_GLYPH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4"/></svg>';
  function headsHtml(selLevel, st) {
    _hubLevel = selLevel;
    var d = densData()[selLevel], hasDen = !!(d && d.branches && d.branches.length);
    var FJ = window.VESPER_FORJA, due = FJ ? FJ.dueCount() : 0;
    var h = "";
    if (hasDen) h += '<button class="vhead" type="button" data-tab="vocab" aria-haspopup="dialog" aria-label="' + esc("Vocabulario de " + d.name) + '">'
      + '<span class="vhead__ic">' + denEmblemImg(selLevel, d.structure, true) + '</span><span class="vhead__lb">Vocabulario</span></button>';
    h += '<button class="vhead" type="button" data-tab="forja" aria-haspopup="dialog" aria-label="La Forja: práctica sin final' + (due ? ", " + due + " pendientes" : "") + '">'
      + '<span class="vhead__ic"><img src="' + TAB_ART.forjaSm + '" alt="" decoding="async" onerror="this.outerHTML=window.__vforjaGlyph"></span>'
      + '<span class="vhead__lb">Forja</span>' + (due ? '<em>' + (due > 99 ? "99+" : due) + '</em>' : "") + '</button>';
    /* la liga, con la misma regla que su chip del HUD: sólo cuando ya hay XP */
    if (st && (st.xp || 0) > 0) h += '<button class="vhead vhead--liga" type="button" data-tab="liga" aria-haspopup="dialog" aria-label="Liga semanal">'
      + '<span class="vhead__ic">' + LIGA_GLYPH + '</span><span class="vhead__lb">Liga</span></button>';
    return '<div class="vheads" id="vheads" role="group" aria-label="Práctica extra" style="' + worldVars(WORLD_THEME[selLevel] || {}) + '">' + h + '</div>';
  }
  function headsPos() {
    try { var o = JSON.parse(localStorage.getItem(HEADS_KEY) || "null"); if (o && (o.side === "l" || o.side === "r")) return o; } catch (e) {}
    return { side: "r", y: 0.42 };
  }
  /* coloca la pila contra su borde; y es fracción del alto útil */
  function headsPlace(el, pos) {
    var M = 16, top = 76, bottom = 160;                  /* margen: el rótulo es más ancho que la burbuja */
    var W = window.innerWidth, H = window.innerHeight, w = el.offsetWidth, h = el.offsetHeight;
    var span = Math.max(0, H - top - bottom - h);
    el.style.left = (pos.side === "l" ? M : W - w - M) + "px";
    el.style.top = Math.round(top + span * Math.max(0, Math.min(1, pos.y))) + "px";
    el.setAttribute("data-side", pos.side);
  }
  /* visibles sólo con el mapa en pantalla */
  function headsSync() {
    var el = byId("vheads"), sky = document.querySelector(".wsky");
    if (!el) return;
    var on = false;
    if (sky && !byId("wdrawer")) {
      var r = sky.getBoundingClientRect(), H = window.innerHeight;
      on = r.top < H * 0.55 && r.bottom > H * 0.45;
    }
    if (on !== el.classList.contains("on")) el.classList.toggle("on", on);
  }
  var _headsBound = false, _headsRaf = 0;
  function bindHeads(selLevel) {
    var el = byId("vheads"); if (!el) return;
    var pos = headsPos();
    el.classList.add("still");                          /* sin animar la primera colocación */
    headsPlace(el, pos);
    requestAnimationFrame(function () { el.classList.remove("still"); });
    var drag = null, moved = false;
    el.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      var r = el.getBoundingClientRect();
      drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY };
      moved = false;
    });
    el.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!moved && Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 8) return;
      if (!moved) { moved = true; el.classList.add("drag"); try { el.setPointerCapture(e.pointerId); } catch (x) {} }
      el.style.left = (e.clientX - drag.dx) + "px";
      el.style.top = (e.clientY - drag.dy) + "px";
    });
    function drop(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      if (!moved) return;
      el.classList.remove("drag");
      var r = el.getBoundingClientRect(), H = window.innerHeight;
      var span = Math.max(1, H - 76 - 160 - r.height);
      pos = { side: (r.left + r.width / 2) < window.innerWidth / 2 ? "l" : "r", y: Math.max(0, Math.min(1, (r.top - 76) / span)) };
      try { localStorage.setItem(HEADS_KEY, JSON.stringify(pos)); } catch (x) {}
      headsPlace(el, pos);
    }
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
    each("#vheads .vhead", function (b) {
      b.onclick = function (e) {
        if (moved) { moved = false; e.preventDefault(); return; }   /* fue un arrastre, no un toque */
        el.classList.remove("on");
        openDrawer(b.getAttribute("data-tab"), pos.side, selLevel, b);
      };
    });
    headsSync();
    if (_headsBound) return; _headsBound = true;
    window.addEventListener("scroll", function () {
      if (_headsRaf) return;
      _headsRaf = requestAnimationFrame(function () { _headsRaf = 0; headsSync(); });
    }, { passive: true });
    window.addEventListener("resize", function () {
      var h = byId("vheads"); if (h) { h.classList.add("still"); headsPlace(h, headsPos()); h.classList.remove("still"); headsSync(); }
    });
  }
  var FORJA_SUB0 = "Rondas nuevas cada vez, sin final";
  function forjaSubline() {
    var FJ = window.VESPER_FORJA;
    if (!FJ) return FORJA_SUB0;
    var due = FJ.dueCount(), rounds = FJ.roundsToday();
    if (due > 0) return "Tienes " + due + " ejercicio" + (due === 1 ? "" : "s") + " listo" + (due === 1 ? "" : "s") + " para volver";
    if (rounds > 0) return "Llevas " + rounds + " ronda" + (rounds === 1 ? "" : "s") + " hoy · récord " + FJ.bestToday() + " aciertos";
    return FORJA_SUB0;
  }
  function drawerBody(kind, selLevel) {
    var go = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13"/><path d="m12 5 7 7-7 7"/></svg>';
    if (kind === "liga") {
      /* contenedor: vesper_league_ui.js lo llena (paintLigaDrawer). Mientras
         llega el módulo, sólo el título (aria-labelledby) y un aviso. */
      return '<div class="wlg-host" id="wlgHost"><div class="wlg-root"><div class="wlg-scroll">'
        + '<h2 class="wlg-title" id="wdrawerT">Liga semanal</h2>'
        + '<p class="wlg-who" id="wlgTimer">Cargando la tabla…</p>'
        + '</div></div></div>';
    }
    if (kind === "vocab") {
      var d = densData()[selLevel], pr = denProgress(d);
      return '<div class="wdrawer__art">' + denEmblemImg(selLevel, d.structure) + '</div>'
        + '<span class="wdrawer__ey">Vocabulario</span>'
        + '<h2 class="wdrawer__t" id="wdrawerT">' + esc(d.name) + '</h2>'
        + '<p class="wdrawer__p">' + d.branches.length + ' salas con tarjetas y actividades, agrupadas por tema. Entra a la que quieras: no hace falta seguir un orden.</p>'
        + '<div class="wdrawer__bar" role="img" aria-label="' + pr.done + ' de ' + pr.total + ' tarjetas dominadas"><i style="width:' + pr.pct + '%"></i></div>'
        + '<p class="wdrawer__ct"><b>' + pr.done + '</b> de ' + pr.total + ' tarjetas dominadas</p>'
        + '<button class="wdrawer__go" type="button" data-drawer-go="vocab">Explorar vocabulario' + go + '</button>';
    }
    /* FORJA SIN CAJAS (2026-11-30): el cajón sólo invita. La escena de
       Vesper en el yunque manda, una línea suya a mano, el estado como una
       brasa y UNA acción. Elegir destreza pasó a la portada (forjaCover):
       antes se elegía aquí y otra vez allá. Cómo son las rondas lo dice la
       portada; aquí no se repite (corrección 2026-11-30). */
    return '<div class="wforja">' + forjaArt("wforja__art")
      + '<h2 class="wdrawer__t wforja__t" id="wdrawerT">La Forja</h2>' + FORJA_PEN
      + '<p class="wforja__say">Lo que fallas vuelve al fuego; lo que dominas, se templa.</p>'
      + (forjaSubline() !== FORJA_SUB0 ? '<p class="wforja__ember"><i aria-hidden="true"></i>' + esc(forjaSubline()) + '</p>' : '')
      + '<button class="wdrawer__go" type="button" data-drawer-go="forja">Entrar a la Forja' + go + '</button></div>';
  }
  /* la escena del yunque; en Minimalista, su lámina grabada (pesas, como la ficha del hub) */
  var FORJA_PEN = '<svg class="fpen" viewBox="0 0 150 10" aria-hidden="true"><path d="M2 6.5C22 2.5 41 8.8 62 5.4S104 2.2 122 5.6c9 1.7 17 1.2 26-1.4"/></svg>';
  function forjaArt(cls) {
    if (minOn()) return plate("fitness", cls + " is-plate");
    return '<span class="' + cls + '" aria-hidden="true"><img src="' + TAB_ART.forja + '" alt="" width="512" height="512" decoding="async" onerror="this.outerHTML=window.__vforjaGlyph"></span>';
  }
  var _drawerFrom = null;
  function openDrawer(kind, side, selLevel, from) {
    /* el cajón del vocabulario cuenta salas y tarjetas cosechadas de las
       lecciones: espera a los bancos completos */
    var waiting = kind === "vocab" && !_contentSettled;
    if (waiting) contentSettled().then(function () {
      /* sigue abierto esperando: se cambia por el cajón de verdad */
      var w = byId("wdrawer"); if (w && w.getAttribute("data-wait")) openDrawer(kind, side, selLevel, from);
    });
    closeDrawer(true);
    _drawerFrom = from || null;
    var x = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    var wrap = document.createElement("div");
    wrap.className = "wdrawer-veil"; wrap.id = "wdrawer";
    wrap.setAttribute("style", worldVars(WORLD_THEME[selLevel] || {}));
    wrap.innerHTML = '<aside class="wdrawer wdrawer--' + side + '" role="dialog" aria-modal="true" aria-labelledby="wdrawerT" data-kind="' + kind + '">'
      + '<button class="wdrawer__x" type="button" aria-label="Cerrar">' + x + '</button>'
      + (waiting
        /* mientras llegan los bancos: el mismo cajón, con un aviso (como la liga) */
        ? '<span class="wdrawer__ey">Vocabulario</span><h2 class="wdrawer__t" id="wdrawerT">Vocabulario</h2>'
          + '<p class="wdrawer__p" role="status">Cargando las salas…</p>'
        : drawerBody(kind, selLevel)) + '</aside>';
    if (waiting) wrap.setAttribute("data-wait", "1");
    document.body.appendChild(wrap);
    void wrap.offsetWidth;
    wrap.classList.add("on");
    wrap.onclick = function (e) { if (e.target === wrap) closeDrawer(); };
    wrap.querySelector(".wdrawer__x").onclick = function () { closeDrawer(); };
    bindDrawerGo(selLevel);
    document.addEventListener("keydown", drawerKeys, true);
    try { (wrap.querySelector(".wdrawer__go") || wrap.querySelector(".wdrawer__x")).focus({ preventScroll: true }); } catch (e) {}
    if (kind === "liga") need("league").then(function () { paintLigaDrawer(selLevel); }, function () {
      var t = byId("wlgTimer"); if (t) t.textContent = "La liga no está disponible sin conexión.";
    });
    if (!waiting) track("side_tab_open", { tab: kind, level: selLevel });
  }
  /* los botones "ir a" del cajón; la liga los vuelve a pintar en cada
     repintado, así que se enganchan de nuevo después de cada uno */
  function bindDrawerGo(selLevel) {
    each("#wdrawer [data-drawer-go]", function (b) {
      b.onclick = function () {
        var g = b.getAttribute("data-drawer-go");
        if (g === "vocab") { closeDrawer(true); renderDen(selLevel); }
        else location.search = "?id=" + encodeURIComponent(g);
      };
    });
  }
  /* La misma liga que liga.html, dentro del mapa (vesper_league_ui.js).
     board() resuelve al instante sin sesión; con sesión espera a la nube, así
     que si tarda se pinta antes la simulada (localBoard) como "cargando".
     La sesión de Firebase llega tarde: si en este aparato hubo una cuenta
     (VesperCuenta.ns) y aún no hay sesión, se reintenta unas veces. */
  var _wlgSeq = 0, _wlgTick = 0;
  function paintLigaDrawer(selLevel) {
    var LG = window.VESPER_LEAGUE, UI = window.VESPER_LEAGUE_UI, host = byId("wlgHost");
    if (!LG || !LG.board || !UI || !host) return;
    var seq = ++_wlgSeq, shown = null, tries = 0;
    var C = window.VESPER_LEAGUE_CLOUD;
    var hadAccount = !!(window.VesperCuenta && VesperCuenta.ns && VesperCuenta.ns());
    function alive() { return seq === _wlgSeq && byId("wlgHost") === host; }
    function paint(data, loading) {
      if (!alive() || !data) return;
      if (!data.result && shown && data.mode !== "global") data.result = shown;
      var refocus = document.activeElement && host.contains(document.activeElement);
      UI.render(host, data, { tierArt: LIGA_ART, loginHref: "login.html?next=leccion.html", loading: loading,
        onContinue: function () { shown = null; try { LG.seenResult(); } catch (e) {} } });
      bindDrawerGo(selLevel);
      if (refocus) try { host.querySelector(".wlg-go").focus({ preventScroll: true }); } catch (e) {}
      /* sin scrollIntoView a tu fila: el cajón abre arriba (liga, escalera y
         la línea de estado, que ya dice tu puesto), como en el diseño */
      if (loading) return;
      /* el resultado de la semana pasada se marca visto cuando ya salió en la
         tabla definitiva (si se marcara en la provisional, la de la nube
         llegaría sin él) */
      if (data.result && data.mode !== "global") { shown = data.result; try { LG.seenResult(); } catch (e) {} }
      if (data.mode === "cloud") { _ligaChip.mode = "division"; _ligaChip.rank = data.me && data.me.rank; _ligaChip.tier = data.tier.idx; }
      else if (data.mode === "local") { _ligaChip.mode = "local"; _ligaChip.rank = null; _ligaChip.tier = null; }
      paintLeagueChip();
    }
    function run() {
      var settled = false;
      LG.board().then(function (d) {
        settled = true;
        var waitAuth = d && d.mode === "local" && hadAccount && C && C.available && C.available() && !C.signedIn();
        if (waitAuth && tries++ < 6) { paint(d, true); setTimeout(function () { if (alive()) run(); }, 500); return; }
        paint(d, false);
      }, function () { settled = true; if (LG.localBoard) paint(LG.localBoard(), false); });
      setTimeout(function () { if (!settled && LG.localBoard) paint(LG.localBoard(), true); }, 150);
    }
    run();
    clearInterval(_wlgTick);
    _wlgTick = setInterval(function () {
      if (!alive()) { clearInterval(_wlgTick); return; }
      UI.tick(host);
    }, 30000);
  }
  function drawerKeys(e) {
    var w = byId("wdrawer"); if (!w) return;
    if (e.key === "Escape") { e.preventDefault(); closeDrawer(); return; }
    if (e.key !== "Tab") return;
    var f = w.querySelectorAll("button"); if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function closeDrawer(instant) {
    var w = byId("wdrawer"); if (!w) return;
    document.removeEventListener("keydown", drawerKeys, true);
    clearInterval(_wlgTick); _wlgTick = 0; _wlgSeq++;   /* cuenta regresiva y repintados de la liga */
    w.id = ""; w.classList.remove("on");
    if (instant || reduceMotion()) { w.remove(); headsSync(); }
    else setTimeout(function () { w.remove(); headsSync(); }, 280);
    if (_drawerFrom && !instant) try { _drawerFrom.focus({ preventScroll: true }); } catch (e) {}
    _drawerFrom = null;
  }


  /* ---- dock fijo del mapa ----
     Siempre sobre la barra de pestañas: el repaso (si hay pendientes), volver
     a mi lección y Ajustes (el engranaje del saludo quedaba fuera de pantalla
     en cuanto el hub abre sobre la lección actual, ver jumpToCurrent).
     Vocabulario y Forja salieron de aquí el 2026-10-30: ahora son pestañas
     flotantes que siguen el scroll (headsHtml). Con tres botones el dock va a
     la izquierda y deja libre la esquina de la burbuja del chat, que antes
     tapaba "Ajustes". */
  var DOCK_ICN = {
    srs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 4v4.6h4.6M12 8v4l3 2"/></svg>',
    me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>'
  };
  function dockHtml(selLevel, srsDue) {
    var b = "";
    if (srsDue > 0)
      b += '<button type="button" data-dock="srs" aria-label="Repaso de errores, ' + srsDue + ' pendientes">' + DOCK_ICN.srs + '<span>Repaso</span><em>' + srsDue + '</em></button>';
    b += '<button type="button" data-dock="me" aria-label="Ir a mi lección actual en el mapa">' + DOCK_ICN.me + '<span>Mi lección</span></button>';
    b += '<button type="button" data-dock="cfg" aria-label="Configuración">' + HUB_ICN.gear + '<span>Ajustes</span></button>';
    return '<nav class="wdock on" id="wdock" aria-label="Atajos de práctica" data-world="' + esc(selLevel) + '">' + b + '</nav>'
      + '<div class="wdock-spacer" aria-hidden="true"></div>';
  }
  /* centra la lección actual. smooth=false para la entrada: el alumno
     aterriza ya en su sitio, sin ver pasar el saludo. */
  function jumpToCurrent(smooth) {
    var a = document.querySelector("#wmap .wbtn.is-current") || document.querySelector("#wmap .wavatar");
    if (!a) return false;
    a.scrollIntoView({ behavior: smooth && !reduceMotion() ? "smooth" : "auto", block: "center" });
    return true;
  }
  /* Al abrir el hub: tras trazar el sendero, salta a la lección actual.
     Fuentes e imágenes que llegan después mueven el layout; se re-centra
     cuando terminan, salvo que el alumno ya se haya movido por su cuenta. */
  function landOnCurrent() {
    var cat = document.querySelector("#wmap .wavatar");
    if (cat && cat._walkStop) return;                 // el gato va caminando: su cámara manda
    if (!jumpToCurrent(false)) return;
    var moved = false, evs = ["wheel", "touchstart", "keydown", "mousedown"];
    var stop = function () { moved = true; evs.forEach(function (e) { window.removeEventListener(e, stop, true); }); };
    evs.forEach(function (e) { window.addEventListener(e, stop, { capture: true, passive: true }); });
    var again = function () { if (!moved) jumpToCurrent(false); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again, function () {});
    if (document.readyState !== "complete") window.addEventListener("load", again, { once: true });
    setTimeout(stop, 4000);
  }
  function bindDock(selLevel) {
    var dock = byId("wdock"); if (!dock) return;
    each("#wdock [data-dock]", function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-dock");
        if (k === "srs") location.search = "?id=review:srs";
        else if (k === "cfg") location.href = "configuracion.html";
        else {
          jumpToCurrent(true);
          var cur = document.querySelector("#wmap .wbtn.is-current"); if (cur) try { cur.focus({ preventScroll: true }); } catch (e) {}
        }
      };
    });
  }

  /* vista principal del recinto: cabecera temática + ramas */
  /* el recinto espera al vocabulario extra (verbos, salas nuevas, ejemplos) */
  function renderDen(selLevel) { withVocab(function () { renderDenNow(selLevel); }); }
  function renderDenNow(selLevel) {
    clearLessonTheme();
    var d = densData()[selLevel];
    if (!d) { renderIndex(selLevel); return; }
    var t = WORLD_THEME[selLevel] || {};
    var pr = denProgress(d);
    var back = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    var doneBadge = '<span class="bdone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.6l4.6 4.6L19 7.4"/></svg></span>';
    var house = DEN_HOUSE[selLevel];
    var inHouse = function (br) { return !!(house && house.rooms[br.id]); };
    /* minimalista: sin casa ilustrada, las salas vuelven a ser fichas en lista */
    var useHouse = !!house && !minOn() && d.branches.some(inHouse);
    var branchBtn = function (br, i) {
      var bp = branchProgress(selLevel, br), pct = bp.total ? Math.round(100 * bp.done / bp.total) : 0;
      var done = bp.total && bp.done >= bp.total;
      /* minimalista: la ficha lleva el glifo de la sala, no el retrato ilustrado */
      var hasImg = !minOn() && branchHasImg(selLevel, br.id);
      return '<button class="branch' + (done ? ' done' : '') + '" type="button" data-branch="' + esc(br.id) + '"'
        + ' aria-label="Sala ' + (i + 1) + ': ' + esc(br.name) + ', ' + bp.done + ' de ' + bp.total + ' tarjetas dominadas">'
        + '<span class="branch__ic' + (hasImg ? ' has-img' : '') + '">' + (hasImg ? branchEmblemHtml(selLevel, br.id, br.icon) : branchIcon(br.icon)) + (done ? doneBadge : "") + '</span>'
        + '<span class="branch__bd"><span class="branch__nm"><span class="branch__no">' + (i + 1) + '</span>' + esc(br.name) + '</span>'
        + '<span class="branch__hint">' + (br.hint ? esc(br.hint) + ' · ' : "") + br.cards.length + ' tarjetas</span>'
        + '<span class="branch__meta"><span class="branch__bar"><i style="width:' + pct + '%"></i></span>'
        + '<span class="branch__ct">' + bp.done + '/' + bp.total + '</span></span></span>'
        + '<span class="branch__go">' + (done ? "&#10003;" : "&#8250;") + '</span></button>';
    };
    /* con casa: las salas curadas viven en la ilustración; la lista solo lleva las
       de desborde ("Más …"). Las curadas quedan en un árbol oculto de respaldo por
       si la imagen no carga (window.__vhouseFail lo destapa). */
    var branches = "";
    d.branches.forEach(function (br, i) { if (!useHouse || !inHouse(br)) branches += branchBtn(br, i); });
    var houseBlock = "";
    if (useHouse) {
      var fb = "";
      d.branches.forEach(function (br, i) { if (inHouse(br)) fb += branchBtn(br, i); });
      houseBlock = denHouseHtml(selLevel, d, house)
        + '<div class="den-tree" id="denTreeHouse" hidden>' + fb + '</div>'
        + (branches ? '<h2 class="dhouse-more">Más salas del mundo</h2>' : "");
    }
    show('<div class="wrap">'
      + '<div class="den" data-struct="' + esc(d.structure) + '" style="' + worldVars(t) + '">'
      + '<div class="den-top"><button class="den-back" id="denBack" type="button" aria-label="Volver al mapa">' + back + '</button>'
      + '<div class="muted" style="font-size:.85rem">Mundo ' + (PATH.LEVELS.indexOf(selLevel) + 1) + ' · ' + esc(selLevel) + '</div></div>'
      + '<header class="den-head">'
      + '<div class="den-head__in">'
      + '<span class="den-head__eyebrow">Recinto de ' + esc(DEN_STRUCT_NAME[d.structure] || "vocabulario") + '</span>'
      + '<h1 class="den-head__ttl">' + esc(d.name) + '</h1>'
      + '<p class="den-head__intro">' + esc(d.intro) + '</p>'
      + '<div class="den-head__stats">'
      + '<span class="den-stat"><b>' + d.branches.length + '</b><span>salas</span></span>'
      + '<span class="den-stat"><b>' + pr.total + '</b><span>palabras</span></span>'
      + '<span class="den-stat"><b>' + pr.pct + '%</b><span>dominado</span></span></div>'
      + '<div class="den-head__bar"><i style="width:' + pr.pct + '%"></i></div>'
      + '</div>'
      + '<div class="den-emblem">' + denEmblemImg(selLevel, d.structure) + '</div>'
      + '</header>'
      + houseBlock
      + (branches ? '<div class="den-tree">' + branches + '</div>' : "")
      + '<div class="den-review"><button class="btn btn-gold den-review__btn" id="denMix" type="button" aria-label="Repaso mezclado de todo el mundo ' + esc(selLevel) + '">'
      + '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M4 20l16.5-16.5M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>'
      + 'Repaso mezclado del mundo</button>'
      + '<p class="den-review__hint">Mezcla palabras de todas las salas · ' + pr.total + ' en total</p></div>'
      + '</div><div class="hub-toast" id="toast"></div></div>');
    byId("denBack").onclick = function () { renderIndex(selLevel); };
    each(".branch[data-branch]", function (b) {
      b.onclick = function () { openBranch(selLevel, b.getAttribute("data-branch")); };
    });
    var mix = byId("denMix"); if (mix) mix.onclick = function () { denMixedReview(selLevel); };
    if (useHouse) wireDenHouse(selLevel, d, house);
    gateAnims();
  }

  /* ===== Casa interactiva (experimento, solo A1 · El Hogar) ==============
     La ilustración (Higgsfield) es un corte de la casa tipo casa de muñecas.
     Cada sala curada del recinto es una zona tocable encima de su habitación.
     Al tocarla: la cámara hace zoom a esa habitación, el resto se oscurece y
     abajo aparecen sus palabras una a una (tocar = escuchar). "Entrar" abre el
     mazo de siempre. rooms[id] = [left, top, width, height] en % de la imagen. */
  /* ===== Voces de estudio (Higgsfield) para la casa =====================
     Palabras de la casa y saludos de Vesper grabados en dos voces de acento
     estadounidense neutral. El alumno elige la voz en la casa; se recuerda en
     este dispositivo. Lo que no esté grabado cae a la voz del dispositivo. */
  var STUDIO_VOICES = { vesper: "Vesper", mark: "Mark" };
  var STUDIO_WORDS = {};
  ("picture father son daughter armchair window bed blanket pillow closet mirror shower bath sink tap towel "
    + "curtain clock lamp sofa cushion rug table stove pot fridge chair apple bread cup sky tree bird grass dog flower")
    .split(" ").forEach(function (w) { STUDIO_WORDS[w] = w; });
  STUDIO_WORDS["welcome home!"] = "greet-1"; STUDIO_WORDS["hello! i'm vesper."] = "greet-2";
  STUDIO_WORDS["this is my house."] = "greet-3"; STUDIO_WORDS["let's learn some words!"] = "greet-4";
  var VOICE_KEY = "vesper_voice";
  function studioVoice() { try { var v = localStorage.getItem(VOICE_KEY); if (STUDIO_VOICES[v]) return v; } catch (e) {} return "vesper"; }
  function setStudioVoice(v) { try { localStorage.setItem(VOICE_KEY, v); } catch (e) {} }
  function studioSrc(text) {
    var slug = STUDIO_WORDS[String(text || "").toLowerCase().trim()];
    return slug ? "assets/audio/vocab/" + studioVoice() + "/" + slug + ".mp3" : "";
  }
  var _studioAudio = null;
  function sayWord(text) {
    var src = studioSrc(text);
    if (!src) { speak(text); return; }
    try { if (_studioAudio) _studioAudio.pause(); if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    var fell = false, fallback = function () { if (!fell) { fell = true; speakTTS(text); } };
    try {
      var a = _studioAudio = new Audio(src);
      a.onerror = fallback;
      var pr = a.play(); if (pr && pr.catch) pr.catch(fallback);
    } catch (e) { fallback(); }
  }

  var DEN_HOUSE = {
    A1: {
      img: "assets/images/vocab/house_a1.webp", w: 1500, h: 1120,
      alt: "Casa en corte: ático con el retrato de familia, dormitorio, baño, sala con Vesper, cocina y jardín",
      rooms: {
        family:   [12.5,  5.6, 50.0, 19.9],
        bedroom:  [ 5.7, 29.3, 34.3, 27.5],
        bathroom: [41.7, 29.3, 28.8, 27.5],
        living:   [ 5.7, 59.8, 34.3, 34.1],
        kitchen:  [41.7, 59.8, 28.8, 34.1],
        garden:   [72.5, 32.4, 27.5, 65.9]
      },
      /* Vesper dentro de la sala: tocable (saluda en inglés) */
      vesper: [23.3, 66.5, 9.2, 24.0], vesperRoom: "living",
      greet: ["Welcome home!", "Hello! I'm Vesper.", "This is my house.", "Let's learn some words!"],
      /* objetos tocables dentro de cada habitación (solo activos con la habitación
         en foco). Orden = apilado: los posteriores quedan encima de los anteriores,
         así un objeto pequeño (cojín) gana sobre uno grande (sofá).
         p (opcional) = posición del punto-pista dentro del objeto, en %, cuando el
         centro queda tapado por otro objeto (el cuadro, bajo los retratos). */
      objects: {
        family: [
          { en: "picture",  es: "cuadro",       r: [30.1, 10.2, 13.4, 12.6], p: [10, 20] },
          { en: "father",   es: "padre",        r: [34.9, 12.0,  4.4,  9.5] },
          { en: "son",      es: "hijo",         r: [31.8, 16.0,  3.1,  5.5] },
          { en: "daughter", es: "hija",         r: [39.4, 15.9,  3.0,  5.6] },
          { en: "armchair", es: "sillón",       r: [44.2, 15.8,  9.7, 10.9] }
        ],
        bedroom: [
          { en: "window",   es: "ventana",      r: [ 6.2, 32.4,  3.9, 15.8], p: [50, 25] },
          { en: "bed",      es: "cama",         r: [ 7.5, 40.2, 16.0, 16.6], p: [50, 94] },
          { en: "blanket",  es: "manta",        r: [ 7.8, 48.0, 15.5,  6.5] },
          { en: "pillow",   es: "almohada",     r: [12.2, 43.3,  8.3,  3.6] },
          { en: "closet",   es: "armario",      r: [24.2, 33.6,  9.2, 20.3] },
          { en: "mirror",   es: "espejo",       r: [34.5, 34.2,  4.2, 13.1] }
        ],
        bathroom: [
          { en: "shower",   es: "ducha",        r: [42.8, 33.6,  4.5, 12.8] },
          { en: "bath",     es: "bañera",       r: [42.0, 46.5, 14.3,  9.2] },
          { en: "mirror",   es: "espejo",       r: [58.2, 34.2,  5.4,  8.2] },
          { en: "sink",     es: "lavabo",       r: [57.1, 44.8,  7.3, 10.3] },
          { en: "tap",      es: "grifo",        r: [59.2, 42.3,  3.1,  2.6] },
          { en: "towel",    es: "toalla",       r: [65.5, 42.5,  3.8,  8.6] }
        ],
        living: [
          { en: "curtain",  es: "cortina",      r: [11.7, 62.0,  3.3, 12.5] },
          { en: "curtain",  es: "cortina",      r: [20.6, 62.0,  3.3, 12.5] },
          { en: "window",   es: "ventana",      r: [15.0, 62.5,  5.6, 11.5] },
          { en: "clock",    es: "reloj",        r: [31.2, 62.4,  4.6,  6.2] },
          { en: "lamp",     es: "lámpara",      r: [ 6.8, 66.5,  4.4,  8.0] },
          { en: "sofa",     es: "sofá",         r: [ 7.7, 74.8, 26.8, 11.0] },
          { en: "cushion",  es: "cojín",        r: [11.1, 77.1,  4.7,  5.1] },
          { en: "rug",      es: "alfombra",     r: [ 6.6, 89.2, 32.0,  3.6] },
          { en: "table",    es: "mesa",         r: [14.3, 83.7,  9.9,  6.6] }
        ],
        kitchen: [
          { en: "stove",    es: "estufa",       r: [42.8, 75.2,  7.3, 11.6] },
          { en: "pot",      es: "olla",         r: [45.5, 71.2,  4.5,  4.0] },
          { en: "fridge",   es: "refrigerador", r: [58.6, 65.6,  9.3, 12.4] },
          { en: "table",    es: "mesa",         r: [51.2, 80.2, 18.6,  4.2] },
          { en: "chair",    es: "silla",        r: [53.0, 84.5,  7.0,  7.5] },
          { en: "apple",    es: "manzana",      r: [56.9, 78.0,  2.6,  3.6] },
          { en: "bread",    es: "pan",          r: [59.2, 78.3,  4.1,  3.4] },
          { en: "cup",      es: "taza",         r: [63.9, 78.0,  3.0,  3.6] }
        ],
        garden: [
          { en: "sky",      es: "cielo",        r: [72.6, 33.0,  9.0, 13.0], p: [22, 75] },
          { en: "tree",     es: "árbol",        r: [76.2, 36.0, 23.6, 30.0] },
          { en: "tree",     es: "árbol",        r: [92.0, 66.0,  6.0, 20.0] },
          { en: "bird",     es: "pájaro",       r: [92.1, 59.5,  4.0,  5.3] },
          { en: "grass",    es: "hierba",       r: [72.5, 89.0, 17.0,  9.0] },
          { en: "dog",      es: "perro",        r: [80.8, 74.6,  9.4, 14.0] },
          { en: "flower",   es: "flor",         r: [74.4, 80.4,  3.8,  5.0] },
          { en: "flower",   es: "flor",         r: [91.2, 90.9,  3.4,  5.8] },
          { en: "flower",   es: "flor",         r: [93.6, 82.0,  2.4,  3.4] }
        ]
      }
    }
  };
  window.__vhouseFail = function () {
    try {
      var h = document.getElementById("dhouse"); if (h) h.parentNode.removeChild(h);
      var t = document.getElementById("denTreeHouse"); if (t) t.hidden = false;
    } catch (e) {}
  };
  function denHouseHtml(selLevel, d, house) {
    var rooms = "";
    d.branches.forEach(function (br, i) {
      var r = house.rooms[br.id]; if (!r) return;
      var bp = branchProgress(selLevel, br), done = bp.total && bp.done >= bp.total;
      rooms += '<button class="droom' + (done ? ' done' : '') + '" type="button" data-room="' + esc(br.id) + '" aria-pressed="false"'
        + ' style="left:' + r[0] + '%;top:' + r[1] + '%;width:' + r[2] + '%;height:' + r[3] + '%"'
        + ' aria-label="' + esc(br.name + ": " + bp.done + " de " + bp.total + " palabras dominadas") + '">'
        + '<span class="droom__pin"><b>' + (done ? "&#10003;" : (i + 1)) + '</b>' + esc(br.name.replace(/^(La|El|Los|Las)\s+/, "")) + '</span></button>';
    });
    var cv = studioVoice(), vsel = "";
    Object.keys(STUDIO_VOICES).forEach(function (k) {
      vsel += '<button type="button" class="dvoice__opt" role="radio" data-voice="' + k + '" aria-checked="' + (k === cv) + '">' + esc(STUDIO_VOICES[k]) + '</button>';
    });
    return '<section class="dhouse" id="dhouse" aria-label="La casa: toca una habitación para ver sus palabras">'
      + '<div class="dvoice" role="radiogroup" aria-label="Voz en inglés"><span class="dvoice__lb" aria-hidden="true">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>Voz</span>' + vsel + '</div>'
      + '<div class="dhouse__view" id="dhView" style="aspect-ratio:' + house.w + '/' + house.h + '">'
      + '<div class="dhouse__stage" id="dhStage">'
      + '<img class="dhouse__img" src="' + house.img + '" alt="' + esc(house.alt) + '" decoding="async" onerror="window.__vhouseFail()">'
      + rooms + denHouseObjectsHtml(house) + '<span class="dobj__tag" id="dhTag" aria-hidden="true"></span>'
      + (house.vesper ? '<button class="dvesper" id="dhVesper" type="button" aria-label="Vesper: tócalo para que te salude"'
        + ' style="left:' + house.vesper[0] + '%;top:' + house.vesper[1] + '%;width:' + house.vesper[2] + '%;height:' + house.vesper[3] + '%">'
        + '<span class="dvesper__bub" id="dhBub" aria-hidden="true"></span></button>' : "")
      + '</div>'
      + '<button class="dhouse__reset" id="dhReset" type="button" hidden>'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10l8-6 8 6v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/></svg>'
      + 'Toda la casa</button></div>'
      + '<div class="dhouse__panel" id="dhPanel"></div></section>';
  }
  function denHouseObjectsHtml(house) {
    var h = "", objs = house.objects || {};
    Object.keys(objs).forEach(function (room) {
      objs[room].forEach(function (o) {
        h += '<button class="dobj" type="button" tabindex="-1" data-room="' + esc(room) + '" data-en="' + esc(o.en) + '" data-es="' + esc(o.es) + '"'
          + ' style="left:' + o.r[0] + '%;top:' + o.r[1] + '%;width:' + o.r[2] + '%;height:' + o.r[3] + '%' + (o.p ? ';--px:' + o.p[0] + '%;--py:' + o.p[1] + '%' : '') + '"'
          + ' aria-label="' + esc(o.en + ", " + o.es) + '"></button>';
      });
    });
    return h;
  }
  function wireDenHouse(selLevel, d, house) {
    var view = byId("dhView"), stage = byId("dhStage"), panel = byId("dhPanel"), reset = byId("dhReset");
    if (!view || !stage || !panel) return;
    var order = d.branches.filter(function (br) { return !!house.rooms[br.id]; });
    var cur = null, foundBy = {};
    var sayIc = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
    var SHOW_N = 8;
    var VCAT = "assets/images/mascot/";
    function idle() {
      panel.innerHTML = '<div class="dhp dhp--idle"><img class="dhp__cat" src="' + VCAT + 'vesper_cat_welcome.webp" alt="" decoding="async">'
        + '<p><b>¡Esta es mi casa!</b> Toca una habitación y te enseño sus palabras. También puedes tocarme a mí.</p></div>';
    }
    each("#dhouse .dvoice__opt", function (b) {
      b.onclick = function () {
        var v = b.getAttribute("data-voice"); setStudioVoice(v);
        each("#dhouse .dvoice__opt", function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
        sayWord("Welcome home!");   // muestra inmediata de la voz elegida
      };
    });
    var greetIx = 0, bubT = 0;
    var vbtn = byId("dhVesper"), bub = byId("dhBub");
    if (vbtn) vbtn.onclick = function (e) {
      e.stopPropagation();
      var g = (house.greet || ["Hello!"])[greetIx++ % (house.greet || [1]).length];
      sayWord(g);
      if (bub) {
        bub.textContent = g; bub.classList.remove("on"); void bub.offsetWidth; bub.classList.add("on");
        clearTimeout(bubT); bubT = setTimeout(function () { bub.classList.remove("on"); }, 2200);
      }
      vbtn.classList.remove("hop"); void vbtn.offsetWidth; vbtn.classList.add("hop");
    };
    function focusRoom(id) {
      var br = null; order.forEach(function (x) { if (x.id === id) br = x; });
      if (!br) return;
      cur = id;
      var r = house.rooms[id];
      var s = Math.max(1, Math.min(2.6, Math.min(100 / r[2], 100 / r[3]) * 0.9));
      var tx = Math.min(0, Math.max(100 - 100 * s, 50 - (r[0] + r[2] / 2) * s));
      var ty = Math.min(0, Math.max(100 - 100 * s, 50 - (r[1] + r[3] / 2) * s));
      stage.style.transform = "translate(" + tx + "%," + ty + "%) scale(" + s + ")";
      stage.style.setProperty("--dz", s);
      stage.style.setProperty("--inv", 1 / s);
      view.classList.add("is-focus");
      each("#dhStage .droom", function (b) {
        var on = b.getAttribute("data-room") === id;
        b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (reset) reset.hidden = false;
      // Vesper solo se puede tocar si su habitación está a la vista (si no, queda en la penumbra)
      if (vbtn) vbtn.hidden = !!house.vesperRoom && id !== house.vesperRoom;
      var m = knownMap(), bp = branchProgress(selLevel, br);
      // objetos de esta habitación: se activan y se muestran como palabras "en el dibujo"
      var picW = roomWords(id);
      var found = foundBy[id] || (foundBy[id] = {});
      each("#dhStage .dobj", function (o) {
        var live = o.getAttribute("data-room") === id;
        o.classList.toggle("live", live); o.tabIndex = live ? 0 : -1;
        o.classList.toggle("found", live && !!found[o.getAttribute("data-en")]);
      });
      // chips: primero lo que se ve en el dibujo, luego el resto del mazo (lo no dominado antes)
      var inPic = {}; picW.forEach(function (w) { inPic[w.en.toLowerCase()] = 1; });
      var others = br.cards.filter(function (c) { return !inPic[c.en.toLowerCase()]; })
        .sort(function (a, b) { return (m[cardKey(selLevel, a.en)] ? 1 : 0) - (m[cardKey(selLevel, b.en)] ? 1 : 0); });
      var list = picW.map(function (w) { return { en: w.en, es: w.es, pic: true }; })
        .concat(others.slice(0, Math.max(0, SHOW_N - picW.length)));
      var chips = list.map(function (c, k) {
        var known = !!m[cardKey(selLevel, c.en)], f = c.pic && !!found[c.en];
        return '<button class="dword' + (known ? ' known' : '') + (c.pic ? ' inpic' : '') + (f ? ' found' : '') + '" type="button" data-en="' + esc(c.en) + '" style="--i:' + k + '"'
          + ' aria-label="' + esc(c.en + ", " + c.es + (c.pic ? ", está en el dibujo" : "") + ". Escuchar") + '">'
          + '<span class="dword__en">' + esc(c.en) + '</span><span class="dword__es">' + esc(c.es) + '</span>'
          + '<span class="dword__say">' + (known ? "&#10003;" : sayIc) + '</span></button>';
      }).join("");
      var shownDeck = {}; list.forEach(function (c) { shownDeck[c.en.toLowerCase()] = 1; });
      var rest = br.cards.filter(function (c) { return !shownDeck[c.en.toLowerCase()]; }).length;
      var nextBr = order[(order.indexOf(br) + 1) % order.length];
      panel.innerHTML = '<div class="dhp" data-room="' + esc(id) + '">'
        + '<div class="dhp__top"><span class="branch__ic' + (branchHasImg(selLevel, br.id) ? ' has-img' : '') + '">' + branchEmblemHtml(selLevel, br.id, br.icon) + '</span>'
        + '<div class="dhp__hd"><h2 class="dhp__nm" tabindex="-1" id="dhName">' + esc(br.name) + '</h2>'
        + '<div class="dhp__meta">' + (br.hint ? esc(br.hint) + ' · ' : "") + bp.done + '/' + bp.total + ' dominadas</div></div></div>'
        + '<p class="dhp__say"><img src="' + VCAT + 'vesper_cat_explaining.webp" alt="" decoding="async"><span id="dhSay">'
        + (picW.length ? 'Toca los objetos del dibujo para oír cómo se dicen.' : 'Toca cada palabra para oírla. Cuando quieras, entra y practícalas.') + '</span></p>'
        + (picW.length ? '<div class="dhp__hunt"><span class="dhp__huntbar"><i id="dhHuntBar"></i></span><span class="dhp__huntct" id="dhHuntCt"></span></div>' : '')
        + '<div class="dhp__words">' + chips + '</div>'
        + (rest > 0 ? '<p class="dhp__rest">+' + rest + ' palabras más dentro</p>' : "")
        + '<div class="dhp__acts"><button class="btn btn-gold" id="dhEnter" type="button">Entrar ' + esc(br.name.replace(/^El\s+/, "al ").replace(/^(La|Los|Las)\s+/, function (m) { return "a " + m.toLowerCase(); })) + '</button>'
        + '<button class="btn btn-ghost" id="dhNext" type="button">' + esc(nextBr.name) + ' &#8250;</button></div></div>';
      each("#dhPanel .dword", function (w) {
        w.onclick = function () {
          var en = w.getAttribute("data-en"); sayWord(en);
          if (w.classList.contains("inpic")) flashObjects(en);
        };
      });
      updateHunt();
      byId("dhEnter").onclick = function () { openBranch(selLevel, id); };
      byId("dhNext").onclick = function () { focusRoom(nextBr.id); };
      var nm = byId("dhName"); if (nm) try { nm.focus({ preventScroll: true }); } catch (e) {}
      // en móvil, que el panel quede a la vista sin perder la casa
      try { var pr = panel.getBoundingClientRect(); if (pr.top > window.innerHeight - 120) panel.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
    }
    function roomWords(id) {
      var seen = {}, out = [];
      ((house.objects || {})[id] || []).forEach(function (o) { if (!seen[o.en]) { seen[o.en] = 1; out.push(o); } });
      return out;
    }
    function updateHunt() {
      if (!cur) return;
      var words = roomWords(cur), f = foundBy[cur] || {}, n = 0;
      words.forEach(function (w) { if (f[w.en]) n++; });
      var bar = byId("dhHuntBar"), ct = byId("dhHuntCt"), say = byId("dhSay");
      if (bar) bar.style.width = (words.length ? Math.round(100 * n / words.length) : 0) + "%";
      if (ct) ct.textContent = n + "/" + words.length + " objetos encontrados";
      if (say && words.length && n >= words.length) say.textContent = "¡Encontraste todo! Ahora entra a practicar estas palabras.";
    }
    // resalta en el dibujo los objetos de una palabra (al tocar su chip)
    function flashObjects(en) {
      each("#dhStage .dobj.live", function (o) {
        if (o.getAttribute("data-en") !== en) return;
        o.classList.remove("flash"); void o.offsetWidth; o.classList.add("flash");
      });
    }
    var tagT = 0;
    function tapObject(o) {
      var en = o.getAttribute("data-en"), es = o.getAttribute("data-es");
      sayWord(en);
      /* una sola etiqueta compartida, hermana de los objetos y por encima de todos:
         si viviera dentro de cada objeto, subir su capa haría que un objeto grande
         (el cuadro, la cama) tapara a los pequeños que tiene dentro */
      var tag = byId("dhTag");
      if (tag) {
        var below = false;
        // sin sitio arriba (borde de la vista o botón "Toda la casa"): debajo
        try { below = o.getBoundingClientRect().top - view.getBoundingClientRect().top < 64; } catch (e) {}
        var L = parseFloat(o.style.left), T = parseFloat(o.style.top), W = parseFloat(o.style.width), H = parseFloat(o.style.height);
        tag.classList.remove("on");
        tag.innerHTML = "<b>" + esc(en) + "</b><span>" + esc(es) + "</span>";
        tag.classList.toggle("below", below);
        tag.style.left = (L + W / 2) + "%";
        tag.style.top = (below ? T + H : T) + "%";
        void tag.offsetWidth; tag.classList.add("on");
        clearTimeout(tagT); tagT = setTimeout(function () { tag.classList.remove("on"); }, 2200);
      }
      var f = foundBy[cur] || (foundBy[cur] = {});
      var first = !f[en];
      f[en] = 1;
      each("#dhStage .dobj.live", function (x) { if (x.getAttribute("data-en") === en) x.classList.add("found"); });
      each("#dhPanel .dword.inpic", function (w) {
        if (w.getAttribute("data-en") !== en) return;
        w.classList.add("found"); w.classList.remove("flash"); void w.offsetWidth; w.classList.add("flash");
      });
      if (first) {
        var words = roomWords(cur), n = 0; words.forEach(function (w) { if (f[w.en]) n++; });
        if (n >= words.length) { sfx("correct"); var rb = null; order.forEach(function (x) { if (x.id === cur) rb = x; }); announce("¡Encontraste todos los objetos de " + (rb ? rb.name.toLowerCase() : "la habitación") + "!"); }
        else sfx("tap");
      }
      updateHunt();
    }
    function unfocus() {
      cur = null;
      each("#dhStage .dobj", function (o) { o.classList.remove("live", "found"); o.tabIndex = -1; });
      var tg = byId("dhTag"); if (tg) tg.classList.remove("on");
      stage.style.transform = "";
      stage.style.removeProperty("--dz");
      stage.style.removeProperty("--inv");
      view.classList.remove("is-focus");
      each("#dhStage .droom", function (b) { b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); });
      if (reset) reset.hidden = true;
      if (vbtn) vbtn.hidden = false;
      idle();
    }
    each("#dhStage .droom", function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var id = b.getAttribute("data-room");
        if (cur !== id) focusRoom(id);
      };
    });
    each("#dhStage .dobj", function (o) {
      o.onclick = function (e) { e.stopPropagation(); if (o.classList.contains("live")) tapObject(o); };
    });
    stage.onclick = function () { if (cur) unfocus(); };
    if (reset) reset.onclick = function (e) { e.stopPropagation(); unfocus(); };
    view.onkeydown = function (e) { if (e.key === "Escape" && cur) { unfocus(); } };
    panel.onkeydown = view.onkeydown;
    idle();
  }

  /* sala abierta: mazo de tarjetas con volteo + audio + "ya la sé" */
  function openBranch(selLevel, branchId) {
    var d = densData()[selLevel]; if (!d) return renderDen(selLevel);
    var br = null; d.branches.forEach(function (x) { if (x.id === branchId) br = x; });
    if (!br || !br.cards.length) return renderDen(selLevel);
    var idx = 0;
    var back = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    var sayIc = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8 8 0 0 1 0 12"/></svg>';
    var prevIc = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
    var nextIc = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
    var flipIc = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8a8 8 0 0 1 14-4l2 2M20 6V2M20 16a8 8 0 0 1-14 4l-2-2M4 18v4"/></svg>';
    var hasPractice = br.practice && L[br.practice];
    var hasImg = branchHasImg(selLevel, br.id);
    var t = WORLD_THEME[selLevel] || {};
    /* juegos nuevos: Conjugar (sala con verbos) y En contexto (frases de ejemplo) */
    var nVerb = br.cards.filter(function (c) { return c.f; }).length;
    var nCtx = br.cards.filter(function (c) { return c.ex && denFind(c.ex, c); }).length;
    var conjFirst = nVerb >= 3 && (br.kind === "verbs" || nVerb * 2 >= br.cards.length);
    show('<div class="wrap"><div class="den deck-wrap" data-struct="' + esc(d.structure) + '" style="' + worldVars(t) + '">'
      + '<div class="den-top"><button class="den-back" id="deckBack" type="button" aria-label="Volver a las ramas">' + back + '</button>'
      + (hasImg ? '<span class="branch__ic has-img" style="width:42px;height:42px">' + branchEmblemHtml(selLevel, br.id, br.icon) + '</span>' : '')
      + '<div style="min-width:0"><div style="font-weight:700">' + esc(br.name) + '</div>'
      + '<div class="muted" style="font-size:.82rem">' + esc(d.name) + '</div></div></div>'
      + '<div class="deck"><div class="deck-progress"><span class="dp-bar"><i id="dpFill"></i></span><span class="dp-ct" id="dpCt"></span></div>'
      + '<div class="deck-card" id="deckCard"><div class="dc-inner">'
      + '<div class="dc-face dc-front"><span class="dc-tag">English</span><span class="dc-word" id="dcEn"></span>'
      + '<span class="dc-pos" id="dcPos"></span>'
      + '<button class="dc-say" id="sayEn" type="button" aria-label="Escuchar">' + sayIc + '</button>'
      + '<span class="dc-hint">' + flipIc + ' Toca para ver el significado</span></div>'
      + '<div class="dc-face dc-back"><span class="dc-tag" id="dcBackTag">Español</span><span class="dc-word" id="dcEs"></span>'
      + '<button class="dc-trans" id="dcTrans" type="button" hidden>ver traducción</button>'
      + '<span class="dc-trans-es" id="dcTransEs" hidden></span>'
      + '<button class="dc-say" id="sayEn2" type="button" aria-label="Escuchar en inglés">' + sayIc + '</button>'
      + '<span class="dc-hint">' + flipIc + ' Toca para volver</span></div>'
      + '</div></div>'
      /* conjugación (verbos) y frase de ejemplo: cómo se USA la palabra */
      + '<div class="deck-conj" id="deckConj" hidden></div>'
      + '<div class="deck-ex" id="deckEx" hidden><div class="dex-top"><span class="dex-k">' + (ENG_LEVELS[selLevel] ? "Example" : "Ejemplo") + '</span>'
      + '<button class="dex-say" id="dexSay" type="button" aria-label="Escuchar la frase">' + sayIc + '</button></div>'
      + '<p class="dex-en" id="dexEn" lang="en"></p><p class="dex-es" id="dexEs" hidden></p>'
      + '<button class="dex-tr" id="dexTr" type="button" hidden>ver traducción</button></div>'
      + '<div class="deck-explain"><div class="de-cat">' + mascot("explaining", false, "sm") + '</div>'
      + '<p class="deck-explain__tip" id="deckTip"></p></div>'
      + '<div class="deck-ctrls"><button class="dnav" id="dPrev" type="button" aria-label="Anterior">' + prevIc + '</button>'
      + '<button class="dknow" id="dKnow" type="button"></button>'
      + '<button class="dnav" id="dNext" type="button" aria-label="Siguiente">' + nextIc + '</button></div>'
      + '<div class="deck-actions">'
      + (conjFirst ? '<button class="btn btn-gold" id="dConj" type="button">Conjugar</button>' : '')
      + '<button class="btn ' + (conjFirst ? 'btn-ghost' : 'btn-gold') + '" id="dQuiz" type="button">Poner a prueba</button>'
      + (nVerb >= 3 && !conjFirst ? '<button class="btn btn-ghost" id="dConj" type="button">Conjugar</button>' : '')
      + (nCtx >= 3 ? '<button class="btn btn-ghost" id="dCtx" type="button">En contexto</button>' : '')
      + '<button class="btn btn-ghost" id="dType" type="button">Escribir</button>'
      + '<button class="btn btn-ghost" id="dMatch" type="button">Emparejar</button>'
      + (hasPractice ? '<button class="btn btn-ghost" id="dPractice" type="button">Practicar en la lección</button>' : "")
      + '</div></div></div><div class="hub-toast" id="toast"></div></div>');

    var card = byId("deckCard");
    function curCard() { return br.cards[idx]; }
    function render() {
      card.classList.remove("flipped");
      var c = curCard();
      byId("dcEn").textContent = c.en;
      var engLvl = !!ENG_LEVELS[selLevel];
      var useEng = engLvl && !!c.def;
      var posTx = posLabel(c.pos, engLvl);
      var dcPos = byId("dcPos");
      if (dcPos) { dcPos.textContent = posTx; dcPos.style.display = posTx ? "" : "none"; }
      var dcEs = byId("dcEs"), backTag = byId("dcBackTag"), trans = byId("dcTrans"), transEs = byId("dcTransEs");
      if (useEng) {
        dcEs.textContent = c.def; dcEs.classList.add("is-def");
        if (backTag) backTag.textContent = "In English";
        if (trans) { trans.hidden = !c.es || c.es === c.def; trans.textContent = "ver traducción"; }
        if (transEs) { transEs.hidden = true; transEs.textContent = c.es; }
      } else {
        dcEs.textContent = c.es; dcEs.classList.remove("is-def");
        if (backTag) backTag.textContent = "Español";
        if (trans) trans.hidden = true;
        if (transEs) transEs.hidden = true;
      }
      byId("dpCt").textContent = (idx + 1) + " / " + br.cards.length;
      byId("dpFill").style.width = Math.round(100 * (idx + 1) / br.cards.length) + "%";
      byId("dPrev").disabled = idx === 0;
      byId("dNext").disabled = idx === br.cards.length - 1;
      var m = knownMap(), on = !!m[cardKey(selLevel, c.en)];
      var kb = byId("dKnow");
      kb.classList.toggle("on", on);
      kb.textContent = on ? "✓ Ya la sé" : "Marcar como sabida";
      var tip = byId("deckTip");
      if (tip) {
        var posNote = posTx ? ' <i class="deck-pos">(' + esc(posTx) + ')</i>' : '';
        if (useEng) tip.innerHTML = '<b>' + esc(c.en) + '</b>' + posNote + ' — ' + esc(c.def) + ' ' + DECK_TIPS_EN[idx % DECK_TIPS_EN.length];
        else tip.innerHTML = '<b>' + esc(c.en) + '</b>' + posNote + ' se dice <b>' + esc(c.es) + '</b>. ' + DECK_TIPS[idx % DECK_TIPS.length];
      }
      /* verbo: su tabla de conjugación; cualquier tarjeta: su frase de ejemplo */
      var cj = byId("deckConj");
      if (cj) {
        cj.hidden = !c.f;
        cj.innerHTML = c.f ? conjHtml(c, engLvl) : "";
        each("#deckConj [data-say]", function (b) { b.onclick = function () { speak(b.getAttribute("data-say")); }; });
      }
      var dx = byId("deckEx");
      if (dx) {
        dx.hidden = !c.ex;
        if (c.ex) {
          byId("dexEn").innerHTML = exMarked(c.ex, denFind(c.ex, c), false);
          var dexEs = byId("dexEs"), dexTr = byId("dexTr");
          dexEs.textContent = c.exEs || "";
          /* A1-A2: traducción a la vista; si no hay traducción, nada que mostrar */
          dexEs.hidden = !c.exEs || engLvl;
          dexTr.hidden = !c.exEs || !engLvl;
          dexTr.textContent = "ver traducción";
        }
      }
    }
    var dexSay = byId("dexSay");
    if (dexSay) dexSay.onclick = function () { var c = curCard(); if (c.ex) speak(c.ex); };
    var dexTrBtn = byId("dexTr");
    if (dexTrBtn) dexTrBtn.onclick = function () {
      var e = byId("dexEs"); e.hidden = !e.hidden;
      this.textContent = e.hidden ? "ver traducción" : "ocultar traducción";
    };
    card.onclick = function (e) { if (e.target.closest(".dc-say") || e.target.closest(".dc-trans")) return; card.classList.toggle("flipped"); };
    byId("sayEn").onclick = function (e) { e.stopPropagation(); sayWord(curCard().en); };
    byId("sayEn2").onclick = function (e) { e.stopPropagation(); sayWord(curCard().en); };
    var dcTransBtn = byId("dcTrans");
    if (dcTransBtn) dcTransBtn.onclick = function (e) {
      e.stopPropagation();
      var t = byId("dcTransEs"); if (!t) return;
      t.hidden = !t.hidden;
      this.textContent = t.hidden ? "ver traducción" : "ocultar traducción";
    };
    byId("dPrev").onclick = function () { if (idx > 0) { idx--; render(); } };
    byId("dNext").onclick = function () { if (idx < br.cards.length - 1) { idx++; render(); } };
    byId("dKnow").onclick = function () {
      var c = curCard(), m = knownMap(), k = cardKey(selLevel, c.en);
      if (m[k]) delete m[k]; else m[k] = 1;
      saveKnown(m); render();
      if (m[k] && idx < br.cards.length - 1) { setTimeout(function () { idx++; render(); }, 220); }
    };
    byId("deckBack").onclick = function () { renderDen(selLevel); };
    byId("dQuiz").onclick = function () { denQuiz(selLevel, br); };
    byId("dType").onclick = function () { denTyping(selLevel, br); };
    byId("dMatch").onclick = function () { denMatch(selLevel, br); };
    var dConj = byId("dConj"); if (dConj) dConj.onclick = function () { denConj(selLevel, br); };
    var dCtx = byId("dCtx"); if (dCtx) dCtx.onclick = function () { denContext(selLevel, br); };
    if (hasPractice) byId("dPractice").onclick = function () { location.search = "?id=" + encodeURIComponent(br.practice); };
    render();
  }

  /* mini-actividad: elige el significado correcto (de la rama) */
  function denQuiz(selLevel, br) {
    var d = densData()[selLevel];
    var pool = br.cards.slice();
    var qs = pool.filter(function (c) { return !denCognate(c, selLevel); });
    if (!qs.length) qs = pool.slice();
    /* baraja y limita a 8 preguntas */
    for (var i = qs.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = qs[i]; qs[i] = qs[j]; qs[j] = tmp; }
    qs = qs.slice(0, Math.min(8, qs.length));
    var allEs = pool.map(function (c) { return cardMeaning(c, selLevel); });
    var qi = 0, correct = 0;
    var t = WORLD_THEME[selLevel] || {};
    var back = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    function shell(inner) {
      show('<div class="wrap"><div class="den" data-struct="' + esc(d.structure) + '" style="' + worldVars(t) + '">'
        + '<div class="den-top"><button class="den-back" id="qBack" type="button" aria-label="Volver al mazo">' + back + '</button>'
        + '<div style="font-weight:700">' + esc(br.name) + ' · prueba</div></div>'
        + '<div class="den-quiz">' + inner + '</div></div><div class="hub-toast" id="toast"></div></div>');
      var qb = byId("qBack"); if (qb) qb.onclick = function () { openBranch(selLevel, br.id); };
    }
    function step() {
      if (qi >= qs.length) return finish();
      var c = qs[qi];
      /* 3 distractores + la correcta */
      var opts = [cardMeaning(c, selLevel)], guard = 0;
      while (opts.length < Math.min(4, allEs.length) && guard < 50) {
        var cand = allEs[Math.floor(Math.random() * allEs.length)];
        if (opts.indexOf(cand) < 0) opts.push(cand);
        guard++;
      }
      for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = opts[i]; opts[i] = opts[j]; opts[j] = tmp; }
      var pct = Math.round(100 * qi / qs.length);
      shell('<div class="dq-bar"><i style="width:' + pct + '%"></i></div>'
        + '<div class="dq-sub">Pregunta ' + (qi + 1) + ' de ' + qs.length + '</div>'
        + '<div class="dq-q">' + esc(c.en) + '</div>'
        + '<div class="dq-sub">¿Qué significa en español?</div>'
        + '<div class="dq-opts">' + opts.map(function (o, k) {
            return '<button class="dq-opt" type="button" data-k="' + k + '" data-es="' + esc(o) + '">' + esc(o) + '</button>';
          }).join("") + '</div>'
        + '<div class="dq-react" id="dqReact" aria-live="polite"></div>');
      each(".dq-opt", function (b) {
        b.onclick = function () {
          var chosen = b.getAttribute("data-es"), good = chosen === cardMeaning(c, selLevel);
          each(".dq-opt", function (x) {
            x.disabled = true;
            if (x.getAttribute("data-es") === cardMeaning(c, selLevel)) x.classList.add("right");
            else if (x === b) x.classList.add("wrong");
          });
          /* Vesper reacciona: acierto -> "correct"; error -> "correcting" (te corrige) */
          var rc = byId("dqReact");
          if (rc) rc.innerHTML = '<div class="dq-react__in ' + (good ? "ok" : "no") + '">'
            + mascot(good ? "correct" : "correcting", false, "sm")
            + '<div class="dq-react__tx"><b>' + (good ? "¡Correcto!" : "Te corrijo") + '</b>'
            + '<span>«' + esc(c.en) + '» = «' + esc(cardMeaning(c, selLevel)) + '»</span></div></div>';
          if (good) { correct++; var m = knownMap(); m[cardKey(selLevel, c.en)] = 1; saveKnown(m); }
          setTimeout(function () { qi++; step(); }, good ? 760 : 1500);
        };
      });
    }
    function finish() {
      var pct = qs.length ? Math.round(100 * correct / qs.length) : 0;
      var msg = pct >= 80 ? "¡Excelente! Dominas esta rama." : pct >= 50 ? "¡Bien! Repasa las que fallaste." : "Sigue practicando con las tarjetas.";
      shell('<div style="text-align:center;padding:8px 4px">' + mascot(pct >= 80 ? "milestone" : "explaining", false, "md")
        + '<h1 style="font-family:\'Inria Serif\',Georgia,serif">' + correct + ' / ' + qs.length + '</h1>'
        + '<p class="muted">' + esc(msg) + '</p>'
        + '<div class="deck-actions" style="justify-content:center">'
        + '<button class="btn btn-ghost" id="qAgain" type="button">Otra vez</button>'
        + '<button class="btn btn-gold" id="qDone" type="button">Volver a la sala</button></div></div>');
      byId("qAgain").onclick = function () { denQuiz(selLevel, br); };
      byId("qDone").onclick = function () { openBranch(selLevel, br.id); };
    }
    step();
  }

  /* mini-actividad: ESCRIBIR — ves el español y escribes la palabra en inglés */
  function denTyping(selLevel, br) {
    var d = densData()[selLevel];
    var pool = br.cards.filter(function (c) { return !denCognate(c, selLevel); });
    if (!pool.length) pool = br.cards.slice();
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    var qs = pool.slice(0, Math.min(8, pool.length));
    var qi = 0, correct = 0;
    var t = WORLD_THEME[selLevel] || {};
    var back = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    function norm(s) { return ("" + s).toLowerCase().trim().replace(/^to\s+/, "").replace(/[.!?]+$/, ""); }
    function shell(inner) {
      show('<div class="wrap"><div class="den" data-struct="' + esc(d.structure) + '" style="' + worldVars(t) + '">'
        + '<div class="den-top"><button class="den-back" id="qBack" type="button" aria-label="Volver al mazo">' + back + '</button>'
        + '<div style="font-weight:700">' + esc(br.name) + ' · escribir</div></div>'
        + '<div class="den-quiz">' + inner + '</div></div><div class="hub-toast" id="toast"></div></div>');
      var qb = byId("qBack"); if (qb) qb.onclick = function () { openBranch(selLevel, br.id); };
    }
    function step() {
      if (qi >= qs.length) return finish();
      var c = qs[qi];
      var pct = Math.round(100 * qi / qs.length);
      var hint = norm(c.en).charAt(0).toUpperCase();
      shell('<div class="dq-bar"><i style="width:' + pct + '%"></i></div>'
        + '<div class="dq-sub">Palabra ' + (qi + 1) + ' de ' + qs.length + '</div>'
        + '<div class="dq-q">' + esc(cardMeaning(c, selLevel)) + '</div>'
        + '<div class="dq-sub">Escríbela en inglés (empieza por «' + esc(hint) + '»)</div>'
        + '<input class="dtype-in" id="dtIn" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="tu respuesta…">'
        + '<div class="dtype-row"><button class="btn btn-ghost" id="dtSkip" type="button">No la sé</button>'
        + '<button class="btn btn-gold" id="dtChk" type="button">Comprobar</button></div>'
        + '<div class="dq-react" id="dqReact" aria-live="polite"></div>');
      var inp = byId("dtIn"); if (inp) inp.focus();
      function judge(skip) {
        var val = inp ? inp.value : "";
        var good = !skip && norm(val) === norm(c.en);
        if (inp) inp.disabled = true;
        byId("dtChk").disabled = true; byId("dtSkip").disabled = true;
        var rc = byId("dqReact");
        if (rc) rc.innerHTML = '<div class="dq-react__in ' + (good ? "ok" : "no") + '">'
          + mascot(good ? "correct" : "correcting", false, "sm")
          + '<div class="dq-react__tx"><b>' + (good ? "¡Correcto!" : "Te corrijo") + '</b>'
          + '<span>«' + esc(cardMeaning(c, selLevel)) + '» = «' + esc(c.en) + '»</span></div></div>';
        if (good) { correct++; var m = knownMap(); m[cardKey(selLevel, c.en)] = 1; saveKnown(m); }
        speak(c.en);
        setTimeout(function () { qi++; step(); }, good ? 900 : 1700);
      }
      byId("dtChk").onclick = function () { judge(false); };
      byId("dtSkip").onclick = function () { judge(true); };
      if (inp) inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); judge(false); } });
    }
    function finish() {
      var pct = qs.length ? Math.round(100 * correct / qs.length) : 0;
      var msg = pct >= 80 ? "¡Excelente ortografía!" : pct >= 50 ? "¡Bien! Repasa las que fallaste." : "Sigue practicando con las tarjetas.";
      shell('<div style="text-align:center;padding:8px 4px">' + mascot(pct >= 80 ? "milestone" : "explaining", false, "md")
        + '<h1 style="font-family:\'Inria Serif\',Georgia,serif">' + correct + ' / ' + qs.length + '</h1>'
        + '<p class="muted">' + esc(msg) + '</p>'
        + '<div class="deck-actions" style="justify-content:center">'
        + '<button class="btn btn-ghost" id="qAgain" type="button">Otra vez</button>'
        + '<button class="btn btn-gold" id="qDone" type="button">Volver a la sala</button></div></div>');
      byId("qAgain").onclick = function () { denTyping(selLevel, br); };
      byId("qDone").onclick = function () { openBranch(selLevel, br.id); };
    }
    step();
  }

  /* mini-actividad: EMPAREJAR — une cada palabra inglesa con su significado */
  function denMatch(selLevel, br) {
    var d = densData()[selLevel];
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = a[i]; a[i] = a[j]; a[j] = tmp; } return a; }
    var pool = shuffle(br.cards.slice());
    var rounds = pool.slice(0, Math.min(6, pool.length));
    var t = WORLD_THEME[selLevel] || {};
    var back = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    var left = shuffle(rounds.map(function (c, ix) { return { k: ix, txt: c.en }; }));
    var right = shuffle(rounds.map(function (c, ix) { return { k: ix, txt: cardMeaning(c, selLevel) }; }));
    var matched = 0, mistakes = 0, selEn = null;
    function render() {
      var lhtml = left.map(function (o) { return '<button class="dm-item" type="button" data-side="en" data-k="' + o.k + '">' + esc(o.txt) + '</button>'; }).join("");
      var rhtml = right.map(function (o) { return '<button class="dm-item" type="button" data-side="es" data-k="' + o.k + '">' + esc(o.txt) + '</button>'; }).join("");
      show('<div class="wrap"><div class="den" data-struct="' + esc(d.structure) + '" style="' + worldVars(t) + '">'
        + '<div class="den-top"><button class="den-back" id="qBack" type="button" aria-label="Volver al mazo">' + back + '</button>'
        + '<div style="font-weight:700">' + esc(br.name) + ' · emparejar</div></div>'
        + '<div class="den-quiz"><div class="dq-sub">Toca una palabra en inglés y luego su significado.</div>'
        + '<div class="dmatch"><div class="dmatch__col">' + lhtml + '</div><div class="dmatch__col">' + rhtml + '</div></div>'
        + '<div class="dq-react" id="dqReact" aria-live="polite" style="margin-top:14px"></div>'
        + '</div></div><div class="hub-toast" id="toast"></div></div>');
      byId("qBack").onclick = function () { openBranch(selLevel, br.id); };
      each(".dm-item", function (b) {
        b.onclick = function () {
          if (b.classList.contains("matched")) return;
          var side = b.getAttribute("data-side"), k = +b.getAttribute("data-k");
          if (side === "en") {
            each(".dm-item[data-side=en]", function (x) { x.classList.remove("sel"); });
            b.classList.add("sel"); selEn = { k: k, el: b };
            speak(rounds[k].en);
            return;
          }
          if (!selEn) return;
          if (selEn.k === k) {
            selEn.el.classList.remove("sel"); selEn.el.classList.add("matched");
            b.classList.add("matched"); matched++;
            var m = knownMap(); m[cardKey(selLevel, rounds[k].en)] = 1; saveKnown(m);
            selEn = null;
            if (matched >= rounds.length) setTimeout(finish, 360);
          } else {
            mistakes++;
            var bad = b, prev = selEn.el; selEn = null;
            bad.classList.add("wrong"); prev.classList.add("wrong"); prev.classList.remove("sel");
            setTimeout(function () { bad.classList.remove("wrong"); prev.classList.remove("wrong"); }, 560);
          }
        };
      });
    }
    function finish() {
      var msg = mistakes === 0 ? "¡Perfecto, sin errores!" : mistakes <= 2 ? "¡Muy bien!" : "¡Bien! Repite para afinar.";
      show('<div class="wrap"><div class="den" data-struct="' + esc(d.structure) + '" style="' + worldVars(t) + '">'
        + '<div class="den-top"><button class="den-back" id="qBack" type="button" aria-label="Volver al mazo">' + back + '</button>'
        + '<div style="font-weight:700">' + esc(br.name) + ' · emparejar</div></div>'
        + '<div class="den-quiz" style="text-align:center;padding:8px 4px">' + mascot(mistakes === 0 ? "milestone" : "correct", false, "md")
        + '<h1 style="font-family:\'Inria Serif\',Georgia,serif">' + rounds.length + ' pares</h1>'
        + '<p class="muted">' + esc(msg) + (mistakes ? ' ' + mistakes + ' error' + (mistakes > 1 ? 'es' : '') + '.' : '') + '</p>'
        + '<div class="deck-actions" style="justify-content:center">'
        + '<button class="btn btn-ghost" id="qAgain" type="button">Otra vez</button>'
        + '<button class="btn btn-gold" id="qDone" type="button">Volver a la sala</button></div>'
        + '</div></div><div class="hub-toast" id="toast"></div></div>');
      byId("qBack").onclick = function () { openBranch(selLevel, br.id); };
      byId("qAgain").onclick = function () { denMatch(selLevel, br); };
      byId("qDone").onclick = function () { openBranch(selLevel, br.id); };
    }
    render();
  }

  /* ===== Juegos nuevos del recinto (2026-11-06): CONJUGAR y EN CONTEXTO =====
     Comparten un motor: qs = [{ prompt (html), sub (html), opts ([] o null =
     escribir), answers, show (html de la corrección), key (tarjeta), say }].
     Acierto: avanza solo. Error: Vesper corrige y el alumno sigue con
     "Siguiente" cuando terminó de leer la frase correcta. */
  function denRun(selLevel, br, label, qs, again) {
    var d = densData()[selLevel];
    if (!d || !qs.length) { openBranch(selLevel, br.id); return; }
    var qi = 0, correct = 0, t = WORLD_THEME[selLevel] || {};
    var back = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    function normA(s) { return String(s || "").toLowerCase().replace(/[’‘`]/g, "'").replace(/[.!?¿¡,;:"]/g, "").replace(/\s+/g, " ").trim(); }
    function isAns(q, v) { return q.answers.some(function (a) { return normA(a) === normA(v); }); }
    function shell(inner) {
      show('<div class="wrap"><div class="den" data-struct="' + esc(d.structure) + '" style="' + worldVars(t) + '">'
        + '<div class="den-top"><button class="den-back" id="qBack" type="button" aria-label="Volver al mazo">' + back + '</button>'
        + '<div style="font-weight:700">' + esc(br.name) + ' · ' + esc(label) + '</div></div>'
        + '<div class="den-quiz">' + inner + '</div></div><div class="hub-toast" id="toast"></div></div>');
      var qb = byId("qBack"); if (qb) qb.onclick = function () { openBranch(selLevel, br.id); };
    }
    function step() {
      if (qi >= qs.length) return finish();
      var q = qs[qi], pct = Math.round(100 * qi / qs.length);
      var body = q.opts
        ? '<div class="dq-opts">' + q.opts.map(function (o) {
            return '<button class="dq-opt" type="button" lang="en" data-v="' + esc(o) + '">' + esc(o) + '</button>';
          }).join("") + '</div>'
        : '<input class="dtype-in" id="dtIn" type="text" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="tu respuesta…" aria-label="Tu respuesta">'
          + '<div class="dtype-row"><button class="btn btn-ghost" id="dtSkip" type="button">No lo sé</button>'
          + '<button class="btn btn-gold" id="dtChk" type="button">Comprobar</button></div>';
      shell('<div class="dq-bar"><i style="width:' + pct + '%"></i></div>'
        + '<div class="dq-sub">Pregunta ' + (qi + 1) + ' de ' + qs.length + '</div>'
        + '<div class="dq-q' + (q.sent ? ' dq-q--sent' : '') + '" lang="en">' + q.prompt + '</div>'
        + (q.sub ? '<div class="dq-sub dq-sub--hint">' + q.sub + '</div>' : '')
        + body + '<div class="dq-react" id="dqReact" aria-live="polite"></div>');
      var answered = false;
      function judge(val, skip) {
        if (answered) return;
        answered = true;
        var good = !skip && isAns(q, val);
        if (q.opts) each(".dq-opt", function (x) {
          x.disabled = true;
          var v = x.getAttribute("data-v");
          if (isAns(q, v)) x.classList.add("right");
          else if (v === val) x.classList.add("wrong");
        });
        else {
          var ti = byId("dtIn"); if (ti) { ti.disabled = true; ti.classList.add(good ? "correct" : "wrong"); }
          byId("dtChk").disabled = true; byId("dtSkip").disabled = true;
        }
        var rc = byId("dqReact");
        if (rc) rc.innerHTML = '<div class="dq-react__in ' + (good ? "ok" : "no") + '">'
          + mascot(good ? "correct" : "correcting", false, "sm")
          + '<div class="dq-react__tx"><b>' + (good ? "¡Correcto!" : "Te corrijo") + '</b><span lang="en">' + q.show + '</span></div></div>'
          + (good ? "" : '<button class="btn btn-gold dq-next" id="dqNext" type="button">Siguiente</button>');
        if (good) { correct++; var m = knownMap(); m[cardKey(selLevel, q.key)] = 1; saveKnown(m); }
        if (q.say) speak(q.say);
        if (good) setTimeout(function () { qi++; step(); }, 1150);
        else {
          var nb = byId("dqNext");
          if (nb) { nb.onclick = function () { qi++; step(); }; try { nb.focus({ preventScroll: true }); } catch (e) {} }
        }
      }
      if (q.opts) each(".dq-opt", function (b) { b.onclick = function () { judge(b.getAttribute("data-v"), false); }; });
      else {
        var inp = byId("dtIn"); if (inp) inp.focus();
        byId("dtChk").onclick = function () { judge(inp ? inp.value : "", false); };
        byId("dtSkip").onclick = function () { judge("", true); };
        if (inp) inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); judge(inp.value, false); } });
      }
    }
    function finish() {
      var pct = Math.round(100 * correct / qs.length);
      var msg = pct >= 80 ? "¡Excelente! Ya lo usas con soltura." : pct >= 50 ? "¡Bien! Repasa las que fallaste." : "Mira otra vez las tarjetas y sus ejemplos.";
      shell('<div style="text-align:center;padding:8px 4px">' + mascot(pct >= 80 ? "milestone" : "explaining", false, "md")
        + '<h1 style="font-family:\'Inria Serif\',Georgia,serif">' + correct + ' / ' + qs.length + '</h1>'
        + '<p class="muted">' + esc(msg) + '</p>'
        + '<div class="deck-actions" style="justify-content:center">'
        + '<button class="btn btn-ghost" id="qAgain" type="button">Otra vez</button>'
        + '<button class="btn btn-gold" id="qDone" type="button">Volver a la sala</button></div></div>');
      byId("qAgain").onclick = again;
      byId("qDone").onclick = function () { openBranch(selLevel, br.id); };
    }
    step();
  }

  /* Formas que valen como opción falsa EN ESA FRASE. Sin una pista de tiempo,
     "The report sets out…" y "The report set out…" son las dos correctas, igual
     que "My sister is / was a doctor": si la respuesta es presente se quitan las
     formas de pasado, y si es pasado se quitan la base y la 3.ª persona. El error
     típico de regularizar (goed, seted out) sólo se ofrece en pasado/participio. */
  /* con una pista de tiempo en la frase ya no hay duda: se vuelven a ofrecer */
  var PAST_CUE = /\b(yesterday|ago|last|in (1[89]|20)\d\d|in the (1[89]|20)\d0s|this morning|in the end|at first|once)\b/i;
  var PRES_CUE = /\b(every|always|usually|often|never|sometimes|nowadays|these days|currently|right now|at the moment)\b/i;
  function conjDistractors(c, m, sentence) {
    var f = c.f, fi = m ? m.fi : 1, s = String(sentence || "");
    var past = vAlts(f[1]).map(function (x) { return x.toLowerCase(); });
    var cand = [vBase(c), vAlts(f[0])[0], vAlts(f[1])[0], vAlts(f[2])[0], f[3]];
    return cand.filter(function (x, i) {
      var k = String(x).toLowerCase();
      if (fi <= 0 && past.indexOf(k) >= 0 && !PRES_CUE.test(s)) return false;
      if (fi === 1 && i <= 1 && past.indexOf(k) < 0 && !PAST_CUE.test(s)) return false;
      return true;
    });
  }
  function conjWrong(c, m) {
    var base = vBase(c);
    if (base.toLowerCase() === "be" || !isIrregular(base, c.f)) return null;
    return (!m || m.fi === 1 || m.fi === 2) ? regPast(base) : null;
  }
  /* opciones: la correcta + hasta 3 más, sin repetir; `first` entra seguro */
  function pickOpts(correct, pool, first) {
    var seen = {}, rest = [];
    seen[correct.toLowerCase()] = 1;
    (first ? [first] : []).concat(shuffle(pool.slice())).forEach(function (x) {
      if (!x) return;
      var k = String(x).toLowerCase(); if (seen[k]) return;
      seen[k] = 1; rest.push(x);
    });
    return shuffle([correct].concat(rest.slice(0, 3)));
  }

  /* una pregunta de conjugación sobre un verbo. kind: ctx (su frase, con la
     forma que pide la pista de tiempo) · past · pp · third · type (escribir) */
  function conjQuestion(c, kind, eng) {
    var base = vBase(c), f = c.f;
    var all = [base].concat(f.map(function (x) { return vAlts(x)[0]; }));
    var irr = isIrregular(base, f);
    var wrong = irr && base.toLowerCase() !== "be" ? regPast(base) : null;
    var both = '«' + esc(base) + '» → <b>' + esc(vAlts(f[1]).join(" / ")) + '</b> · <b>' + esc(vAlts(f[2]).join(" / ")) + '</b>';
    if (kind === "ctx") {
      var m = c.ex ? denFind(c.ex, c) : null;
      if (m && !baseIsAnswer(c, m)) {
        return { sent: true, key: c.en, say: c.ex,
          prompt: exMarked(c.ex, m, true) + ' <span class="dq-cue">(' + esc(base) + ')</span>',
          sub: c.exEs ? esc(c.exEs) : (eng ? "Use the right form of the verb." : "Usa la forma correcta del verbo."),
          opts: pickOpts(m.cand, conjDistractors(c, m, c.ex), conjWrong(c, m)), answers: [m.cand], show: exMarked(c.ex, m, false) };
      }
      kind = "past";
    }
    var fi = kind === "pp" ? 2 : kind === "third" ? 0 : 1;
    var label = fi === 2 ? (eng ? "past participle" : "participio") : fi === 0 ? (eng ? "he / she / it form" : "forma con he / she / it") : (eng ? "past simple" : "pasado");
    var target = vAlts(f[fi]);
    if (kind === "type") {
      return { key: c.en, say: target[0],
        prompt: '<b>' + esc(base) + '</b>',
        sub: (eng ? "Write the " + label + "." : "Escribe el " + label + ".") + (c.es ? ' <i>(' + esc(c.es) + ')</i>' : ""),
        opts: null, answers: target, show: both };
    }
    return { key: c.en, say: target[0],
      prompt: '<b>' + esc(base) + '</b>',
      sub: eng ? "Choose the " + label + "." : "Elige el " + label + ".",
      opts: pickOpts(target[0], all, fi === 0 ? null : wrong), answers: target,
      show: fi === 0 ? 'he · she · it <b>' + esc(f[0]) + '</b>' : both };
  }
  function denConj(selLevel, br) {
    var eng = !!ENG_LEVELS[selLevel];
    var verbs = shuffle(br.cards.filter(function (c) { return c.f && c.f.length === 4; }));
    if (!verbs.length) { openBranch(selLevel, br.id); return; }
    /* ronda de 8: frases (forma correcta en contexto), pasado/participio y dos para escribir */
    var kinds = eng ? ["ctx", "past", "type", "ctx", "pp", "ctx", "type", "pp"]
                    : ["ctx", "past", "third", "ctx", "type", "pp", "ctx", "past"];
    var qs = [];
    for (var i = 0; i < 8; i++) qs.push(conjQuestion(verbs[i % verbs.length], kinds[i], eng));
    denRun(selLevel, br, "conjugar", qs, function () { denConj(selLevel, br); });
  }

  /* EN CONTEXTO: la frase de ejemplo con un hueco; eliges la palabra que va.
     La pista desambigua: la traducción (A1-A2) o la definición (B1+). Las
     opciones falsas salen del mismo recinto y son del mismo tipo de palabra
     (en verbos, la MISMA forma: went / took / bought...). */
  function denContext(selLevel, br) {
    var d = densData()[selLevel], eng = !!ENG_LEVELS[selLevel];
    var usable = br.cards.filter(function (c) { return c.ex && denFind(c.ex, c) && !denCognate(c, selLevel); });
    if (!usable.length) { openBranch(selLevel, br.id); return; }
    var den = [];
    d.branches.forEach(function (b) { b.cards.forEach(function (c) { den.push(c); }); });
    var qs = shuffle(usable.slice()).slice(0, 8).map(function (c) {
      var m = denFind(c.ex, c), pool;
      var answer = c.f ? m.cand : vBase(c);
      if (c.f) {
        var vs = den.filter(function (x) { return x.f && x !== c; });
        var sp = vs.filter(function (x) { return x.pos === c.pos; });
        pool = (sp.length >= 3 ? sp : vs).map(function (x) {
          return m.fi < 0 ? vBase(x) : vAlts(x.f[m.fi])[0];
        });
      } else {
        var same = den.filter(function (x) { return !x.f && x !== c && x.pos === c.pos; });
        pool = (same.length >= 3 ? same : den.filter(function (x) { return !x.f && x !== c; })).map(vBase);
      }
      var hint = c.exEs ? esc(c.exEs) : (eng && c.def ? "Hint: " + esc(c.def) : esc(c.es || ""));
      return { sent: true, key: c.en, say: c.ex,
        prompt: exMarked(c.ex, m, true), sub: hint,
        opts: pickOpts(answer, pool, null), answers: [answer], show: exMarked(c.ex, m, false) };
    });
    denRun(selLevel, br, "en contexto", qs, function () { denContext(selLevel, br); });
  }

  /* REPASO MEZCLADO: opción múltiple con palabras de TODAS las salas del mundo */
  function denMixedReview(selLevel) {
    var d = densData()[selLevel]; if (!d) return renderDen(selLevel);
    var pool = [], seen = {};
    d.branches.forEach(function (br) {
      br.cards.forEach(function (c) {
        var k = ("" + c.en).toLowerCase().replace(/^to\s+/, "");
        if (!seen[k]) { seen[k] = 1; pool.push(c); }
      });
    });
    if (!pool.length) return renderDen(selLevel);
    var qs = pool.filter(function (c) { return !denCognate(c, selLevel); });
    if (!qs.length) qs = pool.slice();
    for (var i = qs.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = qs[i]; qs[i] = qs[j]; qs[j] = tmp; }
    qs = qs.slice(0, Math.min(12, qs.length));
    var allEs = pool.map(function (c) { return cardMeaning(c, selLevel); });
    var qi = 0, correct = 0;
    var t = WORLD_THEME[selLevel] || {};
    var back = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    function shell(inner) {
      show('<div class="wrap"><div class="den" data-struct="' + esc(d.structure) + '" style="' + worldVars(t) + '">'
        + '<div class="den-top"><button class="den-back" id="qBack" type="button" aria-label="Volver al recinto">' + back + '</button>'
        + '<div style="font-weight:700">' + esc(d.name) + ' · repaso</div></div>'
        + '<div class="den-quiz">' + inner + '</div></div><div class="hub-toast" id="toast"></div></div>');
      var qb = byId("qBack"); if (qb) qb.onclick = function () { renderDen(selLevel); };
    }
    function step() {
      if (qi >= qs.length) return finish();
      var c = qs[qi];
      var opts = [cardMeaning(c, selLevel)], guard = 0;
      while (opts.length < Math.min(4, allEs.length) && guard < 80) {
        var cand = allEs[Math.floor(Math.random() * allEs.length)];
        if (opts.indexOf(cand) < 0) opts.push(cand); guard++;
      }
      for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = opts[i]; opts[i] = opts[j]; opts[j] = tmp; }
      var pct = Math.round(100 * qi / qs.length);
      shell('<div class="dq-bar"><i style="width:' + pct + '%"></i></div>'
        + '<div class="dq-sub">Pregunta ' + (qi + 1) + ' de ' + qs.length + '</div>'
        + '<div class="dq-q">' + esc(c.en) + '</div>'
        + '<div class="dq-sub">¿Qué significa en español?</div>'
        + '<div class="dq-opts">' + opts.map(function (o) {
            return '<button class="dq-opt" type="button" data-es="' + esc(o) + '">' + esc(o) + '</button>';
          }).join("") + '</div>'
        + '<div class="dq-react" id="dqReact" aria-live="polite"></div>');
      each(".dq-opt", function (b) {
        b.onclick = function () {
          var chosen = b.getAttribute("data-es"), good = chosen === cardMeaning(c, selLevel);
          each(".dq-opt", function (x) {
            x.disabled = true;
            if (x.getAttribute("data-es") === cardMeaning(c, selLevel)) x.classList.add("right");
            else if (x === b) x.classList.add("wrong");
          });
          var rc = byId("dqReact");
          if (rc) rc.innerHTML = '<div class="dq-react__in ' + (good ? "ok" : "no") + '">'
            + mascot(good ? "correct" : "correcting", false, "sm")
            + '<div class="dq-react__tx"><b>' + (good ? "¡Correcto!" : "Te corrijo") + '</b>'
            + '<span>«' + esc(c.en) + '» = «' + esc(cardMeaning(c, selLevel)) + '»</span></div></div>';
          if (good) { correct++; var m = knownMap(); m[cardKey(selLevel, c.en)] = 1; saveKnown(m); }
          setTimeout(function () { qi++; step(); }, good ? 700 : 1400);
        };
      });
    }
    function finish() {
      var pct = qs.length ? Math.round(100 * correct / qs.length) : 0;
      var msg = pct >= 80 ? "¡Dominas este mundo!" : pct >= 50 ? "¡Bien! Sigue repasando." : "Repasa las salas y vuelve a intentarlo.";
      shell('<div style="text-align:center;padding:8px 4px">' + mascot(pct >= 80 ? "milestone" : "explaining", false, "md")
        + '<h1 style="font-family:\'Inria Serif\',Georgia,serif">' + correct + ' / ' + qs.length + '</h1>'
        + '<p class="muted">' + esc(msg) + '</p>'
        + '<div class="deck-actions" style="justify-content:center">'
        + '<button class="btn btn-ghost" id="qAgain" type="button">Otra vez</button>'
        + '<button class="btn btn-gold" id="qDone" type="button">Volver al recinto</button></div></div>');
      byId("qAgain").onclick = function () { denMixedReview(selLevel); };
      byId("qDone").onclick = function () { renderDen(selLevel); };
    }
    step();
  }

  /* ---- RENDIMIENTO: pausa animaciones de bloques fuera de pantalla ---- */
  var _animObs = null;
  function gateAnims() {
    if (reduceMotion()) return;
    if (!("IntersectionObserver" in window)) return;
    if (!_animObs) {
      _animObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { en.target.classList.toggle("va-paused", !en.isIntersecting); });
      }, { rootMargin: "120px 0px" });
    } else { _animObs.disconnect(); }
    each(".wmap, .world-banner, .den-tree, .den-head", function (el) { _animObs.observe(el); });
  }

  /* ===== Logros: vitrina del mapa + pantalla completa (?id=logros) =========
     El mapa enseña un adelanto (recientes + el próximo que tienes cerca) y
     la pantalla completa los ordena por categoría con su progreso. Tocar un
     medallón abre su ficha. */
  var TIER_NAME = { bronze: "Bronce", silver: "Plata", gold: "Oro", legend: "Legendario" };
  var TROPHY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4.5h10v4a5 5 0 0 1-10 0z"/><path d="M7 6.2H4.6v1.4A3.4 3.4 0 0 0 8 11M17 6.2h2.4v1.4A3.4 3.4 0 0 1 16 11"/><path d="M12 13.5v2.7M9 20h6M10.2 20l.5-3.8h2.6l.5 3.8"/></svg>';
  function achList() { try { return (P && P.achievementsState) ? P.achievementsState() : []; } catch (e) { return []; } }
  function achCats() { return (P && P.CATEGORIES) ? P.CATEGORIES : []; }
  function achHidden(a) { return a.secret && !a.unlocked; }
  function achName(a) { return achHidden(a) ? "Logro secreto" : a.name; }
  function achDate(k) {
    if (!k) return "";
    try { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }); }
    catch (e) { return k; }
  }
  /* disco del medallón (también lo usan la ficha y la celebración) */
  function achDisc(a, cls) {
    var glyph = achHidden(a) ? ACH_ICON.secret : achIcon(a.id);
    return '<span class="medal__disc ' + (cls || "") + '" aria-hidden="true">' + glyph + '</span>';
  }
  function medalHtml(a, extraCls) {
    var hid = achHidden(a);
    var label = achName(a) + ". " + (a.unlocked ? "Ganado" : (hid ? "Por descubrir" : "Por ganar")) + ". " + TIER_NAME[a.tier] + ".";
    var prog = "";
    if (!a.unlocked && !hid && a.goal > 1 && a.cur > 0) {
      prog = '<span class="medal__prog" aria-hidden="true"><i style="width:' + Math.round(100 * a.cur / a.goal) + '%"></i></span>';
      label += " " + a.cur + " de " + a.goal + ".";
    }
    return '<button type="button" class="medal t-' + a.tier + (a.unlocked ? ' on' : '') + (hid ? ' is-secret' : '') + (extraCls || '') + '" data-ach="' + esc(a.id) + '" aria-label="' + esc(label) + '">'
      + achDisc(a)
      + '<span class="medal__nm">' + esc(achName(a)) + '</span>' + prog + '</button>';
  }
  /* el más cercano por ganar (no secreto): mayor avance relativo; empate, el más fácil */
  function achNext(list) {
    var best = null, br = -1;
    list.forEach(function (a) {
      if (a.unlocked || a.secret || a.dynamic) return;
      var r = a.goal ? a.cur / a.goal : 0;
      if (r > br || (r === br && best && a.goal < best.goal)) { best = a; br = r; }
    });
    return best;
  }
  function achCounts(list) {
    var fixed = list.filter(function (a) { return !a.dynamic; });
    var earned = fixed.filter(function (a) { return a.unlocked; }).length;
    return { total: fixed.length, earned: earned, pct: fixed.length ? Math.round(100 * earned / fixed.length) : 0 };
  }

  /* Adelanto en el mapa. freshIds: recién ganados al abrir (llevan «Nuevo»). */
  function buildTrophyShelf(freshIds) {
    var list = achList();
    if (!list.length) return "";
    var fresh = {}; (freshIds || []).forEach(function (x) { fresh[x] = 1; });
    var c = achCounts(list);
    var recent = list.filter(function (a) { return a.unlocked; }).map(function (a, i) { return { a: a, i: i }; })
      .sort(function (x, y) { return (x.a.date === y.a.date) ? y.i - x.i : (x.a.date < y.a.date ? 1 : -1); })
      .slice(0, 4).map(function (o) { return o.a; });
    var recentHtml = recent.length
      ? '<div class="logros__row">' + recent.map(function (a) { return medalHtml(a, fresh[a.id] ? ' is-new' : ''); }).join("") + '</div>'
      : '<p class="logros__empty">Termina tu primera lección y Vesper te dará tu primer medallón.</p>';
    var nx = achNext(list), nextHtml = "";
    if (nx) {
      var np = Math.round(100 * nx.cur / Math.max(1, nx.goal));
      nextHtml = '<button type="button" class="logros__next t-' + nx.tier + '" data-ach="' + esc(nx.id) + '">'
        + achDisc(nx)
        + '<span class="logros__nx"><span class="logros__nxk">Próximo logro</span>'
        + '<span class="logros__nxn">' + esc(nx.name) + '</span>'
        + '<span class="logros__nxd">' + esc(nx.desc) + '</span>'
        + '<span class="logros__nxbar" aria-hidden="true"><i style="width:' + np + '%"></i></span></span>'
        + '<span class="logros__nxc">' + nx.cur + '/' + nx.goal + '</span></button>';
    }
    return '<section class="logros" aria-labelledby="logrosTtl">'
      + '<a class="logros__head" href="?id=logros">'
      + '<span class="logros__ic">' + TROPHY_SVG + '</span>'
      + '<span class="logros__h"><span class="logros__ttl" id="logrosTtl">Logros</span>'
      + '<span class="logros__bar" aria-hidden="true"><i style="width:' + c.pct + '%"></i></span></span>'
      + '<span class="logros__count" aria-label="' + c.earned + ' de ' + c.total + ' ganados">' + c.earned + '/' + c.total + '</span></a>'
      + recentHtml + nextHtml
      + '<a class="logros__all" href="?id=logros">Ver los ' + c.total + ' logros <span aria-hidden="true">&rarr;</span></a>'
      + '</section>';
  }

  /* ===== PIE DEL MAPA v4 (2026-11-30) ======================================
     Historia: tres cajas planas («se ve horrible… no tiene nada que ver con lo
     demás»), luego vitrina de tierra y pergamino («se sigue viendo mal»). En
     la arena Josue eligió «el A con injertos del C» (v3: sin cajas, objetos
     del mundo sobre el suelo) y al verlo pidió simplificar: «Tienes muchas
     cosas. La parte del examen es importante, puedes hacer que Vesper hable
     de eso como con una burbuja para venderla. Lo de las medallas déjalo en
     el árbol.» Ahora son tres piezas:
       1. el árbol (o soporte) del mundo con las medallas colgadas de hilos,
          «Tus medallas n/47» y «Ver los N logros»: todo lo de logros vive ahí;
       2. Vesper, sentado en un asiento del mundo, vende el examen con su
          globo (letra Caveat, el globo de Vesper en la app);
       3. el poste del cruce con UNA tabla de oro: examen de nivel gratis con
          profesor (la acción). Los exámenes de la app (#examGo) quedan como
          enlace de texto junto al poste.
     Los objetos de cada mundo salen de VESPER_MAPIL.camino(lv).pie. Sólo en
     Ilustrado (camOn). Si el Guardián es la parada de hoy, Vesper ya está
     sentado junto a él: aquí no hay asiento y el globo cuelga del poste
     (habla el cartel, no el aire). paintCamino lleva el sendero hasta el pie
     del poste y lo abre en dos. */
  function cvPieHtml(freshIds, lv, jefeAqui) {
    var C = VESPER_MAPIL.camino(lv), PZ = C.pie, list = achList(), arbol = "";
    if (list.length) {
      var fresh = {}; (freshIds || []).forEach(function (x) { fresh[x] = 1; });
      var c = achCounts(list);
      var ganadas = list.filter(function (a) { return a.unlocked; }).map(function (a, i) { return { a: a, i: i }; })
        .sort(function (x, y) { return (x.a.date === y.a.date) ? y.i - x.i : (x.a.date < y.a.date ? 1 : -1); })
        .map(function (o) { return o.a; });
      var vienen = list.filter(function (a) { return !a.unlocked && !a.secret && !a.dynamic; })
        .sort(function (x, y) { var rx = x.goal ? x.cur / x.goal : 0, ry = y.goal ? y.cur / y.goal : 0; return (ry - rx) || (x.goal - y.goal); });
      /* cuelgan las ganadas más nuevas y, si sobra hilo, las que vienen */
      var cuelgan = ganadas.slice(0, 4).concat(vienen).slice(0, 4);
      /* dos alturas alternas (como un candil): caben cuatro monedas de 46 px
         aun bajo una copa angosta, sin encimarse */
      var HILO = [10, 58, 14, 62], A = PZ.arbol, nuevo = 0;
      var paso = Math.min(200, Math.max(150, A[3] * A[1] / A[2] * .9)) / 3;
      var monedas = cuelgan.map(function (a, i) {
        var label = achName(a) + ". " + (a.unlocked ? "Ganado" : "Por ganar") + ". " + TIER_NAME[a.tier] + "." + (!a.unlocked && a.goal > 1 ? " " + a.cur + " de " + a.goal + "." : "");
        return '<button type="button" class="cv-moneda t-' + a.tier + (a.unlocked ? ' on' : '') + '" data-ach="' + esc(a.id) + '" aria-label="' + esc(label) + '"'
          + ' style="--dx:' + Math.round((i - 1.5) * paso) + 'px;--hilo:' + HILO[i] + 'px;--d:' + (-1.3 * i).toFixed(1) + 's">' + achDisc(a)
          + (fresh[a.id] && !nuevo++ ? '<span class="cv-pega" aria-hidden="true">Nuevo</span>' : '') + '</button>';   /* una sola pegatina: la más nueva */
      }).join("");
      arbol = '<section class="cv-arbol" aria-labelledby="cvArbT">'
        + '<div class="cv-arbol__dib" style="--ah:' + A[3] + 'px;--yf:' + A[4] + '">'
        + '<img src="' + C.dir + A[0] + '.webp" width="' + A[1] + '" height="' + A[2] + '" alt="" loading="lazy" decoding="async">' + monedas + '</div>'
        + '<h2 class="cv-arbol__t" id="cvArbT">Tus medallas <span class="cv-cuenta" aria-label="' + c.earned + ' de ' + c.total + ' ganadas">' + c.earned + '<small>/' + c.total + '</small></span></h2>'
        + '<a class="cv-arbol__ver" href="?id=logros">Ver los ' + c.total + ' logros</a></section>';
    }
    /* el globo: sólo lo que el sitio ya promete (book_placement.html, placementCard) */
    var globo = '<p class="cv-globo" id="cvGlobo">¿Quieres hablar inglés de verdad? Haz tu examen gratis y un profesor te arma un plan.</p>';
    var vesper = "";
    if (!jefeAqui) {
      var B = PZ.banca, pj = currentLook(), sit = SIT_ART[pj.pelaje] || SIT_ART.classic;
      vesper = '<div class="cv-vesper">' + globo
        + '<span class="cv-banca" aria-hidden="true" style="width:' + Math.round(B[3] * B[1] / B[2]) + 'px;height:' + B[3] + 'px">'
        + '<img src="' + C.dir + B[0] + '.webp" width="' + B[1] + '" height="' + B[2] + '" alt="" loading="lazy" decoding="async">'
        + '<span class="cv-banca__gato" style="left:' + (B[5] * 100) + '%;bottom:' + (B[4] * 100) + '%;'
        + 'background-image:url(\'assets/images/mascot/walk/' + pj.pelaje + '_sit.webp\');aspect-ratio:' + sit[0] + '/112;animation-duration:' + sit[1] + 's"></span></span>'
        + '</div>';
    }
    var cruce = '<section class="cv-cruce' + (jefeAqui ? ' con-globo' : '') + '" aria-label="Examen de nivel">' + (jefeAqui ? globo : '')
      + '<div class="cv-cruce__poste"><span class="cv-poste" id="cvPoste" aria-hidden="true"></span>'
      + '<button class="cv-tabla cv-tabla--oro" type="button" data-cta-src="leccion-hub" aria-describedby="cvGlobo"><span class="cv-tabla__cara"><b>Examen de nivel gratis</b></span></button>'
      + '<button class="cv-cruce__app" type="button" id="examGo">Exámenes de la app, A1&nbsp;a&nbsp;C2</button></div></section>';
    return '<div class="cv-pie3" id="cvPie">' + arbol + vesper + cruce + '</div>';
  }

  /* Ficha de un logro (diálogo modal ligero). */
  function openAchSheet(achId, trigger) {
    var a = null;
    achList().forEach(function (x) { if (x.id === achId) a = x; });
    if (!a) return;
    closeAchSheet();
    var hid = achHidden(a), status;
    if (a.unlocked) status = '<p class="ach-sheet__ok">' + ic('checkCircle') + ' Ganado el ' + esc(achDate(a.date)) + '</p>';
    else if (hid) status = '<p class="ach-sheet__hint">«' + esc(a.hint || "Sigue explorando Vesper…") + '»</p>';
    else if (a.goal > 1) status = '<div class="ach-sheet__prog"><span class="ach-sheet__bar"><i style="width:' + Math.round(100 * a.cur / a.goal) + '%"></i></span><b>' + a.cur + ' / ' + a.goal + '</b></div>';
    else status = '<p class="ach-sheet__todo">Aún por ganar</p>';
    var el = document.createElement("div");
    el.className = "ach-sheet"; el.id = "achSheet";
    el.innerHTML = '<div class="ach-sheet__back" data-close="1"></div>'
      + '<div class="ach-sheet__card t-' + a.tier + (a.unlocked ? ' on' : '') + '" role="dialog" aria-modal="true" aria-labelledby="achSheetT">'
      + '<button type="button" class="ach-sheet__x" data-close="1" aria-label="Cerrar">&times;</button>'
      + '<div class="medal medal--xl t-' + a.tier + (a.unlocked ? ' on' : '') + (hid ? ' is-secret' : '') + '">' + achDisc(a) + '</div>'
      + '<span class="ach-tier t-' + a.tier + '">' + TIER_NAME[a.tier] + '</span>'
      + '<h2 id="achSheetT">' + esc(achName(a)) + '</h2>'
      + '<p class="ach-sheet__desc">' + esc(hid ? "Este logro se revela cuando lo consigues." : a.desc) + '</p>'
      + status + '</div>';
    document.body.appendChild(el);
    el._trigger = trigger || null;
    el.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeAchSheet(); });
    el._key = function (e) { if (e.key === "Escape") closeAchSheet(); };
    document.addEventListener("keydown", el._key);
    var x = el.querySelector(".ach-sheet__x"); if (x) x.focus();
    requestAnimationFrame(function () { el.classList.add("open"); });
  }
  function closeAchSheet() {
    var el = byId("achSheet"); if (!el) return;
    document.removeEventListener("keydown", el._key);
    var t = el._trigger;
    el.parentNode.removeChild(el);
    if (t && t.focus) try { t.focus(); } catch (e) {}
  }
  function bindAchMedals(root) {
    (root || document).querySelectorAll("[data-ach]").forEach(function (b) {
      b.addEventListener("click", function () { openAchSheet(b.getAttribute("data-ach"), b); });
    });
  }
  /* ¿lleva Vesper un aspecto propio (y desbloqueado)? → logro «Gato elegante» */
  function achStyled() {
    try {
      if (!window.VESPER_THEME || !VESPER_THEME.get) return false;
      var st = VESPER_THEME.get();
      return (st.skin && st.skin !== "gold" && unlockedCos("skin", st.skin))
        || (st.accessory && st.accessory !== "none" && unlockedCos("acc", st.accessory))
        || (st.pelaje && st.pelaje !== "classic" && unlockedCos("pelaje", st.pelaje));
    } catch (e) { return false; }
  }
  function achCheck() { try { return (P && P.check) ? P.check({ styled: achStyled() }) : []; } catch (e) { return []; } }
  /* celebración de logros recién ganados (racha, Forja) */
  function achPopHtml(ids) {
    if (!ids || !ids.length) return "";
    var byId2 = {};
    achList().forEach(function (a) { byId2[a.id] = a; });
    return '<div class="ach-pop">' + ids.map(function (id) {
      var a = byId2[id] || { id: id, tier: "gold", name: id };
      return '<div class="ach-badge t-' + a.tier + '"><span class="medal on t-' + a.tier + '">' + achDisc(a) + '</span>'
        + '<span class="ab-tx"><b>Logro ' + (TIER_NAME[a.tier] || "").toLowerCase() + ' desbloqueado</b><span>' + esc(a.name) + '</span></span></div>';
    }).join("") + '<a class="cos-cta" href="leccion.html?id=logros">Ver mis logros &rarr;</a></div>';
  }
  /* Ceremonia de logro: pantalla completa, una medalla a la vez (máximo 3;
     si hay más, la última ofrece verlos todos — un alumno que vuelve puede
     traer diez retroactivos de golpe y no queremos diez ceremonias). */
  var MEDAL_KICKER = { bronze: "Medalla de bronce", silver: "Medalla de plata", gold: "Medalla de oro", legend: "Medalla legendaria" };
  var REVEAL_SPARKS = [[8, 14, 16, 0], [86, 10, 12, .5], [94, 52, 10, 1.1], [4, 60, 11, 1.6], [70, 88, 14, .8], [22, 92, 9, 1.9], [50, -4, 10, 1.3]];
  function achReveal(ids) {
    if (!ids || !ids.length || byId("achReveal")) return;
    var byId2 = {};
    achList().forEach(function (a) { byId2[a.id] = a; });
    var queue = ids.slice(0, 3), extra = ids.length - queue.length, i = 0;
    var el = document.createElement("div");
    el.id = "achReveal";
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "achRevealT");
    var prevFocus = document.activeElement;
    function close() {
      document.removeEventListener("keydown", onKey);
      el.classList.remove("open");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 280);
      if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) {}
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    function paint() {
      var a = byId2[queue[i]] || { id: queue[i], tier: "gold", name: queue[i], desc: "" };
      var last = i === queue.length - 1;
      el.className = "ach-reveal open t-" + a.tier;
      el.innerHTML = '<div class="ach-reveal__stage">'
        + (queue.length > 1 ? '<span class="ach-reveal__n">' + (i + 1) + ' de ' + queue.length + '</span>' : '')
        + '<div class="ach-reveal__coin"><span class="ach-reveal__rays" aria-hidden="true"></span><span class="ach-reveal__halo" aria-hidden="true"></span>'
        + '<div class="medal on t-' + a.tier + '">' + achDisc(a) + '</div>'
        + REVEAL_SPARKS.map(function (s) { return '<i class="ach-reveal__sp" aria-hidden="true" style="--x:' + s[0] + '%;--y:' + s[1] + '%;--s:' + s[2] + 'px;--d:' + s[3] + 's"></i>'; }).join("")
        + '</div>'
        + '<p class="ach-reveal__k">' + esc(MEDAL_KICKER[a.tier] || "Logro") + '</p>'
        + '<h2 class="ach-reveal__nm" id="achRevealT">' + esc(a.name) + '</h2>'
        + '<p class="ach-reveal__desc">' + esc(a.desc || "") + '</p>'
        + '<div class="ach-reveal__acts">'
        + '<button type="button" class="btn btn-gold" data-rv="next">' + (last ? "¡Genial!" : "Siguiente medalla") + '</button>'
        + (last ? '<a class="ach-reveal__more" href="leccion.html?id=logros">' + (extra > 0 ? "Ver " + extra + " logro" + (extra === 1 ? "" : "s") + " más" : "Ver mis logros") + ' &rarr;</a>' : '')
        + '</div></div>';
      var b = el.querySelector('[data-rv="next"]');
      b.onclick = function () { if (last) close(); else { i++; paint(); sfx("achievement"); } };
      try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); }
      announce((MEDAL_KICKER[a.tier] || "Logro") + ": " + a.name);
    }
    document.body.appendChild(el);
    document.addEventListener("keydown", onKey);
    el.className = "ach-reveal t-gold";
    void el.offsetWidth;                            /* fija opacity:0 para que el fundido corra */
    requestAnimationFrame(function () { paint(); });
  }

  /* Pantalla completa de logros. */
  function renderAchievements() {
    clearLessonTheme();
    var fresh = achCheck();
    var list = achList(), c = achCounts(list);
    var tiers = { bronze: 0, silver: 0, gold: 0, legend: 0 };
    list.forEach(function (a) { if (a.unlocked && !a.dynamic && tiers[a.tier] != null) tiers[a.tier]++; });
    var R = 34, CIRC = 2 * Math.PI * R;
    var ring = '<svg class="ach-ring" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="' + R + '" class="ach-ring__bg"/>'
      + '<circle cx="40" cy="40" r="' + R + '" class="ach-ring__fg" stroke-dasharray="' + CIRC.toFixed(1) + '" stroke-dashoffset="' + (CIRC * (1 - c.pct / 100)).toFixed(1) + '"/></svg>';
    var tierChips = ["legend", "gold", "silver", "bronze"].map(function (t) {
      return '<span class="ach-tc t-' + t + '"><i aria-hidden="true"></i>' + tiers[t] + ' <span>' + TIER_NAME[t] + '</span></span>';
    }).join("");
    var freshMap = {}; fresh.forEach(function (x) { freshMap[x] = 1; });
    var sections = achCats().map(function (cat) {
      var items = list.filter(function (a) { return a.cat === cat.id; });
      if (!items.length) return "";
      var got = items.filter(function (a) { return a.unlocked && !a.dynamic; }).length;
      var tot = items.filter(function (a) { return !a.dynamic; }).length;
      return '<section class="ach-cat" data-cat="' + cat.id + '">'
        + '<h2 class="ach-cat__h">' + esc(cat.name) + '<span>' + got + '/' + tot + '</span></h2>'
        + '<div class="ach-grid">' + items.map(function (a) { return medalHtml(a, freshMap[a.id] ? ' is-new' : ''); }).join("") + '</div></section>';
    }).join("");
    var nx = achNext(list);
    show('<div class="wrap ach-page">'
      + '<div class="topbar"><a class="back" href="leccion.html" aria-label="Volver al mapa">&#8592;</a><h1 class="ach-title">Logros</h1></div>'
      + '<section class="ach-hero">'
      +   '<div class="ach-hero__ring">' + ring + '<span class="ach-hero__pct"><b>' + c.earned + '</b><span>de ' + c.total + '</span></span></div>'
      +   '<div class="ach-hero__tx"><p class="ach-hero__k">Tu vitrina</p>'
      +   '<p class="ach-hero__msg">' + (c.earned === 0 ? "Vesper guarda aquí cada medallón que ganes." : (c.earned === c.total ? "¡Los tienes todos! Eres leyenda de Vesper." : (nx ? "Te falta poco para «" + esc(nx.name) + "»." : "Sigue así."))) + '</p>'
      +   '<div class="ach-tiers">' + tierChips + '</div></div>'
      + '</section>'
      + '<div class="filter-row ach-filter" role="group" aria-label="Filtrar logros">'
      +   '<button class="fchip on" type="button" aria-pressed="true" data-af="all">Todos</button>'
      +   '<button class="fchip" type="button" aria-pressed="false" data-af="on">Ganados</button>'
      +   '<button class="fchip" type="button" aria-pressed="false" data-af="off">Por ganar</button></div>'
      + '<div id="achList">' + sections + '</div>'
      + '<a class="btn btn-gold ach-back" href="leccion.html">Seguir aprendiendo</a>'
      + '</div>');
    bindAchMedals(byId("app"));
    each("[data-af]", function (b) {
      b.onclick = function () {
        var f = b.getAttribute("data-af");
        each("[data-af]", function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
        each("#achList .medal", function (m) {
          var got = m.classList.contains("on");
          m.hidden = (f === "on" && !got) || (f === "off" && got);
        });
        each("#achList .ach-cat", function (sec) { sec.hidden = !sec.querySelector(".medal:not([hidden])"); });
      };
    });
    if (fresh.length) { sfx("achievement"); announce(fresh.length === 1 ? "Nuevo logro desbloqueado" : fresh.length + " logros nuevos desbloqueados"); }
    track("achievements_view", { earned: c.earned, total: c.total });
  }

  /* Selector de exámenes de nivel (A1–C2). Se abre desde el hub (?id=exams). */
  function renderExamPicker() {
    clearLessonTheme();
    var levels = (PATH && PATH.LEVELS) ? PATH.LEVELS : ["A1", "A2", "B1", "B2", "C1", "C2"];
    var avail = window.VESPER_LEVEL_EXAMS || {};
    var cards = levels.map(function (lv) {
      var bank = avail[lv];
      var n = (bank && bank.exercises) ? bank.exercises.length : 0;
      if (!n) return "";
      var pass = (bank && bank.pass) ? bank.pass : 70;
      return '<button class="card lcard" data-exam="' + esc(lv) + '">'
        + '<div class="lcard-top"><span class="pill">' + esc(lv) + '</span><span class="track">Examen de nivel</span></div>'
        + '<h2>Examen ' + esc(lv) + '</h2>'
        + '<div class="muted">' + n + ' ejercicios &middot; aprobar con ' + pass + '%</div></button>';
    }).join("");
    show('<div class="wrap">'
      + '<div class="hero">' + mascot("welcome", "Elige el examen de nivel que quieres presentar.") + '</div>'
      + '<h1>Examen de nivel</h1>'
      + '<p class="muted" style="margin:-6px 0 14px">Evaluación completa por nivel: gramática, vocabulario, uso del inglés, lectura y listening. Tu resultado queda registrado para tu profesor.</p>'
      + '<div class="grid">' + cards + '</div>'
      + '<div style="margin-top:18px"><a class="btn btn-ghost" href="leccion.html">&larr; Volver a lecciones</a></div>'
      + '</div>');
    each("[data-exam]", function (b) { b.onclick = function () { location.search = "?id=exam:" + encodeURIComponent(b.getAttribute("data-exam")); }; });
  }

  /* ---- ¿qué sigue? ------------------------------------------------
     Antes el hub abría con un saludo, tres ceros, un anuncio y seis
     mundos de los que cinco decían "Bloqueado"; la única lección que
     se podía tocar quedaba a 1.068px de scroll, fuera de pantalla.
     nextUp() resuelve la siguiente acción real y nextStepCard() la
     pone arriba del todo, que es la respuesta a "¿y ahora qué hago?". */
  function nextUp(built, selLevel) {
    var g = built.levels[selLevel];
    if (!g || !g.total) return null;
    var found = null;
    PATH.SKILL_ORDER.forEach(function (sk) {
      var ids = g.bySkill[sk]; if (!ids || found) return;
      ids.forEach(function (id) {
        if (found) return;
        if (!built.completed[id] && PATH.status(id, built) === "open") found = { id: id, skill: sk };   /* las reescritas (rev) ya completadas no cuentan como "siguiente" */
      });
    });
    if (found) {
      var l = L[found.id] || {};
      return {
        id: found.id,
        title: l.title || found.id,
        n: l.exercises ? l.exercises.length : 0,
        xp: l.xpReward || 0,
        tipo: tipoOf(l),
        skill: (PATH.SKILLS[found.skill] || {}).label || "",
        isBoss: false,
        fresh: !Object.keys(built.completed || {}).length
      };
    }
    /* mundo terminado: lo que sigue es el Guardián */
    var bm = bossMeta(selLevel);
    return { id: "boss:" + selLevel, title: bm.name, n: 0, xp: 0, tipo: "practica", skill: "", isBoss: true, pass: bm.pass, fresh: false };
  }

  function nextStepCard(built, selLevel) {
    var nx = nextUp(built, selLevel);
    if (!nx) return "";
    var t = WORLD_THEME[selLevel] || {};
    var verb = nx.isBoss ? "Enfrentar al Guardián" : (nx.fresh ? "Empezar" : "Continuar");
    var eyebrow = nx.fresh ? "Tu primera lección" : (nx.isBoss ? "Prueba final del mundo" : "Continúa donde te quedaste");
    var meta = nx.isBoss
      ? 'Necesitas ' + nx.pass + '% para vencerlo'
      : (nx.n + ' ejercicio' + (nx.n === 1 ? "" : "s") + ' &middot; unos ' + Math.max(2, Math.round(nx.n * 0.7)) + ' min &middot; +' + nx.xp + ' XP');
    return '<section class="nextstep' + (minOn() ? ' has-plate' : '') + '" style="' + worldVars(t) + '" aria-labelledby="nextstep-t">'
      + (minOn() ? plate(nx.isBoss ? "heritage" : markFor(nx.id), "nextstep__pl") : "")
      + '<span class="nextstep__ey">' + esc(eyebrow) + '</span>'
      + '<h2 class="nextstep__t" id="nextstep-t">' + esc(nx.title) + '</h2>'
      + '<p class="nextstep__meta">' + (nx.skill ? '<span class="nextstep__sk">' + esc(nx.skill) + '</span>' : "") + meta + '</p>'
      + '<button class="nextstep__go" type="button" data-go="' + esc(nx.id) + '">' + verb
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13"/><path d="m12 5 7 7-7 7"/></svg></button>'
      + '</section>';
  }

  /* ===== CAMINO VIVO (2026-11-30) ===========================================
     La pantalla Learn del estilo Ilustrado (el de casi todos), según la demo
     que aprobó el dueño (_propuestas/arena-2026-11-30-hub-learn/opcion-c2:
     «Sí, súbelo a la página real»). El mundo ES la pantalla: el dibujo del
     mundo a sangre se funde con su suelo, el sendero de tierra une paradas
     temáticas y la parada de hoy es la luz encendida del mundo, con Vesper
     sentado esperando al lado. Tocar la luz = continuar.
     Se fueron la tarjeta de saludo, «Continúa donde te quedaste», la fila de
     fichas A1–C2, el banner enmarcado, el dock flotante y las burbujas: su
     contenido vive en dos hojas (los mundos, bajo el título; «···», lo demás).
     Grabado, Pixel y Minimalista siguen con el hub de antes (renderIndex). */
  /* camino(): si el SW sirve un vesper_map_illus.js viejo sin camino(), cae al hub de antes en vez de quedarse en «Preparando tu mapa…» */
  function camOn() { return ilOn() && !minOn() && typeof VESPER_MAPIL.camino === "function"; }
  var CV_ICN = {
    rep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4.5V9h4.5M12 8v4.5l3 1.8"/></svg>',
    mas: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    chk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    star4: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/></svg>',
    pen: '<svg viewBox="0 0 150 10" fill="none" aria-hidden="true"><path d="M2 6.5C22 2.5 41 8.8 62 5.4S104 2.2 122 5.6c9 1.7 17 1.2 26-1.4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    crest: '<svg viewBox="0 0 28 30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M14 2.4l9.6 3.7v7.7c0 6.6-4.8 10.6-9.6 13.4-4.8-2.8-9.6-6.8-9.6-13.4V6.1z"/><path d="m10.2 14.4 3 3 5.6-5.8"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    vocab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5.5h9a3 3 0 0 1 3 3v10H8a3 3 0 0 1-3-3z"/><path d="M9 9.5h4M9 13h4"/></svg>',
    brush: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m15 9-1.8 4.2L9 15l1.8-4.2z"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 12h3M11 12h9M4 17h12"/><circle cx="16" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="18" cy="17" r="2"/></svg>'
  };
  /* el orden del sendero: el mismo de worldMap() (destrezas en SKILL_ORDER y
     el mini-reto al cerrar una destreza entera) */
  function cvSeq(selLevel, built) {
    var g = built.levels[selLevel], seq = [];
    PATH.SKILL_ORDER.forEach(function (sk) {
      var ids = g.bySkill[sk]; if (!ids || !ids.length) return;
      var doneN = 0;
      ids.forEach(function (id) { if (built.completed[id]) doneN++; seq.push({ kind: "lesson", id: id, sk: sk }); });
      if (ids.length >= 2 && doneN === ids.length) seq.push({ kind: "mini", id: "review:" + selLevel + ":" + sk, sk: sk });
    });
    return seq;
  }
  /* x de cada parada (en % del sendero), contada desde la de hoy, que siempre
     va a la izquierda con su rótulo grande a la derecha */
  var CV_XR = [66, 60, 68, 62], CV_XL = [31, 34, 29, 33];
  function cvX(r) { return r === 0 ? 27 : ((Math.abs(r) % 2) ? CV_XR[Math.abs(r) % 4] : CV_XL[Math.abs(r) % 4]); }
  function cvImg(p, dir, extra) {
    var h = p[3], w = Math.round(h * p[1] / p[2]);
    return '<img src="' + dir + p[0] + '.webp" width="' + w + '" height="' + h + '" alt="" decoding="async"' + (extra || "") + '>';
  }
  function caminoHtml(selLevel, built, st, srsDue) {
    var g = built.levels[selLevel], t = WORLD_THEME[selLevel] || {};
    var C = VESPER_MAPIL.camino(selLevel), D = C.dir;
    var pr = PATH.levelProgress(selLevel, built);
    var bm = bossMeta(selLevel);
    var passed = !!(P && P.bossPassed && P.bossPassed(selLevel));
    var pj = currentLook(), sit = SIT_ART[pj.pelaje] || SIT_ART.classic;
    var anyDone = Object.keys(built.completed || {}).length > 0;

    /* ---- encabezado: datos sueltos, sin tarjeta ---- */
    var shLeft = (st.shieldsLeft != null) ? st.shieldsLeft : (st.shields || 0);
    var rTitle = "Racha: " + (st.streak || 0) + " día" + ((st.streak || 0) === 1 ? "" : "s") + " seguidos" + (shLeft ? " · " + shLeft + " escudo" + (shLeft === 1 ? "" : "s") : "");
    var hud = '<span class="cv-dato cv-dato--racha' + ((st.streak || 0) > 0 ? ' is-on' : '') + '" title="' + esc(rTitle) + '" aria-label="' + esc(rTitle) + '">' + HUB_ICN.flame
      + '<span aria-hidden="true">' + (st.streak || 0) + ' <small>racha</small></span></span>'
      + '<span class="cv-dato cv-dato--xp" title="Experiencia" aria-label="' + (st.xp || 0) + ' XP">' + HUB_ICN.star
      + '<span aria-hidden="true">' + (st.xp || 0) + ' <small>XP</small></span></span>';
    hud += croqLink(true);
    if ((st.xp || 0) > 0) hud += '<span id="leagueTile" data-cv="1" hidden></span>';
    if (shLeft) hud += '<span class="cv-dato cv-dato--escudo" title="Escudos de racha" aria-hidden="true">' + HUB_ICN.shield + shLeft + '</span>';
    hud += '<button class="cv-dato cv-rep" type="button" id="cvRep" aria-label="Repaso de errores: ' + (srsDue > 0 ? srsDue + ' pendientes' : 'nada pendiente') + '" title="Repaso">'
      + CV_ICN.rep + (srsDue > 0 ? '<span class="cv-aviso" aria-hidden="true">' + (srsDue > 99 ? "99+" : srsDue) + '</span>' : '') + '</button>'
      + '<button class="cv-mas" type="button" data-cv-sheet="cvHojaMas" aria-haspopup="dialog" aria-label="Más: buscar, vocabulario, la Forja, ajustes">' + CV_ICN.mas + '</button>';
    var nm = "";
    try { var pf = A && A.getProfile ? A.getProfile() : null; nm = (pf && pf.name) ? String(pf.name).trim() : ""; } catch (e) {}
    var sh = WORLD_SHORT[selLevel] || t.worldName || selLevel;
    var pct = Math.max(3, pr.pct);
    var header = '<header class="cv-mundo">'
      + '<div class="cv-mundo__fondo" aria-hidden="true"><img class="cv-mundo__art" id="cvArte" src="' + C.banner + '"' + (BANNER_800[selLevel] ? ' srcset="' + BANNER_800[selLevel] + ' 800w, ' + C.banner + ' 1376w" sizes="100vw"' : '') + ' width="1376" height="590" alt="" decoding="async" fetchpriority="high"></div>'
      + '<div class="cv-mundo__in">'
      + '<div class="cv-hud">' + hud + '</div>'
      + '<div class="cv-hola"><p class="cv-saludo">' + esc(nm ? "¡Hola, " + nm + "!" : "¡Hola!") + CV_ICN.pen + '</p>'
      + '<span class="hub-sync cv-sync" id="syncSlot"></span></div>'
      + '<div class="cv-mundo__id">'
      + '<span class="cv-mundo__ey">' + selLevel + ' &middot; ' + esc(WORLD_TAG[selLevel] || "") + '</span>'
      + '<h1 class="cv-mundo__h' + (sh.length > 10 ? ' is-largo' : '') + '"><button class="cv-mundo__t" type="button" data-cv-sheet="cvHojaMundos" aria-haspopup="dialog" aria-label="' + esc(t.worldName || sh) + '. Cambiar de mundo">'
      + '<span>' + esc(sh) + '</span>' + CV_ICN.chev + '</button></h1>'
      + '<div class="cv-avance" style="--pct:' + pct + '%"><span class="cv-avance__hilo" aria-hidden="true"><i></i>' + CV_ICN.star4 + '</span>'
      + '<span><b>' + pr.done + ' / ' + pr.total + '</b> <small>lecciones</small></span></div>'
      + '</div></div></header>';

    if (!g || !g.total) {
      return { html: '<section class="cv" data-world="' + selLevel + '">' + cvSuelo(C) + header
        + '<p class="cv-vacio">Próximamente más lecciones en este mundo.</p></section>', aqui: null };
    }

    /* ---- qué paradas se ven ---- */
    var seq = cvSeq(selLevel, built), cur = -1, i;
    for (i = 0; i < seq.length; i++) {
      var s0 = seq[i];
      if (s0.kind === "lesson" && !built.completed[s0.id] && PATH.status(s0.id, built) === "open") { cur = i; break; }
    }
    var before = cur < 0 ? seq : seq.slice(0, cur), after = cur < 0 ? [] : seq.slice(cur + 1);
    var hidBefore = 0, hidAfter = 0, AHEAD = 3;
    if (!_mapExpanded) {
      hidBefore = Math.max(0, before.length - 1); before = before.slice(hidBefore);
      hidAfter = Math.max(0, after.length - AHEAD); after = after.slice(0, AHEAD);
    }
    var hito = C.hito, hh = hito[3], hw = Math.round(hh * hito[1] / hito[2]), hbw = Math.max(56, hw);
    var decN = 0;
    function deco(r, izq) {
      var p = C.dec[decN % C.dec.length], wide = (decN % 4) >= 2; decN++;
      return '<img class="cv-dec' + (wide ? ' cv-dec--ancho' : '') + (r % 3 === 2 ? ' gira' : '') + '" src="' + D + p[0] + '.webp" width="' + Math.round(p[3] * p[1] / p[2]) + '" height="' + p[3] + '" alt="" loading="lazy" decoding="async">';
    }
    function stopHtml(s, r, link, sigue) {
      var x = cvX(r), izq = x > 50, lv = '--x:' + x + ';';
      var txt, cls = "cv-paso" + (sigue ? " cv-paso--sigue" : ""), btn;
      if (s.kind === "mini") {
        var stt0 = P ? P.getState() : {}, mastered = !!((stt0.achievements || {})["master:" + selLevel + ":" + s.sk]);
        var meta0 = PATH.SKILLS[s.sk] || {}, rsc = PATH.getScore(s.id);
        cls += " cv-paso--mini" + (mastered ? " cv-paso--hecho" : "");
        btn = '<button class="cv-losa" type="button" data-p data-go="' + esc(s.id) + '" aria-label="' + esc("Mini-reto de " + (meta0.label || "") + (mastered ? ", superado" + (rsc != null ? ", mejor " + rsc + " por ciento" : "") : ", disponible")) + '">' + CV_ICN.crest
          + (mastered ? '<span class="cv-sello cv-sello--ok" aria-hidden="true">' + CV_ICN.chk + '</span>' : '') + '</button>';
        txt = '<span class="cv-paso__t">Mini-reto: ' + esc(meta0.label || "") + '</span><span class="cv-paso__m">' + (rsc != null ? 'Tu mejor: ' + rsc + '&nbsp;%' : 'Repaso de la destreza') + '</span>' + link;
        lv += '--lado:45px;';
      } else {
        var l = L[s.id] || {}, stt = PATH.status(s.id, built);
        var sc = PATH.getScore(s.id);
        lv += '--hw:' + hbw + 'px;--hh:' + Math.max(48, hh) + 'px;--lado:' + Math.round(hbw / 2 + 14) + 'px;';
        if (stt === "completed") {
          cls += " cv-paso--hecho";
          btn = '<button class="cv-hito" type="button" data-p data-go="' + esc(s.id) + '" aria-label="' + esc((l.title || s.id) + ", completada" + (sc != null ? ", " + sc + " por ciento" : "") + ". Repetir") + '">'
            + cvImg(hito, D) + '<span class="cv-sello cv-sello--ok" aria-hidden="true">' + CV_ICN.chk + '</span></button>';
          txt = '<span class="cv-paso__t">' + esc(l.title || s.id) + '</span>' + link;
        } else if (stt === "open") {
          /* abierta: la primera de otra destreza, o una ya hecha cuyo contenido se renovó (rev) */
          var renov = !!built.completed[s.id];
          cls += " cv-paso--abierto";
          btn = '<button class="cv-hito" type="button" data-p data-go="' + esc(s.id) + '" aria-label="' + esc((l.title || s.id) + (renov ? ", renovada: repítela" : ", abierta")) + '">' + cvImg(hito, D) + '</button>';
          txt = '<span class="cv-paso__t">' + esc(l.title || s.id) + '</span>' + link;
        } else {
          cls += " cv-paso--cerrado";
          btn = '<button class="cv-hito" type="button" data-p data-locked="1" aria-disabled="true" aria-label="' + esc((l.title || s.id) + ". Se abre al terminar la anterior") + '">'
            + cvImg(hito, D) + '<span class="cv-sello cv-sello--no" aria-hidden="true">' + CV_ICN.lock + '</span></button>';
          txt = '<span class="cv-paso__t">' + esc(l.title || s.id) + '</span>' + link;
        }
      }
      return '<li class="' + cls + (izq ? ' cv-paso--izq' : '') + '" style="' + lv + '">' + btn
        + '<div class="cv-paso__tx">' + (sigue ? '<span class="cv-sigue">Sigue</span>' : '') + txt + '</div>' + (s.kind === "lesson" ? deco(r, izq) : '') + '</li>';
    }
    function catHtml() {
      return '<span class="cv-gato" aria-hidden="true" style="background-image:url(\'assets/images/mascot/walk/' + pj.pelaje + '_sit.webp\');aspect-ratio:' + sit[0] + '/112;animation-duration:' + sit[1] + 's"></span>';
    }
    var cartel = '<span class="cv-cartel" aria-hidden="true"><b>Estás aquí</b><span></span></span>';
    var items = "", aquiId = null;
    before.forEach(function (s, k) {
      var r = k - before.length;
      var link = (k === 0 && hidBefore > 0) ? '<span class="cv-paso__m"><button class="cv-ver" type="button" data-cv-expand="antes">Ver las ' + hidBefore + ' anteriores</button></span>' : '';
      items += stopHtml(s, r, link);
    });
    if (cur >= 0) {
      var sc0 = seq[cur], l0 = L[sc0.id] || {};
      var lz = C.luz, lh = lz[3], lw = Math.round(lh * lz[1] / lz[2]), lbw = Math.max(72, lw);
      aquiId = sc0.id;
      items += '<li class="cv-paso cv-paso--aqui" style="--x:27;--iw:' + lw + 'px;--lado:' + Math.round(Math.max(lw, 48) / 2 + 14) + 'px">'
        + catHtml()
        + '<button class="cv-luz" type="button" id="cvLuz" data-p data-aqui data-go="' + esc(sc0.id) + '" aria-label="' + esc((anyDone ? "Continuar: " : "Empezar: ") + (l0.title || sc0.id)) + '"'
        + ' style="--bw:' + lbw + 'px;--bh:' + lh + 'px;--hx:' + Math.round((lbw - lw) / 2 + lz[4] * lw) + 'px;--hy:' + Math.round(lz[5] * lh) + 'px"><i></i>' + cvImg(lz, D) + cartel + '</button>'
        + '<div class="cv-paso__tx"><button class="cv-paso__go" type="button" data-go="' + esc(sc0.id) + '" tabindex="-1" aria-hidden="true">'
        + '<span class="cv-paso__t">' + esc(l0.title || sc0.id) + '</span></button></div></li>';
    }
    /* MAPA CLARO: la parada que viene después de la de hoy lleva «Sigue», y
       las casitas de Vocabulario y la Forja van DESPUÉS de ella: entre las dos
       empujaban «Sigue» debajo del dock en el celular (corrección 2026-11-30).
       «Estás aquí» y «Sigue» tienen que verse juntos al abrir. */
    after.forEach(function (s, k) {
      items += stopHtml(s, k + 1, '', k === 0);
      if (k === 0) items += casitasHtml(selLevel, C, true);
    });
    if (cur >= 0 && !after.length) items += casitasHtml(selLevel, C, true);
    if (hidAfter > 0) {
      items += '<li class="cv-paso cv-paso--resto" style="--x:44;--lado:24px"><button class="cv-losa cv-losa--mini" type="button" data-p data-cv-expand="despues" aria-label="Ver las ' + hidAfter + ' lecciones que siguen"></button>'
        + '<div class="cv-paso__tx"><button class="cv-ver" type="button" data-cv-expand="despues" tabindex="-1" aria-hidden="true">' + hidAfter + ' lecci' + (hidAfter === 1 ? 'ón' : 'ones') + ' más</button></div></li>';
    }
    /* el Guardián: siempre se puede enfrentar (PATH.bossUnlocked); vencerlo abre el mundo siguiente */
    var bAqui = cur < 0, bid = "boss:" + selLevel;
    var bAria = bm.name + (passed ? ", guardián vencido. Repetir el examen." : ", examen del mundo disponible. Véncelo para abrir el siguiente nivel (no hace falta terminar las lecciones).");
    items += '<li class="cv-paso cv-paso--jefe' + (bAqui ? ' is-aqui' : '') + (passed ? ' is-vencido' : '') + '" style="--x:50">'
      + '<span class="cv-jefe__ancla">' + (bAqui ? catHtml() : '')
      + '<button class="cv-jefe" type="button" data-p' + (bAqui ? ' data-aqui id="cvLuz"' : '') + ' data-go="' + bid + '" aria-label="' + esc(bAria) + '">'
      + (bAqui ? '<i></i>' : '')
      + '<img src="' + (BOSS_PORTRAIT[selLevel] || BOSS_AVATAR) + '" width="512" height="512" alt="" loading="lazy" decoding="async">'
      + (passed ? '<span class="cv-sello cv-sello--ok" aria-hidden="true">' + CV_ICN.chk + '</span>' : '') + (bAqui ? cartel : '') + '</button></span>'
      + '<span class="cv-paso__t">' + esc(bm.name) + '</span></li>';
    if (bAqui) aquiId = bid;
    /* mundo terminado: el Guardián es la parada de hoy; las casitas van después, sin alargar el sendero */
    if (cur < 0) items += casitasHtml(selLevel, C, false);

    var svg = '<svg class="cv-rastro" id="cvRastro" aria-hidden="true" focusable="false"><defs>'
      + '<filter id="cvDifuso" filterUnits="userSpaceOnUse" x="-300" y="-500" width="2400" height="3600"><feGaussianBlur stdDeviation="5"/></filter>'
      + '<filter id="cvTierra" filterUnits="userSpaceOnUse" x="-300" y="-500" width="2400" height="3600">'
      + '<feTurbulence type="fractalNoise" baseFrequency=".024" numOctaves="2" seed="7" result="n"/>'
      + '<feDisplacementMap in="SourceGraphic" in2="n" scale="13" xChannelSelector="R" yChannelSelector="G" result="d0"/>'
      + '<feGaussianBlur in="d0" stdDeviation=".9" result="d"/>'
      + '<feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="3" result="g"/>'
      + '<feColorMatrix in="g" type="matrix" values="0 0 0 0 .08  0 0 0 0 .07  0 0 0 0 .16  1.7 0 0 0 -.62" result="gm"/>'
      + '<feComposite in="gm" in2="d" operator="in" result="gs"/>'
      + '<feMerge><feMergeNode in="d"/><feMergeNode in="gs"/></feMerge></filter></defs>'
      + '<path class="cv-rastro__sombra" filter="url(#cvDifuso)"/>'
      + '<g class="cv-rastro__g" filter="url(#cvTierra)"><path class="cv-rastro__tierra"/><path class="cv-rastro__claro"/></g>'
      + '<g class="cv-rastro__piedras"></g><path class="cv-rastro__falta" filter="url(#cvDifuso)"/><g class="cv-rastro__huellas"></g></svg>';

    var html = '<section class="cv" data-world="' + selLevel + '" style="--il-road:' + C.road[0] + ';--il-road-hi:' + C.road[1] + '">'
      + cvSuelo(C) + '<div class="cv__sueltos" id="cvSueltos" aria-hidden="true"></div>'
      + header + '%%BUSCAR%%'
      + '<div class="cv-camino" id="levelView"><ol class="cv-lista" id="cvLista" aria-label="Tu camino en ' + esc(t.worldName || sh) + '">' + svg + items + '</ol></div>'
      + '</section>';
    return { html: html, aqui: aquiId };
  }
  /* ---- MAPA CLARO (2026-11-30): las casitas del Vocabulario y la Forja ----
     Dos edificios del mundo a los lados del sendero, justo después de «Sigue».
     Abren el mismo cajón que abría la burbuja (data-cv-drawer → openDrawer).
     La Forja lleva su número de pendientes. Sin data-p: el sendero no pasa por
     ellas, sólo entre ellas. */
  function casitasHtml(selLevel, C, enSendero) {
    var cs = C.casas; if (!cs) return "";
    var d = densData()[selLevel], hasDen = !!(d && d.branches && d.branches.length);
    var FJ = window.VESPER_FORJA, due = FJ ? FJ.dueCount() : 0;
    function casa(kind, p, sena, nombre, sub, aria, aviso) {
      var h = p[3], w = Math.round(h * p[1] / p[2]);
      return '<button class="cv-casa cv-casa--' + kind + '" type="button" data-cv-drawer="' + kind + '" aria-label="' + esc(aria) + '">'
        + '<span class="cv-casa__dib"><img src="' + C.dir + p[0] + '.webp" width="' + w + '" height="' + h + '" alt="" loading="lazy" decoding="async"' + (p[4] ? ' class="gira"' : '') + '>'
        + '<span class="cv-casa__sena" aria-hidden="true"><img src="' + sena + '" width="40" height="40" alt="" loading="lazy" decoding="async"></span>'
        + (aviso ? '<span class="cv-aviso cv-casa__aviso" aria-hidden="true">' + aviso + '</span>' : '') + '</span>'
        + '<span class="cv-casa__t">' + nombre + '</span></button>';
    }
    /* un paso invisible al centro: el sendero pasa ENTRE las dos casas
       (después del Guardián no hay sendero que alargar) */
    var h = enSendero ? '<li class="cv-pueblo"><span class="cv-pueblo__paso" data-p aria-hidden="true"></span>' : '<li class="cv-pueblo cv-pueblo--fin">';
    if (hasDen) h += casa("vocab", cs.vocab, (DEN_EMBLEM_SM[selLevel] || "assets/images/vocab/den_" + selLevel.toLowerCase() + ".webp"), "Vocabulario", esc(d.name || "Tarjetas por temas"), "Vocabulario: " + (d.name || "tarjetas por temas"), "");
    h += casa("forja", cs.forja, TAB_ART.forjaSm, "La Forja", due ? due + " por repasar" : "Práctica sin final",
      "La Forja: práctica sin final" + (due ? ", " + due + " pendientes" : ""), due ? (due > 99 ? "99+" : String(due)) : "");
    return h + '</li>';
  }
  /* la Forja llega perezosa (need("forja")): al llegar, su número va a la casita */
  function refreshCasaForja() {
    var FJ = window.VESPER_FORJA, c = document.querySelector(".cv-casa--forja");
    if (!FJ || !c) return;
    var due = FJ.dueCount(), dib = c.querySelector(".cv-casa__dib"), av = c.querySelector(".cv-casa__aviso");
    if (due > 0 && !av && dib) { av = document.createElement("span"); av.className = "cv-aviso cv-casa__aviso"; av.setAttribute("aria-hidden", "true"); dib.appendChild(av); }
    if (av) { if (due > 0) av.textContent = due > 99 ? "99+" : String(due); else av.remove(); }
    c.setAttribute("aria-label", "La Forja: práctica sin final" + (due ? ", " + due + " pendientes" : ""));
  }
  function cvSuelo(C) {
    return '<div class="cv__suelo" aria-hidden="true" style="background-image:url(\'' + C.ground + '\');--velo:' + C.velo + '%"></div>';
  }
  /* las dos hojas: los seis mundos (bajo el título) y «···» (lo que flotaba) */
  function cvSheetsHtml(selLevel, built, st) {
    var rows = PATH.LEVELS.map(function (lv) {
      var pr = PATH.levelProgress(lv, built), t = WORLD_THEME[lv] || {};
      var nm = t.worldName || lv, tag = WORLD_TAG[lv] || "", on = lv === selLevel;
      var reachable = PATH.regionUnlocked(lv, built) || on;
      if (!reachable) {
        return '<li><button class="cv-fila is-cerrado" type="button" data-cv-locked-world="1" aria-label="' + esc(nm + ", " + tag + ". Bloqueado: vence al guardián del mundo anterior para entrar.") + '">'
          + '<span class="cv-sigla" style="--p:0"><i>' + lv + '</i></span><span><b>' + esc(nm) + '</b><small>' + esc(tag) + ' &middot; vence al Guardián anterior</small></span>'
          + '<span class="cv-fila__fin">' + CV_ICN.lock + '</span></button></li>';
      }
      return '<li><button class="cv-fila" type="button" data-cv-lvl="' + lv + '"' + (on ? ' aria-current="true"' : '') + '>'
        + '<span class="cv-sigla" style="--p:' + pr.pct + '"><i>' + lv + '</i></span><span><b>' + esc(nm) + '</b><small>' + esc(tag) + (on ? ' &middot; estás aquí' : '') + '</small></span>'
        + '<span class="cv-fila__fin">' + (pr.total ? pr.done + ' / ' + pr.total : 'Pronto') + '</span></button></li>';
    }).join("");
    var d = densData()[selLevel], hasDen = !!(d && d.branches && d.branches.length);
    var FJ = window.VESPER_FORJA, due = FJ ? FJ.dueCount() : 0;
    /* «Más»: cada fila lleva el mismo medallón redondo que cuelga de las
       casitas del mapa. Vocabulario y la Forja con su dibujo; el resto con su
       ícono dorado dentro, para que ninguna se vea más pobre que otra. */
    function med(ic) { return '<span class="cv-med" aria-hidden="true">' + ic + '</span>'; }
    function medArt(src, glyph) { return '<span class="cv-med cv-med--art" aria-hidden="true"><img src="' + src + '" alt="" decoding="async" onerror="this.outerHTML=' + glyph + '"></span>'; }
    var mas = '<li><button class="cv-fila" type="button" id="cvBuscar">' + med(CV_ICN.search) + '<span><b>Buscar lecciones</b></span></button></li>';
    if (hasDen) mas += '<li><button class="cv-fila" type="button" data-cv-drawer="vocab">' + medArt((DEN_EMBLEM_SM[selLevel] || "assets/images/vocab/den_" + selLevel.toLowerCase() + ".webp"), "window.__vvocabGlyph") + '<span><b>Vocabulario</b></span></button></li>';
    mas += '<li><button class="cv-fila" type="button" data-cv-drawer="forja">' + medArt(TAB_ART.forjaSm, "window.__vforjaGlyph") + '<span><b>La Forja</b></span>'
      + (due ? '<span class="cv-fila__fin"><span class="cv-aviso">' + (due > 99 ? "99+" : due) + '</span></span>' : '') + '</button></li>';
    if ((st.xp || 0) > 0) mas += '<li><button class="cv-fila" type="button" data-cv-drawer="liga">' + med(LIGA_GLYPH) + '<span><b>Liga semanal</b></span></button></li>';
    mas += '<li><a class="cv-fila" href="configuracion.html#apariencia">' + med(CV_ICN.brush) + '<span><b>Vestir a Vesper</b></span></a></li>'
      + '<li><button class="cv-fila" type="button" id="cvTour">' + med(CV_ICN.compass) + '<span><b>¿Cómo funciona el mapa?</b></span></button></li>'
      + '<li><a class="cv-fila" href="configuracion.html">' + med(CV_ICN.sliders) + '<span><b>Ajustes</b></span></a></li>';
    window.__vvocabGlyph = CV_ICN.vocab;
    function sheet(id, title, body) {
      return '<dialog class="cv-hoja" id="' + id + '" aria-labelledby="' + id + 'T"><div class="cv-hoja__asa" aria-hidden="true"></div>'
        + '<div class="cv-hoja__cab"><h2 id="' + id + 'T">' + title + '</h2><button class="cv-hoja__x" type="button" data-cv-close aria-label="Cerrar">' + CV_ICN.x + '</button></div>'
        + '<ul>' + body + '</ul></dialog>';
    }
    return sheet("cvHojaMundos", "Tus mundos", rows) + sheet("cvHojaMas", "Más", mas);
  }
  /* ---- el sendero: tierra del mundo que nace en el banner y une las paradas ---- */
  var CV_PATA = "M-5.4-1.2a1.7 2.2 0 1 0 .01 0zM-2-4.2a1.8 2.4 0 1 0 .01 0zM2-4.2a1.8 2.4 0 1 0 .01 0zM5.4-1.2a1.7 2.2 0 1 0 .01 0zM0 .2c-2.5 0-4.4 1.9-4.4 3.9 0 1.5 1.1 2.5 2.6 2.5.9 0 1.4-.4 1.8-.4s.9.4 1.8.4c1.5 0 2.6-1 2.6-2.5 0-2-1.9-3.9-4.4-3.9z";
  var _cvLevel = null, _cvBound = false;
  /* Cada parada tiene alto fijo (108 / 150-164 px) y su texto va centrado
     encima: un título de 3 líneas se salía por abajo y la etiqueta «Sigue»
     de la parada siguiente lo pisaba (C2, 390 px). Antes de trazar el
     sendero, la parada crece lo que su texto necesite, con el texto en el
     mismo punto relativo (50 %, o 54 % en la de hoy). Se mide con las
     fuentes cargadas porque paintCamino se repite en fonts.ready y resize. */
  function cvAjustaPasos(lista) {
    var ps = lista.querySelectorAll(".cv-paso"), i, AIRE = 8;
    for (i = 0; i < ps.length; i++) ps[i].style.height = "";
    for (i = 0; i < ps.length; i++) {
      var li = ps[i], tx = li.querySelector(".cv-paso__tx");
      if (!tx || !tx.offsetHeight) continue;
      var H = li.offsetHeight, th = tx.offsetHeight, f = parseFloat(getComputedStyle(tx).top) / H;
      if (!(f > 0 && f < 1)) f = .5;
      var need = Math.ceil(Math.max((th / 2 + AIRE) / f, (th / 2 + AIRE) / (1 - f)));
      if (need > H) li.style.height = need + "px";
    }
  }
  function paintCamino() {
    var lista = byId("cvLista"), arte = byId("cvArte"), cv = document.querySelector(".cv");
    if (!lista || !arte || !cv || !_cvLevel) return;
    cvAjustaPasos(lista);
    var o = lista.getBoundingClientRect();
    if (o.width < 80) {
      var lv = byId("levelView");
      if (lv && lv.offsetParent === null) return;   /* oculto por la búsqueda: se repinta al cerrarla */
      requestAnimationFrame(paintCamino); return;
    }
    var C = VESPER_MAPIL.camino(_cvLevel), f = arte.getBoundingClientRect(), ancho = document.documentElement.clientWidth >= 760;
    /* encuadre del banner: en el celular Vesper y su objeto quedan a la derecha del texto */
    var s = Math.max(f.width / 1376, f.height / 590), dw = 1376 * s, dh = 590 * s;
    var px = dw > f.width + 1 ? Math.min(1, Math.max(0, (C.ox * dw - .63 * f.width) / (dw - f.width))) : .5, py = ancho ? .6 : .3;
    arte.style.objectPosition = (px * 100).toFixed(1) + "% " + (py * 100) + "%";
    var ini = [Math.round(C.sx * dw - (dw - f.width) * px + f.left - o.left), Math.round(C.sy * dh - (dh - f.height) * py + f.top - o.top)];
    if (!ancho) ini[0] = Math.min(ini[0], Math.round(o.width * .70));
    var pts = [ini], corte = 1, ns = lista.querySelectorAll("[data-p]"), i;
    for (i = 0; i < ns.length; i++) {
      var r = ns[i].getBoundingClientRect(), aq = ns[i].hasAttribute("data-aqui"), hit = ns[i].classList.contains("cv-hito");
      if (!r.width) continue;
      pts.push([Math.round(r.left - o.left + r.width / 2), Math.round(r.top - o.top + r.height * (aq && !ns[i].classList.contains("cv-jefe") ? .93 : (hit ? .86 : .5)))]);
      if (aq) corte = pts.length;
    }
    /* PIE DEL MAPA v3: del Guardián el sendero baja por el hueco junto al
       árbol de medallas, pasa por el asiento de Vesper y llega al pie del
       poste, donde se abre en dos ramas que salen del mapa */
    var nCamino = pts.length, ramas = [], pie = byId("cvPie"), poste = byId("cvPoste");
    if (pie && poste && poste.offsetWidth) {
      var ult = pts[pts.length - 1], arb = pie.querySelector(".cv-arbol"), ves = pie.querySelector(".cv-vesper");
      var izq = Math.min(arb ? arb.getBoundingClientRect().left : 1e5, ves ? ves.getBoundingClientRect().left : 1e5) - o.left;
      var lado = Math.max(30, Math.round((izq < 1e4 ? izq : o.width * .5) / 2));   /* el hueco libre a la izquierda del árbol y del globo */
      pts.push([ult[0], Math.round(o.height)]);
      if (arb) { var ra = arb.getBoundingClientRect(); pts.push([lado, Math.round(ra.top - o.top + ra.height * .45)]); }
      if (ves) { var rv = ves.getBoundingClientRect(); pts.push([lado, Math.round(rv.top - o.top + rv.height * .5)]); }
      var rp = poste.getBoundingClientRect(), pb = [Math.round(rp.left - o.left + rp.width / 2), Math.round(rp.bottom - o.top - 6)];
      pts.push(pb);
      ramas = [[pb, [Math.round(o.width * .04), pb[1] + 104]], [pb, [Math.round(o.width * .96), pb[1] + 104]]];
    }
    function traza(p) {
      var d = "M" + p[0][0] + " " + p[0][1];
      for (var j = 1; j < p.length; j++) { var a = p[j - 1], b = p[j], m = (a[1] + b[1]) / 2; d += " C" + a[0] + " " + Math.round(m + 6) + " " + b[0] + " " + Math.round(m - 6) + " " + b[0] + " " + b[1]; }
      return d;
    }
    function circ(x, y, rr) { x = +x.toFixed(1); y = +y.toFixed(1); rr = +rr.toFixed(1); return "M" + (x - rr) + " " + y + "a" + rr + " " + rr + " 0 1 0 " + (2 * rr) + " 0a" + rr + " " + rr + " 0 1 0 " + (-2 * rr) + " 0z"; }
    var svg = byId("cvRastro"); if (!svg || pts.length < 2) return;
    var NS = "http://www.w3.org/2000/svg", A = "", B = "", Cc = "", Pp = "", sem = 20261130, t;
    function rnd() { sem = (sem * 16807) % 2147483647; return sem / 2147483647; }
    [pts].concat(ramas).forEach(function (tramo) {
    var geo = document.createElementNS(NS, "path");
    geo.setAttribute("d", traza(tramo));
    svg.appendChild(geo);
    var Lg = geo.getTotalLength();
    for (t = 0; t <= Lg; t += 5) {
      var q = geo.getPointAtLength(t), rr = 11 + 2.8 * Math.sin(t / 43) + 1.9 * Math.sin(t / 17 + 2);
      A += circ(q.x, q.y + 2, rr + 5); B += circ(q.x, q.y, rr); Cc += circ(q.x + 2.5, q.y - 1.5, rr * .42);
      if (t % 20 === 0) {
        var an = rnd() * 6.283, di = rnd() * rr * .75, cl = rnd() < .5 ? "p1" : "p2";
        Pp += '<ellipse class="' + cl + '" cx="' + (q.x + Math.cos(an) * di).toFixed(1) + '" cy="' + (q.y + Math.sin(an) * di).toFixed(1) + '" rx="' + (1.6 + rnd() * 2.2).toFixed(1) + '" ry="' + (1.2 + rnd() * 1.3).toFixed(1) + '" transform="rotate(' + Math.round(rnd() * 180) + ' ' + q.x.toFixed(0) + ' ' + q.y.toFixed(0) + ')"/>';
      }
    }
    svg.removeChild(geo);
    });
    /* la región de los filtros cubre todo el sendero, por largo que sea (pie incluido) */
    var Hh = Math.max(3600, Math.round(cv.getBoundingClientRect().bottom - o.top + 1200));
    each("#cvRastro filter", function (fl) { fl.setAttribute("height", Hh); });
    svg.querySelector(".cv-rastro__sombra").setAttribute("d", A);
    svg.querySelector(".cv-rastro__tierra").setAttribute("d", B);
    svg.querySelector(".cv-rastro__claro").setAttribute("d", Cc);
    svg.querySelector(".cv-rastro__piedras").innerHTML = Pp;
    /* huellas de Vesper sobre lo ya andado */
    var out = "";
    if (corte > 1) {
      var hecho = document.createElementNS(NS, "path"); hecho.setAttribute("d", traza(pts.slice(0, corte)));
      svg.appendChild(hecho);
      var Lh = hecho.getTotalLength(), k = 0;
      for (var u = 22; u < Lh - 34; u += 28, k++) {
        var a = hecho.getPointAtLength(u), b = hecho.getPointAtLength(u + 2);
        var ang = Math.atan2(b.y - a.y, b.x - a.x), lado = (k % 2 ? 1 : -1) * 5.5;
        out += '<path transform="translate(' + (a.x - Math.sin(ang) * lado).toFixed(1) + ' ' + (a.y + Math.cos(ang) * lado).toFixed(1) + ') rotate(' + (ang * 180 / Math.PI + 90).toFixed(0) + ') scale(.66)" d="' + CV_PATA + '"/>';
      }
      svg.removeChild(hecho);
    }
    svg.querySelector(".cv-rastro__huellas").innerHTML = out;
    /* MAPA CLARO: lo que falta por andar, en penumbra (lo andado queda claro y con huellas) */
    var falta = svg.querySelector(".cv-rastro__falta");
    if (falta) falta.setAttribute("d", corte < nCamino ? traza(pts.slice(corte - 1, nCamino)) : "");
    /* decorado suelto en los márgenes: sólo escritorio (en el celular estorbaría a los rótulos) */
    var sl = byId("cvSueltos");
    if (sl) {
      var h = "";
      if (ancho) {
        var cb = cv.getBoundingClientRect(), top0 = o.top - cb.top, n = Math.max(4, Math.floor(o.height / 150));
        /* ni la luz, ni el hito, ni las pegatinas de las casitas: una casa suelta en el margen parecía otra casita que no abre nada */
        var casaArt = (C.casas ? [C.casas.vocab[0], C.casas.forja[0]] : []).concat(C.pie ? [C.pie.arbol[0], C.pie.banca[0]] : []);   /* ni el árbol de medallas ni el asiento de Vesper */
        var ext = C.ext.filter(function (e) { return e[0] !== C.luz[0] && e[0] !== C.hito[0] && casaArt.indexOf(e[0]) < 0; });
        for (i = 0; ext.length && i < n; i++) {
          var p = ext[i % ext.length], H = Math.round(p[3] * 1.25), side = i % 2;
          var xx = side ? 76 + trnd(i + 4) * 12 : 4 + trnd(i + 4) * 14;
          h += '<img class="cv-suelto' + (i % 3 === 1 ? ' gira' : '') + '" src="' + C.dir + p[0] + '.webp" alt="" loading="lazy" decoding="async" width="' + Math.round(H * p[1] / p[2]) + '" height="' + H + '"'
            + ' style="left:' + xx.toFixed(1) + '%;top:' + Math.round(top0 + 40 + i * (o.height - 80) / n) + 'px">';
        }
      }
      sl.innerHTML = h;
    }
  }
  function bindCamino() {
    if (_cvBound) return; _cvBound = true;
    var tm = null;
    window.addEventListener("resize", function () { clearTimeout(tm); tm = setTimeout(paintCamino, 120); });
    window.addEventListener("load", paintCamino);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(paintCamino, function () {});
  }
  function cvOpenSheet(id) {
    var d = byId(id); if (!d) return;
    if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute("open", "");
  }
  function cvCloseSheet(d) { if (!d) return; if (d.close) { if (d.open) d.close(); } else d.removeAttribute("open"); }

  /* ---- primera visita: traducir el mundo temático ------------------
     El hub habla de mundos, guardianes, senderos, rachas y XP sin
     explicar ninguno. Para quien llega nuevo eso es ruido, no tema.
     Se muestra una vez y se puede cerrar. */
  /* ---- el paseo guiado ("cómo funciona esto") ----------------------
     Antes esto era una tarjeta de viñetas: explicaba mundo / sendero /
     Guardián / XP en texto, ANTES de que vieras la pantalla y sin
     señalar nada. Había que emparejar cada palabra con un dibujo a
     ojo. Ahora las mismas cuatro ideas se cuentan encima de los
     elementos de verdad, con el foco de luz sobre cada uno
     (vesper_tour.js). Se lanza solo la primera vez y queda un botón
     para repetirlo, que antes no existía: si cerrabas el primer, no
     había forma de volver a leerlo. */
  var TOUR_KEY = "leccion-hub-v1";
  var PRIMER_KEY = "vesper_leccion_primer";        /* legado: quien ya cerró el primer no recibe el paseo automático */
  function tourSeen() {
    try {
      if (localStorage.getItem("vesper_tour_" + TOUR_KEY) === "1") return true;   /* = VESPER_TOUR.seen() */
      return localStorage.getItem(PRIMER_KEY) === "1";
    } catch (e) { return true; }
  }
  /* Paseo corto (3 pasos): lo que sale solo la primera vez. Antes eran los 11
     del paseo completo, de entrada y antes de la primera lección; ahora el
     completo queda en el botón «Cómo funciona», que el tercer paso señala. */
  function tourStepsShort(selLevel) {
    var wt = WORLD_THEME[selLevel] || {};
    var wname = wt.worldName || "este mundo";
    if (camOn()) return [
      { el: "#cvLuz", pad: 14,
        title: "Empieza siempre por aquí",
        text: "Soy Vesper. Esta luz encendida es tu siguiente paso: tócala y te llevo a la lección que te toca. Si algún día no sabes qué hacer, vuelve aquí." },
      { el: ".cv-mundo__t", pad: 8,
        title: "Este es tu mundo",
        text: "Estás en " + wname + ", el mundo de tu nivel. Toca su nombre para ver los seis mundos; al final del sendero te espera el Guardián, que abre el siguiente." },
      { el: ".cv-mas", shape: "circle", pad: 10,
        title: "El resto, cuando quieras",
        text: "Aquí están el vocabulario, la Forja, la liga y «¿Cómo funciona el mapa?», que te enseña todo uno por uno. ¡Ahora vamos a tu lección!" }
    ];
    return [
      { el: ".nextstep", pad: 10,
        title: "Empieza siempre por aquí",
        text: "Soy Vesper. Esta tarjeta es tu siguiente paso: púlsala y te llevo a la lección que te toca. Si algún día no sabes qué hacer, vuelve aquí." },
      minOn()
        ? { el: ".mrow.is-current", pad: 8,
            title: "Este es tu camino",
            text: "Estás en " + wname + ", el mundo de tu nivel. La lección marcada es la de ahora; al final de la lista te espera el Guardián, que abre el mundo siguiente." }
        : { el: ".wbtn.is-current", shape: "circle", pad: 12,
        title: "Este es tu camino",
        text: "Estás en " + wname + ", el mundo de tu nivel. El círculo luminoso es tu lección de ahora; al final del sendero te espera el Guardián, que abre el mundo siguiente." },
      { el: "#tourGo", pad: 8,
        title: "El resto, cuando quieras",
        text: "La racha, el chat conmigo, el vocabulario y el Guardián: «Cómo funciona» te los enseña uno por uno. ¡Ahora vamos a tu lección!" }
    ];
  }
  function tourSteps(selLevel) {
    var wt = WORLD_THEME[selLevel] || {};
    var wname = wt.worldName || "este mundo";
    if (minOn()) return tourStepsList(wname);
    if (camOn()) return tourStepsCamino(wname, selLevel);
    return [
      { el: null,
        title: "Te enseño esto en un minuto",
        text: "Soy Vesper. Voy a señalarte una por una las cosas que necesitas para moverte por aquí. Puedes salir cuando quieras." },
      { el: ".nextstep", pad: 10,
        title: "Empieza siempre por aquí",
        text: "Esta tarjeta es tu siguiente paso. Si algún día no sabes qué hacer, pulsa este botón y ya está: te lleva a la lección que te toca." },
      { el: ".hub-stats3", pad: 10,
        title: "Tu racha y tu XP",
        text: "La racha son los días seguidos que practicas; el XP, los puntos que ganas en cada lección. No desbloquean el curso: miden tu constancia (y te consiguen accesorios)." },
      /* La cabecera ya no tiene icono de chat: queda el botón flotante. Este
         paseo sólo sale desde «Cómo funciona», mucho después de que el botón
         haya entrado; si aun así no está, el paso sale centrado. */
      { el: ".vchat-fab", shape: "circle", pad: 10,
        title: "Puedes hablar conmigo",
        text: "Este botón abre el chat. Escríbeme o háblame en voz alta y practicamos inglés de verdad: preguntas, dudas de gramática o una conversación suelta. No hay lección que aprobar." },
      { el: ".worlds", pad: 8,
        title: "Un mundo = un nivel",
        text: "Ahora estás en " + wname + ". Hay seis mundos, del más básico (A1) al más avanzado (C2); tócalos aquí para cambiar de uno a otro." },
      { el: ".vheads.on", pad: 10,
        title: "Dos burbujas que te acompañan",
        text: "Mientras recorres el mapa flotan a un lado: Vocabulario (tarjetas por temas) y la Forja (práctica sin final con lo que ya viste). Tócalas cuando quieras, o arrástralas al otro borde si te estorban." },
      { el: ".wbtn.is-current", shape: "circle", pad: 12,
        title: "Aquí estás tú",
        text: "El círculo grande y luminoso es tu lección de ahora. El camino dorado que llega hasta él es lo que ya llevas andado; lo que sigue en gris con el borde punteado todavía no está abierto." },
      { el: ".wcheck", pad: 8,
        title: "El sendero va por destrezas",
        text: "Estos carteles agrupan las lecciones por lo que entrenan: vocabulario, gramática, escucha… La barra te dice cuánto llevas de ese grupo." },
      { el: ".wbtn.boss", pad: 12,
        title: "El Guardián del mundo",
        text: "Al final de cada mundo hay un examen con su propio personaje. Vencerlo abre el mundo siguiente — y no hace falta terminar todas las lecciones para intentarlo." },
      { el: ".wavatar", shape: "circle", pad: 14,
        title: "Y este soy yo, contigo",
        text: "Camino por el sendero hasta donde te has quedado. Según avanzas vas soltando colores, aspectos y accesorios para mí: puedes cambiármelos cuando quieras." },
      { el: null,
        title: "Listo, ya sabes leer el mapa",
        text: "Si se te olvida algo, el botón «Cómo funciona» te trae otra vez este paseo. ¡Vamos a tu lección!" }
    ];
  }
  /* el paseo completo sobre el camino vivo (estilo Ilustrado, 2026-11-30) */
  function tourStepsCamino(wname, selLevel) {
    /* que el paseo diga lo que hay (corrección 2026-11-30): en un mundo sin
       vocabulario sale una sola casa, y «···» sigue listando Vocabulario y la
       Forja (mismo orden que cvSheets) además de lo demás */
    var d = densData()[selLevel], hasDen = !!(d && d.branches && d.branches.length);
    var conLiga = ((P ? P.getState() : {}).xp || 0) > 0;
    var casasTx = hasDen
      ? "Estas dos casas del mundo son el Vocabulario (tarjetas por temas) y la Forja (práctica sin final con lo que ya viste). El número dice cuánto tienes por repasar."
      : "Esta casa del mundo es la Forja: práctica sin final con lo que ya viste. El número dice cuánto tienes por repasar.";
    var masTx = "En «···» está todo junto: buscar lecciones, " + (hasDen ? "el Vocabulario y la Forja" : "la Forja")
      + (conLiga ? ", la liga" : "") + ", Vestir a Vesper y los ajustes.";
    return [
      { el: null, title: "Te enseño esto en un minuto",
        text: "Soy Vesper. Voy a señalarte una por una las cosas que necesitas para moverte por aquí. Puedes salir cuando quieras." },
      { el: "#cvLuz", pad: 14, title: "Empieza siempre por aquí",
        text: "La luz encendida es tu siguiente paso. Si algún día no sabes qué hacer, tócala y ya está: te lleva a la lección que te toca." },
      { el: ".cv-hud", pad: 8, title: "Tu racha y tu XP",
        text: "La racha son los días seguidos que practicas; el XP, los puntos que ganas en cada lección. No desbloquean el curso: miden tu constancia (y te consiguen accesorios)." },
      { el: ".cv-rep", shape: "circle", pad: 8, title: "El repaso",
        text: "Lo que fallas se guarda aquí. El número dice cuántos ejercicios tienes para volver a intentar." },
      { el: ".vchat-fab", shape: "circle", pad: 10, title: "Puedes hablar conmigo",
        text: "Este botón abre el chat. Escríbeme o háblame en voz alta y practicamos inglés de verdad: preguntas, dudas de gramática o una conversación suelta." },
      { el: ".cv-mundo__t", pad: 8, title: "Un mundo = un nivel",
        text: "Ahora estás en " + wname + ". Hay seis mundos, del más básico (A1) al más avanzado (C2); toca el nombre para cambiar de uno a otro." },
      { el: hasDen ? ".cv-pueblo" : ".cv-casa", pad: 8, title: "Práctica extra", text: casasTx },
      { el: ".cv-mas", shape: "circle", pad: 10, title: "Todo a la mano", text: masTx },
      { el: ".cv-lista", pad: 6, title: "El sendero",
        text: "Las paradas con palomita ya las hiciste (puedes repetirlas); las grises con candado se abren al terminar la anterior. Las huellas marcan lo que llevas andado." },
      { el: ".cv-jefe", pad: 12, title: "El Guardián del mundo",
        text: "Al final de cada mundo hay un examen con su propio personaje. Vencerlo abre el mundo siguiente — y no hace falta terminar todas las lecciones para intentarlo." },
      { el: ".cv-gato", pad: 12, title: "Y este soy yo, contigo",
        text: "Te espero junto a tu lección de ahora. Según avanzas vas soltando colores y accesorios para mí: cámbiamelos en «Vestir a Vesper»." },
      { el: null, title: "Listo, ya sabes leer el mapa",
        text: "Si se te olvida algo, «¿Cómo funciona el mapa?» en «···» te trae otra vez este paseo. ¡Vamos a tu lección!" }
    ];
  }
  /* el paseo completo, versión lista (estilo Minimalista) */
  function tourStepsList(wname) {
    return [
      { el: null, title: "Te enseño esto en un minuto",
        text: "Soy Vesper. Voy a señalarte una por una las cosas que necesitas para moverte por aquí. Puedes salir cuando quieras." },
      { el: ".nextstep", pad: 10, title: "Empieza siempre por aquí",
        text: "Esta tarjeta es tu siguiente paso. Si algún día no sabes qué hacer, pulsa este botón y te lleva a la lección que te toca." },
      { el: ".hub-stats3", pad: 10, title: "Tu racha y tu XP",
        text: "La racha son los días seguidos que practicas; el XP, los puntos que ganas en cada lección. Miden tu constancia." },
      { el: ".worlds", pad: 8, title: "Un mundo = un nivel",
        text: "Ahora estás en " + wname + ". Hay seis mundos, de A1 a C2; tócalos aquí para cambiar de uno a otro." },
      { el: ".mprac", pad: 8, title: "Práctica extra",
        text: "Vocabulario (tarjetas por temas) y la Forja (práctica sin final con lo que ya viste). Entra cuando quieras." },
      { el: ".mlist__head", pad: 8, title: "Las lecciones van por destrezas",
        text: "Cada grupo junta lo que entrena: gramática, lectura, escucha… El número te dice cuántas llevas." },
      { el: ".mrow.is-current", pad: 8, title: "Aquí estás tú",
        text: "La lección marcada es la de ahora. Las de candado se abren al completar la anterior." },
      { el: ".mrow--boss", pad: 8, title: "El Guardián del mundo",
        text: "Al final de cada mundo hay un examen. Vencerlo abre el mundo siguiente — y no hace falta terminar todas las lecciones para intentarlo." },
      { el: null, title: "Listo",
        text: "Si se te olvida algo, «Cómo funciona» te trae otra vez este paseo. ¡Vamos a tu lección!" }
    ];
  }
  function tourBarHtml() {
    return '<div class="tourbar">'
      + '<button class="tourbar__btn" type="button" id="tourGo">'
      + '<span class="tourbar__ic" aria-hidden="true">' + (window.VESPER_ICN ? (VESPER_ICN.compass || VESPER_ICN.star || "") : "") + '</span>'
      + '<span class="tourbar__tx"><b>' + (minOn() ? "¿Cómo funciona?" : "¿Cómo funciona el mapa?") + '</b></span>'
      + '</button></div>';
  }
  /* No arranques el paseo encima de otra puerta bloqueante: la del nombre
     obligatorio (vesper_name_gate.js) y el velo de la sesión (vsp-splash)
     tapan la pantalla, así que el foco de luz señalaría a ciegas y los dos
     diálogos se pelearían por el foco del teclado. En ese caso el paseo
     espera: sigue sin marcarse como visto y saldrá en la siguiente carga.  */
  function prefersNoTour() {
    return !!(document.getElementById("vesper-name-gate") || document.getElementById("vsp-splash"));
  }
  /* lanza el paseo; devuelve false si no hay nada que señalar todavía */
  var _tourLevel = null;                            /* mundo pintado ahora mismo (lo fija renderIndex) */
  /* full: el paseo completo (botón «Cómo funciona»); sin él, el corto */
  function startTour(full) {
    if (!window.VESPER_TOUR) { need("tour").then(function () { startTour(full); }, function () {}); return true; }
    return VESPER_TOUR.start(full ? tourSteps(_tourLevel) : tourStepsShort(_tourLevel), {
      key: TOUR_KEY,
      onEnd: function () {
        try { localStorage.setItem(PRIMER_KEY, "1"); } catch (e) {}
        var go = document.querySelector(".nextstep__go") || byId("cvLuz");
        if (go && go.focus) go.focus();
        var bar = byId("tourGo");
        if (bar) {
          var sub = bar.querySelector(".tourbar__tx span");
          if (sub) sub.textContent = "El paseo completo por el mapa";
        }
      }
    });
  }

  function renderIndex(selLevel) {
    clearLessonTheme();
    _tourLevel = selLevel;                          /* el paseo nombra el mundo que estás viendo */
    var st = P ? P.getState() : { streak: 0, xp: 0, shields: 0 };
    var dg = (P && P.dailyGoal) ? P.dailyGoal() : null;
    var freshAch = achCheck();                      /* logros ya merecidos (retroactivos, aspecto nuevo…) */
    var trophyHtml = buildTrophyShelf(freshAch);
    var hello = (A && profile) ? A.greeting() : "Hola!";
    /* fallback simple si no hay motor de ruta */
    if (!PATH) {
      var cards = ORDER.map(function (k) {
        var l = L[k]; if (!l) return "";
        return '<button class="card lcard" data-go="' + esc(k) + '"><div class="lcard-top"><span class="pill">' + esc(l.level)
          + '</span><span class="track">' + esc(l.track) + '</span></div><h2>' + esc(l.title) + '</h2>'
          + '<div class="muted">' + (l.exercises ? l.exercises.length : 0) + ' ejercicios &middot; +' + (l.xpReward || 0) + ' XP</div></button>';
      }).join("");
      show('<div class="wrap"><div class="hero">' + mascot("welcome", hello) + '</div><h1>Lecciones gratis</h1><div class="grid">' + cards + '</div></div>');
      each("[data-go]", function (b) { b.onclick = function () { location.search = "?id=" + encodeURIComponent(b.getAttribute("data-go")); }; });
      return;
    }

    var built = PATH.build(L, ORDER);
    if (!selLevel) {
      var band = (A && profile) ? A.levelToBand(A.profileLevel()) : null;
      if (band && built.levels[band] && built.levels[band].total && PATH.regionUnlocked(band, built)) selLevel = band;
      else {
        /* primer mundo DESBLOQUEADO aún sin completar; si el siguiente está bloqueado
           (falta vencer su jefe), nos quedamos en el último desbloqueado (donde brilla el Guardián). */
        for (var i = 0; i < PATH.LEVELS.length; i++) {
          var lv = PATH.LEVELS[i], gg = built.levels[lv];
          if (!gg.total) continue;
          if (!PATH.regionUnlocked(lv, built)) break;   // bloqueado: detente en el anterior
          selLevel = lv;
          if (gg.done < gg.total) break;                 // incompleto y desbloqueado: aquí nos quedamos
        }
        if (!selLevel) selLevel = PATH.LEVELS[0];
      }
    }
    _tourLevel = selLevel;                          /* ya resuelto: al abrir sin ?nivel llegaba vacío y el paseo decía «este mundo» y «una casa» */

    /* el mapa de mundos (renderWorlds + worldMap) reemplaza continuar/pestañas/secciones */

    /* buscador + filtros (ahora detrás del botón 🔍 del HUD) */
    var skillChips = PATH.SKILL_ORDER.map(function (sk) {
      var m = PATH.SKILLS[sk];
      return '<button class="fchip" type="button" aria-pressed="false" data-skill="' + sk + '">' + skillIcon(sk) + ' ' + esc(m.label) + '</button>';
    }).join("");
    var searchUI = '<div class="hub-search" id="hubSearch" hidden>'
      + '<div class="srch"><span class="srch-ic" aria-hidden="true">' + HUB_ICN.search + '</span>'
      + '<label class="sr-only" for="lessonSearch">Buscar lecciones por título, tema o nivel</label>'
      + '<input id="lessonSearch" type="search" inputmode="search" autocomplete="off" role="searchbox"'
      + ' aria-controls="searchResults" placeholder="Buscar lección, tema o nivel…"></div>'
      + '<div class="filter-row" role="group" aria-label="Filtrar por destreza">'
      + '<button class="fchip on" type="button" aria-pressed="true" data-skill="all">Todas</button>' + skillChips + '</div>'
      + '<div class="filter-row" role="group" aria-label="Filtrar por estado">'
      + '<button class="fchip on" type="button" aria-pressed="true" data-state="all">Todas</button>'
      + '<button class="fchip" type="button" aria-pressed="false" data-state="open">Pendientes</button>'
      + '<button class="fchip" type="button" aria-pressed="false" data-state="completed">Completadas</button></div>'
      + '<div class="filter-row" role="group" aria-label="Filtrar por tipo de lección">'
      + '<button class="fchip on" type="button" aria-pressed="true" data-tipo="all">Todas</button>'
      + '<button class="fchip" type="button" aria-pressed="false" data-tipo="aprende">Aprende</button>'
      + '<button class="fchip" type="button" aria-pressed="false" data-tipo="practica">Pr&aacute;ctica</button></div></div>';

    var heroBand = (A && profile && A.profileLevel) ? A.levelToBand(A.profileLevel()) : null;
    var heroInfo = { band: heroBand, bandTag: heroBand ? (WORLD_TAG[heroBand] || "") : "" };
    /* la liga ahora vive en el HUD (en lugar de la meta diaria); aquí solo el repaso */
    var srsDue = (window.VESPER_SRS && VESPER_SRS.dueCount) ? VESPER_SRS.dueCount() : 0;
    var examBanner = '<button class="hub-card" id="examGo" type="button">'
      + '<span class="hc-ic" aria-hidden="true">🎓</span>'
      + '<span class="hc-tx"><b>Examen de nivel</b><span>Evalúa tu dominio de A1 a C2</span></span>'
      + '<span class="hc-cta">Presentar &rarr;</span></button>';
    /* Orden del hub, de más a menos urgente para quien aprende:
       1) qué hago ahora  2) dónde estoy (mundos)  3) el mapa  4) todo lo
       demás. El anuncio del examen de nivel baja al final: es venta, no
       aprendizaje. Las tarjetas de Repaso y Forja que iban aquí se fueron
       (2026-10-30): el repaso ya está en el dock con su contador, y la Forja
       y el vocabulario asoman como pestañas en los huecos del sendero. */
    var cam = camOn();
    if (cam) {
      /* CAMINO VIVO: el mundo es la pantalla; debajo del Guardián, el pie del
         mapa (árbol de medallas, Vesper y el poste del examen: cvPieHtml) */
      _cvLevel = selLevel; _hubLevel = selLevel;
      var cvb = caminoHtml(selLevel, built, st, srsDue);
      AVATAR_LESSON = cvb.aqui;
      var buscar = '<div class="cv-buscar">'
        + searchUI.replace('<div class="hub-search" id="hubSearch" hidden>', '<div class="hub-search" id="hubSearch" hidden><div class="cv-buscar__cab"><b>Buscar lecciones</b><button class="cv-hoja__x" type="button" id="cvSearchX" aria-label="Cerrar la búsqueda">' + CV_ICN.x + '</button></div>')
        + '<div id="searchResults" class="search-results" aria-live="polite" hidden></div></div>';
      /* PIE DEL MAPA: dentro de la sección, para que el suelo del mundo siga debajo */
      var cvHtml = cvb.html.replace('%%BUSCAR%%', buscar);
      cvHtml = cvHtml.slice(0, cvHtml.lastIndexOf('</section>')) + cvPieHtml(freshAch, selLevel, cvb.aqui === "boss:" + selLevel) + '</section>';
      show('<div class="wrap wrap--cv">'
        + cvHtml
        + cvSheetsHtml(selLevel, built, st)
        + '<div class="hub-toast" id="toast"></div></div>');
    } else
    show('<div class="wrap">'
      + hudHtml(st, dg, hello, heroInfo)
      + nextStepCard(built, selLevel)
      + worldsSection(built, selLevel)
      + tourBarHtml()
      + searchUI
      + '<div id="searchResults" class="search-results" aria-live="polite" hidden></div>'
      + (minOn() ? practiceCards(selLevel, st) : "")
      + '<div id="levelView">' + (minOn() ? worldList(selLevel, built) : worldMap(selLevel, built)) + '</div>'
      + trophyHtml
      + examBanner
      + placementCard("leccion-hub")
      + dockHtml(selLevel, srsDue)
      + (minOn() ? "" : headsHtml(selLevel, st))
      + '<div class="hub-toast" id="toast"></div>');

    bindCta();
    bindAchMedals(document.querySelector(".logros, .cv-pie3"));
    if (freshAch.length) {
      sfx("achievement");
      /* ceremonia de medalla (antes era sólo un toast de texto). Si en esta
         visita arranca el paseo guiado, no le pisamos el escenario: basta el
         aviso corto y el «Nuevo» de la vitrina. */
      var tourPending = _indexFirst && !tourSeen() && !prefersNoTour();
      setTimeout(function () {
        if (tourPending || (window.VESPER_TOUR && VESPER_TOUR.active && VESPER_TOUR.active())) {
          toast(freshAch.length === 1 ? "¡Nuevo logro desbloqueado!" : "¡" + freshAch.length + " logros nuevos desbloqueados!");
        } else achReveal(freshAch);
      }, 400);
    }
    if (_indexFirst) track("hub_view", { level: selLevel });
    var examGo = byId("examGo"); if (examGo) examGo.onclick = function () { location.search = "?id=exams"; };
    each(".world[data-lvl]", function (b) { b.onclick = function () { _mapExpanded = false; renderIndex(b.getAttribute("data-lvl")); }; });
    each(".world[data-locked-world]", function (b) { b.onclick = function () { toast("Vence al guardián del mundo anterior para desbloquearlo"); }; });
    bindDock(selLevel);
    if (minOn()) bindPracticeCards(selLevel); else bindHeads(selLevel);
    each("[data-go]", function (b) { b.onclick = function () { location.search = "?id=" + encodeURIComponent(b.getAttribute("data-go")); }; });
    each("[data-locked]", function (b) { b.onclick = function () { toast("Completa la lección anterior para desbloquear"); }; });
    each("[data-locked-boss]", function (b) { b.onclick = function () { toast("Completa todas las lecciones del mundo para enfrentar al guardián"); }; });
    var mapMore = byId("mapMore");
    if (mapMore) mapMore.onclick = function () {
      _mapExpanded = true;
      renderIndex(selLevel);
      announce("Mostrando el mundo completo");
    };
    var tourGo = byId("tourGo");
    if (tourGo) tourGo.onclick = function () {
      if (!startTour(true)) toast("El paseo necesita el mapa cargado");
    };

    /* ---- CAMINO VIVO: hojas, repaso, pliegues y el sendero ---- */
    var cvExpandTo = null;
    if (cam) {
      each("[data-cv-sheet]", function (b) { b.onclick = function () { cvOpenSheet(b.getAttribute("data-cv-sheet")); }; });
      each(".cv-hoja", function (d) {
        d.addEventListener("click", function (e) {
          if (e.target !== d) return;                 /* el clic cayó fuera de la hoja (en el fondo) */
          var r = d.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cvCloseSheet(d);
        });
      });
      each("[data-cv-close]", function (b) { b.onclick = function () { cvCloseSheet(b.closest("dialog")); }; });
      each("[data-cv-lvl]", function (b) {
        b.onclick = function () {
          var lv = b.getAttribute("data-cv-lvl");
          cvCloseSheet(b.closest("dialog"));
          if (lv === selLevel) return;
          _mapExpanded = false; renderIndex(lv);
          announce("Mundo " + lv + ": " + ((WORLD_THEME[lv] || {}).worldName || lv));
        };
      });
      each("[data-cv-locked-world]", function (b) { b.onclick = function () { toast("Vence al guardián del mundo anterior para desbloquearlo"); }; });
      var masBtn = document.querySelector(".cv-mas");
      each("[data-cv-drawer]", function (b) {
        b.onclick = function () {
          cvCloseSheet(b.closest("dialog"));
          openDrawer(b.getAttribute("data-cv-drawer"), "r", selLevel, masBtn);
        };
      });
      var cvTour = byId("cvTour");
      if (cvTour) cvTour.onclick = function () {
        cvCloseSheet(cvTour.closest("dialog"));
        window.scrollTo(0, 0);
        if (!startTour(true)) toast("El paseo necesita el mapa cargado");
      };
      var cvRep = byId("cvRep");
      if (cvRep) cvRep.onclick = function () { location.search = "?id=review:srs"; };
      each("[data-cv-expand]", function (b) {
        b.onclick = function () {
          cvExpandTo = b.getAttribute("data-cv-expand");
          _mapExpanded = true;
          try { sessionStorage.setItem("vesper_cv_expand", cvExpandTo); } catch (e) {}
          renderIndex(selLevel);
          announce(cvExpandTo === "antes" ? "Mostrando las lecciones anteriores" : "Mostrando el mundo completo");
        };
      });
      var cvFirst = _indexFirst;   /* _indexFirst se apaga antes del rAF */
      bindCamino();
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        paintCamino();
        var ex = null;
        try { ex = sessionStorage.getItem("vesper_cv_expand"); sessionStorage.removeItem("vesper_cv_expand"); } catch (e) {}
        var lz = byId("cvLuz");
        if (ex === "despues" && lz) lz.scrollIntoView({ block: "center" });
        /* MAPA CLARO: al abrir el mapa, «Estás aquí» y «Sigue» a la vista, los
           dos por encima del dock y de la cabeza del gato que asoma de él (24 px) */
        else if (lz && cvFirst && !ex) {
          var tb = byId("vsp-tabbar"), tbr = tb ? tb.getBoundingClientRect() : null;
          var piso = (tbr && tbr.height) ? tbr.top - 32 : window.innerHeight - 90;
          /* el bloque va del cartel «Estás aquí» (arriba de la parada de hoy)
             al final de «Sigue»; se encuadra entero entre 72 px y el dock. Si
             no cabe (pantalla muy baja), manda el cartel arriba. */
          var aq = lz.closest(".cv-paso") || lz, sg = document.querySelector(".cv-paso--sigue");
          var cart = aq.querySelector(".cv-cartel"), ra = aq.getBoundingClientRect();
          var arriba = Math.min(ra.top, cart ? cart.getBoundingClientRect().top : ra.top) - 10;
          var bajo = Math.max(ra.bottom, sg ? sg.getBoundingClientRect().bottom : ra.bottom), TOPE = 72, dy = 0;
          if (bajo - arriba > piso - TOPE || arriba < TOPE) dy = arriba - TOPE;
          else if (bajo > piso) dy = bajo - piso;
          if (dy) window.scrollBy(0, dy);
        }
      }); });
    }

    /* ---- avatar: traza el sendero y decide si "camina" tras completar una lección ---- */
    (function () {
      var map = byId("wmap"); if (!map) return;
      var curId = AVATAR_LESSON, prevId = null;     // dónde descansa el gato en este mundo
      try { prevId = sessionStorage.getItem("vesper_last_continue"); } catch (e) {}
      if (_indexFirst && prevId && prevId !== curId && built.completed[prevId] && TRAIL_STOPS[prevId] != null) {
        map.setAttribute("data-prev", TRAIL_STOPS[prevId]);   // sólo en carga fresca, no al cambiar de pestaña
      }
      try { sessionStorage.setItem("vesper_last_continue", curId || ""); } catch (e) {}
      /* mide tras el layout (doble rAF): evita medir el sendero antes de tiempo.
         El guardia W<80 en paintTrail reintenta solo si aún no hay layout. */
      var land = _indexFirst && (tourSeen() || prefersNoTour());   // el paseo guiado arranca arriba
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        paintTrail();
        if (land) landOnCurrent();
      }); });
      bindTrailResize();
      bindParallax();
    })();
    /* la cinta de mundos abre con el mundo elegido a la vista (centrado),
       no siempre con A1 pegado a la izquierda */
    (function () {
      var strip = app.querySelector(".worlds"), on = strip && strip.querySelector(".world.on");
      if (!on || strip.scrollWidth <= strip.clientWidth) return;
      var d = on.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      strip.scrollLeft = Math.max(0, strip.scrollLeft + d - (strip.clientWidth - on.offsetWidth) / 2);
    })();
    /* ---- paseo guiado la primera vez ----
       Va DESPUÉS de paintTrail: el foco de luz mide el rect de los nodos, y
       antes de trazar el sendero el gato y el Guardián aún no están en su
       sitio. El margen extra deja además que asiente el scroll restaurado. */
    if (_indexFirst && !tourSeen() && !prefersNoTour()) {
      setTimeout(function () {
        if (!window.VESPER_TOUR || !VESPER_TOUR.active()) startTour();
      }, 620);
    }
    _indexFirst = false;
    /* el chip de la nube vive en el encabezado (no flota); la liga, si ya llegó */
    if (window.VESPER_SYNC && VESPER_SYNC.mountChip) VESPER_SYNC.mountChip(byId("syncSlot"));
    fillLeagueTile();
    gateAnims();

    /* ---- lógica de búsqueda/filtros (sólo actualiza #searchResults) ---- */
    function searchCard(lid) {
      var l = L[lid]; if (!l) return "";
      var stt = PATH.status(lid, built);
      var badge, attr, cls = "lcard2";
      if (stt === "completed") { cls += " completed"; badge = "&#10003;"; attr = 'data-go="' + esc(lid) + '"'; }
      else if (stt === "open") { badge = "&#9654;"; attr = 'data-go="' + esc(lid) + '"'; }
      else { cls += " locked"; badge = ic('lock'); attr = 'data-locked="1"'; }
      var sk = PATH.skillOf(l), m = PATH.SKILLS[sk] || { label: "", icon: "" };
      return '<button class="' + cls + '" ' + attr + '>'
        + '<span class="lc-badge">' + badge + '</span>'
        + '<span class="lc-body"><span class="lc-ttl">' + esc(l.title) + '</span>'
        + '<span class="lc-sub" style="display:block;margin-top:3px"><span class="lc-lvl">' + esc(l.level) + '</span>'
        + skillIcon(sk) + ' ' + esc(m.label) + ' ' + tipoChip(l) + '</span></span>'
        + '<span class="lc-go">' + (stt === "locked" ? "" : "&#8250;") + '</span></button>';
    }
    var fSkill = "all", fState = "all", fTipo = "all", fQuery = "", fTimer = null;
    function applyFilter() {
      var active = !!fQuery.trim() || fSkill !== "all" || fState !== "all" || fTipo !== "all";
      var lvView = byId("levelView"), res = byId("searchResults");
      if (!res) return;
      if (!active) {
        if (lvView) lvView.hidden = false; res.hidden = true; res.innerHTML = "";
        if (lvView && lvView.classList.contains("cv-camino")) requestAnimationFrame(paintCamino);   /* paintCamino dejó de reintentar mientras estaba oculto */
        return;
      }
      if (lvView) lvView.hidden = true;
      res.hidden = false;
      var q = fQuery.trim().toLowerCase();
      var hits = built.order.filter(function (id) {
        var l = L[id]; if (!l) return false;
        if (fSkill !== "all" && PATH.skillOf(l) !== fSkill) return false;
        if (fTipo !== "all" && tipoOf(l) !== fTipo) return false;
        var stt = PATH.status(id, built);
        if (fState === "completed" && stt !== "completed") return false;
        if (fState === "open" && stt === "completed") return false;
        if (q) {
          var hay = (l.title + " " + (l.track || "") + " " + (l.level || "") + " " + (l.topic || "")).toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });
      if (!hits.length) {
        res.innerHTML = '<p class="search-empty">Sin resultados. Prueba otra palabra o quita un filtro.</p>';
        return;
      }
      res.innerHTML = '<div class="muted" style="margin:0 2px 8px;font-size:.85rem">' + hits.length
        + (hits.length === 1 ? ' lección' : ' lecciones') + '</div>'
        + '<div class="lgrid">' + hits.map(searchCard).join("") + '</div>';
      each("#searchResults [data-go]", function (b) { b.onclick = function () { location.search = "?id=" + encodeURIComponent(b.getAttribute("data-go")); }; });
      each("#searchResults [data-locked]", function (b) { b.onclick = function () { toast("Completa la lección anterior para desbloquear"); }; });
    }
    var inp = byId("lessonSearch");
    if (inp) inp.oninput = function () { fQuery = inp.value; clearTimeout(fTimer); fTimer = setTimeout(applyFilter, 150); };
    each("#hubSearch [data-skill]", function (b) {
      b.onclick = function () {
        fSkill = b.getAttribute("data-skill");
        each("#hubSearch [data-skill]", function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
        applyFilter();
      };
    });
    each("#hubSearch [data-state]", function (b) {
      b.onclick = function () {
        fState = b.getAttribute("data-state");
        each("#hubSearch [data-state]", function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
        applyFilter();
      };
    });
    each("#hubSearch [data-tipo]", function (b) {
      b.onclick = function () {
        fTipo = b.getAttribute("data-tipo");
        each("#hubSearch [data-tipo]", function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
        applyFilter();
      };
    });

    /* abre/cierra el cajón de búsqueda; al cerrar, limpia filtros y vuelve al mapa */
    function resetSearch() {
      fQuery = ""; fSkill = "all"; fState = "all"; fTipo = "all";
      var si = byId("lessonSearch"); if (si) si.value = "";
      each("#hubSearch [data-skill]", function (x) { var on = x.getAttribute("data-skill") === "all"; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      each("#hubSearch [data-state]", function (x) { var on = x.getAttribute("data-state") === "all"; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      each("#hubSearch [data-tipo]", function (x) { var on = x.getAttribute("data-tipo") === "all"; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      applyFilter();
    }
    var sTog = byId("searchToggle");
    if (sTog) sTog.onclick = function () {
      var box = byId("hubSearch"); if (!box) return;
      var willOpen = box.hidden;
      box.hidden = !willOpen;
      sTog.setAttribute("aria-expanded", willOpen ? "true" : "false");
      if (willOpen) { var fi = byId("lessonSearch"); if (fi) setTimeout(function () { fi.focus(); }, 30); }
      else resetSearch();
    };
    /* camino vivo: «Buscar» vive en la hoja «···» y el cajón trae su propia ✕ */
    var cvBuscar = byId("cvBuscar"), cvSearchX = byId("cvSearchX");
    if (cvBuscar) cvBuscar.onclick = function () {
      cvCloseSheet(cvBuscar.closest("dialog"));
      var box = byId("hubSearch"); if (!box) return;
      box.hidden = false;
      try { box.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" }); } catch (e) {}
      var fi = byId("lessonSearch"); if (fi) setTimeout(function () { try { fi.focus({ preventScroll: true }); } catch (e) { fi.focus(); } }, 60);
    };
    if (cvSearchX) cvSearchX.onclick = function () {
      var box = byId("hubSearch"); if (box) box.hidden = true;
      resetSearch();
      var mb = document.querySelector(".cv-mas"); if (mb) try { mb.focus({ preventScroll: true }); } catch (e) {}
    };

    /* burbuja flotante: "Vesper te escribe" para destacar el chat */
    mountChatNudge();

    /* aviso suave si quedan cosméticos desbloqueados sin estrenar (p.ej. por
       cambio de día/racha). Las lecciones/jefes ya celebran en renderStreak. */
    try {
      var cosPend = (window.VESPER_COSMETICS && VESPER_COSMETICS.pending) ? VESPER_COSMETICS.pending() : [];
      if (cosPend.length) { toast("¡Nuevo aspecto de Vesper desbloqueado! Elígelo en Configuración"); VESPER_COSMETICS.markSeen(); }
    } catch (e) {}

    /* fogata por reavivar: si perdió la racha hace menos de 48 h, Vesper se lo ofrece en el mapa */
    try {
      var rvv = P && P.getRevive && P.getRevive();
      if (rvv && !byId("reviveHub")) {
        var ec = window.VESPER_ECONOMY, haveC = ec && ec.croq ? ec.croq() : 0, okC = haveC >= rvv.cost;
        var bx = document.createElement("div");
        bx.id = "reviveHub"; bx.setAttribute("role", "status");
        bx.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:60;max-width:460px;margin:0 auto;padding:12px 14px;border-radius:14px;background:var(--paper,#fff);color:var(--ink,#1B1B2F);border:1px solid var(--gold,#c5a059);box-shadow:0 6px 22px rgba(0,0,0,.25);font:500 .92rem/1.35 Inter,system-ui,sans-serif";
        bx.innerHTML = '<b>Tu fogata se apagó, pero Vesper la guardó.</b><br>Tu racha de ' + rvv.streak + ' días puede volver. Te quedan unas ' + rvv.hoursLeft + ' h.'
          + '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="reviveHubBtn" class="btn btn-gold" style="min-height:44px"' + (okC ? "" : " disabled") + '>Reavivar · ' + rvv.cost + ' croquetas</button>'
          + '<button type="button" id="reviveHubX" class="btn btn-ghost" style="min-height:44px">Ahora no</button></div>'
          + (okC ? "" : '<div style="margin-top:6px;opacity:.75">Tienes ' + haveC + '. Practica una lección y se junta.</div>');
        document.body.appendChild(bx);
        byId("reviveHubX").onclick = function () { bx.remove(); };
        byId("reviveHubBtn").onclick = function () {
          var rr = P.reviveStreak();
          bx.textContent = rr.msg; bx.style.padding = "14px";
          setTimeout(function () { bx.remove(); if (rr.ok) location.reload(); }, 1800);
        };
      }
    } catch (e) {}

    /* recordatorio en la app (sin push ni permisos): si el alumno lo activó, ya
       pasó su hora y hoy no ha practicado, Vesper lo invita una vez al día. */
    try {
      var rem = PERS && PERS.get && PERS.get().reminders;
      if (rem && rem.on && P && P.getState) {
        var nowD = new Date(), tm = String(rem.time || "19:00").split(":");
        var dueMin = (parseInt(tm[0], 10) || 0) * 60 + (parseInt(tm[1], 10) || 0);
        var z = function (n) { return (n < 10 ? "0" : "") + n; };
        var todayK = nowD.getFullYear() + "-" + z(nowD.getMonth() + 1) + "-" + z(nowD.getDate());
        var doneToday = !!(P.getState().days || {})[todayK];
        var shownK = ""; try { shownK = localStorage.getItem("vesper_rem_shown") || ""; } catch (e2) {}
        if (!doneToday && nowD.getHours() * 60 + nowD.getMinutes() >= dueMin && shownK !== todayK) {
          try { localStorage.setItem("vesper_rem_shown", todayK); } catch (e3) {}
          toast("Es tu hora de practicar. Una lección corta y listo.");
          var tt = byId("toast"); if (tt) { clearTimeout(tt._h); tt._h = setTimeout(function () { tt.classList.remove("show"); }, 6000); }
        }
      }
    } catch (e) {}
  }

  /* ---------- Burbuja de chat flotante (Vesper "te manda un mensaje") ---------- */
  function mountChatNudge() {
    if (byId("vchatNudge")) return;                 // ya montada en esta carga
    var seen = false;
    try { seen = sessionStorage.getItem("vesper_chat_nudge") === "seen"; } catch (e) {}
    var rm = reduceMotion();
    /* En móvil NO auto-abrimos el globo: taparía el mapa/contenido ("encimado").
       Mostramos solo el botón flotante con su punto; el alumno lo toca para abrir. */
    var small = (window.innerWidth || document.documentElement.clientWidth || 0) < 560;
    var catImg = (window.VESPER_MASCOT && VESPER_MASCOT.canonical) || "assets/images/mascot/vesper_cat.png";
    var fb = (window.VESPER_MASCOT && VESPER_MASCOT.fallback) || "assets/images/virtual_class_happy_cat.png";
    var msg = "¡Hola! Soy Vesper. ¿Practicamos tu inglés? Pregúntame lo que quieras.";

    var n = document.createElement("div");
    n.className = "vchat-nudge";
    n.id = "vchatNudge";
    n.innerHTML =
        '<div class="vchat-pop" id="vchatPop" role="group" aria-label="Mensaje de Vesper" hidden>'
      +   '<button class="vchat-x" type="button" aria-label="Cerrar mensaje de Vesper">&times;</button>'
      +   '<div class="vchat-name"><i></i>Vesper · en línea</div>'
      +   '<div class="vchat-body" aria-live="polite"><div class="vchat-typing" aria-hidden="true"><i></i><i></i><i></i></div></div>'
      + '</div>'
      + '<a class="vchat-fab" href="chat.html" aria-label="Abrir chat con Vesper">'
      +   '<img src="' + catImg + '" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + fb + '\'">'
      +   '<span class="vchat-dot" aria-hidden="true">1</span>'
      + '</a>';
    document.body.appendChild(n);
    document.body.classList.add("has-chat-nudge");

    var pop = byId("vchatPop");
    var body = n.querySelector(".vchat-body");
    var dot = n.querySelector(".vchat-dot");
    var msgHtml = '<p class="vchat-msg">' + esc(msg) + '</p>'
      + '<a class="vchat-cta" href="chat.html">Hablar con Vesper'
      + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 6l6 6-6 6"/></svg></a>';

    function markSeen() { try { sessionStorage.setItem("vesper_chat_nudge", "seen"); } catch (e) {} }
    function showMsg() { if (body) body.innerHTML = msgHtml; }
    function openPop() {
      if (!pop) return;
      pop.hidden = false;
      requestAnimationFrame(function () { n.classList.add("show-pop"); });
      if (rm) { showMsg(); return; }
      clearTimeout(n._t3);
      n._t3 = setTimeout(showMsg, 1250);           // primero "escribiendo...", luego el mensaje
    }
    function dismiss() {
      n.classList.remove("show-pop");
      clearTimeout(n._t3);
      setTimeout(function () { if (pop) pop.hidden = true; }, 260);
      if (dot) dot.hidden = true;
      markSeen();
    }
    var xb = n.querySelector(".vchat-x");
    if (xb) xb.onclick = function (e) { e.preventDefault(); e.stopPropagation(); dismiss(); };
    var fab = n.querySelector(".vchat-fab");
    if (fab) fab.addEventListener("click", markSeen);
    if (pop) pop.addEventListener("click", function (ev) { if (ev.target.closest("a")) markSeen(); });
    /* A 390 px la burbuja fija tapaba botones al desplazarse por el mapa
       («Ver más lecciones», el banner del mundo). Solo se ve arriba del hub;
       más abajo el chat sigue a un toque en el icono del encabezado. */
    function onScroll() { n.classList.toggle("away", (window.scrollY || window.pageYOffset || 0) > 160); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (rm) {                                       // sin animación: muestra botón y, si es nuevo, el mensaje estático
      n.classList.add("show-fab");
      if (seen && dot) dot.hidden = true;
      if (!seen && !small) { showMsg(); n._t2 = setTimeout(openPop, 120); }
      else if (seen && dot) dot.hidden = true;      // móvil sin ver: deja solo el punto de aviso
      return;
    }
    n._t1 = setTimeout(function () { n.classList.add("show-fab"); }, seen ? 250 : 650);
    if (!seen) {
      n.classList.add("wiggle");
      if (!small) n._t2 = setTimeout(openPop, 1650); // móvil: solo botón + punto, sin globo que tape el mapa
    } else if (dot) {
      dot.hidden = true;                            // ya visto: solo el botón, sin globo ni punto
    }
  }

  /* ---------- COVER ---------- */
  function renderCover() {
    applyLessonTheme(lesson.level);
    if (app && app.hasAttribute("data-world") && !lesson.isBoss && !lesson.isExam && !lesson.isForja) app.setAttribute("data-lw", "1");
    else if (app) app.removeAttribute("data-lw");
    track("lesson_start", { id: lesson.lessonId, level: lesson.level, type: lesson.isBoss ? "boss" : (lesson.isReview ? "review" : "lesson") });
    if (lesson.isBoss) { renderBossCover(); return; }
    if (lesson.isForja) { renderForjaCover(); return; }
    var line = enUI() ? "Let's go: " + lesson.title : (A ? A.personalize("Vamos con: " + lesson.title) : "Vamos con: " + lesson.title);
    /* minimalista: la portada lleva la lámina de la lección en vez del
       paisaje del mundo (el mismo grabado que su renglón en la lista) */
    var coverPlate = minOn() && !lesson.isExam && !lesson.isReview && !lesson.srsReview && L[lesson.lessonId]
      ? plate(markFor(lesson.lessonId), "lcover__pl") : "";
    /* Ilustrado: Vesper ya está pintado en la lámina del mundo */
    var catInPlate = !coverPlate && !pxOn() && ilOn() && !!lwLevel();
    show('<div class="wrap">' + topbar(6) + '<div class="card center' + (coverPlate ? ' has-plate' : '') + '">'
      + (coverPlate || lessonWorldBanner(lesson.level, catInPlate ? (enUI() ? "Let's go!" : "¡Vamos!") : ""))
      + (catInPlate ? '' : mascot("welcome", line))
      + (coverPlate ? worldStamp() : '')
      + '<div class="lcard-top center-row"><span class="pill">' + esc(lesson.level) + '</span><span class="track">' + esc(lesson.track) + '</span>'
      + ((lesson.isExam || lesson.isReview || lesson.srsReview) ? '' : tipoChip(lesson)) + '</div>'
      + '<h1>' + esc(lesson.title) + '</h1>'
      + (lesson.adapted ? '<div class="adapt-badge">' + ic('sparkle') + ' ' + esc(lesson.adaptNote) + '</div>' : '')
      + '<p class="muted">' + lesson.exercises.length + T(' ejercicios', ' exercises') + ' &middot; +' + (lesson.xpReward || 0) + ' XP</p>'
      + '<button class="btn btn-gold" id="start">' + T('Empezar', 'Start') + '</button></div></div>');
    byId("start").onclick = renderExplanation;
  }

  /* ============================================================
     EL DUELO — el examen del Guardián se juega como pelea de jefe.

     La regla de siempre (pass% para vencerlo) traducida a vida:
       · el Guardián aguanta `need` golpes = aciertos que exige el pass%;
       · Vesper aguanta `lives` = errores que aún dejan aprobar + 1.
     En cuanto uno de los dos cae, la pelea termina: con need aciertos
     ya está aprobado, y con lives errores ya no se puede. Por eso el
     resultado se califica sobre lo contestado (renderFeedback): el
     veredicto es el mismo que habría dado el examen completo.
     El estado se DERIVA de results[], así reintentar lo reinicia solo.
     ============================================================ */
  var BOSS_LINES = {
    A1: { intro: "Nadie cruza este umbral sin saber decir quién es. ¿Tú sí?", hurt: "¡Uf! Esa sí la sabías.", hit: "Esa no. Mi farol sigue encendido.", low: "Mi farol… se apaga…", win: "Pasa. Este hogar ya es tuyo.", lose: "Vuelve cuando tu inglés tenga más luz." },
    A2: { intro: "El sendero es largo. ¿Tienes piernas para él?", hurt: "Buen paso. No me lo esperaba.", hit: "Tropezaste. El camino no perdona.", low: "Me… desvío…", win: "El sendero es tuyo. Sigue caminando.", lose: "Descansa y vuelve. El camino espera." },
    B1: { intro: "From up here I see your mistakes before you make them.", hurt: "I didn't see that one coming.", hit: "I saw that one coming from miles away.", low: "My horizon… is getting cloudy…", win: "Look far: the horizon is yours now.", lose: "You can't see as far as I can. Yet." },
    B2: { intro: "Every floor of this tower is a rule. Are you climbing?", hurt: "One floor down.", hit: "You slipped on the stairs.", low: "The tower… is shaking…", win: "I proclaim your name from the top.", lose: "The tower still stands. So do you: come back." },
    C1: { intro: "The stars aren't given to just anyone.", hurt: "You shine brighter than I expected.", hit: "One star less for you.", low: "My sky… is going dark…", win: "The heavens recognise you.", lose: "You still need more sky. Come back tonight." },
    C2: { intro: "You've come far. Prove you deserve to stay.", hurt: "Impressive. Again.", hit: "A sovereign forgives no imprecision.", low: "Could it be… that you know more than I do?", win: "Take the crown. The knowledge is yours.", lose: "The throne is still taken. For now." }
  };
  function bossLine(k) { var L = BOSS_LINES[lesson.bossLevel] || BOSS_LINES.A1; return L[k] || ""; }
  function battleState() {
    var total = lesson.exercises.length, pass = bossMeta(lesson.bossLevel).pass;
    var need = Math.max(1, Math.ceil(total * pass / 100 - 1e-9));
    var lives = Math.max(1, total - need + 1), hits = 0, misses = 0, i;
    for (i = 0; i < results.length; i++) { if (results[i] === true) hits++; else if (results[i] === false) misses++; }
    return { total: total, need: need, lives: lives, hits: hits, misses: misses,
      over: hits >= need ? "win" : (misses >= lives ? "lose" : "") };
  }
  var HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.3 0 5.5 3.1 4.2 6.6-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>';
  function duelHearts(b) {
    var h = "", i;
    for (i = 0; i < b.lives; i++) h += '<i class="dh-heart' + (i >= b.lives - b.misses ? " lost" : "") + '">' + HEART_SVG + '</i>';
    return h;
  }
  function duelSay(b) {
    if (exIdx === 0) return bossLine("intro");
    if (b.need - b.hits <= 1) return bossLine("low");
    return results[exIdx - 1] ? bossLine("hurt") : bossLine("hit");
  }
  /* la arena: HUD (corazones de Vesper · vida del Guardián) + escenario
     con el paisaje del mundo de fondo. Se pinta en cada ejercicio con el
     estado previo a contestar; battleStrike() la anima al verificar. */
  function duelHtml() {
    var lv = lesson.bossLevel, b = battleState(), t = WORLD_THEME[lv] || {}, bm = bossMeta(lv);
    var hp = Math.round(100 * (b.need - b.hits) / b.need);
    var me = currentLook();
    var bg = t.file ? 'background-image:linear-gradient(180deg,rgba(14,12,31,.2),rgba(14,12,31,.78)),url(' + t.file + ');' : "";
    var anim = guardAnimated(lv);
    guardPreload(lv);
    mePreload(me);
    return '<section class="duel" id="duel" data-lv="' + lv + '" style="' + worldVars(t) + '" aria-label="Duelo contra ' + esc(bm.name) + '">'
      + '<div class="duel-hud">'
      +   '<div class="dh dh-me"><span class="dh-nm">Vesper</span><span class="dh-hearts" role="img" aria-label="Vesper aguanta ' + (b.lives - b.misses) + ' errores más">' + duelHearts(b) + '</span></div>'
      +   '<div class="dh dh-foe"><span class="dh-nm">' + esc(bm.name) + '</span>'
      +     '<span class="dh-hp" role="img" aria-label="Al guardián le quedan ' + (b.need - b.hits) + ' golpes"><i style="width:' + hp + '%"></i><b>' + (b.need - b.hits) + '</b></span></div>'
      + '</div>'
      + '<div class="duel-stage" style="' + bg + '">'
      +   '<div class="duel-fighter duel-me' + (meAnimated(me) ? ' me-anim' : '') + '" aria-hidden="true">' + meImg(me) + '</div>'
      +   '<div class="duel-bolt" aria-hidden="true"></div><div class="duel-wave" aria-hidden="true"></div>'
      +   '<div class="duel-fighter duel-foe' + (anim ? ' g-anim' : '') + '" aria-hidden="true">' + bossPortrait(lv, true) + '</div>'
      +   '<p class="duel-say" aria-hidden="true">' + esc(duelSay(b)) + '</p>'
      +   '<div class="duel-dmg" aria-hidden="true"></div><div class="duel-stamp" aria-hidden="true"></div>'
      + '</div></section>';
  }
  /* el golpe: lo dispara setVerifyNext (el punto común de los 11 renderers).
     struckAt evita que un renderer que verifique dos veces golpee dos veces. */
  var struckAt = -1;
  function battleStrike() {
    if (!lesson || !lesson.isBoss || struckAt === exIdx || typeof results[exIdx] !== "boolean") return;
    struckAt = exIdx;
    var d = byId("duel"); if (!d) return;
    var ok = results[exIdx], b = battleState(), rm = reduceMotion();
    var q = function (sel) { return d.querySelector(sel); };
    var say = q(".duel-say"), dmg = q(".duel-dmg"), stamp = q(".duel-stamp");
    var foeImg = q(".duel-foe img[data-anim]"), lv = lesson.bossLevel;
    var meEl = q(".duel-me img[data-anim]"), pel = currentLook().pelaje;
    d.classList.remove("strike-me", "strike-foe");
    void d.offsetWidth;                                  /* reinicia la animación */
    d.classList.add(ok ? "strike-me" : "strike-foe");
    if (ok) mePlay(meEl, pel, "attack"); else guardPlay(foeImg, lv, "attack");
    setTimeout(function () {
      if (ok) guardPlay(foeImg, lv, b.over === "win" ? "fall" : "hurt");
      else mePlay(meEl, pel, b.over === "lose" ? "fall" : "hurt");
      if (ok) {
        var bar = q(".dh-hp i"), num = q(".dh-hp b");
        if (bar) bar.style.width = Math.round(100 * (b.need - b.hits) / b.need) + "%";
        if (num) num.textContent = b.need - b.hits;
        if (dmg) { dmg.textContent = combo >= 2 ? T("¡Combo ×", "Combo ×") + (combo + 1) + "!" : T("¡Golpe!", "Hit!"); dmg.className = "duel-dmg on foe"; }
        sfx("combo", b.hits);
      } else {
        var hs = d.querySelectorAll(".dh-heart:not(.lost)");
        if (hs.length) hs[hs.length - 1].classList.add("lost", "breaking");
        if (dmg) { dmg.textContent = T("¡Auch!", "Ouch!"); dmg.className = "duel-dmg on me"; }
      }
      if (say) {
        say.textContent = b.over === "win" ? bossLine("win") : (b.over === "lose" ? bossLine("lose")
          : (ok ? (b.need - b.hits <= 1 ? bossLine("low") : bossLine("hurt")) : bossLine("hit")));
        say.classList.remove("pop"); void say.offsetWidth; say.classList.add("pop");
      }
      if (b.over) {
        d.classList.add(b.over === "win" ? "ko-foe" : "ko-me");
        if (stamp) stamp.textContent = b.over === "win" ? T("¡Vencido!", "Defeated!") : T("Vesper cayó", "Vesper fell");
        announce(b.over === "win" ? T("¡Guardián vencido!", "Guardian defeated!") : T("Vesper cayó. El guardián gana esta vez.", "Vesper fell. The guardian wins this time."));
        if (b.over === "win") burstConfetti(30);
      }
    }, rm ? 0 : 330);
  }

  /* "Vesper cayó en la pregunta 2 de 8: 0 golpes de los 7 que pedía" */
  function duelLoseNote(correct, answered) {
    var b = battleState();
    if (enUI()) return 'Vesper fell on question ' + answered + ' of ' + b.total + ' &middot; you landed '
      + correct + ' of the ' + b.need + ' hits needed (' + bossMeta(lesson.bossLevel).pass + '%)';
    return 'Vesper cayó en la pregunta ' + answered + ' de ' + b.total + ' &middot; acertaste '
      + correct + ' de los ' + b.need + ' golpes que pedía (' + bossMeta(lesson.bossLevel).pass + '%)';
  }
  /* portada del Guardián: un "VS" de videojuego con las reglas dichas en vida */
  function renderBossCover() {
    var lv = lesson.bossLevel, bm = bossMeta(lv), t = WORLD_THEME[lv] || {}, b = battleState(), me = currentLook();
    var bg = t.file ? 'background-image:linear-gradient(180deg,rgba(14,12,31,.3),rgba(14,12,31,.93) 62%),url(' + t.file + ');' : "";
    show('<div class="wrap">' + topbar(6) + '<div class="card center boss-cover vs-cover" style="' + worldVars(t) + bg + '">'
      + '<span class="boss-eyebrow">' + T('Examen del mundo', 'World exam') + ' &middot; ' + esc(lesson.level) + '</span>'
      + '<div class="vs-row" aria-hidden="true">'
      +   '<div class="vs-side vs-me">' + meImg(me) + '<span class="vs-nm">Vesper</span></div>'
      +   '<div class="vs-mark">VS</div>'
      +   '<div class="vs-side vs-foe">' + bossPortrait(lv, true) + '<span class="vs-nm">' + esc(t.worldName || lv) + '</span></div>'
      + '</div>'
      + '<h1>' + esc(bm.name) + '</h1>'
      + '<p class="vs-say">«' + esc(bossLine("intro")) + '»</p>'
      + '<ul class="vs-rules">'
      +   '<li><b>' + b.need + '</b><span>' + T('aciertos lo derriban', 'correct answers knock it down') + '</span></li>'
      +   '<li><b>' + b.lives + '</b><span>' + (b.lives === 1 ? T('error y Vesper cae', 'mistake and Vesper falls') : T('errores y Vesper cae', 'mistakes and Vesper falls')) + '</span></li>'
      +   '<li><b>' + b.total + '</b><span>' + T('preguntas de todo el mundo', 'questions from the whole world') + '</span></li>'
      + '</ul>'
      + '<p class="sr-only">Necesitas ' + bm.pass + '% para vencerlo y abrir el mundo siguiente.</p>'
      + '<button class="btn btn-gold" id="start">' + T('¡A pelear!', 'Fight!') + '</button>'
      + '<button class="btn btn-ghost" id="bk">' + T('Volver al mapa', 'Back to the map') + '</button></div></div>');
    /* el briefing ya está en la portada: directo a la pelea */
    byId("start").onclick = function () { exIdx = 0; results = []; renderExercise(); };
    byId("bk").onclick = function () { location.search = ""; };
  }

  /* ---------- EXPLANATION ---------- */
  /* lista en/es reutilizable (ejemplos, expresiones) */
  function enEsList(items, showEs) {
    return '<ul class="examples">' + (items || []).map(function (e) {
      return '<li><span class="en">' + esc(e.en) + '</span>'
        + (showEs && e.es ? '<span class="es">' + esc(e.es) + '</span>' : '') + '</li>';
    }).join("") + '</ul>';
  }
  /* una sección rica de lección "Aprende". Kinds: intro | regla | vocab |
     expresiones | ejemplos | errores | resumen | puente. Cualquier kind
     desconocido cae a párrafo simple (los datos nunca rompen la pantalla). */
  var APR_TITLE = { regla: "La regla", vocab: "Vocabulario clave", expresiones: "Expresiones útiles",
                    ejemplos: "Ejemplos", errores: "Errores comunes", resumen: "En resumen" };
  var APR_TITLE_EN = { regla: "The rule", vocab: "Key vocabulary", expresiones: "Useful expressions",
                       ejemplos: "Examples", errores: "Common mistakes", resumen: "In short" };
  function aprSection(s, showEs) {
    var k = s.kind || "intro";
    var ey = (k !== "intro" && k !== "puente")
      ? '<div class="apr-ey">' + esc(s.title || (enUI() ? APR_TITLE_EN[k] : APR_TITLE[k]) || "") + '</div>' : "";
    var inner;
    if (k === "regla") inner = '<div class="apr-rule">' + esc(s.body || "") + '</div>';
    else if (k === "vocab") inner = '<ul class="apr-vocab">' + (s.items || []).map(function (w) {
      return '<li><span class="en">' + esc(w.en) + '</span>'
        + (w.ipa ? '<span class="ipa">/' + esc(w.ipa) + '/</span>' : '')
        + (showEs && w.es ? '<span class="es">' + esc(w.es) + '</span>' : '') + '</li>';
    }).join("") + '</ul>';
    else if (k === "expresiones" || k === "ejemplos") inner = enEsList(s.items, showEs);
    else if (k === "errores") inner = '<ul class="apr-err">' + (s.items || []).map(function (e) {
      return '<li><span class="no">' + esc(e.no) + '</span><span class="si">' + esc(e.si) + '</span>'
        + (showEs && e.pq ? '<span class="pq">' + esc(e.pq) + '</span>' : '') + '</li>';
    }).join("") + '</ul>';
    else if (k === "resumen") inner = '<div class="apr-sum">' + esc(s.body || "") + '</div>';
    else if (k === "puente") inner = '<div class="apr-bridge">' + ic('sparkle') + esc(s.body || T("Ahora practícalo tú. ¡Vamos a los ejercicios!", "Your turn: let's practise!")) + '</div>';
    else inner = '<p class="body">' + esc(s.body || "") + '</p>';
    return '<div class="apr-sec">' + ey + inner + '</div>';
  }
  /* Aprende con secciones = el pizarrón con las patas de Vesper (módulo lazy).
     Si no carga, o con ?aprende=texto en la URL, queda la pantalla de texto. */
  function renderExplanation() {
    var ex = lesson.explanation || {}, cur = lesson;
    if (!(ex.sections && ex.sections.length) || /[?&]aprende=texto\b/.test(location.search)) return renderExplanationText();
    show('<div class="wrap pz-wrap"><div id="pz-host" aria-busy="true"></div></div>');
    need("aprende").then(function () {
      var host = byId("pz-host");
      if (lesson !== cur || !host) return;   /* ya se fue de la pantalla */
      host.removeAttribute("aria-busy");
      window.VesperAprende.mount(host, {
        lesson: lesson, T: T, back: "leccion.html",
        voice: function () { if (!_voiceCache) loadVoices(); return _bestVoice; },
        onDone: function () { exIdx = 0; results = []; renderExercise(); }
      });
      focusScreen();
    }).catch(function () { if (lesson === cur && byId("pz-host")) renderExplanationText(); });
  }
  function renderExplanationText() {
    var ex = lesson.explanation || {};
    /* mezcla de idioma: oculta el ES si eligio "Solo ingles". En B1+ esos campos
       ya son glosas en inglés (definiciones, por qué del error), así que se muestran. */
    var showEs = enUI() || !PERS || PERS.showSpanish();
    var secs = ex.sections;
    if (secs && secs.length) {
      /* lección "Aprende": páginas de enseñanza por secciones ricas */
      show('<div class="wrap">' + topbar(22) + '<div class="card">'
        + mascot(lesson.mascotState || "explaining", enUI() ? enLine("explaining") : undefined)
        + '<div class="lcard-top">' + tipoChip(lesson) + '</div>'
        + '<h2>' + esc(lesson.title) + '</h2>'
        + secs.map(function (s) { return aprSection(s, showEs); }).join("")
        + '<button class="btn btn-gold" id="cont" style="margin-top:18px">' + T('Practicar', 'Practise') + ' &rarr;</button></div></div>');
    } else {
      show('<div class="wrap">' + topbar(22) + '<div class="card">'
        + mascot(lesson.mascotState || "explaining", enUI() ? enLine("explaining") : undefined)
        + '<h2>' + T('Explicacion', 'Explanation') + '</h2><p class="body">' + esc(ex.body || "") + '</p>'
        + ((ex.examples || []).length ? enEsList(ex.examples, showEs) : '')
        + '<button class="btn btn-gold" id="cont">' + T('Continuar', 'Continue') + '</button></div></div>');
    }
    byId("cont").onclick = function () { exIdx = 0; results = []; renderExercise(); };
  }

  /* ---------- EXERCISES ---------- */
  function renderExercise() {
    /* Calificado en el servidor: cada vuelta desde la 1.ª pregunta abre un
       intento nuevo. En el jefe hay que ESPERARLO antes de pintar, porque el
       Worker decide qué preguntas tocan (examUseIds reordena la lista). */
    if (lesson.serverGraded && exIdx === 0) {
      if (lesson._runReady) lesson._runReady = false;
      else {
        examNewRun();
        if (lesson.examKind === "boss") {
          show('<div class="wrap">' + topbar(22) + '<div class="card center"><p class="muted" role="status">'
            + T("Preparando el duelo…", "Getting the duel ready…") + '</p></div></div>');
          var go = function () { lesson._runReady = true; renderExercise(); };
          lesson._att.then(go, go);
          return;
        }
      }
    }
    if (exIdx === 0) {   /* arranque/reintento: combo y reloj a cero */
      combo = 0; maxCombo = 0; runT0 = Date.now(); struckAt = -1;
      /* sin cue si el 1er ejercicio es listening: chocaría con el autoplay */
      var ex0 = lesson.exercises[0];
      if (!(ex0 && ex0.type === "listening")) sfx("start");
    }
    var total = lesson.exercises.length;
    var pct = 22 + Math.round(58 * (exIdx / total));
    var ex = lesson.exercises[exIdx];
    /* en el último ejercicio ya se baja el festejo (~150 KB, luego queda en
       caché), para que arranque en cuanto salga la pantalla; el de «perfecta»
       solo si todavía no hay errores */
    if (exIdx === total - 1 && !lesson.isBoss && !lesson.isExam) {
      reactPreload(results.indexOf(false) === -1 ? ["complete", "perfect"] : ["complete"]);
    }
    if (ex.type === "multiple_choice") renderMCQ(ex, pct, total);
    else if (ex.type === "word_order") renderWordOrder(ex, pct, total);
    else if (ex.type === "true_false") renderTrueFalse(ex, pct, total);
    else if (ex.type === "fill_blank") renderFillBlank(ex, pct, total);
    else if (ex.type === "translate" || ex.type === "type_answer") renderTranslate(ex, pct, total);
    else if (ex.type === "matching") renderMatching(ex, pct, total);
    else if (ex.type === "listening") renderListening(ex, pct, total);
    else if (ex.type === "categorize") renderCategorize(ex, pct, total);
    else if (ex.type === "reading") renderReading(ex, pct, total);
    else if (ex.type === "find_error") renderFindError(ex, pct, total);
    else if (ex.type === "speak") renderSpeak(ex, pct, total);
    else { advance(); return; }
    if (lesson.serverGraded && ex.id) examGateVerify(ex);
  }

  /* ============================================================
     EXÁMENES CALIFICADOS EN EL SERVIDOR (examen de nivel y jefes)

     vesper_level_questions.js / vesper_boss_questions.js NO traen respuestas
     (las genera _scripts/exams/split_exams.js). Al tocar "Verificar", la
     respuesta va al Worker (worker/exam_grader.js), que la califica, guarda
     la primera respuesta de cada pregunta y devuelve la clave ("reveal").
     La clave se mezcla en el ejercicio y entonces corre el renderer de
     siempre, que pinta el feedback igual que antes. La nota final la calcula
     y la guarda el Worker (/exam/finish); aquí solo queda el espejo local.
     Examen de nivel (2026-11-23): el Worker no manda ni clave ni ✓/✗, solo
     "registrada" (examRecorded); la nota y el desglose por habilidad llegan
     con /exam/finish (examAwaitResult).
     ============================================================ */
  var EXAM_API = String(window.VESPER_EXAM_API || "https://patient-feather-4364.josuemtz20.workers.dev").replace(/\/+$/, "") + "/exam/";
  function examPost(path, body) {
    return fetch(EXAM_API + path, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || T("El servidor del examen no respondió.", "The exam server did not answer.")); e.code = j.code; throw e; }
        return j;
      });
    }, function () {
      throw new Error(T("Sin conexión con el servidor del examen. Revisa tu internet y vuelve a tocar Verificar.",
                        "No connection to the exam server. Check your internet and tap Check again."));
    });
  }
  /* cada vuelta desde la primera pregunta es un intento nuevo en el servidor */
  function examNewRun() {
    lesson._att = null;
    (lesson.exercises || []).forEach(function (e) { e._graded = false; e._pending = false; });
    examAttempt().catch(function () {});   /* se abre ya, para que la 1.ª respuesta no espere */
  }
  function examAttempt() {
    if (!lesson._att) {
      /* idToken como en finish; si no hay sesión o falla, se arranca sin token (anónimo) */
      var R = window.VESPER_RESULTS, tk;
      try { tk = (R && R.idToken) ? R.idToken() : Promise.resolve(null); } catch (e) { tk = Promise.resolve(null); }
      /* Turnstile frena a los bots que cosechan el banco; sin clave da "" y sigue igual */
      var ts = (window.VesperTurnstile && window.VesperTurnstile.token) ? window.VesperTurnstile.token() : Promise.resolve("");
      var p = Promise.all([Promise.resolve(tk).catch(function () { return null; }), ts]).then(function (v) {
        var tok = v[0];
        return examPost("start", {
          turnstileToken: v[1] || undefined,
          kind: lesson.examKind, level: lesson.isBoss ? lesson.bossLevel : lesson.examLevel,
          version: window.VESPER_EXAM_VERSION || "",
          ids: lesson.exercises.map(function (e) { return e.id; }),
          idToken: tok || undefined
        });
      }).then(function (j) { if (j.ids) examUseIds(j.ids); return j.attemptId; });
      p.catch(function () { if (lesson._att === p) lesson._att = null; });
      lesson._att = p;
    }
    return lesson._att;
  }
  /* El Worker sorteó las preguntas del jefe: se pintan ESAS, en su orden.
     (Los `ids` que manda la app los ignora el Worker nuevo; con el viejo no
     llega `ids` y se queda la muestra local, como antes.) */
  function examUseIds(ids) {
    var bank = lesson.examBank || [], byIdMap = {};
    bank.forEach(function (e) { byIdMap[e.id] = e; });
    var picked = ids.map(function (id) { return byIdMap[id]; });
    if (!picked.length || picked.some(function (e) { return !e; })) {
      try { console.warn("[exam] el servidor mandó preguntas que la app no tiene; ¿versión vieja?"); } catch (e) {}
      return;
    }
    lesson.exercises = examClone(picked);
  }
  /* lee del DOM lo que el alumno eligió (los renderers lo guardan en closures) */
  function examResponse(ex) {
    function pickI(sel) { var el = document.querySelector(sel); return el ? +el.getAttribute("data-i") : null; }
    function typed(id) { var el = byId(id); return el && el.value.trim() ? { text: el.value } : null; }
    var c;
    switch (ex.type) {
      case "multiple_choice": c = pickI(".opt.sel"); return c == null ? null : { choice: c };
      case "find_error": c = pickI(".fe-seg.sel"); return c == null ? null : { choice: c };
      case "listening":
        if (Array.isArray(ex.options)) { c = pickI(".opt.sel"); return c == null ? null : { choice: c }; }
        return typed("ltype");
      case "true_false": {
        var tf = document.querySelector(".tf-btn.sel");
        return tf ? { choice: +tf.getAttribute("data-v") } : null;
      }
      case "fill_blank": return typed("blank");
      case "translate": case "type_answer": return typed("trans");
      case "word_order": {
        var words = [];
        each("#answer [data-a]", function (el) { words.push(el.textContent); });
        return words.length ? { words: words } : null;
      }
      case "reading": {
        var picks = (ex.questions || []).map(function (q, qi) { return pickI('.opt.sel[data-q="' + qi + '"]'); });
        return picks.some(function (p) { return p == null; }) ? null : { picks: picks };
      }
    }
    return null;
  }
  /* mezcla la clave EN SITIO: algunos renderers capturaron `answers` al pintar */
  function examReveal(ex, rv) {
    if (!rv) return;
    function into(dst, src) {
      Object.keys(src).forEach(function (k) {
        if (Array.isArray(dst[k]) && Array.isArray(src[k])) { dst[k].length = 0; Array.prototype.push.apply(dst[k], src[k]); }
        else dst[k] = src[k];
      });
    }
    if (ex.type === "reading" && rv.questions) {
      rv.questions.forEach(function (q, i) { if (ex.questions && ex.questions[i]) into(ex.questions[i], q); });
    } else into(ex, rv);
  }
  function examGateVerify(ex) {
    var btn = byId("verify"), orig = btn && btn.onclick;
    if (!orig) return;
    btn.onclick = function (e) {
      var self = this;
      if (ex._graded) return orig.call(self, e);
      if (ex._pending) return;
      var resp = examResponse(ex);
      if (!resp) return;
      ex._pending = true;
      var label = btn.innerHTML;
      btn.disabled = true; btn.textContent = T("Calificando…", "Checking…");
      var fb = byId("fb"); if (fb) fb.innerHTML = "";
      /* el Worker exige el idToken del dueño si el intento se abrió con sesión */
      examAttempt().then(function (att) {
        var R = window.VESPER_RESULTS, tk;
        try { tk = (R && R.idToken) ? R.idToken() : null; } catch (e) { tk = null; }
        return Promise.resolve(tk).catch(function () { return null; }).then(function (tok) {
          return examPost("answer", { attemptId: att, id: ex.id, response: resp, idToken: tok || undefined });
        });
      }).then(function (r) {
        ex._graded = true; ex._pending = false;
        btn.disabled = false; btn.innerHTML = label;
        /* examen de nivel: el Worker no manda ni la clave ni el veredicto
           (solo {recorded}); la nota llega al final. Si un Worker viejo aún
           manda `correct`, se guarda para el desglose de respaldo pero NO se
           pinta: la pantalla es la misma con uno u otro. */
        if (!r.reveal) { examRecorded(ex, typeof r.correct === "boolean" ? r.correct : null, btn); return; }
        examReveal(ex, r.reveal);
        orig.call(self, e);
        /* la calificación local (con la clave ya revelada) debe coincidir con la
           del servidor; si no, manda la del servidor, que es la que cuenta */
        if (results[exIdx] !== r.correct) {
          try { console.warn("[exam] veredicto local distinto al del servidor en " + ex.id); } catch (er) {}
          results[exIdx] = !!r.correct;
        }
      }, function (err) {
        ex._pending = false;
        btn.disabled = false; btn.innerHTML = label;
        if (fb) fb.innerHTML = '<p class="hint" role="alert">' + ic('bulb') + esc(err.message) + '</p>';
      });
    };
  }
  /* ¿examen de nivel calificado en el Worker? Ahí, al contestar, no se sabe
     si estuvo bien: results[i] queda null hasta la nota final. */
  function levelNoVerdict() {
    return !!(lesson && lesson.serverGraded && lesson.examKind === "exam");
  }
  /* Respuesta registrada (examen de nivel, 2026-11-23): ni ✓/✗ ni clave. Con
     el veredicto por pregunta, 3-4 intentos (todo A, todo B…) reconstruían la
     clave. No se llama al renderer (calificaría sin clave y pintaría una
     "correcta" falsa): se congela lo que el alumno contestó, SU respuesta
     queda marcada como elegida, hoja neutra y el botón pasa a "Siguiente". */
  function examRecorded(ex, legacyOk, btn) {
    results[exIdx] = legacyOk;   /* null con el Worker nuevo */
    each(".card .opt, .card .fe-seg, .card .tf-btn, .card .chip", function (el) {
      el.classList.add("locked"); el.setAttribute("aria-disabled", "true"); el.disabled = true;
    });
    each(".card input, .card textarea", function (el) { el.readOnly = true; });
    var fb = byId("fb");
    if (fb) {
      var cat = (window.VESPER_MASCOT && VESPER_MASCOT.render)
        ? VESPER_MASCOT.render("thinking", { size: "sm", line: false })
        : '<img class="fb-cat" src="assets/images/virtual_class_happy_cat.png" alt="">';
      fb.innerHTML = '<div class="fbbox fb-recorded">' + cat
        + '<div><b>' + T("Respuesta registrada", "Answer saved") + '</b>'
        + '<div class="muted">' + T("Tu nota llega al final del examen.", "Your score comes at the end of the exam.") + '</div></div></div>';
      /* la hoja de respuesta no tiene fondo propio sin .ok/.no: uno neutro, sin verde ni rojo */
      fb.style.background = "var(--paper)";
      fb.style.borderTopColor = "var(--line, rgba(0,0,0,.12))";
    }
    announce(T("Respuesta registrada.", "Answer saved."));
    setVerifyNext(btn, lesson.exercises.length);
    btn.onclick = function () { advance(); };
  }
  /* cierra el intento: el Worker calcula la nota y, con sesión, la guarda */
  /* Devuelve la promesa con lo que mandó el Worker. `att` opcional: el examen
     de nivel la reusa para "Reintentar" si el Worker no respondió (un segundo
     finish del mismo intento repite la nota, no la recalcula, y nunca la
     guarda dos veces: por eso también se reintenta solo, en segundo plano). */
  function examFinish(att) {
    if (!att) {
      if (!lesson.serverGraded || !lesson._att) return Promise.reject(new Error("no_attempt"));
      att = lesson._att; lesson._att = null;
    }
    var R = window.VESPER_RESULTS;
    function send() {
      var tok;
      try { tok = (R && R.idToken) ? R.idToken() : Promise.resolve(null); } catch (e) { tok = Promise.resolve(null); }
      return Promise.all([att, Promise.resolve(tok).catch(function () { return null; })]).then(function (v) {
        return examPost("finish", { attemptId: v[0], idToken: v[1] || undefined, alias: (R && R.aliasOf) ? R.aliasOf() : "" });
      });
    }
    var R2 = R, send0 = send;
    send = function () {
      var q = send0();
      q.then(function (j) { examPendingSettle(att, j); }, function (e) { examPendingSettle(att, null, e); });
      return q;
    };
    examPendingAdd(att, (R2 && R2.aliasOf) ? R2.aliasOf() : "");
    var p = send();
    examRetrySave(p, send, [3000, 12000]);
    p.then(function (j) {
      try { if (window.VESPER_DEBUG_EXAM) console.log("[exam] finish", j); } catch (e) {}
    }, function (e) { try { console.warn("[exam] finish:", e && e.message); } catch (er) {} });
    p.att = att;
    return p;
  }
  /* si la nota no quedó guardada (save_failed) o el Worker no contestó, se
     repite el mismo finish tras cada espera. Un error con `code` (caducó,
     demasiado rápido) no se reintenta. No toca la pantalla. */
  function examRetrySave(p, send, waits) {
    if (!waits.length) return;
    function again() { setTimeout(function () { examRetrySave(send(), send, waits.slice(1)); }, waits[0]); }
    p.then(function (j) { if (j && j.why === "save_failed") again(); },
           function (e) { if (!(e && e.code)) again(); });
  }
  /* Cola de cierres sin confirmar (localStorage, sobrevive a recargar o cerrar
     la pestaña). Guarda solo lo mínimo: attemptId, uid/correo de quien abrió el
     intento, alias y hora; nunca el idToken (se pide uno fresco al reintentar).
     El Worker guarda el intento 24 h y /exam/finish es idempotente. */
  var EXAM_PENDING_KEY = "vesper_exam_pending", EXAM_PENDING_TTL = 24 * 3600 * 1000;
  var examPendingDone = {};   // ids ya cerrados en esta carga (evita la carrera Add/Settle)
  function examPendingRead() {
    var out = [];
    try {
      var l = JSON.parse(localStorage.getItem(EXAM_PENDING_KEY) || "[]");
      if (Array.isArray(l)) l.forEach(function (x) {
        if (x && typeof x.id === "string" && x.uid && x.t && Date.now() - x.t < EXAM_PENDING_TTL) out.push(x);
      });
    } catch (e) {}
    return out;
  }
  function examPendingWrite(list) {
    try {
      if (list.length) localStorage.setItem(EXAM_PENDING_KEY, JSON.stringify(list));
      else localStorage.removeItem(EXAM_PENDING_KEY);
    } catch (e) {}
  }
  /* uid y correo de la sesión verificada ("" si no hay) */
  function examWho() {
    var R = window.VESPER_RESULTS, VA = window.VesperAuth;
    if (!R || !R.whenReady || !VA || !VA.initFirebase) return Promise.resolve(null);
    return R.whenReady().then(function (ok) {
      if (!ok) return null;
      return VA.initFirebase().then(function (auth) {
        var u = auth && auth.currentUser;
        return (u && u.emailVerified && u.uid) ? { uid: u.uid, email: u.email || "" } : null;
      });
    }).catch(function () { return null; });
  }
  /* se anota al cerrar (sin sesión no hay nada que guardar, no se anota) */
  function examPendingAdd(att, alias) {
    Promise.resolve(att).then(function (id) {
      if (!id) return null;
      return examWho().then(function (w) {
        if (!w) return;
        var list = examPendingRead().filter(function (x) { return x.id !== id; });
        if (examPendingDone[id]) return;            // ya se cerró mientras se averiguaba la sesión
        list.push({ id: id, uid: w.uid, alias: alias || "", t: Date.now() });
        examPendingWrite(list);
      });
    }).catch(function () {});
  }
  /* una respuesta del Worker (o error) decide si el intento sale de la cola:
     solo se queda si falló la red/servidor o el Worker dijo save_failed; guardada,
     sin sesión, ya cerrada o caducada ("expired") ya no hay nada que reintentar */
  function examPendingSettle(att, j, err) {
    /* errores pasajeros con code (unavailable, rate_limited) también se quedan;
       "expired" y "stale" (el intento es de otra versión del banco) son definitivos */
    var keep = err ? (err.code !== "expired" && err.code !== "stale") : !!(j && j.why === "save_failed");
    if (keep) return;
    Promise.resolve(att).then(function (id) {
      if (id) examPendingDone[id] = 1;
      examPendingWrite(examPendingRead().filter(function (x) { return x.id !== id; }));
    }).catch(function () {});
  }
  var examFlushing = false;
  /* reintenta la cola con la sesión de la MISMA cuenta; uno a la vez, sin bucle */
  function examPendingFlush() {
    if (examFlushing || !examPendingRead().length) return;
    examFlushing = true;
    examWho().then(function (w) {
      var R = window.VESPER_RESULTS;
      if (!w || !R) return;
      var mine = examPendingRead().filter(function (x) { return x.uid === w.uid; });
      return mine.reduce(function (chain, item) {
        return chain.then(function () {
          return Promise.resolve(R.idToken()).then(function (tok) {
            if (!tok) return;
            return examPost("finish", { attemptId: item.id, idToken: tok, alias: item.alias || "" })
              .then(function (j) { examPendingSettle(item.id, j); },
                    function (e) { examPendingSettle(item.id, null, e); });
          }).catch(function () {});
        });
      }, Promise.resolve());
    }).catch(function () {}).then(function () { examFlushing = false; });
  }
  window.addEventListener("online", examPendingFlush);
  examPendingFlush();
  /* copia profunda: revelar claves no debe tocar el banco compartido */
  function examClone(list) { return JSON.parse(JSON.stringify(list)); }
  /* la tarjeta "Tiempo" del final mide la ronda desde el primer ejercicio */
  var runT0 = 0;
  function fmtRun() {
    var secs = runT0 ? Math.max(1, Math.round((Date.now() - runT0) / 1000)) : 0;
    return Math.floor(secs / 60) + ":" + ("0" + (secs % 60)).slice(-2);
  }
  /* las tres tarjetas del final: XP · tiempo · precisión. Los números se
     cuentan hacia arriba (countUp) salvo con movimiento reducido. */
  function statTiles(xp, pct) {
    return '<div class="lc-stats' + (xp == null ? ' lc-miss' : '') + '">'
      + '<div class="lc-stat lc-xp"><span class="lc-k">XP</span><b class="lc-v"' + (xp != null ? ' data-count="' + xp + '" data-pre="+"' : '') + '>' + (xp != null ? '+' + xp : '&mdash;') + '</b></div>'
      + '<div class="lc-stat lc-time"><span class="lc-k">' + T('Tiempo', 'Time') + '</span><b class="lc-v">' + fmtRun() + '</b></div>'
      + '<div class="lc-stat lc-acc"><span class="lc-k">' + T('Precisión', 'Accuracy') + '</span><b class="lc-v" data-count="' + pct + '" data-post="%">' + pct + '%</b></div>'
      + '</div>';
  }
  function countUp() {
    if (reduceMotion()) return;
    each(".lc-v[data-count]", function (el) {
      var to = +el.getAttribute("data-count"), pre = el.getAttribute("data-pre") || "", post = el.getAttribute("data-post") || "";
      var t0 = null, dur = 700;
      function step(t) {
        if (t0 == null) t0 = t;
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = pre + Math.round(to * e) + post;
        if (k < 1) requestAnimationFrame(step);
      }
      el.textContent = pre + "0" + post;
      requestAnimationFrame(step);
    });
  }
  function advance() {
    /* punto único: results[exIdx] ya está fijado por el renderer. Actualiza combo
       y dispara un pequeño festejo cada 3 aciertos seguidos. */
    var wasOk = !!results[exIdx];
    /* examen de nivel: sin veredicto hasta el final; no es un fallo (ni
       combo, ni SRS, ni corazones) */
    if (levelNoVerdict()) { exIdx++; resumeRun(); return; }
    if (wasOk) { combo++; if (combo > maxCombo) maxCombo = combo; if (combo >= 3 && combo % 3 === 0) { burstConfetti(14); sfx("combo", combo); } }
    else combo = 0;
    /* La Forja: califica el ítem generado (Leitner propio). No toca el bloque
       SRS de abajo a propósito: como la Forja no es isBoss ni srsReview, los
       fallos también entran en VESPER_SRS.record() y se repasan gratis. */
    try {
      if (window.VESPER_FORJA && lesson.forjaIds) VESPER_FORJA.grade(lesson.forjaIds[exIdx], wasOk);
    } catch (e) {}
    /* SRS: en repaso, califica el ítem; en lecciones normales, registra el fallo. */
    try {
      if (window.VESPER_SRS) {
        if (lesson.srsReview && lesson.srsIds) VESPER_SRS.grade(lesson.srsIds[exIdx], wasOk);
        else if (!wasOk && !lesson.isBoss) VESPER_SRS.record(lesson.lessonId, lesson.exercises[exIdx], { level: lesson.level });
      }
    } catch (e) {}
    /* Vidas: un fallo resta corazón. Obligatorias salvo para quien el Worker
       deja apagarlas (inscritos, profesores, staff); ver vesper_economy.js. */
    var blocked = false;
    if (!wasOk && window.VESPER_ECONOMY && VESPER_ECONOMY.livesActive && VESPER_ECONOMY.livesActive()) {
      VESPER_ECONOMY.loseHeart();
      sfx(VESPER_ECONOMY.hearts() === 1 ? "lastheart" : "heartloss");
      if (VESPER_ECONOMY.hearts() <= 0) blocked = true;
    }
    exIdx++;
    if (blocked) { renderNoHearts(); return; }
    if (lesson.isBoss && battleState().over) { renderFeedback(); return; }
    if (exIdx < lesson.exercises.length) renderExercise(); else renderFeedback();
  }
  function resumeRun() {
    if (exIdx < lesson.exercises.length) renderExercise(); else renderFeedback();
  }
  /* Pantalla "sin vidas". Recarga con gemas o espera. */
  function renderNoHearts() {
    var E = window.VESPER_ECONOMY;
    var secs = E ? E.secsToNextHeart() : 0;
    var mins = Math.max(1, Math.ceil(secs / 60));
    var cost = 30, canBuy = E && E.croq && E.croq() >= cost;
    show('<div class="wrap">' + topbar(86) + '<div class="card center">'
      + catReact("sleepy", "incorrect", "Vesper se cansó. Una siesta y seguimos, sin prisa.")
      + '<div class="flame">' + ic('heartBroken') + '</div>'
      + '<h1>Sin energía</h1>'
      + '<p class="muted">Una vida nueva en ~' + mins + ' min &middot; ' + (E && E.croq ? E.croq() : 0) + ' croquetas</p>'
      + (canBuy ? '<button class="btn btn-gold" id="buyH">Siesta larga (30 croquetas)</button>' : '')
      + '<button class="btn btn-ghost" id="backHome">Salir al mapa</button>'
      /* solo inscritos, profesores y staff pueden apagar las vidas (lo dice el Worker) */
      + (E && E.canToggleLives && E.canToggleLives()
          ? '<p class="hint" style="margin-top:10px">Puedes desactivar el modo desafío en Configuración.</p>' : '')
      + '</div></div>');
    var bh = byId("buyH");
    if (bh) bh.onclick = function () { var r = E.buy("hearts"); if (r.ok) resumeRun(); else toast2(r.msg); };
    byId("backHome").onclick = function () { location.search = ""; };
  }
  function toast2(msg) { try { alert(msg); } catch (e) {} }
  function comboChip() {
    if (combo < 2) return "";
    return '<div class="combo-chip" role="status" aria-label="' + combo + ' aciertos seguidos">' + ic('flame') + ' <b>' + combo + '</b> ' + T('seguidas', 'in a row') + '</div>';
  }
  function econStrip() {
    var E = window.VESPER_ECONOMY; if (!E) return "";
    var ICN = window.VESPER_ICN;
    var gemIc = ICN ? ICN.gem : "";
    var html = '<span class="econ-gems"><span class="ei">' + gemIc + '</span>' + E.gems() + '</span>';
    if (E.croq) html += '<span class="econ-croq" aria-label="' + E.croq() + ' croquetas" title="Croquetas">&#128062;' + E.croq() + '</span>';
    if (E.livesActive && E.livesActive()) {
      var h = E.hearts(), mx = E.maxHearts(), hh = "", i;
      for (i = 0; i < mx; i++) hh += '<span class="ei">' + (ICN ? (i < h ? ICN.heart : ICN.heartEmpty) : "") + '</span>';
      html += '<span class="econ-hearts" aria-label="' + h + ' de ' + mx + ' vidas">' + hh + '</span>';
    }
    return '<div class="econ-strip">' + html + '</div>';
  }
  function exHeader(pct, total) {
    /* las gemas/vidas viven en la misma fila que la barra (X · barra · gemas) */
    return topbar(pct, econStrip()) + (lesson.isBoss ? duelHtml() : "") + (lesson.isForja ? forjaTag() : "") + comboChip() + exNum(total) + xTag();
  }
  /* ejercicios añadidos por injectPractice(): una etiqueta dice de dónde vienen */
  function xTag() {
    var ex = lesson && lesson.exercises && lesson.exercises[exIdx];
    if (!ex || !ex._tag) return "";
    var txt = ex._tag === "review"
      ? T("Repaso", "Review") + (ex._from ? " · " + ex._from : "")
      : T("Verbo del mundo: ponlo en su forma", "World verb: put it in the right form");
    return '<div class="x-tag x-tag--' + ex._tag + '">' + ic(ex._tag === "review" ? "rewind" : "sparkle") + '<span>' + esc(txt) + '</span></div>';
  }
  /* "Ejercicio 3 de 8" como constelación: una estrella por ejercicio que se
     enciende (oro) o se queda rota (error) — el lucero que da nombre a Vesper. */
  function exNum(total) {
    var st = "", i;
    if (total <= 16 && !levelNoVerdict()) for (i = 0; i < total; i++) {
      st += '<i class="' + (i < exIdx ? (results[i] ? "ok" : "no") : (i === exIdx ? "now" : "")) + '"></i>';
    }
    return '<div class="exnum">' + (st ? '<span class="constel" aria-hidden="true">' + st + '</span>' : '')
      + '<span>' + T('Ejercicio ', 'Exercise ') + (exIdx + 1) + T(' de ', ' of ') + total + '</span></div>';
  }
  function renderMCQ(ex, pct, total) {
    var opts = optOrder(ex.options.length).map(function (i) {
      return '<button class="opt" type="button" aria-pressed="false" data-i="' + i + '" lang="en">' + esc(ex.options[i]) + '</button>';
    }).join("");
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<h2 lang="en">' + esc(ex.question || T("Elige la opcion correcta", "Choose the correct option")) + '</h2>'
      + '<div class="opts" role="group" aria-label="Opciones de respuesta">' + opts + '</div><div id="fb"></div>'
      + '<button class="btn" id="verify" disabled aria-describedby="verify-hint">' + T('Verificar', 'Check') + '</button>'
      + '<span class="sr-only" id="verify-hint">Elige una opción para poder verificar.</span></div></div>');
    var sel = -1, done = false;
    var optEls = document.querySelectorAll(".opt");
    each(".opt", function (b) {
      b.onclick = function () {
        if (done) return;
        sel = +b.getAttribute("data-i");
        pickOne(optEls, b);
        byId("verify").disabled = false;
      };
    });
    byId("verify").onclick = function () {
      if (done) { advance(); return; }
      done = true;
      var ok = sel === ex.correctIndex;
      lockChoices(optEls,
        function (el) { return +el.getAttribute("data-i") === ex.correctIndex; },
        function (el) { return +el.getAttribute("data-i") === sel; });
      results[exIdx] = ok;
      byId("fb").innerHTML = feedbackBox(ok, ex.explanation || "", T("Era: ", "Answer: ") + ex.options[ex.correctIndex]);
      announceResult(ok, ok ? "" : T("La respuesta era ", "The answer was ") + ex.options[ex.correctIndex]);
      setVerifyNext(this, total);
    };
  }

  /* ---------- FIND THE ERROR (TOEFL: written expression) ----------
     Oracion partida en `segments`: las cadenas son texto fijo; los objetos
     {u:"..."} son las partes subrayadas (candidatas A, B, C, D...). El
     alumno toca la subrayada con el error. `correctIndex` apunta al orden
     de la candidata erronea; `correction` (opcional) muestra el arreglo. */
  function renderFindError(ex, pct, total) {
    var letters = ["A", "B", "C", "D", "E", "F"];
    var ci = 0;
    var html = (ex.segments || []).map(function (seg) {
      if (typeof seg === "string") return esc(seg);
      var i = ci++;
      return '<button class="fe-seg" data-i="' + i + '" aria-label="Opcion ' + letters[i] + ': ' + esc(seg.u) + '">'
        + '<sup class="fe-lab" aria-hidden="true">' + letters[i] + '</sup>' + esc(seg.u) + '</button>';
    }).join("");
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<h2>' + esc(ex.question || T("Encuentra el error", "Find the mistake")) + '</h2>'
      + '<p class="hint">' + ic('bulb') + '' + esc(ex.hint || T("Toca la parte subrayada que contiene el error gramatical.", "Tap the underlined part that contains the mistake.")) + '</p>'
      + '<div class="fe-sentence">' + html + '</div><div id="fb"></div>'
      + '<button class="btn" id="verify" disabled>' + T('Verificar', 'Check') + '</button></div></div>');
    var sel = -1, done = false;
    var segEls = document.querySelectorAll(".fe-seg");
    each(".fe-seg", function (b) {
      b.onclick = function () {
        if (done) return;
        sel = +b.getAttribute("data-i");
        for (var x = 0; x < segEls.length; x++) segEls[x].classList.remove("sel");
        b.classList.add("sel");
        byId("verify").disabled = false;
      };
    });
    byId("verify").onclick = function () {
      if (done) { advance(); return; }
      done = true;
      var ok = sel === ex.correctIndex;
      for (var x = 0; x < segEls.length; x++) {
        var i = +segEls[x].getAttribute("data-i");
        segEls[x].classList.add("locked");
        if (i === ex.correctIndex) segEls[x].classList.add("correct");
        if (i === sel && !ok) segEls[x].classList.add("wrong");
      }
      results[exIdx] = ok;
      var fix = ex.correction ? (T("Corrección: ", "Correction: ") + ex.correction) : "";
      var detail = ex.explanation ? (ex.explanation + (fix ? " — " + fix : "")) : fix;
      byId("fb").innerHTML = feedbackBox(ok, detail, T("El error estaba en la opción ", "The mistake was in option ") + letters[ex.correctIndex] + ".");
      setVerifyNext(this, total);
    };
  }

  function renderWordOrder(ex, pct, total) {
    var bank = shuffle(ex.words.slice(), ex.correctOrder).map(function (t) { return { t: t }; });
    var answer = [];
    var done = false;
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<h2>' + T('Ordena las palabras', 'Put the words in order') + '</h2>'
      + (ex.hint ? '<p class="hint">' + ic('bulb') + '' + esc(ex.hint) + '</p>' : '')
      + '<div class="answer" id="answer" aria-label="Tu respuesta"></div>'
      + '<div class="bank" id="bank"></div><div id="fb"></div>'
      + '<button class="btn" id="verify" disabled>' + T('Verificar', 'Check') + '</button></div></div>');

    function draw() {
      var ans = byId("answer"), bk = byId("bank");
      ans.innerHTML = answer.length
        ? answer.map(function (w, i) { return '<button class="chip placed' + (w.cls || "") + '" data-a="' + i + '">' + esc(w.t) + '</button>'; }).join("")
        : '<span class="ph">' + T('Toca las palabras en orden...', 'Tap the words in order...') + '</span>';
      bk.innerHTML = bank.map(function (w, i) { return '<button class="chip" data-b="' + i + '">' + esc(w.t) + '</button>'; }).join("");
      if (!done) {
        each("#answer [data-a]", function (c) { c.onclick = function () { var i = +c.getAttribute("data-a"); bank.push(answer[i]); answer.splice(i, 1); draw(); }; });
        each("#bank [data-b]", function (c) { c.onclick = function () { var i = +c.getAttribute("data-b"); answer.push(bank[i]); bank.splice(i, 1); draw(); }; });
      }
      byId("verify").disabled = done ? false : (answer.length !== ex.words.length);
    }
    draw();

    byId("verify").onclick = function () {
      if (done) { advance(); return; }
      done = true;
      var ok = true;
      for (var i = 0; i < answer.length; i++) {
        if (answer[i].t === ex.correctOrder[i]) answer[i].cls = " correct";
        else { answer[i].cls = " wrong"; ok = false; }
      }
      results[exIdx] = ok;
      draw();
      byId("fb").innerHTML = feedbackBox(ok, "", T("Orden correcto: ", "Correct order: ") + ex.correctOrder.join(" "));
      setVerifyNext(this, total);
    };
  }

  /* ---------- shared helpers for typed/new activities ---------- */
  function norm(s) {
    return ("" + (s == null ? "" : s)).toLowerCase()
      .replace(/[’‘'`]/g, "")
      .replace(/[.,!?;:¿¡"]/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  /* --- Voz natural: elige la mejor voz neural disponible en el dispositivo --- */
  var _voiceCache = null, _bestVoice = null;
  function loadVoices() {
    try {
      if (!window.speechSynthesis) return [];
      _voiceCache = speechSynthesis.getVoices() || [];
      _bestVoice = pickBestVoice(_voiceCache);
      return _voiceCache;
    } catch (e) { return []; }
  }
  /* Acento neutral: se busca SOLO inglés de EE. UU. antes que cualquier otra variante.
     Antes la comparación era /en-?US/ y Android (y la app de Play, que es una TWA)
     reporta "en_US" con guion bajo: no coincidía y se caía a en[0], que podía ser
     inglés de India, Australia o Nigeria. Ahora el idioma se normaliza primero. */
  var NOVELTY_VOICES = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|princess|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley)\b/i;
  function vLang(v) { return String((v && v.lang) || "").replace(/_/g, "-").toLowerCase(); }
  function pickBestVoice(voices) {
    if (!voices || !voices.length) return null;
    var en = voices.filter(function (v) { return /^en(-|$)/.test(vLang(v)) && !NOVELTY_VOICES.test(v.name || ""); });
    if (!en.length) return null;   // sin voces en inglés: que el navegador use lang="en-US"
    var tiers = [
      /\b(natural|neural)\b|microsoft .*online/i,                        // neuronales (Edge, Windows 11)
      /google us english/i,                                                // Chrome escritorio
      /\b(samantha|ava|allison|susan|nathan|tom|evan|joelle|zoe|noelle)\b/i, // Apple, voces de EE. UU.
      /\b(aria|jenny|guy|michelle|ana|christopher|eric|roger|steffan)\b/i,  // Microsoft en-US
      /./                                                                  // cualquier otra en-US
    ];
    var groups = [
      en.filter(function (v) { return vLang(v) === "en-us"; }),
      en.filter(function (v) { return vLang(v) === "en-ca"; }),  // canadiense: muy cercano al neutral
      en.filter(function (v) { return vLang(v) === "en-gb"; }),  // británico estándar antes que otras variantes
      en
    ];
    for (var g = 0; g < groups.length; g++) {
      var list = groups[g];
      if (!list.length) continue;
      for (var t = 0; t < tiers.length; t++) {
        var m = list.filter(function (v) { return tiers[t].test(v.name || "") || tiers[t].test(v.voiceURI || ""); });
        if (!m.length) continue;
        var local = m.filter(function (v) { return v.localService; });   // offline primero: sin cortes ni demoras
        return (t === 0 ? m[0] : (local[0] || m[0]));
      }
    }
    return en[0];
  }
  if (window.speechSynthesis) {
    loadVoices();
    try { speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {}
  }
  function speak(text, audioPath, rate) {
    if (audioPath) {
      try {
        var a = new Audio(audioPath);
        a.playbackRate = rate ? Math.max(0.5, Math.min(1, rate / 0.92)) : 1;
        a.play().catch(function () { speakTTS(text, rate); });
        a.onerror = function () { speakTTS(text, rate); };
        return;
      } catch (e) { /* cae a TTS */ }
    }
    speakTTS(text, rate);
  }
  function speakTTS(text, rate) {
    try {
      if (window.speechSynthesis) {
        if (!_voiceCache) loadVoices();
        var u = new SpeechSynthesisUtterance(text);
        if (_bestVoice) { u.voice = _bestVoice; u.lang = (_bestVoice.lang || "en-US").replace(/_/g, "-"); }
        else { u.lang = "en-US"; }
        u.rate = rate || 0.92; u.pitch = 1;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      }
    } catch (e) {}
  }
  function setVerifyNext(btn, total) {
    var over = "";
    if (lesson && lesson.isBoss) { battleStrike(); over = battleState().over; }
    btn.textContent = over === "win" ? T("¡Reclamar la victoria!", "Claim victory!") : (over ? T("Ver resultados", "See results") : ((exIdx + 1 < total) ? T("Siguiente", "Next") : T("Ver resultados", "See results")));
  }

  /* ============================================================
     SEMÁNTICA COMPARTIDA DE LOS EJERCICIOS

     Las opciones eran <button class="opt"> cuyo único estado era una
     clase CSS: quien usa lector de pantalla no oía que había elegido
     una opción, ni cuál era la correcta al verificar — el resultado
     se comunicaba SOLO por color. Estos tres helpers lo arreglan de
     una vez para todos los renderers.
     ============================================================ */

  /* selección exclusiva dentro de un grupo (elegir != confirmar, por eso
     aria-pressed de botón y no radio: no cambiamos el modelo de teclado) */
  function pickOne(els, chosen) {
    for (var i = 0; i < els.length; i++) {
      var on = els[i] === chosen;
      els[i].classList.toggle("sel", on);
      els[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  /* tras verificar: congela el grupo y dice en palabras qué fue cada opción */
  function lockChoices(els, isCorrectFn, isChosenFn) {
    for (var i = 0; i < els.length; i++) {
      var el = els[i], good = isCorrectFn(el, i), mine = isChosenFn(el, i);
      el.classList.add("locked");
      el.setAttribute("aria-disabled", "true");
      if (good) el.classList.add("correct");
      if (mine && !good) el.classList.add("wrong");
      var tag = good ? "Respuesta correcta" : (mine ? "Tu respuesta, incorrecta" : null);
      if (tag) el.insertAdjacentHTML("beforeend", '<span class="sr-only"> (' + tag + ')</span>');
    }
  }

  /* el veredicto, dicho en voz alta para quien no ve el color */
  function announceResult(ok, detail) {
    announce((ok ? T("Correcto. ", "Correct. ") : T("Incorrecto. ", "Incorrect. ")) + (detail || ""));
  }

  /* ---------- SPEAKING (reconocimiento de voz) ----------
     ex: { text: "frase en inglés a decir", es: "traducción/pista", audio?: <ruta del mp3> }
     Usa Web Speech API (SpeechRecognition). Si no hay soporte, degrada a
     "escucha y repite" con autoevaluación honesta. */
  function levDist(a, b) {
    var m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      for (j = 0; j <= n; j++) prev[j] = cur[j];
    }
    return prev[n];
  }
  function speechSim(said, target) {
    var a = norm(said), b = norm(target);
    if (!a || !b) return 0;
    return 1 - levDist(a, b) / Math.max(a.length, b.length);
  }
  function renderSpeak(ex, pct, total) {
    var target = ex.text || ex.answer || ex.prompt || "";
    var showEs = (!PERS || PERS.showSpanish()) && ex.es;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<h2>' + T('Dilo en voz alta', 'Say it out loud') + '</h2>'
      + '<div class="speak-target"><span class="en">' + esc(target) + '</span>'
      + (showEs ? '<span class="es">' + esc(ex.es) + '</span>' : '') + '</div>'
      + '<div class="speak-row">'
      + '<button class="btn btn-ghost" id="hear">' + ic('speaker') + ' ' + T('Escuchar', 'Listen') + '</button>'
      + '<button class="btn btn-ghost" id="slow">' + ic('rewind') + ' ' + T('Más lento', 'Slower') + '</button></div>'
      + (SR
          ? '<button class="btn mic-btn" id="mic">' + ic('mic') + ' ' + T('Toca y habla', 'Tap and speak') + '</button><div class="heard" id="heard"></div>'
          : '<p class="hint">' + ic('bulb') + T('Tu navegador no reconoce voz. Escucha y repite en voz alta; luego confírmalo tú.', "Your browser can't recognise speech. Listen, repeat it out loud, then confirm it yourself.") + '</p>')
      + '<div id="fb"></div>'
      + '<button class="btn" id="verify"' + (SR ? ' disabled' : '') + '>' + (SR ? T('Verificar', 'Check') : T('Lo dije bien', 'I said it right')) + '</button>'
      + (SR ? '<button class="btn btn-ghost" id="skip">' + T('No puedo hablar ahora', "I can't speak now") + '</button>' : '')
      + '</div></div>');
    byId("hear").onclick = function () { speak(target, ex.audio, 0.92); };
    byId("slow").onclick = function () { speak(target, ex.audio, 0.62); };

    var done = false, ok = false;
    function settle(result, heardTxt) {
      if (done) return; done = true;
      ok = result;
      results[exIdx] = ok;
      var h = byId("heard");
      if (h && heardTxt != null) h.innerHTML = '<span class="muted">' + T('Te escuché:', 'I heard:') + '</span> “' + esc(heardTxt) + '”';
      byId("fb").innerHTML = feedbackBox(ok, ex.explanation || (T("Modelo: ", "Model: ") + target), T("Inténtalo: ", "Try: ") + target);
      var v = byId("verify"); v.disabled = false;
      setVerifyNext(v, total);
      v.onclick = function () { advance(); };
      var mic = byId("mic"); if (mic) { mic.disabled = true; mic.classList.remove("rec"); }
      var sk = byId("skip"); if (sk) sk.style.display = "none";
    }

    if (SR) {
      var rec = null, listening = false;
      byId("mic").onclick = function () {
        if (done || listening) return;
        try {
          rec = new SR(); rec.lang = "en-US"; rec.interimResults = false; rec.maxAlternatives = 3;
        } catch (e) { settle(false, null); return; }
        listening = true; this.classList.add("rec"); this.textContent = "Escuchando…";
        var self = this;
        rec.onresult = function (e2) {
          var best = "", bestSim = 0, r = e2.results[0], k;
          for (k = 0; k < r.length; k++) {
            var s = speechSim(r[k].transcript, target);
            if (s > bestSim) { bestSim = s; best = r[k].transcript; }
          }
          settle(bestSim >= 0.7, best);
        };
        rec.onerror = function () { listening = false; self.classList.remove("rec"); self.innerHTML = ic('mic') + ' Reintentar'; };
        rec.onend = function () { listening = false; if (!done) { self.classList.remove("rec"); self.innerHTML = ic('mic') + ' Reintentar'; } };
        try { rec.start(); } catch (e) { settle(false, null); }
      };
      byId("skip").onclick = function () { settle(true, null); };   /* sin penalizar: autoevaluación honesta */
      byId("verify").onclick = function () { if (done) advance(); };
    } else {
      /* sin reconocimiento: autoevaluación */
      byId("verify").onclick = function () { settle(true, null); byId("verify").onclick = function () { advance(); }; };
    }
  }

  /* ---------- TRUE / FALSE ---------- */
  function renderTrueFalse(ex, pct, total) {
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<h2>' + T('Verdadero o falso?', 'True or false?') + '</h2>'
      + '<div class="statement" lang="en">' + esc(ex.statement) + '</div>'
      + '<div class="tf-row" role="group" aria-label="Verdadero o falso">'
      + '<button class="tf-btn" type="button" aria-pressed="false" data-v="1">' + T('Verdadero', 'True') + '</button>'
      + '<button class="tf-btn" type="button" aria-pressed="false" data-v="0">' + T('Falso', 'False') + '</button></div>'
      + '<div id="fb"></div><button class="btn" id="verify" disabled aria-describedby="verify-hint">' + T('Verificar', 'Check') + '</button>'
      + '<span class="sr-only" id="verify-hint">Elige verdadero o falso para poder verificar.</span></div></div>');
    var sel = -1, done = false;
    var btns = document.querySelectorAll(".tf-btn");
    each(".tf-btn", function (b) {
      b.onclick = function () {
        if (done) return;
        sel = +b.getAttribute("data-v");
        pickOne(btns, b);
        byId("verify").disabled = false;
      };
    });
    byId("verify").onclick = function () {
      if (done) { advance(); return; }
      done = true;
      var ok = (sel === 1) === (!!ex.answer);
      lockChoices(btns,
        function (el) { return (+el.getAttribute("data-v") === 1) === (!!ex.answer); },
        function (el) { return +el.getAttribute("data-v") === sel; });
      results[exIdx] = ok;
      byId("fb").innerHTML = feedbackBox(ok, ex.explanation || "", T("Respuesta: ", "Answer: ") + (ex.answer ? T("Verdadero", "True") : T("Falso", "False")));
      announceResult(ok, ok ? "" : T("Era ", "It was ") + (ex.answer ? T("verdadero", "true") : T("falso", "false")));
      setVerifyNext(this, total);
    };
  }

  /* ---------- FILL IN THE BLANK ---------- */
  function renderFillBlank(ex, pct, total) {
    var parts = ("" + (ex.sentence || "___")).split("___");
    var answers = ex.answers || (ex.answer != null ? [ex.answer] : []);
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<h2>' + T('Completa la frase', 'Complete the sentence') + '</h2>'
      + (ex.hint ? '<p class="hint">' + ic('bulb') + '' + esc(ex.hint) + '</p>' : '')
      + '<p class="fb-sentence">' + esc(parts[0])
      + '<input id="blank" class="type-input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="text"> '
      + esc(parts.slice(1).join("___")) + '</p>'
      + '<div id="fb"></div><button class="btn" id="verify" disabled>' + T('Verificar', 'Check') + '</button></div></div>');
    var done = false, inp = byId("blank");
    inp.oninput = function () { byId("verify").disabled = !inp.value.trim(); };
    inp.onkeydown = function (e) { if (e.key === "Enter" && !byId("verify").disabled) byId("verify").click(); };
    inp.focus();
    byId("verify").onclick = function () {
      if (done) { advance(); return; }
      done = true; inp.disabled = true;
      var val = norm(inp.value);
      var ok = answers.some(function (a) { return norm(a) === val; });
      inp.classList.add(ok ? "correct" : "wrong");
      results[exIdx] = ok;
      byId("fb").innerHTML = feedbackBox(ok, ex.explanation || "", T("Respuesta: ", "Answer: ") + (answers[0] || ""));
      setVerifyNext(this, total);
    };
  }

  /* ---------- TRANSLATE / TYPE ANSWER ---------- */
  function renderTranslate(ex, pct, total) {
    var answers = ex.answers || [];
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<h2>' + T('Tu turno', 'Your turn') + '</h2><p class="body">' + esc(ex.prompt || T("Traduce la frase", "Write the sentence")) + '</p>'
      + '<input id="trans" class="type-input" placeholder="' + T('Escribe en ingles...', 'Write in English...') + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">'
      + '<div id="fb"></div><button class="btn" id="verify" disabled>' + T('Verificar', 'Check') + '</button></div></div>');
    var done = false, inp = byId("trans");
    inp.oninput = function () { byId("verify").disabled = !inp.value.trim(); };
    inp.onkeydown = function (e) { if (e.key === "Enter" && !byId("verify").disabled) byId("verify").click(); };
    inp.focus();
    byId("verify").onclick = function () {
      if (done) { advance(); return; }
      done = true; inp.disabled = true;
      var val = norm(inp.value);
      var ok = answers.some(function (a) { return norm(a) === val; });
      inp.classList.add(ok ? "correct" : "wrong");
      results[exIdx] = ok;
      byId("fb").innerHTML = feedbackBox(ok, ex.explanation || "", T("Sugerencia: ", "Model answer: ") + (answers[0] || ""));
      setVerifyNext(this, total);
    };
  }

  /* ---------- MATCHING ---------- */
  function renderMatching(ex, pct, total) {
    var pairs = ex.pairs || [];
    var lefts = pairs.map(function (p, i) { return { t: p.l, p: i }; });
    var rights = shuffle(pairs.map(function (p, i) { return { t: p.r, p: i }; }));
    var leftHtml = lefts.map(function (o) { return '<button class="match-item" data-side="l" data-p="' + o.p + '">' + esc(o.t) + '</button>'; }).join("");
    var rightHtml = rights.map(function (o) { return '<button class="match-item" data-side="r" data-p="' + o.p + '">' + esc(o.t) + '</button>'; }).join("");
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<h2>' + T('Emparejar', 'Match') + '</h2>'
      + '<p class="hint">' + ic('bulb') + '' + esc(ex.instruction || T("Toca una palabra y luego su pareja.", "Tap a word and then its match.")) + '</p>'
      + '<div class="match-cols"><div>' + leftHtml + '</div><div>' + rightHtml + '</div></div>'
      + '<div id="fb"></div><button class="btn" id="verify" disabled>' + T('Empareja todo', 'Match them all') + '</button></div></div>');
    var selEl = null, matched = 0, errors = 0, done = false;
    function clearSel() { if (selEl) selEl.classList.remove("sel"); selEl = null; }
    each(".match-item", function (b) {
      b.onclick = function () {
        if (done || b.classList.contains("done")) return;
        var side = b.getAttribute("data-side");
        if (side === "l") {
          if (selEl && selEl.getAttribute("data-side") === "l") clearSel();
          selEl = b; b.classList.add("sel"); return;
        }
        if (!selEl) { return; }
        var lp = +selEl.getAttribute("data-p"), rp = +b.getAttribute("data-p");
        if (lp === rp) {
          selEl.classList.remove("sel"); selEl.classList.add("done"); b.classList.add("done");
          selEl = null; matched++;
          if (matched < pairs.length) sfx("pair");   /* el último lo celebra feedbackBox */
          if (matched === pairs.length) {
            done = true;
            results[exIdx] = errors === 0;
            byId("fb").innerHTML = feedbackBox(errors === 0, "", T("Lo lograste con " + errors + " intento(s) de mas.", "Done, with " + errors + " extra attempt(s)."));
            var v = byId("verify"); v.disabled = false; setVerifyNext(v, total);
          }
        } else {
          errors++; sfx("miss");
          var bad = b; bad.classList.add("bad"); var ls = selEl; if (ls) ls.classList.add("bad");
          clearSel();
          setTimeout(function () { bad.classList.remove("bad"); if (ls) ls.classList.remove("bad"); }, 420);
        }
      };
    });
    byId("verify").onclick = function () { if (done) advance(); };
  }

  /* ---------- LISTENING ---------- */
  function renderListening(ex, pct, total) {
    var hasOpts = Array.isArray(ex.options);
    var qHtml;
    if (hasOpts) {
      qHtml = '<p class="body">' + esc(ex.question || T("Que escuchaste?", "What did you hear?")) + '</p>'
        + '<div class="opts">' + optOrder(ex.options.length).map(function (i) { return '<button class="opt" data-i="' + i + '">' + esc(ex.options[i]) + '</button>'; }).join("") + '</div>';
    } else {
      qHtml = '<p class="body">' + esc(ex.question || T("Escribe lo que escuchaste", "Write what you heard")) + '</p>'
        + '<input id="ltype" class="type-input" placeholder="' + T('Escribe en ingles...', 'Write in English...') + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">';
    }
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<h2>' + T('Escucha', 'Listen') + '</h2>'
      + '<div class="listen-controls"><button class="listen-play" id="play"><span class="ic">' + ic('speaker') + '</span> ' + T('Reproducir', 'Play') + '</button>'
      + '<button class="listen-slow" id="playslow">' + ic('rewind') + ' ' + T('Más lento', 'Slower') + '</button></div>'
      + '<div class="listen-note">' + T('Toca para escuchar. Puedes repetir las veces que quieras.', 'Tap to listen. You can replay it as many times as you like.') + '</div>'
      + qHtml + '<div id="fb"></div><button class="btn" id="verify" disabled>' + T('Verificar', 'Check') + '</button></div></div>');
    byId("play").onclick = function () { speak(ex.text, ex.audio); };
    byId("playslow").onclick = function () { speak(ex.text, ex.audio, 0.62); };
    /* autoplay del audio si la preferencia está activa (Configuración → Sonido) */
    if (!window.VESPER_PREFS || VESPER_PREFS.autoplayEnabled()) {
      setTimeout(function () { try { speak(ex.text, ex.audio); } catch (e) {} }, 350);
    }
    var done = false;
    if (hasOpts) {
      var sel = -1, optEls = document.querySelectorAll(".opt");
      each(".opt", function (b) {
        b.onclick = function () {
          if (done) return;
          sel = +b.getAttribute("data-i");
          for (var x = 0; x < optEls.length; x++) optEls[x].classList.remove("sel");
          b.classList.add("sel"); byId("verify").disabled = false;
        };
      });
      byId("verify").onclick = function () {
        if (done) { advance(); return; }
        done = true;
        var ok = sel === ex.correctIndex;
        for (var x = 0; x < optEls.length; x++) {
          var i = +optEls[x].getAttribute("data-i"); optEls[x].classList.add("locked");
          if (i === ex.correctIndex) optEls[x].classList.add("correct");
          if (i === sel && !ok) optEls[x].classList.add("wrong");
        }
        results[exIdx] = ok;
        byId("fb").innerHTML = feedbackBox(ok, ex.explanation || "", T("Era: ", "Answer: ") + ex.options[ex.correctIndex]);
        setVerifyNext(this, total);
      };
    } else {
      var answers = ex.answers || [ex.text];
      var inp = byId("ltype");
      inp.oninput = function () { byId("verify").disabled = !inp.value.trim(); };
      inp.onkeydown = function (e) { if (e.key === "Enter" && !byId("verify").disabled) byId("verify").click(); };
      byId("verify").onclick = function () {
        if (done) { advance(); return; }
        done = true; inp.disabled = true;
        var val = norm(inp.value);
        var ok = answers.some(function (a) { return norm(a) === val; });
        inp.classList.add(ok ? "correct" : "wrong");
        results[exIdx] = ok;
        byId("fb").innerHTML = feedbackBox(ok, "", T("Era: ", "It was: ") + (ex.text || answers[0] || ""));
        setVerifyNext(this, total);
      };
    }
  }

  /* ---------- CATEGORIZE ---------- */
  function renderCategorize(ex, pct, total) {
    var buckets = ex.buckets || [];
    var items = (ex.items || []).map(function (it, i) { return { t: it.t, bucket: it.bucket, i: i, at: null }; });
    var sel = null, done = false;
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<h2>' + T('Clasifica', 'Sort') + '</h2>'
      + '<p class="hint">' + ic('bulb') + '' + esc(ex.instruction || T("Toca una palabra y luego su grupo.", "Tap a word and then its group.")) + '</p>'
      + '<div class="cat-pool" id="pool"></div>'
      + '<div class="cat-buckets" id="buckets"></div>'
      + '<div id="fb"></div><button class="btn" id="verify" disabled>' + T('Verificar', 'Check') + '</button></div></div>');

    function tk(it, cls) { return '<button class="cat-tk' + (cls || "") + '" data-i="' + it.i + '">' + esc(it.t) + '</button>'; }
    function draw() {
      var pool = byId("pool"), bx = byId("buckets");
      var loose = items.filter(function (o) { return o.at === null; });
      pool.innerHTML = loose.length ? loose.map(function (o) { return tk(o, sel === o.i ? " sel" : ""); }).join("")
        : '<span class="muted" style="font-size:.85rem">' + T('Todo clasificado ', 'All sorted ') + ic('checkCircle') + '</span>';
      bx.innerHTML = buckets.map(function (b) {
        var inside = items.filter(function (o) { return o.at === b.id; }).map(function (o) { return tk(o, o.cls || ""); }).join("");
        return '<div class="cat-bucket' + (sel !== null ? " active" : "") + '" data-b="' + b.id + '"><h4>' + esc(b.label) + '</h4>' + inside + '</div>';
      }).join("");
      if (!done) {
        each("#pool [data-i]", function (c) { c.onclick = function () { var i = +c.getAttribute("data-i"); sel = (sel === i ? null : i); draw(); }; });
        each(".cat-bucket [data-i]", function (c) { c.onclick = function () { var i = +c.getAttribute("data-i"); items[i].at = null; sel = i; draw(); }; });
        each("#buckets [data-b]", function (c) { c.onclick = function () { if (sel === null) return; items[sel].at = c.getAttribute("data-b"); sel = null; draw(); }; });
      }
      byId("verify").disabled = done ? false : items.some(function (o) { return o.at === null; });
    }
    draw();
    byId("verify").onclick = function () {
      if (done) { advance(); return; }
      done = true; sel = null;
      var ok = true;
      items.forEach(function (o) { if (o.at === o.bucket) o.cls = " correct"; else { o.cls = " wrong"; ok = false; } });
      draw();
      results[exIdx] = ok;
      byId("fb").innerHTML = feedbackBox(ok, "", T("Revisa los que estan en rojo.", "Check the ones in red."));
      setVerifyNext(this, total);
    };
  }

  /* ---------- READING (pasaje + preguntas de comprension) ---------- */
  function renderReading(ex, pct, total) {
    var qs2 = ex.questions || [];
    var paras = Array.isArray(ex.passage) ? ex.passage : ("" + (ex.passage || "")).split(/\n{2,}|\n/);
    var passageHtml = paras.filter(function (p) { return ("" + p).trim(); })
      .map(function (p) { return '<p>' + esc(p) + '</p>'; }).join("");
    var qHtml = qs2.map(function (q, qi) {
      var opts = optOrder((q.options || []).length).map(function (i) {
        return '<button class="opt" data-q="' + qi + '" data-i="' + i + '">' + esc(q.options[i]) + '</button>';
      }).join("");
      return '<div class="rq" data-qwrap="' + qi + '">'
        + '<div class="rq-num">' + T('Pregunta ', 'Question ') + (qi + 1) + T(' de ', ' of ') + qs2.length + '</div>'
        + '<div class="rq-q">' + esc(q.q || T("Elige la opcion correcta", "Choose the correct option")) + '</div>'
        + '<div class="opts">' + opts + '</div><div class="rq-fb" id="rfb-' + qi + '"></div></div>';
    }).join("");
    show('<div class="wrap">' + exHeader(pct, total) + '<div class="card">'
      + '<span class="read-tag">' + ic('book') + ' ' + T('Lectura', 'Reading') + '</span>'
      + (ex.title ? '<h2>' + esc(ex.title) + '</h2>' : '<h2>' + T('Lee y responde', 'Read and answer') + '</h2>')
      + '<div class="passage">' + passageHtml + '</div>'
      + qHtml + '<div id="fb"></div>'
      + '<button class="btn" id="verify" disabled>' + T('Verificar', 'Check') + '</button></div></div>');

    var picks = qs2.map(function () { return -1; });
    var done = false;
    each(".opt", function (b) {
      b.onclick = function () {
        if (done) return;
        var qi = +b.getAttribute("data-q"), i = +b.getAttribute("data-i");
        picks[qi] = i;
        var group = document.querySelectorAll('.opt[data-q="' + qi + '"]');
        for (var x = 0; x < group.length; x++) group[x].classList.remove("sel");
        b.classList.add("sel");
        byId("verify").disabled = picks.some(function (p) { return p < 0; });
      };
    });
    byId("verify").onclick = function () {
      if (done) { advance(); return; }
      done = true;
      var allOk = true;
      qs2.forEach(function (q, qi) {
        var group = document.querySelectorAll('.opt[data-q="' + qi + '"]');
        var ok = picks[qi] === q.correctIndex;
        if (!ok) allOk = false;
        for (var x = 0; x < group.length; x++) {
          var i = +group[x].getAttribute("data-i");
          group[x].classList.add("locked");
          if (i === q.correctIndex) group[x].classList.add("correct");
          if (i === picks[qi] && !ok) group[x].classList.add("wrong");
        }
        byId("rfb-" + qi).innerHTML = feedbackBox(ok, q.explanation || "", T("Era: ", "Answer: ") + (q.options[q.correctIndex] || ""));
      });
      results[exIdx] = allOk;
      setVerifyNext(this, total);
    };
  }

  /* ---------- FEEDBACK / XP ---------- */
  var lastPerfect = false, masteryUnlocked = false;
  var PASS_PCT = 70;
  /* Detalle por pregunta para el registro central de calificaciones:
     texto + tipo + acierto. Reusa lesson.exercises[] + results[]. */
  function examDetail() {
    return (lesson.exercises || []).slice(0, lesson.isBoss ? results.length : undefined).map(function (ex, i) {
      ex = ex || {};
      var q = ex.question || ex.sentence || ex.statement || ex.prompt || ex.title
              || (ex.words ? ex.words.join(" ") : "") || "";
      return { q: q, type: ex.type || "", skill: ex.skill || "", correct: !!results[i] };
    });
  }

  function renderFeedback() {
    /* el duelo puede terminar antes, pero el % se calcula sobre TODAS las preguntas
       del intento (igual que el Worker): un 7/8 temprano es 88 %, no 100 %. El
       aprobado sigue siendo coherente: need = ceil(total*pass%), y el duelo se
       gana justo al llegar a need aciertos. */
    var total = lesson.exercises.length;
    var answered = Math.max(1, Math.min(total, results.length));
    var correct = results.filter(Boolean).length;
    var pct = Math.round(100 * correct / Math.max(1, total));
    var perfect = correct === total;
    lastPerfect = perfect;
    if (lesson.isBoss) { renderBossResult(correct, total, pct, answered); return; }
    if (lesson.isExam) { renderExamResult(correct, total, pct); return; }
    if (lesson.isForja) { renderForjaResult(correct, total, pct); return; }
    /* Lecciones normales: hay que acertar >=70% para superarlas, ganar XP y
       desbloquear la siguiente. Por debajo se ofrece reintentar (no completa).
       Los repasos ("boss") conservan su lógica propia (>=80% = maestría). */
    if (!lesson.isReview && !lesson.srsReview && pct < PASS_PCT) { renderRetry(correct, total, pct); return; }
    var baseXp = Math.max(5, Math.round((lesson.xpReward || 0) * correct / Math.max(1, total)));
    /* bonus por mejor combo de la sesión: +5% por cada acierto seguido sobre 2, tope +50% */
    var comboBonus = maxCombo >= 3 ? Math.round(baseXp * Math.min(0.5, (maxCombo - 2) * 0.05)) : 0;
    earnedXp = baseXp + comboBonus;
    /* boost de XP comprado en la tienda (un solo uso) */
    var boost = (window.VESPER_ECONOMY && VESPER_ECONOMY.consumeXpBoost) ? VESPER_ECONOMY.consumeXpBoost() : 0;
    if (boost > 1) earnedXp = Math.round(earnedXp * boost);
    track("lesson_complete", { id: lesson.lessonId, level: lesson.level, pct: pct, type: lesson.srsReview ? "srs" : (lesson.isReview ? "review" : "lesson") });
    /* toda lección superada se celebra; la perfecta, con más */
    if (perfect) { burstConfetti(44); sfx("fanfare"); } else { burstConfetti(22); sfx("complete"); }
    if (PATH && PATH.setScore && lesson.lessonId) PATH.setScore(lesson.lessonId, pct);
    /* Registro central de la calificación de la lección (solo superadas, para
       no llenar el panel de intentos abandonados). No debe romper la pantalla.
       Los exámenes de nivel se registran aparte, en renderExamResult. */
    try {
      if (window.VESPER_RESULTS) VESPER_RESULTS.record({
        examType: "lesson", examId: lesson.lessonId, level: lesson.level,
        score: correct, total: total, percent: pct,
        threshold: PASS_PCT, passed: pct >= PASS_PCT, detail: examDetail()
      });
    } catch (e) {}
    /* repaso aprobado (>=80%) -> desbloquea maestría de la destreza */
    masteryUnlocked = false;
    if (lesson.isReview && pct >= 80 && P && P.unlock) {
      masteryUnlocked = P.unlock("master:" + lesson.reviewLevel + ":" + lesson.reviewSkill);
    }
    var head = lesson.srsReview
      ? T("Repaso completado", "Review complete")
      : (lesson.isReview
          ? (pct >= 80 ? T("¡Repaso superado!", "Review passed!") : T("Sigue practicando", "Keep practising"))
          : (perfect ? T("¡Lección perfecta!", "Perfect lesson!") : T("¡Lección completada!", "Lesson complete!")));
    var cheer = perfect ? T("Ni un solo error. Brillas.", "Not a single mistake. You shine.") : T("Un paso más en tu camino.", "One more step on your path.");
    show('<div class="wrap lc-done">' + topbar(100) + '<div class="card center">'
      + catReact(perfect ? "perfect" : "complete", (perfect || (lesson.isReview && pct >= 80)) ? "milestone" : "correct", cheer)
      + worldStamp()
      + '<h1 class="lc-title">' + head + '</h1>'
      + statTiles(earnedXp, pct)
      + (comboBonus > 0 ? '<div class="xp-bonus">' + ic('flame') + ' +' + comboBonus + T(' XP por ', ' XP for ') + maxCombo + T(' seguidas', ' in a row') + '</div>' : '')
      + '<p class="muted">' + correct + T(' de ', ' of ') + total + T(' correctos', ' correct') + '</p>'
      + '<p class="lc-league" id="lcLeague" hidden></p>'
      + '<button class="btn btn-gold" id="cont">' + T('Continuar', 'Continue') + '</button></div></div>');
    countUp();
    byId("cont").onclick = renderStreak;
    leagueResultLine(earnedXp);
  }
  /* "+45 XP · vas 4º en Liga Plata" bajo el resultado, SIN red: la liga
     simulada o la foto de la división que el cajón ya cargó en esta pestaña
     (VESPER_LEAGUE.projection). Si no hay dato fiable, no sale nada. */
  function leagueResultLine(xp) {
    if (!xp) return;
    need("league").then(function () {
      var el = byId("lcLeague"), LG = window.VESPER_LEAGUE;
      if (!el || !LG || !LG.projection) return;
      var pr = null;
      try { pr = LG.projection(xp); } catch (e) {}
      if (!pr || !pr.rank) return;
      el.textContent = "+" + xp + " XP · vas " + pr.rank + "º en " + pr.tier.name + (pr.mode === "local" ? " (práctica)" : "");
      el.hidden = false;
    }, function () {});
  }

  /* No alcanzó el umbral: no cuenta como superada (sin XP ni desbloqueo).
     Ofrece reintentar la misma lección desde el primer ejercicio. */
  function renderRetry(correct, total, pct) {
    sfx("fail");
    show('<div class="wrap lc-done">' + topbar(86) + '<div class="card center">'
      + catReact("oops", "incorrect", T("¡Casi! Repasa y vuelve a intentarlo.", "Almost! Review it and try again."))
      + worldStamp()
      + '<h1 class="lc-title">' + T('Te faltó poco', 'So close') + '</h1>'
      + statTiles(null, pct)
      + '<p class="muted">' + correct + T(' de ', ' of ') + total + T(' correctos &middot; necesitas ', ' correct &middot; you need ') + PASS_PCT + T('% para continuar', '% to continue') + '</p>'
      + '<button class="btn btn-gold" id="retry">' + T('Reintentar', 'Try again') + '</button>'
      + '<button class="btn btn-ghost" id="backHome">' + T('Ver todas las lecciones', 'See all lessons') + '</button></div></div>');
    byId("retry").onclick = function () { track("lesson_retry", { id: lesson.lessonId, level: lesson.level, pct: pct }); exIdx = 0; results = []; earnedXp = 0; renderExercise(); };
    byId("backHome").onclick = function () { location.search = ""; };
  }

  /* ---------- RESULTADO DEL JEFE (victoria / derrota) ---------- */
  function renderBossResult(correct, total, pct, answered) {
    var bm = bossMeta(lesson.bossLevel);
    /* Registro central del intento (aprobado o reprobado) para el panel del
       profesor. Nunca debe romper la pantalla de resultado. */
    try {
      if (window.VESPER_RESULTS) VESPER_RESULTS.record({
        examType: "boss", examId: lesson.lessonId, level: lesson.bossLevel,
        score: correct, total: total, percent: pct,
        threshold: bm.pass, passed: pct >= bm.pass, detail: examDetail(),
        /* con banco, la nota de la nube la escribe el Worker (examFinish) */
        cloud: !lesson.serverGraded
      });
    } catch (e) {}
    if (lesson.serverGraded) examFinish().then(null, function () {});
    if (pct < bm.pass) {
      earnedXp = 0;
      track("boss_fail", { level: lesson.bossLevel, pct: pct });
      sfx("fail");
      show('<div class="wrap">' + topbar(86) + '<div class="card center">'
        + '<div class="boss-emblem boss-gloat" aria-hidden="true">' + bossPortrait(lesson.bossLevel) + '<span class="duel-seal lose">' + T('Ganó él', 'It won') + '</span></div>'
        + '<p class="vs-say">«' + esc(bossLine("lose")) + '»</p>'
        + '<h1 class="lc-title">' + T('Esta vez no', 'Not this time') + '</h1>'
        + '<p class="muted">' + duelLoseNote(correct, answered) + '</p>'
        + mascot("incorrect", T("Lo vi todo. La próxima lo tumbamos juntos.", "I saw it all. Next time we'll beat it together."), "sm")
        + '<button class="btn btn-gold" id="retry">' + T('Revancha', 'Rematch') + '</button>'
        + '<button class="btn btn-ghost" id="backHome">' + T('Ver lecciones', 'See lessons') + '</button></div></div>');
      byId("retry").onclick = function () { track("boss_retry", { level: lesson.bossLevel, pct: pct }); exIdx = 0; results = []; earnedXp = 0; renderBossCover(); };
      byId("backHome").onclick = function () { location.search = ""; };
      return;
    }
    earnedXp = Math.max(20, lesson.xpReward || 60);
    track("boss_win", { level: lesson.bossLevel, pct: pct });
    sfx("fanfare");
    if (PATH && PATH.setScore) PATH.setScore(lesson.lessonId, pct);
    if (P && P.passBoss) P.passBoss(lesson.bossLevel, pct);
    var idxLv = PATH.LEVELS.indexOf(lesson.bossLevel);
    var nextLv = (idxLv >= 0 && idxLv + 1 < PATH.LEVELS.length) ? PATH.LEVELS[idxLv + 1] : null;
    var unlockHtml = nextLv
      ? '<div class="boss-unlock">' + ic('unlock') + T(' ¡Mundo ', ' World ') + nextLv + T(' desbloqueado!', ' unlocked!') + '</div>'
      : '<div class="boss-unlock">' + ic('crown') + T(' ¡Has dominado el último mundo!', " You've mastered the last world!") + '</div>';
    show('<div class="wrap lc-done">' + topbar(100) + '<div class="card center">'
      + '<div class="boss-emblem boss-beaten" aria-hidden="true">' + bossPortrait(lesson.bossLevel) + '<span class="duel-seal">' + T('Vencido', 'Defeated') + '</span></div>'
      + '<p class="vs-say">«' + esc(bossLine("win")) + '»</p>'
      + '<h1 class="lc-title">' + T('¡Guardián vencido!', 'Guardian defeated!') + '</h1>'
      + statTiles(earnedXp, pct)
      + '<p class="muted">' + correct + T(' de ', ' of ') + total + T(' golpes acertados', ' hits landed') + '</p>'
      + unlockHtml
      + placementCard("leccion-boss-" + lesson.bossLevel, {
          title: "Vas en serio. ¿Lo llevas a una clase real?",
          sub: "Examen de nivel gratis + un profesor que te lleve a hablar."
        })
      + '<button class="btn btn-gold" id="cont">Continuar</button></div></div>');
    bindCta();
    countUp();
    byId("cont").onclick = renderStreak;
  }

  /* ---------- RESULTADO DEL EXAMEN DE NIVEL (aprobado / reprobado) ----------
     Calificación PRELIMINAR automática: veredicto claro + desglose por destreza.
     Registra el intento (siempre) y, si aprueba, otorga XP y continúa la racha;
     si reprueba, ofrece reintentar sin XP. */
  /* En el examen calificado por el Worker la app NO sabe la nota (al contestar
     solo oye "registrada"): la pide con /exam/finish y la pinta al volver. Si
     el Worker no responde, se queda en una pantalla con "Reintentar" que
     repite el MISMO cierre (el intento vive 24 h en el servidor). */
  function renderExamResult(correct, total, pct) {
    if (!lesson.serverGraded) {
      paintExamResult(correct, total, pct, null, localSkillSplit(), examDetail(), true);
      return;
    }
    examAwaitResult(examFinish());
  }
  function examAwaitResult(p) {
    show('<div class="wrap">' + topbar(92) + '<div class="card center">'
      + mascot("thinking", T("Estoy revisando tus respuestas…", "I'm checking your answers…"))
      + '<p class="muted" role="status">' + T("Calculando tu nota…", "Working out your score…") + '</p></div></div>');
    p.then(function (j) {
      /* intento con preguntas sin contestar (solo pasa si se cierra a mano): el
         Worker no da nota (2026-11-25) */
      if (j && j.incomplete) { paintExamIncomplete(j); return; }
      var total = isFinite(j.total) && j.total > 0 ? +j.total : lesson.exercises.length;
      var correct = isFinite(j.score) ? +j.score : 0;
      var pct = isFinite(j.percent) ? +j.percent : Math.round(100 * correct / Math.max(1, total));
      /* Desde 2026-11-25 (opción A) el Worker ya no manda el desglose: el
         alumno ve su nota y su nivel, y el desglose lo ve su profesor. Un
         Worker viejo todavía manda bySkill y se pinta. Sin él, null (no se
         cuenta en local: aquí results[] no sabe qué estuvo bien). */
      paintExamResult(correct, total, pct, j, serverSkillSplit(j), [], false);
    }, function (err) {
      var att = p && p.att;
      show('<div class="wrap">' + topbar(92) + '<div class="card center">'
        + mascot("incorrect", T("No pude traer tu nota.", "I couldn't get your score."))
        + '<p class="hint" role="alert">' + ic('bulb') + esc(!att
            ? T("El examen se cerró sin conexión con el servidor.", "The exam closed without a connection to the server.")
            : (err && err.code) ? err.message   /* p. ej. "El examen caducó." */
            : T("No pude hablar con el servidor del examen. Revisa tu internet y toca Reintentar.",
                "I couldn't reach the exam server. Check your internet and tap Try again.")) + '</p>'
        + (att ? '<button class="btn btn-gold" id="again">' + T('Reintentar', 'Try again') + '</button>' : '')
        + '<button class="btn ' + (att ? 'btn-ghost' : 'btn-gold') + '" id="redo">' + T('Volver a hacer el examen', 'Retake the exam') + '</button>'
        + '<button class="btn btn-ghost" id="backHome">' + T('Ver lecciones', 'See lessons') + '</button></div></div>');
      var ag = byId("again");
      if (ag) ag.onclick = function () { examAwaitResult(examFinish(att)); };
      byId("redo").onclick = function () { exIdx = 0; results = []; earnedXp = 0; renderExercise(); };
      byId("backHome").onclick = function () { location.search = ""; };
    });
  }
  /* desglose {skill: {c, t}} — del Worker (bySkill), o del `detail` de un
     Worker viejo; null si no trae ninguno */
  function serverSkillSplit(j) {
    var out = {}, any = false;
    if (j && j.bySkill && typeof j.bySkill === "object") {
      Object.keys(j.bySkill).forEach(function (s) {
        var b = j.bySkill[s] || {};
        if (!isFinite(b.total) || b.total <= 0) return;
        out[s] = { c: Math.max(0, +b.correct || 0), t: +b.total }; any = true;
      });
      return any ? out : null;
    }
    if (j && j.detail && j.detail.length) {
      j.detail.forEach(function (d) {
        var s = (d && d.skill) || "otro";
        if (!out[s]) out[s] = { c: 0, t: 0 };
        out[s].t++; if (d && d.correct) out[s].c++; any = true;
      });
      return any ? out : null;
    }
    return null;
  }
  function paintExamIncomplete(j) {
    show('<div class="wrap">' + topbar(92) + '<div class="card center">'
      + mascot("thinking", T("Faltaron preguntas por contestar.", "Some questions weren't answered."))
      + '<h1 class="lc-title">' + T("Examen incompleto", "Exam not finished") + '</h1>'
      + '<p class="muted">' + T("Contestaste ", "You answered ") + (+j.answered || 0) + T(" de ", " of ") + (+j.total || lesson.exercises.length)
      + T(". Para tener nota hay que contestarlas todas.", ". To get a score you need to answer them all.") + '</p>'
      + '<button class="btn btn-gold" id="redo">' + T('Volver a hacer el examen', 'Retake the exam') + '</button>'
      + '<button class="btn btn-ghost" id="backHome">' + T('Ver lecciones', 'See lessons') + '</button></div></div>');
    byId("redo").onclick = function () { exIdx = 0; results = []; earnedXp = 0; renderExercise(); };
    byId("backHome").onclick = function () { location.search = ""; };
  }
  function localSkillSplit() {
    var bySkill = {};
    (lesson.exercises || []).forEach(function (ex, i) {
      var sk = (ex && ex.skill) || "otro";
      if (!bySkill[sk]) bySkill[sk] = { c: 0, t: 0 };
      bySkill[sk].t++; if (results[i]) bySkill[sk].c++;
    });
    return bySkill;
  }
  function paintExamResult(correct, total, pct, srv, bySkill, detail, cloud) {
    var pass = (srv && isFinite(srv.threshold) && srv.threshold > 0) ? +srv.threshold : (lesson.examPass || PASS_PCT);
    var passed = (srv && typeof srv.passed === "boolean") ? srv.passed : pct >= pass;
    lastPerfect = (correct === total);
    earnedXp = passed ? Math.max(20, Math.round((lesson.xpReward || 60) * correct / Math.max(1, total))) : 0;
    track("exam_complete", { level: lesson.examLevel, pct: pct, passed: passed });
    if (PATH && PATH.setScore && lesson.lessonId) PATH.setScore(lesson.lessonId, pct);
    /* registro central (siempre, aprobado o reprobado). Con Worker el espejo
       local va sin detalle por pregunta: la app ya no lo sabe. */
    try {
      if (window.VESPER_RESULTS) VESPER_RESULTS.record({
        examType: "exam", examId: "exam:" + lesson.examLevel, level: lesson.level,
        score: correct, total: total, percent: pct,
        threshold: pass, passed: passed, detail: detail || [],
        cloud: false   /* la nota de la nube la escribe el Worker; las reglas niegan examType "exam" desde aquí */
      });
    } catch (e) {}
    var SK_LABEL = enUI()
      ? { grammar: "Grammar", vocab: "Vocabulary", use: "Use of English", reading: "Reading", listening: "Listening", otro: "Other" }
      : { grammar: "Gramática", vocab: "Vocabulario", use: "Uso del inglés", reading: "Lectura", listening: "Listening", otro: "Otros" };
    var rows = !bySkill ? "" : ["grammar", "vocab", "use", "reading", "listening", "otro"].filter(function (s) { return bySkill[s]; }).map(function (s) {
      var b = bySkill[s], p = Math.round(100 * b.c / Math.max(1, b.t));
      return '<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 2px;border-bottom:1px solid var(--line,#ece7da);font-size:.9rem">'
        + '<span>' + SK_LABEL[s] + '</span><span style="color:var(--muted,#6b6b76)"><b style="color:var(--ink,#1B1B2F)">' + b.c + '/' + b.t + '</b> &middot; ' + p + '%</span></div>';
    }).join("");
    var verdict = passed ? T("Aprobado", "Passed") : T("Reprobado", "Not passed");
    var vStyle = passed
      ? "background:#e7f4ec;color:#2d7a4f;border:2px solid #2d7a4f"
      : "background:#f7e7e7;color:#b03a3a;border:2px solid #b03a3a";
    if (passed) { burstConfetti(40); sfx("fanfare"); } else { sfx("fail"); }
    show('<div class="wrap">' + topbar(92) + '<div class="card center">'
      + mascot(passed ? "milestone" : "incorrect", passed ? T("¡Examen de nivel aprobado!", "Level exam passed!") : T("Aún no alcanzas el nivel. ¡Sigue practicando!", "You're not at this level yet. Keep practising!"))
      + '<div style="display:inline-block;margin:6px auto 4px;padding:8px 22px;border-radius:999px;font:800 1.05rem/1 Inter,system-ui,sans-serif;letter-spacing:1.5px;text-transform:uppercase;' + vStyle + '">' + verdict + '</div>'
      + '<h1>' + pct + '%</h1>'
      + '<p class="muted">' + correct + T(' de ', ' of ') + total + T(' correctos &middot; necesitas ', ' correct &middot; you need ') + pass + T('% para aprobar', '% to pass') + '</p>'
      + '<div class="xpbar"><div class="xpfill" style="width:' + pct + '%' + (passed ? '' : ';background:var(--error)') + '"></div></div>'
      + (passed ? '<div class="xp-bonus" style="margin-top:8px">' + ic('flame') + ' +' + earnedXp + ' XP</div>' : '')
      + (rows
        ? '<div style="margin:16px auto 4px;text-align:left;max-width:300px">'
          + '<div style="font:700 .72rem/1 Inter,system-ui,sans-serif;letter-spacing:1px;text-transform:uppercase;color:var(--muted,#6b6b76);margin-bottom:4px">' + T('Desglose por destreza', 'Breakdown by skill') + '</div>'
          + rows + '</div>'
        /* sin desglose (opción A, 2026-11-25): el nivel y una línea */
        : '<div style="margin:16px auto 4px;max-width:300px;padding:10px 14px;border:1px solid var(--line,#ece7da);border-radius:12px">'
          + '<div style="font:700 .72rem/1 Inter,system-ui,sans-serif;letter-spacing:1px;text-transform:uppercase;color:var(--muted,#6b6b76)">' + T('Examen de nivel', 'Level exam') + '</div>'
          + '<div style="font:800 1.4rem/1.2 Inter,system-ui,sans-serif;color:var(--ink,#1B1B2F);margin:4px 0 6px">' + esc(lesson.examLevel || lesson.level || "") + '</div>'
          + '<div class="muted" style="font-size:.86rem">' + T('Tu profesor verá en qué destrezas reforzar.', 'Your teacher will see which skills to work on.') + '</div></div>')
      + '<p class="muted" style="font-size:.76rem;margin-top:12px">' + T('Resultado preliminar automático. Tu profesor puede confirmarlo con una evaluación oral.', 'Preliminary automatic result. Your teacher can confirm it with an oral assessment.') + '</p>'
      + (passed
          ? '<button class="btn btn-gold" id="cont">' + T('Continuar', 'Continue') + '</button>'
          : '<button class="btn btn-gold" id="retry">' + T('Reintentar examen', 'Retake the exam') + '</button><button class="btn btn-ghost" id="backHome">' + T('Ver lecciones', 'See lessons') + '</button>')
      + '</div></div>');
    if (passed) {
      byId("cont").onclick = renderStreak;
    } else {
      byId("retry").onclick = function () { track("exam_retry", { level: lesson.examLevel, pct: pct }); exIdx = 0; results = []; earnedXp = 0; renderExercise(); };
      byId("backHome").onclick = function () { location.search = ""; };
    }
  }

  /* ---------- STREAK ---------- */
  function renderStreak() {
    var info = P ? P.completeLesson(lesson.lessonId, earnedXp, { perfect: lastPerfect, combo: maxCombo })
                 : { streak: 1, xp: earnedXp, milestone: false, shields: 0, newAchievements: [], dailyGoal: null };
    /* premio de gemas por avanzar (economía): proporcional al XP + extra por lección perfecta */
    var gemReward = 0;
    try {
      if (window.VESPER_ECONOMY && VESPER_ECONOMY.award) {
        gemReward = Math.max(1, Math.round((earnedXp || 0) / 10)) + (lastPerfect ? 5 : 0) + (info.milestone ? 10 : 0);
        VESPER_ECONOMY.award(gemReward);
      }
    } catch (e) {}
    /* croquetas (economía C): 10 por lección, +5 la primera del día (+10 % con rascador) */
    var croqReward = 0;
    try {
      if (window.VESPER_ECONOMY && VESPER_ECONOMY.awardCroq && (earnedXp || 0) > 0) {   /* sin XP (repetición vacía) no hay croquetas */
        croqReward = 10 + (info.isNewDay ? 5 : 0);
        if (VESPER_ECONOMY.owns && VESPER_ECONOMY.owns("rascador")) croqReward = Math.ceil(croqReward * 1.1);
        VESPER_ECONOMY.awardCroq(10 + (info.isNewDay ? 5 : 0));
      }
    } catch (e) {}
    /* liga semanal: tu XP real cuenta para el ranking */
    leagueAddXp(earnedXp || 0);
    var grid = P ? P.weekGrid() : [];
    var hasNext = lesson.nextLessonId && L[lesson.nextLessonId];

    /* meta diaria */
    var dg = info.dailyGoal, goalHtml = "";
    if (dg) {
      var gp = Math.min(100, Math.round(100 * dg.progress / Math.max(1, dg.target)));
      goalHtml = '<div class="goal-card' + (dg.met ? ' met' : '') + '">' + ic('target') + ' Meta diaria '
        + '<b>' + Math.min(dg.progress, dg.target) + '/' + dg.target + '</b>'
        + '<div class="goal-bar"><i style="width:' + gp + '%"></i></div>'
        + (dg.met ? '<span class="goal-done">¡Meta cumplida! ' + ic('sparkle') + '</span>' : '<span class="muted" style="font-size:.82rem">Te falta ' + Math.max(0, dg.target - dg.progress) + '</span>')
        + '</div>';
    }

    /* logros recién desbloqueados (incluye maestría de repaso) */
    var ach = (info.newAchievements || []).slice();
    if (masteryUnlocked) ach.push("master:" + lesson.reviewLevel + ":" + lesson.reviewSkill);
    var achHtml = achPopHtml(ach);

    /* cosméticos recién desbloqueados (color/accesorio de Vesper por progreso) */
    var cosHtml = "";
    try {
      var cosNew = (window.VESPER_COSMETICS && VESPER_COSMETICS.pending) ? VESPER_COSMETICS.pending() : [];
      if (cosNew.length) {
        cosHtml = '<div class="ach-pop">' + cosNew.slice(0, 4).map(function (c) {
          var lab = cosmeticLabel(c);
          return '<div class="ach-badge"><span class="ab-ic">' + lab.ic + '</span><span class="ab-tx"><b>Nuevo aspecto de Vesper</b><span>' + esc(lab.name) + '</span></span></div>';
        }).join("")
        + '<a class="cos-cta" href="configuracion.html#apariencia">Póntelo ahora &rarr;</a></div>';
        VESPER_COSMETICS.markSeen();
      }
    } catch (e) {}

    /* sonido de la pantalla de racha: escudo nuevo > logro/cosmético
       (cosHtml ya refleja los cosméticos recién desbloqueados) */
    if (info.milestone) sfx("levelup");
    else if (ach.length || cosHtml) sfx("achievement");
    else if (info.isNewDay) sfx("streak");   /* primera lección del día: la racha sumó */

    /* RACHA SALVADA (2026-11-09): Vesper con el puño en alto en un medallón
       de oro, su frase a mano, la semana como constelación y una sola tira de
       datos. Estilos en la sección "RACHA SALVADA" al final de leccion.css. */
    var streak = Math.max(1, info.streak || 1), first1 = streak === 1;
    var numFmt = function (n) { try { return Number(n || 0).toLocaleString(T("es-MX", "en-US")); } catch (e) { return String(n || 0); } };
    var LAB = T("DLMMJVS", "SMTWTFS"), WDAY = T(
      ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
      ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
    /* el hilo de la constelación va del primer día de esta racha a hoy (la
       última casilla); si la racha viene de antes de la semana, entra desde el borde */
    /* ESCUDOS (2026-11-12): un día cubierto por escudo es parte del hilo (lleva
       el escudo en vez de la estrella), así que el tramo se mide caminando
       hacia atrás desde hoy, no restando la racha. */
    var n7 = grid.length || 7, run = 0, runAct = 0;
    for (var gi = n7 - 1; gi >= 0 && grid[gi]; gi--) {
      if (grid[gi].isToday || grid[gi].active || grid[gi].shield) { run++; if (!grid[gi].shield) runAct++; } else break;
    }
    if (!grid.length) { run = Math.min(streak, 7); runAct = run; }
    var startIx = Math.max(0, n7 - run), fromEdge = run >= n7 && streak > runAct;
    var usedSh = info.shieldsUsed || 0;
    var x0 = fromEdge ? 0 : (startIx + 0.5) / n7 * 100, x1 = (n7 - 0.5) / n7 * 100;
    var thread = (grid.length && x1 - x0 > 1) ? '<div class="rs-thread" style="left:' + x0.toFixed(2) + '%;width:' + (x1 - x0).toFixed(2) + '%"></div>' : '';
    var cells = grid.map(function (d, i) {
      var wd = 0; try { var p = String(d.key).split("-"); wd = new Date(+p[0], +p[1] - 1, +p[2]).getDay(); } catch (e) {}
      var cls = d.isToday ? "on today" : (d.active ? "on" : (d.shield ? "shield" : "off"));
      var delay = (d.active || d.shield) && !d.isToday ? ' style="animation-delay:' + (0.45 + i * 0.1).toFixed(2) + 's"' : '';
      return '<li class="rs-day ' + cls + '"><span class="rs-dot" aria-hidden="true"' + delay + '>' + (d.isToday ? RS_FLAME : (d.shield && !d.active ? RS_SHIELD : RS_STAR)) + '</span>'
        + '<span class="rs-lab" aria-hidden="true">' + (d.isToday ? T("Hoy", "Today") : LAB.charAt(wd)) + '</span>'
        + '<span class="sr-only">' + (d.isToday ? T("hoy", "today") : WDAY[wd]) + (d.active ? T(": practicaste", ": you practised") : (d.shield ? T(": te cubrió un escudo", ": a shield covered you") : "")) + '</span></li>';
    }).join("");
    /* fogata apagada por 1–2 días: 48 h para reavivarla con croquetas; sin culpa */
    var reviveHtml = "";
    if (info.revive) {
      var canRev = window.VESPER_ECONOMY && VESPER_ECONOMY.croq && VESPER_ECONOMY.croq() >= info.revive.cost;
      reviveHtml = '<div class="milestone" id="reviveBox">' + T("Tu fogata se apagó, pero Vesper la guardó. Tu mejor racha, " + (info.bestStreak || info.revive.streak) + ", no se borra.", "Your fire went out, but Vesper kept it. Your best streak, " + (info.bestStreak || info.revive.streak) + ", is safe.")
        + '<br><button class="btn btn-ghost" id="reviveBtn"' + (canRev ? '' : ' disabled') + '>' + T("Reavivar la fogata · " + info.revive.cost + " croquetas", "Relight the fire · " + info.revive.cost + " kibbles") + '</button>'
        + (canRev ? '' : '<span class="hint">' + T("Te faltan croquetas. Sigue practicando y la tienes pronto.", "Not enough kibbles yet.") + '</span>') + '</div>';
    }
    var animNum = info.isNewDay && streak > 1 && !reduceMotion();
    var unit = T(streak === 1 ? "día de racha" : "días de racha", "day streak");
    var strip = '<div class="rs-strip">'
      + '<div><b>' + RS_SHIELD + numFmt(info.shields || 0) + '</b><span>' + T("Escudos", "Shields") + '</span></div>'
      + '<div><b>' + numFmt(info.xp) + '</b><span>' + T("XP total", "Total XP") + '</span></div>'
      + (gemReward > 0 ? '<div><b>' + RS_GEM + '+' + numFmt(gemReward) + '</b><span>' + T("Gemas", "Gems") + '</span></div>' : '')
      + '</div>';

    /* 2026-12-04: en el medallón festeja el MISMO gato de la pantalla de
       resultado (su pelaje, reacción complete/perfect, una vez por blob: ver
       catReact). Sale del disco por arriba. Con «reducir movimiento» o si el
       WebP falla, vuelve el Vesper del puño de siempre (__vrsFallback). */
    var RS_STILL = "assets/images/mascot/vesper_cat_streak.webp";
    var rsKind = lastPerfect ? "perfect" : "complete", rsSrc = reactSrc(rsKind);
    var rsReact = !reduceMotion();
    var rsAlt = T(lastPerfect ? "Vesper salta de alegría por tu racha" : "Vesper festeja tu racha contigo",
                  lastPerfect ? "Vesper jumps for joy at your streak" : "Vesper celebrates your streak with you");
    var rsMedal = '<div class="rs-medal' + (rsReact ? ' rs-medal--react' : '') + '" data-kind="' + rsKind + '"><span class="rs-rays" aria-hidden="true"></span>'
      + (rsReact
        ? '<div class="rs-disc"></div><img class="rs-cat" src="' + reactUrl(rsSrc) + '" alt="' + esc(rsAlt) + '" decoding="async" onerror="window.__vrsFallback(this)">'
        : '<div class="rs-disc"><img src="' + RS_STILL + '" width="128" height="128" alt="' + esc(T("Vesper levanta el puño, orgulloso", "Vesper raises a proud fist")) + '"></div>')
      + (rsReact ? '<span class="rs-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>' : '');
    show('<div class="wrap">' + topbar(100) + '<section class="card center rs' + (reduceMotion() ? '' : ' rs-anim') + (gemReward > 0 ? '' : ' rs-2col') + '" aria-labelledby="rs-h">'
      + rsMedal
      + '<span class="rs-flame" aria-hidden="true">' + RS_FLAME + '</span></div>'
      + '<p class="rs-ey">' + (first1 ? T("Racha nueva", "New streak")
          : usedSh ? T(usedSh === 1 ? "Un escudo salvó tu racha" : usedSh + " escudos salvaron tu racha",
                       usedSh === 1 ? "A shield saved your streak" : usedSh + " shields saved your streak")
          : T("Racha salvada", "Streak saved")) + '</p>'
      + '<h1 id="rs-h"><span class="rs-num" id="rs-num" aria-hidden="true">' + (animNum ? streak - 1 : streak) + '</span>'
      + '<span class="sr-only">' + streak + ' </span>' + unit + '</h1>'
      + '<p class="rs-say">' + (first1 ? T("¡Empezaste tu racha!", "You started your streak!")
          : usedSh ? T("¡Te cuidé la racha!", "I kept your streak safe!")
          : T("¡Tu racha sigue viva!", "Your streak is alive!")) + '</p>'
      + (grid.length ? '<div class="rs-week" role="group" aria-label="' + T("Tu semana", "Your week") + '">' + thread
          + '<ol class="rs-days">' + cells + '</ol>'
          + '<p class="rs-week-note">' + T("Vuelve mañana y suma el día " + (streak + 1) + ".", "Come back tomorrow for day " + (streak + 1) + ".") + '</p></div>' : '')
      + strip
      + (croqReward > 0 ? '<p class="rs-week-note" style="margin-top:8px">' + T("+" + croqReward + " croquetas para Vesper", "+" + croqReward + " kibbles for Vesper") + '</p>' : '')
      + reviveHtml
      + (info.milestone ? '<div class="milestone">' + ic('trophy') + ' ' + T("¡Nueva manta para tu fogata! Cubre un día que no puedas practicar.", "New blanket for your fire! It covers a day you can't practise.") + '</div>' : '')
      + achHtml
      + cosHtml
      + (hasNext ? '<button class="btn btn-gold" id="nextL">' + T("Siguiente lección", "Next lesson") + ' &rarr;</button>'
                   + '<button class="btn btn-ghost" id="moreL2">' + T("Ver todas las lecciones", "See all lessons") + '</button>'
                 : '<button class="btn btn-gold" id="moreL">' + T("Ver todas las lecciones", "See all lessons") + '</button>')
      + '<p class="streak-acct rs-acct">' + T("o guarda tu progreso en todos tus dispositivos: ", "or keep your progress on all your devices: ")
      + '<a href="#" id="nudge-account">' + T("crea una cuenta", "create an account") + '</a> ' + T("(opcional)", "(optional)") + '</p>'
      /* PENDIENTE DEL DUEÑO (2026-11-09): la demo quitaba la meta diaria y la
         tarjeta del examen de nivel. Mientras decide, viven aquí, debajo de
         los botones; si dice que se van, se borra este bloque entero. */
      + '<div class="rs-extra">' + goalHtml
      + placementCard("leccion-leccion", {
          compact: true,
          title: "¿Y si lo llevas a una clase real?",
          sub: "Tu examen de nivel es gratis. Un profesor te arma el plan."
        }) + '</div>'
      + '</section></div>');
    if (animNum) setTimeout(function () { var el = byId("rs-num"); if (el) { el.textContent = streak; el.classList.add("rs-bump"); } }, 1250);
    if (info.isNewDay) setTimeout(function () { burstConfetti(26); }, 1100);
    bindCta();
    var na = byId("nudge-account"); if (na) na.onclick = function (e) { e.preventDefault(); if (window.VESPER_SYNC && VESPER_SYNC.openAuth) VESPER_SYNC.openAuth(); else location.href = "login.html"; };
    var nx = byId("nextL"); if (nx) nx.onclick = function () { location.search = "?id=" + encodeURIComponent(lesson.nextLessonId); };
    var ml = byId("moreL"); if (ml) ml.onclick = function () { location.search = ""; };
    var ml2 = byId("moreL2"); if (ml2) ml2.onclick = function () { location.search = ""; };
    var rb = byId("reviveBtn");
    if (rb) rb.onclick = function () {
      var r = P && P.reviveStreak ? P.reviveStreak() : { ok: false, msg: "No disponible ahora." };
      var box = byId("reviveBox"); if (box) box.textContent = r.msg;
      if (r.ok) { var rn = byId("rs-num"); if (rn) rn.textContent = r.streak; burstConfetti(18); }
    };
    if (ach.length) setTimeout(function () { achReveal(ach); }, 650);
  }

  /* ---------- ADAPTIVE START (warm-up + personalizacion) ---------- */
  function buildAdapted() {
    if (A && A.adaptLesson && profile) {
      lesson = A.adaptLesson(baseLesson, { session: (A.getSession ? A.getSession() : null) });
    } else {
      lesson = baseLesson;
    }
    injectSpeaking(lesson);
    injectPractice(lesson);
  }

  /* MÁS PRÁCTICA EN CADA LECCIÓN (2026-11-06). Además de sus ejercicios, cada
     lección normal suma:
       · hasta 2 de REPASO: ejercicios de lecciones YA COMPLETADAS del mismo
         mundo, de dos lecciones distintas, a mitad de la lección. Lo aprendido
         vuelve cuando ya no está fresco: así la estrella mide lo que de verdad
         sabes, no sólo lo que acabas de leer.
       · 1 VERBO DEL MUNDO: un verbo de la Sala de los verbos de su nivel, para
         ponerlo en la forma correcta dentro de su frase (si vesper_vocab_more.js
         ya llegó; el enrutador lo espera un momento antes de abrir la lección).
     Cuentan como cualquier otro ejercicio. Nunca en jefes, exámenes, repasos
     ni la Forja. Las lecciones de lectura/escucha no prestan ejercicios: sus
     preguntas dependen de un texto o un audio que aquí no se ve. */
  var REVIEW_TYPES = { multiple_choice: 1, fill_blank: 1, true_false: 1, find_error: 1, word_order: 1, translate: 1 };
  var REVIEW_CTX = /\b(text|passage|article|writer|author|speaker|audio|recording|conversation|dialogue|according|texto|lectura|di[aá]logo)\b/i;
  function reviewable(l) {
    if (!l || l.isBoss) return false;
    if (/read|listen|lectura|escucha/i.test(String(l.skill || "") + " " + String(l.track || ""))) return false;
    return !(l.exercises || []).some(function (e) { return e.type === "reading" || e.type === "listening"; });
  }
  function verbPracticeEx(lv) {
    var M = window.VESPER_VOCAB_MORE; if (!M || !M.verbs) return null;
    /* sin frases cuya respuesta es la forma base: la pista "(remember)" sería la respuesta */
    var list = (M.verbs[lv] || []).filter(function (c) { return c.ex && c.f && c.f.length === 4 && !baseIsAnswer(c, denFind(c.ex, c)); });
    if (!list.length) return null;
    var c = list[Math.floor(Math.random() * list.length)], m = denFind(c.ex, c);
    if (!m) return null;
    var base = vBase(c);
    var opts = pickOpts(m.cand, conjDistractors(c, m, c.ex), conjWrong(c, m)), s = String(c.ex);
    return { type: "multiple_choice", _tag: "verb",
      question: s.slice(0, m.start) + "___" + s.slice(m.start + m.len) + "  (" + base + ")",
      options: opts, correctIndex: opts.indexOf(m.cand),
      explanation: c.ex + (c.exEs ? " — " + c.exEs : "") + "  ·  " + base + " → "
        + vAlts(c.f[1]).join("/") + " · " + vAlts(c.f[2]).join("/") };
  }
  function injectPractice(ls) {
    try {
      if (!ls || ls._xPractice || ls.isBoss || ls.isReview || ls.srsReview || ls.isExam || ls.forjaIds) return;
      var exs = ls.exercises || [];
      if (exs.length < 3) return;
      ls._xPractice = 1;
      var lv = String(ls.level || "").toUpperCase(), rev = [];
      var comp = {};
      try { comp = (P && P.getState && P.getState().completed) || {}; } catch (e) {}
      /* firma de un ejercicio: si la lección actual ya trae uno igual, no se repite */
      var sig = function (e) {
        return String(e.question || e.statement || e.sentence || e.prompt || (e.words || []).join(" "))
          .toLowerCase().replace(/[^a-z]+/g, " ").trim();
      };
      var own = {};
      exs.forEach(function (e) { own[sig(e)] = 1; });
      var pool = [];
      ORDER.forEach(function (lid) {
        var l = L[lid];
        if (!l || lid === ls.lessonId || !comp[lid] || String(l.level || "").toUpperCase() !== lv || !reviewable(l)) return;
        (l.exercises || []).forEach(function (e) {
          if (!REVIEW_TYPES[e.type] || e.audio || own[sig(e)]) return;
          if (REVIEW_CTX.test([e.question, e.statement, e.sentence, e.prompt, e.hint].join(" "))) return;
          pool.push({ e: e, id: lid, t: l.title });
        });
      });
      shuffle(pool);
      var from = {};
      for (var i = 0; i < pool.length && rev.length < 2; i++) {
        if (from[pool[i].id]) continue;
        from[pool[i].id] = 1;
        var cp = {}, k;
        for (k in pool[i].e) if (Object.prototype.hasOwnProperty.call(pool[i].e, k)) cp[k] = pool[i].e[k];
        cp._tag = "review"; cp._from = pool[i].t;
        rev.push(cp);
      }
      var vx = verbPracticeEx(lv);
      if (!rev.length && !vx) return;
      var cut = exs[exs.length - 1].type === "speak" ? exs.length - 1 : exs.length;
      var mid = Math.ceil(cut / 2);
      ls.exercises = exs.slice(0, mid).concat(rev, exs.slice(mid, cut), vx ? [vx] : [], exs.slice(cut));
      ls.xpReward = (ls.xpReward || 0) + 2 * (rev.length + (vx ? 1 : 0));
    } catch (e) {}
  }

  /* Inserta UN ejercicio de speaking al final de las lecciones normales,
     derivado de los ejemplos de la explicación (frase en inglés + traducción).
     Siempre se puede saltar sin penalizar, así que es seguro inyectarlo.
     Se omite en jefes, repasos y si la lección ya trae speaking. */
  function injectSpeaking(ls) {
    try {
      if (!ls || ls.isBoss || ls.isReview || ls.srsReview) return;
      var exs = ls.exercises || [];
      if (!exs.length) return;
      for (var i = 0; i < exs.length; i++) if (exs[i].type === "speak") return;
      var ex = (ls.explanation && ls.explanation.examples) || [];
      var cand = null;
      for (var j = 0; j < ex.length; j++) {
        var en = ex[j] && ex[j].en;
        if (en && en.split(/\s+/).length >= 2 && en.length <= 60) { cand = ex[j]; break; }
      }
      if (!cand) return;
      ls.exercises = exs.concat([{ type: "speak", text: cand.en, es: cand.es || "",
        explanation: T("Practica la pronunciación repitiendo el modelo. Lo importante es soltarte.",
                       "Practise your pronunciation by repeating the model. The key is to speak with confidence.") }]);
    } catch (e) {}
  }

  function startLesson() {
    /* Rastreador ligero para el héroe "Hoy" del portal (materiales.html):
       recuerda la última lección real (no exámenes/boss). */
    try {
      if (baseLesson && baseLesson.title && !baseLesson.isBoss && !baseLesson.isReview) {
        localStorage.setItem("vesper_last", JSON.stringify({
          href: "leccion.html", title: baseLesson.title, kind: "leccion", ts: Date.now()
        }));
      }
    } catch (e) {}
    var sess = (A && A.getSession) ? A.getSession() : null;
    var calibrate = A && profile && !sess && baseLesson.exercises && baseLesson.exercises.length >= 3;
    if (calibrate) { renderWarmup(); }
    else { buildAdapted(); renderCover(); }
  }

  /* ---------- REVIEW ("boss") quiz: lección sintética ---------- */
  function buildReviewLesson(rid) {
    if (!PATH) return null;
    var p = rid.split(":"), lv = p[1], sk = p[2];
    var meta = (PATH.SKILLS && PATH.SKILLS[sk]) || { label: sk };
    var built = PATH.build(L, ORDER), gg = built.levels[lv];
    if (!gg) return null;
    var ids = (gg.bySkill[sk] || []).filter(function (x) { return built.completed[x]; });
    if (ids.length < 2) return null;
    var pool = [];
    ids.forEach(function (lid) {
      var l = L[lid]; if (!l || !l.exercises || !l.exercises.length) return;
      var ex = shuffle(l.exercises.slice());
      pool = pool.concat(ex.slice(0, 2)); /* hasta 2 por lección */
    });
    shuffle(pool);
    var picked = pool.slice(0, Math.min(10, pool.length));
    return {
      lessonId: rid, level: lv, track: "Repaso", isReview: true, reviewLevel: lv, reviewSkill: sk,
      title: "Repaso: " + meta.label + " " + lv,
      explanation: {
        body: "Pon a prueba todo lo que aprendiste en " + meta.label + " (" + lv + "). Son preguntas mezcladas de tus lecciones completadas. Necesitas 80% para la maestría. (Repaso general de la destreza.)",
        examples: []
      },
      exercises: picked, xpReward: 20 + 5 * ids.length, mascotState: "thinking", nextLessonId: null
    };
  }

  /* ============================================================
   * LA FORJA — práctica sin final (vesper_forja.js)
   * Las rondas se arman en tiempo de ejecución, así que "Otra ronda"
   * reconstruye EN LA PÁGINA: navegar con location.search volvería a
   * parsear los once paquetes de lecciones en cada ronda.
   * ============================================================ */
  var _forjaOpts = null;

  var FORJA_MODES = {
    mixto:     { title: "La Forja",             gens: null,                          body: "Práctica sin final: cada ronda se arma con ejercicios distintos, sacados de todo lo que has visto. Lo que fallas vuelve pronto; lo que dominas se espacia." },
    escucha:   { title: "La Forja · Escucha",   gens: ["b4"],                        body: "Sólo oído: escucha la palabra y elige cuál era. Puedes repetir el audio las veces que quieras." },
    vocab:     { title: "La Forja · Vocabulario", gens: ["b1", "b2", "b3", "b4", "a3", "a6"], body: "Vocabulario en las dos direcciones: reconocerlo y también producirlo de memoria." },
    gramatica: { title: "La Forja · Gramática", gens: ["a1", "a2", "a4", "a5", "a7"], body: "Estructura y uso: elige, juzga si la frase está bien escrita y ordena las palabras." }
  };

  function forjaBuild() {
    if (!window.VESPER_FORJA) return null;
    try { return VESPER_FORJA.buildSession(_forjaOpts || {}); } catch (e) { return null; }
  }

  function forjaEmpty() {
    show('<div class="wrap"><div class="card center">' + mascot("thinking", "La Forja aún no tiene material.")
      + '<h1>Forja no disponible</h1>'
      + '<p class="muted">Necesito algo de contenido para forjar ejercicios nuevos. Prueba con otro modo o vuelve tras un par de lecciones.</p>'
      + '<a class="btn btn-gold" href="leccion.html">Ver lecciones</a></div></div>');
  }

  /* arranca una ronda nueva sin recargar la página */
  function forjaRound(withCover) {
    var built = forjaBuild();
    if (!built || !built.exercises || !built.exercises.length) { forjaEmpty(); return; }
    baseLesson = built; lesson = built;
    exIdx = 0; results = []; earnedXp = 0; combo = 0; maxCombo = 0;
    try { document.body.classList.add("is-forja"); } catch (e) {}
    /* cambiar de modo en la portada repinta sólo la portada (sin otro lesson_start) */
    if (withCover === "modo") renderForjaCover(); else if (withCover) renderCover(); else renderExercise();
  }

  /* ===== FORJA SIN CAJAS (2026-11-30) =====================================
     Josue: «en la parte de forja todo se ve en cajas». Antes: cajón con
     chips → portada genérica (banner de El Hogar en caja, globo en caja,
     píldora A1) → pantalla «Explicación» → práctica → resultado en tarjeta
     con seis renglones grises. Ahora la portada ES la pantalla de elegir
     modo (pestañas de texto, sin cajas) y se salta la «Explicación»: la
     frase del modo vive ahí mismo. Vesper está en la escena del yunque y
     habla a mano (Caveat); el oro queda sólo para «Empezar la ronda». */
  var FORJA_UI = {
    mixto:     { lb: "Todo",        say: "Hoy forjamos un poco de todo.",        desc: "Ejercicios distintos en cada ronda, sacados de todo lo que ya viste." },
    escucha:   { lb: "Escucha",     say: "Afina el oído: escucha y elige.",      desc: "Escucha la palabra y elige cuál era. Repite el audio las veces que quieras." },
    vocab:     { lb: "Vocabulario", say: "Palabras al fuego, de ida y vuelta.",  desc: "Reconocer y escribir de memoria, en las dos direcciones." },
    gramatica: { lb: "Gramática",   say: "Martillo y regla: frases bien hechas.", desc: "Elige, juzga si la frase está bien escrita y ordena las palabras." }
  };
  function forjaMode() { return (_forjaOpts && _forjaOpts.mode) || lesson.forjaMode || "mixto"; }
  function forjaSetMode(mode) {
    var cfg = FORJA_MODES[mode]; if (!cfg) return;
    var lv = _forjaOpts && _forjaOpts.level;
    _forjaOpts = { mode: mode, gens: cfg.gens, level: lv, title: cfg.title + (lv ? " · " + lv : ""), body: cfg.body };
    try { history.replaceState(null, "", "?id=forja" + (mode !== "mixto" ? ":" + mode : "") + (lv ? ":" + lv : "")); } catch (e) {}
    forjaRound("modo");
    try { var b = document.querySelector('.fcov__modes [data-fmode="' + mode + '"]'); if (b) b.focus({ preventScroll: true }); } catch (e) {}
  }
  function renderForjaCover() {
    var mode = forjaMode(), ui = FORJA_UI[mode] || FORJA_UI.mixto;
    var lv = _forjaOpts && _forjaOpts.level;
    var tabs = ["mixto", "escucha", "vocab", "gramatica"].map(function (k) {
      var on = k === mode;
      return '<button type="button" class="fcov__mode' + (on ? " on" : "") + '" data-fmode="' + k + '" aria-pressed="' + on + '">' + FORJA_UI[k].lb + '</button>';
    }).join("");
    show('<div class="wrap fcov">' + topbar(6)
      + '<div class="fcov__hero">' + forjaArt("fcov__art")
      +   '<span class="fsparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span></div>'
      + '<p class="fcov__say">' + esc(ui.say) + '</p>'
      + '<h1 class="fcov__t">La Forja</h1>' + FORJA_PEN
      + '<div class="fcov__modes" role="group" aria-label="Qué quieres forjar">' + tabs + '</div>'
      + '<p class="fcov__desc">' + esc(ui.desc) + '</p>'
      + '<p class="fcov__meta"><b>' + lesson.exercises.length + ' ejercicios</b>' + (lv ? ' · nivel ' + esc(lv) : '')
      +   '<span class="fcov__ember"><i aria-hidden="true"></i>' + esc(forjaSubline()) + '</span></p>'
      + '<button class="btn btn-gold fcov__go" id="start">Empezar la ronda</button></div>');
    each(".fcov__mode", function (b) {
      b.onclick = function () { var k = b.getAttribute("data-fmode"); if (k !== forjaMode()) forjaSetMode(k); };
    });
    byId("start").onclick = function () { exIdx = 0; results = []; renderExercise(); };
  }
  /* en la práctica: quién te acompaña y qué modo es, en una línea sin caja */
  function forjaTag() {
    var ui = FORJA_UI[lesson.forjaMode] || FORJA_UI.mixto;
    return '<div class="ftag">' + forjaArt("ftag__art") + '<span>La Forja<em>' + ui.lb + '</em></span></div>';
  }

  function renderForjaResult(correct, total, pct) {
    /* XP: proporcional a los aciertos, con el mismo bonus de combo del
       motor y un decaimiento por ronda para que la liga no se pueda
       farmear repitiendo rondas toda la tarde. */
    var rounds = VESPER_FORJA.roundsToday();          /* rondas YA cerradas hoy */
    var decay = rounds < 3 ? 1 : (rounds < 6 ? 0.6 : 0.3);
    var baseXp = Math.max(5, correct * 2);
    var comboBonus = maxCombo >= 3 ? Math.round(baseXp * Math.min(0.5, (maxCombo - 2) * 0.05)) : 0;
    earnedXp = Math.round((baseXp + comboBonus) * decay);
    var boost = (window.VESPER_ECONOMY && VESPER_ECONOMY.consumeXpBoost) ? VESPER_ECONOMY.consumeXpBoost() : 0;
    if (boost > 1) earnedXp = Math.round(earnedXp * boost);

    var perfect = correct === total;
    var info = null;
    /* La PRIMERA ronda del día cuenta como lección para la racha; las
       siguientes sólo suman XP. Nunca las dos cosas por la misma ronda. */
    try {
      if (P && rounds === 0) info = P.completeLesson("review:forja", earnedXp, { perfect: perfect, combo: maxCombo });
      else if (P) P.addXp(earnedXp);
    } catch (e) {}
    /* logros: rondas de Forja + combo (las rondas extra no pasan por completeLesson) */
    var forjaAch = (info && info.newAchievements) ? info.newAchievements.slice() : [];
    try {
      if (P && P.bump) {
        forjaAch = forjaAch.concat(P.bump("forja", 1));
        if (maxCombo) forjaAch = forjaAch.concat(P.bump("maxCombo", maxCombo, "max"));
      }
    } catch (e) {}
    leagueAddXp(earnedXp || 0);
    try { if (window.VESPER_ECONOMY && VESPER_ECONOMY.award) VESPER_ECONOMY.award(Math.max(1, Math.round(earnedXp / 10))); } catch (e) {}

    var tally = VESPER_FORJA.noteRound(correct);      /* cierra la ronda */
    track("forja_round", { mode: lesson.forjaMode, pct: pct, round: tally.rounds });
    if (perfect) { burstConfetti(40); sfx("fanfare"); } else if (forjaAch.length) { sfx("achievement"); } else { sfx("complete"); }

    var head = perfect ? "¡Ronda perfecta!" : (pct >= 70 ? "¡Buena ronda!" : "Ronda terminada. ¿Otra más?");
    var due = VESPER_FORJA.dueCount();
    /* FORJA SIN CAJAS: sin tarjeta. Una chispa por ejercicio (encendida si
       acertaste), tres cifras sobre un filete y las notas en una sola línea. */
    var sparks = "", si;
    for (si = 0; si < total; si++) sparks += '<i class="' + (results[si] ? "ok" : "no") + '"></i>';
    var notes = [];
    if (comboBonus > 0 && decay === 1) notes.push("+" + comboBonus + " XP por combo de x" + maxCombo);
    if (info && info.streak) notes.push("Racha de " + info.streak + " día" + (info.streak === 1 ? "" : "s"));
    if (due > 0) notes.push(due + " ejercicio" + (due === 1 ? " vuelve" : "s vuelven") + " pronto al fuego");
    if (decay < 1) notes.push("las rondas extra de hoy dan menos XP, pero cuentan igual para tu repaso");
    show('<div class="wrap fres">' + topbar(100)
      + '<div class="fres__hero">' + forjaArt("fres__art") + '</div>'
      + '<p class="fres__say">' + esc(head) + '</p>'
      + '<h1 class="fres__xp"><b>+' + earnedXp + '</b> XP</h1>'
      + '<div class="fres__sparks" role="img" aria-label="' + correct + ' de ' + total + ' correctos">' + sparks + '</div>'
      + '<dl class="fres__stats">'
      +   '<div><dt>Aciertos</dt><dd>' + correct + '<small>/' + total + '</small></dd></div>'
      +   '<div><dt>Ronda de hoy</dt><dd>' + tally.rounds + '</dd></div>'
      +   '<div><dt>Récord de hoy</dt><dd>' + tally.best + '</dd></div></dl>'
      + (notes.length ? '<p class="fres__note">' + esc(notes.join(" · ")) + '</p>' : "")
      + achPopHtml(forjaAch)
      + '<button class="btn btn-gold fres__go" id="forjaAgain">Otra ronda</button>'
      + '<button class="fres__home" type="button" id="backHome">Volver al mapa</button></div>');
    byId("forjaAgain").onclick = function () { forjaRound(false); };
    byId("backHome").onclick = function () { location.search = ""; };
    if (forjaAch.length) setTimeout(function () { achReveal(forjaAch); }, 650);
  }

  /* ---------- BOSS ("Guardián del mundo"): examen mixto de TODAS las destrezas ---------- */
  function buildBossExam(level) {
    if (!PATH) return null;
    level = PATH.normLevel ? PATH.normLevel(level) : level;
    var bm = bossMeta(level);
    /* Banco dedicado del jefe: preguntas NUEVAS (palabras y contextos
       distintos a las lecciones). En C1/C2, formato TOEFL pero corto. Se
       muestrea en cada intento para dar variedad. */
    var bank = window.VESPER_BOSS_EXAMS && window.VESPER_BOSS_EXAMS[level];
    if (bank && bank.exercises && bank.exercises.length >= 5) {
      var SIZE = ({ A1: 8, A2: 8, B1: 8, B2: 9, C1: 11, C2: 13 })[level] || 8;
      var all = bank.exercises.slice(), pickedB;
      if (bank.toefl) {
        /* TOEFL corto: garantiza 1 lectura + 1 listening y completa con el resto */
        var rd = shuffle(all.filter(function (e) { return e.type === "reading"; })).slice(0, 1);
        var ls = shuffle(all.filter(function (e) { return e.type === "listening"; })).slice(0, 1);
        var rest = shuffle(all.filter(function (e) { return e.type !== "reading" && e.type !== "listening"; }));
        pickedB = rd.concat(ls).concat(rest).slice(0, SIZE);
      } else {
        pickedB = shuffle(all).slice(0, SIZE);
      }
      shuffle(pickedB);
      return {
        lessonId: "boss:" + level, level: level, track: "Examen del mundo", isBoss: true, bossLevel: level,
        /* el banco no trae respuestas: califica el Worker (ver examGateVerify) */
        serverGraded: true, examKind: "boss",
        /* el banco entero (sin claves): el Worker sortea qué preguntas tocan
           en cada intento y la app las saca de aquí (ver examUseIds) */
        examBank: all,
        title: bm.name + " · " + level,
        explanation: {
          body: "Demuestra tu dominio de " + level + ". "
            + (bank.toefl ? "Examen al estilo TOEFL (versión corta), con preguntas nuevas de lectura, listening y estructura. "
                          : "Preguntas nuevas, con palabras y contextos distintos a los de las lecciones. ")
            + "Necesitas " + bm.pass + "% para vencer al guardián y abrir el siguiente mundo.",
          examples: []
        },
        exercises: examClone(pickedB), xpReward: 70, mascotState: "thinking", nextLessonId: null
      };
    }
    /* Fallback (sin banco): arma el examen desde las lecciones del mundo. */
    var built = PATH.build(L, ORDER), gg = built.levels[level];
    if (!gg) return null;
    var pool = [];
    /* Dificultad por nivel: los mundos avanzados (B2/C1/C2) son más largos y
       eligen los ejercicios más exigentes; los básicos, variados. */
    var hard = (["B2", "C1", "C2"].indexOf(level) >= 0);
    var EXAM_SIZE = ({ B2: 12, C1: 13, C2: 14 })[level] || 12;
    var WEIGHT = { find_error: 5, reading: 5, word_order: 4, translate: 4, type_answer: 4,
                   fill_blank: 3, multiple_choice: 3, categorize: 3, listening: 2, true_false: 1, matching: 1 };
    function exW(e) { return WEIGHT[e.type] || 2; }
    /* El jefe es un examen libre: preguntas de TODAS las lecciones del nivel
       (1 por lección). En niveles altos se toma la pregunta más difícil de
       cada lección. */
    PATH.SKILL_ORDER.forEach(function (sk) {
      (gg.bySkill[sk] || []).forEach(function (lid) {
        var l = L[lid]; if (!l || !l.exercises || !l.exercises.length) return;
        var exs = l.exercises.slice();
        if (hard) { exs.sort(function (a, b) { return exW(b) - exW(a); }); pool.push(exs[0]); }
        else { pool.push(shuffle(exs)[0]); }
      });
    });
    var picked;
    if (hard) {
      pool.sort(function (a, b) { return exW(b) - exW(a); });   // las más difíciles primero
      picked = []; var seen = {}, TYPE_CAP = { reading: 2 };
      for (var i = 0; i < pool.length && picked.length < EXAM_SIZE; i++) {
        var tp = pool[i].type, cap = TYPE_CAP[tp] || 4;          // variedad: máx por tipo
        if ((seen[tp] || 0) >= cap) continue;
        seen[tp] = (seen[tp] || 0) + 1;
        picked.push(pool[i]);
      }
      /* si los topes dejaron el examen corto, rellena con lo que quede (sin más lecturas) */
      for (var j = 0; j < pool.length && picked.length < EXAM_SIZE; j++) {
        if (picked.indexOf(pool[j]) < 0 && pool[j].type !== "reading") picked.push(pool[j]);
      }
    } else {
      shuffle(pool);
      picked = pool.slice(0, Math.min(EXAM_SIZE, pool.length));
    }
    if (picked.length < 5) return null;   // material insuficiente
    shuffle(picked);                       // orden de presentación variado
    return {
      lessonId: "boss:" + level, level: level, track: "Examen del mundo", isBoss: true, bossLevel: level,
      title: bm.name + " · " + level,
      explanation: {
        body: "Demuestra tu dominio de " + level + ". Son preguntas mezcladas de todas las destrezas del mundo (no hace falta terminar las lecciones). Necesitas " + bm.pass + "% para vencer al guardián y abrir el siguiente mundo.",
        examples: []
      },
      exercises: picked, xpReward: 60, mascotState: "thinking", nextLessonId: null
    };
  }

  /* ---------- EXAMEN DE NIVEL: evaluación formal y completa de un nivel ----------
     A diferencia del jefe (corto y muestreado), el examen de nivel presenta TODO
     el banco de ese nivel (vesper_level_questions.js), ordenado por destreza
     (gramática → vocabulario → uso → lectura → listening). No es isBoss: corre
     por la vía normal de renderFeedback y se registra como examType "exam". */
  function buildLevelExam(level) {
    if (!PATH) return null;
    level = PATH.normLevel ? PATH.normLevel(level) : level;
    var bank = window.VESPER_LEVEL_EXAMS && window.VESPER_LEVEL_EXAMS[level];
    if (!bank || !bank.exercises || bank.exercises.length < 5) return null;
    var pass = bank.pass || 70;
    var SKILL_RANK = { grammar: 0, vocab: 1, use: 2, reading: 3, listening: 4 };
    /* orden estable por destreza, conservando el orden de autoría dentro de cada una */
    var exs = bank.exercises.map(function (e, i) { return { e: e, i: i }; });
    exs.sort(function (a, b) {
      var ra = (a.e.skill in SKILL_RANK) ? SKILL_RANK[a.e.skill] : 9;
      var rb = (b.e.skill in SKILL_RANK) ? SKILL_RANK[b.e.skill] : 9;
      return (ra - rb) || (a.i - b.i);
    });
    var ordered = exs.map(function (x) { return x.e; });
    return {
      lessonId: "exam:" + level, level: level, track: "Examen de nivel",
      isExam: true, examLevel: level, examPass: pass,
      serverGraded: true, examKind: "exam",
      title: "Examen de nivel · " + level,
      explanation: {
        body: "Evaluación completa del nivel " + level + ": gramática, vocabulario, uso del inglés, "
          + "lectura y listening. Son " + ordered.length + " ejercicios. Necesitas " + pass
          + "% para aprobar. Tu resultado queda registrado para tu profesor.",
        examples: []
      },
      exercises: examClone(ordered), xpReward: 80, mascotState: "thinking", nextLessonId: null
    };
  }

  /* quiz corto de calibracion al inicio de la sesion */
  function renderWarmup() {
    var band = A.levelToBand(A.profileLevel());
    var qs2 = A.warmupBank(band, 3);
    var idx = 0, ans = [];
    function step() {
      if (idx >= qs2.length) { finishWarm(); return; }
      var q = qs2[idx];
      var dots = qs2.map(function (_, i) { return '<span class="warm-dot' + (i <= idx ? " on" : "") + '"></span>'; }).join("");
      var opts = optOrder(q.options.length).map(function (i) { return '<button class="opt" data-i="' + i + '">' + esc(q.options[i]) + '</button>'; }).join("");
      show('<div class="wrap">' + topbar(6 + idx * 4) + '<div class="card center">'
        + mascot("thinking", A.greeting() + " Calibremos la sesion en 3 toques.") + '</div>'
        + '<div class="card"><div class="exnum">Calibracion &middot; ' + (idx + 1) + ' de ' + qs2.length + '</div>'
        + '<h2>' + esc(q.q) + '</h2><div class="opts">' + opts + '</div>'
        + '<div style="text-align:center;margin-top:10px">' + dots + '</div></div></div>');
      each(".opt", function (b) {
        b.onclick = function () {
          var i = +b.getAttribute("data-i");
          ans.push({ correct: i === q.correct, skill: q.skill });
          idx++; step();
        };
      });
    }
    function finishWarm() {
      var r = A.scoreWarmup(ans);
      buildAdapted();
      var msg = r.calibration > 0 ? "Vas muy bien: subimos el reto."
        : (r.calibration < 0 ? "Reforzamos lo basico, con calma." : "Listo, ajusto la leccion a tu nivel.");
      show('<div class="wrap">' + topbar(18) + '<div class="card center">'
        + mascot(r.calibration >= 0 ? "correct" : "explaining", msg)
        + '<h1>Sesion lista</h1>'
        + '<p class="muted">' + r.correct + ' de ' + r.total + ' en la calibracion</p>'
        + '<button class="btn btn-gold" id="go">Empezar leccion</button></div></div>');
      byId("go").onclick = renderCover;
    }
    step();
  }

  function leagueAddXp(xp) {
    need("league").then(function () {
      try { if (window.VESPER_LEAGUE && VESPER_LEAGUE.addXp) VESPER_LEAGUE.addXp(xp); } catch (e) {}
    }, function () {});
  }

  /* ---------- helpers ---------- */
  function byId(x) { return document.getElementById(x); }
  function each(sel, fn) { var n = document.querySelectorAll(sel); for (var i = 0; i < n.length; i++) fn(n[i]); }

  /* ---------- boot ---------- */
  function noLessons() {
    show('<div class="wrap"><div class="card center">' + mascot("thinking", "Algo falló al cargar tus lecciones.")
      + '<h1>Sin lecciones</h1><p class="muted">No se cargaron los datos. Suele ser un problema momentáneo de conexión.</p>'
      + '<button class="btn btn-gold" id="reloadL">Reintentar</button>'
      + ((window.VesperApp && VesperApp.isApp) ? '' : '<a class="btn btn-ghost" href="index.html">Ir al inicio</a>') + '</div></div>');
    track("lessons_load_fail", {});
    byId("reloadL").onclick = function () { location.reload(); };
  }
  /* Sin la paleta flotante (VESPER_THEME.mountFloat): a 390 px tapaba el
     selector de mundos y el banner, y el encabezado del hub ya tiene su
     propio botón «Vestir a Vesper». */
  var wants = [];
  /* cualquier ?id= abre contenido: primero los bancos completos. Sin índice
     (no llegó) el hub también los espera. */
  if (id || !Object.keys(L).length) wants.push("content");
  if (mapPxWanted()) wants.push("mappx");
  if (id === "exams" || /^(boss|exam):/.test(id || "")) wants.push("exams");
  if (id === "forja" || (id || "").indexOf("forja:") === 0) wants.push("forja");
  /* allSettled a mano: el enrutador espera a TODOS (antes, el primero que
     fallaba lo soltaba mientras los demás seguían bajando) */
  Promise.all(wants.map(function (w) { return need(w).then(null, function () {}); })).then(boot);
  function boot() {
    if (wants.indexOf("content") >= 0) _contentSettled = true;
    if (!Object.keys(L).length) { noLessons(); return; }
    /* con ?id= y sin los bancos (sin red y sin copia guardada) no se abre una
       lección a medias: se avisa, como cuando no carga nada */
    if (id && !_full) { noLessons(); return; }
    route();
  }
  /* ¿piel pixel del mapa? (misma regla que VESPER_MAPPX.on(), sin el
     minimalista: si el alumno cambia de estilo, la piel ya está aquí) */
  function mapPxWanted() {
    try {
      var q = /[?&]mapa=(pixel|grabado|ilustrado)\b/.exec(location.search);
      return q ? q[1] === "pixel" : localStorage.getItem("vesper_map_style") === "pixel";
    } catch (e) { return false; }
  }
  if (!id) afterLoad(function () {
    /* los bancos completos, primero: el buscador, el recinto y cualquier
       lección que se abra después ya los tienen */
    need("content").then(onContentInHub, function () {});
    need("league").then(fillLeagueTile, function () {});
    need("forja").then(function () { refreshForjaCard(); }, function () {});
    /* el vocabulario extra, para que el recinto abra sin esperar */
    need("vocab").then(function () { _denCache = null; }, function () {});
  });

  /* En el hub, al llegar los bancos: si el índice estaba viejo (algo que
     el hub pinta cambió) se repinta el hub; si no, no se toca nada. */
  var _idxStale = false;
  function hubSig() {
    if (!PATH) return "";
    return ORDER.map(function (k) {
      var l = L[k]; if (!l) return k + ":-";
      return [k, l.level, l.title, l.track, l.topic, l.tipo, l.rev, l.xpReward, PATH.skillOf(l), (l.exercises || []).length].join("|");
    }).join("\n");
  }
  function onContentInHub() {
    /* la ficha Vocabulario (minimalista) cuenta salas y tarjetas cosechadas
       de las lecciones: con el índice salían menos */
    var sub = document.querySelector('.mprac__card[data-mtab="vocab"] .mprac__tx span'), d = _hubLevel && densData()[_hubLevel];
    if (sub && d && d.branches) { var pr = denProgress(d); sub.textContent = d.branches.length + " salas · " + pr.done + "/" + pr.total + " tarjetas"; }
    if (!_idxStale) return;
    if (window.console) console.warn("vesper_lessons_index.js está viejo: corre node tools/build_lessons_index.mjs");
    var a = byId("app");
    if (a && !a.querySelector(".boot-shell") && !byId("wdrawer") && _hubLevel) renderIndex(_hubLevel);
  }

  /* tras llegar vesper_forja.js: los conteos reales en la tarjeta del hub */
  function refreshForjaCard() {
    refreshCasaForja();
    var FJ = window.VESPER_FORJA, el = byId("forjaGo");
    if (!FJ || !el) return;
    var sub = el.querySelector(".hc-tx span"); if (!sub) return;
    var due = FJ.dueCount(), rounds = FJ.roundsToday();
    if (due > 0) sub.textContent = "Tienes " + due + " ejercicio" + (due === 1 ? "" : "s") + " listo" + (due === 1 ? "" : "s") + " para volver";
    else if (rounds > 0) sub.textContent = "Llevas " + rounds + " ronda" + (rounds === 1 ? "" : "s") + " hoy · récord " + FJ.bestToday() + " aciertos";
  }

  /* el admin se conoce cuando Firebase resuelve la sesión, a veces DESPUÉS de
     pintar el mapa: si acaba de resultar admin, se repinta ya abierto */
  var adminSeen = false;
  try { adminSeen = !!(window.VESPER_AUTH && window.VESPER_AUTH.isAdmin); } catch (e) {}
  window.addEventListener("vesper:auth", function (e) {
    if (!e.detail || !e.detail.isAdmin || adminSeen) return;
    adminSeen = true;
    if (!id && byId("app") && !byId("app").querySelector(".boot-shell")) renderIndex();
  });

  function route() {
  if (!id) { renderIndex(); return; }
  if (id === "exams") { renderExamPicker(); return; }
  if (id === "logros") { renderAchievements(); return; }
  if (id === "review:srs") {
    baseLesson = (window.VESPER_SRS && VESPER_SRS.buildReviewLesson) ? VESPER_SRS.buildReviewLesson() : null;
    if (!baseLesson || !baseLesson.exercises.length) {
      show('<div class="wrap"><div class="card center">' + mascot("correct", "¡Sin errores pendientes!")
        + '<h1>Nada que repasar</h1><p class="muted">Cuando falles ejercicios aparecerán aquí para repasarlos.</p>'
        + '<a class="btn btn-gold" href="leccion.html">Ver lecciones</a></div></div>');
      return;
    }
    lesson = baseLesson;
    renderCover();
    return;
  }
  if (id.indexOf("review:") === 0) {
    baseLesson = buildReviewLesson(id);
    if (!baseLesson || !baseLesson.exercises.length) {
      show('<div class="wrap"><div class="card center">' + mascot("thinking", "Aún no hay repaso disponible.")
        + '<h1>Repaso no disponible</h1><p class="muted">Completa al menos 2 lecciones de esta destreza.</p>'
        + '<a class="btn btn-gold" href="leccion.html">Ver lecciones</a></div></div>');
      return;
    }
    lesson = baseLesson;
    renderCover();
    return;
  }
  if (id.indexOf("boss:") === 0) {
    baseLesson = buildBossExam(id.split(":")[1]);
    if (!baseLesson || !baseLesson.exercises.length) {
      show('<div class="wrap"><div class="card center">' + mascot("thinking", "El guardián aún no aparece.")
        + '<h1>Jefe no disponible</h1><p class="muted">Completa las lecciones del mundo para enfrentar al guardián.</p>'
        + '<a class="btn btn-gold" href="leccion.html">Ver lecciones</a></div></div>');
      return;
    }
    lesson = baseLesson;
    renderCover();
    return;
  }
  /* La Forja: ?id=forja[:<modo>][:<NIVEL>]  ·  ?id=forja:audit (autotest) */
  if (id === "forja" || id.indexOf("forja:") === 0) {
    if (!window.VESPER_FORJA) { forjaEmpty(); return; }
    var fparts = id.split(":");
    if (fparts[1] === "audit") {
      var rep;
      try { rep = VESPER_FORJA.audit(400); } catch (e) { rep = { error: e.message, stack: e.stack }; }
      show('<div class="wrap"><div class="card"><h1>Forja · auditoría</h1>'
        + '<pre id="auditOut" style="white-space:pre-wrap;font-size:12px;line-height:1.5;overflow-x:auto">'
        + esc(JSON.stringify(rep, null, 1)) + '</pre></div></div>');
      window.__forjaAudit = rep;
      return;
    }
    var fmode = "mixto", flevel = null, fi;
    for (fi = 1; fi < fparts.length; fi++) {
      if (FORJA_MODES[fparts[fi]]) fmode = fparts[fi];
      else if (/^[ABC][12]$/i.test(fparts[fi])) flevel = fparts[fi].toUpperCase();
    }
    var fcfg = FORJA_MODES[fmode];
    _forjaOpts = { mode: fmode, gens: fcfg.gens, level: flevel,
                   title: fcfg.title + (flevel ? (" · " + flevel) : ""), body: fcfg.body };
    forjaRound(true);
    return;
  }
  if (id.indexOf("exam:") === 0) {
    baseLesson = buildLevelExam(id.split(":")[1]);
    if (!baseLesson || !baseLesson.exercises.length) {
      show('<div class="wrap"><div class="card center">' + mascot("thinking", "Ese examen aún no está disponible.")
        + '<h1>Examen no disponible</h1><p class="muted">Aún no hay examen para ese nivel.</p>'
        + '<a class="btn btn-gold" href="leccion.html">Ver lecciones</a></div></div>');
      return;
    }
    lesson = baseLesson;
    renderCover();
    return;
  }
  baseLesson = L[id];
  if (!baseLesson) {
    show('<div class="wrap"><div class="card center">' + mascot("incorrect", "No encuentro esa leccion.")
      + '<h1>Leccion no encontrada</h1>'
      + '<p class="muted">Puede que este tema viva en tu libro. Ábrelo desde tus materiales y busca la lección ahí.</p>'
      + '<a class="btn btn-gold" href="materiales.html">Ir a mis materiales</a>'
      + '<a class="btn btn-ghost" href="leccion.html">Ver lecciones</a></div></div>');
    return;
  }
  lesson = baseLesson;
  /* el verbo del mundo (injectPractice) sale de vesper_vocab_more.js: se espera
     un momento; con red lenta la lección arranca sin él */
  withVocab(startLesson, 900);
  }
})();

  /* PWA: registra el service worker (offline) solo en http/https, no en file:// */
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").then(function (reg) {
        // al volver a la app (pestaña o TWA que estaba en segundo plano), buscar versión nueva
        document.addEventListener("visibilitychange", function () {
          if (document.visibilityState === "visible") { try { reg.update(); } catch (e) {} }
        });
      }).catch(function () { /* sin SW: sigue funcionando online */ });
    });
    /* Versión nueva publicada: el SW sirve el caché primero y refresca detrás, así
       que la página abierta seguía con el JS viejo hasta recargar a mano (y parecía
       que la publicación "no salió"). Cuando el SW nuevo toma el control, recargamos
       una vez — salvo a mitad de una lección/examen (?id=…), donde se perdería el
       avance: ahí se aplica en la siguiente navegación. Sin controlador previo es la
       primera instalación: no hace falta recargar. */
    var hadController = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadController || reloaded) { hadController = true; return; }
      if (/[?&]id=/.test(location.search)) return;
      reloaded = true;
      location.reload();
    });
  }

  /* Descargar como app: boton "Instalar app" que aparece cuando el navegador ofrece la instalacion (PWA) */
  (function () {
    var deferred = null;
    var btn = document.getElementById("install-btn");
    if (!btn) return;

    /* Ya corriendo como app instalada (o TWA de la Play Store): no mostrar nada */
    var standalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    if (standalone || navigator.standalone || document.referrer.indexOf("android-app://") === 0) return;

    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferred = e;
      btn.classList.add("show");
    });

    btn.addEventListener("click", function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function () {
        deferred = null;
        btn.classList.remove("show");
      });
    });

    window.addEventListener("appinstalled", function () {
      deferred = null;
      btn.classList.remove("show");
    });
  })();
