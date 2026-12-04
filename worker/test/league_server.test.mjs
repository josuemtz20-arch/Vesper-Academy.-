// Pruebas de league_server.js: topes globales y por cuenta, caché de la
// división tras /league/xp y salas nuevas de Bronce.   node --test worker/test/
import test from "node:test";
import assert from "node:assert/strict";

import * as L from "../league_server.js";

const BASE = "https://firestore.googleapis.com/v1/projects/vesper-academy/databases/teachermanuals/documents";
const NAME = (rel) => "projects/vesper-academy/databases/teachermanuals/documents/" + rel;
const TOK = "good-token-xxxxxxxxxxxxxxxx";
const S = (v) => ({ stringValue: v }), I = (v) => ({ integerValue: String(v) });

/* Firestore simulado con estado: los commits se aplican (con sus
   precondiciones) y se cuentan las llamadas por tipo. */
function fakeFs(docs, opts = {}) {
  let clock = 0;
  const meta = {};                     // rel -> updateTime
  for (const k of Object.keys(docs)) meta[k] = "t" + (clock++);
  const calls = { batchGet: 0, runQuery: 0, commit: 0, log: [] };
  let failNext = opts.failCommits || 0;
  global.fetch = async (url, init) => {
    const body = init && init.body ? JSON.parse(init.body) : null;
    calls.log.push({ url, body });
    const ok = (j) => ({ ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) });
    const fail = (st) => ({ ok: false, status: st, json: async () => ({}), text: async () => "conflict" });
    if (url === BASE + ":batchGet") {
      calls.batchGet++;
      if (opts.latency) await new Promise((r) => setTimeout(r, Math.random() * opts.latency));
      return ok(body.documents.map((n) => {
        const rel = n.slice(NAME("").length);
        return docs[rel] ? { found: { name: n, fields: docs[rel], updateTime: meta[rel] } } : { missing: n };
      }));
    }
    if (url === BASE + ":commit") {
      calls.commit++;
      if (opts.latency) await new Promise((r) => setTimeout(r, Math.random() * opts.latency));
      if (failNext > 0) {
        failNext--;
        if (opts.onFail) opts.onFail(docs, meta);
        return fail(opts.failStatus || 409);
      }
      for (const w of body.writes) {
        const rel = w.update.name.slice(NAME("").length);
        const pre = w.currentDocument || {};
        if (pre.exists === false && docs[rel]) return fail(409);
        if (pre.updateTime && meta[rel] !== pre.updateTime) return fail(409);
      }
      const results = [];
      for (const w of body.writes) {
        const rel = w.update.name.slice(NAME("").length);
        const next = w.updateMask ? Object.assign({}, docs[rel] || {}, w.update.fields) : w.update.fields;
        const tr = [];
        for (const t of w.updateTransforms || []) {
          const v = parseInt(((next[t.fieldPath] || {}).integerValue) || "0", 10) + parseInt(t.increment.integerValue, 10);
          next[t.fieldPath] = I(v);
          tr.push(I(v));
        }
        docs[rel] = next;
        meta[rel] = "t" + (clock++);
        results.push(tr.length ? { transformResults: tr } : {});
      }
      return ok({ writeResults: results });
    }
    if (url.endsWith(":runQuery")) {
      calls.runQuery++;
      const div = body.structuredQuery.where.fieldFilter.value.stringValue;
      const wk = decodeURIComponent(url.slice(BASE.length + "/leagues/".length, -":runQuery".length));
      const out = Object.keys(docs).filter((k) => k.startsWith("leagues/" + wk + "/members/") && docs[k].div && docs[k].div.stringValue === div)
        .map((k) => ({ document: { name: NAME(k), fields: docs[k] } }));
      return ok(out.length ? out : [{ readTime: "x" }]);
    }
    throw new Error("fetch inesperado " + url);
  };
  return calls;
}

/* contadores como el RateLimiter DO: perDay 0 = sin tope */
function fakeRate() {
  const n = new Map();
  const rate = async (key, perMin, perDay) => {
    const c = n.get(key) || 0;
    if (perDay > 0 && c >= perDay) return { ok: false, scope: "day", retryAfter: 77 };
    n.set(key, c + 1);
    return { ok: true };
  };
  rate.count = (k) => n.get(k) || 0;
  return rate;
}

