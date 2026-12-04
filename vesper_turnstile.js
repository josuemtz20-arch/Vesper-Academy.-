/* Vesper Academy — Cloudflare Turnstile (anti-bots) para formularios públicos.

   Uso:  VesperTurnstile.token(contenedor).then(function (t) { ... t ... })
   - Devuelve SIEMPRE una promesa que resuelve a un token (texto) o "" (nunca
     rechaza): sin clave, sin red o si el reto falla, sale "" y la página manda
     el formulario igual; quien decide es el Worker (worker/turnstile.js).
   - Cada token sirve UNA sola vez: llama a token() otra vez para cada envío
     (por eso el widget se reinicia en cada llamada).
   - El script de Cloudflare solo se carga si hay clave.
   Lo usan book_placement.html, planes.html, chat.html y exam.html. */

/* Site key PÚBLICA de Turnstile: Cloudflare → Turnstile → (sitio
   vesperacademy.com) → "Site Key". Pégala aquí entre las comillas y, a la
   vez, pon el secreto en el Worker (wrangler secret put TURNSTILE_SECRET).
   ACTIVAR: pega aquí la site key (0x4AAA…) en VESPER_TURNSTILE_SITE_KEY y,
   antes de publicar, `wrangler secret put TURNSTILE_SECRET` en worker/.
   Vacía = sin widget: el Worker acepta mientras no tenga TURNSTILE_SECRET. */
window.VESPER_TURNSTILE_SITE_KEY = window.VESPER_TURNSTILE_SITE_KEY || "";

(function () {
  "use strict";
  var SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  var TIMEOUT_MS = 60000;   // da tiempo si Cloudflare pide un clic
  var loading = null;

  function key() { return String(window.VESPER_TURNSTILE_SITE_KEY || "").trim(); }

  function load() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = SRC; s.async = true; s.defer = true;
      s.onload = function () {
        if (window.turnstile) resolve(window.turnstile); else reject(new Error("turnstile"));
      };
      s.onerror = function () { loading = null; reject(new Error("turnstile")); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function box(container) {
    var el = typeof container === "string" ? document.querySelector(container) : container;
    if (el && el.nodeType === 1) return el;
    /* sin contenedor: uno fijo abajo al centro, por si Cloudflare pide un clic */
    el = document.getElementById("vesper-turnstile-auto");
    if (!el) {
      el = document.createElement("div");
      el.id = "vesper-turnstile-auto";
      el.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000";
      document.body.appendChild(el);
    }
    return el;
  }

  function token(container) {
    var k = key();
    if (!k) return Promise.resolve("");
    return load().then(function (ts) {
      var el = box(container);
      return new Promise(function (resolve) {
        var done = false;
        var timer = setTimeout(function () { finish(""); }, TIMEOUT_MS);
        function finish(t) {
          if (done) return;
          done = true; clearTimeout(timer);
          resolve(typeof t === "string" ? t : "");
        }
        el.__vtWait = finish;
        if (el.__vtId != null) {
          try { ts.reset(el.__vtId); return; } catch (e) { el.__vtId = null; }
        }
        try {
          el.__vtId = ts.render(el, {
            sitekey: k,
            appearance: "interaction-only",
            callback: function (t) { if (el.__vtWait) el.__vtWait(t); },
            "error-callback": function () { if (el.__vtWait) el.__vtWait(""); return true; },
            "expired-callback": function () { /* el siguiente token() reinicia */ },
            "timeout-callback": function () { if (el.__vtWait) el.__vtWait(""); }
          });
        } catch (e) { finish(""); }
      });
    }).catch(function () { return ""; });
  }

  window.VesperTurnstile = {
    token: token,
    enabled: function () { return !!key(); }
  };
})();
