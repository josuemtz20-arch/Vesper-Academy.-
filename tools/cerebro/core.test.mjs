import test from "node:test";
import assert from "node:assert/strict";
import { buildGraph, activate, reinforce } from "./core.mjs";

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