/* ctx con limitOf real (defaults del módulo + env), como en el Worker */
function ctxFor(users, env, rate) {
  return {
    ip: "1.2.3.4",
    rate,
    limitOf: (name) => {
      const v = env[name] != null ? parseInt(env[name], 10) : NaN;
      return isNaN(v) || v < 0 ? L.LEAGUE_RATE_DEFAULTS[name] : v;
    },
    lookupUser: async (e, tok) => users[tok] || null,
    saAccessToken: async () => "sa",
    fsBase: () => BASE
  };
}
const user = (uid) => ({ uid, email: uid + "@x.mx", verified: true });
const tokOf = (uid) => TOK + uid;
function usersOf(...uids) { const o = {}; for (const u of uids) o[tokOf(u)] = user(u); return o; }
const board = (uid, env, ctx) => L.handleLeague("/league/board", { idToken: tokOf(uid) }, env, ctx);
const xp = (uid, add, env, ctx, alias) => L.handleLeague("/league/xp", { idToken: tokOf(uid), add, alias }, env, ctx);

/* ---------- defaults ---------- */
test("defaults: por cuenta a ritmo humano y topes globales", () => {
  const D = L.LEAGUE_RATE_DEFAULTS;
  assert.equal(D.RL_LEAGUE_BOARD_UID_PER_DAY, 120);
  assert.equal(D.RL_LEAGUE_XP_UID_PER_DAY, 100);
  assert.equal(D.RL_LEAGUE_BOARD_GLOBAL_PER_DAY, 1000);
  assert.equal(D.RL_LEAGUE_XP_GLOBAL_PER_DAY, 3000);
  assert.equal(D.LEAGUE_ROOM_FILL, 20);
});

/* ---------- topes globales ---------- */
test("tope global del tablero: pasado el tope, 429 aunque cada cuenta esté dentro del suyo", async () => {
  L._resetCaches();
  fakeFs({});
  const env = { RL_LEAGUE_BOARD_GLOBAL_PER_DAY: "3" };
  const rate = fakeRate();
  const ctx = ctxFor(usersOf("a", "b", "c", "d"), env, rate);
  for (const u of ["a", "b", "c"]) assert.equal((await board(u, env, ctx))[0], 200, u);
  const [st, out] = await board("d", env, ctx);
  assert.equal(st, 429);
  assert.equal(out.code, "rate_limited");
  assert.equal(out.retryAfter, 77);
  assert.equal(rate.count("league-board-global"), 3);
  /* el de xp es otro contador */
  assert.equal((await xp("d", 10, env, ctx))[0], 200);
});

test("tope global de xp: pasado el tope, 429 y no se lee ni escribe Firestore", async () => {
  L._resetCaches();
  const calls = fakeFs({});
  const env = { RL_LEAGUE_XP_GLOBAL_PER_DAY: "2" };
  const rate = fakeRate();
  const ctx = ctxFor(usersOf("a", "b", "c"), env, rate);
  assert.equal((await xp("a", 10, env, ctx))[0], 200);
  assert.equal((await xp("b", 10, env, ctx))[0], 200);
  const before = calls.log.length;
  const [st] = await xp("c", 10, env, ctx);
  assert.equal(st, 429);
  assert.equal(calls.log.length, before, "sin llamadas a Firestore");
  assert.equal(rate.count("league-xp-global"), 2);
});

test("tablero: los hits de caché no consumen league-board-global; solo el fallo hacia Firestore", async () => {
  L._resetCaches();
  const calls = fakeFs({});
  const env = {};
  const rate = fakeRate();
  const ctx = ctxFor(usersOf("a"), env, rate);
  assert.equal((await board("a", env, ctx))[0], 200);
  assert.equal(rate.count("league-board-global"), 1, "fallo de caché: 1");
  const before = calls.log.length;
  for (let i = 0; i < 5; i++) assert.equal((await board("a", env, ctx))[0], 200);
  assert.equal(calls.log.length, before, "0 lecturas de Firestore");
  assert.equal(rate.count("league-board-global"), 1, "5 hits de caché: sigue en 1");
});

