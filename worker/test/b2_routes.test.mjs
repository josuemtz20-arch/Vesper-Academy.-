// Pruebas de league_server / account_server / entitlements / mail_server.
// Node puro, fetch simulado:  node --test worker/test/
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as L from "../league_server.js";
import { handleAccount, buildWrites, targetsFor } from "../account_server.js";
import { handleEntitlements, _resetCache } from "../entitlements.js";
import { handleMail, buildPlacement, line } from "../mail_server.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const BASE = "https://firestore.googleapis.com/v1/projects/vesper-academy/databases/teachermanuals/documents";
const NAME = (rel) => "projects/vesper-academy/databases/teachermanuals/documents/" + rel;

/* ---------- Firestore simulado ---------- */
function fakeFs(docs, opts = {}) {
  const calls = [];
  global.fetch = async (url, init) => {
    const body = init && init.body ? JSON.parse(init.body) : null;
    calls.push({ url, body, headers: init && init.headers });
    const ok = (j) => ({ ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) });
    if (url === BASE + ":batchGet") {
      return ok(body.documents.map((n) => {
        const rel = n.slice(NAME("").length);
        return docs[rel] ? { found: { name: n, fields: docs[rel], updateTime: "2026-11-30T00:00:00Z" } } : { missing: n };
      }));
    }
    if (url === BASE + ":commit") {
      if (opts.commitFail) return { ok: false, status: 500, json: async () => ({}), text: async () => "x" };
      return ok({});
    }
    if (url.endsWith(":runQuery")) {
      const div = body.structuredQuery.where.fieldFilter.value.stringValue;
      const wk = decodeURIComponent(url.slice(BASE.length + "/leagues/".length, -":runQuery".length));
      const out = Object.keys(docs).filter((k) => k.startsWith("leagues/" + wk + "/members/") && docs[k].div && docs[k].div.stringValue === div)
        .map((k) => ({ document: { name: NAME(k), fields: docs[k] } }));
      return ok(out.length ? out : [{ readTime: "x" }]);
    }
    if (url.startsWith("https://formsubmit.co/")) return ok({ success: "true" });
    throw new Error("fetch inesperado " + url);
  };
  return calls;
}

function ctxFor(user, extra = {}) {
  const hits = [];
  return Object.assign({
    ip: "1.2.3.4",
    hits,
    rate: async (key) => { hits.push(key); return { ok: true }; },
    limitOf: (n) => 5,
    lookupUser: async (env, tok) => (tok === "good-token-xxxxxxxxxxxxxxxx" ? user : null),
    saAccessToken: async () => "sa",
    fsBase: () => BASE,
    verifyTurnstile: async (env, t) => t === "ok"
  }, extra);
}
const TOK = "good-token-xxxxxxxxxxxxxxxx";
const S = (v) => ({ stringValue: v }), I = (v) => ({ integerValue: String(v) });

/* ---------- semana ISO y horas ---------- */
test("semana ISO en la hora de CDMX", () => {
  assert.equal(L.isoWeek(Date.UTC(2026, 10, 30, 12), -360), "2026-W49");   // lunes
  assert.equal(L.isoWeek(Date.UTC(2026, 10, 30, 3), -360), "2026-W48");    // domingo 21:00 en CDMX
  assert.equal(L.isoWeek(Date.UTC(2027, 0, 1, 12), -360), "2026-W53");
  assert.equal(L.isoWeek(Date.UTC(2021, 0, 3, 12), 0), "2020-W53");
  assert.equal(L.isoWeek(Date.UTC(2024, 11, 30, 12), 0), "2025-W01");
  assert.equal(L.tzOffsetMin({}), -360);
  assert.equal(L.tzOffsetMin({ LEAGUE_TZ_OFFSET_MIN: "60" }), 60);
});
test("horas desde el lunes 00:00 local", () => {
  assert.equal(L.hoursElapsed(Date.UTC(2026, 10, 30, 6), -360), 0);
  assert.equal(L.hoursElapsed(Date.UTC(2026, 10, 30, 12), -360), 6);
  assert.equal(L.hoursElapsed(Date.UTC(2026, 11, 7, 5, 59), -360), 168 - 1 / 60);
});
test("semanas entre dos semanas, cruzando año de 53", () => {
  assert.deepEqual(L.weeksBetween("2026-W52", "2027-W02"), ["2026-W52", "2026-W53", "2027-W01", "2027-W02"]);
  assert.equal(L.weeksBetween("2026-W01", "2026-W49").length, 49);
  assert.deepEqual(L.weeksBetween("x", "2026-W02"), []);
});

