# Vesper Chat Proxy (Cloudflare Worker)

Proxy mínimo que conecta el chat de la app (`chat.html`) con la API de Claude
(Anthropic) **ocultando la API key**. El sitio de Vesper es estático (GitHub
Pages), así que no puede guardar una key secreta; este Worker la guarda como
secreto del lado del servidor y reenvía las peticiones.

```
chat.html  ──POST {mode, params, messages}──►  Worker (arma el system, key secreta)  ──►  api.anthropic.com
        ◄────────── stream SSE ──────────  (CORS)  ◄── stream SSE ──
```

## Qué hace

- Recibe `POST` con `{ mode, params, messages }` desde `chat.html` y
  `entrevista.html` (más `proCode`, `idToken`, `session` y `turnstileToken`,
  opcionales).
- **Arma el system prompt en el servidor** (2026-11-30): plantillas por `mode`
  (`tutor`, `interview_question`, `interview_scores`, `interview_fixes`) en
  `vesper-chat-proxy.js`, copiadas de `vesper_persona.js` y
  `vesper_entrevista.js`. El cliente solo manda `params` de una lista blanca
  (tono, estilo, idioma, ritmo, corrección, enfoques, temas, meta, nivel CEFR,
  nombre saneado de 40 caracteres; en la entrevista: puesto, puesto "otro",
  anuncio de 1 200, n y k). Un `system` del cliente **se ignora**; sin `mode`
  válido se usa `tutor` con valores por defecto. Si cambias la persona en
  `vesper_persona.js` (la vista previa de Configuración sigue allí), cambia
  también `tutorSystem()`.
- Añade `x-api-key` (secreto) y reenvía a `https://api.anthropic.com/v1/messages`
  en modo streaming.
- **Fija** el modelo y `max_tokens` en el servidor (no confía en el cliente)
  y acota el tamaño del historial.
