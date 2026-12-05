# Cerebro de Vesper

Memoria con propagación hebbiana, sin dependencias (Node ≥ 22). Dos usos:

## 1. Servidor MCP local (para IAs que trabajan contigo)

`node tools/cerebro/view.mjs` genera un visor local del grafo (buscador que enciende notas; `--web` usa el cerebro público).

`node tools/cerebro/mcp.mjs` habla MCP por stdio. Lee tu memoria de Claude +
`CLAUDE.md` + `README.md` y expone `recall`, `related`, `remember`, `brain_stats`.

Conectar una IA con soporte MCP (Claude Desktop, Cursor, etc.):

```json
{ "mcpServers": { "vesper-cerebro": {
    "command": "node",
    "args": ["C:/Users/josue/Vesper/book/tools/cerebro/mcp.mjs"] } } }
```

- `CEREBRO_READONLY=1` quita `remember`. `CEREBRO_DIR` / `CEREBRO_STATE` cambian rutas.
- Una nota con `private: true` en el frontmatter nunca sale en `recall`/`related`.
- Las conexiones aprendidas (Hebb) viven en `~/.vesper-cerebro/state.json`, no en las notas.
- Solo es local: no abre ningún puerto.

## 2. Cerebro de la web (chat de Vesper)

Solo notas **públicas**, escritas a mano en `tools/cerebro/web/*.md`
(frontmatter `name`/`description`; una línea `sem: sinónimo, otro` ayuda a recuperar).
Compilar tras editarlas:

```
node tools/cerebro/build_web.mjs     # escribe worker/cerebro_web.json
```

El Worker (`brainContext` en `vesper-chat-proxy.js`) añade hasta 900 caracteres de las
notas más relevantes al último mensaje, solo en modo `tutor`. Para que se vea en vivo
hace falta `wrangler deploy` (con confirmación de Josue).
**Nunca** pongas en `web/` precios, reembolsos ni claves sin revisarlos: es texto que el
chat puede repetir a los alumnos.

## Cómo funciona
Cada nota es una neurona (términos tf-idf). Aristas: `[[enlaces]]` + términos compartidos.
Consulta → activación + 2 saltos + inhibición lateral (top-k). Lo que se activa junto
refuerza su arista (con tope y decaimiento). Tests: `node --test tools/cerebro/core.test.mjs`.
Inspirado en HebbMesh (AGPL); el código aquí es propio.
