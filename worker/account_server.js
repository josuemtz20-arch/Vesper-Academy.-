/* ============================================================
 * account_server.js — POST /account/delete (puntos 6 y 13).
 * ------------------------------------------------------------
 * {idToken} -> {ok:true, removed, revoked}
 * Lo llama eliminar-cuenta.html ANTES de borrar la cuenta de Auth (eso lo
 * hace el cliente después; aquí no se toca Auth).
 *  1. Liga: borra leagues/{w}/members/{uid} en TODAS las semanas desde
 *     LEAGUE_FIRST_WEEK hasta la actual, y league_place/{uid}. Se borra en vez
 *     de renombrar a "anon-…": league_admin.py sembrar coloca a todo id que
 *     vea en las semanas pasadas y crearía league_place/anon-… huérfanos. Las
 *     semanas ya cerradas no cambian (el cierre ya escribió sus colocaciones).
 *  2. Revocación: revoked:true + revokedAt en students/, teachers/ y
 *     roles/{correo} SI existen (nunca los crea), para que un re-registro con
 *     el mismo correo no herede acceso. Solo con correo VERIFICADO: si no,
 *     cualquiera que registre el correo de otro le quitaría el acceso.
 *  Todo exige correo VERIFICADO (2026-11-30), también la liga: una cuenta sin
 *  verificar nunca jugó (league_server.js la rechaza) y cada llamada cuesta
 *  ~60 lecturas; sin cuenta verificada se contesta ok sin leer nada.
 *  Además de los topes por IP y uid hay uno GLOBAL diario
 *  (RL_ACCOUNT_DELETE_GLOBAL_PER_DAY): cuentas desechables desde muchas IPs
 *  no pueden gastarse la cuota de lecturas de Firestore.
 * Idempotente: repetirlo no encuentra nada que borrar y no reescribe un
 * revoked que ya estaba. Todo va en un solo commit atómico.
 * Sin listDocuments: batchGet de los nombres exactos (una lectura cada uno).
 * ============================================================ */
"use strict";

import { cleanEmail } from "./identity.js";
import { docName, batchGet, commit, segOk, bool, TOO_FAST, NO_SESSION, UNAVAILABLE, userOf } from "./fs_rest.js";
import { isoWeek, tzOffsetMin, weeksBetween, WEEK_RE } from "./league_server.js";

export const ACCOUNT_PATHS = ["/account/delete"];
export const ACCOUNT_RATE_DEFAULTS = {
  RL_ACCOUNT_DELETE_PER_MIN: 5, RL_ACCOUNT_DELETE_PER_DAY: 20,     // por IP
  RL_ACCOUNT_DELETE_UID_PER_DAY: 10,
  RL_ACCOUNT_DELETE_GLOBAL_PER_DAY: 300                            // todas las IPs
};

/* primera semana con liga en la nube; se cambia con [vars] LEAGUE_FIRST_WEEK */
const FIRST_WEEK = "2026-W01";

/* nombres relativos de todo lo que se mira para este uid/correo */
export function targetsFor(uid, email, weeks) {
  const league = weeks.map((w) => "leagues/" + w + "/members/" + uid);
  league.push("league_place/" + uid);
  const roles = email ? ["students/" + email, "teachers/" + email, "roles/" + email] : [];
  return { league: league, roles: roles };
}

/* escrituras: borrar lo de la liga que exista; revocar lo que exista y no
   esté revocado ya */
export function buildWrites(ctx, found, t, nowIso) {
  const writes = [];
  for (const rel of t.league) if (found.has(rel)) writes.push({ delete: docName(ctx, rel) });
  let revoked = 0;
  for (const rel of t.roles) {
    const d = found.get(rel);
    if (!d || bool(d.fields, "revoked")) continue;
    revoked++;
    writes.push({
      update: { name: docName(ctx, rel), fields: { revoked: { booleanValue: true }, revokedAt: { timestampValue: nowIso } } },
      updateMask: { fieldPaths: ["revoked", "revokedAt"] },
      currentDocument: { exists: true }
    });
  }
  return { writes: writes, removed: writes.length - revoked, revoked: revoked };
}

export async function handleAccount(path, body, env, ctx) {
  if (ACCOUNT_PATHS.indexOf(path) < 0) return [404, { error: "No existe." }];
  const rl = await ctx.rate("account-delete:" + ctx.ip, ctx.limitOf("RL_ACCOUNT_DELETE_PER_MIN"), ctx.limitOf("RL_ACCOUNT_DELETE_PER_DAY"));
  if (!rl.ok) return TOO_FAST(rl);
  let user;
  try { user = await userOf(ctx, env, body.idToken); } catch (e) { return UNAVAILABLE; }
  if (!user || !segOk(user.uid)) return NO_SESSION;
  const rlu = await ctx.rate("account-delete-uid:" + user.uid, 0, ctx.limitOf("RL_ACCOUNT_DELETE_UID_PER_DAY"));
  if (!rlu.ok) return TOO_FAST(rlu);
  const email = user.verified ? cleanEmail(user.email) : null;
  if (!email) return [200, { ok: true, removed: 0, revoked: 0 }];
  /* al final, ya pasadas las demás barreras: el ruido rechazado no gasta cupo */
  const rlg = await ctx.rate("account-delete-global", 0, ctx.limitOf("RL_ACCOUNT_DELETE_GLOBAL_PER_DAY"));
  if (!rlg.ok) return TOO_FAST(rlg);

  const first = WEEK_RE.test(String(env.LEAGUE_FIRST_WEEK || "")) ? env.LEAGUE_FIRST_WEEK : FIRST_WEEK;
  /* hasta la semana que viene: cubre el desfase de zona horaria del cliente viejo */
  const now = Date.now(), off = tzOffsetMin(env);
  const weeks = weeksBetween(first, isoWeek(now + 7 * 86400000, off));
  const t = targetsFor(user.uid, email, weeks);
  try {
    const token = await ctx.saAccessToken(env);
    const found = await batchGet(ctx, token, t.league.concat(t.roles));
    const plan = buildWrites(ctx, found, t, new Date(now).toISOString());
    /* commit admite 500 escrituras; con ~60 semanas sobra */
    await commit(ctx, token, plan.writes);
    return [200, { ok: true, removed: plan.removed, revoked: plan.revoked }];
  } catch (e) {
    console.error("account/delete:", e && e.message);
    return UNAVAILABLE;
  }
}
