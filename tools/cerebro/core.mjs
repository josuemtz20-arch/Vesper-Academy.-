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

const STOP_V1 = new Set(("el la los las un una unos unas de del al y o u e en a ante con por para que se su sus es son fue " +
  "ser esta este esto estos estas como mas pero sin sobre entre muy ya no si lo le les me mi te tu nos hay " +
  "the and for with that this from are was were has have had not but you your its into about when what which " +
  "will can all any").split(/\s+/));

/* v2 (2026-12-04): más palabras vacías es/en. Ojo: no meter palabras que el
 * dominio necesita (clase, nivel, hora, inglés…). */
const STOP = new Set([...STOP_V1, ...(
  "ella ellos ellas usted ustedes nosotros vosotros yo tu el ese esa eso esos esas aquel aquella aqui alli ahi " +
  "donde cuando cual cuales quien quienes cuanto cuanta cuantos cuantas porque pues tambien tampoco aun aunque " +
  "solo cada todo toda todos todas otro otra otros otras mismo misma algo alguien alguno alguna nada nadie " +
  "ser estar soy eres somos estoy esta estan estas estamos fui era eran sido siendo haber hemos han habia " +
  "tener tengo tiene tienen hacer hago hace hacen puedo puede pueden debo debe deben quiero quiere " +
  "muy mucho mucha muchos muchas poco poca pocos pocas mas menos tan tanto bien mal asi hasta desde hacia " +
  "segun durante mediante tras contra sea sean seria hay habra sera sus nuestro nuestra mio tuyo suyo " +
  "the a an of to in on at by is be been being am it he she they we them him her his hers our ours their theirs " +
  "my mine me us i do does did done doing so if or as than then there here these those who whom whose why how " +
  "would could should shall may might must also just very much many more most some such only own same too " +
  "again out off over under up down yes no nor each few other both what's it's i'm don't can't won't " +
  "please thanks hello hola gracias por favor"
).split(/\s+/)]);
/* Términos de 2 letras que sí importan (la «th», el final «-ed», «IA»). */
const KEEP2 = new Set(["th", "ed", "ia", "ai"]);

