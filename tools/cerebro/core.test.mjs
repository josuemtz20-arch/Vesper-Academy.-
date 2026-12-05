import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildGraph, activate, reinforce, tokenize, stem, synonyms, queryTerms, bridge, lint, consolidate } from "./core.mjs";

const docs = [
  { id: "examenes", description: "banco de exámenes de nivel", body: "preguntas de opción múltiple y claves", links: ["liga"] },
  { id: "liga", description: "divisiones de la liga de alumnos", body: "bronce plata oro", links: [] },
  { id: "secreto", description: "datos internos de pagos", body: "clave examen privada", priv: true, links: [] },
  { id: "gato", description: "Vesper el gato negro", body: "mascota", links: [] }
];
const g = buildGraph(docs);

test("recupera por término y propaga por enlace", () => {
  const r = activate(g, "examen de nivel");
  assert.equal(r[0].id, "examenes");
  assert.ok(r.some((x) => x.id === "liga" && !x.direct), "la liga se enciende por el enlace");
});
test("las notas privadas nunca salen", () => {
  assert.ok(!activate(g, "clave examen privada pagos").some((x) => x.id === "secreto"));
});
test("sin coincidencias no devuelve nada", () => {
  assert.deepEqual(activate(g, "pizza hawaiana"), []);
});
test("refuerzo hebbiano acotado y con decaimiento", () => {
  let L = {};
  for (let i = 0; i < 200; i++) L = reinforce(L, ["a", "b"]);
  assert.ok(L["a|b"] <= 0.6 && L["a|b"] > 0.5);
  assert.deepEqual(reinforce({ "x|y": 0.005 }, []), {});
});

/* ---------- raíces y palabras vacías ---------- */
test("stemming es/en junta variantes", () => {
  const same = (a, b) => assert.equal(stem(a), stem(b), a + " ≈ " + b);
  same("alumnos", "alumna");
  same("clases", "class");
  same("classes", "clase");
  same("publicar", "publicado");
  same("lecciones", "leccion");
  same("correction", "correccion");
  same("pronunciation", "pronunciacion");
  same("speaking", "speak");
  same("wanted", "want");
  same("examenes", "examen");
  assert.equal(stem("studies"), "study");
  assert.equal(stem("actually"), "actual");
  assert.equal(stem("rapidamente"), "rapid");
});
test("stemming no destruye palabras cortas", () => {
  for (const w of ["gato", "time", "red", "need", "used", "thing", "bus"]) assert.ok(stem(w).length >= 3, w + " → " + stem(w));
  assert.equal(stem("gato"), "gato");
  assert.equal(stem("time"), "time");
  assert.equal(stem("need"), "need");
  assert.equal(stem("2027"), "2027");
});
test("tokenize: acentos, palabras vacías y términos cortos que importan", () => {
  assert.deepEqual(tokenize("¿Cuándo es la Clase?"), ["clas"]);
  assert.deepEqual(tokenize("the and of to how"), []);
  assert.deepEqual(tokenize("la th y el -ed"), ["th", "ed"]);
});

