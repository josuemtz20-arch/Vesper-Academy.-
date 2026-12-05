#!/usr/bin/env node
/* Visor del cerebro: genera un HTML local (un grafo que se acomoda solo) con
 * buscador que enciende las notas. Uso: node tools/cerebro/view.mjs [salida.html]
 * Por defecto escribe en la carpeta temporal (NO dentro del repo): trae los
 * títulos y descripciones de tu memoria privada. Solo títulos, descripciones y los
 * términos (con raíz) más pesados de cada nota; nunca el texto del cuerpo.
 * Con --web usa el cerebro público (worker/cerebro_web.json).
 *
 * 2026-12-04: filtros por tipo de nota (metadata.type), conexiones base vs
 * aprendidas, panel de la nota con sus vecinos, táctil (pinch, arrastrar,
 * hoja inferior en celular) y datos incrustados sin innerHTML.
 *
 * 2026-12-05: «El cielo de Vesper» (arena, opción C): constelaciones con nombre, figura = árbol podado
 * de las conexiones más fuertes, y Vesper (vesper_cielo.webp) mirando la estrella más fuerte. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph } from "./core.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const args = process.argv.slice(2);
const web = args.includes("--web");
const out = path.resolve(args.find((a) => !a.startsWith("--")) || path.join(os.tmpdir(), web ? "cerebro-web.html" : "cerebro.html"));

// El privado trae títulos de la memoria: nunca dentro del repo (se podría subir).
const rel = path.relative(REPO, out);
if (!web && rel && !rel.startsWith("..") && !path.isAbsolute(rel)) {
  console.error("El visor privado no se escribe dentro del repo. Usa otra ruta (por defecto: la carpeta temporal).");
  process.exit(1);
}

let graph, learned = {};
const types = new Map(); // id -> tipo de nota
if (web) {
  graph = JSON.parse(fs.readFileSync(path.join(REPO, "worker", "cerebro_web.json"), "utf8"));
  for (const n of graph.nodes) types.set(n.id, "web");
} else {
  const DIR = process.env.CEREBRO_DIR || path.join(os.homedir(), ".claude", "projects", "C--Users-josue-Vesper-book", "memory");
  const docs = [];
  for (const f of fs.readdirSync(DIR)) {
    if (!f.endsWith(".md") || f === "MEMORY.md") continue;
    const t = fs.readFileSync(path.join(DIR, f), "utf8");
    const m = t.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    const fm = m ? m[1] : "", body = m ? m[2] : t;
    const get = (k) => ((fm.match(new RegExp("^\\s*" + k + ":\\s*(.*)$", "m")) || [, ""])[1]).trim().replace(/^["']|["']$/g, "");
    const id = get("name") || f.replace(/\.md$/, "");
    // metadata:\n  type: user|feedback|project|reference  (no confundir con node_type:)
    const ty = (fm.match(/^\s+type:\s*["']?([a-z]+)/m) || [])[1];
    types.set(id, ["user", "feedback", "project", "reference"].includes(ty) ? ty : "otro");
    docs.push({ id, title: get("name"), description: get("description"), body,
      links: [...body.matchAll(/\[\[([^\]]+)\]\]/g)].map((x) => x[1].trim()), priv: /^\s*private:\s*true\s*$/m.test(fm) });
  }
  graph = buildGraph(docs);
  try { learned = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".vesper-cerebro", "state.json"), "utf8")).learned || {}; } catch (_) {}
}
// Solo id, descripción corta, pesos de términos y tipo: el cuerpo de las notas nunca entra al HTML.
const nodes = graph.nodes.filter((n) => !n.priv).map((n) => ({ id: n.id, d: (n.description || "").slice(0, 160), w: n.w, t: types.get(n.id) || "otro" }));
const ids = new Set(nodes.map((n) => n.id));
const edges = Object.entries(graph.edges).map(([k, w]) => [...k.split("|"), w, 0]);
for (const [k, w] of Object.entries(learned)) edges.push([...k.split("|"), w, 1]);
const data = { nodes, edges: edges.filter((e) => ids.has(e[0]) && ids.has(e[1])), web };
// JSON seguro dentro de <script>: sin "<" literal no puede cerrar la etiqueta ni abrir "<!--".
const safeJSON = (v) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
// activate() del núcleo, incrustado tal cual para que el visor use el mismo motor
const core = fs.readFileSync(path.join(HERE, "core.mjs"), "utf8").replace(/^export /gm, "");
if (/<\/script|<!--/i.test(core)) { console.error("core.mjs contiene </script o <!--: no se puede incrustar."); process.exit(1); }
// 2026-12-05 «El cielo de Vesper» (opción C de la arena, elegida por Josue): las notas son estrellas en
// constelaciones (una por tipo en el privado; por conexiones en el público, donde todas son «web") y
// Vesper, el gato real de espaldas en un tejado, levanta la cabeza hacia la estrella más fuerte al buscar.
// El arte vive junto al visor (tools/cerebro/vesper_cielo.webp) para no depender de _scripts/.
let cat = "";
try { cat = "data:image/webp;base64," + fs.readFileSync(path.join(HERE, "vesper_cielo.webp")).toString("base64"); } catch (_) {}
const modeLabel = web ? "Público · web" : "Privado · local";

fs.writeFileSync(out, `<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Cerebro de Vesper · ${web ? "público (web)" : "privado (local)"}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inria+Serif:ital,wght@0,400;0,700;1,400&family=Inter:wght@400;600&family=Caveat:wght@500&display=swap" rel="stylesheet">
<style>
:root{--night:#14122a;--ink:#1B1B2F;--dusk:#1f2342;--twi:#3a3a63;--gold:#C9A84C;--star:#f3e2ab;--on:rgba(245,242,235,.9);--soft:rgba(245,242,235,.62);--focus:#f3e2ab}
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:var(--night);color:var(--on);font:14px/1.45 Inter,system-ui,sans-serif;overflow:hidden}
body{display:grid;grid-template-rows:auto minmax(0,1fr);height:100dvh}
button{font:inherit;color:inherit;cursor:pointer}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
header{padding:10px 12px 8px;padding-top:max(10px,env(safe-area-inset-top));background:var(--night);border-bottom:1px solid rgba(201,168,76,.22);display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;min-width:0}
.brand{display:flex;align-items:baseline;gap:10px;min-width:0}
h1{font:700 20px/1.1 "Inria Serif",Georgia,serif;margin:0;color:var(--star);white-space:nowrap}
h1 em{font-weight:400;font-style:italic;color:var(--on)}
.mode{font:600 11px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:5px 8px;border-radius:999px;border:1px solid;white-space:nowrap}
.mode.priv{color:#f0b9cf;border-color:rgba(221,138,169,.55);background:rgba(221,138,169,.12)}
.mode.web{color:#a9d2f5;border-color:rgba(90,166,224,.55);background:rgba(90,166,224,.12)}
#q{flex:1 1 260px;min-width:0;max-width:440px;height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--gold);background:var(--dusk);color:#fff;font-size:16px}
#q::placeholder{color:var(--soft)}
#info{color:var(--soft);font-size:12.5px}
.row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;width:100%;min-width:0}
/* Constelaciones: el chip lleva una estrellita de 4 puntas */
.chip{flex:none;min-height:36px;padding:6px 12px 6px 9px;border-radius:999px;border:1px solid var(--twi);background:transparent;display:inline-flex;align-items:center;gap:7px;font-size:13px;position:relative}
.chip::after{content:"";position:absolute;inset:-4px 0}/* área táctil de 44 px */
.st{display:inline-block;flex:none;width:12px;height:12px;background:var(--c);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}
.chip .nm{font:italic 400 14px/1 "Inria Serif",Georgia,serif;white-space:nowrap}
.chip[aria-pressed=true]{border-color:color-mix(in srgb,var(--c) 70%,transparent);background:color-mix(in srgb,var(--c) 12%,transparent)}
.chip[aria-pressed=false]{color:var(--soft)}.chip[aria-pressed=false] .st{opacity:.35}
.chip .n{color:var(--soft);font-size:12px}
.seg{display:inline-flex;border:1px solid var(--twi);border-radius:10px;overflow:hidden}
.seg button{min-height:44px;padding:0 12px;border:0;background:transparent;font-size:13px}
.seg button+button{border-left:1px solid var(--twi)}
.seg button[aria-pressed=true]{background:var(--gold);color:var(--night);font-weight:600}
.zoom{display:inline-flex;gap:4px;margin-left:auto}
.zoom button{width:44px;height:44px;border-radius:10px;border:1px solid var(--twi);background:transparent;font-size:18px;line-height:1}
.lbl{color:var(--soft);font-size:12px;margin-right:2px}
main{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 340px;grid-template-rows:minmax(0,1fr);min-height:0;overflow:hidden}
/* minmax(0,…) en filas y columnas: sin esto el tamaño del mapa de bits del lienzo (×DPR) estiraba la fila y el lienzo salía más alto que la pantalla */
#c{width:100%;height:100%;min-height:0;display:block;touch-action:none;cursor:grab}
#c.drag{cursor:grabbing}
aside{position:relative;border-left:1px solid rgba(201,168,76,.22);background:var(--night);overflow:auto;padding:18px 18px 24px;min-height:0}
.grab{display:none}
.ctlm{display:none}
aside h2{font:700 21px/1.2 "Inria Serif",Georgia,serif;margin:0 0 6px;color:var(--star);word-break:break-word;padding-right:44px}
aside h3{font:600 11px/1 Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--soft);margin:18px 0 8px}
.tag{display:inline-flex;align-items:center;gap:6px;font:italic 400 14px/1.2 "Inria Serif",Georgia,serif;color:var(--soft)}
.desc{margin:10px 0 0;color:var(--on)}
#close{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:1px solid var(--twi);background:var(--dusk);font-size:20px;display:none}
aside.has-sel #close{display:block}
ul.list{list-style:none;margin:0;padding:0;display:grid;gap:4px}
ul.list button{width:100%;min-height:44px;display:grid;grid-template-columns:12px 1fr auto;gap:10px;align-items:center;text-align:left;padding:6px 10px;border-radius:10px;border:1px solid transparent;background:rgba(255,255,255,.03)}
ul.list button:hover,ul.list button:focus-visible{border-color:rgba(201,168,76,.5);background:rgba(201,168,76,.08)}
ul.list .name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ul.list .sub{display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--soft);margin-top:2px}
.w{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--soft);font-variant-numeric:tabular-nums}
.w i{display:block;height:4px;border-radius:2px;background:rgba(243,226,171,.45)}
.w.l i{background:var(--gold)}
.kind{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;padding:2px 6px;border-radius:6px;border:1px solid var(--twi)}
.kind.l{border-color:rgba(201,168,76,.6);color:var(--star)}
.hand{font:500 24px/1.15 Caveat,"Segoe Print",cursive;color:var(--star);margin:0}
.muted{color:var(--soft);font-size:12.5px;margin:6px 0 0}
.legend{margin:16px 0 0;padding:12px 14px;border:1px solid rgba(243,226,171,.18);border-radius:14px;display:grid;gap:8px}
.legend p{margin:0;display:flex;gap:10px;align-items:center;font-size:12.5px;color:var(--soft)}
.legend b{font-weight:600;color:var(--on)}
.lg-on{--c:var(--gold);filter:drop-shadow(0 0 4px var(--gold))}
.lg-line{width:18px;height:0;flex:none;border-top:1px solid rgba(243,226,171,.6)}
.lg-line.l{border-top:1px dashed var(--gold)}
@media (max-width:760px){
 /* encabezado compacto: título y modo en una línea, buscador, constelaciones en una sola fila que se desliza, conexiones + zoom */
 header{padding:8px 10px 6px;gap:6px 8px}
 .brand{width:100%;justify-content:space-between;align-items:center}
 h1{font-size:18px}
 #info{display:none}
 #q{flex-basis:100%;max-width:none}
 #ctl{display:none}
 #types .zoom{margin-left:auto}#types #zin,#types #zout{display:none}/* en celular se acerca pellizcando */
 #panel .ctlm{display:flex;align-items:center;gap:8px;margin:0 0 6px}#panel .ctlm .lbl{display:inline}
 aside:not(.open) .ctlm{visibility:hidden}
 .chip{min-height:36px;padding:5px 10px 5px 8px;font-size:12.5px}
 .chip .nm{font-size:13.5px}
 .lbl{display:none}
 .seg button{padding:0 9px}
 .zoom{gap:3px}
 main{grid-template-columns:minmax(0,1fr)}
 aside{position:absolute;left:0;right:0;bottom:0;max-height:52%;border-left:0;border-top:1px solid rgba(201,168,76,.45);border-radius:18px 18px 0 0;box-shadow:0 -12px 32px rgba(0,0,0,.45);padding:6px 16px calc(18px + env(safe-area-inset-bottom));transform:translateY(calc(100% - 64px));transition:transform .25s ease}
 aside.open{transform:none}
 .grab{display:block;width:100%;height:44px;border:0;background:transparent;margin:0 0 4px;position:relative}
 .grab::before{content:"";position:absolute;left:50%;top:10px;width:40px;height:4px;margin-left:-20px;border-radius:2px;background:var(--twi)}
 .grab span{position:absolute;left:0;right:0;top:20px;font-size:12px;color:var(--soft)}
 #close{top:6px}
}
@media (prefers-reduced-motion:reduce){aside{transition:none}}
</style>
<header>
 <div class="brand"><h1>El cielo <em>de Vesper</em></h1><span class="mode ${web ? "web" : "priv"}" title="${web ? "Lo que ve el chat de la web (worker/cerebro_web.json)" : "Tu memoria local; este archivo no sale de tu computadora"}">${modeLabel}</span></div>
 <span id="info"></span>
 <input id="q" type="search" placeholder="¿Qué estrella buscamos?" aria-label="Buscar en el cerebro" autocomplete="off">
 <div class="row" id="types" role="group" aria-label="Constelaciones"></div>
 <div class="row" id="ctl">
  <span class="lbl">Conexiones</span>
  <div class="seg" id="mode" role="group" aria-label="Conexiones">
   <button data-m="all" aria-pressed="true">Todas</button><button data-m="base" aria-pressed="false">Base</button><button data-m="learned" aria-pressed="false">Aprendidas</button>
  </div>
  <div class="zoom" role="group" aria-label="Zoom"><button id="zout" aria-label="Alejar">−</button><button id="zin" aria-label="Acercar">+</button><button id="zfit" aria-label="Volver a centrar">⟲</button></div>
 </div>
