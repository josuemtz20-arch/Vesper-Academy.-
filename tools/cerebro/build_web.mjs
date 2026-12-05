#!/usr/bin/env node
/* Compila las notas PÚBLICAS de tools/cerebro/web/*.md en worker/cerebro_web.json
 * (grafo que el Worker consulta). Solo entra lo que está en esa carpeta: la
 * memoria privada de Josue nunca se compila aquí. Uso: node tools/cerebro/build_web.mjs
 * Importarlo no escribe nada: loadWebDocs() lo usa también bench.mjs. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph } from "./core.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, "web");
const OUT = path.join(HERE, "..", "..", "worker", "cerebro_web.json");

export function loadWebDocs(src = SRC) {
  const docs = [];
  for (const f of fs.readdirSync(src).filter((x) => x.endsWith(".md")).sort()) {
    const t = fs.readFileSync(path.join(src, f), "utf8").replace(/\r\n/g, "\n");
    const m = t.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) throw new Error(f + ": falta frontmatter");
    const get = (k) => (m[1].match(new RegExp("^" + k + ":\\s*(.*)$", "m")) || [, ""])[1].trim();
    const body = m[2].trim();
    const sem = (body.match(/^sem:\s*(.+)$/m) || [, ""])[1].split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    const text = body.replace(/^sem:.*$/m, "").trim();
    const id = get("name") || f.replace(/\.md$/, "");
    docs.push({ id, title: id, description: get("description"),
      body: text, sem, links: [...text.matchAll(/\[\[([^\]]+)\]\]/g)].map((x) => x[1]) });
  }
  return docs;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const docs = loadWebDocs();
  const graph = buildGraph(docs);
  // el texto que el Worker puede citar viaja en cada nodo (corto)
  for (const n of graph.nodes) n.text = docs.find((d) => d.id === n.id).body.slice(0, 900);
  fs.writeFileSync(OUT, JSON.stringify(graph) + "\n");
  console.log("cerebro_web.json:", graph.nodes.length, "notas,", Object.keys(graph.edges).length, "conexiones");
}
