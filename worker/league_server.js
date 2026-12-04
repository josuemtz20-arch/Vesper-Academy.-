/* ============================================================
 * league_server.js — la liga semanal, calculada en el Worker (punto 6).
 * ------------------------------------------------------------
 * Antes el navegador leía y escribía leagues/{week}/members/{uid} directo:
 * cualquiera con sesión veía uid y ts de todos y podía escribir a mano. Con
 * las reglas nuevas (`allow read, write: if false`) solo entra la cuenta de
 * servicio: aquí y _scripts/league_admin.py.
 *
 *   POST /league/board {idToken}
 *     -> {week, division, tier, rows:[{rank, alias, xp, isMe, real, zone}],
 *         me:{rank, xp}, place:{status, tier, div, week, last}}
 *        Solo la división actual. Sin uid, correo, ts ni semanas pasadas.
 *   POST /league/xp {idToken, add, alias?}
 *     -> {week, xp, accepted}
 *        Suma `add` (recortado) en la semana ISO del SERVIDOR.
 *
 * Mismo modelo que vesper_league.js / league_admin.py: divisiones de 15
 * (SIZE), relleno con rivales de práctica deterministas (real:false), suben 3
 * y bajan 3. divisionTable() es un puerto EXACTO; si cambias uno, cambia los
 * tres (test_league_parity.py compara el cliente con el script).
 * Cuentas gratuitas con correo verificado sí juegan.
 *
 * Documento de cada miembro (lo lee league_admin.py, no cambiar la forma):
 *   leagues/{week}/members/{uid} = { alias, xp, ts, div, tier, day, dayXp }
 *   day/dayXp (2026-11-30): fecha local "YYYY-MM-DD" y XP aceptado ese día,
 *   para el tope diario por uid (LEAGUE_DAILY_CAP). league_admin.py los ignora.
 * ============================================================ */
"use strict";

import { docName, batchGet, commit, runQuery, segOk, str, int, memo, TOO_FAST, NO_SESSION, NOT_VERIFIED, UNAVAILABLE, userOf } from "./fs_rest.js";

export const LEAGUE_PATHS = ["/league/board", "/league/xp"];

export const LEAGUE_RATE_DEFAULTS = {
  RL_LEAGUE_BOARD_PER_MIN: 30, RL_LEAGUE_BOARD_PER_DAY: 1500,       // por IP
  /* 120/día por cuenta: la app pide el tablero al abrir sesión (luego lo
     guarda 3 h en sessionStorage) y al abrir la liga; 120 sobra para un humano */
  RL_LEAGUE_BOARD_UID_PER_MIN: 20, RL_LEAGUE_BOARD_UID_PER_DAY: 120,
  RL_LEAGUE_XP_PER_MIN: 40, RL_LEAGUE_XP_PER_DAY: 3000,             // por IP (salón con NAT)
  /* 4/min por cuenta: ritmo humano (la app rebota ~1.2 s y lo que no entra
     se manda con el siguiente XP). Antes 12/min x 600 = 7 200 XP/min.
     100/día: un día fuerte (LEAGUE_DAILY_CAP en pasos de 600) cabe de sobra. */
  RL_LEAGUE_XP_UID_PER_MIN: 4, RL_LEAGUE_XP_UID_PER_DAY: 100,
  /* Topes GLOBALES diarios (todas las cuentas juntas). La cuota de Firestore
     es ~50 K lecturas al día para TODO el proyecto, así que la liga no puede
     comérsela aunque muchas cuentas se queden dentro de su tope por uid.
     Costo por petición sin caché: tablero = 1 (league_place) + runQuery de la
     división (1 + un doc por real, ~16 con una sala llena) ≈ 17; xp = 2
     lecturas + 1 escritura (ya no fuerza otro runQuery, ver addXp).
     Peor caso sin ninguna caché: 1 000 x 17 + 3 000 x 2 ≈ 23 K lecturas, menos
     de la mitad de la cuota, y 3 000 escrituras de ~40 K. En la práctica las
     cachés por isolate bajan mucho el tablero. Súbelos en [vars] al crecer. */
  RL_LEAGUE_BOARD_GLOBAL_PER_DAY: 1000,
  RL_LEAGUE_XP_GLOBAL_PER_DAY: 3000,
  /* XP aceptado por cuenta y día local (no es un contador de peticiones:
     se lleva en el documento del miembro, ver capDaily) */
  LEAGUE_DAILY_CAP: 4000,
  /* lugares por sala nueva de Bronce (ver assignRoom). Un poco más que SIZE:
     parte de quien entra la primera semana deja de jugar a los pocos días */
  LEAGUE_ROOM_FILL: 20
};