const fold = (text) => String(text || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/* Formato de términos v2: raíz es/en ligera + palabras vacías ampliadas.
 * Un grafo compilado con otra versión (graph.v) se consulta con su tokenizador:
 * así un worker/cerebro_web.json viejo sigue funcionando hasta recompilarlo. */
/* Palabras gramaticales (much, must, who, some, in…) que para un tutor de inglés
 * SÍ son el tema de la pregunta («much o many», «who o which»). Son palabras
 * vacías en el texto de las notas, pero se indexan desde el título, la
 * descripción y la línea sem:, y se leen en la consulta (con peso de GENERIC). */
const GRAMMAR = new Set(("much many some any must have has had who whom which that whose would could should " +
  "might may can will shall been being am is are was were do does did me my mine him her his hers us them " +
  "their theirs this these those what when where why how if than too very also just only every each either " +
  "neither both always never often usually sometimes since for ago yet already still in on at i").split(/\s+/));

export function tokenize(text, keepGrammar = false) {
  return fold(text)
    .split(/[^a-z0-9$]+/)
    .filter((w) => keepGrammar && GRAMMAR.has(w) ? true : (w.length >= 3 || KEEP2.has(w)) && !STOP.has(w))
    .map((w) => (keepGrammar && GRAMMAR.has(w) ? "g:" + w : stem(w)));
}
const isGeneric = (t) => GENERIC.has(t) || t.startsWith("g:");
/* ¿La pregunta habla DEL idioma («much o many», «diferencia entre…», «se dice…»)?
 * Solo entonces las palabras gramaticales cuentan para la confianza: en una frase
 * normal en inglés («can we practice…») son relleno. */
const META = /(^|[^a-z])(o|y|vs|or|cuando|cual|diferencia|difference|dice|significa|mean|means|correct|correcto|wrong|mal|bien|uso|usa|usar|use|grammar|gramatica)([^a-z]|$)/;

/* Tokenizador del formato v1 (antes del 2026-12-04), solo para grafos viejos. */
export function tokenizeV1(text) {
  return fold(text)
    .split(/[^a-z0-9$]+/)
    .filter((w) => w.length >= 3 && !STOP_V1.has(w))
    .map((w) => (w.length > 4 && w.endsWith("es") ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w));
}

/* Raíz ligera para español e inglés. Cada regla solo aplica si deja al menos
 * 3 letras, y las de plural/vocal final solo en palabras de 4-5+ letras: así
 * «gato», «time», «red» o «need» no se destruyen.
 *   alumnos/alumna → alumn · clases/clase/class → clas · publicar/publicado → public
 *   lecciones/lección → lec · correction/corrección → correc · studies → study
 *   speaking → speak · wanted → want · actually → actual · rápidamente → rapid */
const SUFFIX = [
  // inglés
  [/ies$/, "y"], [/ations?$/, ""], [/tions?$/, ""], [/ing$/, ""], [/ed$/, ""], [/ly$/, ""],
  // español, derivación
  [/amente$/, ""], [/mente$/, ""], [/idad(es)?$/, ""], [/ciones$/, ""], [/cion$/, ""],
  [/(ando|iendo)$/, ""], [/(ad|id)(o|a)s?$/, ""]
];
export function stem(w) {
  if (w.length <= 3 || /^[0-9$]+$/.test(w)) return w;
  for (const [re, rep] of SUFFIX) {
    const m = w.match(re);
    if (m && w.length - m[0].length + rep.length >= 3) { w = w.slice(0, m.index) + rep; break; }
  }
  if (w.length >= 4 && w.endsWith("s") && !w.endsWith("us")) w = w.slice(0, -1);   // plural (-s; -es → -e)
  if (w.length >= 5 && /[aei]r$/.test(w) && !/[aeiou]{2}r$/.test(w)) w = w.slice(0, -2); // infinitivo -ar/-er/-ir
  if (w.length >= 5 && /[aeo]$/.test(w)) w = w.slice(0, -1);                        // vocal final (género)
  if (w.length >= 4 && /([b-df-hj-np-tv-z])\1$/.test(w)) w = w.slice(0, -1);          // doble final: class→clas
  return w;
}

/* Equivalencias es↔en del dominio. Solo se usan al CONSULTAR (no al compilar),
 * con peso menor que la palabra escrita. Cada grupo se pasa por stem(). */
const SYN_GROUPS = [
  "examen exam test prueba quiz evaluacion",
  "alumno estudiante student pupil",
  "profesor maestro teacher tutor docente",
  "clase lesson leccion class sesion session",
  "libro book textbook",
  "video reel tiktok clip",
  "publicar push deploy desplegar subir publish",
  "precio costo cost price cuesta",
  "horario schedule hora time",
  "grupo group",
  "pronunciacion pronunciation pronounce pronunciar acento accent",
  "error mistake equivocacion",
  "corregir correct correction correccion",
  "gato cat",
  "voz voice audio",
  "imagen image foto photo picture",
  "regla rule",
  "ingles english",
  "espanol spanish castellano",
  "gramatica grammar",
  "vocabulario vocabulary vocab palabra word",
  "tarea homework",
  "nivel level",
  "duracion dura duran durar tarda long",
  "calificacion nota grade boleta",
  "pago payment pagar pay cobro",
  "amigo friend",
  "falso false",
  "online linea zoom meet videollamada virtual",
  "hablar speak conversacion conversation",
  "escuchar listen",
  "leer read lectura reading",
  "escribir write escritura writing",
  "archivo file",
  "carpeta folder",
  "celular movil mobile phone telefono",
  "pagina page sitio site web",
  "semana week",
  "ano year",
  "pregunta question"
].map((g) => [...new Set(g.split(" ").map((w) => stem(fold(w))))]);
const SYN = new Map();
for (const g of SYN_GROUPS) for (const t of g) {
  if (!SYN.has(t)) SYN.set(t, new Set());
  for (const u of g) if (u !== t) SYN.get(t).add(u);
}
export function synonyms(term) { return [...(SYN.get(term) || [])]; }

/* Palabras de conversación que solas no dicen de qué trata la pregunta
 * («quiero hablar de mi perro», «hola Vesper», «no entiendo nada»). Sí cuentan
 * poco para ordenar (peso 0.4, sin sinónimos) y para la confianza de `minTop`
 * solo si coinciden dos o más distintas («say y tell»). Ver activate. */
export const GENERIC = new Set(("hablar habla hablo hablamos decir dice digo dices usar uso use using used vesper " +
  "like today yesterday tomorrow hoy ayer manana significa significado mean means ayuda ayudame help " +
  "entiendo entender entiende understand quiero want need necesito saber sabes know favorito favorita favorite " +
  "comida food cosa thing gusta gustar love good bueno buena nuevo nueva new hacer make say tell speak talk ask").split(/\s+/).map((w) => stem(fold(w))));

/* Términos de una consulta con peso: lo escrito pesa 1; un sinónimo, 0.6. */
export function queryTerms(query, version = 2) {
  const q = new Map();
  if (version < 2) { for (const t of tokenizeV1(query)) bump(q, t, 1); return q; }
  const own = tokenize(query, true);
  for (const t of own) if (isGeneric(t)) q.set(t, 0.4); else bump(q, t, 1);
  for (const t of own) if (!isGeneric(t)) for (const u of synonyms(t)) if (!own.includes(u)) q.set(u, Math.max(q.get(u) || 0, 0.6));
  return q;
}

function bump(map, term, by) { map.set(term, (map.get(term) || 0) + by); }

/* docs: [{ id, title, description, body, links: [id], sem: [palabras], priv }]
 * Devuelve el grafo serializable (JSON). */
export function buildGraph(docs) {
  const nodes = [];
  const df = new Map();
  for (const d of docs) {
    const tf = new Map();
    for (const t of tokenize(d.title, true)) bump(tf, t, 4);
    for (const t of tokenize(d.id)) bump(tf, t, 3);
    for (const t of tokenize(d.description, true)) bump(tf, t, 3);
    for (const t of tokenize((d.sem || []).join(" "), true)) bump(tf, t, 5); // sinónimos: dendritas fuertes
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
  return { v: 2, nodes, edges: Object.fromEntries(edges) };
}

/* Vecinos de cada nodo: aristas base + aprendidas (por par, la más fuerte). */
function adjacency(graph, learned) {
  const adj = new Map();
  const add = (k, w) => {
    const [a, b] = k.split("|");
    for (const [x, y] of [[a, b], [b, a]]) {
      if (!adj.has(x)) adj.set(x, new Map());
      const m = adj.get(x);
      m.set(y, Math.max(m.get(y) || 0, w));
    }
  };
  for (const k in graph.edges) add(k, graph.edges[k]);
  if (learned) for (const k in learned) add(k, learned[k]);
  return adj;
}

/* Opciones con que el chat de la web (Worker) consulta el cerebro público.
 * El banco (bench.mjs --web) mide con estas mismas. */
export const WEB_OPTS = { k: 2, min: 0.12, minTop: 0.1 };

/* Enciende la red. opts (minTop: confianza absoluta mínima, ver abajo): { k=5, hops=2, decay=0.4, min=0.05, learned, agg="max" }
 * Propagación: cada vecino recibe la MÁS FUERTE de las activaciones que le llegan
 * (agg "max"); con "sum" (el modo original) las notas-centro muy conectadas
 * juntaban activación de decenas de semillas débiles y tapaban la coincidencia
 * directa (bench privado: Hit@1 0.29 con "sum" vs 0.71 con "max"). */
export function activate(graph, query, opts = {}) {
  const k = opts.k || 5, hops = opts.hops == null ? 2 : opts.hops, decay = opts.decay || 0.4, min = opts.min || 0.05;
  const q = queryTerms(query, graph.v || 1);
  if (!q.size) return [];
  const act = new Map(), via = new Map(), viaW = new Map();
  for (const n of graph.nodes) {
    if (n.priv) continue; // cortafuegos de privacidad: las privadas nunca se encienden ni propagan
    let s = 0;
    for (const [t, c] of q) if (n.w[t]) s += n.w[t] * Math.min(c, 2);
    if (s > 0) act.set(n.id, s);
  }
  const seeds = new Set(act.keys());
  let frontier = new Map(act);
  const priv = new Set(graph.nodes.filter((n) => n.priv).map((n) => n.id));
  const adj = adjacency(graph, opts.learned);
  for (let h = 0; h < hops; h++) {
    const next = new Map();
    for (const [id, a] of frontier) {
      for (const [nb, w] of adj.get(id) || []) {
        if (priv.has(nb)) continue;
        const add = a * w * decay;
        if (add < min * 0.2) continue;
        if (opts.agg === "sum") bump(next, nb, add);
        else next.set(nb, Math.max(next.get(nb) || 0, add));
        if (!seeds.has(nb) && add > (viaW.get(nb) || 0)) { via.set(nb, id); viaW.set(nb, add); } // el porqué: la fuente más fuerte
      }
    }
    for (const [id, a] of next) bump(act, id, a);
    frontier = next;
  }
  // inhibición lateral (k-WTA): solo las k más fuertes, y por encima del mínimo
  const ranked = [...act.entries()].sort((a, b) => b[1] - a[1]).slice(0, k);
  /* Confianza absoluta: el puntaje de abajo se normaliza (el mejor siempre vale
   * 1), así que sin esto cualquier coincidencia débil entra. Con `minTop`, la nota
   * que saldría primero debe sumar ese puntaje en términos propios (no GENERIC;
   * las gramaticales solo si la pregunta habla del idioma, ver META). */
  if (opts.minTop && ranked.length) {
    const meta = META.test(fold(query));
    const n = graph.nodes.find((x) => x.id === ranked[0][0]);
    let s = 0, gs = 0, gn = 0;
    for (const [t, c] of q) if (n.w[t]) {
      if (t.startsWith("g:") && !meta) continue;
      if (isGeneric(t)) { gs += n.w[t] * c; gn++; } else s += n.w[t] * Math.min(c, 2);
    }
    if (gn >= 2) s += gs;
    if (s < opts.minTop) return [];
  }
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

/* Coseno entre dos nodos compilados (vectores de términos w). */
export function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (const t in a.w) { na += a.w[t] * a.w[t]; if (b.w[t]) dot += a.w[t] * b.w[t]; }
  for (const t in b.w) nb += b.w[t] * b.w[t];
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/* Camino más fuerte entre dos notas (Dijkstra con costo -log(w): el camino que
 * maximiza el producto de pesos). Nunca pasa por notas privadas ni empieza o
 * termina en una. Devuelve { path, steps: [{ from, to, w }], strength } o null. */
export function bridge(graph, a, b, learned) {
  const priv = new Set(graph.nodes.filter((n) => n.priv).map((n) => n.id));
  const ids = new Set(graph.nodes.map((n) => n.id));
  if (!ids.has(a) || !ids.has(b) || priv.has(a) || priv.has(b)) return null;
  if (a === b) return { path: [a], steps: [], strength: 1 };
  const adj = adjacency(graph, learned);
  const dist = new Map([[a, 0]]), prev = new Map(), done = new Set();
  while (true) {
    let u = null, du = Infinity;
    for (const [id, d] of dist) if (!done.has(id) && d < du) { u = id; du = d; }
    if (u === null || u === b) break;
    done.add(u);
    for (const [v, w] of adj.get(u) || []) {
      if (priv.has(v) || done.has(v) || !(w > 0)) continue;
      const nd = du - Math.log(Math.min(1, w));
      if (nd < (dist.has(v) ? dist.get(v) : Infinity)) { dist.set(v, nd); prev.set(v, u); }
    }
  }
  if (!dist.has(b)) return null;
  const path = [b];
  while (path[0] !== a) path.unshift(prev.get(path[0]));
  const steps = path.slice(1).map((to, i) => ({ from: path[i], to, w: +adj.get(path[i]).get(to).toFixed(3) }));
  return { path, steps, strength: +Math.exp(-dist.get(b)).toFixed(4) };
}

const words = (s) => fold(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP.has(w)).map(stem);
function jaccard(x, y) {
  const A = new Set(x), B = new Set(y);
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return A.size + B.size - inter ? inter / (A.size + B.size - inter) : 0;
}

/* Revisión de salud de las notas. docs: los mismos que recibió buildGraph.
 * opts: { includePrivate=false, dupCos=0.8, dupDesc=0.8, minDesc=25 }
 * Devuelve { huerfanas: [id], rotos: [{ id, link }], duplicados: [{ a, b, cos, motivo }],
 *            debiles: [{ id, description }] }. Por defecto ignora las privadas. */
export function lint(docs, graph, opts = {}) {
  const { includePrivate = false, dupCos = 0.8, dupDesc = 0.8, minDesc = 25 } = opts;
  const show = (d) => d && (includePrivate || !d.priv);
  const ids = new Set(docs.map((d) => d.id));
  const linked = new Set();
  for (const k in graph.edges) for (const id of k.split("|")) linked.add(id);
  const out = { huerfanas: [], rotos: [], duplicados: [], debiles: [] };
  for (const d of docs) {
    if (!show(d)) continue;
    if (!linked.has(d.id)) out.huerfanas.push(d.id);
    for (const raw of d.links || []) {
      const link = String(raw).split("|")[0].trim();
      if (link && !ids.has(link)) out.rotos.push({ id: d.id, link });
    }
    const desc = String(d.description || "").trim();
    if (desc.length < minDesc) out.debiles.push({ id: d.id, description: desc });
  }
  const nodes = graph.nodes.filter((n) => show(docs.find((d) => d.id === n.id)));
  const descOf = new Map(docs.map((d) => [d.id, words(d.description)]));
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      const cos = cosine(a, b);
      const da = descOf.get(a.id) || [], db = descOf.get(b.id) || [];
      const dj = da.length >= 3 && db.length >= 3 ? jaccard(da, db) : 0;
      if (cos >= dupCos) out.duplicados.push({ a: a.id, b: b.id, cos: +cos.toFixed(3), motivo: "términos casi iguales" });
      else if (dj >= dupDesc) out.duplicados.push({ a: a.id, b: b.id, cos: +cos.toFixed(3), motivo: "descripciones casi iguales" });
    }
  }
  out.duplicados.sort((x, y) => y.cos - x.cos);
  return out;
}

/* PROPONE pares de notas que quizá convenga fusionar (no cambia nada).
 * Candidatas: coseno >= min, o nombres parecidos (>= la mitad de las palabras del
 * id en común, sin contar "vesper") con coseno >= minName.
 * opts: { min=0.4, minName=0.15, limit=20, includePrivate=false }. Sugiere conservar
 * la nota con más conexiones. Devuelve [{ a, b, cos, motivo, shared: [términos], keep }]. */
export function consolidate(graph, opts = {}) {
  const { min = 0.4, minName = 0.15, limit = 20, includePrivate = false } = opts;
  const idWords = (id) => words(id.replace(/^repo:/, "")).filter((w) => w !== "vesp");
  const nodes = graph.nodes.filter((n) => includePrivate || !n.priv);
  const deg = new Map();
  for (const k in graph.edges) for (const id of k.split("|")) deg.set(id, (deg.get(id) || 0) + 1);
  const out = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      const cos = cosine(a, b);
      const byName = cos >= minName && jaccard(idWords(a.id), idWords(b.id)) >= 0.5;
      if (cos < min && !byName) continue;
      const shared = Object.keys(a.w).filter((t) => b.w[t]).sort((x, y) => a.w[y] * b.w[y] - a.w[x] * b.w[x]).slice(0, 6);
      const keep = (deg.get(a.id) || 0) >= (deg.get(b.id) || 0) ? a.id : b.id;
      out.push({ a: a.id, b: b.id, cos: +cos.toFixed(3), motivo: cos >= min ? "contenido parecido" : "nombres parecidos", shared, keep });
    }
  }
  return out.sort((x, y) => y.cos - x.cos).slice(0, limit);
}
