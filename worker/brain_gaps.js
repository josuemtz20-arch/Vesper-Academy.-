/* ============================================================
 * brain_gaps.js — huecos del cerebro público (2026-12-05).
 * ------------------------------------------------------------
 * Cuando un mensaje del chat en modo tutor no encuentra ninguna nota de
 * cerebro_web.json, se cuentan SOLO palabras clave sueltas por semana ISO
 * (extractGapTerms en tools/cerebro/gaps_core.mjs), para que Josue vea qué
 * temas faltan. Nunca la frase, IP, usuario, hora ni orden de palabras.
 *
 *   Durable Object BrainGaps, una sola instancia ("global").
 *   GET /brain/gaps  reporte (términos con conteo >= 3), con
 *                    Authorization: Bearer <BRAIN_REPORT_TOKEN>. Sin el
 *                    secreto o con token malo responde como cualquier GET
 *                    desconocido (405). Sin CORS.
 *   BRAIN_GAPS_RECORD = "0" (variable) deja de contar sin desplegar código.
 *
 * Costo: una llamada y ~1 escritura al DO por mensaje SIN nota, y nunca más
 * que el tope global del chat (RL_GLOBAL_PER_DAY). No se agrupa en memoria:
 * el isolate del Worker no vive lo bastante para que valga la pena y perder
 * conteos al reciclarse lo haría menos fiable que simple.
 * ============================================================ */
import { DurableObject } from "cloudflare:workers";
import { GapCounter, extractGapTerms } from "../tools/cerebro/gaps_core.mjs";

export class BrainGaps extends DurableObject {
  async record(terms) {
    return new GapCounter(this.ctx.storage).record(terms);
  }
  async report() {
    return new GapCounter(this.ctx.storage).report();
  }
}

function stubOf(env) {
  return env.BRAIN_GAPS.get(env.BRAIN_GAPS.idFromName("global"));
}

/* Para ctx.waitUntil: nunca lanza ni retrasa la respuesta del chat. */
export async function recordGap(env, text) {
  try {
    if (!env || !env.BRAIN_GAPS || env.BRAIN_GAPS_RECORD === "0") return;
    const terms = extractGapTerms(text);
    if (!terms.length) return;
    await stubOf(env).record(terms);
  } catch (e) {
    console.warn("brain gaps:", e && e.message);
  }
}

/* Comparación en tiempo constante: compara los SHA-256 (mismo largo siempre,
   así tampoco se filtra el largo del token). */
async function tokenMatches(given, secret) {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(String(given))),
    crypto.subtle.digest("SHA-256", enc.encode(String(secret)))
  ]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/* GET /brain/gaps. Devuelve el reporte, o null si la ruta está apagada o el
   token no coincide (el proxy responde entonces como a cualquier GET). */
export async function handleGapsReport(request, env) {
  if (!env.BRAIN_REPORT_TOKEN || !env.BRAIN_GAPS) return null;
  const m = /^Bearer\s+(\S+)$/.exec(request.headers.get("Authorization") || "");
  if (!m || !(await tokenMatches(m[1], env.BRAIN_REPORT_TOKEN))) return null;
  return stubOf(env).report();
}
