// mail_server.js: Turnstile con IP real, proveedor Resend/Brevo y FormSubmit por defecto.
// node --test worker/test/
import test from "node:test";
import assert from "node:assert/strict";

const W = new URL("../", import.meta.url).href;
const { handleMail, send } = await import(W + "mail_server.js");

const IPV6 = "2001:db8:1234:5678:9abc:def0:1111:2222";
function ctxFor() {
  const c = { ip: "2001:db8:1234:5678", rawIp: IPV6, turnstileArgs: null,
    rate: async () => ({ ok: true }), limitOf: () => 5,
    verifyTurnstile: async (env, tok, ip) => { c.turnstileArgs = [tok, ip]; return true; } };
  return c;
}
const realFetch = globalThis.fetch;
function fakeFetch(res) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return res ? res.clone() : new Response("{}", { status: 200 });
  };
  return calls;
}
const planes = { form: "planes", turnstileToken: "tok", fields: { nombre: "Ana", whatsapp: "5512345678", mensaje: "Hola" } };

test("Turnstile recibe la IP completa, no el prefijo /64", async () => {
  const c = ctxFor();
  fakeFetch(new Response(JSON.stringify({ success: true }), { status: 200 }));
  const out = await handleMail("/mail/contact", planes, { FORMSUBMIT_ENDPOINT: "https://formsubmit.co/ajax/abc" }, c);
  globalThis.fetch = realFetch;
  assert.equal(out[0], 200);
  assert.equal(c.turnstileArgs[1], IPV6);
});

test("Resend arma la petición correcta", async () => {
  const calls = fakeFetch();
  const out = await send({ MAIL_PROVIDER: "resend", MAIL_API_KEY: "re_x", MAIL_FROM: "Vesper Academy <contacto@vesperacademy.com>" },
    { _subject: "Asunto", nombre: "Ana", email: "ana@x.com", _template: "table" });
  globalThis.fetch = realFetch;
  assert.deepEqual(out, [200, { ok: true }]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.equal(calls[0].init.headers.Authorization, "Bearer re_x");
  assert.equal(calls[0].body.from, "Vesper Academy <contacto@vesperacademy.com>");
  assert.deepEqual(calls[0].body.to, ["contacto@vesperacademy.com"]);
  assert.equal(calls[0].body.subject, "Asunto");
  assert.equal(calls[0].body.reply_to, "ana@x.com");
  assert.match(calls[0].body.text, /nombre: Ana/);
  assert.doesNotMatch(calls[0].body.text, /_template|table/);
});

test("Brevo arma la petición correcta; oral manda copia al alumno", async () => {
  const calls = fakeFetch();
  const out = await send({ MAIL_PROVIDER: "brevo", MAIL_API_KEY: "xkeysib-x", MAIL_FROM: "Vesper Academy <contacto@vesperacademy.com>", MAIL_TO: "yo@vesperacademy.com" },
    { _subject: "Nivel", alumno: "Luis", email: "luis@x.com", _autoresponse: "Hola Luis" });
  globalThis.fetch = realFetch;
  assert.deepEqual(out, [200, { ok: true, studentCopySent: true }]);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].body.replyTo, { email: "yo@vesperacademy.com" }, "Reply-To de la copia = MAIL_TO");
  assert.equal(calls[0].url, "https://api.brevo.com/v3/smtp/email");
  assert.equal(calls[0].init.headers["api-key"], "xkeysib-x");
  assert.deepEqual(calls[0].body.sender, { name: "Vesper Academy", email: "contacto@vesperacademy.com" });
  assert.deepEqual(calls[0].body.to, [{ email: "yo@vesperacademy.com" }]);
  assert.equal(calls[0].body.subject, "Nivel");
  assert.equal(calls[1].body.textContent, "Hola Luis");
  assert.deepEqual(calls[1].body.to, [{ email: "luis@x.com" }]);
});

test("oral: si falla el segundo envío (copia al alumno) responde 200 con studentCopySent:false", async () => {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    return calls.length === 1 ? new Response("{}", { status: 200 })
      : new Response(JSON.stringify({ message: "rechazado" }), { status: 422 });
  };
  const out = await send({ MAIL_PROVIDER: "resend", MAIL_API_KEY: "re_x", MAIL_FROM: "Vesper Academy <contacto@vesperacademy.com>" },
    { _subject: "Nivel", alumno: "Luis", email: "luis@x.com", _autoresponse: "Hola Luis" });
  globalThis.fetch = realFetch;
  assert.equal(calls.length, 2);
  assert.deepEqual(out, [200, { ok: true, studentCopySent: false }]);
  assert.equal(calls[1].reply_to, "contacto@vesperacademy.com");
});

test("proveedor mal configurado: 503; proveedor que falla: 502", async () => {
  fakeFetch();
  assert.equal((await send({ MAIL_PROVIDER: "resend", MAIL_FROM: "a@b.com" }, { _subject: "x" }))[0], 503);
  fakeFetch(new Response("{}", { status: 422 }));
  assert.equal((await send({ MAIL_PROVIDER: "brevo", MAIL_API_KEY: "k", MAIL_FROM: "a@b.com" }, { _subject: "x" }))[0], 502);
  globalThis.fetch = realFetch;
});

test("sin MAIL_PROVIDER sigue FormSubmit", async () => {
  const calls = fakeFetch(new Response(JSON.stringify({ success: "true" }), { status: 200 }));
  const out = await send({ FORMSUBMIT_ENDPOINT: "https://formsubmit.co/ajax/abc" }, { _subject: "x", nombre: "Ana" });
  globalThis.fetch = realFetch;
  assert.deepEqual(out, [200, { ok: true }]);
  assert.equal(calls[0].url, "https://formsubmit.co/ajax/abc");
  assert.equal(calls[0].body.nombre, "Ana");
});
