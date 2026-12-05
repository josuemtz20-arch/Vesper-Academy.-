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
 *   bridge(a, b)             camino más fuerte entre dos notas
 *   recent(n?)               notas modificadas hace menos (por fecha del archivo)
 *   lint()                   huérfanas, enlaces rotos, posibles duplicados, descripciones débiles
 *   consolidate(min?)        PROPONE pares a fusionar (no cambia nada)
 *   update(name, description?, body?, confirm)  reescribe una nota; sin confirm:true, vista previa
 *   forget(name, confirm)    mueve la nota a DIR/.papelera/ (no borra); sin confirm:true, vista previa
 *
 * Variables de entorno (todas opcionales):
 *   CEREBRO_DIR       carpeta de notas (default: la memoria de Claude de este repo)
 *   CEREBRO_STATE     archivo del estado aprendido (default: ~/.vesper-cerebro/state.json)
 *   CEREBRO_READONLY  "1" = sin remember(), update() ni forget()
 * Notas con `private: true` en el frontmatter nunca salen en recall/related/bridge/
 * recent/lint/consolidate, y update/forget no las tocan (ni los documentos repo:*).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph, activate, reinforce, bridge as coreBridge, lint as coreLint, consolidate as coreConsolidate } from "./core.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const DIR = process.env.CEREBRO_DIR ||
  path.join(os.homedir(), ".claude", "projects", "C--Users-josue-Vesper-book", "memory");
const STATE = process.env.CEREBRO_STATE || path.join(os.homedir(), ".vesper-cerebro", "state.json");
const readonly = () => process.env.CEREBRO_READONLY === "1"; // se lee en cada llamada
const TRASH = ".papelera";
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
  // Ids repetidos (mismo name: en dos archivos): si alguno es privado, ninguno sale.
  const privId = new Set(docs.filter((d) => d.priv).map((d) => d.id));
  for (const d of docs) if (privId.has(d.id)) d.priv = true;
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
    if (!d || d.priv) return null;
    const why = h.direct ? "coincide directo" : "conectada vía " + h.via;
    return (i + 1) + ". " + h.id + " (" + h.score + ", " + why + ")\n   " + (d.description || "") +
      "\n   " + clip(d.body.replace(/\s+/g, " ").trim(), 700);
  }).filter(Boolean).join("\n\n") || "Sin coincidencias en el cerebro para: " + query);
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
  assertWritable();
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
    "\nCarpeta: " + DIR + (readonly() ? "\nModo: solo lectura" : ""));
}

/* ---------- herramientas de mantenimiento ---------- */
function assertWritable() {
  if (readonly()) throw new Error("El cerebro está en solo lectura (CEREBRO_READONLY=1).");
}

/* Nombre de una nota existente, editable: solo slug [a-z0-9-], el archivo debe
 * quedar dentro de DIR, existir, y no ser privado. Los repo:* no pasan el slug. */
function editableNote(name) {
  const slug = String(name || "");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) {
    throw new Error("Nombre inválido: usa solo minúsculas, números y guiones (ej. mi-nota).");
  }
  const root = path.resolve(DIR);
  const file = path.resolve(root, slug + ".md");
  const rel = path.relative(root, file);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel) || rel.includes(path.sep)) throw new Error("Nombre inválido.");
  // Windows no distingue mayúsculas: «memory» abriría MEMORY.md (el índice). Se exige
  // el nombre exacto en la carpeta y nunca el índice.
  if (slug === "memory" || !fs.readdirSync(root).includes(slug + ".md")) throw new Error("No existe la nota: " + slug);
  const text = fs.readFileSync(file, "utf8");
  const note = parseNote(file, text);
  if (note.priv) throw new Error("No existe la nota: " + slug); // igual que si no existiera: no se confirma nada de las privadas
  return { slug, file, text, note };
}

function bridge({ a, b }) {
  const br = brain();
  for (const n of [a, b]) {
    const d = br.byId.get(n);
    if (!d || d.priv) throw new Error("No existe la nota: " + n);
  }
  const r = coreBridge(br.graph, a, b, loadState().learned);
  if (!r) return textOut("No hay camino entre " + a + " y " + b + ".");
  return textOut("Fuerza del camino: " + r.strength + " (" + r.steps.length + " saltos)\n" +
    (r.steps.length ? r.steps.map((s) => s.from + " → " + s.to + "  (" + s.w + ")").join("\n") : a));
}

