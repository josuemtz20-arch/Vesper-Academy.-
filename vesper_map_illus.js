/* ============================================================
   VESPER · MAPA ILUSTRADO (2026-11-02)
   ------------------------------------------------------------
   Tercera piel del mapa de leccion.html, en el MISMO lenguaje que
   los gatos (vesper_cat_*, tone_*, guardianes): ilustración vectorial
   de caricatura, contorno navy, sombreado plano en dos tonos, oro de
   marca. Cada mundo trae su suelo, su decorado y un banner con Vesper
   dentro del mundo, generados en Higgsfield (gpt_image_2_5) usando
   los gatos como referencia de estilo y recortados con
   _scripts/map_illus/process.py.

   Lo que se dibuja en código: el camino (tres trazos SVG sobre la
   misma curva que mide el avatar) y los nodos (stickers en CSS).

   Es el mapa BASE desde 2026-11-02: lo ve quien no haya elegido otro.
   El grabado y el pixel se eligen en configuracion.html (Estilo del
   mapa) o con ?mapa=grabado | ?mapa=pixel; se recuerda en
   localStorage "vesper_map_style".
   ============================================================ */
window.VESPER_MAPIL = (function () {
  "use strict";
  var KEY = "vesper_map_style", DIR = "assets/images/map/il/";

  function on() {
    /* estilo Minimalista (vesper_style.js): el mapa va sin decorado, sobre la
       piel base en CSS, que vesper_minimal.css aplana */
    if (document.documentElement.getAttribute("data-vesper-style") === "minimal") return false;
    try {
      var q = /[?&]mapa=(ilustrado|pixel|grabado)\b/.exec(location.search);
      if (q) localStorage.setItem(KEY, q[1]);
      /* es el mapa BASE (decisión del dueño, 2026-11-02): lo ve todo el que
         no haya elegido expresamente "grabado" o "pixel" */
      var v = localStorage.getItem(KEY);
      return v !== "grabado" && v !== "pixel";
    } catch (e) { return true; }
  }

  /* El decorado de cada mundo: [archivo, ancho y alto naturales, alto en
     pantalla (px, móvil), ¿da luz?]. El alto en pantalla es lo que hace
     que una casa pese más que una seta: las láminas salen todas a 300px. */
  var PROPS = {
    A1: [["a1_1", 243, 300, 90], ["a1_2", 89, 300, 84, 1], ["a1_3", 299, 300, 58], ["a1_4", 246, 300, 92],
         ["a1_5", 222, 300, 70], ["a1_6", 300, 259, 50], ["a1_7", 300, 290, 56], ["a1_8", 300, 275, 54]],
    A2: [["a2_1", 173, 300, 94], ["a2_2", 260, 300, 54], ["a2_3", 300, 273, 56], ["a2_4", 171, 300, 72],
         ["a2_5", 300, 289, 56], ["a2_6", 300, 222, 46], ["a2_7", 214, 300, 78, 1], ["a2_8", 287, 300, 58]],
    B1: [["b1_1", 195, 300, 88], ["b1_2", 122, 300, 102], ["b1_3", 89, 300, 84, 1], ["b1_4", 232, 300, 80],
         ["b1_5", 296, 300, 62], ["b1_6", 257, 300, 70], ["b1_7", 201, 300, 54], ["b1_8", 189, 300, 64, 1]],
    B2: [["b2_1", 266, 300, 84], ["b2_2", 181, 300, 92], ["b2_3", 112, 300, 88], ["b2_4", 163, 300, 102, 1],
         ["b2_5", 300, 264, 54], ["b2_6", 300, 287, 56, 1], ["b2_7", 253, 300, 60], ["b2_8", 300, 204, 46]],
    /* C1 sin la estrella (c1_6) ni la estrella fugaz (c1_8): sobre un suelo
       que ya es cielo estrellado se perdían y sólo sumaban ruido */
    C1: [["c1_1", 300, 230, 60], ["c1_2", 202, 300, 86], ["c1_3", 265, 300, 62], ["c1_4", 225, 300, 66, 1],
         ["c1_5", 252, 300, 80], ["c1_7", 223, 300, 78]],
    C2: [["c2_1", 208, 300, 100, 1], ["c2_2", 126, 300, 88], ["c2_3", 188, 300, 72, 1], ["c2_4", 270, 300, 60],
         ["c2_5", 172, 300, 70], ["c2_6", 91, 300, 84, 1], ["c2_7", 222, 300, 66, 1], ["c2_8", 247, 300, 58, 1]]
  };
  /* el color de la tierra del camino en cada mundo (el oro de lo andado
     sale del tema activo, --gold) */
  var ROAD = {
    A1: ["#d9b77e", "#f0d7a4"], A2: ["#bf955f", "#dcb886"], B1: ["#c4c9d4", "#e4e7ee"],
    B2: ["#d3ad76", "#ecd09e"], C1: ["#9e94e2", "#cbc4ff"], C2: ["#d8c48e", "#f0e2b4"]
  };

  function abs(u) { try { return new URL(u, location.href).href; } catch (e) { return u; } }

  /* variables del mundo: suelo y camino. La url va ABSOLUTA: una url()
     dentro de una variable se resolvería contra la hoja de estilos. */
  function vars(lv) {
    var r = ROAD[lv] || ROAD.A1;
    return "--il-ground:url('" + abs(DIR + "ground_" + lv.toLowerCase() + ".webp") + "');"
      + "--il-road:" + r[0] + ";--il-road-hi:" + r[1] + ";";
  }
  function banner(lv) { return DIR + "banner_" + lv.toLowerCase() + ".jpg"; }

  /* Misma forma que la capa grabada (.wprops > img con top en %), para que
     placeProps() de leccion_app.js siga esquivando rótulos y nodos. */
  /* piezas por parada: C1 va más espaciado porque sus piezas son oro
     brillante sobre fondo oscuro y cada una pesa el doble en la vista */
  var DENSITY = { C1: 1.05 };
  function propsLayer(lv, nStops, trnd) {
    var set = PROPS[lv] || PROPS.A1, wide = window.innerWidth >= 560;
    var N = Math.max(10, Math.round((nStops || 0) * (DENSITY[lv] || 1.7))), k = wide ? 1.25 : 1, maxW = wide ? 120 : 82;
    var h = '<div class="wprops wil-props" aria-hidden="true">';
    for (var i = 0; i < N; i++) {
      var side = (i % 2) ? "R" : "L";
      var top = ((i + 0.5) / N) * 100 + (trnd(i + 3) - 0.5) * (60 / N);
      top = Math.max(1, Math.min(95, top));
      var p = set[(i + Math.floor(i / set.length)) % set.length];
      var H = p[3] * k, W = H * p[1] / p[2];
      if (W > maxW) { H = H * maxW / W; W = maxW; }
      var flip = ((i >> 1) % 2) ? "transform:scaleX(-1);" : "";
      var off = Math.round(trnd(i + 21) * (wide ? 30 : 5));
      h += '<img src="' + DIR + p[0] + '.webp" alt="" loading="lazy" decoding="async"' + (p[4] ? ' data-glow="1"' : '')
        + ' style="top:' + top.toFixed(2) + '%;' + (side === "L" ? "left" : "right") + ':' + off + '%;' + flip
        + 'width:' + Math.round(W) + 'px;height:' + Math.round(H) + 'px;animation-delay:-' + (trnd(i + 31) * 4).toFixed(2) + 's">';
    }
    return h + '</div>';
  }

  /* En escritorio la isla mide el doble que el mapa (340px): la capa de
     decorado se estira hasta los bordes antes de placeProps(). */
  function widen(map) {
    var pr = map.querySelector(".wil-props"), sky = map.closest(".wsky");
    if (!pr || !sky) return;
    var extra = Math.max(0, Math.floor((sky.clientWidth - map.clientWidth) / 2) - 8);
    pr.style.left = -extra + "px"; pr.style.right = -extra + "px";
  }

  /* ---- Camino vivo (2026-11-30, demo aprobada arena-2026-11-30-hub-learn/opcion-c2) ----
     Lo que cada mundo pone en la pantalla Learn: la luz encendida que es el
     botón de continuar, el objeto de las paradas, el decorado junto a las
     paradas y el suelto de los márgenes (escritorio). Los números son los de
     la demo: [archivo, ancho y alto naturales, alto en pantalla] y, en la luz,
     dónde cae el halo dentro del dibujo (fracción) y cómo se llama.
     ox: dónde está Vesper en el banner (para encuadrarlo a la derecha del
     título); sx/sy: dónde nace el sendero dentro del banner; velo: cuánto se
     apaga el suelo para que manden el sendero y los rótulos. */
  var CAMINO = {
    A1: { velo: 22, ox: .49, sx: .527, sy: .80, luz: ["a1_2", 89, 300, 128, .5, .13, "el farol"], hito: ["a1_7", 300, 290, 54],
          dec: [["a1_4", 246, 300, 84], ["a1_3", 299, 300, 56], ["a1_6", 300, 259, 50], ["a1_5", 222, 300, 70]],
          ext: [["a1_6", 300, 259, 52], ["a1_8", 300, 275, 56], ["a1_3", 299, 300, 60], ["a1_4", 246, 300, 96]] },
    A2: { velo: 22, ox: .52, sx: .66, sy: .93, luz: ["a2_7", 214, 300, 118, .74, .5, "el farol"], hito: ["a2_3", 300, 273, 54],
          dec: [["a2_1", 173, 300, 92], ["a2_2", 260, 300, 56], ["a2_5", 300, 289, 54], ["a2_4", 171, 300, 72]],
          ext: [["a2_2", 260, 300, 56], ["a2_8", 287, 300, 58], ["a2_6", 300, 222, 46], ["a2_1", 173, 300, 96], ["a2_4", 171, 300, 76]] },
    B1: { velo: 34, ox: .49, sx: .62, sy: .95, luz: ["b1_3", 89, 300, 128, .5, .13, "la farola"], hito: ["b1_7", 201, 300, 62],
          dec: [["b1_2", 122, 300, 96], ["b1_5", 296, 300, 60], ["b1_4", 232, 300, 76], ["b1_6", 257, 300, 68]],
          ext: [["b1_1", 195, 300, 90], ["b1_2", 122, 300, 104], ["b1_4", 232, 300, 80], ["b1_8", 189, 300, 64], ["b1_6", 257, 300, 72]] },
    B2: { velo: 34, ox: .46, sx: .62, sy: .95, luz: ["b2_6", 300, 287, 82, .5, .4, "la fogata"], hito: ["b2_7", 253, 300, 60],
          dec: [["b2_3", 112, 300, 88], ["b2_5", 300, 264, 52], ["b2_8", 300, 204, 46], ["b2_2", 181, 300, 84]],
          ext: [["b2_1", 266, 300, 86], ["b2_4", 163, 300, 102], ["b2_8", 300, 204, 46], ["b2_2", 181, 300, 92], ["b2_3", 112, 300, 88]] },
    C1: { velo: 44, ox: .48, sx: .64, sy: .93, luz: ["c1_4", 225, 300, 100, .5, .42, "el cristal"], hito: ["c1_6", 265, 300, 56],
          dec: [["c1_2", 202, 300, 84], ["c1_3", 265, 300, 60], ["c1_5", 252, 300, 72], ["c1_7", 223, 300, 74]],
          ext: [["c1_5", 252, 300, 82], ["c1_1", 300, 230, 60], ["c1_2", 202, 300, 88], ["c1_7", 223, 300, 80], ["c1_3", 265, 300, 62]] },
    C2: { velo: 22, ox: .47, sx: .62, sy: .95, luz: ["c2_8", 247, 300, 104, .5, .1, "la vela"], hito: ["c2_2", 126, 300, 74],
          dec: [["c2_5", 172, 300, 72], ["c2_4", 270, 300, 58], ["c2_7", 222, 300, 62], ["c2_5", 172, 300, 70]],
          ext: [["c2_1", 208, 300, 100], ["c2_3", 188, 300, 72], ["c2_6", 91, 300, 84], ["c2_7", 222, 300, 66]] }
  };
  /* ---- Casitas de Vocabulario y la Forja (2026-11-30, propuesta MAPA CLARO) ----
     Dos edificios del mundo junto al sendero, para entrar al Vocabulario y a
     la Forja sin burbujas flotantes. Arte propio por mundo (Higgsfield, 2026-11-30; fuentes en
     _scripts/map_illus/src/casitas/), con el medallón de la sala colgado como letrero: [archivo, ancho y alto naturales, alto en
     pantalla, ¿reflejada?]. Nunca la misma pegatina que la luz ni el hito del
     mundo: dos fogatas en B2 se leían como dos «lecciones de hoy». */
  var CASAS = {
    A1: { vocab: ["casa_a1_vocab", 300, 300, 100], forja: ["casa_a1_forja", 299, 300, 100] },
    A2: { vocab: ["casa_a2_vocab", 298, 300, 100], forja: ["casa_a2_forja", 300, 300, 100] },
    B1: { vocab: ["casa_b1_vocab", 299, 300, 100], forja: ["casa_b1_forja", 300, 299, 100] },
    B2: { vocab: ["casa_b2_vocab", 300, 300, 100], forja: ["casa_b2_forja", 298, 300, 100] },
    C1: { vocab: ["casa_c1_vocab", 300, 300, 100], forja: ["casa_c1_forja", 300, 298, 100] },
    C2: { vocab: ["casa_c2_vocab", 300, 298, 100], forja: ["casa_c2_forja", 299, 300, 100] }
  };
  /* ---- Pie del mapa (2026-11-30, arena «pie del mapa», opción A + C) ----
     Bajo el Guardián, dos objetos del mundo: el que carga las medallas
     colgadas de hilos y el asiento de Vesper. Arte que ya existe (las
     pegatinas de cada mundo), nada nuevo. arbol: [archivo, ancho y alto
     naturales, alto en pantalla (px, celular), dónde acaba la copa (fracción
     desde arriba: de ahí cuelgan los hilos)]. banca: [archivo, ancho, alto,
     alto en pantalla, altura del asiento (fracción desde abajo), centro del
     gato (fracción del ancho)]. */
  var PIE = {
    A1: { arbol: ["a1_4", 246, 300, 196, .56], banca: ["a1_8", 300, 275, 78, .42, .44] },
    A2: { arbol: ["a2_1", 173, 300, 204, .6],  banca: ["a2_6", 300, 222, 62, .66, .42] },
    B1: { arbol: ["b1_4", 232, 300, 196, .52], banca: ["b1_5", 296, 300, 86, .44, .5] },
    B2: { arbol: ["b2_2", 181, 300, 204, .44], banca: ["b2_8", 300, 204, 62, .7, .36] },
    C1: { arbol: ["c1_2", 202, 300, 196, .46], banca: ["c1_3", 265, 300, 92, .2, .56] },
    C2: { arbol: ["c2_5", 172, 300, 200, .44], banca: ["c2_8", 247, 300, 92, .66, .36] }
  };
  function camino(lv) {
    var c = CAMINO[lv] || CAMINO.A1, r = ROAD[lv] || ROAD.A1;
    return { velo: c.velo, ox: c.ox, sx: c.sx, sy: c.sy, luz: c.luz, hito: c.hito, dec: c.dec, ext: c.ext, casas: CASAS[lv] || CASAS.A1, pie: PIE[lv] || PIE.A1,
      road: r, dir: DIR, ground: DIR + "ground_" + lv.toLowerCase() + ".webp", banner: banner(lv) };
  }

  return { on: on, vars: vars, banner: banner, propsLayer: propsLayer, widen: widen, camino: camino };
})();