/* topes: los mismos que tenían firestore.rules y vesper_league_cloud.js */
export const LEAGUE_FIRST_MAX = 3000;   // primera suma de la semana (XP juntado antes de entrar)
export const LEAGUE_STEP = 600;         // por petición después
export const LEAGUE_WEEK_MAX = 20000;   // por semana

/* zona horaria de la academia (CDMX, UTC-6 sin horario de verano desde 2022):
   la semana empieza el lunes 00:00 de aquí, como en el teléfono del alumno */
const DEFAULT_TZ_MIN = -360;

/* ---------- puerto de vesper_league.js ---------- */
export const SIZE = 15, PROMOTE = 3, RELEGATE = 3;
export const TIER_IDS = ["bronce", "plata", "oro", "zafiro", "diamante", "soberana"];
export const CLOUD_RATE = [0.45, 1.3, 3, 5.3, 8.6, 13];
const NAMES = ["Luna", "Mateo", "Sofía", "Diego", "Valentina", "Hiro", "Aiko", "Noah", "Emma", "Liam",
  "Camila", "Lucas", "Mía", "Bruno", "Chloé", "Iván", "Nora", "Théo", "Yuki", "Paula",
  "Marco", "Elif", "Omar", "Sara", "Kai", "Lía", "Dante", "Nina", "Pablo", "Zoe"];
const DIV_RE = /^(bronce|plata|oro|zafiro|diamante|soberana)-[0-9]{1,3}$/;
export const WEEK_RE = /^[0-9]{4}-W[0-9]{2}$/;

function pad(n) { return (n < 10 ? "0" : "") + n; }

export function tzOffsetMin(env) {
  const v = env && env.LEAGUE_TZ_OFFSET_MIN != null ? parseInt(env.LEAGUE_TZ_OFFSET_MIN, 10) : NaN;
  return isNaN(v) || Math.abs(v) > 840 ? DEFAULT_TZ_MIN : v;
}

