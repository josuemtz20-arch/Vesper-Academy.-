/* Adaptador de proveedor de modelo — NO conectado a vesper-chat-proxy.js.
 *
 *   const { text, usage } = await callModel({
 *     provider: "anthropic" | "openai", model, system, messages, maxTokens, env });
 *
 * Claves siempre desde `env` (secretos del Worker):
 *   anthropic -> env.ANTHROPIC_API_KEY
 *   openai    -> env.OPENAI_API_KEY y, opcional, env.OPENAI_BASE_URL
 *                (default https://api.openai.com/v1; sirve para cualquier proveedor
 *                 compatible con Chat Completions)
 * Sin streaming (el proxy actual hace stream: true; ver MODEL_ADAPTER.md).
 * Devuelve { text, usage: { inputTokens, outputTokens } }. Si el proveedor
 * responde error lanza ModelError con `status` y SIN el cuerpo del proveedor
 * (el proxy hoy tampoco lo reenvía: delataría el estado de la cuenta).
 */
const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const OPENAI_DEFAULT_BASE = "https://api.openai.com/v1";

export class ModelError extends Error {
  constructor(message, status) { super(message); this.name = "ModelError"; this.status = status; }
}

function cleanMessages(messages) {
  return (messages || []).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content == null ? "" : m.content) }));
}

async function callAnthropic({ model, system, messages, maxTokens, env }) {
  if (!env || !env.ANTHROPIC_API_KEY) throw new ModelError("Falta ANTHROPIC_API_KEY.", 500);
  const body = { model, max_tokens: maxTokens || 1024, messages: cleanMessages(messages) };
  if (system) body.system = system;
  const res = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": ANTHROPIC_VERSION },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000)
  });
  if (!res.ok) throw new ModelError("Anthropic respondió " + res.status, res.status);
  const j = await readJson(res);
  const text = (j.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
  const u = j.usage || {};
  return { text, usage: { inputTokens: u.input_tokens || 0, outputTokens: u.output_tokens || 0 } };
}

/* Un 200 con algo que no es JSON no debe filtrar el cuerpo en el mensaje del error. */
async function readJson(res) {
  try { return await res.json(); } catch (_) { throw new ModelError("Respuesta inválida del proveedor.", 502); }
}

async function callOpenAICompatible({ model, system, messages, maxTokens, env }) {
  if (!env || !env.OPENAI_API_KEY) throw new ModelError("Falta OPENAI_API_KEY.", 500);
  const base = String(env.OPENAI_BASE_URL || OPENAI_DEFAULT_BASE).replace(/\/+$/, "");
  if (!/^https:\/\//.test(base)) throw new ModelError("OPENAI_BASE_URL debe ser https.", 500);
  const msgs = (system ? [{ role: "system", content: system }] : []).concat(cleanMessages(messages));
  const res = await fetch(base + "/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + env.OPENAI_API_KEY },
    body: JSON.stringify({ model, max_tokens: maxTokens || 1024, messages: msgs }),
    signal: AbortSignal.timeout(60000)
  });
  if (!res.ok) throw new ModelError("El proveedor respondió " + res.status, res.status);
  const j = await readJson(res);
  const c = j.choices && j.choices[0];
  const u = j.usage || {};
  return { text: (c && c.message && c.message.content) || "", usage: { inputTokens: u.prompt_tokens || 0, outputTokens: u.completion_tokens || 0 } };
}

export async function callModel(opts) {
  const { provider } = opts || {};
  if (provider === "anthropic") return callAnthropic(opts);
  if (provider === "openai") return callOpenAICompatible(opts);
  throw new ModelError("Proveedor desconocido: " + provider, 400);
}
