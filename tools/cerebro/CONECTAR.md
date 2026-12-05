# Conectar el cerebro a una IA

El cerebro es un servidor MCP local (`tools/cerebro/mcp.mjs`, solo Node, sin instalar nada).
Reemplaza `C:/ruta/al/repo` por la carpeta real del repo.

**Recomendación:** con IAs de terceros pon `CEREBRO_READONLY=1` (quita `remember`, nadie puede escribir notas).
Las notas con `private: true` nunca salen en `recall`/`related`.

## Probar el servidor a mano (lo único que probé de verdad)

```
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"t","version":"0"}}}' '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' | CEREBRO_READONLY=1 node tools/cerebro/mcp.mjs
```
Debe responder dos líneas JSON: `serverInfo` = `vesper-cerebro` y la lista con `recall`, `related`, `remember`, `brain_stats`.

## Claude Desktop
Edita `%APPDATA%\Claude\claude_desktop_config.json` y reinicia la app:
```json
{ "mcpServers": { "vesper-cerebro": {
  "command": "node",
  "args": ["C:/ruta/al/repo/tools/cerebro/mcp.mjs"],
  "env": { "CEREBRO_READONLY": "1" } } } }
```

## Claude Code
```
claude mcp add vesper-cerebro -e CEREBRO_READONLY=1 -- node C:/ruta/al/repo/tools/cerebro/mcp.mjs
```
O un `.mcp.json` en la raíz del proyecto:
```json
{ "mcpServers": { "vesper-cerebro": {
  "command": "node", "args": ["tools/cerebro/mcp.mjs"], "env": { "CEREBRO_READONLY": "1" } } } }
```
(Si `git status` no muestra `.mcp.json`, el `.gitignore` es una whitelist: añade `!/.mcp.json` solo si de verdad quieres versionarlo.)

## Cursor
`~/.cursor/mcp.json` (global) o `.cursor/mcp.json` (del proyecto), mismo formato `mcpServers` que Claude Desktop.

## Modo HTTP local (opcional)
Para clientes que hablan HTTP en vez de stdio:
```
CEREBRO_READONLY=1 node tools/cerebro/http.mjs
```
Escucha solo en `http://127.0.0.1:8765/mcp` (`CEREBRO_PORT` cambia el puerto). Pide `Authorization: Bearer <token>`;
usa `CEREBRO_TOKEN` o, si no hay, genera uno y lo imprime **una sola vez** en la terminal.
Rechaza peticiones con `Origin` de otras páginas (incluido `Origin: null`) y cuerpos de más de 64 KB.

Advertencias:
- Solo 127.0.0.1. No lo expongas con túneles (ngrok, cloudflared, port-forward): el cerebro tiene notas personales.
- El token no se comparte ni se pega en chats; es tuyo.
- Apágalo cuando no lo uses (Ctrl+C).

## Qué probé y qué no
- Probado: stdio con `initialize` + `tools/list` (comando de arriba); modo HTTP con `node --test tools/cerebro/http.test.mjs` (7 pruebas: 401, 200, Origin, 404, 413, solo 127.0.0.1, rechazo de otro host).
- NO probado en una app real: Claude Desktop, Claude Code (`claude` no está en el PATH de este entorno), Cursor. Los formatos de config son los documentados por esas apps; si alguno falla, revisa la ruta absoluta a `node` y a `mcp.mjs`.