function recent({ n }) {
  const lim = Math.min(50, Math.max(1, +n || 10));
  const rows = [];
  for (const d of brain().docs) {
    if (d.priv || d.id.startsWith("repo:")) continue;
    try { rows.push([fs.statSync(d.file).mtimeMs, d]); } catch (_) {}
  }
  rows.sort((x, y) => y[0] - x[0]);
  if (!rows.length) return textOut("No hay notas.");
  return textOut(rows.slice(0, lim).map(([t, d]) =>
    new Date(t).toISOString().slice(0, 16).replace("T", " ") + "  " + d.id + (d.description ? "\n   " + d.description : "")).join("\n"));
}

function lint() {
  const b = brain();
  const r = coreLint(b.docs, b.graph); // por defecto ignora las privadas
  const out = [];
  out.push("Huérfanas (sin conexiones): " + (r.huerfanas.length ? r.huerfanas.join(", ") : "ninguna"));
  out.push("Enlaces rotos: " + (r.rotos.length ? r.rotos.map((x) => x.id + " → [[" + x.link + "]]").join("; ") : "ninguno"));
  out.push("Posibles duplicados: " + (r.duplicados.length ? r.duplicados.map((x) => x.a + " ≈ " + x.b + " (" + x.cos + ", " + x.motivo + ")").join("; ") : "ninguno"));
  out.push("Descripciones débiles (<25 caracteres): " + (r.debiles.length ? r.debiles.map((x) => x.id + (x.description ? " «" + x.description + "»" : " (vacía)")).join("; ") : "ninguna"));
  return textOut(out.join("\n"));
}

function consolidate({ min }) {
  const r = coreConsolidate(brain().graph, min ? { min: +min } : {});
  if (!r.length) return textOut("No veo notas que convenga fusionar.");
  return textOut("Propuestas (no se cambió nada):\n" + r.map((x) =>
    "- " + x.a + " + " + x.b + "  (" + x.cos + ", " + x.motivo + "; conservar " + x.keep + ")  comparten: " + x.shared.join(", ")).join("\n"));
}