/* semana ISO 8601 "YYYY-Www" de la fecha local (offset en minutos) */
export function isoWeek(nowMs, offMin) {
  const loc = new Date(nowMs + offMin * 60000);
  const d = new Date(Date.UTC(loc.getUTCFullYear(), loc.getUTCMonth(), loc.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const wk = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return d.getUTCFullYear() + "-W" + pad(wk);
}

/* horas desde el lunes 00:00 local (0..168), como hoursElapsed() */
export function hoursElapsed(nowMs, offMin) {
  const loc = new Date(nowMs + offMin * 60000);
  const day = loc.getUTCDay() || 7;
  const start = Date.UTC(loc.getUTCFullYear(), loc.getUTCMonth(), loc.getUTCDate() - (day - 1));
  return Math.max(0, Math.min(168, (loc.getTime() - start) / 3600000));
}

/* lunes (UTC) de una semana ISO "YYYY-Www" */
export function weekMondayMs(week) {
  const y = parseInt(week.slice(0, 4), 10), w = parseInt(week.slice(6), 10);
  const jan4 = Date.UTC(y, 0, 4);
  const dow = new Date(jan4).getUTCDay() || 7;
  return jan4 - (dow - 1) * 86400000 + (w - 1) * 7 * 86400000;
}

/* todas las semanas de `from` a `to` (incluidas), máx. 260 */
export function weeksBetween(from, to) {
  const out = [];
  if (!WEEK_RE.test(from) || !WEEK_RE.test(to)) return out;
  for (let t = weekMondayMs(from), end = weekMondayMs(to); t <= end && out.length < 260; t += 7 * 86400000) {
    out.push(isoWeek(t + 3 * 86400000, 0));   // el jueves decide el año ISO
  }
  return out;
}

function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function seedFromStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function seedBots(tierIdx, seedKey, base) {
  const r = rng(seedFromStr(seedKey));
  if (base == null) base = CLOUD_RATE[tierIdx] != null ? CLOUD_RATE[tierIdx] : CLOUD_RATE[0];
  const used = {}, bots = [];
  for (let i = 0; i < SIZE - 1; i++) {
    let nm;
    do { nm = NAMES[Math.floor(r() * NAMES.length)]; } while (used[nm] && Object.keys(used).length < NAMES.length);
    used[nm] = 1;
    const rate = base * (0.4 + r() * 1.0);
    bots.push({ name: nm, rate: Math.round(rate * 100) / 100, jit: Math.floor(r() * 30) });
  }
  return bots;
}
export function botXp(b, hours) { return Math.max(0, Math.round(b.rate * hours + b.jit)); }

export function divisionTable(week, div, tierIdx, reals, hours, myUid) {
  const nBots = Math.max(0, SIZE - reals.length);
  const bots = seedBots(tierIdx, week + ":" + div, CLOUD_RATE[tierIdx]).slice(0, nBots);
  const rows = reals.map((r) => ({ uid: String(r.uid || ""), name: r.name, xp: Math.max(0, Math.round(r.xp || 0)),
    isMe: !!myUid && r.uid === myUid, real: true }))
    .concat(bots.map((b) => ({ uid: "", name: b.name, xp: botXp(b, hours), isMe: false, real: false })));
  rows.sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (a.real !== b.real) return a.real ? 1 : -1;
    if (a.real) return a.uid < b.uid ? -1 : (a.uid > b.uid ? 1 : 0);
    return 0;
  });
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    const rk = i + 1;
    rows[i].rank = rk;
    rows[i].zone = (rk <= PROMOTE && tierIdx < TIER_IDS.length - 1) ? "up"
                 : ((rk > n - RELEGATE && tierIdx > 0) ? "down" : "");
  }
  return rows;
}

/* ---------- filtro del alias (puerto de aliasProblem de vesper_league_cloud.js) ---------- */
const BAD_WORDS = ["puta", "puto", "putas", "putos", "joto", "jotos", "culo", "culos", "marica", "maricon",
  "perra", "zorra", "naco", "pito", "nalgas", "ojete", "mamon", "mamona", "idiota", "baboso",
  "sexo", "sexy", "porn", "fag", "dick", "cock", "slut", "ass", "nazi", "kkk"];
const BAD_STEMS = ["pendej", "verga", "chingad", "chingon", "chingar", "chinga", "cabron", "culer",
  "mierda", "pinche", "malparid", "panocha", "mamada", "estupid", "imbecil", "huevon", "putito",
  "putit", "prostitut", "fuck", "shit", "bitch", "cunt", "pussy", "nigg", "whore", "asshole",
  "bastard", "porno", "hitler", "rapist", "violador", "suicid"];