test("tablero: con el tope global agotado, un hit de caché igual responde 200", async () => {
  L._resetCaches();
  fakeFs({});
  const env = { RL_LEAGUE_BOARD_GLOBAL_PER_DAY: "1" };
  const rate = fakeRate();
  const ctx = ctxFor(usersOf("a", "b"), env, rate);
  assert.equal((await board("a", env, ctx))[0], 200);
  assert.equal((await board("a", env, ctx))[0], 200, "hit de caché, aunque el tope ya se gastó");
  assert.equal((await board("b", env, ctx))[0], 429, "fallo de caché sin cupo");
});

/* ---------- tope por cuenta ---------- */
test("tope por cuenta: la cuenta agotada recibe 429 sin gastar el tope global; otra cuenta sigue", async () => {
  L._resetCaches();
  fakeFs({});
  const env = { RL_LEAGUE_BOARD_UID_PER_DAY: "2", RL_LEAGUE_XP_UID_PER_DAY: "1" };
  const rate = fakeRate();
  const ctx = ctxFor(usersOf("a", "b"), env, rate);
  assert.equal((await board("a", env, ctx))[0], 200);
  assert.equal((await board("a", env, ctx))[0], 200);
  assert.equal((await board("a", env, ctx))[0], 429);
  assert.equal(rate.count("league-board-global"), 1, "el rechazo por cuenta y los hits de caché no cuentan en el global");
  assert.equal((await board("b", env, ctx))[0], 200);
  assert.equal((await xp("a", 5, env, ctx))[0], 200);
  assert.equal((await xp("a", 5, env, ctx))[0], 429);
  assert.equal(rate.count("league-board-uid:a"), 2);
  assert.equal(rate.count("league-xp-uid:a"), 1);
});

/* ---------- caché de la división ---------- */
test("xp con la división en caché: no hay otro runQuery y la fila se actualiza", async () => {
  L._resetCaches();
  const wk = L.isoWeek(Date.now(), -360);
  const calls = fakeFs({
    "league_place/u1": { tier: I(1), div: S("plata-2"), week: S(wk) },
    "league_place/u2": { tier: I(1), div: S("plata-2"), week: S(wk) },
    "league_place/u9": { tier: I(1), div: S("plata-2"), week: S(wk) },
    ["leagues/" + wk + "/members/u1"]: { alias: S("Ana"), xp: I(250), div: S("plata-2"), tier: I(1) },
    ["leagues/" + wk + "/members/u2"]: { alias: S("Beto"), xp: I(400), div: S("plata-2"), tier: I(1) }
  });
  const env = {};
  const ctx = ctxFor(usersOf("u1", "u2", "u9"), env, fakeRate());
  let [st, out] = await board("u1", env, ctx);
  assert.equal(st, 200);
  assert.equal(calls.runQuery, 1);
  assert.equal(out.me.xp, 250);

  [st, out] = await xp("u1", 300, env, ctx, "Ana María");
  assert.equal(st, 200); assert.equal(out.xp, 550);
  assert.equal(calls.runQuery, 1, "/league/xp no dispara runQuery");
  assert.equal(calls.commit, 1);

  [st, out] = await board("u1", env, ctx);
  assert.equal(calls.runQuery, 1, "el tablero sale de la caché");
  assert.equal(out.me.xp, 550, "mi fila ya trae el XP nuevo");
  assert.ok(out.rows.some((r) => r.isMe && r.alias === "Ana María"), "y el alias nuevo");
  /* lo ve también otra cuenta de la misma sala */
  [st, out] = await board("u2", env, ctx);
  assert.equal(calls.runQuery, 1);
  assert.ok(out.rows.some((r) => r.real && !r.isMe && r.xp === 550));

  /* alguien que no estaba en la entrada cacheada se agrega */
  [st, out] = await xp("u9", 120, env, ctx, "Nuevo");
  assert.equal(st, 200);
  [st, out] = await board("u2", env, ctx);
  assert.equal(calls.runQuery, 1);
  assert.equal(out.rows.filter((r) => r.real).length, 3);
  assert.ok(out.rows.some((r) => r.real && r.alias === "Nuevo" && r.xp === 120));
});

