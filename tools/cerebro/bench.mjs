#!/usr/bin/env node
/* Banco de pruebas de recuperación del Cerebro (Hit@1/3/5 y MRR).
 *
 *   node tools/cerebro/bench.mjs --web   consultas de tools/cerebro/bench_web.json
 *                                        contra las notas públicas (tools/cerebro/web/)
 *   node tools/cerebro/bench.mjs         consultas de ~/.vesper-cerebro/bench.json
 *                                        contra la memoria privada (CEREBRO_DIR)
 *   --json                               imprime el resultado como JSON
 *   --bench <archivo>                    usa otro archivo de consultas
 *
 * Formato: { "queries": [ { "q": "texto", "expect": "id" | ["id", "otro-id"] | null } ] }
 * expect null = fuera de tema: con WEB_OPTS (las del Worker) no debe salir ninguna nota.
 * Cuenta como acierto cualquiera de los ids esperados. Si ninguno existe todavía,
 * la consulta se reporta como «omitida» (no como fallo).
 * El archivo privado vive FUERA del repo porque nombra notas privadas. No aprende:
 * no lee ni escribe el estado hebbiano. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph, activate, WEB_OPTS } from "./core.mjs";
import { loadWebDocs } from "./build_web.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const WEB = args.includes("--web");
const AS_JSON = args.includes("--json");
const bi = args.indexOf("--bench");
const BENCH = bi >= 0 ? path.resolve(args[bi + 1]) :
  WEB ? path.join(HERE, "bench_web.json") : path.join(os.homedir(), ".vesper-cerebro", "bench.json");

/* Ejemplo inicial para la memoria privada (solo nombres de notas, sin contenido). */
const EJEMPLO_PRIVADO = { queries: [
  { q: "¿dónde viven los exámenes?", expect: "vesper-exam-system-location" },
  { q: "un archivo nuevo no aparece en git status", expect: "vesper-gitignore-is-a-whitelist" },
  { q: "cuánto cuesta un video en higgsfield", expect: "vesper-higgsfield-video-prices" },
  { q: "¿de qué color es el gato Vesper?", expect: "vesper-es-el-gato-negro" },
  { q: "voz gratis en inglés para el audio", expect: "voz-kokoro-af-heart" },
  { q: "preflight falla en el worktree por las claves de examen", expect: "worktree-sin-exam-keys" },
  { q: "cuántas lecturas de firestore puedo hacer al día", expect: "vesper-firestore-daily-write-quota" },
  { q: "calendario escolar del 2027", expect: "vesper-school-calendar-2027" },
  { q: "¿dónde copio el video terminado?", expect: "videos-carpeta-escritorio" },
  { q: "cómo publicar las reglas de firestore", expect: ["vesper-rules-publish-via-console", "vesper-security-and-rules"] },
  { q: "the teacher can't see what students write in the book", expect: "vesper-book-write-on-page" },
  { q: "boleta del alumno por mes", expect: ["vesper-boleta-por-mes-matricula", "vesper-boleta-hoja-del-mes"] },
  { q: "student and teacher hub design", expect: "vesper-student-teacher-hubs" },
  { q: "qué archivos no se publican en el sitio", expect: "vesper-pages-filtered-deploy" }
] };

function loadBench() {
  if (!fs.existsSync(BENCH)) {
    if (WEB || bi >= 0) throw new Error("No existe " + BENCH);
    fs.mkdirSync(path.dirname(BENCH), { recursive: true });
    fs.writeFileSync(BENCH, JSON.stringify(EJEMPLO_PRIVADO, null, 2) + "\n");
    console.error("Creé un ejemplo en " + BENCH + " (edítalo con tus consultas reales).");
  }
  return JSON.parse(fs.readFileSync(BENCH, "utf8")).queries || [];
}

async function loadDocs() {
  if (WEB) return loadWebDocs();
  const { loadDocs: privados } = await import("./mcp.mjs");
  return privados();
}

export function score(graph, queries, opts = {}) {
  const ids = new Set(graph.nodes.filter((n) => !n.priv).map((n) => n.id));
  const out = { n: 0, hit1: 0, hit3: 0, hit5: 0, mrr: 0, fallos: [], omitidas: [] };
  out.neg = 0; out.negOk = 0; out.web1 = 0; out.negFallos = [];
  for (const item of queries) {
    // expect: null = consulta fuera de tema: con las opciones del Worker no debe salir nada
    if (item.expect === null) {
      out.neg++;
      const got = activate(graph, item.q, WEB_OPTS).map((h) => h.id);
      if (!got.length) out.negOk++; else out.negFallos.push({ q: item.q, salio: got });
      continue;
    }
    const want = [].concat(item.expect).filter((id) => ids.has(id));
    if (!want.length) { out.omitidas.push(item.q); continue; }
    const got = activate(graph, item.q, { k: 10, min: 0.0001, ...opts }).map((h) => h.id);
    const web = activate(graph, item.q, WEB_OPTS).map((h) => h.id);
    if (web.length && want.includes(web[0])) out.web1++;
    const rank = got.findIndex((id) => want.includes(id)) + 1; // 0 = no salió
    out.n++;
    if (rank === 1) out.hit1++;
    if (rank && rank <= 3) out.hit3++;
    if (rank && rank <= 5) out.hit5++;
    out.mrr += rank ? 1 / rank : 0;
    if (rank !== 1) out.fallos.push({ q: item.q, esperado: want, rango: rank || null, salio: got.slice(0, 3) });
  }
  const pct = (x) => (out.n ? +(x / out.n).toFixed(3) : 0);
  return { ...out, web1: pct(out.web1), hit1: pct(out.hit1), hit3: pct(out.hit3), hit5: pct(out.hit5), mrr: pct(out.mrr) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const queries = loadBench();
  const graph = buildGraph(await loadDocs());
  const r = score(graph, queries);
  if (AS_JSON) { console.log(JSON.stringify(r, null, 2)); process.exit(0); }
  console.log((WEB ? "web" : "privado") + " · " + r.n + " consultas (" + r.omitidas.length + " omitidas) · " + graph.nodes.length + " notas");
  console.log("Hit@1 " + r.hit1 + "  Hit@3 " + r.hit3 + "  Hit@5 " + r.hit5 + "  MRR " + r.mrr);
  console.log("Como el Worker (" + JSON.stringify(WEB_OPTS) + "): nota correcta primero " + r.web1 +
    (r.neg ? "  ·  fuera de tema sin nota " + r.negOk + "/" + r.neg : ""));
  for (const f of r.negFallos) console.log("  fuera de tema con nota  «" + f.q + "» (salió: " + f.salio.join(", ") + ")");
  for (const f of r.fallos) {
    console.log("  " + (f.rango ? "#" + f.rango : "fuera") + "  «" + f.q + "» → " + f.esperado.join("|") + "  (salió: " + f.salio.join(", ") + ")");
  }
  for (const q of r.omitidas) console.log("  omitida  «" + q + "»");
}