const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };
function squeeze(s) { return s.replace(/(.)\1+/g, "$1"); }
function plain(s) {
  s = String(s || "").toLowerCase();
  try { s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch (e) { /* sin normalize */ }
  return s.replace(/[013457@$!]/g, (c) => LEET[c]);
}
export function aliasProblem(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (/@[a-z]|https?:|www\.|\.(com|mx|net|org|me|io|gg|ly)\b|wa\.me|t\.me/i.test(s)) return "Sin correos, links ni @usuarios.";
  if ((s.match(/\d/g) || []).length >= 7) return "Sin números de teléfono.";
  const words = s.replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, "$1 $2").split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9@$!]+/);
  for (const wd of words) {
    const w = plain(wd).replace(/[^a-z]/g, "");
    if (w && (BAD_WORDS.indexOf(w) !== -1 || BAD_WORDS.indexOf(squeeze(w)) !== -1)) return "Ese alias no se puede usar.";
  }
  const all = plain(s).replace(/[^a-z]/g, "");
  const sq = squeeze(all);
  for (const st of BAD_STEMS) {
    if (all.indexOf(st) !== -1 || sq.indexOf(squeeze(st)) !== -1) return "Ese alias no se puede usar.";
  }
  return "";
}

/* alias limpio para guardar: sin controles ni < >, 24 caracteres, que pase el filtro */
export function cleanAlias(raw) {
  if (typeof raw !== "string") return "";
  const s = raw.replace(/[\u0000-\u001f\u007f-\u009f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
  return s && !aliasProblem(s) ? s : "";
}
export function defaultAlias(uid) { return "Estudiante#" + (uid ? String(uid).slice(-4) : "0000"); }
/* lo que se PINTA: un alias feo guardado antes tampoco se ve */
function shownAlias(a) { return a && !aliasProblem(a) ? a : "Estudiante"; }

/* ---------- topes ---------- */
/* add recortado: primera suma de la semana hasta FIRST_MAX, luego STEP, y el
   total nunca pasa de WEEK_MAX. Devuelve {xp, accepted}. */
export function capXp(prevXp, exists, add) {
  const a = Math.max(0, Math.floor(Number(add) || 0));
  const prev = Math.max(0, Math.min(LEAGUE_WEEK_MAX, Math.floor(prevXp || 0)));
  const step = Math.min(a, exists ? LEAGUE_STEP : LEAGUE_FIRST_MAX);
  const xp = Math.min(LEAGUE_WEEK_MAX, prev + step);
  return { xp: xp, accepted: xp - prev };
}

/* tope diario por uid sobre lo que ya dejó pasar capXp. `dayUsed` es el XP
   aceptado hoy (0 si el documento es de otro día). */
export function capDaily(prevXp, capped, dayUsed, dailyCap) {
  const room = Math.max(0, dailyCap - Math.max(0, dayUsed || 0));
  const accepted = Math.min(capped.accepted, room);
  return { xp: capped.xp - capped.accepted + accepted, accepted: accepted };
}
export function localDay(nowMs, offMin) {
  return new Date(nowMs + offMin * 60000).toISOString().slice(0, 10);
}
function dailyCapOf(env) {
  const v = env && env.LEAGUE_DAILY_CAP != null ? parseInt(env.LEAGUE_DAILY_CAP, 10) : NaN;
  if (v === 0) return Infinity;   // 0 = sin tope diario, como los RL_*
  return isNaN(v) || v < 0 ? LEAGUE_RATE_DEFAULTS.LEAGUE_DAILY_CAP : v;
}

/* ---------- colocación (league_place/{uid}, la escribe league_admin.py) ---------- */
const NO_PLACE = { status: "none", tier: 0, div: "bronce-1", week: "", last: null };
export function readPlacement(fields) {
  if (!fields) return NO_PLACE;
  const tier = int(fields, "tier"), div = str(fields, "div");
  if (tier == null || tier < 0 || tier > 5 || !DIV_RE.test(div)) return NO_PLACE;
  let last = null;
  const lf = ((fields.last || {}).mapValue || {}).fields;
  const lres = lf ? str(lf, "result") : "";
  if (lf && str(lf, "week") && (lres === "up" || lres === "down" || lres === "stay")) {
    last = { week: str(lf, "week"), rank: int(lf, "rank"), fromTier: int(lf, "fromTier"), result: lres };
  }
  return { status: "ok", tier: tier, div: div, week: str(fields, "week"), last: last };
}

/* salida pública del tablero: nada de uid, correo ni ts */
export function publicBoard(week, place, reals, hours, myUid) {
  const list = reals.slice();
  if (!list.some((r) => r.uid === myUid)) list.push({ uid: myUid, name: defaultAlias(myUid), xp: 0 });
  const table = divisionTable(week, place.div, place.tier, list, hours, myUid);
  let me = { rank: table.length, xp: 0 };
  const rows = table.map((r) => {
    if (r.isMe) me = { rank: r.rank, xp: r.xp };
    return { rank: r.rank, alias: r.real ? shownAlias(r.name) : r.name, xp: r.xp, isMe: r.isMe, real: r.real, zone: r.zone };
  });
  return { week: week, division: place.div, tier: place.tier, rows: rows, me: me,
           place: { status: place.status, tier: place.tier, div: place.div, week: place.week, last: place.last } };
}

/* ---------- caché por isolate ---------- */
const placeCache = memo(2000);   // uid|week -> placement, 60 s
const divCache = memo(500);      // week|div -> reals [{uid,name,xp}], 20 s
const PLACE_TTL = 60000, DIV_TTL = 20000;
export function _resetCaches() { placeCache.clear(); divCache.clear(); }

async function loadDivision(ctx, token, week, div) {
  const k = week + "|" + div;
  const hit = divCache.get(k);
  if (hit) return hit;
  /* filtro por división (cabe entera: <=15 reales en uso normal, 100 de red) */
  const docs = await runQuery(ctx, token, "leagues/" + encodeURIComponent(week), {
    from: [{ collectionId: "members" }],
    where: { fieldFilter: { field: { fieldPath: "div" }, op: "EQUAL", value: { stringValue: div } } },
    limit: 100
  });
  const reals = docs.map((d) => {
    const name = String(d.name || ""), f = d.fields || {};
    return { uid: name.slice(name.lastIndexOf("/") + 1), name: str(f, "alias"), xp: int(f, "xp") || 0 };
  }).filter((r) => r.uid);
  divCache.set(k, reals, DIV_TTL);
  return reals;
}

/* Tras escribir el XP: se corrige la fila del usuario DENTRO de la división
   en caché (o se agrega) en vez de borrar la entrada, que obligaba a otro
   runQuery de hasta 100 docs en cada /league/xp. Se muta el arreglo para no
   alargar su caducidad (20 s): las otras isolates siguen igual de atrasadas
   que antes. Si cambió de división, se quita de la vieja. */
function patchDivCache(week, div, uid, name, xp, oldDiv) {
  if (oldDiv && oldDiv !== div) {
    const old = divCache.get(week + "|" + oldDiv);
    if (old) { const i = old.findIndex((r) => r.uid === uid); if (i >= 0) old.splice(i, 1); }
  }
  const reals = divCache.get(week + "|" + div);
  if (!reals) return;
  const row = reals.find((r) => r.uid === uid);
  if (row) { row.name = name; row.xp = xp; }
  else reals.push({ uid: uid, name: name, xp: xp });
}

/* ---------- salas nuevas de Bronce (cuentas sin league_place) ----------
 * Antes toda cuenta sin colocación caía en "bronce-1": con muchas cuentas
 * gratuitas nuevas en una semana, esa sala crecía sin límite (una tabla de
 * cientos, y runQuery de la división cada vez más caro).
 *
 * Ahora, en el PRIMER XP de una cuenta sin colocación, se le escribe
 * league_place/{uid} = {tier:0, div:"bronce-N", week, ts}. N sale de un
 * contador ATÓMICO league_rooms/bronce.c: un commit con increment (sin
 * precondición, así que cuentas simultáneas nunca chocan) devuelve el valor
 * nuevo c, y la sala es la del lugar c: bronce-(100 + floor((c-1)/FILL)).
 * Luego se escribe league_place con exists:false; si ya existía (otra
 * petición de la misma cuenta), se respeta la que hay.
 * Solo cuenta a quien juega (abrir el tablero no escribe nada: sigue viendo
 * bronce-1 hasta su primer XP).
 *   - Las salas del Worker van de bronce-100 a bronce-999 (y vuelven a 100):
 *     league_admin.py sembrar/cerrar numera desde bronce-1 y reparte a todos
 *     los que jugaron cada lunes, así que no chocan, y cerrar vacía las
 *     salas 100+ cada semana (quien no jugó pasa a una de las suyas).
 *   - El id de la división no se pinta en la app: solo siembra los rivales.
 *     Ojo: el cliente guarda la colocación 3 h en sessionStorage; hasta que
 *     la renueve, siembra sus rivales de práctica con "bronce-1" (los reales
 *     sí llegan bien del tablero). Es cosmético y la liga la cierra el
 *     servidor con la sala buena.
 *   - Si la colocación no se puede escribir, el XP contesta 503 y NO escribe
 *     el miembro: la app lo reintenta con su siguiente XP y la cuenta nunca
 *     queda jugando sin colocación (así cada XP vuelve a intentarlo).
 *   - Un miembro de esta semana sin colocación y con XP 0 también se coloca.
 *     Con XP > 0 (solo entradas de antes de este cambio) no se mueve a mitad
 *     de semana: los demás ya lo ven en su tabla; el lunes lo coloca cerrar.
 *   - Un lugar contado cuyo league_place luego falla o ya existía queda como
 *     hueco en la sala: no importa (las salas se rellenan con rivales).
 *   - Cambiar LEAGUE_ROOM_FILL recalcula la sala de los lugares que siguen;
 *     solo afecta a colocaciones nuevas.
 *   - Costo: una sola vez por cuenta, 2 commits (contador y league_place). */
export const ROOM_FIRST = 100, ROOM_LAST = 999;
const ROOMS_REL = "league_rooms/bronce";
function roomFillOf(env) {
  const v = env && env.LEAGUE_ROOM_FILL != null ? parseInt(env.LEAGUE_ROOM_FILL, 10) : NaN;
  return isNaN(v) || v < 1 ? LEAGUE_RATE_DEFAULTS.LEAGUE_ROOM_FILL : v;
}
/* sala del lugar c (1, 2, ...): FILL lugares por sala, vuelta a 100 tras 999 */
export function roomOf(c, fill) {
  const idx = Math.floor((Math.max(1, c) - 1) / fill) % (ROOM_LAST - ROOM_FIRST + 1);
  return "bronce-" + (ROOM_FIRST + idx);
}

/* commit que devuelve writeResults (fs_rest.commit no los devuelve) */
async function commitResults(ctx, token, writes) {
  const r = await fetch(ctx.fsBase() + ":commit", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ writes: writes })
  });
  if (!r.ok) {
    const e = new Error("commit " + r.status + " " + (await r.text()).slice(0, 200));
    e.status = r.status;
    throw e;
  }
  return r.json();
}

