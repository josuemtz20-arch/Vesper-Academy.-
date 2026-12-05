#!/usr/bin/env node
/* Cerebro de Vesper — servidor MCP local (stdio, sin dependencias).
 *
 * Expone la memoria de Josue + CLAUDE.md + README.md como herramientas para
 * cualquier IA compatible con MCP (Claude, Cursor, etc.).
 *
 *   recall(query, k?)        notas relevantes, con el porqué (propagación)
 *   related(name)            vecinos de una nota
 *   remember(name, ...)      guarda una nota nueva (no sobrescribe)
 *   brain_stats()            tamaño y conexiones aprendidas
 *
 * Variables de entorno (todas opcionales):
 *   CEREBRO_DIR       carpeta de notas (default: la memoria de Claude de este repo)
 *   CEREBRO_STATE     archivo del estado aprendido (default: ~/.vesper-cerebro/state.json)
 *   CEREBRO_READONLY  "1" = sin remember()
 * Notas con `private: true` en el frontmatter nunca salen en recall/related.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph, activate, reinforce } from "./core.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const DIR = process.env.CEREBRO_DIR ||
  path.join(os.homedir(), ".claude", "projects", "C--Users-josue-Vesper-book", "memory");
const STATE = process.env.CEREBRO_STATE || path.join(os.homedir(), ".vesper-cerebro", "state.json");
const READONLY = process.env.CEREBRO_READONLY === "1";
const MAX_BODY = 8000;

/* ---------- lectura de notas ---------- */
function parseNote(file, text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const fm = m ? m[1] : "", body = m ? m[2] : text;
  const get = (k) => {
    const r = fm.match(new RegExp("^\\s*" + k + ":\\s*(.*)$", "m"));
    return r ? r[1].trim().replace(/^["']|["']$/g, "") : "";
  };
  const id = get("name") || path.basename(file, ".md");
  const links = [...body.matchAll(/\[\[([^\]]+)\]\]/g)].map((x) => x[1].trim());
  const sem = (body.match(/^sem:\s*(.+)$/m) || [, ""])[1].split(/[,;]/).map((s) => s.trim()).filter(Boolean);
  return { id, title: id, description: get("description"), body, links, sem,
    priv: /^\s*private:\s*true\s*$/m.test(fm), type: get("type"), file };
}

function loadDocs() {
  const docs = [];
  if (fs.existsSync(DIR)) {
    for (const f of fs.readdirSync(DIR)) {
      if (!f.endsWith(".md") || f === "MEMORY.md") continue;
      try { docs.push(parseNote(path.join(DIR, f), fs.readFileSync(path.join(DIR, f), "utf8"))); } catch (_) {}
    }
  }
  for (const f of ["CLAUDE.md", "README.md"]) {
    const p = path.join(REPO, f);
    if (fs.existsSync(p)) {
      const d = parseNote(p, fs.readFileSync(p, "utf8"));
      d.id = "repo:" + f; d.title = d.id; d.description = "Documento del repositorio " + f;
      docs.push(d);
    }
  }
  return docs;
}

let cache = null;
function brain() {
  let sig = "";
  try { sig = fs.statSync(DIR).mtimeMs + ":" + fs.readdirSync(DIR).length; } catch (_) {}
  if (!cache || cache.sig !== sig) {
    const docs = loadDocs();
    cache = { sig, docs, byId: new Map(docs.map((d) => [d.id, d])), graph: buildGraph(docs) };
  }
  return cache;
}

function loadState() { try { return JSON.parse(fs.readFileSync(STATE, "utf8")); } catch (_) { return { learned: {} }; } }
function saveState(s) { fs.mkdirSync(path.dirname(STATE), { recursive: true }); fs.writeFileSync(STATE, JSON.stringify(s)); }

/* ---------- herramientas ---------- */
const clip = (s, n) => (s.length > n ? s.slice(0, n) + "…" : s);
const textOut = (t) => ({ content: [{ type: "text", text: t }] });

function recall({ query, k }) {
  if (!query || typeof query !== "string") throw new Error("Falta 'query'.");
  const b = brain(), st = loadState();
  const hits = activate(b.graph, query, { k: Math.min(10, Math.max(1, +k || 5)), learned: st.learned });
  if (!hits.length) return textOut("Sin coincidencias en el cerebro para: " + query);
  // Hebb: lo que respondió junto se acerca
  st.learned = reinforce(st.learned, hits.map((h) => h.id));
  saveState(st);
  return textOut(hits.map((h, i) => {
    const d = b.byId.get(h.id);
    const why = h.direct ? "coincide directo" : "conectada vía " + h.via;
    return (i + 1) + ". " + h.id + " (" + h.score + ", " + why + ")\n   " + (d.description || "") +
      "\n   " + clip(d.body.replace(/\s+/g, " ").trim(), 700);
  }).join("\n\n"));
}

function related({ name }) {
  const b = brain();
  const d = b.byId.get(name);
  if (!d || d.priv) throw new Error("No existe la nota: " + name);
  const st = loadState();
  const out = [];
  for (const k in b.graph.edges) {
    const [x, y] = k.split("|");
    if (x === name) out.push([y, b.graph.edges[k], "base"]);
    else if (y === name) out.push([x, b.graph.edges[k], "base"]);
  }
  for (const k in st.learned) {
    const [x, y] = k.split("|");
    if (x === name) out.push([y, st.learned[k], "aprendida"]);
    else if (y === name) out.push([x, st.learned[k], "aprendida"]);
  }
  const vis = out.filter(([id]) => b.byId.has(id) && !b.byId.get(id).priv).sort((a, c) => c[1] - a[1]).slice(0, 12);
  return textOut(vis.length ? vis.map(([id, w, t]) => id + "  (" + w + ", " + t + ")").join("\n") : "Sin conexiones.");
}

function remember({ name, description, type, body }) {
  if (READONLY) throw new Error("El cerebro está en solo lectura (CEREBRO_READONLY=1).");
  const slug = String(name || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  if (!slug) throw new Error("Falta 'name'.");
  if (!description || !body) throw new Error("Faltan 'description' y 'body'.");
  if (String(body).length > MAX_BODY) throw new Error("'body' pasa de " + MAX_BODY + " caracteres.");
  const t = ["user", "feedback", "project", "reference"].includes(type) ? type : "project";
  const file = path.join(DIR, slug + ".md");
  if (fs.existsSync(file)) throw new Error("Ya existe '" + slug + "'. Elige otro nombre; este cerebro no sobrescribe.");
  fs.mkdirSync(DIR, { recursive: true });
  const one = String(description).replace(/\s+/g, " ").replace(/"/g, "'").slice(0, 200);
  fs.writeFileSync(file, "---\nname: " + slug + "\ndescription: " + one + "\nmetadata:\n  type: " + t + "\n---\n\n" + body + "\n", { flag: "wx" });
  const idx = path.join(DIR, "MEMORY.md");
  if (fs.existsSync(idx)) fs.appendFileSync(idx, "- [" + slug + "](" + slug + ".md) — " + one.slice(0, 90) + "\n");
  cache = null;
  return textOut("Guardado: " + slug);
}

function brain_stats() {
  const b = brain(), st = loadState();
  const priv = b.graph.nodes.filter((n) => n.priv).length;
  return textOut("Notas: " + b.docs.length + " (" + priv + " privadas)\nConexiones base: " +
    Object.keys(b.graph.edges).length + "\nConexiones aprendidas: " + Object.keys(st.learned).length +
    "\nCarpeta: " + DIR + (READONLY ? "\nModo: solo lectura" : ""));
}

const TOOLS = [
  { name: "recall", fn: recall, description: "Busca en el cerebro de Vesper Academy (memoria del dueño, reglas del proyecto, README). Devuelve las notas más relevantes y por qué salieron.",
    inputSchema: { type: "object", properties: { query: { type: "string" }, k: { type: "number", description: "1-10, default 5" } }, required: ["query"] } },
  { name: "related", fn: related, description: "Notas conectadas a una nota (enlaces, términos compartidos y conexiones aprendidas).",
    inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] } },
  { name: "remember", fn: remember, description: "Guarda una nota nueva en el cerebro (no sobrescribe). Solo para hechos duraderos que no estén ya en el código o el historial.",
    inputSchema: { type: "object", properties: { name: { type: "string" }, description: { type: "string" },
      type: { type: "string", enum: ["user", "feedback", "project", "reference"] }, body: { type: "string" } }, required: ["name", "description", "body"] } },
  { name: "brain_stats", fn: brain_stats, description: "Tamaño del cerebro y conexiones aprendidas.", inputSchema: { type: "object", properties: {} } }
];

/* ---------- JSON-RPC por stdio (un mensaje por línea) ---------- */
const send = (o) => process.stdout.write(JSON.stringify(o) + "\n");

function handle(msg) {
  const { id, method, params } = msg;
  const reply = (result) => id !== undefined && send({ jsonrpc: "2.0", id, result });
  const fail = (code, message) => id !== undefined && send({ jsonrpc: "2.0", id, error: { code, message } });
  if (method === "initialize") {
    return reply({ protocolVersion: (params && params.protocolVersion) || "2024-11-05",
      capabilities: { tools: {} }, serverInfo: { name: "vesper-cerebro", version: "1.0.0" } });
  }
  if (method === "ping") return reply({});
  if (method === "tools/list") return reply({ tools: TOOLS.map(({ fn, ...t }) => t) });
  if (method === "tools/call") {
    const tool = TOOLS.find((t) => t.name === (params && params.name));
    if (!tool) return fail(-32602, "Herramienta desconocida.");
    try { return reply(tool.fn((params && params.arguments) || {})); }
    catch (e) { return reply({ isError: true, content: [{ type: "text", text: String(e.message || e) }] }); }
  }
  if (id !== undefined) fail(-32601, "Método no soportado: " + method);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let buf = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (c) => {
    buf += c;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      try { handle(JSON.parse(line)); } catch (e) { send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON inválido" } }); }
    }
  });
}
export { handle };