/* ---------- topes ---------- */
test("topes de XP: primera suma, paso y semana", () => {
  assert.deepEqual(L.capXp(0, false, 5000), { xp: 3000, accepted: 3000 });
  assert.deepEqual(L.capXp(3000, true, 5000), { xp: 3600, accepted: 600 });
  assert.deepEqual(L.capXp(19900, true, 600), { xp: 20000, accepted: 100 });
  assert.deepEqual(L.capXp(20000, true, 600), { xp: 20000, accepted: 0 });
  assert.deepEqual(L.capXp(100, true, -50), { xp: 100, accepted: 0 });
  assert.deepEqual(L.capXp(100, true, 12.9), { xp: 112, accepted: 12 });
});

/* ---------- paridad con el cliente ---------- */
function loadClient(file, globalName) {
  const store = {};
  const sandbox = { window: {}, localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, CustomEvent: function () {}, console };
  sandbox.window.dispatchEvent = () => {};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, file), "utf8"), sandbox);
  return sandbox.window[globalName];
}
test("divisionTable idéntica a vesper_league.js", () => {
  const T = loadClient("vesper_league.js", "VESPER_LEAGUE")._test;
  const reals = [{ uid: "b", name: "Ana", xp: 120 }, { uid: "a", name: "Beto", xp: 120 }, { uid: "c", name: "Cy", xp: 7 }];
  for (const [tier, div, h] of [[0, "bronce-1", 30.5], [3, "zafiro-2", 168], [5, "soberana-1", 0]]) {
    const mine = L.divisionTable("2026-W49", div, tier, reals, h, "a");
    const theirs = JSON.parse(JSON.stringify(T.divisionTable("2026-W49", div, tier, reals, h, "a")));
    assert.deepEqual(mine, theirs);
  }
});
test("filtro de alias idéntico a vesper_league_cloud.js", () => {
  const C = loadClient("vesper_league_cloud.js", "VESPER_LEAGUE_CLOUD");
  for (const a of ["Maricarmen", "p3nd3j0", "ElPutoAmo", "ana@gmail.com", "5512345678", "Luna", "Computadora", "puuuta", "www.x.com", "Señor Gato"]) {
    assert.equal(L.aliasProblem(a), C.aliasProblem(a), a);
  }
  assert.equal(L.cleanAlias("  <b>Ana</b>  "), "bAna/b");
  assert.equal(L.cleanAlias("pendejo"), "");
});