/* devuelve la colocación nueva (o la que ya existía), o null si no se pudo */
async function assignRoom(env, ctx, token, uid, week) {
  const placeRel = "league_place/" + uid, ts = new Date().toISOString();
  try {
    const res = await commitResults(ctx, token, [{
      update: { name: docName(ctx, ROOMS_REL), fields: { ts: { stringValue: ts } } },
      updateMask: { fieldPaths: ["ts"] },
      updateTransforms: [{ fieldPath: "c", increment: { integerValue: "1" } }]
    }]);
    const tr = (((res || {}).writeResults || [])[0] || {}).transformResults;
    let c = tr && tr[0] ? parseInt(tr[0].integerValue, 10) : NaN;
    if (isNaN(c)) {
      /* respuesta sin transformResults (no debería pasar): se relee el
         contador; con cuentas simultáneas puede dar un lugar más adelante */
      const got = await batchGet(ctx, token, [ROOMS_REL]);
      c = int((got.get(ROOMS_REL) || {}).fields, "c") || 1;
    }
    const div = roomOf(c, roomFillOf(env));
    try {
      await commit(ctx, token, [{
        update: { name: docName(ctx, placeRel),
                  fields: { tier: { integerValue: "0" }, div: { stringValue: div },
                            week: { stringValue: week }, ts: { stringValue: ts } } },
        currentDocument: { exists: false }
      }]);
    } catch (e) {
      if (e.status !== 409 && e.status !== 400 && e.status !== 412) throw e;
      /* ya existía: la escribió otra petición (o league_admin.py) */
      const got = await batchGet(ctx, token, [placeRel]);
      const p = got.get(placeRel);
      return p ? readPlacement(p.fields) : null;
    }
    return { status: "ok", tier: 0, div: div, week: week, last: null };
  } catch (e) {
    console.error("league assignRoom:", e && e.message);
    return null;
  }
}

