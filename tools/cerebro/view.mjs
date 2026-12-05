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
 * hoja inferior en celular) y datos incrustados sin innerHTML. */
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
let cat = "";
try { cat = "data:image/webp;base64," + fs.readFileSync(path.join(REPO, "assets", "images", "mascot", "vesper_cat_explaining.webp")).toString("base64"); } catch (_) {}
const modeLabel = web ? "Público · web" : "Privado · local";

fs.writeFileSync(out, `<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Cerebro de Vesper · ${web ? "público (web)" : "privado (local)"}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inria+Serif:ital,wght@0,400;0,700;1,400&family=Inter:wght@400;600&family=Caveat:wght@500&display=swap" rel="stylesheet">
<style>
:root{--night:#14122a;--ink:#1B1B2F;--dusk:#1f2342;--twi:#3a3a63;--gold:#C9A84C;--star:#f3e2ab;--on:rgba(245,242,235,.9);--soft:rgba(245,242,235,.62);--focus:#f3e2ab}
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:var(--ink);color:var(--on);font:14px/1.45 Inter,system-ui,sans-serif;overflow:hidden}
body{display:grid;grid-template-rows:auto 1fr;height:100dvh}
button{font:inherit;color:inherit;cursor:pointer}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
header{padding:10px 12px 8px;padding-top:max(10px,env(safe-area-inset-top));background:linear-gradient(180deg,var(--night),var(--ink));border-bottom:1px solid rgba(201,168,76,.25);display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;min-width:0}
.brand{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;min-width:0}
h1{font:700 20px/1.1 "Inria Serif",Georgia,serif;margin:0;color:var(--star);white-space:nowrap}
.mode{font:600 11px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:5px 8px;border-radius:999px;border:1px solid}
.mode.priv{color:#f0b9cf;border-color:rgba(221,138,169,.55);background:rgba(221,138,169,.12)}
.mode.web{color:#a9d2f5;border-color:rgba(90,166,224,.55);background:rgba(90,166,224,.12)}
#q{flex:1 1 260px;min-width:0;max-width:440px;height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--gold);background:var(--dusk);color:#fff;font-size:16px}
#q::placeholder{color:var(--soft)}
#info{color:var(--soft);font-size:12.5px}
.row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;width:100%}
.chip{min-height:36px;padding:6px 12px 6px 10px;border-radius:999px;border:1px solid var(--twi);background:transparent;display:inline-flex;align-items:center;gap:7px;font-size:13px;position:relative}
.chip::after{content:"";position:absolute;inset:-5px 0}/* área táctil de 44 px */
.chip .dot{width:10px;height:10px;border-radius:50%;background:var(--c)}
.chip[aria-pressed=true]{border-color:var(--c);background:color-mix(in srgb,var(--c) 16%,transparent)}
.chip[aria-pressed=false]{color:var(--soft)}.chip[aria-pressed=false] .dot{background:transparent;box-shadow:inset 0 0 0 1.5px var(--c)}
.chip .n{color:var(--soft);font-size:12px}
.seg{display:inline-flex;border:1px solid var(--twi);border-radius:10px;overflow:hidden}
.seg button{min-height:40px;padding:0 12px;border:0;background:transparent;font-size:13px}
.seg button+button{border-left:1px solid var(--twi)}
.seg button[aria-pressed=true]{background:var(--gold);color:var(--night);font-weight:600}
.zoom{display:inline-flex;gap:4px;margin-left:auto}
.zoom button{width:44px;height:40px;border-radius:10px;border:1px solid var(--twi);background:transparent;font-size:18px;line-height:1}
.lbl{color:var(--soft);font-size:12px;margin-right:2px}
main{position:relative;display:grid;grid-template-columns:1fr 340px;min-height:0}
#c{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#c.drag{cursor:grabbing}
aside{border-left:1px solid rgba(201,168,76,.22);background:var(--night);overflow:auto;padding:18px 18px 24px;min-height:0}
.grab{display:none}
aside h2{font:700 21px/1.2 "Inria Serif",Georgia,serif;margin:0 0 6px;color:var(--star);word-break:break-word;padding-right:44px}
aside h3{font:600 11px/1 Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--soft);margin:18px 0 8px}
.tag{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--soft)}
.tag .dot{width:9px;height:9px;border-radius:50%;background:var(--c)}
.desc{margin:10px 0 0;color:var(--on)}
#close{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:1px solid var(--twi);background:var(--dusk);font-size:20px;display:none}
aside.has-sel #close{display:block}
aside{position:relative}
ul.list{list-style:none;margin:0;padding:0;display:grid;gap:4px}
ul.list button{width:100%;min-height:44px;display:grid;grid-template-columns:10px 1fr auto;gap:10px;align-items:center;text-align:left;padding:6px 10px;border-radius:10px;border:1px solid transparent;background:rgba(255,255,255,.03)}
ul.list button:hover,ul.list button:focus-visible{border-color:rgba(201,168,76,.5);background:rgba(201,168,76,.08)}
ul.list .dot{width:10px;height:10px;border-radius:50%;background:var(--c)}
ul.list .name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ul.list .sub{display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--soft);margin-top:2px}
.w{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--soft);font-variant-numeric:tabular-nums}
.w i{display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.35)}
.w.l i{background:var(--gold)}
.kind{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;padding:2px 6px;border-radius:6px;border:1px solid var(--twi)}
.kind.l{border-color:rgba(201,168,76,.6);color:var(--star)}
.empty{display:grid;justify-items:center;text-align:center;gap:8px;padding-top:12px}
.empty img{width:120px;height:120px;object-fit:contain;filter:drop-shadow(0 6px 18px rgba(201,168,76,.25))}
.hand{font:500 22px/1.2 Caveat,"Segoe Print",cursive;color:var(--star);margin:0}
.muted{color:var(--soft);font-size:12.5px;margin:4px 0 0}
@media (max-width:760px){
 header{padding:8px 10px 6px}
 h1{font-size:18px}
 #q{flex-basis:100%;max-width:none;order:3}
 #info{order:2;font-size:11.5px}
 .row{order:4}
 .chip{min-height:34px;padding:5px 10px 5px 9px;font-size:12.5px}
 .lbl{display:none}
 .seg button{padding:0 9px}
 .zoom{gap:3px}
 main{grid-template-columns:1fr}
 aside{position:absolute;left:0;right:0;bottom:0;max-height:52%;border-left:0;border-top:1px solid rgba(201,168,76,.45);border-radius:18px 18px 0 0;box-shadow:0 -12px 32px rgba(0,0,0,.45);padding:6px 16px calc(18px + env(safe-area-inset-bottom));transform:translateY(calc(100% - 64px));transition:transform .25s ease}
 aside.open{transform:none}
 .grab{display:block;width:100%;height:44px;border:0;background:transparent;margin:0 0 4px;position:relative}
 .grab::before{content:"";position:absolute;left:50%;top:10px;width:40px;height:4px;margin-left:-20px;border-radius:2px;background:var(--twi)}
 .grab span{position:absolute;left:0;right:0;top:20px;font-size:12px;color:var(--soft)}
 #close{top:6px}
 .empty img{width:84px;height:84px}
}
@media (prefers-reduced-motion:reduce){aside{transition:none}}
</style>
<header>
 <div class="brand"><h1>Cerebro de Vesper</h1><span class="mode ${web ? "web" : "priv"}" title="${web ? "Lo que ve el chat de la web (worker/cerebro_web.json)" : "Tu memoria local; este archivo no sale de tu computadora"}">${modeLabel}</span></div>
 <span id="info"></span>
 <input id="q" type="search" placeholder="Pregúntale al cerebro…" aria-label="Buscar en el cerebro" autocomplete="off">
 <div class="row" id="types" role="group" aria-label="Tipos de nota"></div>
 <div class="row">
  <span class="lbl">Conexiones</span>
  <div class="seg" id="mode" role="group" aria-label="Conexiones">
   <button data-m="all" aria-pressed="true">Todas</button><button data-m="base" aria-pressed="false">Base</button><button data-m="learned" aria-pressed="false">Solo aprendidas</button>
  </div>
  <div class="zoom" role="group" aria-label="Zoom"><button id="zout" aria-label="Alejar">−</button><button id="zin" aria-label="Acercar">+</button><button id="zfit" aria-label="Volver a centrar">⟲</button></div>
 </div>
</header>
<main>
 <canvas id="c" aria-label="Grafo de notas: toca una nota para ver sus vecinos"></canvas>
 <aside id="panel" aria-live="polite"><button class="grab" id="grab" aria-label="Abrir o cerrar el panel"><span id="grabtxt"></span></button><button id="close" aria-label="Cerrar la nota">×</button><div id="body"></div></aside>
</main>
<script>
${core}
(()=>{ // aparte del núcleo: ningún nombre del visor pisa uno de core.mjs
let awake=0;function wake(){awake=Math.max(awake,90)}
const D=${safeJSON(data)};
const CAT=${safeJSON(cat)};
const COL={project:"#9a7fd0",feedback:"#e0834f",reference:"#5cc4a0",user:"#dd8aa9",otro:"#8a88a8",web:"#5aa6e0"};
const NAME={project:"Proyecto",feedback:"Lo que pide Josue",reference:"Referencia",user:"Josue",otro:"Otras",web:"Web"};
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const G={nodes:D.nodes.map(n=>({id:n.id,w:n.w,priv:false})),edges:{}};
const learned={};D.edges.forEach(e=>{const k=e[0]+"|"+e[1];(e[3]?learned:G.edges)[k]=e[2]});
const cv=$("#c"),cx=cv.getContext("2d");let W=1,H=1,DPR=1;
const cam={s:1,x:0,y:0};
function size(){const r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);DPR=Math.min(3,devicePixelRatio||1);cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);wake()}
size();addEventListener("resize",size);
const N=D.nodes.map((n,i)=>({id:n.id,d:n.d,t:n.t,x:W/2+Math.cos(i)*W/3*Math.random(),y:H/2+Math.sin(i)*H/3*Math.random(),vx:0,vy:0,deg:0}));
const ix=new Map(N.map((n,i)=>[n.id,i]));const E=D.edges.map(e=>[ix.get(e[0]),ix.get(e[1]),e[2],e[3]]);
E.forEach(e=>{N[e[0]].deg++;N[e[1]].deg++});
let act=new Map(),hover=null,sel=null,mode="all",results=[];
const on=new Set(N.map(n=>n.t));
const vis=n=>on.has(n.t);
const edgeOk=l=>mode==="all"||(mode==="learned"?l:!l);
const nl=Object.keys(learned).length;
$("#info").textContent=N.length+" notas · "+Object.keys(G.edges).length+" base · "+nl+" aprendidas";

// Chips por tipo (solo los tipos que existen)
const counts={};N.forEach(n=>counts[n.t]=(counts[n.t]||0)+1);
Object.keys(COL).filter(t=>counts[t]).forEach(t=>{const b=el("button","chip");b.style.setProperty("--c",COL[t]);b.setAttribute("aria-pressed","true");
 b.append(el("span","dot"),el("span",null,NAME[t]),el("span","n",String(counts[t])));
 b.onclick=()=>{on.has(t)?on.delete(t):on.add(t);b.setAttribute("aria-pressed",on.has(t));if(sel&&!vis(sel))sel=null;search();render()};$("#types").append(b)});
document.querySelectorAll("#mode button").forEach(b=>b.onclick=()=>{mode=b.dataset.m;document.querySelectorAll("#mode button").forEach(x=>x.setAttribute("aria-pressed",x===b));search();render()});

function search(){const q=$("#q").value;
 const g=mode==="learned"?{nodes:G.nodes,edges:{}}:G;
 const r=q.trim()?activate(g,q,{k:12,learned:mode==="base"?{}:learned}):[];
 results=r.filter(x=>vis(N[ix.get(x.id)])).slice(0,8);act=new Map(results.map(x=>[x.id,x]));wake()}
$("#q").addEventListener("input",()=>{search();if(results.length)sel=null;render()});

function nbrs(n){const i=ix.get(n.id),out=[];E.forEach(([a,b,w,l])=>{if(!edgeOk(l))return;const o=a===i?b:b===i?a:-1;if(o<0)return;out.push({n:N[o],w,l})});return out.sort((a,b)=>b.w-a.w)}
function row(n,sub,right){const li=el("li"),b=el("button");b.style.setProperty("--c",COL[n.t]);
 const nm=el("span","name");nm.append(el("span",null,n.id));if(sub){const s=el("span","sub");s.append(sub);nm.append(s)}b.append(el("span","dot"),nm,right||el("span"));
 b.onclick=()=>select(n);li.append(b);return li}
function render(){const body=$("#body"),p=$("#panel");body.replaceChildren();p.classList.toggle("has-sel",!!sel);
 if(sel){const tg=el("span","tag");tg.style.setProperty("--c",COL[sel.t]);tg.append(el("span","dot"),el("span",null,NAME[sel.t]));
  body.append(el("h2",null,sel.id),tg,el("p","desc",sel.d||"Sin descripción."));
  const nb=nbrs(sel),shown=nb.filter(x=>vis(x.n)),hid=nb.length-shown.length;
  body.append(el("h3",null,"Vecinos ("+shown.length+")"));
  if(!shown.length)body.append(el("p","muted",mode==="learned"?"Todavía no aprendió conexiones de esta nota.":"Sin vecinos con este filtro."));
  const ul=el("ul","list"),max=Math.max(...shown.map(x=>x.w),.01);
  shown.forEach(x=>{const r=el("span","w"+(x.l?" l":""));const bar=el("i");bar.style.width=Math.max(4,40*x.w/max)+"px";
   r.append(el("span","kind"+(x.l?" l":""),x.l?"aprendida":"base"),bar,el("span",null,x.w.toFixed(2)));ul.append(row(x.n,r))});
  body.append(ul);if(hid)body.append(el("p","muted",hid+" vecino"+(hid>1?"s":"")+" oculto"+(hid>1?"s":"")+" por el filtro de tipo."));
  $("#grabtxt").textContent=sel.id;
 }else if(results.length){body.append(el("h3",null,"Se encendieron "+results.length));const ul=el("ul","list");
  results.forEach(x=>{const n=N[ix.get(x.id)];ul.append(row(n,x.direct?"coincide":"vía "+x.via,el("span","w",Math.round(x.score*100)+"%")))});body.append(ul);
  $("#grabtxt").textContent=results.length+" notas encendidas";
 }else{const e=el("div","empty");if(CAT){const im=el("img");im.src=CAT;im.alt="Vesper";im.width=120;im.height=120;e.append(im)}
  e.append(el("p","hand",$("#q").value.trim()?"Nada se encendió con eso.":"Pregúntame algo o toca una nota."),
   el("p","muted","Arrastra para mover el mapa, pellizca o usa + y − para acercar. Las líneas doradas son conexiones aprendidas."));body.append(e);
  $("#grabtxt").textContent="Toca una nota";}
 p.classList.toggle("open",!!(sel||results.length)||p.classList.contains("pinned"));wake()}
function select(n){sel=n;$("#panel").classList.add("open");render();
 const sx=n.x*cam.s+cam.x,sy=n.y*cam.s+cam.y,mob=innerWidth<=760;const ty=mob?H*.22:H/2;
 // en celular la hoja inferior tapa hasta ~la mitad: la nota sube al tercio de arriba
 if(sx<40||sx>W-40||sy<40||sy>(mob?H*.4:H-40)){cam.x+=W/2-sx;cam.y+=ty-sy}wake()}
$("#close").onclick=()=>{sel=null;render()};
$("#grab").onclick=()=>{const p=$("#panel");p.classList.toggle("open");p.classList.toggle("pinned",p.classList.contains("open"))};
addEventListener("keydown",e=>{if(e.key==="Escape"){sel=null;render()}});

// Física (se duerme cuando se acomoda para no gastar batería)
function step(){let k=0;
 for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i],b=N[j];let dx=a.x-b.x,dy=a.y-b.y,d=dx*dx+dy*dy+.01;if(d<40000){const f=Math.min(.05,300/d/Math.sqrt(d));a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f}}
 E.forEach(([i,j,w])=>{const a=N[i],b=N[j],dx=b.x-a.x,dy=b.y-a.y,f=.0009*w;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f});
 N.forEach(n=>{if(n===drag.node){n.vx=n.vy=0;return}n.vx+=(W/2-n.x)*.0007;n.vy+=(H/2-n.y)*.0007;n.vx=Math.max(-6,Math.min(6,n.vx*.82));n.vy=Math.max(-6,Math.min(6,n.vy*.82));n.x+=n.vx;n.y+=n.vy;n.x=Math.max(20,Math.min(W-20,n.x));n.y=Math.max(20,Math.min(H-20,n.y));k+=n.vx*n.vx+n.vy*n.vy});
 return k/(N.length||1)}
const rad=n=>{const a=act.get(n.id);return 3+Math.min(8,n.deg*.6)+(a?a.score*8:0)};
function draw(){
 if(awake>0||drag.on){if(step()<.004)awake--;else awake=Math.max(awake,30)}
 cx.setTransform(DPR,0,0,DPR,0,0);cx.clearRect(0,0,W,H);cx.save();cx.translate(cam.x,cam.y);cx.scale(cam.s,cam.s);
 const near=new Set();if(sel)nbrs(sel).forEach(x=>near.add(x.n));
 E.forEach(([i,j,w,l])=>{const a=N[i],b=N[j];if(!vis(a)||!vis(b)||!edgeOk(l))return;
  const hot=(act.has(a.id)&&act.has(b.id))||(sel&&(a===sel||b===sel));
  cx.strokeStyle=l?(hot?"rgba(243,226,171,.95)":"rgba(201,168,76,.55)"):hot?"rgba(255,255,255,.75)":"rgba(255,255,255,.08)";
  cx.lineWidth=(hot?1.8:.6+w)/cam.s;cx.setLineDash(l?[4/cam.s,3/cam.s]:[]);cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()});
 cx.setLineDash([]);
 const dim=(act.size||sel)?n=>!(act.has(n.id)||n===sel||near.has(n)):()=>false;
 const labels=[];
 N.forEach(n=>{if(!vis(n))return;const a=act.get(n.id),r=rad(n);cx.globalAlpha=dim(n)?.22:1;cx.fillStyle=COL[n.t];cx.beginPath();cx.arc(n.x,n.y,r,0,7);cx.fill();
  if(a||n===sel){cx.lineWidth=(n===sel?3:2)/cam.s;cx.strokeStyle=n===sel?"#f3e2ab":"#C9A84C";cx.setLineDash(a&&!a.direct?[3/cam.s,2/cam.s]:[]);cx.beginPath();cx.arc(n.x,n.y,r+3/cam.s,0,7);cx.stroke();cx.setLineDash([])}
  cx.globalAlpha=1;if(a||n===sel||n===hover||near.has(n))labels.push([n,r])});
 cx.restore();
 cx.font="12px Inter,system-ui,sans-serif";cx.textBaseline="middle";
 labels.forEach(([n,r])=>{const x=n.x*cam.s+cam.x+r*cam.s+5,y=n.y*cam.s+cam.y;const tw=cx.measureText(n.id).width;
  cx.fillStyle="rgba(20,18,42,.78)";cx.fillRect(x-3,y-9,tw+6,18);cx.fillStyle=n===sel?"#f3e2ab":"#fff";cx.fillText(n.id,x,y)});
 requestAnimationFrame(draw)}

// Puntero: arrastrar el fondo mueve el mapa, arrastrar una nota la mueve, tocar selecciona, dos dedos = pellizcar
const pts=new Map(),drag={on:false,node:null,moved:0,sx:0,sy:0,pinch:0,cs:1,mid:null};
const world=(x,y)=>[(x-cam.x)/cam.s,(y-cam.y)/cam.s];
function hit(x,y,touch){const [wx,wy]=world(x,y);let best=null,bd=1e9;N.forEach(n=>{if(!vis(n))return;const d=Math.hypot(n.x-wx,n.y-wy)*cam.s;if(d<Math.max(rad(n)*cam.s+(touch?14:6),touch?22:10)&&d<bd){bd=d;best=n}});return best}
function zoomAt(f,x,y){const s=Math.max(.3,Math.min(5,cam.s*f));cam.x=x-(x-cam.x)*s/cam.s;cam.y=y-(y-cam.y)*s/cam.s;cam.s=s;wake()}
cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.offsetX,e.offsetY]);
 if(pts.size===2){const [a,b]=[...pts.values()];drag.pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);drag.cs=cam.s;drag.node=null;drag.moved=99;return}
 drag.on=true;drag.moved=0;drag.sx=e.offsetX;drag.sy=e.offsetY;drag.node=hit(e.offsetX,e.offsetY,e.pointerType!=="mouse");cv.classList.add("drag")});
cv.addEventListener("pointermove",e=>{
 if(!pts.has(e.pointerId)){if(e.pointerType==="mouse"){const h=hit(e.offsetX,e.offsetY,false);if(h!==hover){hover=h;cv.style.cursor=h?"pointer":""}}return}
 const prev=pts.get(e.pointerId);pts.set(e.pointerId,[e.offsetX,e.offsetY]);
 if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);zoomAt(drag.cs*d/drag.pinch/cam.s,(a[0]+b[0])/2,(a[1]+b[1])/2);return}
 const dx=e.offsetX-prev[0],dy=e.offsetY-prev[1];drag.moved+=Math.abs(dx)+Math.abs(dy);if(drag.moved<6)return;
 if(drag.node){const [wx,wy]=world(e.offsetX,e.offsetY);drag.node.x=wx;drag.node.y=wy;wake()}else{cam.x+=dx;cam.y+=dy}});
function up(e){if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);
 if(pts.size===0){if(drag.moved<6){const n=hit(e.offsetX,e.offsetY,e.pointerType!=="mouse");if(n)select(n);else if(sel){sel=null;render()}}
  drag.on=false;drag.node=null;cv.classList.remove("drag")}}
cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
cv.addEventListener("pointerleave",()=>{if(!pts.size)hover=null});
cv.addEventListener("wheel",e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY)},{passive:false});
$("#zin").onclick=()=>zoomAt(1.3,W/2,H/2);$("#zout").onclick=()=>zoomAt(1/1.3,W/2,H/2);$("#zfit").onclick=()=>{cam.s=1;cam.x=0;cam.y=0;wake()};
if(matchMedia("(hover:hover) and (pointer:fine)").matches)$("#q").focus();
for(let i=0;i<250;i++)step();render();draw();
window.__cerebro={N,select,cam,get sel(){return sel}};
})();
</script>`);
console.log("Visor:", out, "(" + nodes.length + " notas)");