/* ---------- /league/board ---------- */
test("tablero: división actual, sin uid, correo ni ts", async () => {
  L._resetCaches();
  const wk = L.isoWeek(Date.now(), -360);
  const docs = {
    "league_place/u1": { tier: I(1), div: S("plata-2"), week: S(wk) },
    ["leagues/" + wk + "/members/u1"]: { alias: S("Ana"), xp: I(250), ts: S("2026-11-30T10:00:00Z"), div: S("plata-2"), tier: I(1) },
    ["leagues/" + wk + "/members/u2"]: { alias: S("pendejo"), xp: I(400), ts: S("x"), div: S("plata-2"), tier: I(1) },
    ["leagues/" + wk + "/members/u3"]: { alias: S("Otro"), xp: I(999), ts: S("x"), div: S("plata-1"), tier: I(1) }
  };
  fakeFs(docs);
  const ctx = ctxFor({ uid: "u1", email: "a@b.com", verified: true });
  const [st, out] = await L.handleLeague("/league/board", { idToken: TOK }, {}, ctx);
  assert.equal(st, 200);
  assert.equal(out.week, wk);
  assert.equal(out.division, "plata-2");
  assert.equal(out.rows.length, 15);
  const json = JSON.stringify(out);
  for (const bad of ["u1", "u2", "u3", "a@b.com", "ts", "2026-11-30T10", "uid"]) assert.ok(json.indexOf(bad) < 0, "filtra " + bad);
  for (const r of out.rows) assert.deepEqual(Object.keys(r).sort(), ["alias", "isMe", "rank", "real", "xp", "zone"]);
  const me = out.rows.filter((r) => r.isMe);
  assert.equal(me.length, 1);
  assert.equal(me[0].xp, 250);
  assert.deepEqual(out.me, { rank: me[0].rank, xp: 250 });
  assert.equal(out.rows.filter((r) => r.real).length, 2);           // plata-1 no entra
  assert.ok(out.rows.some((r) => r.real && r.alias === "Estudiante"));   // alias feo oculto
  assert.ok(ctx.hits.some((k) => k === "league-board:1.2.3.4"));
});
test("tablero: sin colocación = bronce-1 y me aparece aunque no haya jugado", async () => {
  L._resetCaches();
  fakeFs({});
  const [st, out] = await L.handleLeague("/league/board", { idToken: TOK }, {}, ctxFor({ uid: "zz99", email: "x@y.mx", verified: true }));
  assert.equal(st, 200);
  assert.equal(out.division, "bronce-1");
  assert.equal(out.place.status, "none");
  assert.equal(out.rows.filter((r) => r.isMe)[0].alias, "Estudiante#zz99");
});
test("tablero: token malo 401, sin verificar 403, rate 429", async () => {
  fakeFs({});
  assert.equal((await L.handleLeague("/league/board", { idToken: "nope" }, {}, ctxFor(null)))[0], 401);
  assert.equal((await L.handleLeague("/league/board", { idToken: TOK }, {}, ctxFor({ uid: "u", email: "a@b.com", verified: false })))[0], 403);
  const c = ctxFor({ uid: "u", verified: true }, { rate: async () => ({ ok: false, retryAfter: 9 }) });
  const out = await L.handleLeague("/league/board", { idToken: TOK }, {}, c);
  assert.equal(out[0], 429); assert.equal(out[1].retryAfter, 9);
});

