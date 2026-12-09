# Web de servicios · Hernán Marega

Sitio estático con Astro 7 y una función de Cloudflare Pages para el formulario de contacto.

## Comandos

```powershell
npm install
npm run dev       # desarrollo (sin formulario)
npm run build     # genera dist/
npm run preview   # dist/ + formulario con Wrangler (usa .dev.vars)
npm test          # tests de la función de contacto
```

## Publicar en Cloudflare Pages

1. Subí el proyecto a un repositorio y conectalo en Cloudflare: **Workers & Pages → Create → Pages**.
   Build command: `npm run build`. Output: `dist`.
2. **Turnstile:** en Cloudflare creá un widget para tu dominio. Copiá la *site key* y la *secret key*.
3. **Resend:** creá una cuenta, verificá tu dominio y generá una API key.
   Sin dominio propio, Resend solo envía a tu propio correo desde `onboarding@resend.dev`.
4. En el proyecto de Pages, en **Settings → Variables and secrets**, cargá:
   - `PUBLIC_TURNSTILE_SITE_KEY` (variable de build)
   - `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY` (secretos)
   - `CONTACT_TO` (tu email) y `CONTACT_FROM` (por ejemplo `Web <contacto@tu-dominio.com>`)
5. Cambiá `https://hernanmarega.pages.dev` por tu dominio real en `astro.config.mjs`, `public/robots.txt` y `public/sitemap.xml`.
6. Recomendado: en **Security → WAF → Rate limiting rules**, limitá `/api/contact` (por ejemplo, 5 pedidos por minuto por IP).

## Seguridad aplicada

- Sitio estático: no hay servidor, base de datos ni panel que atacar.
- Headers en `public/_headers`: CSP estricta (sin scripts ni estilos inline), HSTS, `nosniff`, anti-iframe, Referrer-Policy y Permissions-Policy.
- Formulario: verificación de origen, límite de tamaño, validación en el servidor y campo trampa para bots. También usa Turnstile.
  El email se envía en texto plano y los campos de una línea rechazan saltos para evitar la inyección de cabeceras.
- Los secretos solo están en Cloudflare. La web no guarda los mensajes.
- Fuentes alojadas en el propio sitio: no se carga nada de terceros salvo Turnstile.
