# Notas de liberación

## 2026-12-10 — Redes sociales y animaciones

### Nuevo
- **Sección "Redes"** (novedad), entre IA y A medida: fondo durazno, un celular dibujado en CSS con un perfil que se completa y notificaciones (♥, seguidores, mensajes). Botones a contacto y WhatsApp. Link "Redes" en el menú.
- **Formulario:** nueva opción "Redes sociales y contenido" en "¿Qué necesitás?", también aceptada por el servidor (`functions/api/contact.ts`) y cubierta por un test.
- **Animaciones de entrada** por sección, una sola vez al aparecer en pantalla:
  - Servicios: los ítems se tildan en cascada.
  - ¿Te suena?: las frases llegan como mensajes de chat ("escribiendo…") y después se encienden los 4 pasos unidos por una línea.
  - IA: las etiquetas pasan del desorden a la fila, la tarjeta se tilda y "de forma práctica" se resalta.
  - Redes: el perfil se llena de publicaciones y saltan las notificaciones.
  - A medida: la flecha viaja girando y destapa la solución.
  - Quién soy: el círculo aparece, la foto asoma desde adentro y el texto entra en orden.

### Cambios
- **Quién soy:** suma que soy técnico en informática y trabajo en IT desde 2019, y la novedad de redes.
- **IA:** "sin humo" pasa a "de forma práctica", con resaltado.

### Correcciones
- Logo "HMM" descentrado en celular: el recuadro se achicaba y el texto se salía.

### Técnico
- `src/scripts/reveal.ts`: activa las animaciones con `data-reveal` (y `data-after` para encadenar). Sin JavaScript o con "reducir movimiento" todo se ve estático. No agrega dependencias y respeta la CSP.

### Pendiente conocido
- En pantallas de 320 px la página tiene ~40 px de desplazamiento lateral. Ya existía antes de estos cambios; probablemente lo causa el widget de Turnstile (sin confirmar).
