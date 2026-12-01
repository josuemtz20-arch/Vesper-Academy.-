/* ============================================================
 * turnstile.js — verificación de Cloudflare Turnstile para el Worker.
 * ------------------------------------------------------------
 * Contrato (2026-11-30): el cliente manda `turnstileToken` en el cuerpo JSON;
 * el Worker llama a verifyTurnstile(env, token, ip).
 *  - Sin env.TURNSTILE_SECRET devuelve true: nada se rompe antes de que
 *    Josue configure el secreto (y la site key en vesper_turnstile.js).
 *  - Con secreto: true solo si siteverify dice success. Si siteverify está
 *    caído devuelve false (dejar pasar sería saltarse el reto).
 * Quien llama responde 403 TURNSTILE_REQUIRED si da false.
 * ============================================================ */
"use strict";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export const TURNSTILE_REQUIRED = [403, { error: "Verificación de seguridad pendiente. Vuelve a intentarlo.", code: "turnstile_required" }];

export async function verifyTurnstile(env, token, ip) {
  if (!env || !env.TURNSTILE_SECRET) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  if (ip && ip !== "unknown" && ip.indexOf("/") < 0) form.append("remoteip", ip);
  try {
    const r = await fetch(VERIFY_URL, { method: "POST", body: form });
    const j = await r.json();
    return !!(j && j.success);
  } catch (e) {
    console.error("siteverify falló:", e && e.message);
    return false;
  }
}
