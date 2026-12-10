import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, onRequestPost } from '../functions/api/contact.ts';

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const good = { nombre: 'Ana Pérez', email: 'ana@empresa.com', telefono: '+54 343 555-0101', tipo: 'Sistema a medida', mensaje: 'Necesito un sistema de stock.' };
const env = { TURNSTILE_SECRET_KEY: 's', RESEND_API_KEY: 'k', CONTACT_TO: 'yo@x.com', CONTACT_FROM: 'Web <w@x.com>' };
const req = (body: FormData, origin = 'https://sitio.test') => new Request('https://sitio.test/api/contact', { method: 'POST', body, headers: { Origin: origin } });

test('acepta un formulario válido', () => assert.equal(validate(fd(good)).ok, true));
test('rechaza saltos de línea en el nombre (inyección de cabeceras)', () => assert.equal(validate(fd({ ...good, nombre: 'Ana\r\nBcc: x@y.com' })).ok, false));
test('rechaza email inválido', () => assert.equal(validate(fd({ ...good, email: 'ana@' })).ok, false));
test('acepta Ayuda con IA', () => assert.equal(validate(fd({ ...good, tipo: 'Ayuda con IA' })).ok, true));
test('acepta Redes sociales y contenido', () => assert.equal(validate(fd({ ...good, tipo: 'Redes sociales y contenido' })).ok, true));
test('rechaza tipo fuera de la lista', () => assert.equal(validate(fd({ ...good, tipo: 'hack' })).ok, false));
test('rechaza mensaje corto o largo', () => {
  assert.equal(validate(fd({ ...good, mensaje: 'hola' })).ok, false);
  assert.equal(validate(fd({ ...good, mensaje: 'x'.repeat(4001) })).ok, false);
});
test('permite saltos de línea en el mensaje', () => assert.equal(validate(fd({ ...good, mensaje: 'Línea uno\nLínea dos' })).ok, true));

test('rechaza otro origen', async () => {
  const r = await onRequestPost({ request: req(fd(good), 'https://malo.test'), env });
  assert.equal(r.status, 403);
});
test('honeypot completo: responde ok sin enviar', async () => {
  const orig = globalThis.fetch; let called = false;
  globalThis.fetch = (async () => { called = true; return new Response('{}'); }) as typeof fetch;
  const r = await onRequestPost({ request: req(fd({ ...good, sitio_web: 'spam' })), env });
  globalThis.fetch = orig;
  assert.equal(r.status, 200); assert.equal(called, false);
});
test('Turnstile inválido: 403 y no envía email', async () => {
  const orig = globalThis.fetch; const urls: string[] = [];
  globalThis.fetch = (async (u: string) => { urls.push(String(u)); return Response.json({ success: false }); }) as typeof fetch;
  const r = await onRequestPost({ request: req(fd({ ...good, 'cf-turnstile-response': 't' })), env });
  globalThis.fetch = orig;
  assert.equal(r.status, 403); assert.ok(!urls.some((u) => u.includes('resend')));
});
test('todo válido: envía texto plano con reply_to', async () => {
  const orig = globalThis.fetch; let sent: any;
  globalThis.fetch = (async (u: string, init: RequestInit) => {
    if (String(u).includes('resend')) { sent = JSON.parse(String(init.body)); return Response.json({ id: '1' }); }
    return Response.json({ success: true });
  }) as typeof fetch;
  const r = await onRequestPost({ request: req(fd({ ...good, 'cf-turnstile-response': 't' })), env });
  globalThis.fetch = orig;
  assert.equal(r.status, 200); assert.equal(sent.reply_to, good.email); assert.equal(sent.html, undefined);
});

test('worker: GET a /api/contact devuelve 405 y el resto va a los archivos estáticos', async () => {
  const { default: worker } = await import('../worker/index.ts');
  const assets = { fetch: async () => new Response('estatico') };
  const e = { ...env, ASSETS: assets };
  assert.equal((await worker.fetch(new Request('https://sitio.test/api/contact'), e)).status, 405);
  assert.equal(await (await worker.fetch(new Request('https://sitio.test/'), e)).text(), 'estatico');
});