</header>
<main>
 <canvas id="c" aria-label="Cielo de notas: cada nota es una estrella; toca una para ver sus vecinas"></canvas>
 <aside id="panel" aria-live="polite"><button class="grab" id="grab" aria-label="Abrir o cerrar el panel"><span id="grabtxt"></span></button><button id="close" aria-label="Cerrar la nota">×</button><div id="body"></div></aside>
</main>
<script>
${core}
(()=>{ // aparte del núcleo: ningún nombre del visor pisa uno de core.mjs
const D=${safeJSON(data)};
const CATSRC=${safeJSON(cat)};
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const star=c=>{const s=el("span","st");s.style.setProperty("--c",c);return s};

/* ---------- Constelaciones ---------- */
// Privado: una por tipo de nota. Público: todas son «web», así que salen de las conexiones base
// (modularidad codiciosa: junta grupos mientras sus aristas internas pesen más de lo esperado).
const TYPE_CONST={feedback:["La Pluma","Lo que pide Josue","#f0c49a"],project:["La Torre","Proyectos","#c7b6ef"],reference:["El Reloj de Arena","Referencias","#9fe0c8"],user:["El Farol","Josue","#f0b9cf"],otro:["Las Sueltas","Otras","#c9c7dc"]};
const WEB_NAMES=["El Reloj de Arena","La Linterna","El Tintero","La Llave","La Brújula","El Libro"];
const WEB_TINT=["#f3e2ab","#a9d2f5","#c7b6ef","#9fe0c8","#f0b9cf","#f0c49a"];
function groupsFor(){
 if(!D.web){const order=["feedback","project","reference","user","otro"].filter(t=>D.nodes.some(n=>n.t===t));
  const tmap=new Map(D.nodes.map(n=>[n.id,n.t]));
  return{of:id=>order.indexOf(tmap.get(id)),list:order.map(t=>({name:TYPE_CONST[t][0],sub:TYPE_CONST[t][1],col:TYPE_CONST[t][2]}))}}
 const ids=D.nodes.map(n=>n.id),base=D.edges.filter(e=>!e[3]),adj=new Map(ids.map(id=>[id,0])),deg=new Map(ids.map(id=>[id,0]));let m=0;
 base.forEach(([a,b,w])=>{adj.set(a,adj.get(a)+1);adj.set(b,adj.get(b)+1);deg.set(a,deg.get(a)+w);deg.set(b,deg.get(b)+w);m+=w});
 const lab=new Map(ids.map((id,i)=>[id,i]));
 const Q=()=>{const tot=new Map(),inn=new Map();ids.forEach(id=>tot.set(lab.get(id),(tot.get(lab.get(id))||0)+deg.get(id)));
  base.forEach(([a,b,w])=>{if(lab.get(a)===lab.get(b))inn.set(lab.get(a),(inn.get(lab.get(a))||0)+w)});let q=0;tot.forEach((t,c)=>{q+=(inn.get(c)||0)/m-(t/(2*m))**2});return q};
 for(;m;){const q0=Q();let best=1e-9,pair=null;const seenP=new Set();
  base.forEach(([a,b])=>{const x=lab.get(a),y=lab.get(b);if(x===y)return;const key=Math.min(x,y)+"|"+Math.max(x,y);if(seenP.has(key))return;seenP.add(key);
   const mv=ids.filter(id=>lab.get(id)===y);mv.forEach(id=>lab.set(id,x));const d=Q()-q0;mv.forEach(id=>lab.set(id,y));if(d>best){best=d;pair=[x,y]}});
  if(!pair)break;ids.forEach(id=>{if(lab.get(id)===pair[1])lab.set(id,pair[0])})}
 const cnt=new Map();lab.forEach(l=>cnt.set(l,(cnt.get(l)||0)+1));
 const keys=[...cnt].filter(([,c])=>c>1).sort((a,b)=>b[1]-a[1]).map(([l])=>l).slice(0,6);
 const list=keys.map((l,i)=>{const hub=ids.filter(id=>lab.get(id)===l).sort((a,b)=>adj.get(b)-adj.get(a))[0];return{name:WEB_NAMES[i],sub:"alrededor de «"+hub+"»",col:WEB_TINT[i]}});
 if(ids.some(id=>keys.indexOf(lab.get(id))<0))list.push({name:"Las Sueltas",sub:"sin conexiones fuertes",col:"#c9c7dc"});
 return{of:id=>{const k=keys.indexOf(lab.get(id));return k<0?list.length-1:k},list}}

/* ---------- Estado ---------- */
const G={nodes:D.nodes.map(n=>({id:n.id,w:n.w,priv:false})),edges:{},v:D.v||2};
const learned={};D.edges.forEach(e=>{const k=e[0]+"|"+e[1];(e[3]?learned:G.edges)[k]=e[2]});
const nl=Object.keys(learned).length;
const cv=$("#c"),cx=cv.getContext("2d");let W=1,H=1,DPR=1;
const cam={s:1,x:0,y:0};
const gr=groupsFor(),C=gr.list.map(c=>Object.assign(c,{n:0,cx:0,cy:0,ax:0,ay:0,r:40,top:0}));
const N=D.nodes.map((n,i)=>({id:n.id,d:n.d,t:n.t,g:gr.of(n.id),x:0,y:0,vx:0,vy:0,deg:0,ph:i*2.399}));
const ix=new Map(N.map((n,i)=>[n.id,i]));
const E=D.edges.map(e=>[ix.get(e[0]),ix.get(e[1]),e[2],e[3],0]);// [a,b,peso,aprendida,trazo 0|1 tallo|2 rama]
E.forEach(e=>{N[e[0]].deg++;N[e[1]].deg++});N.forEach(n=>C[n.g].n++);
let act=new Map(),results=[],hover=null,sel=null,awake=0,mode="all",LS=400;
const on=new Set(C.map((_,i)=>i));
const vis=n=>on.has(n.g);
const edgeOk=l=>mode==="all"||(mode==="learned"?l:!l);
const wake=()=>{awake=Math.max(awake,90)};

/* Figura de cada constelación: el árbol de sus conexiones más fuertes, como las figuras del cielo.
   Para que 85 estrellas no sean una maraña, el árbol se poda por las hojas hasta que la figura tenga
   como mucho 12 estrellas: esas se ven claras y unidas; las demás quedan como estrellas sueltas de
   su constelación y sus ramitas solo se ven al encenderse. Las otras conexiones, solo al encenderse. */
const FIG=12;
function figures(){E.forEach(e=>e[4]=0);const par=N.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
 [...E].filter(e=>edgeOk(e[3])&&N[e[0]].g===N[e[1]].g).sort((a,b)=>b[2]-a[2]).forEach(e=>{const a=f(e[0]),b=f(e[1]);if(a!==b){par[a]=b;e[4]=2}});
 const tree=E.filter(e=>e[4]),alive=new Set(tree.flatMap(e=>[e[0],e[1]]));
 for(let guard=0;guard<200;guard++){const cnt=new Map(),d=new Map();
  alive.forEach(i=>cnt.set(N[i].g,(cnt.get(N[i].g)||0)+1));
  tree.forEach(e=>{if(alive.has(e[0])&&alive.has(e[1])){d.set(e[0],(d.get(e[0])||0)+1);d.set(e[1],(d.get(e[1])||0)+1)}});
  // poda una hoja por constelación por vuelta (la de menos grado total): la figura se encoge parejo
  let changed=false;const done=new Set();
  [...alive].sort((a,b)=>N[a].deg-N[b].deg).forEach(i=>{const g=N[i].g;if(done.has(g)||cnt.get(g)<=FIG||(d.get(i)||0)>1)return;alive.delete(i);done.add(g);changed=true});
  if(!changed)break}
 N.forEach((n,i)=>n.fig=alive.has(i));
 tree.forEach(e=>{if(alive.has(e[0])&&alive.has(e[1]))e[4]=1})}

/* ---------- Escena: cielo, ciudad, tejado y Vesper (en coordenadas de pantalla) ---------- */
const cat=new Image();if(CATSRC)cat.src=CATSRC;
const CAT={w:228,h:505,eye:[39,123],neck:[112,192],cut:191};// medidas del arte (vesper_cielo.webp)
let S={dy:0},back,front;
function scene(){const mob=W<=760;
 const catH=Math.max(130,Math.min(280,H*(mob?.27:.36))),catW=catH*CAT.w/CAT.h;
 const ridge=H-(mob?64+Math.max(26,H*.07):Math.max(60,H*.14));
 const catX=W-catW*.5-(mob?16:Math.max(30,W*.05));
 S={dy:0,mob,catH,catW,ridge,catX,catTop:ridge-catH*.98,k:catH/CAT.h,sky:{x0:18,y0:28,x1:W-18,y1:ridge-catH*.25}};
 paintBack();paintFront()}
function layer(){const c=document.createElement("canvas");c.width=Math.round(W*DPR);c.height=Math.round(H*DPR);const g=c.getContext("2d");g.setTransform(DPR,0,0,DPR,0,0);return[c,g]}
function paintBack(){const[c,g]=layer();back=c;
 const sk=g.createLinearGradient(0,0,0,H);sk.addColorStop(0,"#0e0c1f");sk.addColorStop(.55,"#14122a");sk.addColorStop(.82,"#1f2342");sk.addColorStop(1,"#3a3a63");g.fillStyle=sk;g.fillRect(0,0,W,H);
 // brillo del atardecer detrás del tejado: de ahí sale la luz que recorta al gato
 const gl=g.createRadialGradient(S.catX-S.catW*.3,S.ridge,0,S.catX-S.catW*.3,S.ridge,Math.max(W,H)*.55);gl.addColorStop(0,"rgba(201,168,76,.26)");gl.addColorStop(.4,"rgba(201,168,76,.07)");gl.addColorStop(1,"rgba(201,168,76,0)");g.fillStyle=gl;g.fillRect(0,0,W,H);
 let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;// polvo de estrellas fijo (no son notas)
 for(let i=0;i<Math.round(W*H/2600);i++){const x=r()*W,y=r()*S.ridge,a=.08+r()*.32;g.fillStyle="rgba(245,242,235,"+a.toFixed(2)+")";g.fillRect(x,y,r()<.9?1:1.6,r()<.9?1:1.6)}
 // carta celeste grabada: arcos punteados que salen de la mirada de Vesper
 const ex=S.catX-S.catW*.32,ey=S.catTop+S.catH*.24;g.strokeStyle="rgba(243,226,171,.07)";g.lineWidth=1;g.setLineDash([2,6]);
 [.42,.7,1].forEach(f=>{g.beginPath();g.arc(ex,ey,Math.hypot(W,H)*f*.62,Math.PI*1.02,Math.PI*1.72);g.stroke()});g.setLineDash([]);
 s=29;let x=-10;g.fillStyle="#110f24";// ciudad lejana
 while(x<W){const bw=18+r()*38,bh=H*(.035+r()*.07);g.fillRect(x,S.ridge+12-bh,bw,bh+H);
  for(let wy=S.ridge+18-bh;wy<S.ridge+6;wy+=9)for(let wx=x+4;wx<x+bw-5;wx+=8)if(r()<.12){g.fillStyle="rgba(243,226,171,"+(.22+r()*.3).toFixed(2)+")";g.fillRect(wx,wy,3,4);g.fillStyle="#110f24"}
  x+=bw+2+r()*6}
 g.fillStyle="#0f0d20";g.fillRect(0,S.ridge+12,W,H)}
function paintFront(){const[c,g]=layer();front=c;
 const{ridge,catX,catW}=S,x0=catX-catW*(S.mob?1.7:2.2),x1=catX-catW*.95;
 g.fillStyle="#1a1830";g.beginPath();g.moveTo(x0-40,H+2);g.lineTo(x1,ridge);g.lineTo(W+4,ridge);g.lineTo(W+4,H+2);g.closePath();g.fill();// tejado
 g.save();g.clip();g.strokeStyle="rgba(243,226,171,.06)";g.lineWidth=1;
 for(let y=ridge+10;y<H;y+=11){g.beginPath();for(let x=x0-60;x<W+20;x+=14){g.moveTo(x,y);g.arc(x+7,y,7,Math.PI,0,true)}g.stroke()}
 g.restore();
 g.strokeStyle="rgba(243,226,171,.38)";g.lineWidth=1.4;g.beginPath();g.moveTo(x0-40,H+2);g.lineTo(x1,ridge);g.lineTo(W+4,ridge);g.stroke();
 const chX=Math.min(W-26,catX+catW*.95);if(chX>catX+catW*.62){const cw=Math.min(26,catW*.32),ch=S.catH*.26;// chimenea
  g.fillStyle="#1d1b35";g.fillRect(chX-cw/2,ridge-ch,cw,ch+1);g.fillStyle="#24223f";g.fillRect(chX-cw/2-3,ridge-ch-5,cw+6,6);
  g.strokeStyle="rgba(243,226,171,.25)";g.strokeRect(chX-cw/2-3+.5,ridge-ch-5+.5,cw+5,5)}
 const wx=x1+(catX-x1)*.15,wy=ridge+Math.min(46,(H-ridge)*.45);if(wy+14<H){g.fillStyle="rgba(243,226,171,.55)";g.fillRect(wx,wy,12,14);g.fillStyle="#1a1830";g.fillRect(wx+5.5,wy,1,14);g.fillRect(wx,wy+6.5,12,1)}}

/* Vesper: cuerpo fijo y cabeza que gira hacia la estrella más fuerte */
const look={rot:0,gx:0,gy:0,lit:0};
function targetPoint(t){
 if(sel&&vis(sel))return[sel.x*cam.s+cam.x,sel.y*cam.s+cam.y,1];
 if(results.length){const n=N[ix.get(results[0].id)];return[n.x*cam.s+cam.x,n.y*cam.s+cam.y,1]}
 const vc=C.filter((c,i)=>on.has(i)&&c.n);if(!vc.length)return null;const c=vc[RM?0:Math.floor(t/6500)%vc.length];// en reposo pasea la mirada
 return[c.cx*cam.s+cam.x,c.cy*cam.s+cam.y,0]}
function drawCat(t){if(!cat.complete||!cat.naturalWidth)return null;
 const{k,catX,catW}=S,oy=S.catTop+S.dy,ox=catX-catW/2;
 const tp=targetPoint(t),px=ox+CAT.neck[0]*k,py=oy+CAT.neck[1]*k;
 let rot=0,gx=0,gy=0,lit=0;
 if(tp){const dx=tp[0]-(ox+CAT.eye[0]*k),dy=tp[1]-(oy+CAT.eye[1]*k);
  // mira a la izquierda: levantar el hocico es girar en el sentido del reloj
  const elev=Math.atan2(-dy,Math.max(-dx,Math.abs(dy)*.15));rot=Math.max(-.06,Math.min(.32,elev*.32));
  const d=Math.hypot(dx,dy)||1;gx=dx/d;gy=dy/d;lit=tp[2]}
 const br=RM?0:Math.sin(t/1400)*.012,e=RM?1:.07;
 look.rot+=(rot+br-look.rot)*e;look.gx+=(gx-look.gx)*e;look.gy+=(gy-look.gy)*e;look.lit+=(lit-look.lit)*(RM?1:.05);
 cx.save();cx.shadowColor="rgba(243,226,171,.45)";cx.shadowBlur=14;
 cx.drawImage(cat,0,CAT.cut-4,CAT.w,CAT.h-CAT.cut+4,ox,oy+(CAT.cut-4)*k,catW,(CAT.h-CAT.cut+4)*k);
 cx.shadowBlur=0;cx.fillStyle="#25252d";cx.beginPath();cx.ellipse(px,py-4*k,40*k,16*k,0,0,7);cx.fill();// cuello: tapa la junta al girar
 cx.translate(px,py);cx.rotate(look.rot);cx.translate(-px,-py);
 cx.shadowBlur=14;cx.drawImage(cat,0,0,CAT.w,CAT.cut,ox,oy,catW,CAT.cut*k);cx.shadowBlur=0;
 const ex=ox+(CAT.eye[0]+look.gx*1.6)*k,ey=oy+(CAT.eye[1]+look.gy*6)*k;// brillo del ojo
 if(look.lit>.02){const g=cx.createRadialGradient(ex,ey,0,ex,ey,16*k*(1+look.lit));g.addColorStop(0,"rgba(243,226,171,"+(.55*look.lit).toFixed(3)+")");g.addColorStop(1,"rgba(243,226,171,0)");cx.fillStyle=g;cx.beginPath();cx.arc(ex,ey,16*k*(1+look.lit),0,7);cx.fill()}
 cx.fillStyle="rgba(255,250,232,.95)";cx.beginPath();cx.arc(ex,ey,Math.max(1.3,2.3*k),0,7);cx.fill();
 cx.restore();return tp}

/* ---------- Acomodo: cada constelación alrededor de su ancla ---------- */
function anchors(seed){const{x0,y0,x1,y1}=S.sky,w=x1-x0,h=y1-y0,K=C.length;
 const wide=[[.16,.3],[.42,.2],[.68,.28],[.24,.72],[.52,.62],[.8,.6],[.9,.22]],tall=[[.27,.16],[.72,.24],[.3,.46],[.72,.54],[.28,.78],[.66,.86],[.5,.32]];
 const sl=w>h*1.1?wide:tall;LS=Math.min(w,h);
 C.forEach((c,i)=>{const p=sl[i%sl.length];c.ax=x0+p[0]*w;c.ay=y0+p[1]*h;c.r=LS*(K>4?.13:.17)*Math.sqrt(Math.max(1,c.n)/6)+14});
 if(seed)N.forEach((n,i)=>{const c=C[n.g],a=i*2.399,rr=c.r*Math.sqrt((i%13+1)/13);n.x=c.ax+Math.cos(a)*rr;n.y=c.ay+Math.sin(a)*rr})}
function step(){let k=0;const{x0,y0,x1,y1}=S.sky,L0=LS*(N.length>60?.06:.11);
 for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i],b=N[j];let dx=a.x-b.x,dy=a.y-b.y,d=dx*dx+dy*dy+.01;const R=a.g===b.g?L0*L0*1.1:L0*L0*3;
  if(d<R){const f=(Math.sqrt(R/d)-1)*.04;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f}}
 E.forEach(([i,j,w,l,tr])=>{if(!tr)return;const a=N[i],b=N[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,f=(d-L0)/d*.012;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f});
 N.forEach(n=>{if(n===drag.node){n.vx=n.vy=0;return}const c=C[n.g],dx=c.ax-n.x,dy=c.ay-n.y,d=Math.hypot(dx,dy),pull=d>c.r?.012:.003;
  n.vx+=dx*pull;n.vy+=dy*pull;n.vx=Math.max(-5,Math.min(5,n.vx*.8));n.vy=Math.max(-5,Math.min(5,n.vy*.8));n.x+=n.vx;n.y+=n.vy;
  n.x=Math.max(x0,Math.min(x1,n.x));n.y=Math.max(y0,Math.min(y1,n.y));k+=n.vx*n.vx+n.vy*n.vy});
 C.forEach(c=>{c.cx=0;c.cy=0;c.top=1e9});N.forEach(n=>{const c=C[n.g];c.cx+=n.x;c.cy+=n.y;c.top=Math.min(c.top,n.y)});C.forEach(c=>{if(c.n){c.cx/=c.n;c.cy/=c.n}});
 return k/(N.length||1)}

/* ---------- Chips, búsqueda y panel ---------- */
$("#info").textContent=N.length+" estrellas · "+C.length+" constelaciones · "+Object.keys(G.edges).length+" base · "+nl+" aprendidas";
C.forEach((c,i)=>{const b=el("button","chip");b.style.setProperty("--c",c.col);b.setAttribute("aria-pressed","true");b.title=c.sub;
 b.append(el("span","st"),el("span","nm",c.name),el("span","n",String(c.n)));
 b.onclick=()=>{on.has(i)?on.delete(i):on.add(i);b.setAttribute("aria-pressed",on.has(i));if(sel&&!vis(sel))sel=null;search();render()};$("#types").append(b)});
document.querySelectorAll("#mode button").forEach(b=>b.onclick=()=>{mode=b.dataset.m;document.querySelectorAll("#mode button").forEach(x=>x.setAttribute("aria-pressed",x===b));figures();search();render()});
function search(){const q=$("#q").value;
 const g=mode==="learned"?{nodes:G.nodes,edges:{},v:G.v}:G;
 const r=q.trim()?activate(g,q,{k:12,learned:mode==="base"?{}:learned}):[];
 results=r.filter(x=>vis(N[ix.get(x.id)])).slice(0,8);act=new Map(results.map(x=>[x.id,x]));wake()}
$("#q").addEventListener("input",()=>{search();if(results.length)sel=null;render()});
function nbrs(n){const i=ix.get(n.id),out=[];E.forEach(([a,b,w,l])=>{if(!edgeOk(l))return;const o=a===i?b:b===i?a:-1;if(o>=0)out.push({n:N[o],w,l})});return out.sort((a,b)=>b.w-a.w)}
function row(n,sub,right){const li=el("li"),b=el("button");
 const nm=el("span","name");nm.append(el("span",null,n.id));if(sub){const s=el("span","sub");s.append(sub);nm.append(s)}b.append(star(C[n.g].col),nm,right||el("span"));
 b.onclick=()=>select(n);li.append(b);return li}
function render(){const body=$("#body"),p=$("#panel");body.replaceChildren();p.classList.toggle("has-sel",!!sel);
 if(sel){const c=C[sel.g],tg=el("span","tag");tg.append(star(c.col),el("span",null,"Constelación "+c.name+" · "+c.sub));
  body.append(el("h2",null,sel.id),tg,el("p","desc",sel.d||"Sin descripción."));
  const nb=nbrs(sel),shown=nb.filter(x=>vis(x.n)),hid=nb.length-shown.length;
  body.append(el("h3",null,"Estrellas vecinas ("+shown.length+")"));
  if(!shown.length)body.append(el("p","muted",mode==="learned"?"Todavía no aprendió conexiones de esta nota.":"Sin vecinas con este filtro."));
  const ul=el("ul","list"),max=Math.max(...shown.map(x=>x.w),.01);
  shown.forEach(x=>{const r=el("span","w"+(x.l?" l":"")),bar=el("i");bar.style.width=Math.max(4,40*x.w/max)+"px";
   r.append(el("span","kind"+(x.l?" l":""),x.l?"aprendida":"base"),el("span",null,x.n.g===sel.g?"misma constelación":C[x.n.g].name),bar,el("span",null,x.w.toFixed(2)));ul.append(row(x.n,r))});
  body.append(ul);if(hid)body.append(el("p","muted",hid+" vecina"+(hid>1?"s":"")+" en constelaciones apagadas."));
  $("#grabtxt").textContent=sel.id;
 }else if(results.length){body.append(el("h3",null,"Se encendieron "+results.length));const ul=el("ul","list");
  results.forEach(x=>{const n=N[ix.get(x.id)];ul.append(row(n,(x.direct?"coincide":"vía "+x.via)+" · "+C[n.g].name,el("span","w",Math.round(x.score*100)+"%")))});body.append(ul);
  $("#grabtxt").textContent=results.length+" estrellas encendidas";
 }else{
  body.append(el("p","hand",$("#q").value.trim()?"Nada brilla con eso. Prueba otra palabra.":"Cada nota es una estrella. Pregúntame y te digo cuál brilla."),
   el("p","muted",N.length+" estrellas en "+C.length+" constelaciones. Arrastra el cielo para moverlo; pellizca o usa + y − para acercar. Toca una estrella para ver sus vecinas."));
  const lg=el("div","legend"),mk=(a,b,c)=>{const p=el("p");p.append(a,b);if(c)p.append(c);return p};
  const sOn=star("#C9A84C");sOn.classList.add("lg-on");
  lg.append(mk(star("#f3e2ab"),el("span",null,"una nota")),mk(sOn,el("b",null,"encendida"),el("span",null,"por tu búsqueda")),
   mk(el("span","lg-line"),el("span",null,"la figura: sus conexiones más fuertes")),mk(el("span","lg-line l"),el("span",null,"conexión aprendida (con «Aprendidas»)")));
  body.append(lg);$("#grabtxt").textContent="Toca una estrella";}
 p.classList.toggle("open",!!(sel||results.length)||p.classList.contains("pinned"));wake()}
function select(n){sel=n;$("#panel").classList.add("open");render();
 const sx=n.x*cam.s+cam.x,sy=n.y*cam.s+cam.y,mob=innerWidth<=760;const ty=mob?H*.22:H/2;
 // en celular la hoja inferior tapa hasta ~la mitad: la estrella sube al tercio de arriba
 if(sx<40||sx>W-40||sy<40||sy>(mob?H*.4:H-40)){cam.x+=W/2-sx;cam.y+=ty-sy}wake()}
$("#close").onclick=()=>{sel=null;render()};
$("#grab").onclick=()=>{const p=$("#panel");p.classList.toggle("open");p.classList.toggle("pinned",p.classList.contains("open"))};
addEventListener("keydown",e=>{if(e.key==="Escape"){sel=null;render()}});

/* ---------- Dibujo ---------- */
const rad=n=>{const a=act.get(n.id);return (n.fig?1.8:1.1)+Math.min(2.4,n.deg*.25)+(a?1.5+a.score*2.5:0)};
const short=s=>s.length>22?s.slice(0,21)+"…":s;
function sparkle(x,y,r,a){cx.save();cx.globalAlpha=a;cx.strokeStyle="#f3e2ab";cx.lineWidth=1;cx.beginPath();cx.moveTo(x-r,y);cx.lineTo(x+r,y);cx.moveTo(x,y-r);cx.lineTo(x,y+r);cx.stroke();cx.restore()}
function draw(t){
 if(awake>0||drag.on){if(step()<.003)awake--;else awake=Math.max(awake,30)}
 cx.setTransform(1,0,0,1,0,0);cx.drawImage(back,0,0);cx.setTransform(DPR,0,0,DPR,0,0);
 const lit=act.size>0,quiet=lit||!!sel;
 cx.save();cx.translate(cam.x,cam.y);cx.scale(cam.s,cam.s);
 E.forEach(([i,j,w,l,tr])=>{const a=N[i],b=N[j];if(!vis(a)||!vis(b)||!edgeOk(l))return;
  const hot=(act.has(a.id)&&act.has(b.id))||(sel&&(a===sel||b===sel));
  if(!hot&&tr!==1&&!(l&&mode==="learned"))return;
  cx.strokeStyle=hot?(l?"rgba(243,226,171,.95)":"rgba(201,168,76,.9)"):l&&!tr?"rgba(201,168,76,.45)":quiet?"rgba(243,226,171,.08)":"rgba(243,226,171,.34)";
  cx.lineWidth=(hot?1.5:tr===1?.9:.7)/cam.s;cx.setLineDash(l?[4/cam.s,3/cam.s]:hot&&!tr?[3/cam.s,3/cam.s]:[]);cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()});
 cx.setLineDash([]);
 const near=new Set();if(sel)nbrs(sel).forEach(x=>near.add(x.n));
 N.forEach(n=>{if(!vis(n))return;const a=act.get(n.id),r=rad(n)/Math.sqrt(cam.s);
  const tw=(RM?1:.78+.22*Math.sin(t/900+n.ph))*(n.fig||a?1:.55),al=quiet&&!(a||n===sel||near.has(n))?.22:tw;
  const hr=(a?r*5:r*3);const g=cx.createRadialGradient(n.x,n.y,0,n.x,n.y,hr);
  g.addColorStop(0,a?"rgba(201,168,76,.55)":"rgba(243,226,171,.16)");g.addColorStop(1,"rgba(201,168,76,0)");
  cx.globalAlpha=al;cx.fillStyle=g;cx.beginPath();cx.arc(n.x,n.y,hr,0,7);cx.fill();
  cx.fillStyle=a?"#fff6d8":C[n.g].col;cx.beginPath();cx.arc(n.x,n.y,r,0,7);cx.fill();
  if(n===sel){cx.globalAlpha=1;cx.strokeStyle="#f3e2ab";cx.lineWidth=1.5/cam.s;cx.beginPath();cx.arc(n.x,n.y,r+5/cam.s,0,7);cx.stroke()}
  cx.globalAlpha=1});
 cx.restore();
 results.forEach((x,i)=>{const n=N[ix.get(x.id)];sparkle(n.x*cam.s+cam.x,n.y*cam.s+cam.y,(i?7:13)*(.6+.4*x.score),RM?1:.75+.25*Math.sin(t/500+i))});
 // nombres de constelación, como en una carta celeste
 cx.textAlign="center";cx.textBaseline="alphabetic";cx.font="italic 400 "+(S.mob?14:16)+"px 'Inria Serif',Georgia,serif";if("letterSpacing" in cx)cx.letterSpacing="1.5px";
 C.forEach((c,i)=>{if(!on.has(i)||!c.n)return;const any=results.some(x=>N[ix.get(x.id)].g===i)||(sel&&sel.g===i);
  cx.fillStyle=any?"rgba(243,226,171,.95)":quiet?"rgba(243,226,171,.3)":"rgba(243,226,171,.62)";
  cx.fillText(c.name,Math.max(70,Math.min(W-70,c.cx*cam.s+cam.x)),Math.max(16,c.top*cam.s+cam.y-14))});
 if("letterSpacing" in cx)cx.letterSpacing="0px";
 // en celular la hoja de abajo hace de caballete: Vesper sube y se asoma por encima de ella
 S.dy=0;if(S.mob){const top=$("#panel").getBoundingClientRect().top-cv.getBoundingClientRect().top;S.dy=Math.min(0,top+S.catH*.42-S.ridge)}
 cx.setTransform(1,0,0,1,0,Math.round(S.dy*DPR));cx.drawImage(front,0,0);cx.setTransform(DPR,0,0,DPR,0,0);
 const tp=drawCat(t);
 if(tp&&tp[2]&&look.lit>.3){const ex=S.catX-S.catW/2+CAT.eye[0]*S.k,ey=S.catTop+S.dy+CAT.eye[1]*S.k;
  cx.save();cx.globalAlpha=Math.min(.5,look.lit*.5);cx.strokeStyle="#C9A84C";cx.lineWidth=1;cx.setLineDash([2,7]);cx.beginPath();cx.moveTo(ex-6,ey-4);cx.lineTo(tp[0],tp[1]);cx.stroke();cx.restore()}
 const q=$("#q").value.trim(),say=sel?"Esa es «"+short(sel.id)+"».":results.length?"¡Ahí brilla «"+short(results[0].id)+"»!":q?"Nada brilla con eso…":"Mis notas son mis estrellas.";
 if(!S.dy){cx.font="500 "+(S.mob?19:22)+"px Caveat,'Segoe Print',cursive";cx.textAlign="right";cx.fillStyle="rgba(243,226,171,.92)";
 cx.fillText(say,S.catX-S.catW*(S.mob?.55:.7),S.catTop+S.catH*(S.mob?.06:.1))}// con la hoja abierta, el celular no tiene sitio para la frase
 // etiquetas: solo la seleccionada, la que está bajo el puntero y las encendidas, sin encimarse (tope 8)
 cx.font="12px Inter,system-ui,sans-serif";cx.textBaseline="middle";cx.textAlign="left";
 const want=[];if(sel&&vis(sel))want.push(sel);if(hover&&vis(hover)&&hover!==sel)want.push(hover);
 results.forEach(x=>{const n=N[ix.get(x.id)];if(want.indexOf(n)<0)want.push(n)});
 const boxes=[];let shown=0;
 want.forEach(n=>{if(shown>=8)return;const r=rad(n),tw=cx.measureText(n.id).width,sx=n.x*cam.s+cam.x,sy=n.y*cam.s+cam.y;
  for(const side of [1,-1]){const x=side>0?sx+r+8:sx-r-8-tw,b=[x-4,sy-9,tw+8,18];
   if(x<4||x+tw>W-4)continue;if(boxes.some(o=>b[0]<o[0]+o[2]&&o[0]<b[0]+b[2]&&b[1]<o[1]+o[3]&&o[1]<b[1]+b[3]))continue;
   boxes.push(b);shown++;cx.fillStyle="rgba(14,12,31,.82)";cx.fillRect(b[0],b[1],b[2],b[3]);
   cx.fillStyle=n===sel?"#f3e2ab":act.has(n.id)?"#fff6d8":"rgba(245,242,235,.92)";cx.fillText(n.id,x,sy);break}});
 requestAnimationFrame(draw)}

/* ---------- Puntero: arrastrar el cielo lo mueve, arrastrar una estrella la mueve, tocar selecciona, dos dedos = pellizcar ---------- */
const pts=new Map(),drag={on:false,node:null,moved:0,pinch:0,cs:1};
const world=(x,y)=>[(x-cam.x)/cam.s,(y-cam.y)/cam.s];
function hit(x,y,touch){if(y>S.ridge+S.dy)return null;const[wx,wy]=world(x,y);let best=null,bd=1e9;N.forEach(n=>{if(!vis(n))return;const d=Math.hypot(n.x-wx,n.y-wy)*cam.s;if(d<Math.max(rad(n)+(touch?16:8),touch?22:10)&&d<bd){bd=d;best=n}});return best}
function zoomAt(f,x,y){const s=Math.max(.4,Math.min(5,cam.s*f));cam.x=x-(x-cam.x)*s/cam.s;cam.y=y-(y-cam.y)*s/cam.s;cam.s=s;wake()}
cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.offsetX,e.offsetY]);
 if(pts.size===2){const[a,b]=[...pts.values()];drag.pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);drag.cs=cam.s;drag.node=null;drag.moved=99;return}
 drag.on=true;drag.moved=0;drag.node=hit(e.offsetX,e.offsetY,e.pointerType!=="mouse");cv.classList.add("drag")});
