import { defineConfig } from 'astro/config';

export default defineConfig({
  // Cambiar por el dominio definitivo cuando esté configurado en Cloudflare Pages.
  site: 'https://hernanmarega.pages.dev',
  // Todo el CSS en archivos propios: la CSP no permite estilos inline.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
