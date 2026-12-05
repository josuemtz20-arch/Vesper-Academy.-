import test from "node:test";
import assert from "node:assert/strict";
import { extractGapTerms, isoWeek, weekShift, GapCounter, GAP_MAX_CHARS } from "./gaps_core.mjs";
import { buildGraph } from "./core.mjs";
import { coverOf, formatReport } from "./gaps.mjs";

/* ---------- extracción (privacidad) ---------- */
test("nunca entra un término con dígitos (teléfonos, fechas, códigos)", () => {
  for (const s of ["llámame al 55 1234 5678 grammar", "llámame al 5512345678", "abc123 tel5512345678 2026", "el 12/03/1999 grammar"]) {
    for (const t of extractGapTerms(s)) assert.ok(!/\d/.test(t), s + " → " + t);
  }
  assert.deepEqual(extractGapTerms("5512345678 2026 12/03/1999"), []);
});
test("un mensaje con correo o web no cuenta nada", () => {
  assert.deepEqual(extractGapTerms("escríbeme a juan.perez@gmail.com sobre grammar"), []);
  assert.deepEqual(extractGapTerms("grammar en www.ejemplo.com"), []);
  assert.deepEqual(extractGapTerms("grammar https://ejemplo.com/x"), []);
});
test("datos personales: si el mensaje los trae, no se cuenta NADA", () => {
  const ximena = "My name is Ximena Zubiria, my email is ximena.zubiria@gmail.com, I live on Calle Olmo in colonia Roma";
  assert.deepEqual(extractGapTerms(ximena), []);
  for (const s of ["me llamo ximena zubiria", "mi nombre es ximena", "i live near the river park", "vivo en la roma",
    "i work at acme grammar", "trabajo en farmacia", "calle olmo esquina", "colonia roma norte", "olmo street corner",
    "fifth avenue store", "my address please", "mi dirección exacta", "mi correo personal", "mi celular nuevo"]) {
    assert.deepEqual(extractGapTerms(s), [], s);
  }
});
test("palabras con mayúscula inicial a media frase (nombres propios) no cuentan", () => {
  const t = extractGapTerms("How do I use the subjunctive? Ask Ximena tomorrow about Monterrey grammar");
  for (const bad of ["ximen", "ximena", "monterrey", "monterey"]) assert.ok(!t.includes(bad), bad + " en " + t);
  assert.ok(t.includes("subjunctiv"));
  assert.deepEqual(extractGapTerms("I went to Zubiria with Olmo").filter((x) => /zubir|olmo/.test(x)), []);
  // al inicio de oración sí cuenta (después de punto, ¿ o al principio)
  assert.ok(extractGapTerms("Subjunctive rules. Grammar question").includes("gram"));
  assert.ok(extractGapTerms("¿Subjunctive o indicativo?").includes("subjunctiv"));
});
test("solo términos de 4 a 20 letras", () => {
  const t = extractGapTerms("sol mar supercalifragilisticoespialidosisimo grammar");
  assert.ok(t.every((x) => x.length >= 4 && x.length <= 20), JSON.stringify(t));
  assert.ok(!t.some((x) => x.startsWith("supercali")));
});
test("las palabras de conversación (GENERIC) no cuentan", () => {
  assert.deepEqual(extractGapTerms("hola Vesper, quiero hablar, ayúdame, no entiendo"), []);
  assert.deepEqual(extractGapTerms("help me, I want to say and tell"), []);
});
test("máximo 5 términos distintos por mensaje, los primeros y sin repetir", () => {
  const t = extractGapTerms("phrasal phrasal verbs present perfect continuous tense difference grammar");
  assert.equal(t.length, 5);
  assert.equal(new Set(t).size, 5);
  assert.equal(t[0], "phrasal");
});
test("mensajes de más de 300 caracteres no se cuentan", () => {
  const long = "grammar ".repeat(Math.ceil((GAP_MAX_CHARS + 1) / 8));
  assert.ok(long.trim().length > GAP_MAX_CHARS);
  assert.deepEqual(extractGapTerms(long), []);
  assert.ok(extractGapTerms("grammar question about phrasal verbs").length > 0);
});
test("entradas raras no rompen", () => {
  for (const x of [null, undefined, 42, {}, "", "   ", "¿?¡!"]) assert.deepEqual(extractGapTerms(x), []);
});

/* ---------- semana ISO ---------- */
test("semana ISO con el año del jueves", () => {
  assert.equal(isoWeek(new Date("2026-12-05T12:00:00Z")), "2026-W49");
  assert.equal(isoWeek(new Date("2021-01-03T00:00:00Z")), "2020-W53");
  assert.equal(isoWeek(new Date("2027-01-01T00:00:00Z")), "2026-W53");
  assert.equal(isoWeek(new Date("2027-01-04T00:00:00Z")), "2027-W01");
});

/* ---------- contador (con un almacén falso) ---------- */
function fakeStorage() {
  const m = new Map();
  return {
    m,
    async get(k) { return m.has(k) ? structuredClone(m.get(k)) : undefined; },
    async put(k, v) { m.set(k, structuredClone(v)); },
    async delete(k) { m.delete(k); }
  };
}

