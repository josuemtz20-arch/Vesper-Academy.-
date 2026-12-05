/* ============================================================
 * vesper_aprende_pizarron.js — la pantalla «Aprende» como pizarrón con
 * las patas de Vesper (arena 2026-12-04, ronda 3, opción B).
 *
 * Módulo lazy: leccion_app.js lo pide con need("aprende") solo al abrir
 * una lección con explanation.sections. Si no carga, o con ?aprende=texto,
 * leccion_app.js pinta la pantalla de texto de siempre.
 *
 * Escenas: explanation.demo (a mano) o, si no hay, automáticas desde
 * sections (la regla + hasta 3 ejemplos). Al final, el Repaso.
 * demo: palabra* subraya · palabra° encierra (seguidas = un círculo) ·
 *       p[a]labra tacha · nueva<a,b borra a y b y escribe nueva · "/" = renglón.
 *
 * Medición solo local (localStorage "vesper_aprende_stats"), nada de Firestore.
 *
 * API: VesperAprende.mount(host, { lesson, T, back, voice, onDone })
 * ============================================================ */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg", EASE = "cubic-bezier(.2,.8,.2,1)", MARK_EASE = "cubic-bezier(.4,.1,.35,1)";
  var PAW = "assets/images/mascot/patas/pata_";
  var STATS_KEY = "vesper_aprende_stats";
  var AUDIO = "assets/audio/aprende/";
  /* nombre del audio: FNV-1a de 32 bits sobre el texto (igual que tools/aprende_audio.py) */
  function audioName(t) {
    var h = 0x811c9dc5;
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  var ICON_PLAY = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  var ICON_MINI = ICON_PLAY.replace(/width="22" height="22"/, 'width="15" height="15"');
  var ICON_REPLAY = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var PEN = '<svg viewBox="0 0 150 9" preserveAspectRatio="none" aria-hidden="true"><path d="M2 6.5C22 2.5 41 8.8 62 5.4S104 2.2 122 5.6c9 1.7 17 1.2 26-1.4" fill="none" stroke="var(--gold)" stroke-width="2.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* ---- la regla en renglones (2026-12-04) ----
     Josue: el body corrido («Pattern 1 — … Pattern 2 — … Time: … Common verbs: …»)
     no se entendía en el pizarrón. Sin tocar los datos: cada renglón del body
     (\n) o, si viene en un solo párrafo con 2+ encabezados, cada frase, se parte
     en encabezado (oro) · explicación · ejemplo (otro gis, en inglés) · lista
     (chips). Sin marcadores, queda el <p> de siempre. */
  function ruleWords(s) { return (String(s).match(/[A-Za-z0-9À-ɏ]+/g) || []).length; }
  /* "Pattern 1 — x" / "Time: x" → { h, rest }; el encabezado es corto (≤ 5 palabras) */
  function ruleHead(line, needCap) {
    var m = /^(.{1,44}?)(?:\s+[—–]\s+|:\s+|:$)/.exec(line);
    if (!m || ruleWords(m[1]) > 5 || !ruleWords(m[1]) || /[.;!?]\s/.test(m[1].replace(/^\d+\.\s/, "")) || (needCap && !/^[A-Z0-9¿¡]/.test(m[1]))) return null;
    return { h: m[1].replace(/^[•·*-]\s*/, ""), rest: line.slice(m[0].length).trim() };
  }
  /* frases de un párrafo: corta en ". " + mayúscula (o palabra en minúscula: «… rich). verb + …»),
     nunca dentro de (…) ni de "…" */
  function ruleSentences(t) {
    var out = [], cur = "", depth = 0, q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t.charAt(i); cur += c;
      if (c === "(") depth++; else if (c === ")") depth = Math.max(0, depth - 1); else if (c === '"') q = !q;
      if (!depth && !q && /[.!?…]/.test(c) && t.charAt(i + 1) === " " && /^(["“'✗✓]?[A-Z0-9¿¡]|[a-z]{2})/.test(t.slice(i + 2, i + 4))) {
        out.push(cur.trim()); cur = ""; i++;
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  /* ¿es una frase de ejemplo? (sin fórmula y no en español: las A1 explican en español) */
  function ruleIsEx(t) { return !/[+=]/.test(t) && !/[áéíóúñ¿¡]|\b(que|para|con|los|las|del|una|cuando|suena|dices|se dice)\b/i.test(t); }
  function ruleT(t) { return '<span class="pz-rt">' + esc(t) + '</span>'; }
  function ruleX(t) { return '<span class="pz-rx" lang="en">' + esc(t) + '</span>'; }
  function ruleChips(list) { return '<span class="pz-rc" lang="en">' + list.map(function (x) { return '<i>' + esc(x) + '</i>'; }).join("") + '</span>'; }
  function ruleRest(rest, head) {
    var html = "", r = rest, k;
    if (!r) return "";
    /* lista con «·»: lo de antes de ":" es la explicación, cada elemento un chip */
    if (r.indexOf(" · ") > 0) {
      k = r.indexOf(": ");
      if (k > 0 && k < r.indexOf(" · ")) { html += ruleT(r.slice(0, k)); r = r.slice(k + 2); }
      return html + ruleChips(r.replace(/\.$/, "").split(/\s+·\s+/));
    }
    /* «Common verbs: say, believe, think, …»: 4+ elementos cortos → chips */
    var parts = r.replace(/\.$/, "").split(/,\s+/);
    if (head && parts.length >= 4 && !/[+=():]/.test(r) && parts.every(function (x) { return ruleWords(x) <= 3; })) return ruleChips(parts);
    /* «fórmula: ejemplo» (si lo de después aún es fórmula, se vuelve a partir) */
    k = r.indexOf(": ");
    if (k > 0) { var tail = r.slice(k + 2); return ruleT(r.slice(0, k)) + (ruleIsEx(tail) ? ruleX(tail) : ruleRest(tail, "")); }
    /* tras un encabezado, una frase en inglés sin fórmula ES el ejemplo */
    if (head && ruleIsEx(r) && (/^["“'✗✓A-Z]/.test(r) || /[+=→]/.test(head))) return ruleX(r);
    /* «If + past perfect, would + base verb. If I had studied…» → fórmula y ejemplo */
    var ss = ruleSentences(r);
    if (ss.length > 1 && /[+=]/.test(ss[0]) && ruleIsEx(ss.slice(1).join(" "))) return ruleT(ss[0]) + ruleX(ss.slice(1).join(" "));
    /* «fórmula (It is said that he is rich).» → el paréntesis es el ejemplo */
    var m = /^(.*\S)\s+\(([A-Z][^()]*\s[^()]*\s[^()]*)\)\.?$/.exec(r);
    if (m && /[+=→]/.test(m[1]) && ruleIsEx(m[2])) return ruleT(m[1]) + ruleX(m[2]);
    return ruleT(r);
  }
  function ruleHtml(body) {
    var src = String(body || "").trim(), lines, lined = /\n/.test(src);
    var cls = 'pz-rule' + (src.length > 170 ? ' long' : '');
    if (lined) lines = src.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    else {
      lines = ruleSentences(src);
      /* cuenta como estructura un encabezado o una «fórmula (+ / =): ejemplo» */
      if (lines.filter(function (l) { var k = l.indexOf(": "); return ruleHead(l, true) || (k > 0 && /[+=]/.test(l.slice(0, k))); }).length < 2) return '<p class="' + cls + '">' + esc(src) + '</p>';
    }
    return '<div class="' + cls + ' pz-rows">' + lines.map(function (l) {
      var hd = ruleHead(l, !lined), bullet = /^[•·]\s/.test(l);
      if (bullet && !hd) l = l.replace(/^[•·]\s*/, "");
      return '<p class="pz-rb' + (bullet ? ' pz-bul' : '') + '">'
        + (hd ? '<b class="pz-rh">' + esc(hd.h) + '</b>' + ruleRest(hd.rest, hd.h) : ruleRest(l, "")) + '</p>';
    }).join("") + '</div>';
  }
  function reduced() {
    var d = document.documentElement;
    return d.classList.contains("vesper-reduce-motion") || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function rel(el, host) { var a = el.getBoundingClientRect(), b = host.getBoundingClientRect(); return { left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height, right: a.right - b.left, bottom: a.bottom - b.top }; }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* textura de gis (un solo filtro SVG para toda la página) */
  function ensureFilter() {
    if (document.getElementById("pz-chalk")) return;
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("width", "0"); s.setAttribute("height", "0"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    s.style.position = "absolute";
    s.innerHTML = '<filter id="pz-chalk" x="-4%" y="-12%" width="108%" height="124%">'
      + '<feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3" result="n"/>'
      + '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" result="d"/>'
      + '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 2.15" result="holes"/>'
      + '<feComposite in="d" in2="holes" operator="in"/></filter>';
    document.body.appendChild(s);
  }

  /* ---- medición local ---- */
  function stat(id, fn) {
    if (!id) return;
    try {
      var all = JSON.parse(localStorage.getItem(STATS_KEY) || "{}") || {};
      var r = all[id] || { fin: false, skip: false, predOk: 0, predN: 0 };
      fn(r); r.t = Date.now(); all[id] = r;
      localStorage.setItem(STATS_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  /* ---- la opción mala de la predicción: el error típico de un hispanohablante ----
     1) un item de `errores` del mismo tipo de cambio cuyo `si` es esta misma frase
     (su `pq` es la explicación); 2) reglas seguras: pregunta = la frase con «?» sin
     invertir, negativo = «no» antes del verbo to be; 3) si nada aplica, el fotograma
     anterior (la frase sin el cambio). */
  var NEG = /\b(not|\w+n't)\b/i, CONTR = /\b\w+'(m|s|re|ve|ll|d)\b/i;
  function normS(s) { return String(s || "").toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim(); }
  function changeKind(a, b) {
    if (/\?\s*$/.test(b) && !/\?\s*$/.test(a)) return "pregunta";
    if (NEG.test(b) && !NEG.test(a)) return "negativo";
    if (CONTR.test(b) && !CONTR.test(a)) return "contraccion";
    return "";
  }
  function wrongOption(first, right, prev, secs, T) {
    var kind = changeKind(first, right), errs = ((secs || []).filter(function (s) { return s.kind === "errores"; })[0] || {}).items || [];
    if (kind) {
      for (var i = 0; i < errs.length; i++) {
        var e = errs[i];
        if (e && e.no && normS(e.si) === normS(right) && changeKind(e.no, e.si) === kind) return { text: e.no, why: e.pq || "" };
      }
      if (kind === "pregunta") return { text: first.replace(/[.!]?\s*$/, "?"), why: T("Casi: para preguntar, el verbo va primero.", "Close: to ask, the verb goes first.") };
      if (kind === "negativo") {
        var be = first.match(/\b(am|is|are|was|were)\b/gi);
        if (be && be.length === 1) {
          var neg = (right.match(NEG) || [""])[0], tail = neg ? ": " + neg + "." : ".";
          return { text: first.replace(/\b(am|is|are|was|were)\b/i, "no $1"),
                   why: T("Casi: en inglés el not va después del verbo", "Close: not goes after the verb") + tail };
        }
      }
    }
    return { text: prev, why: "" };
  }

  function mount(host, o) {
    o = o || {};
    var lesson = o.lesson || {}, ex = lesson.explanation || {}, T = o.T || function (es) { return es; };
    var lessonId = lesson.lessonId || lesson.id || "";
    ensureFilter();
    var root = document.createElement("div");
    root.className = "pz";
    host.replaceChildren(root);
    function $(s) { return root.querySelector(s); }
    function alive() { return root.isConnected; }

    /* ---- voz: primero el audio de Kokoro (tools/aprende_audio.py, voz af_heart);
       si no existe o falla, la voz del navegador (la misma que elige leccion_app.js) ---- */
    var clip = null;
    function speak(text, btn) {
      var t = String(text || "").split(/\s+/).join(" ").trim();
      if (!t) return;
      try { if (window.speechSynthesis) speechSynthesis.cancel(); if (clip) clip.pause(); } catch (e) {}
      var off = function () { if (btn) btn.classList.remove("on"); };
      if (btn) btn.classList.add("on");
      var a = new Audio(AUDIO + audioName(t) + ".mp3"), fell = false;
      clip = a;
      a.onended = off;
      a.onerror = function () { if (!fell && clip === a) { fell = true; tts(t, btn); } };
      var p = a.play();
      if (p && p.catch) p.catch(function () { if (!fell && clip === a) { fell = true; tts(t, btn); } });
    }
    function tts(text, btn) {
      if (!window.speechSynthesis) { if (btn) btn.classList.remove("on"); return; }
      try {
        var u = new SpeechSynthesisUtterance(text), v = o.voice ? o.voice() : null;
        if (v) { u.voice = v; u.lang = String(v.lang || "en-US").replace(/_/g, "-"); } else u.lang = "en-US";
        u.rate = 0.88;
        if (btn) { btn.classList.add("on"); u.onend = u.onerror = function () { btn.classList.remove("on"); }; }
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      } catch (e) {}
    }

    /* ---- palabras de gis: SVG medido con canvas, se escriben con trazo + barrido ---- */
    var FS = 40, cv = document.createElement("canvas").getContext("2d"), uid = 0;
    function wide() { return root.clientWidth >= 560; }
    function metrics() { FS = wide() ? 56 : 40; }
    function textW(s, fs) { cv.font = "700 " + fs + "px Caveat, cursive"; return cv.measureText(s).width; }
    function keyOf(w) { return w.toLowerCase().replace(/[^a-z0-9']/g, ""); }
    function parseTok(raw) {
      var t = { from: null, hl: false, circ: false, strike: null }, p = raw.split("<"), w = p[0];
      if (p[1]) t.from = p[1].split(",").map(keyOf);
      while (/[*°]$/.test(w)) { if (w.slice(-1) === "*") t.hl = true; else t.circ = true; w = w.slice(0, -1); }
      var m = /\[([^\]]+)\]/.exec(w);
      if (m) { t.strike = [m.index, m.index + m[1].length]; w = w.replace(/[\[\]]/g, ""); }
      t.text = w; t.key = keyOf(w);
      return t;
    }
    function wordEl(t, fs) {
      var pad = Math.round(fs * .1), w = Math.ceil(textW(t.text, fs)) + pad * 2, h = Math.round(fs * 1.16), base = Math.round(fs * .86), id = "pzm" + (++uid);
      var s = document.createElementNS(NS, "svg");
      s.setAttribute("class", "pz-w"); s.setAttribute("width", w); s.setAttribute("height", h); s.setAttribute("viewBox", "0 0 " + w + " " + h);
      s.style.fontSize = fs + "px"; s.dataset.k = t.key;
      s.innerHTML = '<mask id="' + id + '"><rect class="wipe" width="' + w + '" height="' + h + '" fill="#fff" style="transform-box:fill-box;transform-origin:left"/></mask>'
        + '<g mask="url(#' + id + ')" filter="url(#pz-chalk)"><text class="o" x="' + pad + '" y="' + base + '">' + esc(t.text) + '</text><text class="f" x="' + pad + '" y="' + base + '">' + esc(t.text) + '</text></g>';
      if (t.strike) { s._s0 = pad + textW(t.text.slice(0, t.strike[0]), fs); s._s1 = pad + textW(t.text.slice(0, t.strike[1]), fs); }
      s._fs = fs;
      return s;
    }
    function wdur(w) { return Math.min(820, 280 + w * 2.8); }
    function writeWord(el, delay, dur) {
      var w = +el.getAttribute("width"); dur = dur || wdur(w);
      el.querySelector(".wipe").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: dur, delay: delay, easing: "cubic-bezier(.45,.05,.55,.95)", fill: "backwards" });
      el.querySelector(".o").animate([{ strokeDashoffset: 120 }, { strokeDashoffset: 0 }], { duration: dur, delay: delay, fill: "backwards" });
      el.querySelector(".f").animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur * .7, delay: delay + dur * .4, fill: "backwards" });
      return delay + dur;
    }
    function buildRows(hostEl, frame, fs) {
      var toks = frame.map(function (r) { return r === "/" ? null : parseTok(r); }), row = null, els = [], seen = {};
      toks.forEach(function (t) { if (!t) return; var n = seen[t.key] = (seen[t.key] || 0) + 1; if (n > 1) t.key += "#" + n; });
      hostEl.replaceChildren();
      toks.forEach(function (t) {
        if (!t || !row) { row = document.createElement("div"); row.className = "pz-row"; hostEl.appendChild(row); }
        if (!t) { els.push(null); return; }
        var el = wordEl(t, fs); row.appendChild(el); els.push(el);
      });
      return { toks: toks, els: els };
    }

    /* ---- marcas de gis dorado ---- */
    function path(svg, d, animate, delay, dur) {
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", d); p.setAttribute("pathLength", "1"); p.setAttribute("class", "pz-mk");
      svg.appendChild(p);
      if (animate) p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: dur || 460, delay: delay || 0, easing: MARK_EASE, fill: "backwards" });
      return p;
    }
    function inner(r, fs) { return { left: r.left + fs * .06, right: r.right - fs * .06, top: r.top + fs * .2, bottom: r.top + fs * 1.0, width: r.width - fs * .12 }; }
    function dUnder(r, fs) {
      var i = inner(r, fs), x = i.left, w = i.width, y = i.bottom + fs * .02;
      return "M" + x + " " + (y + 1) + " C" + (x + w * .3) + " " + (y - 4) + " " + (x + w * .62) + " " + (y + 4) + " " + (x + w) + " " + (y - 2);
    }
    function dCircle(a, b, fs) {
      var l = a.left, rr = b.right, t = Math.min(a.top, b.top) + fs * .14, bt = Math.max(a.top, b.top) + fs * 1.02;
      var cx = (l + rr) / 2, cy = (t + bt) / 2, rx = (rr - l) / 2 + fs * .13, ry = (bt - t) / 2 + fs * .12, pts = [], n = 40;
      for (var i = 0; i <= n; i++) {
        var ang = -2.5 + i / n * Math.PI * 2.14, k = 1 + .035 * Math.sin(i * 1.3);
        pts.push((cx + Math.cos(ang) * rx * k).toFixed(1) + " " + (cy + Math.sin(ang) * ry * k + i * .08).toFixed(1));
      }
      return "M" + pts.join(" L");
    }
    function dStrike(r, el, fs) {
      var x0 = r.left + el._s0, x1 = r.left + el._s1, y = r.top + fs * .62;
      return "M" + (x0 - 5) + " " + (y + fs * .2) + " L" + (x1 + 5) + " " + (y - fs * .24);
    }
    function dArrow(oo, n, fs) {
      var x0 = oo.left + oo.width / 2, y0 = oo.top + fs * .12, x1 = n.left + n.width / 2 + 6, y1 = n.top + fs * .1, cy = Math.min(y0, y1) - fs * .95;
      var mx = (x0 + x1) / 2, ang = Math.atan2(y1 - cy, x1 - mx), h = fs * .26;
      return { arc: "M" + x0 + " " + y0 + " Q" + mx + " " + cy + " " + x1 + " " + y1,
        head: "M" + (x1 - h * Math.cos(ang - .5)) + " " + (y1 - h * Math.sin(ang - .5)) + " L" + x1 + " " + y1 + " L" + (x1 - h * Math.cos(ang + .5)) + " " + (y1 - h * Math.sin(ang + .5)) };
    }
    function marksOf(fr, hostEl) {
      var out = [], grp = [];
      function flush() {
        if (!grp.length) return;
        var a = rel(grp[0].el, hostEl), b = rel(grp[grp.length - 1].el, hostEl);
        out.push({ id: "c:" + grp.map(function (g) { return g.t.key; }).join("+"), d: dCircle(a, b, grp[0].el._fs), el: grp[0].el }); grp = [];
      }
      fr.toks.forEach(function (t, i) {
        var el = fr.els[i];
        if (!t || !t.circ) flush();
        if (!t) return;
        if (t.circ) {
          if (grp.length && grp[grp.length - 1].el.parentNode !== el.parentNode) flush();
          grp.push({ t: t, el: el });
        }
        var r = rel(el, hostEl);
        if (t.hl) out.push({ id: "u:" + t.key, d: dUnder(r, el._fs), el: el });
        if (t.strike) out.push({ id: "s:" + t.key, d: dStrike(r, el, el._fs), el: el });
      });
      flush();
      return out;
    }

    /* ---- curvas: la pata sigue al gis con la misma curva de tiempo que el trazo ---- */
    function bez(x1, y1, x2, y2) {
      function f(p1, p2, t) { var u = 1 - t; return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t; }
      return function (x) {
        if (x <= 0) return 0; if (x >= 1) return 1;
        var lo = 0, hi = 1, t = x;
        for (var i = 0; i < 24; i++) { t = (lo + hi) / 2; if (f(x1, x2, t) < x) lo = t; else hi = t; }
        return f(y1, y2, t);
      };
    }
    var E_WIPE = bez(.45, .05, .55, .95), E_MARK = bez(.4, .1, .35, 1), SFS = 40;

    /* ---- las patas de Vesper ----
       Cada pata es un brazo: (0,0) es donde actúa (punta del gis, centro del
       borrador, nudillo que señala) y la manga sigue hasta salirse del pizarrón. */
    var B = {};
    function pawK() { return wide() ? 1.3 : 1; }
    function pimg(n, w, h, s, l, t) {
      return '<img src="' + PAW + n + '.webp" alt="" width="' + w + '" height="' + h + '" style="width:' + (w * s).toFixed(1) + 'px;height:' + (h * s).toFixed(1)
        + 'px;left:' + l.toFixed(1) + 'px;top:' + t.toFixed(1) + 'px">';
    }
    function sleeve(l, t, size, dir) {
      return dir === "v"
        ? '<i class="pz-sl v" style="left:' + l.toFixed(1) + 'px;top:' + t.toFixed(1) + 'px;width:' + size.toFixed(1) + 'px"></i>'
        : '<i class="pz-sl h" style="right:' + (-l).toFixed(1) + 'px;top:' + t.toFixed(1) + 'px;height:' + size.toFixed(1) + 'px"></i>';
    }
    function arm(kind) {
      var k = pawK(), a = document.createElement("div"), h = "", s, L, Tp;
      a.className = "pz-arm pz-arm-" + kind; a.setAttribute("aria-hidden", "true");
      if (kind === "gis_izq") {
        s = .4 * k; L = -9 * s; Tp = -9 * s;
        h = pimg("gis_izq", 122, 200, s, L, Tp) + sleeve(L + 18 * s, Tp + 172 * s, 99 * s, "v");
      } else if (kind === "gis_der") {
        s = .4 * k; L = -114 * s; Tp = -8 * s;
        h = pimg("gis_der", 125, 200, s, L, Tp) + sleeve(L + 7 * s, Tp + 172 * s, 95 * s, "v");
      } else if (kind === "borrador") {
        s = .4 * k; L = -92 * s; Tp = -62 * s;
        h = pimg("borrador", 155, 200, s, L, Tp) + sleeve(L + 11 * s, Tp + 172 * s, 93 * s, "v");
      } else if (kind === "senala") {
        s = .4 * k; L = -175 * s; Tp = -69 * s;
        h = pimg("senala", 180, 119, s, L, Tp) + sleeve(L + 24 * s, Tp + 11 * s, 99 * s, "h");
      } else if (kind === "pulgar") { h = pimg("pulgar", 180, 163, .44 * k, 0, 0); }
      else { h = pimg("abierta_manga", 138, 180, .44 * k, 0, 0); }
      a.innerHTML = h; B.arms.appendChild(a);
      return a;
    }
    function playTrack(a, k, extra) {
      k.sort(function (p, q) { return p[0] - q[0]; });
      var t0 = k[0][0], D = Math.max(1, k[k.length - 1][0] - t0);
      var kf = k.map(function (p) { return { offset: (p[0] - t0) / D, transform: "translate(" + p[1].toFixed(1) + "px," + p[2].toFixed(1) + "px)" + (extra || "") }; });
      a.animate(kf, { duration: D, delay: t0, fill: "both" }).onfinish = function () { a.remove(); };
    }
    function trace(p, delay, dur, out) {
      var L = p.getTotalLength();
      for (var i = 0; i <= 16; i++) { var f = i / 16, pt = p.getPointAtLength(L * E_MARK(f)); out.push([delay + dur * f, pt.x, pt.y]); }
    }
    function corner(kind, delay, still) {
      var a = arm(kind), k = pawK(), W = B.slate.clientWidth, H = B.slate.clientHeight, from, to, sx = "";
      if (kind === "hola") { to = [W - 138 * .44 * k - 14 * k, H - 180 * .44 * k * .8]; from = [to[0], H + 8]; }
      else { to = [W + 12 * k, H - 163 * .44 * k * .9]; from = [W + 190 * k, to[1]]; sx = " scale(-1,1)"; }
      function TT(p) { return "translate(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px)" + sx; }
      if (still) { a.style.transform = TT(to); return a; }
      a.animate([{ transform: TT(from) }, { transform: TT(to) }], { duration: 460, delay: delay, easing: EASE, fill: "both" });
      if (kind === "hola") {
        a.querySelector("img").animate([{ transform: "none" }, { transform: "rotate(-14deg)" }, { transform: "rotate(10deg)" }, { transform: "rotate(-12deg)" }, { transform: "rotate(7deg)" }, { transform: "none" }],
          { duration: 1250, delay: delay + 380, easing: "ease-in-out" });
        a.animate([{ transform: TT(to) }, { transform: TT(from) }], { duration: 380, delay: delay + 1680, easing: "ease-in", fill: "forwards" }).onfinish = function () { a.remove(); };
      }
      return a;
    }
    var pointer = null, timers = [];
    function later(fn, ms) { timers.push(setTimeout(function () { if (alive()) fn(); else cleanup(); }, ms)); }
    function pointAt(r, lastRow, fs, delay) {
      var W = B.slate.clientWidth, left = r.left + r.width / 2 < W / 2;
      var x = r.left + r.width / 2 + (left ? -fs * .12 : fs * .12), y = lastRow ? r.top + fs * 1.16 + 16 * pawK() : r.top + fs * .14;
      var base = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)" + (left ? "" : " scale(-1,1)") + " rotate(" + (lastRow ? -52 : 52) + "deg)";
      var p = pointer = { base: base, el: null };
      later(function () {
        if (pointer !== p) return;
        p.el = arm("senala");
        p.el.animate([{ transform: base + " translateX(-140px)" }, { transform: base }], { duration: 420, easing: EASE, fill: "both" });
      }, delay);
    }
    function unpoint() {
      if (!pointer) return 0;
      var p = pointer; pointer = null;
      if (!p.el || !p.el.isConnected) return 0;
      p.el.getAnimations().forEach(function (a) { a.cancel(); }); p.el.style.transform = p.base;
      p.el.animate([{ transform: p.base }, { transform: p.base + " translateX(-150px)" }], { duration: 260, easing: "ease-in", fill: "forwards" }).onfinish = function () { p.el.remove(); };
      return 260;
    }

    /* ---- borrar: la pata trae el borrador desde abajo, talla y se lo lleva ---- */
    function erase(items, delay) {
      if (!items.length) return 0;
      var oo = rel(B.slate, B.board), l = Infinity, t = Infinity, rr = -Infinity, b = -Infinity;
      items.forEach(function (it) { l = Math.min(l, it.r.left); t = Math.min(t, it.r.top); rr = Math.max(rr, it.r.right); b = Math.max(b, it.r.bottom); });
      var cx = (l + rr) / 2 - oo.left, cy = (t + b) / 2 - oo.top, half = Math.max(8, (rr - l) / 2 - 20), H = B.slate.clientHeight, a = arm("borrador");
      function tr(x, y, r) { return "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + r + "deg)"; }
      a.animate([
        { transform: tr(cx, H + 70, 0) }, { transform: tr(cx - half, cy - 4, -8), offset: .3 },
        { transform: tr(cx + half, cy + 3, 6), offset: .44 }, { transform: tr(cx - half, cy - 2, -6), offset: .57 },
        { transform: tr(cx + half, cy + 2, 5), offset: .69 }, { transform: tr(cx, cy, -3), offset: .78 },
        { transform: tr(cx, H + 70, 0) }], { duration: 1300, delay: delay, easing: "ease-in-out", fill: "both" }).onfinish = function () { a.remove(); };
      items.forEach(function (it) {
        it.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: delay + 380, fill: "forwards" }).onfinish = function () { it.el.remove(); };
      });
      for (var i = 0; i < 14; i++) {
        var d = document.createElement("span"); d.className = "pz-dust";
        d.style.left = (l + Math.random() * (rr - l)) + "px"; d.style.top = (t + Math.random() * (b - t)) + "px";
        B.board.appendChild(d);
        d.animate([{ opacity: 0, transform: "none" }, { opacity: .85, offset: .15 }, { opacity: 0, transform: "translate(" + (Math.random() * 24 - 12) + "px," + (30 + Math.random() * 46) + "px) scale(.5)" }],
          { duration: 900 + Math.random() * 500, delay: delay + 420 + Math.random() * 450, fill: "both" }).onfinish = (function (x) { return function () { x.remove(); }; })(d);
      }
      return delay + 900;
    }

    /* ---- un fotograma con movimiento; devuelve cuándo termina (ms) ---- */
    var prevMarks = {};
    function playFrame(frame, animate, notBefore, fast) {
      var hostEl = B.words, old = {}, ghosts = {}, fs = SFS, H = B.slate.clientHeight;
      var out = unpoint();
      each(hostEl.querySelectorAll(".pz-w"), function (el) { old[el.dataset.k] = { el: el, r: rel(el, B.board), rs: rel(el, B.slate) }; });
      var oldMarks = B.marks.querySelectorAll(".pz-mk");
      var moved = false, movers = [], fr = buildRows(hostEl, frame, fs), used = {}, toErase = [], writes = [], target = null, arrow = null;
      fr.marks = marksOf(fr, B.slate);
      var fin = fr.els.map(function (el) { return el && rel(el, B.slate); });
      function ghost(k) {
        if (ghosts[k]) return ghosts[k];
        var oo = old[k], g = oo.el.cloneNode(true); g.classList.add("pz-ghost");
        g.style.left = oo.r.left + "px"; g.style.top = oo.r.top + "px"; B.board.appendChild(g);
        return (ghosts[k] = g);
      }
      if (!animate) { drawMarks(fr.marks, false, 0); return 0; }
      fr.toks.forEach(function (t, i) {
        if (!t) return;
        var el = fr.els[i], oo = old[t.key];
        if (t.from) {
          t.from.forEach(function (fk) { if (old[fk]) { used[fk] = 1; toErase.push({ el: ghost(fk), r: old[fk].r }); } });
          writes.push(el); target = target || i;
        } else if (oo) {
          used[t.key] = 1;
          var r = rel(el, B.board), dx = oo.r.left - r.left, dy = oo.r.top - r.top;
          if (Math.abs(dx) + Math.abs(dy) > 1) {
            var jump = t.hl && Math.abs(dx) > 30;
            var kf = jump
              ? [{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "translate(" + dx * .9 + "px," + (dy - fs * 1.2) + "px) rotate(-7deg)", offset: .3 },
                 { transform: "translate(" + dx * .1 + "px," + (-fs * 1.2) + "px) rotate(-4deg)", offset: .7 }, { transform: "none" }]
              : [{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }];
            if (jump) { el.animate(kf, { duration: 1000, delay: 120 + out, easing: "ease-in-out", fill: "backwards" }); arrow = { o: oo.rs, n: fin[i] }; target = i; }
            else movers.push({ el: el, kf: kf });
          }
          if (!t.hl && oo.el.querySelector(".f").textContent !== t.text) el.animate([{ opacity: .6 }, { opacity: 1 }], { duration: 500, delay: 800, fill: "backwards" });
        } else { writes.push(el); }
        if (target == null && (t.circ || t.strike || t.hl) && !oo) target = i;
      });
      Object.keys(old).forEach(function (k) { if (!used[k]) toErase.push({ el: ghost(k), r: old[k].r }); });

      var hasJump = !!arrow, mDelay = (toErase.length ? 820 : (hasJump ? 420 : 120)) + out, mDur = hasJump ? 400 : 620;
      movers.forEach(function (m) { m.el.animate(m.kf, { duration: mDur, delay: mDelay, easing: EASE, fill: "backwards" }); });
      moved = movers.length > 0;
      var t0 = Math.max(toErase.length ? erase(toErase, out) - 60 : 0, moved ? mDelay + 470 : 0, 380 + out);
      var tr = [], tt = t0;
      /* lección larga: la frase aparece escrita de entrada, rápido y sin pata */
      if (fast) { writes.forEach(function (el, n) { writeWord(el, 100 + n * 55, 380); }); tt = 100 + writes.length * 55 + 380; writes = []; }
      writes.forEach(function (el, n) {
        var r = fin[fr.els.indexOf(el)], w = +el.getAttribute("width"), dur = wdur(w);
        if (n) tt += 90;
        writeWord(el, tt, dur);
        for (var i = 0; i <= 12; i++) { var p = i / 12; tr.push([tt + dur * p, r.left + w * E_WIPE(p), r.top + fs * (.6 + .1 * Math.sin(p * 15))]); }
        tt += dur;
        if (target == null) target = fr.els.indexOf(el);
      });
      var keep = {}; fr.marks.forEach(function (m) { if (prevMarks[m.id]) keep[m.id] = 1; });
      each(oldMarks, function (p) {
        p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: toErase.length ? 420 : 0, fill: "forwards" }).onfinish = function () { p.remove(); };
      });
      var md = Math.max(tt, hasJump ? 1300 + out : 0) + 80;
      if (arrow) {
        var d = dArrow(arrow.o, arrow.n, fs);
        trace(path(B.marks, d.arc, true, 260 + out, 820), 260 + out, 820, tr);
        trace(path(B.marks, d.head, true, 1100 + out, 220), 1100 + out, 220, tr);
      }
      fr.marks.forEach(function (m) {
        var p = path(B.marks, m.d, !keep[m.id], md, 460);
        if (keep[m.id]) { if (moved) p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: mDelay + mDur, fill: "backwards" }); return; }
        trace(p, md, 460, tr); md += 550;
        if (target == null) target = fr.els.indexOf(m.el);
      });
      prevMarks = {}; fr.marks.forEach(function (m) { prevMarks[m.id] = 1; });

      /* una sola pata con gis hace todo el fotograma: entra, escribe, marca y se va */
      var handEnd = 0;
      if (tr.length) {
        tr.sort(function (a, b) { return a[0] - b[0]; });
        var f0 = tr[0], fl = tr[tr.length - 1], W = B.slate.clientWidth, k = pawK(), rot = "", ent, exx, kind;
        var dxs = 0; for (var q = 1; q < tr.length; q++) dxs += tr[q][1] - tr[q - 1][1];
        kind = (hasJump ? dxs <= 0 : dxs >= 0) ? "gis_izq" : "gis_der";
        if (hasJump) { rot = " rotate(180deg)"; ent = [f0[1], -60]; exx = [fl[1], -60]; }
        else {
          /* la pata entra por donde su manga tape menos palabras (abajo, en diagonal
             o de lado), y nunca sobre la frase de Vesper. Empate: desde abajo. */
          var bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
          tr.forEach(function (p) { bx0 = Math.min(bx0, p[1]); bx1 = Math.max(bx1, p[1]); by0 = Math.min(by0, p[2]); by1 = Math.max(by1, p[2]); });
          var obst = [];
          fin.forEach(function (r) {
            if (!r) return;
            var ob = { l: r.left + fs * .1, r: r.right - fs * .1, t: r.top + fs * .25, b: r.bottom - fs * .2, w: 1 };
            var own = ob.l < bx1 && ob.r > bx0 && ob.t < by1 - fs * .15 && ob.b > by0 + fs * .15;
            if (!own) obst.push(ob);
          });
          var nr = rel(B.note, B.slate); obst.push({ l: nr.left, r: nr.right, t: nr.top, b: nr.bottom, w: 5 });
          var cost = function (th) {
            var rad = th * Math.PI / 180, ux = -Math.sin(rad), uy = Math.cos(rad), half = 18 * k, c = 0;
            obst.forEach(function (ob) {
              for (var qq = 0; qq < tr.length; qq += 2) for (var dd = 34; dd < 1400; dd += 12) {
                var x = tr[qq][1] + ux * dd, y = tr[qq][2] + uy * dd;
                if (x < -30 || x > W + 30 || y > H + 30 || y < -30) break;
                if (x > ob.l - half && x < ob.r + half && y > ob.t - half && y < ob.b + half) { c += ob.w; return; }
              }
            });
            return c;
          };
          var best = 0, bc = Infinity;
          [0, 66, -66, 90, -90].forEach(function (th) { var c = cost(th); if (c < bc) { bc = c; best = th; } });
          if (best) {
            var rd = best * Math.PI / 180, ux = -Math.sin(rd), uy = Math.cos(rd);
            var outPt = function (p) { var tx = ux < 0 ? (p[1] + 90) / -ux : (W + 90 - p[1]) / ux, ty = uy > .001 ? (H + 90 - p[2]) / uy : Infinity, D = Math.min(tx, ty) + 70 * k; return [p[1] + ux * D, p[2] + uy * D]; };
            rot = " rotate(" + best + "deg)"; ent = outPt(f0); exx = outPt(fl); kind = best > 0 ? "gis_izq" : "gis_der";
          } else { ent = [f0[1], H + 60]; exx = [fl[1], H + 60]; }
        }
        tr.unshift([Math.max(0, f0[0] - 360), ent[0], ent[1]]);
        tr.push([fl[0] + 240, exx[0], exx[1]]);
        playTrack(arm(kind), tr, rot);
        handEnd = fl[0] + 240;
      }
      var sd = Math.max(handEnd, toErase.length ? 1300 : 0, moved ? mDelay + mDur : 0, notBefore || 0, 300);
      if (fast && !tr.length) return Math.max(tt, 300);
      /* señala solo en el último renglón: desde arriba taparía la frase de Vesper */
      if (target != null && fin[target] && fr.els[target].parentNode === hostEl.lastElementChild) {
        pointAt(fin[target], true, fs, sd);
        return sd + 420;
      }
      return sd;
    }
    function drawMarks(list, animate, delay) { list.forEach(function (m, n) { path(B.marks, m.d, animate, delay + n * 120); }); prevMarks = {}; list.forEach(function (m) { prevMarks[m.id] = 1; }); }

    /* sin movimiento: todos los fotogramas a la vista, de arriba abajo */
    function staticFrames(frames) {
      var hostEl = B.words, fs = Math.round(SFS * .72);
      hostEl.replaceChildren(); B.marks.replaceChildren();
      frames.forEach(function (f, i) {
        if (i) { var a = document.createElement("div"); a.className = "pz-sarrow"; a.setAttribute("aria-hidden", "true"); a.textContent = "↓"; hostEl.appendChild(a); }
        var sf = document.createElement("div"); sf.className = "pz-sf"; hostEl.appendChild(sf);
        var box = document.createElement("div"); sf.appendChild(box);
        var fr = buildRows(box, f, fs), svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "pz-marks"); svg.setAttribute("filter", "url(#pz-chalk)"); sf.appendChild(svg);
        marksOf(fr, sf).forEach(function (m) { path(svg, m.d, false); });
      });
    }
    /* frases largas: baja la letra lo justo para que cada renglón quepa, sin bajar de 72 % */
    function fitFs(s) {
      if (!s.frames) return FS;
      var frames = s._fr || s.frames;
      var cs = getComputedStyle(B.words), avail = B.words.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4, widest = 0;
      frames.forEach(function (f) {
        var w = 0, n = 0;
        f.concat("/").forEach(function (raw) {
          if (raw === "/") { widest = Math.max(widest, w + Math.max(0, n - 1) * FS * .32); w = 0; n = 0; return; }
          w += textW(parseTok(raw).text, FS) + FS * .2; n++;
        });
      });
      return widest > avail ? Math.max(Math.round(FS * .72), Math.floor(FS * avail / widest)) : FS;
    }

    /* ---- escenas: del campo demo, o automáticas desde sections ---- */
    var secs = ex.sections || [];
    function sec(k) { return secs.filter(function (s) { return s.kind === k; })[0] || { items: [] }; }
    function splitWords(s) { return String(s || "").split(/\s+/).filter(Boolean); }
    function autoScenes() {
      var out = [], rule = sec("regla"), exs = sec("ejemplos").items || [];
      if (rule.body) out.push({ t: T("La regla", "The rule"), line: T("Fíjate en el patrón.", "Spot the pattern."), card: rule.body });
      exs.filter(function (e) { return e && e.en; }).slice(0, 3).forEach(function (e, i) {
        var w = splitWords(e.en), frames = [];
        for (var n = 1; n <= w.length; n++) frames.push(w.slice(0, n));
        out.push({ t: T("Ejemplo ", "Example ") + (i + 1), line: i ? T("Otra vez, en voz alta.", "Again, out loud.") : T("Escúchalo y repítelo.", "Listen and repeat it."), frames: frames, en: e.en, es: e.es });
      });
      return out;
    }
    /* copia profunda: prep() guarda cálculos en cada escena y no deben ensuciar los datos */
    var demo = Array.isArray(ex.demo) && ex.demo.length ? JSON.parse(JSON.stringify(ex.demo)) : null;
    var scenes = (demo || autoScenes());
    scenes.push({ t: T("Repaso", "Review"), line: T("Todo junto, en una mirada.", "All of it, at a glance."), review: true });
    var idx = 0, skipped = false, seen = {};

    function shell() {
      root.innerHTML =
        '<div class="topbar pz-top"><a class="back" href="' + esc(o.back || "leccion.html") + '" aria-label="Salir de la lección y volver al mapa">' + ICON_X + '</a>'
        + '<div class="pz-segs" role="progressbar" aria-label="' + esc(T("Escena de la explicación", "Lesson scene")) + '" aria-valuemin="1" aria-valuemax="' + scenes.length + '">'
        + scenes.map(function () { return '<div class="pz-seg"><i></i></div>'; }).join("") + '</div>'
        + '<button type="button" class="pz-skip" id="pz-skip">' + T("Ya me lo sé", "I know this") + ' &rarr;</button></div>'
        + '<div id="pz-scene"></div>';
      $("#pz-skip").onclick = function () {
        skipped = true; stat(lessonId, function (r) { r.skip = true; });
        go(scenes.length - 1);
      };
    }
    function clearTimers() {
      timers.forEach(clearTimeout); timers = []; pointer = null;
      each(root.querySelectorAll(".pz-seg i"), function (i) { i.getAnimations().forEach(function (a) { a.cancel(); }); });
    }
    function cleanup() {
      timers.forEach(clearTimeout); timers = [];
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      try { speechSynthesis.cancel(); } catch (e) {}
    }

    function go(i) {
      if (!alive()) { cleanup(); return; }
      clearTimers(); try { speechSynthesis.cancel(); } catch (e) {}
      idx = Math.max(0, Math.min(scenes.length - 1, i)); prevMarks = {};
      var s = scenes[idx], last = idx === scenes.length - 1, box = $("#pz-scene");
      seen[idx] = 1;
      if (last && !skipped) {
        var all = true; for (var q = 0; q < scenes.length - 1; q++) if (!seen[q]) all = false;
        if (all) stat(lessonId, function (r) { r.fin = true; });
      }
      each(root.querySelectorAll(".pz-seg"), function (g, n) { g.classList.toggle("done", n < idx); g.firstChild.style.transform = ""; });
      $(".pz-segs").setAttribute("aria-valuenow", idx + 1);

      var nScenes = scenes.length - 1;
      var head = '<div class="pz-head"><h1><small>' + T("Aprende", "Learn") + ' &middot; ' + esc(lesson.title) + '</small>' + esc(s.t) + '</h1>'
        + (s.review ? '' : '<span class="pz-n" aria-label="' + esc(T("Escena ", "Scene ") + (idx + 1) + T(" de ", " of ") + nScenes) + '">' + (idx + 1) + '/' + nScenes + '</span>') + '</div>';
      var inside = s.review ? reviewHtml() : (s.card ? ruleHtml(s.card) : '');
      var board = '<div class="pz-board" id="pz-board"><div class="pz-slate" id="pz-slate"' + (s.review || s.card ? '' : ' aria-hidden="true"') + '>'
        + '<div class="pz-foot"><p class="pz-note" id="pz-note">' + esc(s.line) + ' <span class="pz-sig">&mdash; V.</span></p></div>'
        + '<div class="pz-words' + (s.review ? ' pz-rev' : '') + '" id="pz-words">' + inside + '</div>'
        + '<svg class="pz-marks" id="pz-marks" aria-hidden="true"><g></g></svg>'
        + '<div class="pz-arms" id="pz-arms"></div>'
        + '</div><div class="pz-ledge"></div></div>';
      var say = s.en ? '<div class="pz-say"><button type="button" class="pz-listen" id="pz-hear" aria-label="' + esc(T("Escuchar: ", "Listen: ") + s.en) + '">' + ICON_PLAY + '</button>'
        + '<div><span class="en" lang="en">' + esc(s.en) + '</span>' + (s.es ? '<span class="es">' + esc(s.es) + '</span>' : '') + '</div>'
        + (s.frames && s.frames.length > 1 ? '<button type="button" class="pz-replay" id="pz-again" aria-label="' + esc(T("Ver la animación otra vez", "Watch it again")) + '">' + ICON_REPLAY + '</button>' : '')
        + '</div>' : '';
      var nav = '<div class="pz-nav"><button type="button" class="pz-nb prev" id="pz-prev"' + (idx ? '' : ' hidden') + '>&larr; ' + T("Atrás", "Back") + '</button>'
        + (last ? '<button type="button" class="pz-nb go" id="pz-next">' + T("Practicar", "Practise") + ' &rarr;</button>'
                : '<button type="button" class="pz-nb next" id="pz-next">' + T("Siguiente", "Next") + ' &rarr;' + PEN + '</button>') + '</div>';
      box.innerHTML = head + board + '<div class="pz-pred" id="pz-pred" role="group" aria-label="' + esc(T("¿Qué crees que pasa?", "What do you think happens?")) + '" hidden></div>' + say + nav;
      $("#pz-skip").hidden = !!s.review;

      B = { board: $("#pz-board"), slate: $("#pz-slate"), words: $("#pz-words"), marks: $("#pz-marks g"), arms: $("#pz-arms"), note: $("#pz-note") };
      B.marks.setAttribute("filter", "url(#pz-chalk)");
      $("#pz-next").onclick = function () {
        if (!last) { go(idx + 1); return; }
        cleanup(); if (o.onDone) o.onDone();
      };
      $("#pz-prev").onclick = function () { go(idx - 1); };
      if ($("#pz-hear")) $("#pz-hear").onclick = function () { speak(s.en, this); };
      if ($("#pz-again")) $("#pz-again").onclick = function () { run(s); };
      each(box.querySelectorAll("[data-say]"), function (b) { b.onclick = function (e) { e.stopPropagation(); speak(b.getAttribute("data-say"), b); }; });
      if (!s.review) bindStage();
      run(s);
    }

    /* Lección larga (más de 6 palabras, o más de 2 renglones a este ancho): la frase
       ya está escrita desde el principio y la pata solo encierra, subraya o cambia. */
    function plain(raw) { return raw === "/" ? raw : raw.split("<")[0].replace(/[*°]+$/, "").replace(/[\[\]]/g, ""); }
    function prep(s) {
      if (!s.frames || s._fr) return;
      var fin = s.frames[s.frames.length - 1], words = fin.filter(function (r) { return r !== "/"; }).length;
      var cs = getComputedStyle(B.words), avail = B.words.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var width = fin.reduce(function (a, r) { return r === "/" ? a : a + textW(plain(r), FS) + FS * .52; }, 0);
      s.long = words > 6 || width > avail * 2;
      if (!s.long) { s._fr = s.frames; return; }
      var out = [];
      s.frames.forEach(function (f) {
        var g = f.length < fin.length ? f.concat(fin.slice(f.length).map(plain)) : f;
        if (!out.length || JSON.stringify(out[out.length - 1]) !== JSON.stringify(g)) out.push(g);
      });
      out[0] = out[0].map(plain);
      if (out.length > 1 && JSON.stringify(out[0]) === JSON.stringify(out[1])) out.splice(1, 1);
      s._fr = out;
    }

    /* ---- predicción: antes del cambio, el alumno adivina qué hará la pata ---- */
    function keysOf(f) { return f.filter(function (r) { return r !== "/"; }).map(function (r) { return keyOf(plain(r)); }); }
    function sentence(f) { return f.filter(function (r) { return r !== "/"; }).map(plain).join(" "); }
    function predFrame(s) {
      if (reduced() || s._predDone || !s._fr || s._fr.length < 2) return -1;
      var L = s._fr.length - 1, a = keysOf(s._fr[L - 1]), b = keysOf(s._fr[L]);
      if (a.join("|") === b.join("|")) return -1;
      if (b.length > a.length && b.slice(0, a.length).join("|") === a.join("|")) return -1;
      return L;
    }
    function setNote(t) {
      var n = B.note; if (!n) return;
      n.innerHTML = esc(t) + ' <span class="pz-sig">&mdash; V.</span>';
      if (!reduced()) n.animate([{ opacity: 0, transform: "translateX(-6px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: EASE });
    }

    function run(s) {
      clearTimers(); prevMarks = {};
      var seg = root.querySelectorAll(".pz-seg i")[idx], first = idx === 0;
      B.marks.replaceChildren(); B.arms.replaceChildren();
      prep(s); SFS = fitFs(s);
      if (!s.frames) {
        seg.style.transform = "none";
        if (reduced()) { if (s.review || first) corner(s.review ? "pulgar" : "hola", 0, true); return; }
        B.words.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: EASE });
        /* la regla en renglones: se escribe uno tras otro */
        each(B.words.querySelectorAll(".pz-rb"), function (r, n) {
          r.animate([{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 250 + Math.min(n, 9) * 150, easing: EASE, fill: "backwards" });
        });
        B.note.animate([{ opacity: 0, transform: "translateX(-8px)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: 300, fill: "backwards" });
        if (s.review) corner("pulgar", 450); else if (first) corner("hola", 250);
        return;
      }
      if (reduced()) { staticFrames(s._fr); seg.style.transform = "none"; corner(first ? "hola" : "pulgar", 0, true); return; }
      seg.style.transform = "scaleX(0)";
      B.words.replaceChildren();
      var waveEnd = 0;
      if (first) { corner("hola", 0); waveEnd = 2450; }
      B.note.animate([{ opacity: 0, transform: "translateX(-8px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 500, fill: "backwards" });
      var FR = s._fr, nF = FR.length, predAt = predFrame(s), sayEl = $(".pz-say"), pred = $("#pz-pred");
      if (s._predDone === undefined) s._predDone = false;
      if (predAt >= 0 && sayEl) sayEl.classList.add("hid");   /* la línea de abajo daría la respuesta */
      function ask(n) {
        /* demo.wrong {text, why}: el error típico escrito a mano para esta escena */
        var right = sentence(FR[n]), bad = (s.wrong && s.wrong.text) ? { text: s.wrong.text, why: s.wrong.why || "" }
          : wrongOption(sentence(FR[0]), right, sentence(FR[n - 1]), secs, T);
        var opts = Math.random() < .5 ? [bad.text, right] : [right, bad.text];
        setNote(T("¿Qué crees que pasa?", "What do you think happens?"));
        pred.innerHTML = opts.map(function (t) { return '<button type="button" class="pz-po" lang="en">' + esc(t) + '</button>'; }).join("")
          + '<p class="sr-only" aria-live="polite" id="pz-predr"></p>';
        pred.hidden = false;
        each(pred.querySelectorAll(".pz-po"), function (b) {
          b.onclick = function (e) {
            e.stopPropagation(); if (s._predDone) return;
            var ok = b.textContent === right; s._predDone = true; predAt = -1;
            stat(lessonId, function (r) { r.predN = (r.predN || 0) + 1; if (ok) r.predOk = (r.predOk || 0) + 1; });
            each(pred.querySelectorAll(".pz-po"), function (x) { x.disabled = true; x.classList.add(x.textContent === right ? "right" : "dim"); });
            var line = ok ? T("¡Eso!", "That's it!") : (bad.why || T("Casi: mira.", "Close: watch."));
            setNote(line); $("#pz-predr").textContent = line;
            later(function () { step(n); }, ok ? 380 : 1400);
          };
        });
      }
      function step(n) {
        if (n === predAt) return ask(n);
        var fast = s.long && n === 0, end = playFrame(FR[n], true, n ? 0 : waveEnd, fast), lastF = n === nF - 1;
        var dur = Math.max(lastF ? 0 : (fast ? 1100 : 1700), end + (lastF ? 450 : 500));
        seg.animate([{ transform: "scaleX(" + n / nF + ")" }, { transform: "scaleX(" + (n + 1) / nF + ")" }], { duration: dur, fill: "forwards" });
        later(function () {
          if (!lastF) return step(n + 1);
          corner("pulgar", unpoint());
          if (pred && !pred.hidden) { pred.hidden = true; if (sayEl) sayEl.classList.remove("hid"); setNote(s.line); }
          else if (sayEl) sayEl.classList.remove("hid");
        }, dur);
      }
      step(0);
    }

    /* toca a la izquierda = atrás, a la derecha = siguiente; deslizar igual */
    function bindStage() {
      var st = B.slate, x0 = null;
      st.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
      st.addEventListener("pointerup", function (e) {
        if (x0 == null) return;
        var dx = e.clientX - x0, r = st.getBoundingClientRect(); x0 = null;
        if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
        else go(idx + ((e.clientX - r.left) < r.width * 0.3 ? -1 : 1));
      });
    }
    function onKey(e) {
      if (!alive()) { cleanup(); return; }
      var tg = e.target && e.target.tagName;
      if (tg === "INPUT" || tg === "TEXTAREA" || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") go(idx + 1); else if (e.key === "ArrowLeft") go(idx - 1);
    }
    var lastW = window.innerWidth;
    function onResize() {
      if (!alive()) { cleanup(); return; }
      if (Math.abs(window.innerWidth - lastW) > 40) {
        lastW = window.innerWidth; metrics();
        scenes.forEach(function (s) { delete s._fr; });   /* el corte de frase larga depende del ancho */
        go(idx);
      }
    }

    /* Repaso: escrito en el pizarrón, cada forma se toca y se escucha */
    function chip(text, es) {
      return '<button type="button" class="pz-cb" data-say="' + esc(text) + '"' + (es ? ' title="' + esc(es) + '"' : '')
        + ' aria-label="' + esc(T("Escuchar ", "Listen ") + text) + '">' + ICON_MINI + '<span lang="en">' + esc(text) + '</span></button>';
    }
    function reviewHtml() {
      var v = (sec("vocab").items || []).filter(function (w) { return w && w.en; }).slice(0, 6);
      var x = (sec("expresiones").items || []).filter(function (e) { return e && e.en; }).slice(0, 4);
      var er = (sec("errores").items || []).filter(function (e) { return e && e.no && e.si; }).slice(0, 2);
      var h = "";
      if (v.length) h += '<div><h3>' + T("Palabras clave", "Key words") + '</h3><div class="pz-chips">' + v.map(function (w) { return chip(w.en, w.es); }).join("") + '</div></div>';
      if (x.length) h += '<div><h3>' + T("Expresiones útiles", "Useful expressions") + '</h3><div class="pz-chips">' + x.map(function (e) { return chip(e.en, e.es); }).join("") + '</div></div>';
      if (er.length) h += '<div><h3>' + T("Ojo", "Watch out") + '</h3><div class="pz-oops">' + er.map(function (e) {
        return '<div><span class="no" lang="en">' + esc(e.no) + '</span> <span class="si" lang="en">' + esc(e.si) + '</span></div>';
      }).join("") + '</div></div>';
      return h;
    }

    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    shell();
    metrics();
    stat(lessonId, function (r) { r.veces = (r.veces || 0) + 1; });
    /* espera a Caveat para medir bien las palabras */
    var ready = document.fonts && document.fonts.load
      ? Promise.race([document.fonts.load("700 40px Caveat"), new Promise(function (r) { setTimeout(r, 1500); })])
      : Promise.resolve();
    function start() { if (alive()) { metrics(); go(0); } }
    ready.then(start, start);
    return { destroy: cleanup };
  }

  window.VesperAprende = { mount: mount, wrongOption: wrongOption };
})();