/* ---------- /league/xp ---------- */
test("xp: primera suma recortada a 3000, con div/tier de la colocación y precondición", async () => {
  L._resetCaches();
  const calls = fakeFs({ "league_place/u1": { tier: I(2), div: S("oro-1") } });
  const [st, out] = await L.handleLeague("/league/xp", { idToken: TOK, add: 9999, alias: "Ana" }, {}, ctxFor({ uid: "u1", verified: true }));
  assert.equal(st, 200);
  assert.equal(out.xp, 3000); assert.equal(out.accepted, 3000);
  const w = calls.find((c) => c.url.endsWith(":commit")).body.writes[0];
  assert.deepEqual(w.currentDocument, { exists: false });
  assert.equal(w.update.fields.div.stringValue, "oro-1");
  assert.equal(w.update.fields.tier.integerValue, "2");
  assert.equal(w.update.fields.alias.stringValue, "Ana");
  assert.ok(w.update.name.endsWith("/leagues/" + out.week + "/members/u1"));
});
test("xp: después de la primera, 600 por petición; alias feo se rechaza pero suma", async () => {
  L._resetCaches();
  const wk = L.isoWeek(Date.now(), -360);
  const calls = fakeFs({ ["leagues/" + wk + "/members/u1"]: { alias: S("Ana"), xp: I(1000), div: S("bronce-1"), tier: I(0) } });
  const [st, out] = await L.handleLeague("/league/xp", { idToken: TOK, add: 5000, alias: "pendejo" }, {}, ctxFor({ uid: "u1", verified: true }));
  assert.equal(st, 200);
  assert.equal(out.xp, 1600);
  assert.ok(out.aliasRejected);
  const w = calls.find((c) => c.url.endsWith(":commit")).body.writes[0];
  assert.equal(w.update.fields.alias.stringValue, "Ana");
  assert.deepEqual(w.currentDocument, { updateTime: "2026-11-30T00:00:00Z" });
});
test("xp: tope diario por uid (LEAGUE_DAILY_CAP) y se anota day/dayXp", async () => {
  L._resetCaches();
  const now = Date.now(), wk = L.isoWeek(now, -360), today = L.localDay(now, -360);
  const rel = "leagues/" + wk + "/members/u1";
  /* hoy ya lleva 3800: de 600 solo entran 200 */
  let calls = fakeFs({ [rel]: { alias: S("Ana"), xp: I(5000), div: S("bronce-1"), tier: I(0), day: S(today), dayXp: I(3800) } });
  let [st, out] = await L.handleLeague("/league/xp", { idToken: TOK, add: 600 }, {}, ctxFor({ uid: "u1", verified: true }));
  assert.equal(st, 200); assert.equal(out.accepted, 200); assert.equal(out.xp, 5200);
  let w = calls.find((c) => c.url.endsWith(":commit")).body.writes[0];
  assert.equal(w.update.fields.day.stringValue, today);
  assert.equal(w.update.fields.dayXp.integerValue, "4000");
  /* tope lleno: no entra nada y no se escribe */
  calls = fakeFs({ [rel]: { alias: S("Ana"), xp: I(5200), div: S("bronce-1"), tier: I(0), day: S(today), dayXp: I(4000) } });
  [st, out] = await L.handleLeague("/league/xp", { idToken: TOK, add: 600 }, {}, ctxFor({ uid: "u1", verified: true }));
  assert.equal(out.accepted, 0); assert.equal(out.xp, 5200);
  assert.ok(!calls.some((c) => c.url.endsWith(":commit")));
  /* el contador de otro día no cuenta */
  calls = fakeFs({ [rel]: { alias: S("Ana"), xp: I(5200), div: S("bronce-1"), tier: I(0), day: S("2000-01-01"), dayXp: I(4000) } });
  [st, out] = await L.handleLeague("/league/xp", { idToken: TOK, add: 600 }, {}, ctxFor({ uid: "u1", verified: true }));
  assert.equal(out.accepted, 600);
  w = calls.find((c) => c.url.endsWith(":commit")).body.writes[0];
  assert.equal(w.update.fields.dayXp.integerValue, "600");
  /* variable del Worker: 1000 al día */
  calls = fakeFs({});
  [st, out] = await L.handleLeague("/league/xp", { idToken: TOK, add: 3000 }, { LEAGUE_DAILY_CAP: "1000" }, ctxFor({ uid: "u1", verified: true }));
  assert.equal(out.accepted, 1000);
});
test("xp: ritmo por uid por defecto 4/min", () => {
  assert.equal(L.LEAGUE_RATE_DEFAULTS.RL_LEAGUE_XP_UID_PER_MIN, 4);
  assert.equal(L.LEAGUE_RATE_DEFAULTS.LEAGUE_DAILY_CAP, 4000);
  assert.deepEqual(L.capDaily(0, { xp: 600, accepted: 600 }, 3900, 4000), { xp: 100, accepted: 100 });
});
test("xp: add inválido 400", async () => {
  fakeFs({});
  for (const add of ["10", -1, NaN, null]) {
    assert.equal((await L.handleLeague("/league/xp", { idToken: TOK, add }, {}, ctxFor({ uid: "u1", verified: true })))[0], 400);
  }
});