/* ---------- sinónimos ---------- */
test("sinónimos es↔en del dominio", () => {
  assert.ok(synonyms(stem("examen")).includes(stem("exam")));
  assert.ok(synonyms(stem("teacher")).includes(stem("maestro")));
  assert.ok(synonyms(stem("video")).includes(stem("reel")));
  assert.ok(synonyms(stem("publicar")).includes(stem("deploy")));
  const q = queryTerms("exam");
  assert.equal(q.get(stem("exam")), 1);
  assert.ok(q.get(stem("examen")) < 1, "el sinónimo pesa menos que lo escrito");
});
test("una consulta en inglés encuentra la nota en español", () => {
  const g2 = buildGraph([
    { id: "maestros", description: "cómo trabajan los maestros de la escuela", body: "planeación semanal" },
    { id: "pagos", description: "fechas de pago y recibos", body: "transferencia" }
  ]);
  assert.equal(activate(g2, "teachers")[0].id, "maestros");
  assert.equal(activate(g2, "payment dates")[0].id, "pagos");
});
test("un grafo compilado con el formato v1 se sigue consultando", () => {
  const v1 = { v: 1, nodes: [{ id: "n", title: "n", description: "", priv: false, w: { alumno: 0.7, clas: 0.7 } }], edges: {} };
  const r = activate(v1, "alumnos");
  assert.equal(r[0] && r[0].id, "n");
  const sinVersion = { nodes: v1.nodes, edges: {} };
  assert.equal(activate(sinVersion, "alumnos")[0].id, "n");
});
test("la propagación no deja que una nota-centro tape la coincidencia directa", () => {
  const many = [{ id: "precios-video", description: "cuánto cuesta un video generado", body: "precio por cinco segundos" },
    { id: "centro", description: "todo sobre videos", body: "video reel video", links: [] }];
  for (let i = 0; i < 8; i++) many.push({ id: "v" + i, description: "otro video " + i, body: "video clip " + i, links: ["centro"] });
  const G = buildGraph(many);
  assert.equal(activate(G, "cuánto cuesta un video", { agg: "sum" })[0].id, "centro", "con suma, el centro gana");
  const r = activate(G, "cuánto cuesta un video", { k: 10 });
  assert.notEqual(r[0].id, "centro");
  const pos = (id) => { const i = r.findIndex((x) => x.id === id); return i < 0 ? 99 : i; };
  assert.ok(pos("precios-video") < pos("centro"), "la coincidencia directa queda arriba del centro");
});

/* ---------- bridge / lint / consolidate ---------- */
const chain = buildGraph([
  { id: "a", description: "nota a", body: "uno", links: ["b"] },
  { id: "b", description: "nota b", body: "dos", links: ["c"] },
  { id: "c", description: "nota c", body: "tres", links: [] },
  { id: "x", description: "nota x", body: "cuatro", links: ["a", "z"] },
  { id: "p", description: "privada", body: "cinco", links: ["a", "z"], priv: true },
  { id: "z", description: "nota z", body: "seis", links: [] }
]);
test("bridge encuentra el camino más fuerte", () => {
  const r = bridge(chain, "a", "c");
  assert.deepEqual(r.path, ["a", "b", "c"]);
  assert.equal(r.steps.length, 2);
  assert.equal(r.strength, 1);
  assert.deepEqual(bridge(chain, "a", "a").path, ["a"]);
});
test("bridge se salta las privadas y no conecta con ellas", () => {
  const r = bridge(chain, "a", "z");
  assert.deepEqual(r.path, ["a", "x", "z"], "pasa por x, no por la privada p");
  assert.equal(bridge(chain, "a", "p"), null);
  assert.equal(bridge(chain, "a", "no-existe"), null);
  const solo = buildGraph([{ id: "m", body: "uno", links: ["q"] }, { id: "q", priv: true, body: "dos", links: ["n"] }, { id: "n", body: "tres" }]);
  assert.equal(bridge(solo, "m", "n"), null, "el único camino era por una privada");
});
test("bridge prefiere el producto de pesos más alto", () => {
  const G = { v: 2, nodes: ["s", "m", "t", "u"].map((id) => ({ id, w: {} })),
    edges: { "s|t": 0.2, "m|s": 0.9, "m|t": 0.9, "t|u": 0.5 } };
  assert.deepEqual(bridge(G, "s", "t").path, ["s", "m", "t"]); // 0.81 > 0.2
  assert.equal(bridge(G, "s", "t").strength, 0.81);
  const L = bridge(G, "s", "u", { "s|u": 0.6 });
  assert.deepEqual(L.path, ["s", "u"], "usa las conexiones aprendidas");
});
test("lint: huérfanas, enlaces rotos, duplicados y descripciones débiles", () => {
  const d = [
    { id: "uno", description: "Banco de exámenes de nivel para los alumnos", body: "preguntas claves nivel examen", links: ["dos", "fantasma"] },
    { id: "dos", description: "Banco de exámenes de nivel para los alumnos", body: "preguntas claves nivel examen", links: [] },
    { id: "sola", description: "corta", body: "pizza hawaiana con piña", links: [] },
    { id: "vacia", description: "", body: "zzz yyy", links: [] },
    { id: "priv", description: "x", body: "otra cosa", links: ["roto-privado"], priv: true }
  ];
  const r = lint(d, buildGraph(d));
  assert.ok(r.huerfanas.includes("sola") && !r.huerfanas.includes("uno"));
  assert.deepEqual(r.rotos, [{ id: "uno", link: "fantasma" }]);
  assert.equal(r.duplicados.length, 1);
  assert.deepEqual([r.duplicados[0].a, r.duplicados[0].b], ["uno", "dos"]);
  assert.deepEqual(r.debiles.map((x) => x.id).sort(), ["sola", "vacia"]);
  assert.ok(!JSON.stringify(r).includes("priv"), "por defecto no menciona privadas");
  assert.ok(lint(d, buildGraph(d), { includePrivate: true }).rotos.some((x) => x.id === "priv"));
});
test("consolidate propone pares parecidos y no cambia el grafo", () => {
  const d = [
    { id: "audio-practice", description: "audio de práctica con voces generadas", body: "voces audio volumen precios practice" },
    { id: "practice-audio", description: "audio de práctica, voces y volumen", body: "voces audio volumen practice precios" },
    { id: "liga", description: "divisiones de la liga", body: "bronce plata oro" },
    { id: "audio-secreto", description: "audio de práctica con voces generadas", body: "voces audio volumen precios practice", priv: true }
  ];
  const G = buildGraph(d);
  const before = JSON.stringify(G);
  const r = consolidate(G);
  assert.equal(JSON.stringify(G), before);
  assert.equal(r.length, 1);
  assert.deepEqual([r[0].a, r[0].b], ["audio-practice", "practice-audio"]);
  assert.ok(r[0].cos >= 0.4 && r[0].shared.length && r[0].keep);
});

