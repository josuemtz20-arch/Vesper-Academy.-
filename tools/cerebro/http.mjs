#!/usr/bin/env node
/* Cerebro de Vesper — modo HTTP local OPCIONAL (solo 127.0.0.1, con token).
 *
 *   node tools/cerebro/http.mjs
 *
 * POST http://127.0.0.1:<CEREBRO_PORT>/mcp   (JSON-RPC, igual que el modo stdio)
 *   Authorization: Bearer <CEREBRO_TOKEN>
 *
 * CEREBRO_PORT  puerto (default 8765; 0 = uno libre)
 * CEREBRO_TOKEN token; si falta se genera uno al azar y se imprime una vez en stderr
 * CEREBRO_HOST  solo se acepta 127.0.0.1 (o "localhost"); cualquier otro se rechaza
 * Más CEREBRO_DIR / CEREBRO_STATE / CEREBRO_READONLY, igual que mcp.mjs.
 *
 * Reúsa `handle` de mcp.mjs sin modificarlo: captura lo que escribiría a stdout
 * (la llamada es síncrona, así que el reemplazo temporal es seguro).
 */
import http from "node:http";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { handle } from "./mcp.mjs";

const MAX_BODY = 64 * 1024;
const ORIGIN_OK = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;
const HOST_OK = /^(127\.0\.0\.1|localhost)(:\d+)?$/;

function dispatch(msg) {
  const out = [];
  const real = process.stdout.write;
  process.stdout.write = (chunk) => { out.push(String(chunk)); return true; };
  try { handle(msg); } finally { process.stdout.write = real; }
  return out.join("").trim();
}

function sameToken(given, token) {
  const a = crypto.createHash("sha256").update(String(given)).digest();
  const b = crypto.createHash("sha256").update(String(token)).digest();
  return crypto.timingSafeEqual(a, b);
}

export function createServer(token) {
  if (!token) throw new Error("Falta el token.");
  return http.createServer((req, res) => {
    const end = (code, body, type) => {
      res.writeHead(code, { "Content-Type": type || "application/json", "Cache-Control": "no-store" });
      res.end(body === undefined ? "" : (typeof body === "string" ? body : JSON.stringify(body)));
    };
    const origin = req.headers.origin;
    if (origin !== undefined && origin !== "null" && !ORIGIN_OK.test(origin)) return end(403, { error: "Origin no permitido" });
    if (!HOST_OK.test(req.headers.host || "")) return end(403, { error: "Host no permitido" });
    const url = (req.url || "").split("?")[0];
    if (url !== "/mcp") return end(404, { error: "No existe" });
    if (req.method !== "POST") return end(405, { error: "Usa POST" });
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
    if (!m || !sameToken(m[1], token)) return end(401, { error: "Token inválido o ausente" });

    let size = 0; const chunks = []; let dead = false;
    req.on("data", (c) => {
      if (dead) return;
      size += c.length;
      if (size > MAX_BODY) { dead = true; end(413, { error: "Cuerpo demasiado grande" }); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      if (dead) return;
      let msg;
      try { msg = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
      catch (_) { return end(400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON inválido" } }); }
      if (!msg || Array.isArray(msg) || typeof msg !== "object" || typeof msg.method !== "string") {
        return end(400, { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Petición inválida" } });
      }
      let text;
      try { text = dispatch(msg); }
      catch (e) { return end(500, { jsonrpc: "2.0", id: msg.id === undefined ? null : msg.id, error: { code: -32603, message: "Error interno" } }); }
      if (!text) return end(202); // notificación: sin respuesta
      end(200, text);
    });
  });
}

export function start({ port, host, token } = {}) {
  host = host || "127.0.0.1";
  if (host === "localhost") host = "127.0.0.1";
  if (host !== "127.0.0.1") throw new Error("El modo HTTP solo escucha en 127.0.0.1 (pediste " + host + ").");
  const srv = createServer(token);
  return new Promise((resolve, reject) => {
    srv.once("error", reject);
    srv.listen(port, "127.0.0.1", () => resolve(srv));
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let token = process.env.CEREBRO_TOKEN, generated = false;
  if (!token) { token = crypto.randomBytes(32).toString("hex"); generated = true; }
  const port = process.env.CEREBRO_PORT === undefined ? 8765 : Number(process.env.CEREBRO_PORT);
  start({ port, host: process.env.CEREBRO_HOST, token }).then((srv) => {
    console.error("Cerebro HTTP escuchando en http://127.0.0.1:" + srv.address().port + "/mcp");
    if (generated) console.error("Token (solo se muestra ahora): " + token);
  }).catch((e) => { console.error(String(e.message || e)); process.exit(1); });
}