/* ---------- /account/delete ---------- */
test("borrar cuenta: borra la liga en todas las semanas y revoca lo que existe", async () => {
  const docs = {
    "leagues/2026-W10/members/u1": { xp: I(5) },
    "leagues/2026-W45/members/u1": { xp: I(9) },
    "leagues/2026-W45/members/u2": { xp: I(9) },
    "league_place/u1": { tier: I(0), div: S("bronce-1") },
    "students/a@b.com": { sid: S("s1") },
    "roles/a@b.com": { role: S("coordinator"), revoked: { booleanValue: true } }
  };
  const calls = fakeFs(docs);
  const [st, out] = await handleAccount("/account/delete", { idToken: TOK }, { LEAGUE_FIRST_WEEK: "2026-W01" }, ctxFor({ uid: "u1", email: "A@B.com", verified: true }));
  assert.equal(st, 200);
  assert.deepEqual(out, { ok: true, removed: 3, revoked: 1 });
  const writes = calls.find((c) => c.url.endsWith(":commit")).body.writes;
  const dels = writes.filter((w) => w.delete).map((w) => w.delete.slice(NAME("").length)).sort();
  assert.deepEqual(dels, ["league_place/u1", "leagues/2026-W10/members/u1", "leagues/2026-W45/members/u1"]);
  const up = writes.filter((w) => w.update);
  assert.equal(up.length, 1);
  assert.equal(up[0].update.name, NAME("students/a@b.com"));
  assert.deepEqual(up[0].updateMask.fieldPaths, ["revoked", "revokedAt"]);
  assert.deepEqual(up[0].currentDocument, { exists: true });
  const asked = calls.find((c) => c.url.endsWith(":batchGet")).body.documents;
  assert.ok(asked.includes(NAME("leagues/2026-W01/members/u1")));
  assert.ok(!asked.some((n) => n.indexOf("/u2") >= 0));
});
test("borrar cuenta: sin correo verificado no toca nada (ni la liga ni Firestore); repetir es idempotente", async () => {
  const calls = fakeFs({ "students/a@b.com": { sid: S("s1") }, "league_place/u1": { tier: I(0), div: S("bronce-1") } });
  const ctx = ctxFor({ uid: "u1", email: "a@b.com", verified: false });
  const [st, out] = await handleAccount("/account/delete", { idToken: TOK }, {}, ctx);
  assert.equal(st, 200);
  assert.deepEqual(out, { ok: true, removed: 0, revoked: 0 });
  assert.equal(calls.length, 0);
  assert.ok(!ctx.hits.includes("account-delete-global"));
  const found = new Map([["students/a@b.com", { fields: { revoked: { booleanValue: true } } }]]);
  const plan = buildWrites({ fsBase: () => BASE }, found, targetsFor("u1", "a@b.com", []), "t");
  assert.equal(plan.writes.length, 0);
});
test("borrar cuenta: tope global diario", async () => {
  fakeFs({});
  const ctx = ctxFor({ uid: "u1", verified: true, email: "a@b.com" }, {
    rate: async (key) => (key === "account-delete-global" ? { ok: false, scope: "day", retryAfter: 9 } : { ok: true })
  });
  assert.equal((await handleAccount("/account/delete", { idToken: TOK }, {}, ctx))[0], 429);
});
test("borrar cuenta: Firestore caído = 503", async () => {
  fakeFs({ "league_place/u1": {} }, { commitFail: true });
  assert.equal((await handleAccount("/account/delete", { idToken: TOK }, {}, ctxFor({ uid: "u1", verified: true, email: "a@b.com" })))[0], 503);
});

/* ---------- /me/entitlements ---------- */
test("entitlements: revocado no cuenta; staff por rol; fundador", async () => {
  _resetCache();
  fakeFs({ "students/a@b.com": { revoked: { booleanValue: true } }, "teachers/a@b.com": {}, "roles/c@d.com": { role: S("coordinator") } });
  let r = await handleEntitlements("/me/entitlements", { idToken: TOK }, {}, ctxFor({ uid: "u1", email: "a@b.com", verified: true }));
  assert.deepEqual(r[1], { verified: true, enrolled: false, teacher: true, staff: false, unlimitedLives: true });
  r = await handleEntitlements("/me/entitlements", { idToken: TOK }, {}, ctxFor({ uid: "u2", email: "c@d.com", verified: true }));
  assert.equal(r[1].staff, true);
  r = await handleEntitlements("/me/entitlements", { idToken: TOK }, {}, ctxFor({ uid: "u3", email: "josuemtz20@gmail.com", verified: true }));
  assert.equal(r[1].staff, true);
  r = await handleEntitlements("/me/entitlements", { idToken: TOK }, {}, ctxFor({ uid: "u4", email: "e@f.com", verified: true }));
  assert.deepEqual(r[1], { verified: true, enrolled: false, teacher: false, staff: false, unlimitedLives: false });
  r = await handleEntitlements("/me/entitlements", { idToken: TOK }, {}, ctxFor({ uid: "u5", email: "a@b.com", verified: false }));
  assert.equal(r[1].unlimitedLives, false); assert.equal(r[1].verified, false);
});

/* ---------- /mail/contact ---------- */
const PLACEMENT = { name: "Ana <script>alert(1)</script>", email: "ana@x.com", phone: "", level: "B1", levelName: "Intermedio",
  correct: 20, total: 30, skipped: 2, scores: { "Pre-A1": 6, A1: 5, B1: 3, hack: 9 }, origin: "ig", _autoresponse: "spam", _cc: "x@y.com", _next: "https://evil" };
