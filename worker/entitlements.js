/* ============================================================
 * entitlements.js — POST /me/entitlements (punto 11).
 * ------------------------------------------------------------
 * {idToken} -> {verified, enrolled, teacher, staff, unlimitedLives}
 * La fuente de verdad para las vidas: el cliente ya no decide con
 * localStorage.vesper_student_ok ni sessionStorage.vesper_is_admin.
 *   enrolled = students/{correo} existe y no tiene revoked:true
 *   teacher  = teachers/{correo} existe y no tiene revoked:true
 *   staff    = roles/{correo}.role admin|coordinator sin revoked, o el
 *              fundador (bootstrapAdmin() de las reglas)
 *   unlimitedLives = enrolled || teacher || staff
 * Todo exige correo verificado. Lecturas: 3 por consulta (batchGet), con
 * caché de 60 s por uid en el isolate.
 * ============================================================ */
"use strict";

import { cleanEmail } from "./identity.js";
import { batchGet, bool, str, memo, TOO_FAST, NO_SESSION, UNAVAILABLE, userOf } from "./fs_rest.js";

export const ENTITLEMENTS_PATHS = ["/me/entitlements"];
export const ENTITLEMENTS_RATE_DEFAULTS = {
  /* por IP: un salón entero (30+ alumnos tras un NAT) abre la app a la vez
     al empezar la clase; con 30/min la mitad recibía 429 y perdía las vidas
     ilimitadas. El de uid sigue frenando a una sola cuenta. */
  RL_ENTITLEMENTS_PER_MIN: 300, RL_ENTITLEMENTS_PER_DAY: 5000,         // por IP
  RL_ENTITLEMENTS_UID_PER_MIN: 20, RL_ENTITLEMENTS_UID_PER_DAY: 500
};

const FOUNDER = "josuemtz20@gmail.com";   // igual que bootstrapAdmin() en las reglas
const STAFF_ROLES = ["admin", "coordinator"];
const NONE = { verified: false, enrolled: false, teacher: false, staff: false, unlimitedLives: false };

const cache = memo(2000);
export function _resetCache() { cache.clear(); }

/* lee los tres documentos de un correo ya limpio. También lo usa mail_server.js */
export async function rolesOf(env, ctx, email) {
  const token = await ctx.saAccessToken(env);
  const rels = ["students/" + email, "teachers/" + email, "roles/" + email];
  const got = await batchGet(ctx, token, rels);
  const live = (rel) => { const d = got.get(rel); return d && !bool(d.fields, "revoked") ? d : null; };
  const role = live(rels[2]);
  const enrolled = !!live(rels[0]);
  const teacher = !!live(rels[1]);
  const staff = email === FOUNDER || (!!role && STAFF_ROLES.indexOf(str(role.fields, "role")) >= 0);
  return { verified: true, enrolled: enrolled, teacher: teacher, staff: staff,
           unlimitedLives: enrolled || teacher || staff };
}

export async function handleEntitlements(path, body, env, ctx) {
  if (ENTITLEMENTS_PATHS.indexOf(path) < 0) return [404, { error: "No existe." }];
  const rl = await ctx.rate("entitlements:" + ctx.ip, ctx.limitOf("RL_ENTITLEMENTS_PER_MIN"), ctx.limitOf("RL_ENTITLEMENTS_PER_DAY"));
  if (!rl.ok) return TOO_FAST(rl);
  let user;
  try { user = await userOf(ctx, env, body.idToken); } catch (e) { return UNAVAILABLE; }
  if (!user || !user.uid) return NO_SESSION;
  if (!user.verified) return [200, Object.assign({}, NONE)];
  const email = cleanEmail(user.email);
  if (!email) return [200, Object.assign({}, NONE, { verified: true })];
  const hit = cache.get(user.uid);
  if (hit) return [200, Object.assign({}, hit)];
  const rlu = await ctx.rate("entitlements-uid:" + user.uid, ctx.limitOf("RL_ENTITLEMENTS_UID_PER_MIN"), ctx.limitOf("RL_ENTITLEMENTS_UID_PER_DAY"));
  if (!rlu.ok) return TOO_FAST(rlu);
  let out;
  try { out = await rolesOf(env, ctx, email); } catch (e) { return UNAVAILABLE; }
  cache.set(user.uid, out, 60000);
  return [200, Object.assign({}, out)];
}
