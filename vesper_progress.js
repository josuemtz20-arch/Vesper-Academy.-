/* ============================================================
 * vesper_progress.js — Account-free streak + XP store (localStorage).
 * window.VesperProgress API:
 *   getState()                       -> { xp, streak, lastDay, days, completed, shields, achievements, dayCounts, goalTarget }
 *   completeLesson(lessonId, xp, opts) -> { xp, streak, isNewDay, milestone, newShield, shields, newAchievements, dailyGoal }
 *   addXp(n)                         -> new total xp
 *   weekGrid()                       -> [{ label, key, active, isToday }] (last 7 days)
 *   unlock(id)                       -> true if achievement newly unlocked
 *   achievementsState()              -> [{ id, cat, tier, name, desc, secret, hint, unlocked, date, cur, goal }]
 *   dailyGoal()                      -> { target, progress, met }
 *   setGoal(n)                       -> new target
 *   bump(stat, n, mode)              -> ids newly unlocked (stats counter: "forja", "maxCombo"…)
 *   check(ctx)                       -> ids newly unlocked (retroactive evaluation)
 *   ACHIEVEMENTS / CATEGORIES        -> catalog [{ id, cat, tier, metric, goal, name, desc }]
 * Streak = consecutive calendar days with >=1 completed lesson.
 * A shield is earned every 7 days of streak (milestone).
 * ESCUDOS QUE SÍ SALVAN (2026-11-12): al volver tras faltar N días, si quedan
 * N escudos se gastan (uno por día) y la racha sigue. `shields` guarda los
 * escudos GANADOS en total y nunca baja (las reglas de Firestore lo exigen:
 * progressNoLoss); cada escudo gastado se anota como
 * completed["shield:<día cubierto>"] = <día en que se gastó>, que las reglas ya
 * aceptan y que el merge une. Disponibles = ganados − gastados (shieldsLeft()).
 * getState() devuelve además shieldsLeft y la racha VIVA en `streak` (0 si ya
 * se perdió), con la guardada en `savedStreak`.
 * Optional cloud sync (when logged in) is a no-op-safe hook for later.
 * ============================================================ */