test("plantilla de placement: fija, escapada, sin _autoresponse/_cc/_next", () => {
  const { payload } = buildPlacement(PLACEMENT, "2026-11-30T00:00:00.000Z");
  assert.equal(payload._autoresponse, undefined);
  assert.equal(payload._cc, undefined);
  assert.equal(payload._next, undefined);
  assert.ok(payload.nombre.indexOf("<") < 0 && payload.nombre.indexOf(">") < 0);
  assert.equal(payload.desglose, "Pre-A1: 6/6, A1: 5/6, B1: 3/6");
  assert.equal(payload._subject.indexOf("\n"), -1);
  assert.equal(line("a\r\nBcc: x@y.com", 80), "a Bcc: x@y.com");
});
test("mail público: Turnstile obligatorio y campos _ del cliente ignorados", async () => {
  const calls = fakeFs({});
  const env = { FORMSUBMIT_ENDPOINT: "https://formsubmit.co/ajax/abc123secret" };
  let r = await handleMail("/mail/contact", { form: "placement", fields: PLACEMENT, turnstileToken: "bad" }, env, ctxFor(null));
  assert.equal(r[0], 403); assert.equal(r[1].code, "turnstile_required");
  r = await handleMail("/mail/contact", { form: "placement", fields: PLACEMENT, turnstileToken: "ok" }, env, ctxFor(null));
  assert.deepEqual(r, [200, { ok: true }]);
  const sent = calls.find((c) => c.url.startsWith("https://formsubmit.co/"));
  assert.equal(sent.url, env.FORMSUBMIT_ENDPOINT);
  for (const k of Object.keys(sent.body)) assert.ok(["_subject", "_template", "_captcha"].includes(k) || k[0] !== "_", k);
  r = await handleMail("/mail/contact", { form: "planes", fields: { nombre: "Luis", whatsapp: "55 1234 5678", horario_preferido: "Noche", mensaje: "hola" }, turnstileToken: "ok" }, env, ctxFor(null));
  assert.equal(r[0], 200);
  r = await handleMail("/mail/contact", { form: "otro", fields: {} }, env, ctxFor(null));
  assert.equal(r[0], 400);
  r = await handleMail("/mail/contact", { form: "planes", fields: { nombre: "Luis", whatsapp: "55 1234 5678" }, turnstileToken: "ok" }, {}, ctxFor(null));
  assert.equal(r[1].code, "mail_unconfigured");
});
test("mail oral_interview: solo profesor/staff; autorrespuesta fija del servidor", async () => {
  const env = { FORMSUBMIT_ENDPOINT: "https://formsubmit.co/ajax/abc123secret" };
  const fields = { student: "Ana", studentEmail: "alumna@x.com", confirmed: "Intermedio", interviewer: "Prof", notes: "ok", _autoresponse: "spam" };
  let calls = fakeFs({});
  let r = await handleMail("/mail/contact", { form: "oral_interview", fields, idToken: TOK }, env, ctxFor({ uid: "s", email: "alumno@x.com", verified: true }));
  assert.equal(r[0], 403);
  assert.ok(!calls.some((c) => c.url.startsWith("https://formsubmit.co/")));
  calls = fakeFs({ "teachers/prof@x.com": { groups: { arrayValue: {} } } });
  r = await handleMail("/mail/contact", { form: "oral_interview", fields, idToken: TOK }, env, ctxFor({ uid: "t", email: "prof@x.com", verified: true }));
  assert.equal(r[0], 200);
  const sent = calls.find((c) => c.url.startsWith("https://formsubmit.co/")).body;
  assert.ok(sent._autoresponse.indexOf("spam") < 0 && sent._autoresponse.indexOf("Core Practice · Niveles 1–3") > 0);
  assert.equal(sent.email, "alumna@x.com");
  assert.equal(sent.enviado_por, "prof@x.com");
  calls = fakeFs({ "teachers/prof@x.com": {} });
  r = await handleMail("/mail/contact", { form: "oral_interview", fields, idToken: TOK }, Object.assign({ MAIL_ORAL_AUTORESPONSE: "0" }, env), ctxFor({ uid: "t", email: "prof@x.com", verified: true }));
  assert.equal(calls.find((c) => c.url.startsWith("https://formsubmit.co/")).body._autoresponse, undefined);
  r = await handleMail("/mail/contact", { form: "oral_interview", fields: Object.assign({}, fields, { confirmed: "Dios" }), idToken: TOK }, env, ctxFor({ uid: "t", email: "prof@x.com", verified: true }));
  assert.equal(r[0], 400);
});
