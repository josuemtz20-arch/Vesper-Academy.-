/* ============================================================
 * course_exam.js — exámenes de curso (exam.html) calificados en el Worker.
 * ------------------------------------------------------------
 * 2026-11-30. Antes exam.html leía exams/{id} de Firestore CON las claves
 * (q.answer) y calificaba en el navegador: cualquier alumno con acceso veía
 * todas las respuestas en la pestaña de red, y escribía su propia nota.
 * Ahora:
 *   POST /exam/course/start  {examId, turnstileToken, idToken}
 *        -> {attemptId, exam}. Turnstile, sesión verificada y la MISMA regla
 *           que exams/{id} en firestore.rules (studentBookAllowed(id) ||
 *           isTeacherUser() || isAdmin() = bookAllowed de book_server.js).
 *           El Worker lee exams/{id} con la cuenta de servicio, guarda la
 *           clave en el Durable Object del intento y manda el examen SIN
 *           `answer`.
 *   POST /exam/course/finish {attemptId, answers, idToken, alias?}
 *        -> {score, total, percent, passed, threshold, level, bySection,
 *           saved}. Solo el dueño del intento. Califica, y escribe
 *           exam_results (examType "exam", examId "exam:<id>", gradedBy
 *           "worker") con un nombre fijo por intento: repetir el finish no
 *           duplica la nota y reintenta si guardar falló.
 * No devuelve la respuesta correcta de cada pregunta, ni ✓/✗ por pregunta:
 * con eso, dos o tres intentos reconstruían la clave y circulaba en el
 * salón. Solo la nota y el desglose por sección (lo que ya mostraba la
 * pantalla de resultados).
 * `answers`: arreglo en el orden de las preguntas cerradas del examen
 * (secciones que no son "open"), con el índice elegido o null.
 * ============================================================ */
"use strict";

import { saAccessToken, fsBase, lookupUser, attemptStub, randomId, verifiedUid,
         studentIdentity, toFsDoc, createOnce, cleanAlias } from "./exam_grader.js";
import { bookAllowed } from "./book_server.js";
import { verifyTurnstile, TURNSTILE_REQUIRED } from "./turnstile.js";
import { cleanEmail } from "./identity.js";

export const COURSE_PATHS = ["/exam/course/start", "/exam/course/finish"];

export const COURSE_RATE_DEFAULTS = {
  RL_COURSE_START_PER_MIN: 6, RL_COURSE_START_PER_DAY: 120,   // por IP (un salón comparte IP)
  RL_COURSE_START_PER_DAY_UID: 10,                            // por cuenta: frena la cosecha de notas
  RL_COURSE_FINISH_PER_MIN: 10, RL_COURSE_FINISH_PER_DAY: 200
};

const ID_RE = /^[a-z0-9_]{1,64}$/;
const MAX_QUESTIONS = 400;
const TOO_FAST = (rl) => [429, { error: "Vas muy rápido. Espera un momento y vuelve a intentarlo.", code: "rate_limited", retryAfter: (rl && rl.retryAfter) || 60 }];
const NO_AUTH = [401, { error: "Necesitas iniciar sesión.", code: "auth" }];

const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

/* Examen público (sin claves) + clave aparte. Lista blanca de campos: lo
   que exam.html pinta, nada más. Devuelve null si la forma no sirve. */
export function splitExam(EX) {
  if (!EX || typeof EX !== "object" || !Array.isArray(EX.sections)) return null;
  const key = [], secOf = [];
  const sections = EX.sections.slice(0, 40).map((sec, si) => {
    sec = sec && typeof sec === "object" ? sec : {};
    const out = { title: str(sec.title, 300) };
    if (sec.instructions) out.instructions = str(sec.instructions, 4000);
    if (sec.passage) out.passage = str(sec.passage, 20000);
    if (sec.audio) out.audio = str(sec.audio, 500);
    if (sec.type === "open") {
      out.type = "open";
      out.tasks = (Array.isArray(sec.tasks) ? sec.tasks : []).slice(0, 40).map((t) => str(t, 2000));
      return out;
    }
    if (sec.type) out.type = str(sec.type, 40);
    out.questions = (Array.isArray(sec.questions) ? sec.questions : []).map((q) => {
      q = q && typeof q === "object" ? q : {};
      const opts = (Array.isArray(q.options) ? q.options : []).slice(0, 10).map((o) => str(o, 2000));
      key.push(Number.isInteger(q.answer) ? q.answer : -1);
      secOf.push(si);
      return { q: str(q.q, 4000), options: opts };
    });
    return out;
  });
  if (!key.length || key.length > MAX_QUESTIONS) return null;
  const pass = Number.isInteger(EX.pass) && EX.pass > 0 && EX.pass <= 100 ? EX.pass : 60;
  return {
    pub: { title: str(EX.title, 200), desc: str(EX.desc, 2000), level: str(EX.level, 20), pass: pass, sections: sections },
    key: key, secOf: secOf, pass: pass, level: str(EX.level, 20)
  };
}

