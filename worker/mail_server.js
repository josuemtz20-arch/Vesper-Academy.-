/* ============================================================
 * mail_server.js — POST /mail/contact (punto 15).
 * ------------------------------------------------------------
 * {form, fields, turnstileToken?, idToken?} -> {ok:true}
 * Sustituye el POST directo del navegador a formsubmit.co/ajax/contacto@…
 * (cualquiera podía mandar _autoresponse, _cc o _next con texto propio a
 * cualquier correo usando la cuenta de la academia).
 * Aquí: plantilla FIJA por formulario, campos con lista blanca y tamaño
 * máximo, y el destino es el alias secreto env.FORMSUBMIT_ENDPOINT
 * (https://formsubmit.co/ajax/<alias>). Del cliente no se acepta ningún
 * campo que empiece con "_".
 *   placement       examen diagnóstico (público, Turnstile). Sin copia al alumno.
 *   planes          formulario de planes.html (público, Turnstile).
 *   oral_interview  book_oral_interview.html (profesor o staff con idToken).
 *                   Única con respuesta al alumno: texto fijo armado aquí con
 *                   el nivel de una lista cerrada; se apaga con
 *                   MAIL_ORAL_AUTORESPONSE = "0".
 * ============================================================ */
"use strict";

import { cleanEmail } from "./identity.js";
import { TOO_FAST, NO_SESSION, NOT_VERIFIED, UNAVAILABLE, userOf } from "./fs_rest.js";
import { rolesOf } from "./entitlements.js";

export const MAIL_PATHS = ["/mail/contact"];
export const MAIL_RATE_DEFAULTS = {
  RL_MAIL_PER_MIN: 2, RL_MAIL_PER_DAY: 8,          // por IP y formulario
  RL_MAIL_GLOBAL_PER_DAY: 200,                     // todos los formularios públicos
  RL_MAIL_ORAL_UID_PER_DAY: 40                     // por profesor
};

const FORMS = ["placement", "oral_interview", "planes"];

/* texto de una línea / de varias: sin controles, sin < > (FormSubmit pinta
   una tabla HTML), recortado. No se escapa con entidades para no verlas
   dobles en el correo. */
export function line(v, max) {
  if (v == null) return "";
  return String(v).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, " ").replace(/</g, "‹").replace(/>/g, "›")
    .replace(/\s+/g, " ").trim().slice(0, max);
}
export function text(v, max) {
  if (v == null) return "";
  return String(v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029]/g, " ")
    .replace(/</g, "‹").replace(/>/g, "›").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}
