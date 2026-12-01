/* ============================================================
 * fs_rest.js — utilidades mínimas de Firestore REST para league_server.js,
 * account_server.js, entitlements.js y mail_server.js.
 * ------------------------------------------------------------
 * No importa exam_grader.js a propósito: el token y la base llegan por `ctx`
 * (contrato de handlers), así estos módulos se prueban con node puro.
 * Lecturas: batchGet cobra una lectura por documento pedido (exista o no).
 * ============================================================ */
"use strict";

const API = "https://firestore.googleapis.com/v1/";

/* "projects/P/databases/D/documents/<rel>" a partir de ctx.fsBase() */
export function docName(ctx, rel) {
  return ctx.fsBase().slice(API.length) + "/" + rel;
}

/* id seguro para un segmento de ruta: sin "/" ni vacío (un "/" cambiaría el
   GET de un documento por el de una colección) */
export function segOk(s) {
  return typeof s === "string" && s.length > 0 && s.length <= 254 && s.indexOf("/") < 0 && s !== "." && s !== "..";
}

/* batchGet: devuelve Map rel -> { fields, updateTime } solo de los que existen.
   Comprueba que cada respuesta sea uno de los nombres pedidos (como la
   validación de j.name en enrolledOrStaff). */
export async function batchGet(ctx, token, rels) {
  const out = new Map();
  if (!rels.length) return out;
  const want = new Map(rels.map((r) => [docName(ctx, r), r]));
  for (let i = 0; i < rels.length; i += 100) {
    const chunk = rels.slice(i, i + 100).map((r) => docName(ctx, r));
    const r = await fetch(ctx.fsBase() + ":batchGet", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ documents: chunk })
    });
    if (!r.ok) throw new Error("batchGet " + r.status);
    const arr = await r.json();
    for (const it of arr || []) {
      const f = it && it.found;
      if (!f || typeof f.name !== "string" || !want.has(f.name)) continue;
      out.set(want.get(f.name), { fields: f.fields || {}, updateTime: f.updateTime || "" });
    }
  }
  return out;
}

/* commit atómico; `writes` en formato REST. Lanza con .status en fallo. */
export async function commit(ctx, token, writes) {
  if (!writes.length) return;
  const r = await fetch(ctx.fsBase() + ":commit", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ writes: writes })
  });
  if (!r.ok) {
    const e = new Error("commit " + r.status + " " + (await r.text()).slice(0, 200));
    e.status = r.status;
    throw e;
  }
}

/* runQuery sobre la colección hija de `parentRel` (vacío = raíz) */
export async function runQuery(ctx, token, parentRel, structuredQuery) {
  const url = ctx.fsBase() + (parentRel ? "/" + parentRel : "") + ":runQuery";
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery: structuredQuery })
  });
  if (!r.ok) throw new Error("runQuery " + r.status);
  const arr = await r.json();
  return (arr || []).filter((x) => x && x.document).map((x) => x.document);
}

export const str = (f, k) => (f && f[k] && typeof f[k].stringValue === "string") ? f[k].stringValue : "";
export const int = (f, k) => {
  const n = parseInt(((f && f[k]) || {}).integerValue, 10);
  return isNaN(n) ? null : n;
};
export const bool = (f, k) => !!(f && f[k] && f[k].booleanValue === true);

/* caché por isolate con caducidad. La Cache API no sirve en *.workers.dev
   (ahí es un no-op), así que basta esto: ahorra lecturas cuando el mismo
   isolate recibe varias peticiones seguidas, sin prometer más. */
export function memo(max) {
  const m = new Map();
  return {
    get(k) {
      const e = m.get(k);
      if (!e) return undefined;
      if (e.exp < Date.now()) { m.delete(k); return undefined; }
      return e.v;
    },
    set(k, v, ttlMs) {
      if (m.size >= max) m.clear();
      m.set(k, { v: v, exp: Date.now() + ttlMs });
    },
    del(k) { m.delete(k); },
    clear() { m.clear(); }
  };
}

/* respuestas comunes */
export const TOO_FAST = (rl) => [429, { error: "Vas muy rápido. Espera un momento y vuelve a intentarlo.", code: "rate_limited", retryAfter: (rl && rl.retryAfter) || 60 }];
export const NO_SESSION = [401, { error: "Tu sesión no es válida. Vuelve a iniciar sesión.", code: "no_session" }];
export const NOT_VERIFIED = [403, { error: "Verifica tu correo para usar esta función.", code: "not_verified" }];
export const UNAVAILABLE = [503, { error: "El servicio no está disponible ahora. Inténtalo en un momento.", code: "unavailable", retryAfter: 30 }];

/* idToken -> usuario. null = token malo; lanza si Identity Toolkit está caído */
export async function userOf(ctx, env, idToken) {
  if (typeof idToken !== "string" || idToken.length < 20 || idToken.length > 4096) {
    /* tokens "dev:" de exam_grader (solo local) son más cortos */
    if (!(env.EXAM_DEV === "1" && typeof idToken === "string" && idToken.indexOf("dev:") === 0)) return null;
  }
  return ctx.lookupUser(env, idToken, true);
}