cv.addEventListener("pointermove",e=>{
 if(!pts.has(e.pointerId)){if(e.pointerType==="mouse"){const h=hit(e.offsetX,e.offsetY,false);if(h!==hover){hover=h;cv.style.cursor=h?"pointer":""}}return}
 const prev=pts.get(e.pointerId);pts.set(e.pointerId,[e.offsetX,e.offsetY]);
 if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);zoomAt(drag.cs*d/drag.pinch/cam.s,(a[0]+b[0])/2,(a[1]+b[1])/2);return}
 const dx=e.offsetX-prev[0],dy=e.offsetY-prev[1];drag.moved+=Math.abs(dx)+Math.abs(dy);if(drag.moved<6)return;
 if(drag.node){hover=drag.node;const[wx,wy]=world(e.offsetX,e.offsetY);drag.node.x=wx;drag.node.y=wy;wake()}else{cam.x+=dx;cam.y+=dy}});
function up(e){if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);
 if(pts.size===0){if(drag.moved<6){const n=hit(e.offsetX,e.offsetY,e.pointerType!=="mouse");if(n)select(n);else if(sel){sel=null;render()}}
  if(e.pointerType!=="mouse")hover=null;drag.on=false;drag.node=null;cv.classList.remove("drag")}}
cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
cv.addEventListener("pointerleave",()=>{if(!pts.size)hover=null});
cv.addEventListener("wheel",e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY)},{passive:false});
$("#zin").onclick=()=>zoomAt(1.3,W/2,H/2);$("#zout").onclick=()=>zoomAt(1/1.3,W/2,H/2);$("#zfit").onclick=()=>{cam.s=1;cam.x=0;cam.y=0;wake()};