function intIn(v, lo, hi) {
  const n = typeof v === "number" ? v : parseInt(v, 10);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
}
function phoneOk(p) { return /^[0-9 +()\-]{7,20}$/.test(p) && p.replace(/\D/g, "").length >= 7; }
/* nombre para el saludo al alumno: letras, espacios y . ' - */
function nameForGreeting(s) { return line(s, 60).replace(/[^\p{L}\p{M} .'\-]/gu, "").trim() || "alumno/a"; }

/* ---------- datos cerrados ---------- */
const PLACEMENT_LEVELS = ["Pre-A1", "A1", "A2", "B1", "B2", "B2+", "C1"];
const PLACEMENT_SCORE_KEYS = ["Pre-A1", "A1", "A2", "B1", "B2+"];
const HORARIOS = ["", "Mañana", "Mediodía", "Noche", "Sábado"];
/* espejo de LEVELS de book_oral_interview.html */
export const ORAL_LEVELS = {
  "Principiante": { cefr: "Pre-A1", course: "Core Basics · Nivel 1", blurb: "Primeros pasos: identidad, presentaciones y frases de supervivencia." },
  "Inicial": { cefr: "A1", course: "Core Basics · Nivel 2", blurb: "Rutinas, preguntas y presente simple en oraciones completas." },
  "Básico": { cefr: "A2", course: "Core Basics · Niveles 3–4", blurb: "Pasado, futuro e historias sencillas conectadas." },
  "Intermedio": { cefr: "B1", course: "Core Practice · Niveles 1–3", blurb: "Opiniones con razones, hipotéticos y turnos de habla más largos." },
  "Avanzado": { cefr: "B2", course: "Core Practice · Niveles 4–5", blurb: "Argumentar, ver ambos lados y especular con vocabulario abstracto." },
  "Experto": { cefr: "C1", course: "Core Practice · Nivel 6 + Certification / Business", blurb: "Matiz, temas abstractos y precisión casi nativa. Listo para certificación o negocios." }
};

const BAD = (msg) => [400, { error: msg, code: "bad_request" }];

/* ---------- plantillas: devuelven [error] o {payload} ---------- */
export function buildPlacement(f, nowIso) {
  const name = line(f.name, 80);
  const email = f.email ? cleanEmail(String(f.email).trim().toLowerCase()) : "";
  const phone = line(f.phone, 20);
  if (!name) return BAD("Falta el nombre.");
  if (f.email && !email) return BAD("Correo inválido.");
  if (phone && !phoneOk(phone)) return BAD("Teléfono inválido.");
  if (!email && !phone) return BAD("Falta un dato de contacto.");
  const level = line(f.level, 10);
  if (PLACEMENT_LEVELS.indexOf(level) < 0) return BAD("Nivel inválido.");
  const correct = intIn(f.correct, 0, 200), total = intIn(f.total, 1, 200), skipped = intIn(f.skipped, 0, 200) || 0;
  if (correct == null || total == null || correct > total) return BAD("Puntaje inválido.");
  const answered = f.answered == null ? total : intIn(f.answered, 0, total);
  const scores = f.scores && typeof f.scores === "object" ? f.scores : {};
  const desglose = PLACEMENT_SCORE_KEYS.filter((k) => intIn(scores[k], 0, 50) != null)
    .map((k) => k + ": " + intIn(scores[k], 0, 50) + "/6").join(", ");
  const p = {
    _subject: "Examen diagnóstico: " + name + " — Nivel " + level,
    _template: "table", _captcha: "false",
    formulario: "Examen diagnóstico de inglés",
    nombre: name,
    correo: email || "(no proporcionado)",
    telefono: phone || "(no proporcionado)",
    nivel: level + (f.levelName ? " — " + line(f.levelName, 40) : ""),
    aciertos: correct + " / " + total,
    no_seguras: String(skipped),
    desglose: desglose || "-",
    origen: line(f.origin, 80) || "(directo / no especificado)",
    fecha: nowIso
  };
  if (answered != null && answered < total) p.contestadas = answered + " de " + total + " (terminó en el punto de control)";
  if (email) p.email = email;   // Reply-To del aviso a la academia; sin _autoresponse
  return { payload: p };
}

export function buildPlanes(f, nowIso) {
  const name = line(f.nombre, 80), wa = line(f.whatsapp, 20);
  if (!name) return BAD("Falta el nombre.");
  if (!/^[0-9 +()\-]{10,20}$/.test(wa) || wa.replace(/\D/g, "").length < 10) return BAD("WhatsApp inválido.");
  const hora = line(f.horario_preferido, 20);
  if (HORARIOS.indexOf(hora) < 0) return BAD("Horario inválido.");
  const email = f.email ? cleanEmail(String(f.email).trim().toLowerCase()) : "";
  if (f.email && !email) return BAD("Correo inválido.");
  const p = {
    _subject: "Nuevo prospecto desde vesperacademy.com (planes)",
    _template: "table", _captcha: "false",
    formulario: "Planes y precios",
    nombre: name, whatsapp: wa,
    horario_preferido: hora || "Me da igual",
    correo: email || "(no proporcionado)",
    mensaje: text(f.mensaje, 1000) || "-",
    fecha: nowIso
  };
  if (email) p.email = email;
  return { payload: p };
}

export function oralWelcome(name, conf, L) {
  return "¡Hola, " + name + "! 🎉\n\n" +
    "¡Felicidades por completar tu entrevista oral en Vesper Academy! Fue un gusto escucharte hablar en inglés.\n\n" +
    "Después de conversar contigo, este es el punto exacto desde donde vas a comenzar:\n\n" +
    "   ✦ TU NIVEL:  " + conf + "  (" + L.cefr + ")\n" +
    "   ✦ TU CURSO:  " + L.course + "\n\n" +
    "En este nivel vas a trabajar: " + L.blurb + "\n\n" +
    "Elegimos este punto a propósito: es justo el reto ideal para ti — ni tan fácil que te aburras, ni tan difícil que te frustres. Desde aquí vas a avanzar con confianza.\n\n" +
    "¿Qué sigue? Entra a la plataforma en https://vesperacademy.com e inicia sesión con tu correo. Ahí están tus clases, tus materiales y tu progreso — es tu punto de partida.\n\n" +
    "Tu profesor te compartirá muy pronto los detalles de tus primeras clases. ¡Nos vemos en clase! 🚀\n\n" +
    "— El equipo de Vesper Academy\ncontacto@vesperacademy.com · https://vesperacademy.com";
}

export function buildOral(f, nowIso, sender, autoresponse) {
  const email = cleanEmail(String(f.studentEmail || "").trim().toLowerCase());
  if (!email) return BAD("Correo del alumno inválido.");
  const conf = line(f.confirmed, 20);
  const L = ORAL_LEVELS[conf];
  if (!L) return BAD("Nivel confirmado inválido.");
  const name = line(f.student, 80) || "alumno/a";
  const p = {
    _subject: "¡Tu nivel confirmado! — Vesper Academy",
    _template: "table", _captcha: "false",
    formulario: "Entrevista oral — resultado enviado al alumno",
    alumno: name, correo_alumno: email,
    nivel_confirmado: conf + " (" + L.cefr + ")",
    curso_recomendado: L.course,
    entrevistador: line(f.interviewer, 80) || "-",
    fecha: line(f.date, 20) || nowIso.slice(0, 10),
    enviado_por: sender
  };
  const notes = text(f.notes, 2000);
  if (notes) p.notas_internas = notes;
  if (autoresponse) {
    p.email = email;
    p._autoresponse = oralWelcome(nameForGreeting(name), conf, L);
  }
  return { payload: p };
}

/* solo se mira la lista blanca de cada plantilla; nada con "_" del cliente */
function clientFields(body) {
  const f = body.fields;
  if (!f || typeof f !== "object" || Array.isArray(f)) return null;
  const out = {};
  for (const k of Object.keys(f).slice(0, 40)) if (k[0] !== "_") out[k] = f[k];
  return out;
}

/* ---------- proveedor transaccional (Resend / Brevo) ----------
 * Variables del Worker (valores NO van en el código):
 *   MAIL_PROVIDER  "resend" | "brevo"  (sin él se usa FormSubmit, como antes)
 *   MAIL_API_KEY   secreto: API key privada del proveedor
 *   MAIL_FROM      remitente verificado, "Vesper Academy <contacto@vesperacademy.com>"
 *   MAIL_TO        (opcional) destino del aviso; por defecto contacto@vesperacademy.com */
const MAIL_DEFAULT_TO = "contacto@vesperacademy.com";
const MAIL_ERR = (code, msg, st) => [st, { error: msg, code }];
/* "Resend " o "BREVO" también valen; cualquier otro valor no vacío falla cerrado (503). */
const mailProvider = (env) => String(env.MAIL_PROVIDER || "").trim().toLowerCase();

function parseFrom(s) {
  const m = /^\s*(?:"?([^"<]*?)"?\s*)?<([^<>\s]+)>\s*$/.exec(s);
  return m ? { name: (m[1] || "").trim(), email: m[2] } : { name: "", email: String(s).trim() };
}
/* aviso a la academia: todos los campos que no empiezan con "_" en texto plano */
function noticeText(payload) {
  return Object.keys(payload).filter((k) => k[0] !== "_" && k !== "email")
    .map((k) => k + ": " + payload[k]).join("\n");
}
async function providerPost(env, msg) {
  const from = parseFrom(String(env.MAIL_FROM || ""));
  let url, headers, body;
  if (mailProvider(env) === "resend") {
    url = "https://api.resend.com/emails";
    headers = { "Content-Type": "application/json", Authorization: "Bearer " + env.MAIL_API_KEY };
    body = { from: from.name ? from.name + " <" + from.email + ">" : from.email, to: [msg.to], subject: msg.subject, text: msg.text };
    if (msg.replyTo) body.reply_to = msg.replyTo;
  } else {
    url = "https://api.brevo.com/v3/smtp/email";
    headers = { "Content-Type": "application/json", Accept: "application/json", "api-key": env.MAIL_API_KEY };
    body = { sender: from.name ? { name: from.name, email: from.email } : { email: from.email },
             to: [{ email: msg.to }], subject: msg.subject, textContent: msg.text };
    if (msg.replyTo) body.replyTo = { email: msg.replyTo };
  }
  const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    console.error("mail: " + mailProvider(env), r.status, String(j.message || j.error || "").slice(0, 120));
    return false;
  }
  return true;
}
async function sendViaProvider(env, payload) {
  const bad = MAIL_ERR("mail_unconfigured", "El correo no está configurado en el servidor.", 503);
  if (mailProvider(env) !== "resend" && mailProvider(env) !== "brevo") return bad;
  if (!env.MAIL_API_KEY || !parseFrom(String(env.MAIL_FROM || "")).email) return bad;
  const subject = String(payload._subject || "Vesper Academy");
  const ok = await providerPost(env, { to: String(env.MAIL_TO || MAIL_DEFAULT_TO), subject, text: noticeText(payload),
    replyTo: payload.email && !payload._autoresponse ? payload.email : "" });
  if (!ok) return MAIL_ERR("mail_failed", "No se pudo enviar. Inténtalo de nuevo más tarde.", 502);
  /* copia al alumno (solo oral_interview): texto fijo armado aquí */
  if (payload._autoresponse && payload.email) {
    const copyOk = await providerPost(env, { to: payload.email, subject, text: payload._autoresponse,
      replyTo: String(env.MAIL_TO || MAIL_DEFAULT_TO) }).catch(() => false);
    /* el aviso a la academia ya salió: 200, pero se dice si el alumno NO recibió su copia */
    return [200, { ok: true, studentCopySent: copyOk === true }];
  }
  return [200, { ok: true }];
}

export async function send(env, payload) {
  if (mailProvider(env)) return sendViaProvider(env, payload);
  const url = String(env.FORMSUBMIT_ENDPOINT || "");
  if (!/^https:\/\/formsubmit\.co\/ajax\/[A-Za-z0-9._@-]+$/.test(url)) return [503, { error: "El correo no está configurado en el servidor.", code: "mail_unconfigured" }];
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json",
               /* FormSubmit liga el alias al sitio que lo activó */
               Origin: "https://vesperacademy.com", Referer: "https://vesperacademy.com/" },
    body: JSON.stringify(payload)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !(j.success === true || j.success === "true")) {
    console.error("mail: FormSubmit", r.status, String(j.message || "").slice(0, 120));
    return [502, { error: "No se pudo enviar. Inténtalo de nuevo más tarde.", code: "mail_failed" }];
  }
  return [200, { ok: true }];
}

