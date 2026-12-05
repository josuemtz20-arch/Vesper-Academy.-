// Huecos del cerebro en el Worker (brain_gaps.js + proxy): qué mensajes se
// cuentan y cómo responde GET /brain/gaps.   node --test worker/test/
// Como core_remediacion: necesita worker/exam_keys.json para importar el proxy.
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:workers") return { url: "stub:cf", shortCircuit: true };
    return next(spec, ctx);
  },
  load(url, ctx, next) {
    if (url === "stub:cf") return { format: "module", shortCircuit: true, source: "export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }" };
    if (url.endsWith(".json")) return next(url, { ...ctx, importAttributes: { type: "json" } });
    return next(url, ctx);
  }
});

const W = new URL("../", import.meta.url).href;
const proxy = await import(W + "vesper-chat-proxy.js");
const { BrainGaps } = proxy;

function setup() {
  const store = new Map();
  const storage = { get: async (k) => structuredClone(store.get(k)), put: async (k, v) => { store.set(k, structuredClone(v)); }, delete: async (k) => { store.delete(k); } };
  const gaps = new BrainGaps({ storage }, {});
  let limiter = async () => ({ ok: true });
  const env = {
    ANTHROPIC_API_KEY: "k",
    BRAIN_GAPS: { idFromName: () => "g", get: () => gaps },
    RATE_LIMITER: { idFromName: (n) => n, get: () => ({ hit: (...a) => limiter(...a) }) }
  };
  globalThis.fetch = async () => new Response("data: [DONE]\n\n", { status: 200, headers: { "Content-Type": "text/event-stream" } });
  const pend = [];
  const ctx = { waitUntil: (p) => pend.push(p) };
  const chat = async (body) => {
    const r = await proxy.default.fetch(new Request("https://w.example/", { method: "POST", headers: { Origin: "https://vesperacademy.com", "Content-Type": "application/json", "CF-Connecting-IP": "9.9.9.9" }, body: JSON.stringify(body) }), env, ctx);
    await Promise.all(pend.splice(0));
    return r.status;
  };
  const get = (path, auth) => proxy.default.fetch(new Request("https://w.example" + path, { headers: Object.assign({ Origin: "https://vesperacademy.com" }, auth ? { Authorization: auth } : {}) }), env, ctx);
  return { store, env, chat, get, setLimiter: (f) => { limiter = f; } };
}
const counted = (store) => Object.assign({}, ...[...store.entries()].filter(([k]) => k.startsWith("w:")).map(([, v]) => v));

test("tutor sin nota cuenta; entrevista nueva y vieja (sin mode) no", async () => {
  const { store, chat } = setup();
  assert.equal(await chat({ mode: "tutor", messages: [{ role: "user", content: "subjunctive quimica" }] }), 200);
  assert.deepEqual(counted(store), { quimic: 1, subjunctiv: 1 });
  store.clear();
  await chat({ mode: "interview_question", messages: [{ role: "user", content: "subjunctive quimica" }] });
  const oldQ = "You are Vesper, the AI English tutor of Vesper Academy. Right now you are running a MOCK JOB INTERVIEW so the student can practise speaking English: you play the recruiter and the student is the candidate.\nPosition: bilingual customer service agent (call center or customer support). The company is hiring in Mexico and the job requires English.\n## This turn\nThis is question 3 of 7.";
  assert.equal(await chat({ system: oldQ, messages: [{ role: "user", content: "[Warm-up answer, in Spanish] Soy Ana" }, { role: "assistant", content: "Q1" }, { role: "user", content: "subjunctive quimica" }] }), 200);
  assert.deepEqual(counted(store), {}, "la entrevista vieja no se cuenta");
  await chat({ messages: [{ role: "user", content: "subjunctive quimica" }] });   // sin mode ni entrevista = tutor
  assert.deepEqual(counted(store), { quimic: 1, subjunctiv: 1 });
});

test("/brain/gaps apagado, sin token, con token malo o pasado el límite = igual que un GET desconocido", async () => {
  const { env, get, setLimiter } = setup();
  const ref = await get("/otra-ruta");
  const refBody = await ref.text();
  assert.equal(ref.status, 405);
  const same = async (r, why) => { assert.equal(r.status, ref.status, why); assert.equal(await r.text(), refBody, why); assert.equal(r.headers.get("Content-Type"), ref.headers.get("Content-Type"), why); };
  await same(await get("/brain/gaps", "Bearer x"), "apagado");
  env.BRAIN_REPORT_TOKEN = "t".repeat(40);
  await same(await get("/brain/gaps"), "sin token");
  await same(await get("/brain/gaps", "Bearer malo"), "token malo");
  const ok = await get("/brain/gaps", "Bearer " + "t".repeat(40));
  assert.equal(ok.status, 200);
  assert.ok(Array.isArray((await ok.json()).weeks));
  setLimiter(async () => ({ ok: false, scope: "minute", retryAfter: 10 }));
  await same(await get("/brain/gaps", "Bearer " + "t".repeat(40)), "límite");
  setLimiter(async () => { throw new Error("DO caído"); });
  const down = await get("/brain/gaps", "Bearer " + "t".repeat(40));
  assert.equal(down.status, 503);
  assert.ok(down.headers.get("Retry-After"));
});
