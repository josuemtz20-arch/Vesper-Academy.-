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

- `CEREBRO_READONLY=1` quita `remember`, `update` y `forget` (recomendado para IAs de terceros: ver `CONECTAR.md`). `CEREBRO_DIR` / `CEREBRO_STATE` cambian rutas.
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
Huecos (2026-12-05): si un mensaje en modo tutor no encuentra nota, el Worker cuenta solo palabras
clave sueltas por semana (`gaps_core.mjs` → Durable Object `BrainGaps` en `worker/brain_gaps.js`; nunca la
frase, IP, usuario ni hora; 8 semanas). Reporte (términos con 3+ menciones, cubierto o HUECO):
`BRAIN_REPORT_TOKEN=… node tools/cerebro/gaps.mjs`. Sin el secreto (o con token malo) `/brain/gaps` responde como cualquier GET desconocido (405). Un mensaje con datos personales (nombre, dirección, correo…) no cuenta nada, y las palabras con mayúscula a media frase tampoco.
**Nunca** pongas en `web/` precios, reembolsos ni claves sin revisarlos: es texto que el
chat puede repetir a los alumnos.

## 3. Mantenimiento, calidad y otras IAs (2026-12-04)
- Herramientas MCP nuevas: `bridge(a,b)` (camino más fuerte entre dos notas), `recent(n)`,
  `lint()` (huérfanas, enlaces [[x]] rotos, posibles duplicados, descripciones de menos de 25 caracteres) y
  `consolidate()` (propone pares a fusionar; no cambia nada).
- `update(name, description?, body?, confirm)` y `forget(name, confirm)`: sin `confirm:true` solo muestran qué harían.
  `forget` no borra: mueve la nota a `.papelera/` y quita su línea de MEMORY.md. No tocan notas `private: true`
  ni `repo:*`; `CEREBRO_READONLY=1` las bloquea.
- Búsqueda: raíces es/en ligeras, más palabras vacías y sinónimos es↔en del dominio; la propagación toma la
  activación más fuerte (no la suma) para que las notas muy conectadas no tapen la respuesta directa.
  Tras cambiar `core.mjs`, recompila con `build_web.mjs` (un grafo v1 sigue funcionando).
- Banco de pruebas: `node tools/cerebro/bench.mjs --web` (consultas en `bench_web.json`) o sin `--web` para la
  memoria privada (consultas en `~/.vesper-cerebro/bench.json`, fuera del repo). Imprime Hit@1/3/5, MRR y fallos.
  `bench_web_reservado.json` es el banco que NO se usa para ajustar notas (escrito sin ver las `sem:`);
  `expect: null` = pregunta fuera de tema: con `WEB_OPTS` (las opciones del Worker) no debe salir nota.
- Confianza absoluta (`WEB_OPTS.minTop`): si la pregunta del alumno no trata de ninguna nota, el Worker no
  añade nada. Las palabras de conversación (`GENERIC`: hablar, say, tell, ayuda…) solas no cuentan.
- Otras IAs y modo HTTP solo-local (127.0.0.1 + token, no corre si no lo arrancas): ver `CONECTAR.md`.
- Visor: filtros por tipo, «base / aprendidas / todas», panel de vecinos, táctil (390 px). El privado se niega a
  escribirse dentro del repo.
- Adaptador de otro proveedor de modelo para el Worker (diseño, no conectado): `worker/MODEL_ADAPTER.md`.

## Cómo funciona
Cada nota es una neurona (términos tf-idf). Aristas: `[[enlaces]]` + términos compartidos.
Consulta → activación + 2 saltos + inhibición lateral (top-k). Lo que se activa junto
refuerza su arista (con tope y decaimiento). Tests: `node --test tools/cerebro/core.test.mjs`.
Inspirado en HebbMesh (AGPL); el código aquí es propio.