/* ---------- herramientas MCP (carpeta temporal) ---------- */
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "cerebro-test-"));
const NOTES = path.join(TMP, "notas");
const SECRET = "CUERPO-PRIVADO-QX7";
const note = (name, desc, body, extra = "") => "---\nname: " + name + "\ndescription: " + desc + "\n" + extra + "metadata:\n  type: project\n---\n\n" + body + "\n";
function seed() {
  fs.rmSync(NOTES, { recursive: true, force: true });
  fs.mkdirSync(NOTES, { recursive: true });
  fs.writeFileSync(path.join(NOTES, "alfa.md"), note("alfa", "Dónde viven los exámenes de nivel", "Los exámenes viven en exam.html. Ver [[beta]] y [[fantasma]]."));
  fs.writeFileSync(path.join(NOTES, "beta.md"), note("beta", "Cómo se califican los exámenes en el Worker", "El Worker califica con claves del servidor."));
  fs.writeFileSync(path.join(NOTES, "secreta.md"), note("secreta", "Datos internos de exámenes", SECRET + " exámenes claves Worker [[alfa]]", "private: true\n"));
  fs.writeFileSync(path.join(NOTES, "MEMORY.md"), "# índice\n- [alfa](alfa.md) — exámenes\n- [beta](beta.md) — calificación\n");
}
seed();
process.env.CEREBRO_DIR = NOTES;
process.env.CEREBRO_STATE = path.join(TMP, "state.json");
delete process.env.CEREBRO_READONLY;
const { handle } = await import("./mcp.mjs");
let nextId = 1;
function call(name, args = {}) {
  let res;
  handle({ jsonrpc: "2.0", id: nextId++, method: "tools/call", params: { name, arguments: args } }, (o) => { res = o; });
  const r = res.result;
  return { err: !!r.isError, text: r.content.map((c) => c.text).join("\n") };
}
const exists = (...p) => fs.existsSync(path.join(NOTES, ...p));
test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));