function update({ name, description, body, confirm }) {
  assertWritable();
  const { slug, file, text, note } = editableNote(name);
  if (description == null && body == null) throw new Error("Pasa 'description', 'body' o ambos.");
  if (body != null && String(body).length > MAX_BODY) throw new Error("'body' pasa de " + MAX_BODY + " caracteres.");
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const m = text.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  let fm = m ? m[1] : "name: " + slug, oldBody = m ? m[2] : text.replace(/\r\n/g, "\n");
  const newDesc = description == null ? null : String(description).replace(/\s+/g, " ").replace(/"/g, "'").slice(0, 200);
  if (newDesc != null) {
    if (/^description:.*$/m.test(fm)) fm = fm.replace(/^description:.*$/m, () => "description: " + newDesc);
    else fm = fm.replace(/^(name:.*)$/m, (l) => l + "\ndescription: " + newDesc);
    if (!/^description:/m.test(fm)) fm += "\ndescription: " + newDesc;
  }
  const newBody = body == null ? oldBody : "\n" + String(body).replace(/\r\n/g, "\n").trim() + "\n";
  const out = ("---\n" + fm + "\n---\n" + newBody).replace(/\n/g, eol);
  const lines = [];
  if (newDesc != null) lines.push("descripción: «" + (note.description || "") + "» → «" + newDesc + "»");
  if (body != null) lines.push("cuerpo: " + oldBody.trim().length + " → " + String(body).trim().length + " caracteres\n" + clip(String(body).trim(), 400));
  if (confirm !== true) return textOut("Vista previa (no se cambió nada; repite con confirm:true para aplicar) de " + slug + ":\n" + lines.join("\n"));
  fs.writeFileSync(file, out);
  cache = null;
  return textOut("Actualizada: " + slug + "\n" + lines.join("\n"));
}

function forget({ name, confirm }) {
  assertWritable();
  const { slug, file } = editableNote(name);
  const idx = path.join(DIR, "MEMORY.md");
  const idxText = fs.existsSync(idx) ? fs.readFileSync(idx, "utf8") : "";
  const mine = (l) => l.includes("(" + slug + ".md)");
  const idxLines = idxText.split(/\r?\n/).filter(mine);
  const trashDir = path.join(DIR, TRASH);
  let dest = path.join(trashDir, slug + ".md");
  if (fs.existsSync(dest)) dest = path.join(trashDir, slug + "-" + new Date().toISOString().replace(/[:.]/g, "-") + ".md");
  const plan = "moverla a " + path.relative(DIR, dest).split(path.sep).join("/") +
    (idxLines.length ? " y quitar " + idxLines.length + " línea(s) de MEMORY.md" : " (no aparece en MEMORY.md)");
  if (confirm !== true) return textOut("Vista previa (no se cambió nada; repite con confirm:true para aplicar): olvidar " + slug + " = " + plan + ".");
  fs.mkdirSync(trashDir, { recursive: true });
  fs.renameSync(file, dest);
  if (idxLines.length) {
    const eol = idxText.includes("\r\n") ? "\r\n" : "\n";
    fs.writeFileSync(idx, idxText.split(/\r?\n/).filter((l) => !mine(l)).join(eol));
  }
  cache = null;
  return textOut("Olvidada: " + slug + " (" + plan + "). Para recuperarla, regrésala de " + TRASH + "/ a la carpeta.");
}

const TOOLS = [
  { name: "recall", fn: recall, description: "Busca en el cerebro de Vesper Academy (memoria del dueño, reglas del proyecto, README). Devuelve las notas más relevantes y por qué salieron.",
    inputSchema: { type: "object", properties: { query: { type: "string" }, k: { type: "number", description: "1-10, default 5" } }, required: ["query"] } },
  { name: "related", fn: related, description: "Notas conectadas a una nota (enlaces, términos compartidos y conexiones aprendidas).",
    inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] } },
  { name: "remember", fn: remember, description: "Guarda una nota nueva en el cerebro (no sobrescribe). Solo para hechos duraderos que no estén ya en el código o el historial.",
    inputSchema: { type: "object", properties: { name: { type: "string" }, description: { type: "string" },
      type: { type: "string", enum: ["user", "feedback", "project", "reference"] }, body: { type: "string" } }, required: ["name", "description", "body"] } },
  { name: "brain_stats", fn: brain_stats, description: "Tamaño del cerebro y conexiones aprendidas.", inputSchema: { type: "object", properties: {} } },
  { name: "bridge", fn: bridge, description: "Camino más fuerte entre dos notas: qué notas las conectan y con qué peso.",
    inputSchema: { type: "object", properties: { a: { type: "string" }, b: { type: "string" } }, required: ["a", "b"] } },
  { name: "recent", fn: recent, description: "Las notas modificadas más recientemente (por fecha del archivo).",
    inputSchema: { type: "object", properties: { n: { type: "number", description: "1-50, default 10" } } } },
  { name: "lint", fn: lint, description: "Revisión de salud: notas huérfanas, enlaces [[x]] rotos, posibles duplicados y descripciones débiles.",
    inputSchema: { type: "object", properties: {} } },
  { name: "consolidate", fn: consolidate, description: "Propone pares de notas que quizá convenga fusionar. No cambia nada.",
    inputSchema: { type: "object", properties: { min: { type: "number", description: "coseno mínimo, default 0.4" } } } },
  { name: "update", fn: update, description: "Reescribe la descripción y/o el cuerpo de una nota existente, conservando el resto del frontmatter. Sin confirm:true solo devuelve una vista previa.",
    inputSchema: { type: "object", properties: { name: { type: "string" }, description: { type: "string" }, body: { type: "string" },
      confirm: { type: "boolean" } }, required: ["name"] } },
  { name: "forget", fn: forget, description: "Saca una nota del cerebro: la mueve a la carpeta .papelera/ (no la borra) y quita su línea de MEMORY.md. Sin confirm:true solo devuelve una vista previa.",
    inputSchema: { type: "object", properties: { name: { type: "string" }, confirm: { type: "boolean" } }, required: ["name"] } }
];

/* ---------- JSON-RPC por stdio (un mensaje por línea) ---------- */
const send = (o) => process.stdout.write(JSON.stringify(o) + "\n");

/* out: a dónde va la respuesta (stdout por defecto; las pruebas pasan una función). */
function handle(msg, out = send) {
  const { id, method, params } = msg;
  const reply = (result) => id !== undefined && out({ jsonrpc: "2.0", id, result });
  const fail = (code, message) => id !== undefined && out({ jsonrpc: "2.0", id, error: { code, message } });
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
export { handle, loadDocs };
