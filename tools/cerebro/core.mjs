/* Cerebro de Vesper — núcleo puro (sin fs, sin red, sin dependencias).
 *
 * Lo comparten el servidor MCP local (tools/cerebro/mcp.mjs) y el Worker de la
 * web (worker/vesper-chat-proxy.js, vía worker/cerebro_web.json).
 *
 * Idea (inspirada en el "motor de memoria hebbiano" que Josue mostró, pero
 * escrita desde cero y a la medida de Vesper; no se copió código):
 *   1. Cada nota es una neurona. Sus términos (con peso tf-idf) son dendritas.
 *   2. Las conexiones salen de [[enlaces]] explícitos y de términos raros
 *      compartidos.
 *   3. Consultar = encender las neuronas que coinciden y dejar que la
 *      activación se propague 2 saltos; después inhibición lateral (solo
 *      sobreviven las k más fuertes).
 *   4. "Hebb": las notas que se activan juntas refuerzan su conexión
 *      (estado aprendido, aparte de las notas); con el tiempo todo decae un poco.
 */

const STOP = new Set(("el la los las un una unos unas de del al y o u e en a ante con por para que se su sus es son fue " +
  "ser esta este esto estos estas como mas pero sin sobre entre muy ya no si lo le les me mi te tu nos hay " +
  "the and for with that this from are was were has have had not but you your its into about when what which " +
  "will can all any").split(/\s+/));

export function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9$]+/)
    .filter((w) => w.length >= 3 && !STOP.has(w))
    .map(stem);
}

/* Raíz muy simple (plurales y -ando/-ar...) para que "alumnos"≈"alumno". */
function stem(w) {
  if (w.length > 4 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s")) return w.slice(0, -1);
  return w;
}

function bump(map, term, by) { map.set(term, (map.get(term) || 0) + by); }

/* docs: [{ id, title, description, body, links: [id], sem: [palabras], priv }]
 * Devuelve el grafo serializable (JSON). */
export function buildGraph(docs) {
  const nodes = [];
  const df = new Map();
  for (const d of docs) {
    const tf = new Map();
    for (const t of tokenize(d.title)) bump(tf, t, 4);
    for (const t of tokenize(d.id)) bump(tf, t, 3);
    for (const t of tokenize(d.description)) bump(tf, t, 3);
    for (const t of tokenize((d.sem || []).join(" "))) bump(tf, t, 5); // sinónimos: dendritas fuertes
    for (const t of tokenize(d.body)) bump(tf, t, 1);
    for (const t of tf.keys()) bump(df, t, 1);
    nodes.push({ id: d.id, title: d.title || d.id, description: d.description || "", priv: !!d.priv,
      links: (d.links || []).filter((l) => l !== d.id), tf, len: 0 });
  }
  const N = nodes.length || 1;
  const idf = (t) => Math.log(1 + N / (df.get(t) || 1));
  for (const n of nodes) {
    let norm = 0;
    n.w = {};
    for (const [t, c] of n.tf) {
      const w = (1 + Math.log(c)) * idf(t);
      n.w[t] = w; norm += w * w;
    }
    norm = Math.sqrt(norm) || 1;
    // se guardan solo los 40 términos más fuertes: grafo pequeño y rápido
    const top = Object.entries(n.w).sort((a, b) => b[1] - a[1]).slice(0, 40);
    n.w = {};
    for (const [t, w] of top) n.w[t] = +(w / norm).toFixed(4);
    delete n.tf; delete n.len;
  }
  // Aristas: enlaces explícitos (1.0) + similitud de términos (coseno >= 0.12, 5 vecinos)
  const byId = new Map(nodes.map((n, i) => [n.id, i]));
  const edges = new Map();
  const put = (a, b, w) => {
    if (a === b) return;
    const k = a < b ? a + "|" + b : b + "|" + a;
    edges.set(k, Math.max(edges.get(k) || 0, w));
  };
  for (const n of nodes) for (const l of n.links) if (byId.has(l)) put(n.id, l, 1);
  for (let i = 0; i < nodes.length; i++) {
    const sims = [];
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      let s = 0;
      for (const t in nodes[i].w) if (nodes[j].w[t]) s += nodes[i].w[t] * nodes[j].w[t];
      if (s >= 0.12) sims.push([nodes[j].id, s]);
    }
    sims.sort((a, b) => b[1] - a[1]);
    for (const [id, s] of sims.slice(0, 5)) put(nodes[i].id, id, +Math.min(0.8, s * 2).toFixed(3));
  }
  for (const n of nodes) delete n.links;
  return { v: 1, nodes, edges: Object.fromEntries(edges) };
}