/* ---------- salas nuevas de Bronce ---------- */
test("roomOf: FILL lugares por sala desde bronce-100 y vuelta tras 999", () => {
  assert.equal(L.roomOf(1, 20), "bronce-100");
  assert.equal(L.roomOf(20, 20), "bronce-100");
  assert.equal(L.roomOf(21, 20), "bronce-101");
  assert.equal(L.roomOf(900 * 20, 20), "bronce-999");
  assert.equal(L.roomOf(900 * 20 + 1, 20), "bronce-100");
  assert.equal(L.roomOf(0, 20), "bronce-100");
});

test("primer XP sin colocación: contador atómico -> sala, league_place con exists:false", async () => {
  L._resetCaches();
  const docs = { "league_rooms/bronce": { c: I(20) } };
  const calls = fakeFs(docs);
  const env = {};
  const ctx = ctxFor(usersOf("new1", "new2"), env, fakeRate());
  let [st, out] = await xp("new1", 50, env, ctx, "Lia");
  assert.equal(st, 200); assert.equal(out.accepted, 50);
  const commits = calls.log.filter((c) => c.url.endsWith(":commit")).map((c) => c.body.writes);
  assert.equal(commits.length, 3, "contador, colocación, miembro");
  assert.equal(commits[0][0].update.name, NAME("league_rooms/bronce"));
  assert.deepEqual(commits[0][0].updateTransforms, [{ fieldPath: "c", increment: { integerValue: "1" } }]);
  assert.ok(!commits[0][0].currentDocument, "el contador no lleva precondición");
  assert.equal(commits[1][0].update.name, NAME("league_place/new1"));
  assert.deepEqual(commits[1][0].currentDocument, { exists: false });
  assert.equal(commits[1][0].update.fields.div.stringValue, "bronce-101");
  assert.equal(commits[1][0].update.fields.tier.integerValue, "0");
  assert.equal(commits[1][0].update.fields.week.stringValue, out.week);
  assert.equal(commits[2][0].update.fields.div.stringValue, "bronce-101", "el miembro va a la sala nueva");
  /* el tablero ya es el de esa sala */
  [st, out] = await board("new1", env, ctx);
  assert.equal(out.division, "bronce-101");
  assert.equal(out.place.status, "ok");
  assert.equal(out.me.xp, 50);
  /* la siguiente cuenta entra a la misma sala; el segundo XP ya no cuenta */
  await xp("new2", 10, env, ctx);
  assert.equal(docs["league_place/new2"].div.stringValue, "bronce-101");
  assert.equal(docs["league_rooms/bronce"].c.integerValue, "22");
  const n = calls.commit;
  await xp("new2", 10, env, ctx);
  assert.equal(calls.commit, n + 1, "solo el commit del miembro");
  assert.equal(docs["league_rooms/bronce"].c.integerValue, "22");
});

test("sin contador: empieza en bronce-100; LEAGUE_ROOM_FILL configurable", async () => {
  L._resetCaches();
  const docs = {};
  fakeFs(docs);
  const env = { LEAGUE_ROOM_FILL: "2" };
  const ctx = ctxFor(usersOf("a", "b", "c"), env, fakeRate());
  for (const u of ["a", "b", "c"]) assert.equal((await xp(u, 10, env, ctx))[0], 200);
  assert.equal(docs["league_place/a"].div.stringValue, "bronce-100");
  assert.equal(docs["league_place/b"].div.stringValue, "bronce-100");
  assert.equal(docs["league_place/c"].div.stringValue, "bronce-101");
});