test("mcp: tools/list trae las herramientas nuevas", () => {
  let res;
  handle({ jsonrpc: "2.0", id: 0, method: "tools/list" }, (o) => { res = o; });
  const names = res.result.tools.map((t) => t.name);
  for (const n of ["recall", "bridge", "recent", "lint", "consolidate", "update", "forget"]) assert.ok(names.includes(n), n);
});
test("mcp: forget sin confirm no cambia nada", () => {
  seed();
  const idx = fs.readFileSync(path.join(NOTES, "MEMORY.md"), "utf8");
  const r = call("forget", { name: "alfa" });
  assert.ok(!r.err && /Vista previa/.test(r.text), r.text);
  assert.ok(exists("alfa.md") && !exists(".papelera"));
  assert.equal(fs.readFileSync(path.join(NOTES, "MEMORY.md"), "utf8"), idx);
});
test("mcp: forget con confirm mueve a .papelera y quita la línea del índice", () => {
  seed();
  const r = call("forget", { name: "alfa", confirm: true });
  assert.ok(!r.err, r.text);
  assert.ok(!exists("alfa.md") && exists(".papelera", "alfa.md"));
  const idx = fs.readFileSync(path.join(NOTES, "MEMORY.md"), "utf8");
  assert.ok(!idx.includes("(alfa.md)") && idx.includes("(beta.md)"));
  assert.ok(!call("recall", { query: "dónde viven los exámenes" }).text.includes("alfa"), "ya no sale en recall");
  fs.writeFileSync(path.join(NOTES, "alfa.md"), note("alfa", "Otra versión de alfa", "texto"));
  assert.ok(!call("forget", { name: "alfa", confirm: true }).err, "una segunda copia en la papelera no pisa la primera");
  assert.equal(fs.readdirSync(path.join(NOTES, ".papelera")).length, 2);
});
test("mcp: nombres con path traversal se rechazan", () => {
  seed();
  for (const name of ["../alfa", "..\\alfa", "a/b", "/etc/passwd", "C:\\x", "repo:CLAUDE.md", "Alfa", "alfa.md", "", "..", "-x"]) {
    for (const tool of ["forget", "update"]) {
      const r = call(tool, { name, body: "x", confirm: true });
      assert.ok(r.err, tool + " aceptó " + JSON.stringify(name));
    }
  }
  assert.ok(exists("alfa.md") && exists("beta.md") && !exists(".papelera"));
});
test("mcp: las privadas no se tocan ni se muestran", () => {
  seed();
  assert.ok(call("forget", { name: "secreta", confirm: true }).err);
  assert.ok(call("update", { name: "secreta", body: "nuevo", confirm: true }).err);
  assert.ok(exists("secreta.md") && fs.readFileSync(path.join(NOTES, "secreta.md"), "utf8").includes(SECRET));
  const outs = [
    call("recall", { query: "exámenes claves Worker datos internos" }).text,
    call("recent", { n: 50 }).text,
    call("lint").text,
    call("consolidate", { min: 0.01 }).text,
    call("related", { name: "alfa" }).text
  ].join("\n");
  const br = call("bridge", { a: "alfa", b: "secreta" });
  assert.ok(br.err && !br.text.includes(SECRET));
  assert.equal(br.text.replace("secreta", "X"), call("bridge", { a: "alfa", b: "no-existe" }).text.replace("no-existe", "X"),
    "una privada responde igual que una inexistente");
  assert.ok(!outs.includes(SECRET), "ninguna salida muestra el cuerpo privado");
  assert.ok(!outs.includes("secreta"), "ni siquiera el nombre de la privada");
});
test("mcp: update con vista previa y con confirm conserva el frontmatter", () => {
  seed();
  const before = fs.readFileSync(path.join(NOTES, "beta.md"), "utf8");
  const p = call("update", { name: "beta", description: "El Worker califica los exámenes de nivel y jefes", body: "Nuevo cuerpo." });
  assert.ok(!p.err && /Vista previa/.test(p.text), p.text);
  assert.equal(fs.readFileSync(path.join(NOTES, "beta.md"), "utf8"), before);
  const r = call("update", { name: "beta", body: "Nuevo cuerpo.", confirm: true });
  assert.ok(!r.err, r.text);
  const after = fs.readFileSync(path.join(NOTES, "beta.md"), "utf8");
  assert.ok(after.includes("name: beta") && after.includes("description: Cómo se califican") && after.includes("  type: project"));
  assert.ok(after.includes("Nuevo cuerpo.") && !after.includes("claves del servidor"));
  call("update", { name: "beta", description: "Descripción nueva y suficientemente larga", confirm: true });
  const d2 = fs.readFileSync(path.join(NOTES, "beta.md"), "utf8");
  assert.ok(d2.includes("description: Descripción nueva y suficientemente larga") && d2.includes("Nuevo cuerpo."));
  assert.ok(call("update", { name: "beta", confirm: true }).err, "sin description ni body es error");
  assert.ok(call("update", { name: "no-existe", body: "x", confirm: true }).err);
});
test("mcp: CEREBRO_READONLY bloquea update, forget y remember", () => {
  seed();
  process.env.CEREBRO_READONLY = "1";
  try {
    assert.ok(call("forget", { name: "alfa", confirm: true }).err);
    assert.ok(call("update", { name: "alfa", body: "x", confirm: true }).err);
    assert.ok(call("remember", { name: "nueva", description: "algo", body: "x" }).err);
    assert.ok(exists("alfa.md") && !exists(".papelera") && !exists("nueva.md"));
    assert.ok(!call("lint").err, "las de lectura siguen funcionando");
  } finally { delete process.env.CEREBRO_READONLY; }
});
test("mcp: bridge, recent, lint y consolidate responden", () => {
  seed();
  const b = call("bridge", { a: "alfa", b: "beta" });
  assert.ok(!b.err && b.text.includes("alfa → beta"), b.text);
  const t = Date.now() / 1000;
  fs.utimesSync(path.join(NOTES, "alfa.md"), t - 3600, t - 3600);
  fs.utimesSync(path.join(NOTES, "beta.md"), t, t);
  const rc = call("recent", { n: 1 }).text;
  assert.ok(rc.includes("beta") && !rc.includes("alfa"), rc);
  const l = call("lint").text;
  assert.ok(l.includes("alfa → [[fantasma]]"), l);
  assert.ok(!call("consolidate").err);
  assert.ok(call("bridge", { a: "alfa", b: "../x" }).err);
});