/* gate(): descuenta el tope global del tablero UNA vez por petición, y solo
   si hay que ir a Firestore (fallo de caché). Una respuesta servida de
   memoria cuesta 0 lecturas y no gasta el tope de todos. Devuelve null si
   pasa, o la respuesta 429. */
async function board(env, ctx, user, gate) {
  const off = tzOffsetMin(env), now = Date.now();
  const week = isoWeek(now, off);
  let place = placeCache.get(user.uid + "|" + week);
  if (!place) {
    const lim = await gate();
    if (lim) return lim;
    const token = await ctx.saAccessToken(env);
    const got = await batchGet(ctx, token, ["league_place/" + user.uid]);
    place = readPlacement((got.get("league_place/" + user.uid) || {}).fields);
    placeCache.set(user.uid + "|" + week, place, PLACE_TTL);
  }
  if (!divCache.get(week + "|" + place.div)) {
    const lim = await gate();
    if (lim) return lim;
  }
  const reals = await loadDivision(ctx, await ctx.saAccessToken(env), week, place.div);
  return [200, publicBoard(week, place, reals, hoursElapsed(now, off), user.uid)];
}

async function addXp(env, ctx, user, body, retried) {
  const now = Date.now(), off = tzOffsetMin(env);
  const week = isoWeek(now, off), today = localDay(now, off);
  const token = await ctx.saAccessToken(env);
  const placeRel = "league_place/" + user.uid;
  const memRel = "leagues/" + week + "/members/" + user.uid;
  const got = await batchGet(ctx, token, [placeRel, memRel]);
  let place = readPlacement((got.get(placeRel) || {}).fields);
  const mem = got.get(memRel);
  /* sin colocación y sin XP visible esta semana: sala nueva de Bronce (ver
     assignRoom). Si no se puede colocar, 503 sin escribir el miembro. */
  if (place.status === "none" && !(mem && (int(mem.fields, "xp") || 0) > 0)) {
    const np = await assignRoom(env, ctx, token, user.uid, week);
    if (!np) return UNAVAILABLE;
    place = np;
  }
  placeCache.set(user.uid + "|" + week, place, PLACE_TTL);
  const prevXp = mem ? (int(mem.fields, "xp") || 0) : 0;
  const dayUsed = mem && str(mem.fields, "day") === today ? (int(mem.fields, "dayXp") || 0) : 0;
  const capped = capDaily(prevXp, capXp(prevXp, !!mem, body.add), dayUsed, dailyCapOf(env));
  const prevAlias = mem ? str(mem.fields, "alias") : "";
  const alias = cleanAlias(body.alias) || cleanAlias(prevAlias) || defaultAlias(user.uid);
  const same = mem && capped.accepted === 0 && alias === prevAlias
    && str(mem.fields, "div") === place.div && int(mem.fields, "tier") === place.tier;
  if (same) return [200, { week: week, xp: prevXp, accepted: 0 }];
  const write = {
    update: {
      name: docName(ctx, memRel),
      fields: {
        alias: { stringValue: alias },
        xp: { integerValue: String(capped.xp) },
        ts: { stringValue: new Date().toISOString() },
        div: { stringValue: place.div },
        tier: { integerValue: String(place.tier) },
        day: { stringValue: today },
        dayXp: { integerValue: String(dayUsed + capped.accepted) }
      }
    },
    /* concurrencia optimista: si otra petición escribió en medio, se repite */
    currentDocument: mem && mem.updateTime ? { updateTime: mem.updateTime } : { exists: false }
  };
  try {
    await commit(ctx, token, [write]);
  } catch (e) {
    if (!retried && (e.status === 409 || e.status === 400 || e.status === 412)) return addXp(env, ctx, user, body, true);
    throw e;
  }
  patchDivCache(week, place.div, user.uid, alias, capped.xp, mem ? str(mem.fields, "div") : "");
  return [200, { week: week, xp: capped.xp, accepted: capped.accepted }];
}

