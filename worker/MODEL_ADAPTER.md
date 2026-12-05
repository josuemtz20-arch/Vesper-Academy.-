# Adaptador de modelo (diseño, sin conectar)

`model_adapter.js` exporta `callModel({provider, model, system, messages, maxTokens, env})` y devuelve `{ text, usage }`.
Proveedores: `anthropic` (API Messages, `x-api-key` + `anthropic-version: 2023-06-01`, igual que `vesper-chat-proxy.js`) y
`openai` (Chat Completions con `OPENAI_BASE_URL` configurable). Nada lo importa todavía y no se ha desplegado.

## Cómo se conectaría
En el proxy, en vez del `fetch` directo a `ANTHROPIC_URL`, se llamaría `callModel(...)` con `provider` elegido por un
secreto/variable (`MODEL_PROVIDER`). Ojo: el proxy hoy usa **`stream: true`** y reenvía el stream al chat; este adaptador
es **sin streaming**. Para cambiarlo sin perder esa experiencia hay que añadir streaming (SSE de Anthropic y de OpenAI
tienen formatos distintos) o aceptar que la respuesta llegue completa. Eso es trabajo aparte.

## Secretos (los corre Josue, no un agente)
```
wrangler secret put OPENAI_API_KEY       # solo si se usa el proveedor openai
wrangler secret put OPENAI_BASE_URL      # opcional (o como var en wrangler.toml; no es secreto)
```
`ANTHROPIC_API_KEY` ya existe.

## Riesgos
- Cambiar de proveedor cambia calidad, tono y guardrails: el prompt de `vesper_persona.js` está afinado para Claude.
- Costo y privacidad: los mensajes de alumnos saldrían a otro proveedor; revisar su política y el aviso de privacidad.
- Sin streaming: respuestas más lentas de ver.
- Los errores del proveedor no se reenvían al cliente (se lanza `ModelError` sin cuerpo), igual que hoy.
- `OPENAI_BASE_URL` debe ser https; no tomarlo nunca de datos del usuario.
- Este `.md` y `worker/` quedan fuera del sitio (`.github/pages_filter.sh` excluye `worker/`).