test("minTop: una palabra de conversación sola no enciende nada (Worker)", async () => {
  const { WEB_OPTS } = await import("./core.mjs");
  const g2 = buildGraph([
    { id: "say-tell", description: "say o tell", body: "say tell speak talk decir hablar", sem: ["say", "tell"] },
    { id: "pron", description: "pronunciación de th", body: "think this pronunciation", sem: ["pronunciar"] }
  ]);
  assert.deepEqual(activate(g2, "quiero hablar de mi perro", WEB_OPTS), []);
  assert.deepEqual(activate(g2, "tell me a joke", WEB_OPTS), []);
  assert.equal(activate(g2, "diferencia entre say y tell", WEB_OPTS)[0].id, "say-tell");
  assert.equal(activate(g2, "cómo se pronuncia think", WEB_OPTS)[0].id, "pron");
});

test("mcp: «memory» nunca toca el índice MEMORY.md", () => {
  seed();
  const idx = fs.readFileSync(path.join(NOTES, "MEMORY.md"), "utf8");
  assert.ok(call("update", { name: "memory", body: "hack", confirm: true }).err);
  assert.ok(call("forget", { name: "memory", confirm: true }).err);
  assert.equal(fs.readFileSync(path.join(NOTES, "MEMORY.md"), "utf8"), idx);
});
test("mcp: un name repetido con una privada no muestra ninguna de las dos", () => {
  seed();
  fs.writeFileSync(path.join(NOTES, "z-gemela.md"), note("beta", "gemela privada", SECRET + " gato negro", "private: true\n"));
  const r = call("recall", { query: "cómo se califican los exámenes en el worker gato negro" });
  assert.ok(!r.text.includes(SECRET), r.text);
  fs.rmSync(path.join(NOTES, "z-gemela.md"));
});

test("palabras gramaticales: cuentan si la pregunta habla del idioma, no en una frase normal", async () => {
  const { WEB_OPTS } = await import("./core.mjs");
  const g3 = buildGraph([
    { id: "modales", title: "modales", description: "can, could, must, should", body: "modal verbs", sem: ["must", "have to", "can"] },
    { id: "cuant", title: "cuantificadores", description: "much y many", body: "countable", sem: ["much", "many"] }
  ]);
  assert.equal(activate(g3, "cuándo se usa much y cuándo many", WEB_OPTS)[0].id, "cuant");
  assert.equal(activate(g3, "diferencia entre must y have to", WEB_OPTS)[0].id, "modales");
  assert.deepEqual(activate(g3, "can we talk about my weekend", WEB_OPTS), []);
});