/* Vecinos de un nodo: aristas base + aprendidas. */
function neighbors(graph, learned, id) {
  const out = [];
  const add = (k, w) => {
    const [a, b] = k.split("|");
    if (a === id) out.push([b, w]);
    else if (b === id) out.push([a, w]);
  };
  for (const k in graph.edges) if (k.includes(id)) add(k, graph.edges[k]);
  if (learned) for (const k in learned) if (k.includes(id)) add(k, learned[k]);
  return out;
}

/* Enciende la red. opts: { k=5, hops=2, decay=0.45, min=0.05, learned } */
export function activate(graph, query, opts = {}) {
  const k = opts.k || 5, hops = opts.hops == null ? 2 : opts.hops, decay = opts.decay || 0.45, min = opts.min || 0.05;
  const q = new Map();
  for (const t of tokenize(query)) bump(q, t, 1);
  if (!q.size) return [];
  const act = new Map(), via = new Map();
  for (const n of graph.nodes) {
    if (n.priv) continue; // cortafuegos de privacidad: las privadas nunca se encienden ni propagan
    let s = 0;
    for (const [t, c] of q) if (n.w[t]) s += n.w[t] * Math.min(c, 2);
    if (s > 0) act.set(n.id, s);
  }
  const seeds = new Set(act.keys());
  let frontier = new Map(act);
  const priv = new Set(graph.nodes.filter((n) => n.priv).map((n) => n.id));
  for (let h = 0; h < hops; h++) {
    const next = new Map();
    for (const [id, a] of frontier) {
      for (const [nb, w] of neighbors(graph, opts.learned, id)) {
        if (priv.has(nb)) continue;
        const add = a * w * decay;
        if (add < min * 0.2) continue;
        bump(next, nb, add);
        if (!seeds.has(nb) && !via.has(nb)) via.set(nb, id);
      }
    }
    for (const [id, a] of next) bump(act, id, a);
    frontier = next;
  }
  // inhibición lateral (k-WTA): solo las k más fuertes, y por encima del mínimo
  const ranked = [...act.entries()].sort((a, b) => b[1] - a[1]).slice(0, k);
  const top = ranked.length ? ranked[0][1] : 1;
  return ranked
    .map(([id, s]) => ({ id, score: +(s / top).toFixed(3), raw: +s.toFixed(3), direct: seeds.has(id), via: via.get(id) || null }))
    .filter((r) => r.raw >= min);
}

/* Refuerzo hebbiano: las notas que respondieron juntas se acercan.
 * Devuelve el estado aprendido actualizado. Pesos acotados a [0, 0.6]. */
export function reinforce(learned, ids, { eta = 0.08, cap = 0.6, decay = 0.995 } = {}) {
  const L = Object.assign({}, learned || {});
  for (const k in L) { L[k] = +(L[k] * decay).toFixed(4); if (L[k] < 0.01) delete L[k]; }
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i], b = ids[j];
      const k = a < b ? a + "|" + b : b + "|" + a;
      const w = L[k] || 0;
      L[k] = +Math.min(cap, w + eta * (cap - w)).toFixed(4);
    }
  }
  return L;
}