/* Nota con la clave guardada. `answers` del cliente: índices o null. */
export function gradeCourse(c, answers) {
  const arr = Array.isArray(answers) ? answers : [];
  const per = {};
  let correct = 0;
  c.key.forEach((k, i) => {
    const si = c.secOf[i];
    per[si] = per[si] || { section: si, correct: 0, total: 0 };
    per[si].total++;
    const a = arr[i];
    if (Number.isInteger(a) && k >= 0 && a === k) { correct++; per[si].correct++; }
  });
  const total = Math.max(1, c.key.length);
  const percent = Math.round(100 * correct / total);
  return {
    examType: "exam", examId: "exam:" + c.examId, level: c.level,
    score: correct, total: total, percent: percent, threshold: c.pass, passed: percent >= c.pass,
    bySection: Object.keys(per).map((k) => per[k]).sort((a, b) => a.section - b.section)
  };
}

function parseCourseAttempt(s) {
  return /^course\.[0-9a-f]{32}$/.test(typeof s === "string" ? s : "") ? s : null;
}

async function readExam(env, examId) {
  const token = await saAccessToken(env);
  const r = await fetch(fsBase() + "/exams/" + encodeURIComponent(examId), { headers: { Authorization: "Bearer " + token } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("exams " + r.status);
  const j = await r.json();
  const parts = j && typeof j.name === "string" ? j.name.split("/") : [];
  if (parts[parts.length - 2] !== "exams" || parts[parts.length - 1] !== examId) return null;
  try { return JSON.parse(((j.fields || {}).data || {}).stringValue || ""); } catch (e) { return null; }
}

/* local (EXAM_DEV=1 sin FIREBASE_SA): el examen sale de env.COURSE_DEV_EXAMS
   (JSON {id: EX}) para probar sin Firestore */
function devExam(env, examId) {
  try { return (JSON.parse(env.COURSE_DEV_EXAMS || "{}") || {})[examId] || null; } catch (e) { return null; }
}
const isDev = (env) => env.EXAM_DEV === "1" && !env.FIREBASE_SA;

async function start(body, env, ctx) {
  const examId = String(body.examId || "");
  if (!ID_RE.test(examId)) return [400, { error: "Examen inválido.", code: "bad_id" }];
  const rl = await ctx.rate("course-start", ctx.limitOf("RL_COURSE_START_PER_MIN"), ctx.limitOf("RL_COURSE_START_PER_DAY"));
  if (!rl.ok) return TOO_FAST(rl);
  if (!(await verifyTurnstile(env, body.turnstileToken, ctx.ip))) return TURNSTILE_REQUIRED;
  /* El contrato deja idToken opcional, pero exams/{id} nunca fue público:
     sin sesión verificada no se abre (igual que la regla de Firestore). */
  if (!body.idToken) return NO_AUTH;
  const user = await lookupUser(env, body.idToken, true);
  if (!user) return [401, { error: "Sesión inválida o caducada.", code: "auth" }];
  if (!user.verified || !cleanEmail(user.email)) return [403, { error: "Tu correo no está verificado.", code: "unverified" }];
  const u1 = await ctx.rateRaw("course-start-uid:" + user.uid, 0, ctx.limitOf("RL_COURSE_START_PER_DAY_UID"));
  if (!u1.ok) return [429, { error: "Hoy ya abriste este examen varias veces. Vuelve mañana.", code: "rate_limited", retryAfter: u1.retryAfter || 3600 }];
  if (!(await bookAllowed(env, user.email, examId))) {
    return [403, { error: "Tu cuenta no puede abrir este examen.", code: "forbidden" }];
  }
  const EX = isDev(env) ? devExam(env, examId) : await readExam(env, examId);
  if (!EX) return [404, { error: "Este examen aún no está disponible en línea.", code: "not_found" }];
  const sp = splitExam(EX);
  if (!sp) return [500, { error: "El examen está incompleto. Avísale a la academia.", code: "bad_exam" }];
  const attemptId = "course." + randomId();
  const r = await attemptStub(env, attemptId).initCourse({
    examId: examId, uid: user.uid, key: sp.key, secOf: sp.secOf, pass: sp.pass, level: sp.level
  });
  if (!r.ok) return [500, { error: "No se pudo abrir el examen.", code: "error" }];
  return [200, { attemptId: attemptId, total: sp.key.length, exam: sp.pub }];
}

async function finish(body, env, ctx) {
  const attemptId = parseCourseAttempt(body.attemptId);
  if (!attemptId) return [400, { error: "Intento inválido.", code: "bad_attempt" }];
  if (body.answers != null && (!Array.isArray(body.answers) || body.answers.length > MAX_QUESTIONS)) {
    return [400, { error: "Respuestas con formato inválido.", code: "bad_answers" }];
  }
  const rl = await ctx.rate("course-finish", ctx.limitOf("RL_COURSE_FINISH_PER_MIN"), ctx.limitOf("RL_COURSE_FINISH_PER_DAY"));
  if (!rl.ok) return TOO_FAST(rl);
  const stub = attemptStub(env, attemptId);
  const c = await stub.courseState();
  if (!c) return [404, { error: "El examen caducó. Ábrelo de nuevo.", code: "expired" }];
  if (!body.idToken) return NO_AUTH;
  const uid = await verifiedUid(env, body.idToken);
  if (!uid || uid !== c.uid) return [403, { error: "Este intento es de otra cuenta.", code: "not_owner" }];

  const closed = await stub.closeCourse(c.result || gradeCourse(c, body.answers));
  if (!closed) return [404, { error: "El examen caducó. Ábrelo de nuevo.", code: "expired" }];
  const res = closed.result;
  let save;
  if (closed.save === "done") save = { saved: true };
  else save = await saveCourse(env, stub, closed, body);
  return [200, Object.assign({}, res, save)];
}

async function saveCourse(env, stub, c, body) {
  const dry = env.EXAM_DEV === "1" && (!env.FIREBASE_SA || env.EXAM_DRY_WRITE === "1");
  if (!env.FIREBASE_SA && !dry) return { saved: false, why: "no_service_account" };
  try {
    const user = await lookupUser(env, body.idToken, true);
    if (!user || user.uid !== c.uid || !user.verified) return { saved: false, why: "not_owner" };
    let token = null, who = { sid: "", group: "" };
    if (env.FIREBASE_SA) { token = await saAccessToken(env); who = await studentIdentity(token, user.email); }
    const rec = Object.assign({}, c.result, {
      studentUid: user.uid, alias: cleanAlias(body.alias), sid: who.sid, group: who.group, clientTs: c.closedAt
    });
    const doc = toFsDoc(rec);   // examType "exam": sin `detail`
    if (dry) return { saved: false, why: "dry_run", doc: doc };
    await createOnce(token, "exam_results", c.docId, doc);
    await stub.markCourseSaved();
    return { saved: true };
  } catch (e) {
    console.error("course save:", e && e.message);
    return { saved: false, why: "save_failed" };
  }
}

/* ctx = { ip, rate(key, perMin, perDay) por IP, rateRaw(key, ...) sin IP, limitOf(name) } */
export async function handleCourseExam(path, body, env, ctx) {
  if (!env.EXAM_ATTEMPTS) return [503, { error: "Exámenes no configurados en el servidor.", code: "unavailable", retryAfter: 60 }];
  if (path === "/exam/course/start") return start(body, env, ctx);
  if (path === "/exam/course/finish") return finish(body, env, ctx);
  return [404, { error: "No existe." }];
}
