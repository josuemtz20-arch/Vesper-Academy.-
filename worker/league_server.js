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
  RL_LEAGUE_BOARD_UID_PER_MIN: 20, RL_LEAGUE_BOARD_UID_PER_DAY: 800,
  RL_LEAGUE_XP_PER_MIN: 40, RL_LEAGUE_XP_PER_DAY: 3000,             // por IP (salón con NAT)
  /* 4/min por cuenta: ritmo humano (la app rebota ~1.2 s y lo que no entra
     se manda con el siguiente XP). Antes 12/min x 600 = 7 200 XP/min. */
  RL_LEAGUE_XP_UID_PER_MIN: 4, RL_LEAGUE_XP_UID_PER_DAY: 600,
  /* XP aceptado por cuenta y día local (no es un contador de peticiones:
     se lleva en el documento del miembro, ver capDaily) */
  LEAGUE_DAILY_CAP: 4000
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

async function board(env, ctx, user) {
  const off = tzOffsetMin(env), now = Date.now();
  const week = isoWeek(now, off);
  const token = await ctx.saAccessToken(env);
  let place = placeCache.get(user.uid + "|" + week);
  if (!place) {
    const got = await batchGet(ctx, token, ["league_place/" + user.uid]);
    place = readPlacement((got.get("league_place/" + user.uid) || {}).fields);
    placeCache.set(user.uid + "|" + week, place, PLACE_TTL);
  }
  const reals = await loadDivision(ctx, token, week, place.div);
  return [200, publicBoard(week, place, reals, hoursElapsed(now, off), user.uid)];
}

async function addXp(env, ctx, user, body, retried) {
  const now = Date.now(), off = tzOffsetMin(env);
  const week = isoWeek(now, off), today = localDay(now, off);
  const token = await ctx.saAccessToken(env);
  const placeRel = "league_place/" + user.uid;
  const memRel = "leagues/" + week + "/members/" + user.uid;
  const got = await batchGet(ctx, token, [placeRel, memRel]);
  const place = readPlacement((got.get(placeRel) || {}).fields);
  placeCache.set(user.uid + "|" + week, place, PLACE_TTL);
  const mem = got.get(memRel);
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
  divCache.del(week + "|" + place.div);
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
  if (isXp && body.alias && !cleanAlias(body.alias)) {
    /* alias rechazado: se suma el XP igual, pero se avisa */
    const out = await addXp(env, ctx, user, Object.assign({}, body, { alias: "" }));
    if (out[0] === 200) out[1].aliasRejected = aliasProblem(body.alias) || "Alias inválido.";
    return out;
  }
  return isXp ? addXp(env, ctx, user, body) : board(env, ctx, user);
}
