# Publicar el taller (web + formulario + asistente + panel) en Render

La web estática (por ejemplo en GitHub Pages) **no tiene formulario de cita, asistente ni panel**: necesitan el servidor Node. Con esta guía publicas todo en un solo servicio de Render, con una dirección `https://….onrender.com`.

> Lo que necesitas: una cuenta en [render.com](https://render.com) (puedes entrar con GitHub) y el repositorio con este proyecto. La configuración ya está en `render.yaml`.
> **El formulario de cita y el panel funcionan sin clave de IA.** La clave solo hace falta para el asistente (chat, WhatsApp y teléfono).

## 1. (Opcional) Clave de IA para el asistente
Elige **una** (se pega solo en Render, nunca en el repositorio):
- **Claude (producción):** `ANTHROPIC_API_KEY` en [console.anthropic.com](https://console.anthropic.com) → *API Keys*. Prepago: con unos 5 € hay para cientos de citas con el modelo por defecto (Claude Haiku 5.5).
- **Gemini gratis (solo demo con datos inventados):** `GEMINI_API_KEY` en [aistudio.google.com/apikey](https://aistudio.google.com/apikey) y la variable `AGENT_PROVIDER` = `gemini`.

## 2. Crear el servicio
1. En Render: **New +** → **Blueprint** → elige el repositorio del taller (rama `main`).
2. Render detecta `render.yaml` y pide los valores secretos:
   - `PANEL_PIN`: el PIN del panel. **Elige uno tuyo** (no el `1234` de la demo): el enlace es público.
   - `ANTHROPIC_API_KEY`: la clave del paso 1, o un texto cualquiera (`sin-clave`) si aún no la tienes.
3. **Apply**. La primera publicación tarda 2-3 minutos.

## 3. Direcciones
Con la dirección que da Render (por ejemplo `https://vulcano-taller.onrender.com`):
- **Web, formulario y asistente:** la raíz
- **Servicios y precios:** `…/servicios.html`
- **Panel del taller:** `…/panel` (PIN: el de `PANEL_PIN`)
- **Comprobación:** `…/healthz` responde `ok`

## 4. A tener en cuenta
- **Plan gratuito:** se duerme tras 15 minutos sin visitas; la primera carga tarda ~1 minuto. Antes de una presentación, abre la web un par de minutos antes. El plan *Starter* (~7 €/mes) lo mantiene despierto.
- **Base de datos temporal:** las citas viven en un archivo del servidor y se pierden al reiniciarse o dormirse (vuelve la agenda de ejemplo). Para la demo es lo deseable; para uso real hace falta una base de datos de verdad.
- **Protección contra abusos:**
  - Formulario: máximo 6 citas por persona cada hora y 200 al día (`FORM_LIMIT_PER_IP`, `FORM_LIMIT_PER_DAY`), campo trampa para robots y comprobación del hueco en el servidor.
  - Asistente: 40 mensajes por persona cada 10 minutos y 1.000 al día (`CHAT_LIMIT_PER_IP`, `CHAT_LIMIT_PER_DAY`).
  - Panel: se bloquea 15 minutos tras 8 PIN incorrectos.
- **Actualizaciones:** cada cambio en `main` se publica solo.
- **WhatsApp y teléfono:** con la dirección pública ya no hace falta el túnel. Webhook de Meta: `https://TU-SERVICIO.onrender.com/webhook/whatsapp`. Herramientas de ElevenLabs: `https://TU-SERVICIO.onrender.com/api/voz/…`. Sus claves (`WHATSAPP_*`, `VOICE_TOOLS_KEY`) van en *Environment*.

## Otras opciones
Es un servidor Node 20+ sin dependencias raras: `cd server && npm ci && node server.mjs` con las mismas variables. Sirve en Railway, Fly.io o un VPS. Detrás de un proxy lee la IP real de `X-Forwarded-For` para los límites.
