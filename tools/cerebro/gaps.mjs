#!/usr/bin/env node
/* Reporte de huecos del cerebro público: qué palabras salen en el chat (modo
 * tutor) cuando NINGUNA nota de tools/cerebro/web/ respondió. Solo hay
 * semana → { término: conteo }, y el Worker solo entrega términos con >= 3.
 *
 *   BRAIN_REPORT_TOKEN=… node tools/cerebro/gaps.mjs
 *   CEREBRO_WORKER_URL=https://… para otro Worker (por defecto el de producción)
 *
 * El token se lee del entorno y nunca se escribe en archivos. Para cada término
 * dice si ya lo cubre una nota (compilada en el momento desde web/*.md: refleja
 * notas nuevas aunque el Worker aún no se haya desplegado) o si es un hueco. */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph, activate, WEB_OPTS } from "./core.mjs";
import { loadWebDocs } from "./build_web.mjs";

const DEFAULT_URL = "https://patient-feather-4364.josuemtz20.workers.dev";

/* Nota que cubre un término: primero coincidencia exacta del término (ya viene
 * con raíz) en una nota; si no, lo que encienda activate con las opciones del Worker. */
export function coverOf(graph, term) {
  let best = null, bw = 0;
  for (const n of graph.nodes) if (!n.priv && n.w[term] > bw) { best = n.id; bw = n.w[term]; }
  if (best) return best;
  const hits = activate(graph, term, WEB_OPTS);
  return hits.length ? hits[0].id : null;
}

export function formatReport(report, graph) {
  const lines = [];
  if (!report || !Array.isArray(report.weeks) || !report.weeks.length) return "Sin datos todavía.";
  for (const w of report.weeks) {
    lines.push("", "Semana " + w.week + (w.terms.length ? "" : "  (ningún término con " + report.min + "+ menciones)"));
    for (const [t, n] of w.terms) {
      const c = coverOf(graph, t);
      lines.push("  " + String(n).padStart(5) + "  " + t.padEnd(22) + (c ? "cubierto por " + c : "HUECO"));
    }
  }
  return lines.join("\n").trimStart();
}

async function main() {
  const token = process.env.BRAIN_REPORT_TOKEN;
  if (!token) { console.error("Falta BRAIN_REPORT_TOKEN en el entorno."); process.exit(2); }
  const base = (process.env.CEREBRO_WORKER_URL || DEFAULT_URL).replace(/\/+$/, "");
  const res = await fetch(base + "/brain/gaps", { headers: { Authorization: "Bearer " + token } });
  if (res.status === 405) { console.error("405: token incorrecto, reporte apagado (falta BRAIN_REPORT_TOKEN en el Worker) o sin desplegar."); process.exit(1); }
  if (!res.ok) { console.error("Error " + res.status + " al pedir " + base + "/brain/gaps"); process.exit(1); }
  const report = await res.json();
  const graph = buildGraph(loadWebDocs());
  console.log(formatReport(report, graph));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e && e.message); process.exit(1); });
}
