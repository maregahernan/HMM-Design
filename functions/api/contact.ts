// Cloudflare Pages Function: POST /api/contact
// Valida, verifica Turnstile y reenvía la consulta por email con Resend. No guarda nada.

interface Env {
  TURNSTILE_SECRET_KEY: string;
  RESEND_API_KEY: string;
  CONTACT_TO: string;
  CONTACT_FROM: string;
}

export interface Contact { nombre: string; email: string; telefono: string; tipo: string; mensaje: string }

export const TIPOS = [
  'Landing page o sitio web',
  'Sistema a medida',
  'Mejorar un sistema existente',
  'Ayuda con IA',
  'Redes sociales y contenido',
  'Consultoría o diagnóstico',
  'Otra consulta',
];
const MAX_BODY = 16_000;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
// Campos de una línea: sin saltos ni caracteres de control (evita inyección de cabeceras en el email).
const CONTROL_RE = /[\u0000-\u001f\u007f]/;
const CONTROL_MULTILINE_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const json = (body: object, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const field = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === 'string' ? v.trim() : '';
};

export function validate(f: FormData): { ok: true; data: Contact } | { ok: false; error: string } {
  const data: Contact = {
    nombre: field(f, 'nombre'),
    email: field(f, 'email'),
    telefono: field(f, 'telefono'),
    tipo: field(f, 'tipo'),
    mensaje: field(f, 'mensaje'),
  };
  if (data.nombre.length < 2 || data.nombre.length > 100 || CONTROL_RE.test(data.nombre))
    return { ok: false, error: 'Revisá el nombre.' };
  if (data.email.length > 254 || !EMAIL_RE.test(data.email) || CONTROL_RE.test(data.email))
    return { ok: false, error: 'Revisá el email.' };
  if (data.telefono && !/^[0-9+()\-\s]{6,40}$/.test(data.telefono))
    return { ok: false, error: 'Revisá el teléfono.' };
  if (!TIPOS.includes(data.tipo)) return { ok: false, error: 'Elegí qué necesitás.' };
  if (data.mensaje.length < 10 || data.mensaje.length > 4000 || CONTROL_MULTILINE_RE.test(data.mensaje))
    return { ok: false, error: 'El mensaje debe tener entre 10 y 4000 caracteres.' };
  return { ok: true, data };
}

async function verifyTurnstile(token: string, secret: string, ip: string | null) {
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const out = (await res.json()) as { success?: boolean };
  return out.success === true;
}

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  // Solo se aceptan envíos desde el propio sitio.
  const origin = request.headers.get('Origin');
  if (!origin || origin !== new URL(request.url).origin) return json({ ok: false, error: 'Origen no permitido.' }, 403);

  const len = Number(request.headers.get('Content-Length') ?? 0);
  if (len > MAX_BODY) return json({ ok: false, error: 'El mensaje es demasiado largo.' }, 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: 'Formulario inválido.' }, 400);
  }

  // Trampa para bots: un humano no ve este campo. Se responde "ok" para no darles pistas.
  if (field(form, 'sitio_web')) return json({ ok: true });

  const v = validate(form);
  if (!v.ok) return json({ ok: false, error: v.error }, 400);

  if (!env.TURNSTILE_SECRET_KEY || !env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) {
    console.error('contact: faltan variables de entorno');
    return json({ ok: false, error: 'El formulario no está disponible. Escribime por WhatsApp o email.' }, 503);
  }

  const token = field(form, 'cf-turnstile-response');
  const human = token && (await verifyTurnstile(token, env.TURNSTILE_SECRET_KEY, request.headers.get('CF-Connecting-IP')).catch(() => false));
  if (!human) return json({ ok: false, error: 'No pudimos verificar el envío. Recargá la página y probá de nuevo.' }, 403);

  const { nombre, email, telefono, tipo, mensaje } = v.data;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM,
      to: [env.CONTACT_TO],
      reply_to: email,
      subject: `Consulta web: ${tipo} · ${nombre}`,
      // Solo texto plano: nada de lo que escribe el visitante se interpreta como HTML.
      text: `Nombre: ${nombre}\nEmail: ${email}\nTeléfono: ${telefono || '-'}\nNecesita: ${tipo}\n\n${mensaje}`,
    }),
  }).catch(() => null);

  if (!res?.ok) {
    console.error('contact: Resend respondió', res?.status);
    return json({ ok: false, error: 'No se pudo enviar. Probá de nuevo o escribime por WhatsApp.' }, 502);
  }
  return json({ ok: true });
};