- **Frena el abuso** (cada mensaje cuesta saldo de Anthropic) — ver
  [Control de abuso](#control-de-abuso).
- **Añade siempre los guardrails** (constante `GUARDRAILS`) al final del system
  prompt: mantienen a Vesper dentro del aprendizaje de inglés y evitan contenido
  dañino o "cancelable", incluso si alguien manipula el navegador o llama al
  proxy directamente. Como se imponen del lado del servidor, no se pueden saltar.
- Devuelve el stream SSE tal cual al navegador.

## Control de abuso

El header `Origin` (CORS) **no protege el saldo**: cualquiera lo escribe a mano
con `curl -H "Origin: https://vesperacademy.com"`. Se conserva porque impide que
otras webs usen el proxy desde el navegador de sus visitantes, pero las
barreras reales son estas, en orden:

| # | Barrera | Dónde | Respuesta si falla |
|---|---------|-------|--------------------|
| 1 | Límite **por IP** común (`chat-ip:`, `RL_PRO_PER_*`), igual para Gratis y Pro, antes de mirar código o cuenta | Durable Object `RateLimiter` | `429` + `Retry-After`, `code: "rate_limited"` |
| 2 | **Turnstile** (opcional): reto invisible validado contra `siteverify`; tras uno válido el Worker entrega una sesión firmada (HMAC, ligada a la IP, 1 h) en `X-Vesper-Session` | secreto `TURNSTILE_SECRET` | `401`, `code: "turnstile_required"` |
| 3 | Nivel: Pro por cuenta verificada e inscrita (o profesor/staff), o por código Pro con tope de intentos fallidos; si es Gratis, además `RL_FREE_*` por IP (`ip:`) | `RateLimiter` | `429` |
| 4 | Tope **global** diario (todas las IPs juntas) | Durable Object `RateLimiter` ("global") | `503` + `Retry-After`, `code: "busy"` |

Desde 2026-11-30 todos los contadores del chat son **estrictos**: si el
Durable Object falla, `503` (antes dejaban pasar).

**Código Pro sin oráculo (2026-11-30):** antes el código se comparaba antes de
todo y un código bueno usaba otro contador por IP, así que con el cupo gratis
agotado un código malo daba `429` y uno bueno pasaba: se podía adivinar gratis.
Ahora el límite por IP común y Turnstile van primero; luego, por IP, solo
`RL_PRO_CODE_FAIL_PER_DAY` (5) intentos fallidos al día; agotados, el código ya
no se compara (aunque sea el bueno). Los mensajes con código tienen su propio
tope diario por IP (`RL_PRO_CODE_PER_DAY`, 150). Pro por cuenta va primero y no
usa el código.

**Orígenes locales:** `localhost`/`127.0.0.1` solo se aceptan con
`EXAM_DEV=1` (wrangler dev), nunca en producción.

Límites por defecto (constante `RATE_DEFAULTS`; se cambian sin tocar código con
`[vars]` en `wrangler.toml` o en el panel; `0` desactiva ese límite):

| Variable | Defecto | Qué cuenta |
|----------|---------|------------|
| `RL_FREE_PER_MIN` | 12 | mensajes/minuto por IP, nivel gratis |
| `RL_FREE_PER_DAY` | 200 | mensajes/día por IP, nivel gratis |
| `RL_PRO_PER_MIN` | 30 | mensajes/minuto por IP, todos (límite común, 2026-11-30) |
| `RL_PRO_PER_DAY` | 1000 | mensajes/día por IP, todos (límite común) |
| `RL_PRO_CODE_FAIL_PER_DAY` | 5 | intentos fallidos de código Pro por IP y día |
| `RL_PRO_CODE_PER_DAY` | 150 | mensajes Pro con código por IP y día |
| `RL_GLOBAL_PER_DAY` | 2000 | mensajes/día en total (freno de mano del costo) |
| `RL_PRO_ACCT_PER_DAY` | 100 | mensajes Pro/día por cuenta (Pro por cuenta, 2026-11-25) |
| `RL_PRO_GLOBAL_PER_DAY` | 300 | mensajes Pro/día en total (cuentas + código Pro) |

**Topes de Pro (2026-11-25):** desde que los alumnos inscritos tienen Pro sin
código, un script con la sesión de una sola cuenta podía gastar los 20 USD del
mes en menos de una hora (Sonnet, ~0.03 USD por mensaje en el peor caso). Ahora
cada cuenta tiene `RL_PRO_ACCT_PER_DAY` mensajes Pro al día (clave: el correo
del token validado) y todo Pro junto `RL_PRO_GLOBAL_PER_DAY`. Pasado el tope, o
si el contador falla, el mensaje se responde con **Haiku** (`X-Vesper-Tier:
free`): el alumno nunca ve un error por esto. El tope por cuenta se cuenta antes
del límite por IP (un mensaje bajado a gratis usa el contador por IP de gratis);
el tope global de Pro, al final, después de Turnstile y del tope global, para
que ninguna petición rechazada gaste el cupo de Pro de toda la escuela.

Además, antes de llamar a Claude el Worker recorta la entrada (2026-11):
`MAX_SYSTEM_CHARS` 4000, `MAX_MESSAGE_CHARS` 3000 por mensaje y
`MAX_INPUT_CHARS` 20000 en total (descarta los mensajes más viejos). Con
Haiku 4.5 eso deja el peor caso en ~0.01 USD por mensaje. El tope **duro** de
gasto no es este Worker: ponlo en la consola de Anthropic (*Settings → Limits*).

> Un salón de clases detrás de un mismo router comparte **una** IP pública. Si
> das clase con el chat a un grupo grande, sube `RL_FREE_PER_DAY` o da a esos
> alumnos el código Pro (contador aparte y con más margen).

**Por qué Durable Object y no KV:** KV es eventualmente consistente (dos
peticiones simultáneas pueden leer el mismo contador) y en el plan gratuito
solo admite ~1000 escrituras al día; contar cada mensaje lo agotaría. Un
Durable Object procesa en serie las llamadas a una misma clave, así que el
conteo es exacto. Las instancias se limpian solas al terminar el día (alarma).

**Degradación:** si el Durable Object no responde (incidencia de Cloudflare),
en el **chat** el Worker deja pasar y lo registra en los logs (`wrangler tail`),
para no tumbar el chat; `max_tokens` fijo sigue acotando el costo por mensaje.
Si `siteverify` no responde, en cambio, **no** deja pasar (sería saltarse el reto).

En `/exam/*`, `/book/open` y `/doc/get` (2026-11-23) es al revés: el contador es
el único tope contra la cosecha de claves de examen y contra el gasto en
Identity Toolkit/Firestore, así que si falta el binding o el Durable Object
falla, esas rutas **se cierran**: `503` + `Retry-After: 30`,
`code: "unavailable"`, y `console.error` en los logs (`rateHit(..., failClosed)`
+ `strictRate`/`fixUnavailable` en `vesper-chat-proxy.js`). Un límite real
alcanzado sigue siendo `429 rate_limited`. Mientras dure la caída:
`libro.html` y `manual.html` no se rompen (si `/doc/get` no da `200` leen los
trozos de Firestore, como antes de R2) y los libros Canva tampoco (si
`/book/open` no da `200`, cada página sale de Firestore); los **exámenes** del
servidor sí quedan parados hasta que vuelva el contador.

**Tamaño del cuerpo:** las cuatro rutas POST leen el cuerpo con `readCapped()`,
que corta el stream en cuanto pasa del tope (también a cuerpos *chunked* sin
`Content-Length`) y responde `413`. Topes en caracteres, como siempre:
`/doc/get` y `/book/open` 8000, `/exam/*` 20000, chat `MAX_BODY_CHARS` 200000.
El corte del stream es en bytes a 4× ese número (un carácter ocupa como mucho
3 bytes en UTF-8), así que nunca corta un cuerpo válido.

**Escrituras públicas sin cuenta (2026-11-25, `lead_server.js`):**
`POST /lead/placement` (resultado de `book_placement.html`) y `POST /report/ai`
("Reportar" en `chat.html` y `entrevista.html`). Antes esas páginas escribían
directo en Firestore con un `create` abierto en las reglas: la forma estaba
acotada pero la cantidad no, y un script podía agotar la cuota diaria de
escrituras. Ahora el Worker valida la misma forma, cuenta por IP
(`RL_LEAD_PER_MIN` 15, `RL_LEAD_PER_DAY` 40; `RL_REPORT_PER_MIN` 5,
`RL_REPORT_PER_DAY` 30) y en un tope global (`RL_LEAD_GLOBAL_PER_DAY` y
`RL_REPORT_GLOBAL_PER_DAY`, 300), y escribe con `FIREBASE_SA`. Contadores
estrictos (si fallan, `503` y no escribe). Cuerpo máximo 8000 caracteres.
Las reglas de `placement_results` y `app_events` pasan a `create: if false`.
Desde 2026-11-30 las dos rutas piden **Turnstile** (`turnstileToken` en el
cuerpo; `403 turnstile_required` si falla y `TURNSTILE_SECRET` está puesto).
`/report/ai` acepta también la sesión firmada del chat (`session`).

**`/book/page` no cuenta, a propósito:** contar cada página sería una llamada
más al Durable Object (costo). El control es la firma HMAC que da
`/book/open` (que sí cuenta y exige permiso al libro); la firma vale 30 min
(`BOOK_TTL_S`, antes 2 h) para ese libro y esa versión, y en ese tiempo
**quien tenga el enlace** puede bajar sus páginas sin más límite. La página va
con `Cache-Control: private, no-store`. `/book/open` y `/doc/get` revisan el
permiso **antes** de leer la meta de R2 o comparar `ver` (antes un 404/409
frente a 403 decía qué libros existen).

**Identidad (`identity.js`, 2026-11-30):** toda lectura de `students/`,
`teachers/` y `roles/` pasa por `getIdentityDoc`: correo estricto
(`EMAIL_RE`, ≤254, ASCII), la respuesta debe ser **ese** documento (`j.name`) y
`revoked: true` cuenta como sin acceso. Lo usan Pro por cuenta, libros,
manuales, exámenes de curso y `studentIdentity` de las notas.

## Requisitos

- Una cuenta de Cloudflare (el plan gratuito basta; los Durable Objects con
  backend SQLite están incluidos en él).
- Una API key de Anthropic — https://console.anthropic.com/
- Node.js instalado.

## Qué Worker está en producción

`chat.html` apunta a `https://patient-feather-4364.josuemtz20.workers.dev/`, y
desde el 2026-10-29 `wrangler.toml` dice `name = "patient-feather-4364"`
(antes decía `vesper-chat-proxy`). `wrangler deploy` publica con el nombre de
`wrangler.toml`, así que ahora **reemplaza el código del Worker vivo**: la URL
no cambia, los secretos que ya tenga se conservan y no hay que tocar
`chat.html`.

Antes del primer despliegue, mira en el panel de Cloudflare → Workers & Pages
qué código corre hoy en `patient-feather-4364` y si existe además un Worker
`vesper-chat-proxy` (sobra: bórralo, o al menos su secreto `ANTHROPIC_API_KEY`).

## Despliegue (una vez)

```bash
# 1. Instala wrangler (CLI de Cloudflare Workers)
npm install -g wrangler

# 2. Inicia sesión en Cloudflare (abre el navegador)
wrangler login

# 3. Desde esta carpeta (worker/), guarda la API key como SECRETO
cd worker
wrangler secret put ANTHROPIC_API_KEY
#   -> pega tu key de Anthropic cuando lo pida (no se guarda en el repo)

# 4. Despliega (crea también el Durable Object RateLimiter por la
#    migración "v1" de wrangler.toml; no hay que crear nada más a mano)
wrangler deploy
#   -> copia la URL que imprime, p. ej.
#      https://vesper-chat-proxy.<tu-subdominio>.workers.dev
```

Si el Worker ya existía, el mismo `wrangler deploy` aplica la migración y
activa los límites; los secretos que ya tenía se conservan.

## Activar Turnstile (recomendado)

1. Panel de Cloudflare → **Turnstile** → *Add widget*.
   - Hostnames: `vesperacademy.com`, `www.vesperacademy.com` (y `localhost`
     si quieres probar en local).
   - Widget mode: **Invisible** o **Managed** (el chat usa
     `appearance: "interaction-only"`: solo muestra una casilla si Cloudflare
     duda).
2. Copia la **site key** (pública) en `window.VESPER_TURNSTILE_SITE_KEY` de
   `../vesper_turnstile.js` (una para todo el sitio: chat, entrevista,
   exámenes de curso, examen de nivel, diagnóstico).
3. Guarda la **secret key** como secreto del Worker:
   ```bash
   cd worker
   wrangler secret put TURNSTILE_SECRET
   # opcional: clave propia para firmar la sesión de 1 h (si no, usa TURNSTILE_SECRET)
   wrangler secret put SESSION_SECRET
   ```
4. Publica el sitio (git push) **antes** que el secreto: con
   `TURNSTILE_SECRET` puesto y sin site key en la página, el chat responde
   "Verificación de seguridad pendiente". El secreto activa el reto en TODAS
   las rutas que lo piden (`/`, `/exam/start`, `/exam/course/start`,
   `/lead/placement`, `/report/ai` y las de B2): antes de ponerlo, confirma que
   `leccion_app.js` (examen de nivel) y `book_placement.html` ya mandan
   `turnstileToken`.

La CSP de `chat.html` ya permite `https://challenges.cloudflare.com` (script,
iframe y conexión). Sin `TURNSTILE_SECRET` el Worker no exige reto y el chat
funciona como antes, solo con los límites de uso.

## Conectar el chat

Pega la URL del Worker en la constante `PROXY_URL` de `../chat.html`:

```js
var PROXY_URL = "https://vesper-chat-proxy.<tu-subdominio>.workers.dev";
```

Si cambias la URL, actualízala también en `connect-src` de la
`Content-Security-Policy` de `chat.html` (la etiqueta `<meta>` al inicio del
`<head>`; `_scripts/apply_csp.py` la regenera en todas las páginas), o el
navegador bloqueará la conexión.

Confirma también que tu dominio está en `ALLOWED_ORIGINS` dentro de
`vesper-chat-proxy.js` (ya incluye `vesperacademy.com`).

## Desarrollo local

```bash
wrangler dev          # levanta el Worker en http://localhost:8787
```

Apunta temporalmente `PROXY_URL` a `http://localhost:8787` mientras pruebas.
`localhost` y `127.0.0.1` solo se permiten en CORS con `EXAM_DEV=1` en
`worker/.dev.vars`. En `wrangler dev` los Durable Objects funcionan en local.

## Probar el proxy directamente

```bash
curl -N -X POST "https://vesper-chat-proxy.<tu-subdominio>.workers.dev" \
  -H "Origin: https://vesperacademy.com" \
  -H "Content-Type: application/json" \
  -d '{"mode":"tutor","params":{"tone":"friendly","cefr":"A2"},"messages":[{"role":"user","content":"Hi"}]}'
```

Sin Turnstile debe devolver una secuencia de eventos `data: {...}` (SSE). Con
`TURNSTILE_SECRET` puesto debe devolver `401 {"code":"turnstile_required"}`:
esa es la prueba de que un curl ya no gasta saldo. Repetido más de
`RL_FREE_PER_MIN` veces en un minuto debe devolver `429`.

Para ver los rechazos en vivo: `wrangler tail`.

## Ajustes

En `vesper-chat-proxy.js`:

- `MODEL_FREE` — `claude-haiku-4-5` (nivel gratis, para todos).
- `MODEL_PRO` — `claude-sonnet-4-6` (nivel Pro, con código).
- `MAX_TOKENS_FREE` / `MAX_TOKENS_PRO` — `512` / `768` (respuestas más cortas = menos costo).
- `MAX_MESSAGES` — turnos de historial que se conservan.
- `RATE_DEFAULTS` — límites de uso (ver arriba; mejor cambiarlos con `[vars]`).
- `SESSION_TTL_S` — vigencia de la sesión tras Turnstile (1 h).
- `ALLOWED_ORIGINS` — dominios autorizados en CORS.
- `GUARDRAILS` — límites de tema y seguridad de Vesper (ámbito = solo inglés,
  sin contenido dañino, apto para todas las edades). Edítalo si quieres ajustar
  la severidad.

## Nivel Pro (Sonnet con código) — opcional

El chat tiene dos niveles: **gratis** (Haiku, para todos) y **Pro** (Sonnet, para
alumnos/pago). El nivel Pro se desbloquea con un **código** que el alumno escribe en
el chat (botón de la insignia arriba a la derecha). El Worker valida ese código
contra un **secreto**; nunca confía en el cliente.

Para activarlo, define el secreto `PRO_CODE`:

```bash
cd worker
wrangler secret put PRO_CODE
#   -> escribe el código que quieras, p. ej.  VESPER-PRO-2026
```

O en el panel: tu Worker → **Settings → Variables and Secrets** → añade `PRO_CODE`.

- **Entregar acceso:** dale ese código a los alumnos / a quien pague.
- **Revocar a todos:** cambia el secreto `PRO_CODE` (rotación). Los códigos viejos
  dejan de funcionar y vuelven a Haiku.
- **Preferible:** Pro por cuenta (alumno inscrito, profesor o staff con correo
  verificado) no necesita código. El código tiene tope de intentos fallidos
  (`RL_PRO_CODE_FAIL_PER_DAY`) y de mensajes (`RL_PRO_CODE_PER_DAY`) por IP.
- **Si NO defines `PRO_CODE`:** no pasa nada — todo el mundo usa Haiku (gratis).

## Orden de despliegue (remediación 2026-11-30)

El sitio nuevo llama rutas que solo existen en el Worker nuevo, y el sitio
viejo sigue vivo días en la caché del service worker. Por eso:

1. **Worker** (`wrangler deploy`, con `FORMSUBMIT_ENDPOINT` ya puesto). Todo
   lo nuevo convive con el sitio viejo:
   - el chat viejo manda su propio `system`: se ignora y contesta el tutor;
   - la entrevista vieja (`vesper_entrevista.js` sin `mode`) se reconoce por
     la forma de sus mensajes y recibe el prompt de entrevista del servidor
     (ver `legacyInterview()`); el `system` del cliente nunca llega al modelo;
   - `/exam/answer` y `/exam/finish` siguen aceptando peticiones SIN idToken
     mientras `EXAM_REQUIRE_OWNER` no sea `"1"` (un token de OTRA cuenta se
     rechaza siempre con 403 `not_owner`).
2. **Sitio** (`git push` a `main`), en cuanto el Worker responda las rutas
   nuevas (probar `/me/entitlements` y `/league/board` con una cuenta).
3. **1–2 días después**, cuando ya no queden páginas viejas en caché:
   - publicar `firestore.rules` (cierra `leagues/`, `exams/` a alumnos, etc.;
     el `exam.html` viejo deja de poder leer `exams/` aquí);
   - `EXAM_REQUIRE_OWNER = "1"` en `[vars]` y `wrangler deploy` otra vez.

Al revés no funciona: con el sitio nuevo y el Worker viejo no hay liga,
vidas por cuenta, exámenes de curso ni formularios de contacto.

## Rutas nuevas (2026-11-30)

Todas `POST` con JSON y la misma CORS que el chat. Contadores estrictos: si el
Durable Object falla, 503 y no se hace nada.

| Ruta | Cuerpo | Qué hace |
|------|--------|----------|
| `/league/board` | `{idToken}` | Tabla de TU división esta semana: `{week, division, rows:[{rank, alias, xp, isMe, real}], me}`. Sin uid, correo ni ts. Cuentas gratuitas con correo verificado sí entran. |
| `/league/xp` | `{idToken, add, alias?}` | Suma XP en la semana ISO del servidor (hora de CDMX). Topes: 3000 la primera suma de la semana, 600 por petición, `LEAGUE_DAILY_CAP` (4000) al día, 20000 a la semana; 4 peticiones/min por cuenta. La XP la declara el navegador: los topes la acotan, no la verifican. |
| `/account/delete` | `{idToken}` | Lo llama `eliminar-cuenta.html` antes de borrar la cuenta de Auth. Borra la liga del uid en todas las semanas desde `LEAGUE_FIRST_WEEK` y `league_place/{uid}`, y marca `revoked:true` en `students/`, `teachers/`, `roles/{correo}` si existen. Exige correo verificado (sin verificar contesta ok sin leer nada). Tope global diario aparte. |
| `/me/entitlements` | `{idToken}` | `{verified, enrolled, teacher, staff, unlimitedLives}` para las vidas. Revocado no cuenta. 3 lecturas por consulta, caché de 60 s por uid. |
| `/mail/contact` | `{form, fields, turnstileToken?, idToken?}` | Formularios `placement` y `planes` (Turnstile) y `oral_interview` (idToken de profesor/staff). Plantilla fija en el servidor; nada de `_autoresponse`, `_cc` ni destinatario del cliente. Reenvía a `FORMSUBMIT_ENDPOINT`. |
| `/exam/course/start` | `{examId, turnstileToken, idToken}` | Examen de curso sin `answer` (ver «Exámenes de curso»). |
| `/exam/course/finish` | `{attemptId, answers, idToken, alias?}` | Califica y escribe `exam_results` con `examType:"exam"`. |

## Variables y secretos nuevos (2026-11-30)

| Nombre | Tipo | Por defecto | Para qué |
|--------|------|-------------|----------|
| `FORMSUBMIT_ENDPOINT` | **secreto** | — (**obligatorio para el correo**) | `https://formsubmit.co/ajax/<alias secreto>`. Sin él, `/mail/contact` contesta 503 `mail_unconfigured`. `wrangler secret put FORMSUBMIT_ENDPOINT` |
| `TURNSTILE_SECRET` | secreto | — | Activa Turnstile en chat, entrevista, `/exam/start`, `/exam/course/start`, `/lead/placement`, `/report/ai` y `/mail/contact`. Sin él, `verifyTurnstile()` deja pasar (nada se rompe antes de configurarlo). La site key pública va en `../vesper_turnstile.js`. |
| `EXAM_REQUIRE_OWNER` | variable | `"0"` | `"1"` = `/exam/answer` y `/exam/finish` exigen el idToken del dueño de un intento abierto con sesión (401 `auth` sin token). Encenderla en el paso 3 del orden de despliegue. |
| `MAIL_PROVIDER` | variable | — | `"resend"` o `"brevo"`: `/mail/contact` envía por su API en vez de FormSubmit. Sin él, sigue FormSubmit. |
| `MAIL_API_KEY` | **secreto** | — | API key privada del proveedor. `wrangler secret put MAIL_API_KEY` |
| `MAIL_FROM` | variable | — | Remitente de un dominio verificado, p. ej. `Vesper Academy <contacto@vesperacademy.com>`. |
| `MAIL_TO` | variable | `contacto@vesperacademy.com` | Destino del aviso a la academia. |
| `MAIL_ORAL_AUTORESPONSE` | variable | `"1"` | `"0"` apaga la copia al alumno en `oral_interview`. |
| `LEAGUE_FIRST_WEEK` | variable | `"2026-W28"` | Primera semana con liga en la nube: `/account/delete` borra desde ahí (la más vieja en el respaldo de Firestore del 2026-11-30). |
| `LEAGUE_TZ_OFFSET_MIN` | variable | `"-360"` | Zona de la liga en minutos (CDMX). |
| `LEAGUE_DAILY_CAP` | variable | `"4000"` | XP de liga aceptada por cuenta y día local; `"0"` = sin tope diario. |

`RL_*` nuevos (por defecto; `0` desactiva ese límite):

- Liga: `RL_LEAGUE_BOARD_PER_MIN` 30 / `_PER_DAY` 1500 por IP,
  `RL_LEAGUE_BOARD_UID_PER_MIN` 20 / `_UID_PER_DAY` 120;
  `RL_LEAGUE_XP_PER_MIN` 40 / `_PER_DAY` 3000 por IP,
  `RL_LEAGUE_XP_UID_PER_MIN` 4 / `_UID_PER_DAY` 100;
  topes globales (todas las cuentas juntas) `RL_LEAGUE_BOARD_GLOBAL_PER_DAY`
  1000 y `RL_LEAGUE_XP_GLOBAL_PER_DAY` 3000. Se cuentan después de los de IP
  y cuenta. Costo sin caché: tablero ≈ 17 lecturas (league_place + runQuery de
  la sala), xp = 2 lecturas + 1 escritura; peor caso ≈ 23 K lecturas y 3 K
  escrituras al día, menos de la mitad de la cuota de Firestore (~50 K
  lecturas/día para todo el proyecto).
  **Riesgo aceptado:** con ~9 cuentas (tablero: 9 × 120 ≥ 1000) o ~30
  (xp: 30 × 100 = 3000) un atacante agota el tope global del día y la liga cae
  a modo simulado para todos hasta la medianoche UTC. Se acepta porque protege
  la cuota de Firestore de todo el sitio (libros, exámenes, cuentas). Mejora
  futura: un contador global aparte para inscritos y otro para gratuitas.
- `LEAGUE_ROOM_FILL` (variable, `"20"`): lugares por sala nueva de Bronce.
  Una cuenta sin `league_place/{uid}` se coloca en su primer XP:
  `league_rooms/bronce = { c, ts }` es un contador atómico (commit con
  `increment`); el lugar c va a `bronce-(100 + floor((c-1)/FILL))`, de
  bronce-100 a bronce-999 y vuelta a 100 (league_admin.py numera desde
  bronce-1 y el cierre del lunes vacía las salas 100+). Luego se escribe
  `league_place/{uid} = { tier: 0, div, week, ts }` con `exists:false`. Si no
  se puede colocar, `/league/xp` contesta 503 sin escribir el miembro y la app
  lo reintenta con el siguiente XP. Abrir el tablero no coloca a nadie.
- Borrar cuenta: `RL_ACCOUNT_DELETE_PER_MIN` 5 / `_PER_DAY` 20 por IP,
  `RL_ACCOUNT_DELETE_UID_PER_DAY` 10, `RL_ACCOUNT_DELETE_GLOBAL_PER_DAY` 300.
- Vidas: `RL_ENTITLEMENTS_PER_MIN` 300 / `_PER_DAY` 5000 por IP (un salón
  comparte IP), `RL_ENTITLEMENTS_UID_PER_MIN` 20 / `_UID_PER_DAY` 500.
- Correo: `RL_MAIL_PER_MIN` 2 / `_PER_DAY` 8 por IP,
  `RL_MAIL_GLOBAL_PER_DAY` 200, `RL_MAIL_ORAL_UID_PER_DAY` 40.
- Exámenes de curso: `RL_COURSE_START_PER_MIN` 6 / `_PER_DAY` 120 por IP,
  `RL_COURSE_START_PER_DAY_UID` 10, `RL_COURSE_FINISH_PER_MIN` 10 / `_PER_DAY` 200.
- Código Pro: `RL_PRO_CODE_FAIL_PER_DAY` 5 (intentos fallidos por IP; se
  revisan y cuentan en una sola llamada atómica al Durable Object,
  `RateLimiter.tryProCode`), `RL_PRO_CODE_PER_DAY` 150.

## Secretos y bindings (resumen)

| Nombre | Tipo | Obligatorio | Cómo |
|--------|------|-------------|------|
| `ANTHROPIC_API_KEY` | secreto | sí | `wrangler secret put ANTHROPIC_API_KEY` |
| `RATE_LIMITER` | Durable Object | sí (ya en `wrangler.toml`) | se crea con `wrangler deploy` |
| `TURNSTILE_SECRET` | secreto | recomendado | `wrangler secret put TURNSTILE_SECRET` (la site key pública va en `../vesper_turnstile.js`) |
| `SESSION_SECRET` | secreto | no | `wrangler secret put SESSION_SECRET` |
| `PRO_CODE` | secreto | no | `wrangler secret put PRO_CODE` |
| `FORMSUBMIT_ENDPOINT` | secreto | sí, para `/mail/contact` | `wrangler secret put FORMSUBMIT_ENDPOINT` |
| `EXAM_REQUIRE_OWNER`, `LEAGUE_*`, `MAIL_ORAL_AUTORESPONSE` | variable | no | `[vars]` en `wrangler.toml` (ver «Variables y secretos nuevos») |
| `FIREBASE_SA` | secreto | sí, para guardar notas de exámenes | ver "Exámenes" |
| `EXAM_ATTEMPTS` | Durable Object | sí (ya en `wrangler.toml`) | se crea con `wrangler deploy` (migración v2) |
| `RL_*` | variable | no | `[vars]` en `wrangler.toml` |

## Exámenes calificados en el servidor (2026-11)

Los exámenes de nivel (A1–C2) y los jefes de mundo de `leccion.html` ya no
traen las respuestas en el sitio. Las califica este Worker (`exam_grader.js`,
rutas `/exam/start`, `/exam/answer`, `/exam/finish`), que además guarda la nota
en Firestore (`exam_results`, con `gradedBy: "worker"`). Las reglas rechazan
esas notas si llegan desde el navegador.

Contra la "cosecha" de claves (2026-11-23):

- **Examen de nivel:** `/exam/answer` solo responde `{recorded, first}`: ni la
  clave ni si acertó. `/exam/finish` da solo la nota global, el nivel y si
  aprobó (desde 2026-11-25, opción A: sin `bySkill` ni `detail`). El desglose
  (`bySkill` y `detail` por pregunta) se guarda con la cuenta de servicio en
  `exam_results_staff/{mismo id que exam_results}`, que solo leen staff y el
  profesor del grupo; si ese segundo guardado falla, la nota ya quedó y la app
  repite el finish (`save_failed`). Antes de esta fecha: Desde el 2026-11-23 Firestore tampoco
  guarda `detail` del examen de nivel, sino `bySkill`: el alumno puede leer su
  propio `exam_results`, y con 4 intentos (todo A, B, C, D) sacaba la clave de
  ahí. El profesor ve el resumen por destreza en `portal_calificaciones.html`.
  Los documentos anteriores a esa fecha todavía traen `detail` con `correct`. El banco es fijo y chico: con ✓/✗ por pregunta bastaban 3-4
  intentos (todo A, todo B…) para reconstruir la clave.
- **Jefe:** el Worker sortea las preguntas en `/exam/start` y las devuelve en
  `ids`; la app las pinta en ese orden. Los `ids` del cliente se ignoran
  (solo en local, con `EXAM_DEV=1`, se acepta `devIds` para las pruebas).
- **Tope de intentos del examen de nivel:** 12 al día por cuenta
  (`RL_EXAM_LEVEL_START_PER_DAY`) y 20 al día por IP sin sesión
  (`RL_EXAM_LEVEL_START_PER_DAY_IP`, antes 150). La nota final sigue siendo
  un oráculo lento (cambiar una respuesta por intento); el tope lo hace
  tardar semanas. Una escuela o un CGNAT de celular comparten IP: esos alumnos
  deben entrar con su cuenta, o se sube el valor en `[vars]`. Desde el
  2026-11-25, con cuenta se cuenta **además** por IP, en un contador propio
  (`RL_EXAM_LEVEL_START_PER_DAY_IP_UID`, 60): muchas cuentas desde un mismo
  equipo ya no suman 12 intentos cada una.
- **Examen incompleto (2026-11-25):** si al cerrar falta alguna pregunta,
  `/exam/finish` responde `{incomplete: true, answered, total, passed: false}`
  sin `score`, `percent`, `bySkill` ni `detail`, y no guarda nada. Antes,
  contestar una pregunta por destreza y cerrar decía, por `bySkill`, si cada
  respuesta era buena. La app siempre contesta todas antes de cerrar.
- **Dueño del intento:** `/exam/start` guarda el uid del idToken; `/exam/finish`
  solo guarda la nota si el idToken es de esa misma cuenta (`why:
  "anonymous_start"` / `"not_owner"` si no). Desde 2026-11-30, si el intento
  se abrió con sesión, `/exam/answer` y `/exam/finish` **exigen** el idToken
  de esa cuenta (`401 auth` sin token, `403 not_owner` con otro); el uid se
  cachea por SHA-256 del token 5 min. Los intentos de invitado siguen igual.
  `leccion_app.js` debe mandar `idToken` también en `answer`.
- **Turnstile en `/exam/start` (2026-11-30):** `turnstileToken` en el cuerpo
  (invitados también), antes de Identity Toolkit y del tope diario.

### Exámenes de curso (`exam.html`, `course_exam.js`, 2026-11-30)

Antes `exam.html` leía `exams/{id}` de Firestore **con** `q.answer` y escribía
su propia nota. Ahora:

- `POST /exam/course/start {examId, turnstileToken, idToken}` → `{attemptId,
  total, exam}`: Turnstile, sesión verificada (obligatoria aunque el contrato
  la marque opcional: `exams/{id}` nunca fue público) y la misma regla que
  `exams/{id}` (`bookAllowed`). El Worker lee el examen con `FIREBASE_SA`,
  guarda la clave en el Durable Object del intento (`EXAM_ATTEMPTS`, clave
  `"c"`, sin migración nueva) y manda el examen sin `answer`.
- `POST /exam/course/finish {attemptId, answers, idToken, alias?}` →
  `{score, total, percent, passed, threshold, level, bySection, saved}`. Solo
  el dueño. Escribe `exam_results` (`examType: "exam"`, `examId:
  "exam:<id>"`, `gradedBy: "worker"`) con nombre fijo por intento: repetir el
  finish no duplica y reintenta si falló. No devuelve qué opción era la
  correcta ni ✓/✗ por pregunta (con eso la clave salía en 2-3 intentos).
- Límites: `RL_COURSE_START_PER_MIN` 6 / `_PER_DAY` 120 por IP,
  `RL_COURSE_START_PER_DAY_UID` 10 por cuenta, `RL_COURSE_FINISH_PER_*` 10/200.
- Local: `EXAM_DEV=1` sin `FIREBASE_SA` lee el examen de `COURSE_DEV_EXAMS`
  (JSON `{id: examen}`) y el permiso de `BOOK_DEV_ACCESS`; no escribe.
- **Orden de despliegue:** ver «Orden de despliegue (remediación
  2026-11-30)» más abajo: primero el Worker, luego el sitio, y 1–2 días
  después las reglas y `EXAM_REQUIRE_OWNER`.

- **Fuente con claves (privada):** `_scripts/exams/vesper_*_exams.src.js`. Se
  editan ahí; nunca los `vesper_*_exams.js` de la raíz, que son generados.
- **Generar:** `node _scripts/exams/split_exams.js` escribe los dos archivos
  públicos y `worker/exam_keys.json` (fuera de git; `wrangler deploy` lo
  empaqueta y falla si no existe). Preflight (H) avisa si algo quedó viejo.
- **Versión:** sitio y Worker deben llevar la misma `VESPER_EXAM_VERSION`; si
  no, el examen pide recargar. Cada cambio de preguntas = generar, `wrangler
  deploy` y luego `git push`, en ese orden.

Despliegue (desde `worker/`, PowerShell):

```powershell
node ..\_scripts\exams\split_exams.js
Get-Content ..\_scripts\service_account.json -Raw | wrangler secret put FIREBASE_SA
wrangler deploy
```

`FIREBASE_SA` es el JSON de una cuenta de servicio con permiso de escribir en
Firestore. Lo ideal es una cuenta SOLO para esto (rol "Cloud Datastore User"),
no la de administración: si alguien la robara del Worker, no tendría más.

Pruebas: `wrangler dev` con `EXAM_DEV=1` en `worker/.dev.vars` (no escribe en
Firestore) y luego

```bash
node ../_scripts/exams/test_worker_exams.js --root ..
python ../_scripts/exams/e2e_exams.py --root .. exam:A1 boss:C1
```

## Seguridad

- La API key vive **solo** en el secreto del Worker. Nunca la pongas en el repo,
  en `chat.html`, ni en `wrangler.toml`.
- CORS restringido a tu dominio solo frena el uso desde navegadores ajenos; el
  saldo lo protegen los límites por IP, el tope global y Turnstile.
- Pon además un **límite de gasto mensual** en la consola de Anthropic
  (Settings → Limits): es la última red si algo falla aquí.