export async function handleMail(path, body, env, ctx) {
  if (MAIL_PATHS.indexOf(path) < 0) return [404, { error: "No existe." }];
  const form = body.form;
  if (FORMS.indexOf(form) < 0) return BAD("Formulario desconocido.");
  const f = clientFields(body);
  if (!f) return BAD("Faltan los campos.");
  const rl = await ctx.rate("mail-" + form + ":" + ctx.ip, ctx.limitOf("RL_MAIL_PER_MIN"), ctx.limitOf("RL_MAIL_PER_DAY"));
  if (!rl.ok) return [429, { error: "Demasiados envíos desde tu red. Inténtalo más tarde.", code: "rate_limited", retryAfter: rl.retryAfter || 60 }];
  const nowIso = new Date().toISOString();
  let built;
  if (form === "oral_interview") {
    let user;
    try { user = await userOf(ctx, env, body.idToken); } catch (e) { return UNAVAILABLE; }
    if (!user || !user.uid) return NO_SESSION;
    if (!user.verified) return NOT_VERIFIED;
    const email = cleanEmail(user.email);
    if (!email) return NO_SESSION;
    let ent;
    try { ent = await rolesOf(env, ctx, email); } catch (e) { return UNAVAILABLE; }
    if (!ent.teacher && !ent.staff) return [403, { error: "Solo profesores o coordinación.", code: "forbidden" }];
    const rlu = await ctx.rate("mail-oral-uid:" + user.uid, 0, ctx.limitOf("RL_MAIL_ORAL_UID_PER_DAY"));
    if (!rlu.ok) return TOO_FAST(rlu);
    built = buildOral(f, nowIso, email, env.MAIL_ORAL_AUTORESPONSE !== "0");
  } else {
    built = form === "placement" ? buildPlacement(f, nowIso) : buildPlanes(f, nowIso);
    if (Array.isArray(built)) return built;
    let human = false;
    try { human = await ctx.verifyTurnstile(env, body.turnstileToken, ctx.rawIp); } catch (e) { human = false; }
    if (!human) return [403, { error: "Confirma que no eres un robot.", code: "turnstile_required" }];
    const g = await ctx.rate("mail-global", 0, ctx.limitOf("RL_MAIL_GLOBAL_PER_DAY"));
    if (!g.ok) return [429, { error: "Hoy ya no se reciben más envíos. Escríbenos por WhatsApp.", code: "rate_limited", retryAfter: g.retryAfter || 3600 }];
  }
  if (Array.isArray(built)) return built;
  return send(env, built.payload);
}
