/* ============================================================
 * identity.js — validación de correo y de documentos de identidad
 * (students/, teachers/, roles/) compartida por todo el Worker.
 * ------------------------------------------------------------
 * Por qué es estricta: el correo va en la RUTA del documento de Firestore.
 * Un "/" (aunque vaya codificado) puede convertir el GET de un documento en
 * el listado de una colección, que responde 200 aunque esté vacía: eso daba
 * acceso sin estar inscrito. Por eso, además del regex, se comprueba que lo
 * que volvió (`j.name`) sea EXACTAMENTE el documento pedido.
 * Sin dependencias: la base de Firestore y el token llegan como argumentos
 * (exam_grader.js importa este módulo; al revés sería un ciclo).
 * ============================================================ */
"use strict";

export const EMAIL_RE = /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/* Correo en minúsculas o null. Se exige ASCII imprimible ANTES de pasar a
   minúsculas: toLowerCase() convierte el signo Kelvin (U+212A) en "k" y el
   correo caería en el documento de otra persona. */
export function cleanEmail(s) {
  if (typeof s !== "string") return null;
  const raw = s.trim();
  if (!raw || raw.length > 254 || /[^\x21-\x7e]/.test(raw)) return null;
  const e = raw.toLowerCase();
  return EMAIL_RE.test(e) ? e : null;
}

/* ¿La respuesta de Firestore es ESE documento (col/id) y no un listado? */
export function docNameIs(j, col, id) {
  const parts = j && typeof j.name === "string" ? j.name.split("/") : [];
  if (parts.length < 2) return false;
  let last = "";
  try { last = decodeURIComponent(parts[parts.length - 1] || ""); } catch (e) { return false; }
  return parts[parts.length - 2] === col && last === id;
}

/* Revocación (contrato 2026-11-30): `revoked: true` en students/, teachers/
   o roles/ = sin acceso, igual que en las reglas. */
export function isRevoked(fields) {
  return !!(fields && fields.revoked && fields.revoked.booleanValue === true);
}

/* Lee students|teachers|roles/{correo} con la cuenta de servicio.
 * Devuelve los campos ({} si no tiene) solo si existe, es exactamente ese
 * documento y no está revocado; null si no existe, si el correo no es válido,
 * si la respuesta no es ese documento o si está revocado. Otros errores de
 * Firestore lanzan (caído != "no existe").
 * `mask`: lista opcional de campos a bajar (ahorra bytes; "revoked" se
 * agrega siempre para poder ver la revocación). */
export async function getIdentityDoc(fsBaseUrl, token, col, email, mask) {
  const id = cleanEmail(email);
  if (!id || id !== email) return null;
  let url = fsBaseUrl + "/" + col + "/" + encodeURIComponent(id);
  if (Array.isArray(mask)) {
    const m = mask.indexOf("revoked") < 0 ? mask.concat(["revoked"]) : mask;
    url += "?" + m.map((f) => "mask.fieldPaths=" + encodeURIComponent(f)).join("&");
  }
  const r = await fetch(url, { headers: { Authorization: "Bearer " + token } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(col + " " + r.status);
  const j = await r.json().catch(() => null);
  if (!docNameIs(j, col, id)) return null;
  const fields = (j && j.fields) || {};
  return isRevoked(fields) ? null : fields;
}