window.VesperProgress = (function () {
  var KEY = "vesperProgress";
  var DAY_LABELS = ["D", "L", "M", "X", "J", "V", "S"]; // Sun..Sat (es)
  var DEFAULT_GOAL = 3;

  /* Catálogo de logros (2026-11). Cada uno se evalúa sobre una MÉTRICA que
     se deriva del estado guardado (lecciones, días, jefes…) o de un contador
     en s.stats; así los alumnos que ya llevaban camino reciben, al volver,
     los logros que ya se habían ganado. tier: bronze|silver|gold|legend.
     secret: no se revela nombre ni descripción hasta ganarlo (solo la pista).
     Los de "skill mastery" se desbloquean desde leccion.html vía
     unlock("master:<NIVEL>:<skill>") y se pintan aparte. */
  var CATEGORIES = [
    { id: "camino",     name: "El sendero" },
    { id: "racha",      name: "La llama" },
    { id: "precision",  name: "Garra precisa" },
    { id: "constancia", name: "Constancia" },
    { id: "estrellas",  name: "Estrellas" },
    { id: "mundos",     name: "Mundos y exámenes" },
    { id: "repaso",     name: "Forja y maestría" },
    { id: "secretos",   name: "Secretos de Vesper" }
  ];
  function A(id, cat, tier, metric, goal, name, desc, icon, extra) {
    var o = { id: id, cat: cat, tier: tier, metric: metric, goal: goal, name: name, desc: desc, icon: icon };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  var ACHIEVEMENTS = [
    /* El sendero: lecciones completadas */
    A("first-lesson", "camino", "bronze", "lessons", 1,   "Primeros pasos",      "Completa tu primera lección.", "🐾"),
    A("lessons-5",    "camino", "bronze", "lessons", 5,   "Tomando ritmo",       "Completa 5 lecciones.", "🐾"),
    A("lessons-10",   "camino", "bronze", "lessons", 10,  "Gato curioso",        "Completa 10 lecciones.", "🐱"),
    A("lessons-25",   "camino", "silver", "lessons", 25,  "En marcha",           "Completa 25 lecciones.", "🛤️"),
    A("lessons-50",   "camino", "silver", "lessons", 50,  "Imparable",           "Completa 50 lecciones.", "🚀"),
    A("lessons-100",  "camino", "gold",   "lessons", 100, "Centurión",           "Completa 100 lecciones.", "🏅"),
    A("lessons-200",  "camino", "legend", "lessons", 200, "Leyenda del sendero", "Completa 200 lecciones.", "👑"),
    /* La llama: racha (mejor racha histórica) y escudos */
    A("streak-3",   "racha", "bronze", "streak", 3,   "Chispa",             "Estudia 3 días seguidos.", "✨"),
    A("streak-7",   "racha", "silver", "streak", 7,   "Una semana",         "Mantén una racha de 7 días.", "🔥"),
    A("streak-14",  "racha", "silver", "streak", 14,  "Quincena encendida", "Mantén una racha de 14 días.", "🔥"),
    A("streak-30",  "racha", "gold",   "streak", 30,  "Un mes entero",      "Mantén una racha de 30 días.", "🗓️"),
    A("streak-100", "racha", "legend", "streak", 100, "Llama eterna",       "Mantén una racha de 100 días.", "🔥"),
    A("shield-3",   "racha", "gold",   "shields", 3,  "Muralla felina",     "Reúne 3 escudos de racha.", "🛡️"),
    /* Garra precisa: lecciones perfectas y combos */
    A("perfect",    "precision", "bronze", "perfect", 1,  "Sin errores",   "Termina una lección sin fallos.", "🎯"),
    A("perfect-10", "precision", "silver", "perfect", 10, "Ojo de gato",   "Termina 10 lecciones sin fallos.", "👁️"),
    A("perfect-50", "precision", "gold",   "perfect", 50, "Garra certera", "Termina 50 lecciones sin fallos.", "🐾"),
    A("combo-5",    "precision", "bronze", "combo", 5,    "Ronroneo",      "Encadena 5 aciertos seguidos.", "😺"),
    A("combo-10",   "precision", "silver", "combo", 10,   "Salto felino",  "Encadena 10 aciertos seguidos (en una lección larga, la Forja o un duelo).", "⚡"),
    /* Constancia: meta diaria y hábito */
    A("goal-met", "constancia", "bronze", "goalDays", 1,    "Meta del día",      "Cumple tu meta diaria.", "🚩"),
    A("goal-7",   "constancia", "silver", "goalDays", 7,    "Siete metas",       "Cumple tu meta diaria 7 días.", "✅"),
    A("goal-30",  "constancia", "gold",   "goalDays", 30,   "Disciplina felina", "Cumple tu meta diaria 30 días.", "🐈‍⬛"),
    A("day-5",    "constancia", "silver", "dayMax", 5,      "Maratón gatuno",    "Completa 5 lecciones en un mismo día.", "⏱️"),
    A("days-15",  "constancia", "silver", "activeDays", 15, "Vecino de Vesper",  "Estudia en 15 días distintos.", "🏠"),
    /* Estrellas: XP total (Vesper es el lucero de la tarde) */
    A("xp-100",   "estrellas", "bronze", "xp", 100,   "Primer destello",     "Reúne 100 XP.", "✨"),
    A("xp-1000",  "estrellas", "silver", "xp", 1000,  "Estrella vespertina", "Reúne 1,000 XP.", "⭐"),
    A("xp-5000",  "estrellas", "gold",   "xp", 5000,  "Constelación",        "Reúne 5,000 XP.", "🌌"),
    A("xp-20000", "estrellas", "legend", "xp", 20000, "Lucero de Vesper",    "Reúne 20,000 XP.", "🌙"),
    /* Mundos y exámenes: guardianes de cada mundo + exámenes de nivel */
    A("boss-A1", "mundos", "silver", "boss:A1", 1, "Hogar defendido",        "Vence al Centinela del Hogar (A1).", "🏡"),
    A("boss-A2", "mundos", "silver", "boss:A2", 1, "Sendero abierto",        "Vence al Guardián del Sendero (A2).", "🪧"),
    A("boss-B1", "mundos", "gold",   "boss:B1", 1, "Más allá del horizonte", "Vence al Vigía del Horizonte (B1).", "🌅"),
    A("boss-B2", "mundos", "gold",   "boss:B2", 1, "Cima de la Torre",       "Vence al Heraldo de la Torre (B2).", "🗼"),
    A("boss-C1", "mundos", "gold",   "boss:C1", 1, "Dueño del firmamento",   "Vence al Custodio del Firmamento (C1).", "🪐"),
    A("boss-C2", "mundos", "legend", "boss:C2", 1, "Soberano del Saber",     "Vence al Soberano del Saber (C2).", "🏰"),
    A("boss-perfect", "mundos", "gold", "bossPerfect", 1, "Victoria impecable", "Vence a un guardián sin fallar ni un golpe.", "⚔️"),
    A("exam-1",   "mundos", "silver", "exams", 1,   "Certificado felino", "Aprueba un examen de nivel.", "📜"),
    A("exam-3",   "mundos", "gold",   "exams", 3,   "Trotamundos",        "Aprueba exámenes de 3 niveles distintos.", "🌍"),
    A("exam-adv", "mundos", "legend", "examAdv", 1, "Mente avanzada",     "Aprueba el examen de nivel C1 o C2.", "🎓"),
    /* Forja y maestría */
    A("master-1", "repaso", "silver", "masteries", 1, "Maestría",            "Aprueba un repaso de destreza con 80% o más.", "🏆"),
    A("master-5", "repaso", "gold",   "masteries", 5, "Gran maestro",        "Consigue 5 maestrías de destreza.", "🏆"),
    A("forja-1",  "repaso", "bronze", "forja", 1,     "Aprendiz de la Forja", "Termina tu primera ronda en la Forja.", "⚒️"),
    A("forja-10", "repaso", "silver", "forja", 10,    "Herrero",             "Termina 10 rondas en la Forja.", "🔨"),
    A("forja-50", "repaso", "gold",   "forja", 50,    "Maestro forjador",    "Termina 50 rondas en la Forja.", "⚒️"),
    /* Secretos de Vesper: se descubren jugando */
    A("night-owl",  "secretos", "bronze", "night", 1,    "Gato nocturno",   "Completa una lección entre las 10 p. m. y las 5 a. m.", "🌙", { secret: true, hint: "Los gatos ven en la oscuridad…" }),
    A("early-bird", "secretos", "bronze", "early", 1,    "Lucero del alba", "Completa una lección antes de las 8 a. m.", "🌅", { secret: true, hint: "Hay una estrella que brilla al amanecer…" }),
    A("weekend",    "secretos", "bronze", "weekend", 1,  "Fin de semana felino", "Estudia un sábado o un domingo.", "😴", { secret: true, hint: "Ni la siesta del domingo lo detiene." }),
    A("comeback",   "secretos", "silver", "comeback", 1, "Siete vidas",     "Vuelve a estudiar tras 3 días o más sin hacerlo.", "❤️", { secret: true, hint: "Un gato siempre cae de pie." }),
    A("styled",     "secretos", "bronze", "styled", 1,   "Gato elegante",   "Viste a Vesper con un aspecto nuevo.", "👔", { secret: true, hint: "A Vesper le encanta estrenar." })
  ];
  /* Nombres legibles para los logros dinámicos de dominio por destreza. */
  var SKILL_NAMES = { grammar: "Gramática", vocab: "Vocabulario", reading: "Lectura", listening: "Listening", use: "Uso del inglés" };
  function masteryMeta(id) {
    var p = id.split(":"); // master:A1:grammar
    var lv = p[1] || "", sk = SKILL_NAMES[p[2]] || p[2] || "";
    return { id: id, cat: "repaso", tier: "silver", dynamic: true, name: "Maestría: " + sk + " " + lv, icon: "🏆", desc: "Aprueba el repaso de " + sk + " (" + lv + ")." };
  }
  function metaFor(id) {
    for (var i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === id) return ACHIEVEMENTS[i];
    if (id.indexOf("master:") === 0) return masteryMeta(id);
    return { id: id, name: id, icon: "⭐", desc: "" };
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parseKey(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dayDiff(aKey, bKey) { return Math.round((parseKey(bKey) - parseKey(aKey)) / 86400000); }

  /* ¿"Congelar racha" activado? Se guarda en vesper_profile.vesper.freezeStreak
     (Configuración). Lee directo de localStorage para no depender del orden de
     carga de scripts; usa VESPER_PREFS si está disponible. */
  /* Economía C (2026-12-03): el congelador permanente se retiró. Esta función
     solo lee la marca vieja para migrarla UNA vez a 3 mantas (ver migrateFreeze)
     y la borra del perfil; ya no protege la racha. */
  function legacyFreezeOn() {
    try {
      var prof = JSON.parse(localStorage.getItem("vesper_profile") || "null");
      return !!(prof && prof.vesper && prof.vesper.freezeStreak);
    } catch (e) {}
    return false;
  }
  function clearLegacyFreeze() {
    try {
      var prof = JSON.parse(localStorage.getItem("vesper_profile") || "null");
      if (prof && prof.vesper && prof.vesper.freezeStreak) { prof.vesper.freezeStreak = false; localStorage.setItem("vesper_profile", JSON.stringify(prof)); }
    } catch (e) {}
  }
  function migrateFreeze(s) {
    if (s.migFreeze || !legacyFreezeOn()) return false;
    s.shields = (s.shields || 0) + 3; s.migFreeze = true; clearLegacyFreeze();
    return true;
  }

  /* Días de siesta: 2 por semana (0 = domingo … 6 = sábado). Los que gratis no
     rompen la racha. Un cambio rige desde el lunes siguiente (no se cambia a
     diario para esquivar la racha). */
  var REST_DEFAULT = [0, 6];
  function restNow(s) {
    var r = s.rest || (s.rest = { days: REST_DEFAULT.slice(), next: null, from: null });
    /* al promover el cambio se guarda el juego anterior con su fecha de fin, para que los
       días de ANTES del lunes se evalúen con los días de siesta que tenían entonces */
    if (r.next && r.from && dayKey() >= r.from) { r.prev = { days: r.days, until: r.from }; r.days = r.next; r.next = null; r.from = null; }
    return r.days && r.days.length === 2 ? r.days : REST_DEFAULT;
  }
  /* ¿el día `d` (Date) fue de siesta? usa el juego vigente en esa fecha */
  function isRestDay(s, d) {
    var cur = restNow(s), r = s.rest, set = (r && r.prev && r.prev.until && dayKey(d) < r.prev.until) ? r.prev.days : cur;
    return set.indexOf(d.getDay()) >= 0;
  }
  /* días SIN cubrir por siesta entre lastDay y hoy (exclusivos) */
  function uncoveredMissed(s, today) {
    var last = parseKey(s.lastDay), dd = dayDiff(s.lastDay, today), n = 0, days = [];
    for (var i = 1; i < dd; i++) {
      var d = new Date(last.getFullYear(), last.getMonth(), last.getDate() + i);
      if (!isRestDay(s, d)) { n++; days.push(dayKey(d)); }
    }
    return { n: n, days: days };
  }
  function setRestDays(days) {
    if (!days || days.length !== 2 || days[0] === days[1]) return false;
    var s = load(), now = new Date(), toMon = ((8 - now.getDay()) % 7) || 7;
    restNow(s);
    s.rest.next = [days[0] | 0, days[1] | 0];
    s.rest.from = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + toMon));
    save(s); return true;
  }
  function getRestDays() { var s = load(); var d = restNow(s); return { days: d.slice(), next: (s.rest && s.rest.next) || null, from: (s.rest && s.rest.from) || null }; }

  function defaults() { return { xp: 0, streak: 0, lastDay: null, days: {}, completed: {}, shields: 0, achievements: {}, dayCounts: {}, goalTarget: DEFAULT_GOAL, bosses: {}, stats: {} }; }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      var s = JSON.parse(raw);
      var d = defaults();
      for (var k in d) { if (!(k in s)) s[k] = d[k]; }
      return s;
    } catch (e) { return defaults(); }
  }

  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode / quota: degrade silently */ }
  }

  /* Días cubiertos por un escudo: { "2026-11-10": true, … } */
  var SHIELD_PFX = "shield:";
  function coveredDays(s) {
    var out = {};
    for (var k in (s.completed || {})) if (k.indexOf(SHIELD_PFX) === 0) out[k.slice(SHIELD_PFX.length)] = true;
    return out;
  }
  function shieldsLeft(s) {
    var used = 0;
    for (var k in (s.completed || {})) if (k.indexOf(SHIELD_PFX) === 0) used++;
    return Math.max(0, (s.shields || 0) - used);
  }
  /* Racha que el alumno tiene HOY, antes de practicar: la guardada si practicó
     hoy o ayer, o si los días que faltó los cubre "congelar racha" o los
     escudos que le quedan (se gastarán al terminar la próxima lección); si no, 0. */
  function liveStreak(s) {
    if (!s.lastDay) return 0;
    var dd = dayDiff(s.lastDay, dayKey());
    if (dd <= 1) return s.streak || 0;
    var m = uncoveredMissed(s, dayKey()).n;
    if (m === 0 || shieldsLeft(s) >= m) return s.streak || 0;
    return 0;
  }

  /* Manta nueva (comprada en la tienda). max = tope; checkOnly solo pregunta si cabe. */
  function addManta(max, checkOnly) {
    var s = load();
    if (shieldsLeft(s) >= (max || 3)) return false;
    if (checkOnly) return true;
    s.shields = (s.shields || 0) + 1; save(s); syncIfLoggedIn(s); return true;
  }
  /* ¿hay una fogata por reavivar? { cost, streak, hoursLeft } o null */
  function getRevive() {
    var rv = load().revive;
    if (!rv || !rv.days || !rv.days.length || Date.now() > rv.until) return null;
    return { cost: 40 * rv.days.length, streak: rv.streak || 0, hoursLeft: Math.max(1, Math.ceil((rv.until - Date.now()) / 3600000)) };
  }
  /* Reavivar la fogata: tras perder la racha por 1–2 días, 48 h para recuperarla
     pagando croquetas por día perdido. Devuelve { ok, msg, streak }. */
  function reviveStreak() {
    var s = load(), rv = s.revive;
    if (!rv || Date.now() > rv.until || !rv.days || !rv.days.length) return { ok: false, msg: "Ya no se puede reavivar." };
    var E = window.VESPER_ECONOMY, cost = 40 * rv.days.length;
    if (!E || !E.spendCroq) return { ok: false, msg: "No disponible ahora." };
    if (E.croq() < cost) return { ok: false, msg: "Te faltan croquetas (" + cost + ")." };
    E.spendCroq(cost);
    var today = dayKey();
    s.shields = (s.shields || 0) + rv.days.length;
    for (var i = 0; i < rv.days.length; i++) s.completed[SHIELD_PFX + rv.days[i]] = today;
    s.streak = (rv.streak || 0) + 1;
    if (s.streak > (s.stats.bestStreak || 0)) s.stats.bestStreak = s.streak;
    s.revive = null;
    save(s); syncIfLoggedIn(s);
    return { ok: true, msg: "¡Volvió la llama! Tu racha sigue en " + s.streak + ".", streak: s.streak };
  }

  /* Estado para pintar. Ojo: vesper_sync.js sube lo que devuelve esto, así que
     `shields` sigue siendo el total ganado (nunca baja); los extras no se suben. */
  function getState() {
    var s = load();
    if (migrateFreeze(s)) save(s);   /* quien tenía el congelador recibe sus 3 mantas al abrir, no solo al practicar */
    s.savedStreak = s.streak || 0;
    s.streak = liveStreak(s);
    s.shieldsLeft = shieldsLeft(s);
    return s;
  }

  function addXp(n) { var s = load(); s.xp += (n || 0); save(s); return s.xp; }

  /* nº de lecciones reales completadas (excluye repasos "review:...", jefes "boss:..." y exámenes "exam:..."). */
  function lessonCount(s) {
    var n = 0;
    for (var k in s.completed) { if (k.indexOf("review:") !== 0 && k.indexOf("boss:") !== 0 && k.indexOf("exam:") !== 0 && k.indexOf(SHIELD_PFX) !== 0) n++; }
    return n;
  }

  /* racha más larga sobre el historial de días (retroactiva) */
  /* covered: días cubiertos por escudo; hacen de puente (no suman). */
  function bridged(prev, k, covered) {
    var gap = dayDiff(prev, k);
    if (gap === 1) return true;
    if (gap < 1 || !covered) return false;
    var d = parseKey(prev);
    for (var i = 1; i < gap; i++) {
      if (!covered[dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i))]) return false;
    }
    return true;
  }
  function longestRun(days, covered) {
    var keys = Object.keys(days || {}).filter(function (k) { return days[k]; }).sort();
    var best = 0, run = 0, prev = null;
    keys.forEach(function (k) {
      run = (prev && bridged(prev, k, covered)) ? run + 1 : 1;
      if (run > best) best = run;
      prev = k;
    });
    return best;
  }
  /* ¿algún hueco de 3+ días entre dos días de estudio? ("Siete vidas") */
  function hadComeback(days) {
    var keys = Object.keys(days || {}).filter(function (k) { return days[k]; }).sort();
    for (var i = 1; i < keys.length; i++) if (dayDiff(keys[i - 1], keys[i]) > 3) return true;
    return false;
  }

  /* Todas las métricas de logros, derivadas del estado. */
  function metrics(s) {
    var st = s.stats || {}, k, m = {};
    var goal = s.goalTarget || DEFAULT_GOAL;
    var goalDays = 0, dayMax = 0, weekend = 0, activeDays = 0, exams = 0, examAdv = 0, masteries = 0;
    for (k in (s.dayCounts || {})) {
      var c = s.dayCounts[k] || 0;
      if (c >= goal) goalDays++;
      if (c > dayMax) dayMax = c;
    }
    for (k in (s.days || {})) {
      if (!s.days[k]) continue;
      activeDays++;
      var wd = parseKey(k).getDay();
      if (wd === 0 || wd === 6) weekend++;
    }
    for (k in (s.completed || {})) {
      if (k.indexOf("exam:") === 0) { exams++; if (k === "exam:C1" || k === "exam:C2") examAdv = 1; }
    }
    for (k in (s.achievements || {})) if (k.indexOf("master:") === 0) masteries++;
    var bosses = s.bosses || {}, bossPerfect = 0;
    ["A1", "A2", "B1", "B2", "C1", "C2"].forEach(function (lv) {
      m["boss:" + lv] = bosses[lv] ? 1 : 0;
      if (bosses[lv] && bosses[lv].pct >= 100) bossPerfect = 1;
    });
    m.lessons = lessonCount(s);
    m.streak = Math.max(s.streak || 0, st.bestStreak || 0, longestRun(s.days, coveredDays(s)));
    m.shields = s.shields || 0;
    m.perfect = Math.max(st.perfect || 0, (s.achievements || {}).perfect ? 1 : 0);
    m.combo = st.maxCombo || 0;
    m.goalDays = Math.max(goalDays, (s.achievements || {})["goal-met"] ? 1 : 0);
    m.dayMax = dayMax;
    m.activeDays = activeDays;
    m.xp = s.xp || 0;
    m.bossPerfect = bossPerfect;
    m.exams = exams;
    m.examAdv = examAdv;
    m.masteries = masteries;
    m.forja = st.forja || 0;
    m.night = st.night || 0;
    m.early = st.early || 0;
    m.weekend = weekend;
    m.comeback = Math.max(st.comeback || 0, hadComeback(s.days) ? 1 : 0);
    m.styled = st.styled || 0;
    return m;
  }

  /* Evalúa todo el catálogo sobre el estado actual; marca los nuevos y
     devuelve la lista de ids recién desbloqueados (en orden de catálogo). */
  function evalAchievements(s) {
    var m = metrics(s), unlocked = [];
    ACHIEVEMENTS.forEach(function (a) {
      if (!s.achievements[a.id] && (m[a.metric] || 0) >= a.goal) {
        /* el jefe guarda su fecha: el logro retroactivo lleva la de la victoria */
        var bd = a.metric.indexOf("boss:") === 0 && s.bosses && s.bosses[a.metric.slice(5)];
        s.achievements[a.id] = (bd && bd.date) || dayKey();
        unlocked.push(a.id);
      }
    });
    return unlocked;
  }

  function goalInfo(s, today) {
    var target = s.goalTarget || DEFAULT_GOAL;
    var progress = (s.dayCounts && s.dayCounts[today]) || 0;
    return { target: target, progress: progress, met: progress >= target };
  }

  function completeLesson(lessonId, xpEarned, opts) {
    opts = opts || {};
    var s = load();
    migrateFreeze(s);
    var today = dayKey();
    var isNewDay = s.lastDay !== today;
    var advanced = false, shieldsUsed = 0, lostStreak = 0, revive = null;

    if (!s.lastDay) {
      s.streak = 1; advanced = true;
    } else {
      var dd = dayDiff(s.lastDay, today);
      if (dd === 0) { /* already counted today: keep streak */ }
      else if (dd === 1) { s.streak += 1; advanced = true; }
      else if (dd > 1) {
        // Faltó uno o más días. Los de siesta (2 por semana) no cuentan. Los demás
        // los salvan las mantas: una por día faltado, solo si alcanzan para
        // todos (si no alcanzan, la racha se pierde igual y no se gasta ninguna).
        // Si se perdieron 1–2 días, quedan 48 h para reavivar la fogata con croquetas.
        var miss = uncoveredMissed(s, today), missed = miss.n;
        if (missed === 0) { s.streak += 1; advanced = true; }
        else if (shieldsLeft(s) >= missed) {
          for (var i = 0; i < miss.days.length; i++) s.completed[SHIELD_PFX + miss.days[i]] = today;
          shieldsUsed = missed;
          s.streak += 1; advanced = true;
        }
        else {
          lostStreak = s.streak || 0; s.streak = 1; advanced = true;
          s.revive = (missed <= 2 && lostStreak >= 3) ? { streak: lostStreak, days: miss.days, until: Date.now() + 48 * 3600 * 1000 } : null;
          revive = s.revive ? { cost: 40 * miss.days.length, streak: lostStreak } : null;
        }
      }
      // dd < 0 (clock moved back): leave streak as-is
    }

    /* contadores para logros */
    if (!s.stats) s.stats = {};
    var stt = s.stats, hr = new Date().getHours();
    if (s.lastDay && dayDiff(s.lastDay, today) > 3) stt.comeback = 1;
    if (opts.perfect) stt.perfect = (stt.perfect || 0) + 1;
    if ((opts.combo || 0) > (stt.maxCombo || 0)) stt.maxCombo = opts.combo;
    if (hr >= 22 || hr < 5) stt.night = 1;
    else if (hr < 8) stt.early = 1;

    s.lastDay = today;
    s.days[today] = true;
    s.dayCounts[today] = (s.dayCounts[today] || 0) + 1;
    s.xp += (xpEarned || 0);
    if (lessonId) s.completed[lessonId] = today;

    /* Un escudo nuevo cada 7 días de racha, también en una racha que volvió a
       empezar (antes solo contaba al superar el récord). Solo el día que la
       racha sube, para no darlo dos veces. */
    var newShield = false, milestone = false;
    if (advanced && s.streak > 0 && s.streak % 7 === 0) {
      s.shields = (s.shields || 0) + 1; newShield = true; milestone = true;
    }

    if (s.streak > (stt.bestStreak || 0)) stt.bestStreak = s.streak;

    var dg = goalInfo(s, today);
    var newAchievements = evalAchievements(s);

    save(s);
    syncIfLoggedIn(s); // optional, safe no-op until accounts are wired
    return { xp: s.xp, streak: s.streak, isNewDay: isNewDay, milestone: milestone, newShield: newShield,
      shields: shieldsLeft(s), shieldsEarned: s.shields, shieldsUsed: shieldsUsed, lostStreak: lostStreak, revive: revive,
      bestStreak: stt.bestStreak || 0,
      newAchievements: newAchievements, dailyGoal: dg };
  }

  /* Desbloqueo puntual desde otras páginas (p.ej. maestría por destreza).
     Devuelve true solo si es nuevo. */
  function unlock(id) {
    if (!id) return false;
    var s = load();
    if (s.achievements[id]) return false;
    s.achievements[id] = dayKey();
    save(s);
    syncIfLoggedIn(s);
    return true;
  }

  /* Suma (o sube al máximo, mode "max") un contador de s.stats y evalúa.
     Devuelve los ids de logros recién desbloqueados. */
  function bump(stat, n, mode) {
    var s = load();
    if (!s.stats) s.stats = {};
    n = (n == null) ? 1 : n;
    if (mode === "max") { if (n > (s.stats[stat] || 0)) s.stats[stat] = n; }
    else s.stats[stat] = (s.stats[stat] || 0) + n;
    var fresh = evalAchievements(s);
    save(s); syncIfLoggedIn(s);
    return fresh;
  }
  /* Evaluación retroactiva (al abrir el mapa). ctx.styled: lleva un aspecto
     no predeterminado. Solo guarda si algo cambió. */
  function check(ctx) {
    ctx = ctx || {};
    var s = load(), dirty = false;
    if (!s.stats) s.stats = {};
    if (ctx.styled && !s.stats.styled) { s.stats.styled = 1; dirty = true; }
    var fresh = evalAchievements(s);
    if (fresh.length || dirty) { save(s); if (fresh.length) syncIfLoggedIn(s); }
    return fresh;
  }

  function dailyGoal() { var s = load(); return goalInfo(s, dayKey()); }
  function setGoal(n) { var s = load(); s.goalTarget = Math.max(1, Math.min(20, parseInt(n, 10) || DEFAULT_GOAL)); save(s); syncIfLoggedIn(s); return s.goalTarget; }

  /* ---- Jefes de nivel ("boss") ----
     Registra que el jefe de un mundo (NIVEL CEFR) fue superado y desbloquea el
     siguiente mundo. Guarda la mejor puntuación. Devuelve true si se guardó. */
  function passBoss(level, pct) {
    if (!level) return false;
    var s = load();
    if (!s.bosses) s.bosses = {};
    pct = Math.max(0, Math.min(100, Math.round(pct || 0)));
    var cur = s.bosses[level];
    if (!cur || pct > cur.pct) { s.bosses[level] = { pct: pct, date: dayKey() }; save(s); syncIfLoggedIn(s); }
    return true;
  }
  function bossPassed(level) { var s = load(); return !!(s.bosses && s.bosses[level]); }

  /* Estado completo de logros para pintar la vitrina (ganados + bloqueados).
     Cada uno: { id, cat, tier, name, desc, icon, secret, hint, unlocked, date,
     cur, goal }. Las maestrías ganadas van al final con dynamic:true. */
  function achievementsState() {
    var s = load(), m = metrics(s);
    var seen = {}, out = [];
    ACHIEVEMENTS.forEach(function (a) {
      seen[a.id] = true;
      var got = !!s.achievements[a.id];
      out.push({ id: a.id, cat: a.cat, tier: a.tier, name: a.name, icon: a.icon, desc: a.desc,
        secret: !!a.secret, hint: a.hint || "", unlocked: got, date: s.achievements[a.id] || null,
        goal: a.goal, cur: got ? a.goal : Math.min(a.goal, m[a.metric] || 0) });
    });
    /* logros dinámicos ya ganados (maestrías) que no están en el catálogo fijo */
    for (var id in s.achievements) {
      if (seen[id]) continue;
      var mt = metaFor(id);
      out.push({ id: id, cat: mt.cat || "repaso", tier: mt.tier || "silver", dynamic: true, name: mt.name, icon: mt.icon,
        desc: mt.desc, secret: false, hint: "", unlocked: true, date: s.achievements[id], goal: 1, cur: 1 });
    }
    return out;
  }

  function weekGrid() {
    var s = load();
    var today = new Date();
    var out = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      var key = dayKey(d);
      out.push({ label: DAY_LABELS[d.getDay()], key: key, active: !!s.days[key], isToday: i === 0,
        shield: !s.days[key] && !!s.completed[SHIELD_PFX + key] });
    }
    return out;
  }

  /* Optional cloud sync hook. Intentionally inert for the account-free MVP:
     when optional accounts are wired, this can push `s` to a self-scoped
     Firestore doc (progress/{uid}) only if a verified user is present. */
  function syncIfLoggedIn(s) {
    try {
      if (window.VESPER_SYNC && typeof window.VESPER_SYNC.push === "function") {
        window.VESPER_SYNC.push(s);
      }
    } catch (e) { /* never block local progress on a sync error */ }
  }

  /* Cuenta hacia atrás desde lastDay; los días cubiertos por escudo hacen de
     puente (no suman), igual que en completeLesson. */
  function recomputeStreak(days, lastDay, covered, s) {
    if (!lastDay || !days || !days[lastDay]) return 0;
    covered = covered || {};
    var n = 0, d = parseKey(lastDay);
    for (;;) {
      var k = dayKey(d);
      if (days[k]) n++;
      else if (!covered[k] && !(s && isRestDay(s, d))) break;   /* manta o siesta hacen de puente */
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
    }
    return n;
  }

  /* Fusiona un estado remoto (de la nube) con el local; guarda y devuelve el resultado.
     XP/shields = máximo; days = unión; completed = la fecha más reciente por lección;
     streak = recalculada sobre la unión de días (evita inflar la racha). */
  function merge(remote) {
    var s = load(); remote = remote || {};
    var days = {}, completed = {}, achievements = {}, dayCounts = {}, bosses = {}, k;
    for (k in (s.days || {})) days[k] = true;
    for (k in (remote.days || {})) days[k] = true;
    for (k in (s.completed || {})) completed[k] = s.completed[k];
    for (k in (remote.completed || {})) { if (!completed[k] || remote.completed[k] > completed[k]) completed[k] = remote.completed[k]; }
    for (k in (s.achievements || {})) achievements[k] = s.achievements[k];
    for (k in (remote.achievements || {})) { if (!achievements[k] || remote.achievements[k] < achievements[k]) achievements[k] = remote.achievements[k]; }
    for (k in (s.dayCounts || {})) dayCounts[k] = s.dayCounts[k];
    for (k in (remote.dayCounts || {})) { if ((remote.dayCounts[k] || 0) > (dayCounts[k] || 0)) dayCounts[k] = remote.dayCounts[k]; }
    /* jefes: une por NIVEL — conserva mayor pct; fecha más antigua entre las disponibles */
    for (k in (s.bosses || {})) bosses[k] = s.bosses[k];
    for (k in (remote.bosses || {})) {
      var rb = remote.bosses[k];
      if (!bosses[k]) bosses[k] = rb;
      else bosses[k] = { pct: Math.max(bosses[k].pct || 0, rb.pct || 0),
                         date: (bosses[k].date && rb.date) ? (bosses[k].date < rb.date ? bosses[k].date : rb.date) : (bosses[k].date || rb.date) };
    }
    /* contadores de logros: máximo por clave */
    var stats = {};
    for (k in (s.stats || {})) stats[k] = s.stats[k] || 0;
    for (k in (remote.stats || {})) { if ((remote.stats[k] || 0) > (stats[k] || 0)) stats[k] = remote.stats[k]; }
    var lastDay = s.lastDay || null;
    if (remote.lastDay && (!lastDay || remote.lastDay > lastDay)) lastDay = remote.lastDay;
    var merged = {
      xp: Math.max(s.xp || 0, remote.xp || 0),
      streak: 0,
      lastDay: lastDay,
      days: days,
      completed: completed,
      shields: Math.max(s.shields || 0, remote.shields || 0),
      achievements: achievements,
      dayCounts: dayCounts,
      goalTarget: s.goalTarget || remote.goalTarget || DEFAULT_GOAL,
      bosses: bosses,
      stats: stats
    };
    /* lo que solo vive en este dispositivo (no viaja a la nube) se conserva */
    if (s.rest) merged.rest = s.rest;
    if (s.revive) merged.revive = s.revive;
    if (s.migFreeze) merged.migFreeze = s.migFreeze;
    merged.streak = recomputeStreak(days, lastDay, coveredDays(merged), merged);
    save(merged);
    return merged;
  }

  return { getState: getState, completeLesson: completeLesson, addXp: addXp, weekGrid: weekGrid, merge: merge,
    unlock: unlock, dailyGoal: dailyGoal, setGoal: setGoal, passBoss: passBoss, bossPassed: bossPassed,
    shieldsLeft: function () { return shieldsLeft(load()); },
    addManta: addManta, getRevive: getRevive, reviveStreak: reviveStreak, setRestDays: setRestDays, getRestDays: getRestDays,
    achievementsState: achievementsState, ACHIEVEMENTS: ACHIEVEMENTS, CATEGORIES: CATEGORIES,
    bump: bump, check: check };
})();