export async function handleLeague(path, body, env, ctx) {
  if (LEAGUE_PATHS.indexOf(path) < 0) return [404, { error: "No existe." }];
  const isXp = path === "/league/xp";
  const P = isXp ? "RL_LEAGUE_XP" : "RL_LEAGUE_BOARD";
  const rl = await ctx.rate((isXp ? "league-xp:" : "league-board:") + ctx.ip, ctx.limitOf(P + "_PER_MIN"), ctx.limitOf(P + "_PER_DAY"));
  if (!rl.ok) return TOO_FAST(rl);
  if (isXp && (typeof body.add !== "number" || !isFinite(body.add) || body.add < 0)) {
    return [400, { error: "XP inválido.", code: "bad_request" }];
  }
  if (isXp && body.alias != null && typeof body.alias !== "string") return [400, { error: "Alias inválido.", code: "bad_request" }];
  let user;
  try { user = await userOf(ctx, env, body.idToken); } catch (e) { return UNAVAILABLE; }
  if (!user || !segOk(user.uid)) return NO_SESSION;
  if (!user.verified) return NOT_VERIFIED;
  const rlu = await ctx.rate((isXp ? "league-xp-uid:" : "league-board-uid:") + user.uid, ctx.limitOf(P + "_UID_PER_MIN"), ctx.limitOf(P + "_UID_PER_DAY"));
  if (!rlu.ok) return TOO_FAST(rlu);
  /* global al final: quien ya agotó su tope por IP o por cuenta no gasta el de todos.
     El tablero lo descuenta solo en fallo de caché (ver board); el XP siempre
     toca Firestore, así que se descuenta aquí. */
  if (isXp) {
    const rlg = await ctx.rate("league-xp-global", 0, ctx.limitOf(P + "_GLOBAL_PER_DAY"));
    if (!rlg.ok) return TOO_FAST(rlg);
  }
  if (isXp && body.alias && !cleanAlias(body.alias)) {
    /* alias rechazado: se suma el XP igual, pero se avisa */
    const out = await addXp(env, ctx, user, Object.assign({}, body, { alias: "" }));
    if (out[0] === 200) out[1].aliasRejected = aliasProblem(body.alias) || "Alias inválido.";
    return out;
  }
  if (isXp) return addXp(env, ctx, user, body);
  let charged = false;
  const gate = async () => {
    if (charged) return null;
    charged = true;
    const rlg = await ctx.rate("league-board-global", 0, ctx.limitOf(P + "_GLOBAL_PER_DAY"));
    return rlg.ok ? null : TOO_FAST(rlg);
  };
  return board(env, ctx, user, gate);
}
