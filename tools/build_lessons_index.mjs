#!/usr/bin/env node
// Escribe vesper_lessons_index.js: el índice ligero que leccion.html usa para
// pintar el hub (mapa, mundos, buscador, contadores) SIN bajar los bancos de
// lecciones completos (~1 MB, ~235 KB gzip). Los bancos llegan después, en
// reposo, o antes de abrir cualquier lección (leccion_app.js, need("content")).
//
// Cada lección del índice trae todos sus campos MENOS `explanation` y el
// contenido de `exercises`: de los ejercicios guarda solo el tipo (`t`), que
// es lo que VESPER_PATH.skillOf usa para clasificar y lo que da el conteo.
//
// Uso:  node tools/build_lessons_index.mjs           (reescribe el índice)
//       node tools/build_lessons_index.mjs --check   (sale 1 si está viejo)
// tools/check_lessons.mjs corre el --check: Pages no publica con índice viejo.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import vm from "node:vm";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const OUT = "vesper_lessons_index.js";

/* La lista de bancos vive en leccion.html (window.VESPER_PACKS). */
export function packList(root = ROOT) {
  const html = readFileSync(join(root, "leccion.html"), "utf8");
  const m = html.match(/window\.VESPER_PACKS\s*=\s*\[([\s\S]*?)\]/);
  if (!m) throw new Error("no encontré window.VESPER_PACKS en leccion.html");
  return [...m[1].matchAll(/"([^"]+\.js)"/g)].map(x => x[1]);
}

/* Carga los bancos y repite las fusiones de leccion_app.js (mismas líneas). */
export function loadLessons(root = ROOT) {
  const ctx = vm.createContext({ console });
  ctx.window = ctx; ctx.self = ctx;
  const packs = packList(root);
  const defined = {};   /* banco -> globales con .merge que define */
  for (const f of packs) {
    const before = new Set(Object.keys(ctx));
    vm.runInContext(readFileSync(join(root, f), "utf8"), ctx, { filename: f });
    defined[f] = Object.keys(ctx).filter(k => !before.has(k) && /^VESPER_/.test(k) && ctx[k] && typeof ctx[k].merge === "function");
  }
  const app = readFileSync(join(root, "leccion_app.js"), "utf8");
  const merges = app.split("\n").filter(l => /^\s*if \(window\.VESPER_[A-Z0-9_]+ && VESPER_[A-Z0-9_]+\.merge\)/.test(l));
  if (!merges.length) throw new Error("no encontré las llamadas .merge() en leccion_app.js");
  checkWiring(root, packs, defined, merges);
  vm.runInContext(merges.join("\n"), ctx, { filename: "leccion_app.js (merges)" });
  return { ctx, packs, merges, L: ctx.VESPER_LESSONS || {}, ORDER: ctx.VESPER_LESSONS_ORDER || [] };
}

/* Guarda: un banco nuevo no puede perderse en silencio. Falla si
   - un banco de VESPER_PACKS define un VESPER_X.merge que mergePacks() no llama,
   - mergePacks() llama un VESPER_X que ningún banco de VESPER_PACKS define,
   - leccion.html carga con <script> un archivo que define un banco (.merge)
     fuera de VESPER_PACKS (así no entraría al índice ni a need("content")). */
function checkWiring(root, packs, defined, merges) {
  const called = merges.map(l => l.match(/window\.(VESPER_[A-Z0-9_]+)/)[1]);
  const bad = [];
  for (const f of packs) for (const g of defined[f]) if (!called.includes(g)) bad.push(`${f} define ${g}.merge y mergePacks() (leccion_app.js) no lo llama`);
  const all = new Set(Object.values(defined).flat());
  for (const g of called) if (!all.has(g)) bad.push(`mergePacks() llama ${g} y ningún banco de window.VESPER_PACKS (leccion.html) lo define`);
  const html = readFileSync(join(root, "leccion.html"), "utf8");
  for (const m of html.matchAll(/<script[^>]+src="([^"?#]+\.js)/g)) {
    const f = m[1];
    if (packs.includes(f) || !existsSync(join(root, f))) continue;
    const src = readFileSync(join(root, f), "utf8");
    if (/window\.VESPER_[A-Z0-9_]+\s*=[\s\S]*\bmerge\s*:\s*merge\b/.test(src)) bad.push(`leccion.html carga ${f} con <script>, pero es un banco de lecciones: va en window.VESPER_PACKS`);
  }
  if (bad.length) throw new Error("bancos mal conectados:\n  - " + bad.join("\n  - "));
}

export function buildIndex(root = ROOT) {
  const { L, ORDER } = loadLessons(root);
  const order = ORDER.slice();   /* tal cual, como queda tras las fusiones */
  const lessons = {};
  for (const id of Object.keys(L)) {
    const l = L[id], o = {};
    for (const k of Object.keys(l)) if (k !== "explanation" && k !== "exercises") o[k] = l[k];
    o.t = (l.exercises || []).map(e => (e && e.type) || "");
    lessons[id] = o;
  }
  return "/* AUTO-GENERADO por tools/build_lessons_index.mjs: NO editar a mano.\n"
    + " * Índice ligero de las lecciones de leccion.html para pintar el hub sin los\n"
    + " * bancos completos. Si cambias un banco (vesper_*_pack.js, vesper_expansion*.js,\n"
    + " * vesper_lessons.js, vesper_activities.js) corre:\n"
    + " *     node tools/build_lessons_index.mjs\n"
    + " * (Pages no publica si está viejo: tools/check_lessons.mjs lo revisa.) */\n"
    + "window.VESPER_LESSONS_INDEX = " + JSON.stringify({ order, lessons }) + ";\n";
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let text;
  try { text = buildIndex(); }
  catch (e) { console.error(`✗ ${e.message}`); process.exit(1); }   /* mensaje limpio, sin la pila */
  const path = join(ROOT, OUT);
  if (process.argv.includes("--check")) {
    const cur = existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : "";
    if (cur !== text) { console.error(`✗ ${OUT} está viejo. Corre:  node tools/build_lessons_index.mjs`); process.exit(1); }
    console.log(`✓ ${OUT} al día`);
  } else {
    writeFileSync(path, text);
    console.log(`✓ ${OUT}: ${(text.length / 1024).toFixed(1)} KB`);
  }
}
