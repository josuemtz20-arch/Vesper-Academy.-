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

/* Señales de datos personales: si el mensaje trae alguna, NO se cuenta nada de
 * él (se mira el texto sin acentos y en minúsculas). Ante la duda, fuera. */
const PERSONAL = new RegExp("(@|\\bwww\\b|https?:|\\b(" + [
  "my name", "name is", "me llamo", "mi nombre", "mis apellidos?", "mi apellido", "soy de", "i'?m from", "i am from",
  "i live", "vivo en", "vivimos en", "i work (at|for|in)", "trabajo en", "trabajo para", "i study at", "estudio en",
  "calle", "colonia", "col", "fraccionamiento", "fracc", "street", "st", "avenue", "ave", "avenida", "av", "road", "blvd",
  "boulevard", "codigo postal", "cp", "zip", "address", "direccion", "domicilio", "email", "e-mail", "correo",
  "phone", "telefono", "tel", "celular", "cel", "whatsapp", "my number", "mi numero", "naci en", "i was born",
  "my (mom|dad|wife|husband|son|daughter|boss|teacher) is", "mi (mama|papa|esposa|esposo|hijo|hija|jefe|maestra|maestro) se llama"
].join("|") + ")\\b)");

/* Palabras del texto original con su posición. Una palabra con mayúscula inicial
 * que NO abre oración se trata como nombre propio y no se cuenta. */
const WORD_RE = /[\p{L}\p{N}$']+/gu;
function opensSentence(text, index) {
  for (let i = index - 1; i >= 0; i--) {
    const ch = text[i];
    if (/\s/.test(ch) || ch === '"' || ch === "'" || ch === "(" || ch === "«") continue;
    return /[.!?¿¡\n:]/.test(ch);
  }
  return true;                                      // principio del mensaje
}

/* Términos de un mensaje que se pueden contar. Devuelve [] si no hay ninguno. */
export function extractGapTerms(text) {
  if (typeof text !== "string") return [];
  const raw = text.trim();
  if (!raw || raw.length > GAP_MAX_CHARS) return [];
  const folded = raw.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (PERSONAL.test(folded)) return [];
  const out = [];
  for (const m of raw.matchAll(WORD_RE)) {
    const word = m[0];
    if (/^\p{Lu}/u.test(word) && !opensSentence(raw, m.index)) continue;   // nombre propio a media frase
    for (const t of tokenize(word)) {
      if (out.length >= GAP_MAX_TERMS) return out;
      if (!/^[a-z]+$/.test(t)) continue;            // sin dígitos ni símbolos ($, teléfonos, fechas)
      if (t.length < GAP_MIN_LEN || t.length > GAP_MAX_LEN) continue;
      if (GENERIC.has(t) || NOISE.has(t) || out.includes(t)) continue;
      out.push(t);
    }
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

/* Semana ISO desplazada n semanas (n negativo = hacia atrás). */
export function weekShift(week, n) {
  const [y, w] = week.split("-W").map(Number);
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const monday = Date.UTC(y, 0, 4 - ((jan4.getUTCDay() || 7) - 1)) + ((w - 1) + n) * 7 * 86400000;
  return isoWeek(new Date(monday));
}

/* Lógica del contador sobre un almacén clave → valor con
 *   get(key) → valor | undefined,  put(key, valor),  delete(key)
 * (en el Worker, this.ctx.storage del Durable Object; en los tests, un Map).
 * Claves: "weeks" = lista de semanas guardadas; "w:AAAA-Www" = { término: n },
 * con los términos en orden alfabético (nunca en el orden en que llegaron).
 * Semana llena (cap): los términos nuevos se ignoran hasta la semana siguiente.
 * Se acepta: es un reporte interno, cada mensaje que llena cuesta una llamada
 * real al chat (con tope por IP y tope global) y los viejos siguen contando. */
export class GapCounter {
  constructor(storage, opts = {}) {
    this.s = storage;
    this.weeks = opts.weeks || GAP_WEEKS;
    this.cap = opts.cap || GAP_WEEK_CAP;
  }

  /* Borra por FECHA las semanas anteriores a (actual − weeks + 1): así «8
   * semanas» se cumple aunque se deje de contar. Devuelve la lista que queda. */
  async prune(current) {
    const oldest = weekShift(current, -(this.weeks - 1));
    const weeks = (await this.s.get("weeks")) || [];
    const keep = weeks.filter((w) => w >= oldest).sort();
    if (keep.length !== weeks.length) {
      for (const w of weeks) if (w < oldest) await this.s.delete(weekKey(w));
      await this.s.put("weeks", keep);
    }
    return keep;
  }

  /* Suma 1 a cada término (ya filtrado con extractGapTerms) en la semana. */
  async record(terms, week = isoWeek()) {
    if (!Array.isArray(terms) || !terms.length || !WEEK_RE.test(week)) return 0;
    const clean = [...new Set(terms)].filter((t) => typeof t === "string" && /^[a-z]{4,20}$/.test(t)).slice(0, GAP_MAX_TERMS);
    if (!clean.length) return 0;
    const weeks = await this.prune(week);
    const counts = (await this.s.get(weekKey(week))) || {};
    let size = Object.keys(counts).length, added = 0;
    for (const t of clean) {
      if (Object.prototype.hasOwnProperty.call(counts, t)) { counts[t]++; added++; }
      else if (size < this.cap) { counts[t] = 1; size++; added++; }
    }
    const sorted = {};
    for (const t of Object.keys(counts).sort()) sorted[t] = counts[t];
    await this.s.put(weekKey(week), sorted);
    if (!weeks.includes(week)) await this.s.put("weeks", [...weeks, week].sort());
    return added;
  }

  /* { weeks: [{ week, terms: [[término, n], ...] }] }, semana más nueva primero;
   * solo términos con n >= min, de mayor a menor. También poda por fecha. */
  async report(min = GAP_REPORT_MIN, current = isoWeek()) {
    const weeks = (await this.prune(current)).slice().reverse();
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