test("cuenta por semana y el reporte solo enseña conteos >= 3, ordenados", async () => {
  const s = fakeStorage();
  const c = new GapCounter(s);
  for (let i = 0; i < 4; i++) await c.record(["phrasal", "verb"], "2026-W49");
  for (let i = 0; i < 3; i++) await c.record(["idiom"], "2026-W49");
  await c.record(["juan", "perez"], "2026-W49");                // nombre dicho una vez
  await c.record(["juan"], "2026-W49");                         // dos veces: aún no sale
  const r = await c.report(3, "2026-W49");
  assert.equal(r.min, 3);
  assert.deepEqual(r.weeks, [{ week: "2026-W49", terms: [["phrasal", 4], ["verb", 4], ["idiom", 3]] }]);
  assert.ok(!JSON.stringify(r).includes("juan"));
  assert.ok(!JSON.stringify(r).includes("perez"));
});
test("lo guardado no conserva el orden de las palabras: claves en orden alfabético", async () => {
  const s = fakeStorage();
  const c = new GapCounter(s);
  await c.record(["zeta", "mood", "alfa"], "2026-W49");
  await c.record(["beta"], "2026-W49");
  assert.deepEqual(Object.keys(s.m.get("w:2026-W49")), ["alfa", "beta", "mood", "zeta"]);
});
test("lo guardado es solo semana → { término: conteo }", async () => {
  const s = fakeStorage();
  const c = new GapCounter(s);
  await c.record(["phrasal", "verb"], "2026-W49");
  assert.deepEqual([...s.m.keys()].sort(), ["w:2026-W49", "weeks"]);
  assert.deepEqual(s.m.get("w:2026-W49"), { phrasal: 1, verb: 1 });
  assert.deepEqual(s.m.get("weeks"), ["2026-W49"]);
});
test("el contador vuelve a filtrar lo que recibe (defensa si lo llaman mal)", async () => {
  const s = fakeStorage();
  const c = new GapCounter(s);
  const n = await c.record(["ok", "5512345678", "mi frase completa", "a@b.com", "valid", "valid", "x".repeat(25)], "2026-W49");
  assert.equal(n, 1);
  assert.deepEqual(s.m.get("w:2026-W49"), { valid: 1 });
  assert.equal(await c.record(["grammar"], "no-es-semana"), 0);
  assert.equal(await c.record([], "2026-W49"), 0);
});
test("tope de términos por semana: lleno, se ignoran los nuevos pero los viejos siguen contando", async () => {
  const s = fakeStorage();
  const c = new GapCounter(s, { cap: 3 });
  await c.record(["alfa", "beta", "gama"], "2026-W49");
  await c.record(["delta", "alfa"], "2026-W49");
  assert.deepEqual(s.m.get("w:2026-W49"), { alfa: 2, beta: 1, gama: 1 });
});
test("8 semanas por FECHA: report() borra lo viejo aunque ya no se cuente nada", async () => {
  const s = fakeStorage();
  const c = new GapCounter(s);
  for (let k = 0; k < 3; k++) { await c.record(["grammar"], "2026-W40"); await c.record(["idiom"], "2026-W45"); }
  assert.equal((await c.report(3, "2026-W47")).weeks.length, 2);     // W40 = actual − 7: aún entra
  const r = await c.report(3, "2026-W53");                            // oldest = W46: las dos se van
  assert.deepEqual(r.weeks, []);
  assert.ok(!s.m.has("w:2026-W40") && !s.m.has("w:2026-W45"));
  assert.deepEqual(s.m.get("weeks"), []);
});
test("record() también poda por fecha (semanas sueltas, no por cuántas hay)", async () => {
  const s = fakeStorage();
  const c = new GapCounter(s);
  await c.record(["grammar"], "2026-W30");
  await c.record(["grammar"], "2026-W49");
  assert.deepEqual(s.m.get("weeks"), ["2026-W49"]);
  assert.ok(!s.m.has("w:2026-W30"));
});
test("weekShift cruza años", () => {
  assert.equal(weekShift("2026-W49", -7), "2026-W42");
  assert.equal(weekShift("2027-W02", -7), "2026-W48");
  assert.equal(weekShift("2026-W53", 1), "2027-W01");
});
test("guarda máximo 8 semanas y borra las viejas", async () => {
  const s = fakeStorage();
  const c = new GapCounter(s);
  const weeks = [];
  for (let i = 1; i <= 11; i++) weeks.push("2026-W" + String(i).padStart(2, "0"));
  for (const w of weeks) for (let k = 0; k < 3; k++) await c.record(["grammar"], w);
  assert.deepEqual(s.m.get("weeks"), weeks.slice(-8));
  for (const w of weeks.slice(0, 3)) assert.ok(!s.m.has("w:" + w), w + " debió borrarse");
  const r = await c.report(3, "2026-W11");
  assert.equal(r.weeks.length, 8);
  assert.equal(r.weeks[0].week, "2026-W11");                   // la más nueva primero
  assert.deepEqual(r.weeks[0].terms, [["grammar", 3]]);
});
test("cambio de año: 2026-W53 queda antes de 2027-W01", async () => {
  const s = fakeStorage();
  const c = new GapCounter(s, { weeks: 2 });
  await c.record(["grammar"], "2026-W52");
  await c.record(["grammar"], "2026-W53");
  await c.record(["grammar"], "2027-W01");
  assert.deepEqual(s.m.get("weeks"), ["2026-W53", "2027-W01"]);
});

/* ---------- reporte local ---------- */
test("el reporte local marca cubierto o HUECO", () => {
  const g = buildGraph([
    { id: "phrasal-verbs", description: "phrasal verbs básicos", body: "get up, look for", links: [] },
    { id: "say-tell", description: "say o tell", body: "diferencia", links: [] }
  ]);
  assert.equal(coverOf(g, "phrasal"), "phrasal-verbs");
  assert.equal(coverOf(g, "quimica"), null);
  const txt = formatReport({ min: 3, weeks: [{ week: "2026-W49", terms: [["phrasal", 5], ["quimica", 3]] }] }, g);
  assert.match(txt, /phrasal\s+cubierto por phrasal-verbs/);
  assert.match(txt, /quimica\s+HUECO/);
  assert.equal(formatReport({ min: 3, weeks: [] }, g), "Sin datos todavía.");
});