// Celular: el selector de conexiones baja a la hoja y solo «volver a centrar» queda junto a las constelaciones (encabezado de 4 filas a 3)
const mq=matchMedia("(max-width:760px)"),ctlm=el("div","ctlm");$("#panel").insertBefore(ctlm,$("#body"));
function place(){if(mq.matches){ctlm.append(el("span","lbl","Conexiones"),$("#mode"));$("#types").append($(".zoom"))}else{$("#ctl").append($("#mode"),$(".zoom"));ctlm.replaceChildren()}}
mq.addEventListener("change",place);place();
// ResizeObserver y no solo resize: al cargar las fuentes el encabezado cambia de alto, y el lienzo con él
let ready=false;
function size(){const r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);DPR=Math.min(3,devicePixelRatio||1);cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);scene();if(ready){anchors(false);wake()}}
new ResizeObserver(size).observe(cv);size();
figures();anchors(true);for(let i=0;i<320;i++)step();ready=true;
if(matchMedia("(hover:hover) and (pointer:fine)").matches)$("#q").focus();
render();requestAnimationFrame(draw);
window.__cerebro={N,C,select,cam,get sel(){return sel},search:q=>{$("#q").value=q;$("#q").dispatchEvent(new Event("input"))}};
})();
</script>`);
console.log("Visor:", out, "(" + nodes.length + " notas)");
