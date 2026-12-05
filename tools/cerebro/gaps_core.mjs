/* Huecos del cerebro público — núcleo puro (sin Cloudflare, sin fs, sin red).
 *
 * Cuando un mensaje del chat (modo tutor) no encuentra ninguna nota, el Worker
 * cuenta SOLO palabras clave sueltas por semana ISO, para ver qué temas faltan
 * en tools/cerebro/web/. Lo usan worker/brain_gaps.js (Durable Object BrainGaps)
 * y tools/cerebro/gaps.mjs (reporte local).
 *
 * Privacidad (aprobado por Josue, opción «solo palabras»): nunca se guarda la
 * frase, ni IP, ni usuario, ni hora, ni el orden de las palabras. Lo único que
 * existe es  semana ISO → { término: conteo }.
 */
import { tokenize, GENERIC } from "./core.mjs";

export const GAP_MAX_CHARS = 300;     // más largo = texto pegado, no pregunta: no se cuenta
export const GAP_MAX_TERMS = 5;       // términos distintos por mensaje (los primeros)
export const GAP_MIN_LEN = 4;
export const GAP_MAX_LEN = 20;
export const GAP_WEEKS = 8;           // semanas que se guardan
export const GAP_WEEK_CAP = 2000;     // términos distintos por semana; lleno = se ignoran los nuevos
export const GAP_REPORT_MIN = 3;      // el reporte solo enseña términos con conteo >= 3

/* Pedazos de correos y direcciones web: aunque pasen el filtro de largo, no
 * dicen nada del tema y sí acompañan datos personales. */
const NOISE = new Set(["gmail", "hotmail", "outlook", "yahoo", "icloud", "http", "https", "www", "html"]);

/* Términos de un mensaje que se pueden contar. Devuelve [] si no hay ninguno. */
export function extractGapTerms(text) {
  if (typeof text !== "string") return [];
  const raw = text.trim();
  if (!raw || raw.length > GAP_MAX_CHARS) return [];
  const out = [];
  for (const t of tokenize(raw)) {
    if (out.length >= GAP_MAX_TERMS) break;
    if (!/^[a-z]+$/.test(t)) continue;              // sin dígitos ni símbolos ($, teléfonos, fechas)
    if (t.length < GAP_MIN_LEN || t.length > GAP_MAX_LEN) continue;
    if (GENERIC.has(t) || NOISE.has(t) || out.includes(t)) continue;
    out.push(t);
  }
  return out;
}

/* Semana ISO 8601 de una fecha, "AAAA-Www" (el jueves decide el año). */
export function isoWeek(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const year = d.getUTCFullYear();
  const week = Math.ceil(((d - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7);
  return year + "-W" + String(week).padStart(2, "0");
}

const WEEK_RE = /^\d{4}-W\d{2}$/;
const weekKey = (w) => "w:" + w;

/* Lógica del contador sobre un almacén clave → valor con
 *   get(key) → valor | undefined,  put(key, valor),  delete(key)
 * (en el Worker, this.ctx.storage del Durable Object; en los tests, un Map).
 * Claves: "weeks" = lista de semanas guardadas; "w:AAAA-Www" = { término: n }. */
export class GapCounter {
  constructor(storage, opts = {}) {
    this.s = storage;
    this.weeks = opts.weeks || GAP_WEEKS;
    this.cap = opts.cap || GAP_WEEK_CAP;
  }

  /* Suma 1 a cada término (ya filtrado con extractGapTerms) en la semana. */
  async record(terms, week = isoWeek()) {
    if (!Array.isArray(terms) || !terms.length || !WEEK_RE.test(week)) return 0;
    const clean = [...new Set(terms)].filter((t) => typeof t === "string" && /^[a-z]{4,20}$/.test(t)).slice(0, GAP_MAX_TERMS);
    if (!clean.length) return 0;
    let weeks = (await this.s.get("weeks")) || [];
    const counts = (await this.s.get(weekKey(week))) || {};
    let size = Object.keys(counts).length, added = 0;
    for (const t of clean) {
      if (Object.prototype.hasOwnProperty.call(counts, t)) { counts[t]++; added++; }
      else if (size < this.cap) { counts[t] = 1; size++; added++; }
    }
    await this.s.put(weekKey(week), counts);
    if (!weeks.includes(week)) {
      weeks = [...weeks, week].sort();
      // poda: solo las `weeks` semanas más recientes
      const old = weeks.slice(0, Math.max(0, weeks.length - this.weeks));
      for (const w of old) await this.s.delete(weekKey(w));
      weeks = weeks.slice(old.length);
      await this.s.put("weeks", weeks);
    }
    return added;
  }

  /* { weeks: [{ week, terms: [[término, n], ...] }] }, semana más nueva primero;
   * solo términos con n >= min, de mayor a menor. */
  async report(min = GAP_REPORT_MIN) {
    const weeks = ((await this.s.get("weeks")) || []).slice().sort().reverse();
    const out = [];
    for (const w of weeks) {
      const counts = (await this.s.get(weekKey(w))) || {};
      const terms = Object.entries(counts).filter(([, n]) => n >= min)
        .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
      out.push({ week: w, terms });
    }
    return { min, weeks: out };
  }
}
