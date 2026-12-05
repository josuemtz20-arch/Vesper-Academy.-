import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TOKEN = "token-de-prueba-" + "x".repeat(20);
let child, port, tmp;

test.before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cerebro-http-"));
  const dir = path.join(tmp, "notas"); fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, "gato.md"), "---\nname: gato\ndescription: El gato Vesper\n---\nVesper es un gato negro. Ver [[mapa]].\n");
  fs.writeFileSync(path.join(dir, "mapa.md"), "---\nname: mapa\ndescription: Mapa de lecciones\n---\nEl mapa lleva al gato.\n");
  child = spawn(process.execPath, [path.join(HERE, "http.mjs")], {
    env: { ...process.env, CEREBRO_DIR: dir, CEREBRO_STATE: path.join(tmp, "state.json"),
      CEREBRO_PORT: "0", CEREBRO_TOKEN: TOKEN, CEREBRO_READONLY: "1" }, stdio: ["ignore", "ignore", "pipe"] });
  port = await new Promise((resolve, reject) => {
    let buf = "";
    child.stderr.on("data", (c) => { buf += c; const m = buf.match(/127\.0\.0\.1:(\d+)\/mcp/); if (m) resolve(+m[1]); });
    child.once("exit", (c) => reject(new Error("salió " + c + ": " + buf)));
    setTimeout(() => reject(new Error("timeout")), 8000);
  });
});
test.after(() => { child && child.kill(); fs.rmSync(tmp, { recursive: true, force: true }); });

const call = (headers, body, p = "/mcp") => fetch("http://127.0.0.1:" + port + p, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
const LIST = { jsonrpc: "2.0", id: 1, method: "tools/list" };

test("401 sin token y con token malo", async () => {
  assert.equal((await call({}, LIST)).status, 401);
  assert.equal((await call({ Authorization: "Bearer otro" }, LIST)).status, 401);
});
test("200 con token en tools/list", async () => {
  const r = await call({ Authorization: "Bearer " + TOKEN }, LIST);
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.ok(j.result.tools.some((t) => t.name === "recall"));
  assert.equal(r.headers.get("access-control-allow-origin"), null);
});
test("recall funciona por HTTP", async () => {
  const r = await call({ Authorization: "Bearer " + TOKEN }, { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "recall", arguments: { query: "gato negro" } } });
  const j = await r.json();
  assert.match(j.result.content[0].text, /gato/);
});
test("Origin ajeno rechazado; localhost permitido", async () => {
  const h = { Authorization: "Bearer " + TOKEN };
  assert.equal((await call({ ...h, Origin: "https://evil.example" }, LIST)).status, 403);
  assert.equal((await call({ ...h, Origin: "http://localhost:3000" }, LIST)).status, 200);
  assert.equal((await call({ ...h, Origin: "null" }, LIST)).status, 403);
});
test("otras rutas 404, cuerpo grande 413", async () => {
  assert.equal((await call({ Authorization: "Bearer " + TOKEN }, LIST, "/otra")).status, 404);
  const big = await call({ Authorization: "Bearer " + TOKEN }, { jsonrpc: "2.0", id: 3, method: "ping", pad: "a".repeat(70000) }).catch(() => ({ status: 413 }));
  assert.equal(big.status, 413);
});
test("escucha solo en 127.0.0.1", async () => {
  const net = await import("node:net");
  const ifaces = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal);
  for (const i of ifaces) {
    const ok = await new Promise((res) => { const s = net.connect({ host: i.address, port, timeout: 1500 }, () => { s.destroy(); res(true); }); s.on("error", () => res(false)); s.on("timeout", () => { s.destroy(); res(false); }); });
    assert.equal(ok, false, "accesible desde " + i.address);
  }
});
test("rechaza CEREBRO_HOST distinto de 127.0.0.1", async () => {
  const c = spawn(process.execPath, [path.join(HERE, "http.mjs")], { env: { ...process.env, CEREBRO_HOST: "0.0.0.0", CEREBRO_PORT: "0" }, stdio: "ignore" });
  const code = await new Promise((r) => c.once("exit", r));
  assert.equal(code, 1);
});
