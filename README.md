# Web de servicios · Hernán Marega

Sitio estático con Astro 7, publicado como Worker de Cloudflare con archivos estáticos. El worker (`worker/index.ts`) solo atiende el formulario en `/api/contact`.

## Comandos

```powershell
npm install
npm run dev       # desarrollo (sin formulario)
npm run build     # genera dist/
npx wrangler dev   # dist/ + formulario en local (usa .dev.vars)
npm test          # tests de la función de contacto
```

## Publicar en Cloudflare (Workers)

1. En Cloudflare, **Workers & Pages → Create → Import a repository**, elegí el repo.
   Build command: `npm run build`. Deploy command: `npx wrangler deploy`. El nombre del Worker debe ser `hmm-design` (igual que en `wrangler.toml`).
2. **Turnstile:** creá un widget con el dominio del Worker (`hmm-design.<tu-subdominio>.workers.dev`). Copiá la *site key* y la *secret key*.
3. **Resend:** creá una cuenta y generá una API key.
   Sin dominio propio, Resend solo envía a tu propio correo desde `onboarding@resend.dev`.
4. En el Worker:
   - **Settings → Build → Variables and secrets:** `PUBLIC_TURNSTILE_SITE_KEY` (se usa al compilar).
   - **Settings → Variables and Secrets:** `TURNSTILE_SECRET_KEY` y `RESEND_API_KEY` (tipo Secret), `CONTACT_TO` y `CONTACT_FROM` (tipo Text).
5. Cambiá `https://hmm-design.pages.dev` por la dirección real en `astro.config.mjs`, `public/robots.txt` y `public/sitemap.xml`.
6. Con dominio propio: en **Security → WAF → Rate limiting rules**, limitá `/api/contact` (por ejemplo, 5 pedidos por minuto por IP).

## Seguridad aplicada

- Sitio estático: no hay servidor, base de datos ni panel que atacar.
- Headers en `public/_headers`: CSP estricta (sin scripts ni estilos inline), HSTS, `nosniff`, anti-iframe, Referrer-Policy y Permissions-Policy.
- Formulario: verificación de origen, límite de tamaño, validación en el servidor y campo trampa para bots. También usa Turnstile.
  El email se envía en texto plano y los campos de una línea rechazan saltos para evitar la inyección de cabeceras.
- Los secretos solo están en Cloudflare. La web no guarda los mensajes.
- Fuentes alojadas en el propio sitio: no se carga nada de terceros salvo Turnstile.
