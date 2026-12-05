#!/usr/bin/env node
/* Visor del cerebro: genera un HTML local (un grafo que se acomoda solo) con
 * buscador que enciende las notas. Uso: node tools/cerebro/view.mjs [salida.html]
 * Por defecto escribe en la carpeta temporal (NO dentro del repo): trae los
 * títulos y descripciones de tu memoria privada. Solo títulos, nunca el cuerpo.
 * Con --web usa el cerebro público (worker/cerebro_web.json). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph } from "./core.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const web = args.includes("--web");
const out = args.find((a) => !a.startsWith("--")) || path.join(os.tmpdir(), web ? "cerebro-web.html" : "cerebro.html");

let graph, learned = {};
if (web) {
  graph = JSON.parse(fs.readFileSync(path.join(HERE, "..", "..", "worker", "cerebro_web.json"), "utf8"));
} else {
  const DIR = process.env.CEREBRO_DIR || path.join(os.homedir(), ".claude", "projects", "C--Users-josue-Vesper-book", "memory");
  const docs = [];
  for (const f of fs.readdirSync(DIR)) {
    if (!f.endsWith(".md") || f === "MEMORY.md") continue;
    const t = fs.readFileSync(path.join(DIR, f), "utf8");
    const m = t.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    const fm = m ? m[1] : "", body = m ? m[2] : t;
    const get = (k) => ((fm.match(new RegExp("^\\s*" + k + ":\\s*(.*)$", "m")) || [, ""])[1]).trim().replace(/^["']|["']$/g, "");
    docs.push({ id: get("name") || f.replace(/\.md$/, ""), title: get("name"), description: get("description"), body,
      links: [...body.matchAll(/\[\[([^\]]+)\]\]/g)].map((x) => x[1].trim()), priv: /^\s*private:\s*true\s*$/m.test(fm) });
  }
  graph = buildGraph(docs);
  try { learned = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".vesper-cerebro", "state.json"), "utf8")).learned || {}; } catch (_) {}
}
const nodes = graph.nodes.filter((n) => !n.priv).map((n) => ({ id: n.id, d: (n.description || "").slice(0, 160), w: n.w }));
const ids = new Set(nodes.map((n) => n.id));
const edges = Object.entries(graph.edges).map(([k, w]) => [...k.split("|"), w, 0]);
for (const [k, w] of Object.entries(learned)) edges.push([...k.split("|"), w, 1]);
const data = { nodes, edges: edges.filter((e) => ids.has(e[0]) && ids.has(e[1])) };
// activate() del núcleo, incrustado tal cual para que el visor use el mismo motor
const core = fs.readFileSync(path.join(HERE, "core.mjs"), "utf8").replace(/^export /gm, "");

fs.writeFileSync(out, `<!doctype html><meta charset="utf-8"><title>Cerebro de Vesper</title>
<style>
html,body{margin:0;height:100%;background:#1B1B2F;color:#eee;font:14px Inter,system-ui,sans-serif;overflow:hidden}
#bar{position:fixed;top:12px;left:12px;right:12px;display:flex;gap:10px;align-items:center;z-index:2}
#q{flex:1;max-width:420px;padding:9px 12px;border-radius:8px;border:1px solid #C9A84C;background:#25253d;color:#fff;font-size:15px}
#info{opacity:.8}#tip{position:fixed;bottom:14px;left:14px;right:14px;min-height:20px;color:#C9A84C}
h1{white-space:nowrap;font:600 18px "Inria Serif",Georgia,serif;margin:0;color:#C9A84C}
</style><div id="bar"><h1>Cerebro de Vesper</h1><input id="q" placeholder="Pregúntale al cerebro…" autofocus><span id="info"></span></div>
<canvas id="c"></canvas><div id="tip"></div>
<script>
${core}
const D=${JSON.stringify(data)};
const G={nodes:D.nodes.map(n=>({id:n.id,w:n.w,priv:false})),edges:{}};
const learned={};D.edges.forEach(e=>{const k=e[0]+"|"+e[1];(e[3]?learned:G.edges)[k]=e[2]});
const cv=document.getElementById("c"),cx=cv.getContext("2d");let W,H;
function size(){W=cv.width=innerWidth;H=cv.height=innerHeight}size();addEventListener("resize",size);
const N=D.nodes.map((n,i)=>({id:n.id,d:n.d,x:W/2+Math.cos(i)*W/3*Math.random(),y:H/2+Math.sin(i)*H/3*Math.random(),vx:0,vy:0,deg:0}));
const ix=new Map(N.map((n,i)=>[n.id,i]));const E=D.edges.map(e=>[ix.get(e[0]),ix.get(e[1]),e[2],e[3]]);
E.forEach(e=>{N[e[0]].deg++;N[e[1]].deg++});
let act=new Map(),hover=null;
document.getElementById("info").textContent=N.length+" notas · "+Object.keys(G.edges).length+" conexiones · "+Object.keys(learned).length+" aprendidas";
document.getElementById("q").oninput=e=>{const r=activate(G,e.target.value,{k:8,learned});act=new Map(r.map(x=>[x.id,x]));
 document.getElementById("tip").textContent=r.length?r.map(x=>x.id+(x.direct?"":" (vía "+x.via+")")).join("  ·  "):""};
function step(){
 for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i],b=N[j];let dx=a.x-b.x,dy=a.y-b.y,d=dx*dx+dy*dy+.01;if(d<40000){const f=Math.min(.05,300/d/Math.sqrt(d));a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f}}
 E.forEach(([i,j,w])=>{const a=N[i],b=N[j],dx=b.x-a.x,dy=b.y-a.y,f=.0009*w;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f});
 N.forEach(n=>{n.vx+=(W/2-n.x)*.0007;n.vy+=(H/2-n.y)*.0007;n.vx=Math.max(-6,Math.min(6,n.vx*.82));n.vy=Math.max(-6,Math.min(6,n.vy*.82));n.x+=n.vx;n.y+=n.vy;n.x=Math.max(20,Math.min(W-20,n.x));n.y=Math.max(50,Math.min(H-40,n.y))});
}
function draw(){step();cx.clearRect(0,0,W,H);
 E.forEach(([i,j,w,l])=>{const hot=act.has(N[i].id)&&act.has(N[j].id);cx.strokeStyle=l?"rgba(201,168,76,.55)":hot?"rgba(255,255,255,.7)":"rgba(255,255,255,.08)";cx.lineWidth=hot?1.6:.6+w;cx.beginPath();cx.moveTo(N[i].x,N[i].y);cx.lineTo(N[j].x,N[j].y);cx.stroke()});
 N.forEach(n=>{const a=act.get(n.id),r=3+Math.min(8,n.deg*.6)+(a?a.score*8:0);cx.fillStyle=a?(a.direct?"#C9A84C":"#ffe9a8"):"#6b6b92";cx.globalAlpha=act.size&&!a?.25:1;cx.beginPath();cx.arc(n.x,n.y,r,0,7);cx.fill();cx.globalAlpha=1;
  if(a||n===hover){cx.fillStyle="#fff";cx.font="12px Inter,sans-serif";cx.fillText(n.id,n.x+r+3,n.y+4)}});
 requestAnimationFrame(draw)}
cv.onmousemove=e=>{hover=N.find(n=>Math.hypot(n.x-e.offsetX,n.y-e.offsetY)<10)||null;if(hover&&!document.getElementById("q").value)document.getElementById("tip").textContent=hover.id+" — "+hover.d};
for(let i=0;i<250;i++)step();draw();
</script>`);
console.log("Visor:", out, "(" + nodes.length + " notas)");