test("carrera: 45 cuentas nuevas con su primer XP a la vez -> todas colocadas, salas de 20", async () => {
  L._resetCaches();
  const docs = {};
  fakeFs(docs, { latency: 3 });
  const env = {};
  const uids = Array.from({ length: 45 }, (_, i) => "nuevo" + i);
  const ctx = ctxFor(usersOf(...uids), env, fakeRate());
  const outs = await Promise.all(uids.map((u) => xp(u, 10, env, ctx)));
  assert.ok(outs.every((o) => o[0] === 200 && o[1].accepted === 10));
  const wk = outs[0][1].week;
  const per = {};
  for (const u of uids) {
    const p = docs["league_place/" + u];
    assert.ok(p, u + " colocado");
    assert.equal(docs["leagues/" + wk + "/members/" + u].div.stringValue, p.div.stringValue, u + " juega en su sala");
    per[p.div.stringValue] = (per[p.div.stringValue] || 0) + 1;
  }
  assert.deepEqual(per, { "bronce-100": 20, "bronce-101": 20, "bronce-102": 5 });
  assert.equal(docs["league_rooms/bronce"].c.integerValue, "45");
});

test("la misma cuenta dos veces a la vez: una sola colocación y el miembro en ella", async () => {
  L._resetCaches();
  const docs = { "league_rooms/bronce": { c: I(19) } };
  fakeFs(docs, { latency: 3 });
  const env = {};
  const ctx = ctxFor(usersOf("x"), env, fakeRate());
  const outs = await Promise.all([xp("x", 10, env, ctx), xp("x", 10, env, ctx)]);
  assert.ok(outs.every((o) => o[0] === 200));
  const wk = outs[0][1].week;
  assert.equal(docs["leagues/" + wk + "/members/x"].div.stringValue, docs["league_place/x"].div.stringValue);
});

test("si la colocación falla: 503, no se escribe el miembro y el siguiente XP la reintenta", async () => {
  L._resetCaches();
  const docs = {};
  fakeFs(docs, { failCommits: 1, failStatus: 500 });
  const env = {};
  const ctx = ctxFor(usersOf("y"), env, fakeRate());
  let [st, out] = await xp("y", 10, env, ctx);
  assert.equal(st, 503);
  const wk = L.isoWeek(Date.now(), -360);
  assert.ok(!docs["league_place/y"]);
  assert.ok(!docs["leagues/" + wk + "/members/y"], "sin miembro sin colocación");
  [st, out] = await xp("y", 10, env, ctx);
  assert.equal(st, 200); assert.equal(out.accepted, 10);
  assert.equal(docs["league_place/y"].div.stringValue, "bronce-100");
  assert.equal(docs["leagues/" + wk + "/members/y"].div.stringValue, "bronce-100");
});

test("miembro de esta semana sin colocación y con XP 0: se coloca", async () => {
  L._resetCaches();
  const wk = L.isoWeek(Date.now(), -360);
  const docs = { ["leagues/" + wk + "/members/z0"]: { alias: S("Cero"), xp: I(0), div: S("bronce-1"), tier: I(0) } };
  fakeFs(docs);
  const env = {};
  const ctx = ctxFor(usersOf("z0"), env, fakeRate());
  assert.equal((await xp("z0", 10, env, ctx))[0], 200);
  assert.equal(docs["league_place/z0"].div.stringValue, "bronce-100");
  assert.equal(docs["leagues/" + wk + "/members/z0"].div.stringValue, "bronce-100");
});

test("quien ya juega esta semana sin colocación no se mueve a mitad de semana", async () => {
  L._resetCaches();
  const wk = L.isoWeek(Date.now(), -360);
  const docs = { ["leagues/" + wk + "/members/old"]: { alias: S("Vieja"), xp: I(80), div: S("bronce-1"), tier: I(0) } };
  const calls = fakeFs(docs);
  const env = {};
  const ctx = ctxFor(usersOf("old"), env, fakeRate());
  assert.equal((await xp("old", 10, env, ctx))[0], 200);
  assert.ok(!docs["league_place/old"]);
  assert.ok(!docs["league_rooms/bronce"]);
  assert.equal(calls.commit, 1);
  assert.equal(docs["leagues/" + wk + "/members/old"].div.stringValue, "bronce-1");
});

test("abrir el tablero sin colocación no escribe nada", async () => {
  L._resetCaches();
  const calls = fakeFs({});
  const env = {};
  const ctx = ctxFor(usersOf("z"), env, fakeRate());
  const [st, out] = await board("z", env, ctx);
  assert.equal(st, 200);
  assert.equal(out.division, "bronce-1");
  assert.equal(calls.commit, 0);
});
